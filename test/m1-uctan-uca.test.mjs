// =============================================================================
// m1 b1 · A018 Debugging & Testing (uçtan uca) + R002 İş ortağı süzgeci — m1-isletme-bulma.json.
//   node --test test/m1-uctan-uca.test.mjs
//
// A018 (ders AmtQzSlo (14) Debugging & Testing): akış baştan sona koşar, ikinci turda NextPageToken boşalınca
// If1'in dur koşuluyla çıkar (ASR:21-23). Ağ 0 · kredi 0: Places/Geocoding yanıtları pinli (test/m1-isletme-sim.mjs).
// R002 (SM hdeDjMxG ASR:120-122 «three things … filter the businesses online»): kredibilite · pazar · marj
// bayrakları işletme satırına yazılır; işletme ATILMAZ (DKS §CK1); kişi alanı Sheets'e geçmez (DKS §CC1).
// Kırmızı örnekler: süzgeç kapalı · kişi alanı sızdıran beyaz liste · işletme atan süzgeç · eşik kayması.
// Örnek değerler TÜRETİLMİŞTİR (example alan adı), gerçek işletme değildir.
// =============================================================================
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { kos } from './m1-isletme-sim.mjs';

const KOK = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const F = path.join(KOK, 'n8n-workflows', 'm1-isletme-bulma.json');
const oku = () => JSON.parse(fs.readFileSync(F, 'utf8'));
const kopya = (x) => JSON.parse(JSON.stringify(x));
const dugum = (w, ad) => w.nodes.find((n) => n.name === ad);
const R002 = ['İş ortağı süzgeci', 'İş ortağı süzgeci1'];
const KCS = ['kcs_kredibilite', 'kcs_pazar', 'kcs_marj', 'kcs_adayi', 'kcs_neden'];
const ISLETME = ['displayName', 'formattedAddress', 'priceLevel', 'nationalPhoneNumber', 'websiteUri', 'rating',
  'internationalPhoneNumber', 'site_yok'];

const GEOCODE = { status: 'OK', results: [{ geometry: { location: { lat: 41.0, lng: 28.9 } } }] };
// puanlar döngüsel: 4.6 (evet) · 3.2 (hayır) · yok (bilinmiyor)
const yer = (n, ek = {}) => {
  const p = [4.6, 3.2, undefined][n % 3];
  return {
    displayName: { text: `Örnek İşletme ${n}`, languageCode: 'tr' },
    formattedAddress: `Örnek Cad. No:${n}`,
    ...(n % 4 === 0 ? {} : { websiteUri: `https://ornek-${n}.example` }),
    ...(p === undefined ? {} : { rating: p }),
    ...ek,
  };
};
const sayfa = (bas, adet, token, ek) => {
  const r = { places: Array.from({ length: adet }, (_, i) => yer(bas + i, ek)) };
  if (token) r.nextPageToken = token;
  return r;
};
// iki sayfa: 20 (token T1) + 7 (token yok) = 27 işletme
const IKI_SAYFA = (ek) => (d, istek) => {
  if (d === 'Get Coordinates') return GEOCODE;
  if (!istek.body?.pageToken) return sayfa(0, 20, 'T1', ek);
  if (istek.body.pageToken === 'T1') return sayfa(20, 7, undefined, ek);
  throw new Error('bilinmeyen token');
};
const TEK_AZ = (d) => (d === 'Get Coordinates' ? GEOCODE : sayfa(0, 5, undefined));

function hazirla(wf, query, maxItems = 100) {
  const w = kopya(wf);
  const deg = { query, location: 'Bakırköy, İstanbul, Türkiye', radius: 2000, spreadsheet_id: 'ORNEK', sheet_name: 'm1', maxItems };
  for (const a of dugum(w, 'Edit Fields').parameters.assignments.assignments) if (a.name in deg) a.value = deg[a.name];
  return w;
}
const satirlar = (sim) => [...sim.tablolar.values()].flat();
const kodDegis = (w, eski, yeni) => {
  for (const ad of R002) {
    const p = dugum(w, ad).parameters;
    assert.ok(p.jsCode.includes(eski), `mutant kurulamadı: ${eski}`);
    p.jsCode = p.jsCode.replace(eski, yeni);
  }
  return w;
};

