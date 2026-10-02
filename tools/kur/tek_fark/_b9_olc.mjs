import { chromium, sunucu, K } from './srv.mjs';
const OUT = process.argv[2];
const { srv, U } = await sunucu();
const b = await chromium.launch(); const sonuc = {};
const sayfa = async (w) => { const c = await b.newContext({ viewport: { width: w, height: 800 } }); const p = await c.newPage(); const hata = []; p.on('pageerror', e => hata.push(String(e))); p.on('console', m => { if (m.type() === 'error') hata.push(m.text()); }); return { c, p, hata }; };
for (const yol of ['/satin-al', '/mentor', '/zincir', '/developers', '/teshis/takip', '/teshis/tesekkur', '/satin-al/sirada', '/zincir/cryptohighway/mentor']) {
  const { c, p, hata } = await sayfa(1280);
  await p.goto(U + yol, { waitUntil: 'load' }); await p.waitForTimeout(400);
  const once = await p.evaluate(() => ({ h1: (document.querySelector('h1') || {}).textContent, en: !!document.querySelector('[data-pb2-dil="en"]'), dis: (document.querySelector('[data-pb2-dil="en"]') || {getAttribute(){return null}}).getAttribute('aria-disabled'), alt: [...document.querySelectorAll('a[href="/karsilastirma"]')].map(a => a.textContent.trim()) }));
  await p.evaluate(() => document.querySelector('[data-pb2-dil="en"]').click()); await p.waitForTimeout(200);
  const sonra = await p.evaluate(() => ({ lang: document.documentElement.lang, h1: (document.querySelector('h1') || {}).textContent, title: document.title, kalanTr: [...document.querySelectorAll('[data-tr]')].filter(e => e.textContent !== e.getAttribute('data-en')).length, alt: [...document.querySelectorAll('a[href="/karsilastirma"]')].map(a => a.textContent.trim()) }));
  if (yol === '/satin-al') await p.screenshot({ path: OUT + '/b9-satin-al-en-1280.png' });
  // yeniden yükle: kayıtlı EN açılışta uygulanır mı
  await p.reload({ waitUntil: 'load' }); await p.waitForTimeout(300);
  const yeniden = await p.evaluate(() => ({ lang: document.documentElement.lang, h1: (document.querySelector('h1') || {}).textContent }));
  await p.evaluate(() => document.querySelector('[data-pb2-dil="tr"]').click());
  sonuc[yol] = { once, sonra, yeniden, hata }; await c.close();
}
{ const { c, p, hata } = await sayfa(375); await p.goto(U + '/hakkimizda', { waitUntil: 'load' }); await p.waitForTimeout(400);
  sonuc['/hakkimizda alt'] = await p.evaluate(() => [...document.querySelectorAll('a[href="/karsilastirma"]')].map(a => [a.textContent.trim(), a.closest('footer') ? 'footer' : 'yok']));
  await p.evaluate(() => document.querySelector('footer').scrollIntoView()); await p.screenshot({ path: OUT + '/alt-bilgi-hakkimizda-375.png' }); sonuc['/hakkimizda hata'] = hata; await c.close(); }
{ const { c, p, hata } = await sayfa(1280); await p.goto(U + '/app/runkeyboard', { waitUntil: 'load' }); await p.waitForTimeout(1200);
  sonuc['/app/runkeyboard'] = await p.evaluate(() => ({ bb: document.querySelectorAll('section.bb').length, durum: (document.querySelector('.bb-durum') || {}).textContent, rcproto: document.documentElement.outerHTML.includes('rc-proto') }));
  sonuc['/app/runkeyboard hata'] = hata; await p.screenshot({ path: OUT + '/b6-runkeyboard-1280.png', fullPage: false }); await c.close(); }
await b.close(); srv.close();
console.log(JSON.stringify(sonuc, null, 1));
