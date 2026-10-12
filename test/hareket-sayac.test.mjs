// Asla azalmayan hareket sayacı (S22 · D1 · 0089): toplayıcı (tools/kur/hareket_sayac.py) ↔ göç ↔ okuma yolu ↔ basılı sayfalar.
//
// Neden (kullanıcı, birebir; döküm 1495f1d1, 29 Eyl 05:26-05:27): "LOG EVERYTHING - EVERY ACTION AUDITABLE" · "dalga mi geciyorsun son
// gunlerde milyonlarca hareket oldu bir sey degismiyor robots sayfasinda" · "25- CANLI PLANINDA MILYARLARCA CIKIYORDU O 4 GUN ONCEKI PLAN
// SU AN 10 MILYARLARCA CIKMASI LAZIM". Plan (söz alıntısı değil): K22 · K23, sayaç asla eksilmez, altındaki log zamanla arşivlenir
// (25-CANLI-PLAN Context :427; oradaki 26 Eyl sözünün döküm karşılığı yok, soz_topla bul 538 döküm: 0). Bu dosya şunları ölçer:
//   1 · toplayıcının kendi kırmızı/yeşil sınaması: tamlık (N çağrı → N) · tekil jeton (iterations kopyası 0) · aynı dosya iki kez = aynı ·
//       yarım satır bir kez · inode/baş özeti değişince çift sayım 0 · dosya silinince toplam düşmez · gizlilik (sır · e-posta · yol ·
//       komut · müşteri adı · oturum kimliği yayında 0) · küçülen/yollu/metinli paket DURUR · git artımlı · defter kaybı (29 Eyl
//       doğrulayıcısı T5 kırılım kalır · T6 donma yok, çift sayım yok · T7 basılının altına inmez, --yaz küçüğü yazmaz) · izin 600 ·
//       onarım 2: T8 ~/.recla bütünüyle gitse de BAŞKA dizindeki ikinci ayna tutar (kırmızı örnek: o da yoksa düşer) · kök içinde
//       kopyalanan/taşınan döküm yeni döküm/koşu sayılmaz, gerçekten yeni döküm sayılır · K24 --izle: değişim yoksa tur ve gönderim
//       0, yeni döküm satırı bir sonraki yoklamada pakete (gerçek saatte ≤ aralık + 4 sn) · K24 kilit: 900 sn turu kilidi tutarken
//       --izle en çok aralık kadar bekler (kırmızı örnek: 120 sn sınırıyla tutucu bitene dek bekler) · K25 koşan SINIF SINIF, ps ALT
//       SINIR (25-CANLI-PLAN:453, :514; kırmızı örnekler: (a) koşan < ps üreten sahte uygulama DURUR (b) ölçülemeyen sınıfı 0 basan
//       sahte uygulama DURUR (c) anlıkta kimlik/yol/hesap adı DURUR), yayına hesap adı ve ps kırılımı gitmez
//   2 · arşiv betiği: taşınan döküm sayaçtan düşmez, arşiv kopyası bayt bayt aynı, okunmamış/yeni dosyaya dokunulmaz
//   3 · 0089 kümeleri = toplayıcı kümeleri; yazıcı sürüm 5 küçülen toplamı REDDEDER, sürüm 1-4 0088'e aynen gider; tetikler; okuyucular
//   4 · okuma yolu aynı köken (rewrite anon anahtarla, 0078'le aynı JWT) · önbellek başlığı
//   5 · basılı sayfalar basılı sayaç dosyasıyla birebir (6 kutu · /robots ve /robots/hareket) · yeni CSS sınıfı 0 · betik asla azaltmaz ·
//       "milyar" sayının <b>'sinde değil etikette (148 px hücrede tek satır) · yöntem notu (26 Eyl 59,47 milyar = satır toplamı) ·
//       kıvrık kesme işareti (TR↔EN değişince görünen karakter aynı)
//   6 · toplayıcı betiği sayacı gönderir; toplayıcı kaynağında satır silen SQL yok
//   7 · K24 anlık gönderici: ayrı plist + betik (depoda, yüklenmedi), --izle aralığı ≤ 60 sn, 900 sn toplayıcısı aynen
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import vm from 'node:vm';
import { k22Eski, k22Yeni } from './_ka22.mjs';

