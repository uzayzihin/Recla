// =============================================================================
// S hat n8n döngüleri — A325 SEO Title & Outline Generator · A326 Fix-Until-Green · A294 Speed Monitoring.
//   node --test test/s-donguler.test.mjs
//
// Neden (19 Eki, fiş 20261019-1012 · DKS-KUYRUK #58 a): üç döngü n8n'de PASİF kurulur; uzman kuralı "her döngüde
// tavan + durma ölçütü" (AI Graph Engineering 00-ALTYAZI-yerel.vtt:1885-1888 · :2440). Bu test:
//   1) döngü kuralı denetçisi (test/s-dongu-kurali.mjs) üç akışta KUSUR 0 · kırmızı örnekler: tavansız döngü,
//      çıkışsız döngü, tavan 99, koşu sınırı silinmiş, Limit yok, AKTİF zamanlayıcı, token tavanı yok, kimlikli credential → RET
//   2) kuru koşu (test/s-dongu-sim.mjs, ağ 0): model / PageSpeed / Data Table cevapları PİNLİ, TÜRETİLMİŞ örnektir.
// =============================================================================
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { oku } from './n8n-taklit.mjs';
import { donguDenetle, IZINLI_HOST } from './s-dongu-kurali.mjs';
import { kos } from './s-dongu-sim.mjs';

const DOSYA = ['s-seo-title-outline.json', 's-fix-until-green.json', 's-speed-monitor.json'];
const kopya = (x) => JSON.parse(JSON.stringify(x));
const dugum = (wf, ad) => wf.nodes.find((n) => n.name === ad);

// ── 1 · döngü kuralı ──────────────────────────────────────────────────────────────────────────────
for (const f of DOSYA) {
  test(`${f}: her döngüde tavan + durma ölçütü · PASİF · token/süre sınırı · credential yalnız adla (kusur 0)`, () => {
    const { kusurlar, donguler } = donguDenetle(oku(f));
    assert.deepEqual(kusurlar, [], `\n  ${kusurlar.join('\n  ')}\n`);
    assert.ok(donguler.length >= 1, `${f}: döngü bulunamadı (denetçi boş geçmemeli)`);
  });
  test(`${f}: her düğümde Kaynak İzi notu (dosya:satır)`, () => {
    // dosya.uzantı:satır — çıplak ':5' yetmez
    for (const n of oku(f).nodes) assert.match(n.notes || '', /\.(vtt|txt|jsonl|tsv|md):\d+/, `${n.name}: Kaynak İzi notu yok (dosya.uzantı:satır)`);
  });
}

test('döngü türleri grafikten bulunur: A325 geri bağlantı · A326 kendini çağırma · A294 öğe döngüsü', () => {
  const t = (f) => donguDenetle(oku(f)).donguler.map((d) => d.tur).sort();
  assert.deepEqual(t('s-seo-title-outline.json'), ['geri']);
  assert.deepEqual(t('s-fix-until-green.json'), ['kendini-cagirma']);
  assert.deepEqual(t('s-speed-monitor.json'), ['oge']);
});

const kirmizi = (ad, f, boz, beklenen) => test(`kırmızı örnek · ${ad} → RET`, () => {
  const wf = kopya(oku(f));
  boz(wf);
  const { kusurlar } = donguDenetle(wf);
  assert.ok(kusurlar.some((k) => beklenen.test(k)), `beklenen kusur yok (${beklenen}); bulunan:\n  ${kusurlar.join('\n  ')}`);
});

