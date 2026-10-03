// KVKK · Gemini ücretsiz kotaya giden gövdede kişisel veri 0 (4 Eki 2026).
//
// Google'ın ücretsiz koşulu: "Do not submit sensitive, confidential, or personal information to the
// Unpaid Services." Bu dosya üç şeyi sınar:
//   1. maske.js birim davranışı: desenler, karşı örnekler, iki kişi, akış, geri koyma.
//   2. 13 yol: index.ts'in KENDİ gönderim işlevleri (geminiGenerate · geminiChatStream) ve her yolun KENDİ
//      prompt ifadesi kaynaktan çıkarılır, sahte veriyle (gerçek değer yok) koşulur, sahte fetch gövdeyi
//      yakalar → kişisel değer sayısı 0. Kırmızı: aynı ölçüm maskesiz main'de (e4ec8c80) her yolda ≥1.
//   3. draft_reply · send_batch modele lead satırının tamamını değil, yalnız taslak alanlarını verir.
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

/** index.ts kaynağından gönderim işlevlerini çıkarıp yüklenebilir modül kurar. */
let modulSayac = 0;
async function gonderimYukle(kaynak) {
  const parca = ['async function geminiGenerate(', 'async function* geminiChatStream(', 'function anthropicHistoryToGemini(']
    .map((imza) => stripTypeScriptTypes(islevKaynagi(kaynak, imza)));
  const dosya = path.join(GECICI, `gonderim-${++modulSayac}.mjs`);
  writeFileSync(dosya, [
    `import { maskeKur } from ${JSON.stringify(MASKE_URL)};`,
    `const GEMINI_API_KEY = "sahte-anahtar"; const GEMINI_MODEL_FAST = "sahte-hizli"; const GEMINI_MODEL_PRO = "sahte-pro";`,
    ...parca,
    'export { geminiGenerate, geminiChatStream, anthropicHistoryToGemini };',
  ].join('\n'));
  return import(pathToFileURL(dosya).href);
}

// ── sahte fetch: gövdeyi yakalar, gövdedeki yer tutucuları cevapta geri yollar ───────────
const YER_TUTUCU = new RegExp(`\\[(?:${MASKE_TURLERI.join('|')})_\\d+\\]`, 'g');
let yakalanan = [];
let akisParcalari = null;
globalThis.fetch = async (url, init) => {
  const govde = JSON.parse(init.body);
  yakalanan.push({ url: String(url), govde });
  const yerler = [...new Set(JSON.stringify(govde).match(YER_TUTUCU) ?? [])];
  if (String(url).includes(':streamGenerateContent')) {
    const parcalar = akisParcalari ?? [{ text: `Yanıt: ${yerler.join(' ')}` }];
    const sse = parcalar.map((p) => `data: ${JSON.stringify({ candidates: [{ content: { parts: [p] } }] })}\n\n`).join('')
      + `data: ${JSON.stringify({ candidates: [{ content: { parts: [] }, finishReason: 'STOP' }] })}\n\n`;
    return new Response(sse, { status: 200 });
  }
  return new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: `Taslak: ${yerler.join(' ')}` }] } }] }), { status: 200 });
};

// ── sahte veri (gerçek değer yok) ────────────────────────────────────────────
const LEAD = {
  id: 'a1b2c3d4-e5f6-4a7b-8c9d-0e1f2a3b4c5d', business_name: 'Sahte Fırın Ltd', contact_name: 'Deneme Kişioğlu',
  phone: '+90 555 000 11 22', whatsapp: '905550001122', ig_handle: '@sahte.firin', instagram: 'sahte.firin',
  instagram_id: '17841400000000000', email: 'deneme.kisi@sahte-firin.test', website: 'https://sahte-firin.test/',
  district: 'Kadıköy', segment: 'premium', score: 72, status: 'reached', score_reasoning: 'Puanı yüksek, sitesi var.',
  notes: 'Eşi ile görüşecek\nCuma tekrar ara', sold_amount_tl: 12500, unsub_token: 'sahteJetonABCDEF0123456789abcdefSAHTE',
  decision_role: 'sahip', place_id: 'sahte-place-1',
  raw: {
    rating: 4.6, userRatingCount: 87, types: ['bakery', 'store'], displayName: { text: 'Sahte Fırın Ltd' },
    nationalPhoneNumber: '0555 000 11 22', internationalPhoneNumber: '+90 555 000 11 22', websiteUri: 'https://sahte-firin.test/',
    googleMapsUri: 'https://maps.google.test/?cid=1', formattedAddress: 'Sahte Sk. No:1, Kadıköy',
  },
};
// getOwnerAndLead'in 13 sütunu (draft · score · reply)
const LEAD13 = Object.fromEntries(['id', 'business_name', 'contact_name', 'phone', 'whatsapp', 'ig_handle', 'email', 'website',
  'district', 'segment', 'raw', 'score', 'status'].map((k) => [k, LEAD[k]]));
