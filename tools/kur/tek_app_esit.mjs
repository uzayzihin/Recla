// S14-2 (SONUC S14 · ████ "yan yana işlev eşitliği" · dogrula:app-kullanici:3[10]) · korunan 4 mevcut /app ekranı: canlı /app ↔ P/app,
// AYNI tıklama dizisi iki tarafta. YALNIZ PROTOTİP ölçümü; canlıya yazma 0.
//   E1 karşılama "Yusuf, CryptoHighway için bugün ne yapalım?" (+ Başlangıç adımları, yazma kutusu)
//   E2 mesaj geri bildirimi (Kopyala · beğen · beğenme · Yeniden · Kısalt · Daha agresif · Somutlaştır)
//   E3 robot kartı Adımlar / Kurallar (Strategic Marketing · AI Automation · Business Mastery)
//   E4 müşteri detayı 8 durum + Recla'ya sor
// Canlı = https://recla.app/app, SALT OKUMA: sayfa ve etkileşimde istenen her aynı-köken dosya GET ile çekilir; sha256'sı origin/main arşiviyle
//   aynıysa etkileşim o baytlarla 127.0.0.1'de koşar (girişli ekranlar sahte oturumla). Supabase'e giden her istek yerelde karşılanır
//   (canlı veritabanına istek 0); Google ve öteki dış adresler kesilir ve kaydedilir; yalnız esm.sh (supabase-js) ve Google Fonts GET geçer.
// P = bu ağaç (TEK_KOK başka ağaç: kırmızı örnek) ya da TEK_URL (önizleme).
// Ölçüt: 375 ve 1280 · her adımda sonuç imzası (açılan ekran/kart · giden metin · yeni robot cevabı · bildirim · soru penceresi · seçili öğe ·
//   değişen metin) iki tarafta aynı ya da farkın gerekçesi GEREKCE'de yazılı; ölçülemeyen (kör) 0. Gerekçesiz fark ya da kör varsa çıkış 1.
// Karşılaştırmada emoji/simge (⧉ ↺ ⓱ ✚ 🎯 👍 ✉ 🔬 💡 🚫 🔁 ↩ 📋 ○ › ✓ …) silinir: canlı emojili, P simgeli (S3 Claude iPhone); metin aynı olmalı.
// node tools/kur/tek_app_esit.mjs [çıktı.json] · env: TEK_URL · TEK_KOK · CANLI_KOK (hazır origin/main arşivi) · GENISLIK=375,1280 · ADIM=E2
import { createRequire } from 'node:module';
import http from 'node:http';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, existsSync, statSync, mkdtempSync } from 'node:fs';
import { join, dirname, extname } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { execSync } from 'node:child_process';
const require = createRequire('/Users/thereader/.robot/node_modules/');
const { chromium } = require('playwright');
const K = process.env.TEK_KOK || join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const REPO = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const CIKTI = process.argv[2] || null;
const GEN = (process.env.GENISLIK || '375,1280').split(',').map(Number);
const SADECE = process.env.ADIM ? new Set(process.env.ADIM.split(',')) : null;
const sha = b => createHash('sha256').update(b).digest('hex');
const SAAT = () => new Date().toLocaleString('tr-TR', { timeZone: 'Europe/Istanbul', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
const bekle = ms => new Promise(r => setTimeout(r, ms));

// ── canlı: GET + origin/main arşivi ──
const CANLI = 'https://recla.app';
const canliGet = async yol => { const r = await fetch(CANLI + yol, { redirect: 'follow' }); return { st: r.status, b: Buffer.from(await r.arrayBuffer()) }; };
let MAIN = process.env.CANLI_KOK;
const mainSha = execSync(`git -C "${REPO}" rev-parse --short origin/main`).toString().trim();
if (!MAIN) { MAIN = mkdtempSync(join(tmpdir(), 'esit-main-')); execSync(`git -C "${REPO}" archive origin/main | tar -x -C "${MAIN}"`); }
const canliApp = await canliGet('/app');
const kunye = { olcum: SAAT(), canli_app_sha: sha(canliApp.b).slice(0, 12), main: mainSha, main_app_sha: sha(readFileSync(join(MAIN, 'app/index.html'))).slice(0, 12) };
kunye.canli_esit_main = kunye.canli_app_sha === kunye.main_app_sha;
if (!kunye.canli_esit_main) { console.error(`KÖR: canlı /app (${kunye.canli_app_sha}) ≠ origin/main ${mainSha} app/index.html (${kunye.main_app_sha}). git fetch origin main, sonra yeniden.`); process.exit(1); }

// ── yerel sunucular ──
const TUR = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.webp': 'image/webp', '.ico': 'image/x-icon' };
const istenen = new Set();
const sunucu = (kok, kayit) => http.createServer((q, s) => {
  let yol = decodeURIComponent(q.url.split('?')[0].split('#')[0]);
  if (kayit) istenen.add(yol);
  if (yol === '/app' || (yol.startsWith('/app/') && !extname(yol))) yol = '/app/index.html';
  const d = join(kok, yol), aday = [d, d + '.html', join(d, 'index.html')].find(x => existsSync(x) && statSync(x).isFile());
  if (!aday) { s.writeHead(404, { 'content-type': 'text/plain' }); return s.end('404'); }
  s.writeHead(200, { 'content-type': TUR[extname(aday)] || 'application/octet-stream' }); s.end(readFileSync(aday));
});
const ac = async (kok, kayit) => { const v = sunucu(kok, kayit); await new Promise(r => v.listen(0, '127.0.0.1', r)); return [v, `http://127.0.0.1:${v.address().port}`]; };
const [srvC, UC] = await ac(MAIN, true);
const [srvP, UPyerel] = await ac(K, false);
const UP = process.env.TEK_URL ? process.env.TEK_URL.replace(/\/app\/?$/, '') : UPyerel;

// ── fikstür (canlı kopyanın gördüğü veri; P'nin verisiyle aynı kurulur) ──
const b64 = o => Buffer.from(JSON.stringify(o)).toString('base64url');
const USER = { id: '00000000-0000-4000-8000-000000000001', aud: 'authenticated', role: 'authenticated', email: 'deneme@ornek.test', app_metadata: { provider: 'google' }, user_metadata: { full_name: 'Yusuf' }, created_at: '2026-09-01T00:00:00Z' };
const jwt = b64({ alg: 'HS256', typ: 'JWT' }) + '.' + b64({ sub: USER.id, role: 'authenticated', exp: 4102444800 }) + '.sahte';
const DURUM_ANAHTAR = { yeni: 'discovered', kuyruk: 'queued', 'ulaşıldı': 'reached', 'cevap geldi': 'replied', 'görüşüyor': 'in_conversation', randevu: 'booked', 'kazanıldı': 'won', 'kayıp': 'lost' };
// Kurallar paneli üç veri hâli: aynı veri iki tarafa verilir (canlı: motor_kurallari RPC · P: /prototip/motor-kurallari.json). Satırlar ölçüm örneği, gerçek kural değil.
const KURAL_ORNEK = [
  { engine: 'marketing', section: '§2.0', heading: 'ÖLÇÜM ÖRNEĞİ · kapı satırı', ozet: 'ölçüm örneği, gerçek kural değil', tur: 'kapı' },
  { engine: 'marketing', section: '§3', heading: 'ÖLÇÜM ÖRNEĞİ · bölüm satırı', ozet: 'ölçüm örneği, gerçek kural değil', tur: 'bölüm' },
  { engine: 'business', section: '§1', heading: 'ÖLÇÜM ÖRNEĞİ · başka motor', ozet: 'Strategic Marketing kartında görünmemeli', tur: 'kapı' }
];

const b = await chromium.launch();
const disAdres = []; let supabaseYerel = 0;
async function baglam(w, taraf, o = {}) {
  const c = await b.newContext({ viewport: { width: w, height: 812 }, permissions: ['clipboard-read', 'clipboard-write'] });
  const kayit = { dis: [], db: [], soru: [] };
  if (taraf === 'canli') {
    const lead = o.lead ? { ...o.lead } : null;
    const owner = { id: '00000000-0000-4000-8000-0000000000aa', auth_user_id: USER.id, business_name: 'CryptoHighway', city: 'İstanbul', sector: 'oyun', icp: o.icp ?? 'Kripto oyuncuları', plan: 'trial', channels: [{ type: 'email', status: 'connected', active: true }], package_summary: 'Oyun', sales_profile: { usp: 'Kripto oyuncularına pratik alanı' } };
    await c.addInitScript(x => { localStorage.setItem('recla.pwa_install_dismissed', '1'); localStorage.setItem('recla.install_dismissed', '1'); localStorage.setItem('sb-ksbxeauuxzcwsccfjgpc-auth-token', JSON.stringify(x)); },
      { access_token: jwt, token_type: 'bearer', expires_in: 3600, expires_at: 4102444800, refresh_token: 'sahte', user: USER });
    await c.route(u => { const h = new URL(u).host; return !/^127\.0\.0\.1/.test(h) && !/esm\.sh$|fonts\.(googleapis|gstatic)\.com$|ksbxeauuxzcwsccfjgpc\.supabase\.co$/.test(h); },
      r => { kayit.dis.push(r.request().method() + ' ' + new URL(r.request().url()).host + new URL(r.request().url()).pathname); disAdres.push(new URL(r.request().url()).host); return r.abort(); });
    await c.route('https://ksbxeauuxzcwsccfjgpc.supabase.co/**', async r => {
      const q = r.request(), u = new URL(q.url()), p = u.pathname, nesne = (q.headers()['accept'] || '').includes('vnd.pgrst.object');
      const cv = (x, st = 200, ek = {}) => r.fulfill({ status: st, contentType: 'application/json', headers: { 'access-control-allow-origin': '*', 'access-control-expose-headers': '*', ...ek }, body: JSON.stringify(x) });
      if (q.method() === 'OPTIONS') return r.fulfill({ status: 204, headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' } });
      supabaseYerel++;
      if (q.method() !== 'GET' && q.method() !== 'HEAD') kayit.db.push(q.method() + ' ' + p + ' ' + (q.postData() || '').slice(0, 400));
      if (p.startsWith('/auth/v1/user')) return cv(USER);
      if (p.startsWith('/auth/v1/')) return cv({});
      if (p.startsWith('/rest/v1/owners')) return cv(nesne ? owner : [owner]);
      if (p.startsWith('/rest/v1/leads')) {
        if (q.method() === 'PATCH' && lead) { try { Object.assign(lead, JSON.parse(q.postData() || '{}')); } catch {} return cv(nesne ? lead : [lead]); }
        if (q.method() === 'HEAD') return r.fulfill({ status: 200, headers: { 'access-control-allow-origin': '*', 'access-control-expose-headers': '*', 'content-range': `0-0/${o.leadSayi ?? (lead ? 1 : 0)}` } });
        const id = (u.searchParams.get('id') || '').replace(/^eq\./, ''); const l = lead ? [lead].filter(x => !id || x.id === id) : [];
        return cv(nesne ? l[0] || null : l);
      }
      if (p.startsWith('/rest/v1/chat_messages') && q.method() === 'GET') return cv([{ id: 'm1', content: 'Örnek cevap.', meta: {} }]);
      if (/^\/functions\/v1\/claude-proxy\/(chat|onboard)$/.test(p) && q.method() === 'POST') {
        const sse = (e, d) => `event: ${e}\ndata: ${JSON.stringify(d)}\n\n`;
        return r.fulfill({ status: 200, headers: { 'content-type': 'text/event-stream', 'access-control-allow-origin': '*', 'access-control-expose-headers': '*' }, body: sse('session_ready', { session_id: 's1' }) + sse('text_start', {}) + sse('text', { delta: 'Örnek cevap.' }) + sse('done', {}) });
      }
      if (p === '/rest/v1/rpc/motor_kurallari') { if (o.kural === 'hata') return cv({ message: 'ölçüm: veritabanı yanıt vermedi', code: 'XX000' }, 500); return cv(o.kural === 'satir' ? KURAL_ORNEK : []); }
      if (p.startsWith('/rest/v1/rpc/')) return cv([]);
      if (p.startsWith('/rest/v1/')) return cv(nesne ? null : []);
      return cv({});
    });
    await c.route(/\/realtime\/v1\//, r => r.abort());
  } else {
    await c.route('**/prototip/motor-kurallari.json', r => {
      if (o.kural === 'satir') return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ kaynak: 'canlı veritabanı', satirlar: KURAL_ORNEK }) });
      if (o.kural === 'bos') return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ kaynak: 'canlı veritabanı', satirlar: [] }) });
      return r.continue();
    });
  }
  await c.addInitScript(() => { window.__bildirim = []; const bak = () => document.querySelectorAll('.rc-toast__msg, .bildirim').forEach(x => { const t = (x.innerText || x.textContent || '').replace(/\s+/g, ' ').trim(); if (t && window.__bildirim[window.__bildirim.length - 1] !== t) window.__bildirim.push(t); });
    new MutationObserver(bak).observe(document, { subtree: true, childList: true, characterData: true }); });
  const p = await c.newPage(); const hata = []; p.on('pageerror', e => hata.push(String(e).slice(0, 160)));
  p.on('dialog', async d => { kayit.soru.push(d.message()); const cevap = kayit.cevap; kayit.cevap = undefined; if (cevap == null) await d.dismiss(); else await d.accept(cevap); });
  p.on('filechooser', () => kayit.dosya = true);
  return { c, p, kayit, hata };
}

