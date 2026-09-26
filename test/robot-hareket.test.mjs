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
//   6 · PR #60 onarımı (24 Eyl 20:5x): D1 sınama ayrı sayılır · D2 pencere · D3 bozuk kayıt · D4 günlük bağlantısının adı ·
//       D5 boş paket/boş liste "canlı" demez · 0078 okuyucusu sınamayı ayrı sayar (kırmızı örnekler hareket.py --sina'da)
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
  // onarımın kırmızı örnekleri (e2b99cf'de her biri kırmızıydı; PR gövdesinde eski kodla ölçüm)
  assert.match(r.stdout, /D1 10 çalışma → gerçek 3 · sınama 6 \(kendi akışı 0\)/);
  const d2 = r.stdout.match(/D2 6000 satırlık geçmiş → paket (\d+) \(pencere dışı (\d+)\) · 30 günde 6000 → (\d+) \(kesilen (\d+)\)/);
  assert.ok(d2 && Number(d2[1]) <= 4000 && Number(d2[2]) > 0 && d2[3] === '4000' && d2[4] === '2000', r.stdout);
  assert.match(r.stdout, /D3 bozuk 3 \+ pr aralık dışı 1 → toplama sürdü, 5 satır/);
  assert.match(r.stdout, /D5 boş paket durdu · gelecek zaman 1 → 0/);
});

test('2 · sayfa üreticisi --sina: anlık dosyaya iz enjekte → basım durur', () => {
  const r = py('tools/kur/kur_hareket.py', '--sina');
  assert.equal(r.status, 0, r.stderr + r.stdout);
  assert.match(r.stdout, /kırmızı 5\/5 durdu/);
  assert.match(r.stdout, /meta kırmızı 3\/3 durdu/, 'E2 meta kapısı: 217 karakter · güven cümlesi sonda · title 61 → üçü de durmalı');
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
    // Ana logo (S11, kur_ortak.ISARET) canlı hâli aynı kökenin özet dosyasını sabit yolla okur; başka adres yok.
    const fetchler = [...s.matchAll(/fetch\(([^,)]+)/g)].map((m) => m[1].trim()).filter((a) => a !== '"/robots/hareket.json"');
    assert.deepEqual([...new Set(fetchler)], ['URL'], `${f}: fetch yalnız data-hk-kaynak'tan (aynı köken)`);
  }
  assert.match(oku('robots.html'), /data-hk-kaynak="\/robots\/hareket\.json"/);
  assert.match(oku('robots/hareket/index.html'), /data-hk-kaynak="\/robots\/hareket-tam\.json"/);
});

