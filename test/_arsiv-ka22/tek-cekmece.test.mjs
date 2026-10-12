// KA22 · DKS §AD arşivi (12 Eki 2026): eski düzeni/bayt eşitliğini sınayan alt testler. Varsayılan koşu taramaz.
// Elle: node --test test/_arsiv-ka22/tek-cekmece.test.mjs · eşleme: test/_arsiv-ka22/ESLEME.md · kaynak: test/tek-cekmece.test.mjs
// Tek /app çekmecesi (6 Eki 2026 · fiş 20261006-1430). Kullanıcı 14:2x: "evrende sadece tek bir recla.app/app side navigatörü olmalı"
// · "kopyasını değil direkt aynınsını" · "recla.app deyken sol üstte money in" · "recla.app menüsünü sağ tarafa koyacaksın".
// Çekmece işaretlemesi yayımlanan dosyalarda TEK yerde (app/index.html Cekmece); site ve /app alt sayfaları onu assets/app-cekmece.js ile
// çerçevede açar. Kırmızı örnekler: taban 24b6db21 (alt sayfalarda basılı kopya) ve bellekte eklenen ikinci kopya düşer.
// Tarayıcı ölçümü: Bilinc/orkestra/plan-anlik/20261006-TEK-NAVIGATOR/olc.mjs (7 genişlik × açık/koyu).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { execSync, spawnSync } from 'node:child_process';
import { k22Eski, k22Yeni } from '../_ka22.mjs';

const K = new URL('../..', import.meta.url).pathname;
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

test('Kaynak İzi işareti satır içi + nowrap · önceki boşluk bölünmez · çağrı 16 px dengeli', () => {
  const s = oku('index.html');
  const css = s.match(/<style id="pb2-site">([\s\S]*?)<\/style>/)[1], js = s.match(/<script id="pb2-site-js">([\s\S]*?)<\/script>/)[1];
  assert.ok(css.includes('code.k[role=button]{position:relative;isolation:isolate;display:inline;white-space:nowrap;'), 'çip satır içi');
  assert.ok(js.includes('function kaynakBagla()') && js.includes('\\u00a0'), 'bölünmez boşluk');
  assert.ok(css.includes('.pill.vurgu > span:first-child{font-size:16px!important;text-wrap:balance}'), 'çağrı 16 px dengeli');
});

test('minik robotlar yok: katman, dinleyiciler, döngü ve ölçüm kancaları 0 (yayın + üretici)', () => {
  const bul = [];
  for (const f of [...yayin(), 'tools/kur/beyin_katman.src.js']) { let s; try { s = oku(f); } catch { continue; } for (const k of MINIK) if (s.includes(k) && !/^robots(\.html|\/)/.test(f)) bul.push(f + ' ' + k); }
  assert.deepEqual(bul, []);
  const eski = tabandan('prototip/beyin-katman.js');
  if (eski) assert.ok(MINIK.filter((k) => eski.includes(k)).length >= 8, 'kırmızı: tabanda katman vardı');
});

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
