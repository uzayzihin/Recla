// Kadro sayısı kalıpları · TEK KAYNAK (KA22 · DKS §AD, 12 Eki 2026). Kapı (test/envanter-kapisi.test.mjs) ile üretici
// (tools/kur/site_sayi.mjs) aynı kalıpları buradan okur: bir kalıp değişirse ikisi birlikte değişir. Kalıplar ve kurallar
// envanter kapısından (4 Eki, fiş 20261004-2222) AYNEN taşındı; yorumlar onların.
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import path from 'node:path';
import os from 'node:os';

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
export const OLCUM = process.env.RECLA_OLCUM_KOK || path.join(os.homedir(), 'Documents', '$');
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
export function kart(env) {
  const a = Object.fromEntries((env.kaynak_alanlari || []).map((x) => [x.id, x.kayit]));
  if (!KART_BITMIS.every((k) => Number.isInteger(a[k]))) return { kart_bitmis: null, kart_sm: null, kart_aa: null, icerikli: null, kaldirilmis: null };
  const top = KART_BITMIS.reduce((t, k) => t + a[k], 0), kal = kaldirilmis();
  return { kart_bitmis: top, kart_sm: a['strategic-marketing'], kart_aa: a['ai-automation'], kaldirilmis: kal, icerikli: kal == null ? null : top - kal };
}

// Ölçü → kalıplar (TR ve EN). Her kalıbın İLK yakalama grubu ölçünün sayısıdır. Kalıplar basılı sayfalardan alındı (4 Eki, main
// e4ec8c80): bir kalıbın neyi saydığı yanındaki kelimeyle sabit (ör. "1367 robot görev adıyla" görev robotu, "1397 robot (" toplam).
export const N = '(?<![\\d.])(\\d{1,3}(?:\\.\\d{3})+|\\d+)';   // önünde rakam yok: "686"nın içinden "86" okunmaz
export const K = (s) => new RegExp(s.replace(/N/g, N), 'g');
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
export const sayi = (x) => Number(String(x).replace(/\./g, ''));

// KAPI 1b · SAYI KUTULARI (5 Eki, #138 onarım 3 · şef da92227b: "kapı testi yalnız paragrafı sınıyor olmalı"): /robots'taki her
// <b data-sayac>N</b> kutusu ETİKETİYLE bir envanter ölçüsüne eşlenir. Etiketi tanımsız kutu da KALIR (yeni kutu sessizce geçmez).
// supervise/ müşteri portalı sayfalarının kutuları kadro sayısı değildir (kendi kapıları kur_musteri'de); burada taranmaz.
export const KUTU = [
  [/^robot$/, 'robot'], [/^görev koşusu$/, 'gorev_kosu'], [/^asistan robot rolü$/, 'asistan_rol'], [/^asistan robot koşusu$/, 'asistan_kosu'],
  [/^sistem · (\d+)[’'][a-zıiuü]+ kurulu hizmet$/, 'sistem', 'kurulu'], [/^araç$/, 'arac_tam'],
  [/^kaynak kaydı · iki alanın müfredatı$/, 'kart_bitmis'], [/^ödeyen iş ortağı$/, 'odeyen'], [/^kart(?:, okuma sürüyor| · okuma durdu \(son kart \d{1,2} [A-Za-zÇĞİÖŞÜçğıöşü]+ \d{4}\))$/, 'kart_suren'],   // tek-son A6 (kur_onarim1): son kart tarihli dürüst etiket
];

export const GOMULU = { adli_robot: 'adli_robot', robot_calisiyor: 'robot_calisiyor', sistem: 'sistem', arac: 'arac_tam', robot: 'robot' };
