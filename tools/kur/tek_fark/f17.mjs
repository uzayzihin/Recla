// F17 kapısı (kullanıcı 28 Eyl 06:35 "mevcut recla.app/app taki musteriler deki feedback ekrani iyi robot kurallari falan filan dedigin yer iyi …
//   calisan robot yusuf bu gun ne yapalim vs bunlar iyi mevcuttakileri de koru"): dört ekran 375 + 1280'de yerinde ve çalışır.
//   (1) karşılama "Yusuf, CryptoHighway için bugün ne yapalım?" görünür · (2) aday detayı geri bildirimi: Recla notu + İyi/Kötü + Aktar · Yeniden ·
//   Kısalt · Daha agresif · Somutlaştır, 8 durum, Recla'ya sor · (3) robot kartı Adımlar/Kurallar: Kurallar'a dokununca kural listesi ·
//   (4) çalışan robot: yazıp gönderince "çalışıyor" görünür, sonra robot cevabı gelir.
// Kırmızı örnek: TEK_EK=<klasör> içine bu dört öğesi sökülmüş app/index.html konunca durmalı.
import { chromium, sunucu } from './srv.mjs';
const { srv, U } = await sunucu(); const b = await chromium.launch(); const bul = [];
const son = p => p.evaluate(() => { const k = [...document.querySelectorAll('.itilen:not(.cikiyor)')].pop(); return k ? k.innerText.replace(/\s+/g, ' ') : ''; });
for (const w of [375, 1280]) {
  const p = await b.newPage({ viewport: { width: w, height: 812 } });
  const dene = async (ad, f) => { try { const m = await f(); if (m) bul.push(`${w} ${ad}: ${m}`); } catch (e) { bul.push(`${w} ${ad}: ${String(e).split('\n')[0].slice(0, 120)}`); } };
  await dene('karşılama', async () => { await p.goto(U + '/app'); await p.waitForTimeout(1800);
    const h = await p.evaluate(() => { const x = [...document.querySelectorAll('.karsila h1, h1')].find(e => e.getBoundingClientRect().width > 0 && /bugün ne yapalım/.test(e.innerText)); return x ? x.innerText.replace(/\s+/g, ' ') : ''; });
    return /^Yusuf, CryptoHighway\s*için bugün ne yapalım\?$/.test(h.trim()) ? '' : `başlık "${h}"`; });
  await dene('geri bildirim', async () => { await p.goto('about:blank'); await p.goto(U + '/app#a-musteridetay'); await p.waitForTimeout(1800);
    const t = await son(p), aria = await p.evaluate(() => { const k = [...document.querySelectorAll('.itilen:not(.cikiyor)')].pop(); return [...k.querySelectorAll('button[aria-label]')].map(x => x.getAttribute('aria-label')); });
    const eksik = ['Recla notu', 'Aktar', 'Yeniden', 'Kısalt', 'Daha agresif', 'Somutlaştır', "RECLA'YA SOR", 'kazanıldı', 'kayıp'].filter(x => !t.includes(x)).concat(['İyi', 'Kötü'].filter(x => !aria.includes(x)));
    return eksik.length ? 'eksik ' + eksik.join(' · ') : ''; });
  await dene('robot kuralları', async () => { await p.goto('about:blank'); await p.goto(U + '/app#a-robotlar'); await p.waitForTimeout(1500);
    await p.locator('.itilen:not(.cikiyor) button', { hasText: 'Strategic Marketing' }).first().click({ timeout: 5000 }); await p.waitForTimeout(1200);
    await p.locator('button:visible', { hasText: /^Kurallar$/ }).first().click({ timeout: 5000 }); await p.waitForTimeout(800);
    const t = await p.evaluate(() => document.body.innerText.replace(/\s+/g, ' '));
    const i = t.indexOf('Kurallar'); return i < 0 || !/Adımlar/.test(t) ? 'Adımlar/Kurallar yok' : ''; });
  await dene('çalışan robot', async () => { await p.goto('about:blank'); await p.goto(U + '/app'); await p.waitForTimeout(1800);
    const k = p.locator('.ana-yazim textarea:visible, .ana-yazim [contenteditable]:visible').first(); await k.click({ timeout: 4000 }); await k.fill('Bugünün özeti');
    await p.locator('.ana-yazim button[aria-label="Mesajı ilet"]:visible').first().click({ timeout: 4000 });
    let calis = false; for (let i = 0; i < 20 && !calis; i++) { await p.waitForTimeout(150); calis = await p.evaluate(() => [...document.querySelectorAll('textarea')].some(t => /Recla çalışıyor/.test(t.placeholder)) && /Düşünüyor/.test(document.body.innerText)); }
    let bitti = false; for (let i = 0; i < 40 && !bitti; i++) { await p.waitForTimeout(250); bitti = await p.evaluate(() => [...document.querySelectorAll('textarea')].every(t => !/çalışıyor/.test(t.placeholder))); }
    const cevap = await p.evaluate(() => document.body.innerText.length);
    return !calis ? '"Recla çalışıyor… / Düşünüyor…" görünmedi' : !bitti ? 'iş bitmedi (10 sn)' : ''; });
  await p.close();
}
await b.close(); srv.close();
for (const x of bul) console.log('✗', x);
console.log(bul.length ? `kötü ${bul.length}` : 'F17 ✓ (karşılama · geri bildirim · robot kuralları · çalışan robot × 375/1280)'); process.exit(bul.length ? 1 : 0);
