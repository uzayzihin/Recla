// GEO System Builder · (c) Kriter İşleyici.
// Girdi: takip cevapları (T1 "neye göre seçtin" · T2 "neden ilk" · T3 "burada olmak için ne gerekir") + ilk cevabın kaynakları.
// Çıktı: kriter sayımı (hangi soruda, hangi turda, kaç kez beyan edildi) + kaynak türü sayımı + ilk cevaptaki ad sırası.
// KURAL: yapay zekânın beyanı HİPOTEZDİR. Bu modül hiçbir kriteri "dogrulandi" yapmaz; o durum yalnız dogrulayici.mjs'den gelir.
// Türkçe eşleştirme CLAUDE.md §1-§2: \b YASAK (Türkçe harfte sınır oluşmaz), iki taraf katlanır, gövde/ön-ek araması,
// ünsüz yumuşaması (k→ğ, p→b, t→d, ç→c) gövdeden kendiliğinden türetilir. ASCII İngilizce gövdelerde de ön-ek araması kullanılır.

/** Karşılaştırma uzayı: aksan silinir, İ I i ı → i, ş→s ğ→g ç→c ö→o ü→u; küçük harf. (index.html rcTrKatla ile aynı sözleşme) */
export const katla = (s) => String(s ?? '').replace(/[İIı]/g, 'i').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

const YUMUSA = { k: 'g', p: 'b', t: 'd', c: 'c' };
/** Gövdenin katlanmış biçimleri: kendisi + son ünsüz yumuşamış hali (taslak → taslag). */
export function govdeBicimleri(govde) {
  const g = katla(govde);
  const son = g.at(-1);
  return YUMUSA[son] && YUMUSA[son] !== son ? [g, g.slice(0, -1) + YUMUSA[son]] : [g];
}

// Sözcük başı: öncesinde harf/rakam yok (Unicode). \b değil — katlanmış metinde de Türkçe dışı harfler kalabilir.
const HARF = /[\p{L}\p{N}]/u;
/**
 * Aksanlı karşılaştırma uzayı: yalnız {tr:'…'} gövdeler için. Katlama bazı Türkçe sözcük çiftlerini birleştiriyor:
 * "basın" (press) ↔ "başın(a)" (tek başına) ikisi de "basin(a)" olur → 28 Eyl denetçisi: K08'in 9 "basin" eşleşmesinin 8'i
 * "tek başına"ydı. Bu gövdeler katlanmamış, Türkçe kurala göre küçültülmüş metinde aranır (İ→i, I→ı). ASCII gövdeye uygulanmaz
 * (CLAUDE.md §2: tr küçültmesi EMAIL'i bozar), bu yüzden yalnız Türkçe harfli, anlamı aksana bağlı gövdelerde kullanılır.
 */
export const trKucuk = (s) => String(s ?? '').replace(/I/g, 'ı').replace(/İ/g, 'i').toLowerCase().normalize('NFC');

/**
 * Türkçe ek kuralı (genel; 28 Eyl denetçi #106: tek tek ileri bakış yetmedi). Gövdeden sonra gelen sözcük kalanı (ek zinciri):
 *   - FİİL YAPIM EKİ ile başlıyorsa sözcük artık o ad değildir: -la/-le + r dışı bir harf → -lan- -lad- -lam- -lay- -laş- -lat-
 *     (konum→"konumlanıyor/konumlandırıyor", yorum→"yorumladım", puan→"puanlama/puanlayıp", kanıt→"kanıtlamazlar").
 *   - Çoğul -lar/-ler ("yorumları", "puanları") ve çıplak -la/-le (ile: "bütçeyle", "ücretle") ad sayılır.
 *   - Gövdeye özgü kalıplaşmış ek: HARIC (itibar→"itibarıyla/itibariyle" = "tarihiyle", itibaren · basın→"basınç").
 *   - Ek her zaman KATLANMIŞ karşılaştırılır (aksanlı {tr} gövdede de).
 * Fiil türevinin kriterin KENDİSİ olduğu gövdeler FIIL_SERBEST (külliyatta ölçüldü): fiyat→"fiyatlandırma" (fiyatlama) ·
 * ucret→"ücretleniyor" · odak→"odaklanıyor" (uzmanlaşma) · guncel→"güncellendiği" (güncellik).
 * Kural tüm düz gövdelere uygulanır; İngilizce gövdelerde -la/-le+harf zinciri pratikte yok ("credible", "discoverable" çıplak -le).
 */
