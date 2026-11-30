// Tek /app kabuğu (KİKS §EO · §EQ, 19 Eki 2026). Kullanıcı: "bildiğin Claude AI'nin aynısıydı … sistemler falan vardı … recent chats
// yerine bizde … aktif işler" · "birden fazla /app istemiyorum … recla.app/app tek bir şey türevleri ya da benzerleri var olmasın".
// Ölçülenler:
//   EO5-1 · /app = claude.ai anatomili kabuk: çekmecede Sistemler · Projeler · Raporlar, son sohbetlerin yerinde Aktif İşler; "müşteri" dili
//   EO5-2 · girişsiz kabukta kurucu verisi ve görünür kimlik 0 (ad · iş ortağı · iç kimlik · kaynak kimliği · e-posta)
//   EQ5-1 · (tek istisna app/recla/index.html, #606, APP_ISTISNA) ikinci /app yüzeyi yok: app/ altında yayına giden dosya yalnız kabuk + kurulu sistem sayfaları (Focus · İçerik); m/app · pb
//           yok; eski adresler kalıcı yönlendirmede (rota benzetimi test/app-yayin-rota); depoda yayına giden bağlarda eski adres 0.
//           İçerik (app/sistem/icerik): her kullanıcıya kendi işletmesi için açık kurulu sistem sayfası (19 Kas: yönetici rolü değil); The Reader 18 Kas 2026: «Olum recla sitesinin
//           erişimi varsa sitenin altına sosyal medya içerik yönetimi diye koysana». Başka app/sistem/* sayfası yine ikinci yüzey sayılır.
//   EQ5-2 · yayındaki her dosyada "The Run Keyboard" 0 (old/ · _dil dahil); kalan içerik gerekçeli açık listede (RK_IZINLI)
//   EB    · girişsiz örnek kip: kapı sayfayı açık bırakır (yönlendirme yok); yazma kutusu ve "Google ile devam et" girişi açar
//   EH    · aşama 1: girişli yazma kutusu claude-proxy /chat ucuna gider (sahte proxy, gerçek dosyalar sanal ortamda); sınır mesajı
//           sunucunun message_user'ı; istemci gönderim/onay ucu çağırmaz
//   node --test test/app-tek-kabuk.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import vm from 'node:vm';

const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const oku = (f) => readFileSync(path.join(KOK, f), 'utf8');
const KABUK = 'app/index.html', OTURUM = 'assets/app-oturum.js', VERI = 'assets/app-kabuk-veri.js', CLAUDE = 'assets/app-kabuk-claude.js';
const BETIK = ['assets/magician-app.js', OTURUM, VERI, CLAUDE, 'assets/app-kabuk-onay.js', 'assets/app-kabuk-ayarlar.js', 'assets/app-kabuk-karsilama.js', 'assets/app-kabuk-kurulum.js'];
const PROXY = 'supabase/functions/claude-proxy/index.ts';
const izli = () => execSync(`git -C "${KOK}" ls-files`, { maxBuffer: 1 << 26 }).toString().split('\n').filter(Boolean);

// ── EO5-1 ──
export function anatomiIz(h) {
  const s = [];
  const cek = (h.match(/<aside class="a-cekmece"[\s\S]*?<\/aside>/) || [''])[0];
  if (!cek) s.push('çekmece yok');
  for (const ad of ['Sistemler', 'Projeler', 'Raporlar', 'Müşteriler', 'Onay']) if (!cek.includes(`<span class="a-satir-ad">${ad}</span>`)) s.push(`çekmecede ${ad} yok`);
  if (!/<h2 class="a-son-bas">Aktif İşler<\/h2>/.test(h)) s.push('ana ekranda Aktif İşler yok');
  if (!/data-aktif-cekmece/.test(h)) s.push('çekmecede Aktif İşler listesi yok');
  if (/Son sohbetler|Recents|Recent chats/.test(h)) s.push('son sohbetler adı geri geldi');
  if (/(?<!\p{L})[İi]ş ortağı|Alıcılar|\bLeads?\b/u.test(h.replace(/<script[\s\S]*?<\/script>/g, ''))) s.push('görünür metinde iş ortağı/alıcı/lead');
  return s;
}

test('EO5-1 · /app claude.ai anatomisi: Sistemler · Projeler · Raporlar · Aktif İşler; "müşteri" dili', () => {
  assert.deepEqual(anatomiIz(oku(KABUK)), []);
  const bozuk = oku(KABUK).replace('<h2 class="a-son-bas">Aktif İşler</h2>', '<h2 class="a-son-bas">Son sohbetler</h2>').replace('<span class="a-satir-ad">Sistemler</span>', '<span class="a-satir-ad">Modüller</span>');
  assert.deepEqual(anatomiIz(bozuk), ['çekmecede Sistemler yok', 'ana ekranda Aktif İşler yok', 'son sohbetler adı geri geldi']);
  assert.ok(anatomiIz(oku(KABUK).replace('</main>', '<p>İş ortağı listesi</p></main>')).length === 1);
});

