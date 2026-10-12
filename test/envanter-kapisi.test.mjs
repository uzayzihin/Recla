// =============================================================================
// Envanter kapısı · 4 Eki 2026 (fiş Bilinc/orkestra/fisler/uretilen/20261004-2222-envanter-kap-s-sitedeki-robot.md;
// SONUC Bilinc/orkestra/plan-anlik/20261004-ENVANTER-KAPISI-SONUC.md). Şef kararı K1 (plan-anlik/20261004-TEK-PROTOTIP-
// KARARLAR-sef.md:11): "Sayılar elle yazılmaz, envanterden basılır". Kullanıcı 25 Eyl: robot/ajan/sistem sayısı elle yazılmaz.
//
// Neden: canlı prototipte aynı sayı iki sayfada farklıydı (B30 · B31 · A39): /robots "1397 robot … 500 sistem ve 3128 araç"
// (30 Eyl envanteri) ile aynı ekrandaki gömülü kopya "22 adlı robot, 16 çalışıyor, 309 sistem, 2.071 araç" (27 Eyl envanteri,
// prototip/beyin-katman.js V.envanter). main'de ise elle tutulan KAYITLI_SKILL = 16 sabiti diskteki 19 beceriyle tutmadığı
// için hem site basımı hem envanter.py duruyordu (kur_ortak olcum() KAPI 2).
//
// Kural (dört kapı, hepsi tek kaynağa: tools/kur/envanter-son.json):
//   1 · Sayfadaki her kadro sayısı (robot · adlı robot · çalışan · görev robotu · görev koşusu · asistan rol/koşu · sistem ·
//       araç · kurulu sistem) envanterin sayısıyla birebir. Aynı ölçü iki sayfada iki değer olamaz (ikisi de envantere eşit).
//   2 · Her ölçünün kalıbı sitede en az bir kez bulunur: sayfa yeniden yazılır da kalıp tutmazsa kapı sessizce geçmez.
//   3 · Sayfaya gömülü envanter kopyası (prototip/*.js içindeki "envanter":{…}) varsa envanterle aynı: bayat kopya kalmaz.
//   4 · Üreticide sayı sabiti yok: tools/kur/*.py içinde KAYITLI_SKILL (ve öteki kadro sayıları) elle bir sayıya atanmaz.
// "Kurulu sistem" = envanterin skill satırlarından durumu "kurulu" olanlar (envanter.py ile kur_ortak.skill_envanteri() aynı
// kural: Robotlar/*/skills/*/SKILL.md eksi BEKLEYEN_SKILL). Envanter yeniden ölçülürse (envanter.py --yaz) sayfalar aynı
// değişiklikte yeniden basılmalı; yoksa bu kapı KALIR.
//   node --test test/envanter-kapisi.test.mjs
// =============================================================================
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import os from 'node:os';
import { k22Eski, k22Yeni } from './_ka22.mjs';

const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const oku = (f) => readFileSync(path.join(KOK, k22Eski(f)), 'utf8');
export const ENV = JSON.parse(oku('tools/kur/envanter-son.json'));

// Taranan dosyalar: yayına çıkan bütün .html ve sayfalara gömülen prototip betikleri. Araç, test ve belge klasörleri dışarıda.
const DISARI = new Set(['test', 'tools', 'docs', 'infra', 'n8n', 'node_modules', '.git', '.github', '.vercel', 'api', 'supabase']);
function dosyalar(dizin = '') {
  const out = [];
  for (const ad of readdirSync(path.join(KOK, k22Eski(dizin)))) {
    const rel = dizin ? `${dizin}/${ad}` : ad;
    if (!dizin && (DISARI.has(ad) || ad.startsWith('design_') || ad.startsWith('.'))) continue;
    const st = statSync(path.join(KOK, k22Eski(rel)));
    if (st.isDirectory()) out.push(...dosyalar(rel));
    else if (ad.endsWith('.html') || (rel.startsWith('prototip/') && ad.endsWith('.js'))) out.push(rel);
  }
  return out.sort();
}

// Düz metin: etiketler düşer, sözlük JSON'undaki kaçışlı tırnak çözülür (EN metin sözlükte durur), boşluk tekleşir.
export const duz = (s) => s.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/\\"/g, '"').replace(/<[^>]+>/g, ' ').replace(/&#x27;|&#39;/g, "'").replace(/&quot;/g, '"')
  .replace(/&amp;/g, '&').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ');

