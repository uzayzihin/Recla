// Adlı vaka onaya kadar askıda: /vaka/supervise-geo adsız ikizine GEÇİCİ yönlenir.
//   node --test test/vaka-askida.test.mjs
//
// Neden (25 Eyl 2026): sözlü izni 22 Eyl'de şirketin karar vericisi verdi; şirketin sahibinin onayı yok. Kullanıcı kararı:
// "Onaya kadar adsız sürüme çek". Adlı sayfa index,follow yayındaydı ve site haritasındaydı. İzin kaydına (Bilinc, depo
// dışı) durum_25eyl: ASKIDA eklendi; üretici (tools/kur/kur_vaka.py) askıdaki adlı sürümü artık basmıyor (--sina).
// Bu dosya yayının dört yüzünü ölçer:
//   (1) vercel.json: adlı adres ve alt yolları adsız ikize varır; adlı adresten ÇIKAN adım geçicidir (302/307). Kalıcı
//       (301/308) olursa tarayıcı ve arama motoru onu önbelleğe alır, onay gelince ad geri gelemez. Adlı adresin kendi
//       biçim düzeltmesi (sondaki / ve /index.html → /vaka/supervise-geo, sitenin genel kuralı) kalıcı kalabilir.
//   (2) sitemap.xml adlı adresi taşımaz, adsız ikizi taşır; müşterinin adı herkese açık dizinlerde (sitemap, llms.txt) 0.
//   (3) Yayına giden hiçbir dosya adlı adrese bağlantı vermez (yönlendirme kaydı vercel.json yayına girmez).
//   (4) Depoda kalan adlı sayfa silinmedi ve noindex taşır.
// Yönlendirme sırası Vercel'in kendi routing-utils çıktısıyla ölçüldü (25 Eyl, yerel vercel CLI paketi): cleanUrls (308) →
// trailingSlash:false (308) → redirects → dosya sistemi → rewrites. Canlıda da /vaka/supervise-geo/ önce 308 ile
// /vaka/supervise-geo'ya gidiyor (25 Eyl 18:44 ölçümü).
// Onay gelince (sahibin yazılı onayı): izin kaydına en sona "İZİN VAR ..." diyen durum alanı → kur_vaka adlı sürümü basar;
// yönlendirme, site haritası satırı, llms.txt satırı ve bu dosya AYNI PR'da geri alınır.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, readdirSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { k22Eski, k22Yeni } from './_ka22.mjs';

const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const oku = (y) => readFileSync(path.join(KOK, k22Yeni(y)), 'utf8');
const ADLI = '/vaka/supervise-geo';
const ADLI_DOSYA = 'vaka/supervise-geo/index.html';
const ADSIZ = '/vaka/danismanlik-gorunurluk';
const ADSIZ_DOSYA = 'vaka/danismanlik-gorunurluk/index.html';
const KALICI = new Set([301, 308]);
const GECICI = new Set([302, 307]);

// path-to-regexp'in vercel.json'da kullanılan alt kümesi, Vercel'in strict kipiyle: literal · :ad (tek parça) · :ad* (0+ parça)
function eslestir(kalip, yol) {
  if (kalip.includes('(')) return null;
  const k = kalip.split('/').slice(1), y = yol.split('/').slice(1);
  const par = {};
  let i = 0;
  for (const p of k) {
    if (/^:\w+\*$/.test(p)) { par[p.slice(1, -1)] = y.slice(i).join('/'); i = y.length; continue; }
    if (/^:\w+$/.test(p)) { if (i >= y.length || !y[i]) return null; par[p.slice(1)] = y[i++]; continue; }
    if (y[i] !== p) return null;
    i++;
  }
  return i === y.length ? par : null;
}
const doldur = (hedef, par) => hedef.replace(/:([A-Za-z_]\w*)\*?/g, (_, a) => par[a] ?? '');
const durumu = (r) => r.statusCode ?? (r.permanent === false ? 307 : 308);   // Vercel: permanent varsayılanı true (308)

function dosya(dosyalar, yol) {
  const y = yol.replace(/\/+$/, '');
  const aday = y === '' ? ['index.html'] : [y.slice(1) + '.html', y.slice(1) + '/index.html', y.slice(1)];
  return aday.find((d) => dosyalar.has(d) && !(d === y.slice(1) && d.endsWith('.html'))) ?? null;
}

