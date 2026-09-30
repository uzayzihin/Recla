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
// Deneme 4 (şef 99c107ce · 30 Eyl · tur 1/2 · dogrula:S14-2:k:1 · k:2): veri eşitliği: canlı kopyanın fikstürü P'nin kendi kaydından kurulur (hâl Y: #a-musteridetay
//   = MONEY IN yolu, 2 örnek aday + 2 taslak (1 paket) · hâl A: İlk müşteri adaylarını bul → Müşterilere ekle, 3 aday, taslak yok) ve Supabase isteklerindeki
//   süzgeçler (eq · in · gte · lte · is · order · limit) yerelde uygulanır. Yeni adımlar: E1M (müşterili karşılama: Gmail kapısı · son 24 saat · onay bekliyor ·
//   son 7 gün · huni · sıcak müşteri · İlk batch · Takip) · E4 mesajlar (taslak · Mesaj ekle · cevap önersin · ⧉ · ↩ · kapanış · Recla notu Aktar/yenile · ×) ·
//   E3.kural gerçek içerikle (canlı motor_kurallari() anon GET = P /prototip/motor-kurallari.json; KURAL_ORNEK yok) · dokunma hareketleri (perde · tutamak ·
//   kenardan geri · aşağı çek). Envanter kapısı React olay bağı olan öğeleri de sayar (rolsüz div dahil) ve müşterili hâllerde de koşar.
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
// Kurallar: canlının kendi okuduğu liste (motor_kurallari(), anon, GET, salt okuma; canlı /app Kurallar sekmesinin çağrısı) ↔ P'nin sunduğu dosya
const kuralOzet = x => createHash('sha256').update(JSON.stringify(x, (k, v) => v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.keys(v).sort().map(a => [a, v[a]])) : v)).digest('hex').slice(0, 12);
const CANLI_KURAL = await (async () => { const app = readFileSync(join(MAIN, 'app/index.html'), 'utf8'); const url = app.match(/SUPABASE_URL:\s*"([^"]+)"/)[1], key = app.match(/SUPABASE_ANON_KEY:\s*"([^"]+)"/)[1];
  const r = await fetch(url + '/rest/v1/rpc/motor_kurallari', { headers: { apikey: key, Authorization: 'Bearer ' + key, Accept: 'application/json' } }); return r.ok ? r.json() : null; })().catch(() => null);
const P_KURAL = await fetch(UP + '/prototip/motor-kurallari.json', { cache: 'no-store' }).then(r => r.ok ? r.json() : null).catch(() => null);
kunye.kural = { canli_satir: CANLI_KURAL ? CANLI_KURAL.length : 'okunamadı', canli_ozet: CANLI_KURAL ? kuralOzet(CANLI_KURAL) : null, p_satir: P_KURAL ? (P_KURAL.satirlar || []).length : 'dosya yok',
  p_ozet: P_KURAL ? kuralOzet(P_KURAL.satirlar || []) : null, p_kaynak: P_KURAL ? P_KURAL.kaynak : null };
kunye.kural.esit = !!CANLI_KURAL && !!P_KURAL && kunye.kural.canli_ozet === kunye.kural.p_ozet;
console.log('kurallar', JSON.stringify(kunye.kural));

// ── fikstür (canlı kopyanın gördüğü veri; P'nin verisiyle aynı kurulur) ──
const b64 = o => Buffer.from(JSON.stringify(o)).toString('base64url');
const USER = { id: '00000000-0000-4000-8000-000000000001', aud: 'authenticated', role: 'authenticated', email: 'deneme@ornek.test', app_metadata: { provider: 'google' }, user_metadata: { full_name: 'Yusuf' }, created_at: '2026-09-01T00:00:00Z' };
const jwt = b64({ alg: 'HS256', typ: 'JWT' }) + '.' + b64({ sub: USER.id, role: 'authenticated', exp: 4102444800 }) + '.sahte';
const DURUM_ANAHTAR = { yeni: 'discovered', kuyruk: 'queued', 'ulaşıldı': 'reached', 'cevap geldi': 'replied', 'görüşüyor': 'in_conversation', randevu: 'booked', 'kazanıldı': 'won', 'kayıp': 'lost' };
// Kurallar paneli üç veri hâli: veritabanı yanıt vermiyor · motorda satır yok (iki tarafa aynı araya girme) · gerçek satırlar (canlı kopyaya CANLI_KURAL, P kendi dosyası).

const OWNER_ID = '00000000-0000-4000-8000-0000000000aa';
let HAL = {};  // canlı kopyanın kaydı, P'nin kaydından (aşağıda pVeri)
// PostgREST süzgeci (canlı kopyanın Supabase istekleri yerelde): eq · neq · in · gte · lte · gt · lt · is (+ not.) · order · limit; "or" (sistem kapsamı) geçer
const suz = (rows, u, yalnizSuz) => { let x = rows; const sp = u.searchParams;
  for (const [k, v] of sp) { if (['select', 'order', 'limit', 'offset', 'or', 'columns', 'on_conflict'].includes(k)) continue;
    const m = String(v).match(/^(not\.)?(eq|neq|in|gte|lte|gt|lt|is)\.(.*)$/s); if (!m) continue; const [, not, op, deg] = m;
    const f = r => { const a = r[k]; switch (op) { case 'eq': return String(a) === deg; case 'neq': return String(a) !== deg; case 'is': return deg === 'null' ? a == null : String(a) === deg;
      case 'in': return deg.replace(/^\(|\)$/g, '').split(',').map(z => z.replace(/^"|"$/g, '')).includes(String(a));
      default: if (a == null) return false; return op === 'gte' ? String(a) >= deg : op === 'lte' ? String(a) <= deg : op === 'gt' ? String(a) > deg : String(a) < deg; } };
    x = x.filter(r => not ? !f(r) : f(r)); }
  if (yalnizSuz) return x;
  const ord = sp.get('order'); if (ord) { const [a, y] = ord.split(',')[0].split('.'); x = [...x].sort((p, q) => { const A = p[a], B = q[a]; if (A === B) return 0; if (A == null) return 1; if (B == null) return -1; return (A < B ? -1 : 1) * (y === 'desc' ? -1 : 1); }); }
  const lim = sp.get('limit'); if (lim) x = x.slice(0, +lim); return x; };
const b = await chromium.launch();
const disAdres = []; let supabaseYerel = 0;
async function baglam(w, taraf, o = {}) {
  const c = await b.newContext({ viewport: { width: w, height: 812 }, colorScheme: process.env.TEMA === 'koyu' ? 'dark' : 'light', permissions: ['clipboard-read', 'clipboard-write'] });
  const kayit = { dis: [], db: [], soru: [] };
  if (taraf === 'canli') {
    // deneme 4: bütün kayıt (müşteriler · mesajlar · paketler) P'nin kaydından (HAL); süzgeçler yerelde uygulanır
    const V = JSON.parse(JSON.stringify(o.hal ? HAL[o.hal] : o.lead ? HAL.Y : { leads: [], msgs: [], batches: [] }));
    const TABLO = { leads: V.leads, messages: V.msgs, batches: V.batches, channels: [], batch_leads: [] };
    const owner = { id: OWNER_ID, auth_user_id: USER.id, business_name: 'CryptoHighway', city: 'İstanbul', sector: 'oyun', icp: o.icp ?? 'Kripto oyuncuları', plan: 'trial', channels: [{ type: 'email', status: 'connected', active: true }], package_summary: 'Oyun', sales_profile: { usp: 'Kripto oyuncularına pratik alanı' }, meta: { sandbox_mode: true } };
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
      const tm = p.match(/^\/rest\/v1\/([a-z_]+)$/);
      if (tm && TABLO[tm[1]]) {  // leads · messages · batches · channels · batch_leads: PostgREST süzgeci yerelde
        const ad = tm[1], rows = TABLO[ad], hedef = suz(rows, u, true);
        if (q.method() === 'HEAD') return r.fulfill({ status: 200, headers: { 'access-control-allow-origin': '*', 'access-control-expose-headers': '*', 'content-range': `*/${hedef.length}` } });
        if (q.method() === 'PATCH') { let d = {}; try { d = JSON.parse(q.postData() || '{}'); } catch {} hedef.forEach(x => Object.assign(x, d, ad === 'leads' ? { updated_at: new Date().toISOString() } : {})); return cv(nesne ? hedef[0] || null : hedef); }
        if (q.method() === 'DELETE') { for (const x of hedef) rows.splice(rows.indexOf(x), 1); return cv(nesne ? hedef[0] || null : hedef); }  // "Bu lead'i sil" (E4.sil): önce mesajlar, sonra müşteri
        if (q.method() === 'POST') { let d = {}; try { d = JSON.parse(q.postData() || '{}'); } catch {} const ek = (Array.isArray(d) ? d : [d]).map((x, i) => ({ id: ad[0] + Date.now() + i, created_at: new Date().toISOString(), channels: null, ...x })); rows.push(...ek); return cv(nesne ? ek[0] : ek, 201); }
        const l = suz(rows, u).map(x => ad === 'messages' ? { channels: null, ...x } : x);
        return cv(nesne ? l[0] || null : l);
      }
      if (p === '/functions/v1/claude-proxy/lead-tip' && q.method() === 'POST') { let d = {}; try { d = JSON.parse(q.postData() || '{}'); } catch {} const l = V.leads.find(x => x.id === d.lead_id); return cv(l && l.reader_claud_tip ? { tip: l.reader_claud_tip } : { error: 'yok' }); }  // aynı veri: müşterinin kayıttaki tavsiyesi
      if (p.startsWith('/rest/v1/chat_messages') && q.method() === 'GET') return cv([{ id: 'm1', content: 'Örnek cevap.', meta: {} }]);
      if (/^\/functions\/v1\/claude-proxy\/(chat|onboard)$/.test(p) && q.method() === 'POST') {
        const sse = (e, d) => `event: ${e}\ndata: ${JSON.stringify(d)}\n\n`;
        return r.fulfill({ status: 200, headers: { 'content-type': 'text/event-stream', 'access-control-allow-origin': '*', 'access-control-expose-headers': '*' }, body: sse('session_ready', { session_id: 's1' }) + sse('text_start', {}) + sse('text', { delta: 'Örnek cevap.' }) + sse('done', {}) });
      }
      if (p === '/rest/v1/rpc/motor_kurallari') { if (o.kural === 'hata') return cv({ message: 'ölçüm: veritabanı yanıt vermedi', code: 'XX000' }, 500); return cv(o.kural === 'bos' ? [] : CANLI_KURAL || []); }
      if (p.startsWith('/rest/v1/rpc/')) return cv([]);
      if (p.startsWith('/rest/v1/')) return cv(nesne ? null : []);
      return cv({});
    });
    await c.route(/\/realtime\/v1\//, r => r.abort());
  } else {
    // P'nin dış bağlantısı (Harita → Google Haritalar): istek kesilir ve kaydedilir (canlı taraftaki gibi); ölçüm dış adrese gitmez
    await c.route(u => /(^|\.)google\.com$/.test(new URL(u).host), r => { kayit.dis.push(r.request().method() + ' ' + new URL(r.request().url()).host + new URL(r.request().url()).pathname); return r.abort(); });
    await c.route('**/prototip/motor-kurallari.json', r => {  // gerçek satırlar: P'nin sunduğu dosya (araya girme yok) · hata/boş hâli iki tarafa aynı
      if (o.kural === 'hata') return r.fulfill({ status: 404, contentType: 'text/plain', body: '404' });
      if (o.kural === 'bos') return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ kaynak: 'canlı veritabanı', satirlar: [] }) });
      return r.continue();
    });
  }
  await c.addInitScript(() => { window.__bildirim = []; const bak = () => document.querySelectorAll('.rc-toast__msg, #rc-toast.rc-show, .bildirim').forEach(x => { const t = (x.innerText || x.textContent || '').replace(/\s+/g, ' ').trim(); if (t && window.__bildirim[window.__bildirim.length - 1] !== t) window.__bildirim.push(t); });
    new MutationObserver(bak).observe(document, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['class'] }); });  // #rc-toast (canlının ikinci bildirim yuvası, :13236-13249) sınıfla görünür olur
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
  else { const ks = kok && kok.querySelector('.kok-sayfa > .sayfa'); ekran = !ks || ks.classList.contains('ana-ekran') ? 'ana ekran' : 'sekme:' + t((ks.querySelector('.nav-baslik') || {}).textContent); }  // deneme 4: Onay/Müşteriler sekmesinin kökü
  const balon = konusma ? [...konusma.querySelectorAll('.m')].filter(m => m.querySelector('.balon') && !m.querySelector('.yaziyor-b')).map(m => ({ rol: m.classList.contains('s') ? 'kullanici' : 'robot', metin: t(m.querySelector('.balon').innerText) })) : [];
  const ta = document.querySelector('.ana-yazim textarea');
  return { ekran, balon, bildirim: [...(window.__bildirim || [])], yazi: ta ? ta.value : '', temizle: !!document.querySelector('.ana-yazim .temizle') };
};
const imza = (s, p) => p.evaluate(s.taraf === 'canli' ? IMZA_C : IMZA_P);

