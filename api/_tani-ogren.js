'use strict';
// =============================================================================
// Tanıma motorunun öğrenme ve yönetim katmanı (recla-bilinc#552).
// Mustafa (iş ortağı, 19 Kas 2026, birebir): «ve bu sistem sürekli kendinide geliştirsin yeni internet
// bilgielri doğruoluğa göre öğrensin denenen sistemleri başarı oranları ve dir çok oran ve istatistikle
// tutsun ve sğrekli gkendini geliştiren stratejileri test eden bir yönetim motoruna dönüşsün»
//
// Üç parça:
//  1. Deney kaydı: her tanıma koşusu ve gösterilen her strateji kolu (varyant) kaydedilir; sonuç
//     (uygulandı mı, işe yaradı mı, ölçülen sayı) sonradan aynı koşuya bağlanır.
//  2. İstatistik: her kol için deneme · uygulama · başarı sayısı, Beta(1,1) önceliğiyle ortalama
//     başarı ve %90 güven aralığı (Wilson), kolun en iyi kol olma olasılığı (Monte Carlo).
//  3. Strateji sınaması: aynı karar noktasındaki kollar arasından Thompson örneklemesiyle seçim:
//     iyi giden kol daha sık gösterilir, az denenen kol yine de denenir (keşif). Kollar yalnız
//     KARARLAR'daki ders kollarıdır. İnternet bilgisi kol ya da kural olmaz (recla-bilinc#590; Mustafa,
//     20 Kas 2026, birebir: «olur. bu zaten uzman talimati.»): yalnız «araştır» diyen bir ders kuralının
//     altında Kaynak İzi PAZAR satırı olarak durur (tools/tani/pazar_ekle.mjs).
//
// Kalıcı kayıt Supabase RPC'leriyle (göç 0119_tani_ogrenme.sql). Göç canlıda yoksa ya da ağ yoksa
// katman "kapalı" der ve motor öncelik (prior) değerleriyle sürer: sayı uydurulmaz.
// =============================================================================

const SUPA_URL = process.env.SUPABASE_URL || 'https://ksbxeauuxzcwsccfjgpc.supabase.co';
// Anon anahtar zaten halka açık (vercel.json rewrites). Yetki RPC'lerin içinde: tablolara doğrudan erişim yok.
const SUPA_ANON = process.env.SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImtzYnhlYXV1eHpjd3NjY2ZqZ3BjIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Nzg5NTc4NjgsImV4cCI6MjA5NDUzMzg2OH0.ir2v4COBL-s8VacbRAVcru-k80s6QMQk2RdAJ5ov1AE';
const KAPALI = process.env.TANI_OGRENME === '0';
const imzaAnahtari = () => process.env.TANI_IMZA_ANAHTARI || '';
const crypto = require('node:crypto');

// Yazma RPC'leri imza ister (göç 0119 tani_imza_dogru): HMAC-SHA256(metin|zaman), 5 dk pencere.
function imzala(metin) {
  const zaman = Math.floor(Date.now() / 1000);
  return { p_zaman: zaman, p_imza: crypto.createHmac('sha256', imzaAnahtari()).update(metin + '|' + zaman).digest('hex') };
}
// Tarama imzası: koşu kaydı yalnız sunucunun gerçekten okuduğu alan adı için açılır (istemci başka alan uyduramaz).
function taramaImzala(alan) {
  if (!imzaAnahtari() || !alan) return {};
  const zaman = Math.floor(Date.now() / 1000);
  return { imzaZaman: zaman, imza: crypto.createHmac('sha256', imzaAnahtari()).update('tarama|' + alan + '|' + zaman).digest('hex') };
}
function taramaDogru(alan, zaman, imza) {
  if (!imzaAnahtari() || !alan || !Number.isInteger(zaman) || typeof imza !== 'string' || imza.length !== 64) return false;
  if (Math.abs(Date.now() / 1000 - zaman) > 3600) return false;
  const beklenen = crypto.createHmac('sha256', imzaAnahtari()).update('tarama|' + alan + '|' + zaman).digest();
  const gelen = Buffer.from(imza, 'hex');
  return gelen.length === beklenen.length && crypto.timingSafeEqual(gelen, beklenen);
}
async function kosuYaz(alan, ilk, kollar, sosyal) {
  if (!imzaAnahtari()) return { ok: false, neden: 'TANI_IMZA_ANAHTARI ortamda yok' };
  return rpc('tani_kosu_yaz', { p_alan: alan, p_ilk: ilk, p_kollar: kollar, p_sosyal: sosyal, ...imzala('kosu|' + alan.toLowerCase() + '|' + ilk) });
}
async function sonucYaz(kosu, karar, uygulandi, basari, metrik) {
  if (!imzaAnahtari()) return { ok: false, neden: 'TANI_IMZA_ANAHTARI ortamda yok' };
  return rpc('tani_sonuc_yaz', { p_kosu: kosu, p_karar: karar, p_uygulandi: uygulandi, p_basari: basari, p_metrik: metrik, ...imzala('sonuc|' + kosu + '|' + karar) });
}

