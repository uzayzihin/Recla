// TEK /app ölçümü (ADIM 3 · kural 4): 375 + 1280 · açık + koyu · A/B/C · akışlar uçtan uca. YALNIZ PROTOTİP.
// Kendi statik sunucusunu depo kökünden açar (/app → app/index.html). Playwright: /Users/thereader/.robot/node_modules
// node tools/kur/tek_app_olc.mjs [çıktı.json]   ·   önizleme: TEK_URL=https://recla-git-prototip-tek-uzayzihin.vercel.app/app node tools/kur/tek_app_olc.mjs
import { createRequire } from 'node:module';
import http from 'node:http';
import { readFileSync, writeFileSync, existsSync, statSync } from 'node:fs';
import { join, dirname, extname } from 'node:path';
import { fileURLToPath } from 'node:url';
const require = createRequire('/Users/thereader/.robot/node_modules/');
const { chromium } = require('playwright');
const K = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const TUR = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png' };
const srv = http.createServer((q, s) => {
  let y = decodeURIComponent(new URL(q.url, 'http://x').pathname);
  let f = join(K, y);
  if (existsSync(f) && statSync(f).isDirectory()) f = join(f, 'index.html');
  else if (!existsSync(f) && existsSync(f + '.html')) f = f + '.html';
  if (!existsSync(f)) { s.writeHead(404); s.end(); return; }
  s.writeHead(200, { 'content-type': TUR[extname(f)] || 'application/octet-stream' }); s.end(readFileSync(f));
});
await new Promise(r => srv.listen(0, '127.0.0.1', r)); const A = process.env.TEK_URL || `http://127.0.0.1:${srv.address().port}/app`;  // TEK_URL=https://…vercel.app/app → önizlemede koşar
const b = await chromium.launch();
const YASAK = ['Sohbetler', 'Şu an çalışılanlar', 'Çıktılar', 'Rea' + 'der Cla' + 'ude', 'seçim senin', 'bu prototipte kapalı']; // eski ad parçalı: isim göçü kapısı

// sayfanın içinde: görünür metin, taşma, #FF0033, AA, sonsuz animasyon
const OLC = (YASAK) => {
  const cihaz = document.querySelector('.cihaz') || document.body;
  const metin = cihaz.innerText;
  const yasak = Object.fromEntries(YASAK.map(y => [y, metin.split(y).length - 1]));
  const tasma = document.documentElement.scrollWidth - innerWidth;
  const rgb = s => { const m = String(s).match(/rgba?\(([^)]+)\)/); if (!m) return null; const p = m[1].split(',').map(x => parseFloat(x)); return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 }; };
  let ff = 0;
  for (const el of cihaz.querySelectorAll('*')) { const cs = getComputedStyle(el); for (const k of ['color', 'backgroundColor', 'borderTopColor', 'fill', 'outlineColor']) { const c = rgb(cs[k]); if (c && c.a > 0 && c.r === 255 && c.g === 0 && c.b === 51) { ff++; break; } } }
  const lum = c => { const f = v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }; return .2126 * f(c.r) + .7152 * f(c.g) + .0722 * f(c.b); };
  const zemin = el => { let bg = { r: 255, g: 255, b: 255, a: 0 }, stack = []; for (let e = el; e; e = e.parentElement) { const c = rgb(getComputedStyle(e).backgroundColor); if (c && c.a > 0) { stack.push(c); if (c.a >= 1) break; } } let r = { r: 255, g: 255, b: 255 }; if (document.documentElement.getAttribute('data-theme') === 'dark' || (!document.documentElement.getAttribute('data-theme') && matchMedia('(prefers-color-scheme: dark)').matches)) r = { r: 0, g: 0, b: 0 }; for (const c of stack.reverse()) r = { r: c.r * c.a + r.r * (1 - c.a), g: c.g * c.a + r.g * (1 - c.a), b: c.b * c.a + r.b * (1 - c.a) }; return r; };
  const dusuk = [];
  const gor = el => { const r = el.getBoundingClientRect(); return r.width > 1 && r.height > 1 && r.bottom > 0 && r.top < innerHeight && !el.closest('[aria-hidden="true"],[hidden],.ekranlar.arkada,.cekmece:not(.acik)'); };
  for (const el of cihaz.querySelectorAll('*')) {
    if (![...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())) continue;
    if (!gor(el)) continue;
    const cs = getComputedStyle(el); if (parseFloat(cs.opacity) < .5 || cs.visibility === 'hidden') continue;
    if (el.closest('button[disabled],[aria-disabled="true"]')) continue;  // devre dışı öğe AA'dan muaf (WCAG 1.4.3)
    const c = rgb(cs.color); if (!c) continue; const z = zemin(el);
    const k = (Math.max(lum(c), lum(z)) + .05) / (Math.min(lum(c), lum(z)) + .05);
    const boy = parseFloat(cs.fontSize), kalin = parseInt(cs.fontWeight) >= 700, buyuk = boy >= 24 || (boy >= 18.66 && kalin);
    if (k < (buyuk ? 3 : 4.5)) dusuk.push(`${k.toFixed(2)} ${el.tagName.toLowerCase()}.${String(el.className).split(' ')[0]} "${el.textContent.trim().slice(0, 28)}"`);
  }
  const sonsuz = document.getAnimations().filter(a => a.playState === 'running' && a.effect && a.effect.getTiming().iterations === Infinity).map(a => (a.animationName || a.constructor.name) + '@' + ((a.effect.target && (a.effect.target.className && String(a.effect.target.className.baseVal ?? a.effect.target.className))) || '').slice(0, 30));
  return { yasak, tasma, ff, dusuk: [...new Set(dusuk)], sonsuz };
};

