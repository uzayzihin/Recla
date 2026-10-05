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
// Önek maskesi (#136 onarım 3): kayıtlı ad parçasıyla BAŞLAYAN her kelime, ek ne olursa olsun, kökten maskelenir
// ("Gülşahcım" → "[KISI_1]cım", "Alinin" → "[KISI_1]nin"). Kapalı ek listesi her denetimde yeni bir biçim kaçırdı
// (harf → ek → kısa ad/sevgi eki); önek kuralı bütün ekleri kapsar. Bedel: aynı kökle başlayan başka kelime de
// kökten maskelenir ("alışveriş" → "[KISI_2]şveriş", kayıt "Ali"); kelimenin geri kalanı metinde kalır. Geri koyma
// yer tutucuyu yalnız onun yerine geçtiği yazılışa döndürür (bir yer tutucu = bir yazılış, #136 onarım 4): model
// parçayı başka ekle yazsa da kelime bozulmaz ("[KISI_2]şverişler" → "alışverişler").
// Kısa ad (≤ KISA_AD harf: Ali · Can · Tan) kökle başlayan kelimede yalnız ardından gelen harfler Türkçe ad eki
// dizisiyse (ADIN_EKI) ya da başka bir kayıtlı ad parçasıyla başlıyorsa maskelenir (#136 onarım 4): "Alinin",
// "Alilerden", "Cancığım", "Canumut" maskelenir; "alıyor", "alınabildiğinden", "tanıtım" maskelenmez. Ek dizisi
// kapalı kelime listesi değildir, ek birimlerinin her sırayla dizilişidir. Kesme işaretinden sonrası hep ektir.
// Uzun adda ek denetimi yok (kökle başlayan her kelime maskelenir). Ölçüm: plan-anlik/20261004-PR136-ONARIM4-SONUC.md.
// 2 harfli değer yalnız tam kelime olarak maskelenir (önek "su", "er" her kelimeyi yutar).
const KISA_AD = 3;
// Katlanmış ek birimleri (ı→i · ü→u · ö→o · ş→s · ğ→g · ç→c; ünlü uyumu katlamada a/e · i/u'ya iner).
const EK_BIRIMI = [
  "y?[aeiu]", "n?[aeiu]n", "s?[iu]", "n?[dt][ae]n?", "y?l[ae]", "l[ae]r", "[iu]?m", "[iu]?m[iu]z", "[iu]?n[iu]z",
  "c[iu]k", "c[iu]g", "c[iu]m", "c[ae]", "c[ae]g[iu]z", "g[iu]l", "s[iu]z", "l[iu]", "l[iu]k", "k[iu]",
  "y?d[iu]r?", "t[iu]r?", "y?m[iu]s", "y?s[ae]", "y?ken", "y[iu]m", "y[iu]z", "s[iu]n", "s[iu]n[iu]z",
];
const ADIN_EKI = new RegExp(`^(?:${EK_BIRIMI.join("|")})+$`);
// Ünsüz yumuşaması: kökün son harfi p · t · k ünlüyle başlayan ekte b · d · ğ olur ("Ahmet" → "Ahmedin"). p · t
// kelime sonunda da b · d yazılır (eski/Arapça yazılış: "Ahmed", "Mehmed", "Yakub"); k → ğ yalnız ekten önce.
// Ters yön: kayıt "Ahmed" · "Yakub" ise metindeki "Ahmet" · "Yakup" da kök. Bedel ölçüldü (SONUC).
const YUMUSAMA = { p: "b", t: "d", k: "g", b: "p", d: "t" };
const YUMUSAMA_EKTEN_ONCE = new Set(["k"]);
// Ad değil unvan: küçük harfli kayıtta ("ayşe hanım") parça olarak kaydedilmez.
const UNVAN = new Set(["hanim", "bey", "bay", "bayan", "sayin", "abi", "abla", "usta", "hoca", "doktor", "avukat"]);
function katlaKelime(s) {
  return [...s].map(katla).join("");
}
/** Tam adın harf biçiminden bağımsız anahtarı: "gulsah  ciftcioglu" = "Gülşah Çiftçioğlu"; "Ayşe-Kaya" ≠ "Ayşe Kaya". */
function tamAdAnahtari(s) {
  return katlaKelime(s.replace(/\s+/g, " "));
}
/** Ad kökü: "Ahmet" → Ahme + (t | d). "Melek" → Mele + (k | ardından harf gelirse ğ). Harf biçimi adDeseni ile serbest. */
function kokDeseni(v) {
  const son = [...v].pop();
  const yum = YUMUSAMA[katla(son)];
  if (!yum) return adDeseni(v);
  const bak = YUMUSAMA_EKTEN_ONCE.has(katla(son)) ? "(?=\\p{L})" : "";
  return `${adDeseni(v.slice(0, -son.length))}(?:${adDeseni(son)}|[${[...HARF_SINIFI[yum]].join("")}]${bak})`;
}
/** Kayıttaki ad parçaları: harf olmayan her işaret ayırır ("Ayşe-Nur" · "Yılmaz, Ahmet" · "Ahmet Yılmaz." · "(Çiftçioğlu)"). */
function adParcalari(s) {
  return s.split(/[^\p{L}]+/u).filter(Boolean);
}
/** Parçalardan ad deseni: aralarında boşluk · tire · virgül · nokta · kesme · parantez (1-3 işaret, köşeli parantez değil). */
function parcaliDesen(parcalar) {
  return parcalar.map((p, i) => (i === parcalar.length - 1 ? kokDeseni(p) : adDeseni(p))).join("[^\\p{L}\\p{N}\\[\\]]{1,3}");
}
// Yer tutucunun içi ("[KISI_1]") ikinci geçişte ad kökü sayılmaz.
const YER_TUTUCU_ICI = `(?!(?:${MASKE_TURLERI.join("|")})_\\d)`;

