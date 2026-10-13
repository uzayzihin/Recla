// Kalıcı robotlar · /robots bağlantısı (fiş 20260929-1836 Aşama 2). Kullanıcı 29 Eyl 17:58: "live olmaliyiz her salise guncellenmeli" ·
// 18:0x "IMPLEMENT / LOG everything - every action auditable.". Basılı sayfaları ölçer: 18 kart × 6 alan · tepe panoda her sayının ölçüm
// anı + kaynağı · /robots/<rol>/log 18/18 · basılı hâl "canlı" demez · gizlilik sızıntısı 0 · çıplak "şef" 0 (İ07) · canlı yoklama
// aynı kökenden. Kırmızı örnekler (sahte canlılık · maskesiz alan · kaynaksız sayı) tools/robot/sayfa_test.py'de; burada koşturulur.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const oku = (f) => readFileSync(path.join(KOK, k22Eski(f)), 'utf8');
const require = createRequire(import.meta.url);
const C = require(path.join(KOK, k22Eski('tools/robot/canli/canli.js')));
const SAYFA = oku('robots.html');
const KALICI = JSON.parse(oku('robots/kalici.json'));
const PANO = JSON.parse(oku('robots/pano.json'));
const gorunur = (s) => s.replace(/<script[\s>][\s\S]*?<\/script>/g, ' ').replace(/<style[\s>][\s\S]*?<\/style>/g, ' ');
const duz = (s) => gorunur(s).replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ');
const bolum = () => {
  const g = gorunur(SAYFA);
  const i = g.indexOf('<section class="bolum" id="kalici"');
  return i < 0 ? '' : g.slice(i, g.indexOf('</section>', i) + 10);
};
// kalici.py _SEF ile aynı: çıplak "şef" ve çekimleri; "şeffaf · şefkat · şeftali" değil
// Denetçi #119 E1: gövde + her ek ("şefinin" dahil); şeffaf · şefkat · şeftali hariç
const SEF = /(?<![\p{L}\p{N}_])[Şş](?:ef|EF)(?![fFkKtT])[\p{L}]*/u;

// K10 (onarım 2): yayından çekilen robot günlükleri (kur_pb_v2_site.YAYINDAN_CEKILEN'deki /robots/<yol>/log)
const CEKILEN = new Set(['olcum']);

test('sayfa_test.py: kırmızı örnekler (sahte canlılık · maskesiz alan · kaynaksız sayı · kart kümesi · günlük beyaz listesi)', () => {
  const r = spawnSync('python3', [path.join(KOK, k22Eski('tools/robot/sayfa_test.py'))], { cwd: KOK, encoding: 'utf8' });
  assert.equal(r.status, 0, r.stdout + r.stderr);
});

test('yer: bölüm kadro tepesinin hemen altında (tepe 4 → kalıcı robotlar → adlı robotlar)', () => {
  const g = gorunur(SAYFA);
  const t4 = g.indexOf('data-tepe="4"'), kl = g.indexOf('<section class="bolum" id="kalici"'), rb = g.indexOf('<section class="bolum" id="robotlar"');
  assert.ok(t4 > 0 && kl > t4 && rb > kl, `sıra: tepe4 ${t4} · kalici ${kl} · robotlar ${rb}`);
  assert.ok(g.slice(g.indexOf('<section class="bolum" id="kadro"'), kl).trimEnd().endsWith('</section>'), 'kalıcı bölüm kadro bölümünün içine girmiş');
});

