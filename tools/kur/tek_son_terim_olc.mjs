// TEK SON · görünür metin ölçümü: "Run Keyboard" geçen her yer "The Run Keyboard" mı · iç terim (kur_kelime IC_TERIM_KALAN) 0 mı.
// TEK_URL=https://…vercel.app node tools/kur/tek_son_terim_olc.mjs <kanıt klasörü> <sayfa listesi olcum.json>
// İki katman: innerText (ekranda görünen) + DOM metni (gizli menü/çekmece dahil; script/style/noscript hariç).
import { createRequire } from 'node:module';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
const require = createRequire('/Users/thereader/.robot/node_modules/');
const { chromium } = require('playwright');
const B = (process.env.TEK_URL || '').replace(/\/$/, ''); if (!B) process.exit(2);
const OUT = process.argv[2]; const L = JSON.parse(readFileSync(process.argv[3], 'utf8')).sayfa.map(r => r.yol);
// kur_kelime.py:124 IC_TERIM_KALAN birebir (JS sözdizimi)
const IC = /(?<![A-Za-zÇĞİÖŞÜçğıöşü])(?:(?:[Ff]iş(?:i|ler|in|e|te|ten|iyle|leri|lerini|ini)?|[Bb]aşsız)(?![a-zçğıöşü])|[İi]şçi oturum|[Ee]ylem defter)/g;
// kur_kelime deseni 'Fişteki' gibi ek zincirini kaçırır (kırmızı örnek 5/6): geniş gövde araması ayrıca sayılır, bağlamıyla elle okunur
const GOVDE = /(?<![A-Za-zÇĞİÖŞÜçğıöşü])[Ff]iş(?!ek|e?k[a-zçğıöşü])|(?<![A-Za-zÇĞİÖŞÜçğıöşü])FİŞ/g;
const IC_SAYI = /(?<![0-9])(\d+) fiş(?![a-zçğıöşü])/g;
const PROTO = /prototip/gi, UCRETSIZ = /ilk\s+(?:vaka|proje|iş)(?:si)?\s+ücretsiz|first (?:case|project) (?:is )?free/gi;
const RK = /run\s+keyboard/gi, THE = /The Run Keyboard/g, ESKI_AD = /Koşu klavyesi/gi;
const b = await chromium.launch(); const sonuc = { taban: B, sayfa: [] };
const kuyruk = [...L];
async function isci() {
  const c = await b.newContext({ viewport: { width: 1280, height: 800 } });
  while (kuyruk.length) {
    const y = kuyruk.shift(); const p = await c.newPage();
    try {
      await p.goto(B + y, { waitUntil: 'load', timeout: 45000 }); await p.waitForTimeout(1000);
      const [gor, dom] = await p.evaluate(() => { const k = document.body.cloneNode(true); k.querySelectorAll('script,style,noscript,template').forEach(e => e.remove());
        return [document.body.innerText, k.textContent]; });
      const say = (t, r) => [...t.matchAll(r)];
      const r = { yol: y };
      for (const [ad, t] of [['gor', gor], ['dom', dom]]) {
        const rk = say(t, RK), th = say(t, THE);
        const yanlis = rk.filter(m => t.slice(Math.max(0, m.index - 4), m.index) !== 'The ' || m[0] !== 'Run Keyboard').map(m => t.slice(Math.max(0, m.index - 25), m.index + 20).replace(/\s+/g, ' '));
        const ic = say(t, IC).map(m => t.slice(Math.max(0, m.index - 30), m.index + 25).replace(/\s+/g, ' '));
        const gv = say(t, GOVDE).map(m => t.slice(Math.max(0, m.index - 30), m.index + 25).replace(/\s+/g, ' '));
        const pr = say(t, PROTO).map(m => t.slice(Math.max(0, m.index - 20), m.index + 30).replace(/\s+/g, ' '));
        r[ad] = { proto: pr.length, pr: pr.slice(0, 3), ucretsiz: say(t, UCRETSIZ).length, govde: gv.length, gv: gv.slice(0, 5), runKeyboard: rk.length, the: th.length, yanlis, eskiAd: say(t, ESKI_AD).length, icTerim: ic.length + say(t, IC_SAYI).length, ic: ic.slice(0, 5) };
      }
      sonuc.sayfa.push(r);
    } catch (e) { sonuc.sayfa.push({ yol: y, hata: String(e).slice(0, 120) }); }
    await p.close();
  }
  await c.close();
}
await Promise.all([isci(), isci(), isci()]);
sonuc.sayfa.sort((a, c) => a.yol.localeCompare(c.yol));
const t = k => sonuc.sayfa.reduce((s, r) => s + (r.gor ? (k === 'yanlis' ? r.gor.yanlis.length + r.dom.yanlis.length : r.gor[k] + r.dom[k]) : 0), 0);
sonuc.toplam = { sayfa: sonuc.sayfa.length, hata: sonuc.sayfa.filter(r => r.hata).length,
  runKeyboardGor: sonuc.sayfa.reduce((s, r) => s + (r.gor?.runKeyboard || 0), 0), runKeyboardDom: sonuc.sayfa.reduce((s, r) => s + (r.dom?.runKeyboard || 0), 0),
  yanlisGor: sonuc.sayfa.reduce((s, r) => s + (r.gor?.yanlis.length || 0), 0), yanlisDom: sonuc.sayfa.reduce((s, r) => s + (r.dom?.yanlis.length || 0), 0),
  eskiAdDom: sonuc.sayfa.reduce((s, r) => s + (r.dom?.eskiAd || 0), 0),
  icGor: sonuc.sayfa.reduce((s, r) => s + (r.gor?.icTerim || 0), 0), icDom: sonuc.sayfa.reduce((s, r) => s + (r.dom?.icTerim || 0), 0), govdeDom: sonuc.sayfa.reduce((s, r) => s + (r.dom?.govde || 0), 0),
  protoGor: sonuc.sayfa.reduce((s, r) => s + (r.gor?.proto || 0), 0), ucretsizDom: sonuc.sayfa.reduce((s, r) => s + (r.dom?.ucretsiz || 0), 0) };
writeFileSync(join(OUT, 'terim-olc.json'), JSON.stringify(sonuc, null, 1));
console.log(JSON.stringify(sonuc.toplam));
for (const r of sonuc.sayfa) if (r.hata || r.dom?.yanlis.length || r.dom?.icTerim || r.dom?.eskiAd || r.dom?.govde || r.gor?.proto || r.dom?.ucretsiz) console.log(r.yol, JSON.stringify(r.hata || { yanlis: r.dom.yanlis.slice(0, 3), ic: r.dom.ic.slice(0, 3), eskiAd: r.dom.eskiAd, proto: r.gor.proto, pr: r.gor.pr, ucretsiz: r.dom.ucretsiz, govde: r.dom.gv.slice(0, 3), gorYanlis: r.gor.yanlis.length, gorIc: r.gor.icTerim }));
await b.close();
