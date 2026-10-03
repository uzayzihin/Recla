// KVKK · Gemini ücretsiz kotaya giden kişisel veri maskesi (4 Eki 2026).
//
// Google'ın ücretsiz koşulu: "Do not submit sensitive, confidential, or personal information
// to the Unpaid Services." Canlıda yapay zekâ yalnız Gemini ücretsiz kotasıyla çalışıyor
// (ANTHROPIC_FALLBACK_ENABLED yok). Bu modül TEK NOKTADIR: index.ts'te Gemini'ye giden iki
// gönderim (geminiGenerate · geminiChatStream) gövdeyi buradan geçirir; modelin cevabındaki
// yer tutucular yerelde gerçek değere döner. Çağıran yalnız elindeki lead satırını `kisisel`
// olarak verir (adı desenle bulunamaz; telefon, e-posta, adres desenle her yerde bulunur).
//
// Maskelenen: kişi adı · telefon/WhatsApp · e-posta · Instagram/@kullanıcı adı · site/bağlantı
// · notlar · satış tutarı · ret jetonu. Maskelenmeyen iş bilgisi: işletme adı · sektör · ilçe ·
// puan/yorum sayısı · iş ortağının ürün/ICP metni (taslağın kendisi bunlarla kurulur).
//
// Yer tutucu kararlıdır: aynı değer bir istekte hep aynı yer tutucuyu alır ([KISI_1], [TEL_1] …);
// iki kişi çakışmaz ([KISI_1] ≠ [KISI_2]). Dış bağımlılık yok: Deno ve Node aynı dosyayı yükler.

export const MASKE_TURLERI = ["KISI", "TEL", "EPOSTA", "IG", "SITE", "NOT", "TUTAR", "JETON"];

// lead satırı ve araç çıktısındaki (Places ham verisi dahil) anahtar → tür. Anahtar küçük harfle aranır.
const ANAHTAR_TURU = {
  contact_name: "KISI", ad_soyad: "KISI", full_name: "KISI", kisi_adi: "KISI", decision_maker: "KISI",
  phone: "TEL", whatsapp: "TEL", telefon: "TEL", nationalphonenumber: "TEL", internationalphonenumber: "TEL",
  email: "EPOSTA", eposta: "EPOSTA",
  ig_handle: "IG", instagram: "IG", instagram_id: "IG",
  website: "SITE", websiteuri: "SITE",
  notes: "NOT", notlar: "NOT",
  sold_amount_tl: "TUTAR",
  unsub_token: "JETON",
};

const YER_TUTUCU = new RegExp(`\\[(${MASKE_TURLERI.join("|")})_(\\d+)\\]`, "gi");
// Model köşeli parantezi düşürürse: yalnız BÜYÜK harfli çıplak biçim ("KISI_1").
const CIPLAK = new RegExp(`(?<![\\[\\w])(${MASKE_TURLERI.join("|")})_(\\d+)(?![\\w\\]])`, "g");

