// DKS §O (12 Eki) · denetçi #164 r2 B1: /cevap/ sayfalarında JSON-LD WebPage.author = #kurum (robot yazar beyanıyla tutarlı, kişi 0).
// Üretici: tools/kur/ka22_seo.py (yazar adımı). Saf dosya okuması + stdlib python → CI'da da koşar (depo dışı disk yok).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const KURUM = 'https://recla.app/#kurum';

export function yazarSorunu(h) {
  const dugum = [];
  for (const m of h.matchAll(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)) {
    const j = JSON.parse(m[1]);
    for (const n of (j['@graph'] || [j])) if (n['@type'] === 'WebPage') dugum.push(n);
  }
  const gorunur = h.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
  const robot = /(?:Yazan|Written by)\s*:?\s*(?:Recla'nın cevap probotu|Recla's answer probot)/.test(gorunur);
  if (!robot) return 'görünür robot yazar beyanı yok';
  if (dugum.length !== 1) return `WebPage ${dugum.length}`;
  const a = dugum[0].author;
  if (!a) return 'author yok';
  if (a['@id'] !== KURUM) return `author ${JSON.stringify(a)} (kurum değil)`;
  if (/"@type"\s*:\s*"Person"[^}]*"@id"\s*:\s*"[^"]*#kurucu"/.test(h)) return 'kişi yazar düğümü var';
  return null;
}

test('/cevap/ 29/29: WebPage.author = #kurum, görünür robot yazar beyanı var, kişi yazar 0 (DKS §O)', () => {
  const ss = readdirSync(path.join(KOK, 'cevap')).filter((d) => existsSync(path.join(KOK, 'cevap', d, 'index.html')));
  assert.ok(ss.length >= 29, `cevap sayfası ${ss.length}`);
  const sorun = ss.map((d) => [d, yazarSorunu(readFileSync(path.join(KOK, 'cevap', d, 'index.html'), 'utf8'))]).filter((x) => x[1]);
  assert.deepEqual(sorun, []);
});

test('kırmızı: author silinmiş / kişi yapılmış sayfa yakalanır', () => {
  const h = readFileSync(path.join(KOK, 'cevap/musteri-takip-programi/index.html'), 'utf8');
  assert.equal(yazarSorunu(h), null);
  assert.equal(yazarSorunu(h.replace(',"author":{"@id":"https://recla.app/#kurum"}', '')), 'author yok');
  assert.match(yazarSorunu(h.replace('"author":{"@id":"https://recla.app/#kurum"}', '"author":{"@id":"https://recla.app/#kurucu"}')), /kurum değil/);
});

