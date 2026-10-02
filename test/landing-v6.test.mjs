// Landing v6 kilidi · ana sayfa (/) = Bilinc/recla/gorsel-plan-24eyl/02-METIN-v6.md, üretici tools/kur/kur_landing.py.
// Koşu (ağ yok): node --test test/landing-v6.test.mjs
//
// Neden (27 Eyl): kullanıcı "neden landing page yapmadin dedigim gibi menu bar da yok" dedi (23-VIZYON-VE-TALEPLER P5,
// 24 Eyl 18:31). O gün main'deki index.html'de <nav> 0 idi. Bu test sayfanın v6 iskeletini ve 02-METIN-v6.md:30 ölçütlerini
// kilitler: menü barı · bölüm sırası · tek dönüşüm hedefi · fiyat rakamı 0 · birinci çoğul 0 · uzun/kısa tire 0 · L2 sözcüğü
// yalnız izinli cümlelerde · sayaçlar envanter dosyasından. Her kapının kırmızı örneği aşağıda: kapı kırılırsa sessiz geçmez.
// Türkçe eşleştirme Recla/CLAUDE.md §1-§2: iki taraf trKatla ile katlanır, Türkçe sözcükte \b yok (ön/arka bakış).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { trKatla } from '../supabase/functions/claude-proxy/uyum.js';

const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SAYFA = readFileSync(path.join(KOK, 'index.html'), 'utf8');
const ENV = JSON.parse(readFileSync(path.join(KOK, 'tools/kur/envanter-son.json'), 'utf8'));

// v6 2.1 · 04-TEL-CERCEVE-OLCUM §1 "Bölüm sırası" (A1: kanıt hero'nun hemen altında).
// 28 Eyl 2026: kullanıcı "landing page de kullanalim direkt en ustte" → Recla Beyni (beyin) hero'nun üstünde (prototip/recla-beyni).
const SIRA = ['beyin', 'hero', 'kanit', 'problem', 'geo', 'fayda', 'misyon', 'teklif', 'itiraz', 'sss', 'hakkimizda', 'son'];
// v6 2.2 · IMG_4031 (kullanıcının el yazısı menüsü): 4 bağlantı + 1 silik = 5 (01-DENETIM §6 ölçüt 3: ≤ 5).
// THE RUN KEYBOARD hedefi açık karar (K32 ↔ kullanıcının "/app" sorusu): tek sabit kur_ortak.RUN_KEYBOARD_HEDEF'ten okunur.
const RUN_KEYBOARD_HEDEF = readFileSync(path.join(KOK, 'tools/kur/kur_ortak.py'), 'utf8').match(/^RUN_KEYBOARD_HEDEF = "([^"]+)"$/m)?.[1];
const MENU = ['/#geo', RUN_KEYBOARD_HEDEF, '/hakkimizda', '/iletisim', '/yatirimci'];
// v6 2.16 İ1-İ8'in sayfada kalanları + canlı formdan/ortak şemadan gelen dört cümle. Katlanmış, birebir.
const IZINLI = {
  'the run keyboard': 'v6 İ1 menü öğesi (S2 "hayır": klavye metaforu kullanıcının)',
  'one key one action the robots runs are printed to an open log': 'v6 İ2 (KEY = tek eylem tuşu)',
  'tales of the keyboard the robots run logs': 'v6 İ4 alt bilgi (IMG_4029 "TALES OF [KEYBOARD]")',
  'recla bugun cevrim ici odeme almiyor odeme e fatura ve banka havalesiyle yapilir kart bilgisi alinmaz ve saklanmaz': 'v6 İ5 onaylı tek ödeme cümlesi',
  'recla doesn t take online payments today payment is made by e invoice and bank transfer card details are neither collected nor stored': 'v6 İ6',
  'istege bagli her e postada tek tikla cikis var': 'canlı form İYS kutusu (hukuki rıza metni; tel çerçevede de canlı metinden)',
  'optional every email has a one click unsubscribe': 'canlı form İYS kutusu EN',
  'your name phone and business name are processed only for this diagnosis call nothing is sold to third parties': 'canlı form KVKK notu EN',
  'her adim dugumu kurulu sistem ve kayit sayisini tasir kadro sayfasindaki bolumune baglanir': 'ortak şema (kur_ortak.sema): üç düğümün üçü sayı taşır, sayi-esligi testi ölçer',
  'recla isletmene yeni para getiren isi strategic marketing derslerinden bilen ve ai automation motoruyla her gun yapan robottur ucretini getirdigi yeni kardan alir': 'B58 tanım satırı (kullanıcının cümlesi, birebir: "her gün")',
  'recla is a robot that knows from strategic marketing lessons the work that brings new money into your business and does it every day with the ai automation engine its fee comes from the new profit it brings': 'B58 tanım satırı EN ("every day")',
};

