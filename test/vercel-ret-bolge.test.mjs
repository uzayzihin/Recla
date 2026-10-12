// vercel.json kapısı: ret bağlantısının iki biçimi ret.html'e ulaşır, fonksiyon bölgesi fra1.
//
// Neden (24 Eyl, mutabakat 20 §1 satır 8 ve 3):
//   * Canlı /ret/<jeton> 404 veriyordu (x-vercel-error NOT_FOUND). cleanUrls açıkken ret.html
//     dosyası yalnız /ret yolunda sunulur; /ret.html hedefli rewrite var olmayan yola gider.
//   * mail-outbound bağlantıyı `<unsub_base_url>/<jeton>` diye kurar; 0075 Recla tabanını
//     https://recla.app/ret.html yazar. Yani giden biçim /ret.html/<jeton> da çalışmalı.
//   * Fonksiyonlar iad1'de koşuyordu (x-vercel-id fra1::iad1). Kullanıcı onayı 23 Eyl 07:06.
//
// Yönlendirme sırası Vercel'in belgelenen sırasının sadeleştirilmiş hâli: redirects → dosya
// sistemi (cleanUrls: x.html yalnız /x'te) → rewrites. Kırmızı örnek: origin/main 19b1a81'deki
// kurallar, bu kapıda DURMALI.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const oku = (y) => readFileSync(path.join(KOK, y), 'utf8');
const JETON = 'a'.repeat(32) + '0123456789abcdef'.repeat(2);   // 64 hex, sahte

// path-to-regexp'in burada kullanılan alt kümesi: literal parça · :ad (tek parça) · :ad* (0+ parça)
function eslestir(kalip, yol) {
  if (kalip.includes('(')) return null;   // regex kalıbı bu alt kümede değil
  const k = kalip.split('/').filter(Boolean), y = yol.split('/').filter(Boolean);
  const par = {};
  let i = 0;
  for (let j = 0; j < k.length; j++) {
    const p = k[j];
    if (p.startsWith(':') && p.endsWith('*')) { par[p.slice(1, -1)] = y.slice(i).join('/'); i = y.length; continue; }
    if (p.startsWith(':')) { if (i >= y.length) return null; par[p.slice(1)] = y[i++]; continue; }
    if (y[i] !== p) return null;
    i++;
  }
  return i === y.length ? par : null;
}
const doldur = (hedef, par) => hedef.replace(/:([A-Za-z_]+)/g, (_, a) => par[a] ?? '');

// cleanUrls açıkken sunulan yol → dosya
function dosyaSistemi(cfg, yol) {
  const y = yol.replace(/\/+$/, '') || '/';
  const aday = cfg.cleanUrls
    ? [y === '/' ? 'index.html' : y.slice(1) + '.html', path.join(y.slice(1), 'index.html')]
    : [y.slice(1), path.join(y.slice(1), 'index.html')];
  if (cfg.cleanUrls && /\.html$/.test(y)) return null;   // cleanUrls: .html yolu dosyaya çıkmaz
  return aday.find((d) => d && existsSync(path.join(KOK, d))) || null;
}

// Tarayıcının son adresi ve sunulan dosya
function coz(cfg, yol) {
  let adres = yol;
  for (const r of cfg.redirects || []) {
    if (r.has && !r.has.every((h) => h.type === 'host' && h.value === 'recla.app')) continue;   // KA22 V4: başka host'a koşullu kural (www → kök) recla.app isteğine uygulanmaz
    const p = eslestir(r.source, adres);
    if (p) { adres = doldur(r.destination, p); break; }
  }
  let dosya = dosyaSistemi(cfg, adres);
  if (!dosya) {
    for (const r of cfg.rewrites || []) {
      const p = eslestir(r.source, adres);
      if (p) { dosya = dosyaSistemi(cfg, doldur(r.destination, p)); break; }
    }
  }
  return { adres, dosya };
}

// ret.html'in jeton okuma satırları, sayfadan birebir alınır
function sayfaJetonu(adres) {
  const s = oku('ret.html');
  const satirlar = ['var qT', 'var son', 'var JETON_RE', 'var jeton'].map((b) => {
    const m = s.split('\n').find((l) => l.trim().startsWith(b));
    assert.ok(m, 'ret.html satırı yok: ' + b);
    return m.trim();
  });
  const u = new URL('https://recla.app' + adres);
  const f = new Function('location', 'URLSearchParams', satirlar.join('\n') + '\nreturn jeton;');
  return f({ pathname: u.pathname, search: u.search }, URLSearchParams);
}

