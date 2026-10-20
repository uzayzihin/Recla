// Hareket defteri (0103) · fiş 20261008-2346 "Log everything - every action auditable" (a0GjG6td · kareler-ocr.jsonl:7568).
// Ölçer: uç aynı köken + anon anahtar · göç yetkileri (anon yalnız okur) · iki sayfada bölüm tek ve üreticiyle birebir ·
// betikte sızıntı/em dash yok, açıklama kaçışlı · yerleştirici kırmızı örneği durdurur.
import { test } from 'node:test';
import { TUZ_YOK } from './_tuz.mjs';
import { diskYok } from './_ortam.mjs';
const OLCUM_YOK = diskYok();   // CI'da ölçüm kökü yoksa ölçüme bağlı testler sebebiyle atlanır; yerelde kök yoksa KIRMIZI
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';

const oku = (y) => readFileSync(new URL('../' + y, import.meta.url), 'utf8');
const MIG = oku('supabase/migrations/0103_robot_hareket_defter.sql');
const JS = oku('robots/hareket-defter.js');

test('1 · uç: /robots/hareket-defter.json → robot_hareket_defter_oku, 0078 ile aynı anon anahtar, noindex', () => {
  const v = JSON.parse(oku('vercel.json'));
  const bul = (s) => v.rewrites.find((r) => r.source === s);
  const r = bul('/robots/hareket-defter.json');
  assert.ok(r, 'rewrite yok');
  const u = new URL(r.destination), h = new URL(bul('/robots/hareket.json').destination);
  assert.equal(u.origin + u.pathname, h.origin + '/rest/v1/rpc/robot_hareket_defter_oku');
  assert.equal(u.searchParams.get('apikey'), h.searchParams.get('apikey'));
  const rol = JSON.parse(Buffer.from(u.searchParams.get('apikey').split('.')[1], 'base64url').toString()).role;
  assert.equal(rol, 'anon');
  const b = v.headers.find((x) => x.source === '/robots/hareket-defter.json');
  assert.ok(b && b.headers.some((x) => x.key === 'X-Robots-Tag' && x.value === 'noindex'));
});

test('2 · göç: yazıcı yalnız service_role, okuyucu anon; satır silinmez/değişmez; RLS açık', () => {
  assert.match(MIG, /grant execute on function public\.robot_hareket_defter_yaz\(jsonb\) to service_role;/);
  assert.doesNotMatch(MIG, /grant[^;]*robot_hareket_defter_yaz[^;]*\banon\b/);
  assert.match(MIG, /revoke all on function public\.robot_hareket_defter_yaz\(jsonb\) from public, anon, authenticated;/);
  assert.match(MIG, /grant execute on function public\.robot_hareket_defter_oku\(integer, timestamptz, text, text, text, integer\) to anon/);
  assert.match(MIG, /enable row level security/);
  assert.match(MIG, /before update or delete on public\.robot_hareket_defter\b/);
  assert.match(MIG, /raise exception 'defter: satır silinmez'/);
  assert.match(MIG, /least\(coalesce\(n, 200\), 500\)/, 'okuyucu n sınırı');
});

test('3 · sayfalar: bölüm tek ve üreticiyle birebir (defter_yerlestir --sina; kırmızı örnek durur)', { skip: OLCUM_YOK || TUZ_YOK }, () => {
  for (const [y, kip] of [['robots/hareket/index.html', 'tam'], ['robots/index.html', 'ozet']]) {   // KA22 · DKS §AD: canlı sayfalar
    const d = oku(y);
    assert.equal(d.split('id="defter"').length - 1, 1, y);
    assert.ok(d.includes(`data-hd="${kip}"`), y);
    assert.ok(d.includes('<script src="/robots/hareket-defter.js" defer></script>'), y);
  }
  const r = spawnSync('python3', ['tools/kur/defter_yerlestir.py', '--sina'], { cwd: new URL('..', import.meta.url), encoding: 'utf8' });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /GEÇTİ/);
});

