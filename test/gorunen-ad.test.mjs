// /robots/kadro görünen ad süzgeci (tools/kur/kur_kadro.py gorunen_ad) · 27 Eyl 2026, #78 öz-denetim 1 C4 + B4/B5.
//
// Neden: görev robotlarının adı ajana verilmiş görev metninin ilk satırından geliyor. fbc740a'da 18 ad iç çalışma talimatı taşıyordu
// ("SALT OKUMA öz-denetimi, ████ §2 satır 12. HİÇBİR DOSYAYI DÜZENLEME VE YENİ DOSYA YAZMA;", "Görev: … Dosyalar: ████"), 9 adda
// kesikten kalan eşsiz tırnak, 3 adda em dash vardı. Kural yalnız GÖRÜNEN ada: kayıt (envanter-son.json) ve sayım aynen kalır.
// Türkçe harf düzeltmesi YAPILMAZ (ASCII yazılmış ad olduğu gibi kalır); tamamı ████ olan ad dokunulmadan kalır.
// Her kural için DÜŞEN örnek (süzgeçsiz hâl kalsa test kırmızı) + dokunulmaması gereken örnek (yanlış pozitif kırmızı).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { k22Eski, k22Yeni } from './_ka22.mjs';

const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const KADRO = readFileSync(path.join(KOK, k22Eski('robots/kadro/index.html')), 'utf8');

// [girdi, beklenen görünen ad]
const DUSEN = [
  ['Görev: Recla’nın YATIRIMCI sayfasını yaz', 'Recla’nın YATIRIMCI sayfasını yaz'],                  // "Görev:" etiketi
  ['GÖREV: aşağıdaki işletme için teklif yaz', 'aşağıdaki işletme için teklif yaz'],
  ['Metni karara bağla. Dosyalar: ████', 'Metni karara bağla.'],                                        // dosya listesi
  ['Metni karara bağla. Dosyalar', 'Metni karara bağla.'],                                              // kesik dosya listesi
  ['Sitede ÖLÇÜM yap. Adımlar: curl ile çek.', 'Sitede ÖLÇÜM yap.'],                                    // adımlar
  ['ÖZ-DENETİM · ████ · Çalışma dizini', 'ÖZ-DENETİM · ████'],                                          // çalışma dizini
  ['SALT OKUMA öz-denetimi, 2. koşu', 'öz-denetimi, 2. koşu'],                                          // salt okuma
  ['ÖZ-DENETİM · 3. TUR. Salt okuma: hiçbir proje dosyasına YAZMA, rapor yalnız cevabında.', 'ÖZ-DENETİM · 3. TUR.'],
  ['Öz-denetim, yalnız OKU ve RAPORLA, hiçbir dosyayı değiştirme. Konu: dört sayfa', 'Öz-denetim, Konu: dört sayfa'],
  ['denetim satır 12. HİÇBİR DOSYAYI DÜZENLEME; cevabın yalnız son mesajında', 'denetim satır 12.'],   // hiçbir … · cevabın yalnız …
  ['bugünkü gerçek " · magician standardı', 'bugünkü gerçek · magician standardı'],                     // eşsiz düz tırnak
  ['iki biçim kalktı” · satır 12', 'iki biçim kalktı · satır 12'],                                     // eşsiz kapanış
  ['“sıkıcı mı · AI üretimi gibi mi', 'sıkıcı mı · AI üretimi gibi mi'],                               // eşsiz açılış
  ["'aylık iş' terimi 'aylık ████ döndü", "'aylık iş' terimi aylık ████ döndü"],                       // eşsiz tek tırnak
  ['SİTE ROBOTU — recla.app canlı denetim', 'SİTE ROBOTU · recla.app canlı denetim'],                  // em dash
  ['ÖZ-DENETİM 4.–10. TUR · dal robots-canli · magician standardı 12. satır. tek koşu, paralel koşu yok.', 'ÖZ-DENETİM 4.–10. TUR · dal robots-canli · magician standardı 12. satır.'],   // koşu biçimi talimatı
  ['PR henüz açılmadı · magician standardı 12. satır. Tek koşu, paralel koşu yok. Depoya ve canlıya', 'PR henüz açılmadı · magician standardı 12. satır.'],                              // yazma yasağı
];
const DOKUNMA = [
  'recla.app canli sitesinde OLCUM yap. Su iki dizgeyi ara ve KAC KEZ gectigini say',   // ASCII-Türkçe: harf düzeltmesi yok
  'kayit robotu',
  '████',
  '████-████-████',
  'müşterinin takip edeceği adımlar',        // "adımlar" iki noktasız: talimat başlığı değil
  'Sunucu ve robot log keşfi (salt okur)',   // "salt okur" robotun tarifi, talimat değil
  'Açık talepleri dosyalardan çıkar',        // "dosyalardan" başlık değil
  "#75'e üretici fişi + 11 sayfa",           // sayı ile harf arası kesme işareti tırnak değil
  "Recla'nın sayfası",
  '“sıkıcı mı” sorusu',                      // eşli tırnak kalır
  'Parti3 P3-05: .js Landing Page atölyesi',
  'Tek koşuluk plan',                        // "tek koşu" talimat değil, ad
];

