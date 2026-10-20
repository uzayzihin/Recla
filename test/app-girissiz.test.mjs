// /app girişsiz ziyaretçi (KA22 · DKS §AS, 12 Eki 2026 · denetçi #162 B4): girişsiz /app main'deki gibi giriş ekranını gösterir; kurucu
// örnek kabuğu ("Yusuf, CryptoHighway" · tek prototip app/index.html) girişsize sunulmaz. Ölçülenler:
//   1 · vercel.json: /app → girişli kabuk (app/index.html; app/kabuk-gercek, şef e4f37a21 fişi 12 Eki). Kabuk <head>'de oturum kapısı taşır
//       (assets/app-oturum.js · RC_OTURUM.kapi): girişsiz ziyaretçi ilk boyamadan önce gerçek uygulamanın giriş ekranına (/app/uygulama#/connect) gider;
//       prototipin doğrudan adresi /app'e döner. (Önce: /app → app/uygulama/index.html; kurucu örnek kabuğu girişsize açıktı, §AS.)
//   2 · /app'e sunulan dosyada iş ortağı adı (CryptoHighway) · iç kimlik (KPnYjr42) · ders sayısı (müfredat) 0; kurucu adı yalnız ayarlar
//       ekranındaki imza örneğinde (placeholder, girişli); "MONEY IN engine" 0 (yeni kabukta üst çubuk yok, KB17 kapandı)
//   3 · logo iç kimliği kalır (şef 12 Eki · kullanıcı 3 Eki tek logo kararı)
//   4 · Recla Beyni katmanı veri okunamazsa ekrana hata kodu ("kayıt okunamadı (404)") basmaz; hata konsola (console.warn) gider
// Girişsiz görünüm 390 px yerel tarayıcıda ölçüldü (plan-anlik/20261012-KA22-PR/gorsel/AS-*). Girişli görüntü ████ (gerçek giriş gerekir).
//   node --test test/app-girissiz.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const oku = (f) => readFileSync(path.join(KOK, f), 'utf8');
const eski = (ref, f) => { try { return execSync(`git -C "${KOK}" show ${ref}:${f}`, { maxBuffer: 1 << 26 }).toString(); } catch { return null; } };
const ONCE = '067d902d';   // §AS öncesi dal ucu (kırmızı örnek)
const ORNEKLI = '7b17ef55'; // #162 ucu: kabuk kurucunun örnek verisini taşıyordu (kırmızı örnek)
const KAPI = /<script src="\/assets\/app-oturum\.js"><\/script><script>RC_OTURUM\.kapi\((\{ornek: true\})?\);<\/script>/;   // /app: örnek kip (KİKS §EB)

