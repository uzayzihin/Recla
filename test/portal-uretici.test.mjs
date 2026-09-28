// Portallar recla.app/<işletme>: 11 portal önizlemede 200, kur_portal.py'nin bastığı dokuzu kurallı ve taze basıma eşit.
//   node --test test/portal-uretici.test.mjs
//
// Neden (28 Eyl 2026): 25-CANLI-PLAN "Portallar recla.app/<işletme>" tablosunda 11 portalın 9'u 404'tü. Sıra (17-UCUSTA:444;
// ders lX9YlG3M · UXM1QkBn): /recla ikinci elle koşu → işletme-bağımsız üretici (tools/kur/kur_portal.py) → portföy.
// Kurallar: noindex kuralı mevcut portallarla (/recla · /supervise) aynı · sayfadaki her rakam kaynak kayıtta (sabit sayı 0) ·
// kişi adı, e-posta, telefon, em dash 0 · site haritası, llms.txt ve başka sayfa bu yolları anmaz · üreticide işletme adı 0.
// Kaynak kayıtlar depo dışında (RECLA_OLCUM_KOK); yoksa üreticiye bağlı testler atlanır, basılı sayfa testleri koşar.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync, statSync, mkdtempSync, rmSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';

const KOK = process.env.PORTAL_KOK || path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const URETICI = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'tools', 'kur', 'kur_portal.py');
// 25-CANLI-PLAN.md:109-113 (27 Eyl ölçümü): iki kilitli portal (kur_musteri.py) + /timeturk (sahibi başka robot: PR #107,
// tools/kur/portal-haric.json; dizini birleşince gelir) + sekiz yeni (kur_portal.py).
const KILITLI = ['recla', 'supervise'];
const BASKA = ['timeturk'];
const YENI = ['bekirzade', 'cryptohighway', 'pcssoft', 'uzayzihin', 'satoshiskeyboard', 'milyarderoluyoruz', 'susutown', 'gaggiamilano'];
const IMZA = '<meta name="recla-uretici" content="kur_portal">';
const OLCUM_KOK = process.env.RECLA_OLCUM_KOK || path.join(os.homedir(), 'Documents', '$');
const GIRDI_VAR = existsSync(path.join(OLCUM_KOK, 'Robotlar', 'motor', 'musteri_defteri.py'));
const oku = (y) => readFileSync(path.join(KOK, y, 'index.html'), 'utf8');
const gorunen = (s) => s.replace(/<(script|style)[\s>][\s\S]*?<\/\1>/g, ' ').replace(/<[^>]+>/g, ' ')
  .replace(/&quot;/g, '"').replace(/&#x27;|&#39;/g, "'").replace(/&amp;/g, '&').replace(/\s+/g, ' ');

// Önizleme: depo kökünü vercel.json cleanUrls kuralıyla (/<yol> → <yol>/index.html · <yol>.html) sunan yerel sunucu.
function onizleme() {
  const srv = http.createServer((req, res) => {
    const yol = decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/^\/+|\/+$/g, '');
    const adaylar = yol ? [path.join(KOK, yol, 'index.html'), path.join(KOK, yol + '.html'), path.join(KOK, yol)] : [path.join(KOK, 'index.html')];
    const dosya = adaylar.find((a) => a.startsWith(KOK) && existsSync(a) && statSync(a).isFile());
    if (!dosya) { res.writeHead(404); res.end('404'); return; }
    res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
    res.end(readFileSync(dosya));
  });
  return new Promise((r) => srv.listen(0, '127.0.0.1', () => r(srv)));
}

test('portallar önizlemede 200 (/timeturk sahibinin PR\'ı birleşince 11)', async () => {
  const srv = await onizleme();
  try {
    const { port } = srv.address();
    const kodlar = {};
    const hepsi = [...KILITLI, ...BASKA.filter((y) => existsSync(path.join(KOK, y, 'index.html'))), ...YENI];
    for (const y of hepsi) {
      kodlar[y] = (await fetch(`http://127.0.0.1:${port}/${y}`)).status;
    }
    assert.deepEqual(kodlar, Object.fromEntries(hepsi.map((y) => [y, 200])));
  } finally { srv.close(); }
});

test('noindex kuralı mevcut portallarla aynı (robots meta birebir)', () => {
  const kural = (d) => [...d.matchAll(/<meta name="robots" content="([^"]+)"/g)].map((m) => m[1]);
  const mevcut = KILITLI.map((y) => kural(oku(y)));
  for (const m of mevcut) assert.deepEqual(m, mevcut[0]);
  for (const y of YENI) assert.deepEqual(kural(oku(y)), mevcut[0], y);
});

