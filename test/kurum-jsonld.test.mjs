// Kurum JSON-LD: PCS Yazılım (şirket) ↔ Recla (ürün ve marka) ayrımı, her sayfada aynı düğüm.
//
// Neden (25 Eyl 2026, GEO düzeltme listesi D6; GEO Robotu'nun Teknik robotu): #kurum düğümü "name": "Recla",
// "legalName": "PCS Yazılım Organizasyon Limited Şirketi" diyordu; yapay zekâ Recla'yı şirket sanıyordu. Kullanıcı (25 Eyl):
// şirket PCS Yazılım Organizasyon Limited Şirketi, Recla onun ürünü. Sitenin kendi cümleleri de böyle ayırır: /hakkimizda
// "Recla, … bir SaaS ürünüdür" · "Recla.app, PCS Yazılım Organizasyon Ltd. Şti. tüzel kişiliği altında çalışır." (29 Eyl K59c)
// /iletisim "Recla: Instagram: @recla.app" · "PCS Yazılım kurumsal: LinkedIn".
// Kural: #kurum = Organization (PCS Yazılım, kaşe alanları), içinde Brand #marka (Recla, logo, marka hesabı); hizmet düğümü
// provider=#kurum, brand=#marka; WebSite adı Recla, yayıncısı #kurum. Her {"@id": …} başvurusu aynı sayfada tanımlı düğüme gider.
// knowsAbout değerlerinin her biri sitede GÖRÜNEN bir cümleye dayanır (XJUqWH34 02-ALTYAZI-ASR-SES.txt:15 "I don't recommend
// any of you pretend that something is implemented when it isn't."). Ders: 01M2JG0GSFXP8C8MCFX5BVW9QR kareler-ocr.jsonl:9564
// "structured data (JSON-LD) present for the site's core entities (Organization, Product/Service, FAQ where applicable)".
// Bilinen istisna yok: robots/hareket/index.html #71 birleştikten sonra kur_hareket.py ile yeniden basıldı (ld_kurum()), kurala girdi.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { k22Eski, k22Yeni } from './_ka22.mjs';

const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const KURUM = 'https://recla.app/#kurum';
const MARKA = 'https://recla.app/#marka';
const PCS_LOGO = 'https://recla.app/public/pcs-yazilim-logo-150.jpg';
const SAYFALAR = ['index.html', 'yatirimci.html', 'robots.html', 'hakkimizda.html', 'iletisim.html', 'kosullar.html',
  'gizlilik.html', 'kvkk.html', 'randevu.html', 'developers.html', 'unsubscribe.html', 'vaka/danismanlik-gorunurluk/index.html', 'robots/kadro/index.html', 'robots/hareket/index.html',
  ...['organizasyon', 'site', 'satis', 'kurulum', 'musteri-bulma'].map((a) => `robots/${a}/log/index.html`)];
const ISTISNA = {};
// knowsAbout → [sayfa, sitede görünen cümle]. Değer yalnız cümlesi görünür metinde varsa geçer.
const KAYNAK = {
  // KA22 · DKS §AK1 (12 Eki): değer değer, magician sayfada GÖRÜNEN onaylı terim (tools/kur/ka22_kurum.py ESLE · kur_ortak.KNOWS_ABOUT).
  // Kural aynı (kaynak cümle görünür metinde birebir), kaynak yeni sayfa: main'in /robots kartları magician'da /robots/sistemler ve /robots/kadro'da.
  // Landing standartı (13 Eki): ana sayfanın "Müşteri Kaçağı Teşhisi" kartı kalktı; kaynak cümle teşhisin kendi cevap sayfasında görünür.
  'Müşteri kaçağı teşhisi': ['cevap/musteri-kacagi-teshisi.html', 'Müşteri kaçağı teşhisi bu kaybın hangi adımda olduğunu on beş dakikalık bir görüşmede arar'],
  'Otuz günlük ilk proje': ['index.html', 'Otuz Günlük İlk Proje: parayı getiren tek proje'],   // ana sayfa menüsü "Nasıl başlanır" (landing standartı)
  'Müşteri bulma': ['robots/kadro.html', 'Müşteri bulma robotu kurulu'],   // önceki "Alıcı bulma"
  'Lead makinesi: doğrulanmış karar verici listesi': ['robots/sistemler.html', 'Lead makinesi kurulu Nişini ve şehrini söylersin, karşılığında doğrulanmış adresleriyle bir karar verici listesi gelir.'],
  'Yapay zekâ görünürlüğü teşhisi': ['robots/sistemler.html', 'Yapay zekâ görünürlüğü teşhisi kurulu İşletmenin yapay zekâ aramalarında anılıp anılmadığını ölçer'],
};