kirmizi('A325 tavansız döngü (Config tavan_tur silindi)', 's-seo-title-outline.json', (wf) => {
  const a = dugum(wf, 'Config - Scoring Weights').parameters.assignments;
  a.assignments = a.assignments.filter((x) => x.name !== 'tavan_tur');
}, /tavan alanı hiçbir Set/);
kirmizi('A325 tavan 99', 's-seo-title-outline.json', (wf) => {
  dugum(wf, 'Config - Scoring Weights').parameters.assignments.assignments.find((x) => x.name === 'tavan_tur').value = 99;
}, /tavan_tur = 99/);
kirmizi('A325 tavan ifade (sabit değil)', 's-seo-title-outline.json', (wf) => {
  dugum(wf, 'Config - Scoring Weights').parameters.assignments.assignments.find((x) => x.name === 'tavan_tur').value = '={{ $json.tavan }}';
}, /SABİT olmalı/);
kirmizi('A325 çıkışsız döngü (IF yanlış dalı da geri bağlandı)', 's-seo-title-outline.json', (wf) => {
  wf.connections['Yeniden dene?'].main[1] = [{ node: 'Koşu sınırı', type: 'main', index: 0 }];
}, /durma ölçütü yok/);
kirmizi('A325 durma ölçütü tavanı okumuyor', 's-seo-title-outline.json', (wf) => {
  const n = dugum(wf, 'Durma ölçütü');
  n.parameters.jsCode = n.parameters.jsCode.replace('const tavanDoldu = s.tur >= s.tavan_tur;', 'const tavanDoldu = false;');
}, /tavanı okumuyor/);
kirmizi('A325 koşu sınırı silindi', 's-seo-title-outline.json', (wf) => {
  dugum(wf, 'Koşu sınırı').parameters.jsCode = 'return $input.all();';
}, /koşu sınırı düğümü yok/);
kirmizi('A325 token tavanı yok', 's-seo-title-outline.json', (wf) => {
  delete dugum(wf, 'Anthropic Chat Model').parameters.options.maxTokensToSample;
}, /token tavanı/);
kirmizi('A325 kimlikli credential', 's-seo-title-outline.json', (wf) => {
  dugum(wf, 'Anthropic Chat Model').credentials.anthropicApi.id = 'abc123';
}, /yalnız ADLA/);
kirmizi('A326 Max Attempts Reached? kaldırıldı (hata hep yeniden dener)', 's-fix-until-green.json', (wf) => {
  wf.nodes = wf.nodes.filter((n) => n.name !== 'Max Attempts Reached?');
  delete wf.connections['Max Attempts Reached?'];
  wf.connections['Log Fix If Retry'].main = [[{ node: 'Prepare Retry', type: 'main', index: 0 }]];
}, /tavanı okumuyor/);
kirmizi('A326 max_deneme 50', 's-fix-until-green.json', (wf) => {
  dugum(wf, 'Config').parameters.assignments.assignments.find((x) => x.name === 'max_deneme').value = 50;
}, /max_deneme = 50/);
kirmizi('A294 Limit yok', 's-speed-monitor.json', (wf) => {
  wf.nodes = wf.nodes.filter((n) => n.name !== 'Limit');
  delete wf.connections.Limit;
  wf.connections['Sayfalar (kimlik kartı)'].main = [[{ node: 'Loop Over Items', type: 'main', index: 0 }]];
}, /koşu sınırı yok/);
kirmizi('A294 tek kod: sayfa listesi akışa gömülü (kimlik kartı yerine sabit adres)', 's-speed-monitor.json', (wf) => {
  dugum(wf, 'Sayfalar (kimlik kartı)').parameters.jsCode = 'return [{ json: { url: "https://recla.app/" } }];';
}, /sabit adres/);
kirmizi('A294 tek kod: sabit tablo kimliği', 's-speed-monitor.json', (wf) => {
  dugum(wf, 'Kimlik kartı').parameters.dataTableId = { __rl: true, mode: 'id', value: 'abc123' };
}, /sabit tablo kimliği/);
kirmizi('A294 Google arama sayfasına istek', 's-speed-monitor.json', (wf) => {
  dugum(wf, 'PageSpeed Insights').parameters.url = 'https://www.google.com/search';
}, /Google arama sayfası robotla 0/);
kirmizi('A294 izinli ağ dışı adres', 's-speed-monitor.json', (wf) => {
  dugum(wf, 'PageSpeed Insights').parameters.url = 'https://example.org/olc';
}, /izinli ağ dışı adres example.org/);
kirmizi('A294 anahtar adreste', 's-speed-monitor.json', (wf) => {
  dugum(wf, 'PageSpeed Insights').parameters.queryParameters.parameters.push({ name: 'key', value: '={{ $json.k }}' });
}, /anahtar adreste/);
kirmizi('A325 gönderim düğümü eklendi (Gmail)', 's-seo-title-outline.json', (wf) => {
  wf.nodes.push({ parameters: {}, name: 'Send a message', type: 'n8n-nodes-base.gmail', typeVersion: 2.1, position: [0, 0], notes: 'x.vtt:1' });
}, /gönderim 0 — n8n-nodes-base.gmail/);
kirmizi('A294 POST isteği', 's-speed-monitor.json', (wf) => { dugum(wf, 'PageSpeed Insights').parameters.method = 'POST'; }, /gönderim 0 — HTTP POST/);
kirmizi('A326 sabit makine yolu', 's-fix-until-green.json', (wf) => {
  dugum(wf, 'Config').parameters.assignments.assignments.find((x) => x.name === 'tablo').value = '/Users/ornek/tablo.csv';
}, /sabit makine yolu/);
kirmizi('A294 Limit 50', 's-speed-monitor.json', (wf) => { dugum(wf, 'Limit').parameters.maxItems = 50; }, /maxItems 50/);
kirmizi('A294 done çıkışı döngüye bağlı (durma yok)', 's-speed-monitor.json', (wf) => {
  wf.connections['Loop Over Items'].main[0] = [{ node: 'PageSpeed Insights', type: 'main', index: 0 }];
}, /durma ölçütü yok/);
kirmizi('A294 AKTİF zamanlayıcı', 's-speed-monitor.json', (wf) => { wf.active = true; }, /active = true/);
kirmizi('A294 süre sınırı yok', 's-speed-monitor.json', (wf) => { delete wf.settings.executionTimeout; }, /executionTimeout/);

