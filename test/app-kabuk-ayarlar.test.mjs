// /app kabuğu ayarlar ve bağla (aşama 3 · KİKS §EH3 · §CW2 · §CZ3 · §ET2): #210'un mantığı yeni claude.ai kabuğunda (assets/app-kabuk-ayarlar.js).
// İşletme kaydı (Ayarlar › İşletme kaydı) · Kanallar + Onay bildirimleri (Bağlantılar) · Hesap + Oturumu kapat (profil). Uçlar ve metinler eski
// uygulamanınki (arşivde) ile aynı; gizli değer ekranda ve günlükte 0; girişsiz örnek kipte her eylem girişi açar, istek 0.
//   node --test test/app-kabuk-ayarlar.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import vm from 'node:vm';

const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const oku = (f) => readFileSync(path.join(KOK, f), 'utf8');
const KABUK = 'app/index.html', VERI = 'assets/app-kabuk-veri.js', OTURUM = 'assets/app-oturum.js', AYAR = 'assets/app-kabuk-ayarlar.js', CLAUDE = 'assets/app-kabuk-claude.js';
const ESKI = '_arsiv/app-20261019/uygulama/index.html';   // eski uygulama arşivde (KİKS §EQ); metin ve kapsam başvurusu
const fn = (s, ad) => { const i = s.indexOf('function ' + ad + '('); if (i < 0) return ''; const j = s.indexOf('\n  }\n', i); return s.slice(i, j < 0 ? undefined : j + 4); };
const ifade = (s, ad) => (s.match(new RegExp('var ' + ad + ' = ([^\\n]*?);\\n')) || [])[1];