// ---------------------------------------------------------------- öğrenme yönteminin kaynakları
// Öğrenme biçimi uydurulmaz: her eşik ve sıra bir katalog kuralına (Kaynak İzi GECTI) bağlıdır. Dersin
// söylediğinin ötesine geçen her yorum [yazarın] diye işaretlidir (denetim 20 Kas, Sonnet: bulgu 1-4). Mustafa 20 Kas «olur» (eşikler T0855'e, sayım #498 ile tek kayıt).
const YONTEM = {
  // T0071 "train it just for builder websites" · ders: aynı anda iki üç tür verme (eğitim verisi için).
  // [yazarın] bunu deneyde «koşu başına tek değişken» diye genişletmek; #498 SK-8 tek değişken kuralıyla uyumlu.
  tek_degisken: { kaynak: 'T0071' },
  // T0385 "market wants your product, but your messaging needs to be a little bit clearer." · önce video
  // iterasyonu (küçük resim, kanca, sahne), sonra yeni açı; 2-3 test → kanca → kalıp sırası ve karar başına ≤ 3 kol dersten.
  // [yazarın] teklif (ilk_teklif) kararının üçüncü sıraya konması dersten çıkmıyor.
  sira: { kararlar: ['hook_bicimi', 'video_kalibi', 'ilk_teklif'], en_cok_kol: 3, kaynak: 'T0385' },
  // T0749 "They're kind of like polar opposites." · test ile ölçek aynı anda yapılmaz, sırayla ve dönüşümlü.
  // [yazarın] dönüşümün birimi (tek/çift ISO haftası) dersten değil.
  donusumlu: { kaynak: 'T0749' },
  // T0855 "You should not be testing ad copy or landing page copy until you've hit" · 30 günde 30-50 dönüşüm.
  // [yazarın] ders reklam/açılış metni testinin BAŞLAMA eşiğini söylüyor; burada video ve teklif kolunun KURALA YÜKSELME
  // eşiğine (aday VE rakip için en az 30 ölçüm) uyarlandı. Alt sınır 30 dersten, uyarlama yazarın.
  en_az_olcum: 30, pencere_gun: 30,
  // T0378 "you need to leave them for at least two to three days to optimize." · en az 2-3 gün beklenir.
  en_az_gun: 3,
  // T0093 "the row in the database" · ajanın sözü iddiadır, veritabanı satırı kanıttır → kurala yükseltme
  // yalnız ölçüm (olcum) satırlarıyla; ziyaretçi beyanı yalnız keşfi yönlendirir.
  kanit: { kaynak: 'T0093' },
  // T0463 "If the swipe is low, your hook failed." · kanca başarısı kaydırma oranıyla ölçülür (#498 ölçümü).
  kanca_olcusu: { metrik: 'kaydirma_orani', kaynak: 'T0463' },
  // [yazarın] Kurala yükseltme olasılığı: ders bir eşik söylemiyor; 0,90 yazarın seçimidir, The Reader'ın onayına açık.
  olasilik: 0.9,
};

// ---------------------------------------------------------------- karar noktaları ve kolları
// Her karar noktasında motorun deneyebileceği kollar (≤ 3, T0385). "taban" kol bugünkü kurala bağlı varsayılandır.
const KARARLAR = {
  hook_bicimi: { soru: 'Video açılışı hangi biçimde olsun?', kollar: ['soru', 'sayi', 'kalip_kirici'], taban: 'soru' },
  video_kalibi: { soru: 'Hangi video kalıbı önce önerilsin?', kollar: ['soru_cevap', 'once_sonra', 'sahip_konusur'], taban: 'soru_cevap' },
  ilk_teklif: { soru: 'Pazarlama seçeneklerinde hangisi ilk sırada dursun?', kollar: ['recla-otomatik', 'meta', 'harita'], taban: 'recla-otomatik' },
};

// ---------------------------------------------------------------- istatistik
function wilson(basari, n, z = 1.645) {
  if (!n) return [0, 1];
  const p = basari / n, z2 = z * z;
  const merkez = (p + z2 / (2 * n)) / (1 + z2 / n);
  const yari = (z * Math.sqrt(p * (1 - p) / n + z2 / (4 * n * n))) / (1 + z2 / n);
  return [Math.max(0, merkez - yari), Math.min(1, merkez + yari)];
}

