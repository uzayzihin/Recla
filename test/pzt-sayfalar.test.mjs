// Pazartesi sayfaları: /supervise/pilot · /geo · /vaka canlıda 404'tü (27 Eyl 22:5x, curl). Bu dosya üç adresin yayında
// bir dosyaya vardığını, noindex kuralını, em dash 0'ı, iç bağlantıların basılı olduğunu ve basılı sayfaların üreticinin
// taze basımına eşit olduğunu ölçer.
//   node --test test/pzt-sayfalar.test.mjs
// Üreticiler: tools/kur/kur_prototip.py (/supervise/pilot, --sina) · tools/kur/kur_vaka.py --dizin (/vaka, /geo; --dizin-sina).
// Adres çözümü test/vaka-askida.test.mjs'deki vercel.json öykünücüsünün aynısı (cleanUrls → trailingSlash → redirects →
// dosya sistemi → rewrites; 25 Eyl'de Vercel'in kendi routing çıktısıyla ölçülmüştü).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, readdirSync, statSync, mkdtempSync, rmSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import os from 'node:os';
import path from 'node:path';
import { k22Eski, k22Yeni } from './_ka22.mjs';

const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const oku = (y) => readFileSync(path.join(KOK, k22Eski(y)), 'utf8');
const SAYFA = {
  '/supervise/pilot': { dosya: 'supervise/pilot/index.html', robots: 'noindex,follow' },
  '/geo': { dosya: 'geo/index.html', robots: 'index,follow' },
  '/vaka': { dosya: 'vaka/index.html', robots: 'index,follow' },
};
const OLCUM_KOK = process.env.RECLA_OLCUM_KOK || path.join(os.homedir(), 'Documents', '$');
const GIRDI_VAR = existsSync(path.join(OLCUM_KOK, 'Robotlar', 'kurulum', 'kayit', '20260922-2206-geo-supervise', 'olcum.md'))
  && existsSync(path.join(OLCUM_KOK, 'Bilinc', 'recla', 'musteriler', 'supervise.md'));
const gorunen = (s) => s.replace(/<script[\s>][\s\S]*?<\/script>/g, ' ').replace(/<style[\s>][\s\S]*?<\/style>/g, ' ')
  .replace(/<code class="k">[\s\S]*?<\/code>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/&#x27;|&#39;/g, "'")
  .replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/\s+/g, ' ');

// ——— vercel.json öykünücüsü (vaka-askida.test.mjs ile aynı kural) ———
function eslestir(kalip, yol) {
  if (kalip.includes('(')) return null;
  const k = kalip.split('/').slice(1), y = yol.split('/').slice(1);
  const par = {};
  let i = 0;
  for (const p of k) {
    if (/^:\w+\*$/.test(p)) { par[p.slice(1, -1)] = y.slice(i).join('/'); i = y.length; continue; }
    if (/^:\w+$/.test(p)) { if (i >= y.length || !y[i]) return null; par[p.slice(1)] = y[i++]; continue; }
    if (y[i] !== p) return null;
    i++;
  }
  return i === y.length ? par : null;
}
const doldur = (hedef, par) => hedef.replace(/:([A-Za-z_]\w*)\*?/g, (_, a) => par[a] ?? '');
const durumu = (r) => r.statusCode ?? (r.permanent === false ? 307 : 308);
function dosya(dosyalar, yol) {
  const y = yol.replace(/\/+$/, '');
  const aday = y === '' ? ['index.html'] : [y.slice(1) + '.html', y.slice(1) + '/index.html', y.slice(1)];
  return aday.find((d) => dosyalar.has(d) && !(d === y.slice(1) && d.endsWith('.html'))) ?? null;
}
function coz(cfg, dosyalar, yol) {
  for (let i = 0, y = yol; i < 6; i++) {
    let s = null;
    if (cfg.cleanUrls) {
      let m = y.match(/^\/(?:(.+)\/)?index(?:\.html)?\/?$/);
      if (m) s = { durum: 308, konum: '/' + (m[1] ?? '') };
      else if ((m = y.match(/^\/(.*)\.html\/?$/))) s = { durum: 308, konum: '/' + m[1] };
    }
    if (!s && cfg.trailingSlash === false) { const m = y.match(/^\/(.*)\/$/); if (m) s = { durum: 308, konum: '/' + m[1] }; }
    if (!s) for (const r of cfg.redirects || []) { const p = eslestir(r.source, y); if (p) { s = { durum: durumu(r), konum: doldur(r.destination, p) }; break; } }
    if (!s) { const d = dosya(dosyalar, y); if (d) return { durum: 200, dosya: d }; }
    if (!s) for (const r of cfg.rewrites || []) { const p = eslestir(r.source, y); if (p) { const d2 = dosya(dosyalar, doldur(r.destination, p)); if (d2) return { durum: 200, dosya: d2 }; } }
    if (!s) return { durum: 404 };
    y = s.konum.split('#')[0] || '/';
  }
  return { durum: 'çok adım' };
}
function yayin() {
  const out = new Set();
  const gez = (rel) => {
    const tam = path.join(KOK, k22Eski(rel));
    if (statSync(tam).isDirectory()) { for (const a of readdirSync(tam)) gez(path.join(rel, a)); return; }
    out.add(rel.split(path.sep).join('/'));
  };
  for (const a of readdirSync(KOK)) {
    if (/^(\.|node_modules|tools|test|docs|supabase|n8n|infra|outputs|wa-worker)/.test(a)) continue;
    gez(a);
  }
  return out;
}

