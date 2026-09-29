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

function blok(metin, id) {
  const i = metin.indexOf(`<script id="${id}">`);
  assert.ok(i >= 0, `${id} yok`);
  return metin.slice(metin.indexOf('>', i) + 1, metin.indexOf('</script>', i));
}
const MODUL = blok(APP, 'v2-kaynak-izi-js');
const CSS_BAS = APP.indexOf('/* ── AKTİF İŞLER + KAYNAK İZİ (29 Eyl)');
const CSS = APP.slice(CSS_BAS, APP.indexOf('</style>', CSS_BAS));

// Modülü DOM'suz yükler: zamanlayıcı yok (window.setInterval verilmez), yalnız saf parçalar (window.rcKI).
function yukle(kod = MODUL) {
  const window = {};
  const document = { getElementById: () => null, querySelectorAll: () => [], addEventListener() {}, visibilityState: 'visible' };
  new Function('window', 'document', kod)(window, document);
  return window.rcKI;
}
const KI = yukle();
const SIMDI = Date.parse('2026-09-29T15:00:00Z');
const once = (dk) => new Date(SIMDI - dk * 60000).toISOString();
const duz = (h) => h.replace(/<[^>]+>/g, '');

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
function k1(modul, css) {
  const ihlal = [];
  if (/LIVE_COUNTERS|WEEK_SUMMARY/.test(modul)) ihlal.push('LIVE_COUNTERS/WEEK_SUMMARY');
  if (/@keyframes|animation\s*:|infinite/.test(css)) ihlal.push('animasyon');
  if (/anlık|her salise|real[- ]?time veri|canlı veri/i.test(modul)) ihlal.push('anlık/her salise metni');
  if (!/YOKLAMA_MS = 60000/.test(modul)) ihlal.push('yoklama 60 sn değil');
  // Boş veriyle çizim: hiçbir sayı uydurulmaz (yalnız ölçülmüş çözünürlük "60 sn").
  const bos = yukle(modul);
  const h = duz(bos.aktifHtml(bos.aktifModel({}, SIMDI), SIMDI));
  if (!h.includes('Henüz hareket yok')) ihlal.push('boş veride "Henüz hareket yok" yok');
  const rakam = h.replace(/60 sn/g, '').match(/\d+/g);
  if (rakam) ihlal.push('boş veride sayı: ' + rakam.join(','));
  return ihlal;
}
test('K1 · sahte canlılık yok: sabit sayı, sonsuz animasyon, "anlık/her salise" metni 0; yaş saniyede, veri 60 sn', () => {
  assert.deepEqual(k1(MODUL, CSS), []);
  assert.ok(/W\.setInterval\(function\(\)\{ if \(D\.visibilityState !== 'hidden'\) tik\(\); \}, 1000\)/.test(MODUL), 'yaş saniyede bir');
  assert.ok(MODUL.includes("'Realtime kanalı bağlı · yedek yoklama 60 sn' : '60 sn\\'de bir yoklanır'"), 'çözünürlük sayfada yazar');
  assert.ok(MODUL.includes("toplayıcı ~15-30 dk\\'da bir yazar"), 'robot çözünürlüğü (ölçülmüş: plist 900 sn, gerçek 17-32 dk)');
  // Kırmızı: her mutasyon K1'i KALDI yapar.
  assert.ok(k1(MODUL + '\nvar x = (window.CONFIG || {}).LIVE_COUNTERS;', CSS).length, 'LIVE_COUNTERS yakalanmadı');
  assert.ok(k1(MODUL, CSS + '\n.x{animation:v 1s infinite}').length, 'sonsuz animasyon yakalanmadı');
  assert.ok(k1(MODUL.replace("'Henüz hareket yok'", "'Anlık: her salise güncel'"), CSS).length, '"anlık" metni yakalanmadı');
  assert.ok(k1(MODUL.replace("'Henüz hareket yok'", "'12 iş sürüyor'"), CSS).length, 'uydurma sayı yakalanmadı');
});

test('K1 · yaş hesabı: sn · dk · sa · gün; geçersiz zaman ████ (uydurulmaz)', () => {
  assert.equal(KI.yas(new Date(SIMDI - 7000).toISOString(), SIMDI), '7 sn önce');
  assert.equal(KI.yas(once(3), SIMDI), '3 dk önce');
  assert.equal(KI.yas(once(125), SIMDI), '2 sa önce');
  assert.equal(KI.yas(once(60 * 50), SIMDI), '2 gün önce');
  assert.equal(KI.yas('bozuk', SIMDI), null);
});

