// recla-bilinc#794 + #797 · WEO 329 [#21838] «Definition and summary blocks» · [#21824] «Source transparency» ·
// [#21839] «Related-content linking». 29 /cevap/ yazısında (28 + #817 en-iyi-yapay-zeka-hangisi): «Kısa cevap» etiketli cevap-önce paragrafı, metinde bağlantısı verilen
// kaynakların «Kaynaklar» bölümü (uydurma yok: her girdi yazının metninde zaten bağlantılı) ve 3-5 «İlgili cevaplar» bağlantısı
// (aynı küme önce; tercih edilen /cevap/<slug> biçimi; hedef var; kendisi ve hreflang ikizi yok). Üretici: tools/kur/ka22_seo.py
// (yazilar); etiketler sayfanın tembel sözlüğünde TR + EN. Saf dosya okuması + stdlib python → CI'da da koşar.
//   node --test test/cevap-bloklari.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const YAZI = readdirSync(path.join(KOK, 'cevap')).filter((d) => existsSync(path.join(KOK, 'cevap', d, 'index.html'))).sort();
const oku = (d) => readFileSync(path.join(KOK, 'cevap', d, 'index.html'), 'utf8');
const ILGILI = /<section class="bolum"(?: id="ilgili")?><h2><span data-i18n="\w+">(?:İlgili cevaplar|Related answers)<\/span><\/h2><ul class="liste">([\s\S]*?)<\/ul>[\s\S]*?<\/section>/;
const KAYNAK = /<section class="bolum" id="kaynaklar">[\s\S]*?<ul class="liste">([\s\S]*?)<\/ul><\/section>/;

function sozluk(h) {
  const oz = h.match(/\/_dil\/([0-9a-f]{10})\.js/)[1];
  const t = readFileSync(path.join(KOK, '_dil', oz + '.js'), 'utf8');
  return JSON.parse(t.slice(t.indexOf('=[') + 1, t.lastIndexOf(']') + 1));
}

export function sorunlar(d, h) {
  const s = [];
  // özet bloğu: etiket, hemen ardından cevap-önce paragraf (FAQPage ilk cevabı p.kisa; cevap-sayfalari testi)
  if (!/<p class="eksen" id="kisa-cevap"><strong><span data-i18n="g794o">(?:Kısa cevap|Short answer)<\/span><\/strong><\/p><p class="kisa"/.test(h)) s.push(`${d}: özet bloğu`);
  // ilgili: 3-5, tercih edilen biçim, hedef var, kendisi ve ikizi yok, yinelenen yok
  const m = h.match(ILGILI);
  if (!m) s.push(`${d}: İlgili cevaplar yok`);
  else {
    const bag = [...m[1].matchAll(/<a href="([^"]+)"/g)].map((x) => x[1]);
    if (bag.length < 3 || bag.length > 5) s.push(`${d}: ilgili ${bag.length}`);
    const ikiz = [...h.matchAll(/hreflang="(?:tr|en)" href="https:\/\/recla\.app\/cevap\/([^"]+)"/g)].map((x) => x[1]);
    for (const b of bag) {
      const y = b.match(/^\/cevap\/([a-z0-9-]+)$/);
      if (!y) { s.push(`${d}: biçim ${b}`); continue; }
      if (!existsSync(path.join(KOK, 'cevap', y[1], 'index.html'))) s.push(`${d}: ölü ${b}`);
      if (y[1] === d || ikiz.includes(y[1])) s.push(`${d}: kendisi/ikizi ${b}`);
    }
    if (new Set(bag).size !== bag.length) s.push(`${d}: yinelenen ilgili`);
  }
  // kaynaklar: her girdi yazının metninde (Kaynaklar ve İlgili bölümü dışında) zaten bağlantılı
  const k = h.match(KAYNAK);
  if (k) {
    const govde = h.replace(KAYNAK, '').replace(ILGILI, '');
    const kay = [...k[1].matchAll(/<a href="([^"]+)"/g)].map((x) => x[1].replace(/&amp;/g, '&'));
    if (!kay.length) s.push(`${d}: boş Kaynaklar`);
    for (const u of kay) {
      const yerel = u.startsWith('https://recla.app/') ? u.slice('https://recla.app'.length) : null;
      if (!govde.includes(`href="${yerel ?? u.replace(/&/g, '&amp;')}"`) && !govde.includes(`href="${yerel ?? u}"`)) s.push(`${d}: uydurma kaynak ${u}`);
    }
  }
  // etiketlerin TR + EN sözlük karşılığı
  const [tr, en] = sozluk(h);
  for (const a of [...h.matchAll(/data-i18n="(g79[47]\w)"/g)].map((x) => x[1])) for (const [ad, x] of [['TR', tr], ['EN', en]]) if (Object.keys(x).length && !x[a]) s.push(`${d}: ${ad} sözlükte ${a} yok`);
  return s;
}

