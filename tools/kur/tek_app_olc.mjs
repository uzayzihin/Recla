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
// ONARIM 1: yasak 4 · kural 7 · S8 (araç/ürün adları, ders türevi adlar, seçim sözü) · eski ad parçalı (isim göçü kapısı)
const YASAK = ['Sohbetler', 'Şu an çalışılanlar', 'Çıktılar', 'Rea' + 'der Cla' + 'ude', 'seçim senin', 'bu prototipte kapalı', 'Claude', 'Projects', 'Artifacts', 'Scheduled', 'Recents', 'Son Sohbet'];

// S8-1 (SONUC S8 · dogrula:app-kullanici:3[1]): yasak sayımı HARF DUYARSIZ. Eski sayım harf duyarlıydı → "Seçim senin" kaçtı.
//   İki uzayda sayılır, büyüğü yazılır: toLocaleLowerCase('tr') (ölçüt) ve katla (CLAUDE.md §2 rcTrKatla: İ·I·ı·i → i, aksan silinir;
//   tr küçültme "ARTIFACTS"ı "artıfacts" yapar, katla yapmaz). Sayfaya giden işlevler kapanış taşımaz → yardımcılar içeride.

// sayfanın içinde: görünür metin, taşma, #FF0033, AA, sonsuz animasyon
const OLC = (YASAK) => {
  const cihaz = document.querySelector('.cihaz') || document.body;
  const metin = cihaz.innerText;
  const katla = s => String(s).replace(/\s+/g, ' ').replace(/[İIı]/g, 'i').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(), tr = s => String(s).toLocaleLowerCase('tr');
  const say = (t, y) => t.split(y).length - 1;
  const yasak = Object.fromEntries(YASAK.map(y => [y, Math.max(say(tr(metin), tr(y)), say(katla(metin), katla(y)))]));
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
  const kok = document.getElementById('kok') || cihaz, km = kok.innerText;
  return { yasak, tasma, ff, dusuk: [...new Set(dusuk)], sonsuz, moneyin: km.includes('MONEY IN'), is_adi: /CryptoHighway|Yeni iş|İşini bağla|İşin|Yorum Cevaplama|İçerik Paketi|Öğle Menüsü|Tek Sayfa Site|İngilizce Prova|Haftalık Temizlik|Randevu Hatırlatma/.test(km) };
};

const sonuc = { gorunum: [], akis: [], hata: [], konsol: [] };
const bekle = ms => new Promise(r => setTimeout(r, ms));
async function sayfa(w, h, tema, ek = {}) {
  const c = await b.newContext({ viewport: { width: w, height: h }, colorScheme: tema, ...ek });
  const p = await c.newPage(); p.on('pageerror', e => sonuc.hata.push(`${w} ${tema}: ${String(e).slice(0, 160)}`));
  p.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) sonuc.konsol.push(`${w} ${tema} ${p.url().split('#')[1] || ''}: ${m.text().slice(0, 140)}`); }); return [c, p];
}
const tik = async (p, sec, ms = 700) => { await p.locator(sec).first().click({ timeout: 6000 }); await p.waitForTimeout(ms); };
const yazi = async (p, t, ms = 700) => { await p.getByText(t, { exact: true }).first().click({ timeout: 6000 }); await p.waitForTimeout(ms); };