// ── 1b · README'deki tavan iddiası = akışın kendisi (denetçi #187 B1: maxTries 2→10 mutantı yeşil kalıyordu) ──
import fs from 'node:fs';
import path from 'node:path';
const README = fs.readFileSync(path.join(path.dirname(new URL(import.meta.url).pathname), '..', 'n8n-workflows', 'README.md'), 'utf8');
const readmeSatir = (f) => README.split('\n').find((l) => l.startsWith(`| \`${f}\``)) || '';
const setDeger = (wf, alan) => wf.nodes.flatMap((n) => n.parameters?.assignments?.assignments || []).find((a) => a.name === alan)?.value;
function tavanIddiasi(f, wf) {
  const s = readmeSatir(f);
  const fark = [];
  if (!s) return ['README satırı yok'];
  const m1 = s.match(/`tavan_tur` (\d+)/); if (m1 && setDeger(wf, 'tavan_tur') !== Number(m1[1])) fark.push(`tavan_tur README ${m1[1]} ≠ akış ${setDeger(wf, 'tavan_tur')}`);
  const m2 = s.match(/`max_deneme` (\d+)/); if (m2 && setDeger(wf, 'max_deneme') !== Number(m2[1])) fark.push(`max_deneme README ${m2[1]} ≠ akış ${setDeger(wf, 'max_deneme')}`);
  const m3 = s.match(/`Limit` (\d+)/); const lim = wf.nodes.find((n) => n.type === 'n8n-nodes-base.limit');
  if (m3 && lim?.parameters?.maxItems !== Number(m3[1])) fark.push(`Limit README ${m3[1]} ≠ akış ${lim?.parameters?.maxItems}`);
  if (/yeniden deneme 0/.test(s)) for (const n of wf.nodes.filter((x) => x.type === 'n8n-nodes-base.httpRequest')) {
    if (n.retryOnFail || (n.maxTries ?? 1) > 1) fark.push(`${n.name}: README 'yeniden deneme 0', akış retryOnFail=${!!n.retryOnFail} maxTries=${n.maxTries}`);
  }
  if (!m1 && !m2 && !m3) fark.push('README satırında ölçülebilir tavan yok');
  return fark;
}
for (const f of DOSYA) {
  test(`${f}: README'deki tavan iddiası akışla aynı`, () => assert.deepEqual(tavanIddiasi(f, oku(f)), []));
}
test('kırmızı örnek · A294 maxTries 2→10 (retryOnFail açık) → README iddiası + denetçi RET', () => {
  const wf = kopya(oku('s-speed-monitor.json'));
  Object.assign(dugum(wf, 'PageSpeed Insights'), { retryOnFail: true, maxTries: 10 });
  assert.ok(tavanIddiasi('s-speed-monitor.json', wf).some((x) => /yeniden deneme 0/.test(x)));
  assert.ok(donguDenetle(wf).kusurlar.some((k) => /yeniden deneme 0 olmalı/.test(k)));
});
test('kırmızı örnek · A294 yalnız maxTries 10 (retryOnFail kapalı) → denetçi RET', () => {
  const wf = kopya(oku('s-speed-monitor.json'));
  dugum(wf, 'PageSpeed Insights').maxTries = 10;
  assert.ok(donguDenetle(wf).kusurlar.some((k) => /maxTries 10/.test(k)));
});
test('kırmızı örnek · README tavan_tur 3, akış 4 → RET', () => {
  const wf = kopya(oku('s-seo-title-outline.json'));
  dugum(wf, 'Config - Scoring Weights').parameters.assignments.assignments.find((x) => x.name === 'tavan_tur').value = 4;
  assert.deepEqual(tavanIddiasi('s-seo-title-outline.json', wf), ['tavan_tur README 3 ≠ akış 4']);
});

