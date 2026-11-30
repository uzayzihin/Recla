// /app kabuğu karşılama (aşama 4 · tek alan, recla-bilinc#441): ilk girişte işletme kaydında web sitesi adresi yoksa sohbet ekranında
// karşılama cümlesi + TEK alanlı form (yalnız web sitesi adresi; The Reader #342 «Evet, kalksın»: üç soru kalktı). Adres
// owners.meta.website'e oku-birleştir-yaz ile yazılır; sonra ilk komut yazma kutusuna kurulur, GÖNDERİLMEZ. Girişsiz örnek kipte çıkmaz.
//   node --test test/app-kabuk-karsilama.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import vm from 'node:vm';

const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const oku = (f) => readFileSync(path.join(KOK, f), 'utf8');
const KABUK = 'app/index.html', VERI = 'assets/app-kabuk-veri.js', OTURUM = 'assets/app-oturum.js', KAR = 'assets/app-kabuk-karsilama.js', CLAUDE = 'assets/app-kabuk-claude.js';
const fn = (s, ad) => { const i = s.indexOf('function ' + ad + '('); if (i < 0) return ''; const j = s.indexOf('\n  }\n', i); return s.slice(i, j < 0 ? undefined : j + 4); };

export function karsilamaIz({ h, m, c, veri }) {
  const s = [];
  if (!/<script src="\/assets\/app-kabuk-karsilama\.js" defer><\/script>\n(?:<script src="\/assets\/[\w-]+\.js" defer><\/script>\n)*<script src="\/assets\/app-kabuk-claude\.js" defer><\/script>/.test(h)) s.push('karşılama betiği kabukta yok');
  const kk = fn(veri, 'karsilamaKaydet');
  if (!/if \(!SAHIP\) return Promise\.reject/.test(kk) || !/m\.website = site;/.test(kk) || /icp|city|package_summary|credentials|business_name/.test(kk)) s.push('kayıt yalnız web sitesi adresi değil');
  if (!/O\.iste\('owners\?select=meta&id=eq\.' \+ SAHIP\)/.test(kk) || !/return O\.iste\('owners\?id=eq\.' \+ SAHIP, \{ meta: m \}, 'PATCH'\);/.test(kk)) s.push('kayıt yalnız sahibin satırına değil ya da meta birleştirilmiyor');
  if (!/site:meta->>website/.test(veri) || !/site: o\.site \|\| ''/.test(veri)) s.push('kayıtlı adres okunmuyor');
  // tek alan: üç soru kabukta yok, form tek giriş kutusu
  if (/Ne satıyorsun|Kime satıyorsun|Nerede\?/.test(m)) s.push('üç sorudan biri kabukta duruyor');
  if ((m.match(/el\('input'\)/g) || []).length !== 1) s.push('karşılamada tek giriş kutusu yok');
  // komut gönderilmez: yazma kutusuna kurulur; gönderme çağrısı (requestSubmit · sor · K.sohbet) yok
  const kb = fn(c, 'karsilamaBak');
  if (!/y\.value = komut;/.test(kb) || /requestSubmit|sor\(|K\.sohbet/.test(kb + m)) s.push('ilk komut kendiliğinden gönderiliyor');
  if (/\blead\b|Lead/.test(fn(m, 'komut'))) s.push('komutta "lead" (§EC: müşteri)');
  if (!/if \(!o \|\| !v\.oturum\) return false;/.test(fn(m, 'gerekli'))) s.push('girişsiz/kayıtsızda karşılama çıkabilir');
  if (!/karsilamaBak\(v\);/.test(c)) s.push('karşılama girişli açılışa bağlı değil');
  return s;
}
const dosyalar = () => ({ h: oku(KABUK), m: oku(KAR), c: oku(CLAUDE), veri: oku(VERI) });

test('karşılama zinciri: üç alan eski akışla, sahibin satırına; komut kurulur gönderilmez; "müşteri" dili; girişsizde yok', () => {
  assert.deepEqual(karsilamaIz(dosyalar()), []);
});

test('kırmızı: meta ezilir/üç alan yazılır · başkasının satırı · üç soru geri gelir · komut kendiliğinden gönderilir · "lead" · girişsizde çıkar · açılışa bağlı değil → RET', () => {
  const t = dosyalar();
  const R = [
    { veri: t.veri.replace("var m = (r && r[0] && r[0].meta) || {}; m.website = site;", "var m = {}; m.website = site; m.icp = site;") },
    { veri: t.veri.replace("return O.iste('owners?id=eq.' + SAHIP, { meta: m }, 'PATCH');\n    });\n  }\n  function isletmeKaydet", "return O.iste('owners', { meta: m }, 'PATCH');\n    });\n  }\n  function isletmeKaydet") },
    { m: t.m.replace("var ALAN = ['site', 'Web sitenin adresi', 'Örn: firmam.com'];", "var ALAN = ['site', 'Web sitenin adresi', 'Örn: firmam.com']; var EK = 'Ne satıyorsun?';") },
    { c: t.c.replace("y.value = komut; y.dispatchEvent(new Event('input', { bubbles: true }));", "y.value = komut; y.dispatchEvent(new Event('input', { bubbles: true })); y.form.requestSubmit();") },
    { m: t.m.replace("bu işi alabilecek 20 yeni müşteri ara.'", "bu işi alabilecek 20 yeni lead ara.'") },
    { m: t.m.replace('if (!o || !v.oturum) return false;', 'if (!o) return true;') },
    { c: t.c.replace('{ ciz(v); karsilamaBak(v); }', '{ ciz(v); }') },
  ];
  for (const [i, d] of R.entries()) {
    const b = { ...t, ...d };
    assert.ok(Object.keys(d).some((k) => b[k] !== t[k]), `kırmızı ${i + 1} kurulamadı`);
    assert.ok(karsilamaIz(b).length >= 1, `kırmızı ${i + 1} yakalanmadı`);
  }
});

test('metinler: tek alan (yalnız web sitesi adresi); üç soru ve "üç" dili kabukta yok', () => {
  const m = oku(KAR);
  assert.match(m, /var KARSILAMA = 'Merhaba, ben Recla\. Web sitenin adresini yaz, oradan başlayalım\.';/);
  for (const t of ['Web sitenin adresi', 'Örn: firmam.com', 'Aramaya başla', 'Tek adım · Yalnız web siten', 'Web sitenin adresini yaz (örn: firmam.com).'])
    assert.ok(m.includes(t), 'kabukta yok: ' + t);
  for (const t of ['Ne satıyorsun', 'Kime satıyorsun', 'Nerede?', 'Örn: temizlik hizmeti', 'Örn: kuaförler', 'Örn: Kadıköy', 'Üçünü de doldur', 'üç şey', 'Üç satır'])
    assert.ok(!m.includes(t), 'kabukta duruyor: ' + t);
});

test('adres: yalnız alan adı biçimi geçer; şema yoksa https:// eklenir; serbest metin ve e-posta geçmez', () => {
  const { Y } = ortamK();
  assert.equal(Y.adres(' firmam.com '), 'https://firmam.com');
  assert.equal(Y.adres('https://recla.app'), 'https://recla.app');
  assert.equal(Y.adres('www.bekirzade.com.tr/hakkimizda'), 'https://www.bekirzade.com.tr/hakkimizda');
  assert.equal(Y.adres('xn--e1afmkfd.xn--p1ai'), 'https://xn--e1afmkfd.xn--p1ai');
  assert.equal(Y.adres('firmam.com\u200b'), 'https://firmam.com');
  for (const t of ['', 'temizlik hizmeti', 'kuaför', 'a.b', 'http://x', 'mail@x.com', 'localhost']) assert.equal(Y.adres(t), '', t);
  // recla-bilinc#829: etiket yalnız harf/rakam/tire (noktalama, alt çizgi, uçta tire yok) · en çok 2048 karakter · Unicode harf geçer
  assert.equal(Y.adres('kuaför.com.tr'), 'https://kuaför.com.tr');
  assert.equal(Y.adres('my-site.co'), 'https://my-site.co');
  for (const t of ['-firma.com', 'firma-.com', 'fi_rm.com', 'fi!rm.com', 'fi\u3002rm.com', 'a..com', 'a'.repeat(2045) + '.com']) assert.equal(Y.adres(t), '', t);
});

// ── sanal ortam: gerçek karşılama modülü ──
function oge(t) {
  return { tagName: t, children: [], attrs: {}, className: '', _m: '', value: '', disabled: false, dinle: {}, type: '', name: '', placeholder: '',
    get textContent() { return this._m + this.children.map((c) => c.textContent).join(''); }, set textContent(v) { this._m = String(v); this.children = []; },
    appendChild(c) { this.children.push(c); return c; }, setAttribute(k, v) { this.attrs[k] = String(v); }, getAttribute(k) { return this.attrs[k] ?? null; },
    addEventListener(tur, f) { this.dinle[tur] = f; } };
}
const tumu = (e) => [e, ...(e.children || []).flatMap(tumu)];
function ortamK({ ls = new Map(), kaydet = () => Promise.resolve() } = {}) {
  const w = {}, depo = { getItem: (k) => (ls.has(k) ? ls.get(k) : null), setItem: (k, v) => ls.set(k, String(v)) };
  vm.runInNewContext(oku(KAR), { window: w, document: { createElement: oge }, localStorage: depo, Promise, String });
  const cagri = [];
  return { Y: w.RC_KABUK_KARSILAMA, ls, cagri, K: { karsilamaKaydet: (a) => { cagri.push(['kaydet', JSON.parse(JSON.stringify(a))]); return kaydet(a); } } };
}
const bekle = () => new Promise((r) => setImmediate(r));

test('gerekli: girişsiz/kayıtsız → yok · adres kayıtlı → yok · adres yok → var (öteki alanlar boş olsa da dolu olsa da) · tamamlandıysa → yok', () => {
  const o = ortamK({ ls: new Map([['recla.karsilama.u-2', '1']]) });
  assert.equal(o.Y.gerekli(null), false);
  assert.equal(o.Y.gerekli({ owner: null, oturum: { uid: 'u-1' } }), false);
  assert.equal(o.Y.gerekli({ owner: { site: '' } }), false);
  assert.equal(o.Y.gerekli({ owner: { site: 'https://firmam.com' }, oturum: { uid: 'u-1' } }), false);
  assert.equal(o.Y.gerekli({ owner: { ozet: '', tur: '', sehir: '', site: '' }, oturum: { uid: 'u-1' } }), true);
  assert.equal(o.Y.gerekli({ owner: { ozet: 'a', tur: 'b', sehir: 'c', site: '' }, oturum: { uid: 'u-1' } }), true);
  assert.equal(o.Y.gerekli({ owner: { site: '' }, oturum: { uid: 'u-2' } }), false);
  assert.equal(o.Y.komut({ site: 'firmam.com' }), 'Web sitem: https://firmam.com. Siteme bak, ne sattığımı ve kime sattığımı çıkar; sonra bu işi alabilecek 20 yeni müşteri ara.');
  assert.doesNotMatch(o.Y.komut({ site: 'firmam.com' }), /\blead\b/i);
});

test('form: tek giriş kutusu; adressizken düğme kapalı + ipucu; adresle gönderince tek kayıt {site}, işaret yazılır, komut kurulur; kayıt hatasında düğme açılır, komut yok', async () => {
  const o = ortamK(), kap = oge('div'), bitti = [];
  o.Y.Karsilama(kap, { owner: { ozet: '', tur: '', sehir: '', site: '' }, oturum: { uid: 'u-1' } }, { K: o.K, uid: 'u-1', bitti: (k) => bitti.push(k) });
  assert.ok(tumu(kap).some((x) => x.attrs['data-karsilama'] === ''));
  assert.match(kap.textContent, /Merhaba, ben Recla\./);
  assert.doesNotMatch(kap.textContent, /Ne satıyorsun|Kime satıyorsun|Nerede\?/);
  const cta = tumu(kap).find((x) => x.attrs['data-karsilama-gonder'] === '');
  assert.equal(cta.disabled, true); assert.match(kap.textContent, /Web sitenin adresini yaz/);
  const g = tumu(kap).filter((x) => x.tagName === 'input');
  assert.equal(g.length, 1, 'adres dışında alan var'); assert.equal(g[0].name, 'site'); assert.equal(g[0].type, 'url');
  g[0].value = 'temizlik hizmeti'; g[0].dinle.input(); assert.equal(cta.disabled, true, 'adres olmayan metinle ilerliyor');
  g[0].value = 'firmam.com'; g[0].dinle.input();
  assert.equal(cta.disabled, false);
  const form = tumu(kap).find((x) => x.tagName === 'form');
  form.dinle.submit({ preventDefault() {}, stopImmediatePropagation() {} }); await bekle();
  assert.deepEqual(o.cagri, [['kaydet', { site: 'https://firmam.com' }]]);
  assert.equal(o.ls.get('recla.karsilama.u-1'), '1');
  assert.deepEqual(bitti, ['Web sitem: https://firmam.com. Siteme bak, ne sattığımı ve kime sattığımı çıkar; sonra bu işi alabilecek 20 yeni müşteri ara.']);
  // kırmızı (önizleme ölçümü): başarıdan sonra form gizli sohbet ekranında kalmaz, geri dönünce eski form görünmez
  assert.equal(tumu(kap).some((x) => x.tagName === 'form' || x.attrs['data-karsilama'] === ''), false);
  // kırmızı: kayıt başarısız → işaret yok, komut yok, düğme yeniden açık
  const h = ortamK({ kaydet: () => Promise.reject(new Error('RLS')) }), k2 = oge('div'), b2 = [];
  h.Y.Karsilama(k2, { owner: { site: 'recla.app' }, oturum: { uid: 'u-3' } }, { K: h.K, uid: 'u-3', bitti: (k) => b2.push(k) });
  tumu(k2).find((x) => x.tagName === 'form').dinle.submit({ preventDefault() {}, stopImmediatePropagation() {} }); await bekle(); await bekle();
  assert.deepEqual(b2, []); assert.equal(h.ls.get('recla.karsilama.u-3'), undefined);
  assert.equal(tumu(k2).find((x) => x.attrs['data-karsilama-gonder'] === '').disabled, false);
  assert.match(k2.textContent, /Kaydedilemedi: RLS/);
});

// ── sahte sunucu: gerçek veri katmanı ──
test('veri: karsilamaKaydet → meta okunur, sahibin satırına tek PATCH {meta} (öteki anahtarlar korunur, website eklenir); boş adres yazılmaz; oturumsuz istek 0', async () => {
  const kur = (oturumsuz) => {
    const istek = [], ls = new Map(oturumsuz ? [] : [['sb-ksbxeauuxzcwsccfjgpc-auth-token', JSON.stringify({ access_token: 'j', expires_at: 4102444800, user: { id: 'u-0', email: '', user_metadata: {} } })]]);
    const depo = (m) => ({ getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) });
    const cevap = (g, st = 200) => ({ ok: st < 400, status: st, headers: { get: () => null }, text: () => Promise.resolve(g == null ? '' : JSON.stringify(g)) });
    const fetch = (url, o = {}) => { const y = o.method || 'GET'; istek.push({ url, yontem: y, govde: o.body ? JSON.parse(o.body) : null });
      if (y !== 'GET') return Promise.resolve(cevap(null, 204));
      if (new URL(url).pathname.endsWith('/owners')) return Promise.resolve(cevap([{ id: 'own-1', business_name: 'Örnek İşletme', meta: { mail_channel: 'user_gmail_oauth' } }]));
      return Promise.resolve(cevap([])); };
    const window = {};
    const ctx = vm.createContext({ window, localStorage: depo(ls), sessionStorage: depo(new Map()), console: { warn() {}, log() {} }, Date,
      document: { documentElement: { setAttribute() {} } }, location: { pathname: '/app', search: '', hash: '', origin: 'https://recla.app', replace() {}, assign() {} },
      history: { replaceState() {} }, TextDecoder, AbortController, setTimeout, Promise, JSON, URL, Math, Object, fetch });
    vm.runInContext(oku(OTURUM), ctx); vm.runInContext(oku(VERI), ctx);
    return { R: window.RC_KABUK, istek };
  };
  const a = kur(false); await a.R.yukle();
  const once = a.istek.length;
  await a.R.karsilamaKaydet({ site: ' https://firmam.com ' });
  const y = a.istek.slice(once).filter((x) => x.yontem !== 'GET');
  assert.equal(y.length, 1); assert.equal(y[0].yontem, 'PATCH'); assert.match(y[0].url, /\/owners\?id=eq\.own-1$/);
  assert.deepEqual(y[0].govde, { meta: { mail_channel: 'user_gmail_oauth', website: 'https://firmam.com' } });
  const once2 = a.istek.length;
  await assert.rejects(() => a.R.karsilamaKaydet({ site: '  ' }), /boş/); assert.equal(a.istek.length, once2);
  assert.match(a.istek[0].url, /select=[^&]*site:meta-%3E%3Ewebsite|select=[^&]*site:meta->>website/);
  const b = kur(true);
  await assert.rejects(() => b.R.karsilamaKaydet({ site: 'firmam.com' }), /oturum yok/);
  assert.equal(b.istek.length, 0);
});