// ---------------------------------------------------------------------------------------------------------- A018
test('A018 uçtan uca: 2 sayfa → 27 satır, ikinci turda token boş → If1 dur dalı; istek 1 geocode + 2 places, bekleme 1', () => {
  const sim = kos(hazirla(oku(), 'diş kliniği'), { cevapla: IKI_SAYFA() });
  assert.equal(sim.hata, null, sim.hata);
  const r = satirlar(sim);
  assert.equal(r.length, 27);
  assert.equal(new Set(r.map((x) => x.displayName.text)).size, 27, 'tekrar satır');
  assert.deepEqual(sim.istekler.map((i) => i.dugum), ['Get Coordinates', 'Get Places', 'Get Places1']);
  assert.deepEqual(sim.bekleme, [5]);
  assert.equal(sim.sira.at(-1), 'If1', 'son düğüm If1 (dur koşulu) olmalı');
  assert.equal(sim.sira.filter((x) => x === 'Get row(s) in sheet').length, 0, 'token boşken Cap yoluna girilmemeli');
  for (const s of r) for (const k of KCS) assert.ok(k in s, `${k} yok`);
});

test('A018 Kaynak İzi: Debugging & Testing notu akışta; Wait 5 sn (ders 2-5 sn), maxItems SAYI', () => {
  const w = oku();
  const not = w.nodes.find((n) => n.type === 'n8n-nodes-base.stickyNote' && n.name === 'Debugging & Testing');
  assert.ok(not, 'Debugging & Testing notu yok');
  assert.match(not.parameters.content, /AmtQzSlo/);
  assert.match(not.parameters.content, /Executions/);
  assert.match(not.parameters.content, /canlı koşu 0/);
  const wt = dugum(w, 'Wait').parameters;
  assert.ok(wt.amount >= 2 && wt.amount <= 5 && wt.unit === 'seconds');
  const mx = dugum(w, 'Edit Fields').parameters.assignments.assignments.find((a) => a.name === 'maxItems');
  assert.equal(mx.type, 'number');
  assert.doesNotMatch(fs.readFileSync(F, 'utf8'), /TEST EDİLMEDİ/);
});

// ---------------------------------------------------------------------------------------------------------- R002
test('R002 diş kliniği: marj evet · pazar evet (dolu sayfa) · kredibilite puana göre; aday = üçü evet', () => {
  const sim = kos(hazirla(oku(), 'Diş Kliniği'), { cevapla: IKI_SAYFA() });
  assert.equal(sim.hata, null, sim.hata);
  const r = satirlar(sim);
  for (const s of r) {
    assert.equal(s.kcs_marj, 'evet');
    assert.equal(s.kcs_pazar, 'evet');
    const beklenen = s.rating === undefined ? 'bilinmiyor' : s.rating >= 4 ? 'evet' : 'hayır';
    assert.equal(s.kcs_kredibilite, beklenen, s.kcs_neden);
    assert.equal(s.kcs_adayi, beklenen, 'aday = kredibilite (öteki ikisi evet)');
  }
  assert.deepEqual([...new Set(r.map((s) => s.kcs_adayi))].sort(), ['bilinmiyor', 'evet', 'hayır']);
  assert.equal(r.filter((s) => s.kcs_adayi === 'evet').length, 9);
});

test('R002 restoran/kafe: marj hayır → hiçbir işletme aday değil, ama hepsi kayıtta (atılmaz)', () => {
  for (const q of ['restaurants', 'kafe', 'Kahve dükkanı']) {
    const sim = kos(hazirla(oku(), q), { cevapla: IKI_SAYFA() });
    assert.equal(sim.hata, null, sim.hata);
    const r = satirlar(sim);
    assert.equal(r.length, 27, `${q}: işletme atıldı`);
    assert.ok(r.every((s) => s.kcs_marj === 'hayır' && s.kcs_adayi === 'hayır'), q);
  }
});

test('R002 listede olmayan sorgu + az sonuç: marj ve pazar bilinmiyor (uydurma evet/hayır yok)', () => {
  const sim = kos(hazirla(oku(), 'muhasebe bürosu'), { cevapla: TEK_AZ });
  assert.equal(sim.hata, null, sim.hata);
  const r = satirlar(sim);
  assert.equal(r.length, 5);
  for (const s of r) {
    assert.equal(s.kcs_marj, 'bilinmiyor');
    assert.equal(s.kcs_pazar, 'bilinmiyor');
    assert.notEqual(s.kcs_adayi, 'evet');
  }
});