// ── imza: her iki tarafın ekranını aynı alanlara indirger ──
const NORM = t => String(t ?? '').replace(/[\p{Extended_Pictographic}←-⇿①-⓿✀-➿⬀-⯿■-◿•✓✎⧉️›]/gu, '').replace(/\s+/g, ' ').trim();
const IMZA_C = () => {
  const t = x => String(x || '').replace(/\s+/g, ' ').trim();
  const vis = e => { if (!e) return false; const r = e.getBoundingClientRect(); const cs = getComputedStyle(e); return r.width > 1 && r.height > 1 && cs.visibility !== 'hidden' && cs.display !== 'none'; };
  const sheet = document.getElementById('rc-drawer-sheet');
  const akis = document.getElementById('rc-stream');
  const bub = [...document.querySelectorAll('#rc-stream .rc-bub')].filter(x => !x.classList.contains('rc-welcome'));
  const balon = bub.map(x => ({ rol: x.classList.contains('rc-u') || x.dataset.role === 'user' ? 'kullanici' : 'robot', metin: t(x.dataset.raw || (x.querySelector('.rc-bub__content') || x).innerText) }));
  let ekran;
  if (sheet && vis(sheet)) ekran = 'kart:' + t((sheet.querySelector('.rc-ds__title') || {}).textContent);
  else if (document.body.classList.contains('dz-side-open')) ekran = 'menü';
  else if (!vis(akis)) ekran = 'boş (sohbet gizli, açık sayfa yok)';
  else ekran = balon.some(x => x.rol === 'kullanici') ? 'sohbet' : 'ana ekran';
  return { ekran, balon, bildirim: [...(window.__bildirim || [])], yazi: (document.getElementById('composerInput') || {}).value || '',
    temizle: vis(document.getElementById('composerClear')) };
};
const IMZA_P = () => {
  const t = x => String(x || '').replace(/\s+/g, ' ').trim();
  const tb = document.querySelector('.tabaka.acik');
  const kok = document.querySelector('.sekme-kok:not([hidden])');
  const itilen = kok ? [...kok.querySelectorAll('.itilen:not(.cikiyor)')].pop() : null;
  const konusma = itilen && itilen.querySelector('.mesajlar');
  let ekran;
  if (tb) ekran = 'kart:' + t((tb.querySelector('.tabaka-bas b') || {}).textContent);
  else if (document.querySelector('.cekmece.acik')) ekran = 'menü';
  else if (konusma) ekran = 'sohbet';
  else if (itilen) ekran = 'sayfa:' + t((itilen.querySelector('.nav-baslik, h1.buyuk, h2') || {}).textContent);
  else ekran = 'ana ekran';
  const balon = konusma ? [...konusma.querySelectorAll('.m')].filter(m => m.querySelector('.balon') && !m.querySelector('.yaziyor-b')).map(m => ({ rol: m.classList.contains('s') ? 'kullanici' : 'robot', metin: t(m.querySelector('.balon').innerText) })) : [];
  const ta = document.querySelector('.ana-yazim textarea');
  return { ekran, balon, bildirim: [...(window.__bildirim || [])], yazi: ta ? ta.value : '', temizle: !!document.querySelector('.ana-yazim .temizle') };
};
const imza = (s, p) => p.evaluate(s.taraf === 'canli' ? IMZA_C : IMZA_P);

