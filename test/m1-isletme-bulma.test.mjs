// =============================================================================
// m1-isletme-bulma.json — AA "The Lean Mean Lead Finder Machine" (03) Google ile işletme bulma akışı.
//   node --test test/m1-isletme-bulma.test.mjs
//
// Neden (14 Eki, DKS §CD1 · §CF1): m1 alıcı bulma birebir ders yolu ile kurulur (n8n + Google Places API +
// Google Sheets), düğüm sırası ve adları dersteki gibi. Bu test akışı AĞSIZ koşar (test/m1-isletme-sim.mjs):
// Places / Geocoding yanıtları pinlenmiş örnektir (ders Halxx7QP ASR:35-38 "pin get places"); gerçek çağrı 0.
// Kırmızı örnekler (mutant akışlar) her kapının gerçekten tuttuğunu gösterir:
//   Split Out kapalı → tek öğe · token boşalmadan duran döngü · Cap Results aşımı · maxItems dize (ders AmtQzSlo)
//   · bounds köşeleriyle merkez · izinli liste dışı uç · dış isteğe kişisel veri (§CG1 kırmızı örneği).
// Yanıt biçimi kaynağı: Places API (New) Text Search — ders XiV0bImT ASR:37-62 + ekran (alan maskesi, places
// dizisi, nextPageToken); Geocoding — ders nIbXgBnV ASR:9-17 + ekran (results[0].geometry.location.lat/lng).
// Örnek değerler (ad, adres, telefon, koordinat) TÜRETİLMİŞTİR, gerçek işletme değildir (example alan adı).
// =============================================================================
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { kos } from './m1-isletme-sim.mjs';

const KOK = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const F = path.join(KOK, 'n8n-workflows', 'm1-isletme-bulma.json');
const SEMA = path.join(KOK, 'n8n-workflows', 'sema', 'm1-isletme-sheets-sutun.json');
const oku = () => JSON.parse(fs.readFileSync(F, 'utf8'));
const kopya = (x) => JSON.parse(JSON.stringify(x));

// Ders AmtQzSlo (14) Debugging & Testing ekranındaki son tuval (kareler-ocr.jsonl kare v1-00000.0sn) + If adları
// (ekran "If" · "If1" · "If2"). Sıra = akış yolu. DERS DIŞI EK: Edit Fields2 / Edit Fields3 (site_yok bayrağı, DKS §CK1)
// · İş ortağı süzgeci / İş ortağı süzgeci1 (R002, SM hdeDjMxG ASR:120-122 üç ölçüt; m1 b1 fişi 20261019-0724).
const DKS_EK = ['Edit Fields2', 'Edit Fields3', 'İş ortağı süzgeci', 'İş ortağı süzgeci1'];
const KCS = ['kcs_kredibilite', 'kcs_pazar', 'kcs_marj', 'kcs_adayi', 'kcs_neden'];
const DERS_SIRASI = [
  "When clicking 'Execute workflow'", 'Edit Fields', 'Get Coordinates', 'Get Places', 'Split Out', 'Edit Fields2',
  'İş ortağı süzgeci', 'Append row in sheet', 'Aggregate', 'Insert row', 'If', 'Wait', 'Get row(s)', 'Get Places1', 'Split Out1', 'Edit Fields3',
  'İş ortağı süzgeci1', 'Append row in sheet1', 'Aggregate1', 'Update row(s)', 'If1', 'Get row(s) in sheet', 'Aggregate2',
  'Edit Fields1', 'If2',
];
// Ders XiV0bImT ekran (kare v1-00149.5sn) X-Goog-FieldMask değeri; ASR:61-62 aynı alanları sayar.
const MASKE = 'places.displayName,places.formattedAddress,places.priceLevel,places.nationalPhoneNumber,' +
  'places.websiteUri,places.rating,places.internationalPhoneNumber,nextPageToken';
const IZINLI_HOST = new Set(['maps.googleapis.com', 'places.googleapis.com']);   // DKS §CG3 · §CF1

