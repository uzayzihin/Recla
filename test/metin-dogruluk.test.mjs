// Görünür metnin doğruluğu: yanlış bilgi satırları 0 · denetçi sayısı tek kaynaktan · "The Run Keyboard" adı çevrilmez ·
// yapım düzeninin iç terimleri görünür metinde 0 · kartı olmayan iç kaynak etiketi çipi gerçek kimliğin yanında basılmaz.
// Her kapının kırmızı örneği var: kapı bozuk metni yakalamazsa test düşer.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync, mkdtempSync, writeFileSync, copyFileSync } from 'node:fs';
import { execFileSync, spawnSync } from 'node:child_process';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { kurucuAyikla } from './_kurucu-bekliyor.mjs';   // KA22 · DKS §AN3
import { k22Eski, k22Yeni } from './_ka22.mjs';

const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const oku = (y) => readFileSync(path.join(KOK, k22Yeni(y)), 'utf8');
const SAYFA10 = ['index.html', 'app/index.html', 'robots.html', 'hakkimizda.html', 'vaka/index.html', 'iletisim.html',
  'yatirimci.html', 'geo/index.html', 'cevaplar.html', 'beyin/index.html'];
const gorunen = (h) => h.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, '').replace(/<[^>]+>/g, '\n')
  .replace(/&#x27;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, '&');

// 1 · yanlış bilgi
const YANLIS = [
  ['iletisim.html', /WhatsApp Komut Paneli|WhatsApp Command Panel/, 'emekli panel'],
  ['robots.html', /Kutusu ana sayfada|box is on the home page/, 'kutu ana sayfada değil'],
  ['hakkimizda.html', /sunucusu olmayan|without a server of its own/, 'sunucu çelişkisi'],
  ['hakkimizda.html', /WhatsApp\/Instagram(?:'|&#x27;)dan gönderim|email\/WhatsApp\/Instagram/, 'bağlı olmayan kanal'],
  ['hakkimizda.html', /Meta WhatsApp Business Cloud API|Meta Graph API/, 'bağlı olmayan kanal altyapıda'],
];
const yanlisBul = (ad, h) => YANLIS.filter(([f, d]) => f === ad && d.test(h)).map(([, , n]) => n);
test('yeşil: yanlış bilgi satırları yayında 0', () => {
  for (const f of new Set(YANLIS.map((x) => x[0]))) assert.deepEqual(yanlisBul(f, oku(f)), [], f);
});
test('kırmızı: emekli panel ve sunucu çelişkisi geri gelirse yakalanır', () => {
  assert.deepEqual(yanlisBul('iletisim.html', '<p>Recla.app/ayarlar → WhatsApp Komut Paneli</p>'), ['emekli panel']);
  assert.deepEqual(yanlisBul('hakkimizda.html', '<p>Recla, kendi sunucusu olmayan dağıtık bir sistem:</p>'), ['sunucu çelişkisi']);
});

// 2 · denetçi sayısı tek kaynaktan (tools/kur/envanter-son.json)
test('yeşil: ana sayfa · /yatirimci · /robots denetçi sayısı envanterle aynı (denetci_sayi --sina)', () => {
  const r = spawnSync('python3', ['tools/kur/denetci_sayi.py', '--sina'], { cwd: KOK, encoding: 'utf8' });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  const env = JSON.parse(oku('tools/kur/envanter-son.json'));
  const n = env.ek.find((e) => e.id === 'kanit').parca.find((p) => p.id === 'hukum').sayi;
  for (const f of ['index.html', 'yatirimci.html', 'robots.html']) {
    const sayilar = [...oku(f).matchAll(/(?:sayımı\)?: |count\)?: |Count of [^:<]+: |· )(\d+) (?:kontrol|checks)|(\d+) (?:denetçi kontrolü|auditor checks)/g)].map((m) => +(m[1] || m[2]));
    // tek tam (3 Eki): canlı sayfalar denetçi satırını günlükten basar ("N hükümden … geçti"); onların eşliği test/sayi-esligi'nde.
    //   Burada yalnız envanter biçimli satırlar (varsa) envanterle aynı olmalı.
    assert.ok(sayilar.every((x) => x === n), `${f}: ${sayilar} ≠ ${n}`);
  }
});
test('kırmızı: tek sayfada elle yazılmış ayrı sayı → denetçi kapısı durur', () => {
  const tmp = mkdtempSync(path.join(os.tmpdir(), 'denetci-'));
  for (const f of ['index.html', 'yatirimci.html', 'robots.html']) copyFileSync(path.join(KOK, k22Yeni(f)), path.join(tmp, f));
  // tek tam: canlı günlük biçimli rozet satırı envanter biçimli YANLIŞ sayıyla değiştirilir (elle yazılmış ayrı sayı)
  const n = JSON.parse(readFileSync(path.join(KOK, k22Yeni('tools/kur/envanter-son.json')), 'utf8')).ek.find((e) => e.id === 'kanit').parca.find((p) => p.id === 'hukum').sayi;
  const y0 = readFileSync(path.join(tmp, 'yatirimci.html'), 'utf8');
  const y = /sayımı: \d+ kontrol/.test(y0) ? y0.replace(/sayımı: (\d+) kontrol/, (m, d) => `sayımı: ${+d + 31} kontrol`)
    : y0.replace(/\d+ hükümden \d+'\S+ geçti \(\d+ [A-ZÇĞİÖŞÜ][a-zçğıöşü]{2} \d\d:\d\d\)/, `30 Eyl 14:07 sayımı: ${n + 31} kontrol`);
  assert.notEqual(y, y0, 'kırmızı örnek uygulanamadı');
  writeFileSync(path.join(tmp, 'yatirimci.html'), y);
  const r = spawnSync('python3', ['tools/kur/denetci_sayi.py', '--sina', '--kok', tmp], { cwd: KOK, encoding: 'utf8' });
  assert.equal(r.status, 1, 'sapan sayı yakalanmadı');
  assert.match(r.stdout, /SAPAN yatirimci\.html/);
});

// 3 · "The Run Keyboard" (kullanıcının özel adı, çevrilmez) · ayrı dallara verilen app alt klasörleri taranmaz
const YAYIN_DISI = /^(\.git|node_modules|tools|test|docs|outputs|_eski|_onceki)(\/|$)|^app\/(mentor|runkeyboard|hesaplar|moduller)\//;
function htmlListe(d = '', out = []) {
  for (const a of readdirSync(path.join(KOK, k22Yeni(d)))) {
    const r = d ? `${d}/${a}` : a;
    if (YAYIN_DISI.test(r)) continue;
    const st = statSync(path.join(KOK, k22Yeni(r)));
    if (st.isDirectory()) htmlListe(r, out); else if (r.endsWith('.html')) out.push(r);
  }
  return out;
}
const ESKI_AD = /Koşu klavyesi|koşu klavyesi|The run keyboard/;
// Şef kararı 2 Eki: menüde "The Run Keyboard" yalnız /app/runkeyboard'un adı; /robots/hareket "Robot hareketleri" (EN "Robot activity").
test('yeşil: yayımlanan sayfalarda eski çeviri ad 0, /robots/hareket menü adı "Robot hareketleri"', () => {
  const kalan = htmlListe().filter((f) => ESKI_AD.test(oku(f)));
  assert.deepEqual(kalan, []);
  // KA22 · DKS §AN3 KB11 (Y3): magician üst menüsünde "Robot hareketleri" yerleşimi kurucu bekliyor
  const menu = /<a href="\/robots\/hareket"><span data-i18n="k\d+">Probot hareketleri<\/span>/.test(oku('index.html'));
  assert.deepEqual(kurucuAyikla('KB11', menu ? [] : ['index.html: üst menüde /robots/hareket "Robot hareketleri" yok']), []);
  assert.match(oku('tools/kur/kur_ortak.py'), /\("\/robots\/hareket", "Probot hareketleri", "Probot activity", "menu"\)/);
});
test('kırmızı: çevrilmiş ad geri gelirse yakalanır', () => {
  assert.ok(ESKI_AD.test('<span data-tr="Koşu klavyesi" data-en="The run keyboard">Koşu klavyesi</span>'));
});

// 4 · iç terimler (kur_kelime IC_TERIM katmanı)
const IC = /(?<![A-Za-zÇĞİÖŞÜçğıöşü])(?:(?:[Ff]iş(?:i|ler|in|e|te|ten|iyle|leri|lerini|ini)?|[Bb]aşsız)(?![a-zçğıöşü])|[İi]şçi oturum|[Ee]ylem defter)/g;
test('yeşil: on sayfanın görünür metninde iç terim 0', () => {
  for (const f of SAYFA10) assert.deepEqual(gorunen(oku(f)).match(IC) || [], [], f);
});
test('kırmızı: iç terimli satır kapıdan geçmez; kelime katmanı sade Türkçeye çevirir', () => {
  const ham = '<li>Recla’nın açtığı işçi oturumu: 77 · 182 fiş · Başsız koşu görevleri · eylem defterinde</li>';
  assert.equal(gorunen(ham).match(IC).length, 4);
  const py = 'import sys;sys.path.insert(0,"tools/kur");import kur_kelime as k;print(k.donustur(sys.argv[1])[0])';
  const out = execFileSync('python3', ['-c', py, ham], { cwd: KOK, encoding: 'utf8' });
  assert.deepEqual(gorunen(out).match(IC) || [], [], out);
  assert.match(out, /ayrı iş oturumu: 77 · 182 yazılı görev · Kendi başına koşu/);
});

// 5 · kartı olmayan iç kaynak etiketi ("CS Triage §3" gibi) gerçek kimlik çipinin yanında basılmaz
const CS_YANINDA = /<code class="k">[A-Za-z0-9]{8,26}<\/code>\s*<code class="k">(?:CS|PS)[^<]*<\/code>|<code class="k">(?:CS|PS)[^<]*<\/code>\s*<code class="k">[A-Za-z0-9]{8,26}<\/code>/;
test('yeşil: ana sayfa · /yatirimci · /geo gerçek kimliğin yanında iç etiket çipi 0', () => {
  for (const f of ['index.html', 'yatirimci.html', 'geo/index.html']) assert.ok(!CS_YANINDA.test(oku(f)), f);
});
test('kırmızı: iç etiket çipi gerçek kimliğin yanına dönerse yakalanır', () => {
  assert.ok(CS_YANINDA.test('<code class="k">CS Triage §3</code> <code class="k">JyW8M2wX</code>'));
});
