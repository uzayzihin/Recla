// Canlı hareket kapısı: /robots "Canlı hareket" bölümü · /robots/hareket · 0078 · toplayıcı (tools/kur/hareket.py).
//
// Neden (kullanıcı 24 Eyl 19:4x, birebir): "recla.app/robots sayfasi neden calismiyor, yani sayfa aciliyor ama aktif calismiyor
// robotlar tonlarca is yapti, neden kanitlamiyorsun aktif". Ölçüm: sayfa 10:02'de basılıp donmuş, veri yolu 0, CSP connect-src 'self'.
// Bu dosya beş şeyi ölçer:
//   1 · kümeler tek: hareket.py ROBOT/TUR/SONUC/KAYNAK/KANIT/ETIKET = 0078'in CHECK kısıtları ve etiket tohumu
//   2 · toplayıcının ve sayfa üreticisinin kendi kırmızı/yeşil sınaması (sahte müşteri adı · e-posta · jeton → çıktıda 0)
//   3 · okuma yolu aynı köken: rewrite anon anahtarla (JWT rolü anon), CSP connect-src 'self' kalır, sayfada dış adres 0
//   4 · basılı sayfalar anlık dosyayla aynı sayıyı söyler; bölüm "koşu" sayısı basmaz (sayi-esligi kalıplarından ayrı)
//   5 · tarayıcı mantığı: canlı ≤60 dk · durdu >60 dk · bozuk cevap → basılı (vm'de, DOM taklidiyle)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import vm from 'node:vm';

const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const oku = (f) => readFileSync(path.join(KOK, f), 'utf8');
const py = (...a) => spawnSync('python3', a, { cwd: KOK, encoding: 'utf8', env: { ...process.env, N8N_API_KEY: '' } });
const SOZ = JSON.parse(py('tools/kur/hareket.py', '--sozluk-json').stdout);
const MIG = oku('supabase/migrations/0078_robot_hareket.sql');
const ANLIK = JSON.parse(oku('tools/kur/hareket-son.json'));

function checkKumesi(sutun) {
  const m = MIG.match(new RegExp(`\\n\\s+${sutun}\\s+text[^\\n]*check \\(${sutun} in \\(([\\s\\S]*?)\\)\\)`));
  assert.ok(m, `0078: ${sutun} CHECK kümesi okunamadı`);
  return [...m[1].matchAll(/'([^']+)'/g)].map((x) => x[1]).sort();
}

test('1 · kümeler: hareket.py = 0078 CHECK (robot · tur · sonuc · kaynak · kanit_yolu)', () => {
  assert.deepEqual(checkKumesi('robot'), [...SOZ.robot].sort());
  assert.deepEqual(checkKumesi('tur'), [...SOZ.tur].sort());
  assert.deepEqual(checkKumesi('sonuc'), [...SOZ.sonuc].sort());
  assert.deepEqual(checkKumesi('kaynak'), [...SOZ.kaynak].sort());
  assert.deepEqual(checkKumesi('kanit_yolu'), [...SOZ.kanit].sort());
});

test('1 · etiket tohumu = hareket.py ETIKET (kod · TR · EN birebir)', () => {
  const blok = MIG.split('insert into robot_hareket_etiket')[1].split('on conflict')[0];
  const tohum = Object.fromEntries([...blok.matchAll(/\('([a-z0-9_]+)', '((?:[^']|'')*)', '((?:[^']|'')*)'\)/g)]
    .map((m) => [m[1], [m[2].replace(/''/g, "'"), m[3].replace(/''/g, "'")]]));
  assert.deepEqual(tohum, SOZ.etiket);
});

test('1 · kırmızı: kümeye 0078\'de olmayan değer eklenirse eşlik kapısı yakalar', () => {
  const bozuk = MIG.replace("'insan')", "'insan','github')");
  const m = bozuk.match(/\n\s+robot\s+text[^\n]*check \(robot in \(([\s\S]*?)\)\)/);
  const kume = [...m[1].matchAll(/'([^']+)'/g)].map((x) => x[1]).sort();
  assert.notDeepEqual(kume, [...SOZ.robot].sort());
});

test('2 · toplayıcı --sina: sahte müşteri adı · e-posta · jeton · yol · dal · sha → çıktıda 0; satıra sızan iz kapıda durur', () => {
  const r = py('tools/kur/hareket.py', '--sina');
  assert.equal(r.status, 0, r.stderr + r.stdout);
  assert.match(r.stdout, /çıktıda sır 0\/10/);
  const m = r.stdout.match(/kapı (\d+)\/(\d+) durdu/);
  assert.ok(m && m[1] === m[2] && Number(m[1]) >= 20, r.stdout);
});

