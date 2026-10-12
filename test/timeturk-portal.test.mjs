// /timeturk portalı: 28 Eyl 01:3x canlıda 404'tü (25-CANLI-PLAN "Portallar recla.app/<işletme>" tablosu; MONEY IN: müşteri adayı
// portföyden önce). Bu dosya adresin yayında bir dosyaya vardığını, noindex kuralını, tek h1 ve tek CTA'yı, kişi adı · telefon ·
// fiyat · em dash 0'ı, sitemap'te ve başka sayfada bağlantı olmadığını ve basılı sayfanın üreticinin taze basımına eşit olduğunu ölçer.
//   node --test test/timeturk-portal.test.mjs
// Üretici: tools/kur/kur_timeturk.py (kapılar kur_musteri.py'den içe aktarılır; --sina kırmızı/yeşil).
// Adres çözümü test/pzt-sayfalar.test.mjs'deki vercel.json öykünücüsünün aynısı.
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
const DOSYA = 'timeturk/index.html';
const OLCUM_KOK = process.env.RECLA_OLCUM_KOK || path.join(os.homedir(), 'Documents', '$');
const KAYIT = path.join(OLCUM_KOK, 'Bilinc', 'recla', 'musteriler', 'timeturk.md');
const GIRDI_VAR = existsSync(KAYIT)
  && existsSync(path.join(OLCUM_KOK, 'Robotlar', 'kurulum', 'kayit', '20260926-2341-geo-timeturk', 'asama3-olcum.md'));