test('3 · JS yorumları: iç dosya adı · okuyucu/yazıcı işlev adı · migration numarası · yasak ad 0 (kaynağı görüntüleyen de görmez)', () => {
  // Denetçi 2. tur ikinci koşusu (25 Eyl 04:15): bu PR'ın eklediği "/* Canlı hareket (kur_hareket.py) … → Vercel rewrite → robot_hareket_oku() (0078) */"
  // yorumu ziyaretçiye iç dosya adı ve yasak ad taşıyordu; terim/metin kapısı betik yorumlarını taramaz. Bu kapı yalnız blok yorumları ölçer:
  // dizge içindeki metin (RC_KIMLIK ders adları gibi) yorum değildir, kapsam dışı.
  const YASAK = /\.py\b|robot_hareket_|0078|vercel|supabase|n8n|github|claude|playwright|lighthouse/i;
  for (const f of ['robots.html', 'robots/hareket/index.html']) {
    const s = oku(f);
    const yorumlar = [...s.matchAll(/<script[\s>][\s\S]*?<\/script>/g)].flatMap((m) => {
      const dizgesiz = m[0].replace(/"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'/g, '""');
      return [...dizgesiz.matchAll(/\/\*[\s\S]*?\*\//g)].map((y) => y[0]);
    });
    assert.ok(yorumlar.some((y) => y.includes('Canlı hareket')), `${f}: canlı hareket betiğinin açıklama yorumu bulunamadı`);
    for (const y of yorumlar) assert.ok(!YASAK.test(y), `${f}: JS yorumu iç ad ya da yasak ad taşıyor: ${y.slice(0, 140).replace(/\s+/g, ' ')}`);
  }
});

const gorunur = (s) => s.replace(/<script[\s>][\s\S]*?<\/script>/g, '').replace(/<style[\s>][\s\S]*?<\/style>/g, '');

test('4 · /robots bölümü: anlık dosyanın sayıları · 10 + 20 satır · "koşu"/"hüküm" sayısı yok', () => {
  const s = oku('robots.html');
  const b = gorunur(s).split('id="hareket"')[1].split('</section>')[0];
  const say = (a) => Number((b.match(new RegExp(`data-hk-sayac="${a}">(\\d+)<`)) || [])[1]);
  const sy = ANLIK.sayac;
  const gec = ['kaldi', 'sapti', 'hata', 'eksik', 'yarim'].reduce((t, x) => t + (sy.sonuc[x] || 0), 0);
  assert.deepEqual([say('s24'), say('g7'), say('gecmeyen7'), say('birlesme7'), say('sinama24'), say('sinama7')],
    [sy.s24, sy.g7, gec, sy.tur.birlesme || 0, sy.sinama24, sy.sinama7]);
  // D1 başlığı (kullanıcı 24 Eyl 20:3x): "Recla 7/24 çalışıyor · son 24 saatte N hareket", N = gerçek iş
  const duz = b.replace(/<[^>]+>/g, '');
  assert.ok(duz.includes(`Recla 7/24 çalışıyor · son 24 saatte ${sy.s24} hareket`), 'başlık yok ya da sayı gerçek iş değil');
  const liste = b.split('data-hk-liste>')[1].split('</ol>')[0];
  const devam = b.split('data-hk-devam>')[1].split('</ol>')[0];
  assert.equal((liste.match(/<li class="hk-s( hk-sinama)?">/g) || []).length, Math.min(10, ANLIK.son.length));
  assert.equal((devam.match(/<li class="hk-s( hk-sinama)?">/g) || []).length, Math.max(0, Math.min(30, ANLIK.son.length) - 10));
  assert.ok(!/\d+ (koşu|hüküm|kayıt)\b|\((tamamı|all of it)\)/.test(b.replace(/<[^>]+>/g, ' ')), 'bölüm koşu/hüküm sayısı basmamalı');
  assert.match(b, /href="\/robots\/hareket"/);
});

test('4 · /robots/hareket: tek h1, anlık dosyanın her satırı, gün başlıkları gerçek ve sınama satırını ayrı tutar', () => {
  const s = gorunur(oku('robots/hareket/index.html'));
  assert.equal((s.match(/<h1/g) || []).length, 1);
  const sinama = ANLIK.son.filter((r) => r.tur === 'sinama').length;
  assert.equal((s.match(/<li class="hk-s">/g) || []).length, ANLIK.son.length - sinama);
  assert.equal((s.match(/<li class="hk-s hk-sinama">/g) || []).length, sinama);
  let gercek = 0, sn = 0;
  for (const m of s.matchAll(/<h2 class="gozetim"><span data-i18n="k\d+">([^<]*)<\/span>/g)) {
    const g = m[1].match(/ · (\d+) hareket/); if (g) gercek += Number(g[1]);
    const x = m[1].match(/ · (\d+) sınama ya da eski sürüm/); if (x) sn += Number(x[1]);
  }
  assert.deepEqual([gercek, sn], [ANLIK.son.length - sinama, sinama]);
});

test('6 · D1: sınama satırı yalnız iki etiketle gelir; sayaç dağılımlarında sınama yok (gerçek iş ayrı)', () => {
  const SIN = new Set(['akis_sinama', 'akis_eski_surum']);
  for (const r of ANLIK.son) assert.equal(r.tur === 'sinama', SIN.has(r.etiket), `${r.etiket} · ${r.tur}`);
  const sy = ANLIK.sayac;
  assert.ok(!('sinama' in sy.tur), 'tür dağılımı gerçek iş sayar, sınamayı değil');
  for (const a of ['sinama24', 'sinama7', 'sinama_toplam']) assert.equal(typeof sy[a], 'number', a);
  assert.equal(sy.g7, Object.values(sy.tur).reduce((t, x) => t + x, 0));
  // 0078: okuyucu gerçek ve sınamayı ayırır; tur CHECK'inde sinama var
  assert.match(MIG, /gercek as \(select g\.\* from gecmis g where g\.tur <> 'sinama'\)/);
  assert.match(MIG, /'sinama24', \(select count\(\*\) from sinama g/);
});

test('6 · D4: satır bağlantısı "kayıt" değil, günlüğün son satırını söyler (saat günlüğün kendi <time> öğesinden)', () => {
  const s = oku('robots.html') + oku('robots/hareket/index.html');
  assert.ok(!/class="hk-kanit"[^>]*><span data-i18n="k\d+">kayıt</.test(s), 'eski "kayıt" bağlantı adı kaldı');
  for (const ad of ['organizasyon', 'site', 'satis', 'kurulum']) {
    const zam = [...oku(`robots/${ad}/log/index.html`).matchAll(/<time datetime="(\d{4}-\d\d-\d\dT\d\d:\d\d)/g)].map((m) => m[1]).sort();
    const son = zam[zam.length - 1];
    const saat = son.slice(11, 16);
    if (s.includes(`href="/robots/${ad}/log"`)) {
      assert.match(s, new RegExp(`href="/robots/${ad}/log"><span data-i18n="k\\d+">günlük · son satırı \\d+ \\S+ ${saat}<`), ad);
    }
  }
});

test('6 · D5: toplayıcı ve 0078 boş paketle nabzı tazelemez', () => {
  assert.match(MIG, /if v_i = 0 then\s+return jsonb_build_object\('gelen', 0, 'yeni', 0, 'guncellenen', 0, 'nabiz', 'degismedi'\);/);
  assert.match(oku('tools/kur/hareket.py'), /if not paket\.get\("satirlar"\):\s+raise HareketDurdu\("boş paket/);
});

// 7 · öz-denetim 1. tur (Robotlar/site/kayit/20260924-pr60-ozdenetim-1/rapor.md): E1 satır 14 · E2 satır 13
test('7 · E1: "Recla 7/24 çalışıyor" başlığının altında ölçülmüş ayrım satırı; sayfa açıklık yüzdesi uydurmaz', () => {
  for (const f of ['robots.html', 'robots/hareket/index.html']) {
    const b = gorunur(oku(f)).split('data-hk-kip=')[1].split('</section>')[0].replace(/<[^>]+>/g, ' ');
    const i = b.indexOf('Recla 7/24 çalışıyor');
    assert.ok(i >= 0, `${f}: başlık yok`);
    const j = b.indexOf('7/24 şirketi anlatır, bu listeyi değil: robot hareketleri gün içinde öbekler hâlinde gelir');
    assert.ok(j > i, `${f}: ayrım satırı başlığın altında değil`);
    assert.ok(b.includes('açık kalma süresi bu listeden ayrı ölçülür; o ölçüm kurulana dek burada açıklık yüzdesi yazmaz'), `${f}: sistem açıklığı ayrımı yok`);
    assert.ok(!/%\s?\d|\d\s?%|uptime/i.test(b), `${f}: ölçülmemiş açıklık yüzdesi basılmış`);
  }
  assert.ok(oku('robots/hareket/index.html').includes('24/7 describes the company, not this list'), 'EN karşılığı sözlükte yok');
});

test('7 · E2: /robots/hareket meta açıklaması ≤160 ve güven cümlesi başta · title ≤60 · og = description · og:image 1200×630', () => {
  const s = oku('robots/hareket/index.html');
  const desc = s.match(/<meta name="description" content="([^"]*)">/)[1];
  const og = s.match(/<meta property="og:description" content="([^"]*)">/)[1];
  const title = s.match(/<title>([^<]*)<\/title>/)[1];
  assert.ok(desc.length <= 160, `description ${desc.length} > 160`);
  assert.ok(desc.startsWith('Müşteri adı ve dosya yolu basılmaz.'), 'güven cümlesi başta değil');
  assert.equal(og, desc);
  assert.ok(title.length <= 60, `title ${title.length} > 60`);
  assert.match(s, /<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">/);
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
  assert.equal(H.durum(v(5, { son: [] })).kip, 'basili', 'D5: son yazım taze ama hareket listesi boşsa canlı denmez');
  assert.equal(H.durum(v(5, { son: [{ ...satir, kanit_yolu: 'https://ornek.com' }] })).kip, 'basili');
  assert.equal(H.durum(v(5, { son: [{ ...satir, robot: 'github' }] })).kip, 'basili');
  assert.equal(H.once(0, 'tr'), 'az önce');
  assert.equal(H.once(4, 'tr'), '4 dk önce');
  assert.equal(H.once(125, 'tr'), '2 sa önce');
  assert.equal(H.once(4, 'en'), '4 min ago');
  assert.equal(H.once(3000, 'en'), '2 days ago');
});