// ── gezinme ──
const acCanli = async s => { await s.p.goto(UC + '/app'); await s.p.waitForFunction(() => document.body.classList.contains('v2-girisli'), null, { timeout: 15000 }); await s.p.waitForTimeout(2200); };
const acP = async (s, hash) => { await s.p.goto(UP + '/app#' + hash); await s.p.waitForTimeout(2600); };
const tikla = async (p, loc, ms = 1400) => { await loc.first().click({ timeout: 6000 }); await p.waitForTimeout(ms); };
const canliMusteri = async s => {
  await acCanli(s);
  const gor = await s.p.evaluate(() => { const e = document.querySelector('#rc-side [data-dz-sheet="customers"]'); const r = e.getBoundingClientRect(); if (r.width < 1 || r.left < 0 || r.right > innerWidth) return false; const u = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return !!u && (u === e || e.contains(u)); });
  if (!gor) await tikla(s.p, s.p.locator('[aria-label="Menü"]:visible'), 700);
  await tikla(s.p, s.p.locator('#rc-side [data-dz-sheet="customers"]'), 1800);
  await tikla(s.p, s.p.locator('[data-lead]'), 1800);
};
const pMusteri = async s => { await acP(s, 'a-musteridetay'); };
// canlı sohbette cevap balonu: "Merhaba" gider, "Örnek cevap." gelir; remix çubuğu üzerine gelince görünür
const canliCevap = async s => { await acCanli(s); await s.p.fill('#composerInput', 'Merhaba'); await tikla(s.p, s.p.locator('#composerSend'), 2600); };
const canliRemix = sel => async s => { const bb = s.p.locator('#rc-stream .rc-bub[data-role="assistant"]').last(); await bb.hover(); await s.p.waitForTimeout(250); await tikla(s.p, bb.locator(sel), 2600); };
const pCevap = async s => { await acP(s, 'a-konusma'); };
const pGb = etiket => async s => { const g = s.p.locator('.itilen:not(.cikiyor) .gb').last(); await g.scrollIntoViewIfNeeded(); await tikla(s.p, g.locator(`button[aria-label="${etiket}"], button:has-text("${etiket}")`), 2200); };
const canliRobot = anahtar => async s => { await acCanli(s); await s.p.evaluate(k => rcRobotAc(k), anahtar); await s.p.waitForTimeout(1200); };
const pRobot = ad => async s => { await acP(s, 'a-robotlar'); await tikla(s.p, s.p.locator('.itilen:not(.cikiyor) button.satir', { hasText: ad }), 1200); };