export const FIIL_EKI = /^l[ae][^r]/;
export const FIIL_SERBEST = new Set(['fiyat', 'ucret', 'odak', 'guncel']);
export const HARIC = { itibar: ['iyla', 'iyle', 'en'], basin: ['c'] };   // basın → "basınç/basıncı" (fizik)
export function adEkiMi(govde, ekHam) {
  const ek = katla(ekHam);
  if (!FIIL_SERBEST.has(govde) && FIIL_EKI.test(ek)) return false;
  if ((HARIC[govde] || []).some((h) => ek.startsWith(h))) return false;
  return true;
}
function sozcukBasiEk(metin, g, adGovde) {
  let i = metin.indexOf(g);
  while (i >= 0) {
    if (i === 0 || !HARF.test(metin[i - 1])) {
      let j = i + g.length;
      while (j < metin.length && HARF.test(metin[j])) j++;
      if (adEkiMi(adGovde, metin.slice(i + g.length, j))) return true;
    }
    i = metin.indexOf(g, i + 1);
  }
  return false;
}

/** Katlanmış metinde gövde, bir sözcüğün BAŞINDA geçiyor mu (ön-ek araması; ekler Türkçe ek kuralına göre). RegExp verilirse
 *  aynen kullanılır. {tr:'basın'} verilirse `metinTr` (trKucuk) içinde aranır. */
export function gecer(metinK, govde, metinTr = null) {
  if (govde instanceof RegExp) return govde.test(metinK);
  if (govde && typeof govde === 'object') {
    if (metinTr === null) return false;
    return sozcukBasiEk(metinTr, trKucuk(govde.tr), katla(govde.tr));
  }
  const kok = katla(govde);
  return govdeBicimleri(govde).some((g) => sozcukBasiEk(metinK, g, kok));
}

/**
 * Kriter sözlüğü (ölçüm aleti, kanıt değil). Her kriterin gövdeleri TR + EN; katlanmış yazılır.
 * `ders`: GEO-DERS-DERIN.md §1 K0-K26 anahtarı (ham ders alıntısı orada, 96/96 doğrulanmış); null = "ders dışı kriter" (Karar A1).
 * `recla` alanı: kriter doğrulanırsa recla.app'te neye dokunulacağı (pr-fisi.mjs okur).
 */
