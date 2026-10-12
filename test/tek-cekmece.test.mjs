// Tek /app çekmecesi (6 Eki 2026 · fiş 20261006-1430). Kullanıcı 14:2x: "evrende sadece tek bir recla.app/app side navigatörü olmalı"
// · "kopyasını değil direkt aynınsını" · "recla.app deyken sol üstte money in" · "recla.app menüsünü sağ tarafa koyacaksın".
// Çekmece işaretlemesi yayımlanan dosyalarda TEK yerde (app/index.html Cekmece); site ve /app alt sayfaları onu assets/app-cekmece.js ile
// çerçevede açar. Kırmızı örnekler: taban 24b6db21 (alt sayfalarda basılı kopya) ve bellekte eklenen ikinci kopya düşer.
// Tarayıcı ölçümü: Bilinc/orkestra/plan-anlik/20261006-TEK-NAVIGATOR/olc.mjs (7 genişlik × açık/koyu).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { execSync, spawnSync } from 'node:child_process';
import { k22Eski, k22Yeni } from './_ka22.mjs';

const K = new URL('..', import.meta.url).pathname;
const oku = (f) => readFileSync(K + f, 'utf8');
const TABAN = '24b6db21';
const tabandan = (f) => { try { return execSync(`git show ${TABAN}:${f}`, { cwd: K, maxBuffer: 1 << 26, stdio: ['ignore', 'pipe', 'ignore'] }).toString(); } catch { return null; } };
const ALT = ['app/mentor/index.html', 'app/runkeyboard/index.html', 'app/moduller/index.html', 'app/hesaplar/index.html', 'app/ekip/index.html'];
const HEDEF = ['#a-robotlar', '#a-isler', '#a-onay', '#a-aktifisler', '#a-sohbetler', '#a-sistemler'];

