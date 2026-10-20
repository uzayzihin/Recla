// /app v2 (28 Eyl 2026): kabuk, marka, robot hâlleri, yönlendirici.
// Her kontrol main d1dcafe'de KIRMIZI, bu dalda yeşil (kırmızı örnek: `git show d1dcafe:app/index.html`).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';

const APP = readFileSync(new URL('../app/uygulama/index.html', import.meta.url), 'utf8');
const VERCEL = JSON.parse(readFileSync(new URL('../vercel.json', import.meta.url), 'utf8'));

function blok(id) {
  const i = APP.indexOf(`<script id="${id}">`);
  assert.ok(i >= 0, `${id} yok`);
  return APP.slice(APP.indexOf('>', i) + 1, APP.indexOf('</script>', i));
}

// Küçük sahte DOM: robot modülünün yazdığı öznitelikleri toplar.
function sahteDom() {
  const robot = { dataset: {}, classList: new Set(), innerHTML: '', hasAttribute: () => false,
    addEventListener() {}, get offsetWidth() { return 1; } };
  robot.classList.add = robot.classList.add.bind(robot.classList);
  const yazi = { textContent: '' };
  const sayi = { textContent: '', hidden: true };
  const document = { querySelectorAll(sec) {
    if (sec.startsWith('[data-v2-robot-yazi]')) return [yazi];
    if (sec.startsWith('[data-v2-onay-sayi]')) return [sayi];
    if (sec.startsWith('[data-v2-robot]')) return [robot];
    return [];
  } };
  robot.classList.remove = robot.classList.delete.bind(robot.classList);
  return { document, robot, yazi, sayi };
}
function robotuYukle() {
  const d = sahteDom();
  const window = {};
  new Function('window', 'document', blok('v2-robot-js'))(window, d.document);
  return { ...d, v2: window.v2Robot };
}

test('menüde ders adları yok, dört iş var', () => {
  const side = APP.slice(APP.indexOf('<div id="rc-side"'), APP.indexOf('<div id="rc-main">'));
  for (const eski of ['Strategic-Marketing', 'AI-Automation', 'Business-Mastery', 'Onay-Komuta', 'Çıktılar', 'Projeler'])
    assert.ok(!side.includes(eski), `yan menüde "${eski}"`);
  // 0095: "Onay bekleyenler" → "Onay" (03-ANAYASA S4: "Sheduled yerine Onay")
  for (const yeni of ['Sohbet', '</svg>Onay<span', 'Gelen cevaplar', 'Müşteriler', 'Ayarlar', 'Yardım'])
    assert.ok(side.includes(yeni), `yan menüde "${yeni}" yok`);
  for (const ekran of ['dz-projects', 'dz-code', 'dz-artifacts', 'dz-dispatch', 'dz-cowork'])
    assert.ok(!APP.includes(`data-screen="${ekran}"`), `ölü ekran ${ekran}`);
  assert.ok(!APP.includes('<h2 class="ch__title">Strategic-Marketing</h2>'));
});

test('müşteriye görünen model jargonu yok', () => {
  assert.ok(!APP.includes("'<div class=\"rc-teknik__satir\">Opus 4.8"), 'girişsiz kartta model satırı');
  assert.ok(!/class="rc-model-pill"[^>]*title="[^"]*Opus/.test(APP), 'yazma kutusunda Opus başlığı');
  assert.ok(!APP.includes('batch onay bekliyor'));
  // K58 (ders-kararlari-13): model adı veriden gelmiyorsa yazılmaz
  for (const iddia of ['Opus', 'Max Effort', 'Adaptive Thinking', 'Deep Research'])
    assert.equal(APP.split(iddia).length - 1, 0, `sabit "${iddia}"`);
  // Kayıtta karşılığı olmayan sayı (MUSTERI-SAYISI-SONUC: dış müşteri 2, aktif 0)
  assert.ok(!/\b12 işletme|12 businesses|kalan 175|remaining 175/.test(APP), 'uydurma sayı');
});