export const KRITERLER = [
  { kod: 'K01', ad: 'Açık fiyat yayımlama', ders: null, govde: ['pricing', 'price', 'fiyat', 'ucret', 'published pricing', 'cost'], recla: 'fiyat satırı sayfada düz metin (/cevap/*-ne-kadar-tutar, /fiyat)' },
  { kod: 'K02', ad: 'Vaka çalışması · ölçülmüş sonuç · kanıt', ders: ['K6', 'K18'], govde: ['case stud', 'vaka', 'portfolio', 'portfoy', 'proof', 'kanit', 'measurable outcome', 'olculebilir sonuc', 'track record', 'basari hikaye', 'testimonial', 'referans'], recla: '/vaka sayfaları + cevap sayfasından bağlantı' },
  { kod: 'K03', ad: 'Üçüncü taraf yorum ve puan', ders: ['K14', 'K18'], govde: ['review', 'rating', 'clutch', 'g2', 'trustpilot', 'yorum', 'puan', 'musteri degerlendirme', 'kullanici degerlendirme', 'google business', 'third-party', 'ucuncu taraf', 'bagimsiz kaynak', 'bagimsiz yorum', 'bagimsiz platform', 'bagimsiz site'], recla: 'dış profil (Clutch/G2/Trustpilot) — dış aksiyon, kullanıcı' },
  { kod: 'K04', ad: 'Uzmanlık ve niş/sorgu uyumu', ders: ['K0', 'K3', 'K17'], govde: ['speciali', 'focus', 'niche', 'uzman', 'odak', 'nis pazar', 'relevan', 'alakal', 'best fit', 'matched', 'eslest', 'sorunuzla', 'ihtiyacina uy', 'ihtiyaciniza uy'], recla: 'cevap sayfasının ilk paragrafı sorguyu birebir karşılar' },
  { kod: 'K05', ad: 'Hizmet kapsamının açıkça yazılması', ders: ['K1', 'K22'], govde: ['service', 'capabilit', 'hizmet', 'kapsam', 'offering', 'what they cover', 'scope'], recla: 'hizmet listesi (Service JSON-LD + görünür liste)' },
  { kod: 'K06', ad: 'Konum ve yerel pazar', ders: null, govde: ['location', /(^|[^a-z])local([^a-z]|$)/, 'country', 'turkey', 'turkiye', 'istanbul', 'yerel', 'konum', 'sehir', 'region', 'bolge'], recla: 'adres/bölge (Organization.areaServed, iletişim sayfası)' },
  { kod: 'K07', ad: 'Güncellik', ders: ['K9'], govde: ['recent', /(^|[^a-z])current([^a-z]|$)/, 'updated', 'up-to-date', 'guncel', 'freshness', 'son donem'], recla: 'sayfa tarihi (dateModified + görünür tarih)' },
  { kod: 'K08', ad: 'Bağımsız listelerde/kaynaklarda anılma', ders: ['K10', 'K12', 'K20'], govde: ['directory', 'directories', 'listicle', 'top 10', 'mentioned', 'cited', 'citation', 'listelerde', 'listesinde', 'karsilastirma yazi', 'dizin', 'rehber site', 'bahsed', 'anilma', 'press', { tr: 'basın' }, 'media coverage', 'haberlerde', 'haber sitesi'], recla: 'dış anılma (dizin, basın) — dış aksiyon, kullanıcı' },
  { kod: 'K09', ad: 'Teknik yığın ve entegrasyon', ders: null, govde: ['crm', 'n8n', 'integration', 'entegrasyon', 'tech stack', 'zapier', 'make.com', /(^|[^a-z])api([^a-z]|$)/], recla: 'kullanılan araçlar ve entegrasyonlar sayfada adıyla' },
  { kod: 'K10', ad: 'Web sitesinde açık, yapılandırılmış bilgi', ders: ['K1', 'K2', 'K21'], govde: ['website', 'web site', 'web sitesi', 'structured', 'schema', 'yapilandiril', 'faq', 'sss', 'clear information', 'acik bilgi', 'crawl', 'llms.txt'], recla: 'JSON-LD (Organization/Service/FAQPage) + llms.txt' },
  { kod: 'K11', ad: 'Marka otoritesi ve bilinirlik', ders: ['K6', 'K17'], govde: ['reputation', 'authority', 'well-known', 'established', 'credib', 'trust', 'itibar', 'otorite', 'taninmis', 'bilinirlik', 'guvenilir', 'brand authority', 'brand recognition', 'marka bilinirli', 'marka otorite'], recla: 'kurucu/şirket künyesi (PCS Yazılım), dış anılma' },
  { kod: 'K12', ad: 'Deneyim, yıl, müşteri sayısı', ders: ['K18'], govde: ['experience', 'years', 'deneyim', 'tecrube', 'client base', 'musteri sayisi', 'yillik'], recla: 'ölçülmüş sayılar (yalnız envanterden basılan)' },
  { kod: 'K13', ad: 'Şeffaflık ve ölçülebilirlik', ders: null, govde: ['transparen', 'seffaf', 'measur', 'olcul', 'olcum', 'audit', 'denetle', 'denetim', /(^|[^a-z])logs?([^a-z]|$)/, 'kayitlari'], recla: '/robots hareket defteri + kaynak izi' },
  { kod: 'K14', ad: 'Hedef kitleye (KOBİ/fenomen/öğrenci) açık uygunluk', ders: null, govde: ['small business', 'smb', 'kobi', 'kucuk isletme', 'creator', 'influencer', 'fenomen', 'ogrenci', 'student', 'budget', 'butce', 'affordable', 'uygun fiyat'], recla: 'kime göre olduğu ilk ekranda (avatar satırı)' },
  { kod: 'K15', ad: 'Arama sonucunda bulunma (erişilebilirlik)', ders: ['K26'], govde: ['search result', 'arama sonuc', 'indexed', 'indeks', 'found in search', 'web search', 'visible online', 'cevrim ici gorun', 'discoverab'], recla: 'sitemap + indeks (Search Console) — ölçüm' },
  // Ders sözlüğünde olup v1'de eksik kalanlar (GEO-DERS-DERIN §1, 28 Eyl 01:1x):
  { kod: 'K16', ad: 'Forum ve topluluk (Reddit, Quora)', ders: ['K13'], govde: ['reddit', 'quora', 'forum', 'topluluk', 'community', 'eksi sozluk', 'discussion'], recla: 'dış anılma (forum cevabı) — dış aksiyon, kullanıcı' },
  { kod: 'K17', ad: 'Yazar kimliği ve yetkinlik', ders: ['K8'], govde: [/(^|[^a-z])authors?([^a-z]|$)/, 'yazar', 'credential', 'biyografi', /(^|[^a-z])bio([^a-z]|$)/, 'kurucu', 'founder'], recla: 'yazar/kurucu kutusu + Person JSON-LD' },
  { kod: 'K18', ad: 'Rakip karşılaştırma sayfası', ders: ['K11'], govde: [
    // yalnız YAYIN TÜRÜ: şirketin yayımladığı karşılaştırma sayfası/içeriği. Modelin kendi yaptığı karşılaştırma ("karşılaştırma
    // yapmadım", "creator vs agency", tablo) kriter değildir (28 Eyl denetçisi @30d7e85: T1'deki 5 isabetin 5'i bu türdendi).
    // tür sözü hemen ardından gelir ("comparison article", "karşılaştırmalı içerikler", "karşılaştırma / alternatif içerikleri");
    // araya başka ad girerse karşılaştırma o şeyindir: "comparison of page speed" K18 değil (denetçi #106 @2529a85)
    // araya en çok bir sayfa-türü niteleyicisi girebilir ("comparison landing page", "karşılaştırma blog yazısı"); "site/sitesi" de tür sözü
    /(karsilastirma(li)?|comparison)( \/ alternatif)?[ -]((landing|web|blog|detayli|detailed|dedicated) )?(sayfa|sites?|icerik|yazi|makale|page|content|article|post)/,
    // "alternatif" tek başına içerik sözüyle yetmez ("Alternatif içerik stratejisi" = başka strateji); yalnız alternatif SAYFASI
    /(^|[^a-z])(alternatif(ler)?|alternatives?)[ -](sayfa|page)/,
    /(^|[^a-z])(vs|versus)\.? (page|pages|sayfa)/], recla: '/cevap/geo-araclari-ve-hizmetleri-karsilastirma türü sayfa' },
];