// çekmece işaretlemesinin üç imzası (ölçüm betiği tek_kaynak.mjs ile aynı)
function imza(s) {
  const o = [];
  if (/function Cekmece\(/.test(s)) o.push('İ1');
  if (/<aside[^>]*class="(?:ak-cek|cekmece)\b/.test(s) || /className=\$?\{?"cekmece\b/.test(s)) o.push('İ2');
  for (let i = 0; i < s.length; i += 500) { const p = s.slice(i, i + 1500); if (HEDEF.filter((h) => p.includes('/app' + h)).length >= 3) { o.push('İ3'); break; } }
  { const i = s.indexOf('<aside'); for (let j = i; j >= 0; j = s.indexOf('<aside', j + 6)) { const p = s.slice(j, j + 2500); if (['Sistemler', 'Onay', 'Aktif İşler', 'Yeni iş'].every((k) => p.includes(k))) { o.push('İ4'); break; } } }
  return o;
}
function yayin() {
  const sh = (c) => execSync(c, { cwd: K, maxBuffer: 1 << 28 }).toString().split('\n').filter(Boolean);
  const disari = new Set(sh('git ls-files -coi --exclude-from=.vercelignore'));
  return sh('git ls-files -co --exclude-standard').filter((f) => !disari.has(f) && /\.(html|js|mjs|json|txt|xml|css)$/.test(f));
}

test('çekmece işaretlemesi yayımlanan kümede tek yerde: app/index.html', () => {
  const bulunan = [];
  for (const f of yayin()) { let s; try { s = oku(f); } catch { continue; } if (imza(s).length) bulunan.push(f); }
  assert.deepEqual(bulunan, ['app/index.html']);
});

test('kırmızı: ikinci kopya (bellekte) ve taban alt sayfaları imzaya düşer', (t) => {
  const cek = oku('app/index.html'); const i = cek.indexOf('function Cekmece('); const parca = cek.slice(i, cek.indexOf('function IslerSayfa', i));
  assert.ok(parca.length > 1000, 'Cekmece gövdesi okunamadı');
  assert.ok(imza(oku('app/moduller/index.html') + parca).length > 0, 'eklenen kopya yakalanmadı');
  const eski = ALT.slice(0, 4).map(tabandan);
  if (eski.some((x) => x == null)) { t.skip(`taban ${TABAN} bu kopyada yok`); return; }
  for (const [j, s] of eski.entries()) assert.ok(imza(s).includes('İ2'), ALT[j] + ' tabanda kopya taşıyordu');
});

test('/app alt sayfaları: ≡ /app çekmecesini açar (yükleyici), basılı kopya 0', () => {
  for (const f of ALT) {
    const s = oku(f);
    assert.equal((s.match(/<header class="ak-ust"/g) || []).length, 1, f + ' tek çubuk');
    assert.match(s, /<button type="button" class="ak-yuv" id="ak-menu" data-app-cekmece aria-label="Menüyü aç" aria-controls="app-cek"/, f + ' ≡');
    assert.match(s, /<script id="app-cek-js" src="\/assets\/app-cekmece\.js" defer><\/script>/, f + ' yükleyici');
    assert.doesNotMatch(s, /class="ak-cek"/, f + ' basılı kopya');
  }
});

test('yükleyici çekmece çizmez: iki çerçeve (/app?cekmece=1 soldan · site menüsü ?menu=1 sağdan) · site menüsü açılışı · Esc · kart · aynı sayfa bağı kapatır', () => {
  const s = oku('assets/app-cekmece.js');
  assert.ok(s.includes("src: '/app?cekmece=1'") && s.includes("src: '/iletisim?menu=1'"), 'iki çerçeve');
  assert.deepEqual(imza(s), []);
  // TUR 5 (şef 6 Eki · referans CANLI recla.app menüsü): tek kart · başlığın 10 px altı · sütun genişliği · köşe 22 · animasyon/perde/itme 0 · içerik hazır olmadan gösterilmez
  for (const k of ["e.key === 'Escape'", "addEventListener('hashchange'", 'e.origin !== location.origin', 'border-radius:0 22px 22px 0', 'border-radius:22px 0 0 22px', 'min(380px,calc(100vw - 56px))', 'height:calc(100dvh - var(--cek-ust,72px) - 10px)', "appCekmece === 'hazir'", 'background:#FCFBF8']) assert.ok(s.includes(k), k);
  // TUR 6 (şef 7 Eki · kullanıcı "side navigator solda" · "menüsünü sağ tarafa"): kenara yaslı yan panel, 0,26 sn aynı eğriyle kayar; iç içe çerçeve 0
  for (const k of ['.26s cubic-bezier(.32,.72,.33,1)', '#app-cek{left:0;', 'transform:translateX(-100%)', '#site-cek{right:0;', 'transform:translateX(100%)', 'window.top !== window.self', "appCekmece: 'odak'"]) assert.ok(s.includes(k), k);
  for (const k of ['cek-it', '#cek-kart']) assert.ok(!s.includes(k), 'itme/kart-perde yok: ' + k);
});

// DUR-DÜZELT (kullanıcı 6 Eki "soldakinde logomuz ve menu tusu … sagdakinde sadece menu tusu … her zaman her yerde ayni" · "logoyla beraber Recla
// yazacak zaten" · "altinda da kucuk MONEY IN engine"): solda logo + Recla + MONEY IN engine (→ /) + ≡ (/app çekmecesi) · sağda yalnız ≡
test('site çubuğu: solda logo + Recla + MONEY IN engine + ≡ (/app çekmecesi) · sağda yalnız ≡ · "money in" yazısı 0 · çağrı ve giriş çubukta 0 · menü canlı kartı', () => {
  const s = oku('index.html');
  const js = s.match(/<script id="pb2-site-js">([\s\S]*?)<\/script>/)[1];
  assert.ok(js.includes('<span><b>Recla</b><small>MONEY IN engine</small></span>') && js.includes('recla-logo-ana'), 'sol birim');
  assert.ok(/data-app-cekmece/.test(js) && /\/assets\/app-cekmece\.js/.test(js), 'sol ≡ yükleyici');
  assert.ok(!js.includes('"money in"'), '"money in" yazısı 0');
  assert.ok(js.includes('var SAG_YALNIZ_MENU = true;'), 'sağda yalnız ≡');
  const css = s.match(/<style id="pb2-site">([\s\S]*?)<\/style>/)[1];
  assert.ok(css.includes('header.pb2-mi > :is(.marka-bag,.rc-legal__brand,.pb2-sag,.pb2-cagri){display:none!important}'), 'çift Recla 0 · çağrı/giriş çubukta 0');
  assert.ok(css.includes('.pb2-mi .menu-panel:is(.acik,.kapaniyor){position:fixed!important;z-index:1001;top:var(--pb2-kart-ust,82px)!important;bottom:10px!important;left:auto!important;right:0!important') && css.includes('border-radius:22px 0 0 22px!important') && css.includes('@keyframes pb2-kart-cik'), 'site menüsü kartı · kayarak giriş/çıkış');
  assert.ok(js.includes('if (p.classList.contains("kapaniyor")) p.classList.remove("kapaniyor")'), 'sınıf yalnız değişince yazılır (gözlemci döngüsü 0)');
  assert.ok(js.includes('var CANLI_KART = true;'), 'itme 0 (gövdeye taşıma ve kart yok)');
  assert.ok(js.includes('get("menu") === "1"') && css.includes('html.pb2-menu-gomulu'), 'çerçeve kipi (/app ailesinin sağ ≡)');
});

test('katman üreticilerin içinde: kur_tek_cekmece · kur_app_kabuk · kur_pb_v2_site bayt eşit', () => {
  for (const a of [['tools/kur/kur_tek_cekmece.py', '--sina'], ['tools/kur/kur_app_kabuk.py', '--sina'], ['tools/kur/runkeyboard/kur_rk_menu.py', '--denetle']]) {
    const r = spawnSync('python3', a, { cwd: K, encoding: 'utf8' });
    assert.equal(r.status, 0, a.join(' ') + '\n' + r.stdout + r.stderr);
  }
});

// Şef kararı 6 Eki (kullanıcı "bana solda en üstte Recla yazıyorsun, o Recla ya basınca recla.app e gidiyor"): /app çubuklarının sol üstü
// "Recla" → / ; ≡ sağ uçta. Kırmızı: 27e00d55'te sol üst ≡ idi (tarayıcı ölçeri olc.mjs YALNIZ=app → 0/12).
test('/app çubukları: solda logo + Recla + MONEY IN engine + ≡ · sağda yalnız ≡ (site menüsü) · çift Recla 0 (telefon · geniş · alt sayfa)', () => {
  const a = oku('app/index.html');
  assert.equal((a.match(/sol=\$\{h`<\$\{ReclaBag\}\/>`\} menu=\$\{true\}/g) || []).length, 5, 'beş kök ekranda sol birim');
  assert.ok(a.includes('const ReclaBag = () => h`<span className="sol-grup"><a className="recla-bag" href="/"') && a.includes('<b>Recla</b><small>MONEY IN engine</small></span></a><${MenuDugme}/></span>'), 'telefon sol birim');
  assert.ok(a.includes('<div className="nav-sag">${menu ? h`<${SiteMenuDugme}/>` : sag}</div>') && a.includes('data-site-menu aria-controls="site-cek" aria-expanded="false" aria-label="Menü"'), 'telefon sağda yalnız ≡');
  assert.ok(a.includes('baslik=${null} sinif="ana-ekran"'), 'ana ekranda ortadaki Recla yok (çift 0)');
  assert.match(a, /<header class="app-ust"><span class="app-ust-sol"><a class="app-ust-recla" href="\/"[^]*?<b>Recla<\/b><small>MONEY IN engine<\/small>[^]*?data-app-ust="menu"/, 'geniş ekran sol birim + ≡');
  assert.match(a, /<span class="app-ust-sag"><button type="button" class="yuv" data-site-menu aria-controls="site-cek" aria-expanded="false" aria-label="Menü">/, 'geniş ekran sağda yalnız ≡');
  for (const f of ALT) assert.match(oku(f), /<div class="ak-sol"><a class="ak-recla" href="\/"[^]*?<b>Recla<\/b><small>MONEY IN engine<\/small>[^]*?id="ak-menu" data-app-cekmece[^]*?<div class="ak-sag-grup"><div class="ak-sag" id="ak-sag"><\/div><button type="button" class="ak-yuv" data-site-menu aria-controls="site-cek" aria-expanded="false" aria-label="Menü">/, f);
  assert.ok(oku('app/uygulama/index.html').includes('<a class="v2-ust__marka" href="/"'), 'uygulama marka / bağı');
  const eski = tabandan('app/index.html');
  if (eski) assert.ok(!eski.includes('SiteMenuDugme'), 'kırmızı: tabanda yoktu');
});

// TUR 3 (6 Eki, kullanıcı "minik robotlar … onun varligini yok et … arka planda onu algilayan ya da olçen şeyler de … komple yok et"):
// kaydırmaya bağlı minik robot katmanının hiçbir izi yayımlanan dosyalarda ve üreticide kalmaz. Kırmızı: taban 24b6db21 katmanı taşıyordu.
const MINIK = ['rc-arka', '__rcArka', 'arkaKur', 'arkaCiz', 'arkaDinle', 'arkaYerlestir', 'arkaYol', 'kareDongu', 'yerlestirUc', 'robotCanli', 'doluluk('];
test('minik robotlar yok: katman, dinleyiciler, döngü ve ölçüm kancaları 0 (yayın + üretici)', () => {
  const bul = [];
  for (const f of [...yayin(), 'tools/kur/beyin_katman.src.js']) { let s; try { s = oku(f); } catch { continue; } for (const k of MINIK) if (s.includes(k) && !/^robots(\.html|\/)/.test(f)) bul.push(f + ' ' + k); }
  assert.deepEqual(bul, []);
  const eski = tabandan('prototip/beyin-katman.js');
  if (eski) assert.ok(MINIK.filter((k) => eski.includes(k)).length >= 8, 'kırmızı: tabanda katman vardı');
});

// TUR 3 ek (şef 6 Eki · denetçi 20261006-DENETCI-TEK-NAV-SONUC.md): D1 /developers tek dosya · D2 mentor gizli yan menü 0 · D3 /unsubscribe çağrı ve
// Recla Beyni kutusu 0 · D4 girişli uygulama telefonda yalnız sıra (CSS order). Kırmızılar: taban 24b6db21.
test('D1–D4: developers.html katmanlı (gölge 0) · mentor yan menü 0 · unsubscribe çağrısız · uygulama sırası', () => {
  assert.throws(() => oku('developers/index.html'), 'gölge sayfa kalkmalı');
  const dv = oku('developers.html');
  assert.ok(dv.includes('<!--/rc-proto-->') && dv.includes('id="pb2-site-js"'), 'developers.html ortak katman');
  assert.ok(!/"source": "\/developers"/.test(oku('vercel.json')), 'ölü /developers yönlendirmesi 0');
  const m = oku('app/mentor/index.html');
  assert.ok(!m.includes('aria-label="Uygulama menüsü"') && !m.includes('id="yan"'), 'mentor gizli yan menü 0');
  const mt = tabandan('app/mentor/index.html'); if (mt) assert.ok(mt.includes('aria-label="Uygulama menüsü"'), 'kırmızı: tabanda vardı');
  const u = oku('unsubscribe.html');
  assert.ok(u.includes('y === "/unsubscribe" ||') && /y==="\/unsubscribe"(\|\|y==="\/developers")?\)t=null/.test(u), 'unsubscribe: çağrı ve Recla Beyni kutusu kapalı');
  // TUR 4 (şef 6 Eki): /developers da D3 ilkesiyle — çağrı 0, Recla Beyni kutusu 0, sayfanın kendi bağ satırı (Hakkımızda dahil) korunur
  assert.ok(dv.includes('y === "/unsubscribe" || y === "/developers" ||') && dv.includes('y==="/developers")t=null'), 'developers: çağrı ve kutu kapalı');
  assert.ok(dv.includes('(y === "/developers" || y === "/unsubscribe") ? h.querySelector("nav.rc-legal__nav")') && dv.includes('<a href="/hakkimizda">Hakkımızda</a>'), 'developers: bağ satırı korunur');
  assert.ok(oku('app/uygulama/index.html').includes('@media (max-width:1023px){.rc-home__top>a.v2-ust__marka{order:-1}.rc-home__top>#goCatalog{order:9}}'), 'uygulama telefonda sıra');
});

