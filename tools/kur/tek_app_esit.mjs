// S14-2 (SONUC S14 · ████ "yan yana işlev eşitliği" · dogrula:app-kullanici:3[10]) · korunan 4 mevcut /app ekranı: canlı /app ↔ P/app,
// AYNI tıklama dizisi iki tarafta. YALNIZ PROTOTİP ölçümü; canlıya yazma 0.
//   E1 karşılama "Yusuf, CryptoHighway için bugün ne yapalım?" (+ ilk arama komutu, test bandı, Başlangıç adımları, Durum çipleri, Şunu dene, yazma kutusu,
//      açılışta görünürlük ve kaydırınca ulaşılırlık: öğenin merkezinde elementFromPoint öğenin kendisi mi)
//   E2 mesaj geri bildirimi (Kopyala · beğen · beğenme · Yeniden · Kısalt · Daha agresif · Somutlaştır)
//   E3 robot kartı Adımlar / Kurallar (Strategic Marketing · AI Automation · Business Mastery)
//   E4 müşteri detayı 8 durum + Recla'ya sor (+ durumun kaydı: durum dizisi → Geri → liste → yeniden aç → Recla'ya sor · sayfa yeniden yüklenince)
// Deneme 2 (şef 99c107ce · 30 Eyl): doğrulayıcının bulduğu kör noktalar (esit_bagimsiz.mjs · probe_e1b.mjs) adım oldu: E1.0 · E1.s · E1.gor · E1.ulas ·
//   E1.durum · E1.dene · E3.kapat ekranı · E4.kalici · E4.yukle. Gerekçe bir işlevse yalnız beklenen desen tutunca geçer (başka değer → gerekçesiz).
// Deneme 3 (şef 99c107ce · 30 Eyl · kurtarma): E0 envanter kapısı: dört ekranda görünen (boyutlu, kaydırınca ulaşılır) her etkileşimli öğe, iki tarafta da,
//   ya ölçülen bir adıma (ESLE → ADIMLAR'da var olmalı) ya da yazılı gerekçeye bağlanır; bağlanmayan öğe = ölçülmemiş → çıkış 1. Yeni adımlar: E1.menu ·
//   E3 üç robotun bütün adımları + Kurallar/Adımlar/kapat · E4 skor · Harita · ilk mesaj · sil · Not (P'ye ESIT3 ile taşındı) · E4 × · tavsiye · Mesaj ekle (yalnız canlıda, gerekçeli).
// Canlı = https://recla.app/app, SALT OKUMA: sayfa ve etkileşimde istenen her aynı-köken dosya GET ile çekilir; sha256'sı origin/main arşiviyle
//   aynıysa etkileşim o baytlarla 127.0.0.1'de koşar (girişli ekranlar sahte oturumla). Supabase'e giden her istek yerelde karşılanır
//   (canlı veritabanına istek 0); Google ve öteki dış adresler kesilir ve kaydedilir; yalnız esm.sh (supabase-js) ve Google Fonts GET geçer.
// P = bu ağaç (TEK_KOK başka ağaç: kırmızı örnek) ya da TEK_URL (önizleme).
// Ölçüt: 375 ve 1280 · her adımda sonuç imzası (açılan ekran/kart · giden metin · yeni robot cevabı · bildirim · soru penceresi · seçili öğe ·
//   değişen metin) iki tarafta aynı ya da farkın gerekçesi GEREKCE'de yazılı; ölçülemeyen (kör) 0. Gerekçesiz fark ya da kör varsa çıkış 1.
// Karşılaştırmada emoji/simge (⧉ ↺ ⓱ ✚ 🎯 👍 ✉ 🔬 💡 🚫 🔁 ↩ 📋 ○ › ✓ …) silinir: canlı emojili, P simgeli (S3 Claude iPhone); metin aynı olmalı.
// node tools/kur/tek_app_esit.mjs [çıktı.json] · env: TEK_URL · TEK_KOK · CANLI_KOK (hazır origin/main arşivi) · GENISLIK=375,1280 · ADIM=E2 · TEMA=koyu
//   · MD=<yol> (farklar ve gerekçeleri SONUC'a basılacak Markdown tablo olarak; elle yazılmaz)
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
  const c = await b.newContext({ viewport: { width: w, height: 812 }, colorScheme: process.env.TEMA === 'koyu' ? 'dark' : 'light', permissions: ['clipboard-read', 'clipboard-write'] });
  const kayit = { dis: [], db: [], soru: [] };
  if (taraf === 'canli') {
    const lead = o.lead ? { ...o.lead } : null;
    const owner = { id: '00000000-0000-4000-8000-0000000000aa', auth_user_id: USER.id, business_name: 'CryptoHighway', city: 'İstanbul', sector: 'oyun', icp: o.icp ?? 'Kripto oyuncuları', plan: 'trial', channels: [{ type: 'email', status: 'connected', active: true }], package_summary: 'Oyun', sales_profile: { usp: 'Kripto oyuncularına pratik alanı' }, meta: { sandbox_mode: true } };
    // meta.sandbox_mode: P'de test modu varsayılan açık (Ayarlar › Test modu) → canlı kopya da test modunda (bant + "Test" çipi aynı veriden)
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
        if (q.method() === 'DELETE' && lead) { lead.__silindi = true; return cv(nesne ? lead : [lead]); }  // "Bu lead'i sil" (E4.sil): sonraki okumalarda yok
        const var_ = lead && !lead.__silindi;
        if (q.method() === 'HEAD') return r.fulfill({ status: 200, headers: { 'access-control-allow-origin': '*', 'access-control-expose-headers': '*', 'content-range': `0-0/${o.leadSayi ?? (var_ ? 1 : 0)}` } });
        const id = (u.searchParams.get('id') || '').replace(/^eq\./, ''); const l = var_ ? [lead].filter(x => !id || x.id === id) : [];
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
    // P'nin dış bağlantısı (Harita → Google Haritalar): istek kesilir ve kaydedilir (canlı taraftaki gibi); ölçüm dış adrese gitmez
    await c.route(u => /(^|\.)google\.com$/.test(new URL(u).host), r => { kayit.dis.push(r.request().method() + ' ' + new URL(r.request().url()).host + new URL(r.request().url()).pathname); return r.abort(); });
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

// ── görünürlük: öğe pencerede ve merkez satırındaki üç noktada (%25 · %50 · %75) en üstteki öğe kendisi ya da çocuğu (elementFromPoint) ──
const GOR = `(e => { if (!e) return 'yok'; const r = e.getBoundingClientRect(); if (r.width < 1 || r.height < 1) return 'boyutsuz'; if (r.bottom <= 0 || r.top >= innerHeight || r.right <= 0 || r.left >= innerWidth) return 'ekran dışı'; let ok = 0; for (const a of [.25, .5, .75]) { const x = Math.min(innerWidth - 1, Math.max(0, r.left + r.width * a)), y = Math.min(innerHeight - 1, Math.max(0, r.top + r.height / 2)); const u = document.elementFromPoint(x, y); if (u && (u === e || e.contains(u))) ok++; } return ok === 3 ? 'görünür' : ok ? 'kısmen örtülü' : 'örtülü'; })`;
// kaydırınca ulaşılır mı: her öğe sırayla ortaya · alta · üste kaydırılır (iç içe kaydırma alanları dahil); birinde GOR "görünür" ise ulaşılır.
// Metin değil yalnız durum karşılaştırılır (karşılama cümlesinin metni E1.1'de ayrıca ölçülür).
const ULAS = async (p, secler) => p.evaluate(async ({ secler, G }) => { const gor = eval(G); const out = [];
  for (const sec of secler) for (const e of document.querySelectorAll(sec)) { let st = 'yok';
    for (const block of ['center', 'end', 'start', 'nearest']) { e.scrollIntoView({ block, inline: 'nearest' }); await new Promise(r => setTimeout(r, 180)); st = gor(e); if (st === 'görünür') break; }
    out.push(st === 'görünür' ? 'ulaşılır' : 'ulaşılamaz (' + st + ')'); }
  return out; }, { secler, G: GOR });
let pIs = null;  // P'nin açık işinin kaydı (ne · kime · nerede): canlının ilk arama fonksiyonu bu veriyle de koşulur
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
  // ── deneme 2 ──
  ilkKural: {  // canlının KENDİ rcIlkAramayiKur'u P kaydının verisiyle (ne · kime · nerede) koşar; P'nin kutusundakiyle aynı mı
    canli: p => p.evaluate(v => { const inp = document.getElementById('composerInput'); const o = window.RECLA.owner; window.RECLA.owner = { ...o, package_summary: v.ne, icp: v.icp, city: v.sehir }; inp.value = ''; try { rcIlkAramayiKur(); } finally { window.RECLA.owner = o; } return inp.value; }, pIs),
    p: p => p.evaluate(() => (document.querySelector('.ana-yazim textarea') || {}).value || '')
  },
  testBant: { canli: p => p.evaluate(() => document.querySelector('#rc-stream .rc-sandbox-banner') ? 'test modu bandı var' : 'yok'), p: p => p.evaluate(() => document.querySelector('.kd-ust .bant') ? 'test modu bandı var' : 'yok') },
  durumCip: { canli: p => p.evaluate(() => [...document.querySelectorAll('.rc-welcome__core-chip')].map(x => x.innerText)), p: p => p.evaluate(() => [...document.querySelectorAll('.kd-durum .cip')].map(x => x.innerText)) },
  deneCip: { canli: p => p.evaluate(() => [...document.querySelectorAll('.rc-welcome__chips .rc-welcome__chip')].map(x => x.innerText)), p: p => p.evaluate(() => [...document.querySelectorAll('.kd-dene .cip')].map(x => x.innerText)) },
  gorSelam: { canli: p => p.evaluate(G => eval(G)(document.getElementById('dz-greet-text')), GOR), p: p => p.evaluate(G => eval(G)(document.querySelector('.karsila h1')), GOR) },
  gorBaslangic: { canli: p => p.evaluate(G => [...document.querySelectorAll('#rc-stream .rc-checklist__item')].map(eval(G)), GOR), p: p => p.evaluate(G => [...document.querySelectorAll('.baslangic .gorev')].map(eval(G)), GOR) },
  gorDurum: { canli: p => p.evaluate(G => [...document.querySelectorAll('.rc-welcome__core-chip')].map(eval(G)), GOR), p: p => p.evaluate(G => [...document.querySelectorAll('.kd-durum .cip')].map(eval(G)), GOR) },
  ulas: {
    canli: p => ULAS(p, ['#dz-greet-text', '#rc-stream .rc-checklist__item', '.rc-welcome__core-chip', '.rc-welcome__chips .rc-welcome__chip']),
    p: p => ULAS(p, ['.karsila h1', '.baslangic .gorev', '.kd-durum .cip', '.kd-dene .cip'])
  },
  liste: {  // müşteri listesindeki satırın durumu (canlı .rc-cust__meta "durum · ilçe · iletişim" · P satır alt yazısı "durum · tür · ilçe")
    canli: p => p.evaluate(ad => { const e = [...document.querySelectorAll('#rc-drawer-sheet [data-lead]')].find(x => x.innerText.includes(ad)); return e ? e.querySelector('.rc-cust__meta').innerText.split(' · ')[0].trim() : null; }, lead.business_name),
    p: p => p.evaluate(ad => { const kok = document.querySelector('.sekme-kok:not([hidden])'); const e = kok && [...kok.querySelectorAll('button.satir')].find(x => x.innerText.includes(ad)); return e ? e.querySelector('.alt').innerText.split(' · ')[0].trim() : null; }, lead.business_name)
  },
  listeSatir: {  // satırın bütün metni (biçim farkı görünür kalsın diye ayrıca)
    canli: p => p.evaluate(ad => { const e = [...document.querySelectorAll('#rc-drawer-sheet [data-lead]')].find(x => x.innerText.includes(ad)); return e ? e.innerText : null; }, lead.business_name),
    p: p => p.evaluate(ad => { const kok = document.querySelector('.sekme-kok:not([hidden])'); const e = kok && [...kok.querySelectorAll('button.satir')].find(x => x.innerText.includes(ad)); return e ? e.innerText : null; }, lead.business_name)
  },
  musteriGor: { canli: p => p.evaluate(G => eval(G)(document.querySelector('#rc-drawer-sheet .rc-ld__status-chip.is-active')), GOR), p: p => p.evaluate(G => eval(G)([...document.querySelectorAll('.itilen:not(.cikiyor)')].pop().querySelector('.durum-cip.secik')), GOR) },
  // ── deneme 3 · müşteri detayındaki öteki işlevler ──
  menu: { canli: p => p.evaluate(G => { const e = document.querySelector('#rc-side [data-dz-go="home"]'); return e && eval(G)(e) === 'görünür' ? 'menü açık' : 'menü kapalı'; }, GOR),
    p: p => p.evaluate(G => { const c = document.querySelector('.cekmece.acik'); const e = c && c.querySelector('button'); return e && eval(G)(e) === 'görünür' ? 'menü açık' : 'menü kapalı'; }, GOR) },
  skor: { canli: p => p.evaluate(() => { const b = document.querySelector('#rc-drawer-sheet [data-edit-score]'); return b ? b.innerText.trim() : null; }),
    p: p => p.evaluate(() => { const b = [...document.querySelectorAll('.itilen:not(.cikiyor) .skor-duzenle')].pop(); return b ? b.innerText.trim() : null; }) },
  harita: { canli: p => p.evaluate(() => { const a = [...document.querySelectorAll('#rc-drawer-sheet a')].find(x => /Harita/.test(x.innerText)); return a ? a.getAttribute('href') + ' · ' + a.target : null; }),
    p: p => p.evaluate(() => { const k = [...document.querySelectorAll('.itilen:not(.cikiyor)')].pop(); const a = k && [...k.querySelectorAll('a')].find(x => /Harita/.test(x.innerText)); return a ? a.getAttribute('href') + ' · ' + a.target : null; }) },
  not: { canli: p => p.evaluate(() => { const t = document.querySelector('#rc-drawer-sheet [data-notes]'), b = document.querySelector('#rc-drawer-sheet [data-save-notes]'); return t ? { deger: t.value, yer: t.placeholder, dugme: b.innerText.trim() } : null; }),
    p: p => p.evaluate(() => { const k = [...document.querySelectorAll('.itilen:not(.cikiyor)')].pop(); const t = k && k.querySelector('.lead-not-yaz'), b = k && k.querySelector('.lead-not .dg'); return t ? { deger: t.value, yer: t.placeholder, dugme: b.innerText.trim() } : null; }) },
  silSonra: {  // silmeden sonra açık ekranın başlığı ve müşterinin listede olup olmadığı
    canli: p => p.evaluate(ad => { const s = document.getElementById('rc-drawer-sheet'); const r = s && s.getBoundingClientRect(); if (!s || !(r.width > 1 && r.height > 1)) return 'kart kapalı'; const bas = ((s.querySelector('.rc-ds__title') || {}).innerText || '').replace(/[^\p{L}\s]/gu, '').trim(); const ld = !!s.querySelector('.rc-ld__status-chips'); const var_ = [...s.querySelectorAll('[data-lead]')].some(x => x.innerText.includes(ad)); return ld ? 'müşteri detayı açık' : bas + ' · ' + ad + (var_ ? ' listede' : ' listede yok'); }, lead.business_name),
    p: p => p.evaluate(ad => { const kok = document.querySelector('.sekme-kok:not([hidden])'); const it = kok && [...kok.querySelectorAll('.itilen:not(.cikiyor)')].pop(); const ld = !!(it && it.querySelector('.durum-cipler'));
      const bas = ((it || kok) && ((it || kok).querySelector('.nav-baslik, h1.buyuk, h1') || {}).innerText || '').trim(); const var_ = kok && [...kok.querySelectorAll('button.satir')].some(x => x.innerText.includes(ad)); return ld ? 'müşteri detayı açık' : bas + ' · ' + ad + (var_ ? ' listede' : ' listede yok'); }, lead.business_name) },
  tavsiye: { canli: p => p.evaluate(() => { const s = document.querySelector('#rc-drawer-sheet [data-tip-slot]'); return s ? s.innerText.replace(/\s+/g, ' ').trim() : null; }), p: p => p.evaluate(() => null) },
  mesajYer: { canli: p => p.evaluate(() => { const t = document.querySelector('#rc-drawer-sheet [data-msg-body]'), a = document.querySelector('#rc-drawer-sheet [data-dir].is-active'); return t ? (a ? a.innerText.trim() : '') + ' · ' + t.placeholder : null; }), p: p => p.evaluate(() => null) },
  mesajHata: { canli: p => p.evaluate(() => { const e = document.querySelector('#rc-drawer-sheet [data-err]'); return e && !e.hidden ? e.innerText.trim() : '(yok)'; }), p: p => p.evaluate(() => null) },
  kanal: { canli: p => p.evaluate(() => { const e = document.querySelector('#rc-drawer-sheet [data-msg-channel]'); return e ? [...e.options].map(o => o.text) : null; }), p: p => p.evaluate(() => null) },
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
// E1 deneme 3 · menü düğmesi (yazma kutusunun yanında; canlı #goCatalog "Menü" · P "Menüyü aç"): menü açılır
//   1280'de canlıda yan menü hep açık ve #goCatalog gizli (0×0, E0 envanteri): canlı tarafta dokunuş yok, menünün ekranda olup olmadığı ölçülür
A('E1.menu', 'E1', 'Menü (1280 canlıda yan menü hep açık, düğme gizli)', { ch: acCanli, ce: async s => { const g = s.p.locator('#goCatalog'); if (await g.isVisible()) await tikla(s.p, g, 900); }, ph: s => acP(s, 'a'), pe: s => tikla(s.p, s.p.locator('[aria-label="Menüyü aç"]:visible'), 900) }, ['ek'], { ek: 'menu', leadSayi: 0 });
// E1 deneme 2 · doğrulayıcının kör noktaları: ilk arama komutu (canlı rcIlkAramayiKur :3843-3866) · test modu bandı (:12315) · Durum çipleri (:12753) ·
//   Şunu dene (:12818) · açılışta görünürlük · kaydırınca ulaşılırlık. Hedef kitle: canlıda boşken ana ekran açılmaz; ".kural" adımlarında canlı kopyada
//   hedef kitle "·" (kısa adı boş, P kaydındaki gibi): aynı kod P'nin verisiyle aynı sonucu verir mi.
const E1A = { ch: acCanli, ph: s => acP(s, 'a') };
A('E1.0', 'E1', 'açılış · yazma kutusundaki ilk arama komutu (gönderilmez)', { ...E1A, ce: bos, pe: bos }, ['yazi', 'giden'], { leadSayi: 0 });
A('E1.0.kural', 'E1', 'ilk arama komutu: canlının kendi fonksiyonu P kaydının verisiyle', { ...E1A, ce: bos, pe: bos }, ['ek'], { ek: 'ilkKural', leadSayi: 0 });
A('E1.s', 'E1', 'hiçbir şey yazmadan Gönder', { ...E1A, ce: s => tikla(s.p, s.p.locator('#composerSend'), 2600), pe: s => tikla(s.p, s.p.locator('.ana-yazim [aria-label="Mesajı ilet"]'), 3200) }, ['ekran', 'giden', 'cevap'], { leadSayi: 0 });
A('E1.6b', 'E1', 'yaz "Merhaba" + Enter', { ...E1A, ce: async s => { await s.p.fill('#composerInput', 'Merhaba'); await s.p.press('#composerInput', 'Enter'); await s.p.waitForTimeout(2600); }, pe: async s => { await s.p.fill('.ana-yazim textarea', 'Merhaba'); await s.p.press('.ana-yazim textarea', 'Enter'); await s.p.waitForTimeout(3200); } }, ['ekran', 'giden', 'cevap'], { leadSayi: 0 });
A('E1.3.kural', 'E1', 'İlk müşteri adaylarını bul · canlıda hedef kitlenin kısa adı boş (P kaydındaki gibi)', { ...E1A, ce: s => tikla(s.p, s.p.locator('[data-step="lead"]'), 2600), pe: s => tikla(s.p, s.p.locator('.gorev', { hasText: 'İlk müşteri adaylarını bul' }), 3200) }, ['ekran', 'giden', 'cevap'], { leadSayi: 0, icp: '·' });
A('E1.bant', 'E1', 'açılış · test modu bandı', { ...E1A, ce: bos, pe: bos }, ['ek'], { ek: 'testBant', leadSayi: 0 });
A('E1.durum', 'E1', 'açılış · Durum çipleri', { ...E1A, ce: bos, pe: bos }, ['ek'], { ek: 'durumCip', leadSayi: 0 });
for (const ad of ['Mail', 'Test'])
  A('E1.durum.' + ad, 'E1', 'Durum › ' + ad, { ...E1A, ce: s => tikla(s.p, s.p.locator('.rc-welcome__core-chip', { hasText: ad }), 1400), pe: s => tikla(s.p, s.p.locator('.kd-durum .cip', { hasText: ad }), 1400) }, ['ekran', 'giden'], { leadSayi: 0 });
A('E1.dene', 'E1', 'açılış · Şunu dene çipleri', { ...E1A, ce: bos, pe: bos }, ['ek'], { ek: 'deneCip', leadSayi: 0 });
for (const [i, ad] of ['Bekleyenleri göster', 'Yeni müşteri adayı ara', 'Bugünün özeti', 'En sıcak 3 adaya e-posta taslağı'].entries())
  A('E1.dene.' + (i + 1), 'E1', 'Şunu dene › ' + ad, { ...E1A, ce: s => tikla(s.p, s.p.locator('.rc-welcome__chips .rc-welcome__chip', { hasText: ad }), 900), pe: s => tikla(s.p, s.p.locator('.kd-dene .cip', { hasText: ad }), 900) }, ['ekran', 'yazi', 'giden'], { leadSayi: 0 });
A('E1.dene.2.kural', 'E1', 'Şunu dene › Yeni müşteri adayı ara · canlıda hedef kitlenin kısa adı boş (P kaydındaki gibi)', { ...E1A, ce: s => tikla(s.p, s.p.locator('.rc-welcome__chips .rc-welcome__chip', { hasText: 'Yeni müşteri adayı ara' }), 900), pe: s => tikla(s.p, s.p.locator('.kd-dene .cip', { hasText: 'Yeni müşteri adayı ara' }), 900) }, ['yazi'], { leadSayi: 0, icp: '·' });
A('E1.gor.selam', 'E1', 'açılış · karşılama cümlesi görünür mü', { ...E1A, ce: bos, pe: bos }, ['ek'], { ek: 'gorSelam', leadSayi: 0 });
A('E1.gor.baslangic', 'E1', 'açılış · Başlangıç adımları görünür mü', { ...E1A, ce: bos, pe: bos }, ['ek'], { ek: 'gorBaslangic', leadSayi: 0 });
A('E1.gor.durum', 'E1', 'açılış · Durum çipleri görünür mü', { ...E1A, ce: bos, pe: bos }, ['ek'], { ek: 'gorDurum', leadSayi: 0 });
A('E1.ulas', 'E1', 'kaydırınca ulaşılır: karşılama · 3 adım · Durum · Şunu dene', { ...E1A, ce: bos, pe: bos }, ['ek'], { ek: 'ulas', leadSayi: 0 });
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
A('E3.kapat', 'E3', 'kartı kapat (canlı × · P Bitti)', { ...SM, ce: s => tikla(s.p, s.p.locator('#rc-drawer-sheet [data-close]'), 900), pe: s => tikla(s.p, s.p.locator('.tabaka.acik .tabaka-bas button', { hasText: 'Bitti' }), 900) }, ['kart', 'ekran', 'giden']);
// deneme 3: üç robotun BÜTÜN adımları (canlı RC_ROBOTLAR: 10 · 6 · 6 = 22; sayıyı E0 envanter kapısı sınar: canlıda ölçülmeyen adım düğmesi kalırsa çıkış 1)
const ADIM_SAY = { marketing: 10, automation: 6, business: 6 };
for (const [anahtar, ad] of [['marketing', 'Strategic Marketing'], ['automation', 'AI Automation'], ['business', 'Business Mastery']]) {
  const R = { ch: canliRobot(anahtar), ph: pRobot(ad) };
  for (let i = 0; i < ADIM_SAY[anahtar]; i++)
    A(anahtar === 'marketing' ? `E3.adim.${i}` : `E3.adim.${anahtar}.${i}`, 'E3', `${ad} · ${i + 1}. adım`, { ...R, ce: s => tikla(s.p, s.p.locator(`[data-rc-adim="${i}"]`), 3000), pe: s => tikla(s.p, s.p.locator('.tabaka.acik button.adim').nth(i), 3600) }, ['ekran', 'giden', 'cevap']);
  if (anahtar === 'marketing') continue;
  A(`E3.kural.satir.${anahtar}`, 'E3', `Kurallar · satırlar · ${ad}`, { ...R, ce: kurTik, pe: kurTik }, ['ekran', 'ek'], { kural: 'satir', ek: 'kuralPanel' });
  A(`E3.adimlar.${anahtar}`, 'E3', `Kurallar → Adımlar · ${ad}`, { ...R, ce: async s => { await kurTik(s); await adimTik(s); }, pe: async s => { await kurTik(s); await adimTik(s); } }, ['ekran', 'ek'], { kural: 'bos', ek: 'sekme' });
  A(`E3.kapat.${anahtar}`, 'E3', `kartı kapat · ${ad}`, { ...R, ce: s => tikla(s.p, s.p.locator('#rc-drawer-sheet [data-close]'), 900), pe: s => tikla(s.p, s.p.locator('.tabaka.acik .tabaka-bas button', { hasText: 'Bitti' }), 900) }, ['kart', 'ekran', 'giden']);
}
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
// E4 deneme 2 · durumun kaydı (canlı :7141-7171 PATCH leads.status; liste :6506 ve detay aynı kayıttan): durum dizisi → Geri → liste → yeniden aç → Recla'ya sor
const DIZI = ['kuyruk', 'cevap geldi', 'görüşüyor', 'kazanıldı', 'kayıp', 'randevu'];
const diziKos = async s => { for (const d of DIZI) { if (d === 'kazanıldı') s.kayit.cevap = IST.tutar; const [ce, pe] = durumTik(d); await (s.taraf === 'canli' ? ce : pe)(s); } };
const geriListe = s => s.taraf === 'canli' ? tikla(s.p, s.p.locator('#rc-drawer-sheet [data-back]'), 1800) : tikla(s.p, s.p.locator('.itilen:not(.cikiyor) .nav .geri'), 1400);
const yenidenAc = s => s.taraf === 'canli' ? tikla(s.p, s.p.locator('#rc-drawer-sheet [data-lead]', { hasText: lead.business_name }), 1800) : tikla(s.p, s.p.locator('.sekme-kok:not([hidden]) button.satir', { hasText: lead.business_name }), 1400);
const oneCikan = s => s.taraf === 'canli' ? tikla(s.p, s.p.locator('#rc-drawer-sheet .rc-ld__quick--hot'), 3000) : tikla(s.p, s.p.locator('.itilen:not(.cikiyor) .sor-cip.one'), 3600);
const iki = f => ({ ...MD, ce: f, pe: f });
A('E4.kalici.liste', 'E4', 'durum dizisi (kuyruk → … → kazanıldı 1500 → kayıp → randevu) → Geri: listede durum', iki(async s => { await diziKos(s); await geriListe(s); }), ['ek'], { ek: 'liste', lead: true });
A('E4.kalici.satir', 'E4', '… → Geri: listedeki satırın bütünü', iki(async s => { await diziKos(s); await geriListe(s); }), ['ek'], { ek: 'listeSatir', lead: true });
A('E4.kalici.detay', 'E4', '… → Geri → müşteriyi yeniden aç', iki(async s => { await diziKos(s); await geriListe(s); await yenidenAc(s); }), ['ek'], { ek: 'musteri', lead: true });
A('E4.kalici.sor', 'E4', "… → yeniden aç → Recla'ya sor › öne çıkan çip", iki(async s => { await diziKos(s); await geriListe(s); await yenidenAc(s); await oneCikan(s); }), ['ekran', 'giden', 'cevap'], { lead: true });
A('E4.gor.ac', 'E4', 'açılış · seçili durum görünür mü', { ...MD, ce: bos, pe: bos }, ['ek'], { ek: 'musteriGor', lead: true });
A('E4.gor.randevu', 'E4', '… → yeniden aç: seçili durum (randevu) görünür mü', iki(async s => { await diziKos(s); await geriListe(s); await yenidenAc(s); }), ['ek'], { ek: 'musteriGor', lead: true });
A('E4.yukle', 'E4', 'durum › randevu → sayfayı yeniden yükle → müşteri', { ...MD, ce: async s => { await durumTik('randevu')[0](s); await canliMusteri(s); }, pe: async s => { await durumTik('randevu')[1](s); await s.p.reload(); await s.p.waitForTimeout(2600); } }, ['ek'], { ek: 'musteri', lead: true });

// E4 deneme 3 · müşteri detayındaki öteki canlı işlevler (canlı renderLeadDetail :7020-7118). P'ye taşınanlar (ESIT3): skor · Harita · ilk mesaj · sil · Not.
const skorTik = s => s.taraf === 'canli' ? tikla(s.p, s.p.locator('#rc-drawer-sheet [data-edit-score]'), 1800) : tikla(s.p, s.p.locator('.itilen:not(.cikiyor) .skor-duzenle'), 1400);
for (const [id, cevap, ad] of [['E4.skor.iptal', null, 'skor ✎ · soru iptal'], ['E4.skor', '75', 'skor ✎ · 75'], ['E4.skor.kirp', '150', 'skor ✎ · 150 (0-100 arası)'], ['E4.skor.hata', 'abc', 'skor ✎ · sayı değil']])
  A(id, 'E4', ad, iki(async s => { if (cevap != null) s.kayit.cevap = cevap; await skorTik(s); }), ['soru', 'bildirim', 'ek'], { ek: 'skor', lead: true });
A('E4.skor.kalici', 'E4', 'skor 75 → Geri → yeniden aç', iki(async s => { s.kayit.cevap = '75'; await skorTik(s); await geriListe(s); await yenidenAc(s); }), ['ek'], { ek: 'skor', lead: true });
A('E4.harita', 'E4', 'Harita (bağlantı + dokunuş)', iki(async s => { const l = s.taraf === 'canli' ? s.p.locator('#rc-drawer-sheet a', { hasText: 'Harita' }) : s.p.locator('.itilen:not(.cikiyor) .hizli a', { hasText: 'Harita' }); await tikla(s.p, l, 1500); }), ['ek', 'dis'], { ek: 'harita', lead: true });
A('E4.ilkmesaj', 'E4', 'Recla ilk mesajı atsın (onayla & gönder akışı)', iki(s => s.taraf === 'canli' ? tikla(s.p, s.p.locator('#rc-drawer-sheet [data-recla-first]'), 3000) : tikla(s.p, s.p.locator('.itilen:not(.cikiyor) .lead-eylem button', { hasText: 'Recla ilk mesajı atsın' }), 3600)), ['ekran', 'giden', 'cevap'], { lead: true });
const silTik = s => s.taraf === 'canli' ? tikla(s.p, s.p.locator('#rc-drawer-sheet [data-lead-delete]'), 2200) : tikla(s.p, s.p.locator('.itilen:not(.cikiyor) .lead-sil'), 1800);
A('E4.sil.iptal', 'E4', "Bu lead'i sil · soru iptal", iki(silTik), ['soru', 'bildirim', 'ek'], { ek: 'silSonra', lead: true });
A('E4.sil', 'E4', "Bu lead'i sil · evet", iki(async s => { s.kayit.cevap = 'evet'; await silTik(s); }), ['soru', 'bildirim', 'ek'], { ek: 'silSonra', lead: true });
const notSec = s => s.taraf === 'canli' ? '#rc-drawer-sheet [data-notes]' : '.itilen:not(.cikiyor) .lead-not-yaz';
const notDug = s => s.taraf === 'canli' ? s.p.locator('#rc-drawer-sheet [data-save-notes]') : s.p.locator('.itilen:not(.cikiyor) .lead-not .dg');
const NOT = 'Pazartesi 10:00 ara';
A('E4.not.ac', 'E4', 'Not · açılış', iki(bos), ['ek'], { ek: 'not', lead: true });
A('E4.not.yaz', 'E4', 'Not · yaz (kaydetmeden, 0,4 sn)', iki(async s => { await s.p.fill(notSec(s), NOT); await s.p.waitForTimeout(400); }), ['bildirim', 'ek'], { ek: 'not', lead: true });
A('E4.not.kaydet', 'E4', 'Not · yaz + Notu kaydet', iki(async s => { await s.p.fill(notSec(s), NOT); await s.p.waitForTimeout(300); await tikla(s.p, notDug(s), 1200); }), ['bildirim', 'ek'], { ek: 'not', lead: true });
A('E4.not.kaydet2', 'E4', 'Not · yaz → odaktan çık (sessiz kayıt) → Notu kaydet', iki(async s => { await s.p.fill(notSec(s), NOT); await s.p.locator(notSec(s)).blur(); await s.p.waitForTimeout(900); await tikla(s.p, notDug(s), 600); }), ['bildirim', 'ek'], { ek: 'not', lead: true });
A('E4.not.oto', 'E4', 'Not · yaz, 3,3 sn bekle (kendiliğinden kayıt)', iki(async s => { await s.p.fill(notSec(s), NOT); await s.p.waitForTimeout(3300); }), ['bildirim', 'ek'], { ek: 'not', lead: true });
A('E4.not.bos', 'E4', 'Not · değişiklik yokken Notu kaydet', iki(s => tikla(s.p, notDug(s), 1200)), ['bildirim', 'ek'], { ek: 'not', lead: true });
A('E4.not.kalici', 'E4', 'Not · kaydet → Geri → yeniden aç', iki(async s => { await s.p.fill(notSec(s), NOT); await s.p.waitForTimeout(300); await tikla(s.p, notDug(s), 1200); await geriListe(s); await yenidenAc(s); }), ['ek'], { ek: 'not', lead: true });
// yalnız canlıda olan işlevler: canlı eylem koşulur, P tarafı "P'de yok" yazılır; gerekçe yalnız P tarafı "P'de yok" iken geçer
const yalnizCanli = (id, ad, ce, alanlar, o = {}) => A(id, 'E4', ad, { ...MD, ce, pe: async s => { s.kayit.pYok = true; } }, alanlar, { lead: true, ...o });
yalnizCanli('E4.kapat', 'kartı kapat (×)', s => tikla(s.p, s.p.locator('#rc-drawer-sheet [data-close]'), 1200), ['ekran']);
yalnizCanli('E4.tavsiye', "Recla'nın tavsiyesini al", s => tikla(s.p, s.p.locator('#rc-drawer-sheet [data-tip-gen]'), 2000), ['istek']);
yalnizCanli('E4.mesaj.kanal', 'Mesaj ekle (elle) · Kanal seçenekleri', bos, ['ek'], { ek: 'kanal' });
yalnizCanli('E4.mesaj.yon', 'Mesaj ekle (elle) · → Ben mesaj attım', s => tikla(s.p, s.p.locator('#rc-drawer-sheet [data-dir="out"]'), 600), ['ek'], { ek: 'mesajYer' });
yalnizCanli('E4.mesaj.yon.in', 'Mesaj ekle (elle) · → Ben mesaj attım → ← Müşteri cevap verdi', async s => { await tikla(s.p, s.p.locator('#rc-drawer-sheet [data-dir="out"]'), 400); await tikla(s.p, s.p.locator('#rc-drawer-sheet [data-dir="in"]'), 600); }, ['ek'], { ek: 'mesajYer' });
yalnizCanli('E4.mesaj.bos', 'Mesaj ekle (elle) · boşken Kaydet', s => tikla(s.p, s.p.locator('#rc-drawer-sheet [data-save-msg]'), 900), ['ek'], { ek: 'mesajHata' });
yalnizCanli('E4.mesaj.kaydet', 'Mesaj ekle (elle) · yaz + Kaydet (canlının yazdığı kayıtlar)', async s => { await s.p.fill('#rc-drawer-sheet [data-msg-body]', 'Fiyat nedir?'); await tikla(s.p, s.p.locator('#rc-drawer-sheet [data-save-msg]'), 1800); }, ['istek']);

// ── farkların gerekçesi (fark bu tabloda yoksa gerekçesiz sayılır → çıkış 1) ──
// anahtar: adım kimliği + ':' + alan · değer: gerekçe (metin) ya da (genişlik, canlı, P) → gerekçe | null: işlev yalnız beklenen desende gerekçe verir,
// başka bir değer gelirse fark gerekçesiz sayılır (gerekçe tablosu farkı örtmesin diye).
const js = v => { try { return JSON.parse(v); } catch { return null; } };
const dz = v => Object.values(js(v) || {});  // alanNorm dizileri {"0": …} nesnesine çevirir
const GEREKCE = {
  'E1.1:ek': 'Karşılama cümlesi: canlı "Yusuf, bugün ne yapalım?" (iş adı yok: main\'de .rc-welcome__hi{display:none} "Selam tek yerde", app/index.html:18110). P "Yusuf, CryptoHighway için bugün ne yapalım?": görevde korunacak karşılama bu cümle (SONUC S14 korunanlar) ve S14 (kullanıcı 28 Eyl 07:03, iş adı her ekranda). P geri alınmadı.',
  'E1.3:giden': 'Aynı kural, farklı veri: canlı "<hedef kitlenin kısa adı> segmentinde 10 yeni lead ara", kısa ad boşsa "Yeni lead ara" (app/index.html:12430 split("·")[0] · :12451). Canlıda hedef kitle boşken ana ekran hiç açılmıyor ("Üç satır, sonra arıyorum" formu, ölçüldü), bu yüzden canlı kopyada dolu. P\'deki CryptoHighway kaydında hedef kitle yok (C akışı "Kime ████ kayıtta yok"); uydurulmadı. P aynı kuralla (icpKisa) "Yeni lead ara" gönderir; canlı kısa adı boş hâlde de aynısını gönderir (E1.3.kural, ölçüldü).',
  // ── deneme 2 ──
  'E1.0:yazi': 'Aynı kural (canlı rcIlkAramayiKur :3843-3866 ↔ P ilkArama), farklı veri: canlı kopyanın kaydında ne satılıyor "Oyun" + kime "Kripto oyuncuları" + nerede "İstanbul" (canlıda üçü dolu değilse ana ekran açılmaz, :3890); P\'nin CryptoHighway kaydında yalnız ne satılıyor var ("App Store strateji oyunu", C akışı · cryptohighway.md:4), kime ve şehir yok, uydurulmadı. Canlının kendi fonksiyonu P\'nin verisiyle aynı komutu kurar (E1.0.kural, ölçüldü). Görünüm: P\'de dokunulmamış komut tek satır, dokununca büyür (P\'de üstte prototip şeridi + Recla Beyni bandı + renk anahtarı; büyüyen kutu 375\'te karşılama cümlesini örtüyordu).',
  'E1.s:giden': 'E1.0 ile aynı: giden, kutudaki ilk arama komutu; komutun kendisi veriden (canlı kopya "Oyun · Kripto oyuncuları · İstanbul", P kaydı "App Store strateji oyunu"). İki tarafta sohbet açılır, komut gider, robot cevap verir (ekran · cevap aynı).',
  'E1.dene.2:yazi': 'Aynı kural, farklı veri (E1.3 ile aynı): canlı "<hedef kitlenin kısa adı> segmentinde 10 yeni lead ara" (:12821), P kaydında hedef kitle yok → "Yeni lead ara". Canlı kısa adı boş hâlde de "Yeni lead ara" yazar (E1.dene.2.kural, ölçüldü).',
  'E1.durum.Mail:ekran': (w, c, p) => /^kart: ?Ayarlar$/.test(c) && p === 'sayfa:Ayarlar' ? 'Açılan ekran aynı: Ayarlar. Canlı Ayarlar\'ı alt kart (sheet) olarak açar, P aynı adlı sayfayı iter (P4 gezinme dili, S3 Claude iPhone). P Ayarlar\'ında Kanallar › Mail satırı Gmail bağlantısına (Araçlar) götürür; canlıda mail kanalı Ayarlar kartının içinde.' : null,
  'E1.gor.selam:ek': (w, c, p) => w >= 960 && c === 'görünür' && p === 'örtülü' ? 'P /app masaüstünde telefon çerçevesinde (S3 Claude iPhone; 1280×812\'de ekran 536 px): üst çubuk 110 + yazma kutusu 322 px (PB v2: sistem seç S4 28 Eyl 22:34 · Kaynak izi 17:14) → içerik alanı 104 px; 40 px karşılama cümlesi (S3 ölçeği 375: 30 · 1280: 40) açılışta kutunun altında kalır. Cümle metni aynı ve bir kaydırmada görünür (E1.ulas); 375\'te açılışta görünür (ölçüldü). Çerçeve, başlık ölçeği ve yazma kutusu başka S maddelerinin kararı, bu maddede değiştirilmedi.' : null,
  'E1.gor.baslangic:ek': (w, c, p) => dz(c).length === 3 && dz(c).every(x => x === 'görünür') && dz(p).length === 3 && dz(p).every(x => x === 'örtülü' || x === 'ekran dışı') ? 'Sıra canlıyla aynı (karşılama → test bandı → Başlangıç adımları → Durum → Şunu dene), ama P\'de üstte yalnız prototipte olan katmanlar var: prototip şeridi + Recla Beyni bandı (S5) + renk anahtarı (S11-2, kural 6) 375\'te 227 px, iş bandı (S14 "iş adı her ekranda") 63 px, 1280\'de telefon çerçevesi (E1.gor.selam). Üç adım açılışta yazma kutusunun altında; bir kaydırmada görünür ve basılır (E1.ulas · E1.3 · E1.4 · E1.5, ölçüldü).' : null,
  'E1.gor.durum:ek': (w, c, p) => dz(c).length === 2 && dz(p).length === 2 && dz(p).every(x => x === 'ekran dışı' || x === 'örtülü') ? `Durum çipleri açılışta canlıda "${dz(c)[0]}" (${dz(c)[0] === 'görünür' ? 'ilk ekranda' : 'yazma kutusunun arkasında'}), P\'de "${dz(p)[0]}": P\'de sıra aynı ama üstteki prototip katmanları (E1.gor.baslangic) yüzünden aşağıda. İki tarafta da bir kaydırmada görünür ve basılır (E1.ulas · E1.durum.*, ölçüldü).` : null,
  'E3.kapat:ekran': (w, c, p) => c === 'ana ekran' && p === 'sayfa:Robot' ? 'Kart kapanınca açıldığı yere döner: canlıda robot kartının görünür bir girişi yok (robot düğmeleri gizli çekmecede, 0×0; kart ölçümde canlının kendi rcRobotAc işleviyle ana ekrandan açıldı), P\'de kart Robot sayfasındaki satırdan açılır (S4 28 Eyl 06:47 "Robot … seçili robot yazacak"). P\'deki "Bu robotla çalış" düğmesi de bu yüzden P\'ye özgü (S4).' : null,
  'E4.kalici.satir:ek': (w, c, p) => { const d = t => (String(t).replace(lead.business_name, '').match(/yeni|kuyruk|ulaşıldı|cevap geldi|görüşüyor|randevu|kazanıldı|kayıp/) || [])[0]; return d(c) && d(c) === d(p) ? `Satırdaki durum aynı ("${d(c)}", E4.kalici.liste). Satır biçimi farklı: canlı "#kısa kimlik · ad · skor · durum · ilçe · iletişim · son hareket", P "harf · ad · durum · tür · ilçe · aşama çizgisi" (P4 liste tasarımı, S3). P kaydında skor, iletişim ve son hareket zamanı yok (örnek aday), uydurulmadı.` : null; },
  'E4.gor.randevu:ek': (w, c, p) => w >= 960 && c === 'görünür' && p === 'örtülü' ? 'P telefon çerçevesinde (1280×812\'de içerik alanı 341 px): Durum grubu başlığın hemen altında (canlı sırası) ama sekiz çip iki sıra; "randevu" ikinci sırada, sekme çubuğunun arkasında. İlk sıra açılışta görünür (E4.gor.ac); ikinci sıra bir kaydırmada. 375\'te ikisi de açılışta görünür (ölçüldü).' : null,
  'E4.yukle:ek': (w, c, p) => (js(c) || {}).secili === 'randevu' && (js(p) || {}).secili === 'yeni' ? 'P veritabanına bağlı değil: durum işin kaydına (sayfa belleği) yazılır; aynı oturumda liste ve yeniden açılan detay aynı kayıttan okur (E4.kalici.*, ölçüldü). Sayfa yeniden yüklenince P\'nin bütün kaydı (onay · sohbet · müşteri) örnek hâline döner; canlı veritabanına yazdığı için durum kalır. Prototipte kalıcı kayıt yok (hesap · veritabanı yok).' : null,
  'E1.5:ekran': 'Gmail bağlama: canlı sayfadan çıkıp Google izin akışına gider (Supabase auth/v1/authorize; ölçümde istek yerelde karşılandı, Google\'a gidilmedi). Prototipte hesap/izin akışı yok (güvenlik kuralı: hesap açma ve OAuth izni yok); P aynı dokunuşta Araçlar sayfasını açar (Gmail · Göndermek için bağla).',
  'E1.8:ekran': '+ düğmesi: canlı doğrudan görsel seçme penceresi açar (yalnız görsel, en çok 4). P yazma kutusu PB v2 (S3 "claude iphone gibi" 28 Eyl 22:32 · S4 select system 22:34): + "Bağlam ekle" kartını açar, kartta Dosya ve Kamera var. Seçim penceresi bir dokunuş sonra.',
  'E1.8:dosya': 'Aynı sebep (E1.8): canlıda seçme penceresi ilk dokunuşta, P\'de Bağlam ekle kartındaki Dosya satırında.',
  'E1.9:ekran': 'Mikrofon: canlı tarayıcının konuşma tanımasını yerinde başlatır; P (PB v2, S3) "Sesle yaz" kartını açar. Prototipte ses kaydı yok (izin istemez).',
  'E1.9:bildirim': 'Aynı sebep (E1.9).',
  'E4.sor.email:ekran': 'Canlı kusuru: "Recla\'ya sor" çipi detay sayfasını kaldırır ama body.rc-page-active kalır (sheet.remove(), app/index.html:7283), sohbet gizli ve ekran boş kalır; istem yine gider. P canlının amacını yapar (kod yorumu :7291 "Home\'a dön ve composer\'ı doldur + submit"): sohbet açılır. Canlının kusuru P\'ye kopyalanmadı.',
};
for (const k of ['research', 'angle', 'risk', 'reply']) GEREKCE[`E4.sor.${k}:ekran`] = GEREKCE['E4.sor.email:ekran'];
GEREKCE['E4.kalici.sor:ekran'] = GEREKCE['E4.sor.email:ekran'];
GEREKCE['E1.durum.Test:ekran'] = GEREKCE['E1.durum.Mail:ekran'];
// ── deneme 3 ──
GEREKCE['E4.ilkmesaj:ekran'] = (w, c, p) => /^boş/.test(c) && p === 'sohbet' ? 'Canlı kusuru (E4.sor ile aynı kod yolu, :7358-7370): "Recla ilk mesajı atsın" detay kartını kaldırır ama body.rc-page-active kalır; sohbet gizli, ekran boş; istem yine gider ve robot cevap verir. P canlının amacını yapar: sohbet açılır. Kusur P\'ye kopyalanmadı.' : null;
for (const k of ['E3.kapat.automation', 'E3.kapat.business']) GEREKCE[k + ':ekran'] = GEREKCE['E3.kapat:ekran'];
const PYOK = "P'de yok";
const yalniz = metin => (w, c, p) => p === PYOK ? metin : null;
GEREKCE['E4.kapat:ekran'] = yalniz('Gezinme modeli: canlı müşteri detayı alt kart (sheet); × kartı kapatıp ana ekrana, ← Geri listeye döner (iki çıkış). P\'de detay itilen sayfa (P4 gezinme dili, S3 Claude iPhone): tek çıkış Geri → Müşteriler (E4.kalici.* ile ölçüldü, iki tarafta liste); ana ekrana sekme çubuğundaki Sohbet ile tek dokunuşta gidilir.');
GEREKCE['E4.tavsiye:istek'] = yalniz('Canlı tavsiyeyi sunucuda yapay zekâya yazdırır (POST claude-proxy/lead-tip, app/index.html:7176-7212; ölçümde istek yerelde karşılandı). P veritabanına ve yapay zekâya bağlı değil; sahte tavsiye metni üretilmedi (kural 12). Aynı yerde P4\'ün "Recla notu" var (robotun bu müşteri için notu + geri bildirim çubuğu, E2 ile aynı çubuk). P\'ye taşınmadı.');
const MESAJ_G = 'Mesaj ekle (elle): canlı, müşteriden gelen ya da kullanıcının attığı mesajı messages tablosuna kanal kimliğiyle yazar ve durumu bağlar (gelen → cevap geldi; giden + yeni → ulaşıldı; app/index.html:7424-7465); yön düğmeleri yer tutucuyu değiştirir, boşken "Boş mesaj kaydedilmez." der. P\'de kanal kaydı yok (hesap ve kanal bağlama prototipte yok, E1.5 ile aynı sebep); P4 müşteri detayındaki Mesajlaşma Recla sohbet kaydından okunur ("Mesajlaşmayı aç"). Madde tanımının (8 durum + Recla\'ya sor) dışında; P\'ye taşınmadı, ayrı madde adayı.';
for (const k of ['E4.mesaj.kanal:ek', 'E4.mesaj.yon:ek', 'E4.mesaj.yon.in:ek', 'E4.mesaj.bos:ek', 'E4.mesaj.kaydet:istek']) GEREKCE[k] = yalniz(MESAJ_G);

// ── koşu ──
async function kos(adim, w, taraf, lead) {
  const s = await baglam(w, taraf, { ...adim.o, lead: adim.o.lead ? lead : null }); s.taraf = taraf; s.w = w;
  const kayit = { ekran: null };
  try {
    await (taraf === 'canli' ? adim.f.ch : adim.f.ph)(s);
    const once = await imza(s, s.p); const dbOnce = s.kayit.db.length;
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
    kayit.istek = [...new Set(s.kayit.db.slice(dbOnce).map(x => x.split(' ').slice(0, 2).join(' ')).filter(x => !/ \/auth\/v1\//.test(x)))].join(' | ') || '(yok)';
    if (adim.o.ek && !s.kayit.pYok) { const e = typeof adim.o.ek === 'string' ? EK[adim.o.ek] : EK.gbDugme(adim.o.ek); kayit.ek = await e[taraf](s.p); if (adim.o.ilkSatir && typeof kayit.ek === 'string') kayit.ek = kayit.ek.split(/(?<=\.)\s/)[0]; }
    if (s.kayit.pYok) for (const a of adim.alanlar) kayit[a] = "P'de yok";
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
  return { id: m[2], short_id: 12, business_name: ad, segment: m[3], district: m[4], status: durum, score: null, email: null, phone: null, website: null, source: 'ornek', raw: {}, reader_claud_tip: null, system_id: null, created_at: new Date().toISOString(), updated_at: new Date().toISOString() };
}
const lead = await pLead();
{ const s = await baglam(1280, 'p'); s.taraf = 'p'; await acP(s, 'a');
  pIs = await s.p.evaluate(() => { const i = window.__rcApp && window.__rcApp.is; return i ? { ad: i.ad, ne: i.teklif || i.tur || '', icp: i.icp || '', sehir: i.sehir || '' } : null; });
  await s.c.close(); kunye.p_is = pIs; }
kunye.lead = { id: lead.id, ad: lead.business_name, segment: lead.segment, ilce: lead.district, durum: lead.status, kaynak: kunye.lead_kaynak || 'P lead bağlamı' }; delete kunye.lead_kaynak;

const satirlar = [];
for (const w of GEN) for (const adim of ADIMLAR) {
  if (SADECE && !SADECE.has(adim.ekran) && !SADECE.has(adim.id)) continue;
  const [c, p] = await Promise.all([kos(adim, w, 'canli', lead), kos(adim, w, 'p', lead)]);
  const alanlar = adim.alanlar.map(alan => {
    const cv = alanNorm(alan, c[alan]), pv = alanNorm(alan, p[alan]);
    const esit = cv === pv; const G = GEREKCE[adim.id + ':' + alan]; const g = esit ? undefined : typeof G === 'function' ? G(w, cv, pv) || undefined : G;
    return { alan, canli: cv, p: pv, sonuc: c.kor || p.kor ? 'kör' : esit ? 'aynı' : g ? 'fark · gerekçeli' : 'fark · GEREKÇESİZ', gerekce: esit ? undefined : g };
  });
  const sat = { w, id: adim.id, ekran: adim.ekran, ad: adim.ad, alanlar, kor: c.kor || p.kor ? { canli: c.kor, p: p.kor } : undefined, canliDb: c.db, hata: [...(c.hata || []), ...(p.hata || [])] };
  satirlar.push(sat);
  const ozet = alanlar.map(a => a.sonuc === 'aynı' ? '✓' : a.sonuc === 'kör' ? '████' : a.sonuc.startsWith('fark · g') ? '≈' : '✗').join('');
  console.log(`${w} ${adim.id.padEnd(20)} ${ozet.padEnd(4)} ${adim.ad}`);
  for (const a of alanlar) if (a.sonuc !== 'aynı') console.log(`     ${a.sonuc} · ${a.alan}\n       canlı: ${a.canli.slice(0, 260)}\n       P    : ${a.p.slice(0, 260)}`);
  if (sat.kor) console.log('     KÖR', JSON.stringify(sat.kor));
}

// ── E0 envanter kapısı (deneme 3): dört ekranda görünen her etkileşimli öğe → ölçülen adım ya da yazılı gerekçe ──
// Öğe: button · a[href] · input · textarea · select · [role=button] · [tabindex] …, boyutlu ve görünür (kaydırınca ulaşılır olanlar dahil), iç içe olanın dıştakisi.
// Bağlanmayan öğe "ölçülmemiş" sayılır (çıkış 1). Bağlanan adım ADIMLAR'da olmalı (yoksa çıkış 1).
const DUG = kokSec => { const kok = kokSec ? document.querySelector(kokSec) : document.body; if (!kok) return ['KÖK YOK ' + kokSec];
  const sec = 'button, a[href], [role="button"], input:not([type="hidden"]), textarea, select, summary, [onclick], [data-step], [data-core-act], [data-status], [data-quick], [data-lead], [data-rx], [data-fb], [data-rc-sek], [data-rc-adim], [data-close], [data-back], [tabindex]:not([tabindex="-1"])';
  const out = []; const adimlar = [...kok.querySelectorAll('button.adim')];
  for (const e of kok.querySelectorAll(sec)) { const r = e.getBoundingClientRect(); const cs = getComputedStyle(e);
    if (!(r.width > 0 && r.height > 0) || cs.visibility === 'hidden') continue;
    if (e.parentElement && e.parentElement.closest(sec) && kok.contains(e.parentElement.closest(sec))) continue;
    const d = [...e.attributes].filter(a => a.name.startsWith('data-') || ['id', 'aria-label', 'href', 'type', 'class'].includes(a.name)).map(a => a.name + '=' + a.value.slice(0, 50)).join(' ');
    out.push(e.tagName.toLowerCase() + ' «' + (e.innerText || e.value || e.placeholder || '').replace(/\s+/g, ' ').trim().slice(0, 60) + '» ' + d + (adimlar.includes(e) ? ' sira=' + adimlar.indexOf(e) : '')); }
  return out; };
const KOKSEC = {
  e2c: () => { const b = [...document.querySelectorAll('#rc-stream .rc-bub[data-role="assistant"]')].pop(); if (!b) return '#yok'; b.id = '__bb'; return '#__bb'; },
  e2p: () => { const g = [...document.querySelectorAll('.itilen:not(.cikiyor) .gb')].pop(); if (!g) return '#yok'; g.parentElement.id = '__gb'; return '#__gb'; },
  e4p: () => { const x = [...document.querySelectorAll('.itilen:not(.cikiyor)')].pop(); if (!x) return '#yok'; x.id = '__md'; return '#__md'; },
};
const ENV = [
  { id: 'E0.E1', ekran: 'E1', ad: 'karşılama + yazma kutusu (sayfanın tamamı)', ch: acCanli, ph: s => acP(s, 'a'), ck: null, pk: null, o: { leadSayi: 0 } },
  { id: 'E0.E2', ekran: 'E2', ad: 'son robot mesajı + geri bildirim çubuğu', ch: async s => { await canliCevap(s); await s.p.locator('#rc-stream .rc-bub[data-role="assistant"]').last().hover(); await s.p.waitForTimeout(300); }, ph: pCevap, ck: 'e2c', pk: 'e2p', o: {} },
  ...[['marketing', 'Strategic Marketing'], ['automation', 'AI Automation'], ['business', 'Business Mastery']].map(([k, ad]) => ({ id: 'E0.E3.' + k, ekran: 'E3', robot: k, ad: 'robot kartı · ' + ad, ch: canliRobot(k), ph: pRobot(ad), ck: '#rc-drawer-sheet', pk: '.tabaka.acik', o: {} })),
  { id: 'E0.E4', ekran: 'E4', ad: 'müşteri detayı', ch: canliMusteri, ph: pMusteri, ck: '#rc-drawer-sheet', pk: 'e4p', o: { lead: true } },
];
// gerekçeler (yalnız bir tarafta olan ya da korunan dört ekranın dışında kalan öğeler)
const G_KABUK = 'Uygulama kabuğu (yan menü), korunan dört ekranın parçası değil: P\'de menü kullanıcının adlarıyla yeniden kuruldu (S4, 28 Eyl 06:47 · 06:50: Recla · Sistemler · Robot · İşler · Onay · Aktif İşler). Müşteriler satırı ölçümde E4\'e giriş yolu olarak kullanıldı (canlı menü › Müşteriler › satır).';
const G_PROTO = 'Prototip katmanı (yalnız prototipte, ürünün parçası değil): şerit Gezin · Aa · senaryo A/B/C (S14 28 Eyl 07:03 "2-3 çeşit prototip") · palet/tema ve #FF0033 anahtarı (S16 · S11 kural 6) · Recla Beyni bandı (S5). Canlıda karşılığı olmaz.';
const G_MENU_P = 'P\'nin yan menüsü ve üst çubuğu (S4, 28 Eyl 06:47 · 06:50 · 22:34: yatay üçgen + Recla · iş seçici · Sistemler · Robot · İşler · Onay · Aktif İşler · Yeni iş; S6 "her yerde her yeri gezebilmeliyim" arama). Kabuk; korunan dört ekranın parçası değil.';
const G_IS_P = 'İş adı ve iş seçici (S14: CryptoHighway tek iş, 28 Eyl 15:03; "içine işyeri ve ya proje entegre edilmiş gibi", 07:03): P\'de iş adı her ekranda; canlıda iş seçici yok.';
const G_SISTEM_P = 'İşin sistemleri ve projesi (S14 07:03 "işyeri ve ya proje entegre edilmiş gibi": App Store · site · Satoshi\'s Keyboard projesi) ve MONEY IN kartı (S14 · MONEY IN FIRST): yalnız P\'de, canlıda karşılığı yok.';
const G_SEKME_P = 'P\'nin alt sekme çubuğu (P4 gezinme, S3 Claude iPhone): Sohbet · Onay · Cevaplar · Müşteriler · Daha. Canlıda aynı yerler yan menüde (kabuk). Müşteriler sekmesi ölçümde E4\'e giriş yolu.';
const G_SISTEMSEC_P = 'Yazma kutusundaki sistem seçici (S4 "select system", 28 Eyl 22:34): yalnız P\'de.';
const G_KART_P = 'Robot mesajındaki MONEY IN yolu kartı (P4 sohbeti, S14 MONEY IN): yalnız P\'de; canlıda sohbet cevabı düz metin.';
const G_ROBOTSEC_P = '"Bu robotla çalış" (S4 28 Eyl 06:47 "Robot … seçili robot yazacak"): P\'de robot seçimi karttan; canlıda robot kartının görünür bir girişi yok (E3.kapat gerekçesi).';
const G_P4_MD = 'P4 müşteri detayının kendi parçaları (S3 Claude iPhone · S14 müşteri gözüyle): Sohbet · Ara · Randevu · Mesajlaşmayı aç · Recla ile ilerle (sohbet kaydını ve arama/randevu kartlarını açar) ve "Recla notu" (robotun müşteri notu + E2 ile aynı geri bildirim çubuğu). Canlıda aynı yerde tavsiye (E4.tavsiye) ve kanal düğmeleri var.';
const hepsi = ids => ids;  // okunurluk
const ESLE = {
  canli: [
    [/id=dz-side-new|data-dz-go=|data-dz-sheet=/, { g: G_KABUK }],
    [/id=goCatalog/, 'E1.menu'],
    [/data-step=lead/, 'E1.3,E1.3.kural'], [/data-step=batch/, 'E1.4'], [/data-step=email/, 'E1.5'],
    [/«[^»]*Mail».* data-core-act=/, 'E1.durum.Mail'], [/«[^»]*Test».* data-core-act=/, 'E1.durum.Test'],
    [/«Bekleyenleri göster».* data-prefill/, 'E1.dene.1'], [/«Yeni müşteri adayı ara».* data-prefill/, 'E1.dene.2,E1.dene.2.kural'], [/«Bugünün özeti».* data-prefill/, 'E1.dene.3'], [/«En sıcak 3 adaya e-posta taslağı».* data-prefill/, 'E1.dene.4'],
    [/id=composerInput/, 'E1.0,E1.6,E1.7'], [/id=composerClear/, 'E1.7'], [/id=rc-plus/, 'E1.8'], [/id=rc-mic/, 'E1.9'], [/id=composerSend/, 'E1.6,E1.s'],
    [/rc-bub__copy|^button «⧉»/, 'E2.1'], [/data-fb=up/, 'E2.2'], [/data-fb=down/, 'E2.3'], [/data-rx=rewrite/, 'E2.4,E2.5'], [/data-rx=shorter/, 'E2.6'], [/data-rx=aggressive/, 'E2.7'], [/data-rx=concrete/, 'E2.8'],
    [/data-rc-sek=adim/, (m, e) => e.robot === 'marketing' ? 'E3.adimlar' : 'E3.adimlar.' + e.robot], [/data-rc-sek=kural/, (m, e) => e.robot === 'marketing' ? 'E3.kural.hata,E3.kural.bos,E3.kural.satir' : 'E3.kural.satir.' + e.robot],
    [/data-rc-adim=(\d+)/, (m, e) => e.robot === 'marketing' ? 'E3.adim.' + m[1] : `E3.adim.${e.robot}.${m[1]}`],
    [/data-close=/, (m, e) => e.ekran === 'E4' ? 'E4.kapat' : e.robot === 'marketing' ? 'E3.kapat' : 'E3.kapat.' + e.robot],
    [/data-back=/, 'E4.kalici.liste,E4.kalici.detay'], [/data-edit-score=/, 'E4.skor,E4.skor.iptal,E4.skor.kirp,E4.skor.hata,E4.skor.kalici'], [/data-tip-gen=/, 'E4.tavsiye'], [/href=https:\/\/www\.google\.com\/maps/, 'E4.harita'],
    [/data-status=discovered/, 'E4.durum.yeni'], [/data-status=queued/, 'E4.durum.kuyruk'], [/data-status=reached/, 'E4.durum.ulaşıldı'], [/data-status=replied/, 'E4.durum.cevap geldi'],
    [/data-status=in_conversation/, 'E4.durum.görüşüyor'], [/data-status=booked/, 'E4.durum.randevu'], [/data-status=won/, 'E4.durum.kazanıldı,E4.kazanildi.tutar'], [/data-status=lost/, 'E4.durum.kayıp'],
    [/data-quick=email/, 'E4.sor.email'], [/data-quick=research/, 'E4.sor.research'], [/data-quick=angle/, 'E4.sor.angle'], [/data-quick=risk/, 'E4.sor.risk'], [/data-quick=reply/, 'E4.sor.reply'], [/data-quick=(followup|close|postmortem)/, 'E4.kalici.sor'],
    [/data-recla-first=/, 'E4.ilkmesaj'], [/data-lead-delete=/, 'E4.sil,E4.sil.iptal'], [/data-notes=/, 'E4.not.yaz,E4.not.oto,E4.not.kalici'], [/data-save-notes=/, 'E4.not.kaydet,E4.not.kaydet2,E4.not.bos'],
    [/data-dir=/, 'E4.mesaj.yon,E4.mesaj.yon.in'], [/data-msg-channel=/, 'E4.mesaj.kanal'], [/data-msg-body=/, 'E4.mesaj.kaydet'], [/data-save-msg=/, 'E4.mesaj.bos,E4.mesaj.kaydet'],
  ],
  p: [
    [/href=\/beyin|data-rc-gezin|aria-label=Görünüm|id=rc-senaryo|FF0033 anahtarı|id=rc-palet|id=rc-tema|^button «#FF0033»|^button «Mevcut \/app»|^button «▶ tekrar»|^button «[ABC] · /, { g: G_PROTO }],
    [/aria-label=Menüyü aç/, 'E1.menu'],
    [/aria-label=İş seçici|aria-label=CryptoHighway · iş değiştir/, { g: G_IS_P }],
    [/aria-label=Recla · recla\.app|aria-label=Ara$|aria-label=Yeni iş|aria-label=Yusuf|^button «(Sistemler|Robot|İşler|Onay|Aktif İşler|Sabah özeti|Yeni iş|Tümü)(»| )/, { g: G_MENU_P }],
    [/aria-label=İlk müşteri adaylarını bul/, 'E1.3,E1.3.kural'], [/aria-label=İlk taslağı hazırla/, 'E1.4'], [/aria-label=Göndermek için Gmail/, 'E1.5'],
    [/«Mail» class=cip kd-/, 'E1.durum.Mail'], [/«Test» class=cip kd-test/, 'E1.durum.Test'],
    [/«Bekleyenleri göster» class=cip/, 'E1.dene.1'], [/«Yeni müşteri adayı ara» class=cip/, 'E1.dene.2,E1.dene.2.kural'], [/«Bugünün özeti» class=cip/, 'E1.dene.3'], [/«En sıcak 3 adaya e-posta taslağı» class=cip/, 'E1.dene.4'],
    [/^button «(App Store|cryptohighway\.app|ch1\.online|Satoshi's Keyboard|Değiştir|MONEY IN yolunu seç)»/, { g: G_SISTEM_P }],
    [/^textarea .*aria-label=Mesaj\b/, 'E1.0,E1.6,E1.7'], [/aria-label=Temizle/, 'E1.7'], [/aria-label=Ekle\b/, 'E1.8'], [/aria-label=Sistem seç/, { g: G_SISTEMSEC_P }], [/aria-label=Sesle yaz/, 'E1.9'], [/aria-label=Mesajı ilet/, 'E1.6,E1.s'],
    [/^button «(Sohbet|Onay|Cevaplar|Müşteriler|Daha)( \d+)?» (class=sekme|aria-label=|$)/, { g: G_SEKME_P }],
    [/aria-label=Kopyala/, (m, e) => e.ekran === 'E4' ? { g: G_P4_MD } : 'E2.1'], [/aria-label=İyi(?= |$)/, (m, e) => e.ekran === 'E4' ? { g: G_P4_MD } : 'E2.2'], [/aria-label=Kötü(?= |$)/, (m, e) => e.ekran === 'E4' ? { g: G_P4_MD } : 'E2.3'],
    [/^button «Yeniden»/, (m, e) => e.ekran === 'E4' ? { g: G_P4_MD } : 'E2.4,E2.5'], [/^button «Kısalt»/, (m, e) => e.ekran === 'E4' ? { g: G_P4_MD } : 'E2.6'],
    [/^button «Daha agresif»/, (m, e) => e.ekran === 'E4' ? { g: G_P4_MD } : 'E2.7'], [/^button «Somutlaştır»/, (m, e) => e.ekran === 'E4' ? { g: G_P4_MD } : 'E2.8'],
    [/^button «Yolları gör»/, { g: G_KART_P }],
    [/^button «Bitti»/, (m, e) => e.robot === 'marketing' ? 'E3.kapat' : 'E3.kapat.' + e.robot],
    [/^button «Adımlar»/, (m, e) => e.robot === 'marketing' ? 'E3.adimlar' : 'E3.adimlar.' + e.robot], [/^button «Kurallar»/, (m, e) => e.robot === 'marketing' ? 'E3.kural.hata,E3.kural.bos,E3.kural.satir' : 'E3.kural.satir.' + e.robot],
    [/ sira=(\d+)$/, (m, e) => e.robot === 'marketing' ? 'E3.adim.' + m[1] : `E3.adim.${e.robot}.${m[1]}`],
    [/^button «(Şu an bu robot çalışıyor|Bu robotla çalış)»/, { g: G_ROBOTSEC_P }],
    [/aria-label=Geri: Müşteriler/, 'E4.kalici.liste,E4.kalici.detay'], [/class=skor-duzenle/, 'E4.skor,E4.skor.iptal,E4.skor.kirp,E4.skor.hata,E4.skor.kalici'],
    [/^button «(yeni|kuyruk|ulaşıldı|cevap geldi|görüşüyor|randevu|kazanıldı|kayıp)» .*class=durum-cip/, m => 'E4.durum.' + m[1]],
    [/^button «İlk mail yaz» .*class=sor-cip/, 'E4.sor.email'], [/^button «Araştır» .*class=sor-cip/, 'E4.sor.research'], [/^button «Satış açısı» .*class=sor-cip/, 'E4.sor.angle'], [/^button «Risk» .*class=sor-cip/, 'E4.sor.risk'],
    [/^button «Cevap önersin» .*class=sor-cip/, 'E4.sor.reply'], [/^button «(Takip mesajı yaz|Kapama mesajı yaz|Post-mortem analiz|Mail)» .*class=sor-cip/, 'E4.kalici.sor'],
    [/^a «Harita» href=https:\/\/www\.google\.com\/maps/, 'E4.harita'], [/^button «Recla ilk mesajı atsın/, 'E4.ilkmesaj'], [/class=dg sade tam lead-sil/, 'E4.sil,E4.sil.iptal'],
    [/class=lead-not-yaz/, 'E4.not.yaz,E4.not.oto,E4.not.kalici'], [/^button «(Notu kaydet|✓ Kaydedildi)» class=dg sade tam/, 'E4.not.kaydet,E4.not.kaydet2,E4.not.bos'],
    [/^button «(Sohbet|Ara|Randevu|Mesajlaşmayı aç|Recla ile ilerle)»/, (m, e) => e.ekran === 'E4' ? { g: G_P4_MD } : null],
  ]
};
const ADIM_ID = new Set(ADIMLAR.map(a => a.id));
const esle = (taraf, d, e) => {
  for (const [re, h] of ESLE[taraf]) { const m = d.match(re); if (!m) continue; const x = typeof h === 'function' ? h(m, e) : h; if (x == null) continue;
    if (typeof x === 'object') return { gerekce: x.g };
    const ids = x.split(','); const yok = ids.filter(i => !ADIM_ID.has(i)); return yok.length ? { hata: 'adım yok: ' + yok.join(',') } : { adim: ids.join(' · ') }; }
  return { eslenmemis: true };
};
const envSatir = [];
if (!SADECE || SADECE.has('E0') || ENV.some(e => SADECE.has(e.id)))
  for (const w of GEN) for (const e of ENV) {
    if (SADECE && !SADECE.has('E0') && !SADECE.has(e.id)) continue;
    const r = { w, id: e.id, ekran: e.ekran, ad: e.ad };
    for (const taraf of ['canli', 'p']) {
      const s = await baglam(w, taraf, { ...e.o, lead: e.o.lead ? lead : null }); s.taraf = taraf; s.w = w;
      try { await (taraf === 'canli' ? e.ch : e.ph)(s); const k = taraf === 'canli' ? e.ck : e.pk; const sel = k && KOKSEC[k] ? await s.p.evaluate(KOKSEC[k]) : k;
        r[taraf] = (await s.p.evaluate(DUG, sel)).map(d => ({ d, ...esle(taraf, d, e) })); }
      catch (x) { r[taraf] = [{ d: 'KÖR ' + String(x.message || x).split('\n')[0].slice(0, 160), eslenmemis: true }]; }
      await s.c.close();
    }
    envSatir.push(r);
    const kotu = [...r.canli.map(x => ['canlı', x]), ...r.p.map(x => ['P', x])].filter(([, x]) => x.eslenmemis || x.hata);
    console.log(`${w} ${e.id.padEnd(20)} canlı ${r.canli.length} · P ${r.p.length} · bağlanmayan ${kotu.length}  ${e.ad}`);
    for (const [t, x] of kotu) console.log(`     ${x.hata ? 'HATA ' + x.hata : 'ÖLÇÜLMEMİŞ'} · ${t}: ${x.d}`);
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
const envTum = envSatir.flatMap(r => [...r.canli.map(x => ({ taraf: 'canli', ...x })), ...r.p.map(x => ({ taraf: 'p', ...x }))]);
const sonuc = { kunye, sayim: { adim: satirlar.length, alan: satirlar.flatMap(x => x.alanlar).length, ayni: say('aynı'), gerekceli: say('fark · gerekçeli'), gerekcesiz: say('fark · GEREKÇESİZ'), kor: satirlar.filter(x => x.kor).length, dosya_farkli: dosya.filter(d => !d.esit).length,
  env_ekran: envSatir.length, env_canli: envTum.filter(x => x.taraf === 'canli').length, env_p: envTum.filter(x => x.taraf === 'p').length, env_adim: envTum.filter(x => x.adim).length, env_gerekce: envTum.filter(x => x.gerekce).length, env_olculmemis: envTum.filter(x => x.eslenmemis || x.hata).length }, satirlar, envanter: envSatir };
console.log('\nkünye', JSON.stringify({ ...kunye, dosya: `${dosya.length} dosya, canlıyla farklı ${sonuc.sayim.dosya_farkli}` }));
console.log('sayım', JSON.stringify(sonuc.sayim));
if (CIKTI) writeFileSync(CIKTI, JSON.stringify(sonuc, null, 1));
if (process.env.MD) {  // SONUC'a basılacak tablo: her fark (adım × alan), genişlikler birleşik, gerekçesiyle
  const kisa = v => String(v).replace(/\|/g, '/').slice(0, 150) + (String(v).length > 150 ? '…' : '');
  const grup = new Map();
  for (const x of satirlar) for (const a of x.alanlar) if (a.sonuc !== 'aynı') { const k = x.id + '|' + a.alan + '|' + a.canli + '|' + a.p; const g = grup.get(k) || { id: x.id, ad: x.ad, alan: a.alan, canli: a.canli, p: a.p, sonuc: a.sonuc, gerekce: a.gerekce, w: [] }; g.w.push(x.w); grup.set(k, g); }
  const satir = [...grup.values()].map(g => `| ${g.id} · ${kisa(g.ad)} | ${g.alan} | ${g.w.join(' · ')} | ${kisa(g.canli)} | ${kisa(g.p)} | ${g.sonuc === 'kör' ? '████ kör' : g.gerekce ? String(g.gerekce).replace(/\|/g, '/') : '**GEREKÇESİZ**'} |`);
  writeFileSync(process.env.MD, `Ölçüm ${kunye.olcum} · tema ${process.env.TEMA || 'açık'} · ${GEN.join('/')} · canlı /app ${kunye.canli_app_sha} = origin/main ${kunye.main} · P ${process.env.TEK_URL || 'yerel ağaç'}\n` +
    `Sayım: ${sonuc.sayim.adim} satır · ${sonuc.sayim.alan} alan · aynı ${sonuc.sayim.ayni} · gerekçeli fark ${sonuc.sayim.gerekceli} · gerekçesiz ${sonuc.sayim.gerekcesiz} · kör ${sonuc.sayim.kor} · canlıyla farklı dosya ${sonuc.sayim.dosya_farkli}\n\n` +
    '| Adım | Alan | Genişlik | Canlı | P | Gerekçe |\n|---|---|---|---|---|---|\n' + satir.join('\n') + '\n' +
    (envSatir.length ? (() => { const g = new Map(); for (const r of envSatir) for (const t of ['canli', 'p']) for (const x of r[t]) { const d = x.d.replace(/ (class|type)=[^ ]*( [a-z0-9-]+(?==|$))?/g, ''); const k = r.ekran + '|' + t + '|' + d + '|' + (x.adim || x.gerekce || x.hata || ''); const v = g.get(k) || { ekran: r.ekran, t, d, x, w: new Set() }; v.w.add(r.w); g.set(k, v); }
      return `\nEnvanter (E0): ${sonuc.sayim.env_ekran} ekran×genişlik · canlı ${sonuc.sayim.env_canli} öğe · P ${sonuc.sayim.env_p} öğe · adıma bağlı ${sonuc.sayim.env_adim} · gerekçeli ${sonuc.sayim.env_gerekce} · ölçülmemiş ${sonuc.sayim.env_olculmemis}\n\n| Ekran | Taraf | Öğe | Genişlik | Ölçen adım / gerekçe |\n|---|---|---|---|---|\n` +
        [...g.values()].map(v => `| ${v.ekran} | ${v.t === 'canli' ? 'canlı' : 'P'} | ${kisa(v.d)} | ${[...v.w].join(' · ')} | ${v.x.adim ? 'adım ' + v.x.adim : v.x.gerekce ? String(v.x.gerekce).replace(/\|/g, '/') : '**ÖLÇÜLMEMİŞ** ' + (v.x.hata || '')} |`).join('\n') + '\n'; })() : ''));
}
await b.close(); srvC.close(); srvP.close();
process.exit(sonuc.sayim.gerekcesiz || sonuc.sayim.kor || sonuc.sayim.dosya_farkli || sonuc.sayim.env_olculmemis ? 1 : 0);