test('18 kart × 6 alan; kart kümesi = kalici.json; her alanın kaynağı yanında', () => {
  const b = bolum();
  const kartlar = [...b.matchAll(/<article class="kr" id="robot-([a-z0-9-]+)"[\s\S]*?<\/article>/g)];
  assert.equal(kartlar.length, KALICI.robot_sayisi);
  assert.equal(KALICI.robot_sayisi, 18);
  assert.deepEqual(kartlar.map((x) => x[1]), KALICI.robotlar.map((r) => r.yol));
  for (const [a, yol] of kartlar) {
    assert.deepEqual([...a.matchAll(/<dt data-alan="([a-z_]+)"/g)].map((x) => x[1]),
      ['ne_yapar', 'kaynak_izi', 'ne_olctu', 'ne_ogrendi', 'sonraki_adim', 'log'], yol);
    const dd = [...a.matchAll(/<dd>([\s\S]*?)<\/dd>/g)].map((x) => x[1]);
    for (const d of dd.slice(0, 5)) assert.match(d, /<small>/, `${yol}: alanın ölçüm/kaynak satırı yok`);
    // K10 (onarım 2 · fabrika 4 Eki): yayından çekilen günlüğe (0 koşu) bağ yok; metin kalır
    if (CEKILEN.has(yol)) assert.doesNotMatch(dd[5], new RegExp(`href="/robots/${yol}/log"`), `${yol}: çekilen günlüğe bağ`);
    else assert.match(dd[5], new RegExp(`href="/robots/${yol}/log"`), `${yol}: log bağlantısı`);
  }
});

test('/robots/<rol>/log 18/18: dosya var, sitemap\'te YOK (SWP K1), tek h1; site ve satış günlüğünde kalıcı koşu bölümü', () => {
  const sm = oku('sitemap.xml');
  for (const r of KALICI.robotlar) {
    const f = `robots/${r.yol}/log/index.html`;
    assert.ok(existsSync(path.join(KOK, k22Eski(f))), f);
    const d = oku(f);
    if (CEKILEN.has(r.yol)) {   // K10: dosya kalır, sitemap'te yok, noindex
      assert.ok(!sm.includes(`<loc>https://recla.app/robots/${r.yol}/log</loc>`), `sitemap'te çekilen: ${f}`);
      assert.ok(d.includes('<meta name="robots" content="noindex">'), `${f}: noindex yok`);
    } else assert.ok(!sm.includes(`<loc>https://recla.app/robots/${r.yol}/log</loc>`), `sitemap'te log (SWP K1: log sayfaları sitemap'ten çıkar, scUvUjUp ASR:43): ${f}`);
    assert.equal((d.match(/<h1/g) || []).length, 1, f);
    assert.ok(d.includes('id="kalici-kosular"'), `${f}: kalıcı koşu bölümü yok`);
    assert.equal((d.match(/<details class="kkosu"/g) || []).length, r.kosu.toplam, `${f}: koşu sayısı`);
    assert.ok(existsSync(path.join(KOK, k22Eski(`robots/${r.yol}/kosular.json`))), `${r.yol}/kosular.json`);
  }
});

test('tepe pano: her sayının kutusunda ölçüm anı (ISO) + kaynak kodu + görünür saat ve kaynak', () => {
  const b = bolum();
  const kutu = [...b.matchAll(/<div class="pt"([^>]*)>([\s\S]*?)<\/small><\/div>/g)];
  assert.ok(kutu.length >= 10, `kutu ${kutu.length}`);
  assert.equal((b.match(/<div class="pt"/g) || []).length, kutu.length, 'biçim dışı kutu');
  for (const [, oz, ic] of kutu) {
    const o = oz.match(/data-olcum="(\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d[+-]\d\d:\d\d)"/);
    assert.ok(o && /data-kaynak="[a-z_]+"/.test(oz), `kaynaksız sayı: ${oz}`);
    assert.ok(ic.includes(`<time datetime="${o[1]}"`), 'görünür ölçüm saati yok');
    // onarım 1 B29 (METIN-SONUC §5 c-10): ölçülemeyen değer okura maske değil «ölçülmedi» (eski basım ████ da tanınır)
    assert.match(ic, /<b[^>]*>(████|[\d.]+|<span[^>]*>ölçülmedi<\/span>)<\/b>/);
  }
  // sayılar basılı JSON'la birebir
  const ks = PANO.nabiz.kosan.sayim;
  const top = Object.entries(ks).filter(([t]) => t !== 'onay').reduce((a, [, n]) => a + n, 0);
  assert.match(b, new RegExp(`<b data-canli="kosan-toplam">${top}</b>`));
  assert.match(b, new RegExp(`<b data-canli="sayim-onay">${ks.onay}</b>`));
  assert.match(b, new RegExp(`<b>${KALICI.robot_sayisi}</b>`));
  assert.match(b, new RegExp(`<b>${PANO.sistem.sayi}</b>`));
  const bitti = KALICI.robotlar.reduce((a, r) => a + r.kosu.bitti, 0);
  assert.match(b, new RegExp(`<b>${bitti}</b>`));
});

