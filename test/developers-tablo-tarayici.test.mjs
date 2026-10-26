// /developers araç tablosu tarayıcı ölçümü (denetçi #216 B5 + ✗ 1280): 320 · 390 px'te tablo iç kayması 0, 1280 px'te araç adı TEK satır.
// Gerçek tarayıcı ister; yoksa atlanır (CI'da tarayıcı yok). Kalıp test/app-v2-tarayici.test.mjs (CDP, Node yerleşik WebSocket).
// Depo kökü testin içinde açılan yerel sunucudan okunur; https istekleri kesilir (dış istek 0).
// Kırmızı: (a) dar ekran kuralı @media dışına alınırsa 1280'de ad 2+ satıra düşer · (b) <wbr> + dar ekran kuralı kalkarsa 320'de tablo kayar.
// (b) neden 320: katmana taşınan bölüm artık sayfadaki ata sınıflarını taşıyor (kaymaz-genel.js sarmal), yani sayfanın kendi tablo kuralı
//   (.m-ek-hukuk .r-yazi table · küçük yazı) katmanda da geçiyor. 390'da kırmızı örnek eskiden yalnız 2 px taşıyordu (17 px yazı);
//   kendi 15 px yazısıyla 390'a sığıyor, kırmızı ısırmıyordu. 320'de aynı kırmızı örnek 69 px taşar; yeşil 320 ölçümü yukarıda aynen duruyor.
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn, execSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, statSync } from 'node:fs';
import http from 'node:http';
import { tmpdir, homedir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
function chromeBul() {
  if (process.env.CHROME && existsSync(process.env.CHROME)) return process.env.CHROME;
  try { return execSync(`find "${path.join(homedir(), 'Library/Caches/ms-playwright')}" -name chrome-headless-shell -type f 2>/dev/null | head -1`).toString().trim() || null; } catch { return null; }
}
const CHROME = process.env.CI === 'true' ? null : chromeBul();
const atla = !CHROME ? 'tarayıcı yok' : false;

// yerel sunucu: cleanUrls (/x → x.html | x/index.html); DEGIS[yol] verilirse dosya yerine o metin (kırmızı örnekler)
const DEGIS = {};
const TUR = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.json': 'application/json' };
let sunucu, PORT;
async function sunucuAc() {
  if (sunucu) return;
  sunucu = http.createServer((q, r) => {
    const u = decodeURIComponent(q.url.split('?')[0]);
    for (const f of [u, u + '.html', path.join(u, 'index.html')]) {
      const p = path.join(KOK, f);
      if (!p.startsWith(KOK) || !existsSync(p) || !statSync(p).isFile()) continue;
      r.writeHead(200, { 'content-type': TUR[path.extname(p)] || 'application/octet-stream' });
      return r.end(DEGIS[f] ?? readFileSync(p));
    }
    r.writeHead(404); r.end();
  });
  await new Promise((ok) => sunucu.listen(0, '127.0.0.1', ok));
  PORT = sunucu.address().port;
}
after(() => sunucu?.close());

async function olc(genislik) {
  await sunucuAc();
  const port = 9800 + Math.floor(Math.random() * 400);
  const p = spawn(CHROME, ['--headless', '--no-sandbox', '--disable-gpu', `--remote-debugging-port=${port}`,
    `--user-data-dir=${mkdtempSync(path.join(tmpdir(), 'devt-'))}`, 'about:blank'], { stdio: 'ignore' });
  try {
    let hedef;
    for (let i = 0; i < 40 && !hedef; i++) {
      await new Promise((r) => setTimeout(r, 250));
      try { hedef = (await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()).find((t) => t.type === 'page'); } catch {}
    }
    const ws = new WebSocket(hedef.webSocketDebuggerUrl);
    await new Promise((r) => ws.addEventListener('open', r, { once: true }));
    let n = 0; const bekleyen = new Map();
    ws.addEventListener('message', (e) => { const m = JSON.parse(e.data); if (m.id && bekleyen.has(m.id)) { bekleyen.get(m.id)(m.result); bekleyen.delete(m.id); } });
    const gonder = (method, params = {}) => new Promise((r) => { const id = ++n; bekleyen.set(id, r); ws.send(JSON.stringify({ id, method, params })); });
    await gonder('Network.enable'); await gonder('Network.setBlockedURLs', { urls: ['https://*'] });
    await gonder('Emulation.setDeviceMetricsOverride', { width: genislik, height: 900, deviceScaleFactor: 1, mobile: genislik < 768 });
    await gonder('Page.navigate', { url: `http://127.0.0.1:${PORT}/developers` });
    await new Promise((r) => setTimeout(r, 2500));
    const r = await gonder('Runtime.evaluate', { returnByValue: true, expression: `(() => {
      const t = document.querySelector('table[data-arac-tablosu]');
      // kaymaz düzen (assets/sahne/kaymaz-genel.js): tablo bölüm katmanında durur; ölçümden önce o katman açılır (kapalı katmanda ölçü 0 olur, sahte yeşil)
      if (window.kzgAc && t.closest('.kzg-depo')) for (let i = -1; i < document.querySelectorAll('.kzg-cip').length && !t.closest('.kzg-ic'); i++) window.kzgAc(i);
      if (t.closest('.kzg-depo')) return { kayma: -1, sayfa: -1, satir: [] };
      // satır = metin düğümlerinin satır kutularının farklı üst kenarları (2 px tolerans); kod öğesinin kendi kutusu sayılmaz
      const satir = [...t.querySelectorAll('tbody td:first-child code')].map((c) => {
        const ust = [];
        for (const d of c.childNodes) {
          if (d.nodeType !== 3 || !d.textContent) continue;
          const g = document.createRange(); g.selectNodeContents(d);
          for (const x of g.getClientRects()) if (x.width > 0 && !ust.some((u) => Math.abs(u - x.top) <= 2)) ust.push(x.top);
        }
        return ust.length;
      });
      return { kayma: t.scrollWidth - t.clientWidth, sayfa: document.documentElement.scrollWidth - document.documentElement.clientWidth, satir };
    })()` });
    ws.close();
    return r.result.value;
  } finally { p.kill(); }
}

for (const w of [320, 390]) {
  test(`/developers ${w}px: araç tablosu iç kayması 0 · sayfa taşması 0`, { skip: atla }, async () => {
    const o = await olc(w);
    assert.equal(o.kayma, 0, `araç tablosu ${o.kayma}px kayıyor`);
    assert.equal(o.sayfa, 0, 'sayfa yatay kayıyor');
    assert.equal(o.satir.length, 3);
  });
}
test('/developers 1280px: araç adları tek satır (dar ekran kuralı geniş ekrana sızmıyor)', { skip: atla }, async () => {
  const o = await olc(1280);
  assert.deepEqual(o.satir, [1, 1, 1]);
  assert.equal(o.kayma, 0);
});

const CSS = 'assets/m-kalip-yasal.css', SAYFA = 'developers/index.html';
test('kırmızı · dar ekran kuralı koşulsuz olursa 1280px\'te araç adı 2+ satır', { skip: atla }, async () => {
  const css = readFileSync(path.join(KOK, CSS), 'utf8');
  const kosulsuz = css.replace(/@media \(max-width:480px\)\{((?:[^{}]*\{[^{}]*\})+)\}/, '$1');
  assert.notEqual(kosulsuz, css, 'dar ekran kuralı bulunamadı');
  DEGIS['/' + CSS] = kosulsuz;
  try { assert.ok((await olc(1280)).satir.some((x) => x > 1)); } finally { delete DEGIS['/' + CSS]; }
});
test('kırmızı · <wbr> ve dar ekran kuralı kalkarsa 320px\'te tablo kayar', { skip: atla }, async () => {
  const css = readFileSync(path.join(KOK, CSS), 'utf8'), h = readFileSync(path.join(KOK, SAYFA), 'utf8');
  DEGIS['/' + CSS] = css.replace(/@media \(max-width:480px\)\{(?:[^{}]*\{[^{}]*\})+\}\n/, '');
  DEGIS['/' + SAYFA] = h.replaceAll('<wbr>', '');
  try { assert.ok((await olc(320)).kayma > 0); } finally { delete DEGIS['/' + CSS]; delete DEGIS['/' + SAYFA]; }
});
