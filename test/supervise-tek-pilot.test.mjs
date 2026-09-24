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
  ['index', 'Pilotun kapsamını ve karşılığını 15 dakikada birlikte yürümek için.', 1],  // 1.17
  ['e-posta', 'pilotun kapsamını ve karşılığını 15 dakikada birlikte yürümek içindir.', 1],
  ['next-steps', 'Pilotun kapsamını ve karşılığını 15 dakikada birlikte yürümek için.', 1],
  [null, 'kapsamını ve karşılığını', 3],                                              // 1.17: 0 → 3
  [null, 'karşılığı ve girdiler için son gün', 0],                                     // 1.19: 2 → 0
  ['e-posta', 'Pilotun karşılığı "onaylıyorum" cevabınızla bağlanır.', 1],             // 1.19
  ['next-steps', 'Pilotun karşılığı "onaylıyorum" cevabınızla bağlanır.', 1],
  [null, 'cevabınızla bağlanır', 2],                                                  // 1.19: 0 → 2
  ['e-posta', 'Önerilen sıra: yazılı onayınız ve 15 dakikalık incelemenin saati aynı cevapta, sonra inceleme, sonra erişim ve yetki.', 1],
  [null, 'Tek istek: 15 dakikalık inceleme.', 0],                                     // 1.20 (1): 1 → 0
  ['e-posta', 'Tek istek: yazılı onayınız ve 15 dakikalık incelemenin saati, aynı cevapta.', 1],
  [null, 'madde daha', 0],                                                            // 1.20 (2): 2 → 0
  ['e-posta', 'Kapsam yazıldı: pilotta 10 kalem; sizden 3 girdi.', 1],
  ['working-robots', 'Kapsam yazıldı: pilotta 10 kalem dahil, 4 başlık hariç; sizden 3 girdi.', 1],
  ['e-posta', 'incelemede konuşulur', 0],                                             // 1.20 (3): 2 → 0
  ['next-steps', 'incelemede konuşulur', 0],
  [null, 'Girdiler için son gün, onayınızı isteyen e-postada her girdinin yanında yazılıdır.', 2],  // 1.20 (3): 0 → 2
  [null, 'tabanının üstüne çıkarsa', 0],                                              // 1.18: eski eşik (1/6 yeter)
  ['next-steps', "Bu adım bugün satılmaz. Pilotun ölçütü tutarsa, yani ChatGPT ve Claude'un ikisinde de altı sorunun en az 3'ünde Supervise cevapta sayılırsa konuşulur; tutmazsa kapsam genişlemez.", 1],
];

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
    'Önerilen sıra: yazılı onayınız ve 15 dakikalık incelemenin saati aynı cevapta, sonra inceleme, sonra erişim ve yetki. Pilotun karşılığı "onaylıyorum" cevabınızla bağlanır. Girdiler için son gün, onayınızı isteyen e-postada her girdinin yanında yazılıdır.',
    'Önerilen sıra: 15 dakikalık inceleme, yazılı onayınız, erişim ve yetki. Pilotun karşılığı ve girdiler için son gün incelemede konuşulur ve aynı gün gelen özette yazılı olur.');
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
  const ham = degis(yukle(), 'index', 'Pilotun kapsamını ve karşılığını', 'Kapsamı ve iki çalışma biçimini');
  const s = denetle(ham);
  assert.ok(s.some((x) => x.includes('"çalışma biçim" 1 (beklenen 0)')), s.join('\n'));
  assert.ok(s.some((x) => x.includes('"kapsamını ve karşılığını" 2 (beklenen 3)')), s.join('\n'));
});

test('kırmızı: büyük harfle yazılmış eski söz de düşer (İ ve I katlanır)', () => {
  const ham = degis(yukle(), 'next-steps', 'Pilotun kapsamını ve karşılığını', 'PİLOTUN KAPSAMINI VE İKİ ÇALIŞMA BİÇİMİNİ');
  assert.ok(denetle(ham).some((x) => x.includes('"çalışma biçim" 1 (beklenen 0)')));
});

test('kırmızı: eski "Tek istek" ve "2 madde daha" düşer', () => {
  let ham = degis(yukle(), 'e-posta', 'Tek istek: yazılı onayınız ve 15 dakikalık incelemenin saati, aynı cevapta.', 'Tek istek: 15 dakikalık inceleme.');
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
