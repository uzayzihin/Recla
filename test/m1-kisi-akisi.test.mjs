// =============================================================================
// m1 kişi bulma akışları — ders (04) Finding Persons + DKS §CC KVKK süzgeci. AĞSIZ, kredisiz.
//   node --test test/m1-kisi-akisi.test.mjs
//
// m1-get-persons-v1.json ("3. GET PERSONS V1") · m1-get-persons-hunter.json ("GET PERSONS - HUNTER").
// Sınanan: (1) düğüm sırası ve adları ders tuvaliyle · (2) her düğüm notundaki ders alıntısı ham dosyanın o satırında
// (ham ders klasörü bu makinede varsa) · (3) izinli ağ (§CG3) · (4) dış isteğe kişisel veri 0 (§CG1-CG2) · (5) §CC5 süzgeci
// kırmızı/yeşil, uyum.js ile aynı listeler · (6) pinlenmiş yanıtlarla (Hunter belgesinin biçimi · ders (05)-(06) ajan çıktısı
// biçimi) düğüm düğüm koşu: Sheets satırında ad/sosyal/kişisel e-posta 0 · (7) kisi.py önek bağlama onarımı (P3-01b).
// Örnek değerler türetilmiştir (firma-ornek.com.tr, "Örnek"); gerçek kişi/adres yok (hafıza gizli-deger-turev-maskesi).
// M1_WF_DIR ile başka klasördeki (mutant) akış sınanabilir.
// =============================================================================
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { WF_DIR, kodKos, ifadeCoz } from './n8n-taklit.mjs';
import { kvkkFiltresi, KURUMSAL_KUTULAR, KISISEL_POSTA_ALANLARI } from '../supabase/functions/claude-proxy/uyum.js';

const DIR = process.env.M1_WF_DIR || WF_DIR;
const oku = (f) => JSON.parse(fs.readFileSync(path.join(DIR, f), 'utf8'));
const V1 = oku('m1-get-persons-v1.json');
const HU = oku('m1-get-persons-hunter.json');
const by = (d) => Object.fromEntries(d.nodes.map((n) => [n.name, n]));
const V = by(V1), H = by(HU);
const KVKK = 'KVKK süzgeci (§CC5)';
const DERS_KOK = '/Users/thereader/Documents/$/Masters/ai-automation/Live-Captions&Screens/AI Automation/(02) 1. Building Your First AI System/(01) The Lean Mean Lead Finder Machine/(04) Lean Mean Lead Finder Machine: Finding Persons';

// main bağlantısı üzerinden ardıl listesi
const ardil = (d, ad, cikis) => {
  const dallar = d.connections[ad]?.main || [];
  return (cikis === undefined ? dallar.flat() : (dallar[cikis] || [])).map((c) => c.node);
};
const oncul = (d, ad) => Object.entries(d.connections).filter(([, v]) => (v.main || []).flat().some((c) => c.node === ad)).map(([k]) => k);

