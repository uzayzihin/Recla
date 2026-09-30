// Tıklama haritası · TEK /app (ADIM 3): P4 v2 tikla-harita.mjs (plan-anlik/20260928-APP-PROTOTIP-4) uyarlaması.
// Her ekrana yol ile git, görünür her tıklanabilir öğeye (yalnız .cihaz içi; şerit ve Recla Beyni katmanı hariç) TEK TEK bas; değişmediyse
// ya da "kapalı" bildirimi çıktıysa ÖLÜ. Hedef: ölü 0. node tools/kur/tek_app_tikla.mjs [çıktı.json]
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
await new Promise(r => srv.listen(0, '127.0.0.1', r)); const A = `http://127.0.0.1:${srv.address().port}/app`;
const b = await chromium.launch();

// ekran kimliği ve durum imzası (sayfanın içinde)
const IMZA = () => {
  const kz = document.querySelector('.kz:not(.cikiyor)'); const tb = document.querySelector('.tabaka.acik');
  const itilen = [...document.querySelectorAll('.sekme-kok:not([hidden]) .itilen:not(.cikiyor)')].pop();
  const sekme = document.querySelector('.sekme[aria-current="page"]');
  const baslik = el => (el.querySelector('.nav-baslik') || {}).textContent || '';
  let ekran = kz ? 'kz:' + kz.getAttribute('aria-label') + ':' + ((kz.querySelector('h1') || {}).textContent || '').slice(0, 30)
    : tb ? 'tabaka:' + (tb.getAttribute('aria-label') || '').replace(/·.*/, '').trim()
    : document.querySelector('.cekmece.acik') ? 'menu'
    : itilen ? 'sayfa:' + (itilen.querySelector('.konusma') ? 'Konuşma' : baslik(itilen).replace(/\(örnek\)|Kripto.*|Borsa.*|Finans.*|Örnek.*/, 'müşteri').slice(0, 30))
    : 'kok:' + (sekme ? sekme.textContent.replace(/\d+/g, '') : '?');
  if (/^sayfa:.*(müşteri)/.test(ekran)) ekran = 'sayfa:Müşteri detayı';
  if (/^sayfa:MONEY IN yolu|^sayfa:İş fikri/.test(ekran)) ekran = 'sayfa:Çıktı detayı';
  const durum = [...document.querySelectorAll('[aria-pressed],[aria-checked],[aria-expanded],input,textarea')].map(e => (e.getAttribute('aria-pressed') || '') + (e.getAttribute('aria-checked') || '') + (e.getAttribute('aria-expanded') || '') + (e.value || '')).join('|');
  const bildirim = (document.querySelector('.bildirim') || {}).textContent || '';
  return { ekran, metin: (document.querySelector('.cihaz') || document.body).innerText.length + ':' + (document.querySelector('.cihaz') || document.body).innerText.slice(0, 4000), durum, bildirim, tema: (document.documentElement.getAttribute('data-theme') || '') + document.documentElement.getAttribute('data-palet') };
};
const ADAYLAR = () => {
  const gor = el => { const r = el.getBoundingClientRect(); if (!(r.width > 2 && r.height > 2 && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth)) return false;
    if (el.closest('[aria-hidden="true"],[hidden],.ekranlar.arkada')) return false;
    const x = r.left + r.width / 2, y = r.top + r.height / 2; if (x < 0 || x >= innerWidth || y < 0 || y >= innerHeight) return false; const u = document.elementFromPoint(x, y); return !!u && (el.contains(u) || u.contains(el)); };
  const l = [...document.querySelectorAll('button,a[href],[role=button],[role=switch],label')].filter(el => {
    if (el.matches('label') && !el.querySelector('input[type=file]')) return false;
    if (el.disabled || el.getAttribute('aria-disabled') === 'true') return false;
    if (el.getAttribute('aria-current') === 'page' || el.getAttribute('aria-current') === 'true' || el.getAttribute('aria-pressed') === 'true' && el.closest('.bolumlu,.secenek,.akis-kart,.yol-kart,.fikir') || el.classList.contains('secili')) return false;
    if (el.closest('.yan-not') || !el.closest('.cihaz')) return false;
    if (el.matches('[role=switch]') && el.closest('button')) return false;
    if (el.matches('[role=radio][aria-checked="true"]')) return false;  // TEK: seçili radyo (sistem seç) zaten seçili; basmak tasarım gereği değişiklik yapmaz
    return gor(el);
  });
  l.forEach((el, i) => el.setAttribute('data-harita', i));
  return l.map(el => (el.getAttribute('aria-label') || el.textContent || el.className).replace(/\s+/g, ' ').trim().slice(0, 40));
};

