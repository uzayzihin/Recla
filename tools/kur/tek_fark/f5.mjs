// F5 kapısı (T18 "musteri demicez"): /app'in bütün ekranlarında (serit haritasındaki A·B·C ekranları, 375 + 1280) görünen yazı, placeholder,
// aria-label, title, alt ve Recla Beyni bant durum satırında "müşteri" 0 · app/index.html dosyasında "müşteri" 0 · yerine gelen kelimeler görünür
// (Adaylar · iş ortağı). Kırmızı örnek: TEK_KOK=kirmizi (e6f6ef3e) → durmalı.
import { chromium, sunucu, K } from './srv.mjs';
import { readFileSync } from 'node:fs';
// onarım turu 1 (denetçi B12): desen Türkçe büyük/küçük harf ve aksansız (MÜŞTERİ · Müşteri · musteri); dokunma sonrası ekranlar fd.mjs'te
const katla = t => t.replace(/İ/g, 'i').replace(/I/g, 'ı').toLocaleLowerCase('tr');
const DESEN = /m[üu][şs]t(?:er[iı]|(?![a-zçğıöşü]))/;  // onarım 2 (C3): kesik kök "müşt" de
const dosya = (katla(readFileSync(K + '/app/index.html', 'utf8')).match(/müşter[iı]/g) || []).length;  // dosyada aksansız "musteri" kod adıdır (db.musteri · #a-musteri), sayılmaz
const ser = readFileSync(K + '/prototip/serit.js', 'utf8');
const ekran = [...new Set(['', ...[...ser.matchAll(/\["[^"]+","([abc](?:-[a-z0-9]+)*)"\]/g)].map(m => m[1])])];
const { srv, U } = await sunucu(); const b = await chromium.launch(); let kotu = 0; const bul = []; let adaylar = 0, ortak = 0;
for (const w of [375, 1280]) {
  const p = await b.newPage({ viewport: { width: w, height: 812 } });
  for (const e of ekran) {
    await p.goto('about:blank'); await p.goto(U + '/app' + (e ? '#' + e : '')); await p.waitForTimeout(1500);
    const r = await p.evaluate(() => { const t = [document.body.innerText];
      for (const x of document.querySelectorAll('[placeholder],[aria-label],[title],[alt]')) t.push(x.getAttribute('placeholder') || '', x.getAttribute('aria-label') || '', x.getAttribute('title') || '', x.getAttribute('alt') || '');
      for (const x of document.querySelectorAll('[data-durum],.bb-durum,[class*="durum"]')) t.push(x.textContent || '');
      const s = t.join('\n'); return { s, a: /Aday/.test(s), o: /iş ortağı/.test(s) }; });
    r.m = katla(r.s).split('\n').filter(x => DESEN.test(x)).slice(0, 4).map(x => x.trim().slice(0, 60));
    if (r.a) adaylar++; if (r.o) ortak++;
    if (r.m.length) { kotu++; bul.push(`${w} #${e || '(açılış)'}: ${r.m.join(' | ')}`); }
  }
  await p.close();
}
await b.close(); srv.close();
console.log(`ekran ${ekran.length} × 2 · "müşteri" görünen ekran ${kotu} · dosyada ${dosya} · "Aday" geçen ekran ${adaylar} · "iş ortağı" geçen ekran ${ortak}`);
for (const x of bul.slice(0, 12)) console.log('✗', x);
const hata = kotu + dosya + (adaylar ? 0 : 1) + (ortak ? 0 : 1);
console.log(hata ? `kötü ${hata}` : 'F5 ✓'); process.exit(hata ? 1 : 0);