test('2 · sayfa üreticisi --sina: anlık dosyaya iz enjekte → basım durur', () => {
  const r = py('tools/kur/kur_hareket.py', '--sina');
  assert.equal(r.status, 0, r.stderr + r.stdout);
  assert.match(r.stdout, /kırmızı 5\/5 durdu/);
});

test('2 · anlık dosya: beyaz liste alanları, yasak iz 0', () => {
  const alan = ['zaman', 'robot', 'tur', 'sonuc', 'pr', 'sure_sn', 'kanit_yolu', 'kaynak', 'etiket', 'tr', 'en'].sort();
  for (const r of ANLIK.son) assert.deepEqual(Object.keys(r).sort(), alan);
  const metin = JSON.stringify(ANLIK);
  for (const yasak of [/@[\w-]+\./, /\/Users\//, /https?:\/\//, /eyJ[A-Za-z0-9_-]{8,}/, /ghp_|sk-|sbp_/, /claude|opus|n8n|supabase|github|vercel/i]) {
    assert.ok(!yasak.test(metin), `anlık dosyada ${yasak}`);
  }
});

function jwtRol(anahtar) {
  const p = anahtar.split('.')[1];
  return JSON.parse(Buffer.from(p.replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8'));
}

test('3 · okuma yolu: rewrite yalnız anon anahtarla ve yalnız okuma RPC\'sine', () => {
  const v = JSON.parse(oku('vercel.json'));
  const rw = Object.fromEntries(v.rewrites.map((r) => [r.source, r.destination]));
  for (const [kaynak, n] of [['/robots/hareket.json', '30'], ['/robots/hareket-tam.json', '500']]) {
    const u = new URL(rw[kaynak]);
    assert.equal(u.origin, 'https://ksbxeauuxzcwsccfjgpc.supabase.co');
    assert.equal(u.pathname, '/rest/v1/rpc/robot_hareket_oku');
    assert.equal(u.searchParams.get('n'), n);
    const j = jwtRol(u.searchParams.get('apikey'));
    assert.equal(j.role, 'anon', 'service_role anahtarı vercel.json\'a giremez');
    assert.equal(j.ref, 'ksbxeauuxzcwsccfjgpc');
  }
  assert.equal(rw['/robots/hareket'], '/robots/hareket/index.html');
  // yazıcı hiçbir rewrite'ta yok
  assert.ok(!JSON.stringify(v.rewrites).includes('robot_hareket_yaz'));
});

test('3 · CSP: /robots ve /robots/hareket connect-src yalnız \'self\' (dış köken açılmadı)', () => {
  const v = JSON.parse(oku('vercel.json'));
  const csp = (src) => v.headers.find((h) => h.source === src).headers.find((x) => x.key === 'Content-Security-Policy').value;
  for (const src of ['/:sayfa(robots|hakkimizda|iletisim|kosullar|gizlilik|kvkk|yatirimci|isletme-test)', '/robots/hareket']) {
    assert.match(csp(src), /connect-src 'self';/);
  }
});

test('3 · sayfalarda dış veri adresi, anahtar ve yazıcı adı 0', () => {
  for (const f of ['robots.html', 'robots/hareket/index.html']) {
    const s = oku(f);
    assert.ok(!/supabase\.co|apikey|eyJ[A-Za-z0-9_-]{20,}|robot_hareket_yaz/.test(s), f);
    const fetchler = [...s.matchAll(/fetch\(([^,)]+)/g)].map((m) => m[1].trim());
    assert.deepEqual([...new Set(fetchler)], ['URL'], `${f}: fetch yalnız data-hk-kaynak'tan (aynı köken)`);
  }
  assert.match(oku('robots.html'), /data-hk-kaynak="\/robots\/hareket\.json"/);
  assert.match(oku('robots/hareket/index.html'), /data-hk-kaynak="\/robots\/hareket-tam\.json"/);
});

const gorunur = (s) => s.replace(/<script[\s>][\s\S]*?<\/script>/g, '').replace(/<style[\s>][\s\S]*?<\/style>/g, '');

test('4 · /robots bölümü: anlık dosyanın sayıları · 10 + 20 satır · "koşu"/"hüküm" sayısı yok', () => {
  const s = oku('robots.html');
  const b = gorunur(s).split('id="hareket"')[1].split('</section>')[0];
  const say = (a) => Number((b.match(new RegExp(`data-hk-sayac="${a}">(\\d+)<`)) || [])[1]);
  const sy = ANLIK.sayac;
  const gec = ['kaldi', 'sapti', 'hata', 'eksik', 'yarim'].reduce((t, x) => t + (sy.sonuc[x] || 0), 0);
  assert.deepEqual([say('s24'), say('g7'), say('gecmeyen7'), say('birlesme7')], [sy.s24, sy.g7, gec, sy.tur.birlesme || 0]);
  const liste = b.split('data-hk-liste>')[1].split('</ol>')[0];
  const devam = b.split('data-hk-devam>')[1].split('</ol>')[0];
  assert.equal((liste.match(/<li class="hk-s">/g) || []).length, Math.min(10, ANLIK.son.length));
  assert.equal((devam.match(/<li class="hk-s">/g) || []).length, Math.max(0, Math.min(30, ANLIK.son.length) - 10));
  assert.ok(!/\d+ (koşu|hüküm|kayıt)\b|\((tamamı|all of it)\)/.test(b.replace(/<[^>]+>/g, ' ')), 'bölüm koşu/hüküm sayısı basmamalı');
  assert.match(b, /href="\/robots\/hareket"/);
});

test('4 · /robots/hareket: tek h1, anlık dosyanın her satırı, gün başlıkları satır sayısını tutar', () => {
  const s = gorunur(oku('robots/hareket/index.html'));
  assert.equal((s.match(/<h1/g) || []).length, 1);
  assert.equal((s.match(/<li class="hk-s">/g) || []).length, ANLIK.son.length);
  let toplam = 0;
  for (const m of s.matchAll(/<h2 class="gozetim"><span data-i18n="k\d+">[^<]*? · (\d+) hareket/g)) toplam += Number(m[1]);
  assert.equal(toplam, ANLIK.son.length);
});

function jsYukle() {
  const s = oku('robots.html');
  const js = [...s.matchAll(/<script>\n([\s\S]*?)\n<\/script>/g)].map((m) => m[1]).find((x) => x.includes('RC_HAREKET'));
  assert.ok(js, 'canlı hareket betiği robots.html\'de yok');
  const K = { getAttribute: (a) => (a === 'data-hk-kip' ? 'ozet' : '/robots/hareket.json'), querySelector: () => null, querySelectorAll: () => [] };
  const window = {};
  const ctx = { window, document: { querySelector: () => K, documentElement: { lang: 'tr' }, hidden: false, addEventListener() {} },
    setInterval() {}, Intl, Date, Math, JSON, isNaN, String, Array };
  vm.runInNewContext(js, ctx);
  return window.RC_HAREKET;
}

test('5 · tarayıcı mantığı: canlı ≤60 dk · durdu >60 dk · bozuk ya da dış bağlantılı cevap → basılı', () => {
  const H = jsYukle();
  const satir = { zaman: '2026-09-24T19:38:18+03:00', robot: 'organizasyon', tur: 'denetim', sonuc: 'gecti', pr: 58, sure_sn: null,
    kanit_yolu: '/robots/organizasyon/log', kaynak: 'kayit', etiket: 'denetim_fis', tr: 'x', en: 'x' };
  const v = (dk, ek = {}) => ({ surum: 1, simdi: '2026-09-24T20:00:00+03:00',
    son_yazim: new Date(Date.parse('2026-09-24T20:00:00+03:00') - dk * 60000).toISOString(), son: [satir], sayac: {}, ...ek });
  assert.deepEqual({ ...H.durum(v(5)) }, { kip: 'canli', dk: 5 });
  assert.deepEqual({ ...H.durum(v(60)) }, { kip: 'canli', dk: 60 });
  assert.deepEqual({ ...H.durum(v(61)) }, { kip: 'durdu', dk: 61 });
  assert.deepEqual({ ...H.durum(v(5), 10 * 60000) }, { kip: 'canli', dk: 15 }, 'sayfa açık kaldıkça dakika ilerler');
  assert.equal(H.durum(null).kip, 'basili');
  assert.equal(H.durum({ code: 'PGRST202', message: 'Could not find the function' }).kip, 'basili', '0078 uygulanmadan önceki 404 gövdesi');
  assert.equal(H.durum(v(5, { son_yazim: null })).kip, 'basili', 'toplayıcı hiç yazmadıysa canlı denmez');
  assert.equal(H.durum(v(5, { son: [{ ...satir, kanit_yolu: 'https://ornek.com' }] })).kip, 'basili');
  assert.equal(H.durum(v(5, { son: [{ ...satir, robot: 'github' }] })).kip, 'basili');
  assert.equal(H.once(0, 'tr'), 'az önce');
  assert.equal(H.once(4, 'tr'), '4 dk önce');
  assert.equal(H.once(125, 'tr'), '2 sa önce');
  assert.equal(H.once(4, 'en'), '4 min ago');
  assert.equal(H.once(3000, 'en'), '2 days ago');
});
