// Ana sayfa = landing standartı (13 Eki 2026 · şef oturumu, kullanıcı "landing page standartini etkinlestir.").
// Kaynak: origin/prototip/landing-beyin:prototip/landing-kose/index.html (tasarım + metin AYNEN; metin aday B2, DKS §BH geçici).
// Üretime uyarlama kapısı: indekslenir (noindex 0) · kanonik https://recla.app/ · prototip araçları 0 (lp-aday · ?ust/?sol · ?gom)
// · /prototip/ bağı 0 · canlı çip /sahne/fabrika · ölçüm (olcum.js) + çerez tercihi bağı · sahne.js canlı veri · iç bağların dosyası var.
//   node --test test/anasayfa-landing.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ANA = readFileSync(path.join(KOK, 'index.html'), 'utf8');
const VERCEL = JSON.parse(readFileSync(path.join(KOK, 'vercel.json'), 'utf8'));

// iç yol → depoda karşılığı (cleanUrls: /x → x.html | x/index.html; vercel.json rewrite kaynağı da sayılır)
function yolVar(y) {
  const p = y.split('#')[0].split('?')[0].replace(/^\//, '').replace(/\/$/, '');
  if (p === '') return existsSync(path.join(KOK, 'index.html'));
  if (VERCEL.rewrites.some((r) => r.source === '/' + p)) return true;
  return [p, p + '.html', p + '/index.html'].some((d) => existsSync(path.join(KOK, d)));
}

export function landingSorun(h) {
  const s = [];
  const head = h.split('</head>')[0];
  if (/<meta name="robots"[^>]*noindex/i.test(head)) s.push('noindex var');
  if (!/<meta name="robots" content="index,follow">/.test(head)) s.push('robots index,follow yok');
  const kan = [...head.matchAll(/<link rel="canonical" href="([^"]*)">/g)].map((m) => m[1]);
  if (kan.length !== 1 || kan[0] !== 'https://recla.app/') s.push(`kanonik ${JSON.stringify(kan)}`);
  for (const [ad, rx] of [['og:url', /property="og:url" content="https:\/\/recla\.app\/"/], ['og:image', /property="og:image" content="https:\/\/recla\.app\/public\/og-cover\.png"/],
    ['twitter:card', /name="twitter:card" content="summary_large_image"/], ['JSON-LD #kurum', /"@id":"https:\/\/recla\.app\/#kurum"/],
    ['apple-touch-icon', /rel="apple-touch-icon" href="\/apple-touch-icon\.png"/], ['theme-color', /name="theme-color"/]]) if (!rx.test(head)) s.push(`${ad} yok`);
  if (/\/prototip\//.test(h)) s.push('/prototip/ bağı var');
  if (/lp-aday|lpAday|get\("ust"\)|get\("sol"\)|gom=1|Yazı adayı/.test(h)) s.push('prototip aracı kalıntısı');
  if (!/<script defer src="\/assets\/olcum\.js\?v=[0-9a-f]+" data-uc="vercel" data-clarity="[a-z0-9]+"><\/script>/.test(h)) s.push('olcum.js yok');
  if (!/href="\/kvkk#cerezler" data-olcum-tercih/.test(h)) s.push('çerez tercihi bağı yok');
  if (!/<script src="\/assets\/sahne-beyin\/sahne\.js" defer><\/script>/.test(h)) s.push('sahne.js yok');
  if (!/id="sb-durum"[^>]*href="\/sahne\/fabrika"/.test(h)) s.push('canlı çip /sahne/fabrika değil');
  if (!/<a class="lp-cta" href="\/teshis"/.test(h)) s.push('ana çağrı /teshis değil');
  for (const m of h.matchAll(/href="(\/[^"]*)"/g)) if (!yolVar(m[1])) s.push(`iç bağ karşılıksız: ${m[1]}`);
  return s;
}

test('ana sayfa landing standartı: indekslenir, kanonik, prototip aracı 0, ölçüm + çerez + sahne çalışır, iç bağ karşılıklı', () => {
  assert.deepEqual(landingSorun(ANA), []);
});

test('ana sayfa landing standartı: tasarım yuvaları yerinde (sahne tuvali, menü, tek çağrı)', () => {
  for (const k of ['id="sb-tuval"', 'id="lp-menu-d"', 'id="lp-panel"', 'class="lp-baslik"', 'class="lp-cta"', 'id="sb-sayi"']) assert.ok(ANA.includes(k), k);
  assert.equal((ANA.match(/class="lp-cta"/g) || []).length, 1, 'tek ana çağrı');
});

test('kırmızı örnekler: noindex · /prototip bağı · aday betiği · ölçüm kaybı · karşılıksız bağ durur', () => {
  const kirmizi = [
    [ANA.replace('<meta name="robots" content="index,follow">', '<meta name="robots" content="noindex, nofollow">'), 'noindex var'],
    [ANA.replace('href="/sahne/fabrika"', 'href="/prototip/fabrika"'), '/prototip/ bağı var'],
    [ANA.replace('</body>', '<script id="lp-aday" type="application/json">[]</script></body>'), 'prototip aracı kalıntısı'],
    [ANA.replace(/<script defer src="\/assets\/olcum\.js[^>]*><\/script>/, ''), 'olcum.js yok'],
    [ANA.replace(' data-olcum-tercih', ''), 'çerez tercihi bağı yok'],
    [ANA.replace('href="https://recla.app/">', 'href="https://recla.app/prototip/landing-kose/">'), 'kanonik'],
    [ANA.replace('href="/vaka">', 'href="/olmayan-sayfa">'), 'iç bağ karşılıksız: /olmayan-sayfa'],
  ];
  for (const [h, bek] of kirmizi) assert.ok(landingSorun(h).some((x) => x.startsWith(bek)), `${bek} yakalanmadı: ${landingSorun(h).join(' | ')}`);
});
