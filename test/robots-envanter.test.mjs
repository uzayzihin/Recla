// /robots kadro katmanları ↔ tools/kur/envanter-son.json: sayfadaki her kadro sayısı envanterin çıktısıyla birebir.
//
// Neden (25 Eyl 2026, kullanıcı birebir): "robot sayisini yanlis soyluyon sirf benim bildigim 15 tane robot var sen siteye 3
// yazmissin". Eski sayfa "Üç robot, iki üst rol" ve "3 robot" diyordu: "3" hizmet şemasının grup sayısıydı (kur_r.py @@ROBOT@@),
// robot değil. Kural: robot, asistan robot, oturum, sistem, araç ve kaynak alanı sayıları envanter.py'nin ölçümünden basılır;
// elle yazılmış sayı kalmaz. Kırmızı örnekler: eski hâl (3 robot), bir sayının kayması, kayıp günlük bağlantısı, kişi adı ve
// yasak sözcük sızması.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { k22Eski, k22Yeni } from './_ka22.mjs';

const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
// RECLA_SINA_KOK: başka bir basım kökünü (_arsiv/old/robots.html · _arsiv/old/robots/kadro/index.html · tools/kur/envanter-son.json; KA22 yolu k22Eski)
// denetle (test/kadro-saat-kapisi: ölçüm anı 00:06 · 06:36 · 23:56 ile kur_r basımı + kelime katmanı). Yoksa depo kökü.
const VERI = process.env.RECLA_SINA_KOK || KOK;
const SAYFA = readFileSync(path.join(VERI, k22Eski('robots.html')), 'utf8');
// Ad ad listeler (27 Eyl, #78 hız): 1256 robot satırı ve 2071 araç satırı /robots'tan /robots/kadro'ya TAŞINDI (silinmedi). /robots
// sayıları ve öbek özetini taşır + düz bağlantı; satır sayısı = envanter iddiası aynen, bu kez alt sayfada (kur_kadro.KADRO_YOL).
const KADRO = readFileSync(path.join(VERI, k22Eski('robots/kadro/index.html')), 'utf8');
const ENV = JSON.parse(readFileSync(path.join(VERI, 'tools/kur/envanter-son.json'), 'utf8'));
const GUNLUK = ['organizasyon', 'site', 'satis', 'kurulum', 'musteri-bulma'];
const BOLUM = ['kadro', 'robotlar', 'robot-listesi', 'isci-asistan', 'kayitlar', 'sistemler', 'araclar', 'numarali', 'kaynaklar', 'ek'];
// Kadro sırası (kullanıcı 25 Eyl 23:0x-23:2x, birebir): "hiyerarsi de The Reader - The Run Keyboard - Reader Robot - One Key - Reader
// Asistanlari bunlardan once hicbir zaman bir baska robot once gelemez" · The Reader + The Run Keyboard tek robot · "Recla dan
// hemen sonra One Key Robotu gelir bunlarin arasina da hic bir sey giremez" · 6. Robot ve 1-5 araçlardan sonra, kaynak alanlarından önce.
const TEPE_AD = ['The Reader', 'The Run Keyboard', 'Recla; PCS Yazılım', 'One Key'];   // K59 (29 Eyl): unvan yerine tanım · iç unvan katmanı (kur_kelime UNVAN): tepe 2 başlığı 'Recla', çapa açıklamanın başı (tek 'Recla' sayfanın başında da geçer)
const SIRA = ['kadro', 'robotlar', 'robot-listesi', 'isci-asistan', 'sistemler', 'araclar', 'numarali', 'kaynaklar', 'ek'];
const AY = ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'];
const AY_UZUN = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];