const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const oku = (f) => readFileSync(path.join(KOK, k22Eski(f)), 'utf8');
const ortam = { ...process.env, N8N_API_KEY: '', RECLA_HAREKET_DIS: '0' };
const py = (...a) => spawnSync('python3', a, { cwd: KOK, encoding: 'utf8', env: ortam });
const SOZ = JSON.parse(py('tools/kur/hareket_sayac.py', '--sozluk-json').stdout);
const MIG = oku('supabase/migrations/0089_robot_hareket_sayac.sql');
const SAYAC = JSON.parse(oku('tools/kur/sayac-son.json'));
const kume = (desen) => {
  const m = MIG.match(desen);
  assert.ok(m, `0089: küme okunamadı (${desen})`);
  return [...m[1].matchAll(/'([^']*)'/g)].map((x) => x[1]).sort();
};

test('1 · toplayıcı sınaması: tamlık · tekil jeton · monotonluk · yarım satır · inode · gizlilik · kırmızı paketler (hepsi yeşil)', () => {
  const r = py('tools/kur/hareket_sayac.py', '--sina');
  assert.equal(r.status, 0, r.stdout + r.stderr);
  const m = r.stdout.match(/hareket_sayac sınama: (\d+)\/(\d+) yeşil/);
  assert.ok(m && m[1] === m[2] && +m[2] >= 75, r.stdout.slice(-400));
  for (const ad of ['tamlık', 'iterations kopyası sayılmaz', 'yarım son satır', 'inode değişti', 'baş özeti değişti',
    'alt ajan dökümü silindi', 'gizlilik', 'küçülen toplam', 'birimde yol', 'defter: yanit satırı silme',
    'T5 · defter silindi + masaüstü kökü yok', 'T6 · defter kaybıyla aynı turda gelen yeni hareket', 'T6 · kaybolan kök geri geldi',
    'T7 · defter VE ayna kayboldu', 'T7 · --yaz basılıdan küçüğü REDDEDER', 'yalnız sahibince okunur (600)',
    'T8 · ikinci ayna başka dizinde yazıldı', 'T8 · kırmızı örnek', 'T8 · ~/.recla bütünüyle gitti, yalnız ikinci ayna kaldı',
    'kopya döküm: kök içinde kopyalanan', 'kopya döküm: kök içinde taşınan', 'kopya döküm: gerçekten yeni döküm yine sayıldı',
    'K24 · izle: ilk yoklama paket gönderir', 'K24 · değişim yokken yoklama defter turu da koşmaz', 'K24 · yeni döküm satırı',
    'K24 · hareket durunca anlık boşaltılır', 'K24 · 900 sn turu defteri değiştirdi', 'K24 · aralık en çok 60 sn', 'K24 · gerçek saat',
    'K24 · kilit: 900 sn turu kilidi', 'K24 · kilit: tur kilidi 6 sn', 'K24 · kilit kırmızı örneği', 'K24 · kilit gerçek saat',
    'K25 · sınıf sınıf', 'K25 · ölçülemeyen sınıf 0 yazılmaz', 'K25 · ps ALT SINIR', 'K25 · denetçinin sahte girişi',
    'K25 · KIRMIZI (a)', 'K25 · KIRMIZI (b)', 'K25 · KIRMIZI (c)', 'K25 · ağ sınıfları', 'K25 · zamanlı işler', 'K25 · yayına']) {
    assert.ok(r.stdout.includes(ad), `sınamada "${ad}" yok`);
  }
});

test('2 · arşiv: taşınan döküm sayaçtan düşmez · arşiv kopyası aynı · okunmamış ya da yeni dosyaya dokunulmaz', () => {
  const r = py('tools/kur/hareket_arsiv.py', '--sina');
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /hareket_arsiv sınama: (\d+)\/\1 yeşil/);
  assert.ok(r.stdout.includes('arşiv yalnız sahibince okunur'), 'arşiv izin sınaması (600/700) yok');
  const kaynak = oku('tools/kur/hareket_arsiv.py');
  assert.match(kaynak, /kip = "tasi" if "--uygula" in argv/, 'varsayılan kip kuru olmalı');
  assert.ok(kaynak.indexOf('os.remove(str(p))') > kaynak.indexOf('_sha(gecici, gz=True) != kaynak_sha'), 'kaynak doğrulamadan önce kaldırılıyor');
});