// ——— ölçütler (kırmızı örnekler aynı işlevlere verilir) ———
function sorunlar({ cfg, dosyalar, metin }) {
  const s = [];
  for (const [adres, { dosya: d, robots }] of Object.entries(SAYFA)) {
    for (const yol of [adres, adres + '/']) {
      const r = coz(cfg, dosyalar, yol);
      if (r.durum !== 200 || r.dosya !== d) s.push(`${yol} → ${r.durum} ${r.dosya || ''}`.trim());
    }
    const h = metin(d);
    if (h === null) { s.push(`${d} yok`); continue; }
    const rb = [...h.matchAll(/<meta name="robots" content="([^"]+)"/g)].map((m) => m[1]);
    if (rb.length !== 1 || rb[0] !== robots) s.push(`${d}: robots ${rb.join(',') || 'yok'} (beklenen ${robots})`);
    if (/[—]|&mdash;|&#8212;/.test(h)) s.push(`${d}: em dash`);
    if ((h.match(/<h1[\s>]/g) || []).length !== 1) s.push(`${d}: h1 sayısı`);
    const govde = h.split('</head>')[1] || '';
    for (const m of govde.matchAll(/href="(\/[^"]*)"/g)) {
      const [yol, parca] = m[1].split('#');
      const r = coz(cfg, dosyalar, yol || '/');
      if (r.durum !== 200) { s.push(`${d}: iç bağlantı ${m[1]} → ${r.durum}`); continue; }
      if (parca && !metin(r.dosya).includes(`id="${parca}"`)) s.push(`${d}: ${m[1]} parçası yok`);
    }
    if (h.includes('vaka/supervise-geo')) s.push(`${d}: askıdaki adlı vakaya bağlantı`);
    if (robots.startsWith('index') && /supervise/i.test(h)) s.push(`${d}: müşteri adı herkese açık sayfada`);
  }
  return s;
}
const depo = () => {
  const dosyalar = yayin();
  return { cfg: JSON.parse(oku('vercel.json')), dosyalar, metin: (d) => (dosyalar.has(d) ? oku(d) : null) };
};

test('yeşil: üç adres 200 · noindex kuralı · em dash 0 · tek h1 · iç bağlantılar basılı · ad sızıntısı 0', () => {
  const d = depo();
  assert.ok(d.dosyalar.size > 50 && d.dosyalar.has('robots.html'), `yayın taraması tutmadı (${d.dosyalar.size})`);
  assert.deepEqual(sorunlar(d), []);
});

test('kırmızı: origin/main hâli (üç dosya yok) üç adresi 404 verir', () => {
  const d = depo();
  const dosyalar = new Set([...d.dosyalar].filter((x) => !Object.values(SAYFA).some((v) => v.dosya === x)));
  const s = sorunlar({ ...d, dosyalar, metin: (x) => (dosyalar.has(x) ? oku(x) : null) });
  for (const a of Object.keys(SAYFA)) assert.ok(s.includes(`${a} → 404`), `${a} 404 olarak yakalanmadı:\n${s.join('\n')}`);
});

test('kırmızı: robots meta · em dash · ölü iç bağlantı · askıdaki adlı vaka · herkese açık sayfada müşteri adı durur', () => {
  const d = depo();
  const boz = (dosyaAd, f) => sorunlar({ ...d, metin: (x) => (x === dosyaAd ? f(oku(x)) : d.metin(x)) });
  assert.ok(boz('supervise/pilot/index.html', (h) => h.replace('noindex,follow', 'index,follow')).some((x) => x.includes('robots index,follow')));
  assert.ok(boz('geo/index.html', (h) => h.replace('index,follow', 'noindex')).some((x) => x.includes('robots noindex')));
  assert.ok(boz('vaka/index.html', (h) => h.replace('</h1>', ' — ek</h1>')).some((x) => x.endsWith('em dash')));
  // /cevaplar #96'dan sonra yayına girdi (cevaplar.html): ölü bağlantı örneği yayında olmayan bir adresle
  assert.ok(boz('geo/index.html', (h) => h.replace('</main>', '<a href="/olmayan-sayfa">x</a></main>')).some((x) => x.includes('/olmayan-sayfa → 404')));
  assert.ok(boz('geo/index.html', (h) => h.replace('href="/#teshis-formu"', 'href="/#yok-boyle"')).some((x) => x.includes('parçası yok')));
  assert.ok(boz('vaka/index.html', (h) => h.replace('</main>', '<a href="/vaka/supervise-geo">x</a></main>')).some((x) => x.includes('askıdaki adlı')));
  assert.ok(boz('vaka/index.html', (h) => h.replace('</h1>', ' Supervise</h1>')).some((x) => x.includes('müşteri adı')));
});