export function beklenen(env) {
  const s = env.sayilar;
  const skill = (env.sistem_tam || []).find((x) => x.sinif === 'skill');
  return {
    robot: s.robot, adli_robot: s.adli_robot, robot_calisiyor: s.robot_calisiyor, gorev_robot: s.gorev_robot,
    gorev_kosu: s.gorev_kosu, asistan_rol: s.asistan_rol, asistan_kosu: s.asistan_kosu, sistem: s.sistem, arac_tam: s.arac_tam,
    tepe_robot: s.tepe_robot, ordu_robot: s.ordu_robot, numarali_robot: s.numarali_robot,
    kurulu: skill ? skill.satir.filter((x) => x.durum === 'kurulu').length : null,
    kaynak_kayit: s.kaynak_kayit,
    odeyen: ((env.ek || []).find((e) => e.id === 'musteri')?.parca || []).find((q) => q.id === 'odeyen')?.sayi ?? null,
    kart_suren: (env.kaynak_alanlari || []).filter((x) => !['strategic-marketing', 'ai-automation'].includes(x.id)).reduce((t, x) => t + x.kayit, 0),
    ...kart(env),
  };
}

// Bitmiş külliyat (kullanıcı tanımı 22 Eyl: adla; sayı envanterin kaynak_alanlari kaydından) ve kaldırılmış kart (diskteki kartın üst
// bölümünde "> … yayından kaldırılmış" alıntı satırı; tools/kur/disk_sayim.py'den bağımsız yeniden yazıldı). 4 Eki #138, şef:
// "KAYITLI_KART / KALDIRILMIS: evet, diskten türetilsin".
export const KART_BITMIS = ['strategic-marketing', 'ai-automation'];
const OLCUM = process.env.RECLA_OLCUM_KOK || path.join(os.homedir(), 'Documents', '$');
export function kaldirilmis(kok = OLCUM) {
  let n = 0;
  for (const alan of KART_BITMIS) {
    const d = path.join(kok, 'Bilinc', 'kartlar', alan);
    if (!existsSync(d)) return null;
    for (const f of readdirSync(d).filter((x) => x.endsWith('.md'))) {
      const ust = readFileSync(path.join(d, f), 'utf8').split('\n').slice(0, 8).join('\n');
      if (/^>\s.*yayından kaldırılmış/m.test(ust)) n += 1;
    }
  }
  return n;
}
function kart(env) {
  const a = Object.fromEntries((env.kaynak_alanlari || []).map((x) => [x.id, x.kayit]));
  if (!KART_BITMIS.every((k) => Number.isInteger(a[k]))) return { kart_bitmis: null, kart_sm: null, kart_aa: null, icerikli: null, kaldirilmis: null };
  const top = KART_BITMIS.reduce((t, k) => t + a[k], 0), kal = kaldirilmis();
  return { kart_bitmis: top, kart_sm: a['strategic-marketing'], kart_aa: a['ai-automation'], kaldirilmis: kal, icerikli: kal == null ? null : top - kal };
}

