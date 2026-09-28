// Supervise portalı tek pilot sözü: basılı /supervise sayfaları Özgür mailiyle (3. sürüm) aynı sözü verir.
//
// Neden (fiyat kararı 24 Eyl, FIYAT-YENIDEN §4 1.16-1.20): mail tek pilot veriyor (A1 hediye · A10 karşılık · A12 devam ücretli),
// portal "iki çalışma biçimi" diyordu; karşılığı ve son günü incelemeye bırakıyordu (mail A2: "onaylıyorum" karşılığı bağlar,
// A5: son gün her girdinin yanında); "Tek istek" yalnız incelemeydi (mail A5 · A13: onay ve saat aynı cevapta); "madde daha"
// sayısı incelemeye kalan maddeyle tutmuyordu; otorite eşiği 1/6'yı yeter sayıyordu (mail A11: iki motorda en az 3/6).
// Üretici kapısı: tools/kur/kur_musteri.py tek_pilot_hatalari (kırmızı ve yeşil örnekleri --sina'da). Bu test basılı sayfayı okur.
//
// Okunan her kalıbın beklenen sayısı var: sayfa yeniden yazılır da kalıp tutmazsa test sessizce geçmez, durur.
// Karşılaştırma katlanmış metinle (Recla/CLAUDE.md §2: İ · I · ı · i → i, ş→s ğ→g ç→c ö→o ü→u); Türkçe sözcükte \b yok (§1).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SAYFA = ['index', 'e-posta', 'next-steps', 'working-robots', 'musteri-ozet'];

const KAT = { 'İ': 'i', 'I': 'i', 'ı': 'i', 'Ş': 's', 'ş': 's', 'Ğ': 'g', 'ğ': 'g', 'Ç': 'c', 'ç': 'c', 'Ö': 'o', 'ö': 'o',
  'Ü': 'u', 'ü': 'u', 'Â': 'a', 'â': 'a', 'Î': 'i', 'î': 'i', 'Û': 'u', 'û': 'u', '’': "'" };
