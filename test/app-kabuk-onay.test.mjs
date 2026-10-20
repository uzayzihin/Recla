// /app kabuğu Onay ekranı (aşama 2, KİKS §EH2 · §EF4 · §ED1 · §ET2): #208'in onay mantığı yeni claude.ai kabuğunda (assets/app-kabuk-onay.js).
// Gönderim yalnız parti ayrıntısındaki açık "Onayla & gönder" dokunuşuyla; veri katmanı görülen metnin parmak izini yeniden okur, değiştiyse istek
// yok; sonra sahibin jetonuyla /approve-batch {batch_id}. Kart yalnız ayrıntıyı açar. Düzenle sürerken gönderim kapalı. Girişsiz örnek kipte örnek
// parti "örnek" işaretli, her dokunuş girişi açar, dış istek yok.
// Kırmızı: kartta onay · dokunuşsuz gönderim · örnek kipte istek · gerçek kipte örnek veri · eski uygulamaya geçiş · metin karşılaştırmasız istek → RET.
//   node --test test/app-kabuk-onay.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import vm from 'node:vm';

const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const oku = (f) => readFileSync(path.join(KOK, f), 'utf8');
const KABUK = 'app/index.html', VERI = 'assets/app-kabuk-veri.js', OTURUM = 'assets/app-oturum.js', ONAY = 'assets/app-kabuk-onay.js', CLAUDE = 'assets/app-kabuk-claude.js';
const fn = (s, ad) => { const i = s.indexOf('function ' + ad + '('); if (i < 0) return ''; const j = s.indexOf('\n    }\n', i); return s.slice(i, j < 0 ? undefined : j + 6); };