// ------------------------------------------------------------------ (1) ders tuvali
test('Hunter akışı: ders (18)-(21) düğüm sırası ve adları', () => {
  assert.equal(HU.name, 'GET PERSONS - HUNTER');
  assert.equal(HU.active, false);
  const zincir = ["When clicking 'Execute workflow'", 'Edit Fields', 'Get row(s) in sheet', 'Limit', 'Loop Over Items'];
  for (let i = 0; i < zincir.length - 1; i++) assert.ok(ardil(HU, zincir[i]).includes(zincir[i + 1]), `${zincir[i]} → ${zincir[i + 1]}`);
  assert.deepEqual(ardil(HU, 'Loop Over Items', 1), ['Hunter']);
  assert.deepEqual(ardil(HU, 'Hunter'), ['If']);
  assert.deepEqual(ardil(HU, 'If', 0), ['Split Out']);                     // pxc0C958: if before split out
  assert.deepEqual(ardil(HU, 'If', 1), ['Wait1']);
  assert.deepEqual(ardil(HU, 'Wait1'), ['Update row in sheet1']);          // not found yolu, 2 sn bekleme önce
  assert.deepEqual(ardil(HU, 'Split Out'), [KVKK]);
  assert.deepEqual(ardil(HU, 'If1', 0), ['Append row in sheet']);
  assert.deepEqual(ardil(HU, 'Append row in sheet'), ['Aggregate']);
  assert.deepEqual(ardil(HU, 'Aggregate'), ['Wait']);
  assert.deepEqual(ardil(HU, 'Wait'), ['Update row in sheet']);
  assert.deepEqual(ardil(HU, 'Update row in sheet'), ['Loop Over Items']);
  assert.deepEqual(ardil(HU, 'Loop Over Items', 0), ['Aggregate1']);
  const p = H.Hunter.parameters;
  assert.deepEqual([p.operation, p.onlyEmails, p.limit, p.filters.department], ['domainSearch', false, 5, ['executive', 'management']]);
  assert.equal(H['Loop Over Items'].parameters.batchSize, 1);
  assert.equal(H.Wait.parameters.amount, 2);
  assert.equal(H['Update row in sheet1'].parameters.columns.value['Hunter Search'], 'not found');
  assert.equal(H['Update row in sheet'].parameters.columns.value['Hunter Search'], 'true');
  assert.deepEqual(H['Get row(s) in sheet'].parameters.filtersUI.values.map((v) => [v.lookupColumn, v.lookupValue]),
    [['Hunter Search', ''], ['site_yok', '']]);                                // §CK1: sitesiz işletmeye Hunter sorulmaz
  assert.equal(H['Get row(s) in sheet'].parameters.combineFilters, 'AND');
});

test('V1 akışı: ders (04)-(15) düğüm sırası ve adları', () => {
  assert.equal(V1.name, '3. GET PERSONS V1');
  assert.equal(V1.active, false);
  const zincir = ["When clicking 'Execute workflow'", 'Edit Fields', 'Get row(s) in sheet', 'Limit', 'If', 'Loop Over Items'];
  for (let i = 0; i < zincir.length - 1; i++) assert.ok(ardil(V1, zincir[i]).includes(zincir[i + 1]), `${zincir[i]} → ${zincir[i + 1]}`);
  assert.deepEqual(ardil(V1, 'Loop Over Items', 1), ['AI Agent']);
  assert.deepEqual(ardil(V1, 'AI Agent'), ['Switch']);
  assert.deepEqual(ardil(V1, 'Switch', 0), ['Code in JavaScript']);
  assert.deepEqual(ardil(V1, 'Switch', 1), ['AI Agent2']);
  assert.deepEqual(ardil(V1, 'Switch2', 0), ['Code in JavaScript']);
  assert.deepEqual(ardil(V1, 'Code in JavaScript'), [KVKK]);
  assert.deepEqual(ardil(V1, 'If1', 0), ['Append row in sheet']);
  assert.deepEqual(ardil(V1, 'Wait'), ['Loop Over Items']);
  // alt düğümler: Gemini sohbet modeli + Brave Search aracı iki ajana da bağlı (ryjrcXJl :51-53 tek araç düğümü)
  assert.deepEqual(V1.connections['Brave Search'].ai_tool.flat().map((c) => c.node).sort(), ['AI Agent', 'AI Agent2']);
  assert.deepEqual(V1.connections.SerpAPI.ai_tool.flat().map((c) => c.node).sort(), ['AI Agent', 'AI Agent2']);   // BRhkHwj5 (13)
  assert.equal(V['Get row(s) in sheet'].onError, 'continueErrorOutput');                                          // xywUHx7S (10)
  assert.deepEqual(ardil(V1, 'Get row(s) in sheet', 1), ['Send a message4']);
  assert.equal(V1.connections['Google Gemini Chat Model'].ai_languageModel[0][0].node, 'AI Agent');
  assert.equal(V['Google Gemini Chat Model'].parameters.options.temperature, 0.3);
  assert.equal(V.Wait.parameters.amount, 17);
  assert.equal(V['Loop Over Items'].parameters.batchSize, 1);
  assert.equal(V['Get row(s) in sheet'].parameters.filtersUI.values[0].lookupColumn, 'Person Searched?');
  const ef = Object.fromEntries(V['Edit Fields'].parameters.assignments.assignments.map((a) => [a.name, a.value]));
  assert.equal(ef.max_items, 40);
  assert.equal(ef.web_search_count, 5);
});