test('sahte canlılık 0: basılı hâl "canlı" demez, sonsuz animasyon yok; "1 sn\'de bir güncellenir" ve gecikme yuvası var', () => {
  const b = bolum();
  const d = b.match(/<span data-canli="durum">([^<]*)<\/span>/);
  assert.ok(d && !/^\s*(canlı|live)/i.test(d[1]), d && d[1]);
  assert.ok(!b.includes('data-canli-durum="canli"'));
  assert.match(b, /<section class="bolum" id="kalici" data-canli-durum="basili">/, 'canli.js durumu kök öğede tazeler; CSS aynı öğeye bakar');
  assert.match(SAYFA, /#kalici\[data-canli-durum="canli"\]/);
  assert.ok(!/animation\s*:[^;"]*infinite/.test(SAYFA.split('id="kalici"')[1].split('</section>')[0]));
  // Onarım 30 Eyl (fiş 20260930-0804 İŞ 3): "akış bağlı değil" ile "1 sn'de bir güncellenir" aynı anda görünmez; basılı hâlde çözünürlük
  // yuvası boş, canli.js akış bağlanınca yazar (test/robot-canli-onarim.test.mjs ölçer).
  assert.match(b, /data-canli="cozunurluk"><\/span>/);
  assert.match(b, /data-canli="gecikme">henüz ölçülmedi/);
  // basılı nabız ilk okuma olarak verilir: bağlantısız görünüm "canlı" değil
  const g = C.gorunum((() => { const x = C.yeni(); C.al(x, PANO.nabiz, PANO.nabiz.gonderim, true); return x; })(), Date.now(), 0);
  assert.notEqual(g.durum, 'canli');
});

test('donuk 27 Eyl sayısı 0 (yeni bölüm): her ölçüm anı basımın günü', () => {
  const b = bolum();
  const anlar = [...b.matchAll(/data-olcum="(\d{4}-\d\d-\d\d)T/g)].map((x) => x[1]);
  assert.ok(anlar.length > 0);
  assert.ok(!/27 Eyl/.test(duz(b)), 'yeni bölümde 27 Eyl');
  assert.ok(anlar.every((a) => a >= '2026-09-29'), anlar.join(','));
});

test('gizlilik: yeni bölüm + 16 yeni günlük + site/satış günlüğü: yol · e-posta · @ad · adres · jeton 0; tabir ("ders") 0', () => {
  const YASAK = /[\w.+-]+@[\w-]+\.[a-z]{2,}|(?<![\w.])@[A-Za-z0-9_.]{3,}|\/Users\/|\/private\/|https?:\/\/(?!recla\.app)|www\.|eyJ[A-Za-z0-9_-]{20}|sk-[A-Za-z0-9]{8}/i;
  const metinler = [['robots.html#kalici', duz(bolum())]];
  for (const r of KALICI.robotlar) {
    const d = oku(`robots/${r.yol}/log/index.html`);
    const govde = d.split('<main class="sayfa">')[1].split('</main>')[0].replace(/<p class="imza">[\s\S]*?<\/p>/, ' ');
    metinler.push([r.yol, duz(govde)]);
  }
  for (const [ad, t] of metinler) {
    assert.ok(!YASAK.test(t), `${ad}: ${(t.match(YASAK) || [])[0]}`);
    assert.ok(!/(?<![\p{L}])[Dd]ers|lessons?(?![a-z])/u.test(t), `${ad}: tabir`);
  }
});

test('İ07: /robots · /robots/kadro · /robots/hareket · llms.txt · bütün günlükler: çıplak "şef" 0 (şeffaf/şefkat sayılmaz)', () => {
  assert.ok(!SEF.test('şeffaf ölçüm, şefkat, şeftali'));
  assert.ok(SEF.test('şefin denetçisi') && SEF.test('Şef · denetçi') && SEF.test('Recla şefinin ayrı denetçisi') && SEF.test('şeflerimizden'));
  const dosya = ['robots.html', 'robots/kadro/index.html', 'robots/hareket/index.html', 'llms.txt',
    ...KALICI.robotlar.map((r) => `robots/${r.yol}/log/index.html`),
    ...['organizasyon', 'kurulum', 'musteri-bulma'].map((g) => `robots/${g}/log/index.html`)];
  for (const f of dosya) {
    const s = oku(f);
    const tr = [...s.matchAll(/var TR=(\{.*?\}), EN=/gs)].map((x) => Object.values(JSON.parse(x[1])).join(' ')).join(' ');
    // görünür metin + sözlük + meta/og açıklaması + JSON-LD (denetçi E1: "Recla şefinin" og/meta/JSON-LD'de kaçmıştı)
    const meta = [...s.matchAll(/<meta[^>]+content="([^"]*)"/g)].map((x) => x[1]).join(' ');
    const ld = [...s.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((x) => x[1]).join(' ');
    const t = (f.endsWith('.txt') ? s : duz(s)) + ' ' + tr + ' ' + meta + ' ' + ld;
    const m = t.match(SEF);
    assert.ok(!m, `${f}: "${m && t.slice(Math.max(0, m.index - 40), m.index + 30)}"`);
  }
});

test('canlı yoklama aynı kökenden: /robots/canli.json → robot_canli_oku, 1 sn CDN önbelleği; CSP değişmedi', () => {
  const v = JSON.parse(oku('vercel.json'));
  const rw = v.rewrites.find((r) => r.source === '/robots/canli.json');
  const sayac = v.rewrites.find((r) => r.source === '/robots/sayac.json');
  assert.ok(rw && /\/rest\/v1\/rpc\/robot_canli_oku\?apikey=/.test(rw.destination));
  assert.equal(rw.destination.split('apikey=')[1], sayac.destination.split('apikey=')[1], 'anon anahtarı öteki okuyucularla aynı');
  const h = v.headers.find((x) => x.source === '/robots/canli.json').headers;
  assert.ok(h.some((x) => x.key === 'Cache-Control' && /s-maxage=1(?!\d)/.test(x.value)));
  assert.ok(h.some((x) => x.key === 'X-Robots-Tag' && x.value === 'noindex'));
  assert.ok(SAYFA.includes("yoklama: '/robots/canli.json'") || SAYFA.includes('yoklama: "/robots/canli.json"'));
  assert.ok(!/supabase\.co|apikey|eyJ[A-Za-z0-9_-]{20,}/.test(SAYFA));
});

test('canli.js rol adları ve yayın yolları kalici.json ile birebir (tek kaynak kalici.py)', () => {
  assert.deepEqual(Object.keys(C.ROL_AD).sort(), KALICI.robotlar.map((r) => r.anahtar).sort());
  for (const r of KALICI.robotlar) {
    assert.deepEqual(C.ROL_AD[r.anahtar], [r.ad, r.ad_en], r.anahtar);
    assert.equal(C.ROL_YOL[r.anahtar] || r.anahtar, r.yol, r.anahtar);
  }
});

test('göç 0091: tek satır nabız, anon yalnız okur, yazıcı yalnız service_role, yayın yeniden koşulabilir; uygulanmadı notu', () => {
  const sql = oku('supabase/migrations/0091_robot_canli_nabiz.sql');
  assert.match(sql, /anahtar\s+text primary key check \(anahtar = 'recla'\)/);
  assert.match(sql, /revoke all on public\.robot_canli_nabiz from anon, authenticated;/);
  assert.match(sql, /grant execute on function public\.robot_canli_yaz\(jsonb\) to service_role;/);
  assert.match(sql, /revoke all on function public\.robot_canli_yaz\(jsonb\) from public, anon, authenticated;/);
  assert.match(sql, /not exists \(select 1 from pg_publication_tables/);
  assert.match(sql, /UYGULAMA AYRI "EVET" İSTER/);
});

test('ücretsiz ilk iş yok (kullanıcı 29 Eyl 19:1x): /robots ücretsiz keşif/teşhis/ilk iş ve sıfır fiyat iddiası 0', () => {
  const g = SAYFA.replace(/<style[\s>][\s\S]*?<\/style>/g, ' ');
  const tr = [...SAYFA.matchAll(/var TR=(\{.*?\}), EN=(\{.*?\});/gs)].flatMap((x) => [...Object.values(JSON.parse(x[1])), ...Object.values(JSON.parse(x[2]))]).join(' ');
  const t = g + ' ' + tr;
  const IDDIA = /(?:ücretsiz|bedava)\s+(?:keşif|teşhis|ilk(?!\s+iş\s+yok)|deneme)|(?:keşif|teşhis|ilk iş|ilk vaka)[^.<]{0,30}ücretsiz(?!\s+(?:ilk iş\s+)?yok)|(?<!no )free (?:discovery|diagnosis|first|trial)|"price":\s*"0"/i;
  const m = t.match(IDDIA);
  assert.ok(!m, m && t.slice(Math.max(0, m.index - 40), m.index + 60));
  assert.ok(IDDIA.test('Üç kademe olur: ücretsiz keşif (yalnız ilk vaka için)') && IDDIA.test('{"price": "0"}'), 'kalıp eski metni yakalamalı');
  assert.ok(!IDDIA.test('Ücretsiz ilk iş yok: ilk vaka Recla’nın kendi sitelerinin zinciridir') && !IDDIA.test('There is no free first job'), 'olumsuz cümle yakalanmamalı');
  assert.ok(IDDIA.test('a free discovery (only for the first case study'), 'EN eski metin yakalanmalı');
});

// Kullanıcı 29 Eyl 20:4x: "Bak 0 ajan diyor, ajanı gectim robotlar var sistemler var araclar var oturumlar var backgroud tasklar var
// molyarlarca hareket geceklestiriyor recla, ama 0 yaziyor orda." Dakikalık canlı satır (/robots/anlik.json) sahte DOM'da koşar.
import vm from 'node:vm';
import { k22Eski, k22Yeni } from './_ka22.mjs';
// Onarım O3 (fiş 20260930-0804): oturum ve asistan sınıfları bu satırda sayılmaz; /robots'ta pano kutusuna işaret, /robots/hareket'te
// aynı uçtan (/robots/canli.json, tanım 2) tek tanımın sayısı.
const CANLI = () => ({ kosan: { olcum: Date.now() - 5000, tanim: 2, sayim: { lider: 1, cip: 0, diger: 0, is_akisi: 2, alt_ajan: 0, onay: 1 } } });
async function anlikSatiri(sayfa, cevap, simdiFark = 0, canli = CANLI()) {
  const s = oku(sayfa);
  const js = s.slice(s.indexOf('/* Şu an koşan · son 60 sn'), s.indexOf('})();', s.indexOf('/* Şu an koşan · son 60 sn')) + 5);
  const el = () => ({ hidden: true, textContent: '', classList: { remove() {}, toggle() {} } });
  const metin = el(), km = el(), kp = el();
  const K = Object.assign(el(), { getAttribute: (a) => a === 'data-hk-canli-kaynak' ? '/robots/canli.json' : '/robots/anlik.json', querySelector: () => metin });
  const hareket = sayfa.includes('hareket');
  const document = { hidden: false, documentElement: { lang: 'tr' }, addEventListener() {},
    querySelector: (q) => ({ '[data-hk-anlik]': K, '[data-ha-kosan]': hareket ? kp : null, '[data-ha-kosan-metin]': hareket ? km : null,
      '[data-canli="kosan-toplam"]': hareket ? null : el() })[q] || null };
  const fetch = (u) => u === '/robots/canli.json' ? (canli === null ? Promise.reject(new Error('ağ')) : Promise.resolve({ ok: true, json: () => Promise.resolve(canli) }))
    : cevap === null ? Promise.reject(new Error('ağ')) : Promise.resolve({ ok: true, json: () => Promise.resolve(cevap) });
  const pencere = {};
  vm.runInNewContext(js, { document, fetch, window: Object.assign(pencere, { fetch }), setInterval() {}, Date, Math, JSON, isFinite, Promise });
  await new Promise((r) => setTimeout(r, 20));
  return hareket ? km.textContent : metin.textContent;
}
const anlik = (yasSn, kosan) => {
  const simdi = new Date(), olcum = new Date(simdi - yasSn * 1000);
  return { surum: 1, simdi: simdi.toISOString(), olcum_zamani: olcum.toISOString(), olculemedi: ['sekme'], son60: { cagri: 14, yanit: 11, jeton: 1442560 },
    kosan: Object.assign({ surec: 54, ust_oturum: 1, alt_ajan: 0, is_akisi: 2, masaustu: 0, robot: 0, denetci: 0, akis_aktif: 15, zamanli: 2, saglik: 5 }, kosan) };
};

test('canlı satır: iş akışı koşarken "yok" demez; taze ölçüm "şu an", bayat ölçüm yaşını söyler; okunamazsa "ölçülemedi" (KIRMIZI örnekler)', async () => {
  for (const f of ['robots/hareket/index.html', 'robots.html']) {
    const taze = await anlikSatiri(f, anlik(40));
    assert.match(taze, f === 'robots.html'
      ? /^Şu an koşan \(ölçüm 40 sn önce\): oturum ve asistan robotu: üstteki 'koşan iş' kutusu \(tek tanım\) · 15 açık otomasyon akışı · 2 zamanlı iş · 5 sağlıklı servis ucu · 54 süreç/
      : /^Şu an koşan \(ölçüm 40 sn önce\): 3 oturum ve asistan robotu \(tek tanım, \/robots panosu, ölçüm \d+ sn önce\) · 15 açık otomasyon akışı · 2 zamanlı iş · 5 sağlıklı servis ucu · 54 süreç/, f);
    assert.ok(!/\d+ oturum · \d+ iş akışı ajanı/.test(taze), `${f}: KIRMIZI: ikinci 'koşan' tanımı (anlik.json oturum sayısı) geri geldi`);
    assert.ok(!/yok/.test(taze.split(' · ölçülen 0')[0]), `${f}: KIRMIZI: koşan varken "yok" dendi`);
    assert.match(taze, /ölçülen 0: masaüstü oturumu, kendi başına çalışan robot, denetçi · ölçülemedi \(████\): açık sekme/);
    assert.match(taze, /ondan önceki 60 sn: 14 araç çağrısı, 11 model yanıtı, 1,44 milyon jeton\./);
    const bayat = await anlikSatiri(f, anlik(1800));
    assert.match(bayat, /^Koşanların son ölçümü \(30 dk önce\)/, `${f}: KIRMIZI: 30 dk eski ölçüm "şu an" dendi`);
    assert.match(await anlikSatiri(f, anlik(300)), /^Son ölçümde koşan \(5 dk önce\)/);
    assert.equal(await anlikSatiri(f, null), 'Şu an koşan ölçülemedi: canlı ölçüm okunamadı.', `${f}: okunamayan ölçüm 0/yok olmamalı`);
    const bos = await anlikSatiri(f, anlik(20, { surec: 0, ust_oturum: 0, is_akisi: 0, akis_aktif: 0, zamanli: 0, saglik: 0 }));
    assert.match(bos, /^Şu an koşan \(ölçüm 20 sn önce\): [^·]*oturum ve asistan robotu[^·]* · ölçülen 0: /, 'hepsi 0 ise ölçülen 0 açıkça yazılır');
  }
  assert.ok(!oku('robots/hareket/index.html').includes('kosanYok'), 'eski "Şu an koşan ajan yok" metni sayfada');
});
