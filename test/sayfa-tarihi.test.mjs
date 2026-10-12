// Sayfa tarihi kapısı: bir sayfanın "ne zaman değişti" sözü her yerde aynı gün.
//
// Neden (24 Eyl, PR #51 öz-denetim 7. tur KALDI, head 8ded055): PR /robots, /hakkimizda, /gizlilik ve /kvkk'yı değiştirdi;
// sitemap.xml dördü için 2026-09-23 dedi (kur_cerceve.sitemap_lastmod yalnız EKSİK lastmod ekliyordu), robots.html kendi
// içinde dateModified 2026-09-24 dedi, kvkk ve gizlilik "Son güncelleme: 26 Mayıs 2026" dedi (veri yeri satırı 24 Eyl'de
// değişmişti). Kural: 12-MAGICIAN satır 17 (söz = ölçülmüş davranış) ve satır 13 (sitemap ajanın okuduğu katman).
// Tek kaynak: tools/kur/kur_ortak.py sayfa_tarihi() (içeriğin git'te ilk göründüğü gün). Bu dosya iki şey ölçer:
//   (1) bağımsız: sitemap lastmod ↔ sayfanın kendi beyanları (dateModified · "Son güncelleme") aynı gün;
//   (2) üreticinin kendisi: kur_cerceve --tarih-denetle (lastmod = sayfa_tarihi) ve --tarih-sina (kırmızı/yeşil).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { k22Eski, k22Yeni } from './_ka22.mjs';

const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CERCEVE = path.join(KOK, k22Eski('tools/kur/kur_cerceve.py'));
const AY = { Ocak: 1, 'Şubat': 2, Mart: 3, Nisan: 4, 'Mayıs': 5, Haziran: 6, Temmuz: 7, 'Ağustos': 8, 'Eylül': 9,
  Ekim: 10, 'Kasım': 11, 'Aralık': 12 };
const iki = (n) => String(n).padStart(2, '0');

// cleanUrls: /kvkk → kvkk.html · /robots/site/log → robots/site/log/index.html · / → index.html
function dosya(loc, var_mi) {
  const u = new URL(loc);
  if (u.protocol !== 'https:' || u.host !== 'recla.app') return null;
  const y = u.pathname.replace(/^\/+|\/+$/g, '');
  return (y ? [`${y}.html`, `${y}/index.html`] : ['index.html']).find(var_mi) ?? null;
}

function urller(xml) {
  return [...xml.matchAll(/<url>([\s\S]*?)<\/url>/g)].map((m) => ({
    loc: (m[1].match(/<loc>([^<]*)<\/loc>/) || [])[1]?.trim() ?? null,
    lastmod: (m[1].match(/<lastmod>([^<]*)<\/lastmod>/) || [])[1] ?? null,
  }));
}