function suz(adlar) {
  const r = spawnSync('python3', ['-c', 'import sys, json; sys.path.insert(0, "tools/kur"); import kur_kadro as K; '
    + 'print(json.dumps([K.gorunen_ad(a)[0] for a in json.load(sys.stdin)], ensure_ascii=False))'],
  { cwd: KOK, input: JSON.stringify(adlar), encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  return JSON.parse(r.stdout);
}

test('süzgeç: her kuralın düşen örneği süzülür (kırmızı), dokunulmaması gereken ad aynen kalır (yeşil)', () => {
  const cikti = suz([...DUSEN.map((x) => x[0]), ...DOKUNMA]);
  const kacan = DUSEN.filter((x, i) => cikti[i] !== x[1]).map((x, i) => `${x[0]} → ${cikti[DUSEN.indexOf(x)]} (beklenen ${x[1]})`);
  const bozulan = DOKUNMA.filter((x, i) => cikti[DUSEN.length + i] !== x);
  assert.deepEqual(kacan, [], 'süzülmeyen');
  assert.deepEqual(bozulan, [], 'yanlış pozitif');
  // kırmızılar gerçekten kırmızı: süzgeçsiz hâl (girdi = çıktı) her düşen örnekte beklenenden farklı
  assert.ok(DUSEN.every(([a, b]) => a !== b));
});

test('süzgeç: talimat kuyruğu atılınca kesik işareti "(…)" düşer, sıra/toplam kalır', () => {
  const r = spawnSync('python3', ['-c', 'import sys, json; sys.path.insert(0, "tools/kur"); import kur_kadro as K; '
    + 'print(json.dumps([K._robot_ad(a) for a in json.load(sys.stdin)], ensure_ascii=False))'],
  { cwd: KOK, input: JSON.stringify(['ÖZ-DENETİM · ████ · SALT OKUMA; hiçbir dosyayı değiştirme. Çalışma dizini…',
    'recla.app canli sitesinde OLCUM yap…', 'Konuşma okuyucu ████ · 2/7']), encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  assert.deepEqual(JSON.parse(r.stdout), ['ÖZ-DENETİM · ████ robotu', 'recla.app canli sitesinde OLCUM yap (…) robotu', 'Konuşma okuyucu ████ robotu · 2/7']);
});

// Basılı sayfa: görünen robot adlarında talimat parçası · em dash · eşsiz çift tırnak 0; ad yinelenmez.
const katla = (x) => x.replace(/[İIı]/g, 'i').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
const TALIMAT = /salt okuma|hicbir dosya|hicbir proje|gorev:|dosyalar:|adimlar:|calisma dizini|yalniz oku|rapor yalniz|cevabin yalniz|paralel kosu yok|depoya ve canliya/;
function sayfaSorun(s) {
  const ad = [...s.matchAll(/<tr data-r="gorev"><td>([^<]*)/g), ...s.matchAll(/<small>↳ ([^<]*) \(\d+\)<\/small>/g)].map((x) => x[1].replace(/&quot;/g, '"').replace(/&amp;/g, '&'));
  const sorun = [];
  for (const a of ad) {
    if (TALIMAT.test(katla(a))) sorun.push(`talimat: ${a.slice(0, 60)}`);
    if (a.includes('—')) sorun.push(`em dash: ${a.slice(0, 60)}`);
    if ((a.match(/"/g) || []).length % 2 || (a.match(/“/g) || []).length !== (a.match(/”/g) || []).length) sorun.push(`eşsiz tırnak: ${a.slice(0, 60)}`);
  }
  const k = ad.filter((_, i) => i < (s.match(/<tr data-r="gorev">/g) || []).length).map(katla);
  const cift = k.filter((x, i) => k.indexOf(x) !== i);
  if (cift.length) sorun.push(`aynı görünen ad: ${cift[0]}`);
  return { sorun, n: ad.length };
}

test('yeşil: /robots/kadro görünen adlarında talimat · em dash · eşsiz tırnak 0', () => {
  const { sorun, n } = sayfaSorun(KADRO);
  assert.ok(n >= (KADRO.match(/<tr data-r="gorev">/g) || []).length && n > 100, `okunan ad ${n}`);
  assert.deepEqual(sorun, []);
});

test('kırmızı: fbc740a hâli (talimatlı, em dash\'lı, eşsiz tırnaklı ad) sayfaya dönerse durur', () => {
  const s = KADRO.replace('<tr data-r="gorev"><td>', '<tr data-r="gorev"><td>SALT OKUMA öz-denetimi, ████ §2 satır 12. HİÇBİR DOSYAYI DÜZENLEME robotu</td><td>1</td><td>0</td><td>–</td></tr>'
    + '<tr data-r="gorev"><td>SİTE ROBOTU — recla.app canlı denetim robotu</td><td>1</td><td>0</td><td>–</td></tr>'
    + '<tr data-r="gorev"><td>bugünkü gerçek &quot; · magician standardı 12. satır robotu</td><td>1</td><td>0</td><td>–</td></tr><tr data-r="gorev"><td>');
  const { sorun } = sayfaSorun(s);
  for (const on of ['talimat:', 'em dash:', 'eşsiz tırnak:']) assert.ok(sorun.some((x) => x.startsWith(on)), `${on} yakalanmadı: ${sorun.join(' | ')}`);
});
