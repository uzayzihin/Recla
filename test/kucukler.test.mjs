// recla.app küçükler (28 Eyl): #96 /geo ve /vaka'yı canlıya aldı ama sitemap.xml'e girmediler (#96 denetçisi) ·
// /hakkimizda altyapı listesi "Hetzner Cloud Almanya" yazıyordu (#95 denetçisi; ölçülen: n8n AWS EC2 Frankfurt, Supabase
// eu-central-1 · plan-anlik/20260927-DENETCI-95-SONUC.md §1) · /app de haritada yoktu (200, canonical ✓, robots meta yok;
// plan-anlik/20260927-CANLI-OLCUM-SONUC.md §3): kuralı /app'in kendi robots meta'sı belirler · 28 Eyl: meta yetmedi,
// vercel.json /app/:path* X-Robots-Tag: noindex (canlı da öyle; plan-anlik/20260928-DENETCI-98-SONUC.md) → noindex hem
// meta'dan hem başlıktan okunur; /app üye paneli (K56), sitemap'te 0.
//   kur_cerceve.py sitemap_ek (--sitemap-ek-sina)
//   node --test test/kucukler.test.mjs
// Üreticiler: tools/kur/kur_vaka.py --dizin (sayfa + sitemap satırı; --dizin-sina) · tools/kur/kur_cerceve.py (HAK_DEGIS 9).
// Yer/sağlayıcı olgusunun kendisi test/hukuk-altyapi.test.mjs OLGU tablosunda (hakkimizda.html orada da ölçülür).
// RECLA_KOK: kırmızı sınama için başka bir kök (ör. origin/main'in `git archive` çıktısı).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { k22Eski, k22Yeni } from './_ka22.mjs';

const DEPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const KOK = process.env.RECLA_KOK || DEPO;
const oku = (y) => readFileSync(path.join(KOK, k22Yeni(y)), 'utf8');   // KA22: canlı sitemap + canlı sayfa
const katla = (s) => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ı/g, 'i').toLowerCase();
const gorunur = (s) => s.replace(/<script[\s>][\s\S]*?<\/script>/g, ' ').replace(/<style[\s>][\s\S]*?<\/style>/g, ' ')
  .replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');

