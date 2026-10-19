// /app kabuk ayarlar ve bağla · KİKS §EH aşama 3 · §CW2 · §CZ3: ayarlar kabukta, eski uygulamanın uçları birebir (yeni uç yok).
// Kırmızı: gerçek kipte ayarlar için /app/uygulama geçişi → RET · gizli değer (jeton/anahtar) ekranda ya da günlükte → RET · örnek kipte dış istek → RET ·
//   Google izni eski uygulamadan farklı kapsamla → RET. Yeşil: kayıt düzenleme → tek PATCH owners (sahte sunucu) · Gmail dönüşü kanal satırını yazar.
//   node --test test/app-kabuk-ayarlar.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import vm from 'node:vm';

const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const oku = (f) => readFileSync(path.join(KOK, f), 'utf8');
const KABUK = 'app/index.html', VERI = 'assets/app-kabuk-veri.js', OTURUM = 'assets/app-oturum.js', ESKI = 'app/uygulama/index.html';
const blok = (s, bas) => { const i = s.indexOf(bas); if (i < 0) return ''; const j = s.indexOf('\n}\n', i); return s.slice(i, j < 0 ? undefined : j + 2); };
const fn = (s, ad) => (s.match(new RegExp('function ' + ad + '\\([\\s\\S]*?\\n  \\}\\n')) || [''])[0];