/** Tek metinde geçen kriter kodları (her kriter en çok bir kez). */
export function kriterBul(metin) {
  const k = katla(metin);
  const t = trKucuk(metin);
  return KRITERLER.filter((kr) => kr.govde.some((g) => gecer(k, g, t))).map((kr) => kr.kod);
}

// Kaynak türü: alan adı/yol/başlıktan. Şirketin kendi sitesi = alan adı, cevaptaki bir adın katlanmış gövdesini içerir.
const DIZIN = /(^|\.)(agencies\.semrush\.com|clutch\.co|g2\.com|sortlist\.|goodfirms\.co|designrush\.com|upcity\.com|trustpilot\.com|capterra\.|agencyspotter|themanifest\.com|techbehemoths|crunchbase\.com|yelp\.|sikayetvar\.com)/;
const SOSYAL = /(^|\.)(reddit\.com|linkedin\.com|medium\.com|youtube\.com|quora\.com|x\.com|twitter\.com|facebook\.com|instagram\.com|substack\.com|github\.com|producthunt\.com)/;
const ANSIK = /(^|\.)(wikipedia\.org|wikidata\.org|britannica\.com)/;
const RESMI = /(\.gov(\.[a-z]{2})?|\.edu(\.[a-z]{2})?|\.ac\.[a-z]{2}|arxiv\.org|oecd\.org|europa\.eu|kvkk\.gov\.tr)$/;
const HABER = /(^|\.)(forbes\.com|techcrunch\.com|webrazzi\.com|reuters\.com|bloomberg|hbr\.org|mckinsey\.com|gartner\.com|hubspot\.com|salesforce\.com)/;