// --- pinlenmiş örnek yanıtlar (TÜRETİLMİŞ değerler) ---------------------------------------------------------
const MERKEZ = { lat: 51.5072178, lng: -0.1275862 };
const GEOCODE = { status: 'OK', results: [{ geometry: {
  location: { ...MERKEZ }, location_type: 'APPROXIMATE',
  bounds: { northeast: { lat: 51.6723432, lng: 0.148271 }, southwest: { lat: 51.38494, lng: -0.3514683 } },
} }] };
const yer = (n) => ({
  displayName: { text: `Örnek İşletme ${n}`, languageCode: 'tr' },
  formattedAddress: `Örnek Cad. No:${n}, Örnek İlçe`,
  priceLevel: 'PRICE_LEVEL_MODERATE',
  nationalPhoneNumber: `0000 000 ${String(n).padStart(4, '0')}`,
  ...(n % 5 === 0 ? {} : { websiteUri: `https://ornek-${n}.example` }),   // her 5. işletme sitesiz (DKS §CK)
  rating: 4.5,
  internationalPhoneNumber: `+00 000 000 ${String(n).padStart(4, '0')}`,
});
const sayfa = (s, adet, token) => {
  const r = { places: Array.from({ length: adet }, (_, i) => yer(s * 100 + i + 1)) };
  if (token) r.nextPageToken = token;   // son sayfada Google alanı hiç yazmaz
  return r;
};
// Ders AmtQzSlo ASR:17-21: "we only have 60 businesses … on the second loop, the next page token is empty"
const UC_SAYFA = (dugum, istek) => {
  if (dugum === 'Get Coordinates') return GEOCODE;
  const t = istek.body?.pageToken;
  if (!t) return sayfa(1, 20, 'T1');
  if (t === 'T1') return sayfa(2, 20, 'T2');
  if (t === 'T2') return sayfa(3, 20, undefined);
  throw new Error('bilinmeyen token ' + t);
};
const SONSUZ = (dugum, istek) => {
  if (dugum === 'Get Coordinates') return GEOCODE;
  const t = istek.body?.pageToken;
  const n = t ? Number(t.slice(1)) + 1 : 1;
  return sayfa(n, 20, 'S' + n);
};

// Kullanıcının Edit Fields'a yazacağı değerler (ders qijUurEk ASR:11-12 · nIbXgBnV ASR:21-22 · HDlRungL ASR:6-10).
function hazirla(wf, { maxItems } = {}) {
  const w = kopya(wf);
  const ef = w.nodes.find((n) => n.name === 'Edit Fields');
  const deg = { query: 'restaurants', location: 'london, UK', radius: 1000, spreadsheet_id: 'ORNEK-SHEET-ID', sheet_name: 'V1' };
  if (maxItems !== undefined) deg.maxItems = maxItems;
  for (const a of ef.parameters.assignments.assignments) if (a.name in deg) a.value = deg[a.name];
  return w;
}
const satirlar = (sim) => [...sim.tablolar.values()].flat();
const dugum = (w, ad) => w.nodes.find((n) => n.name === ad);
const bagla = (w, kaynak, hedefler) => { w.connections[kaynak] = { main: hedefler }; };

// --- §CG1 kişisel veri dedektörü (dış isteğin url · başlık · gövde · sorgu) -----------------------------------
const KISISEL = [
  [/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/, 'e-posta'],
  [/(?<![\d.])\+?\d[\d ()-]{9,}\d(?![\d.])/, 'telefon'],
];
function disIstekDenetle(sim) {
  const bulgu = [];
  for (const i of sim.istekler) {
    const host = new URL(i.url).hostname;
    if (!IZINLI_HOST.has(host)) bulgu.push(`${i.dugum}: izinli liste dışı uç ${host}`);
    const metin = JSON.stringify({ url: i.url, query: i.query, headers: i.headers, body: i.body });
    for (const [re, ad] of KISISEL) if (re.test(metin)) bulgu.push(`${i.dugum}: dış istekte ${ad}`);
  }
  return bulgu;
}

// =============================================================================================================
test('akış dosyası var ve JSON', () => {
  assert.ok(fs.existsSync(F), 'n8n-workflows/m1-isletme-bulma.json yok');
  const d = oku();
  assert.ok(Array.isArray(d.nodes) && d.connections, 'nodes/connections yok');
});

test('düğüm adları ve sırası ders (03) ile birebir; her düğüm notunda ders kimliği + ham dosya:satır', () => {
  const d = oku();
  const adlar = d.nodes.filter((n) => n.type !== 'n8n-nodes-base.stickyNote').map((n) => n.name);
  assert.deepEqual(adlar, DERS_SIRASI);
  for (const n of d.nodes.filter((x) => x.type !== 'n8n-nodes-base.stickyNote')) {
    assert.match(n.notes || '', /\b[A-Za-z0-9]{8}\b[^\n]*(ASR|OCR|ekran)[^\n]*:\d+/, `${n.name}: notta ders kimliği + satır yok`);
  }
  // akış yolu: koşu sırası (3 sayfa) ders sırasını izler
  const sim = kos(hazirla(d), { cevapla: UC_SAYFA });
  assert.equal(sim.hata, null, sim.hata);
  const ilk = [...new Set(sim.sira)];
  assert.deepEqual(ilk, DERS_SIRASI, 'koşu yolu ders sırasından sapıyor');
});

