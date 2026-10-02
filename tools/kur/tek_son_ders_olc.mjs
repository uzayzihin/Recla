// TEK SON · görünür "ders" sayımı (şef [87765c] 3 Eki: görünür "ders" 0, yerine "Kaynak İzi"). Sayfa başına, ekleriyle.
// Gövde araması (CLAUDE.md §1: Türkçe'de \b yok): önünde harf olmayan "ders"/"DERS" + ekler (dersi · dersleri · derslerinden · dersten …).
// "orders" · "leaders" · "founders" gibi İngilizce sözcükler önündeki harf yüzünden sayılmaz.
// Katman: görünür (innerText, 375 ve 1280 ayrı) + DOM metni (gizli menü/ayrıntı dahil; script/style hariç).
// TEK_URL=… node tools/kur/tek_son_ders_olc.mjs <kanıt klasörü> <olcum.json>
import { createRequire } from 'node:module';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
const require = createRequire('/Users/thereader/.robot/node_modules/');
const { chromium } = require('playwright');
export const DERS = /(?<![A-Za-zÇĞİÖŞÜçğıöşü])(?:[Dd]ers|DERS)[A-Za-zÇĞİÖŞÜçğıöşü]*/g;
const B = (process.env.TEK_URL || '').replace(/\/$/, ''); if (!B) process.exit(2);
const OUT = process.argv[2]; const L = JSON.parse(readFileSync(process.argv[3], 'utf8')).sayfa.filter(r => r.http === 200).map(r => r.yol);
const b = await chromium.launch(); const sonuc = { taban: B, sayfa: [] }; const kuyruk = [...L];
const bag = (t, m) => t.slice(Math.max(0, m.index - 35), m.index + 30).replace(/\s+/g, ' ');
async function isci() {
  const c375 = await b.newContext({ viewport: { width: 375, height: 812 } }), c1280 = await b.newContext({ viewport: { width: 1280, height: 800 } });
  while (kuyruk.length) {
    const y = kuyruk.shift(); const r = { yol: y };
    for (const [ad, c] of [['375', c375], ['1280', c1280]]) {
      const p = await c.newPage();
      try {
        await p.goto(B + y, { waitUntil: 'load', timeout: 45000 }); await p.waitForTimeout(900);
        const [gor, dom] = await p.evaluate(() => { const k = document.body.cloneNode(true); k.querySelectorAll('script,style,noscript,template').forEach(e => e.remove()); return [document.body.innerText, k.textContent]; });
        const g = [...gor.matchAll(DERS)]; r['gor' + ad] = g.length; r['gorBaglam' + ad] = g.slice(0, 6).map(m => bag(gor, m));
        if (ad === '1280') { const d = [...dom.matchAll(DERS)]; r.dom = d.length; r.domBaglam = d.slice(0, 6).map(m => bag(dom, m)); r.kaynakIzi = (gor.match(/Kaynak İzi/g) || []).length; }
      } catch (e) { r.hata = String(e).slice(0, 100); }
      await p.close();
    }
    sonuc.sayfa.push(r);
  }
  await c375.close(); await c1280.close();
}
await Promise.all([isci(), isci(), isci()]);
sonuc.sayfa.sort((a, c) => a.yol.localeCompare(c.yol));
const top = k => sonuc.sayfa.reduce((s, r) => s + (r[k] || 0), 0);
sonuc.toplam = { sayfa: sonuc.sayfa.length, hata: sonuc.sayfa.filter(r => r.hata).length, gor375: top('gor375'), gor1280: top('gor1280'), dom: top('dom'),
  sayfaGor: sonuc.sayfa.filter(r => r.gor375 || r.gor1280).length, kaynakIzi: top('kaynakIzi') };
writeFileSync(join(OUT, 'ders-olc.json'), JSON.stringify(sonuc, null, 1));
console.log(JSON.stringify(sonuc.toplam));
for (const r of sonuc.sayfa) if (r.hata || r.gor375 || r.gor1280 || r.dom) console.log(`${r.yol} · görünür ${r.gor375}/${r.gor1280} · DOM ${r.dom} ·`, JSON.stringify(r.hata || (r.gorBaglam1280.length ? r.gorBaglam1280 : r.domBaglam).slice(0, 3)));
await b.close();
process.exit(sonuc.toplam.gor375 + sonuc.toplam.gor1280 ? 1 : 0);