// ── ek ölçümler (adıma özgü alanlar) ──
const EK = {
  selam: { canli: p => p.evaluate(() => (document.getElementById('dz-greet-text') || {}).innerText), p: p => p.evaluate(() => (document.querySelector('.karsila h1') || {}).innerText) },
  baslangic: {
    canli: p => p.evaluate(() => { const k = document.querySelector('#rc-stream .rc-checklist'); return k ? [k.querySelector('.rc-checklist__title').innerText + ' ' + k.querySelector('.rc-checklist__progress').innerText, ...[...k.querySelectorAll('.rc-checklist__item')].map(x => x.querySelector('.rc-checklist__label').innerText + (x.classList.contains('is-done') ? ' ✓' : ''))] : null; }),
    p: p => p.evaluate(() => { const k = document.querySelector('.baslangic'); return k ? [k.querySelector('.baslangic-ust').innerText.replace(/\s+/g, ' ').replace(/(\D)(\d\/3)$/, '$1 $2'), ...[...k.querySelectorAll('.gorev')].map(x => x.innerText.trim() + (x.classList.contains('tamam') ? ' ✓' : ''))] : null; })
  },
  robotKart: {
    canli: p => p.evaluate(() => { const s = document.getElementById('rc-drawer-sheet'); if (!s) return null; const t = x => (x || '').replace(/\s+/g, ' ').trim();
      return { ozet: t(s.querySelector('.rc-rb__ozet').innerText), motor: t(s.querySelector('.rc-rb__kaynak').innerText), sekme: t(s.querySelector('.rc-rb__sk.is-on').innerText),
        adimlar: [...s.querySelectorAll('.rc-rb__adim')].filter(x => x.offsetParent).map(x => t(x.querySelector('.rc-rb__ad').innerText) + ' | ' + t(x.querySelector('.rc-rb__alt').innerText)), not: t(s.querySelector('.rc-rb__not').innerText) }; }),
    p: p => p.evaluate(() => { const s = document.querySelector('.tabaka.acik'); if (!s) return null; const t = x => (x || '').replace(/\s+/g, ' ').trim();
      return { ozet: t(s.querySelector('.rb-ozet').innerText), motor: t(s.querySelector('.rb-motor').innerText), sekme: t((s.querySelector('.bolumlu button[aria-pressed="true"]') || {}).innerText),
        adimlar: [...s.querySelectorAll('button.adim')].map(x => t(x.querySelector('b').innerText) + ' | ' + t(x.querySelector('span').innerText)), not: t([...s.querySelectorAll('.rb-not')].pop().innerText) }; })
  },
  kuralPanel: {
    canli: p => p.evaluate(() => { const k = document.querySelector('#rc-drawer-sheet [data-rc-panel="kural"]'); return k && !k.hidden ? k.innerText.replace(/\s+/g, ' ').trim() : null; }),
    p: p => p.evaluate(() => { const s = document.querySelector('.tabaka.acik'); const k = s && (s.querySelector('.kr, .kr-bos')); return k ? k.innerText.replace(/\s+/g, ' ').trim() : null; })
  },
  sekme: {
    canli: p => p.evaluate(() => { const s = document.querySelector('#rc-drawer-sheet .rc-rb__sk.is-on'); const l = [...document.querySelectorAll('#rc-drawer-sheet .rc-rb__adim')].filter(x => x.offsetParent).length; return s ? s.innerText.trim() + ' · görünür adım ' + l : null; }),
    p: p => p.evaluate(() => { const s = document.querySelector('.tabaka.acik .bolumlu button[aria-pressed="true"]'); const l = document.querySelectorAll('.tabaka.acik button.adim').length; return s ? s.innerText.trim() + ' · görünür adım ' + l : null; })
  },
  musteri: {
    canli: p => p.evaluate(() => { const s = document.getElementById('rc-drawer-sheet'); if (!s || !s.querySelector('.rc-ld__status-chips')) return null; const t = x => (x || '').replace(/\s+/g, ' ').trim();
      const sold = s.querySelector('.rc-ld__sold');
      return { durumlar: [...s.querySelectorAll('.rc-ld__status-chip')].map(x => t(x.innerText)).join(' · '), secili: t((s.querySelector('.rc-ld__status-chip.is-active') || {}).innerText),
        ust: t(s.querySelector('.rc-ld__meta').innerText).split(' · ')[0], sor: [...s.querySelectorAll('.rc-ld__quick')].map(x => t(x.innerText)).join(' · '),
        oneCikan: t((s.querySelector('.rc-ld__quick--hot') || {}).innerText) || '(vurgusuz) ' + t((s.querySelector('.rc-ld__quick') || {}).innerText), satis: sold ? t(sold.innerText) : '' }; }),
    p: p => p.evaluate(() => { const s = document.querySelector('.itilen:not(.cikiyor)'); if (!s || !s.querySelector('.durum-cipler')) return null; const t = x => (x || '').replace(/\s+/g, ' ').trim();
      const sold = s.querySelector('.satis-satir');
      return { durumlar: [...s.querySelectorAll('.durum-cip')].map(x => t(x.innerText)).join(' · '), secili: t((s.querySelector('.durum-cip.secik') || {}).innerText),
        ust: t((s.querySelector('.lead-meta') || {}).innerText).split(' · ')[0], sor: [...s.querySelectorAll('.sor-cip')].map(x => t(x.innerText)).join(' · '),
        oneCikan: t((s.querySelector('.sor-cip.one') || {}).innerText) || '(vurgusuz) ' + t((s.querySelector('.sor-cip') || {}).innerText), satis: sold ? t(sold.innerText) : '' }; })
  },
  gbDugme: sec => ({
    canli: p => p.evaluate(s => { const x = [...document.querySelectorAll('#rc-stream .rc-bub[data-role="assistant"]')].pop().querySelector(s); return x ? (x.disabled ? 'kapalı' : 'açık') + (/✓/.test(x.textContent) ? ' · işaretli' : '') : null; }, sec[0]),
    p: p => p.evaluate(s => { const g = [...document.querySelectorAll('.itilen:not(.cikiyor) .gb')].pop(); const x = g && g.querySelector(`button[aria-label="${s}"]`); return x ? (x.disabled ? 'kapalı' : 'açık') + (x.querySelectorAll('svg').length > 1 ? ' · işaretli' : '') : null; }, sec[1])
  }),
  pano: {
    canli: p => p.evaluate(async () => { const raw = [...document.querySelectorAll('#rc-stream .rc-bub[data-role="assistant"]')].pop().dataset.raw; return (await navigator.clipboard.readText()) === raw ? 'pano = mesajın kendisi' : 'pano farklı'; }),
    p: p => p.evaluate(async () => { const g = [...document.querySelectorAll('.itilen:not(.cikiyor) .gb')].pop(); const m = g.previousElementSibling && g.previousElementSibling.querySelector('.balon'); return (await navigator.clipboard.readText()) === (m ? m.innerText : '') ? 'pano = mesajın kendisi' : 'pano farklı'; })
  }
};