test('Places isteği ders: POST places:searchText · alan maskesi birebir · anahtar credential adıyla, değer 0', () => {
  const d = oku();
  for (const ad of ['Get Places', 'Get Places1']) {
    const p = dugum(d, ad).parameters;
    assert.equal(p.method, 'POST');
    assert.equal(p.url, 'https://places.googleapis.com/v1/places:searchText');
    const h = Object.fromEntries(p.headerParameters.parameters.map((x) => [x.name, x.value]));
    assert.equal(h['X-Goog-FieldMask'], MASKE, `${ad}: alan maskesi`);
    assert.equal(h['Content-Type'], 'application/json');
    assert.ok(!('X-Goog-Api-Key' in h), `${ad}: anahtar başlıkta değer olarak yazılmış`);
    assert.equal(p.authentication, 'genericCredentialType');
    assert.equal(p.genericAuthType, 'httpHeaderAuth');
  }
  const g = dugum(d, 'Get Coordinates').parameters;
  assert.equal(g.url, 'https://maps.googleapis.com/maps/api/geocode/json');
  assert.equal(g.genericAuthType, 'httpQueryAuth');
  const metin = fs.readFileSync(F, 'utf8');
  assert.doesNotMatch(metin, /AIza[0-9A-Za-z_-]{10,}/, 'Google API anahtarı değeri dosyada');
  for (const n of d.nodes) for (const c of Object.values(n.credentials || {})) assert.ok(!('value' in c) && c.name, `${n.name}: credential yalnız adla`);
});

test('A014 Split Results: 20 öğelik tek yanıt → işletme başına 20 satır (alan places)', () => {
  const d = oku();
  assert.equal(dugum(d, 'Split Out').parameters.fieldToSplitOut, 'places');
  assert.equal(dugum(d, 'Split Out1').parameters.fieldToSplitOut, 'places');
  const tek = (dg, i) => (dg === 'Get Coordinates' ? GEOCODE : sayfa(1, 20, undefined));
  const sim = kos(hazirla(d), { cevapla: tek });
  assert.equal(sim.hata, null, sim.hata);
  const r = satirlar(sim);
  assert.equal(r.length, 20);
  assert.deepEqual(Object.keys(r[0]).sort(), [...MASKE.split(',').filter((x) => x.startsWith('places.')).map((x) => x.slice(7)), 'site_yok', ...KCS].sort());
  assert.equal(new Set(r.map((x) => x.displayName.text)).size, 20, 'tekrar satır');
});

test('KIRMIZI A014: Split Out kapalı → tek öğe yazılır (kapı yakalar)', () => {
  const w = hazirla(oku());
  dugum(w, 'Split Out').disabled = true;
  const tek = (dg) => (dg === 'Get Coordinates' ? GEOCODE : sayfa(1, 20, undefined));
  const sim = kos(w, { cevapla: tek });
  assert.notEqual(satirlar(sim).length, 20, 'mutant 20 satır verdi: kapı tutmuyor');
  assert.equal(satirlar(sim).length, 1);
});

test('A016 Handle Next Page: 3 sayfa → 60 satır, token sırayla T1 · T2, token boşalınca If1 durur', () => {
  const sim = kos(hazirla(oku()), { cevapla: UC_SAYFA });
  assert.equal(sim.hata, null, sim.hata);
  assert.equal(satirlar(sim).length, 60);
  const tok = sim.istekler.filter((i) => i.dugum === 'Get Places1').map((i) => i.body.pageToken);
  assert.deepEqual(tok, ['T1', 'T2']);
  assert.deepEqual(sim.bekleme, [5, 5], 'Wait 5 sn (Halxx7QP ASR:44-46)');
  assert.equal(sim.sira.at(-1), 'If1', 'döngü If1 doğru (token boş) dalında bitmeli');
  const t = sim.veriTablolari.get('leads');
  assert.equal(t.satirlar.length, 1, 'Insert row bir kez (Aggregate tek öğe)');
  assert.ok(!t.satirlar[0].NextPageToken, 'son token boş yazıldı');
});

