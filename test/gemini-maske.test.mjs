// KVKK · Gemini ücretsiz kotaya giden gövdede kişisel veri 0 (4 Eki 2026).
//
// Google'ın ücretsiz koşulu: "Do not submit sensitive, confidential, or personal information to the
// Unpaid Services." Bu dosya üç şeyi sınar:
//   1. maske.js birim davranışı: desenler, karşı örnekler, iki kişi, akış, geri koyma.
//   2. 13 yol: index.ts'in KENDİ gönderim işlevleri (geminiGenerate · geminiChatStream) ve her yolun KENDİ
//      prompt ifadesi kaynaktan çıkarılır, sahte veriyle (gerçek değer yok) koşulur, sahte fetch gövdeyi
//      yakalar → kişisel değer sayısı 0. Kırmızı: aynı ölçüm maskesiz main'de (e4ec8c80) her yolda ≥1.
//   3. draft_reply · send_batch modele lead satırının tamamını değil, yalnız taslak alanlarını verir.
//   4. (denetçi 4 Eki, #136 1. tur) ad hangi harf biçimiyle yazılırsa yazılsın gitmez; model yer tutucuyu
//      bozarsa ya da uydurursa tek kapı cevabı reddeder (sohbette işaretler). Kırmızı: eski uç ad77206a.
//   5. (denetçi 2. tur, #136 @41e1edf2) kesme işaretsiz ek ("Nurgülün") · NFD · JS "i̇" yazılışı da gitmez; meşru
//      cümle kapıdan geçer (24'lük küme); geri koyma harf biçimini korur (10'luk küme); Places adresi maskelenir.
//   6. (denetçi 3. tur, #136 @fde3b29d) önek maskesi: 3 harfli ad + ek, sevgi eki, yumuşama, bitişik ad, küçük harfli
//      kayıt da gitmez; köşeli parantezli bozuk biçim ([KİŞİ 1] · [SİTE 1]) geri konur ya da reddedilir (20'lik küme)
//      ve meşru 24 cümle aynı betikte geçer; aynı kökle başlayan sıradan kelime birebir geri gelir.
//   7. (denetçi 4. tur, #136 @0163f7c5) kayıtta noktalama ("Ayşe-Nur" · "Yılmaz, Ahmet" · "Ahmet Yılmaz." · parantez),
//      "Ahmed/Mehmed" yazılışı ve rakamdan sonra ad ("2Gülşah") da gitmez; bir yer tutucu = bir yazılış: ad ve aynı
//      kökle başlayan kelime birlikteyken model farklı ek yazsa da kelime bozulmaz (20/20), kayıtsız e-posta bütün
//      maskelenir ve birebir döner (3/3); kısa adda (≤3 harf) ek dizisi denetimi gerçek prompt metninde kelime
//      bölmeyi azaltır (kalite bedeli önce/sonra aynı betikte). Kırmızı: 0163f7c5.
// Sahte veri yalnız ".test" alan adı, 555 000 numaraları ve uydurma adlardır.

import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, mkdtempSync, rmSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { stripTypeScriptTypes } from 'node:module';

const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PROXY = path.join(KOK, 'supabase', 'functions', 'claude-proxy');
const MASKE_URL = pathToFileURL(path.join(PROXY, 'maske.js')).href;
const { maskeKur, leadTaslakAlanlari, leadYanitAlanlari, MASKE_TURLERI } = await import(MASKE_URL);
// Maskesiz son main (maskeden önce): kırmızı sınama bu kaynakla koşar.
const MASKESIZ_MAIN = 'e4ec8c8053a169b3356bad327f11fc126de68cce';
// Kapalı ek listesi (#136 3. uç): kısa ad · sevgi eki · küçük harfli kayıt · köşeli parantezli bozuk biçim kırmızısı.
const ESKI_UC3 = 'fde3b29d21c33741f3f9dbdd51b783f60fe72485';
// Harf duyarlı ad maskesi + kapısız geri koyma (#136 ilk uç): harf biçimi ve bozuk yer tutucu kırmızısı.
const ESKI_UC = 'ad77206aaa96a67b26076aa8e4c7ceb2bd708615';
// Kesmesiz ek · NFD · meşru cümle reddi · harf biçimi bozan geri koyma (#136 2. uç): 2. tur kırmızısı.
const ESKI_UC2 = '41e1edf2c5084c45fa20a0a5674c4272d6c291bb';
// Önek maskesi, boşlukla bölünen kayıt, yazılış başına değil değer başına yer tutucu (#136 4. uç): 4. tur kırmızısı.
const ESKI_UC4 = '0163f7c540f277528aef3f9d83aafaa14b0c11f3';

const GECICI = mkdtempSync(path.join(tmpdir(), 'gemini-maske-'));
after(() => rmSync(GECICI, { recursive: true, force: true }));

// ── kaynak okuma yardımcıları ────────────────────────────────────────────────
/** i'den başlayıp derinlik 0'da `durak` karakterlerinden birine kadar tarar (dizge ve şablon farkında). */
function ifadeSonu(s, i, durak) {
  const yigin = [];
  for (; i < s.length; i++) {
    const c = s[i], ust = yigin[yigin.length - 1];
    if (ust === '`') {
      if (c === '\\') { i++; continue; }
      if (c === '`') { yigin.pop(); continue; }
      if (c === '$' && s[i + 1] === '{') { yigin.push('${'); i++; }
      continue;
    }
    if (ust === "'" || ust === '"') {
      if (c === '\\') { i++; continue; }
      if (c === ust) yigin.pop();
      continue;
    }
    if (c === '`' || c === "'" || c === '"') { yigin.push(c); continue; }
    if (c === '{' || c === '(' || c === '[') { yigin.push(c); continue; }
    if (c === '}' || c === ')' || c === ']') { if (yigin.length === 0) return i; yigin.pop(); continue; }
    if (yigin.length === 0 && durak.includes(c)) return i;
  }
  return -1;
}
/** `const ad = …;` ifadesi (çağrıdan önceki en yakın tanım). */
function constBul(s, ad, once) {
  const re = new RegExp(`(?:const|let)\\s+${ad}\\s*(?::[^=]+)?=\\s*`, 'g');
  let m, son = null;
  while ((m = re.exec(s)) && m.index < once) son = m;
  assert.ok(son, `${ad} tanımı bulunamadı`);
  const b = son.index + son[0].length;
  return s.slice(b, ifadeSonu(s, b, ';'));
}
/** İşaretten sonraki ilk geminiGenerate/callClaude çağrısının nesnesi: { tur, user, kisisel }. */
function cagriBul(s, isaret) {
  const i = s.indexOf(isaret);
  assert.ok(i >= 0, `işaret yok: ${isaret}`);
  const re = /(geminiGenerate|callClaude)\(\{/g;
  re.lastIndex = i;
  const m = re.exec(s);
  assert.ok(m, `işaretten sonra çağrı yok: ${isaret}`);
  const govdeBas = m.index + m[0].length - 1;
  const obj = s.slice(govdeBas, ifadeSonu(s, govdeBas + 1, '}') + 1);
  const ozellik = (ad) => {
    const om = obj.match(new RegExp(`\\b${ad}:\\s*`));
    if (!om) return null;
    const b = govdeBas + om.index + om[0].length;
    return s.slice(b, ifadeSonu(s, b, ',}')).trim();
  };
  return { yer: m.index, tur: m[1], user: ozellik('user'), kisisel: ozellik('kisisel') };
}
function islevKaynagi(s, imza) {
  const b = s.indexOf(imza);
  assert.ok(b >= 0, `işlev yok: ${imza}`);
  return s.slice(b, s.indexOf('\n}\n', b) + 2);
}
/** İfadeyi sahte kapsamda değerlendirir (TS tipleri soyulur; bilinmeyen ad ReferenceError verir). */
function degerlendir(ifade, kapsam) {
  const kod = stripTypeScriptTypes(`const __s = ${ifade};`);
  return new Function('__k', `with (__k) { ${kod} return __s; }`)(kapsam);
}

// 5 Eki 2026 (proxy-model-rol): ortak ücretsiz anahtar kalktı; Gemini yalnız işletmenin kendi anahtarıyla gider.
// Gönderim çağrıları bu sahte işletme anahtarını taşır (eski kaynaklarda da geçerli: opts.apiKey önce gelir).
const ISLETME_ANAHTARI = 'sahte-isletme-anahtari';
/** index.ts kaynağından gönderim işlevlerini çıkarıp yüklenebilir modül kurar. */
let modulSayac = 0;
async function gonderimYukle(kaynak, maskeUrl = MASKE_URL) {
  const parca = ['async function geminiGenerate(', 'async function* geminiChatStream(', 'function anthropicHistoryToGemini(']
    .map((imza) => stripTypeScriptTypes(islevKaynagi(kaynak, imza)));
  const dosya = path.join(GECICI, `gonderim-${++modulSayac}.mjs`);
  writeFileSync(dosya, [
    `import { maskeKur } from ${JSON.stringify(maskeUrl)};`,
    `const GEMINI_API_KEY = "sahte-anahtar"; const GEMINI_MODEL_FAST = "sahte-hizli"; const GEMINI_MODEL_PRO = "sahte-pro";`,
    // G20: kill switch açık (0102 platform_flags.ai_harcama_enabled = true); kapalı hali test/ai-harcama-kapisi.test.mjs'te.
    `const aiAcikMi = async () => true;`,
    // G20: Gemini koşu kaydı (0102 ai_isletme_kosu_kaydet) — kaydın kendisi test/ai-harcama-kapisi.test.mjs'te.
    `const geminiKaydet = async () => {};`,
    `const geminiTavanIzin = async () => true; const GUNLUK_TAVAN_MESAJI = 'tavan';`,
    ...parca,
    'export { geminiGenerate, geminiChatStream, anthropicHistoryToGemini };',
  ].join('\n'));
  return import(pathToFileURL(dosya).href);
}

// ── sahte fetch: gövdeyi yakalar, gövdedeki yer tutucuları cevapta geri yollar ───────────
const YER_TUTUCU = new RegExp(`\\[(?:${MASKE_TURLERI.join('|')})_\\d+\\]`, 'g');
let yakalanan = [];
let akisParcalari = null;
// Modelin cevabı: null = gövdedeki yer tutucuları aynen geri yollar · 'bozuk' = biçimi bozulmuş ve uydurulmuş
// yer tutucu · 'esnek' = aynı yer tutucu küçük harf, Türkçe harf ve baştaki sıfırla ([kişi_01]).
let cevapKipi = null;
function cevapUret(yerler) {
  if (cevapKipi === 'bozuk') return 'Merhaba KISI 1, numaranız [TEL_9] · [KISI_99] · {EPOSTA_7}';
  if (cevapKipi === 'esnek') return yerler.map((y) => y.replace(/\[([A-Z]+)_(\d+)\]/, (_, t, n) => `[${t === 'KISI' ? 'kişi' : t.toLowerCase()}_0${n}]`)).join(' ');
  return yerler.join(' ');
}
globalThis.fetch = async (url, init) => {
  const govde = JSON.parse(init.body);
  yakalanan.push({ url: String(url), govde });
  const yerler = [...new Set(JSON.stringify(govde).match(YER_TUTUCU) ?? [])];
  if (String(url).includes(':streamGenerateContent')) {
    const parcalar = akisParcalari ?? [{ text: `Yanıt: ${cevapUret(yerler)}` }];
    const sse = parcalar.map((p) => `data: ${JSON.stringify({ candidates: [{ content: { parts: [p] } }] })}\n\n`).join('')
      + `data: ${JSON.stringify({ candidates: [{ content: { parts: [] }, finishReason: 'STOP' }] })}\n\n`;
    return new Response(sse, { status: 200 });
  }
  return new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: `Taslak: ${cevapUret(yerler)}` }] } }] }), { status: 200 });
};