export function ayarIz({ h, m, c, veri, eski }) {
  const s = [];
  if (!/<script src="\/assets\/app-kabuk-ayarlar\.js" defer><\/script>\n(?:<script src="\/assets\/[\w-]+\.js" defer><\/script>\n)*<script src="\/assets\/app-kabuk-claude\.js" defer><\/script>/.test(h)) s.push('ayarlar betiği kabukta yok');
  if (/\/app\/uygulama/.test(h + m + c)) s.push('eski uygulamaya geçiş');
  // gizli değer: kanal okumasında credentials yok; işletme satırı ayıklanır; jeton günlüğe 0; ekran modülü gizli alana dokunmaz
  if (/channels\?select=[^'"]*credentials/.test(veri)) s.push('kanal okumasında credentials istendi');
  if (!/return \{ ad: o\.business_name \|\| '', icp: o\.icp \|\| '', sehir: o\.city \|\| '', wa: o\.whatsapp_phone \|\| o\.wa_phone \|\| '', plan: o\.plan \|\| '', mailKanal: m\.mail_channel \|\| '', site: m\.website \|\| '' \};/.test(fn(veri, 'isletmeAyikla'))) s.push('işletme satırı ayıklanmadan ekrana gidiyor');
  if (/(?:console\.\w+|log)\([^)]*(?:provider_token|provider_refresh_token|credentials|\bcr\b|api_key|access_token)/.test(veri)) s.push('gizli değer günlüğe yazılıyor');
  if (/provider_token|credentials|api_key|access_token|refresh_token/.test(m)) s.push('ayarlar ekranında gizli alan');
  // örnek kip: her eylem girişi açar; bildirim durumu okunmaz; girişli çizim örnek kayıt kullanmaz
  const kapi = (b) => (b.match(/if \((?:a\.ornek \|\| sec\.ornek|ornek)\) \{ sec\.giris\(\); return; \}/g) || []).length;
  if (kapi(fn(m, 'Isletme')) < 2 || kapi(fn(m, 'Kanallar')) < 2 || kapi(fn(m, 'Bildirim')) < 1) s.push('örnek kipte eylem girişi açmıyor');
  if (!/if \(!ornek && sec\.K\.bildirimDurum\) sec\.K\.bildirimDurum\(\)/.test(fn(m, 'Bildirim'))) s.push('örnek kipte bildirim durumu okunuyor');
  if (!/var a = v \? v\.ayar : null, ornek = !v;\n    if \(ornek\) a = A\.ornekAyar\('Örnek İşletme'\);/.test(c)) s.push('gerçek kipte örnek ayar');
  if (!/\(bagli && c\.kimlik && !ornek \? ' · ' \+ c\.kimlik : ''\)/.test(fn(m, 'Kanallar'))) s.push('örnek kipte bağlı adres');
  // Google izni eski uygulamanın birebir kapsamıyla (dönüş /app)
  const k1 = (veri.match(/GMAIL_KAPSAM = '([^']+)'/) || [])[1], k2 = (eski.match(/scopes: "([^"]+)",\n\s*queryParams: \{ access_type: "offline", prompt: "consent" \}/) || [])[1];
  if (!k1 || k1 !== k2) s.push('Google izni kapsamı eski uygulamadan farklı');
  if (!/queryParams: \{ access_type: 'offline', prompt: 'consent' \}, redirectTo: location\.origin \+ '\/app' \}/.test(veri)) s.push('izin seçenekleri ya da dönüş /app değil');
  if (!/localStorage\.setItem\(BAG, 'email'\)/.test(veri) || !/var BAG = 'recla\.binding';/.test(veri)) s.push('bağlama işareti (recla.binding) yok');
  // çıkış: girişli → O.cikis, girişsiz → giriş
  if (!/if \(GERCEK\) O\.cikis\(\); else O\.girisAc\(\);/.test(c) || (h.match(/data-cikis/g) || []).length < 2) s.push('Oturumu kapat bağlı değil');
  return s;
}
const dosyalar = () => ({ h: oku(KABUK), m: oku(AYAR), c: oku(CLAUDE), veri: oku(VERI), eski: oku(ESKI) });

test('EH3 · ayarlar kabukta: eski uygulama geçişi 0, gizli değer ekranda/günlükte 0, örnek kipte istek 0, Google izni eski kapsamla, çıkış bağlı', () => {
  assert.deepEqual(ayarIz(dosyalar()), []);
});

test('EH5 kırmızı: credentials okuma · günlüğe jeton · ekranda anahtar · örnek kipte eylem · örnek kayıt gerçek kipte · farklı kapsam · çıkış yok → RET', () => {
  const t = dosyalar();
  const R = [
    { veri: t.veri.replace('channels?select=type,status,active,identifier&owner_id', 'channels?select=type,status,active,identifier,credentials&owner_id') },
    { veri: t.veri.replace("var y = { status: 'connected'", "console.warn('[kabuk] bağla', cr); var y = { status: 'connected'") },
    { veri: t.veri.replace("plan: o.plan || '', mailKanal: m.mail_channel || '', site: m.website || '' };", "plan: o.plan || '', mailKanal: m.mail_channel || '', site: m.website || '', meta: m };") },
    { m: t.m.replace("m.appendChild(el('span', 'a-ayar-et', kanalDurum(c)", "m.appendChild(el('span', 'a-ayar-et', (c && c.credentials && c.credentials.access_token) + kanalDurum(c)") },
    { m: t.m.replace("      if (a.ornek || sec.ornek) { sec.giris(); return; }\n      if (tur !== 'email')", "      if (tur !== 'email')") },
    { m: t.m.replace('if (!ornek && sec.K.bildirimDurum) sec.K.bildirimDurum()', 'if (sec.K.bildirimDurum) sec.K.bildirimDurum()') },
    { c: t.c.replace("if (ornek) a = A.ornekAyar('Örnek İşletme');", "a = A.ornekAyar('Örnek İşletme');") },
    { m: t.m.replace("(bagli && c.kimlik && !ornek ? ' · ' + c.kimlik : '')", "(bagli && c.kimlik ? ' · ' + c.kimlik : '')") },
    { veri: t.veri.replace("var GMAIL_KAPSAM = 'https://www.googleapis.com/auth/gmail.send https://www.googleapis.com/auth/gmail.readonly';", "var GMAIL_KAPSAM = 'https://mail.google.com/';") },
    { veri: t.veri.replace("redirectTo: location.origin + '/app' }", "redirectTo: location.origin + '/app/uygulama' }") },
    { c: t.c.replace('if (GERCEK) O.cikis(); else O.girisAc();', 'O.girisAc();') },
  ];
  for (const [i, d] of R.entries()) {
    const b = { ...t, ...d };
    assert.ok(Object.keys(d).some((k) => b[k] !== t[k]), `kırmızı ${i + 1} kurulamadı`);
    assert.ok(ayarIz(b).length >= 1, `kırmızı ${i + 1} yakalanmadı`);
  }
});

export function kilitIz(m, eski) {
  const s = [];
  const kp = ifade(m, 'KANAL_PLAN'), ps = ifade(m, 'PLAN_SIRA');
  const ek = (eski.match(/const CHANNEL_MIN_TIER = (\{[^}]*\});/) || [])[1], es = (eski.match(/const TIER_RANK = (\{[^}]*\});/) || [])[1];
  const nesne = (x) => { try { return JSON.stringify(vm.runInNewContext('(' + x + ')')); } catch (e) { return 'yok'; } };
  if (!kp || nesne(kp) !== nesne(ek)) s.push('kanal plan tablosu eski uygulamadan farklı');
  if (!ps || nesne(ps) !== nesne(es)) s.push('plan sırası eski uygulamadan farklı');
  const kb = fn(m, 'Kanallar'), dal = (kb.match(/if \(!planIzin\(plan, tur\)\) \{[\s\S]*?g\.appendChild\(s\); return;\n        \}/) || [''])[0];
  if (!dal || !/dugme\('a-acik-dugme', 'Görüşme iste', function \(\) \{ location\.href = '\/teshis'; \}\)/.test(dal)) s.push('kilitli kanal satırında Görüşme iste (/teshis) yok');
  // DKS §CU2 · plan :2018: uygulama içinde ödeme çağrısı 0 (yükseltme · plan adı · tier · havale/e-fatura); KANAL_PLAN anahtarları (free/pro/business) owners.plan değeri, görünmez
  const cagri = m.match(/Yükselt|\btier\b|Classic|'Pro'|'Business'|havale|e-fatura|IBAN|satın al/g);
  if (cagri) s.push('ödeme/plan çağrısı: ' + [...new Set(cagri)].join(' · '));
  if (/data-bagla|bagla\(/.test(dal)) s.push('kilitli kanalda Bağla');
  if (/Yükseltme talebi|talep alındı|iletişime geçecek/.test(m)) s.push('istek göndermeyen yükseltme talebi sözü');
  return s;
}
test('EH3 · plan kilidi eski channelRow tablosuyla: free planda WhatsApp kilitli (Görüşme iste → /teshis), Bağla 0, ödeme çağrısı 0 (DKS §CU2); kırmızı 5/5', () => {
  const m = oku(AYAR), e = oku(ESKI);
  assert.deepEqual(kilitIz(m, e), []);
  const R = [
    m.replace("var KANAL_PLAN = { email: 'free', instagram: 'pro', whatsapp: 'business' };", "var KANAL_PLAN = { email: 'free', instagram: 'pro', whatsapp: 'free' };"),
    m.replace('if (!planIzin(plan, tur)) {', 'if (false) {'),
    m.replace("var y = dugme('a-acik-dugme', 'Görüşme iste',", "var y0 = dugme('a-koyu-dugme', 'Bağla', function () { bagla(tur); }); var y = dugme('a-acik-dugme', 'Görüşme iste',"),
    m.replace("'Görüşme iste'", "'Yükselt'"),
    m.replace("s.setAttribute('data-kilit', '');", "s.setAttribute('data-kilit', ''); m.appendChild(el('p', 'a-ayar-et', 'Ödeme e-fatura ve banka havalesiyle yapılır.'));"),
  ];
  for (const [i, x] of R.entries()) { assert.notEqual(x, m, `kırmızı ${i + 1} kurulamadı`); assert.ok(kilitIz(x, e).length >= 1, `kırmızı ${i + 1} yakalanmadı`); }
});

