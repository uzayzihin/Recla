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

export const MASKE_TURLERI = ["KISI", "TEL", "EPOSTA", "IG", "SITE", "NOT", "TUTAR", "JETON", "ADRES"];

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
  // Places açık adresi: şahıs işletmesinde kişinin adresi olabilir (hukuk ezer). İlçe maskelenmez (iş bilgisi).
  formattedaddress: "ADRES", shortformattedaddress: "ADRES", adres: "ADRES",
};
// Places addressComponents içinde sokak/kapı/bina parçaları (ilçe, il, ülke değil).
const ADRES_PARCASI = new Set(["route", "street_number", "premise", "subpremise", "street_address"]);

// ── Türkçe harf katlama (CLAUDE.md §2 rcTrKatla ile aynı uzay: İ · I · i · ı → i, ş → s …) ──
const KATLA = { ç: "c", ğ: "g", ı: "i", ö: "o", ş: "s", ü: "u", â: "a", î: "i", û: "u" };
function katla(ch) {
  const k = ch.toLocaleLowerCase("tr");
  return KATLA[k] ?? k;
}
// Katlanmış harf → o harfin bütün yazılışları (küçük · BÜYÜK · Türkçe harfli · Türkçe harfsiz).
const HARF_SINIFI = {};
for (const ch of "abcçdefgğhıijklmnoöpqrsştuüvwxyzâîû") {
  for (const b of new Set([ch, ch.toUpperCase(), ch.toLocaleUpperCase("tr")])) {
    for (const t of b) (HARF_SINIFI[katla(t)] ??= new Set()).add(t);
  }
}
/** Adın her harfi bütün yazılışlarıyla: "Ayşe" → "ayşe", "AYŞE", "Ayse", "AYSE" … hepsi eşleşir. */
function adDeseni(v) {
  return [...v].map((ch) => {
    if (/\s/.test(ch)) return "\\s+";
    const s = HARF_SINIFI[katla(ch)];
    return s ? `[${[...s].join("")}]` : kacis(ch);
  }).join("");
}
// Kesme işaretsiz Türkçe ek ("Gülşahın", "Çiftçioğluna", "Ayşenin"): 4+ harfli addan sonra bu eklerden en çok
// üçü gelirse yalnız kök maskelenir, ek metinde kalır ("[KISI_1]ın"). Liste kapalı: "Ayşegül", "Denizli",
// "Umutcan", "Kayalık" ek sayılmaz (gül · li · can · lık listede yok).
const EKLER = ["lar", "ler", "ın", "in", "un", "ün", "nın", "nin", "nun", "nün", "ı", "i", "u", "ü", "yı", "yi", "yu", "yü",
  "sı", "si", "su", "sü", "a", "e", "ya", "ye", "na", "ne", "sa", "se", "da", "de", "ta", "te", "nda", "nde", "dan", "den",
  "tan", "ten", "ndan", "nden", "la", "le", "yla", "yle", "ca", "ce", "ça", "çe", "ım", "im", "um", "üm", "mız", "miz",
  "muz", "müz", "ki", "dır", "dir", "dur", "dür", "tır", "tir", "tur", "tür", "gil"];
const EK = (() => {
  const tek = [...new Set(EKLER.map((e) => adDeseni(e)))].sort((a, b) => b.length - a.length).join("|");
  return `(?:${tek})(?:${tek})?(?:${tek})?`;
})();

/** Girişi tek biçime getirir: NFC (birleşik işaretli ü/ş/ç → tek harf) + JS toLowerCase'in "i̇"si → "i". */
function nfc(s) {
  return s.normalize("NFC").replace(/i\u0307/g, "i");
}

/** Yer tutucu türünü katlar: "Kişi" · "KİŞİ" · "kisi" → "KISI" · "E-posta" → "EPOSTA". */
function turKatla(s) {
  return [...s].map(katla).join("").toUpperCase().replace(/-/g, "");
}