// Ölçü → kalıplar (TR ve EN). Her kalıbın İLK yakalama grubu ölçünün sayısıdır. Kalıplar basılı sayfalardan alındı (4 Eki, main
// e4ec8c80): bir kalıbın neyi saydığı yanındaki kelimeyle sabit (ör. "1367 robot görev adıyla" görev robotu, "1397 robot (" toplam).
const N = '(?<![\\d.])(\\d{1,3}(?:\\.\\d{3})+|\\d+)';   // önünde rakam yok: "686"nın içinden "86" okunmaz
const K = (s) => new RegExp(s.replace(/N/g, N), 'g');
export const OLCU = {
  robot: [K('N robot \\((?:görev adıyla|tepede)'), K('N robot N görev koşusu'), K('N robotluk'), K('N robots \\((?:with the|2 at the top)'),
    K('A crew of N robots')],
  adli_robot: [K('N adlı robot: '), K('adlı N · ordu'), K('N adlı robot kurar'), K('N named robots(?: build|: )'), K('· N named ·')],
  robot_calisiyor: [K('adlı robot: N son 7 günde çalıştı')],
  gorev_robot: [K('N robot görev adıyla'), K('görev adı N robota indi'), K('görev adıyla N · numaralı'), K('N robots named by their task'),
    K('N named by their task'), K('come down to N robots')],
  gorev_kosu: [K('görev adıyla robotların N koşusu'), K('robot N görev koşusu'), K('N görev koşusu ayrı'), K('with the N runs of the task'),
    K('N task runs counted separately'), K('robota indi, koşu sayısı \\(N\\)'), K('the run count \\(N\\)')],
  asistan_rol: [K('N rolde N asistan robot koşusu'), K('N asistan robot rolü'), K('N asistan robot rolünde'), K('assistant robot runs in N roles'),
    K('runs in N assistant robot roles')],
  asistan_kosu: [K('rolde N asistan robot koşusu'), K('rolü N asistan robot koşusu'), K('asistan robot rolünde N koşu'), K('N assistant robot runs in N roles'),
    K('N runs in N assistant robot roles')],
  sistem: [K('N sistem ve N araç'), K('N sistem · N[’\']sı kurulu'), K('· N sistem · N araç'), K('Sistemler N sistem, N sınıf'),
    K('N systems and N tools'), K('N systems · N tools'), K('N systems in N classes')],
  arac_tam: [K('sistem ve N araç'), K('kurulu hizmet N araç'), K('sistem · N araç\\.'), K('N araç: dökümdeki'), K('systems and N tools'),
    K('systems · N tools'), K('N tools: N tool call')],
  tepe_robot: [K('tepede N · adlı'), K('N at the top ·')],
  ordu_robot: [K('ordu N · görev adıyla'), K('N in the army ·'), K('GEO ekibi N · görev adıyla')],   // tek-son: iç dil 'ordu' → 'GEO ekibi' (kur_r)
  numarali_robot: [K('· numaralı N\\)'), K('· N numbered;')],
  kart_bitmis: [K('(?<!Toplam )N kaynak kaydı(?! \\(kart\\))'), K('N source records(?! in total| \\(cards\\))'), K('müfredatındaki N kaydın'), K('all N records in the two fields'),
    K('alanın N kayıtlık müfredatından'), K('fields’ N-record curriculum'), K('N kayıt: iki alanın müfredatı')],
  kaynak_kayit: [K('Toplam N kaynak kaydı'), K('N kaynak kaydı \\(kart\\)'), K('N source records in total'), K('N source records \\(cards\\)')],
  kart_sm: [K('Strategic Marketing N ·'), K('müfredat N Strategic Marketing'), K('iki alanın müfredatı: N \\+')],   // tek-son B63: görünür kampüs adı 0
  kart_aa: [K('· AI Automation N\\b'), K('N AI Automation N Business'), K('iki alanın müfredatı: \\d+ \\+ N')],
  icerikli: [K("N'i içerikli"), K('N have content')],
  kaldirilmis: [K("N'ü sonradan kaldırılmış"), K('N are records removed')],
  kurulu: [K('N[’\']sı kurulu hizmet'), K('N installed services'), K("N sistem Recla'nın kendi içinde kurulu"), K('Kurulu N sistemin'),
    K('N systems running inside Recla'), K('proof for the N installed systems'), K('Üç adım N kurulu sistem'),
    K('kanıtım var: N kurulu sistem'), K('kendi içinde N sistem kurulu')],
};
const sayi = (x) => Number(String(x).replace(/\./g, ''));

// Bir dosya kümesindeki bütün kadro sayılarını okur: { ölçü: [{dosya, deger, kalip}] }.
export function oku_sayilar(icerik) {
  const bulunan = Object.fromEntries(Object.keys(OLCU).map((k) => [k, []]));
  for (const [dosya, ham] of Object.entries(icerik)) {
    if (!dosya.endsWith('.html')) continue;
    const t = duz(ham);
    for (const [olcu, kaliplar] of Object.entries(OLCU)) {
      for (const k of kaliplar) for (const m of t.matchAll(k)) bulunan[olcu].push({ dosya, deger: sayi(m[1]), kalip: k.source });
    }
  }
  return bulunan;
}

// KAPI 1 + 2: her sayı envanterle birebir; her ölçü sitede en az bir kez okunur.
export function sayi_sorunlari(icerik, env) {
  const b = beklenen(env), bulunan = oku_sayilar(icerik), sorun = [];
  for (const [olcu, liste] of Object.entries(bulunan)) {
    if (b[olcu] == null) { sorun.push(`envanter: ${olcu} okunamadı`); continue; }
    if (!liste.length) sorun.push(`${olcu}: hiçbir sayfada kalıbı tutmadı (kapı sessizce geçmez)`);
    for (const x of liste) if (x.deger !== b[olcu]) sorun.push(`${x.dosya}: ${olcu} ${x.deger} ≠ envanter ${b[olcu]} (/${x.kalip}/)`);
  }
  return sorun;
}

