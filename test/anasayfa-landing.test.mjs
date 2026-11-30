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
  // ana çağrı: /teshis'e giden tek alanlı form; etiketli adres alanı + gönderen düğme (a11y: görünür etiket yoksa aria-label şart)
  const hform = (h.match(/<form class="[^"]*\blp-hform\b[^"]*"[^>]*>[\s\S]*?<\/form>/) || [''])[0];
  if (!/\saction="\/teshis"/.test(hform) || !/<button class="lp-cta" type="submit"/.test(hform)) s.push('ana çağrı /teshis değil');
  else if (!/<input[^>]*\bname="site"[^>]*\baria-label="[^"]+"[^>]*\brequired\b|<input[^>]*\baria-label="[^"]+"[^>]*\bname="site"[^>]*\brequired\b/.test(hform)) s.push('ana çağrı adres alanı etiketsiz ya da zorunlu değil');
  for (const m of h.matchAll(/href="(\/[^"]*)"/g)) if (!yolVar(m[1])) s.push(`iç bağ karşılıksız: ${m[1]}`);
  return s;
}

// (a) düzeltmeleri (PR #178, 13 Eki · plan-anlik/20261013-LANDING-KANCA/06-PR178-SEO-OLCUM.md)
// 1 · JSON-LD inLanguage görünür dil düzeniyle tutarlı: sayfada EN yolu (dil düğmesi · /_dil/ sözlüğü · hreflang en) yoksa "en" yok.
export function dilSorun(h) {
  const enYolu = /data-dil="en"|\/_dil\/[0-9a-f]{10}\.js|hreflang="en/.test(h);
  const ld = [...h.matchAll(/"inLanguage":(\[[^\]]*\]|"[^"]*")/g)].map((m) => JSON.parse(m[1]));
  return enYolu ? [] : ld.filter((v) => [].concat(v).includes('en')).map((v) => `inLanguage ${JSON.stringify(v)} ama EN yolu yok`);
}
// 2 · ilk HTML'de boş başlık öğesi (h1-h6) 0 (Focus R149 başlık hiyerarşisi; JS ile dolan kart adı başlık değil).
export function bosBaslik(h) {
  const govde = h.split('</head>')[1] || '';
  return [...govde.matchAll(/<h([1-6])\b[^>]*>([\s\S]*?)<\/h\1>/g)].filter((m) => !m[2].replace(/<[^>]+>/g, '').trim()).map((m) => `boş h${m[1]}: ${m[0].slice(0, 60)}`);
}
// 3 · ana sayfadan bağlanan her iç SAYFA site haritasında (JSON uçları ve çapa hariç). Bilerek indekslenmeyen sayfa (vercel.json
//     X-Robots-Tag noindex: /app, /yatirimci) haritaya girmez; site_harita.py ile aynı kural.
const NOINDEX = VERCEL.headers.filter((x) => x.headers.some((k) => k.key === 'X-Robots-Tag' && /noindex/.test(k.value)))
  .map((x) => new RegExp('^' + x.source.replace(/\/:[a-z]+\*/gi, '(?:/.*)?').replace(/:[a-z]+(\([^)]*\))?/gi, '[^/]+') + '$'));
