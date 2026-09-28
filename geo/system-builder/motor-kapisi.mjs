// GEO System Builder · motor kapısı: hangi motor bu koşuda sorulabilir, hız sınırı.
// Kural (değişmez): bot doğrulaması (CAPTCHA · reCAPTCHA · Google /sorry "unusual traffic" · Cloudflare "Verify you are human")
// ya da kota duvarı ("Sign up and repeat your request") görülürse O MOTOR bu koşu için DURUR ve kayda geçer. Aşılmaz, dolanılmaz,
// aynı koşuda yeniden denenmez. Ücretli arama/SERP API yok; motor listesinde yalnız girişsiz ve ücretsiz yollar var.

export const MOTORLAR = {
  'google-aio': { yol: 'google.com/search?hl=tr&gl=tr · girişsiz · yerleşik tarayıcı', takip: 'AI Modu\'na geç (aynı konu)', ucret: 0 },
  'google-aimode': { yol: 'google.com/search?udm=50&hl=tr&gl=tr · girişsiz · yerleşik tarayıcı', takip: 'aynı sohbet', ucret: 0 },
  chatgpt: { yol: 'chatgpt.com · girişsiz · web araması · yerleşik tarayıcı', takip: 'aynı sohbet', ucret: 0 },
  perplexity: { yol: 'perplexity.ai · girişsiz · yerleşik tarayıcı', takip: 'aynı konu (Ask a follow-up)', ucret: 0 },
  'gemini-web': { yol: 'gemini.google.com · girişsiz', takip: 'aynı sohbet', ucret: 0 },
  // Ders yolu (BitpU5y9 02-ALTYAZI-ASR-SES.txt :13 "we now have an AI search card" · :14 "they have a script to search" · :11 "use the free tier only";
  // biCkn4qo:304): Semrush aramayı kendi betiğiyle yapar → Google AI cevabı tarayıcı CAPTCHA'sına takılmadan ölçülür (anılma
  // sayısı · alıntılanan sayfa · ülke ve kaynak filtresi, "Google search only"). Cevap metni ve takip sorusu VERMEZ.
  // Hesap açma kullanıcının evet'inde; 7 günlük deneme BAŞLATILMAZ (MONEY IN: denemenin ücretli aboneliğe dönüşüp dönüşmediği ölçülmedi).
  'semrush-ai-search': { yol: 'semrush.com ücretsiz katman · AI search kartı', takip: 'yok', ucret: 0, hesap: true },
};

// Engel kalıpları TEK kaynak: tarayici/chatgpt-yakala.js aynı listeyi taşır, test ikisini aynı külliyatta karşılaştırır
// (28 Eyl denetçisi: tarayıcı betiği ayrı ve eksik liste taşıyordu). alan: 'url' | 'metin' | 'ikisi'.
export const ENGEL_KALIPLARI = [
  { tur: 'captcha', alan: 'url', re: /\/sorry\/|google\.com\/sorry/ },
  { tur: 'captcha', alan: 'metin', re: /unusual traffic|olağan dışı bir trafik|sistemlerimiz.{0,40}trafik/i },
  { tur: 'captcha', alan: 'metin', re: /recaptcha|I'm not a robot|Ben robot değilim/i },
  { tur: 'cloudflare', alan: 'ikisi', re: /Verify you are human|Just a moment\.\.\.|challenges\.cloudflare/i },
  // ChatGPT girişsiz 28 Eyl 01:2x: 11 sohbet (~45 mesaj) sonra gönderim yerine bu uyarı + "Retry" → bot doğrulaması, Retry'a basılmaz
  { tur: 'dogrulama', alan: 'metin', re: /An error occurred during verification/i },
  { tur: 'kota', alan: 'metin', re: /Sign up and repeat your request|Kaydolun ve isteğinizi tekrar edin|You've reached our limit|too many requests|limitine ulaştınız/i },
];

/** Sayfa adresi + görünür metinden engel türü; yoksa null. */
export function engelTespit({ url = '', metin = '' } = {}) {
  for (const k of ENGEL_KALIPLARI) {
    const hedef = k.alan === 'url' ? url : k.alan === 'metin' ? metin : metin + ' ' + url;
    if (k.re.test(hedef)) return k.tur;
  }
  return null;
}

/** Koşu defteri: motor başına durum; engel görülen motor kapanır ve kapalı kalır. */
export class KosuDefteri {
  // hesaplar: kullanıcının açtığı (evet dediği) hesap gerektiren motorlar; boşsa hesap isteyen motor sorulmaz.
  constructor(hiz = 6, hesaplar = []) { this.hiz = hiz; this.hesaplar = new Set(hesaplar); this.kapali = new Map(); this.gonderim = []; this.olay = []; }
  izinVar(motor, simdi = Date.now()) {
    if (!(motor in MOTORLAR)) return { izin: false, sebep: 'katalogda yok (ücretli ya da sınanmamış motor)' };
    if (MOTORLAR[motor].hesap && !this.hesaplar.has(motor)) return { izin: false, sebep: 'hesap yok (açma kullanıcının evet\'inde)' };
    if (this.kapali.has(motor)) return { izin: false, sebep: `durdu: ${this.kapali.get(motor).engel}` };
    const son = this.gonderim.filter((x) => x.motor === motor && simdi - x.t < 60000).length;
    if (son >= this.hiz) return { izin: false, sebep: `hız sınırı: son 60 sn'de ${son} ≥ ${this.hiz}`, bekle: 60000 - (simdi - this.gonderim.filter((x) => x.motor === motor).at(-this.hiz).t) };
    return { izin: true };
  }
  gonderildi(motor, simdi = Date.now()) { this.gonderim.push({ motor, t: simdi }); }
  /** Kalıcı defter (koşu dizininde defter.json): ajan her zincirden önce kosu.mjs izin ile sorar. */
  toJSON() { return { hiz: this.hiz, hesaplar: [...this.hesaplar], kapali: [...this.kapali], gonderim: this.gonderim, olay: this.olay }; }
  static fromJSON(o) {
    const d = new KosuDefteri(o.hiz, o.hesaplar || []);
    d.kapali = new Map(o.kapali || []); d.gonderim = o.gonderim || []; d.olay = o.olay || [];
    return d;
  }
  /** Yakalama sonrası çağrılır; engel varsa motoru kapatır ve true döner. */
  gozlem(motor, sayfa, simdi = Date.now()) {
    const engel = engelTespit(sayfa);
    if (!engel) return false;
    this.kapali.set(motor, { engel, t: simdi, url: sayfa.url || '' });
    this.olay.push({ motor, engel, t: new Date(simdi).toISOString(), url: (sayfa.url || '').slice(0, 120) });
    return true;
  }
}