export const KARDES = ['uygulama', 'runkeyboard', 'moduller', 'hesaplar', 'mentor', 'ekip'];
export function yonlendirme(vercel) {
  const v = JSON.parse(vercel), s = [];
  const rw = (v.rewrites || []).find((r) => r.source === '/app');
  if (!rw || rw.destination !== '/app/index.html') s.push(`/app → ${rw && rw.destination} (girişli kabuk değil)`);
  if (!(v.redirects || []).some((r) => r.source === '/app/index.html' && r.destination === '/app')) s.push('/app/index.html (kurucu prototipi) doğrudan sunuluyor');
  // KİKS §EO · §EQ: tek /app. Eski kardeş yüzeyler arşivde; adresleri kalıcı (308) yönlendirmeyle /app'e döner, depoda sunulan dosyaları yok.
  const yon = (v.redirects || []);
  for (const ad of KARDES) {
    if (!yon.some((r) => r.source === `/app/${ad}` && r.permanent === true && /^\/app(#|$)/.test(r.destination))) s.push(`/app/${ad} kalıcı yönlendirme yok`);
    if (vercel === oku('vercel.json') && existsSync(path.join(KOK, `app/${ad}`))) s.push(`/app/${ad} dosyası hâlâ sunuluyor`);
  }
  return { s, hedef: rw && rw.destination.replace(/^\//, '') };
}

export function girissizIz(h0, ad) {
  const s = [], h = h0.replace(/<text\b[^>]*>KPnYjr42<\/text>|<text\b[^>]*\\">KPnYjr42<\/text>/g, ' ');
  for (const [k, rx] of [['iş ortağı adı', /CryptoHighway/g], ['iç kimlik', /KPnYjr42/g], ['ders sayısı', /müfredat/g], ['hata kodu kartı', /kayıt okunamadı \(\d{3}\)/g]]) {
    const n = (h.match(rx) || []).length; if (n) s.push(`${ad}: ${k} ${n}`);
  }
  // görünür olmayan yerler düşülür: JSON-LD (kurum kuralı: founder) · HTML/CSS/JS yorumları; kalan "Yusuf" yalnız ayar imza örneği (placeholder)
  const g = h.replace(/<script type="application\/ld\+json"[^>]*>[\s\S]*?<\/script>/g, ' ').replace(/<!--[\s\S]*?-->|\/\*[\s\S]*?\*\//g, ' ')
    .replace(/(?<![:'"\w\\])\/\/[^\n]*/g, ' ');
  const yusuf = [...g.matchAll(/Yusuf/g)].filter((m) => !/placeholder="[^"]*$/.test(g.slice(Math.max(0, m.index - 120), m.index)));
  if (yusuf.length) s.push(`${ad}: kurucu adı ${yusuf.length} (ayar imza örneği dışında)`);
  const mi = (h.match(/MONEY IN engine/g) || []).length; if (mi) s.push(`${ad}: MONEY IN engine ${mi}`);
  return s;
}

const logoIz = (svg) => (svg.match(/<text\b|KPnYjr42/g) || []).length;
const beyinIz = (js) => ({ kod: (js.match(/t\.veriYok \+ " \(" \+/g) || []).length, log: (js.match(/console\.warn\("\[beyin\]/g) || []).length });

const kapiVar = (h) => KAPI.test(h);
export function kapiIz(h) {
  const k = h.search(KAPI), b = h.search(/<body[\s>]/);
  return k >= 0 && (b < 0 || k < b) && /function kapi\(sec\)[\s\S]*location\.replace\(GIRIS\)/.test(oku('assets/app-oturum.js')) ? [] : ['oturum kapısı <body> öncesinde yok'];
}

test('1 · /app → kabuk; kabuğun başında oturum kapısı (girişsiz → nötr örnek kip, KİKS §EB); prototip adresi /app/index.html doğrudan sunulmaz', () => {
  const y = yonlendirme(oku('vercel.json'));
  assert.deepEqual(y.s, []);
  assert.deepEqual(kapiIz(oku(y.hedef)), []);
});

test('2 · /app\'e sunulan dosyada iş ortağı adı · iç kimlik · ders sayısı · hata kodu · MONEY IN engine 0; kurucu adı yalnız imza örneğinde', () => {
  const { hedef } = yonlendirme(oku('vercel.json'));
  assert.deepEqual(girissizIz(oku(hedef), hedef), []);
});

// 3 · logodaki "KPnYjr42" KALIR (şef 12 Eki: kullanıcının 3 Eki tek logo kararının parçası, §AP emsali; test/app-v2.test.mjs:77-81).
//     §AS3 yalnız prototipteki "müfredat 191 · 1.203 kayıt" satırı içindi: o ekran /app'e artık sunulmaz (madde 1-2).

test('4 · Recla Beyni katmanı hata kodunu ekrana basmaz, konsola yazar (kaynak + basılı)', () => {
  for (const f of ['tools/kur/beyin_katman.src.js', 'prototip/beyin-katman.js']) assert.deepEqual(beyinIz(oku(f)), { kod: 0, log: 2 }, f);
});

test('kırmızı: §AS öncesi hâl yakalanır (yönlendirme prototipe · prototipte iş ortağı/kimlik/müfredat · logoda kimlik · ekranda hata kodu)', (t) => {
  const v = eski(ONCE, 'vercel.json');
  if (v == null) { t.skip('git geçmişi yok'); return; }
  assert.ok(yonlendirme(v).s.length >= 1);                                   // §AS öncesi: prototip adresi doğrudan sunuluyordu
  assert.equal(yonlendirme(eski(ORNEKLI, 'vercel.json')).s[0], '/app → /app/uygulama/index.html (girişli kabuk değil)');
  assert.ok(yonlendirme(eski(ORNEKLI, 'vercel.json')).s.some((x) => /runkeyboard kalıcı yönlendirme yok/.test(x)), 'ikinci /app yüzeyi yakalanmadı');
  const k0 = eski(ORNEKLI, 'app/index.html');
  assert.ok(kapiIz(k0).length === 1, 'kapısız eski kabuk yakalanmadı');
  const p = girissizIz(k0, 'app/index.html').join(' | ');
  for (const k of ['iş ortağı adı', 'ders sayısı', 'kurucu adı']) assert.ok(p.includes(k), `${k} yakalanmadı: ${p}`);
  assert.ok(logoIz(eski(ONCE, 'prototip/recla-logo-ana.svg')) > 0 && logoIz('<svg><path/></svg>') === 0);
  assert.ok(beyinIz(eski(ONCE, 'prototip/beyin-katman.js')).kod > 0);
  assert.deepEqual(girissizIz('<input placeholder="örn: \'Yusuf İ. Aydın\'">', 'x'), []);
  assert.deepEqual(girissizIz('<p>Yusuf, CryptoHighway için</p>', 'x'), ['x: iş ortağı adı 1', 'x: kurucu adı 1 (ayar imza örneği dışında)']);
});
