// Erişilebilirlik kapısı (tek prototip · klavye, dokunma, odak, kontrast). Tarayıcıda ölçer; 375 ve 1280, açık tema.
//   K1  açık temada --pil (#34C759) yazı rengi 0 · #C85A3A / #E07A57 yalnız büyük yazıda (≥24 px ya da ≥18,66 px kalın)
//   X1  /app kapalı çekmece Tab odağı almaz (aria-hidden ya da görünmez ata altındaki odak 0)
//   X2  /app 375 menü açılınca odak çekmecenin ilk öğesinde, Tab çekmecede kalır; Esc ile kapanınca odak açan düğmede
//   X3  /app dokunma alanı ≥ 44×44 (görünen öğe + ::before alanı, elementFromPoint taramasıyla)
//   X4/X5 odak alan öğelerin yüzeyini başka odak alan öğe örtmez (5 nokta)
//   X6  Tab ile odaklanan öğeyi sabit/yapışkan katman örtmez
//   X7  code.k odakta görünür çerçeve alır (outline ≥ 2 px ya da gölge)
//   X8  üst çubukta Tab sırası ekrandaki soldan sağa sırayla aynı
//   X9  yatay kayan bölge: tabindex="0" + role="region" + aria-label
// Kırmızı örnek: TEK_KOK=<onarım öncesi ağaç> node tools/kur/tek_fark/erisim.mjs → X1 X2 X3 X4 X5 X6 X7 X8 X9 bulunmalı;
//   --kirmizi-renk → sayfaya küçük --pil ve #C85A3A yazı eklenir, K1 bulmalı.
import { chromium, sunucu } from './srv.mjs';
const SAYFA = process.env.SAYFA ? process.env.SAYFA.split(',') : ['/', '/robots', '/yatirimci', '/hakkimizda', '/vaka', '/geo', '/cevaplar', '/beyin', '/iletisim'];
const KR = process.argv.includes('--kirmizi-renk');
const { srv, U } = await sunucu(); const b = await chromium.launch(); const bul = []; const say = {};
const bilgi = [];
const ekle = (k, t) => { say[k] = (say[k] || 0) + 1; if (say[k] <= (process.env.HEPSI ? 1e6 : 6)) bul.push(`${k} · ${t}`); };

