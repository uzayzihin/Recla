// =============================================================================
// SUPERVISE · ÇIKTI KİLİDİ + GİRDİ KİLİDİ (şef kararı 24 Eyl, PR #55 onarım 4)
//   node --test test/supervise-kilit.test.mjs
//
// Tehdit modeli: supervise sayfalarının tek yazarı üreticidir (tools/kur/kur_musteri.py). Girdi yolları: teklif dosyası,
// telefon özeti, robot kayıtları. Kapı iki katmandır:
//   (a) ÇIKTI KİLİDİ: depodaki supervise/* (5 sayfa + og.png) üreticinin aynı girdilerle, sayfanın kendi basım anında
//       (<time data-basim>) dondurulmuş saatle taze basımına BAYT eşit; üreticinin basmadığı dosya yok; taze basım bugünkü
//       kapılardan geçer. Elle eklenen her cümle, <style>/CSS content, öznitelik, yuva dışı <p> → KIRMIZI.
//   (b) GİRDİ KİLİDİ: teklifin kilitli bölümleri (§0-§5 ve başlık bloğu; kilit dışı §6 · §7) bölüm bölüm kanonik özetle
//       test/kilit/supervise-teklif.sha256'da. Kilitli bölümde tek bayt değişirse teklif_oku DURUR, basım yok; para hangi
//       sözle yazılırsa yazılsın. Değişiklik yalnız `--kilit-yaz="<gerekçe>"` ile, gerekçe satırıyla, AYNI PR'da.
//
// Neden (bağımsız sınayıcı KALDI @90f6ca8): D1-D4 basılı HTML'e elle eklenen cümle yuva dışında, <li> başında, ::after
// içeriğiyle ya da yuvada katlama eşdeğeriyle (NBSP · &#305;) beyaz listeden geçiyordu; D5 teklifte sözle yazılan para
// ("600 ABD doları" · "altı yüz ABD doları" · "0,6k $" · "600'er dolar") F2 kalıbından kaçıyordu. Kalıp yarışı bitmez,
// kilit biter (#50 test/teslim-kilit.test.mjs düzeni). Üreticinin kendi sınaması: kur_musteri.py supervise --sina
// ("çıktı kilidi" · "girdi kilidi" satırları). Bu test üreticiden bağımsız bozar, üreticiyi yalnız ölçer olarak çağırır.
//
// Girdiler depoda değil (~/Documents/$ ya da RECLA_OLCUM_KOK): yoksa test KIRMIZI olur, sessizce atlamaz.
// =============================================================================
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const KOK = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const KUR = path.join(KOK, 'tools', 'kur', 'kur_musteri.py');
const OLCUM_KOK = process.env.RECLA_OLCUM_KOK || path.join(os.homedir(), 'Documents', '$');
const TEKLIF = path.join(OLCUM_KOK, 'Bilinc', 'recla', 'kararlar-22eyl', '1-supervise-teklif.md');
const KILIT = path.join(KOK, 'test', 'kilit', 'supervise-teklif.sha256');
const kos = (args, env = {}) => spawnSync('python3', [KUR, ...args], {
  cwd: KOK, encoding: 'utf8', timeout: 300000, env: { ...process.env, ...env },
});
const cikti = (r) => `${r.stdout}${r.stderr}`;
const sha = (p) => crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');

test('girdiler yerinde (teklif + kilit dosyası): yoksa kilit ölçülemez, test durur', () => {
  assert.ok(fs.existsSync(TEKLIF), `teklif yok: ${TEKLIF}`);
  assert.ok(fs.existsSync(KILIT), `kilit dosyası yok: ${KILIT}`);
});