// ── 1d · izinli liste tek kaynak (§DR2): denetçinin aynası ⊆ Robotlar/motor/dis_istek_izinli.json hatlar.S ─────────
function izinliDosya() {
  let d = path.dirname(new URL(import.meta.url).pathname);
  for (let i = 0; i < 6; i++, d = path.dirname(d)) {
    const y = path.join(d, 'Robotlar', 'motor', 'dis_istek_izinli.json');
    if (fs.existsSync(y)) return y;
  }
  return null;
}
const IZ = izinliDosya();
const IZ_S = IZ ? JSON.parse(fs.readFileSync(IZ, 'utf8')).hatlar?.S : null;
test('izinli ağ aynası tek kaynakla aynı: IZINLI_HOST ⊆ dis_istek_izinli.json hatlar.S (§DR2)',
  { skip: !IZ ? 'Robotlar/ bu makinede yok (CI): ayna tek kaynağa yerelde sınanır' : (!IZ_S ? 'hatlar.S henüz yok (§DR2: dosyayı kapı sahibi ekler)' : false) },
  () => {
    const alan = new Set(IZ_S.alanlar || []);
    const eksik = (ayna) => [...ayna].filter((h) => !alan.has(h));
    assert.deepEqual(eksik(IZINLI_HOST), [], 'aynadaki adres hatlar.S\'de yok: önce kuyruk → hüküm → liste (§DR3)');
    assert.deepEqual(eksik(new Set([...IZINLI_HOST, 'example.org'])), ['example.org'], 'kırmızı örnek: listede olmayan adres yakalanmalı');
  });

// ── 1c · AÇILIŞ ÖN ŞARTI: form tetiği kimlik doğrulaması (denetçi #187 B3) ───────────────────────────
test('A325 · A326: form tetiği kimlik doğrulamasız → akış active:false (açılış ön şartı README\'de)', () => {
  for (const f of ['s-seo-title-outline.json', 's-fix-until-green.json']) {
    const wf = oku(f);
    const tetik = wf.nodes.filter((n) => n.type === 'n8n-nodes-base.formTrigger');
    assert.ok(tetik.length >= 1, `${f}: form tetiği yok`);
    for (const n of tetik) if (!n.parameters.authentication || n.parameters.authentication === 'none') assert.equal(wf.active, false, `${f}: auth'suz tetik + açık akış`);
  }
  assert.match(README, /AÇILIŞ ÖN ŞARTI: form tetiği kimlik doğrulaması/);
});
test('kırmızı örnek · A325 açık + form tetiği auth\'suz → AÇILIŞ ÖN ŞARTI RET', () => {
  const wf = kopya(oku('s-seo-title-outline.json'));
  wf.active = true;
  assert.ok(donguDenetle(wf).kusurlar.some((k) => /SEO Input Form: AÇILIŞ ÖN ŞARTI/.test(k)));
});
test('yeşil örnek · A326 açık + form tetiği basicAuth → AÇILIŞ ÖN ŞARTI kusuru yok (yalnız active kusuru)', () => {
  const wf = kopya(oku('s-fix-until-green.json'));
  wf.active = true;
  dugum(wf, 'Form: Soru').parameters.authentication = 'basicAuth';
  const k = donguDenetle(wf).kusurlar;
  assert.ok(!k.some((x) => /AÇILIŞ ÖN ŞARTI/.test(x)));
  assert.ok(k.some((x) => /active = true/.test(x)));
});