const LEAD_MESAJI = 'Merhaba, ben Deneme Kişioğlu. Fiyatı deneme.kisi@sahte-firin.test adresine atar mısınız? Tel: 0555 000 11 22';
const ORTAK_ILETISIM = 'Telefonum 0555 000 77 88, e-postam ortak@sahte-ortak.test';
const SISTEM = `SİSTEM: kısa yaz.\n\nİşletme: Sahte Ortak Fırıncılık · ürün: ekmek · iletişim ${ORTAK_ILETISIM}`;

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
    ad: say(/Deneme|Kişioğlu/g),
    telefon,
    eposta: say(/[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}/g),
    ig: say(/sahte\.firin/g),
    site: say(/sahte-firin\.test|sahte-ortak\.test/g),
    not: say(/Eşi ile görüşecek|Cuma tekrar ara/g),
    tutar: say(/(?<![\d.,])12500(?!\d)/g),
    jeton: say(/sahteJeton/g),
  };
  return { toplam: Object.values(ayrinti).reduce((a, b) => a + b, 0), ayrinti };
}

// ── 13 yol ───────────────────────────────────────────────────────────────────
// isaret: çağrıdan önce gelen, kaynakta tek geçen metin · kapsam: prompt ifadesinin okuduğu adlar (sahte)
// onceki: user ifadesinin dayandığı yerel sabitler (sırayla değerlendirilir)
const YOLLAR = [
  { no: 1, ad: 'recla_draft_reply', isaret: 'case "recla_draft_reply"', kapsam: () => ({ lead: { ...LEAD }, lastIn: { content: LEAD_MESAJI } }) },
  { no: 2, ad: 'recla_send_batch', isaret: 'case "recla_send_batch"', onceki: ['temelPrompt'],
    kapsam: () => ({ lead: { ...LEAD }, auditBlock: 'SİTE DENETİMİ: tek bulgu', ctx: { owner: { tone: 'samimi' } }, channelLabel: 'email', duzeltmeTalimati: '' }) },
  { no: 4, ad: 'handleOnboard', isaret: 'İş tanımım: ${business}',
    kapsam: () => ({ historyMessages: [{ role: 'user', content: ORTAK_ILETISIM }], business: `Ekmek fırını. ${ORTAK_ILETISIM}` }) },
  { no: 5, ad: 'WhatsApp komut (sahip)', isaret: 'const histText = history.map', onceki: ['histText'],
    kapsam: () => ({ history: [{ role: 'user', content: ORTAK_ILETISIM }], text: 'Raporu ortak@sahte-ortak.test adresine at' }) },
  { no: 6, ad: 'lead cevabı (handleInbound)', isaret: 'Müşteri cevabı (az önce): "${String(text)',
    kapsam: () => ({ leadRow: pick(LEAD, 'id business_name segment district contact_name email phone whatsapp'),
      ownerRow: { business_name: 'Sahte Ortak', product_name: 'ekmek' }, lastOutSnip: 'Merhaba Sahte Fırın Ltd', text: LEAD_MESAJI }) },
  { no: 7, ad: 'owner/followup-now', isaret: '"followup-now"',
    kapsam: () => ({ l: pick(LEAD, 'id business_name segment district email phone'), o: { business_name: 'Sahte Ortak', product_name: 'ekmek', tone: 'samimi' } }) },
  { no: 8, ad: 'scheduled/followup-scan', isaret: '"followup-scan"',
    kapsam: () => ({ l: pick(LEAD, 'id business_name segment district email phone'), o: { business_name: 'Sahte Ortak', product_name: 'ekmek', tone: 'samimi' } }) },
  { no: 9, ad: 'scheduled/gmail-poll', isaret: 'content.slice(0, 600)',
    kapsam: () => ({ leadRow: pick(LEAD, 'business_name segment district contact_name email phone whatsapp'),
      ownerRow: { business_name: 'Sahte Ortak', product_name: 'ekmek' }, lastOutSnip: '', content: LEAD_MESAJI }) },
  { no: 10, ad: 'lead-tip', isaret: 'const leadCtx =', kapsam: () => ({ lead: { ...LEAD } }) },
  { no: 11, ad: 'draft', isaret: 'if (path === "draft")', kapsam: () => ({ lead: { ...LEAD13 }, auditBlock: 'SİTE DENETİMİ: tek bulgu', useTone: 'samimi' }) },
  { no: 12, ad: 'score', isaret: 'if (path === "score")', kapsam: () => ({ lead: { ...LEAD13 } }) },
  { no: 13, ad: 'reply', isaret: 'if (path === "reply")',
    kapsam: () => ({ lead: { ...LEAD13 }, transcript: `Sen: Merhaba\nLead: ${LEAD_MESAJI}`, incoming_text: LEAD_MESAJI }) },
];
function pick(o, alanlar) {
  return Object.fromEntries(alanlar.split(' ').map((k) => [k, o[k]]));
}
const SOHBET_GECMISI = () => [
  { role: 'user', content: 'Kadıköy fırınlarından birinin ayrıntısını getir' },
  { role: 'assistant', content: [{ type: 'tool_use', id: 't1', name: 'recla_get_lead_detail', input: { lead_id: LEAD.id } }] },
  { role: 'user', content: [{ type: 'tool_result', tool_use_id: 't1', _tool_name: 'recla_get_lead_detail',
    content: JSON.stringify({ lead: LEAD, recent_messages: [{ direction: 'in', content: LEAD_MESAJI }] }) }] },
  { role: 'assistant', content: 'Deneme Kişioğlu fiyat istemiş, e-postası deneme.kisi@sahte-firin.test.' },
  { role: 'user', content: "Deneme Kişioğlu'na kısa bir cevap taslağı yaz" },
];

