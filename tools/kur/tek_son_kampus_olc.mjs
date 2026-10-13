// TEK SON · görünür kampüs adı sayımı (B63, şef f7181f6a: hedef 0, /app sistem hapı hariç — kullanıcının kayıtlı kararı, kural 7).
// Ad listesi tools/kur/kur_kampus.py KAMPUS'tan okunur (elle kopya yok); DIS_AD (ölçülmüş firma adı) ve alıntı (span.m-ham · q · blockquote) sayılmaz.
// Hap: /app* sayfalarında select system seçicisi (düğme/menü) içindeki metin ayrı sayılır ("hap"), hedefe girmez.
// TEK_URL=… node tools/kur/tek_son_kampus_olc.mjs <kanıt klasörü> <olcum.json>
import { createRequire } from 'node:module';
import { readFileSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const require = createRequire('/Users/thereader/.robot/node_modules/');
const { chromium } = require('playwright');
const K = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const py = readFileSync(join(K, 'tools/kur/kur_kampus.py'), 'utf8');
const tup = ad => [...(py.match(new RegExp(ad + '\\s*=\\s*\\(([\\s\\S]*?)\\)\\s*(?:#.*)?\\n')))[1].matchAll(/"([^"]+)"/g)].map(m => m[1].replace(/&amp;/g, '&'));
const KAMPUS = [...new Set(tup('KAMPUS'))], DIS = tup('DIS_AD');
const B = (process.env.TEK_URL || '').replace(/\/$/, ''); const OUT = process.argv[2];
const L = JSON.parse(readFileSync(process.argv[3], 'utf8')).sayfa.filter(r => r.http === 200).map(r => r.yol);
const b = await chromium.launch(); const sonuc = { taban: B, kampus: KAMPUS, dis: DIS, sayfa: [] }; const kuyruk = [...L];
async function isci() {
  const c = await b.newContext({ viewport: { width: 1280, height: 800 } });
  while (kuyruk.length) {
    const y = kuyruk.shift(); const p = await c.newPage(); const r = { yol: y };
    try {
      await p.goto(B + y, { waitUntil: 'load', timeout: 45000 }); await p.waitForTimeout(900);
      Object.assign(r, await p.evaluate(([KAMPUS, DIS]) => {
        const HARF = 'A-Za-zÇĞİÖŞÜçğıöşü0-9';
        const re = new RegExp('(?<![' + HARF + '])(' + KAMPUS.map(k => k.replace(/[.*+?^${}()|[\]\\&]/g, '\\$&')).join('|') + ')(?![' + HARF + '])', 'g');
        const vis = e => { for (let a = e; a; a = a.parentElement) { const s = getComputedStyle(a); if (s.display === 'none' || s.visibility === 'hidden' || +s.opacity === 0) return false; } const q = e.getBoundingClientRect(); return q.width > 0 && q.height > 0; };
        const hapMi = e => !!e.closest('[class*="hap"],[class*="sistem-sec"],[class*="sec-sistem"],[aria-label*="select system" i],[data-sistem],[class*="secici"]');
        const out = { gorunur: 0, hap: 0, alinti: 0, dis: 0, gizli: 0, baglam: [], hapBaglam: [] };
        const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
        while (w.nextNode()) { const t = w.currentNode, el = t.parentElement; if (!el || /^(SCRIPT|STYLE|NOSCRIPT|TEMPLATE)$/.test(el.tagName)) continue;
          const x = t.textContent; for (const m of x.matchAll(re)) {
            const yan = x.slice(Math.max(0, m.index - 30), m.index + m[0].length + 25).replace(/\s+/g, ' ');
            if (DIS.some(d => x.slice(m.index, m.index + d.length) === d)) { out.dis++; continue; }
            if (el.closest('span.m-ham,q,blockquote')) { out.alinti++; continue; }
            if (!vis(el)) { out.gizli++; continue; }
            if (location.pathname.startsWith('/app') && hapMi(el)) { out.hap++; if (out.hapBaglam.length < 4) out.hapBaglam.push(yan); continue; }
            out.gorunur++; if (out.baglam.length < 5) out.baglam.push(yan + ' ⟨' + el.tagName.toLowerCase() + '.' + String(el.className).slice(0, 25) + '⟩'); } }
        return out; }, [KAMPUS, DIS]));
    } catch (e) { r.hata = String(e).slice(0, 100); }
    sonuc.sayfa.push(r); await p.close();
  }
  await c.close();
}
await Promise.all([isci(), isci(), isci()]);
sonuc.sayfa.sort((a, c) => a.yol.localeCompare(c.yol));
const t = k => sonuc.sayfa.reduce((s, r) => s + (r[k] || 0), 0);
sonuc.toplam = { sayfa: sonuc.sayfa.length, hata: sonuc.sayfa.filter(r => r.hata).length, gorunur: t('gorunur'), hap: t('hap'), alinti: t('alinti'), dis: t('dis'), gizli: t('gizli') };
writeFileSync(join(OUT, 'kampus-olc.json'), JSON.stringify(sonuc, null, 1));
console.log(JSON.stringify(sonuc.toplam));
for (const r of sonuc.sayfa) if (r.hata || r.gorunur || r.hap) console.log(`${r.yol} · görünür ${r.gorunur} · hap ${r.hap} ·`, JSON.stringify(r.hata || r.baglam.concat(r.hapBaglam.map(x => 'HAP: ' + x)).slice(0, 4)));
await b.close(); process.exit(sonuc.toplam.gorunur ? 1 : 0);
