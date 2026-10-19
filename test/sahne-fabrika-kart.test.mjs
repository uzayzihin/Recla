// /sahne/fabrika kartı = artifact özeti + tıkla-aç çekmece (tools/robot/sahne_kart.py · KİKS §DN · DN6 · §EA).
//
// Neden: The Reader 19 Eki "sahnede de artifactteki gibi yazmiyor … karta tiklayinca acilan detay karti zaten yok". Kart yüzü iş metninin
// ilk cümlesi, "Robot ayrıntısı" /robots'taki bileşenin aynısını açar; içerik §DN süzgecinden (kamu_kart.py) geçer. Bu sınama yayımlanan
// dosyaları ölçer; kırmızı örnekler: kaynak kimliği · yarım cümle · elle yazılmış yüz · para tablosu · gezgin imzası → kırmızı.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const oku = (y) => readFileSync(path.join(KOK, y), 'utf8');
// kaynak kimliği: 8 harf biçimi (büyük + küçük + rakam) · ders haritasındaki rakamsız kimlikler (tools/kur/gizlilik-rakamsiz-kimlik.json) · 26 harf biçimi
const RAKAMSIZ = new Set(JSON.parse(readFileSync(path.join(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), 'tools/kur/gizlilik-rakamsiz-kimlik.json'), 'utf8')));
const KIMLIK = { exec: (t) => (t.match(/(?<![A-Za-z0-9])(?=[A-Za-z0-9]{0,7}[A-Z])(?=[A-Za-z0-9]{0,7}[a-z])(?=[A-Za-z0-9]{0,7}\d)[A-Za-z0-9]{8}(?![A-Za-z0-9])/)
  || (t.match(/(?<![A-Za-z0-9])[A-Za-z]{8}(?![A-Za-z0-9])/g) || []).filter((w) => RAKAMSIZ.has(w)).map((w) => [w])[0]
  || t.match(/(?<![A-Za-z0-9])(?=[0-9A-Z]{0,25}\d)(?=[0-9A-Z]{0,25}[A-Z])[0-9A-Z]{26}(?![A-Za-z0-9])/)) };
const YARA = /\S\s{2,}\S|\s[,.;:](?:\s|$)|\(\s*\)/;
// §ER1 kaynak iç ad listesi (kapının tek yeri: tools/robot/kaynak-ic-ad.json); ad_bekleyen = SM yazımını bekleyen TAM kart adı
// §EV · §EY: askıdaki kart kamu kartı olarak yayımlanmaz (liste tek yerde: tools/robot/kart-aski.json)
const ASKI = JSON.parse(readFileSync(path.join(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), 'tools/robot/kart-aski.json'), 'utf8')).aski;
const IC = JSON.parse(readFileSync(path.join(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), 'tools/robot/kaynak-ic-ad.json'), 'utf8'));
const IC_RE = new RegExp('(?<![a-z0-9])(?:' + IC.ad.slice().sort((a, b) => b.length - a.length).map((a) => a.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/ /g, '[\\s-]+')).join('|') + ')(?![a-z0-9])', 'i');

// yayımlanan sahne kart dosyalarını ölçer; sorun listesi döner (boş = yeşil)
function sorun(kart, yuz, sayfa, betik) {
  const s = [];
  const kalem = JSON.parse(oku('assets/sahne-fabrika/hat.json')).kalem.map((k) => k[0]);
  if (yuz.yuz.length !== kalem.length || yuz.cekmece.length !== kalem.length) s.push('yüz dizisi kalem sayısı değil');
  const by = Object.fromEntries(kart.robotlar.map((r) => [r.id, r]));
  kalem.forEach((id, i) => {
    if ((yuz.cekmece[i] === 1) !== Boolean(by[id])) s.push(`${id} çekmece bayrağı karttan değil`);
    const t = yuz.yuz[i];
    if (t && !(by[id] && by[id].is.startsWith(t))) s.push(`${id} yüz iş metninden değil`);
    if (t && YARA.test(t)) s.push(`${id} yüzde yarım cümle`);
  });
  for (const r of kart.robotlar) {
    if (ASKI[r.id]) s.push(`${r.id} askıda ama kamu verisinde (§EY)`);
    if (JSON.stringify(r).includes('ölçülmedi')) s.push(`${r.id} 'ölçülmedi' (§EY7)`);
    if (r.kaynak && r.kaynak.length) s.push(`${r.id} kaynak izi`);
    if ('para' in r) s.push(`${r.id} para yapısı`);
    if (YARA.test(r.is || '')) s.push(`${r.id} iş alanında yarım cümle`);
    const duz = JSON.stringify(r).replace(/"(?:id|tur|log_tarih)":"[^"]*"/g, '');
    const k = KIMLIK.exec(duz);
    if (k) s.push(`${r.id} görünür kaynak kimliği ${k[0].slice(0, 3)}…`);
    if (/(^|[^a-zçğıöşü])uzman/i.test(duz)) s.push(`${r.id} 'uzman'`);
    if (/(^|[^a-zçğıöşü])ders([^a-zçğıöşü]|$)/i.test(duz)) s.push(`${r.id} 'ders'`);
    const icsiz = JSON.stringify({ ...r, ad: IC.ad_bekleyen[r.id] === r.ad ? '' : r.ad, esleme: { ...(r.esleme || {}), karsi: ((r.esleme || {}).karsi || []).filter((x) => IC.ad_bekleyen[x.id] !== x.ad) } });
    if (IC_RE.test(icsiz)) s.push(`${r.id} kaynak iç adı (§ER1)`);
  }
  for (const iz of ['id="kart-is"', 'id="kart-ac"', 'id="sahne-cekmece"', 'class="kart-cekmece" id="cekmece"', 'src="/assets/sahne-fabrika/kart-cekmece.js"']) {
    if (sayfa.split(iz).length !== 2) s.push(`sayfada ${iz} tek değil`);
  }
  if (/<aside class="cekmece"/.test(sayfa)) s.push('sayfada /app gezgin imzası');
  if (/para-tablo"\)|Kaynak izi/.test(betik)) s.push('betikte para tablosu ya da kaynak izi');
  if (!betik.includes('_cizBos')) s.push('betikte boş satır katmanı yok (§ER2 · alan boşsa satır çizilmez)');
  yuz.yuz.forEach((t, i) => { if (t && IC_RE.test(t)) s.push(`yüz ${i} kaynak iç adı`); });
  return s;
}

const GERCEK = () => [JSON.parse(oku('assets/sahne-fabrika/sahne-kart.json')), JSON.parse(oku('assets/sahne-fabrika/sahne-kart-yuz.json')),
  oku('sahne/fabrika/index.html'), oku('assets/sahne-fabrika/kart-cekmece.js')];

test('sahne_kart --sina: kırmızı örnekler durur, gerçek veri geçer', () => {
  const r = spawnSync('python3', ['tools/robot/sahne_kart.py', '--sina'], { cwd: KOK, encoding: 'utf8', timeout: 120000 });
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stderr, /GEÇTİ/);
});

