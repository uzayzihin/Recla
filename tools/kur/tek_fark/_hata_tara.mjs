import { chromium, sunucu } from './srv.mjs';
import { readFileSync } from 'node:fs';
const liste = readFileSync(process.argv[2], 'utf8').trim().split('\n');
const { srv, U } = await sunucu(); const b = await chromium.launch(); const c = await b.newContext({ viewport: { width: 1280, height: 800 } });
const out = {};
await Promise.all([0, 1, 2, 3].map(async (w) => {
  const p = await c.newPage(); let h = [];
  p.on('pageerror', e => h.push('pageerror: ' + String(e).slice(0, 160)));
  p.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) h.push('console: ' + m.text().slice(0, 160)); });
  for (let i = w; i < liste.length; i += 4) {
    h = []; const y = '/' + liste[i].replace(/index\.html$/, '').replace(/\.html$/, '');
    try { await p.goto(U + y, { waitUntil: 'load', timeout: 20000 }); await p.waitForTimeout(700); } catch (e) { h.push('goto: ' + String(e).slice(0, 80)); }
    const dom = await p.evaluate(() => [document.querySelectorAll('section.bb').length, document.querySelectorAll('.pb2-dip,footer').length, document.body.innerText.length]).catch(() => null);
    out[liste[i]] = { h, dom };
  }
}));
await b.close(); srv.close();
console.log(JSON.stringify(out));
