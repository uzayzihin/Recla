// =============================================================================
// /app/runkeyboard · ayrı gerçek sayfa (E dalgası e-runkeyboard · 2 Eki) · YALNIZ PROTOTİP
// Ölçüt: sayfa /app'in kopyası değil (sahte 200 biter) · veri yolları mutlak · çıkmaz bağlantı 0 · yasak söz/işaret 0 ·
//   renk yalnız Recla Beyni (@eeab1bc3) ∪ Claude iPhone (pb2_katman.src.css) · tema/palet seçici 0 · sitemap'te yok.
//   node --test test/runkeyboard.test.mjs
// =============================================================================
import { tabloDisiMusteri } from './_musteri.mjs';   // DKS §AV: KA23 tablosu dışı "müşteri" (patronun müşterisi izinli)
import { test } from 'node:test';
import { diskYok, MUTLAK_KOK } from './_ortam.mjs';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { execSync, spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const KOK = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const oku = (y) => readFileSync(path.join(KOK, y), 'utf8');
const SAYFA = 'app/runkeyboard/index.html';
const hexler = (t) => [...t.matchAll(/#([0-9a-fA-F]{6}|[0-9a-fA-F]{3})\b/g)].map((m) => { let h = m[1].toUpperCase(); if (h.length === 3) h = h.split('').map((c) => c + c).join(''); return h; });
const gorunur = (t) => t.replace(/<(mask|clipPath|defs|symbol)\b[\s\S]*?<\/\1>/g, '');
const metin = (html) => html.replace(/<style>[\s\S]*?<\/style>/g, '').replace(/<!--[\s\S]*?-->/g, '');

// Sayfa denetleyicisi: kırmızı örnekle de sınanır (aşağıda), kör değil. Türkçe sözde \b YOK (CLAUDE.md §1): gövde + harf olmayan önce.
export function denetle(html, izin) {
  const b = [];
  const m = metin(html);
  if (tabloDisiMusteri(m.replace(/<[^>]+>/g, ' ')).length || /musteri(?![-_/.])/i.test(m.replace(/[\w/-]*musteri[\w/-]*/gi, (x) => (/[-_/]/.test(x) ? '' : x)))) b.push('müşteri');   // DKS §AV: KA23 tablo dışı
  for (const [ad, re] of [['uzun tire', /—/], ['iç unvan', /Recla Move|Orkestra Şefi|Savaş Lordu|Lider robot|(?<!\p{L})şef/iu],
    ['ders tabiri', /(?<!\p{L})ders/iu], ['tema/palet seçici', /localStorage|data-palet|rc-pal|Senaryo [ABC]/], ['saf siyah gölge', /rgba\(0,\s*0,\s*0/]]) if (re.test(m) || (ad === 'saf siyah gölge' && re.test(html))) b.push(ad);
  for (const h of hexler(html)) if (!izin.has(h)) b.push('izin dışı renk #' + h);
  if (/#FF0033|#E0002E/i.test(html)) b.push('#FF0033 ailesi');
  return b;
}

function izinKumesi() {
  let rb;
  try { rb = execSync(`git -C "${KOK}" show eeab1bc3:beyin/index.html`, { maxBuffer: 1 << 26 }).toString(); } catch { return null; }
  const ci = oku('tools/kur/pb2_katman.src.css');
  return new Set([...hexler(gorunur(rb)), ...hexler(ci), 'F3F3F0', '111111', '6E6D68']);
}

test('ayrı gerçek sayfa: dosya var, /app kopyası değil, başlık Run Keyboard', () => {
  assert.ok(existsSync(path.join(KOK, SAYFA)));
  const s = oku(SAYFA), app = oku('app/index.html');
  assert.notEqual(s, app);
  assert.ok(s.length < app.length / 5, 'kopya değil, kendi sayfası');
  assert.match(s, /<title>The Run Keyboard · Recla<\/title>/);
  assert.match(s, /<meta name="robots" content="noindex">/);
  for (const ad of ['Aktif İşler', 'Kaynak İzi', 'Onay kartı', 'Komut']) assert.ok(s.includes(ad), ad);
});

test('veri ve durum yolları mutlak (/app/runkeyboard sonda eğik çizgisiz açılınca da doğru dosya)', () => {
  const s = oku(SAYFA);
  assert.doesNotMatch(s, /veri\.json/, 'app/kabuk-gercek: prototip veri.json (kurucunun site verisi) yayın dışı ve okunmaz');
  assert.match(s, /fetch\("\/app\/runkeyboard\/durum\.json"/);
  assert.doesNotMatch(s, /fetch\("(veri|durum)\.json"/);
  assert.doesNotMatch(s, /\/kanit\//, 'yerel /kanit/ yolu canlıda yok');
  assert.match(s, /location\.hostname !== "127\.0\.0\.1"\) return;/, 'durum kartı canlıda istek atmaz');
});

test('iç bağlantılar gerçek dosyaya gider, çıkmaz 0', () => {
  const s = oku(SAYFA);
  const hrefs = [...s.matchAll(/href="([^"]+)"/g)].map((m) => m[1]);
  assert.ok(hrefs.length >= 6);
  for (const h of hrefs) {
    assert.ok(h.startsWith('/'), 'iç bağlantı: ' + h);
    const [y, cpa] = h.split('#');
    const dosya = y === '/' ? 'index.html' : y.replace(/^\//, '') + '/index.html';
    assert.ok(existsSync(path.join(KOK, dosya)) || existsSync(path.join(KOK, y.replace(/^\//, '') + '.html')), 'dosya yok: ' + h);
    // P15 (onarım 2): tek /app kabuğu çekmecesi yönlendirici rotalarına bağlanır; rota da çapa sayılır, ama yalnız sayfanın kendi tablosunda varsa:
    // /app#a-<ad> → app/index.html isaretOku tablolarında (KOK · DERIN) `<ad>: {` ya da `<ad>: Ekran` · /app/moduller#/<ad> → sayfanın kendi gezinmesinde href="#/<ad>"
    const rota = cpa && ((y === "/app" && /^a-[a-z]+$/.test(cpa) && new RegExp(`[{,\\s]${cpa.slice(2)}: [{A-Z]`).test(oku(dosya)))
      || (y === "/app/moduller" && cpa.startsWith("/") && oku(dosya).includes(`href="#${cpa}"`)));
    if (cpa) assert.ok(rota || oku(dosya).includes(`id="${cpa}"`), 'çapa yok: ' + h);
  }
  assert.ok(hrefs.filter((h) => h === '/teshis#teshis-formu').length >= 3, 'tek birincil çağrı üç yerde (madde 3, K751; KA22: form /teshis sayfasında)');
});

test('yasak söz · iç unvan · ders tabiri · seçici · izin dışı renk 0 (ve denetleyici kırmızı örneği yakalar)', (t) => {
  const izin = izinKumesi();
  if (!izin) { t.skip('eeab1bc3 nesnesi bu depoda yok'); return; }
  assert.deepEqual(denetle(oku(SAYFA), izin), []);
  const kotu = oku(SAYFA).replace('<h1>', '<h1 style="color:#FF0033;box-shadow:0 0 1px rgba(0,0,0,.2)">müşteri — şef ').replace('</main>', '<p>Ders kararı</p><script>localStorage</script></main>');
  const b = denetle(kotu, izin);
  for (const x of ['müşteri', 'uzun tire', 'iç unvan', 'ders tabiri', 'tema/palet seçici', 'saf siyah gölge', 'izin dışı renk #FF0033', '#FF0033 ailesi']) assert.ok(b.includes(x), 'kırmızı örnek yakalanmadı: ' + x);
});

test('veri: sayım hücrelerle tutar, kanıt adresi yalnız depoda varsa, yasak söz 0', () => {
  const v = JSON.parse(oku('app/runkeyboard/veri.json'));
  const say = { tam: 0, kismen: 0, yok: 0 };
  let kanit = 0;
  for (const s of Object.values(v.zincir)) for (const h of Object.values(s)) {
    say[h.durum]++;
    for (const k of h.kanit) { kanit++; assert.ok('adres' in k); if (k.adres) assert.ok(existsSync(path.join(KOK, k.adres.replace(/^\//, ''), 'index.html')) || existsSync(path.join(KOK, k.adres.replace(/^\//, '') + '.html')), k.adres); }
  }
  assert.deepEqual(say, { tam: v.sayim.tam, kismen: v.sayim.kismen, yok: v.sayim.yok });
  assert.equal(say.tam + say.kismen + say.yok, 20);
  assert.equal(v.tuslar.sorular.length, v.tuslar.toplam);
  assert.ok(kanit > 0);
  const js = JSON.stringify(v);
  assert.doesNotMatch(js, /—/);
  assert.deepEqual(tabloDisiMusteri(js), []);   // DKS §AV: iş ortağına "müşteri" 0, patronun müşterisi izinli
  assert.equal(v.halkalar[0].etiket, 'Kaynak İzi kararı');   // B63: adım adında kampüs adı yok
});

// --denetle B6 prototipinin ölçülmüş verisini (kur_runkeyboard.py KAYNAK, Mac'teki depo dışı dosya) okur: CI'da sebebiyle atlanır
test('veri: --denetle depodaki veri.json ile kaynak ölçümü tutar', { skip: diskYok(MUTLAK_KOK + '/Robotlar/site/cikti/20261002-runkeyboard/site/app/runkeyboard/veri.json') }, () => {
  const r = spawnSync('python3', [path.join(KOK, 'tools/kur/runkeyboard/kur_runkeyboard.py'), '--denetle'], { encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
});

test('parça dosyası: sitemap false, rewrite /app/:yol önüne; sitemap.xml ve vercel.json bu işçide değişmedi', () => {
  const p = JSON.parse(oku('tools/kur/parca/runkeyboard.json'));
  assert.equal(p.kod, 'runkeyboard');
  assert.equal(p.sayfalar[0].yol, '/app/runkeyboard');
  assert.equal(p.sayfalar[0].sitemap, false);
  assert.equal(p.rewrite[0].destination, '/app/runkeyboard/index.html');
  assert.doesNotMatch(oku('sitemap.xml'), /runkeyboard/);
});

// Onarım 1 (gizlilik): herkese açık iki dosyada iç yol · defter · satır atfı · yerel cihaz ibaresi · iç başlık · commit kısaltması 0.
// Kırmızı örnek: onarımdan önceki veri.json (e75588ab) aynı kapıda KALIR; yeni veri GEÇER. Üretici de aynı kapıyla süzer (--kapi).
const YAYIN = /(Bilinc|Robotlar)\/|eylem-defteri|\.jsonl:\d|Mac'te|LOCAL ·|[0-9a-f]{8}\)/g;
const KISISEL = /Özyeğin|Tokyo|restoranların|kullanıcı \d\d:\d/;
test('yayın kapısı: veri.json + index.html iç bilgi 0; eski veri KALDI (kırmızı örnek)', (t) => {
  for (const y of ['app/runkeyboard/veri.json', 'app/runkeyboard/index.html']) {
    const s = oku(y);
    assert.deepEqual(s.match(YAYIN) || [], [], y);
    assert.doesNotMatch(s, KISISEL, y);
    assert.doesNotMatch(s, /<!--/, y + ': HTML yorumu yok');
  }
  const v = JSON.parse(oku('app/runkeyboard/veri.json'));
  assert.ok(!('iz' in v), 'defter satırları yayında değil');
  assert.ok(v.kaynak_izi.length >= 10 && v.kaynak_izi.every((k) => !('k' in k) && k.ad && /^(Strategic Marketing|AI Automation)$/.test(k.kampus) && k.karar));
  for (const q of v.tuslar.sorular) assert.ok(q.metin.endsWith('?') && Object.keys(q).join() === 'site,tur,metin', q.metin);
  let eski;
  try { eski = execSync(`git -C "${KOK}" show e75588ab:app/runkeyboard/veri.json`, { maxBuffer: 1 << 24 }).toString(); } catch { t.skip('e75588ab yok'); return; }
  assert.ok((eski.match(YAYIN) || []).length > 0, 'kırmızı örnek: eski veri kapıda KALMALI');
  assert.match(eski, KISISEL);
  const k = spawnSync('python3', [path.join(KOK, 'tools/kur/runkeyboard/kur_runkeyboard.py'), '--kapi', path.join(KOK, 'app/runkeyboard/veri.json')], { encoding: 'utf8' });
  assert.equal(k.status, 0, k.stdout + k.stderr);
});