const sonuc = { gorunum: [], akis: [], hata: [] };
const bekle = ms => new Promise(r => setTimeout(r, ms));
async function sayfa(w, h, tema, ek = {}) {
  const c = await b.newContext({ viewport: { width: w, height: h }, colorScheme: tema, ...ek });
  const p = await c.newPage(); p.on('pageerror', e => sonuc.hata.push(`${w} ${tema}: ${String(e).slice(0, 160)}`)); return [c, p];
}
const tik = async (p, sec, ms = 700) => { await p.locator(sec).first().click({ timeout: 6000 }); await p.waitForTimeout(ms); };
const yazi = async (p, t, ms = 700) => { await p.getByText(t, { exact: true }).first().click({ timeout: 6000 }); await p.waitForTimeout(ms); };

// 1 · görünüm matrisi: 375/1280 × açık/koyu × A/B/C (+ derin ekranlar)
for (const [w, h] of [[375, 812], [1280, 820]]) for (const tema of ['light', 'dark']) {
  const [c, p] = await sayfa(w, h, tema);
  for (const y of ['#a', '#a-menu', '#a-isletmeler', '#a-sistemsec', '#a-kararlar', '#b', '#b-karsilama', '#b-fikir', '#b-kuruluyor', '#c-karsilama', '#c-tarama', '#c-anladim', '#c-taslaklar']) {
    await p.goto('about:blank'); await p.goto(A + y, { waitUntil: 'load' }); await p.waitForTimeout(y.includes('kuruluyor') || y.includes('taslaklar') ? 3600 : 1800);
    const o = await p.evaluate(OLC, YASAK); sonuc.gorunum.push({ w, tema, y, ...o });
  }
  await c.close();
}

