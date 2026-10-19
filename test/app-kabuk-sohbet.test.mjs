// /app kabuk sohbeti · KİKS §EH aşama 1: gerçek işletmede kabuk sohbeti claude-proxy /chat ucuna bağlı (eski uygulamanın ucu, yeni uç yok).
// Ölçülenler (§EH5 kapısı):
//   1 · gerçek kipte "bağlı değil" cevabı ve "Uygulamada aç" kartı 0 (kırmızı: geri gelirse RET); ayarlar ve karşılama geçişleri aşama 3-4'e kadar KALIR
//   2 · gerçek kipte hazır (senaryo) cevap 0: cevapla'nın ilk dalı gerçek sohbete gider; örnek kipte giriş açılır (kırmızı: hazır cevap → RET)
//   3 · istemci gönderim/onay ucu çağırmaz (kırmızı: approve-batch · manual-send · reply · draft eklenirse RET); sahte proxy akışında araç olayları
//       (recla_send_email · recla_approve_batch) gelse de istemciden ek istek 0. Sunucu tarafı onay kapısı #201 (§ED1) · #205 (§EF) ile kodda.
//   4 · yeşil: sahte proxy ile mesaj → /chat'e tek istek, jeton + apikey, gövde yalnız {content, session_id} (§CG1), SSE akışı kabuk olaylarına
//       (oturum · metin · arac · arac_bitti · hata · bitti) çevrilir, parçalı paketlerde de
//   node --test test/app-kabuk-sohbet.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import vm from 'node:vm';