export function onayIz({ h, onay, claude, veri }) {
  const s = [];
  if (!/<script src="\/assets\/app-kabuk-onay\.js" defer><\/script>\n(?:<script src="\/assets\/[\w-]+\.js" defer><\/script>\n)*<script src="\/assets\/app-kabuk-claude\.js" defer><\/script>/.test(h)) s.push('onay betiği kabukta yok (ya da sırası yanlış)');
  const liste = fn(onay, 'liste'), gonder = fn(onay, 'gonder'), ayrinti = fn(onay, 'ayrinti');
  if (!liste || !gonder || !ayrinti) s.push('liste / ayrıntı / gönder yok');
  if (/partiOnayla|gonder\(/.test(liste)) s.push('kartta onay: dokunuş yalnız ayrıntıda');
  if (!/k\.addEventListener\('click', function \(\) \{ acik = x\.id; duzen = null; ayrinti\(\); \}\);/.test(liste)) s.push('kart ayrıntıyı açmıyor');
  const cagri = (onay.match(/partiOnayla\(/g) || []).length + (claude.match(/partiOnayla\(/g) || []).length;
  if (cagri !== 1 || !/function gonder\(p, ornek\) \{\n      if \(ornek\) \{ sec\.giris\(\); return; \}\n      if \(duzen \|\| gidiyor\) return;[\s\S]*?sec\.K\.partiOnayla\(p\.id, p\.parmak\)/.test(gonder)) s.push(`partiOnayla çağrı yeri ${cagri} (yalnız gönder dokunuşu, örnek ve düzenleme kontrolünden sonra)`);
  if (!/g\.disabled = !!duzen \|\| gidiyor;/.test(ayrinti)) s.push('düzenleme sürerken gönderim açık');
  if ((ayrinti.match(/gonder\(p, ornek\)/g) || []).length !== 1) s.push('"Onayla & gönder" tek düğmeye bağlı değil');
  for (const [ad, f] of [['reddet', fn(onay, 'reddet')], ['Düzenle', ayrinti]]) if (!/if \(ornek\) \{ sec\.giris\(\); return; \}/.test(f)) s.push(`${ad}: örnek kipte giriş açılmıyor`);
  // gerçek kipte örnek veri 0: örnek parti yalnız örnek kipte (ornekOnay), girişli çizim örnek kutusunu kaldırır
  if ((claude.match(/ornekParti\(/g) || []).length !== 1 || !/function ornekOnay\(\)[\s\S]*?ornek: true, partiler: RC_KABUK_ONAY\.ornekParti\('Örnek İşletme'\)/.test(claude)) s.push('örnek parti örnek kip dışında');
  if (!/var orn = d\.querySelector\('\[data-onay-ornek\]'\); if \(orn\) orn\.remove\(\);/.test(claude) || !/ornek: false, partiler: parti,/.test(claude)) s.push('gerçek kipte örnek parti kalıyor');
  if (/\/app\/uygulama/.test(onay + claude)) s.push('eski uygulamaya geçiş');
  if (!/if \(taslak && \(v\.parti \|\| \[\]\)\.length\) onayKarti\(m, v\.parti\.length\);/.test(claude)) s.push('sohbetten Onay kartı yok');
  // veri katmanı: istek öncesi görülen metin karşılaştırılır; tek gönderim ucu
  const po = (veri.match(/function partiOnayla\([\s\S]*?\n  \}\n/) || [''])[0];
  if (!/if \(!id \|\| !gorulen\) return Promise\.resolve\(\{ durum: 'dokunus_yok' \}\);/.test(po)) s.push('dokunuşsuz (görülen metinsiz) çağrı engeli yok');
  if (!/if \(p\.parmak !== gorulen\) return \{ durum: 'muhur_uyusmuyor' \};\n\s*return fetch\(O\.URL \+ '\/functions\/v1\/claude-proxy\/approve-batch'/.test(po)) s.push('metin değiştiyse gönderim engeli yok (önce karşılaştırma, sonra istek)');
  if ((veri.match(/claude-proxy\/approve-batch/g) || []).length !== 1 || /approve-batch/.test(onay + claude + h)) s.push('approve-batch yalnız partiOnayla içinde');
  if (!/JSON\.stringify\(\{ batch_id: id \}\)/.test(po)) s.push('istek gövdesi {batch_id} değil');
  return s;
}
const dosyalar = () => ({ h: oku(KABUK), onay: oku(ONAY), claude: oku(CLAUDE), veri: oku(VERI) });

test('EH2 · onay ekranı: tek gönderim yeri dokunuş, örnek kipte istek 0, gerçek kipte örnek veri 0, eski uygulamaya geçiş 0', () => {
  assert.deepEqual(onayIz(dosyalar()), []);
});

test('EH5 kırmızı: kartta onay · dokunuşsuz gönderim · örnek kipte istek · düzenlerken gönderim · gerçek kipte örnek veri · eski uygulama · karşılaştırmasız istek → RET', () => {
  const t = dosyalar();
  const R = [
    { onay: t.onay.replace("k.addEventListener('click', function () { acik = x.id; duzen = null; ayrinti(); });", "k.addEventListener('click', function () { sec.K.partiOnayla(x.id, x.parmak); });") },
    { onay: t.onay.replace("      if (ornek) { sec.giris(); return; }\n      if (duzen || gidiyor) return;\n      gidiyor = true;", "      if (duzen || gidiyor) return;\n      gidiyor = true;") },
    { onay: t.onay.replace('g.disabled = !!duzen || gidiyor;', 'g.disabled = gidiyor;') },
    { onay: t.onay.replace("function reddet(p, ornek) {\n      if (ornek) { sec.giris(); return; }\n", 'function reddet(p, ornek) {\n') },
    { claude: t.claude.replace('ornek: false, partiler: parti,', "ornek: false, partiler: RC_KABUK_ONAY.ornekParti('x'),") },
    { claude: t.claude.replace("var orn = d.querySelector('[data-onay-ornek]'); if (orn) orn.remove();", '') },
    { claude: t.claude.replace('if (taslak && (v.parti || []).length) onayKarti(m, v.parti.length);', 'if (taslak) location.href = "/app/uygulama/onay";') },
    { veri: t.veri.replace("    if (!id || !gorulen) return Promise.resolve({ durum: 'dokunus_yok' });\n", '') },
    { veri: t.veri.replace("      if (p.parmak !== gorulen) return { durum: 'muhur_uyusmuyor' };\n", '') },
    { claude: t.claude + "\nfetch(O.URL + '/functions/v1/claude-proxy/approve-batch');" },
  ];
  for (const [i, d] of R.entries()) {
    const b = { ...t, ...d };
    assert.ok(Object.keys(d).some((k) => b[k] !== t[k]), `kırmızı ${i + 1} kurulamadı`);
    assert.ok(onayIz(b).length >= 1, `kırmızı ${i + 1} yakalanmadı`);
  }
});

// ── sahte belge: gerçek app-kabuk-onay.js, dokunuşlar ──
function ogeYap(t) {
  const e = { tagName: t, children: [], attrs: {}, className: '', _metin: '', disabled: false, value: '', dinle: {},
    get textContent() { return this._metin + this.children.map((c) => c.textContent).join(''); },
    set textContent(v) { this._metin = String(v); this.children = []; },
    appendChild(c) { this.children.push(c); return c; }, insertBefore(c) { this.children.unshift(c); return c; },
    setAttribute(k, v) { this.attrs[k] = String(v); }, getAttribute(k) { return this.attrs[k] ?? null; },
    addEventListener(tur, f) { this.dinle[tur] = f; }, click() { if (this.dinle.click) this.dinle.click(); } };
  return e;
}
const tumu = (e) => [e, ...e.children.flatMap(tumu)];
const bul = (kap, ozn, deger) => tumu(kap).find((x) => x.attrs[ozn] !== undefined && (deger === undefined || x.attrs[ozn] === deger));
const dugmeBul = (kap, metin) => tumu(kap).find((x) => x.tagName === 'button' && x.textContent.startsWith(metin));
function onayOrtam({ ornek, partiler, onaylaCevap = { durum: 'gonderildi', sayi: 1 } }) {
  const cagri = [], window = { confirm: () => true };
  const document = { createElement: ogeYap, createTextNode: (m) => ({ textContent: m, children: [], attrs: {} }) };
  vm.runInContext(oku(ONAY), vm.createContext({ window, document, Promise, String }));
  const K = { partiOnayla: (id, p) => { cagri.push(['onayla', id, p]); return Promise.resolve(onaylaCevap); }, partiOku: () => { cagri.push(['oku']); return Promise.resolve([]); },
    partiReddet: (id) => { cagri.push(['reddet', id]); return Promise.resolve(); }, mesajDuzenle: (id, k, m) => { cagri.push(['duzenle', id, k, m]); return Promise.resolve(); } };
  const kap = ogeYap('div');
  const P = partiler || window.RC_KABUK_ONAY.ornekParti('Örnek İşletme');
  window.RC_KABUK_ONAY.Onay(kap, { ornek, partiler: P, giris: () => cagri.push(['giris']), K });
  return { kap, cagri, R: window.RC_KABUK_ONAY };
}
const bekle = () => new Promise((r) => setImmediate(r));

test('örnek kip: örnek parti "örnek" işaretli; kart ayrıntıyı açar; Onayla & gönder · Düzenle · Reddet girişi açar, gönderim 0', async () => {
  const o = onayOrtam({ ornek: true });
  assert.ok(bul(o.kap, 'data-ornek', 'parti'), '"örnek" işareti');
  bul(o.kap, 'data-parti', 'ornek-p1').click();
  assert.ok(bul(o.kap, 'data-parti-detay', 'ornek-p1'), 'ayrıntı açılmadı');
  assert.equal(o.cagri.length, 0, 'kart dokunuşu istek yaptı');
  dugmeBul(o.kap, 'Onayla & gönder').click(); dugmeBul(o.kap, 'Düzenle').click(); dugmeBul(o.kap, 'Reddet').click();
  assert.deepEqual(o.cagri, [['giris'], ['giris'], ['giris']]);
});

test('girişli: kart → ayrıntı; Onayla & gönder → tek partiOnayla(id, görülen parmak); düzenlerken düğme kapalı; Reddet → iptal, onay isteği 0', async () => {
  const p = [{ id: 'b-1', kanal: 'posta', saat: '10:00', parmak: 'pz1', mesajlar: [{ id: 'm-1', kime: 'Örnek Kurum', tur: 'diş', ilce: 'Kadıköy', konu: 'Tanışma', metin: 'Merhaba', neden: 'yorumlarda randevu derdi' }] }];
  const o = onayOrtam({ ornek: false, partiler: p });
  assert.equal(bul(o.kap, 'data-ornek'), undefined, 'gerçek kipte örnek işareti');
  bul(o.kap, 'data-parti', 'b-1').click();
  assert.match(o.kap.textContent, /Kime Örnek Kurum/); assert.match(o.kap.textContent, /Neden bu mesaj: yorumlarda randevu derdi/);
  dugmeBul(o.kap, 'Düzenle').click();
  assert.equal(bul(o.kap, 'data-parti-gonder', 'b-1').disabled, true, 'düzenlerken gönderim açık');
  bul(o.kap, 'data-parti-gonder', 'b-1').click(); await bekle();
  assert.equal(o.cagri.filter((x) => x[0] === 'onayla').length, 0);
  dugmeBul(o.kap, 'Vazgeç').click();
  bul(o.kap, 'data-parti-gonder', 'b-1').click(); await bekle(); await bekle();
  assert.deepEqual(o.cagri.filter((x) => x[0] === 'onayla'), [['onayla', 'b-1', 'pz1']]);
  assert.match(o.kap.textContent, /Tamam\. 1 mesaj gönderildi\./);
  const r = onayOrtam({ ornek: false, partiler: p });
  bul(r.kap, 'data-parti', 'b-1').click(); dugmeBul(r.kap, 'Reddet').click(); await bekle(); await bekle();
  assert.deepEqual(r.cagri.map((x) => x[0]), ['reddet', 'oku']);
  // metin değişmiş: uyarı + yeniden okuma, gönderildi denmez
  const m = onayOrtam({ ornek: false, partiler: p, onaylaCevap: { durum: 'muhur_uyusmuyor' } });
  bul(m.kap, 'data-parti', 'b-1').click(); bul(m.kap, 'data-parti-gonder', 'b-1').click(); await bekle(); await bekle(); await bekle();
  assert.match(m.kap.textContent, /Taslak değişmiş; yeni onay gerekir\./); assert.doesNotMatch(m.kap.textContent, /gönderildi/);
});

// ── sahte sunucu: gerçek veri katmanı sanal ortamda (#208'den, değişmeden) ──
const J = (x) => JSON.parse(JSON.stringify(x));
function ortam({ oturumsuz = false } = {}) {
  const istek = [], durum = {
    parti: [{ id: 'b-1', name: 'Tek e-posta · yalnız onay ekranı · 2026-10-19T10:00:00Z', created_at: '2026-10-19T10:00:00Z', channels: { type: 'email', identifier: 'gmail' } },
            { id: 'b-bos', name: 'Reply x', created_at: '2026-10-19T09:00:00Z', channels: { type: 'whatsapp' } }],
    mesaj: [{ id: 'm-1', batch_id: 'b-1', content: 'Subject: Tanışma\n\nMerhaba, kısa bir önerimiz var.', status: 'drafted', leads: { business_name: 'Örnek Kurum', segment: 'diş', district: 'Kadıköy', score_reasoning: 'yorumlarda randevu derdi' } }],
    onay: { batches: [{ batch_id: 'b-1', sent_count: 1 }] },
  };
  const ls = new Map(oturumsuz ? [] : [['sb-ksbxeauuxzcwsccfjgpc-auth-token', JSON.stringify({ access_token: 'sahte-jeton', expires_at: 4102444800, user: { id: 'u-0', email: '', user_metadata: {} } })]]);
  const depo = (m) => ({ getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) });
  const cevap = (govde, status = 200) => ({ ok: status < 400, status, headers: { get: () => null }, text: () => Promise.resolve(govde == null ? '' : JSON.stringify(govde)) });
  const fetch = (url, o = {}) => {
    istek.push({ url, yontem: o.method || 'GET', govde: o.body ? JSON.parse(o.body) : null, baslik: o.headers || {} });
    const u = new URL(url), yol = u.pathname;
    if (yol.endsWith('/claude-proxy/approve-batch')) return Promise.resolve(cevap(durum.onay));
    if (yol.endsWith('/rest/v1/owners')) return Promise.resolve(cevap([{ id: 'own-1', business_name: 'Örnek İşletme' }]));
    if (yol.endsWith('/rest/v1/batches')) return Promise.resolve(cevap((o.method || 'GET') === 'GET' ? durum.parti : null, (o.method || 'GET') === 'GET' ? 200 : 204));
    if (yol.endsWith('/rest/v1/messages')) {
      if ((o.method || 'GET') !== 'GET') return Promise.resolve(cevap(null, 204));
      return Promise.resolve(cevap(u.search.includes('direction=eq.out') ? durum.mesaj : []));
    }
    return Promise.resolve(cevap([]));
  };
  const window = {};
  const ctx = vm.createContext({ window, localStorage: depo(ls), sessionStorage: depo(new Map()), console: { warn() {}, log() {} }, Date,
    document: { documentElement: { setAttribute() {} } }, location: { pathname: '/app', search: '', hash: '', replace() {}, assign() {} },
    TextDecoder, AbortController, setTimeout, Promise, JSON, URL, Math, fetch });
  vm.runInContext(oku(OTURUM), ctx); vm.runInContext(oku(VERI), ctx);
  return { R: window.RC_KABUK, istek, durum };
}
const onayIstegi = (l) => l.filter((x) => /\/claude-proxy\/approve-batch$/.test(x.url));

test('EH2 yeşil (sahte sunucu): partiler okunur (boş parti gizli, tek e-posta dahil); dokunuş → tek /approve-batch {batch_id}, sahibin jetonuyla', async () => {
  const { R, istek } = ortam();
  const k = await R.yukle();
  assert.equal(k.parti.length, 1, 'giden iletisi olmayan parti gösterilmez');
  const p = k.parti[0];
  assert.deepEqual(J({ kanal: p.kanal, tek: p.tek, kime: p.mesajlar[0].kime, konu: p.mesajlar[0].konu, metin: p.mesajlar[0].metin, neden: p.mesajlar[0].neden, tur: p.mesajlar[0].tur }),
    { kanal: 'posta', tek: true, kime: 'Örnek Kurum', konu: 'Tanışma', metin: 'Merhaba, kısa bir önerimiz var.', neden: 'yorumlarda randevu derdi', tur: 'diş' });
  assert.ok(istek.some((x) => /batches\?.*status=eq\.awaiting_approval/.test(x.url) && /owner_id=eq\.own-1/.test(x.url)), 'yalnız sahibin onay bekleyen partileri');
  assert.equal(onayIstegi(istek).length, 0, 'okuma sırasında gönderim 0');
  const s = await R.partiOnayla(p.id, p.parmak);
  assert.deepEqual(J(s), { durum: 'gonderildi', sayi: 1, test: false });
  const o = onayIstegi(istek);
  assert.equal(o.length, 1);
  assert.equal(o[0].yontem, 'POST');
  assert.deepEqual(J(o[0].govde), { batch_id: 'b-1' });
  assert.equal(o[0].baslik.Authorization, 'Bearer sahte-jeton');
});

test('EF5 kırmızı (sahte sunucu): dokunuşsuz → 0 · metin onaydan önce değişti → 0 · oturumsuz → 0; düzenle yeni metni yazar, reddet partiyi iptal eder (silme yok)', async () => {
  const a = ortam(); const k = await a.R.yukle(); const p = k.parti[0];
  assert.equal(J(await a.R.partiOnayla(p.id)).durum, 'dokunus_yok');
  assert.equal(J(await a.R.partiOnayla(null, p.parmak)).durum, 'dokunus_yok');
  a.durum.mesaj[0].content = 'Subject: Tanışma\n\nMerhaba, BAŞKA metin.';
  assert.equal(J(await a.R.partiOnayla(p.id, p.parmak)).durum, 'muhur_uyusmuyor', 'görülen metin değişti');
  assert.equal(onayIstegi(a.istek).length, 0, 'değişen metinle gönderim isteği 0');
  const yeni = (await a.R.partiOku())[0];
  assert.notEqual(yeni.parmak, p.parmak);
  assert.equal(J(await a.R.partiOnayla(yeni.id, yeni.parmak)).durum, 'gonderildi', 'yeni metin görülüp yeniden dokununca gider');
  assert.equal(onayIstegi(a.istek).length, 1);
  const b = ortam(); await b.R.yukle();
  await b.R.mesajDuzenle('m-1', 'Tanışma', 'Yeni gövde');
  await b.R.partiReddet('b-1');
  const yaz = b.istek.filter((x) => x.yontem !== 'GET');
  assert.deepEqual(J(yaz.map((x) => [x.yontem, new URL(x.url).pathname.split('/').pop(), x.govde])),
    [['PATCH', 'messages', { content: 'Subject: Tanışma\n\nYeni gövde' }], ['PATCH', 'batches', { status: 'cancelled' }]]);
  assert.ok(yaz.every((x) => /owner_id=eq\.own-1/.test(x.url)), 'yalnız sahibin kaydı');
  assert.equal(onayIstegi(b.istek).length, 0, 'düzenle/reddet gönderim isteği yapmaz');
  const c = ortam(); c.durum.onay = { batches: [], note: 'Onay kaydı yazılamadı — gönderim 0.' }; const kc = await c.R.yukle();
  assert.deepEqual(J(await c.R.partiOnayla(kc.parti[0].id, kc.parti[0].parmak)), { durum: 'gonderilmedi', mesaj: 'Onay kaydı yazılamadı — gönderim 0.' });
  const d = ortam({ oturumsuz: true });
  assert.equal(J(await d.R.partiOnayla('b-1', 'x')).durum, 'giris_yok');
  assert.equal(d.istek.length, 0);
});