/** Bir kaynakta 13 yolu koşar: her yol için gövdedeki kişisel sayı + modelden dönen metin. */
async function yollariOlc(kaynak) {
  const g = await gonderimYukle(kaynak);
  const sonuc = [];
  for (const y of YOLLAR) {
    const c = cagriBul(kaynak, y.isaret);
    const kapsam = { ...y.kapsam(), leadYanitAlanlari, leadTaslakAlanlari, JSON, String, Math };
    for (const ad of y.onceki ?? []) kapsam[ad] = degerlendir(constBul(kaynak, ad, c.yer), kapsam);
    const user = /^[A-Za-z_]\w*$/.test(c.user) ? degerlendir(constBul(kaynak, c.user, c.yer), kapsam) : degerlendir(c.user, kapsam);
    const kisisel = c.kisisel ? degerlendir(c.kisisel, kapsam) : undefined;
    yakalanan = [];
    // callClaude yolu: callClaude Gemini'yi system + ownerBlock ve aynı kisisel ile çağırır.
    const cevap = await g.geminiGenerate({ system: SISTEM, user, kisisel });
    assert.equal(yakalanan.length, 1, `${y.no}: tek gönderim`);
    sonuc.push({ no: y.no, ad: y.ad, cagri: c.tur, user, sayi: kisiselSay(yakalanan[0].govde), cevap: cevap?.text ?? '' });
  }
  // 3 · sohbet: geçmiş + araç sonucu (lead ayrıntısı) geminiChatStream ile
  yakalanan = [];
  const contents = g.anthropicHistoryToGemini(SOHBET_GECMISI());
  let metin = '';
  for await (const e of g.geminiChatStream({ model: 'sahte-pro', systemInstruction: SISTEM, contents, tools: [] })) {
    if (e.type === 'text') metin += e.delta;
  }
  sonuc.push({ no: 3, ad: 'sohbet (handleChat · geminiChatStream)', cagri: 'geminiChatStream', sayi: kisiselSay(yakalanan[0].govde), cevap: metin });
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
  m.kaydet({ contact_name: 'Deneme Kişioğlu', phone: '0555 000 11 22' });
  m.kaydet({ contact_name: 'Örnek Yalancıoğlu', phone: '0555 000 33 44' });
  const g = m.metin('Deneme Kişioğlu (0555 000 11 22) ve Örnek Yalancıoğlu (0555 000 33 44); yine Deneme Kişioğlu.');
  const ad = g.match(/\[KISI_\d+\]/g);
  assert.equal(ad.length, 3);
  assert.equal(ad[0], ad[2]);
  assert.notEqual(ad[0], ad[1]);
  assert.equal(new Set(g.match(/\[TEL_\d+\]/g)).size, 2);
  assert.equal(m.geriKoy(`${ad[1]} ile ${ad[0]} görüştü`), 'Örnek Yalancıoğlu ile Deneme Kişioğlu görüştü');
});