test('A016 sonraki sayfa isteği aynı sorgu + pageToken taşır (Places New sayfalama)', () => {
  const sim = kos(hazirla(oku()), { cevapla: UC_SAYFA });
  const [ilk, ikinci] = sim.istekler.filter((i) => i.dugum.startsWith('Get Places'));
  assert.equal(ikinci.body.textQuery, ilk.body.textQuery);
  assert.deepEqual(ikinci.body.locationBias, ilk.body.locationBias);
});

test('KIRMIZI A016: If1 ters (token doluyken durur) → 60 yerine 40 (kapı yakalar)', () => {
  const w = hazirla(oku());
  dugum(w, 'If1').parameters.conditions.conditions[0].operator.operation = 'notEmpty';
  const sim = kos(w, { cevapla: UC_SAYFA });
  assert.notEqual(satirlar(sim).length, 60);
  assert.equal(satirlar(sim).length, 40);
});

test('KIRMIZI A016: Update row(s) eski tokenı yazar → aynı sayfa tekrar (tekrar satır yakalanır)', () => {
  const w = hazirla(oku());
  const c = dugum(w, 'Update row(s)').parameters.columns.value;
  c.NextPageToken = c.NextPageToken.replace("$('Get Places1')", "$('Get Places')");
  const sim = kos(w, { cevapla: UC_SAYFA });
  const r = satirlar(sim);
  assert.ok(new Set(r.map((x) => x.displayName.text)).size < r.length, 'mutant tekrar üretmedi: kapı tutmuyor');
});

test('A017 Cap Results: bitmeyen sayfalarda maxItems 100 → durur (ders: "greater than", ilk aşan sayfada)', () => {
  const sim = kos(hazirla(oku()), { cevapla: SONSUZ });
  assert.equal(sim.hata, null, sim.hata);
  const n = satirlar(sim).length;
  assert.ok(n > 100 && n <= 120, `satır ${n}: 100'ü ilk aşan sayfada durmalı`);
  assert.equal(sim.sira.at(-1), 'If2');
  const p = dugum(oku(), 'If2').parameters.conditions.conditions[0];
  assert.equal(p.operator.operation, 'gt', 'zuGOnW1X ASR:29 · AmtQzSlo ekran "is greater than"');
});

test('KIRMIZI A017: If2 sökülürse döngü bitmez (tavan yakalar)', () => {
  const w = hazirla(oku());
  bagla(w, 'Edit Fields1', [[{ node: 'Wait', type: 'main', index: 0 }]]);
  const sim = kos(w, { cevapla: SONSUZ, tavan: 400 });
  assert.match(sim.hata || '', /döngü tavanı/);
});

test('KIRMIZI A017: maxItems dize → If2 katı tip hatası (ders AmtQzSlo ASR:6-14 hatası)', () => {
  const w = hazirla(oku());
  const a = dugum(w, 'Edit Fields').parameters.assignments.assignments.find((x) => x.name === 'maxItems');
  a.type = 'string';
  const sim = kos(w, { cevapla: SONSUZ });
  assert.match(sim.hata || '', /Wrong type/);
  // ve doğru akışta maxItems sayı
  assert.equal(dugum(oku(), 'Edit Fields').parameters.assignments.assignments.find((x) => x.name === 'maxItems').type, 'number');
});

test('merkez = Get Coordinates geometry.location (ders nIbXgBnV ASR:16-17); KIRMIZI bounds köşeleri yakalanır', () => {
  const sim = kos(hazirla(oku()), { cevapla: UC_SAYFA });
  const b = sim.istekler.find((i) => i.dugum === 'Get Places').body;
  assert.deepEqual(b.locationBias.circle.center, { latitude: MERKEZ.lat, longitude: MERKEZ.lng });
  assert.equal(b.locationBias.circle.radius, 1000);
  assert.equal(b.textQuery, 'restaurants');
  const w = hazirla(oku());
  const p = dugum(w, 'Get Places').parameters;
  p.jsonBody = p.jsonBody.replace('geometry.location.lat', 'geometry.bounds.northeast.lat').replace('geometry.location.lng', 'geometry.bounds.southwest.lng');
  const m = kos(w, { cevapla: UC_SAYFA }).istekler.find((i) => i.dugum === 'Get Places').body;
  assert.notDeepEqual(m.locationBias.circle.center, { latitude: MERKEZ.lat, longitude: MERKEZ.lng });
});