// mail-outbound'un kurduğu bağlantı: kodda birebir aranır, aynı mantık burada uygulanır
function mailBaglantisi(taban, jeton) {
  const js = JSON.parse(oku('n8n-workflows/mail-outbound.json')).nodes
    .map((n) => (n.parameters && n.parameters.jsCode) || '').join('\n');
  assert.match(js, /const base = String\(d\.unsub_base_url\)\.replace\(\/\\\/\+\$\/, ''\);/);
  assert.match(js, /const retUrl = base \+ '\/' \+ token;/);
  return String(taban).replace(/\/+$/, '') + '/' + jeton;
}

// /ret/<jeton>'a uygulanan son CSP: ret.html'in yüklediği betik (jsDelivr) ve bağlandığı Supabase adresi izinli mi
function cspSorunu(cfg, adres) {
  let csp = null;
  for (const h of cfg.headers || []) {
    if (!eslestir(h.source, adres)) continue;
    for (const b of h.headers) if (b.key.toLowerCase() === 'content-security-policy') csp = b.value;
  }
  if (!csp) return 'CSP yok';
  const s = oku('ret.html');
  const betik = (s.match(/<script src="(https:\/\/[^/"]+)\//) || [])[1];
  const sb = (s.match(/__RECLA_SUPABASE_URL\s*=\s*"([^"]+)"/) || [])[1];
  const yon = (ad) => ((csp.split(';').map((x) => x.trim()).find((x) => x.startsWith(ad + ' ')) || '').split(/\s+/));
  if (!betik || !yon('script-src').includes(betik)) return 'script-src ' + betik + ' izinsiz';
  if (!sb || !yon('connect-src').includes(sb)) return 'connect-src ' + sb + ' izinsiz';
  return null;
}

// ret.html'in jeton betiğini sahte tarayıcıda koştur; kartın son hâlini döndür
function sayfayiKostur(adres, pencere, betikDegis = (x) => x) {
  const s = oku('ret.html');
  const bloklar = [...s.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]);
  const betik = betikDegis(bloklar.find((b) => b.includes('JETON_RE')));
  const kart = { innerHTML: '' };
  const document = { getElementById: (id) => (id === 'kart' ? kart : { onclick: null }), documentElement: { dataset: {} } };
  const u = new URL('https://recla.app' + adres);
  const win = { __RECLA_SUPABASE_URL: 'https://x.supabase.co', __RECLA_SUPABASE_ANON: 'anon', ...pencere };
  new Function('window', 'document', 'location', 'URLSearchParams', betik)(win, document, { pathname: u.pathname, search: u.search }, URLSearchParams);
  return kart.innerHTML;
}

function sorunlar(cfg) {
  const s = [];
  if (JSON.stringify(cfg.regions) !== JSON.stringify(['fra1'])) s.push('bölge fra1 değil: ' + JSON.stringify(cfg.regions));
  for (const taban of ['https://recla.app/ret', 'https://recla.app/ret.html']) {
    const yol = new URL(mailBaglantisi(taban, JETON)).pathname;
    const { adres, dosya } = coz(cfg, yol);
    if (dosya !== 'ret.html') s.push(yol + ' → ' + (dosya || '404'));
    else if (sayfaJetonu(adres) !== JETON) s.push(yol + ' → sayfa jetonu okuyamıyor (' + adres + ')');
    else { const c = cspSorunu(cfg, adres); if (c) s.push(yol + ' → ' + c); }
  }
  for (const yol of ['/ret', '/ret?t=' + JETON]) {
    if (coz(cfg, yol.split('?')[0]).dosya !== 'ret.html') s.push(yol + ' → 404');
  }
  return s;
}

const cfg = JSON.parse(oku('vercel.json'));

test('yeşil: vercel.json ret bağlantısının iki biçimini ret.html\'e ulaştırır, bölge fra1', () => {
  assert.deepEqual(sorunlar(cfg), []);
});

test('yeşil: sayfa jetonu yol ve sorgu biçiminden okur, kısa jetonu reddeder', () => {
  assert.equal(sayfaJetonu('/ret/' + JETON), JETON);
  assert.equal(sayfaJetonu('/ret?t=' + JETON), JETON);
  assert.equal(sayfaJetonu('/ret/abc123'), '');
});