test('/geo ücret cümlesi canlı / ile birebir aynı; durum sözü / ve /robots ile aynı', () => {
  const geo = gorunen(oku('geo/index.html'));
  const ana = gorunen(oku('index.html'));
  const rob = gorunen(oku('robots.html'));
  // Landing v6 (28 Eyl): /'un "Ne kadar tutar?" cevabı değişti; /geo onu birebir alıntılar (kur_vaka.geo_html).
  // E anasayfa onarım 1: SSS cevabı aylık abonelik 5.000 $; "ilk vaka ücretsiz" yok, ücretsiz yalnız teşhis.
  // tek tam (3 Eki, şef Karar A): "ücretsiz" yalnız 15 dakikalık teşhiste, TESHIS cümlesiyle (TEK KAYNAK tools/kur/teshis_metin.py) ·
  // ardından B56 fiyatı (#130'un kapsamadığı yerde B56 kalır).
  const teshis = oku('tools/kur/teshis_metin.py').match(/^TESHIS_TR = "(.*)"$/m)[1];
  const ucret = teshis + " Aylık abonelik ücreti, işinize getireceğimiz tahmini yeni aylık kârın %10-20'si; en az 5.000 $/ay. Ölçülen yeni kârdan %10 performans payı. Başlangıç'ın fiyatı kapsam yazıldıktan sonra görüşmede verilir.";
  assert.doesNotMatch(geo + ana, /[İi]lk vaka[^.]*ücretsiz/, 'ilk vaka ücretsiz cümlesi geri geldi');
  assert.ok(geo.includes(ucret) && ana.includes(ucret), 'ücret cümlesi');
  assert.equal((geo.match(/fiyat|ücret|\$|₺|\bTL\b|dolar/gi) || []).length, (ucret.match(/fiyat|ücret|\$|₺|\bTL\b|dolar/gi) || []).length, '/geo ücret cümlesi dışında fiyat sözü taşıyor');
  // A31 (tek prototip onarım 2 · METIN-SONUC §4 b-9): /geo'nun sınırı ilk ekrandan aşağı, tek cümle; / kendi cümlesini korur
  assert.ok(ana.includes('düzeltmeyi kendisi taşıyan robot henüz hazır değil') && geo.includes('Düzeltmeyi sitene bugün robot değil, onayınla bir kişi taşır.'));
  // A31 b-9: /geo'da "İNŞA EDİLİYOR" etiketi çıkar; /robots durum rozetini taşımaya devam eder
  assert.ok(rob.includes('Yapay zekâya kaynak olmak inşa ediliyor') && !geo.includes('inşa ediliyor'));
  assert.ok(rob.includes('Yapay zekâ görünürlüğü teşhisi kurulu') && geo.includes('Yapay zekâ görünürlüğü teşhisi kurulu'));
});

test('/supervise/pilot: pilot başlamadı der, prototip bağlantılarının hepsi basılı, kişi verisi ve fiyat 0', () => {
  const h = oku('supervise/pilot/index.html');
  const g = gorunen(h);
  assert.ok(g.includes('pilot yazılı onayınızı bekliyor') && g.includes('bugün hiçbir adım başlamadı'));
  assert.equal((g.match(/başlamadı/g) || []).length >= 3, true, 'üç adımın durumu');
  for (const s of readdirSync(path.join(KOK, k22Eski('supervise'), 'pilot', 'prototip'))) {
    const adres = '/supervise/pilot/prototip' + (s === 'index.html' ? '' : '/' + s.replace(/\.html$/, ''));
    assert.ok(h.includes(`href="${adres}"`), `prototip bağlantısı yok: ${adres}`);
  }
  assert.equal(/[\w.+-]+@[\w-]+\.[\w.]+/.test(g), false, 'e-posta');
  // v8'den birebir tek cümle (§5 şart) <q class="an"> içinde; onun dışında fiyat sözü 0. v7 §4 "Pilot ücretsizdir" alıntısı kalktı
  // (29 Eyl şef kararı: pilot ücretsiz değil; v8 §4 tutarı boş → yalnız madde atfı, rakam yok)
  const an = [...h.matchAll(/<q class="an">([\s\S]*?)<\/q>/g)].map((m) => gorunen(m[1]).trim());
  const v8 = path.join(OLCUM_KOK, 'Bilinc', 'recla', 'kararlar-24eyl', 'supervise-paket', 'PILOT-ANLASMASI-v8.md');
  assert.equal(an.length, 1, 'v8 alıntısı tek cümle (şart)');
  if (existsSync(v8)) for (const c of an) assert.ok(readFileSync(v8, 'utf8').replace(/\*\*/g, '').includes(c), `v8'de birebir yok: ${c}`);
  assert.equal(/₺|\bTL\b|fiyat|ücret|hediye/i.test(gorunen(h.replace(/<q class="an">[\s\S]*?<\/q>/g, ' '))), false, 'fiyat sözü (v8 alıntısı dışında)');
  assert.equal(/ücretsiz|hediye|bedava/i.test(g), false, 'ücretsiz sözü (şef 29 Eyl: pilot ücretsiz değil)');
  assert.ok(g.includes('sürüm 8') && !g.includes('sürüm 7') && !g.includes('28 Eylül'), 'anlaşma sürümü ve görüşme günü');
  assert.ok(g.includes('düğmesine yalnız teknik kişiniz basar') && !g.includes('yalnız siz basarsınız'), 'Merge sözü v7 §6 ile');
  assert.equal(/(Hoca|Hanım|Bey)\b/.test(g), false, 'hitapla kişi adı');
});

