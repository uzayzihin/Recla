// =============================================================================
// Palet anahtarı + PPB (tek prototip ADIM 2 · YALNIZ PROTOTİP)
// Kullanıcı 29 Eyl 04:17: "bir de renk paletlerine PPB ekle p1 p2 p3 p4 falan var ya renk paletlerinde / orada bir de
// rekla beyni calismasindaki renk paletini istiyorum ama claude iphone ile birlesmis halde."
// Üretici: tools/kur/kur_ppb.py. Bu test üreticiden BAĞIMSIZ ölçer: basılı anahtar betiğini sahte tarayıcıda koşturur,
// AA oranını burada ayrıca hesaplar (Python'a güvenmez), kapıyı bozuk kopyayla sınar (--kirmizi, yazılan dosya 0).
//   node --test test/ppb-palet.test.mjs
// =============================================================================
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const oku = (d) => fs.readFileSync(path.join(KOK, d), 'utf8');
const py = (...a) => spawnSync('python3', ['tools/kur/kur_ppb.py', ...a], { cwd: KOK, encoding: 'utf8' });

// basılı sayfadaki anahtar betiği (rc-proto bloğunun ilk <script>'i)
function anahtar(dosya) {
  const s = oku(dosya);
  const m = s.match(/<!--rc-proto--><script>([\s\S]*?)<\/script>/);
  assert.ok(m, dosya + ': rc-proto anahtarı yok');
  return m[1];
}

// sahte tarayıcı: location + localStorage + matchMedia + history → <html> öznitelikleri
function kos(js, { yol = '/', arama = '', hash = '', kayit = null, koyu = false, cerceve = false } = {}) {  // cerceve: karşılaştırma iframe'i (F1: URL/kayıt yalnız orada)
  const oz = {}; const depo = new Map(); if (kayit !== null) depo.set('rc-proto', kayit);
  let adres = yol + arama + hash;
  const ctx = {
    location: { search: arama, pathname: yol, get hash() { return adres.includes('#') ? adres.slice(adres.indexOf('#')) : ''; } },
    localStorage: { getItem: (k) => (depo.has(k) ? depo.get(k) : null), setItem: (k, v) => depo.set(k, String(v)) },
    matchMedia: () => ({ matches: koyu }),
    history: { replaceState: (_a, _b, u) => { adres = u; } },
    document: { documentElement: { setAttribute: (k, v) => { oz[k] = v; }, getAttribute: (k) => (k in oz ? oz[k] : null) } },
    URLSearchParams,
    sessionStorage: { getItem: () => '1', setItem: () => {} },
  };
  ctx.window = cerceve ? { self: 1, top: 2 } : (() => { const w = {}; w.self = w; w.top = w; return w; })();
  vm.runInNewContext(js, ctx);
  return { oz, depo: depo.get('rc-proto') ?? null, adres };
}

test('anahtar · parametresiz ve kayıtsız açılış = PPB, tema yazılmaz (cihazı canlı izler)', () => {
  const r = kos(anahtar('index.html'));
  assert.equal(r.oz['data-pp'], 'ppb');
  assert.equal(r.oz['data-theme'], undefined);
  assert.equal(r.depo, null, 'parametre yokken kayıt yazılmaz');
});

test('F1 · doğrudan açılış tek sürüm: ?palet= ?tema= ve kayıtlı seçim yok sayılır (yalnız karşılaştırma bağlamında okunur)', () => {
  for (const [dosya, yol] of [['index.html', '/'], ['app/index.html', '/app'], ['robots.html', '/robots']]) {
    const r = kos(anahtar(dosya), { yol, arama: '?palet=p4&tema=koyu', kayit: '{"v":2,"palet":"p0","tema":"koyu"}' });
    assert.equal(r.oz['data-pp'], 'ppb', dosya); assert.equal(r.oz['data-theme'], undefined, dosya);
  }
  assert.equal(kos(anahtar('index.html'), { yol: '/karsilastirma', arama: '?palet=p4' }).oz['data-pp'], 'p4', '/karsilastirma URL anahtarını okur');
});

