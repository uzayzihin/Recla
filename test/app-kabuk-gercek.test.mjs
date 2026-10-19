// /app kabuğu gerçek giriş + patronun kendi verisi (app/kabuk-gercek · şef e4f37a21 fişi 12 Eki · DKS §AS §AT). Ölçülenler:
//   1 · ortak oturum katmanı (assets/app-oturum.js) gerçek uygulamanın açık arka uç değerleriyle birebir (window.CONFIG.BACKEND)
//   2 · kabukta gömülü örnek iş/kişi yok: İŞ TOHUMU yalnız "işletme yok" kalıbı; kurucu adı / işletmesi / örnek aday üreticisi 0
//   3 · ekranlar RC_KABUK'tan (owners · leads · approvals · messages · chat); onay → rpc/onay_karar (mühürlü); test kipi iddiası kapalı
//   4 · kardeş sayfalar (runkeyboard · moduller · hesaplar · mentor · ekip) ve focus ekranları aynı oturum kapısını taşır; focus'ta kimlik taklidi 0
//   5 · gerçek uygulama girişten sonra kabuğa döner (recla.kabuk_don)
//   EB · girişsiz /app nötr örnek kipte açılır (KİKS §EB): kurucu/gerçek veri 0, "örnek" işareti görünür, her eylem girişi açar, Beyin kartı basılmaz
// Uçtan uca (yerel PG + RLS, A/B/C patron, 390 px): Bilinc/orkestra/plan-anlik/20261012-APP-KABUK/uctan-uca.js · olcum.json
//   node --test test/app-kabuk-gercek.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const oku = (f) => readFileSync(path.join(KOK, f), 'utf8');
const eski = (ref, f) => { try { return execSync(`git -C "${KOK}" show ${ref}:${f}`, { maxBuffer: 1 << 26, stdio: ['ignore', 'pipe', 'ignore'] }).toString(); } catch { return null; } };
const ORNEKLI = '7b17ef55';   // #162 ucu: kabuk kurucunun örnek verisiyle, kapısız (kırmızı örnek)
const KARDES = ['runkeyboard', 'moduller', 'hesaplar', 'mentor', 'ekip'].map((d) => `app/${d}/index.html`);
const FOCUS = ['', 'bagla/', 'kopru/', 'erisim/', 'degisiklik/', 'rapor/'].map((d) => `m/app/sistem/focus/${d}index.html`);
const KAPI = '<script src="/assets/app-oturum.js"></script><script>RC_OTURUM.kapi();</script>';
const KAPI_APP = '<script src="/assets/app-oturum.js"></script><script>RC_OTURUM.kapi({ornek: true});</script>';   // yalnız /app (KİKS §EB)
const gorunur = (h) => h.replace(/<script type="application\/ld\+json"[^>]*>[\s\S]*?<\/script>/g, ' ').replace(/<!--[\s\S]*?-->|\/\*[\s\S]*?\*\//g, ' ');

export function arkaUc(oturumJs, uygulama) {
  const u = (uygulama.match(/SUPABASE_URL:\s*"([^"]+)"/) || [])[1], k = (uygulama.match(/SUPABASE_ANON_KEY:\s*"([^"]+)"/) || [])[1];
  const s = [];
  if (!u || !oturumJs.includes(`var URL_ = '${u}';`)) s.push('URL gerçek uygulamayla aynı değil');
  if (!k || !oturumJs.includes(`var ANON = '${k}';`)) s.push('anon anahtar gerçek uygulamayla aynı değil');
  return s;
}

export function kabukIz(h) {
  const s = [], g = gorunur(h);
  const tohum = (h.match(/const IS_TOHUM = \{([\s\S]*?)\n\};/) || [])[1] || '';
  const isler = [...tohum.matchAll(/^\s{2}([a-z]+): \{/gm)].map((m) => m[1]);
  if (!['bos', 'bos,ornek'].includes(isler.join())) s.push(`gömülü iş tohumu: ${isler.join(',')}`);
  for (const [ad, rx] of [['kurucu işletmesi', /CryptoHighway|Satoshi/g], ['kurucu adı', /Yusuf/g], ['örnek aday üreticisi', /ORNEK_ADAY|yolUygula\(/g], ['iç sayaç', /müfredat/gi]]) {
    const n = (g.match(rx) || []).length; if (n) s.push(`${ad} ${n}`);
  }
  if (!h.includes(KAPI_APP)) s.push('oturum kapısı yok');
  if (!/RC_KABUK\.karar\(o\.id, "approved", o\.muhur\)/.test(h)) s.push('onay rpc/onay_karar\'a gitmiyor');
  if (!/useState\(\{test: false, bildirim: true\}\)/.test(h)) s.push('test kipi varsayılan açık (gerçek gönderimi etkilemeyen iddia)');
  if (!/RC_KABUK\.yukle\(\)[\s\S]{0,400}ciz\(\)/.test(h)) s.push('çizim kayıt okunmadan başlıyor');
  if (/useState\(A\.isler\.length \? null : A\.karsilama \|\| "b"\)/.test(h)) s.push('kayıtsız girişte örnek iş kuran karşılama açılıyor');
  if (!/const bBitir = f => \{ if \(bagliDegil\("bBitir"\)\) return;/.test(h) || !/const cBitir = \(\{V, ozet\}\) => \{ if \(bagliDegil\("cBitir"\)\) return;/.test(h)) s.push('örnek iş kurucu (bBitir/cBitir) açık');
  if (!/const paraHedef = is => \{ if \(is && is\.gercek\) return null;/.test(h)) s.push('iç MONEY IN hedefi patron ekranında');
  // KİKS §EH aşama 2: «Onayla & gönder» yalnız gerçek gönderime bağlı parti ayrıntısında (PartiDetay → /approve-batch); başka her yerde iddia
  const pd = (g.match(/function PartiDetay\([\s\S]*?\n\}\n/) || [''])[0];
  const gonderim = (g.replace(pd, '').match(/test \? "Onaylandı · test modunda gitmedi" : "Mesaj gitti"|Gönderiliyor \(|Onayla & gönder|kanal üstünden gönderilsin/g) || []).length
    + Math.max(0, (pd.match(/Onayla & gönder/g) || []).length - 1); if (gonderim) s.push(`gerçekleşmemiş gönderim iddiası ${gonderim}`);
  return s;
}

// KİKS §EB: girişsiz /app örnek kipi. EB5 kırmızı örneklerinin her biri buradan RET alır.
export function ornekIz(h, js) {
  const s = [], tohum = (h.match(/\n  ornek: \{[^\n]*\}/) || [''])[0];
  if (!h.includes(KAPI_APP)) s.push('girişsiz açılış eski giriş ekranına gidiyor (örnek kip yok)');
  if (!/function kapi\(sec\)[\s\S]{0,400}sec && sec\.ornek[\s\S]{0,200}'data-oturum', 'ornek'\); return null;/.test(js)) s.push('oturum katmanında örnek kip yok');
  if (!/function girisAc\(\)[\s\S]{0,600}k\.assign\(GIRIS\)/.test(js)) s.push('girisAc gerçek girişi açmıyor');
  if (!/window\.top && window\.top !== window && window\.top\.location\.origin === location\.origin\) k = window\.top\.location;/.test(js)) s.push('girisAc çekmece çerçevesinde açılıyor (üst pencere yok)');
  if (!tohum) s.push('örnek tohumu yok');
  if (!/ad: "Örnek /.test(tohum)) s.push('örnek tohumunun adı nötr "Örnek …" değil');
  if (!/, ornek: true\}$/.test(tohum)) s.push('örnek kayıt ornek bayrağı taşımıyor');
  if (!/VERI\.bos\.gercek = true; VERI\.ornek\.gercek = true;/.test(h)) s.push('örnek kayıt patron ekranı değil (iç MONEY IN kartı/bandı açılır)');
  if (!/\$\{is\.ornek \? "örnek" : is\.gercek \? "Senin kayıtlarından"/.test(h)) s.push('örnek kayıt "Senin kayıtlarından" diye etiketleniyor');
  const senin = (gorunur(h).match(/senin kayıtlarından/gi) || []).length, ornekli = (h.match(/\$\{ORNEK \? "örnek" : "Müşteriler, taslaklar ve cevaplar senin kayıtlarından\.?"\}/g) || []).length;
  if (senin - 1 !== ornekli) s.push(`örnek kipte "senin kayıtlarından" diyen yer ${senin - 1 - ornekli}`);
  for (const [ad, rx] of [['kurucu işletmesi', /CryptoHighway|Satoshi/g], ['kurucu adı', /Yusuf/g], ['iç sayaç', /müfredat/gi], ['hata kodu', /kayıt okunamadı|\(404\)/g]]) {
    const n = (tohum.match(rx) || []).length; if (n) s.push(`örnek tohumunda ${ad} ${n}`);
  }
  if (!/\$\{ORNEK && h`<span className="[^"]*" data-ornek="">örnek<\/span>`\}/.test(h)) s.push('"örnek" işareti yok');
  if (!/function ornekGiris\(\) \{[\s\S]{0,500}RC_OTURUM\.girisAc\(\);[\s\S]{0,200}addEventListener\("click", gir, true\);/.test(h)) s.push('girişsiz eylem girişi açmıyor');
  if (!h.includes('addEventListener("keydown", e => { if (e.key !== "Tab" && e.key !== "Shift") gir(e); }, true);')) s.push('klavye eylemi girişi açmıyor');
  const den = (h.match(/const DENETIM = "([^"]*)";/) || [])[1] || '';
  const eksik = ['button', 'a', 'input', 'textarea', 'select', 'summary', 'label', '[role=button]', '[tabindex]', '[contenteditable]'].filter((x) => !den.split(',').includes(x));
  if (eksik.length) s.push(`eylem kapsamı eksik: ${eksik.join(' ')}`);
  if (!/if \(window\.RC_KABUK && !ORNEK\) RC_KABUK\.beyin\(k\); if \(ORNEK\) ornekGiris\(\);/.test(h)) s.push('örnek kipte Beyin kartı basılıyor ya da eylem kapısı kurulmuyor');
  if (!/html\[data-oturum="ornek"\] \.bb\[data-bb="app"\]\{display:none\}/.test(h)) s.push('örnek kipte Beyin kartı gizlenmiyor (§AS2)');
  return s;
}

// KİKS §ED2: "sen onaylamadan hiçbir mesaj gitmez" genel vaadi kodda garanti değil (recla_send_email onay kuyruğundan geçmiyor) →
// /app açıklamasında ve kabukta 0. Onay kuyruğuna özgü doğru cümleler ("Taslaklar Onay'da; …", "Mesaj Onay'a düşer; …") bu desene girmez.
// KARARLAR kaydı (yalnız çerçeve/karşılaştırma kipinde görünen tasarım karar listesi): ayrı fiş, şefe bildirildi
const ED2_KARAR_KAYDI = '["Sen onaylamadan hiçbir şey gitmez", "Her taslak onay kartında durur;';
export function onayVaadiIz(h) {
  const s = [];
  // biçimler: gitmez · gönderilmez · hiçbir/hiçbiri/hiçbir mesaj/hiçbir şey/hiçbir ileti (denetçi #200 B2). Kuyruğa özgü iki cümle kapsam dışı (kuyruk kodla kapılı).
  const desen = /(?<!Onay'a düşer; |Onay'da; )[Ss]en onaylamadan (?:hiçbir(?:i| mesaj| şey| ileti)? )?(?:gitmez|gönderilmez)/g;
  const g = gorunur(h).replace(ED2_KARAR_KAYDI, ' ');
  const aciklama = [...h.matchAll(/<meta name="description" content="([^"]*)"|"description": "([^"]*)"/g)].map((m) => m[1] || m[2]).join(' ');
  const a = (aciklama.match(desen) || []).length; if (a) s.push(`açıklamada onay vaadi ${a}`);
  const k = (g.replace(/<meta [^>]*>|"description": "[^"]*"/g, ' ').match(desen) || []).length; if (k) s.push(`kabukta onay vaadi ${k}`);
  return s;
}

export function hesaplarIz(h) {
  const s = [], g = gorunur(h);
  for (const [k, rx] of [['rol seçici', /olarak gir/g], ['örnek işletme/kişi', /Örnek İşletme|Örnek yönetici/g], ['örnek karar', /\(örnek, gönderim yok\)/g]]) { const n = (g.match(rx) || []).length; if (n) s.push(`hesaplar: ${k} ${n}`); }
  if (!/RC_KABUK\.karar\(o\.id,/.test(h)) s.push('hesaplar: onay gerçek RPC\'ye gitmiyor');
  return s;
}
// Kapı davranışı (denetçi #171 B1): oturum katmanını sahte tarayıcı nesneleriyle koşturur; 60 sn içinde iki girişsiz açılış.
export function kapiDavranis(js) {
  const iz = [], ls = new Map(), ss = new Map(), win = {};
  const depo = (m) => ({ getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) });
  const belge = { documentElement: { setAttribute: (k, v) => iz.push(['durum', v]) } };
  const konum = { pathname: '/app/hesaplar', search: '', replace: (u) => iz.push(['git', u]), assign: (u) => iz.push(['git', u]) };
  new Function('window', 'localStorage', 'sessionStorage', 'document', 'location', 'console', js)(win, depo(ls), depo(ss), belge, konum, { warn() {} });
  const tur = () => { iz.length = 0; win.RC_OTURUM.kapi();
    return { git: iz.filter((x) => x[0] === 'git').map((x) => x[1]), durum: iz.filter((x) => x[0] === 'durum').map((x) => x[1]), don: ls.has('recla.kabuk_don') ? ls.get('recla.kabuk_don') : null }; };
  return [tur(), tur()];
}

export function kapiIz(h, ad) { return h.includes(KAPI) ? [] : [`${ad}: oturum kapısı yok`]; }
export function focusIz(h, ad) {
  const s = kapiIz(h, ad);
  for (const [k, rx] of [['kimlik taklidi', /\?oturum=|'yerel:'|"yerel:"/g], ['başka işletme', /Supervise|CryptoHighway|Yusuf/g]]) { const n = (gorunur(h).match(rx) || []).length; if (n) s.push(`${ad}: ${k} ${n}`); }
  return s;
}

test('1 · oturum katmanı gerçek uygulamanın arka ucuyla aynı (oturum paylaşılır)', () => {
  assert.deepEqual(arkaUc(oku('assets/app-oturum.js'), oku('app/uygulama/index.html')), []);
  assert.match(oku('assets/app-oturum.js'), /sb-ksbxeauuxzcwsccfjgpc-auth-token/);
});

test('2-3 · kabukta örnek veri yok; kapı, gerçek onay, kayıt önce', () => {
  assert.deepEqual(kabukIz(oku('app/index.html')), []);
  const v = oku('assets/app-kabuk-veri.js');
  for (const t of ['owners?', 'leads?', 'approvals?', 'messages?', 'chat_sessions?', 'chat_messages?', 'daily_counters?', 'rpc/onay_karar']) assert.ok(v.includes(t), t);
});

test('4 · kardeş sayfalar ve focus ekranları aynı kapıda; focus\'ta kimlik taklidi ve başka işletme verisi 0', () => {
  assert.deepEqual(KARDES.flatMap((f) => kapiIz(oku(f), f)), []);
  assert.deepEqual(FOCUS.flatMap((f) => focusIz(oku(f), f)), []);
  assert.deepEqual(hesaplarIz(oku('app/hesaplar/index.html')), []);
});

test('6 · girişsiz her durumda giriş ekranı: 60 sn içinde ikinci açılışta da yönlenir, kabuğa dönüş işareti kalkar (döngü yok)', () => {
  const [bir, iki] = kapiDavranis(oku('assets/app-oturum.js'));
  assert.deepEqual(bir, { git: ['/app/uygulama#/connect'], durum: ['yok'], don: '/app/hesaplar' });
  assert.deepEqual(iki, { git: ['/app/uygulama#/connect'], durum: ['yok'], don: null });
});

test('EB · girişsiz /app nötr örnek kipte açılır: kurucu verisi 0, "örnek" işareti, her eylem girişi açar, Beyin kartı yok (KİKS §EB)', () => {
  const h = oku('app/index.html'), js = oku('assets/app-oturum.js');
  assert.deepEqual(ornekIz(h, js), []);
  // davranış: /app oturumsuz → yönlenme 0, sayfa örnek kipte; kardeş sayfa (kapi()) hâlâ giriş ekranına; girisAc dönüş işaretiyle girişe
  const ls = new Map(), ss = new Map(), iz = [], win = {};
  const depo = (m) => ({ getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) });
  const konum = { origin: 'https://recla.app', pathname: '/app', search: '', replace: (u) => iz.push(['git', u]), assign: (u) => iz.push(['git', u]) };
  new Function('window', 'localStorage', 'sessionStorage', 'document', 'location', 'console', js)(win, depo(ls), depo(ss), { documentElement: { setAttribute: (k, v) => iz.push(['durum', v]) } }, konum, { warn() {} });
  assert.equal(win.RC_OTURUM.kapi({ ornek: true }), null);
  assert.deepEqual(iz, [['durum', 'ornek']]);
  iz.length = 0; win.RC_OTURUM.girisAc();
  assert.deepEqual(iz, [['git', '/app/uygulama#/connect']]); assert.equal(ls.get('recla.kabuk_don'), '/app');
  iz.length = 0; ss.clear(); win.RC_OTURUM.kapi();
  assert.deepEqual(iz.filter((x) => x[0] === 'git'), [['git', '/app/uygulama#/connect']]);
  // masaüstü çekmecesi: girisAc çerçevenin (/app?cekmece=1) içinden çağrılınca ÜST pencere girişe gider, dönüş adresi üst sayfa (denetçi #198 ✗1)
  const ust = [];
  win.top = { location: { origin: 'https://recla.app', pathname: '/app', search: '', assign: (u) => ust.push(u) } };
  konum.search = '?cekmece=1'; iz.length = 0; ls.clear(); win.RC_OTURUM.girisAc();
  assert.deepEqual(ust, ['/app/uygulama#/connect']); assert.deepEqual(iz, []); assert.equal(ls.get('recla.kabuk_don'), '/app');
  win.top.location.origin = 'https://kotu.example'; ust.length = 0; win.RC_OTURUM.girisAc();   // başka kökenli üst pencereye dokunulmaz
  assert.deepEqual(ust, []); assert.deepEqual(iz, [['git', '/app/uygulama#/connect']]);
});

test('EB kırmızı: kurucu adı / CryptoHighway / müfredat / 404 · eski giriş ekranı · "örnek" işareti yok · eylem girişi açmıyor → her biri RET', () => {
  const h = oku('app/index.html'), js = oku('assets/app-oturum.js');
  const tohumu = (x) => h.replace(/(\n  ornek: \{ad: ")Örnek İşletme(")/, `$1${x}$2`);
  assert.deepEqual(ornekIz(tohumu('Yusuf, CryptoHighway · müfredat 191 · kayıt okunamadı (404)'), js), ['örnek tohumunun adı nötr "Örnek …" değil', 'örnek tohumunda kurucu işletmesi 1', 'örnek tohumunda kurucu adı 1', 'örnek tohumunda iç sayaç 1', 'örnek tohumunda hata kodu 2']);
  assert.ok(ornekIz(h.replace(KAPI_APP, KAPI), js).includes('girişsiz açılış eski giriş ekranına gidiyor (örnek kip yok)'));
  assert.ok(ornekIz(h, js.replace("if (sec && sec.ornek", "if (false && sec.ornek")).includes('oturum katmanında örnek kip yok'));
  assert.ok(ornekIz(h.replace(/ data-ornek="">örnek<\/span>/, '></span>'), js).includes('"örnek" işareti yok'));
  assert.ok(ornekIz(h.replace('RC_OTURUM.girisAc(); };', '};'), js).includes('girişsiz eylem girişi açmıyor'));
  assert.ok(ornekIz(h.replace('if (window.RC_KABUK && !ORNEK) RC_KABUK.beyin(k);', 'if (window.RC_KABUK) RC_KABUK.beyin(k);'), js).length >= 1);
  // denetçi #198: çerçeve içi giriş · örnek kart "Senin kayıtlarından" · yaşayan mutantlar (keydown · DENETIM · ornek bayrağı)
  assert.ok(ornekIz(h, js.replace('if (window.top && window.top !== window', 'if (false && window.top !== window')).includes('girisAc çekmece çerçevesinde açılıyor (üst pencere yok)'));
  assert.ok(ornekIz(h.replace('${is.ornek ? "örnek" : is.gercek ?', '${is.gercek ?'), js).includes('örnek kayıt "Senin kayıtlarından" diye etiketleniyor'));
  assert.ok(ornekIz(h.replace('${ORNEK ? "örnek" : "Müşteriler, taslaklar ve cevaplar senin kayıtlarından"}', 'Müşteriler, taslaklar ve cevaplar senin kayıtlarından'), js).includes('örnek kipte "senin kayıtlarından" diyen yer 1'));
  assert.ok(ornekIz(h.replace(', ornek: true}', '}'), js).includes('örnek kayıt ornek bayrağı taşımıyor'));
  assert.ok(ornekIz(h.replace('VERI.ornek.gercek = true;', 'VERI.ornek.gercek = false;'), js).includes('örnek kayıt patron ekranı değil (iç MONEY IN kartı/bandı açılır)'));
  assert.ok(ornekIz(h.replace('addEventListener("keydown", e => { if (e.key !== "Tab" && e.key !== "Shift") gir(e); }, true);', ''), js).includes('klavye eylemi girişi açmıyor'));
  assert.ok(ornekIz(h.replace('const DENETIM = "button,a,', 'const DENETIM = "button,'), js).includes('eylem kapsamı eksik: a'));
  assert.ok(ornekIz(h.replace(',[role=button],[tabindex],[contenteditable]";', '";'), js).includes('eylem kapsamı eksik: [role=button] [tabindex] [contenteditable]'));
});

test('ED2 · /app açıklamasında ve kabukta "sen onaylamadan gitmez" genel vaadi 0; kırmızı örnek eklenince RET (KİKS §ED2)', () => {
  const h = oku('app/index.html');
  assert.deepEqual(onayVaadiIz(h), []);
  assert.deepEqual(onayVaadiIz(h.replace('her birine ne yazacağını hazırlar. Gmail', 'her birine ne yazacağını hazırlar. Sen onaylamadan hiçbir mesaj gitmez. Gmail')), ['açıklamada onay vaadi 1']);
  assert.deepEqual(onayVaadiIz(h.replace('<div className="kutu-alt"><${KaynakIz}/></div>', '<div className="kutu-alt"><span>Sen onaylamadan gitmez</span> · <${KaynakIz}/></div>')), ['kabukta onay vaadi 1']);
  assert.ok(/Taslaklar Onay'da; sen onaylamadan hiçbiri gitmez\./.test(h), 'onay kuyruğuna özgü doğru cümle korunur');
  assert.ok(/Mesaj Onay'a düşer; sen onaylamadan gitmez\./.test(h), 'kuyruğa düşen mesaj cümlesi korunur');
  assert.ok(h.includes(ED2_KARAR_KAYDI), 'karar kaydı istisnası bayat');
  // denetçi #200 B2 mutantları: her biçim alt satıra eklenince RET
  for (const v of ['Sen onaylamadan hiçbir şey gitmez', 'Sen onaylamadan hiçbiri gitmez', 'Sen onaylamadan hiçbir ileti gönderilmez', 'sen onaylamadan gönderilmez', 'Sen onaylamadan hiçbir mesaj gitmez'])
    assert.deepEqual(onayVaadiIz(h.replace('<div className="kutu-alt"><${KaynakIz}/></div>', '<div className="kutu-alt"><span>' + v + '</span> · <${KaynakIz}/></div>')), ['kabukta onay vaadi 1'], v);
  assert.deepEqual(onayVaadiIz(h.replace('hazırlar. Gmail', 'hazırlar. Sen onaylamadan hiçbir şey gitmez. Gmail')), ['açıklamada onay vaadi 1']);
});

test('örnek sohbet yol sorusu tam sözcükle tetiklenir: "mesaj yolla" · "kapara" · "paralel" bu dala düşmez (denetçi #200)', () => {
  const h = oku('app/index.html');
  const kaynak = h.match(/const YOL_SOZ = [^\n]*\nconst yolSorusu = [^\n]*/);
  assert.ok(kaynak, 'yolSorusu yok');
  assert.match(h, /if \(YOL_BILGI\.metin && yolSorusu\(t\)\) \{/);
  const yolSorusu = new Function(kaynak[0] + '; return yolSorusu;')();
  const tr = (x) => x.toLocaleLowerCase('tr-TR');
  for (const x of ['MONEY IN yolu ne?', 'para nereden gelecek', 'yolum ne olacak', 'Paranın yolu', 'money']) assert.ok(yolSorusu(tr(x)), `tetiklenmeli: ${x}`);
  for (const x of ['mesaj yolla', 'kapara aldım', 'paralel çalış', 'yolla bakalım', 'taslağı gönder', 'en sıcak 3 müşteriye e-posta']) assert.ok(!yolSorusu(tr(x)), `tetiklenmemeli: ${x}`);
});

test('kırmızı 6: PR ucundaki (2bfe272f) kapı ikinci açılışta sayfayı açık bırakıyordu', (t) => {
  const js = eski('2bfe272f', 'assets/app-oturum.js');
  if (js == null) { t.skip('git geçmişi yok'); return; }
  const [, iki] = kapiDavranis(js);
  assert.deepEqual(iki.git, []); assert.deepEqual(iki.durum, ['okunamadi']);
});

test('5 · gerçek uygulama girişten sonra kabuğa döner (yalnız /app altı, tek sefer)', () => {
  const u = oku('app/uygulama/index.html');
  assert.match(u, /localStorage\.getItem\('recla\.kabuk_don'\)[\s\S]{0,200}removeItem\('recla\.kabuk_don'\)[\s\S]{0,200}location\.replace\(don\)/);
});

test('kırmızı: #162 ucundaki kabuk (örnekli, kapısız) ve kardeşler yakalanır', (t) => {
  const k = eski(ORNEKLI, 'app/index.html');
  if (k == null) { t.skip('git geçmişi yok'); return; }
  const iz = kabukIz(k).join(' | ');
  for (const x of ['gömülü iş tohumu', 'kurucu işletmesi', 'kurucu adı', 'örnek aday üreticisi', 'oturum kapısı yok', 'onay rpc', 'test kipi', 'karşılama açılıyor', 'bBitir/cBitir', 'gönderim iddiası', 'iç MONEY IN hedefi']) assert.ok(iz.includes(x), `${x} yakalanmadı: ${iz}`);
  assert.equal(KARDES.flatMap((f) => kapiIz(eski(ORNEKLI, f) || '', f)).length, 5);
  assert.deepEqual(arkaUc("var URL_ = 'https://x.supabase.co'; var ANON = 'y';", oku('app/uygulama/index.html')).length, 2);
  assert.equal(focusIz('<a href="?oturum=recla">Supervise</a>', 'x').length, 3);
  const h0 = eski('c121cbb0', 'app/hesaplar/index.html');   // main (PR atası): örnek rol seçici + örnek karar, gerçek RPC yok
  if (h0 != null) assert.deepEqual(hesaplarIz(h0).map((x) => x.split(':')[1].trim().split(' ')[0]), ['rol', 'örnek', 'onay']);
});
