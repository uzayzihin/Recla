// KİKS §EM: yayından hemen önce bütün kamu HTML'lerine tek çıktı süzgeci (tools/kur/kamu_suzgec.py). Depodaki kaynak sayfa değişmez
// (kilitler açılmaz, EM2); yayına süzülmüş kopyası (_yayin/<yol>.htm) gider: ham kaynak .vercelignore'da, adresi vercel.json'da _yayin'e yazılır.
// EM4: yayın kümesinde ham kaynak kimliği · ders başlığı · kaynak alıntısı → RET. Kapsam dışı: app/** (/app kabuk süzgeci PR #203 · §EH3).
//   node --test test/kamu-suzgec.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, readdirSync, statSync, mkdtempSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import { spawnSync, execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { createHash, createHmac } from 'node:crypto';
import { kimlikIz } from './robots-kaynak-kimligi.test.mjs';
import { TUZ_YOK } from './_tuz.mjs';

const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const oku = (f) => readFileSync(path.join(KOK, f), 'utf8');
const DISI = /^(?:tools|test|docs|outputs|infra|n8n|n8n-workflows|supabase|wa-worker|geo\/system-builder|palet|pb|_arsiv|\.github|node_modules|_yayin|app)\//;   // _arsiv/ bütünüyle yayın dışı (§EN2; EK 46: _arsiv/app-20261019)
const BLOK = /# KAMU SÜZGECİ · otomatik[^\n]*\n([\s\S]*?)# \/KAMU SÜZGECİ/;
const gizli = () => new Set((oku('.vercelignore').match(BLOK) || ['', ''])[1].split('\n').map((x) => x.trim().replace(/^\//, '')).filter(Boolean));
const yayinKopya = (d = '_yayin', uz = '.htm') => existsSync(path.join(KOK, d)) ? readdirSync(path.join(KOK, d)).flatMap((x) => {
  const p = path.join(d, x);
  return statSync(path.join(KOK, p)).isDirectory() ? yayinKopya(p, uz) : p.endsWith(uz) ? [p] : [];   // kopya .htm (tarayıcılar *.html gezer)
}) : [];
const TUR = { '.js': 'application/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8', '.md': 'text/markdown; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml' };
const url = (rel) => rel === 'index.html' ? '/' : rel.endsWith('/index.html') ? '/' + rel.slice(0, -11) : '/' + rel.replace(/\.html$/, '');
// çip metni de sayılır: desene uymayan kimlik (RPM72U4M · 01M080C5) çipte görünür
const cipHam = (h) => [...h.matchAll(/<code class="k"[^>]*>\s*([A-Za-z0-9]{4,40})(?: · [^<]*)?\s*<\/code>/g)].map((m) => m[1]);
const capaHam = (h) => [...h.matchAll(/href="[^"#]*#k-((?!kz[0-9a-f]{8}-)[A-Za-z0-9]{4,40})-\d+"/g)].map((m) => m[1]);
const sorunlar = (f, h) => [...kimlikIz(h).map((x) => `${f}: kimlik ${x.slice(0, 50)}`), ...cipHam(h).map((x) => `${f}: çip ${x}`), ...capaHam(h).map((x) => `${f}: çapa ${x}`)];

const yayin = () => {
  const g = gizli();
  const kaynak = execFileSync('git', ['ls-files', '*.html'], { cwd: KOK, encoding: 'utf8' }).split('\n').filter((f) => f && !DISI.test(f) && existsSync(path.join(KOK, f)));
  return [...kaynak.filter((f) => !g.has(f)), ...yayinKopya()];
};

test('EM4 · yayın kümesinde (gizlenmeyen kaynak + _yayin kopyası) ham kaynak kimliği 0: görünür · çip · çapa bağı', () => {
  const s = yayin().flatMap((f) => sorunlar(f, oku(f)));
  assert.deepEqual(s.slice(0, 8), [], `toplam ${s.length}`);
});

test('EM4 kırmızı: _yayin kopyasına "XWobK9US" çipi ya da ham çapa girerse RET; kaynak (gizli) sayfa ham kalır (kilit açılmaz)', () => {
  const k = yayinKopya();
  assert.ok(k.length >= 80, `_yayin kopyası ${k.length}`);
  const h = oku(k[0]);
  assert.ok(sorunlar('x', h.replace('</body>', '<p><code class="k">XWobK9US</code></p></body>')).length >= 1);
  assert.ok(sorunlar('x', h.replace('</body>', '<a href="/cevap/x#k-a0GjG6td-1">x</a></body>')).length >= 1);
  const g = [...gizli()];
  assert.ok(g.some((f) => sorunlar(f, oku(f)).length), 'kaynak sayfalar ham kalmalı (EM2: üretici ve kilit değişmez)');
});

test('EM2 · düzen: her _yayin kopyasının ham kaynağı depoda + .vercelignore bloğunda + yeniden yazım genel kurallardan önce + kopya güncel (kaynak özeti)', () => {
  const g = gizli(), k = yayinKopya().map((f) => f.slice('_yayin/'.length).replace(/\.htm$/, '.html'));
  const v = JSON.parse(oku('vercel.json')).rewrites;
  const yayinYaz = v.map((r, i) => [r, i]).filter(([r]) => r.destination.startsWith('/_yayin/'));
  const sorun = [];
  for (const rel of k) {
    if (!existsSync(path.join(KOK, rel))) sorun.push(`${rel}: ham kaynak yok`);
    if (!g.has(rel)) sorun.push(`${rel}: .vercelignore'da değil (ham yayına gider)`);
    if (!v.some((r) => r.source === url(rel) && r.destination === `/_yayin/${rel.replace(/\.html$/, '.htm')}`)) sorun.push(`${rel}: yeniden yazım yok`);
  }
  // HTML dışı kopya (KİKS §EN2): <yol> → _yayin/<yol>.kamu · yeniden yazım · uzantının içerik türü başlığı · kaynak özeti
  const ek = yayinKopya('_yayin', '.kamu').map((f) => f.slice('_yayin/'.length, -'.kamu'.length));
  const vh = JSON.parse(oku('vercel.json')).headers;
  for (const rel of ek) {
    if (!g.has(rel)) sorun.push(`${rel}: .vercelignore'da değil`);
    if (!v.some((r) => r.source === '/' + rel && r.destination === `/_yayin/${rel}.kamu`)) sorun.push(`${rel}: yeniden yazım yok`);
    const tur = TUR[path.extname(rel)];
    if (!tur || !vh.some((h) => h.source === '/' + rel && h.headers.some((x) => x.key === 'Content-Type' && x.value === tur))) sorun.push(`${rel}: içerik türü başlığı yok`);
    const oz = createHash('sha256').update(readFileSync(path.join(KOK, rel))).digest('hex');
    const c = oku(`_yayin/${rel}.kamu`);
    const ko = /\.json$/.test(rel) ? JSON.parse(c)._meta?.kamu_kaynak : (c.match(/recla-kaynak: ([0-9a-f]{64})/) || [])[1];
    if (ko !== oz) sorun.push(`${rel}: kopya bayat`);
  }
  for (const rel of g) if (!k.includes(rel) && !ek.includes(rel)) sorun.push(`${rel}: gizli ama _yayin kopyası yok (adres 404 olur)`);
  // bayatlık (tuz gerekmez): kopyadaki kaynak özeti = bugünkü ham kaynağın sha256'sı; kaynak değişip süzgeç koşmazsa kırmızı
  for (const rel of k) {
    const m = oku(`_yayin/${rel.replace(/\.html$/, '.htm')}`).match(/<meta name="recla-kaynak" content="([0-9a-f]{64})">/);
    const oz = createHash('sha256').update(readFileSync(path.join(KOK, rel))).digest('hex');
    if (!m) sorun.push(`${rel}: kopyada kaynak özeti yok`); else if (m[1] !== oz) sorun.push(`${rel}: kopya bayat (python3 tools/kur/kamu_suzgec.py --uygula)`);
  }
  // kırmızı: kaynak bir bayt değişince özet tutmaz
  const r0 = k[0], m0 = oku(`_yayin/${r0.replace(/\.html$/, '.htm')}`).match(/content="([0-9a-f]{64})"/);
  if (m0 && createHash('sha256').update(readFileSync(path.join(KOK, r0)) + ' ').digest('hex') === m0[1]) sorun.push('kırmızı: bayatlık yakalanmadı');
  const ilkGenel = v.findIndex((r) => !r.destination.startsWith('/_yayin/'));
  if (yayinYaz.some(([, i]) => i > ilkGenel)) sorun.push('_yayin yeniden yazımı genel kuraldan sonra');
  assert.deepEqual(sorun.slice(0, 8), []);
});

// Tuz (kasa) ve ders haritası/Masters yalnız bu makinede: _yayin güncel mi + ders başlığı 0 + ham dosyada birebir alıntı 0 + kırmızı örnekler
const HAM = ['Bilinc/orkestra/ders-haritasi', 'Masters'].every((d) => [1, 2, 3, 4].some((n) => existsSync(path.join(KOK, '../'.repeat(n), d))));
test('EM · kamu_suzgec --sina: _yayin güncel · başlık 0 · alıntı 0 · kırmızı (çip · B63 · başlık · sözlük) süzülür',
  { skip: !HAM ? 'ders haritası / Masters bu makinede yok' : TUZ_YOK, timeout: 600000 }, () => {
    const r = spawnSync('python3', ['tools/kur/kamu_suzgec.py', '--sina'], { cwd: KOK, encoding: 'utf8', timeout: 590000 });
    assert.equal(r.status, 0, r.stderr.slice(-1500));
    assert.match(r.stderr, /GEÇTİ/);
  });

// Denetçi #206 r7: boşluksuz yazılmış sözlük (window.RC_SOZ={…}) desene uymadığı için 12 kopyada 174 ham alıntı balonda kalmıştı ve
// görünür-only sınama CI'da kördü. Haritasız kırmızı (CI'da koşar): yayındaki betik sözlüklerinde (boşluk-esnek) ve JSON kopyanın kaynak
// satırlarında 7+ kelimelik İngilizce dizi 0; alıntı alanı yalnız etiket. Kırmızı: taban 00924c5f kopyalarında ≥ 150.
const ING = /(?:[A-Za-z][A-Za-z'’]*[\s,.;:!?—–-]+){5,}[A-Za-z][A-Za-z'’]*/;   // §EN4: 6+ kelime
const ETIKET = /^(?:Dayanağı var|Doğrulandı · \d+ dayanak)$/;
const sozlukIng = (h) => [...h.matchAll(/window\.RC_(?:KIMLIK|SOZ)\s*=\s*(\{.*?\});/gs)]
  .flatMap((m) => Object.values(JSON.parse(m[1]))).filter((v) => ING.test(String(v))).length;
test('EK 12 · betik sözlükleri (boşluk-esnek) ve app-hizmet kopyası: 7+ kelimelik İngilizce dizi 0, alıntı alanı etiket; kırmızı: taban 00924c5f ≥ 150', () => {
  const kopya = [...yayinKopya(), ...yayinKopya('_yayin', '.js.kamu')];
  const html = kopya.reduce((n, f) => n + sozlukIng(oku(f)), 0);
  assert.equal(html, 0, 'sözlükte alıntı');
  // app-hizmet: kopya varsa kopya, yoksa sunulan dosya (EK 46: #220'nin kendi süzgeci kaynak[] → kaynak_sayisi; kamu süzgecine iş kalmadı, kopya yok)
  const ap = existsSync(path.join(KOK, '_yayin/assets/app-hizmet.json.kamu')) ? '_yayin/assets/app-hizmet.json.kamu' : 'assets/app-hizmet.json';
  const j = JSON.parse(oku(ap)), rk = Object.values(j.robot_kartlari);
  const kaynak = rk.flatMap((r) => r.kaynak || []);
  if (kaynak.length) assert.deepEqual(kaynak.filter((k) => !ETIKET.test(k.alinti) || k.ad !== 'Kaynak İzi' || !/^kz[0-9a-f]{8}$/.test(k.kimlik) || 'satir' in k).slice(0, 3), []);
  else assert.ok(rk.reduce((n, r) => n + (r.kaynak_sayisi || 0), 0) > 50, 'dayanak sayısı');
  assert.equal(sozlukIng(oku(ap)), 0, 'app-hizmet: 7+ kelimelik İngilizce dizi');
  const t = execFileSync('git', ['ls-tree', '-r', '--name-only', '00924c5f', '_yayin'], { cwd: KOK, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).split('\n').filter(Boolean);
  const taban = t.reduce((n, f) => n + sozlukIng(execFileSync('git', ['show', `00924c5f:${f}`], { cwd: KOK, encoding: 'utf8' })), 0);
  assert.ok(taban >= 150, `kırmızı: taban ${taban}`);
});

// KİKS §EN5 (#85 hükmü): §EM4 kırmızısı BÜTÜN yayın dosyalarına (adresi 200 dönen HTML · JS · JSON · prototip · _yayin kopyası). Haritasız ve
// tuzsuz (CI'da koşar): ölçü depodaki ham sözlük tools/kur/kimlikler3.js (yayında değil; adresi takma adlı kopyaya gider): anahtarı (ham kimlik ·
// kaynak adı) · RC_KIMLIK değerinin ders başlığı · RC_SOZ değerinden 6 kelimelik pencere · anahtardan tuzsuz türetilen takma ad → RET.
// Kapsam dışı yalnız app/** (/app kabuk süzgeci §EH3, PR #203) ve Recla ana logosundaki çizim (>KPnYjr42</text>, kaynak_kimlik.GIZLI).
const S3 = Object.fromEntries([...oku('tools/kur/kimlikler3.js').matchAll(/window\.RC_(KIMLIK|SOZ)\s*=\s*(\{.*?\});/gs)].map((m) => [m[1], JSON.parse(m[2])]));
const ANAHTAR = [...new Set([...Object.keys(S3.KIMLIK), ...Object.keys(S3.SOZ)])].filter((k) => k.length >= 8).sort((a, b) => b.length - a.length);
const kac = (x) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const ANAHTAR_RE = new RegExp('(?<![\\w-])(?:' + ANAHTAR.map(kac).join('|') + ')(?![\\w-])', 'g');
const BASLIK = [...new Set(Object.values(S3.KIMLIK).map((v) => String(v).split(' · ')[0].trim()).filter((v) => v.length >= 14))];
const katla = (t) => t.toLowerCase().replace(/[’‘]/g, "'").replace(/[^a-z0-9']+/g, ' ').trim().split(' ').filter(Boolean);
const pencere = (w) => w.slice(0, Math.max(0, w.length - 5)).map((_, i) => w.slice(i, i + 6).join(' '));
const ALTI = new Set(Object.values(S3.SOZ).flatMap((v) => pencere(katla(String(v)))));
const TUZSUZ = new Set(ANAHTAR.flatMap((k) => [...['sha256', 'sha1', 'md5'].map((a) => createHash(a).update(k).digest('hex')), createHmac('sha256', '').update(k).digest('hex')].map((x) => 'kz' + x.slice(0, 8))));
export function en5(f, h) {
  const t = h.replaceAll('>KPnYjr42</text>', '><');
  const s = [];
  const k = t.match(ANAHTAR_RE);
  if (k) s.push(`${f}: ham kimlik ${k.length} (${k[0]})`);
  const b = BASLIK.find((x) => t.includes(x));
  if (b) s.push(`${f}: ders başlığı (${b.slice(0, 30)})`);
  const a = pencere(katla(t)).find((x) => ALTI.has(x));
  if (a) s.push(`${f}: alıntı «${a}»`);
  const z = (t.match(/kz[0-9a-f]{8}/g) || []).find((x) => TUZSUZ.has(x));
  if (z) s.push(`${f}: tuzsuz takma ad ${z}`);
  return s;
}
const kamuListe = () => execFileSync('python3', ['tools/kur/kamu_suzgec.py', '--liste'], { cwd: KOK, encoding: 'utf8' }).split('\n').filter((f) => f && !f.startsWith('app/'));
test('EN5 · bütün yayın dosyaları (HTML · JS · JSON · prototip): ham kimlik · ders başlığı · 6+ kelimelik kaynak cümlesi · tuzsuz takma ad 0', () => {
  const l = kamuListe();
  assert.ok(l.length >= 300 && l.includes('_yayin/tools/kur/kimlikler3.js.kamu') && !l.includes('tools/kur/kimlikler3.js') && !l.some((f) => f.startsWith('_arsiv/')),
    `yayın listesi ${l.length}`);
  assert.ok(ANAHTAR.length >= 150 && BASLIK.length >= 50 && ALTI.size >= 500, `ölçü ${ANAHTAR.length}/${BASLIK.length}/${ALTI.size}`);
  const s = l.flatMap((f) => en5(f, readFileSync(path.join(KOK, f), 'utf8')));
  assert.deepEqual(s.slice(0, 8), [], `toplam ${s.length}`);
});
test('EN5 kırmızı: ham kimlik · başlık · 6 kelimelik cümle · tuzsuz ad yakalanır; taban 00924c5f yayındaki ham sözlük ≥ 150 kimlik', () => {
  const k = Object.keys(S3.SOZ).find((x) => /^[A-Za-z0-9]{8}$/.test(x)), c = String(S3.SOZ[k]).split(/\s+/).slice(0, 8).join(' ');
  const h = oku('_yayin/assets/olcum.js.kamu');
  assert.deepEqual(en5('x', h), []);
  for (const [ad, ek, bek] of [['kimlik', `var a="(⟦${k}⟧)";`, 'ham kimlik'], ['başlık', `/* ${BASLIK[0]} */`, 'ders başlığı'], ['cümle', `var b="${c}";`, 'alıntı'],
    ['tuzsuz', `var z="kz${createHash('sha256').update(k).digest('hex').slice(0, 8)}";`, 'tuzsuz']]) {
    assert.ok(en5('x', h + ek).some((x) => x.includes(bek)), `kırmızı yakalanmadı: ${ad}`);
  }
  const taban = en5('t', execFileSync('git', ['show', '00924c5f:tools/kur/kimlikler3.js'], { cwd: KOK, encoding: 'utf8' }));
  assert.ok(Number((taban[0] || '').match(/ham kimlik (\d+)/)?.[1]) >= 150, `taban ${taban[0]}`);
});

// §EE2 EK 14 (denetçi #218 B2): canlı /old/robots'ta görünür «Masters» (ders arşivinin adı) + 324 OCR/altyazı betik adı vardı. /old/robots
// kamudan kalktı (silinmedi: _arsiv/old/robots.html; adres 308 → /robots); /old altındaki her yayın dosyasında ikisi de 0.
const BETIK = /(?<![\w.-])[\w.-]*(?:\.(?:py|command|vtt|jsonl|sh)(?![\w])|OCR|ASR)[\w.-]*/g;
const gorunurMetin = (h) => h.replace(/<(script|style)\b[\s\S]*?<\/\1>/g, ' ').replace(/<[^>]+>/g, ' ');
export const eskiSorun = (f, h) => {
  const g = gorunurMetin(h), m = (g.match(/Masters/g) || []).length, b = new Set(g.match(BETIK) || []).size;
  return m || b ? [`${f}: Masters ${m} · betik ${b}`] : [];
};
test('EK 14 · /old/* yayın dosyaları: görünür Masters · OCR/betik adı 0; /old/robots arşivde, 308 → /robots; kırmızı: taban 31d78e95 old/robots.html', () => {
  const l = kamuListe().filter((f) => /^(?:_yayin\/)?old\//.test(f));
  assert.ok(l.length >= 20, `/old yayın ${l.length}`);
  assert.deepEqual(l.filter((f) => /^(?:_yayin\/)?old\/robots\.html?$/.test(f)), []);
  assert.deepEqual(l.flatMap((f) => eskiSorun(f, oku(f))), []);
  const v = JSON.parse(oku('vercel.json'));
  assert.ok(v.redirects.some((r) => r.source === '/old/robots' && r.destination === '/robots' && r.permanent), '308 yok');
  assert.ok(!v.rewrites.some((r) => r.source === '/old/robots'), 'eski yeniden yazım kalmış');
  assert.ok(existsSync(path.join(KOK, '_arsiv/old/robots.html')) && !existsSync(path.join(KOK, 'old/robots.html')), 'arşive taşınmadı');
  const t = (eskiSorun('t', execFileSync('git', ['show', '31d78e95:old/robots.html'], { cwd: KOK, encoding: 'utf8', maxBuffer: 1 << 26 }))[0] || '').match(/Masters (\d+) · betik (\d+)/);
  assert.ok(t && +t[1] >= 1 && +t[2] >= 300, `kırmızı taban ${t}`);
});

// §EE2 r9 (denetçi r8 ✗ · §EW): alıntı yalnız dosyanın andığı kaynakta değil BÜTÜN ders derleminde aranır. Derlem bu makinede; depoda yalnız
// yayın kaynaklarında görülmüş, derlemde birebir geçen 10 sözcüklük pencerelerin sha256 özeti (tools/kur/kamu-alinti-ozet.txt). CI haritasız:
// yayındaki hiçbir 10 sözcüklük pencerenin özeti listede olamaz. Kırmızı: taban 8b59049c (r8'in ölçtüğü /robotla-konus balonu + app-hizmet.json).
const OZET = new Set(oku('tools/kur/kamu-alinti-ozet.txt').split('\n').map((x) => x.trim()).filter((x) => x && !x.startsWith('#')));
const VARLIK = { amp: '&', quot: '"', apos: "'", lt: '<', gt: '>', nbsp: ' ' };
const coz = (t) => t.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e) => (e[0] === '#' ? String.fromCodePoint(e[1].toLowerCase() === 'x' ? parseInt(e.slice(2), 16) : +e.slice(1)) : VARLIK[e.toLowerCase()] ?? m));
const jsonDizge = (t) => { try { const o = []; const g = (x) => { if (Array.isArray(x)) x.forEach(g); else if (x && typeof x === 'object') for (const [k, v] of Object.entries(x)) { o.push(k); g(v); } else if (typeof x === 'string') o.push(x); }; g(JSON.parse(t)); return o.join('\n'); } catch { return t; } };
export const derlemSorun = (f, h) => {
  const w = katla(coz(/\.json(\.kamu)?$|\.webmanifest$/.test(f) ? jsonDizge(h) : h));
  let n = 0;
  for (let i = 0; i + 10 <= w.length; i++) if (w.slice(i, i + 10).every((x) => /[a-z]/.test(x)) && OZET.has(createHash('sha256').update(w.slice(i, i + 10).join(' ')).digest('hex').slice(0, 16))) n++;
  return n ? [`${f}: derlemde birebir 10 sözcüklük pencere ${n}`] : [];
};
test('r9 · yayındaki 10 sözcüklük pencerelerin hiçbiri ders derleminde birebir değil (özet listesi, haritasız); kırmızı: taban 8b59049c', () => {
  assert.ok(OZET.size >= 100, `özet listesi ${OZET.size}`);
  assert.ok([...OZET].every((x) => /^[0-9a-f]{16}$/.test(x)), 'listede özet dışı satır (ham metin girmez)');
  const s = kamuListe().flatMap((f) => derlemSorun(f, readFileSync(path.join(KOK, f), 'utf8')));
  assert.deepEqual(s.slice(0, 8), [], `toplam ${s.length}`);
  const t = (f) => execFileSync('git', ['show', `8b59049c:${f}`], { cwd: KOK, encoding: 'utf8', maxBuffer: 1 << 26 });
  const taban = ['robotla-konus.html', 'assets/app-hizmet.json'].flatMap((f) => derlemSorun(f, t(f)));
  assert.equal(taban.length, 2, `kırmızı: taban ${taban.join(' · ')}`);
});

// §EE2 r10 (denetçi r9 ✗): özet listesi denetimi bu makinenin önbellek geçmişine bağlı olmamalı. Kural KAPSAMA: bu koşunun bulduğu her
// eşleşen pencere listede (liste yalnız büyür). Kırmızı/yeşil: boş önbellekle (derlem baştan taranır) --sina GEÇER; taze bulunan bir pencere
// eksik liste → KALIR. Önbellek ve eksik liste geçici klasörde (depo ve gerçek önbellek değişmez).
test('r10 · boş önbellekle --sina yeşil (liste taze bulunanı kapsar); kırmızı: taze bulunan bir pencere eksik liste → KALIR',
  { skip: !HAM ? 'ders haritası / Masters bu makinede yok' : TUZ_YOK, timeout: 1500000 }, () => {
    const d = mkdtempSync(path.join(os.tmpdir(), 'recla-derlem-'));
    const env = { ...process.env, RECLA_DERLEM_ONBELLEK: path.join(d, 'bos-onbellek.bin') };
    assert.ok(!existsSync(env.RECLA_DERLEM_ONBELLEK));
    const r1 = spawnSync('python3', ['tools/kur/kamu_suzgec.py', '--sina'], { cwd: KOK, encoding: 'utf8', env, timeout: 1400000 });
    assert.equal(r1.status, 0, `boş önbellek: ${r1.stderr.slice(-1200)}`);
    const b = readFileSync(env.RECLA_DERLEM_ONBELLEK);
    const taze = JSON.parse(b.subarray(0, b.indexOf(10)).toString('utf8')).eslesen;
    assert.ok(taze.length >= 50, `taze eşleşen ${taze.length}`);
    const liste = path.join(d, 'eksik-liste.txt');
    writeFileSync(liste, oku('tools/kur/kamu-alinti-ozet.txt').split('\n').filter((x) => x.trim() !== taze[0]).join('\n'));
    const r2 = spawnSync('python3', ['tools/kur/kamu_suzgec.py', '--sina'], { cwd: KOK, encoding: 'utf8', env: { ...env, RECLA_OZET_LISTE: liste }, timeout: 1400000 });
    assert.equal(r2.status, 1, 'eksik liste yeşil kaldı');
    assert.match(r2.stderr, /1 eşleşen pencereyi kapsamıyor/);
  });