test('§CG1 · §CG3: dış istek yalnız izinli Google uçlarına, kişisel veri 0; KIRMIZI e-postalı UA ve liste dışı uç RET', () => {
  const sim = kos(hazirla(oku()), { cevapla: UC_SAYFA });
  assert.deepEqual(disIstekDenetle(sim), []);
  // 14 Eki dalga 1-a olayının türetilmiş kırmızı örneği (gerçek adres yazılmaz)
  const w = hazirla(oku());
  dugum(w, 'Get Places').parameters.headerParameters.parameters.push({ name: 'User-Agent', value: 'Ornek-Bot/1.0 (ornek.kisi@example.com)' });
  assert.ok(disIstekDenetle(kos(w, { cevapla: UC_SAYFA })).some((x) => /e-posta/.test(x)));
  const w2 = hazirla(oku());
  dugum(w2, 'Get Coordinates').parameters.url = 'https://overpass-api.de/api/interpreter';
  assert.ok(disIstekDenetle(kos(w2, { cevapla: UC_SAYFA })).some((x) => /izinli liste dışı/.test(x)));
  // statik: dosyada başka dış URL yok
  const urller = [...fs.readFileSync(F, 'utf8').matchAll(/https?:\/\/[a-z0-9.-]+/gi)].map((m) => new URL(m[0]).hostname);
  for (const h of urller) assert.ok(IZINLI_HOST.has(h), `akışta izinli olmayan alan adı: ${h}`);
});

test('KVKK §CC · §CD4: işletme sekmesine kişi sütunu yazılmaz; şema dosyası kişi sekmesini ayrı ve boş belgeler', () => {
  const sim = kos(hazirla(oku()), { cevapla: UC_SAYFA });
  const kisi = ['first name', 'last name', 'person name', 'title', 'person email address', 'linkedin', 'instagram', 'twitter', 'facebook'];
  for (const r of satirlar(sim)) for (const k of Object.keys(r)) assert.ok(!kisi.includes(k.toLowerCase()), `kişi sütunu yazıldı: ${k}`);
  const s = JSON.parse(fs.readFileSync(SEMA, 'utf8'));
  assert.deepEqual(s.isletme_sekmesi.sutunlar, MASKE.split(',').filter((x) => x.startsWith('places.')).map((x) => x.slice(7)));
  assert.deepEqual(s.isletme_sekmesi.bayrak_sutunlari.map((b) => b.ad), ['Person Searched?', 'Hunter Search', 'site_yok', 'kurumsal_eposta_yok', ...KCS]);
  // R002 düğümünün yazdığı kcs_* sütunları şemadakiyle aynı (DKS §CQ8 tek biçim tanımı)
  const yazilan = Object.keys(satirlar(sim)[0]).filter((k) => k.startsWith('kcs_'));
  assert.deepEqual(yazilan, KCS);
  assert.equal(s.kisi_sekmesi.bu_akis_yazar, false);
  assert.ok(s.kisi_sekmesi.deger === 'boş (§CD4: avukat belgesine kadar)');
});

test('canlıya kapalı: akış etkin değil, Sheets OAuth ve Places credential yalnız ad', () => {
  const d = oku();
  assert.equal(d.active, false);
  const sh = dugum(d, 'Append row in sheet');
  assert.equal(sh.parameters.columns.mappingMode, 'autoMapInputData', 'HDlRungL ASR:18-19 map automatically');
  assert.equal(sh.parameters.options?.cellFormat, 'RAW', '+ ile başlayan telefon formül sayılmasın (bWjGOn7s ASR:22-26)');
});

test('DKS §CK: sitesiz işletme ATILMAZ, site_yok=true ile kalır; siteli işletmede site_yok=false', () => {
  const sim = kos(hazirla(oku()), { cevapla: UC_SAYFA });
  const r = satirlar(sim);
  assert.equal(r.length, 60, 'sitesiz işletme atıldı');
  const sitesiz = r.filter((x) => !x.websiteUri);
  assert.equal(sitesiz.length, 12);
  assert.ok(sitesiz.every((x) => x.site_yok === true));
  assert.ok(r.filter((x) => x.websiteUri).every((x) => x.site_yok === false));
  for (const ad of DKS_EK) assert.match(dugum(oku(), ad).notes, /DKS §CK1/);
});

test('KIRMIZI §CK: Edit Fields2 kapalı → site_yok yazılmaz (kapı yakalar)', () => {
  const w = hazirla(oku());
  dugum(w, 'Edit Fields2').disabled = true;
  const r = satirlar(kos(w, { cevapla: UC_SAYFA }));
  assert.ok(r.slice(0, 20).some((x) => !('site_yok' in x)), 'mutant site_yok yazdı: kapı tutmuyor');
});
