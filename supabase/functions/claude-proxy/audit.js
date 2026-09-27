// audit.js — recla_audit_site çekirdeği. SAF JavaScript (JSDoc tipli):
// index.ts (Deno Edge) import eder, test/audit-test.html tarayıcıda koşar.
// Kaynak disiplin: strategic-marketing/sablonlar/20-hizli-denetim-betigi.md.
//
// EN SERT KURAL — betik kusuru dersinden (sablonlar/20 "🐞"):
// "ölçemedim" durumu, ölçülen şeyin durumuyla KARIŞTIRILAMAZ.
// status !== 'ok' iken findings HER ZAMAN boştur; hata sayfasından
// og/başlık çıkarımı yapılmaz, o siteye mesaj üretilmez.

// Birebir alıntı çıkarımı uyum.js'te yaşıyor (kapı da orada) — tek kaynak,
// tek davranış. uyum.js hiçbir şey import etmiyor → döngüsel bağımlılık yok.
import { verbatimAlinti } from "./uyum.js";

export const AUDIT_MAX_AGE_DAYS = 7;        // kapı: denetim bundan bayatsa yeniden denetle
export const AUDIT_FETCH_TIMEOUT_MS = 15000; // site başına fetch tavanı
export const AUDIT_MAX_BYTES = 2 * 1024 * 1024;
export const AUDIT_MAX_BATCH = 10;           // tek araç çağrısında en çok lead
export const AUDIT_POOL = 8;                 // eşzamanlı fetch havuzu
export const AUDIT_MIN_TEXT_LEN = 200;       // altı: unmeasurable (JS-render şüphesi)
export const TITLE_MAX = 65;                 // üstü: Google keser
export const REPEAT_MIN = 3;                 // aynı metin >= 3 kez → bulgu

// ---------------------------------------------------------------- yardımcılar

/** Türkçe güvenli küçük harf (İ→i, I→ı). */
function trLower(s) { return String(s || "").toLocaleLowerCase("tr-TR"); }

const ENTITIES = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", copy: "©", ccedil: "ç", Ccedil: "Ç", uuml: "ü", Uuml: "Ü", ouml: "ö", Ouml: "Ö", scedil: "ş", Scedil: "Ş" };

/** Sık HTML entity'lerini çözer (tam liste değil — denetim için yeterli). */
export function decodeEntities(s) {
  return String(s || "")
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => { try { return String.fromCodePoint(parseInt(h, 16)); } catch { return " "; } })
    .replace(/&#(\d+);/g, (_, d) => { try { return String.fromCodePoint(Number(d)); } catch { return " "; } })
    .replace(/&([a-z]+);/gi, (m, name) => ENTITIES[name] ?? m);
}

/** script/style/noscript/template gövdelerini ve yorumları atar. */
function dropNonContent(html) {
  return String(html || "")
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/<(script|style|noscript|template)\b[\s\S]*?<\/\1\s*>/gi, " ");
}

/** Kaba innerText: etiketler boşluğa, entity'ler çözülür, boşluk sıkışır. */
export function stripTags(html) {
  return decodeEntities(dropNonContent(html).replace(/<[^>]*>/g, " "))
    .replace(/\s+/g, " ").trim();
}

/** Bir etiketin öznitelik değerini okur (çift/tek tırnak, sıra bağımsız). */
function attr(tag, name) {
  const m = tag.match(new RegExp(`(?:^|[^\\w-])` + name + `\\s*=\\s*("([^"]*)"|'([^']*)'|([^\\s>]+))`, "i"));
  return m ? decodeEntities(m[2] ?? m[3] ?? m[4] ?? "") : null;
}

// ------------------------------------------------------------------- çıkarım

export function extractTitle(html) {
  const m = dropNonContent(html).match(/<title[^>]*>([\s\S]*?)<\/title\s*>/i);
  return m ? stripTags(m[1]) : null;
}

/** <meta property=... | name=...> content değeri. */
export function extractMetaContent(html, key) {
  const tags = String(html || "").match(/<meta\b[^>]*>/gi) || [];
  for (const t of tags) {
    const k = attr(t, "property") || attr(t, "name");
    if (k && k.trim().toLowerCase() === key.toLowerCase()) {
      const c = attr(t, "content");
      if (c && c.trim()) return c.trim();
    }
  }
  return null;
}

/** Metindeki telefon benzeri rakam dizileri (>=7 hane), normalize edilmiş. */
function digitRuns(text) {
  const runs = String(text || "").match(/\+?\d[\d\s().\-]{5,}\d/g) || [];
  return runs.map((r) => r.replace(/\D/g, "")).filter((d) => d.length >= 7);
}

/** Son 9 hane karşılaştırması (betikteki kuralın çok-adaylı hâli). */
function suffixMatch(a, b) {
  const tail = b.slice(-9);
  return tail.length >= 7 && a.endsWith(tail);
}

/**
 * tel: linkleri. UYUŞMAZLIK yalnız görünen metinde >=1 numara adayı varken
 * ve HİÇBİRİ href'in son 9 hanesiyle eşleşmezken ilan edilir — yanlış
 * pozitifin maliyeti asimetrik (yanlış iddia = authenticity'nin tersine dönmesi).
 */
export function extractTelLinks(html) {
  const out = [];
  const re = /<a\b[^>]*href\s*=\s*(?:"tel:([^"]*)"|'tel:([^']*)')[^>]*>([\s\S]*?)<\/a\s*>/gi;
  let m;
  while ((m = re.exec(dropNonContent(html))) !== null) {
    const href = (m[1] ?? m[2] ?? "").trim();
    const hrefDigits = href.replace(/\D/g, "");
    const visible = stripTags(m[3]);
    const visDigits = digitRuns(visible);
    out.push({
      href, hrefDigits, visible,
      uyusmaz: hrefDigits.length >= 7 && visDigits.length > 0 && !visDigits.some((v) => suffixMatch(hrefDigits, v)),
    });
  }
  return out;
}