// Marsaglia-Tsang gamma → Beta örneği (Thompson için)
function gamma(k) {
  if (k < 1) return gamma(k + 1) * Math.pow(Math.random(), 1 / k);
  const d = k - 1 / 3, c = 1 / Math.sqrt(9 * d);
  for (;;) {
    let x, v;
    do { const u1 = Math.random(), u2 = Math.random(); x = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2); v = 1 + c * x; } while (v <= 0);
    v = v * v * v; const u = Math.random();
    if (u < 1 - 0.0331 * x ** 4 || Math.log(u) < 0.5 * x * x + d * (1 - v + Math.log(v))) return d * v;
  }
}
function beta(a, b) { const x = gamma(a), y = gamma(b); return x / (x + y); }

function kolIstatistik(sayim) {
  // sayim: {kol: {gosterim, uygulama, basari}}
  const kollar = Object.entries(sayim).map(([kol, s]) => {
    const n = s.uygulama || 0, b = Math.min(s.basari || 0, n);
    const [alt, ust] = wilson(b, n);
    return { kol, gosterim: s.gosterim || 0, uygulama: n, basari: b, uygulama_orani: s.gosterim ? n / s.gosterim : null, basari_orani: n ? b / n : null, ortalama: (b + 1) / (n + 2), guven90: [alt, ust] };
  });
  const N = 4000, kazanc = Object.fromEntries(kollar.map(k => [k.kol, 0]));
  if (kollar.length) for (let i = 0; i < N; i++) {
    let en = null, enV = -1;
    for (const k of kollar) { const v = beta(k.basari + 1, k.uygulama - k.basari + 1); if (v > enV) { enV = v; en = k.kol; } }
    kazanc[en]++;
  }
  kollar.forEach(k => { k.en_iyi_olasiligi = kazanc[k.kol] / N; });
  return kollar.sort((a, b) => b.ortalama - a.ortalama);
}

function thompsonSec(karar, sayim) {
  const tanim = KARARLAR[karar];
  let en = tanim.taban, enV = -1;
  for (const kol of tanim.kollar) {
    const s = (sayim && sayim[kol]) || { uygulama: 0, basari: 0 };
    const v = beta((s.basari || 0) + 1, (s.uygulama || 0) - (s.basari || 0) + 1);
    if (v > enV) { enV = v; en = kol; }
  }
  return en;
}

// Kanıtlı sayı: kurala yükseltme yalnız ölçüm satırlarıyla (T0093).
const olcumSay = s => ({ uygulama: (s && s.olcum_uygulama) || 0, basari: Math.min((s && s.olcum_basari) || 0, (s && s.olcum_uygulama) || 0), gun: (s && s.olcum_gun) || 0 });

// Kol kanıtla kazandı mı? Taban (ya da en iyi rakip) karşısında; T0855 en az ölçüm, T0378 en az gün, olasılık [yazarın].
function karsilastir(aday, rakip) {
  const a = olcumSay(aday), r = olcumSay(rakip);
  if (a.uygulama < YONTEM.en_az_olcum) return { hukum: 'deneyde', neden: `en az ${YONTEM.en_az_olcum} ölçüm gerekir (şu an ${a.uygulama}; T0855)` };
  if (r.uygulama < YONTEM.en_az_olcum) return { hukum: 'deneyde', neden: `rakip (taban) için de en az ${YONTEM.en_az_olcum} ölçüm gerekir (şu an ${r.uygulama}; T0855)` };
  if (a.gun < YONTEM.en_az_gun) return { hukum: 'deneyde', neden: `en az ${YONTEM.en_az_gun} gün beklenir (şu an ${a.gun}; T0378)` };
  let ustun = 0; const N = 4000;
  for (let i = 0; i < N; i++) if (beta(a.basari + 1, a.uygulama - a.basari + 1) > beta(r.basari + 1, r.uygulama - r.basari + 1)) ustun++;
  const p = ustun / N;
  if (p >= YONTEM.olasilik) return { hukum: 'kural', neden: `rakibi geçme olasılığı ${(p * 100).toFixed(0)}% (eşik [yazarın])`, olasilik: p };
  if (p <= 1 - YONTEM.olasilik) return { hukum: 'reddedildi', neden: `rakipten kötü olma olasılığı ${((1 - p) * 100).toFixed(0)}%`, olasilik: p };
  return { hukum: 'deneyde', neden: `fark henüz belirsiz (${(p * 100).toFixed(0)}%)`, olasilik: p };
}

