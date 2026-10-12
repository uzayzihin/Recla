// Başlık ve açıklama uzunluğu: site haritasındaki her sayfa (indekslenebilir) ve /randevu.
//
// Neden (25 Eyl 2026, GEO düzeltme listesi D4 · D9; GEO Robotu'nun Teknik robotu): /robots başlığı 25, açıklaması 174
// karakterdi; beş kayıt sayfasının başlığı 35-46, üçünün açıklaması 135-137; /randevu 24 · 97.
// Eşik: başlık 50-60 · açıklama 150-160. Ders TBhS34km kareler-ocr.jsonl:212 (ham ekran okuması):
//   "Keep title/description within typical length (title ~50-60 chars, description - 150-160)."
// Ölçü HTML kaçışı çözülmüş metindir: "&amp;" 5 değil 1 karakter, "&#x27;" 1 karakter.
// Üreticide aynı eşik: tools/kur/kur_ortak.py uzunluk_kapisi() (kur_r · kur_log · kur_cerceve randevu_meta).
// Bilinen istisna: yok (KA22, 12 Eki: /robots/hareket başlığı 34 → 59). Eski not: /robots/hareket (başlık 34). Dosya PR #71'in sahipli dosyası; bu dal ona dokunmaz. Sahibi basınca
// istisna gereksiz kalır; o durumda aşağıdaki "istisna hâlâ gerekli mi" sınaması bunu tanı satırıyla söyler.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { kurucuAyikla } from './_kurucu-bekliyor.mjs';   // KA22 · DKS §AN3
import { k22Eski, k22Yeni } from './_ka22.mjs';

const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const BASLIK = [50, 60];
const ACIKLAMA = [150, 160];
const ISTISNA = {};   // KA22 (12 Eki): /robots/hareket başlığı 59 (ka22-meta.tsv) → istisna kalktı
const EK = ['randevu.html'];   // site haritasında değil (noindex) ama D9 kalemi

const VARLIK = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
export function coz(s) {
  return s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, v) => {
    if (v[0] === '#') return String.fromCodePoint(v[1] === 'x' || v[1] === 'X' ? parseInt(v.slice(2), 16) : parseInt(v.slice(1), 10));
    return VARLIK[v.toLowerCase()] ?? m;
  });
}
const uzunluk = (s) => [...coz(s)].length;   // kod noktası sayısı (Python len ile aynı)

export function olc(html) {
  const t = html.match(/<title>([\s\S]*?)<\/title>/);
  const d = html.match(/<meta name="description" content="([^"]*)"/);
  return { title: t ? t[1].trim() : null, desc: d ? d[1] : null };
}

export function sorunlar(ad, html) {
  const { title, desc } = olc(html);
  const s = [];
  if (title === null) s.push(`${ad}: <title> yok`);
  else if (uzunluk(title) < BASLIK[0] || uzunluk(title) > BASLIK[1]) s.push(`${ad}: başlık ${uzunluk(title)} karakter (${BASLIK.join('-')})`);
  if (desc === null) s.push(`${ad}: meta açıklaması yok`);
  else if (uzunluk(desc) < ACIKLAMA[0] || uzunluk(desc) > ACIKLAMA[1]) s.push(`${ad}: açıklama ${uzunluk(desc)} karakter (${ACIKLAMA.join('-')})`);
  return s;
}

function dosya(loc) {
  const u = new URL(loc);
  if (u.protocol !== 'https:' || u.host !== 'recla.app') return null;
  const y = u.pathname.replace(/^\/+|\/+$/g, '');
  return (y ? [`${y}.html`, `${y}/index.html`] : ['index.html']).find((f) => existsSync(path.join(KOK, k22Yeni(f)))) ?? null;
}
const haritadakiler = () => [...readFileSync(path.join(KOK, k22Yeni('sitemap.xml')), 'utf8').matchAll(/<loc>([^<]*)<\/loc>/g)]
  .map((m) => ({ loc: m[1].trim(), dosya: dosya(m[1].trim()) }));

test('site haritasındaki her sayfa ve /randevu: başlık 50-60, açıklama 150-160 (bilinen istisna dışında)', () => {
  const liste = haritadakiler();
  assert.ok(liste.length >= 10, `site haritasında ${liste.length} adres; beklenmeyen biçim`);
  const yok = liste.filter((x) => !x.dosya).map((x) => x.loc);
  assert.deepEqual(yok, [], 'site haritasında dosyası olmayan adres');
  const hepsi = [...liste.map((x) => x.dosya), ...EK];
  const s = hepsi.filter((f) => !(f in ISTISNA)).flatMap((f) => sorunlar(f, readFileSync(path.join(KOK, k22Yeni(f)), 'utf8')));
  assert.deepEqual(kurucuAyikla('KB10', s), []);   // KA22 · DKS §AN3 (C4 · C8)
});

test('istisna hâlâ gerekli mi (tanı; düşürmez)', (t) => {
  for (const [f, neden] of Object.entries(ISTISNA)) {
    if (!existsSync(path.join(KOK, k22Yeni(f)))) { t.diagnostic(`${f}: dosya yok, istisna bayat`); continue; }
    const s = sorunlar(f, readFileSync(path.join(KOK, k22Yeni(f)), 'utf8'));
    t.diagnostic(s.length ? `${f}: hâlâ aralık dışı (${s.join(' · ')}) · ${neden}` : `${f}: artık aralıkta, istisna kaldırılabilir`);
  }
});

test('kırmızı: eski /robots (25 · 174), eski /randevu (24 · 97), boş başlık ve eksik açıklama durur', () => {
  const eskiRobots = '<title>Recla’nın kadrosu · Recla</title>\n<meta name="description" content="Recla’yı kuran robotlar, asistan robotları ve sistemleri: hepsi diskten ve kayıttan sayıldı, kayıtları açık. Her hizmet satırı kaynak izini taşıyor. Müşteri sonucu henüz yok.">';
  assert.deepEqual(sorunlar('robots.html', eskiRobots), ['robots.html: başlık 25 karakter (50-60)', 'robots.html: açıklama 174 karakter (150-160)']);
  const eskiRandevu = '<title>Teşhis saati seç · Recla</title><meta name="description" content="On beş dakikalık müşteri kaçağı teşhisi için kendine saat seç. Ücretsiz, bir kez, yükümlülük yok.">';
  assert.deepEqual(sorunlar('randevu.html', eskiRandevu), ['randevu.html: başlık 24 karakter (50-60)', 'randevu.html: açıklama 97 karakter (150-160)']);
  assert.deepEqual(sorunlar('x', '<p>başlıksız</p>'), ['x: <title> yok', 'x: meta açıklaması yok']);
});

test('kırmızı: kaçış çözülmeden sayılsaydı 62 olan başlık 58 sayılır; 61 kod noktası gerçekten durur', () => {
  const kacisli = `<title>${'a'.repeat(50)} &amp; b · R</title><meta name="description" content="${'d'.repeat(155)}">`;
  assert.equal(olc(kacisli).title.length, 62);
  assert.equal(uzunluk(olc(kacisli).title), 58);
  assert.deepEqual(sorunlar('k', kacisli), []);
  const uzun = `<title>${'ş'.repeat(61)}</title><meta name="description" content="${'d'.repeat(155)}">`;
  assert.deepEqual(sorunlar('u', uzun), ['u: başlık 61 karakter (50-60)']);
  assert.equal(uzunluk('Recla&#x27;nın'), 9);
});