// KAPI 1b · SAYI KUTULARI (5 Eki, #138 onarım 3 · şef da92227b: "kapı testi yalnız paragrafı sınıyor olmalı"): /robots'taki her
// <b data-sayac>N</b> kutusu ETİKETİYLE bir envanter ölçüsüne eşlenir. Etiketi tanımsız kutu da KALIR (yeni kutu sessizce geçmez).
// supervise/ müşteri portalı sayfalarının kutuları kadro sayısı değildir (kendi kapıları kur_musteri'de); burada taranmaz.
const KUTU = [
  [/^robot$/, 'robot'], [/^görev koşusu$/, 'gorev_kosu'], [/^asistan robot rolü$/, 'asistan_rol'], [/^asistan robot koşusu$/, 'asistan_kosu'],
  [/^sistem · (\d+)[’'][a-zıiuü]+ kurulu hizmet$/, 'sistem', 'kurulu'], [/^araç$/, 'arac_tam'],
  [/^kaynak kaydı · iki alanın müfredatı$/, 'kart_bitmis'], [/^ödeyen iş ortağı$/, 'odeyen'], [/^kart(?:, okuma sürüyor| · okuma durdu \(son kart \d{1,2} [A-Za-zÇĞİÖŞÜçğıöşü]+ \d{4}\))$/, 'kart_suren'],   // tek-son A6 (kur_onarim1): son kart tarihli dürüst etiket
];
export function kutu_sorunlari(icerik, env) {
  const b = beklenen(env), sorun = [];
  let n = 0;
  for (const [dosya, ham] of Object.entries(icerik)) {
    if (!dosya.endsWith('.html') || dosya.startsWith('supervise/')) continue;
    for (const m of ham.matchAll(/<b data-sayac>([^<]*)<\/b><span>(?:<span data-i18n="k\d+">)?([^<]*)</g)) {
      n += 1;
      const deger = sayi(m[1]), etiket = m[2].trim();
      const es = KUTU.find(([r]) => r.test(etiket));
      if (!es) { sorun.push(`${dosya}: tanımsız sayı kutusu "${etiket}" (${m[1]})`); continue; }
      if (deger !== b[es[1]]) sorun.push(`${dosya}: kutu "${etiket}" ${deger} ≠ envanter ${es[1]} ${b[es[1]]}`);
      if (es[2]) { const ic = sayi(etiket.match(es[0])[1]); if (ic !== b[es[2]]) sorun.push(`${dosya}: kutu "${etiket}" içindeki ${ic} ≠ envanter ${es[2]} ${b[es[2]]}`); }
    }
  }
  if (!n) sorun.push('sayı kutusu hiç okunamadı (kalıp tutmadı, kapı sessizce geçmez)');
  return sorun;
}

// KAPI 1d · EKRANDA ÇELİŞKİ YOK: sayı kutusu taşıyan sayfa kutuyu 0'dan SAYDIRMAZ. Sayma sırasında kutu paragraftan farklı sayı gösterir
// (5 Eki ekran görüntüsü: 2085 ↔ 1902). Ortak hareket.js'in a3 sayma kodu ("b.textContent=\"0\"") kutulu sayfada 0 (supervise/ kilitli,
// kendi kapısında). Kaynak: kur_r HAREKET_SAYMASIZ.
export function sayma_sorunlari(icerik) {
  return Object.entries(icerik).filter(([f, t]) => f.endsWith('.html') && !f.startsWith('supervise/') && t.includes('<b data-sayac>')
    && t.includes('b.textContent="0"')).map(([f]) => `${f}: sayı kutusu 0'dan sayılıyor (ara değer paragraftan farklı)`);
}

// KAPI 1c · KADRO SATIRI ALT SAYILARI: "(Recla’nın R, işçi oturumlarının I, başsız robot koşularının B)" → R = reader_kosu, R+I+B =
// asistan_kosu; Recla'nın asistan robotları (rol · koşu) ve işçi oturumlarının asistan koşusu sayfadaki her geçişte aynı.
export function kadro_alt_sorunlari(icerik, env) {
  const s = env.sayilar, sorun = [], t = duz(icerik['robots.html'] || '');
  // tek-son kur_kelime: 'işçi oturumu' → 'ayrı iş oturumu' · 'başsız robot' → 'kendi başına çalışan robot' (iç terim sade Türkçe)
  const dok = [...t.matchAll(/Recla’nın (\d+), (?:işçi|ayrı iş) oturumlarının (\d+), (?:başsız|kendi başına çalışan) robot koşularının (\d+)\)/g),
    ...t.matchAll(/Recla’s (\d+), the worker sessions’ (\d+), the headless robot runs’ (\d+)\)/g)];
  if (!dok.length) return ['kadro satırı alt sayıları okunamadı (kalıp tutmadı)'];
  const isci = new Set();
  for (const m of dok) {
    const [r, i, bs] = m.slice(1, 4).map(Number);
    if (r !== s.reader_kosu) sorun.push(`kadro satırı: Recla'nın ${r} ≠ envanter reader_kosu ${s.reader_kosu}`);
    if (r + i + bs !== s.asistan_kosu) sorun.push(`kadro satırı: ${r}+${i}+${bs} ≠ envanter asistan_kosu ${s.asistan_kosu}`);
    isci.add(i);
  }
  for (const m of [...t.matchAll(/iş akışı · asistan robotları: (\d+) rol, (\d+) koşu/g), ...t.matchAll(/Recla’nın asistan robotları (\d+) rol · (\d+) koşu/g),
    ...t.matchAll(/workflows · assistant robots: (\d+) roles, (\d+) runs/g)]) {
    if (Number(m[1]) !== s.reader_rol || Number(m[2]) !== s.reader_kosu) sorun.push(`Recla'nın asistan robotları ${m[1]} rol · ${m[2]} koşu ≠ envanter ${s.reader_rol} · ${s.reader_kosu}`);
  }
  for (const m of [...t.matchAll(/onların asistan robotları: \d+ rol, (\d+) koşu/g), ...t.matchAll(/Rollerin dökümü \d+ rol · (\d+) koşu/g),
    ...t.matchAll(/their assistant robots: \d+ roles, (\d+) runs/g)]) isci.add(Number(m[1]));
  if (isci.size > 1) sorun.push(`işçi oturumlarının asistan koşusu sayfada ${[...isci].join(' ≠ ')}`);
  return sorun;
}