test('marka: işaret yatay dik üçgen, konuşan yüz pil gözlü robot', () => {
  assert.ok(APP.includes('<polygon points="18.9,18.9 18.9,81.1 81.1,81.1"/>'), 'canlı üçgen geometrisi');
  const r = blok('v2-robot-js');
  // P13 (tek prototip onarım 2 · kullanıcı 3 Eki "nft gibi dusun Recla bir ve tek tane her zaman her yerde ayni sey"): robot JS'te yeniden
  // çizilmez, onaylı tek dosya basılır. Kırmızı örnek: dfd0a000 (svg() KPnYjr42'yi kendi çiziyordu, kafa var(--ink)).
  // LM eki 2 (şef 8ec51732, 5 Eki · kullanıcı "aynı formatın dark mode white modları vardı."): src zemine göre iki onaylı dosyadan
  //   (tools/kur/robot_mod.py: koyu zeminde ana, açıkta aynı formatın açık hâli). Kırmızı örnek: 8138ed02 (sabit tek dosya, açık zeminde kontrast 1,05).
  assert.ok(r.includes('data-rc-robot src="\' + (window.rcRobot ? rcRobot.src() : "/prototip/recla-logo-ana.svg")'), 'robot = onaylı logo dosyası, zemine göre');
  assert.ok(APP.includes('<script src="/prototip/robot-mod.js"></script>'), 'zemin seçici betiği sayfada');
  assert.ok(!r.includes('<svg class="v2r'), 'robot JS içinde yeniden çizilmez');
  const DOSYA = readFileSync(new URL('../prototip/recla-logo-ana.svg', import.meta.url), 'utf8');
  const ACIK = readFileSync(new URL('../prototip/recla-logo-ana-acik.svg', import.meta.url), 'utf8');
  const govde = (s) => s.replace(/<style>.*?<\/style>/, '');
  assert.equal(govde(ACIK), govde(DOSYA), 'açık hâl ana ile aynı geometri (yalnız stil farklı)');
  assert.ok(ACIK.includes('.kafa{fill:#1B1A17}') && ACIK.includes('.kr{fill:#34C759}'), 'açık hâl: siyah kafa, yeşil pil');
  assert.ok(DOSYA.includes('KPnYjr42'), 'ağızdaki kod');
  assert.ok(DOSYA.includes('#34C759'), 'pil göz yeşili');
  assert.ok(DOSYA.includes('<rect x="21.08" y="31.81" width="25.16" height="12.71" rx="3.68"/>'), 'pil göz geometrisi');
  const LOGO = '/Users/thereader/Documents/$/Bilinc/recla/marka/logo-ana/recla-logo-ana.svg';
  if (existsSync(LOGO)) assert.equal(DOSYA, readFileSync(LOGO, 'utf8'), 'yayındaki dosya = marka/logo-ana dosyası (bayt bayt)');
  // Tek eylem rengi değişmedi (#70)
  assert.ok(APP.includes('--vurgu-dugme:#AE1B39'));
});

test('robot hâlleri yalnız gerçek olayla değişir', () => {
  const { v2, robot, yazi } = robotuYukle();
  assert.equal(v2.hal(), 'bosta');
  const TABLO = { thinking: 'dusunuyor', search: 'ariyor', tool: 'calisiyor', error: 'hata', idle: 'bosta', uydurma: 'bosta' };
  for (const [mod, hal] of Object.entries(TABLO)) {
    v2.mod(mod);
    assert.equal(robot.dataset.hal, hal, mod);
  }
  v2.mod('error'); assert.equal(yazi.textContent, '! Hata oldu', 'hata renkle değil yazıyla');
  v2.bosta(null); v2.mod('idle'); assert.equal(yazi.textContent, 'Henüz iş vermedin', 'veri yoksa uydurmaz');
  v2.bosta(0); assert.equal(yazi.textContent, 'Son iş bugün');
  v2.bosta(4); assert.equal(yazi.textContent, 'Son iş 4 gün önce');
});

test('onay nabzı yalnız sayı ARTINCA, ilk yüklemede değil', () => {
  const { v2, robot, sayi } = robotuYukle();
  v2.onay(3, -1); assert.ok(!robot.classList.has('v2r-nabiz-at'), 'ilk yükleme nabız atmaz');
  assert.equal(sayi.textContent, '3'); assert.equal(sayi.hidden, false);
  v2.onay(2, 3); assert.ok(!robot.classList.has('v2r-nabiz-at'), 'azalınca nabız yok');
  v2.onay(4, 2); assert.ok(robot.classList.has('v2r-nabiz-at'), 'artınca tek nabız');
  v2.onay(0, 4); assert.equal(sayi.hidden, true);
});

