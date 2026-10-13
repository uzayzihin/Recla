// /karsilastirma DURAĞAN (E dalgası · e-karsilastirma · 2 Eki) · YALNIZ PROTOTİP
// Anayasa kural 9 (en eski · mevcut · güncel; recla.app + /app; yan yana + tek tek; renkler yan yana; telefondan açılır) +
// şef kararı B34 (seçici/başka prototip 0; canlı geçiş yok; durağan). Her kapının kırmızı örneği bu dosyada.
//   node --test --test-timeout=300000 test/kars-duragan.test.mjs
import { test } from 'node:test';
import { tarayiciYok } from './_ortam.mjs';
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, existsSync, mkdtempSync, cpSync, mkdirSync, renameSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
// robotun eski adı parçalı yazılır (test/isim-gocu depoda eski adı sayar; bu dosya yalnız onu YAKALAYAN denetleyicidir)
const ESKI = 'Rea' + 'der Claude';
const ESKI_AD = new RegExp('[Mm]üşteri|MÜŞTERİ|Rea' + 'der\\s*Claude');

const K = join(dirname(fileURLToPath(import.meta.url)), '..');
const SAYFA = readFileSync(join(K, 'karsilastirma/index.html'), 'utf8');

// Üreticinin kapıları, verilen kökteki sayfa üzerinde (kopya kök = kırmızı örnek)
const sina = (kok = K) => spawnSync('python3', ['-c', `
import sys, pathlib
sys.path.insert(0, ${JSON.stringify(join(K, 'tools/kur'))})
import kur_tek_kars as t
t.K = pathlib.Path(${JSON.stringify(kok)})
for ad, ok, ay in t.sina((t.K / 'karsilastirma/index.html').read_text()):
    print(('OK ' if ok else 'KALDI ') + ad)
`], { encoding: 'utf8' });

test('üretici kapıları yeşil ve basılı sayfa üreticiyle bayt eşit', () => {
  const r = spawnSync('python3', ['tools/kur/kur_tek_kars.py', '--sina'], { cwd: K, encoding: 'utf8' });
  assert.equal(r.status, 0, r.stdout + r.stderr);
});

test('durağan: betik, form öğesi, iframe, palet/alt/tema/fiyat anahtarı, ortak prototip bloğu 0', () => {
  assert.doesNotMatch(SAYFA, /<script|<button|<select|<input|<iframe|<form|rc-proto|serit\.js|palet=|[?&]alt=|[?&]tema=|fiyat=a|onclick/i);
});

test('kural 9: iki yüzey × iki genişlik × üç zaman = 12 hücre, her biri görsel (tek başına açılır)', () => {
  for (const id of ['site', 'app']) {
    const b = SAYFA.slice(SAYFA.indexOf(`<section id="${id}"`), SAYFA.indexOf('</section>', SAYFA.indexOf(`<section id="${id}"`)));
    const fig = b.match(/<figure>[\s\S]*?<\/figure>/g) || [];
    assert.equal(fig.length, 6, id);
    for (const f of fig) { const m = f.match(/<a href="([^"]+)"[^>]*><img src="([^"]+)"/); assert.ok(m && m[1] === m[2] && existsSync(join(K, m[1])), f.slice(0, 80)); }
    for (const s of ['En eski', 'Mevcut · canlı', 'Yeni tasarım']) assert.equal(b.split(`<b>${s}</b>`).length - 1, 2, id + ' ' + s);
  }
  assert.match(SAYFA, /id="renkler"[\s\S]*Yeni tasarımın paleti \(PPB\)[\s\S]*Eski taslak rengi/);   // A20: görünen "prototip" 0
  // onarım 1: 8 eski/mevcut görselin altında ölçüm notu · /app başlığında ekran farkı notu
  assert.equal(SAYFA.split('Eski/mevcut sayfanın kendi metni; yeni sürümde bu sözler yok.').length - 1, 8);
  assert.match(SAYFA, /<h2 id="app-b">recla\.app\/app<\/h2><p class="not ekran-notu">Ekranlar farklı: eski = karşılama · mevcut = giriş · yeni = ana ekran/);
});