for (const y of YENI) {
  test(`/${y}: üretici imzası · tek h1 · kişi verisi, fiyat, iç yol, em dash 0`, () => {
    const d = oku(y);
    assert.ok(d.includes(IMZA), 'kur_portal imzası yok (elle yazılmış sayfa)');
    assert.equal((d.match(/<h1[\s>]/g) || []).length, 1);
    const g = gorunen(d);
    assert.equal(/[\w.+-]+@[\w-]+\.[\w.]+/.test(g), false, 'e-posta');
    assert.equal(/(?:\+90|(?<!\d)0)\s?\(?\d{3}\)?[\s.-]?\d{3}[\s.-]?\d{2}[\s.-]?\d{2}/.test(g), false, 'telefon');
    // TL harf sınırıyla, Türkçe harf dahil (\b ASCII'dir: "kayıtlı" içindeki "tl"yi fiyat sanar; Recla/CLAUDE.md §1).
    // Ölçülen sorgular (birebir alıntı, ölçüm nesnesi) fiyat sözünden muaf: "fiyat performans …" bir aramadır, fiyat değil.
    const gr = gorunen(d.replace(/<details class="pt-kat"[\s\S]*?<\/details>/g, ' '));
    assert.equal(/₺|(?<![\p{L}])(?:TL|USD)(?![\p{L}])/u.test(gr) || /fiyat|ücret|indirim/i.test(gr), false, 'fiyat sözü');
    assert.equal(/Bilinc|Robotlar\/|\/Users\/|kayit\/|[\w-]+\.(?:md|py|jsonl?|tsv)\b/.test(d), false, 'iç yol / dosya atfı');
    assert.equal(/—|&mdash;|&#8212;/.test(d), false, 'em dash');
  });
}

// #108 denetçi (03:05): /gaggiamilano "birebir" diyordu, 30 sorudan 29'u basılıydı (q15 "fiyat performans …" fiyat süzgecine
// takılmıştı). Kural: basılan soru = kaynak soru − gizli; gizli > 0 ise sayısı sayfada görünür; kaynak varsa tsv satırıyla eşit.
test('ölçülen sorular: basılan = kaynak − gizli; gizli sayfada sayıyla görünür', () => {
  for (const y of YENI) {
    const d = oku(y);
    const m = d.match(/data-soru="(\d+)\/(\d+)"/);
    if (!m) { assert.equal(/<li>q\d+ · /.test(d), false, `/${y} soru listesi sayısız`); continue; }
    const basilan = (d.match(/<li>q\d+ · /g) || []).length;
    assert.equal(basilan, Number(m[1]), `/${y} basılan soru ${basilan} ≠ ${m[1]}`);
    if (m[1] !== m[2]) assert.match(gorunen(d), new RegExp(`${m[1]}/${m[2]} \\(${m[2] - m[1]} soru`), `/${y} gizli soru sayısı görünmüyor`);
    else assert.equal(/ soru kişi verisi ya da iç not taşıdığı için gizli/.test(d), false);
  }
});

test('gaggiamilano: 30 sorunun 30\'u basılı, q15 fiyat sözcüklü sorgu dahil', { skip: !existsSync(path.join(OLCUM_KOK, 'Bilinc', 'recla', 'gaccia-milano', 'sorular.tsv')) && 'kaynak yok' }, () => {
  const tsv = readFileSync(path.join(OLCUM_KOK, 'Bilinc', 'recla', 'gaccia-milano', 'sorular.tsv'), 'utf8').split('\n').filter((l) => /^[qQ]\d+\t/.test(l));
  const d = oku('gaggiamilano');
  for (const l of tsv) {
    const [q, sorgu] = l.split('\t');
    assert.ok(d.includes(`<li>${q.toLowerCase()} · ${sorgu.trim().replace(/&/g, '&amp;').replace(/</g, '&lt;')}</li>`), `${q} basılı değil: ${sorgu}`);
  }
});

// Şef ae7a05 (28 Eyl, #108 canlı ölçümü): /gaggiamilano canlıda "Gaccia" 1 · "Gaggia" 21. Marka Gaggia (çift g; alan adı
// gaggiamilano.com.tr); "gaccia" yalnız kullanıcının yazımı, sayfada 0. Kaynağında (kart) düzeltilir, üreticiden basılır.
test('gaggiamilano: marka yazımı tek ("Gaccia" 0), ölçülmemiş "2022\'den SGT" 0', () => {
  const g = gorunen(oku('gaggiamilano')) + ' ' + [...oku('gaggiamilano').matchAll(/content="([^"]*)"/g)].map((m) => m[1]).join(' ');
  assert.equal((g.match(/gaccia/gi) || []).length, 0, 'sayfada "Gaccia"');
  // Distribütör geçmişinde ölçülen yalnız 2018-2021 Globally (gaggiaturkiye.com "31.12.2021 tarihinde son bulmuştur").
  assert.equal(/2022'den SGT/.test(g), false, 'ölçülmemiş yıl');
});

// Denetçi (#108): satoshiskeyboard kartı "http/https 01:37'de 000" diyordu; aynı dakikada ALAN-ADI-KURULUM ölçümü http 200 (park),
// yalnız https 000. Bayat ölçüm sayfada 0; http ve https ayrı söylenir.
test('satoshiskeyboard: http/https tek "000" cümlesi yok, http 200 ayrı', () => {
  const g = gorunen(oku('satoshiskeyboard'));
  assert.equal(/http\/https 01:37'de 000/.test(g), false, 'bayat 000 cümlesi');
  assert.match(g, /(?<![\p{L}])http 200/u, 'http 200 (park) ölçümü yok (küçük harfle: "Http" değil)');
});

test('site haritası, llms.txt ve başka sayfa yeni portalları anmaz', () => {
  for (const f of ['sitemap.xml', 'llms.txt']) {
    const t = readFileSync(path.join(KOK, f), 'utf8');
    for (const y of YENI) assert.equal(new RegExp(`recla\\.app/${y}(?![\\w-])`).test(t), false, `${f} → /${y}`);
  }
  const htmller = [];
  const gez = (d) => {
    for (const a of readdirSync(d, { withFileTypes: true })) {
      if (['.git', 'node_modules', 'test', 'docs', 'outputs'].includes(a.name)) continue;
      const p = path.join(d, a.name);
      if (a.isDirectory()) gez(p); else if (a.name.endsWith('.html')) htmller.push(p);
    }
  };
  gez(KOK);
  for (const p of htmller) {
    const t = readFileSync(p, 'utf8');
    for (const y of YENI) {
      if (p.startsWith(path.join(KOK, y) + path.sep)) continue;
      assert.equal(new RegExp(`href="(?:https://recla\\.app)?/${y}(?:[/"#?])`).test(t), false, `${path.relative(KOK, p)} → /${y}`);
    }
  }
});

test('üreticide işletmeye özgü sabit yok (yol adları kodda 0)', () => {
  const kod = readFileSync(URETICI, 'utf8').toLowerCase();
  for (const y of [...KILITLI.filter((y) => y !== 'recla'), ...BASKA, ...YENI]) assert.equal(kod.includes(y), false, y);
});

test('başka robotun yolu bu dalda yok ve üretici ona basmaz', () => {
  const haric = JSON.parse(readFileSync(path.join(path.dirname(URETICI), 'portal-haric.json'), 'utf8'));
  for (const y of BASKA) {
    assert.ok(haric[y], `portal-haric.json → ${y}`);
    if (existsSync(path.join(KOK, y, 'index.html'))) assert.equal(oku(y).includes(IMZA), false, `/${y} kur_portal imzası taşıyor`);
  }
});

test('üretici kırmızı/yeşil sınaması geçer', { skip: !GIRDI_VAR && 'müşteri defteri yok' }, () => {
  const r = spawnSync('python3', [URETICI, '--sina'], { encoding: 'utf8' });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /kur_portal --sina: (\d+)\/\1 geçti/);
});

test('basılı portallar taze basıma bayt eşit (sayılar ve metin kaynak kayıttan)', { skip: !GIRDI_VAR && 'müşteri defteri yok' }, () => {
  const t = mkdtempSync(path.join(os.tmpdir(), 'portal-'));
  try {
    const r = spawnSync('python3', [URETICI], { encoding: 'utf8', env: { ...process.env, RECLA_HEDEF: t } });
    assert.equal(r.status, 0, r.stdout + r.stderr);
    for (const y of YENI) {
      assert.equal(readFileSync(path.join(t, y, 'index.html'), 'utf8'), oku(y), `/${y} taze basımla farklı: python3 tools/kur/kur_portal.py`);
    }
  } finally { rmSync(t, { recursive: true, force: true }); }
});
