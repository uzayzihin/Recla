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

// KA22 · DKS §AS/§AT + denetçi #162 r4 (13 Eki): /app kabuk prototipi (app/index.html) ve kardeşleri .vercelignore ile yayın dışı (kullanıcı kabuk
// kararına dek). Tek kopya kuralı aynı: depoda çekmece işaretlemesi yalnız app/index.html'de; yayımlanan kümede 0 (prototip sunulmaz).
// app/kabuk-gercek (13 Eki): kabuk girişli ve gerçek veriyle yeniden yayında → yayımlanan kümede de tek kopya: app/index.html
test('çekmece işaretlemesi depoda tek yerde (app/index.html) · yayımlanan kümede de yalnız o (kapılı kabuk)', () => {
  const bul = (liste) => liste.filter((f) => { let s; try { s = oku(f); } catch { return false; } return imza(s).length > 0; });
  const Y = yayin();
  assert.deepEqual(bul(Y), ['app/index.html']);
  const depo = execSync('git ls-files -co --exclude-standard', { cwd: K, maxBuffer: 1 << 28 }).toString().split('\n').filter((f) => /\.(html|js|mjs|json|txt|xml|css)$/.test(f) && (/^app\//.test(f) || Y.includes(f)));   // yayın ∪ §AT ile yayın dışı app/ prototipleri
  assert.deepEqual(bul(depo), ['app/index.html']);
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
// KA22 · DKS §AD: arşivde (test/_arsiv-ka22/tek-cekmece.test.mjs · ESLEME.md)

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
// KA22 · DKS §AD: arşivde (test/_arsiv-ka22/tek-cekmece.test.mjs · ESLEME.md)

// TUR 3 ek (şef 6 Eki · denetçi 20261006-DENETCI-TEK-NAV-SONUC.md): D1 /developers tek dosya · D2 mentor gizli yan menü 0 · D3 /unsubscribe çağrı ve
// Recla Beyni kutusu 0 · D4 girişli uygulama telefonda yalnız sıra (CSS order). Kırmızılar: taban 24b6db21.
// KA22 · DKS §AD: arşivde (test/_arsiv-ka22/tek-cekmece.test.mjs · ESLEME.md)

// kullanıcı 6 Eki: "sistemler yazisinin altinda salak salak balonlar var onlara gerek yok" → çekmecede modül çipleri 0 (Sistemler sayfasında duruyor)
test('çekmecede Sistemler altında modül çipi yok · kırmızı: taban', () => {
  assert.ok(!oku('app/index.html').includes('className="e-cm-alt"'));
  const t = tabandan('app/index.html'); if (t) assert.ok(t.includes('className="e-cm-alt"'), 'kırmızı: tabanda vardı');
});

// TUR 5: Kaynak İzi işareti canlıdaki gibi satır içi + nowrap ve önceki boşluk bölünmez → satıra tek düşmez (12 sayfa: 117 → 1; canlı 74)
// KA22 · DKS §AD: arşivde (test/_arsiv-ka22/tek-cekmece.test.mjs · ESLEME.md)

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