const tik = async (p, sec, ms = 750) => { await p.locator(sec).first().click({ timeout: 5000 }); await p.waitForTimeout(ms); };
const tikYazi = async (p, yazi, ms = 750) => { await p.getByText(yazi, { exact: true }).first().click({ timeout: 5000 }); await p.waitForTimeout(ms); };
const menu = p => tik(p, '[aria-label="Menüyü aç"]');
const yolSec = async p => { await tik(p, '.para .dg.birincil', 900); await tik(p, '.yol-kart', 300); await tikYazi(p, 'Bu yolla başla', 1500); };
const sekme = (p, i, ms = 1300) => tik(p, `.sekme >> nth=${i}`, ms);
const cm = (p, ad) => tik(p, `.cm:has-text("${ad}")`, 1000);
const EKRANLAR = [
  ['Recla (ana)', '#a-ff', async p => {}],
  ['Sol menü', '#a-ff', async p => { await menu(p); }],
  ['İş seçici', '#a-ff', async p => { await menu(p); await tik(p, '.is-dugme', 900); }],
  ['MONEY IN', '#a-ff', async p => { await tik(p, '.para .dg.birincil', 900); }],
  ['Onay (dolu)', '#a-ff', async p => { await yolSec(p); await sekme(p, 1); }],
  ['Taslak detayı', '#a-ff', async p => { await yolSec(p); await sekme(p, 1); await tik(p, '.taslak', 900); }],
  ['Cevaplar', '#a-ff', async p => { await sekme(p, 2); }],
  ['Müşteriler (dolu)', '#a-ff', async p => { await yolSec(p); await sekme(p, 3); }],
  ['Müşteri detayı', '#a-ff', async p => { await yolSec(p); await sekme(p, 3); await tik(p, '.sekme-kok:not([hidden]) .liste .satir', 1000); }],
  ['Daha', '#a-ff', async p => { await sekme(p, 4); }],
  ['Sistemler', '#a-ff', async p => { await menu(p); await cm(p, 'Sistemler'); }],
  ['Robot', '#a-ff', async p => { await menu(p); await cm(p, 'Robot'); }],
  ['Robot kartı', '#a-ff', async p => { await menu(p); await cm(p, 'Robot'); await tik(p, '.robot-kart', 900); }],
  ['İşler (dolu)', '#a-ff', async p => { await yolSec(p); await menu(p); await cm(p, 'İşler'); }],
  ['Çıktı detayı', '#a-ff', async p => { await yolSec(p); await menu(p); await cm(p, 'İşler'); await tik(p, '.sekme-kok:not([hidden]) .itilen .liste .satir', 1000); }],
  ['Aktif İşler', '#a-ff', async p => { await menu(p); await tik(p, 'button.cm-bas', 1000); }],
  ['Sistem seç', '#a-ff', async p => { await tik(p, '.pb2-hap', 900); }],
  ['Bağlam ekle', '#a-ff', async p => { await tik(p, '.ana-yazim [aria-label="Ekle"]', 900); }],
  ['SK projesi bandı', '#a-ff', async p => { await tik(p, '.cip:has-text("Satoshi")', 900); }],
  ['Konuşma', '#a-ff', async p => { await menu(p); await tik(p, '.cm.gecmis', 1400); }],
  ['Ara', '#a-ff', async p => { await menu(p); await tik(p, '.cekmece [aria-label="Ara"]', 1000); }],
  ['Ayarlar', '#a-ff', async p => { await sekme(p, 4); await tikYazi(p, 'Ayarlar', 1000); }],
  ['Yardım', '#a-ff', async p => { await sekme(p, 4); await tikYazi(p, 'Yardım ve canlı destek', 1000); }],
  ['Kurulum listesi', '#a-ff', async p => { await sekme(p, 4); await tikYazi(p, 'Kurulum listesi', 1000); }],
  ['Araçlar', '#a-ff', async p => { await sekme(p, 4); await tikYazi(p, 'Araçlar', 1000); }],
  ['Tasarım kararları', '#a-ff', async p => { await sekme(p, 4); await tikYazi(p, 'Tasarım kararları', 1000); }],
  ['Yönet', '#a-ff', async p => { await menu(p); await tik(p, '.is-dugme', 900); await tik(p, '.is-satir:has-text("Yönet")', 1000); }],
  ['Akış ve renk', '#a-ff', async p => { await sekme(p, 4); await tikYazi(p, 'Prototip: akış ve renk', 900); }],
  ['Robotları durdur', '#a-ff', async p => { await sekme(p, 4); await tikYazi(p, 'Robotları durdurmayı iste', 900); }],
  ['Giriş', '#b-ff', async p => {}],
  ['B karşılama', '#b-ff', async p => { await tikYazi(p, 'Google ile devam et', 900); }],
  ['C bağla', '#c-ff', async p => { await tikYazi(p, 'Google ile devam et', 900); }],
  ['B beceri', '#b-ff', async p => { await tikYazi(p, 'Google ile devam et', 900); await tikYazi(p, 'Başla', 700); }],
  ['B 3 fikir', '#b-fikir', async p => {}],
  ['B kuruldu', '#b-kuruluyor', async p => { await p.waitForTimeout(3400); }],
  ['C tarama', '#c-tarama', async p => {}],
  ['C böyle anladım', '#c-anladim', async p => {}],
  ['C taslaklar', '#c-taslaklar', async p => { await p.waitForTimeout(2200); }],
  ['Ders türevi menü', '?etiket=ders#a-ff', async p => { await menu(p); }]
];