test('yeşil: supervise --kilit → girdi kilidi ve çıktı kilidi yeşil (6 dosya bayt aynı)', () => {
  const r = kos(['supervise', '--kilit']);
  assert.equal(r.status, 0, cikti(r));
  assert.match(r.stdout, /^GİRDİ KİLİDİ YEŞİL: .* 18 bölüm \(16 kilitli · kilit dışı: ## 6 · Açık kalanlar \(████ ve sebebi\) · ## 7 · Ölçüm\)/m);
  assert.match(r.stdout, /^ÇIKTI KİLİDİ YEŞİL: supervise · 6 dosya taze basımla bayt aynı/m);
});

// ── (a) ÇIKTI KİLİDİ · D1-D4 ─────────────────────────────────────────────────────────────────────────────────────────
const TERS = 'Pilotun karşılığı incelemede karara bağlanır.';
const DEPO_SV = path.join(KOK, 'supervise');
const oku = (ad) => fs.readFileSync(path.join(DEPO_SV, ad), 'utf8');
// Son bölüm yuvasının cümlesi. supervise-celiski (27 Eyl, v7 §8): görüşme aşamasında tek istek yerine onay cümlesi, düğmesiz.
const TI = oku('e-posta.html').match(/<section class="m-son"><p>([^<]*)<\/p>/)[1];
// [ad, dosya, bozma, kırmızı mesajında beklenen parça]. Her biri 90f6ca8'de beyaz liste + kapılardan GEÇİYORDU (t5/a.py · b.py).
const CIKTI_KIRMIZI = [
  ['D1 · index: m-son öncesi yuva dışı <p>', 'index.html', (s) => s.replace('<section class="m-son">', `<p>${TERS}</p><section class="m-son">`), 'supervise/index.html taze basımla bayt farklı'],
  ['D1 · e-posta: 8. satırın <div>inde <b> öncesi <p>', 'e-posta.html', (s) => s.replace('<div><b>Sonraki görüşme</b>', `<div><p>${TERS}</p><b>Sonraki görüşme</b>`), 'supervise/e-posta.html taze basımla bayt farklı'],
  ['D2 · e-posta: 8. satır <li> başı', 'e-posta.html', (s) => s.replace('<span class="no" aria-hidden="true">8</span>', `<span class="no" aria-hidden="true">8</span>${TERS}`), 'supervise/e-posta.html taze basımla bayt farklı'],
  ['D2 · next-steps: Sizden gereken listesine <li>', 'next-steps.html', (s) => s.replace('<li>Siteye ortak', `<li>${TERS}</li><li>Siteye ortak`), 'supervise/next-steps.html taze basımla bayt farklı'],
  ['D3 · e-posta: <style> ::after içeriği', 'e-posta.html', (s) => s.replace('</head>', `<style>.m-son p::after{content:" ${TERS}"}</style></head>`), 'supervise/e-posta.html taze basımla bayt farklı'],
  ['D4 · e-posta: Tek istek yuvasında NBSP', 'e-posta.html', (s) => s.replace(TI, TI.replaceAll(' ', '\u00a0')), 'supervise/e-posta.html taze basımla bayt farklı'],
  ['D4 · e-posta: Tek istek yuvasında &#305;', 'e-posta.html', (s) => s.replace(TI, TI.replaceAll('ı', '&#305;')), 'supervise/e-posta.html taze basımla bayt farklı'],
];

const kopya = () => {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'sv-kilit-'));
  fs.cpSync(DEPO_SV, path.join(d, 'supervise'), { recursive: true, filter: (k) => path.basename(k) !== '.DS_Store' });
  return d;
};

test('çıktı kilidi: bozulmamış depo kopyası YEŞİL (kırmızıların ölçeği)', () => {
  const d = kopya();
  try {
    const r = kos(['supervise', '--kilit'], { RECLA_HEDEF: d });
    assert.equal(r.status, 0, cikti(r));
    assert.match(r.stdout, /ÇIKTI KİLİDİ YEŞİL: supervise · 6 dosya/);
  } finally { fs.rmSync(d, { recursive: true, force: true }); }
});

for (const [ad, dosya, bozma, beklenen] of CIKTI_KIRMIZI) {
  test(`çıktı kilidi KIRMIZI: ${ad}`, () => {
    const d = kopya();
    try {
      const p = path.join(d, 'supervise', dosya);
      const once = fs.readFileSync(p, 'utf8');
      const sonra = bozma(once);
      assert.notEqual(sonra, once, 'bozma uygulanamadı (kırmızı örnek geçersiz)');
      fs.writeFileSync(p, sonra);
      const r = kos(['supervise', '--kilit'], { RECLA_HEDEF: d });
      assert.equal(r.status, 1, cikti(r));
      assert.ok(cikti(r).includes('ÇIKTI KİLİDİ KIRMIZI (supervise)'), cikti(r));
      assert.ok(cikti(r).includes(beklenen), cikti(r));
    } finally { fs.rmSync(d, { recursive: true, force: true }); }
  });
}

test('çıktı kilidi KIRMIZI: üreticinin basmadığı dosya (supervise/ek.html) ve görselde tek bit', () => {
  for (const [ad, hazirla, beklenen] of [
    ['ek.html', (d) => fs.writeFileSync(path.join(d, 'supervise', 'ek.html'), `<p>${TERS}</p>`), 'üreticinin basmadığı dosya: supervise/ek.html'],
    ['og.png bit', (d) => { const p = path.join(d, 'supervise', 'og.png'); const b = fs.readFileSync(p); b[20000] ^= 1; fs.writeFileSync(p, b); }, 'supervise/og.png taze basımla bayt farklı'],
  ]) {
    const d = kopya();
    try {
      hazirla(d);
      const r = kos(['supervise', '--kilit'], { RECLA_HEDEF: d });
      assert.equal(r.status, 1, `${ad}: ${cikti(r)}`);
      assert.ok(cikti(r).includes(beklenen), `${ad}: ${cikti(r)}`);
    } finally { fs.rmSync(d, { recursive: true, force: true }); }
  }
});