test('/cevap/ 29/29: özet bloğu · İlgili cevaplar 3-5 · Kaynaklar yalnız metindeki bağlantılardan (#794 #797)', () => {
  assert.equal(YAZI.length, 29);   // #817: 28 + en-iyi-yapay-zeka-hangisi
  const s = YAZI.flatMap((d) => sorunlar(d, oku(d)));
  assert.deepEqual(s, []);
  const kaynakli = YAZI.filter((d) => KAYNAK.test(oku(d)));
  assert.ok(kaynakli.length >= 20, `Kaynaklar bölümlü yazı ${kaynakli.length}`);
  // kaynaksız yazıda metinde dış bağlantı ya da Recla kaydı yok (bölüm bilerek basılmadı, boş bölüm yok)
  for (const d of YAZI.filter((x) => !kaynakli.includes(x))) {
    const h = oku(d); const g = h.slice(h.indexOf('class="m-yazi-giris"'), h.indexOf('<section class="son"')).replace(ILGILI, '');
    assert.ok(!/href="https?:\/\/(?!(?:www\.)?recla\.app)/.test(g) && !/href="\/(?:vaka\/|robots\/[a-z0-9-]+\/log"|robots\/hareket")/.test(g), `${d}: kaynak var ama bölüm yok`);
  }
});

test('kırmızı: uydurma kaynak, eksik özet, 2 ilgili ve ölü ilgili yakalanır', () => {
  const d = 'geo-nedir-generative-engine-optimization-ve-aeo-farki', h = oku(d);
  assert.ok(sorunlar(d, h.replace('<ul class="liste"><li data-kova="degil" data-neden="yönlendirme">', '<ul class="liste"><li><a href="https://ornek.invalid/x">x</a></li><li data-kova="degil" data-neden="yönlendirme">'))
    .some((x) => x.includes('uydurma kaynak')));
  assert.ok(sorunlar(d, h.replace(/<p class="eksen" id="kisa-cevap">.*?<\/p>/, '')).some((x) => x.includes('özet bloğu')));
  const iki = h.replace(ILGILI, (m, ul) => m.replace(ul, ul.split('</li>').slice(0, 2).join('</li>') + '</li>'));
  assert.ok(sorunlar(d, iki).some((x) => x.includes('ilgili 2')));
  assert.ok(sorunlar(d, h.replace(ILGILI, (m) => m.replace(/href="\/cevap\/[a-z0-9-]+"/, 'href="/cevap/yok-boyle"'))).some((x) => x.includes('ölü')));
});

test('üretici: ka22_seo.yazilar ikinci koşu ±0, küme kuralı aynı kümeyi önce seçer', () => {
  const py = `
import sys, pathlib; sys.path.insert(0, 'tools/kur'); import ka22_seo as S
son = {str(p.relative_to(S.KOK)): p.read_text(encoding='utf-8') for p in sorted((S.KOK / 'cevap').glob('*/index.html'))}
once = dict(son); son2, dosya, ad, rapor = S.yazilar(dict(son))
print(son2 == once and dosya == {} and ad == {})
k = [S.yazi_kunye(once[r], r) for r in once]; a = {x['slug']: x for x in k}
x = a['chatgpt-isletmem-cikmiyor-yapay-zekada-uste-cikmak-icin-ne-yapmaliyim']; sec = S.ilgili_sec(x, k)
print(3 <= len(sec) <= 5 and all((y['konu'], y['asama']) == (x['konu'], x['asama']) for y in sec))
`;
  const r = spawnSync('python3', ['-c', py], { cwd: KOK, encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  assert.deepEqual(r.stdout.trim().split('\n'), ['True', 'True'], r.stdout);
});