// Sayfanın kendi tarih beyanları: [alan, 'YYYY-MM-DD' | null (biçim tanınmadı)]
function beyanlar(s) {
  const out = [];
  for (const m of s.matchAll(/"dateModified"\s*:\s*"([^"]*)"/g)) out.push(['dateModified', /^\d{4}-\d\d-\d\d$/.test(m[1]) ? m[1] : null]);
  for (const m of s.matchAll(/Son güncelleme:\s*([^<\n"]*)/g)) {   // tırnak: ana sayfanın TR sözlüğündeki JSON kopyası (kur_ortak.tarih_beyanlari ile aynı)
    const t = m[1].trim().match(/^(\d{1,2}) (\S+) (\d{4})$/);
    out.push(['Son güncelleme', t && AY[t[2]] ? `${t[3]}-${iki(AY[t[2]])}-${iki(t[1])}` : null]);
  }
  return out;
}

// Denetçi: sayfalar {rel: metin}, xml. Dönüş sorun listesi.
function denetle(xml, sayfalar) {
  const sorun = [];
  const liste = urller(xml);
  if (liste.length === 0) sorun.push('sitemap: <url> yok');
  for (const { loc, lastmod } of liste) {
    const rel = loc && dosya(loc, (r) => r in sayfalar);
    if (!rel) { sorun.push(`${loc}: sayfa dosyası yok`); continue; }
    if (!/^\d{4}-\d\d-\d\d$/.test(lastmod ?? '')) { sorun.push(`${rel}: lastmod yok ya da biçimsiz (${lastmod})`); continue; }
    for (const [alan, gun] of beyanlar(sayfalar[rel])) {
      if (gun !== lastmod) sorun.push(`${rel}: ${alan} ${gun ?? 'tanınmayan biçim'} ↔ lastmod ${lastmod}`);
    }
  }
  return sorun;
}

function depo() {
  const xml = readFileSync(path.join(KOK, k22Eski('sitemap.xml')), 'utf8');
  const sayfalar = {};
  for (const { loc } of urller(xml)) {
    const rel = loc && dosya(loc, (r) => existsSync(path.join(KOK, k22Eski(r))));
    if (rel) sayfalar[rel] = readFileSync(path.join(KOK, k22Eski(rel)), 'utf8');
  }
  return { xml, sayfalar };
}

const lastmodYap = (xml, yol, gun) => xml.replace(
  new RegExp(`(<loc>https://recla\\.app/${yol}</loc>\\s*<lastmod>)[^<]*(</lastmod>)`), `$1${gun}$2`);

test('sitemap: her adresin dosyası ve lastmod\'u var; sayfanın kendi tarih beyanları lastmod ile aynı gün', () => {
  const { xml, sayfalar } = depo();
  const liste = urller(xml);
  assert.ok(liste.length >= 14, `sitemap ${liste.length} adres`);
  // kalıplar gerçekten tutuyor mu: en az bir dateModified (robots.html) ve üç "Son güncelleme" (kvkk · gizlilik · koşullar)
  const hepsi = Object.values(sayfalar).flatMap(beyanlar);
  assert.ok(hepsi.filter(([a]) => a === 'dateModified').length >= 1, 'dateModified kalıbı tutmadı');
  assert.ok(hepsi.filter(([a]) => a === 'Son güncelleme').length >= 3, '"Son güncelleme" kalıbı tutmadı');
  assert.deepEqual(denetle(xml, sayfalar), []);
});

test('kırmızı: öz-denetim 7. turun ölçtüğü hâl (head 8ded055) kapıda durur', () => {
  const { xml, sayfalar } = depo();
  let eski = xml;
  for (const y of ['robots', 'hakkimizda', 'gizlilik', 'kvkk']) eski = lastmodYap(eski, y, '2026-09-23');
  const s = { ...sayfalar };
  for (const a of ['kvkk.html', 'gizlilik.html']) {
    s[a] = s[a].replace(/Son güncelleme: [^<]*</, 'Son güncelleme: 26 Mayıs 2026<');
  }
  const sorun = denetle(eski, s);
  // robots.html'in dateModified'ı sayfadan okunur (7. tur ölçümünde 2026-09-24'tü; sayfa her içerik değişiminde yeni gün alır)
  const dm = sayfalar['robots.html'].match(/"dateModified"\s*:\s*"(\d{4}-\d\d-\d\d)"/)[1];
  assert.notEqual(dm, '2026-09-23', 'kırmızı örnek kurulamadı: sayfa zaten 2026-09-23 diyor');
  assert.ok(sorun.some((x) => x.startsWith(`robots.html: dateModified ${dm} ↔ lastmod 2026-09-23`)), sorun.join('\n'));
  assert.ok(sorun.some((x) => x.startsWith('kvkk.html: Son güncelleme 2026-05-26')), sorun.join('\n'));
  assert.ok(sorun.some((x) => x.startsWith('gizlilik.html: Son güncelleme 2026-05-26')), sorun.join('\n'));
  assert.equal(sorun.length, 3, sorun.join('\n'));
});

test('kırmızı: dosyasız adres · lastmod\'suz adres · tanınmayan "Son güncelleme" biçimi', () => {
  const { xml, sayfalar } = depo();
  const k1 = xml.replace('</urlset>', '  <url>\n    <loc>https://recla.app/olmayan-sayfa</loc>\n    <lastmod>2026-09-24</lastmod>\n  </url>\n</urlset>');
  assert.deepEqual(denetle(k1, sayfalar), ['https://recla.app/olmayan-sayfa: sayfa dosyası yok']);
  const k2 = xml.replace(/(<loc>https:\/\/recla\.app\/kvkk<\/loc>)\s*<lastmod>[^<]*<\/lastmod>/, '$1');
  assert.deepEqual(denetle(k2, sayfalar), ['kvkk.html: lastmod yok ya da biçimsiz (null)']);
  const s = { ...sayfalar, 'kvkk.html': sayfalar['kvkk.html'].replace(/Son güncelleme: [^<]*</, 'Son güncelleme: Mayıs 2026<') };
  assert.equal(denetle(xml, s).length, 1);
  assert.match(denetle(xml, s)[0], /^kvkk\.html: Son güncelleme tanınmayan biçim/);
});

test('üretici: kur_cerceve --tarih-denetle (lastmod = sayfa_tarihi, içeriğin git\'te ilk göründüğü gün) sorun 0', () => {
  const r = spawnSync('python3', [CERCEVE, '--tarih-denetle'], { cwd: KOK, encoding: 'utf8' });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /sayfa tarihi denetimi: sorun 0/);
});

// PR #130 denetçi ✗1 (3 Eki, sahte tazelik; scUvUjUp AA-B.md:1114 "Avoid also fake freshness"): gün yalnız GÖRÜNÜR gövde
// metni değişince ilerler. İki kırmızı eski kuralda (bütün dosya) KALDI verir: yalnız <head> değişen kvkk + gizlilik ve yalnız
// <script> + öznitelik değişen hakkımızda gününü korumalı. Görünür metni değişen kvkk/hakkımızda sınama gününü almaya devam eder.
test('üretici: kur_cerceve --tarih-sina kırmızı 12 · yeşil 2 · kalan 0 (depoya yazmaz)', () => {
  const r = spawnSync('python3', [CERCEVE, '--tarih-sina'], { cwd: KOK, encoding: 'utf8' });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /kur_cerceve tarih sınaması: kırmızı 12 · yeşil 2 · kalan 0/);
  assert.equal((r.stdout.match(/^(DÜZELDİ|DURDU ) \(kırmızı\)/gm) || []).length, 12, r.stdout);
  assert.match(r.stdout, /^DÜZELDİ \(kırmızı\) yalnız <head> değişti/m, r.stdout);
  assert.match(r.stdout, /^DÜZELDİ \(kırmızı\) yalnız <script> içi ve öznitelik değişti/m, r.stdout);
  assert.match(r.stdout, /^DÜZELDİ \(kırmızı\) kvkk metni değişti: yalnız kvkk sınama gününü alır/m, r.stdout);
  assert.equal((r.stdout.match(/^GEÇTİ {3}\(yeşil\)/gm) || []).length, 2, r.stdout);
});