test('anahtar · ?palet=taban ve eski ?palet= (boş) → palet yok (PB v2 site aynen)', () => {
  for (const arama of ['?palet=taban', '?palet=']) {
    const r = kos(anahtar('index.html'), { cerceve: true, arama });
    assert.equal(r.oz['data-pp'], undefined, arama);
    assert.deepEqual(JSON.parse(r.depo), { v: 2, palet: 'taban', tema: '', baslik: 'claude' }, arama);  // ONARIM 1: S3 ↔ S12 başlık anahtarı da saklanır
  }
});

// S11-1 (1 Eki): şeridin #FF0033 anahtarı rc-proto'ya "onceki" yazıp ?palet=p4 ile yeniden yükler; baş betiği kaydı birleştirerek yazmalı,
// yoksa 2. dokunuş önceki palete değil PPB'ye düşer (P0→P4→PPB · P2→P4→PPB · P3→P4→PPB, dogrula:renk-palet:3[1]).
test('anahtar · ?palet= yüklemesi rc-proto\'daki bilinmeyen alanları korur (onceki) · site, /app', () => {
  for (const [dosya, yol, once] of [['index.html', '/', 'p0'], ['app/index.html', '/app', 'p2'], ['robots.html', '/robots', 'p3'], ['index.html', '/', 'ppb']]) {
    const r = kos(anahtar(dosya), { yol, arama: '?palet=p4&tema=', kayit: JSON.stringify({ v: 2, palet: 'p4', tema: '', baslik: 'claude', onceki: once }) });
    const k = JSON.parse(r.depo);
    assert.equal(k.onceki, once, `${dosya}: onceki silindi (${r.depo})`);
    assert.equal(k.palet, 'p4'); assert.equal(k.v, 2);
  }
});

test('anahtar · sürümsüz eski kayıt (ör. {palet:"p4"}) okunmaz → PPB; v2 kayıt okunur', () => {
  assert.equal(kos(anahtar('index.html'), { cerceve: true, kayit: '{"palet":"p4","tema":""}' }).oz['data-pp'], 'ppb');
  const r = kos(anahtar('index.html'), { cerceve: true, kayit: '{"v":2,"palet":"p4","tema":"koyu"}' });
  assert.equal(r.oz['data-pp'], 'p4'); assert.equal(r.oz['data-theme'], 'dark');
});

test('anahtar · P0-P4 temayı her zaman yazar (cihazdan bir kez); bilinmeyen değer → PPB', () => {
  assert.equal(kos(anahtar('index.html'), { cerceve: true, arama: '?palet=p2', koyu: true }).oz['data-theme'], 'dark');
  assert.equal(kos(anahtar('index.html'), { cerceve: true, arama: '?palet=p2' }).oz['data-theme'], 'light');
  assert.equal(kos(anahtar('index.html'), { cerceve: true, arama: '?palet=p9' }).oz['data-pp'], 'ppb');
  assert.equal(kos(anahtar('index.html'), { cerceve: true, arama: '?palet=ppb&tema=dark' }).oz['data-theme'], 'dark');
});

test('anahtar · /app: PPB ve P1-P4 → iç palet ff (#FF0033), P0 → mevcut, taban → /app varsayılanı', () => {
  const js = anahtar('app/index.html');
  assert.equal(kos(js, { cerceve: true, yol: '/app', hash: '#a-onay' }).adres, '/app#a-onay-ff');
  assert.equal(kos(js, { yol: '/app', hash: '#a-onay' }).adres, '/app#a-onay', 'F1: doğrudan açılışta adrese -ff yazılmaz');
  assert.equal(kos(js, { cerceve: true, yol: '/app', arama: '?palet=p0' }).adres, '/app?palet=p0#a-mevcut');
  assert.equal(kos(js, { cerceve: true, yol: '/app', arama: '?palet=taban', hash: '#a' }).adres, '/app?palet=taban#a');
});

test('anahtar · /pb karşılaştırma kopyası: PPB basılmaz (PB kendi paletiyle kalır)', () => {
  const r = kos(anahtar('pb/index.html'), { yol: '/pb', hash: '#a' });
  assert.equal(r.oz['data-pp'], undefined); assert.equal(r.adres, '/pb#a');
});