// ── adımlar: kimlik · ekran · ad · {ch: canlı hazırlık, ce: canlı eylem, ph: P hazırlık, pe: P eylem} · alanlar · seçenekler ──
// hazırlık ekranı kurar; imza eylemden önce ve sonra alınır: "giden" = eylemle eklenen kullanıcı balonu, "cevap" = ondan sonra gelen robot balonu
const IST = { yeniden: 'daha resmi', tutar: '1500' };
const ADIMLAR = [];
const A = (id, ekran, ad, f, alanlar, o = {}) => ADIMLAR.push({ id, ekran, ad, f, alanlar, o });
const bos = async () => {};
// E1 karşılama
A('E1.1', 'E1', 'açılış · karşılama cümlesi', { ch: acCanli, ce: bos, ph: s => acP(s, 'a'), pe: bos }, ['ekran', 'ek'], { ek: 'selam', leadSayi: 0 });
A('E1.2', 'E1', 'açılış · Başlangıç adımları', { ch: acCanli, ce: bos, ph: s => acP(s, 'a'), pe: bos }, ['ek'], { ek: 'baslangic', leadSayi: 0 });
// hedef kitle (icp): canlıda boşken ana ekran açılmaz ("Üç satır, sonra arıyorum" formu, ölçüldü) → canlı kopyada dolu; P'deki CryptoHighway kaydında yok
A('E1.3', 'E1', 'İlk müşteri adaylarını bul', { ch: acCanli, ce: s => tikla(s.p, s.p.locator('[data-step="lead"]'), 2600), ph: s => acP(s, 'a'), pe: s => tikla(s.p, s.p.locator('.gorev', { hasText: 'İlk müşteri adaylarını bul' }), 3200) }, ['ekran', 'giden', 'cevap'], { leadSayi: 0 });
A('E1.4', 'E1', 'İlk taslağı hazırla ve onayla', { ch: acCanli, ce: s => tikla(s.p, s.p.locator('[data-step="batch"]'), 2600), ph: s => acP(s, 'a'), pe: s => tikla(s.p, s.p.locator('.gorev', { hasText: 'İlk taslağı hazırla ve onayla' }), 3200) }, ['ekran', 'giden', 'cevap'], { leadSayi: 0 });
A('E1.5', 'E1', "Göndermek için Gmail'i bağla", { ch: acCanli, ce: s => tikla(s.p, s.p.locator('[data-step="email"]'), 2600), ph: s => acP(s, 'a'), pe: s => tikla(s.p, s.p.locator('.gorev', { hasText: "Göndermek için Gmail'i bağla" }), 1800) }, ['ekran', 'dis'], { leadSayi: 0 });
A('E1.6', 'E1', 'yaz "Merhaba" + gönder', { ch: acCanli, ce: async s => { await s.p.fill('#composerInput', 'Merhaba'); await tikla(s.p, s.p.locator('#composerSend'), 2600); }, ph: s => acP(s, 'a'), pe: async s => { await s.p.fill('.ana-yazim textarea', 'Merhaba'); await tikla(s.p, s.p.locator('.ana-yazim [aria-label="Mesajı ilet"]'), 3200); } }, ['ekran', 'giden', 'cevap'], { leadSayi: 0 });
A('E1.7', 'E1', 'yaz "Merhaba" + Temizle', { ch: async s => { await acCanli(s); await s.p.fill('#composerInput', 'Merhaba'); await s.p.waitForTimeout(300); }, ce: s => tikla(s.p, s.p.locator('#composerClear'), 700), ph: async s => { await acP(s, 'a'); await s.p.fill('.ana-yazim textarea', 'Merhaba'); await s.p.waitForTimeout(300); }, pe: s => tikla(s.p, s.p.locator('.ana-yazim [aria-label="Temizle"]'), 700) }, ['ekran', 'yazi', 'temizle'], { leadSayi: 0 });
A('E1.8', 'E1', '+ (ekle)', { ch: acCanli, ce: s => tikla(s.p, s.p.locator('#rc-plus'), 1400), ph: s => acP(s, 'a'), pe: s => tikla(s.p, s.p.locator('.ana-yazim [aria-label="Ekle"]'), 1400) }, ['ekran', 'dosya'], { leadSayi: 0 });
A('E1.9', 'E1', 'Mikrofon', { ch: acCanli, ce: s => tikla(s.p, s.p.locator('#rc-mic'), 1400), ph: s => acP(s, 'a'), pe: s => tikla(s.p, s.p.locator('.ana-yazim [aria-label="Sesle yaz"]'), 1400) }, ['ekran', 'bildirim'], { leadSayi: 0 });
// E2 mesaj geri bildirimi (son robot mesajının altındaki çubuk)
const E2 = (id, ad, csec, pad, alanlar, o = {}) => A(id, 'E2', ad, { ch: canliCevap, ce: async s => { if (o.cevap) s.kayit.cevap = o.cevap; await canliRemix(csec)(s); }, ph: pCevap, pe: async s => { if (o.cevap) s.kayit.cevap = o.cevap; await pGb(pad)(s); } }, alanlar, o);
E2('E2.1', 'Kopyala', '.rc-bub__copy', 'Kopyala', ['bildirim', 'ek', 'giden'], { ek: 'pano' });
E2('E2.2', 'Beğen', '[data-fb="up"]', 'İyi', ['bildirim', 'ek', 'giden'], { ek: ['[data-fb="up"]', 'İyi'] });
E2('E2.3', 'Beğenme', '[data-fb="down"]', 'Kötü', ['bildirim', 'ek', 'giden'], { ek: ['[data-fb="down"]', 'Kötü'] });
E2('E2.4', 'Yeniden · soru iptal', '[data-rx="rewrite"]', 'Yeniden', ['soru', 'giden', 'cevap']);
E2('E2.5', 'Yeniden · "daha resmi"', '[data-rx="rewrite"]', 'Yeniden', ['soru', 'giden', 'cevap'], { cevap: IST.yeniden });
E2('E2.6', 'Kısalt', '[data-rx="shorter"]', 'Kısalt', ['ekran', 'giden', 'cevap']);
E2('E2.7', 'Daha agresif', '[data-rx="aggressive"]', 'Daha agresif', ['ekran', 'giden', 'cevap']);
E2('E2.8', 'Somutlaştır', '[data-rx="concrete"]', 'Somutlaştır', ['ekran', 'giden', 'cevap']);
// E3 robot kartı (canlıda kartın görünür bir giriş yolu ölçümde yok: menü Sohbet · Onay bekleyenler · Gelen cevaplar · Müşteriler · Ayarlar · Yardım;
//   kart canlının kendi işleviyle, rcRobotAc, açılır · P'de Robot sayfasındaki satırdan)
for (const [anahtar, ad] of [['marketing', 'Strategic Marketing'], ['automation', 'AI Automation'], ['business', 'Business Mastery']])
  A('E3.ac.' + anahtar, 'E3', 'kart açılışı · ' + ad, { ch: bos, ce: canliRobot(anahtar), ph: bos, pe: pRobot(ad) }, ['ekran', 'ek'], { ek: 'robotKart' });