// KAPI 3: sayfaya gömülü envanter kopyası ("envanter":{…, "adli_robot":N, …}) envanterle aynı.
const GOMULU = { adli_robot: 'adli_robot', robot_calisiyor: 'robot_calisiyor', sistem: 'sistem', arac: 'arac_tam', robot: 'robot' };
export function gomulu_sorunlari(icerik, env) {
  const sorun = [];
  for (const [dosya, ham] of Object.entries(icerik)) {
    for (const m of ham.matchAll(/"envanter"\s*:\s*\{([^{}]*)\}/g)) {
      const blok = m[1];
      const an = (blok.match(/"an"\s*:\s*"([^"]*)"/) || [])[1];
      for (const [anahtar, kaynak] of Object.entries(GOMULU)) {
        const v = blok.match(new RegExp(`"${anahtar}"\\s*:\\s*(\\d+)`));
        if (v && Number(v[1]) !== env.sayilar[kaynak]) sorun.push(`${dosya}: gömülü envanter (${an || 'an yok'}) ${anahtar} ${v[1]} ≠ envanter ${env.sayilar[kaynak]}`);
      }
    }
  }
  return sorun;
}

// KAPI 4: üreticide kadro sayısı elle bir sayıya atanmaz.
// 4 Eki #138 (şef: KAYITLI_KART / KALDIRILMIS diskten; BEKLEYEN listesi diskten): sayıya atanan sabit · sayı taşıyan KAYITLI_KART
// sözlüğü · elle yazılmış BEKLEYEN_SKILL sözlüğü (türetilmiş hâl bir çağrıdır: disk_sayim.bekleyen_skill(...)).
const SABITLER = [
  /^(KAYITLI_SKILL|KAYITLI_KALDIRILMIS|KURULU_SISTEM|ROBOT_SAYISI|SISTEM_SAYISI|ARAC_SAYISI)[ \t]*=[ \t]*\d+[ \t]*(#.*)?$/m,
  /^KAYITLI_KART[ \t]*=[ \t]*\{[^}\n]*\d[^}\n]*\}.*$/m,
  /^BEKLEYEN_SKILL[ \t]*=[ \t]*\{.*$/m,
];
export function sabit_sorunlari(kaynaklar) {
  const out = [];
  for (const [f, t] of Object.entries(kaynaklar)) for (const r of SABITLER) { const m = t.match(r); if (m) out.push(`${f}: ${m[0].trim()}`); }
  return out;
}