test('sahne_kart: basılı dosyalar araçla aynı (elle düzenleme 0, yeniden koşu değişiklik 0)', () => {
  const r = spawnSync('python3', ['tools/robot/sahne_kart.py', '--kuru'], { cwd: KOK, encoding: 'utf8', timeout: 120000 });
  assert.equal(r.status, 0, r.stderr);
  assert.equal((r.stdout.match(/değişiklik yok/g) || []).length, 3, r.stdout);
});

test('kamu_kart --sina: §DN · §EA · cümle sınırı kırmızı örnekleri durur', () => {
  const r = spawnSync('python3', ['tools/robot/kamu_kart.py', '--sina'], { cwd: KOK, encoding: 'utf8', timeout: 120000 });
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stderr, /GEÇTİ/);
});

test('/sahne/fabrika: kart yüzü + çekmece verisi + sayfa + betik yeşil', () => {
  assert.deepEqual(sorun(...GERCEK()), []);
});

test('kırmızı: kaynak kimliği · yarım cümle · elle yüz · para · gezgin imzası → sınama yakalar', () => {
  const [kart, yuz, sayfa, betik] = GERCEK();
  const r0 = kart.robotlar[0];
  const ile = (r) => ({ ...kart, robotlar: [r, ...kart.robotlar.slice(1)] });
  assert.notDeepEqual(sorun(ile({ ...r0, nisan: 'aranan: kETG9fgX' }), yuz, sayfa, betik), []);
  assert.notDeepEqual(sorun(ile({ ...r0, nisan: 'aranan: jIrinAUP' }), yuz, sayfa, betik), []);   // rakamsız kimlik (denetçi #212)
  assert.notDeepEqual(sorun(ile({ ...r0, alt_adimlar: ['Prospect Radar ile adayları topla.'] }), yuz, sayfa, betik), []);   // §ER1
  assert.notDeepEqual(sorun(ile({ ...r0, recla: { ...r0.recla, durum: 'ölçülmedi' } }), yuz, sayfa, betik), []);   // §EY7
  assert.ok(Object.keys(ASKI).length > 0, 'askı listesi boş');
  assert.notDeepEqual(sorun(ile({ ...r0, ad: 'Challenge Bingo Card doldurur' }), yuz, sayfa, betik), []);   // §ER1 · bekleyen değil
  assert.deepEqual(sorun(ile({ ...r0, is: 'Müşteri adaylarını listeler.' }), yuz, sayfa, betik).filter((x) => /iç adı/.test(x)), []);   // §ER3 GEÇER
  assert.notDeepEqual(sorun(ile({ ...r0, is: 'Pazar seçer,  diye konumu yazar.' }), yuz, sayfa, betik), []);
  assert.notDeepEqual(sorun(ile({ ...r0, para: { fiyat_gelir: 'aylık' } }), yuz, sayfa, betik), []);
  assert.notDeepEqual(sorun(ile({ ...r0, tetik: 'uzman söylemiyor' }), yuz, sayfa, betik), []);
  const i = yuz.yuz.findIndex((t) => t);
  assert.notDeepEqual(sorun(kart, { ...yuz, yuz: yuz.yuz.map((t, n) => (n === i ? 'Elle yazılmış cümle.' : t)) }, sayfa, betik), []);
  assert.notDeepEqual(sorun(kart, yuz, sayfa + '<aside class="cekmece"></aside>', betik), []);
  assert.notDeepEqual(sorun(kart, yuz, sayfa, betik + 'el("dl","para-tablo")'), []);
});

test('sahne paketi: seçimde özet ve çekmece kancası (fabrika.src.js ↔ fabrika.js)', () => {
  const src = oku('assets/sahne-fabrika/fabrika.src.js');
  const js = oku('assets/sahne-fabrika/fabrika.js');
  for (const t of ['#kart-is', '#kart-ac', 'sahne-kart-yuz.json', '__kartCekmece']) {
    assert.ok(src.includes(t), `kaynakta ${t} yok`);
    assert.ok(js.includes(t), `pakette ${t} yok (kur.sh ile yeniden paketlenmemiş)`);
  }
});