const kurTik = async s => { const l = s.taraf === 'canli' ? s.p.locator('[data-rc-sek="kural"]') : s.p.locator('.tabaka.acik .bolumlu button', { hasText: 'Kurallar' }); await tikla(s.p, l, 1500); };
const adimTik = async s => { const l = s.taraf === 'canli' ? s.p.locator('[data-rc-sek="adim"]') : s.p.locator('.tabaka.acik .bolumlu button', { hasText: 'Adımlar' }); await tikla(s.p, l, 900); };
const SM = { ch: canliRobot('marketing'), ph: pRobot('Strategic Marketing') };
A('E3.kural.hata', 'E3', 'Kurallar · veritabanı yanıt vermiyor', { ...SM, ce: kurTik, pe: kurTik }, ['ekran', 'ek'], { kural: 'hata', ek: 'kuralPanel', ilkSatir: true });
A('E3.kural.bos', 'E3', 'Kurallar · motorda satır yok', { ...SM, ce: kurTik, pe: kurTik }, ['ekran', 'ek'], { kural: 'bos', ek: 'kuralPanel' });
A('E3.kural.satir', 'E3', 'Kurallar · satırlar (iki tarafa aynı örnek veri)', { ...SM, ce: kurTik, pe: kurTik }, ['ekran', 'ek'], { kural: 'satir', ek: 'kuralPanel' });
A('E3.adimlar', 'E3', 'Kurallar → Adımlar', { ...SM, ce: async s => { await kurTik(s); await adimTik(s); }, pe: async s => { await kurTik(s); await adimTik(s); } }, ['ekran', 'ek'], { kural: 'bos', ek: 'sekme' });
A('E3.kapat', 'E3', 'kartı kapat (canlı × · P Bitti)', { ...SM, ce: s => tikla(s.p, s.p.locator('#rc-drawer-sheet [data-close]'), 900), pe: s => tikla(s.p, s.p.locator('.tabaka.acik .tabaka-bas button', { hasText: 'Bitti' }), 900) }, ['kart', 'giden']);
A('E3.adim.0', 'E3', 'adım §0 Taban metrikler', { ...SM, ce: s => tikla(s.p, s.p.locator('[data-rc-adim="0"]'), 3000), pe: s => tikla(s.p, s.p.locator('.tabaka.acik button.adim', { hasText: '§0 Taban metrikler' }), 3600) }, ['ekran', 'giden', 'cevap']);
A('E3.adim.9', 'E3', 'adım §9 Müşteri bul', { ...SM, ce: s => tikla(s.p, s.p.locator('[data-rc-adim="9"]'), 3000), pe: s => tikla(s.p, s.p.locator('.tabaka.acik button.adim', { hasText: '§9 Müşteri bul' }), 3600) }, ['ekran', 'giden', 'cevap']);
// E4 müşteri detayı (lead fikstürü P'deki müşteriden kurulur: ad · kimlik · segment · ilçe · ilk durum)
const MD = { ch: canliMusteri, ph: pMusteri };
A('E4.ac', 'E4', 'açılış', { ...MD, ce: bos, pe: bos }, ['ek'], { ek: 'musteri', lead: true });
const durumTik = d => [s => tikla(s.p, s.p.locator(`[data-status="${DURUM_ANAHTAR[d]}"]`), 1800), s => tikla(s.p, s.p.locator('.itilen:not(.cikiyor) .durum-cip', { hasText: new RegExp('^' + d + '$') }), 1400)];
for (const d of ['yeni', 'kuyruk', 'ulaşıldı', 'cevap geldi', 'görüşüyor', 'randevu', 'kazanıldı', 'kayıp']) {
  const [ce, pe] = durumTik(d);
  A('E4.durum.' + d, 'E4', 'durum › ' + d + (d === 'kazanıldı' ? ' (tutar sorusu boş)' : ''), { ...MD, ce, pe }, ['bildirim', 'soru', 'ek'], { ek: 'musteri', lead: true });
}
{ const [ce, pe] = durumTik('kazanıldı');
  A('E4.kazanildi.tutar', 'E4', 'durum › kazanıldı · tutar 1500', { ...MD, ce: async s => { s.kayit.cevap = IST.tutar; await ce(s); }, pe: async s => { s.kayit.cevap = IST.tutar; await pe(s); } }, ['bildirim', 'soru', 'ek'], { ek: 'musteri', lead: true }); }
for (const [ad, k] of [['İlk mail yaz', 'email'], ['Araştır', 'research'], ['Satış açısı', 'angle'], ['Risk', 'risk']])
  A('E4.sor.' + k, 'E4', "Recla'ya sor › " + ad, { ...MD, ce: s => tikla(s.p, s.p.locator(`[data-quick="${k}"]`), 3000), pe: s => tikla(s.p, s.p.locator('.itilen:not(.cikiyor) .sor-cip', { hasText: new RegExp('^' + ad + '$') }), 3600) }, ['ekran', 'giden', 'cevap'], { lead: true });
{ const [ce, pe] = durumTik('cevap geldi');
  A('E4.sor.reply', 'E4', "durum › cevap geldi, sonra Recla'ya sor › Cevap önersin", { ...MD, ce: async s => { await ce(s); await tikla(s.p, s.p.locator('[data-quick="reply"]'), 3000); }, pe: async s => { await pe(s); await tikla(s.p, s.p.locator('.itilen:not(.cikiyor) .sor-cip', { hasText: /^Cevap önersin$/ }), 3600); } }, ['ekran', 'giden', 'cevap'], { lead: true }); }