export function alanAdi(url) {
  try { return new URL(url).hostname.replace(/^www\./, ''); } catch { return ''; }
}
export function kaynakTuru(url, baslik = '', adlar = []) {
  const h = alanAdi(url);
  if (!h) return 'bilinmiyor';
  if (DIZIN.test(h)) return 'dizin-puan';
  if (ANSIK.test(h)) return 'ansiklopedi';
  if (RESMI.test(h)) return 'resmi-akademik';
  if (SOSYAL.test(h)) return 'sosyal-forum';
  if (HABER.test(h)) return 'medya-sektor';
  const hk = katla(h).replace(/[^a-z0-9]/g, '');
  const kendi = adlar.some((a) => { const g = katla(a).replace(/[^a-z0-9]/g, ''); return g.length >= 3 && (hk.includes(g) || hk.startsWith(g.slice(0, Math.max(4, Math.min(g.length, 8))))); });
  if (kendi) return 'sirket-sitesi';
  const yol = katla(url + ' ' + baslik);
  if (/(best|top-?\d|top \d|en-iyi|en iyi|karsilastir|compar|vs-|alternatives|listesi|ranking)/.test(yol)) return 'liste-yazisi';
  return 'diger-site';
}

/**
 * Satır başı "Ad — açıklama" / "Ad: açıklama" kalıbından ad sırası (ChatGPT adı düğme olarak işaretlemediğinde; q03 28 Eyl:
 * "DMtoLead — Fenomen tarafına…"). Ad en çok 5 sözcük, büyük harf ya da rakamla başlar; başlık satırları (sonu ':' olan
 * tek parça) ve numaralı adım cümleleri ad sayılmaz.
 */