const DOSYALAR = dosyalar();
const ICERIK = Object.fromEntries(DOSYALAR.map((f) => [f, oku(f)]));
const KAYNAK = Object.fromEntries(readdirSync(path.join(KOK, k22Eski('tools/kur'))).filter((f) => f.endsWith('.py'))
  .map((f) => [`tools/kur/${f}`, oku(`tools/kur/${f}`)]));

test('yeşil: sitedeki her kadro sayısı envanterle birebir, her ölçü en az bir sayfada okunuyor', () => {
  assert.deepEqual(sayi_sorunlari(ICERIK, ENV), []);
  const say = Object.values(oku_sayilar(ICERIK)).reduce((a, l) => a + l.length, 0);
  assert.ok(say >= 40, `okunan sayı ${say}: kalıplar sayfalarla tutmuyor olabilir`);
});

test('yeşil: aynı ölçü iki sayfada iki ayrı değer değil', () => {
  const celiski = Object.entries(oku_sayilar(ICERIK)).filter(([, l]) => new Set(l.map((x) => x.deger)).size > 1)
    .map(([o, l]) => `${o}: ${[...new Set(l.map((x) => `${x.deger}@${x.dosya}`))].join(' · ')}`);
  assert.deepEqual(celiski, []);
});

test('yeşil: /robots sayı kutularının her biri etiketiyle envantere eşlenir ve envanterle birebir', () => {
  assert.deepEqual(kutu_sorunlari(ICERIK, ENV), []);
});

test('yeşil: kadro satırının alt sayıları (Recla · işçi · başsız) envanterle tutar, işçi koşusu her yerde aynı', () => {
  assert.deepEqual(kadro_alt_sorunlari(ICERIK, ENV), []);
});

test('yeşil: sayı kutulu sayfa kutuyu 0\'dan saydırmaz (ekranda ara değer yok)', () => {
  assert.deepEqual(sayma_sorunlari(ICERIK), []);
});

test('kırmızı: ortak hareket.js sayma kodu /robots\'a geri dönerse → KALIR', () => {
  const js = readFileSync(path.join(KOK, k22Eski('tools/kur/hareket.js')), 'utf8');
  assert.ok(js.includes('b.textContent="0"'), 'ortak dosyada sayma kodu yok: kırmızı kurulamadı');
  const d = { 'robots.html': ICERIK['robots.html'] + '<script>' + js + '</script>' };
  assert.deepEqual(sayma_sorunlari(d), ["robots.html: sayı kutusu 0'dan sayılıyor (ara değer paragraftan farklı)"]);
});

test('kırmızı: kutu paragraftan sapar (ekran görüntüsündeki hâl: paragraf 2085 ↔ kutu 1902) → KALIR', () => {
  const d = bozuk('robots.html', `<b data-sayac>${B.robot}</b>`, '<b data-sayac>1902</b>');
  const s = kutu_sorunlari(d, ENV);
  assert.ok(s.some((x) => x.startsWith('robots.html: kutu "robot" 1902 ≠ envanter robot')), s.join('\n'));
  assert.ok(s.length === 1, s.join('\n'));
});

