// SWP #7 + #8 (13 Eki, #162 sonrası): tek kaynak tools/kur/site_harita.py (dürüst tarih _tarih + beyan yazımı).
// #7: /cevap/ 28/28 görünür tarih (TR "Son güncelleme" · EN "Last updated") = dateModified = sitemap lastmod · tarih satırı içerik sayılmaz.
// #8: sitemap'te /robots/<rol>/log 0 (K1, scUvUjUp ASR:43) · her adresin dosyası var (site_harita --denetle).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { diskYok } from './_ortam.mjs';   // site_harita/kur_ortak içe aktarımı depo dışı ölçüm kökünü ister (CI'da yok)
const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const oku = (r) => readFileSync(path.join(KOK, r), 'utf8');

test('SWP #8: sitemap\'te /robots/<rol>/log 0 ve her adresin dosyası depoda (saf dosya okuması, CI dahil)', () => {
  const sm = oku('sitemap.xml');
  assert.equal((sm.match(/\/robots\/[^<]+\/log/g) || []).length, 0);
  const yok = [...sm.matchAll(/<loc>https:\/\/recla\.app\/?([^<]*)<\/loc>/g)].map((m) => m[1].replace(/\/$/, ''))
    .filter((u) => ![u ? `${u}/index.html` : 'index.html', `${u}.html`].some((f) => existsSync(path.join(KOK, f))));
  assert.deepEqual(yok, []);
});

test('SWP #8: site_harita --denetle sorun 0 (dosya var · kanonik · noindex 0 · beyan = lastmod)', { skip: diskYok() }, () => {
  const r = spawnSync('python3', ['tools/kur/site_harita.py', '--denetle'], { cwd: KOK, encoding: 'utf8' });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /adres \(aynı\) · llms aynı · tarih beyanı 0 sayfa · sorun 0/);   // üretici yeniden basınca fark 0
  assert.equal((oku('sitemap.xml').match(/\/robots\/[^<]+\/log/g) || []).length, 0);
});

test('SWP #7: /cevap/ her sayfada tek görünür tarih = dateModified = sitemap lastmod (TR + EN)', () => {
  const sm = oku('sitemap.xml');
  const sayfalar = readdirSync(path.join(KOK, 'cevap')).filter((d) => existsSync(path.join(KOK, 'cevap', d, 'index.html')));
  assert.ok(sayfalar.length >= 28, `cevap sayfası ${sayfalar.length}`);
  for (const d of sayfalar) {
    const h = oku(`cevap/${d}/index.html`);
    const t = [...h.matchAll(/(?:Son güncelleme|Last updated):\s*<time datetime="([^"]+)"/g)].map((m) => m[1]);
    const dm = [...h.matchAll(/"dateModified"\s*:\s*"([^"]+)"/g)].map((m) => m[1]);
    const lm = (sm.match(new RegExp(`<loc>https://recla\\.app/cevap/${d}</loc>\\s*<lastmod>([^<]+)</lastmod>`)) || [])[1];
    assert.equal(t.length, 1, `${d}: görünür tarih ${t.length}`);
    assert.ok(dm.every((x) => x === t[0]) && lm === t[0], `${d}: görünür ${t[0]} · dateModified ${dm} · lastmod ${lm}`);
  }
});

test('SWP #7 kırmızı: tarih satırı (TR/EN) içerik anahtarını değiştirmez; gövde değişirse değiştirir; EN ayrık beyan kapıda görünür', { skip: diskYok() }, () => {
  const py = `
import sys; sys.path.insert(0, 'tools/kur'); import kur_ortak as O, site_harita as S
a = '<main><p>Cevap.</p></main>'
tr = '<main><p>Cevap.</p><p class="r-guncel">Son güncelleme: <time datetime="2026-10-11">11 Ekim 2026</time></p></main>'
en = '<main><p>Cevap.</p><p class="r-guncel">Last updated: <time datetime="2026-10-05">October 5, 2026</time></p></main>'
print(O.tarih_anahtari(a) == O.tarih_anahtari(tr) == O.tarih_anahtari(en))
print(O.tarih_anahtari(a) != O.tarih_anahtari('<main><p>Cevap değişti.</p></main>'))
print(('Last updated', '2026-10-05') in S.beyanlar(en))
print('October 11, 2026' in S.tarih_yaz(en, '2026-10-11') and '2026-10-05' not in S.tarih_yaz(en, '2026-10-11'))
h = '<html lang="en"><main><p>x</p></main>'
print('Last updated: <time datetime="2026-10-11">October 11, 2026</time>' in S.gorunur_tarih_ekle('cevap/x/index.html', h, '2026-10-11'))
print(S.gorunur_tarih_ekle('vaka/x/index.html', h, '2026-10-11') == h)
print(bool(S.LOG_HARIC.match('robots/site/log/index.html')) and not S.LOG_HARIC.match('robots/index.html'))
`;
  const r = spawnSync('python3', ['-c', py], { cwd: KOK, encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  assert.deepEqual(r.stdout.trim().split('\n'), Array(7).fill('True'), r.stdout);
});