// sitemap adresi → dosya (cleanUrls: /x → x.html ya da x/index.html)
const locDosya = (loc) => {
  const y = loc.replace(/^https:\/\/recla\.app\/?/, '').replace(/\/$/, '');
  return (y === '' ? ['index.html'] : [y + '.html', y + '/index.html']).find((d) => existsSync(path.join(KOK, k22Yeni(d)))) ?? null;
};
const robotsMeta = (h) => [...h.matchAll(/<meta\b[^>]*>/gi)].filter((m) => /name=["']robots["']/i.test(m[0]))
  .map((m) => (m[0].match(/content=["']([^"']*)["']/i) || [])[1] || '');
// vercel.json `source` (path-to-regexp) → tam eşleşen regex (kur_cerceve._vercel_kaynak_re ile aynı biçimler)
const kaynakRe = (k) => {
  let out = '', i = 0;
  for (const m of k.matchAll(/(\/?):(\w+)(\((?:[^()\\]|\\.)*\))?([*+?])?|\(((?:[^()\\]|\\.)*)\)/g)) {
    out += k.slice(i, m.index).replace(/[.*+?^${}()|[\]\\/]/g, '\\$&'); i = m.index + m[0].length;
    if (m[2] === undefined) { out += `(?:${m[5]})`; continue; }
    const parca = `${m[1] ? '\\/' : ''}(?:${m[3] ? m[3].slice(1, -1) : '[^/]+'})`;
    out += m[4] ? `(?:${parca})${m[4]}` : parca;
  }
  return new RegExp(`^${out}${k.slice(i).replace(/[.*+?^${}()|[\]\\/]/g, '\\$&')}$`);
};
// adres (/app) → vercel.json headers'ın koyduğu X-Robots-Tag değerleri
export const baslikRobots = (basliklar, yol) => basliklar.filter((k) => kaynakRe(k.source).test(yol))
  .flatMap((k) => (k.headers || []).filter((h) => /^x-robots-tag$/i.test(h.key)).map((h) => h.value));

export function sitemapSorun(xml, dosyaOku, basliklar) {
  const s = [];
  const yol = (loc) => loc.replace(/^https:\/\/recla\.app/, '') || '/';
  const noindex = (loc, h) => [...robotsMeta(h), ...baslikRobots(basliklar, yol(loc))].some((r) => /noindex/i.test(r));
  const bloklar = [...xml.matchAll(/<url>([\s\S]*?)<\/url>/g)].map((m) => m[1]);
  const loclar = bloklar.map((b) => (b.match(/<loc>([^<]*)<\/loc>/) || [])[1]);
  for (const u of ['/geo', '/vaka', '/app']) {
    const n = loclar.filter((l) => l === 'https://recla.app' + u).length;
    const h = dosyaOku('https://recla.app' + u);
    const bek = h !== null && !noindex('https://recla.app' + u, h) ? 1 : 0;   // meta da başlık da yok = index
    if (n !== bek) s.push(`sitemap: ${u} ${n} kez (${bek} olmalı)`);
  }
  bloklar.forEach((b, i) => {
    if (!/<lastmod>\d{4}-\d{2}-\d{2}<\/lastmod>/.test(b)) s.push(`sitemap: ${loclar[i]} lastmod yok`);
    const h = dosyaOku(loclar[i]);
    if (h === null) s.push(`sitemap: ${loclar[i]} dosyası yok`);
    else if (noindex(loclar[i], h)) s.push(`sitemap: ${loclar[i]} noindex taşıyor`);
  });
  return s;
}
const depoOku = (loc) => { const d = locDosya(loc); return d ? oku(d) : null; };
const BASLIK = JSON.parse(oku('vercel.json')).headers;

test('sitemap: /geo /vaka /app birer kez (noindex değilse; meta + X-Robots-Tag), her satır lastmod taşır, noindex sayfa yok', () => {
  assert.deepEqual(sitemapSorun(oku('sitemap.xml'), depoOku, BASLIK), []);
});

test('/app: vercel.json X-Robots-Tag noindex (K56 üye paneli) → sitemap\'te 0', () => {
  assert.ok(baslikRobots(BASLIK, '/app').some((r) => /noindex/i.test(r)), 'vercel.json /app noindex başlığı yok: karar değişti mi?');
  assert.ok(!oku('sitemap.xml').includes('<loc>https://recla.app/app</loc>'));
});

test('hakkimizda: görünür metinde "Hetzner" 0', () => {
  const k = katla(gorunur(oku('hakkimizda.html')));
  assert.equal((k.match(/hetzner/g) || []).length, 0);
  assert.ok(k.includes('aws ec2') && k.includes('frankfurt'), 'sunucu satırı ölçülen yeri (AWS EC2 · Frankfurt) demiyor');
});

test('kırmızı örnek: eksik adres ve noindex sayfa yakalanır', () => {
  const tam = oku('sitemap.xml');
  const sil = (x, u) => x.replace(new RegExp(`\\s*<url>\\s*<loc>https://recla\\.app${u}</loc>[\\s\\S]*?</url>`), '');
  assert.ok(sitemapSorun(sil(tam, '/geo'), depoOku, BASLIK).some((x) => x.includes('/geo 0 kez')));
  assert.ok(sitemapSorun(sil(tam, '/vaka'), depoOku, BASLIK).some((x) => x.includes('/vaka 0 kez')));
  // 04de497 hali: /app satırı haritada, vercel.json noindex başlığı → iki hata birden
  const appli = sil(tam, '/app').replace('</urlset>', '  <url>\n    <loc>https://recla.app/app</loc>\n    <lastmod>2026-09-27</lastmod>\n  </url>\n</urlset>');
  const r04 = sitemapSorun(appli, depoOku, BASLIK);
  assert.ok(r04.includes('sitemap: /app 1 kez (0 olmalı)') && r04.includes('sitemap: https://recla.app/app noindex taşıyor'), r04.join(' | '));
  // başlık kalkar + meta yoksa /app girmeli (kural başlığa bakıyor, adı ezberlemiyor)
  const basliksiz = BASLIK.filter((k) => k.source !== '/app/:path*');
  assert.ok(sitemapSorun(sil(tam, '/app'), depoOku, basliksiz).some((x) => x.includes('/app 0 kez (1 olmalı)')));
  // /app meta noindex olursa (başlık olmasa da) haritada kalması hata
  const appNoindex = (loc) => (loc === 'https://recla.app/app' ? '<meta name="robots" content="noindex">' : depoOku(loc));
  assert.ok(sitemapSorun(appli, appNoindex, basliksiz).some((x) => x.includes('/app 1 kez (0 olmalı)')));
  const noindex = (loc) => (loc === 'https://recla.app/geo' ? '<meta name="robots" content="noindex,follow">' : depoOku(loc));
  assert.ok(sitemapSorun(tam, noindex, BASLIK).some((x) => x.includes('/geo noindex')));
  // vercel.json'da noindex başlıklı örnek sayfa (başka biçim: küçük harf anahtar, ad(a|b) kaynağı) girmez
  const geoBaslik = [...BASLIK, { source: '/:sayfa(geo|panel)', headers: [{ key: 'x-robots-tag', value: 'noindex, nofollow' }] }];
  const rg = sitemapSorun(tam, depoOku, geoBaslik);
  assert.ok(rg.includes('sitemap: /geo 1 kez (0 olmalı)') && rg.includes('sitemap: https://recla.app/geo noindex taşıyor'), rg.join(' | '));
  const lastmodsuz = tam.replace(/(<loc>https:\/\/recla\.app\/vaka<\/loc>\s*)<lastmod>[^<]*<\/lastmod>/, '$1');
  assert.ok(sitemapSorun(lastmodsuz, depoOku, BASLIK).some((x) => x.includes('/vaka lastmod yok')));
});

test('kaynakRe: vercel.json kaynak biçimleri doğru eşleşir (karşı örnekli)', () => {
  const e = (k, y) => kaynakRe(k).test(y);
  assert.ok(e('/app/:path*', '/app') && e('/app/:path*', '/app/x/y') && !e('/app/:path*', '/apps') && !e('/app/:path*', '/ap'));
  assert.ok(e('/:sayfa(robots|kvkk)', '/kvkk') && !e('/:sayfa(robots|kvkk)', '/kvkk2') && !e('/:sayfa(robots|kvkk)', '/'));
  assert.ok(e('/robots/:dosya(hareket|hareket-tam).json', '/robots/hareket.json') && !e('/robots/:dosya(hareket|hareket-tam).json', '/robots/hareket'));
  assert.ok(e('/robots/:ad/log', '/robots/site/log') && !e('/robots/:ad/log', '/robots/a/b/log'));
  assert.ok(e('/(.*)', '/geo') && e('/yatirimci', '/yatirimci') && !e('/yatirimci', '/yatirimci/x'));
});

test('yeşil örnek: askıdaki adlı vaka (noindex) sitemap\'te değil', () => {
  assert.ok(!oku('sitemap.xml').includes('/vaka/supervise-geo'));
});

test('üretici: kur_cerceve --sitemap-ek-sina (/app kırmızı/yeşil) geçer', { skip: KOK !== DEPO }, () => {
  const r = spawnSync('python3', ['tools/kur/kur_cerceve.py', '--sitemap-ek-sina'], { cwd: DEPO, encoding: 'utf8' });
  assert.equal(r.status, 0, r.stdout + r.stderr);
});

test('üretici: kur_vaka --dizin-sina (sitemap kırmızı/yeşil dahil) geçer', { skip: KOK !== DEPO }, () => {
  const r = spawnSync('python3', ['tools/kur/kur_vaka.py', '--dizin-sina'], { cwd: DEPO, encoding: 'utf8' });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /sitemap'e \/vaka ve \/geo'yu birer kez yazar/);
});