// kullanıcı 6 Eki: "sistemler yazisinin altinda salak salak balonlar var onlara gerek yok" → çekmecede modül çipleri 0 (Sistemler sayfasında duruyor)
test('çekmecede Sistemler altında modül çipi yok · kırmızı: taban', () => {
  assert.ok(!oku('app/index.html').includes('className="e-cm-alt"'));
  const t = tabandan('app/index.html'); if (t) assert.ok(t.includes('className="e-cm-alt"'), 'kırmızı: tabanda vardı');
});

// TUR 5: Kaynak İzi işareti canlıdaki gibi satır içi + nowrap ve önceki boşluk bölünmez → satıra tek düşmez (12 sayfa: 117 → 1; canlı 74)
test('Kaynak İzi işareti satır içi + nowrap · önceki boşluk bölünmez · çağrı 16 px dengeli', () => {
  const s = oku('index.html');
  const css = s.match(/<style id="pb2-site">([\s\S]*?)<\/style>/)[1], js = s.match(/<script id="pb2-site-js">([\s\S]*?)<\/script>/)[1];
  assert.ok(css.includes('code.k[role=button]{position:relative;isolation:isolate;display:inline;white-space:nowrap;'), 'çip satır içi');
  assert.ok(js.includes('function kaynakBagla()') && js.includes('\\u00a0'), 'bölünmez boşluk');
  assert.ok(css.includes('.pill.vurgu > span:first-child{font-size:16px!important;text-wrap:balance}'), 'çağrı 16 px dengeli');
});