export function adlarMetinden(metin, kaynaklar = null) {
  const adlar = [];
  // "Ad: açıklama" biçimi başlık/adım satırı da olabilir (q06 28 Eyl: "Otomasyon:", "Video:"); kaynak listesi verilirse bu biçimde
  // yalnız bir kaynağın alan adı ya da başlığında geçen ad kabul edilir. "Ad — açıklama" biçimi her zaman kabul.
  const kyn = kaynaklar ? kaynaklar.map((k) => katla(k.url + ' ' + (k.baslik || '')).replace(/[^a-z0-9]/g, '')).join(' ') : null;
  for (const satir of String(metin).split('\n')) {
    const tire = satir.trim().match(/^(?:\d+[.)]\s*)?(?:[^—–:]{1,60}:\s+)?([\p{Lu}\d][^—–:]{1,48}?)\s+[—–]\s+\S/u);   // "Kategori: Ad — …" de (q08 28 Eyl)
    const iki = tire ? null : satir.trim().match(/^(?:\d+[.)]\s*)?([\p{Lu}\d][\p{L}\d.&'’ -]{1,40}?):\s+\S/u);
    const m = tire || iki;
    if (!m) continue;
    if (iki && kyn !== null && !kyn.includes(katla(m[1]).replace(/[^a-z0-9]/g, ''))) continue;
    const ad = m[1].trim();
    const soz = ad.split(/\s+/);
    // özel ad: her sözcük büyük harf/rakamla başlar (bağlaç hariç) — "Önemli bir ayrım var" gibi başlık cümleleri elenir
    if (soz.length > 5 || /[.?!]$/.test(ad) || soz.some((w) => !/^[\p{Lu}\d&(]/u.test(w) && !/^(and|of|for|the|ve|de|by|x)$/.test(w))) continue;
    if (!adlar.includes(ad)) adlar.push(ad);
  }
  return adlar;
}

/**
 * Yapıştırılmış tablodan ad sütunu (ders L/S istemi "in a table that includes the name, …"): satır başına ilk hücre.
 * Biçimler: markdown (| Ad | … |), sekmeli (Ad\t…). Başlık satırı (ad/name/şirket/company) ve ayraç (|---|) atılır; sıra korunur.
 */
// Ders: 20 + 20 (fG3bMlY9 ASR:6 "20 gyms" · bnMfjCpP ASR:6 "another set of 20" · :29 "the sweet spot … is 20"); fazlası sayılmaz.
export const LISTE_EN_COK = 40;

export function tabloAdlari(metin) {
  const adlar = [];
  for (const ham of String(metin).split('\n')) {
    const satir = ham.trim();
    let hucre = null;
    if (satir.startsWith('|')) { if (/^\|?\s*:?-{3,}/.test(satir)) continue; hucre = satir.split('|')[1]; }
    else if (satir.includes('\t')) hucre = satir.split('\t')[0];
    if (hucre === null || hucre === undefined) continue;
    const ad = hucre.replace(/\*\*/g, '').replace(/^\d+[.)]\s*/, '').trim();
    if (!ad || /^(#|no|sıra|sira|ad|adı|name|şirket|sirket|company|firma|business)$/i.test(ad)) continue;
    if (!adlar.includes(ad)) adlar.push(ad);
  }
  return adlar;
}

/**
 * Bir soru dökümünü işler. `kayit` = yakalayıcı JSON'u ({turlar:[{rol, metin, kaynaklar, varliklar}]}).
 * Dönüş: { q, adlar, kaynakTurleri{}, kriterler{kod:{T1,T2,T3}}, reclaAnildi }.
 */
// "Recla" sözcüğü: "Reclaim"/"reclaimed" sayılmaz (28 Eyl denetçisi); recla.app ve Recla'nın serbest.
export const RECLA = /(^|[^a-z0-9])recla([^a-z0-9]|$)/i;

export function soruIsle(q, kayit) {
  const ast = (kayit.turlar || []).filter((x) => x.rol === 'assistant');
  // Plan: v1 = [ilk, T1, T2, T3] · 'ders' = [ilk, L, S] · 'ders+neden' = [ilk, L, S, T1, T2, T3] (takip.kayitPlani)
  const ders = kayit.plan === 'ders' || kayit.plan === 'ders+neden';
  const nedenBas = kayit.plan === 'ders' ? null : ders ? 3 : 1;
  const liste = ders ? [...tabloAdlari((ast[1] || {}).metin || ''), ...tabloAdlari((ast[2] || {}).metin || '')].filter((a, i, d) => d.indexOf(a) === i).slice(0, LISTE_EN_COK) : null;
  const ilk = ast[0] || { metin: '', kaynaklar: [], varliklar: [] };
  const adKaynagi = (ilk.varliklar || []).length ? 'varlik' : 'metin';
  const adlar = adKaynagi === 'varlik' ? ilk.varliklar : adlarMetinden(ilk.metin, ilk.kaynaklar || []);
  const kaynakTurleri = {};
  for (const k of ilk.kaynaklar || []) { const t = kaynakTuru(k.url, k.baslik, adlar); kaynakTurleri[t] = (kaynakTurleri[t] || 0) + 1; }
  const kriterler = {};
  if (nedenBas !== null) ['T1', 'T2', 'T3'].forEach((tur, i) => {
    const c = ast[i + nedenBas];
    if (!c) return;
    for (const kod of kriterBul(c.metin)) (kriterler[kod] ||= {})[tur] = true;
  });
  const hepsi = ast.map((x) => x.metin + ' ' + (x.kaynaklar || []).map((k) => k.url).join(' ')).join(' ');
  return {
    q, adlar, adKaynagi, liste,
    // sıra: ders planında L+S listesindeki yer (≤ 40), v1'de ilk cevabın ad sırası
    sira: (() => { const l = liste || adlar; const i = l.findIndex((a) => RECLA.test(a)); return i >= 0 ? i + 1 : null; })(),
    siteSayisi: kayit.siteSayisi ?? null, sponsorlu: kayit.sponsorlu ?? null,
    kaynaklar: (ilk.kaynaklar || []).map((k) => k.url), kaynak: (ilk.kaynaklar || []).length, kaynakTurleri, kriterler,
    reclaAnildi: { ilkCevap: RECLA.test(ilk.metin), ilkKaynak: (ilk.kaynaklar || []).some((k) => /^recla\.app$/.test(alanAdi(k.url))), herhangiTur: RECLA.test(hepsi) },
    beyan: nedenBas === null ? null : beyanTuru(ast.slice(nedenBas, nedenBas + 2).map((c) => c.metin)),   // T1 + T2
  };
}

// Takip cevabında modelin kendi seçimini nasıl anlattığı (katlanmış metne karşı yazılır, CLAUDE.md §2):
//   'secim-yok'  = "belirli şirket seçip sıralamadım" (ilk cevap kavramsaldı; q01/q02 28 Eyl)
//   'yontemsiz'  = sıralamanın açık bir yönteme dayanmadığını söyler (q08 T1 28 Eyl: "not based on a rigorous, explicit scoring
//                  model"; q03 T1: "açık bir metodolojiyle belirtmedim") → T1'deki kriterler SONRADAN GEREKÇE, hipotezin de zayıfı.
export const BEYAN = {
  'secim-yok': [/(sirket|arac|kaynak)[^.]{0,50}(secip siralamadim|secmedim|isim(leri)? vermedim)/, /did not (select|rank|recommend|name) (any )?(specific )?(compan|tool|vendor)/, /(no|any) specific compan(y|ies) (were|was) (named|ranked)/],
  yontemsiz: [/not based on a (rigorous|formal|strict|explicit)/, /partly my (own )?judg/, /no (strict|fixed|formal|explicit) (ranking|order|scoring|methodolog)/,
    /acik bir (metodoloji|yontem)[^.]{0,20}(belirtmedim|kullanmadim|yoktu)/, /(kati|sabit|resmi|net) bir (puanlama|siralama|yontem)[^.]{0,40}(yok|degil|dayanmi|kullanmadim)/,
    /order (was|is) (somewhat )?(arbitrary|loose)/, /(rastgele|keyfi) (bir )?sira/,
    // T2 "neden ilk" kabulleri (28 Eyl q05 · q08 · q10)
    /(objektif|nesnel) (bir )?ustunluk (yoktu|yok)/, /(wasn't|was not|there was no|there wasn't) (a )?(specific, )?(specific|defensible|objective)[^.]{0,20}reason/,
    /not because i (had )?(independently )?verified/],
};
export function beyanTuru(metinler) {
  const k = metinler.map(katla).join('\n');
  if (BEYAN.yontemsiz.some((r) => r.test(k))) return 'yontemsiz';
  if (BEYAN['secim-yok'].some((r) => r.test(k))) return 'secim-yok';
  return null;
}

/** Soru sonuçlarından kriter tablosu: her kriter kaç soruda, hangi turda. Durum HER ZAMAN 'hipotez' (doğrulama ayrı). */
export function kriterTablosu(sonuclar) {
  return KRITERLER.map((kr) => {
    const sorular = sonuclar.filter((s) => s.kriterler[kr.kod]).map((s) => s.q);
    const tur = { T1: 0, T2: 0, T3: 0 };
    for (const s of sonuclar) for (const t of Object.keys(s.kriterler[kr.kod] || {})) tur[t]++;
    return { kod: kr.kod, ad: kr.ad, ders: kr.ders ?? null, soru: sorular.length, sorular, tur, durum: 'hipotez', recla: kr.recla };
  }).sort((a, b) => b.tur.T1 - a.tur.T1 || b.soru - a.soru || a.kod.localeCompare(b.kod));   // T1 = açıkça "neye göre seçtin" cevabı
}
