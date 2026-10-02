// Tek prototip ADIM 4 · S10 karşılaştırma görselleri + renk ölçümü (şef 1495f1d1 · 29 Eyl) · YALNIZ PROTOTİP
// node tools/kur/tek_kars_cek.mjs <güncel-önizleme-url> <eski-site-kök> <eski-app-kök> <main-kök>
//   eski-site-kök = git archive 899a7e2 (recla.app ana sayfasının ilk hâli, 22 Eyl) · eski-app-kök = git archive 0adbd21 (16 May PWA)
//   main-kök = git archive origin/main (canlı /app ile sha256 eşitliği bu betikte ölçülür; girişli ekranlar sahte oturumla)
// Mevcut recla.app = canlı https://recla.app (yalnız GET). Güncel = prototip/tek Vercel önizlemesi (oturumsuz).
// Çıktı: karsilastirma/gorsel/<yüzey>-<ekran>-<sürüm>-<genişlik>-<tema>.webp · tools/kur/tek-kars.json (görsel listesi, renk, künye)
// Olmayan ekran boş kalmaz: ████ + ölçülmüş sebep (404, sürümde ekran yok, menü düğmesi yok).
import { createRequire } from 'node:module';
import http from 'node:http';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, existsSync, statSync, mkdirSync, unlinkSync } from 'node:fs';
import { join, extname, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
const require = createRequire('/Users/thereader/.robot/node_modules/');
const { chromium } = require('playwright');
const K = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
let [P, ESKI_SITE, ESKI_APP, MAIN] = process.argv.slice(2);
// S10-1 (2 Eki): --dal-ucu <sha>: önizlemenin kurulduğu commit (dal ucu). Şeritteki içerik sha'sıyla birlikte künyeye yazılır; ikisinin farkı
//   kur_tek_kars.py --teslim'de git diff ile sınanır (yalnız karsilastirma/ · tek-kars.json · prototip/serit.js değişmiş olabilir)
const DAL_UCU = process.argv.includes('--dal-ucu') ? process.argv[process.argv.indexOf('--dal-ucu') + 1] : null;
const DAL = process.argv.includes('--dal') ? process.argv[process.argv.indexOf('--dal') + 1] : 'prototip/tek';
// --cikti <klasör>: tek-kars.json ve görseller başka yere yazılır (sınama/kırmızı örnek; depodaki kayıt değişmez)
const CIKTI = process.argv.includes('--cikti') ? process.argv[process.argv.indexOf('--cikti') + 1] : null;
// --yalniz guncel: yalnız güncel sütun yeniden çekilir · --yalniz renk: yalnız renk ölçümü (görsel yazılmaz); öteki kayıtlar korunur
const YALNIZ = process.argv.includes('--yalniz') ? process.argv[process.argv.indexOf('--yalniz') + 1] : null;
const SEC = new Set(YALNIZ === 'guncel' ? ['guncel'] : ['eski', 'mevcut', 'guncel']);
const JSON_YOL = CIKTI ? join(CIKTI, 'tek-kars.json') : join(K, 'tools/kur/tek-kars.json');
const ESKI_JSON = YALNIZ ? JSON.parse(readFileSync(join(K, 'tools/kur/tek-kars.json'), 'utf8')) : null;
const OUT = CIKTI ? join(CIKTI, 'gorsel') : join(K, 'karsilastirma', 'gorsel'); mkdirSync(OUT, { recursive: true });
const SAAT = () => new Date().toLocaleString('tr-TR', { timeZone: 'Europe/Istanbul', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
const sha = b => createHash('sha256').update(b).digest('hex').slice(0, 8);

// ── yerel sunucu (Vercel cleanUrls benzeri) ──
const TUR = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json', '.webmanifest': 'application/manifest+json' };
const sunucu = kok => http.createServer((q, s) => {
  let yol = decodeURIComponent(q.url.split('?')[0].split('#')[0]);
  if (yol === '/app' || (yol.startsWith('/app/') && !extname(yol))) yol = '/app/index.html';
  const d = join(kok, yol), aday = [d, d + '.html', join(d, 'index.html')].find(x => existsSync(x) && statSync(x).isFile());
  if (!aday) { s.writeHead(404, { 'content-type': 'text/plain' }); return s.end('404'); }
  s.writeHead(200, { 'content-type': TUR[extname(aday)] || 'application/octet-stream' }); s.end(readFileSync(aday));
});
const ac = async kok => { const v = sunucu(kok); await new Promise(r => v.listen(0, '127.0.0.1', r)); return [v, `http://127.0.0.1:${v.address().port}`]; };

// ── ekran kümeleri (kabul listesi S10 · 4) ──
const SITE = [
  ['ana-ilk', 'Ana sayfa · ilk ekran', '/', { bekle: 1800 }],
  ['ana-7sn', 'Ana sayfa · 7,5. saniye (sohbet düğmesi)', '/', { bekle: 7500 }],
  ['ana-orta', 'Ana sayfa · orta', '/', { kaydir: 0.5 }],
  ['ana-alt', 'Ana sayfa · en alt (şirket damgası)', '/', { kaydir: 1 }],
  ['menu', 'Menü açık', '/', { menu: true }],
  ['robots', '/robots', '/robots', {}],
  ['hareket', '/robots/hareket', '/robots/hareket', {}],
  ['yatirimci', '/yatirimci', '/yatirimci', {}],
  ['beyin', '/beyin', '/beyin', {}]
];
const ESKI_APP_YOK = "0adbd21'de 4 ekran var: kurulum, sohbet, katalog, ayarlar (index.html data-jump); bu ekran yok";
const MEVCUT_YOK = 'canlı /app (main, sha256 canlıyla eşit) bu ekranı taşımıyor: iş seçici, sistem seç, B ve C akışları Prototip 4 ile geldi';
const APP = [
  ['giris', 'Giriş · ilk açılış', { eski: 'onboarding', mevcut: 'girissiz', guncel: 'a-giris' }],
  ['karsilama', 'Karşılama · "bugün ne yapalım"', { eski: 'home', mevcut: 'girisli', guncel: 'a' }],
  ['cekmece', 'Çekmece (sol menü)', { eski: 'catalog', mevcut: 'menu', guncel: 'a-menu' }],
  ['is-secici', 'İş seçici · CryptoHighway', { guncel: 'a-isletmeler' }],
  ['sistem-sec', 'Sistem seç', { guncel: 'a-sistemsec' }],
  ['robot', 'Robot kuralları · Strategic Marketing', { mevcut: 'robot-kart', guncel: 'a-marketing' }],
  ['musteri', 'Müşteri detayı · geri bildirim', { mevcut: 'musteri-detay', guncel: 'a-musteridetay' }],
  ['onay', 'Onay', { mevcut: 'onay', guncel: 'a-onay' }],
  ['b-ilk', 'B · ilk ekran (hiçbir şeyi olmayan üye)', { guncel: 'b' }],
  ['b-fikir', 'B · 3 iş fikri', { guncel: 'b-fikir' }],
  ['b-son', 'B · son: iş kuruluyor', { guncel: 'b-kuruluyor' }],
  ['c-ilk', 'C · ilk ekran (işini bağlayan üye)', { guncel: 'c' }],
  ['c-anladim', 'C · İşini böyle anladım', { guncel: 'c-anladim' }],
  ['c-son', 'C · son: ilk 3 taslak', { guncel: 'c-taslaklar' }]
];

// ── renk ölçümü (sayfanın içinde) · "renklerin yandığı yer" alanla ölçülür (site HAFIZA kural) ──
function renkOlc(yuzey) {
  // rgb(): rgb()/rgba() ve color(srgb r g b / a) (color-mix çıktısı 0-1 aralığında) → 0-255
  const rgb = s => { s = String(s); const n = (s.match(/[\d.]+/g) || []).map(Number); if (/^color\(srgb/.test(s)) { const [r, g, b, a] = n; return a == null ? [r * 255, g * 255, b * 255] : [r * 255, g * 255, b * 255, a]; } return n; };
  const hex = a => '#' + a.slice(0, 3).map(x => Math.round(x).toString(16).padStart(2, '0')).join('').toUpperCase();
  const Lm = a => { const f = v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }; return .2126 * f(a[0]) + .7152 * f(a[1]) + .0722 * f(a[2]); };
  const oran = (a, b) => { const x = Lm(a), y = Lm(b); return Math.round((Math.max(x, y) + .05) / (Math.min(x, y) + .05) * 100) / 100; };
  const hsl = a => { const [r, g, b] = a.slice(0, 3).map(x => x / 255), mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2; return { s: mx === mn ? 0 : (l > .5 ? (mx - mn) / (2 - mx - mn) : (mx - mn) / (mx + mn)), l }; };
  const dolu = c => c.length >= 3 && (c.length < 4 || c[3] >= .5);
  const kok = document.documentElement, body = document.body;
  let zemin = rgb(getComputedStyle(body).backgroundColor); if (!dolu(zemin)) zemin = rgb(getComputedStyle(kok).backgroundColor); if (!dolu(zemin)) zemin = [255, 255, 255];
  const arka = e => { let x = e; while (x && x !== document) { const c = rgb(getComputedStyle(x).backgroundColor); if (dolu(c)) return c; x = x.parentElement; } return zemin; };
  const PROTO = '#rc-serit, #rc-serit *, #rc-harita, #rc-harita *, #rc-gorunum, #rc-gorunum *, .pb2-kart';
  // S10-3 (2 Eki): görünür = ilk ekranda (0 ≤ üst < innerHeight, kaydırma yok) + merkezinde elementFromPoint öğenin kendisi ya da içindeki öğe.
  //   Eskiden alan döngüsü yalnız display/visibility/opacity eliyordu: örtülü çekmece düğmesi ve ekran altındaki düğme sayılıyordu.
  //   Alan ölçümü ve CTA ölçümü bu tek tanımı kullanır.
  const gorunur = e => {
    const cs = getComputedStyle(e); if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity === 0) return false;
    const r = e.getBoundingClientRect(); if (!r.width || !r.height || r.top < 0 || r.top >= innerHeight) return false;
    const x = Math.min(Math.max(r.x + r.width / 2, 0), innerWidth - 1), y = Math.min(r.y + r.height / 2, innerHeight - 1), hit = document.elementFromPoint(x, y);
    return !!hit && (hit === e || e.contains(hit));
  };
  let alan = 0, n = 0, buyuk = 0, elenen = 0; const renk = {}, ornek = [];
  for (const e of document.querySelectorAll('body *')) {
    if (e.matches(PROTO)) continue;
    const cs = getComputedStyle(e); if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity === 0) continue;
    const c = rgb(cs.backgroundColor); if (!dolu(c)) continue;
    const { s, l } = hsl(c); if (s < .45 || l < .2 || l > .8) continue;
    if (!gorunur(e)) { elenen++; continue; }
    const r = e.getBoundingClientRect(), a = Math.round(r.width * r.height); if (!a) continue;
    alan += a; n++; if (r.width >= 40 && r.height >= 20) buyuk++;
    const h = hex(c); renk[h] = (renk[h] || 0) + a;
    if (ornek.length < 6) ornek.push((e.tagName.toLowerCase() + (typeof e.className === 'string' && e.className ? '.' + e.className.trim().split(/\s+/)[0] : '')) + ' ' + Math.round(r.width) + '×' + Math.round(r.height) + ' ' + h);
  }
  // CTA: sitenin ana eylemi (.eylem .pill.vurgu, yalnız recla.app) · yoksa: düğme/bağlantı (başlık/menü dışı), arka planı zeminden ayrılan;
  //   /app'te yalnız doygun renkli (mürekkep hap CTA değildir · S10-2). Sıra: görünür (gorunur(), alanla aynı) → yazılı (3+ harf metin ya da
  //   aria-label) → büyük alan. Kaydırma yok. Görünür aday yoksa CTA ████ değil: ekran altındaki/örtülü aday 'gorunur:false' ile yazılır.
  let cta = yuzey === 'site' ? document.querySelector('.eylem .pill.vurgu') : null, ctaGor = cta ? gorunur(cta) : false;
  const adlar = e => { const t = (e.textContent || '').trim().replace(/\s+/g, ' '); return t.replace(/[^\p{L}]/gu, '').length >= 3 ? ['metin', t] : e.getAttribute('aria-label') ? ['aria-label', e.getAttribute('aria-label').trim()] : e.title ? ['title', e.title.trim()] : [null, '']; };
  const aday = [];
  if (!cta || !ctaGor) {
    cta = null;
    for (const e of document.querySelectorAll('a, button, [role=button]')) {
      if (e.matches(PROTO) || e.closest('header, nav, [role=group]')) continue;
      const [ak] = adlar(e); if (!ak) continue;
      const r = e.getBoundingClientRect(); if (!r.width || r.width < 32 || r.height < 28) continue;
      const cs = getComputedStyle(e); if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity === 0) continue;
      const c = rgb(cs.backgroundColor); if (!dolu(c) || oran(c, zemin) < 1.6) continue;
      const doy = hsl(c).s >= .45 && hsl(c).l >= .2 && hsl(c).l <= .8; if (yuzey === 'app' && !doy) continue;
      aday.push([e, gorunur(e) ? 1 : 0, ak === 'metin' ? 1 : 0, doy ? 1 : 0, r.width * r.height]);
    }
    aday.sort((x, y) => y[1] - x[1] || y[2] - x[2] || y[3] - x[3] || y[4] - x[4]);
    if (aday[0]) { cta = aday[0][0]; ctaGor = !!aday[0][1]; }
  }
  const ozet = e => { const cs = getComputedStyle(e), rr = e.getBoundingClientRect(), [ak, ad] = adlar(e), bg = rgb(cs.backgroundColor), fg = rgb(cs.color);
    return { bg: hex(bg), yazi: hex(fg), oran: oran(fg, bg), metin: ad.slice(0, 40), ad_kaynak: ak, gorunur: gorunur(e), saydam: +cs.opacity, kapali: !!e.disabled,
      oge: e.tagName.toLowerCase() + (typeof e.className === 'string' && e.className ? '.' + e.className.trim().split(/\s+/).join('.') : '') + (e.id ? '#' + e.id : ''),
      kutu: [Math.round(rr.x), Math.round(rr.y), Math.round(rr.width), Math.round(rr.height)], bgHam: cs.backgroundColor }; };
  const ctaO = cta ? ozet(cta) : null;
  // ilk yazılı (metinli) aday CTA'dan başkaysa ayrıca yazılır: '/app'in yazılı CTA'sı' ekranın altında olabilir (y > innerHeight)
  const yE = aday.find(x => x[2] && x[0] !== cta), yaziliO = yE ? ozet(yE[0]) : null;
  // gönder yuvarlağı (PB v2 yazma kutusu): ana eylemin rengi burada yanar
  const tus = document.querySelector('.eylem .pill.vurgu .tus');
  const tusC = tus ? rgb(getComputedStyle(tus).backgroundColor) : [], tusO = dolu(tusC) ? hex(tusC) : null;
  // işaret: başlık üçgeni (site) ya da vurgu noktası
  let isaret = null; const pol = document.querySelector('header polygon, .marka-bag polygon');
  const mk = document.querySelector('header.ust-menu .marka');
  if (mk) { const b = rgb(getComputedStyle(mk, '::before').backgroundColor); if (dolu(b)) isaret = hex(b); }
  if (!isaret && pol) { const f = pol.getAttribute('fill') || getComputedStyle(pol).fill; isaret = /^#/.test(f) ? f.toUpperCase() : hex(rgb(f)); }
  const deg = {}; for (const v of ['--vurgu', '--vurgu-dugme', '--pp-isaret', '--accent', '--kirmizi', '--kart', '--surface', '--murekkep', '--ink']) { const x = getComputedStyle(kok).getPropertyValue(v).trim(); if (x) deg[v] = x; }
  const kart = deg['--kart'] || deg['--surface'] || null;
  const vurgu = deg['--pp-isaret'] || deg['--vurgu'] || deg['--accent'] || (Object.entries(renk).sort((a, b) => b[1] - a[1])[0] || [null])[0];
  return { zemin: hex(zemin), metin: hex(rgb(getComputedStyle(body).color)), kart, vurgu, isaret, gonder: tusO, cta: ctaO, yazili: yaziliO, alan, n, buyuk, elenen, ekranH: innerHeight,
    renkler: Object.entries(renk).sort((a, b) => b[1] - a[1]).slice(0, 5), ornek, degisken: deg, sayfaH: Math.round(document.documentElement.scrollHeight) };
}

const UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1';
const baglam = (b, w, tema, ek = {}) => b.newContext({ viewport: { width: w, height: w === 375 ? 812 : 800 }, deviceScaleFactor: w === 375 ? 2 : 1, isMobile: w === 375, hasTouch: w === 375,
  colorScheme: tema === 'acik' ? 'light' : 'dark', serviceWorkers: 'block', ...(w === 375 ? { userAgent: UA } : {}), ...ek });
const gorsel = [], renk = [], hata = [];
const dosyaAd = (yuzey, ekran, surum, w, tema) => `${yuzey}-${ekran}-${surum}-${w}-${tema}`;
async function cek(p, yuzey, ekran, surum, w, tema, ad) {
  if (YALNIZ === 'renk') return;
  const d = dosyaAd(yuzey, ekran, surum, w, tema), jpg = join(OUT, d + '.jpg');
  await p.screenshot({ path: jpg, type: 'jpeg', quality: 90 });
  gorsel.push({ anahtar: d, yuzey, ekran, ad, surum, w, tema, dosya: '/karsilastirma/gorsel/' + d + '.webp' });
}
const yok = (yuzey, ekran, ad, surum, w, tema, sebep) => YALNIZ === 'renk' ? null : gorsel.push({ anahtar: dosyaAd(yuzey, ekran, surum, w, tema), yuzey, ekran, ad, surum, w, tema, dosya: null, sebep });

const b = await chromium.launch();
// güncel bir klasörse (git archive) yerelde sunulur · yerel sunucuda Supabase yönlendirmeleri yok (/robots/hareket verisiz)
let s0 = null; if (!/^https?:/.test(P)) { const [v, u] = await ac(P); s0 = v; P = u; }
const [s1, ESKI_S] = await ac(ESKI_SITE), [s2, ESKI_A] = await ac(ESKI_APP), [s3, MAIN_A] = await ac(MAIN);
const SURUM_SITE = { eski: ESKI_S, mevcut: 'https://recla.app', guncel: P };

// künye: canlı sha256 (çekim başında ve sonunda) · main /app eşitliği · güncel içerik sürümü (şeritten)
async function canli() { const o = {}; for (const y of ['/', '/app', '/yatirimci', '/robots']) { const r = await fetch('https://recla.app' + y); o[y] = sha(Buffer.from(await r.arrayBuffer())); } return o; }
const canliBas = await canli(), canliSaatBas = SAAT();
const mainApp = sha(readFileSync(join(MAIN, 'app/index.html')));

// ── recla.app ──
for (const w of [375, 1280]) for (const tema of ['acik', 'koyu']) {
  const c = await baglam(b, w, tema);
  for (const surum of ['eski', 'mevcut', 'guncel']) {
    if (!SEC.has(surum)) continue;
    for (const [ekran, ad, yol, o] of SITE) {
      if (YALNIZ === 'renk' && ekran !== 'ana-ilk') continue;
      const p = await c.newPage(); p.on('pageerror', e => hata.push(`${surum} site ${ekran} ${w}: ` + String(e).slice(0, 140)));
      let r = null; try { r = await p.goto(SURUM_SITE[surum] + yol, { waitUntil: 'load', timeout: 45000 }); } catch (e) { hata.push(`${surum} ${yol}: ${String(e).slice(0, 100)}`); }
      const st = r ? r.status() : 0;
      if (st === 404) { yok('site', ekran, ad, surum, w, tema, surum === 'eski' ? `899a7e2'de ${yol} sayfası yok (404, git ls-tree ile aynı)` : `${yol} bu sürümde 404 (ölçüldü ${SAAT()})`); await p.close(); continue; }
      if (st !== 200) { yok('site', ekran, ad, surum, w, tema, `HTTP ${st} (ölçüldü ${SAAT()})`); await p.close(); continue; }
      await p.waitForLoadState('networkidle', { timeout: 8000 }).catch(() => {});
      await p.waitForTimeout(o.bekle || 1500);
      if (o.kaydir != null) { await p.evaluate(f => scrollTo(0, (document.documentElement.scrollHeight - innerHeight) * f), o.kaydir); await p.waitForTimeout(1200); }
      if (o.menu) {
        const dg = await p.$('[data-menu]');
        if (!dg) { yok('site', ekran, ad, surum, w, tema, 'bu sürümde menü düğmesi yok ([data-menu] 0)'); await p.close(); continue; }
        await dg.click(); await p.waitForTimeout(800);
      }
      if (ekran === 'ana-ilk' && (w === 1280 || w === 375)) { const x = await p.evaluate(renkOlc, 'site'); renk.push({ yuzey: 'site', surum, w, tema, ...x }); }
      await cek(p, 'site', ekran, surum, w, tema, ad); await p.close();
    }
  }
  await c.close();
}

// ── /app ──
const FX = { user: { id: '00000000-0000-4000-8000-000000000001', aud: 'authenticated', role: 'authenticated', email: 'deneme@ornek.test', app_metadata: { provider: 'email' }, user_metadata: {}, created_at: '2026-09-01T00:00:00Z' },
  owner: { id: '00000000-0000-4000-8000-0000000000aa', auth_user_id: '00000000-0000-4000-8000-000000000001', business_name: 'Deneme Kuaför', city: 'İstanbul', sector: 'kuaför', icp: "Kadıköy'deki kuaförler", plan: 'trial', channels: [{ type: 'email', status: 'connected', active: true }], package_summary: 'Kuaförlere temizlik hizmeti' } };
const b64 = o => Buffer.from(JSON.stringify(o)).toString('base64url');
const jwt = b64({ alg: 'HS256', typ: 'JWT' }) + '.' + b64({ sub: FX.user.id, role: 'authenticated', exp: 4102444800 }) + '.sahte';
const simdi = new Date().toISOString();
const LEADS = [
  { id: 'l1', short_id: 12, business_name: 'Örnek Kuaför (örnek)', segment: 'kuaför', score: 82, status: 'replied', phone: null, whatsapp: null, email: 'ornek@ornek.test', district: 'Kadıköy', source: 'ornek', created_at: simdi, updated_at: simdi, website: null, score_reasoning: 'örnek', raw: {}, notes: null, sold_amount_tl: null, reader_claud_tip: 'Örnek not: fiyat sordu; yerinde görüp net fiyat vermeyi öner.', system_id: null },
  { id: 'l2', short_id: 13, business_name: 'Örnek Berber (örnek)', segment: 'berber', score: 64, status: 'reached', phone: null, whatsapp: null, email: 'ornek2@ornek.test', district: 'Kadıköy', source: 'ornek', created_at: simdi, updated_at: simdi, website: null, score_reasoning: 'örnek', raw: {}, notes: null, sold_amount_tl: null, reader_claud_tip: null, system_id: null }
];
const MEVCUT_ADIM = {
  girissiz: { girisli: false }, girisli: { girisli: true }, menu: { girisli: true, tikla: '#goCatalog' },
  'robot-kart': { girisli: true, js: "typeof rcRobotAc==='function' && rcRobotAc('marketing')" },
  'musteri-detay': { girisli: true, js: "(async()=>{ document.querySelector('#rc-side [data-dz-sheet=\"customers\"]')?.click(); await new Promise(r=>setTimeout(r,1800)); document.querySelector('[data-lead]')?.click(); })()" },
  onay: { girisli: true, tikla: '#rc-side [data-dz-sheet="approvals"]' }
};
async function mevcutSayfa(w, tema, adim) {
  const { girisli, tikla, js } = MEVCUT_ADIM[adim];
  const c = await baglam(b, w, tema);
  // S10-2 (2 Eki): canlı /app'in koyu teması cihaz tercihiyle değil kendi anahtarıyla açılır (Ayarlar › Terminal → localStorage recla.terminal=1,
  //   main app/index.html:2489); koyu sütun bu anahtarla çekilir (yoksa koyu kart açık /app'i ölçüyordu)
  await c.addInitScript(({ girisli, oturum, koyu }) => { localStorage.setItem('recla.pwa_install_dismissed', '1'); localStorage.setItem('recla.install_dismissed', '1'); if (koyu) localStorage.setItem('recla.terminal', '1'); if (girisli) localStorage.setItem('sb-ksbxeauuxzcwsccfjgpc-auth-token', JSON.stringify(oturum)); },
    { girisli, koyu: tema === 'koyu', oturum: { access_token: jwt, token_type: 'bearer', expires_in: 3600, expires_at: 4102444800, refresh_token: 'sahte', user: FX.user } });
  await c.route('https://ksbxeauuxzcwsccfjgpc.supabase.co/**', async r => {
    const p = new URL(r.request().url()).pathname, nesne = (r.request().headers()['accept'] || '').includes('vnd.pgrst.object');
    const cv = (x, st = 200) => r.fulfill({ status: st, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(x) });
    if (r.request().method() === 'OPTIONS') return r.fulfill({ status: 204, headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' } });
    if (!girisli) return cv({ message: 'yerel: oturum yok' }, 401);
    if (p.startsWith('/auth/v1/user')) return cv(FX.user);
    if (p.startsWith('/auth/v1/')) return cv({});
    if (p.startsWith('/rest/v1/owners')) return cv(nesne ? FX.owner : [FX.owner]);
    if (p.startsWith('/rest/v1/leads')) { const id = (new URL(r.request().url()).searchParams.get('id') || '').replace(/^eq\./, ''); const l = id ? LEADS.filter(x => x.id === id) : LEADS; return cv(nesne ? l[0] || null : l); }
    if (p.startsWith('/rest/v1/rpc/')) return cv([]);
    if (p.startsWith('/rest/v1/')) return cv(nesne ? null : []);
    return cv({});
  });
  await c.route(/\/realtime\/v1\//, r => r.abort());
  const p = await c.newPage(); p.on('pageerror', e => hata.push(`mevcut app ${adim} ${w}: ` + String(e).slice(0, 140)));
  await p.goto(MAIN_A + '/app'); await p.waitForTimeout(3500);
  if (tikla) { await p.evaluate(s => document.querySelector(s)?.click(), tikla); await p.waitForTimeout(1600); }
  if (js) { await p.evaluate(js); await p.waitForTimeout(1800); }
  return [c, p];
}
for (const w of [375, 1280]) for (const tema of ['acik', 'koyu']) {
  // en eski (0adbd21 PWA)
  for (const [ekran, ad, h] of APP) {
    if (!SEC.has('eski') || (YALNIZ === 'renk' && ekran !== 'karsilama')) continue;
    if (!h.eski) { yok('app', ekran, ad, 'eski', w, tema, ESKI_APP_YOK); continue; }
    const c = await baglam(b, w, tema); const p = await c.newPage(); p.on('pageerror', e => hata.push('eski app: ' + String(e).slice(0, 140)));
    await p.goto(ESKI_A + '/index.html'); await p.waitForTimeout(1200);
    await p.evaluate(e => { const x = document.querySelector(`[data-jump="${e}"]`); if (x) x.click(); }, h.eski); await p.waitForTimeout(900);
    await p.evaluate(() => { const d = document.querySelector('.devbar, [data-devbar], .dev'); if (d) d.style.display = 'none'; });
    if (ekran === 'karsilama') { const x = await p.evaluate(renkOlc, 'app'); renk.push({ yuzey: 'app', surum: 'eski', w, tema, ...x }); }
    await cek(p, 'app', ekran, 'eski', w, tema, ad); await c.close();
  }
  // mevcut (main = canlı, sahte oturum)
  for (const [ekran, ad, h] of APP) {
    if (!SEC.has('mevcut') || (YALNIZ === 'renk' && ekran !== 'karsilama')) continue;
    if (!h.mevcut) { yok('app', ekran, ad, 'mevcut', w, tema, MEVCUT_YOK); continue; }
    const [c, p] = await mevcutSayfa(w, tema, h.mevcut);
    if (ekran === 'karsilama') { const x = await p.evaluate(renkOlc, 'app'); renk.push({ yuzey: 'app', surum: 'mevcut', w, tema, ...x }); }
    await cek(p, 'app', ekran, 'mevcut', w, tema, ad); await c.close();
  }
  // güncel (önizleme; her adresten önce about:blank: yalnız hash değişen goto ekranı yeniden kurmaz · prototip HAFIZA)
  const c = await baglam(b, w, tema); const p = await c.newPage(); p.on('pageerror', e => hata.push(`güncel app ${w}: ` + String(e).slice(0, 140)));
  for (const [ekran, ad, h] of APP) {
    if (YALNIZ === 'renk' && ekran !== 'karsilama') continue;
    await p.goto('about:blank'); const r = await p.goto(P + '/app#' + h.guncel, { waitUntil: 'load', timeout: 45000 });
    if (r.status() !== 200) { yok('app', ekran, ad, 'guncel', w, tema, `HTTP ${r.status()}`); continue; }
    await p.waitForTimeout(2600);
    if (ekran === 'karsilama') { const x = await p.evaluate(renkOlc, 'app'); renk.push({ yuzey: 'app', surum: 'guncel', w, tema, ...x }); }
    // ONARIM 1: renk ölçümü CTA adayını ekrana getirir (kaydırır); görüntü ilk ekrandan alınır ('… bugün ne yapalım?' satırı karede)
    await p.evaluate(() => { document.querySelectorAll('.kaydir,.kz-sahne').forEach(k => { k.scrollTop = 0; }); scrollTo(0, 0); }); await p.waitForTimeout(300);
    await cek(p, 'app', ekran, 'guncel', w, tema, ad);
  }
  await c.close();
}

// güncel içerik sürümü: önizlemenin şeridinden
let guncel = null;
{ const c = await b.newContext(); const p = await c.newPage(); await p.goto(P + '/', { waitUntil: 'load' }); await p.waitForTimeout(1500);
  guncel = await p.evaluate(() => { const s = document.querySelector('#rc-serit'); return s ? { sha: s.querySelector('code').textContent.trim(), saat: (s.querySelector('code').nextSibling || {}).textContent.replace(/^·\s*/, '').trim() } : null; });
  await c.close(); }
const canliSon = await canli(), canliSaatSon = SAAT();
await b.close(); s1.close(); s2.close(); s3.close(); if (s0) s0.close();

// webp: telefon 2x → 1,5x (750 → 563 px) · masaüstü 1x · kalite 64
const py = spawnSync('python3', ['-c', `
import sys, pathlib
from PIL import Image
n = 0
for j in sorted(pathlib.Path(sys.argv[1]).glob('*.jpg')):
    im = Image.open(j).convert('RGB')
    if im.width == 750: im = im.resize((563, round(im.height * 563 / 750)), Image.LANCZOS)
    im.save(j.with_suffix('.webp'), 'WEBP', quality=64, method=6); j.unlink(); n += 1
print(n)`, OUT], { encoding: 'utf8' });
if (py.status !== 0) { console.error(py.stderr); process.exit(1); }

const kunye = {
  eski: { site: { sha: '899a7e2', tarih: '22 Eyl 06:14', not: 'recla.app ana sayfasının ilk hâli ("/ = kullanıcı sayfası")' }, app: { sha: '0adbd21', tarih: '16 May 18:35 UTC', not: 'PWA kabuğu; o dönemde recla.app/ adresinde PWA\'nın kendisi duruyordu' } },
  mevcut: { canli_bas: canliBas, canli_son: canliSon, saat_bas: canliSaatBas, saat_son: canliSaatSon, degismedi: JSON.stringify(canliBas) === JSON.stringify(canliSon), main_app: mainApp, main_app_esit: mainApp === canliBas['/app'] },
  guncel: { sha: guncel ? guncel.sha : '████', saat: guncel ? guncel.saat : 'şerit okunamadı', adres: s0 ? 'yerel git archive' : P, dal: DAL, dal_ucu: DAL_UCU },
  cekim: SAAT()
};
let gorselSon = gorsel, renkSon = renk;
// seçici kipte mevcut sütunun görüntüleri önceki tam çekimden: çekim aralığı onun başından bu ölçümün sonuna yazılır
if (YALNIZ && ESKI_JSON.kunye.mevcut.degismedi && JSON.stringify(ESKI_JSON.kunye.mevcut.canli_bas) === JSON.stringify(kunye.mevcut.canli_son)) kunye.mevcut.saat_bas = ESKI_JSON.kunye.mevcut.saat_bas;
if (YALNIZ === 'guncel') { gorselSon = ESKI_JSON.gorsel.filter(g => g.surum !== 'guncel').concat(gorsel); renkSon = ESKI_JSON.renk.filter(r => r.surum !== 'guncel').concat(renk); kunye.eski = ESKI_JSON.kunye.eski; }
if (YALNIZ === 'renk') { gorselSon = ESKI_JSON.gorsel; kunye.guncel = ESKI_JSON.kunye.guncel; }
writeFileSync(JSON_YOL, JSON.stringify({ kunye, site: SITE.map(([e, a]) => [e, a]), app: APP.map(([e, a]) => [e, a]), gorsel: gorselSon, renk: renkSon, hata: [...new Set(hata)].slice(0, 30) }, null, 1) + '\n');
console.log('görsel', gorsel.filter(g => g.dosya).length, '· ████', gorsel.filter(g => !g.dosya).length, '· webp', py.stdout.trim(), '· renk', renk.length, '· hata', new Set(hata).size);
console.log('künye', JSON.stringify(kunye));