test('kırmızı: kutunun içindeki kurulu sayısı sapar ya da etiketi tanımsız yeni kutu eklenirse → KALIR', () => {
  const k = ICERIK['robots.html'].match(/<b data-sayac>\d+<\/b><span><span data-i18n="k\d+">sistem · (\d+)[’'][a-zıiuü]+ kurulu hizmet/);
  assert.ok(k, 'kurulu kutusu bulunamadı');
  const d1 = { ...ICERIK, 'robots.html': ICERIK['robots.html'].replace(`sistem · ${k[1]}`, `sistem · ${Number(k[1]) + 1}`) };
  assert.ok(kutu_sorunlari(d1, ENV).some((x) => x.includes(`içindeki ${Number(k[1]) + 1} ≠ envanter kurulu`)));
  const d2 = { ...ICERIK, 'robots.html': ICERIK['robots.html'].replace('<b data-sayac>', '<b data-sayac>7</b><span>yeni ölçü</span></div><div><b data-sayac>') };
  assert.ok(kutu_sorunlari(d2, ENV).some((x) => x.includes('tanımsız sayı kutusu "yeni ölçü"')));
});

test('kırmızı: kadro satırında işçi koşusu kayarsa (toplam bozulur, iki yer çelişir) → KALIR', () => {
  const t = ICERIK['robots.html'], m = duz(t).match(/((?:işçi|ayrı iş) oturumlarının )(\d+), (?:başsız|kendi başına)/);
  assert.ok(m, 'kadro satırı bulunamadı');
  const d = { ...ICERIK, 'robots.html': t.replace(`${m[1]}${m[2]},`, `${m[1]}${Number(m[2]) + 1},`) };
  const s = kadro_alt_sorunlari(d, ENV);
  assert.ok(s.some((x) => x.includes('≠ envanter asistan_kosu')) && s.some((x) => x.startsWith('işçi oturumlarının asistan koşusu sayfada')), s.join('\n'));
});

test('yeşil: gömülü envanter kopyası yok ya da envanterle aynı', () => {
  assert.deepEqual(gomulu_sorunlari(ICERIK, ENV), []);
});

test('yeşil: üreticide elle kadro sayısı yok (KAYITLI_SKILL türetiliyor)', () => {
  assert.deepEqual(sabit_sorunlari(KAYNAK), []);
  assert.match(KAYNAK['tools/kur/kur_ortak.py'], /^KAYITLI_SKILL = len\(skill_envanteri\(\)\)/m);
  assert.match(KAYNAK['tools/kur/kur_ortak.py'], /^BEKLEYEN_SKILL = _disk_sayim\.bekleyen_skill\(ROBOTLAR\)/m);
  assert.match(KAYNAK['tools/kur/kur_ortak.py'], /^KAYITLI_KALDIRILMIS = _disk_sayim\.kaldirilmis_kart\(KARTLAR, KART_BITMIS\)/m);
  assert.doesNotMatch(KAYNAK['tools/kur/kur_ortak.py'], /^KAYITLI_KART\b/m);
});

// ——— kırmızı örnekler: bilerek bozulmuş kopya kapıda durmalı ———
const bozuk = (dosya, eski, yeni) => {
  assert.ok(ICERIK[dosya].includes(eski), `kırmızı örnek kurulamadı: ${dosya} içinde "${eski}" yok`);
  return { ...ICERIK, [dosya]: ICERIK[dosya].replace(eski, yeni) };
};
const B = beklenen(ENV);

test('kırmızı: /robots tek sayıda kayarsa (robot +1) durur', () => {
  const s = sayi_sorunlari(bozuk('robots.html', `${B.robot} robot (`, `${B.robot + 1} robot (`), ENV);
  assert.ok(s.some((x) => x.startsWith(`robots.html: robot ${B.robot + 1} ≠ envanter ${B.robot}`)), s.join('\n'));
});

test('kırmızı: iki sayfa çelişirse (/yatirimci kurulu sistem +1, / aynı kalır) durur', () => {
  const s = sayi_sorunlari(bozuk('yatirimci.html', `${B.kurulu} kurulu sistem`, `${B.kurulu + 1} kurulu sistem`), ENV);
  assert.ok(s.some((x) => x.startsWith(`yatirimci.html: kurulu ${B.kurulu + 1} ≠ envanter ${B.kurulu}`)), s.join('\n'));
});

test('kırmızı: sistem ve araç sayısı eski envanterden kalırsa (309 · 2071) durur', () => {
  const d = bozuk('robots.html', `${B.sistem} sistem ve ${B.arac_tam} araç`, '309 sistem ve 2071 araç');
  const s = sayi_sorunlari(d, ENV);
  assert.ok(s.some((x) => x.includes('sistem 309 ≠')) && s.some((x) => x.includes('arac_tam 2071 ≠')), s.join('\n'));
});

test('kırmızı: envanter yeniden ölçülür (robot +1, kurulu +1), sayfalar eski sayıda kalırsa durur', () => {
  const v = structuredClone(ENV);
  v.sayilar.robot += 1;
  v.sistem_tam.find((x) => x.sinif === 'skill').satir.find((x) => x.durum !== 'kurulu').durum = 'kurulu';
  const s = sayi_sorunlari(ICERIK, v);
  assert.ok(s.some((x) => x.includes(`robot ${B.robot} ≠ envanter ${B.robot + 1}`)), s.join('\n'));
  assert.ok(s.some((x) => x.includes(`kurulu ${B.kurulu} ≠ envanter ${B.kurulu + 1}`)), s.join('\n'));
});

test('kırmızı: kalıp tutmazsa (görev robotu cümleleri sayfadan düşer) kapı sessizce geçmez', () => {
  const d = Object.fromEntries(Object.entries(ICERIK).map(([f, t]) => [f, t.split(`${B.gorev_robot}`).join('████')]));
  assert.ok(sayi_sorunlari(d, ENV).includes('gorev_robot: hiçbir sayfada kalıbı tutmadı (kapı sessizce geçmez)'));
});

test('kırmızı: bayat gömülü envanter (prototip/beyin-katman.js, 27 Eyl: 22 · 16 · 309 · 2071) durur', () => {
  const js = 'var V = {"basim":"2026-09-28","envanter":{"an":"27 Eyl 01:28","adli_robot":22,"robot_calisiyor":16,"sistem":309,"arac":2071}};';
  const s = gomulu_sorunlari({ 'prototip/beyin-katman.js': js }, ENV);
  assert.deepEqual(s.map((x) => x.split(' ').slice(-4).join(' ')).sort(),
    [`robot_calisiyor 16 ≠ envanter ${ENV.sayilar.robot_calisiyor}`, `sistem 309 ≠ envanter ${ENV.sayilar.sistem}`,
      `arac 2071 ≠ envanter ${ENV.sayilar.arac_tam}`].map((x) => x.split(' ').slice(-4).join(' ')).sort());
});

test('kırmızı: üreticiye elle sayı dönerse (KAYITLI_SKILL = 16) durur', () => {
  const t = KAYNAK['tools/kur/kur_ortak.py'].replace(/^KAYITLI_SKILL = len\(skill_envanteri\(\)\).*$/m, 'KAYITLI_SKILL = 16');
  assert.deepEqual(sabit_sorunlari({ 'tools/kur/kur_ortak.py': t }), ['tools/kur/kur_ortak.py: KAYITLI_SKILL = 16']);
});

test('kırmızı: KAYITLI_KART elle sözlüğü ({191, 320}) ya da KAYITLI_KALDIRILMIS = 3 geri dönerse durur', () => {
  const t = KAYNAK['tools/kur/kur_ortak.py'].replace(/^KAYITLI_KALDIRILMIS = .*$/m, 'KAYITLI_KALDIRILMIS = 3')
    .replace(/^KART_BITMIS = .*$/m, 'KAYITLI_KART  = {"strategic-marketing": 191, "ai-automation": 320}');
  assert.deepEqual(sabit_sorunlari({ k: t }).sort(),
    ['k: KAYITLI_KALDIRILMIS = 3', 'k: KAYITLI_KART  = {"strategic-marketing": 191, "ai-automation": 320}'].sort());
});

test('kırmızı: BEKLEYEN_SKILL elle sözlüğe dönerse (e4ec8c80 hâli) durur', () => {
  const t = KAYNAK['tools/kur/kur_ortak.py'].replace(/^BEKLEYEN_SKILL = .*$/m, 'BEKLEYEN_SKILL = {');
  assert.deepEqual(sabit_sorunlari({ k: t }), ['k: BEKLEYEN_SKILL = {']);
});

test('kırmızı: kart sayısı sayfada kayarsa (511 → 512, 508 → 509) ya da envanterde bitmiş alanın kaydı artarsa durur', () => {
  const d = bozuk('yatirimci.html', `${B.icerikli}'i içerikli`, `${B.icerikli + 1}'i içerikli`);
  const s = sayi_sorunlari(bozuk('index.html', `${B.kart_bitmis} kaynak kaydı`, `${B.kart_bitmis + 1} kaynak kaydı`), ENV)
    .concat(sayi_sorunlari(d, ENV));
  assert.ok(s.some((x) => x.startsWith(`index.html: kart_bitmis ${B.kart_bitmis + 1} ≠`)), s.join('\n'));
  assert.ok(s.some((x) => x.startsWith(`yatirimci.html: icerikli ${B.icerikli + 1} ≠`)), s.join('\n'));
  const v = structuredClone(ENV); v.kaynak_alanlari.find((x) => x.id === 'ai-automation').kayit += 1;
  assert.ok(sayi_sorunlari(ICERIK, v).some((x) => x.includes(`kart_aa ${B.kart_aa} ≠ envanter ${B.kart_aa + 1}`)));
});

test('dosya kümesi: taranan sayfalar ana yüzeyleri kapsıyor', () => {
  for (const f of ['index.html', 'robots.html', 'robots/kadro/index.html', 'yatirimci.html', 'hakkimizda.html']) assert.ok(DOSYALAR.includes(f), f);
  assert.ok(!DOSYALAR.some((f) => f.startsWith('test/') || f.startsWith('tools/')));
  if (existsSync(path.join(KOK, k22Eski('prototip')))) assert.ok(DOSYALAR.some((f) => f.startsWith('prototip/')));
});