// ── 2 · kuru koşu: A325 ───────────────────────────────────────────────────────────────────────────
const FORM = { 'Anahtar kelime / konu': 'diş kliniği randevu otomasyonu', 'Hedef kitle': 'İstanbul diş klinikleri', 'Arama niyeti': 'bilgi', 'Başlık varyant sayısı': 3 };
const seoCevap = (puanlar) => JSON.stringify({
  varyantlar: puanlar.map((p, i) => ({ baslik: `Örnek başlık ${i + 1}`, puan: { anahtar_kelime: p[0], serp_tiklama: p[1], niyet_uyumu: p[2] }, zayif: 'örnek zayıf nokta' })),
  taslak: ['Giriş', 'Sorun', 'Çözüm', 'Sonuç'],
});
async function seoKos(sira, wfDegis) {
  const wf = kopya(oku('s-seo-title-outline.json'));
  if (wfDegis) wfDegis(wf);
  let i = 0;
  return kos(wf, { bas: 'SEO Input Form', girdi: [{ json: FORM }], taklit: { 'Claude - Generate & Score': () => sira[Math.min(i++, sira.length - 1)] } });
}

test('A325 kuru koşu: 2. turda her ölçüt ≥8 → bitti, model 2 kez, geri bildirim en zayıf ölçütü söyler', async () => {
  const r = await seoKos([seoCevap([[6, 9, 9], [5, 5, 5]]), seoCevap([[8, 9, 8], [7, 7, 7]])]);
  assert.equal(r.iz.cagri['Claude - Generate & Score'], 2);
  assert.equal(r.son[0].json.durum, 'eşik geçti');
  assert.equal(r.son[0].json.kazanan, 'Örnek başlık 1');
  assert.match(r.son[0].json.rapor, /Kazanan başlık: Örnek başlık 1/);
  assert.match(r.iz.istemler['Claude - Generate & Score'][1], /en zayıf ölçüt anahtar_kelime 6\/10/);
});
test('A325 kuru koşu: hiç geçmezse TAM 3 turda durur (tavan), 4. model çağrısı 0', async () => {
  const r = await seoKos([seoCevap([[5, 6, 7]])]);
  assert.equal(r.iz.cagri['Claude - Generate & Score'], 3);
  assert.equal(r.son[0].json.durum, 'tavan doldu — insan gözden geçirsin');
  assert.deepEqual(r.son[0].json.gecmis.map((g) => g.karar), ['yeniden', 'yeniden', 'tavan']);
});
test('A325 kuru koşu: bozuk JSON turu sayılır, döngü yine tavanda durur', async () => {
  const r = await seoKos(['bu JSON değil', seoCevap([[9, 9, 9]])]);
  assert.equal(r.iz.cagri['Claude - Generate & Score'], 2);
  assert.match(r.iz.istemler['Claude - Generate & Score'][1], /geçerli JSON gelmedi/);
  const r2 = await seoKos(['bozuk']);
  assert.equal(r2.iz.cagri['Claude - Generate & Score'], 3);
});
test('A325 kırmızı davranış: Durma ölçütü tavanı okumazsa koşu sınırı 4. turdan ÖNCE durdurur (model çağrısı 3)', async () => {
  await assert.rejects(seoKos([seoCevap([[5, 5, 5]])], (wf) => {
    const n = dugum(wf, 'Durma ölçütü');
    n.parameters.jsCode = n.parameters.jsCode.replace('const tavanDoldu = s.tur >= s.tavan_tur;', 'const tavanDoldu = false;');
  }), /koşu sınırı: tur 4 > tavan 3/);
});

