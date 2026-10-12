// KA22 · DKS §AD arşivi (12 Eki 2026): eski düzeni/bayt eşitliğini sınayan alt testler. Varsayılan koşu taramaz.
// Elle: node --test test/_arsiv-ka22/pzt-taze-basim.test.mjs · eşleme: test/_arsiv-ka22/ESLEME.md · kaynak: test/pzt-sayfalar.test.mjs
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
import { k22Eski, k22Yeni } from '../_ka22.mjs';

const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const oku = (y) => readFileSync(path.join(KOK, k22Yeni(y)), 'utf8');   // KA22: canlı adres ve canlı dosya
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
  for (let i = 0, y = yol.split('?')[0]; i < 6; i++) {   // KA22: sorgu dizesi dosya çözümünü etkilemez (Vercel)
    let s = null;
    if (cfg.cleanUrls) {
      let m = y.match(/^\/(?:(.+)\/)?index(?:\.html)?\/?$/);
      if (m) s = { durum: 308, konum: '/' + (m[1] ?? '') };
      else if ((m = y.match(/^\/(.*)\.html\/?$/))) s = { durum: 308, konum: '/' + m[1] };
    }
    if (!s && cfg.trailingSlash === false) { const m = y.match(/^\/(.*)\/$/); if (m) s = { durum: 308, konum: '/' + m[1] }; }
    if (!s) for (const r of cfg.redirects || []) { if (r.has && !r.has.every((h) => h.type === 'host' && h.value === 'recla.app')) continue; /* KA22 V4: www → kök kuralı recla.app'e uygulanmaz */ const p = eslestir(r.source, y); if (p) { s = { durum: durumu(r), konum: doldur(r.destination, p) }; break; } }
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
    const tam = path.join(KOK, k22Yeni(rel));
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
    // KA22: betik verisi (Kaynak İzi birebir alıntıları) ölçü dışı; görünür gövde + öznitelikler ölçülür
    const betiksiz = h.replace(/<script[\s>][\s\S]*?<\/script>/g, ' ');
    if (/[—]|&mdash;|&#8212;/.test(betiksiz)) s.push(`${d}: em dash`);
    if ((h.match(/<h1[\s>]/g) || []).length !== 1) s.push(`${d}: h1 sayısı`);
    const govde = betiksiz.split('</head>')[1] || '';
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
