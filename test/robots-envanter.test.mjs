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
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SAYFA = readFileSync(path.join(KOK, 'robots.html'), 'utf8');
const ENV = JSON.parse(readFileSync(path.join(KOK, 'tools/kur/envanter-son.json'), 'utf8'));
const GUNLUK = ['organizasyon', 'site', 'satis', 'kurulum', 'musteri-bulma'];
const BOLUM = ['kayitlar', 'kadro', 'robotlar', 'sistemler', 'araclar', 'kaynaklar'];
const AY = ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'];
const AY_UZUN = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];

const gorunur = (s) => s.replace(/<script[\s>][\s\S]*?<\/script>/g, '').replace(/<style[\s>][\s\S]*?<\/style>/g, '');
const duz = (s) => gorunur(s).replace(/<[^>]+>/g, '').replace(/&amp;/g, '&');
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

function denetle(s, v) {
  const sorun = [];
  const S = v.sayilar;
  const d = duz(s);
  const var_ = (metin, ne) => { if (!d.includes(metin)) sorun.push(`${ne}: "${metin}" sayfada yok`); };
  // 1 · hero sayaçları (görünür <b data-sayac>N</b><span …>etiket</span>)
  for (const [n, etiket] of [[S.robot, 'robot'], [S.asistan_rol, 'asistan robot rolü'], [S.asistan_kosu, 'asistan robot koşusu']]) {
    if (!new RegExp(`<b data-sayac>${n}</b><span><span data-i18n="k\\d+">${etiket}</span>`).test(s)) sorun.push(`hero sayacı: ${n} ${etiket} yok`);
  }
  if (!new RegExp(`<b data-sayac>${S.sistem}</b><span><span data-i18n="k\\d+">sistem · `).test(s)) sorun.push(`hero sayacı: ${S.sistem} sistem yok`);
  var_(`${S.robot} robot, ${S.asistan_rol} rolde ${S.asistan_kosu} asistan robot koşusu ve ${S.sistem} sistem`, 'hero cümlesi');
  // 2 · ölçüm saati (kadro bölümü + sayfa altı)
  var_(`Ölçüm: ${uzun(v.an)}.`, 'ölçüm saati');
  var_(`${uzun(v.an)} envanterinden`, 'sayfa altı ölçüm saati');
  // 3 · kadro: toplam cümlesi, The Reader, Reader Robot
  const [rr, rk] = toplam(v.asistan.reader || []);
  const [ir, ik] = toplam(v.asistan.isci || []);
  var_(`${S.insan} insan · ${S.robot} robot · ${S.asistan_rol} asistan robot rolünde ${S.asistan_kosu} koşu (Reader'ın ${rk}, işçi oturumlarının ${ik}, başsız robot koşularının ${S.asistan_kosu - rk - ik}) · ${S.sistem} sistem · ${S.arac_sahip} sahibin ${S.arac} aracı.`, 'kadro cümlesi');
  // 3a · katman 0: bilinen insan üyeler (The Reader + adlandırılanlar) · açıklanmamış yer sayıya girmez
  var_(`İnsanlar: ${S.insan} bilinen üye.`, 'katman 0 sayısı');
  if (S.insan !== (v.insanlar || []).length) sorun.push(`insan sayısı ${S.insan}, üye listesi ${(v.insanlar || []).length}`);
  for (const x of v.insanlar || []) if (x.katki) var_(`İlk katkısı (${tarih(x.katki)} kaydı):`, `insan ${x.id}`);
  const acik = (d.match(/1–5\. Robot · zamanla açıklanacak\. Bilinen üye sayısına girmez\./g) || []).length;
  if (acik !== (v.insan_acik_yer || []).length) sorun.push(`açıklanmamış yer satırı ${acik}, envanterde ${(v.insan_acik_yer || []).length}`);
  const h = v.reader.hafta;
  var_(`Son ${h.gun} günde: ${h.mesaj} mesaj · ${h.oturum} oturum · ${h.etkin_gun} etkin gün · mesaj gönderdiği ${h.etkin_saat} ayrı saat · ilk ${tarih(h.ilk)} · son ${tarih(h.son)}`, 'The Reader');
  var_(`Tek tuşla başlayan işçi oturumu: ${v.reader.tek_tus} `, 'tek tuş');
  var_(`toplam ${v.reader.toplam.mesaj} mesaj, ${v.reader.toplam.oturum} oturum`, 'The Reader toplamı');
  var_(`${v.reader_robot.sef_oturumu} şef oturumu (${gun(v.reader_robot.ilk)} tarihinden beri) · ${v.reader_robot.is_akisi} iş akışı · asistan robotları: ${rr} rol, ${rk} koşu`, 'Reader Robot');
  var_(`Reader'ın açtığı işçi oturumu: ${S.isci_oturumu}; onların asistan robotları: ${ir} rol, ${ik} koşu.`, 'işçi oturumları');
  var_(`Reader'ın asistan robotları${rr} rol · ${rk} koşu`, 'asistan robotları başlığı');
  // 4 · rol satırları: "<Rol> · Reader'ın asistan robotu" + "N koşu: B bitti · D durduruldu · S sürüyor · ilk … · son …"
  for (const x of v.asistan.reader || []) {
    if (!x.kosu) continue;
    var_(`${x.kosu} koşu: ${x.bitti} bitti · ${x.durduruldu} durduruldu · ${x.suruyor} sürüyor · ilk ${gun(x.ilk)} · son ${gun(x.son)}`, `rol ${x.rol}`);
    for (const y of x.alt) if (!d.includes(`asistan robotu (`) || !d.includes(`): ${y.kosu} koşu`)) sorun.push(`rol ${x.rol}: alt ${y.rol} ${y.kosu} koşu yok`);
  }
  const rolSatir = (bolum(s, 'kadro') || '').match(/ · Reader'ın asistan robotu</g) || [];
  if (rolSatir.length !== (v.asistan.reader || []).length) sorun.push(`rol satırı ${rolSatir.length}, envanterde ${(v.asistan.reader || []).length}`);
  // 5 · adlı robotlar: satır sayısı, son kayıt · koşu, günlük bağlantısı
  const rb = bolum(s, 'robotlar') || '';
  const satir = (rb.match(/<div class="sistem">/g) || []).length;
  if (satir !== v.robotlar.length) sorun.push(`robot satırı ${satir}, envanterde ${v.robotlar.length}`);
  var_(`${S.robot} robot kurulu ya da kısmen kurulu, ${S.robot_kurulmadi} robot kurulmadı.`, 'robot sayısı cümlesi');
  for (const r of v.robotlar) {
    const k = r.kosu === null ? 'koşu sayısı kayıtta yok' : `${r.kosu} ${r.birim[0]}`;
    var_(`Son kayıt: ${tarih(r.son)} · ${k}`, `robot ${r.id}`);
    if (r.log && !rb.includes(`href="${r.log}"`)) sorun.push(`robot ${r.id}: ${r.log} bağlantısı yok`);
  }
  // 6 · sistemler, araçlar, kaynak alanları
  if (!d.includes(`${S.sistem} sistem: `)) sorun.push(`sistemler: "${S.sistem} sistem:" yok`);
  var_(`Kadronun kullandığı ${S.arac} araç, ${S.arac_sahip} sahip.`, 'araçlar');
  const ad = { 'strategic-marketing': 'Strategic Marketing', 'ai-automation': 'AI Automation', 'business-mastery': 'Business Mastery', 'profit-systems': 'Profit Systems' };
  for (const x of v.kaynak_alanlari) if (!s.includes(`<b>${x.kayit}</b><span>${ad[x.id]}</span>`)) sorun.push(`kaynak alanı ${x.id} ${x.kayit} yok`);
  var_(`Toplam ${S.kaynak_kayit} kaynak kaydı`, 'kaynak toplamı');
  // 7 · kayıtlar: canlı hareket + beş günlük, sayfanın başında
  const kb = bolum(s, 'kayitlar') || '';
  if (!kb.includes('href="/robots/hareket"')) sorun.push('kayıtlar: /robots/hareket bağlantısı yok');
  for (const g of GUNLUK) if (!kb.includes(`href="/robots/${g}/log"`)) sorun.push(`kayıtlar: /robots/${g}/log bağlantısı yok`);
  const sira = BOLUM.map((b) => gorunur(s).indexOf(`id="${b}"`));
  if (sira.some((x) => x < 0)) sorun.push(`bölüm eksik: ${BOLUM.filter((b, i) => sira[i] < 0).join(', ')}`);
  if (gorunur(s).indexOf('id="kayitlar"') > gorunur(s).indexOf('id="hareket"')) sorun.push('kayıtlar canlı hareket bölümünden sonra (sayfanın başında olmalı)');
  // 8 · eski elle yazılmış hâl 0: "Üç robot, iki üst rol" · "3 robot" · "Üstteki iki rol" · "üç robot kurar"
  for (const eski of [/Üç robot, iki üst rol/, /Three robots, two roles above/, /Üstteki iki rol/, /Sistemi üç robot kurar/, /Recla’yı kuran üç robot/,
    new RegExp(`<b data-sayac>3</b><span><span data-i18n="k\\d+">robot</span>`)]) {
    if (eski.test(s)) sorun.push(`eski elle yazılmış hâl duruyor: ${eski}`);
  }
  // 9 · sızıntı: yeni bölümlerde unvanlı ad, e-posta, mutlak yol; "ders", "kampüs", para sözcükleri 0 (katlanmış metin)
  const yeni = BOLUM.map((b) => bolum(s, b) || '').join(' ');
  const yeniDuz = duz(yeni);
  if (/[A-ZÇĞİÖŞÜ][a-zçğıöşü]{2,}\s+(?:Hanım|Hoca|Bey)\b/.test(yeniDuz)) sorun.push(`kişi adı biçimi: ${yeniDuz.match(/[A-ZÇĞİÖŞÜ][a-zçğıöşü]{2,}\s+(?:Hanım|Hoca|Bey)/)[0]}`);
  if (/[\w.+-]+@[\w-]+\.[a-z]{2,}|\/Users\/|\/private\//.test(yeni)) sorun.push('e-posta ya da mutlak yol');
  if (/(?<![\w.])@[A-Za-z0-9_.]{3,}/.test(yeniDuz)) sorun.push(`kullanıcı adı biçimi: ${yeniDuz.match(/(?<![\w.])@[A-Za-z0-9_.]{3,}/)[0]}`);
  const katla = (x) => x.replace(/[İIı]/g, 'i').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const YASAK = /(?<![a-z])ders|kampus|dolar|lira|fiyat|ucret|odeme|abonelik|maliyet|butce|(?<![a-z])(?:price|pricing|fee|cost|payment|subscription)(?![a-z])/;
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
  assert.equal(ENV.sayilar.robot + ENV.sayilar.robot_kurulmadi, ENV.robotlar.length);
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
