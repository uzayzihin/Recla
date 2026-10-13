// =============================================================================
// Teşhis metni kapısı · 29 Eyl 2026 (fiş Bilinc/orkestra/fisler/uretilen/20260929-2141-te-his-metni-g-r-me-cretsiz-de.md;
// SONUC Bilinc/orkestra/plan-anlik/20260929-TESHIS-METNI-SONUC.md).
// Kullanıcı 29 Eyl 21:24 (birebir): "ucretiz kotamizi interneti fetih etme zinciri kaptı.; derslerın talimatlari karar versin."
// Kaynak İzi hükmü (eylem defteri 21:40): teşhis GÖRÜŞMESİ ücretsiz, ücretsiz İŞ yok, ücret teklifte.
//   RTwzCEFL POWER UP #1097 00-ALTYAZI-en-auto.vtt:2713 "do a free strategy call." · vnigEOnG 00-ALTYAZI-en.vtt:3073
//   "let me send you an invoice" · y7Od6Ha0 00-ALTYAZI-en.vtt:389 "Never pitch inside discovery or diagnosis."
//   1 · Tek kaynak: cümle tools/kur/teshis_metin.py'de; teşhisin anlatıldığı her yüzeyde BİREBİR (sayfalar, teşhis aracı, e-posta).
//   2 · Kırmızı: "ücretsiz ilk (iş|proje|vaka)" ya da "Pilot · ücretsiz" (teşhis aracının 24 Eyl paketi) geri gelirse durur.
//   3 · Cümlede yazılı not ve satış vaadi yok (29 Eyl 21:5x ölçümü: görüşmeden sonra adaya yazılı bir şey gönderen akış 0).
//   node --test test/teshis-metni.test.mjs
// =============================================================================
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import vm from 'node:vm';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ucretsizSorunlari } from './zincir-vaka.test.mjs';
import { k22Eski, k22Yeni, k22Dil } from './_ka22.mjs';

