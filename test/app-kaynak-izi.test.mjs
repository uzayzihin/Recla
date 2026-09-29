// /app AKTİF İŞLER + KAYNAK İZİ (29 Eyl 2026) · sözleşme §5 kırmızı örnekleri K1-K5.
//
// Neden (kullanıcı 29 Eyl 18:0x, birebir): "the run keyboard u recla.app/app in icine tasiyoruz e o zaman orada bu isleri nasil
// yurutucem auditable yapmamassin" · "LOG everything - every action auditable."
// Ders: a0GjG6td kareler-ocr.jsonl:7568 "Log everything - every action auditable" · XJUqWH34 ASR:80 "Lying is never allowed."
//
// Her kırmızı örnek bu dosyanın İÇİNDE mutasyonla sınanır: aynı denetim mutasyonlu kopyada KALDI demek zorunda, yoksa denetim
// hiçbir şeyi yakalamıyordur. Göç denetimleri (K2 · K5) yerel PostgreSQL ister (initdb/pg_ctl/psql); yoksa o bölüm "atlandı"
// diye görünür, sessizce geçmez.
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, mkdtempSync, rmSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const oku = (f) => readFileSync(path.join(KOK, f), 'utf8');
const APP = oku('app/index.html');
const GOC_AD = 'supabase/migrations/0090_app_kaynak_izi.sql';
const GOC = oku(GOC_AD);
const GOCLER = readdirSync(path.join(KOK, 'supabase/migrations')).filter((f) => f.endsWith('.sql')).sort();
const TABAN_GOC = GOCLER.filter((f) => f < path.basename(GOC_AD));

function blok(metin, id) {
  const i = metin.indexOf(`<script id="${id}">`);
  assert.ok(i >= 0, `${id} yok`);
  return metin.slice(metin.indexOf('>', i) + 1, metin.indexOf('</script>', i));
}
const MODUL = blok(APP, 'v2-kaynak-izi-js');
const CSS_BAS = APP.indexOf('/* ── AKTİF İŞLER + KAYNAK İZİ (29 Eyl)');
const CSS = APP.slice(CSS_BAS, APP.indexOf('</style>', CSS_BAS));

// Modülü DOM'suz yükler: zamanlayıcı yok (window.setInterval verilmez), yalnız saf parçalar (window.rcKI).
function yukle(kod = MODUL, ek = {}) {
  const window = { ...ek };
  const document = { getElementById: () => null, querySelectorAll: () => [], addEventListener() {}, visibilityState: 'visible' };
  new Function('window', 'document', kod)(window, document);
  return window.rcKI;
}
// Modülü sahte pencereyle yükler (zamanlayıcı, Supabase, DOM düğümleri kaydedilir): davranış sınaması için.
function sahneKur(kod = MODUL, { sb = null, girisli = true, dugum = {}, ek = {} } = {}) {
  const kayit = { araliklar: [], zamanlayici: [], yuklenen: [], secilen: [], adres: [] };
  const window = {
    setInterval: (f, ms) => kayit.araliklar.push(ms),
    setTimeout: (f, ms) => { kayit.zamanlayici.push(ms); return kayit.zamanlayici.length; },
    RECLA: girisli ? { live: true, owner: { id: 'o-a' }, supabase: sb } : { live: false, supabase: sb },
    localStorage: { getItem: () => '[]' },
    ...ek,
  };
  const document = { getElementById: (id) => dugum[id] || null, querySelectorAll: () => [], addEventListener() {}, visibilityState: 'visible' };
  new Function('window', 'document', kod)(window, document);
  return { window, KI: window.rcKI, kayit };
}
// Sahte Supabase: her istek (tablo + seçilen sütunlar) kaydedilir; cevap(tablo|rpc:ad) ne dönerse o.
function sahteSb(cevap) {
  const istek = [];
  const sorgu = (tablo) => {
    const d = { tablo, secim: null };
    const z = new Proxy(d, { get(o, k) {
      if (k === 'then') { const r = cevap(o.tablo, o.secim); return (ok, ret) => Promise.resolve(r).then(ok, ret); }
      return (...a) => { if (k === 'select') o.secim = a[0]; istek.push(o.tablo + '.' + String(k) + '(' + JSON.stringify(a[0] ?? '') + ')'); return z; };
    } });
    return z;
  };
  return { istek, from: sorgu, rpc: (ad) => { istek.push('rpc.' + ad); return Promise.resolve(cevap('rpc:' + ad)); },
           channel: () => ({ on() { return this; }, subscribe() { return this; } }),
           auth: { getSession: async () => ({ data: { session: { user: {} } } }) } };
}
const bekle = (ms = 20) => new Promise((r) => setTimeout(r, ms));
const KI = yukle();
const SIMDI = Date.parse('2026-09-29T15:00:00Z');
const once = (dk) => new Date(SIMDI - dk * 60000).toISOString();
const duz = (h) => h.replace(/<[^>]+>/g, '');
const U = (n) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const YOK_METNI = `${KI.YOKLAMA_MS / 1000} sn'de bir yoklanır`;

