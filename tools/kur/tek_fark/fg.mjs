// /app/hesaplar giriş ekranı ortalı sütun kapısı (Claude iPhone giriş düzeni).
//   Ölçülen (375 ve 1280 genişlik × açık ve koyu): logo (svg) yatay merkezi · "Giriş" başlığının yazı kutusu merkezi · her giriş alanının merkezi
//   sayfa merkezine ±2 px · başlık h1 · yatay taşma 0 · görünür "prototip" sözü 0.
//   Kırmızı örnek: node tools/kur/tek_fark/fg.mjs --kirmizi <commit> → o committeki sayfa aynı adrese konur; en az bir ihlal bulunmalı.
//   node tools/kur/tek_fark/fg.mjs
import { chromium, sunucu, K } from './srv.mjs';
import { execSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const ki = process.argv.indexOf('--kirmizi');
if (ki > 0) {
  const ag = mkdtempSync(join(tmpdir(), 'fg-'));
  mkdirSync(join(ag, 'app/hesaplar'), { recursive: true });
  writeFileSync(join(ag, 'app/hesaplar/index.html'), execSync(`git -C "${K}" show ${process.argv[ki + 1]}:app/hesaplar/index.html`, { maxBuffer: 1 << 26 }));
  process.env.TEK_EK = ag;
}
const PAY = 2;
// TEK_EK yalnız tam dosya yolunu örter: kırmızı koşuda sayfa dosya adıyla istenir
const YOL = ki > 0 ? '/app/hesaplar/index.html' : '/app/hesaplar';
const { srv, U } = await sunucu();
const b = await chromium.launch();
const ihlal = [];
const olcum = [];
for (const w of [375, 1280]) for (const renk of ['light', 'dark']) {
  const c = await b.newContext({ viewport: { width: w, height: 900 }, colorScheme: renk });
  const p = await c.newPage();
  await p.goto(U + YOL, { waitUntil: 'load' });
  await p.waitForSelector('.giris');
  const o = await p.evaluate(() => {
    const orta = r => r.left + r.width / 2;
    const sayfa = document.documentElement.clientWidth / 2;
    const svg = document.querySelector('.giris .marka svg');
    const bas = [...document.querySelectorAll('.giris .buyuk')].find(x => x.textContent.trim() === 'Giriş');
    let basOrta = null;
    if (bas) { const r = document.createRange(); r.selectNodeContents(bas); basOrta = orta(r.getBoundingClientRect()); }
    return {
      sayfa, logo: svg ? orta(svg.getBoundingClientRect()) : null, baslik: basOrta, h1: !!bas && bas.tagName === 'H1',
      alanlar: [...document.querySelectorAll('.giris .alan')].map(a => orta(a.getBoundingClientRect())),
      tasma: document.documentElement.scrollWidth - window.innerWidth,
      prototip: (document.body.innerText.match(/prototip/gi) || []).length,
      zemin: getComputedStyle(document.body).backgroundColor,
    };
  });
  const ad = `${w} ${renk}`;
  olcum.push({ ad, ...o });
  const fark = x => x == null ? Infinity : Math.abs(x - o.sayfa);
  if (fark(o.logo) > PAY) ihlal.push(`${ad}: logo merkezi ${o.logo?.toFixed(1)} ≠ ${o.sayfa}`);
  if (fark(o.baslik) > PAY) ihlal.push(`${ad}: başlık merkezi ${o.baslik?.toFixed(1)} ≠ ${o.sayfa}`);
  if (!o.h1) ihlal.push(`${ad}: "Giriş" başlığı h1 değil`);
  if (o.alanlar.length < 2) ihlal.push(`${ad}: giriş alanı ${o.alanlar.length}`);
  o.alanlar.forEach((x, i) => { if (fark(x) > PAY) ihlal.push(`${ad}: alan ${i + 1} merkezi ${x.toFixed(1)} ≠ ${o.sayfa}`); });
  if (o.tasma > 0) ihlal.push(`${ad}: yatay taşma ${o.tasma}px`);
  if (o.prototip) ihlal.push(`${ad}: görünür "prototip" ${o.prototip}`);
  await c.close();
}
await b.close(); srv.close();
for (const m of olcum) console.log(`${m.ad}: sayfa ${m.sayfa} · logo ${m.logo?.toFixed(1)} · başlık ${m.baslik?.toFixed(1)} · alanlar ${m.alanlar.map(x => x.toFixed(1)).join('/')} · taşma ${m.tasma} · prototip ${m.prototip} · zemin ${m.zemin}`);
if (ki > 0) {
  console.log(ihlal.length ? `KIRMIZI ÖRNEK YAKALANDI: ${ihlal.length} ihlal\n  ` + ihlal.slice(0, 6).join('\n  ') : 'KIRMIZI ÖRNEK KAÇTI: ihlal 0');
  process.exit(ihlal.length ? 0 : 1);
}
console.log(ihlal.length ? `KALDI: ${ihlal.length}\n  ` + ihlal.join('\n  ') : 'GEÇTİ: 4 ekran · ihlal 0');
process.exit(ihlal.length ? 1 : 0);
