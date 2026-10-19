// uyum.js — ticari elektronik ileti uyum katmanı (6563 / Yön. m.8, m.9 + KVKK).
//
// NEDEN AYRI DOSYA: bu kurallar denetlenebilir olmalı. `index.ts` 6.700 satır;
// uyum mantığı orada kaybolur. Burası saf JS + saf fonksiyon → tarayıcıda
// test edilebilir (test/uyum-test.html), Deno'da import edilir.
//
// ⚠️ BULUNUŞ (20 Ağu 2026): `owner_compliance` tablosu 0047'den beri VAR ve
// yasal kimlik alanlarını tutuyor — ama `claude-proxy/index.ts` bu tabloyu
// HİÇ okumuyordu (grep: 0 eşleşme). Uyum yalnız n8n `mail-outbound.json`
// içinde uygulanıyordu; edge function'ın Gmail'e doğrudan çıkan yolları
// (recla_send_email, dispatchEmailBatch) imzasız/kontrolsüz gidiyordu.
// Bu dosya o boşluğu kapatır.

/**
 * Türkçe-duyarlı kelime başı sınırı. JavaScript'te \b ASCII tabanlıdır:
 * "ücretsiz", "Şti", "müşterimiz", "öncü" gibi Türkçe harfle başlayan/biten
 * kalıplarda sınır oluşmaz ve regex HİÇ eşleşmez. Bu oturumda üç kez aynı
 * aileden bug çıktı — Türkçe üründe \b mayındır, bunun yerine bunu kullan.
 */
const TR_ONCE = "(?<![a-zA-ZçğıöşüÇĞİÖŞÜ])";

/**
 * KARŞILAŞTIRMA katlaması — Recla/CLAUDE.md §2. `app/index.html` içindeki
 * `rcTrKatla`'nın birebir kopyası (edge function tarayıcı kodunu import edemez).
 * İki metni karşılaştırırken İKİ TARAFA DA uygula; görüntülenecek metni katlama.
 *   "İŞLETME" · "işletme" · "Işletme" → "isletme"   "EMAIL" · "email" → "email"
 * toLowerCase() "İ"yi "i̇"ye, toLocaleLowerCase("tr") ASCII "I"yı "ı"ya bozar;
 * ikisi de yanlış. Burada İ · I · i · ı hepsi "i", aksanlar silinir.
 * Canlı arıza (v248): tr-TR küçültme "LOREM IPSUM" alıntısını "lorem ıpsum"a
 * çeviriyor, "Lorem ipsum" yazan mesaj verbatim kapısında reddediliyordu.
 */
export function trKatla(metin) {
  return String(metin ?? "")
    .normalize("NFD")                 // İ→I+nokta, ş→s+çengel, ğ→g+kısaltma…
    .replace(/[\u0300-\u036f]/g, "")  // birleşen işaretleri at
    .replace(/ı/g, "i")               // ı'nın birleşen işareti yok, elle
    .toLowerCase();                   // artık saf ASCII — yerel tuzağı yok
}

/** Katlanmış metinle eşleşecek elle yazılmış regex kaynağını katlar (§2).
 *  Büyük harfli kaçış (\S \W \D \B) küçülünce anlamı değişir → yüklemede patla. */
function katliKalip(kaynak) {
  if (/\\[A-Z]/.test(kaynak)) throw new Error(`katliKalip: büyük harfli kaçış katlanamaz: ${kaynak}`);
  return trKatla(kaynak);
}

/** Gönderime izin veren TEK İYS durumu. */
export const IYS_ONAYLI = "approved";

/** m.8/2 gereği her iletide bulunması zorunlu kimlik alanları. */
export const ZORUNLU_KIMLIK = ["legal_name", "mersis_no", "address", "contact_phone"];

/** Ticari ileti konu öneki (Yön. m.8 — iletinin ticari niteliği belli olmalı). */
export const KONU_ONEKI = "Tanıtım: ";

/**
 * ⛔ İYS KAPISI — owner başına, global değil.
 * Onay yoksa gönderim yok. Kimlik alanı eksikse de yok: unvanı/MERSİS'i
 * olmayan ileti zaten mevzuata aykırı gider.
 * @param {{iys_status?:string, legal_name?:string, mersis_no?:string, address?:string, contact_phone?:string}|null} c
 * @returns {{gecer:boolean, sebep:string}}
 */
export function iysKapisi(c) {
  if (!c) return { gecer: false, sebep: "uyum kaydı yok (owner_compliance satırı açılmamış)" };
  if (c.iys_status !== IYS_ONAYLI) {
    return {
      gecer: false,
      sebep: `İYS durumu "${c.iys_status ?? "none"}": onay gelmeden ileti gönderilmez` +
             (c.iys_basvuru_no ? ` (başvuru: ${c.iys_basvuru_no})` : ""),
    };
  }
  const eksik = ZORUNLU_KIMLIK.filter((k) => !String(c[k] ?? "").trim());
  if (eksik.length) {
    return { gecer: false, sebep: `yasal kimlik eksik (m.8/2): ${eksik.join(", ")}` };
  }
  return { gecer: true, sebep: "İYS onaylı, kimlik tam" };
}

/**
 * Ret bağlantısı — owner'ın kendi taban adresi + lead'e özel token.
 * Token 64 hane hex (0056: ensure_unsub_token). Ham lead_id ASLA kullanılmaz.
 *
 * ⛔ BİÇİM QUERY'DİR, PATH DEĞİL: `/ret?t=<token>`.
 * Canlıda ölçüldü (21 Ağu, sahte token ile — gerçek token GET'i ret'i
 * tetikleyip lead'i listeden düşürürdü):
 *     /ret?t=<token>       → 200 ✅   (ürettiğimiz biçim)
 *     /ret.html?t=<token>  → 200 ✅   (varsayılan taban)
 *     /ret/<token>         → 404 ⛔   (Vercel path-rewrite'ı çalışmıyor)
 * 404 veren ret bağlantısı m.9/4'ü ihlal eder — tek tık, girişsiz çıkış
 * hakkı fiilen yok demektir. Biçim testle kilitli; path biçimine dönmek
 * için bilinçli bir değişiklik ve testin güncellenmesi gerekir.
 *
 * Sondaki eğik çizgi de kırpılır: `/ret/?t=` 308 yönlendirme veriyordu —
 * çalışıyor ama gereksiz sıçrama, bazı katı tarayıcılar işaretliyor.
 */
export function retLinki(compliance, token) {
  const taban = String(compliance?.unsub_base_url ?? "https://recla.app/ret.html")
    .replace(/[?#].*$/, "")
    .replace(/\/+$/, "");
  return `${taban}?t=${encodeURIComponent(token ?? "")}`;
}

/**
 * ⭐ YASAL İMZA BLOĞU — YAPISI burada, DEĞERLERİ owner_compliance'tan.
 * Çok kiracılı: başka müşteri girdiğinde KENDİ unvanı/MERSİS'i basılır,
 * asla PCS'ninkiler. Bu yüzden fonksiyon sabit metin tutmaz.
 * @param {object} compliance owner_compliance satırı
 * @param {string} token lead'e özel ret token'ı
 */
export function imzaBlogu(compliance, token, { yerTutucu = false } = {}) {
  if (!compliance) return null;
  const s = [];
  // İmza unvanla başlar; ayraç satırı yok (görünen metinde em dash yok).
  const unvan = String(compliance.legal_name ?? "").trim();
  if (unvan) s.push(unvan);
  const mersis = String(compliance.mersis_no ?? "").trim();
  if (mersis) s.push(`MERSİS: ${mersis}`);
  const adres = String(compliance.address ?? "").trim();
  if (adres) s.push(adres);
  const tel = String(compliance.contact_phone ?? "").trim();
  if (tel) s.push(`Tel: ${tel}`);
  s.push("");
  s.push("Bu ileti ticari elektronik iletidir.");
  s.push(`Listeden çıkmak için: ${yerTutucu ? RET_YER_TUTUCU : retLinki(compliance, token)}`);
  return s.filter((x) => x !== null && x !== undefined).join("\n");
}

// ── KİKS §EP · yasal ek onaydan ÖNCE metne girer, gönderimde yalnız ret bağlantısı doldurulur ─────────
// Onay penceresi gövde + yasal imza + ret bağlantısını TAM gösterir ve mühür tam metni kapsar. Ret bağlantısı
// alıcıya özel anahtar taşıdığı için ekranda ve mühürde bu sabit yer tutucu durur; gönderimde YALNIZ o doldurulur.
export const RET_YER_TUTUCU = "[kişiye özel ret bağlantısı]";

/**
 * Onaya hazır e-posta metni (taslak anı): "Subject: <önekli konu>\n\n<gövde>\n\n<yer tutuculu yasal ek>".
 * Uyum kaydı (yasal kimlik) yoksa null: yasal eksiz taslak gönderilemez (İYS).
 */
export function onayaHazirEposta(konu, govde, compliance) {
  const blok = imzaBlogu(compliance, null, { yerTutucu: true });
  if (!blok) return null;
  const g = String(govde ?? "").trim();
  return `Subject: ${konuyaOnekEkle(konu)}\n\n${g}\n\n${blok}`;
}

/**
 * Onaylı metni gönderime açar (gönderim anı). Tek izinli fark: yer tutucu → alıcının ret bağlantısı.
 * Konu satırı yok · konu öneki yok · yasal kimlik yok · yasal ek metnin sonunda birebir değil · yer tutucu
 * tam bir kez değil · ret anahtarı yok → gönderim 0. Varsayılan RET.
 * @returns {{gecer:true, konu:string, govde:string} | {gecer:false, sebep:string}}
 */
export function onayliEpostaAc(icerik, compliance, token) {
  const m = /^Subject: ([^\r\n]+)\r?\n\r?\n([\s\S]*)$/.exec(String(icerik ?? ""));
  if (!m) return { gecer: false, sebep: "konu_yok" };
  const konu = m[1];
  if (konuyaOnekEkle(konu) !== konu) return { gecer: false, sebep: "konu_oneki_yok" };
  const blok = imzaBlogu(compliance, null, { yerTutucu: true });
  if (!blok) return { gecer: false, sebep: "yasal_kimlik_yok" };
  const govde = m[2];
  if (!govde.endsWith(`\n\n${blok}`)) return { gecer: false, sebep: "yasal_ek_yok" };
  if (String(icerik).split(RET_YER_TUTUCU).length !== 2) return { gecer: false, sebep: "yer_tutucu_sayisi" };
  if (!token || typeof token !== "string") return { gecer: false, sebep: "ret_baglantisi_yok" };
  return { gecer: true, konu, govde: govde.replace(RET_YER_TUTUCU, retLinki(compliance, token)) };
}

/** Metin onaya hazır mı (gönderimde açılabilir mi)? Ret anahtarı olmadan biçimi sınar. */
export function onayaHazirMi(icerik, compliance) {
  const r = onayliEpostaAc(icerik, compliance, "-");
  return r.gecer ? { gecer: true } : r;
}

/** Gövdeye imzayı ekler (zaten varsa tekrar etmez). */
export function govdeyeImzaEkle(govde, compliance, token) {
  const blok = imzaBlogu(compliance, token);
  if (!blok) return govde;
  const g = String(govde ?? "").trimEnd();
  if (g.includes("Bu ileti ticari elektronik iletidir")) return g; // çift imza yok
  return `${g}\n\n${blok}`;
}

/** Konuya "Tanıtım: " önekini ekler (zaten varsa tekrar etmez). */
export function konuyaOnekEkle(konu) {
  const k = String(konu ?? "").trim();
  if (!k) return KONU_ONEKI.trim();
  if (trKatla(k).startsWith(trKatla(KONU_ONEKI.trim()))) return k;
  return KONU_ONEKI + k;
}

// --------------------------------------------------- doldurulmamış yer tutucu

/**
 * Şablon artığı kalıpları. Model "Merhaba [Lead Adı]," gibi bir yer tutucu
 * bırakırsa mesaj anında "toplu mail" olarak okunur ve bütün authenticity
 * çalışması boşa gider — üstelik ürünün kendi denetim aracı tam olarak bu
 * kusuru (X10 vakası: "Add your promotional text…") lead sitelerinde arıyor.
 * Kendi mesajımızda bulunması kabul edilemez.
 */
const YER_TUTUCU_KALIPLARI = [
  /\[[^\]\n]{1,60}\]/g,            // [Lead Adı] · [İşletme]
  /\{\{[^}\n]{1,60}\}\}/g,         // {{isim}}
  /\{[A-Za-zÇĞİÖŞÜçğıöşü_ ]{2,40}\}/g, // {isim}
  /<[A-ZÇĞİÖŞÜ][^>\n]{1,50}>/g,    // <İşletme Adı>
  /\bXXX+\b/g,
];

/** Ret linkini yanlışlıkla yakalamamak için maskele (içinde köşeli parantez yok ama URL güvenliği). */
function urlleriMaskele(m) {
  // §EP: onaylı metindeki sabit ret yer tutucusu doldurulmamış şablon artığı değildir.
  return String(m ?? "").split(RET_YER_TUTUCU).join("\u0000".repeat(RET_YER_TUTUCU.length))
    .replace(/https?:\/\/\S+/g, (u) => "\u0000".repeat(u.length));
}

/**
 * Metinde doldurulmamış yer tutucu var mı?
 * @returns {{temiz:boolean, bulunanlar:string[]}}
 */