// 2 · akışlar (375 açık)
async function akis(ad, f) {
  const [c, p] = await sayfa(375, 812, 'light');
  try { const r = await f(p); sonuc.akis.push({ ad, ok: true, ...r }); } catch (e) { sonuc.akis.push({ ad, ok: false, hata: String(e).split('\n')[0].slice(0, 200) }); }
  await c.close();
}
await akis('A · menü adları sırası', async p => {
  await p.goto(A + '#a'); await p.waitForTimeout(1500); await tik(p, '[aria-label="Menüyü aç"]', 900);
  const m = await p.locator('.cekmece').innerText();
  const sira = ['Recla', 'CryptoHighway', 'Sistemler', 'Robot', 'İşler', 'Onay', 'Aktif İşler', 'Yeni iş'].map(x => m.indexOf(x));
  return { sira, dogru: sira.every((x, i) => x >= 0 && (i === 0 || x > sira[i - 1])) };
});
await akis('A · iş seçici: CryptoHighway tek iş (SK ayrı iş değil)', async p => {
  await p.goto(A + '#a-isletmeler'); await p.waitForTimeout(1800);
  const l = await p.locator('.tabaka .is-satir b').allInnerTexts();
  return { isler: l, sk_ayri: l.filter(x => /Satoshi/.test(x)).length };
});
await akis('A · Satoshi\'s Keyboard projesi → token süzgeci bandı', async p => {
  await p.goto(A + '#a'); await p.waitForTimeout(1500); await tik(p, '.cip:has-text("Satoshi\'s Keyboard")', 900);
  return { bant: await p.locator('.bant:has-text("token dili süzgeci")').count() };
});
await akis('A · sistem hapı → select system', async p => {
  await p.goto(A + '#a'); await p.waitForTimeout(1500); await tik(p, '.pb2-hap', 900);
  const t = await p.locator('.tabaka').innerText();
  return { ana4: ['Strategic Marketing', 'AI Automation', 'Business Mastery', 'Profit Systems'].map(x => t.includes(x)), kaynak_izi: await p.locator('.pb2-iz').count() };
});
await akis('A · geri bildirim etiketi', async p => {
  await p.goto(A + '#a-konusma'); await p.waitForTimeout(1800);
  return { agresif: await p.locator('.gb button:has-text("Daha agresif")').count(), satisci_dugme: await p.locator('.gb button:text-is("Daha satışçı")').count() };
});
await akis('B · sıfırdan → 3 fikir → iş → Onay 3 taslak', async p => {
  await p.goto(A + '#b'); await p.waitForTimeout(1500); await yazi(p, 'Google ile devam et', 1000);
  await yazi(p, 'Başla', 700); await tik(p, '.secim-ciple button:has-text("Yazı yazarım")', 300); await yazi(p, '3 fikir getir', 2900);
  const fikir = await p.locator('.fikir').count(); await tik(p, '.fikir >> nth=0', 400);
  const gun = await p.locator('.gunler b').count(); const hafta = await p.locator('.fikir:has-text("2-6 hafta")').count();
  await tik(p, '.kz-alt .dg.birincil', 3600); await tik(p, '.kz-alt .dg.birincil', 1600);
  const taslak = await p.locator('.sekme-kok:not([hidden]) .taslak').count(); const ad = await p.locator('.sekme[aria-current="page"]').innerText();
  return { fikir, gun7: gun, hafta26: hafta, onay_taslak: taslak, sekme: ad.replace(/\d/g, '').trim() };
});
await akis('C · bağla → gerçek/örnek → düzelt → 3 taslak → Onay', async p => {
  await p.goto(A + '#c'); await p.waitForTimeout(1500); await yazi(p, 'Google ile devam et', 1000);
  await yazi(p, 'İşimi tara', 4900);
  const gercek = await p.locator('.kaynak-e.olcu').count(), ornek = await p.locator('.kaynak-e.ornek-e').count();
  await yazi(p, 'Ne anladığını göster', 900);
  await tik(p, '.c-kalem >> nth=1', 500); await p.locator('.c-duzen').fill('Kripto öğrenmek isteyen yeni başlayanlar'); await tik(p, '.c-kalem >> nth=1', 400);
  const senin = await p.locator('.kaynak-e.senin-e').count();
  await yazi(p, 'Doğru, başla', 2600); await yazi(p, "Onay'a koy ve başla", 1600);
  const taslak = await p.locator('.sekme-kok:not([hidden]) .taslak').count();
  return { gercek, ornek, duzeltilen: senin, onay_taslak: taslak };
});
await akis('İkinci seçenek ?etiket=ders', async p => {
  await p.goto(A + '?etiket=ders#a'); await p.waitForTimeout(1500); await tik(p, '[aria-label="Menüyü aç"]', 900);
  const m = await p.locator('.cekmece').innerText();
  return { ders: m.includes('Şu an çalışılanlar') && m.includes('Çıktılar'), sen_yok: !m.includes('Aktif İşler') };
});
await akis('Şerit senaryo anahtarı A → C', async p => {
  await p.goto(A + '#a'); await p.waitForTimeout(1500);
  await p.selectOption('#rc-senaryo', 'c'); await p.waitForTimeout(2200);
  return { hash: await p.evaluate(() => location.hash), giris: await p.locator('text=Google ile devam et').count() };
});
await akis('Hareket azaltma: sonsuz animasyon', async p => {
  await p.emulateMedia({ reducedMotion: 'reduce' }); await p.goto(A + '#c-tarama'); await p.waitForTimeout(600);
  const x = await p.evaluate(OLC, YASAK); return { sonsuz: x.sonsuz.length };
});

await b.close(); srv.close();
const g = sonuc.gorunum;
const ozet = {
  gorunum: g.length, sayfa_hatasi: sonuc.hata.length,
  yasak_toplam: g.reduce((t, x) => t + Object.values(x.yasak).reduce((a, b) => a + b, 0), 0),
  tasma_375: g.filter(x => x.w === 375 && x.tasma > 0).map(x => x.y + ' ' + x.tema + ' +' + x.tasma),
  ff_en_az: Math.min(...g.map(x => x.ff)), ff_0_olan: g.filter(x => x.ff === 0).map(x => x.w + ' ' + x.tema + ' ' + x.y),
  aa_dusuk: [...new Set(g.flatMap(x => x.dusuk.map(d => x.tema + ' · ' + d)))],
  ilk_ekran_sonsuz: [...new Set(g.filter(x => x.y === '#a').flatMap(x => x.sonsuz))],
  akis: sonuc.akis
};
writeFileSync(process.argv[2] || join(K, '..', 'tek-app-olcum.json'), JSON.stringify({ ozet, sonuc }, null, 1));
console.log(JSON.stringify(ozet, null, 1));