test('üretici kırmızı/yeşil: ka22_seo.yazar robot beyanlı sayfaya #kurum yazar, beyansız sayfaya yazmaz, ikinci koşu 0', () => {
  const py = `
import sys, json; sys.path.insert(0, 'tools/kur'); import ka22_seo as S
ld = '<script type="application/ld+json">' + json.dumps({"@graph": [{"@type": "WebPage", "@id": "x#sayfa"}]}) + '</script>'
robot = '<html><head>' + ld + '</head><body><main><p>Yazan: Recla\\'nın cevap probotu, bir yapay zekâ.</p></main></body></html>'
h, e, k = S.yazar(robot, 'cevap/x/index.html'); print(e == 1 and k == 0 and '"author":{"@id":"https://recla.app/#kurum"}' in h)
print(S.yazar(h, 'cevap/x/index.html')[1:] == (0, 0))
beyansiz = robot.replace("Yazan: Recla\\'nın cevap probotu, bir yapay zekâ.", 'Merhaba.')
h2, e2, k2 = S.yazar(beyansiz, 'cevap/x/index.html'); print(h2 == beyansiz and e2 == 0 and k2 == 1)
print(S.yazar(robot, 'vaka/x/index.html') == (robot, 0, 0))
`;
  const r = spawnSync('python3', ['-c', py], { cwd: KOK, encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  assert.deepEqual(r.stdout.trim().split('\n'), ['True', 'True', 'True', 'True'], r.stdout);
});

// recla-bilinc#735 (SEO-TEMEL SIRA 3-4): her /cevap/ yazısında tek Article (#makale) · datePublished ≤ dateModified ·
// dateModified = WebPage.dateModified (= sitemap lastmod) · author = #kurum · mainEntityOfPage = WebPage. Üretici: ka22_seo.makale.
export function makaleSorunu(h) {
  const g = [];
  for (const m of h.matchAll(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)) g.push(...(JSON.parse(m[1])['@graph'] || []));
  const a = g.filter((n) => n['@type'] === 'Article'), w = g.filter((n) => n['@type'] === 'WebPage');
  if (a.length !== 1) return `Article ${a.length}`;
  const [x] = a, gun = /^\d{4}-\d{2}-\d{2}$/;
  if (!gun.test(x.datePublished || '') || !gun.test(x.dateModified || '')) return 'tarih yok';
  if (x.datePublished > x.dateModified) return 'datePublished > dateModified';
  if (w.length !== 1 || x.dateModified !== w[0].dateModified) return 'dateModified WebPage ile ayrı';
  if (x.author?.['@id'] !== KURUM) return 'author #kurum değil';
  if (x.mainEntityOfPage?.['@id'] !== w[0]['@id']) return 'mainEntityOfPage WebPage değil';
  if (!x.headline || x.headline.length > 110) return 'headline';
  return null;
}

test('/cevap/ 29/29: Article datePublished · dateModified · author (#735)', () => {
  const ss = readdirSync(path.join(KOK, 'cevap')).filter((d) => existsSync(path.join(KOK, 'cevap', d, 'index.html')));
  const sorun = ss.map((d) => [d, makaleSorunu(readFileSync(path.join(KOK, 'cevap', d, 'index.html'), 'utf8'))]).filter((x) => x[1]);
  assert.deepEqual(sorun, []);
  const h = readFileSync(path.join(KOK, 'cevap/musteri-takip-programi/index.html'), 'utf8');
  assert.equal(makaleSorunu(h.replace(/,\{"@type":"Article"[^]*?"publisher":\{"@id":"[^"]+"\}\}/, '')), 'Article 0');
  assert.equal(makaleSorunu(h.replace(/"datePublished":"[^"]+"/, '"datePublished":"2099-01-01"')), 'datePublished > dateModified');
});

// recla-bilinc#798 · WEO 331: og:type article + article:published_time/modified_time + görünür yayın günü, Article tarihleriyle birebir.
test('/cevap/ 29/29: og:type article, article:*_time ve görünür «Yayın/Published» = Article tarihleri (#798)', () => {
  const ss = readdirSync(path.join(KOK, 'cevap')).filter((d) => existsSync(path.join(KOK, 'cevap', d, 'index.html')));
  const sorun = [];
  for (const d of ss) {
    const h = readFileSync(path.join(KOK, 'cevap', d, 'index.html'), 'utf8');
    let a = null;
    for (const m of h.matchAll(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)) for (const n of JSON.parse(m[1])['@graph'] || []) if (n['@type'] === 'Article') a = n;
    if (!a) { sorun.push(`${d}: Article yok`); continue; }
    if (!h.includes('<meta property="og:type" content="article">') || h.includes('<meta property="og:type" content="website">')) sorun.push(`${d}: og:type`);
    if (!h.includes(`<meta property="article:published_time" content="${a.datePublished}">`)) sorun.push(`${d}: published_time`);
    if (!h.includes(`<meta property="article:modified_time" content="${a.dateModified}">`)) sorun.push(`${d}: modified_time`);
    if (!new RegExp(`<p class="r-guncel">(?:Yayın|Published): <time datetime="${a.datePublished}">[^<]+</time> · (?:Son güncelleme|Last updated): <time datetime="${a.dateModified}">`).test(h)) sorun.push(`${d}: görünür tarih`);
  }
  assert.deepEqual(sorun, []);
});

test('site_harita.tarih_yaz article:modified_time\'ı da JSON-LD dateModified ile birlikte yazar (#798, denetçi bulgusu)', () => {
  const py = `
import sys, re, types; sys.path.insert(0, 'tools/kur')
O = types.ModuleType('kur_ortak'); O.tarih_uzun = lambda g: '%d Ocak %d' % (g.day, g.year); O._AY_EN = {1: 'January'}; O.tarih_coz = lambda u: None
sys.modules['kur_ortak'] = O   # ölçüm kökü gerektirmeyen yalın sınama (CI ve yerel)
import site_harita as S
h = open('cevap/musteri-nasil-bulunur/index.html', encoding='utf-8').read(); h2 = S.tarih_yaz(h, '2099-01-02')
print(re.findall(r'article:modified_time" content="([^"]+)', h2) == ['2099-01-02'] and {g for _, g in S.beyanlar(h2)} == {'2099-01-02'})
`;
  const r = spawnSync('python3', ['-c', py], { cwd: KOK, encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  assert.equal(r.stdout.trim(), 'True');
});
