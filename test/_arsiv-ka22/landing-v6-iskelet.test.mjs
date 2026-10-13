// KA22 · DKS §AD arşivi (12 Eki 2026): eski düzeni/bayt eşitliğini sınayan alt testler. Varsayılan koşu taramaz.
// Elle: node --test test/_arsiv-ka22/landing-v6-iskelet.test.mjs · eşleme: test/_arsiv-ka22/ESLEME.md · kaynak: test/landing-v6.test.mjs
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
import { k22Eski, k22Yeni } from '../_ka22.mjs';

const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const SAYFA = readFileSync(path.join(KOK, k22Eski('index.html')), 'utf8');   // KA22: v6 ana sayfa old/'da (kök = magician)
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
  'one key one action the robots runs are printed to an open log': 'v6 İ2 (KEY = tek eylem tuşu)',
  'tales of the keyboard the robots run logs': 'v6 İ4 alt bilgi (IMG_4029 "TALES OF [KEYBOARD]")',
  'recla bugun cevrim ici odeme almiyor odeme e fatura ve banka havalesiyle yapilir kart bilgisi alinmaz ve saklanmaz': 'v6 İ5 onaylı tek ödeme cümlesi',
  'recla doesn t take online payments today payment is made by e invoice and bank transfer card details are neither collected nor stored': 'v6 İ6',
  'istege bagli her e postada tek tikla cikis var': 'canlı form İYS kutusu (hukuki rıza metni; tel çerçevede de canlı metinden)',
  'optional every email has a one click unsubscribe': 'canlı form İYS kutusu EN',
  'your name phone and business name are processed only for this diagnosis call nothing is sold to third parties': 'canlı form KVKK notu EN',
  'her adim dugumu kurulu sistem ve kayit sayisini tasir kadro sayfasindaki bolumune baglanir': 'ortak şema (kur_ortak.sema): üç düğümün üçü sayı taşır, sayi-esligi testi ölçer',
  'recla isletmene gelen talebin nerede kayboldugunu bulur kapatir ve her talebe geri doner': 'Aşama 1 ilk ekran: COPY-SM taslağı A3 birebir (plan-anlik/20261003-COPY-SM/02-TASLAKLAR.md:21; soğuk okur 5/5)',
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
  // B63: kampüs adı görünür metinde yok; sayılar alan sırasıyla (1-2 biten · 3-4 süren)
  const alt = TR.match(/(\d+) kaynak kaydı, iki alanın müfredatı: (\d+) \+ (\d+) · (\d+) kart, okuma sürüyor: (\d+) \+ (\d+)/);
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