const katla = (s) => s.replace(/[İIıŞşĞğÇçÖöÜüÂâÎîÛû’]/g, (h) => KAT[h]).toLowerCase();
const VARLIK = { amp: '&', lt: '<', gt: '>', quot: '"', '#39': "'", nbsp: ' ' };
// Görünen metin: betik, stil ve kaynak izi çipi (<code class="k">) çıkar; etiket boşluk olur; varlıklar çözülür.
const gorunen = (s) => s
  .replace(/<script[\s>][\s\S]*?<\/script>/g, ' ').replace(/<style[\s>][\s\S]*?<\/style>/g, ' ')
  .replace(/<code class="k">[\s\S]*?<\/code>/g, ' ').replace(/<[^>]+>/g, ' ')
  .replace(/&(amp|lt|gt|quot|#39|nbsp);/g, (_, v) => VARLIK[v]).replace(/\s+/g, ' ');
const say = (metin, parca) => metin.split(katla(parca)).length - 1;
// 1.19: cümle sınırı nokta, soru, ünlem; noktalı virgül sınır değil. "karşılık" gövdesi ünsüz yumuşamasıyla (karşılığı).
const cumleler = (m) => m.split(/[.?!]+/).map((c) => c.trim()).filter(Boolean);
const karsilikGovde = /(^|[^a-z0-9])karsili[kg]/;

// Beklenen sayılar (FIYAT-YENIDEN §4 kanıt satırları; [sayfa, kalıp, beklenen]). null sayfa = beş sayfanın toplamı.
const BEKLENEN = [
  [null, 'çalışma biçim', 0],                                                         // 1.17: 3 → 0
  // supervise-celiski (27 Eyl, v7 §6 · §8): kapanışlar görüşme gününe bağlı, "15 dakikada" ve randevu düğmesi yok.
  ['index', 'Pilotun kapsamı ve karşılığı 28 Eylül görüşmesinde birlikte okunur.', 1],  // 1.17
  ['e-posta', 'pilotun kapsamını ve karşılığını 28 Eylül görüşmesinde birlikte yürümek içindir.', 1],
  ['next-steps', 'Pilotun kapsamı ve karşılığı 28 Eylül görüşmesinde birlikte okunur.', 1],
  [null, 'kapsamını ve karşılığını', 1],                                              // 1.17: 0 → 3 · v7: 3 → 1 (+ 2 aşağıda)
  [null, 'kapsamı ve karşılığı', 2],
  [null, '15 dakikada birlikte', 0],
  [null, 'karşılığı ve girdiler için son gün', 0],                                     // 1.19: 2 → 0
  ['e-posta', 'Pilotun karşılığı "onaylıyorum" cevabınızla bağlanır.', 1],             // 1.19
  ['next-steps', 'Pilotun karşılığı "onaylıyorum" cevabınızla bağlanır.', 1],
  [null, 'cevabınızla bağlanır', 2],                                                  // 1.19: 0 → 2
  [null, 'Önerilen sıra', 0],                                                         // v7 §8: 1 → 0
  ['e-posta', '28 Eylül görüşmesinde iki tarih yazılır: pilot ortasında kısa ara görüşme ve 14. günden sonra 15 dakikalık karar görüşmesi.', 1],
  [null, 'Tek istek: 15 dakikalık inceleme.', 0],                                     // 1.20 (1): 1 → 0
  [null, 'Tek istek', 0],                                                             // v7 §8: 1 → 0 (onay özet e-postasına cevap)
  [null, 'Onay, 28 Eylül görüşmesinden sonra gelen özet e-postasına "Onaylıyorum" cevabıyla verilir; pilot bu cevapla başlar.', 3],
  [null, 'madde daha', 0],                                                            // 1.20 (2): 2 → 0
  ['e-posta', 'Kapsam yazıldı: pilotta 10 kalem; sizden 3 girdi.', 1],
  ['working-robots', 'Kapsam yazıldı: pilotta 10 kalem dahil, 4 başlık hariç; sizden 3 girdi.', 1],
  ['e-posta', 'incelemede konuşulur', 0],                                             // 1.20 (3): 2 → 0
  ['next-steps', 'incelemede konuşulur', 0],
  [null, 'Girdiler için son gün, onayınızı isteyen e-postada her girdinin yanında yazılıdır.', 2],  // 1.20 (3): 0 → 2
  [null, 'tabanının üstüne çıkarsa', 0],                                              // 1.18: eski eşik (1/6 yeter)
  ['next-steps', "Bu adım bugün satılmaz. Pilotun ölçütü tutarsa, yani ChatGPT ve Claude'un ikisinde de altı sorunun en az 3'ünde Supervise cevapta sayılırsa konuşulur; tutmazsa kapsam genişlemez.", 1],
  // Şef kararı 24 Eyl B4 (öz-denetim 2. tur): "Sizden gereken" 2. kalemi mail A5 · A8 ile aynı söz (1 panel, "Tam" kullanıcı). Bing yan
  // cümlesi basılı pilot anlaşması v7 §2 m.8'den (supervise-celiski 27 Eyl: "içe aktarılır" v7 ile çelişiyordu; doğrulama dosyası).
  ['next-steps', 'site sahipliği', 0],
  ['next-steps', 'İki arama motoru panelinde', 0],
  ['next-steps', 'Search Console\'da Recla\'nın hesabının "Tam" kullanıcı olarak eklenmesi ("Sahip" yetkisi gerekmez); Bing ayrı yetki istemez; site Bing\'in paneline, onayınızla eklenen doğrulama dosyasıyla kaydedilir', 1],
  // Şef kararı 24 Eyl (5): e-posta 7. satırı telefon özetinin "Siz:" listesini kayıttan aynen verir, ardına güncel gereksinimi teklif
  // satırından basar (tek panel; mail A5 madde 1 · A7 · A8 · next-steps ile aynı söz). Kayıt yeniden yazılmaz.
  ['e-posta', 'Siz: siteye ortak hesapla erişim (şifre istenmez), arama motoru panellerinde yetki, metin onayı. Panel yetkisinin güncel hâli: Search Console\'da Recla\'nın hesabının "Tam" kullanıcı olarak eklenmesi ("Sahip" yetkisi gerekmez); Bing ayrı yetki istemez; site Bing\'in paneline, onayınızla eklenen doğrulama dosyasıyla kaydedilir.', 1],
];

// Şef kararı 24 Eyl (bağımsız sınayıcı KALDI @ac5de07; kalıp yarışı bitmez, kilit biter): KAPI = BEYAZ LİSTE. Karşılık, son gün, tek
// istek ve kapanış sözü basılı sayfada şu yuvalarda durur; yuvanın görünen metni (çip çıkar) katlanmış hâliyle izinli metne birebir eşit
// değilse düşer. Küme ve dayanakları üreticide tek yerde: tools/kur/kur_musteri.py IZINLI_METIN. Bu test basılı sayfayı okur. Yuva
// bölümün tamamıdır (8. satırın <div>'i · m-son bölümü · next-steps notunun listeden sonrası). supervise-celiski (27 Eyl): v7 §8 görüşme
// aşamasında 8. satır, kapanış ve son bölüm v7'den; tek istek ve randevu düğmesi yok (test/supervise-celiski.test.mjs).
const YUVA = [
  ['e-posta', '8. satır', /<b>Sonraki görüşme<\/b>((?:(?!<\/li>)[\s\S])*?)<\/div><\/li>/g,
    '28 Eylül görüşmesinde iki tarih yazılır: pilot ortasında kısa ara görüşme ve 14. günden sonra 15 dakikalık karar görüşmesi. Pilotun karşılığı "onaylıyorum" cevabınızla bağlanır. Girdiler için son gün, onayınızı isteyen e-postada her girdinin yanında yazılıdır.'],
  ['e-posta', 'son bölüm', /<section class="m-son">([\s\S]*?)<\/section>/g,
    'Onay, 28 Eylül görüşmesinden sonra gelen özet e-postasına "Onaylıyorum" cevabıyla verilir; pilot bu cevapla başlar.'],
  ['e-posta', 'kapanış', /<p class="m-kapanis">([\s\S]*?)<\/p>/g,
    'Bu özet tek başına okunmak için değil, pilotun kapsamını ve karşılığını 28 Eylül görüşmesinde birlikte yürümek içindir.'],
  ['next-steps', 'Sizden gereken notu', /<h2 class="gozetim">Sizden gereken [^<]*<\/h2><ul class="m-liste acil">(?:(?!<\/section>)[\s\S])*?<\/ul>((?:(?!<\/section>)[\s\S])*?)<\/section>/g,
    'Erişim sizin kontrolünüzde kalan ortak bir hesapla verilir. Sayaç ilk 2\'si gelince başlar; metin onayı, sayfalar yazıldıktan sonra istenir. Pilotun karşılığı "onaylıyorum" cevabınızla bağlanır. Girdiler için son gün, onayınızı isteyen e-postada her girdinin yanında yazılıdır.'],
  ['next-steps', 'son bölüm', /<section class="m-son">([\s\S]*?)<\/section>/g,
    'Pilotun kapsamı ve karşılığı 28 Eylül görüşmesinde birlikte okunur. Onay, 28 Eylül görüşmesinden sonra gelen özet e-postasına "Onaylıyorum" cevabıyla verilir; pilot bu cevapla başlar.'],
  ['index', 'son bölüm', /<section class="m-son">([\s\S]*?)<\/section>/g,
    'Pilotun kapsamı ve karşılığı 28 Eylül görüşmesinde birlikte okunur. Onay, 28 Eylül görüşmesinden sonra gelen özet e-postasına "Onaylıyorum" cevabıyla verilir; pilot bu cevapla başlar.'],
];
function beyazListeSorunu(ham) {
  const s = [];
  for (const [a, ad, desen, izinli] of YUVA) {
    const bul = [...ham[a].matchAll(desen)].map((m) => gorunen(m[1]).trim());
    if (bul.length !== 1) s.push(`beyaz liste: ${a} ${ad} yuvası ${bul.length} kez (1 olmalı)`);
    else if (katla(bul[0]) !== katla(izinli)) s.push(`beyaz liste: ${a} ${ad} izinli kümede değil: ${bul[0].slice(0, 80)}`);
  }
  return s;
}

// Öz-denetim 2. tur kapı deliği (a): "incelemede konuşulur" birebir değil, gövdeyle (Recla/CLAUDE.md §1). Bulunma hâlinde inceleme
// (incelemede · incelemesinde · incelememizde · incelemenizde · incelemelerde · inceleme sırasında; "incelemeden" değil) ile işi
// incelemeye bırakan fiil gövdesi aynı cümlede. Üretici kapısıyla aynı liste (kur_musteri.py INCELEME_YER · INCELEME_FIIL).
const INCELEME_YER = /(^|[^a-z])inceleme(si|miz|niz|ler)?n?de(?!n)|(^|[^a-z])inceleme (sirasinda|esnasinda)/;
const YUMUSAMA = { k: 'g', p: 'b', t: 'd' };
const govdeDesen = (govdeler) => new RegExp('(^|[^a-z0-9])(' + govdeler.map(katla).flatMap((g) =>
  (g.length >= 4 && YUMUSAMA[g.at(-1)] ? [g, g.slice(0, -1) + YUMUSAMA[g.at(-1)]] : [g])).join('|') + ')');
const INCELEME_FIIL = govdeDesen(['konuş', 'belirle', 'kararlaştır', 'netleş', 'görüşül', 'görüşece', 'görüşür', 'sabitle', 'karar ver',
  'ele alın', 'yazıya geç', 'yazılır', 'yazılacak']);
const incelemeyeBirakan = (m) => cumleler(m).filter((c) => INCELEME_YER.test(c) && INCELEME_FIIL.test(c));

// Şef kararı 24 Eyl B1: e-posta 8. satırının tek izi y4NFj4Nv, son gün cümlesinin ardında (next-steps aynı cümle çiftini aynı izle basar).
// supervise-celiski (27 Eyl, v7 §8): takvim cümlesi ("Gün ve saati siz seçersiniz.") kalktı; satır bu izle biter.
const SATIR8_IZ = 'her girdinin yanında yazılıdır. <code class="k">y4NFj4Nv</code>';
function satir8Sorunu(ham) {
  const m = ham['e-posta'].match(/<b>Sonraki görüşme<\/b><p>([\s\S]*?)<\/p>/);
  if (!m) return 'e-posta 8. satırı okunamadı';
  const cip = [...m[1].matchAll(/<code class="k">([^<]+)<\/code>/g)].map((x) => x[1]);
  if (cip.join(' ') !== 'y4NFj4Nv' || !m[1].trimEnd().endsWith(SATIR8_IZ)) return `e-posta 8. satırı izleri [${cip.join(' ')}] (beklenen: y4NFj4Nv son gün cümlesinin ardında)`;
  return null;
}

// Şef kararı 24 Eyl B3: künye ("Yazıldı") mektubun kaynaklarının en geç anı. İz yalnız saati gösterir ve kronolojik sıralı; kaynak
// satırları ("kullanan: …" ve özetin kendi satırı) içinde sonuncusunun saati künyenin saatidir. Künye bandın "son kaynak kaydı"ndan
// geç olamaz (o, bütün kayıtların en geçidir).
const AY = { Ocak: 1, Şubat: 2, Mart: 3, Nisan: 4, Mayıs: 5, Haziran: 6, Temmuz: 7, Ağustos: 8, Eylül: 9, Ekim: 10, Kasım: 11, Aralık: 12 };
const tarih = (s) => { const m = s.match(/(\d+) (\S+) (\d{4}) (\d\d):(\d\d)/); return m && AY[m[2]] ? [+m[3], AY[m[2]], +m[1], +m[4], +m[5]] : null; };
const sonra = (a, b) => { for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return a[i] > b[i]; return false; };
function kunyeSorunu(ham) {
  const d = ham['e-posta'];
  const k = d.match(/<dt>Yazıldı<\/dt><dd>([^<·]+)·/);
  const bant = d.match(/son kaynak kaydı ([^·<]+)·/);
  const iz = d.match(/Bu mektubun izi[\s\S]*?<\/section>/);
  const kt = k && tarih(k[1]); const bt = bant && tarih(bant[1]);
  if (!kt || !bt || !iz) return 'künye, bant ya da iz okunamadı';
  const kaynak = [...iz[0].matchAll(/<time>(\d\d:\d\d)<\/time><i class="hukum[^"]*">[^<]*<\/i><span class="robot-adi">[^<]*<\/span><span class="is">([^<]*)<\/span>(?:<span class="m-olcu">([^<]*)<\/span>)?/g)]
    .filter((x) => (x[3] || '').startsWith('kullanan') || x[2].startsWith('Bu özet kayıtlardan yazıldı'));
  if (!kaynak.length) return 'izde kaynak satırı yok';
  const saat = `${String(kt[3]).padStart(2, '0')}:${String(kt[4]).padStart(2, '0')}`;
  if (saat !== kaynak.at(-1)[1]) return `künye ${saat}, izdeki en geç kaynak satırı ${kaynak.at(-1)[1]} (${kaynak.at(-1)[2].slice(0, 30)})`;
  if (sonra(kt, bt)) return 'künye bandın son kaynak kaydından geç';
  return null;
}

function yukle() {
  const d = {};
  for (const a of SAYFA) d[a] = readFileSync(path.join(KOK, 'supervise', `${a}.html`), 'utf8');
  return d;
}

// Sorun listesi döndürür; boş liste = geçer.
function denetle(ham) {
  const m = {};
  for (const a of SAYFA) m[a] = katla(gorunen(ham[a]));
  const hep = SAYFA.map((a) => m[a]).join(' ¶ ');
  const sorun = [];
  for (const [a, parca, n] of BEKLENEN) {
    const bulunan = say(a ? m[a] : hep, parca);
    if (bulunan !== n) sorun.push(`${a || 'beş sayfa'}: "${parca.slice(0, 60)}" ${bulunan} (beklenen ${n})`);
  }
  for (const a of SAYFA) {
    for (const c of cumleler(m[a])) {
      if (karsilikGovde.test(c) && c.includes('incelemede konusulur')) sorun.push(`${a}: karşılık ve "incelemede konuşulur" aynı cümlede: ${c.slice(0, 80)}`);
    }
  }
  for (const a of ['e-posta', 'next-steps']) {
    for (const c of incelemeyeBirakan(m[a])) sorun.push(`${a}: incelemeye bırakılan cümle: ${c.slice(0, 80)}`);
  }
  for (const s of [satir8Sorunu(ham), kunyeSorunu(ham)]) if (s) sorun.push(s);
  sorun.push(...beyazListeSorunu(ham));
  return sorun;
}

const degis = (ham, a, eski, yeni) => {
  assert.ok(ham[a].includes(eski), `kırmızı örnek geçersiz: ${a} içinde "${eski.slice(0, 50)}" yok`);
  return { ...ham, [a]: ham[a].replace(eski, yeni) };
};

test('yeşil: basılı /supervise sayfaları mail ile aynı sözü veriyor (1.16-1.20)', () => {
  assert.deepEqual(denetle(yukle()), []);
});

test('kırmızı: e-posta 8. satırının eski hâli (karşılık ve son gün incelemede) düşer', () => {
  const ham = degis(yukle(), 'e-posta',
    'karar görüşmesi. Pilotun karşılığı "onaylıyorum" cevabınızla bağlanır. Girdiler için son gün, onayınızı isteyen e-postada her girdinin yanında yazılıdır.',
    'karar görüşmesi. Pilotun karşılığı ve girdiler için son gün incelemede konuşulur ve aynı gün gelen özette yazılı olur.');
  const s = denetle(ham);
  assert.ok(s.some((x) => x.includes('aynı cümlede')), s.join('\n'));
  assert.ok(s.some((x) => x.includes('incelemede konuşulur" 1 (beklenen 0)')), s.join('\n'));
});

test('kırmızı: Onarım 3\'ün noktalı virgüllü cümlesi düşer (noktalı virgül cümle sınırı değil)', () => {
  const ham = degis(yukle(), 'next-steps',
    'Pilotun karşılığı "onaylıyorum" cevabınızla bağlanır. Girdiler için son gün,',
    'Pilotun karşılığı "onaylıyorum" cevabınızla bağlanır; girdiler için son gün incelemede konuşulur ve aynı gün gelen özette yazılı olur. Girdiler için son gün,');
  assert.ok(denetle(ham).some((x) => x.startsWith('next-steps: karşılık ve')));
});

test('kırmızı: iki çalışma biçimi geri gelirse düşer (index CTA)', () => {
  const ham = degis(yukle(), 'index', 'Pilotun kapsamı ve karşılığı', 'Kapsamı ve iki çalışma biçimi');
  const s = denetle(ham);
  assert.ok(s.some((x) => x.includes('"çalışma biçim" 1 (beklenen 0)')), s.join('\n'));
  assert.ok(s.some((x) => x.includes('"kapsamı ve karşılığı" 1 (beklenen 2)')), s.join('\n'));
});

test('kırmızı: büyük harfle yazılmış eski söz de düşer (İ ve I katlanır)', () => {
  const ham = degis(yukle(), 'next-steps', 'Pilotun kapsamı ve karşılığı', 'PİLOTUN KAPSAMI VE İKİ ÇALIŞMA BİÇİMİ');
  assert.ok(denetle(ham).some((x) => x.includes('"çalışma biçim" 1 (beklenen 0)')));
});

test('kırmızı: eski "Tek istek" ve "2 madde daha" düşer', () => {
  let ham = degis(yukle(), 'e-posta', 'Onay, 28 Eylül görüşmesinden sonra gelen özet e-postasına "Onaylıyorum" cevabıyla verilir; pilot bu cevapla başlar.', 'Tek istek: 15 dakikalık inceleme.');
  ham = degis(ham, 'working-robots', 'sizden 3 girdi.', 'sizden 3 girdi, incelemede konuşulacak 2 madde daha.');
  const s = denetle(ham);
  assert.ok(s.some((x) => x.includes('"Tek istek: 15 dakikalık inceleme." 1 (beklenen 0)')), s.join('\n'));
  assert.ok(s.some((x) => x.includes('"madde daha" 1 (beklenen 0)')), s.join('\n'));
});

test('kırmızı: eski otorite eşiği (0/6 tabanının üstü) düşer', () => {
  const ham = degis(yukle(), 'next-steps',
    "Pilotun ölçütü tutarsa, yani ChatGPT ve Claude'un ikisinde de altı sorunun en az 3'ünde Supervise cevapta sayılırsa konuşulur; tutmazsa kapsam genişlemez.",
    'Pilotun yeniden ölçümü bugünkü 0/6 tabanının üstüne çıkarsa konuşulur; çıkmazsa kapsam genişlemez.');
  const s = denetle(ham);
  assert.ok(s.some((x) => x.includes('"tabanının üstüne çıkarsa" 1 (beklenen 0)')), s.join('\n'));
});

test('yeşil karşı örnek: "karşılaştırma" karşılık gövdesi sayılmaz; ayrı cümleler 1.19 kuralına takılmaz', () => {
  const c1 = katla('Karşılaştırma incelemede konuşulur.');
  const c2 = katla('Pilotun karşılığı bağlanır. Son gün incelemede konuşulur.');
  for (const m of [c1, c2]) {
    assert.equal(cumleler(m).filter((c) => karsilikGovde.test(c) && c.includes('incelemede konusulur')).length, 0);
  }
});

// · Öz-denetim 2. tur (24 Eyl) ve şef kararları B1 · B3 · B4 ·

test('kırmızı (a): "incelemede konuşulacak" ve "incelemede belirlenir" de düşer (birebir öbek değil, gövde)', () => {
  const son = 'Girdiler için son gün, onayınızı isteyen e-postada her girdinin yanında yazılıdır.';
  for (const [a, yeni] of [['next-steps', 'Girdiler için son gün incelemede konuşulacak.'], ['e-posta', 'Girdiler için son gün incelemede belirlenir.'],
    ['e-posta', 'SON GÜN İNCELEMEMİZDE KONUŞURUZ.']]) {
    const s = denetle(degis(yukle(), a, son, yeni));
    assert.ok(s.some((x) => x.startsWith(`${a}: incelemeye bırakılan cümle`)), s.join('\n'));
  }
});

test('yeşil karşı örnek (a): incelemenin saati, incelemeden önce ve incelemede yürümek incelemeye bırakmak değildir', () => {
  for (const c of ['Önerilen sıra: yazılı onayınız ve 15 dakikalık incelemenin saati aynı cevapta, sonra inceleme.',
    'Takvim incelemeden önce konuşulur.', 'İncelemede kapsam ve karşılık birlikte yürünür.', 'Konuşma kaydı incelemeye alındı.']) {
    assert.deepEqual(incelemeyeBirakan(katla(c)), [], c);
  }
});

test('kırmızı B1: e-posta 8. satırı yeniden izsiz kalırsa ya da iz takvim cümlesine kayarsa düşer', () => {
  const iz = ' <code class="k">y4NFj4Nv</code>';
  let s = denetle(degis(yukle(), 'e-posta', 'yanında yazılıdır.' + iz + '</p>', 'yanında yazılıdır.</p>'));
  assert.ok(s.some((x) => x.startsWith('e-posta 8. satırı izleri []')), s.join('\n'));
  s = denetle(degis(yukle(), 'e-posta', 'yanında yazılıdır.' + iz + '</p>', 'yanında yazılıdır. Gün ve saati siz seçersiniz.' + iz + '</p>'));
  assert.ok(s.some((x) => x.startsWith('e-posta 8. satırı izleri [y4NFj4Nv]')), s.join('\n'));
});

test('kırmızı B3: künye özetin anına (2. tur önizlemesi, 22 Eylül 2026 23:23) dönerse düşer', () => {
  const ham = yukle();
  const k = ham['e-posta'].match(/<dt>Yazıldı<\/dt><dd>([^<·]+)·/);
  assert.ok(k, 'künye okunamadı');
  const s = denetle(degis(ham, 'e-posta', k[0], '<dt>Yazıldı</dt><dd>22 Eylül 2026 23:23 ·'));
  assert.ok(s.some((x) => x.startsWith('künye 23:23, izdeki en geç kaynak satırı')), s.join('\n'));
});

test('kırmızı B4: "Sizden gereken" 2. kalemi eski söze (iki panel, site sahipliği) dönerse düşer', () => {
  const ham = degis(yukle(), 'next-steps',
    'Search Console\'da Recla\'nın hesabının "Tam" kullanıcı olarak eklenmesi ("Sahip" yetkisi gerekmez); Bing ayrı yetki istemez; site Bing\'in paneline, onayınızla eklenen doğrulama dosyasıyla kaydedilir',
    'İki arama motoru panelinde site sahipliği yetkisi (yoksa açılması)');
  const s = denetle(ham);
  assert.ok(s.some((x) => x.includes('"site sahipliği" 1 (beklenen 0)')), s.join('\n'));
  assert.ok(s.some((x) => x.includes('"İki arama motoru panelinde" 1 (beklenen 0)')), s.join('\n'));
});

// · Şef kararı 24 Eyl: KAPI = BEYAZ LİSTE (bağımsız sınayıcı @ac5de07 kaçakları ve ters anlamlı cümleleri) ·

test('kırmızı (beyaz liste): sınayıcının kaçakları ve ters anlamlı cümleler yuvada düşer', () => {
  const son = 'Girdiler için son gün, onayınızı isteyen e-postada her girdinin yanında yazılıdır.';
  const tek = 'Onay, 28 Eylül görüşmesinden sonra gelen özet e-postasına "Onaylıyorum" cevabıyla verilir; pilot bu cevapla başlar.';
  const kap = 'Pilotun kapsamı ve karşılığı 28 Eylül görüşmesinde birlikte okunur.';
  for (const [a, eski, yeni, yuva] of [
    ['e-posta', son, 'Son gün incelemelerimizde konuşulur.', 'e-posta 8. satır'],
    ['next-steps', son, 'Son günü incelemede konuşmayacağız, e-postada yazacağız.', 'next-steps Sizden gereken notu'],
    ['next-steps', son, 'Konuşmanın özeti incelemede okunur.', 'next-steps Sizden gereken notu'],
    ['e-posta', tek, 'Tek istediğimiz: 15 dakikalık inceleme.', 'e-posta son bölüm'],
    ['e-posta', tek, 'Tek istek: onayınızı geri çekmeniz ve saat, aynı cevapta.', 'e-posta son bölüm'],
    ['index', kap, 'Pilotun kapsamını ve iki çalışma seçeneğini 15 dakikada birlikte yürümek için.', 'index son bölüm'],
    ['next-steps', kap, 'Pilotun kapsamını ve karşılığını incelemelerinizde konuşmayız.', 'next-steps son bölüm'],
  ]) {
    const s = denetle(degis(yukle(), a, eski, yeni));
    assert.ok(s.some((x) => x.startsWith(`beyaz liste: ${yuva} izinli kümede değil`)), `${yeni}\n${s.join('\n')}`);
  }
});

test('kırmızı (beyaz liste): yuvaya eklenen ikinci paragraf da yuvanın metnidir', () => {
  const ham = yukle();
  const s = denetle(degis(ham, 'e-posta', 'pilot bu cevapla başlar.</p></section>', 'pilot bu cevapla başlar.</p><p>Son gün incelemede konuşulur.</p></section>'));
  assert.ok(s.some((x) => x.startsWith('beyaz liste: e-posta son bölüm izinli kümede değil')), s.join('\n'));
});

test('yeşil (beyaz liste): bugünkü son bölüm cümlesi büyük harfle yazılsa da katlanmış hâliyle aynıdır', () => {
  const tek = 'Onay, 28 Eylül görüşmesinden sonra gelen özet e-postasına "Onaylıyorum" cevabıyla verilir; pilot bu cevapla başlar.';
  const ham = degis(yukle(), 'e-posta', tek, tek.toLocaleUpperCase('tr'));
  assert.deepEqual(beyazListeSorunu(ham), []);
});

test('kırmızı (5): e-posta 7. satırı güncel gereksinimi söylemezse (ac5de07 hâli) düşer', () => {
  const guncel = ' Panel yetkisinin güncel hâli: Search Console\'da Recla\'nın hesabının "Tam" kullanıcı olarak eklenmesi ("Sahip" yetkisi gerekmez); Bing ayrı yetki istemez; site Bing\'in paneline, onayınızla eklenen doğrulama dosyasıyla kaydedilir.';
  const s = denetle(degis(yukle(), 'e-posta', guncel, ''));
  assert.ok(s.some((x) => x.startsWith('e-posta: "Siz: siteye ortak hesapla erişim') && x.endsWith('0 (beklenen 1)')), s.join('\n'));
});