const gorunen = (s) => s.replace(/<script[\s>][\s\S]*?<\/script>/g, ' ').replace(/<style[\s>][\s\S]*?<\/style>/g, ' ')
  .replace(/<[^>]+>/g, ' ').replace(/&#x27;|&#39;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/\s+/g, ' ');
// Recla/CLAUDE.md §2: karşılaştırma katlanmış metinde (kur_musteri.katla ile aynı tablo)
const KAT = { ı: 'i', İ: 'i', I: 'i', ş: 's', Ş: 's', ğ: 'g', Ğ: 'g', ç: 'c', Ç: 'c', ö: 'o', Ö: 'o', ü: 'u', Ü: 'u', â: 'a', Â: 'a', î: 'i', û: 'u' };
const katla = (s) => String(s).replace(/[ıİIşŞğĞçÇöÖüÜâÂîû]/g, (c) => KAT[c]).toLowerCase();

// ——— vercel.json öykünücüsü (pzt-sayfalar.test.mjs ile aynı kural) ———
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

// ——— ölçütler (kırmızı örnekler aynı işleve verilir) ———
const FIYAT = /fiyat|ucret|bedava|\blira\b|\btl\b|₺|€|\$|odeme|abonelik|indirim|butce|maliyet/;
function sorunlar({ cfg, dosyalar, metin }) {
  const s = [];
  for (const yol of ['/timeturk', '/timeturk/']) {
    const r = coz(cfg, dosyalar, yol);
    if (r.durum !== 200 || r.dosya !== DOSYA) s.push(`${yol} → ${r.durum} ${r.dosya || ''}`.trim());
  }
  const h = metin(DOSYA);
  if (h === null) return [...s, `${DOSYA} yok`];
  const rb = [...h.matchAll(/<meta name="robots" content="([^"]+)"/g)].map((m) => m[1]);
  if (rb.length !== 1 || rb[0] !== 'noindex,nofollow') s.push(`robots ${rb.join(',') || 'yok'} (beklenen noindex,nofollow)`);
  if (/[—–]|&mdash;|&#8212;|&ndash;|&#8211;/.test(h)) s.push('em dash');
  if ((h.match(/<h1[\s>]/g) || []).length !== 1) s.push('h1 sayısı');
  const govde = h.split('</head>')[1] || '';
  const hrefler = [...govde.matchAll(/href="([^"]*)"/g)].map((m) => m[1]);
  const cta = [...govde.matchAll(/class="pill"/g)].length - [...govde.matchAll(/class="cta"/g)].length; // S12-2: tek düğme ortak .pill, .cta 0
  if (cta !== 1 || hrefler.length !== 1 || !hrefler[0].startsWith('mailto:hello@recla.app?')) s.push(`tek CTA (cta ${cta}, bağlantı ${hrefler.length})`);
  const g = katla(gorunen(govde) + ' ' + decodeURIComponent(hrefler.join(' ')));
  if (FIYAT.test(g)) s.push(`fiyat sözü: ${g.match(FIYAT)[0]}`);
  const posta = [...h.matchAll(/[\w.+-]+@[\w-]+\.[\w.]+/g)].map((m) => m[0]).filter((e) => e !== 'hello@recla.app');
  if (posta.length) s.push(`e-posta: ${posta.join(',')}`);
  if (/(?:\d[\s.-]?){10,}/.test(gorunen(h) + decodeURIComponent(hrefler.join(' ')))) s.push('telefon biçimli sayı');
  if (/\/Users\/|Bilinc|Robotlar|\.md\b|~\/|file:|████|\[ÇIKARIM\]|\[TÜRETİLDİ\]/.test(h)) s.push('iç yol ya da iç işaret');
  const sm = metin('sitemap.xml') || '';
  if (/<loc>\s*[a-z]+:\/\/[^/<\s]+\/timeturk(?:\/[^<]*)?\s*<\/loc>/.test(sm)) s.push('sitemap /timeturk içeriyor');
  for (const d of dosyalar) {
    if (d.endsWith('.html') && d !== DOSYA && /href="\/timeturk(?:[/"?#])/.test(metin(d) || '')) s.push(`${d} /timeturk'e bağlantı veriyor`);
  }
  return s;
}
const depo = () => {
  const dosyalar = yayin();
  return { cfg: JSON.parse(oku('vercel.json')), dosyalar, metin: (d) => (dosyalar.has(d) ? oku(d) : null) };
};

test('yeşil: /timeturk 200 · noindex,nofollow · tek h1 · tek CTA · fiyat · e-posta · telefon · em dash · iç yol 0 · bağlantısız', () => {
  const d = depo();
  assert.ok(d.dosyalar.size > 50 && d.dosyalar.has('robots.html'), `yayın taraması tutmadı (${d.dosyalar.size})`);
  assert.deepEqual(sorunlar(d), []);
});

test('kırmızı: origin/main hâli (dosya yok) /timeturk 404 verir', () => {
  const d = depo();
  const dosyalar = new Set([...d.dosyalar].filter((x) => x !== DOSYA));
  const s = sorunlar({ ...d, dosyalar, metin: (x) => (dosyalar.has(x) ? oku(x) : null) });
  assert.ok(s.includes('/timeturk → 404'), s.join('\n'));
});

test('kırmızı: her ölçüt kendi bozulmasını yakalar', () => {
  const d = depo();
  const boz = (f, dosyaAd = DOSYA) => sorunlar({ ...d, metin: (x) => (x === dosyaAd ? f(d.metin(x) ?? '') : d.metin(x)) });
  const vakalar = [
    ['robots index', (h) => h.replace('noindex,nofollow', 'index,follow'), 'robots'],
    ['em dash', (h) => h.replace('</h1>', ' — ek</h1>'), 'em dash'],
    ['iki h1', (h) => h.replace('</main>', '<h1>x</h1></main>'), 'h1 sayısı'],
    ['ikinci bağlantı', (h) => h.replace('</main>', '<a href="https://recla.app">x</a></main>'), 'tek CTA'],
    ['fiyat', (h) => h.replace('</main>', '<p>Ücretsiz başlangıç</p></main>'), 'fiyat sözü'],
    ['fiyat mailto gövdesinde', (h) => h.replace(/(href="mailto:[^"]*)"/, '$1%0A%C3%BCcret"'), 'fiyat sözü'],
    ['başka e-posta', (h) => h.replace('</main>', '<p>x@timeturk.com</p></main>'), 'e-posta'],
    ['telefon', (h) => h.replace('</main>', '<p>0555 000 00 00</p></main>'), 'telefon'],
    ['iç yol', (h) => h.replace('</main>', '<!-- /Users/x/Bilinc/a.md --></main>'), 'iç yol'],
  ];
  for (const [ad, f, bek] of vakalar) assert.ok(boz(f).some((x) => x.startsWith(bek)), `${ad} yakalanmadı`);
  assert.ok(boz((x) => x.replace('</urlset>', '<url><loc>https://recla.app/timeturk</loc></url></urlset>'), 'sitemap.xml').includes('sitemap /timeturk içeriyor'));
  assert.ok(boz((x) => x.replace('</body>', '<a href="/timeturk">x</a></body>'), 'geo/index.html').some((x) => x.startsWith('geo/index.html')));
});

test('müşteri kaydındaki kişi adı ve telefon sayfada 0 (kural: karar verici ve iletişim yalnız kayıtta)', { skip: !GIRDI_VAR && 'müşteri kaydı yok' }, () => {
  const k = readFileSync(KAYIT, 'utf8');
  const ad = k.match(/^\| Karar verici \| ([^·|]+?) ·/m)?.[1]?.trim();
  const tel = k.match(/^\| Telefon \(WhatsApp\) \| ([\d ]+) \|/m)?.[1]?.replace(/\D/g, '');
  assert.ok(ad && ad.split(/\s+/).length >= 2 && tel && tel.length >= 10, 'kayıt satırları okunamadı');
  const h = oku(DOSYA);
  const g = katla(decodeURIComponent(h.replace(/%(?![0-9A-Fa-f]{2})/g, '%25')));
  for (const p of ad.split(/\s+/)) assert.equal(new RegExp(`\\b${katla(p)}\\b`).test(g), false, 'kişi adı parçası sayfada');
  assert.equal(h.replace(/\D/g, '').includes(tel.slice(-7)), false, 'telefon sayfada');
});

test('üretici: kur_timeturk --sina kırmızı/yeşil geçer', { skip: !GIRDI_VAR && 'ölçüm kaydı yok' }, () => {
  const r = spawnSync('python3', [path.join(KOK, k22Eski('tools'), 'kur', 'kur_timeturk.py'), '--sina'], { encoding: 'utf8' });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /kırmızı (\d+)\/\1 yakalandı · yeşil 0 hata/);
});

test('/timeturk taze basıma bayt eşit', { skip: !GIRDI_VAR && 'ölçüm kaydı yok' }, () => {
  const t = mkdtempSync(path.join(os.tmpdir(), 'timeturk-'));
  try {
    const r = spawnSync('python3', [path.join(KOK, k22Eski('tools'), 'kur', 'kur_timeturk.py')], { encoding: 'utf8', env: { ...process.env, RECLA_HEDEF: t } });
    assert.equal(r.status, 0, r.stdout + r.stderr);
    assert.equal(readFileSync(path.join(t, DOSYA), 'utf8'), oku(DOSYA));
  } finally { rmSync(t, { recursive: true, force: true }); }
});