// TUR 6 · şef 7 Eki: iki aşamalı giriş (TOTP) kurma ekranı · YALNIZ ÖRNEK (ağ 0, kayıt 0) · yalnız PCS yönetici görür
test('MFA örnek ekranı: Ayarlar satırı rol kapılı · #a-mfa · ağ çağrısı 0 · 6 rakam kapısı', () => {
  const s = readFileSync(K + 'app/index.html', 'utf8');
  const bas = s.indexOf('function MfaSayfa()'), son = s.indexOf('const SSS = [[', bas);
  assert.ok(bas > 0 && son > bas, 'MfaSayfa bileşeni');
  const m = s.slice(bas, son);
  for (const yok of ['fetch(', 'supabase', '.mfa.', 'localStorage', 'XMLHttpRequest']) assert.ok(!m.includes(yok), 'örnek ekranda ' + yok + ' yok');
  assert.ok(m.includes('/^\\d{6}$/.test(kod)') && m.includes('disabled=${!tam}'), '6 rakam olmadan düğme kapalı');
  assert.ok(s.includes('${PCS_YONETICI && h`<button className="satir" onClick=${() => ui.acSayfa({tur: "mfa"'), 'Ayarlar satırı yalnız PCS yönetici');
  assert.ok(s.includes('mfa: {sk: "daha", v: {tur: "mfa"}}') && s.includes('if (v.tur === "mfa") return h`<${MfaSayfa}/>`;'), '#a-mfa derin bağı ve görünüm');
});