const indekssiz = (y) => NOINDEX.some((r) => r.test(y));
export function haritaSorun(h, xml) {
  const loc = new Set([...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].trim()));
  const yollar = [...new Set([...h.matchAll(/href="(\/[^"#?]*)/g)].map((m) => m[1]))].filter((y) => y !== '/' && !/\.[a-z0-9]+$/i.test(y) && !indekssiz(y));
  return yollar.filter((y) => !loc.has('https://recla.app' + y.replace(/\/$/, ''))).map((y) => `site haritasında yok: ${y}`);
}
// 4 · llms.txt'te "teşhis formu" diye anılan bağ /teshis'e gider ve karşılığı var (parantez içindeki geçiş anlatım, bağ değil).
export function llmsSorun(t) {
  const s = [];
  for (const m of t.matchAll(/\]\((https:\/\/recla\.app(\/[^)\s]*))\): [^\n(]*teşhis formu/g)) {
    if (!/^\/teshis(#|$)/.test(m[2])) s.push(`llms teşhis formu bağı ${m[1]}`);
    else if (!yolVar(m[2])) s.push(`llms teşhis formu bağı karşılıksız ${m[1]}`);
  }
  if (!/\]\(https:\/\/recla\.app\/teshis\): [^\n(]*teşhis formu/.test(t)) s.push('llms: teşhis formu satırı yok');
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
    [ANA.replace('action="/teshis"', 'action="/baska"'), 'ana çağrı /teshis değil'],
    [ANA.replace(' aria-label="Web sitenin adresi"', ''), 'ana çağrı adres alanı etiketsiz'],
  ];
  for (const [h, bek] of kirmizi) assert.ok(landingSorun(h).some((x) => x.startsWith(bek)), `${bek} yakalanmadı: ${landingSorun(h).join(' | ')}`);
});

const XML = readFileSync(path.join(KOK, 'sitemap.xml'), 'utf8');
const LLMS = readFileSync(path.join(KOK, 'llms.txt'), 'utf8');
test('(a) dil · boş başlık · site haritası · llms.txt teşhis formu yolu', () => {
  assert.deepEqual([...dilSorun(ANA), ...bosBaslik(ANA), ...haritaSorun(ANA, XML), ...llmsSorun(LLMS)], []);
});
test('(a) kırmızı örnekler: "en" geri gelirse · boş h2 · haritada olmayan bağ · llms formu ana sayfaya giderse durur', () => {
  assert.equal(dilSorun(ANA.replace('"inLanguage":["tr"]', '"inLanguage":["tr","en"]')).length, 1);
  assert.equal(dilSorun(ANA.replace('"inLanguage":["tr"]', '"inLanguage":["tr","en"]').replace('</body>', '<button data-dil="en">EN</button></body>')).length, 0);   // EN yolu varsa "en" yerinde
  assert.equal(bosBaslik(ANA.replace('<div id="sb-kart-ad"></div>', '<h2 id="sb-kart-ad"></h2>')).length, 1);
  assert.equal(bosBaslik('<head></head><h3> <span></span> </h3><h1>x</h1>').length, 1);
  assert.ok(indekssiz('/app') && indekssiz('/yatirimci') && !indekssiz('/sahne/fabrika') && !indekssiz('/vaka'));
  assert.deepEqual(haritaSorun(ANA, XML.replace(/\s*<url>\s*<loc>https:\/\/recla\.app\/sahne\/fabrika<\/loc>[\s\S]*?<\/url>/, '')), ['site haritasında yok: /sahne/fabrika']);
  assert.deepEqual(llmsSorun(LLMS.replace('](https://recla.app/teshis): Teklif', '](https://recla.app/): Teklif')), ['llms teşhis formu bağı https://recla.app/', 'llms: teşhis formu satırı yok']);
  assert.equal(llmsSorun(LLMS.replace('](https://recla.app/teshis): Teklif', '](https://recla.app/teshiss): Teklif')).length, 2);
});

// §BJ (13 Eki, kullanıcı "menu katmani icin evet" · DKS §BJ): h1 = "Müşterin seni arıyor" etiketi (Focus R097: title ile ortak anahtar
// sözcük "müşteri") · menü ikinci katmanı: kartlar, teşhis çıktısı, 10 SSS (/sss'ten) + FAQPage, son güncelleme.
const katla = (s) => s.toLocaleLowerCase('tr-TR');
export function h1Sorun(h) {
  const govde = h.split('</head>')[1] || '';
  const h1 = [...govde.matchAll(/<h1\b[^>]*>([\s\S]*?)<\/h1>/g)].map((m) => m[1].replace(/<[^>]+>/g, '').trim());
  const title = (h.match(/<title>([^<]*)<\/title>/) || [])[1] || '';
  const s = [];
  if (h1.length !== 1) s.push(`h1 sayısı ${h1.length}`);
  else if (!katla(h1[0]).includes('müşteri')) s.push(`h1 "müşteri" taşımıyor: ${h1[0]}`);
  else if (!katla(title).includes('müşteri')) s.push(`title ile h1 ortak anahtar sözcük yok: ${title}`);
  return s;
}
// A5 (AI Automation, WEO Implementation Plan ASR:33): «create an FAQ section on the landing page with 10 relevant» · A6 «Add a visible
// last updated date». The Reader 21 Kas (recla-bilinc#640): «AI Automation ve Strategic Marketing uzmanlarinin dediklerini yapacaksin».
// DKS §BL'nin (13 Eki: SSS menüde, FAQPage yalnız /sss'te) yerine: 10 SSS ana sayfanın GÖVDESİNDE (<section id="sss">), FAQPage ana
// sayfada 1 ve görünür soru/cevapla birebir; /sss'teki FAQPage kalır; soruların adı /sss ile aynı; görünür «Son güncelleme».
const SSS = readFileSync(new URL('../sss/index.html', import.meta.url), 'utf8');
const faqDugum = (h) => [...h.matchAll(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]))
  .flatMap((d) => d['@graph'] || [d]).filter((n) => n['@type'] === 'FAQPage');
const duz = (x) => x.replace(/<code class="k"[^>]*>[\s\S]*?<\/code>/g, '').replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
export function faqSorun(h, sss = SSS) {
  const s = [];
  const fa = faqDugum(h);
  if (fa.length !== 1) s.push(`ana sayfada FAQPage ${fa.length} (1 olmalı)`);
  const f = faqDugum(sss);
  if (f.length !== 1) return [...s, `/sss'te FAQPage ${f.length} (1 olmalı)`];
  const govde = (h.match(/<main[\s\S]*?<\/main>/) || [''])[0];
  const bolum = (govde.match(/<section class="lp-sss" id="sss"[\s\S]*?<\/section>/) || [''])[0];
  const cift = [...bolum.matchAll(/<details><summary>([^<]*)<\/summary><div class="cevap">([\s\S]*?)<\/div><\/details>/g)].map((m) => [m[1], duz(m[2])]);
  if (cift.length !== 10) s.push(`ana sayfa gövdesinde ${cift.length} details (10 olmalı)`);
  const ad = f[0].mainEntity.map((q) => q.name).slice(0, cift.length);
  ad.forEach((q, i) => { if (q !== cift[i][0]) s.push(`soru ${i + 1}: "${cift[i][0]}" /sss'te "${q}"`); });
  if (fa.length === 1) cift.forEach(([q, a], i) => {
    const e = fa[0].mainEntity[i];
    if (!e || e.name !== q || e.acceptedAnswer.text !== a) s.push(`FAQPage ${i + 1} görünür soru/cevapla aynı değil`);
  });
  if (!/<a href="\/sss"[^>]*>Bütün sorular →<\/a>/.test(bolum)) s.push('SSS bölümünde /sss "Bütün sorular" bağı yok');
  if (!/Son güncelleme: <time datetime="\d{4}-\d\d-\d\d">/.test(bolum)) s.push('SSS bölümünde görünür son güncelleme yok');
  return s;
}
test('§BJ/A5: h1 tek ve "müşteri" taşıyor · ana sayfa gövdesinde 10 SSS + FAQPage 1 (görünürle birebir) · /sss sayfasında 1', () => {
  assert.deepEqual([...h1Sorun(ANA), ...faqSorun(ANA), ...bosBaslik(ANA)], []);
  assert.equal(faqSorun(ANA).length, 0);
});
test('§BJ kırmızı örnekler: h1 eski hâli · ikinci h1 · eksik/fazla details · boş h3 durur', () => {
  const eski = ANA.replace('<h1 class="lp-ust">Müşterin seni arıyor</h1>', '<p class="lp-ust">Müşterin seni arıyor</p>')
    .replace('<p class="lp-birim" style="margin:2px 0 0">Seni arayana senin yerine kim çıkıyor?</p>', '<h1 class="lp-birim" style="margin:2px 0 0">Seni arayana senin yerine kim çıkıyor?</h1>');
  assert.deepEqual(h1Sorun(eski), ['h1 "müşteri" taşımıyor: Seni arayana senin yerine kim çıkıyor?']);
  assert.deepEqual(h1Sorun(ANA.replace('</main>', '<h1>Recla</h1></main>')), ['h1 sayısı 2']);
  assert.ok(h1Sorun(ANA.replace(/<title>[^<]*<\/title>/, '<title>Recla</title>'))[0].startsWith('title ile h1 ortak'));
  assert.deepEqual(faqSorun(ANA.replace(/<details><summary>Ne kadar sürer\?<\/summary>[\s\S]*?<\/details>/, '')).slice(0, 1), ['ana sayfa gövdesinde 9 details (10 olmalı)']);
  assert.deepEqual(faqSorun(ANA.replace('</head>', '<script type="application/ld+json">{"@type":"FAQPage","mainEntity":[]}</script></head>')), ['ana sayfada FAQPage 2 (1 olmalı)']);
  assert.ok(faqSorun(ANA.replace('Şifre yok. Kendi', 'Şifre gerekmez. Kendi')).some((x) => x.startsWith('FAQPage 6 görünür')));
  assert.deepEqual(faqSorun(ANA.replace(/Son güncelleme: <time/, 'Güncel: <time')), ['SSS bölümünde görünür son güncelleme yok']);
  assert.deepEqual(faqSorun(ANA, SSS.replace(/"@type":\s*"FAQPage"/, '"@type":"WebPage"')), ["/sss'te FAQPage 0 (1 olmalı)"]);
  assert.deepEqual(faqSorun(ANA.replace('>Bütün sorular →</a>', '>Hepsi</a>')), ['SSS bölümünde /sss "Bütün sorular" bağı yok']);
  assert.equal(faqSorun(ANA.replace('<summary>Garanti veriyor musunuz?</summary>', '<summary>Garanti var mı?</summary>')).length, 2);
  assert.equal(bosBaslik(ANA.replace('<h3>Yasal</h3>', '<h3></h3>')).length, 1);
});