test('canlıya hazır DEĞİL: credential yok, akış etkin değil, Gmail düğümleri kapalı ve alıcısız', () => {
  for (const d of [V1, HU]) {
    assert.equal(d.active, false);
    for (const n of d.nodes) assert.ok(!n.credentials, `${d.name} · ${n.name}: credential bağlı`);
    for (const n of d.nodes.filter((n) => n.type === 'n8n-nodes-base.gmail')) {
      assert.equal(n.disabled, true, `${n.name} açık`);
      assert.equal(n.parameters.sendTo, '', `${n.name} alıcı dolu`);
    }
    assert.ok(d.nodes.some((n) => n.type === 'n8n-nodes-base.stickyNote' && /Debugging & Testing · kuru test ✓ · canlı koşu 0/.test(n.parameters.content)));
  }
});

// ------------------------------------------------------------------ (2) Kaynak İzi
const NOT_DESEN = /^Ders (\w{8}) \((\d\d)\) [^·]+ · 02-ALTYAZI-ASR-SES\.txt:(\d+) «([^»]+)»/;
test('her düğümün notunda ders kimliği + ham satır; alıntı o satırda birebir (ham klasör varsa)', (t) => {
  const ham = fs.existsSync(DERS_KOK);
  if (!ham) t.diagnostic('ham ders klasörü yok: yalnız biçim sınandı');
  const klasor = ham ? Object.fromEntries(fs.readdirSync(DERS_KOK).map((k) => [k.slice(1, 3), k])) : {};
  let sayi = 0;
  for (const d of [V1, HU]) {
    for (const n of d.nodes.filter((n) => n.type !== 'n8n-nodes-base.stickyNote')) {
      assert.ok(n.notes, `${d.name} · ${n.name}: not yok`);
      if (/^DERS DIŞI|TÜRETİLDİ\]$/.test(n.notes) && !NOT_DESEN.test(n.notes)) continue;
      const m = n.notes.match(NOT_DESEN);
      assert.ok(m, `${d.name} · ${n.name}: not biçimi «${n.notes.slice(0, 60)}»`);
      if (!ham) continue;
      const dosya = path.join(DERS_KOK, klasor[m[2]], '02-ALTYAZI-ASR-SES.txt');
      const satir = fs.readFileSync(dosya, 'utf8').split('\n')[Number(m[3]) - 1] || '';
      assert.ok(satir.includes(m[4]), `${n.name}: «${m[4]}» ${klasor[m[2]]}:${m[3]} satırında yok`);
      const adim = JSON.parse(fs.readFileSync(path.join(DERS_KOK, klasor[m[2]], '00-ADIMLAR.json'), 'utf8'))._ders;
      assert.equal(adim, m[1], `${n.name}: ders kimliği ${m[1]} ≠ klasör ${adim}`);
      sayi++;
    }
  }
  if (ham) assert.ok(sayi >= 35, `doğrulanan alıntı ${sayi}`);
});