function anchorHrefs(html) {
  const tags = dropNonContent(html).match(/<a\b[^>]*>/gi) || [];
  return tags.map((t) => attr(t, "href") || "").filter(Boolean);
}

/** Tekrar tespiti için metin blokları (p/li/h2-h6 + en içteki div), 60-400 kr. */
export function extractBlocks(html) {
  const src = dropNonContent(html);
  const blocks = [];
  const grab = (re) => { let m; while ((m = re.exec(src)) !== null) blocks.push(stripTags(m[1])); };
  grab(/<p\b[^>]*>([\s\S]*?)<\/p\s*>/gi);
  grab(/<li\b[^>]*>((?:(?!<li\b)[\s\S])*?)<\/li\s*>/gi);
  grab(/<h[2-6]\b[^>]*>([\s\S]*?)<\/h[2-6]\s*>/gi);
  grab(/<div\b[^>]*>((?:(?!<div\b)[\s\S])*?)<\/div\s*>/gi); // en içteki div'ler
  return blocks.filter((b) => b.length >= 60 && b.length <= 400);
}

/** Aynı normalize metnin REPEAT_MIN+ kez geçmesi. */
export function findRepeats(blocks) {
  const c = {};
  for (const b of blocks) { const k = b.replace(/\s+/g, " ").trim(); c[k] = (c[k] || 0) + 1; }
  const top = Object.entries(c).filter(([, n]) => n >= REPEAT_MIN).sort((a, b) => b[1] - a[1])[0];
  return top ? { kez: top[1], metin: top[0].slice(0, 120) } : null;
}

export function extractH1s(html) {
  const out = []; let m;
  const re = /<h1\b[^>]*>([\s\S]*?)<\/h1\s*>/gi;
  while ((m = re.exec(dropNonContent(html))) !== null) { const t = stripTags(m[1]); if (t) out.push(t.slice(0, 120)); }
  return out.slice(0, 3);
}

export function extractYears(text) {
  const out = new Set(); let m;
  const re = /(?:©|copyright)\s*\.?\s*((?:19|20)\d{2})/gi;
  while ((m = re.exec(text)) !== null) out.add(Number(m[1]));
  return [...out];
}

const PARKED = [
  "domain is for sale", "this domain may be for sale", "buy this domain", "sedoparking",
  "hugedomains", "alan adı satılık", "bu alan adı satılıktır", "satılık alan adı",
  "domain park", "parked free", "godaddy.com/park",
];
export function detectParked(text) {
  const t = trLower(text);
  return PARKED.find((p) => t.includes(p)) || null;
}

const PLACEHOLDERS = [
  "lorem ipsum", "add your promotional text", "add your text", "your text here",
  "örnek metin", "buraya metin", "insert your", "sample text", "yazınızı buraya",
];
export function detectPlaceholder(text) {
  const t = trLower(text);
  return PLACEHOLDERS.find((p) => t.includes(p)) || null;
}

// ------------------------------------------------------- gömülü güç adayları

/**
 * Anahtar kalıplar → etiket. Aramalar trLower uzayında yapılır.
 *
 * v2 (19 Ağu): ilk sürüm oto detay / çatı / yerel hizmet sektöründen
 * çıkarılmıştı (distribütörlük · N yıllık · tescilli marka). Toptan ayakkabı
 * taramasında 10 firmadan yalnız 2'sinde güç bulundu ve NADİR'in gerçek kozu
 * — BAŞLIKTAKİ "Türkiye'nin En Büyük Toptan Terlik ve Ayakkabı Tedarikçisi" —
 * hiç yakalanmadı. Aileler artık sektör-bağımsız (motorun kaldıraç listesi).
 */