// ── (b) GİRDİ KİLİDİ · D5 ────────────────────────────────────────────────────────────────────────────────────────────
// Üreticinin okuyucusu (teklif_oku) geçici kopya üstünde koşar; depodaki teklif ve kilit dosyasına dokunulmaz.
const HARNESS = `
import sys, json, pathlib
sys.path.insert(0, ${JSON.stringify(path.join(KOK, 'tools', 'kur'))})
import kur_musteri as K
for f in sys.argv[1:]:
    c = dict(K.MUSTERI['supervise'], teklif=pathlib.Path(f))
    try:
        K.teklif_oku(c)
        print(json.dumps({'f': f, 'sonuc': 'GECTI'}))
    except (K.OlcumDurdu, K.KapiKaldi) as e:
        print(json.dumps({'f': f, 'sonuc': 'DURDU', 'neden': str(e)[:400]}, ensure_ascii=False))
`;
const teklifleriOku = (ornekler) => {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'sv-teklif-'));
  try {
    const dosyalar = ornekler.map(([, metin], i) => { const p = path.join(d, `t${i}.md`); fs.writeFileSync(p, metin); return p; });
    const r = spawnSync('python3', ['-c', HARNESS, ...dosyalar], { cwd: KOK, encoding: 'utf8', timeout: 300000 });
    assert.equal(r.status, 0, cikti(r));
    const sonuc = Object.fromEntries(r.stdout.trim().split('\n').map((l) => JSON.parse(l)).map((x) => [x.f, x]));
    return ornekler.map(([ad], i) => ({ ad, ...sonuc[dosyalar[i]] }));
  } finally { fs.rmSync(d, { recursive: true, force: true }); }
};
const T0 = fs.existsSync(TEKLIF) ? fs.readFileSync(TEKLIF, 'utf8') : '';
const degis = (eski, yeni) => { assert.ok(T0.includes(eski), `teklifte yok: ${eski}`); return T0.replace(eski, yeni); };
const K1 = 'İzin yazılı alınır, izinsiz yayın yok';
const S4 = '## 4 · (c) Gönderim biçimi (dersin sırası)\n';

test('girdi kilidi KIRMIZI: D5 (90f6ca8\'de F2\'den kaçan 10 biçim) + gerçek teklif YEŞİL', () => {
  const ornek = [
    ['yeşil: gerçek teklif', T0],
    ['§3.1 600 ABD doları', degis(K1, `${K1}; pilot sonrası aylık 600 ABD doları`)],
    ['§3.1 600 US$', degis(K1, 'İzin yazılı alınır; pilot sonrası aylık 600 US$')],
    ['§3.1 0,6k $', degis(K1, 'İzin yazılı alınır; devam 0,6k $')],
    ['§3.1 20.000 Türk lirası', degis(K1, 'İzin yazılı alınır; devam aylık 20.000 Türk lirası')],
    ["§3.1 600'er dolar", degis(K1, "İzin yazılı alınır; devam iki ay 600'er dolar")],
    ['§3.1 dolar cinsinden 600', degis(K1, 'İzin yazılı alınır; devam dolar cinsinden 600/ay')],
    ['§3.1 Para birimi: seçenek A 600 ABD doları', degis('Fiyat dolar yazılır, tahsilat lira', 'Fiyat dolar yazılır, tahsilat lira; A: 600 ABD doları, B: 500 ABD doları/ay')],
    ['§3.2 düz metin 600 ABD doları', degis('iç taban (§3.3) gösterilmez `Bodmxk4H`.', 'iç taban (§3.3) gösterilmez `Bodmxk4H`. Devam: proje 600 ABD doları, ya da aylık 500 ABD doları.')],
    ['§4 Seçenek A satırı ABD doları', degis(S4, `${S4}\n- Seçenek A · proje: 600 ABD doları · Seçenek B · aylık 500 ABD doları\n`)],
    ['§4 tablo Seçenek II altı yüz ABD doları', degis(S4, `${S4}\n| **Seçenek II** | proje, altı yüz ABD doları |\n`)],
    ['§2 HARİÇ satırına Opsiyon A/B (sayfaya AYNEN basılan hücre)', degis('| Reklam (her kanal) ve reklam bütçesi |', '| Reklam (her kanal) ve reklam bütçesi; Opsiyon A proje, Opsiyon B aylık |')],
  ];
  const s = teklifleriOku(ornek);
  assert.equal(s[0].sonuc, 'GECTI', JSON.stringify(s[0]));
  for (const x of s.slice(1)) {
    assert.equal(x.sonuc, 'DURDU', `${x.ad}: kilit durdurmadı`);
    assert.match(x.neden, /teklif girdi kilidinde değil/, `${x.ad}: ${x.neden}`);
  }
});