test('B11 + B17: #fiyat iki yol ve üç zincir bloğu (PPB ↔ kendi rengi) korunur', () => {
  assert.match(SAYFA, /<section id="fiyat"[\s\S]*Varsayılan · Aylık abonelik ücreti, işinize getireceğimiz tahmini yeni aylık kârın %10-20(?:'|&#x27;)si; en az 5\.000 \$\/ay\.[\s\S]*İkinci yol · fiyat sitede yazılmaz/);
  for (const z of ['pcssoft', 'cryptohighway', 'uzayzihin']) assert.match(SAYFA, new RegExp(`id="zincir-${z}"[\\s\\S]*?Varsayılan · PPB[\\s\\S]*?İkinci seçenek · kendi rengi`));
});

// GİZLİLİK (ortak kural · zincir-onizleme kapısının desenleri + anayasa iç kodları)
const GIZLI = [
  ['iç yol', /(Bilinc\/|Robotlar\/|Masters\/|eylem-defteri|plan-anlik|\/Users\/|cikti\/2026|\.md:\d+)/],
  ['Mac', /\bMac'?te\b|bu Mac|ustareader|thereader/i],
  ['defter başlığı', /\b(LOCAL ·|WORKTREE ·|DENETİM ·|TEK A\b|ÜRETİM ·|ONARIM ·|fiş )/],
  ['commit', /(?<![#\w])[0-9a-f]{7,12}(?![\w])/],
  ['kullanıcı saati', /(kullanıcı|senin|sözün)[^<]{0,40}\b\d{1,2}[:.]\d{2}|\b\d{1,2}:\d{1,2}x\b/i],
  ['iç unvan', /Recla Move|Orkestra Şefi|Savaş Lordu|Lider robot|First Systemized|(^|[^\p{L}])şef([^\p{L}]|$)/iu],
  ['iç kod', /(?<![\w#])(?:[ASVDB]\d{1,2}|kural \d{1,2})(?![\w])/],
];
const sizinti = h => GIZLI.filter(([, r]) => r.test(h.replace(/<style[\s\S]*?<\/style>/g, ' '))).map(([ad]) => ad);
test('gizlilik: sayfada iç yol, Mac, defter başlığı, commit, kullanıcı saati, iç unvan, iç kod yok · "müşteri" 0', () => {
  assert.deepEqual(sizinti(SAYFA), []);
  assert.doesNotMatch(SAYFA.replace(/<[^>]+>/g, ' '), /[Mm]üşteri/);
});
test('kırmızı: gizlilik desenleri gerçek iz örneklerini yakalar', () => {
  for (const [ornek, ad] of [['Bilinc/orkestra/x.md:12', 'iç yol'], ["(Mac'te)", 'Mac'], ['LOCAL · ÜRETİM', 'defter başlığı'], ['uç b9356672', 'commit'],
    ['kullanıcı 19:3x', 'kullanıcı saati'], ['Recla Move', 'iç unvan'], ['şef kararı', 'iç unvan'], ['B34 kararı', 'iç kod'], ['kural 9', 'iç kod']])
    assert.ok(sizinti(`<p>${ornek}</p>`).includes(ad), ornek);
  assert.deepEqual(sizinti('<p>Kaynak İzi: AI Automation · K1533 · #C85A3A · 1280 px · şeffaf</p>'), []);
});

// GÖRSEL GİZLİLİK: OCR kaydı görselin sha256'sına bağlı (test/kanit/karsilastirma/ocr.py → ocr.json). Görsel değişip OCR yenilenmezse KALDI.
//   Tüm görsellerde iç iz / iç unvan / commit / okuma saati 0. "müşteri" ve eski ad yalnız EN ESKİ ve MEVCUT çekimde olabilir:
//   karşılaştırılan sayfaların kendi yazısıdır (ölçüm); yeni tasarım ve ek görsellerde 0.
const GORSEL = [
  ['iç iz', /Bilinc|Robotlar\/|Masters\/|\/Users|LOCAL ·|DENETİM ·|Mac.te|ustareader|thereader|eylem-defteri|plan-anlik/],
  ['iç unvan', /Recla Move|Orkestra Şefi|Savaş Lordu|Lider robot|First Systemized/i],
  ['commit', /(?<![#\w])[0-9a-f]{7,12}(?![\w])/],
  ['okuma saati', /\b\d{1,2}[:.]\d{2}\s*\)?\s*\/?\s*okuma/i],
];
const OLCUM = /(-eski-|-mevcut-)/;
const gorselIhlal = (ad, metin) => {
  const m = metin.replace(/\n/g, ' / '), b = GORSEL.filter(([, r]) => r.test(m)).map(([x]) => x);
  if (!OLCUM.test(ad) && ESKI_AD.test(m)) b.push('müşteri/eski ad yeni görselde');
  return b;
};
const sha = f => createHash('sha256').update(readFileSync(f)).digest('hex');
test('görsel gizlilik: yayına giden her görselin OCR kaydı güncel ve ihlal 0', () => {
  const ocr = JSON.parse(readFileSync(join(K, 'test/kanit/karsilastirma/ocr.json'), 'utf8'));
  const gorseller = [...new Set([...SAYFA.matchAll(/src="\/karsilastirma\/gorsel\/([^"]+)"/g)].map(m => m[1]))];
  assert.equal(gorseller.length, 20);
  for (const g of gorseller) {
    assert.ok(ocr[g], g + ' OCR kaydı yok');
    assert.equal(ocr[g].sha256, sha(join(K, 'karsilastirma/gorsel', g)), g + ' görsel değişmiş, OCR yenilenmeli');
    assert.deepEqual(gorselIhlal(g, ocr[g].metin), [], g);
  }
});
test('kırmızı: görsel kuralı iç yolu ve yeni görseldeki "müşteri"yi yakalar, eski ölçümde müşteriye izin verir', () => {
  assert.deepEqual(gorselIhlal('d-app-guncel-375.webp', 'Kaynak izi alanı / Masters/strategic-marketing'), ['iç iz']);
  assert.deepEqual(gorselIhlal('d-site-guncel-375.webp', 'Müşteri gelmiyor'), ['müşteri/eski ad yeni görselde']);
  assert.deepEqual(gorselIhlal('site-ana-ilk-eski-375-acik.webp', 'Müşteri gelmiyor / ' + ESKI), []);
});

test('kırmızı: üretici kapıları bozulmuş kopyada KALDI verir (betik · palet anahtarı · iç yol · commit · eski kırmızı · kayıp görsel)', () => {
  const kok = mkdtempSync(join(tmpdir(), 'kars-')); mkdirSync(join(kok, 'karsilastirma'));
  cpSync(join(K, 'karsilastirma/gorsel'), join(kok, 'karsilastirma/gorsel'), { recursive: true });
  const bozuk = [
    ['etkileşim 0', SAYFA.replace('</main>', '<script>1</script></main>')],
    ['etkileşim 0', SAYFA.replace('href="/app"', 'href="/app?palet=p0"')],
    ['gizlilik · iç yol', SAYFA.replace('</main>', '<p>Bilinc/orkestra</p></main>')],
    ['gizlilik · commit', SAYFA.replace('</main>', '<p>uç b9356672</p></main>')],
    ['eski kırmızı 0 (renk örneği dahil)', SAYFA.replace('--vurgu:#C85A3A', '--vurgu:#FF0033')],
    ['renk örneği kutusu yalnız PPB izin kümesinde', SAYFA.replace('</section>', '<i class="ornek-renk" style="background:#E93957"></i></section>')],
    ['eski kırmızı 0 (renk örneği dahil)', SAYFA.replace('</section>', '<i class="ornek-renk" style="background:#E0002E"></i></section>')],
    // onarım 1 (şef kararı 2-3): ölçülmüş eski/mevcut görselin notu ve /app ekran farkı notu düşerse KALDI
    ['eski/mevcut her görselin altında ölçüm notu', SAYFA.replace('<small class="olcum-notu">Eski/mevcut sayfanın kendi metni; yeni sürümde bu sözler yok.</small>', '')],
    ['/app ekran notu', SAYFA.replace('Ekranlar farklı: eski = karşılama', 'Ekranlar: eski = karşılama')],
  ];
  for (const [kapi, h] of bozuk) {
    writeFileSync(join(kok, 'karsilastirma/index.html'), h);
    assert.match(sina(kok).stdout, new RegExp('KALDI ' + kapi.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')), kapi);
  }
  writeFileSync(join(kok, 'karsilastirma/index.html'), SAYFA);
  assert.doesNotMatch(sina(kok).stdout, /KALDI/, 'bozulmamış kopya yeşil');
  renameSync(join(kok, 'karsilastirma/gorsel/d-app-guncel-375.webp'), join(kok, 'karsilastirma/gorsel-tasindi.webp'));
  assert.match(sina(kok).stdout, /KALDI her görsel diskte/);
});

// RENK: sayfanın görünen her rengi (zemin · yazı · kenar) Recla Beyni ∪ Claude iPhone kümesinde (tek_fark/fr.mjs --izin).
//   İstisna yalnız renk ÖRNEĞİ kutuları (.ornek-renk: ölçülen eski/mevcut renkler belge olarak) ve ekran görüntüleri (img).
test('renk: görünen renkler izinli kümede (375/1280 × açık/koyu), örnek kutuları ve görseller hariç', { skip: tarayiciYok() }, () => {
  const r = spawnSync('node', ['--input-type=module', '-e', `
import { chromium, sunucu } from ${JSON.stringify(join(K, 'tools/kur/tek_fark/srv.mjs'))};
import { execFileSync } from 'node:child_process';
const IZIN = execFileSync('node', [${JSON.stringify(join(K, 'tools/kur/tek_fark/fr.mjs'))}, '--izin']).toString().trim().split(' ');
const { srv, U } = await sunucu(); const b = await chromium.launch(); const dis = {};
for (const w of [375, 1280]) for (const t of ['light', 'dark']) {
  const c = await b.newContext({ viewport: { width: w, height: 900 }, colorScheme: t }); const p = await c.newPage();
  await p.goto(U + '/karsilastirma/', { waitUntil: 'load' });
  const x = await p.evaluate(IZ => { const S = new Set(IZ), out = [];
    const hx = v => [...String(v).matchAll(/rgba?\\((\\d+), (\\d+), (\\d+)(?:, ([\\d.]+))?\\)/g)].filter(m => m[4] === undefined || +m[4] > 0)
      .map(m => '#' + [m[1], m[2], m[3]].map(n => (+n).toString(16).padStart(2, '0')).join('').toUpperCase());
    for (const e of document.querySelectorAll('body *')) { if (e.closest('.ornek-renk') || e.tagName === 'IMG') continue;
      const s = getComputedStyle(e); if (s.display === 'none') continue;
      const ren = [...hx(s.backgroundColor)];
      if ([...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())) ren.push(...hx(s.color));
      for (const k of ['Top', 'Bottom', 'Left', 'Right']) if (parseFloat(s['border' + k + 'Width']) > 0) ren.push(...hx(s['border' + k + 'Color']));
      if (e instanceof SVGGeometryElement && s.fill && s.fill !== 'none') ren.push(...hx(s.fill));  // yalnız boyayan şekil (fr.mjs ile aynı)
      for (const h of ren) if (!S.has(h)) out.push(h + ' ' + e.tagName.toLowerCase()); }
    return out; }, IZIN);
  for (const h of x) dis[h] = (dis[h] || 0) + 1; await c.close(); }
await b.close(); srv.close(); console.log(JSON.stringify(dis));`], { encoding: 'utf8', timeout: 240000 });
  assert.equal(r.status, 0, r.stderr);
  assert.deepEqual(JSON.parse(r.stdout.trim().split('\n').pop()), {});
});