const STRENGTH_PATTERNS = [
  // — üstünlük / ilk-tek iddiası (sektörden bağımsız en güçlü aile)
  { etiket: "Üstünlük iddiası",      re: /en\s+(?:büyük|eski|köklü|kapsamlı|geniş|çok\s+tercih)|ilk\s+ve\s+tek|türkiye['’]?n[ıi]n\s+(?:ilk|tek|en)|dünyan[ıi]n\s+(?:ilk|tek|en)|sektörün\s+(?:lideri|öncüsü|en)|lider(?:i|iyiz|idir)?|öncü(?:sü|yüz|südür)?|1\s*numara/g },
  { etiket: "Tek/yetkili konum",     re: /tek\s+(?:yetkili|üretici|temsilci|distribütör|adres)|türkiye\s+(?:distribütörü|temsilcisi|mümessili)/g },
  // — ölçek sayıları (iddia değil, sayı: en doğrulanabilir güç)
  // (?<![%\d]) → "%100 müşteri memnuniyeti" ölçek DEĞİLDİR (retestte yakalandı);
  // yüzde ifadeleri ve telefon/uzun sayı kuyrukları elenir.
  { etiket: "Ölçek",                 re: /(?<![%\d])\d[\d.,]*\s*(?:\+|artı)?\s*(?:çeşit|model|ürün\s+çeşidi|kalem|şube|mağaza|bayi|m2|m²|metrekare|personel|çalışan|marka)\b/g },
  { etiket: "İhracat",               re: /\d+\s*(?:\+)?\s*ülke(?:ye|de)?\s*(?:ihracat|satış|gönderim)|ihracat\s+(?:yapıyoruz|yapmaktayız)|(?:yurt\s*dışı|global)\s+(?:satış|ihracat)/g },
  { etiket: "Üretim kapasitesi",     re: /(?:günlük|aylık|yıllık)\s+\d[\d.,]*\s*(?:adet|çift|ton|parça|ürün)|üretim\s+kapasite(?:si|miz)?\s*[:\s]*\d/g },
  { etiket: "Yılların birikimi",     re: /\d{1,3}\s*(?:yıllık|yıldır|yılı?\s+aşkın|yıl\s+(?:tecrübe|deneyim|boyunca))|(?:19|20)\d{2}['’]?\s*[dt][ae]n\s+(?:beri|bu\s+yana)|since\s+(?:19|20)\d{2}|kuruluş(?:u|umuz)?\s*[:.]?\s*(?:19|20)\d{2}/g },
  // — üretim ve mülkiyet
  { etiket: "Kendi üretim/fabrika",  re: /kendi\s+(?:üretim|imalat|markas?ı|markamız|fabrika|atölye)|üreticisiyiz|imalatçı(?:sı|yız)?|üretim\s+tesisi|fabrikam[ıi]z|imalattan\s+(?:satış|direkt)|fabrikadan\s+(?:satış|direkt)/g },
  { etiket: "Tescilli marka",        re: /tescilli(?:\s+marka)?|marka\s+tescil|®|™/g },
  { etiket: "İthalatçılık",          re: /ithalatçı(?:sı|yız)?|ithalat\s+(?:yapıyoruz|yapmaktayız)/g },
  // — yetki ve belge
  { etiket: "Distribütörlük",        re: /distribütör(?:lüğü|lük|ü)?/g },
  { etiket: "Yetkili bayi/servis",   re: /yetkili\s+(?:bayii?|satıcı|servis)|bayii?lik/g },
  { etiket: "Yetki/faaliyet belgesi", re: /(?:yetki|faaliyet|hizmet\s+yeterlilik|kapasite)\s+belgesi/g },
  { etiket: "Sertifika/belge",       re: /iso\s?\d{3,5}|tse\b|ce\s+belgesi|sertifikam[ıi]z|sertifikal[ıi]\s+\w+/g },
  // — sosyal kanıt ve mekanizma
  { etiket: "Kurumsal referans",     re: /referanslar(?:ımız)?|müşterilerimiz\s+arasında|çalıştığımız\s+(?:markalar|firmalar|kurumlar)|(?:tedarikçisiyiz|tedarik\s+ediyoruz)/g },
  { etiket: "Adlandırılmış süreç",   re: /\d+\s*(?:aşamalı|adımlı|kademeli)\s+\w+|(?:kendi|özel)\s+(?:yöntem|sistem|süreç)(?:imiz)?/g },
  { etiket: "Ödül",                  re: /ödüll?ü|birincilik\s+ödülü|ödül\s+(?:aldık|kazandık)/g },
  { etiket: "Düşük taahhütlü giriş", re: /ücretsiz\s+(?:keşif|analiz|danışmanlık|ekspertiz|inceleme|montaj|numune|ön\s*görüşme|deneme)/g },
];

/**
 * ELEME LİSTESİ — bunlar "güç" değildir, her sitede bulunur. Alıntı bu
 * kalıplardan birine denk geliyorsa aday listeye girmez.
 * Gerekçe (19 Ağu): NADİR draft'ında model "garanti ve iade koşullarınız var"
 * diye zorlama bir güç cümlesi kurdu — o bir menü kalemiydi, ayırt edici koz
 * değil. Jenerik ticari zorunluluklar güç sayılmaz.
 */
const STRENGTH_BLACKLIST = [
  /garanti\s+ve\s+iade/i, /iade\s+(?:ve\s+değişim|koşullar|şartlar)/i,
  /mesafeli\s+satış/i, /gizlilik\s+(?:politikası|sözleşmesi)/i,
  /çerez\s+politikası/i, /kullanım\s+koşullar/i, /teslimat\s+koşullar/i,
  /ücretsiz\s+kargo|kargo\s+bedava/i, /güvenli\s+(?:alışveriş|ödeme)/i,
  /müşteri\s+memnuniyeti(?:\s+odaklı)?$/i,
];

/**
 * Kesiti kelime sınırına çeker — kelime ortasından başlayan alıntı ("na
 * İstanbul'da…") modele kırık malzeme verir ve mesaja da kırık geçer.
 * Anahtarın kendisi (anchor) kesitin dışında kalmamalı: sınır aramaları
 * anahtarın solunda/sağında durur.
 */
function kelimeSinirinaHizala(text, bas, son, anchor) {
  let b = bas, e = son;
  if (b > 0) { const bosluk = text.indexOf(" ", b); if (bosluk !== -1 && bosluk < anchor) b = bosluk + 1; }
  if (e < text.length) { const bosluk = text.lastIndexOf(" ", e); if (bosluk > anchor) e = bosluk; }
  return text.slice(b, e).trim();
}

/** <footer> içeriği; yoksa gövdenin son %25'i (alt menü bölgesi yaklaşımı). */
export function extractFooterText(html) {
  const m = dropNonContent(html).match(/<footer\b[^>]*>([\s\S]*?)<\/footer\s*>/i);
  if (m) return stripTags(m[1]);
  const t = stripTags(html);
  return t.slice(Math.floor(t.length * 0.75));
}

/**
 * Gömülü güç ADAYLARI — birebir alıntı (±90 karakter) döner; karar insanda/
 * modelde. Alıntı sitenin kendi cümlesi olduğu için mesajda kullanımı
 * doğrulanabilirdir. (sablonlar/20: "gözle aranır" — araç adayları çıkarır.)
 */
export function findStrengths(fullText, footerText, baslikMetni) {
  const out = [];
  const scan = (text, yer) => {
    if (!text) return;
    const low = trLower(text);
    for (const { etiket, re } of STRENGTH_PATTERNS) {
      re.lastIndex = 0; let m;
      while ((m = re.exec(low)) !== null) {
        const s = Math.max(0, m.index - 90);
        const e = Math.min(text.length, m.index + m[0].length + 90);
        const alinti = kelimeSinirinaHizala(text, s, e, m.index);
        // Jenerik ticari zorunluluklar güç değildir (bkz. STRENGTH_BLACKLIST).
        if (STRENGTH_BLACKLIST.some((k) => k.test(alinti))) continue;
        out.push({ etiket, yer, alinti });
        if (out.filter((x) => x.etiket === etiket).length >= 3) break; // etiket başına 3 aday yeter
      }
    }
  };
  // Sıra = güç sırası. BAŞLIK önce: işletmenin kendi seçtiği en iddialı cümle
  // orada durur ve ziyaretçinin ilk gördüğü yerdir (NADİR'in "Türkiye'nin En
  // Büyük…" kozu gövdede değil, başlıktaydı — v1 bu yüzden kaçırmıştı).
  scan(baslikMetni, "baslik");
  scan(footerText, "footer");
  scan(fullText, "govde");
  // aynı alıntının footer+govde çifte kaydını ele
  const seen = new Set();
  return out.filter((x) => { const k = x.etiket + "|" + x.alinti.slice(0, 60); if (seen.has(k)) return false; seen.add(k); return true; }).slice(0, 10);
}

// ------------------------------------------------------------- URL + charset

/** http(s) dışı şema ve iç ağ hedefleri reddedilir (SSRF önlemi). */
export function normalizeAuditUrl(raw) {
  let s = String(raw || "").trim();
  if (!s) return { url: null, hata: "adres boş" };
  if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(s)) s = "https://" + s;
  let u;
  try { u = new URL(s); } catch { return { url: null, hata: "adres çözümlenemedi: " + s }; }
  if (u.protocol !== "http:" && u.protocol !== "https:") return { url: null, hata: "yalnız http(s): " + u.protocol };
  const h = u.hostname.toLowerCase();
  const privateHost =
    h === "localhost" || h.endsWith(".local") || h.endsWith(".internal") || h === "::1" ||
    /^127\./.test(h) || /^10\./.test(h) || /^192\.168\./.test(h) ||
    /^172\.(1[6-9]|2\d|3[01])\./.test(h) || /^169\.254\./.test(h) || /^0\./.test(h);
  if (privateHost) return { url: null, hata: "iç ağ adresi reddedildi: " + h };
  return { url: u.toString(), hata: null };
}

/** Charset: Content-Type başlığı → meta sniff → utf-8. (TR sitelerde windows-1254 yaygın.) */
export function decodeBody(buffer, contentType) {
  const bytes = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer);
  const pick = (label) => { try { return new TextDecoder(label, { fatal: false }).decode(bytes); } catch { return null; } };
  const fromHeader = (contentType || "").match(/charset=([\w-]+)/i)?.[1];
  if (fromHeader && !/utf-?8/i.test(fromHeader)) { const t = pick(fromHeader); if (t !== null) return t; }
  const head = pick("utf-8")?.slice(0, 4096) ?? "";
  const metaCs = head.match(/<meta[^>]+charset\s*=\s*["']?\s*([\w-]+)/i)?.[1];
  if (metaCs && !/utf-?8/i.test(metaCs)) { const t = pick(metaCs); if (t !== null) return t; }
  return pick("utf-8") ?? "";
}

// ------------------------------------------------------------ ana değerlendirme

/**
 * Saf denetim: HTML metni → bulgular. Ağ yok → test edilebilir.
 * @param {string} html
 * @param {{url?:string, nowYear?:number, leadPhone?:string}} opts
 */
export function auditHtml(html, opts = {}) {
  const nowYear = opts.nowYear ?? new Date().getFullYear();
  const fullText = stripTags(html);

  // ⛔ ÖLÜ/ÖLÇÜLEMEZ SAYFA KORUMASI — findings üretmeden önce.
  const parkImzasi = detectParked(fullText);
  if (parkImzasi) {
    return { status: "parked", findings: [], strengths: [], meta: { imza: parkImzasi, govdeUzunluk: fullText.length } };
  }
  if (fullText.length < AUDIT_MIN_TEXT_LEN) {
    return { status: "unmeasurable", findings: [], strengths: [], meta: { govdeUzunluk: fullText.length, not: "Gövde metni eşiğin altında — JS-render olabilir; 'site bozuk' DEMEK DEĞİL. Tarayıcıda elle bakılmadan bu siteye dair hiçbir iddia kurulamaz." } };
  }

  const findings = [];
  const F = (type, seviye, mesaj, kanit, veri) => findings.push({ type, seviye, mesaj, kanit, veri: veri ?? null });

  // 1) tel: linkleri — en kritik bulgu (🔴🔴)
  const tels = extractTelLinks(html);
  for (const t of tels.filter((x) => x.uyusmaz)) {
    F("tel_uyusmaz", "🔴🔴",
      "Telefon linkine basan, görünen numarayı DEĞİL başka numarayı arıyor.",
      `Sitede görünen: "${t.visible.slice(0, 60)}" — tıklayınca aranan: ${t.href}`, t);
  }

  // 1b) hiç tel: linki yok ama metinde TR telefon var → numara tıklanamıyor
  if (tels.length === 0) {
    const trPhone = fullText.match(/(?:\+?90[\s\-.]?|0)?\(?5\d{2}\)?[\s\-.]?\d{3}[\s\-.]?\d{2}[\s\-.]?\d{2}|(?:\+?90[\s\-.]?|0)\(?[2348]\d{2}\)?[\s\-.]?\d{3}[\s\-.]?\d{2}[\s\-.]?\d{2}/);
    if (trPhone) {
      F("tel_tiklanamaz", "🔴",
        "Telefon numarası sitede düz metin — mobilde dokununca aranmıyor.",
        `Sayfada geçen numara: "${trPhone[0].trim()}", tel: linki sayısı: 0`, { ornek: trPhone[0].trim() });
    }
  }

  // 2) şablon artığı metin
  const ph = detectPlaceholder(fullText);
  if (ph) F("sablon_artigi", "🔴🔴", "Sayfada doldurulmamış şablon metni duruyor.", `Sayfa metninde birebir geçiyor: "${ph}"`, { imza: ph });

  // 3) tekrar eden metin
  const tekrar = findRepeats(extractBlocks(html));
  if (tekrar) F("metin_tekrari", "🔴", `Aynı metin ${tekrar.kez} kez birebir tekrarlanıyor.`, `${tekrar.kez}×: "${tekrar.metin}"`, tekrar);

  // 4) og etiketleri
  const ogEksik = ["og:title", "og:description", "og:image"].filter((k) => !extractMetaContent(html, k));
  if (ogEksik.length) F("og_eksik", "🔴", "Link WhatsApp/sosyal medyada önizlemesiz gidiyor.", `Eksik og etiketleri: ${ogEksik.join(", ")}`, { eksik: ogEksik });

  // 5) başlık
  const baslik = extractTitle(html);
  if (!baslik) F("baslik_yok", "🟠", "Sayfanın <title> başlığı yok.", "title etiketi boş/yok", null);
  else if (baslik.length > TITLE_MAX) F("baslik_uzun", "🟠", `Google başlığı ${TITLE_MAX} karakterde kesiyor — bu başlık ${baslik.length}.`, `"${baslik}" (${baslik.length} karakter)`, { baslik, uzunluk: baslik.length });

  // 6) meta description
  if (!extractMetaContent(html, "description")) F("desc_yok", "🟠", "Google'da başlık altındaki iki açıklama satırı boş çıkıyor.", "meta description yok", null);

  // 7) bayat copyright yılı
  const yillar = extractYears(fullText);
  if (yillar.length && Math.max(...yillar) < nowYear) {
    F("bayat_yil", "🟠", "Footer'daki telif yılı eski — site terk edilmiş izlenimi veriyor.", `© ${Math.max(...yillar)} yazıyor, yıl ${nowYear}`, { yillar });
  }

  // 8) h1 / whatsapp (bilgi seviyesi)
  const h1 = extractH1s(html);
  if (h1.length === 0) F("h1_yok", "🟡", "Sayfanın ana başlığı (h1) yok.", "h1 etiketi bulunamadı", null);
  const hrefs = anchorHrefs(html);
  const wa = hrefs.filter((h) => /wa\.me|api\.whatsapp\.com|whatsapp/i.test(h)).length;
  if (wa === 0) F("wa_yok", "🟡", "WhatsApp bağlantısı yok — Türkiye'de refleks kanal eksik.", "wa.me / whatsapp linki: 0", null);

  // sıralama: en doğrulanabilir + en kritik önce
  const sira = ["tel_uyusmaz", "sablon_artigi", "tel_tiklanamaz", "metin_tekrari", "og_eksik", "baslik_uzun", "baslik_yok", "bayat_yil", "desc_yok", "h1_yok", "wa_yok"];
  findings.sort((a, b) => sira.indexOf(a.type) - sira.indexOf(b.type));

  // gömülü güç adayları
  // Başlık bölgesi: <title> + og:title + h1'ler — işletmenin kendi seçtiği
  // en iddialı cümleler burada durur, güç taraması önce buraya bakar.
  const baslikMetni = [baslik, extractMetaContent(html, "og:title"), ...h1]
    .filter(Boolean).join(" · ");
  const strengths = findStrengths(fullText, extractFooterText(html), baslikMetni);

  // meta — Places numarası çapraz kontrolü YALNIZ aday notu (şubeler farklı olabilir)
  const meta = {
    baslik, baslikUzunluk: baslik ? baslik.length : 0, ogEksik,
    h1, telSayisi: tels.length, wa,
    ig: hrefs.find((h) => /instagram\.com/i.test(h)) || null,
    mail: hrefs.filter((h) => /^mailto:/i.test(h)).map((h) => h.slice(7)).slice(0, 2),
    yillar, govdeUzunluk: fullText.length,
  };
  if (opts.leadPhone) {
    const lp = String(opts.leadPhone).replace(/\D/g, "");
    if (lp.length >= 7 && tels.length > 0 && !tels.some((t) => suffixMatch(t.hrefDigits, lp) || suffixMatch(lp, t.hrefDigits))) {
      meta.leadTelefonNotu = `ADAY (elle doğrula — şube farkı olabilir): Google kaydındaki numara (${opts.leadPhone}) sitedeki tel: linklerinin hiçbiriyle eşleşmiyor.`;
    }
  }
  return { status: "ok", findings, strengths, meta };
}

// ----------------------------------------------------------------- ağ katmanı

/**
 * Siteyi indirir. Ağ hatası → unreachable, HTTP>=400 → http_error.
 * @param {string} url @param {{timeoutMs?:number, maxBytes?:number, fetchImpl?:typeof fetch}} o
 */
export async function fetchSite(url, o = {}) {
  const f = o.fetchImpl ?? fetch;
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), o.timeoutMs ?? AUDIT_FETCH_TIMEOUT_MS);
  try {
    const res = await f(url, {
      signal: ctl.signal, redirect: "follow",
      headers: {
        "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36",
        "Accept": "text/html,application/xhtml+xml",
        "Accept-Language": "tr-TR,tr;q=0.9,en;q=0.5",
      },
    });
    const buf = await res.arrayBuffer();
    return {
      kind: res.status >= 400 ? "http_error" : "ok",
      httpStatus: res.status, finalUrl: res.url || url,
      contentType: res.headers.get("content-type") || "",
      buffer: buf.byteLength > (o.maxBytes ?? AUDIT_MAX_BYTES) ? buf.slice(0, o.maxBytes ?? AUDIT_MAX_BYTES) : buf,
    };
  } catch (e) {
    return { kind: "unreachable", httpStatus: null, finalUrl: url, contentType: "", buffer: null, hata: String(e && e.message || e) };
  } finally { clearTimeout(timer); }
}

/**
 * Uçtan uca tek site denetimi. Ağ hatasında ASLA bulgu üretmez.
 * @param {string|null} rawUrl @param {{leadPhone?:string, nowYear?:number, fetchImpl?:typeof fetch, timeoutMs?:number}} opts
 */
export async function auditSite(rawUrl, opts = {}) {
  if (!rawUrl || !String(rawUrl).trim()) {
    return {
      status: "no_website", url: null, finalUrl: null, httpStatus: null,
      findings: [{ type: "site_yok", seviye: "🔴", mesaj: "İşletmenin kayıtlı web sitesi yok — müşteri Google'da bulup siteye gidemiyor.", kanit: "Google Places kaydında website alanı boş", veri: null }],
      strengths: [], meta: {},
    };
  }
  const { url, hata } = normalizeAuditUrl(rawUrl);
  if (!url) return { status: "unreachable", url: String(rawUrl), finalUrl: null, httpStatus: null, findings: [], strengths: [], meta: { hata } };
  const res = await fetchSite(url, opts);
  if (res.kind !== "ok") {
    return { status: res.kind, url, finalUrl: res.finalUrl, httpStatus: res.httpStatus, findings: [], strengths: [], meta: { hata: res.hata ?? `HTTP ${res.httpStatus}` } };
  }
  const html = decodeBody(res.buffer, res.contentType);
  const r = auditHtml(html, { url, nowYear: opts.nowYear, leadPhone: opts.leadPhone });
  return { status: r.status, url, finalUrl: res.finalUrl, httpStatus: res.httpStatus, findings: r.findings, strengths: r.strengths, meta: r.meta };
}

/** Basit eşzamanlılık havuzu — sıra korunur. */
export async function runPool(items, limit, fn) {
  const out = new Array(items.length); let i = 0;
  const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (i < items.length) { const k = i++; out[k] = await fn(items[k], k); }
  });
  await Promise.all(workers);
  return out;
}