test('kırmızı: origin/main 19b1a81 kuralları durur (ret 404 ×2 + bölge yok)', () => {
  const eski = {
    cleanUrls: true,
    redirects: [{ source: '/teshis', destination: '/' }, { source: '/satin-al', destination: '/#teshis-formu' }],
    rewrites: [
      { source: '/randevu', destination: '/randevu.html' },
      { source: '/ret', destination: '/ret.html' },
      { source: '/ret/:token', destination: '/ret.html' },
    ],
  };
  const s = sorunlar(eski);
  assert.equal(s.length, 3, s.join(' | '));
  assert.ok(s.some((x) => x.startsWith('bölge')));
  assert.ok(s.some((x) => x.startsWith('/ret/' + JETON)));
  assert.ok(s.some((x) => x.startsWith('/ret.html/' + JETON)));
});

test('kırmızı: bölge iad1 ya da iki bölge durur', () => {
  assert.ok(sorunlar({ ...cfg, regions: ['iad1'] }).some((x) => x.startsWith('bölge')));
  assert.ok(sorunlar({ ...cfg, regions: ['fra1', 'iad1'] }).some((x) => x.startsWith('bölge')));
});

test('kırmızı: /ret/<jeton> CSP\'si jsDelivr ya da Supabase\'i kapatırsa durur', () => {
  const bozCsp = (f) => ({ ...cfg, headers: cfg.headers.map((h) => (h.source === '/ret/:token*'
    ? { ...h, headers: h.headers.map((b) => ({ ...b, value: f(b.value) })) } : h)) });
  assert.ok(sorunlar(bozCsp((v) => v.replace(' https://cdn.jsdelivr.net', ''))).some((x) => x.includes('script-src')));
  assert.ok(sorunlar(bozCsp((v) => v.replace(/ https:\/\/[a-z]+\.supabase\.co/, ''))).some((x) => x.includes('connect-src')));
});

test('yeşil: supabase-js yüklenmezse sayfa görünür hata basar (sonsuz "Yükleniyor…" yok)', () => {
  const k = sayfayiKostur('/ret/' + JETON, {});
  assert.match(k, /SAYFA YÜKLENEMEDİ/);
  assert.match(k, /hello@recla\.app/);
});

// Sahte tarayıcı: kart, düğmeler ve createElement; rpc çağrılan fonksiyonun adına göre cevap verir.
// supabase-js rpc() ağ/sunucu hatasını reddetmez, { data: null, error } ile çözer; sahte istemci iki hâli de sınar.
// Hiçbir gerçek istek atılmaz: createClient sahte, düğmeye "basmak" onclick'i sahte düğmeyle çağırmaktır.
async function sayfa(cevaplar, betikDegis = (x) => x) {
  const cagri = [];
  const sahte = { supabase: { createClient: () => ({ rpc: (ad) => { cagri.push(ad); return cevaplar[ad](); } }) } };
  const kart = { innerHTML: '' };
  const ogeler = {};
  const oge = (id) => (ogeler[id] ||= { id, onclick: null, disabled: false, textContent: '', eklenen: [],
    parentNode: { insertBefore: (p) => ogeler[id].eklenen.push(p.textContent) }, nextSibling: null });
  const document = {
    getElementById: (id) => (id === 'kart' ? kart : oge(id)),
    createElement: () => ({ style: {}, textContent: '' }),
    documentElement: { dataset: {} },
  };
  const s = oku('ret.html');
  const betik = betikDegis([...s.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]).find((b) => b.includes('JETON_RE')));
  new Function('window', 'document', 'location', 'URLSearchParams', betik)(
    { __RECLA_SUPABASE_URL: 'https://x.supabase.co', __RECLA_SUPABASE_ANON: 'anon', ...sahte }, document,
    { pathname: '/ret/' + JETON, search: '' }, URLSearchParams);
  const bekle = () => new Promise((r) => setTimeout(r, 0));
  await bekle();
  return {
    kart: () => kart.innerHTML, cagri, dugme: () => ogeler.btn,
    bas: async () => { ogeler.btn.onclick.call(ogeler.btn); await bekle(); },
  };
}
const GECERLI = () => Promise.resolve({ data: [{ gecerli: true, zaten_ret: false, adres: 'a***b@ornek.com', firma: 'Ornek', gonderen: 'PCS' }], error: null });
const HATA = () => Promise.resolve({ data: null, error: { message: 'FetchError: ağ' } });
const RED = () => Promise.reject(new Error('ağ'));

