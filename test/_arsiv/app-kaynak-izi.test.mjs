// /app AKTİF İŞLER + KAYNAK İZİ (29 Eyl 2026) · sözleşme §5 kırmızı örnekleri K1-K5.
//
// Neden (kullanıcı 29 Eyl 18:0x, birebir): "the run keyboard u recla.app/app in icine tasiyoruz e o zaman orada bu isleri nasil
// yurutucem auditable yapmamassin" · "LOG everything - every action auditable."
// Ders: a0GjG6td kareler-ocr.jsonl:7568 "Log everything - every action auditable" · XJUqWH34 ASR:80 "Lying is never allowed."
//
// Her kırmızı örnek bu dosyanın İÇİNDE mutasyonla sınanır: aynı denetim mutasyonlu kopyada KALDI demek zorunda, yoksa denetim
// hiçbir şeyi yakalamıyordur. Göç denetimleri (K2 · K5) yerel PostgreSQL ister (initdb/pg_ctl/psql); yoksa o bölüm "atlandı"
// diye görünür, sessizce geçmez.
import { kurucuAyikla } from './_kurucu-bekliyor.mjs';   // KA22 · DKS §AN3
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, mkdtempSync, rmSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { stripTypeScriptTypes } from 'node:module';
import { k22Eski, k22Yeni } from './_ka22.mjs';

const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const oku = (f) => readFileSync(path.join(KOK, k22Yeni(f)), 'utf8');
const APP = oku('app/uygulama/index.html');
const GOC_AD = 'supabase/migrations/0090_app_kaynak_izi.sql';
const GOC = oku(GOC_AD);
const GOCLER = readdirSync(path.join(KOK, k22Yeni('supabase/migrations'))).filter((f) => f.endsWith('.sql')).sort();
// Canlıda 0090'dan SONRA numaralı ama ondan ÖNCE uygulanmış göçler (denetçi 3 Eki raporu :7 "0091 canlıda, 0093 canlıda, 0092
// canlıda değil"). Taban canlının BUGÜNKÜ hâli: 0090'dan önceki hepsi + bunlar. Canlıda olmayan sonrakiler (0092) 0090'dan sonra koşar.
const CANLI_SONRA = ['0091_robot_canli_nabiz.sql', '0093_gorunum_security_invoker.sql'];
const TABAN_GOC = GOCLER.filter((f) => f < path.basename(GOC_AD) || CANLI_SONRA.includes(f));
const SONRA_GOC = GOCLER.filter((f) => f > path.basename(GOC_AD) && !CANLI_SONRA.includes(f));

function blok(metin, id) {
  const i = metin.indexOf(`<script id="${id}">`);
  assert.ok(i >= 0, `${id} yok`);
  return metin.slice(metin.indexOf('>', i) + 1, metin.indexOf('</script>', i));
}
const MODUL = blok(APP, 'v2-kaynak-izi-js');
const CSS_BAS = APP.indexOf('#dz-side-sessions p{margin:0;padding:6px 12px');   // tek tam: yorum süzgeci tarihli CSS yorumunu kırptı; bölümün ilk kuralı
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
    partiler: [{ status: 'sending', created_at: once(9), approved_at: once(1) }, { status: 'awaiting_approval', created_at: once(5) },
               { status: 'sending', created_at: once(90), approved_at: once(45) }],        // 45 dk önce onaylanmış, hâlâ 'sending'
    onaylar: [{ created_at: once(6) }],
    kuyruk: [{ text: 'ali@ornek.com adresine yaz <b>x</b>' }],
  };
  const m = ki.aktifModel(v, SIMDI);
  const ham = ki.aktifHtml(m, SIMDI), h = duz(ham);
  const bekle = (kosul, ad) => { if (!kosul) ihlal.push(ad); };
  bekle(m.satir.filter((s) => s.durum === 'Recla çalışıyor').length === 1, 'çalışan oturum 1 değil (s1)');
  bekle(h.includes('Kuaför listesiRecla çalışıyor · başladı 4 dk önce'), 'çalışan oturum satırı');
  // 'sending' + onay 1 dk önce → gönderiyor; zaman etiketi alanın adıyla ("onaylandı"), "son hareket" değil. 45 dk önce onaylanıp
  // hâlâ 'sending' olan parti gencin arkasına gizlenmez: ayrı satır, "ilerleme ölçülmüyor".
  bekle(h.includes('1 parti gönderim durumundaRecla gönderiyor · onaylandı 1 dk önce'), 'gönderim satırı (approved_at, "onaylandı")');
  bekle(h.includes('1 parti gönderim durumundagönderim bitmedi · ilerleme ████ ölçülmüyor · onaylandı 45 dk önce'), 'eski sending partisi gencin arkasına gizlendi: ' + h);
  bekle(h.includes('1 parti onay bekliyorSeni bekliyor · oluştu 5 dk önce'), 'bekleyen zamanı created_at ("oluştu")');
  bekle(h.includes('1 onay kaydı bekliyorSeni bekliyor · oluştu 6 dk önce'), 'iki kaynak ayrı satır');
  // 10 dk sınırı: yalnız eski 'sending' parti varsa "Recla gönderiyor" DENMEZ (sahte canlılık; doğrulayıcı 29 Eyl).
  const eski = duz(ki.aktifHtml(ki.aktifModel({ partiler: [{ status: 'sending', created_at: once(90), approved_at: once(45) }] }, SIMDI), SIMDI));
  bekle(!eski.includes('Recla gönderiyor') && !eski.includes('Recla çalışıyor') && eski.includes('1 parti gönderim durumundagönderim bitmedi · ilerleme ████ ölçülmüyor · onaylandı 45 dk önce'),
    'eski sending partisi "gönderiyor" dedi: ' + eski);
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
  // Kırmızı (2. tur): 'sending' için 10 dk sınırı kalkarsa 45 dk'lık parti "Recla gönderiyor" der → yakalanır.
  const f13 = MODUL.replace("simdi - Date.parse(z.t) <= CALISIR_MS; };", "true; };");
  assert.notEqual(f13, MODUL); assert.ok(aktifDenetim(yukle(f13)).length, 'sending 10 dk sınırı kalkınca yakalanmadı');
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
  assert.ok(h.includes('mesaj gönderimisen ya da Recla · 9 gönderildi · saatlik toplam · çizelge kaydı↗'), 'çizelge gönderim satırı KİM (kimin onayladığı saatlik toplamda yok)');
  assert.ok(h.includes('müşteri adayı kaydısen ya da Recla · 4 aday eklendi · saatlik toplam'), 'çizelge aday satırı KİM');
  assert.ok(h.includes('mesaj partisisen ya da Recla · 1 parti oluştu · saatlik toplam'), 'çizelge parti satırı KİM');
  assert.ok(satir.filter((s) => s.cz === 'lead' || s.cz === 'taslak' || s.cz === 'gonderim').every((s) => s.kim === 'sen ya da Recla'), 'çizelge satırı "Recla" diye uyduruldu');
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
  // Sözlük dışı sütun adı basılmaz, yalnız sayılır (doğrulayıcı: ekranda "alan: sent_at, durum" çıkıyordu).
  assert.ok(gh.includes('müşteri adayı kaydı değiştirildi · alan: durum, not ve 1 alan dahasen · kaydedildi · events kaydı #53↗'), gh);
  assert.ok(gh.includes('████ silindisen · uyarı · events kaydı #54↗'), 'sözlük dışı tablo adı basıldı');
  assert.ok(gh.includes('iş durumu: onay bekliyor → onaylandısen · kaydedildi · events kaydı #55↗'));
  assert.ok(gh.includes('sohbete elle satır eklendi (Recla adına)sen · uyarı · events kaydı #56↗'), 'elle eklenen asistan satırı "Recla" görünmemeli');
  assert.ok(!/gizli_tablo|x;/.test(gh));
  // §8 sunucu izi: KİM aktörden (üç değer), NEREDEN bildirilen uçtan ya da yazımın yolundan (kapalı küme); sözlük dışı yol ████.
  const sv = KI.izSatirlari({ olaylar: [
    { id: 80, tur: 'sunucu.yazim', aktor: 'owner', ciddiyet: 'info', tablo: 'leads', islem: 'degistir', alan: ['email', 'status'], yol: 'api', kim: 'service_role', uc: 'approve-batch', oturum: true, zaman: once(2) },
    { id: 81, tur: 'sunucu.yazim', aktor: null, ciddiyet: 'info', tablo: 'iys_consents', islem: 'ekle', yol: 'dogrudan', kim: 'postgres', zaman: once(2) },
    { id: 82, tur: 'sunucu.yazim', aktor: 'cron', ciddiyet: 'debug', tablo: 'owners', islem: 'degistir', alan: ['last_active_at'], yol: 'api', uc: 'scheduled/wa-morning-brief', zaman: once(2) },
    { id: 83, tur: 'sunucu.yazim', aktor: null, ciddiyet: 'warn', tablo: 'wa_link_codes', islem: 'sil', yol: '<b>x</b>', zaman: once(2) }] }, SIMDI);
  const sh = duz(KI.izListeHtml(sv, SIMDI));
  assert.ok(sh.includes('müşteri adayı kaydı değiştirildi · alan: e-posta, durumsen · &quot;Onayla &amp; gönder&quot; düğmesi · kaydedildi · events kaydı #80↗'), sh);
  assert.ok(sh.includes('İYS izin kaydı eklendi████ bilinmiyor · Recla akışı ya da yönetici (doğrudan bağlantı) · kaydedildi · events kaydı #81↗'), sh);
  assert.ok(sh.includes('işletme bilgisi değiştirildi · alan: son etkinlik zamanıRecla · zamanlı sabah özeti · ayrıntı kaydı'), 'etkinlik yoklaması "kaydedildi" diye basıldı: ' + sh);
  assert.ok(sh.includes('WhatsApp bağlama kodu silindi████ bilinmiyor · ████ · uyarı · events kaydı #83↗') && !/<b>x|service_role|postgres/.test(sh + KI.izListeHtml(sv, SIMDI)), 'sözlük dışı yol ya da rol adı basıldı');
  assert.ok(!/#57|#571|<img/.test(gh + KI.izListeHtml(g, SIMDI)), 'tamsayı olmayan events kimliğinden sayı uyduruldu');
  // 2. tur: KİM uydurulmaz (aktörü boş ya da sözlük dışı olay "████ bilinmiyor", "sistem" değil) · ham sütun adı yok · boşaltma ·
  // giriş hesabı · sözlük dışı tablo ve Object.prototype adları (constructor) sözlükte sayılmaz. Yol KİM yerine geçmez.
  const t2 = KI.izSatirlari({ olaylar: [
    { id: 90, tur: 'send.blocked', aktor: null, ciddiyet: 'warn', zaman: once(1) },
    { id: 91, tur: 'send.blocked', aktor: 'uydurma', ciddiyet: 'warn', zaman: once(1) },
    { id: 92, tur: 'sunucu.yazim', aktor: null, ciddiyet: 'info', tablo: 'messages', islem: 'degistir', alan: ['sent_at', 'status', 'yeni_sutun', 'constructor'], yol: 'api', zaman: once(1) },
    { id: 93, tur: 'sunucu.yazim', aktor: null, ciddiyet: 'warn', tablo: 'system_replies', islem: 'bosalt', yol: 'dogrudan', zaman: once(1) },
    { id: 94, tur: 'sunucu.yazim', aktor: null, ciddiyet: 'info', tablo: 'auth.users', islem: 'degistir', alan: ['recovery_sent_at', 'recovery_token'], yol: 'giris', zaman: once(1) },
    { id: 95, tur: 'sunucu.yazim', aktor: null, ciddiyet: 'info', tablo: 'robot_hareket', islem: 'ekle', yol: 'dogrudan', zaman: once(1) },
    { id: 96, tur: 'sunucu.yazim', aktor: null, ciddiyet: 'info', tablo: 'constructor', islem: 'constructor', alan: ['x_y'], yol: 'diger', zaman: once(1) }] }, SIMDI);
  const th = duz(KI.izListeHtml(t2, SIMDI));
  assert.ok(th.includes('gönderim kapıda durdu████ bilinmiyor · uyarı · events kaydı #90↗') && th.includes('gönderim kapıda durdu████ bilinmiyor · uyarı · events kaydı #91↗'), 'aktörsüz olay "sistem" diye uyduruldu: ' + th);
  assert.ok(th.includes('mesaj kaydı değiştirildi · alan: gönderim zamanı, durum ve 2 alan daha████ bilinmiyor · Recla sunucusu'), th);
  assert.ok(!/sent_at|yeni_sutun|constructor|x_y|function/.test(th), 'ham sütun/tablo adı ya da sözlük dışı ad basıldı: ' + th);
  assert.ok(th.includes('kanal gönderim engeli') === false && th.includes('otomatik cevap kaydı tamamen boşaltıldı████ bilinmiyor · Recla akışı ya da yönetici (doğrudan bağlantı) · uyarı'), th);
  assert.ok(th.includes('giriş hesabı değiştirildi · alan: giriş bağlantısı gönderim zamanı, giriş bağlantısı████ bilinmiyor · Supabase giriş sistemi · kaydedildi'), th);
  assert.ok(th.includes('robot defteri satırı eklendi████ bilinmiyor · Recla akışı ya da yönetici (doğrudan bağlantı)'), th);
  assert.ok(th.includes('████ ████ · 1 alan████ bilinmiyor · tanınmayan bağlantı · kaydedildi · events kaydı #96↗'), th);
  // Kırmızı: "sistem" uydurması geri gelirse yakalanır.
  const uyd = MODUL.replace("soz(AKTOR, e.aktor || e.actor) || BILINMIYOR", "soz(AKTOR, e.aktor || e.actor) || 'sistem'");
  assert.notEqual(uyd, MODUL);
  assert.ok(duz(yukle(uyd).izListeHtml(yukle(uyd).izSatirlari({ olaylar: [{ id: 90, tur: 'send.blocked', ciddiyet: 'warn', zaman: once(1) }] }, SIMDI), SIMDI)).includes('sistem'));
  // Göçlerin açtığı her tablonun Türkçe adı var (dışarıdaki iki tablo hariç); sözlükte fazlalık yok.
  const TABLO_AD = MODUL.match(/var TABLO = \{([\s\S]*?)\};/)[1];
  const sozluk = new Set([...TABLO_AD.matchAll(/(?:^|[\s,{])'?([a-z_.]+)'?\s*:/g)].map((m) => m[1]));
  const eksik = [...TABLOLAR].filter((t) => !DISARIDA.includes(t) && !t.startsWith('_') && !sozluk.has(t)).sort();
  assert.deepEqual(eksik, [], 'Türkçe adı olmayan tablo (ekranda ████ görünür)');
});

// 2. tur · girişli okuma: kapsam ve ayrıntı sayısı okuyucudan basılır; "listede göster" okuyucuyu p_ayrinti: true ile yeniden çağırır.
async function ayrintiDenetim(modul) {
  const liste = { innerHTML: '' }, coz = { innerHTML: '' };
  let tikla = null;
  const kok = { addEventListener: (ev, f) => { if (ev === 'click') tikla = f; }, querySelector: (q) => (q === '[data-ki-liste]' ? liste : coz) };
  const cagri = [];
  const sb = sahteSb((ad) => {
    if (ad === 'rpc:app_robot_hareket_oku') return { data: { surum: 1, eslesme: false } };
    if (ad === 'rpc:kaynak_izi_oku') {
      const ay = cagri.length > 0 && cagri[cagri.length - 1][1] && cagri[cagri.length - 1][1].p_ayrinti === true;
      return { data: { surum: 3, satirlar: ay ? [{ id: 9, tur: 'sunucu.yazim', aktor: null, ciddiyet: 'debug', tablo: 'owners', islem: 'degistir', alan: ['last_active_at'], yol: 'api', zaman: once(1) }] : [],
        kapsam: { izli: 49, izsiz: 0, giris_izi: true, olay_tetigi: true }, ayrinti: { sayi_24sa: 3, son: once(1), listede: ay } } };
    }
    return { data: [] };
  });
  const rpc0 = sb.rpc; sb.rpc = (ad, p) => { if (ad === 'kaynak_izi_oku') cagri.push([ad, p]); return rpc0(ad, p); };
  const { window } = sahneKur(modul, { sb, dugum: { 'rc-ki': kok }, ek: { _reclaOpenSheet: () => ({ querySelector: () => kok }) } });
  window.showKaynakIziSheet(); await bekle(40);
  const ihlal = [];
  const c1 = duz(coz.innerHTML), l1 = duz(liste.innerHTML);
  if (!cagri.length || cagri[0][1].p_ayrinti !== false) ihlal.push('ilk okuma p_ayrinti:false değil: ' + JSON.stringify(cagri));
  if (!c1.includes('veritabanındaki 49 tablonun')) ihlal.push('ölçülen kapsam basılmadı: ' + c1);
  if (!c1.includes('son 24 saatte 3') || !c1.includes('listede göster')) ihlal.push('ayrıntı sayısı/düğmesi yok: ' + c1);
  if (l1.includes('son etkinlik zamanı')) ihlal.push('ayrıntı satırı istenmeden listede');
  if (!tikla) { ihlal.push('tıklama bağlanmadı'); return ihlal; }
  tikla({ target: { closest: (q) => (q === '[data-ki-ayrinti]' ? {} : null) }, preventDefault() {} });
  await bekle(40);
  if (cagri.length < 2 || cagri[cagri.length - 1][1].p_ayrinti !== true) ihlal.push('"listede göster" p_ayrinti:true ile okumadı: ' + JSON.stringify(cagri));
  if (!duz(liste.innerHTML).includes('işletme bilgisi değiştirildi · alan: son etkinlik zamanı████ bilinmiyor · Recla sunucusu · ayrıntı kaydı')) ihlal.push('ayrıntı satırı listelenmedi: ' + duz(liste.innerHTML));
  if (!duz(coz.innerHTML).includes('listeden çıkar')) ihlal.push('düğme "listeden çıkar" olmadı');
  return ihlal;
}
test('2. tur · Kaynak İzi: kapsam ve ayrıntı sayısı okuyucudan · "listede göster" ayrıntıyı ister (p_ayrinti)', async () => {
  assert.deepEqual(await ayrintiDenetim(MODUL), []);
  const m = MODUL.replace("p_ayrinti: durum.ayrinti === true", 'p_ayrinti: false');
  assert.notEqual(m, MODUL); assert.ok((await ayrintiDenetim(m)).length, 'düğme okuyucuya gitmiyorsa yakalanmadı');
});