// -------------------------------------------------------------------- kapı

/** Mesaj üretimine izin veren statüler. */
export const GATE_OK_STATUSES = ["ok", "no_website"];

/**
 * KAPI KARARI — kod, prompt değil. Karar belgesi: "prompta yazılan kural
 * ikna edilebilir, koda yazılan edilemez."
 * @param {{status?:string, fetched_at?:string}|null} auditRow
 * @param {{nowMs?:number, maxAgeDays?:number}} o
 * @returns {{gecer:boolean, sebep:string}}
 */
export function gateCheck(auditRow, o = {}) {
  const nowMs = o.nowMs ?? Date.now();
  const maxAge = (o.maxAgeDays ?? AUDIT_MAX_AGE_DAYS) * 24 * 60 * 60 * 1000;
  if (!auditRow) return { gecer: false, sebep: "denetim kaydı yok — önce recla_audit_site" };
  const t = Date.parse(auditRow.fetched_at || "");
  if (!Number.isFinite(t) || nowMs - t > maxAge) return { gecer: false, sebep: `denetim bayat (>${o.maxAgeDays ?? AUDIT_MAX_AGE_DAYS} gün) — yeniden denetim gerek` };
  if (!GATE_OK_STATUSES.includes(auditRow.status)) {
    return { gecer: false, sebep: `site denetlenemedi (${auditRow.status}) — ölçülemeyen siteye mesaj üretilmez; tarayıcıda elle bakın` };
  }
  return { gecer: true, sebep: "denetim taze ve geçerli" };
}