const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const oku = (f) => readFileSync(path.join(KOK, f), 'utf8');
const KABUK = 'app/index.html', VERI = 'assets/app-kabuk-veri.js', OTURUM = 'assets/app-oturum.js', PROXY = 'supabase/functions/claude-proxy/index.ts';
// sunucunun gerçek sınır cevapları (denetçi #207: alan adları sunucudan okunur, testte uydurma alan yok)
const GUNLUK_TAVAN_MESAJI = JSON.parse(oku(PROXY).match(/const GUNLUK_TAVAN_MESAJI =\s*("[^"]+")/)[1]);
const SOHBET_TAVAN_MESAJI = JSON.parse(oku(PROXY).match(/send\("cap_hit", \{[\s\S]*?message_user: ("[^"]+")/)[1]);

export function sohbetIz(h, veri) {
  const s = [];
  if (!/else if \(x\.tur === "sinir"\) goster\(\{kim: "r", metin: x\.mesaj\}\);/.test(h)) s.push('sunucunun sınır mesajı (message_user) gösterilmiyor');
  if (!/message_user/.test(veri)) s.push('veri katmanı message_user okumuyor');
  if (/SOHBET_BAGLI_DEGIL|robota henüz bağlı değil/.test(h)) s.push('gerçek kipte "bağlı değil" cevabı');
  if (/Uygulamada aç|Uygulamada sürer/.test(h)) s.push('"Uygulamada aç" kartı');
  if (/ey === "uygulama"/.test(h)) s.push('sohbetten eski uygulamaya geçiş');
  if (!/const cevapla = async metin => \{\n    if \(ui\.is\.gercek\) \{ if \(ui\.is\.ornek \|\| !window\.RC_KABUK \|\| !RC_KABUK\.sohbet\) \{ RC_OTURUM\.girisAc\(\); return; \} await gercekCevap\(metin\); return; \}/.test(h))
    s.push('gerçek kipte cevap sohbet ucuna gitmiyor (ya da hazır cevap önce)');
  const gc = (h.match(/const gercekCevap = async metin => \{[\s\S]*?\n  \};\n/) || [''])[0];
  if (!gc) s.push('gercekCevap yok');
  if (!/RC_KABUK\.sohbet\(metin, k && k\.proxyOturum,/.test(gc)) s.push('gercekCevap proxy sohbetini çağırmıyor');
  const hazir = (gc.match(/metin: "(?!████ )[^"]+"/g) || []).length; if (hazir) s.push(`gerçek kipte hazır cevap ${hazir}`);
  // aşama 2 (§EH2): tek izinli gönderim yeri veri katmanındaki partiOnayla (onay ekranındaki dokunuş); sohbet ve kabuk gönderim ucu çağırmaz
  const uc = /claude-proxy\/(approve-batch|owner\/manual-send|owner\/followup-now|reply|draft|onboard\/approve)/g;
  const izinli = (veri.match(/function partiOnayla\([\s\S]*?\n  \}\n/) || [''])[0];
  const n = ((h + '\n' + veri.replace(izinli, '')).match(uc) || []).length + Math.max(0, (izinli.match(uc) || []).length - 1);
  if (n) s.push(`istemci gönderim/onay ucu ${n}`);
  if (!/fetch\(O\.URL \+ '\/functions\/v1\/claude-proxy\/chat'/.test(veri)) s.push('sohbet /chat ucuna gitmiyor');
  return s;
}

test('EH1 · gerçek kipte "bağlı değil" ve "Uygulamada aç" 0, cevap sohbet ucundan; ayarlar ve karşılama geçişleri aşama 3-4\'e kadar kalır', () => {
  const h = oku(KABUK), v = oku(VERI);
  assert.deepEqual(sohbetIz(h, v), []);
  assert.match(h, /location\.href = "\/app\/uygulama#\/ayarlar"|\/app\/uygulama#\/ayarlar/, 'ayarlar geçişi (aşama 3) kalmalı');
  assert.match(h, /const karsilamaAc = \(\) => \{ setCekmece\(false\); location\.href = "\/app\/uygulama"; \};/, 'karşılama geçişi (aşama 4) kalmalı');
});

test('EH5 kırmızı: "bağlı değil" · "Uygulamada aç" · hazır cevap · istemciden gönderim ucu → her biri RET', () => {
  const h = oku(KABUK), v = oku(VERI);
  const gercekSatir = 'if (ui.is.gercek) { if (ui.is.ornek || !window.RC_KABUK || !RC_KABUK.sohbet) { RC_OTURUM.girisAc(); return; } await gercekCevap(metin); return; }';
  assert.ok(h.includes(gercekSatir));
  assert.ok(sohbetIz(h.replace(gercekSatir, 'if (ui.is.gercek) { ekle({kim: "r", metin: "Bu sohbet ekranı robota henüz bağlı değil."}); return; }'), v).length >= 2);
  assert.ok(sohbetIz(h.replace(gercekSatir, gercekSatir.replace('await gercekCevap(metin); return; }', 'ekle({kim: "r", kart: {baslik: "Recla ile sohbet", dugmeler: [["Uygulamada aç", "uygulama", 1]]}}); return; }')), v).some((x) => x.includes('Uygulamada aç')));
  assert.ok(sohbetIz(h.replace('        else if (x.tur === "hata") goster({kim: "r", metin: "████ " + x.mesaj});', '        else if (x.tur === "hata") goster({kim: "r", metin: "Harika, 3 müşteri buldum!"});'), v).some((x) => x.startsWith('gerçek kipte hazır cevap')));
  assert.ok(sohbetIz(h, v + "\nfetch(O.URL + '/functions/v1/claude-proxy/approve-batch');").some((x) => x.startsWith('istemci gönderim/onay ucu')));
});

// ── sahte proxy: gerçek dosyalar sanal ortamda koşar, fetch sahte ──
const J = (x) => JSON.parse(JSON.stringify(x));   // sanal bağlam nesneleri → düz nesne
function ortam(cevap, { oturumsuz = false } = {}) {
  const istek = [], ls = new Map(oturumsuz ? [] : [['sb-ksbxeauuxzcwsccfjgpc-auth-token', JSON.stringify({ access_token: 'sahte-jeton', expires_at: 4102444800, user: { id: 'u-0', email: '', user_metadata: {} } })]]);
  const depo = (m) => ({ getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) });
  const window = {};
  const ctx = vm.createContext({ window, localStorage: depo(ls), sessionStorage: depo(new Map()), console: { warn() {}, log() {} },
    document: { documentElement: { setAttribute() {} } }, location: { pathname: '/app', search: '', replace() {}, assign() {} },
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

test('EH1 yeşil (sahte proxy): mesaj → /chat\'e tek istek, jeton + apikey, gövde yalnız metin; akış kabuk olaylarına çevrilir (parçalı paketlerde de)', async () => {
  const akis = blok('session_ready', { session_id: 's-1' }) + blok('text_start', {}) + blok('text', { delta: 'Merhaba' }) + blok('text', { delta: ' dünya' })
    + blok('tool_use_start', { id: 't1', name: 'recla_search_leads' }) + blok('tool_result', { id: 't1', is_error: false }) + blok('done', {});
  const parcalar = [akis.slice(0, 37), akis.slice(37, 120), akis.slice(120)];   // blok ortasından bölünmüş
  const { R, istek } = ortam(() => sse(parcalar, { oturum: 's-1' }));
  const olay = []; await R.sohbet('Bugün ne var?', null, (x) => olay.push(x));
  assert.equal(istek.length, 1);
  assert.match(istek[0].url, /^https:\/\/ksbxeauuxzcwsccfjgpc\.supabase\.co\/functions\/v1\/claude-proxy\/chat$/);
  const b = istek[0].o.headers;
  assert.equal(b.Authorization, 'Bearer sahte-jeton'); assert.ok(b.apikey && b.apikey.length > 20); assert.equal(b.Accept, 'text/event-stream');
  assert.deepEqual(J(Object.keys(b).sort()), ['Accept', 'Authorization', 'Content-Type', 'apikey']);
  assert.deepEqual(JSON.parse(istek[0].o.body), { content: 'Bugün ne var?' });   // §CG1: kişisel veri yok
  assert.deepEqual(olay.map((x) => x.tur), ['oturum', 'oturum', 'metin', 'metin', 'arac', 'arac_bitti', 'bitti']);
  assert.equal(olay.filter((x) => x.tur === 'metin').map((x) => x.parca).join(''), 'Merhaba dünya');
  assert.deepEqual(J(olay.find((x) => x.tur === 'arac')), { tur: 'arac', id: 't1', ad: 'recla_search_leads' });
  // sonraki tur aynı oturumla: gövdede session_id, başka alan yok
  await R.sohbet('devam', 's-1', () => {});
  assert.deepEqual(JSON.parse(istek[1].o.body), { content: 'devam', session_id: 's-1' });
});

test('EH5 · aşama 1 gönderim 0 (istemci): akışta gönderim/onay araç olayları gelse de istemciden ek istek 0; hata ve sınır olayları kullanıcıya hata olarak döner', async () => {
  const akis = blok('tool_use_start', { id: 'a', name: 'recla_send_email' }) + blok('tool_result', { id: 'a' })
    + blok('tool_use_start', { id: 'b', name: 'recla_approve_batch' }) + blok('tool_result', { id: 'b' }) + blok('text', { delta: 'Taslak onay kuyruğunda.' }) + blok('done', {});
  const { R, istek } = ortam(() => sse([akis]));
  const olay = []; await R.sohbet('şu müşteriye mail at', null, (x) => olay.push(x));
  assert.equal(istek.length, 1, 'istemci yalnız /chat çağırır');
  assert.ok(istek.every((x) => /\/claude-proxy\/chat$/.test(x.url)));
  // 429 gövdesi sunucudaki dailyCapBody alanlarıyla: kullanıcıya message_user gider (eski uygulama da onu gösterir), kod adı gitmez
  const govde429 = { error: 'daily_cap_hit', cap_kind: 'daily', cap_usd: 5, plan: 'free', spent_usd: 5.01, message_user: GUNLUK_TAVAN_MESAJI, cta: { label: 'Bugünkü işleri gör', route: '/raporlar' } };
  const h1 = ortam(() => sse([], { ok: false, status: 429, govdeMetin: JSON.stringify(govde429) }));
  const o1 = []; await h1.R.sohbet('x', null, (x) => o1.push(x));
  assert.deepEqual(J(o1), [{ tur: 'sinir', mesaj: GUNLUK_TAVAN_MESAJI }]);
  const capAkis = blok('text', { delta: 'Araştırdım.' }) + blok('cap_hit', { kind: 'chat', cap_usd: 1, spent_usd: 1.2, message_user: SOHBET_TAVAN_MESAJI, cta: { label: 'Yeni sohbet aç', action: 'new_chat' } });
  const h4 = ortam(() => sse([capAkis]));
  const o4 = []; await h4.R.sohbet('x', null, (x) => o4.push(x));
  assert.deepEqual(J(o4.filter((x) => x.tur !== 'metin')), [{ tur: 'sinir', mesaj: SOHBET_TAVAN_MESAJI }]);
  assert.ok(!JSON.stringify(o1.concat(o4)).includes('cap_hit'), 'ekrana kod adı (daily_cap_hit · cap_hit) gitmemeli');
  // message_user taşımayan hata: kod ve durum ████ ile görünür (uydurma metin yok)
  const h5 = ortam(() => sse([], { ok: false, status: 500, govdeMetin: JSON.stringify({ error: 'internal' }) }));
  const o5 = []; await h5.R.sohbet('x', null, (x) => o5.push(x));
  assert.deepEqual(J(o5), [{ tur: 'hata', mesaj: 'HTTP 500 · internal' }]);
  const h2 = ortam(() => sse([blok('error', { message: 'owner not found' })]));
  const o2 = []; await h2.R.sohbet('x', null, (x) => o2.push(x));
  assert.deepEqual(J(o2), [{ tur: 'hata', mesaj: 'owner not found' }]);
  // oturum yoksa istek 0
  const h3 = ortam(() => sse([]), { oturumsuz: true });
  await assert.rejects(() => h3.R.sohbet('x', null, () => {}), /oturum yok/);
  assert.equal(h3.istek.length, 0);
});

// denetçi #207 r2 B1: kabuk satırı yalnız regex ile aranıyordu (yoruma alınınca yeşil kalıyordu). Kabuğun olay işleyicisi (gercekCevap'taki
// x => {…}) app/index.html'den çıkarılıp sanal ortamda KOŞAR: sınır/hata/metin olayları ekrana doğru balonu basar; satır yoksa ya da yoruma
// alınmışsa balon 0 → RET.
export function isleyiciKos(h, olaylar) {
  const gc = (h.match(/const gercekCevap = async metin => \{[\s\S]*?\n  \};\n/) || [''])[0];
  const govde = (gc.match(/await RC_KABUK\.sohbet\(metin, k && k\.proxyOturum, x => \{\n([\s\S]*?)\n      \}, a \?/) || [])[1];
  if (!govde) return null;
  const ekran = [];
  const ctx = vm.createContext({ k: { proxyOturum: null }, p: null, m: { kim: 'r', metin: '' }, acik: false, araclar: {}, taslakArac: false,
    TASLAK_ARAC: /^recla_(?:send_batch|send_email|send_reply|approve_batch)$/, setYz() {}, setHal() {}, setEk() {}, gorevEkle() {}, gorevBit() {}, aracEtiket: (x) => x,
    goster: (x) => ekran.push(JSON.parse(JSON.stringify(x))) });
  const f = vm.runInContext('(x => {\n' + govde + '\n})', ctx);
  for (const o of olaylar) f(o);
  return { ekran, m: JSON.parse(JSON.stringify(ctx.m)), oturum: ctx.k.proxyOturum };
}
test('EH1 · B1: kabuğun olay işleyicisi koşar — sınır metni, ████ hata ve akan metin balonu basılır; satır yoruma alınırsa RET', () => {
  const h = oku(KABUK);
  const r = isleyiciKos(h, [{ tur: 'oturum', id: 's-9' }, { tur: 'metin', parca: 'Mer' }, { tur: 'metin', parca: 'haba' }, { tur: 'sinir', mesaj: 'Günlük sınır metni' }, { tur: 'hata', mesaj: 'kod' }]);
  assert.ok(r, 'işleyici bulunamadı');
  assert.equal(r.oturum, 's-9');
  assert.equal(r.m.metin, 'Merhaba');
  // ilk balon akışın başında boş açılır (metin sonra dolar: r.m.metin), ardından sınır ve hata balonları
  assert.deepEqual(r.ekran, [{ kim: 'r', metin: '' }, { kim: 'r', metin: 'Günlük sınır metni' }, { kim: 'r', metin: '████ kod' }]);
  // kırmızı: sınır satırı yoruma alınır / silinir / ████ ile basılır → sınır balonu yok ya da yanlış
  const satir = '        else if (x.tur === "sinir") goster({kim: "r", metin: x.mesaj});';
  assert.ok(h.includes(satir));
  for (const mut of [h.replace(satir, '        // else if (x.tur === "sinir") goster({kim: "r", metin: x.mesaj});'), h.replace(satir + '\n', ''), h.replace(satir, '        else if (x.tur === "sinir") goster({kim: "r", metin: "████ " + x.mesaj});')]) {
    const k = isleyiciKos(mut, [{ tur: 'sinir', mesaj: 'Günlük sınır metni' }]);
    assert.ok(!k || !k.ekran.some((x) => x.metin === 'Günlük sınır metni'), 'mutant yaşadı');
  }
});
