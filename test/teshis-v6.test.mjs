// /teshis = ONAYLI prototip v6 (kullanıcı "v6 icin evet", 13 Eki 2026) · üretici tools/kur/kur_teshis_form.py · betik tools/kur/teshis_form.src.js
//   1 · üretici --denetle 0 (basılı sayfa = üretilen) · SEO kimliği (canonical · robots · title · JSON-LD) bugünkü /teshis'ten
//   2 · DOM: 8 adım + teşekkür · form action/method yok · tek submit tuşu · id="teshis-formu" (/app ?screen=pricing hedefi)
//   3 · gönderim gövdesi api/teshis.js dogrula2'den geçer; soyad/e-posta/rıza eksikken 400 alanları; istemci eksikte istek atmaz
//   4 · teşekkür + dönüşüm YALNIZ {ok:true}: sessionStorage + assets/olcum-donusum.js formDonusum (aynı sahte pencerede koşar);
//       502 / ok'suz 200 → depo 0, dönüşüm 0, görünür hata · 400 hatalar → alanın kendi adımı
//   5 · her submit'te preventDefault (geçersiz girişte de) · adres çubuğu değişmez
//   6 · beyaz dolgulu öğe 1 (statik CSS): beyaz zemin yalnız .lp-cta; seçili çip yeşil nokta
//   7 · takvim: cal.com yalnız tuşa basınca; Cal("modal") ön dolu config YALNIZ ad soyad + e-posta (DKS §BM; telefon gitmez), URL'ye kişisel veri yok
//   9 · dokunma alanı (DKS §BJ): durum çipinin tıklama alanı ≥44 px (görünen 30 px + ::after üst/alt 7 px)
//   8 · KIRMIZI: preventDefault kaldırılmış · ok:false'ta teşekkür · ok'suz 200'de teşekkür · depo fetch'ten önce → denetçi yakalar
//   node --test test/teshis-v6.test.mjs   (ağ yok; tarayıcı yok: sahte DOM, sayfanın kendi işaretlemesinden kurulur)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
import path from 'node:path';

const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const oku = (f) => readFileSync(path.join(KOK, f), 'utf8');
const SAYFA = oku('teshis/index.html');
const BETIK = SAYFA.match(/<script id="tf-betik">\n([\s\S]*?)<\/script>/)[1];
const DONUSUM = oku('assets/olcum-donusum.js');
const { dogrula2 } = createRequire(import.meta.url)(path.join(KOK, 'api/teshis.js'));