const sozluk = (h) => {
  const m = h.match(/var TR=(\{.*?\}), EN=(\{.*?\});/s);
  assert.ok(m, 'TR/EN sözlüğü okunamadı');
  return { TR: JSON.parse(m[1]), EN: JSON.parse(m[2]) };
};
// Kaynak izi çipi (<code class="k">) cümle değil: katlanınca yanındaki cümleye yapışıyordu ("01m1a5a5 recla bugun …").
const gorunur = (h) => h.replace(/<code class="k">[^<]*<\/code>/g, ' ').replace(/<script[\s>][\s\S]*?<\/script>/g, ' ').replace(/<style[\s>][\s\S]*?<\/style>/g, ' ')
  .replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ');
// Sayfanın bütün okunur metni: görünür TR + iki dilin sözlüğü (dil düğmesi EN'yi basar) + form betiğinin mesajları.
function metinler(h) {
  const { TR, EN } = sozluk(h);
  const d = (o) => Object.values(o).map((s) => s.replace(/<[^>]+>/g, ' '));
  return { tr: [gorunur(h), ...d(TR)], en: d(EN) };
}

function denetle(h) {
  const s = [];
  // 1 · menü barı ortak başlıkta
  const bas = h.match(/<header class="ust ust-menu[^"]*">([\s\S]*?)<\/header>/);
  if (!bas) s.push('ortak başlık (header.ust-menu) yok');
  else {
    const nav = bas[1].match(/<nav\b[^>]*id="menu-panel"[^>]*>([\s\S]*?)<\/nav>/);
    if (!nav) s.push('başlıkta <nav id="menu-panel"> yok');
    else {
      const hrefs = [...nav[1].matchAll(/<a\b[^>]*href="([^"]+)"/g)].map((x) => x[1]);
      if (JSON.stringify(hrefs) !== JSON.stringify(MENU)) s.push(`menü bağlantıları ${JSON.stringify(hrefs)} ≠ ${JSON.stringify(MENU)}`);
      if (!/<a class="silik" href="\/yatirimci">/.test(nav[1])) s.push('yatırım bağlantısı silik değil');
    }
    if (!/data-menu\b[^>]*aria-expanded="false"[^>]*aria-controls="menu-panel"/.test(bas[1])) s.push('Menü düğmesi (aria-expanded + aria-controls) yok');
    if ((bas[1].match(/data-dil="(tr|en)"/g) || []).length !== 2) s.push('başlıkta TR/EN iki düğme değil');
    if (!/<nav\b[^>]*id="menu-panel"[^>]*><button type="button" class="menu-kapat" data-menu-kapat>/.test(bas[1])) s.push('menü panelinde Kapat düğmesi yok (v6 2.2 KORU)');
    if (!/<div class="alt">satış robotu<\/div>/.test(bas[1])) s.push('logo altyazısı "satış robotu" değil (K59a)');
  }
  // 2 · bölüm sırası + tek h1
  const govde = h.split('</style>').pop().replace(/<script[\s>][\s\S]*?<\/script>/g, ' ');   // betik dizgeleri sayfa öğesi değil
  const ids = [...govde.matchAll(/<section\b[^>]*\bid="([a-z-]+)"/g)].map((x) => x[1]);
  if (JSON.stringify(ids) !== JSON.stringify(SIRA)) s.push(`bölüm sırası ${ids.join(' · ')} ≠ ${SIRA.join(' · ')}`);
  if ((govde.match(/<h1\b/g) || []).length !== 1) s.push('h1 sayısı 1 değil');
  // #99 denetçisinin soğuk okuru: ilk ekranda açıklanmamış kaynak izi kodu okuru durduruyor; lejant misyon bölümünde.
  const hero = govde.match(/<section\b[^>]*id="hero"[\s\S]*?<\/section>/);
  if (hero && /<code class="k">/.test(hero[0])) s.push('hero\'da kaynak izi kodu var');
  // E dalgası · anasayfa (2 Eki, E-ADIMI madde 1 · 3 · 17): ilk ekran = Recla Beyni sahnesi + kısa h1 + tek çağrı (.ilk-ekran, #beyin içinde).
  const ilk = govde.match(/<div class="ilk-ekran">[\s\S]*?<\/div><\/div>/);
  if (ilk && /<code class="k">/.test(ilk[0])) s.push('ilk ekranda kaynak izi kodu var');
  // 3 · tek dönüşüm: her .pill bağlantısı #teshis-formu; form #son içinde
  const pill = [...govde.matchAll(/<a class="pill[^"]*" href="([^"]+)"/g)].map((x) => x[1]);
  if (pill.length < 4) s.push(`düğme ${pill.length} (en az 4: hero · kanıt · fayda · teklif)`);
  for (const x of pill) if (x !== '#teshis-formu') s.push(`düğme başka hedefe gidiyor: ${x}`);
  const son = govde.match(/<section\b[^>]*id="son"[\s\S]*?<\/section>/);
  if (!son || !/<form\b[^>]*id="teshis-formu"/.test(son[0])) s.push('#teshis-formu #son bölümünde değil');
  // 4 · Recla asistanı: sağ alt turuncu üçgen, pencere kapalı başlar, kurulmamışı kurulmuş gibi söylemez
  if (!/<button[^>]*class="sohbet-dugmesi"[^>]*id="sohbet-dugmesi"[\s\S]{0,400}?<polygon[^>]*fill="#C85A3A"/.test(govde)) s.push('sohbet düğmesi (turuncu üçgen) yok');
  if (!/<div class="sohbet-pencere" id="sohbet-penceresi" role="dialog"[^>]*hidden>/.test(govde)) s.push('asistan penceresi kapalı başlamıyor');
  const { tr, en } = metinler(h);
  const TR = tr.join('\n'), EN = en.join('\n'), HEPSI = TR + '\n' + EN;
  if (/Yapay zekâyla konuşuyorsun|You're talking to an AI/.test(HEPSI)) s.push('asistan kurulu değilken "yapay zekâyla konuşuyorsun" diyor');
  // 5 · ölçütler (02-METIN-v6.md:30)
  if (/[—–]/.test(HEPSI)) s.push('uzun/kısa tire var');
  // fiyat cümlesi (Strategic Marketing fiyat kuralı) birebir verildi; birinci çoğul denetimi onun dışında kalan metne bakar
  const TRk = trKatla(TR), ENk = trKatla(EN.split('The monthly subscription fee is 10-20% of the estimated new monthly profit we bring to your business; at least $5,000 per month. A 10% performance share of the measured new profit.').join(' '));
  const biz = TRk.match(/(?<![a-z0-9])biz(im|imle|e|i|de|den|ler)?(?![a-z0-9])/);
  if (biz) s.push(`birinci çoğul (TR): "${biz[0]}"`);
  const we = ENk.match(/(?<![a-z0-9])(we|our|ours|us|let's|we're|we'll|we've)(?![a-z0-9])/);
  if (we) s.push(`birinci çoğul (EN): "${we[0]}"`);
  // Fiyat rakamı 0 (v6 FIYAT-YENIDEN K1) → kullanıcı 30 Eyl sözüyle tek istisna: fiyat cümlesi (kârın %10-20'si, en az 5.000 $/ay; SSS "Ne kadar tutar?").
  const FIYAT_IZINLI = ['Aylık abonelik ücreti, işinize getireceğimiz tahmini yeni aylık kârın %10-20\'si; en az 5.000 $/ay. Ölçülen yeni kârdan %10 performans payı.', 'The monthly subscription fee is 10-20% of the estimated new monthly profit we bring to your business; at least $5,000 per month. A 10% performance share of the measured new profit.'];
  const fiyat = FIYAT_IZINLI.reduce((t, c) => t.split(c).join(' '), HEPSI).match(/\d[\d.,]*\s*(?:TL|₺|\$|USD|EUR|€|lira|dolar|dollars?)(?![a-zçğıöşü])|(?:₺|\$|€)\s*\d/i);
  if (fiyat) s.push(`fiyat rakamı: "${fiyat[0]}"`);
  if (/(?<![a-z0-9])bakim|maintenance|upkeep/.test(trKatla(HEPSI))) s.push('"bakım" sözcüğü var');
  const L2 = /(?<![a-z0-9])(her|every|everything|only|live|today|keys?|keyboard)(?![a-z0-9])|canli|bugun/;
  const disari = new Set();
  for (const t of [...tr, ...en]) for (const c of trKatla(t).split(/[.!?·\n]/)) {
    const k = c.replace(/[^a-z0-9]+/g, ' ').trim();
    if (L2.test(k) && !(k in IZINLI)) disari.add(k);
  }
  for (const k of disari) s.push(`L2 sözcüğü izinsiz cümlede: "${k}"`);
  const ust = h.match(/<p class="ust-satir"[^>]*><span data-i18n="k\d+">([^<]+)</);
  if (!ust || !` ${trKatla(ust[1]).replace(/[^a-z0-9]+/g, ' ')} `.includes(' recla ')) s.push('hero üst satırında "recla" yok (ölçüt 8c; 28 Eyl ad değişikliği)');
  // 6 · sayaçlar yalnız envanter dosyasından (kaynak_alanlari)
  const al = Object.fromEntries(ENV.kaynak_alanlari.map((x) => [x.id, x.kayit]));
  const biten = al['strategic-marketing'] + al['ai-automation'], suren = al['business-mastery'] + al['profit-systems'];
  const serit = govde.match(/<div class="serit"><span><span data-i18n="k\d+">(\d+) kaynak kaydı</);
  if (!serit) s.push('sayaç şeridi okunamadı');
  else if (Number(serit[1]) !== biten) s.push(`sayaç şeridi ${serit[1]} kaynak kaydı, envanter ${biten}`);
  const alt = TR.match(/(\d+) kaynak kaydı, iki alanın müfredatı: Strategic Marketing (\d+) · AI Automation (\d+) · (\d+) kart, okuma sürüyor: Business Mastery (\d+) · Profit Systems (\d+)/);
  const bek = [biten, al['strategic-marketing'], al['ai-automation'], suren, al['business-mastery'], al['profit-systems']];
  if (!alt) s.push('alt bilgi kaynak satırı okunamadı');
  else if (alt.slice(1).map(Number).join() !== bek.join()) s.push(`alt bilgi ${alt.slice(1).join('/')} ≠ envanter ${bek.join('/')}`);
  // 6b · müşteri sayısı iddiası (Sayı İddiası Kapısı, Robotlar/motor/sayi_iddia_kapisi.py · 28-OLAY-DEFTERI O-f O-g):
  // "<sayı> müşteri/işletme/client/customer/business" kaynaksız basılmaz. 28 Eyl: "1 müşteri işletmesi ölçüldü" adsız vaka dosyası
  // sayısından geliyordu; ölçülen dış müşteri işletmesi 2'ydi (Supervise 22 Eyl · Timeturk 27 Eyl), sayının ölçüm kaynağı yok.
  // SSS "Kaç müşteri ölçüldü? 1." aynı sayı (kapının kalıbı "1." biçimini görmüyordu): çıplak sayıyla başlayan SSS cevabı da durur.
  const SAYI_IDDIA = /(?<![0-9a-z.,/:#§-])([0-9]{1,5})[ \t\xa0]+(?:(?:dis|aktif|odeyen|gercek|yeni|farkli)[ \t\xa0]+)?(musteri|isletme|client|customer|business)/g;
  for (const t of [...tr, ...en]) for (const m of trKatla(t).matchAll(SAYI_IDDIA)) {
    const n = Number(m[1]);
    if (n >= 1900 && n <= 2100) continue;
    s.push(`kaynaksız müşteri sayısı iddiası: "${trKatla(t).slice(Math.max(0, m.index - 20), m.index + 40)}"`);
  }
  for (const c of h.matchAll(/<div class="cevap"><p><span data-i18n="(k\d+)">([0-9]+)\./g)) s.push(`SSS cevabı çıplak sayıyla başlıyor: ${c[2]}.`);
  // 7 · v6 10b: üç kartın adları iki dilde
  for (const ad of ['Alıcı Kaçağı Teşhisi', 'Otuz Günlük İlk Proje', 'Aylık Abonelik', 'başlangıç', 'profesyonel']) if (!TR.includes(ad)) s.push(`kart adı yok (TR): ${ad}`);
  for (const ad of ['Buyer-Leak Diagnosis', 'Thirty-Day First Project', 'Monthly Subscription', 'starter', 'professional']) if (!EN.includes(ad)) s.push(`kart adı yok (EN): ${ad}`);
  return s;
}

test('yeşil: basılı ana sayfa v6 iskeletini ve ölçütlerini taşıyor', () => {
  assert.deepEqual(denetle(SAYFA), []);
});

test('yeşil: RUN KEYBOARD hedefi tek sabitten okunuyor ve menüde o hedef duruyor', () => {
  assert.ok(RUN_KEYBOARD_HEDEF, 'kur_ortak.RUN_KEYBOARD_HEDEF okunamadı');
  assert.ok(SAYFA.includes(`<a href="${RUN_KEYBOARD_HEDEF}"><span data-i18n="`), 'menüde RUN KEYBOARD hedefi yok');
});

test('yeşil: izin listesindeki her cümle sayfada gerçekten var (bayat izin yok)', () => {
  const { tr, en } = metinler(SAYFA);
  const var_ = new Set([...tr.slice(1), ...en].flatMap((t) => trKatla(t).split(/[.!?·\n]/).map((c) => c.replace(/[^a-z0-9]+/g, ' ').trim())));
  for (const k of Object.keys(IZINLI)) assert.ok(var_.has(k), `izinli cümle sayfada yok: "${k}"`);
});

// Kırmızı: her mutasyon kendi kapısında DURMALI. Önce e5029fc (main, 27 Eyl) hâli: <nav> yoktu.
// F5 kelime haritası (tools/kur/kur_kelime.py:5-9): çapa cümleleri kur_kelime.donustur ile çevrildi (amaç aynı: L2 sözcüğü · çıplak sayı)
const KIRMIZI = [
  ['menü barı yok (main e5029fc hâli: <nav> 0)', (h) => h.replace(/<nav\b[\s\S]*?<\/nav>/, ''), 'başlıkta <nav'],
  ['RUN KEYBOARD hedefi sabitten sapar', (h) => h.replace(`<a href="${RUN_KEYBOARD_HEDEF}"><span`, '<a href="/app"><span'), 'menü bağlantıları'],
  ['Kapat düğmesi düşer', (h) => h.replace(/<button type="button" class="menu-kapat" data-menu-kapat>[\s\S]*?<\/button>/, ''), 'Kapat düğmesi'],
  ['hero\'ya kaynak izi kodu', (h) => h.replace('yeni kârdan alır.</span></p>', 'yeni kârdan alır.</span> <code class="k">XJUqWH34</code></p>'), 'kaynak izi kodu'],
  ['ilk ekran başlığına kaynak izi kodu', (h) => h.replace('cevaplarında var mı?</span></h1>', 'cevaplarında var mı?</span> <code class="k">XJUqWH34</code></h1>'), 'ilk ekranda kaynak izi kodu'],
  ['izinli fiyat cümlesinden sapan fiyat', (h) => h.replaceAll('Aylık abonelik ücreti, işinize getireceğimiz tahmini yeni aylık kârın %10-20\'si; en az 5.000 $/ay. Ölçülen yeni kârdan %10 performans payı.', 'Aylık abonelik ayda 4.000 $.'), 'fiyat rakamı'],
  ['menüye altıncı bağlantı', (h) => h.replace('<a class="silik" href="/yatirimci">', '<a href="/bulten">Bülten</a><a class="silik" href="/yatirimci">'), 'menü bağlantıları'],
  ['yatırım bağlantısı düğme', (h) => h.replace('<a class="silik" href="/yatirimci">', '<a class="pill" href="/yatirimci">'), 'silik değil'],
  ['kanıt hero\'nun altından iner', (h) => h.replace('id="kanit"', 'id="kanit-x"').replace('id="problem"', 'id="kanit"').replace('id="kanit-x"', 'id="problem"'), 'bölüm sırası'],
  ['ikinci h1', (h) => h.replace('<h2>', '<h1>'), 'h1 sayısı'],
  ['düğme başka hedefe', (h) => h.replace('<a class="pill vurgu" href="#teshis-formu">', '<a class="pill vurgu" href="/randevu">'), 'başka hedefe'],
  ['em dash', (h) => h.replace('Paran neden girmiyor?', 'Paran — neden girmiyor?'), 'tire'],
  ['birinci çoğul TR', (h) => h.replace('Onayın olmadan dışarı hiçbir mesaj gitmez.', 'Onayın olmadan bizden dışarı hiçbir mesaj gitmez.'), 'birinci çoğul (TR)'],
  ['birinci çoğul EN', (h) => h.replace('No message goes out without your yes.', 'We send no message without your yes.'), 'birinci çoğul (EN)'],
  ['fiyat rakamı', (h) => h.replace('data-i18n="k117">Aylık abonelik ücreti, işinize getireceğimiz tahmini yeni aylık kârın %10-20\'si; en az 5.000 $/ay. Ölçülen yeni kârdan %10 performans payı.', 'data-i18n="k117">Başlangıç 990 TL.'), 'fiyat rakamı'],
  ['"bakım"', (h) => h.replace('Ay-be-ay, yıllık kilit yok.', 'Ay-be-ay bakım, yıllık kilit yok.'), 'bakım'],
  ['izinsiz L2 (her)', (h) => h.replace('İş ortağı sonucum henüz yok.', 'Her iş ortağı sonucum henüz yok.'), 'L2 sözcüğü'],
  ['izinsiz L2 (only, EN)', (h) => h.replace('My client result: none yet.', 'My only client result: none yet.'), 'L2 sözcüğü'],
  ['hero üst satırından ad düşer', (h) => h.replace("Recla'nın sorusu: Paran", 'Soru: Paran'), 'recla'],
  ['sayaç envanterden ayrışır', (h) => h.replace(/(<div class="serit"><span><span data-i18n="k\d+">)(\d+)/, (_m, a, n) => a + (Number(n) + 1)), 'sayaç şeridi'],
  ['alt bilgi elle sayı', (h) => h.replace(/Strategic Marketing (\d+) · AI/, (_m, n) => `Strategic Marketing ${Number(n) + 1} · AI`), 'alt bilgi'],
  ['asistan kurulmuş gibi', (h) => h.replace("Recla'nın asistanı henüz kurulmadı.", 'Yapay zekâyla konuşuyorsun.'), 'yapay zekâyla konuşuyorsun'],
  ['asistan penceresi açık başlar', (h) => h.replace(/(<div class="sohbet-pencere" id="sohbet-penceresi" role="dialog"[^>]*) hidden>/, '$1>'), 'kapalı başlamıyor'],
  ['şeride müşteri sayısı (main fcdba21 hâli)', (h) => h.replace(/(<div class="serit">[\s\S]*?<span><span data-i18n="k\d+">)/, (_m, a) => a.replace(/<span><span data-i18n="(k\d+)">$/, '<span>1 müşteri işletmesi ölçüldü</span><span><span data-i18n="$1">')), 'kaynaksız müşteri sayısı'],
  ['SSS cevabı çıplak sayı', (h) => h.replace(/(<summary><span data-i18n="k\d+">Ölçülmüş bir iş ortağı örneği var mı\?<\/span><\/summary><div class="cevap"><p><span data-i18n="k\d+">)/, '$11. '), 'çıplak sayıyla'],
  ['kart adı düşer', (h) => h.replaceAll('Otuz Günlük İlk Proje', 'İlk Proje'), 'kart adı yok (TR)'],
];
for (const [ad, mut, bek] of KIRMIZI) {
  test(`kırmızı: ${ad} → durur`, () => {
    const h = mut(SAYFA);
    assert.notEqual(h, SAYFA, 'mutasyon sayfada tutmadı (kırmızı örnek bayat)');
    const s = denetle(h);
    assert.ok(s.some((x) => x.includes(bek)), `beklenen "${bek}" yok; bulunan: ${JSON.stringify(s)}`);
  });
}
