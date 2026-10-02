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
// Tur 2 · deneme 2 (şef 99c107ce · 30 Eyl): (1) canlı kopyanın kaydında satış bilgisi artık BOŞ (P kaydında böyle alan yok; önceki fikstür dolu veriyordu):
//   yazma niyetli her istemde canlı "Mesajı senin ağzından yazacağım" formunu açar; P'ye taşındı. Form iki tarafta aynı kancayla doldurulur (formGec) ve
//   açıldığı "form" alanıyla karşılaştırılır; formun kendisi E1D adımlarında. (2) takip uyarısı (hâl Aulas4: ulaşıldı + 4 gün; P sayfa saati 4 gün ileri).
//   (3) P kaydında olmayan veriyle çıkan canlı öğeler canlıda ölçülür, P'de yokluğu ölçülür, gerekçesi yazılır: plan (iş hızı · takım) · kanal sayacı · kendi
//   yapay zekâ anahtarı · müşterinin telefonu/e-postası/sitesi. Sistem çipleri iki tarafta (canlı kopyaya P'nin 4 sistemi). (4) KAYNAK kapısı: canlı
//   kaynağında dört ekranı basan kod bölgelerindeki HER etkileşimli etiket (hangi veriyle çıkarsa çıksın) bir adıma ya da yazılı gerekçeye bağlanır.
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
// F5 (2 Eki): P'de "müşteri" 0; P tarafındaki metin seçicileri ve karşılaştırma aynı kelime haritasından (tools/kur/f5_kelime.json, üretici musterisiz ile aynı)
const F5 = JSON.parse(readFileSync(join(dirname(fileURLToPath(import.meta.url)), 'f5_kelime.json'), 'utf8'));
const kucukBas = t => t.charAt(0).toLocaleLowerCase('tr') + t.slice(1);
const OZEL = [...F5.ozel, ...F5.ozel.map(([a, b]) => [kucukBas(a), kucukBas(b)])].sort((x, y) => y[0].length - x[0].length);  // uzun ifade önce ("zor müşteriye" · "zor müşteri")
const pk = m => { let x = String(m); for (const [a, b] of OZEL) x = x.split(a).join(b); return x.replace(/([Mm])üşteri([\p{L}]*)/gu, (z, h, e) => e in F5.ek ? (h === 'M' ? 'A' : 'a') + 'day' + F5.ek[e] : z)
  .replace(/MÜŞTERİ/g, 'ADAY'); };
// geri: P'nin yeni adlarını eski adlara çevirir — YALNIZ gerekçe işlevlerine ikinci deneme olarak verilir (işlevler eski adları bekler; asıl karşılaştırma değişmez)
const GERI_EK = Object.fromEntries(Object.entries(F5.ek).map(([k, v]) => [v, k])), GERI_ALICI = Object.fromEntries(Object.entries(F5.alici).map(([k, v]) => [v, k]));
const geri = m => { let x = String(m).split(' · görüntüde eşlendi (müşteri → alıcı)').join('');
  for (const [a, b] of [...OZEL].sort((p, q) => q[1].length - p[1].length)) x = x.split(b).join(a);
  x = x.replace(/(^|[^\p{L}])([Aa])lıcı([\p{L}]*)/gu, (z, o, h, e) => { const k = GERI_ALICI['alıcı' + e]; return k === undefined ? z : o + (h === 'A' ? 'M' : 'm') + 'üşteri' + k; });
  return x.replace(/(^|[^\p{L}])([Aa])day([\p{L}]*)/gu, (z, o, h, e) => e in GERI_EK ? o + (h === 'A' ? 'M' : 'm') + 'üşteri' + GERI_EK[e] : z); };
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
// P'nin dosyası canlı satırların kelime tablosuyla (tools/kur/f5_kurallar.json; kur_motor_kurallari.py) çevrilmiş hâlidir: canlı satırlar
//   aynı tablodan geçirilip karşılaştırılır (tablo canlı satırların ham özetine bağlı; özet tutmazsa tablo uygulanmaz, eşitlik düşer).
const F5_TABLO = (() => { try { return JSON.parse(readFileSync(join(K, 'tools/kur/f5_kurallar.json'), 'utf8')); } catch (e) { return null; } })();
const kuralGorunum = x => { if (!F5_TABLO || !P_KURAL || P_KURAL.sha256 !== F5_TABLO.motor_sha256) return x; const y = x.map(r => ({ ...r }));
  for (const t of F5_TABLO.satirlar) if (y[t.satir]) y[t.satir][t.alan] = String(y[t.satir][t.alan] ?? '').replace(t.kaynak_kelime, t.yeni_kelime); return y; };