// ── 3 · kuru koşu: A326 ───────────────────────────────────────────────────────────────────────────
// TÜRETİLMİŞ sipariş tablosu (gerçek veri değil); kişi alanı 'alici' modele GİTMEMELİ (§CG1)
const SATIR = [
  { siparis_no: 'S1', fiyat: 150, navlun: 12, alici: 'Örnek Kişi A' },
  { siparis_no: 'S2', fiyat: 250, navlun: 20, alici: 'Örnek Kişi B' },
  { siparis_no: 'S3', fiyat: 400, navlun: 35.5, alici: 'Örnek Kişi C' },
];
const PLAN_IYI = JSON.stringify({ filtre: [{ sutun: 'fiyat', kosul: 'gt', deger: 200 }], islem: 'sum', hedef_sutun: 'navlun' });
const PLAN_KOTU = JSON.stringify({ filtre: [{ sutun: 'price', kosul: 'gt', deger: 200 }], islem: 'sum', hedef_sutun: 'freight_value' });
async function sqlKos(sira) {
  let i = 0;
  return kos(kopya(oku('s-fix-until-green.json')), {
    bas: 'Form: Soru', girdi: [{ json: { Soru: 'fiyatı 200 üstü siparişlerin toplam navlunu', 'Tablo adı': 'siparisler' } }],
    taklit: { 'Get Real Table Schemas': () => SATIR.map((json) => ({ json })), 'Claude - Generate Query': () => sira[Math.min(i++, sira.length - 1)] },
  });
}
test('A326 kuru koşu: 1. plan bilinmeyen sütun → hata öğrenilir → 2. deneme yeşil (55.5), model 2 kez', async () => {
  const r = await sqlKos([PLAN_KOTU, PLAN_IYI]);
  assert.equal(r.iz.cagri['Claude - Generate Query'], 2);
  assert.equal(r.iz.cagri['Retry - Call Self'], 1);
  assert.equal(r.son[0].json.durum, 'yeşil');
  assert.equal(r.son[0].json.cevap, 55.5);
  assert.equal(r.son[0].json.deneme, 2);
  assert.match(r.iz.istemler['Claude - Generate Query'][1], /bilinmeyen sütun: price/);
});
test('A326 kuru koşu: hep hata → TAM 3 denemede durur, İnsana devret çıkışı, 4. model çağrısı 0', async () => {
  const r = await sqlKos([PLAN_KOTU]);
  assert.equal(r.iz.cagri['Claude - Generate Query'], 3);
  assert.equal(r.iz.cagri['Retry - Call Self'], 2);
  assert.equal(r.son[0].json.durum, 'insana_devredildi');
  assert.equal(r.son[0].json.ogrenilen.length, 3);
});
test('A326 §CG1: modele satır DEĞERİ gitmez (yalnız sütun adı + tür)', async () => {
  const r = await sqlKos([PLAN_KOTU, PLAN_IYI]);
  for (const istem of r.iz.istemler['Claude - Generate Query']) {
    assert.match(istem, /alici \(metin\)/);
    for (const s of SATIR) assert.ok(!istem.includes(s.alici) && !istem.includes(s.siparis_no), 'satır değeri modele sızdı');
  }
});
test('A326 tablo 500 satıra dayandı (kesik okuma) → model çağrısından ÖNCE DUR', async () => {
  let cagri = 0;
  await assert.rejects(kos(kopya(oku('s-fix-until-green.json')), {
    bas: 'Form: Soru', girdi: [{ json: { Soru: 'x', 'Tablo adı': 'y' } }],
    taklit: { 'Get Real Table Schemas': () => Array.from({ length: 500 }, (_, i) => ({ json: { no: i, tutar: 1 } })), 'Claude - Generate Query': () => { cagri++; return PLAN_IYI; } },
  }), /kesik okuma/);
  assert.equal(cagri, 0);
});
test('A326 kırmızı davranış: Config tavanı 9 yapılırsa koşu sınırı RET eder (özyineleme yok)', async () => {
  const wf = kopya(oku('s-fix-until-green.json'));
  dugum(wf, 'Config').parameters.assignments.assignments.find((x) => x.name === 'max_deneme').value = 9;
  await assert.rejects(kos(wf, { bas: 'Form: Soru', girdi: [{ json: { Soru: 'x', 'Tablo adı': 'y' } }], taklit: {} }), /max_deneme 1-5 dışında: 9/);
});

// ── 4 · kuru koşu: A294 ───────────────────────────────────────────────────────────────────────────
const psi = (puan) => ({ lighthouseResult: { fetchTime: '2026-10-19T06:00:00.000Z', categories: { performance: { score: puan / 100 } },
  audits: { 'largest-contentful-paint': { displayValue: '2.1 s' }, 'server-response-time': { displayValue: 'Root document took 120 ms' } } } });