// ── Aktif İşler modeli ────────────────────────────────────────────────────
test('Aktif İşler: durum yalnız ölçülmüş kaynaktan (plan_pending <10 dk · batches · approvals · bu tarayıcının kuyruğu)', () => {
  const v = {
    oturumlar: [{ id: 's1', title: 'Kuaför listesi', updated_at: once(2) }, { id: 's2', title: 'Eski iş', updated_at: once(300) },
                { id: 's3', title: 'Donmuş plan', updated_at: once(30) }],
    akan: [{ session_id: 's1', created_at: once(4), pp: { started_at: once(4) } },
           { session_id: 's3', created_at: once(11), pp: { started_at: once(11) } },             // 10 dk'dan eski: çalışmıyor
           { session_id: 's2', created_at: once(1), pp: { started_at: once(1) }, pr: { at: 1 } }], // plan hazır: çalışmıyor
    partiler: [{ status: 'sending', created_at: once(9), approved_at: once(1) }, { status: 'awaiting_approval', created_at: once(5) }],
    onaylar: [{ created_at: once(6) }],
    kuyruk: [{ text: 'ali@ornek.com adresine yaz' }],
  };
  const m = KI.aktifModel(v, SIMDI);
  const h = duz(KI.aktifHtml(m, SIMDI));
  assert.equal(m.satir.filter((s) => s.durum === 'Recla çalışıyor').length, 2, 's1 + gönderim');
  assert.ok(h.includes('Kuaför listesiRecla çalışıyor · başladı 4 dk önce'));
  assert.ok(h.includes('1 parti gönderiliyorRecla çalışıyor · son hareket 1 dk önce'), 'gönderim zamanı approved_at');
  assert.ok(h.includes('1 parti onay bekliyorSeni bekliyor · son hareket 5 dk önce'), 'bekleyen zamanı created_at');
  // Canlı batches'te updated_at yok (42703): istek o sütunu istemez.
  assert.ok(!/from\('batches'\)\.select\('[^']*updated_at/.test(MODUL), 'batches updated_at isteniyor (canlıda yok)');
  assert.ok(h.includes('1 parti onay bekliyorSeni bekliyor') && h.includes('1 onay kaydı bekliyorSeni bekliyor'), 'iki kaynak ayrı satır');
  assert.ok(h.includes('Kuyrukta · yalnız bu tarayıcıda, henüz kayda düşmedi'));
  assert.ok(!h.includes('ali@ornek.com') && h.includes('████ adresine yaz'), 'kuyruk metni süzgeçten geçer');
  assert.ok(h.includes('Donmuş planson hareket 30 dk önce'), '10 dk\'dan eski plan_pending "çalışıyor" demez');
  assert.ok(h.includes('Eski işson hareket 5 sa önce'));
  assert.ok(!h.includes('Açık işin yok'));
  assert.ok(h.includes("60 sn'de bir yoklanır"));
  assert.ok(duz(KI.aktifHtml(KI.aktifModel({ ...v, kanal: true }, SIMDI), SIMDI)).includes('Realtime kanalı bağlı · yedek yoklama 60 sn'));
});

test('Aktif İşler boşken: "Açık işin yok. Son hareket: X önce" · saatlik dilimden gelirse "en çok" · kayıt yoksa "Henüz hareket yok"', () => {
  const a = duz(KI.aktifHtml(KI.aktifModel({ oturumlar: [{ id: 's', title: 'x', updated_at: once(3) }] }, SIMDI), SIMDI));
  assert.ok(a.startsWith('Açık işin yok. Son hareket: 3 dk önce'), a);
  const b = duz(KI.aktifHtml(KI.aktifModel({ son: { an: once(40) } }, SIMDI), SIMDI));
  assert.ok(b.startsWith('Açık işin yok. Son hareket: en çok 40 dk önce'), b);
  const c = duz(KI.aktifHtml(KI.aktifModel({}, SIMDI), SIMDI));
  assert.ok(c.startsWith('Henüz hareket yok'), c);
});