test('R002 §CC1: Places öğesine kişi alanı karışsa da Sheets satırında yalnız işletme sütunları + kcs_*', () => {
  const ek = { 'Person name': 'Örnek Kişi', 'person email address': 'ornek.kisi@example.com', LinkedIn: 'x' };
  const sim = kos(hazirla(oku(), 'diş kliniği'), { cevapla: IKI_SAYFA(ek) });
  assert.equal(sim.hata, null, sim.hata);
  for (const s of satirlar(sim)) {
    for (const k of Object.keys(s)) assert.ok(ISLETME.includes(k) || KCS.includes(k), `kişi/izinsiz sütun: ${k}`);
  }
  assert.doesNotMatch(JSON.stringify(satirlar(sim)), /@|Örnek Kişi/);
});

test('R002 iki düğümde aynı kod; Kaynak İzi notu ve alıntılar ham satırda birebir (ham klasör varsa)', (t) => {
  const w = oku();
  const [a, b] = R002.map((ad) => dugum(w, ad));
  assert.equal(a.parameters.jsCode, b.parameters.jsCode);
  assert.equal(a.type, 'n8n-nodes-base.code');
  assert.match(a.notes, /^DERS DIŞI DÜĞÜM · R002 .*hdeDjMxG 02-ALTYAZI-ASR-SES\.txt:120/);
  const SM = '/Users/thereader/Documents/$/Masters/strategic-marketing/Live-Captions&Screens/Strategic Marketing';
  const yer1 = path.join(SM, '(05) 4 - Get Your First Client in 24-48 Hours', '(01) How To Get Your First Client',
    '(01) How To Get Your First Cleint', '(01) Exactly What To Look For In Your First Clients', '02-ALTYAZI-ASR-SES.txt');
  const yer2 = path.join(SM, '(13) (Old) Learn The Basics', '(01) Learn The Basics & Prepare For 1st Client',
    '(01) Learn The Basics & Prepare For 1st Client', '(02) How to pick winning businesses to partner with (and avoid the losers)',
    '02-ALTYAZI-ASR-SES.txt');
  if (!fs.existsSync(yer1) || !fs.existsSync(yer2)) { t.diagnostic('ham ders yok: yalnız biçim sınandı'); return; }
  const h1 = fs.readFileSync(yer1, 'utf8').split('\n');
  const h2 = fs.readFileSync(yer2, 'utf8').split('\n');
  const alinti = [
    [h1, 120, "But these are three things you're going to determine from the get go."],
    [h1, 122, "You're going to filter the businesses online."],
    [h1, 89, 'credibility and the testimonials'],
    [h1, 100, 'large enough total addressable market'],
    [h1, 108, 'moderate to high margins'],
    [h1, 91, 'They have happy customers.'],
    [h2, 36, 'home service providers'],
    [h2, 64, 'You need to avoid restaurants.'],
  ];
  for (const [h, n, s] of alinti) assert.ok((h[n - 1] || '').includes(s), `:${n} «${s}» yok`);
  for (const s of ["«But these are three things you're going to determine from the get go.»", "«You're going to filter the businesses online.»", '«They have happy customers.»']) {
    assert.ok(a.parameters.jsCode.includes(s) || a.notes.includes(s), `kodda/notta alıntı yok: ${s}`);
  }
});

// ---------------------------------------------------------------------------------------------- kırmızı örnekler
test('KIRMIZI R002: süzgeç kapalı → kcs_* sütunları yazılmaz (kapı yakalar)', () => {
  const w = hazirla(oku(), 'diş kliniği');
  for (const ad of R002) dugum(w, ad).disabled = true;
  const sim = kos(w, { cevapla: IKI_SAYFA() });
  assert.equal(sim.hata, null);
  assert.ok(satirlar(sim).every((s) => !('kcs_adayi' in s)));
});

test('KIRMIZI R002: beyaz liste yerine tüm alanları kopyalayan süzgeç → kişi alanı Sheets\'e sızar (kapı yakalar)', () => {
  const w = kodDegis(hazirla(oku(), 'diş kliniği'), 'for (const k of IZINLI) if (k in j) satir[k] = j[k];', 'Object.assign(satir, j);');
  const sim = kos(w, { cevapla: IKI_SAYFA({ 'Person name': 'Örnek Kişi' }) });
  assert.equal(sim.hata, null);
  assert.ok(satirlar(sim).some((s) => 'Person name' in s), 'mutant sızdırmalıydı');
});

