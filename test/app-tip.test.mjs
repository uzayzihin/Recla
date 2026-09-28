// /app recla.app tipi (PROTOTİP · dal prototip/app-tip) · tip testleri.
// Statik kısım her yerde koşar; tarayıcı kısmı Playwright bulunursa koşar
// (~/.robot/node_modules/playwright ya da PLAYWRIGHT_DIR), yoksa atlanır.
// Girişli ekranlar test/fixture/app-girisli.json sahte verisiyle, Supabase
// istekleri tarayıcıda yakalanarak ölçülür; ağa yazma yok.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { createRequire } from 'node:module';
import { homedir } from 'node:os';
import { join, extname, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import http from 'node:http';

const KOK = join(dirname(fileURLToPath(import.meta.url)), '..');
const APP = readFileSync(join(KOK, 'app/index.html'), 'utf8');
const TIP = (APP.match(/<style id="tip-app-css">([\s\S]*?)<\/style>/) || [])[1] || '';

test('tip katmanı en son stil bloğu', () => {
  assert.ok(TIP, 'tip-app-css yok');
  assert.equal(APP.lastIndexOf('<style'), APP.indexOf('<style id="tip-app-css">'));
});

test('kabuk: belge kayar (ekran ve akış kendi kabı değil)', () => {
  assert.match(TIP, /\.screen\{[^}]*overflow:visible/);
  assert.match(TIP, /\.rc-stream\{[^}]*overflow:visible/);
  assert.match(TIP, /html,body\{height:auto/);
  assert.match(TIP, /\.rc-comp\{position:sticky;bottom:0/);
});

test('eylem düğmeleri siyah hap, vurgu dolgusu yok', () => {
  const kural = TIP.match(/\.v2-giris \.rc-bas__giris,[^{]*\{([^}]*)\}/);
  assert.ok(kural, 'hap kuralı yok');
  assert.match(kural[1], /background:var\(--tip-pill\)/);
  assert.doesNotMatch(TIP, /background:var\(--vurgu(-dugme)?\)/);
});

test('alt gezinme yalnız standalone (ya da ?altnav=1 karşılaştırma anahtarı)', () => {
  assert.match(TIP, /html\.rc-standalone #rc-bottomnav,html\.tip-altnav #rc-bottomnav\{display:flex !important\}/);
});

// ── Tarayıcı ──────────────────────────────────────────────────────────
const PW = [process.env.PLAYWRIGHT_DIR, join(homedir(), '.robot/node_modules/')].filter(Boolean)
  .find(d => existsSync(join(d, 'playwright')));
const atla = PW ? false : 'Playwright yok';

async function ortam(fn) {
  const { chromium } = createRequire(PW)('playwright');
  const FX = JSON.parse(readFileSync(join(KOK, 'test/fixture/app-girisli.json'), 'utf8'));
  const sunucu = http.createServer((q, s) => {
    const yol = decodeURIComponent(q.url.split('?')[0]);
    let d = (yol === '/app' || yol.startsWith('/app/')) && !extname(yol) ? join(KOK, 'app/index.html') : join(KOK, yol);
    if (existsSync(d) && statSync(d).isDirectory()) d = join(d, 'index.html');
    if (!existsSync(d)) { s.writeHead(404); return s.end(); }
    s.writeHead(200, { 'content-type': extname(d) === '.js' ? 'text/javascript' : 'text/html; charset=utf-8' }); s.end(readFileSync(d));
  });
  await new Promise(r => sunucu.listen(0, '127.0.0.1', r));
  const tarayici = await chromium.launch();
  const ac = async ({ w = 375, h = 812, girisli = false, standalone = false }) => {
    const b = await tarayici.newContext({ viewport: { width: w, height: h }, serviceWorkers: 'block' });
    await b.addInitScript(({ girisli, standalone, user }) => {
      localStorage.setItem('recla.pwa_install_dismissed', '1'); localStorage.setItem('recla.install_dismissed', '1');
      if (standalone) { const a = window.matchMedia.bind(window);
        window.matchMedia = (q) => /display-mode:\s*standalone/.test(q) ? { matches: true, media: q, addListener(){}, removeListener(){}, addEventListener(){}, removeEventListener(){} } : a(q); }
      if (girisli) localStorage.setItem('sb-ksbxeauuxzcwsccfjgpc-auth-token', JSON.stringify({ access_token: 'x.eyJzdWIiOiIxIn0.x', token_type: 'bearer', expires_in: 3600, expires_at: 4102444800, refresh_token: 'x', user }));
    }, { girisli, standalone, user: FX.user });
    await b.route('https://ksbxeauuxzcwsccfjgpc.supabase.co/**', r => {
      const p = new URL(r.request().url()).pathname, tek = (r.request().headers().accept || '').includes('vnd.pgrst.object');
      const js = (x, st = 200) => r.fulfill({ status: st, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(x) });
      if (r.request().method() === 'OPTIONS') return r.fulfill({ status: 204, headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' } });
      if (!girisli) return js({}, 401);
      if (p.startsWith('/auth/v1/user')) return js(FX.user);
      if (p.startsWith('/rest/v1/owners')) return js(tek ? FX.owner : [FX.owner]);
      if (p.startsWith('/rest/v1/')) return js(tek ? null : []);
      return js({});
    });
    const s = await b.newPage(); const hatalar = []; s.on('pageerror', e => hatalar.push(e.message));
    await s.goto(`http://127.0.0.1:${sunucu.address().port}/app`); await s.waitForTimeout(3500);
    return { s, b, hatalar };
  };
  try { await fn(ac); } finally { await tarayici.close(); sunucu.close(); }
}

test('tarayıcı: 375 girişsiz belge kayar, .screen overflow hidden 0, taşma 0', { skip: atla }, async () => {
  await ortam(async (ac) => {
    const { s, b, hatalar } = await ac({});
    const o = await s.evaluate(() => ({ kay: document.scrollingElement.scrollHeight, kap: document.scrollingElement.clientHeight,
      gizli: [...document.querySelectorAll('.screen')].filter(e => getComputedStyle(e).overflowY === 'hidden').length,
      sw: document.documentElement.scrollWidth, W: innerWidth }));
    assert.ok(o.kay > o.kap, `belge kaymıyor ${o.kay}/${o.kap}`);
    assert.equal(o.gizli, 0); assert.equal(o.sw, o.W); assert.deepEqual(hatalar, []);
    await b.close();
  });
});

test('tarayıcı: alt gezinme dört koşul (yalnız standalone görünür)', { skip: atla }, async () => {
  await ortam(async (ac) => {
    for (const [girisli, standalone] of [[false, false], [true, false], [false, true], [true, true]]) {
      const { s, b } = await ac({ girisli, standalone });
      const g = await s.evaluate(() => getComputedStyle(document.getElementById('rc-bottomnav')).display);
      assert.equal(g, standalone ? 'flex' : 'none', `girişli=${girisli} standalone=${standalone}`);
      await b.close();
    }
  });
});

test('tarayıcı: akış kaydırma köprüsü (stream.scrollTop = scrollHeight → belge en altta)', { skip: atla }, async () => {
  await ortam(async (ac) => {
    const { s, b } = await ac({ girisli: true });
    const o = await s.evaluate(async () => {
      const st = document.getElementById('rc-stream');
      for (let i = 0; i < 30; i++) { const d = document.createElement('div'); d.style.height = '60px'; st.appendChild(d); }
      let olay = 0; st.addEventListener('scroll', () => olay++);
      st.scrollTop = st.scrollHeight; await new Promise(r => setTimeout(r, 300));
      const se = document.scrollingElement;
      return { alt: se.scrollHeight - se.scrollTop - se.clientHeight, olay, esit: st.scrollTop === se.scrollTop };
    });
    assert.ok(o.alt < 2, `belge en altta değil (${o.alt})`); assert.ok(o.olay > 0, 'scroll olayı akışa gelmedi'); assert.ok(o.esit);
    await b.close();
  });
});