// 28 Eyl: /vaka ve /geo satırlarını artık kur_vaka --dizin yazar (test/kucukler.test.mjs ölçer); sitemap bu kapıdan çıktı.
// "kur_musteri.py bu dalda değişmedi" kapısı kalktı (supervise-celiski, 28 Eyl): Pazartesi sayfaları fişinin kapsam yasağıydı (#96),
// depo değişmezi değil; main'e girince kur_musteri.py'yi meşru değiştiren her dalı kırmızıya düşürüyordu. /supervise ile v7 çelişkileri
// o dosyada düzeltildi (test/supervise-celiski.test.mjs).

test('üretici: kur_vaka --dizin-sina kırmızı/yeşil geçer', () => {
  const r = spawnSync('python3', [path.join(KOK, k22Eski('tools'), 'kur', 'kur_vaka.py'), '--dizin-sina'], { encoding: 'utf8' });
  assert.equal(r.status, 0, r.stdout + r.stderr);
});

test('/vaka ve /geo taze basıma bayt eşit', { skip: !existsSync(path.join(OLCUM_KOK, 'Bilinc')) && 'ölçüm kökü yok (kimlik sözlüğü/künye)' }, () => {
  const t = mkdtempSync(path.join(os.tmpdir(), 'pzt-'));
  try {
    const r = spawnSync('python3', [path.join(KOK, k22Eski('tools'), 'kur', 'kur_vaka.py'), '--dizin'], { encoding: 'utf8', env: { ...process.env, RECLA_HEDEF: t } });
    assert.equal(r.status, 0, r.stdout + r.stderr);
    // PR #130 onarım 5: basım zinciri kur_vaka'dan sonra kur_cerceve'nin son adımlarını da koşturur (b164f78b, Aşama 1b: Kaynak İzi
    // adı + görünür "müşteri" 0). Taze basım = aynı iki adım, aynı işlevlerle, geçici hedefte (kur_vaka'nın yazdığı sitemap.xml ile).
    const s = spawnSync('python3', ['-c', `import sys; sys.path.insert(0, ${JSON.stringify(path.join(KOK, k22Eski('tools'), 'kur'))})
import kur_cerceve as c
print(c.iz_ad_adimi()); print(c.musteri_adimi())`], { encoding: 'utf8', env: { ...process.env, RECLA_HEDEF: t } });
    assert.equal(s.status, 0, s.stdout + s.stderr);
    for (const d of ['vaka/index.html', 'geo/index.html']) assert.equal(readFileSync(path.join(t, d), 'utf8'), oku(d), `${d} taze basımla farklı`);
  } finally { rmSync(t, { recursive: true, force: true }); }
});

test('/supervise/pilot taze basıma bayt eşit', { skip: !GIRDI_VAR && 'ölçüm dosyası ya da müşteri kaydı yok' }, () => {
  const t = mkdtempSync(path.join(os.tmpdir(), 'pzt-p-'));
  try {
    const r = spawnSync('python3', [path.join(KOK, k22Eski('tools'), 'kur', 'kur_prototip.py')], { encoding: 'utf8', env: { ...process.env, RECLA_HEDEF: t } });
    assert.equal(r.status, 0, r.stdout + r.stderr);
    assert.equal(readFileSync(path.join(t, 'supervise', 'pilot', 'index.html'), 'utf8'), oku('supervise/pilot/index.html'));
  } finally { rmSync(t, { recursive: true, force: true }); }
});