// ── farkların gerekçesi (fark bu tabloda yoksa gerekçesiz sayılır → çıkış 1) ──
// anahtar: adım kimliği + ':' + alan · değer: gerekçe
const GEREKCE = {
  'E1.1:ek': 'Karşılama cümlesi: canlı "Yusuf, bugün ne yapalım?" (iş adı yok: main\'de .rc-welcome__hi{display:none} "Selam tek yerde", app/index.html:18110). P "Yusuf, CryptoHighway için bugün ne yapalım?": görevde korunacak karşılama bu cümle (SONUC S14 korunanlar) ve S14 (kullanıcı 28 Eyl 07:03, iş adı her ekranda). P geri alınmadı.',
  'E1.3:giden': 'Aynı kural, farklı veri: canlı "<hedef kitle> segmentinde 10 yeni lead ara", hedef kitle yoksa "Yeni lead ara" (app/index.html:12451). Canlıda hedef kitle boşken ana ekran hiç açılmıyor ("Üç satır, sonra arıyorum" formu, ölçüldü), bu yüzden canlı kopyada dolu. P\'deki CryptoHighway kaydında hedef kitle yok (cryptohighway.md); uydurulmadı, P aynı kuralla "Yeni lead ara" gönderir.',
  'E1.5:ekran': 'Gmail bağlama: canlı sayfadan çıkıp Google izin akışına gider (Supabase auth/v1/authorize; ölçümde istek yerelde karşılandı, Google\'a gidilmedi). Prototipte hesap/izin akışı yok (güvenlik kuralı: hesap açma ve OAuth izni yok); P aynı dokunuşta Araçlar sayfasını açar (Gmail · Göndermek için bağla).',
  'E1.8:ekran': '+ düğmesi: canlı doğrudan görsel seçme penceresi açar (yalnız görsel, en çok 4). P yazma kutusu PB v2 (S3 "claude iphone gibi" 28 Eyl 22:32 · S4 select system 22:34): + "Bağlam ekle" kartını açar, kartta Dosya ve Kamera var. Seçim penceresi bir dokunuş sonra.',
  'E1.8:dosya': 'Aynı sebep (E1.8): canlıda seçme penceresi ilk dokunuşta, P\'de Bağlam ekle kartındaki Dosya satırında.',
  'E1.9:ekran': 'Mikrofon: canlı tarayıcının konuşma tanımasını yerinde başlatır; P (PB v2, S3) "Sesle yaz" kartını açar. Prototipte ses kaydı yok (izin istemez).',
  'E1.9:bildirim': 'Aynı sebep (E1.9).',
  'E4.sor.email:ekran': 'Canlı kusuru: "Recla\'ya sor" çipi detay sayfasını kaldırır ama body.rc-page-active kalır (sheet.remove(), app/index.html:7283), sohbet gizli ve ekran boş kalır; istem yine gider. P canlının amacını yapar (kod yorumu :7291 "Home\'a dön ve composer\'ı doldur + submit"): sohbet açılır. Canlının kusuru P\'ye kopyalanmadı.',
};
for (const k of ['research', 'angle', 'risk', 'reply']) GEREKCE[`E4.sor.${k}:ekran`] = GEREKCE['E4.sor.email:ekran'];