export function yerTutucuBul(metin) {
  const guvenli = urlleriMaskele(metin);
  const bulunanlar = [];
  for (const re of YER_TUTUCU_KALIPLARI) {
    re.lastIndex = 0;
    let m;
    while ((m = re.exec(guvenli)) !== null) {
      const parca = metin.slice(m.index, m.index + m[0].length);
      if (parca.trim()) bulunanlar.push(parca);
    }
  }
  return { temiz: bulunanlar.length === 0, bulunanlar: [...new Set(bulunanlar)] };
}

/**
 * Bilinen yer tutucuları lead verisiyle doldurmayı dener; kalanı raporlar.
 * @param {string} metin
 * @param {{business_name?:string, district?:string, contact_name?:string}} lead
 * @returns {{metin:string, temiz:boolean, kalanlar:string[]}}
 */
export function yerTutuculariDoldur(metin, lead) {
  let m = String(metin ?? "");
  const ad = String(lead?.business_name ?? "").trim();
  const ilce = String(lead?.district ?? "").trim();
  if (ad) {
    // [Lead Adı] · [İşletme Adı] · {{firma}} · <Firma> gibi ad alanları
    m = m.replace(/[\[{<]{1,2}\s*(lead\s*ad[ıi]|i̇?şletme\s*ad[ıi]|firma\s*ad[ıi]|firma|işletme|lead|company|business\s*name)\s*[\]}>]{1,2}/gi, ad);
  }
  if (ilce) {
    m = m.replace(/[\[{<]{1,2}\s*(şehir|il|ilçe|city|district|lokasyon)\s*[\]}>]{1,2}/gi, ilce);
  }
  // Hitap artığı: "Merhaba ," / "Selam ," gibi boşluk kalırsa toparla
  m = m.replace(/\b(Merhaba|Selam|Sayın)\s*,/g, "$1,");
  const { temiz, bulunanlar } = yerTutucuBul(m);
  return { metin: m, temiz, kalanlar: bulunanlar };
}

// ------------------------------------------------- uydurma sosyal kanıt kapısı

/**
 * "Biz şu kadar müşteriye şu kadar sonuç sağladık" kalıpları.
 * Bu iddialar YALNIZCA owner.sales_profile.social_proof doluysa kurulabilir.
 */