const KOK = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const oku = (f) => readFileSync(path.join(KOK, k22Yeni(f)), 'utf8');
const KAYNAK = oku('tools/kur/teshis_metin.py');
const TR = KAYNAK.match(/^TESHIS_TR = "(.*)"$/m)[1];
const EN = KAYNAK.match(/^TESHIS_EN = "(.*)"$/m)[1];
const coz = (s) => s.replace(/&quot;/g, '"').replace(/&#x27;|&#39;/g, "'").replace(/&amp;/g, '&').replace(/\\"/g, '"')
  .replace(/\\u0026/g, '&').replace(/\s+/g, ' ');
const gorunur = (s) => coz(s.replace(/<script[\s>][\s\S]*?<\/script>/g, ' ').replace(/<style[\s>][\s\S]*?<\/style>/g, ' ')
  .replace(/<[^>]+>/g, ' '));
const dugum = (akis, ad) => JSON.parse(oku(`n8n-workflows/${akis}`)).nodes.find((n) => n.name === ad).parameters.jsCode;
// Kod taşıyan dosyada yalnız ziyaretçiye/adaya giden metin taranır: tam satır yorumları (// …) çıkar (kur.py say() ile aynı kural).
const yorumsuz = (js) => js.split('\n').filter((l) => !l.trim().startsWith('//')).join('\n');
function taranan(f) {
  const ham = oku(f);
  if (f.startsWith('n8n-workflows/')) {
    return JSON.parse(ham).nodes.map((n) => (typeof n.parameters?.jsCode === 'string'
      ? JSON.stringify({ ...n, parameters: { ...n.parameters, jsCode: yorumsuz(n.parameters.jsCode) } }) : JSON.stringify(n))).join('\n');
  }
  return f.endsWith('.js') ? yorumsuz(ham) : ham;
}

// Teşhisin anlatıldığı ve ücret sözünün geçtiği sayfalar: [dosya, görünür TR en az, sözlükte EN var mı]
export const SAYFALAR = [
  ['index.html', 1, false],                                  // landing standartı (13 Eki): cümle menüde birebir; sayfada dil düğmesi yok, EN metin bekliyor
  ['sss/index.html', 1, true],                               // KA22: ana sayfanın SSS'i /sss'e taşındı ("Ne kadar tutar?")
  ['randevu.html', 1, false],                                // dürüstlük satırı (sayfa yalnız TR)
  ['hakkimizda.html', 1, false],                             // "Ne satıyor"
  ['yatirimci.html', 1, true],                               // gelir modeli · Teşhis satırı
  ['geo/index.html', 1, false],                              // /'un "Ne kadar tutar?" cevabının birebir alıntısı
  ['cevap/musteri-kacagi-teshisi.html', 1, true],            // SSS "bir şey almak zorunda mıyım?"
  ['cevap/recla-nedir-kim-kurdu-nasil-calisir.html', 1, true], // SSS "teşhisinde ne var, ne yok?"
  ['p/recla/index.html', 1, true],                           // prototip SSS "Ne kadar tutar?" (girdi: Robotlar/site/skills/prototip/girdi/recla.json)
];

// Ücretsiz İŞ ve eski paket sözleri (teshis_metin.YASAK ile aynı küme; iki yönde --sina / kırmızı örnekle sınanır). Katlanmış
// metinde aranır (Recla/CLAUDE.md §2): /iu büyük "İ"yi "i"ye katlamıyor, "İlk vaka … ücretsiz" kaçıyordu (bu testin ilk koşusu).
const KATLA = { 'Ç': 'c', 'Ğ': 'g', 'I': 'i', 'İ': 'i', 'Ö': 'o', 'Ş': 's', 'Ü': 'u', 'Â': 'a', 'Î': 'i', 'Û': 'u',
  'ç': 'c', 'ğ': 'g', 'ı': 'i', 'ö': 'o', 'ş': 's', 'ü': 'u', 'â': 'a', 'î': 'i', 'û': 'u' };
const katla = (s) => s.replace(/[ÇĞIİÖŞÜÂÎÛçğıöşüâîû]/g, (h) => KATLA[h]).toLowerCase();
export const YASAK = /ucretsiz,? ilk (?:is|proje|vaka)|ilk (?:is|proje|vaka)[^.;]{0,20}ucretsiz|pilot · ucretsiz|ucretsiz, yalniz ilk vaka|"ad": ?"pilot"|ad: 'pilot'|ucretsiz pilot|ucretsiz paket|free first (?:job|project|case)|first (?:job|project|case) (?:is )?(?:for )?free|free package/g;
const IZINLI = /ilk isi[^.?]{0,70}ucretsiz|first job for free/;
export function yasakSozler(ad, ham) {
  const s = katla(coz(ham));
  return [...s.matchAll(YASAK)].filter((m) => !IZINLI.test(s.slice(Math.max(0, m.index - 20), m.index + 90)))
    .map((m) => `${ad}: ${m[0]}`);
}
const KAPSAM = [...new Set([...SAYFALAR.map(([f]) => f), 'llms.txt', 'cevaplar.html', 'kosullar.html', 'isletme-test.html',
  ...readdirSync(path.join(KOK, k22Yeni('cevap'))).filter((f) => f.endsWith('.html')).map((f) => `cevap/${f}`),
  'vaka/index.html', ...readdirSync(path.join(KOK, k22Yeni('vaka')), { withFileTypes: true }).filter((d) => d.isDirectory())
    .map((d) => `vaka/${d.name}/index.html`).filter((f) => existsSync(path.join(KOK, k22Yeni(f)))),
  // Denetçi #122 E1 (29 Eyl 22:4x): /p/recla "ilk proje bu yüzden ücretsiz" taşıyordu, kapsamda değildi.
  ...readdirSync(path.join(KOK, k22Yeni('p')), { withFileTypes: true }).filter((d) => d.isDirectory())
    .map((d) => `p/${d.name}/index.html`).filter((f) => existsSync(path.join(KOK, k22Yeni(f)))),
  'n8n-workflows/isletme-tanisi.json', 'n8n-workflows/teshis-formu.json', 'tools/kur/kutu.js', 'tools/kur/canli2.js'])];

export function cumleSorunlari(ad, ham, enAz, en) {
  const s = [];
  const g = gorunur(ham);
  const n = g.split(TR).length - 1;
  if (n < enAz) s.push(`${ad}: görünür metinde teşhis cümlesi ${n} (en az ${enAz})`);
  if (en && !coz(ham + '\n' + k22Dil(ham)).includes(EN)) s.push(`${ad}: EN sözlükte teşhis cümlesi yok`);   // KA22: sözlük /_dil/ dosyasında
  return s;
}

test('1 · tek kaynak: cümle teshis_metin.py\'de, yazılı not ve satış vaadi yok', () => {
  assert.equal(TR, 'Teşhis görüşmesi ücretsizdir; ücret, Başlangıç ya da aylık abonelik başlatıldığında başlar.');
  assert.ok(EN.startsWith('The diagnosis call is free;'));
  // "yazılı not alırsın" YALNIZ gerçekten gönderildiği ölçülürse (fiş İŞ 2); ölçüm 0 → cümlede yok.
  assert.ok(!/yazılı|not alırsın|sayfalık|written|one-page/i.test(TR + ' ' + EN), 'cümle ölçülmemiş yazılı çıktı vaat ediyor');
  // y7Od6Ha0: teşhiste satış yok → cümlede satış vaadi (garanti · indirim · kazanç · kampanya) yok.
  assert.ok(!/garanti|indirim|kazan|kampanya|fırsat|guarantee|discount|earn|deal/i.test(TR + ' ' + EN), 'cümlede satış vaadi');
  // Başlangıç da anılır: yalnız abonelik anılırsa ücretli Başlangıç ücretsiz okunur (/ "iki yol: Başlangıç ya da Aylık Abonelik").
  assert.ok(TR.includes('Başlangıç') && TR.includes('abonelik') && EN.includes('Starter') && EN.includes('subscription'));
});

test('1 · teşhisin anlatıldığı her sayfada cümle birebir (görünür TR + EN sözlük)', () => {
  assert.deepEqual(SAYFALAR.flatMap(([f, n, en]) => cumleSorunlari(f, oku(f), n, en)), []);
});

test('1 · teşhis aracı (n8n Doğrula düğümü + /yatirimci örnekleri) cümleyi birebir basar', () => {
  // Doğrula düğümünü koştur: paket.ucret + "." === cümle (kutu "ad · ucret. sonrasi" basar).
  const js = dugum('isletme-tanisi.json', 'Doğrula + teşhisi kur');
  const govde = js.slice(0, js.indexOf('// ── n8n bağlaması'));
  const ctx = {}; vm.createContext(ctx); vm.runInContext(govde + '\nthis.PAKET = PAKET; this.CITA_GEREKCE = CITA_GEREKCE;', ctx);
  assert.equal(ctx.PAKET.ucret + '.', TR, 'n8n Doğrula PAKET.ucret teşhis cümlesi değil');
  assert.equal(ctx.PAKET.ad, 'On beş dakika');
  assert.ok(!/\$/.test(JSON.stringify(ctx.PAKET)), 'pakette rakam');
  assert.deepEqual(yasakSozler('n8n Doğrula PAKET', JSON.stringify(ctx.PAKET) + ctx.CITA_GEREKCE.metin), []);
  // KA22: teşhis örnek bileşeni (data-ornek) yalnız eski /yatirimci'de (arşiv old/yatirimci.html); yeni sayfada bu bileşen yok → eşleme tablosu
  const ornek = JSON.parse(coz(readFileSync(path.join(KOK, k22Eski('yatirimci.html')), 'utf8').match(/data-ornek="([^"]*)"/)[1]));
  assert.equal(ornek.length, 3);
  for (const o of ornek) assert.equal(o.paket.ucret + '.', TR, `/yatirimci örneği ${o.isletme}: paket teşhis cümlesi değil`);
});

test('1 · teşhis formu e-postası (düz metin + HTML) cümleyi birebir taşır, yazılı not sözü yok', () => {
  const js = dugum('teshis-formu.json', 'Metinler: onay e-postası + bildirim');
  assert.equal(js.split(`'${TR}'`).length - 1, 1, 'düz metin gövdede cümle yok');
  assert.equal(js.split(`;">${TR}</p>`).length - 1, 1, 'HTML gövdede cümle yok');
  assert.ok(!/yazılı not|bir sayfalık teşhis|teşhis sayfası/i.test(yorumsuz(js)), 'e-posta ölçülmemiş yazılı çıktı vaat ediyor');
});

// Ölçülmemiş yazılı çıktı sözü: görüşmeden sonra adaya yazan akış ölçülmedikçe (teshis_metin.YAZILI_GONDERIM = 0) yazılmaz.
const YAZILI_GONDERIM = Number(KAYNAK.match(/^YAZILI_GONDERIM = (\d+)$/m)[1]);
export const YAZILI = /sayfalık teşhis|teşhis sayfas|iş günü gelir|one-page diagnosis|diagnosis pages?\b|business day after the call|yazılı not/gi;
export const yaziliSozler = (ad, ham) => [...coz(ham).matchAll(YAZILI)].map((m) => `${ad}: ${m[0]}`);

test('3 · somut çıktı sözü yalnız ölçülmüşse: yazılı gönderim 0 iken kapsamda "bir sayfalık teşhis / iş günü gelir" 0', () => {
  assert.equal(YAZILI_GONDERIM, 0, 'gönderen akış ölçüldüyse bu kapı yeniden yazılır');
  assert.deepEqual(KAPSAM.flatMap((f) => yaziliSozler(f, taranan(f))), []);
  // kırmızı: denetçi #122 E2'nin bulduğu cümleler geri gelirse durur
  assert.equal(yaziliSozler('cevap/x.html', '<p>sonunda bir sayfalık teşhis yazılır</p><p>teşhis, görüşmeden sonraki iş günü gelir.</p>').length, 2);
  assert.equal(yaziliSozler('yatirimci.html', '<li>görüşme başına bir sayfalık teşhis</li><li>then three diagnosis pages.</li>').length, 2);
  assert.equal(yaziliSozler('index.html', `<p>${TR}</p><p>Teşhisin kapsamı yazılıdır.</p>`).length, 0);
});

test('2 · kapsamda ücretsiz İŞ ve "Pilot · ücretsiz" 0', () => {
  assert.deepEqual(KAPSAM.flatMap((f) => yasakSozler(f, taranan(f))), []);
});

test('2 · kırmızı örnekler: yasak söz, eksik cümle, eski paket geri gelirse durur; ders ve cümle geçer', () => {
  // yasak sözler
  assert.equal(yasakSozler('index.html', '<p>Pilot · ücretsiz, yalnız ilk vaka için.</p>').length, 1);
  assert.equal(yasakSozler('index.html', '<p>Ücret: ücretsiz, yalnız ilk vaka için.</p>').length, 1);
  assert.equal(yasakSozler('index.html', '<p>İlk vaka için teşhis ücretsiz.</p><p>ücretsiz ilk iş</p><p>İlk proje ücretsiz.</p>').length, 3);
  assert.equal(yasakSozler('yatirimci.html', 'data-ornek="{&quot;paket&quot;: {&quot;ad&quot;: &quot;Pilot&quot;}}"').length, 1);
  assert.equal(yasakSozler('cevap/x.html', '<p>The first project is free.</p>').length, 1);
  assert.equal(yasakSozler('p/recla/index.html', '<p>İlk sen olabilirsin; ilk proje bu yüzden ücretsiz, yalnız ilk vaka için.</p>').length, 1);
  assert.equal(yasakSozler('llms.txt', 'Önce tanıdıklarından başla, ilk işi ölçülmüş bir vaka karşılığında ücretsiz yap.').length, 0);
  assert.equal(yasakSozler('index.html', `<p>${TR}</p><p>${EN}</p>`).length, 0);
  // eksik ya da değişmiş cümle
  const index = oku('index.html');
  assert.deepEqual(cumleSorunlari('index.html', index, 1, false), []);   // landing standartı: menüde 1, EN metin bekliyor (SAYFALAR ile aynı)
  assert.equal(cumleSorunlari('index.html', index.replaceAll(TR, TR.replace('Başlangıç ya da ', '')), 1, false).length, 1);
  assert.equal(cumleSorunlari('randevu.html', oku('randevu.html').replaceAll(TR, ''), 1, false).length, 1);   // tek tam: EN katmanı cümleyi data-tr niteliğinde de taşır
  // zincir-vaka kapısı eski paketi artık istisna saymıyor (#120 SONUC K1 satırı kalktı)
  assert.equal(ucretsizSorunlari('yatirimci.html', '{"paket": {"ad": "Pilot", "ucret": "ücretsiz, yalnız ilk vaka için; karşılığı vaka izni"}}').length, 1);
  assert.equal(ucretsizSorunlari('randevu.html', `<p>${TR}</p>`).length, 0);
  assert.equal(ucretsizSorunlari('randevu.html', '<p>Teşhis ücretsiz.</p>').length, 1);
});

test('araç: teshis_metin --sina yeşil, --say sorun 0 (cevap kaynağı ve basılı sayfa)', () => {
  const py = (a) => spawnSync('python3', [path.join(KOK, k22Yeni('tools'), 'kur', 'teshis_metin.py'), a], { cwd: KOK, encoding: 'utf8' });
  const s = py('--sina');
  assert.equal(s.status, 0, s.stdout + s.stderr);
  assert.match(s.stdout, /hata 0/);
  const y = py('--say');
  assert.equal(y.status, 0, y.stdout + y.stderr);
  assert.match(y.stdout, /sorun 0/);
});