// Tek istek → { durum, konum } ya da { durum: 200, dosya } ya da { durum: 404 }
function adim(cfg, dosyalar, yol) {
  if (cfg.cleanUrls) {
    let m = yol.match(/^\/(?:(.+)\/)?index(?:\.html)?\/?$/);
    if (m) return { durum: 308, konum: '/' + (m[1] ?? '') };
    m = yol.match(/^\/(.*)\.html\/?$/);
    if (m) return { durum: 308, konum: '/' + m[1] };
  }
  if (cfg.trailingSlash === false) {
    const m = yol.match(/^\/(.*)\/$/);
    if (m) return { durum: 308, konum: '/' + m[1] };
  }
  for (const r of cfg.redirects || []) {
    if (r.has && !r.has.every((h) => h.type === 'host' && h.value === 'recla.app')) continue;   // KA22 V4: başka host'a koşullu kural (www → kök) recla.app isteğine uygulanmaz
    const p = eslestir(r.source, yol);
    if (p) return { durum: durumu(r), konum: doldur(r.destination, p) };
  }
  const d = dosya(dosyalar, yol);
  if (d) return { durum: 200, dosya: d };
  for (const r of cfg.rewrites || []) {
    const p = eslestir(r.source, yol);
    if (p) { const d2 = dosya(dosyalar, doldur(r.destination, p)); if (d2) return { durum: 200, dosya: d2 }; }
  }
  return { durum: 404 };
}

function coz(cfg, dosyalar, yol) {
  const zincir = [];
  let y = yol;
  for (let i = 0; i < 6; i++) {
    const s = adim(cfg, dosyalar, y);
    zincir.push({ yol: y, ...s });
    if (!s.konum) return zincir;
    y = s.konum.split('#')[0] || '/';
    if (zincir.some((z) => z.yol === y)) return [...zincir, { yol: y, durum: 'döngü' }];
  }
  return [...zincir, { yol: y, durum: 'çok adım' }];
}

// Yayına giden metin dosyaları (.vercelignore'un dışarıda bıraktıkları hariç: tools · test · docs · supabase …)
// birleştirici (2 Eki): E dalgasının yeni yayın klasörleri eklendi (satin-al · teshis · zincir · developers · mentor)
const YAYIN_DIZIN = ['app', 'api', 'assets', 'p', 'public', 'recla', 'robots', 'supervise', 'vaka', 'satin-al', 'teshis', 'zincir', 'developers', 'mentor'];
const METIN = /\.(html|txt|xml|json|webmanifest|js|css|md)$/;
function yayinDosyalari() {
  const out = new Map();
  const gez = (rel) => {
    const tam = path.join(KOK, k22Yeni(rel));
    if (statSync(tam).isDirectory()) { for (const a of readdirSync(tam)) gez(path.join(rel, a)); return; }
    if (METIN.test(rel)) out.set(rel.split(path.sep).join('/'), readFileSync(tam, 'utf8'));
  };
  for (const a of readdirSync(KOK)) {
    const tam = path.join(KOK, k22Yeni(a));
    if (statSync(tam).isFile() && /\.(html|txt|xml|webmanifest|js)$/.test(a)) gez(a);
  }
  for (const d of YAYIN_DIZIN) if (existsSync(path.join(KOK, k22Yeni(d)))) gez(d);
  return out;
}