const EPOSTA_DESENI = /[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}/g;
const BAGLANTI_DESENI = /\b(?:https?:\/\/|www\.)[^\s"'<>()[\]{}]+/gi;
const IG_DESENI = /(?<![\w@.])@[A-Za-z0-9_](?:[A-Za-z0-9_.]{0,28}[A-Za-z0-9_])?/g;
// 10-13 rakamlı telefon (boşluk, nokta, tire, parantez ayırıcı serbest); tarih biçimleri hariç.
const TELEFON_DESENI = /(?<![\w+])\+?\(?\d[\d\s().-]{7,20}\d(?![\w])/g;
const TARIH_BICIMI = /^\d{4}-\d{2}-\d{2}|^\d{1,2}[./]\d{1,2}[./]\d{4}/;
const UUID_DESENI = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi;

function kacis(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** Bir istek için yeni maske. Her Gemini çağrısı kendi maskesini kurar (yer tutucular istek içinde geçerli). */
export function maskeKur() {
  const degerden = new Map();   // "TUR\u0000değer" → yer tutucu
  const yerden = new Map();     // yer tutucu (büyük harf) → değer
  const sayac = Object.fromEntries(MASKE_TURLERI.map((t) => [t, 0]));
  const kayitli = [];           // { tur, deger, re } — uzun değer önce uygulanır

  function yerTutucu(tur, deger) {
    const k = `${tur}\u0000${deger}`;
    let y = degerden.get(k);
    if (!y) {
      sayac[tur] += 1;
      y = `[${tur}_${sayac[tur]}]`;
      degerden.set(k, y);
      yerden.set(y, deger);
    }
    return y;
  }

  /** Bilinen bir kişisel değeri kaydeder (ad desenle bulunamaz; çağıran verir). */
  function deger(tur, ham) {
    if (ham === null || ham === undefined || typeof ham === "object") return;
    const s = String(ham).trim();
    if (!s || !MASKE_TURLERI.includes(tur)) return;
    const ekle = (v, re) => {
      if (!kayitli.some((x) => x.tur === tur && x.deger === v)) kayitli.push({ tur, deger: v, re });
    };
    if (tur === "KISI") {
      // Ad-soyad bütün olarak + büyük harfle başlayan 3+ harfli her parça (metinde yalnız ad geçebilir).
      // Sınır: harf/rakam değil (Türkçe harfler \b ile çalışmaz, CLAUDE.md §1); büyük-küçük harf duyarlı.
      const sinirli = (v) => new RegExp(`(?<![\\p{L}\\p{N}_])${kacis(v)}(?![\\p{L}\\p{N}_])`, "gu");
      if (s.length >= 2) ekle(s, sinirli(s));
      for (const p of s.split(/\s+/)) {
        if (p !== s && p.length >= 3 && /^\p{Lu}/u.test(p)) ekle(p, sinirli(p));
      }
      return;
    }
    if (tur === "TUTAR") {
      if (/^\d+(?:[.,]\d+)?$/.test(s)) ekle(s, new RegExp(`(?<![\\d.,])${kacis(s)}(?![\\d])`, "g"));
      return;
    }
    if (s.length < 3) return;
    ekle(s, new RegExp(kacis(s), "g"));
    // Gövdede JSON.stringify(lead) olarak geçer: satır sonu/tırnak kaçışlı biçimi de kaydet.
    const jsonda = JSON.stringify(s).slice(1, -1);
    if (jsonda !== s) ekle(jsonda, new RegExp(kacis(jsonda), "g"));
    // Site metinde şemasız da geçer ("ornek.com.tr"): yalın alan adını da kaydet.
    if (tur === "SITE") {
      const alan = s.replace(/^https?:\/\//i, "").replace(/^www\./i, "").replace(/\/+$/, "");
      if (alan !== s && alan.length >= 5 && alan.includes(".")) {
        ekle(alan, new RegExp(`(?<![\\w.-])(?:www\\.)?${kacis(alan)}(?![\\w-])`, "gi"));
      }
    }
    // Instagram adı "@ad" ve "ad" biçimiyle geçer; ikisini de kaydet.
    if (tur === "IG") {
      const yalin = s.replace(/^@/, "").replace(/^https?:\/\/(?:www\.)?instagram\.com\//i, "").replace(/\/+$/, "");
      if (yalin.length >= 3 && yalin !== s) {
        ekle(yalin, new RegExp(`(?<![\\w.])@?${kacis(yalin)}(?![\\w])`, "g"));
      }
    }
  }

  /** Nesne/dizi içinde kişisel anahtarları bulur ve kaydeder (lead satırı, araç çıktısı, Places ham verisi). */
  function kaydet(nesne, derinlik = 0) {
    if (!nesne || typeof nesne !== "object" || derinlik > 8) return;
    if (Array.isArray(nesne)) { for (const x of nesne) kaydet(x, derinlik + 1); return; }
    for (const [k, v] of Object.entries(nesne)) {
      const tur = ANAHTAR_TURU[k.toLowerCase()];
      if (tur && (typeof v === "string" || typeof v === "number")) deger(tur, v);
      else if (v && typeof v === "object") kaydet(v, derinlik + 1);
      else if (typeof v === "string" && v.length < 200_000 && /[\[{]/.test(v)) kaydetMetinden(v, derinlik + 1);
    }
  }

  /** Metnin içindeki JSON parçasından kayıt (araç çıktısı "Lead guncellendi: {...}" gibi gelir). */
  function kaydetMetinden(metin, derinlik = 0) {
    if (typeof metin !== "string" || derinlik > 8) return;
    const adaylar = [metin];
    const i = metin.search(/[\[{]/);
    if (i > 0) adaylar.push(metin.slice(i));
    for (const a of adaylar) {
      try { kaydet(JSON.parse(a), derinlik); return; } catch { /* JSON değil */ }
    }
  }

  /** Metni maskeler: önce kayıtlı değerler (uzun önce), sonra desenler. */
  function metin(girdi) {
    if (typeof girdi !== "string" || girdi.length === 0) return girdi;
    let m = girdi;
    for (const x of [...kayitli].sort((a, b) => b.deger.length - a.deger.length)) {
      x.re.lastIndex = 0;
      m = m.replace(x.re, () => yerTutucu(x.tur, x.deger));
    }
    m = m.replace(EPOSTA_DESENI, (v) => yerTutucu("EPOSTA", v));
    m = m.replace(BAGLANTI_DESENI, (v) => {
      const kuyruk = v.match(/[.,;:!?]+$/)?.[0] ?? "";
      const govde = kuyruk ? v.slice(0, -kuyruk.length) : v;
      return yerTutucu("SITE", govde) + kuyruk;
    });
    m = m.replace(IG_DESENI, (v) => yerTutucu("IG", v));
    // Kayıt kimlikleri (UUID) telefon sayılmaz: rakam dizisi kimliğin içindeyse dokunma.
    const kimlikler = [...m.matchAll(UUID_DESENI)].map((x) => [x.index, x.index + x[0].length]);
    m = m.replace(TELEFON_DESENI, (v, yer) => {
      const rakam = v.replace(/\D/g, "").length;
      if (rakam < 10 || rakam > 13 || TARIH_BICIMI.test(v.replace(/^\(/, ""))) return v;
      if (kimlikler.some(([a, b]) => yer < b && yer + v.length > a)) return v;
      return yerTutucu("TEL", v);
    });
    return m;
  }

  /** Gemini gövdesindeki (contents · systemInstruction · functionCall.args) her dizgeyi maskeler. */
  function derin(x) {
    if (typeof x === "string") return metin(x);
    if (Array.isArray(x)) return x.map(derin);
    if (x && typeof x === "object") {
      const o = {};
      for (const [k, v] of Object.entries(x)) o[k] = derin(v);
      return o;
    }
    return x;
  }

  /** Modelin cevabındaki yer tutucuları gerçek değere döndürür (bilinmeyen yer tutucu olduğu gibi kalır). */
  function geriKoy(girdi) {
    if (typeof girdi !== "string" || girdi.length === 0) return girdi;
    return girdi
      .replace(YER_TUTUCU, (y, tur, n) => yerden.get(`[${tur.toUpperCase()}_${n}]`) ?? y)
      .replace(CIPLAK, (y, tur, n) => yerden.get(`[${tur}_${n}]`) ?? y);
  }

  function derinGeriKoy(x) {
    if (typeof x === "string") return geriKoy(x);
    if (Array.isArray(x)) return x.map(derinGeriKoy);
    if (x && typeof x === "object") {
      const o = {};
      for (const [k, v] of Object.entries(x)) o[k] = derinGeriKoy(v);
      return o;
    }
    return x;
  }

  /** Akışta parça parça gelen metin için: yarım kalan yer tutucuyu bir sonraki parçaya kadar bekletir. */
  function akis() {
    let bekleyen = "";
    // Sonda yarım kalmış olabilecek parça: "[KIS" · "[KISI_1" · çıplak "KISI_" / "KISI_1".
    const yarimUzunlugu = (s) => {
      const a = s.match(/\[[A-Za-z_0-9]{0,12}$/);
      if (a) return a[0].length;
      const b = s.match(/(?<![\w])[A-Z][A-Z_0-9]{0,12}$/);
      if (b && MASKE_TURLERI.some((t) => `${t}_`.startsWith(b[0]) || new RegExp(`^${t}_\\d*$`).test(b[0]))) return b[0].length;
      return 0;
    };
    return {
      ekle(parca) {
        const tam = bekleyen + String(parca ?? "");
        const kes = tam.length - yarimUzunlugu(tam);
        bekleyen = tam.slice(kes);
        return geriKoy(tam.slice(0, kes));
      },
      bitir() {
        const kalan = geriKoy(bekleyen);
        bekleyen = "";
        return kalan;
      },
    };
  }

  return {
    deger, kaydet, kaydetMetinden, metin, derin, geriKoy, derinGeriKoy, akis,
    /** Sınama ve günlük için: yer tutucu sayısı (değer basılmaz). */
    sayi: () => yerden.size,
  };
}

// ── draft_reply · send_batch için en az veri ─────────────────────────────────
// Lead satırının tamamı (notlar, satış tutarı, ret jetonu, Places ham verisi, iletişim bilgileri)
// Gemini'ye gitmez; yalnız taslak için gereken alanlar gider. Kişi adı (yanıtta hitap için) gider
// ama maskeyle: modele [KISI_n] ulaşır, cevapta gerçek ada döner.

/** recla_draft_reply: lead'in son mesajına kısa yanıt. Hitap için kişi adı, bağlam için iş bilgisi. */
export function leadYanitAlanlari(lead) {
  const l = lead ?? {};
  return bosAyikla({
    business_name: l.business_name, contact_name: l.contact_name, segment: l.segment,
    district: l.district, status: l.status,
  });
}

/** recla_send_batch: ilk açılış mesajı. Sistem metni puan, yorum sayısı, site var/yok, IG ve ilçe ister. */
export function leadTaslakAlanlari(lead) {
  const l = lead ?? {};
  const raw = l.raw && typeof l.raw === "object" ? l.raw : {};
  return bosAyikla({
    business_name: l.business_name, segment: l.segment, district: l.district, status: l.status,
    rating: typeof raw.rating === "number" ? raw.rating : undefined,
    yorum_sayisi: typeof raw.userRatingCount === "number" ? raw.userRatingCount : undefined,
    tur: Array.isArray(raw.types) ? raw.types.slice(0, 3) : undefined,
    site_var: Boolean(l.website),
    instagram_var: Boolean(l.instagram || l.ig_handle || l.instagram_id),
  });
}

function bosAyikla(o) {
  return Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined && v !== null && v !== ""));
}