// ── EO5-2 ──
const KURUCU = [['kurucu adı', /Yusuf|İslam Aydın/g], ['iş ortağı adı', /CryptoHighway|Supervise|pcssoft|uzayzihin/gi], ['iç kimlik', /KPnYjr42/g],
  ['e-posta', /(?<![A-Za-z0-9._%+-])(?!hello@recla\.app)[A-Za-z0-9._%+-]+@(?!example\.com)[A-Za-z0-9-]+\.[A-Za-z.]{2,}/g],   // kurumsal rol kutusu izinli
  ['kaynak kimliği', /RC_KIMLIK\s*=|data-k="K\d|Kaynak İzi ·/g],
  ['ders/kod izi', /KİKS|§E[A-Z]\d?|DKS §/g]];
export function kurucuIz(metin, ad) {
  const s = [];
  // görünmeyen yorumlar düşer (yorum süzgeci ayrı kapı); kod kalır
  const g = metin.replace(/<!--[\s\S]*?-->/g, ' ').replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/(?<![:'"\w\\])\/\/[^\n]*/g, ' ');
  for (const [k, rx] of KURUCU) { const n = (g.match(rx) || []).length; if (n) s.push(`${ad}: ${k} ${n}`); }
  return s;
}

test('EO5-2 · girişsiz kabukta kurucu verisi · iş ortağı adı · iç/kaynak kimliği · e-posta · kod izi 0 (sayfa + betikler)', () => {
  for (const f of [KABUK, ...BETIK]) assert.deepEqual(kurucuIz(oku(f), f), []);
  // kırmızı: eski /m/app kabuğunun görünür kaynak izi ve kimlik sözlüğü
  const p = kurucuIz('<span class="f-iz">Kaynak İzi · XWobK9US :141</span><script>window.RC_KIMLIK = {"XWobK9US": "x"};</script><p>KİKS §EO</p>', 'eski').join(' | ');
  assert.equal(p, 'eski: kaynak kimliği 2 | eski: ders/kod izi 2');
  assert.deepEqual(kurucuIz('<p>Yusuf, CryptoHighway için</p>', 'x'), ['x: kurucu adı 1', 'x: iş ortağı adı 1']);
  assert.deepEqual(kurucuIz('<a href="mailto:hello@recla.app">hello@recla.app</a> kisi.zz@gmail.com', 'x'), ['x: e-posta 1']);
  assert.deepEqual(kurucuIz('/* KİKS §EO */ var a = 1;', 'x'), []);
});

// ── EQ5-1 ──
// bağ = adres taşıyan öznitelik ya da JSON alanı (href · src · action · content · "url"/"href"/"start_url"); koddaki yol karşılaştırması bağ değildir
const ESKI_YOL = /(?:\b(?:href|src|action|content)\s*=\s*|"(?:url|href|start_url)"\s*:\s*)["'](?:https:\/\/recla\.app)?\/(?:m\/app|app\/(?:uygulama|runkeyboard|moduller|hesaplar|mentor|ekip)|pb)(?=["'#?/])/;
// yayına giden metin dosyaları (.vercelignore'un düşürdükleri dışı); yönlendirme kaynağı ve yayın listesi araçları sayılmaz
const YAYIN_DISI = /^(?:_arsiv\/|tools\/|test\/|docs\/|Bilinc\/|design_handoff|outputs\/|node_modules\/|\.github\/|supabase\/|n8n)|^vercel\.json$|\.md$/;
// Açık, gerekçeli istisna (tek dosya): The Reader 20 Kas 2026 23:4x, birebir: «Recla app slash app'ın yanına bir slash daha koy … oraya recla yaz … Recla app slash recla»
// (kayıt uzayzihin/recla-bilinc#606, uzak orkestra paneli). Yalnız bu dosya; başka hiçbir yeni /app dosyasına izin yok.
export const APP_ISTISNA = ['app/recla/index.html'];
export function ikinciYuzey(dosyalar, okuF = oku) {
  const s = [];
  for (const f of dosyalar) {
    if (/^app\//.test(f) && f !== 'app/index.html' && !APP_ISTISNA.includes(f) && !/^app\/sistem\/(?:focus|icerik)\//.test(f)) s.push(`ikinci /app dosyası: ${f}`);
    if (/^(m\/app|pb)\//.test(f)) s.push(`ikinci /app dosyası: ${f}`);
  }
  for (const f of dosyalar) {
    if (YAYIN_DISI.test(f) || !/\.(html|js|json|webmanifest|xml|txt)$/.test(f)) continue;
    const t = okuF(f); if (t == null) continue; const m = t.match(new RegExp(ESKI_YOL.source, 'g'));
    if (m) s.push(`${f}: eski /app bağı ${m.length}`);
  }
  return s;
}

test('EQ5-1 · ikinci /app yüzeyi yok: app/ altında yalnız kabuk + kurulu sistem sayfaları (Focus · İçerik); m/app · pb yok; yayına giden dosyalarda eski /app bağı 0', () => {
  const yayin = new Set(yayinDosyalari());
  assert.deepEqual(ikinciYuzey(izli().filter((f) => yayin.has(f) || /^(?:app|m\/app|pb)\//.test(f))), []);   // yayın kümesi (.vercelignore dışı, old/ dahil)
  for (const d of ['app/uygulama', 'app/runkeyboard', 'app/moduller', 'app/hesaplar', 'app/mentor', 'app/ekip', 'm/app', 'pb']) assert.ok(!existsSync(path.join(KOK, d)), d);
  // İçerik istisnası yalnız kapılı sayfa olarak geçer: giriş kapısı, kullanıcı sorgusu (yönetici rolü değil) ve kapı açılmadan bütün sayfayı örten kural
  const ic = oku('app/sistem/icerik/index.html');
  assert.match(ic, /RC_OTURUM\.kapi\(\)/, 'İçerik: giriş kapısı yok');
  assert.match(ic, /rpc\/icerik_kullanabilir_mi/, 'İçerik: kullanıcı sorgusu yok');
  assert.ok(!/pcs_yonetici_mi/.test(ic), 'İçerik: PCS yönetici rolüyle açılmamalı');
  assert.ok(ic.includes('html:not([data-icerik-yetki="var"]) body>:not(.ik-kapi)'), 'İçerik: kapı açılmadan sayfayı örten kural yok');
  // silme yok: hepsi arşivde
  for (const d of ['_arsiv/app-20261019/uygulama/index.html', '_arsiv/app-20261019/runkeyboard', '_arsiv/app-20261019/pb', '_arsiv/m-app-20261019/index.html']) assert.ok(existsSync(path.join(KOK, d)), d);
  assert.match(oku('.vercelignore'), /^_arsiv\/$/m);
  // kırmızı: ikinci yüzey dosyası ya da eski bağ geri gelirse
  const sahte = { 'robots/a.html': '<a href="/app/runkeyboard">x</a>', 'b.html': '<a href="/m/app/">y</a>', 'c.html': '{"url": "https://recla.app/pb"}',
    'd.html': '<a href="/app/sistem/focus">ok</a><a href="/pbx">ok</a><script>if (y === "/pb") t = 1;</script>' };
  assert.deepEqual(ikinciYuzey(['app/uygulama/index.html', 'app/sistem/baska/index.html', 'app/sistem/iceriksiz/index.html', 'app/sistem/icerik/index.html', 'm/app/index.html', ...Object.keys(sahte)], (f) => sahte[f]),
    ['ikinci /app dosyası: app/uygulama/index.html', 'ikinci /app dosyası: app/sistem/baska/index.html', 'ikinci /app dosyası: app/sistem/iceriksiz/index.html', 'ikinci /app dosyası: m/app/index.html', 'robots/a.html: eski /app bağı 1', 'b.html: eski /app bağı 1', 'c.html: eski /app bağı 1']);
});

test('EQ5-1 · istisna yalnız app/recla/index.html: yanındaki dosya ve alt yol hâlâ ikinci yüzey', () => {
  assert.deepEqual(APP_ISTISNA, ['app/recla/index.html']);
  assert.deepEqual(ikinciYuzey(['app/recla/index.html'], () => null), []);
  assert.deepEqual(ikinciYuzey(['app/recla/baska.html', 'app/recla/x/index.html', 'app/reclam/index.html', 'app/panel/index.html'], () => null),
    ['ikinci /app dosyası: app/recla/baska.html', 'ikinci /app dosyası: app/recla/x/index.html', 'ikinci /app dosyası: app/reclam/index.html', 'ikinci /app dosyası: app/panel/index.html']);
});

// ── EQ5-2 ── (denetçi #220 ✗1, 20 Eki: old/ ve _dil önizlemede 200 döner → kapsam = .vercelignore'un düşürmediği HER izlenen dosya)
// Kalan içerik (menü/bağ değil) yalnız açık dosya listesiyle, her biri gerekçeli; liste boşaldıkça kırmızı "liste bayat" uyarır.
//   · /robots/kadro rol metni "The Reader · The Run Keyboard" + sözlükleri ve /robots/araclar-listesi görev adları: robots üreticilerinin
//     çıktısı, metin kararı bekliyor (kanonik ad, hafıza the-reader-true-mind 15 Eki; copy SM sürecinden) — şefe raporlandı
//   · old/robots.html · old/robots/kadro: /robots kopyası, §EI3 · §EM3 ile PR #206 (EK 14) arşive + 308 taşıyor (çift taşıma çakışırdı)
//   · robots/hareket/gun/*.json: geçmiş hareket günlüğü (log everything; kayıt değiştirilmez)
export const RK_IZINLI = {
  'robots/kadro/index.html': 'rol metni · karar bekliyor',
  '_dil/56438a1737.js': '/robots/sss sözlüğü (kadro metni)', '_dil/884af56516.js': '/robots sözlüğü', '_dil/92e301620c.js': '/robots sözlüğü (#834 iç bağlantı)', '_dil/dfc84db15d.js': '/robots/sss sözlüğü (#834 iç bağlantı)', '_dil/826a7023c7.js': '/robots/sss sözlüğü (#834 /beyin bağı)', '_dil/6d5c8c7fde.js': '/robots/kadro sözlüğü',
  '_dil/21d2c3e937.js': '/robots/araclar sözlüğü', '_dil/3f92160aa7.js': '/robots/sistemler sözlüğü', '_dil/9791ffe1eb.js': '/robots/kayitlar sözlüğü',
  'robots/hareket/gun/20260927.json': 'günlük',
  // main #206 (/robots kamu süzgeci, EK 46): araclar-listesi ve 20260928 günlüğü artık süzülmüş kopyadan yayında (ham .vercelignore'da);
  // old/robots* #206 ile _arsiv/old'a taşındı (listeden çıktı); kaynak izi sayfası · KİKS §FD (The Reader'ın kendi kavramı, ona ait anlatılır)
  '_yayin/robots/araclar-listesi/index.htm': '/robots/araclar-listesi süzülmüş kopyası (#206)', '_yayin/robots/hareket/gun/20260928.json.kamu': 'günlüğün süzülmüş kopyası (#206)',
  'kaynak-izi/index.html': '§FD · #206',
  'assets/sahne-cekirdek/adimlar.js': "§FD a · #224 (The Reader'ın kendi kavramı: Reader Core 36 adım)",
  'assets/sahne-cekirdek/kartlar.js': "§FD a · #224 (The Reader'ın kendi kavramı: Reader Core 36 adım)",
};
export function yayinDosyalari() {
  const dusen = new Set(execSync(`git -C "${KOK}" ls-files -ci --exclude-from="${path.join(KOK, '.vercelignore')}"`).toString().split('\n').filter(Boolean));
  return izli().filter((f) => !dusen.has(f));   // denetçi r4 ✗2: dışlama 0 — yayında 200 dönen her yol (kimlikler3.js · .md · .py · .sh dahil)
}
export function runKeyboard(dosyalar, okuF = oku) {
  const kalan = [];
  for (const f of dosyalar) { let t; try { t = okuF(f); } catch { continue; } const n = (t.match(/Run Keyboard/gi) || []).length; if (n) kalan.push(f); }
  return kalan;
}
test('EQ5-2 · yayındaki her dosyada "The Run Keyboard" 0 (old/ · _dil dahil); kalan yalnız gerekçeli açık liste', () => {
  const yayin = yayinDosyalari();
  assert.ok(yayin.some((f) => f.startsWith('old/')) && yayin.some((f) => f.startsWith('_dil/')), 'old/ ve _dil kapsamda olmalı');
  const kalan = runKeyboard(yayin);
  assert.deepEqual(kalan.filter((f) => !RK_IZINLI[f]), [], 'listede olmayan yayın dosyası');
  assert.deepEqual(Object.keys(RK_IZINLI).filter((f) => !kalan.includes(f)), [], 'liste bayat: temizlenen dosyayı listeden çıkar');
  assert.ok(!/runkeyboard|Run Keyboard/.test(oku('tools/kur/kur_pb_v2_site.py').match(/MENU_EK\s*=[\s\S]*?\n\n/)?.[0] || ''), 'menü kaynağı');
  // kırmızı: old/ sayfasına menü bağı geri gelirse ya da yeni bir _dil sözlüğü taşırsa
  const sahte = { 'old/x.html': '<a href="/robots/hareket"><span>The Run Keyboard</span></a>', '_dil/aaaaaaaaaa.js': '{"k2":"THE RUN KEYBOARD"}', 'a.html': '<p>temiz</p>' };
  assert.deepEqual(runKeyboard(Object.keys(sahte), (f) => sahte[f]), ['old/x.html', '_dil/aaaaaaaaaa.js']);
});

// ── EB · girişsiz örnek kip (sanal ortam: gerçek app-oturum.js) ──
function oturumOrtam({ depo = {}, hash = '', yol = '/app' } = {}) {
  const oz = {}, git = [];
  const m = new Map(Object.entries(depo));
  const st = (mm) => ({ getItem: (k) => (mm.has(k) ? mm.get(k) : null), setItem: (k, v) => mm.set(k, String(v)), removeItem: (k) => mm.delete(k) });
  const window = {};
  const ctx = vm.createContext({ window, localStorage: st(m), sessionStorage: st(new Map()), console: { warn() {}, log() {} }, Date,
    document: { documentElement: { setAttribute: (k, v) => { oz[k] = v; }, getAttribute: (k) => oz[k] ?? null } },
    location: { pathname: yol, search: '', hash, origin: 'https://recla.app', replace: (u) => git.push(['replace', u]), assign: (u) => git.push(['assign', u]) } });
  vm.runInContext(oku(OTURUM), ctx);
  return { O: window.RC_OTURUM, oz, git };
}
const ANAHTAR = 'sb-ksbxeauuxzcwsccfjgpc-auth-token';

test('EB · girişsiz /app: kapı örnek kip yazar, yönlendirmez; geçerli girişte kişi döner; süresi dolmuş + yenileme jetonunda "tazele"', () => {
  const a = oturumOrtam();
  assert.equal(a.O.kapi({ ornek: true }), null);
  assert.equal(a.oz['data-oturum'], 'ornek'); assert.deepEqual(a.git, []);
  const b = oturumOrtam({ depo: { [ANAHTAR]: JSON.stringify({ access_token: 't', expires_at: 4102444800, user: { id: 'u-1', email: '', user_metadata: { full_name: 'Deneme' } } }) } });
  const k = b.O.kapi({ ornek: true });
  assert.equal(k.uid, 'u-1'); assert.equal(b.oz['data-oturum'], undefined); assert.deepEqual(b.git, []);
  const c = oturumOrtam({ depo: { [ANAHTAR]: JSON.stringify({ access_token: 't', refresh_token: 'r', expires_at: 1, user: { id: 'u-1' } }) } });
  assert.equal(c.O.kapi({ ornek: true }), null); assert.equal(c.oz['data-oturum'], 'tazele'); assert.deepEqual(c.git, []);
  // kırmızı: ornek seçeneği olmayan kapı (Focus sayfaları) girişsizi girişe yollar
  const d = oturumOrtam({ yol: '/app/sistem/focus' });
  assert.equal(d.O.kapi(), null); assert.deepEqual(d.git, [['replace', '/app#giris']]);
  // kabuğun başındaki kapı örnek kipte çağrılır
  assert.match(oku(KABUK), /<script src="\/assets\/app-oturum\.js"><\/script><script>RC_OTURUM\.kapi\(\{ornek: true\}\);<\/script>/);
});

// ── kabuk davranışı: sahte belge ile gerçek app-kabuk-claude.js ──
function el(etiket) {
  const e = { tagName: etiket, children: [], attrs: {}, className: '', textContent: '', hidden: false, value: '', scrollTop: 0, scrollHeight: 0,
    classList: { remove() {}, add() {} }, appendChild(c) { this.children.push(c); return c; }, setAttribute(k, v) { this.attrs[k] = String(v); },
    getAttribute(k) { return this.attrs[k] ?? null; }, removeAttribute(k) { delete this.attrs[k]; }, dispatchEvent() {}, replaceWith() {},
    querySelector: () => null, querySelectorAll: () => [], closest: () => null, matches: () => false };
  return e;
}
function kabukOrtam({ girisli }) {
  const dinle = {}, cagri = [], oz = girisli ? {} : { 'data-oturum': 'ornek' };
  const mesajlar = el('div'), baslik = el('h1');
  const d = {
    readyState: 'complete', documentElement: { getAttribute: (k) => oz[k] ?? null, setAttribute: (k, v) => { oz[k] = v; }, removeAttribute: (k) => { delete oz[k]; } },
    addEventListener: (t, f) => { (dinle[t] = dinle[t] || []).push(f); },
    createElement: el,
    querySelector: (s) => (s === '[data-ekran="sohbet"] [data-mesajlar]' ? mesajlar : s === '[data-sohbet-baslik]' ? baslik : null),
    querySelectorAll: () => [],
  };
  const O = { oku: () => (girisli ? { uid: 'u-1', token: 't' } : null), girisAc: () => cagri.push(['girisAc']), donus: () => null, tazele: () => Promise.resolve(null), izinDonusu: () => false };
  const K = { yukle: () => Promise.resolve({ owner: null }), sohbet: (metin, id, olay) => { cagri.push(['sohbet', metin, id]); olay({ tur: 'metin', parca: 'Tamam' }); return Promise.resolve(); }, mesajlar: () => Promise.resolve([]) };
  const window = { RC_OTURUM: O, RC_KABUK: K };
  vm.runInContext(oku(CLAUDE), vm.createContext({ window, document: d, location: { hash: '', replace() {} }, history: { replaceState() {} }, Event: function () {}, console: { warn() {} } }));
  const gonder = (metin) => {
    const yazi = el('textarea'); yazi.value = metin;
    const form = el('form'); form.matches = (s) => s === '[data-kutu]'; form.querySelector = (s) => (s === '[data-yazi]' ? yazi : null);
    let durdu = 0; const olay = { target: form, preventDefault() { durdu++; }, stopImmediatePropagation() {} };
    for (const f of dinle.submit || []) f(olay);
    return durdu;
  };
  const tikla = (hedef) => { const olay = { target: { closest: (s) => (s === hedef ? { getAttribute: () => null } : null) }, preventDefault() {}, stopImmediatePropagation() {} }; for (const f of dinle.click || []) f(olay); };
  return { gonder, tikla, cagri, mesajlar, oz };
}

test('EB · girişsiz: yazma kutusu ve "Google ile devam et" girişi açar; sohbet ucu çağrılmaz', () => {
  const k = kabukOrtam({ girisli: false });
  assert.equal(k.gonder('Kuaförüm, müşteri bul'), 1);
  k.tikla('.a-kapi-dugme[href="/app"]');
  assert.deepEqual(k.cagri, [['girisAc'], ['girisAc']]);
});

test('EH · girişli: yazma kutusu sohbet ucuna gider (yeni sohbet), cevap sohbet ekranına akar; girişe yönlendirme yok', async () => {
  const k = kabukOrtam({ girisli: true });
  await new Promise((r) => setImmediate(r));
  assert.equal(k.oz['data-kayit'], 'yok');
  k.gonder('Kuaförüm, müşteri bul');
  assert.deepEqual(k.cagri, [['sohbet', 'Kuaförüm, müşteri bul', null]]);
  const metin = k.mesajlar.children.map((c) => c.textContent || c.children.map((x) => x.textContent).join('')).join(' | ');
  assert.equal(metin, 'Kuaförüm, müşteri bul | Tamam');
});

// ── EH · sohbet ucu (sahte proxy; gerçek app-oturum.js + app-kabuk-veri.js) ──
const GUNLUK_TAVAN_MESAJI = JSON.parse(oku(PROXY).match(/const GUNLUK_TAVAN_MESAJI =\s*("[^"]+")/)[1]);
const J = (x) => JSON.parse(JSON.stringify(x));
function veriOrtam(cevap) {
  const istek = [], ls = new Map([[ANAHTAR, JSON.stringify({ access_token: 'sahte-jeton', expires_at: 4102444800, user: { id: 'u-0', email: '', user_metadata: {} } })]]);
  const st = (m) => ({ getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) });
  const window = {};
  const ctx = vm.createContext({ window, localStorage: st(ls), sessionStorage: st(new Map()), console: { warn() {}, log() {} }, Date,
    document: { documentElement: { setAttribute() {} } }, location: { pathname: '/app', search: '', hash: '', replace() {}, assign() {} },
    TextDecoder, AbortController, setTimeout, Promise, JSON,
    fetch: (url, o) => { istek.push({ url, o }); return Promise.resolve(cevap(url, o)); } });
  vm.runInContext(oku(OTURUM), ctx); vm.runInContext(oku(VERI), ctx);
  return { R: window.RC_KABUK, istek };
}
function sse(parcalar, { ok = true, status = 200, oturum = null, govdeMetin = '' } = {}) {
  const enc = new TextEncoder(); let i = 0;
  return { ok, status, headers: { get: (k) => (k === 'x-recla-session-id' ? oturum : null) }, text: () => Promise.resolve(govdeMetin),
    body: { getReader: () => ({ read: () => Promise.resolve(i < parcalar.length ? { done: false, value: enc.encode(parcalar[i++]) } : { done: true }) }) } };
}
const blok = (tur, veri) => `event: ${tur}\ndata: ${JSON.stringify(veri)}\n\n`;

test('EH · sahte proxy: tek istek /chat, gövde yalnız metin (+ oturum), akış parçalı pakette de olaylara çevrilir; istemci gönderim ucu 0', async () => {
  const akis = blok('session_ready', { session_id: 's-1' }) + blok('text', { delta: 'Merhaba' }) + blok('text', { delta: ' dünya' })
    + blok('tool_use_start', { id: 'a', name: 'recla_send_email' }) + blok('tool_result', { id: 'a' }) + blok('done', {});
  const { R, istek } = veriOrtam(() => sse([akis.slice(0, 41), akis.slice(41, 130), akis.slice(130)], { oturum: 's-1' }));
  const olay = []; await R.sohbet('Bugün ne var?', null, (x) => olay.push(x));
  assert.equal(istek.length, 1);
  assert.match(istek[0].url, /\/functions\/v1\/claude-proxy\/chat$/);
  assert.equal(istek[0].o.headers.Authorization, 'Bearer sahte-jeton');
  assert.deepEqual(JSON.parse(istek[0].o.body), { content: 'Bugün ne var?' });
  assert.equal(olay.filter((x) => x.tur === 'metin').map((x) => x.parca).join(''), 'Merhaba dünya');
  assert.ok(olay.some((x) => x.tur === 'oturum' && x.id === 's-1'));
  await R.sohbet('devam', 's-1', () => {});
  assert.deepEqual(JSON.parse(istek[1].o.body), { content: 'devam', session_id: 's-1' });
  // aşama 2 (§EH2): onay ucu yalnız veri katmanının partiOnayla'sında, dokunuşla (test/app-kabuk-onay); başka gönderim ucu hiçbir dosyada yok
  const uc = /claude-proxy\/(owner\/manual-send|owner\/followup-now|reply|draft|onboard\/approve)/;
  for (const f of [KABUK, ...BETIK, 'assets/app-kabuk-onay.js']) assert.ok(!uc.test(oku(f)), f + ': istemci gönderim ucu');
  for (const f of [KABUK, CLAUDE, OTURUM, 'assets/magician-app.js', 'assets/app-kabuk-onay.js']) assert.ok(!/approve-batch/.test(oku(f)), f + ': onay ucu veri katmanı dışında');
  assert.equal((oku(VERI).match(/claude-proxy\/approve-batch/g) || []).length, 1, 'onay ucu veri katmanında tek yerde');
});

test('EH · sınır cevabı (429) kullanıcıya sunucunun message_user metniyle gelir, kod adı ekrana gitmez; message_user yoksa hata ████ yolundan', async () => {
  const govde = { error: 'daily_cap_hit', cap_kind: 'daily', message_user: GUNLUK_TAVAN_MESAJI };
  const a = veriOrtam(() => sse([], { ok: false, status: 429, govdeMetin: JSON.stringify(govde) }));
  const o = []; await a.R.sohbet('x', null, (x) => o.push(x));
  assert.deepEqual(J(o), [{ tur: 'sinir', mesaj: GUNLUK_TAVAN_MESAJI }]);
  const b = veriOrtam(() => sse([], { ok: false, status: 500, govdeMetin: JSON.stringify({ error: 'internal' }) }));
  const o2 = []; await b.R.sohbet('x', null, (x) => o2.push(x));
  assert.deepEqual(J(o2), [{ tur: 'hata', mesaj: 'HTTP 500 · internal' }]);
  assert.match(oku(CLAUDE), /x\.tur === 'hata'\) hata\(m, '████ ' \+ x\.mesaj\)/);
});

// ── §ES (KİKS #90 hükmü) + boş durum metinleri (COPY-BOSLUK/kabuk-claude/adaylar.tsv B1 · B3 · B5 · B6-B · B7-B) ──
export const BOS = {
  B1: "Henüz aktif iş yok. Recla'ya işini yaz; başlayan her iş burada görünür.",
  B2: 'Henüz proje yok. Aynı amaca giden işler burada tek başlık altında toplanır.',
  B4: 'Senin işin için kurulan sistemler burada durur. Kurulum bitince ilki görünür.',
  B3: 'Henüz rapor yok. İlk mesajlar gidince kaçına cevap geldiği burada sayıyla görünür.',
  B5: 'Şu an onay bekleyen mesaj yok. Bekleyen olunca burada listelenir.',
  B6: 'Müşterilerin burada tek listede durur. Şu an boş.',
  B7: 'Bağlı kanal yok. Her bağlantı ayrı istenir; ne için gerektiği yanında yazar.',
  B9: 'İşletme kaydı',
  B10: 'İşletmenin adı ve hesapları burada durur. Şu an eksik satırlar var.',
};
export function esIz(h, js) {
  const s = [];
  const g = (t) => t.replace(/<!--[\s\S]*?-->/g, ' ').replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/(?<![:'"\w\\])\/\/[^\n]*/g, ' ');
  const cek = (h.match(/<aside class="a-cekmece"[\s\S]*?<\/aside>/) || [''])[0];
  if (/<span class="a-satir-ad">İş ortağı<\/span>/.test(cek)) s.push('ES1 çekmecede «İş ortağı»');
  if (/Prospect/.test(g(h) + g(js))) s.push('ES2 «Prospect» görünür');
  if (/[Üü]cretsiz|ÜCRETSİZ/.test(g(h) + g(js))) s.push('ES3 girişsizde «ücretsiz»');
  if (/data-git", "teshis"\);\s*b\.innerHTML = '<span class="a-son-simge">/.test(js) || /a-son-alt">On beş dakikalık/.test(js)) s.push('ES3 Aktif İşler teşhis satırı');
  if (!/<span data-secili-robot>Müşteri bulma probotu<\/span>/.test(h)) s.push('ES2 alt çubuk «Müşteri bulma probotu» yok');
  const yuva = [['B1', /<p class="a-son-bos" data-aktif-bos>([^<]*)</], ['B1', /<p class="a-kapi-not a-cekmece-bos">([^<]*)</], ['B1', /<p class="a-kapi-not a-panel-bos">([^<]*)</]];
  for (const [b, rx] of yuva) if ((h.match(rx) || [])[1] !== BOS[b]) s.push(`${b} yuvası: ${(h.match(rx) || [])[1]}`);
  for (const [ekran, b] of [['raporlar', 'B3'], ['onay', 'B5'], ['musteriler', 'B6'], ['baglantilar', 'B7']]) {
    const i = h.indexOf(`data-ekran="${ekran}"`), blok = h.slice(i, h.indexOf('</section>', i));
    const kac = (x) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');   // yuva öznitelik taşıyabilir (ör. data-onay-bos: örnek kartla birlikte gizlenir, EK 42); metin birebir
    if (!new RegExp(`<p class="a-kapi-not"(?: data-[\\w-]+)*>${kac(BOS[b])}</p>`).test(blok)) s.push(`${b} yuvası (${ekran}) yok`);
  }
  if (!h.includes(`<p class="a-son-bos" data-sistem-bos>${BOS.B4}</p>`)) s.push('B4 yuvası (sistemler) yok');
  // ES1 · B9 · B10: işletmenin kendi kaydı Ayarlar içinde ayrı pencere; «İş ortağı» hiçbir çekmece/ekran/pencere adında yok (B9-X RET)
  const ayar = (h.match(/data-sayfa="uc"[\s\S]*?<\/div><\/div><\/div>/) || [''])[0];
  if (!ayar.includes(`data-kutu-ac="isletme-kaydi">${BOS.B9}</button>`)) s.push('B9 Ayarlar satırı yok');
  if (!new RegExp(`data-kutu-pencere="isletme-kaydi"[^>]*aria-label="${BOS.B9}"[\\s\\S]*?<h2 class="a-orta-bas">${BOS.B9}</h2><p class="a-kapi-not"(?: data-[a-z-]+)?>${BOS.B10}</p>`).test(h)) s.push('B10 yuvası yok');
  if (/(?:aria-label|data-[a-z-]*ad)="İş ortağı"|>İş ortağı</.test(h)) s.push('B9-X «İş ortağı» ad');
  return s;
}

test('§ES · çekmecede «Müşteriler» («İş ortağı» 0) · «Müşteri bulma robotu · Engine» («Prospect» 0) · girişsizde «ücretsiz» 0 · boş durum metinleri yuvasında', () => {
  const h = oku(KABUK), js = oku('assets/magician-app.js');
  assert.deepEqual(esIz(h, js), []);
  assert.ok(oku(CLAUDE).includes(`bos(g, '${BOS.B5}')`) && oku(CLAUDE).includes(`bos(g, '${BOS.B6}')`), 'girişli boş Onay · Müşteriler');
  assert.ok(oku(CLAUDE).includes(`var PROJE_BOS = '${BOS.B2}'`), 'girişli boş Projeler (B2)');
  // kırmızı: §ES öncesi hâller tek tek RET
  assert.deepEqual(esIz(h.replace('<span class="a-satir-ad">Müşteriler</span>', '<span class="a-satir-ad">İş ortağı</span>'), js), ['ES1 çekmecede «İş ortağı»', 'B9-X «İş ortağı» ad']);
  assert.ok(esIz(h.replaceAll('Müşteri bulma probotu', 'Prospect probotu'), js).includes('ES2 «Prospect» görünür'));
  assert.ok(esIz(h.replace('>Teşhisi başlat<', '>Ücretsiz teşhisi başlat<'), js).includes('ES3 girişsizde «ücretsiz»'));
  assert.ok(esIz(h.replace(BOS.B3, 'Girişten sonra bu ekran kendi verinle dolar.'), js).some((x) => x.startsWith('B3')));
  assert.ok(esIz(h.replaceAll('İşletme kaydı', 'İş ortağı'), js).includes('B9-X «İş ortağı» ad'));
});

// ── EQ5-3 · ikinci yüzeyi geri getirebilecek üreticiler emekli: koşulunca yazma 0 (md5 eşit), çıkış sıfırdan farklı ──
test('EQ5-3 · emekli üreticiler (kur_tek_app · kur_app · kur_tek_app_alt · kur_app_kabuk · kur_tek_cekmece) yazmaz', async () => {
  const { spawnSync } = await import('node:child_process');
  const { createHash } = await import('node:crypto');
  const md5 = () => createHash('md5').update(oku(KABUK)).digest('hex');
  const once = md5();
  for (const u of ['kur_tek_app.py', 'kur_app.py', 'kur_tek_app_alt.py', 'kur_app_kabuk.py', 'kur_tek_cekmece.py']) {
    const r = spawnSync('python3', [path.join(KOK, 'tools/kur', u), '--zorla'], { cwd: KOK, encoding: 'utf8' });
    assert.notEqual(r.status, 0, u + ' sıfırla çıktı');
    assert.match(r.stderr + r.stdout, /EMEKLİ/, u);
  }
  assert.equal(md5(), once, 'app/index.html değişti');
  for (const d of ['m/app', 'app/uygulama', 'app/moduller', 'app/hesaplar', 'app/mentor']) assert.ok(!existsSync(path.join(KOK, d)), d + ' yeniden oluştu');
});

// EQ5-3 kırmızı (CI 39330610922, Bilinç'siz Linux): kapı külliyat/dosya okumasından SONRA olursa üretici "DURDU" ile çıkar, kapı sınanmamış olur.
// Kapı __main__'de argüman satırının hemen ardından (yalnız --sina önce) ve kur_tek_app_alt'ta ağır içe aktarmalardan önce olmalı.
export function kapiSirasi(kaynak, ad) {
  const m = kaynak.indexOf("if __name__ == '__main__':"), e = kaynak.indexOf('EMEKLİ', m);
  if (m < 0 || e < 0) return [`${ad}: __main__ kapısı yok`];
  const ara = kaynak.slice(m, e);
  return /read_text|json\.loads|open\(|kur\(|import /.test(ara) ? [`${ad}: kapıdan önce okuma/içe aktarma`] : [];
}
test('EQ5-3 kırmızı · emekli kapısı okumadan önce (Bilinç\'siz kopyada da EMEKLİ)', () => {
  for (const u of ['kur_tek_app.py', 'kur_tek_app_alt.py']) assert.deepEqual(kapiSirasi(oku('tools/kur/' + u), u), []);
  const eski = oku('tools/kur/kur_tek_app.py').replace(/    sys\.exit\('EMEKLİ[^\n]*\n/, '').replace("    kampus = json.loads(", "    kampus = json.loads(");
  const bozuk = eski.replace("if __name__ == '__main__':\n    a = sys.argv[1:]\n", "if __name__ == '__main__':\n    a = sys.argv[1:]\n    kampus = json.loads((K / 'x').read_text())\n    sys.exit('EMEKLİ')\n");
  assert.notEqual(bozuk, eski);
  assert.deepEqual(kapiSirasi(bozuk, 'x'), ['x: kapıdan önce okuma/içe aktarma']);
});

// ── EO5-2 ham kaynak (denetçi #220 ✗2): /app altında yayına giden her HTML'in HAM metninde (yorumlar dahil; curl ile görünür) kaynak kimliği ·
// altyazı satırı · dosya:satır · iç karar kodu 0. Focus çipleri §EM1 biçiminde: "Kaynak İzi · dayanağı var".
export function hamIz(t, ad) {
  const s = [];
  for (const [k, rx] of [['kaynak kimliği çipi', /Kaynak İzi · (?!dayanağı var|doğrulandı)[^<]{2,}/g], ['altyazı satırı', /(?:ASR|vtt):\d+/g],
    ['iç karar kodu', /(?:DKS|KİKS) §[A-Z]|§[A-Z]{1,2}\d/g], ['iç dal adı', /app\/kabuk-gercek|<!-- *app\//g]]) {
    const n = (t.match(rx) || []).length; if (n) s.push(`${ad}: ${k} ${n}`);
  }
  return s;
}
test('EO5-2 ham · /app altı HTML (Focus dahil) ham kaynağında kimlik · altyazı · iç kod 0; kırmızı: eski Focus çipi → RET', () => {
  for (const f of izli().filter((x) => /^app\/.*\.html$/.test(x))) assert.deepEqual(hamIz(oku(f), f), [], f);
  assert.deepEqual(hamIz('<span class="f-iz">Kaynak İzi · TD5WeDXC ASR:38</span><!-- app/kabuk-gercek · DKS §AF4 -->', 'x'),
    ['x: kaynak kimliği çipi 1', 'x: altyazı satırı 1', 'x: iç karar kodu 1', 'x: iç dal adı 1']);
  assert.deepEqual(hamIz('<span class="f-iz">Kaynak İzi · dayanağı var</span>', 'x'), []);
});

// ── B · servis çalışanı: önbellek adı v404+ (eski uygulama/kabuk betikleri cache-first kalmasın); kabuk açılışta kayıtlı çalışanı günceller ──
test('B · sw.js önbellek v404+, kabuk açılışta servis çalışanını günceller; kırmızı: v403 → RET', () => {
  const v = (t) => Number((/recla-shell-v(\d+)/.exec(t) || [])[1] || 0);
  assert.ok(v(oku('sw.js')) >= 404, 'CACHE v' + v(oku('sw.js')));
  assert.ok(v("const CACHE = 'recla-shell-v403';") < 404);
  assert.match(oku(CLAUDE), /function swTazele\(\) \{[\s\S]*?getRegistrations\(\)\.then\(function \(l\) \{ l\.forEach\(function \(r\) \{ r\.update\(\); \}\);/);
  assert.match(oku(CLAUDE), /function basla\(\) \{\n    swTazele\(\);/);
});

// ── §EM1 · ders/kampüs adı kabukta 0 (şef 20 Eki 08:0x; hafıza gorunur-ad-kurali): çekmecedeki "Robotlar" grubu ve robot seç
// satırları kalktı; hizmet ayrıntısında hat adı basılmaz. Yeni adlar SM yazım sürecinden gelene dek yer tutucu yok.
export const KAMPUS_AD = /Strategic Marketing|AI Automation|Business Mastery|Profit Systems|Crypto Altcoins|Trading Campus|Self Improvement|Health (?:&amp;|&|and) Fitness|Client Acquisition|The Real World|\bMasters\b/g;
test('§EM1 · kabuk HTML/JS ve sunduğu katalogda ders/kampüs adı 0; kırmızı: çekmeceye "Strategic Marketing" geri gelirse RET', () => {
  for (const f of [KABUK, ...BETIK, 'assets/app-kabuk-onay.js', 'assets/app-hizmet.json'].filter((x) => existsSync(path.join(KOK, x))))
    assert.deepEqual(oku(f).match(KAMPUS_AD) || [], [], f);
  assert.ok(!/<div class="a-grup-bas">Robotlar<\/div>/.test(oku(KABUK)), 'çekmece Robotlar grubu');
  assert.equal(('<span class="a-satir-ad">Strategic Marketing</span>'.match(KAMPUS_AD) || []).length, 1);
  assert.equal(('Business Mastery · AI Automation'.match(KAMPUS_AD) || []).length, 2);
});

// ── §EM · §EL3 kamu süzgeci kabukta (denetçi #220 r4 ✗1): girişsiz /app → Projeler → proje → robot kartı «Kaynak izi» ders adı + ham
// altyazı alıntısı + satır numarası basıyordu (magician-app.js + app-hizmet.json). Kart artık yalnız "Kaynak İzi · dayanağı var · N dayanak";
// veri dosyası tools/kur/app_hizmet_suz.py'den geçer (alıntı · ders adı · satır · kimlik · İngilizce katman 0). Süzgeç kampüs adıyla sınırlı
// değil: kaynak başlıkları ve 6 kelimelik alıntı dizileri main'deki özet listesinden (tools/kur/kamu-suzgec-ozet.json, §EN5), dosya:satır deseniyle.
// §EN5 listesi (/developers) + kataloğa özgü liste (tools/kur/kur_katalog_ozet.py; denetçi #220 r5: tek liste katalogda kördü)
const KAMU_OZET = (() => { const l = ['tools/kur/kamu-suzgec-ozet.json', 'tools/kur/katalog-suzgec-ozet.json'].map((f) => JSON.parse(oku(f)));
  const u = (k) => [...new Set(l.flatMap((d) => d[k]))].sort((a, b) => (a < b ? -1 : 1)); return { baslik: u('baslik'), alti: u('alti'), baslik_kelime: u('baslik_kelime'), parca: u('parca'), parca_kelime: u('parca_kelime') }; })();
const kelime = (x) => (x.toLocaleLowerCase('en').match(/[\p{L}\p{N}]+(?:'[\p{L}\p{N}]+)*/gu) || []);
import { createHash } from 'node:crypto';
const ozet16 = (s) => createHash('sha256').update(s).digest('hex').slice(0, 16);
const GENEL_TERIM = new Set(['seo aeo geo']);   // kendi Türkçe cümlemizde genel kısaltma (app_hizmet_suz.GENEL ile aynı)
export async function kamuIz(t, ad, kamu = KAMU_OZET) {
  const s = [], w = kelime(t), B = new Set(kamu.baslik), A = new Set(kamu.alti);
  let b = 0, a = 0;
  for (let i = 0; i + 6 <= w.length; i++) if (A.has(await ozet16(w.slice(i, i + 6).join(' ')))) a++;
  for (const n of kamu.baslik_kelime) for (let i = 0; i + n <= w.length; i++) { const p = w.slice(i, i + n).join(' '); if (!GENEL_TERIM.has(p) && B.has(await ozet16(p))) b++; }
  // EK 39: başlığın 3+ kelimelik parçası (İngilizce katmanda başlık tam değil parça olarak geçiyordu)
  const P = new Set(kamu.parca || []); let pc = 0;
  for (const n of kamu.parca_kelime || []) for (let i = 0; i + n <= w.length; i++) { const p = w.slice(i, i + n).join(' '); if (!GENEL_TERIM.has(p) && P.has(await ozet16(p))) pc++; }
  if (pc) s.push(`${ad}: kaynak başlığı parçası ${pc}`);
  const ds = (t.match(/[\w.-]+\.(?:vtt|srt|txt)[: ]\d+|\b(?:ASR|vtt):\s?\d+/g) || []).length;
  if (b) s.push(`${ad}: kaynak başlığı ${b}`); if (a) s.push(`${ad}: 6 kelimelik kaynak alıntısı ${a}`); if (ds) s.push(`${ad}: dosya:satır ${ds}`);
  return s;
}
test('§EM · §EL3 · robot kartı «Kaynak İzi» yalnız etiket + dayanak sayısı; kabuk dosyaları ve katalogda kaynak başlığı · alıntı · dosya:satır 0', async () => {
  const js = oku('assets/magician-app.js');
  assert.match(js, /kz\.appendChild\(el\("span", "a-h-et", "Kaynak İzi"\)\);\n    kz\.appendChild\(el\("p", null, en\(\) \? \(r\.kaynak_sayisi \? "has a basis · "[^\n]*: \(r\.kaynak_sayisi \? "dayanağı var · " \+ r\.kaynak_sayisi \+ " dayanak" : "dayanağı var"\)\)\);/);
  assert.match(js, /"Kaynak İzi":"Source Trail"/, 'EN kipte etiket İngilizce (tek dil: "Source Trail · has a basis")');
  assert.doesNotMatch(js, /\.alinti\b|alinti_en|kaynak_kimligi|gorunur_ozet|x\.satir|r\.kaynak\b/, 'kart alıntı/ders adı/satır basmaz');
  const { spawnSync } = await import('node:child_process');
  const r = spawnSync('python3', [path.join(KOK, 'tools/kur/app_hizmet_suz.py'), '--sina'], { cwd: KOK, encoding: 'utf8' });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  for (const f of [KABUK, ...BETIK, 'assets/app-hizmet.json', 'assets/magician-app.css'].filter((x) => existsSync(path.join(KOK, x))))
    assert.deepEqual(await kamuIz(oku(f), f), [], f);
  // kırmızı: denetçinin gördüğü eski kart verisi (git geçmişinden) ve sentetik alıntı/başlık
  const eski = (() => { try { return execSync(`git -C "${KOK}" show f75267d2:assets/app-hizmet.json`, { maxBuffer: 1 << 26 }).toString(); } catch { return null; } })();
  if (eski) assert.ok((await kamuIz(eski.slice(0, 120000), 'eski')).length >= 2, 'eski katalog yakalanmadı');   // ilk 120 KB yeter (hız)
  const sb = 'Sentetik Ders Basligi Ornegi', sa = 'bu sentetik cumle yalnizca kapinin kendini sinamasi icindir';
  const sentetik = { baslik: [...KAMU_OZET.baslik, await ozet16(kelime(sb).join(' '))], alti: [...KAMU_OZET.alti, await ozet16(kelime(sa).slice(0, 6).join(' '))], baslik_kelime: [...new Set([...KAMU_OZET.baslik_kelime, 4])] };
  assert.deepEqual(await kamuIz(`<p>${sb} · ${sa}</p><span>vnigEOnG en.vtt:4709</span>`, 'x', sentetik), ['x: kaynak başlığı 1', 'x: 6 kelimelik kaynak alıntısı 1', 'x: dosya:satır 1']);
  assert.deepEqual(await kamuIz('<p>SEO/AEO/GEO temellerini tara</p>', 'x'), []);
});

// ── EK 38 (denetçi #220 r5): katalog kapısı kör değil — git geçmişindeki ham katalogdaki (f75267d2) GERÇEK ders adları ve alıntılar
// birleşik listeyle yakalanır (ham metin depoya yazılmaz; yalnız test anında geçmişten okunur). Mutant: bugünkü kataloğa gerçek ders adı
// ya da gerçek alıntı eklenirse kapı (kamuIz + app_hizmet_suz --sina mantığı) kırmızı.
test('EK 38 · gerçek ders adlarının ve 6+ kelimelik gerçek alıntıların hepsi yakalanır; kataloğa geri gelirse RET', async (t) => {
  let ham; try { ham = JSON.parse(execSync(`git -C "${KOK}" show f75267d2:assets/app-hizmet.json`, { maxBuffer: 1 << 26 }).toString()); } catch { gecmisYok(t); return; }
  const adlar = new Set(), alintilar = new Set();
  for (const r of Object.values(ham.robot_kartlari)) for (const k of r.kaynak || []) { if (k.ad) adlar.add(k.ad); if (k.alinti) alintilar.add(k.alinti); }
  const ad2 = [...adlar].filter((a) => kelime(a).length >= 2 && !GENEL_TERIM.has(kelime(a).join(' ')));
  const al6 = [...alintilar].filter((a) => kelime(a).length >= 6);
  assert.ok(ad2.length >= 100 && al6.length >= 1600, `ölçek: ad ${ad2.length} · alıntı ${al6.length}`);
  const B = new Set(KAMU_OZET.baslik), A = new Set(KAMU_OZET.alti);
  const kacanAd = ad2.filter((a) => !B.has(ozet16(kelime(a).join(' '))));
  const kacanAl = al6.filter((a) => { const w = kelime(a); return !A.has(ozet16(w.slice(0, 6).join(' '))); });
  assert.equal(kacanAd.length, 0, `yakalanmayan ders adı ${kacanAd.length}/${ad2.length}`);
  assert.equal(kacanAl.length, 0, `yakalanmayan alıntı ${kacanAl.length}/${al6.length}`);
  // mutant: bugünkü kataloğa gerçek ders adı / gerçek alıntılar serbest metin olarak eklenir → RET (kamuIz)
  const bugun = oku('assets/app-hizmet.json');
  const sec = (l, n) => [...l].sort().filter((_, i) => i % Math.floor(l.length / n) === 0).slice(0, n);
  for (const x of [...sec(ad2, 5), ...sec(al6, 3)]) {
    const ek = JSON.stringify('Adım: ' + x), m = bugun.replace('"alt_adimlar":[', `"alt_adimlar":[${ek},`);
    assert.notEqual(m, bugun);   // kapı bütün metni tarar; eklenen parça yakalanıyorsa katalog yakalanır (hız için yalnız parça taranır)
    assert.ok((await kamuIz(ek, 'mutant')).some((s) => /kaynak başlığı|kaynak alıntısı/.test(s)), 'gerçek kaynak metni yakalanmadı (uzunluk ' + kelime(x).length + ')');
  }
});

// ── EK 39 · KİKS §FE (denetçi #220 r6 notu): EN kip The Reader'ın sözüyle var (§CB2); süzgeç kaynak metnini çıkarır, bir dili toptan
// çıkarmaz. *_en alanları alan alan aynı kapıdan geçer: geçen değer aynen kalır ve EN kipte gösterilir; takılan değer düşer, o alan EN
// kipte Türkçesini gösterir ve sayısı tools/kur/app-hizmet-en-rapor.json'da (PR gövdesi ve SONUC'la aynı sayı) yazar; hedef 0.
// EK 40 (denetçi #220 r6 B notu): geçmişe dayalı kırmızılar sığ klonda atlanıyordu. Ham katalog depoya girmez (§EW1), tek kanıt git
// geçmişindeki eski dosyadır; bu yüzden CI tam geçmişle çeker (test.yml fetch-depth: 0) ve CI'da geçmiş yoksa test atlanmaz, KIRMIZI olur.
// Yerel sığ klonda atlama gerekçesiyle yazılır.
function gecmisYok(t) {
  if (process.env.CI) throw new Error('CI sığ klon: f75267d2 yok; .github/workflows/test.yml fetch-depth: 0 olmalı (EK 38/39 kırmızıları atlanamaz)');
  t.skip('git geçmişi yok (sığ klon): ham katalog depoda değil, kanıt yalnız geçmişte; CI tam geçmişle koşar');
}
test('EK 40 · CI tam geçmişle çeker (geçmişe dayalı kırmızılar CI\'da atlanamaz)', () => {
  const w = oku('.github/workflows/test.yml');
  assert.match(w, /actions\/checkout@[^\n]*\n\s+with:\n\s+fetch-depth: 0/, 'test.yml checkout fetch-depth: 0 değil');
  assert.doesNotMatch('      - uses: actions/checkout@v4\n', /fetch-depth: 0/);   // kırmızı: derinliksiz checkout yakalanır
});
const KART_ALAN = ['ai_oneri', 'alir', 'alt_adimlar', 'araclar', 'baslik', 'bitti_olcutu', 'geri_donus', 'insan_ani', 'is', 'log', 'para', 'recla',
  'sablon', 'siklik', 'sure', 'tetik', 'tur_etiketi', 'verir', 'yapilmaz', 'yer_satiri'];
export function enTrSay(y) {
  const bos = (x) => x == null || x === '' || (Array.isArray(x) && !x.length) || (typeof x === 'object' && !Array.isArray(x) && !Object.keys(x).length);
  let n = 0; const yuva = (tr, en) => { if (!bos(tr) && bos(en)) n++; };
  for (const g of y.gruplar || []) yuva(g.ad, g.ad_en);
  for (const h of y.hizmetler || []) { yuva(h.ad, h.ad_en); for (const e of h.evreler || []) yuva(e.evre_ad, e.evre_ad_en); }
  for (const p of y.projeler || []) for (const ht of p.hatlar || []) for (const e of ht.evreler || []) yuva(e.evre_ad, e.evre_ad_en);
  for (const [k, v] of Object.entries(y.ana_sira || {})) yuva(v, (y.ana_sira_en || {})[k]);
  for (const r of Object.values(y.robot_kartlari || {})) {
    yuva(r.yeni_ad || r.ad, r.ad_en); yuva(r.para_alt_satir, r.para_alt_satir_en); yuva(r.evre_ad, r.evre_ad_en);
    for (const k of KART_ALAN) yuva(r[k], (r.kart_en || {})[k]);
    for (const v of Object.values((r.uretim || {}).yetenek || {})) if (v && typeof v === 'object') yuva(v.tr, v.en);
  }
  return n;
}
// gösterim: kapıdan geçen her İngilizce alan EN kipte okunur (okunmazsa EN kipte gereksiz Türkçe)
export function enGosterimIz(js) {
  const s = [];
  const K = [['hizmet adı', /function hAd\(h\) \{ return \(en\(\) && h\.ad_en\) \|\| h\.ad; \}/], ['hizmet konumu', /en\(\) \? \(h\.konum_en \|\| null\)/],
    ['evre adı', /function evAd\(e\) \{ return \(en\(\) && e\.evre_ad_en\) \|\| e\.evre_ad; \}/], ['robot adı', /function robotAdi\(r\) \{ return \(en\(\) && r\.ad_en\)/],
    ['ana sıra', /\(\(en\(\) && V\.ana_sira_en\) \|\| V\.ana_sira\)/], ['kart', /var r = \(en\(\) && r0\.kart_en\) \? Object\.assign\(\{\}, r0, r0\.kart_en/],
    ['yetenek', /\(en\(\) && v\.en\) \|\| v\.tr/], ['grup adı', /\(en\(\) && gp\.ad_en\) \|\| gp\.ad/], ['para alt satırı', /\(en\(\) && r\.para_alt_satir_en\) \|\| r\.para_alt_satir/],
    ['kart evre satırı', /\[KAMPUS\[r\.hat\], evAd\(r\), "Adım " \+ r\.adim\]/]];
  for (const [ad, re] of K) if (!re.test(js)) s.push(`EN kipte ${ad} İngilizcesini okumuyor`);
  return s;
}
const pySuz = (x) => {
  const r = execSync(`python3 -c "import sys,json; sys.path.insert(0,'tools/kur'); import app_hizmet_suz as s; print(json.dumps(s.suz(json.load(sys.stdin)), ensure_ascii=False))"`,
    { cwd: KOK, input: JSON.stringify(x), maxBuffer: 1 << 26 }).toString();
  return JSON.parse(r);
};
test('EK 39 · §FE · İngilizce alanlar alan alan kapıdan: geçen değer kalır ve gösterilir · EN kipte Türkçe sayısı = rapor', async () => {
  const y = JSON.parse(oku('assets/app-hizmet.json')), rapor = JSON.parse(oku('tools/kur/app-hizmet-en-rapor.json'));
  assert.equal(enTrSay(y), rapor.en_kipte_tr, 'EN kipte Türkçe gösterilen alan sayısı rapordan farklı');
  assert.deepEqual(enGosterimIz(oku('assets/magician-app.js')), []);
  // İngilizce katman geri geldi (toptan kaldırma yok): robotların çoğunun kart_en'i ve adı dolu
  const rk = Object.values(y.robot_kartlari);
  // (EK 43: karşılığı olmayan robot adları §FG ile düştü; eşik adda değil, kartta ve toplam İngilizce dizede)
  assert.ok(rk.filter((r) => r.kart_en && Object.keys(r.kart_en).length).length >= 80 && enDegerler(y).length >= 3000, 'İngilizce katman toptan kalkmış');
  for (const r of rk) assert.ok(!r.alinti_en && !(r.kart_en || {}).alinti_en, 'alıntı alanı (§EL3)');
  // kırmızı (3): kapıdan geçen bir İngilizce değer düşerse EN kipte Türkçe sayısı rapordan büyür → RET
  const m = JSON.parse(JSON.stringify(y)); const r0 = Object.values(m.robot_kartlari).find((r) => r.ad_en); delete r0.ad_en;
  assert.ok(enTrSay(m) > rapor.en_kipte_tr, 'kırmızı 3 yakalanmadı');
  // kırmızı (2): gösterim İngilizceyi okumazsa RET
  const js = oku('assets/magician-app.js');
  for (const [a, b] of [['(en() && h.ad_en) || h.ad', 'h.ad'], ['(en() && r.para_alt_satir_en) || r.para_alt_satir', 'r.para_alt_satir'], ['evAd(r), "Adım "', 'r.evre_ad, "Adım "'],
    ['var r = (en() && r0.kart_en) ?', 'var r = (false && r0.kart_en) ?']]) {
    const mj = js.replace(a, b); assert.notEqual(mj, js, a); assert.ok(enGosterimIz(mj).length >= 1, 'kırmızı 2 yakalanmadı: ' + a);
  }
});
test('EK 39 · kırmızı (1): git geçmişindeki ham *_en alıntıları (6+ kelime) İngilizce alana geri eklenirse süzgeç düşürür, kapı RET', async (t) => {
  let ham; try { ham = JSON.parse(execSync(`git -C "${KOK}" show f75267d2:assets/app-hizmet.json`, { maxBuffer: 1 << 26 }).toString()); } catch { gecmisYok(t); return; }
  // hizmet alinti_en (İngilizce alıntı) + kaynak alıntıları (İngilizce ham altyazı)
  const al = [...new Set([...ham.hizmetler.map((h) => h.alinti_en), ...Object.values(ham.robot_kartlari).flatMap((r) => (r.kaynak || []).map((k) => k.alinti))]
    .filter((x) => x && kelime(x).length >= 6))].sort();
  assert.ok(al.length >= 1600, 'ölçek: ' + al.length);
  const y = JSON.parse(oku('assets/app-hizmet.json')), sec = [...ham.hizmetler.map((h) => h.alinti_en).filter((x) => x && kelime(x).length >= 6), ...al.filter((_, i) => i % 400 === 0)].slice(0, 5);
  const r = Object.values(y.robot_kartlari).find((x) => x.kart_en);
  const m = JSON.parse(JSON.stringify(y)); const rid = Object.keys(m.robot_kartlari).find((k) => m.robot_kartlari[k].kart_en);
  m.hizmetler[0].konum_en = sec[0]; m.robot_kartlari[rid].kart_en.is = sec[1]; m.robot_kartlari[rid].para_alt_satir_en = sec[2];
  // kapı (kamu taraması) eklenen ham alıntıyı görür
  for (const x of sec.slice(0, 3)) assert.ok((await kamuIz(x, 'm')).some((s) => /kaynak alıntısı|kaynak başlığı/.test(s)), 'ham alıntı kapıda yakalanmadı');
  // süzgeç: takılan alan düşer (karartılmaz), aynı kartın öteki İngilizce alanları kalır
  const s = pySuz(m), sr = s.robot_kartlari[rid];
  assert.equal(s.hizmetler[0].konum_en, undefined); assert.equal(sr.kart_en.is, undefined); assert.equal(sr.para_alt_satir_en, undefined);
  assert.ok(!JSON.stringify(s).includes(sec[0]) && !JSON.stringify(s).includes('████' + ' ' + kelime(sec[1]).slice(-1)[0]));
  // başlık bölümü: git geçmişindeki ders adlarının «Ad: alt başlık» · «Ad (ek)» bölümleri (3+ kelime) kapıda yakalanır (kaçan 0)
  const bolum = [...new Set(Object.values(ham.robot_kartlari).flatMap((x) => (x.kaynak || []).map((k) => k.ad)).filter(Boolean)
    .flatMap((a) => a.split(/\s*[:()&,\u2013\u2014]\s*/).filter((b) => kelime(b).length >= 3 && kelime(b).join(' ') !== kelime(a).join(' '))))]
    .filter((b) => kelime(b).join(' ') !== 'before the call');
  assert.ok(bolum.length >= 5, 'ölçek: bölüm ' + bolum.length);
  for (const b of bolum) assert.ok((await kamuIz('See ' + b + ' here.', 'b')).some((x) => /parçası|kaynak başlığı/.test(x)), 'başlık bölümü yakalanmadı (' + kelime(b).length + ' kelime)');
  const kalan = Object.keys(r.kart_en).filter((k) => k !== 'is');
  assert.ok(kalan.every((k) => JSON.stringify(sr.kart_en[k]) === JSON.stringify(r.kart_en[k])), 'temiz İngilizce alanlar korunmadı');
});

// ── EK 43 · KİKS §FG (kuyruk #104): kapıdan geçen ama Türkçenin karşılığı olmayan EN değerler düşer. FG1: A021 akış etiketi · A019 marka ·
// A024-A027 kaynak teknik terimleri. FG2: soğuk okur 1396 EN↔TR çiftinde 144 «karşılık değil» saydı (tools/kur/en-karsilik-karar.json,
// yalnız yol); §ER3 iç ad listesi EN katmanda (tools/kur/en-ic-ad-ozet.json, özet). Değerler teste yazılmaz: r7 dosyasından (git) okunur.
const EN_KARAR = JSON.parse(oku('tools/kur/en-karsilik-karar.json')).yol, EN_IC = JSON.parse(oku('tools/kur/en-ic-ad-ozet.json'));
const FG1 = ['A019', 'A021', 'A024', 'A025', 'A026', 'A027'];
const MARKA_EN = /(?<![a-z])(google|gmail|chatgpt|youtube|instagram|facebook|whatsapp|linkedin|excel|canva)(?![a-z])/i;
function enDegerler(y) {
  const l = []; const gez = (x, yol, en) => {
    if (x && typeof x === 'object') { for (const [k, v] of Object.entries(x)) gez(v, yol + '.' + k, en || k === 'en' || k === 'kart_en' || k.endsWith('_en')); }
    else if (typeof x === 'string' && en) l.push([yol, x]);
  }; gez(y, '', false); return l;
}
const pencere = (w, n, S) => { for (let i = 0; i + n <= w.length; i++) if (S.has(ozet16(w.slice(i, i + n).join(' ')))) return true; return false; };
export function fgIz(y) {
  const s = [], R = y.robot_kartlari || {}, H = new Set(EN_IC.her_yerde), I = new Set(EN_IC.ic_ad);
  for (const yol of Object.keys(EN_KARAR)) {   // karşılık olmayan alan EN'de yok
    const m = /^([A-Z]\d+)\.(ad|para_alt_satir|evre_ad|kart\.(\w+)|yetenek\.(\w+))$/.exec(yol);
    if (!m || !R[m[1]]) continue; const r = R[m[1]];
    const v = m[3] ? (r.kart_en || {})[m[3]] : m[4] ? (((r.uretim || {}).yetenek || {})[m[4]] || {}).en : r[m[2] + '_en'];
    if (v != null && v !== '') s.push(`karşılık olmayan EN alan duruyor: ${yol}`);
  }
  for (const [yol, t] of enDegerler(y)) {
    const w = kelime(t);
    if (EN_IC.her_yerde_kelime.some((n) => pencere(w, n, H))) s.push(`FG1 kaynak terimi EN'de: ${yol}`);
    for (const p of t.match(/«[^»]*»/g) || []) if (EN_IC.ic_ad_kelime.some((n) => pencere(kelime(p), n, I))) s.push(`«…» atfında kaynak iç adı: ${yol}`);
  }
  for (const [rid, r] of Object.entries(R)) for (const v of [r.ad_en, (r.kart_en || {}).baslik])
    if (typeof v === 'string' && MARKA_EN.test(v) && !MARKA_EN.test(`${r.ad} ${r.yeni_ad || ''} ${r.baslik || ''}`)) s.push(`kart yüzü EN adında marka: ${rid}`);
  return s;
}
test('EK 43 · §FG1 altı değer EN\'de 0 · karşılık olmayan 144 alan düştü · iç ad listesi · rapor kalem kalem · TR katmanı değişmedi', async (t) => {
  const y = JSON.parse(oku('assets/app-hizmet.json')), rapor = JSON.parse(oku('tools/kur/app-hizmet-en-rapor.json'));
  assert.deepEqual(fgIz(y), []);
  const tur = Object.values(EN_KARAR); assert.equal(tur.filter((x) => /^E/.test(x)).length, 144, 'soğuk okur kararı'); assert.equal(tur.filter((x) => x === 'K1').length, 13, 'kamu süzgeci eşleşmesi (EK 46)'); assert.ok(FG1.every((r) => EN_KARAR[r + '.ad'] && EN_KARAR[r + '.kart.baslik']), 'FG1 kararda');
  assert.equal(rapor.kalem.length, rapor.en_kipte_tr); assert.equal(enTrSay(y), rapor.en_kipte_tr);
  let r7; try { r7 = JSON.parse(execSync(`git -C "${KOK}" show 390968d2:assets/app-hizmet.json`, { maxBuffer: 1 << 26 }).toString()); } catch { gecmisYok(t); return; }
  // #779 sözlük (probot · teşhis süresiz): r7'nin TR katmanı aynı araçtan (tools/kur/sozluk_kapi.py) geçirilir, sonra karşılaştırılır
  const r7Sozluk = JSON.parse(execSync(`python3 -I -c "import sys,pathlib; sys.path.insert(0,'tools/kur'); import sozluk_kapi as sk; t=sys.stdin.read().replace('Teşhis görüşmesini yürütür','Görüşmeyi yürütür'); sys.stdout.write(sk.uygula(pathlib.Path('assets/app-hizmet.json'), t)[0])"`, { cwd: KOK, input: JSON.stringify(r7), maxBuffer: 1 << 26 }).toString());
  const deger = FG1.map((r) => r7.robot_kartlari[r].ad_en);
  assert.ok(deger.every(Boolean), 'r7 değerleri okunamadı');
  const metin = oku('assets/app-hizmet.json').toLowerCase();
  for (const v of deger) assert.ok(!metin.includes(v.toLowerCase()), 'FG1 değeri dosyada (uzunluk ' + v.length + ')');
  // kırmızı: altı değer geri gelirse RET (ad · cümle içi · «…» atfı · marka)
  const M = (f) => { const m = JSON.parse(JSON.stringify(y)); f(m); return fgIz(m); };
  assert.ok(M((m) => { m.robot_kartlari.A021.ad_en = deger[1]; }).length >= 1, 'A021 adı');
  assert.ok(M((m) => { m.robot_kartlari.A016.uretim.yetenek.sistemize.en = 'A ' + deger[2] + ' was built'; }).length >= 1, 'cümle içi FG1 terimi');
  assert.ok(M((m) => { const r = Object.values(m.robot_kartlari).find((x) => x.kart_en); r.kart_en.yer_satiri = 'Leads · step of «' + deger[1] + '»'; }).length >= 1, '«…» atfı');
  assert.ok(M((m) => { m.robot_kartlari.A019.ad_en = deger[0]; }).length >= 1, 'marka adı');
  // yeşil: Türkçe adın anlamıyla yazılmış İngilizce ad kapıdan geçer (karar listesi dışındaki bir robotta)
  const yesil = Object.keys(y.robot_kartlari).find((k) => !EN_KARAR[k + '.ad'] && y.robot_kartlari[k].ad_en);
  assert.deepEqual(M((m) => { m.robot_kartlari[yesil].ad_en = 'Finds the decision maker'; }), []);
  // TR katmanı r7 ile birebir (yalnız İngilizce alanlar değişti)
  // (EK 46: hizmetin boş kaynak_izi nesnesi kalktı; karşılaştırma dışı)
  const tr = (x) => Array.isArray(x) ? x.map(tr) : x && typeof x === 'object' ? Object.fromEntries(Object.entries(x).filter(([k]) => !(k === 'en' || k === 'kart_en' || k.endsWith('_en') || k === 'kaynak_izi')).map(([k, v]) => [k, tr(v)])) : x;
  assert.deepEqual(tr(y), tr(r7Sozluk));
});