// ── en küçük sahte DOM: sayfanın <body>'sinden kurulur (betikler/stiller atlanır) ──
const BOS = new Set(['input', 'br', 'img', 'meta', 'link', 'hr', 'path']);
class Metin { constructor(t) { this.nodeType = 3; this.metin = t; this.parentNode = null; } get textContent() { return this.metin; } }
class El {
  constructor(tag, attrs = {}, dom) {
    this.nodeType = 1; this.tagName = tag.toUpperCase(); this.attrs = { ...attrs }; this.childNodes = []; this.parentNode = null; this.dom = dom; this.dinle = {};
    this.value = attrs.value || ''; this.checked = false; this.disabled = 'disabled' in attrs; this.type = attrs.type || '';
    const el = this; this.classList = { toggle(c, z) { const s = new Set((el.attrs.class || '').split(/\s+/).filter(Boolean)); (z === undefined ? !s.has(c) : z) ? s.add(c) : s.delete(c); el.attrs.class = [...s].join(' '); }, contains: (c) => (el.attrs.class || '').split(/\s+/).includes(c), add(c) { this.toggle(c, true); }, remove(c) { this.toggle(c, false); } };
  }
  get id() { return this.attrs.id || ''; }
  get className() { return this.attrs.class || ''; } set className(v) { this.attrs.class = v; }
  get children() { return this.childNodes.filter((c) => c.nodeType === 1); }
  get firstChild() { return this.childNodes[0] || null; } get lastChild() { return this.childNodes[this.childNodes.length - 1] || null; }
  get nextSibling() { const p = this.parentNode; if (!p) return null; return p.childNodes[p.childNodes.indexOf(this) + 1] || null; }
  getAttribute(a) { return a in this.attrs ? this.attrs[a] : null; } hasAttribute(a) { return a in this.attrs; }
  setAttribute(a, v) { this.attrs[a] = String(v); if (a === 'hidden') this.dom.degisti(this); }
  removeAttribute(a) { const v = a in this.attrs; delete this.attrs[a]; if (a === 'hidden' && v) this.dom.degisti(this); }
  get hidden() { return 'hidden' in this.attrs; } set hidden(z) { if (z) this.setAttribute('hidden', ''); else this.removeAttribute('hidden'); }
  get textContent() { return this.childNodes.map((c) => c.textContent).join(''); }
  set textContent(t) { this.childNodes.forEach((c) => { c.parentNode = null; }); this.childNodes = t === '' ? [] : [Object.assign(new Metin(String(t)), { parentNode: this })]; this.html = undefined; }
  get innerHTML() { return this.html !== undefined ? this.html : this.textContent; }
  set innerHTML(h) { this.textContent = String(h).replace(/<[^>]*>/g, ''); this.html = String(h); }
  appendChild(c) { return this.insertBefore(c, null); }
  insertBefore(c, ref) { if (c.parentNode) c.parentNode.removeChild(c); const i = ref ? this.childNodes.indexOf(ref) : -1; i < 0 ? this.childNodes.push(c) : this.childNodes.splice(i, 0, c); c.parentNode = this; if (c.tagName === 'SCRIPT') this.dom.betikler.push(c); return c; }
  removeChild(c) { this.childNodes = this.childNodes.filter((x) => x !== c); c.parentNode = null; return c; }
  addEventListener(t, fn) { (this.dinle[t] = this.dinle[t] || []).push(fn); }
  dispatchEvent(e) { e.target = e.target || this; let el = this; while (el) { for (const fn of el.dinle?.[e.type] || []) fn.call(el, e); el = el.parentNode; } return !e.defaultPrevented; }
  click() { if (this.disabled) return; this.dispatchEvent({ type: 'click', target: this, preventDefault() {} }); }
  focus() {} blur() {}
  *altlar() { for (const c of this.children) { yield c; yield* c.altlar(); } }
  matches(sel) { return sel.split(',').some((s) => uyar(this, s.trim())); }
  closest(sel) { let e = this; while (e && e.nodeType === 1) { if (e.matches(sel)) return e; e = e.parentNode; } return null; }
  querySelectorAll(sel) { return [...this.altlar()].filter((e) => e.matches(sel)); }
  querySelector(sel) { return this.querySelectorAll(sel)[0] || null; }
}
function uyar(el, s) {
  const m = s.match(/^([a-z][\w-]*)?((?:#[\w-]+|\.[\w-]+|\[[^\]]+\])*)$/i); if (!m) throw new Error('seçici desteklenmiyor: ' + s);
  if (m[1] && el.tagName !== m[1].toUpperCase()) return false;
  for (const p of m[2].match(/#[\w-]+|\.[\w-]+|\[[^\]]+\]/g) || []) {
    if (p[0] === '#' && el.id !== p.slice(1)) return false;
    if (p[0] === '.' && !el.classList.contains(p.slice(1))) return false;
    if (p[0] === '[') { const a = p.slice(1, -1).match(/^([\w-]+)(?:([*^]?=)["']?([^"']*)["']?)?$/); const v = el.getAttribute(a[1]);
      if (v === null) return false; if (a[2] === '=' && v !== a[3]) return false; if (a[2] === '*=' && !v.includes(a[3])) return false; if (a[2] === '^=' && !v.startsWith(a[3])) return false; }
  }
  return true;
}
function dom(html) {
  const d = { betikler: [], gozcu: [], degisti(el) { for (const g of this.gozcu) queueMicrotask(() => g([{ type: 'attributes', target: el }])); } };
  const kok = new El('html', {}, d), body = new El('body', {}, d), head = new El('head', {}, d); kok.appendChild(head); kok.appendChild(body);
  const govde = html.slice(html.indexOf('<body>') + 6, html.indexOf('</body>'));
  const R = /<!--[\s\S]*?-->|<(script|style)\b[^>]*>[\s\S]*?<\/\1>|<(\/?)([a-zA-Z][\w-]*)((?:[^>"']|"[^"]*"|'[^']*')*)>|([^<]+)/g;
  let yigin = [body], m;
  while ((m = R.exec(govde))) {
    if (m[5]) { const t = new Metin(m[5]); yigin.at(-1).childNodes.push(t); t.parentNode = yigin.at(-1); continue; }
    if (!m[3]) continue;
    if (m[2]) { const i = yigin.map((e) => e.tagName).lastIndexOf(m[3].toUpperCase()); if (i > 0) yigin = yigin.slice(0, i); continue; }
    const attrs = {}; for (const a of m[4].matchAll(/([^\s=\/]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g)) attrs[a[1]] = a[2] ?? a[3] ?? a[4] ?? '';
    const el = new El(m[3], attrs, d); yigin.at(-1).appendChild(el);
    if (!BOS.has(m[3].toLowerCase()) && !/\/\s*$/.test(m[4])) yigin.push(el);
  }
  for (const f of body.querySelectorAll('form')) for (const e of f.querySelectorAll('[name]')) f[e.getAttribute('name')] = e;
  for (const f of body.querySelectorAll('form')) f.requestSubmit = () => f.dispatchEvent({ type: 'submit', target: f, preventDefault() { this.defaultPrevented = true; } });
  const document = { documentElement: kok, head, body, readyState: 'complete', dinle: {},
    getElementById: (i) => body.querySelector('#' + i), querySelector: (s) => body.querySelector(s), querySelectorAll: (s) => body.querySelectorAll(s),
    createElement: (t) => new El(t, {}, d), addEventListener() {} };
  return { document, d };
}

// Sayfayı (form betiği + olcum-donusum) sahte pencerede kurar. yanit: fetch'in döneceği {status, body}
function kur({ betik = BETIK, yanit = { status: 200, body: { ok: true, success: true } }, donusum = true } = {}) {
  const { document, d } = dom(SAYFA);
  const istekler = [], olaylar = [], depo = new Map(), konum = { href: 'https://recla.app/teshis', search: '', pathname: '/teshis', assign(u) { this.href = u; } };
  const w = { document, location: konum, istekler, olaylar, depo,
    sessionStorage: { setItem(k, v) { depo.set(k, String(v)); }, getItem(k) { return depo.has(k) ? depo.get(k) : null; } },
    setTimeout, clearTimeout, setInterval: () => 0, clearInterval() {}, AbortController, JSON, Promise, Error, String, Object, Date, Math, console, Event: class { constructor(t) { this.type = t; } },
    MutationObserver: class { constructor(fn) { this.fn = fn; } observe() { d.gozcu.push(this.fn); } disconnect() {} },
    rcOlcum: (ad, v) => olaylar.push([ad, v && v.tur]),
    fetch: (u, o) => { istekler.push({ u: String(u), govde: JSON.parse(o.body) }); if (typeof yanit === 'function') return yanit(); const y = yanit;
      return Promise.resolve({ ok: y.status < 300, status: y.status, json: () => Promise.resolve(y.body) }); } };
  w.window = w; vm.createContext(w);
  vm.runInContext(betik, w);
  if (donusum) vm.runInContext(DONUSUM, w);
  const $ = (i) => document.getElementById(i), f = $('teshis-formu');
  const gonder = () => { const e = { type: 'submit', target: f, defaultPrevented: false, preventDefault() { this.defaultPrevented = true; } }; f.dispatchEvent(e); return e.defaultPrevented; };
  const cip = (i) => $('tf-secenek').querySelectorAll('button')[i].click();
  return { w, document, $, f, gonder, cip };
}
const bekle = () => new Promise((r) => setTimeout(r, 20));
const DOLU = { isletme: 'Yılmaz Kuaför', sehir: 'İzmir', site_adresi: 'yilmazkuafor.com', ad: 'Ayşe', soyad: 'Yılmaz', eposta: 'ayse@ornek.com', telefon: '0535 207 26 06' };
// adım 1-3 seçer, 4-8 doldurur, gönderir. eksik: boş bırakılacak alanlar · riza: kutu
async function doldurGonder(s, { eksik = [], riza = true } = {}) {
  const adimlar = [];
  s.cip(0); adimlar.push(s.gonder()); s.cip(2); adimlar.push(s.gonder()); s.cip(1); adimlar.push(s.gonder());
  for (const [k, v] of Object.entries(DOLU)) s.f[k].value = eksik.includes(k) ? '' : v;
  s.f.riza.checked = riza;
  for (let n = 4; n <= 8; n++) { adimlar.push(s.gonder()); }
  await bekle();
  return adimlar;
}
const gorunur = (el) => !!el && !el.closest('[hidden]');

test('1 · üretici --denetle 0 · SEO kimliği bugünkü /teshis\'ten', () => {
  const r = spawnSync('python3', ['tools/kur/kur_teshis_form.py', '--denetle'], { cwd: KOK, encoding: 'utf8' });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  const seo = oku('tools/kur/kaynak/teshis-seo-f3126358.html').trim().split('\n');
  assert.equal(seo.length, 14);
  for (const s of seo) assert.ok(SAYFA.includes(s), 'SEO satırı yok: ' + s.slice(0, 80));
  assert.ok(SAYFA.includes('<link rel="canonical" href="https://recla.app/teshis">') && SAYFA.includes('<meta name="robots" content="index,follow">'));
  assert.ok(!SAYFA.includes('noindex'), 'landing tabanının noindex satırı kaldı');
  assert.equal((SAYFA.match(/<title>/g) || []).length, 1); assert.equal((SAYFA.match(/<meta name="description"/g) || []).length, 1);
  assert.equal((SAYFA.match(/<h1\b/g) || []).length, 1);
});

test('2 · DOM: 8 adım + teşekkür · action/method yok · tek submit · adım 1 7T-A, adım 2 7T-B', () => {
  const f = SAYFA.match(/<form\b[^>]*>/g); assert.equal(f.length, 1);
  assert.ok(/id="teshis-formu"/.test(f[0]) && /novalidate/.test(f[0])); assert.ok(!/\baction=|\bmethod=/.test(f[0]), 'form action/method var: ' + f[0]);
  assert.equal((SAYFA.match(/type="submit"/g) || []).length, 1);
  for (let n = 4; n <= 8; n++) assert.ok(SAYFA.includes(`data-adim="${n}"`), 'adım ' + n);
  assert.ok(SAYFA.includes('data-akis-adim="form"') && SAYFA.includes('data-akis-adim="alindi" hidden'));
  const s = kur();
  const metin = () => s.$('tf-secenek').querySelectorAll('button').map((b) => b.textContent);
  assert.deepEqual(metin(), ['Finans', 'Sağlık', 'Lojistik', 'Profesyonel hizmetler', 'Üretim', 'Diğer (yaz)']);
  assert.equal(s.$('tf-sayac').textContent, '1/8'); assert.equal(s.$('tf-ileri').disabled, true, 'seçimsiz İleri açık');
  s.cip(5); assert.ok(gorunur(s.$('tf-diger')), '"Diğer (yaz)" alanı açılmadı'); assert.equal(s.$('tf-ileri').disabled, true);
  s.cip(0); assert.equal(s.$('tf-secenek').querySelectorAll('button')[0].getAttribute('data-hal'), 'canli'); s.gonder();
  assert.deepEqual(metin(), ['Aramada çıkmıyorum', 'Telefon ve mesajlara yetişemiyorum', 'Kayıt ve takip elle yürüyor', 'Ekip içi iletişim dağınık', 'Diğer']);
  assert.match(s.$('lp-alt').textContent, /7T-B.*son el kurucuda \(B3\)/);
  s.cip(0); s.gonder(); s.cip(0); s.gonder();
  for (let n = 4; n <= 8; n++) {
    assert.equal(s.$('tf-sayac').textContent, n + '/8');
    for (let k = 4; k <= 8; k++) assert.equal(gorunur(s.f.querySelector(`[data-adim="${k}"]`)), k === n, `adım ${n}'de blok ${k}`);
    if (n === 4 || n === 5 || n === 8) assert.equal(s.$('tf-soru').textContent, '████');
    for (const [k, v] of Object.entries(DOLU)) s.f[k].value = v; s.f.riza.checked = true;
    if (n < 8) s.gonder();
  }
  assert.equal(s.$('tf-ileri').textContent, 'Teşhis talebini gönder');
});

test('3 · gövde dogrula2\'den geçer · soyad/e-posta/rıza eksikken 400 alanları · istemci eksikte istek atmaz', async () => {
  const s = kur(); await doldurGonder(s);
  assert.equal(s.w.istekler.length, 1); const { u, govde } = s.w.istekler[0];
  assert.equal(u, '/api/teshis');
  assert.deepEqual(Object.keys(govde).sort(), ['ad', 'darbogaz', 'dil', 'ekip', 'eposta', 'form_surum', 'isletme', 'iys_eposta', 'kaynak', 'riza', 'sehir', 'sektor', 'site_adresi', 'sitem_yok', 'soyad', 'telefon']);
  assert.equal(govde.form_surum, 2); assert.equal(govde.riza, true); assert.equal(govde.iys_eposta, false);
  assert.deepEqual([govde.sektor, govde.darbogaz, govde.ekip], ['Finans', 'Kayıt ve takip elle yürüyor', '11-50 kişi']);
  const d = dogrula2(govde); assert.equal(d.ok, true, JSON.stringify(d.hatalar));
  const eksik = { ...govde }; delete eksik.soyad; delete eksik.eposta; eksik.riza = false;
  assert.deepEqual(Object.keys(dogrula2(eksik).hatalar).sort(), ['eposta', 'riza', 'soyad']);
  for (const [alan, adim] of [['soyad', 6], ['eposta', 7]]) {
    const k = kur(); await doldurGonder(k, { eksik: [alan] });
    assert.equal(k.w.istekler.length, 0, alan + ' boşken istek atıldı'); assert.equal(k.$('tf-sayac').textContent, adim + '/8');
    assert.ok(k.f.querySelector(`[data-h="${alan}"]`).textContent.length > 0, alan + ' hata metni yok');
  }
  const r = kur(); await doldurGonder(r, { riza: false });
  assert.equal(r.w.istekler.length, 0, 'rızasız istek atıldı'); assert.match(r.f.querySelector('[data-h="riza"]').textContent, /onay kutusu/);
  const yok = kur(); yok.cip(0); yok.gonder(); yok.cip(0); yok.gonder(); yok.cip(0); yok.gonder();
  for (const [k, v] of Object.entries(DOLU)) yok.f[k].value = v; yok.gonder(); yok.$('tf-sitem-yok').click(); yok.f.riza.checked = true;
  for (let n = 5; n <= 8; n++) yok.gonder(); await bekle();
  assert.equal(yok.w.istekler[0].govde.sitem_yok, true); assert.equal(yok.w.istekler[0].govde.site_adresi, ''); assert.equal(dogrula2(yok.w.istekler[0].govde).ok, true);
  // DKS §BU4: site boş + "Sitem yok" işaretsiz → adım 5 geçer, istek gider; yazılmış ama tanınmayan adres adım 5'te kalır
  const bos = kur(); await doldurGonder(bos, { eksik: ['site_adresi'] });
  assert.equal(bos.w.istekler.length, 1, 'boş site adım 5\'te kaldı'); assert.equal(bos.w.istekler[0].govde.site_adresi, ''); assert.equal(bos.w.istekler[0].govde.sitem_yok, false);
  assert.equal(dogrula2(bos.w.istekler[0].govde).ok, true);
  const bz = kur(); bz.cip(0); bz.gonder(); bz.cip(0); bz.gonder(); bz.cip(0); bz.gonder();
  for (const [k, v] of Object.entries(DOLU)) bz.f[k].value = v; bz.f.site_adresi.value = 'yok'; bz.gonder(); bz.gonder();
  assert.equal(bz.$('tf-sayac').textContent, '5/8'); assert.equal(bz.f.querySelector('[data-h="site_adresi"]').textContent, 'Site adresi tanınmadı.');
});

async function sonuc(yanit, betik) {
  const s = kur({ yanit, betik }); await doldurGonder(s); await bekle();
  return { s, depo: s.w.depo.get('rc-teshis-prototip') || null, donusum: s.w.olaylar.filter((o) => o[0] === 'donusum' && o[1] === 'form').length,
    alindi: gorunur(s.f.querySelector('[data-akis-adim="alindi"]')), form: gorunur(s.f.querySelector('[data-akis-adim="form"]')),
    hata: s.$('tf-gonder-h').innerHTML, istek: s.w.istekler.length, tus: s.$('tf-ileri').textContent };
}

test('4 · teşekkür + dönüşüm YALNIZ {ok:true}; 502 / ok\'suz 200 → depo 0, dönüşüm 0, hata; 400 → alanın adımı', async () => {
  const iyi = await sonuc({ status: 200, body: { ok: true, success: true } });
  assert.equal(iyi.istek, 1); assert.ok(iyi.depo, 'ok:true sonrası depo yok'); assert.equal(iyi.donusum, 1, 'olcum-donusum form dönüşümünü saymadı');
  assert.equal(iyi.alindi, true); assert.equal(iyi.form, false); assert.equal(iyi.tus, '15 dakikalık teşhis saati seç');
  assert.equal(iyi.s.$('t-eposta').textContent, 'ayse@ornek.com'); assert.equal(iyi.s.$('tf-soru').textContent, 'Teşekkürler, talebin alındı.');
  assert.deepEqual(Object.keys(JSON.parse(iyi.depo)).sort(), ['ad', 'eposta', 'isletme', 'iys', 'tel']);
  for (const y of [{ status: 502, body: { ok: false, reason: 'upstream' } }, { status: 200, body: {} }, { status: 200, body: { success: true } }, { status: 500, body: null }]) {
    const k = await sonuc(y);
    assert.equal(k.depo, null, JSON.stringify(y) + ': depo yazıldı'); assert.equal(k.donusum, 0, JSON.stringify(y) + ': dönüşüm sayıldı');
    assert.equal(k.alindi, false); assert.match(k.hata, /^Gönderilemedi\. Bir daha dene ya da ara: <a class="tel" href="tel:\+905352072606">0535 207 26 06<\/a>$/);
    assert.equal(k.s.$('tf-ileri').disabled, false, 'tuş kilitli kaldı'); assert.equal(k.tus, 'Teşhis talebini gönder');
  }
  const v400 = await sonuc({ status: 400, body: { ok: false, reason: 'validation', hatalar: { soyad: 'Soyadını yaz.', telefon: 'Telefon numarası tanınmadı. Örnek: 0535 207 26 06' } } });
  assert.equal(v400.depo, null); assert.equal(v400.donusum, 0); assert.equal(v400.s.$('tf-sayac').textContent, '6/8');
  assert.equal(v400.s.f.querySelector('[data-h="soyad"]').textContent, 'Soyadını yaz.');
});

test('5 · her submit\'te preventDefault (geçersiz girişte de) · adres çubuğu değişmez', async () => {
  const s = kur();
  assert.equal(s.gonder(), true, 'seçimsiz adım 1');
  const adimlar = await doldurGonder(kur(), { eksik: ['isletme'] });
  assert.ok(adimlar.every(Boolean), 'geçersiz girişte varsayılan gönderim engellenmedi');
  const iyi = await sonuc({ status: 200, body: { ok: true } });
  assert.equal(iyi.s.w.location.href, 'https://recla.app/teshis'); assert.equal(iyi.s.gonder(), true, 'teşekkürde tuş varsayılan gönderimi engellemedi');
});

test('6 · beyaz dolgulu öğe 1 (statik CSS): beyaz zemin yalnız .lp-cta; seçili çip = yeşil nokta', () => {
  const css = [...SAYFA.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/g)].map((m) => m[1]).join('\n').replace(/\/\*[\s\S]*?\*\//g, '');
  const beyaz = [];
  for (const m of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) if (/background(?:-color)?\s*:\s*(var\(--yazi\)|#fff\b|#ffffff\b|white\b|#f2f4f8\b|#f4efe6\b)/i.test(m[2])) beyaz.push(m[1].trim());
  assert.deepEqual(beyaz.sort(), ['.lp-aday-k button[aria-pressed=true]', '.lp-cta'], 'beyaz zeminli seçiciler: ' + beyaz.join(' | '));
  const { document } = dom(SAYFA);
  assert.equal(document.querySelectorAll('.lp-cta').length, 1); assert.equal(document.querySelectorAll('.lp-aday-k').length, 0);
  assert.match(css, /\.sb-durum\[data-hal=canli\] i\{background:var\(--yesil\)/);
  assert.ok(!/button\.sb-durum\[data-hal=canli\]\{[^}]*background/.test(css), 'seçili çipin zemini değişiyor');
});

test('7 · takvim: cal.com yalnız tuşa basınca; Cal("modal") ön dolu config; URL\'ye kişisel veri yok', async () => {
  const iyi = await sonuc({ status: 200, body: { ok: true } });
  const w = iyi.s.w;
  assert.equal(w.Cal, undefined, 'tuştan önce Cal yüklendi'); assert.equal(iyi.s.document.head.querySelectorAll('script').length, 0);
  iyi.s.gonder(); await bekle();
  const sc = iyi.s.document.head.querySelectorAll('script'); assert.equal(sc.length, 1); assert.equal(sc[0].src, 'https://app.cal.com/embed/embed.js');
  const modal = w.Cal.q.find((a) => a[0] === 'modal'); assert.ok(modal, 'Cal("modal") yok');
  assert.equal(modal[1].calLink, 'recla/teshis-15dk');
  assert.ok(w.Cal.q.some((a) => a[0] === 'on' && a[1].action === 'bookingSuccessful'), 'olcum-donusum randevu dinleyicisi bağlanmadı');
  assert.deepEqual(Object.keys(modal[1].config).filter((k) => k !== 'theme').sort(), ['email', 'name'], 'DKS §BM: Cal\'a YALNIZ ad + e-posta');
  assert.ok(!JSON.stringify(modal[1].config).includes('5352072606'), 'telefon Cal\'a gidiyor (DKS §BM)');
  assert.deepEqual({ ...modal[1].config, theme: undefined }, { name: 'Ayşe Yılmaz', email: 'ayse@ornek.com', theme: undefined });
  assert.ok(!/calLink:[^}]*\?/.test(BETIK) && !/cal\.com\/[^"]*\?(name|email)=/.test(BETIK), 'ön dolu değer bağlantıya yazılıyor');
  assert.equal(w.location.href, 'https://recla.app/teshis');
  assert.ok(gorunur(iyi.s.$('tf-takvim-b')), '"Takvim yükleniyor…" görünmedi');
});

// ── 8 · KIRMIZI örnekler: aynı denetçi bozulmuş betikleri düşürür ──
async function denetle(betik) {
  const sorun = [];
  const k = kur({ betik, yanit: { status: 200, body: { ok: true } } }); if (!(await doldurGonder(k, { eksik: ['ad'] })).every(Boolean)) sorun.push('preventDefault');
  for (const y of [{ status: 502, body: { ok: false } }, { status: 200, body: {} }]) {
    const r = await sonuc(y, betik); if (r.depo || r.donusum || r.alindi) sorun.push('ok olmadan teşekkür/dönüşüm ' + y.status);
  }
  const b = kur({ betik, yanit: () => new Promise(() => {}) }); await doldurGonder(b); await bekle();
  if (b.w.depo.size) sorun.push('depo yanıttan önce');
  return sorun;
}
test('8 · KIRMIZI: preventDefault kaldırılmış · ok:false teşekkür · ok\'suz 200 · depo yanıttan önce → denetçi yakalar', async () => {
  assert.deepEqual(await denetle(BETIK), [], 'yeşil betik');
  const boz = (a, b) => { assert.ok(BETIK.includes(a), 'kalıp yok: ' + a); return BETIK.replace(a, b); };
  const kirmizi = {
    preventDefault: boz('e.preventDefault();   // her durumda', '// kaldırıldı'),
    okfalse: boz('if (x.r.ok && x.j.ok === true) return tesekkur(veri);', 'return tesekkur(veri);'),
    oksuz200: boz('if (x.r.ok && x.j.ok === true) return tesekkur(veri);', 'if (x.r.ok) return tesekkur(veri);'),
    once: boz('var veri = govde(); gidiyor = true;', 'var veri = govde(); sessionStorage.setItem(ANAHTAR, "1"); gidiyor = true;'),
  };
  for (const [ad, b] of Object.entries(kirmizi)) assert.ok((await denetle(b)).length > 0, ad + ' kırmızısı yakalanmadı');
});

// ── 9 · DKS §BJ: dokunma alanı ≥ 44 px (görünen çip 30 px kalır; ::after tıklama alanını genişletir) ──
test('9 · dokunma alanı: button.sb-durum::after üst/alt genişlemesi, görünen 30 px + genişleme ≥ 44 px', () => {
  const m = SAYFA.match(/button\.sb-durum::after\{([^}]*)\}/);
  assert.ok(m, 'button.sb-durum::after kuralı yok (dokunma alanı 30 px kalır)');
  const px = (k) => { const x = m[1].match(new RegExp('(?:^|;)' + k + ':(-?\\d+)px')); return x ? -Number(x[1]) : 0; };
  assert.ok(30 + px('top') + px('bottom') >= 44, `dokunma alanı ${30 + px('top') + px('bottom')} px < 44`);
  assert.match(m[1], /position:absolute/); assert.match(SAYFA, /button\.sb-durum\{[^}]*position:relative/);
  // ::after yalnız düğme kesmiyorsa tıklanır (14 Eki canlı ölçüm: landing çipinin overflow:hidden'ı alanı 30 px'e indirdi)
  assert.match(SAYFA, /button\.sb-durum\{overflow:visible\}/, 'düğme overflow:visible değil → ::after kesilir');
});