test('3 · 0089 kümeleri = toplayıcı (birim · kaynak · dakika rolü · sınıf); kaynak-birim eşleşmesi = KAYNAK_BIRIM', () => {
  const birim = kume(/birim\s+text primary key check \(birim in \(([\s\S]*?)\)\),/);
  assert.deepEqual(birim, [...SOZ.birim].sort());
  assert.deepEqual(kume(/kaynak\s+text not null check \(kaynak in \(([^)]*)\)\)/), [...SOZ.kaynak].sort());
  assert.deepEqual(kume(/rol\s+text not null check \(rol in \(([\s\S]*?)\)\),/), [...SOZ.dakika_rol].sort());
  assert.deepEqual(kume(/sinif\s+text not null check \(sinif in \(([^)]*)\)\)/), [...SOZ.dakika_sinif].sort());
  assert.deepEqual(kume(/c_birim\s+constant text\[\] := array\[([\s\S]*?)\];/), [...SOZ.birim].sort());
  assert.deepEqual(kume(/c_kaynak\s+constant text\[\] := array\[([\s\S]*?)\];/), [...SOZ.kaynak].sort());
  assert.deepEqual(kume(/c_kosan\s+constant text\[\] := array\[([\s\S]*?)\];/), [...SOZ.kosan_sinif].sort());
  for (const x of SOZ.kosan_tur) assert.ok(SOZ.kosan_sinif.includes(x), `döküm sınıfı ${x} K25 kümesinde yok`);
  assert.match(MIG, /olculemedi\s+jsonb not null default '\[\]'::jsonb/, '0089: ölçülemeyen sınıflar sütunu yok');
  assert.match(MIG, /'olculemedi', coalesce\(\(select olculemedi from a\), '\[\]'::jsonb\)/, 'anlık okuyucusu ölçülemeyenleri yazmıyor');
  assert.deepEqual(kume(/c_son60\s+constant text\[\] := array\[([\s\S]*?)\];/), [...SOZ.son60].sort());
  const eslesme = MIG.match(/constraint robot_hareket_sayac_kaynak_eslesme check \(([\s\S]*?)\)\n\);/)[1];
  for (const [k, birimler] of Object.entries(SOZ.kaynak_birim)) {
    assert.ok(eslesme.includes(`'${k}'`), `eşleşme kısıtında ${k} yok`);
    for (const b of birimler) assert.ok(eslesme.includes(`'${b}'`), `eşleşme kısıtında ${k}·${b} yok`);
  }
  assert.ok(MIG.includes(`deger between 0 and ${SOZ.sayi_ust}`), 'üst sınır toplayıcıyla aynı değil');
  assert.ok(MIG.includes(`> ${SOZ.dakika_ust}`) || MIG.includes(`jsonb_array_length(p_paket->'dakika') > ${SOZ.dakika_ust}`));
  // araç adı, sır izi, oturum sözcüğü kümelerde yok (paket metin kapısı bunları durdurur)
  const yasak = /claude|n8n|github|supabase|token|secret|session/i;
  for (const v of [...SOZ.birim, ...SOZ.kaynak, ...SOZ.dakika_rol, ...SOZ.kosan_sinif]) assert.ok(!yasak.test(v), v);
});