test('bütün basılı sayfalarda anahtar aynı (site türü tek, /app + /pb türü tek)', () => {
  const tur = new Map();
  const gez = (d) => { for (const a of fs.readdirSync(path.join(KOK, d), { withFileTypes: true })) {
    const r = path.join(d, a.name);
    if (a.isDirectory()) { if (!/^(\.git|node_modules|tools|\.claude)$/.test(a.name)) gez(r); continue; }
    if (!r.endsWith('.html')) continue;
    const s = fs.readFileSync(path.join(KOK, r), 'utf8'); const m = s.match(/<!--rc-proto--><script>([\s\S]*?)<\/script>/); if (!m) continue;
    tur.set(m[1], (tur.get(m[1]) || 0) + 1);
  } };
  gez('.');
  assert.equal(tur.size, 2, 'anahtar türü: ' + [...tur.values()].join(','));
  for (const js of tur.keys()) assert.match(js, /\^\(ppb\|p\[0-4\]\|taban\)\$/);
});

// ---- AA: Python'dan bağımsız hesap ----
const lum = (h) => { const c = h.replace('#', '').match(/../g).map((x) => parseInt(x, 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
const oran = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };

test('AA · paletler.json: her oran yeniden hesaplanır; düşen çift gerekçesiz 0', () => {
  const j = JSON.parse(oku('palet/paletler.json'));
  assert.equal(j.varsayilan, 'ppb'); assert.deepEqual(j.sira, ['ppb', 'p0', 'p1', 'p2', 'p3', 'p4']);
  let dusen = 0, ikinci = 0;  // S16-3 (1 Eki): PPB vurgusunun bilerek ikinci hâli (beyin.js renkleri) cırcıra girmez, ayrıca sayılır
  for (const x of j.aa) {
    const k = oran(x.on, x.arka);
    assert.ok(Math.abs(k - x.oran) < 0.011, `${x.palet} ${x.cift}: ${k} ≠ ${x.oran}`);
    if (k < x.esik) { if (/ikinci hâl \(beyin\.js\)/.test(x.cift)) ikinci++; else dusen++; assert.ok(x.gerekce && x.gerekce.length > 20, `gerekçesiz düşen: ${x.palet} ${x.tema} ${x.cift} ${k.toFixed(2)}`); }
  }
  assert.ok(j.aa.filter((x) => x.palet === 'ppb').length >= 90, 'PPB çiftleri eksik');
  // F3 (2 Eki şef fark listesi): vurgu Recla Beyni yeşili #34C759 Claude iPhone zemininde değişmez → yeşil GRAFİK çiftleri 3:1 altında, hepsi gerekçeli. Cırcır 10 (ölçüldü).
  assert.ok(dusen <= 10, 'düşen çift arttı: ' + dusen);
  assert.equal(ikinci, 3, 'S16-3 ikinci hâlin düşen satırı 3 (işaret · vurgu metni ×2), hepsi gerekçeli');
});

test('AA · PPB ana çiftleri (F3: Claude iPhone zemini + Recla Beyni yeşili, yeşil üstünde koyu yazı)', () => {
  assert.ok(oran('#1B1A17', '#34C759') >= 4.5, '/app CTA + koyu yazı (7,84)');
  assert.ok(oran('#FFFFFF', '#34C759') < 4.5, 'yeşil üstüne beyaz yazılmaz (2,22)');
  assert.ok(oran('#5B564F', '#EDEDEC') >= 4.5 && oran('#6E6D68', '#EDEDEC') < 4.5, 'ikincil yazı Recla Beyni --soluk (Claude ikincili çipte AA altı)');
  assert.ok(oran('#A9A69C', '#323232') >= 4.5 && oran('#97958D', '#323232') < 4.5, 'koyu ikincil Recla Beyni --soluk');
});

test('basılı CSS · PPB site + /app blokları var, site kuralları html:root + !important', () => {
  const site = oku('prototip/palet-site.css');
  assert.match(site, /html:root\[data-pp="ppb"\]\{--zemin:#F9F9F7!important/);
  assert.match(site, /@media \(prefers-color-scheme:dark\)\{html:root\[data-pp="ppb"\]:not\(\[data-theme="light"\]\)\{--zemin:#151515!important/);
  assert.match(site, /html:root\[data-pp="p4"\]\{[^}]*--pp-isaret:#FF0033!important/);
  const app = oku('app/index.html');
  assert.match(app, /html:root\[data-pp="ppb"\]\{--bg:#F9F9F7!important[^}]*--kirmizi:#34C759!important[^}]*--vurgu:#34C759!important/);
  const src = oku('tools/kur/pb2_site.src.css');
  assert.equal((src.replace(/\/\*[\s\S]*?\*\//g, '').match(/:#C85A3A[;}]/g) || []).length, 0, 'pb2_site: sabit #C85A3A kalmadı (--pp-* geri dönüşü hariç)');
});

// S11-2 (SONUC S11 · dogrula:dil-her-yer:3[2] · kural 6): PPB'de /app iç anahtarı "Mevcut /app" CTA'yı gerçekten değiştirir.
// Eski hâl: PPB jetonları (html:root + !important) taban :root[data-palet="mevcut"] kurallarını eziyordu → düğme basılı, CTA #E0002E kalıyordu.
test('basılı CSS · PPB × "Mevcut /app" (S11-2): mevcut kırmızı ailesi PPB jetonunu özgüllükle geçer; PPB hâli #34C759 (F3)', () => {
  const app = oku('app/index.html');
  assert.match(app, /html:root\[data-pp="ppb"\]\[data-palet="mevcut"\]\{--kirmizi:#AE1B39!important;--cta-yazi:#FFFFFF!important;--vurgu:#E93957!important/);
  assert.match(app, /@media \(prefers-color-scheme:dark\)\{html:root\[data-pp="ppb"\]\[data-palet="mevcut"\]:not\(\[data-theme="light"\]\)\{--kirmizi:#DA3250!important/);
  assert.match(app, /html:root\[data-pp="ppb"\]\[data-palet="mevcut"\]\[data-theme="dark"\]\{--kirmizi:#DA3250!important/);
  assert.match(app, /html:root\[data-pp="ppb"\]\{[^}]*--kirmizi:#34C759!important/);
  assert.ok(oran('#FFFFFF', '#AE1B39') >= 4.5 && oran('#FFFFFF', '#DA3250') >= 4.5, 'mevcut CTA + beyaz');
  // anahtar sol panel görünmezken de (telefon 375) sahnenin üstünde
  assert.match(app, /<\$\{RenkSerit\} palet=\$\{palet\} degis=\$\{paletDegis\}\/>\n    <div className="sahne">/);
  assert.match(app, /@media \(min-width:960px\) and \(min-height:700px\)\{\.renk-serit\{display:none\}\}/);
});

test('üretici · --sina: basılı hâl üreticiyle aynı (değişecek sayfa 0), kapılar yeşil', () => {
  const r = py('--sina');
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /basamak kapısı: \d+ jeton × durum · kaybeden 0/);
  assert.match(r.stdout, /değişecek sayfa 0 · yazılan dosya 0/);
});

test('kırmızı · bozuk kopya (html öneki / !important düşer) kapıyı DURDURUR, yazılan dosya 0', () => {
  const once = spawnSync('git', ['status', '--porcelain'], { cwd: KOK, encoding: 'utf8' }).stdout;
  const r = py('--kirmizi');
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.equal((r.stdout.match(/DURDU ✓/g) || []).length, 4, r.stdout);  // S11-2: + PPB × "Mevcut /app" blokları düşerse değer kapısı
  assert.match(r.stdout, /kırmızı · \/app PPB "Mevcut \/app" blokları yok: kaybeden [1-9]\d* → DURDU ✓/);
  assert.equal(spawnSync('git', ['status', '--porcelain'], { cwd: KOK, encoding: 'utf8' }).stdout, once, 'kırmızı sınama dosya yazdı');
});
