// recla.app küçükler (28 Eyl): #96 /geo ve /vaka'yı canlıya aldı ama sitemap.xml'e girmediler (#96 denetçisi) ·
// /hakkimizda altyapı listesi "Hetzner Cloud Almanya" yazıyordu (#95 denetçisi; ölçülen: n8n AWS EC2 Frankfurt, Supabase
// eu-central-1 · plan-anlik/20260927-DENETCI-95-SONUC.md §1).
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

const DEPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const KOK = process.env.RECLA_KOK || DEPO;
const oku = (y) => readFileSync(path.join(KOK, y), 'utf8');
const katla = (s) => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ı/g, 'i').toLowerCase();
const gorunur = (s) => s.replace(/<script[\s>][\s\S]*?<\/script>/g, ' ').replace(/<style[\s>][\s\S]*?<\/style>/g, ' ')
  .replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');

// sitemap adresi → dosya (cleanUrls: /x → x.html ya da x/index.html)
const locDosya = (loc) => {
  const y = loc.replace(/^https:\/\/recla\.app\/?/, '').replace(/\/$/, '');
  return (y === '' ? ['index.html'] : [y + '.html', y + '/index.html']).find((d) => existsSync(path.join(KOK, d))) ?? null;
};
const robotsMeta = (h) => [...h.matchAll(/<meta name="robots" content="([^"]+)"/g)].map((m) => m[1]);

export function sitemapSorun(xml, dosyaOku) {
  const s = [];
  const bloklar = [...xml.matchAll(/<url>([\s\S]*?)<\/url>/g)].map((m) => m[1]);
  const loclar = bloklar.map((b) => (b.match(/<loc>([^<]*)<\/loc>/) || [])[1]);
  for (const u of ['/geo', '/vaka']) {
    const n = loclar.filter((l) => l === 'https://recla.app' + u).length;
    if (n !== 1) s.push(`sitemap: ${u} ${n} kez (1 olmalı)`);
  }
  bloklar.forEach((b, i) => {
    if (!/<lastmod>\d{4}-\d{2}-\d{2}<\/lastmod>/.test(b)) s.push(`sitemap: ${loclar[i]} lastmod yok`);
    const h = dosyaOku(loclar[i]);
    if (h === null) s.push(`sitemap: ${loclar[i]} dosyası yok`);
    else if (robotsMeta(h).some((r) => /noindex/.test(r))) s.push(`sitemap: ${loclar[i]} noindex taşıyor`);
  });
  return s;
}
const depoOku = (loc) => { const d = locDosya(loc); return d ? oku(d) : null; };

test('sitemap: /geo ve /vaka birer kez, her satır lastmod taşır, noindex sayfa yok', () => {
  assert.deepEqual(sitemapSorun(oku('sitemap.xml'), depoOku), []);
});

test('hakkimizda: görünür metinde "Hetzner" 0', () => {
  const k = katla(gorunur(oku('hakkimizda.html')));
  assert.equal((k.match(/hetzner/g) || []).length, 0);
  assert.ok(k.includes('aws ec2') && k.includes('frankfurt'), 'sunucu satırı ölçülen yeri (AWS EC2 · Frankfurt) demiyor');
});

test('kırmızı örnek: eksik adres ve noindex sayfa yakalanır', () => {
  const tam = oku('sitemap.xml');
  const sil = (x, u) => x.replace(new RegExp(`\\s*<url>\\s*<loc>https://recla\\.app${u}</loc>[\\s\\S]*?</url>`), '');
  assert.ok(sitemapSorun(sil(tam, '/geo'), depoOku).some((x) => x.includes('/geo 0 kez')));
  assert.ok(sitemapSorun(sil(tam, '/vaka'), depoOku).some((x) => x.includes('/vaka 0 kez')));
  const noindex = (loc) => (loc === 'https://recla.app/geo' ? '<meta name="robots" content="noindex,follow">' : depoOku(loc));
  assert.ok(sitemapSorun(tam, noindex).some((x) => x.includes('/geo noindex')));
  const lastmodsuz = tam.replace(/(<loc>https:\/\/recla\.app\/vaka<\/loc>\s*)<lastmod>[^<]*<\/lastmod>/, '$1');
  assert.ok(sitemapSorun(lastmodsuz, depoOku).some((x) => x.includes('/vaka lastmod yok')));
});

test('yeşil örnek: askıdaki adlı vaka (noindex) sitemap\'te değil', () => {
  assert.ok(!oku('sitemap.xml').includes('/vaka/supervise-geo'));
});

test('üretici: kur_vaka --dizin-sina (sitemap kırmızı/yeşil dahil) geçer', { skip: KOK !== DEPO }, () => {
  const r = spawnSync('python3', ['tools/kur/kur_vaka.py', '--dizin-sina'], { cwd: DEPO, encoding: 'utf8' });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /sitemap'e \/vaka ve \/geo'yu birer kez yazar/);
});