test('maske: ad sınırı Türkçe harf duyarlı (CLAUDE.md §1): "Can" "Canan"ı yutmaz, "Deneme\'ye" maskelenir', () => {
  const m = maskeKur();
  m.kaydet({ contact_name: 'Can Örnekoğlu' });
  assert.equal(m.metin('Canan Hanım geldi'), 'Canan Hanım geldi');
  assert.match(m.metin("Can'a ve Örnekoğlu'na yaz"), /^\[KISI_\d+\]'a ve \[KISI_\d+\]'na yaz$/);
  const n = maskeKur();
  n.kaydet({ contact_name: 'Deneme Kişioğlu' });
  assert.match(n.metin("Deneme'ye sor"), /^\[KISI_\d+\]'ye sor$/);
});

test('maske: geri koyma — köşeli parantezsiz ve küçük harfli yer tutucu döner, bilinmeyen olduğu gibi kalır', () => {
  const m = maskeKur();
  m.kaydet({ contact_name: 'Deneme Kişioğlu' });
  const y = m.metin('Deneme Kişioğlu');
  const no = y.match(/\d+/)[0];
  assert.equal(m.geriKoy(`Merhaba ${y}, KISI_${no} ve [kisi_${no}] · [KISI_99]`), 'Merhaba Deneme Kişioğlu, Deneme Kişioğlu ve Deneme Kişioğlu · [KISI_99]');
});

test('maske: akışta bölünen yer tutucu birleşip geri konur (sohbet parça parça gelir)', () => {
  const m = maskeKur();
  m.kaydet({ contact_name: 'Deneme Kişioğlu', phone: '0555 000 11 22' });
  m.metin('Deneme Kişioğlu 0555 000 11 22');
  const a = m.akis();
  let o = '';
  for (const p of ['Merhaba [KI', 'SI_', '1] Bey, numara [TEL', '_1', '] ve KIS', 'I_1', ' tamam']) o += a.ekle(p);
  o += a.bitir();
  assert.equal(o, 'Merhaba Deneme Kişioğlu Bey, numara 0555 000 11 22 ve Deneme Kişioğlu tamam');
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
    assert.match(k, /maske\.(geriKoy|derinGeriKoy)\(|akis\.ekle\(/);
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
    assert.match(sonuc.find((r) => r.no === no).cevap, /Deneme Kişioğlu|Deneme|Kişioğlu/, `${no}: ad geri gelmedi`);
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
    for await (const e of g.geminiChatStream({ model: 'sahte-pro', systemInstruction: SISTEM, contents, tools: [] })) olaylar.push(e);
  } finally { akisParcalari = null; }
  const metin = olaylar.filter((e) => e.type === 'text').map((e) => e.delta).join('');
  assert.equal(metin, 'Taslak: Merhaba Deneme Kişioğlu, ');
  assert.deepEqual(olaylar.find((e) => e.type === 'function_call').args, { ad: 'Deneme Kişioğlu', not: 'x' });
  assert.equal(olaylar.at(-1).type, 'done');
});
