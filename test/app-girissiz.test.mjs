// /app girişsiz ziyaretçi (KA22 · DKS §AS, 12 Eki 2026 · denetçi #162 B4): girişsiz /app main'deki gibi giriş ekranını gösterir; kurucu
// örnek kabuğu ("Yusuf, CryptoHighway" · tek prototip app/index.html) girişsize sunulmaz. Ölçülenler:
//   1 · vercel.json: /app → gerçek uygulama (app/uygulama/index.html, giriş ekranı + girişli kabuk); prototipin doğrudan adresi ve §AT'nin
//       beş kardeş prototipi (/app/runkeyboard · moduller · hesaplar · mentor · ekip) /app'e döner
//   2 · /app'e sunulan dosyada iş ortağı adı (CryptoHighway) · iç kimlik (KPnYjr42) · ders sayısı (müfredat) 0; kurucu adı yalnız ayarlar
//       ekranındaki imza örneğinde (placeholder, girişli); "MONEY IN engine" kurucu bekliyor KB17
//   3 · logo iç kimliği kalır (şef 12 Eki · kullanıcı 3 Eki tek logo kararı)
//   4 · Recla Beyni katmanı veri okunamazsa ekrana hata kodu ("kayıt okunamadı (404)") basmaz; hata konsola (console.warn) gider
// Girişsiz görünüm 390 px yerel tarayıcıda ölçüldü (plan-anlik/20261012-KA22-PR/gorsel/AS-*). Girişli görüntü ████ (gerçek giriş gerekir).
//   node --test test/app-girissiz.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { kurucuAyikla } from './_kurucu-bekliyor.mjs';

const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const oku = (f) => readFileSync(path.join(KOK, f), 'utf8');
const eski = (ref, f) => { try { return execSync(`git -C "${KOK}" show ${ref}:${f}`, { maxBuffer: 1 << 26 }).toString(); } catch { return null; } };
const ONCE = '067d902d';   // §AS öncesi dal ucu (kırmızı örnek)

export const KARDES = ['runkeyboard', 'moduller', 'hesaplar', 'mentor', 'ekip'];
export function yonlendirme(vercel) {
  const v = JSON.parse(vercel), s = [];
  const rw = (v.rewrites || []).find((r) => r.source === '/app');
  if (!rw || rw.destination !== '/app/uygulama/index.html') s.push(`/app → ${rw && rw.destination} (gerçek uygulama değil)`);
  if (!(v.redirects || []).some((r) => r.source === '/app/index.html' && r.destination === '/app')) s.push('/app/index.html (kurucu prototipi) doğrudan sunuluyor');
  // DKS §AT (12 Eki): beş kardeş prototip sayfa kullanıcı kabuk kararına dek girişsizde yayında değil → giriş ekranına (/app); dosyalar dalda kalır
  for (const ad of KARDES) for (const y of [`/app/${ad}`, `/app/${ad}/index.html`]) {
    if (!(v.redirects || []).some((r) => r.source === y && r.destination === '/app')) s.push(`${y} prototipi sunuluyor (giriş ekranına yönlenmiyor)`);
  }
  return { s, hedef: rw && rw.destination.replace(/^\//, '') };
}

export function girissizIz(h, ad) {
  const s = [];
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

test('1 · /app → gerçek uygulama (giriş ekranı); kurucu prototipi ve beş kardeş prototip (§AT) girişsize sunulmaz', () => {
  assert.deepEqual(yonlendirme(oku('vercel.json')).s, []);
});

test('2 · /app\'e sunulan dosyada iş ortağı adı · iç kimlik · ders sayısı · hata kodu 0; kurucu adı yalnız imza örneğinde; MONEY IN KB17', () => {
  const { hedef } = yonlendirme(oku('vercel.json'));
  assert.deepEqual(kurucuAyikla('KB17', girissizIz(oku(hedef), hedef)), []);
});

// 3 · logodaki "KPnYjr42" KALIR (şef 12 Eki: kullanıcının 3 Eki tek logo kararının parçası, §AP emsali; test/app-v2.test.mjs:77-81).
//     §AS3 yalnız prototipteki "müfredat 191 · 1.203 kayıt" satırı içindi: o ekran /app'e artık sunulmaz (madde 1-2).

test('4 · Recla Beyni katmanı hata kodunu ekrana basmaz, konsola yazar (kaynak + basılı)', () => {
  for (const f of ['tools/kur/beyin_katman.src.js', 'prototip/beyin-katman.js']) assert.deepEqual(beyinIz(oku(f)), { kod: 0, log: 2 }, f);
});

test('kırmızı: §AS öncesi hâl yakalanır (yönlendirme prototipe · prototipte iş ortağı/kimlik/müfredat · logoda kimlik · ekranda hata kodu)', (t) => {
  const v = eski(ONCE, 'vercel.json');
  if (v == null) { t.skip('git geçmişi yok'); return; }
  assert.equal(yonlendirme(v).s.length, 2 + 2 * KARDES.length);   // §AS öncesi: /app prototipe · /app/index.html açık · beş kardeş × iki adres açık
  const p = girissizIz(oku('app/index.html'), 'app/index.html').join(' | ');
  for (const k of ['iş ortağı adı', 'iç kimlik', 'ders sayısı', 'kurucu adı']) assert.ok(p.includes(k), `${k} yakalanmadı: ${p}`);
  assert.ok(logoIz(eski(ONCE, 'prototip/recla-logo-ana.svg')) > 0 && logoIz('<svg><path/></svg>') === 0);
  assert.ok(beyinIz(eski(ONCE, 'prototip/beyin-katman.js')).kod > 0);
  assert.deepEqual(girissizIz('<input placeholder="örn: \'Yusuf İ. Aydın\'">', 'x'), []);
  assert.deepEqual(girissizIz('<p>Yusuf, CryptoHighway için</p>', 'x'), ['x: iş ortağı adı 1', 'x: kurucu adı 1 (ayar imza örneği dışında)']);
});