const VARLIK = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
const coz = (s) => s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, v) => (v[0] === '#'
  ? String.fromCodePoint(/^#x/i.test(v) ? parseInt(v.slice(2), 16) : parseInt(v.slice(1), 10)) : (VARLIK[v.toLowerCase()] ?? m)));
export const gorunur = (s) => coz(s.replace(/<script[\s>][\s\S]*?<\/script>/g, ' ').replace(/<style[\s>][\s\S]*?<\/style>/g, ' ')
  .replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ');

// Sayfadaki bütün JSON-LD blokları → düğümler (iç içe olanlar dahil), başvurular ({"@id"} tek anahtarlı nesne).
export function coz_ld(html) {
  const bloklar = [...html.matchAll(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]));
  const dugum = [], basvuru = [];
  const gez = (x) => {
    if (Array.isArray(x)) return x.forEach(gez);
    if (!x || typeof x !== 'object') return;
    const anahtar = Object.keys(x);
    if (anahtar.length === 1 && anahtar[0] === '@id') { basvuru.push(x['@id']); return; }
    if (x['@type']) dugum.push(x);
    for (const [k, v] of Object.entries(x)) if (k !== '@context') gez(v);
  };
  bloklar.forEach(gez);
  return { bloklar, dugum, basvuru };
}

export function sorunlar(ad, html, gorunen = {}) {
  const s = [];
  let ld;
  try { ld = coz_ld(html); } catch (e) { return [`${ad}: JSON-LD ayrıştırılamadı (${e.message})`]; }
  const { dugum, basvuru } = ld;
  const org = dugum.filter((n) => n['@id'] === KURUM);
  if (org.length !== 1) return [`${ad}: #kurum düğümü ${org.length} (1 olmalı)`];
  const o = org[0];
  if (o['@type'] !== 'Organization') s.push(`${ad}: #kurum türü ${o['@type']}`);
  if (o.name !== 'PCS Yazılım') s.push(`${ad}: #kurum adı "${o.name}" (şirketin adı PCS Yazılım; Recla markadır)`);
  if (o.legalName !== 'PCS Yazılım Organizasyon Limited Şirketi') s.push(`${ad}: legalName "${o.legalName}"`);
  for (const k of ['taxID', 'address', 'foundingDate', 'founder']) if (!o[k]) s.push(`${ad}: #kurum ${k} yok`);
  // C6 (1 Eki): ders nbjnnQSi 02-ALTYAZI-ASR-SES.txt:11 "organization schema with name, URL, and logo" → logo şart; ama yalnız
  // şirketin kendi logosu (Instagram @pcssoft profil fotoğrafı, 150×150, recla.app/public'te; kur_ortak.KURUM_LOGO). Recla işareti şirkete yazılırsa yine kırmızı.
  if (!o.logo) s.push(`${ad}: #kurum logo yok (şirketin kendi logosu ${PCS_LOGO} olmalı)`);
  else if (o.logo !== PCS_LOGO) s.push(`${ad}: logo şirkete yazılmış ama şirketin değil ("${o.logo}"; Recla işareti marka düğümünde durur)`);
  const b = o.brand;
  if (!b || b['@type'] !== 'Brand' || b['@id'] !== MARKA || b.name !== 'Recla' || b.url !== 'https://recla.app/') {
    s.push(`${ad}: #kurum içinde Brand #marka (Recla) yok ya da eksik`);
  }
  const ig = (x) => (x || []).some((u) => /instagram\.com\/recla\.app/.test(u));
  const li = (x) => (x || []).some((u) => /linkedin\.com\/company\/pcssoft/.test(u));
  if (ig(o.sameAs)) s.push(`${ad}: Recla'nın Instagram hesabı şirkete yazılmış`);
  if (!li(o.sameAs)) s.push(`${ad}: şirketin LinkedIn hesabı #kurum'da yok`);
  if (b && (li(b.sameAs) || !ig(b.sameAs))) s.push(`${ad}: marka hesabı yanlış (Instagram markanın, LinkedIn şirketin)`);
  // 29 Eyl (Bağlantı robotu): X @ReclaStrategic markanın hesabıdır; şirkete yazılmaz, markada eksik olmaz. KA22 · DKS §AK3 (12 Eki):
  // ayrı salt okur ölçüm 7bfa4419 GEÇTİ (plan-anlik/20261012-KA22-PR/RECLASTRATEGIC-OLCUM.md: açılıyor · ad "Recla" · bağlantı recla.app/robots).
  const xh = (x) => (x || []).some((u) => /x\.com\/ReclaStrategic/.test(u));
  if (xh(o.sameAs)) s.push(`${ad}: Recla'nın X hesabı şirkete yazılmış`);
  if (b && !xh(b.sameAs)) s.push(`${ad}: markanın X hesabı (@ReclaStrategic) #marka sameAs'te yok`);
  // AK2: sayfada tek kurum beyanı; #marka yalnız #kurum içindeki Brand.
  if (dugum.some((n) => n['@id'] === MARKA && n['@type'] !== 'Brand')) s.push(`${ad}: #marka Brand değil (ayrı kurum beyanı)`);
  if (dugum.some((n) => n['@type'] === 'Organization' && n.name === 'Recla')) s.push(`${ad}: "Recla" adlı Organization düğümü var`);
  for (const k of o.knowsAbout || []) {
    const kaynak = KAYNAK[k];
    if (!kaynak) { s.push(`${ad}: knowsAbout "${k}" için sitede görünen kaynak cümle tanımlı değil`); continue; }
    const metin = gorunen[kaynak[0]];
    if (metin !== undefined && !metin.includes(kaynak[1])) s.push(`${ad}: knowsAbout "${k}" kaynağı ${kaynak[0]} görünür metninde yok`);
  }
  for (const n of dugum.filter((x) => x['@type'] === 'Service')) {
    if (n.provider?.['@id'] !== KURUM) s.push(`${ad}: Service provider #kurum değil`);
    if (n.brand?.['@id'] !== MARKA) s.push(`${ad}: Service brand #marka değil`);
  }
  for (const n of dugum.filter((x) => x['@type'] === 'WebSite')) {
    if (n.name !== 'Recla') s.push(`${ad}: WebSite adı "${n.name}"`);
    if (n.publisher && n.publisher['@id'] !== KURUM) s.push(`${ad}: WebSite yayıncısı #kurum değil`);
  }
  const tanimli = new Set(dugum.map((n) => n['@id']).filter(Boolean));
  for (const r of new Set(basvuru)) if (!tanimli.has(r)) s.push(`${ad}: başvuru ${r} bu sayfada tanımlı değil`);
  return s;
}

const oku = (f) => readFileSync(path.join(KOK, k22Yeni(f)), 'utf8');
const GORUNEN = Object.fromEntries([...new Set(Object.values(KAYNAK).map((k) => k[0]))].map((f) => [f, gorunur(oku(f))]));

test('her sayfada #kurum = PCS Yazılım (Organization), içinde #marka = Recla (Brand); başvurular çözülür', () => {
  const eksik = SAYFALAR.filter((f) => !existsSync(path.join(KOK, k22Yeni(f))));
  assert.deepEqual(eksik, [], 'sayfa dosyası yok');
  assert.deepEqual(SAYFALAR.flatMap((f) => sorunlar(f, oku(f), GORUNEN)), []);
});

test('knowsAbout: her değerin kaynak cümlesi sitede görünür (tanımlı olmayan değer durur)', () => {
  const o = coz_ld(oku('index.html')).dugum.find((n) => n['@id'] === KURUM);
  assert.ok(o.knowsAbout.length >= 1);
  for (const k of o.knowsAbout) {
    assert.ok(KAYNAK[k], `"${k}" için kaynak tanımı yok`);
    assert.ok(GORUNEN[KAYNAK[k][0]].includes(KAYNAK[k][1]), `"${k}": "${KAYNAK[k][1]}" ${KAYNAK[k][0]} görünür metninde yok`);
  }
});

test('istisna hâlâ gerekli mi (tanı; düşürmez)', (t) => {
  for (const [f, neden] of Object.entries(ISTISNA)) {
    if (!existsSync(path.join(KOK, k22Yeni(f)))) { t.diagnostic(`${f}: dosya yok`); continue; }
    const s = sorunlar(f, oku(f), GORUNEN);
    t.diagnostic(s.length ? `${f}: ${s.length} sorun (${s[0]}) · ${neden}` : `${f}: hizalandı, istisna kaldırılabilir`);
  }
});

// ——— kırmızı örnekler: her biri tek kusur taşır ve kendi sebebiyle durur ———
const temiz = () => JSON.parse(JSON.stringify(coz_ld(oku('index.html')).bloklar[0]));
const sar = (ld) => `<script type="application/ld+json">${JSON.stringify(ld)}</script>`;
const kurumu = (ld) => ld['@graph'].find((n) => n['@id'] === KURUM);

test('yeşil: bugünkü ana sayfa bloğu geçer', () => {
  assert.deepEqual(sorunlar('temiz', sar(temiz()), GORUNEN), []);
});

test('kırmızı: eski birleşik düğüm ("name": "Recla", markasız, logolu, iki hesap şirkette) durur', () => {
  const ld = temiz(); const o = kurumu(ld);
  o.name = 'Recla'; delete o.brand; o.logo = 'https://recla.app/icon.svg';
  o.sameAs = ['https://www.instagram.com/recla.app/', 'https://www.linkedin.com/company/pcssoft/'];
  for (const n of ld['@graph']) if (n['@type'] === 'Service') delete n.brand;
  const s = sorunlar('eski', sar(ld), GORUNEN).join(' | ');
  for (const beklenen of ['adı "Recla"', 'Brand #marka', 'logo şirkete', 'Instagram hesabı şirkete', '"Recla" adlı Organization', 'Service brand']) {
    assert.ok(s.includes(beklenen), `"${beklenen}" yakalanmadı: ${s}`);
  }
});

test('kırmızı: #kurum logosuz durur (C6 · nbjnnQSi :11 "name, URL, and logo")', () => {
  const ld = temiz(); delete kurumu(ld).logo;
  assert.deepEqual(sorunlar('logosuz', sar(ld), GORUNEN), ['logosuz: #kurum logo yok (şirketin kendi logosu https://recla.app/public/pcs-yazilim-logo-150.jpg olmalı)']);
});

test('kırmızı: X hesabı markadan düşer ya da şirkete yazılırsa durur', () => {
  const ld = temiz(); const o = kurumu(ld);
  o.brand.sameAs = o.brand.sameAs.filter((u) => !u.includes('x.com'));
  o.sameAs = [...o.sameAs, 'https://x.com/ReclaStrategic'];
  const s = sorunlar('x', sar(ld), GORUNEN).join(' | ');
  for (const beklenen of ['X hesabı şirkete', '#marka sameAs\'te yok']) assert.ok(s.includes(beklenen), `"${beklenen}" yakalanmadı: ${s}`);
});

test('kırmızı (AK2): ana sayfaya ayrı Organization #marka bloğu (X kalıbı) eklenirse durur', () => {
  const ayri = { '@context': 'https://schema.org', '@type': 'Organization', '@id': MARKA, name: 'Recla', url: 'https://recla.app/' };
  assert.deepEqual(sorunlar('iki', sar(ayri) + sar(temiz()), GORUNEN), ['iki: #marka Brand değil (ayrı kurum beyanı)', 'iki: "Recla" adlı Organization düğümü var']);
});

test('kırmızı: görünür kaynağı olmayan knowsAbout ("Pazarlama teşhisi ve dijital pazarlama kurulumu") durur', () => {
  const ld = temiz(); kurumu(ld).knowsAbout.push('Pazarlama teşhisi ve dijital pazarlama kurulumu');
  assert.deepEqual(sorunlar('ka', sar(ld), GORUNEN), ['ka: knowsAbout "Pazarlama teşhisi ve dijital pazarlama kurulumu" için sitede görünen kaynak cümle tanımlı değil']);
});

test('kırmızı: kaynak cümlesi görünür metinden düşen knowsAbout durur', () => {
  const g = { ...GORUNEN, 'robots/sistemler.html': GORUNEN['robots/sistemler.html'].replace('Lead makinesi kurulu', 'Lead makinesi inşa ediliyor') };
  assert.deepEqual(sorunlar('kd', sar(temiz()), g), ['kd: knowsAbout "Lead makinesi: doğrulanmış karar verici listesi" kaynağı robots/sistemler.html görünür metninde yok']);
});

test('kırmızı: sayfada tanımlı olmayan düğüme başvuru ve bozuk JSON-LD durur', () => {
  const ld = temiz(); ld['@graph'].push({ '@type': 'WebPage', '@id': 'https://recla.app/x#sayfa', about: { '@id': 'https://recla.app/#yok' } });
  assert.deepEqual(sorunlar('b', sar(ld), GORUNEN), ['b: başvuru https://recla.app/#yok bu sayfada tanımlı değil']);
  assert.match(sorunlar('j', '<script type="application/ld+json">{"@graph": [</script>', GORUNEN)[0], /JSON-LD ayrıştırılamadı/);
});