// ── K3 · maskesiz alan ────────────────────────────────────────────────────
const KIRMIZI_METIN = [
  ['e-posta', 'ali.veli@ornek.com.tr adresine yaz'], ['e-posta (Türkçe harf)', 'müşteri@örnek.com'],
  ['telefon', 'ara +90 532 123 45 67 hemen'], ['telefon', '0532 123 4567'],
  ['URL', 'bak https://ornek.com/gizli?x=1'], ['URL', 'www.ornek.com'],
  ['yol', 'dosya /Users/thereader/Documents/x'], ['yol', 'bak ~/Desktop/a'], ['yol', 'C:\\Users\\x\\y'], ['yol', 'bak ./src/app'],
  ['dosya adı', 'rapor.pdf dosyasını gönder'], ['dosya adı', '.env içeriği'],
  ['anahtar', 'sk-ant-api03-abcdefghijk'], ['jeton', 'eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxIn0.sig'],
  ['onaltılık', '0123456789abcdef0123456789abcdef'], ['kabuk', 'git push origin main'], ['kabuk', 'rm -rf build'],
  ['kabuk', 'x=$(whoami)'], ['kabuk', 'cat a | grep b'],
];
const SIZMAMALI = /@|https?:|www\.|Users|Desktop|\\|src\/|\.pdf|\.env|sk-ant|eyJ|0123456789abcdef|git push|rm -rf|whoami|grep|532|4567/;
function k3(ki) {
  return KIRMIZI_METIN.filter(([, x]) => SIZMAMALI.test(ki.maske(x))).map(([ad, x]) => `${ad}: ${ki.maske(x)}`);
}
test('K3 · süzgeç: e-posta · telefon · URL · yol · dosya adı · anahtar/jeton · kabuk komutu → ████; komut metni düz kalır', () => {
  assert.deepEqual(k3(KI), []);
  for (const temiz of ['/lead kuaför istanbul 20', "Kadıköy'de 20 kuaför bul", 'git ve teklif yaz', 'Bugün 3 randevu', '29.09.2026 toplantı'])
    assert.equal(KI.maske(temiz), temiz, `temiz metin bozuldu: ${temiz}`);
  // Kırmızı: süzgeç satırlarından biri düşerse örnek düz kalır.
  const epostasiz = yukle(MODUL.replace(/\n\s*t = t\.replace\([^\n]*\/\/ e-posta/, '\n'));
  assert.ok(k3(epostasiz).some((x) => x.startsWith('e-posta')), 'e-posta süzgeci düşünce yakalanmadı');
  const kabuksuz = yukle(MODUL.replace('(KABUK_SATIR.test(satir) || KABUK_META.test(satir))', 'false'));
  assert.ok(k3(kabuksuz).some((x) => x.startsWith('kabuk')), 'kabuk süzgeci düşünce yakalanmadı');
  const telefonsuz = yukle(MODUL.replace(/\n\s*t = t\.replace\([^\n]*\/\/ telefon/, '\n'));
  assert.ok(k3(telefonsuz).some((x) => x.startsWith('telefon')), 'telefon süzgeci düşünce yakalanmadı');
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
  assert.ok(k4(yukle(MODUL.replace("if (!k) return '';                                         // kaynaksız satır basılmaz", ''))).length,
    'kaynaksız satır mutasyonu yakalanmadı');
  assert.ok(k4(yukle(MODUL.replace("if (!r.son_yazim || !isFinite(Date.parse(r.son_yazim))) return 'Recla robotları: son yazım ' + G + ' okunamadı';", ''))).length,
    'son yazımsız sayı mutasyonu yakalanmadı');
  assert.ok(k4(yukle(MODUL.replace("if (!r || r.eslesme !== true) return '';", "if (!r) return '';"))).length, 'eşleme mutasyonu yakalanmadı');
});

test('Kaynak İzi satırı: SS:DD:ss · KİM · NE · SONUÇ · KAYNAK↗ · göç yokken events satırı · saatlik çizelge dürüst', () => {
  const v = {
    komutlar: [{ id: 'm1', session_id: 's1', content: '/lead kuaför 20 · ali@x.com', created_at: once(5) }],
    cevaplar: [{ id: 'm2', session_id: 's1', role: 'assistant', created_at: once(4), tool_use: [{ name: 'recla_lead_search', input: { q: 'gizli' } }] }],
    cizelge: [{ an: '2026-09-29T14:00:00Z', tur: 'gonderim', adet: 9, ayrinti: 'Ayşe Kuaför' }],
    olaylar: [{ id: 41, type: 'send.blocked', actor: 'engine', severity: 'warn', created_at: once(3) },
              { id: 42, type: 'gizli.olay', actor: 'owner', severity: 'info', created_at: once(2) }],
  };
  const satir = KI.izSatirlari(v, SIMDI);
  const h = duz(KI.izListeHtml(satir, SIMDI));
  assert.ok(h.includes('/lead kuaför 20 · ████sen · cevap geldi · sohbet↗'), h);
  assert.ok(h.includes('araç: recla_lead_searchRecla · cevap geldi · sohbet↗'));
  assert.ok(h.includes('gönderim kapıda durduRecla · uyarı · events kaydı #41'));
  assert.ok(h.includes('████ sözlük dışı olaysen · kaydedildi · events kaydı #42'), 'sözlük dışı olay türü basılmaz');
  assert.ok(h.includes('mesaj gönderimiRecla · 9 gönderildi · saatlik toplam · çizelge kaydı↗'));
  assert.ok(!/Ayşe|gizli\b|ali@/.test(h), 'ayrıntı, araç girdisi ya da e-posta sızdı');
  assert.match(KI.izSatirHtml(satir.find((s) => s.kim === 'sen')), /rc-cz__saat">\d\d:\d\d:\d\d</);
  assert.match(KI.izSatirHtml(satir.find((s) => s.saatlik)), /rc-cz__saat">\d\d:00</);
  // Göç sonrası: aynı komutun events satırı (ref) tekrar basılmaz; silinmiş sohbetin komutu metinsiz görünür.
  const g = KI.izSatirlari({ ...v, olaylar: [{ id: 50, tur: 'app.komut', aktor: 'owner', ciddiyet: 'info', ref: 'm1', zaman: once(5) },
    { id: 51, tur: 'app.komut', aktor: 'owner', ciddiyet: 'info', ref: 'silinmis', zaman: once(9) },
    { id: 52, tur: 'app.oturum_silindi', aktor: 'owner', ciddiyet: 'warn', ref: 'x', zaman: once(8) }] }, SIMDI);
  const gh = duz(KI.izListeHtml(g, SIMDI));
  assert.ok(!gh.includes('#50'), 'aynı hareket iki kez');
  assert.ok(gh.includes('komut yazdın (metin bu listede yok)sen · kaydedildi · events kaydı #51'));
  assert.ok(gh.includes('sohbet silindisen · uyarı · events kaydı #52'));
});

test('kapsam satırı: "her hareket" iddiası yok; izlenmeyen yazım sayısı koddan yeniden sayılır', () => {
  let toplam = 0, izlenen = 0;
  for (const m of APP.matchAll(/\.from\(\s*['"]([a-z_]+)['"]\s*\)((?:(?!\.from\().){0,400}?)\.(update|delete|insert|upsert)\(/gs)) {
    toplam++;
    if ((m[1] === 'chat_sessions' && m[3] === 'delete') || (m[1] === 'batches' && (m[3] === 'insert' || m[3] === 'update'))) izlenen++;
  }
  assert.deepEqual(KI.KAPSAM, { toplam, izlenen }, 'sayfadaki kapsam sayısı kodla tutmuyor: KAPSAM\'ı güncelle');
  const h = duz(KI.cozunurlukHtml({ kanal: false, goc: false, robot: null }, SIMDI));
  assert.ok(h.includes(`İzlenmeyenler: /app'in doğrudan tablo yazdığı ${toplam} yerin hepsi (göç 0090 uygulanınca ${toplam - izlenen}'ü`), h);
  assert.ok(h.includes('"Her hareket" iddiası bu liste 0 olana dek yok.'));
  assert.ok(h.includes('Silinen sohbetin izi kalmaz (göç 0090 uygulanana dek).'));
  assert.ok(h.includes('Recla robot defteri bu hesaba bağlı değil · ████ göç 0090 uygulanmadı'));
  assert.ok(MODUL.includes("senin ve Recla\\'nın her hareketi · kim · ne · sonuç · nereden."), 'soğuk okur tanımı');
  const g = duz(KI.cozunurlukHtml({ kanal: true, goc: true, robot: { eslesme: true, kosan: 2, son_yazim: once(20) } }, SIMDI));
  assert.ok(g.includes('Recla robotları: toplayıcı ~15-30 dk\'da bir yazar · 2 çalışıyor · son yazım 20 dk önce'), g);
  assert.ok(!g.includes('Silinen sohbetin izi kalmaz'));
  assert.ok(g.includes(`İzlenmeyenler: /app'in doğrudan tablo yazdığı ${toplam} yerden ${toplam - izlenen}'ü (`), g);
});

// ── K2 · K5 · göç 0090, yerel PostgreSQL ile ───────────────────────────────
const SINA = `
\\set ON_ERROR_STOP 0
create table _sonuc (ad text, gecti boolean, not_ text);
grant insert on _sonuc to anon, authenticated;
insert into auth.users (id, email) values ('00000000-0000-0000-0000-00000000000a','a@x'),('00000000-0000-0000-0000-00000000000b','b@x');
insert into owners (id, auth_user_id, business_name) values ('10000000-0000-0000-0000-00000000000a','00000000-0000-0000-0000-00000000000a','A'),('10000000-0000-0000-0000-00000000000b','00000000-0000-0000-0000-00000000000b','B');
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
insert into _sonuc select 'T07', jsonb_array_length(j->'satirlar') = 2 and (select count(*) from events where owner_id = '10000000-0000-0000-0000-00000000000b') = 2, (j->'satirlar')::text from _b;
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
insert into app_robot_eslesme (owner_id, sahip) values ('10000000-0000-0000-0000-00000000000a', 'recla');
set role authenticated; select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-00000000000b', false);
create temp table _rb as select app_robot_hareket_oku() as j;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-00000000000a', false);
create temp table _ra as select app_robot_hareket_oku() as j;
reset role; select set_config('request.jwt.claim.sub','', false);
insert into _sonuc select 'T18', j = '{"surum":1,"eslesme":false}'::jsonb, j::text from _rb;
insert into _sonuc select 'T19', (j->>'eslesme')::boolean and jsonb_array_length(j->'satirlar') = 2 and (j->>'kosan')::int = 3 and j->>'son_yazim' is not null and j::text !~ '(GIZLIOZET|"pr"|"ozet"|"sahip"|musteri_adlari)', left(j::text, 160) from _ra;
set role anon;
do $$ begin perform app_robot_hareket_oku(); insert into _sonuc values ('T20', false, 'cagirdi'); exception when insufficient_privilege then insert into _sonuc values ('T20', true, 'izin yok'); end $$;
reset role;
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
  for (const f of readdirSync(path.join(KOK, 'supabase/migrations')).filter((f) => f.endsWith('.sql') && f !== path.basename(GOC_AD)).sort())
    psql('aki_taban', oku('supabase/migrations/' + f), true, f);
  psql('aki_taban', 'create publication supabase_realtime;', true);
  PG.hazir = true;
}
function psql(db, sql, durdur = false, ad = '') {
  const r = spawnSync('psql', ['-h', '127.0.0.1', '-p', String(PG.port), '-U', 'postgres', '-d', db, '-q', '-v', `ON_ERROR_STOP=${durdur ? 1 : 0}`, '-f', '-'],
    { input: sql, env: PG.env, encoding: 'utf8', maxBuffer: 64 << 20 });
  if (durdur && r.status) throw new Error(`psql ${ad || db}: ${r.stderr.slice(0, 400)}`);
  return r;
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

test('K2 · K5 · göç 0090 yerelde (shim + 0001…0088 + 0090): T01-T30 yeşil', { skip: pgAtla() }, () => {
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

const MUTASYON = [
  ['K2 · definer + süzgeçsiz kaynak_izi_oku: B, A\'nın izini görür', ['T07'], (g) => g
    .replace(/(create or replace function kaynak_izi_oku[\s\S]*?)security invoker/, '$1security definer')
    .replace('where e.owner_id = a.sahip\n       and (p_once', 'where (p_once')],
  ['K2 · süzgeçsiz robot okuyucusu: eşlemesiz hesap Recla defterini görür', ['T18'], (g) => g
    .replace('from app_robot_eslesme e where e.owner_id = current_owner_id()', 'from app_robot_eslesme e')],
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
  ['R9 · chat_messages yazım izinden düşerse tek mesaj silme/düzenleme izsiz', ['T24', 'T25'], (g) => g
    .replace("      ('chat_messages',    'update or delete')) x(tablo, islem)", "      ('chat_messages_yok', 'update or delete')) x(tablo, islem)")],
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