function sorunlar({ cfg, sitemap, llms, adli, yayin }) {
  const s = [];
  const dosyalar = new Set([...yayin.keys()]);
  // (1) yönlendirme
  for (const r of cfg.redirects || []) {
    if (r.has && !r.has.every((h) => h.type === 'host' && h.value === 'recla.app')) continue;   // KA22 V4: başka host'a koşullu kural (www → kök) recla.app isteğine uygulanmaz
    if (!eslestir(r.source, ADLI) && !r.source.startsWith(ADLI + '/')) continue;
    if (!GECICI.has(durumu(r))) s.push(`kural ${r.source}: ${durumu(r)} kalıcı (geçici olmalı: permanent false)`);
    if (r.destination !== ADSIZ) s.push(`kural ${r.source}: hedef ${r.destination}`);
  }
  for (const yol of [ADLI, ADLI + '/', ADLI + '/index.html', ADLI + '/index', ADLI + '/eski/alt', ADLI + '/eski/']) {
    const z = coz(cfg, dosyalar, yol);
    const son = z[z.length - 1];
    if (son.dosya !== ADSIZ_DOSYA) s.push(`${yol} → ${son.dosya || son.durum} (beklenen ${ADSIZ_DOSYA})`);
    for (const a of z) {
      if (!a.konum) continue;
      const hedef = a.konum.split('#')[0];
      if (hedef === ADLI || hedef.startsWith(ADLI + '/')) continue;           // adlı adresin kendi biçim düzeltmesi
      if (!GECICI.has(a.durum)) s.push(`${yol}: ${a.yol} → ${hedef} adımı ${a.durum} (geçici olmalı)`);
    }
  }
  const zi = coz(cfg, dosyalar, ADSIZ);
  if (zi.length !== 1 || zi[0].dosya !== ADSIZ_DOSYA) s.push(`${ADSIZ} doğrudan sunulmuyor: ${zi.map((a) => a.durum).join(' → ')}`);
  // (2) herkese açık dizinler
  const loc = [...sitemap.matchAll(/<loc>\s*([^<\s]*)\s*<\/loc>/g)].map((m) => m[1]);
  if (loc.some((u) => new URL(u).pathname.startsWith(ADLI))) s.push('sitemap adlı adresi taşıyor');
  if (!loc.includes('https://recla.app' + ADSIZ)) s.push('sitemap adsız ikizi taşımıyor');
  if (/supervise/i.test(sitemap)) s.push('sitemap müşterinin adını taşıyor');
  if (!llms.includes('https://recla.app' + ADSIZ)) s.push('llms.txt adsız ikizi taşımıyor');
  if (/supervise/i.test(llms)) s.push('llms.txt müşterinin adını taşıyor');
  // (3) bağlantı: yayına giden hiçbir dosya adlı adrese işaret etmez (adlı sayfanın kendisi hariç; o dosya sunulmuyor)
  for (const [rel, metin] of yayin) {
    if (rel === ADLI_DOSYA) continue;
    if (metin.includes('vaka/supervise-geo')) s.push(`${rel} adlı adrese bağlantı veriyor`);
  }
  // (4) depoda kalan adlı sayfa
  if (adli === null) s.push(`${ADLI_DOSYA} yok (silme yok kararı)`);
  else {
    const rb = (adli.match(/<meta name="robots" content="([^"]*)"/g) || []);
    if (rb.length !== 1 || !/content="noindex/.test(rb[0])) s.push(`${ADLI_DOSYA} noindex taşımıyor: ${rb.join(' ') || 'robots meta yok'}`);
  }
  return s;
}

function depo() {
  const yayin = yayinDosyalari();
  return {
    cfg: JSON.parse(oku('vercel.json')),
    sitemap: oku('sitemap.xml'),
    llms: oku('llms.txt'),
    adli: existsSync(path.join(KOK, k22Yeni(ADLI_DOSYA))) ? oku(ADLI_DOSYA) : null,
    yayin,
  };
}

test('yeşil: adlı vaka adsız ikize geçici yönlenir, site haritasında yok, bağlantı 0, depodaki kopya noindex', () => {
  const d = depo();
  assert.ok(d.yayin.size > 20, `yayın dosyası sayımı tutmadı (${d.yayin.size})`);
  assert.ok(d.yayin.has(ADSIZ_DOSYA) && d.yayin.has('robots/kurulum/log/index.html'), 'yayın taraması vaka ve günlükleri görmüyor');
  assert.deepEqual(sorunlar(d), []);
});

test('yeşil: yönlendirme zinciri adım adım (adlı → 307 → adsız 200; sondaki / önce sitenin 308 biçim düzeltmesi)', () => {
  const d = depo();
  const dosyalar = new Set([...d.yayin.keys()]);
  const ozet = (yol) => coz(d.cfg, dosyalar, yol).map((a) => (a.konum ? `${a.durum} ${a.konum}` : `${a.durum} ${a.dosya}`)).join(' | ');
  assert.equal(ozet(ADLI), `307 ${ADSIZ} | 200 ${ADSIZ_DOSYA}`);
  assert.equal(ozet(ADLI + '/'), `308 ${ADLI} | 307 ${ADSIZ} | 200 ${ADSIZ_DOSYA}`);
  assert.equal(ozet(ADLI + '/eski/alt'), `307 ${ADSIZ} | 200 ${ADSIZ_DOSYA}`);
  assert.equal(ozet(ADSIZ), `200 ${ADSIZ_DOSYA}`);
  // kıyas: sitenin öbür yönlendirmeleri bu öykünücüde canlıdaki gibi (25 Eyl 18:44: /teshis/ → 308 /teshis → 308 /)
  // KA22 (plan :3514 h2-ii): /teshis → / yönlendirmesi kalktı, /teshis gerçek sayfa (sondaki / biçim düzeltmesi aynı)
  assert.equal(ozet('/teshis/'), '308 /teshis | 200 teshis/index.html');
  // B3 (birleştirici · parca/satin-al.json test_guncelle): /satin-al yönlendirmesi kalktı, sayfa rewrite'la açılır
  assert.equal(ozet('/satin-al'), '200 satin-al/index.html');
});

test('kırmızı: origin/main hâli (yönlendirme yok, sitemap ve llms.txt adlı, sayfa index,follow) durur', () => {
  const d = depo();
  const eski = {
    cfg: { ...d.cfg, redirects: d.cfg.redirects.filter((r) => !r.source.startsWith(ADLI)) },
    sitemap: d.sitemap.replace('</urlset>', `  <url>\n    <loc>https://recla.app${ADLI}</loc>\n  </url>\n</urlset>`),
    llms: d.llms + `\n- [Vaka: Supervise · görünürlük teşhisi](https://recla.app${ADLI}): Adlı sürüm, müşterinin onayıyla.\n`,
    adli: d.adli.replace(/<meta name="robots" content="[^"]*">/, '<meta name="robots" content="index,follow">'),
    yayin: new Map([...d.yayin, ['llms.txt', 'https://recla.app' + ADLI]]),
  };
  const s = sorunlar(eski);
  for (const beklenen of [`${ADLI} → ${ADLI_DOSYA}`, 'sitemap adlı adresi taşıyor', 'sitemap müşterinin adını taşıyor',
    'llms.txt müşterinin adını taşıyor', 'llms.txt adlı adrese bağlantı veriyor', `${ADLI_DOSYA} noindex taşımıyor`]) {
    assert.ok(s.some((x) => x.startsWith(beklenen)), `beklenen sorun yok: ${beklenen}\n${s.join('\n')}`);
  }
});

test('kırmızı: kalıcı yönlendirme (301/308) · yanlış hedef · döngü durur', () => {
  const d = depo();
  const degis = (f) => ({ ...d, cfg: { ...d.cfg, redirects: d.cfg.redirects.map((r) => (r.source.startsWith(ADLI) ? f(r) : r)) } });
  const kalici = sorunlar(degis((r) => ({ ...r, permanent: true })));
  assert.ok(kalici.some((x) => x.includes('308 kalıcı')), kalici.join('\n'));
  assert.ok(kalici.some((x) => x.startsWith(`${ADLI}: ${ADLI} → ${ADSIZ} adımı 308`)), kalici.join('\n'));
  const k301 = sorunlar(degis((r) => ({ source: r.source, destination: r.destination, statusCode: 301 })));
  assert.ok(k301.some((x) => x.includes('301 kalıcı')), k301.join('\n'));
  const yanlis = sorunlar(degis((r) => ({ ...r, destination: '/vaka/danismanlik-gorunurlk' })));
  assert.ok(yanlis.some((x) => x.startsWith(`${ADLI} → 404`)), yanlis.join('\n'));
  const dongu = sorunlar({ ...d, cfg: { ...d.cfg, redirects: [...d.cfg.redirects, { source: ADSIZ, destination: ADLI, permanent: false }] } });
  assert.ok(dongu.some((x) => x.includes('döngü')), dongu.join('\n'));
});

test('kırmızı: yayındaki bir sayfada adlı adrese bağlantı · adlı sayfa silinmiş durur', () => {
  const d = depo();
  const yayin = new Map(d.yayin);
  yayin.set('supervise/next-steps.html', d.yayin.get('supervise/next-steps.html') + `<a href="${ADLI}">vaka</a>`);
  assert.deepEqual(sorunlar({ ...d, yayin }), ['supervise/next-steps.html adlı adrese bağlantı veriyor']);
  assert.deepEqual(sorunlar({ ...d, adli: null }), [`${ADLI_DOSYA} yok (silme yok kararı)`]);
});