const katla = (x) => x.replace(/[İIı]/g, 'i').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const gorunur = (s) => s.replace(/<script[\s>][\s\S]*?<\/script>/g, '').replace(/<style[\s>][\s\S]*?<\/style>/g, '');
const duz = (s) => gorunur(s).replace(/<[^>]+>/g, '').replace(/&amp;/g, '&');
// Robot adının ilk yeri; rakamla başlayan adın önünde rakam olmamalı (kur_kadro._ad_yeri ile aynı kural, V22): ölçüm saati
// "06:36. Robotların" "6. Robot" sayılmaz.
const adYeri = (s, ad) => s.search(new RegExp((/^[0-9]/.test(ad) ? '(?<![0-9])' : '') + ad.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
// Kesme işareti sayfada tek biçim (’): kur_kadro.kesme() (öz-denetim 7-c).
// kur_kadro.tarih / gun / uzun ile aynı biçim (ISO yerel saat → "25 Eyl 13:07" · "25 Eyl" · "25 Eylül 2026 saat 19:22")
const parca = (iso) => iso.match(/^(\d{4})-(\d\d)-(\d\d)T(\d\d):(\d\d)/).slice(1).map(Number);
const tarih = (iso) => { if (!iso) return 'saat kayıtta yok'; const [, a, g, s, d] = parca(iso); return `${g} ${AY[a - 1]} ${String(s).padStart(2, '0')}:${String(d).padStart(2, '0')}`; };
const gun = (iso) => { if (!iso) return 'tarih kayıtta yok'; const [, a, g] = parca(iso); return `${g} ${AY[a - 1]}`; };
const uzun = (iso) => { const [y, a, g, s, d] = parca(iso); return `${g} ${AY_UZUN[a - 1]} ${y} saat ${String(s).padStart(2, '0')}:${String(d).padStart(2, '0')}`; };
const toplam = (oz) => [new Set([...oz.filter((x) => x.kosu).map((x) => x.rol), ...oz.flatMap((x) => x.alt.map((y) => y.rol))]).size,
  oz.reduce((t, x) => t + x.kosu + x.alt.reduce((u, y) => u + y.kosu, 0), 0)];

// Bölüm gövdesi: <section … id="X"> … bir sonraki <section'a kadar (yalnız görünür gövde, betik ve stil dışı)
function bolum(s, id) {
  const g = gorunur(s);
  const i = g.indexOf(`<section class="bolum" id="${id}"`);
  if (i < 0) return null;
  const j = g.indexOf('<section', i + 1);
  return g.slice(i, j < 0 ? g.length : j);
}

// Basılı sayfa basımın sonunda kelime katmanından (kur_kelime IC_TERIM: iç terim → sade Türkçe) geçer; beklenen cümle de aynı tablodan.
const _KT = JSON.parse(execFileSync('python3', ['-c', 'import sys,json;sys.path.insert(0,"tools/kur");import kur_kelime as k;print(json.dumps([k.IC_TERIM,k.IC_TERIM_SAYI.pattern]))'], { cwd: KOK, encoding: 'utf8' }));
const katman = (m) => _KT[0].reduce((t, [e, y]) => t.split(e).join(y), m).replace(new RegExp(_KT[1], 'g'), '$1 yazılı görev');
function denetle(s, v, a = KADRO) {
  const sorun = [];
  const S = v.sayilar;
  const d = duz(s);
  const var_ = (metin, ne) => { metin = katman(metin); if (!d.includes(metin)) sorun.push(`${ne}: "${metin}" sayfada yok`); };
  // 1 · hero sayaçları (görünür <b data-sayac>N</b><span …>etiket</span>)
  for (const [n, etiket] of [[S.robot, 'robot'], [S.asistan_rol, 'asistan robot rolü'], [S.asistan_kosu, 'asistan robot koşusu'], [S.arac_tam, 'araç']]) {
    if (!new RegExp(`<b data-sayac>${n}</b><span><span data-i18n="k\\d+">${etiket}</span>`).test(s)) sorun.push(`hero sayacı: ${n} ${etiket} yok`);
  }
  if (!new RegExp(`<b data-sayac>${S.sistem}</b><span><span data-i18n="k\\d+">sistem · `).test(s)) sorun.push(`hero sayacı: ${S.sistem} sistem yok`);
  // K50 (27 Eyl): tekil robot sayısı + yanında görev koşusu (aynı işin tekrarları tek robot); sayaç ikisini de basar.
  var_(`${S.robot} robot (görev adıyla robotların ${S.gorev_kosu} koşusu yanında), ${S.asistan_rol} rolde ${S.asistan_kosu} asistan robot koşusu, ${S.sistem} sistem ve ${S.arac_tam} araç`, 'hero cümlesi');
  if (!new RegExp(`<b data-sayac>${S.gorev_kosu}</b><span><span data-i18n="k\\d+">görev koşusu</span>`).test(s)) sorun.push(`hero sayacı: ${S.gorev_kosu} görev koşusu yok`);
  // K50 sayım kuralı: /robots'ta TEK paragraf; sayılar envanterden, birleşen satırların toplamı görev adı sayısını verir
  const kural = (gorunur(s).match(/id="sayim-kurali"/g) || []).length;
  if (kural !== 1) sorun.push(`sayım kuralı paragrafı ${kural} (1 olmalı)`);
  if ((v.gorev_robotlari || []).reduce((t, x) => t + (x.birlesen || 1), 0) !== (S.gorev_ad ?? S.gorev_robot)) sorun.push('birleşen satırların toplamı görev adı sayısından sapıyor');
  if (S.robot_ham !== undefined && S.robot_ham !== S.robot + S.gorev_ad - S.gorev_robot) sorun.push(`robot_ham ${S.robot_ham} ≠ robot + görev adı − görev robotu`);
  if (S.gorev_ad !== undefined) var_(`Bu kuralla ${S.gorev_ad} görev adı ${S.gorev_robot} robota indi, koşu sayısı (${S.gorev_kosu}) değişmedi; kural gelmeden önce aynı envanter ${S.robot_ham} robot sayıyordu.`, 'sayım kuralı sayıları');
  // 2 · ölçüm saati (kadro bölümü + sayfa altı)
  var_(`Ölçüm: ${uzun(v.an)}.`, 'ölçüm saati');
  var_(`${uzun(v.an)} envanterinden`, 'sayfa altı ölçüm saati');
  // 3 · kadro: toplam cümlesi, The Reader, Recla
  // K59b (kullanıcı 29 Eyl 02:44 form cevabı "Müşteri sayfasından çıksın"; 20260929-K59-ISIM-METINLERI-KARAR.md K59b): iç imge müşteri sayfasında
  //   "ordu/şef" değil "GEO ekibi/lider robot" (tek prototip ONARIM 2); sayılar yine envanterden
  const [rr, rk] = toplam(v.asistan.reader || []);
  const [ir, ik] = toplam(v.asistan.isci || []);
  var_(`${S.robot} robot (tepede ${S.tepe_robot} · adlı ${S.adli_robot} · GEO ekibi ${S.ordu_robot} · görev adıyla ${S.gorev_robot} · numaralı ${S.numarali_robot}; hem tepede hem adlı robotlarda duran robot bir kez sayılır${S.robot_kurulmadi ? `, kurulmamış ${S.robot_kurulmadi} adlı robot sayıya girmez` : ''}) · ${S.asistan_rol} asistan robot rolünde ${S.asistan_kosu} koşu (Recla’nın ${rk}, işçi oturumlarının ${ik}, başsız robot koşularının ${S.asistan_kosu - rk - ik}) · ${S.sistem} sistem · ${S.arac_tam} araç.`, 'kadro cümlesi');
  // 3a · katman 0'da yalnız The Reader (insan 1) · numaralı robotlar robot sayısına girer, açıklanmamış yer girmez
  var_(`İnsan sayısı ayrıca tutulur: ${S.insan}, yalnız The Reader;`, 'katman 0 sayısı');
  if (S.insan !== 1 || (v.insanlar || []).map((x) => x.id).join() !== 'the-reader') sorun.push(`katman 0: ${JSON.stringify((v.insanlar || []).map((x) => x.id))}`);
  // robot = sayılan liste (adlı + tepede olup adlılarda olmayan + numaralı); aynı kimlik iki kez sayılmaz (Recla = reader-claude)
  const sl = v.sayilan_robot || [];
  if (new Set(sl).size !== sl.length) sorun.push(`sayım: aynı robot iki kez: ${sl.filter((x, i) => sl.indexOf(x) !== i).join(', ')}`);
  if (S.robot !== sl.length || S.robot !== S.adli_robot + S.tepe_robot + (v.numarali || []).length + (v.ordu || []).length + (v.gorev_robotlari || []).length) sorun.push(`robot ${S.robot} ≠ sayılan ${sl.length} / adlı ${S.adli_robot} + tepe ${S.tepe_robot} + numaralı ${(v.numarali || []).length} + ordu ${(v.ordu || []).length} + görev ${(v.gorev_robotlari || []).length}`);
  // 3b · TAM SAYIM (26 Eyl, S10): robotlar ad ad · araçlar ad ad · sistemler sınıf sınıf; satır sayısı JSON listesinin boyu (elle sayı 0).
  // 27 Eyl (#78): ad ad satırlar alt sayfada (a); /robots'ta satır 0, öbek özeti (toplamı = satır sayısı) ve düz bağlantı.
  const rl = bolum(a, 'robot-listesi') || '';
  const ozet = bolum(s, 'robot-listesi') || '';
  const yerinde = (ozet.match(/<tr data-r=/g) || []).length + ((bolum(s, 'araclar') || '').match(/<tr data-a>/g) || []).length;
  if (yerinde) sorun.push(`robots.html: ad ad satırı ${yerinde} (ad listeleri /robots/kadro'da olmalı)`);
  if (!ozet.includes('<a href="/robots/kadro">')) sorun.push('robots.html: robot listesinden /robots/kadro bağlantısı yok');
  if (!(bolum(s, 'araclar') || '').includes('<a href="/robots/kadro#arac-listesi">')) sorun.push('robots.html: araçlardan /robots/kadro#arac-listesi bağlantısı yok');
  const obekToplam = [...ozet.matchAll(/<tr data-o><td>[\s\S]*?<\/td><td>(\d+)<\/td><\/tr>/g)].reduce((t, x) => t + Number(x[1]), 0);
  if (obekToplam !== (v.gorev_robotlari || []).length + (v.ordu || []).length) sorun.push(`robots.html: öbek özeti toplamı ${obekToplam}, envanterde görev ${(v.gorev_robotlari || []).length} + ordu ${(v.ordu || []).length}`);
  if (!duz(a).includes(`${S.gorev_robot} robot görev adıyla:`)) sorun.push('alt sayfa: görev robotu cümlesi yok');
  const gSatir = (rl.match(/<tr data-r="gorev">/g) || []).length, oSatir = (rl.match(/<tr data-r="ordu">/g) || []).length;
  if (gSatir !== (v.gorev_robotlari || []).length || S.gorev_robot !== gSatir) sorun.push(`görev robotu satırı ${gSatir}, envanterde ${(v.gorev_robotlari || []).length} / sayı ${S.gorev_robot}`);
  if (oSatir !== (v.ordu || []).length) sorun.push(`ordu satırı ${oSatir}, envanterde ${(v.ordu || []).length}`);
  var_(`${S.gorev_robot} robot görev adıyla:`, 'görev robotu cümlesi');
  // aynı görev adı iki ayrı robot olmaz (aynı görevin koşusu asistan robotudur)
  const adlar_ = [...rl.matchAll(/<tr data-r="gorev"><td>([^<]+)/g)].map((x) => katla(x[1]));
  const cift = adlar_.filter((x, i) => adlar_.indexOf(x) !== i);
  if (cift.length) sorun.push(`aynı görev adı iki ayrı robot: ${cift.slice(0, 3).join(' | ')}`);
  // görev adında yol, e-posta, adres süzülmüş olmalı
  const yol = adlar_.find((x) => /(^|\s)(\/users\/|\/private\/|~\/|\$\/)|(^|[\s(])(tools|bilinc|robotlar|masters|kur|kayit)\/|[\w.+-]+@[\w-]+\.[a-z]{2,}|https?:\/\//.test(x));
  if (yol) sorun.push(`görev adında süzülmemiş yol/e-posta/adres: ${yol.slice(0, 60)}`);
  const aSatir = (bolum(a, 'arac-listesi') || '').match(/<tr data-a>/g) || [];
  if (aSatir.length !== (v.arac_tam || []).length || S.arac_tam !== aSatir.length + S.arac_gizli) sorun.push(`araç satırı ${aSatir.length} + gizli ${S.arac_gizli}, sayı ${S.arac_tam}`);
  // Öz-denetim 1 C1 (27 Eyl): gizli araç listede satır DEĞİL, yalnız sayı (envanter türünü ve çağrısını tutmaz). Söz ölçülene göre:
  // çağrı toplamı = araç çağrısı adları tablosunun Çağrı sütunu (sayfadan okunur) + listede satırı olmayan adların çağrısı.
  const al = bolum(a, 'arac-listesi') || '';
  const ilkTablo = al.slice(0, al.indexOf('</table>'));
  const listeCagri = [...ilkTablo.matchAll(/<tr data-a><td>[^<]*<\/td><td>(\d+)<\/td>/g)].reduce((t, x) => t + Number(x[1]), 0);
  const cagriCumle = `Toplam ${S.arac_cagrisi} araç çağrısı; araç çağrısı adları tablosunda ad ad ${listeCagri} çağrı var, kalan ${S.arac_cagrisi - listeCagri} çağrı listede satırı olmayan adlarda.`;
  for (const [ad_, g] of [['robots.html', d], ['alt sayfa', duz(a)]]) {
    if (!g.includes(cagriCumle)) sorun.push(`${ad_}: çağrı cümlesi tabloyla tutmuyor (beklenen "${cagriCumle}")`);
    if (/listede ████ olarak durur/.test(g)) sorun.push(`${ad_}: "adı gizli araç listede ████ olarak durur" sözü (listede ████ satırı yok)`);
  }
  if (listeCagri > S.arac_cagrisi || listeCagri !== (v.arac_tam || []).filter((x) => x.tur === 'arac_cagrisi').reduce((t, x) => t + x.cagri, 0)) sorun.push(`araç çağrısı tablosu ${listeCagri}, envanter satırları ve toplam ${S.arac_cagrisi} ile tutmuyor`);
  const sisSatir = (v.sistem_tam || []).reduce((t, x) => t + x.satir.length, 0);
  if (S.sistem !== sisSatir) sorun.push(`sistem ${S.sistem}, sınıf satırları ${sisSatir}`);
  var_(`${S.sistem} sistem, ${(v.sistem_tam || []).length} sınıf:`, 'sistem sınıfları cümlesi');
  // The Run Keyboard beş madde · büyük söz gizli
  const rkb = v.run_keyboard || { tetik: {}, bugun: {} };
  var_(`Enter sayımı, ${gun(v.an)} 00:00–${v.an.slice(11, 16)} arası (envanterin ölçüm anına dek): ${rkb.bugun.tus} tuş → ${rkb.bugun.arac_cagrisi} araç çağrısı.`, 'Enter sayımı');   // canlı (kur_kadro Onarım O10) biçimi
  var_(`Tetik etiketi (son 7 gün): kullanıcı isteği ${rkb.tetik.kullanici} · Recla fişi ${rkb.tetik.sef_fisi} · zamanlayıcı ${rkb.tetik.zamanlayici} ·`, 'tetik etiketi');
  if (/empire|imparatorluk/.test(katla(duz(s)))) sorun.push('büyük söz (empire) sayfada');
  for (const x of v.numarali || []) if (x.katki) var_(`İlk katkısı (${tarih(x.katki)} kaydı):`, `numaralı ${x.id}`);
  const acik = (d.match(/1–5\. Robot · zamanla açıklanacak\. Robot sayısına girmez\./g) || []).length;
  if (acik !== (v.numarali_acik_yer || []).length) sorun.push(`açıklanmamış yer satırı ${acik}, envanterde ${(v.numarali_acik_yer || []).length}`);
  const h = v.reader.hafta;
  var_(`Son ${h.gun} günde: ${h.mesaj} mesaj · ${h.oturum} oturum · ${h.etkin_gun} etkin gün · mesaj gönderdiği ${h.etkin_saat} ayrı saat · ilk ${tarih(h.ilk)} · son ${tarih(h.son)}`, 'The Reader');
  var_(`Tek tuşla başlayan işçi oturumu: ${v.reader.tek_tus} `, 'tek tuş');
  var_(`toplam ${v.reader.toplam.mesaj} mesaj, ${v.reader.toplam.oturum} oturum`, 'The Reader toplamı');
  var_(`${v.reader_robot.sef_oturumu} Recla oturumu (${gun(v.reader_robot.ilk)} tarihinden beri) · ${v.reader_robot.is_akisi} iş akışı · asistan robotları: ${rr} rol, ${rk} koşu`, 'Recla');
  var_(`Recla’nın açtığı işçi oturumu: ${S.isci_oturumu}; onların asistan robotları: ${ir} rol, ${ik} koşu.`, 'işçi oturumları');
  var_(`Recla’nın asistan robotları${rr} rol · ${rk} koşu`, 'asistan robotları başlığı');
  // 4 · rol satırları: "<Rol> · Recla’nın asistan robotu" + "N koşu: B bitti · D durduruldu · S sürüyor · ilk … · son …"
  for (const x of v.asistan.reader || []) {
    if (!x.kosu) continue;
    var_(`${x.kosu} koşu: ${x.bitti} bitti · ${x.durduruldu} durduruldu · ${x.suruyor} sürüyor · ilk ${gun(x.ilk)} · son ${gun(x.son)}`, `rol ${x.rol}`);
    for (const y of x.alt) if (!d.includes(`asistan robotu (`) || !d.includes(`): ${y.kosu} koşu`)) sorun.push(`rol ${x.rol}: alt ${y.rol} ${y.kosu} koşu yok`);
  }
  const rolSatir = (bolum(s, 'kadro') || '').match(/ · Recla’nın asistan robotu</g) || [];
  if (rolSatir.length !== (v.asistan.reader || []).length) sorun.push(`rol satırı ${rolSatir.length}, envanterde ${(v.asistan.reader || []).length}`);
  // 5 · adlı robotlar: satır sayısı, son kayıt · koşu, günlük bağlantısı
  const rb = bolum(s, 'robotlar') || '';
  const satir = (rb.match(/<div class="sistem">/g) || []).length;
  if (satir !== v.robotlar.length) sorun.push(`robot satırı ${satir}, envanterde ${v.robotlar.length}`);
  const dSay = (d) => v.robotlar.filter((r) => r.durum === d).length;
  var_(`${S.adli_robot} adlı robot: ${dSay('calisiyor')} son 7 günde çalıştı · ${dSay('kurulu')} kurulu · ${dSay('kismen')} kısmen${S.robot_kurulmadi ? ` · ${S.robot_kurulmadi} kurulmadı` : '; kurulmamış adlı robot yok'}.`, 'robot sayısı cümlesi');
  if (dSay('calisiyor') + dSay('kurulu') + dSay('kismen') !== S.adli_robot) sorun.push('adlı robot durumlarının toplamı sayıdan sapıyor');
  for (const r of v.robotlar) {
    // İ07 (fiş 20260929-1836): basılı envanterdeki eski birim adı görünen adda yeni adıyla (kur_kadro._BIRIM_TR)
    const BIRIM_TR = { 'şef oturumu': 'lider robot oturumu' };
    const k = r.kosu === null ? 'koşu sayısı kayıtta yok' : `${r.kosu} ${BIRIM_TR[r.birim[0]] || r.birim[0]}`;
    var_(`Son kayıt: ${tarih(r.son)} · ${k}`, `robot ${r.id}`);
    if (r.log && !rb.includes(`href="${r.log}"`)) sorun.push(`robot ${r.id}: ${r.log} bağlantısı yok`);
  }
  // 6 · sistemler, araçlar, kaynak alanları
  if (!d.includes(`${S.sistem_durumlu} sistem: `)) sorun.push(`sistemler: "${S.sistem_durumlu} sistem:" yok`);
  var_(`Dış servislerden kullanılan ${S.arac} araç, ${S.arac_sahip} sahip.`, 'araçlar');
  // B63: kaynak alanı görünür metinde adsız, sırayla numaralı (kampüs adı 0)
  const ad = { 'strategic-marketing': '1. alan', 'ai-automation': '2. alan', 'business-mastery': '3. alan', 'profit-systems': '4. alan' };
  for (const x of v.kaynak_alanlari) if (!s.includes(`<b>${x.kayit}</b><span>${ad[x.id]}</span>`)) sorun.push(`kaynak alanı ${x.id} ${x.kayit} yok`);
  var_(`Toplam ${S.kaynak_kayit} kaynak kaydı`, 'kaynak toplamı');
  // 7 · kayıtlar: canlı hareket + beş günlük, sayfanın başında
  const kb = bolum(s, 'kayitlar') || '';
  if (!kb.includes('href="/robots/hareket"')) sorun.push('kayıtlar: /robots/hareket bağlantısı yok');
  for (const g of GUNLUK) if (!kb.includes(`href="/robots/${g}/log"`)) sorun.push(`kayıtlar: /robots/${g}/log bağlantısı yok`);
  const sira = BOLUM.map((b) => gorunur(s).indexOf(`id="${b}"`));
  if (sira.some((x) => x < 0)) sorun.push(`bölüm eksik: ${BOLUM.filter((b, i) => sira[i] < 0).join(', ')}`);
  if (gorunur(s).indexOf('id="kayitlar"') > gorunur(s).indexOf('id="hareket"')) sorun.push('kayıtlar canlı hareket bölümünden sonra (sayfanın başında olmalı)');
  // 7a · SIRA: bölümler bu sırayla; tepe dört öğe bitişik; tepeden önce başka robot adı yok; ilk anılan ad The Reader; 6. Robot
  // araçlardan sonra, kaynak alanlarından önce; "Her şey GEO Robotu'na hizmet ediyor" amaç cümlesi sayfada 0
  const g = gorunur(s);
  const yer = SIRA.map((b) => g.indexOf(`<section class="bolum" id="${b}"`));
  if (yer.some((x, i) => x < 0 || (i && x < yer[i - 1]))) sorun.push(`sıra: bölümler ${SIRA.join(' · ')} sırasında değil`);
  for (const [a, b] of [['<div class="rol" data-tepe="1">', ''], ['</p></div><div class="rol" data-tepe="2">', 'tepe 1-2'],
    ['</p></div><div class="rol" data-tepe="3">', 'tepe 2-3'], ['</p></div><details class="tik" data-tepe="4">', 'tepe 3-4']]) {
    if (!g.includes(a)) sorun.push(`sıra: ${b || 'tepe 1'} bitişik değil ya da eksik`);
  }
  const govde = g.slice(g.indexOf('<section class="hero"'));
  const tepe4 = govde.indexOf('data-tepe="4"');
  const once = duz(govde.slice(0, tepe4 < 0 ? govde.length : tepe4));
  const adlar = [...(bolum(s, 'robotlar') || '').matchAll(/<div class="sistem"><div class="ad"><span data-i18n="k\d+">([^<]+)<\/span>/g)].map((x) => x[1])
    .filter((x) => !x.startsWith('Recla')).concat(['6. Robot', '1–5. Robot', 'Strategic Marketing', 'AI Automation', 'Business Mastery', 'Profit Systems']);
  const sizan = adlar.filter((x) => adYeri(once, x) >= 0);
  if (sizan.length) sorun.push(`sıra: tepeden önce başka robot ya da kaynak alanı adı: ${sizan.join(', ')}`);
  const ilk = TEPE_AD.map((x) => once.indexOf(x));
  if (ilk.some((x, i) => x < 0 || (i && x < ilk[i - 1]))) sorun.push(`sıra: ilk anılış ${TEPE_AD.join(' · ')} sırasında değil (${ilk.join(',')})`);
  const r6 = adYeri(g, '6. Robot');
  if (!(g.indexOf('id="araclar"') < r6 && r6 < g.indexOf('id="kaynaklar"'))) sorun.push('sıra: 6. Robot araçlardan sonra, kaynak alanlarından önce değil');
  if (/geo robotu.{0,4}na hizmet/.test(katla(duz(g)))) sorun.push('sıra: GEO amaç cümlesi sayfada');
  // 8 · eski elle yazılmış hâl 0: "Üç robot, iki üst rol" · "3 robot" · "Üstteki iki rol" · "üç robot kurar"
  for (const eski of [/Üç robot, iki üst rol/, /Three robots, two roles above/, /Üstteki iki rol/, /Sistemi üç robot kurar/, /Recla’yı kuran üç robot/,
    new RegExp(`<b data-sayac>3</b><span><span data-i18n="k\\d+">robot</span>`)]) {
    if (eski.test(s)) sorun.push(`eski elle yazılmış hâl duruyor: ${eski}`);
  }
  // 9 · sızıntı: yeni bölümlerde unvanlı ad, e-posta, mutlak yol; "ders", "kampüs", para sözcükleri 0 (katlanmış metin)
  const yeni = BOLUM.map((b) => bolum(s, b) || '').join(' ') + ' ' + ['robot-listesi', 'arac-listesi'].map((b) => bolum(a, b) || '').join(' ');
  const yeniDuz = duz(yeni);
  if (/[A-ZÇĞİÖŞÜ][a-zçğıöşü]{2,}\s+(?:Hanım|Hoca|Bey)\b/.test(yeniDuz)) sorun.push(`kişi adı biçimi: ${yeniDuz.match(/[A-ZÇĞİÖŞÜ][a-zçğıöşü]{2,}\s+(?:Hanım|Hoca|Bey)/)[0]}`);
  if (/[\w.+-]+@[\w-]+\.[a-z]{2,}|\/Users\/|\/private\//.test(yeni)) sorun.push('e-posta ya da mutlak yol');
  if (/(?<![\w.])@[A-Za-z0-9_.]{3,}/.test(yeniDuz)) sorun.push(`kullanıcı adı biçimi: ${yeniDuz.match(/(?<![\w.])@[A-Za-z0-9_.]{3,}/)[0]}`);
  const YASAK = /(?<![a-z])ders|kampus|dolar|lira|fiyat|ucret|odeme|abonelik|maliyet|butce|(?<![a-z])(?:price|pricing|fee|cost|payment|subscription)(?![a-z])/;
  // 10 · kesme işareti tek biçim (’): kadro bölümlerinin görünür metninde harf/sayı arası düz kesme 0 (öz-denetim 7-c)
  const duzKesme = yeniDuz.match(/(?<=[\p{L}\p{N}])'(?=\p{L})/gu) || [];
  if (duzKesme.length) sorun.push(`kesme işareti: düz ' ${duzKesme.length} (tek biçim ’)`);
  const y = katla(yeniDuz).match(YASAK);
  if (y) sorun.push(`yeni bölümde yasak sözcük: ${y[0]}`);
  return sorun;
}

test('yeşil: sayfadaki kadro sayıları envanterle birebir', () => {
  assert.deepEqual(denetle(SAYFA, ENV), []);
});

test('yeşil: envanter kapısının sınırları (sayı, kimlik, zaman; açıklama yok)', () => {
  assert.equal(ENV.surum, 1);
  assert.match(ENV.an, /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d$/);
  for (const r of ENV.robotlar) assert.match(r.id, /^[a-z0-9-]+$/, r.id);
  for (const [sahip, oz] of Object.entries(ENV.asistan)) for (const x of oz) assert.match(x.rol, /^[a-z_]+$/, `${sahip}: ${x.rol}`);
  // robot = tanım dosyası olan adlı işçi: her satırın tanım dosyası:satır alanı var
  for (const r of ENV.robotlar) assert.match(r.tanim, /:\d+$/, r.id);
  assert.equal(ENV.sayilar.adli_robot + ENV.sayilar.robot_kurulmadi, ENV.robotlar.length);
  assert.equal(ENV.sayilar.robot, ENV.sayilar.adli_robot + ENV.sayilar.tepe_robot + ENV.numarali.length + ENV.ordu.length + ENV.gorev_robotlari.length);
  assert.equal(ENV.sayilar.robot, ENV.sayilan_robot.length);
  assert.equal(new Set(ENV.sayilan_robot).size, ENV.sayilan_robot.length);
  assert.equal(ENV.sayilan_robot.filter((x) => x === 'reader-claude').length, 1);
  assert.deepEqual(ENV.insanlar.map((x) => x.id), ['the-reader']);
  assert.deepEqual(ENV.katman.slice(0, 5), ['the-reader', 'run-keyboard', 'reader-robot', 'one-key', 'reader-asistan']);
});

test('kırmızı: eski hâl ("3 robot", "Üç robot, iki üst rol") durur', () => {
  const s = SAYFA.replace(new RegExp(`<b data-sayac>${ENV.sayilar.robot}</b><span><span data-i18n="(k\\d+)">robot</span>`), '<b data-sayac>3</b><span><span data-i18n="$1">robot</span>')
    .replace('<span data-i18n="k2">', '<span data-i18n="k2">Üç robot, iki üst rol. ');
  const sorun = denetle(s, ENV);
  assert.ok(sorun.some((x) => x.startsWith('hero sayacı:')), sorun.join('\n'));
  assert.ok(sorun.some((x) => x.startsWith('eski elle yazılmış hâl')), sorun.join('\n'));
});

test('kırmızı: envanter bir sayı kayarsa (robot +1, rol koşusu +1) durur', () => {
  const v = JSON.parse(JSON.stringify(ENV));
  v.sayilar.robot += 1;
  v.asistan.reader[0].kosu += 1;
  const sorun = denetle(SAYFA, v);
  assert.ok(sorun.some((x) => x.startsWith('hero')), sorun.join('\n'));
  assert.ok(sorun.some((x) => x.startsWith(`rol ${v.asistan.reader[0].rol}`)), sorun.join('\n'));
});

test('kırmızı: günlük bağlantısı ya da canlı hareket bağlantısı düşerse durur', () => {
  const s = SAYFA.replace(/href="\/robots\/hareket"/g, 'href="/robots"').replace(/href="\/robots\/satis\/log"/g, 'href="/robots"');
  const sorun = denetle(s, ENV);
  assert.ok(sorun.includes('kayıtlar: /robots/hareket bağlantısı yok'), sorun.join('\n'));
  assert.ok(sorun.includes('kayıtlar: /robots/satis/log bağlantısı yok'), sorun.join('\n'));
});

test('kırmızı: yeni bölüme kişi adı, kullanıcı adı ya da yasak sözcük düşerse durur', () => {
  const i = SAYFA.indexOf('<section class="bolum" id="kadro"');
  const s1 = SAYFA.slice(0, i) + '<section class="bolum" id="kadro"><p>Deneme Hanım mail taslağı</p>' + SAYFA.slice(i + '<section class="bolum" id="kadro"'.length + 1);
  assert.ok(denetle(s1, ENV).some((x) => x.startsWith('kişi adı biçimi')), 'unvanlı ad yakalanmadı');
  const s2 = SAYFA.slice(0, i) + '<section class="bolum" id="kadro"><p>Aylık fiyat 600</p>' + SAYFA.slice(i + '<section class="bolum" id="kadro"'.length + 1);
  assert.ok(denetle(s2, ENV).some((x) => x.startsWith('yeni bölümde yasak sözcük')), 'fiyat sözcüğü yakalanmadı');
  const s3 = SAYFA.slice(0, i) + '<section class="bolum" id="kadro"><p>6. Robot: @deneme_kisi</p>' + SAYFA.slice(i + '<section class="bolum" id="kadro"'.length + 1);
  assert.ok(denetle(s3, ENV).some((x) => x.startsWith('kullanıcı adı biçimi')), '@kullanıcı adı yakalanmadı');
});

test('kırmızı: bir robot The Reader\'ın önüne geçerse durur', () => {
  const i = SAYFA.indexOf('<div class="rol" data-tepe="1">');
  const s = SAYFA.slice(0, i) + '<div class="rol"><h3><span data-i18n="k1">Site robotu</span></h3></div>' + SAYFA.slice(i);
  const sorun = denetle(s, ENV);
  assert.ok(sorun.some((x) => x.startsWith('sıra: tepeden önce başka robot ya da kaynak alanı adı: Site robotu')), sorun.join('\n'));
});

test('kırmızı: tepe kartlarının arasına bir satır girerse durur', () => {
  const s = SAYFA.replace('</p></div><div class="rol" data-tepe="3">', '</p></div><p class="aciklama">ara</p><div class="rol" data-tepe="3">');
  const sorun = denetle(s, ENV);
  assert.ok(sorun.includes('sıra: tepe 2-3 bitişik değil ya da eksik'), sorun.join('\n'));
});

test('kırmızı: 6. Robot araçlardan önce ya da katman 0\'da durursa durur', () => {
  const nb = SAYFA.indexOf('<section class="bolum" id="numarali"');
  const ns = SAYFA.indexOf('<section', nb + 1);
  const bol = SAYFA.slice(nb, ns);
  const s = (SAYFA.slice(0, nb) + SAYFA.slice(ns)).replace('<section class="bolum" id="araclar"', bol + '<section class="bolum" id="araclar"');
  const sorun = denetle(s, ENV);
  assert.ok(sorun.some((x) => x.startsWith('sıra: 6. Robot')), sorun.join('\n'));
  assert.ok(sorun.some((x) => x.startsWith('sıra: bölümler')), sorun.join('\n'));
  const v = JSON.parse(JSON.stringify(ENV));
  v.insanlar.push({ id: 'robot-6' });
  assert.ok(denetle(SAYFA, v).some((x) => x.startsWith('katman 0:')), 'katman 0 yakalanmadı');
});

test('kırmızı: "Her şey GEO Robotu\'na hizmet ediyor" sayfaya yazılırsa durur', () => {
  const s = SAYFA.replace('<section class="bolum" id="numarali">', '<section class="bolum" id="numarali"><p>Her şey GEO Robotu’na hizmet ediyor.</p>');
  assert.ok(denetle(s, ENV).includes('sıra: GEO amaç cümlesi sayfada'));
});

test('kırmızı: hero\'da kaynak alanı adı tepeden önce görünürse durur', () => {
  const s = SAYFA.replace('<section class="hero">', '<section class="hero"><p>Strategic Marketing 191 · AI Automation 320</p>');
  const sorun = denetle(s, ENV);
  assert.ok(sorun.some((x) => x.startsWith('sıra: tepeden önce başka robot ya da kaynak alanı adı: Strategic Marketing, AI Automation')), sorun.join('\n'));
});

test('kırmızı: aynı robot iki kez sayılırsa (Recla hem tepede hem adlı robotlarda) durur', () => {
  const v = JSON.parse(JSON.stringify(ENV));
  v.sayilan_robot.push('reader-claude');
  v.sayilar.robot += 1;
  v.sayilar.tepe_robot += 1;
  const sorun = denetle(SAYFA, v);
  assert.ok(sorun.some((x) => x.startsWith('sayım: aynı robot iki kez: reader-claude')), sorun.join('\n'));
});

test('kırmızı: kadro bölümüne düz kesme işareti dönerse durur', () => {
  const s = SAYFA.replace('Recla’nın asistan robotları', "Recla'nın asistan robotları");
  assert.ok(denetle(s, ENV).some((x) => x.startsWith('kesme işareti:')), 'düz kesme yakalanmadı');
});

// ——— TAM SAYIM kırmızı örnekleri (26 Eyl, S10 fişi): elle yazılmış sayı · aynı görev adı iki robot · görev adında yol · tepe arasına satır
test('kırmızı: robot listesine elle satır eklenirse (sayı JSON’dan saparsa) durur', () => {
  const a = KADRO.replace('<tr data-r="gorev">', '<tr data-r="gorev"><td>Elle eklenen robotu</td><td>1</td><td>–</td></tr><tr data-r="gorev">');
  const sorun = denetle(SAYFA, ENV, a);
  assert.ok(sorun.some((x) => x.startsWith('görev robotu satırı')), sorun.join('\n'));
});

test('kırmızı: aynı görev adı iki ayrı robot satırında durursa durur', () => {
  const m = KADRO.match(/<tr data-r="gorev"><td>[^<]+<\/td><td>\d+<\/td><td>[^<]*<\/td><\/tr>/);
  const a = KADRO.replace(m[0], m[0] + m[0]);
  const v = JSON.parse(JSON.stringify(ENV));
  v.gorev_robotlari.push(v.gorev_robotlari[0]); v.sayilar.gorev_robot += 1; v.sayilar.robot += 1; v.sayilan_robot.push('gorev:9999');
  assert.ok(denetle(SAYFA, v, a).some((x) => x.startsWith('aynı görev adı iki ayrı robot')), 'çift ad yakalanmadı');
});

test('kırmızı: görev adında yol süzülmeden basılırsa durur', () => {
  const a = KADRO.replace(/(<tr data-r="gorev"><td>)[^<]+/, '$1tools/kur/gizli.py düzelt robotu');
  assert.ok(denetle(SAYFA, ENV, a).some((x) => x.startsWith('görev adında süzülmemiş')), 'yol yakalanmadı');
});

// ——— AD AD LİSTELERİN YERİ (27 Eyl, #78 hız): liste /robots'tan /robots/kadro'ya taşındı; sayı iddiası gevşemedi, yeri değişti ————————
test('yeşil: ad ad listeler /robots/kadro’da, /robots’ta öbek özeti ve düz bağlantı', () => {
  assert.equal((KADRO.match(/<tr data-r="gorev">/g) || []).length, ENV.gorev_robotlari.length);
  assert.equal((KADRO.match(/<tr data-a>/g) || []).length, ENV.arac_tam.length);
  assert.equal((gorunur(SAYFA).match(/<tr data-r=|<tr data-a>/g) || []).length, 0);
  assert.equal((KADRO.match(/<h1/g) || []).length, 1);
  assert.match(KADRO, /<link rel="canonical" href="https:\/\/recla\.app\/robots\/kadro">/);
  assert.match(KADRO, /<meta name="robots" content="index,follow">/);
});

test('kırmızı: eski hâl (ad ad listeler /robots’ta, alt sayfa yok) durur', () => {
  const tam = bolum(KADRO, 'robot-listesi');
  const s = SAYFA.replace(bolum(SAYFA, 'robot-listesi'), tam).replaceAll('href="/robots/kadro', 'href="/robots');
  const sorun = denetle(s, ENV, '');
  assert.ok(sorun.some((x) => x.startsWith('robots.html: ad ad satırı')), sorun.join('\n'));
  assert.ok(sorun.includes('robots.html: robot listesinden /robots/kadro bağlantısı yok'), sorun.join('\n'));
  assert.ok(sorun.includes('robots.html: araçlardan /robots/kadro#arac-listesi bağlantısı yok'), sorun.join('\n'));
  assert.ok(sorun.some((x) => x.startsWith('görev robotu satırı 0')), sorun.join('\n'));
  assert.ok(sorun.some((x) => x.startsWith('araç satırı 0')), sorun.join('\n'));
  assert.ok(sorun.includes('alt sayfa: görev robotu cümlesi yok'), sorun.join('\n'));
});

test('kırmızı: /robots’taki öbek özeti tam listeden saparsa durur', () => {
  const s = SAYFA.replace(/(<tr data-o><td>[\s\S]*?<\/td><td>)(\d+)(<\/td><\/tr>)/, (_, x, n, y) => `${x}${Number(n) + 1}${y}`);
  assert.ok(denetle(s, ENV).some((x) => x.startsWith('robots.html: öbek özeti toplamı')), 'öbek özeti kayması yakalanmadı');
});

test('kırmızı: fbc740a sözü ("adı gizli araç listede ████ olarak durur") ya da tablo ile tutmayan çağrı toplamı durur', () => {
  const s = SAYFA.replace('listede satırı yok, yalnız bu sayıya girer.', 'listede ████ olarak durur, sayıya girer.');
  assert.ok(denetle(s, ENV).some((x) => x.startsWith('robots.html: "adı gizli araç')), 'eski söz yakalanmadı');
  const a = KADRO.replace(/(<tr data-a><td>Bash<\/td><td>)(\d+)/, (_, x, n) => `${x}${Number(n) - 1}`);
  assert.notEqual(a, KADRO, 'Bash satırı bulunamadı');
  assert.ok(denetle(SAYFA, ENV, a).some((x) => x.startsWith('alt sayfa: çağrı cümlesi tabloyla tutmuyor')), 'çağrı kayması yakalanmadı');
});

test('kırmızı: alt sayfadan araç satırı düşerse durur', () => {
  const a = KADRO.replace(/<tr data-a><td>[^<]*<\/td><td>\d+<\/td><\/tr>/, '');
  assert.ok(denetle(SAYFA, ENV, a).some((x) => x.startsWith('araç satırı')), 'araç satırı kaybı yakalanmadı');
});

test('kırmızı: tepe 1 ile tepe 2 arasına satır girerse durur', () => {
  const s = SAYFA.replace('</p></div><div class="rol" data-tepe="2">', '</p></div><p>ara</p><div class="rol" data-tepe="2">');
  assert.ok(denetle(s, ENV).includes('sıra: tepe 1-2 bitişik değil ya da eksik'), 'tepe arası satır yakalanmadı');
});

test('kırmızı: büyük söz (empire) sayfaya düşerse durur', () => {
  const s = SAYFA.replace('<section class="bolum" id="ek">', '<section class="bolum" id="ek"><p>built an empire</p>');
  assert.ok(denetle(s, ENV).includes('büyük söz (empire) sayfada'));
});

// Sözlükteki düz kesme (denetçi 20260926-195327-pr73: EN'de hizmet bölümleri ve rol dökümü 31 yerde düz ' taşıyordu, görünür
// metin taramasına görünmüyordu: dizgeler data-i18n ile JS'ten basılıyor). Tek istisna kilitli ipucu cümlesi (ipucu.py IZ_NASIL_*).
const IPUCU = readFileSync(path.join(KOK, k22Eski('tools/kur/ipucu.py')), 'utf8');
const IZ_NASIL = ['IZ_NASIL_TR', 'IZ_NASIL_EN'].map((ad) => {
  const m = IPUCU.match(new RegExp(`^${ad} = "([^"]*)" % (IPUCU_\\w+)`, 'm'));
  const ip = IPUCU.match(new RegExp(`^${m[2]} = "([^"]*)"`, 'm'));
  return m[1].replace('%s', ip[1]);
});
function sozlukKesme(s) {
  const satir = s.split('\n').find((x) => x.includes('var TR='));
  const bul = [];
  for (const [, k, v] of satir.matchAll(/"(k\d+)": "((?:[^"\\]|\\.)*)"/g)) {
    let d = v;
    for (const c of IZ_NASIL) d = d.split(c).join('');
    for (const x of d.matchAll(/(?<=[\p{L}\p{N}])'(?=\p{L})|(?<=[sS])'(?=[\s,.;:)])/gu)) bul.push(`${k}: …${d.slice(Math.max(0, x.index - 15), x.index + 8)}…`);
  }
  return bul;
}

test('yeşil: TR/EN sözlükte düz kesme yalnız kilitli ipucu cümlesinde', () => {
  assert.ok(IZ_NASIL.every((c) => SAYFA.includes(c)), 'ipucu cümlesi sayfada birebir değil');
  assert.deepEqual(sozlukKesme(SAYFA), []);
});

test('kırmızı: sözlüğe düz kesme dönerse durur ("This section’s" → "This section\'s")', () => {
  const s = SAYFA.replace('This section’s', "This section's");
  assert.notEqual(s, SAYFA, 'örnek dizge sayfada yok');
  assert.equal(sozlukKesme(s).length, 1);
});