// ------------------------------------------------------------- rapor üretimi

const STATUS_TR = {
  ok: "denetlendi",
  no_website: "sitesi yok (bu kendisi bir bulgu)",
  unreachable: "ULAŞILAMADI — ölçüm yok; bu 'site bozuk' demek DEĞİL (DNS/ağ/zaman aşımı olabilir)",
  http_error: "HTTP hatası — ölçüm yok (403/429/503 ise bot koruması olabilir; tarayıcıda elle bak)",
  parked: "park/satılık alan adı — ulaşılacak site yok, aday listesine girmez",
  unmeasurable: "ÖLÇÜLEMEDİ — gövde çok kısa (JS-render şüphesi); tarayıcıda elle bakılmadan iddia kurulamaz",
};

/**
 * Araç çıktısı: modele dönen Türkçe rapor. status!=='ok' satırlarında
 * bulgu YOKTUR ve mesaj üretilmeyeceği açıkça yazılır.
 * @param {Array<{leadId:string, businessName?:string, audit:any}>} results
 */
export function renderAuditReport(results) {
  const L = [];
  const uygun = [];
  for (const r of results) {
    const a = r.audit;
    L.push(`— ${r.businessName ?? r.leadId} · ${a.url ?? "site kayıtlı değil"} → ${STATUS_TR[a.status] ?? a.status}${a.httpStatus ? ` (HTTP ${a.httpStatus})` : ""}`);
    if (GATE_OK_STATUSES.includes(a.status)) {
      uygun.push(r.leadId);
      for (const f of a.findings.slice(0, 4)) L.push(`   ${f.seviye} ${f.mesaj} · KANIT: ${f.kanit}`);
      if (!a.findings.length) L.push(`   ✅ Dört teknik testten temiz — arıza satılamaz; bu site ADAY DEĞİL, model olabilir (sablonlar/20 eleme kuralı).`);
      for (const s of a.strengths.slice(0, 3)) L.push(`   💎 GÖMÜLÜ GÜÇ ADAYI [${s.etiket} · ${s.yer}]: "${s.alinti.slice(0, 140)}"`);
      if (a.meta?.leadTelefonNotu) L.push(`   ⚠️ ${a.meta.leadTelefonNotu}`);
    } else {
      L.push(`   ⛔ MESAJ ÜRETİLMEZ — ölçemedim durumu site kusuru sayılmaz, bulgu da üretilmez.`);
    }
  }
  L.push("");
  L.push(`Denetimden geçen lead: ${uygun.length}/${results.length}.`);
  if (uygun.length) L.push(`👉 SONRAKİ ADIM: recla_send_batch({"channel":"email","lead_ids":${JSON.stringify(uygun)}}) — draft'lar denetim bulgularıyla yazılır, onay kuyruğuna düşer.`);
  else L.push(`👉 Denetimden geçen lead yok — mesaj üretilemez. Siteleri tarayıcıda elle kontrol edin ya da başka lead deneyin.`);
  return L.join("\n");
}