test('EH3 · metinler eski uygulamayla birebir: kanal durumu · bildirim metinleri; örnek kipte e-posta yer tutucu', () => {
  const m = oku(AYAR), e = oku(ESKI).replace(/<\/?b>/g, '').replace(/\\'/g, "'").replace(/(?<!\p{L})([Rr])obot/gu, (_, r) => (r === 'R' ? 'P' : 'p') + 'robot');   // #779: arşivdeki eski ad yeni sözlükle okunur
  const w = {}; vm.runInNewContext(m, { window: w, document: {} });
  const A = w.RC_KABUK_AYAR;
  for (const [k, t] of Object.entries(A.BILDIRIM_YAZI)) assert.ok(e.includes(t), `bildirim metni eski uygulamada yok: ${k}`);
  assert.deepEqual(Object.keys(A.BILDIRIM_YAZI).sort(), ['acik', 'ana_ekran', 'anahtar_yok', 'desteklenmiyor', 'izin_yok', 'kapali', 'reddedildi']);
  for (const t of ['Bağlı değil', 'Bekliyor', 'Bağlı, aktif', 'Bağlı, kapalı']) assert.ok(e.includes(t), t);
  assert.deepEqual([A.planIzin('free', 'whatsapp'), A.planIzin('', 'whatsapp'), A.planIzin('pro', 'whatsapp'), A.planIzin('business', 'whatsapp'), A.planIzin('free', 'email'), A.planIzin('free', 'instagram')], [false, false, false, true, true, false]);
  assert.match(oku(KABUK), /<dd data-hesap-eposta><span class="a-yer" aria-hidden="true"><\/span><\/dd>/, 'örnek kipte e-posta gösterilmez');
  assert.match(oku(CLAUDE), /if \(he && !ornek && v\.oturum && v\.oturum\.eposta\) he\.textContent = v\.oturum\.eposta;/);
});

// ── sahte belge: gerçek app-kabuk-ayarlar.js, dokunuşlar ──
function ogeYap(t) {
  return { tagName: t, children: [], attrs: {}, className: '', _m: '', value: '', disabled: false, dinle: {}, hidden: false,
    get textContent() { return this._m + this.children.map((c) => c.textContent).join(''); }, set textContent(v) { this._m = String(v); this.children = []; },
    appendChild(c) { this.children.push(c); return c; }, setAttribute(k, v) { this.attrs[k] = String(v); }, getAttribute(k) { return this.attrs[k] ?? null; },
    addEventListener(tur, f) { this.dinle[tur] = f; }, click() { if (this.dinle.click) this.dinle.click(); }, querySelector() { return null; }, remove() {} };
}
const tumu = (e) => [e, ...(e.children || []).flatMap(tumu)];
const dug = (k, m) => tumu(k).find((x) => x.tagName === 'button' && x.textContent.startsWith(m));
function ayarOrtam() {
  const w = {}; vm.runInNewContext(oku(AYAR), { window: w, document: { createElement: ogeYap, createTextNode: (m) => ({ textContent: m, children: [] }) }, Promise, String, Object });
  const cagri = [];
  const K = { isletmeKaydet: (a) => { cagri.push(['kaydet', JSON.parse(JSON.stringify(a))]); return Promise.resolve(); }, ayarOku: () => Promise.resolve(null),
    gmailBagla: () => { cagri.push(['gmail']); return Promise.resolve(); }, kanalAktif: (t, x) => { cagri.push(['aktif', t, x]); return Promise.resolve(); },
    bildirimAc: () => { cagri.push(['bildirim']); return Promise.resolve({ durum: 'acik' }); }, bildirimDurum: () => Promise.resolve('kapali') };
  return { A: w.RC_KABUK_AYAR, K, cagri, giris: () => cagri.push(['giris']) };
}
const bekle = () => new Promise((r) => setImmediate(r));

test('dokunuş · örnek kip: Düzenle · Bağla · Bildirimleri aç girişi açar, istek 0; "örnek" işareti', async () => {
  const o = ayarOrtam(), a = o.A.ornekAyar('Örnek İşletme'), sec = { ornek: true, giris: o.giris, K: o.K };
  const i = ogeYap('div'), k = ogeYap('div'), b = ogeYap('div');
  o.A.Isletme(i, a, sec); o.A.Kanallar(k, a, sec); o.A.Bildirim(b, a, sec);
  assert.ok(tumu(i).some((x) => x.attrs['data-ornek'] === 'ayar'));
  dug(i, 'Düzenle').click(); dug(k, 'Bağla').click(); dug(b, 'Bildirimleri aç').click(); await bekle();
  assert.deepEqual(o.cagri, [['giris'], ['giris'], ['giris']]);
});

test('dokunuş · girişli: Düzenle → Kaydet tek isletmeKaydet; free planda WhatsApp kilitli (Bağla yok, Görüşme iste); Email Bağla → gmailBagla; bağlı anahtar → kanalAktif', async () => {
  const o = ayarOrtam(), sec = { ornek: false, giris: o.giris, K: o.K };
  const a = { isletme: { ad: 'Kurum', icp: 'diş', sehir: 'İstanbul', wa: '', plan: 'free' }, kanal: {} };
  const i = ogeYap('div'); o.A.Isletme(i, a, sec);
  dug(i, 'Düzenle').click();
  const girdi = tumu(i).filter((x) => x.tagName === 'input'); assert.equal(girdi.length, 3);
  girdi[0].value = 'Yeni Kurum'; girdi[0].dinle.input();
  dug(i, 'Kaydet').click(); await bekle();
  assert.deepEqual(o.cagri, [['kaydet', { ad: 'Yeni Kurum', icp: 'diş', sehir: 'İstanbul' }]]);
  const k = ogeYap('div'); o.A.Kanallar(k, a, sec);
  const wa = tumu(k).find((x) => x.attrs['data-kanal'] === 'whatsapp');
  assert.ok('data-kilit' in wa.attrs && dug(wa, 'Görüşme iste') && !dug(wa, 'Bağla') && !/Yükselt|tier|Business/.test(wa.textContent));
  dug(k, 'Bağla').click(); await bekle();
  assert.deepEqual(o.cagri.slice(-1), [['gmail']]);
  const k2 = ogeYap('div'); o.A.Kanallar(k2, { isletme: { plan: 'business' }, kanal: { email: { durum: 'connected', aktif: true, kimlik: 'x@ornek.test' } } }, sec);
  assert.match(k2.textContent, /Bağlı, aktif · x@ornek\.test/);
  tumu(k2).find((x) => x.attrs.role === 'switch').click(); await bekle();
  assert.deepEqual(o.cagri.slice(-1), [['aktif', 'email', false]]);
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
    const meta = { active_system_id: sistem, website: 'https://ornek.test', user_resend: { api_key: GIZLI_ANAHTAR }, ...(damga ? { funnel: { gmail_bound_at: '2026-01-01T00:00:00Z' } } : {}) };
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
  assert.deepEqual(J(k.ayar), { isletme: { ad: 'Örnek İşletme', icp: 'örnek', sehir: 'örnek', wa: '', plan: 'free', mailKanal: '', site: 'https://ornek.test' }, kanal: { email: { durum: 'connected', aktif: true, kimlik: 'ornek@ornek.test' } }, bag: null });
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
      navigator: { serviceWorker: { getRegistration: async () => kayit, register: async () => kayit, ready: Promise.resolve(kayit) }, userAgent: 'test' },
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