// Bölümleri üreticiden bağımsız böl: '## ' bölüm açar; kilitli bölüm '### ' ile de bölünür; kilit dışı §6 · §7'nin içi tek parça.
const KILIT_DISI = ['## 6 · Açık kalanlar (████ ve sebebi)', '## 7 · Ölçüm'];
const bolumler = (metin) => {
  const L = metin.split('\n');
  const b = [{ bas: '(başlık bloğu)', kilitli: true, i: 0 }];
  let ust = true;
  L.forEach((l, i) => {
    if (l.startsWith('## ')) { ust = !KILIT_DISI.includes(l); b.push({ bas: l, kilitli: ust, i }); }
    else if (l.startsWith('### ') && ust) b.push({ bas: l, kilitli: true, i });
  });
  return b.map((x, j) => ({ ...x, son: (b[j + 1]?.i ?? L.length) - 1 }));
};

test('kilit dosyası bağımsız bölmeyle aynı başlıkları, aynı sırada taşıyor (16 kilitli · 2 kilit dışı) ve gerekçe satırı var', () => {
  const k = fs.readFileSync(KILIT, 'utf8').split('\n').filter((l) => l && !l.startsWith('#'));
  const b = bolumler(T0);
  assert.deepEqual(k.map((l) => l.split('  ').slice(1).join('  ')), b.map((x) => x.bas));
  assert.deepEqual(k.map((l) => !l.startsWith('kilit-dışı  ')), b.map((x) => x.kilitli));
  assert.equal(b.filter((x) => x.kilitli).length, 16);
  assert.ok(k.every((l) => /^([0-9a-f]{64}|kilit-dışı)  /.test(l)), 'satır biçimi');
  assert.match(fs.readFileSync(KILIT, 'utf8'), /^# gerekçe: \d{4}-\d\d-\d\d \d\d:\d\d · .{20,}$/m);
});

test('girdi kilidi: her kilitli bölüme TEK karakter → DUR; kilit dışı §6 · §7\'ye sözle para → GEÇER; CRLF → GEÇER', () => {
  const L = T0.split('\n');
  const kir = [];
  for (const x of bolumler(T0).filter((y) => y.kilitli)) {
    let i = x.i + 1;
    while (i <= x.son && (!L[i].trim() || L[i].trim() === '---')) i += 1;
    if (i > x.son) i = x.i;                                                  // gövdesiz bölüm: başlığın kendisi
    const L2 = [...L]; const j = Math.floor(L2[i].length / 2); L2[i] = `${L2[i].slice(0, j)}x${L2[i].slice(j)}`;
    kir.push([`tek karakter: ${x.bas} :${i + 1}`, L2.join('\n')]);
  }
  assert.equal(kir.length, 16);
  const i7 = T0.indexOf('## 7 · Ölçüm');
  const yes = [
    ['§6 tablosuna sözle para', T0.slice(0, i7).replace(/\n+---\n+$/, '') + "\n| 7 | Devam altı yüz ABD doları, 0,6k $, 600'er dolar | seçenek | kim |\n\n---\n\n" + T0.slice(i7)],
    ['§7 sonuna Seçenek A · B sözle', `${T0.replace(/\n+$/, '')}\n- Seçenek A: proje, dolar cinsinden 600/ay · Seçenek B: aylık 20.000 Türk lirası\n`],
    ['CRLF', T0.replaceAll('\n', '\r\n')],
  ];
  const s = teklifleriOku([...kir, ...yes]);
  for (const x of s.slice(0, kir.length)) {
    assert.equal(x.sonuc, 'DURDU', `${x.ad}: kilit durdurmadı`);
    assert.match(x.neden, /teklif girdi kilidinde değil/, x.ad);
  }
  for (const x of s.slice(kir.length)) assert.equal(x.sonuc, 'GECTI', `${x.ad}: ${x.neden}`);
});

test('--kilit-yaz: gerekçesiz ya da kısa gerekçeyle reddedilir, kilit dosyası değişmez; teklif değişmediyse "değişiklik yok"', () => {
  const once = sha(KILIT);
  for (const arg of ['--kilit-yaz', '--kilit-yaz=kısa']) {
    const r = kos(['supervise', arg]);
    assert.equal(r.status, 1, cikti(r));
    assert.match(cikti(r), /kilit yazılmadı: gerekçe yok ya da çok kısa/);
    assert.equal(sha(KILIT), once);
  }
  const r = kos(['supervise', '--kilit-yaz=sınama: teklif değişmedi, kilit dosyasına dokunulmamalı']);
  assert.equal(r.status, 0, cikti(r));
  assert.match(r.stdout, /değişiklik yok: test\/kilit\/supervise-teklif\.sha256 güncel/);
  assert.equal(sha(KILIT), once);
});