// Bir kararın kazananı: tabanı kanıtla geçen kol (yoksa taban).
function kazanan(karar, sayim) {
  const t = KARARLAR[karar];
  // Tabanı kanıtla geçenler arasından ölçülmüş başarı oranı en yüksek olan (liste sırası değil).
  const oran = kol => { const o = olcumSay((sayim || {})[kol]); return o.uygulama ? o.basari / o.uygulama : -1; };
  const gecenler = t.kollar.filter(kol => kol !== t.taban && karsilastir((sayim || {})[kol], (sayim || {})[t.taban]).hukum === 'kural');
  return gecenler.length ? gecenler.sort((x, y) => oran(y) - oran(x))[0] : t.taban;
}

// Evre (T0749): test ve ölçek dönüşümlü; ISO haftası tekse test haftası, çiftse ölçek haftası.
function evre(tarih = new Date()) {
  const d = new Date(Date.UTC(tarih.getUTCFullYear(), tarih.getUTCMonth(), tarih.getUTCDate()));
  d.setUTCDate(d.getUTCDate() + 4 - (d.getUTCDay() || 7));
  const hafta = Math.ceil(((d - new Date(Date.UTC(d.getUTCFullYear(), 0, 1))) / 86400000 + 1) / 7);
  return hafta % 2 ? 'test' : 'olcek';
}

// Koşunun kollarını seçer: tek değişken (T0071), sıra kanca → kalıp → teklif (T0385), evre dönüşümlü (T0749).
function kollariSec(sayimTum, tarih = new Date()) {
  const ev = evre(tarih);
  const kollar = {}; let denenen = null;
  for (const karar of YONTEM.sira.kararlar) kollar[karar] = kazanan(karar, sayimTum[karar]);
  if (ev === 'test') {
    // Sıradaki karar: kazananı henüz kanıtla belli olmayan ilk karar; o karar Thompson ile denenir, ötekiler sabit.
    denenen = YONTEM.sira.kararlar.find(k => kollar[k] === KARARLAR[k].taban) || YONTEM.sira.kararlar[0];
    kollar[denenen] = thompsonSec(denenen, sayimTum[denenen]);
  }
  return { kollar, evre: ev, denenen };
}

// ---------------------------------------------------------------- kalıcı kayıt (Supabase RPC)
// zorunlu: güvenlik kalkanının çağrıları (#591) öğrenme anahtarı (TANI_OGRENME=0) kapalıyken de koşar.
async function rpc(ad, govde, { zorunlu = false } = {}) {
  if (KAPALI && !zorunlu) return { ok: false, neden: 'TANI_OGRENME=0' };
  const ac = new AbortController(); const z = setTimeout(() => ac.abort(), 4000);
  try {
    const r = await fetch(`${SUPA_URL}/rest/v1/rpc/${ad}`, { method: 'POST', signal: ac.signal, headers: { apikey: SUPA_ANON, authorization: 'Bearer ' + SUPA_ANON, 'content-type': 'application/json' }, body: JSON.stringify(govde) });
    const t = await r.text();
    if (!r.ok) return { ok: false, neden: r.status === 404 ? 'göç 0119 canlıda yok' : 'HTTP ' + r.status };
    return { ok: true, veri: t ? JSON.parse(t) : null };
  } catch (e) { return { ok: false, neden: e.name === 'AbortError' ? 'zaman aşımı' : 'ağ hatası' }; } finally { clearTimeout(z); }
}

async function sayimOku() {
  // #591 madde 5: istatistik RPC'si anon'a kapalı; motor imzalı sarmalayıcıyı çağırır (imzasız → null).
  if (!imzaAnahtari()) return { acik: false, neden: 'TANI_IMZA_ANAHTARI ortamda yok', sayim: {} };
  const r = await rpc('tani_istatistik_oku_imzali', imzala('istatistik'));
  if (!r.ok) return { acik: false, neden: r.neden, sayim: {} };
  if (!r.veri) return { acik: false, neden: 'imza reddedildi', sayim: {} };
  return { acik: true, sayim: (r.veri && r.veri.sayim) || {} };
}

// İstatistik okuması her stratejide gerekir; 60 sn önbellek (örnek başına) tablo taramasını seyreltir.
let onbellek = null;
async function sayimOkuOnbellekli() {
  if (onbellek && Date.now() - onbellek.zaman < 60000) return onbellek.deger;
  const deger = await sayimOku();
  if (deger.acik) onbellek = { zaman: Date.now(), deger };
  return deger;
}
function onbellekSil() { onbellek = null; }

module.exports = { SUPA_URL, SUPA_ANON, YONTEM, evre, kollariSec, karsilastir, kazanan, KARARLAR, wilson, kolIstatistik, thompsonSec, rpc, sayimOku: sayimOkuOnbellekli, kosuYaz, sonucYaz, onbellekSil, imzala, taramaImzala, taramaDogru };