test('3 · 0089 yazıcı: sürüm 5 küçülen toplamı REDDEDER · 1-4 aynen 0088 (yaz4) · tetikler · okuyucular anon · 0088 okuyucuları değişmez', () => {
  assert.match(MIG, /alter function robot_hareket_yaz\(jsonb\) rename to robot_hareket_yaz4/);
  assert.match(MIG, /is distinct from '5' then\s+return robot_hareket_yaz4\(p_paket\);/);
  assert.match(MIG, /toplamı yayındakinden küçük \(sayaç asla azalmaz\)/);
  for (const t of ['robot_hareket_sayac', 'robot_hareket_sayac_kaynak', 'robot_hareket_dakika']) {
    assert.match(MIG, new RegExp(`before update or delete on ${t}\\n`), `${t}: satır tetiği yok`);
    assert.match(MIG, new RegExp(`before truncate on ${t}\\n`), `${t}: truncate tetiği yok`);
  }
  assert.match(MIG, /\(v_n->>v_alan\)::numeric < \(v_o->>v_alan\)::numeric/);
  assert.match(MIG, /grant execute on function robot_hareket_sayac_oku\(\) to anon/);
  assert.match(MIG, /grant execute on function robot_hareket_anlik_oku\(\) to anon/);
  assert.match(MIG, /revoke all on function robot_hareket_yaz\(jsonb\) from public, anon, authenticated;/);
  assert.ok(!/create or replace function robot_hareket_(oku|konusmali_oku|sahip_oku)\(/.test(MIG), '0088 okuyucuları yeniden tanımlanmamalı (yazici 4 kalır)');
  assert.ok(!/\bdelete\s+from\b|\btruncate\s+robot/i.test(MIG.replace(/^--.*$/gm, '')), 'göç satır silmez');
});

test('4 · okuma yolu aynı köken: /robots/sayac.json + /robots/anlik.json → 0089 okuyucuları, 0078 ile aynı anon anahtar', () => {
  const v = JSON.parse(oku('vercel.json'));
  const bul = (s) => v.rewrites.find((r) => r.source === s);
  const hareket = bul('/robots/hareket.json');
  const anahtar = new URL(hareket.destination).searchParams.get('apikey');
  for (const [s, fn] of [['/robots/sayac.json', 'robot_hareket_sayac_oku'], ['/robots/anlik.json', 'robot_hareket_anlik_oku']]) {
    const r = bul(s);
    assert.ok(r, `${s} rewrite yok`);
    const u = new URL(r.destination);
    assert.equal(u.origin + u.pathname, new URL(hareket.destination).origin + '/rest/v1/rpc/' + fn);
    assert.equal(u.searchParams.get('apikey'), anahtar, 'anahtar 0078 okuyucusununkiyle aynı değil');
    assert.ok(MIG.includes(`function ${fn}()`), `${fn} göçte yok`);
  }
  const rol = JSON.parse(Buffer.from(anahtar.split('.')[1], 'base64url').toString()).role;
  assert.equal(rol, 'anon', 'rewrite anahtarı anon değil');
  const baslik = v.headers.find((h) => h.source === '/robots/:dosya(hareket|hareket-tam|sayac|anlik).json');
  assert.ok(baslik && baslik.headers.some((x) => x.key === 'X-Robots-Tag'), 'sayaç yolları önbellek/noindex başlığında değil');
});

test('5 · basılı sayaç dosyası kapıdan geçer, jeton ≥ 34,59 milyar (29 Eyl 07:59 basılı tekil ölçüm; asla azalmaz), hiçbir birim negatif değil', () => {
  const r = spawnSync('python3', ['-c', 'import json,sys; sys.path.insert(0,"tools/kur"); import hareket_sayac as H; '
    + 'H.sayac_kapisi(json.load(open("tools/kur/sayac-son.json"))); print("ok")'], { cwd: KOK, encoding: 'utf8', env: ortam });
  assert.equal(r.stdout.trim(), 'ok', r.stderr);
  assert.ok(SAYAC.birim.jeton >= 34594841362, `jeton ${SAYAC.birim.jeton} < 34.594.841.362`);
  assert.equal(SAYAC.birim.jeton, SAYAC.birim.jeton_okunan + SAYAC.birim.jeton_yazilan);
  assert.ok(SAYAC.birim.cagri >= 154520 && SAYAC.birim.git_satir >= 543258 && SAYAC.birim.arsiv_dosya >= 13336581, JSON.stringify(SAYAC.birim));
  // 26 Eyl'in 59,47 milyarı satır toplamıydı; o anın bu sayaçla toplamı 27,42 milyar (hareket_sayac.py başlığı): basılı sayı ondan büyük
  assert.ok(SAYAC.birim.jeton > 27426242214, 'basılı jeton 26 Eyl tekil toplamının altında');
});

test('5 · /robots ve /robots/hareket: altı kutu basılı dosyayla birebir · yalnız mevcut sınıflar · betik basılıdan küçüğü yazmaz', () => {
  for (const f of ['robots.html', 'robots/hareket/index.html']) {
    const doc = oku(f);
    const blok = doc.match(/<div class="hk-sinif" data-hk-toplam data-hk-toplam-kaynak="\/robots\/sayac\.json">[\s\S]*?<\/p><\/div>/);
    assert.ok(blok, `${f}: sayaç bloğu yok`);
    const kutu = [...blok[0].matchAll(/data-hk-toplam-sayi="(\w+)" data-hk-toplam-deger="(\d+)"/g)].map((m) => [m[1], +m[2]]);
    assert.deepEqual(kutu.map((x) => x[0]), ['jeton', 'cagri', 'yanit', 'git_satir', 'kosu', 'arsiv_dosya'], f);
    for (const [b, n] of kutu) assert.equal(n, SAYAC.birim[b], `${f}: ${b} basılı ${n} ≠ dosya ${SAYAC.birim[b]}`);
    // yeni CSS 0: bloktaki her sınıf sayfanın başka yerinde de kullanılıyor (kaynak = /robots'un çip sarmalayıcısı)
    const siniflar = new Set([...blok[0].matchAll(/class="([^"]+)"/g)].flatMap((m) => m[1].split(/\s+/)));
    const disari = doc.replace(blok[0], '');
    for (const s of siniflar) {
      assert.ok(['hk-alt', 'hk-baslik', 'hk-sayac', 'hk-sinif', 'k', 'kaynak'].includes(s), `${f}: yeni sınıf ${s}`);
      assert.ok(new RegExp(`class="[^"]*\\b${s}\\b`).test(disari), `${f}: ${s} sınıfı yalnız sayaç bloğunda`);
    }
    assert.ok(doc.includes(`data-hk-toplam-an="${SAYAC.olcum_zamani}"`), `${f}: ölçüm zamanı basılı dosyayla aynı değil`);
    // Sayının <b>'si içinde eleman YOK: '.hk-sayac span' kuralı (display:block · 13,5 px · soluk) içteki span'a da uyar; sayı mevcut
    // sınıf kutusunun 26 px mürekkep rakamı yerine küçük ve soluk basılırdı (29 Eyl doğrulayıcısı, hesaplanmış stil). Çeviri anahtarı
    // <b>'nin kendisinde, TR ve EN sözlüğünde.
    assert.match(doc, /\.hk-sayac span\{display:block;font-size:13\.5px/, `${f}: '.hk-sayac span' kuralı değişti, bu sınamayı güncelle`);
    const sayilar = [...blok[0].matchAll(/<b data-hk-toplam-sayi="(\w+)"([^>]*)>([\s\S]*?)<\/b>/g)];
    assert.equal(sayilar.length, 6, `${f}: altı sayı yok`);
    for (const [, ad, oz, ic] of sayilar) {
      assert.ok(!ic.includes('<'), `${f}: ${ad} sayısının içinde eleman var (${ic.slice(0, 40)}): '.hk-sayac span' onu küçültür`);
      const k = (oz.match(/ data-i18n="(k\d+)"/) || [])[1];
      assert.ok(k, `${f}: ${ad} sayısında çeviri anahtarı yok`);
      assert.equal([...doc.matchAll(new RegExp(`"${k}": "([^"]*)"`, 'g'))].length, 2, `${f}: ${k} TR ve EN sözlüğünde yok`);
      assert.ok(doc.includes(`"${k}": "${ic}"`), `${f}: ${k} TR değeri basılı sayıyla aynı değil`);
    }
    // "milyar" sayının <b>'sinde değil etikette: 1280 genişlikte 148 px hücrede "34,47 milyar" iki satıra kırılıyordu (29 Eyl doğrulayıcısı)
    const jb = blok[0].match(/<b data-hk-toplam-sayi="jeton"([^>]*)>([^<]*)<\/b>(?:<span[^>]*>)+([^<]*)<\/span>/);
    assert.ok(jb && / data-hk-toplam-bicim="milyar"/.test(jb[1]) && /^\d{1,3}(\.\d{3})*,\d\d$/.test(jb[2]), `${f}: jeton sayısı biçimi ${jb && jb[2]}`);
    assert.equal(jb[3], 'milyar jeton işlendi', `${f}: milyar etikette değil`);
    assert.ok(!/milyar|billion/.test(sayilar.map((x) => x[3]).join(' ')), `${f}: sayı <b>'sinde birim`);
    // yöntem notu: 26 Eyl'in 59,47 milyarı satır toplamı; tekil 17,34 milyar; o anın bu sayaçla toplamı 27,42 milyar
    assert.ok(blok[0].includes('bu yolla 59,47 milyar ölçülmüştü, tekil sayıları 17,34 milyardı; bu sayaçla o anın toplamı 27,42 milyar.'), `${f}: yöntem notu`);
    // kesme işareti kıvrık: HTML'deki metin ile TR sözlüğündeki aynı karakter (dil değişince görünen karakter değişmez)
    assert.ok(!/[A-Za-zçğıöşüÇĞİÖŞÜ]'[a-zçğıöşü]/.test(blok[0].replace(/<[^>]+>/g, ' ')), `${f}: sayaç bloğunda düz kesme işareti`);
    // mevcut sınıf kutusunun rakamı da çıplak (aynı kural, aynı görünüm)
    for (const [, ic] of doc.matchAll(/<b data-hk-sinif-sayac="\w+">([\s\S]*?)<\/b>/g)) assert.ok(!ic.includes('<'), `${f}: sınıf rakamında eleman`);
  }
  // betik (vm): canlı değer büyükse yazılır, küçükse basılı kalır; 404'te dokunmaz
  const doc = oku('robots/hareket/index.html');
  const betik = doc.match(/\/\* Asla azalmayan sayaç[\s\S]*?\}\)\(\);/)[0];
  const kutular = {};
  const el = (ad, deger) => ({ _t: '', a: { 'data-hk-toplam-sayi': ad, 'data-hk-toplam-deger': String(deger) },
    getAttribute(k) { return k in this.a ? this.a[k] : null; }, setAttribute(k, v) { this.a[k] = v; }, removeAttribute(k) { delete this.a[k]; },
    set textContent(v) { this._t = v; }, get textContent() { return this._t; } });
  kutular.jeton = el('jeton', 100); kutular.cagri = el('cagri', 50);
  kutular.jeton.a['data-hk-toplam-bicim'] = 'milyar';
  kutular.jeton.a['data-i18n'] = 'k1'; kutular.cagri.a['data-i18n'] = 'k2';
  const zaman = el('zaman', 0); zaman.a = { 'data-hk-toplam-an': '2026-09-29T06:00:00+03:00' };
  const K = { getAttribute: () => '/robots/sayac.json', querySelectorAll: () => [kutular.jeton, kutular.cagri],
    querySelector: (s) => (s.includes('zaman') ? zaman : null) };
  let cevap = null;
  const ctx = { window: {}, console: { info() {} }, Intl, Date, Math, String, isNaN,
    document: { hidden: false, documentElement: { lang: 'tr' }, querySelector: () => K, addEventListener() {} },
    fetch: () => Promise.resolve({ ok: !!cevap, json: () => Promise.resolve(cevap) }), setInterval() {} };
  ctx.window.fetch = ctx.fetch;
  vm.createContext(ctx);
  cevap = { surum: 1, yazici: 5, olcum_zamani: '2026-09-29T04:30:00+00:00', birim: { jeton: 34451975275, cagri: 49 } };
  vm.runInContext(betik, ctx);
  return new Promise((ok) => setTimeout(ok, 20)).then(() => {
    assert.equal(kutular.jeton.textContent, '34,45', 'canlı büyük değer yazılmadı (milyar etikette, sayıda değil)');
    assert.equal(kutular.jeton.a['data-hk-toplam-deger'], '34451975275');
    assert.ok(!('data-i18n' in kutular.jeton.a), 'canlı değer yazıldıktan sonra dil değişimi basılı sözlük değerini geri yazmamalı');
    assert.equal(kutular.cagri.a['data-hk-toplam-deger'], '50', 'canlı küçük değer basılıyı AZALTTI');
    assert.equal(kutular.cagri.textContent, '50');
    assert.match(zaman.textContent, /^Ölçüm 29 Eylül 07:30\.$/);
    assert.equal(ctx.window.RC_SAYAC.kisa(34368165679, 'en', true), '34.36');
    assert.equal(ctx.window.RC_SAYAC.kisa(1234567890123, 'tr', true), '1.234,56');
    assert.equal(ctx.window.RC_SAYAC.kisa(999999999, 'tr'), '999.999.999');
    assert.equal(ctx.window.RC_SAYAC.gecerli({ surum: 1, yazici: 4, birim: {} }), false, 'yazici 4 cevabı sayaç sayılmamalı');
  });
});

test('6 · toplayıcı betiği sayacı gönderir (hareket gönderimi düşse de) · toplayıcı kaynağında satır silen SQL yok', () => {
  const sh = oku('tools/launchd/hareket-topla.sh');
  assert.match(sh, /hareket_sayac\.py" --gonder/);
  assert.ok(!/exec "\$KASA_SH"/.test(sh), 'exec kalırsa sayaç satırı hiç koşmaz');
  const kaynak = oku('tools/kur/hareket_sayac.py').split('def sina(')[0];
  assert.ok(!/delete\s+from|truncate/i.test(kaynak.replace(/raise\(abort, 'defter: satır silinmez'\)/g, '')), 'toplayıcıda silme');
  assert.match(kaynak, /before delete on %s begin/, 'defter silme tetiği yok');
});

test('7 · K24 anlık gönderici: ayrı plist + betik (depoda, yüklenmedi) · --izle en çok 60 sn · 900 sn toplayıcısı aynen', () => {
  const eski = oku('tools/launchd/app.recla.hareket.plist');
  assert.match(eski, /<key>StartInterval<\/key>\s*<integer>900<\/integer>/, '900 sn toplayıcısı değişmemeli');
  assert.match(eski, /__DEPO__\/tools\/launchd\/hareket-topla\.sh/);
  const pl = oku('tools/launchd/app.recla.hareket-anlik.plist');
  assert.match(pl, /<key>Label<\/key>\s*<string>app\.recla\.hareket-anlik<\/string>/);
  assert.match(pl, /__DEPO__\/tools\/launchd\/hareket-anlik\.sh/, 'plist anlık betiği çağırmalı');
  assert.match(pl, /<key>KeepAlive<\/key>\s*<true\/>/, 'sürekli süreç');
  assert.ok(!/StartInterval/.test(pl), 'anlık gönderici aralıkla değil sürekli koşar');
  assert.match(pl, /__HOME__\/Library\/Logs\/recla-hareket-anlik\.log/);
  assert.match(pl, /YÜKLENMEDİ/, 'plist yüklenmediğini söylemeli');
  const sh = oku('tools/launchd/hareket-anlik.sh');
  const m = sh.match(/hareket_sayac\.py" --izle --aralik (\d+)/);
  assert.ok(m && +m[1] >= 1 && +m[1] <= 60, 'anlık betik --izle --aralik ≤ 60 koşmalı');
  assert.match(sh, /"\$KASA_SH" n8n-api,robot-hareket --/, 'sır kasadan: webhook başlığı + aktif akış okuması (K25), başka sır yok');
  const r = py('tools/kur/hareket_sayac.py', '--sozluk-json');
  assert.equal(r.status, 0);
  const kaynak = oku('tools/kur/hareket_sayac.py');
  assert.match(kaynak, /^IZLE_SN = 60\b/m, 'aralık tavanı 60 sn');
  assert.match(kaynak, /return max\(1, min\(IZLE_SN, n\)\)/, 'uzun aralık 60a inmeli');
  assert.match(kaynak, /git=False, akis=False, arsiv=False/, 'izle turu hafif olmalı (git · akış · arşiv 900 sn turunda)');
  assert.match(kaynak, /izle_adim\(hal, gonder_fn=gonder_fn, uzak_fn=uzak_fn, kilit_sn=aralik\)/, 'izle kilidi en çok aralık kadar beklemeli (120 değil)');
  assert.ok(!/def ps_sinir\(/.test(kaynak), 'ps üst sınır (ps_sinir) yayın yolunda kalmamalı: plan ps\'i ALT sınır diyor');
});