/**
 * Draft prompt'una enjekte edilen denetim bloğu. Kapıdan geçmemiş kayıtta
 * null döner — draft üretimi bu blok olmadan yapılamaz (send_batch tarafı).
 * @param {{status:string, findings:any[], strengths:any[], url?:string, fetched_at?:string}} auditRow
 */
export function buildDraftAuditBlock(auditRow) {
  if (!auditRow || !GATE_OK_STATUSES.includes(auditRow.status)) return null;
  const f = Array.isArray(auditRow.findings) ? auditRow.findings : [];
  const s = Array.isArray(auditRow.strengths) ? auditRow.strengths : [];
  // SIRA ÖNEMLİ — canlı duman testi (19 Ağu) kanıtladı: model bloktaki sırayı
  // mesaja taşıyor. Arıza önce yazılınca prompt "önce güç" dese de mesaj
  // arızayla açıldı. Blok artık mesajın istenen sırasını birebir yansıtır:
  // 1) GÜÇ (teslim) → 2) ARIZA (tek) → 3) kural.
  const L = [`SİTE DENETİMİ (recla_audit_site · ${auditRow.fetched_at ?? ""} · ${auditRow.url ?? "site yok"}):`];
  L.push(`ADIM 1 — MESAJIN AÇILIŞI (önce bu gelir, arızadan ÖNCE):`);
  if (s.length) {
    L.push(`GÖMÜLÜ GÜÇ ADAYLARI — birini seç ve ilk cümlede teslim et. Aşağıdakiler sitenin HAM metnidir: olguyu KENDİ cümlenle aktar, bu satırları birebir yapıştırma (yarım kalan alıntı amatör görünür). Tırnak kullanacaksan en fazla 3-5 kelime:`);
    for (const x of s.slice(0, 3)) L.push(`- [${x.etiket}] ${x.alinti.slice(0, 140)}`);
  } else {
    L.push(`GÖMÜLÜ GÜÇ ADAYI YOK — güç uydurma; varsa Places verisinden (puan, yorum sayısı) güç teslim et.`);
  }
  if (f.length) {
    L.push(`ADIM 2 — ANCAK BUNDAN SONRA ARIZA (mesajda EN FAZLA BİR tane):`);
    // ⭐ YALNIZ BİRİNCİL ARIZA VERİLİR (kullanıcı kararı, 20 Ağu).
    // Blok eskiden "yedek arıza" da sunuyordu; bu, "tek bulgu kullan"
    // kuralıyla ÇELİŞİYORDU — kural yasaklarken girdi ikinci arızayı
    // gösteriyordu. Canlıda ölçüldü: dört bulgulu lead'de model her turda
    // farklı bir arızaya kayıp kapılara takıldı, 6 koşumda geçemedi.
    // Sözleşme–girdi hizalaması: modele tek malzeme verilir.
    L.push(`DOĞRULANABİLİR ARIZA — bu mesajda kullanacağın TEK arıza: ${f[0].mesaj} KANIT: ${f[0].kanit}`);
    // ⭐ VERBATIM (kullanıcı kararı, 20 Ağu — canlı vaka D1). Denetim
    // `3×: "Buraya Başlık Gelecek …"` bulmuştu; model bunu "ürün
    // açıklamalarında aynı metin 3 kez tekrarlanıyor" diye GENELLEŞTİRDİ.
    // Kopyalanamaz kanıt silinmiş, üstüne denetimde olmayan bir konum
    // uydurulmuştu. Alıntı artık ayrı satırda ve ZORUNLU — kapı da kontrol
    // eder (verbatimKapisi), yani girdi ile sözleşme aynı şeyi söylüyor.
    const alinti = verbatimAlinti(f[0]);
    if (alinti) {
      L.push(`BİREBİR ALINTI — bu ifadeyi bulgu cümlesinde TIRNAK İÇİNDE aynen kullan: "${alinti}"`);
      L.push(`Alıntının kendisi kanıttır: alıcı 10 saniyede kendi sitesinde aratıp doğrulayabilir, hiçbir rakip mesajına kopyalayamaz. Genellersen ("aynı metin tekrarlanıyor") mesajın tek somut delilini silmiş olursun.`);
      // ⛔ DÜZELTME (21 Ağu): bu satır eskiden "kanca ALINTININ KENDİSİ olsun"
      // diyordu — yeni kural tam tersini istiyor (şablon metni konuda
      // alıntılanamaz). Girdi, kapının yasakladığını emrediyordu: yedek-arıza,
      // "ULAŞMADIĞINI söyle" ve FORMAT bloğu vakalarının dördüncüsü.
      L.push(`⛔ KONU SATIRI: yukarıdaki alıntıyı KONUYA KOYMA. Şablon/yer-tutucu metni ("Buraya Başlık Gelecek" sınıfı) konu satırında alıcının kutusunda BİZİM şablonumuz bozukmuş gibi okunur, üstelik "önce güç sonra arıza" sırasını mesaj açılmadan bozar. Alıntı GÖVDEDE kalır, konuda değil.`);
      L.push(`⭐ KONU SATIRI = VERİ ÇAPASI: lead'in ölçülen verisiyle kur ve bulgunun VARLIĞINI ima et, içeriğini açma. Örn: "Bağcılar'da 73 yoruma ulaşan sitenizde tek bulgu". Rakamı kullanmak serbest; sadece bulguyu ona nedensel olarak BAĞLAMA ("73 yorumun altında gizli sorun" ✗ — yorumlar arıza gizlemez).`);
    }
    L.push(`⛔ KONUM UYDURMA: yukarıdaki kayıt arızanın sayfanın NERESİNDE olduğunu söylemiyor. "ürün açıklamalarında", "ana sayfanızda", "menüde" gibi bir yer YAZMA — kayıtta olmayan konum uydurmadır ve kodda reddedilir.`);
    if (f.length > 1) {
      L.push(`(Denetimde ${f.length - 1} arıza daha var ama SANA VERİLMİYOR — onlar görüşme cephanesi. Bu mesajda yalnız yukarıdakini kullan.)`);
    }
    L.push(`KURAL: Bu blokta olmayan hiçbir site iddiası kurulamaz. Mesajın sırası: ÖNCE güç (Adım 1), SONRA tek arıza (Adım 2), sonra teklif. Arızayla açılan mesaj saldırgan olur — sıra bozulamaz.`);
  } else {
    // ⭐ EKSEN DEĞİŞİKLİĞİ (kullanıcı kararı, 20 Ağu): temiz site ELENMEZ.
    // Canlı vaka: model "şu an sitenizde belirgin bir arıza bulamadım" diye
    // YAZDI — denetim sürecini alıcıya anlatmak mesajı zayıflatıyor ve
    // Recla'yı "arıza tamircisi" gibi gösteriyor. Recla'nın asıl işi
    // MÜŞTERİ BULMAK. Arıza yoksa mesajın ekseni pozitif gözleme döner.
    L.push(`ADIM 2 — ARIZA YOK: bu sitede doğrulanabilir arıza bulunamadı.`);
    L.push(`⛔ "arıza bulamadım" / "sorun göremedim" / "her şey yolunda görünüyor" DEME. Denetim sürecini alıcıya anlatma — o senin iç işin.`);
    // ⛔ DÜZELTME (kullanıcı kararı, 20 Ağu — canlı vaka D2): bu satır eskiden
    // "o gücün hak ettiği kurumsal alıcıya ULAŞMADIĞINI söyle" diyordu.
    // Sonuç: 0 bulgulu lead'e "kurumsal alıcılara ulaşamadığınızı GÖRÜYORUM"
    // yazıldı — ölçülmemiş bir kusurun gözlem diliyle iddiası, yani ürünün
    // ana vaadinin tam tersi. Model uydurmamıştı; GİRDİ emrediyordu.
    // Yedek-arıza vakasının aynısı. Talep kaldırıldı, eksen ileriye döndü.
    L.push(`⭐ EKSENİ DEĞİŞTİR: mesaj arıza üzerine değil, Adım 1'deki GÜÇ üzerine kurulur. Kalıp: gücü teslim et → Recla'nın İLERİYE DÖNÜK ne yapacağını söyle ("bu gücü daha fazla kurumsal alıcının önüne çıkarırız") → teklifi MÜŞTERİ BULMAYA bağla (Recla'nın işi müşteri bulmaktır, site tamiri değil) → somut ve tarihli tek adım.`);
    L.push(`⛔ ARIZA İDDİASI YASAK: bu sitede ölçülmüş bir kusur YOK. "ulaşamıyorsunuz", "görünmüyor", "eksik", "yetersiz", "kaçırıyorsunuz", "yeterince …değil", "tam potansiyelini göstermiyor" gibi hiçbir eksiklik çerçevesi kurma — ölçmediğin kusuru iddia etmek, ürünün "yalnız doğrulanabilir gözlem" vaadini çürütür. Ne YAPACAĞINI anlat, onların neyi BECEREMEDİĞİNİ değil. Kodda reddedilir.`);
    L.push(`KURAL: Bu blokta olmayan hiçbir site iddiası kurulamaz. Site hakkında olumsuz bir şey UYDURMA; arıza yoksa yok.`);
  }
  return L.join("\n");
}
