// /app v2 tarayıcı ölçümü: 1280 ve 375 genişlikte yatay taşma 0, konsol hatası 0, robot basılı.
// Gerçek tarayıcı ister; yoksa atlanır (CI'da tarayıcı yok).
//   APP_URL=https://<önizleme>/app node --test test/app-v2-tarayici.test.mjs
//   CHROME=<chrome-headless-shell yolu> (verilmezse Playwright önbelleğinde aranır)
// Bağımlılıksız: Chrome DevTools Protokolü, Node 22+ yerleşik WebSocket ile.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn, execSync } from 'node:child_process';
import { existsSync, mkdtempSync } from 'node:fs';
import { tmpdir, homedir } from 'node:os';
import { join } from 'node:path';

const URL_ = process.env.APP_URL;
function chromeBul() {
  if (process.env.CHROME && existsSync(process.env.CHROME)) return process.env.CHROME;
  try {
    return execSync(`find "${join(homedir(), 'Library/Caches/ms-playwright')}" -name chrome-headless-shell -type f 2>/dev/null | head -1`).toString().trim() || null;
  } catch { return null; }
}
const CHROME = chromeBul();
const atla = !URL_ ? 'APP_URL verilmedi' : !CHROME ? 'tarayıcı yok' : false;

async function olc(genislik, yukseklik) {
  const port = 9300 + Math.floor(Math.random() * 500);
  const p = spawn(CHROME, ['--headless', '--no-sandbox', '--disable-gpu', `--remote-debugging-port=${port}`,
    `--user-data-dir=${mkdtempSync(join(tmpdir(), 'v2t-'))}`, 'about:blank'], { stdio: 'ignore' });
  try {
    let hedef;
    for (let i = 0; i < 40 && !hedef; i++) {
      await new Promise(r => setTimeout(r, 250));
      try { hedef = (await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()).find(t => t.type === 'page'); } catch {}
    }
    const ws = new WebSocket(hedef.webSocketDebuggerUrl);
    await new Promise(r => ws.addEventListener('open', r, { once: true }));
    let n = 0; const bekleyen = new Map(); const hatalar = [];
    ws.addEventListener('message', (e) => {
      const m = JSON.parse(e.data);
      if (m.id && bekleyen.has(m.id)) { bekleyen.get(m.id)(m.result); bekleyen.delete(m.id); }
      if (m.method === 'Runtime.exceptionThrown') hatalar.push('istisna: ' + (m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text));
      if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') hatalar.push('console.error: ' + m.params.args.map(a => a.value ?? a.description).join(' '));
      if (m.method === 'Log.entryAdded' && m.params.entry.level === 'error') hatalar.push('log: ' + m.params.entry.text + ' ' + (m.params.entry.url || ''));
    });
    const gonder = (method, params = {}) => new Promise(r => { const id = ++n; bekleyen.set(id, r); ws.send(JSON.stringify({ id, method, params })); });
    await gonder('Runtime.enable'); await gonder('Log.enable'); await gonder('Page.enable');
    await gonder('Emulation.setDeviceMetricsOverride', { width: genislik, height: yukseklik, deviceScaleFactor: 1, mobile: genislik < 768 });
    await gonder('Page.navigate', { url: URL_ });
    await new Promise(r => setTimeout(r, 6000));
    const r = await gonder('Runtime.evaluate', { returnByValue: true, expression: `(() => {
      const W = document.documentElement.clientWidth;
      const kirpik = (e) => { for (let a = e.parentElement; a && a !== document.documentElement; a = a.parentElement) {
        if (getComputedStyle(a).overflowX !== 'visible') { const ar = a.getBoundingClientRect(); if (ar.right <= W + 1 && ar.left >= -1) return true; } } return false; };
      const tasan = [...document.querySelectorAll('body *')].filter(e => {
        const cs = getComputedStyle(e); if (cs.visibility === 'hidden' || (!e.offsetParent && cs.position !== 'fixed')) return false;
        const r = e.getBoundingClientRect(); if (r.width === 0 || r.height === 0) return false;
        return (r.right > W + 1 || r.left < -1) && !kirpik(e);
      }).map(e => e.tagName + '#' + e.id + '.' + [...e.classList].slice(0, 2).join('.'));
      const kucuk = [...document.querySelectorAll('body *')].filter(e => {
        if (![...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())) return false;
        const r = e.getBoundingClientRect(); const cs = getComputedStyle(e);
        return r.width && r.height && cs.visibility !== 'hidden' && cs.opacity !== '0' && parseFloat(cs.fontSize) < 13;
      }).map(e => e.tagName + '.' + [...e.classList].slice(0, 2).join('.') + ' ' + getComputedStyle(e).fontSize);
      const giris = document.querySelector('[data-rc-bas-giris]');
      const gr = giris && giris.getBoundingClientRect();
      return { W, sw: document.documentElement.scrollWidth, tasan: tasan.slice(0, 10), tasanSayi: tasan.length, kucuk,
        robot: document.querySelectorAll('[data-v2-robot] svg.v2r').length,
        girisGorunur: !!gr && gr.bottom <= innerHeight && gr.top >= 0 };
    })()` });
    ws.close();
    return { ...r.result.value, hatalar };
  } finally { p.kill(); }
}

for (const [w, h] of [[1280, 800], [375, 812]]) {
  test(`/app ${w}px: taşma 0 · konsol hatası 0 · robot basılı · metin ≥13px`, { skip: atla }, async () => {
    const o = await olc(w, h);
    assert.equal(o.sw, o.W, `sayfa yatay kayıyor (${o.sw} > ${o.W})`);
    assert.deepEqual(o.tasan, [], 'taşan öğe');
    assert.deepEqual(o.hatalar, [], 'konsol hatası');
    assert.ok(o.robot >= 1, 'robot basılmadı');
    assert.deepEqual(o.kucuk, [], 'görünür metin 13px altında (EQIYyExF:5057)');
  });
}