// ── sahte veri (gerçek değer yok) ────────────────────────────────────────────
// AD: lead'in kayıtlı adı · AD_RE: sayacın aradığı katlanmış kökler. 3. tur senaryoları ikisini birlikte değiştirir
// (adliOlc); lead kopyaları her yolda yeniden kurulur (denetçi 3. tur: sabit kopya sahte sızıntı verir).
let AD = 'Nurgül Kişioğlu';
let AD_RE = /nurgul|kisioglu/g;
const LEAD = {
  id: 'a1b2c3d4-e5f6-4a7b-8c9d-0e1f2a3b4c5d', business_name: 'Sahte Fırın Ltd', get contact_name() { return AD; },
  phone: '+90 555 000 11 22', whatsapp: '905550001122', ig_handle: '@sahte.firin', instagram: 'sahte.firin',
  instagram_id: '17841400000000000', email: 'deneme.kisi@sahte-firin.test', website: 'https://sahte-firin.test/',
  district: 'Kadıköy', segment: 'premium', score: 72, status: 'reached', score_reasoning: 'Puanı yüksek, sitesi var.',
  notes: 'Eşi ile görüşecek\nCuma tekrar ara', sold_amount_tl: 12500, unsub_token: 'sahteJetonABCDEF0123456789abcdefSAHTE',
  decision_role: 'sahip', place_id: 'sahte-place-1',
  raw: {
    rating: 4.6, userRatingCount: 87, types: ['bakery', 'store'], displayName: { text: 'Sahte Fırın Ltd' },
    nationalPhoneNumber: '0555 000 11 22', internationalPhoneNumber: '+90 555 000 11 22', websiteUri: 'https://sahte-firin.test/',
    googleMapsUri: 'https://maps.google.test/?cid=1', formattedAddress: 'Sahte Sk. No:17, Kadıköy',
    addressComponents: [{ longText: 'Sahte Sokak', shortText: 'Sahte Sk.', types: ['route'] },
      { longText: '17', shortText: '17', types: ['street_number'] }, { longText: 'Kadıköy', shortText: 'Kadıköy', types: ['sublocality'] }],
  },
};
// getOwnerAndLead'in 13 sütunu (draft · score · reply)
const lead13 = () => Object.fromEntries(['id', 'business_name', 'contact_name', 'phone', 'whatsapp', 'ig_handle', 'email', 'website',
  'district', 'segment', 'raw', 'score', 'status'].map((k) => [k, LEAD[k]]));
// Alıcının mesajı. HARF_MESAJI: aynı ad küçük, BÜYÜK ve Türkçe harfsiz (alıcı telefondan böyle yazar).
const HARF_MESAJI = 'merhaba ben nurgül kişioğlu. NURGÜL KİŞİOĞLU olarak yazıyorum, nurgul kisioglu da olur. Tel: 0555 000 11 22';
let MESAJ;
const LEAD_MESAJI = 'Merhaba, ben Nurgül Kişioğlu. Fiyatı deneme.kisi@sahte-firin.test adresine atar mısınız? Tel: 0555 000 11 22';
const ORTAK_ILETISIM = 'Telefonum 0555 000 77 88, e-postam ortak@sahte-ortak.test';
const SISTEM = `SİSTEM: kısa yaz.\n\nİşletme: Sahte Ortak Fırıncılık · ürün: ekmek · iletişim ${ORTAK_ILETISIM}`;

/** Türkçe katlama (rcTrKatla uzayı): sayaç adı hangi harf biçimiyle geçerse geçsin bulur. */
function katlaMetin(t) {
  return t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('tr').replace(/[çğıöşüâîû]/g, (c) => ({ ç: 'c', ğ: 'g', ı: 'i', ö: 'o', ş: 's', ü: 'u', â: 'a', î: 'i', û: 'u' })[c]);
}
/** Gövdedeki kişisel değer sayısı (yalnız sayı ve tür; değer basılmaz). */
function kisiselSay(govde) {
  const dizgeler = [];
  (function topla(x) {
    if (typeof x === 'string') dizgeler.push(x);
    else if (Array.isArray(x)) x.forEach(topla);
    else if (x && typeof x === 'object') Object.values(x).forEach(topla);
  })(govde);
  const metin = dizgeler.join('\n');
  const say = (re) => (metin.match(re) ?? []).length;
  const kimliksiz = metin.replace(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi, '');
  const telefon = (kimliksiz.match(/\+?\d[\d\s().-]{7,20}\d/g) ?? [])
    .filter((v) => { const n = v.replace(/\D/g, '').length; return n >= 10 && n <= 13 && !/^\d{4}-\d{2}-\d{2}/.test(v); }).length;
  const ayrinti = {
    ad: (katlaMetin(metin).match(AD_RE) ?? []).length,
    telefon,
    eposta: say(/[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}/g),
    ig: say(/sahte\.firin/g),
    site: say(/sahte-firin\.test|sahte-ortak\.test/g),
    not: say(/Eşi ile görüşecek|Cuma tekrar ara/g),
    tutar: say(/(?<![\d.,])12500(?!\d)/g),
    jeton: say(/sahteJeton/g),
    adres: say(/Sahte S(?:okak|k\.)|No:17/g),
  };
  return { toplam: Object.values(ayrinti).reduce((a, b) => a + b, 0), ayrinti };
}

// ── 13 yol ───────────────────────────────────────────────────────────────────
// isaret: çağrıdan önce gelen, kaynakta tek geçen metin · kapsam: prompt ifadesinin okuduğu adlar (sahte)
// onceki: user ifadesinin dayandığı yerel sabitler (sırayla değerlendirilir)
const YOLLAR = [
  { no: 1, ad: 'recla_draft_reply', isaret: 'case "recla_draft_reply"', kapsam: () => ({ lead: { ...LEAD }, lastIn: { content: MESAJ } }) },
  { no: 2, ad: 'recla_send_batch', isaret: 'case "recla_send_batch"', onceki: ['temelPrompt'],
    kapsam: () => ({ lead: { ...LEAD }, auditBlock: 'SİTE DENETİMİ: tek bulgu', ctx: { owner: { tone: 'samimi' } }, channelLabel: 'email', duzeltmeTalimati: '' }) },
  { no: 4, ad: 'handleOnboard', isaret: 'İş tanımım: ${business}',
    kapsam: () => ({ historyMessages: [{ role: 'user', content: ORTAK_ILETISIM }], business: `Ekmek fırını. ${ORTAK_ILETISIM}` }) },
  { no: 5, ad: 'WhatsApp komut (sahip)', isaret: 'const histText = history.map', onceki: ['histText'],
    kapsam: () => ({ history: [{ role: 'user', content: ORTAK_ILETISIM }], text: 'Raporu ortak@sahte-ortak.test adresine at' }) },
  { no: 6, ad: 'lead cevabı (handleInbound)', isaret: 'Müşteri cevabı (az önce): "${String(text)',
    kapsam: () => ({ leadRow: pick(LEAD, 'id business_name segment district contact_name email phone whatsapp'),
      ownerRow: { business_name: 'Sahte Ortak', product_name: 'ekmek' }, lastOutSnip: 'Merhaba Sahte Fırın Ltd', text: MESAJ }) },
  { no: 7, ad: 'owner/followup-now', isaret: '"followup-now"',
    kapsam: () => ({ l: pick(LEAD, 'id business_name segment district email phone'), o: { business_name: 'Sahte Ortak', product_name: 'ekmek', tone: 'samimi' } }) },
  { no: 8, ad: 'scheduled/followup-scan', isaret: '"followup-scan"',
    kapsam: () => ({ l: pick(LEAD, 'id business_name segment district email phone'), o: { business_name: 'Sahte Ortak', product_name: 'ekmek', tone: 'samimi' } }) },
  { no: 9, ad: 'scheduled/gmail-poll', isaret: 'content.slice(0, 600)',
    kapsam: () => ({ leadRow: pick(LEAD, 'business_name segment district contact_name email phone whatsapp'),
      ownerRow: { business_name: 'Sahte Ortak', product_name: 'ekmek' }, lastOutSnip: '', content: MESAJ }) },
  { no: 10, ad: 'lead-tip', isaret: 'const leadCtx =', kapsam: () => ({ lead: { ...LEAD } }) },
  { no: 11, ad: 'draft', isaret: 'if (path === "draft")', kapsam: () => ({ lead: lead13(), auditBlock: 'SİTE DENETİMİ: tek bulgu', useTone: 'samimi' }) },
  { no: 12, ad: 'score', isaret: 'if (path === "score")', kapsam: () => ({ lead: lead13() }) },
  { no: 13, ad: 'reply', isaret: 'if (path === "reply")',
    kapsam: () => ({ lead: lead13(), transcript: `Sen: Merhaba\nLead: ${MESAJ}`, incoming_text: MESAJ }) },
];
function pick(o, alanlar) {
  return Object.fromEntries(alanlar.split(' ').map((k) => [k, o[k]]));
}
const SOHBET_GECMISI = () => [
  { role: 'user', content: 'Kadıköy fırınlarından birinin ayrıntısını getir' },
  { role: 'assistant', content: [{ type: 'tool_use', id: 't1', name: 'recla_get_lead_detail', input: { lead_id: LEAD.id } }] },
  { role: 'user', content: [{ type: 'tool_result', tool_use_id: 't1', _tool_name: 'recla_get_lead_detail',
    content: JSON.stringify({ lead: LEAD, recent_messages: [{ direction: 'in', content: MESAJ }] }) }] },
  { role: 'assistant', content: `${AD} fiyat istemiş, e-postası deneme.kisi@sahte-firin.test.` },
  { role: 'user', content: `${AD}'na kısa bir cevap taslağı yaz` },
];