test('4 · betik: yalnız aynı köken uç, açıklama kaçışlı, em dash ve araç/sır adı yok', () => {
  assert.ok(JS.includes('"/robots/hareket-defter.json"'));
  assert.doesNotMatch(JS, /https?:\/\//, 'dış adres');
  assert.ok(JS.includes('esc(r.t)'), 'açıklama kaçışsız basılıyor');
  assert.doesNotMatch(JS, /—/, 'em dash');
  // Görünür metin: yorum dışındaki BÜTÜN dizge sabitleri (çok satırlı "+" birleşimi dahil); uç adresi ve sınıf adları hariç.
  const kod = JS.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/^\s*\/\/.*$/gm, ' ');
  const gorunur = (kod.match(/"(?:[^"\\]|\\.)*"/g) || []).filter((x) => !x.includes('/robots/')).join(' ');
  assert.doesNotMatch(gorunur, /claude|anthropic|github|supabase|vercel|session|token|secret|n8n/i);
  assert.ok(JS.includes('document.hidden'), 'görünmez sekmede okumamalı');
});

test('5 · kırmızı: betik açıklamasız satırda adım türünü bir kez yazar, gizli satırı "ayrıntı gizli" sayar', () => {
  assert.ok(JS.includes('ayrıntı gizli (gizlilik)'));
  assert.doesNotMatch(JS, /insan mesajı/, 'kullanıcı satırlarının bir kısmı sistem iletisi: "insan" iddiası yok');
});

// 6 · canlılık DAVRANIŞI (denetçi 3. tur: önceki testler yalnız metin eşliyordu). Betik node:vm içinde sahte DOM'la koşar.
import vm from 'node:vm';
import { k22Eski, k22Yeni } from './_ka22.mjs';
function durumKos({ sonTurDk, istemciKaymaSa = 0, baglanti = true }) {
  const el = {};
  const yap = (sel) => (el[sel] ||= { innerHTML: '', hidden: false, querySelectorAll: () => [], setAttribute() {}, getAttribute: () => null });
  const kok = { getAttribute: (a) => (a === 'data-hd' ? 'tam' : null), querySelector: yap, querySelectorAll: () => [], addEventListener() {} };
  const simdi = Date.now();
  const veri = { surum: 1, simdi: new Date(simdi).toISOString(), son_tur: new Date(simdi - sonTurDk * 60000).toISOString(),
    toplam: {}, mutabakat: { dokum: 1, defter: 1, bekleyen: 0 }, hesaplar: [], gunluk: [], satirlar: [] };
  const fetch = () => (baglanti ? Promise.resolve({ ok: true, json: () => Promise.resolve(veri) }) : Promise.reject(new Error('ağ')));
  const kayma = istemciKaymaSa * 3600000;
  class D extends Date { static now() { return Date.now() + kayma; } }
  const ctx = { document: { documentElement: { lang: 'tr' }, hidden: false, querySelector: (s) => (s === '[data-hd]' ? kok : null),
    addEventListener() {} }, fetch, MutationObserver: class { observe() {} }, setInterval: () => 0, Date: D, Number, Math, String, JSON,
    encodeURIComponent, Promise, console };
  ctx.window = ctx;
  vm.createContext(ctx);
  vm.runInContext(JS, ctx);
  return new Promise((r) => setTimeout(() => r(el['[data-hd-durum]'] ? el['[data-hd-durum]'].innerHTML : null), 30));
}

test('6 · canlılık: son tur ≤ 15 dk "Canlı"; daha eski "Toplayıcı durdu"; istemci saati yanlışsa sunucu saati kazanır; bağlantı yoksa basılı metin', async () => {
  assert.match(await durumKos({ sonTurDk: 5 }), /Canlı · son tur 5 dk önce/);
  const eski = await durumKos({ sonTurDk: 20 });
  assert.match(eski, /Toplayıcı durdu/);
  assert.doesNotMatch(eski, /Canlı/);
  const kayik = await durumKos({ sonTurDk: 300, istemciKaymaSa: -6 });
  assert.doesNotMatch(kayik, /Canlı/, 'istemci saati 6 sa geriyken 5 sa eski tur "Canlı" görünmemeli');
  assert.match(await durumKos({ sonTurDk: 2, istemciKaymaSa: 6 }), /Canlı/);
  const yok = await durumKos({ sonTurDk: 1, baglanti: false });
  assert.ok(yok === null || yok === '', 'hiç bağlanmadıysa durum satırına dokunulmamalı (basılı metin kalır)');
});