// ── yerleşim ──────────────────────────────────────────────────────────────
test('yerleşim: menüde Kaynak İzi (Müşteriler altı) · "Son sohbetler" üç yerde "Aktif İşler" · rota /app/kaynak-izi', () => {
  const side = APP.slice(APP.indexOf('<div id="rc-side"'), APP.indexOf('<div id="rc-main">'));
  const m = side.indexOf('data-dz-sheet="customers"'), k = side.indexOf('data-dz-sheet="kaynak-izi"');
  assert.ok(m > 0 && k > m, 'Kaynak İzi menüde Müşteriler\'in altında değil');
  assert.ok(side.includes('>Kaynak İzi</button>'));
  const yorumsuz = APP.replace(/\/\*[\s\S]*?\*\//g, '').replace(/<!--[\s\S]*?-->/g, '').replace(/^\s*\/\/.*$/gm, '');
  assert.equal(yorumsuz.split('Son sohbetler').length - 1, 0, '"Son sohbetler" kaldı: aynı liste iki adla görünür');
  assert.ok(side.includes('id="dz-side-ses-lbl" hidden>Aktif İşler<'), 'yan menü başlığı (girişsizken gizli)');
  assert.ok(APP.includes('id="rc-d-recents-head" hidden>Aktif İşler<'), 'eski çekmece başlığı');
  assert.ok(APP.includes("recentsHead.textContent = 'Aktif İşler';"), 'eski çekmece başlığının JS kopyası');
  assert.ok(/"kaynak-izi": "\/kaynak-izi"/.test(APP), 'KIND_TO_PATH');
  assert.ok(/"\/kaynak-izi": \(\) => typeof window\.showKaynakIziSheet === "function"/.test(APP), 'PATH_TO_OPENER');
  assert.ok(/'kaynak-izi': \(\) => window\.showKaynakIziSheet\?\.\(\)/.test(APP), 'SHEET');
  assert.ok(APP.includes("'/kaynak-izi': 'kaynak-izi'"), 'menü işareti (SAYFA)');
  assert.ok(/window\.rcAktifIsler\.basla\(\{ kapat \}\)/.test(APP), 'yan menü doldur() Aktif İşler\'e bağlı değil');
  assert.ok(APP.includes('body:not(.v2-girisli) #rc-side{display:none}'), 'girişsizken yan menü görünmemeli');
});

// ── K1 · sahte canlılık ───────────────────────────────────────────────────
// Yoklama aralığı sayfada YAZILAN aralıktır: metin sabitten basılır, zamanlayıcı aynı sabitle kurulur (denetçi F3:
// zamanlayıcı 1 sn'ye çekilince metin hâlâ "60 sn" diyordu ve test yeşildi).
function k1(modul, css) {
  const ihlal = [];
  if (/LIVE_COUNTERS|WEEK_SUMMARY/.test(modul)) ihlal.push('LIVE_COUNTERS/WEEK_SUMMARY');
  if (/@keyframes|animation\s*:|infinite/.test(css)) ihlal.push('animasyon');
  if (/anlık|her salise|real[- ]?time veri|canlı veri/i.test(modul)) ihlal.push('anlık/her salise metni');
  const { KI: ki, kayit } = sahneKur(modul, { girisli: false });
  if (!(ki.YOKLAMA_MS >= 5000 && ki.YOKLAMA_MS <= 60000)) ihlal.push('yoklama 5-60 sn dışında: ' + ki.YOKLAMA_MS);
  if (!kayit.araliklar.includes(ki.YOKLAMA_MS)) ihlal.push('veri zamanlayıcısı YOKLAMA_MS ile kurulmamış: ' + kayit.araliklar.join(','));
  if (kayit.araliklar.filter((ms) => ms < 5000).some((ms) => ms !== 1000) || kayit.araliklar.filter((ms) => ms === 1000).length !== 1)
    ihlal.push('beklenmeyen zamanlayıcı: ' + kayit.araliklar.join(','));
  // Boş veriyle çizim: hiçbir sayı uydurulmaz (yalnız yoklama aralığı yazar ve o sabitle aynıdır).
  const h = duz(ki.aktifHtml(ki.aktifModel({}, SIMDI), SIMDI));
  if (!h.includes('Henüz hareket yok')) ihlal.push('boş veride "Henüz hareket yok" yok');
  if (!h.includes(`${ki.YOKLAMA_MS / 1000} sn'de bir yoklanır`)) ihlal.push('sayfadaki aralık zamanlayıcıyla aynı değil: ' + h);
  const rakam = h.replace(`${ki.YOKLAMA_MS / 1000} sn`, '').match(/\d+/g);
  if (rakam) ihlal.push('boş veride sayı: ' + rakam.join(','));
  return ihlal;
}
test('K1 · sahte canlılık yok: sabit sayı, sonsuz animasyon, "anlık/her salise" metni 0; yaş saniyede, veri yazılan aralıkta', () => {
  assert.deepEqual(k1(MODUL, CSS), []);
  assert.ok(MODUL.includes("toplayıcı ~15-30 dk\\'da bir yazar"), 'robot çözünürlüğü (ölçülmüş: plist 900 sn, gerçek 17-32 dk)');
  // Kırmızı: her mutasyon K1'i KALDI yapar.
  assert.ok(k1(MODUL + '\nvar x = (window.CONFIG || {}).LIVE_COUNTERS;', CSS).length, 'LIVE_COUNTERS yakalanmadı');
  assert.ok(k1(MODUL, CSS + '\n.x{animation:v 1s infinite}').length, 'sonsuz animasyon yakalanmadı');
  assert.ok(k1(MODUL.replace("'Henüz hareket yok'", "'Anlık: her salise güncel'"), CSS).length, '"anlık" metni yakalanmadı');
  assert.ok(k1(MODUL.replace("'Henüz hareket yok'", "'12 iş sürüyor'"), CSS).length, 'uydurma sayı yakalanmadı');
  const f3 = MODUL.replace('if (D.visibilityState !== \'hidden\' && girisli()) yenile(); }, YOKLAMA_MS);', 'if (D.visibilityState !== \'hidden\' && girisli()) yenile(); }, 1000);');
  assert.notEqual(f3, MODUL); assert.ok(k1(f3, CSS).length, 'F3: zamanlayıcı 1 sn, metin başka → yakalanmadı');
  const f3b = MODUL.replace("var YOKLAMA_METNI = sn(YOKLAMA_MS) + '\\'de bir yoklanır';", "var YOKLAMA_METNI = '60 sn\\'de bir yoklanır';");
  assert.notEqual(f3b, MODUL); assert.ok(k1(f3b, CSS).length, 'F3b: metin sabitten basılmıyor → yakalanmadı');
});

test('K1 · yaş hesabı: sn · dk · sa · gün; geçersiz zaman ████ (uydurulmaz)', () => {
  assert.equal(KI.yas(new Date(SIMDI - 7000).toISOString(), SIMDI), '7 sn önce');
  assert.equal(KI.yas(once(3), SIMDI), '3 dk önce');
  assert.equal(KI.yas(once(125), SIMDI), '2 sa önce');
  assert.equal(KI.yas(once(60 * 50), SIMDI), '2 gün önce');
  assert.equal(KI.yas('bozuk', SIMDI), null);
});

// ── canlılık · Realtime "bağlı" yalnız sunucu onayıyla ─────────────────────
// Denetçi F2 (29 Eyl ölçümü): canlıda bu tablolar yayında değil; sunucu "system error" dönüyor ama realtime-js kanalı
// 'joined' bırakıyor. "Bağlı" yalnız system ok cevabıyla yazılır; sayfanın eski approvals kanalı kanıt sayılmaz.
function kanalDenetim(modul) {
  const ihlal = [];
  const ki = yukle(modul, { _reclaApprSub: { state: 'joined' } });
  const S = { kanal: {}, kanalDurum: 'SUBSCRIBED' };
  if (ki.kanalBagli({ ...S, rtOnay: true }) !== true) ihlal.push('onaylı abonelik "bağlı" değil');
  if (ki.kanalBagli({ ...S, rtOnay: false }) !== false) ihlal.push('system ok olmadan "bağlı"');
  if (ki.kanalBagli({ ...S, rtOnay: true, rtHata: 'hata' }) !== false) ihlal.push('system error sonrası "bağlı"');
  if (ki.kanalBagli({ kanal: null, kanalDurum: 'SUBSCRIBED', rtOnay: true }) !== false) ihlal.push('kanalsız "bağlı"');
  if (ki.kanalBagli({}) !== false) ihlal.push('eski approvals kanalı (joined) "bağlı" sayıldı');
  const yok = ki.tazelikMetni({ ...S, rtOnay: false });
  if (/bağlı/.test(yok) || !yok.includes(`${ki.YOKLAMA_MS / 1000} sn'de bir yoklanır`)) ihlal.push('onaysız metin: ' + yok);
  if (!/Realtime sunucuda reddedildi/.test(ki.tazelikMetni({ ...S, rtOnay: false, rtHata: 'hata' }))) ihlal.push('ret metni yok');
  if (!/\.on\('system', \{\}, function\(p\)\{[\s\S]{0,200}p\.status === 'ok'[\s\S]{0,120}p\.status === 'error'/.test(modul)) ihlal.push('kanal system cevabını dinlemiyor');
  return ihlal;
}
test('canlılık: Realtime "bağlı" yalnız sunucu aboneliği onaylayınca (system ok) · eski approvals kanalı sayılmaz', () => {
  assert.deepEqual(kanalDenetim(MODUL), []);
  const f2 = MODUL.replace("return !!(d && d.kanal && d.kanalDurum === 'SUBSCRIBED' && d.rtOnay === true && !d.rtHata);", 'return true;');
  assert.notEqual(f2, MODUL); assert.ok(kanalDenetim(f2).length, 'F2: kanal her zaman "bağlı" → yakalanmadı');
  const f2b = MODUL.replace("return !!(d && d.kanal && d.kanalDurum === 'SUBSCRIBED' && d.rtOnay === true && !d.rtHata);",
    "var a = window._reclaApprSub; return !!(a && a.state === 'joined') || !!(d && d.kanal && d.kanalDurum === 'SUBSCRIBED');");
  assert.ok(kanalDenetim(f2b).length, 'F2b: eski kanal/joined kanıt sayıldı → yakalanmadı');
});

// ── Aktif İşler modeli ────────────────────────────────────────────────────
function aktifDenetim(ki) {
  const ihlal = [];
  const v = {
    oturumlar: [{ id: U(1), title: 'Kuaför listesi', updated_at: once(2) }, { id: U(2), title: 'Eski iş', updated_at: once(300) },
                { id: U(3), title: 'Donmuş plan', updated_at: once(30) },
                { id: U(4), title: 'Ayşe Yılmaz Kuaför teklifi · ali@x.com', updated_at: once(40) },
                { id: U(5), title: '<img src=x onerror=alert(1)>', updated_at: once(50) }],
    akan: [{ session_id: U(1), created_at: once(4), pp: { started_at: once(4) } },
           { session_id: U(3), created_at: once(11), pp: { started_at: once(11) } },             // 10 dk'dan eski: çalışmıyor
           { session_id: U(2), created_at: once(1), pp: { started_at: once(1) }, pr: { at: 1 } }], // plan hazır: çalışmıyor
    partiler: [{ status: 'sending', created_at: once(9), approved_at: once(1) }, { status: 'awaiting_approval', created_at: once(5) }],
    onaylar: [{ created_at: once(6) }],
    kuyruk: [{ text: 'ali@ornek.com adresine yaz <b>x</b>' }],
  };
  const m = ki.aktifModel(v, SIMDI);
  const ham = ki.aktifHtml(m, SIMDI), h = duz(ham);
  const bekle = (kosul, ad) => { if (!kosul) ihlal.push(ad); };
  bekle(m.satir.filter((s) => s.durum === 'Recla çalışıyor').length === 2, 'çalışan 2 değil (s1 + gönderim)');
  bekle(h.includes('Kuaför listesiRecla çalışıyor · başladı 4 dk önce'), 'çalışan oturum satırı');
  bekle(h.includes('1 parti gönderiliyorRecla çalışıyor · son hareket 1 dk önce'), 'gönderim zamanı approved_at');
  bekle(h.includes('1 parti onay bekliyorSeni bekliyor · son hareket 5 dk önce'), 'bekleyen zamanı created_at');
  bekle(h.includes('1 onay kaydı bekliyorSeni bekliyor'), 'iki kaynak ayrı satır');
  bekle(h.includes('Kuyrukta · yalnız bu tarayıcıda, henüz kayda düşmedi'), 'kuyruk satırı');
  bekle(!h.includes('ali@ornek.com') && h.includes('████ adresine yaz'), 'kuyruk metni süzgeçten geçmiyor');
  bekle(h.includes('Donmuş planson hareket 30 dk önce'), '10 dk\'dan eski plan_pending "çalışıyor" dedi');
  bekle(h.includes('Eski işson hareket 5 sa önce'), 'eski iş satırı');
  bekle(!h.includes('Açık işin yok'), 'açık iş varken "yok" dedi');
  bekle(h.includes(YOK_METNI), 'yoklama metni');
  // F1/F1b: sohbet başlığı da süzgeçten geçer (müşteri adı, e-posta).
  bekle(!/Ayşe|Yılmaz|ali@x/.test(h) && h.includes('████ ████ Kuaför teklifi'), 'sohbet başlığı maskesiz: ' + h);
  // F9/F10: başlık ve kuyruk metni HTML olarak basılmaz.
  bekle(!/<img|<b>x/.test(ham), 'başlık/kuyruk HTML olarak basıldı (esc yok)');
  return ihlal;
}
test('Aktif İşler: durum yalnız ölçülmüş kaynaktan · başlık süzgeçli · HTML kaçışlı', () => {
  assert.deepEqual(aktifDenetim(KI), []);
  const f1 = MODUL.replace("satir.push({ tur: 'diger', baslik: kisa(o.title || 'Sohbet', 60)", "satir.push({ tur: 'diger', baslik: String(o.title || 'Sohbet').slice(0, 60)");
  assert.notEqual(f1, MODUL); assert.ok(aktifDenetim(yukle(f1)).length, 'F1: başlık maskesiz → yakalanmadı');
  const f9 = MODUL.replace("return String(s == null ? '' : s).replace(/[&<>\"']/g, function(c){", "return String(s == null ? '' : s); String('').replace(/[&<>\"']/g, function(c){");
  assert.notEqual(f9, MODUL); assert.ok(aktifDenetim(yukle(f9)).length, 'F9: esc kaldırıldı → yakalanmadı');
  assert.ok(duz(KI.aktifHtml(KI.aktifModel({ kanal: true }, SIMDI), SIMDI)).includes(`Realtime bağlı (sunucu onayladı) · yedek yoklama ${KI.YOKLAMA_MS / 1000} sn`));
});

test('Aktif İşler boşken: "Açık işin yok. Son hareket: X önce" · saatlik dilimden gelirse "en çok" · kayıt yoksa "Henüz hareket yok"', () => {
  const a = duz(KI.aktifHtml(KI.aktifModel({ oturumlar: [{ id: U(9), title: 'x', updated_at: once(3) }] }, SIMDI), SIMDI));
  assert.ok(a.startsWith('Açık işin yok. Son hareket: 3 dk önce'), a);
  const b = duz(KI.aktifHtml(KI.aktifModel({ son: { an: once(40) } }, SIMDI), SIMDI));
  assert.ok(b.startsWith('Açık işin yok. Son hareket: en çok 40 dk önce'), b);
  const c = duz(KI.aktifHtml(KI.aktifModel({}, SIMDI), SIMDI));
  assert.ok(c.startsWith('Henüz hareket yok'), c);
});

// F12 · okuma hatası: kaynak düşerse satırı SESSİZCE kaybolmaz; "okunamadı" yazılır, "Açık işin yok" denmez.
async function okumaHatasi(modul) {
  const ihlal = [];
  const dz = { innerHTML: '', querySelectorAll: () => [] };
  const sb = sahteSb((tablo) => {
    if (tablo === 'batches') return { error: { code: '42703', message: 'column does not exist' } };
    if (tablo === 'approvals') return { error: { code: '42501', message: 'permission denied' } };
    if (tablo === 'chat_sessions') return { data: [{ id: U(7), title: 'Eski iş', updated_at: new Date(Date.now() - 120000).toISOString() }] };
    if (tablo === 'rpc:app_robot_hareket_oku') return { error: { code: 'PGRST202', message: 'Could not find the function' } };
    return { data: [] };
  });
  const { window } = sahneKur(modul, { sb, dugum: { 'dz-side-sessions': dz }, ek: { console: { warn() {} } } });
  window.rcAktifIsler.yenile(); await bekle();
  const h = duz(dz.innerHTML);
  if (!h.includes('████ okunamadı: mesaj partileri, onay kayıtları')) ihlal.push('okuma hatası yazılmadı: ' + h);
  if (h.includes('Açık işin yok')) ihlal.push('eksik liste "Açık işin yok" dedi');
  if (!h.includes('Açık iş listesi eksik')) ihlal.push('eksik liste işareti yok');
  if (!h.includes('Eski iş')) ihlal.push('okunan kaynağın satırı düştü');
  if (sb.istek.some((x) => /payload/.test(x))) ihlal.push('payload istendi');
  return ihlal;
}
test('F12 · Aktif İşler okuma hatası: "████ okunamadı: <kaynak>" yazar, "Açık işin yok" demez, okunan satır kalır', async () => {
  assert.deepEqual(await okumaHatasi(MODUL), []);
  const f12 = MODUL.replace("    if (m.hatalar && m.hatalar.length) h += '<p data-ai-hata>'", "    if (false) h += '<p data-ai-hata>'")
    .replace("      if (m.hatalar && m.hatalar.length) h += '<p>' + 'Açık iş listesi eksik'", "      if (false) h += '<p>' + 'Açık iş listesi eksik'");
  assert.notEqual(f12, MODUL); assert.ok((await okumaHatasi(f12)).length, 'F12: hata sessizce düştü → yakalanmadı');
  const f12b = MODUL.replace("var hatalar = AD.filter(function(a, i){ return x[i] && x[i].error; });", 'var hatalar = [];');
  assert.notEqual(f12b, MODUL); assert.ok((await okumaHatasi(f12b)).length, 'F12b: hata toplanmıyor → yakalanmadı');
});

// ── girişsiz /app/kaynak-izi: oturum yoksa hemen söylenir (denetçi: ~10 sn "iz okunuyor…") ──
async function girissizDenetim(modul) {
  const liste = { innerHTML: '' }, coz = { innerHTML: '' };
  const kok = { addEventListener() {}, querySelector: (q) => (q === '[data-ki-liste]' ? liste : coz) };
  const sb = { auth: { getSession: async () => ({ data: { session: null } }) } };
  const { window, kayit } = sahneKur(modul, { sb, girisli: false, dugum: { 'rc-ki': kok },
    ek: { _reclaOpenSheet: () => ({ querySelector: () => kok }) } });
  window.showKaynakIziSheet(); await bekle();
  const ihlal = [];
  if (!liste.innerHTML.includes('giriş yapman gerekiyor')) ihlal.push('girişsiz ekranda "giriş" hemen yazılmadı: ' + liste.innerHTML + ' · bekleme ' + kayit.zamanlayici.join(','));
  if (kayit.zamanlayici.includes(800)) ihlal.push('oturum yokken yeniden deneme kuruldu');
  return ihlal;
}
test('girişsiz /app/kaynak-izi: Supabase oturumu yoksa "giriş yapman gerekiyor" hemen (10 sn bekleme yok)', async () => {
  assert.deepEqual(await girissizDenetim(MODUL), []);
  const m = MODUL.replace("if (!R) return { hata: 'giris', kesin: await girisYok() };", "if (!R) return { hata: 'giris', kesin: false };");
  assert.notEqual(m, MODUL); assert.ok((await girissizDenetim(m)).length, 'bekleme mutasyonu yakalanmadı');
  assert.ok(MODUL.includes('giriş denetleniyor…') && !MODUL.includes('iz okunuyor…'), 'ilk metin okuma sözü vermemeli');
});

// ── K3 · maskesiz alan: kurallar ADLI, her biri kendi örneğini TEK BAŞINA maskeler ─────────────────
// Denetçi: 'yol:/Users…' (iki nokta önek), AWS/Google anahtarı, 'şifre: …', müşteri adı, Türkçe harfli dosya adı, kabuk komutları
// (launchctl · rsync · cp -r · mv · osascript · pnpm), göreli yol ve şemasız adres sızıyordu; F16/F18/F19 kural düşse de test yeşildi
// (örnek başka kurala takılıyordu). Artık her kural adıyla aranır ve örnekleri yalnız o kuralla sınanır.
const KURAL_ORNEK = {
  'kabuk': ['git push origin main', 'rm -rf build', 'x=$(whoami)', 'cat a | grep b', 'launchctl load gizli', 'rsync -a kaynak hedef',
            'cp -r kaynak hedef', 'mv eski yeni', 'osascript -e gizli', 'pnpm run build', 'şunu çalıştır: sudo gizli'],
  'anahtar-deger': ['RECLA_WEBHOOK_SECRET=s3cr3tDeger9', 'api_key: gizlideger', 'DB_PASSWORD="gizli deger"'],
  'sifre': ['şifre: Hunter2!', 'şifrem Parola123!', 'ŞİFRE gizlideger', 'parolası kedi2020'],
  'url': ['bak https://ornek.com/gizli?x=1', 'www.ornek.com'],
  'e-posta': ['ali.veli@ornek.com.tr adresine yaz', 'müşteri@örnek.com'],
  'jwt': ['eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxIn0.sig'],
  'anahtar-onek': ['sk-ant-api03-abcdefghijk', 'AKIAIOSFODNN7EXAMPLE', 'AIzaSyA1234567890abcdefghijklmnopqrstu', 'ghp_abcdefghijklmnopqrstuv'],
  'onaltilik': ['0123456789abcdef0123456789abcdef'],
  'uzun-jeton': ['abcdefghijklmnopqrstuvwxyzabcdefghijklmnop'],
  'alan-adi': ['recla.app/app/kaynak-izi', 'gizli-firma.com.tr'],
  'ip': ['192.168.1.10:8080'],
  'yol': ['dosya /Users/thereader/Documents/x', 'yol:/Users/thereader/Documents/gizli-plan', 'bak ./src/app'],
  'goreli-yol': ['Bilinc/orkestra/fisler', 'Recla-wt/app-kaynak-izi'],
  'ev-dizini': ['bak ~/.ssh', '~gizli'],
  'ters-bolu': ['C:\\Users\\x\\y'],
  'gizli-dosya': ['.env içeriği', 'bak .npmrc'],
  'dosya-adi': ['rapor.pdf dosyasını gönder', 'Teklifçi.pdf', 'Özet_Şubat.xlsx'],
  'iban': ['TR33 0006 1005 1978 6457 8413 26'],
  'karisik-jeton': ['s3cr3tDeger9', 'x9Kq2mZ7pL4w'],
  'telefon': ['ara +90 532 123 45 67 hemen', '0532 123 4567'],
  'ad': ["Hanife Hanım'a teklif yaz", 'Ayşe Kuaför ile görüşme ayarla', 'Gaggia Milano için rapor', 'Ayşe Yılmaz Kuaför teklifi',
         "Ahmet'e teklif yaz", 'Selam Ahmet bey'],
};
const SIZMAMALI = /Users|Desktop|thereader|ssh|gizli|Hunter2|Parola123|s3cr3t|kedi2020|AKIA|AIza|ghp_|sk-ant|eyJ|0123456789abcdef|abcdefghijklmnop|whoami|grep|launchctl|rsync|osascript|pnpm|git push|rm -rf|cp -r|mv eski|sudo|https?:|www\.|@|recla\.app|\.com|192\.168|Bilinc|orkestra|Recla-wt|\\|\.env|npmrc|\.pdf|src\/|Teklif(ç|c)i|Özet|Şubat|TR33|0006|532|4567|Hanife|Hanım|Ayşe|Yılmaz|Gaggia|Milano|Ahmet|x9Kq/;
const TEMIZ = ['/lead kuaför istanbul 20', 'git ve teklif yaz', 'Bugün 3 randevu', '29.09.2026 toplantı', 'Donmuş plan', '7/24 çalışsın',
               'Şifreni değiştir', 'anahtar kelime listesi', 'E-posta gönder', "Recla'nın cevabı", "İstanbul'da 20 kuaför bul", 'Yarın 10:30 toplantı'];
function k3(ki) {
  const ihlal = [];
  for (const [ad, ornekler] of Object.entries(KURAL_ORNEK)) {
    const kural = (ki.KURALLAR || []).find((k) => k.ad === ad);
    if (!kural) { ihlal.push(`kural yok: ${ad}`); continue; }
    for (const x of ornekler) {
      if (!SIZMAMALI.test(x)) ihlal.push(`örnek sınanamaz (sızma kalıbı tutmuyor): ${x}`);
      const tek = kural.uygula(x);
      if (SIZMAMALI.test(tek)) ihlal.push(`${ad} tek başına sızdırdı: ${x} → ${tek}`);
      const hep = ki.maske(x);
      if (SIZMAMALI.test(hep)) ihlal.push(`maske sızdırdı: ${x} → ${hep}`);
    }
  }
  for (const x of TEMIZ) if (ki.maske(x) !== x) ihlal.push(`temiz metin bozuldu: ${x} → ${ki.maske(x)}`);
  return ihlal;
}
test('K3 · süzgeç: her kural adıyla var ve kendi örneğini TEK BAŞINA maskeler · bütün süzgeç sızdırmaz · temiz metin bozulmaz', () => {
  assert.deepEqual(k3(KI), []);
  // Kırmızı: bir kural düşerse ya da zayıflarsa (denetçinin sızıntıları dahil) yakalanır.
  const dus = (ad) => MODUL.replace(new RegExp(`\\n\\s*\\{ ad: '${ad}',[^\\n]*`), '\n');
  for (const ad of Object.keys(KURAL_ORNEK)) {
    const m = dus(ad);
    assert.notEqual(m, MODUL, `${ad} satırı bulunamadı`);
    assert.ok(k3(yukle(m)).some((x) => x.includes(ad)), `${ad} kuralı düşünce yakalanmadı`);
  }
  const iki_nokta = MODUL.replace("{ ad: 'yol',           uygula: yer(/(^|[\\s(\"'=:>])", "{ ad: 'yol',           uygula: yer(/(^|[\\s(\"'=>])");
  assert.notEqual(iki_nokta, MODUL); assert.ok(k3(yukle(iki_nokta)).length, 'yol önekinde iki nokta düşünce yakalanmadı (sızıntı 1)');
  const ascii = MODUL.replace("return t.replace(/[\\p{L}\\p{M}\\p{N}_-]+(?:\\.[\\p{L}\\p{M}\\p{N}_-]+)*\\.(?:pdf", "return t.replace(/[\\w-]+(?:\\.[\\w-]+)*\\.(?:pdf");
  assert.notEqual(ascii, MODUL); assert.ok(k3(yukle(ascii)).length, 'dosya adı ASCII sınıfa dönünce yakalanmadı (sızıntı 4)');
});

function k3Ag(modul) {
  const ihlal = [];
  for (const m of modul.matchAll(/\.from\('events'\)\.select\('([^']*)'\)/g))
    if (m[1] !== 'id,type,actor,severity,created_at') ihlal.push('events select: ' + m[1]);
  if (!/\.from\('events'\)\.select\('id,type,actor,severity,created_at'\)/.test(modul)) ihlal.push('events okuması yok ya da biçimi değişti');
  if (/payload/.test(modul.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/[^\n]*/g, ''))) ihlal.push('kodda payload');
  if (/fetch\([^)]*robots|['"`]\/robots\/[^'"`]*\.json/.test(modul)) ihlal.push('/robots/*.json çekiliyor (sw.js cache-first: ilk cevap donar)');
  if (/\br\.(ozet|pr)\b/.test(modul)) ihlal.push('robot serbest alanı (ozet/pr) okunuyor');
  return ihlal;
}
test('K3 · ağ: events yalnız id,type,actor,severity,created_at · payload istenmez · /robots/*.json çekilmez · robot ozet basılmaz', () => {
  assert.deepEqual(k3Ag(MODUL), []);
  assert.ok(k3Ag(MODUL.replace("select('id,type,actor,severity,created_at')", "select('id,type,actor,severity,created_at,payload')")).length);
  assert.ok(k3Ag(MODUL + "\nfetch('/robots/hareket.json');").length);
  assert.ok(k3Ag(MODUL.replace("ne: r.tr ? kisa(r.tr, 80) : G", "ne: r.ozet || r.tr")).length);
  // Robot satırı: iç unvan müşteriye yazılmaz, serbest metin (ozet) veride olsa bile basılmaz.
  const h = KI.izListeHtml(KI.izSatirlari({ robot: [{ zaman: once(4), robot: 'sef', tur: 'konusma', sonuc: 'kaydedildi', tr: 'konuşmada karar',
    ozet: 'GIZLIOZET serbest', etiket: 'konusma_karar' }] }, SIMDI), SIMDI);
  assert.ok(!/GIZLIOZET|şef|sef\b/.test(duz(h)), duz(h));
  assert.ok(duz(h).includes('Recla · kaydedildi · /robots defteri↗'));
});

// ── K4 · kaynaksız sayı/satır ─────────────────────────────────────────────
function k4(ki) {
  const ihlal = [];
  if (ki.izSatirHtml({ t: once(1), kim: 'sen', ne: 'x', sonuc: 'y', kaynak: null }) !== '') ihlal.push('kaynaksız satır basıldı');
  const s = ki.izSatirlari({ komutlar: [{ id: 'k1', session_id: null, content: 'oturumsuz', created_at: once(1) }] }, SIMDI);
  if (s.length) ihlal.push('oturumsuz komut satırı listede');
  const r = duz(ki.robotSatiri({ eslesme: true, kosan: 3, son_yazim: null }, SIMDI));
  if (/3 çalışıyor/.test(r)) ihlal.push('çalışan sayısı son yazım olmadan basıldı');
  const d = duz(ki.robotSatiri({ eslesme: true, kosan: 3, son_yazim: once(90) }, SIMDI));
  if (/3 çalışıyor/.test(d) || !/akış durdu · son yazım 1 sa önce/.test(d)) ihlal.push('60 dk\'dan eski yazımda sayı: ' + d);
  if (ki.robotSatiri({ eslesme: false, kosan: 3, son_yazim: once(1) }, SIMDI) !== '') ihlal.push('eşlemesiz hesapta robot satırı');
  return ihlal;
}
test('K4 · kaynaksız satır basılmaz · çalışan sayısı yalnız son yazımla · eşlemesiz hesapta robot satırı 0', () => {
  assert.deepEqual(k4(KI), []);
  assert.equal(duz(KI.robotSatiri({ eslesme: true, kosan: 3, son_yazim: once(12) }, SIMDI)), 'Recla robotları: 3 çalışıyor · son yazım 12 dk önce');
  const m1 = MODUL.replace("if (!k) return '';                                         // kaynaksız satır basılmaz", '');
  assert.notEqual(m1, MODUL); assert.ok(k4(yukle(m1)).length, 'kaynaksız satır mutasyonu yakalanmadı');
  assert.ok(k4(yukle(MODUL.replace("if (!r.son_yazim || !isFinite(Date.parse(r.son_yazim))) return 'Recla robotları: son yazım ' + G + ' okunamadı';", ''))).length,
    'son yazımsız sayı mutasyonu yakalanmadı');
  assert.ok(k4(yukle(MODUL.replace("if (!r || r.eslesme !== true) return '';", "if (!r) return '';"))).length, 'eşleme mutasyonu yakalanmadı');
});

// ── E2 · Recla'nın kendi hesabı: robot defteri + sayaç + şu an koşan (ayar satırı 'recla') ─────────────────
function e2(ki) {
  const ihlal = [];
  const r = { eslesme: true, kosan: 3, son_yazim: once(12),
    sayac: { olcum_zamani: once(2), birim: { eylem: 1234567, cagri: 88759, jeton: 18450000000, gizli_birim: 5, yanit: '<b>9</b>' } },
    anlik: { olcum_zamani: once(1), kosan_toplam: 7, kosan: { surec: 5, alt_ajan: 2, '<img>': 9 }, olculemedi: ['sekme', 'x<y'], son60: { cagri: 7 } } };
  const h = ki.sayacSatirlari(r, SIMDI).map(duz);
  if (h[0] !== 'Recla toplamı (asla azalmaz): 1.234.567 eylem · 88.759 araç çağrısı · 18.450.000.000 jeton · ölçüm 2 dk önce') ihlal.push('sayaç satırı: ' + h[0]);
  if (h[1] !== 'Şu an koşan: 7 (süreç 5, alt ajan 2) · ölçülemeyen: tarayıcı sekmesi · ölçüm 1 dk önce'.replace('süreç 5, alt ajan 2', '5 süreç, 2 alt ajan')) ihlal.push('koşan satırı: ' + h[1]);
  const ham = ki.sayacSatirlari(r, SIMDI).join('');
  if (/gizli_birim|<b>|<img>|&lt;|x<y|yanıt/.test(ham)) ihlal.push('sözlük dışı birim/sınıf, sayı olmayan değer ya da HTML basıldı: ' + ham);
  const eski = ki.sayacSatirlari({ ...r, anlik: { ...r.anlik, olcum_zamani: once(90) } }, SIMDI).map(duz);
  if (!/^Şu an koşan: ölçüm durdu · son ölçüm 1 sa önce$/.test(eski[1] || '')) ihlal.push('60 dk\'dan eski ölçümde sayı: ' + eski[1]);
  const zamansiz = ki.sayacSatirlari({ ...r, sayac: { birim: { eylem: 5 } }, anlik: { kosan_toplam: 7 } }, SIMDI).map(duz);
  if (zamansiz.some((x) => /\d/.test(x.replace('████', '')))) ihlal.push('ölçüm zamanı olmadan sayı: ' + zamansiz.join(' | '));
  if (ki.sayacSatirlari({ ...r, eslesme: false }, SIMDI).length) ihlal.push('bağsız hesapta Recla sayacı');
  return ihlal;
}
test('E2 · Recla hesabı: sayaç (asla azalmaz) + şu an koşan yalnız ayar satırı bağlıysa · ölçüm zamanıyla · eski ölçümde sayı yok', () => {
  assert.deepEqual(e2(KI), []);
  const g = duz(KI.cozunurlukHtml({ goc: true, robot: { eslesme: true, kosan: 2, son_yazim: once(20), sayac: { olcum_zamani: once(3), birim: { eylem: 10 } } } }, SIMDI));
  assert.ok(g.includes('Recla toplamı (asla azalmaz): 10 eylem · ölçüm 3 dk önce'), g);
  // Kırmızı
  assert.ok(e2(yukle(MODUL.replace("if (!r || r.eslesme !== true) return [];", "if (!r) return [];"))).length, 'bağ süzgeci mutasyonu yakalanmadı');
  assert.ok(e2(yukle(MODUL.replace("else if (simdi - Date.parse(a.olcum_zamani) > DURDU_MS) out.push(", "else if (false) out.push("))).length, 'eski ölçüm mutasyonu yakalanmadı');
  assert.ok(e2(yukle(MODUL.replace("var k = Object.keys(SINIF).filter(", "var k = Object.keys(ks).filter("))).length, 'sözlük dışı sınıf mutasyonu yakalanmadı');
  // Bağlama olayı kapalı sözlükle yazılır.
  const b = duz(KI.izListeHtml(KI.izSatirlari({ olaylar: [{ id: 70, tur: 'ayar.robot_defteri', aktor: 'system', ciddiyet: 'warn', islem: 'ekle', sahip: 'recla', zaman: once(1) },
    { id: 71, tur: 'ayar.robot_defteri', aktor: 'system', ciddiyet: 'warn', islem: 'sil', sahip: 'baska<b>', zaman: once(1) }] }, SIMDI), SIMDI));
  assert.ok(b.includes('Recla robot defteri bu hesaba bağlandı'), b);
  assert.ok(b.includes('████ robot defteri bu hesaba artık bağlı değil') && !/baska/.test(b), b);
});

test('Kaynak İzi satırı: SS:DD:ss · KİM · NE · SONUÇ · KAYNAK↗ (tıklanır, kalıcı adres) · çizelgede KİM uydurulmaz', () => {
  const v = {
    komutlar: [{ id: 'm1', session_id: U(1), content: '/lead kuaför 20 · ali@x.com', created_at: once(5) },
               { id: 'm3', session_id: U(1), content: 'Hanife Hanım\'a teklif yaz', created_at: once(3.5) }],
    cevaplar: [{ id: 'm2', session_id: U(1), role: 'assistant', created_at: once(4), tool_use: [{ name: 'recla_lead_search', input: { q: 'gizli' } }] },
               { id: 'm4', session_id: U(1), role: 'assistant', created_at: once(3), pp: { started_at: once(3) } }],
    cizelge: [{ an: '2026-09-29T14:00:00Z', tur: 'gonderim', adet: 9, ayrinti: 'Ayşe Kuaför' },
              { an: '2026-09-29T13:00:00Z', tur: 'lead', adet: 4, ayrinti: 'Kadıköy' },
              { an: '2026-09-29T12:00:00Z', tur: 'taslak', adet: 1, ayrinti: 'Reply' }],
    olaylar: [{ id: 41, type: 'send.blocked', actor: 'engine', severity: 'warn', created_at: once(3) },
              { id: 42, type: 'gizli.olay', actor: 'owner', severity: 'info', created_at: once(2) }],
  };
  const satir = KI.izSatirlari(v, SIMDI);
  const ham = KI.izListeHtml(satir, SIMDI), h = duz(ham);
  assert.ok(h.includes('/lead kuaför 20 · ████sen · cevap geldi · sohbet↗'), h);
  assert.ok(h.includes('████ ████ teklif yazsen · sürüyor · sohbet↗'), 'komuttaki müşteri adı ████');
  assert.ok(h.includes('araç: recla_lead_searchRecla · cevap geldi · sohbet↗'));
  assert.ok(h.includes('çalışmaya başladı (cevap henüz yok)Recla · sürüyor · sohbet↗'), 'plan_pending "cevap yazdı" demez');
  assert.ok(!/cevap yazdıRecla · sürüyor/.test(h));
  assert.ok(h.includes('gönderim kapıda durduRecla · uyarı · events kaydı #41↗'));
  assert.ok(h.includes('████ sözlük dışı olaysen · kaydedildi · events kaydı #42↗'), 'sözlük dışı olay türü basılmaz');
  assert.ok(h.includes('mesaj gönderimiRecla · 9 gönderildi · saatlik toplam · çizelge kaydı↗'));
  assert.ok(h.includes('müşteri adayı kaydısen ya da Recla · 4 aday eklendi · saatlik toplam'), 'çizelge aday satırı KİM');
  assert.ok(h.includes('mesaj partisisen ya da Recla · 1 parti oluştu · saatlik toplam'), 'çizelge parti satırı KİM');
  assert.ok(satir.filter((s) => s.cz === 'lead' || s.cz === 'taslak').every((s) => s.kim === 'sen ya da Recla'), 'çizelge satırı "Recla" diye uyduruldu');
  assert.ok(!/Ayşe|Hanife|Kadıköy|Reply|gizli\b|ali@/.test(h), 'ayrıntı, araç girdisi, ad ya da e-posta sızdı');
  // Kaynak bağlantısı: sohbet → o mesaj (yeni sekmede de açılır); events kaydı → satırın kalıcı adresi.
  assert.ok(ham.includes(`href="/app?oturum=${U(1)}&amp;an=${encodeURIComponent(once(5))}"`), 'sohbet bağlantısı mesaja gitmiyor');
  assert.ok(ham.includes('href="/app/kaynak-izi#olay-41" data-ki-olay="41"') && ham.includes('<li class="rc-cz__li" id="olay-41">'), 'events kaydı tıklanmıyor');
  assert.ok(!/href="\/app"/.test(ham), 'çıplak /app bağlantısı kaldı');
  assert.match(KI.izSatirHtml(satir.find((s) => s.kim === 'sen')), /rc-cz__saat">\d\d:\d\d:\d\d</);
  assert.match(KI.izSatirHtml(satir.find((s) => s.saatlik)), /rc-cz__saat">\d\d:00</);
  // Göç sonrası: aynı komutun events satırı (ref) tekrar basılmaz; silinmiş sohbetin komutu metinsiz görünür;
  // /app tablo yazımı, parti durumu ve elle eklenen sohbet satırı KAPALI sözlükle yazılır.
  const g = KI.izSatirlari({ ...v, olaylar: [{ id: 50, tur: 'app.komut', aktor: 'owner', ciddiyet: 'info', ref: 'm1', zaman: once(5) },
    { id: 51, tur: 'app.komut', aktor: 'owner', ciddiyet: 'info', ref: 'silinmis', zaman: once(9) },
    { id: 52, tur: 'app.oturum_silindi', aktor: 'owner', ciddiyet: 'warn', ref: 'x', zaman: once(8) },
    { id: 53, tur: 'app.yazim', aktor: 'owner', ciddiyet: 'info', tablo: 'leads', islem: 'degistir', alan: ['status', 'notes', 'x;<b>'], zaman: once(7) },
    { id: 54, tur: 'app.yazim', aktor: 'owner', ciddiyet: 'warn', tablo: 'gizli_tablo', islem: 'sil', zaman: once(7) },
    { id: 55, tur: 'is.durum', aktor: 'owner', ciddiyet: 'info', eski: 'awaiting_approval', yeni: 'approved', zaman: once(6) },
    { id: 56, tur: 'app.elle_mesaj', aktor: 'owner', ciddiyet: 'warn', rol: 'assistant', zaman: once(6) },
    { id: '57"><img src=x onerror=1>', tur: 'send.blocked', aktor: 'engine', ciddiyet: 'warn', zaman: once(6) }] }, SIMDI);
  const gh = duz(KI.izListeHtml(g, SIMDI));
  assert.ok(!gh.includes('#50'), 'aynı hareket iki kez');
  assert.ok(gh.includes('komut yazdın (metin bu listede yok)sen · kaydedildi · events kaydı #51↗'));
  assert.ok(gh.includes('sohbet silindisen · uyarı · events kaydı #52↗'));
  assert.ok(gh.includes('müşteri adayı kaydı değiştirildi · alan: durum, notsen · kaydedildi · events kaydı #53↗'), gh);
  assert.ok(gh.includes('████ silindisen · uyarı · events kaydı #54↗'), 'sözlük dışı tablo adı basıldı');
  assert.ok(gh.includes('iş durumu: onay bekliyor → onaylandısen · kaydedildi · events kaydı #55↗'));
  assert.ok(gh.includes('sohbete elle satır eklendi (Recla adına)sen · uyarı · events kaydı #56↗'), 'elle eklenen asistan satırı "Recla" görünmemeli');
  assert.ok(!/gizli_tablo|x;/.test(gh));
  // §8 sunucu izi: KİM yazımın yolundan (kapalı küme), NE tablo · işlem · alan; sözlük dışı yol ████.
  const sv = KI.izSatirlari({ olaylar: [
    { id: 80, tur: 'sunucu.yazim', aktor: 'system', ciddiyet: 'info', tablo: 'leads', islem: 'degistir', alan: ['email', 'status'], yol: 'api', kim: 'service_role', zaman: once(2) },
    { id: 81, tur: 'sunucu.yazim', aktor: 'system', ciddiyet: 'info', tablo: 'iys_consents', islem: 'ekle', yol: 'dogrudan', kim: 'postgres', zaman: once(2) },
    { id: 82, tur: 'sunucu.yazim', aktor: 'system', ciddiyet: 'debug', tablo: 'owners', islem: 'degistir', alan: ['last_active_at'], yol: 'api', zaman: once(2) },
    { id: 83, tur: 'sunucu.yazim', aktor: 'system', ciddiyet: 'warn', tablo: 'wa_link_codes', islem: 'sil', yol: '<b>x</b>', zaman: once(2) }] }, SIMDI);
  const sh = duz(KI.izListeHtml(sv, SIMDI));
  assert.ok(sh.includes('müşteri adayı kaydı değiştirildi · alan: e-posta, durumRecla sunucusu · kaydedildi · events kaydı #80↗'), sh);
  assert.ok(sh.includes('İYS izin kaydı eklendiRecla akışı ya da yönetici (doğrudan bağlantı) · kaydedildi · events kaydı #81↗'), sh);
  assert.ok(sh.includes('işletme bilgisi değiştirildi · alan: son etkinlik zamanıRecla sunucusu · kaydedildi'), sh);
  assert.ok(sh.includes('WhatsApp bağlama kodu silindi████ · uyarı · events kaydı #83↗') && !/<b>x|service_role|postgres/.test(sh + KI.izListeHtml(sv, SIMDI)), 'sözlük dışı yol ya da rol adı basıldı');
  assert.ok(!/#57|#571|<img/.test(gh + KI.izListeHtml(g, SIMDI)), 'tamsayı olmayan events kimliğinden sayı uyduruldu');
});

test('kaynak adresi: /app?oturum=<id>&an=<zaman> sayfa açılışında o sohbeti yükler, adresi temizler', async () => {
  const yuklenen = [], secilen = [], adres = [];
  const an = once(5);
  const { window } = sahneKur(MODUL, { sb: sahteSb(() => ({ data: [] })), ek: {
    location: { search: `?oturum=${U(1)}&an=${encodeURIComponent(an)}`, pathname: '/app', hash: '' },
    history: { state: null, replaceState: (s, t, u) => adres.push(u) },
    setTimeout: (f) => { f(); return 1; },
    setReclaSessionId: (id) => secilen.push(id), loadSessionIntoHome: async (id) => { yuklenen.push(id); }, showScreen() {} } });
  await bekle();
  assert.deepEqual(secilen, [U(1)]); assert.deepEqual(yuklenen, [U(1)]); assert.deepEqual(adres, ['/app']);
  assert.equal(window.rcKI.oturumAdresi(U(1), an), `/app?oturum=${U(1)}&an=${encodeURIComponent(an)}`);
  // UUID olmayan değer açılmaz.
  const y2 = [];
  sahneKur(MODUL, { ek: { location: { search: '?oturum=../../x', pathname: '/app', hash: '' }, setTimeout: (f) => { f(); return 1; },
    loadSessionIntoHome: async (id) => { y2.push(id); } } });
  await bekle(); assert.deepEqual(y2, []);
});

test('kapsam: /app\'in her doğrudan yazımı 0090 tetiğiyle eşli (koddan ve göçten sayılır) · başlık "her hareket" demez', () => {
  const yazim = [];
  for (const m of APP.matchAll(/\.from\(\s*['"]([a-z_]+)['"]\s*\)((?:(?!\.from\().){0,400}?)\.(update|delete|insert|upsert)\(/gs))
    yazim.push([m[1], m[3] === 'upsert' ? 'insert' : m[3]]);
  const tablolar = [...new Set(yazim.map((x) => x[0]))].sort();
  assert.deepEqual({ toplam: KI.KAPSAM.toplam, tablolar: [...KI.KAPSAM.tablolar].sort() }, { toplam: yazim.length, tablolar },
    'sayfadaki kapsam kodla tutmuyor: KAPSAM\'ı güncelle');
  const kapsiyor = kapsamHaritasi(GOC);
  const eksik = yazim.filter(([t, op]) => !kapsiyor.has(`${t}.${op}`)).map((x) => x.join('.'));
  assert.deepEqual([...new Set(eksik)], [], '0090 tetiği olmayan /app yazımı');
  // rpc: /app'in yazan rpc'si (uyum_kaydet → owner_compliance) kapsam satırında ve tetik listesinde.
  const rpcler = [...new Set([...APP.matchAll(/\.rpc\(\s*['"]([a-z_]+)['"]/g)].map((m) => m[1]))];
  assert.ok(rpcler.includes('uyum_kaydet') && KI.KAPSAM.rpc.includes('uyum_kaydet') && kapsiyor.has('owner_compliance.update'), 'uyum_kaydet kapsamda değil');
  // Kırmızı: tablo tetik listesinden düşerse yakalanır.
  const eksikGoc = kapsamHaritasi(GOC.replace("      ('leads',            'insert or update or delete'),\n", ''));
  assert.ok(yazim.some(([t, op]) => !eksikGoc.has(`${t}.${op}`)), 'leads tetikten düşünce yakalanmadı');

  const h = duz(KI.cozunurlukHtml({ goc: false, robot: null }, SIMDI));
  assert.ok(h.includes(`İzlenmeyen: /app'in doğrudan tablo yazdığı ${yazim.length} yer ve uyum_kaydet rpc'si (göç 0090 uygulanınca izlenir)`), h);
  assert.ok(h.includes('"Her hareket" iddiası bu liste 0 olana dek yok.'));
  assert.ok(h.includes('Silinen sohbetin izi kalmaz (göç 0090 uygulanana dek).'));
  assert.ok(h.includes('Recla robot defteri bu hesaba bağlı değil · ████ göç 0090 uygulanmadı'));
  assert.ok(h.includes(YOK_METNI));
  const g = duz(KI.cozunurlukHtml({ goc: true, robot: { eslesme: true, kosan: 2, son_yazim: once(20) }, hatalar: ['zaman çizelgesi'] }, SIMDI));
  assert.ok(g.includes('Recla robotları: toplayıcı ~15-30 dk\'da bir yazar · 2 çalışıyor · son yazım 20 dk önce'), g);
  assert.ok(!g.includes('Silinen sohbetin izi kalmaz'));
  assert.ok(g.includes(`İzlenen: /app'in doğrudan tablo yazdığı ${yazim.length} yer ve uyum_kaydet rpc'si · Recla sunucusunun ve akışlarının yazdığı 19 tablonun her ekleme · değiştirme · silmesi (sunucunun 106 yazım yeri dahil) (tablo · işlem · değişen alan · kim; değer kopyalanmaz). İzlenmeyen: bu 19 tablo dışındaki tablolara yazım ve okumalar. "Her hareket" iddiası bu liste 0 olana dek yok.`), g);
  assert.ok(!/sayılmadı/.test(g) && !/sayılmadı/.test(h), 'sunucu yazımları hâlâ "sayılmadı" diyor (depoda sayıldı: 106)');
  assert.ok(g.includes('████ okunamadı: zaman çizelgesi · o kaynağın satırı listede yok'), 'Kaynak İzi okuma hatası yazılmadı');
  // Başlık (soğuk okur): "kayda düşen hareketler", "her hareket" iddiası YOK; iddia yalnız olumsuz kapsam cümlesinde geçer.
  assert.ok(MODUL.includes("senin ve Recla\\'nın kayda düşen hareketleri · kim · ne · sonuç · nereden."), 'soğuk okur tanımı');
  const kodMetni = MODUL.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/[^\n]*/g, '');
  const iddialar = [...kodMetni.matchAll(/her hareket/gi)].map((m) => kodMetni.slice(m.index, m.index + 48));
  assert.ok(iddialar.length >= 1, 'kapsam cümlesi yok');
  assert.deepEqual(iddialar.filter((x) => !/^her hareket" iddiası bu liste 0 olana dek yok/i.test(x)), [], '"her hareket" iddiası');
  const iddiaMut = MODUL.replace("senin ve Recla\\'nın kayda düşen hareketleri", "senin ve Recla\\'nın her hareketi");
  assert.notEqual(iddiaMut, MODUL);
  const km = iddiaMut.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/[^\n]*/g, '');
  assert.ok([...km.matchAll(/her hareket/gi)].some((m) => !/^her hareket" iddiası/i.test(km.slice(m.index, m.index + 48))), 'başlık iddiası mutasyonu yakalanmadı');
});
// ── E3 · kapsam: depodaki HER sunucu yazımı (claude-proxy · n8n SQL'i ve çağırdığı rpc gövdeleri · wa-worker · /app) §8 listesinde ──
// Defter tabloları kapsam dışı ve adıyla yazılı: events (denetim günlüğünün kendisi, ekle-yalnız) · robot_hareket* (Recla robot
// defterinin kendisi; /app'te E2 okuyucusuyla). owner_compliance'a yazan uyum_kaydet'in gövdesi depoda yok: listede elle.
const DEFTER = (t) => t === 'events' || t.startsWith('robot_hareket');
const GOC_METNI = GOCLER.map((f) => oku('supabase/migrations/' + f)).join('\n');
const TABLOLAR = new Set([...GOC_METNI.matchAll(/create table (?:if not exists )?(?:public\.)?([a-z_]+)\s*\(/gi)].map((m) => m[1].toLowerCase()));
const JS_YAZIM = /\.from\(\s*['"`]([a-z_]+)['"`]\s*\)((?:(?!\.from\().){0,400}?)\.(update|delete|insert|upsert)\(/gs;
function sqlYazim(sql) {
  return [...sql.replace(/--[^\n]*/g, '').matchAll(/\b(?:insert\s+into|update|delete\s+from)\s+(?:only\s+)?(?:public\.)?"?([a-z_]+)"?/gi)]
    .map((m) => m[1].toLowerCase()).filter((x) => TABLOLAR.has(x));
}
function rpcGovde(ad) {
  let son = null;
  for (const m of GOC_METNI.matchAll(new RegExp('create (?:or replace )?function (?:public\\.)?' + ad + '\\s*\\(', 'gi'))) son = m.index;
  if (son == null) return '';
  const bas = GOC_METNI.indexOf('$$', son);
  return GOC_METNI.slice(bas, GOC_METNI.indexOf('$$', bas + 2));
}
function sunucuYazanlar() {
  const k = new Map(); const ekle = (t, y) => { if (!k.has(t)) k.set(t, new Set()); k.get(t).add(y); };
  const proxy = oku('supabase/functions/claude-proxy/index.ts');
  const proxyYazim = [...proxy.matchAll(JS_YAZIM)];
  proxyYazim.forEach((m) => ekle(m[1], 'claude-proxy'));
  for (const m of proxy.matchAll(/\.rpc\(\s*['"`]([a-z_0-9]+)['"`]/g)) sqlYazim(rpcGovde(m[1])).forEach((t) => ekle(t, 'claude-proxy rpc ' + m[1]));
  for (const m of oku('wa-worker/index.js').matchAll(JS_YAZIM)) ekle(m[1], 'wa-worker');
  for (const f of readdirSync(path.join(KOK, 'n8n-workflows')).filter((f) => f.endsWith('.json')).sort()) {
    for (const n of JSON.parse(oku('n8n-workflows/' + f)).nodes || []) {
      if (!/\.postgres$/.test(n.type || '')) continue;
      const p = n.parameters || {}, op = p.operation || 'executeQuery';
      if (op !== 'executeQuery') { const t = typeof p.table === 'object' ? p.table.value : p.table; if (t) ekle(String(t), 'n8n ' + f); continue; }
      sqlYazim(p.query || '').forEach((t) => ekle(t, 'n8n ' + f));
      for (const r of (p.query || '').replace(/--[^\n]*/g, '').matchAll(/\b(?:select|perform|from)\s+(?:public\.)?([a-z_][a-z0-9_]*)\s*\(/gi))
        sqlYazim(rpcGovde(r[1].toLowerCase())).forEach((t) => ekle(t, 'n8n ' + f + ' rpc ' + r[1]));
    }
  }
  for (const m of APP.matchAll(JS_YAZIM)) ekle(m[1], '/app');
  return { k, proxyYazim: proxyYazim.length };
}
function sunucuListesi(goc) {
  const bas = goc.indexOf('foreach t in array array[\n      -- /app (§1b) ile ortak');
  if (bas < 0) return new Set();
  return new Set([...goc.slice(bas, goc.indexOf(']', bas)).matchAll(/'([a-z_]+)'/g)].map((m) => m[1]));
}
test('E3 · kapsam: depodaki her sunucu yazımı (claude-proxy 106 · n8n + rpc gövdeleri · wa-worker · /app) göç 0090 §8 tetiğinde · sayfa aynı listeyi söyler', () => {
  const { k, proxyYazim } = sunucuYazanlar();
  const liste = sunucuListesi(GOC);
  assert.equal(proxyYazim, 106, 'claude-proxy doğrudan yazım sayısı değişti: KAPSAM.sunucu.yer ve PR metni güncellenmeli');
  assert.equal(KI.KAPSAM.sunucu.yer, proxyYazim, 'sayfadaki sunucu yazım sayısı koddan sayılanla tutmuyor');
  const yazilan = [...k.keys()].filter((t) => !DEFTER(t)).sort();
  const eksik = yazilan.filter((t) => !liste.has(t)).map((t) => `${t} (${[...k.get(t)].slice(0, 3).join(', ')})`);
  assert.deepEqual(eksik, [], 'sunucu tetiği olmayan tabloya yazım: izsiz kalır');
  assert.ok(liste.has('owner_compliance'), 'uyum_kaydet\'in tablosu (owner_compliance) listede değil');
  assert.deepEqual([...KI.KAPSAM.sunucu.tablolar].sort(), [...liste].sort(), 'sayfadaki sunucu tablo listesi göçle tutmuyor');
  assert.ok(yazilan.length >= 18 && liste.size === 19, `ölçüm: ${yazilan.length} yazılan tablo · liste ${liste.size}`);
  // Kırmızı: tablo listeden düşerse (tetiksiz tabloya yazım) test kırılır.
  for (const t of ['wa_sessions', 'iys_queue', 'site_audits', 'email_suppressions']) {
    const bas = GOC.indexOf('foreach t in array array[\n      -- /app (§1b) ile ortak');
    const g = GOC.slice(0, bas) + GOC.slice(bas).replace(new RegExp(`'${t}',?\\s*`), '');
    assert.notEqual(g, GOC, t + ' listede bulunamadı');
    assert.ok(yazilan.some((x) => !sunucuListesi(g).has(x)), `${t} düşünce yakalanmadı`);
  }
});

// 0090'ın tetik kapsamı: genel tetik listesi (tablo × işlem) + §1 sohbet ekleme + §2 oturum silme + §3 parti ekleme/durum.
function kapsamHaritasi(goc) {
  const k = new Set(['chat_messages.insert', 'chat_sessions.delete', 'batches.insert']);
  const liste = goc.slice(goc.indexOf("for t in select * from (values"), goc.indexOf(') x(tablo, islem)') + 1);
  for (const m of liste.matchAll(/\('([a-z_]+)',\s*'([a-z ]+)'\)/g))
    for (const op of m[2].split(' or ')) k.add(`${m[1]}.${op.trim()}`);
  return k;
}

// ── K2 · K5 · göç 0090, yerel PostgreSQL ile ───────────────────────────────
const SINA = `
\\set ON_ERROR_STOP 0
create table _sonuc (ad text, gecti boolean, not_ text);
grant insert on _sonuc to anon, authenticated;
insert into auth.users (id, email) values ('00000000-0000-0000-0000-00000000000a','a@x'),('00000000-0000-0000-0000-00000000000b','b@x'),('00000000-0000-0000-0000-00000000000c','c@x');
insert into owners (id, auth_user_id, business_name) values ('10000000-0000-0000-0000-00000000000a','00000000-0000-0000-0000-00000000000a','A'),('10000000-0000-0000-0000-00000000000b','00000000-0000-0000-0000-00000000000b','Recla'),('10000000-0000-0000-0000-00000000000c','00000000-0000-0000-0000-00000000000c','C');
insert into chat_sessions (id, owner_id) values ('20000000-0000-0000-0000-00000000000a','10000000-0000-0000-0000-00000000000a'),('20000000-0000-0000-0000-00000000000b','10000000-0000-0000-0000-00000000000b'),('20000000-0000-0000-0000-0000000000a2','10000000-0000-0000-0000-00000000000a');
insert into chat_messages (owner_id, session_id, role, content) values ('10000000-0000-0000-0000-00000000000a','20000000-0000-0000-0000-00000000000a','user','GIZLIKOMUT musteri@ornek.com');
insert into chat_messages (owner_id, session_id, role, content, tool_use) values ('10000000-0000-0000-0000-00000000000a','20000000-0000-0000-0000-00000000000a','assistant','cevap', '[{"id":"t1","name":"recla_x","input":{}}]');
insert into chat_messages (owner_id, session_id, role, content) values ('10000000-0000-0000-0000-00000000000b','20000000-0000-0000-0000-00000000000b','user','B komutu');
insert into _sonuc select 'T01', count(*) = 2, count(*)::text from events where owner_id='10000000-0000-0000-0000-00000000000a' and type in ('app.komut','app.cevap');
insert into _sonuc select 'T02', count(*) = 0 and (select count(*) from events) > 0, count(*)::text from events where payload::text ~ '(GIZLIKOMUT|musteri@)';
insert into _sonuc select 'T03', (payload->>'arac')::int = 1, payload::text from events where type='app.cevap';
-- R5: B (JWT) A'nın oturum kimliğine KENDİ sahipliğiyle satır yazabiliyor (0002:24); A'nın silme izi bu satırı saymamalı.
set role authenticated; select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-00000000000b', false);
insert into chat_messages (owner_id, session_id, role, content) values ('10000000-0000-0000-0000-00000000000b','20000000-0000-0000-0000-00000000000a','user','B yabanci satir');
-- R8: A (JWT) kendi oturumuna role='assistant' satırı yazar (politika izin veriyor) → izde "Recla cevap yazdı" GÖRÜNMEMELİ.
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-00000000000a', false);
insert into chat_messages (id, owner_id, session_id, role, content) values ('40000000-0000-0000-0000-00000000000a','10000000-0000-0000-0000-00000000000a','20000000-0000-0000-0000-0000000000a2','assistant','SAHTECEVAP');
-- R9: tek mesaj düzenleme ve silme iz bırakmalı.
update chat_messages set content = 'DUZENLENDI' where id = '40000000-0000-0000-0000-00000000000a';
delete from chat_messages where id = '40000000-0000-0000-0000-00000000000a';
reset role; select set_config('request.jwt.claim.sub','', false);
insert into _sonuc select 'T23', count(*) = 1 and bool_and(type = 'app.elle_mesaj' and actor = 'owner' and payload->>'rol' = 'assistant') and (select count(*) from events where ref_id = '40000000-0000-0000-0000-00000000000a' and type = 'app.cevap') = 0, coalesce(string_agg(type||'/'||actor, ';'), 'yok') from events where ref_id = '40000000-0000-0000-0000-00000000000a' and type like 'app.%' and type <> 'app.yazim';
insert into _sonuc select 'T25', count(*) = 1 and bool_and(severity = 'warn' and payload->'alan' ? 'content' and payload::text !~ '(DUZENLENDI|SAHTECEVAP)'), coalesce(string_agg(payload::text||' '||severity, ';'), 'yok') from events where type = 'app.yazim' and payload->>'tablo' = 'chat_messages' and payload->>'islem' = 'degistir';
insert into _sonuc select 'T24', count(*) = 1 and bool_and(ref_id = '40000000-0000-0000-0000-00000000000a' and actor = 'owner' and severity = 'warn'), coalesce(string_agg(payload::text, ';'), 'yok') from events where type = 'app.yazim' and payload->>'tablo' = 'chat_messages' and payload->>'islem' = 'sil';
-- /app'in doğrudan tablo yazımı (JWT) değersiz izlenir; sunucu yazımı (auth.uid() boş) bu tetiğin kapsamı değil.
-- T28 düzeneği: müşteri adayı eklenince owners'ı güncelleyen bir tetik (başka tetiğin yazımı ayrıca izlenmemeli).
create function _t28() returns trigger language plpgsql security definer as $t$ begin update owners set meta = coalesce(meta, '{}'::jsonb) || jsonb_build_object('t28', coalesce((meta->>'t28')::int, 0) + 1) where id = new.owner_id; return null; end $t$;
create trigger _t28_trg after insert on leads for each row execute function _t28();
insert into leads (id, owner_id, business_name) values ('50000000-0000-0000-0000-00000000000a','10000000-0000-0000-0000-00000000000a','GIZLIFIRMA');
set role authenticated; select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-00000000000a', false);
update leads set business_name = 'GIZLIDEGER', score = 50 where id = '50000000-0000-0000-0000-00000000000a';
update leads set score = 50 where id = '50000000-0000-0000-0000-00000000000a';
insert into leads (id, owner_id, business_name) values ('50000000-0000-0000-0000-00000000000b','10000000-0000-0000-0000-00000000000a','GIZLIYENI');
delete from leads where id = '50000000-0000-0000-0000-00000000000b';
reset role; select set_config('request.jwt.claim.sub','', false);
insert into _sonuc select 'T21', count(*) = 3 and bool_and(actor = 'owner' and owner_id = '10000000-0000-0000-0000-00000000000a') and bool_or(payload->>'islem' = 'degistir' and payload->'alan' = '["business_name", "score"]'::jsonb) and bool_or(payload->>'islem' = 'ekle') and bool_or(payload->>'islem' = 'sil' and severity = 'warn'), coalesce(string_agg(payload::text, ';' order by id), 'yok') from events where type = 'app.yazim' and payload->>'tablo' = 'leads';
insert into _sonuc select 'T22', count(*) > 0 and bool_and(payload::text !~ '(GIZLIFIRMA|GIZLIDEGER|GIZLIYENI)'), coalesce(string_agg(payload::text, ';'), 'yok') from events where type = 'app.yazim';
insert into _sonuc select 'T28', (select count(*) from events where type = 'app.yazim' and payload->>'tablo' = 'owners') = 0 and (select (meta->>'t28')::int from owners where id = '10000000-0000-0000-0000-00000000000a') = 2, (select count(*) from events where type = 'app.yazim' and payload->>'tablo' = 'owners')::text || ' owners izi · tetik koştu mu: ' || coalesce((select meta->>'t28' from owners where id = '10000000-0000-0000-0000-00000000000a'), 'hayır');
insert into _sonuc select 'T27', count(*) = 0, count(*)::text from events where type = 'app.yazim' and ref_id = '50000000-0000-0000-0000-00000000000a' and payload->>'islem' = 'ekle';
set role authenticated; select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-00000000000a', false);
delete from chat_sessions where id='20000000-0000-0000-0000-00000000000a';
reset role; select set_config('request.jwt.claim.sub','', false);
insert into _sonuc select 'T04', count(*) = 0, count(*)::text from chat_messages where owner_id='10000000-0000-0000-0000-00000000000a';
insert into _sonuc select 'T05', count(*) = 2, count(*)::text from events where owner_id='10000000-0000-0000-0000-00000000000a' and type in ('app.komut','app.cevap');
insert into _sonuc select 'T06', count(*) = 1 and bool_and((payload->>'mesaj')::int = 2 and actor = 'owner'), coalesce(string_agg(payload::text||' '||actor, ';'),'') from events where type='app.oturum_silindi';
insert into _sonuc select 'T26', count(*) = 1, count(*)::text || ' tek-mesaj silme izi (beklenen 1: yalnız R9; kaskad yazılmaz)' from events where type = 'app.yazim' and payload->>'tablo' = 'chat_messages' and payload->>'islem' = 'sil';
set role authenticated; select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-00000000000b', false);
create temp table _b as select kaynak_izi_oku() as j;
create temp table _bx as select count(*) n from events where owner_id='10000000-0000-0000-0000-00000000000a';
reset role; select set_config('request.jwt.claim.sub','', false);
-- B'nin izi: kendi komutu + A'nın oturumuna yazdığı satır (app.elle_mesaj) + sunucunun B için yazdıkları (sahip ve oturum kaydı, §8).
insert into _sonuc select 'T07', jsonb_array_length(j->'satirlar') = (select count(*) from events where owner_id = '10000000-0000-0000-0000-00000000000b') and (select count(*) from events where owner_id = '10000000-0000-0000-0000-00000000000b' and type <> 'sunucu.yazim') = 2, (j->'satirlar')::text from _b;
insert into _sonuc select 'T08', position('payload' in j::text) = 0 and position('oturum' in j::text) = 0 and position('karakter' in j::text) = 0, left(j::text, 100) from _b;
insert into _sonuc select 'T09', n = 0, n::text from _bx;
set role anon;
do $$ begin perform 1 from events limit 1; insert into _sonuc values ('T10', false, 'okudu'); exception when insufficient_privilege then insert into _sonuc values ('T10', true, 'izin yok'); end $$;
reset role;
set role authenticated;
do $$ begin execute 'truncate events'; insert into _sonuc values ('T11', false, 'yapti'); exception when insufficient_privilege then insert into _sonuc values ('T11', true, 'izin yok'); end $$;
do $$ begin insert into events (owner_id, type) values ('10000000-0000-0000-0000-00000000000b','sahte'); insert into _sonuc values ('T12', false, 'yazdi'); exception when insufficient_privilege then insert into _sonuc values ('T12', true, 'izin yok'); end $$;
reset role;
set role anon;
do $$ begin perform kaynak_izi_oku(); insert into _sonuc values ('T13', false, 'cagirdi'); exception when insufficient_privilege then insert into _sonuc values ('T13', true, 'izin yok'); end $$;
reset role;
insert into _sonuc select 'T14', count(*) = 1 and bool_and(not ('payload' = any(attnames))), coalesce(string_agg(array_to_string(attnames, ','), ';'), 'yok') from pg_publication_tables where pubname='supabase_realtime' and tablename='events';
do $$ begin delete from events where type='app.komut'; insert into _sonuc values ('T15', false, 'silindi'); exception when others then insert into _sonuc values ('T15', true, sqlerrm); end $$;
insert into batches (id, owner_id, name, status) values ('30000000-0000-0000-0000-00000000000a','10000000-0000-0000-0000-00000000000a','GIZLIPARTI','awaiting_approval');
update batches set status = 'sending' where id = '30000000-0000-0000-0000-00000000000a';
update batches set name = 'baska ad' where id = '30000000-0000-0000-0000-00000000000a';
insert into _sonuc select 'T17', count(*) = 2 and bool_and(payload::text !~ 'GIZLIPARTI') and bool_or(payload->>'eski' = 'awaiting_approval' and payload->>'yeni' = 'sending'), coalesce(string_agg(payload::text, ';'),'') from events where type='is.durum';
set role authenticated; select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-00000000000a', false);
update batches set status = 'cancelled' where id = '30000000-0000-0000-0000-00000000000a';
create temp table _a as select kaynak_izi_oku(null, 200) as j;
reset role; select set_config('request.jwt.claim.sub','', false);
insert into _sonuc select 'T30', (select count(*) from events where type = 'app.yazim' and payload->>'tablo' = 'batches') = 0 and count(*) = 1, coalesce(string_agg(payload::text||' '||actor, ';'), 'yok') from events where type = 'is.durum' and payload->>'yeni' = 'cancelled' and actor = 'owner';
insert into _sonuc select 'T29', exists (select 1 from jsonb_array_elements(j->'satirlar') x where x->>'tur' = 'app.yazim' and x->>'tablo' = 'leads' and x->>'islem' = 'degistir' and x->'alan' = '["business_name", "score"]'::jsonb) and exists (select 1 from jsonb_array_elements(j->'satirlar') x where x->>'tur' = 'is.durum' and x->>'yeni' = 'cancelled') and j::text !~ '(GIZLI|DUZENLENDI|SAHTECEVAP|"payload"|"karakter"|"oturum")', left(j::text, 160) from _a;
insert into robot_hareket (id, zaman, robot, tur, sonuc, kaynak, etiket, sahip, pr, kanit_yolu) values (repeat('a',40), now() - interval '5 minutes', 'organizasyon', 'denetim', 'gecti', 'kayit', 'denetim_fis', 'recla', 116, '/robots/organizasyon/log');
insert into robot_hareket (id, zaman, robot, tur, sonuc, kaynak, etiket, sahip, ozet) values (repeat('b',40), now() - interval '4 minutes', 'sef', 'konusma', 'kaydedildi', 'konusma', 'konusma_karar', 'recla', 'GIZLIOZET serbest metin burada');
insert into robot_hareket_nabiz (tek, son_yazim, gelen, yeni, guncellenen, kaynaklar) values (true, now() - interval '3 minutes', 1, 1, 0, '{"ajan":{"durum":"okundu","kosan":3}}') on conflict (tek) do update set son_yazim = excluded.son_yazim, kaynaklar = excluded.kaynaklar;
insert into robot_hareket_sayac (birim, deger) values ('eylem', 1234), ('jeton', 987654321);
insert into robot_hareket_sayac_nabiz (tek, olcum_zamani, ilk_gun, durum) values (true, now() - interval '2 minutes', '2026-09-01', '{"oturum":"okundu"}');
insert into robot_hareket_anlik (tek, olcum_zamani, kosan, olculemedi, son60, kosan_sn, pencere_sn) values (true, now() - interval '1 minute', '{"alt_ajan":2,"surec":5}', '["sekme"]', '{"cagri":7}', 60, 60);
-- Ayar satırı: A = Recla'nın kendi hesabı (sahip 'recla'); C = müşteri portalı ('supervise'). B'nin adı "Recla" ama bağı YOK.
insert into app_robot_eslesme (owner_id, sahip) values ('10000000-0000-0000-0000-00000000000a', 'recla'), ('10000000-0000-0000-0000-00000000000c', 'supervise');
set role authenticated; select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-00000000000b', false);
create temp table _rb as select app_robot_hareket_oku() as j;
create temp table _hb as select recla_hesabi_mi() as r;
do $$ begin perform 1 from app_robot_eslesme; insert into _sonuc values ('T33', false, 'kiracı ayar tablosunu okudu'); exception when insufficient_privilege then insert into _sonuc values ('T33', true, 'okuma izni yok'); end $$;
do $$ begin insert into app_robot_eslesme (owner_id, sahip) values ('10000000-0000-0000-0000-00000000000b', 'recla'); insert into _sonuc values ('T36', false, 'kiracı kendini Recla defterine bağladı'); exception when insufficient_privilege then insert into _sonuc values ('T36', true, 'yazma izni yok'); end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-00000000000c', false);
create temp table _rc as select app_robot_hareket_oku() as j;
create temp table _hc as select recla_hesabi_mi() as r;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-00000000000a', false);
create temp table _ra as select app_robot_hareket_oku() as j;
create temp table _ha as select recla_hesabi_mi() as r;
create temp table _ka as select kaynak_izi_oku(null, 200) as j;
reset role; select set_config('request.jwt.claim.sub','', false);
insert into _sonuc select 'T31', (j->'sayac'->'birim'->>'eylem')::bigint = 1234 and (j->'sayac'->'birim'->>'jeton')::bigint = 987654321 and j->'sayac'->>'olcum_zamani' is not null
  and (j->'anlik'->>'kosan_toplam')::int = 7 and j->'anlik'->'kosan' = '{"alt_ajan":2,"surec":5}'::jsonb and j->'anlik'->'olculemedi' = '["sekme"]'::jsonb and (j->'anlik'->'son60'->>'cagri')::int = 7
  and (select array_agg(k order by k) from jsonb_object_keys(j->'sayac') k) = array['birim','olcum_zamani'] and (select array_agg(k order by k) from jsonb_object_keys(j->'anlik') k) = array['kosan','kosan_toplam','olculemedi','olcum_zamani','son60'], left(coalesce(j->'sayac', 'null')::text || ' ' || coalesce(j->'anlik', 'null')::text, 160) from _ra;
insert into _sonuc select 'T32', (j->>'eslesme')::boolean and not (j ? 'sayac') and not (j ? 'anlik'), left(j::text, 160) from _rc;
insert into _sonuc select 'T34', (select count(*) from events where type = 'ayar.robot_defteri' and owner_id = '10000000-0000-0000-0000-00000000000a' and actor = 'system' and payload = '{"islem":"ekle","sahip":"recla"}'::jsonb) = 1
  and (select count(*) from events where type = 'ayar.robot_defteri' and owner_id = '10000000-0000-0000-0000-00000000000b') = 0
  and exists (select 1 from _ka, jsonb_array_elements(j->'satirlar') x where x->>'tur' = 'ayar.robot_defteri' and x->>'islem' = 'ekle' and x->>'sahip' = 'recla'),
  (select coalesce(string_agg(owner_id::text || ' ' || payload::text, ';'), 'yok') from events where type = 'ayar.robot_defteri');
insert into _sonuc select 'T35', (select r from _ha) and not (select r from _hb) and not (select r from _hc), (select r from _ha)::text || ' ' || (select r from _hb)::text || ' ' || (select r from _hc)::text;
insert into _sonuc select 'T18', j = '{"surum":1,"eslesme":false}'::jsonb, j::text from _rb;
insert into _sonuc select 'T19', (j->>'eslesme')::boolean and jsonb_array_length(j->'satirlar') = 2 and (j->>'kosan')::int = 3 and j->>'son_yazim' is not null and j::text !~ '(GIZLIOZET|"pr"|"ozet"|"sahip"|musteri_adlari)', left(j::text, 160) from _ra;
set role anon;
do $$ begin perform app_robot_hareket_oku(); insert into _sonuc values ('T20', false, 'cagirdi'); exception when insufficient_privilege then insert into _sonuc values ('T20', true, 'izin yok'); end $$;
reset role;
-- ── E3 · sunucu yazım izi (§8): claude-proxy = API anahtarı (PostgREST service_role JWT) · n8n = JWT'siz doğrudan bağlantı ──
create temp table _e3_once as select coalesce(max(id), 0) as id from events;
grant select on _e3_once to authenticated;
select set_config('request.jwt.claims', '{"role":"service_role","iss":"supabase"}', false); set role service_role;
insert into leads (id, owner_id, business_name, email, phone) values ('60000000-0000-0000-0000-00000000000a','10000000-0000-0000-0000-00000000000a','GIZLIADAY','gizli@aday.com','+905551112233');
update leads set status = 'reached', email = 'yeni@gizli.com' where id = '60000000-0000-0000-0000-00000000000a';
update leads set updated_at = now() where id = '60000000-0000-0000-0000-00000000000a';
update owners set last_active_at = now() where id = '10000000-0000-0000-0000-00000000000a';
insert into wa_link_codes (code, owner_id) values ('GIZLIKOD123', '10000000-0000-0000-0000-00000000000a');
delete from leads where id = '60000000-0000-0000-0000-00000000000a';
insert into leads (id, owner_id, business_name) values ('60000000-0000-0000-0000-00000000000b','10000000-0000-0000-0000-00000000000b','BGIZLI');
insert into chat_messages (owner_id, session_id, role, content) values ('10000000-0000-0000-0000-00000000000a','20000000-0000-0000-0000-0000000000a2','assistant','sunucu cevabi');
insert into batches (id, owner_id, name, status) values ('30000000-0000-0000-0000-0000000000a2','10000000-0000-0000-0000-00000000000a','GIZLIPARTI2','draft');
reset role; select set_config('request.jwt.claims', '', false);
insert into messages (id, owner_id, direction, content) values ('70000000-0000-0000-0000-00000000000a','10000000-0000-0000-0000-00000000000a','out','GIZLIMESAJ');
insert into email_suppressions (email, reason) values ('sahipsiz@gizli.com', 'hard_bounce');
select set_config('request.jwt.claims', 'bozuk{"role":', false);
insert into messages (id, owner_id, direction, content) values ('70000000-0000-0000-0000-00000000000b','10000000-0000-0000-0000-00000000000a','in','GIZLIMESAJ2');
select set_config('request.jwt.claims', '', false);
-- Oturumlu (JWT) rpc'nin yazdığı, §1b'nin izlemediği tablo: yine izde (app.yazim, aktör owner).
create function _t44() returns void language sql security definer as $f$ insert into site_audits (owner_id, lead_id, status) values ('10000000-0000-0000-0000-00000000000a', '50000000-0000-0000-0000-00000000000a', 'ok') $f$;
grant execute on function _t44() to authenticated;
set role authenticated; select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-00000000000a', false);
select _t44();
create temp table _a3 as select kaynak_izi_oku(null, 200) as j;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-00000000000b', false);
create temp table _b3 as select kaynak_izi_oku(null, 200) as j, (select count(*) from events where owner_id is null) as sahipsiz;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-00000000000c', false);
create temp table _c3 as select kaynak_izi_oku(null, 200) as j, (select count(*) from events where owner_id is null) as sahipsiz;
reset role; select set_config('request.jwt.claim.sub','', false);
create temp table _e3 as select * from events where id > (select id from _e3_once);
insert into _sonuc select 'T37', count(*) = 3 and bool_and(actor = 'system' and owner_id = '10000000-0000-0000-0000-00000000000a' and payload->>'yol' = 'api' and payload->>'kim' = 'service_role')
  and bool_or(payload->>'islem' = 'ekle' and ref_id = '60000000-0000-0000-0000-00000000000a' and severity = 'info')
  and bool_or(payload->>'islem' = 'degistir' and payload->'alan' = '["email", "status"]'::jsonb)
  and bool_or(payload->>'islem' = 'sil' and severity = 'warn') and bool_and(payload::text !~ '(GIZLI|gizli@|5551112233|reached)'),
  coalesce(string_agg(payload::text || ' ' || severity, ';' order by id), 'yok') from _e3 where type = 'sunucu.yazim' and payload->>'tablo' = 'leads' and owner_id = '10000000-0000-0000-0000-00000000000a';
insert into _sonuc select 'T38', count(*) = 1 and bool_and(payload->>'yol' = 'dogrudan' and payload->>'kim' = 'postgres' and ref_id = '70000000-0000-0000-0000-00000000000a' and payload::text !~ 'GIZLI'),
  coalesce(string_agg(payload::text, ';'), 'yok') from _e3 where type = 'sunucu.yazim' and payload->>'tablo' = 'messages' and ref_id = '70000000-0000-0000-0000-00000000000a';
insert into _sonuc select 'T39', count(*) = 1 and bool_and(ref_id is null and payload::text !~ 'GIZLIKOD' and payload->>'yol' = 'api'),
  coalesce(string_agg(payload::text, ';'), 'yok') from _e3 where type = 'sunucu.yazim' and payload->>'tablo' = 'wa_link_codes';
insert into _sonuc select 'T40', (select count(*) from _e3 where type = 'sunucu.yazim' and owner_id is null and payload->>'tablo' = 'email_suppressions' and payload::text !~ 'gizli') = 1
  and exists (select 1 from _a3, jsonb_array_elements(j->'satirlar') x where x->>'tur' = 'sunucu.yazim' and x->>'tablo' = 'email_suppressions')
  and not exists (select 1 from _b3, jsonb_array_elements(j->'satirlar') x where x->>'tablo' = 'email_suppressions') and (select sahipsiz from _b3) = 0
  and not exists (select 1 from _c3, jsonb_array_elements(j->'satirlar') x where x->>'tablo' = 'email_suppressions') and (select sahipsiz from _c3) = 0,
  'sahipsiz iz: Recla hesabı ' || (select count(*) from _a3, jsonb_array_elements(j->'satirlar') x where x->>'tablo' = 'email_suppressions')::text || ' · B ' || (select sahipsiz from _b3)::text || ' · C ' || (select sahipsiz from _c3)::text;
insert into _sonuc select 'T41', (select count(*) from _e3 where ref_id = '60000000-0000-0000-0000-00000000000b' and owner_id = '10000000-0000-0000-0000-00000000000b') = 1
  and not exists (select 1 from _a3, jsonb_array_elements(j->'satirlar') x where x->>'ref' = '60000000-0000-0000-0000-00000000000b')
  and exists (select 1 from _b3, jsonb_array_elements(j->'satirlar') x where x->>'ref' = '60000000-0000-0000-0000-00000000000b' and x->>'yol' = 'api'),
  (select count(*) from _a3, jsonb_array_elements(j->'satirlar') x where x->>'ref' = '60000000-0000-0000-0000-00000000000b')::text || ' A''da B izi';
insert into _sonuc select 'T42', count(*) = 1 and bool_and(payload->>'yol' = 'dogrudan'), coalesce(string_agg(payload::text, ';'), 'yazım durdu ya da izsiz') from _e3 where type = 'sunucu.yazim' and ref_id = '70000000-0000-0000-0000-00000000000b';
insert into _sonuc select 'T43', count(*) = 1 and bool_and(severity = 'debug' and payload->'alan' = '["last_active_at"]'::jsonb), coalesce(string_agg(payload::text || ' ' || severity, ';'), 'yok') from _e3 where type = 'sunucu.yazim' and payload->>'tablo' = 'owners';
insert into _sonuc select 'T44', count(*) = 1 and bool_and(type = 'app.yazim' and actor = 'owner' and owner_id = '10000000-0000-0000-0000-00000000000a' and payload->>'islem' = 'ekle' and not (payload ? 'yol')), coalesce(string_agg(type || ' ' || payload::text, ';'), 'yok') from _e3 where payload->>'tablo' = 'site_audits';
insert into _sonuc select 'T45', (select count(*) from _e3 where type = 'sunucu.yazim' and payload->>'tablo' in ('chat_messages', 'batches')) = 0
  and (select count(*) from _e3 where type = 'app.cevap') = 1 and (select count(*) from _e3 where type = 'is.durum' and ref_id = '30000000-0000-0000-0000-0000000000a2') = 1
  and (select count(*) from _e3 where type = 'sunucu.yazim' and payload->>'tablo' = 'leads' and payload->'alan' = '[]'::jsonb) = 0,
  (select coalesce(string_agg(type || ' ' || coalesce(payload->>'tablo', ''), ';'), 'yok') from _e3 where payload->>'tablo' in ('chat_messages', 'batches') or type in ('app.cevap', 'is.durum'));
insert into _sonuc select 'T46', count(*) = 19 and bool_and(t.tgtype & 28 = 28 and t.tgenabled = 'O'), count(*)::text || ' tablo: ' || string_agg(t.tgrelid::regclass::text, ',' order by 1) from pg_trigger t where t.tgname = 'sunucu_yazim_izi_trg';
insert into _sonuc select 'T47', exists (select 1 from _a3, jsonb_array_elements(j->'satirlar') x where x->>'tur' = 'sunucu.yazim' and x->>'tablo' = 'leads' and x->>'islem' = 'degistir' and x->'alan' = '["email", "status"]'::jsonb and x->>'yol' = 'api' and x->>'kim' = 'service_role')
  and (select j::text from _a3) !~ '(GIZLI|gizli@|5551112233|"payload"|reached|sahipsiz@)', left((select j::text from _a3), 160);
-- Kaskad: sunucu adayı silince ona bağlı site denetimi (lead_id "on delete cascade") ayrıca izlenmez; asıl hareket (aday silindi) izde.
create temp table _e3b_once as select coalesce(max(id), 0) as id from events;
select set_config('request.jwt.claims', '{"role":"service_role"}', false); set role service_role;
delete from leads where id = '50000000-0000-0000-0000-00000000000a';
reset role; select set_config('request.jwt.claims', '', false);
insert into _sonuc select 'T48', count(*) filter (where payload->>'tablo' = 'leads' and payload->>'islem' = 'sil') = 1 and count(*) filter (where payload->>'tablo' = 'site_audits') = 0
  and (select count(*) from site_audits where lead_id = '50000000-0000-0000-0000-00000000000a') = 0,
  coalesce(string_agg(payload::text, ';'), 'yok') from events where id > (select id from _e3b_once) and type = 'sunucu.yazim';
do $$ begin delete from owners where id='10000000-0000-0000-0000-00000000000b'; insert into _sonuc select 'T16', count(*) = 0, count(*)::text || ' satir kaldi' from events where owner_id='10000000-0000-0000-0000-00000000000b'; exception when others then insert into _sonuc values ('T16', false, sqlerrm); end $$;
\\pset format unaligned
\\pset tuples_only on
select case when gecti then 'GECTI' else 'KALDI' end || '|' || ad || '|' || coalesce(replace(left(not_,160), E'\\n', ' '),'') from _sonuc order by ad;
`;
const T_AD = {
  T01: 'komut izi (komut + cevap)', T02: 'içerik kopyalanmadı', T03: 'araç sayısı', T04: 'oturum silindi, mesajlar gitti',
  T05: 'komut izi silmeden sonra duruyor', T06: 'silme izi (mesaj 2, aktör owner)', T07: 'B okuyucudan yalnız kendi satırı',
  T08: 'payload okuyucudan çıkmıyor', T09: 'B, A\'nın satırını göremez (RLS)', T10: 'anon events okuyamaz',
  T11: 'authenticated truncate yapamaz', T12: 'authenticated events yazamaz', T13: 'anon okuyucuyu çağıramaz',
  T14: 'events yayında, payload yayında değil', T15: 'events silinemez (ekle-yalnız)', T16: 'KVKK: sahip silinir, izi kaskadla gider',
  T17: 'iş durumu: oluşma + değişim, ad kopyalanmaz', T18: 'eşlemesiz hesap robot defterini görmez',
  T19: 'eşlenmiş hesap: satır var, serbest alan yok', T20: 'anon robot okuyucusunu çağıramaz',
  T21: '/app tablo yazımı (JWT): ekle · değiştir (sütun adlarıyla) · sil', T22: 'tablo yazımında değer kopyalanmaz',
  T23: 'sahibin elle yazdığı asistan satırı "Recla" görünmez (R8)', T24: 'tek mesaj silme iz bırakır (R9)',
  T25: 'mesaj düzenleme iz bırakır, metin kopyalanmaz (R9)', T26: 'oturum silme kaskadı mesaj başına iz yazmaz',
  T27: 'sunucu yazımı (auth.uid() boş) app.yazim üretmez', T28: 'başka tetiğin yazımı ayrıca izlenmez', T29: 'okuyucu kapalı alanları döner (tablo · alan · yeni), değer yok',
  T30: 'parti durumu (JWT) is.durum ile, çift iz yok',
  T31: 'Recla hesabı (ayar satırı recla): sayaç + anlık, yalnız kapalı alanlar', T32: 'müşteri portalı eşlemesi (supervise) sayaç/anlık görmez',
  T33: 'kiracı ayar tablosunu okuyamaz', T36: 'kiracı kendini Recla defterine bağlayamaz', T34: 'bağlama izde (ayar.robot_defteri), okuyucuda kapalı alanla',
  T35: 'recla_hesabi_mi: yalnız ayar satırı recla olan hesap (adı "Recla" olan B değil)',
  T37: 'sunucu (API anahtarı) yazımı: ekle · değiştir (sütun adı) · sil izde, kim service_role, değer yok',
  T38: 'akış (doğrudan bağlantı) yazımı izde: yol dogrudan, kim oturum rolü', T39: 'bağlama kodu (sır anahtar) ize yazılmaz',
  T40: 'sahipsiz sunucu izi yalnız Recla hesabında (B ve C görmez)', T41: 'B\'nin sunucu izi A\'da görünmez, B\'de görünür',
  T42: 'bozuk JWT ayarı yazımı durdurmaz, iz yine yazılır', T43: 'etkinlik yoklaması (last_active_at) debug',
  T44: 'oturumlu rpc\'nin yazdığı izlenmeyen tablo yine izde (app.yazim)', T45: 'çift iz yok (sohbet · parti) · değişmeyen satır izsiz',
  T46: '19 tablonun 19\'unda ekle/değiştir/sil tetiği açık', T47: 'okuyucu: sunucu izi kapalı alanlarla, değer yok',
  T48: 'kaskad silme ayrıca izlenmez (aday silindi izde, bağlı denetim satırı değil)',
};

const ARAC = ['initdb', 'pg_ctl', 'psql'].every((a) => spawnSync('which', [a]).status === 0);
const PG = { hazir: false, sebep: ARAC ? null : 'yerel PostgreSQL yok (initdb/pg_ctl/psql)' };
function pgKur() {
  if (PG.hazir || PG.sebep) return;
  try { pgKurIc(); } catch (e) { PG.sebep = 'yerel PostgreSQL kurulamadı: ' + String(e.message || e).slice(0, 300); }
}
function pgKurIc() {
  const env = { ...process.env, LC_ALL: 'en_US.UTF-8', LANG: 'en_US.UTF-8' };
  PG.dir = mkdtempSync(path.join(tmpdir(), 'aki-pg-'));
  PG.port = 41000 + Math.floor(Math.random() * 9000);
  let r = spawnSync('initdb', ['-D', path.join(PG.dir, 'd'), '-U', 'postgres', '--auth=trust', '-E', 'UTF8', '--locale=en_US.UTF-8'], { env, encoding: 'utf8' });
  if (r.status) { PG.sebep = 'initdb: ' + r.stderr.slice(0, 200); return; }
  r = spawnSync('pg_ctl', ['-D', path.join(PG.dir, 'd'), '-l', path.join(PG.dir, 'log'), '-w', '-o',
    `-p ${PG.port} -c listen_addresses=127.0.0.1 -c unix_socket_directories= -c fsync=off`, 'start'], { env, encoding: 'utf8' });
  if (r.status) { PG.sebep = 'pg_ctl: ' + (r.stderr || r.stdout).slice(0, 200); return; }
  PG.env = env;
  const kur = [
    'create database aki_taban;',
  ];
  psql('postgres', kur.join('\n'));
  psql('aki_taban', oku('supabase/tests/00_supabase_shim.sql'), true);
  psql('aki_taban', `alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
alter default privileges in schema public grant all on functions to anon, authenticated, service_role;
alter default privileges in schema public grant all on sequences to anon, authenticated, service_role;`, true);
  // Taban: 0090'dan ÖNCE gelen göçlerin HEPSİ, dosya adı sırasıyla (origin/main'den gelen 0089 dahil). Sonrakiler (0091…) tabana girmez.
  PG.taban = TABAN_GOC;
  for (const f of PG.taban) psql('aki_taban', oku('supabase/migrations/' + f), true, f);
  psql('aki_taban', 'create publication supabase_realtime;', true);
  PG.hazir = true;
}
function psql(db, sql, durdur = false, ad = '') {
  const r = spawnSync('psql', ['-h', '127.0.0.1', '-p', String(PG.port), '-U', 'postgres', '-d', db, '-q', '-v', `ON_ERROR_STOP=${durdur ? 1 : 0}`, '-f', '-'],
    { input: sql, env: PG.env, encoding: 'utf8', maxBuffer: 64 << 20 });
  if (durdur && r.status) throw new Error(`psql ${ad || db}: ${r.stderr.slice(0, 400)}`);
  return r;
}
function sorgu(db, sql) {
  const r = spawnSync('psql', ['-h', '127.0.0.1', '-p', String(PG.port), '-U', 'postgres', '-d', db, '-Atq', '-v', 'ON_ERROR_STOP=1', '-c', sql],
    { env: PG.env, encoding: 'utf8' });
  if (r.status) throw new Error(`psql ${db}: ${r.stderr.slice(0, 300)}`);
  return r.stdout.trim();
}
let sayac = 0;
function sina(gocMetni) {
  pgKur();
  const db = 'aki_' + (++sayac);
  psql('postgres', `create database ${db} template aki_taban;`, true);
  psql(db, gocMetni, true, '0090');
  const r = psql(db, SINA);
  const s = {};
  for (const l of r.stdout.split('\n')) { const m = l.match(/^(GECTI|KALDI)\|(T\d\d)\|(.*)$/); if (m) s[m[2]] = { gecti: m[1] === 'GECTI', not: m[3] }; }
  psql('postgres', `drop database ${db};`);
  return s;
}
after(() => {
  if (PG.dir) {
    spawnSync('pg_ctl', ['-D', path.join(PG.dir, 'd'), '-m', 'immediate', 'stop'], { env: PG.env });
    rmSync(PG.dir, { recursive: true, force: true });
  }
});
const pgAtla = () => (pgKur(), PG.sebep || false);

test('K2 · K5 · göç 0090 yerelde (shim + 0001…0089 + 0090): T01-T30 yeşil', { skip: pgAtla() }, () => {
  const s = sina(GOC);
  const eksik = Object.keys(T_AD).filter((t) => !s[t]);
  assert.deepEqual(eksik, [], 'sonucu okunmayan denetim');
  const kalan = Object.keys(T_AD).filter((t) => !s[t].gecti).map((t) => `${t} ${T_AD[t]}: ${s[t].not}`);
  assert.deepEqual(kalan, []);
  // Aynı dosya ikinci kez koşunca bozulmaz (geri alınabilir, yeniden koşulabilir).
  assert.equal(psql('postgres', 'create database aki_iki template aki_taban;').status, 0);
  psql('aki_iki', GOC, true, '0090 ×1'); psql('aki_iki', GOC, true, '0090 ×2');
  psql('postgres', 'drop database aki_iki;');
});

test('E1 · sıra: 0090 origin/main\'in 0089 dahil bütün göçlerinden SONRA tek başına temiz koşar · numara tek · taban canlının bugünkü hâli', { skip: pgAtla() }, () => {
  assert.deepEqual(GOCLER.filter((f) => f.startsWith('0090')), [path.basename(GOC_AD)], '0090 numarası tek değil');
  assert.ok(PG.taban.includes('0089_robot_hareket_sayac.sql'), '0089 (main f497735, canlıda) tabanda yok');
  assert.deepEqual(PG.taban, GOCLER.filter((f) => f < path.basename(GOC_AD)), 'taban 0090\'dan önceki göçlerin tamamı değil');
  assert.ok(PG.taban.every((f, i) => i === 0 || PG.taban[i - 1] < f), 'taban sırasız');
  // Taban = canlının 29 Eyl hâli: 0089'un nesneleri var, 0090'ınkiler yok.
  assert.equal(sorgu('aki_taban', "select (to_regclass('public.robot_hareket_sayac') is not null)::text || ' ' || (to_regclass('public.app_robot_eslesme') is null)::text || ' ' || (to_regprocedure('public.kaynak_izi_oku(bigint,integer)') is null)::text"), 'true true true');
  // 0090 tek dosya olarak, hata durdurmalı, iki kez: temiz.
  assert.equal(psql('postgres', 'create database aki_e1 template aki_taban;').status, 0);
  psql('aki_e1', GOC, true, '0090 ×1'); psql('aki_e1', GOC, true, '0090 ×2');
  assert.equal(sorgu('aki_e1', "select (to_regclass('public.app_robot_eslesme') is not null)::text || ' ' || (to_regprocedure('public.kaynak_izi_oku(bigint,integer)') is not null)::text"), 'true true');
  psql('postgres', 'drop database aki_e1;');
  // Kırmızı: 0089 yoksa (sayaç okuyucusu yok) 0090 yarım kalmaz, DURUR: bağımlılık açık.
  assert.equal(psql('postgres', 'create database aki_e1k template aki_taban;').status, 0);
  psql('aki_e1k', 'drop function robot_hareket_sayac_oku();', true);
  const k = psql('aki_e1k', GOC, false);
  assert.match(k.stderr, /robot_hareket_sayac_oku/, '0089 yokken 0090 hatasız koştu');
  psql('postgres', 'drop database aki_e1k;');
});

const MUTASYON = [
  ['K2 · definer + süzgeçsiz kaynak_izi_oku: B, A\'nın izini görür', ['T07'], (g) => g
    .replace(/(create or replace function kaynak_izi_oku[\s\S]*?)security invoker/, '$1security definer')
    .replace("where (e.owner_id = a.sahip or (a.recla and e.owner_id is null and e.type = 'sunucu.yazim'))\n       and (p_once", 'where (p_once')],
  ['K2 · süzgeçsiz robot okuyucusu: eşlemesiz hesap Recla defterini görür', ['T18'], (g) => g
    .replace('from app_robot_eslesme e where e.owner_id = current_owner_id()', "from app_robot_eslesme e where e.sahip = 'recla'")],
  ['K3 · robot okuyucusu tüm cevabı taşır: ozet · pr · sahip sızar', ['T19'], (g) => g
    .replace("else jsonb_build_object(\n      'surum', 1,\n      'eslesme', true,", "else (select j from h) || jsonb_build_object(\n      'surum', 1,\n      'eslesme', true,")],
  ['K5 · T2 içerik kopyası: komut metni events\'e yazılır', ['T02'], (g) => g
    .replace("'oturum',   new.session_id,", "'oturum',   new.session_id, 'metin', new.content,")],
  ['K5 · T10/T11 yetki temizliği yok', ['T10', 'T11'], (g) => g
    .replace('revoke all on table events from anon;', '')
    .replace('revoke insert, update, delete, truncate, references, trigger on table events from authenticated;', '')],
  ['K5 · T15 ekle-yalnız tetik düşerse iz silinebilir', ['T15'], (g) => g + '\ndrop trigger if exists events_append_only_trg on events;\n'],
  ['K5 · T16 silme izi sahibi silinmişken yazarsa KVKK silmesi durur', ['T16'], (g) => g
    .replace('  if exists (select 1 from owners o where o.id = old.owner_id) then\n', '  if true then\n')],
  ['R8 · aktör role alanından: sahibin elle yazdığı asistan satırı "Recla cevap yazdı" olur', ['T23'], (g) => g
    .replace('  if auth.uid() is not null then\n    -- Kullanıcı oturumuyla', '  if false then\n    -- Kullanıcı oturumuyla')],
  ['R9 · chat_messages iki tetik listesinden de düşerse tek mesaj silme/düzenleme izsiz', ['T24', 'T25'], (g) => g
    .replace("      ('chat_messages',    'update or delete')) x(tablo, islem)", "      ('chat_messages_yok', 'update or delete')) x(tablo, islem)")
    .replace("      'chat_sessions', 'chat_messages',\n      -- yalnız sunucunun yazdığı", "      'chat_sessions',\n      -- yalnız sunucunun yazdığı")],
  ['R5 · silme izi başka kiracının satırını da sayar', ['T06'], (g) => g
    .replace('m.session_id = old.id and m.owner_id = old.owner_id', 'm.session_id = old.id')],
  ['kaskad süzgeci yoksa oturum silme mesaj başına iz yazar (B de A\'nın silmesini kendi izinde görür)', ['T26', 'T07'], (g) => g
    .replace("c.contype = 'f' and c.confdeltype = 'c'", "c.contype = 'f' and c.confdeltype = 'x'")],
  ['tetik derinliği süzgeci yoksa başka tetiğin yazımı da izlenir', ['T28'], (g) => g
    .replace('  if pg_trigger_depth() > 1 then return null; end if;', '')],
  ['tablo yazımında değer kopyası', ['T22'], (g) => g
    .replace("jsonb_build_object('tablo', tg_table_name,", "jsonb_build_object('deger', v_satir, 'tablo', tg_table_name,")],
  ['sunucu yazımı da app.yazim olur (kapsam yalan)', ['T27'], (g) => g
    .replace('  if auth.uid() is null then return null; end if;          -- sunucu yazımı', '  -- sunucu yazımı')],
  ['E2 · sayaç/anlık sahip süzgeçsiz: müşteri portalı Recla\'nın bütün sayacını görür', ['T32'], (g) => g
    .replace("sy as (select robot_hareket_sayac_oku() as j where (select sahip from es) = 'recla'),", 'sy as (select robot_hareket_sayac_oku() as j),')
    .replace("an as (select robot_hareket_anlik_oku() as j where (select sahip from es) = 'recla')", 'an as (select robot_hareket_anlik_oku() as j)')],
  ['E2 · recla_hesabi_mi hesap süzgeçsiz: her bağlı hesap Recla sayılır', ['T35'], (g) => g
    .replace("where x.owner_id = current_owner_id() and x.sahip = 'recla'", "where x.sahip = 'recla'")],
  ['E2 · ayar tablosu kiracıya açık: kiracı kendini bağlar', ['T33', 'T36'], (g) => g
    .replace('alter table app_robot_eslesme enable row level security;', '')
    .replace('revoke all on table app_robot_eslesme from public, anon, authenticated;', 'grant select, insert on table app_robot_eslesme to authenticated;')],
  ['E2 · bağlama izsiz', ['T34'], (g) => g
    .replace("      perform log_event(new.owner_id, 'ayar.robot_defteri', null,", "      perform 1; perform format('%s', new.owner_id, 'ayar.robot_defteri', null,")],
  ['E3 · kırmızı: tetiksiz tabloya yazım izsiz kalır (wa_link_codes listeden düşer)', ['T39', 'T46'], (g) => g
    .replace("'site_audits', 'wa_link_codes', 'email_suppressions',", "'site_audits', 'email_suppressions',")],
  ['E3 · kırmızı: aday tablosu sunucu tetiğinden düşer', ['T37', 'T46'], (g) => g
    .replace("'owners', 'owner_compliance', 'channels', 'leads', 'messages',", "'owners', 'owner_compliance', 'channels', 'messages',")],
  ['E3 · kırmızı: başka hesabın izi görünür (sahipsiz iz herkese)', ['T40'], (g) => g
    .replace("using (owner_id is null and type = 'sunucu.yazim' and recla_hesabi_mi());", "using (owner_id is null and type = 'sunucu.yazim');")
    .replace("where (e.owner_id = a.sahip or (a.recla and e.owner_id is null and e.type = 'sunucu.yazim'))", "where (e.owner_id = a.sahip or (e.owner_id is null and e.type = 'sunucu.yazim'))")],
  ['E3 · kırmızı: maskesiz alan (satırın değeri ize kopyalanır)', ['T37'], (g) => g
    .replace("                       'yol', v_yol)", "                       'yol', v_yol, 'deger', v_satir)")],
  ['E3 · kırmızı: okuyucu sunucu izinin ham payload\'ını döner', ['T47'], (g) => g
    .replace("                  'kim', case when e.type = 'sunucu.yazim' then e.payload->>'kim' end))",
             "                  'kim', case when e.type = 'sunucu.yazim' then e.payload->>'kim' end, 'payload', e.payload))")],
  ['E3 · kırmızı: sır anahtar ize yazılır (bağlama kodu)', ['T39'], (g) => g
    .replace("      || case when v_kim is not null then jsonb_build_object('kim', v_kim) else '{}'::jsonb end",
             "      || case when v_kim is not null then jsonb_build_object('kim', v_kim) else '{}'::jsonb end || jsonb_strip_nulls(jsonb_build_object('kod', v_satir->>'code'))")],
  ['E3 · kırmızı: çift iz (sohbet · parti §1-§3 süzgeci yok)', ['T45'], (g) => g
    .replace("  if (tg_table_name = 'chat_messages' and tg_op = 'INSERT') or (tg_table_name = 'chat_sessions' and tg_op = 'DELETE')\n     or (tg_table_name = 'batches' and tg_op = 'INSERT') then",
             "  if false then")],
  ['E3 · kırmızı: tetik derinliği süzgeci yok (başka tetiğin yazımı da izlenir)', ['T43'], (g) => g
    .replace("  if pg_trigger_depth() > 1 then return null; end if;      -- başka tetiğin yazımı: asıl hareket zaten izde\n  if (tg_table_name", "  if (tg_table_name")],
  ['E3 · kırmızı: JWT metni jsonb\'ye çevrilir (bozuk ayar yazımı durdurur)', ['T42'], (g) => g
    .replace("substring(coalesce(current_setting('request.jwt.claims', true), '') from '\"role\"\\s*:\\s*\"([a-z_]{1,40})\"')",
             "(nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'role')")],
  ['E3 · kırmızı: sahip silinirken iz yazılır (KVKK silmesi durur)', ['T16'], (g) => g
    .replace("  if v_sahip is not null and not exists (select 1 from owners o where o.id = v_sahip) then\n    return null;                                            -- sahip silinirken",
             "  if false then\n    return null;                                            -- sahip silinirken")],
  ['E3 · kırmızı: kaskad süzgeci yok (bağlı satırın silinmesi de izlenir)', ['T48'], (g) => g
    .replace("               where c.conrelid = tg_relid and c.contype = 'f' and c.confdeltype = 'c' and cardinality(c.conkey) = 1\n    loop\n      if v_satir->>fk.col is not null then\n        execute format('select exists (select 1 from %s where %I = ($1)::%s)', fk.ebeveyn, fk.ecol, fk.tip)\n           into v_var using v_satir->>fk.col;\n        if not v_var then return null; end if;\n      end if;\n    end loop;\n  end if;\n\n  if tg_op = 'UPDATE' then\n    select coalesce(array_agg(y.k order by y.k), '{}') into v_alan\n      from jsonb_each(v_satir) y(k, v)\n     where v_eski->y.k is distinct from y.v\n       and y.k <> 'updated_at'\n       and not (tg_table_name = 'batches' and y.k = 'status');   -- durum değişimi §3'te (eski · yeni ile)\n    for fk",
             "               where c.conrelid = tg_relid and c.contype = 'f' and c.confdeltype = 'x' and cardinality(c.conkey) = 1\n    loop\n      if v_satir->>fk.col is not null then\n        execute format('select exists (select 1 from %s where %I = ($1)::%s)', fk.ebeveyn, fk.ecol, fk.tip)\n           into v_var using v_satir->>fk.col;\n        if not v_var then return null; end if;\n      end if;\n    end loop;\n  end if;\n\n  if tg_op = 'UPDATE' then\n    select coalesce(array_agg(y.k order by y.k), '{}') into v_alan\n      from jsonb_each(v_satir) y(k, v)\n     where v_eski->y.k is distinct from y.v\n       and y.k <> 'updated_at'\n       and not (tg_table_name = 'batches' and y.k = 'status');   -- durum değişimi §3'te (eski · yeni ile)\n    for fk")],
  ['E3 · kırmızı: oturumlu yazım iki tetikte birden izlenir', ['T21'], (g) => g
    .replace("  if v_uid is not null and exists (select 1 from pg_trigger t where t.tgrelid = tg_relid and t.tgname = 'app_yazim_izi_trg'", "  if v_uid is not null and false and exists (select 1 from pg_trigger t where t.tgrelid = tg_relid and t.tgname = 'app_yazim_izi_trg'")],
  ['parti durumu iki kez izlenir', ['T30'], (g) => g
    .replace("       and not (tg_table_name = 'batches' and y.k = 'status');", ';')],
];
for (const [ad, beklenen, mut] of MUTASYON) {
  test(`kırmızı: ${ad} → ${beklenen.join(' + ')} KALDI`, { skip: pgAtla() }, () => {
    const g = mut(GOC);
    assert.notEqual(g, GOC, 'mutasyon uygulanamadı (göç metni değişmiş)');
    const s = sina(g);
    for (const t of beklenen) assert.equal(s[t]?.gecti, false, `${t} ${T_AD[t]} mutasyonda GEÇTİ: denetim yakalamıyor (${s[t]?.not})`);
  });
}

test('K5 · göç metni: içerik kopyası 0 · SECURITY INVOKER okuyucu · anon/TRUNCATE kapanır · eşleme satırı yazılmaz · uygulanmadı notu', () => {
  assert.ok(/TASLAK · UYGULANMADI/.test(GOC));
  assert.ok(!/new\.content\s*[,)]/.test(GOC.replace(/char_length\(new\.content\)/g, '')), 'komut metni kopyalanıyor');
  assert.ok(/create or replace function kaynak_izi_oku[\s\S]*?security invoker[\s\S]*?where e\.owner_id = a\.sahip/.test(GOC));
  assert.ok(!/'payload'/.test(GOC.slice(GOC.indexOf('create or replace function kaynak_izi_oku'))), 'okuyucu payload döndürüyor');
  assert.ok(GOC.includes('revoke all on table events from anon;'));
  assert.ok(GOC.includes('revoke insert, update, delete, truncate, references, trigger on table events from authenticated;'));
  assert.ok(!/insert into app_robot_eslesme/i.test(GOC.replace(/^--.*$/gm, '')), 'eşleme satırı göçte yazılıyor (KARAR-f şefte)');
  assert.ok(/add table public\.events \(id, owner_id, type, actor, severity, created_at\)/.test(GOC), 'yayın sütun listesi');
});