const renkOlc = (kr) => {
  if (kr) { const p = document.createElement('p'); p.innerHTML = '<span style="color:var(--pil,#34C759);font-size:13px">kırmızı pil</span> <span style="color:#C85A3A;font-size:13px">kırmızı vurgu</span>'; document.body.prepend(p); }
  const o = [];
  for (const e of document.querySelectorAll('body *')) {
    if (![...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())) continue;
    const r = e.getBoundingClientRect(); if (r.width < 1 || r.height < 1) continue;
    const cs = getComputedStyle(e); if (cs.visibility === 'hidden' || +cs.opacity === 0) continue;
    const c = cs.color.replace(/\s/g, ''); const fs = parseFloat(cs.fontSize), fw = +cs.fontWeight || 400;
    const buyuk = fs >= 24 || (fs >= 18.66 && fw >= 700);
    if (/^rgba?\(52,199,89/.test(c)) o.push(`--pil yazı ${e.tagName.toLowerCase()}.${String(e.className).split(' ')[0]} "${e.textContent.trim().slice(0, 24)}" ${fs}px`);
    else if (/^rgba?\((200,90,58|224,122,87)/.test(c) && !buyuk) o.push(`vurgu küçük yazı ${e.tagName.toLowerCase()}.${String(e.className).split(' ')[0]} "${e.textContent.trim().slice(0, 24)}" ${fs}px`);
  }
  return o;
};

// odak alan öğe: Tab ile gezilir, her adımda ölçülür
async function tabGez(p, n, olc) {
  await p.evaluate(() => { document.activeElement && document.activeElement.blur(); window.scrollTo(0, 0); });
  await p.mouse.click(1, 1).catch(() => {});
  await p.evaluate(() => { document.activeElement && document.activeElement.blur(); });
  const o = [];
  for (let i = 0; i < n; i++) { await p.keyboard.press('Tab'); await p.waitForTimeout(40); const r = await p.evaluate(olc, i); if (r === 'SON') break; if (r) o.push(r); }
  return o;
}
const adOf = `(e)=>e?(e.tagName.toLowerCase()+(e.className&&typeof e.className==='string'?'.'+e.className.trim().split(/\\s+/)[0]:'')+' "'+((e.getAttribute('aria-label')||e.textContent||'').trim().slice(0,22))+'"'):'-'`;

for (const w of [375, 1280]) {
  const ctx = await b.newContext({ viewport: { width: w, height: 812 }, colorScheme: 'light' }); const p = await ctx.newPage();
  for (const y of [...SAYFA, '/app']) {
    await p.goto(U + y, { waitUntil: 'load' }); await p.waitForTimeout(y === '/app' ? 1500 : 700);
    for (const t of await p.evaluate(renkOlc, KR)) ekle('K1', `${y} ${w}: ${t}`);
    if (y === '/app') continue;
    // X4/X5 · örtüşme
    const ort = await p.evaluate(`(()=>{const ad=${adOf};const f=[...document.querySelectorAll('a[href],button,[tabindex]:not([tabindex="-1"]),input,select,textarea,summary')].filter(e=>{const r=e.getBoundingClientRect();const cs=getComputedStyle(e);return r.width>2&&r.height>2&&cs.visibility!=='hidden'&&!e.closest('[aria-hidden="true"],[inert],.menu-panel:not(.acik)')&&e.getClientRects().length===1});const o=[];
      for(const e of f){e.scrollIntoView({block:'center'});const r0=e.getBoundingClientRect();const pc=getComputedStyle(e);const kc=e.matches('code.k[role=button]');const r={left:r0.left,width:r0.width,top:r0.top+(kc?parseFloat(pc.paddingTop):0),bottom:r0.bottom-(kc?parseFloat(pc.paddingBottom):0)};r.height=r.bottom-r.top;if(r.top<0||r.bottom>innerHeight)continue;
        for(const [fx,fy] of [[.5,.5],[.2,.5],[.8,.5],[.5,.2],[.5,.8]]){const x=r.left+r.width*fx,y=r.top+r.height*fy;const h=document.elementFromPoint(x,y);if(!h||e.contains(h)||h.contains(e))continue;
          const k=h.closest('a[href],button,[tabindex]:not([tabindex="-1"]),input,select,textarea,summary');if(k&&k!==e&&!k.contains(e)&&!e.contains(k)){o.push(ad(e)+' ← '+ad(k));break;}}}
      window.scrollTo(0,0);return o;})()`);
    // X4: ana sayfa ad satırı · robot şeridi · Recla Beyni üst bağlantısı · X5: kayıt bağlantısı. Öteki satır içi çakışmalar (kaynak izi çipi ↔ komşu satır) bilgi olarak sayılır.
    const adlar = new Set(await p.evaluate(`(()=>{const ad=${adOf};return [...document.querySelectorAll('nav.pb2-adlar a')].map(ad);})()`));
    for (const t of ort) { const s = t.split(' ← ')[0]; if (adlar.has(s) || /^a "(robotlar|sistemler|araçlar)"/.test(t) || /pb2-satir-bag|Recla Beyni|a\.hep/.test(t)) ekle('X4', `${y} ${w}: ${t}`);
      else if (/kayıt|kaydı|hareket|Günlüğü/i.test(s) && !s.startsWith('code.k')) ekle('X5', `${y} ${w}: ${t}`); else bilgi.push(`${y} ${w}: ${t}`); }
    // X9 · kayan bölge
    const kay = await p.evaluate(`(()=>{const ad=${adOf};return [...document.querySelectorAll('body *')].filter(e=>{const cs=getComputedStyle(e);return /auto|scroll/.test(cs.overflowX)&&e.scrollWidth>e.clientWidth+2&&e.clientWidth>0&&e.getClientRects().length&&cs.visibility!=='hidden'&&!e.closest('[aria-hidden="true"],.menu-panel:not(.acik)')})
      .filter(e=>!(e.getAttribute('tabindex')==='0'&&e.getAttribute('role')==='region'&&(e.getAttribute('aria-label')||e.getAttribute('aria-labelledby'))&&e.closest('main,section,article,div')!==null)).map(ad);})()`);
    for (const t of kay) ekle('X9', `${y} ${w}: ${t}`);
    // Tab gezisi: X6 örtülme · X7 code.k çerçeve · X8 üst çubuk sırası
    const ilk = [];
    const tg = await tabGez(p, 70, new Function('i', `const ad=${adOf};const e=document.activeElement;if(!e||e===document.body)return i>3?'SON':null;
      const r=e.getBoundingClientRect();const o=[];
      if(i<4){const h=e.closest('header');window.__ilk=window.__ilk||[];if(h)window.__ilk.push([r.left,r.top,ad(e)]);}
      for(const s of document.querySelectorAll('body *')){const cs=getComputedStyle(s);if(cs.position!=='fixed'&&cs.position!=='sticky')continue;if(s.contains(e)||cs.visibility==='hidden'||+cs.opacity===0||s.closest('[aria-hidden="true"]'))continue;
        const q=s.getBoundingClientRect();if(q.width<1||q.height<1)continue;const ix=Math.min(r.right,q.right)-Math.max(r.left,q.left),iy=Math.min(r.bottom,q.bottom)-Math.max(r.top,q.top);
        if(ix>2&&iy>2&&ix*iy>0.25*r.width*r.height){const h=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);if(h&&s.contains(h)){o.push('X6 '+ad(e)+' ⟂ '+ad(s));break;}}}
      if(e.matches('code.k')){const cs=getComputedStyle(e);if(!((cs.outlineStyle!=='none'&&parseFloat(cs.outlineWidth)>=2)||cs.boxShadow!=='none'))o.push('X7 '+ad(e)+' odak çerçevesi yok');}
      return o.join(' | ')||null;`));
    for (const t of tg) for (const k of t.split(' | ')) ekle(k.slice(0, 2), `${y} ${w}: ${k.slice(3)}`);
    const il = await p.evaluate(() => window.__ilk || []);
    for (let i = 1; i < il.length; i++) if (Math.abs(il[i][1] - il[i - 1][1]) < 20 && il[i][0] < il[i - 1][0] - 4) { ekle('X8', `${y} ${w}: ${il[i - 1][2]} → ${il[i][2]} (ekranda solda)`); break; }
  }
  // ── /app ──
  await p.goto(U + '/app'); await p.waitForTimeout(1600);
  const x1 = await tabGez(p, 40, new Function('i', `const ad=${adOf};const e=document.activeElement;if(!e||e===document.body)return null;
    if(e.closest('[aria-hidden="true"]'))return 'gizli ata altında: '+ad(e);
    const r=e.getBoundingClientRect();let v=e;while(v&&v!==document.body){const cs=getComputedStyle(v);if(+cs.opacity===0||cs.visibility==='hidden')return 'görünmez: '+ad(e);v=v.parentElement;}
    return null;`));
  for (const t of x1) ekle('X1', `/app ${w}: ${t}`);
  // X3 · dokunma alanı (görünen ekran + açık çekmece)
  const hedef = async (yer) => (await p.evaluate(`(()=>{const ad=${adOf};const o=[];
    const f=[...document.querySelectorAll('#kok a[href],#kok button,#kok [role="button"],#kok [role="switch"],#kok input:not([type="hidden"])')].filter(e=>{const r=e.getBoundingClientRect();if(r.width<2||r.height<2||r.bottom<0||r.top>innerHeight||r.right<0||r.left>innerWidth)return false;
      let v=e;while(v&&v!==document.body){const cs=getComputedStyle(v);if(+cs.opacity===0||cs.visibility==='hidden'||v.getAttribute('aria-hidden')==='true')return false;v=v.parentElement;}return true;});
    for(const e of f){const r=e.getBoundingClientRect();if(r.width>=44&&r.height>=44)continue;const cx=r.left+r.width/2,cy=r.top+r.height/2;
      const ic=(x,y)=>{const h=document.elementFromPoint(x,y);return h&&(h===e||e.contains(h));};if(!ic(cx,cy))continue;
      let u=0,a=0,s=0,g=0;while(u<40&&ic(cx,cy-u-1))u++;while(a<40&&ic(cx,cy+a+1))a++;while(s<40&&ic(cx-s-1,cy))s++;while(g<40&&ic(cx+g+1,cy))g++;
      const H=u+a+1,W=s+g+1;if(H<44||W<44)o.push(ad(e)+' '+W+'×'+H);}return o;})()`)).forEach(t => ekle('X3', `/app ${w} ${yer}: ${t}`));
  await hedef('açılış');
  // X2 · menü aç
  const ac = p.locator('button[aria-label="Menüyü aç"]:visible').first();
  if (await ac.count()) {
    await ac.focus(); await p.keyboard.press('Enter'); await p.waitForTimeout(700);
    await hedef('çekmece');
    const ic = await p.evaluate(() => { const a = document.querySelector('aside.cekmece'); return !!(a && a.contains(document.activeElement)); });
    if (w === 375 && !ic) ekle('X2', `/app ${w}: menü açılınca odak çekmecede değil`);
    if (w === 375) { let dis = 0; for (let i = 0; i < 8; i++) { await p.keyboard.press('Tab'); await p.waitForTimeout(30); if (!(await p.evaluate(() => { const a = document.querySelector('aside.cekmece'); return !!(a && a.contains(document.activeElement)); }))) dis++; }
      if (dis) ekle('X2', `/app ${w}: açık menüde 8 Tab'ın ${dis}'i çekmece dışında`); }
    await p.keyboard.press('Escape'); await p.waitForTimeout(600);
    const kap = await p.evaluate(() => ({ gizli: document.querySelector('aside.cekmece')?.getAttribute('aria-hidden'), ad: document.activeElement?.getAttribute('aria-label') }));
    if (w === 375 && kap.gizli === 'true' && kap.ad !== 'Menüyü aç') ekle('X2', `/app ${w}: kapanınca odak açan düğmeye dönmedi (${kap.ad})`);
    if (w === 375 && kap.gizli !== 'true') ekle('X2', `/app ${w}: Esc çekmeceyi kapatmadı`);
  } else ekle('X2', `/app ${w}: menü düğmesi yok (ölçüm kör)`);
  await ctx.close();
}
await b.close(); srv.close();
const top = Object.values(say).reduce((a, c) => a + c, 0);
console.log(bul.join('\n'));
if (process.env.HEPSI) console.log(bilgi.map(x => 'bilgi · ' + x).join('\n'));
console.log(`erisim: ${top ? 'KIRMIZI' : 'YEŞİL'} · ${Object.entries(say).map(([k, v]) => k + '=' + v).join(' ') || 'bulgu 0'} · ${SAYFA.length + 1} sayfa × 375/1280 · bilgi (satır içi çip↔komşu satır çakışması, kapı dışı) ${bilgi.length}`);
process.exit(top ? 1 : 0);