/** Bir kaynakta 13 yolu koşar: her yol için gövdedeki kişisel sayı + modelden dönen metin. */
async function yollariOlc(kaynak, { maskeUrl = MASKE_URL, mesaj = LEAD_MESAJI } = {}) {
  MESAJ = mesaj;
  const g = await gonderimYukle(kaynak, maskeUrl);
  const sonuc = [];
  for (const y of YOLLAR) {
    const c = cagriBul(kaynak, y.isaret);
    const kapsam = { ...y.kapsam(), leadYanitAlanlari, leadTaslakAlanlari, JSON, String, Math };
    for (const ad of y.onceki ?? []) kapsam[ad] = degerlendir(constBul(kaynak, ad, c.yer), kapsam);
    const user = /^[A-Za-z_]\w*$/.test(c.user) ? degerlendir(constBul(kaynak, c.user, c.yer), kapsam) : degerlendir(c.user, kapsam);
    const kisisel = c.kisisel ? degerlendir(c.kisisel, kapsam) : undefined;
    yakalanan = [];
    // callClaude yolu: callClaude Gemini'yi system + ownerBlock ve aynı kisisel ile çağırır.
    const cevap = await g.geminiGenerate({ system: SISTEM, user, kisisel, apiKey: ISLETME_ANAHTARI });
    assert.equal(yakalanan.length, 1, `${y.no}: tek gönderim`);
    sonuc.push({ no: y.no, ad: y.ad, cagri: c.tur, user, sayi: kisiselSay(yakalanan[0].govde), cevap: cevap?.text ?? '', reddedildi: cevap === null });
  }
  // 3 · sohbet: geçmiş + araç sonucu (lead ayrıntısı) geminiChatStream ile
  yakalanan = [];
  const contents = g.anthropicHistoryToGemini(SOHBET_GECMISI());
  let metin = '';
  for await (const e of g.geminiChatStream({ model: 'sahte-pro', systemInstruction: SISTEM, contents, tools: [], apiKey: ISLETME_ANAHTARI })) {
    if (e.type === 'text') metin += e.delta;
  }
  sonuc.push({ no: 3, ad: 'sohbet (handleChat · geminiChatStream)', cagri: 'geminiChatStream', sayi: kisiselSay(yakalanan[0].govde), cevap: metin, reddedildi: false });
  return sonuc.sort((a, b) => a.no - b.no);
}

const YENI = readFileSync(path.join(PROXY, 'index.ts'), 'utf8');
const ESKI = (() => {
  const r = spawnSync('git', ['show', `${MASKESIZ_MAIN}:supabase/functions/claude-proxy/index.ts`], { cwd: KOK, encoding: 'utf8', maxBuffer: 64 << 20 });
  return r.status === 0 ? r.stdout : null;
})();

// ── 1 · birim ────────────────────────────────────────────────────────────────
test('maske: kayıtlı ve desenli kişisel değerler yer tutucuya çevrilir, cevapta geri gelir', () => {
  const m = maskeKur();
  m.kaydet(LEAD);
  const giden = m.metin(`Lead: ${JSON.stringify(LEAD)}\n${LEAD_MESAJI}\nSite: sahte-firin.test · IG: @sahte.firin · Ret: https://recla.test/ret?t=${LEAD.unsub_token}`);
  assert.equal(kisiselSay(giden).toplam, 0, JSON.stringify(kisiselSay(giden).ayrinti));
  assert.ok(m.sayi() >= 8);
  assert.equal(m.geriKoy(giden), `Lead: ${JSON.stringify(LEAD)}\n${LEAD_MESAJI}\nSite: sahte-firin.test · IG: @sahte.firin · Ret: https://recla.test/ret?t=${LEAD.unsub_token}`);
});

test('maske: iş bilgisi ve karşı örnekler maskelenmez (işletme adı, ilçe, tarih, saat, fiyat, puan, kimlik)', () => {
  const m = maskeKur();
  m.kaydet(LEAD);
  const metin = 'Sahte Fırın Ltd · Kadıköy · premium · 4.6 puan · 87 yorum · 2026-10-04 11:00 · 04.10.2026 · Perşembe 11:00 · 10.000 TL · 15 dakika · a1b2c3d4-e5f6-4a7b-8c9d-0e1f2a3b4c5d · 2026-10-04T08:00:00.000Z';
  assert.equal(m.metin(metin), metin);
});

test('maske: iki kişi çakışmaz, her biri kendi değerine döner; aynı değer hep aynı yer tutucu', () => {
  const m = maskeKur();
  m.kaydet({ contact_name: 'Nurgül Kişioğlu', phone: '0555 000 11 22' });
  m.kaydet({ contact_name: 'Örnek Yalancıoğlu', phone: '0555 000 33 44' });
  const g = m.metin('Nurgül Kişioğlu (0555 000 11 22) ve Örnek Yalancıoğlu (0555 000 33 44); yine Nurgül Kişioğlu.');
  const ad = g.match(/\[KISI_\d+\]/g);
  assert.equal(ad.length, 3);
  assert.equal(ad[0], ad[2]);
  assert.notEqual(ad[0], ad[1]);
  assert.equal(new Set(g.match(/\[TEL_\d+\]/g)).size, 2);
  assert.equal(m.geriKoy(`${ad[1]} ile ${ad[0]} görüştü`), 'Örnek Yalancıoğlu ile Nurgül Kişioğlu görüştü');
});