const KANIT_IDDIA_KALIPLARI = [
  // 73 müşterimiz · 10'dan fazla firmaya · 200+ işletme
  /\b\d{1,6}\s*(?:\+|['’]?d[ae]n\s+fazla)?\s*(?:müşteri(?:miz|ye|mize)?|klient(?:imiz)?|firma(?:ya|mız|mıza)?|işletme(?:ye|miz)?|marka(?:ya|mız)?|zincir(?:e|imiz)?)\b/gi,
  // %30 daha fazla · %30 artış · %30 oranında
  /%\s*\d{1,3}\s*(?:daha\s+fazla|artış|büyüme|oranında|yükseliş)/gi,
  // 3 kat · 2 katına
  /\b\d{1,3}\s*kat(?:ın[ae])?\b/gi,
  // yüzlerce/binlerce müşteri
  /\b(?:yüzlerce|binlerce|onlarca)\s+(?:müşteri|firma|işletme|marka)/gi,
];

/** Bu fiiller iddiayı "bizim başarımız" hâline getirir. */
const KANIT_FIIL = /(yardımcı\s+ol|sağla|kazandır|artır|ulaştır|çıkar|büyüt|getir)\w*/i;

/**
 * "BİZ" çerçevesi — rakamın gönderene ait olduğunu gösteren işaretler.
 * Yalnız bu çerçevede lead rakamı sızması sayılır; "sizin N yorumunuz"
 * kalıbı (ikinci şahıs) güç teslimidir ve serbesttir.
 */
// ⚠️ \b MAYINI (bkz. yukarıdaki uyarı): "müşterimiz" ü ile başladığı için
// baştaki \b hiç oluşmuyordu — bu kalıp yalnız "sağladık" gibi ASCII
// başlayan alternatifler sayesinde çalışıyor görünüyordu. TR_ONCE ile
// düzeltildi; sonda sınır yok ki Türkçe ekler ("müşterimize") yakalansın.
const BIZ_CERCEVESI = new RegExp(TR_ONCE +
  "(müşterimiz|klientimiz|bizim|biz\\s|olarak\\s+\\S+|firmamız|ekibimiz|yardımcı\\s+olduk|sağladık|kazandırdık|ulaştırdık|artırdık|çalıştığımız)", "i");

function socialProofDolu(salesProfile) {
  const sp = salesProfile?.social_proof;
  if (!sp) return false;
  if (Array.isArray(sp)) return sp.some((x) => String(x ?? "").trim().length > 3);
  return String(sp).trim().length > 3;
}

/**
 * ⛔ UYDURMA SOSYAL KANIT KAPISI.
 * owner.sales_profile.social_proof BOŞSA, mesajda sayısal başarı iddiası
 * bulunamaz. Mesajın gücü GÖZLEMDEN gelir (sitede gerçekten görülen şey),
 * kanıt iddiasından değil.
 *
 * BULUNUŞ (20 Ağu, canlı): model "73 müşterimizin %30 daha fazla sipariş
 * almasına yardımcı olduk" yazdı — Recla'nın hiç müşterisi yok. Üstelik 73,
 * lead'in kendi Google yorum sayısıydı (bkz. leadRakamiSizdiMi).
 *
 * @returns {{gecer:boolean, sebep:string, bulunanlar:string[]}}
 */
export function sosyalKanitKapisi(metin, salesProfile) {
  if (socialProofDolu(salesProfile)) {
    return { gecer: true, sebep: "sales_profile.social_proof dolu: iddia serbest", bulunanlar: [] };
  }
  const m = String(metin ?? "");
  const bulunanlar = [];
  for (const re of KANIT_IDDIA_KALIPLARI) {
    re.lastIndex = 0;
    let x;
    while ((x = re.exec(m)) !== null) {
      // İddia sayılması için yakınında "başarı fiili" olmalı: salt "3 kat"
      // ya da lead'in kendi verisini anlatan cümle yakalanmasın.
      const pencere = m.slice(Math.max(0, x.index - 120), Math.min(m.length, x.index + x[0].length + 120));
      if (KANIT_FIIL.test(pencere)) bulunanlar.push(x[0].trim());
    }
  }
  if (bulunanlar.length) {
    return {
      gecer: false,
      sebep: "sales_profile.social_proof BOŞ ama mesajda sayısal başarı iddiası var: uydurma",
      bulunanlar: [...new Set(bulunanlar)],
    };
  }
  return { gecer: true, sebep: "iddia yok", bulunanlar: [] };
}

/**
 * ⛔ LEAD RAKAMI SIZMASI — lead'in KENDİ sayısı (yorum sayısı, puan) bizim
 * referansımıza dönüşemez. social_proof dolu olsa bile bu yasak.
 * "73 müşterimize yardımcı olduk" + lead'in yorum sayısı 73 → kesin uydurma.
 * @param {string} metin @param {{raw?:any, score?:number}} lead
 */
export function leadRakamiSizdiMi(metin, lead) {
  const m = String(metin ?? "");
  const raw = lead?.raw ?? {};
  const adaylar = [raw.userRatingCount, raw.rating, lead?.score]
    .map((n) => Number(n)).filter((n) => Number.isFinite(n) && n >= 3);
  const sizanlar = [];
  for (const sayi of adaylar) {
    const re = new RegExp(`\\b${String(sayi).replace(".", "[.,]")}\\s*(?:\\+|['’]?d[ae]n\\s+fazla)?\\s*(?:müşteri\\w*|klient\\w*|firma\\w*|işletme\\w*|marka\\w*)`, "gi");
    let x;
    while ((x = re.exec(m)) !== null) {
      const pencere = m.slice(Math.max(0, x.index - 120), Math.min(m.length, x.index + x[0].length + 120));
      if (!KANIT_FIIL.test(pencere)) continue;
      // ⭐ SAHİPLİK ÇERÇEVESİ (kullanıcı kararı, 20 Ağu): yasak olan şey
      // lead'in rakamını BİZİM referansımıza çevirmek. Aynı rakamı ONUN
      // gücü olarak teslim etmek serbesttir ve istenen şeydir:
      //   ✗ "73 müşterimize yardımcı olduk"      → sızma
      //   ✓ "Google'da 73 yoruma ulaşmış bir işletmesiniz" → güç teslimi
      if (BIZ_CERCEVESI.test(pencere)) sizanlar.push(x[0].trim());
    }
  }
  return { sizdi: sizanlar.length > 0, sizanlar: [...new Set(sizanlar)] };
}

// ------------------------------------------- olmayan kampanyadan bahsetmeme

/**
 * ⛔ OLMAYAN İNDİRİMDEN BAHSEDİLMEZ (kullanıcı kuralı, 20 Ağu).
 * Canlı vaka: PS'te "ilk ay için özel bir indirimimiz olmasa da kurulum
 * ücretsizdir" yazdı. Olmayan bir kampanyayı olumsuzlayarak anmak, alıcının
 * aklına o kampanyayı sokar ve mesajı pazarlık zeminine çeker.
 * Kural basit: indirim/kampanya YOKSA kelime hiç geçmez.
 */
const OLMAYAN_INDIRIM_KALIPLARI = [
  /indirim\w*\s+(?:olmasa\s+da|yok\s+ama|bulunmasa\s+da|sunmasak\s+da|veremesek\s+de)/gi,
  /(?:özel\s+bir\s+)?(?:indirim|kampanya|promosyon)\w*\s*(?:m[ıi]z)?\s*(?:olmasa|yok|bulunmuyor|mevcut\s+değil)/gi,
  /(?:indirim|kampanya)\s+(?:yapmıyoruz|sunmuyoruz|veremiyoruz)/gi,
];

/**
 * @returns {{gecer:boolean, sebep:string, bulunanlar:string[]}}
 */
export function olmayanKampanyaKapisi(metin) {
  const m = String(metin ?? "");
  const bulunanlar = [];
  for (const re of OLMAYAN_INDIRIM_KALIPLARI) {
    re.lastIndex = 0;
    let x;
    while ((x = re.exec(m)) !== null) bulunanlar.push(x[0].trim());
  }
  if (bulunanlar.length) {
    return {
      gecer: false,
      sebep: "olmayan indirim/kampanyadan bahsedilmiş: olumsuzlayarak anmak da yasak",
      bulunanlar: [...new Set(bulunanlar)],
    };
  }
  return { gecer: true, sebep: "temiz", bulunanlar: [] };
}

// --------------------------------------------------- teklif taahhüdü kapısı

/**
 * Fiyat / ücretsizlik / indirim TAAHHÜDÜ kalıpları.
 * Bunlar YALNIZCA owner.sales_profile.price alanında kayıtlı bir teklif
 * varsa kurulabilir. Alan boşsa taahhüt cümlesi hiç kurulmaz.
 */
// ⚠️ \b KULLANMA: JavaScript'te \b ASCII tabanlıdır; "ücretsiz", "Şti",
// "kampanyalı" gibi Türkçe harfle başlayan/biten kelimelerde sınır oluşmaz
// ve kalıp hiç eşleşmez. Bu oturumda ÜÇ KEZ aynı hataya düşüldü
// (kısaltma maskesi, jenerik ad, taahhüt kalıpları). Sınır yerine
// "önünde harf yok" lookbehind'i kullanılır; sonda ek serbest bırakılır
// ki "ücretsizdir", "indirimli" gibi çekimler de yakalansın.
const TAAHHUT_KALIPLARI = [
  new RegExp(TR_ONCE + "(ücretsiz|ucretsiz|bedava|masrafsız|bedelsiz)", "gi"),
  new RegExp(TR_ONCE + "ilk\\s+ay[^.]{0,40}(ücretsiz|bedava|indirim)", "gi"),
  /%\s*\d{1,3}\s*indirim/gi,
  new RegExp(TR_ONCE + "(indirimli|promosyon|kampanyalı|hediye)", "gi"),
  new RegExp(TR_ONCE + "(deneme\\s+süresi|ücretsiz\\s+deneme)", "gi"),
  new RegExp(TR_ONCE + "(ücret\\s+almıyoruz|para\\s+almıyoruz)", "gi"),
];

function priceDolu(salesProfile) {
  const p = salesProfile?.price;
  if (!p) return false;
  if (Array.isArray(p)) return p.some((x) => String(x ?? "").trim().length > 2);
  return String(p).trim().length > 2;
}

/**
 * ⛔ TEKLİF TAAHHÜDÜ KAPISI (kullanıcı kuralı, 20 Ağu — üçüncü kez aynı desen).
 * "İlk ay kurulum ücretsiz" gibi bir taahhüt MESAJDA verilmez; teklif
 * GÖRÜŞMEDE, teşhisten sonra kurulur (motor §10: görüşme teşhis aracıdır).
 * Kayıtlı teklif yoksa mesaj taahhüt edemez — edilen taahhüt tutulmak zorundadır.
 * @returns {{gecer:boolean, sebep:string, bulunanlar:string[]}}
 */
export function teklifTaahhuduKapisi(metin, salesProfile, soguk = true) {
  // ⭐ KRİTİK AYRIM (kullanıcı, 20 Ağu): fiyat KAYDI olması, fiyatın MESAJA
  // gireceği anlamına GELMEZ. Soğuk ilk temasta rakam / "ücretsiz" / kurulum
  // vaadi YASAKTIR — price dolu olsa bile. CTA yalnız 15 dk görüşmedir;
  // teklif teşhisten SONRA, görüşmede açılır.
  // price'ın işi: (a) bu kapıyı doyurmak — yani "kaydım yok" durumunu bitirmek,
  // (b) görüşme dosyasını beslemek, (c) takip/teklif aşamasında kullanılmak.
  if (!soguk && priceDolu(salesProfile)) {
    return { gecer: true, sebep: "soğuk temas değil + kayıtlı teklif var", bulunanlar: [] };
  }
  const m = String(metin ?? "");
  const bulunanlar = [];
  for (const re of TAAHHUT_KALIPLARI) {
    re.lastIndex = 0;
    let x;
    while ((x = re.exec(m)) !== null) bulunanlar.push(x[0].trim());
  }
  if (bulunanlar.length) {
    return {
      gecer: false,
      sebep: soguk
        ? "Soğuk ilk temasta fiyat/rakam/'ücretsiz'/kurulum vaadi YASAK, kayıtlı fiyatımız olsa bile. Değer cümlesi kurabilirsin ama rakam veremezsin; CTA yalnız 15 dakikalık görüşme olsun, teklif görüşmede açılır."
        : "Kayıtlı teklif (sales_profile.price) yok ama mesajda fiyat/ücretsizlik taahhüdü var",
      bulunanlar: [...new Set(bulunanlar)],
    };
  }
  return { gecer: true, sebep: "taahhüt yok", bulunanlar: [] };
}

/**
 * ⛔ MARKA TEKRARI: aynı cümlede gönderenin marka adı iki kez geçmesin.
 * Canlı vaka: "Recla olarak, kurumsal zincirlere sunduğumuz Recla ile…"
 */
export function markaTekrariKapisi(metin, markaAdi) {
  const marka = String(markaAdi ?? "").trim();
  if (marka.length < 3) return { gecer: true, sebep: "marka adı yok", cumle: "" };
  const cumleler = safGovde(metin).split(/(?<=[.!?])\s+/);
  const re = new RegExp(marka.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "gi");
  for (const c of cumleler) {
    const n = (c.match(re) || []).length;
    if (n > 1) {
      return { gecer: false, sebep: `aynı cümlede "${marka}" ${n} kez geçiyor`, cumle: c.trim().slice(0, 120) };
    }
  }
  return { gecer: true, sebep: "marka tekrarı yok", cumle: "" };
}

// ------------------------------------------------------- mesaj biçimi kapıları

/** "Subject: …" satırını ve imza bloğunu ayıklar, saf gövdeyi verir. */
export function safGovde(metin) {
  let g = String(metin ?? "")
    .replace(/^Subject:\s*.+?(?:\r?\n){1,2}/i, "")
    .replace(/\n—\n[\s\S]*$/, ""); // eski imza biçimi (DB'de kalmış taslaklar)
  // Güncel imza (imzaBlogu): kimlik paragrafı + "Bu ileti ticari elektronik
  // iletidir." paragrafı. Sabit ibareden geriye, kimlik paragrafının başına kes.
  const i = g.indexOf("\n\nBu ileti ticari elektronik iletidir");
  if (i >= 0) {
    const k = g.lastIndexOf("\n\n", i - 1);
    g = k >= 0 ? g.slice(0, k) : "";
  }
  return g.trim();
}

/**
 * Cümle sonu SANILMAYACAK kısaltmalar. Türk şirket adları "Ltd. Şti."
 * içerdiği için bu şart: aksi hâlde ilk cümle "Toptan Al Ltd." diye
 * kesiliyor ve açılış kontrolü yanlış sonuç veriyordu (testte yakalandı).
 */
const KISALTMALAR = ["ltd", "şti", "sti", "a\\.ş", "a\\.s", "san", "tic", "vb", "örn", "no", "tel", "dr", "av", "sk", "cad", "mah"];

/** İlk cümle (nokta/soru/ünlem ya da satır sonu), kısaltmalara duyarlı. */
export function ilkCumle(metin) {
  const g = safGovde(metin)
    .replace(/^(Merhaba|Selam|Sayın)[^\n]*,\s*/i, "")   // hitap satırını atla
    .trim();
  // Kısaltmalardaki noktayı geçici olarak maskele
  const MASKE = "\u0000";
  let maskeli = g;
  for (const k of KISALTMALAR) {
    // \b ASCII tabanlı: "Şti." gibi Türkçe harfle başlayan kısaltmada
    // eşleşmiyordu (testte yakalandı). Sınır yerine boşluk/başlangıç.
    maskeli = maskeli.replace(new RegExp(`(^|[\\s(])(${k})\\.`, "gi"), `$1$2${MASKE}`);
  }
  const m = maskeli.match(/^[\s\S]*?[.!?](?=\s|$)/);
  const parca = (m ? m[0] : maskeli.split(/\n/)[0] || "");
  return parca.split(MASKE).join(".").trim();
}

/** Gönderenin kendini tanıttığı kalıplar — ilk cümlede olmamalı. */
const KIMLIK_KALIBI = /\b(recla|biz(?:im)?\s+olarak|firmam[ıi]z\s+olarak|olarak\s+size|ekibimiz)\b/i;

/**
 * İşletme adındaki jenerik parçalar — bunlar lead'i AYIRT ETMEZ.
 * Sektör adları, tüzel kişilik ekleri, jenerik ticaret kelimeleri.
 */
const JENERIK_AD_PARCASI = new Set([
  "toptan", "perakende", "ticaret", "tic", "sanayi", "san", "limited", "ltd",
  "şti", "sti", "anonim", "şirketi", "sirketi", "holding", "grup", "group",
  "merkez", "merkezi", "market", "mağaza", "magaza", "satış", "satis",
  "ürün", "urun", "ürünler", "urunler", "mall", "store", "shop", "online",
  "istanbul", "türkiye", "turkiye", "com", "www", "net",
  "ayakkabı", "ayakkabi", "tekstil", "gıda", "gida", "hırdavat", "hirdavat",
].map(trKatla));

/**
 * ⛔ AÇILIŞ KAPISI (kullanıcı kuralı, 20 Ağu): her mesajın İLK cümlesi
 * lead'e özgü gözlem/güçle başlar. "Recla olarak…" kimlik cümlesi ikinci
 * cümleye ya da kapanışa iner.
 *
 * Neden: 25 mesajın hepsi aynı kalıpla açılırsa alıcı şablonu görür; oysa
 * bütün authenticity çalışması ilk cümlenin lead'e ait olmasına dayanıyor.
 *
 * ÜÇ ÇAPA (kullanıcı onayı, 20 Ağu) — herhangi biri yeterlidir:
 *   (a) işletme adının ayırt edici parçası
 *   (b) ilçe/semt adı
 *   (c) lead'in KENDİ ÖLÇÜLEN verisi — yorum sayısı, puan, sitesinden alıntı
 * Kuralın amacı: ilk cümle bu mesajın SADECE bu firmaya yazılabileceğini
 * kanıtlamalı. "121 yorumla 4.9 puan" tanım gereği kopyalanamaz.
 * ⚠️ (c) çapası YALNIZ İLK CÜMLEDE sayılır — metnin başka yerinde değil.
 * ⚠️ Sızma kuralı ayrıdır ve değişmez: veri ONUN gücüdür ("sizin" çerçevesi),
 *    bizim referansımıza dönüşemez (bkz. leadRakamiSizdiMi).
 *
 * @param {string} metin
 * @param {{business_name?:string, district?:string, raw?:any}} lead
 * @param {{strengths?:any[], findings?:any[]}} [auditRow] denetim kaydı — (c) çapası için
 * @returns {{gecer:boolean, sebep:string, ilk:string, capa:string}}
 */
export function acilisKapisi(metin, lead, auditRow) {
  const ilk = ilkCumle(metin);
  if (!ilk) return { gecer: false, sebep: "gövde boş", ilk: "", capa: "" };
  if (KIMLIK_KALIBI.test(ilk)) {
    return { gecer: false, sebep: "ilk cümle gönderenin kimlik cümlesi: lead'e özgü gözlemle başlamalı", ilk, capa: "" };
  }
  const ilkKatli = trKatla(ilk);

  // ⭐ ÖLÇÜLEN VERİ ÖNCELİĞİ (kullanıcı kararı, 21 Ağu — canlı vaka D2).
  // Prompt "ölçülen veri varsa açılış onunla kurulur" diyordu ama model
  // sloganı seçmeye devam etti: "Dünya Trendleri Burada!" ile açtı, 121
  // yorum / 4.9 puan mesajda HİÇ geçmedi. Prompt kuralı ikna edilebilirdi —
  // kapı edilemez. Slogan alıntısı GÜÇLÜDÜR ama ikinci cümlenin işidir:
  // rakam doğrulanabilir ve rakibe kopyalanamaz, slogan ise onların zaten
  // bildiği kendi sözleridir.
  const olcum = [lead?.raw?.userRatingCount, lead?.raw?.rating]
    .map(Number).filter((n) => Number.isFinite(n) && n >= 3);
  if (olcum.length) {
    const gecti = olcum.some((n) =>
      new RegExp(`(?<![\\d.,])${String(n).replace(".", "[.,]")}(?![\\d.,])`).test(ilk));
    if (!gecti) {
      return {
        gecer: false,
        ilk,
        capa: "",
        sebep: `Bu lead'in ÖLÇÜLEN verisi var (${olcum.join(" · ")}) ama ilk cümlede geçmiyor. Açılışı bu rakamla kur, sahiplik çerçevesiyle ("${olcum[0]} yorumla ${olcum[1] ?? ""} puana ulaşmışsınız"). Siteden slogan alıntısı güçlüdür ama İKİNCİ cümlenin işidir: rakam doğrulanabilir ve kopyalanamaz, slogan onların zaten bildiği kendi sözüdür`,
      };
    }
  }

  // (a) işletme adının AYIRT EDİCİ parçası. Jenerik sektör/tüzel kişilik
  // kelimeleri sayılmaz: "Toptan sektöründe…" gibi genel bir cümle, adında
  // "Toptan" geçen her firmada özgün sanılırdı (testte yakalandı).
  const ad = String(lead?.business_name ?? "");
  const parcalar = ad.split(/[\s.,|—-]+/)
    .filter((p) => p.length >= 4 && !JENERIK_AD_PARCASI.has(trKatla(p)))
    .slice(0, 8);
  if (parcalar.some((p) => ilkKatli.includes(trKatla(p)))) {
    return { gecer: true, sebep: "lead'e özgü açılış", ilk, capa: "a-isletme-adi" };
  }

  // (b) ilçe/semt
  const ilce = String(lead?.district ?? "").trim();
  if (ilce.length >= 3 && ilkKatli.includes(trKatla(ilce))) {
    return { gecer: true, sebep: "lead'e özgü açılış", ilk, capa: "b-ilce" };
  }

  // (c) lead'in kendi ÖLÇÜLEN verisi — yalnız ilk cümlede sayılır
  const raw = lead?.raw ?? {};
  const sayilar = [raw.userRatingCount, raw.rating]
    .map((n) => Number(n)).filter((n) => Number.isFinite(n) && n >= 3);
  for (const s of sayilar) {
    // 4.9 → "4.9" veya "4,9"
    const kalip = String(s).replace(".", "[.,]");
    if (new RegExp(`\\b${kalip}\\b`).test(ilk)) {
      return { gecer: true, sebep: "lead'e özgü açılış (ölçülen veri)", ilk, capa: "c-olculen-veri" };
    }
  }
  // sitesinden birebir alıntı (denetimde bulunan güç metni)
  for (const g of (auditRow?.strengths ?? [])) {
    const alinti = String(g?.alinti ?? "").trim();
    if (alinti.length < 12) continue;
    // Alıntının ayırt edici 3+ kelimelik parçaları
    const kelimeler = alinti.split(/\s+/).filter((k) => k.length >= 4);
    for (let i = 0; i + 2 < kelimeler.length; i++) {
      const uclu = trKatla(kelimeler.slice(i, i + 3).join(" "));
      if (uclu.length >= 12 && ilkKatli.includes(uclu)) {
        return { gecer: true, sebep: "lead'e özgü açılış (site alıntısı)", ilk, capa: "c-site-alintisi" };
      }
    }
  }

  return { gecer: false, sebep: "ilk cümle lead'e özgü değil (ad/ilçe/ölçülen veri hiçbiri geçmiyor)", ilk, capa: "" };
}

/**
 * ⛔ PARAGRAF KAPISI: gövde ne tek blokta sıkışsın ne dağılsın.
 * Hedef yapı (kullanıcı, 20 Ağu): güç+gözlem / teklif / saat-CTA → 3 paragraf.
 * Alt sınır: 2 (Canlı DRAFT 3 tek paragraftı). Üst sınır: 4 — PS'e yer kalsın
 * ama mesaj mektuba dönmesin (Canlı DRAFT 1 beş paragraftı).
 * Hitap satırı ("Merhaba … ekibi,") paragraf SAYILMAZ.
 */
export function paragrafKapisi(metin, enAz = 2, enCok = 4) {
  const p = safGovde(metin)
    .split(/\n{2,}/).map((x) => x.trim())
    .filter((x) => x.length > 30)
    .filter((x) => !/^(Merhaba|Selam|Sayın)[^\n]{0,80},?$/i.test(x)); // hitap hariç
  if (p.length < enAz) {
    return { gecer: false, sebep: `gövde ${p.length} paragraf: en az ${enAz} olmalı (gözlem ve teklif ayrı nefes)`, paragrafSayisi: p.length };
  }
  if (p.length > enCok) {
    return { gecer: false, sebep: `gövde ${p.length} paragraf: en fazla ${enCok} olmalı (güç+gözlem / teklif / CTA)`, paragrafSayisi: p.length };
  }
  return { gecer: true, sebep: "paragraf yapısı uygun", paragrafSayisi: p.length };
}

/**
 * ⛔ TEK GÖZLEM KURALI: bir mesajda bir ana bulgu. Aynı arıza ikinci kez
 * anlatılırsa baskı olur. (Canlı DRAFT 2: "üç kez tekrarlanıyor" bulgusu
 * iki ayrı paragrafta anlatılmıştı.)
 * Bulgu tipine göre çekirdek kelimeler sayılır; 2+ paragrafta geçerse red.
 */
// ⚠️ TÜRKÇE MORFOLOJİSİ: kalıplar KÖKE indirgenmiştir. Tam kelime aramak
// çalışmıyor çünkü ekler kökü değiştiriyor: "başlık" → "başlığınızı"
// (k→ğ yumuşaması), "tekrar" → "tekrarını". Testte yakalandı: iki bulgu
// taşıyan mesaj tek bulgu sanıldı.
const BULGU_CEKIRDEK = {
  metin_tekrari: /tekrar|aynı metin|aynı başlı[kğ]/i,
  og_eksik: /önizleme|og:|paylaşım.*görsel|link.*görsel/i,
  tel_uyusmaz: /numara|telefon/i,
  tel_tiklanamaz: /numara|telefon|tıklan/i,
  baslik_uzun: /başlı[kğ]|title|65 karakter/i,
  bayat_yil: /©|telif|güncel değil|eski tarih|20\d{2} yaz/i,
  desc_yok: /açıklama|description|meta.*açıklam/i,
  sablon_artigi: /şablon|örnek metin|doldurulmam/i,
};
/**
 * ⛔ TEK BULGU KURALI (kullanıcı kararı, 20 Ağu — draftSystem sözleşmesiyle
 * hizalama). Sözleşme zaten "TEK doğrulanabilir arıza" diyordu; tekGozlemKapisi
 * yalnız AYNI bulgunun tekrarını ölçüyordu, FARKLI bulguların birikmesini değil.
 * Canlı vaka: mesaj hem "metin üç kez tekrarlanıyor" hem "Google başlığı 65
 * karakter" taşıyordu — ikisi de doğru, ama ikisi birden soğuk ilk temasta
 * dikkat dağıtır.
 *
 * ⭐ İkinci bulgu ÇÖPE GİTMEZ: denetim kaydında (site_audits.findings) durur ve
 * GÖRÜŞME CEPHANESİDİR — masada "bir şey daha buldum" olarak açılır.
 *
 * @param {string} metin
 * @param {Array<{type?:string}>} findings denetimden gelen bulgular
 * @returns {{gecer:boolean, sebep:string, gecenBulgular:string[]}}
 */
export function tekBulguKapisi(metin, findings) {
  // ⚠️ BİREBİR ALINTI MASKELENİR (canlı vaka, 21 Ağu — iki kapı çarpışması).
  // D1'in birincil bulgusu metin_tekrari, zorunlu alıntısı "Buraya Başlık
  // Gelecek". Alıntıdaki "Başlık" kelimesi BULGU_CEKIRDEK.baslik_uzun ile
  // eşleşiyor → kapı ikinci bir bulgu sanıp reddediyordu. Yani verbatimKapisi
  // alıntıyı ZORUNLU kılarken tekBulguKapisi onu YASAKLIYORDU: kural çifti
  // bu lead için birlikte sağlanamazdı (2 koşumda da t1/t2:tek_bulgu).
  // Alıntı birincil bulgunun KANITIDIR, ayrı bir bulgu değil — sayımdan çıkar.
  const alinti = verbatimAlinti((findings ?? [])[0]);
  let govde = safGovde(metin);
  if (alinti) {
    govde = govde.replace(
      new RegExp(alinti.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "gi"),
      " ",
    );
  }
  const gecen = [];
  for (const f of findings ?? []) {
    const re = BULGU_CEKIRDEK[f?.type];
    if (re && re.test(govde)) gecen.push(f.type);
  }
  const tekil = [...new Set(gecen)];
  if (tekil.length > 1) {
    return {
      gecer: false,
      sebep: `mesajda ${tekil.length} ayrı denetim bulgusu var (${tekil.join(", ")}): soğuk ilk temasta TEK bulgu; kalanı görüşme cephanesi`,
      gecenBulgular: tekil,
    };
  }
  return { gecer: true, sebep: "tek bulgu", gecenBulgular: tekil };
}

export function tekGozlemKapisi(metin, birincilBulguTipi) {
  const re = BULGU_CEKIRDEK[birincilBulguTipi];
  if (!re) return { gecer: true, sebep: "bulgu tipi izlenmiyor", gecenParagraf: 0 };
  const paragraflar = safGovde(metin).split(/\n{2,}/).map((x) => x.trim()).filter(Boolean);
  const gecen = paragraflar.filter((p) => re.test(p)).length;
  return {
    gecer: gecen <= 1,
    sebep: gecen <= 1 ? "tek gözlem" : `aynı bulgu ${gecen} ayrı paragrafta anlatılmış: tekrar baskıdır`,
    gecenParagraf: gecen,
  };
}

// ═══════════════════════════════════════════════════════════════════════════
// ARIZA DİLİ — denetim SIFIR bulgu verdiyse arıza İDDİASI kurulamaz
// ═══════════════════════════════════════════════════════════════════════════
//
// Canlı vaka (D2, 20 Ağu): Toptancımburada denetimi `status='ok'`, findings=[].
// Mesaj yine de şunu yazdı:
//   "…kurumsal alıcılara tam olarak ulaşamadığını GÖRÜYORUM."
// Ölçülmemiş bir kusuru gözlem diliyle iddia etmek, Recla'nın ana vaadinin
// (yalnız doğrulanabilir gözlem) tam tersidir.
//
// ⚠️ MODEL BUNU UYDURMADI. Hem denetim bloğu hem prompt ona birebir şunu
// söylüyordu: "o gücün hak ettiği kurumsal alıcıya ULAŞMADIĞINI söyle".
// Yedek-arıza vakasının aynısı: sözleşme yasaklarken GİRDİ emrediyordu.
// Bu yüzden düzeltme üç katmanlı — girdi (audit.js), prompt (index.ts) ve
// bu kapı. Kapı son emniyet; ilk iki katman zaten talebi kaldırdı.
//
// Kapı YALNIZ findings boşken çalışır: bulgu varsa arıza dili meşrudur.

const ARIZA_DILI = [
  ["ulaşa?m(?:ıyor|adı|ayan|az)", "ulaşamıyor/ulaşmadığı"],
  ["görün(?:m[üu]yor|me(?:me|yiş))", "görünmüyor"],
  ["fark\\s+edilm(?:iyor|eme)", "fark edilmiyor"],
  ["eksik(?!siz)", "eksik"],
  ["yetersiz", "yetersiz"],
  ["zayıf", "zayıf"],
  ["kaçır(?:ıyor|dığınız|makta)", "kaçırıyorsunuz"],
  ["kaybed(?:iyor|ilen)", "kaybediyorsunuz"],
  ["sorun(?!uz|suz)", "sorun"],
  ["arıza", "arıza"],
  ["problem", "problem"],
  ["yeterince", "yeterince (…değil)"],
  ["sınırlı\\s+kal", "sınırlı kalıyor"],
  ["tam\\s+potansiyel", "tam potansiyel(ini)"],
  ["göremiyorum", "göremiyorum"],
  ["bulamadım", "bulamadım"],
];

/**
 * @param {string} metin
 * @param {Array<any>} findings denetim bulguları (boşsa kapı devrede)
 * @returns {{gecer:boolean, sebep:string, bulunanlar:string[]}}
 */
export function arizaDiliKapisi(metin, findings) {
  if ((findings ?? []).length > 0) {
    return { gecer: true, sebep: "bulgu var: arıza dili meşru", bulunanlar: [] };
  }
  const govde = safGovde(metin);
  const bulunanlar = [];
  for (const [kalip, ad] of ARIZA_DILI) {
    if (new RegExp(TR_ONCE + kalip, "i").test(govde)) bulunanlar.push(ad);
  }
  if (bulunanlar.length) {
    return {
      gecer: false,
      bulunanlar,
      sebep: `Denetim bu sitede SIFIR arıza buldu, ama mesajda arıza/eksiklik dili var: ${bulunanlar.slice(0, 3).join(", ")}. Ölçmediğin bir kusuru iddia etme; bu, ürünün "yalnız doğrulanabilir gözlem" vaadinin tersidir ve ilk cümlede güveni yıkar. Ekseni pozitif tut: gücü teslim et, sonra Recla'nın İLERİYE DÖNÜK ne yapacağını söyle ("bu gücü daha fazla kurumsal alıcının önüne çıkarırız"), onların şu an neyi BECEREMEDİĞİNİ değil.`,
    };
  }
  return { gecer: true, sebep: "arıza dili yok", bulunanlar: [] };
}


// ═══════════════════════════════════════════════════════════════════════════
// VERBATIM — denetimde birebir alıntı varsa mesaj onu AYNEN taşır
// ═══════════════════════════════════════════════════════════════════════════
//
// Canlı vaka (D1, 20 Ağu): denetim kaydı şunu bulmuştu —
//   3×: "Buraya Başlık Gelecek Buraya Başlık Gelecek …"
// yani firma şablon yer tutucusunu doldurmamış. Draft bunu
//   "ürün açıklamalarında aynı metin 3 kez birebir tekrarlanıyor"
// diye GENELLEŞTİRDİ. İki kayıp aynı anda:
//   1) Alıcının 10 saniyede kendi sitesinde arayıp doğrulayabileceği,
//      kopyalanamaz kanıt silindi.
//   2) "ürün açıklamalarında" denetimde YOK — uydurulmuş bir konum.
// Alıntının kendisi kanıttır; parafrazı kanıt değildir.

/** Kelime dizisinin en kısa tekrar birimi ("A B A B A B" → "A B"). */
function enKisaTekrarBirimi(s) {
  const k = String(s).trim().split(/\s+/).filter(Boolean);
  for (let n = 1; n <= Math.floor(k.length / 2); n++) {
    if (k.length % n !== 0) continue;
    const birim = k.slice(0, n).join(" ");
    let hepsi = true;
    for (let i = n; i < k.length; i += n) {
      if (k.slice(i, i + n).join(" ") !== birim) { hepsi = false; break; }
    }
    if (hepsi) return birim;
  }
  return k.join(" ");
}

/**
 * Bulgunun `kanit` alanındaki tırnaklı ifadeyi çıkarır.
 * Tekrarlayan metinde EN KISA TEKRAR BİRİMİ döner — mesaja
 * "Buraya Başlık Gelecek" girer, dört kez yapıştırılmış hâli değil.
 * @returns {string|null}
 */
export function verbatimAlinti(finding) {
  const m = String(finding?.kanit ?? "").match(/"([^"]{4,})"/);
  if (!m) return null;
  const birim = enKisaTekrarBirimi(m[1]);
  // Çok uzun alıntı mesaja sığmaz; 90 karakteri aşan kanıtı zorunlu tutmayız.
  return birim.length > 90 ? null : birim;
}

/** Karşılaştırma biçimi: boşluk tekle + §2 katlaması (iki tarafa da). */
const katliMetin = (x) => trKatla(String(x ?? "").replace(/\s+/g, " "));

/**
 * @param {string} metin
 * @param {Array<any>} findings
 * @returns {{gecer:boolean, sebep:string, alinti:string|null}}
 */
export function verbatimKapisi(metin, findings) {
  const alinti = verbatimAlinti((findings ?? [])[0]);
  if (!alinti) return { gecer: true, sebep: "birebir alıntı yok", alinti: null };
  if (katliMetin(safGovde(metin)).includes(katliMetin(alinti))) {
    return { gecer: true, sebep: "alıntı yerinde", alinti };
  }
  return {
    gecer: false,
    alinti,
    sebep: `Denetim kaydında BİREBİR alıntı var ama mesajın gövdesi onu içermiyor: "${alinti}". Bulgu cümlesinde bu ifadeyi TIRNAK İÇİNDE aynen kullan. Alıntının kendisi kanıttır; "aynı metin tekrarlanıyor" diye genellemek en güçlü delili siler. Alıcı bunu 10 saniyede kendi sitesinde aratıp doğrulayabilmeli.`,
  };
}


// ═══════════════════════════════════════════════════════════════════════════
// KONUM UYDURMA — arızanın YERİ ancak denetim kaydından gelir
// ═══════════════════════════════════════════════════════════════════════════

const KONUM_IFADELERI = [
  "ürün açıklama", "ürün sayfa", "ürün başlık", "ana sayfa", "anasayfa",
  "menü", "footer", "alt bilgi", "üst bilgi", "iletişim sayfa", "hakkımızda",
  "blog", "kategori sayfa", "sepet", "banner", "slider", "galeri", "sidebar",
];

/**
 * @param {string} metin
 * @param {any} auditRow denetim kaydının tamamı (findings + strengths)
 * @returns {{gecer:boolean, sebep:string, uydurulan:string[]}}
 */
export function konumUydurmaKapisi(metin, auditRow) {
  const g = katliMetin(safGovde(metin));
  const kayit = katliMetin(JSON.stringify(auditRow ?? {}));
  const uydurulan = KONUM_IFADELERI.filter((k) => g.includes(trKatla(k)) && !kayit.includes(trKatla(k)));
  if (uydurulan.length) {
    return {
      gecer: false,
      uydurulan,
      sebep: `Arızanın YERİNİ uydurmuşsun: ${uydurulan.slice(0, 3).map((x) => `"${x}"`).join(", ")}. Denetim kaydı arızanın sayfanın neresinde olduğunu SÖYLEMİYOR; söylemediği bir konumu yazamazsın. Konum ifadesini tamamen çıkar, yalnız birebir alıntıyı ver.`,
    };
  }
  return { gecer: true, sebep: "konum uydurulmamış", uydurulan: [] };
}


// ═══════════════════════════════════════════════════════════════════════════
// KONU KANCASI — konu satırı iki alakasız olguyu birleştiremez
// ═══════════════════════════════════════════════════════════════════════════
//
// Canlı vaka (D1, 20 Ağu):
//   "Başaran Saraciye'nin sitesinde 73 yorumun altında gizli bir sorun var"
// 73 Google yorumu ile sitedeki şablon artığının birbiriyle ilgisi yok;
// yorumlar bir arızayı "gizlemiyor". Birebir alıntı varken kanca ALINTININ
// KENDİSİ olmalı: kopyalanamaz, 10 saniyede doğrulanabilir, utandırmadan net.

/**
 * @param {string} metin
 * @param {Array<any>} findings
 * @param {{raw?:any}} lead
 * @returns {{gecer:boolean, sebep:string, konu:string}}
 */
export function konuKancaKapisi(metin, findings, lead) {
  const konuTam = (String(metin ?? "").match(/^Subject:\s*(.+)$/im) ?? [])[1] ?? "";
  if (!konuTam) return { gecer: true, sebep: "konu satırı yok", konu: "" };
  // m.8 yasal öneki ("Tanıtım:") sayılmaz — o bizim eklediğimiz.
  const konu = konuTam.replace(/^\s*Tanıtım\s*:\s*/i, "").trim();

  // 1 — ÇİFT İKİ NOKTA (canlı vaka D2: "Tanıtım: Toptancımburada.com: Dünya…")
  if (konu.includes(":")) {
    return {
      gecer: false,
      konu: konuTam,
      sebep: `Konu satırında fazladan iki nokta var: "${konu}". Yasal önek zaten "Tanıtım:" ile başlıyor; ikinci bir iki nokta konuyu etikete çevirir ve okunmadan geçilir. Konuyu tek akıcı cümle olarak yaz, firma adını iki nokta ile ayırma.`,
    };
  }

  // 2 — ŞABLON/YER-TUTUCU METNİ KONUDA ALINTILANAMAZ (kullanıcı kararı, 21 Ağu)
  // Canlı vaka D1: konu satırı 'Sitenizde "Buraya Başlık Gelecek" 3 kez
  // tekrarlanıyor' idi. İki ayrı zarar:
  //   1) Alıcı kutusunda BİZİM şablonumuz bozuk sanılır — doldurulmamış yer
  //      tutucu taşıyan bir konu satırı, gönderenin amatörlüğü gibi okunur.
  //      Kanıt gövdede ikna eder, konuda kendimizi vurur.
  //   2) Gövdenin GÜÇ-ÖNCE sırasını deler: mesaj "önce gücü teslim et, sonra
  //      tek arıza" diye kuruluyor; konu arızayla açınca sıra daha okunmadan
  //      bozulmuş oluyor.
  // ⚠️ GÖVDEDEKİ alıntı serbesttir ve ZORUNLUDUR (verbatimKapisi) — kural
  // yalnız konu satırı içindir.
  // ⚠️ TIRNAK EŞLEMESİ KULLANILMAZ (testte yakalandı): Türkçede kesme
  // işareti iyelik ekinde sürekli geçiyor ("Saraciye'nin"), tırnak sanılınca
  // eşleme kayıyor ve asıl şablon metni HİÇ yakalanmıyordu. \b hatasının
  // tırnak sürümü. Çözüm: eşleme yok — konu satırının TAMAMI taranır.
  // Zaten tırnaksız yazılmış bir şablon metni de aynı derecede zararlı.
  const sablonIzi = /buraya\s+\S+\s+gelecek|(?:başlık|metin|yazı|görsel)\s+gelecek|lorem ipsum|dummy text|örnek\s+(?:metin|başlık)|placeholder|title here|(?:your|sample)\s+text|text here|x{3,}/i;
  const sablonlu = sablonIzi.exec(konu);
  if (sablonlu) {
    return {
      gecer: false,
      konu: konuTam,
      sebep: `Konu satırında şablon/yer-tutucu metni var: "${sablonlu[0]}". Bu, alıcının kutusunda BİZİM şablonumuz bozukmuş gibi okunur; kanıt gövdede ikna eder, konuda kendimizi vurur. Ayrıca konu arızayla açılınca gövdenin "önce güç, sonra tek arıza" sırası daha mesaj açılmadan bozulur. Konuyu VERİ ÇAPASIYLA kur, örn: "Bağcılar'da 73 yoruma ulaşan sitenizde tek bulgu". Gövdedeki birebir alıntıya DOKUNMA; o kalacak.`,
    };
  }

  const alinti = verbatimAlinti((findings ?? [])[0]);

  // 3 — ALINTI YOKSA kanca ÖLÇÜLEN VERİDEN kurulur, slogandan değil
  if (!alinti) {
    const olcum = [lead?.raw?.userRatingCount, lead?.raw?.rating]
      .map(Number).filter((n) => Number.isFinite(n) && n >= 3);
    if (!olcum.length) return { gecer: true, sebep: "ölçülen veri yok: konu serbest", konu: konuTam };
    const tasiyor = olcum.some((n) =>
      new RegExp(`(?<![\\d.,])${String(n).replace(".", "[.,]")}(?![\\d.,])`).test(konu));
    if (!tasiyor) {
      return {
        gecer: false,
        konu: konuTam,
        sebep: `Konu satırı kancayı veriden kurmuyor: "${konu}". Denetimde birebir alıntı yok, elindeki en güçlü kanca lead'in ÖLÇÜLEN verisi (${olcum.join(" · ")}); onu konuya koy. Lead'in kendi sloganını konu satırında geri okumak açma sebebi vermez; kendi sözünü duymak merak uyandırmaz.`,
      };
    }
    return { gecer: true, sebep: "konu kancası veriden", konu: konuTam };
  }

  // ⚠️ KURAL DARALTILDI (21 Ağu). Eskiden konu satırında lead'in yorum
  // sayısı/puanı GEÇMESİ bile reddediliyordu. Ama kullanıcının yeni hedef
  // konusu tam da bunu yapıyor ve doğru: "Bağcılar'da 73 yoruma ulaşan
  // sitenizde tek bulgu". Asıl zarar rakam ile bulgunun YAN YANA GELMESİ
  // değil, aralarında NEDENSELLİK kurulmasıydı — canlı vaka:
  // "73 yorumun ALTINDA GİZLİ bir sorun var". Yorumlar bir arızayı gizlemez;
  // bu bağ uydurmadır. Artık yalnız o iddia reddediliyor.
  const GIZLEME = /gizli|saklı|gizlen|maskel|örtbas|ardında|altında yat/i;
  const raw = lead?.raw ?? {};
  const carpisan = [];
  for (const [n, ad] of [[raw.userRatingCount, "yorum sayısı"], [raw.rating, "puan"]]) {
    const s = Number(n);
    if (!Number.isFinite(s) || s < 3) continue;
    if (new RegExp(`(?<![\\d.,])${String(s).replace(".", "[.,]")}(?![\\d.,])`).test(konu)) {
      carpisan.push(`${s} (${ad})`);
    }
  }
  if (carpisan.length && GIZLEME.test(konu)) {
    return {
      gecer: false,
      konu: konuTam,
      sebep: `Konu satırı Google verisi (${carpisan.join(", ")}) ile sitedeki bulgu arasında NEDENSELLİK kuruyor: yorumların arızayı "gizlediğini" ima ediyor. Yorumlar bir site arızasını gizlemez; bu bağ uydurmadır. Rakamı kullanman serbest, hatta istenir; sadece bulguyu ona BAĞLAMA. Doğru desen: "Bağcılar'da ${carpisan[0].split(" ")[0]} yoruma ulaşan sitenizde tek bulgu"`,
    };
  }
  return { gecer: true, sebep: "konu kancası temiz", konu: konuTam };
}


// ═══════════════════════════════════════════════════════════════════════════
// SEKTÖR TUTARLILIĞI — anılan ALICI TİPİ lead'in sektörüyle uyuşmalı
// ═══════════════════════════════════════════════════════════════════════════
//
// Canlı vaka (D2, 21 Ağu): lead `toptan ayakkabı mağazası`, mesaj ise
//   "…toptan alıcılara, RESTORAN VE MARKET ZİNCİRLERİNE … taşıyoruz"
// diyordu. Restoran ve market toptan ayakkabı almaz. Alıcının ilk fark
// edeceği şey budur ve "gerçekten bakmış biri" izlenimini tam kurulduğu
// yerde yıkar — üstelik mesajın geri kalanındaki doğru gözlemleri de
// şüpheli yapar. Hiçbir kapı yakalamıyordu: kapılar denetim kaydını
// kontrol ediyordu, lead.segment ile alıcı-tipi tutarlılığını değil.
//
// ⭐ TASARIM: kapı SEKTÖRDEN BAĞIMSIZ kalır — motorun kendi kuralı.
// Beyaz liste sabit bir tablodan değil, LEAD'İN KENDİ verisinden türer:
// segment ya da işletme adında geçen dikey serbesttir. Ürün kelimesiyle
// alıcı kelimesinin ayrıştığı birkaç toptan hattı için küçük bir harita
// var (gıda → market/restoran gibi), gerisi lead'in kendi metninden gelir.
//
// ⚠️ JENERİK TİCARET ROLLERİ KATALOĞA HİÇ GİRMEZ. "kurumsal alıcı",
// "zincir", "bayi", "perakendeci", "ihracatçı", "butik", "mağaza",
// "satın almacı", "toptancı", "işletme", "firma" — hepsi her segmentte
// serbesttir. Kapı yalnız SPESİFİK DİKEY adlarını arar; yanlış pozitif
// üretmek, yakalamamaktan daha pahalıdır (gereksiz regen turu demektir).

const SPESIFIK_DIKEYLER = [
  ["restoran", "restoran"],
  ["market", "market(?!ing)"],
  ["kafe", "kafe(?!s)"],
  ["otel", "otel"],
  ["bakkal", "bakkal"],
  ["manav", "manav"],
  ["kasap", "kasap"],
  ["fırın", "fırın"],
  ["pastane", "pasta(?:ne|hane)"],
  ["eczane", "eczane"],
  ["hastane", "hastane"],
  ["klinik", "klinik"],
  ["okul", "okul"],
  ["üniversite", "üniversite"],
  ["kreş", "kreş"],
  ["kuaför", "kuaf[öo]r"],
  ["berber", "berber"],
  ["spor salonu", "spor salonu|fitness"],
  ["veteriner", "veteriner"],
  ["oto servis", "oto servis|oto tamir"],
  ["oto galeri", "oto galeri|araç galeri"],
  ["akaryakıt", "benzin istasyon|akaryakıt istasyon"],
  ["düğün salonu", "düğün salonu|davet salonu"],
  ["emlak", "emlakçı|emlak ofis"],
  ["terzi", "terzi"],
  ["kuyumcu", "kuyumcu"],
];

// Ürün kelimesi ile ALICI kelimesinin ayrıştığı toptan hatları.
const SEGMENT_ALICI_HARITASI = [
  [/gıda|gida|kuruyemiş|bakliyat|içecek|icecek|süt ürün|et ürün|unlu mamul/i,
   ["market", "bakkal", "restoran", "kafe", "otel", "manav", "kasap", "fırın", "pastane"]],
  [/temizlik|hijyen/i, ["otel", "hastane", "restoran", "okul"]],
  [/medikal|tıbbi|tibbi|sarf malzeme/i, ["hastane", "eczane", "klinik", "veteriner"]],
  [/kozmetik|saç bakım|berber malzeme/i, ["kuaför", "berber"]],
  [/oto yedek|yedek parça|otomotiv/i, ["oto servis", "oto galeri"]],
  [/kırtasiye|kirtasiye|okul malzeme/i, ["okul", "kreş", "üniversite"]],
  [/mutfak ekipman|endüstriyel mutfak/i, ["restoran", "kafe", "otel", "pastane"]],
];

// Katlanmış kaynakla eşleşen hâller (§2) — yüklemede bir kez üretilir.
const KATLI_DIKEYLER = SPESIFIK_DIKEYLER.map(([anahtar, kalip]) => [anahtar, new RegExp(katliKalip(kalip), "i")]);
const KATLI_SEGMENT_ALICI = SEGMENT_ALICI_HARITASI.map(([re, alicilar]) => [new RegExp(katliKalip(re.source), "i"), alicilar]);

/** Lead'in KENDİ verisinden (segment + işletme adı) türeyen beyaz liste. */
export function segmentBeyazListesi(lead) {
  // §2: kaynak katlanır, kalıplar da katlanmış hâlleriyle aranır (KATLI_*).
  const kaynak = katliMetin(`${lead?.segment ?? ""} ${lead?.business_name ?? ""}`);
  const beyaz = new Set();
  if (!kaynak.trim()) return beyaz;
  for (const [anahtar, re] of KATLI_DIKEYLER) {
    if (re.test(kaynak)) beyaz.add(anahtar);
  }
  for (const [re, alicilar] of KATLI_SEGMENT_ALICI) {
    if (re.test(kaynak)) for (const a of alicilar) beyaz.add(a);
  }
  return beyaz;
}

/**
 * @param {string} metin
 * @param {{segment?:string, business_name?:string}} lead
 * @returns {{gecer:boolean, sebep:string, carpisan:string[]}}
 */
export function sektorTutarliligiKapisi(metin, lead) {
  const segment = String(lead?.segment ?? "").trim();
  // Segment bilinmiyorsa kapı SUSAR — ölçemediğini arıza sayma.
  if (!segment) return { gecer: true, sebep: "segment yok: kapı devre dışı", carpisan: [] };
  const govde = safGovde(metin);
  const beyaz = segmentBeyazListesi(lead);
  const carpisan = [];
  for (const [anahtar, kalip] of SPESIFIK_DIKEYLER) {
    if (beyaz.has(anahtar)) continue;
    if (new RegExp(TR_ONCE + kalip, "i").test(govde)) carpisan.push(anahtar);
  }
  if (carpisan.length) {
    return {
      gecer: false,
      carpisan,
      sebep: `Mesajda lead'in sektörüyle uyuşmayan ALICI TİPİ var: ${carpisan.slice(0, 3).join(", ")}. Bu lead "${segment}" hattında; o dikey ondan mal almaz. Alıcı bunu ilk okuyuşta fark eder ve "gerçekten bakmış biri" izlenimi tam kurulduğu yerde yıkılır. Ya lead'in kendi hattına uyan alıcıyı yaz (perakendeci, bayi, butik, ihracatçı gibi), ya da jenerik kal ("kurumsal alıcılar", "zincir mağazalar"). Jenerik ifade serbesttir; uydurma dikey değil.`,
    };
  }
  return { gecer: true, sebep: "alıcı tipi tutarlı", carpisan: [] };
}


// ═══════════════════════════════════════════════════════════════════════════
// ÖZ-KANIT — mesajın kendisi ürünün demosudur, bunu SÖYLE
// ═══════════════════════════════════════════════════════════════════════════
//
// Recla'nın vaadi "robot sitenizi inceler, mesajı yazar, siz onaylarsınız".
// Alıcının elindeki mail TAM OLARAK bu sürecin çıktısıdır — söylenmezse
// alıcı sıradan bir soğuk mail sanır ve en güçlü kanıt boşa gider.
//
// ⭐ KONUM: CTA paragrafının İÇİNDE, ilk satır olarak (tek \n ile bağlı).
// Ayrı paragraf yapılmadı çünkü paragrafKapisi 4 paragrafla sınırlı;
// ayrı paragraf olsaydı uzun CTA'lı draftlar 5'e çıkıp elenirdi — yani
// kalıcı bir satır eklemek yeni bir eleme yolu açardı.
//
// Enjeksiyon İDEMPOTENT: model promptu izleyip kendisi yazdıysa dokunulmaz.
// Prompt satırı yazdırır, bu fonksiyon garanti eder — model uymasa da düşmez.

export const OZ_KANIT =
  "Bu maili sitenizi inceleyen robotumuz hazırladı; ben okuyup onaylayarak gönderiyorum.";

const OZ_KANIT_IZI = /robotumuz\s+hazırladı|onaylayarak\s+gönderiyorum/i;

/**
 * Öz-kanıt satırını CTA paragrafının başına ekler. Zaten varsa dokunmaz.
 * @param {string} metin Subject: satırı dahil olabilir
 * @returns {string}
 */
export function ozKanitEkle(metin) {
  const ham = String(metin ?? "");
  if (!ham.trim()) return ham;

  // Subject: satırını ayır, gövdeye dokun
  const m = ham.match(/^(Subject:\s*.+?(?:\r?\n)+)([\s\S]*)$/i);
  const bas = m ? m[1] : "";
  let govde = m ? m[2] : ham;

  // ⚠️ YER NORMALİZASYONU (canlı vaka, 21 Ağu). Kapı öncesi hâl "zaten
  // varsa dokunma" idi; model satırı promptu izleyip YAZDI ama CTA'dan
  // SONRA, ayrı paragraf olarak koydu — istenen yer CTA'dan hemen ÖNCEYDİ.
  // "Varsa dokunma" bu yüzden yetmiyor: satırın varlığı değil YERİ önemli.
  // Artık nerede olursa olsun sökülür, doğru yere konur → yer deterministik,
  // modelin yerleştirmesine bağlı değil.
  govde = govde
    .split(/\n{2,}/)
    .map((par) =>
      par.split("\n").filter((sat) => !OZ_KANIT_IZI.test(sat)).join("\n").trim()
    )
    .filter(Boolean)
    .join("\n\n");

  const paragraflar = govde.split(/\n{2,}/);
  if (!paragraflar.length || !paragraflar[0]) return ham;
  const son = paragraflar.length - 1;
  paragraflar[son] = `${OZ_KANIT}\n${paragraflar[son].trimStart()}`;
  return bas + paragraflar.join("\n\n");
}


// ------------------------------------------------------------- KVKK filtresi

/**
 * Kurumsal (rol) posta kutuları — tüzel kişiye ait, KVKK'nın kişisel veri
 * rejimine girmez. Liste yalnız bunları kabul eder.
 */
export const KURUMSAL_KUTULAR = [
  "info", "bilgi", "iletisim", "iletişim", "satis", "satış", "sales",
  "destek", "support", "contact", "merhaba", "hello", "office", "ofis",
  "siparis", "sipariş", "order", "ihracat", "export", "pazarlama", "marketing",
  "muhasebe", "finans", "admin", "kurumsal", "toptan", "bayi",
];

const KURUMSAL_KATLI = [...new Set(KURUMSAL_KUTULAR.map(trKatla))];

/**
 * ⛔ KVKK FİLTRESİ — kişisel adres listeye GİRMEZ.
 * "ad.soyad@", "sbolat@", "mehmet@" gibi gerçek kişiye ait kutular elenir;
 * yalnız rol kutuları kalır. Karar verici adresi daha "değerli" olsa bile
 * alınmaz: kişisel veri ayrı bir hukuki rejimdir ve açık rıza ister.
 * @returns {{kabul:boolean, sebep:string, yerel:string}}
 */
export function kvkkFiltresi(email) {
  // §2: tr-TR küçültme "INFO@" → "ınfo@" yapıp kurumsal kutuyu eliyordu.
  const e = trKatla(String(email ?? "").trim());
  if (!e || !e.includes("@")) return { kabul: false, sebep: "geçersiz adres", yerel: "" };
  const yerel = e.split("@")[0];
  // Nokta/alt çizgi/tire ile ayrılmış iki parça = büyük olasılıkla ad.soyad
  const parcali = /^[a-zçğıöşü]+[._-][a-zçğıöşü]+/i.test(yerel);
  const kurumsal = KURUMSAL_KATLI.some((k) => yerel === k || yerel.startsWith(k + ".") || yerel.startsWith(k + "-") || yerel.startsWith(k + "_"));
  if (kurumsal) return { kabul: true, sebep: "kurumsal rol kutusu", yerel };
  if (parcali) return { kabul: false, sebep: "kişisel görünüyor (ad.soyad kalıbı) — KVKK", yerel };
  // Tek kelime ve kurumsal listede yoksa: kişi adı olabilir (sbolat, mehmet).
  return { kabul: false, sebep: "kurumsal rol kutusu değil — KVKK (kişi adına kayıtlı olabilir)", yerel };
}

/** Liste hâlinde filtre — kabul edilenler ve elenenler ayrı döner. */
export function kvkkFiltreleListe(emailler) {
  const kabul = [], elenen = [];
  for (const e of emailler ?? []) {
    const r = kvkkFiltresi(e);
    (r.kabul ? kabul : elenen).push({ email: e, sebep: r.sebep });
  }
  return { kabul, elenen };
}


// ------------------------------------------------- Bölge × adres türü kapısı

// ⚠️ BULUNUŞ (3 Eki 2026, düzeltme turu §3.1): kvkkFiltresi Türkiye kuralıdır
// ve her bölgede aynı uygulanıyordu; taslak istemi (index.ts kural 10) ise
// "info@, support@ … adreslerine yazma" diyerek Türkiye'de yasal kümenin
// TAMAMINI eliyordu → Türkiye alıcısında yazılabilir adres 0. Kural kaynağı:
// ai-automation SKILL §0 "H (yerel hukuk) — her şeyi ezer"; Türkiye §2.1-§2.3,
// öteki ülkeler references/10-outreach-hukuk-haritasi.md (9 Eyl fotoğrafı:
// gönderimden önce güncel teyit şart, SKILL §2.4).
//
// Hücre değerleri: "İ" izinli · "Y" yasak · "B" boşluk (ders kural vermiyor —
// serbest DEĞİL) · "Ş" şartlı (şart kodda ölçülemiyor: rıza, belgelenmiş
// dengeleme testi, istisna kaydı). Otomatik yol yalnız "İ"de adres yazar.
// Eşleme [TÜRETİLDİ]: rol kutusu ve kişi adlı kurumsal = tüzel kişi alıcı,
// kişisel posta = birey / tek kişilik işletme.

/** Kişisel posta sağlayıcıları — adres bir firmanın kendi kutusu değildir. */
export const KISISEL_POSTA_ALANLARI = [
  "gmail.com", "googlemail.com", "hotmail.com", "hotmail.com.tr", "outlook.com",
  "outlook.com.tr", "live.com", "msn.com", "windowslive.com", "yahoo.com",
  "yahoo.com.tr", "ymail.com", "icloud.com", "me.com", "mac.com", "aol.com",
  "yandex.com", "yandex.com.tr", "yandex.ru", "mail.ru", "gmx.com", "gmx.net",
  "gmx.de", "web.de", "proton.me", "protonmail.com", "mynet.com", "superonline.com",
  "ttmail.com",
];

export const BOLGE_ADRES_KURALI = {
  TR: { rol: "İ", kisi: "Y", kisisel: "Y", ad: "Türkiye (tacir/esnaf)",
        dayanak: "SKILL §2.1-§2.3 · :279-281 · Yön. m.6/3, m.6/6",
        sart: "İYS kaydı + ret kontrolü + m.8/2 alt bilgi + altı adım" },
  US: { rol: "İ", kisi: "İ", kisisel: "İ", ad: "ABD", dayanak: "H:83 · :151 · :343-345",
        sart: "doğru başlık · kimlik · fiziksel adres · çalışan opt-out" },
  GB: { rol: "Ş", kisi: "Ş", kisisel: "Y", ad: "Birleşik Krallık", dayanak: "H:82 · :146 · :352-353",
        tuzel: { rol: "İ", kisi: "İ" }, sart: "Ltd/LLP ise opt-out; sole trader birey gibi (rıza)" },
  FR: { rol: "İ", kisi: "İ", kisisel: "Y", ad: "Fransa", dayanak: "H:75 · :106 · :360",
        sart: "opt-out · alıcının mesleki rolüne uygun içerik · kimlik · kolay itiraz" },
  NL: { rol: "B", kisi: "B", kisisel: "Y", ad: "Hollanda", dayanak: "H:76 · :361" },
  IE: { rol: "B", kisi: "Y", kisisel: "Y", ad: "İrlanda", dayanak: "H:77 · :117 · :362" },
  SE: { rol: "Ş", kisi: "Ş", kisisel: "Y", ad: "İsveç", dayanak: "H:78 · :121-122 · :363",
        tuzel: { rol: "İ", kisi: "İ" }, sart: "yalnız tüzel kişi alıcı" },
  DE: { rol: "Y", kisi: "Y", kisisel: "Y", ad: "Almanya", dayanak: "H:79 · :128 · :364" },
  ES: { rol: "B", kisi: "İ", kisisel: "Y", ad: "İspanya", dayanak: "H:80 · :134 · :365",
        sart: "yalnız alıcının mesleki faaliyeti hakkında" },
  IT: { rol: "Y", kisi: "Y", kisisel: "Y", ad: "İtalya", dayanak: "H:81 · :140-141 · :368" },
  CA: { rol: "Ş", kisi: "Ş", kisisel: "Y", ad: "Kanada", dayanak: "H:84 · :157 · :159 · :371" },
  JP: { rol: "Ş", kisi: "Ş", kisisel: "Y", ad: "Japonya", dayanak: "H:88 · :184 · :377-378" },
  AU: { rol: "Y", kisi: "Y", kisisel: "Y", ad: "Avustralya", dayanak: "H:89 · :190 · :383-384" },
  NZ: { rol: "Ş", kisi: "Ş", kisisel: "B", ad: "Yeni Zelanda", dayanak: "H:90 · :197-198 · :388-390" },
  BR: { rol: "Ş", kisi: "Ş", kisisel: "B", ad: "Brezilya", dayanak: "H:85 · :164 · :394-395" },
  AR: { rol: "B", kisi: "B", kisisel: "B", ad: "Arjantin", dayanak: "H:86 · :402" },
  SG: { rol: "İ", kisi: "İ", kisisel: "İ", ad: "Singapur", dayanak: "H:87 · :178 · :405",
        sart: "<ADV> etiketi + çıkış yolu" },
  AE: { rol: "Ş", kisi: "Ş", kisisel: "Ş", ad: "BAE/Dubai", dayanak: "H:91 · :204 · :410" },
};

const HUCRE_ANLAMI = {
  Y: "yasak",
  B: "boşluk · kural yok, serbest değil",
  "Ş": "şartlı · şart (rıza / belgelenmiş test / istisna) otomatik ölçülemiyor",
};
const TUR_ADI = { rol: "rol kutusu", kisi: "kişi adlı kurumsal", kisisel: "kişisel posta" };

/** Alan adının kök kısmı (www. ve .com.tr gibi iki parçalı uzantı dikkate alınır). */
function kokAlan(alan) {
  const p = trKatla(String(alan ?? "")).replace(/^www\./, "").split(":")[0].split(".").filter(Boolean);
  if (p.length >= 3 && ["com", "org", "net", "gen", "biz", "info", "web", "av", "bel", "edu", "co", "ac", "gov"].includes(p[p.length - 2])) {
    return p.slice(-3).join(".");
  }
  return p.slice(-2).join(".");
}

/**
 * Adres türü: "rol" (kurumsal rol kutusu) · "kisi" (kişi adlı kurumsal) ·
 * "kisisel" (kişisel posta sağlayıcısı) · "baska_alan" (firmanın sitesinden
 * başka alan adı: ajans imzası vb.) · "gecersiz".
 * @param {string} email
 * @param {string} [alanAdi] firmanın sitesi/alan adı — verilirse karşılaştırılır
 */
export function adresTuru(email, alanAdi) {
  const e = trKatla(String(email ?? "").trim());
  const at = e.lastIndexOf("@");
  if (at < 1 || at === e.length - 1) return "gecersiz";
  const alan = e.slice(at + 1);
  if (KISISEL_POSTA_ALANLARI.includes(alan)) return "kisisel";
  if (alanAdi) {
    const site = kokAlan(String(alanAdi).replace(/^[a-z]+:\/\//i, "").split("/")[0]);
    if (site && kokAlan(alan) !== site) return "baska_alan";
  }
  return kvkkFiltresi(e).kabul ? "rol" : "kisi";
}

/**
 * Lead'in alıcı bölgesi ve KAYNAĞI. İki kaynak sınıfı:
 *   kayitli — Google Places addressComponents ("country" türü): doğrulanmış kaynak.
 *   beyan   — lead.bolge / lead.country / raw.country / bu çağrıda yazılan `beyanEk`
 *             (kullanıcı ya da model yazdı).
 * Beyan kayıtlı ülkeyi EZEMEZ: kaynaklar arasında iki farklı ülke varsa `celiski`
 * ve bölge "" (bilinmiyor → en sıkı kural). Denetçi #132 2. tur E1: TR kaydına
 * bolge "US" yazarak kişi adlı adres kapıdan geçiyordu.
 * Telefon öneki, alan adı uzantısı, arama dili TAHMİN sayılır, kullanılmaz.
 * @returns {{bolge:string, kayitli:string, beyan:string, celiski:boolean, ulkeler:string[]}}
 */
export function leadBolgeKaynagi(lead, beyanEk) {
  const iki = (v) => {
    const s = String(v ?? "").trim().toUpperCase();
    return /^[A-Z]{2}$/.test(s) ? s : "";
  };
  const l = lead && typeof lead === "object" ? lead : {};
  let kayitli = "";
  const parcalar = l.raw?.addressComponents ?? l.raw?.address_components ?? [];
  for (const p of Array.isArray(parcalar) ? parcalar : []) {
    if (Array.isArray(p?.types) && p.types.includes("country")) { kayitli = iki(p.shortText ?? p.short_name); break; }
  }
  const beyanlar = [l.bolge, l.country, l.raw?.country, beyanEk].map(iki).filter(Boolean);
  const ulkeler = [...new Set([kayitli, ...beyanlar].filter(Boolean))];
  const celiski = ulkeler.length > 1;
  return { bolge: celiski ? "" : (ulkeler[0] ?? ""), kayitli, beyan: beyanlar[0] ?? "", celiski, ulkeler };
}

/** Lead'in alıcı bölgesi (ISO iki harf); bilinmiyor ya da kaynaklar çelişiyorsa "". */
export function leadBolgesi(lead) {
  return leadBolgeKaynagi(lead).bolge;
}

/**
 * ⛔ BÖLGE × ADRES TÜRÜ KAPISI — adres yazılmadan/önerilmeden önce.
 * Bölge bilinmiyorsa en sıkı kural: adres yazılmaz (SKILL §2.4 kök soru:
 * "alıcı nerede oturuyor ve hukuki biçimi ne?" — cevap gelmeden kanal yok).
 * @param {string} email
 * @param {string} bolge ISO iki harf ("" = bilinmiyor)
 * @param {{bicim?: "tuzel"|"tuketici", alanAdi?: string}} [ops]
 * @returns {{kabul:boolean, tur:string, bolge:string, sebep:string, dayanak:string}}
 */
export function bolgeAdresKapisi(email, bolge, ops = {}) {
  const b = String(bolge ?? "").trim().toUpperCase();
  const tur = adresTuru(email, ops.alanAdi);
  const sonuc = (kabul, sebep, dayanak = "") => ({ kabul, tur, bolge: b, sebep, dayanak });
  if (tur === "gecersiz") return sonuc(false, "geçersiz adres");
  if (tur === "baska_alan") return sonuc(false, "adres firmanın alan adında değil (ajans/üçüncü kişi)");
  if (!b) {
    return sonuc(false, "alıcının bölgesi bilinmiyor; en sıkı kural: adres yazılmaz", "SKILL §2.4");
  }
  const k = BOLGE_ADRES_KURALI[b];
  if (!k) {
    return sonuc(false, `${b} hukuk haritasında yok; komşu ülkeden kural taşınmaz, adres yazılmaz`, "H:55 · :418-421");
  }
  if (b === "TR" && ops.bicim === "tuketici") {
    return sonuc(false, "Türkiye · tüketici alıcı: soğuk gönderim yasak", "SKILL §2.1 (:136-139)");
  }
  const hucre = (ops.bicim === "tuzel" && k.tuzel?.[tur]) || k[tur];
  if (hucre === "İ") {
    return sonuc(true, `${k.ad} · ${TUR_ADI[tur]}: izinli${k.sart ? ` (şart: ${k.sart})` : ""}`, k.dayanak);
  }
  const kvkk = b === "TR" ? " · KVKK" : "";
  return sonuc(false, `${k.ad} · ${TUR_ADI[tur]}: ${HUCRE_ANLAMI[hucre]}${kvkk}`, k.dayanak);
}

/**
 * Lead kaydı üstünden kapı — elle yazılan, CSV'den gelen ya da önceden kayıtlı
 * `lead.email` için (Hunter dışı yollar, gönderim anı). Bölge kayıttan okunur;
 * `ops.bolge` yalnız kullanıcının bu çağrıda yazdığı ülkedir.
 * Dönüş adresi İÇERMEZ: ret yanıtı modele/kullanıcıya adres sızdırmasın.
 * @param {object} lead
 * @param {string} [email] verilmezse lead.email
 * @param {{bolge?: string, bicim?: string, alanAdi?: string|null}} [ops]
 */
export function leadAdresKapisi(lead, email, ops = {}) {
  const e = email ?? lead?.email;
  // Gelen iletiyle açılan lead (source "inbound_*"): adresi karşı taraf bize
  // yazarak verdi; ona cevap soğuk gönderim değildir (SKILL §2 kapısı
  // outreach içindir; denetçi #132 O2 :5414). Yalnız kayıtlı adresin kendisi.
  if (String(lead?.source ?? "").startsWith("inbound_") && e && e === lead?.email) {
    return { kabul: true, tur: adresTuru(e), bolge: leadBolgesi(lead), sebep: "kişi bize kendisi yazdı (gelen ileti); soğuk gönderim değil", dayanak: "SKILL §2" };
  }
  // ops.bolge = bu çağrıda beyan edilen ülke: kayıtlı ülkeyi ezmez, çelişirse en sıkı kural.
  const kk = leadBolgeKaynagi(lead, ops.bolge);
  if (kk.celiski) {
    return { kabul: false, tur: adresTuru(e, ops.alanAdi || undefined), bolge: "",
      sebep: `ülke kaynakları çelişiyor (${kk.ulkeler.join(" ≠ ")}); en sıkı kural: adres yazılmaz`, dayanak: "SKILL §2.4" };
  }
  return bolgeAdresKapisi(e, kk.bolge, { bicim: ops.bicim, alanAdi: ops.alanAdi || undefined });
}

/** Taslak istemindeki "kural 10" — bölgeye göre. Ders cümlesi (karar vericiye
 *  yaz, rol kutusuna yazma: THAiMzs3 vtt:101-121) yalnız kişi adlı kurumsal
 *  adresin İZİNLİ olduğu bölgede kalır; Türkiye'de yasal küme rol kutusudur. */
export const DERS_ADRES_KURALI =
  "10. REPLY RATE OPTIMIZATION & GATEKEEPER ENGELİ: Mesajı asla info@, support@, admin@, receptionist@ gibi kapı bekçisi (gatekeeper) adreslerine gidecek şekilde yazma. Mesaj doğrudan karar vericiye (Owner, Founder, Head of Sales, Operations Manager) hitaben, onların dilinden yazılmalıdır.";

export function istemAdresKurali(bolge, ops = {}) {
  const b = String(bolge ?? "").trim().toUpperCase();
  const k = BOLGE_ADRES_KURALI[b];
  const izin = (tur) => !!k && ((ops.bicim === "tuzel" && k.tuzel?.[tur]) || k[tur]) === "İ"
    && !(b === "TR" && ops.bicim === "tuketici");
  if (izin("kisi")) {
    return DERS_ADRES_KURALI + (k.sart ? ` (${k.ad} şartı: ${k.sart}.)` : "");
  }
  if (b === "TR" && izin("rol")) {
    return "10. ADRES KURALI · TÜRKİYE (KVKK + İYS; yerel hukuk öncelikli): Bu alıcıya yazılabilecek tek adres kümesi kurumsal rol kutusudur (info@, bilgi@, iletisim@, satis@ gibi). Kişi adlı (ad.soyad@) ya da kişisel posta (gmail vb.) adrese yazma, böyle adres önerme. Etki uyarısı: rol kutusunda yanıt oranı düşüktür; mesajı kutuyu okuyan kişinin karar vericiye (sahip, kurucu, satış/operasyon müdürü) iletebileceği netlikte, karar vericinin dilinden yaz.";
  }
  const yer = !b ? "bu kayıtta alıcının bölgesi yok" : k ? `${k.ad} için otomatik soğuk e-postada izinli adres kümesi yok` : `${b} hukuk haritasında yok`;
  return `10. ADRES KURALI (yerel hukuk öncelikli): ${yer}. Mesajda alıcının adresine dair hüküm kurma, adres önerme; taslak gönderilmeden önce alıcının ülkesi ve hukuki biçimi teyit edilir. Mesajı karar vericinin (sahip, kurucu, satış/operasyon müdürü) dilinden yaz.`;
}


// ═══════════════════════════════════════════════════════════════════════════
// DRAFT KAPI ZİNCİRİ — tek giriş noktası
// ═══════════════════════════════════════════════════════════════════════════
//
// On kapı index.ts içinde tek tek if bloklarıydı; bu hem okunmuyordu hem
// geri bildirimli yeniden deneme kurmayı zorlaştırıyordu. Zincir burada:
// sırayla çalışır, İLK reddedende durur ve kapının KENDİ yazdığı spesifik
// sebebi döndürür — o sebep modele aynen geri verilir (kullanıcı şartı,
// 20 Ağu: "jenerik 'tekrar dene' değil").
//
// ⚠️ SIRA ÖNEMLİ: önce içeriği düzelten kapı (yer tutucu doldurma), sonra
// yasak kapıları, en son biçim kapıları. Böylece modele dönen sebep en
// temel kusuru işaret eder.

/**
 * @param {string} metin ham draft
 * @param {{lead?:object, salesProfile?:object, markaAdi?:string, findings?:any[], auditRow?:object}} ctx
 * @returns {{gecer:boolean, metin:string, kapi?:string, sebep?:string}}
 */
export function draftKapilarindanGecir(metin, ctx) {
  const lead = ctx?.lead ?? {};
  const findings = ctx?.findings ?? [];

  // 1 — yer tutucu (önce doldurmayı DENER, sonra kalanı reddeder)
  const dold = yerTutuculariDoldur(metin, lead);
  if (!dold.temiz) {
    return { gecer: false, metin: dold.metin, kapi: "yer_tutucu",
      sebep: `Mesajda doldurulmamış yer tutucu kaldı: ${dold.kalanlar.slice(0, 3).join(", ")}. Lead'in adı sana verildi; köşeli/süslü parantez kullanma, adı doğrudan yaz ya da hitabı tamamen at.` };
  }
  const m = dold.metin;

  // 2 — uydurma sosyal kanıt
  const k = sosyalKanitKapisi(m, ctx?.salesProfile);
  if (!k.gecer) {
    return { gecer: false, metin: m, kapi: "sosyal_kanit",
      sebep: `Mesajda kayıtsız sayısal başarı iddiası var: ${k.bulunanlar.slice(0, 3).join(", ")}. Bizim müşteri/sonuç kaydımız YOK; bu cümleyi tamamen çıkar. Mesajın gücü gözlemden gelir, kanıt iddiasından değil.` };
  }

  // 3 — lead rakamı sızması
  const s = leadRakamiSizdiMi(m, lead);
  if (s.sizdi) {
    return { gecer: false, metin: m, kapi: "lead_rakami_sizmasi",
      sebep: `Lead'in KENDİ verisini bizim referansımıza çevirmişsin: ${s.sizanlar.slice(0, 2).join(", ")}. O rakam ONUN gücü: "sizin N yorumunuz" diye yaz, "N müşterimiz" diye değil.` };
  }

  // 4 — olmayan kampanya
  const kam = olmayanKampanyaKapisi(m);
  if (!kam.gecer) {
    return { gecer: false, metin: m, kapi: "olmayan_kampanya",
      sebep: `Olmayan bir indirimden bahsetmişsin: ${kam.bulunanlar.slice(0, 2).join(", ")}. Olumsuzlayarak anmak da yasak; cümleyi tamamen çıkar.` };
  }

  // 5 — teklif taahhüdü
  const t = teklifTaahhuduKapisi(m, ctx?.salesProfile, ctx?.soguk !== false);
  if (!t.gecer) {
    return { gecer: false, metin: m, kapi: "teklif_taahhudu",
      sebep: `Kayıtsız fiyat/ücretsizlik taahhüdü var: ${t.bulunanlar.slice(0, 3).join(", ")}. Teklif MESAJDA değil GÖRÜŞMEDE verilir; bu cümleyi çıkar.` };
  }

  // 6 — marka tekrarı
  const mt = markaTekrariKapisi(m, ctx?.markaAdi);
  if (!mt.gecer) {
    return { gecer: false, metin: m, kapi: "marka_tekrari",
      sebep: `${mt.sebep} ("${mt.cumle}"). O cümlede marka adını bir kez kullan.` };
  }

  // 7 — tek gözlem (aynı bulgunun tekrarı)
  const tg = tekGozlemKapisi(m, findings[0]?.type);
  if (!tg.gecer) {
    return { gecer: false, metin: m, kapi: "tek_gozlem",
      sebep: `${tg.sebep}. Bulguyu BİR kez, kanıtıyla söyle ve geç; ikinci paragrafta ona geri dönme.` };
  }

  // 8 — tek bulgu (farklı bulguların birikmesi)
  const tb = tekBulguKapisi(m, findings);
  if (!tb.gecer) {
    return { gecer: false, metin: m, kapi: "tek_bulgu",
      sebep: `${tb.sebep}. Yalnız BİRİNCİL bulguyu kullan; diğerini mesajdan tamamen çıkar (o görüşme cephanesi).` };
  }

  // 9 — arıza dili (denetim 0 bulgu verdiyse arıza İDDİASI kurulamaz)
  const ad = arizaDiliKapisi(m, findings);
  if (!ad.gecer) {
    return { gecer: false, metin: m, kapi: "ariza_dili", sebep: ad.sebep };
  }

  // 10 — verbatim (denetimde birebir alıntı varsa mesaj onu AYNEN taşır)
  const vb = verbatimKapisi(m, findings);
  if (!vb.gecer) {
    return { gecer: false, metin: m, kapi: "verbatim", sebep: vb.sebep };
  }

  // 11 — konum uydurma (arızanın yeri ancak denetim kaydından gelir)
  const ku = konumUydurmaKapisi(m, ctx?.auditRow);
  if (!ku.gecer) {
    return { gecer: false, metin: m, kapi: "konum_uydurma", sebep: ku.sebep };
  }

  // 12 — konu kancası (iki alakasız olgu birleştirilemez)
  const kk = konuKancaKapisi(m, findings, lead);
  if (!kk.gecer) {
    return { gecer: false, metin: m, kapi: "konu_kancasi", sebep: kk.sebep };
  }

  // 13 — sektör tutarlılığı (anılan alıcı tipi lead'in hattına uymalı)
  const st = sektorTutarliligiKapisi(m, lead);
  if (!st.gecer) {
    return { gecer: false, metin: m, kapi: "sektor_tutarliligi", sebep: st.sebep };
  }

  // 14 — açılış (üç çapa)
  const a = acilisKapisi(m, lead, ctx?.auditRow);
  if (!a.gecer) {
    return { gecer: false, metin: m, kapi: "acilis",
      sebep: `${a.sebep}. İlk cümlen şu anda: "${a.ilk}". İlk cümle bu mesajın SADECE bu firmaya yazılabileceğini kanıtlamalı: işletme adının ayırt edici parçası, ilçesi, ya da kendi ölçülen verisi (yorum sayısı/puanı/siteden alıntı) ilk cümlede geçsin. Kendini tanıtan cümleyle açma.` };
  }

  // 15 — CTA netliği (tek gün/saat + açık kanal)
  const cta = ctaNetligiKapisi(m, ctx?.acikKanallar);
  if (!cta.gecer) {
    return { gecer: false, metin: m, kapi: "cta_netligi", sebep: cta.sebep };
  }

  // 16 — paragraf yapısı
  const par = paragrafKapisi(m);
  if (!par.gecer) {
    return { gecer: false, metin: m, kapi: "paragraf",
      sebep: `${par.sebep}. Hedef yapı: (1) güç+gözlem, (2) teklif, (3) saatli çağrı.` };
  }

  return { gecer: true, metin: m };
}


// ═══════════════════════════════════════════════════════════════════════════
// CTA TAZELİĞİ — randevu GÖNDERİM ANINDA hesaplanır
// ═══════════════════════════════════════════════════════════════════════════
//
// Sorun (kullanıcı, 20 Ağu): draft'ta "Perşembe 11:00" yazıyor ama mesaj
// günler sonra gönderilebiliyor. Geçmiş bir slot öneren mesaj, "gerçekten
// bakmış biri" izlenimini tek cümlede yok eder.
// Kural: gönderim anı + 1 İŞ GÜNÜ, saat 11:00. Hafta sonu atlanır.

const GUNLER = ["Pazar", "Pazartesi", "Salı", "Çarşamba", "Perşembe", "Cuma", "Cumartesi"];
const AYLAR = ["Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran",
               "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık"];

// ── ÜNLÜ UYUMU: "11:00'da" DEĞİL "11:00'de" ────────────────────────────────
// Canlı vaka (D2, 20 Ağu): mesajda "11:00'da" yazıyordu. Bulunma eki saatin
// OKUNUŞUNA göre değişir — "on bir" ince ünlüyle biter → "-de"; ayrıca "üç,
// dört, beş" sert ünsüzle biter → "-te". Biz lead'lere sitelerindeki kusuru
// gösteren mektuplar yazıyoruz; kendi ekimiz yanlış olamaz. Mesaj demodur.
const SAAT_EKI = {
  0: "da", 1: "de", 2: "de", 3: "te", 4: "te", 5: "te", 6: "da", 7: "de",
  8: "de", 9: "da", 10: "da", 11: "de", 12: "de", 13: "te", 14: "te",
  15: "te", 16: "da", 17: "de", 18: "de", 19: "da", 20: "de", 21: "de",
  22: "de", 23: "te",
};
// Dakika sıfır değilse ek DAKİKAYA takılır ("14:30'da", "09:45'te").
const DAKIKA_EKI = {
  5: "te", 10: "da", 15: "te", 20: "de", 25: "te", 30: "da",
  35: "te", 40: "ta", 45: "te", 50: "de", 55: "te",
};

/** "11:00" → "de" · "14:30" → "da" · "09:45" → "te" */
export function saatEki(saat) {
  const m = String(saat ?? "").match(/(\d{1,2})[:.](\d{2})/);
  if (!m) return "de";
  const sa = Number(m[1]), dk = Number(m[2]);
  if (dk !== 0) return DAKIKA_EKI[dk] ?? "da";
  return SAAT_EKI[sa] ?? "de";
}

/**
 * Gönderim anından sonraki ilk iş günü, 11:00.
 * `tam` alanı TARİHLİDİR ("21 Ağustos Cuma 11:00'de") — bilerek:
 * "bu hafta Perşembe" gibi haftaya göreli ifade, mesaj günler sonra
 * gönderildiğinde YANLIŞ olur (Cuma gönderiminde "bu hafta Pazartesi"
 * aslında gelecek haftadır). Tarih verilince cümle her an doğru kalır.
 */
export function randevuHesapla(simdi = new Date()) {
  const d = new Date(simdi.getTime());
  d.setHours(11, 0, 0, 0);
  d.setDate(d.getDate() + 1);                 // en az +1 gün
  while (d.getDay() === 0 || d.getDay() === 6) d.setDate(d.getDate() + 1); // hafta sonu atla
  const saat = "11:00";
  return {
    tarih: d,
    gun: GUNLER[d.getDay()],
    saat,
    tam: `${d.getDate()} ${AYLAR[d.getMonth()]} ${GUNLER[d.getDay()]} ${saat}'${saatEki(saat)}`,
  };
}

/**
 * Metindeki gün+saat önerisini gönderim anına göre tazeler.
 * "Perşembe 11:00" · "perşembe günü saat 11:00" · "Salı 14:30" → hepsi
 * hesaplanan yeni slota çevrilir.
 * @returns {{metin:string, degisti:boolean, yeni:string}}
 */
export function ctaTazele(metin, simdi = new Date()) {
  const { tam } = randevuHesapla(simdi);
  const yeni = tam;                    // "21 Ağustos Cuma 11:00'de"
  let degisti = false;
  // Gün+saat cümlesinin TAMAMINI değiştirir; varsa öndeki haftaya göreli
  // ifadeyi ("Bu hafta …", "haftaya …") ve sondaki eski bulunma ekini
  // ("'da"/"'te") de yutar — yoksa "21 Ağustos Cuma 11:00'de'da" çıkardı.
  const onEk = `(?:(?:bu|önümüzdeki|gelecek)\\s+hafta\\s+|haftaya\\s+)?`;
  const ek = `(?:['’](?:d|t)[ae])?`;
  const re = new RegExp(
    `${onEk}(?:${GUNLER.join("|")})(?:\\s+günü)?(?:\\s+saat)?\\s*\\d{1,2}[:.]\\d{2}${ek}`,
    "gi",
  );
  let m = String(metin ?? "").replace(re, () => { degisti = true; return yeni; });
  // Gün adı yok, yalnız saat varsa ("11:00'de görüşelim") tarihi komple yaz
  if (!degisti) {
    const soloSaat = new RegExp(`${onEk}(?<![\\d:])\\d{1,2}[:.]\\d{2}${ek}(?![\\d:])`, "i");
    if (soloSaat.test(m)) { m = m.replace(soloSaat, yeni); degisti = true; }
  }
  return { metin: m, degisti, yeni };
}


// ═══════════════════════════════════════════════════════════════════════════
// CTA NETLİĞİ — tek gün, tek saat, açık kanal
// ═══════════════════════════════════════════════════════════════════════════
//
// Canlı vaka (20 Ağu): "Bu hafta Çarşamba veya Perşembe 11:00-12:00 arasında
// … WhatsApp üzerinden hızlı bir kontrol yapıp…"
// İki kusur: (1) seçenek sunmak kararı erteletir — motorun §5 S3 kuralı
// "tek net ölçülebilir eylem"; (2) WhatsApp kanalı BAĞLI DEĞİL — açık
// olmayan kanaldan temas vaat etmek tutulmayan vaattir.

const KANAL_ADLARI = { whatsapp: /whatsapp|wp\b|watsap/i, instagram: /instagram|\bIG\b/i, telefon: /telefon(?:la)?\s+ar/i };

/**
 * @param {string} metin
 * @param {string[]} acikKanallar bağlı ve aktif kanal tipleri (örn ["email"])
 * @returns {{gecer:boolean, sebep:string}}
 */
export function ctaNetligiKapisi(metin, acikKanallar) {
  const govde = safGovde(metin);

  // 1 — İKİ GÜN / SEÇENEK sunma
  const ikiGun = new RegExp(`(${GUNLER.join("|")})\\s*(?:,|veya|ya da|/)\\s*(${GUNLER.join("|")})`, "i");
  if (ikiGun.test(govde)) {
    return { gecer: false, sebep: "CTA'da iki gün seçeneği var: tek gün, tek saat öner. Seçenek sunmak kararı erteletir." };
  }
  // 2 — SAAT ARALIĞI ("11:00-12:00 arası")
  if (/\d{1,2}[:.]\d{2}\s*[-–—]\s*\d{1,2}[:.]\d{2}/.test(govde)) {
    return { gecer: false, sebep: "CTA'da saat aralığı var: tek saat öner (örn '11:00'), aralık değil." };
  }
  // 3 — HAFTAYA GÖRELİ İFADE (gönderim gecikince yanlışa döner)
  if (new RegExp(TR_ONCE + "(?:(?:bu|önümüzdeki|gelecek)\\s+hafta|haftaya)", "i").test(govde)) {
    return { gecer: false, sebep: `CTA'da "bu hafta / haftaya" gibi haftaya göreli ifade var. Draft günler sonra gönderilebilir; Cuma günü gönderilen "bu hafta Pazartesi" aslında GELECEK haftadır; tutulmayan bir randevu olur. Haftayı hiç anma; sade "Perşembe 11:00" yaz, tarihi gönderim anında sistem yazar.` };
  }

  // 4 — KAPALI KANAL VAADİ
  const acik = new Set((acikKanallar ?? []).map(trKatla));
  for (const [kanal, re] of Object.entries(KANAL_ADLARI)) {
    if (re.test(govde) && !acik.has(trKatla(kanal))) {
      return { gecer: false, sebep: `Mesajda "${kanal}" üzerinden temas vaat edilmiş ama o kanal BAĞLI DEĞİL. Açık olmayan kanaldan temas vaat etme; tutulmayan vaat olur. Cümleyi çıkar.` };
    }
  }
  return { gecer: true, sebep: "CTA net" };
}