export function ayarIz(h, veri, eski) {
  const s = [];
  // 1 · geçiş: ayarlar eski uygulamaya gitmez (karşılama aşama 4'e kadar kalır)
  if (/\/app\/uygulama#\/ayarlar/.test(h)) s.push('ayarlar için eski uygulamaya geçiş');
  if (!/\["Göndermek için Gmail'i bağla", aracBagli\("Gmail"\), \(\) => ui\.acSayfa\(ui\.is\.gercek \? \{tur: "ayarlar", geri: "Recla"\} : \{tur: "araclar"\}\)\]/.test(h)) s.push('kurulum adımı kabuğun bağla akışına gitmiyor');
  // 2 · gizli değer: kanal okumasında credentials yok; işletme satırı ayıklanır; jeton yalnız kanal satırına yazılır, günlüğe 0
  if (/channels\?select=[^'"]*credentials/.test(veri)) s.push('kanal okumasında credentials istendi');
  if (!/return \{ ad: o\.business_name \|\| '', icp: o\.icp \|\| '', sehir: o\.city \|\| '', wa: o\.whatsapp_phone \|\| o\.wa_phone \|\| '', plan: o\.plan \|\| '', mailKanal: m\.mail_channel \|\| '' \};/.test(fn(veri, 'isletmeAyikla'))) s.push('işletme satırı ayıklanmadan ekrana gidiyor');
  if (/(?:console\.\w+|log)\([^)]*(?:provider_token|provider_refresh_token|credentials|\bcr\b|api_key|access_token)/.test(veri)) s.push('gizli değer günlüğe yazılıyor');
  if (/provider_token|credentials|api_key|access_token|refresh_token/.test(blok(h, 'function IsletmeKaydi(') + blok(h, 'function KanalBaglari(') + blok(h, 'function BildirimIzni(') + blok(h, 'function AyarlarSayfa('))) s.push('ayarlar ekranında gizli alan');
  // 3 · örnek kip: her eylem girişi açar, okuma/yazma isteği 0
  const ornekKapi = (b) => (b.match(/if \(ornek\) \{ RC_OTURUM\.girisAc\(\); return; \}/g) || []).length;
  if (ornekKapi(blok(h, 'function IsletmeKaydi(')) < 2 || ornekKapi(blok(h, 'function KanalBaglari(')) < 2 || ornekKapi(blok(h, 'function BildirimIzni(')) < 1) s.push('örnek kipte eylem girişi açmıyor');
  if (!/useEffect\(\(\) => \{ if \(!ornek && RC_KABUK\.bildirimDurum\)/.test(blok(h, 'function BildirimIzni('))) s.push('örnek kipte bildirim durumu okunuyor');
  if (!/ayar: t\.ornek \? ORNEK_AYAR\(t\.ad\) : null/.test(h) || !/ayar: k\.ayar \|\| null/.test(h)) s.push('gerçek kipte örnek ayar');
  // 4 · Google izni eski uygulamanın birebir kapsamıyla (dönüş /app)
  const k1 = (veri.match(/GMAIL_KAPSAM = '([^']+)'/) || [])[1], k2 = (eski.match(/scopes: "([^"]+)",\n\s*queryParams: \{ access_type: "offline", prompt: "consent" \}/) || [])[1];
  if (!k1 || k1 !== k2) s.push('Google izni kapsamı eski uygulamadan farklı');
  if (!/queryParams: \{ access_type: 'offline', prompt: 'consent' \}, redirectTo: location\.origin \+ '\/app' \}/.test(veri)) s.push('izin seçenekleri ya da dönüş /app değil');
  if (!/localStorage\.setItem\(BAG, 'email'\)/.test(veri) || !/var BAG = 'recla\.binding';/.test(veri)) s.push('eski uygulamanın bağlama işareti (recla.binding) yok');
  return s;
}

test('EH3 · ayarlar kabukta: eski uygulama geçişi 0, gizli değer ekranda/günlükte 0, örnek kipte istek 0, Google izni eski kapsamla', () => {
  assert.deepEqual(ayarIz(oku(KABUK), oku(VERI), oku(ESKI)), []);
  assert.match(oku(KABUK), /const karsilamaAc = \(\) => \{ setCekmece\(false\); location\.href = "\/app\/uygulama"; \};/, 'karşılama geçişi aşama 4\'e kadar kalır');
});

test('EH5 kırmızı: ayarlar geçişi · credentials okuma · günlüğe jeton · ekranda anahtar · örnek kipte istek · farklı kapsam → RET', () => {
  const h = oku(KABUK), v = oku(VERI), e = oku(ESKI);
  const R = [
    [h.replace('if (ui.is.gercek) { ui.acSayfa({tur: "ayarlar", geri: "Recla"}); return; }', 'if (ui.is.gercek) { location.href = "/app/uygulama#/ayarlar"; return; }'), v],
    [h.replace('() => ui.acSayfa(ui.is.gercek ? {tur: "ayarlar", geri: "Recla"} : {tur: "araclar"})]', '() => ui.acSayfa({tur: "araclar"})]'), v],
    [h, v.replace("channels?select=type,status,active,identifier&owner_id", "channels?select=type,status,active,identifier,credentials&owner_id")],
    [h, v.replace("var y = { status: 'connected'", "console.warn('[kabuk] bağla', cr); var y = { status: 'connected'")],
    [h, v.replace("plan: o.plan || '', mailKanal: m.mail_channel || '' };", "plan: o.plan || '', mailKanal: m.mail_channel || '', meta: m };")],
    [h.replace('<span className="alt">${KANAL_DURUM(c)}', '<span className="alt">${c && c.credentials && c.credentials.access_token}${KANAL_DURUM(c)}'), v],
    [h.replace('    if (ornek) { RC_OTURUM.girisAc(); return; }\n    if (tur !== "email")', '    if (tur !== "email")'), v],
    [h.replace('useEffect(() => { if (!ornek && RC_KABUK.bildirimDurum)', 'useEffect(() => { if (RC_KABUK.bildirimDurum)'), v],
    [h.replace('ayar: k.ayar || null,', 'ayar: ORNEK_AYAR(o.ad),'), v],
    [h, v.replace("var GMAIL_KAPSAM = 'https://www.googleapis.com/auth/gmail.send https://www.googleapis.com/auth/gmail.readonly';", "var GMAIL_KAPSAM = 'https://mail.google.com/';")],
    [h, v.replace("redirectTo: location.origin + '/app' }", "redirectTo: location.origin + '/app/uygulama' }")],
  ];
  for (const [i, [a, b]] of R.entries()) {
    assert.ok(a !== h || b !== v, `kırmızı ${i + 1} kurulamadı`);
    assert.ok(ayarIz(a, b, e).length >= 1, `kırmızı ${i + 1} yakalanmadı`);
  }
});

// ── sahte sunucu: gerçek dosyalar sanal ortamda; supabase-js içe aktarımı sahte (tarayıcıdan çıkan istek 0) ──
const J = (x) => JSON.parse(JSON.stringify(x));
const GIZLI_PT = 'SAHTE-SAGLAYICI-JETON', GIZLI_ANAHTAR = 'SAHTE-RESEND-ANAHTAR';
function ortam({ oturumsuz = false, donus = false, kanalVar = false, sistem = null, damga = false } = {}) {
  const istek = [], gunluk = [];
  const ls = new Map(oturumsuz ? [] : [['sb-ksbxeauuxzcwsccfjgpc-auth-token', JSON.stringify({ access_token: 'sahte-jeton', expires_at: 4102444800, user: { id: 'u-0', email: 'ornek@ornek.test', user_metadata: {} } })]]);
  if (donus) ls.set('recla.binding', 'email');
  const depo = (m) => ({ getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) });
  const cevap = (g, st = 200) => ({ ok: st < 400, status: st, headers: { get: () => null }, text: () => Promise.resolve(g == null ? '' : JSON.stringify(g)) });
  const fetch = (url, o = {}) => {
    const y = o.method || 'GET'; istek.push({ url, yontem: y, govde: o.body ? JSON.parse(o.body) : null });
    const u = new URL(url), p = u.pathname;
    if (y !== 'GET') return Promise.resolve(cevap(null, y === 'POST' ? 201 : 204));
    const meta = { active_system_id: sistem, user_resend: { api_key: GIZLI_ANAHTAR }, ...(damga ? { funnel: { gmail_bound_at: '2026-01-01T00:00:00Z' } } : {}) };
    if (p.endsWith('/owners') && u.search.includes('select=*')) return Promise.resolve(cevap([{ id: 'own-1', business_name: 'Örnek İşletme', icp: 'örnek', city: 'örnek', plan: 'free', meta }]));
    if (p.endsWith('/owners')) return Promise.resolve(cevap([{ id: 'own-1', business_name: 'Örnek İşletme', meta }]));
    if (p.endsWith('/channels') && u.search.includes('select=id')) return Promise.resolve(cevap(kanalVar ? [{ id: 'ch-1' }] : []));
    if (p.endsWith('/channels')) return Promise.resolve(cevap([{ type: 'email', status: 'connected', active: true, identifier: 'ornek@ornek.test' }]));
    return Promise.resolve(cevap([]));
  };
  const oauth = [];
  const sahteSb = { createClient: () => ({ auth: {
    getSession: async () => ({ data: { session: { provider_token: GIZLI_PT, provider_refresh_token: GIZLI_PT + '-R', user: { email: 'ornek@ornek.test' } } } }),
    signInWithOAuth: async (a) => { oauth.push(J(a)); return { data: {}, error: null }; } } }) };
  const window = {}, gecmis = [];
  const yaz = (...a) => gunluk.push(a.map(String).join(' '));
  const ctx = vm.createContext({ window, localStorage: depo(ls), sessionStorage: depo(new Map()), console: { warn: yaz, log: yaz, error: yaz },
    document: { documentElement: { setAttribute() {} } }, location: { pathname: '/app', search: '', hash: donus ? '#access_token=x&provider_token=y' : '', origin: 'https://recla.app', replace() {}, assign() {} },
    history: { replaceState: (a, b, c) => gecmis.push(c) }, __ithal: () => Promise.resolve(sahteSb),
    TextDecoder, AbortController, setTimeout, Promise, JSON, URL, Math, Object, fetch, MutationObserver: undefined });
  vm.runInContext(oku(OTURUM), ctx);
  vm.runInContext(oku(VERI).replace('return import(SB_MODUL)', 'return __ithal(SB_MODUL)'), ctx);
  return { R: window.RC_KABUK, istek, gunluk, oauth, gecmis, ls };
}
const yazim = (l) => l.filter((x) => x.yontem !== 'GET').map((x) => [x.yontem, new URL(x.url).pathname.split('/').pop() + (new URL(x.url).search.match(/(?:^|[?&])(?:id=eq\.[\w-]+|type=eq\.\w+)/g) || []).map((z) => z.replace(/^[?&]/, '')).join('&'), x.govde]);

test('EH3 yeşil (sahte sunucu): ayarlar yalnız ekran alanları; kayıt düzenleme → tek PATCH owners; kanal aç/kapa → tek PATCH channels', async () => {
  const { R, istek } = ortam();
  const k = await R.yukle();
  assert.deepEqual(J(k.ayar), { isletme: { ad: 'Örnek İşletme', icp: 'örnek', sehir: 'örnek', wa: '', plan: 'free', mailKanal: '' }, kanal: { email: { durum: 'connected', aktif: true, kimlik: 'ornek@ornek.test' } }, bag: null });
  assert.ok(!JSON.stringify(k).includes(GIZLI_ANAHTAR), 'meta\'daki anahtar ekran verisine geçmemeli');
  assert.ok(istek.every((x) => !/credentials/.test(x.url)), 'okumada credentials istenmez');
  const once = istek.length;
  await R.isletmeKaydet({ ad: 'Yeni Ad', icp: 'kime', sehir: 'şehir' });
  assert.deepEqual(J(yazim(istek.slice(once))), [['PATCH', 'ownersid=eq.own-1', { business_name: 'Yeni Ad', icp: 'kime', city: 'şehir' }]]);
  const iki = istek.length;
  await R.isletmeKaydet({ ad: '  ', icp: 'kime' });
  assert.deepEqual(J(yazim(istek.slice(iki))), [['PATCH', 'ownersid=eq.own-1', { icp: 'kime' }]], 'boş ad yazılmaz');
  const uc = istek.length;
  await R.kanalAktif('email', false);
  assert.deepEqual(J(yazim(istek.slice(uc))), [['PATCH', 'channelstype=eq.email', { active: false }]]);
  assert.ok(/owner_id=eq\.own-1/.test(istek[istek.length - 1].url));
});

test('EH3 · Gmail bağla: önce mail_channel, sonra eski kapsamla Google izni; dönüşte kanal satırı yazılır, jeton günlükte ve ekran verisinde 0', async () => {
  const a = ortam(); await a.R.yukle();
  const once = a.istek.length;
  await a.R.gmailBagla();
  assert.deepEqual(J(yazim(a.istek.slice(once)).map((x) => [x[0], x[1], x[2].meta.mail_channel])), [['PATCH', 'ownersid=eq.own-1', 'user_gmail_oauth']]);
  assert.deepEqual(a.oauth, [{ provider: 'google', options: { scopes: 'https://www.googleapis.com/auth/gmail.send https://www.googleapis.com/auth/gmail.readonly', queryParams: { access_type: 'offline', prompt: 'consent' }, redirectTo: 'https://recla.app/app' } }]);
  // dönüş: işaret + adreste izin → kanal satırı (yoksa ekle, varsa güncelle)
  for (const kanalVar of [false, true]) {
    const b = ortam({ donus: true, kanalVar });
    const k = await b.R.yukle();
    assert.equal(k.ayar.bag, 'baglandi');
    const w = yazim(b.istek).filter((x) => x[1].startsWith('channels'));
    assert.equal(w.length, 1);
    assert.equal(w[0][0], kanalVar ? 'PATCH' : 'POST');
    assert.equal(w[0][2].credentials.access_token, GIZLI_PT, 'jeton kanal satırına (eski uygulamanın yolu)');
    assert.equal(w[0][2].status, 'connected');
    assert.ok(!JSON.stringify(k).includes(GIZLI_PT), 'jeton ekran verisinde 0');
    assert.ok(!b.gunluk.join('\n').includes(GIZLI_PT), 'jeton günlükte 0');
    assert.deepEqual(b.gecmis, ['/app#ayarlar'], 'adresteki izin silinir');
  }
});

test('EH3 · örnek/oturumsuz: istek 0', async () => {
  const d = ortam({ oturumsuz: true });
  assert.equal(await d.R.yukle(), null);
  assert.equal(d.istek.length, 0);
  await assert.rejects(() => d.R.isletmeKaydet({ ad: 'x' }), /oturum yok/);
  await assert.rejects(() => d.R.gmailBagla(), /oturum yok/);
  assert.equal(d.istek.length, 0);
});

// ── denetçi #210 r1: plan kilidi (✗) · huni damgası (B1) · iPhone ana ekran dalı (B2) · davranış mutantları (B4) ──
const ifade = (kaynak, ad) => (kaynak.match(new RegExp('const ' + ad + ' = ([^\\n]*?);\\n')) || [])[1];
export function kilitIz(h, eski) {
  const s = [];
  const kp = ifade(h, 'KANAL_PLAN'), ps = ifade(h, 'PLAN_SIRA');
  const ek = (eski.match(/const CHANNEL_MIN_TIER = (\{[^}]*\});/) || [])[1], es = (eski.match(/const TIER_RANK = (\{[^}]*\});/) || [])[1];
  const nesne = (x) => { try { return JSON.stringify(vm.runInNewContext('(' + x + ')')); } catch (e) { return 'yok'; } };
  if (!kp || nesne(kp) !== nesne(ek)) s.push('kanal plan tablosu eski uygulamadan farklı');
  if (!ps || nesne(ps) !== nesne(es)) s.push('plan sırası eski uygulamadan farklı');
  const kb = blok(h, 'function KanalBaglari(');
  if (!/if \(!planIzin\(plan, tur\)\) \{ const gerek = KANAL_PLAN\[tur\] \|\| "pro";/.test(kb) || !/🔒 \$\{gerek\.charAt\(0\)\.toUpperCase\(\)\}\$\{gerek\.slice\(1\)\} tier/.test(kb) || !/>Yükselt<\/button>/.test(kb)) s.push('kilitli kanal satırı (🔒 … tier · Yükselt) yok');
  const kilitDal = (kb.match(/if \(!planIzin\(plan, tur\)\) \{[\s\S]*?\n        <\/div>`; \}/) || [''])[0];
  if (/data-bagla|bagla\(/.test(kilitDal)) s.push('kilitli kanalda Bağla');
  if (/Yükseltme talebi|talep alındı|iletişime geçecek/.test(h)) s.push('istek göndermeyen yükseltme talebi sözü');
  return s;
}
test('EH3 · plan kilidi eski channelRow birebir: free planda WhatsApp kilitli (🔒 Business tier · Yükselt), Bağla 0; kırmızı 4/4', () => {
  const h = oku(KABUK), e = oku(ESKI);
  assert.deepEqual(kilitIz(h, e), []);
  const planIzin = vm.runInNewContext('const KANAL_PLAN = ' + ifade(h, 'KANAL_PLAN') + '; const PLAN_SIRA = ' + ifade(h, 'PLAN_SIRA') + '; (' + ifade(h, 'planIzin') + ')');
  assert.deepEqual([planIzin('free', 'whatsapp'), planIzin('', 'whatsapp'), planIzin('pro', 'whatsapp'), planIzin('business', 'whatsapp'), planIzin('free', 'email'), planIzin('free', 'instagram')], [false, false, false, true, true, false]);
  const R = [
    h.replace('const KANAL_PLAN = {email: "free", instagram: "pro", whatsapp: "business"};', 'const KANAL_PLAN = {email: "free", instagram: "pro", whatsapp: "free"};'),
    h.replace('if (!planIzin(plan, tur)) { const gerek', 'if (false) { const gerek'),
    h.replace('>Yükselt</button>', ' data-bagla=${tur} onClick=${() => bagla(tur)}>Bağla</button>'),
    h.replace('<span className="alt">Recla bugün çevrim içi ödeme almıyor;', '<button onClick=${() => ui.bildir("Yükseltme talebi alındı")}>Gönder</button><span className="alt">Recla bugün çevrim içi ödeme almıyor;'),
  ];
  for (const [i, m] of R.entries()) { assert.notEqual(m, h, `kırmızı ${i + 1} kurulamadı`); assert.ok(kilitIz(m, e).length >= 1, `kırmızı ${i + 1} yakalanmadı`); }
});

test('EH3 · B4 metinler eski uygulamayla birebir: kanal durumu (channelRow) · bildirim metinleri (rcBildirimAyarKarti/aboneOl) · örnek kipte e-posta ████', () => {
  const h = oku(KABUK), e = oku(ESKI).replace(/<\/?b>/g, '').replace(/\\'/g, "'");
  const KD = vm.runInNewContext('(' + ifade(h, 'KANAL_DURUM') + ')');
  assert.deepEqual([KD(null), KD({ durum: 'disconnected' }), KD({ durum: 'pending' }), KD({ durum: 'connected', aktif: true }), KD({ durum: 'connected', aktif: false })],
    ['Bağlı değil', 'Bağlı değil', 'Bekliyor', 'Bağlı, aktif', 'Bağlı, kapalı']);
  for (const t of ['Bağlı değil', 'Bekliyor', 'Bağlı, aktif', 'Bağlı, kapalı']) assert.ok(e.includes('"' + t + '"') || e.includes("'" + t + "'") || e.includes(t), t);
  const BY = vm.runInNewContext('(' + (h.match(/const BILDIRIM_YAZI = (\{[\s\S]*?\});\n/) || [])[1] + ')');
  for (const [k, t] of Object.entries(BY)) assert.ok(e.includes(t), `bildirim metni eski uygulamada yok: ${k}`);
  assert.deepEqual(Object.keys(BY).sort(), ['acik', 'ana_ekran', 'anahtar_yok', 'desteklenmiyor', 'izin_yok', 'kapali', 'reddedildi']);
  assert.match(blok(h, 'function AyarlarSayfa('), /ayar && !ayar\.ornek && KAYIT && KAYIT\.oturum && KAYIT\.oturum\.eposta \|\| "████"/, 'örnek kipte oturum e-postası gösterilmez');
});

test('EH3 · B2 + B4: iPhone ana ekran dalı · rpc push_abone_ol · huni damgası · refresh_token · system_id · bağlama işareti silinir', async () => {
  // bildirim: ana ekrana eklenmemişse "ana_ekran"; eklenmişse abonelik rpc/push_abone_ol'a gider
  const v = oku(VERI);
  const kur = (bagimsiz, abone) => {
    const istek = [];
    const ls = new Map([['sb-ksbxeauuxzcwsccfjgpc-auth-token', JSON.stringify({ access_token: 'j', expires_at: 4102444800, user: { id: 'u', email: '', user_metadata: {} } })]]);
    const depo = (m) => ({ getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, x) => m.set(k, String(x)), removeItem: (k) => m.delete(k) });
    const kayit = { pushManager: { getSubscription: async () => abone, subscribe: async () => ({ endpoint: 'https://push.ornek/1', getKey: () => new Uint8Array([1, 2, 3]).buffer }) } };
    const window = { PushManager: function () {}, Notification: {}, matchMedia: () => ({ matches: bagimsiz }), navigator: {} };
    const ctx = vm.createContext({ window, localStorage: depo(ls), sessionStorage: depo(new Map()), console: { warn() {}, log() {} }, document: { documentElement: { setAttribute() {} } },
      location: { pathname: '/app', search: '', hash: '', origin: 'https://recla.app', replace() {}, assign() {} },
      navigator: { serviceWorker: { getRegistration: async () => kayit, ready: Promise.resolve(kayit) }, userAgent: 'test' },
      Notification: { permission: 'granted', requestPermission: async () => 'granted' }, atob, btoa, Uint8Array, String, Object, JSON, Promise, URL, Math, setTimeout,
      fetch: (url, o = {}) => { istek.push({ url, govde: o.body ? JSON.parse(o.body) : null }); return Promise.resolve({ ok: true, status: 200, headers: { get: () => null }, json: async () => ({ anahtar: 'AQID' }), text: async () => '' }); } });
    Object.assign(window, { navigator: ctx.navigator });
    vm.runInContext(oku(OTURUM), ctx); vm.runInContext(v, ctx);
    return { R: window.RC_KABUK, istek };
  };
  assert.equal(await kur(false, null).R.bildirimDurum(), 'ana_ekran');
  assert.equal(await kur(true, null).R.bildirimDurum(), 'kapali');
  assert.equal(await kur(true, { endpoint: 'x' }).R.bildirimDurum(), 'acik');
  const b = kur(true, null); const s = await b.R.bildirimAc();
  assert.equal(J(s).durum, 'acik');
  const rpc = b.istek.filter((x) => /\/rest\/v1\/rpc\//.test(x.url));
  assert.deepEqual(rpc.map((x) => new URL(x.url).pathname.split('/').pop()), ['push_abone_ol']);
  assert.deepEqual(Object.keys(rpc[0].govde).sort(), ['p_auth', 'p_cihaz', 'p_endpoint', 'p_p256dh']);
  assert.ok(oku(ESKI).includes("sb.rpc('push_abone_ol'"), 'eski uygulamanın rpc adı');
  // Gmail dönüşü: refresh_token · system_id (aktif sistem) · huni damgası (ilk yazan kazanır) · işaret silinir
  for (const [sistem, damgaVar] of [[null, false], ['sys-1', true]]) {
    const o = ortam({ donus: true, sistem, damga: damgaVar });
    const k = await o.R.yukle();
    assert.equal(k.ayar.bag, 'baglandi');
    const kanal = o.istek.filter((x) => /\/channels\?select=id/.test(x.url));
    assert.equal(kanal.length, 1);
    assert.ok(kanal[0].url.includes(sistem ? 'system_id=eq.' + sistem : 'system_id=is.null'), 'kanal araması aktif sisteme göre');
    const w = o.istek.filter((x) => x.yontem === 'POST' && /\/channels$/.test(new URL(x.url).pathname));
    assert.equal(w[0].govde.system_id, sistem);
    assert.equal(w[0].govde.credentials.refresh_token, GIZLI_PT + '-R', 'offline izin: refresh_token yazılır');
    const huni = o.istek.filter((x) => x.yontem === 'PATCH' && /\/owners/.test(x.url) && x.govde && x.govde.meta && x.govde.meta.funnel);
    if (damgaVar) assert.equal(huni.length, 0, 'damga varsa üzerine yazılmaz');
    else { assert.equal(huni.length, 1); assert.match(huni[0].govde.meta.funnel.gmail_bound_at, /^\d{4}-\d\d-\d\dT/); }
    assert.equal(o.ls.get('recla.binding'), undefined, 'bağlama işareti silinir');
  }
});