// ── gezinme ──
const acCanli = async s => { await s.p.goto(UC + '/app'); await s.p.waitForFunction(() => document.body.classList.contains('v2-girisli'), null, { timeout: 15000 }); await s.p.waitForTimeout(2200); };
const acP = async (s, hash) => { await s.p.goto(UP + '/app#' + hash); await s.p.waitForTimeout(2600); };
const tikla = async (p, loc, ms = 1400) => { await loc.first().click({ timeout: 6000 }); await p.waitForTimeout(ms); };
const canliMusteri = async (s, ad) => {
  await acCanli(s);
  const gor = await s.p.evaluate(() => { const e = document.querySelector('#rc-side [data-dz-sheet="customers"]'); const r = e.getBoundingClientRect(); if (r.width < 1 || r.left < 0 || r.right > innerWidth) return false; const u = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return !!u && (u === e || e.contains(u)); });
  if (!gor) await tikla(s.p, s.p.locator('[aria-label="Menü"]:visible'), 700);
  await tikla(s.p, s.p.locator('#rc-side [data-dz-sheet="customers"]'), 1800);
  await tikla(s.p, s.p.locator('[data-lead]', { hasText: typeof ad === 'string' ? ad : lead.business_name }), 1800);
};
const pMusteri = async s => { await acP(s, 'a-musteridetay'); };
// deneme 4 · P hâlleri: Y = #a-musteridetay (MONEY IN yolu seçili: 2 örnek aday + 2 taslak, 1 paket) · A = İlk müşteri adaylarını bul → Müşterilere ekle (3 aday, taslak yok)
const sekmeTik = (s, ad) => tikla(s.p, s.p.locator('button.sekme', { hasText: ad }), 1400);
const pKarsilaY = async s => { await acP(s, 'a-musteridetay'); await sekmeTik(s, 'Sohbet'); };
const pAraEkle = async s => { await acP(s, 'a'); await tikla(s.p, s.p.locator('.gorev', { hasText: 'İlk müşteri adaylarını bul' }), 3600); await tikla(s.p, s.p.locator('.itilen:not(.cikiyor) button', { hasText: 'Müşterilere ekle' }).last(), 1600); };
const pKarsilaA = async s => { await pAraEkle(s); await tikla(s.p, s.p.locator('.itilen:not(.cikiyor) .nav .geri'), 1200); };
const pMusteriA = async s => { await pKarsilaA(s); await sekmeTik(s, 'Müşteriler'); await tikla(s.p, s.p.locator('.sekme-kok:not([hidden]) button.satir', { hasText: leadA.business_name }), 1400); };
const canliMusteriA = s => canliMusteri(s, leadA.business_name);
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
  // ── deneme 4 · müşterili karşılama + müşteri mesajları (saatler SS:DD: fikstürün oluşma dakikası P'nin koşu dakikasından farklı olabilir) ──
  mailKapi: { canli: p => p.evaluate(() => { const e = document.querySelector('#rc-stream .rc-mailgate'); return e ? e.innerText.replace(/\s+/g, ' ').trim() : 'yok'; }),
    p: p => p.evaluate(() => { const e = document.querySelector('.kd-kapi'); return e ? e.innerText.replace(/\s+/g, ' ').trim() : 'yok'; }) },
  karsilaOzet: {
    canli: p => p.evaluate(() => { const w = document.querySelector('#rc-stream .rc-welcome'); if (!w) return null; const t = x => x ? x.innerText.replace(/\s+/g, ' ').trim().toLocaleLowerCase('tr') : '(yok)';
      return { son24: t(w.querySelector('.rc-welcome__bg')), hafta: t(w.querySelector('.rc-welcome__stats')), huni: [...w.querySelectorAll('.rc-welcome__funnel-row')].map(t),
        sicakBas: [...w.querySelectorAll('.rc-welcome__group-title')].map(t).filter(x => !/Şunu dene/i.test(x)), sicak: [...w.querySelectorAll('.rc-welcome__hot-row')].map(t), bos: t(w.querySelector('.rc-welcome__empty-hot')) }; }),
    p: p => p.evaluate(() => { const w = document.querySelector('.kd-ust'); if (!w) return null; const t = x => x ? x.innerText.replace(/\s+/g, ' ').trim().toLocaleLowerCase('tr') : '(yok)';
      return { son24: t(w.querySelector('.kd-24')), hafta: t(w.querySelector('.kd-hafta')), huni: [...w.querySelectorAll('.kd-huni-sat')].map(t),
        sicakBas: [...w.querySelectorAll('.kd-grup-bas')].map(t), sicak: [...w.querySelectorAll('.kd-sicak-satir')].map(t), bos: t(w.querySelector('.kd-bos')) }; })
  },
  onaySayi: { canli: p => p.evaluate(() => 'bekleyen: ' + ((document.getElementById('rc-bell-count') || {}).textContent || '').trim()),
    p: p => p.evaluate(() => { const b = [...document.querySelectorAll('.sekme-cubugu .sekme')].find(x => /^Onay/.test(x.innerText.trim())); const r = b && b.querySelector('.rozet'); return 'bekleyen: ' + (r ? r.textContent.trim() : '0'); }) },
  zilSayi: { canli: p => p.evaluate(G => { const e = document.getElementById('rcBellIcon'); return e && !e.hidden ? 'zil ' + eval(G)(e) + ' · ' + e.getAttribute('aria-label') + ' · ' + document.getElementById('rcBellIconBadge').textContent.trim() : 'zil yok'; }, GOR),
    p: p => p.evaluate(G => { const e = document.querySelector('.kd-zil'); return e ? 'zil ' + eval(G)(e) + ' · ' + e.getAttribute('aria-label') + ' · ' + e.querySelector('.kd-zil-n').textContent.trim() : 'zil yok'; }, GOR) },
  topluDugme: { canli: p => p.evaluate(G => { const e = document.getElementById('rc-approve'); return e ? eval(G)(e) + ' · ' + e.innerText.replace(/\s+/g, ' ').trim() : 'düğme yok'; }, GOR),
    p: p => p.evaluate(G => { const e = document.querySelector('.kd-toplu'); return e ? eval(G)(e) + ' · ' + e.innerText.replace(/\s+/g, ' ').trim() : 'düğme yok'; }, GOR) },
  gorKapi: { canli: p => p.evaluate(G => eval(G)(document.querySelector('#rc-mailgate-btn')), GOR), p: p => p.evaluate(G => eval(G)(document.querySelector('.kd-kapi-dg')), GOR) },
  ulasM: {
    canli: p => ULAS(p, ['#rc-mailgate-btn', '[data-go-pending]', '[data-batch-empty]', '[data-followup-empty]', '[data-hot-lead]', '#rc-approve', '#rcBellIcon:not([hidden])']),
    p: p => ULAS(p, ['.kd-kapi-dg', '.kd-bekleyen', '.kd-batch', '.kd-takip', '.kd-sicak-satir', '.kd-toplu', '.kd-zil'])
  },
  thread: {
    canli: p => p.evaluate(() => { const s = document.getElementById('rc-drawer-sheet'); if (!s || !s.querySelector('.rc-ld__thread')) return null; const t = x => x ? x.innerText.replace(/\s+/g, ' ').replace(/\d{2}:\d{2}/g, 'SS:DD').trim().toLocaleLowerCase('tr') : '(yok)';
      return { mesaj: [...s.querySelectorAll('.rc-ld__thread .rc-ld__msg')].map(m => t(m.querySelector('.rc-aq__msg-to')) + ' | ' + t(m.querySelector('.rc-aq__msg-body'))), gun: [...s.querySelectorAll('.rc-ld__day')].map(t),
        bos: t(s.querySelector('.rc-ld__thread .rc-empty')), eylem: [...s.querySelectorAll('.rc-ld__actions button')].map(t), durum: t(s.querySelector('.rc-ld__status-chip.is-active')) }; }),
    p: p => p.evaluate(() => { const k = [...document.querySelectorAll('.itilen:not(.cikiyor)')].pop(); if (!k || !k.querySelector('.durum-cipler')) return null; const t = x => x ? x.innerText.replace(/\s+/g, ' ').replace(/\d{2}:\d{2}/g, 'SS:DD').trim().toLocaleLowerCase('tr') : '(yok)';
      const g = [...k.querySelectorAll('.grup')].find(x => /^Mesajlaşma/.test((x.querySelector('.grup-bas') || {}).textContent || ''));
      return { mesaj: [...k.querySelectorAll('.ld-msg')].map(m => t(m.querySelector('.ld-msg-ust')) + ' | ' + t(m.querySelector('.ld-msg-govde'))), gun: [...k.querySelectorAll('.ld-gun')].map(t),
        bos: t(g && g.querySelector('.bos')), eylem: [...k.querySelectorAll('.lead-eylem button')].map(t), durum: t(k.querySelector('.durum-cip.secik')) }; })
  },
  mesajYer: { canli: p => p.evaluate(() => { const t = document.querySelector('#rc-drawer-sheet [data-msg-body]'), a = document.querySelector('#rc-drawer-sheet [data-dir].is-active'); return t ? (a ? a.innerText.trim() : '') + ' · ' + t.placeholder : null; }),
    p: p => p.evaluate(() => { const k = [...document.querySelectorAll('.itilen:not(.cikiyor)')].pop(); const t = k && k.querySelector('.lead-mesaj-yaz'), a = k && k.querySelector('.lead-yon [aria-pressed="true"]'); return t ? (a ? a.innerText.trim() : '') + ' · ' + t.placeholder : null; }) },
  mesajHata: { canli: p => p.evaluate(() => { const e = document.querySelector('#rc-drawer-sheet [data-err]'); return e && !e.hidden ? e.innerText.trim() : '(yok)'; }),
    p: p => p.evaluate(() => { const k = [...document.querySelectorAll('.itilen:not(.cikiyor)')].pop(); const e = k && k.querySelector('.lead-hata'); return e ? e.innerText.trim() : '(yok)'; }) },
  kanal: { canli: p => p.evaluate(() => { const e = document.querySelector('#rc-drawer-sheet [data-msg-channel]'); return e ? [...e.options].map(o => o.text) : null; }),
    p: p => p.evaluate(() => { const k = [...document.querySelectorAll('.itilen:not(.cikiyor)')].pop(); const e = k && k.querySelector('.lead-kanal'); return e ? [...e.options].map(o => o.text) : null; }) },
  mesajSonra: {  // Mesaj ekle'den sonra: mesajlar · durum · eylemler · yön · kutu
    canli: async p => ({ ...(await EK.thread.canli(p)), ...(await p.evaluate(() => { const s = document.getElementById('rc-drawer-sheet'); const a = s && s.querySelector('[data-dir].is-active'), t = s && s.querySelector('[data-msg-body]'); return { yon: a ? a.innerText.trim() : null, kutu: t ? t.value : null }; })) }),
    p: async p => ({ ...(await EK.thread.p(p)), ...(await p.evaluate(() => { const k = [...document.querySelectorAll('.itilen:not(.cikiyor)')].pop(); const a = k && k.querySelector('.lead-yon [aria-pressed="true"]'), t = k && k.querySelector('.lead-mesaj-yaz'); return { yon: a ? a.innerText.trim() : null, kutu: t ? t.value : null }; })) })
  },
  tavsiye: { canli: p => p.evaluate(() => { const s = document.querySelector('#rc-drawer-sheet [data-tip-slot]'); return s ? s.innerText.replace(/\s+/g, ' ').trim().toLocaleLowerCase('tr') : null; }),
    p: p => p.evaluate(() => { const k = [...document.querySelectorAll('.itilen:not(.cikiyor)')].pop(); const n = k && k.querySelector('.rc-not'); if (!n) return null; return (n.querySelector('p').innerText + ' ' + [...n.querySelectorAll('.rc-not-eylem button')].map(b => b.innerText).join(' ')).replace(/\s+/g, ' ').trim().toLocaleLowerCase('tr'); }) },
  acikMusteri: {  // açık ekranda müşteri detayı mı, liste mi (sayfa başlığı ikisinde de "Müşteriler" olabilir)
    canli: p => p.evaluate(() => { const s = document.getElementById('rc-drawer-sheet'); if (!s) return 'kart yok'; const t = s.querySelector('.rc-ld__title'); return t ? 'müşteri detayı: ' + t.innerText.replace(/^#\S+\s*/, '').trim() : 'liste: ' + s.querySelectorAll('[data-lead]').length + ' satır'; }),
    p: p => p.evaluate(() => { const k = document.querySelector('.sekme-kok:not([hidden])'); const it = k && [...k.querySelectorAll('.itilen:not(.cikiyor)')].pop(); if (it && it.querySelector('.durum-cipler')) return 'müşteri detayı: ' + it.querySelector('.kisi-bas h2').innerText.trim(); return k ? 'liste: ' + k.querySelectorAll('.kok-sayfa button.satir').length + ' satır' : 'yok'; }) },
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
// E1M deneme 4 · müşterisi olan kullanıcıda karşılama (dogrula:S14-2:k:1 ÇÜRÜTEN 1 · k:2): canlı kopya P'nin kaydıyla (HAL), P aynı hâle kendi akışıyla gelir
//   hâl Y: #a-musteridetay → Sohbet (MONEY IN yolu, 2 aday + 2 taslak, 1 paket) · hâl A: İlk müşteri adaylarını bul → Müşterilere ekle → Geri (3 aday)
const KH = { Y: { ch: acCanli, ph: pKarsilaY }, A: { ch: acCanli, ph: pKarsilaA } };
for (const h of ['Y', 'A']) {
  const K_ = KH[h], o = { hal: h };
  A(`E1M.${h}.kapi`, 'E1', `hâl ${h} · Gmail kapısı (müşteri var, Gmail bağlı değil)`, { ...K_, ce: bos, pe: bos }, ['ek'], { ...o, ek: 'mailKapi' });
  A(`E1M.${h}.kapi.dg`, 'E1', `hâl ${h} · Gmail ile bağla (5 saniye)`, { ...K_, ce: s => tikla(s.p, s.p.locator('#rc-mailgate-btn'), 2600), pe: s => tikla(s.p, s.p.locator('.kd-kapi-dg'), 1800) }, ['ekran', 'dis'], o);
  A(`E1M.${h}.baslangic`, 'E1', `hâl ${h} · Başlangıç adımları`, { ...K_, ce: bos, pe: bos }, ['ek'], { ...o, ek: 'baslangic' });
  A(`E1M.${h}.adim1`, 'E1', `hâl ${h} · tamamlanmış adıma dokun (İlk müşteri adaylarını bul ✓)`, { ...K_, ce: s => tikla(s.p, s.p.locator('[data-step="lead"]'), 1400), pe: s => s.p.locator('.gorev', { hasText: 'İlk müşteri adaylarını bul' }).first().click({ force: true, timeout: 6000 }).then(() => s.p.waitForTimeout(1400)) }, ['ekran', 'giden'], o);
  A(`E1M.${h}.durum`, 'E1', `hâl ${h} · Durum çipleri`, { ...K_, ce: bos, pe: bos }, ['ek'], { ...o, ek: 'durumCip' });
  A(`E1M.${h}.ozet`, 'E1', `hâl ${h} · karşılama: son 24 saat · son 7 gün · huni · sıcak müşteri / boş durum`, { ...K_, ce: bos, pe: bos }, ['ek'], { ...o, ek: 'karsilaOzet' });
  A(`E1M.${h}.gor`, 'E1', `hâl ${h} · açılış · Gmail ile bağla görünür mü`, { ...K_, ce: bos, pe: bos }, ['ek'], { ...o, ek: 'gorKapi' });
  A(`E1M.${h}.ulas`, 'E1', `hâl ${h} · kaydırınca ulaşılır: kapı ve karşılama düğmeleri`, { ...K_, ce: bos, pe: bos }, ['ek'], { ...o, ek: 'ulasM' });
}
A('E1M.Y.bekleyen', 'E1', 'hâl Y · "1 onay bekliyor →"', { ...KH.Y, ce: s => tikla(s.p, s.p.locator('[data-go-pending]'), 1800), pe: s => tikla(s.p, s.p.locator('.kd-bekleyen'), 1400) }, ['ekran'], { hal: 'Y' });
A('E1M.A.batch', 'E1', "hâl A · İlk batch'i hazırla →", { ...KH.A, ce: s => tikla(s.p, s.p.locator('[data-batch-empty]'), 2600), pe: s => tikla(s.p, s.p.locator('.kd-batch'), 3200) }, ['ekran', 'giden', 'cevap'], { hal: 'A' });
// deneme 4b · envanter kapısının hâl Y'de bulduğu canlı öğeler: onay bandı (#rc-bell) · toplu onay (#rc-approve); P: Onay sekmesi (rozet) · .kd-toplu
A('E1M.Y.zil', 'E1', 'hâl Y · "N mesaj paketi onayını bekliyor ›" (canlı bant · P Onay sekmesi)', { ...KH.Y, ce: s => tikla(s.p, s.p.locator('#rc-bell'), 1800), pe: s => sekmeTik(s, 'Onay') }, ['ekran', 'ek'], { hal: 'Y', ek: 'onaySayi' });
A('E1M.Y.toplu.gor', 'E1', 'hâl Y · açılış · "Onayla & gönder (N)" düğmesi', { ...KH.Y, ce: bos, pe: bos }, ['ek'], { hal: 'Y', ek: 'topluDugme' });
A('E1M.Y.toplu.iptal', 'E1', 'hâl Y · Onayla & gönder · soruya hayır', { ...KH.Y, ce: s => tikla(s.p, s.p.locator('#rc-approve'), 1800), pe: s => tikla(s.p, s.p.locator('.kd-toplu'), 1800) }, ['soru', 'bildirim', 'istek', 'ek'], { hal: 'Y', ek: 'topluDugme' });
A('E1M.Y.toplu', 'E1', 'hâl Y · Onayla & gönder · soruya evet', { ...KH.Y, ce: async s => { s.kayit.cevap = 'evet'; await tikla(s.p, s.p.locator('#rc-approve'), 1200); }, pe: async s => { s.kayit.cevap = 'evet'; await tikla(s.p, s.p.locator('.kd-toplu'), 2600); } }, ['soru', 'bildirim', 'istek'], { hal: 'Y' });
// sıcak müşteri (durum cevap geldi) ve takip boş durumu (durum ulaşıldı): P durumu müşteri detayında değiştirip karşılamaya döner; canlıda aynı kayıt (HAL Ycevap · Aulas)
const pDurumKarsila = (kur, d) => async s => { await kur(s); await tikla(s.p, s.p.locator('.itilen:not(.cikiyor) .durum-cip', { hasText: new RegExp('^' + d + '$') }), 1400); await sekmeTik(s, 'Sohbet');
  await s.p.waitForSelector('.bildirim', { state: 'detached', timeout: 8000 }); };  // "Durum: …" bildirimi 3 sn üst çubuğun önünde durur (zil onun altında); kapanınca ölç
const KSC = { ch: acCanli, ph: pDurumKarsila(pMusteri, 'cevap geldi') }, KTK = { ch: acCanli, ph: pDurumKarsila(pMusteriA, 'ulaşıldı') };
A('E1M.sicak', 'E1', 'hâl Y + müşteri "cevap geldi" · karşılama', { ...KSC, ce: bos, pe: bos }, ['ek'], { hal: 'Ycevap', ek: 'karsilaOzet' });
A('E1M.sicak.ac', 'E1', 'hâl Y + "cevap geldi" · en sıcak müşteri satırı', { ...KSC, ce: s => tikla(s.p, s.p.locator('[data-hot-lead]'), 2200), pe: s => tikla(s.p, s.p.locator('.kd-sicak-satir'), 1400) }, ['ekran', 'ek'], { hal: 'Ycevap', ek: 'acikMusteri' });
A('E1M.sicak.zil.sayi', 'E1', 'hâl Y + "cevap geldi" · üst çubuk zili (cevap bekleyen sayısı)', { ...KSC, ce: bos, pe: bos }, ['ek'], { hal: 'Ycevap', ek: 'zilSayi' });
A('E1M.sicak.zil', 'E1', 'hâl Y + "cevap geldi" · zile dokun', { ...KSC, ce: s => tikla(s.p, s.p.locator('#rcBellIcon'), 2200), pe: s => tikla(s.p, s.p.locator('.kd-zil'), 1400) }, ['ekran', 'ek'], { hal: 'Ycevap', ek: 'acikMusteri' });
A('E1M.takip', 'E1', 'hâl A + müşteri "ulaşıldı" · karşılama', { ...KTK, ce: bos, pe: bos }, ['ek'], { hal: 'Aulas', ek: 'karsilaOzet' });
A('E1M.takip.dg', 'E1', 'hâl A + "ulaşıldı" · Takip mesajı yazdır →', { ...KTK, ce: s => tikla(s.p, s.p.locator('[data-followup-empty]'), 2600), pe: s => tikla(s.p, s.p.locator('.kd-takip'), 3200) }, ['ekran', 'giden', 'cevap'], { hal: 'Aulas' });
// yalnız P'de olan dokunma hareketleri (envanterde React olay bağıyla çıkar): canlı tarafı "canlıda yok"; gerekçe yalnız beklenen P sonucunda geçer
const yalnizP = (id, ekran, ad, ph, pe, alanlar, o = {}) => A(id, ekran, ad, { ch: bos, ce: async s => { s.kayit.cYok = true; }, ph, pe }, alanlar, o);
const surukle = async (p, sec, dx, dy, x0) => { const e = p.locator(sec).last(); const b = await e.boundingBox(); if (!b) throw new Error('öğe yok: ' + sec); const x = b.x + (x0 != null ? x0 : b.width / 2), y = b.y + Math.min(b.height / 2, 40);
  await p.mouse.move(x, y); await p.mouse.down(); for (let i = 1; i <= 8; i++) await p.mouse.move(x + dx * i / 8, y + dy * i / 8); await p.mouse.up(); await p.waitForTimeout(900); };
yalnizP('E1.kaydir', 'E1', 'P · ana ekranı aşağı çek (kaydırma alanının dokunma dinleyicisi)', s => acP(s, 'a'), s => surukle(s.p, '.sekme-kok:not([hidden]) .kok-sayfa .kaydir', 0, 160), ['ekran', 'yazi']);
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
A('E3.kural.satir', 'E3', 'Kurallar · satırlar · Strategic Marketing (canlı kopyaya canlının motor_kurallari() yanıtı · P kendi dosyası)', { ...SM, ce: kurTik, pe: kurTik }, ['ekran', 'ek'], { kural: 'satir', ek: 'kuralPanel' });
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
// deneme 4 · P robot kartının öteki iki kapatma yolu (canlıda kart tam ekran, perde display:none): perdeye dokun · tutamağı aşağı çek → Bitti ile aynı sonuç mu
const perdeTik = async s => { const pt = await s.p.evaluate(() => { const e = document.querySelector('.perde.acik'); if (!e) return null; for (let y = 4; y < innerHeight; y += 12) for (const x of [innerWidth / 2, 12, innerWidth - 12]) if (document.elementFromPoint(x, y) === e) return { x, y }; return null; });
  if (!pt) throw new Error('perdenin açık bir noktası yok'); await s.p.mouse.click(pt.x, pt.y); await s.p.waitForTimeout(900); };
yalnizP('E3.perde', 'E3', 'P · robot kartı açıkken perdeye dokun', pRobot('Strategic Marketing'), perdeTik, ['ekran', 'giden']);
yalnizP('E3.tutamak', 'E3', 'P · robot kartının tutamağını aşağı çek', pRobot('Strategic Marketing'), s => surukle(s.p, '.tabaka.acik .tutamak', 0, 160), ['ekran', 'giden']);
// E4 müşteri detayı (deneme 4: canlı kopyanın kaydı P'nin kaydı: hâl Y'nin iki müşterisi + Onay'daki iki taslak (1 paket); açılan müşteri db.musteri[0])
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
A('E4.mesajlar', 'E4', 'açılış · Mesajlaşma (Onay\'daki taslak) + eylem düğmeleri', iki(bos), ['ek'], { ek: 'thread', lead: true });
const MA = { ch: canliMusteriA, ph: pMusteriA };
A('E4.A.mesajlar', 'E4', 'hâl A (taslak yok) · açılış · Mesajlaşma + eylem düğmeleri', { ...MA, ce: bos, pe: bos }, ['ek'], { ek: 'thread', hal: 'A' });
A('E4.ilkmesaj', 'E4', 'hâl A · Recla ilk mesajı atsın (onayla & gönder akışı)', { ...MA, ce: s => tikla(s.p, s.p.locator('#rc-drawer-sheet [data-recla-first]'), 3000), pe: s => tikla(s.p, s.p.locator('.itilen:not(.cikiyor) .lead-eylem button', { hasText: 'Recla ilk mesajı atsın' }), 3600) }, ['ekran', 'giden', 'cevap'], { hal: 'A' });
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
// deneme 4 · müşteri detayındaki öteki canlı işlevler artık iki tarafta (P'ye taşındı: × · Recla notu Aktar/yenile · Mesaj ekle · cevap önersin · ⧉ · ↩ · kapanış)
A('E4.kapat', 'E4', 'kartı kapat (×)', iki(s => s.taraf === 'canli' ? tikla(s.p, s.p.locator('#rc-drawer-sheet [data-close]'), 1200) : tikla(s.p, s.p.locator('.itilen:not(.cikiyor) .nav [aria-label="Kapat"]'), 1200)), ['ekran'], { lead: true });
A('E4.tavsiye', 'E4', "açılış · Recla'nın tavsiyesi (müşterinin kayıttaki notu)", iki(bos), ['ek'], { ek: 'tavsiye', lead: true });
A('E4.tavsiye.aktar', 'E4', 'tavsiye › Aktar', iki(s => s.taraf === 'canli' ? tikla(s.p, s.p.locator('#rc-drawer-sheet [data-tip-act]'), 3000) : tikla(s.p, s.p.locator('.itilen:not(.cikiyor) .rc-not-aktar'), 3600)), ['ekran', 'giden', 'cevap'], { lead: true });
A('E4.tavsiye.yenile', 'E4', 'tavsiye › yenile', iki(s => s.taraf === 'canli' ? tikla(s.p, s.p.locator('#rc-drawer-sheet [data-tip-refresh]'), 2000) : tikla(s.p, s.p.locator('.itilen:not(.cikiyor) .rc-not-yenile'), 2000)), ['ek', 'istek'], { ek: 'tavsiye', lead: true });
const yonTik = (s, k) => s.taraf === 'canli' ? tikla(s.p, s.p.locator(`#rc-drawer-sheet [data-dir="${k}"]`), 600) : tikla(s.p, s.p.locator(`.itilen:not(.cikiyor) .lead-yon [data-yon="${k}"]`), 600);
const mesajSec = s => s.taraf === 'canli' ? '#rc-drawer-sheet [data-msg-body]' : '.itilen:not(.cikiyor) .lead-mesaj-yaz';
const mesajKaydet = s => s.taraf === 'canli' ? tikla(s.p, s.p.locator('#rc-drawer-sheet [data-save-msg]'), 1800) : tikla(s.p, s.p.locator('.itilen:not(.cikiyor) .lead-mesaj-kaydet'), 1200);
const mesajEkle = (k, metin) => async s => { if (k !== 'in') await yonTik(s, k); await s.p.fill(mesajSec(s), metin); await mesajKaydet(s); };
A('E4.mesaj.kanal', 'E4', 'Mesaj ekle (elle) · Kanal seçenekleri', iki(bos), ['ek'], { ek: 'kanal', lead: true });
A('E4.mesaj.yon', 'E4', 'Mesaj ekle (elle) · → Ben mesaj attım', iki(s => yonTik(s, 'out')), ['ek'], { ek: 'mesajYer', lead: true });
A('E4.mesaj.yon.in', 'E4', 'Mesaj ekle (elle) · → Ben mesaj attım → ← Müşteri cevap verdi', iki(async s => { await yonTik(s, 'out'); await yonTik(s, 'in'); }), ['ek'], { ek: 'mesajYer', lead: true });
A('E4.mesaj.bos', 'E4', 'Mesaj ekle (elle) · boşken Kaydet', iki(mesajKaydet), ['ek'], { ek: 'mesajHata', lead: true });
A('E4.mesaj.gelen', 'E4', 'Mesaj ekle · ← Müşteri cevap verdi "Fiyat nedir?" + Kaydet', iki(mesajEkle('in', 'Fiyat nedir?')), ['ek'], { ek: 'mesajSonra', lead: true });
A('E4.mesaj.giden', 'E4', 'Mesaj ekle · → Ben mesaj attım "Yarın ararım." + Kaydet', iki(mesajEkle('out', 'Yarın ararım.')), ['ek'], { ek: 'mesajSonra', lead: true });
A('E4.cevaponer', 'E4', 'gelen mesajdan sonra · Recla cevap önersin', iki(async s => { await mesajEkle('in', 'Fiyat nedir?')(s); await (s.taraf === 'canli' ? tikla(s.p, s.p.locator('#rc-drawer-sheet [data-recla-reply]'), 3000) : tikla(s.p, s.p.locator('.itilen:not(.cikiyor) .lead-oner'), 3600)); }), ['ekran', 'giden', 'cevap'], { lead: true });
A('E4.yanitla', 'E4', 'gelen mesajdan sonra · mesaj satırında ↩ Yanıtla', iki(async s => { await mesajEkle('in', 'Fiyat nedir?')(s); await (s.taraf === 'canli' ? tikla(s.p, s.p.locator('#rc-drawer-sheet [data-reply-msg]'), 3000) : tikla(s.p, s.p.locator('.itilen:not(.cikiyor) .ld-yanitla'), 3600)); }), ['ekran', 'giden', 'bildirim'], { lead: true });
A('E4.kopya', 'E4', 'mesaj satırında ⧉ (taslak)', iki(s => s.taraf === 'canli' ? tikla(s.p, s.p.locator('#rc-drawer-sheet [data-copy-msg]').first(), 1400) : tikla(s.p, s.p.locator('.itilen:not(.cikiyor) .ld-kopya').first(), 1400)), ['bildirim', 'ek'], { ek: 'acikMusteri', lead: true });
const kazanBos = s => durumTik('kazanıldı')[s.taraf === 'canli' ? 0 : 1](s);  // tutar sorusu boş geçilir
A('E4.kapanis', 'E4', 'durum › kazanıldı: son giden mesaj (taslak) kapanış', iki(kazanBos), ['ek'], { ek: 'thread', lead: true });
A('E4.kupa', 'E4', '→ Ben mesaj attım + kazanıldı → öteki giden mesajda kapanış işareti', iki(async s => { await mesajEkle('out', 'Yarın ararım.')(s); await kazanBos(s); await (s.taraf === 'canli' ? tikla(s.p, s.p.locator('#rc-drawer-sheet [data-mark-won]').first(), 1800) : tikla(s.p, s.p.locator('.itilen:not(.cikiyor) .ld-kupa').first(), 1400)); }), ['bildirim', 'ek'], { ek: 'thread', lead: true });
yalnizP('E4.kaydir', 'E4', 'P · müşteri detayını soldan kaydır (kenardan geri)', pMusteri, s => surukle(s.p, '.itilen:not(.cikiyor)', 220, 0, 8), ['ekran']);
yalnizP('E4.kaydir.asagi', 'E4', 'P · müşteri detayını aşağı çek (kaydırma alanının dokunma dinleyicisi)', pMusteri, s => surukle(s.p, '.itilen:not(.cikiyor) .kaydir', 0, 160), ['ekran']);

// ── farkların gerekçesi (fark bu tabloda yoksa gerekçesiz sayılır → çıkış 1) ──
// anahtar: adım kimliği + ':' + alan · değer: gerekçe (metin) ya da (genişlik, canlı, P) → gerekçe | null: işlev yalnız beklenen desende gerekçe verir,
// başka bir değer gelirse fark gerekçesiz sayılır (gerekçe tablosu farkı örtmesin diye).
const js = v => { try { return JSON.parse(v); } catch { return null; } };
const dz = v => Object.values(js(v) || {});  // alanNorm dizileri {"0": …} nesnesine çevirir
const GEREKCE = {
  'E1.1:ek': 'Karşılama cümlesi: canlı "Yusuf, bugün ne yapalım?" (iş adı yok: main\'de .rc-welcome__hi{display:none} "Selam tek yerde", app/index.html:18110). P "Yusuf, CryptoHighway için bugün ne yapalım?": görevde korunacak karşılama bu cümle (SONUC S14 korunanlar) ve S14 (kullanıcı 28 Eyl 07:03, iş adı her ekranda). P geri alınmadı.',
  'E1.3:giden': 'Aynı kural, farklı veri: canlı "<hedef kitlenin kısa adı> segmentinde 10 yeni lead ara", kısa ad boşsa "Yeni lead ara" (app/index.html:12430 split("·")[0] · :12451). Canlıda hedef kitle boşken ana ekran hiç açılmıyor ("Üç satır, sonra arıyorum" formu, ölçüldü), bu yüzden canlı kopyada dolu. P\'deki CryptoHighway kaydında hedef kitle yok (C akışında "Kime" satırı kayıtta yok); uydurulmadı. P aynı kuralla (icpKisa) "Yeni lead ara" gönderir; canlı kısa adı boş hâlde de aynısını gönderir (E1.3.kural, ölçüldü).',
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
// ── deneme 4 ──
const CANLI_BOS = 'Canlı kusuru (E4.sor ile aynı kod yolu: sheet.remove() + showScreen("home"), body.rc-page-active kalır): detay kartı kalkar, sohbet gizli, ekran boş; istem yine gider ve robot cevap verir. P canlının amacını yapar: sohbet açılır. Kusur P\'ye kopyalanmadı.';
for (const k of ['E4.cevaponer', 'E4.tavsiye.aktar']) GEREKCE[k + ':ekran'] = (w, c, p) => /^boş/.test(c) && p === 'sohbet' ? CANLI_BOS : null;
const OLU = ad => `Canlı kusuru: müşteri detayındaki ${ad} düğmesinin dinleyicisi yok (dinleyiciler yalnız Onay kuyruğunun renderQueue'sunda, app/index.html:8491-8532; renderLeadDetail bu düğmeyi basar ama bağlamaz): dokunuş sonuçsuz (ölçüldü). P canlının kuyruk dinleyicisindeki işi yapar (metin birebir); ölü düğme P'ye kopyalanmadı.`;
GEREKCE['E4.yanitla:ekran'] = (w, c, p) => /^kart:/.test(c) && p === 'sohbet' ? OLU('↩ Yanıtla') : null;
GEREKCE['E4.yanitla:giden'] = (w, c, p) => c === '(yok)' && /lead'inin şu inbound mesajına yanıt taslığı çıkar: "Fiyat nedir\?"/.test(p) ? OLU('↩ Yanıtla') : null;
GEREKCE['E4.kopya:bildirim'] = (w, c, p) => c === '(yok)' && p === 'Mesaj panoya kopyalandı' ? OLU('⧉ (kopyala)') : null;
GEREKCE['E4.kupa:bildirim'] = (w, c, p) => p === c + ' / Bu mesaj kapanış olarak işaretlendi' || p === c + ' | Bu mesaj kapanış olarak işaretlendi' ? OLU('kapanış işareti') + ' Önceki bildirim ("' + c + '") iki tarafta aynı.' : null;
GEREKCE['E4.kupa:ek'] = (w, c, p) => { const cm = (js(c) || {}).mesaj || [], pm = (js(p) || {}).mesaj || []; const k = x => /kapanış/i.test(x || '');
  return cm.length === 2 && pm.length === 2 && !k(cm[0]) && k(cm[1]) && k(pm[0]) && !k(pm[1]) ? OLU('kapanış işareti') + ' Canlıda kapanış son giden mesajda kalır (kazanıldı geçişinde atanan, E4.kapanis aynı); P işareti dokunulan mesaja taşır.' : null; };
GEREKCE['E4.tavsiye.yenile:istek'] = (w, c, p) => /claude-proxy\/lead-tip/.test(c) && p === '(yok)' ? 'P veritabanına ve yapay zekâya bağlı değil: canlı tavsiyeyi sunucuda yeniden yazdırır (POST claude-proxy/lead-tip; ölçümde istek yerelde karşılandı, aynı kayıt döndü). P "Recla düşünüyor…" gösterip kayıttaki notu yeniden okur. Ekrandaki sonuç iki tarafta aynı (ek alanı).' : null;
const GMAIL_G = (w, c, p) => /^sayfadan çıkar .*\/auth\/v1\/authorize/.test(c) && p === 'sayfa:Araçlar' ? 'Gmail bağlama (E1.5 ile aynı): canlı owners.meta\'ya mail_channel yazıp (PATCH) Google izin akışına gider (Supabase auth/v1/authorize, gmail.send + gmail.readonly; ölçümde istek yerelde karşılandı, Google\'a gidilmedi). Prototipte hesap/izin akışı yok (hesap açma ve OAuth izni verilmez); P aynı dokunuşta Araçlar sayfasını açar (Gmail · Göndermek için bağla).' : null;
for (const h of ['Y', 'A']) {
  GEREKCE[`E1M.${h}.kapi.dg:ekran`] = GMAIL_G;
  GEREKCE[`E1M.${h}.gor:ek`] = (w, c, p) => /^(görünür|örtülü)$/.test(c) && /^(örtülü|ekran dışı)$/.test(p) ? `Açılışta canlıda "${c}"${c === 'örtülü' ? ' (yazma kutusunun arkasında)' : ''}, P'de "${p}". ` + 'Kapı canlıyla aynı yerde (test bandından sonra, Başlangıç adımlarından önce), ama P\'de üstte yalnız prototipte olan katmanlar var (E1.gor.baslangic ile aynı: prototip şeridi + Recla Beyni bandı + renk anahtarı 375\'te 227 px, iş bandı 63 px; 1280\'de telefon çerçevesi). Açılışta yazma kutusunun altında; bir kaydırmada görünür ve basılır (E1M.' + h + '.ulas · E1M.' + h + '.kapi.dg, ölçüldü).' : null;
}
GEREKCE['E1M.Y.bekleyen:ekran'] = (w, c, p) => /^kart:/.test(c) && p === 'sekme:Onay' ? `Açılan yer aynı iş: onay bekleyen taslaklar. Canlı Onay Kuyruğu'nu alt kart (sheet) olarak açar ("${c.slice(5)}"), P Onay sekmesine geçer (P4 gezinme dili, S3 Claude iPhone; P'de Onay alt sekme, canlıda yan menü).` : null;
GEREKCE['E1M.sicak.ac:ekran'] = (w, c, p) => /^kart: ?Müşteriler$/.test(c) && p === 'sekme:Müşteriler' ? 'Açılan yer aynı: Müşteriler listesi (ek alanı aynı: liste ve satır sayısı). Canlı listeyi alt kart (sheet) olarak açar (showCustomersSheet; ardından _openThread yazışmayı arka paneldeki #rc-thread\'e kurar, ekranda görünmez; app/index.html:12967-12973), P Müşteriler sekmesine geçer (P4 gezinme dili, S3).' : null;
GEREKCE['E1M.Y.zil:ekran'] = (w, c, p) => /^kart:/.test(c) && p === 'sekme:Onay' ? `Açılan yer aynı iş: onay bekleyen taslaklar (canlı "${c.slice(5)}" alt kartı, P Onay sekmesi; E1M.Y.bekleyen ile aynı). Canlıda giriş, ana ekranın üstündeki "N mesaj paketi onayını bekliyor ›" bandı (#rc-bell; yeni paket gelince sallanır). P'de aynı iş alt sekme çubuğundaki Onay: her ekranda durur, sayı rozetlidir ve yeni taslak gelince nabız atar (S4, 28 Eyl 06:47: menüde "Onay"; P4 gezinme, S3 Claude iPhone). Bant P'ye ayrıca taşınmadı: aynı ekranda "N onay bekliyor →" satırı (E1M.Y.bekleyen) ve Onay sekmesi aynı yere götürüyor.` : null;
GEREKCE['E1M.Y.zil:ek'] = (w, c, p) => c === 'bekleyen: ' + HAL.Y.batches.length && p === 'bekleyen: ' + HAL.Y.msgs.length ? `Aynı kayıt, farklı birim: canlı bant onay bekleyen paketi sayar (${HAL.Y.batches.length} paket), P'nin Onay rozeti taslağı sayar (${HAL.Y.msgs.length} taslak; Onay sekmesi taslakları tek tek listeler: "Bekleyen taslaklar ${HAL.Y.msgs.length}"). Paket sayısı P'de karşılamadaki "${HAL.Y.batches.length} onay bekliyor →" satırında ve "Onayla & gönder (${HAL.Y.batches.length})" düğmesinde (E1M.Y.ozet · E1M.Y.toplu.gor, aynı).` : null;
GEREKCE['E1M.Y.toplu:bildirim'] = (w, c, p) => /^\d+ mesaj kanala gitti$/.test(c) && p === 'Günlük hedef tamam · seri 4 gün oldu | ' + HAL.Y.msgs.length + ' taslak onaylandı · test modunda gitmedi' ? `Soru aynı; evet deyince canlı bekleyen paketleri sunucuda kanala gönderir (POST claude-proxy/approve-batch, app/index.html:13426-13473; ölçümde istek yerelde karşılandı, sunucu cevabı boş olduğu için bildirim "${c}"). P'de hesap ve kanal yok, test modu açık (Onay: "Onayladıkların gerçek alıcıya gitmez"): bekleyen ${HAL.Y.msgs.length} taslak onaylanır, gönderilmez; bildirim tek taslak onayındaki sözle ("test modunda gitmedi"). Ondan önceki "Günlük hedef tamam" bildirimi P4'ün günlük hedef kartından (yalnız P'de; tek tek onaylayınca da çıkar).` : null;
const TOPLU_GOR_G = (w, c, p) => { const [cg, ct] = c.split(' · '), [pg, pt] = p.split(' · '); return cg === 'görünür' && /^(örtülü|kısmen örtülü|ekran dışı)$/.test(pg) && ct === pt && /^Onayla & gönder \(\d+\)$/.test(ct) ? `Düğme, yazısı ve sayısı aynı. Yeri farklı: canlıda düğme ekrana sabit, yazma kutusunun sağ üstünde yüzer ve kutudaki yazının üstüne biner (#rc-approve{position:fixed}, app/index.html:13230). P'de karşılama cümlesinin hemen altında, sayfa akışında ("N taslak bekliyor" satırının altı): yüzen düğme ${w}'te korunan karşılama cümlesini örterdi. Açılışta P'de "${pg}" (yazma kutusunun arkasında); bir kaydırmada görünür ve basılır (E1M.Y.ulas · E1M.Y.toplu, ölçüldü).` : null; };
GEREKCE['E1M.Y.toplu.gor:ek'] = TOPLU_GOR_G; GEREKCE['E1M.Y.toplu.iptal:ek'] = TOPLU_GOR_G;
GEREKCE['E1M.Y.toplu:istek'] = (w, c, p) => c === 'POST /functions/v1/claude-proxy/approve-batch' && p === '(yok)' ? 'Canlı onayı sunucuya yazar ve gönderimi sunucu yapar (approve-batch, batch_id: all). P veritabanına ve kanala bağlı değil: onay sayfa kaydına işlenir (Onay listesi boşalır, müşteri detayında taslak "onaylandı"), dışarı istek çıkmaz.' : null;
GEREKCE['E1M.sicak.zil:ekran'] = (w, c, p) => /^kart: ?Müşteriler$/.test(c) && p === 'sekme:Müşteriler' ? 'Açılan yer aynı: Müşteriler listesi, "cevap geldi" süzgeciyle (ek alanı aynı: süzgeçten geçen satır sayısı). Canlı listeyi alt kart (sheet) olarak açar (showCustomersSheet({initialStatusFilter: "replied"}), app/index.html:10703-10712), P Müşteriler sekmesine geçer ve bölümlüde "Cevap" seçilir (P4 gezinme dili, S3).' : null;
const KAYNAK_ETIKET = x => String(x).replace(/canlı veritabanından kopya · \d+ \S+ \d\d:\d\d|canlı veritabanı/, '⟨kaynak⟩');
const KURAL_BOSLUKSUZ = x => KAYNAK_ETIKET(x).replace(/\s+/g, '');
const KURAL_AYNI = 'Satırlar, sıra ve kapı sayısı aynı (canlı motor_kurallari() ile P\'nin dosyası aynı: künye.kural). Tek fark kaynak etiketi: canlı "canlı veritabanı", P "canlı veritabanından kopya · <an>" (P veritabanına bağlı değil; dosya tools/kur/kur_motor_kurallari.py ile canlının kendi çağrısından, anon GET ile basıldı; --sina canlıyla aynı mı söyler).';
const KURAL_MARKA = ' Ayrıca canlıda "Recla" kelimesinden sonra fazladan bir boşluk okunuyor: canlı sayfa bu kelimeyi her metinde bir span (class rc-gold) ile sarar (rcApplyBrandToTextNodes, app/index.html:10420-10446) ve kural özetinin biçimi (.rc-kr__mt span{display:-webkit-box}, :14274) sarmalayıcıyı da kutu yapar; kelime kendi satırına düşer. Harfler ve sıra aynı (boşluklar atılınca iki metin birebir); P\'de sarmalayıcı yok, satır kırılmaz.';
const KURAL_G = (w, c, p) => c === p ? null : KAYNAK_ETIKET(c) === KAYNAK_ETIKET(p) ? KURAL_AYNI : KURAL_BOSLUKSUZ(c) === KURAL_BOSLUKSUZ(p) ? KURAL_AYNI + KURAL_MARKA : null;
for (const k of ['E3.kural.satir', 'E3.kural.satir.automation', 'E3.kural.satir.business']) GEREKCE[k + ':ek'] = KURAL_G;
const CYOK = 'canlıda yok';
const JEST_KART = (w, c, p) => c === CYOK && (p === 'sayfa:Robot' || p === '(yok)') ? 'P robot kartı alt kart (S3 Claude iPhone): perdeye dokunmak ve tutamağı aşağı çekmek kartı kapatır; sonuç Bitti ile aynı (E3.kapat: "sayfa:Robot", giden yok; ölçüldü). Canlıda kart tam ekran, perdesi display:none, tutamak yok; kart × ile kapanır (E3.kapat).' : null;
for (const k of ['E3.perde', 'E3.tutamak']) for (const a of ['ekran', 'giden']) GEREKCE[`${k}:${a}`] = JEST_KART;
GEREKCE['E4.kaydir:ekran'] = (w, c, p) => c === CYOK && p === 'sekme:Müşteriler' ? 'P müşteri detayı itilen sayfa (P4, iOS gezinmesi): soldan kenardan kaydırmak geri götürür; sonuç Geri ile aynı (Müşteriler listesi; Geri E4.kalici.* ile ölçüldü). Canlıda detay alt kart; kaydırma hareketi yok, ← Geri düğmesi var.' : null;
const CEK_G = 'P sayfalarının kaydırma alanında (.kaydir) aşağı çekip yenileme dinleyicisi var; yenileme yalnız liste sayfalarında verilir (Sayfa: yenile yoksa çekme hiçbir şey yapmaz). Bu ekranda yenileme yok: çekince ekran ve yazma kutusu değişmedi (ölçüldü). Canlıda aşağı çekip yenileme yok.';
GEREKCE['E4.kaydir.asagi:ekran'] = (w, c, p) => c === CYOK && p === 'sayfa:' + lead.business_name ? CEK_G : null;
GEREKCE['E1.kaydir:ekran'] = (w, c, p) => c === CYOK && p === 'ana ekran' ? CEK_G : null;
GEREKCE['E1.kaydir:yazi'] = (w, c, p) => c === CYOK && p !== '(boş)' ? CEK_G : null;

// ── koşu ──
async function kos(adim, w, taraf, lead) {
  const s = await baglam(w, taraf, adim.o); s.taraf = taraf; s.w = w;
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
    if (adim.o.ek && !s.kayit.pYok && !s.kayit.cYok) { const e = typeof adim.o.ek === 'string' ? EK[adim.o.ek] : EK.gbDugme(adim.o.ek); kayit.ek = await e[taraf](s.p); if (adim.o.ilkSatir && typeof kayit.ek === 'string') kayit.ek = kayit.ek.split(/(?<=\.)\s/)[0]; }
    if (s.kayit.pYok) for (const a of adim.alanlar) kayit[a] = "P'de yok";
    if (s.kayit.cYok) for (const a of adim.alanlar) kayit[a] = 'canlıda yok';
    kayit.hata = s.hata;
  } catch (e) { kayit.kor = String(e.message || e).split('\n')[0].slice(0, 200); }
  if (process.env.CEK) await s.p.screenshot({ path: join(process.env.CEK, `${adim.id}-${taraf}-${w}.png`) }).catch(() => {});
  await s.c.close();
  return kayit;
}
const alanNorm = (alan, v) => {
  if (v == null) return '(yok)';
  if (alan === 'giden') return NORM(String(v).replace(/Cevabın ilk satırı: ".*…"$/, 'Cevabın ilk satırı: "⟨kendi mesajı⟩…"').replace(/^(Lead: ".*" \(id )[^,]+,/, '$1⟨kimlik⟩,').replace(/\(id [^),\s]+\)/g, '(id ⟨kimlik⟩)'));
  if (typeof v === 'object') return JSON.stringify(Object.fromEntries(Object.entries(v).map(([a, b]) => [a, Array.isArray(b) ? b.map(NORM) : NORM(b)])));
  if (Array.isArray(v)) return JSON.stringify(v.map(NORM));
  return NORM(v);
};

// deneme 4 · canlı kopyanın kaydı P'nin kaydından (dogrula:S14-2:k:1 ÇÜRÜTEN 2: P'nin taslağı canlı fikstürde yoktu): P hâle kendi akışıyla gelir, db okunur
// (müşteriler · Onay taslakları), aynı kayıt canlının tablolarına çevrilir: leads (durum · skor · not → reader_claud_tip) · messages (taslak = giden, drafted,
// müşteriye bağlı, paket = batch) · batches (awaiting_approval). Kimlik ve saatler P'nin; P her koşuda yeniden doğar (kimlik giden metinde ⟨kimlik⟩, saat SS:DD).
const P2C = { yeni: 'discovered', kuyruk: 'queued', ulasildi: 'reached', cevap: 'replied', gorusuyor: 'in_conversation', randevu: 'booked', kazanildi: 'won', kayip: 'lost' };
async function pVeri(kur) {
  const s = await baglam(1280, 'p'); s.taraf = 'p'; await kur(s);
  const v = await s.p.evaluate(() => window.__rcApp.kayit());  // P kaydının kopyası (ui.kayit, salt okuma)
  await s.c.close(); return v;
}
const canliVeri = (v, degis = {}) => { const simdi = Date.now(), iso = t => new Date(t || simdi).toISOString();
  const leads = v.musteri.map((m, i) => ({ id: m.id, short_id: 12 + i, owner_id: OWNER_ID, business_name: m.ad, segment: m.tur, district: m.ilce, status: P2C[m.pdurum] || 'discovered', score: m.skor ?? null,
    phone: null, whatsapp: null, email: null, website: null, ig_handle: null, source: 'ornek', raw: {}, notes: m.notlar || null, sold_amount_tl: m.satis ?? null, won_from_message_id: null, reader_claud_tip: m.not || null,
    score_reasoning: null, system_id: null, created_at: iso(m.olusma), updated_at: iso(simdi), ...(degis[i] || {}) }));
  const msgs = v.onay.map(o => { const l = v.musteri.find(m => o.musteri ? o.musteri === m.id : o.kime === m.ad);
    return { id: o.id, owner_id: OWNER_ID, lead_id: l ? l.id : null, system_id: null, batch_id: o.paket || 'p0', direction: 'out', status: 'drafted', content: o.metin, channel_id: null, channels: null, created_at: iso(o.olusma), sent_at: null }; });
  const batches = [...new Set(v.onay.map(o => o.paket || 'p0'))].map(id => ({ id, owner_id: OWNER_ID, system_id: null, status: 'awaiting_approval', created_at: iso(simdi) }));
  return { leads, msgs, batches }; };
const pvY = await pVeri(pMusteri), pvA = await pVeri(pAraEkle);
HAL = { Y: canliVeri(pvY), A: canliVeri(pvA), Ycevap: canliVeri(pvY, { 0: { status: 'replied' } }), Aulas: canliVeri(pvA, { 0: { status: 'reached' } }) };
const lead = HAL.Y.leads[0], leadA = HAL.A.leads[0];  // E4: #a-musteridetay'ın açtığı müşteri (db.musteri[0]) · hâl A'da ilk aday
{ const s = await baglam(1280, 'p'); s.taraf = 'p'; await acP(s, 'a');
  pIs = await s.p.evaluate(() => { const i = window.__rcApp && window.__rcApp.is; return i ? { ad: i.ad, ne: i.teklif || i.tur || '', icp: i.icp || '', sehir: i.sehir || '' } : null; });
  await s.c.close(); kunye.p_is = pIs; }
kunye.hal = Object.fromEntries(Object.entries(HAL).map(([k, v]) => [k, { musteri: v.leads.map(l => l.business_name + ' · ' + l.status), taslak: v.msgs.length, paket: v.batches.length }]));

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
  // deneme 4 (dogrula:S14-2:k:2 İKİNCİL): rolsüz, yalnız React olay bağı olan öğeler (div.kaydir · div.tutamak · div.perde · itilen sayfa): dokunma hareketi
  const tepki = e => { const k = Object.keys(e).find(x => x.startsWith('__reactProps')); const pr = k && e[k]; if (!pr) return null;
    const t = ['onClick', 'onPointerDown', 'onTouchStart', 'onMouseDown'].filter(x => typeof pr[x] === 'function'); return t.length ? t.join('+') : null; };
  const ekstra = [kok, ...kok.querySelectorAll('*')]; if (kokSec === '.tabaka.acik') { const pd = document.querySelector('.perde.acik'); if (pd) ekstra.push(pd); }
  for (const e of ekstra) { if (e === document.body || e.matches(sec) || e.closest(sec)) continue; const t = tepki(e); if (!t) continue;
    const r = e.getBoundingClientRect(), cs = getComputedStyle(e); if (!(r.width > 0 && r.height > 0) || cs.visibility === 'hidden' || cs.display === 'none') continue;
    if (cs.pointerEvents === 'none') continue;  // dokunuş almaz: kapalı perde (.perde{pointer-events:none}; açıkken .perde.acik, E3.perde)
    out.push(e.tagName.toLowerCase() + ' «» class=' + (e.getAttribute('class') || '') + ' tepki=' + t); }
  return out; };
const KOKSEC = {
  e2c: () => { const b = [...document.querySelectorAll('#rc-stream .rc-bub[data-role="assistant"]')].pop(); if (!b) return '#yok'; b.id = '__bb'; return '#__bb'; },
  e2p: () => { const g = [...document.querySelectorAll('.itilen:not(.cikiyor) .gb')].pop(); if (!g) return '#yok'; g.parentElement.id = '__gb'; return '#__gb'; },
  e4p: () => { const x = [...document.querySelectorAll('.itilen:not(.cikiyor)')].pop(); if (!x) return '#yok'; x.id = '__md'; return '#__md'; },
};
const ENV = [
  { id: 'E0.E1', ekran: 'E1', ad: 'karşılama + yazma kutusu (sayfanın tamamı)', ch: acCanli, ph: s => acP(s, 'a'), ck: null, pk: null, o: { leadSayi: 0 } },
  // deneme 4: müşterili karşılama dört hâlde (dogrula:S14-2:k:2 "E0.E1 yalnız leadSayi: 0")
  { id: 'E0.E1.Y', ekran: 'E1', hal: 'Y', ad: 'karşılama · hâl Y (MONEY IN yolu: 2 aday + 2 taslak)', ...KH.Y, ck: null, pk: null, o: { hal: 'Y' } },
  { id: 'E0.E1.A', ekran: 'E1', hal: 'A', ad: 'karşılama · hâl A (aramadan 3 aday)', ...KH.A, ck: null, pk: null, o: { hal: 'A' } },
  { id: 'E0.E1.sicak', ekran: 'E1', hal: 'Ycevap', ad: 'karşılama · hâl Y + müşteri cevap geldi', ...KSC, ck: null, pk: null, o: { hal: 'Ycevap' } },
  { id: 'E0.E1.takip', ekran: 'E1', hal: 'Aulas', ad: 'karşılama · hâl A + müşteri ulaşıldı', ...KTK, ck: null, pk: null, o: { hal: 'Aulas' } },
  { id: 'E0.E2', ekran: 'E2', ad: 'son robot mesajı + geri bildirim çubuğu', ch: async s => { await canliCevap(s); await s.p.locator('#rc-stream .rc-bub[data-role="assistant"]').last().hover(); await s.p.waitForTimeout(300); }, ph: pCevap, ck: 'e2c', pk: 'e2p', o: {} },
  ...[['marketing', 'Strategic Marketing'], ['automation', 'AI Automation'], ['business', 'Business Mastery']].map(([k, ad]) => ({ id: 'E0.E3.' + k, ekran: 'E3', robot: k, ad: 'robot kartı · ' + ad, ch: canliRobot(k), ph: pRobot(ad), ck: '#rc-drawer-sheet', pk: '.tabaka.acik', o: {} })),
  { id: 'E0.E4', ekran: 'E4', ad: 'müşteri detayı', ch: canliMusteri, ph: pMusteri, ck: '#rc-drawer-sheet', pk: 'e4p', o: { lead: true } },
  { id: 'E0.E4.A', ekran: 'E4', ad: 'müşteri detayı · hâl A (taslak yok)', ch: canliMusteriA, ph: pMusteriA, ck: '#rc-drawer-sheet', pk: 'e4p', o: { hal: 'A' } },
  { id: 'E0.E4.dolu', ekran: 'E4', ad: 'müşteri detayı · gelen + giden mesaj eklendi, kazanıldı', ch: async s => { await canliMusteri(s); await mesajEkle('in', 'Fiyat nedir?')(s); await mesajEkle('out', 'Yarın ararım.')(s); await kazanBos(s); },
    ph: async s => { await pMusteri(s); await mesajEkle('in', 'Fiyat nedir?')(s); await mesajEkle('out', 'Yarın ararım.')(s); await kazanBos(s); }, ck: '#rc-drawer-sheet', pk: 'e4p', o: { lead: true } },
];
// gerekçeler (yalnız bir tarafta olan ya da korunan dört ekranın dışında kalan öğeler)
const G_KABUK = 'Uygulama kabuğu (yan menü), korunan dört ekranın parçası değil: P\'de menü kullanıcının adlarıyla yeniden kuruldu (S4, 28 Eyl 06:47 · 06:50: Recla · Sistemler · Robot · İşler · Onay · Aktif İşler). Müşteriler satırı ölçümde E4\'e giriş yolu olarak kullanıldı (canlı menü › Müşteriler › satır).';
const G_PROTO = 'Prototip katmanı (yalnız prototipte, ürünün parçası değil): şerit Gezin · Aa · senaryo A/B/C (S14 28 Eyl 07:03 "2-3 çeşit prototip") · palet/tema ve #FF0033 anahtarı (S16 · S11 kural 6) · Recla Beyni bandı (S5). Canlıda karşılığı olmaz.';
const G_MENU_P = 'P\'nin yan menüsü ve üst çubuğu (S4, 28 Eyl 06:47 · 06:50 · 22:34: yatay üçgen + Recla · iş seçici · Sistemler · Robot · İşler · Onay · Aktif İşler · Yeni iş; S6 "her yerde her yeri gezebilmeliyim" arama). Kabuk; korunan dört ekranın parçası değil.';
const G_IS_P = 'İş adı ve iş seçici (S14: CryptoHighway tek iş, 28 Eyl 15:03; "içine işyeri ve ya proje entegre edilmiş gibi", 07:03): P\'de iş adı her ekranda; canlıda iş seçici yok.';
const G_SISTEM_P = 'İşin sistemleri ve projesi (S14 07:03 "işyeri ve ya proje entegre edilmiş gibi": App Store · site · Satoshi\'s Keyboard projesi) ve MONEY IN kartı (S14 · MONEY IN FIRST): yalnız P\'de, canlıda karşılığı yok.';
const G_SEKME_P = 'P\'nin alt sekme çubuğu (P4 gezinme, S3 Claude iPhone): Sohbet · Onay · Cevaplar · Müşteriler · Daha. Canlıda aynı yerler yan menüde (kabuk). Ölçümde P\'de E4\'e #a-musteridetay derin bağlantısıyla (MONEY IN yolu seçili, 2 örnek aday) girilir; hâl A\'da Müşteriler sekmesi › satırla (E4.A.mesajlar · E4.ilkmesaj), Geri → liste → satır yolu E4.kalici.* adımlarında; Sohbet sekmesi E1M hâllerinde karşılamaya dönüş yolu.';
const G_SISTEMSEC_P = 'Yazma kutusundaki sistem seçici (S4 "select system", 28 Eyl 22:34): yalnız P\'de.';
const G_KART_P = 'Robot mesajındaki MONEY IN yolu kartı (P4 sohbeti, S14 MONEY IN): yalnız P\'de; canlıda sohbet cevabı düz metin.';
const G_ROBOTSEC_P = '"Bu robotla çalış" (S4 28 Eyl 06:47 "Robot … seçili robot yazacak"): P\'de robot seçimi karttan; canlıda robot kartının görünür bir girişi yok (E3.kapat gerekçesi).';
const G_P4_MD = 'P4 müşteri detayının kendi parçaları (S3 Claude iPhone · S14 müşteri gözüyle): Sohbet · Ara · Randevu · Mesajlaşmayı aç · Recla ile ilerle (sohbet kaydını ve arama/randevu kartlarını açar) ve "Recla notu"nun geri bildirim çubuğu (E2 ile aynı çubuk). Recla notunun kendisi canlının tavsiye yuvasıyla aynı işi yapar (E4.tavsiye · Aktar · yenile, ölçüldü).';
const G_ROBOTCIP_P = 'Seçili robot çipi (S4, 28 Eyl 06:47 "Robot … seçili robot yazacak"): yalnız P\'de, robot seçiliyken; dokununca o robotun kartını açar (kartın kendisi E3.ac.* ile ölçüldü). Canlıda robot kartının görünür bir girişi yok (E3.kapat gerekçesi).';
const G_PARA_P = 'MONEY IN kartının düğmesi (S14 · MONEY IN FIRST; kart yalnız P\'de): yol seçiliyken "Taslaklara bak" Onay sekmesini açar; aynı yere canlıdaki karşılığı olan "N onay bekliyor →" (E1M.Y.bekleyen) ve Onay sekmesi (E1M.Y.zil) de götürür.';
const G_AKTIF_P = 'Aktif İşler satırı (S4, 28 Eyl 06:50 "Son Sohbet tabirini istemiyorum, onun yerine Aktif İşler"): o işin sohbetini açar. Yalnız P\'de ana ekranda; canlıda sohbet geçmişi yan menüde (kabuk).';
const G_BILDIRIM_P = 'Bildirim balonu (P4): yukarı kaydırınca erken kapanır, dokunmasan 3 saniyede kendi kapanır. Canlıda bildirim yalnız kendi kapanır, dokunma dinleyicisi yok. Bildirimin metni her adımda "bildirim" alanıyla ölçülür.';
const hepsi = ids => ids;  // okunurluk
const ESLE = {
  canli: [
    [/id=dz-side-new|data-dz-go=|data-dz-sheet=/, { g: G_KABUK }],
    [/id=goCatalog/, 'E1.menu'],
    [/data-step=lead/, 'E1.3,E1.3.kural'], [/data-step=batch/, 'E1.4'], [/data-step=email/, 'E1.5'],
    [/«[^»]*Mail».* data-core-act=/, 'E1.durum.Mail'], [/«[^»]*Test».* data-core-act=/, 'E1.durum.Test'],
    [/«Bekleyenleri göster».* data-prefill/, 'E1.dene.1'], [/«Yeni müşteri adayı ara».* data-prefill/, 'E1.dene.2,E1.dene.2.kural'], [/«Bugünün özeti».* data-prefill/, 'E1.dene.3'], [/«En sıcak 3 adaya e-posta taslağı».* data-prefill/, 'E1.dene.4'],
    [/id=composerInput/, 'E1.0,E1.6,E1.7'], [/id=composerClear/, 'E1.7'], [/id=rc-plus/, 'E1.8'], [/id=rc-mic/, 'E1.9'], [/id=composerSend/, 'E1.6,E1.s'],
    [/rc-bub__copy|^button «⧉»(?!.*data-copy-msg=)/, 'E2.1'], [/data-fb=up/, 'E2.2'], [/data-fb=down/, 'E2.3'], [/data-rx=rewrite/, 'E2.4,E2.5'], [/data-rx=shorter/, 'E2.6'], [/data-rx=aggressive/, 'E2.7'], [/data-rx=concrete/, 'E2.8'],
    [/data-rc-sek=adim/, (m, e) => e.robot === 'marketing' ? 'E3.adimlar' : 'E3.adimlar.' + e.robot], [/data-rc-sek=kural/, (m, e) => e.robot === 'marketing' ? 'E3.kural.hata,E3.kural.bos,E3.kural.satir' : 'E3.kural.satir.' + e.robot],
    [/data-rc-adim=(\d+)/, (m, e) => e.robot === 'marketing' ? 'E3.adim.' + m[1] : `E3.adim.${e.robot}.${m[1]}`],
    [/data-close=/, (m, e) => e.ekran === 'E4' ? 'E4.kapat' : e.robot === 'marketing' ? 'E3.kapat' : 'E3.kapat.' + e.robot],
    [/data-back=/, 'E4.kalici.liste,E4.kalici.detay'], [/data-edit-score=/, 'E4.skor,E4.skor.iptal,E4.skor.kirp,E4.skor.hata,E4.skor.kalici'], [/data-tip-gen=/, 'E4.tavsiye'], [/href=https:\/\/www\.google\.com\/maps/, 'E4.harita'],
    [/data-status=discovered/, 'E4.durum.yeni'], [/data-status=queued/, 'E4.durum.kuyruk'], [/data-status=reached/, 'E4.durum.ulaşıldı'], [/data-status=replied/, 'E4.durum.cevap geldi'],
    [/data-status=in_conversation/, 'E4.durum.görüşüyor'], [/data-status=booked/, 'E4.durum.randevu'], [/data-status=won/, 'E4.durum.kazanıldı,E4.kazanildi.tutar'], [/data-status=lost/, 'E4.durum.kayıp'],
    [/data-quick=email/, 'E4.sor.email'], [/data-quick=research/, 'E4.sor.research'], [/data-quick=angle/, 'E4.sor.angle'], [/data-quick=risk/, 'E4.sor.risk'], [/data-quick=reply/, 'E4.sor.reply'], [/data-quick=(followup|close|postmortem)/, 'E4.kalici.sor'],
    [/data-recla-first=/, 'E4.ilkmesaj'], [/data-lead-delete=/, 'E4.sil,E4.sil.iptal'], [/data-notes=/, 'E4.not.yaz,E4.not.oto,E4.not.kalici'], [/data-save-notes=/, 'E4.not.kaydet,E4.not.kaydet2,E4.not.bos'],
    [/data-dir=/, 'E4.mesaj.yon,E4.mesaj.yon.in'], [/data-msg-channel=/, 'E4.mesaj.kanal'], [/data-msg-body=/, 'E4.mesaj.gelen,E4.mesaj.giden'], [/data-save-msg=/, 'E4.mesaj.bos,E4.mesaj.gelen,E4.mesaj.giden'],
    // deneme 4
    [/ id=rc-bell( |$)/, 'E1M.Y.zil'], [/id=rc-approve/, 'E1M.Y.toplu.gor,E1M.Y.toplu.iptal,E1M.Y.toplu'], [/id=rcBellIcon/, 'E1M.sicak.zil.sayi,E1M.sicak.zil'],
    [/id=rc-mailgate-btn/, (m, e) => `E1M.${e.hal[0]}.kapi.dg`], [/data-go-pending/, 'E1M.Y.bekleyen'], [/data-batch-empty/, 'E1M.A.batch'], [/data-followup-empty/, 'E1M.takip.dg'], [/data-hot-lead/, 'E1M.sicak.ac'],
    [/data-copy-msg=/, 'E4.kopya'], [/data-reply-msg=/, 'E4.yanitla'], [/data-mark-won=/, 'E4.kupa'], [/data-recla-reply=/, 'E4.cevaponer'], [/data-tip-act=/, 'E4.tavsiye.aktar'], [/data-tip-refresh=/, 'E4.tavsiye.yenile'],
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
    // deneme 4
    [/class=nav-dugme kd-zil/, 'E1M.sicak.zil.sayi,E1M.sicak.zil'], [/kd-toplu/, 'E1M.Y.toplu.gor,E1M.Y.toplu.iptal,E1M.Y.toplu'],
    [/^button «(Strategic Marketing|AI Automation|Business Mastery) Robot» class=cm|class=cm gecmis/, { g: G_MENU_P }],
    [/^button «[^»]* çalışıyor» class=cip/, { g: G_ROBOTCIP_P }], [/^button «Taslaklara bak»/, { g: G_PARA_P }],
    [/^button «[^»]*» class=satir$/, (m, e) => e.ekran === 'E1' ? { g: G_AKTIF_P } : null], [/class=bildirim[^ ]* tepki=/, { g: G_BILDIRIM_P }],
    [/kd-kapi-dg/, (m, e) => `E1M.${e.hal[0]}.kapi.dg`], [/class=kd-bekleyen/, 'E1M.Y.bekleyen'], [/class=kd-batch/, 'E1M.A.batch'], [/class=kd-takip/, 'E1M.takip.dg'], [/class=kd-sicak-satir/, 'E1M.sicak.ac'],
    [/aria-label=Kapat\b/, (m, e) => e.ekran === 'E4' ? 'E4.kapat' : null], [/rc-not-aktar/, 'E4.tavsiye.aktar'], [/rc-not-yenile/, 'E4.tavsiye.yenile'],
    [/class=ld-kopya/, 'E4.kopya'], [/class=ld-yanitla/, 'E4.yanitla'], [/class=ld-kupa/, 'E4.kupa'], [/lead-oner/, 'E4.cevaponer'],
    [/data-yon=/, 'E4.mesaj.yon,E4.mesaj.yon.in'], [/class=lead-kanal/, 'E4.mesaj.kanal'], [/class=lead-mesaj-yaz/, 'E4.mesaj.gelen,E4.mesaj.giden'], [/lead-mesaj-kaydet/, 'E4.mesaj.bos,E4.mesaj.gelen,E4.mesaj.giden'],
    [/class=perde acik tepki=/, 'E3.perde'], [/class=tutamak tepki=/, 'E3.tutamak'], [/class=sayfa itilen[^ ]* tepki=/, (m, e) => e.ekran === 'E4' ? 'E4.kaydir' : null],
    [/class=kaydir tepki=/, (m, e) => e.ekran === 'E4' ? 'E4.kaydir.asagi' : e.ekran === 'E1' ? 'E1.kaydir' : null],
  ]
};
const ADIM_ID = new Set(ADIMLAR.map(a => a.id)), ADIM_EKRAN = new Map(ADIMLAR.map(a => [a.id, a.ekran]));  // öğe yalnız kendi ekranının adımına bağlanır (başka ekranın adımı = ölçülmemiş)
const esle = (taraf, d, e) => {
  for (const [re, h] of ESLE[taraf]) { const m = d.match(re); if (!m) continue; const x = typeof h === 'function' ? h(m, e) : h; if (x == null) continue;
    if (typeof x === 'object') return { gerekce: x.g };
    const ids = x.split(','); const yok = ids.filter(i => !ADIM_ID.has(i)); if (yok.length) return { hata: 'adım yok: ' + yok.join(',') };
    const baska = ids.filter(i => ADIM_EKRAN.get(i) !== e.ekran); return baska.length ? { hata: `adım başka ekranın (${e.ekran} öğesi): ` + baska.join(',') } : { adim: ids.join(' · ') }; }
  return { eslenmemis: true };
};
const envSatir = [];
if (!SADECE || SADECE.has('E0') || ENV.some(e => SADECE.has(e.id)))
  for (const w of GEN) for (const e of ENV) {
    if (SADECE && !SADECE.has('E0') && !SADECE.has(e.id)) continue;
    const r = { w, id: e.id, ekran: e.ekran, ad: e.ad };
    for (const taraf of ['canli', 'p']) {
      const s = await baglam(w, taraf, e.o); s.taraf = taraf; s.w = w;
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
    `Kurallar: canlı motor_kurallari() ${kunye.kural.canli_satir} satır (${kunye.kural.canli_ozet}) · P /prototip/motor-kurallari.json ${kunye.kural.p_satir} satır (${kunye.kural.p_ozet}, ${kunye.kural.p_kaynak}) · ${kunye.kural.esit ? 'aynı' : 'FARKLI'}\n` +
    `Sayım: ${sonuc.sayim.adim} satır · ${sonuc.sayim.alan} alan · aynı ${sonuc.sayim.ayni} · gerekçeli fark ${sonuc.sayim.gerekceli} · gerekçesiz ${sonuc.sayim.gerekcesiz} · kör ${sonuc.sayim.kor} · canlıyla farklı dosya ${sonuc.sayim.dosya_farkli}\n\n` +
    '| Adım | Alan | Genişlik | Canlı | P | Gerekçe |\n|---|---|---|---|---|---|\n' + satir.join('\n') + '\n' +
    (envSatir.length ? (() => { const g = new Map(); for (const r of envSatir) for (const t of ['canli', 'p']) for (const x of r[t]) { const d = x.d.replace(/ (class|type)=[^ ]*( [a-z0-9-]+(?==|$))?/g, ''); const k = r.ekran + '|' + t + '|' + d + '|' + (x.adim || x.gerekce || x.hata || ''); const v = g.get(k) || { ekran: r.ekran, t, d, x, w: new Set() }; v.w.add(r.w); g.set(k, v); }
      return `\nEnvanter (E0): ${sonuc.sayim.env_ekran} ekran×genişlik · canlı ${sonuc.sayim.env_canli} öğe · P ${sonuc.sayim.env_p} öğe · adıma bağlı ${sonuc.sayim.env_adim} · gerekçeli ${sonuc.sayim.env_gerekce} · ölçülmemiş ${sonuc.sayim.env_olculmemis}\n\n| Ekran | Taraf | Öğe | Genişlik | Ölçen adım / gerekçe |\n|---|---|---|---|---|\n` +
        [...g.values()].map(v => `| ${v.ekran} | ${v.t === 'canli' ? 'canlı' : 'P'} | ${kisa(v.d)} | ${[...v.w].join(' · ')} | ${v.x.adim ? 'adım ' + v.x.adim : v.x.gerekce ? String(v.x.gerekce).replace(/\|/g, '/') : '**ÖLÇÜLMEMİŞ** ' + (v.x.hata || '')} |`).join('\n') + '\n'; })() : ''));
}
await b.close(); srvC.close(); srvP.close();
process.exit(sonuc.sayim.gerekcesiz || sonuc.sayim.kor || sonuc.sayim.dosya_farkli || sonuc.sayim.env_olculmemis || !kunye.kural.esit ? 1 : 0);