test('yeşil: sunucu hatası ({error}) ya da reddedilen istek "yüklenemedi" der, "bağlantı geçersiz" demez', async () => {
  for (const c of [HATA, RED]) {
    const k = (await sayfa({ ret_durum: c })).kart();
    assert.match(k, /SAYFA YÜKLENEMEDİ/);
    assert.doesNotMatch(k, /BAĞLANTI GEÇERSİZ/);
  }
});

test('yeşil: geçersiz jeton (gecerli=false) "bağlantı geçersiz" der · zaten_ret "zaten listede değil" der', async () => {
  const k = (await sayfa({ ret_durum: () => Promise.resolve({ data: [{ gecerli: false, zaten_ret: false }], error: null }) })).kart();
  assert.match(k, /BAĞLANTI GEÇERSİZ/);
  assert.match(k, /süresi dolmuş/);
  const z = (await sayfa({ ret_durum: () => Promise.resolve({ data: [{ gecerli: true, zaten_ret: true, gonderen: 'PCS' }], error: null }) })).kart();
  assert.match(z, /zaten listede değil/);
});

test('yeşil: geçerli jeton onay ekranı açar; sayfa açılınca ret_al çağrılmaz, yalnız düğmeyle', async () => {
  const t = await sayfa({ ret_durum: GECERLI, ret_al: () => Promise.resolve({ data: [{ ok: true, mesaj: 'Tamam.' }], error: null }) });
  assert.match(t.kart(), /listeden çıkar/);
  assert.deepEqual(t.cagri, ['ret_durum']);
  await t.bas();
  assert.deepEqual(t.cagri, ['ret_durum', 'ret_al']);
  assert.match(t.kart(), /KAYDEDİLDİ/);
});

test('yeşil: ret_al {error} döner ya da reddedilirse düğme geri gelir, sebep yazılır', async () => {
  for (const c of [HATA, RED, () => Promise.resolve({ data: [{ ok: false, mesaj: 'Süre doldu.' }], error: null })]) {
    const t = await sayfa({ ret_durum: GECERLI, ret_al: c });
    await t.bas();
    const b = t.dugme();
    assert.equal(b.disabled, false);
    assert.equal(b.textContent, 'Evet, listeden çıkar');
    assert.equal(b.eklenen.length, 1);
    assert.match(b.eklenen[0], /Kaydedilemedi|Süre doldu/);
  }
});

test('kırmızı: {error} dalı çıkarılırsa sunucu hatası "bağlantı geçersiz" diye görünür (f311f84 hâli)', async () => {
  const t = await sayfa({ ret_durum: HATA }, (b) => b.replace(/^\s*if \(r\.error\) \{ yuklenemedi\(\); return; \}\n/m, ''));
  assert.match(t.kart(), /BAĞLANTI GEÇERSİZ/);
});

test('kırmızı: ret_al\'ın ret kolu çıkarılırsa reddedilen istekte düğme "Kaydediliyor…"da donar (2b1aa1b hâli)', async () => {
  // Reddeden "thenable": ret kolu verilirse onu çağırır, verilmezse hiçbir şey olmaz (işlenmemiş ret yok, ekran donar).
  const redThenable = () => ({ then: (ok, red) => { if (red) red(new Error('ağ')); } });
  const t = await sayfa({ ret_durum: GECERLI, ret_al: redThenable }, (b) => b.replace('}, function(){ kaydedilemedi(); });', '});'));
  await t.bas();
  assert.equal(t.dugme().disabled, true);
  assert.equal(t.dugme().textContent, 'Kaydediliyor…');
});

test('kırmızı: koruma satırı çıkarılırsa supabase-js yokken betik çöker', () => {
  assert.throws(() => sayfayiKostur('/ret/' + JETON, {}, (b) => b.replace(/^\s*if \(!window\.supabase[^\n]*\n/m, '')), TypeError);
});

test('kırmızı: yönlendirme jetonu düşürürse sayfa okuyamaz', () => {
  const bozuk = { ...cfg, redirects: cfg.redirects.map((r) => (r.source === '/ret.html/:token' ? { ...r, destination: '/ret' } : r)) };
  assert.ok(sorunlar(bozuk).some((x) => x.includes('sayfa jetonu okuyamıyor')));
});