kunye.kural = { canli_satir: CANLI_KURAL ? CANLI_KURAL.length : 'okunamadı', canli_ozet: CANLI_KURAL ? kuralOzet(kuralGorunum(CANLI_KURAL)) : null, p_satir: P_KURAL ? (P_KURAL.satirlar || []).length : 'dosya yok',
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
let HAL = {}, P_SISTEM = [];  // canlı kopyanın kaydı, P'nin kaydından (aşağıda pVeri)
// PostgREST süzgeci (canlı kopyanın Supabase istekleri yerelde): eq · neq · in · gte · lte · gt · lt · is (+ not.) · order · limit; "or" (sistem kapsamı) geçer
const suz = (rows, u, yalnizSuz) => { let x = rows; const sp = u.searchParams;
  for (const [k, v] of sp) { if (['select', 'order', 'limit', 'offset', 'or', 'columns', 'on_conflict'].includes(k)) continue;
    const m = String(v).match(/^(not\.)?(eq|neq|in|gte|lte|gt|lt|is|ilike|like)\.(.*)$/s); if (!m) continue; const [, not, op, deg] = m;
    const f = r => { const a = r[k]; switch (op) { case 'eq': return String(a) === deg; case 'neq': return String(a) !== deg; case 'is': return deg === 'null' ? a == null : String(a) === deg;
      case 'in': return deg.replace(/^\(|\)$/g, '').split(',').map(z => z.replace(/^"|"$/g, '')).includes(String(a));
      case 'ilike': case 'like': { const rx = new RegExp('^' + deg.split('%').map(z => z.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('.*') + '$', op === 'ilike' ? 'iu' : 'u'); return a != null && rx.test(String(a)); }  // tur 5: @ müşteri seçici
      default: if (a == null) return false; return op === 'gte' ? String(a) >= deg : op === 'lte' ? String(a) <= deg : op === 'gt' ? String(a) > deg : String(a) < deg; } };
    x = x.filter(r => not ? !f(r) : f(r)); }
  if (yalnizSuz) return x;
  const ord = sp.get('order'); if (ord) { const [a, y] = ord.split(',')[0].split('.'); x = [...x].sort((p, q) => { const A = p[a], B = q[a]; if (A === B) return 0; if (A == null) return 1; if (B == null) return -1; return (A < B ? -1 : 1) * (y === 'desc' ? -1 : 1); }); }
  const lim = sp.get('limit'); if (lim) x = x.slice(0, +lim); return x; };
const b = await chromium.launch();
const disAdres = []; let supabaseYerel = 0;
async function baglam(w, taraf, o = {}) {
  const c = await b.newContext({ viewport: { width: w, height: 812 }, colorScheme: process.env.TEMA === 'koyu' ? 'dark' : 'light', permissions: ['clipboard-read', 'clipboard-write'] });
  const kayit = { dis: [], db: [], soru: [], sseIlk: 0 };  // sseIlk: E2X metni yalnız İLK sohbet cevabında (P'deki window.__olcumCevap gibi bir kez)
  if (taraf === 'canli') {
    // deneme 4: bütün kayıt (müşteriler · mesajlar · paketler) P'nin kaydından (HAL); süzgeçler yerelde uygulanır
    const V = JSON.parse(JSON.stringify(o.hal ? HAL[o.hal] : o.lead ? HAL.Y : { leads: [], msgs: [], batches: [] }));
    const TABLO = { leads: V.leads, messages: V.msgs, batches: V.batches, channels: [], batch_leads: [] };
    const owner = { id: OWNER_ID, auth_user_id: USER.id, business_name: 'CryptoHighway', city: 'İstanbul', sector: 'oyun', icp: o.icp ?? 'Kripto oyuncuları', plan: 'trial', channels: [{ type: 'email', status: 'connected', active: true }], package_summary: 'Oyun', sales_profile: null, meta: { sandbox_mode: true, ...(typeof o.meta === 'function' ? o.meta() : o.meta || {}) } };
    // sales_profile boş: P'nin iş kaydında satış bilgisi yok (tur 2); form iki tarafta aynı kancayla doldurulur. meta: P kaydında olmayan veri yalnız adı geçen adımlarda (OX)
    // meta.sandbox_mode: P'de test modu varsayılan açık (Ayarlar › Test modu) → canlı kopya da test modunda (bant + "Test" çipi aynı veriden)
    if (o.sse) await c.addInitScript(SSE_KANCA, { olaylar: SENARYO[o.sse]() });  // tur 5: zamanlı SSE (thinking_start · tool_use_start · tool_result · metin parçaları)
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
      if (p.startsWith('/rest/v1/owners')) { if (q.method() === 'PATCH') { try { Object.assign(owner, JSON.parse(q.postData() || '{}')); } catch {} } return cv(nesne ? owner : [owner]); }  // PATCH kalır: sistem değişimi sayfayı yeniden yükler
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
      // takip uyarısı (canlı :12851-12880): sunucu çağrılmaz; yanıt yerelde, canlının kendi sorgusuyla aynı süzgeç (:12546-12552: ulaşıldı/kuyruk + 3+ gündür güncellenmemiş).
      // Sunucunun gerçek yanıtı ölçülemez (canlıya yazma yok): başarı yanıtı varsayılır; o.takipSifir → drafts_created 0 dalı.
      if (p === '/functions/v1/claude-proxy/owner/followup-now' && q.method() === 'POST') { if (o.takipSifir) return cv({ ok: true, drafts_created: 0 }); const uc = Date.now() - 3 * 864e5, an = new Date().toISOString();
        const bayat = V.leads.filter(x => ['reached', 'queued'].includes(x.status) && new Date(x.updated_at).getTime() <= uc), bid = 'bt' + Date.now();
        if (bayat.length) V.batches.push({ id: bid, owner_id: OWNER_ID, system_id: null, status: 'awaiting_approval', created_at: an });
        bayat.forEach((l, i) => V.msgs.push({ id: 'mt' + Date.now() + i, owner_id: OWNER_ID, lead_id: l.id, system_id: null, batch_id: bid, direction: 'out', status: 'drafted', content: 'Örnek takip taslağı.', channel_id: null, channels: null, created_at: an, sent_at: null }));
        return cv({ ok: true, drafts_created: bayat.length }); }
      if (p === '/functions/v1/claude-proxy/owner/reach') return cv(o.reach || {});  // kanal sayacı: yalnız OX adımlarında dolu
      if (p === '/functions/v1/claude-proxy/lead-tip' && q.method() === 'POST') { let d = {}; try { d = JSON.parse(q.postData() || '{}'); } catch {} const l = V.leads.find(x => x.id === d.lead_id); return cv(l && l.reader_claud_tip ? { tip: l.reader_claud_tip } : { error: 'yok' }); }  // aynı veri: müşterinin kayıttaki tavsiyesi
      if (p.startsWith('/rest/v1/chat_messages') && q.method() === 'GET') return cv([{ id: 'm1', content: 'Örnek cevap.', meta: {} }]);
      if (/^\/functions\/v1\/claude-proxy\/(chat|onboard)$/.test(p) && q.method() === 'POST') {
        const sse = (e, d) => `event: ${e}\ndata: ${JSON.stringify(d)}\n\n`;
        return r.fulfill({ status: 200, headers: { 'content-type': 'text/event-stream', 'access-control-allow-origin': '*', 'access-control-expose-headers': '*' }, body: sse('session_ready', { session_id: 's1' }) + sse('text_start', {}) + sse('text', { delta: (o.cevapMetin && !kayit.sseIlk++) ? o.cevapMetin : 'Örnek cevap.' }) + sse('done', {}) });  // E2X: iki tarafa aynı robot metni (P'de window.__olcumCevap)
      }
      // tur 5 · doğrulayıcı B 7. tur: HIZ çizelgesi canlı kopyada fikstürden (supabase 0069/0070 zaman_cizelgesi + son_hareket'in kuralları; önceden her rpc [] dönüyordu → satırlı hâl kördü)
      if (p === '/rest/v1/rpc/zaman_cizelgesi' || p === '/rest/v1/rpc/son_hareket') { const z = czFikstur(TABLO); return cv(p.endsWith('son_hareket') ? z.son : z.satir); }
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
  await c.addInitScript(() => { let eski = []; try { eski = JSON.parse(sessionStorage.getItem('__olcum_bildirim') || '[]'); } catch (e) {} window.__bildirim = eski;  // sayfa yeniden yüklenirse (sistem değişimi) önceki bildirimler kalır
    const bak = () => document.querySelectorAll('.rc-toast__msg, #rc-toast.rc-show, .bildirim').forEach(x => { const t = (x.innerText || x.textContent || '').replace(/\s+/g, ' ').trim(); if (t && window.__bildirim[window.__bildirim.length - 1] !== t) { window.__bildirim.push(t); try { sessionStorage.setItem('__olcum_bildirim', JSON.stringify(window.__bildirim)); } catch (e) {} } });
    new MutationObserver(bak).observe(document, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['class'] }); });  // #rc-toast (canlının ikinci bildirim yuvası, :13236-13249) sınıfla görünür olur
  const p = await c.newPage(); const hata = []; p.on('pageerror', e => hata.push(String(e).slice(0, 160))); p.__kayit = kayit; if (o.formTut) p.__formTut = true;
  p.on('dialog', async d => { kayit.soru.push(d.message()); const cevap = kayit.cevap; kayit.cevap = undefined; if (cevap == null) await d.dismiss(); else await d.accept(cevap); });
  p.on('filechooser', () => kayit.dosya = true);
  return { c, p, kayit, hata };
}

// zaman_cizelgesi (0070) yerelde: leads (created_at) · batches (awaiting_approval/approved/sent/sending) · messages out sent/delivered · in · saat başına, İstanbul
const czIst = (t, o) => new Date(t).toLocaleString('en-GB', { timeZone: 'Europe/Istanbul', ...o });
const czGun = t => new Date(t).toLocaleDateString('en-CA', { timeZone: 'Europe/Istanbul' });
const czFikstur = T => { const ham = new Map(), sb = t => Math.floor(new Date(t).getTime() / 36e5) * 36e5;
  const ekle = (an, tur, baslik, ayr) => { const k = an + '|' + tur; const x = ham.get(k) || { an, tur, baslik, adet: 0, ayr: new Set() }; x.adet++; if (ayr) x.ayr.add(ayr); ham.set(k, x); };
  for (const l of T.leads) ekle(sb(l.created_at), 'lead', 'Liste çıktı', l.district || l.segment);
  for (const b of T.batches) if (['awaiting_approval', 'approved', 'sent', 'sending'].includes(b.status)) ekle(sb(b.created_at), 'taslak', 'Taslak onaya düştü', b.name || null);
  for (const m of T.messages) { if (m.direction === 'out' && ['sent', 'delivered'].includes(m.status)) ekle(sb(m.created_at), 'gonderim', 'Mesaj gitti', null); if (m.direction === 'in') ekle(sb(m.created_at), 'cevap', 'Cevap geldi', null); }
  const bugun = czGun(Date.now()), dun = czGun(Date.now() - 864e5);
  const satir = [...ham.values()].sort((a, b) => b.an - a.an).slice(0, 60).map(x => { const g = czGun(x.an);
    return { an: new Date(x.an).toISOString(), saat: czIst(x.an, { hour: '2-digit', minute: '2-digit', hour12: false }), gun_etiketi: g === bugun ? 'Bugün' : g === dun ? 'Dün' : czIst(x.an, { day: '2-digit', month: 'short' }), tur: x.tur, baslik: x.baslik, ayrinti: [...x.ayr].sort().join(' · ') || null, adet: x.adet }; });
  const en = satir[0]; const son = [{ an: en ? en.an : null, gun_once: en ? Math.floor((Date.now() - new Date(en.an)) / 864e5) : null, etiket: !en ? 'hiç hareket yok' : czGun(en.an) === bugun ? 'bugün' : czGun(en.an) === dun ? 'dün' : czIst(en.an, { day: '2-digit', month: 'short', year: 'numeric' }) }];
  return { satir, son }; };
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
  if (sheet && vis(sheet)) ekran = 'kart:' + t((sheet.querySelector('.rc-ds__title') || {}).textContent).replace(/^📝\s*/, '');  // satış bilgisi formunun başlığındaki simge (karşılaştırmada simge silinir, boşluğu kalmasın)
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
  // tur 3 · A: son itilen sayfa değil, ekranın ortasında EN ÜSTTEKİ sayfa (konuşmanın altına itilen sayfa görünmüyordu, imza 'sayfa:Ayarlar' diyordu)
  const ust = (() => { const u = document.elementFromPoint(innerWidth / 2, innerHeight / 2); return u && u.closest('.itilen:not(.cikiyor)'); })();
  const itilen = kok ? (ust && kok.contains(ust) ? ust : [...kok.querySelectorAll('.itilen:not(.cikiyor)')].pop()) : null;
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
// satış bilgisi formu kancası (tur 2): dokunuştan sonra form açıldıysa (canlı #rc-drawer-sheet [data-dna-kaydet] · P .tabaka.acik .dna-kaydet) iki tarafta aynı
// biçimde doldurulur (yalnız zorunlu alan), kaydedilir ve tutulan istemin gitmesi beklenir. Açılış sayısı "form" alanında karşılaştırılır. Formun kendisini
// ölçen adımlar (o.formTut) kancayı kapatır.
const FORM = new WeakMap(), FORM_USP = 'Kripto oyuncularına pratik alanı';
const formGec = async (p, ms) => { if (p.__formTut) return false;
  const acik = await p.evaluate(() => document.querySelector('#rc-drawer-sheet [data-dna-kaydet]') ? 'c' : document.querySelector('.tabaka.acik .dna-kaydet') ? 'p' : null).catch(() => null);
  if (!acik) return false; FORM.set(p, (FORM.get(p) || 0) + 1); const kok = acik === 'c' ? '#rc-drawer-sheet' : '.tabaka.acik';
  await p.fill(kok + ' [data-dna="usp"]', FORM_USP); await p.locator(kok + (acik === 'c' ? ' [data-dna-kaydet]' : ' .dna-kaydet')).click({ timeout: 6000 }); await p.waitForTimeout(Math.max(ms, 3400)); return true; };
const tikla = async (p, loc, ms = 1400) => { await loc.first().click({ timeout: 6000 }); await p.waitForTimeout(ms); await formGec(p, ms); };
const canliMusteri = async (s, ad) => {
  await acCanli(s);
  const gor = await s.p.evaluate(() => { const e = document.querySelector('#rc-side [data-dz-sheet="customers"]'); const r = e.getBoundingClientRect(); if (r.width < 1 || r.left < 0 || r.right > innerWidth) return false; const u = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return !!u && (u === e || e.contains(u)); });
  if (!gor) await tikla(s.p, s.p.locator('[aria-label="Menü"]:visible'), 700);
  await tikla(s.p, s.p.locator('#rc-side [data-dz-sheet="customers"]'), 1800);
  await tikla(s.p, s.p.locator('[data-lead]', { hasText: typeof ad === 'string' ? ad : lead.business_name }), 1800);
};
const pMusteri = async s => { await acP(s, 'a-musteridetay'); };
// deneme 4 · P hâlleri: Y = #a-musteridetay (MONEY IN yolu seçili: 2 örnek aday + 2 taslak, 1 paket) · A = İlk müşteri adaylarını bul → Müşterilere ekle (3 aday, taslak yok)
const sekmeTik = (s, ad) => s.p.evaluate(a => { const b = [...document.querySelectorAll('button.sekme')].find(x => x.textContent.includes(a)); if (!b) throw new Error('sekme yok: ' + a); b.click(); }, pk(ad)).then(() => s.p.waitForTimeout(1400));  // F4: sekme çubuğu görünmez (Q2), düğme DOM'da; ulaşılabilirlik F4 kapısında
const pKarsilaY = async s => { await acP(s, 'a-musteridetay'); await sekmeTik(s, 'Sohbet'); };
const pAraEkle = async s => { await acP(s, 'a'); await tikla(s.p, s.p.locator('.gorev', { hasText: pk('İlk müşteri adaylarını bul') }), 3600); await tikla(s.p, s.p.locator('.itilen:not(.cikiyor) button', { hasText: pk('Müşterilere ekle') }).last(), 1600); };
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

// ── tur 2 · deneme 2: satış bilgisi formu · takip uyarısı · P kaydında olmayan veriyle çıkan canlı öğeler ──
const T_KUCUK = `(x => x ? (x.innerText || '').replace(/\\s+/g, ' ').trim().toLocaleLowerCase('tr') : '(yok)')`;
const pMetinVar = (kok, re) => p => p.evaluate(({ kok, re }) => { const e = document.querySelector(kok); return e && new RegExp(re, 'i').test(e.innerText) ? 'var' : 'yok'; }, { kok, re });
Object.assign(EK, {
  dnaForm: {  // formun metni, dört alan (etiket | örnek) ve düğmenin hâli
    canli: p => p.evaluate(T => { const t = eval(T), s = document.querySelector('#rc-drawer-sheet .rc-dna'); if (!s) return 'form yok'; const b = s.querySelector('[data-dna-kaydet]');
      return { ozet: t(s.querySelector('.rc-dna__ozet')), alan: [...s.querySelectorAll('.rc-dna__alan')].map(a => t(a.querySelector('label')) + ' | ' + a.querySelector('input').placeholder), dugme: t(b) + (b.disabled ? ' · kapalı' : ' · açık') }; }, T_KUCUK),
    p: p => p.evaluate(T => { const t = eval(T), s = document.querySelector('.tabaka.acik .dna'); if (!s) return 'form yok'; const b = s.querySelector('.dna-kaydet');
      return { ozet: t(s.querySelector('.dna-ozet')), alan: [...s.querySelectorAll('.dna-alan')].map(a => t(a.querySelector('label')) + ' | ' + a.querySelector('input').placeholder), dugme: t(b) + (b.disabled ? ' · kapalı' : ' · açık') }; }, T_KUCUK) },
  dnaNot: { canli: p => p.evaluate(T => eval(T)(document.querySelector('#rc-drawer-sheet .rc-dna__not')), T_KUCUK), p: p => p.evaluate(T => eval(T)(document.querySelector('.tabaka.acik .dna .dna-not')), T_KUCUK) },
  dnaDugme: { canli: p => p.evaluate(() => { const b = document.querySelector('#rc-drawer-sheet [data-dna-kaydet]'); return b ? (b.disabled ? 'Kaydet kapalı' : 'Kaydet açık') : 'form yok'; }),
    p: p => p.evaluate(() => { const b = document.querySelector('.tabaka.acik .dna-kaydet'); return b ? (b.disabled ? 'Kaydet kapalı' : 'Kaydet açık') : 'form yok'; }) },
  dnaKayit: {  // kaydedilen dört değer: canlı owners.sales_profile (PATCH gövdesi, yerelde karşılandı) · P işin kaydı (ui.kayit)
    canli: async p => { const x = (p.__kayit.db || []).filter(y => /^PATCH \/rest\/v1\/owners .*sales_profile/.test(y)).pop(); if (!x) return 'kayıt yok'; const sp = (JSON.parse(x.slice(x.indexOf('{'))).sales_profile) || {}; return [sp.usp, sp.price, sp.social_proof, sp.common_objection]; },
    p: p => p.evaluate(() => { const sb = (window.__rcApp.kayit().is || {}).satisBilgi; return sb ? [sb.usp, sb.fiyat, sb.kanit, sb.itiraz] : 'kayıt yok'; }) },
  takipOzet: {
    canli: async p => ({ ...(await EK.karsilaOzet.canli(p)), uyari: await p.evaluate(T => eval(T)(document.querySelector('#rc-stream [data-followup-now]')), T_KUCUK) }),
    p: async p => ({ ...(await EK.karsilaOzet.p(p)), uyari: await p.evaluate(T => eval(T)(document.querySelector('.kd-ust .kd-takipuyari')), T_KUCUK) }) },
  ulasT: { canli: p => ULAS(p, ['[data-followup-empty]', '[data-followup-now]']), p: p => ULAS(p, ['.kd-takip', '.kd-takipuyari']) },
  hiz: { canli: p => p.evaluate(T => eval(T)(document.querySelector('#rc-stream [data-pace]')), T_KUCUK), p: async p => (await pMetinVar('.sekme-kok:not([hidden])', 'haftalık iş hızı')(p)) === 'var' ? 'var' : '(yok)' },
  takim: { canli: p => p.evaluate(T => eval(T)(document.querySelector('#rc-stream [data-team-go]')), T_KUCUK), p: async p => (await pMetinVar('.sekme-kok:not([hidden])', 'takım hazır')(p)) === 'var' ? 'var' : '(yok)' },
  reach: { canli: p => p.evaluate(T => eval(T)(document.querySelector('#rc-stream .rc-welcome__reach')), T_KUCUK), p: async p => (await pMetinVar('.sekme-kok:not([hidden])', 'reach')(p)) === 'var' ? 'var' : '(yok)' },
  sistemCip: {  // sistem çipleri ve seçili olan
    canli: p => p.evaluate(() => [...document.querySelectorAll('#rc-stream .rc-welcome__sys-chip')].map(x => x.innerText.replace(/\s+/g, ' ').trim() + (x.classList.contains('is-active') ? ' · seçili' : ''))),
    p: p => p.evaluate(() => { const k = [...document.querySelectorAll('.sekme-kok:not([hidden]) .cipler')].find(x => ((x.querySelector('.et') || {}).textContent || '').trim() === 'Sistem'); return k ? [...k.querySelectorAll('button.cip')].map(x => x.innerText.replace(/\s+/g, ' ').trim() + (x.classList.contains('secili') ? ' · seçili' : '')) : []; }) },
  qp: { canli: p => p.evaluate(() => document.querySelector('.rc-qp') ? 'Hızlı senaryolar var' : 'Hızlı senaryolar yok'), p: async p => 'Hızlı senaryolar ' + (await pMetinVar('.sekme-kok:not([hidden])', 'hızlı senaryolar')(p)) },
  onbKapi: {  // hedef kitlesi boş kullanıcıda ana ekran: kayıt formu mu, karşılama cümlesi mi
    canli: p => p.evaluate(() => { const f = document.getElementById('onbTitle'), r = f && f.getBoundingClientRect(); const g = (document.getElementById('dz-greet-text') || {}).innerText || '';
      return (f && r.width > 1 && r.height > 1 ? 'kayıt formu: ' + f.innerText.replace(/\s+/g, ' ').trim() : 'kayıt formu yok') + ' · karşılama cümlesi ' + (g.trim() ? 'var' : 'yok'); }),
    p: p => p.evaluate(() => 'kayıt formu yok · karşılama cümlesi ' + (((document.querySelector('.karsila h1') || {}).innerText || '').trim() ? 'var' : 'yok')) },
  iletisim: {  // müşteri detayının üst bağlantıları (ad → adres)
    canli: p => p.evaluate(() => [...document.querySelectorAll('#rc-drawer-sheet .rc-ld__actions-row a')].map(a => a.innerText.replace(/\s+/g, ' ').trim() + ' → ' + (a.getAttribute('href') || '').replace(/(maps\/search\/\?api=1&query=).*/, '$1…').replace(/^((?:mailto:|https:\/\/wa\.me\/)[^?]*)\?.*/, '$1?…'))),
    p: p => p.evaluate(() => { const k = [...document.querySelectorAll('.itilen:not(.cikiyor)')].pop(); return k ? [...k.querySelectorAll('.hizli > *')].map(a => a.innerText.replace(/\s+/g, ' ').trim() + (a.getAttribute('href') ? ' → ' + a.getAttribute('href').replace(/(maps\/search\/\?api=1&query=).*/, '$1…') : '')) : []; }) },
  sorCip: { canli: p => p.evaluate(() => [...document.querySelectorAll('#rc-drawer-sheet .rc-ld__quick')].map(x => x.innerText.trim())), p: p => p.evaluate(() => { const k = [...document.querySelectorAll('.itilen:not(.cikiyor)')].pop(); return k ? [...k.querySelectorAll('.sor-cip')].map(x => x.innerText.trim()) : []; }) },
  elle: {  // "Şimdi yaz ve gönder" bölümü
    canli: p => p.evaluate(() => { const m = document.querySelector('#rc-drawer-sheet .rc-ld__manual'); if (!m) return '(yok)'; const t = x => x ? x.innerText.replace(/\s+/g, ' ').trim() : '';
      return { baslik: t(m.previousElementSibling), kanal: [...m.querySelectorAll('[data-manual-channel] option')].map(o => o.text), yer: m.querySelector('[data-manual-content]').placeholder.replace(/\s+/g, ' '), dugme: t(m.querySelector('[data-manual-send]')), not: t(m.querySelector('.rc-ld__manual-meta')) }; }),
    p: async p => (await pMetinVar('.itilen:not(.cikiyor)', 'şimdi yaz ve gönder')(p)) === 'var' ? 'var' : '(yok)' },
});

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
A('E1.3', 'E1', 'İlk müşteri adaylarını bul', { ch: acCanli, ce: s => tikla(s.p, s.p.locator('[data-step="lead"]'), 2600), ph: s => acP(s, 'a'), pe: s => tikla(s.p, s.p.locator('.gorev', { hasText: pk('İlk müşteri adaylarını bul') }), 3200) }, ['ekran', 'giden', 'cevap'], { leadSayi: 0 });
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
A('E1.s', 'E1', 'hiçbir şey yazmadan Gönder', { ...E1A, ce: s => tikla(s.p, s.p.locator('#composerSend'), 2600), pe: async s => { const g = s.p.locator('.ana-yazim [aria-label="Mesajı ilet"]'); if (await g.isDisabled()) await s.p.waitForTimeout(3200); else await tikla(s.p, g, 3200); } }, ['ekran', 'giden', 'cevap'], { leadSayi: 0 });
A('E1.6b', 'E1', 'yaz "Merhaba" + Enter', { ...E1A, ce: async s => { await s.p.fill('#composerInput', 'Merhaba'); await s.p.press('#composerInput', 'Enter'); await s.p.waitForTimeout(2600); }, pe: async s => { await s.p.fill('.ana-yazim textarea', 'Merhaba'); await s.p.press('.ana-yazim textarea', 'Enter'); await s.p.waitForTimeout(3200); } }, ['ekran', 'giden', 'cevap'], { leadSayi: 0 });
A('E1.3.kural', 'E1', 'İlk müşteri adaylarını bul · canlıda hedef kitlenin kısa adı boş (P kaydındaki gibi)', { ...E1A, ce: s => tikla(s.p, s.p.locator('[data-step="lead"]'), 2600), pe: s => tikla(s.p, s.p.locator('.gorev', { hasText: pk('İlk müşteri adaylarını bul') }), 3200) }, ['ekran', 'giden', 'cevap'], { leadSayi: 0, icp: '·' });
A('E1.bant', 'E1', 'açılış · test modu bandı', { ...E1A, ce: bos, pe: bos }, ['ek'], { ek: 'testBant', leadSayi: 0 });
A('E1.durum', 'E1', 'açılış · Durum çipleri', { ...E1A, ce: bos, pe: bos }, ['ek'], { ek: 'durumCip', leadSayi: 0 });
for (const ad of ['Mail', 'Test'])
  A('E1.durum.' + ad, 'E1', 'Durum › ' + ad, { ...E1A, ce: s => tikla(s.p, s.p.locator('.rc-welcome__core-chip', { hasText: ad }), 1400), pe: s => tikla(s.p, s.p.locator('.kd-durum .cip', { hasText: pk(ad) }), 1400) }, ['ekran', 'giden'], { leadSayi: 0 });
A('E1.dene', 'E1', 'açılış · Şunu dene çipleri', { ...E1A, ce: bos, pe: bos }, ['ek'], { ek: 'deneCip', leadSayi: 0 });
for (const [i, ad] of ['Bekleyenleri göster', 'Yeni müşteri adayı ara', 'Bugünün özeti', 'En sıcak 3 adaya e-posta taslağı'].entries())
  A('E1.dene.' + (i + 1), 'E1', 'Şunu dene › ' + ad, { ...E1A, ce: s => tikla(s.p, s.p.locator('.rc-welcome__chips .rc-welcome__chip', { hasText: ad }), 900), pe: s => tikla(s.p, s.p.locator('.kd-dene .cip', { hasText: pk(ad) }), 900) }, ['ekran', 'yazi', 'giden'], { leadSayi: 0 });
A('E1.dene.2.kural', 'E1', 'Şunu dene › Yeni müşteri adayı ara · canlıda hedef kitlenin kısa adı boş (P kaydındaki gibi)', { ...E1A, ce: s => tikla(s.p, s.p.locator('.rc-welcome__chips .rc-welcome__chip', { hasText: 'Yeni müşteri adayı ara' }), 900), pe: s => tikla(s.p, s.p.locator('.kd-dene .cip', { hasText: pk('Yeni müşteri adayı ara') }), 900) }, ['yazi'], { leadSayi: 0, icp: '·' });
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
  A(`E1M.${h}.adim1`, 'E1', `hâl ${h} · tamamlanmış adıma dokun (İlk müşteri adaylarını bul ✓)`, { ...K_, ce: s => tikla(s.p, s.p.locator('[data-step="lead"]'), 1400), pe: s => s.p.locator('.gorev', { hasText: pk('İlk müşteri adaylarını bul') }).first().click({ force: true, timeout: 6000 }).then(() => s.p.waitForTimeout(1400)) }, ['ekran', 'giden'], o);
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
// ── tur 2 · deneme 2 ──
// E1D satış bilgisi formu (canlı rcSatisDnaMiniForm :5113-5162 · kapı :16489-16499): kayıtta satış bilgisi yokken yazma niyetli istem formu açar.
//   Öteki adımlarda form kancayla (formGec) geçilir ve "form" alanında karşılaştırılır; burada kanca kapalı (formTut), formun kendisi ölçülür.
const FT = { leadSayi: 0, formTut: true };
const adim2 = s => s.taraf === 'canli' ? tikla(s.p, s.p.locator('[data-step="batch"]'), 1800) : tikla(s.p, s.p.locator('.gorev', { hasText: 'İlk taslağı hazırla ve onayla' }), 1800);
const dnaKok = s => s.taraf === 'canli' ? '#rc-drawer-sheet' : '.tabaka.acik', dnaKaydetSec = s => dnaKok(s) + (s.taraf === 'canli' ? ' [data-dna-kaydet]' : ' .dna-kaydet');
const dnaYaz = (...v) => async s => { await adim2(s); const ad = s.taraf === 'canli' ? ['usp', 'price', 'proof', 'objection'] : ['usp', 'fiyat', 'kanit', 'itiraz']; for (const [i, t] of v.entries()) await s.p.fill(`${dnaKok(s)} [data-dna="${ad[i]}"]`, t); await s.p.waitForTimeout(300); };
const dnaKaydet = (...v) => async s => { await dnaYaz(...v)(s); await s.p.locator(dnaKaydetSec(s)).click({ timeout: 6000 }); await s.p.waitForTimeout(3600); };
const E1F = { ch: acCanli, ph: s => acP(s, 'a') }, ikiF = f => ({ ...E1F, ce: f, pe: f });
A('E1D.ac', 'E1', 'satış bilgisi formu · kayıtta satış bilgisi yokken "İlk taslağı hazırla ve onayla"', ikiF(adim2), ['ekran', 'giden', 'ek'], { ...FT, ek: 'dnaForm' });
A('E1D.not', 'E1', 'satış bilgisi formu · formun altındaki not', ikiF(adim2), ['ek'], { ...FT, ek: 'dnaNot' });
A('E1D.kisa', 'E1', 'satış bilgisi formu · ilk alana 7 harf ("yedi ha")', ikiF(dnaYaz('yedi ha')), ['ek'], { ...FT, ek: 'dnaDugme' });
A('E1D.dolu', 'E1', 'satış bilgisi formu · ilk alana 8+ harf', ikiF(dnaYaz(FORM_USP)), ['ek'], { ...FT, ek: 'dnaDugme' });
A('E1D.kaydet', 'E1', 'satış bilgisi formu · yalnız ilk alan + Kaydet ve yazmaya başla', ikiF(dnaKaydet(FORM_USP)), ['ekran', 'giden', 'cevap', 'istek'], FT);
A('E1D.tam', 'E1', 'satış bilgisi formu · dört alan + Kaydet: kayda yazılan değerler', ikiF(dnaKaydet(FORM_USP, 'Aylık 4.500 TL', 'Bir müşteri 3 ayda 30 müşteri aldı', 'fiyat yüksek')), ['ek'], { ...FT, ek: 'dnaKayit' });
A('E1D.kapat', 'E1', 'satış bilgisi formu · kaydetmeden kapat (canlı × · P Bitti)', ikiF(async s => { await adim2(s); await s.p.locator(s.taraf === 'canli' ? '#rc-drawer-sheet [data-close]' : '.tabaka.acik .tabaka-bas button[aria-label="Kapat"]').first().click({ timeout: 6000 }); await s.p.waitForTimeout(1200); }), ['ekran', 'giden', 'yazi', 'ek'], { ...FT, ek: 'dnaDugme' });
A('E1D.ikinci', 'E1', 'satış bilgisi formu · kayıttan sonra ikinci yazma niyetli istem (sohbette "Bir taslak daha hazırla")', ikiF(async s => { await dnaKaydet(FORM_USP)(s);
  if (s.taraf === 'canli') { await s.p.fill('#composerInput', 'Bir taslak daha hazırla'); await s.p.locator('#composerSend').click({ timeout: 6000 }); } else { await s.p.fill('.itilen:not(.cikiyor) .yazim textarea', 'Bir taslak daha hazırla'); await s.p.locator('.itilen:not(.cikiyor) .yazim button[type="submit"]').click({ timeout: 6000 }); }
  await s.p.waitForTimeout(3400); }), ['ekran', 'giden', 'cevap', 'ek'], { ...FT, ek: 'dnaDugme' });
A('E1D.yaz', 'E1', 'satış bilgisi formu · yazma kutusundan (Şunu dene › En sıcak 3 adaya e-posta taslağı → gönder)', ikiF(async s => { if (s.taraf === 'canli') { await tikla(s.p, s.p.locator('.rc-welcome__chips .rc-welcome__chip', { hasText: 'En sıcak 3 adaya e-posta taslağı' }), 700); await tikla(s.p, s.p.locator('#composerSend'), 1800); }
  else { await tikla(s.p, s.p.locator('.kd-dene .cip', { hasText: 'En sıcak 3 adaya e-posta taslağı' }), 700); await tikla(s.p, s.p.locator('.ana-yazim [aria-label="Mesajı ilet"]'), 1800); } }), ['ekran', 'giden', 'yazi', 'ek'], { ...FT, ek: 'dnaDugme' });
// E1M.takip4 takip uyarısı (canlı :12652-12655 · :12851-12880): hâl A + ilk müşteri "ulaşıldı" + 4 gün. Canlı kopyada kayıt 4 gün önce (HAL.Aulas4);
//   P aynı hâle kendi akışıyla gelir, sonra sayfanın saati 4 gün ileri alınır (Date.now; P'de kalıcı kayıt yok, gün geçirmenin başka yolu yok).
const pTakip4 = async s => { await pMusteriA(s); await tikla(s.p, s.p.locator('.itilen:not(.cikiyor) .durum-cip', { hasText: /^ulaşıldı$/ }), 1400);
  await s.p.evaluate(() => { const o = Date.now.bind(Date); Date.now = () => o() + 4 * 864e5; }); await sekmeTik(s, 'Onay'); await sekmeTik(s, 'Sohbet'); await s.p.waitForSelector('.bildirim', { state: 'detached', timeout: 8000 }); };
const KT4 = { ch: acCanli, ph: pTakip4 }, takipTik = s => s.taraf === 'canli' ? tikla(s.p, s.p.locator('[data-followup-now]'), 2800) : tikla(s.p, s.p.locator('.kd-takipuyari'), 2800);
A('E1M.takip4', 'E1', 'hâl A + müşteri "ulaşıldı" + 4 gün · karşılama ve takip uyarısı', { ...KT4, ce: bos, pe: bos }, ['ek'], { hal: 'Aulas4', ek: 'takipOzet' });
A('E1M.takip4.ulas', 'E1', 'hâl A + "ulaşıldı" + 4 gün · kaydırınca ulaşılır: Takip mesajı yazdır · takip uyarısı', { ...KT4, ce: bos, pe: bos }, ['ek'], { hal: 'Aulas4', ek: 'ulasT' });
A('E1M.takip4.dg', 'E1', 'hâl A + "ulaşıldı" + 4 gün · takip uyarısına dokun', { ...KT4, ce: takipTik, pe: takipTik }, ['ekran', 'giden', 'bildirim', 'istek'], { hal: 'Aulas4' });
A('E1M.takip4.sifir', 'E1', 'takip uyarısı · yazılacak taslak yokken (canlı: sunucu 0 taslak döner · P: aynı müşteriye bekleyen takip taslağı var)', { ch: acCanli, ce: takipTik, ph: async s => { await pTakip4(s); await takipTik(s); await s.p.waitForSelector('.bildirim', { state: 'detached', timeout: 8000 }); }, pe: takipTik }, ['bildirim'], { hal: 'Aulas4', takipSifir: true });
// P kaydında OLMAYAN veriyle çıkan canlı öğeler (canlı kopyaya yalnız bu adımlarda verilir: OX). Canlıda ölçülür; P'de öğenin yokluğu ölçülür; gerekçe GEREKCE'de.
//   plan (meta.recla_plan: 3 odak etiketi + günlük hacim 5) → "Haftalık iş hızı" (:12581-12609 · :12882-12905) · "Takım hazır" (:12566-12580 · :12907-12917)
//   kanal sayacı (owner/reach yanıtı) → "Reach … detay →" (:12676-12697 · :12923-12930) · kendi Gemini anahtarı → "✓ AI" çipi (:12764)
//   sistemler (meta.recla_systems = P kaydındaki 4 sistem) → "Sistem:" çipleri (:12787-12806 · :12950-12965); P'de karşılığı Sistem çip sırası
const OX = { leadSayi: 0, meta: () => ({ recla_plan: { focus_tags: ['seo', 'reels', 'ads'], channels: [{ type: 'email', daily_volume: 5 }] }, recla_systems: P_SISTEM, active_system_id: (P_SISTEM[0] || {}).id, api_keys: { gemini: 'olcum-icin-sahte-deger' } }),
  reach: { channels: [{ type: 'email', status: 'active', today_sent: 3, cap_per_day: 50 }] } };
const yalnizC = (id, ekran, ad, ce, alanlar, o) => A(id, ekran, ad, { ...E1F, ce, pe: bos }, alanlar, o);
yalnizC('E1P.hiz', 'E1', 'canlı kopyada plan var · "Haftalık iş hızı" çubuğu', bos, ['ek'], { ...OX, ek: 'hiz' });
yalnizC('E1P.hiz.dg', 'E1', 'canlı kopyada plan var · "Haftalık iş hızı"na dokun', s => tikla(s.p, s.p.locator('[data-pace]'), 3000), ['ekran', 'giden', 'cevap'], OX);
yalnizC('E1P.takim', 'E1', 'canlı kopyada plan var · "Takım hazır, tek tık başlat"', bos, ['ek'], { ...OX, ek: 'takim' });
yalnizC('E1P.takim.dg', 'E1', 'canlı kopyada plan var · "Takım hazır"a dokun', s => tikla(s.p, s.p.locator('[data-team-go]'), 3000), ['ekran', 'giden', 'cevap'], OX);
yalnizC('E1R.cip', 'E1', 'canlı kopyada bağlı kanal sayacı var · "Reach" satırı', bos, ['ek'], { ...OX, ek: 'reach' });
yalnizC('E1R.dg', 'E1', 'canlı kopyada bağlı kanal sayacı var · "detay →"', s => tikla(s.p, s.p.locator('[data-go-reach]'), 1800), ['ekran'], OX);
yalnizC('E1K.cip', 'E1', 'canlı kopyada kendi yapay zekâ anahtarı var · Durum çipleri', bos, ['ek'], { ...OX, ek: 'durumCip' });
yalnizC('E1K.dg', 'E1', 'canlı kopyada kendi yapay zekâ anahtarı var · Durum › AI', s => tikla(s.p, s.p.locator('.rc-welcome__core-chip', { hasText: 'AI' }), 1400), ['ekran'], OX);
const pSistemCip = s => s.p.locator('.sekme-kok:not([hidden]) .cipler', { has: s.p.locator('.et', { hasText: /^Sistem$/ }) }).locator('button.cip');
A('E1S.cip', 'E1', 'Sistem çipleri (canlı kopyaya P kaydındaki sistemler verildi)', { ...E1F, ce: bos, pe: bos }, ['ek'], { ...OX, ek: 'sistemCip' });
A('E1S.sec', 'E1', 'Sistem › ikinci sisteme geç', { ...E1F, ce: s => tikla(s.p, s.p.locator('.rc-welcome__sys-chip').nth(1), 5200), pe: s => tikla(s.p, pSistemCip(s).nth(1), 1400) }, ['bildirim', 'istek', 'ek'], { ...OX, ek: 'sistemCip' });
A('E1S.ayni', 'E1', 'Sistem › seçili sisteme dokun', { ...E1F, ce: s => tikla(s.p, s.p.locator('.rc-welcome__sys-chip').nth(0), 1800), pe: s => tikla(s.p, pSistemCip(s).nth(0), 1400) }, ['bildirim', 'istek', 'ek'], { ...OX, ek: 'sistemCip' });
A('E1Q.yok', 'E1', '"Hızlı senaryolar" (canlı kaynağında var, :12473-12510): ekrana basılıyor mu', { ...E1F, ce: bos, pe: bos }, ['ek'], { leadSayi: 0, ek: 'qp' });
A('E1Q.yok.A', 'E1', '"Hızlı senaryolar" · hâl A (3 aday)', { ...KH.A, ce: bos, pe: bos }, ['ek'], { hal: 'A', ek: 'qp' });
A('E1O.kapi', 'E1', 'canlı kopyada hedef kitle boş · ana ekranda ne açılıyor', { ...E1F, ce: bos, pe: bos }, ['ek'], { leadSayi: 0, icp: '', ek: 'onbKapi' });
// E4K müşterinin telefonu · e-postası · sitesi kayıtta varken (yalnız canlı kopyada: HAL.K; P adayları örnek, iletişim bilgisi yok): üst bağlantılar ·
//   "WA mesajı" · "Tel scripti" · "Şimdi yaz ve gönder" (canlı :7031-7036 · :7075-7076 · :7093-7105 · :7314-7356)
const KM = { ch: canliMusteri, ph: pMusteri }, pYokEt = async s => { s.kayit.pYok = true; };
A('E4K.baglanti', 'E4', 'canlı kopyada müşterinin telefonu · e-postası · sitesi var · üst bağlantılar', { ...KM, ce: bos, pe: bos }, ['ek'], { hal: 'K', ek: 'iletisim' });
A('E4K.sor', 'E4', "canlı kopyada müşterinin telefonu var · Recla'ya sor çipleri", { ...KM, ce: bos, pe: bos }, ['ek'], { hal: 'K', ek: 'sorCip' });
A('E4K.elle', 'E4', 'canlı kopyada müşterinin iletişim bilgisi var · "Şimdi yaz ve gönder" bölümü', { ...KM, ce: bos, pe: bos }, ['ek'], { hal: 'K', ek: 'elle' });
A('E4K.wa', 'E4', "canlı kopyada müşterinin telefonu var · Recla'ya sor › WA mesajı", { ...KM, ce: s => tikla(s.p, s.p.locator('#rc-drawer-sheet [data-quick="wa"]'), 3000), pe: pYokEt }, ['ekran', 'giden', 'cevap'], { hal: 'K' });
A('E4K.tel', 'E4', "canlı kopyada müşterinin telefonu var · Recla'ya sor › Tel scripti", { ...KM, ce: s => tikla(s.p, s.p.locator('#rc-drawer-sheet [data-quick="call"]'), 3000), pe: pYokEt }, ['ekran', 'giden', 'cevap'], { hal: 'K' });
A('E4K.elle.bos', 'E4', 'canlı kopyada iletişim bilgisi var · Şimdi yaz ve gönder · boş mesajla Gönder', { ...KM, ce: s => tikla(s.p, s.p.locator('#rc-drawer-sheet [data-manual-send]'), 1200), pe: pYokEt }, ['bildirim', 'soru', 'istek'], { hal: 'K' });
A('E4K.elle.iptal', 'E4', 'canlı kopyada iletişim bilgisi var · Şimdi yaz ve gönder · "Merhaba" + Gönder · soruya hayır', { ...KM, ce: async s => { await s.p.fill('#rc-drawer-sheet [data-manual-content]', 'Merhaba'); await tikla(s.p, s.p.locator('#rc-drawer-sheet [data-manual-send]'), 1500); }, pe: pYokEt }, ['soru', 'bildirim', 'istek'], { hal: 'K' });
A('E4K.elle.gonder', 'E4', 'canlı kopyada iletişim bilgisi var · Şimdi yaz ve gönder · "Merhaba" + Gönder · soruya evet', { ...KM, ce: async s => { await s.p.fill('#rc-drawer-sheet [data-manual-content]', 'Merhaba'); s.kayit.cevap = ''; await tikla(s.p, s.p.locator('#rc-drawer-sheet [data-manual-send]'), 2200); }, pe: pYokEt }, ['soru', 'bildirim', 'istek'], { hal: 'K' });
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
// ── S14-2 tur 3 (1 Eki · doğrulayıcı 1): robot mesajındaki proaktif düğme kartı (canlı rcInjectProactiveChips :3573-3682) ve soru listesi
//   (updateTasklistForBubble :15404 · advanceLatestTasklist :15473). İki tarafa AYNI robot metni verilir: canlı kopyada SSE cevabı (o.cevapMetin),
//   P'de ölçüm kancası window.__olcumCevap (P cevapla() bir sonraki cevabı bu metinle yazar). Okunan: en son soru listesi (başlık · sayaç · her soru hâli)
//   ve en son düğme kartı (yazılar · kapalı mı). Liste: ölçülen mesajın (ilk) listesi; P'nin Daha agresif/Yeniden benzetimi yeni mesajı da numaralı sorularla
//   yazar (canlıda yapay zekâ da yazar), canlı kopyada ikinci cevap "Örnek cevap." (sseIlk) → "son liste" farklı mesajı okurdu.
Object.assign(EK, { robotEk: {
  canli: p => p.evaluate(() => { const t = x => x ? x.innerText.replace(/\s+/g, ' ').trim() : '(yok)'; const l = [...document.querySelectorAll('#rc-stream .rc-tasklist')][0], k = [...document.querySelectorAll('#rc-stream .rc-bub__action-card')].pop();
    return { bas: l ? t(l.querySelector('.rc-tasklist__head span')).toLocaleLowerCase('tr') : '(yok)', say: l ? t(l.querySelector('.rc-tasklist__progress')) : '(yok)',
      soru: l ? [...l.querySelectorAll('[data-task-idx]')].map(x => (x.classList.contains('is-done') ? 'tamam · ' : x.classList.contains('is-current') ? 'seçili · ' : '') + t(x.querySelector('.rc-task__text') || x)) : [],
      kart: k ? [...k.querySelectorAll('button')].map(x => t(x) + (x.disabled ? ' · kapalı' : '')) : [] }; }),
  p: p => p.evaluate(() => { const t = x => x ? x.innerText.replace(/\s+/g, ' ').trim() : '(yok)'; const kok = document.querySelector('.itilen:not(.cikiyor)') || document; const l = [...kok.querySelectorAll('.soru-liste')][0], k = [...kok.querySelectorAll('.pk-kart')].pop();
    return { bas: l ? t(l.querySelector('.soru-bas span')).toLocaleLowerCase('tr') : '(yok)', say: l ? t(l.querySelector('.soru-say')) : '(yok)',
      soru: l ? [...l.querySelectorAll('.soru')].map(x => (x.classList.contains('tamam') ? 'tamam · ' : x.classList.contains('secili') ? 'seçili · ' : '') + t(x.querySelector('.soru-yazi'))) : [],
      kart: k ? [...k.querySelectorAll('button')].map(x => t(x) + (x.disabled ? ' · kapalı' : '')) : [] }; }) } });
const PRO = { onay: 'Planı netleştirdim. İlk mesajı hangi kanaldan atalım?', lead: '3 lead buldum, taslaklar hazır.', nis: 'İstersen hazır niş şablonlarından birini seçebiliriz.',
  gmail: 'Göndermek için önce Gmail bağla.', test: 'Şu an sandbox açık, gerçek gönderim yok.', api: 'Hunter anahtarı eksik görünüyor.', ayar: 'Bunu kurulum ekranından değiştirebilirsin.',
  soru: 'Planı netleştirmek için üç soru:\n1. Hedef müşterin hangi şehirde?\n2. Aylık bütçen ne kadar?\n3. İlk mesajı hangi kanaldan atalım?' };
const proC = T => async s => { await acCanli(s); await s.p.fill('#composerInput', 'Merhaba'); await tikla(s.p, s.p.locator('#composerSend'), 2600); };
const proP = T => async s => { await acP(s, 'a-konusma'); await s.p.evaluate(x => { window.__olcumCevap = x; }, T); await s.p.fill('.itilen:not(.cikiyor) .yazim textarea', 'Merhaba'); await s.p.press('.itilen:not(.cikiyor) .yazim textarea', 'Enter'); await s.p.waitForTimeout(3200); };
const pkTik = ad => s => s.taraf === 'canli' ? tikla(s.p, s.p.locator('#rc-stream .rc-bub__action-card button', { hasText: ad }).last(), 2600) : tikla(s.p, s.p.locator('.itilen:not(.cikiyor) .pk-kart .pk', { hasText: pk(ad) }).last(), 3200);
const soruTik = i => s => s.taraf === 'canli' ? tikla(s.p, s.p.locator(`#rc-stream .rc-tasklist [data-task-idx="${i}"]`).last(), 500) : tikla(s.p, s.p.locator(`.itilen:not(.cikiyor) .soru-liste .soru[data-soru="${i}"]`).last(), 500);
const yazGonder = metin => async s => { if (s.taraf === 'canli') { await s.p.fill('#composerInput', metin); await tikla(s.p, s.p.locator('#composerSend'), 2600); } else { await s.p.fill('.itilen:not(.cikiyor) .yazim textarea', metin); await s.p.press('.itilen:not(.cikiyor) .yazim textarea', 'Enter'); await s.p.waitForTimeout(3200); } };
const PX = (k, ce, alanlar, ek = 'robotEk') => ({ f: { ch: proC(PRO[k]), ph: proP(PRO[k]), ce, pe: ce }, alanlar, o: { cevapMetin: PRO[k], ek } });
const AX = (id, ad, k, ce, alanlar, ek) => { const x = PX(k, ce, alanlar, ek); A(id, 'E2', ad, x.f, x.alanlar, x.o); };
AX('E2X.onay', 'robot cevabı onay sorusu ("… atalım?") · düğme kartı', 'onay', bos, ['ekran', 'ek']);
for (const [id, ad] of [['evet', 'Evet, başla'], ['revize', 'Revize'], ['iptal', 'İptal']]) AX('E2X.onay.' + id, 'onay sorusu › ' + ad, 'onay', pkTik(ad), ['ekran', 'giden', 'cevap', 'ek']);
AX('E2X.lead', 'robot cevabı "3 lead buldum, taslaklar hazır." · düğme kartı', 'lead', bos, ['ek']);
AX('E2X.lead.onay', '… › Sen Onayla: aç', 'lead', pkTik('Sen Onayla: aç'), ['ekran', 'giden', 'ek']);
AX('E2X.lead.musteri', '… › Müşterileri Gör', 'lead', pkTik('Müşterileri Gör'), ['ekran', 'giden', 'ek']);
for (const [k, ad] of [['nis', 'Hazır Niş Şablonları'], ['gmail', 'Gmail Bağla (Ayarlar)'], ['test', 'Test Modunu Aç'], ['api', 'API Kaynaklarım'], ['ayar', 'Ayarları Aç']]) {
  AX('E2X.' + k, `robot cevabı "${PRO[k]}" · düğme kartı`, k, bos, ['ek']);
  AX('E2X.' + k + '.dg', '… › ' + ad, k, pkTik(ad), ['ekran', 'giden', 'ek']); }
AX('E2X.soru', 'robot cevabında 3 numaralı soru · soru listesi + kart', 'soru', bos, ['ek']);
AX('E2X.soru.sec', 'soru listesi › 2. soruya dokun (seçili)', 'soru', soruTik(1), ['ekran', 'giden', 'ek']);
AX('E2X.soru.gonder', 'soru listesi › 2. soru seçili → "İstanbul" gönder (2. soru tamam)', 'soru', async s => { await soruTik(1)(s); await yazGonder('İstanbul')(s); }, ['giden', 'cevap', 'ek']);
AX('E2X.soru.sirali', 'soru listesi › seçim yokken "İstanbul" gönder (ilk bekleyen tamam)', 'soru', yazGonder('İstanbul'), ['giden', 'cevap', 'ek']);
AX('E2X.soru.geri', 'soru listesi › 2. soru tamam → ona yeniden dokun (geri alınır)', 'soru', async s => { await soruTik(1)(s); await yazGonder('İstanbul')(s); await soruTik(1)(s); }, ['ek']);
// tur 3 · doğrulayıcı B: soru listeli mesajda geri bildirim istemi (canlı formu gönderir → liste ilerler); seçili soruyla da
for (const [id, ad, csec, pad, cevap] of [['kisalt', 'Kısalt', '[data-rx="shorter"]', 'Kısalt'], ['agresif', 'Daha agresif', '[data-rx="aggressive"]', 'Daha agresif'], ['somut', 'Somutlaştır', '[data-rx="concrete"]', 'Somutlaştır'], ['yeniden', 'Yeniden · "daha resmi"', '[data-rx="rewrite"]', 'Yeniden', IST.yeniden]])
  AX('E2X.soru.gb.' + id, 'soru listesi + geri bildirim › ' + ad + ' (liste ilerler)', 'soru', async s => { if (cevap) s.kayit.cevap = cevap; await (s.taraf === 'canli' ? canliRemix(csec)(s) : pGb(pad)(s)); }, ['giden', 'cevap', 'ek']);
AX('E2X.soru.gb.secili', 'soru listesi › 2. soru seçili → Kısalt (seçili soru tamam)', 'soru', async s => { await soruTik(1)(s); await (s.taraf === 'canli' ? canliRemix('[data-rx="shorter"]')(s) : pGb('Kısalt')(s)); }, ['giden', 'cevap', 'ek']);
// tur 3 · A: robot balonu markdown (canlı rcRenderMarkdown :15503-15576 · kod kopyala :15201-15212)
PRO.md = '**Plan** hazır, ayrıntı [rapor](https://ornek.test/rapor) ve https://ornek.test/b adresinde.\n```\nkod satırı\n```';
Object.assign(EK, { md: {
  canli: p => p.evaluate(() => { const b = [...document.querySelectorAll('#rc-stream .rc-bub[data-role="assistant"]')].find(x => x.querySelector('.rc-md-pre')); if (!b) return null; const c = b.querySelector('.rc-bub__content') || b;
    return { a: [...c.querySelectorAll('a.rc-md-a')].map(a => a.innerText + ' → ' + a.getAttribute('href') + ' · ' + a.target), b: [...c.querySelectorAll('b')].map(x => x.innerText), kod: [...c.querySelectorAll('.rc-md-pre code')].map(x => x.textContent.trim()), kopya: [...c.querySelectorAll('[data-copy-code]')].map(x => x.innerText.trim()) }; }),
  p: p => p.evaluate(() => { const c = [...document.querySelectorAll('.itilen:not(.cikiyor) .balon.md')].find(x => x.querySelector('.rc-md-pre')); if (!c) return null;
    return { a: [...c.querySelectorAll('a.rc-md-a')].map(a => a.innerText + ' → ' + a.getAttribute('href') + ' · ' + a.target), b: [...c.querySelectorAll('b')].map(x => x.innerText), kod: [...c.querySelectorAll('.rc-md-pre code')].map(x => x.textContent.trim()), kopya: [...c.querySelectorAll('[data-copy-code]')].map(x => x.innerText.trim()) }; }) },
  mdPano: { canli: p => p.evaluate(async () => { try { return await navigator.clipboard.readText(); } catch (e) { return 'okunamadı'; } }), p: p => p.evaluate(async () => { try { return await navigator.clipboard.readText(); } catch (e) { return 'okunamadı'; } }) } });
const mdKopya = s => s.taraf === 'canli' ? tikla(s.p, s.p.locator('#rc-stream [data-copy-code]').last(), 300) : tikla(s.p, s.p.locator('.itilen:not(.cikiyor) .balon.md [data-copy-code]').last(), 300);
AX('E2X.md', 'robot cevabında markdown (kalın · bağlantı · çıplak adres · kod bloğu)', 'md', bos, ['ek'], 'md');
AX('E2X.md.kopya', 'kod bloğu › ⧉ Kopyala (düğme yazısı · pano)', 'md', mdKopya, ['ek'], 'md');
AX('E2X.md.pano', 'kod bloğu › ⧉ Kopyala sonrası pano', 'md', mdKopya, ['ek'], 'mdPano');
AX('E2X.soru.evet', 'soru listesi + kart › Evet, başla (liste ilerler, kart kapanır)', 'soru', pkTik('Evet, başla'), ['giden', 'cevap', 'ek']);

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
A('E3.kapat', 'E3', 'kartı kapat (canlı × · P Bitti)', { ...SM, ce: s => tikla(s.p, s.p.locator('#rc-drawer-sheet [data-close]'), 900), pe: s => tikla(s.p, s.p.locator('.tabaka.acik .tabaka-bas button[aria-label="Kapat"]'), 900) }, ['kart', 'ekran', 'giden']);
// deneme 3: üç robotun BÜTÜN adımları (canlı RC_ROBOTLAR: 10 · 6 · 6 = 22; sayıyı E0 envanter kapısı sınar: canlıda ölçülmeyen adım düğmesi kalırsa çıkış 1)
const ADIM_SAY = { marketing: 10, automation: 6, business: 6 };
for (const [anahtar, ad] of [['marketing', 'Strategic Marketing'], ['automation', 'AI Automation'], ['business', 'Business Mastery']]) {
  const R = { ch: canliRobot(anahtar), ph: pRobot(ad) };
  for (let i = 0; i < ADIM_SAY[anahtar]; i++)
    A(anahtar === 'marketing' ? `E3.adim.${i}` : `E3.adim.${anahtar}.${i}`, 'E3', `${ad} · ${i + 1}. adım`, { ...R, ce: s => tikla(s.p, s.p.locator(`[data-rc-adim="${i}"]`), 3000), pe: s => tikla(s.p, s.p.locator('.tabaka.acik button.adim').nth(i), 3600) }, ['ekran', 'giden', 'cevap']);
  if (anahtar === 'marketing') continue;
  A(`E3.kural.satir.${anahtar}`, 'E3', `Kurallar · satırlar · ${ad}`, { ...R, ce: kurTik, pe: kurTik }, ['ekran', 'ek'], { kural: 'satir', ek: 'kuralPanel' });
  A(`E3.adimlar.${anahtar}`, 'E3', `Kurallar → Adımlar · ${ad}`, { ...R, ce: async s => { await kurTik(s); await adimTik(s); }, pe: async s => { await kurTik(s); await adimTik(s); } }, ['ekran', 'ek'], { kural: 'bos', ek: 'sekme' });
  A(`E3.kapat.${anahtar}`, 'E3', `kartı kapat · ${ad}`, { ...R, ce: s => tikla(s.p, s.p.locator('#rc-drawer-sheet [data-close]'), 900), pe: s => tikla(s.p, s.p.locator('.tabaka.acik .tabaka-bas button[aria-label="Kapat"]'), 900) }, ['kart', 'ekran', 'giden']);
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
// tur 2 · deneme 2 (KAYNAK kapısı): duruma göre öne çıkan öteki çipler (canlı :7048-7073) ve satış tutarı › düzenle (:7239-7249) de tıklanır
for (const [id, d, ad, k] of [['E4.sor.followup', 'ulaşıldı', 'Takip mesajı yaz', 'followup'], ['E4.sor.close', 'görüşüyor', 'Kapama mesajı yaz', 'close'], ['E4.sor.postmortem', 'kayıp', 'Post-mortem analiz', 'postmortem'], ['E4.sor.mail', 'ulaşıldı', 'Mail', 'email']]) { const [ce, pe] = durumTik(d);
  A(id, 'E4', `durum › ${d}, sonra Recla'ya sor › ${ad}`, { ...MD, ce: async s => { await ce(s); await tikla(s.p, s.p.locator(`#rc-drawer-sheet [data-quick="${k}"]`), 3000); }, pe: async s => { await pe(s); await tikla(s.p, s.p.locator('.itilen:not(.cikiyor) .sor-cip', { hasText: new RegExp('^' + ad + '$') }), 3600); } }, ['ekran', 'giden', 'cevap'], { lead: true }); }
const kazan1500 = async s => { s.kayit.cevap = IST.tutar; await durumTik('kazanıldı')[s.taraf === 'canli' ? 0 : 1](s); };
const tutarTik = async s => { await s.p.waitForTimeout(4600);  // "Durum: kazanıldı" bildirimi kapansın (iki bildirim aynı anda ekrandayken gözlemci ikisini dönüşümlü sayar)
  await (s.taraf === 'canli' ? tikla(s.p, s.p.locator('#rc-drawer-sheet [data-edit-sold]'), 1800) : tikla(s.p, s.p.locator('.itilen:not(.cikiyor) .satis-duzenle'), 1400)); };
for (const [id, cevap, ad] of [['E4.tutar.iptal', null, 'soru iptal'], ['E4.tutar.degis', '2500', '2500'], ['E4.tutar.kaldir', '', 'boş bırak (kaldır)']])
  A(id, 'E4', 'kazanıldı 1500 → Satış › düzenle · ' + ad, { ...MD, ce: async s => { await kazan1500(s); if (cevap != null) s.kayit.cevap = cevap; await tutarTik(s); }, pe: async s => { await kazan1500(s); if (cevap != null) s.kayit.cevap = cevap; await tutarTik(s); } }, ['soru', 'bildirim', 'ek'], { ek: 'musteri', lead: true });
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

// ── S14-2 tur 5 (prototip robotu · 1 Eki · fiş 20261001-1745) · E5 robot ÇALIŞIRKEN (tur 4 doğrulayıcı A + B) ──
// Canlı kopyada sohbet artık zamanlı SSE ile koşar (SSE_KANCA: sayfanın fetch'i yalnız claude-proxy/chat|onboard için ReadableStream döndürür; olaylar
//   SENARYO'dan, süreler KAT ile uzar; signal.abort → AbortError, canlının İptal yolu :16754). P aynı süreleri window.__olcumKat ile uzatır (ESIT7 olcKat).
//   Olay sırası P'nin "Aday bul" akışıyla aynı: düşünme (700 ms) → metin (10 parça × 30 ms) → araç recla_search_leads (1300 ms) → araç sonucu → bitti.
// Ölçülen (EK.calisir): ilerleme paneli (evre · süre biçimi · İptal · araç satırları · alt sayaç) · kuyruk · bitiş notu · / ve @ seçici · yazma kutusu
//   (değer · ipucu · gönder düğmesi) · ↓ Yeni mesaj · akışın altında mı · son robot balonu. Evre adı canlıda 4 sn'de bir değişir → listede olan "⟨evre⟩".
const KAT = 6;
const SSE_KANCA = ({ olaylar }) => { const asil = window.fetch; let n = 0;
  window.fetch = function (u, o = {}) { const url = String((u && u.url) || u);
    if (!/\/functions\/v1\/claude-proxy\/(chat|onboard)$/.test(url)) return asil.apply(this, arguments);
    const liste = olaylar[Math.min(n++, olaylar.length - 1)], enc = new TextEncoder(), zaman = []; let bitti = false;
    const st = new ReadableStream({ start(c) { const kes = () => { if (bitti) return; bitti = true; zaman.forEach(clearTimeout); try { c.error(new DOMException('The user aborted a request.', 'AbortError')); } catch (e) {} };
      if (o.signal) { if (o.signal.aborted) { kes(); return; } o.signal.addEventListener('abort', kes); }
      let t = 0; for (const [ms, e, d] of liste) { t += ms; zaman.push(setTimeout(() => { if (!bitti) c.enqueue(enc.encode(`event: ${e}\ndata: ${JSON.stringify(d)}\n\n`)); }, t)); }
      zaman.push(setTimeout(() => { if (!bitti) { bitti = true; c.close(); } }, t + 20)); } });
    return Promise.resolve(new Response(st, { status: 200, headers: { 'content-type': 'text/event-stream', 'x-recla-session-id': 's1' } })); }; };
const P_ARA_METIN = 'Haritada ve yorumlarda arıyorum. Adres, çalışma saati ve yorumlardaki dertleri topluyorum.';  // P cevapla "bul" dalının metni (kur_tek_app TABAN)
const parcala = (m, n = 10) => { const a = Math.max(4, Math.ceil(m.length / n)), out = []; for (let i = 0; i < m.length; i += a) out.push(m.slice(i, i + a)); return out; };
const UZUN = Array.from({ length: 28 }, (_, i) => `${i + 1}. satır: aynı uzun cevap iki tarafta parça parça akar.`).join('\n');
const SENARYO = {
  // "Aday bul": düşünme → metin → araç → sonuç → bitti (P: dusun 700 → metin → dusun 1300 ariyor recla_search_leads → kart)
  arac: () => [1, 2].map(() => [[0, 'session_ready', { session_id: 's1' }], [200, 'thinking_start', {}], [700 * KAT - 200, 'text_start', {}],
    ...parcala(P_ARA_METIN).map((x, i) => [i ? 30 * KAT : 0, 'text', { delta: x }]), [30 * KAT, 'tool_use_start', { id: 'tu1', name: 'recla_search_leads' }],
    [1300 * KAT, 'tool_result', { id: 'tu1', name: 'recla_search_leads', is_error: false, content: '3 lead kaydedildi' }], [50, 'done', {}]]),
  // uzun cevap (↓ Yeni mesaj): düşünme 900 ms → 28 satır 10 parçada, parça arası 600 ms (P: __olcumCevap + __olcumAkis 20)
  uzun: () => [[[0, 'session_ready', { session_id: 's1' }], [200, 'thinking_start', {}], [700, 'text_start', {}], ...parcala(UZUN).map((x, i) => [i ? 600 : 0, 'text', { delta: x }]), [50, 'done', {}]]],
  // önce kısa cevap, sonra araçlı iş (tur 5 · doğrulayıcı A 2. tur: çalışırken önceki robot mesajının geri bildirim çubuğu)
  kisaArac: () => [...SENARYO.kisa(), ...SENARYO.arac()],
  // kısa cevap (geçmiş): P genel dalı ("Anladım, bunu bir iş olarak aldım…")
  kisa: () => [[[0, 'session_ready', { session_id: 's1' }], [200, 'thinking_start', {}], [700, 'text_start', {}], [0, 'text', { delta: 'Anladım, bunu bir iş olarak aldım. İlk adımı taslak olarak Onay\'a koyacağım; sen bakmadan hiçbir şey gitmez.' }], [50, 'done', {}]]],
};
const EVRE = ['Aiming leads', 'Hedef belirleniyor', 'Sektör inceleniyor', 'Pazar tartılıyor', 'Kanal stratejisi kuruluyor', 'Mesaj tonu seçiliyor', 'Fiyat aralığı hesaplanıyor', 'Plan örgütleniyor',
  'Bilgi toplanıyor', 'Discovery turu', 'Maliyet/marj soruluyor', 'Hedef segment netleştiriliyor', 'Rekabet ölçülüyor', 'Avantaj analiz ediliyor'];  // canlı RC_PHASES_PLAN + DISCOVERY (KAYNAK'ta sınanır)
const e5norm = o => { if (!o || typeof o !== 'object') return o; const x = { ...o };
  if (x.panel && typeof x.panel === 'object') { const q = x.panel; x.panel = [EVRE.includes(String(q.evre).replace(/…$/, '')) ? '⟨evre⟩…' : q.evre,
    String(q.sure).replace(/\d+m \d+s|\d+(\.\d+)?s/, 'Ns').replace(/\d+ token/, 'N token'), 'İptal ' + q.iptal, 'görev: ' + (q.gorev.join(' ; ') || '-'), q.alt ? 'alt: ' + q.alt : ''].filter(Boolean).join(' | '); }
  if (typeof x.yazi === 'string') x.yazi = x.yazi.replace(/\(id [^)\s]+\)/g, '(id ⟨kimlik⟩)');
  if (typeof x.kuyruk === 'string') x.kuyruk = x.kuyruk.toLocaleUpperCase('tr-TR').replace(/\(İD /g, '(id ').replace(/\(id [^,)\s…]+/g, '(id ⟨kimlik⟩');  // tur 5: kuyruktaki "Lead: … (id …" P'nin her koşuda doğan kimliği
  return x; };
const BOS_IPUCU = 'Recla çalışıyor… mesaj yaz, sıraya girer';
// "altta" (akışın altında mı) yalnız ↓ Yeni mesaj adımlarında (EK.asagi): öteki adımlarda akışın boyu iki tarafın kendi içeriğine bağlı (P sohbeti başka kabukta)
EK.calisir = {
  canli: async p => e5norm(await p.evaluate(BI => { const t = x => (x || '').replace(/\s+/g, ' ').trim();
    const pn = [...document.querySelectorAll('#rc-stream .rc-progress')].filter(x => !x.classList.contains('is-collapsing')).pop();
    const mq = document.getElementById('rc-mq'), notlar = [...document.querySelectorAll('#rc-stream .rc-bub')].filter(x => x.querySelector('#rc-queue-send-next'));
    const pal = ['rc-slash', 'rc-mention'].map(i => document.getElementById(i)).find(x => x && !x.hidden);
    const ta = document.getElementById('composerInput'), sb = document.getElementById('composerSend'), jb = document.getElementById('rc-jump'), st = document.getElementById('rc-stream');
    const robot = [...document.querySelectorAll('#rc-stream .rc-bub[data-role="assistant"]')].filter(x => !x.querySelector('#rc-queue-send-next')).map(x => t((x.querySelector('.rc-bub__content') || x).innerText)).filter(Boolean);  // çizilmiş metin (P'deki gibi)
    return { panel: pn ? { evre: t(pn.querySelector('.rc-progress__phase').textContent), sure: t(pn.querySelector('.rc-progress__meta').textContent),
        iptal: (b => b ? (b.disabled ? 'kapalı' : 'açık') : 'yok')(pn.querySelector('[data-rc-cancel]')),
        gorev: [...pn.querySelectorAll('.rc-progress__task')].map(r => t(r.innerText) + ' · ' + (r.classList.contains('is-err') ? 'hata' : r.classList.contains('is-done') ? 'tamam' : 'canlı')),
        alt: (f => f && !f.hidden ? t(f.textContent) : '')(pn.querySelector('.rc-progress__footer')) } : '(yok)',
      kuyruk: mq && !mq.hidden && mq.innerHTML.trim() ? t(mq.innerText) : '(yok)', not: notlar.length ? notlar.map(x => t(x.innerText)).join(' | ') : '(yok)',
      palet: pal ? [...pal.children].map(x => t(x.innerText) + (x.classList.contains('is-sel') ? ' [seçili]' : '')) : '(yok)',
      yazi: ta ? ta.value : '', ipucu: ta ? ta.placeholder : '(yok)', gonder: sb ? (sb.disabled ? 'kapalı' : 'açık') : 'yok',
      asagi: jb && !jb.hidden ? 'görünür' : 'gizli', altta: st && st.scrollHeight > st.clientHeight + 1 ? (st.scrollHeight - st.scrollTop - st.clientHeight < 80 ? 'evet' : 'hayır') : 'kaydırma yok',
      son: robot.length ? robot[robot.length - 1].slice(0, 120) : '(yok)' }; }, BOS_IPUCU)),
  p: async p => e5norm(await p.evaluate(BI => { const t = x => (x || '').replace(/\s+/g, ' ').trim();
    const vis = e => { if (!e) return false; const r = e.getBoundingClientRect(); return r.width > 1 && r.height > 1 && !e.hidden && getComputedStyle(e).visibility !== 'hidden'; };
    const ust = [...document.querySelectorAll('.itilen:not(.cikiyor)')].filter(x => x.querySelector('.mesajlar')).pop();
    const pn = [...document.querySelectorAll('.is-panel')].filter(x => !x.classList.contains('kapaniyor')).pop();
    const mq = [...document.querySelectorAll('.kuyruk')].find(vis), notlar = ust ? [...ust.querySelectorAll('.kuyruk-not')] : [];
    const pal = [...document.querySelectorAll('.yk-palet')].find(vis);
    const ta = ust ? ust.querySelector('.yazim textarea') : document.querySelector('.ana-yazim textarea'), sb = ust ? ust.querySelector('.yazim .gonder') : document.querySelector('.ana-yazim .gonder2');
    const jb = ust && ust.querySelector('.yeni-mesaj'), st = ust && ust.querySelector('.kaydir');
    const robot = ust ? [...ust.querySelectorAll('.mesajlar .m.r .balon.md')].map(x => t(x.innerText)).filter(Boolean) : [];
    return { panel: pn ? { evre: t(pn.querySelector('.is-evre').textContent), sure: t(pn.querySelector('.is-sure').textContent),
        iptal: (b => b ? (b.disabled ? 'kapalı' : 'açık') : 'yok')(pn.querySelector('.is-iptal')),
        gorev: [...pn.querySelectorAll('.is-gorev')].map(r => t(r.innerText) + ' · ' + (r.classList.contains('hata') ? 'hata' : r.classList.contains('tamam') ? 'tamam' : 'canlı')),
        alt: (f => f ? t(f.textContent) : '')(pn.querySelector('.is-alt')) } : '(yok)',
      kuyruk: mq ? t(mq.innerText) : '(yok)', not: notlar.length ? notlar.map(x => t(x.innerText)).join(' | ') : '(yok)',
      palet: pal ? [...pal.children].map(x => t(x.innerText) + (x.classList.contains('secili') ? ' [seçili]' : '')) : '(yok)',
      yazi: ta ? ta.value : '', ipucu: ta ? ta.placeholder : '(yok)', gonder: sb ? (sb.disabled ? 'kapalı' : 'açık') : 'yok',
      asagi: jb && !jb.hidden ? 'görünür' : 'gizli', altta: st && st.scrollHeight > st.clientHeight + 1 ? (st.scrollHeight - st.scrollTop - st.clientHeight < 80 ? 'evet' : 'hayır') : 'kaydırma yok',
      son: robot.length ? robot[robot.length - 1].slice(0, 120) : '(yok)' }; }, BOS_IPUCU)) };
const e5sec = (ek, alanlar) => ({ canli: async p => { const x = await ek.canli(p); return Object.fromEntries(alanlar.map(a => [a, x[a]])); }, p: async p => { const x = await ek.p(p); return Object.fromEntries(alanlar.map(a => [a, x[a]])); } });
EK.asagi = e5sec(EK.calisir, ['asagi', 'altta', 'son']);
EK.palet = e5sec(EK.calisir, ['palet', 'yazi']);
// yazma kutusu ipucu dizisi (canlı :15143-15187): 16 sn boyunca saniyede bir okunur, ardışık farklı değerler karşılaştırılır (dönüş anı iki tarafta yükleme anına bağlı)
const ipucuDizi = async (p, taraf) => { const out = []; for (let k = 0; k < 17; k++) { const v = await (taraf === 'canli' ? EK.calisir.canli(p) : EK.calisir.p(p)); if (out[out.length - 1] !== v.ipucu) out.push(v.ipucu); await p.waitForTimeout(1000); } return out.slice(0, 3); };
EK.ipucu = { canli: p => ipucuDizi(p, 'canli'), p: p => ipucuDizi(p, 'p') };  // / · @ · geçmiş: seçici ve kutunun değeri (sohbetin geri kalanı hazırlığa bağlı)
EK.calisir = e5sec(EK.calisir, ['panel', 'kuyruk', 'not', 'palet', 'yazi', 'ipucu', 'gonder', 'asagi', 'son']);
// hazırlık: iki tarafta ana ekrandan "Aday bul" gider (canlıda tek yazma kutusu; P'de ana ekran kutusu yeni sohbet açar, sohbetin kutusu sonra)
const cKutu = '#composerInput', pKutu = '.itilen:not(.cikiyor) .yazim textarea';
const cGonder = async (s, m) => { await s.p.fill(cKutu, m); await s.p.press(cKutu, 'Enter'); };
const pGonder = async (s, m) => { await s.p.fill(pKutu, m); await s.p.press(pKutu, 'Enter'); };
const c5 = (ms, sonra) => async s => { await acCanli(s); await cGonder(s, 'Aday bul'); await s.p.waitForTimeout(ms); if (sonra) await sonra(s, 'c'); };
const p5 = (ms, sonra) => async s => { await acP(s, 'a'); await s.p.evaluate(k => { window.__olcumKat = k; }, KAT); await s.p.fill('.ana-yazim textarea', 'Aday bul'); await s.p.press('.ana-yazim textarea', 'Enter');
  await s.p.waitForTimeout(ms); if (sonra) await sonra(s, 'p'); };
const kuyruga = metin => async (s, t) => { await (t === 'c' ? cGonder : pGonder)(s, metin); await s.p.waitForTimeout(400); };
const ikisi = (...f) => async (s, t) => { for (const x of f) await x(s, t); };
const bekleMs = ms => async s => { await s.p.waitForTimeout(ms); };
const tik5 = (c, pp, ms = 1500) => ({ ce: s => tikla(s.p, s.p.locator(c), ms), pe: s => tikla(s.p, s.p.locator(pp), ms) });
const E5O = { sse: 'arac' }, E5F = ['ekran', 'giden', 'cevap', 'ek'];
const UZUN_MSG = 'Bu mesaj altmış karakterden uzun olsun diye biraz daha uzatılmış bir kuyruk mesajıdır';
A('E5.panel', 'E5', 'çalışırken · düşünme: ilerleme paneli (evre · süre · İptal), yazma kutusu ipucu, gönder kapalı', { ch: c5(1500), ce: bos, ph: p5(1500), pe: bos }, ['ekran', 'ek'], { ek: 'calisir', ...E5O });
A('E5.arac', 'E5', 'çalışırken · araç: panelde araç satırı (Lead aranıyor), evre araç adı, token sayacı', { ch: c5(9000), ce: bos, ph: p5(9000), pe: bos }, ['ekran', 'ek'], { ek: 'calisir', ...E5O });
A('E5.bitti', 'E5', 'iş bitti: panel "Plan hazır" ile kapanır, yazma kutusu açılır', { ch: c5(17000), ce: bos, ph: p5(17000), pe: bos }, ['ekran', 'ek'], { ek: 'calisir', ...E5O });
A('E5.iptal', 'E5', 'düşünürken İptal → "İptal edildi. İstenirse yeniden başlatılabilir."', { ch: c5(1500), ph: p5(1500), ...tik5('[data-rc-cancel]', '.is-iptal') }, E5F, { ek: 'calisir', ...E5O });
A('E5.iptal.arac', 'E5', 'araç çalışırken İptal (yarım kalan metin akışta kalır)', { ch: c5(9000), ph: p5(9000), ...tik5('[data-rc-cancel]', '.is-iptal') }, E5F, { ek: 'calisir', ...E5O });
A('E5.kuyruk', 'E5', 'meşgulken yazılan mesaj kuyruğa (balon yok, kutu boşalır)', { ch: c5(1500), ph: p5(1500), ce: s => kuyruga('İkinci mesaj')(s, 'c'), pe: s => kuyruga('İkinci mesaj')(s, 'p') }, E5F, { ek: 'calisir', ...E5O });
A('E5.kuyruk.iki', 'E5', 'kuyrukta iki mesaj, 60 karakterden uzunu kırpılır', { ch: c5(1500, kuyruga('İkinci mesaj')), ph: p5(1500, kuyruga('İkinci mesaj')), ce: s => kuyruga(UZUN_MSG)(s, 'c'), pe: s => kuyruga(UZUN_MSG)(s, 'p') }, E5F, { ek: 'calisir', ...E5O });
A('E5.kuyruk.sil', 'E5', 'kuyruk · × sil', { ch: c5(1500, kuyruga('İkinci mesaj')), ph: p5(1500, kuyruga('İkinci mesaj')), ...tik5('[data-qdel]', '.itilen:not(.cikiyor) .kuyruk-sil', 600) }, E5F, { ek: 'calisir', ...E5O });
A('E5.kuyruk.duzenle', 'E5', 'kuyruk · mesaja dokun → yazma kutusuna alır', { ch: c5(1500, kuyruga('İkinci mesaj')), ph: p5(1500, kuyruga('İkinci mesaj')), ...tik5('[data-qedit]', '.itilen:not(.cikiyor) .kuyruk-duzenle', 600) }, E5F, { ek: 'calisir', ...E5O });
A('E5.kuyruk.atla', 'E5', 'kuyruk · ↺ Şimdiki işi iptal et → iptal cümlesi + bekleyen kuyruk notu', { ch: c5(1500, kuyruga('İkinci mesaj')), ph: p5(1500, kuyruga('İkinci mesaj')), ...tik5('[data-mq-skip]', '.itilen:not(.cikiyor) .kuyruk-atla') }, E5F, { ek: 'calisir', ...E5O });
A('E5.not', 'E5', 'iş biter, kuyruk doluysa not: "N mesajın kuyrukta bekliyor" (kendiliğinden gönderim yok)', { ch: c5(1500, kuyruga('İkinci mesaj')), ph: p5(1500, kuyruga('İkinci mesaj')), ce: bekleMs(16000), pe: bekleMs(16000) }, E5F, { ek: 'calisir', ...E5O });
A('E5.not.gonder', 'E5', 'not · Sıradakini gönder → kuyruktaki mesaj gider, yeni iş başlar', { ch: c5(1500, ikisi(kuyruga('İkinci mesaj'), bekleMs(16000))), ph: p5(1500, ikisi(kuyruga('İkinci mesaj'), bekleMs(16000))), ...tik5('#rc-queue-send-next', '.kn-gonder') }, E5F, { ek: 'calisir', ...E5O });
A('E5.not.sil', 'E5', 'not · Hepsini sil → kuyruk ve not kalkar', { ch: c5(1500, ikisi(kuyruga('İkinci mesaj'), bekleMs(16000))), ph: p5(1500, ikisi(kuyruga('İkinci mesaj'), bekleMs(16000))), ...tik5('#rc-queue-clear', '.kn-sil', 600) }, E5F, { ek: 'calisir', ...E5O });
// ↓ Yeni mesaj: uzun cevap akarken kullanıcı yukarı kaydırır (ilk parçalar geldikten sonra; balon açılışında iki taraf da en alta iner)
const yukari = async (s, t) => { await s.p.waitForFunction(t => { const st = t === 'c' ? document.getElementById('rc-stream') : [...document.querySelectorAll('.itilen:not(.cikiyor) .kaydir')].pop();
    return st && st.scrollHeight > st.clientHeight + 200; }, t, { timeout: 20000 }); await s.p.waitForTimeout(300);
  await s.p.evaluate(t => { const st = t === 'c' ? document.getElementById('rc-stream') : [...document.querySelectorAll('.itilen:not(.cikiyor) .kaydir')].pop(); st.scrollTop = 0; }, t); await s.p.waitForTimeout(150); };
const cUzun = sonra => async s => { await acCanli(s); await cGonder(s, 'Merhaba'); await yukari(s, 'c'); if (sonra) await sonra(s); };
const pUzun = sonra => async s => { await acP(s, 'a'); await s.p.evaluate(x => { window.__olcumCevap = x; window.__olcumAkis = 20; }, UZUN); await s.p.fill('.ana-yazim textarea', 'Merhaba'); await s.p.press('.ana-yazim textarea', 'Enter');
  await yukari(s, 'p'); if (sonra) await sonra(s); };
A('E5.asagi', 'E5', 'cevap akarken yukarıdaysan: akış inmez, "↓ Yeni mesaj" çıkar', { ch: cUzun(), ph: pUzun(), ce: bekleMs(6500), pe: bekleMs(6500) }, ['ekran', 'ek'], { ek: 'asagi', sse: 'uzun' });
A('E5.asagi.tik', 'E5', '"↓ Yeni mesaj" → en alta iner, düğme kaybolur', { ch: cUzun(bekleMs(6500)), ph: pUzun(bekleMs(6500)), ...tik5('#rc-jump', '.yeni-mesaj', 600) }, ['ekran', 'ek'], { ek: 'asagi', sse: 'uzun' });
A('E5.asagi.el', 'E5', 'kullanıcı kendisi alta kaydırınca düğme kaybolur', { ch: cUzun(bekleMs(6500)), ph: pUzun(bekleMs(6500)),
  ce: async s => { await s.p.evaluate(() => { const st = document.getElementById('rc-stream'); st.scrollTop = st.scrollHeight; }); await s.p.waitForTimeout(500); },
  pe: async s => { await s.p.evaluate(() => { const st = [...document.querySelectorAll('.itilen:not(.cikiyor) .kaydir')].pop(); st.scrollTop = st.scrollHeight; }); await s.p.waitForTimeout(500); } }, ['ekran', 'ek'], { ek: 'asagi', sse: 'uzun' });
// / komutları ve @ müşteri seçici: ana ekranın yazma kutusu (canlıda tek kutu); P'de dokunulmamış ilk arama komutu önce silinir (canlıda kutu boş açılır)
const yazC = keys => async s => { await s.p.fill(cKutu, ''); await s.p.focus(cKutu); for (const k of keys) { if (k.startsWith('⌨')) await s.p.keyboard.press(k.slice(1)); else await s.p.keyboard.type(k); await s.p.waitForTimeout(120); } await s.p.waitForTimeout(500); };
const yazP = (keys, kutu = '.ana-yazim textarea') => async s => { await s.p.fill(kutu, ''); await s.p.focus(kutu); for (const k of keys) { if (k.startsWith('⌨')) await s.p.keyboard.press(k.slice(1)); else await s.p.keyboard.type(k); await s.p.waitForTimeout(120); } await s.p.waitForTimeout(500); };
const SL = [['E5.slash.buyuk', '"/BRIEF" → /brief (canlı rcTrKatla: harf ve aksan duyarsız; doğrulayıcı A tur 5)', ['/BRIEF']], ['E5.slash.buyuk2', '"/REVISE" → /revise', ['/REVISE']],
  ['E5.slash', '"/" → 8 komut', ['/']], ['E5.slash.suz', '"/fo" → süzülür', ['/fo']], ['E5.slash.yok', '"/zz" → liste kapanır', ['/zz']], ['E5.slash.bosluk', '"/lead " (boşluk) → liste kapanır', ['/lead ']],
  ['E5.slash.enter', '"/le" + Enter → komut metni kutuya', ['/le', '⌨Enter']], ['E5.slash.ok', '"/" ↓ ↓ Enter → üçüncü komut', ['/', '⌨ArrowDown', '⌨ArrowDown', '⌨Enter']],
  ['E5.slash.yukari', '"/" ↑ → sonuncu seçili', ['/', '⌨ArrowUp']], ['E5.slash.esc', '"/" Esc → liste kapanır, "/" kalır', ['/', '⌨Escape']]];
for (const [id, ad, keys] of SL) A(id, 'E5', '/ komutları · ' + ad, { ch: acCanli, ph: s => acP(s, 'a'), ce: yazC(keys), pe: yazP(keys) }, ['ekran', 'ek'], { ek: 'palet' });
A('E5.slash.tik', 'E5', '/ komutları · "/" sonra "/hot" satırına dokun → komut metni', { ch: acCanli, ph: s => acP(s, 'a'), ce: async s => { await yazC(['/'])(s); await s.p.locator('[data-slash-i]', { hasText: '/hot' }).dispatchEvent('mousedown'); await s.p.waitForTimeout(400); },
  pe: async s => { await yazP(['/'])(s); await s.p.locator('.yk-satir', { hasText: '/hot' }).dispatchEvent('mousedown'); await s.p.waitForTimeout(400); } }, ['ekran', 'ek'], { ek: 'palet' });
A('E5.slash.sohbet', 'E5', '/ komutları sohbet ekranının kutusunda da ("/" → 8 komut)', { ch: canliCevap, ph: pCevap, ce: yazC(['/']), pe: yazP(['/'], pKutu) }, ['ekran', 'ek'], { ek: 'palet' });
const MN = [['E5.mention.buyuk', '"@ÖRNEK" → harf duyarsız (canlı ilike)', ['@ÖRNEK']], ['E5.mention', '"Selam @" → müşteriler (ad · segment · ilçe · durum)', ['Selam @']], ['E5.mention.suz', '"@2" → süzülür', ['@2']], ['E5.mention.yok', '"@zzz" → Eşleşen lead yok', ['@zzz']],
  ['E5.mention.enter', '"Selam @" + Enter → ad ve kimlik kutuya', ['Selam @', '⌨Enter']], ['E5.mention.ok', '"@" ↓ Enter → ikinci müşteri', ['@', '⌨ArrowDown', '⌨Enter']], ['E5.mention.esc', '"@" Esc → kapanır', ['@', '⌨Escape']]];
for (const [id, ad, keys] of MN) A(id, 'E5', '@ müşteri · ' + ad, { ...KH.Y, ce: yazC(keys), pe: yazP(keys) }, ['ekran', 'ek'], { ek: 'palet', hal: 'Y' });
A('E5.mention.tik', 'E5', '@ müşteri · "@" sonra ikinci satıra dokun', { ...KH.Y, ce: async s => { await yazC(['@'])(s); await s.p.locator('[data-mention-i="1"]').dispatchEvent('mousedown'); await s.p.waitForTimeout(400); },
  pe: async s => { await yazP(['@'])(s); await s.p.locator('.yk-satir').nth(1).dispatchEvent('mousedown'); await s.p.waitForTimeout(400); } }, ['ekran', 'ek'], { ek: 'palet', hal: 'Y' });
// ipucu ölçümü kullanıcı "x" yazıp silince başlar: iki tarafta dönüş baştan (canlı :15180-15183). Açılıştaki ilk değer canlıda sahip kaydı yüklemesiyle
//   (:3911-3913 "Recla'ya yaz...") 1,5 sn'lik ilk dönüşün yarışına bağlı; P'de yükleme yok (SONUC S14-2 tur 5 gerekçesi), bu yüzden ölçülmez.
const yazSil = kutu => async s => { await s.p.fill(kutu, 'x'); await s.p.waitForTimeout(300); await s.p.fill(kutu, ''); };
A('E5.ipucu', 'E5', 'yazma kutusu ipucu: yazıp silince baştan, sonra 7 sn\'de bir sıradaki (12 ipucu)', { ch: acCanli, ph: s => acP(s, 'a'), ce: yazSil(cKutu), pe: yazSil('.ana-yazim textarea') }, ['ekran', 'ek'], { ek: 'ipucu' });
A('E5.ipucu.paket', 'E5', 'yazma kutusu ipucu: onay bekleyen paket varken yalnız "N batch onayda"', { ...KH.Y, ce: yazSil(cKutu), pe: yazSil('.ana-yazim textarea') }, ['ekran', 'ek'], { ek: 'ipucu', hal: 'Y' });
A('E5.ipucu.sohbet', 'E5', 'yazma kutusu ipucu sohbet ekranında, iş bittikten sonra baştan', { ch: c5(17000), ph: p5(17000), ce: bos, pe: bos }, ['ekran', 'ek'], { ek: 'ipucu', ...E5O });
// tur 5 · doğrulayıcı A: robot ÇALIŞIRKEN müşteri detayından gönderen düğmeler (Recla'ya sor · Recla ilk mesajı atsın). Canlı kartı kapatıp ana ekrana döner ve
//   kutudan gönderir (:7280-7293 → send :16465-16473): meşgulse kuyruğa, satış bilgisi kapısından ÖNCE (form açılmaz); ana ekran yüklenince ipucu "Recla'ya yaz..." (:3911).
const cMusteriAc = ad => async s => { const gor = await s.p.evaluate(() => { const e = document.querySelector('#rc-side [data-dz-sheet="customers"]'); const r = e.getBoundingClientRect(); if (r.width < 1 || r.left < 0 || r.right > innerWidth) return false; const u = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return !!u && (u === e || e.contains(u)); });
  if (!gor) await tikla(s.p, s.p.locator('[aria-label="Menü"]:visible'), 700); await tikla(s.p, s.p.locator('#rc-side [data-dz-sheet="customers"]'), 1800); await tikla(s.p, s.p.locator('[data-lead]', { hasText: ad }), 1800); };
const pMusteriAc = ad => async s => { await sekmeTik(s, 'Müşteriler');  // hâl Y hazırlığı detayı Müşteriler sekmesinde açık bırakır: açıksa ve o müşteriyse satıra basılmaz
  const acik = await s.p.evaluate(ad => { const x = [...document.querySelectorAll('.sekme-kok:not([hidden]) .itilen:not(.cikiyor)')].pop(); return !!x && x.innerText.includes(ad); }, ad);
  if (!acik) await tikla(s.p, s.p.locator('.sekme-kok:not([hidden]) button.satir', { hasText: ad }), 1400); };
const cMesgul = (kur, ad) => async s => { await kur(s); await cGonder(s, 'Aday bul'); await s.p.waitForTimeout(1200); await cMusteriAc(ad())(s); };
const pMesgul = (kur, ad) => async s => { await kur(s); await s.p.evaluate(k => { window.__olcumKat = k; }, KAT); await s.p.fill('.ana-yazim textarea', 'Aday bul'); await s.p.press('.ana-yazim textarea', 'Enter'); await s.p.waitForTimeout(1200); await tikla(s.p, s.p.locator('.itilen:not(.cikiyor) .nav .geri'), 900); await pMusteriAc(ad())(s); };  // sohbet tam ekran: önce Geri
const E5M = ['ekran', 'form', 'ek'];  // giden yok: kuyruğa giren mesaj balon olmaz (ek.kuyruk); iki taraf farklı ekrandan döndüğü için önce/sonra balon sayımı karşılaştırılamaz
EK.mesgul = { canli: async p => { const x = await EK.calisir.canli(p); const { son, ...y } = x; return { ...y, panel: x.panel === '(yok)' ? '(yok)' : 'var' }; }, p: async p => { const x = await EK.calisir.p(p); const { son, ...y } = x; return { ...y, panel: x.panel === '(yok)' ? '(yok)' : 'var' }; } };  // gezinme süresi iki tarafta farklı: panelin evresi değil varlığı
A('E5.mesgul.sor', 'E5', "çalışırken müşteri detayı › Recla'ya sor › İlk mail yaz → kuyruğa (satış bilgisi formu açılmaz)", { ch: cMesgul(acCanli, () => lead.business_name), ph: pMesgul(pKarsilaY, () => lead.business_name),
  ce: s => tikla(s.p, s.p.locator('[data-quick="email"]'), 1500), pe: s => tikla(s.p, s.p.locator('.itilen:not(.cikiyor) .sor-cip', { hasText: /^İlk mail yaz$/ }).last(), 1500) }, E5M, { ek: 'mesgul', hal: 'Y', ...E5O });
A('E5.mesgul.sor.arastir', 'E5', "çalışırken müşteri detayı › Recla'ya sor › Araştır → kuyruğa", { ch: cMesgul(acCanli, () => lead.business_name), ph: pMesgul(pKarsilaY, () => lead.business_name),
  ce: s => tikla(s.p, s.p.locator('[data-quick="research"]'), 1500), pe: s => tikla(s.p, s.p.locator('.itilen:not(.cikiyor) .sor-cip', { hasText: /^Araştır$/ }).last(), 1500) }, E5M, { ek: 'mesgul', hal: 'Y', ...E5O });
A('E5.mesgul.ilkmesaj', 'E5', 'çalışırken hâl A müşteri detayı › Recla ilk mesajı atsın → kuyruğa', { ch: cMesgul(acCanli, () => leadA.business_name), ph: pMesgul(pKarsilaA, () => leadA.business_name),
  ce: s => tikla(s.p, s.p.locator('#rc-drawer-sheet [data-recla-first]'), 1500), pe: s => tikla(s.p, s.p.locator('.itilen:not(.cikiyor) .lead-eylem button', { hasText: 'Recla ilk mesajı atsın' }).last(), 1500) }, E5M, { ek: 'mesgul', hal: 'A', ...E5O });
// tur 5 · doğrulayıcı A 2. tur: iş sürerken ÖNCEKİ robot mesajının geri bildirim çubuğu durur; basılan istem kuyruğa girer (canlı :15272-15340 → send :16467-16474)
const cOnceCevap = async s => { await acCanli(s); await cGonder(s, 'Merhaba'); await s.p.waitForTimeout(2500); await cGonder(s, 'Aday bul'); await s.p.waitForTimeout(1500); };
const pOnceCevap = async s => { await acP(s, 'a'); await s.p.evaluate(k => { window.__olcumKat = k; }, KAT); await s.p.fill('.ana-yazim textarea', 'Merhaba'); await s.p.press('.ana-yazim textarea', 'Enter');
  await s.p.evaluate(() => { window.__olcumKat = 1; }); await s.p.waitForTimeout(3500); await s.p.evaluate(k => { window.__olcumKat = k; }, KAT); await pGonder(s, 'Aday bul'); await s.p.waitForTimeout(1500); };
const cRx = rx => async s => { const bb = s.p.locator('#rc-stream .rc-bub[data-role="assistant"]').filter({ has: s.p.locator('[data-rx]') }).last(); await bb.hover(); await s.p.waitForTimeout(250); await tikla(s.p, bb.locator(`[data-rx="${rx}"]`), 1200); };
const pRx = ad => async s => { const g = s.p.locator('.itilen:not(.cikiyor) .gb').last(); await g.scrollIntoViewIfNeeded(); await tikla(s.p, g.locator(`button:has-text("${ad}")`), 1200); };
EK.gbVar = { canli: async p => { const x = await EK.calisir.canli(p); const n = await p.evaluate(() => [...document.querySelectorAll('#rc-stream .rc-bub[data-role="assistant"]')].filter(b => b.querySelector('[data-rx="shorter"]')).length > 0 ? 'var' : 'yok'); return { cubuk: n, kuyruk: x.kuyruk, panel: x.panel === '(yok)' ? '(yok)' : 'var' }; },
  p: async p => { const x = await EK.calisir.p(p); const n = await p.evaluate(() => { const u = [...document.querySelectorAll('.itilen:not(.cikiyor)')].filter(y => y.querySelector('.mesajlar')).pop(); return u && u.querySelector('.gb') ? 'var' : 'yok'; }); return { cubuk: n, kuyruk: x.kuyruk, panel: x.panel === '(yok)' ? '(yok)' : 'var' }; } };
A('E5.mesgul.gb', 'E5', 'çalışırken önceki robot mesajında geri bildirim çubuğu var', { ch: cOnceCevap, ph: pOnceCevap, ce: bos, pe: bos }, ['ekran', 'ek'], { ek: 'gbVar', sse: 'kisaArac' });
A('E5.mesgul.kisalt', 'E5', 'çalışırken önceki robot mesajında Kısalt → istem kuyruğa', { ch: cOnceCevap, ph: pOnceCevap, ce: cRx('shorter'), pe: pRx('Kısalt') }, ['ekran', 'giden', 'ek'], { ek: 'gbVar', sse: 'kisaArac' });
A('E5.mesgul.agresif', 'E5', 'çalışırken önceki robot mesajında Daha agresif → istem kuyruğa', { ch: cOnceCevap, ph: pOnceCevap, ce: cRx('aggressive'), pe: pRx('Daha agresif') }, ['ekran', 'giden', 'ek'], { ek: 'gbVar', sse: 'kisaArac' });
// tur 5 · doğrulayıcı B: robot ÇALIŞIRKEN sohbetten çıkıp dönmek. Canlıda tek akış (#rc-stream :2717) yerinde kalır (kart kapanınca :4538 yalnız kartı kaldırır):
//   kullanıcı balonu, akan metin, ilerleme paneli + İptal görünür; iş bitince sonuç kalır. P: Geri → ana ekran → Aktif İşler'deki aynı sohbet.
EK.geri = { canli: async p => { const x = await EK.calisir.canli(p); const k = await p.evaluate(() => { const b = [...document.querySelectorAll('#rc-stream .rc-bub.rc-u')].pop(); return b ? b.innerText.replace(/\s+/g, ' ').trim() : '(yok)'; });
    return { kullanici: k, panel: x.panel === '(yok)' ? '(yok)' : 'var · İptal ' + (/İptal açık/.test(x.panel) ? 'açık' : 'yok'), ipucu: x.ipucu, gonder: x.gonder, son: x.son }; },
  p: async p => { const x = await EK.calisir.p(p); const k = await p.evaluate(() => { const u = [...document.querySelectorAll('.itilen:not(.cikiyor)')].filter(y => y.querySelector('.mesajlar')).pop(); const b = u && [...u.querySelectorAll('.mesajlar .m.s .balon')].pop(); return b ? b.innerText.replace(/\s+/g, ' ').trim() : '(yok)'; });
    return { kullanici: k, panel: x.panel === '(yok)' ? '(yok)' : 'var · İptal ' + (/İptal açık/.test(x.panel) ? 'açık' : 'yok'), ipucu: x.ipucu, gonder: x.gonder, son: x.son }; } };
EK.geriAkis = { canli: async p => { const { son, ...x } = await EK.geri.canli(p); return x; }, p: async p => { const { son, ...x } = await EK.geri.p(p); return x; } };  // iş sürerken: akan metnin o anki boyu iki tarafın gezinme süresine bağlı
const cCikDon = async s => { const gor = await s.p.evaluate(() => { const e = document.querySelector('#rc-side [data-dz-sheet="customers"]'); const r = e.getBoundingClientRect(); if (r.width < 1 || r.left < 0 || r.right > innerWidth) return false; const u = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return !!u && (u === e || e.contains(u)); });
  if (!gor) await tikla(s.p, s.p.locator('[aria-label="Menü"]:visible'), 700); await tikla(s.p, s.p.locator('#rc-side [data-dz-sheet="customers"]'), 1200); await tikla(s.p, s.p.locator('#rc-drawer-sheet .rc-ds__close'), 1200); };
const pCikDon = async s => { await tikla(s.p, s.p.locator('.itilen:not(.cikiyor) .nav .geri'), 900); await tikla(s.p, s.p.locator('.sekme-kok:not([hidden]) button.satir', { hasText: 'Aday bul' }), 1400); };
A('E5.geri', 'E5', 'çalışırken sohbetten çık, dön (canlı: Müşteriler kartı aç-kapat · P: Geri → Aktif İşler) → akış ve ilerleme paneli yerinde', { ch: c5(3000), ph: p5(3000), ce: cCikDon, pe: pCikDon }, ['ekran', 'ek'], { ek: 'geriAkis', ...E5O });
A('E5.geri.bitti', 'E5', 'çalışırken çık, dön, iş bitsin → sonuç akışta', { ch: c5(3000), ph: p5(3000), ce: async s => { await cCikDon(s); await s.p.waitForTimeout(14000); }, pe: async s => { await pCikDon(s); await s.p.waitForTimeout(14000); } }, ['ekran', 'ek'], { ek: 'geri', ...E5O });
// tur 5 · doğrulayıcı B 2. tur (+ A 2. tur ikincil): robot ÇALIŞIRKEN "Yeni sohbet". Canlı (:2613 · dinleyici :17696-17702) akışı siler, oturumu sıfırlar, ana ekrana
//   döner; süren isteğe ve kuyruğa dokunmaz → panel ve İptal kaybolur, gönder düğmesi kapalı kalır, eski işin cevabı yeni sohbete akar. P'de yeni iş yeni sohbet açar;
//   süren iş kendi sohbetinde, paneli ve İptal'i orada kalır. Canlı kusuru, kopyalanmadı (gerekçe yalnız bu desende geçer).
const cYeni = async s => { const gor = await s.p.evaluate(() => { const e = document.querySelector('#dz-side-new'); const r = e.getBoundingClientRect(); if (r.width < 1 || r.left < 0 || r.right > innerWidth) return false; const u = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return !!u && (u === e || e.contains(u)); });
  if (!gor) await tikla(s.p, s.p.locator('[aria-label="Menü"]:visible'), 700); await tikla(s.p, s.p.locator('#dz-side-new'), 1500); await s.p.waitForTimeout(13000); };
const pYeni = async s => { await tikla(s.p, s.p.locator('.itilen:not(.cikiyor) .nav .geri'), 900); await tikla(s.p, s.p.locator('[aria-label="Yeni iş"]:visible'), 1500); await s.p.waitForTimeout(13000); };
A('E5.mesgul.yeni', 'E5', 'çalışırken Yeni sohbet (canlı yan menü · P Yeni iş) → iş bitince yeni sohbette ne var', { ch: c5(1500), ph: p5(1500), ce: cYeni, pe: pYeni }, ['ekran', 'ek'], { ek: 'geri', ...E5O });
// tur 5 · doğrulayıcı B 3. tur: cevap AKARKEN akan balonun geri bildirim çubuğu (canlı appendBubble :15270-15283; text_start :16637); Kısalt → kuyruk (:16469)
const cAkarken = async s => { await acCanli(s); await cGonder(s, 'Merhaba'); await s.p.waitForTimeout(2600); };
const pAkarken = async s => { await acP(s, 'a'); await s.p.evaluate(x => { window.__olcumCevap = x; window.__olcumAkis = 20; }, UZUN); await s.p.fill('.ana-yazim textarea', 'Merhaba'); await s.p.press('.ana-yazim textarea', 'Enter'); await s.p.waitForTimeout(2600); };
EK.akan = { canli: async p => ({ akiyor: await p.evaluate(() => { const b = [...document.querySelectorAll('#rc-stream .rc-bub[data-role="assistant"]')].pop(); return b && b.dataset.raw && b.dataset.raw.length < 600 ? 'evet' : 'hayır'; }), ...(await EK.gbVar.canli(p)) }),
  p: async p => ({ akiyor: await p.evaluate(() => { const u = [...document.querySelectorAll('.itilen:not(.cikiyor)')].filter(y => y.querySelector('.mesajlar')).pop(); const b = u && [...u.querySelectorAll('.m.r .balon.md')].pop(); return b && b.innerText.length < 900 ? 'evet' : 'hayır'; }), ...(await EK.gbVar.p(p)) }) };
A('E5.akarken.gb', 'E5', 'cevap akarken akan balonda geri bildirim çubuğu var', { ch: cAkarken, ph: pAkarken, ce: bos, pe: bos }, ['ekran', 'ek'], { ek: 'akan', sse: 'uzun' });
A('E5.akarken.kisalt', 'E5', 'cevap akarken akan balonda Kısalt → istem kuyruğa', { ch: cAkarken, ph: pAkarken, ce: cRx('shorter'), pe: pRx('Kısalt') }, ['ekran', 'ek'], { ek: 'gbVar', sse: 'uzun' });
// tur 5 · doğrulayıcı B 4. tur: akarken Kopyala ekrandaki kısmı kopyalar (canlı :15253-15268 dataset.raw; akışta :16647). Ölçülen: pano, basıldığı andaki metinden uzun mu
const kopyaOlc = (taraf) => async s => { const gor = await s.p.evaluate(t => { if (t === 'c') { const b = [...document.querySelectorAll('#rc-stream .rc-bub[data-role="assistant"]')].pop(); return (b && b.dataset.raw || '').length; }
    const u = [...document.querySelectorAll('.itilen:not(.cikiyor)')].filter(y => y.querySelector('.mesajlar')).pop(); const b = u && [...u.querySelectorAll('.m.r .balon.md')].pop(); return b ? b.innerText.length : 0; }, taraf);
  if (taraf === 'c') { const bb = s.p.locator('#rc-stream .rc-bub[data-role="assistant"]').last(); await bb.hover(); await bb.locator('.rc-bub__copy').click({ timeout: 6000 }); }
  else await s.p.locator('.itilen:not(.cikiyor) .gb').last().locator('button[aria-label="Kopyala"]').click({ timeout: 6000 });
  await s.p.waitForTimeout(300); const pano = await s.p.evaluate(() => navigator.clipboard.readText()); await s.p.evaluate(x => { window.__kopya = x; }, { gor, pano: pano.length, son: pano.slice(-12) }); };
// ölçüt: basıldığında akış sürüyor (10 parça × 600 ms); pano cevabın tamamına eşitse ekranda olmayan metin de kopyalanmış demektir
const kopyaHuk = (k, n) => !k ? '(basılmadı)' : k.pano >= n - 5 ? 'pano: cevabın tamamı (ekranda olmayan metin de)' : 'pano: akışın o anki kısmı';
EK.kopya = { canli: p => p.evaluate(n => { const k = window.__kopya; return !k ? '(basılmadı)' : k.pano >= n - 5 ? 'pano: cevabın tamamı (ekranda olmayan metin de)' : 'pano: akışın o anki kısmı'; }, UZUN.length),
  p: p => p.evaluate(n => { const k = window.__kopya; return !k ? '(basılmadı)' : k.pano >= n - 5 ? 'pano: cevabın tamamı (ekranda olmayan metin de)' : 'pano: akışın o anki kısmı'; }, UZUN.length) };
A('E5.akarken.kopya', 'E5', 'cevap akarken akan balonda Kopyala → panoya ekrandaki kısım', { ch: cAkarken, ph: pAkarken, ce: kopyaOlc('c'), pe: kopyaOlc('p') }, ['ek'], { ek: 'kopya', sse: 'uzun' });
// tur 5 · doğrulayıcı A 5. tur: kutuda yarım yazı varken müşteri detayından "Recla'ya sor" (meşgulken ve boştayken). Canlı istemi kutunun ÜSTÜNE yazar ve gönderir
//   (:7287-7292 · kuyrukta :16472 · gönderimde :16548 input.value = ''): yarım yazı silinir. P'de istem ayrı yoldan gider (yeniSohbet), yarım yazı ana ekran kutusunda kalır.
EK.taslak = { canli: p => p.evaluate(() => ({ kutu: (document.getElementById('composerInput') || {}).value || '' })), p: p => p.evaluate(() => ({ kutu: (document.querySelector('.ana-yazim textarea') || {}).value || '' })) };
const cTaslak = mesgul => async s => { await acCanli(s); if (mesgul) { await cGonder(s, 'Aday bul'); await s.p.waitForTimeout(1200); } await s.p.fill(cKutu, 'taslak notum'); await cMusteriAc(lead.business_name)(s); };
const pTaslak = mesgul => async s => { await pKarsilaY(s); if (mesgul) { await s.p.evaluate(k => { window.__olcumKat = k; }, KAT); await s.p.fill('.ana-yazim textarea', 'Aday bul'); await s.p.press('.ana-yazim textarea', 'Enter'); await s.p.waitForTimeout(1200); await tikla(s.p, s.p.locator('.itilen:not(.cikiyor) .nav .geri'), 900); }
  await s.p.fill('.ana-yazim textarea', 'taslak notum'); await pMusteriAc(lead.business_name)(s); };
for (const [id, m] of [['E5.taslak.mesgul', true], ['E5.taslak.bos', false]])
  A(id, 'E5', `kutuda yarım yazı varken ${m ? 'çalışırken ' : ''}Recla'ya sor › İlk mail yaz → kutudaki yarım yazı`, { ch: cTaslak(m), ph: pTaslak(m), ce: s => tikla(s.p, s.p.locator('[data-quick="email"]'), 1500),
    pe: s => tikla(s.p, s.p.locator('.itilen:not(.cikiyor) .sor-cip', { hasText: /^İlk mail yaz$/ }).last(), 1500) }, ['ek'], { ek: 'taslak', hal: 'Y', ...(m ? E5O : { sse: 'kisa' }), formTut: true });
// tur 5 · doğrulayıcı A 3. tur: robot kartı adımı iş sürerken (canlı :5532-5550 → rcRobotaGonder :5548 → kuyruk); ana ekrana dönmez, ipucu "Recla çalışıyor…" kalır
A('E5.mesgul.adim', 'E5', 'çalışırken robot kartı › Strategic Marketing › Metin yaz → kuyruğa, ipucu çalışıyor', {
  ch: c5(1500, async s => { await s.p.evaluate(() => rcRobotAc('marketing')); await s.p.waitForTimeout(1200); }), ce: s => tikla(s.p, s.p.locator('#rc-drawer-sheet [data-rc-adim]', { hasText: 'Metin yaz' }), 1800),
  ph: p5(1500, async s => { await tikla(s.p, s.p.locator('.itilen:not(.cikiyor) .nav .geri'), 900); await s.p.goto(UP + '/app#a-robotlar'); await s.p.waitForTimeout(600); await tikla(s.p, s.p.locator('.itilen:not(.cikiyor) button.satir', { hasText: 'Strategic Marketing' }), 1200); }),
  pe: s => tikla(s.p, s.p.locator('.tabaka.acik button', { hasText: 'Metin yaz' }), 1800) }, ['form', 'ek'], { ek: 'mesgul', ...E5O });
// tur 5 · doğrulayıcı B 5. tur: başlangıç kartı (canlı rcBaslangicKarti :5236-5380 · rcRobotSecimHtml :4857-4874). Girişli kullanıcı "+ Yeni sohbet"ten sonra (:17696-17702)
//   akış boşken: ROBOT SEÇ → ÇALIŞAN ROBOT (değiştir · kuralları gör/gizle · adım). P: "Yeni iş" ile açılan boş sohbette aynı kart (ESIT7 BaslangicKarti).
EK.bas = { canli: p => p.evaluate(() => { const k = document.querySelector('#rc-stream .rc-bas'); const ta = document.getElementById('composerInput'); return { kart: k ? k.innerText.replace(/\s+/g, ' ').trim() : '(yok)', ipucu: ta ? ta.placeholder : '', kutu: ta && ta.value ? 'dolu' : 'boş' }; }),
  p: p => p.evaluate(() => { const u = [...document.querySelectorAll('.itilen:not(.cikiyor)')].filter(y => y.querySelector('.mesajlar')).pop(); const k = u && u.querySelector('.bas-kart'); const ta = u && u.querySelector('.yazim textarea'), ana = document.querySelector('.ana-yazim textarea'); return { kart: k ? k.innerText.replace(/\s+/g, ' ').trim() : '(yok)', ipucu: ta ? ta.placeholder : '', kutu: ana && ana.value ? 'dolu' : 'boş' }; }) };  // kutu: canlıdaki tek kutunun karşılığı ana ekran kutusu (ilk arama komutu orada)
const cYeniAc = async s => { await acCanli(s); const gor = await s.p.evaluate(() => { const e = document.querySelector('#dz-side-new'); const r = e.getBoundingClientRect(); if (r.width < 1 || r.left < 0 || r.right > innerWidth) return false; const u = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return !!u && (u === e || e.contains(u)); });
  if (!gor) await tikla(s.p, s.p.locator('[aria-label="Menü"]:visible'), 700); await tikla(s.p, s.p.locator('#dz-side-new'), 1800); };
const pYeniAc = async s => { await acP(s, 'a'); await tikla(s.p, s.p.locator('[aria-label="Yeni iş"]:visible'), 1800); };
const cBasSec = async s => { await cYeniAc(s); await tikla(s.p, s.p.locator('#rc-stream [data-rc-sec="marketing"]'), 1200); };
const pBasSec = async s => { await pYeniAc(s); await tikla(s.p, s.p.locator('.itilen:not(.cikiyor) [data-bas-sec="marketing"]'), 1200); };
const cKuralAc = async s => { await cBasSec(s); await tikla(s.p, s.p.locator('#rc-stream [data-rc-akt-kural]'), 2200); };
const pKuralAc = async s => { await pBasSec(s); await tikla(s.p, s.p.locator('.itilen:not(.cikiyor) .bas-kural'), 2200); };
A('E1B.kart', 'E1', 'Yeni sohbet → başlangıç kartı ROBOT SEÇ (3 robot)', { ch: cYeniAc, ph: pYeniAc, ce: bos, pe: bos }, ['ek'], { ek: 'bas' });
A('E1B.sec', 'E1', 'başlangıç kartı › Strategic Marketing seç → ÇALIŞAN ROBOT, ipucu robot cümlesi', { ch: cYeniAc, ph: pYeniAc, ce: s => tikla(s.p, s.p.locator('#rc-stream [data-rc-sec="marketing"]'), 1200), pe: s => tikla(s.p, s.p.locator('.itilen:not(.cikiyor) [data-bas-sec="marketing"]'), 1200) }, ['ek'], { ek: 'bas' });
A('E1B.sec.automation', 'E1', 'başlangıç kartı › AI Automation seç', { ch: cYeniAc, ph: pYeniAc, ce: s => tikla(s.p, s.p.locator('#rc-stream [data-rc-sec="automation"]'), 1200), pe: s => tikla(s.p, s.p.locator('.itilen:not(.cikiyor) [data-bas-sec="automation"]'), 1200) }, ['ek'], { ek: 'bas' });
A('E1B.sec.business', 'E1', 'başlangıç kartı › Business Mastery seç', { ch: cYeniAc, ph: pYeniAc, ce: s => tikla(s.p, s.p.locator('#rc-stream [data-rc-sec="business"]'), 1200), pe: s => tikla(s.p, s.p.locator('.itilen:not(.cikiyor) [data-bas-sec="business"]'), 1200) }, ['ek'], { ek: 'bas' });
A('E1B.degis', 'E1', 'ÇALIŞAN ROBOT › değiştir → ROBOT SEÇ, ipucu "Recla\'ya yaz..."', { ch: cBasSec, ph: pBasSec, ce: s => tikla(s.p, s.p.locator('#rc-stream [data-rc-robot-degis]'), 1200), pe: s => tikla(s.p, s.p.locator('.itilen:not(.cikiyor) .bas-degis'), 1200) }, ['ek'], { ek: 'bas' });
A('E1B.kural', 'E1', 'ÇALIŞAN ROBOT › Bu robotun kurallarını gör → kurallar kartta', { ch: cBasSec, ph: pBasSec, ce: s => tikla(s.p, s.p.locator('#rc-stream [data-rc-akt-kural]'), 2200), pe: s => tikla(s.p, s.p.locator('.itilen:not(.cikiyor) .bas-kural'), 2200) }, ['ek'], { ek: 'bas' });
A('E1B.kural.gizle', 'E1', 'ÇALIŞAN ROBOT › kuralları gizle', { ch: cKuralAc, ph: pKuralAc, ce: s => tikla(s.p, s.p.locator('#rc-stream [data-rc-akt-kural]'), 1200), pe: s => tikla(s.p, s.p.locator('.itilen:not(.cikiyor) .bas-kural'), 1200) }, ['ek'], { ek: 'bas' });
A('E1B.adim', 'E1', 'ÇALIŞAN ROBOT › §0 Taban metrikler → komut gider', { ch: cBasSec, ph: pBasSec, ce: s => tikla(s.p, s.p.locator('#rc-stream [data-rc-akt-adim="0"]'), 2600), pe: s => tikla(s.p, s.p.locator('.itilen:not(.cikiyor) [data-bas-adim="0"]'), 2600) }, ['ekran', 'giden', 'cevap'], {});
// tur 5 · doğrulayıcı A 6. tur: robot çalışırken başlangıç kartı (Yeni sohbet → seç → adım → değiştir): ipucu son yazanın (canlı rcRobotSec :4853-4855 meşgulken de yazar)
const cMesgulYeni = async s => { await c5(1500)(s); const gor = await s.p.evaluate(() => { const e = document.querySelector('#dz-side-new'); const r = e.getBoundingClientRect(); if (r.width < 1 || r.left < 0 || r.right > innerWidth) return false; const u = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return !!u && (u === e || e.contains(u)); });
  if (!gor) await tikla(s.p, s.p.locator('[aria-label="Menü"]:visible'), 700); await tikla(s.p, s.p.locator('#dz-side-new'), 1500); };
const pMesgulYeni = async s => { await p5(1500)(s); await tikla(s.p, s.p.locator('.itilen:not(.cikiyor) .nav .geri'), 900); await tikla(s.p, s.p.locator('[aria-label="Yeni iş"]:visible'), 1500); };
const cSecM = s => tikla(s.p, s.p.locator('#rc-stream [data-rc-sec="marketing"]'), 1200), pSecM = s => tikla(s.p, s.p.locator('.itilen:not(.cikiyor) [data-bas-sec="marketing"]'), 1200);
EK.basMesgul = { canli: async p => { const x = await EK.bas.canli(p); const v = await p.evaluate(() => (document.getElementById('composerInput') || {}).value || ''); return { ipucu: x.ipucu, kutu: v ? 'dolu' : 'boş', kart: /ÇALIŞAN ROBOT/.test(x.kart) ? 'çalışan robot' : /ROBOT SEÇ/.test(x.kart) ? 'robot seç' : '(yok)' }; },
  p: async p => { const x = await EK.bas.p(p); const v = await p.evaluate(() => { const u = [...document.querySelectorAll('.itilen:not(.cikiyor)')].filter(y => y.querySelector('.mesajlar')).pop(); const ta = u && u.querySelector('.yazim textarea'); return ta ? ta.value : ''; }); return { ipucu: x.ipucu, kutu: v ? 'dolu' : 'boş', kart: /ÇALIŞAN ROBOT/.test(x.kart) ? 'çalışan robot' : /ROBOT SEÇ/.test(x.kart) ? 'robot seç' : '(yok)' }; } };
// tur 5 · B 7. tur: HIZ çizelgesi satırlı hâl (hâl Y: 2 müşteri + 1 paket) · iki tarafta Strategic Marketing seçili ÇALIŞAN ROBOT kartı
const cHizAc = async s => { await acCanli(s); const gor = await s.p.evaluate(() => { const e = document.querySelector('#dz-side-new'); const r = e.getBoundingClientRect(); if (r.width < 1 || r.left < 0 || r.right > innerWidth) return false; const u = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return !!u && (u === e || e.contains(u)); });
  if (!gor) await tikla(s.p, s.p.locator('[aria-label="Menü"]:visible'), 700); await tikla(s.p, s.p.locator('#dz-side-new'), 1800); await tikla(s.p, s.p.locator('#rc-stream [data-rc-sec="marketing"]'), 2200); };
const pHizAc = async s => { await pKarsilaY(s); await tikla(s.p, s.p.locator('[aria-label="Yeni iş"]:visible'), 1800);
  if (await s.p.locator('.itilen:not(.cikiyor) .bas-degis').count()) await tikla(s.p, s.p.locator('.itilen:not(.cikiyor) .bas-degis'), 900); await tikla(s.p, s.p.locator('.itilen:not(.cikiyor) [data-bas-sec="marketing"]'), 1200); };
A('E1B.hiz', 'E1', 'ÇALIŞAN ROBOT › HIZ çizelgesi kayıttan (hâl Y: 2 müşteri · 1 paket)', { ch: cHizAc, ph: pHizAc, ce: bos, pe: bos }, ['ek'], { ek: 'bas', hal: 'Y' });
// 8. tur B: müşteri detayında "Mesaj ekle" (gelen) sonrası HIZ'da "Cevap geldi" (canlı :7447-7455 → zaman_cizelgesi in). Onay sonrası hâl (A) canlı kopyada ölçülemez: onay sunucuda
//   (approve-batch, index.ts :5956-5984) — kaynaktan, SONUC'ta ████.
A('E1B.hiz.cevap', 'E1', 'müşteri › Mesaj ekle "Fiyat nedir?" (gelen) → HIZ\'da Cevap geldi', { ch: async s => { await canliMusteri(s); await mesajEkle('in', 'Fiyat nedir?')(s); const c = s.p; await s.p.goto(UC + '/app').catch(() => {}); await s.p.waitForFunction(() => document.body.classList.contains('v2-girisli'), null, { timeout: 15000 }); await s.p.waitForTimeout(1500);
    const gor = await c.evaluate(() => { const e = document.querySelector('#dz-side-new'); const r = e.getBoundingClientRect(); if (r.width < 1 || r.left < 0 || r.right > innerWidth) return false; const u = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return !!u && (u === e || e.contains(u)); });
    if (!gor) await tikla(c, c.locator('[aria-label="Menü"]:visible'), 700); await tikla(c, c.locator('#dz-side-new'), 1800); await tikla(c, c.locator('#rc-stream [data-rc-sec="marketing"]'), 2200); },
  ph: async s => { await pMusteri(s); await mesajEkle('in', 'Fiyat nedir?')(s); await sekmeTik(s, 'Sohbet'); await tikla(s.p, s.p.locator('[aria-label="Yeni iş"]:visible'), 1800);
    if (await s.p.locator('.itilen:not(.cikiyor) .bas-degis').count()) await tikla(s.p, s.p.locator('.itilen:not(.cikiyor) .bas-degis'), 900); await tikla(s.p, s.p.locator('.itilen:not(.cikiyor) [data-bas-sec="marketing"]'), 1200); },
  ce: bos, pe: bos }, ['ek'], { ek: 'bas', lead: true });
// tur 5 · B 6. tur: kart yalnız akış boşken (canlı :5240-5244 "mesajVar" kaldırır). Mesajı olan sohbette kart yok: canlı girişli açılış · P #a-konusma (Sabah özeti)
A('E1B.dolu', 'E1', 'mesajı olan sohbette başlangıç kartı yok', { ch: acCanli, ph: pCevap, ce: bos, pe: bos }, ['ek'], { ek: 'basKart' });
EK.basKart = { canli: async p => ({ kart: (await EK.bas.canli(p)).kart === '(yok)' ? '(yok)' : 'var' }), p: async p => ({ kart: (await EK.bas.p(p)).kart === '(yok)' ? '(yok)' : 'var' }) };
EK.basIpucu = { canli: async p => ({ ipucu: (await EK.basMesgul.canli(p)).ipucu }), p: async p => ({ ipucu: (await EK.basMesgul.p(p)).ipucu }) };
A('E1B.mesgul.kart', 'E1', 'çalışırken Yeni sohbet → başlangıç kartı, ipucu "Recla\'ya yaz..."', { ch: cMesgulYeni, ph: pMesgulYeni, ce: bos, pe: bos }, ['ek'], { ek: 'basIpucu', ...E5O });
A('E1B.mesgul.sec', 'E1', 'çalışırken başlangıç kartı › robot seç → ipucu robot cümlesi', { ch: cMesgulYeni, ph: pMesgulYeni, ce: cSecM, pe: pSecM }, ['ek'], { ek: 'basIpucu', ...E5O });
// canlıda eski işin cevabı yeni akışa akınca kart kalkar (gerekçeli "Yeni sohbet" kusuru, E5.mesgul.yeni): çalışırken adım/değiştir canlıda zamanlamaya bağlı; ipucu iki adımda ölçülür
// ↑ ↓ geçmiş: gönderilen mesaj (kuyruğa giden değil) boş kutuda ↑ ile geri gelir; ↓ taslağa döner
const gC = keys => async s => { await acCanli(s); await cGonder(s, 'Merhaba'); await s.p.waitForTimeout(2500); await yazC(keys)(s); };
const gP = keys => async s => { await acP(s, 'a'); await s.p.fill('.ana-yazim textarea', 'Merhaba'); await s.p.press('.ana-yazim textarea', 'Enter'); await s.p.waitForTimeout(3500); await yazP(keys, pKutu)(s); };
A('E5.gecmis', 'E5', 'geçmiş · gönderdikten sonra boş kutuda ↑ → son mesaj', { ch: bos, ph: bos, ce: gC(['⌨ArrowUp']), pe: gP(['⌨ArrowUp']) }, ['ekran', 'ek'], { ek: 'palet', sse: 'kisa' });
A('E5.gecmis.asagi', 'E5', 'geçmiş · ↑ sonra ↓ → boş taslağa döner', { ch: bos, ph: bos, ce: gC(['⌨ArrowUp', '⌨ArrowDown']), pe: gP(['⌨ArrowUp', '⌨ArrowDown']) }, ['ekran', 'ek'], { ek: 'palet', sse: 'kisa' });
A('E5.gecmis.kuyruk', 'E5', 'geçmiş · kuyruğa giden mesaj geçmişe girmez (iş sürerken ↑ → yalnız gönderilen)', { ch: c5(1500, kuyruga('İkinci mesaj')), ph: p5(1500, kuyruga('İkinci mesaj')),
  ce: yazC(['⌨ArrowUp']), pe: yazP(['⌨ArrowUp'], pKutu) }, ['ekran', 'ek'], { ek: 'palet', ...E5O });

// ── farkların gerekçesi (fark bu tabloda yoksa gerekçesiz sayılır → çıkış 1) ──
// tur 5 · canlı kusuru: / ve @ seçici açıkken Enter İKİ dinleyiciye gider: önce :11514 (Enter → #composerSend.click → :11506 kutudaki "/le" ya da "Selam @"
//   sohbete gider, kutu boşalır), sonra :16974 (seçici: komut metni / ad kutuya yazılır). Seçicinin amacı (:16985-16987 Enter → slashSelect · :16979 mentionSelect)
//   yalnız seçmek; P yalnız seçer, yarım komutu sohbete göndermez. Gerekçe yalnız bu desende geçer: canlı sohbete geçmiş, P ana ekranda; kutuda aynı seçim.
const G_ENTER2 = 'Canlı kusuru (iki dinleyici): seçici açıkken Enter canlıda önce :11514 → #composerSend.click → :11506 ile kutudaki yarım metni ("/le", "Selam @") sohbete gönderir, sonra :16974 seçiciyle seçilen komutu/adı kutuya yazar. P yalnız seçer (seçicinin işi :16985-16987 · :16979); yarım metin gitmez. Kutudaki seçim iki tarafta aynı.';
const G_ENTER_EKRAN = (w, c, p) => c === 'sohbet' && p === 'ana ekran' ? G_ENTER2 : null;
const G_ENTER_EK = (w, c, p) => { try { const C = JSON.parse(c), P = JSON.parse(p); return C.palet === P.palet && (C.yazi === P.yazi || P.yazi.endsWith(C.yazi) && /^Selam /.test(P.yazi) && /^"/.test(C.yazi)) ? G_ENTER2 + ' @ seçicide canlı :16942-16945 "önce" kısmını gönderilip boşalmış kutudan alır (P: "Selam " kalır).' : null; } catch (e) { return null; } };
// anahtar: adım kimliği + ':' + alan · değer: gerekçe (metin) ya da (genişlik, canlı, P) → gerekçe | null: işlev yalnız beklenen desende gerekçe verir,
// başka bir değer gelirse fark gerekçesiz sayılır (gerekçe tablosu farkı örtmesin diye).
const js = v => { try { return JSON.parse(v); } catch { return null; } };
const dz = v => Object.values(js(v) || {});  // alanNorm dizileri {"0": …} nesnesine çevirir
// A grubu (2 Eki · ara denetim + bağımsız denetim bulgu 8 · 11): P'nin canlıdan bilerek ayrıldığı sözler. Canlı değer bu dönüşümlerle çevrilince P'ye
// BİREBİR eşitse gerekçeli; başka her fark yine gerekçesiz (desen kapılı). Kural 12: sahte canlılık yok · bulgu 8: kuyruk sözü davranışla aynı.
const A_KURAL = [
  [/RECLA BİTİNCE İŞLENİR/g, 'İŞ BİTİNCE “SIRADAKİNİ GÖNDER” İLE GİDER', 'bulgu 8: canlı kuyruk "Recla bitince işlenir" der ama kendiliğinden göndermez; P sözü davranışla aynı'],
  [/Recla bitince işlenir/g, 'iş bitince “Sıradakini gönder” ile gider', 'bulgu 8: kuyruk sözü davranışla aynı'],
  [/⟨evre⟩…/g, 'Düşünüyor…', 'bulgu 11 (kural 12): canlı evre adı olay olmadan 4 sn\'de bir sabit listeden döner; P\'de evre yalnız olayla değişir ("Düşünüyor…" · araç adı)'],
  [/ · N token/g, '', 'bulgu 11 (kural 12): canlı token sayısı metin uzunluğundan türetilir; P gerçek sayaç olmadan token yazmaz'],
  [/Plan hazır/g, 'Tamamlandı', 'bulgu 11: canlı her işte "Plan hazır" der (aday aramada da); P işin adını uydurmaz'],
  [/Çevrimiçi/g, 'Boşta', 'bulgu 11 (kural 12): canlı başlık hep "Çevrimiçi"; P iş yokken "Boşta"'],
  [/Şu an bu robot çalışıyor/g, 'Seçili robot', 'bulgu 11: canlı seçili robota hep "çalışıyor" der; P iş yokken "seçili"'],
  [/ çalışıyor\. Ne sormak istersin\?/g, ' seçili. Ne sormak istersin?', 'bulgu 11: robot ipucu "çalışıyor" yerine "seçili"'],
];
function A_DONUSUM(c, p) {
  let x = String(c), neden = new Set();
  for (const [d, y, g] of A_KURAL) { const z = x.replace(d, y); if (z !== x) { neden.add(g); x = z; } }
  // bulgu 8: iş sürerken kutuda yazı varken Gönder açık (canlıda kapalı, yazı yalnız Enter ile kuyruğa giriyordu)
  try { const P = JSON.parse(p), C = JSON.parse(x); if (P && C && P.gonder === 'açık' && C.gonder === 'kapalı' && P.yazi) { C.gonder = 'açık'; x = JSON.stringify(C); neden.add('bulgu 8: iş sürerken yazı varken Gönder açık, dokununca kuyruğa atar (canlıda kapalı, yalnız Enter)'); } } catch (e) {}
  { const z = pk(x); if (z !== x) { neden.add('F5: "müşteri" yerine ders kelimesi (aday · iş ortağı · alıcı; AD-TABLOSU-SONUC, tools/kur/f5_kelime.json)'); x = z; } }
  return neden.size && x === String(p) ? 'A grubu (2 Eki): ' + [...neden].join(' · ') : undefined;
}
// Bilinçli metin katmanı (2 Eki): P'de görüntü metni kaynağından şu kurallarla değişti. Fark yalnız bu kurallarla kapanıyorsa gerekçelidir; her kural kaynağıyla.
const KATMAN_KURAL = [
  [/§(\d+)-§(\d+)/g, 'Bölüm $1-$2', 'gizlilik: § görüntüde "Bölüm N" (tools/kur/gizlilik.py METIN kuralı)'],
  [/§(\d+)/g, 'Bölüm $1', 'gizlilik: § görüntüde "Bölüm N" (tools/kur/gizlilik.py METIN kuralı)'],
  [/Prototip \/ araç/g, 'Teknik katman', 'bölüm adı motordan: ai-automation §13 TEKNİK KATMAN (kur_tek_app.son_donusum)'],
  [/(^|[^\p{L}])(?:[Mm]üşt|[Aa]lıc|[Aa]day|[İi]ş ortağ)\p{L}*/gu, '$1◇', 'F5: "müşteri" yerine aday · alıcı · iş ortağı (tools/kur/f5_kelime.json · f5_kurallar.json)'],
  [/(^|[^\p{L}])(?:MÜŞT|ALIC|ADAY|İŞ ORTAĞ)\p{Lu}*/gu, '$1◇', 'F5: "müşteri" yerine aday · alıcı · iş ortağı (tools/kur/f5_kelime.json · f5_kurallar.json)'],
  [/◇ ◇/g, '◇', 'F5: "İlk müşteri adaylarını bul" → "İlk adayları bul" (f5_kelime.json ozel)'],
  [/ Ödülü: [^"]*/g, '', 'madde 10 · K867 küçük iş + ödülü: her başlangıç adımında "Ödülü: …" (kur_tek_app e_menu)'],
  [/ çalışıyor\. Ne sormak istersin\?/g, ' seçili. Ne sormak istersin?', 'bulgu 11: robot ipucu "çalışıyor" yerine "seçili" (2caf0f73)'],
  [/"kutu":"dolu"/g, '"kutu":"boş"', 'bulgu 3 (bağımsız denetim 1 Eki): P yazma kutusunu boş açar, canlı ilk arama komutuyla doldurur'],
  [/veritabanından kopya · [^§]*?görüntüde düz Türkçeye çevrildi/g, 'veritabanı', 'F5 Kurallar (d04d3da0): Kurallar görüntüsü kopya notu ve "kelimeler düz Türkçeye çevrildi" açıklaması taşır'],
  [/(Taslak onaya düştü) \d+ taslak/g, '$1', 'bulgu 10 (2caf0f73): HIZ satırında taslak alt metni (N taslak)'],
  [/,"1":"Yeni segment ara: [^"]*","2":"Görsel at: [^"]*"/g, '', 'B39 (d16637ca · test/app-canlilik-menu): kendiliğinden dönen ipucu zamanlayıcısı kalktı, P yalnız ilk ipucunu gösterir'],
  [/RECLA BİTİNCE İŞLENİR/g, 'İŞ BİTİNCE “SIRADAKİNİ GÖNDER” İLE GİDER', 'bulgu 8 (2caf0f73): meşgulken Gönder kuyruğa atar, kuyruk sözü davranışla aynı'],
];
// "…" ile kesilmiş alanlar: uzayan metin kesmeyi öne çeker; kesik parçada kısa olan uzunun başıysa aynı sayılır
const KESIK_ESIT = (a, b) => { const A = a.split('…'), B = b.split('…'); if (A.length !== B.length) return false;
  return A.every((x, i) => { if (i === A.length - 1) return x === B[i]; const y = B[i]; return x.length <= y.length ? y.startsWith(x) : x.startsWith(y); }); };
function KATMAN(c, p) {
  const neden = new Set(), uygula = (t, kayit) => { let x = String(t); for (const [d, y, g] of KATMAN_KURAL) { const z = x.replace(d, y); if (z !== x) { if (kayit) neden.add(g); x = z; } } return x; };
  const C = uygula(c, true).toLocaleUpperCase('tr'), P = uygula(p, true).toLocaleUpperCase('tr');
  // ölçer uzun alanı sabit uzunlukta keser (ham iki değer aynı uzunlukta): kesilen alanda kısa olan uzunun başıysa aynı sayılır
  const alanEsit = () => { try { const a = JSON.parse(c), b = JSON.parse(p); if (!a || !b || typeof a !== 'object' || Object.keys(a).join() !== Object.keys(b).join()) return false;
    return Object.keys(a).every(k => { const x = uygula(a[k], true).toLocaleUpperCase('tr'), y = uygula(b[k], true).toLocaleUpperCase('tr'); if (x === y) return true;
      if (typeof a[k] !== 'string' || a[k].length !== b[k].length) return false; return x.length <= y.length ? y.startsWith(x) : x.startsWith(y); }); } catch (e) { return false; } };
  return neden.size && (C === P || KESIK_ESIT(C, P) || alanEsit()) ? 'Metin katmanı (2 Eki): ' + [...neden].join(' · ') : undefined;
}
const GEREKCE = {
  // B62 (şef 3 Eki, sahte canlılık kuralı): toplu onayın bildirimi. İkisi de kendi gerçek durumunu söyler: canlı onayı sunucuya yazar ve
  //   gönderilen paket sayısını basar ("N mesaj kanala gitti"; ölçülen kayıtta 0). P test modunda (varsayılan açık; tools/kur/tek_app.src.js:620
  //   "test modu açıkken 'test modunda gitmedi'", SSS "test modu açıkken onaylasan da gerçek alıcıya gitmez") gerçek alıcıya hiçbir şey göndermez
  //   ve bunu söyler; "kanala gitti" demesi sahte canlılık olurdu. Test modu kapalıyken P de canlının sözünü basar (":642" ikinci dal).
  'E1M.Y.toplu:bildirim': (w, c, p) => /^\d+ mesaj kanala gitti$/.test(String(c).trim()) && /\d+ taslak onaylandı · test modunda gitmedi/.test(String(p)) ? 'Toplu onay bildirimi: canlı gönderilen paket sayısını basar ("N mesaj kanala gitti"), P test modunda gerçek alıcıya göndermez ve bunu yazar ("N taslak onaylandı · test modunda gitmedi"; tools/kur/tek_app.src.js:620-642, SSS "test modu açıkken onaylasan da gerçek alıcıya gitmez"). Test modu kapalıyken P aynı sözü basar. Sahte canlılık kuralı: P "kanala gitti" diyemez.' : null,
  'E5.slash.enter:ekran': G_ENTER_EKRAN, 'E5.slash.ok:ekran': G_ENTER_EKRAN, 'E5.mention.enter:ekran': G_ENTER_EKRAN, 'E5.mention.ok:ekran': G_ENTER_EKRAN,
  'E5.slash.enter:ek': G_ENTER_EK, 'E5.slash.ok:ek': G_ENTER_EK, 'E5.mention.enter:ek': G_ENTER_EK, 'E5.mention.ok:ek': G_ENTER_EK,
  'E1.1:ek': 'Karşılama cümlesi: canlı "Yusuf, bugün ne yapalım?" (iş adı yok: main\'de .rc-welcome__hi{display:none} "Selam tek yerde", app/index.html:18110). P "Yusuf, CryptoHighway için bugün ne yapalım?": görevde korunacak karşılama bu cümle (SONUC S14 korunanlar) ve S14 (kullanıcı 28 Eyl 07:03, iş adı her ekranda). P geri alınmadı.',
  'E1.3:giden': 'Aynı kural, farklı veri: canlı "<hedef kitlenin kısa adı> segmentinde 10 yeni lead ara", kısa ad boşsa "Yeni lead ara" (app/index.html:12430 split("·")[0] · :12451). Canlıda hedef kitle boşken ana ekran hiç açılmıyor ("Üç satır, sonra arıyorum" formu, ölçüldü), bu yüzden canlı kopyada dolu. P\'deki CryptoHighway kaydında hedef kitle yok (C akışında "Kime" satırı kayıtta yok); uydurulmadı. P aynı kuralla (icpKisa) "Yeni lead ara" gönderir; canlı kısa adı boş hâlde de aynısını gönderir (E1.3.kural, ölçüldü).',
  // ── deneme 2 ──
  'E1.dene.2:yazi': 'Aynı kural, farklı veri (E1.3 ile aynı): canlı "<hedef kitlenin kısa adı> segmentinde 10 yeni lead ara" (:12821), P kaydında hedef kitle yok → "Yeni lead ara". Canlı kısa adı boş hâlde de "Yeni lead ara" yazar (E1.dene.2.kural, ölçüldü).',
  'E1.durum.Mail:ekran': (w, c, p) => /^kart: ?Ayarlar$/.test(c) && p === 'sayfa:Ayarlar' ? 'Açılan ekran aynı: Ayarlar. Canlı Ayarlar\'ı alt kart (sheet) olarak açar, P aynı adlı sayfayı iter (P4 gezinme dili, S3 Claude iPhone). P Ayarlar\'ında Kanallar › Mail satırı Gmail bağlantısına (Araçlar) götürür; canlıda mail kanalı Ayarlar kartının içinde.' : null,
  'E1.gor.selam:ek': (w, c, p) => w >= 960 && c === 'görünür' && p === 'örtülü' ? 'P /app masaüstünde telefon çerçevesinde (S3 Claude iPhone; 1280×812\'de ekran 536 px): üst çubuk 110 + yazma kutusu 322 px (PB v2: sistem seç S4 28 Eyl 22:34 · Kaynak izi 17:14) → içerik alanı 104 px; 40 px karşılama cümlesi (S3 ölçeği 375: 30 · 1280: 40) açılışta kutunun altında kalır. Cümle metni aynı ve bir kaydırmada görünür (E1.ulas); 375\'te açılışta görünür (ölçüldü). Çerçeve, başlık ölçeği ve yazma kutusu başka S maddelerinin kararı, bu maddede değiştirilmedi.' : null,
  'E1.gor.baslangic:ek': (w, c, p) => dz(c).length === 3 && dz(c).every(x => x === 'görünür') && dz(p).length === 3 && dz(p).every(x => x === 'görünür' || x === 'örtülü' || x === 'ekran dışı') && dz(p).some(x => x !== 'görünür') ? 'Sıra canlıyla aynı (karşılama → test bandı → Başlangıç adımları → Durum → Şunu dene), ama P\'de üstte yalnız prototipte olan katmanlar var: prototip şeridi + Recla Beyni bandı (S5) + renk anahtarı (S11-2, kural 6) 375\'te 227 px, iş bandı (S14 "iş adı her ekranda") 63 px, 1280\'de telefon çerçevesi (E1.gor.selam). Üç adım açılışta yazma kutusunun altında; bir kaydırmada görünür ve basılır (E1.ulas · E1.3 · E1.4 · E1.5, ölçüldü).' : null,
  'E1.gor.durum:ek': (w, c, p) => dz(c).length === 2 && dz(p).length === 2 && dz(p).every(x => x === 'ekran dışı' || x === 'örtülü') ? `Durum çipleri açılışta canlıda "${dz(c)[0]}" (${dz(c)[0] === 'görünür' ? 'ilk ekranda' : 'yazma kutusunun arkasında'}), P\'de "${dz(p)[0]}": P\'de sıra aynı ama üstteki prototip katmanları (E1.gor.baslangic) yüzünden aşağıda. İki tarafta da bir kaydırmada görünür ve basılır (E1.ulas · E1.durum.*, ölçüldü).` : null,
  'E3.kapat:ekran': (w, c, p) => c === 'ana ekran' && p === 'sayfa:Robot' ? 'Kart kapanınca açıldığı yere döner: canlıda bu tam ekran robot kartının (rcRobotAc) görünür bir düğmesi yok (robot düğmeleri gizli çekmecede, 0×0; ölçümde canlının kendi rcRobotAc işleviyle ana ekrandan açıldı); P\'de kart Robot sayfasındaki satırdan açılır (S4 28 Eyl 06:47 "Robot … seçili robot yazacak"). Canlıda robot SEÇİMİ ve adımlar ayrıca "+ Yeni sohbet" sonrası akıştaki başlangıç kartından yapılır (tur 5 doğrulayıcı B; P\'de aynı kart, E1B.*).' : null,
  'E4.kalici.satir:ek': (w, c, p) => { const d = t => (String(t).replace(lead.business_name, '').match(/yeni|kuyruk|ulaşıldı|cevap geldi|görüşüyor|randevu|kazanıldı|kayıp/) || [])[0]; return d(c) && d(c) === d(p) ? `Satırdaki durum aynı ("${d(c)}", E4.kalici.liste). Satır biçimi farklı: canlı "#kısa kimlik · ad · skor · durum · ilçe · iletişim · son hareket", P "harf · ad · durum · tür · ilçe · aşama çizgisi" (P4 liste tasarımı, S3). P kaydında skor, iletişim ve son hareket zamanı yok (örnek aday), uydurulmadı.` : null; },
  'E4.gor.randevu:ek': (w, c, p) => w >= 960 && c === 'görünür' && p === 'örtülü' ? 'P telefon çerçevesinde (1280×812\'de içerik alanı 341 px): Durum grubu başlığın hemen altında (canlı sırası) ama sekiz çip iki sıra; "randevu" ikinci sırada, sekme çubuğunun arkasında. İlk sıra açılışta görünür (E4.gor.ac); ikinci sıra bir kaydırmada. 375\'te ikisi de açılışta görünür (ölçüldü).' : null,
  'E4.yukle:ek': (w, c, p) => (js(c) || {}).secili === 'randevu' && (js(p) || {}).secili === 'yeni' ? 'P veritabanına bağlı değil: durum işin kaydına (sayfa belleği) yazılır; aynı oturumda liste ve yeniden açılan detay aynı kayıttan okur (E4.kalici.*, ölçüldü). Sayfa yeniden yüklenince P\'nin bütün kaydı (onay · sohbet · müşteri) örnek hâline döner; canlı veritabanına yazdığı için durum kalır. Prototipte kalıcı kayıt yok (hesap · veritabanı yok).' : null,
  'E1.5:ekran': 'Gmail bağlama: canlı sayfadan çıkıp Google izin akışına gider (Supabase auth/v1/authorize; ölçümde istek yerelde karşılandı, Google\'a gidilmedi). Prototipte hesap/izin akışı yok (güvenlik kuralı: hesap açma ve OAuth izni yok); P aynı dokunuşta Araçlar sayfasını açar (Gmail · Göndermek için bağla).',
  'E1.8:ekran': '+ düğmesi: canlı doğrudan görsel seçme penceresi açar (yalnız görsel, en çok 4). P yazma kutusu PB v2 (S3 "claude iphone gibi" 28 Eyl 22:32 · S4 select system 22:34): + "Bağlam ekle" kartını açar, kartta Dosya ve Kamera var. Seçim penceresi bir dokunuş sonra.',
  'E1.8:dosya': 'Aynı sebep (E1.8): canlıda seçme penceresi ilk dokunuşta, P\'de Bağlam ekle kartındaki Dosya satırında.',
  'E1.9:ekran': 'Mikrofon: canlı tarayıcının konuşma tanımasını yerinde başlatır; P (PB v2, S3) "Sesle yaz" kartını açar. Prototipte ses kaydı yok (izin istemez).',
  'E1.9:bildirim': 'Aynı sebep (E1.9).',
  // tur 5: meşgulken müşteri detayından gönderim, canlıda aynı kusurla (kart kalkar, body.rc-page-active kalır, akış gizli); kuyruk yine dolar (ek alanında aynı)
  'E5.mesgul.sor:ekran': (w, c, p) => /^boş/.test(c) && p === 'sohbet' ? 'Canlı kusuru (E4.sor.email ile aynı): kart kalkar (sheet.remove() :7285) ama body.rc-page-active kalır, akış gizli; mesaj yine kuyruğa girer (ek alanı iki tarafta aynı). P kuyruğu gösteren çalışan sohbete döner.' : null,
  'E4.sor.email:ekran': 'Canlı kusuru: "Recla\'ya sor" çipi detay sayfasını kaldırır ama body.rc-page-active kalır (sheet.remove(), app/index.html:7285), sohbet gizli ve ekran boş kalır; istem yine gider. P canlının amacını yapar (aynı dinleyicide showScreen("home") :7286 ve kutudan gönderim :7287-7292): sohbet açılır. Canlının kusuru P\'ye kopyalanmadı. (tur 5 doğrulayıcı A: satır numaraları düzeltildi.)',
};
for (const k of ['research', 'angle', 'risk', 'reply', 'followup', 'close', 'postmortem', 'mail']) GEREKCE[`E4.sor.${k}:ekran`] = GEREKCE['E4.sor.email:ekran'];
GEREKCE['E4.kalici.sor:ekran'] = GEREKCE['E4.sor.email:ekran'];
// tur 5 · başlangıç kartı: (1) kurallar kaynağı etiketi (E3 ile aynı: KAYNAK_ETIKET); (2) ipucu: canlıda tek kutu ilk arama komutuyla dolu (rcIlkAramayiKur) → ipucu görünmez
//   ve dönüş durur (:15169 rotatePlaceholder kutu doluyken çıkar); P'de sohbetin kutusu ayrı ve boş, dönüş çalışır. Gerekçe yalnız kart metni (etiket dışı) aynı ve iki tarafta
//   ilk arama komutu kutuda duruyorken (kutu: dolu) geçer.
const G_BAS_IPUCU = (w, c, p) => { try { const C = JSON.parse(c), P = JSON.parse(p); if (C.kutu !== 'dolu' || !['dolu', 'boş'].includes(P.kutu) || KAYNAK_ETIKET(C.kart) !== KAYNAK_ETIKET(P.kart)) return null;
  const ipFark = C.ipucu !== P.ipucu, etiket = C.kart !== P.kart, bos = P.kutu === 'boş';  // bos: denetim bulgu 3 (2 Eki) — P'de ilk arama komutu kutuya yazılmaz (G_BOS_KUTU)
  return [etiket && KURAL_AYNI, bos && G_BOS_KUTU, ipFark && 'İpucu farkı görünmez: canlıda tek yazma kutusu ilk arama komutuyla dolu (rcIlkAramayiKur), ipucu yalnız kutu boşken görünür ve dönüş kutu doluyken durur (:15169); P\'de sohbetin kutusu ayrı ve boş açılır (komut ana ekran kutusunda), ipucusu döner. Kutudaki komut iki tarafta yerinde (kutu: dolu).'].filter(Boolean).join(' · ') || null; } catch (e) { return null; } };
for (const id of ['E1B.kart', 'E1B.sec', 'E1B.sec.automation', 'E1B.sec.business', 'E1B.degis', 'E1B.kural', 'E1B.kural.gizle', 'E1B.hiz', 'E1B.hiz.cevap']) {
  const robot = /automation/.test(id) ? 'automation' : /business/.test(id) ? 'business' : 'marketing';
  // F5: kart metni (robot tanımı + açık kurallar) canlıda eşlenip karşılaştırılır (robot tanımı pk, kurallar karar tablosu)
  GEREKCE[id + ':ek'] = (w, c, p) => G_BAS_IPUCU(w, c, p) || (() => { try { const C = JSON.parse(c); C.kart = kuralEsle(C.kart, robot); const P = JSON.parse(p); P.kart = KAYNAK_ETIKET(P.kart);
    // bulgu 10 (A grubu, 2 Eki): HIZ çizelgesinde "Taslak onaya düştü" satırı paketteki taslak sayısını kayıttan yazar ("N taslak")
    const hiz = /Taslak onaya düştü \d+ taslak/.test(P.kart); P.kart = P.kart.replace(/(Taslak onaya düştü) \d+ taslak/g, '$1');
    const g = G_BAS_IPUCU(w, JSON.stringify(C), JSON.stringify(P)); return g ? g + KURAL_F5 + (hiz ? ' Bulgu 10 (A grubu): HIZ\'da taslak satırı paketin taslak sayısını kayıttan yazar.' : '') : null; } catch (e) { return null; } })();
}
// tur 5 · A 5. tur: canlı kusuru (veri kaybı), kopyalanmadı: istem kutunun üstüne yazılır, gönderilince/kuyruğa girince kutu boşalır; aynı kalıp recla-reply :7303 · recla-first :7362 ·
//   ↩ Yanıtla :8510 · tavsiye aktar :7213 · robot kartı adımı :5545 · başlangıç kartı adımı :5380 · başlangıç adımları :12455/:12463. Gerekçe yalnız bu desende: canlı kutu boş, P'de yarım yazı aynen.
// Bağımsız denetim 1 Eki bulgu 9 (2 Eki): @ listesinde canlı ham İngilizce durum (leads.status: discovered…) yerine Türkçe durum adı (LEAD_ETIKET);
// kutuda iç kimlik yerine @Ad, gönderilen metin canlıyla aynı ('"Ad" (id …)', useYazimEk.acik). Desen kapılı: yalnız bu dönüşüm tutarsa gerekçeli.
const DURUM_TR = {discovered: 'yeni', queued: 'kuyrukta', reached: 'ulaşıldı', replied: 'cevap', in_conversation: 'görüşülüyor', booked: 'randevu', won: 'kazanıldı', lost: 'kayıp'};
const G_DURUM_TR = (w, c, p) => { try { const C = JSON.parse(c), P = JSON.parse(p); if (!Array.isArray(C.palet) || C.yazi !== P.yazi) return null;
  const tr = C.palet.map(x => x.replace(/ · (discovered|queued|reached|replied|in_conversation|booked|won|lost)( \[seçili\])?$/, (m, d, s) => ' · ' + DURUM_TR[d] + (s || '')));
  return JSON.stringify(tr) === JSON.stringify(P.palet) ? 'Bağımsız denetim 1 Eki bulgu 9: canlı @ listesinde ham İngilizce durum yazar (leads.status, "discovered"); P aynı durumu Türkçe adıyla yazar (LEAD_ETIKET: yeni · ulaşıldı · cevap …). Liste, sıra ve seçili satır aynı.' : null; } catch (e) { return null; } };
const G_ANIS = (w, c, p) => { try { const C = JSON.parse(c), P = JSON.parse(p); const m = /^"(.+)" \(id ⟨kimlik⟩\)$/.exec(String(C.yazi || '').trim());
  return m && C.palet === P.palet && String(P.yazi || '').trim() === '@' + m[1] ? 'Bağımsız denetim 1 Eki bulgu 9: canlı @ seçiminde kutuya iç kimliği basar ("Ad" (id …)); P kutuda yalnız @Ad gösterir, gönderirken aynı metni kurar ("Ad" (id …), useYazimEk.acik), robot kaydı yine kimlikle bulur.' : null; } catch (e) { return null; } };
['E5.mention', 'E5.mention.buyuk', 'E5.mention.enter', 'E5.mention.esc', 'E5.mention.suz'].forEach(k => { GEREKCE[k + ':ek'] = G_DURUM_TR; });
['E5.mention.ok', 'E5.mention.tik'].forEach(k => { GEREKCE[k + ':ek'] = G_ANIS; });
// Bağımsız denetim 1 Eki bulgu 3 (2 Eki): P'de yazma kutusu boş açılır (ilk arama komutu kutuya yazılmaz; ortasına yazınca karışık mesaj gidiyordu).
// Kural eşitliği hâlâ sınanır: canlının kendi rcIlkAramayiKur'u P kaydının verisiyle P'nin kuracağı komutu birebir verir (E1.0.kural, desen kapılı).
const ILK_P = 'App Store strateji oyunu. Bu işi alabilecek 20 yeni lead ara.';
const G_BOS_KUTU = 'Bağımsız denetim 1 Eki bulgu 3: P yazma kutusunu boş açar (canlı rcIlkAramayiKur kutuyu ilk arama komutuyla doldurur; kutunun ortasına yazınca "…oyKadıköy\'deki…" gibi karışık mesaj gidiyordu). Boş kutuda Gönder kapalı; canlı ön doldurulmuş komutu gönderir, P göndermez.';
GEREKCE['E1.0:yazi'] = (w, c, p) => p === '(boş)' && /20 yeni lead ara/.test(c) ? G_BOS_KUTU : null;
GEREKCE['E1.0.kural:ek'] = (w, c, p) => c === ILK_P && p === '' ? G_BOS_KUTU + ' Kural aynı: canlının fonksiyonu P verisiyle "' + ILK_P + '" kurar.' : null;
GEREKCE['E1.s:ekran'] = (w, c, p) => c === 'sohbet' && p === 'ana ekran' ? G_BOS_KUTU : null;
GEREKCE['E1.s:giden'] = (w, c, p) => /20 yeni lead ara/.test(c) && /^\(yok\)$|^$/.test(p) ? G_BOS_KUTU : null;
GEREKCE['E1.s:cevap'] = (w, c, p) => /robot cevabı geldi/.test(c) && !/robot cevabı geldi/.test(p) ? G_BOS_KUTU : null;
GEREKCE['E5.taslak.mesgul:ek'] = GEREKCE['E5.taslak.bos:ek'] = (w, c, p) => c === '{"kutu":""}' && p === '{"kutu":"taslak notum"}' ? 'Canlı kusuru (veri kaybı), kopyalanmadı: "Recla\'ya sor" ve benzerleri istemi yazma kutusunun ÜSTÜNE yazıp gönderir (:7287-7292; kuyrukta :16472, gönderimde :16548 kutu boşalır), kullanıcının yarım yazısı silinir. Aynı kalıp: recla-reply :7303 · recla-first :7362 · ↩ Yanıtla :8510 · tavsiye aktar :7213 · robot kartı adımı :5545 · başlangıç kartı adımı :5380 · başlangıç adımları :12455/:12463. P\'de istem ayrı yoldan gider, yarım yazı ana ekran kutusunda kalır.' : null;
GEREKCE['E5.mesgul.yeni:ekran'] = (w, c, p) => c === 'ana ekran' && p === 'sohbet' ? 'Aynı yol (E5.mesgul.yeni:ek): canlıda Yeni sohbet ana ekrana döner, akışta kullanıcı balonu kalmaz (imza "ana ekran"); P\'de Yeni iş robotun karşılama cümlesiyle yeni bir sohbet açar (imza "sohbet"). Canlıda P\'nin bu ekranının karşılığı karşılama ekranı.' : null;
GEREKCE['E5.mesgul.yeni:ek'] = (w, c, p) => { try { const C = JSON.parse(c), P = JSON.parse(p); return /^Haritada ve yorumlarda/.test(C.son) && (P.son === '(yok)' || /yeni bir sohbet/.test(P.son)) ? 'Canlı kusuru (kopyalanmadı): canlıda "Yeni sohbet" (:17696-17702) iş sürerken akışı siler ama isteğe dokunmaz; panel ve İptal kaybolur, eski işin cevabı yeni sohbete akar, ana ekran yüklenince ipucu "Recla\'ya yaz..." (:3911). İpucu da farklı kalır: canlıda tek kutu ilk arama komutuyla dolu olduğu için iş bitince dönüş atlanır (:15169), "Recla\'ya yaz..." kalır; P\'de yeni sohbetin kutusu boş, dönüş baştan başlar. P\'de yeni iş boş bir sohbet açar (başlangıç kartı), süren işin cevabı ve paneli kendi sohbetinde kalır (E5.geri ile o sohbete dönülür). Yan menü kabuk (G_KABUK).' : null; } catch (e) { return null; } };
GEREKCE['E5.mesgul.sor.arastir:ekran'] = GEREKCE['E5.mesgul.sor:ekran']; GEREKCE['E5.mesgul.ilkmesaj:ekran'] = (w, c, p) => /^boş/.test(c) && p === 'sohbet' ? 'Canlı kusuru (E4.sor.email ile aynı aile): "Recla ilk mesajı atsın" da kartı kaldırır, body.rc-page-active kalır, akış gizli; mesaj kuyruğa girer (ek alanı iki tarafta aynı). P çalışan sohbete döner.' : null;
GEREKCE['E1.durum.Test:ekran'] = GEREKCE['E1.durum.Mail:ekran'];
// ── deneme 3 ──
GEREKCE['E4.ilkmesaj:ekran'] = (w, c, p) => /^boş/.test(c) && p === 'sohbet' ? 'Canlı kusuru (E4.sor ile aynı kod yolu, :7358-7370): "Recla ilk mesajı atsın" detay kartını kaldırır ama body.rc-page-active kalır; sohbet gizli, ekran boş; istem yine gider ve robot cevap verir. P canlının amacını yapar: sohbet açılır. Kusur P\'ye kopyalanmadı.' : null;
for (const k of ['E3.kapat.automation', 'E3.kapat.business']) GEREKCE[k + ':ekran'] = GEREKCE['E3.kapat:ekran'];
// ── deneme 4 ──
const CANLI_BOS = 'Canlı kusuru (E4.sor ile aynı kod yolu: sheet.remove() + showScreen("home"), body.rc-page-active kalır): detay kartı kalkar, sohbet gizli, ekran boş; istem yine gider ve robot cevap verir. P canlının amacını yapar: sohbet açılır. Kusur P\'ye kopyalanmadı.';
for (const k of ['E4.cevaponer', 'E4.tavsiye.aktar']) GEREKCE[k + ':ekran'] = (w, c, p) => /^boş/.test(c) && p === 'sohbet' ? CANLI_BOS : null;
const OLU = ad => `Canlı kusuru: müşteri detayındaki ${ad} düğmesinin dinleyicisi yok (dinleyiciler yalnız Onay kuyruğunun renderQueue'sunda, app/index.html:8491-8532; renderLeadDetail bu düğmeyi basar ama bağlamaz): dokunuş sonuçsuz (ölçüldü). P canlının kuyruk dinleyicisindeki işi yapar (metin birebir); ölü düğme P'ye kopyalanmadı.`;
GEREKCE['E4.yanitla:ekran'] = (w, c, p) => /^kart:/.test(c) && p === 'sohbet' ? OLU('↩ Yanıtla') : null;
GEREKCE['E4.yanitla:form'] = (w, c, p) => c === '(yok)' && /formu açıldı ×1/.test(p) ? OLU('↩ Yanıtla') + ' P\'de istem gittiği için (yazma niyetli) önce satış bilgisi formu açılır; canlıda düğme ölü olduğu için istem de form da yok.' : null;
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
GEREKCE['E1M.Y.toplu:bildirim'] = (w, c, p) => /^\d+ mesaj kanala gitti$/.test(c) && p.replace(/seri \d+ gün$|seri \d+ gün(?= \|)/, 'seri 4 gün oldu') === 'Günlük hedef tamam · seri 4 gün oldu | ' + HAL.Y.msgs.length + ' taslak onaylandı · test modunda gitmedi' ? `Soru aynı; evet deyince canlı bekleyen paketleri sunucuda kanala gönderir (POST claude-proxy/approve-batch, app/index.html:13426-13473; ölçümde istek yerelde karşılandı, sunucu cevabı boş olduğu için bildirim "${c}"). P'de hesap ve kanal yok, test modu açık (Onay: "Onayladıkların gerçek alıcıya gitmez"): bekleyen ${HAL.Y.msgs.length} taslak onaylanır, gönderilmez; bildirim tek taslak onayındaki sözle ("test modunda gitmedi"). Ondan önceki "Günlük hedef tamam" bildirimi P4'ün günlük hedef kartından (yalnız P'de; tek tek onaylayınca da çıkar).` : null;
const TOPLU_GOR_G = (w, c, p) => { const [cg, ct] = c.split(' · '), [pg, pt] = p.split(' · '); return cg === 'görünür' && /^(örtülü|kısmen örtülü|ekran dışı)$/.test(pg) && ct === pt && /^Onayla & gönder \(\d+\)$/.test(ct) ? `Düğme, yazısı ve sayısı aynı. Yeri farklı: canlıda düğme ekrana sabit, yazma kutusunun sağ üstünde yüzer ve kutudaki yazının üstüne biner (#rc-approve{position:fixed}, app/index.html:13230). P'de karşılama cümlesinin hemen altında, sayfa akışında ("N taslak bekliyor" satırının altı): yüzen düğme ${w}'te korunan karşılama cümlesini örterdi. Açılışta P'de "${pg}" (yazma kutusunun arkasında); bir kaydırmada görünür ve basılır (E1M.Y.ulas · E1M.Y.toplu, ölçüldü).` : null; };
GEREKCE['E1M.Y.toplu.gor:ek'] = TOPLU_GOR_G; GEREKCE['E1M.Y.toplu.iptal:ek'] = TOPLU_GOR_G;
GEREKCE['E1M.Y.toplu:istek'] = (w, c, p) => c === 'POST /functions/v1/claude-proxy/approve-batch' && p === '(yok)' ? 'Canlı onayı sunucuya yazar ve gönderimi sunucu yapar (approve-batch, batch_id: all). P veritabanına ve kanala bağlı değil: onay sayfa kaydına işlenir (Onay listesi boşalır, müşteri detayında taslak "onaylandı"), dışarı istek çıkmaz.' : null;
GEREKCE['E1M.sicak.zil:ekran'] = (w, c, p) => /^kart: ?Müşteriler$/.test(c) && p === 'sekme:Müşteriler' ? 'Açılan yer aynı: Müşteriler listesi, "cevap geldi" süzgeciyle (ek alanı aynı: süzgeçten geçen satır sayısı). Canlı listeyi alt kart (sheet) olarak açar (showCustomersSheet({initialStatusFilter: "replied"}), app/index.html:10703-10712), P Müşteriler sekmesine geçer ve bölümlüde "Cevap" seçilir (P4 gezinme dili, S3).' : null;
const KAYNAK_ETIKET = x => String(x).replace(/canlı veritabanından kopya · \d+ \S+ \d\d:\d\d(?: · (?:kaynak metindeki kelimeler görüntüde düz Türkçeye çevrildi|görüntüde eşlendi \([^)]*\)))?|canlı veritabanı/, '⟨kaynak⟩');
// F5 onarım 2: P Kurallar'ı görüntüde satır satır anlamına göre eşler (tools/kur/f5_kurallar.json). Canlı metin aynı tabloyla, robotun motorlarında, sırayla eşlenir;
//   eşlenmiş canlı P ile birebir aynıysa fark yalnız kelime seçimidir. Tablo kapsamı tam (43/43, üretici kontrol eder).
const KT = JSON.parse(readFileSync(join(dirname(fileURLToPath(import.meta.url)), 'f5_kurallar.json'), 'utf8'));
const KT_MOTOR = { marketing: ['marketing'], business: ['business'], automation: ['offer', 'list', 'outreach', 'call', 'legal', 'frame', 'prototype', 'swarm', 'meta', 'delivery', 'measure'] };
const kuralEsle = (c, robot) => { const x0 = KAYNAK_ETIKET(c), i0 = x0.indexOf('⟨kaynak⟩'); if (i0 < 0) return pk(x0);
  let x = x0.slice(i0), k = 0; for (const t of KT.satirlar) { if (!KT_MOTOR[robot].includes(t.motor)) continue; const j = x.indexOf(t.kaynak_kelime, k); if (j < 0) continue;
    x = x.slice(0, j) + t.yeni_kelime + x.slice(j + t.kaynak_kelime.length); k = j + t.yeni_kelime.length; }
  return pk(x0.slice(0, i0)) + pk(x); };  // kurallardan sonra gelen adım listesi (ör. "§4 Müşteri görüşmesi") F5 kelime haritasıyla
const KURAL_F5 = ' F5: kurallardaki "müşteri" görüntüde anlamına göre iş ortağı · aday · alıcı (karar tablosu tools/kur/f5_kurallar.json, plan-anlik/20261002-TEK-A-F5-KURAL-TABLOSU.md); eşlenmiş canlı metin P ile aynı.';
const KURAL_BOSLUKSUZ = x => KAYNAK_ETIKET(x).replace(/\s+/g, '');
const KURAL_AYNI = 'Satırlar, sıra ve kapı sayısı aynı (canlı motor_kurallari() ile P\'nin dosyası aynı: künye.kural). Tek fark kaynak etiketi: canlı "canlı veritabanı", P "canlı veritabanından kopya · <an>" (P veritabanına bağlı değil; dosya tools/kur/kur_motor_kurallari.py ile canlının kendi çağrısından, anon GET ile basıldı; --sina canlıyla aynı mı söyler).';
const KURAL_MARKA = ' Ayrıca canlıda "Recla" kelimesinden sonra fazladan bir boşluk okunuyor: canlı sayfa bu kelimeyi her metinde bir span (class rc-gold) ile sarar (rcApplyBrandToTextNodes, app/index.html:10420-10446) ve kural özetinin biçimi (.rc-kr__mt span{display:-webkit-box}, :14274) sarmalayıcıyı da kutu yapar; kelime kendi satırına düşer. Harfler ve sıra aynı (boşluklar atılınca iki metin birebir); P\'de sarmalayıcı yok, satır kırılmaz.';
const KURAL_G = (w, c, p) => c === p ? null : KAYNAK_ETIKET(c) === KAYNAK_ETIKET(p) ? KURAL_AYNI : KURAL_BOSLUKSUZ(c) === KURAL_BOSLUKSUZ(p) ? KURAL_AYNI + KURAL_MARKA : null;
const KURAL_GR = robot => (w, c, p) => KURAL_G(w, c, p) || (kuralEsle(c, robot) === KAYNAK_ETIKET(p) ? KURAL_AYNI + KURAL_F5 : kuralEsle(c, robot).replace(/\s+/g, '') === KURAL_BOSLUKSUZ(p) ? KURAL_AYNI + KURAL_MARKA + KURAL_F5 : null);
for (const [k, robot] of [['E3.kural.satir', 'marketing'], ['E3.kural.satir.automation', 'automation'], ['E3.kural.satir.business', 'business']]) GEREKCE[k + ':ek'] = KURAL_GR(robot);
const CYOK = 'canlıda yok';
const JEST_KART = (w, c, p) => c === CYOK && (p === 'sayfa:Robot' || p === '(yok)') ? 'P robot kartı alt kart (S3 Claude iPhone): perdeye dokunmak ve tutamağı aşağı çekmek kartı kapatır; sonuç Bitti ile aynı (E3.kapat: "sayfa:Robot", giden yok; ölçüldü). Canlıda kart tam ekran, perdesi display:none, tutamak yok; kart × ile kapanır (E3.kapat).' : null;
for (const k of ['E3.perde', 'E3.tutamak']) for (const a of ['ekran', 'giden']) GEREKCE[`${k}:${a}`] = JEST_KART;
GEREKCE['E4.kaydir:ekran'] = (w, c, p) => c === CYOK && p === 'sekme:Müşteriler' ? 'P müşteri detayı itilen sayfa (P4, iOS gezinmesi): soldan kenardan kaydırmak geri götürür; sonuç Geri ile aynı (Müşteriler listesi; Geri E4.kalici.* ile ölçüldü). Canlıda detay alt kart; kaydırma hareketi yok, ← Geri düğmesi var.' : null;
const CEK_G = 'P sayfalarının kaydırma alanında (.kaydir) aşağı çekip yenileme dinleyicisi var; yenileme yalnız liste sayfalarında verilir (Sayfa: yenile yoksa çekme hiçbir şey yapmaz). Bu ekranda yenileme yok: çekince ekran ve yazma kutusu değişmedi (ölçüldü). Canlıda aşağı çekip yenileme yok.';
GEREKCE['E4.kaydir.asagi:ekran'] = (w, c, p) => c === CYOK && p === 'sayfa:' + lead.business_name ? CEK_G : null;
// envanter (2 Eki): hâl A karşılamasında "3 aday Adaylar'a eklendi" bildirimi "Geri al" taşır — P4 bildirimi; ölçülür
yalnizP('E1M.A.geri', 'E1', 'P · "3 aday Adaylar\'a eklendi" bildirimi › Geri al', pKarsilaA, s => tikla(s.p, s.p.locator('.bildirim button', { hasText: 'Geri al' }).first(), 1600), ['bildirim', 'ekran']);
const G_GERIAL = 'P4 bildirimi son işlemi geri alır: aramadan eklenen 3 aday silinir (api.musteriSil), ardından "Geri alındı" bildirimi; ekran değişmez (ölçüldü). Canlıda aynı eklemenin bildiriminde geri alma yok.';
GEREKCE['E1M.A.geri:bildirim'] = (w, c, p) => c === CYOK && /Geri alındı/.test(p) ? G_GERIAL : null;
GEREKCE['E1M.A.geri:ekran'] = (w, c, p) => c === CYOK && p === 'ana ekran' ? G_GERIAL : null;
GEREKCE['E1.kaydir:ekran'] = (w, c, p) => c === CYOK && p === 'ana ekran' ? CEK_G : null;
GEREKCE['E1.kaydir:yazi'] = (w, c, p) => c === CYOK ? CEK_G : null;  // F4 sonrası kutu açılışta boş (çekme kutuyu değiştirmez; boş da ölçülmüş değerdir)

// ── tur 2 · deneme 2 ──
const SUNUCU_P = 'P veritabanına bağlı değil (prototipte hesap ve sunucu yok): aynı kayıt sayfa belleğinde tutulur.';
GEREKCE['E1D.not:ek'] = (w, c, p) => c === "sonra ayarlar'dan değiştirebilirsin." && p === '(yok)' ? 'Canlı formun altında "Sonra Ayarlar\'dan değiştirebilirsin." yazıyor; canlı Ayarlar\'da bu dört alanı değiştiren bir yer yok (canlı kaynağında sales_profile yalnız bu formda yazılıyor: app/index.html:5154-5155; başka yerde 0 kullanım, sayıldı). P doğru olmayan cümleyi taşımadı; formun öteki bütün metinleri aynı (E1D.ac).' : null;
for (const k of ['E1D.kaydet']) GEREKCE[k + ':istek'] = (w, c, p) => c === 'PATCH /rest/v1/owners | POST /functions/v1/claude-proxy/chat' && p === '(yok)' ? 'Canlı satış bilgisini sunucuya yazar (owners.sales_profile, PATCH), sonra tutulan istemi sohbet sunucusuna gönderir (claude-proxy/chat); ölçümde iki istek de yerelde karşılandı. ' + SUNUCU_P + ' Kaydedilen değerler iki tarafta aynı (E1D.tam); giden istem ve robot cevabı aynı (giden · cevap alanları).' : null;
GEREKCE['E1D.kapat:yazi'] = (w, c, p) => c === '(boş)' && p !== '(boş)' ? 'Canlı, adımın istemini yazma kutusuna yazıp gönderir (:12455-12459); form açılınca kutu boşaltılır (:16498), açılıştaki ilk arama komutu da gider. P adımın istemini kutuya yazmadan gönderir; kutudaki ilk arama komutu (E1.0) yerinde kalır. İki tarafta da form kapanınca istem gitmez (giden aynı) ve ana ekrana dönülür (ekran aynı).' : null;
GEREKCE['E1M.takip4.dg:istek'] = (w, c, p) => c === 'POST /functions/v1/claude-proxy/owner/followup-now' && p === '(yok)' ? 'Canlı düğme sohbete gitmeden sunucuya yazdırır (owner/followup-now; ölçümde istek yerelde karşılandı ve başarı yanıtı verildi: canlı sunucu çağrılmadı, canlıya yazma yok). P\'de sunucu ve yapay zekâ yok: aynı müşteriye örnek bir takip taslağı Onay\'a konur (sohbetteki "Takip yaz" metni, "örnek" etiketli). Bildirim iki tarafta aynı.' : null;
const G_PLAN = 'Yalnız kayıtta plan varken çıkar (canlı owners.meta.recla_plan; plan, canlının kayıt akışındaki plan kartı onaylanınca yazılır). P\'nin iş kayıtlarında plan yok (odak etiketi ve kanal başına günlük hacim alanı yok; IS_TOHUM), uydurulmadı; aynı veride canlıda da çıkmaz (E0.E1 · E0.E1.Y · E0.E1.A envanteri). P\'de işin yönü MONEY IN yoluyla seçilir (S14 · MONEY IN FIRST), günlük hedef sohbetteki Bugün kartında.';
GEREKCE['E1P.hiz:ek'] = (w, c, p) => /haftalık iş hızı/.test(c) && p === '(yok)' ? '"Haftalık iş hızı" çubuğu (haftalık hedef = plandaki kanalların günlük hacmi × 7; son 7 günün gönderimiyle karşılaştırır). ' + G_PLAN : null;
for (const a of ['ekran', 'giden', 'cevap', 'form']) GEREKCE['E1P.hiz.dg:' + a] = (w, c, p) => (a === 'ekran' ? c === 'sohbet' && p === 'ana ekran' : a === 'giden' ? /^Haftalık hedef 35, şu ana kadar gönderim 0/.test(c) && p === '(yok)' : a === 'cevap' ? c === 'robot cevabı geldi' && p === '(yok)' : /formu açıldı ×1/.test(c) && p === '(yok)')
  ? 'Canlıda "Haftalık iş hızı"na dokununca sohbete "Haftalık hedef N, şu ana kadar gönderim M (eksik K). Hızı yakala…" istemi gider' + (a === 'form' ? ' (istemde "batch" geçtiği için önce satış bilgisi formu açılır)' : '') + '. P\'de bu çubuk yok; aynı dokunuş yapılamaz. ' + G_PLAN : null;
GEREKCE['E1P.takim:ek'] = (w, c, p) => /takım hazır, tek tık başlat/.test(c) && p === '(yok)' ? '"Takım hazır, tek tık başlat" düğmesi (plandaki en az 3 odak etiketiyle). ' + G_PLAN : null;
for (const a of ['ekran', 'giden', 'cevap']) GEREKCE['E1P.takim.dg:' + a] = (w, c, p) => (a === 'ekran' ? c === 'sohbet' && p === 'ana ekran' : a === 'giden' ? /^Plan'daki lazer focus tag'leriyle Agentic Team kur/.test(c) && p === '(yok)' : c === 'robot cevabı geldi' && p === '(yok)')
  ? 'Canlıda "Takım hazır"a dokununca sohbete "Plan\'daki lazer focus tag\'leriyle Agentic Team kur ve şimdi çalıştır: …" istemi gider. P\'de bu düğme yok; aynı dokunuş yapılamaz. ' + G_PLAN : null;
const G_REACH = 'Yalnız bağlı ve etkin bir gönderim kanalı varken çıkar (sunucunun owner/reach yanıtı; kanal başına bugünkü gönderim / günlük tavan). P\'de bağlı gönderim kanalı yok (Gmail bağlı değil; test modu: onaylanan taslak gerçek alıcıya gitmez) ve prototipte kanal bağlanmaz (hesap ve izin akışı yok); sayılacak gönderim 0. Aynı veride canlıda da çıkmaz (E0.E1 envanteri).';
GEREKCE['E1R.cip:ek'] = (w, c, p) => /^reach:/.test(c) && p === '(yok)' ? '"Reach" satırı. ' + G_REACH : null;
GEREKCE['E1R.dg:ekran'] = (w, c, p) => /^kart: ?Ayarlar$/.test(c) && p === 'ana ekran' ? 'Canlıda "detay →" Ayarlar kartını açıp kanal sayaçlarına kaydırır. P\'de bu satır yok; aynı dokunuş yapılamaz. ' + G_REACH : null;
const G_AI = 'Yalnız kullanıcı kendi Gemini anahtarını kaydettiyse çıkar (owners.meta.api_keys.gemini; canlı :12757 · :12764). Prototipte anahtar girilmez ve saklanmaz (güvenlik kuralı: anahtar ve kimlik bilgisi girilmez); P Araçlar\'ında Gemini satırı "Gerekmez, kendi kotan" der. Aynı veride (anahtar yok) canlıda da çıkmaz (E1.durum: iki çip, aynı).';
GEREKCE['E1K.cip:ek'] = (w, c, p) => dz(c).join('|') === 'Mail|AI|Test' && dz(p).join('|') === 'Mail|Test' ? 'Durum şeridinde "✓ AI" çipi. ' + G_AI : null;
GEREKCE['E1K.dg:ekran'] = (w, c, p) => /^kart: ?Ayarlar$/.test(c) && p === 'ana ekran' ? 'Canlıda "AI" çipi öteki Durum çipleri gibi Ayarlar\'ı açar (E1.durum.Mail ile aynı dinleyici, :12839-12843). P\'de bu çip yok; aynı dokunuş yapılamaz. ' + G_AI : null;
GEREKCE['E1S.sec:bildirim'] = (w, c, p) => c === 'Aktif sistem değişti, yenileniyor…' && /^Sistem değişti: /.test(p) ? 'Aynı iş: seçili sistem değişir (ek alanı aynı: ikinci çip seçili). Canlı seçimi sunucuya yazıp sayfayı yeniden yükler ve "yenileniyor…" der; P\'de sunucu yok, seçim yerinde değişir ve bildirim yeni sistemin adını söyler.' : null;
GEREKCE['E1S.sec:istek'] = (w, c, p) => /^PATCH \/rest\/v1\/owners( \| POST \/rest\/v1\/rpc\/son_hareket)?$/.test(c) && p === '(yok)' ? 'Canlı seçili sistemi sunucuya yazar (owners.meta.active_system_id, PATCH) ve sayfayı yeniden yükler (yeniden yüklenen sayfa son hareket zamanını da yazar: rpc/son_hareket); ölçümde istekler yerelde karşılandı. ' + SUNUCU_P : null;
GEREKCE['E1O.kapi:ek'] = (w, c, p) => c === 'kayıt formu: Üç satır, sonra arıyorum · karşılama cümlesi yok' && p === 'kayıt formu yok · karşılama cümlesi var' ? 'Canlıda hedef kitle (owners.icp) boşken ana ekran açılmaz: "Üç satır, sonra arıyorum" kayıt formu çıkar (ne · kime · nerede), karşılama cümlesi basılmaz; karşılama bölgesinin bu dalındaki örnek cümle düğmeleri ve "Son taslak" çipi de yalnız bu hâlde basılır (:12117-12150 · :12262-12311). Korunan karşılama ekranı bu değil. P\'de iş kurma B ve C akışlarıyla yapılır (S14, 28 Eyl 07:03); CryptoHighway kaydında hedef kitle yok ama iş kurulu olduğu için karşılama açılır (E1.3 gerekçesi).' : null;
const G_ILETISIM = 'Yalnız müşterinin telefonu, e-postası ya da sitesi kayıtta varken çıkar (canlı renderLeadDetail :7031-7036 · :7075-7076 · :7093). P\'nin adayları örnek (gerçek kişi ya da kurum değil): telefon, e-posta ve site alanı kayıtta yok, uydurulmadı. Aynı veride canlıda da çıkmaz (E0.E4 · E0.E4.A envanteri).';
GEREKCE['E4K.baglanti:ek'] = (w, c, p) => { const C = dz(c), P = dz(p); return C.length === 5 && /^Ara tel:/.test(C[0]) && /^WhatsApp https:\/\/wa\.me\//.test(C[1]) && /^Email mailto:/.test(C[2]) && /^Site https:\/\/ornek\.test/.test(C[3]) && /^Harita /.test(C[4]) && P.length === 4 && P[3] === C[4]
  ? 'Canlıda telefonu, e-postası ve sitesi olan müşteride dört bağlantı daha çıkar: Ara (tel:) · WhatsApp (wa.me) · Email (mailto:) · Site. ' + G_ILETISIM + ' Harita bağlantısı iki tarafta aynı (E4.harita). P\'deki Sohbet · Ara · Randevu düğmeleri P4 müşteri detayının kendi parçaları (envanter gerekçesi): Ara, arama notu kartını açar; telefon numarası olmadığı için tel: bağlantısı değildir.' : null; };
GEREKCE['E4K.sor:ek'] = (w, c, p) => { const C = dz(c), P = dz(p); return C.length === P.length + 2 && C.slice(0, P.length).join('|') === P.join('|') && C.slice(-2).join('|') === 'WA mesajı|Tel scripti' ? '"Recla\'ya sor" çiplerinin sonunda iki çip daha: "WA mesajı" ve "Tel scripti". Öteki çipler ve sırası aynı. ' + G_ILETISIM : null; };
GEREKCE['E4K.elle:ek'] = (w, c, p) => c.toLocaleLowerCase('tr').includes('şimdi yaz ve gönder') && p === '(yok)' ? '"Şimdi yaz ve gönder" bölümü (kanal seçimi · metin kutusu · Gönder): mesajı onay kuyruğu olmadan, bağlı kanaldan doğrudan gönderir. ' + G_ILETISIM + ' Ayrıca P\'de gönderim yok (test modu, bağlı kanal yok); P\'de her mesaj Onay\'dan geçer (S14 "sen onaylamadan gitmez").' : null;
const pdeYok = (kosul, metin) => (w, c, p) => p === "P'de yok" && kosul(c) ? metin + ' P\'de bu düğme yok; aynı dokunuş yapılamaz. ' + G_ILETISIM : null;
GEREKCE['E4K.wa:ekran'] = pdeYok(c => c === 'sohbet', 'Canlıda "WA mesajı" sohbeti açar.');
GEREKCE['E4K.wa:giden'] = pdeYok(c => /Bu lead için kısa \(max 3 cümle\) WhatsApp mesajı yaz/.test(c), 'Canlıda "WA mesajı" sohbete "… kısa (max 3 cümle) WhatsApp mesajı yaz … Onay kuyruğuna bırak." istemini gönderir.');
GEREKCE['E4K.wa:cevap'] = pdeYok(c => c === 'robot cevabı geldi', 'Canlıda istem gider, robot cevap verir.');
GEREKCE['E4K.wa:form'] = pdeYok(c => /formu açıldı ×1/.test(c), 'Canlıda istem yazma niyetli olduğu için önce satış bilgisi formu açılır (E1D).');
GEREKCE['E4K.tel:ekran'] = pdeYok(c => c === 'sohbet', 'Canlıda "Tel scripti" sohbeti açar.');
GEREKCE['E4K.tel:form'] = pdeYok(c => /formu açıldı ×1/.test(c), 'Canlıda istemde "cevap" ve "hazırla" geçtiği için yazma niyetli sayılır; önce satış bilgisi formu açılır (E1D).');
GEREKCE['E4K.tel:giden'] = pdeYok(c => /Bu lead için telefon araması scripti hazırla/.test(c), 'Canlıda "Tel scripti" sohbete "… telefon araması scripti hazırla …" istemini gönderir.');
GEREKCE['E4K.tel:cevap'] = pdeYok(c => c === 'robot cevabı geldi', 'Canlıda istem gider, robot cevap verir.');
for (const [k, b, so, i] of [['E4K.elle.bos', 'Mesaj boş.', '(yok)', '(yok)'], ['E4K.elle.iptal', '(yok)', 'GÖNDERİLECEK', '(yok)'], ['E4K.elle.gonder', 'Mesaj gönderildi', 'GÖNDERİLECEK', 'POST /functions/v1/claude-proxy/owner/manual-send']])
  for (const [a, bek] of [['bildirim', b], ['soru', so], ['istek', i]]) GEREKCE[`${k}:${a}`] = pdeYok(c => bek === '(yok)' ? c === '(yok)' : c.includes(bek),
    k === 'E4K.elle.bos' ? 'Canlıda boş mesajla Gönder "Mesaj boş." der, soru sormaz, istek atmaz.' : k === 'E4K.elle.iptal' ? 'Canlıda Gönder önce sorar ("… bu mesaj email kanalından GÖNDERİLECEK (onay kuyruğu yok). Devam?"); hayır denince istek atılmaz.' : 'Canlıda soruya evet denince mesaj sunucuya gönderilir (owner/manual-send; ölçümde istek yerelde karşılandı, canlı sunucu çağrılmadı) ve "Mesaj gönderildi" der.');

// ── tur 3 · düğme kartının açtığı yer ──
const PK_YER = (c, p, ad, sekme) => `Açılan yer aynı iş: ${ad}. Canlı alt kart (sheet) açar ("${c.slice(5).trim()}"), P aynı yeri ${sekme ? 'alt sekmeyle' : 'itilen sayfayla'} açar ("${p.replace(/^(sekme|sayfa):/, '')}"; P4 gezinme dili, S3 Claude iPhone). Düğme yazısı, kartın kapanması ve giden istem (yok) iki tarafta aynı.`;
GEREKCE['E2X.lead.onay:ekran'] = (w, c, p) => /^kart:/.test(c) && p === 'sekme:Onay' ? PK_YER(c, p, 'onay bekleyen taslaklar', 1) : null;
GEREKCE['E2X.lead.musteri:ekran'] = (w, c, p) => /^kart: ?Müşteriler$/.test(c) && p === 'sekme:Müşteriler' ? PK_YER(c, p, 'Müşteriler listesi', 1) : null;
GEREKCE['E2X.nis.dg:ekran'] = (w, c, p) => /^kart:/.test(c) && p === 'sayfa:Sistemler' ? PK_YER(c, p, 'sistemler (canlıda hazır niş şablonları sistemler kartında; P\'de işin sistemleri Sistemler sayfasında)', 0) : null;
for (const k of ['gmail', 'test', 'api', 'ayar']) GEREKCE[`E2X.${k}.dg:ekran`] = (w, c, p) => /^kart: ?Ayarlar$/.test(c) && p === 'sayfa:Ayarlar' ? PK_YER(c, p, 'Ayarlar', 0) + (k === 'test' ? ' Canlı ayrıca Ayarlar içinde test modu düğmesine kaydırıp 1,5 sn çerçeveler; P Ayarlar\'ında Test modu satırı ilk ekranda.' : '') : null;

// ── koşu ──
async function kos(adim, w, taraf, lead) {
  const s = await baglam(w, taraf, adim.o); s.taraf = taraf; s.w = w;
  const kayit = { ekran: null };
  try {
    await (taraf === 'canli' ? adim.f.ch : adim.f.ph)(s);
    const once = await imza(s, s.p); const dbOnce = s.kayit.db.length;
    await (taraf === 'canli' ? adim.f.ce : adim.f.pe)(s);
    await formGec(s.p, 3400);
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
    kayit.form = FORM.get(s.p) ? 'satış bilgisi formu açıldı ×' + FORM.get(s.p) : '(yok)';
    kayit.db = s.kayit.db;
    kayit.istek = [...new Set(s.kayit.db.slice(dbOnce).map(x => x.split(' ').slice(0, 2).join(' ')).filter(x => !/ \/auth\/v1\//.test(x)))].join(' | ') || '(yok)';
    if (adim.o.ek && !s.kayit.pYok && !s.kayit.cYok) { const e = typeof adim.o.ek === 'string' ? EK[adim.o.ek] : EK.gbDugme(adim.o.ek); kayit.ek = await e[taraf](s.p); if (adim.o.ilkSatir && typeof kayit.ek === 'string') kayit.ek = kayit.ek.split(/(?<=\.)\s/)[0]; }
    if (s.kayit.pYok) for (const a of [...adim.alanlar, 'form']) kayit[a] = "P'de yok";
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
    score_reasoning: null, system_id: null, created_at: iso(m.olusma), updated_at: iso(m.guncel || m.olusma), ...(degis[i] || {}) }));  // tur 5: updated_at P'nin kaydından (@ seçici sırası)
  const msgs = v.onay.map(o => { const l = v.musteri.find(m => o.musteri ? o.musteri === m.id : o.kime === m.ad);
    return { id: o.id, owner_id: OWNER_ID, lead_id: l ? l.id : null, system_id: null, batch_id: o.paket || 'p0', direction: 'out', status: 'drafted', content: o.metin, channel_id: null, channels: null, created_at: iso(o.olusma), sent_at: null }; });
  const batches = [...new Set(v.onay.map(o => o.paket || 'p0'))].map(id => ({ id, owner_id: OWNER_ID, system_id: null, status: 'awaiting_approval', created_at: iso(Math.min(...v.onay.filter(o => (o.paket || 'p0') === id).map(o => o.olusma || simdi))) }));  // tur 5: paketin anı ilk taslağınınki (P çizelgesiyle aynı)
  return { leads, msgs, batches }; };
const pvY = await pVeri(pMusteri), pvA = await pVeri(pAraEkle);
HAL = { Y: canliVeri(pvY), A: canliVeri(pvA), Ycevap: canliVeri(pvY, { 0: { status: 'replied' } }), Aulas: canliVeri(pvA, { 0: { status: 'reached' } }) };
// tur 2: takip uyarısı hâli (A + ilk müşteri ulaşıldı, bütün kayıt 4 gün önce) · iletişim bilgisi olan müşteri (yalnız canlı kopyada; P adaylarında yok)
HAL.Aulas4 = (() => { const v = canliVeri(pvA, { 0: { status: 'reached' } }); const t = new Date(Date.now() - 4 * 864e5).toISOString(); v.leads.forEach(l => { l.created_at = t; l.updated_at = t; }); return v; })();
HAL.K = canliVeri(pvY, { 0: { phone: '+90 555 000 00 00', whatsapp: '+90 555 000 00 00', email: 'ornek@ornek.test', website: 'https://ornek.test' } });
P_SISTEM = ((pvA.is || {}).sistemler || []).map(x => ({ id: x.id, name: x.ad }));  // P kaydındaki sistemler → canlı kopyanın recla_systems'i (OX)
kunye.p_sistem = P_SISTEM.map(x => x.name); kunye.p_satis_bilgisi = (pvA.is || {}).satisBilgi ? 'dolu' : 'boş';
const lead = HAL.Y.leads[0], leadA = HAL.A.leads[0];  // E4: #a-musteridetay'ın açtığı müşteri (db.musteri[0]) · hâl A'da ilk aday
{ const s = await baglam(1280, 'p'); s.taraf = 'p'; await acP(s, 'a');
  pIs = await s.p.evaluate(() => { const i = window.__rcApp && window.__rcApp.is; return i ? { ad: i.ad, ne: i.teklif || i.tur || '', icp: i.icp || '', sehir: i.sehir || '' } : null; });
  await s.c.close(); kunye.p_is = pIs; }
kunye.hal = Object.fromEntries(Object.entries(HAL).map(([k, v]) => [k, { musteri: v.leads.map(l => l.business_name + ' · ' + l.status), taslak: v.msgs.length, paket: v.batches.length }]));

const satirlar = [];
for (const w of GEN) for (const adim of ADIMLAR) {
  if (SADECE && !SADECE.has(adim.ekran) && !SADECE.has(adim.id)) continue;
  const [c, p] = await Promise.all([kos(adim, w, 'canli', lead), kos(adim, w, 'p', lead)]);
  const formVar = [c.form, p.form].some(x => x && x !== '(yok)' && x !== "P'de yok");  // form bir tarafta açıldıysa "form" alanı da karşılaştırılır
  const alanlar = (formVar && !adim.alanlar.includes('form') ? [...adim.alanlar, 'form'] : adim.alanlar).map(alan => {
    const cv = alanNorm(alan, c[alan]), pv = alanNorm(alan, p[alan]);
    const esit = cv === pv; const G = GEREKCE[adim.id + ':' + alan]; const g = esit ? undefined : (typeof G === 'function' ? G(w, cv, pv) || (geri(pv) !== pv ? G(w, cv, geri(pv)) : undefined) || undefined : G) || A_DONUSUM(cv, pv) || KATMAN(cv, pv);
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
// tur 5: kök etkileşimliyse (↓ Yeni mesaj) kendisi de sayılır
const DUG = kokSec => { const kok = kokSec ? document.querySelector(kokSec) : document.body; if (!kok) return ['KÖK YOK ' + kokSec];
  const sec = 'button, a[href], [role="button"], input:not([type="hidden"]), textarea, select, summary, [onclick], [data-step], [data-core-act], [data-status], [data-quick], [data-lead], [data-rx], [data-fb], [data-rc-sek], [data-rc-adim], [data-close], [data-back], [tabindex]:not([tabindex="-1"])';
  const out = []; const adimlar = [...kok.querySelectorAll('button.adim')];
  for (const e of [...(kok.matches && kok.matches(sec) ? [kok] : []), ...kok.querySelectorAll(sec)]) { const r = e.getBoundingClientRect(); const cs = getComputedStyle(e);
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
  // tur 5: robot çalışırken · P sohbetinin yazma bölgesi ve akışı · bitiş notu · açık seçici
  e5py: () => { const x = [...document.querySelectorAll('.itilen:not(.cikiyor)')].filter(y => y.querySelector('.mesajlar')).pop(); const k = x && x.querySelector('.konusma-alt'); if (!k) return '#yok'; k.id = '__e5y'; return '#__e5y'; },
  e5pa: () => { const x = [...document.querySelectorAll('.itilen:not(.cikiyor)')].filter(y => y.querySelector('.mesajlar')).pop(); const k = x && x.querySelector('.mesajlar'); if (!k) return '#yok'; k.id = '__e5a'; return '#__e5a'; },
  e5pnl: () => { const b = [...document.querySelectorAll('#rc-stream .rc-progress')].pop(); if (!b) return '#yok'; b.id = '__e5k'; return '#__e5k'; },
  e5ppnl: () => { const b = [...document.querySelectorAll('.is-panel')].pop(); if (!b) return '#yok'; b.id = '__e5k'; return '#__e5k'; },
  e5cn: () => { const b = [...document.querySelectorAll('#rc-stream .rc-bub')].filter(x => x.querySelector('#rc-queue-send-next')).pop(); if (!b) return '#yok'; b.id = '__e5n'; return '#__e5n'; },
  e5pn: () => { const b = [...document.querySelectorAll('.kuyruk-not')].pop(); if (!b) return '#yok'; b.id = '__e5n'; return '#__e5n'; },
  e5pp: () => { const b = [...document.querySelectorAll('.yk-palet')].find(x => x.getBoundingClientRect().height > 1); if (!b) return '#yok'; b.id = '__e5p'; return '#__e5p'; },
  e5pj: () => { const b = [...document.querySelectorAll('.itilen:not(.cikiyor) .yeni-mesaj')].pop(); if (!b) return '#yok'; b.id = '__e5j'; return '#__e5j'; },
};
const ENV = [
  { id: 'E0.E1', ekran: 'E1', ad: 'karşılama + yazma kutusu (sayfanın tamamı)', ch: acCanli, ph: s => acP(s, 'a'), ck: null, pk: null, o: { leadSayi: 0 } },
  // deneme 4: müşterili karşılama dört hâlde (dogrula:S14-2:k:2 "E0.E1 yalnız leadSayi: 0")
  { id: 'E0.E1.Y', ekran: 'E1', hal: 'Y', ad: 'karşılama · hâl Y (MONEY IN yolu: 2 aday + 2 taslak)', ...KH.Y, ck: null, pk: null, o: { hal: 'Y' } },
  { id: 'E0.E1.A', ekran: 'E1', hal: 'A', ad: 'karşılama · hâl A (aramadan 3 aday)', ...KH.A, ck: null, pk: null, o: { hal: 'A' } },
  { id: 'E0.E1.sicak', ekran: 'E1', hal: 'Ycevap', ad: 'karşılama · hâl Y + müşteri cevap geldi', ...KSC, ck: null, pk: null, o: { hal: 'Ycevap' } },
  { id: 'E0.E1.takip', ekran: 'E1', hal: 'Aulas', ad: 'karşılama · hâl A + müşteri ulaşıldı', ...KTK, ck: null, pk: null, o: { hal: 'Aulas' } },
  // tur 2 · deneme 2
  { id: 'E0.E1.takip4', ekran: 'E1', hal: 'Aulas4', ad: 'karşılama · hâl A + müşteri ulaşıldı + 4 gün (takip uyarısı)', ...KT4, ck: null, pk: null, o: { hal: 'Aulas4' } },
  { id: 'E0.E1.X', ekran: 'E1', ad: 'karşılama · canlı kopyada plan + 4 sistem + kanal sayacı + kendi yapay zekâ anahtarı (P kaydında yalnız sistemler var)', ch: acCanli, ph: s => acP(s, 'a'), ck: null, pk: null, o: OX },
  { id: 'E0.E1.form', ekran: 'E1', ad: 'satış bilgisi formu (kart)', ch: async s => { await acCanli(s); await adim2(s); }, ph: async s => { await acP(s, 'a'); await adim2(s); }, ck: '#rc-drawer-sheet', pk: '.tabaka.acik', o: FT },
  { id: 'E0.E4.kazan', ekran: 'E4', ad: 'müşteri detayı · kazanıldı, tutar 1500 (Satış satırı)', ch: async s => { await canliMusteri(s); await kazan1500(s); }, ph: async s => { await pMusteri(s); await kazan1500(s); }, ck: '#rc-drawer-sheet', pk: 'e4p', o: { lead: true } },
  { id: 'E0.E4.K', ekran: 'E4', ad: 'müşteri detayı · canlı kopyada telefon · e-posta · site var', ch: canliMusteri, ph: pMusteri, ck: '#rc-drawer-sheet', pk: 'e4p', o: { hal: 'K' } },
  // tur 3: robot metnine göre çıkan soru listesi + düğme kartı (yedi metin: her düğme türü en az bir hâlde)
  ...['soru', 'lead', 'nis', 'gmail', 'test', 'api', 'ayar', 'md'].map(k => ({ id: 'E0.E2.X.' + k, ekran: 'E2', ad: 'robot mesajı · "' + PRO[k].split('\n')[0].slice(0, 40) + '…" · liste/kart', ch: proC(PRO[k]), ph: proP(PRO[k]), ck: 'e2c', pk: 'e2p', o: { cevapMetin: PRO[k] } })),
  { id: 'E0.E2', ekran: 'E2', ad: 'son robot mesajı + geri bildirim çubuğu', ch: async s => { await canliCevap(s); await s.p.locator('#rc-stream .rc-bub[data-role="assistant"]').last().hover(); await s.p.waitForTimeout(300); }, ph: pCevap, ck: 'e2c', pk: 'e2p', o: {} },
  ...[['marketing', 'Strategic Marketing'], ['automation', 'AI Automation'], ['business', 'Business Mastery']].map(([k, ad]) => ({ id: 'E0.E3.' + k, ekran: 'E3', robot: k, ad: 'robot kartı · ' + ad, ch: canliRobot(k), ph: pRobot(ad), ck: '#rc-drawer-sheet', pk: '.tabaka.acik', o: {} })),
  { id: 'E0.E4', ekran: 'E4', ad: 'müşteri detayı', ch: canliMusteri, ph: pMusteri, ck: '#rc-drawer-sheet', pk: 'e4p', o: { lead: true } },
  { id: 'E0.E4.A', ekran: 'E4', ad: 'müşteri detayı · hâl A (taslak yok)', ch: canliMusteriA, ph: pMusteriA, ck: '#rc-drawer-sheet', pk: 'e4p', o: { hal: 'A' } },
  // tur 5: robot çalışırken (düşünme + kuyrukta 1 mesaj) · bitiş notu · / ve @ seçici açık · ↓ Yeni mesaj görünür
  { id: 'E0.E5.yazim', ekran: 'E5', ad: 'çalışırken · yazma bölgesi (kuyruk 1 mesaj)', ch: c5(1500, kuyruga('İkinci mesaj')), ph: p5(1500, kuyruga('İkinci mesaj')), ck: '#rc-comp', pk: 'e5py', o: E5O },
  { id: 'E0.E5.akis', ekran: 'E5', ad: 'çalışırken · sohbet akışı (ilerleme paneli)', ch: c5(1500), ph: p5(1500), ck: '#rc-stream', pk: 'e5pa', o: E5O },
  { id: 'E0.E5.arac', ekran: 'E5', ad: 'çalışırken · araç satırlı panel', ch: c5(9000), ph: p5(9000), ck: 'e5pnl', pk: 'e5ppnl', o: E5O },
  { id: 'E0.E5.not', ekran: 'E5', ad: 'iş bitti · kuyruk notu', ch: c5(1500, ikisi(kuyruga('İkinci mesaj'), bekleMs(16000))), ph: p5(1500, ikisi(kuyruga('İkinci mesaj'), bekleMs(16000))), ck: 'e5cn', pk: 'e5pn', o: E5O },
  { id: 'E0.E5.slash', ekran: 'E5', ad: '/ seçici açık', ch: async s => { await acCanli(s); await yazC(['/'])(s); }, ph: async s => { await acP(s, 'a'); await yazP(['/'])(s); }, ck: '#rc-slash', pk: 'e5pp', o: {} },
  { id: 'E0.E5.mention', ekran: 'E5', ad: '@ seçici açık (hâl Y: 2 müşteri)', ch: async s => { await KH.Y.ch(s); await yazC(['@'])(s); }, ph: async s => { await KH.Y.ph(s); await yazP(['@'])(s); }, ck: '#rc-mention', pk: 'e5pp', o: { hal: 'Y' } },
  { id: 'E0.E5.asagi', ekran: 'E5', ad: '↓ Yeni mesaj görünür', ch: cUzun(bekleMs(6500)), ph: pUzun(bekleMs(6500)), ck: '#rc-jump', pk: 'e5pj', o: { sse: 'uzun' } },
  { id: 'E0.E4.dolu', ekran: 'E4', ad: 'müşteri detayı · gelen + giden mesaj eklendi, kazanıldı', ch: async s => { await canliMusteri(s); await mesajEkle('in', 'Fiyat nedir?')(s); await mesajEkle('out', 'Yarın ararım.')(s); await kazanBos(s); },
    ph: async s => { await pMusteri(s); await mesajEkle('in', 'Fiyat nedir?')(s); await mesajEkle('out', 'Yarın ararım.')(s); await kazanBos(s); }, ck: '#rc-drawer-sheet', pk: 'e4p', o: { lead: true } },
];
// gerekçeler (yalnız bir tarafta olan ya da korunan dört ekranın dışında kalan öğeler)
const G_KABUK = 'Uygulama kabuğu (yan menü), korunan dört ekranın parçası değil: P\'de menü kullanıcının adlarıyla yeniden kuruldu (S4, 28 Eyl 06:47 · 06:50: Recla · Sistemler · Robot · İşler · Onay · Aktif İşler). Müşteriler satırı ölçümde E4\'e giriş yolu olarak kullanıldı (canlı menü › Müşteriler › satır).';
const G_PROTO = 'Prototip katmanı (yalnız prototipte, ürünün parçası değil): şerit Gezin · Aa · senaryo A/B/C (S14 28 Eyl 07:03 "2-3 çeşit prototip") · palet/tema ve #FF0033 anahtarı (S16 · S11 kural 6) · Recla Beyni bandı (S5). Canlıda karşılığı olmaz.';
const G_MENU_P = 'P\'nin yan menüsü ve üst çubuğu (S4, 28 Eyl 06:47 · 06:50 · 22:34: yatay üçgen + Recla · iş seçici · Sistemler · Robot · İşler · Onay · Aktif İşler · Yeni iş; S6 "her yerde her yeri gezebilmeliyim" arama). Kabuk; korunan dört ekranın parçası değil.';
const G_IS_P = 'İş adı ve iş seçici (S14: CryptoHighway tek iş, 28 Eyl 15:03; "içine işyeri ve ya proje entegre edilmiş gibi", 07:03): P\'de iş adı her ekranda; canlıda iş seçici yok.';
const G_SISTEM_P = 'Robot satırındaki "Değiştir" (S4, 28 Eyl 06:47 "Robot … seçili robot yazacak") ve MONEY IN kartının düğmesi (S14 · MONEY IN FIRST): yalnız P\'de, canlıda karşılığı yok. Sistem çiplerinin canlı karşılığı "Sistem:" şeridi (E1S).';
const G_SEKME_P = 'P\'nin alt sekme çubuğu (P4 gezinme, S3 Claude iPhone): Sohbet · Onay · Cevaplar · Müşteriler · Daha. Canlıda aynı yerler yan menüde (kabuk). Ölçümde P\'de E4\'e #a-musteridetay derin bağlantısıyla (MONEY IN yolu seçili, 2 örnek aday) girilir; hâl A\'da Müşteriler sekmesi › satırla (E4.A.mesajlar · E4.ilkmesaj), Geri → liste → satır yolu E4.kalici.* adımlarında; Sohbet sekmesi E1M hâllerinde karşılamaya dönüş yolu.';
const G_SISTEMSEC_P = 'Yazma kutusundaki sistem seçici (S4 "select system", 28 Eyl 22:34): yalnız P\'de.';
const G_KART_P = 'Robot mesajındaki MONEY IN yolu kartı (P4 sohbeti, S14 MONEY IN): yalnız P\'de. Canlıda robot cevabının altında yalnız metne göre çıkan proaktif düğme kartı ve soru listesi var (rcInjectProactiveChips :3573 · rc-tasklist :15404); ikisi P\'ye taşındı ve E2X adımlarıyla ölçüldü. MONEY IN yolu kartının canlıda karşılığı yok.';  // tur 3: eski gerekçe ("canlıda sohbet cevabı düz metin") doğrulayıcı 1'de yanlış çıktı
const G_ROBOTSEC_P = '"Bu robotla çalış" (S4 28 Eyl 06:47 "Robot … seçili robot yazacak"): P\'de robot kartından seçim. Canlıda seçim "+ Yeni sohbet" sonrası akıştaki başlangıç kartından (ROBOT SEÇ → ÇALIŞAN ROBOT · değiştir; P\'de aynı kart, E1B.*); tam ekran robot kartında seçim düğmesi yok (E3.kapat).';
const G_P4_MD = 'P4 müşteri detayının kendi parçaları (S3 Claude iPhone · S14 müşteri gözüyle): Sohbet · Ara · Randevu · Mesajlaşmayı aç · Recla ile ilerle (sohbet kaydını ve arama/randevu kartlarını açar) ve "Recla notu"nun geri bildirim çubuğu (E2 ile aynı çubuk). Recla notunun kendisi canlının tavsiye yuvasıyla aynı işi yapar (E4.tavsiye · Aktar · yenile, ölçüldü).';
const G_ROBOTCIP_P = 'Seçili robot çipi (S4, 28 Eyl 06:47 "Robot … seçili robot yazacak"): yalnız P\'de, robot seçiliyken; dokununca o robotun kartını açar (kartın kendisi E3.ac.* ile ölçüldü). Canlıda seçili robotun karşılığı başlangıç kartındaki "ÇALIŞAN ROBOT" (E1B.*); tam ekran robot kartının görünür düğmesi yok (E3.kapat).';
const G_PARA_P = 'MONEY IN kartının düğmesi (S14 · MONEY IN FIRST; kart yalnız P\'de): yol seçiliyken "Taslaklara bak" Onay sekmesini açar; aynı yere canlıdaki karşılığı olan "N onay bekliyor →" (E1M.Y.bekleyen) ve Onay sekmesi (E1M.Y.zil) de götürür.';
const G_AKTIF_P = 'Aktif İşler satırı (S4, 28 Eyl 06:50 "Son Sohbet tabirini istemiyorum, onun yerine Aktif İşler"): o işin sohbetini açar. Yalnız P\'de ana ekranda; canlıda sohbet geçmişi yan menüde (kabuk).';
const G_BILDIRIM_P = 'Bildirim balonu (P4): yukarı kaydırınca erken kapanır, dokunmasan 3 saniyede kendi kapanır. Canlıda bildirim yalnız kendi kapanır, dokunma dinleyicisi yok. Bildirimin metni her adımda "bildirim" alanıyla ölçülür.';
const G_KART_KAPAT = 'P alt kartlarının ortak kabuğu (S3 Claude iPhone): perdeye dokunmak ve tutamağı aşağı çekmek kartı kapatır; sonuç Bitti ile aynı (satış bilgisi formunda E1D.kapat: istem gitmez, ana ekran; aynı kabuk robot kartında E3.perde · E3.tutamak ile ölçüldü). Canlıda kart tam ekran, perde ve tutamak yok; × ile kapanır.';
const hepsi = ids => ids;  // okunurluk
const G_MESGUL_KUTU = 'Meşgulken de aynı düğme: dinleyicisi meşguliyeti okumaz (canlı rc-plus :17148-17157 · rc-mic :17096-17099; P + ve Sesle yaz aynı); işlevi E1.8 · E1.9\'da ölçülü.';
const G_ONERI_MESGUL = 'P4 sohbetinin öneri hapları (yalnız P\'de, sohbet ekranının parçası; E2 envanterinde aynı gerekçe ailesi): meşgulken dokunuş mesajı kuyruğa atar (gonder → kuyrugaAt), canlı yazma kutusunun meşgulken davranışı (E5.kuyruk).';
const G_KARSILA_AKIS = 'Karşılama bölgesi (Başlangıç adımları · Durum çipleri · Şunu dene) canlıda sohbet akışının başında kalır, robot çalışırken yukarı kaydırınca ulaşılır; işlevleri E1 adımlarında ölçülü (E1.3-E1.5 · E1.durum · E1.dene). P\'de karşılama ana ekranda, sohbet onun üstüne itilen sayfada (P4 gezinme, S3 Claude iPhone): Geri ile aynı öğelere dönülür.';
const E5_ESLE_C = [
  [/class=rc-checklist__item|class=rc-welcome__/, { g: G_KARSILA_AKIS }],
  [/data-rc-cancel=/, 'E5.iptal,E5.iptal.arac'], [/data-mq-skip=/, 'E5.kuyruk.atla'], [/data-qedit=/, 'E5.kuyruk.duzenle,E5.kuyruk.iki'], [/data-qdel=/, 'E5.kuyruk.sil'],
  [/id=rc-queue-send-next/, 'E5.not.gonder'], [/id=rc-queue-clear/, 'E5.not.sil'], [/id=rc-jump/, 'E5.asagi,E5.asagi.tik,E5.asagi.el'],
  [/data-slash-i=/, 'E5.slash,E5.slash.tik,E5.slash.ok,E5.slash.yukari'], [/data-mention-i=/, 'E5.mention,E5.mention.tik,E5.mention.ok'],
  [/id=composerInput/, 'E5.kuyruk,E5.kuyruk.iki,E5.gecmis.kuyruk'], [/id=composerSend/, 'E5.panel,E5.kuyruk'], [/id=composerClear/, 'E5.kuyruk.duzenle'], [/id=rc-plus|id=rc-mic/, { g: G_MESGUL_KUTU }],
].map(([re, h]) => [re, (m, e) => e.ekran === 'E5' ? h : null]);
const E5_ESLE_P = [
  [/class=is-iptal/, 'E5.iptal,E5.iptal.arac'], [/class=kuyruk-atla/, 'E5.kuyruk.atla'], [/class=kuyruk-duzenle/, 'E5.kuyruk.duzenle,E5.kuyruk.iki'], [/class=kuyruk-sil/, 'E5.kuyruk.sil'],
  [/class=kn-gonder/, 'E5.not.gonder'], [/class=kn-sil/, 'E5.not.sil'], [/class=yeni-mesaj/, 'E5.asagi,E5.asagi.tik,E5.asagi.el'],
  [/class=yk-satir[^ ]*.* data-yk=slash|data-yk=slash/, 'E5.slash,E5.slash.tik,E5.slash.ok,E5.slash.yukari'], [/data-yk=mention/, 'E5.mention,E5.mention.tik,E5.mention.ok'],
  [/^textarea .*aria-label=Mesaj\b/, 'E5.kuyruk,E5.kuyruk.iki,E5.gecmis.kuyruk'], [/aria-label=Mesajı ilet/, 'E5.panel,E5.kuyruk'], [/aria-label=Temizle/, 'E5.kuyruk.duzenle'], [/aria-label=Ekle\b|aria-label=Sesle yaz/, { g: G_MESGUL_KUTU }],
  [/^button «[^»]*» class=hap/, { g: G_ONERI_MESGUL }],
].map(([re, h]) => [re, (m, e) => e.ekran === 'E5' ? h : null]);
const ESLE = {
  canli: [
    ...E5_ESLE_C,
    // tur 3 · düğme kartı (stil dışında özniteliği yok: yazısından) · soru listesi
    ...[['Evet, başla', 'E2X.onay.evet,E2X.soru.evet'], ['Revize', 'E2X.onay.revize'], ['İptal', 'E2X.onay.iptal'], ['Sen Onayla: aç', 'E2X.lead.onay'], ['Müşterileri Gör', 'E2X.lead.musteri'], ['Hazır Niş Şablonları', 'E2X.nis.dg'], ['Gmail Bağla (Ayarlar)', 'E2X.gmail.dg'], ['Test Modunu Aç', 'E2X.test.dg'], ['API Kaynaklarım', 'E2X.api.dg'], ['Ayarları Aç', 'E2X.ayar.dg']]
      .map(([ad, ids]) => [new RegExp('^button «[^»]*' + ad.replace(/[()]/g, '\\$&') + '»'), (m, e) => e.ekran === 'E2' ? ids : null]),
    [/data-task-idx=/, (m, e) => e.ekran === 'E2' ? 'E2X.soru.sec,E2X.soru.gonder,E2X.soru.geri' : null],
    [/data-copy-code=/, (m, e) => e.ekran === 'E2' ? 'E2X.md.kopya,E2X.md.pano' : null], [/class=rc-md-(a|img)/, (m, e) => e.ekran === 'E2' ? 'E2X.md' : null],
    [/id=dz-side-new|data-dz-go=|data-dz-sheet=/, { g: G_KABUK }],
    [/id=goCatalog/, 'E1.menu'],
    [/data-step=lead/, 'E1.3,E1.3.kural'], [/data-step=batch/, 'E1.4'], [/data-step=email/, 'E1.5'],
    [/«[^»]*Mail».* data-core-act=/, 'E1.durum.Mail'], [/«[^»]*Test».* data-core-act=/, 'E1.durum.Test'], [/«[^»]*AI».* data-core-act=/, 'E1K.cip,E1K.dg'],
    [/data-pace=/, 'E1P.hiz,E1P.hiz.dg'], [/data-team-go=/, 'E1P.takim,E1P.takim.dg'], [/data-go-reach=/, 'E1R.cip,E1R.dg'], [/data-switch-sys=/, 'E1S.cip,E1S.sec,E1S.ayni'], [/data-followup-now=/, 'E1M.takip4,E1M.takip4.ulas,E1M.takip4.dg,E1M.takip4.sifir'],
    [/data-dna=usp/, 'E1D.ac,E1D.kisa,E1D.dolu,E1D.kaydet'], [/data-dna=(price|proof|objection)/, 'E1D.ac,E1D.tam'], [/data-dna-kaydet=/, 'E1D.kisa,E1D.dolu,E1D.kaydet,E1D.tam,E1D.ikinci'],
    [/href=tel:|href=https:\/\/wa\.me\/|href=mailto:|«[^»]*Site» .*href=/, 'E4K.baglanti'], [/data-quick=wa/, 'E4K.sor,E4K.wa'], [/data-quick=call/, 'E4K.sor,E4K.tel'],
    [/data-manual-channel=|data-manual-content=/, 'E4K.elle,E4K.elle.iptal,E4K.elle.gonder'], [/data-manual-send=/, 'E4K.elle,E4K.elle.bos,E4K.elle.iptal,E4K.elle.gonder'],
    [/«Bekleyenleri göster».* data-prefill/, 'E1.dene.1'], [/«Yeni müşteri adayı ara».* data-prefill/, 'E1.dene.2,E1.dene.2.kural'], [/«Bugünün özeti».* data-prefill/, 'E1.dene.3'], [/«En sıcak 3 adaya e-posta taslağı».* data-prefill/, 'E1.dene.4'],
    [/id=composerInput/, 'E1.0,E1.6,E1.7'], [/id=composerClear/, 'E1.7'], [/id=rc-plus/, 'E1.8'], [/id=rc-mic/, 'E1.9'], [/id=composerSend/, 'E1.6,E1.s'],
    [/rc-bub__copy|^button «⧉»(?!.*data-copy-msg=)/, 'E2.1'], [/data-fb=up/, 'E2.2'], [/data-fb=down/, 'E2.3'], [/data-rx=rewrite/, 'E2.4,E2.5'], [/data-rx=shorter/, 'E2.6'], [/data-rx=aggressive/, 'E2.7'], [/data-rx=concrete/, 'E2.8'],
    [/data-rc-sek=adim/, (m, e) => e.robot === 'marketing' ? 'E3.adimlar' : 'E3.adimlar.' + e.robot], [/data-rc-sek=kural/, (m, e) => e.robot === 'marketing' ? 'E3.kural.hata,E3.kural.bos,E3.kural.satir' : 'E3.kural.satir.' + e.robot],
    [/data-rc-adim=(\d+)/, (m, e) => e.robot === 'marketing' ? 'E3.adim.' + m[1] : `E3.adim.${e.robot}.${m[1]}`],
    [/data-close=/, (m, e) => e.ekran === 'E1' ? 'E1D.kapat' : e.ekran === 'E4' ? 'E4.kapat' : e.robot === 'marketing' ? 'E3.kapat' : 'E3.kapat.' + e.robot],
    [/data-back=/, 'E4.kalici.liste,E4.kalici.detay'], [/data-edit-sold=/, 'E4.tutar.iptal,E4.tutar.degis,E4.tutar.kaldir'], [/data-edit-score=/, 'E4.skor,E4.skor.iptal,E4.skor.kirp,E4.skor.hata,E4.skor.kalici'], [/data-tip-gen=/, 'E4.tavsiye'], [/href=https:\/\/www\.google\.com\/maps/, 'E4.harita'],
    [/data-status=discovered/, 'E4.durum.yeni'], [/data-status=queued/, 'E4.durum.kuyruk'], [/data-status=reached/, 'E4.durum.ulaşıldı'], [/data-status=replied/, 'E4.durum.cevap geldi'],
    [/data-status=in_conversation/, 'E4.durum.görüşüyor'], [/data-status=booked/, 'E4.durum.randevu'], [/data-status=won/, 'E4.durum.kazanıldı,E4.kazanildi.tutar'], [/data-status=lost/, 'E4.durum.kayıp'],
    [/«[^»]*İlk mail yaz».* data-quick=email/, 'E4.sor.email'], [/data-quick=email/, 'E4.sor.mail'], [/data-quick=research/, 'E4.sor.research'], [/data-quick=angle/, 'E4.sor.angle'], [/data-quick=risk/, 'E4.sor.risk'], [/data-quick=reply/, 'E4.sor.reply'], [/data-quick=followup/, 'E4.sor.followup'], [/data-quick=close/, 'E4.sor.close,E4.kalici.sor'], [/data-quick=postmortem/, 'E4.sor.postmortem'],
    [/data-recla-first=/, 'E4.ilkmesaj'], [/data-lead-delete=/, 'E4.sil,E4.sil.iptal'], [/data-notes=/, 'E4.not.yaz,E4.not.oto,E4.not.kalici'], [/data-save-notes=/, 'E4.not.kaydet,E4.not.kaydet2,E4.not.bos'],
    [/data-dir=/, 'E4.mesaj.yon,E4.mesaj.yon.in'], [/data-msg-channel=/, 'E4.mesaj.kanal'], [/data-msg-body=/, 'E4.mesaj.gelen,E4.mesaj.giden'], [/data-save-msg=/, 'E4.mesaj.bos,E4.mesaj.gelen,E4.mesaj.giden'],
    // deneme 4
    [/ id=rc-bell( |$)/, 'E1M.Y.zil'], [/id=rc-approve/, 'E1M.Y.toplu.gor,E1M.Y.toplu.iptal,E1M.Y.toplu'], [/id=rcBellIcon/, 'E1M.sicak.zil.sayi,E1M.sicak.zil'],
    [/id=rc-mailgate-btn/, (m, e) => `E1M.${e.hal[0]}.kapi.dg`], [/data-go-pending/, 'E1M.Y.bekleyen'], [/data-batch-empty/, 'E1M.A.batch'], [/data-followup-empty/, 'E1M.takip.dg'], [/data-hot-lead/, 'E1M.sicak.ac'],
    [/data-copy-msg=/, 'E4.kopya'], [/data-reply-msg=/, 'E4.yanitla'], [/data-mark-won=/, 'E4.kupa'], [/data-recla-reply=/, 'E4.cevaponer'], [/data-tip-act=/, 'E4.tavsiye.aktar'], [/data-tip-refresh=/, 'E4.tavsiye.yenile'],
  ],
  p: [
    // envanter (2 Eki): P'deki /app alt sayfa bağlantıları. Hedef ölçülür: dosya depoda var ve #/rota hedef sayfada tanımlı; değilse eşlenmez (ölçülmemiş)
    [/^a «[^»]*» class=(?:cip|cm|e-sonraki) href=(\/app\/(?:moduller|mentor|runkeyboard))(?:#\/([a-z]+))?$/, m => { const f = join(K, m[1].slice(1), 'index.html');
      if (!existsSync(f)) return null; if (m[2] && !readFileSync(f, 'utf8').includes('#/' + m[2])) return null;
      return { g: `Alt sayfa bağlantısı (E app · 830e4afb): ${m[1]}${m[2] ? '#/' + m[2] : ''} ayrı sayfa; canlı /app'te karşılığı yok. Hedef ölçüldü: ${m[1].slice(1)}/index.html var${m[2] ? ', #/' + m[2] + ' rotası sayfada' : ''}.` }; }],
    ...[['Evet, başla', 'E2X.onay.evet,E2X.soru.evet'], ['Revize', 'E2X.onay.revize'], ['İptal', 'E2X.onay.iptal'], ['Sen Onayla: aç', 'E2X.lead.onay'], ['Müşterileri Gör', 'E2X.lead.musteri'], ['Hazır Niş Şablonları', 'E2X.nis.dg'], ['Gmail Bağla (Ayarlar)', 'E2X.gmail.dg'], ['Test Modunu Aç', 'E2X.test.dg'], ['API Kaynaklarım', 'E2X.api.dg'], ['Ayarları Aç', 'E2X.ayar.dg']]
      .map(([ad, ids]) => [new RegExp('^button «' + ad.replace(/[()]/g, '\\$&') + '» .*class=pk '), (m, e) => e.ekran === 'E2' ? ids : null]),
    [/data-soru=/, (m, e) => e.ekran === 'E2' ? 'E2X.soru.sec,E2X.soru.gonder,E2X.soru.geri' : null],
    [/^div «» class=balon md tepki=onClick$/, { g: 'Robot balonunun tıklama dinleyicisi olay devridir (canlıda aynısı #rc-stream üstünde, :15201-15212): yalnız balondaki kod bloğunun "⧉ Kopyala" düğmesine tepki verir (E2X.md.kopya · E2X.md.pano, ölçüldü); balonun kendisine dokunmak bir şey yapmaz.' }],
    [/data-copy-code=/, (m, e) => e.ekran === 'E2' ? 'E2X.md.kopya,E2X.md.pano' : null], [/class=rc-md-(a|img)/, (m, e) => e.ekran === 'E2' ? 'E2X.md' : null],
    [/href=\/beyin|data-rc-gezin|aria-label=Görünüm|id=rc-senaryo|FF0033 anahtarı|id=rc-palet|id=rc-tema|^button «#FF0033»|^button «Mevcut \/app»|^button «▶ tekrar»|^button «[ABC] · /, { g: G_PROTO }],
    [/aria-label=Menüyü aç/, 'E1.menu'],
    [/aria-label=İş seçici|aria-label=CryptoHighway · iş değiştir/, { g: G_IS_P }],
    [/aria-label=Recla · recla\.app|aria-label=Ara$|aria-label=Yeni iş|aria-label=Yusuf|^button «(Sistemler|Robot|İşler|Onay|Aktif İşler|Sabah özeti|Yeni iş|Tümü)(»| )/, { g: G_MENU_P }],
    [/aria-label=İlk müşteri adaylarını bul/, 'E1.3,E1.3.kural'], [/aria-label=İlk taslağı hazırla/, 'E1.4'], [/aria-label=Göndermek için Gmail/, 'E1.5'],
    [/«Mail» class=cip kd-/, 'E1.durum.Mail'], [/«Test» class=cip kd-test/, 'E1.durum.Test'],
    [/«Bekleyenleri göster» class=cip/, 'E1.dene.1'], [/«Yeni müşteri adayı ara» class=cip/, 'E1.dene.2,E1.dene.2.kural'], [/«Bugünün özeti» class=cip/, 'E1.dene.3'], [/«En sıcak 3 adaya e-posta taslağı» class=cip/, 'E1.dene.4'],
    [/^button «(App Store|cryptohighway\.app|ch1\.online|Satoshi's Keyboard)» class=cip/, 'E1S.cip,E1S.sec,E1S.ayni'], [/^button «(Değiştir|MONEY IN yolunu seç)»/, { g: G_SISTEM_P }],
    [/kd-takipuyari/, 'E1M.takip4,E1M.takip4.ulas,E1M.takip4.dg,E1M.takip4.sifir'],
    [/data-dna=usp/, 'E1D.ac,E1D.kisa,E1D.dolu,E1D.kaydet'], [/data-dna=(fiyat|kanit|itiraz)/, 'E1D.ac,E1D.tam'], [/dna-kaydet/, 'E1D.kisa,E1D.dolu,E1D.kaydet,E1D.tam,E1D.ikinci'],
    [/^textarea .*aria-label=Mesaj\b/, 'E1.0,E1.6,E1.7'], [/aria-label=Temizle/, 'E1.7'], [/aria-label=Ekle\b/, 'E1.8'], [/aria-label=Sistem seç/, { g: G_SISTEMSEC_P }], [/aria-label=Sesle yaz/, 'E1.9'], [/aria-label=Mesajı ilet/, 'E1.6,E1.s'],
    [/^button «(Sohbet|Onay|Cevaplar|Müşteriler|Daha)( \d+)?» (class=sekme|aria-label=|$)/, { g: G_SEKME_P }],
    [/aria-label=Kopyala/, (m, e) => e.ekran === 'E4' ? { g: G_P4_MD } : 'E2.1'], [/aria-label=İyi(?= |$)/, (m, e) => e.ekran === 'E4' ? { g: G_P4_MD } : 'E2.2'], [/aria-label=Kötü(?= |$)/, (m, e) => e.ekran === 'E4' ? { g: G_P4_MD } : 'E2.3'],
    [/^button «Yeniden»/, (m, e) => e.ekran === 'E4' ? { g: G_P4_MD } : 'E2.4,E2.5'], [/^button «Kısalt»/, (m, e) => e.ekran === 'E4' ? { g: G_P4_MD } : 'E2.6'],
    [/^button «Daha agresif»/, (m, e) => e.ekran === 'E4' ? { g: G_P4_MD } : 'E2.7'], [/^button «Somutlaştır»/, (m, e) => e.ekran === 'E4' ? { g: G_P4_MD } : 'E2.8'],
    [/^button «Yolları gör»/, { g: G_KART_P }],
    [/^button «Bitti»|class=tb-kapat/, (m, e) => e.ekran === 'E1' ? 'E1D.kapat' : e.robot === 'marketing' ? 'E3.kapat' : 'E3.kapat.' + e.robot],
    [/^button «Adımlar»/, (m, e) => e.robot === 'marketing' ? 'E3.adimlar' : 'E3.adimlar.' + e.robot], [/^button «Kurallar»/, (m, e) => e.robot === 'marketing' ? 'E3.kural.hata,E3.kural.bos,E3.kural.satir' : 'E3.kural.satir.' + e.robot],
    [/ sira=(\d+)$/, (m, e) => e.robot === 'marketing' ? 'E3.adim.' + m[1] : `E3.adim.${e.robot}.${m[1]}`],
    [/^button «(Şu an bu robot çalışıyor|Bu robotla çalış)»/, { g: G_ROBOTSEC_P }],
    [/aria-label=Geri: Müşteriler/, 'E4.kalici.liste,E4.kalici.detay'], [/class=satis-duzenle/, 'E4.tutar.iptal,E4.tutar.degis,E4.tutar.kaldir'], [/class=skor-duzenle/, 'E4.skor,E4.skor.iptal,E4.skor.kirp,E4.skor.hata,E4.skor.kalici'],
    [/^button «(yeni|kuyruk|ulaşıldı|cevap geldi|görüşüyor|randevu|kazanıldı|kayıp)» .*class=durum-cip/, m => 'E4.durum.' + m[1]],
    [/^button «İlk mail yaz» .*class=sor-cip/, 'E4.sor.email'], [/^button «Araştır» .*class=sor-cip/, 'E4.sor.research'], [/^button «Satış açısı» .*class=sor-cip/, 'E4.sor.angle'], [/^button «Risk» .*class=sor-cip/, 'E4.sor.risk'],
    [/^button «Cevap önersin» .*class=sor-cip/, 'E4.sor.reply'], [/^button «Takip mesajı yaz» .*class=sor-cip/, 'E4.sor.followup'], [/^button «Kapama mesajı yaz» .*class=sor-cip/, 'E4.sor.close,E4.kalici.sor'], [/^button «Post-mortem analiz» .*class=sor-cip/, 'E4.sor.postmortem'], [/^button «Mail» .*class=sor-cip/, 'E4.sor.mail'],
    [/^a «Harita» href=https:\/\/www\.google\.com\/maps/, 'E4.harita'], [/^button «Recla ilk mesajı atsın/, 'E4.ilkmesaj'], [/class=dg sade tam lead-sil/, 'E4.sil,E4.sil.iptal'],
    [/class=lead-not-yaz/, 'E4.not.yaz,E4.not.oto,E4.not.kalici'], [/^button «(Notu kaydet|✓ Kaydedildi)» class=dg sade tam/, 'E4.not.kaydet,E4.not.kaydet2,E4.not.bos'],
    [/^button «(Sohbet|Ara|Randevu|Mesajlaşmayı aç|Recla ile ilerle)»/, (m, e) => e.ekran === 'E4' ? { g: G_P4_MD } : null],
    // deneme 4
    [/class=nav-dugme kd-zil/, 'E1M.sicak.zil.sayi,E1M.sicak.zil'], [/kd-toplu/, 'E1M.Y.toplu.gor,E1M.Y.toplu.iptal,E1M.Y.toplu'],
    [/^button «(Strategic Marketing|AI Automation|Business Mastery) Robot» class=cm|class=cm gecmis/, { g: G_MENU_P }],
    [/^button «[^»]* (çalışıyor|seçili)» class=cip/, { g: G_ROBOTCIP_P }],  // bulgu 11 (2 Eki): iş yokken "seçili"
    [/^button «Geri al»/, (m, e) => e.ekran === 'E1' ? 'E1M.A.geri' : null], [/^button «Taslaklara bak»/, { g: G_PARA_P }],
    [/^button «[^»]*» class=satir$/, (m, e) => e.ekran === 'E1' ? { g: G_AKTIF_P } : null], [/class=bildirim[^ ]* tepki=/, { g: G_BILDIRIM_P }],
    [/kd-kapi-dg/, (m, e) => `E1M.${e.hal[0]}.kapi.dg`], [/class=kd-bekleyen/, 'E1M.Y.bekleyen'], [/class=kd-batch/, 'E1M.A.batch'], [/class=kd-takip/, 'E1M.takip.dg'], [/class=kd-sicak-satir/, 'E1M.sicak.ac'],
    [/aria-label=Kapat\b/, (m, e) => e.ekran === 'E4' ? 'E4.kapat' : null], [/rc-not-aktar/, 'E4.tavsiye.aktar'], [/rc-not-yenile/, 'E4.tavsiye.yenile'],
    [/class=ld-kopya/, 'E4.kopya'], [/class=ld-yanitla/, 'E4.yanitla'], [/class=ld-kupa/, 'E4.kupa'], [/lead-oner/, 'E4.cevaponer'],
    [/data-yon=/, 'E4.mesaj.yon,E4.mesaj.yon.in'], [/class=lead-kanal/, 'E4.mesaj.kanal'], [/class=lead-mesaj-yaz/, 'E4.mesaj.gelen,E4.mesaj.giden'], [/lead-mesaj-kaydet/, 'E4.mesaj.bos,E4.mesaj.gelen,E4.mesaj.giden'],
    [/class=perde acik tepki=|class=tutamak tepki=/, (m, e) => e.ekran === 'E1' ? { g: G_KART_KAPAT } : null],
    [/class=perde acik tepki=/, 'E3.perde'], [/class=tutamak tepki=/, 'E3.tutamak'], [/class=sayfa itilen[^ ]* tepki=/, (m, e) => e.ekran === 'E4' ? 'E4.kaydir' : null],
    [/class=kaydir tepki=/, (m, e) => e.ekran === 'E4' ? 'E4.kaydir.asagi' : e.ekran === 'E1' ? 'E1.kaydir' : null],
  ]
};
ESLE.p.unshift(...E5_ESLE_P);
// F5 (2 Eki): P'deki adlar kelime haritasıyla değişti ("İlk müşteri adaylarını bul" → "İlk adayları bul", "Müşteriler" → "Adaylar"); P eşleyicisi her desenin
//   haritadan geçmiş karşılığını da tanır (aynı öğe, aynı adım)
ESLE.p = ESLE.p.flatMap(([re, h]) => { const k = pk(re.source); return k !== re.source ? [[re, h], [new RegExp(k, re.flags), h]] : [[re, h]]; });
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

// ── KAYNAK kapısı (tur 2 · deneme 2): canlı kaynağında dört ekranı basan kod bölgelerindeki HER etkileşimli etiket → ölçülen adım ya da yazılı gerekçe ──
// E0 envanteri yalnız ölçülen veri hâllerinde EKRANA ÇIKAN öğeleri görür; hangi veriyle çıkacağı bilinmeyen öğe orada kör kalır (doğrulayıcı üç turda üç yeni
// hâl buldu). Bu kapı veriden bağımsızdır: origin/main app/index.html (= canlı, sha yukarıda sınanır) içinde bölge başı/sonu benzersiz çapa metniyle bulunur,
// bölgedeki her <button · a · input · select · textarea> şablonu ve createElement('button'…) satırı sırayla KAYNAK_ESLE'ye sorulur. Eşleşmeyen etiket =
// ölçülmemiş (çıkış 1); eşleşen adım ADIMLAR'da ve aynı ekranda olmalı. Çapa bulunamazsa (canlı kaynağı değişti) kapı kördür (çıkış 1).
const KAYNAK_BOLGE = [
  ['E1', 'karşılama bölgesi (hydrate: son taslak çipi → karşılama balonu dinleyicileri)', "if (meta.draft_plan && meta.draft_session_id && !owner.icp) {", "console.warn('[recla] karşılama bölgesi basılamadı:'"],
  ['E1', 'satış bilgisi formu (rcSatisDnaMiniForm)', 'function rcSatisDnaMiniForm(devam){', 'window.rcSatisDnaBos = rcSatisDnaBos;'],
  ['E1', 'başlangıç kartı (rcBaslangicKarti)', 'function rcBaslangicKarti(){', '(function rcBaslangicBagla(){'],
  ['E1', 'robot seçim kartı (rcRobotSecimHtml; tur 5 doğrulayıcı B)', 'function rcRobotSecimHtml(){', 'İLK İŞ — ana sayfada yazılan'],
  ['E1', 'HIZ çizelgesi + uyum şeridi (rcCizelgeGoster · rcUyumSeridiGoster; tur 5)', 'async function rcCizelgeGoster(kap, gun){', 'async function showReportsSheet(rangeDays){'],
  ['E2', 'robot mesajı balonu (appendBubble: kopyala + geri bildirim çubuğu)', "const copyBtn = document.createElement('button');", 'div.appendChild(remix);'],
  ['E2', 'robot mesajı proaktif düğme kartı (rcInjectProactiveChips; tur 3, doğrulayıcı 1)', 'window.rcInjectProactiveChips = function(bubble) {', 'contentEl.appendChild(card);'],
  ['E2', 'robot mesajı soru listesi (renderTasklistInner; tur 3, doğrulayıcı 1)', 'function renderTasklistInner(list, qs, state, current) {', 'function advanceLatestTasklist(userText) {'],
  ['E2', 'robot balonu markdown (rcRenderMarkdown; tur 3, doğrulayıcı A)', 'function rcRenderMarkdown(src) {', 'window.rcRenderMarkdown = rcRenderMarkdown;'],
  ['E2', 'araç sonucu düğmesi (_reclaInlineActionForTool; tur 3, doğrulayıcı A)', 'function _reclaInlineActionForTool(toolName, content) {', "el.querySelector('.rc-act-chip__label').textContent = chip.label;"],
  ['E2', 'hata balonu (appendError; tur 3, doğrulayıcı A)', 'function appendError(msg, opts = {}) {', "retry.textContent = '↻ Tekrar dene';"],
  ['E3', 'robot kartı (rcRobotAc + Kurallar paneli)', 'function rcRobotAc(anahtar){', '// UYUM ŞERİDİ'],
  ['E4', 'müşteri detayı (renderLeadDetail)', 'async function renderLeadDetail(leadId) {', '\n  await renderList();\n}'],
  // tur 5 (doğrulayıcı A+B tur 4): robot çalışırken · kuyruk · sınır afişi · plan kartı · ↓ Yeni mesaj · sohbet motorunun geri kalanı. 5. öğe: bölgeye özel eşleme
  //   (genel KAYNAK_ESLE'den önce sorulur). Ekran "E1|E5" = öğe iki ekranın adımına bağlanabilir. Bölgeler sırayla taranır; önceki bölgenin içindeki etiket tekrar sayılmaz.
  ['E5', 'ilerleme paneli (appendProgressPanel; tur 5)', 'function appendProgressPanel(opts = {}) {', 'function _rcFmtElapsed(s) {', [[/data-rc-cancel/, 'E5.iptal,E5.iptal.arac']]],
  ['E5', 'plan kartı + kanal bağlama kartı (appendPlanCard · appendChannelBindCard; tur 5)', 'function appendPlanCard(plan, business) {', 'async function approveReclaPlan(', [[/./, { g: 'G_PLAN' }]]],
  ['E5', 'sınır afişi (appendCapBanner; tur 5)', 'function appendCapBanner(payload) {', 'let busy = false;', [[/./, { g: 'G_CAP' }]]],
  ['E5', 'kuyruk (renderQueue; tur 5)', 'function renderQueue() {', 'window._reclaQueueSize = () => messageQueue.length;', [[/data-mq-skip/, 'E5.kuyruk.atla'], [/data-qedit=/, 'E5.kuyruk.duzenle,E5.kuyruk.iki'], [/data-qdel=/, 'E5.kuyruk.sil']]],
  ['E5', 'gönderim (send: meşgulken kuyruk · İptal · bitişte kuyruk notu; tur 5)', 'async function send(text) {', "form.addEventListener('submit', (e) => {", [[/id="rc-queue-send-next"/, 'E5.not.gonder'], [/id="rc-queue-clear"/, 'E5.not.sil']]],
  ['E1|E5', 'sohbet akışı + yazma kutusu işaretlemesi (↓ Yeni mesaj · onay bandı · kutu; tur 5)', '<div class="rc-stream" id="rc-stream"></div>', '</form>',
    [[/id="rc-jump"/, 'E5.asagi,E5.asagi.tik,E5.asagi.el'], [/id="rc-bell"/, 'E1M.Y.zil'], [/id="composerInput"/, 'E1.0,E1.6,E1.7'], [/id="composerClear"/, 'E1.7'], [/id="rc-plus"/, 'E1.8'], [/id="rc-attach-input"/, 'E1.8'], [/id="rc-mic"/, 'E1.9'], [/id="composerSend"/, 'E1.6,E1.s']]],
  ['E2|E5', 'sohbet motorunun kalanı (yazma kutusu IIFE :15137-17243: / komutları · @ müşteri · görsel eki · öteki bölgelerin dışında kalan her etiket; tur 5)', "const jumpBtn = $('rc-jump');", "dragDepth = 0;\n      compForm.classList.remove('rc-drag-over');",
    [[/data-slash-i=/, 'E5.slash.tik,E5.slash.sohbet'], [/data-mention-i=/, 'E5.mention.tik,E5.mention'], [/rc-att__del/, { g: 'G_ATT' }], [/rc-bub__img-link/, { g: 'G_IMG' }]]],
];
// tur 5 gerekçeleri (bölgeye özel eşlemede adla anılır)
const G5 = {
  G_PLAN: 'Yalnız hedef kitlesi boş kullanıcının ilk sohbetinde (/onboard) sunucu plan_ready gönderince basılır (canlı :16694-16712 → appendPlanCard :15976; onaydan sonra kanal bağlama kartı appendChannelBindCard :16197). Hedef kitle boşken canlı ana ekranı açmaz, "Üç satır, sonra arıyorum" kayıt formu çıkar (G_ONB): korunan dört ekranın dışında, kayıt akışı. P\'de işi olmayan üyenin kayıt akışı B (#b · #b-karsilama · #b-fikir · #b-kuruluyor), hazır işini bağlayan üyeninki C (#c …); bu ekranlar 64 hücrenin /app satırlarında ölçülür.',
  G_CAP: 'Yalnız sunucu günlük kullanım sınırına varınca basılır: HTTP 429 daily_cap_hit (canlı :16588-16596) ya da SSE cap_hit (:16742-16747); afişin tek düğmesi sunucunun verdiği cta (yeni sohbet ya da bir sayfa). P\'de sunucu ve kullanım sayacı yok, cevap sayfada yazılır: sınır hâli doğmaz ve uydurulmaz (anayasa kural 12: gerçek veri, sahte canlılık yok).',
  G_ATT: 'Görsel eki şeridi: + ile seçilen, yapıştırılan (:17207) ya da sürükle-bırakılan (:17215) görsel Supabase Storage\'a yüklenince basılır (canlı ingestFiles :17160 · renderAttachments :17124). P\'de + "Bağlam ekle" kartını açar (E1.8 gerekçesi: PB v2 yazma kutusu, S3/S4); P\'de depolama yok, yükleme olmaz.',
  G_IMG: 'Kullanıcı balonundaki görsel bağlantısı: yalnız mesaj yüklenmiş görselin "[Görsel: URL]" satırıyla başlarsa basılır (send :16464-16466 → appendBubble :15351). P\'de görsel yükleme yok (G_ATT).',
};
const G_ONB = 'Yalnız hedef kitlesi boş kullanıcıda basılır (owner.icp boş: "Selam, ben Recla" ve "İlk sistemi kur" kartlarının örnek cümle düğmeleri, "Son taslak" çipi; karşılama cümlesi o dalda basılmaz, return :12311). O hâlde canlı ana ekranı açmaz, "Üç satır, sonra arıyorum" kayıt formunu gösterir (E1O.kapi, ölçüldü). Korunan karşılama ekranının parçası değil; P\'de iş kurma B ve C akışları (S14).';
const G_GIRIS = 'Giriş yapılmamış ekran: başlangıç kartı bu içerikle yalnız oturum yokken basılır (rcBaslangicKarti :5261-5275). Korunan dört ekran girişli ekranlar; P\'nin giriş ekranı ayrı bir ekran (#a-giris), bu maddenin dışında.';
const G_BAS = 'Ölü kod: "örnek iş kartları" (data-rc-bas, RC_BASLANGICLAR) rcBaslangicKarti içinde return :5381\'den sonra (eslint no-unreachable :5383); hiçbir hâlde basılmaz. (Tur 5 doğrulayıcı B: önceki metin "girişli kullanıcıda kart ekranda kalmaz" diyordu, yanlıştı: "+ Yeni sohbet" sonrası akış boşken ROBOT SEÇ / ÇALIŞAN ROBOT kartı çıkar; o düğmeler artık E1B.* adımlarına bağlı.)';
const G_CZ = 'HIZ çizelgesi (rcCizelgeGoster :5701-5760): yalnız metin ve liste, etkileşimli öğe yok. P\'de kendi kaydından (müşteriler, Onay paketleri) canlının zaman_cizelgesi kurallarıyla basılır (tur 5 doğrulayıcı B 7. tur: önceki "P\'de kayıt yok" metni yanlıştı); satırlı hâl E1B.hiz ile ölçülür.';
const G_UYUM = 'Uyum şeridi "Eksikleri doldur" (rcUyumSeridiGoster :5774-5832): yalnız sunucunun uyum_durumu() cevabı gönderim kapısını KAPALI derse basılır (fonksiyon yoksa ya da kapı açıksa çıkmaz :5779-5786). P\'de sunucu yok, gönderim yok (test modu): şerit doğmaz.';
const G_OLU_TAKIM = 'Ölü kod: elle takım kurucunun dinleyicileri var (:12975-13040) ama karşılama şablonunda (:12808-12826) data-team-builder ve data-team-manual öğesi yok (canlı kaynağında bu iki ad yalnız querySelector satırlarında geçiyor; sayıldı). Blok hiçbir veriyle çalışmaz, düğme basılmaz.';
const tumAdim = on => ADIMLAR.filter(a => a.id.startsWith(on)).map(a => a.id).join(',');
const KAYNAK_ESLE = [
  [/createElement\(button\) rc-draft-chip|data-onb-sample|data-onb-presets|rc-onb-intro__chip/, { g: G_ONB }],
  [/id="rc-mailgate-btn"/, 'E1M.Y.kapi.dg,E1M.A.kapi.dg'],
  [/data-step="lead"/, 'E1.3,E1.3.kural'], [/data-step="batch"/, 'E1.4,E1D.ac'], [/data-step="email"/, 'E1.5'],
  [/data-qp=/, 'E1Q.yok,E1Q.yok.A'], [/data-team-go/, 'E1P.takim,E1P.takim.dg'], [/data-pace/, 'E1P.hiz,E1P.hiz.dg'],
  [/data-followup-empty/, 'E1M.takip.dg'], [/data-batch-empty/, 'E1M.A.batch'], [/data-hot-lead/, 'E1M.sicak.ac'], [/data-followup-now/, 'E1M.takip4,E1M.takip4.ulas,E1M.takip4.dg,E1M.takip4.sifir'],
  [/data-go-pending/, 'E1M.Y.bekleyen'], [/data-go-reach/, 'E1R.cip,E1R.dg'],
  [/data-core-act="settings".*title="Mail kanalı"/, 'E1.durum.Mail'], [/data-core-act="settings".*Gemini/, 'E1K.cip,E1K.dg'], [/data-core-act="settings".*Test modu/, 'E1.durum.Test'],
  [/data-switch-sys/, 'E1S.cip,E1S.sec,E1S.ayni'],
  [/data-prefill="Bekleyen/, 'E1.dene.1'], [/data-prefill="\$\{icpSnippet/, 'E1.dene.2,E1.dene.2.kural'], [/data-prefill="Bugün ne oldu/, 'E1.dene.3'], [/data-prefill="En sıcak 3/, 'E1.dene.4'],
  [/data-tag-rm/, { g: G_OLU_TAKIM }],
  [/data-dna="\$\{k\}"/, 'E1D.ac,E1D.kisa,E1D.dolu,E1D.kaydet,E1D.tam'], [/data-dna-kaydet/, 'E1D.kisa,E1D.dolu,E1D.kaydet,E1D.tam,E1D.ikinci'],
  [/rc-ilkis-input|data-rc-bas-giris/, { g: G_GIRIS }], [/data-rc-robot-degis/, 'E1B.degis'], [/data-rc-akt-kural/, 'E1B.kural,E1B.kural.gizle'], [/data-rc-akt-adim=/, 'E1B.adim'], [/data-rc-bas=/, { g: G_BAS }],
  [/data-rc-sec=/, 'E1B.kart,E1B.sec,E1B.sec.automation,E1B.sec.business'], [/data-uyum-git/, { g: G_UYUM }],
  [/^createElement\(button\) $/, () => tumAdim('E2X.') .split(',').filter(x => /\.(evet|revize|iptal|onay|musteri|dg)$/.test(x)).join(',')],  // düğme kartı (sınıfsız düğme, mkBtn)
  [/data-task-idx=/, 'E2X.soru.sec,E2X.soru.gonder,E2X.soru.geri'],
  [/data-copy-code/, 'E2X.md.kopya,E2X.md.pano'], [/rc-md-a|rc-md-img/, 'E2X.md'],
  [/createElement\(button\) rc-act-chip/, { g: 'Yalnız robot sunucuda bir ARAÇ çalıştırıp akışa araç sonucu (tool_result) yazınca basılır (canlı :16688 → _reclaInlineActionForTool :15893-15946): "N lead listede: Müşterilere git ›" · "Onay Kuyruğunda hazır: incele & onayla" · "Raporlara git". P\'de sunucu ve araç yok, sohbet cevabı sayfada yazılır; aynı işin P karşılığı aday bulma kartı (Müşterilere ekle) ve "N taslak Onay\'a düştü" bildirimi (dokununca Onay; E1M.Y.bekleyen ile ölçüldü). Rapor ekranı P\'de yok.' }],
  [/createElement\(button\) rc-error__retry/, { g: 'Yalnız sohbet isteği ağ ya da sunucu hatasıyla düşünce basılır (canlı appendError :16279-16300; son istemi yeniden gönderir). P\'de sohbet sunucuya gitmez (cevap sayfada yazılır), bu hata hâli doğmaz.' }],
  [/createElement\(button\) rc-bub__copy/, 'E2.1'], [/data-fb="up"/, 'E2.2'], [/data-fb="down"/, 'E2.3'], [/data-rx="rewrite"/, 'E2.4,E2.5'], [/data-rx="shorter"/, 'E2.6'], [/data-rx="aggressive"/, 'E2.7'], [/data-rx="concrete"/, 'E2.8'],
  [/data-rc-adim=/, () => tumAdim('E3.adim.')], [/data-rc-sek="adim"/, 'E3.adimlar,E3.adimlar.automation,E3.adimlar.business'], [/data-rc-sek="kural"/, 'E3.kural.hata,E3.kural.bos,E3.kural.satir,E3.kural.satir.automation,E3.kural.satir.business'],
  [/data-reply-msg/, 'E4.yanitla'], [/data-mark-won/, 'E4.kupa'], [/data-copy-msg/, 'E4.kopya'], [/data-back/, 'E4.kalici.liste,E4.kalici.detay'], [/data-edit-score/, 'E4.skor,E4.skor.iptal,E4.skor.kirp,E4.skor.hata,E4.skor.kalici'],
  [/data-edit-sold/, 'E4.tutar.iptal,E4.tutar.degis,E4.tutar.kaldir'], [/data-tip-act/, 'E4.tavsiye.aktar'], [/data-tip-refresh/, 'E4.tavsiye.yenile'], [/data-tip-gen/, 'E4.tavsiye'],
  [/href="tel:|href="\$\{esc\(waUrl\)\}"|href="\$\{esc\(mailtoUrl\)\}"|href="\$\{esc\(lead\.website\)\}"/, 'E4K.baglanti'], [/href="\$\{esc\(mapsUrl\)\}"/, 'E4.harita'],
  [/data-status="\$\{s\}"/, () => tumAdim('E4.durum.') + ',E4.kazanildi.tutar'],
  [/data-quick="\$\{f\.k\}"/, 'E4.sor.email,E4.sor.followup,E4.sor.reply,E4.sor.close,E4.sor.postmortem,E4.kalici.sor'], [/data-quick="\$\{k\}"/, 'E4.sor.research,E4.sor.angle,E4.sor.risk,E4.sor.mail'],
  [/data-quick="wa"/, 'E4K.sor,E4K.wa'], [/data-quick="call"/, 'E4K.sor,E4K.tel'],
  [/data-recla-reply/, 'E4.cevaponer'], [/data-recla-first/, 'E4.ilkmesaj'], [/data-lead-delete/, 'E4.sil,E4.sil.iptal'],
  [/data-manual-channel|data-manual-content/, 'E4K.elle,E4K.elle.iptal,E4K.elle.gonder'], [/data-manual-send/, 'E4K.elle,E4K.elle.bos,E4K.elle.iptal,E4K.elle.gonder'],
  [/data-notes/, 'E4.not.yaz,E4.not.oto,E4.not.kalici'], [/data-save-notes/, 'E4.not.kaydet,E4.not.kaydet2,E4.not.bos'],
  [/data-dir=/, 'E4.mesaj.yon,E4.mesaj.yon.in'], [/data-msg-channel/, 'E4.mesaj.kanal'], [/data-msg-body/, 'E4.mesaj.gelen,E4.mesaj.giden'], [/data-save-msg/, 'E4.mesaj.bos,E4.mesaj.gelen,E4.mesaj.giden'],
];
const kaynakSatir = [];
const kaynakKapsam = [];  // tur 5: taranmış bölgeler (mutlak konum); sonraki bölge bunların içindeki etiketi yeniden saymaz
{ const src = readFileSync(process.env.KAYNAK_SRC || join(MAIN, 'app/index.html'), 'utf8');  // KAYNAK_SRC: kırmızı örnek (bozulmuş kopya) yalnız bu kapıya
  for (const [ekran, ad, bas, son, ozel] of KAYNAK_BOLGE) {
    const i = src.indexOf(bas), j = i < 0 ? -1 : src.indexOf(son, i + bas.length);
    if (i < 0 || src.indexOf(bas, i + 1) >= 0 || j < 0) { kaynakSatir.push({ ekran, bolge: ad, etiket: 'KÖR: bölge çapası ' + (i < 0 ? 'bulunamadı' : j < 0 ? 'sonu bulunamadı' : 'tek değil') + ': ' + bas.slice(0, 60), eslenmemis: true }); continue; }
    const govde = src.slice(i, j), satirNo = k => src.slice(0, i + k).split('\n').length, bulunan = [];
    for (const m of govde.matchAll(/<(button|a|input|select|textarea)\b((?:[^>"']|"[^"]*"|'(?=[^>]*=)[^']*')*)>/g)) bulunan.push([m.index, ('<' + m[1] + m[2] + '>').replace(/\sstyle="[^"]*"/g, '').replace(/\s+/g, ' ')]);
    // tur 5: ham sayım. Etiket içinde ${…} ya da tırnak varsa yukarıdaki desen kaçırabiliyordu (canlı :12800 data-switch-sys · :12821 data-prefill · :16221 data-bind);
    //   her "<button|a|input|select|textarea" başlangıcı etiket olur: desen yakalamadıysa satırın kendisi (200 harf) sorulur.
    const yakalanan = new Set(bulunan.map(x => x[0]));
    // etiketin sonu: ${…} derinliği ve tırnak dışındaki ilk ">" (sonraki etiketin özniteliği bu etikete karışmasın)
    const etiketSonu = k => { let d = 0, q = null; for (let x = k; x < Math.min(govde.length, k + 600); x++) { const ch = govde[x];
      if (q) { if (ch === q && govde[x - 1] !== '\\') q = null; continue; } if (ch === '"' || ch === "'" || ch === '`') { if (d === 0 && ch === '`') return x; q = ch; continue; }
      if (ch === '$' && govde[x + 1] === '{') { d++; x++; continue; } if (ch === '}' && d > 0) { d--; continue; } if (ch === '>' && d === 0) return x + 1; } return k + 200; };
    for (const m of govde.matchAll(/<(button|a|input|select|textarea)\b/g)) if (!yakalanan.has(m.index)) bulunan.push([m.index, 'ham: ' + govde.slice(m.index, etiketSonu(m.index)).replace(/\sstyle="[^"]*"/g, '').replace(/\s+/g, ' ')]);
    for (const m of govde.matchAll(/createElement\('(button|a|input|select|textarea)'\)/g)) { const c = govde.slice(m.index, m.index + 400).match(/className = '([^']+)'/); bulunan.push([m.index, `createElement(${m[1]}) ${c ? c[1] : ''}`]); }
    for (const m of govde.matchAll(/createElement\("(button|a|input|select|textarea)"\)|\bel\(["'](button|a|input|select|textarea)["']/g)) bulunan.push([m.index, 'ham: ' + govde.slice(m.index, m.index + 160).split('\n')[0]]);  // çift tırnak · el() yardımcısı
    const ekranlar = ekran.split('|'), onceki = kaynakKapsam.slice(); kaynakKapsam.push([i, j]);
    for (const [k, etiket] of bulunan.sort((a, b) => a[0] - b[0])) {
      if (onceki.some(([a, z]) => i + k >= a && i + k < z)) continue;  // önceki bölgede sayıldı
      let x = { eslenmemis: true };
      for (const [re, h] of [...(ozel || []), ...KAYNAK_ESLE]) { if (!re.test(etiket)) continue; const v = typeof h === 'function' ? h() : h;
        if (typeof v === 'object') { x = { gerekce: G5[v.g] || v.g }; break; }
        const ids = v.split(',').filter(Boolean), yok = ids.filter(id => !ADIM_ID.has(id)), baska = ids.filter(id => !ekranlar.includes(ADIM_EKRAN.get(id)));
        x = !ids.length ? { hata: 'adım listesi boş' } : yok.length ? { hata: 'adım yok: ' + yok.join(',') } : baska.length ? { hata: `adım başka ekranın (${ekran} öğesi): ` + baska.join(',') } : { adim: ids.length > 8 ? `${ids.length} adım: ${ids[0]} … ${ids[ids.length - 1]}` : ids.join(' · ') }; break; }
      kaynakSatir.push({ ekran, bolge: ad, satir: satirNo(k), etiket: etiket.slice(0, 170), ...x });
    }
  }
  const kotu = kaynakSatir.filter(x => x.eslenmemis || x.hata);
  console.log(`KAYNAK ${KAYNAK_BOLGE.length} bölge · ${kaynakSatir.length} etiket · adıma bağlı ${kaynakSatir.filter(x => x.adim).length} · gerekçeli ${kaynakSatir.filter(x => x.gerekce).length} · bağlanmayan ${kotu.length}`);
  for (const x of kotu) console.log(`     ${x.hata ? 'HATA ' + x.hata : 'ÖLÇÜLMEMİŞ'} · ${x.ekran} :${x.satir || '?'} ${x.etiket}`);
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
  env_ekran: envSatir.length, env_canli: envTum.filter(x => x.taraf === 'canli').length, env_p: envTum.filter(x => x.taraf === 'p').length, env_adim: envTum.filter(x => x.adim).length, env_gerekce: envTum.filter(x => x.gerekce).length, env_olculmemis: envTum.filter(x => x.eslenmemis || x.hata).length,
  kaynak_bolge: KAYNAK_BOLGE.length, kaynak_etiket: kaynakSatir.length, kaynak_adim: kaynakSatir.filter(x => x.adim).length, kaynak_gerekce: kaynakSatir.filter(x => x.gerekce).length, kaynak_olculmemis: kaynakSatir.filter(x => x.eslenmemis || x.hata).length }, satirlar, envanter: envSatir, kaynak: kaynakSatir };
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
process.exit(sonuc.sayim.gerekcesiz || sonuc.sayim.kor || sonuc.sayim.dosya_farkli || sonuc.sayim.env_olculmemis || sonuc.sayim.kaynak_olculmemis || !kunye.kural.esit ? 1 : 0);