// ------------------------------------------------------------------ (3) izinli ağ · (4) kişisel veri 0
const IZINLI_TIP = new Set([
  'n8n-nodes-base.manualTrigger', 'n8n-nodes-base.scheduleTrigger', 'n8n-nodes-base.set', 'n8n-nodes-base.googleSheets',
  'n8n-nodes-base.limit', 'n8n-nodes-base.if', 'n8n-nodes-base.splitInBatches', 'n8n-nodes-base.switch',
  'n8n-nodes-base.code', 'n8n-nodes-base.aggregate', 'n8n-nodes-base.wait', 'n8n-nodes-base.stopAndError',
  'n8n-nodes-base.splitOut', 'n8n-nodes-base.hunter', 'n8n-nodes-base.stickyNote',
  '@n8n/n8n-nodes-langchain.agent', '@n8n/n8n-nodes-langchain.lmChatGoogleGemini', '@brave/n8n-nodes-brave-search.braveSearchTool',
  '@n8n/n8n-nodes-langchain.toolSerpApi',   // §CJ2: SerpAPI ücretsiz katman
]);
test('§CG3/§CJ2: düğüm tipleri izinli ağ listesinde (Sheets/Brave/SerpAPI/Gemini/Hunter); Gmail kapalı ve alıcısız', () => {
  for (const d of [V1, HU]) {
    for (const n of d.nodes) {
      if (n.type === 'n8n-nodes-base.gmail') { assert.equal(n.disabled, true); continue; }
      assert.ok(IZINLI_TIP.has(n.type), `${d.name} · ${n.name}: izinsiz tip ${n.type}`);
    }
    const parametreler = JSON.stringify(d.nodes.filter((n) => n.type !== 'n8n-nodes-base.code' && n.type !== 'n8n-nodes-base.stickyNote').map((n) => n.parameters));
    assert.ok(!/https?:\/\//.test(parametreler), `${d.name}: parametrede sabit URL`);
  }
});

const EPOSTA = /[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+\.[A-Za-z]{2,}/;
test('§CG1: dış isteğe giden parametrelerde e-posta / kişi alanı 0 (Brave sorgusu · ajan istemi · Hunter alanı)', () => {
  const dis = [V['Brave Search'], V['AI Agent'], V['AI Agent2'], H.Hunter];
  for (const n of dis) {
    const p = JSON.stringify(n.parameters.query ?? n.parameters.text ?? n.parameters.domain);
    assert.ok(!EPOSTA.test(p), `${n.name}: e-posta deseni`);
    assert.ok(!/first_name|last_name|Person Name|person_email|\.name_source/i.test(p), `${n.name}: kişi alanı dışarı gidiyor`);
  }
  const sorgu = V['Brave Search'].parameters.query;
  assert.match(sorgu, /^="\{\{ .+\$\('Loop Over Items'\)\.item\.json\.displayName\) \}\}" owner CEO director$/);
  // sorgu ifadesi koşulur: nesne ve JSON metni displayName → yalnız işletme adı (e2KAqtTt :15 tırnak içinde şirket adı + rol)
  const coz = (dn) => ifadeCoz('={{' + sorgu.slice(4, sorgu.indexOf('}}"')) + '}}', { $: (ad) => ({ item: { json: { displayName: dn } } }) }, 'Brave');
  assert.equal(coz({ text: 'Firma Örnek', languageCode: 'tr' }), 'Firma Örnek');
  assert.equal(coz('{"text":"Firma Örnek","languageCode":"tr"}'), 'Firma Örnek');
  assert.equal(coz('Firma Örnek'), 'Firma Örnek');
  assert.equal(H.Hunter.parameters.domain, '={{ $json.websiteUri }}');
  // ajana ad İSTENMEZ: sistem mesajı ad için hep NA der (§CC2)
  assert.match(V['AI Agent'].parameters.options.systemMessage, /name: always NA/);
});

// ------------------------------------------------------------------ (5) §CC5 süzgeci
const cekirdek = (js) => js.slice(js.indexOf('// ---- §CC5'), js.indexOf('// ---- çekirdek sonu ----'));
const dizi = (metin, ad) => {
  const m = metin.match(new RegExp(`const ${ad} = \\[([\\s\\S]*?)\\];`));
  assert.ok(m, `${ad} yok`);
  return [...m[1].matchAll(/"([^"]+)"/g)].map((x) => x[1]);
};
test('§CC5 çekirdeği iki akışta birebir; listeler uyum.js ile aynı', () => {
  const a = cekirdek(V[KVKK].parameters.jsCode), b = cekirdek(H[KVKK].parameters.jsCode);
  assert.ok(a.length > 1000);
  assert.equal(a, b);
  assert.deepEqual(dizi(a, 'KURUMSAL_KUTULAR'), KURUMSAL_KUTULAR);
  assert.deepEqual(dizi(a, 'KISISEL_POSTA_ALANLARI'), KISISEL_POSTA_ALANLARI);
});

const cc5Kos = async (email, adlar = []) => (await kodKos(cekirdek(H[KVKK].parameters.jsCode) + '\nreturn cc5(email, adlar);', { email, adlar, URL }));
test('§CC5 kırmızı/yeşil örnekler (DKS CC5 türetilmiş örnekleri)', async () => {
  // önce KALDI: yalnız kvkkFiltresi (enrich-lead / uyum.js) ücretsiz posta alan adını yakalamıyor
  assert.equal(kvkkFiltresi('info@gmail.com').kabul, true, 'kırmızı örnek geçersiz: eski kural info@gmail.com\'u zaten eliyor');
  assert.equal((await cc5Kos('ornek.kisi@hotmail.com')).kabul, false);
  assert.equal((await cc5Kos('ad.soyad@firma.com.tr')).kabul, false);
  assert.equal((await cc5Kos('info@firma.com.tr')).kabul, true);
  assert.equal((await cc5Kos('info@gmail.com')).kabul, false);
  assert.equal((await cc5Kos('INFO@FIRMA.COM.TR')).kabul, true);                       // §2 katlama
  assert.equal((await cc5Kos('info.ornek@firma.com.tr', ['Örnek', 'Kişi'])).kabul, false); // yerel kısım ad içeriyor
  assert.equal((await cc5Kos('bilgi@firma.com.tr', ['Örnek'])).kabul, true);
  assert.equal((await cc5Kos('NA')).kabul, false);
});

// ------------------------------------------------------------------ (6) pinlenmiş koşu
// İşletme satırı: 2-b işletme sekmesi, Places API (New) adları (m1-hat kararı 14 Eki; 2-b m1-isletme-sheets-sutun.json:
// displayName · formattedAddress · nationalPhoneNumber · websiteUri · rating …) + row_number (huMFdaeg :26). Ders (04) ekranı
// (gXwejwAx/nlun6CvF) eski adları gösterir. displayName nesnedir; Sheets'e nasıl yazıldığı ölçülmedi → nesne ve JSON metni sınanır.
const ISLETME = { row_number: 2, displayName: { text: 'Firma Örnek', languageCode: 'tr' }, formattedAddress: 'Örnek Cad. 1, İstanbul',
  nationalPhoneNumber: '+90 212 000 00 00', websiteUri: 'https://www.firma-ornek.com.tr/', rating: 4.7 };
// Hunter Domain Search yanıtı: biçim Hunter API belgesinden (W1-B/hunter-belge-2026-10-14.txt, "Domain Search · Response:
// 200 OK"), değerler türetilmiş.
const HUNTER_YANIT = { domain: 'firma-ornek.com.tr', organization: 'Firma Örnek A.Ş.', emails: [
  { value: 'ornek.kisi@firma-ornek.com.tr', type: 'personal', confidence: 92, first_name: 'Örnek', last_name: 'Kişi',
    position: 'Genel Müdür', seniority: 'executive', department: 'executive', linkedin: 'https://www.linkedin.com/in/ornek-kisi',
    twitter: 'ornek_kisi', phone_number: '+90 555 000 00 00',
    sources: [{ domain: 'firma-ornek.com.tr', uri: 'https://www.firma-ornek.com.tr/hakkimizda', extracted_on: '2026-01-01', last_seen_on: '2026-09-01', still_on_page: true }],
    verification: { date: '2026-09-01', status: 'valid' } },
  { value: 'info@firma-ornek.com.tr', type: 'generic', confidence: 80, first_name: null, last_name: null, position: null,
    seniority: null, department: 'management', linkedin: null, twitter: null, phone_number: null,
    sources: [{ domain: 'baska-site.com', uri: 'https://baska-site.com/liste', extracted_on: '2026-01-01', last_seen_on: '2026-09-01', still_on_page: true },
              { domain: 'firma-ornek.com.tr', uri: 'https://firma-ornek.com.tr/iletisim', extracted_on: '2026-01-01', last_seen_on: '2026-09-01', still_on_page: true }],
    verification: { date: '2026-09-01', status: 'valid' } },
  { value: 'ornekkisi@gmail.com', type: 'personal', confidence: 40, first_name: 'Örnek', last_name: 'Kişi', position: null,
    seniority: null, department: 'executive', linkedin: null, twitter: null, phone_number: null, sources: [], verification: null },
] };
const KISISEL_IZ = /ornek\.kisi@|ornekkisi@|linkedin\.com\/in|ornek_kisi|\+90 555|Örnek Kişi|"Kişi"/;

const $ = (sozluk) => (ad) => {
  assert.ok(ad in sozluk, `beklenmeyen başvuru $('${ad}')`);
  const it = { json: sozluk[ad] };
  return { first: () => it, item: it, all: () => [it] };
};
// vm bağlamından gelen dizi başka realm'dedir (deepStrictEqual prototip karşılaştırır) → JSON klonu
const kos = async (js, girdi, sozluk) => JSON.parse(JSON.stringify(await kodKos(js, { $: $(sozluk), $input: { first: () => girdi[0], all: () => girdi }, URL })));
const sheetsSatiri = (dugum, json) => Object.fromEntries(Object.entries(dugum.parameters.columns.value).map(([k, v]) => [k, ifadeCoz(v, { $json: json }, k)]));

test('Hunter pinlenmiş koşu: If → Split Out → KVKK → Append satırı (ad/sosyal/kişisel adres 0)', async () => {
  const sol = H.If.parameters.conditions.conditions[0].leftValue;
  assert.ok(ifadeCoz(sol, { $json: HUNTER_YANIT }, 'If') > 0);
  assert.equal(ifadeCoz(sol, { $json: { emails: [] } }, 'If'), 0);           // Hunter belgesi "no results" biçimi → If false
  const bolunmus = HUNTER_YANIT.emails.map((e) => ({ json: e }));             // Split Out: emails → öğe başına bir kişi
  const cikti = await kos(H[KVKK].parameters.jsCode, bolunmus, { 'Loop Over Items': ISLETME, Hunter: HUNTER_YANIT });
  assert.ok(cikti.every((x) => x.json.kayit === true));
  const satirlar = cikti.map((x) => sheetsSatiri(H['Append row in sheet'], x.json));
  assert.equal(satirlar.length, 2, 'Genel Müdür (ünvan) + info@ (kurumsal); gmail ve ünvansız kişisel adres yazılmaz');
  const ham = JSON.stringify(satirlar);
  assert.ok(!KISISEL_IZ.test(ham), `kişisel veri sızdı: ${ham.match(KISISEL_IZ)}`);
  for (const s of satirlar) for (const k of ['first name', 'last name', 'linkedin', 'twitter', 'phone number']) assert.equal(s[k], '', k);
  assert.equal(satirlar.find((s) => s['email address'])['email address'], 'info@firma-ornek.com.tr');
  assert.equal(satirlar.find((s) => s['email address'])['kaynak_url'], 'https://firma-ornek.com.tr/iletisim', 'kaynak kendi sitesinden');
  assert.equal(satirlar.find((s) => s.position).position, 'Genel Müdür');
  assert.equal(satirlar[0].name, 'Firma Örnek A.Ş.');                        // gXwejwAx :43-45 organization
  assert.equal(satirlar[0].formatted_phone_number, "'+90 212 000 00 00");      // bWjGOn7s :22-24 formül değil metin
  // yalnız kişisel adresler → tek kayit:false, If1 false → Wait → işaretlenir (akış durmaz)
  const yalniz = await kos(H[KVKK].parameters.jsCode, [{ json: HUNTER_YANIT.emails[2] }], { 'Loop Over Items': ISLETME, Hunter: HUNTER_YANIT });
  assert.deepEqual([yalniz.length, yalniz[0].json.kayit], [1, false]);
  assert.deepEqual(ardil(HU, 'If1', 1), ['Wait']);
});

const AJAN = (veri) => ({ output: '```json\n' + JSON.stringify(veri) + '\n```' });   // yLxfDBlY :44 · s1OxGhF7 :2-4
test('V1 pinlenmiş koşu: ajan çıktısı → Code in JavaScript → KVKK → Append satırı', async () => {
  // model kurala uymasa (ad + kişisel e-posta + sosyal döndürse) bile satıra geçmez
  const veri = { company_name: 'Firma Örnek', persons: [
    { name: 'NA', title: 'Founder', email: 'info@firma-ornek.com.tr', linkedin: 'NA', instagram: 'NA', twitter: 'NA', facebook: 'NA',
      name_source_url: 'https://www.firma-ornek.com.tr/ekibimiz' },
    { name: 'Örnek Kişi', title: 'Director', email: 'ornek.kisi@hotmail.com', linkedin: 'https://www.linkedin.com/in/ornek-kisi',
      instagram: 'NA', twitter: 'NA', facebook: 'NA', name_source_url: 'https://baska-site.com/ornek' },
    { name: 'NA', title: 'NA', email: 'ornekkisi@gmail.com', linkedin: 'NA', instagram: 'NA', twitter: 'NA', facebook: 'NA', name_source_url: 'NA' },
  ] };
  const ayr = await kos(V['Code in JavaScript'].parameters.jsCode, [{ json: AJAN(veri) }], { 'Loop Over Items': ISLETME });
  assert.equal(ayr.length, 3);
  const kv = await kos(V[KVKK].parameters.jsCode, ayr, { 'Loop Over Items': ISLETME });
  const satirlar = kv.map((x) => sheetsSatiri(V['Append row in sheet'], x.json));
  assert.equal(satirlar.length, 2);
  assert.ok(!KISISEL_IZ.test(JSON.stringify(satirlar)), 'kişisel veri sızdı');
  for (const s of satirlar) for (const k of ['Person Name', 'LinkedIn', 'Instagram', 'Twitter', 'Facebook']) assert.equal(s[k], '', k);
  assert.deepEqual(satirlar.map((s) => [s.Title, s['Person Email Address'], s.kaynak_url]), [
    ['Founder', 'info@firma-ornek.com.tr', 'https://www.firma-ornek.com.tr/ekibimiz'],
    ['Director', '', ''],                                                  // hotmail RET · başka sitedeki ad kaynağı tutulmaz
  ]);
  // Switch: ders (11) :66-74 "all good" (JSON ile başlar) · "too many"
  const kurallar = V.Switch.parameters.rules.values;
  const uyar = (kural, json) => {
    const c = kural.conditions.conditions[0];
    const sol = String(ifadeCoz(c.leftValue, { $json: json }, 'Switch'));
    return c.operator.operation === 'regex' ? new RegExp(c.rightValue).test(sol) : sol.toLowerCase().includes(String(c.rightValue).toLowerCase());
  };
  assert.equal(uyar(kurallar[0], AJAN(veri)), true);
  assert.equal(uyar(kurallar[1], { output: '[GoogleGenerativeAI Error]: [429 Too Many Requests] Resource exhausted' }), true);
  assert.equal(uyar(kurallar[0], { output: 'I am sorry, I cannot find the owner' }), false);
});

// ------------------------------------------------------------------ (7) kisi.py önek bağlama onarımı
test('önek bağlama (P3-01b): ortak önekli başka işletmenin kişisi bağlanmaz; genel ad satırına kimse bağlanmaz', async () => {
  const js = V['Code in JavaScript'].parameters.jsCode;
  const kisi = { name: 'NA', title: 'Diş Hekimi', email: 'NA', linkedin: 'NA', instagram: 'NA', twitter: 'NA', facebook: 'NA', name_source_url: 'NA' };
  const kos1 = (isletmeAdi, sirket) => kos(js, [{ json: AJAN({ company_name: sirket, persons: [kisi] }) }], { 'Loop Over Items': { ...ISLETME, displayName: { text: isletmeAdi, languageCode: 'tr' } } });
  // kırmızı örnek P3-01b ile aynı biçim, türetilmiş adlarla: "Diş Hekimi Örnek Bir" ↔ "Diş Hekimi Örnek İki" (12 harf önek ortak)
  const r1 = await kos1('Diş Hekimi Örnek Bir', 'Diş Hekimi Örnek İki');
  assert.deepEqual([r1.length, r1[0].json._bos, r1[0].json._sebep], [1, true, 'baska_isletme']);
  const r2 = await kos1('Diş Hekimi', 'Diş Hekimi Örnek Bir');
  assert.equal(r2[0].json._bos, true);
  const r3 = await kos1('Diş Hekimi Örnek Bir', 'DİŞ HEKİMİ ÖRNEK BİR');                 // §2 katlama: aynı işletme
  assert.equal(r3[0].json._bos, undefined);
  const r4 = await kos1('Diş Hekimi Örnek Bir', 'NA');                                   // tek işletme soruldu → bağlanır
  assert.equal(r4[0].json._bos, undefined);
  const r5 = await kos(js, [{ json: { output: 'I am sorry, I cannot find the owner of the business' } }], { 'Loop Over Items': ISLETME });
  assert.deepEqual([r5[0].json._bos, r5[0].json._sebep], [true, 'json_cozulemedi']);   // NtXbGkxC olumsuz örnek → akış sürer
});

// ------------------------------------------------------------------ (8) §CJ1: 23 dersin her biri bir düğüm ya da ayar
test('§CJ1: ders haritası notu (04)ün 23 dersini sırayla ve doğru kimlikle sayar; (16) uygulanmaz', (t) => {
  for (const d of [V1, HU]) {
    const not = d.nodes.find((n) => n.name === 'Ders haritası (04)').parameters.content;
    const satir = [...not.matchAll(/^\((\d\d)\) .+? ([A-Za-z0-9]{8}) → (.+)$/gm)];
    assert.deepEqual(satir.map((m) => m[1]), Array.from({ length: 23 }, (_, i) => String(i + 1).padStart(2, '0')));
    assert.match(satir[15][3], /UYGULANMAZ/);
    if (fs.existsSync(DERS_KOK)) {
      const klasor = Object.fromEntries(fs.readdirSync(DERS_KOK).map((k) => [k.slice(1, 3), k]));
      for (const m of satir) {
        const id = JSON.parse(fs.readFileSync(path.join(DERS_KOK, klasor[m[1]], '00-ADIMLAR.json'), 'utf8'))._ders;
        assert.equal(m[2], id, `(${m[1]}) kimlik`);
      }
    } else t.diagnostic('ham ders klasörü yok: kimlikler sınanmadı');
  }
});

// ------------------------------------------------------------------ (9) §CK bayrakları (m1-hat kararı: başlıklar 2-b şemasında)
test('§CK: kurumsal_eposta_yok değeri 2-c yazar (kurumsal kutu çıkmadıysa true); site_yok 2-c YAZMAZ', () => {
  const kutu = (d, ad, kolon) => d.nodes.find((n) => n.name === ad).parameters.columns.value[kolon];
  const kos1 = (ifade, satirlar) => ifadeCoz(ifade, { $: () => ({ all: () => satirlar.map((s) => ({ json: s })) }) }, 'kutu');
  for (const [d, kol] of [[HU, 'email address'], [V1, 'Person Email Address']]) {
    const ifade = kutu(d, 'Update row in sheet', 'kurumsal_eposta_yok');
    assert.equal(kos1(ifade, [{ kayit: true, satir: { [kol]: 'info@firma-ornek.com.tr' } }]), '');
    assert.equal(kos1(ifade, [{ kayit: true, satir: { [kol]: '' } }]), 'true');        // yalnız ünvan yazıldı
    assert.equal(kos1(ifade, [{ kayit: false }]), 'true');
    assert.equal(kutu(d, 'Update row in sheet1', 'kurumsal_eposta_yok'), 'true');       // not found dalı
    for (const n of d.nodes.filter((n) => n.type === 'n8n-nodes-base.googleSheets' && n.parameters.columns)) {
      assert.ok(!('site_yok' in n.parameters.columns.value), `${n.name}: site_yok'u 2-b yazar`);
    }
  }
});

test('displayName JSON metni olarak gelse de Sheets satırında yalnız ad', async () => {
  const metinli = { ...ISLETME, displayName: '{"text":"Firma Örnek","languageCode":"tr"}' };
  const ayr = await kos(V['Code in JavaScript'].parameters.jsCode,
    [{ json: AJAN({ company_name: 'Firma Örnek', persons: [{ name: 'NA', title: 'Founder', email: 'info@firma-ornek.com.tr' }] }) }],
    { 'Loop Over Items': metinli });
  assert.equal(ayr[0].json.company_name, 'Firma Örnek');
  const kv = await kos(V[KVKK].parameters.jsCode, ayr, { 'Loop Over Items': metinli });
  assert.equal(kv[0].json.satir['Company Name'], 'Firma Örnek');
});