/** Girişi tek biçime getirir: NFC (birleşik işaretli ü/ş/ç → tek harf) + JS toLowerCase'in "i̇"si → "i". */
function nfc(s) {
  return s.normalize("NFC").replace(/i\u0307/g, "i");
}

/** Yer tutucu türünü katlar: "Kişi" · "KİŞİ" · "kisi" → "KISI" · "E-posta" → "EPOSTA". */
function turKatla(s) {
  return [...s].map(katla).join("").toUpperCase().replace(/-/g, "");
}

// Geri koyma ve kapı — köşeli parantez bizim biçimimizdir (#136 onarım 3): "[" + tür + ayırıcı (_ · boşluk · tire ·
// yok) + numara + "]". Tür harf biçimi ve Türkçe harfle serbest ([KİŞİ 1] · [Tel 1] · [e-posta_01] · [KİŞİ1]).
//  · bu istekte üretilmiş yer tutucuysa değerine döner;
//  · üretilmemişse ve (tür bu istekte üretildiyse · tür BÜYÜK harfle yazıldıysa · ayırıcı alt çizgiyse) BOZUK:
//    model yer tutucuyu bozdu ya da uydurdu ("[KISI_99]", "[SİTE 1]" SİTE üretilmemişken);
//  · üretilmemiş türün doğal yazılışı ("[Site 1] ana sayfa", istekte site yoksa) dokunulmadan geçer.
const PARANTEZLI = /\[\s*(\p{L}(?:[\p{L}-]{0,7}\p{L})?)\s*([_\s-]?)\s*(\d{1,4})\s*\]/gu;
// Model köşeli parantezi düşürürse: yalnız BÜYÜK harfli, alt çizgili çıplak biçim ("KISI_1").
const CIPLAK = new RegExp(`(?<![\\[\\w])(${MASKE_TURLERI.join("|")})_(\\d+)(?![\\w\\]])`, "g");
// Kapı — geri koymadan sonra YALNIZ modelin yer tutucudan türettiği biçim BOZUK sayılır:
//  (a) tür + alt çizgi + numara, hangi parantezle ya da harf biçimiyle olursa olsun ([KISI_99] · {tel_9} · KİŞİ_3):
//      Türkçe cümlede alt çizgi geçmez; tanınmadıysa numara bilinmiyor demektir.
//  (b) Türkçede doğal olmayan ASCII yazılış + numara ("KISI 1", "Eposta2"): "Kişi 2", "KİŞİ 2 KİŞİLİK",
//      "e-posta 1 kez" doğal yazılıştır ve geçer.
//  (c) geri konamayan köşeli parantezli biçim (PARANTEZLI açıklaması: "[KİŞİ 9]", "[SİTE 1]" site yokken).
// Doğal cümleler ("NOT 1: KDV dahil", "TUTAR 100 TL", "SİTE 3 sayfa", "(not 2)", istekte site yokken "[Site 1]")
// reddedilmez.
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
  const yuzeyden = new Map();   // "TUR\u0000yazılış" → yer tutucu: aynı yazılış hep aynı yer tutucu
  const yerden = new Map();     // yer tutucu (büyük harf) → yerine geçtiği yazılış (tek)
  const tamAd = new Map();      // yer tutucu → kayıtlı tam ad (yazılış ondan yalnız harf biçimiyle ayrılıyorsa)
  const sayac = Object.fromEntries(MASKE_TURLERI.map((t) => [t, 0]));
  const kayitli = [];           // { tur, deger, re, parca?, kisa? } — uzun değer önce uygulanır
  let adKokleri = null;         // kayıtlı ad parçalarının yapışık (sticky) deseni (kısa ad ek denetimi)

  /**
   * Bir yer tutucu = bir yazılış (#136 onarım 4). "Ali" ve "alışveriş"in "alı"sı ayrı yer tutucu alır; geri koyma
   * yer tutucuyu yalnız yerine geçtiği karakterlere döndürür, model hangi eki eklerse eklesin kelime bozulmaz.
   */
  function yerTutucu(tur, deger, yuzey = deger) {
    const k = `${tur}\u0000${yuzey}`;
    let y = yuzeyden.get(k);
    if (!y) {
      sayac[tur] += 1;
      y = `[${tur}_${sayac[tur]}]`;
      yuzeyden.set(k, y);
      yerden.set(y, yuzey);
      // Tam ad (iki+ parça) yalnız harf biçimiyle ayrılıyorsa taslakta kayıtlı yazılışla döner ("gulsah ciftcioglu"
      // → "Gülşah Çiftçioğlu"); ayırıcısı farklı yazılış ("Ayşe-Kaya") birebir döner.
      if (tur === "KISI" && /\s/.test(deger) && yuzey !== deger && tamAdAnahtari(yuzey) === tamAdAnahtari(deger)) tamAd.set(y, deger);
    }
    return y;
  }

  /** Geri konacak metin: yer tutucunun yerine geçtiği yazılış (KISI tam adı harf biçimi farkında kayıtlı yazılış). */
  function geriDeger(y) {
    return tamAd.get(y) ?? yerden.get(y);
  }

  /**
   * Kısa ad kökü kelimenin başındaysa: ardındaki harfler ad eki dizisi mi ya da başka kayıtlı ad parçasıyla mı
   * başlıyor ("Canumut"). Değilse kelime sıradan kelimedir ("alıyor", "tanıtım") ve maskelenmez.
   */
  function kisaAdEkiMi(sonrasi) {
    if (!sonrasi) return true;
    const k = katlaKelime(sonrasi);
    if (ADIN_EKI.test(k)) return true;
    // Kayıtlı parçanın kendi deseniyle (harf biçimi + yumuşama: "AliAhmedin"), metnin başına yapışık.
    adKokleri ??= kayitli.filter((x) => x.tur === "KISI" && x.parca).map((x) => new RegExp(x.re.source, "uy"));
    return adKokleri.some((re) => { re.lastIndex = 0; return re.test(sonrasi); });
  }

  /** Bilinen bir kişisel değeri kaydeder (ad desenle bulunamaz; çağıran verir). */
  function deger(tur, ham) {
    if (ham === null || ham === undefined || typeof ham === "object") return;
    const s = nfc(String(ham)).trim();
    if (!s || !MASKE_TURLERI.includes(tur)) return;
    const ekle = (v, re, ek = {}) => {
      if (!kayitli.some((x) => x.tur === tur && x.deger === v)) { kayitli.push({ tur, deger: v, re, ...ek }); adKokleri = null; }
    };
    if (tur === "KISI") {
      // Kayıt noktalamadan bağımsız parçalanır (#136 onarım 4): harf olmayan her işaret ayırır ("Ayşe-Nur Kaya" →
      // Ayşe · Nur · Kaya + "Ayşe-Nur" + tam ad · "Yılmaz, Ahmet" → Yılmaz · Ahmet · "Ahmet Yılmaz." → sondaki nokta
      // atılır). Tam ad ve bitişik parça ("Ayşe-Nur") metinde boşluk · tire · virgül · nokta ile yazılsa da eşleşir.
      // 3+ harfli her parça ayrıca kaydedilir (metinde yalnız ad geçebilir); kayıt küçük harfle girilse de parçalanır,
      // yalnız unvan ("hanım", "bey") parça sayılmaz. Sol sınır: harf değil (Türkçe harfler \b ile çalışmaz,
      // CLAUDE.md §1; rakamdan sonra da ad: "2Gülşah"). Sağda sınır yok (önek maskesi): yalnız kök değiştirilir, ek
      // metinde kalır; kısa adda ek dizisi denetlenir (kisaAdEkiMi). Harf biçimi serbest: alıcı adını küçük, BÜYÜK ya
      // da Türkçe harfsiz yazabilir.
      const parcalar = adParcalari(s);
      if (parcalar.length === 0) return;
      const desen = (ps) => {
        const n = [...ps.join("")].length;
        const govde = ps.length > 1 ? parcaliDesen(ps) : n < 3 ? adDeseni(ps[0]) : kokDeseni(ps[0]);
        return new RegExp(`(?<!\\p{L})${YER_TUTUCU_ICI}${govde}${n < 3 ? "(?![\\p{L}\\p{N}_])" : ""}`, "gu");
      };
      const tam = s.replace(/^[^\p{L}]+/u, "").replace(/[^\p{L})]+$/u, "");
      const parcaEki = (p) => ({ parca: true, kisa: [...p].length >= 3 && [...p].length <= KISA_AD });
      if (parcalar.length === 1) {
        if ([...tam].length >= 2) ekle(tam, desen(parcalar), parcaEki(tam));
        return;
      }
      ekle(tam, desen(parcalar));
      // Boşlukla ayrılmış kelime içinde işaretli bitişik ad ("Ayşe-Nur"): kendi başına da kayıt.
      for (const k of tam.split(/\s+/)) {
        const kp = adParcalari(k);
        if (kp.length > 1 && kp.length < parcalar.length) ekle(k.replace(/^[^\p{L}]+|[^\p{L}]+$/gu, ""), desen(kp));
      }
      for (const p of parcalar) {
        const n = [...p].length;
        if (n >= 3 && !UNVAN.has(katlaKelime(p))) ekle(p, desen([p]), parcaEki(p));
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
    const sirali = [...kayitli].sort((a, b) => b.deger.length - a.deger.length);
    const uygula = (x) => {
      x.re.lastIndex = 0;
      m = m.replace(x.re, (yuzey, yer, tum) => {
        if (x.kisa && !kisaAdEkiMi(tum.slice(yer + yuzey.length).match(/^\p{L}*/u)[0])) return yuzey;
        return yerTutucu(x.tur, x.deger, yuzey);
      });
    };
    // Sıra (#136 onarım 4): kayıtlı iletişim değerleri → e-posta · bağlantı · IG desenleri → ad. Adres ve bağlantı
    // bir bütün olarak maskelenir; içindeki ad parçası ("gulsah.ciftcioglu@…") adresi bölmez, geri yazımda bozmaz.
    for (const x of sirali) if (x.tur !== "KISI") uygula(x);
    m = m.replace(EPOSTA_DESENI, (v) => yerTutucu("EPOSTA", v));
    m = m.replace(BAGLANTI_DESENI, (v) => {
      const kuyruk = v.match(/[.,;:!?]+$/)?.[0] ?? "";
      const govde = kuyruk ? v.slice(0, -kuyruk.length) : v;
      return yerTutucu("SITE", govde) + kuyruk;
    });
    m = m.replace(IG_DESENI, (v) => yerTutucu("IG", v));
    // Bitişik ad ("Nurayşe", kayıt "Ayşe Nur"): ikinci parça ilk geçişte kelime başında değildi; yer tutucudan
    // sonra kelime başı olur. Değişiklik bitene dek (en çok parça sayısı kadar) yalnız KISI yeniden geçer.
    const adlar = sirali.filter((x) => x.tur === "KISI");
    for (let i = 0; i <= adlar.length; i++) {
      const once = m;
      for (const x of adlar) uygula(x);
      if (m === once) break;
    }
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
      .replace(PARANTEZLI, (y, tur, _ayirici, n) => {
        const t = turKatla(tur);
        if (!MASKE_TURLERI.includes(t)) return y;
        return geriDeger(`[${t}_${Number(n)}]`) ?? y;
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
    // Bozuk sayısı = isaretle'nin koyduğu ████ sayısı (metinde önceden olan ████ çıkarılır).
    const bozuk = (isaretle(metin).match(/████/g) ?? []).length - (metin.match(/████/g) ?? []).length;
    return { metin, bozuk };
  }

  /** Geri koymadan kalan köşeli parantezli biçim bozuk mu (PARANTEZLI açıklaması). */
  function parantezBozuk(tur, ayirici) {
    const t = turKatla(tur);
    if (!MASKE_TURLERI.includes(t)) return false;
    const buyuk = tur === tur.toLocaleUpperCase("tr") && /\p{Lu}/u.test(tur);
    return ayirici === "_" || sayac[t] > 0 || buyuk;
  }

  function isaretle(girdi) {
    if (typeof girdi !== "string") return girdi;
    return girdi
      .replace(PARANTEZLI, (y, tur, ayirici) => (parantezBozuk(tur, ayirici) ? "████" : y))
      .replace(BOZUK_ALT_CIZGI, "████").replace(BOZUK_YAPAY, "████");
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