test('KIRMIZI R002: aday olmayanı ATAN süzgeç → satır sayısı düşer (DKS §CK1 kapısı yakalar)', () => {
  const w = kodDegis(hazirla(oku(), 'diş kliniği'), 'return $input.all().map(', 'return $input.all().filter((it) => (it.json.rating ?? 0) >= ESIK_PUAN).map(');
  const sim = kos(w, { cevapla: IKI_SAYFA() });
  assert.equal(sim.hata, null);
  assert.notEqual(satirlar(sim).length, 27);
});

test('KIRMIZI R002: eşik 3.0\'a kayarsa 3.2 puanlı işletme aday olur (kapı yakalar)', () => {
  const w = kodDegis(hazirla(oku(), 'diş kliniği'), 'const ESIK_PUAN = 4.0;', 'const ESIK_PUAN = 3.0;');
  const sim = kos(w, { cevapla: IKI_SAYFA() });
  assert.ok(satirlar(sim).some((s) => s.rating === 3.2 && s.kcs_adayi === 'evet'));
});

// ------------------------------------------------------------- B1 (denetçi PR #182 @27427c21: iki yaşayan mutant)
test('R002 söz başı: gömülü alt dize marj sayılmaz (liverpool ≠ pool · nescafe ≠ cafe · karşı örnek: "pool cleaner" evet)', () => {
  const marj = (q) => {
    const sim = kos(hazirla(oku(), q), { cevapla: TEK_AZ });
    assert.equal(sim.hata, null, sim.hata);
    return [...new Set(satirlar(sim).map((s) => s.kcs_marj))];
  };
  assert.deepEqual(marj('liverpool muhasebe'), ['bilinmiyor'], 'liverpool → pool eşleşmemeli');
  assert.deepEqual(marj('nescafe bayisi'), ['bilinmiyor'], 'nescafe → cafe eşleşmemeli');
  assert.deepEqual(marj('pool cleaner'), ['evet']);
  assert.deepEqual(marj('Kadıköy cafe'), ['hayır'], 'söz başında cafe → hayır');
});

test('R002 sınır puanı: rating tam 4.0 → kredibilite evet (≥, > değil); 3.99 → hayır', () => {
  const sim = kos(hazirla(oku(), 'diş kliniği'), {
    cevapla: (d) => (d === 'Get Coordinates' ? GEOCODE : { places: [4.0, 3.99].map((r, i) => ({ ...yer(i), rating: r })) }),
  });
  assert.equal(sim.hata, null, sim.hata);
  const r = Object.fromEntries(satirlar(sim).map((s) => [s.rating, s.kcs_kredibilite]));
  assert.equal(r[4], 'evet');
  assert.equal(r[3.99], 'hayır');
});

test('R002 öncelik ve katlama: düşük marj sözü yükseği ezer ("kahve ve yoga" → hayır); "Çatı ustası" (ı) → evet', () => {
  const marj = (q) => [...new Set(satirlar(kos(hazirla(oku(), q), { cevapla: TEK_AZ })).map((s) => s.kcs_marj))];
  assert.deepEqual(marj('kahve ve yoga'), ['hayır']);
  assert.deepEqual(marj('yoga ve kahve'), ['hayır'], 'sıra fark etmemeli');
  assert.deepEqual(marj('Çatı ustası'), ['evet']);
  assert.deepEqual(marj('ÇATI USTASI'), ['evet']);
});

test('B4 credential: dosyada tam 6 yalnız-adlı başvuru (değer 0) ve her biri notta hesap + bağlayanla yazılı', () => {
  const w = oku();
  const bas = w.nodes.flatMap((n) => Object.values(n.credentials || {}).map((c) => [n.name, c]));
  assert.equal(bas.length, 6);
  for (const [, c] of bas) assert.deepEqual(Object.keys(c), ['name'], 'credential kimliği/değeri dosyada');
  const not = w.nodes.find((n) => n.name === 'Not · ders ve kurallar').parameters.content;
  for (const ad of new Set(bas.map(([, c]) => c.name))) assert.ok(not.includes(ad), `notta yok: ${ad}`);
  assert.match(not, /m1 c1/);
  assert.match(not, /m1 c2/);
});