// 1 · görünüm matrisi: 375/1280 × açık/koyu × A/B/C (+ derin ekranlar)
for (const [w, h] of [[375, 812], [1280, 820]]) for (const tema of ['light', 'dark']) {
  const [c, p] = await sayfa(w, h, tema);
  for (const y of ['#a', '#a-menu', '#a-isletmeler', '#a-sistemsec', '#a-kararlar', '#a-ayarlar', '#a-cevap', '#a-daha', '#a-musteridetay', '#a-randevu', '#a-aramusteri', '#a-cikti', '#a-taslak', '#a-sistemler', '#a-robotlar', '#b', '#b-karsilama', '#b-fikir', '#b-kuruluyor', '#c', '#c-karsilama', '#c-tarama', '#c-anladim', '#c-taslaklar']) {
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
  const sira = ['Recla', 'CryptoHighway', 'Sistemler', 'Strategic Marketing', 'İşler', 'Onay', 'Aktif İşler', 'Yeni iş'].map(x => m.indexOf(x));  // ONARIM 1: Robot satırında seçili robotun adı (06:47)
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
await akis('ONARIM 1 · ?etiket=ders /app adlarını değiştirmez (ikinci seçenek yalnız /karsilastirma)', async p => {
  await p.goto(A + '?etiket=ders#a'); await p.waitForTimeout(1500); await tik(p, '[aria-label="Menüyü aç"]', 900);
  const m = await p.locator('.cekmece').innerText();
  return { ders: m.includes('Şu an çalışılanlar') || m.includes('Çıktılar'), sen: m.includes('Aktif İşler') && m.includes('İşler') };
});
await akis('ONARIM 1 · Üç İlke robotu seçilir, çekmecede adı yazar · Recla → recla.app', async p => {
  await p.goto(A + '#a-robotlar'); await p.waitForTimeout(1800); await yazi(p, 'Üç İlke robotu', 900);
  await tik(p, '.nav-dugme.geri', 900); await tik(p, '[aria-label="Menüyü aç"]', 900);
  const m = await p.locator('.cekmece').innerText();
  return { secili_ad: m.includes('Üç İlke robotu'), recla_bag: await p.locator('.cekmece a.cm-marka[href="/"]').count() };
});
await akis('ONARIM 1 · Sistemler: Sistemler · Robotlar · Araçlar + SM · AIA · BM', async p => {
  await p.goto(A + '#a-sistemler'); await p.waitForTimeout(1800);
  const t = await p.locator('.cihaz').innerText();
  return { uclu: ['Sistemler', 'Robotlar', 'Araçlar'].every(x => t.includes(x)), ana: ['Strategic Marketing', 'AI Automation', 'Business Mastery'].every(x => t.includes(x)) };
});
await akis('ONARIM 1 · müşteri detayı: 8 durum · Recla\'ya sor · Mesajlaşma', async p => {
  await p.goto(A + '#a-musteridetay'); await p.waitForTimeout(1800);
  const t = await p.locator('.cihaz').innerText();
  return { durum: await p.locator('.durum-cip').count(), sor: ['Cevap önersin', 'Araştır', 'Satış açısı', 'Risk'].filter(x => t.includes(x)).length >= 3, mesaj: t.includes('Mesajlaşma') };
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

// 3 · S8-1: /app'in 45 ekranı (liste elle değil Gezin haritasından: /prototip/serit.js harita.app) × 375/1280 × açık/koyu
//   + her ekrandaki öneri çiplerine basınca açılan kartlar: Konuşma çipleri (.oneriler .hap) · Sesle yaz örnek cümleleri
//   (tabaka "Sesle yaz" → yazma kutusuna düşer → Mesajı ilet). Görünür metin = body.innerText (cihaz + üst çubuk + şerit).
//   Her çip temiz yüklemede (about:blank → adres; /app mesajları kalıcı değil). "seçim senin" ≥1 ya da harita okunamazsa DURUR (çıkış 1).
const S8_SOZ = 'seçim senin';
const SAY = ([YASAK, SOZ]) => {
  const katla = s => String(s).replace(/\s+/g, ' ').replace(/[İIı]/g, 'i').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(), tr = s => String(s).toLocaleLowerCase('tr');
  const say = (t, y) => t.split(y).length - 1, m = document.body.innerText, mt = tr(m), mk = katla(m);
  const gor = el => { const r = el.getBoundingClientRect(); return r.width > 1 && r.height > 1; };
  const yasak = Object.fromEntries(YASAK.map(y => [y, Math.max(say(mt, tr(y)), say(mk, katla(y)))]).filter(([, v]) => v));
  const hap = [...document.querySelectorAll('.oneriler .hap')].filter(gor).map(e => e.textContent.trim());
  const ses = [...document.querySelectorAll('.tabaka')].filter(t => { const b = t.querySelector('.tabaka-bas b'); return b && b.textContent.trim() === 'Sesle yaz'; })
    .flatMap(t => [...t.querySelectorAll('.liste button.satir')].filter(gor).map(e => e.textContent.trim()));
  const kart = [...document.querySelectorAll('.eylem-kart')].filter(gor).map(e => [...e.children].filter(x => x.matches('b, span')).map(x => x.textContent.trim()).join(' · '));
  return { tr: say(mt, tr(SOZ)), katla: say(mk, katla(SOZ)), yasak, hap, ses, kart };
};
const serit = await (await fetch(new URL('/prototip/serit.js', A))).text();
const HV = /^  var V = (.+);$/m.exec(serit);
const EKRANLAR = HV ? JSON.parse(HV[1]).harita.app.flatMap(([, e]) => e) : [];
async function s8(w, h, tema) {
  const [c, p] = await sayfa(w, h, tema); const ekran = [], cip = [];
  const ac = async (id, ms) => { await p.goto('about:blank'); await p.goto(A + '#' + id, { waitUntil: 'load' }); await p.waitForTimeout(ms); };
  for (const [ad, id] of EKRANLAR) { await ac(id, /kuruluyor|taslaklar/.test(id) ? 3600 : 2400); ekran.push({ ad, id, ...await p.evaluate(SAY, [YASAK, S8_SOZ]) }); }
  for (const e of ekran) for (const [tur, liste] of [['hap', e.hap], ['ses', e.ses]]) for (let i = 0; i < liste.length; i++) {
    await ac(e.id, 2400); let yol = 'tık';  // açılış perdesi ~2 sn tıklamayı yutar (HAFIZA): ≥2,2 sn
    const hedef = tur === 'hap' ? p.locator('.oneriler .hap').nth(i) : p.locator('.tabaka:has(.tabaka-bas b:text-is("Sesle yaz")) .liste button.satir').nth(i);
    try { await hedef.click({ timeout: 5000 }); } catch { yol = 'dispatch'; await hedef.dispatchEvent('click'); }
    if (tur === 'ses') {
      await p.waitForTimeout(900); const g = p.locator('button[aria-label="Mesajı ilet"]:not([disabled]):visible').first();
      try { await g.click({ timeout: 5000 }); } catch { yol += ' + dispatch'; await g.dispatchEvent('click'); }
    }
    await p.waitForTimeout(3200);
    const o = await p.evaluate(SAY, [YASAK, S8_SOZ]); cip.push({ ekran: e.id, tur, cip: liste[i], yol, tr: o.tr, katla: o.katla, yasak: o.yasak, kart: o.kart });
  }
  await c.close();
  return { w, tema, ekran: ekran.map(({ hap, ses, kart, ...x }) => ({ ...x, cip: hap.length + ses.length })), cip };
}
sonuc.s8 = await Promise.all([[375, 812, 'light'], [375, 812, 'dark'], [1280, 820, 'light'], [1280, 820, 'dark']].map(([w, h, t]) => s8(w, h, t)));

await b.close(); srv.close();
const g = sonuc.gorunum;
const ozet = {
  gorunum: g.length, sayfa_hatasi: sonuc.hata.length,
  yasak_toplam: g.reduce((t, x) => t + Object.values(x.yasak).reduce((a, b) => a + b, 0), 0),
  yasak_yer: g.filter(x => Object.values(x.yasak).some(v => v)).map(x => x.w + ' ' + x.tema + ' ' + x.y + ' ' + JSON.stringify(Object.fromEntries(Object.entries(x.yasak).filter(([, v]) => v)))),
  moneyin_yok: [...new Set(g.filter(x => !x.moneyin).map(x => x.y))], is_adi_yok: [...new Set(g.filter(x => !x.is_adi).map(x => x.y))], konsol: sonuc.konsol,
  tasma_375: g.filter(x => x.w === 375 && x.tasma > 0).map(x => x.y + ' ' + x.tema + ' +' + x.tasma),
  ff_en_az: Math.min(...g.map(x => x.ff)), ff_0_olan: g.filter(x => x.ff === 0).map(x => x.w + ' ' + x.tema + ' ' + x.y),
  aa_dusuk: [...new Set(g.flatMap(x => x.dusuk.map(d => x.tema + ' · ' + d)))],
  ilk_ekran_sonsuz: [...new Set(g.filter(x => x.y === '#a').flatMap(x => x.sonsuz))],
  akis: sonuc.akis
};
const s8e = sonuc.s8.flatMap(v => v.ekran.map(x => ({ ...x, v: v.w + ' ' + v.tema }))), s8c = sonuc.s8.flatMap(v => v.cip.map(x => ({ ...x, v: v.w + ' ' + v.tema })));
ozet.s8 = {
  soz: S8_SOZ, harita_ekran: EKRANLAR.length, gorunum: s8e.length, cip_basma: s8c.length,
  cipler: [...new Set(s8c.map(x => x.ekran + ' › ' + x.cip))], dispatch: s8c.filter(x => x.yol !== 'tık').map(x => x.v + ' ' + x.ekran + ' › ' + x.cip + ' (' + x.yol + ')'),
  tr_toplam: s8e.reduce((t, x) => t + x.tr, 0) + s8c.reduce((t, x) => t + x.tr, 0), katla_toplam: s8e.reduce((t, x) => t + x.katla, 0) + s8c.reduce((t, x) => t + x.katla, 0),
  yer: [...s8e.filter(x => x.tr || x.katla).map(x => x.v + ' #' + x.id + ' tr ' + x.tr + ' katla ' + x.katla), ...s8c.filter(x => x.tr || x.katla).map(x => x.v + ' #' + x.ekran + ' › ' + x.cip + ' tr ' + x.tr + ' katla ' + x.katla)],
  kartlar: [...new Set(s8c.flatMap(x => x.kart))],
  obur_yasak: [...new Set([...s8e, ...s8c].flatMap(x => Object.entries(x.yasak).filter(([k]) => k !== S8_SOZ).map(([k, n]) => (x.id || x.ekran) + ' ' + k + ' ' + n)))]
};
writeFileSync(process.argv[2] || join(K, '..', 'tek-app-olcum.json'), JSON.stringify({ ozet, sonuc }, null, 1));
console.log(JSON.stringify(ozet, null, 1));
if (!EKRANLAR.length || !ozet.s8.cip_basma || ozet.s8.tr_toplam || ozet.s8.katla_toplam) {
  console.error(`DURDU · S8-1: "${S8_SOZ}" tr ${ozet.s8.tr_toplam} · katla ${ozet.s8.katla_toplam} · harita ekran ${EKRANLAR.length} · çip basma ${ozet.s8.cip_basma}`);
  process.exitCode = 1;
}