// 2. tur · hesap değişimi: robot okuması önbellekte HESABA bağlı; A'nın (Recla hesabı) robot satırı B'de basılmaz.
async function hesapDegisimi(modul) {
  const kok = { innerHTML: '', querySelectorAll: () => [] };
  const sb = sahteSb((ad) => (ad === 'rpc:app_robot_hareket_oku'
    ? { data: sb.__sahip === 'o-a' ? { surum: 1, eslesme: true, kosan: 2, son_yazim: new Date(Date.now() - 60000).toISOString(), satirlar: [] } : { surum: 1, eslesme: false } }
    : { data: [] }));
  sb.__sahip = 'o-a';
  sb.removeChannel = () => {};
  const { window } = sahneKur(modul, { sb, dugum: { 'dz-side-sessions': kok } });
  window.rcAktifIsler.yenile(); await bekle(30);
  const a = duz(kok.innerHTML);
  window.RECLA.owner = { id: 'o-b' }; sb.__sahip = 'o-b';
  window.rcAktifIsler.yenile(); await bekle(30);
  const b = duz(kok.innerHTML);
  return { a, b };
}
test('2. tur · hesap değişimi: Recla hesabının robot satırı aynı sekmede açılan başka hesapta görünmez (önbellek hesaba bağlı)', async () => {
  const { a, b } = await hesapDegisimi(MODUL);
  assert.ok(a.includes('Recla robotları: 2 çalışıyor'), 'A\'da robot satırı yok: ' + a);
  assert.ok(!b.includes('Recla robotları'), 'B\'de A\'nın robot satırı göründü: ' + b);
  const m = MODUL.replace("if (durum.robotAn && durum.robotSahip === sahip && Date.now() - durum.robotAn < ROBOT_MS)", 'if (durum.robotAn && Date.now() - durum.robotAn < ROBOT_MS)')
                 .replace("if (durum.robotSahip !== sahip) { durum.robot = null; durum.robotAn = 0; }", '');
  assert.notEqual(m, MODUL);
  assert.ok((await hesapDegisimi(m)).b.includes('Recla robotları'), 'hesaba bağlı olmayan önbellek yakalanmadı');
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
  assert.ok(h.includes(`İzlenmeyen: ████ metin SM yazım sürecinden (${yazim.length} yer) (henüz kurulmadı) · veritabanındaki her tablonun ekleme · değiştirme · silme · boşaltması (Recla sunucusunun 108 yazım yeri, akışlar ve robot defteri dahil) (henüz kurulmadı).`), h);
  assert.ok(h.includes('"Her hareket" iddiası bu liste 0 olana dek yok.'));
  assert.ok(h.includes('Silinen sohbetin izi kalmaz (henüz kurulmadı).'));
  assert.ok(h.includes('Recla robot defteri bu hesaba bağlı değil · ████ henüz kurulmadı'));
  // Şef ek tur (6 Eki, denetçi 2D24 §6): "kurulmadı" hâlinde görünür iç terim 0 (göç numarası · rpc · tablo yazımı).
  for (const x of [h, duz(KI.cozunurlukHtml({ goc: true, robot: null }, SIMDI))]) assert.ok(!/göç 00\d\d|rpc|tablo yazd/i.test(x), x);
  assert.ok(h.includes(YOK_METNI));
  // Kapsam katalogdan ölçülür (0090 kaynak_izi_oku 'kapsam'): sayfada sabit tablo listesi yok.
  const kap = { izli: 49, izsiz: 0, giris_izi: true, olay_tetigi: true, izsiz_adlar: [] };
  const g = duz(KI.cozunurlukHtml({ goc: true, robot: { eslesme: true, kosan: 2, son_yazim: once(20) }, hatalar: ['zaman çizelgesi'], kapsam: kap,
    ayrinti: { sayi_24sa: 1234, son: once(1), listede: false } }, SIMDI));
  assert.ok(g.includes('Recla robotları: toplayıcı ~15-30 dk\'da bir yazar · 2 çalışıyor · son yazım 20 dk önce'), g);
  assert.ok(!g.includes('Silinen sohbetin izi kalmaz'));
  assert.ok(g.includes(`İzlenen (ölçüldü): ████ metin SM yazım sürecinden (${yazim.length} yer) · veritabanındaki 49 tablonun ekleme · değiştirme · silme · boşaltması (Recla sunucusunun 108 yazım yeri, akışlar ve robot defteri dahil) · giriş hesabı değişiklikleri (tablo · işlem · değişen alan · kim; değer kopyalanmaz). İzlenmeyen: okumalar · şema değişiklikleri (tablo açma/silme) · ${AKTOR_SINIRI}. "Her hareket" iddiası bu liste 0 olana dek yok.`), g);
  assert.ok(g.includes('Ayrıntı kaydı (etkinlik zamanı yoklaması · robot sayaçları · canlı pano nabzı): son 24 saatte 1.234 · son 1 dk önce · listede göster'), g);
  // Ölçülen eksik kapsam yazılır: izlenmeyen tablo (adı yalnız gelirse), giriş tetiği ve yeni tablo tetiği yoksa.
  const e = duz(KI.cozunurlukHtml({ goc: true, kapsam: { izli: 49, izsiz: 1, giris_izi: false, olay_tetigi: false, izsiz_adlar: ['robot_canli_nabiz', 'x<b>'] } }, SIMDI));
  assert.ok(e.includes('İzlenmeyen: okumalar · şema değişiklikleri (tablo açma/silme) · ' + AKTOR_SINIRI + ' · giriş hesabı değişiklikleri (████ giriş sistemine tetik kurulamadı) · 1 tablo (robot_canli_nabiz) · bundan sonra açılacak tablolar (████ yeni tablo tetiği kurulamadı).'), e);
  assert.ok(!e.includes('· giriş hesabı değişiklikleri (tablo') && !/x<b>|x&lt;b/.test(e), e);
  // Kapsam okunamazsa sayı uydurulmaz.
  const o = duz(KI.cozunurlukHtml({ goc: true, kapsam: { izli: 'çok' } }, SIMDI));
  assert.ok(o.includes('kapsam ölçümü ████ okunamadı') && !/\d+ tablonun/.test(o), o);
  assert.ok(o.includes('okunamadı. İzlenmeyen: ' + AKTOR_SINIRI + '.'), 'kapsam okunamayınca aktör sınırı yazılmadı: ' + o);
  // KİM'in üç değeri her durumda (göç uygulanmış · uygulanmamış · kapsam okunamamış) yazar.
  for (const x of [h, g, e, o]) assert.ok(x.includes(KIM_ACIKLAMA), 'KİM açıklaması yok: ' + x.slice(0, 200));
  assert.ok(!/sayılmadı/.test(g) && !/sayılmadı/.test(h), 'sunucu yazımları hâlâ "sayılmadı" diyor (depoda sayıldı: 108)');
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
// ── E3 AKTÖR (30 Eyl · denetçi 29 Eyl 23:58 hükmü incomplete, tek engel): sahibin sunucu üstünden başlattığı eylem izde "sen" ──
// Yerel PG ölçümü (30 Eyl, head 186ecdd): sahibin "Onayla & gönder"i ile zamanlı işin izi birebir aynıydı (aktör system · approved_by
// boş). Onarım üç yerde: göç 0090 §0b · §0c (aktör ölçülenden ya da bildirilenden, bilinmiyorsa boş) · claude-proxy (her yönetici
// istemcisi yazanı bildirir, onay uçları approved_by yazar) · sayfa (KİM üç değer, yol KİM yerine geçmez, aktör sınırı yazılı).
const AKTOR_SINIRI = 'kimin yaptığını bildirmeyen yazanın kimliği (akışlar · doğrudan bağlantı · yönetici işlemi · giriş sistemi · WhatsApp\'tan gelen komutun yaptığı yazımlar: "████ bilinmiyor" yazılır)';
const KIM_ACIKLAMA = 'Kim: "sen" = oturumu doğrulanmış hesap sahibi (/app\'te kendi yazdığın kayıt ya da bastığın düğmeyle Recla sunucusunun yaptığı yazım) · '
  + '"Recla" = Recla kendiliğinden (sunucusu, zamanlı işi, sohbette kendi seçtiği araç) · "████ bilinmiyor" = yazan kimin yaptığını bildirmedi. '
  + 'Sunucu üstünden yapılan işlemde "sen", Recla sunucusunun oturumunu doğrulayıp bildirdiği kimliktir; veritabanı o kimliğin bu hesaba ait '
  + 'olduğunu denetler. Sohbette verdiğin onayı Recla\'nın seçtiği araç uygular: o satırda "Recla" yazar.';
const PROXY_AD = 'supabase/functions/claude-proxy/index.ts';
const PROXY = oku(PROXY_AD);
const KIM_KUMESI = ['sen', 'Recla', '████ bilinmiyor', 'müşteri adayı'];

// İki senaryo, sayfada: aynı yazımlar (mesaj gönderildi · parti gönderildi), biri sahibin onayıyla, öteki zamanlı işle.
function kimDenetim(ki) {
  const ihlal = [];
  const satirlar = (olaylar) => duz(ki.izListeHtml(ki.izSatirlari({ olaylar }, SIMDI), SIMDI));
  const sahip = [
    { id: 201, tur: 'sunucu.yazim', aktor: 'owner', ciddiyet: 'info', tablo: 'messages', islem: 'degistir', alan: ['sent_at', 'status'], yol: 'api', kim: 'service_role', uc: 'approve-batch', oturum: true, zaman: once(3) },
    { id: 202, tur: 'is.durum', aktor: 'owner', ciddiyet: 'info', eski: 'awaiting_approval', yeni: 'sent', yol: 'api', kim: 'service_role', uc: 'approve-batch', oturum: true, zaman: once(3) }];
  const zamanli = [
    { id: 211, tur: 'sunucu.yazim', aktor: 'cron', ciddiyet: 'info', tablo: 'messages', islem: 'degistir', alan: ['sent_at', 'status'], yol: 'api', kim: 'service_role', uc: 'scheduled/queued-retry', zaman: once(2) },
    { id: 212, tur: 'is.durum', aktor: 'cron', ciddiyet: 'info', eski: 'awaiting_approval', yeni: 'sent', yol: 'api', kim: 'service_role', uc: 'scheduled/queued-retry', zaman: once(2) }];
  const hs = satirlar(sahip), hz = satirlar(zamanli);
  if (!hs.includes('iş durumu: onay bekliyor → gönderildisen · &quot;Onayla &amp; gönder&quot; düğmesi · kaydedildi · events kaydı #202↗')) ihlal.push('sahibin onayı "sen" görünmüyor: ' + hs);
  if (!hs.includes('mesaj kaydı değiştirildi · alan: gönderim zamanı, durumsen · &quot;Onayla &amp; gönder&quot; düğmesi · kaydedildi · events kaydı #201↗')) ihlal.push('sahibin gönderimi "sen" görünmüyor: ' + hs);
  if (!hz.includes('iş durumu: onay bekliyor → gönderildiRecla · zamanlı yeniden deneme · kaydedildi · events kaydı #212↗')) ihlal.push('zamanlı iş "Recla" görünmüyor: ' + hz);
  if (hs.replace(/#\d+/g, '#') === hz.replace(/#\d+/g, '#')) ihlal.push('iki senaryo sayfada aynı görünüyor');
  // Onay satırı: onaylayan alanı Türkçe adıyla (tarayıcı ölçümü 30 Eyl: sözlükte yoktu, "ve 1 alan daha" yazıyordu).
  const onay = satirlar([{ id: 203, tur: 'sunucu.yazim', aktor: 'owner', ciddiyet: 'info', tablo: 'batches', islem: 'degistir', alan: ['approved_at', 'approved_by'], yol: 'api', uc: 'approve-batch', oturum: true, zaman: once(3) }]);
  if (!onay.includes('mesaj partisi değiştirildi · alan: onay zamanı, onaylayansen · &quot;Onayla &amp; gönder&quot; düğmesi')) ihlal.push('onaylayan alanı adıyla basılmadı: ' + onay);
  if ((hs.match(/sen · /g) || []).length !== 2 || /sen · /.test(hz)) ihlal.push('"sen" sayısı: sahip ' + (hs.match(/sen · /g) || []).length + ' · zamanlı ' + (hz.match(/sen · /g) || []).length);
  // Öteki dayanaklar: onay alanı kanıtı · sohbet aracı (model, sahibin oturumunda) · sunucunun kendi kararı · yönetici · bilinmeyen.
  const otOlay = [
    { id: 221, tur: 'is.durum', aktor: 'owner', ciddiyet: 'info', eski: 'awaiting_approval', yeni: 'approved', yol: 'api', kim: 'service_role', kanit: 'onay_alani', zaman: once(1) },
    { id: 222, tur: 'is.durum', aktor: 'model', ciddiyet: 'info', eski: 'awaiting_approval', yeni: 'approved', yol: 'api', uc: 'chat/arac', oturum: true, zaman: once(1) },
    { id: 223, tur: 'is.durum', aktor: 'engine', ciddiyet: 'info', eski: 'awaiting_approval', yeni: 'cancelled', yol: 'api', uc: 'approve-batch', oturum: true, zaman: once(1) },
    { id: 224, tur: 'sunucu.yazim', aktor: null, ciddiyet: 'info', tablo: 'owners', islem: 'degistir', alan: ['plan'], yol: 'api', uc: 'admin/upgrade-requests', zaman: once(1) },
    { id: 225, tur: 'is.durum', aktor: null, ciddiyet: 'info', eski: 'approved', yeni: 'sent', yol: 'dogrudan', kim: 'postgres', zaman: once(1) },
    { id: 226, tur: 'sunucu.yazim', aktor: null, ciddiyet: 'info', tablo: 'batches', islem: 'ekle', yol: 'api', uc: 'inbound/wa-sahip', zaman: once(1) },
    { id: 227, tur: 'is.durum', aktor: 'engine', ciddiyet: 'info', eski: 'approved', yeni: 'sending', yol: 'dogrudan', uc: 'n8n/<b>batch</b>', zaman: once(1) },
    { id: 228, tur: 'message.sent', aktor: 'system', ciddiyet: 'info', zaman: once(1) },
    { id: 229, tur: 'lead.optout', aktor: 'lead', ciddiyet: 'info', zaman: once(1) },
    { id: 230, tur: 'is.durum', aktor: 'system', ciddiyet: 'info', eski: 'draft', yeni: 'sent', kanit: 'uydurma', oturum: 'evet', uc: 17, zaman: once(1) },
    { id: 231, tur: 'lead.unsubscribed', aktor: 'system', ciddiyet: 'info', zaman: once(1) },
    { id: 232, tur: 'bekci.geriye_donuk', aktor: 'cron', ciddiyet: 'info', zaman: once(1) }];
  const ot = satirlar(otOlay);
  const bekle_ = [
    ['iş durumu: onay bekliyor → onaylandısen · Recla sunucusu · onaylayan alanından · kaydedildi · events kaydı #221↗', 'onay alanı kanıtı'],
    ['iş durumu: onay bekliyor → onaylandıRecla · sohbette Recla&#39;nın seçtiği araç (senin oturumunda) · kaydedildi · events kaydı #222↗', 'sohbet aracı'],
    ['iş durumu: onay bekliyor → iptalRecla · &quot;Onayla &amp; gönder&quot; düğmesi (senin oturumunda) · kaydedildi · events kaydı #223↗', 'sunucunun kendi kararı'],
    ['işletme bilgisi değiştirildi · alan: plan████ bilinmiyor · yönetici işlemi · kaydedildi · events kaydı #224↗', 'yönetici işlemi'],
    ['iş durumu: onaylandı → gönderildi████ bilinmiyor · Recla akışı ya da yönetici (doğrudan bağlantı) · kaydedildi · events kaydı #225↗', 'akış (bildirimsiz)'],
    ['mesaj partisi eklendi████ bilinmiyor · WhatsApp&#39;tan gelen komut (oturum doğrulanmadı) · kaydedildi · events kaydı #226↗', 'WhatsApp komutu'],
    ['iş durumu: onaylandı → gönderiliyorRecla · ████ · kaydedildi · events kaydı #227↗', 'sözlük dışı uç adı'],
    ['mesaj gönderildi████ bilinmiyor · kaydedildi · events kaydı #228↗', 'akışın genel system etiketi'],
    ['ret alındımüşteri adayı · kaydedildi · events kaydı #229↗', 'müşteri adayı'],
    ['iş durumu: taslak → gönderildi████ bilinmiyor · kaydedildi · events kaydı #230↗', 'sözlük dışı kanıt · oturum · uç yok sayılır'],
    ['abonelikten çıkış alındı████ bilinmiyor · kaydedildi · events kaydı #231↗', 'akışın genel system etiketi (abonelikten çıkış Recla değil)'],
    ['teslim bekçisi geriye dönük tarama yaptıRecla · kaydedildi · events kaydı #232↗', 'zamanlı akış (cron)']];
  for (const [metin, ad] of bekle_) if (!ot.includes(metin)) ihlal.push(ad + ': ' + ot);
  // Ham HTML'de (etiketler dahil) ham uç adı, rol ya da sözlük dışı değer yok. Sayfanın kendi <b> etiketi sayılmaz: kaçışlı hâl aranır.
  if (/n8n\/|batch|&lt;b&gt;|uydurma|evet|postgres|service_role/.test(ot + ki.izListeHtml(ki.izSatirlari({ olaylar: [...otOlay, ...sahip, ...zamanli] }, SIMDI), SIMDI))) ihlal.push('ham uç adı, rol ya da sözlük dışı değer basıldı');
  // KİM sütunu kapalı küme: olay satırlarında yalnız dört değer (üçü + müşteri adayı); "sistem" ve yol adı KİM olamaz.
  const kimler = ki.izSatirlari({ olaylar: [...sahip, ...zamanli,
    { id: 240, tur: 'sunucu.yazim', aktor: null, ciddiyet: 'info', tablo: 'leads', islem: 'ekle', yol: 'api', zaman: once(1) },
    { id: 241, tur: 'is.durum', aktor: 'cron', ciddiyet: 'info', yeni: 'sent', zaman: once(1) },
    { id: 242, tur: 'is.durum', aktor: 'system', ciddiyet: 'info', yeni: 'sent', zaman: once(1) },
    { id: 243, tur: 'lead.optout', aktor: 'lead', ciddiyet: 'info', zaman: once(1) },
    { id: 244, tur: 'is.durum', aktor: '<i>x</i>', ciddiyet: 'info', yeni: 'sent', zaman: once(1) }] }, SIMDI).map((x) => x.kim);
  const disari = [...new Set(kimler.filter((k) => !KIM_KUMESI.includes(k)))];
  if (disari.length) ihlal.push('KİM kümesi dışı değer: ' + disari.join(' | '));
  if (!['sen', 'Recla', '████ bilinmiyor'].every((k) => kimler.includes(k))) ihlal.push('üç değerden biri hiç görünmedi: ' + [...new Set(kimler)].join(' | '));
  return ihlal;
}

// Recla sunucusunun bildirdiği uç adları, koddan: yoneticiIstemci("…" ya da `…`, aktör, kimlik) + getOwnerAndLead(…, "…").
function ucBildirimleri(kaynak) {
  const out = [];
  for (const m of kaynak.matchAll(/yoneticiIstemci\(\s*(?:"([^"\n]+)"|`([^`\n]+)`)\s*,\s*(?:"(owner|model|cron|engine)"|(null))\s*(?:,\s*([A-Za-z_.]+))?\s*\)/g))
    out.push({ uc: m[1] || m[2], aktor: m[3] || null, uid: m[5] || null, yer: m.index });
  return out;
}
const GELEN_KANAL = ['whatsapp', 'wa', '360dialog', 'instagram', 'ig', 'email', 'manual'];
function ucAdlari(kaynak) {
  const adlar = new Set();
  for (const b of ucBildirimleri(kaynak)) {
    if (b.uc === 'inbound/${channelKind}') GELEN_KANAL.forEach((k) => adlar.add('inbound/' + k));
    else if (b.uc.startsWith('admin/${')) adlar.add('admin/upgrade-requests');
    else adlar.add(b.uc);
  }
  for (const m of kaynak.matchAll(/getOwnerAndLead\(authHeader, lead_id, "([a-z0-9/_-]+)"\)/g)) adlar.add(m[1]);
  return [...adlar].sort();
}
// Sunucu kodu denetimi (metin üstünden; Deno yerelde yok): ihlal listesi döner, kırmızı örnekler aynı işlevle sınanır.
function proxyDenetim(kaynak) {
  const ihlal = [];
  const satirNo = (i) => kaynak.slice(0, i).split('\n').length;
  const yorumsuz = (x) => x.replace(/\/\/[^\n]*/g, '');          // denetim koda bakar, açıklama satırına değil
  // 1 · Bildirimsiz yönetici istemcisi yok: HER createClient çağrısı (anahtar adı ne olursa olsun) yardımcı ya da kullanıcı jetonuyla
  // kimlik doğrulayan istemci olmalı; Deno.env.get(...) ile doğrudan kurulan istemci de yakalanır (sınayıcı 30 Eyl notu).
  for (const m of kaynak.matchAll(/createClient\(([^\n]*)/g)) {
    const devam = m[1] + kaynak.slice(m.index + m[0].length, m.index + m[0].length + 90);
    const yardimci = /^SUPABASE_URL, SERVICE_KEY, \{ global: \{ headers: izBasliklari\(uc, aktor, uid\) \} \}\);/.test(m[1]);
    const kimlikDogrulayan = /^SUPABASE_URL, SERVICE_KEY, \{\s*global: \{ headers: \{ Authorization: `Bearer \$\{token\}` \} \},/.test(devam);
    if (!yardimci && !kimlikDogrulayan) ihlal.push('bildirimsiz yönetici istemcisi · satır ' + satirNo(m.index));
  }
  const b = ucBildirimleri(kaynak);
  const degisken = [...kaynak.matchAll(/yoneticiIstemci\(uc, "owner", user\.id\)/g)].length;
  if (b.length + degisken < 26) ihlal.push('bildiren yönetici istemcisi ' + (b.length + degisken) + ' (beklenen en az 26)');
  // 2 · 'owner' yalnız oturumu doğrulanmış kimlikle: kimlik user.id ve çağrıdan ÖNCE aynı işlevde auth.getUser(token) var.
  for (const x of b.filter((y) => y.aktor === 'owner')) {
    if (x.uid !== 'user.id') ihlal.push('owner bildirimi kimliksiz · ' + x.uc);
    const once_ = kaynak.slice(Math.max(0, x.yer - 700), x.yer);
    if (!/auth\.getUser\(token\);\s*\n\s*if \((?:userErr|uerr) \|\| !user\) (?:return err|throw new Error)\(/.test(once_)) ihlal.push('owner bildirimi kimlik doğrulamadan önce · ' + x.uc);
  }
  // 3 · Zamanlı işler cron bildirir, kimlik taşımaz; her zamanlı uçta bildirim var.
  const zamanliUc = [...kaynak.matchAll(/if \(path === "scheduled" && segments\[1\] === "([a-z-]+)"\)/g)].map((m) => 'scheduled/' + m[1]);
  for (const u of zamanliUc) if (!b.some((x) => x.uc === u && x.aktor === 'cron' && !x.uid)) ihlal.push('zamanlı uç cron bildirmiyor · ' + u);
  for (const x of b.filter((y) => y.aktor === 'cron')) if (!x.uc.startsWith('scheduled/') || x.uid) ihlal.push('cron bildirimi zamanlı uç dışında ya da kimlikli · ' + x.uc);
  if (zamanliUc.length < 5) ihlal.push('zamanlı uç sayısı ' + zamanliUc.length);
  // 4 · Sahibin uçları: her "owner/…" yolunda (kimlik doğrulayıp veritabanına dokunan) bildirim o ucun adıyla.
  for (const m of kaynak.matchAll(/if \(path === "owner" && segments\[1\] === "([a-z-]+)"\) \{/g)) {
    const govde = kaynak.slice(m.index, m.index + 1400);
    if (/yoneticiIstemci\(|admin\./.test(govde.split('if (path === ')[1] || '') && !new RegExp('yoneticiIstemci\\("owner/' + m[1] + '", "owner", user\\.id\\)').test(govde))
      ihlal.push('sahip ucu kendi adıyla bildirmiyor · owner/' + m[1]);
  }
  // 5 · approved_by: "Onayla & gönder" (gerçek yol + test modu yolu) ve elle gönderim oturum sahibinin kimliğini yazar.
  const onayla = kaynak.slice(kaynak.indexOf('async function handleApproveBatch('), kaynak.indexOf('Deno.serve('));
  if (!/const admin = yoneticiIstemci\("approve-batch", "owner", user\.id\);/.test(onayla)) ihlal.push('approve-batch sahibi bildirmiyor');
  if (!/status: "sent",\s*approved_at: new Date\(\)\.toISOString\(\),\s*\.\.\.onayAlani\(user\.id\),/.test(onayla)) ihlal.push('approve-batch test modu yolu approved_by yazmıyor');
  if (!/dispatchBatchById\(admin, owner, batch, n8nBase, user\.id\)/.test(onayla)) ihlal.push('approve-batch gerçek yol onaylayanı vermiyor');
  if (!/await kendiKarari\.from\("batches"\)\.update\(\{\s*status: "cancelled",/.test(onayla) || !/const kendiKarari = yoneticiIstemci\("approve-batch", "engine", user\.id\);/.test(onayla))
    ihlal.push('boş partinin iptali sahibin kararı gibi yazılıyor (sunucunun kendi kararı)');
  const gonder = kaynak.slice(kaynak.indexOf('async function dispatchBatchById('), kaynak.indexOf('// ─── Inbound webhook'));
  // EP-4: 'approved' + onaylayan YALNIZ gönderim sonucundan sonra ve başarı dalında (önceden yazmak başarısız partiyi
  // onay ekranından düşürüyordu).
  const sonucSirasi = gonder.indexOf('const gecis = gonderimSonucuDurumu(sonuc);');
  const onayYazimi = gonder.search(/if \(gecis\.durum === "approved"\) \{\s*await admin\.from\("batches"\)\s*\.update\(\{ status: "approved", approved_at: new Date\(\)\.toISOString\(\), \.\.\.onayAlani\(onaylayan\), note: gecis\.not \}\)/);
  if (onayYazimi < 0) ihlal.push('dispatchBatchById approved_by yazmıyor');
  else if (sonucSirasi < 0 || sonucSirasi > onayYazimi || gonder.indexOf('status: "approved"') < sonucSirasi) ihlal.push('dispatchBatchById gönderimden önce approved yazıyor');
  const elle = kaynak.slice(kaynak.indexOf('segments[1] === "manual-send"'), kaynak.indexOf('segments[1] === "wa-link-code"'));
  if (!/status: "approved",\s*approved_at: new Date\(\)\.toISOString\(\),\s*\.\.\.onayAlani\(user\.id\),/.test(elle)) ihlal.push('elle gönderim approved_by yazmıyor');
  // 6 · SINIR: oturumu doğrulanmayan yollar approved_by YAZMAZ, sahip BİLDİRMEZ (sohbet aracı · WhatsApp komutu · gelen mesaj).
  const arac = yorumsuz(kaynak.slice(kaynak.indexOf('case "recla_approve_batch": {'), kaynak.indexOf('case "recla_get_pending": {')));
  if (!arac || /approved_by|onayAlani\(/.test(arac)) ihlal.push('sohbet aracı approved_by yazıyor (onayı model uygular; oturum sahibinin onayı ölçülmüyor)');
  if (!/executeReclaTool\(name, input, \{ admin: aracIstemci, owner, n8nBase, lookupCounters \}\)/.test(kaynak)
      || !/const aracIstemci = yoneticiIstemci\("chat\/arac", "model", user\.id\);/.test(kaynak)) ihlal.push('sohbet aracı model olarak bildirmiyor');
  const gelen = yorumsuz(kaynak.slice(kaynak.indexOf('async function handleInbound('), kaynak.indexOf('async function handleAdmin(')));
  if (/approved_by|onayAlani\(|"owner", /.test(gelen)) ihlal.push('gelen mesaj ucu sahip bildiriyor ya da approved_by yazıyor (oturum doğrulanmıyor)');
  if (!/if \(channelType === "whatsapp"\) \{\s*const admin = yoneticiIstemci\("inbound\/wa-sahip", null\);/.test(gelen)) ihlal.push('WhatsApp sahip dalı aktörsüz bildirmiyor');
  for (const m of kaynak.matchAll(/onayAlani\(([^)]*)\)/g)) if (!['uid?: string | null', 'onaylayan', 'user.id'].includes(m[1])) ihlal.push('approved_by doğrulanmamış kimlikten · ' + m[1]);
  // 7 · service_role anahtarı başlığa, cevaba, ize çıkmaz: anahtar yalnız tanımında ve createClient'ın ikinci argümanında geçer.
  const anahtar = [...kaynak.matchAll(/\bSERVICE_KEY\b/g)].map((m) => kaynak.slice(Math.max(0, m.index - 28), m.index + 11));
  const disAnahtar = anahtar.filter((x) => !/const SERVICE_KEY|createClient\(SUPABASE_URL, SERVICE_KEY/.test(x));
  if (disAnahtar.length) ihlal.push('service_role anahtarı istemci dışında kullanılıyor: ' + disAnahtar.join(' | '));
  return ihlal;
}
// Başlık yardımcıları koddan alınır, tipleri silinir, gerçek girdilerle koşturulur.
function yardimcilar(kaynak = PROXY) {
  const bas = kaynak.indexOf('type IzAktor ='), son = kaynak.indexOf('\n}\n', kaynak.indexOf('function onayAlani(')) + 3;
  assert.ok(bas > 0 && son > bas, 'yardımcılar bulunamadı');
  const js = stripTypeScriptTypes(kaynak.slice(bas, son), { mode: 'strip' });
  const cagri = [];
  const f = new Function('createClient', 'SUPABASE_URL', 'SERVICE_KEY', js + '\nreturn { izBasliklari, yoneticiIstemci, onayAlani };');
  return { ...f((...a) => { cagri.push(a); return { a }; }, 'https://ornek.supabase.co', 'GIZLI-SERVIS-ANAHTARI'), cagri };
}

test('E3 AKTÖR · sayfa: KİM üç değeri ayırır (sen · Recla · ████ bilinmiyor) · iki senaryo farklı görünür · yol KİM yerine geçmez', () => {
  assert.deepEqual(kimDenetim(KI), []);
  // Kırmızı 1 · bugünkü sayfa (186ecdd): sunucu yazımında KİM yoldan → sahibin onayı "Recla sunucusu" görünür.
  const eskiKim = MODUL.replace("out.push({ t: zaman, kim: olayKim(e), nereden: olayNereden(e, tur), ne: olayNe(e, tur),",
    "out.push({ t: zaman, kim: tur === 'sunucu.yazim' ? (soz(YOL, e.yol) || G) : olayKim(e), ne: olayNe(e, tur),");
  assert.notEqual(eskiKim, MODUL);
  assert.ok(kimDenetim(yukle(eskiKim)).some((x) => /sahibin gönderimi "sen" görünmüyor|KİM kümesi dışı/.test(x)), 'yoldan KİM mutasyonu yakalanmadı');
  // Kırmızı 2 · "sistem" etiketi geri gelirse.
  const sistem = MODUL.replace("cron: 'Recla', lead:", "cron: 'sistem', system: 'sistem', lead:");
  assert.notEqual(sistem, MODUL);
  assert.ok(kimDenetim(yukle(sistem)).some((x) => /zamanlı iş "Recla" görünmüyor/.test(x)) && kimDenetim(yukle(sistem)).some((x) => /KİM kümesi dışı değer: sistem/.test(x)), '"sistem" etiketi yakalanmadı');
  // Kırmızı 3 · bilinmeyen yazan "Recla" diye uydurulursa.
  const uydur = MODUL.replace("var BILINMIYOR = G + ' bilinmiyor';", "var BILINMIYOR = 'Recla';");
  assert.notEqual(uydur, MODUL);
  assert.ok(kimDenetim(yukle(uydur)).length, 'bilinmeyen → Recla uydurması yakalanmadı');
  // Kırmızı 4 · NEREDEN basılmazsa uç adı kaybolur.
  const yersiz = MODUL.replace("(s.nereden ? ' · ' + esc(s.nereden) : '')", "''");
  assert.notEqual(yersiz, MODUL);
  assert.ok(kimDenetim(yukle(yersiz)).length, 'NEREDEN mutasyonu yakalanmadı');
  // Kırmızı 7 · genel 'system' etiketi yine "Recla" sayılırsa (sınayıcı 30 Eyl engeli: abonelikten çıkış "Recla" görünüyordu).
  const sistemRecla = MODUL.replace("cron: 'Recla', lead:", "cron: 'Recla', system: 'Recla', lead:");
  assert.notEqual(sistemRecla, MODUL);
  assert.ok(kimDenetim(yukle(sistemRecla)).some((x) => /akışın genel system etiketi/.test(x)), "'system' → Recla mutasyonu yakalanmadı");
  // Kırmızı 6 · onaylayan alanı sözlükten düşerse.
  const onaysiz = MODUL.replace(" approved_by: 'onaylayan',", '');
  assert.notEqual(onaysiz, MODUL);
  assert.ok(kimDenetim(yukle(onaysiz)).some((x) => /onaylayan alanı/.test(x)), 'onaylayan alanı mutasyonu yakalanmadı');
  // Kırmızı 5 · sözlük dışı uç adı ham basılırsa.
  const hamUc = MODUL.replace("    return G;                                                  // bildirilmiş ama sözlükte olmayan uç: ad basılmaz", '    return uc;');
  assert.notEqual(hamUc, MODUL);
  assert.ok(kimDenetim(yukle(hamUc)).some((x) => /sözlük dışı uç adı|ham uç adı/.test(x)), 'ham uç adı mutasyonu yakalanmadı');
  // Açıklama ve sınır metni: Türkçe, em dash yok, iç unvan yok, "ücretsiz" yok, "sistem" etiketi yok.
  const metin = duz(KI.cozunurlukHtml({ goc: true, kapsam: { izli: 49, izsiz: 0, giris_izi: true, olay_tetigi: true } }, SIMDI));
  assert.ok(metin.includes(KIM_ACIKLAMA) && metin.includes(AKTOR_SINIRI), metin);
  const yeniMetin = KIM_ACIKLAMA + ' ' + AKTOR_SINIRI + ' ' + (MODUL.match(/var UC = \{([\s\S]*?)\};/) || [])[1];
  assert.ok(!/—|ücretsiz|ucretsiz|bedava|orkestra|savaş lordu|First Systemized|şef|conductor|warlord/i.test(yeniMetin), 'yasak sözcük ya da em dash');
  assert.ok(!/['"]sistem['"]/.test(MODUL.match(/var AKTOR = \{[^}]*\}/)[0]), 'AKTOR sözlüğünde "sistem" etiketi');
  assert.ok(!/system:/.test(MODUL.match(/var AKTOR = \{[^}]*\}/)[0]), 'AKTOR sözlüğünde system anahtarı: genel etiket kimin yaptığını söylemez');
});

test('E3 AKTÖR · sunucu kodu: her yönetici istemcisi yazanı bildirir · sahip yalnız doğrulanmış oturumla · onay uçları approved_by yazar · anahtar dışarı çıkmaz', () => {
  assert.deepEqual(proxyDenetim(PROXY), []);
  const b = ucBildirimleri(PROXY);
  assert.deepEqual(b.filter((x) => x.aktor === null).map((x) => x.uc).sort(), ['admin/${sub[0] ?? ""}', 'inbound/wa-sahip'], 'aktörsüz bildirim yalnız yönetici ve WhatsApp sahip dalında');
  // KA22 (#162 · DKS §AO1): main'in G20 harcama kapısı (0102) dört istemcisi "ai-kapi" ucuyla, motor (engine) olarak bildirir
  assert.deepEqual(b.filter((x) => x.aktor === 'engine').map((x) => x.uc).sort(), ['ai-kapi', 'ai-kapi', 'ai-kapi', 'ai-kapi', 'approve-batch', 'inbound/${channelKind}', 'stripe-webhook']);
  assert.deepEqual(b.filter((x) => x.aktor === 'model').map((x) => x.uc), ['chat/arac']);
  // Sayfa sözlüğü: sunucunun bildirdiği her ucun Türkçe adı var (yoksa ekranda ████ görünür).
  const sozluk = MODUL.match(/var UC = \{([\s\S]*?)\};/)[1];
  const adli = new Set([...sozluk.matchAll(/(?:^|[\s,{])'?([a-z0-9/_-]+)'?\s*:\s*'/g)].map((m) => m[1]));
  const adsiz = ucAdlari(PROXY).filter((u) => !adli.has(u) && !u.startsWith('admin/'));
  // KA22 · DKS §AO1 + §AN3 KB13: "ai-kapi" ucunun /app sayfasındaki Türkçe adı yeni metin → kurucu bekliyor (o sürece ekranda ████)
  assert.deepEqual(kurucuAyikla('KB13', adsiz.map((u) => 'sayfada adı olmayan uç: ' + u)), [], 'sayfada adı olmayan uç');
  assert.ok(ucAdlari(PROXY).length >= 30, 'uç sayısı ' + ucAdlari(PROXY).length);
  // Kırmızı örnekler: her gerileme kendi ihlalini üretir.
  const kirmizi = [
    ['bildirimsiz istemci geri gelir', (k) => k.replace('const admin = yoneticiIstemci("scheduled/followup-scan", "cron");', 'const admin = createClient(SUPABASE_URL, SERVICE_KEY);'), /bildirimsiz yönetici istemcisi|zamanlı uç cron bildirmiyor/],
    ['approve-batch onaylayanı yazmaz', (k) => k.replace('dispatchBatchById(admin, owner, batch, n8nBase, user.id)', 'dispatchBatchById(admin, owner, batch, n8nBase)'), /gerçek yol onaylayanı vermiyor/],
    ['test modu yolu approved_by yazmaz', (k) => k.replace('        approved_at: new Date().toISOString(),\n        ...onayAlani(user.id),\n      }).eq("id", batch.id);\n      sandboxResults', '      }).eq("id", batch.id);\n      sandboxResults'), /test modu yolu approved_by yazmıyor/],
    ['elle gönderim approved_by yazmaz', (k) => k.replace('            ...onayAlani(user.id),\n            note: elleGecis.not,', '            note: elleGecis.not,'), /elle gönderim approved_by yazmıyor/],
    ['zamanlı iş sahip diye bildirir', (k) => k.replace('yoneticiIstemci("scheduled/queued-retry", "cron")', 'yoneticiIstemci("scheduled/queued-retry", "owner")'), /owner bildirimi kimliksiz|zamanlı uç cron bildirmiyor/],
    ['sahip kimlik doğrulanmadan bildirilir', (k) => k.replace('  const { data: { user }, error: userErr } = await userClient.auth.getUser(token);\n  if (userErr || !user) return err("invalid auth", 401);\n  // İz bildirimi (göç 0090 §0c): onay ve gönderim', '  const user = { id: body?.user_id };\n  // İz bildirimi (göç 0090 §0c): onay ve gönderim'), /owner bildirimi kimlik doğrulamadan önce · approve-batch/],
    ['sohbet aracı approved_by yazar', (k) => k.replace('        return {\n          content: `Onay sohbetten verilmez', '        await ctx.admin.from("batches").update({ status: "approved", approved_by: ctx.owner.auth_user_id }).eq("id", input.batch_id);\n        return {\n          content: `Onay sohbetten verilmez'), /sohbet aracı approved_by yazıyor/],
    ['sohbet aracı sahip diye bildirir', (k) => k.replace('{ admin: aracIstemci, owner, n8nBase, lookupCounters }', '{ admin, owner, n8nBase, lookupCounters }'), /sohbet aracı model olarak bildirmiyor/],
    ['boş partinin iptali sahibe yazılır', (k) => k.replace('await kendiKarari.from("batches").update({', 'await admin.from("batches").update({'), /boş partinin iptali/],
    ['WhatsApp komutu sahip diye bildirir', (k) => k.replace('const admin = yoneticiIstemci("inbound/wa-sahip", null);', 'const admin = yoneticiIstemci("inbound/wa-sahip", "owner", ownerByWa.auth_user_id);'), /gelen mesaj ucu sahip bildiriyor|WhatsApp sahip dalı/],
    ['anahtarla doğrudan istemci (SERVICE_KEY adı geçmeden)', (k) => k.replace('const admin = yoneticiIstemci("scheduled/gmail-poll", "cron");', 'const admin = createClient(SUPABASE_URL, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);'), /bildirimsiz yönetici istemcisi/],
    ['anahtar başlığa yazılır', (k) => k.replace('  if (aktor) h["x-recla-aktor"] = aktor;', '  if (aktor) h["x-recla-aktor"] = aktor;\n  h["x-recla-anahtar"] = SERVICE_KEY;'), /service_role anahtarı istemci dışında/],
  ];
  for (const [ad, mut, beklenen] of kirmizi) {
    const k = mut(PROXY);
    assert.notEqual(k, PROXY, 'kırmızı örnek uygulanamadı (sunucu kodu değişmiş): ' + ad);
    const ih = proxyDenetim(k);
    assert.ok(ih.some((x) => beklenen.test(x)), `${ad}: yakalanmadı (${ih.join(' | ') || 'ihlal 0'})`);
  }
});

test('E3 AKTÖR · başlık yardımcıları: yalnız üç başlık · biçimsiz uç ve kimlik yazılmaz · anahtar başlıkta yok · approved_by yalnız geçerli kimlikle', () => {
  const y = yardimcilar();
  const A = '00000000-0000-4000-8000-00000000000a';
  assert.deepEqual(y.izBasliklari('approve-batch', 'owner', A), { 'x-recla-uc': 'approve-batch', 'x-recla-aktor': 'owner', 'x-recla-uid': A });
  assert.deepEqual(y.izBasliklari('scheduled/followup-scan', 'cron'), { 'x-recla-uc': 'scheduled/followup-scan', 'x-recla-aktor': 'cron' });
  assert.deepEqual(y.izBasliklari('inbound/wa-sahip', null), { 'x-recla-uc': 'inbound/wa-sahip' });
  assert.deepEqual(y.izBasliklari('inbound/Bozuk Kanal\r\nx-enjekte: 1', 'engine', 'uuid-degil'), { 'x-recla-aktor': 'engine' }, 'biçimsiz uç adı ya da kimlik başlığa yazıldı');
  assert.deepEqual(y.izBasliklari('admin/', null, null), { 'x-recla-uc': 'admin/' });
  assert.deepEqual(y.onayAlani(A), { approved_by: A });
  assert.deepEqual([y.onayAlani(null), y.onayAlani(undefined), y.onayAlani(''), y.onayAlani('uuid-degil'), y.onayAlani(A + "'; drop")], [{}, {}, {}, {}, {}]);
  y.yoneticiIstemci('approve-batch', 'owner', A);
  assert.equal(y.cagri.length, 1);
  assert.deepEqual(y.cagri[0], ['https://ornek.supabase.co', 'GIZLI-SERVIS-ANAHTARI', { global: { headers: { 'x-recla-uc': 'approve-batch', 'x-recla-aktor': 'owner', 'x-recla-uid': A } } }]);
  assert.ok(!JSON.stringify(y.cagri[0][2]).includes('GIZLI-SERVIS-ANAHTARI'), 'service_role anahtarı başlıkta');
  // Başlık adları göçün okuduğu adlarla aynı (iki taraf tek sözleşme).
  for (const ad of ['x-recla-uc', 'x-recla-aktor', 'x-recla-uid']) assert.ok(GOC.includes("lower(b.k) = '" + ad + "'"), 'göç ' + ad + ' başlığını okumuyor');
  assert.ok(GOC.includes("if v_bil not in ('owner', 'model', 'cron', 'engine') then v_bil := null; end if;") && PROXY.includes('type IzAktor = "owner" | "model" | "cron" | "engine";'), 'aktör kümesi iki tarafta aynı değil');
  assert.ok(GOC.includes("if v_uc !~ '^[a-z0-9][a-z0-9/_-]{0,47}$' then v_uc := null; end if;") && PROXY.includes('const IZ_UC_BICIM = /^[a-z0-9][a-z0-9/_-]{0,47}$/;'), 'uç adı biçimi iki tarafta aynı değil');
  // Kırmızı: biçim denetimi kalkarsa başlığa satır sonu girer.
  const gevsek = yardimcilar(PROXY.replace('  if (IZ_UC_BICIM.test(uc)) h["x-recla-uc"] = uc;', '  h["x-recla-uc"] = uc;'));
  assert.ok('x-recla-uc' in gevsek.izBasliklari('a\r\nb', null), 'biçim denetimi mutasyonu yakalanmadı');
});

// ── E3 · kapsam: depodaki HER yazım (claude-proxy · n8n-workflows · n8n-workflows/_eski · n8n/workflows: SQL + REST + çağrılan
// işlev gövdeleri, iç içe · wa-worker · /app) göçlerin açtığı bir tabloya gider; 0090 §8 tetiği public'teki HER tabloya kurar.
// Dışarıda yalnız iki tablo, adıyla: events (denetim günlüğünün kendisi; yazıcısı log_event, ekle-yalnız, boşaltma yasak) ·
// app_robot_eslesme (kendi izi: ayar.robot_defteri). owner_compliance'a yazan uyum_kaydet'in gövdesi depoda yok (████): tablo
// göçlerde var, tetik ona da kurulur.
const DISARIDA = ['events', 'app_robot_eslesme'];
// §8 kurulum döngüsü (göç anındaki her tablo): kırmızı örnekler buradan tablo düşürür.
const KURULUM_DONGUSU = `              and c.relname not in ('events', 'app_robot_eslesme')
              and not exists (select 1 from pg_depend d where d.classid = 'pg_class'::regclass and d.objid = c.oid and d.deptype = 'e')
  loop
    perform sunucu_yazim_izi_kur(t.tablo);`;
const disla = (g, t) => g.replace(KURULUM_DONGUSU, KURULUM_DONGUSU.replace("not in ('events', 'app_robot_eslesme')", `not in ('events', 'app_robot_eslesme', '${t}')`));
const GOC_METNI = GOCLER.map((f) => oku('supabase/migrations/' + f)).join('\n');
const TABLOLAR = new Set([...GOC_METNI.matchAll(/create table (?:if not exists )?(?:public\.)?([a-z_]+)\s*\(/gi)].map((m) => m[1].toLowerCase()));
const JS_YAZIM = /\.from\(\s*['"`]([a-z_]+)['"`]\s*\)((?:(?!\.from\().){0,400}?)\.(update|delete|insert|upsert)\(/gs;
function sqlYazim(sql) {
  return [...sql.replace(/--[^\n]*/g, '').matchAll(/\b(?:insert\s+into|update|delete\s+from|truncate(?:\s+table)?)\s+(?:only\s+)?(?:public\.)?"?([a-z_]+)"?/gi)]
    .map((m) => m[1].toLowerCase()).filter((x) => !['set', 'on', 'of', 'only', 'or', 'table'].includes(x));
}
// İşlevin son gövdesi. Adı "alter function X(...) rename to <ad>" ile değiştiyse (0089: robot_hareket_yaz → robot_hareket_yaz4)
// X'in o andan önceki son gövdesi.
function rpcGovde(ad, sinir = GOC_METNI.length) {
  let son = null;
  for (const m of GOC_METNI.matchAll(new RegExp('create (?:or replace )?function (?:public\\.)?' + ad + '\\s*\\(', 'gi'))) if (m.index < sinir) son = m.index;
  if (son == null) {
    const ad2 = [...GOC_METNI.matchAll(new RegExp('^\\s*alter function (?:public\\.)?([a-z_][a-z0-9_]*)\\s*\\([^)]*\\)\\s+rename to ' + ad + '\\b', 'gim'))]
      .filter((m) => m.index < sinir).pop();
    return ad2 ? rpcGovde(ad2[1], ad2.index) : '';
  }
  const bas = GOC_METNI.indexOf('$$', son);
  return GOC_METNI.slice(bas, GOC_METNI.indexOf('$$', bas + 2));
}
// İşlev gövdesinin yazdığı tablolar + gövdenin çağırdığı işlevlerin yazdıkları (iç içe, en çok 4 kat; robot_hareket_yaz →
// robot_hareket_yaz4 → robot defteri gibi).
function rpcYazim(ad, kat = 0, gorulen = new Set()) {
  if (kat > 4 || gorulen.has(ad)) return [];
  gorulen.add(ad);
  const g = rpcGovde(ad);
  const out = sqlYazim(g);
  for (const m of g.replace(/--[^\n]*/g, '').matchAll(/\b(?:select|perform|return|from|:=)\s+(?:public\.)?([a-z_][a-z0-9_]*)\s*\(/gi))
    out.push(...rpcYazim(m[1].toLowerCase(), kat + 1, gorulen));
  return out;
}
function n8nDosyalari() {
  const out = [];
  for (const d of ['n8n-workflows', 'n8n-workflows/_eski', 'n8n/workflows']) {
    let adlar = [];
    try { adlar = readdirSync(path.join(KOK, k22Yeni(d))); } catch { continue; }
    adlar.filter((f) => f.endsWith('.json')).sort().forEach((f) => out.push(d + '/' + f));
  }
  return out;
}
function sunucuYazanlar() {
  const k = new Map(); const ekle = (t, y) => { if (!k.has(t)) k.set(t, new Set()); k.get(t).add(y); };
  const proxy = oku('supabase/functions/claude-proxy/index.ts');
  const proxyYazim = [...proxy.matchAll(JS_YAZIM)];
  proxyYazim.forEach((m) => ekle(m[1], 'claude-proxy'));
  for (const m of proxy.matchAll(/\.rpc\(\s*['"`]([a-z_0-9]+)['"`]/g)) rpcYazim(m[1]).forEach((t) => ekle(t, 'claude-proxy rpc ' + m[1]));
  for (const m of oku('wa-worker/index.js').matchAll(JS_YAZIM)) ekle(m[1], 'wa-worker');
  const dosyalar = n8nDosyalari();
  for (const f of dosyalar) {
    for (const n of JSON.parse(oku(f)).nodes || []) {
      const p = n.parameters || {};
      if (/\.postgres$/.test(n.type || '')) {
        const op = p.operation || 'executeQuery';
        if (op !== 'executeQuery') { const t = typeof p.table === 'object' ? p.table.value : p.table; if (t) ekle(String(t), 'n8n ' + f); continue; }
        sqlYazim(p.query || '').forEach((t) => ekle(t, 'n8n ' + f));
        for (const r of (p.query || '').replace(/--[^\n]*/g, '').matchAll(/\b(?:select|perform|from)\s+(?:public\.)?([a-z_][a-z0-9_]*)\s*\(/gi))
          rpcYazim(r[1].toLowerCase()).forEach((t) => ekle(t, 'n8n ' + f + ' rpc ' + r[1]));
      } else if (/httpRequest$/.test(n.type || '')) {
        const yontem = String(p.method || p.requestMethod || 'GET').toUpperCase();
        const adres = JSON.stringify(p.url || '');
        const rpc = adres.match(/rest\/v1\/rpc\/([a-z_][a-z0-9_]*)/);
        if (rpc) { rpcYazim(rpc[1]).forEach((t) => ekle(t, 'n8n ' + f + ' REST rpc ' + rpc[1])); continue; }
        const tab = adres.match(/rest\/v1\/([a-z_]+)/);
        if (tab && yontem !== 'GET') ekle(tab[1], 'n8n ' + f + ' REST ' + yontem);
      }
    }
  }
  for (const m of APP.matchAll(JS_YAZIM)) ekle(m[1], '/app');
  return { k, proxyYazim: proxyYazim.length, dosyalar };
}
function disaridakiler(goc) {
  const m = goc.match(/perform sunucu_yazim_izi_kur\(t\.tablo\);/) && goc.match(/and c\.relname not in \(([^)]*)\)\n\s+and not exists \(select 1 from pg_depend d where d\.classid = 'pg_class'::regclass and d\.objid = c\.oid and d\.deptype = 'e'\)\n  loop\n    perform sunucu_yazim_izi_kur/);
  return m ? [...m[1].matchAll(/'([a-z_]+)'/g)].map((x) => x[1]) : null;
}
test('E3 · kapsam: depodaki her yazım (claude-proxy 108 · n8n üç klasör SQL + REST + iç içe rpc · wa-worker · /app) göçlerin tablosuna gider, 0090 §8 hiçbirini dışlamaz', () => {
  const { k, proxyYazim, dosyalar } = sunucuYazanlar();
  assert.equal(proxyYazim, 108, 'claude-proxy doğrudan yazım sayısı değişti: KAPSAM.sunucu.yer ve PR metni güncellenmeli');
  assert.equal(KI.KAPSAM.sunucu.yer, proxyYazim, 'sayfadaki sunucu yazım sayısı koddan sayılanla tutmuyor');
  assert.ok(dosyalar.some((f) => f.startsWith('n8n/workflows/')) && dosyalar.some((f) => f.startsWith('n8n-workflows/_eski/')),
    'n8n/workflows ve n8n-workflows/_eski taranmıyor (doğrulayıcı NOT 2)');
  const yazilan = [...k.keys()].sort();
  // Robot defteri akışı (robot_hareket_yaz → robot_hareket_yaz4) ve REST yazımları sayıma giriyor mu:
  for (const t of ['robot_hareket', 'robot_hareket_sayac', 'robot_hareket_anlik', 'robot_hareket_dakika', 'messages', 'leads', 'wa_sessions'])
    assert.ok(yazilan.includes(t), t + ' yazımı sayılmadı: ' + yazilan.join(','));
  assert.ok([...k.get('messages')].some((y) => /REST PATCH/.test(y)), 'n8n REST PATCH yazımı sayılmadı');
  const bilinmeyen = yazilan.filter((t) => !TABLOLAR.has(t)).map((t) => `${t} (${[...k.get(t)].slice(0, 2).join(', ')})`);
  assert.deepEqual(bilinmeyen, [], 'göçlerde olmayan tabloya yazım (şema kayması ya da yazım hatası)');
  const dis = disaridakiler(GOC);
  assert.deepEqual(dis, DISARIDA, '0090 §8 kurulumu yalnız events ve app_robot_eslesme\'yi dışlamalı');
  const izsiz = yazilan.filter((t) => dis.includes(t) && t !== 'events').map((t) => `${t} (${[...k.get(t)].join(', ')})`);
  assert.deepEqual(izsiz, [], 'kurulumun dışladığı tabloya depodan yazım: izsiz kalır');
  assert.ok([...k.get('events')].every((y) => / rpc /.test(y)), 'events\'e log_event dışından (doğrudan) yazım: ' + [...k.get('events')].join(', '));
  // Kırmızı: kurulum bir tabloyu dışlarsa yakalanır.
  for (const t of ['wa_sessions', 'robot_hareket', 'messages']) {
    const d = disaridakiler(disla(GOC, t));
    assert.ok(d && yazilan.some((x) => d.includes(x) && x !== 'events'), `${t} dışlanınca yakalanmadı`);
  }
  // Kırmızı: n8n/workflows taranmasaydı REST PATCH yazımı görünmezdi (NOT 2).
  assert.ok(![...k.get('messages')].every((y) => !/n8n\/workflows\//.test(y)), 'n8n/workflows yazımı listede değil');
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
create schema sina; grant usage on schema sina to anon, authenticated, service_role;
create table sina._sonuc (ad text, gecti boolean, not_ text);
grant insert on sina._sonuc to anon, authenticated, service_role;
set search_path = public, sina;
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
do $$ begin execute 'truncate events'; insert into _sonuc values ('T11', false, 'yapti'); exception when others then insert into _sonuc values ('T11', sqlstate = '42501', case when sqlstate = '42501' then 'izin yok' else 'izin VAR, başka engel: ' || sqlerrm end); end $$;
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
insert into _sonuc select 'T34', (select count(*) from events where type = 'ayar.robot_defteri' and owner_id = '10000000-0000-0000-0000-00000000000a' and actor is null and payload = '{"islem":"ekle","sahip":"recla","yol":"dogrudan","kim":"postgres"}'::jsonb) = 1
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
insert into _sonuc select 'T37', count(*) = 3 and bool_and(actor is null and owner_id = '10000000-0000-0000-0000-00000000000a' and payload->>'yol' = 'api' and payload->>'kim' = 'service_role')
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
insert into _sonuc select 'T42', count(*) = 1 and bool_and(payload->>'yol' = 'diger' and payload->>'kim' = 'postgres') and (select count(*) from messages where id = '70000000-0000-0000-0000-00000000000b') = 1, coalesce(string_agg(payload::text, ';'), 'yazım durdu ya da izsiz') from _e3 where type = 'sunucu.yazim' and ref_id = '70000000-0000-0000-0000-00000000000b';
insert into _sonuc select 'T43', count(*) = 1 and bool_and(severity = 'debug' and payload->'alan' = '["last_active_at"]'::jsonb), coalesce(string_agg(payload::text || ' ' || severity, ';'), 'yok') from _e3 where type = 'sunucu.yazim' and payload->>'tablo' = 'owners';
insert into _sonuc select 'T44', count(*) = 1 and bool_and(type = 'app.yazim' and actor = 'owner' and owner_id = '10000000-0000-0000-0000-00000000000a' and payload->>'islem' = 'ekle' and not (payload ? 'yol')), coalesce(string_agg(type || ' ' || payload::text, ';'), 'yok') from _e3 where payload->>'tablo' = 'site_audits';
insert into _sonuc select 'T45', (select count(*) from _e3 where type = 'sunucu.yazim' and payload->>'tablo' in ('chat_messages', 'batches')) = 0
  and (select count(*) from _e3 where type = 'app.cevap') = 1 and (select count(*) from _e3 where type = 'is.durum' and ref_id = '30000000-0000-0000-0000-0000000000a2') = 1
  and (select count(*) from _e3 where type = 'sunucu.yazim' and payload->>'tablo' = 'leads' and payload->'alan' = '[]'::jsonb) = 0,
  (select coalesce(string_agg(type || ' ' || coalesce(payload->>'tablo', ''), ';'), 'yok') from _e3 where payload->>'tablo' in ('chat_messages', 'batches') or type in ('app.cevap', 'is.durum'));
insert into _sonuc select 'T46', x.izsiz = 0 and x.n >= 49 and x.tip
  and (select (j->'kapsam'->>'izsiz')::int = 0 and (j->'kapsam'->>'izli')::int = x.n from _a3),
  x.n::text || ' tablo · izsiz: ' || x.adlar || ' · okuyucu: ' || (select coalesce(j->'kapsam', 'null')::text from _a3)
  from (select count(*) as n, count(*) filter (where s.tgname is null or b.tgname is null) as izsiz,
               coalesce(bool_and(s.tgtype & 28 = 28 and s.tgenabled = 'O' and b.tgtype & 32 = 32 and b.tgenabled = 'O'), false) as tip,
               coalesce(string_agg(c.relname, ',') filter (where s.tgname is null or b.tgname is null), 'yok') as adlar
          from pg_class c join pg_namespace n on n.oid = c.relnamespace
          left join pg_trigger s on s.tgrelid = c.oid and s.tgname = 'sunucu_yazim_izi_trg'
          left join pg_trigger b on b.tgrelid = c.oid and b.tgname = 'sunucu_bosaltma_izi_trg'
         where n.nspname = 'public' and c.relkind in ('r', 'p') and c.relname not in ('events', 'app_robot_eslesme')) x;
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
-- ── E4 · 2. tur (doğrulayıcı notları, 29 Eyl) ──
create temp table _e4_once as select coalesce(max(id), 0) as id from events;
grant select on _e4_once to authenticated;
-- T49 · uuid olmayan 'sub' (canlı auth.uid() burada da hata verir): sunucu yazımı ve sohbet cevabı DÜŞMEZ, iz yazılır.
select set_config('request.jwt.claims', '{"sub":"bozuk-sub","role":"service_role"}', false);
insert into messages (id, owner_id, direction, content) values ('70000000-0000-0000-0000-00000000000c','10000000-0000-0000-0000-00000000000a','in','GIZLIMESAJ3');
insert into chat_messages (id, owner_id, session_id, role, content) values ('40000000-0000-0000-0000-00000000000c','10000000-0000-0000-0000-00000000000a','20000000-0000-0000-0000-0000000000a2','assistant','GIZLICEVAP');
select set_config('request.jwt.claims', '', false);
insert into _sonuc select 'T49', (select count(*) from messages where id = '70000000-0000-0000-0000-00000000000c') = 1
  and (select count(*) from events where id > (select id from _e4_once) and ref_id = '70000000-0000-0000-0000-00000000000c' and type = 'sunucu.yazim' and payload->>'yol' = 'api' and payload->>'kim' = 'service_role') = 1
  and (select count(*) from events where id > (select id from _e4_once) and ref_id = '40000000-0000-0000-0000-00000000000c' and type = 'app.cevap') = 1,
  (select coalesce(string_agg(type || ' ' || payload::text, ';'), 'yazım durdu ya da izsiz') from events where id > (select id from _e4_once));
-- T50 · robot defteri (robot_hareket_yaz'ın yazdığı tablolar): her yazım izde, sahipsiz → yalnız Recla hesabı; defter satırı info,
-- üzerine yazılan sayaç/durum tabloları ayrıntı (debug); değer yok. (Satırlar yukarıda T19 düzeneğinde doğrudan bağlantıyla yazıldı.)
insert into _sonuc select 'T50',
  (select count(*) from events where owner_id is null and type = 'sunucu.yazim' and payload->>'tablo' = 'robot_hareket' and payload->>'islem' = 'ekle' and severity = 'info') = 2
  and (select count(distinct payload->>'tablo') from events where owner_id is null and type = 'sunucu.yazim' and severity = 'debug' and payload->>'tablo' in ('robot_hareket_sayac', 'robot_hareket_anlik', 'robot_hareket_nabiz', 'robot_hareket_sayac_nabiz')) = 4
  and (select count(*) from events where type = 'sunucu.yazim' and payload->>'tablo' like 'robot\_hareket%' and payload::text ~ '(GIZLIOZET|organizasyon|konusma|aaaaaaaaaa|1234|sekme)') = 0
  and exists (select 1 from _a3, jsonb_array_elements(j->'satirlar') x where x->>'tablo' = 'robot_hareket' and x->>'yol' = 'dogrudan')
  and not exists (select 1 from _a3, jsonb_array_elements(j->'satirlar') x where x->>'tablo' in ('robot_hareket_sayac', 'robot_hareket_anlik'))
  and not exists (select 1 from _b3, jsonb_array_elements(j->'satirlar') x where x->>'tablo' like 'robot\_hareket%')
  and not exists (select 1 from _c3, jsonb_array_elements(j->'satirlar') x where x->>'tablo' like 'robot\_hareket%'),
  (select coalesce(string_agg(payload->>'tablo' || '/' || severity, ',' order by id), 'yok') from events where type = 'sunucu.yazim' and payload->>'tablo' like 'robot\_hareket%');
-- T51 · ayrıntı (debug) satırları: varsayılan listede yok, sayısı ve son anı var; p_ayrinti ile listelenir. Etkinlik yoklaması da ayrıntı.
set role authenticated; select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-00000000000a', false);
create temp table _a4 as select kaynak_izi_oku(null, 200, true) as j;
reset role; select set_config('request.jwt.claim.sub','', false);
insert into _sonuc select 'T51',
  not exists (select 1 from _a3, jsonb_array_elements(j->'satirlar') x where x->>'ciddiyet' = 'debug')
  and (select (j->'ayrinti'->>'sayi_24sa')::int from _a3) >= 5 and (select j->'ayrinti'->>'son' from _a3) is not null
  and exists (select 1 from _a4, jsonb_array_elements(j->'satirlar') x where x->>'ciddiyet' = 'debug' and x->>'tablo' = 'owners' and x->'alan' = '["last_active_at"]'::jsonb)
  and exists (select 1 from _a4, jsonb_array_elements(j->'satirlar') x where x->>'ciddiyet' = 'debug' and x->>'tablo' = 'robot_hareket_sayac')
  and (select (j->'ayrinti'->>'listede')::boolean from _a4) and not (select (j->'ayrinti'->>'listede')::boolean from _a3),
  (select left(coalesce(j->'ayrinti', 'null')::text, 100) from _a3);
-- T52 · boşaltma (TRUNCATE) izde (sahipsiz, uyarı; yalnız Recla hesabı) · events boşaltılamaz.
create temp table _e52_once as select coalesce(max(id), 0) as id, count(*) as n from events;
truncate system_replies;
do $$ begin truncate events; insert into _sonuc values ('T52b', false, 'events boşaltıldı'); exception when others then insert into _sonuc values ('T52b', sqlerrm ~ 'TRUNCATE yasak', sqlerrm); end $$;
insert into _sonuc select 'T52', count(*) = 1 and bool_and(owner_id is null and severity = 'warn' and payload->>'islem' = 'bosalt' and payload->>'yol' = 'dogrudan'),
  coalesce(string_agg(payload::text, ';'), 'boşaltma izsiz') from events where id > (select id from _e52_once) and payload->>'tablo' = 'system_replies';
-- T53 · giriş hesabı (auth.users): değişen SÜTUN ADI sahibinin izinde, değer yok · iz yazılamazsa giriş DURMAZ (açık-hata).
create temp table _e53_once as select coalesce(max(id), 0) as id from events;
update auth.users set email = 'yeni@gizli.com' where id = '00000000-0000-0000-0000-00000000000a';
alter table events add constraint _t53 check (payload->>'tablo' is distinct from 'auth.users') not valid;
update auth.users set email = 'ikinci@gizli.com' where id = '00000000-0000-0000-0000-00000000000a';
alter table events drop constraint _t53;
insert into _sonuc select 'T53', count(*) = 1 and bool_and(owner_id = '10000000-0000-0000-0000-00000000000a' and payload->>'islem' = 'degistir' and payload->'alan' = '["email"]'::jsonb and ref_id is null and payload::text !~ '(gizli|00000000-0000-0000-0000-00000000000a)')
  and (select email from auth.users where id = '00000000-0000-0000-0000-00000000000a') = 'ikinci@gizli.com',
  coalesce(string_agg(payload::text, ';'), 'giriş izi yok') || ' · e-posta: ' || coalesce((select email from auth.users where id = '00000000-0000-0000-0000-00000000000a'), 'yok') from events where id > (select id from _e53_once) and payload->>'tablo' = 'auth.users';
-- T54 · sonradan açılan tablo kendiliğinden izde (olay tetiği) · tipi kaymış sütun (owner_id metin) yazımı durdurmaz · tamsayı kimlik 'satir'.
create temp table _e54_once as select coalesce(max(id), 0) as id from events;
create table public._t54 (id bigint primary key, owner_id text, ad text);
insert into public._t54 values (7, 'bozuk-sahip', 'GIZLIAD');
insert into _sonuc select 'T54', count(*) = 1 and bool_and(owner_id is null and (payload->>'satir')::int = 7 and payload->>'islem' = 'ekle' and payload::text !~ '(GIZLI|bozuk)')
  and (select count(*) from public._t54) = 1,
  coalesce(string_agg(payload::text, ';'), 'yeni tablo izsiz') from events where id > (select id from _e54_once) and payload->>'tablo' = '_t54';
-- T55 · kapsam okuyucudan ÖLÇÜLÜR: olay tetiği kapalıyken açılan tablo "izlenmeyen" sayılır; adı yalnız Recla hesabında.
alter event trigger sunucu_yazim_izi_yeni_tablo_trg disable;
create table public._t55 (id uuid);
alter event trigger sunucu_yazim_izi_yeni_tablo_trg enable;
set role authenticated; select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-00000000000a', false);
create temp table _a5 as select kaynak_izi_oku(null, 5) as j;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-00000000000c', false);
create temp table _c5 as select kaynak_izi_oku(null, 5) as j;
reset role; select set_config('request.jwt.claim.sub','', false);
insert into _sonuc select 'T55', (j->'kapsam'->>'izsiz')::int = 1 and j->'kapsam'->'izsiz_adlar' = '["_t55"]'::jsonb and (j->'kapsam'->>'izli')::int >= 50
  and (j->'kapsam'->>'giris_izi')::boolean and (j->'kapsam'->>'olay_tetigi')::boolean
  and (select (j->'kapsam'->>'izsiz')::int = 1 and not (j->'kapsam' ? 'izsiz_adlar') from _c5), left((j->'kapsam')::text, 160) from _a5;
drop table public._t55;
-- ── E3 AKTÖR (30 Eyl · denetçi 29 Eyl 23:58): sahibin sunucu üstünden başlattığı eylem izde "sen" · Recla'nın kendiliğinden işi
-- ayrı · bilinmeyen yazan BOŞ ('system' tahmini yok). Her yazım PostgREST'in yaptığı gibi kendi işleminde, işlem içi ayarlarla.
insert into leads (id, owner_id, business_name) values ('51000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-00000000000a','GIZLIE3A'),('51000000-0000-0000-0000-000000000002','10000000-0000-0000-0000-00000000000a','GIZLIE3B');
insert into batches (id, owner_id, name, status) values ('31000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-00000000000a','GIZLIE3P','awaiting_approval'),('31000000-0000-0000-0000-000000000002','10000000-0000-0000-0000-00000000000a','GIZLIE3P','awaiting_approval'),('31000000-0000-0000-0000-000000000003','10000000-0000-0000-0000-00000000000a','GIZLIE3P','awaiting_approval'),('31000000-0000-0000-0000-000000000004','10000000-0000-0000-0000-00000000000a','GIZLIE3P','awaiting_approval'),('31000000-0000-0000-0000-000000000005','10000000-0000-0000-0000-00000000000a','GIZLIE3P','awaiting_approval'),('31000000-0000-0000-0000-000000000006','10000000-0000-0000-0000-00000000000a','GIZLIE3P','awaiting_approval'),('31000000-0000-0000-0000-000000000007','10000000-0000-0000-0000-00000000000a','GIZLIE3P','awaiting_approval');
insert into messages (id, owner_id, lead_id, batch_id, direction, content, status) values ('71000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-00000000000a','51000000-0000-0000-0000-000000000001','31000000-0000-0000-0000-000000000001','out','GIZLIE3M','drafted'),('71000000-0000-0000-0000-000000000002','10000000-0000-0000-0000-00000000000a','51000000-0000-0000-0000-000000000002','31000000-0000-0000-0000-000000000002','out','GIZLIE3M','drafted');
insert into chat_sessions (id, owner_id) values ('21000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-00000000000a'),('21000000-0000-0000-0000-000000000002','10000000-0000-0000-0000-00000000000a');
create table public._t61 (id uuid primary key, owner_id uuid, ad text);
grant insert on public._t61 to anon;
create temp table _e5 (ad text primary key, bas bigint, son bigint);
grant select on _e5 to authenticated;
-- S1 · SAHİP · "Onayla & gönder" (claude-proxy approve-batch): başlık adı büyük/küçük harf karışık, kimlik büyük harfli (eşleşme harfe duyarsız).
insert into _e5 select 'S1', coalesce(max(id), 0), null from events;
begin; set local role service_role; select set_config('request.jwt.claims', '{"role":"service_role","iss":"supabase"}', true), set_config('request.headers', '{"x-client-info":"supabase-js/2","X-Recla-Uc":"approve-batch","x-recla-aktor":"owner","x-recla-uid":"00000000-0000-0000-0000-00000000000A"}', true);
update messages set status = 'sent', sent_at = now() where id = '71000000-0000-0000-0000-000000000001'; commit;
begin; set local role service_role; select set_config('request.jwt.claims', '{"role":"service_role","iss":"supabase"}', true), set_config('request.headers', '{"x-client-info":"supabase-js/2","X-Recla-Uc":"approve-batch","x-recla-aktor":"owner","x-recla-uid":"00000000-0000-0000-0000-00000000000A"}', true);
update batches set status = 'sent', approved_at = now(), approved_by = '00000000-0000-0000-0000-00000000000a' where id = '31000000-0000-0000-0000-000000000001'; commit;
update _e5 set son = (select max(id) from events) where ad = 'S1';
-- S2 · RECLA KENDİLİĞİNDEN · zamanlı iş: AYNI yazımlar, oturum sahibi yok.
insert into _e5 select 'S2', coalesce(max(id), 0), null from events;
begin; set local role service_role; select set_config('request.jwt.claims', '{"role":"service_role","iss":"supabase"}', true), set_config('request.headers', '{"x-client-info":"supabase-js/2","x-recla-uc":"scheduled/queued-retry","x-recla-aktor":"cron"}', true);
update messages set status = 'sent', sent_at = now() where id = '71000000-0000-0000-0000-000000000002'; commit;
begin; set local role service_role; select set_config('request.jwt.claims', '{"role":"service_role","iss":"supabase"}', true), set_config('request.headers', '{"x-client-info":"supabase-js/2","x-recla-uc":"scheduled/queued-retry","x-recla-aktor":"cron"}', true);
update batches set status = 'sent' where id = '31000000-0000-0000-0000-000000000002'; commit;
update _e5 set son = (select max(id) from events) where ad = 'S2';
create temp view _e5iz as select a.ad, e.id, e.type, e.actor, e.owner_id, e.ref_id, e.payload from _e5 a join events e on e.id > a.bas and e.id <= a.son;
create temp view _e5imza as select ad, string_agg(type || '|' || coalesce(actor, '') || '|' || (payload - 'alan')::text || '|' || coalesce((payload->'alan')::text, ''), ';' order by id) as imza from _e5iz group by ad;
insert into _sonuc select 'T57',
  (select imza from _e5imza where ad = 'S1') is distinct from (select imza from _e5imza where ad = 'S2')
  and (select count(*) = 3 and bool_and(actor = 'owner' and owner_id = '10000000-0000-0000-0000-00000000000a' and payload->>'uc' = 'approve-batch' and payload->'oturum' = 'true'::jsonb and payload->>'yol' = 'api') from _e5iz where ad = 'S1')
  and (select count(*) = 2 and bool_and(actor = 'cron' and payload->>'uc' = 'scheduled/queued-retry' and not (payload ? 'oturum') and payload->>'yol' = 'api') from _e5iz where ad = 'S2')
  and (select count(*) from _e5iz where ad = 'S1' and type = 'is.durum' and payload->>'eski' = 'awaiting_approval' and payload->>'yeni' = 'sent') = 1
  and (select count(*) from _e5iz where ad = 'S2' and type = 'is.durum' and payload->>'eski' = 'awaiting_approval' and payload->>'yeni' = 'sent') = 1,
  'S1: ' || coalesce((select string_agg(type || ' ' || coalesce(actor, 'BOS') || ' ' || coalesce(payload->>'uc', '-'), ',' order by id) from _e5iz where ad = 'S1'), 'iz yok')
  || ' · S2: ' || coalesce((select string_agg(type || ' ' || coalesce(actor, 'BOS') || ' ' || coalesce(payload->>'uc', '-'), ',' order by id) from _e5iz where ad = 'S2'), 'iz yok');
insert into _sonuc select 'T58', (select approved_by = '00000000-0000-0000-0000-00000000000a' and approved_at is not null from batches where id = '31000000-0000-0000-0000-000000000001')
  and (select approved_by is null from batches where id = '31000000-0000-0000-0000-000000000002'),
  'sahip: ' || coalesce((select approved_by::text from batches where id = '31000000-0000-0000-0000-000000000001'), 'BOS') || ' · zamanlı: ' || coalesce((select approved_by::text from batches where id = '31000000-0000-0000-0000-000000000002'), 'BOS');
-- T59 · başlık veritabanına ulaşmadıysa (eski sunucu · kapıda düşen başlık) onay satırı yine sahibini taşır: batches.approved_by.
-- Kimlik satırın sahibine ait değilse (B'nin giriş kimliği A'nın partisinde) aktör BOŞ kalır.
insert into _e5 select 'S3', coalesce(max(id), 0), null from events;
begin; set local role service_role; select set_config('request.jwt.claims', '{"role":"service_role"}', true), set_config('request.headers', '{"x-client-info":"supabase-js/2"}', true);
update batches set status = 'approved', approved_at = now(), approved_by = '00000000-0000-0000-0000-00000000000a' where id = '31000000-0000-0000-0000-000000000003'; commit;
update _e5 set son = (select max(id) from events) where ad = 'S3';
insert into _e5 select 'S4', coalesce(max(id), 0), null from events;
begin; set local role service_role; select set_config('request.jwt.claims', '{"role":"service_role"}', true), set_config('request.headers', '{"x-client-info":"supabase-js/2"}', true);
update batches set status = 'approved', approved_at = now(), approved_by = '00000000-0000-0000-0000-00000000000b' where id = '31000000-0000-0000-0000-000000000004'; commit;
update _e5 set son = (select max(id) from events) where ad = 'S4';
insert into _sonuc select 'T59',
  (select count(*) = 1 and bool_and(actor = 'owner' and payload->>'kanit' = 'onay_alani' and payload->>'yol' = 'api' and not (payload ? 'uc') and not (payload ? 'oturum')) from _e5iz where ad = 'S3' and type = 'is.durum')
  and (select count(*) = 1 and bool_and(actor is null and payload->>'yol' = 'api') from _e5iz where ad = 'S3' and type = 'sunucu.yazim')
  and (select count(*) = 1 and bool_and(actor is null and not (payload ? 'kanit')) from _e5iz where ad = 'S4' and type = 'is.durum'),
  coalesce((select string_agg(ad || ' ' || type || ' ' || coalesce(actor, 'BOS') || ' ' || coalesce(payload->>'kanit', '-'), ',' order by id) from _e5iz where ad in ('S3', 'S4')), 'iz yok');
-- T61 · sahte bildirim okunmaz: (a) ziyaretçi (anon) başlıkla kendini zamanlı iş ve sahip diye yazdıramaz · (b) kiracı (JWT) başlıkla
-- kendini Recla diye yazdıramaz · (c) sunucu B'nin kimliğini A'nın satırında bildirirse aktör BOŞ · (d) kimliksiz 'owner' BOŞ ·
-- (e) sözlük dışı aktör ve biçimsiz uç adı yazılmaz.
insert into _e5 select 'S5a', coalesce(max(id), 0), null from events;
begin; set local role anon; select set_config('request.jwt.claims', '{"role":"anon"}', true), set_config('request.headers', '{"x-recla-uc":"scheduled/queued-retry","x-recla-aktor":"cron","x-recla-uid":"00000000-0000-0000-0000-00000000000a"}', true);
insert into public._t61 (id, owner_id, ad) values ('61000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-00000000000a', 'GIZLIE3'); commit;
update _e5 set son = (select max(id) from events) where ad = 'S5a';
insert into _e5 select 'S5b', coalesce(max(id), 0), null from events;
begin; set local role authenticated; select set_config('request.jwt.claims', '{"role":"authenticated","sub":"00000000-0000-0000-0000-00000000000a"}', true), set_config('request.headers', '{"x-recla-uc":"scheduled/queued-retry","x-recla-aktor":"cron"}', true);
update leads set score = 61 where id = '51000000-0000-0000-0000-000000000001'; commit;
update _e5 set son = (select max(id) from events) where ad = 'S5b';
insert into _e5 select 'S5c', coalesce(max(id), 0), null from events;
begin; set local role service_role; select set_config('request.jwt.claims', '{"role":"service_role"}', true), set_config('request.headers', '{"x-recla-uc":"approve-batch","x-recla-aktor":"owner","x-recla-uid":"00000000-0000-0000-0000-00000000000b"}', true);
update leads set score = 62 where id = '51000000-0000-0000-0000-000000000001'; commit;
update _e5 set son = (select max(id) from events) where ad = 'S5c';
insert into _e5 select 'S5d', coalesce(max(id), 0), null from events;
begin; set local role service_role; select set_config('request.jwt.claims', '{"role":"service_role"}', true), set_config('request.headers', '{"x-recla-uc":"approve-batch","x-recla-aktor":"owner"}', true);
update leads set score = 63 where id = '51000000-0000-0000-0000-000000000001'; commit;
update _e5 set son = (select max(id) from events) where ad = 'S5d';
insert into _e5 select 'S5e', coalesce(max(id), 0), null from events;
begin; set local role service_role; select set_config('request.jwt.claims', '{"role":"service_role"}', true), set_config('request.headers', '{"x-recla-uc":"Bozuk Uc; drop","x-recla-aktor":"system","x-recla-uid":"uuid-degil"}', true);
update leads set score = 64 where id = '51000000-0000-0000-0000-000000000001'; commit;
update _e5 set son = (select max(id) from events) where ad = 'S5e';
insert into _sonuc select 'T61',
  (select count(*) = 1 and bool_and(actor is null and payload->>'yol' = 'ziyaretci' and not (payload ? 'uc') and not (payload ? 'oturum')) from _e5iz where ad = 'S5a')
  and (select count(*) = 1 and bool_and(type = 'app.yazim' and actor = 'owner' and not (payload ? 'uc')) from _e5iz where ad = 'S5b')
  and (select count(*) = 1 and bool_and(actor is null and payload->>'uc' = 'approve-batch' and not (payload ? 'oturum')) from _e5iz where ad = 'S5c')
  and (select count(*) = 1 and bool_and(actor is null and not (payload ? 'oturum')) from _e5iz where ad = 'S5d')
  and (select count(*) = 1 and bool_and(actor is null and not (payload ? 'uc') and not (payload ? 'oturum') and payload::text !~ '(Bozuk|drop|uuid-degil)') from _e5iz where ad = 'S5e'),
  coalesce((select string_agg(ad || ' ' || type || ' ' || coalesce(actor, 'BOS') || ' ' || coalesce(payload->>'uc', '-') || ' ' || coalesce(payload->>'yol', '-'), ',' order by id) from _e5iz where ad like 'S5%'), 'iz yok');
-- T62 · doğrudan bağlantı (akış) kendini işlem içi ayarla bildirebilir: YALNIZ cron | engine. Sahip ya da model adına yazamaz.
-- service_role isteğinde aynı ayar okunmaz (yalnız başlık).
insert into _e5 select 'S6a', coalesce(max(id), 0), null from events;
begin; set local recla.uc = 'n8n/batch-fire'; set local recla.aktor = 'engine';
update batches set status = 'sending' where id = '31000000-0000-0000-0000-000000000005'; commit;
update _e5 set son = (select max(id) from events) where ad = 'S6a';
insert into _e5 select 'S6b', coalesce(max(id), 0), null from events;
begin; set local recla.uc = 'n8n/batch-fire'; set local recla.aktor = 'owner';
update batches set status = 'sent' where id = '31000000-0000-0000-0000-000000000005'; commit;
begin; set local recla.uc = 'n8n/batch-fire'; set local recla.aktor = 'model';
update batches set status = 'cancelled' where id = '31000000-0000-0000-0000-000000000005'; commit;
update _e5 set son = (select max(id) from events) where ad = 'S6b';
insert into _e5 select 'S6c', coalesce(max(id), 0), null from events;
begin; set local recla.uc = 'n8n/sahte'; set local recla.aktor = 'cron'; set local role service_role; select set_config('request.jwt.claims', '{"role":"service_role"}', true), set_config('request.headers', '{"x-client-info":"supabase-js/2"}', true);
update batches set status = 'sending' where id = '31000000-0000-0000-0000-000000000006'; commit;
update _e5 set son = (select max(id) from events) where ad = 'S6c';
insert into _sonuc select 'T62',
  (select count(*) = 1 and bool_and(actor = 'engine' and payload->>'uc' = 'n8n/batch-fire' and payload->>'yol' = 'dogrudan' and payload->>'kim' = 'postgres') from _e5iz where ad = 'S6a' and type = 'is.durum')
  and (select count(*) = 2 and bool_and(actor is null and payload->>'uc' = 'n8n/batch-fire' and payload->>'yol' = 'dogrudan') from _e5iz where ad = 'S6b' and type = 'is.durum')
  and (select count(*) = 1 and bool_and(actor is null and not (payload ? 'uc') and payload->>'yol' = 'api') from _e5iz where ad = 'S6c' and type = 'is.durum'),
  coalesce((select string_agg(ad || ' ' || coalesce(actor, 'BOS') || ' ' || coalesce(payload->>'uc', '-') || ' ' || coalesce(payload->>'yol', '-'), ',' order by id) from _e5iz where ad like 'S6%' and type = 'is.durum'), 'iz yok');
-- T63 · bozuk başlık metni yazımı DURDURMAZ: bildirim yok sayılır, iz aktörsüz yazılır.
insert into _e5 select 'S7', coalesce(max(id), 0), null from events;
begin; set local role service_role; select set_config('request.jwt.claims', '{"role":"service_role"}', true), set_config('request.headers', 'bozuk{"x-recla-aktor":', true);
update batches set status = 'sending' where id = '31000000-0000-0000-0000-000000000007'; commit;
begin; set local role service_role; select set_config('request.jwt.claims', '{"role":"service_role"}', true), set_config('request.headers', '["x-recla-aktor","cron"]', true);
update batches set status = 'sent' where id = '31000000-0000-0000-0000-000000000007'; commit;
update _e5 set son = (select max(id) from events) where ad = 'S7';
insert into _sonuc select 'T63', (select status = 'sent' from batches where id = '31000000-0000-0000-0000-000000000007')
  and (select count(*) = 2 and bool_and(actor is null and payload->>'yol' = 'api' and not (payload ? 'uc')) from _e5iz where ad = 'S7' and type = 'is.durum'),
  coalesce((select status::text from batches where id = '31000000-0000-0000-0000-000000000007'), 'yok') || ' · ' || coalesce((select string_agg(coalesce(actor, 'BOS') || ' ' || payload::text, ',' order by id) from _e5iz where ad = 'S7'), 'yazım durdu ya da izsiz');
-- T65 · sunucu, oturumunu doğruladığı sahibin isteğinde sahipsiz bir satır yazdı: iz o hesabın, aktör owner.
insert into _e5 select 'S8', coalesce(max(id), 0), null from events;
begin; set local role service_role; select set_config('request.jwt.claims', '{"role":"service_role"}', true), set_config('request.headers', '{"x-recla-uc":"owner/manual-send","x-recla-aktor":"owner","x-recla-uid":"00000000-0000-0000-0000-00000000000a"}', true);
insert into email_suppressions (email, reason) values ('e3sahipsiz@gizli.com', 'hard_bounce'); commit;
update _e5 set son = (select max(id) from events) where ad = 'S8';
insert into _sonuc select 'T65', count(*) = 1 and bool_and(owner_id = '10000000-0000-0000-0000-00000000000a' and actor = 'owner' and payload->>'uc' = 'owner/manual-send' and payload->'oturum' = 'true'::jsonb and payload::text !~ 'gizli'),
  coalesce(string_agg(coalesce(owner_id::text, 'sahipsiz') || ' ' || coalesce(actor, 'BOS') || ' ' || payload::text, ','), 'iz yok') from _e5iz where ad = 'S8';
-- T66 · oturum silme sunucu üstünden: sahibin isteğiyse "owner" · bildirilmediyse BOŞ ('system' değil) · sohbette Recla'nın seçtiği
-- aracın yazımı 'model' (sahibin doğrulanmış oturumunda).
insert into _e5 select 'S9a', coalesce(max(id), 0), null from events;
begin; set local role service_role; select set_config('request.jwt.claims', '{"role":"service_role"}', true), set_config('request.headers', '{"x-recla-uc":"chat/sessions","x-recla-aktor":"owner","x-recla-uid":"00000000-0000-0000-0000-00000000000a"}', true);
delete from chat_sessions where id = '21000000-0000-0000-0000-000000000001'; commit;
update _e5 set son = (select max(id) from events) where ad = 'S9a';
insert into _e5 select 'S9b', coalesce(max(id), 0), null from events;
begin; set local role service_role; select set_config('request.jwt.claims', '{"role":"service_role"}', true), set_config('request.headers', '{"x-client-info":"supabase-js/2"}', true);
delete from chat_sessions where id = '21000000-0000-0000-0000-000000000002'; commit;
update _e5 set son = (select max(id) from events) where ad = 'S9b';
insert into _e5 select 'S9c', coalesce(max(id), 0), null from events;
begin; set local role service_role; select set_config('request.jwt.claims', '{"role":"service_role"}', true), set_config('request.headers', '{"x-recla-uc":"chat/arac","x-recla-aktor":"model","x-recla-uid":"00000000-0000-0000-0000-00000000000a"}', true);
update leads set status = 'queued' where id = '51000000-0000-0000-0000-000000000002'; commit;
update _e5 set son = (select max(id) from events) where ad = 'S9c';
insert into _sonuc select 'T66',
  (select count(*) = 1 and bool_and(actor = 'owner' and payload->>'uc' = 'chat/sessions' and payload->'oturum' = 'true'::jsonb) from _e5iz where ad = 'S9a' and type = 'app.oturum_silindi')
  and (select count(*) = 1 and bool_and(actor is null and payload->>'yol' = 'api' and not (payload ? 'uc')) from _e5iz where ad = 'S9b' and type = 'app.oturum_silindi')
  and (select count(*) = 1 and bool_and(actor = 'model' and payload->>'uc' = 'chat/arac' and payload->'oturum' = 'true'::jsonb) from _e5iz where ad = 'S9c' and type = 'sunucu.yazim'),
  coalesce((select string_agg(ad || ' ' || type || ' ' || coalesce(actor, 'BOS') || ' ' || coalesce(payload->>'uc', '-'), ',' order by id) from _e5iz where ad like 'S9%'), 'iz yok');
-- T64 · okuyucu: KİM'in dayanağı kapalı alanlarla döner (uc · oturum · yol · kanit); giriş kimliği ve başlık adı ne izde ne okuyucuda.
set role authenticated; select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-00000000000a', false);
create temp table _a6 as select kaynak_izi_oku(null, 200) as j;
reset role; select set_config('request.jwt.claim.sub','', false);
insert into _sonuc select 'T64',
  (j->>'surum')::int = 3
  and exists (select 1 from jsonb_array_elements(j->'satirlar') x where x->>'tur' = 'is.durum' and x->>'aktor' = 'owner' and x->>'uc' = 'approve-batch' and x->'oturum' = 'true'::jsonb and x->>'yol' = 'api' and x->>'yeni' = 'sent')
  and exists (select 1 from jsonb_array_elements(j->'satirlar') x where x->>'tur' = 'is.durum' and x->>'aktor' = 'cron' and x->>'uc' = 'scheduled/queued-retry' and not (x ? 'oturum'))
  and exists (select 1 from jsonb_array_elements(j->'satirlar') x where x->>'tur' = 'is.durum' and x->>'aktor' = 'owner' and x->>'kanit' = 'onay_alani')
  and exists (select 1 from jsonb_array_elements(j->'satirlar') x where x->>'tur' = 'is.durum' and x->'aktor' = 'null'::jsonb and x->>'yol' = 'api')
  and exists (select 1 from jsonb_array_elements(j->'satirlar') x where x->>'tur' = 'sunucu.yazim' and x->>'aktor' = 'owner' and x->>'uc' = 'approve-batch' and x->>'tablo' = 'messages')
  and exists (select 1 from jsonb_array_elements(j->'satirlar') x where x->>'tur' = 'app.oturum_silindi' and x->>'aktor' = 'owner' and x->>'uc' = 'chat/sessions')
  and j::text !~* '(adina|bildirilen|x-recla|00000000-0000-0000-0000-00000000000[ab]|GIZLIE3)'
  and (select count(*) from events e, _e5 a where a.ad = 'S1' and e.id > a.bas and e.payload::text ~* '(adina|bildirilen|x-recla|00000000-0000-0000-0000-00000000000[ab]|GIZLIE3)') = 0,
  left((select string_agg(x::text, ' ') from jsonb_array_elements(j->'satirlar') x where x->>'tur' = 'is.durum' and x ? 'uc'), 160) from _a6;
-- T60 · 'system' tahmini 0: bu göçün tetiklerinin yazdığı dört türde, bütün sınama boyunca.
insert into _sonuc select 'T60', count(*) filter (where actor = 'system') = 0 and count(*) > 30 and count(*) filter (where actor is null) > 0 and count(*) filter (where actor = 'owner') > 0,
  count(*) filter (where actor = 'system')::text || ' system · ' || count(*) filter (where actor is null)::text || ' boş · ' || count(*)::text || ' satır'
  from events where type in ('is.durum', 'sunucu.yazim', 'app.oturum_silindi', 'ayar.robot_defteri');
-- T56 · KVKK: giriş hesabı silinir → sahip, kayıtları ve izleri kaskadla gider; giriş izi sahipsiz ve kimliksiz kalır; silme durmaz.
create temp table _e56_once as select coalesce(max(id), 0) as id from events;
delete from auth.users where id = '00000000-0000-0000-0000-00000000000c';
insert into _sonuc select 'T56', (select count(*) from owners where id = '10000000-0000-0000-0000-00000000000c') = 0
  and (select count(*) from events where owner_id = '10000000-0000-0000-0000-00000000000c') = 0
  and (select count(*) from events where id > (select id from _e56_once) and owner_id is null and payload->>'tablo' = 'auth.users' and payload->>'islem' = 'sil' and ref_id is null and payload::text !~ '0000000c') = 1,
  (select coalesce(string_agg(coalesce(owner_id::text, 'sahipsiz') || ' ' || payload::text, ';'), 'iz yok') from events where id > (select id from _e56_once));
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
  T42: 'bozuk JWT metni (canlı auth.uid() hata verir) yazımı durdurmaz, iz yol diger ile yazılır', T43: 'etkinlik yoklaması (last_active_at) debug',
  T44: 'oturumlu rpc\'nin yazdığı izlenmeyen tablo yine izde (app.yazim)', T45: 'çift iz yok (sohbet · parti) · değişmeyen satır izsiz',
  T46: 'public\'teki her tablo (events · app_robot_eslesme hariç) ekle/değiştir/sil + boşaltma tetiğinde · okuyucu kapsamı aynı sayar', T47: 'okuyucu: sunucu izi kapalı alanlarla, değer yok',
  T48: 'kaskad silme ayrıca izlenmez (aday silindi izde, bağlı denetim satırı değil)',
  T49: 'uuid olmayan sub: sunucu yazımı ve cevap düşmez, iz yazılır', T50: 'robot defteri yazımları izde (sahipsiz · yalnız Recla hesabı · sayaç ayrıntı · değer yok)',
  T51: 'ayrıntı (debug) varsayılan listede yok, sayısı var, istenince listelenir', T52: 'boşaltma (TRUNCATE) izde, sahipsiz uyarı',
  T52b: 'events boşaltılamaz', T53: 'giriş hesabı değişikliği sahibinin izinde (sütun adı) · iz yazılamazsa giriş durmaz',
  T54: 'sonradan açılan tablo kendiliğinden izde · tipi kaymış sütun yazımı durdurmaz · tamsayı kimlik', T55: 'kapsam katalogdan ölçülür; izlenmeyen tablo sayılır, adı yalnız Recla hesabında',
  T56: 'KVKK: giriş hesabı silinir, iz kimliksiz kalır, silme durmaz',
  T57: 'E3 AKTÖR · sahibin onayı ile zamanlı işin izi FARKLI (owner · approve-batch · oturum ↔ cron · scheduled)',
  T58: 'E3 AKTÖR · sahibin onayladığı partide approved_by dolu, zamanlı işin partisinde boş',
  T59: 'E3 AKTÖR · başlık ulaşmasa da onay satırı sahibini approved_by\'dan taşır; başkasının kimliği sahip yapmaz',
  T60: 'E3 AKTÖR · bu göçün tetiklerinde aktörü system olan satır 0',
  T61: 'E3 AKTÖR · sahte bildirim okunmaz (ziyaretçi · kiracı · başka hesabın kimliği · kimliksiz owner · sözlük dışı)',
  T62: 'E3 AKTÖR · doğrudan bağlantı yalnız cron/engine bildirebilir; service_role isteğinde işlem içi ayar okunmaz',
  T63: 'E3 AKTÖR · bozuk başlık metni yazımı durdurmaz, iz aktörsüz yazılır',
  T64: 'E3 AKTÖR · okuyucu KİM\'in dayanağını kapalı alanlarla döner; giriş kimliği ne izde ne okuyucuda',
  T65: 'E3 AKTÖR · sahibin oturumunda yazılan sahipsiz satırın izi o hesabın',
  T66: 'E3 AKTÖR · sunucu üstünden oturum silme: sahibinse owner, bildirilmediyse boş; sohbet aracı model',
};

// Supabase'in auth.uid() tanımı (canlıda; request.jwt.claim.sub ya da request.jwt.claims ->> 'sub', ::uuid). 0071 aynı ayarla
// oturum taklidi yapar (supabase/migrations/0071:94-116).
const CANLI_AUTH_UID = `create or replace function auth.uid() returns uuid language sql stable as $$
  select coalesce(nullif(current_setting('request.jwt.claim.sub', true), ''),
                  (nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'sub'))::uuid $$;`;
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
  // Shim'in auth.uid()'i yalnız request.jwt.claim.sub okur; canlı Supabase request.jwt.claims'i ::jsonb'ye çevirir (bozuk metinde
  // HATA verir). Taban canlının tanımıyla kurulur: tetiklerin bozuk JWT'de yazımı düşürmediği canlıdaki gibi sınanır (doğrulayıcı 29 Eyl).
  psql('aki_taban', CANLI_AUTH_UID, true);
  psql('aki_taban', `alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
alter default privileges in schema public grant all on functions to anon, authenticated, service_role;
alter default privileges in schema public grant all on sequences to anon, authenticated, service_role;`, true);
  // Taban: 0090'dan ÖNCE gelen göçlerin HEPSİ + canlıda önceden uygulanmış sonrakiler (CANLI_SONRA), dosya adı sırasıyla.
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
  for (const l of r.stdout.split('\n')) { const m = l.match(/^(GECTI|KALDI)\|(T\d\d[a-z]?)\|(.*)$/); if (m) s[m[2]] = { gecti: m[1] === 'GECTI', not: m[3] }; }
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

test('K2 · K5 · E3 AKTÖR · göç 0090 yerelde (shim + canlı auth.uid() + 0001…0089 + 0091 + 0093 + 0090): T01-T66 yeşil', { skip: pgAtla() }, () => {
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
  assert.deepEqual(PG.taban.filter((f) => f < path.basename(GOC_AD)), GOCLER.filter((f) => f < path.basename(GOC_AD)), 'taban 0090\'dan önceki göçlerin tamamı değil');
  assert.ok(PG.taban.every((f, i) => i === 0 || PG.taban[i - 1] < f), 'taban sırasız');
  // Canlıda önceden uygulanmış sonrakiler (0091 · 0093) tabanda; canlıda olmayan (0092) tabanda YOK (denetçi 3 Eki: taban 0091'i dışlıyordu).
  assert.deepEqual(CANLI_SONRA.filter((f) => GOCLER.includes(f)), CANLI_SONRA, 'CANLI_SONRA göçlerinden biri diskte yok');
  assert.deepEqual(PG.taban.filter((f) => f > path.basename(GOC_AD)), CANLI_SONRA, 'taban canlıda uygulanmış 0091/0093\'ü içermiyor');
  assert.equal(sorgu('aki_taban', "select (to_regclass('public.robot_canli_nabiz') is not null)::text || ' ' || (to_regclass('public.outreach_jeton') is null)::text"), 'true true');
  // Taban = canlının 3 Eki hâli: 0089'un ve 0091'in nesneleri var, 0090'ınkiler yok.
  assert.equal(sorgu('aki_taban', "select (to_regclass('public.robot_hareket_sayac') is not null)::text || ' ' || (to_regclass('public.app_robot_eslesme') is null)::text || ' ' || (to_regprocedure('public.kaynak_izi_oku(bigint,integer,boolean)') is null)::text"), 'true true true');
  // 0090 tek dosya olarak, hata durdurmalı, iki kez: temiz.
  assert.equal(psql('postgres', 'create database aki_e1 template aki_taban;').status, 0);
  psql('aki_e1', GOC, true, '0090 ×1'); psql('aki_e1', GOC, true, '0090 ×2');
  assert.equal(sorgu('aki_e1', "select (to_regclass('public.app_robot_eslesme') is not null)::text || ' ' || (to_regprocedure('public.kaynak_izi_oku(bigint,integer,boolean)') is not null)::text"), 'true true');
  psql('postgres', 'drop database aki_e1;');
  // Kırmızı: 0089 yoksa (sayaç okuyucusu yok) 0090 yarım kalmaz, DURUR: bağımlılık açık.
  assert.equal(psql('postgres', 'create database aki_e1k template aki_taban;').status, 0);
  psql('aki_e1k', 'drop function robot_hareket_sayac_oku();', true);
  const k = psql('aki_e1k', GOC, false);
  assert.match(k.stderr, /robot_hareket_sayac_oku/, '0089 yokken 0090 hatasız koştu');
  psql('postgres', 'drop database aki_e1k;');
});

// ── E2′ nabız seli (denetçi 3 Eki): 0091 robot_canli_nabiz gözcünün saniyede 1'e kadar UPSERT ettiği tek satır (canlıda ≈ 6.100/gün
// [TÜRETİLDİ]). 'info' sayılınca Recla hesabının varsayılan 50 satırının 47'si nabızdı; sahibin ve Recla'nın işi listeden düşüyordu.
// Ölçüt: 60 nabızdan sonra varsayılan listede nabız 0, sahibin ve Recla'nın satırları görünür; nabız SİLİNMEZ (kayıtta 60, ayrıntı
// sayısında ≥ 60, 'listede göster' ile listede). Nabız robots/pano.json'daki gerçek basılı nabızdır (0091 sınamasıyla aynı kaynak).
const PANO_NABIZ = JSON.parse(oku('robots/pano.json')).nabiz;
function nabizSeli(goc) {
  pgKur();
  psql('postgres', 'drop database if exists aki_nabiz;', true);
  psql('postgres', 'create database aki_nabiz template aki_taban;', true);
  psql('aki_nabiz', goc, true, '0090');
  const A = "'10000000-0000-0000-0000-00000000000a'", UA = '00000000-0000-0000-0000-00000000000a';
  const nabiz = "'" + JSON.stringify(PANO_NABIZ).replace(/'/g, "''") + "'::jsonb";
  psql('aki_nabiz', `
insert into auth.users (id, email) values ('${UA}', 'a@x');
insert into owners (id, auth_user_id, business_name) values (${A}, '${UA}', 'Recla');
insert into app_robot_eslesme (owner_id, sahip) values (${A}, 'recla');
insert into chat_sessions (id, owner_id) values ('20000000-0000-0000-0000-00000000000a', ${A});
insert into leads (id, owner_id, business_name) values ('51000000-0000-0000-0000-000000000001', ${A}, 'GIZLINABIZ');
-- sahibin işi (oturumlu): komut + kayıt değişikliği
begin; set local role authenticated; select set_config('request.jwt.claims', '{"role":"authenticated","sub":"${UA}"}', true);
insert into chat_messages (owner_id, session_id, role, content) values (${A}, '20000000-0000-0000-0000-00000000000a', 'user', 'komut');
update owners set business_name = 'Recla Yazılım' where id = ${A}; commit;
-- Recla'nın kendiliğinden işi (zamanlı)
begin; set local role service_role; select set_config('request.jwt.claims', '{"role":"service_role"}', true), set_config('request.headers', '{"x-recla-uc":"scheduled/followup-scan","x-recla-aktor":"cron"}', true);
update leads set score = 7 where id = '51000000-0000-0000-0000-000000000001'; commit;
-- 60 nabız (gözcü yolu: service_role → robot_canli_yaz; her biri ayrı işlemde)
${Array.from({ length: 60 }, (_, i) => `begin; set local role service_role; select set_config('request.jwt.claims', '{"role":"service_role"}', true); select robot_canli_yaz(jsonb_set(${nabiz}, '{n}', '${i + 1}')); commit;`).join('\n')}
`, true, 'nabız düzeneği');
  const oku50 = (ayrinti) => JSON.parse(sorgu('aki_nabiz', `begin; set local role authenticated; select set_config('request.jwt.claims', '{"role":"authenticated","sub":"${UA}"}', true) is null; select kaynak_izi_oku(null, 50, ${ayrinti})::text; commit;`).split('\n').filter((l) => l.startsWith('{'))[0]);
  const v = oku50(false), va = oku50(true);
  const kayit = Number(sorgu('aki_nabiz', "select count(*) from events where type = 'sunucu.yazim' and payload->>'tablo' = 'robot_canli_nabiz'"));
  psql('postgres', 'drop database aki_nabiz;');
  const nab = (j) => j.satirlar.filter((x) => x.tablo === 'robot_canli_nabiz').length;
  return { satir: v.satirlar.length, nabiz: nab(v), sahip: v.satirlar.filter((x) => x.aktor === 'owner').length,
           recla: v.satirlar.filter((x) => x.aktor === 'cron').length, ayrinti: v.ayrinti && v.ayrinti.sayi_24sa,
           listedeNabiz: nab(va), kayit, son: v.son_hareket };
}
test('E2′ nabız seli: 60 canlı pano nabzından sonra Recla hesabının 50 satırında nabız 0, sahibin ve Recla\'nın işi görünür; nabız kayıtta (silinmez)', { skip: pgAtla() }, (t) => {
  const y = nabizSeli(GOC);
  assert.equal(y.kayit, 60, 'her nabız kayda düşmeli (silme yok): ' + JSON.stringify(y));
  assert.equal(y.nabiz, 0, 'varsayılan listede nabız: ' + JSON.stringify(y));
  assert.ok(y.sahip >= 2 && y.recla >= 1, 'sahibin/Recla\'nın işi listede yok: ' + JSON.stringify(y));
  assert.ok(y.ayrinti >= 60, 'ayrıntı sayısı nabızları saymıyor: ' + JSON.stringify(y));
  assert.ok(y.listedeNabiz >= 40, '"listede göster" nabızları göstermiyor: ' + JSON.stringify(y));
  // Kırmızı: nabız ayrıntı sınıfında değilse (3 Eki öncesi 0090) 50 satırın ≥ 40'ı nabız, sahibin işi listeden düşer.
  const eski = GOC.replace(",\n                                   'robot_canli_nabiz'];", '];');
  assert.notEqual(eski, GOC);
  const k = nabizSeli(eski);
  assert.ok(k.nabiz >= 40 && k.sahip === 0, 'kırmızı tutmadı (eski sürümde nabız seli görünmedi): ' + JSON.stringify(k));
  t.diagnostic('yeni ' + JSON.stringify(y) + ' · eski ' + JSON.stringify(k));
});

// ── E4 (denetçi 3 Eki 4. tur): 0092'nin ret fonksiyonu GİRİŞSİZ (anon) çağrılır; her başarısız deneme ret sayacına yazar, saatlik
// temizlik sayaç satırlarını, gün dönümü eski tuzu siler. 'info' + silme 'warn' iken 60 deneme Recla listesinin 50/50'sini
// dolduruyordu. Ölçüt: 130 + 31 girişsiz deneme ve temizlikten sonra Recla listesinde ret sayacı/tuz satırı ≤ 1 (beklenen 0),
// temizlik uyarısı 0, sahibin ve Recla'nın işi görünür; her yazım yine kayıtta (silinmez).
const RECLA_DUZENEK = (A, UA) => `
insert into auth.users (id, email) values ('${UA}', 'a@x');
insert into owners (id, auth_user_id, business_name) values (${A}, '${UA}', 'Recla');
insert into app_robot_eslesme (owner_id, sahip) values (${A}, 'recla');
insert into chat_sessions (id, owner_id) values ('20000000-0000-0000-0000-00000000000a', ${A});
insert into leads (id, owner_id, business_name) values ('51000000-0000-0000-0000-000000000001', ${A}, 'GIZLINABIZ');
begin; set local role authenticated; select set_config('request.jwt.claims', '{"role":"authenticated","sub":"${UA}"}', true);
insert into chat_messages (owner_id, session_id, role, content) values (${A}, '20000000-0000-0000-0000-00000000000a', 'user', 'komut');
update owners set business_name = 'Recla Yazılım' where id = ${A}; commit;
begin; set local role service_role; select set_config('request.jwt.claims', '{"role":"service_role"}', true), set_config('request.headers', '{"x-recla-uc":"scheduled/followup-scan","x-recla-aktor":"cron"}', true);
update leads set score = 7 where id = '51000000-0000-0000-0000-000000000001'; commit;
`;
function retSeli(goc) {
  pgKur();
  psql('postgres', 'drop database if exists aki_ret;', true);
  psql('postgres', 'create database aki_ret template aki_taban;', true);
  psql('aki_ret', goc, true, '0090');
  for (const f of SONRA_GOC) psql('aki_ret', oku('supabase/migrations/' + f), true, f);
  const A = "'10000000-0000-0000-0000-00000000000a'", UA = '00000000-0000-0000-0000-00000000000a';
  const dene = (ip, adet, bas) => Array.from({ length: adet }, (_, i) => `begin; set local role anon; select set_config('request.jwt.claims', '{"role":"anon"}', true), set_config('request.headers', '{"cf-connecting-ip":"${ip}"}', true); select * from outreach_ret_al('${(bas + i).toString(16).padStart(64, 'f')}'); commit;`).join('\n');
  psql('aki_ret', RECLA_DUZENEK(A, UA) + `
create temp table _r0 as select coalesce(max(id), 0) as m from events;
${dene('203.0.113.7', 130, 1000)}
${dene('198.51.100.9', 31, 5000)}
-- temizlik: sayaç satırları 2 saat, tuz 1 gün geri (yönetici; yazımı da izde) → bir sonraki girişsiz deneme siler
update outreach_ret_sayac set dakika = dakika - interval '2 hours';
update outreach_ret_tuz set gun = current_date - 1;
${dene('203.0.113.7', 1, 9000)}
`, true, 'ret düzeneği');
  const ok = JSON.parse(sorgu('aki_ret', `begin; set local role authenticated; select set_config('request.jwt.claims', '{"role":"authenticated","sub":"${UA}"}', true) is null; select kaynak_izi_oku(null, 50, false)::text; commit;`).split('\n').filter((l) => l.startsWith('{'))[0]);
  const say = (q) => Number(sorgu('aki_ret', q));
  const T = "payload->>'tablo' in ('outreach_ret_sayac', 'outreach_ret_tuz')";
  const r = { liste: ok.satirlar.filter((x) => /^outreach_ret_/.test(x.tablo || '')).length,
              sahip: ok.satirlar.filter((x) => x.aktor === 'owner').length, recla: ok.satirlar.filter((x) => x.aktor === 'cron').length,
              kayit: say(`select count(*) from events where type = 'sunucu.yazim' and ${T}`),
              silme: say(`select count(*) from events where type = 'sunucu.yazim' and ${T} and payload->>'islem' = 'sil'`),
              uyari: say(`select count(*) from events where type = 'sunucu.yazim' and ${T} and severity = 'warn'`),
              sayac: say('select coalesce(sum(deneme), 0) from outreach_ret_sayac') };
  psql('postgres', 'drop database aki_ret;');
  return r;
}
test('E4 ret seli: 162 girişsiz geçersiz ret denemesi + temizlik → Recla listesinde ret sayacı/tuz satırı 0, temizlik uyarısı 0, iş görünür; kayıt silinmez', { skip: pgAtla() }, (t) => {
  const y = retSeli(GOC);
  t.diagnostic('yeni ' + JSON.stringify(y));
  assert.ok(y.liste <= 1, 'Recla listesinde ret sayacı/tuz: ' + JSON.stringify(y));
  assert.equal(y.uyari, 0, 'temizlik uyarı sayıldı: ' + JSON.stringify(y));
  assert.ok(y.silme >= 2, 'temizlik izi yok (sayaç + tuz silmesi kayda düşmeli): ' + JSON.stringify(y));
  assert.ok(y.kayit >= 162, 'her deneme kayıtta olmalı: ' + JSON.stringify(y));
  assert.ok(y.sahip >= 2 && y.recla >= 1, 'sahibin/Recla\'nın işi listede yok: ' + JSON.stringify(y));
  // Kırmızı: geçici sayaç/tuz kuralı yoksa (b1d49c3'ün 0090'ı) liste 50/50 ret sayacı, temizlik uyarı.
  const eski = GOC.replace("    case when tg_table_name = any(c_gecici) then 'debug'\n         when tg_op = 'DELETE' then 'warn'", "    case when tg_op = 'DELETE' then 'warn'");
  assert.notEqual(eski, GOC);
  const k = retSeli(eski);
  t.diagnostic('eski ' + JSON.stringify(k));
  assert.ok(k.liste >= 40 && k.uyari >= 2 && k.sahip === 0, 'kırmızı tutmadı: ' + JSON.stringify(k));
});

// ── E5 (denetçi 3 Eki 4. tur): Kaynak İzi okuması ayrıntı satırı sayısıyla büyümemeli. Eski okuyucu + satır başına işlev çağıran
// politika 200 bin sahipsiz ayrıntı satırında 10-12 sn (RLS'siz 64 ms). Ölçüt: RLS AÇIK, authenticated rolüyle, Recla hesabı ve
// başka hesap, 'listede göster' kapalı/açık: ≤ 500 ms; başka hesap Recla'nın ve sahipsiz satırı GÖRMEZ.
function okumaSuresi(goc, adet) {
  pgKur();
  psql('postgres', 'drop database if exists aki_hiz;', true);
  psql('postgres', 'create database aki_hiz template aki_taban;', true);
  psql('aki_hiz', goc, true, '0090');
  const A = '10000000-0000-0000-0000-00000000000a', B = '10000000-0000-0000-0000-00000000000b';
  psql('aki_hiz', `
insert into auth.users (id, email) values ('00000000-0000-0000-0000-00000000000a','a@x'),('00000000-0000-0000-0000-00000000000b','b@x');
insert into owners (id, auth_user_id, business_name) values ('${A}','00000000-0000-0000-0000-00000000000a','Recla'),('${B}','00000000-0000-0000-0000-00000000000b','Recla');
insert into app_robot_eslesme (owner_id, sahip) values ('${A}', 'recla');
insert into events (owner_id, type, payload, actor, severity, created_at)
  select o, 'sunucu.yazim', '{"tablo":"leads","islem":"degistir","alan":["score"],"yol":"api","kim":"service_role"}', 'cron', 'info', now() - interval '12 days'
    from unnest(array['${A}','${B}']::uuid[]) o, generate_series(1, 60);
insert into events (owner_id, type, payload, severity, created_at)
  select null, 'sunucu.yazim', '{"tablo":"platform_flags","islem":"degistir","alan":["active"],"yol":"dogrudan","kim":"postgres"}', 'info', now() - interval '12 days' from generate_series(1, 60);
insert into events (owner_id, type, payload, severity, created_at)
  select null, 'sunucu.yazim', '{"tablo":"robot_canli_nabiz","islem":"degistir","alan":["nabiz","yazildi"],"yol":"api","kim":"service_role"}', 'debug',
         now() - ((${adet} - g) * interval '1 second') from generate_series(1, ${adet}) g;
analyze events;`, true, 'hız düzeneği');
  const olc = (uid, ayrinti) => {
    const r = psql('aki_hiz', `begin; set local role authenticated; select set_config('request.jwt.claims', '{"role":"authenticated","sub":"${uid}"}', true);
do $$ declare t0 timestamptz; j jsonb; m numeric := 1e9; i int; begin
  for i in 1..3 loop t0 := clock_timestamp(); j := kaynak_izi_oku(null, 50, ${ayrinti}); m := least(m, extract(epoch from clock_timestamp() - t0) * 1000); end loop;
  raise notice 'OLCUM %|%|%|%', round(m), jsonb_array_length(j->'satirlar'),
    (select count(*) from jsonb_array_elements(j->'satirlar') x where x->>'tablo' = 'platform_flags'), coalesce(j->'ayrinti'->>'sayi_24sa', '0');
end $$; commit;`, true, 'okuma');
    const m = r.stderr.match(/OLCUM (\d+)\|(\d+)\|(\d+)\|(\d+)/);
    return { ms: Number(m[1]), satir: Number(m[2]), sahipsiz: Number(m[3]), ayrinti: Number(m[4]) };
  };
  const v = { a: olc('00000000-0000-0000-0000-00000000000a', false), aAy: olc('00000000-0000-0000-0000-00000000000a', true),
              b: olc('00000000-0000-0000-0000-00000000000b', false), bAy: olc('00000000-0000-0000-0000-00000000000b', true) };
  psql('postgres', 'drop database aki_hiz;');
  return v;
}
test('E5 okuma süresi: 200 bin sahipsiz ayrıntı satırında Kaynak İzi okuması RLS açıkken ≤ 500 ms (Recla ve başka hesap, ayrıntı kapalı/açık) · başka hesap sahipsiz satır görmez', { skip: pgAtla() }, (t) => {
  const y = okumaSuresi(GOC, 200000);
  t.diagnostic('yeni ' + JSON.stringify(y));
  for (const [ad, o] of Object.entries(y)) assert.ok(o.ms <= 500 && o.satir === 50, `${ad} yavaş ya da eksik: ` + JSON.stringify(o));
  assert.ok(y.a.sahipsiz > 0 && y.aAy.ayrinti >= 86000, 'Recla hesabı sahipsiz izini/ayrıntı sayısını görmüyor: ' + JSON.stringify(y));
  assert.ok(y.b.sahipsiz === 0 && y.bAy.sahipsiz === 0 && y.bAy.ayrinti === 0, 'başka hesap sahipsiz satır gördü: ' + JSON.stringify(y));
  // Kırmızı: politika işlevleri yine satır başına (b1d49c3'ün politikası) → Recla hesabının okuması saniyeler.
  const eski = GOC.replace("using (owner_id is null and type = 'sunucu.yazim' and (select recla_hesabi_mi()));", "using (owner_id is null and type = 'sunucu.yazim' and recla_hesabi_mi());")
    .replace('for select using (owner_id = (select current_owner_id()));', 'for select using (owner_id = current_owner_id());');
  assert.notEqual(eski, GOC);
  const k = okumaSuresi(eski, 200000);
  t.diagnostic('eski politika ' + JSON.stringify(k));
  assert.ok(k.a.ms > 1000, 'kırmızı tutmadı (satır başına politika yavaşlatmadı): ' + JSON.stringify(k));
});

// 0092 (outreach_*) canlıda YOK: 0090'dan SONRA uygulanınca §8c olay tetiği üç tablosunu da izler, ret yolu çalışır ve iz bırakır.
test('E1′ sıra: canlıda olmayan sonraki göçler (0092) 0090\'dan sonra temiz koşar, yeni tabloları izlenir, okuyucu izsiz 0 der', { skip: pgAtla() }, () => {
  assert.ok(SONRA_GOC.includes('0092_outreach_ret.sql'), '0092 sonraki göçlerde yok');
  psql('postgres', 'drop database if exists aki_sonra;', true);
  psql('postgres', 'create database aki_sonra template aki_taban;', true);
  psql('aki_sonra', GOC, true, '0090');
  for (const f of SONRA_GOC) psql('aki_sonra', oku('supabase/migrations/' + f), true, f);
  // KA22 (#162 · DKS §AO1): main'in 0101'i (denetçi 152 ✗2) abonelikler · odemeler · pcs_money_in_izi'de 0090 iz tetiğini BİLEREK düşürür
  // (events üyelere açık; çalışan ödeme olayını görmesin) ve kendi izini pcs_money_in_izi'ye yazar. İstisna yalnız bu üç tablo;
  // karşılığında: sunucu_% tetiği 0 · abonelikler/odemeler'de kendi iz tetiği var · iz tablosu değişmez.
  const PCS = ['abonelikler', 'odemeler', 'pcs_money_in_izi'];
  const izsiz = sorgu('aki_sonra', `select count(*) from pg_class c join pg_namespace n on n.oid = c.relnamespace
     where n.nspname = 'public' and c.relkind in ('r', 'p') and not c.relispartition and c.relname not in ('events', 'app_robot_eslesme', ${PCS.map((t) => `'${t}'`).join(', ')})
       and not exists (select 1 from pg_trigger g where g.tgrelid = c.oid and g.tgname = 'sunucu_yazim_izi_trg')`);
  const pcs = sorgu('aki_sonra', `select (select count(*) from pg_trigger g join pg_class c on c.oid = g.tgrelid where c.relname in (${PCS.map((t) => `'${t}'`).join(', ')}) and g.tgname like 'sunucu\\_%')
     || ' ' || (select count(*) from pg_trigger g where g.tgname in ('abonelikler_iz_trg', 'odemeler_iz_trg', 'pcs_money_in_izi_degismez_trg'))`);
  const outreach = sorgu('aki_sonra', "select count(*) from pg_trigger g join pg_class c on c.oid = g.tgrelid where c.relname like 'outreach\\_%' and g.tgname in ('sunucu_yazim_izi_trg', 'sunucu_bosaltma_izi_trg')");
  psql('postgres', 'drop database aki_sonra;');
  assert.equal(izsiz, '0', 'izsiz tablo kaldı');
  assert.equal(pcs, '0 3', '0101 istisnası: üç PCS tablosunda sunucu_% tetiği 0, kendi iz tetikleri 3 olmalı');
  assert.equal(outreach, '6', '0092\'nin 3 tablosuna 2\'şer iz tetiği kurulmadı');
});

// ── §0 ön denetim: canlıda events kısıtı bu göçün iz satırını reddederse 0090 HİÇBİR ŞEY değiştirmeden durur ──
// (tetikler kapalı-hata: kısıt kaymış canlıda göç kurulursa Recla'nın bütün yazımları durur; doğrulayıcı 29 Eyl notu)
function onDenetim(goc) {
  pgKur();
  psql('postgres', 'drop database if exists aki_on;', true);
  psql('postgres', 'create database aki_on template aki_taban;', true);
  psql('aki_on', "alter table events add constraint _canli_kayma check (type <> 'sunucu.yazim') not valid;", true);
  const once = sorgu('aki_on', 'select count(*) from events');
  const r = psql('aki_on', '\\set ON_ERROR_STOP 1\n' + goc, false);
  const durum = sorgu('aki_on', "select (to_regclass('public.app_robot_eslesme') is null)::text || ' ' || (select count(*) from pg_trigger where tgname in ('sunucu_yazim_izi_trg', 'app_yazim_izi_trg', 'app_komut_izi_trg'))::text || ' ' || ((select count(*) from events) - " + once + ")::text");
  psql('postgres', 'drop database aki_on;');
  return { durdu: r.status !== 0 && /0090 DURDU: events bu göçün iz satırını kabul etmiyor/.test(r.stderr), durum, stderr: r.stderr.slice(0, 300) };
}
test('§0 ön denetim: canlı events kısıtı iz satırını reddederse 0090 hiçbir şey değiştirmeden durur, deneme satırı kalmaz', { skip: pgAtla() }, () => {
  const y = onDenetim(GOC);
  assert.ok(y.durdu, 'durmadı: ' + y.stderr);
  assert.equal(y.durum, 'true 0 0', 'yarım kaldı ya da deneme satırı kaldı');
  // Kırmızı: ön denetim yoksa göç kısıtı fark etmeden kurulur.
  const bas = GOC.indexOf('-- ── 0 · ön denetim'), son = GOC.indexOf('-- ── 0b ·');
  assert.ok(bas > 0 && son > bas);
  assert.ok(!onDenetim(GOC.slice(0, bas) + GOC.slice(son)).durdu, 'ön denetimsiz göç yine durdu: sınama bir şey yakalamıyor');
});

// §4 · events canlıda önceden TÜM sütunlarıyla yayındaysa (████ canlı katalog okunmadı) 0090 payload'ı yayından çıkarır.
test('§4 Realtime: events önceden payload\'la yayındaysa 0090 sütun listesine çevirir (payload yayında kalmaz)', { skip: pgAtla() }, () => {
  const kur = (goc) => {
    psql('postgres', 'drop database if exists aki_yayin;', true);
    psql('postgres', 'create database aki_yayin template aki_taban;', true);
    psql('aki_yayin', 'alter publication supabase_realtime add table public.events;', true);
    psql('aki_yayin', goc, true, '0090');
    const r = sorgu('aki_yayin', "select array_to_string(attnames, ',') from pg_publication_tables where pubname = 'supabase_realtime' and tablename = 'events'");
    psql('postgres', 'drop database aki_yayin;');
    return r;
  };
  const r = kur(GOC);
  assert.ok(r && !r.split(',').includes('payload') && r.split(',').includes('owner_id'), 'payload yayında kaldı: ' + r);
  // Kırmızı: çevirme adımı yoksa payload yayında kalır.
  const m = GOC.replace("    alter publication supabase_realtime drop table public.events;      -- önceden payload'la yayındaydı: sütun listesine çevrilir\n    v_sutun := null;\n", '');
  assert.notEqual(m, GOC);
  assert.ok(kur(m).split(',').includes('payload'), 'çevirme adımı kalkınca yakalanmadı');
});

const MUTASYON = [
  ['K2 · definer + süzgeçsiz kaynak_izi_oku: B, A\'nın izini görür', ['T07'], (g) => g
    .replace(/(create or replace function kaynak_izi_oku[\s\S]*?)security invoker/, '$1security definer')
    .replace("where e.owner_id = (select sahip from ayar) and e.severity <> 'debug' and e.id < (select once from ayar)", "where e.owner_id is not null and e.severity <> 'debug' and e.id < (select once from ayar)")],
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
    .replace("  if (iz_oturum()->>'uid') is not null then\n    -- Kullanıcı oturumuyla", '  if false then\n    -- Kullanıcı oturumuyla')],
  ['R9 · chat_messages iki tetikten de düşerse tek mesaj silme/düzenleme izsiz', ['T24', 'T25'], (g) => disla(g
    .replace("      ('chat_messages',    'update or delete')) x(tablo, islem)", "      ('chat_messages_yok', 'update or delete')) x(tablo, islem)"), 'chat_messages')],
  ['R5 · silme izi başka kiracının satırını da sayar', ['T06'], (g) => g
    .replace('m.session_id = old.id and m.owner_id = old.owner_id', 'm.session_id = old.id')],
  ['kaskad süzgeci yoksa oturum silme mesaj başına iz yazar (B de A\'nın silmesini kendi izinde görür)', ['T26', 'T07'], (g) => g
    .replace("c.contype = 'f' and c.confdeltype = 'c'", "c.contype = 'f' and c.confdeltype = 'x'")],
  ['tetik derinliği süzgeci yoksa başka tetiğin yazımı da izlenir', ['T28'], (g) => g
    .replace('  if pg_trigger_depth() > 1 then return null; end if;', '')],
  ['tablo yazımında değer kopyası', ['T22'], (g) => g
    .replace("jsonb_build_object('tablo', tg_table_name,", "jsonb_build_object('deger', v_satir, 'tablo', tg_table_name,")],
  ['sunucu yazımı da app.yazim olur (kapsam yalan)', ['T27'], (g) => g
    .replace("  if (iz_oturum()->>'uid') is null then return null; end if;  -- sunucu yazımı", '  -- sunucu yazımı')],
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
  ['E3 · kırmızı: tetiksiz tabloya yazım izsiz kalır (wa_link_codes kurulumdan düşer)', ['T39', 'T46'], (g) => disla(g, 'wa_link_codes')],
  ['E3 · kırmızı: aday tablosu sunucu tetiğinden düşer', ['T37', 'T46'], (g) => disla(g, 'leads')],
  ['E4 · kırmızı: robot defteri tabloları kurulumdan düşer (doğrulayıcı: "robot_hareket ailesi dışarıda")', ['T50', 'T46'], (g) => g
    .replace(KURULUM_DONGUSU, KURULUM_DONGUSU.replace("and c.relname not in ('events', 'app_robot_eslesme')", "and c.relname not in ('events', 'app_robot_eslesme') and c.relname !~ '^robot_hareket'"))],
  ['E4 · kırmızı: tetikte canlı auth.uid() (bozuk JWT sunucu yazımını düşürür; doğrulayıcının çürüttüğü hâl)', ['T42', 'T49'], (g) => g
    .replace("  v_uid := (v_o->>'uid')::uuid;", '  v_uid := auth.uid();')
    .replace("  if (iz_oturum()->>'uid') is not null then\n    -- Kullanıcı oturumuyla", '  if auth.uid() is not null then\n    -- Kullanıcı oturumuyla')],
  ['E4 · kırmızı: iz_oturum JWT metnini hata yakalamadan çevirir', ['T42'], (g) => g
    .replace("    exception when others then\n      v_bozuk := true;                                     -- bozuk JWT metni: yazım durmaz\n    end;", '    end;')],
  ['E4 · kırmızı: okuyucu ayrıntıyı (debug) süzmez: yoklama satırları pencereyi doldurur', ['T50', 'T51'], (g) => g
    .replace("where e.owner_id = (select sahip from ayar) and e.severity <> 'debug' and e.id < (select once from ayar)", "where e.owner_id = (select sahip from ayar) and e.id < (select once from ayar)")
    .replace("and e.owner_id is null and e.type = 'sunucu.yazim' and e.severity <> 'debug' and e.id < (select once from ayar)", "and e.owner_id is null and e.type = 'sunucu.yazim' and e.id < (select once from ayar)")],
  ['E4 · kırmızı: robot sayaç/durum yazımları ayrıntı değil', ['T50'], (g) => g
    .replace("         when tg_table_name = any(c_durum) then 'debug'\n", '')],
  ['E4 · kırmızı: boşaltma (TRUNCATE) izsiz', ['T52', 'T46'], (g) => g
    .replace("  execute format('create trigger sunucu_bosaltma_izi_trg after truncate on %s '\n                 'for each statement execute function sunucu_bosaltma_izi()', p_tablo);\n", '')],
  ['E4 · kırmızı: events boşaltılabilir', ['T52b'], (g) => g
    .replace("create trigger events_bosaltma_yasak_trg\n  before truncate on events\n  for each statement execute function events_bosaltma_yasak();", '')],
  ['E4 · kırmızı: giriş izi kapalı-hata (iz yazılamazsa giriş durur)', ['T53'], (g) => g
    .replace("  exception when others then\n    raise warning '0090 giris_hesabi_izi: iz yazılamadı (%) · giriş durdurulmadı', sqlstate;\n  end;", '  end;')],
  ['E4 · kırmızı: giriş hesabı izlenmez', ['T53', 'T55'], (g) => g
    .replace("    create trigger giris_hesabi_izi_trg after insert or update or delete on auth.users\n      for each row execute function giris_hesabi_izi();", '    null;')],
  ['E4 · kırmızı: sonradan açılan tablo izsiz (olay tetiği yok)', ['T54', 'T55'], (g) => g
    .replace("  create event trigger sunucu_yazim_izi_yeni_tablo_trg on ddl_command_end\n    when tag in ('CREATE TABLE', 'CREATE TABLE AS', 'SELECT INTO')\n    execute function sunucu_yazim_izi_yeni_tablo();", '  null;')],
  ['E4 · kırmızı: sahip sütunu biçim denetimsiz çevrilir (tipi kaymış sütun yazımı durdurur)', ['T54'], (g) => g
    .replace("               when v_satir->>'owner_id' ~* c_uuid then (v_satir->>'owner_id')::uuid\n", "               when v_satir ? 'owner_id' then (v_satir->>'owner_id')::uuid\n")],
  ['E4 · kırmızı: izlenmeyen tablonun adı her kiracıya döner', ['T55'], (g) => g
    .replace("          || case when (select recla from ayar)\n", "          || case when true\n")],
  ['E3 · kırmızı: başka hesabın izi görünür (sahipsiz iz herkese)', ['T40'], (g) => g
    .replace("using (owner_id is null and type = 'sunucu.yazim' and (select recla_hesabi_mi()));", "using (owner_id is null and type = 'sunucu.yazim');")
    .replace("where (select recla from ayar) and e.owner_id is null and e.type = 'sunucu.yazim' and e.severity <> 'debug'", "where e.owner_id is null and e.type = 'sunucu.yazim' and e.severity <> 'debug'")],
  ['E3 · kırmızı: maskesiz alan (satırın değeri ize kopyalanır)', ['T37'], (g) => g
    .replace("      || (v_k->'ek') || v_ek,", "      || (v_k->'ek') || v_ek || jsonb_build_object('deger', v_satir),")],
  ['E3 · kırmızı: okuyucu sunucu izinin ham payload\'ını döner', ['T47'], (g) => g
    .replace("                  'kim', case when e.type = 'sunucu.yazim' then e.payload->>'kim' end))",
             "                  'kim', case when e.type = 'sunucu.yazim' then e.payload->>'kim' end, 'payload', e.payload))")],
  ['E3 · kırmızı: sır anahtar ize yazılır (bağlama kodu)', ['T39'], (g) => g
    .replace("      || (v_k->'ek') || v_ek,", "      || (v_k->'ek') || v_ek || jsonb_strip_nulls(jsonb_build_object('kod', v_satir->>'code')),")],
  ['E3 · kırmızı: çift iz (sohbet · parti §1-§3 süzgeci yok)', ['T45'], (g) => g
    .replace("  if (tg_table_name = 'chat_messages' and tg_op = 'INSERT') or (tg_table_name = 'chat_sessions' and tg_op = 'DELETE')\n     or (tg_table_name = 'batches' and tg_op = 'INSERT') then",
             "  if false then")],
  ['E3 · kırmızı: tetik derinliği süzgeci yok (başka tetiğin yazımı da izlenir)', ['T43'], (g) => g
    .replace("  if pg_trigger_depth() > 1 then return null; end if;      -- başka tetiğin yazımı: asıl hareket zaten izde\n  if (tg_table_name", "  if (tg_table_name")],
  ['E3 · kırmızı: sahip silinirken iz yazılır (KVKK silmesi durur)', ['T16'], (g) => g
    .replace("  if v_sahip is not null and not exists (select 1 from owners o where o.id = v_sahip) then\n    return null;                                            -- sahip silinirken",
             "  if false then\n    return null;                                            -- sahip silinirken")],
  ['E3 · kırmızı: kaskad süzgeci yok (bağlı satırın silinmesi de izlenir)', ['T48'], (g) => {
    const bas = g.indexOf('create or replace function sunucu_yazim_izi()');
    return g.slice(0, bas) + g.slice(bas).replace("c.contype = 'f' and c.confdeltype = 'c'", "c.contype = 'f' and c.confdeltype = 'x'");
  }],
  ['E3 · kırmızı: oturumlu yazım iki tetikte birden izlenir', ['T21'], (g) => g
    .replace("  if v_uid is not null and exists (select 1 from pg_trigger t where t.tgrelid = tg_relid and t.tgname = 'app_yazim_izi_trg'", "  if v_uid is not null and false and exists (select 1 from pg_trigger t where t.tgrelid = tg_relid and t.tgname = 'app_yazim_izi_trg'")],
  ['parti durumu iki kez izlenir', ['T30'], (g) => g
    .replace("       and not (tg_table_name = 'batches' and y.k = 'status');", ';')],
  // ── E3 AKTÖR (30 Eyl) ──
  ['E3 AKTÖR · kırmızı: 186ecdd davranışı (aktör bildirimden değil, boş oturumda system): sahibin onayı ile zamanlı iş ayırt edilemez',
    ['T57', 'T59', 'T60', 'T62', 'T66'], (g) => g
    .replace("    'aktor', case when v_b = 'owner' then case when v_oturumlu then 'owner' end\n                  when v_b in ('model', 'cron', 'engine') then v_b end,",
             "    'aktor', 'system',")],
  ['E3 AKTÖR · kırmızı: bildirim okunmaz (sunucu başlığı yok sayılır)', ['T57', 'T65', 'T66'], (g) => g
    .replace("  if v_yol = 'api' and v_bs is not null then", "  if false and v_bs is not null then")],
  ['E3 AKTÖR · kırmızı: bildirim her rolde okunur (ziyaretçi kendini zamanlı iş diye yazdırır)', ['T61'], (g) => g
    .replace("  if v_yol = 'api' and v_bs is not null then", "  if v_bs is not null then")],
  ['E3 AKTÖR · kırmızı: bildirilen kimlik satırın sahibiyle eşlenmez (başka hesabın kimliği "sen" olur)', ['T61'], (g) => g
    .replace("    v_oturumlu := exists (select 1 from owners o where o.id = p_sahip and o.auth_user_id = (p_o->>'adina')::uuid);",
             "    v_oturumlu := true;")],
  ['E3 AKTÖR · kırmızı: kimliksiz owner bildirimi sahip yapar', ['T61'], (g) => g
    .replace("    'aktor', case when v_b = 'owner' then case when v_oturumlu then 'owner' end", "    'aktor', case when v_b = 'owner' then 'owner'")],
  ['E3 AKTÖR · kırmızı: sözlük dışı aktör ve biçimsiz uç adı ize yazılır', ['T61'], (g) => g
    .replace("    if v_bil not in ('owner', 'model', 'cron', 'engine') then v_bil := null; end if;\n", '')
    .replace("  if v_uc !~ '^[a-z0-9][a-z0-9/_-]{0,47}$' then v_uc := null; end if;\n", '')
    .replace("                  when v_b in ('model', 'cron', 'engine') then v_b end,", "                  else v_b end,")],
  ['E3 AKTÖR · kırmızı: onay alanı kanıtı okunmaz (başlık ulaşmazsa onaylayan kaybolur)', ['T59'], (g) => g
    .replace("    if v_aktor is null then\n      v_onay := to_jsonb(new)->>'approved_by';", "    if false then\n      v_onay := to_jsonb(new)->>'approved_by';")],
  ['E3 AKTÖR · kırmızı: onay alanı sahibiyle eşlenmez (başkasının kimliği de onaylayan olur)', ['T59'], (g) => g
    .replace("         and exists (select 1 from owners o where o.id = new.owner_id and o.auth_user_id::text = v_onay) then", "         then")],
  ['E3 AKTÖR · kırmızı: doğrudan bağlantı model adına yazabilir', ['T62'], (g) => g
    .replace("    if v_bil not in ('cron', 'engine') then v_bil := null; end if;   -- doğrudan bağlantı sahip ya da model adına yazamaz\n", '')],
  ['E3 AKTÖR · kırmızı: service_role isteğinde işlem içi ayar da okunur', ['T62'], (g) => g
    .replace("  elsif v_yol = 'dogrudan' then\n    v_uc  := nullif(current_setting('recla.uc', true), '');",
             "  end if;\n  if v_uc is null and v_bil is null then\n    v_uc  := nullif(current_setting('recla.uc', true), '');")],
  ['E3 AKTÖR · kırmızı: bozuk başlık metni yazımı düşürür', ['T63'], (g) => g
    .replace("    exception when others then\n      v_uc := null; v_adina := null; v_bil := null;        -- bozuk başlık metni: bildirim yok sayılır, yazım durmaz\n    end;", '    end;')],
  ['E3 AKTÖR · kırmızı: giriş kimliği ize yazılır', ['T64'], (g) => g
    .replace("                                               'oturum', case when v_oturumlu then true end)));",
             "                                               'oturum', case when v_oturumlu then true end, 'adina', p_o->>'adina')));")],
  ['E3 AKTÖR · kırmızı: okuyucu KİM\'in dayanağını dönmez (sayfa uç adını ve oturumu göremez)', ['T64'], (g) => g
    .replace("           || case when e.type in ('sunucu.yazim', 'is.durum', 'app.oturum_silindi', 'ayar.robot_defteri') then jsonb_strip_nulls(jsonb_build_object(",
             "           || case when false then jsonb_strip_nulls(jsonb_build_object(")],
  ['E3 AKTÖR · kırmızı: sahibin oturumunda yazılan sahipsiz satır sahipsiz kalır', ['T65'], (g) => g
    .replace("  if v_sahip is null and v_o->>'adina' is not null then", "  if false then")],
  ['E3 AKTÖR · kırmızı: oturum silme boş oturumda yine system yazar', ['T60', 'T66'], (g) => g
    .replace("      v_k->>'aktor',\n      'warn');\n  end if;\n  return old;", "      coalesce(v_k->>'aktor', 'system'),\n      'warn');\n  end if;\n  return old;")],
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
  assert.ok(/create or replace function kaynak_izi_oku[\s\S]*?security invoker[\s\S]*?where e\.owner_id = \(select sahip from ayar\)/.test(GOC));
  assert.ok(!/'payload'/.test(GOC.slice(GOC.indexOf('create or replace function kaynak_izi_oku'))), 'okuyucu payload döndürüyor');
  assert.ok(GOC.includes('revoke all on table events from anon;'));
  assert.ok(GOC.includes('revoke insert, update, delete, truncate, references, trigger on table events from authenticated;'));
  assert.ok(!/insert into app_robot_eslesme/i.test(GOC.replace(/^--.*$/gm, '')), 'eşleme satırı göçte yazılıyor (KARAR-f şefte)');
  assert.ok(/add table public\.events \(id, owner_id, type, actor, severity, created_at\)/.test(GOC), 'yayın sütun listesi');
});