test('maske: önek maskesi (#136 onarım 3) — kayıtlı kökle başlayan kelime kökten maskelenir, ek kalır, geri koyma birebir', () => {
  const m = maskeKur();
  m.kaydet({ contact_name: 'Can Örnekoğlu' });
  // Sol sınır Türkçe harf duyarlı (CLAUDE.md §1): kelime içinde geçen kök maskelenmez.
  assert.equal(m.metin('Ercan ve Kayacan geldi'), 'Ercan ve Kayacan geldi');
  assert.match(m.metin("Can'a ve Örnekoğlu'na yaz"), /^\[KISI_\d+\]'a ve \[KISI_\d+\]'na yaz$/);
  // Bilerek kabul (kalite bedeli, SONUC'ta ölçüldü): "Canan" da kökten maskelenir; ek metinde kalır, geri koyma birebir.
  for (const t of ['Canan Hanım geldi', 'Cana iletin', 'Cancığım', 'canım sıkıldı', 'çanta']) {
    const g = m.metin(t);
    assert.match(g, /^\[KISI_\d+\]/, t);
    assert.equal(m.geriKoy(g), t, t);
  }
  const n = maskeKur();
  n.kaydet({ contact_name: 'Nurgül Kişioğlu' });
  assert.match(n.metin("Nurgül'ye sor"), /^\[KISI_\d+\]'ye sor$/);
});

test('maske: geri koyma — köşeli parantezsiz ve küçük harfli yer tutucu döner, bilinmeyen olduğu gibi kalır', () => {
  const m = maskeKur();
  m.kaydet({ contact_name: 'Nurgül Kişioğlu' });
  const y = m.metin('Nurgül Kişioğlu');
  const no = y.match(/\d+/)[0];
  assert.equal(m.geriKoy(`Merhaba ${y}, KISI_${no} ve [kisi_${no}] · [KISI_99]`), 'Merhaba Nurgül Kişioğlu, Nurgül Kişioğlu ve Nurgül Kişioğlu · [KISI_99]');
});

test('maske: akışta bölünen yer tutucu birleşip geri konur (sohbet parça parça gelir)', () => {
  const m = maskeKur();
  m.kaydet({ contact_name: 'Nurgül Kişioğlu', phone: '0555 000 11 22' });
  m.metin('Nurgül Kişioğlu 0555 000 11 22');
  const a = m.akis();
  let o = '';
  for (const p of ['Merhaba [KI', 'SI_', '1] Bey, numara [TEL', '_1', '] ve KIS', 'I_1', ' tamam']) o += a.ekle(p);
  o += a.bitir();
  assert.equal(o, 'Merhaba Nurgül Kişioğlu Bey, numara 0555 000 11 22 ve Nurgül Kişioğlu tamam');
});

test('en az veri: draft_reply ve send_batch alan listesi (notlar, satış tutarı, ret jetonu, iletişim, ham veri yok)', () => {
  assert.deepEqual(Object.keys(leadYanitAlanlari(LEAD)).sort(), ['business_name', 'contact_name', 'district', 'segment', 'status']);
  const t = leadTaslakAlanlari(LEAD);
  assert.deepEqual(Object.keys(t).sort(), ['business_name', 'district', 'instagram_var', 'rating', 'segment', 'site_var', 'status', 'tur', 'yorum_sayisi']);
  assert.equal(t.rating, 4.6);
  assert.equal(t.yorum_sayisi, 87);
  assert.equal(t.site_var, true);
});

// ── 2 · tek nokta ────────────────────────────────────────────────────────────
test('tek nokta: Gemini\'ye giden üç fetch var (üretim · akış · sabit ping); ikisi maskeden geçer, ping sabit metin', () => {
  const adresler = [...YENI.matchAll(/generativelanguage\.googleapis\.com/g)].length;
  assert.equal(adresler, 3);
  for (const imza of ['async function geminiGenerate(', 'async function* geminiChatStream(']) {
    const k = islevKaynagi(YENI, imza);
    assert.match(k, /maskeKur\(\)/, `${imza} maskesiz`);
    assert.match(k, /maske\.(metin|derin)\(/);
    assert.match(k, /maske\.kapi\(|akis\.ekle\(/, `${imza}: cevap tek kapıdan geçmiyor`);
  }
  const ping = YENI.slice(YENI.indexOf('segments[1] === "gemini-ping"'));
  assert.match(ping.slice(0, 3000), /const prompt = "Merhaba! Recla\.app içinden test ediyorum/);
});

test('tek nokta: lead satırı okuyan her Gemini/callClaude çağrısı lead\'i maskeye verir (kisisel)', () => {
  const re = /(geminiGenerate|callClaude)\(\{/g;
  let m, eksik = [], sayi = 0;
  while ((m = re.exec(YENI))) {
    const b = m.index + m[0].length - 1;
    const obj = YENI.slice(b, ifadeSonu(YENI, b + 1, '}') + 1);
    const um = obj.match(/\buser:\s*([^,\n}]+)/);
    if (!um || um[1].trim() === 'opts.user') continue;
    sayi++;
    const satir = YENI.slice(0, m.index).split('\n').length;
    const onceki = YENI.slice(Math.max(0, m.index - 6000), m.index);
    const leadVar = /\b(lead|leadRow|l)\??\.(business_name|email|phone|contact_name)|JSON\.stringify\(lead\)/.test(onceki.slice(onceki.lastIndexOf('const ' + um[1].trim())));
    if (leadVar && !/kisisel:\s*\[/.test(obj)) eksik.push(satir);
  }
  assert.equal(sayi, 15);
  assert.deepEqual(eksik, []);
});

// ── 3 · 13 yol: yeşil (bu dal) ve kırmızı (maskesiz main) ───────────────────
test('13 yol: Gemini gövdesinde kişisel değer 0 · modelin cevabındaki yer tutucular gerçek değere döner', async () => {
  const sonuc = await yollariOlc(YENI);
  assert.equal(sonuc.length, 13);
  const tablo = sonuc.map((r) => `${r.no}·${r.ad}: ${r.sayi.toplam}`);
  for (const r of sonuc) {
    assert.equal(r.sayi.toplam, 0, `${r.no} ${r.ad}: ${JSON.stringify(r.sayi.ayrinti)}`);
    assert.equal((r.cevap.match(YER_TUTUCU) ?? []).length, 0, `${r.no}: cevapta geri konmamış yer tutucu`);
  }
  // Geri koyma: lead'i taşıyan yollarda modelin "yazdığı" yer tutucu gerçek değere döndü.
  for (const no of [1, 6, 9, 11, 13, 3]) {
    assert.match(sonuc.find((r) => r.no === no).cevap, /Nurgül Kişioğlu|Nurgül|Kişioğlu/, `${no}: ad geri gelmedi`);
  }
  console.log(`ℹ yeşil ${tablo.join(' · ')}`);
});

test('13 yol kırmızı: aynı ölçüm maskesiz main\'de (e4ec8c80) her yolda kişisel değer ≥1', { skip: ESKI ? false : 'git geçmişi yok' }, async () => {
  const sonuc = await yollariOlc(ESKI);
  assert.equal(sonuc.length, 13);
  for (const r of sonuc) assert.ok(r.sayi.toplam >= 1, `${r.no} ${r.ad}: maskesiz main'de de 0 — sınama hiçbir şey yakalamıyor`);
  // draft_reply ve send_batch main'de lead satırının tamamını gönderiyordu (not · tutar · jeton).
  for (const no of [1, 2]) {
    const a = sonuc.find((r) => r.no === no).sayi.ayrinti;
    assert.ok(a.not >= 1 && a.tutar >= 1 && a.jeton >= 1, `${no}: ${JSON.stringify(a)}`);
  }
  console.log(`ℹ kırmızı ${sonuc.map((r) => `${r.no}: ${r.sayi.toplam}`).join(' · ')}`);
});

test('draft_reply ve send_batch: modele giden lead JSON\'u yalnız taslak alanları (gerçek prompt ifadesinden)', async () => {
  for (const [isaret, onceki, kapsam, beklenen] of [
    ['case "recla_draft_reply"', [], { lead: { ...LEAD }, lastIn: { content: 'x' } }, ['business_name', 'contact_name', 'district', 'segment', 'status']],
    ['case "recla_send_batch"', ['temelPrompt'], { lead: { ...LEAD }, auditBlock: 'B', ctx: { owner: { tone: 's' } }, channelLabel: 'email', duzeltmeTalimati: '' },
      ['business_name', 'district', 'instagram_var', 'rating', 'segment', 'site_var', 'status', 'tur', 'yorum_sayisi']],
  ]) {
    const c = cagriBul(YENI, isaret);
    const k = { ...kapsam, leadYanitAlanlari, leadTaslakAlanlari, JSON, String };
    for (const ad of onceki) k[ad] = degerlendir(constBul(YENI, ad, c.yer), k);
    const user = degerlendir(constBul(YENI, c.user, c.yer), k);
    const json = JSON.parse(user.match(/Lead(?: bilgisi)?: (\{.*?\})\n/)[1]);
    assert.deepEqual(Object.keys(json).sort(), beklenen, isaret);
  }
});

test('sohbet: araç argümanındaki yer tutucu araca gerçek değerle gider; bölünmüş metin geri konur', async () => {
  const g = await gonderimYukle(YENI);
  const contents = g.anthropicHistoryToGemini(SOHBET_GECMISI());
  akisParcalari = [{ text: 'Taslak: Merhaba [KI' }, { text: 'SI_1], ' }, { functionCall: { name: 'recla_search_leads', args: { ad: '[KISI_1]', not: 'x' } } }];
  const olaylar = [];
  try {
    for await (const e of g.geminiChatStream({ model: 'sahte-pro', systemInstruction: SISTEM, contents, tools: [], apiKey: ISLETME_ANAHTARI })) olaylar.push(e);
  } finally { akisParcalari = null; }
  const metin = olaylar.filter((e) => e.type === 'text').map((e) => e.delta).join('');
  assert.equal(metin, 'Taslak: Merhaba Nurgül Kişioğlu, ');
  assert.deepEqual(olaylar.find((e) => e.type === 'function_call').args, { ad: 'Nurgül Kişioğlu', not: 'x' });
  assert.equal(olaylar.at(-1).type, 'done');
});

// ── 4 · denetçi 1. tur onarımı: harf biçimi · bozuk yer tutucu (kırmızı = eski uç ad77206a) ──────────
const gitGoster = (sha, yol) => {
  const r = spawnSync('git', ['show', `${sha}:${yol}`], { cwd: KOK, encoding: 'utf8', maxBuffer: 64 << 20 });
  return r.status === 0 ? r.stdout : null;
};
const ESKI_UC_INDEX = gitGoster(ESKI_UC, 'supabase/functions/claude-proxy/index.ts');
const ESKI_UC_MASKE = (() => {
  const k = gitGoster(ESKI_UC, 'supabase/functions/claude-proxy/maske.js');
  if (!k) return null;
  const d = path.join(GECICI, 'maske-eski-uc.js');
  writeFileSync(d, k);
  return pathToFileURL(d).href;
})();
const ESKI_UC_VAR = ESKI_UC_INDEX && ESKI_UC_MASKE ? false : 'git geçmişi yok';
const KALINTI = /KISI 1|TEL_9|KISI_99|EPOSTA_7/;

async function kipte(kip, fn) {
  cevapKipi = kip;
  try { return await fn(); } finally { cevapKipi = null; }
}

test('harf biçimi: alıcı adını küçük · BÜYÜK · Türkçe harfsiz yazınca da 13 yolda Gemini gövdesinde ad 0', async () => {
  const sonuc = await yollariOlc(YENI, { mesaj: HARF_MESAJI });
  for (const r of sonuc) assert.equal(r.sayi.toplam, 0, `${r.no} ${r.ad}: ${JSON.stringify(r.sayi.ayrinti)}`);
});

test('harf biçimi kırmızı: eski uçta (ad77206a) tam 5 yolda ad Gemini\'ye gidiyordu (1 · 3 · 6 · 9 · 13)', { skip: ESKI_UC_VAR }, async () => {
  const sonuc = await yollariOlc(ESKI_UC_INDEX, { maskeUrl: ESKI_UC_MASKE, mesaj: HARF_MESAJI });
  const sizan = sonuc.filter((r) => r.sayi.ayrinti.ad > 0).map((r) => r.no);
  assert.deepEqual(sizan, [1, 3, 6, 9, 13]);
  console.log(`ℹ harf kırmızı ${sonuc.map((r) => `${r.no}: ad ${r.sayi.ayrinti.ad}`).join(' · ')}`);
});

test('tek kapı: bozuk/uydurma yer tutucu 13 yolda geçmez — üretim cevabı reddedilir, sohbet ████ ile işaretler', async () => {
  const sonuc = await kipte('bozuk', () => yollariOlc(YENI));
  for (const r of sonuc) {
    if (r.no === 3) {
      assert.match(r.cevap, /████/);
      assert.doesNotMatch(r.cevap, KALINTI);
    } else {
      assert.equal(r.reddedildi, true, `${r.no} ${r.ad}: bozuk cevap reddedilmedi → ${r.cevap}`);
    }
  }
});

test('tek kapı kırmızı: eski uçta bozuk yer tutucu 13 yolda cevaba olduğu gibi geçiyordu', { skip: ESKI_UC_VAR }, async () => {
  const sonuc = await kipte('bozuk', () => yollariOlc(ESKI_UC_INDEX, { maskeUrl: ESKI_UC_MASKE }));
  const gecen = sonuc.filter((r) => !r.reddedildi && KALINTI.test(r.cevap)).map((r) => r.no);
  assert.equal(gecen.length, 13, `geçen: ${gecen}`);
});

test('tek kapı: tanınan biçim ([kişi_01] · [tel_01] …) doğru değere döner, 13 yolda red 0, kalıntı 0', async () => {
  const sonuc = await kipte('esnek', () => yollariOlc(YENI));
  for (const r of sonuc) {
    assert.equal(r.reddedildi, false, `${r.no}`);
    assert.doesNotMatch(r.cevap, /\[[^\]]*_\d+\]/, `${r.no}: ${r.cevap}`);
  }
  for (const no of [1, 3, 6, 9, 11, 13]) assert.match(sonuc.find((r) => r.no === no).cevap, /Nurgül Kişioğlu/, `${no}`);
});

test('tek kapı: yanlış kişiye gitme 0 — [kişi_02] ikinci kişiye döner, bilinmeyen numara ve çıplak "KISI 1" bozuk sayılır', () => {
  const m = maskeKur();
  m.kaydet({ contact_name: 'Nurgül Kişioğlu' });
  m.kaydet({ contact_name: 'Örnek Yalancıoğlu' });
  const a = m.metin('Nurgül Kişioğlu');
  const b = m.metin('Örnek Yalancıoğlu');
  const n = (y) => Number(y.match(/\d+/)[0]);
  assert.deepEqual(m.kapi(`[Kişi_0${n(b)}] ve [KISI ${n(a)}]`), { metin: 'Örnek Yalancıoğlu ve Nurgül Kişioğlu', bozuk: 0 });
  for (const t of ['KISI 1', '[KISI_99]', '{TEL_2}', '(EPOSTA_1)', 'kisi_7', '[KİŞİ_8]', 'adres_9', '[KİŞİ 9]', '[Kişi-7]', '[TEL 1]']) assert.ok(m.kapi(`Merhaba ${t}`).bozuk >= 1, t);
  for (const t of ['TEL 0555 000 11 22', 'Not 1 kez', 'Perşembe 11:00', 'IG hesabınız']) assert.equal(m.kapi(t).bozuk, 0, t);
});

test('harf biçimi: ad parçaları ve iyelik eki her yazılışta; aynı kökle başlayan kelime birebir geri gelir', () => {
  const m = maskeKur();
  m.kaydet({ contact_name: 'Ayşe Kişioğlu' });
  for (const t of ["ayşe'nin", "AYŞE’NİN", 'ayse', 'KİŞİOĞLU', 'kisioglu', 'Ayşe Kişioğlu', 'ayşe  kişioğlu', 'Ayşenin', 'AYŞENİN', 'kişioğlunun', 'Kişioğlularından']) {
    assert.match(m.metin(t), /^\[KISI_\d+\]/, t);
  }
  assert.match(m.metin('kişioğlunun'), /^\[KISI_\d+\]nun$/, 'yalnız kök maskelenir, ek kalır');
  // Önek: başka ad ve kelimeler de kökten maskelenir (kalite bedeli); kök kelime içindeyse dokunulmaz.
  for (const t of ['Ayşegül', 'Ayşenur', 'Kişioğlucan']) {
    assert.match(m.metin(t), /^\[KISI_\d+\]\p{L}+$/u, t);
    assert.equal(m.geriKoy(m.metin(t)), t, t);
  }
  assert.equal(m.metin('Kayşe'), 'Kayşe');
  // 2 harfli ad yalnız tam kelime (önek "su" her kelimeyi yutardı).
  const k = maskeKur();
  k.kaydet({ contact_name: 'Su' });
  assert.match(k.metin("Su'ya sor"), /^\[KISI_\d+\]'ya sor$/);
  for (const t of ['sunum', 'Suat', 'susam']) assert.equal(k.metin(t), t, t);
});

// ── 5 · denetçi 2. tur onarımı (kırmızı = #136 2. uç 41e1edf2) ────────────────────────────────────
async function eskiUcYukle(sha) {
  const kaynak = gitGoster(sha, 'supabase/functions/claude-proxy/index.ts');
  const maske = gitGoster(sha, 'supabase/functions/claude-proxy/maske.js');
  if (!kaynak || !maske) return null;
  const d = path.join(GECICI, `maske-${sha.slice(0, 8)}.js`);
  writeFileSync(d, maske);
  return { kaynak, maskeUrl: pathToFileURL(d).href };
}
const ESKI2 = await eskiUcYukle(ESKI_UC2);
const ESKI2_VAR = ESKI2 ? false : 'git geçmişi yok';
// Denetçinin yazılış kümesi (Robotlar/organizasyon/kayit/20261004-sef-denetci-pr136, 2. tur sonda) — ad bu sınamada Nurgül Kişioğlu.
const YAZILIS = {
  kucuk: 'merhaba ben nurgül kişioğlu, fiyat?',
  BUYUK: 'MERHABA BEN NURGÜL KİŞİOĞLU, FİYAT?',
  harfsiz: 'merhaba ben nurgul kisioglu fiyat?',
  HARFSIZ_BUYUK: 'BEN NURGUL KISIOGLU',
  kesme: "Nurgül'ün siparişi, Kişioğlu'na yazın; nurgul'e de",
  kesmesiz_ek: 'Nurgülün siparişi Kişioğluna yazın',
  karisik: 'ben nUrGüL kİşİoĞlU',
  tek_parca: 'ben nurgül, soyadım sonra',
  nfd: 'ben Nurgül Kişioğlu'.normalize('NFD'),
  js_lower_I: 'ben ' + 'NURGÜL KİŞİOĞLU'.toLowerCase(),
};
// Denetçinin 24 meşru cümlesi (2. tur yp.mjs) — kapı bunları reddetmemeli.
const MESRU = [
  'Perşembe 11:00 uygun mu?', 'TEL 0555 000 11 22 numarasından arayın', 'NOT 1: fiyatlar KDV dahil', '(not 2) teslim cuma',
  'Kampanya (tutar 1) geçerli', 'IG 2 gönderi paylaştık', 'SİTE 3 sayfa', '[Site 1] ana sayfa güncellendi', 'Madde (tel 1) için',
  'Tel-1 hattı meşgul', 'JETON 5 adet', '<not 3>', 'Kişi 2 bekliyor', 'KİŞİ 2 KİŞİLİK MASA', 'Kişi başı 2 adet', '2 kişi', 'Tel: 0212 555 11 22',
  'not 1 tane', 'Not 2026 yılı', 'TUTAR 100 TL', 'IG-2024 kampanyası', 'Site-2 şubesi', '(Kişi 1 ve Kişi 2)', 'e-posta 1 kez',
];
// Denetçinin 10 cümlelik geri koyma kümesi: giden → geri konan özgün metne eşit olmalı (harf biçimi dahil).
const GERI_KUMESI = [
  ['Ayşegül siparişi', 'a'], ['Perşembe 11:00 uygun', 'a'], ['kayak yapalım, kayalık yol', 'a'], ['Kaya Pastanesi Kadıköy', 'a'],
  ['TEL 0555 000 11 22', 'a'], ['Saat 11:00, 14.30, 2026-10-04', 'a'], ['Fiyat 1.250 TL, 12500 TL', 'a'], ['Ayşe-Kaya ortaklığı', 'a'],
  ['canım sıkıldı, umut ediyorum, deniz kenarı', 'b'], ['Canan ile Umutcan ve Denizli', 'b'],
];
function geriKumesiOlc(kur) {
  const a = kur(); a.kaydet({ contact_name: 'Ayşe Kaya', business_name: 'Kaya Pastanesi', phone: '+90 555 000 11 22', email: 'ayse@kaya-pasta.test', notes: 'Perşembe ara' });
  const b = kur(); b.kaydet({ contact_name: 'Can Umut Deniz' });
  return GERI_KUMESI.filter(([t, k]) => { const m = k === 'a' ? a : b; return m.geriKoy(m.metin(t)) === t; }).length;
}
function mesruRed(kur) {
  // (i) yalnız kayıt · (ii) gerçek gövde maskelendikten sonra (KISI · TEL · EPOSTA · SITE · NOT · TUTAR · JETON · ADRES üretilmiş)
  const i = kur(); i.kaydet(LEAD);
  const ii = kur(); ii.kaydet(LEAD); ii.metin(`Lead: ${JSON.stringify(LEAD)}\n${LEAD_MESAJI}`);
  return [i, ii].map((m) => MESRU.filter((t) => m.kapi(t).bozuk > 0).length);
}

test('sayaç kırmızı: NFD ve JS "i̇" yazılışı sayılır (sayaç körse yeşil anlamsız olurdu)', () => {
  assert.equal(kisiselSay({ a: YAZILIS.nfd }).ayrinti.ad, 2);
  assert.equal(kisiselSay({ a: YAZILIS.js_lower_I }).ayrinti.ad, 2);
  assert.equal(kisiselSay({ a: YAZILIS.kesmesiz_ek }).ayrinti.ad, 2);
});

test('10 yazılış × 13 yol: Gemini gövdesinde ad 0 (kesmesiz ek · NFD · JS i̇ dahil) · Places adresi 0', async () => {
  for (const [ad, mesaj] of Object.entries(YAZILIS)) {
    const sonuc = await yollariOlc(YENI, { mesaj });
    for (const r of sonuc) assert.equal(r.sayi.toplam, 0, `${ad} · ${r.no} ${r.ad}: ${JSON.stringify(r.sayi.ayrinti)}`);
  }
});

test('2. tur kırmızı: 41e1edf2\'de kesmesiz ek · NFD · JS i̇ tam 5 yolda (1 · 3 · 6 · 9 · 13) sızıyordu; adres 4 yolda', { skip: ESKI2_VAR }, async () => {
  const satir = [];
  for (const ad of ['kesmesiz_ek', 'nfd', 'js_lower_I']) {
    const sonuc = await yollariOlc(ESKI2.kaynak, { maskeUrl: ESKI2.maskeUrl, mesaj: YAZILIS[ad] });
    const sizan = sonuc.filter((r) => r.sayi.ayrinti.ad > 0).map((r) => r.no);
    assert.deepEqual(sizan, [1, 3, 6, 9, 13], ad);
    satir.push(`${ad}: ${sonuc.filter((r) => r.sayi.ayrinti.ad > 0).map((r) => `${r.no}·${r.sayi.ayrinti.ad}`).join(' ')}`);
  }
  const adres = (await yollariOlc(ESKI2.kaynak, { maskeUrl: ESKI2.maskeUrl })).filter((r) => r.sayi.ayrinti.adres > 0).map((r) => r.no);
  assert.deepEqual(adres, [3, 11, 12, 13]);
  console.log(`ℹ 2. tur kırmızı ${satir.join(' | ')} | adres ${adres.join('·')}`);
});

test('kapı: denetçinin 24 meşru cümlesinde red 0 (kayıtlı ve gövde maskelenmiş iki hâlde) · 41e1edf2\'de red vardı', async () => {
  assert.deepEqual(mesruRed(maskeKur), [0, 0]);
  if (ESKI2) {
    const { maskeKur: eskiKur } = await import(ESKI2.maskeUrl);
    const [i, ii] = mesruRed(eskiKur);
    assert.ok(i >= 1 && ii >= 1, `eski uç red ${i}/${ii}`);
    console.log(`ℹ meşru red yeni 0/24 · 0/24 ↔ 41e1edf2 ${i}/24 · ${ii}/24`);
  }
});

test('geri koyma: denetçinin 10 cümlesinde özgün metin (harf biçimi dahil) 10/10 · 41e1edf2\'de eksikti', async () => {
  assert.equal(geriKumesiOlc(maskeKur), 10);
  if (ESKI2) {
    const { maskeKur: eskiKur } = await import(ESKI2.maskeUrl);
    const eski = geriKumesiOlc(eskiKur);
    assert.ok(eski < 10, `eski uç ${eski}/10`);
    console.log(`ℹ geri koyma yeni 10/10 ↔ 41e1edf2 ${eski}/10`);
  }
});

test('Places adresi: açık adres ve sokak/kapı parçaları maskelenir, ilçe kalır', () => {
  const m = maskeKur();
  m.kaydet(LEAD);
  const g = m.metin(`Adres: ${LEAD.raw.formattedAddress} · sokak: Sahte Sokak · ilçe: Kadıköy`);
  assert.match(g, /^Adres: \[ADRES_\d+\] · sokak: \[ADRES_\d+\] · ilçe: Kadıköy$/);
  assert.equal(m.geriKoy(g), `Adres: ${LEAD.raw.formattedAddress} · sokak: Sahte Sokak · ilçe: Kadıköy`);
});

// ── 6 · denetçi 3. tur onarımı: önek maskesi · köşeli parantez kapısı (kırmızı = #136 3. uç fde3b29d) ─────
const ESKI3 = await eskiUcYukle(ESKI_UC3);
const ESKI3_VAR = ESKI3 ? false : 'git geçmişi yok';
// Denetçinin 3. tur sızan biçimleri (Robotlar/organizasyon/kayit/20261004-sef-denetci-pr136/rapor.md madde 5-6):
// [ad, kayıt, mesaj, sayacın katlanmış kökleri]
const SIZAN3 = [
  ['uc_harf_ad', 'Ali Can', 'Alinin siparişi var, Cana iletin, Aliye söyleyin', 'ali|can'],
  ['uc_harf_ece', 'Ece Naz Er', 'Eceye yazın, Nazın siparişi', 'ece|naz'],
  ['sevgi_cim', 'Gülşah Çiftçioğlu', 'Gülşahcım merhaba', 'gulsah|ciftcioglu'],
  ['sevgi_cigim', 'Gülşah Çiftçioğlu', 'Gülşahçığım merhaba', 'gulsah|ciftcioglu'],
  ['siz_suz', 'Gülşah Çiftçioğlu', 'Gülşahsız olmaz', 'gulsah|ciftcioglu'],
  ['dort_ek', 'Gülşah Çiftçioğlu', 'Gülşahlarındaki sipariş', 'gulsah|ciftcioglu'],
  ['yumusama', 'Ahmet Yılmaz', 'Ahmedin siparişi, Yılmazgile', 'ahmet|ahmed|yilmaz'],
  ['iki_ad_bitisik', 'Ayşe Nur Kaya', 'ben Ayşenur, Kayalar', 'aysenur|ayse|nur|kaya'],
  ['kayit_kucuk', 'gülşah çiftçioğlu', 'Gülşah hanım sordu, çiftçioğluna yazın', 'gulsah|ciftcioglu'],
];
/**
 * Kayıtlı adı ve sayacı değiştirip 13 yolu koşar. Taban: aynı yollar ilgisiz kayıt ve adsız mesajla (kısa kök "can"
 * "ali" şablon metninde de geçer: "canlı"); fark = senaryonun adından gelen sayı (lead satırı + mesaj birlikte).
 */
async function adliOlc(kaynak, maskeUrl, kayit, kok, mesaj, sol = '(?<![a-z0-9])') {
  const once = [AD, AD_RE];
  try {
    AD_RE = new RegExp(`${sol}(?:${kok})`, 'g');
    AD = 'Zeynep Örnekoğlu';
    const taban = await yollariOlc(kaynak, { maskeUrl, mesaj: 'merhaba, fiyat nedir?' });
    AD = kayit;
    const s = await yollariOlc(kaynak, { maskeUrl, mesaj });
    return s.map((r, i) => ({ no: r.no, ad: r.sayi.ayrinti.ad - taban[i].sayi.ayrinti.ad }));
  } finally {
    [AD, AD_RE] = once;
  }
}

test('önek maskesi: denetçinin 3. tur sızan 9 biçimi × 13 yol — Gemini gövdesinde ad 0', async () => {
  for (const [ad, kayit, mesaj, kok] of SIZAN3) {
    const s = await adliOlc(YENI, MASKE_URL, kayit, kok, mesaj);
    for (const r of s) assert.equal(r.ad, 0, `${ad} · yol ${r.no}: ad ${r.ad}`);
  }
});

test('3. tur kırmızı: fde3b29d\'de aynı 9 biçim tam 5 yolda (1 · 3 · 6 · 9 · 13) sızıyordu', { skip: ESKI3_VAR }, async () => {
  const satir = [];
  for (const [ad, kayit, mesaj, kok] of SIZAN3) {
    const s = await adliOlc(ESKI3.kaynak, ESKI3.maskeUrl, kayit, kok, mesaj);
    const sizan = s.filter((r) => r.ad > 0);
    assert.deepEqual(sizan.map((r) => r.no), [1, 3, 6, 9, 13], ad);
    satir.push(`${ad} ${sizan.map((r) => r.ad).join('·')}`);
  }
  console.log(`ℹ 3. tur kırmızı ${satir.join(' | ')}`);
});

// Denetçinin 20 bozuk biçimi (3. tur yp.mjs): kayıt + giden gövde aynı; model yer tutucuyu böyle yazarsa
// geri konmalı ya da reddedilmeli, alıcıya kalıntıyla gitmemeli.
const BOZUK20 = ['Merhaba [KİŞİ 1]', 'Merhaba [Kişi 1]', 'Merhaba [kişi 1]', 'Numara [TEL 1]', 'Numara [Tel 1]', 'Site [SITE 1]',
  'Site [SİTE 1]', 'E-posta [EPOSTA 1]', 'E-posta [E-posta 1]', 'Merhaba [KISI 1]', 'Merhaba KISI 1', 'Merhaba [KISI_99]',
  'Merhaba {KISI 1}', 'Merhaba [KİŞİ-1]', 'Merhaba (KISI_1)', 'Merhaba [KISI_1]', 'Merhaba KİŞİ_1', 'Adres [ADRES 1]',
  'Merhaba [KISI1]', 'Merhaba [KİŞİ1]'];
const KALINTI20 = /[\[{(]\s*(?:K[İIi][ŞSs][İIi]|kişi|Kişi|TEL|Tel|SİTE|SITE|EPOSTA|E-posta|ADRES)\s*[-_ ]?\d/i;
/** Aynı betik iki küme: bozuk biçimin kalıntıyla geçişi (/20) + meşru cümle reddi (/24, iki hâlde). */
function kapiIkiKume(kur) {
  const g = kur();
  g.kaydet({ contact_name: 'Gülşah Çiftçioğlu', phone: '+90 555 000 11 22', email: 'g@sahte.test', website: 'https://sahte.test/' });
  g.metin('Merhaba ben Gülşah Çiftçioğlu, tel 0555 000 11 22, g@sahte.test');
  const gecen = BOZUK20.filter((t) => { const k = g.kapi(t); return k.bozuk === 0 && (KALINTI20.test(k.metin) || /\bKISI \d/.test(k.metin)); });
  return { gecen: gecen.length, mesru: mesruRed(kur) };
}

test('kapı: 20 bozuk biçimin kalıntıyla geçişi 0 VE 24 meşru cümlede red 0 — aynı betik · fde3b29d 11/20 · 41e1edf2 meşru red', async () => {
  const yeni = kapiIkiKume(maskeKur);
  assert.deepEqual(yeni, { gecen: 0, mesru: [0, 0] });
  const satir = [`yeni ${yeni.gecen}/20 · red ${yeni.mesru.join('/')}`];
  if (ESKI3) {
    const e3 = kapiIkiKume((await import(ESKI3.maskeUrl)).maskeKur);
    assert.equal(e3.gecen, 11, 'fde3b29d gerilemesi');
    satir.push(`fde3b29d ${e3.gecen}/20 · red ${e3.mesru.join('/')}`);
  }
  if (ESKI2) {
    const e2 = kapiIkiKume((await import(ESKI2.maskeUrl)).maskeKur);
    assert.ok(e2.mesru[0] >= 1, '41e1edf2 meşru red');
    satir.push(`41e1edf2 ${e2.gecen}/20 · red ${e2.mesru.join('/')}`);
  }
  console.log(`ℹ kapı iki küme: ${satir.join(' | ')}`);
});

test('kapı: köşeli parantezli biçim — üretilmiş yer tutucuya döner; tür üretilmemişse doğal yazılış geçer, BÜYÜK yazılış red', () => {
  const m = maskeKur();
  m.kaydet({ contact_name: 'Nurgül Kişioğlu', phone: '0555 000 11 22' });
  m.metin('Nurgül Kişioğlu 0555 000 11 22');
  for (const t of ['[KİŞİ 1]', '[Kişi-1]', '[kisi1]', '[ Kişi _ 01 ]']) assert.deepEqual(m.kapi(t), { metin: 'Nurgül Kişioğlu', bozuk: 0 }, t);
  assert.deepEqual(m.kapi('[Tel 1]'), { metin: '0555 000 11 22', bozuk: 0 });
  assert.equal(m.kapi('[Site 1] ana sayfa güncellendi').bozuk, 0, 'SITE üretilmedi: doğal yazılış');
  assert.equal(m.kapi('[SİTE 1] ana sayfa').bozuk, 1, 'BÜYÜK: bizim biçimimiz, numara yok');
  assert.equal(m.kapi('[Kişi 2] bekliyor').bozuk, 1, 'KISI üretildi, 2 yok');
  assert.equal(m.kapi('[Not defteri 1]').bozuk, 0, 'tür değil');
  assert.equal(m.isaretle('Merhaba [KİŞİ 9]'), 'Merhaba ████');
  // Sohbet akışı: parçalara bölünen köşeli parantezli biçim birleşip geri konur ya da işaretlenir.
  const a = m.akis();
  let o = '';
  for (const p of ['Merhaba [KİŞ', 'İ 1] Hanım, [Tel', ' 1] ve [KİŞİ ', '9] tamam']) o += a.ekle(p);
  o += a.bitir();
  assert.equal(o, 'Merhaba Nurgül Kişioğlu Hanım, 0555 000 11 22 ve ████ tamam');
});

test('önek geri koyma: aynı kökle başlayan sıradan kelime birebir döner (aynı metinde ad da varken)', () => {
  const m = maskeKur();
  m.kaydet({ contact_name: 'Ali Can' });
  m.kaydet({ contact_name: 'Ahmet Kaya' });
  const t = 'Ali alışveriş yaptı, alım ve alim ayrı; Can canım dedi, Canan ile Umutcan; Ahmedin kayak, Kayalar';
  const g = m.metin(t);
  // Kısa ad ek denetimi (#136 onarım 4): "alışveriş"te "Ali"den sonra ad eki yok → maskelenmez; öteki her kök gider.
  assert.ok(g.includes('alışveriş'), g);
  assert.doesNotMatch(katlaMetin(g.replace('alışveriş', '')), /(?<![a-z0-9])(?:ali|can|ahmet|ahmed|kaya)/);
  assert.equal(m.geriKoy(g), t);
  // Bitişik ad ters sırada ("Nurayşe", kayıt "Ayşe Nur"): ikinci parça yer tutucudan sonra da maskelenir.
  const b = maskeKur();
  b.kaydet({ contact_name: 'Ayşe Nur' });
  assert.doesNotMatch(katlaMetin(b.metin('ben Nurayşe')), /ayse|nur/);
  // Yer tutucunun içi ikinci geçişte ad kökü sayılmaz (kayıtlı ad tür adıyla başlasa da: "Tel" · "Tutar").
  const c = maskeKur();
  c.kaydet({ contact_name: 'Tel Tutar', phone: '0555 000 11 22' });
  assert.match(c.metin('Tel ve Tutar, Telcim, 0555 000 11 22'), /^\[KISI_\d+\] ve \[KISI_\d+\], \[KISI_\d+\]cim, \[TEL_1\]$/);
  // Taslakta tam ad kayıtlı yazılışla döner (alıcı adını küçük/harfsiz yazmış olsa da).
  const n = maskeKur();
  n.kaydet({ contact_name: 'Gülşah Çiftçioğlu' });
  const y = n.metin('ben gulsah ciftcioglu');
  assert.equal(n.kapi(`Merhaba ${y.slice(4)} Hanım`).metin, 'Merhaba Gülşah Çiftçioğlu Hanım');
});

// Kalite bedeli kümesi (Bilinc/orkestra/plan-anlik/20261004-PR136-ONARIM3/kalite/kalite.mjs ile aynı): ilgisiz iş
// kelimesi maskelenmez; kayıtlı kökle başlayan kelime maskelenir ama birebir geri gelir.
const KALITE_KAYIT = ['Ali Can', 'Ayşe Kaya', 'Can Umut Deniz', 'Ece Naz Er', 'Ahmet Yılmaz', 'Gülşah Çiftçioğlu'];
const KALITE_RISKLI = ['Ayşegül', 'Ayşenur', 'Denizli', 'Umutcan', 'Canan', 'Alinda', 'alışveriş', 'alıcı', 'alım', 'alın', 'alıştırma',
  'alim', 'canım', 'canlı', 'cansız', 'canavar', 'çanta', 'çanak', 'ecel', 'nazik', 'nazar', 'nazlı', 'kayak', 'kayalık', 'kayağan',
  'denizci', 'denizaltı', 'umutlu', 'umutsuz', 'erken', 'ertesi'];
const KALITE_ILGISIZ = ['perşembe', 'sipariş', 'fiyat', 'teslim', 'kargo', 'ödeme', 'randevu', 'menü', 'tatlı', 'pasta', 'ekmek', 'kahve',
  'masa', 'rezervasyon', 'indirim', 'kampanya', 'hafta', 'bugün', 'yarın', 'saat', 'adres', 'telefon', 'fatura', 'iade', 'ürün',
  'stok', 'şube', 'kapora', 'paket', 'servis', 'yorum', 'puan', 'teşekkür', 'merhaba', 'görüşme'];

test('kalite bedeli: 35 ilgisiz kelimede maske 0 · 31 riskli kelimenin 20\'si kökten maskelenir (0163f7c5: 29) · geri koyma 66/66 birebir', () => {
  const kur = () => { const m = maskeKur(); for (const k of KALITE_KAYIT) m.kaydet({ contact_name: k }); return m; };
  const maskeli = (liste) => liste.filter((t) => kur().metin(t) !== t).length;
  assert.equal(maskeli(KALITE_ILGISIZ), 0);
  // 2 harfli "Er" yalnız tam kelime (erken · ertesi); kısa ad ek denetimi: alışveriş · alıcı · alın · alıştırma · canavar ·
  // çanak · ecel · nazik · nazar maskelenmez (#136 onarım 4; 0163f7c5'te 29).
  assert.equal(maskeli(KALITE_RISKLI), 20);
  const hepsi = [...KALITE_RISKLI, ...KALITE_ILGISIZ, ...MESRU].join(' · ');
  const m = kur();
  assert.equal(m.geriKoy(m.metin(hepsi)), hepsi);
  for (const t of [...KALITE_RISKLI, ...KALITE_ILGISIZ]) { const k = kur(); assert.equal(k.geriKoy(k.metin(t)), t, t); }
});

// ── 7 · denetçi 4. tur onarımı: kayıt noktalaması · yazılış · bir yer tutucu = bir yazılış · kısa ad eki (kırmızı = 0163f7c5) ──
const ESKI4 = await eskiUcYukle(ESKI_UC4);
const ESKI4_VAR = ESKI4 ? false : 'git geçmişi yok';
// Denetçinin 4. tur ✗1 biçimleri (rapor madde 3 · p1.mjs) + rakamdan sonra ad (madde 4): [ad, kayıt, mesaj, kök, sol sınır]
const SIZAN4 = [
  ['kayit_tireli', 'Ayşe-Nur Kaya', 'Ayşe hanım, Nur abla', 'ayse|nur'],
  ['kayit_virgul', 'Yılmaz, Ahmet', 'Yılmaz Bey aradı', 'yilmaz'],
  ['kayit_nokta', 'Ahmet Yılmaz.', 'Yılmaz Bey aradı', 'yilmaz'],
  ['kayit_parantez', 'Gülşah (Çiftçioğlu)', 'Çiftçioğlu ailesi', 'ciftcioglu'],
  ['yazilis_ahmed', 'Ahmet Yılmaz', 'Ahmed Bey aradı', 'ahmet|ahmed|yilmaz'],
  ['yazilis_mehmed', 'Mehmet Öz', 'Mehmed abi', 'mehmet|mehmed'],
  ['rakam_once', 'Gülşah Çiftçioğlu', '2Gülşah merhaba', 'gulsah', '(?<![a-z])'],
];
// Denetçinin 4. turda yeni uçta 0 bulduğu 8 biçim (p1 · p1b) + kısa ad ekleri (onarım 4): onarım 4 bunları geri açmamalı.
const KORUNAN4 = [
  ['kesmeli_sevgi', 'Gülşah Çiftçioğlu', "Gülşah'cığım, Çiftçioğlu'gil", 'gulsah|ciftcioglu'],
  ['karisik_sevgi', 'Gülşah Çiftçioğlu', 'gÜLşAhCıM, ÇİFTÇİoğluNA', 'gulsah|ciftcioglu'],
  ['iki_parca_ad', 'Ayşe Nur Kaya', 'Ayşe Nur hanım, AyşeNur, Ayşe-Nur, NurAyşe', 'ayse|nur|kaya'],
  ['uc_parca_kisaltma', 'Can Umut Deniz', 'Canumut abi, C. Umut Deniz', 'can|umut|deniz'],
  ['kesmeli_kisa', 'Ali Can', "Ali'ciğim, Can'cım, ALİ'YE", 'ali|can'],
  ['yumusama_c', 'Erdinç Kaya', 'Erdince söyleyin, Erdincin siparişi', 'erdinc|kaya'],
  ['kayit_unvanli', 'Dr. Gülşah Çiftçioğlu', 'Gülşah hanım', 'gulsah'],
  ['rakam_sonra', 'Gülşah Çiftçioğlu', 'gulsah1990 merhaba', 'gulsah', '(?<![a-z])'],
  ['kisa_ad_ekleri', 'Ali Can', 'Alicim, Alicik, Alilerden, Canlarımızdan, Cangil, Canınız', 'ali|can'],
];

test('4. tur: kayıt noktalaması · Ahmed/Mehmed · 2Gülşah × 13 yol ve denetçinin 0 bulduğu biçimler — Gemini gövdesinde ad 0', async () => {
  for (const [ad, kayit, mesaj, kok, sol] of [...SIZAN4, ...KORUNAN4]) {
    const s = await adliOlc(YENI, MASKE_URL, kayit, kok, mesaj, sol);
    for (const r of s) assert.equal(r.ad, 0, `${ad} · yol ${r.no}: ad ${r.ad}`);
  }
});

test('4. tur kırmızı: 0163f7c5\'te aynı 7 biçim tam 5 yolda (1 · 3 · 6 · 9 · 13) sızıyordu', { skip: ESKI4_VAR }, async () => {
  const satir = [];
  for (const [ad, kayit, mesaj, kok, sol] of SIZAN4) {
    const s = await adliOlc(ESKI4.kaynak, ESKI4.maskeUrl, kayit, kok, mesaj, sol);
    const sizan = s.filter((r) => r.ad > 0);
    assert.deepEqual(sizan.map((r) => r.no), [1, 3, 6, 9, 13], ad);
    satir.push(`${ad} ${sizan.map((r) => r.ad).join('·')}`);
  }
  console.log(`ℹ 4. tur kırmızı ${satir.join(' | ')}`);
});

test('kayıt noktalaması: parçalar harf olmayan her işaretle ayrılır; bitişik ad ve tam ad işaretli yazılışta da tek yer tutucu', () => {
  const m = maskeKur();
  m.kaydet({ contact_name: 'Ayşe-Nur Kaya' });
  for (const t of ['Ayşe', 'Nur', 'Kaya', 'Ayşe-Nur', 'Ayşe Nur', 'AYŞE-NUR KAYA', 'Ayşe-Nur Kaya']) assert.match(m.metin(t), /^\[KISI_\d+\]$/, t);
  const v = maskeKur();
  v.kaydet({ contact_name: 'Yılmaz, Ahmet' });
  assert.match(v.metin('Ahmet Yılmaz geldi'), /^\[KISI_\d+\] \[KISI_\d+\] geldi$/);
  assert.match(v.metin('Yılmaz, Ahmet geldi'), /^\[KISI_\d+\] geldi$/);
  // Sondaki nokta kayıttan atılır; tam ad taslakta noktasız kayıtlı yazılışla döner.
  const n = maskeKur();
  n.kaydet({ contact_name: 'Ahmet Yılmaz.' });
  const y = n.metin('ben ahmet yılmaz');
  assert.equal(n.kapi(`Merhaba ${y.slice(4)} Bey`).metin, 'Merhaba Ahmet Yılmaz Bey');
  // Unvan parça sayılmaz (D2): "Bey" kayıtta olsa da başka addan sonra maskelenmez.
  const u = maskeKur();
  u.kaydet({ contact_name: 'ahmet bey' });
  assert.equal(u.metin('Mehmet Bey geldi'), 'Mehmet Bey geldi');
  assert.match(u.metin('Ahmet geldi'), /^\[KISI_\d+\] geldi$/);
  const h = maskeKur();
  h.kaydet({ contact_name: 'ayşe hanım' });
  assert.equal(h.metin('Fatma Hanım geldi'), 'Fatma Hanım geldi');
});

test('yazılış: t/p kelime sonunda da d/b (Ahmed · Mehmed · Yakub) ve ters yön (kayıt Ahmed → Ahmet); k → ğ yalnız ekten önce', () => {
  const kur = (ad) => { const m = maskeKur(); m.kaydet({ contact_name: ad }); return m; };
  for (const [ad, t] of [['Ahmet', 'Ahmed Bey'], ['Mehmet', 'Mehmed abi'], ['Yakup', 'Yakub geldi'], ['Ahmed', 'Ahmet Bey'], ['Ahmed', 'Ahmetin'], ['Melek', 'Meleğe sor']]) {
    assert.match(kur(ad).metin(t), /^\[KISI_\d+\]/, `${ad} · ${t}`);
  }
  assert.equal(kur('Melek').metin('Meleğ'), 'Meleğ');
  // Bilinen açık (takma/ağız yazılışı, SONUC'ta beyanlı): "Memet" h düşmesi maskelenmez.
  assert.equal(kur('Mehmet').metin('Memet abi'), 'Memet abi');
});

test('kısa ad (≤3 harf): kökten sonra ad eki dizisi ya da kayıtlı ad parçası varsa maskelenir, sıradan kelime maskelenmez', () => {
  const m = maskeKur();
  m.kaydet({ contact_name: 'Ali Can Umut' });
  for (const t of ['Ali', 'Alinin', 'Aliye', 'Alilerden', 'Alicim', 'Aliciğim', 'Alicik', "Ali'ciğim", "ALİ'YE", 'Cana', 'Cancığım', 'Canumut', 'Cangil', 'Canlarımızdan', 'Canınız', 'Alisine']) {
    assert.match(m.metin(t), /^\[KISI_\d+\]/, t);
  }
  for (const t of ['alıyor', 'alınabildiğinden', 'alışveriş', 'alıcı', 'alıcının', 'alıştırma', 'canavar', 'çanak']) assert.equal(m.metin(t), t, t);
  // Bitişik ikinci ad yumuşamalı yazılışta da kayıtlı parça sayılır ("AliAhmedin").
  const b = maskeKur();
  b.kaydet({ contact_name: 'Ali Ahmet' });
  assert.match(b.metin('AliAhmedin'), /^\[KISI_\d+\]\[KISI_\d+\]in$/);
  // Tek parçalı kayıt da kısa ad kuralına girer.
  const k = maskeKur();
  k.kaydet({ contact_name: 'Tan' });
  assert.match(k.metin('Tana söyleyin'), /^\[KISI_\d+\]a söyleyin$/);
  for (const t of ['tanışma', 'tanıdık', 'tanıyamıyor']) assert.equal(k.metin(t), t, t);
  // Ek dizisi geniş kurallıdır, sözlük değil: ek gibi dizilen sıradan kelime yine kökten maskelenir (bedel, SONUC'ta sayıyla).
  for (const t of ['tanışalım', 'tanıtım']) assert.equal(k.geriKoy(k.metin(t)), t, t);
  // Uzun adda ek denetimi yok: kökle başlayan her kelime maskelenir.
  const u = maskeKur();
  u.kaydet({ contact_name: 'Gülşah' });
  assert.match(u.metin('Gülşahçığımlarımızdan'), /^\[KISI_\d+\]çığımlarımızdan$/);
});

// Denetçinin p2b.mjs 20 çifti: ad ve aynı kökle başlayan kelime aynı mesajda, model kelimeyi "+ler" ile yazar.
const AD_KELIME20 = [['Ali', 'alışveriş'], ['Ali', 'alıcı'], ['Can', 'canlı'], ['Tan', 'tane'], ['Ata', 'atar'], ['Efe', 'efendim'], ['Ada', 'adam'],
  ['Emin', 'eminim'], ['Ulaş', 'ulaşım'], ['Aslı', 'aslında'], ['Özge', 'özgeçmiş'], ['Hale', 'halen'], ['Sabri', 'sabrınız'],
  ['Dilek', 'dilekçe'], ['Engin', 'enginar'], ['Bahar', 'baharat'], ['Şeker', 'şekerleme'], ['Gül', 'gülümseme'], ['Naz', 'nazik'], ['Kaya', 'kayak']];
function adKelimeOlc(kur) {
  let dogru = 0;
  for (const [ad, w] of AD_KELIME20) {
    const m = kur(); m.kaydet({ contact_name: `${ad} Örnekoğlu` });
    const g = m.metin(`Merhaba, ben ${ad}. ${w} hakkında soracaktım.`);
    const yAd = g.match(/ben (\[KISI_\d+\])\./)[1];
    const yW = g.match(/\. (\[KISI_\d+\]\p{L}*)/u)?.[1] ?? w;   // kısa ad ek denetiminde kelime maskesiz kalabilir
    const k = m.kapi(`Merhaba ${yAd} Bey, ${yW}ler hakkında bilgi.`);
    if (k.bozuk === 0 && k.metin === `Merhaba ${ad} Bey, ${w}ler hakkında bilgi.`) dogru++;
  }
  return dogru;
}
// Denetçinin p4b.mjs 3 cümlesi: kayıtsız e-posta adresinde ad kökü; model adresi aynen geri yazar.
const KAYITSIZ_EPOSTA = [['Gülşah Çiftçioğlu', 'Ben Gülşah Hanım. Yeni adresim: gulsah.ciftcioglu@hotmail.test', 'gulsah.ciftcioglu@hotmail.test'],
  ['Ali Can', 'Ben Ali. Yeni adresim: ali.can1990@hotmail.test', 'ali.can1990@hotmail.test'],
  ['Ayşe Kaya', 'Ayşe ben. Yeni adresim: ayse_kaya@hotmail.test', 'ayse_kaya@hotmail.test']];
function epostaOlc(kur) {
  return KAYITSIZ_EPOSTA.filter(([kayit, mesaj, deger]) => {
    const m = kur(); m.kaydet({ contact_name: kayit, email: 'kayitli@sahte.test' });
    const g = m.metin(mesaj);
    return m.kapi(`{"to":"${g.slice(g.indexOf('adresim: ') + 9)}"}`).metin === `{"to":"${deger}"}`;
  }).length;
}

test('bir yer tutucu = bir yazılış: ad + aynı kökle kelime, model farklı ek yazınca 20/20 doğru · kayıtsız e-posta 3/3 birebir · 0163f7c5 0/20 · 0/3', async () => {
  assert.equal(adKelimeOlc(maskeKur), 20);
  assert.equal(epostaOlc(maskeKur), 3);
  // E-posta bütün olarak maskelenir: içindeki ad parçası adresi bölmez.
  const m = maskeKur(); m.kaydet({ contact_name: 'Gülşah Çiftçioğlu' });
  assert.equal(m.metin('adres gulsah.ciftcioglu@hotmail.test'), 'adres [EPOSTA_1]');
  if (ESKI4) {
    const { maskeKur: eskiKur } = await import(ESKI4.maskeUrl);
    assert.equal(adKelimeOlc(eskiKur), 0, '0163f7c5 ad + kelime');
    assert.equal(epostaOlc(eskiKur), 0, '0163f7c5 kayıtsız e-posta');
    console.log('ℹ yer tutucu = yazılış: yeni 20/20 · 3/3 ↔ 0163f7c5 0/20 · 0/3');
  }
});

test('telefon: 10 rakamlı numara (alan kodu sıfırsız) maskelenir, 9 rakam maskelenmez', () => {
  const m = maskeKur();
  assert.match(m.metin('numaram 555 000 11 22'), /^numaram \[TEL_\d+\]$/);
  assert.equal(m.metin('kod 555 000 112'), 'kod 555 000 112');
});

// Gerçek prompt metni (denetçinin p3.mjs çıkarımı): index.ts'in ≥5 kelimeli Türkçe harfli dizgeleri, 50 yaygın ad.
const KORPUS_ADLAR = ['Ali', 'Can', 'Ece', 'Ada', 'Efe', 'Ata', 'Tan', 'Gül', 'Nur', 'Naz', 'Eda', 'Ela', 'Ege', 'Cem', 'Oya', 'Emin', 'Ulaş', 'Aslı',
  'Özge', 'Hale', 'Sena', 'Dilek', 'Bahar', 'Umut', 'Deniz', 'Kaya', 'Onur', 'Barış', 'Mutlu', 'Sevgi', 'Hayat', 'Ayşe', 'Fatma', 'Mehmet', 'Mustafa',
  'Ahmet', 'Emre', 'Elif', 'Zeynep', 'Murat', 'Hüseyin', 'Gülşah', 'Yusuf', 'Selin', 'Kerem', 'Burak', 'Merve', 'Esra', 'Özlem', 'Hakan'];
function korpusOlc(kur, kaynak) {
  const korpus = [...kaynak.matchAll(/(["`])((?:\\.|(?!\1)[^\\])*?)\1/gs)].map((x) => x[2])
    .filter((t) => (t.match(/\p{L}+/gu) ?? []).length >= 5 && /[çğıöşüÇĞİÖŞÜ]/.test(t)).join('\n');
  let kesim = 0, birebir = 0, ali = 0;
  for (const a of KORPUS_ADLAR) {
    const m = kur(); m.kaydet({ contact_name: `${a} Örnekoğlu` });
    const g = m.metin(korpus);
    const p = (g.match(/\[KISI_\d+\]\p{L}+/gu) ?? []).length;
    kesim += p; if (a === 'Ali') ali = p;
    if (m.geriKoy(g) === korpus) birebir++;
  }
  return { kesim, birebir, ali };
}

test('kalite bedeli (gerçek prompt metni): 50 adda kelime bölme 0163f7c5\'in yarısından az · Ali 0 · korpus geri koyma 50/50', async () => {
  const yeni = korpusOlc(maskeKur, YENI);
  assert.equal(yeni.birebir, 50);
  assert.equal(yeni.ali, 0);
  if (ESKI4) {
    const eski = korpusOlc((await import(ESKI4.maskeUrl)).maskeKur, YENI);
    assert.ok(yeni.kesim * 2 < eski.kesim, `yeni ${yeni.kesim} · 0163f7c5 ${eski.kesim}`);
    assert.ok(eski.birebir < 50 && eski.ali > 0);
    console.log(`ℹ prompt metni kelime bölme: yeni ${yeni.kesim} (Ali ${yeni.ali}) · geri koyma ${yeni.birebir}/50 ↔ 0163f7c5 ${eski.kesim} (Ali ${eski.ali}) · ${eski.birebir}/50`);
  }
});