const sonuc = []; const ekranlar = new Set();
async function sayfaAc(hash, kur) {
  const c = await b.newContext({ viewport: { width: 375, height: 812 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' });
  const p = await c.newPage(); p.on('pageerror', e => sonuc.push({ hata: String(e).slice(0, 160) }));
  await p.goto(A + hash); await p.waitForTimeout(900); await kur(p); return [c, p];
}
async function ekranTara([ad, hash, kur]) {
  let c, p; try { [c, p] = await sayfaAc(hash, kur); } catch (e) { return { ad, yol_hatasi: String(e).slice(0, 160) }; }
  const once = await p.evaluate(IMZA); ekranlar.add(once.ekran);
  const adaylar = await p.evaluate(ADAYLAR); await c.close();
  const olu = [], hedef = [];
  for (let i = 0; i < adaylar.length; i++) {
    let c2, p2; try { [c2, p2] = await sayfaAc(hash, kur); } catch (e) { olu.push({ i, ad: adaylar[i], neden: 'yol tekrar kurulamadı' }); continue; }
    // S14-2 deneme 3: sonucu soru penceresi (prompt/confirm) olan düğme ölü değildir (canlıdaki skor ✎ · Bu lead'i sil gibi); pencere kaydedilip kapatılır
    const sorular = []; p2.on('dialog', d => { sorular.push(d.message()); d.dismiss().catch(() => {}); });
    try {
      const a2 = await p2.evaluate(ADAYLAR); const j = a2.indexOf(adaylar[i]);
      const i0 = await p2.evaluate(IMZA);
      await p2.locator(`[data-harita="${j >= 0 ? j : i}"]`).first().click({ timeout: 4000 }); await p2.waitForTimeout(900);
      const s = await p2.evaluate(IMZA); ekranlar.add(s.ekran);
      const degisti = s.ekran !== i0.ekran || s.metin !== i0.metin || s.durum !== i0.durum || s.tema !== i0.tema || sorular.length > 0;
      if (!degisti || /kapalı/.test(s.bildirim)) olu.push({ i, ad: adaylar[i], neden: !degisti ? 'değişiklik yok' : 'kapalı bildirimi' });
      else hedef.push([adaylar[i], s.ekran === i0.ekran ? (sorular.length ? 'soru penceresi' : s.bildirim ? 'bildirim' : 'aynı ekranda durum') : s.ekran]);
    } catch (e) { olu.push({ i, ad: adaylar[i], neden: 'tıklanamadı: ' + String(e).split('\n')[0].slice(0, 80) }); }
    await c2.close();
  }
  return { ad, ekran: once.ekran, tiklanabilir: adaylar.length, olu, hedef };
}
// 6 paralel
const kuyruk = [...EKRANLAR], raporlar = [];
await Promise.all(Array.from({ length: 6 }, async () => { while (kuyruk.length) { const e = kuyruk.shift(); raporlar.push(await ekranTara(e)); } }));
raporlar.sort((x, y) => EKRANLAR.findIndex(e => e[0] === x.ad) - EKRANLAR.findIndex(e => e[0] === y.ad));
const ozet = { taranan_ekran: raporlar.length, ulasilan_benzersiz_ekran: ekranlar.size, tiklanabilir: raporlar.reduce((t, r) => t + (r.tiklanabilir || 0), 0), olu: raporlar.reduce((t, r) => t + (r.olu ? r.olu.length : 0), 0), yol_hatasi: raporlar.filter(r => r.yol_hatasi).length, sayfa_hatasi: sonuc.filter(x => x.hata).length };
writeFileSync(process.argv[2] || join(K, '..', 'tek-app-tikla.json'), JSON.stringify({ ozet, ekranlar: [...ekranlar].sort(), raporlar, hatalar: [...new Set(sonuc.map(x => x.hata))] }, null, 1));
console.log(JSON.stringify(ozet));
for (const r of raporlar) if (r.yol_hatasi || (r.olu && r.olu.length)) console.log(r.ad, r.yol_hatasi || JSON.stringify(r.olu));
await b.close(); srv.close();