// TÜRETİLMİŞ kimlik kartı satırları (Recla'nın gerçek satırları depoda değil: SONUC/kimlik-karti-recla.json)
const KART = ['https://recla.app/', 'https://recla.app/robots', 'https://recla.app/geo', 'https://recla.app/cevaplar', 'https://recla.app/vaka/recla-geo'];
async function hizKos(puanlar, wfDegis, kart) {
  const wf = kopya(oku('s-speed-monitor.json'));
  if (wfDegis) wfDegis(wf);
  const istenen = [];
  let i = 0;
  const r = await kos(wf, { bas: 'Schedule Trigger', girdi: [{ json: {} }], taklit: {
    'Kimlik kartı': () => (kart ?? KART).map((deger) => ({ json: { anahtar: 'izlenen_sayfa', deger } })),
    'PageSpeed Insights': (items) => items.map((it) => { istenen.push(it.json.url); const p = puanlar[i++]; return { json: p === null ? { error: { message: 'örnek hata' } } : psi(p) }; }),
  } });
  return { ...r, istenen };
}
test('A294 kuru koşu: 5 sayfa tek tek ölçülür, done → Haftalık özet (bant + en yavaş + ölçülemeyen)', async () => {
  const r = await hizKos([95, 55, 30, 91, null]);
  assert.equal(r.iz.cagri['PageSpeed Insights'], 5);
  assert.deepEqual(r.istenen, ['https://recla.app/', 'https://recla.app/robots', 'https://recla.app/geo', 'https://recla.app/cevaplar', 'https://recla.app/vaka/recla-geo']);
  const o = r.son[0].json;
  assert.equal(r.iz.cagri['Haftalık özet'], 1);
  assert.deepEqual([o.sayfa, o.olculen, o.olculemeyen, o.hepsi_yesil], [5, 4, 1, false]);
  assert.deepEqual(o.bantlar, { 'yeşil': 2, turuncu: 1, 'kırmızı': 1 });
  assert.deepEqual(o.en_yavas, { url: 'https://recla.app/geo', puan: 30 });
});
test('A294 kuru koşu: hepsi ≥90 → hepsi_yesil', async () => {
  const r = await hizKos([90, 92, 99, 95, 91]);
  assert.equal(r.son[0].json.hepsi_yesil, true);
});
test('A294 kırmızı davranış: kimlik kartında 8 sayfa olsa da Limit 5 ölçer (istek tavanı); tekrar ve https olmayan satır atılır', async () => {
  const sekiz = Array.from({ length: 8 }, (_, i) => `https://ornek-${i}.example/`);
  const r = await hizKos(Array(8).fill(90), null, ['https://www.google.com/search', 'https://ornek.example/?e=kisi@example.com', ...sekiz, 'https://ornek-0.example/', 'ftp://x.example/', '']);
  assert.ok(!r.istenen.some((u) => /google\.|\?/.test(u)), 'google ya da sorgulu adres istendi');
  assert.equal(r.iz.cagri['PageSpeed Insights'], 5);
});
test('A294 kimlik kartı boş → PageSpeed isteği 0, özet yok', async () => {
  const r = await hizKos([], null, []);
  assert.equal(r.iz.cagri['PageSpeed Insights'] ?? 0, 0);
  assert.equal(r.iz.cagri['Haftalık özet'] ?? 0, 0);
});
test('A294 SWP #11 kapısı: 429 → DUR, kalan sayfalara istek yok', async () => {
  const wf = kopya(oku('s-speed-monitor.json'));
  let n = 0;
  await assert.rejects(kos(wf, { bas: 'Schedule Trigger', girdi: [{ json: {} }], taklit: {
    'Kimlik kartı': () => KART.map((deger) => ({ json: { deger } })),
    'PageSpeed Insights': () => { n++; return [{ json: n === 2 ? { error: { message: 'Too Many Requests', httpCode: '429' } } : psi(95) }]; },
  } }), /PageSpeed 403\/429: DUR/);
  assert.equal(n, 2);
});
test('A294 SWP #11 dikkat listesi: puan < 80 ya da LCP > 2,5 sn', async () => {
  const r = await hizKos([95, 79, 92, 91, 99]);
  assert.deepEqual(r.son[0].json.dikkat.map((d) => d.url), ['https://recla.app/robots']);
});
test('A294 PASİF + tek kod: zamanlayıcı var ama active=false; anahtar başlıkta (credential adı), adres ve iş ortağı sayfası akışta 0', () => {
  const wf = oku('s-speed-monitor.json');
  assert.equal(wf.active, false);
  assert.ok(wf.nodes.some((n) => n.type === 'n8n-nodes-base.scheduleTrigger'));
  const h = dugum(wf, 'PageSpeed Insights');
  assert.deepEqual(h.credentials, { httpHeaderAuth: { name: 'PageSpeed Insights API (X-Goog-Api-Key)' } });
  assert.equal(h.retryOnFail ?? false, false, 'SWP #11: yeniden deneme 0');
  assert.ok(!/key=|AIza|recla\.app/.test(JSON.stringify(wf)), 'anahtar ya da iş ortağı adresi akışta olmamalı');
});