test('olay kancaları robotu besliyor', () => {
  assert.ok(/function setReclaGlyphMode[\s\S]{0,1400}window\.v2Robot\.mod\(mode\)/.test(APP), 'setReclaGlyphMode → v2Robot.mod');
  for (const olay of ["case 'thinking_start':", "case 'tool_use_start':", "case 'tool_result':"]) {
    const i = APP.indexOf(olay); assert.ok(i > 0, olay);
    assert.ok(APP.slice(i, i + 700).includes('setReclaGlyphMode'), `${olay} hâl vermiyor`);
  }
  assert.ok(/window\._reclaLastBatchCount = curCount;\s*\n\s*try \{ window\.v2Robot && window\.v2Robot\.onay\(curCount, prevCount\)/.test(APP));
  assert.ok(blok('v2-kabuk-js').includes("rpc('son_hareket'"), 'boştaki yazı ölçülmüş son işten');
});

test('hareket: boştayken hiçbir parça oynamaz, hareket azaltma saygısı', () => {
  const css = APP.slice(APP.indexOf('<style id="v2-kabuk-css">'), APP.indexOf('</style>', APP.indexOf('<style id="v2-kabuk-css">')));
  const animasyonlu = css.split('\n').filter(l => /animation:v2r/.test(l));
  assert.ok(animasyonlu.length >= 4);
  for (const l of animasyonlu) assert.ok(/\[data-hal="(dusunuyor|ariyor|calisiyor)"\]|\.v2r-nabiz-at/.test(l), 'hâlsiz animasyon: ' + l);
  assert.ok(/@media \(prefers-reduced-motion:reduce\)\{\s*\.v2r \*,\.v2r-nabiz-at \.v2r-nabiz\{animation:none !important/.test(css));
  assert.ok(!/infinite/.test(css.replace(/\[data-hal="[a-z]+"\][^\n]*/g, '')), 'hâl dışı sonsuz animasyon');
});

test('yönlendirici /app altında: rota önekten bağımsız', () => {
  const i = APP.indexOf('const RC_TABAN'); assert.ok(i > 0);
  const kod = APP.slice(i, APP.indexOf('window.rcRota = rcRota', i));
  const dene = (yol) => new Function('location', kod + '; return [rcRota(), rcYol("/onay"), rcYol("/")];')({ pathname: yol });
  assert.deepEqual(dene('/app'), ['/', '/app/onay', '/app']);
  assert.deepEqual(dene('/app/'), ['/', '/app/onay', '/app']);
  assert.deepEqual(dene('/app/onay'), ['/onay', '/app/onay', '/app']);
  assert.deepEqual(dene('/'), ['/', '/onay', '/']);
  assert.deepEqual(dene('/onay'), ['/onay', '/onay', '/']);
  // body[data-route] artık önek olmadan yazılıyor: yazma kutusunu gizleyen kural "/app"ta tetiklenmez
  assert.ok(/const p = rcRota\(\);\s*\n\s*\/\/ body\[data-route\]/.test(APP));
  assert.ok(!/location\.pathname (===|!==) (path|'\/')/.test(APP), 'çıplak pathname karşılaştırması kaldı');
  const yeniden = VERCEL.rewrites.find(r => r.source.startsWith('/app/:yol'));
  assert.ok(yeniden && ['/app', '/app/index.html', '/app/uygulama'].includes(yeniden.destination), 'alt rota yenilemede 404 vermesin');
  assert.equal(yeniden.source, '/app/:yol', 'tek segmentli her alt rota');
});

test('girişsiz ekran: tek eylem önde, dış yazı tipi yok', () => {
  const i = APP.indexOf("'<h1 class=\"v2-giris__baslik\">");
  const j = APP.indexOf("'<ol class=\"v2-mek\"");
  const g = APP.indexOf('data-rc-bas-giris>Google ile devam et', i);
  assert.ok(i > 0 && g > i && g < j, 'Google düğmesi mekanizmadan önce');
  assert.ok(APP.includes('.rc-home:has(.rc-bas.v2-giris) #rc-comp{display:none !important}'), 'girişsizken ikinci giriş kutusu yok');
  assert.ok(!APP.includes('fonts.googleapis.com'), 'Google Fonts isteği');
  assert.ok(!/'(Fraunces|Inter)'/.test(APP), 'eski yazı tipi adı');
});

test('acil durdurma: müşteri ister, düğme kurucuda (K56)', () => {
  const i = APP.indexOf('<div id="dz-set" hidden>');
  const set = APP.slice(i, APP.indexOf('id="dz-set-cikis"', i));
  assert.ok(set.includes('Robotları durdurmayı iste'), 'istek satırı yok');
  assert.ok(/href="mailto:destek@recla\.app\?subject=[^"]+"/.test(set), 'istek yayımlı destek adresine gitmiyor');
  assert.ok(!/durdur[^<]{0,40}<\/button>/i.test(set), 'müşteri tarafında doğrudan durdurma düğmesi olmamalı');
});