// ── koşu ──
async function kos(adim, w, taraf, lead) {
  const s = await baglam(w, taraf, { ...adim.o, lead: adim.o.lead ? lead : null }); s.taraf = taraf; s.w = w;
  const kayit = { ekran: null };
  try {
    await (taraf === 'canli' ? adim.f.ch : adim.f.ph)(s);
    const once = await imza(s, s.p);
    await (taraf === 'canli' ? adim.f.ce : adim.f.pe)(s);
    const im = await imza(s, s.p);
    const url = new URL(s.p.url()), kok = new URL(taraf === 'canli' ? UC : UP);
    if (url.origin !== kok.origin) im.ekran = 'sayfadan çıkar → ' + url.host + url.pathname;
    kayit.ekran = im.ekran; kayit.kart = im.ekran.startsWith('kart:') ? 'açık' : 'kapandı'; kayit.bildirim = im.bildirim.slice(once.bildirim.length).join(' | ') || '(yok)'; kayit.yazi = im.yazi || '(boş)'; kayit.temizle = im.temizle ? 'görünür' : 'gizli';
    // giden: eylemle eklenen kullanıcı balonu · cevap: ondan sonra gelen robot balonu
    const yeni = im.balon.slice(once.balon.length);
    const k = yeni.map((x, i) => [x, i]).filter(([x]) => x.rol === 'kullanici').pop();
    kayit.giden = k ? k[0].metin : '(yok)';
    kayit.cevap = k ? (yeni.slice(k[1] + 1).some(x => x.rol === 'robot' && x.metin) ? 'robot cevabı geldi' : 'cevap yok') : '(yok)';
    kayit.soru = s.kayit.soru.join(' | ') || '(yok)';
    kayit.dis = s.kayit.dis.length ? 'dış adres: ' + [...new Set(s.kayit.dis.map(x => x.split(' ')[1].split('/')[0]))].join(', ') : '(yok)';
    kayit.dosya = s.kayit.dosya ? 'seçme penceresi açıldı' : '(yok)';
    kayit.db = s.kayit.db;
    if (adim.o.ek) { const e = typeof adim.o.ek === 'string' ? EK[adim.o.ek] : EK.gbDugme(adim.o.ek); kayit.ek = await e[taraf](s.p); if (adim.o.ilkSatir && typeof kayit.ek === 'string') kayit.ek = kayit.ek.split(/(?<=\.)\s/)[0]; }
    kayit.hata = s.hata;
  } catch (e) { kayit.kor = String(e.message || e).split('\n')[0].slice(0, 200); }
  if (process.env.CEK) await s.p.screenshot({ path: join(process.env.CEK, `${adim.id}-${taraf}-${w}.png`) }).catch(() => {});
  await s.c.close();
  return kayit;
}
const alanNorm = (alan, v) => {
  if (v == null) return '(yok)';
  if (alan === 'giden') return NORM(String(v).replace(/Cevabın ilk satırı: ".*…"$/, 'Cevabın ilk satırı: "⟨kendi mesajı⟩…"').replace(/^(Lead: ".*" \(id )[^,]+,/, '$1⟨kimlik⟩,'));
  if (typeof v === 'object') return JSON.stringify(Object.fromEntries(Object.entries(v).map(([a, b]) => [a, Array.isArray(b) ? b.map(NORM) : NORM(b)])));
  if (Array.isArray(v)) return JSON.stringify(v.map(NORM));
  return NORM(v);
};

// E4 lead fikstürü: P'deki müşteri (ad · ilk durum okunur; kimlik, segment, ilçe P'nin gönderdiği lead bağlamından)
let pUstMetin = null; const pUst = async () => pUstMetin;
async function pLead() {
  const s = await baglam(1280, 'p'); s.taraf = 'p';
  await pMusteri(s);
  const ek = await EK.musteri.p(s.p); const ad = await s.p.evaluate(() => document.querySelector('.itilen:not(.cikiyor) .kisi-bas h2').innerText.trim());
  pUstMetin = await s.p.evaluate(() => { const x = document.querySelector('.itilen:not(.cikiyor) .kisi-bas > span'); const p = x ? x.innerText.split(' · ') : []; if (/^(yeni|kuyruk|ulaşıldı|cevap geldi|görüşüyor|randevu|kazanıldı|kayıp)$/.test(p[0] || '')) p.shift(); return p.length >= 2 ? p.slice(0, 2) : null; });
  await tikla(s.p, s.p.locator('.itilen:not(.cikiyor) .sor-cip', { hasText: /^Araştır$/ }), 3000);
  const im = await imza(s, s.p); const g = (im.balon.find(x => x.rol === 'kullanici') || {}).metin || '';
  await s.c.close();
  let m = g.match(/^Lead: "(.*)" \(id ([^,]+), segment ([^,]*), ([^,]*), site yok, \)\./);
  // eski P (kırmızı örnek) lead bağlamı göndermez: ad · segment · ilçe ekrandan okunur
  if (!m) { m = [null, ad, 'p-kimlik-yok', ...((await pUst()) || ['-', '-'])]; kunye.lead_kaynak = 'P ekranı (P lead bağlamı göndermedi: ' + g.slice(0, 60) + ')'; }
  const durum = DURUM_ANAHTAR[(ek && ek.secili || '').toLocaleLowerCase('tr')] || 'discovered';
  return { id: m[2], short_id: 12, business_name: ad, segment: m[3], district: m[4], status: durum, score: 50, email: null, phone: null, website: null, source: 'ornek', raw: {}, reader_claud_tip: null, system_id: null, created_at: new Date().toISOString(), updated_at: new Date().toISOString() };
}
const lead = await pLead();
kunye.lead = { id: lead.id, ad: lead.business_name, segment: lead.segment, ilce: lead.district, durum: lead.status, kaynak: kunye.lead_kaynak || 'P lead bağlamı' }; delete kunye.lead_kaynak;

const satirlar = [];
for (const w of GEN) for (const adim of ADIMLAR) {
  if (SADECE && !SADECE.has(adim.ekran) && !SADECE.has(adim.id)) continue;
  const [c, p] = await Promise.all([kos(adim, w, 'canli', lead), kos(adim, w, 'p', lead)]);
  const alanlar = adim.alanlar.map(alan => {
    const cv = alanNorm(alan, c[alan]), pv = alanNorm(alan, p[alan]);
    const esit = cv === pv; const g = GEREKCE[adim.id + ':' + alan];
    return { alan, canli: cv, p: pv, sonuc: c.kor || p.kor ? 'kör' : esit ? 'aynı' : g ? 'fark · gerekçeli' : 'fark · GEREKÇESİZ', gerekce: esit ? undefined : g };
  });
  const sat = { w, id: adim.id, ekran: adim.ekran, ad: adim.ad, alanlar, kor: c.kor || p.kor ? { canli: c.kor, p: p.kor } : undefined, canliDb: c.db, hata: [...(c.hata || []), ...(p.hata || [])] };
  satirlar.push(sat);
  const ozet = alanlar.map(a => a.sonuc === 'aynı' ? '✓' : a.sonuc === 'kör' ? '████' : a.sonuc.startsWith('fark · g') ? '≈' : '✗').join('');
  console.log(`${w} ${adim.id.padEnd(20)} ${ozet.padEnd(4)} ${adim.ad}`);
  for (const a of alanlar) if (a.sonuc !== 'aynı') console.log(`     ${a.sonuc} · ${a.alan}\n       canlı: ${a.canli.slice(0, 260)}\n       P    : ${a.p.slice(0, 260)}`);
  if (sat.kor) console.log('     KÖR', JSON.stringify(sat.kor));
}

// salt okuma kanıtı: canlı kopyanın istediği her aynı-köken dosya canlıyla aynı mı
const dosya = [];
for (const yol of [...istenen].sort()) {
  const yerel = [join(MAIN, yol), join(MAIN, yol + '.html'), join(MAIN, yol, 'index.html')].find(x => existsSync(x) && statSync(x).isFile());
  const hedef = yol === '/app' || yol.startsWith('/app/') && !extname(yol) ? '/app' : yol;
  const r = await canliGet(hedef);
  const yb = yol === '/app' || yol.startsWith('/app/') && !extname(yol) ? readFileSync(join(MAIN, 'app/index.html')) : yerel ? readFileSync(yerel) : null;
  dosya.push({ yol, canli: r.st, esit: yb ? sha(r.b) === sha(yb) : r.st === 404 });
}
kunye.dosya = dosya; kunye.dis_adres = [...new Set(disAdres)]; kunye.supabase_yerel = supabaseYerel + ' istek yerelde karşılandı, canlı veritabanına 0';
const say = s => satirlar.flatMap(x => x.alanlar).filter(a => a.sonuc === s).length;
const sonuc = { kunye, sayim: { adim: satirlar.length, alan: satirlar.flatMap(x => x.alanlar).length, ayni: say('aynı'), gerekceli: say('fark · gerekçeli'), gerekcesiz: say('fark · GEREKÇESİZ'), kor: satirlar.filter(x => x.kor).length, dosya_farkli: dosya.filter(d => !d.esit).length }, satirlar };
console.log('\nkünye', JSON.stringify({ ...kunye, dosya: `${dosya.length} dosya, canlıyla farklı ${sonuc.sayim.dosya_farkli}` }));
console.log('sayım', JSON.stringify(sonuc.sayim));
if (CIKTI) writeFileSync(CIKTI, JSON.stringify(sonuc, null, 1));
await b.close(); srvC.close(); srvP.close();
process.exit(sonuc.sayim.gerekcesiz || sonuc.sayim.kor || sonuc.sayim.dosya_farkli ? 1 : 0);