// Geri koyma — yalnız köşeli parantezli biçim esnek tanınır (bizim biçimimiz): harf biçimi, Türkçe harf ve
// baştaki sıfır serbest, ayırıcı alt çizgi: [kisi_1] · [KİŞİ_01] → KISI_1. Türkçede doğal olmayan ASCII yazılış
// (KISI · EPOSTA) boşluk/tireyle de tanınır: [KISI 1]. "[Site 1]" gibi doğal Türkçe yazılışa dokunulmaz.
const PARANTEZLI = /\[\s*([\p{L}-]{2,8})\s*(_|\s|-)?\s*(\d{1,4})\s*\]/gu;
const YAPAY_YAZILIS = /^(?:kisi|eposta)$/i;
// Model köşeli parantezi düşürürse: yalnız BÜYÜK harfli, alt çizgili çıplak biçim ("KISI_1").
const CIPLAK = new RegExp(`(?<![\\[\\w])(${MASKE_TURLERI.join("|")})_(\\d+)(?![\\w\\]])`, "g");
// Kapı — geri koymadan sonra YALNIZ modelin yer tutucudan türettiği biçim BOZUK sayılır:
//  (a) tür + alt çizgi + numara, hangi parantezle ya da harf biçimiyle olursa olsun ([KISI_99] · {tel_9} · KİŞİ_3):
//      Türkçe cümlede alt çizgi geçmez; tanınmadıysa numara bilinmiyor demektir.
//  (b) Türkçede doğal olmayan ASCII yazılış + numara ("KISI 1", "Eposta2"): "Kişi 2", "KİŞİ 2 KİŞİLİK",
//      "e-posta 1 kez" doğal yazılıştır ve geçer.
// Doğal cümleler ("NOT 1: KDV dahil", "TUTAR 100 TL", "SİTE 3 sayfa", "(not 2)", "[Site 1]") reddedilmez.
// Üretimde bozuk > 0 → cevap reddedilir; sohbette ████ ile işaretlenir.
const TUR_ALT = "k[iıİI][sşŞS][iıİI]|tel|e-?posta|ig|s[iıİI]te|not|tutar|jeton|adres";
const BOZUK_ALT_CIZGI = new RegExp(`(?<![\\p{L}\\p{N}])(?:${TUR_ALT})_\\d{1,4}(?![\\p{N}])`, "giu");
const BOZUK_YAPAY = /(?<![\p{L}\p{N}_])(?:KISI|EPOSTA)[\s-]?\d{1,3}(?![\p{N}])/giu;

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
  const yuzeyden = new Map();   // yer tutucu → metinde görülen yazılışlar (geri koyma harf biçimini korur)
  const sayac = Object.fromEntries(MASKE_TURLERI.map((t) => [t, 0]));
  const kayitli = [];           // { tur, deger, re } — uzun değer önce uygulanır

  function yerTutucu(tur, deger, yuzey = deger) {
    const k = `${tur}\u0000${deger}`;
    let y = degerden.get(k);
    if (!y) {
      sayac[tur] += 1;
      y = `[${tur}_${sayac[tur]}]`;
      degerden.set(k, y);
      yerden.set(y, deger);
      yuzeyden.set(y, new Set());
    }
    yuzeyden.get(y).add(yuzey);
    return y;
  }

  /** Geri konacak metin: tek yazılış görüldüyse o (harf biçimi korunur), birden çok ise kayıtlı değer. */
  function geriDeger(y) {
    const ys = yuzeyden.get(y);
    if (!ys) return undefined;
    return ys.size === 1 ? [...ys][0] : yerden.get(y);
  }

  /** Bilinen bir kişisel değeri kaydeder (ad desenle bulunamaz; çağıran verir). */
  function deger(tur, ham) {
    if (ham === null || ham === undefined || typeof ham === "object") return;
    const s = nfc(String(ham)).trim();
    if (!s || !MASKE_TURLERI.includes(tur)) return;
    const ekle = (v, re) => {
      if (!kayitli.some((x) => x.tur === tur && x.deger === v)) kayitli.push({ tur, deger: v, re });
    };
    if (tur === "KISI") {
      // Ad-soyad bütün olarak + büyük harfle başlayan 3+ harfli her parça (metinde yalnız ad geçebilir).
      // Sınır: harf/rakam değil (Türkçe harfler \b ile çalışmaz, CLAUDE.md §1); ek kesme işaretinden sonra
      // gelir ("Ayşe'nin"). Harf biçimi serbest: alıcı adını küçük, BÜYÜK ya da Türkçe harfsiz yazabilir.
      // Kesme işaretsiz ek: 4+ harfli değerde kökten sonra EK listesi gelebilir; yalnız kök değiştirilir (ileriye bakış).
      const sinirli = (v) => new RegExp(
        `(?<![\\p{L}\\p{N}_])${adDeseni(v)}(?=${v.length >= 4 ? `(?:${EK})?` : ""}(?![\\p{L}\\p{N}_]))`, "gu");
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
      if (k.toLowerCase() === "addresscomponents" && Array.isArray(v)) {
        for (const c of v) {
          if (Array.isArray(c?.types) && c.types.some((t) => ADRES_PARCASI.has(t))) {
            for (const t of [c.longText, c.shortText, c.long_name, c.short_name]) if (typeof t === "string" && t.length >= 3) deger("ADRES", t);
          }
        }
        continue;
      }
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
    let m = nfc(girdi);
    for (const x of [...kayitli].sort((a, b) => b.deger.length - a.deger.length)) {
      x.re.lastIndex = 0;
      m = m.replace(x.re, (yuzey) => yerTutucu(x.tur, x.deger, yuzey));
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
      .replace(PARANTEZLI, (y, tur, ayirici, n) => {
        if (ayirici !== "_" && !YAPAY_YAZILIS.test(tur)) return y;
        return geriDeger(`[${turKatla(tur)}_${Number(n)}]`) ?? y;
      })
      .replace(CIPLAK, (y, tur, n) => geriDeger(`[${tur}_${n}]`) ?? y);
  }

  /**
   * TEK KAPI (bütün yollar): geri koyar, sonra yer tutucuya benzeyen kalıntıyı sayar. Kalıntı = model yer
   * tutucuyu bozdu ya da uydurdu; tahminle değer konmaz (yanlış kişiye gitme 0). Üretim (geminiGenerate)
   * bozuk > 0 ise cevabı reddeder; sohbet akışı kalıntıyı ████ ile işaretler.
   */
  function kapi(girdi) {
    const metin = geriKoy(girdi);
    if (typeof metin !== "string") return { metin, bozuk: 0 };
    const bozuk = (metin.match(BOZUK_ALT_CIZGI) ?? []).length + (metin.match(BOZUK_YAPAY) ?? []).length;
    return { metin, bozuk };
  }

  function isaretle(girdi) {
    return typeof girdi === "string" ? girdi.replace(BOZUK_ALT_CIZGI, "████").replace(BOZUK_YAPAY, "████") : girdi;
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
    // Sonda yarım kalmış olabilecek parça: kapanmamış "[" "{" "(" "<" (16 karaktere dek) · çıplak tür adı
    // ve ardından ayırıcı/rakam ("KIS" · "KİŞİ " · "KISI_1"). Bir sonraki parçayla birlikte kapıdan geçer.
    const yarimUzunlugu = (s) => {
      const a = s.match(/[\[{(<][^\]})>\n]{0,16}$/);
      if (a) return a[0].length;
      const b = s.match(/(?<![\p{L}\p{N}_])([A-ZÇĞİÖŞÜ-]{1,7})([_\s-]\d{0,3})?$/u);
      if (b) {
        const t = turKatla(b[1]);
        if (MASKE_TURLERI.some((x) => (b[2] ? x === t : x.startsWith(t)))) return b[0].length;
      }
      return 0;
    };
    return {
      ekle(parca) {
        const tam = bekleyen + String(parca ?? "");
        const kes = tam.length - yarimUzunlugu(tam);
        bekleyen = tam.slice(kes);
        return isaretle(geriKoy(tam.slice(0, kes)));
      },
      bitir() {
        const kalan = isaretle(geriKoy(bekleyen));
        bekleyen = "";
        return kalan;
      },
    };
  }

  return {
    deger, kaydet, kaydetMetinden, metin, derin, geriKoy, derinGeriKoy, akis, kapi, isaretle,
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
