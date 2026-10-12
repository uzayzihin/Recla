#!/usr/bin/env node
// Site sayı üreticisi (KA22 · DKS §AD, 12 Eki 2026). Kural K1 (plan-anlik/20261004-TEK-PROTOTIP-KARARLAR-sef.md:11): "Sayılar elle
// yazılmaz, envanterden basılır". Magician sayfaları FAZ 0'dan beri elle tutulur (kur_magician kilitli); eski üreticiler (kur_r · bas.py)
// emekli ya da old/ basar. Bu araç yayındaki sayfalarda YALNIZ kadro sayılarını yazar: metin, düzen, sözcük değişmez.
//
// Kaynak tek: tools/kur/envanter-son.json (envanter.py --yaz). Kalıplar tek: tools/kur/kadro_kalip.mjs (envanter kapısı da oradan okur).
//   1 · cümle içi sayılar: OLCU kalıbının ilk grubu (TR + EN; etiket/boşluk arası tolere edilir) → envanter değeri
//   2 · sayı kutuları: <b data-sayac>N</b> etiketiyle (KUTU) eşlenir; etiketin içindeki kurulu sayısı da
//   3 · gömülü envanter kopyası ("envanter":{…} prototip/*.js): GOMULU anahtarları + ölçüm anı
// Kapsam: kapının taradığı dosyalar (yayındaki .html + prototip/*.js); supervise/ dışarıda (kendi üreticisi ve çıktı kilidi var).
//
// Kullanım:  node tools/kur/site_sayi.mjs            → yazmadan ölçer (çıkış 1 = değişecek sayı var)
//            node tools/kur/site_sayi.mjs --uygula   → yazar; ikinci koşu "değişecek 0" der (idempotent)
// Her koşu tek satır özet basar (dosya · değişen sayı · ölçü kırılımı · envanter anı): hareket kayda geçer, elle sayı 0.
import { readFileSync, writeFileSync, readdirSync, statSync } from 'node:fs';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { OLCU, KUTU, GOMULU, beklenen } from './kadro_kalip.mjs';

const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const DISARI = new Set(['test', 'tools', 'docs', 'infra', 'n8n', 'node_modules', '.git', '.github', '.vercel', 'api', 'supabase', 'supervise']);

export function dosyalar(kok = KOK, dizin = '') {
  const out = [];
  for (const ad of readdirSync(path.join(kok, dizin))) {
    const rel = dizin ? `${dizin}/${ad}` : ad;
    if (!dizin && (DISARI.has(ad) || ad.startsWith('design_') || ad.startsWith('.'))) continue;
    const st = statSync(path.join(kok, rel));
    if (st.isDirectory()) out.push(...dosyalar(kok, rel));
    else if (ad.endsWith('.html') || (rel.startsWith('prototip/') && ad.endsWith('.js'))) out.push(rel);
  }
  return out.sort();
}

// Ham HTML'de kalıp: kelime arası boşluk ham metinde boşluk · etiket · &nbsp; olabilir (düz metin kalıbının ham karşılığı).
const ARA = '(?:\\s|<[^>]+>|&nbsp;)+';
const _ham = new Map();   // kalıp bir kez derlenir (sözlükte binlerce kısa metin var)
const hamKalip = (k) => { if (!_ham.has(k)) _ham.set(k, new RegExp(k.source.replace(/ /g, ARA), 'gd')); return _ham.get(k); };
// matchAll her çağrıda kalıbı yeniden kurar; önbellekli kalıpta exec döngüsü (lastIndex sıfırlanır)
function* tum(re, s) { re.lastIndex = 0; let m; while ((m = re.exec(s))) { yield m; if (!m[0]) re.lastIndex += 1; } }
// Biçim korunur: sayfa noktalı yazdıysa (1.234) noktalı, düz yazdıysa düz.
const bicim = (eski, n) => (eski.includes('.') ? n.toLocaleString('tr-TR') : String(n));

const AY = ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'];
const an_yaz = (iso) => { const m = /^(\d{4})-(\d\d)-(\d\d)T(\d\d):(\d\d)/.exec(iso || ''); return m ? `${Number(m[3])} ${AY[Number(m[2]) - 1]} ${m[4]}:${m[5]}` : null; };

// beklenen() kaldırılmış kartları diskten sayar (yüzlerce dosya): envanter başına bir kez
const _bek = new WeakMap();
// Kadro satırı alt sayıları: tools/kur/kur_kadro.py kadro() ile aynı formül (_toplam · _isci_ozeti): R = Recla'nın asistan koşusu,
// I = işçi oturumlarınınki, B = asistan_kosu − R − I (başsız robot koşuları). Toplam yazılıp alt sayı eski kalırsa satır kendisiyle çelişir.
const toplamKosu = (ozet = []) => ozet.reduce((t, x) => t + x.kosu + (x.alt || []).reduce((u, y) => u + y.kosu, 0), 0);
const bekle = (env) => {
  if (!_bek.has(env)) {
    const b = beklenen(env), R = toplamKosu(env.asistan?.reader), I = toplamKosu(env.asistan?.isci);
    _bek.set(env, { ...b, alt: env.asistan ? { R, I, B: env.sayilar.asistan_kosu - R - I } : null });
  }
  return _bek.get(env);
};
const ALT = [/Recla’nın (\d+), (?:işçi|ayrı iş) oturumlarının (\d+), (?:başsız|kendi başına çalışan) robot koşularının (\d+)\)/gd,
  /Recla’s (\d+), the worker sessions’ (\d+), the headless robot runs’ (\d+)\)/gd];

// Bir metindeki düzeltmeler: [{bas, son, yeni, olcu, eski}] (örtüşmeyen; aynı aralık bir kez).
export function duzeltmeler(ham, env, dosya = '') {
  const b = bekle(env), d = [], tutulan = new Set();
  const ekle = (bas, son, yeni, olcu, eski) => {
    const k = `${bas}:${son}`;
    if (tutulan.has(k)) return;
    tutulan.add(k);
    if (yeni !== eski) d.push({ bas, son, yeni, olcu, eski });
  };
  if (!/\d/.test(ham)) return d;
  if (dosya.endsWith('.html')) {
    for (const [olcu, kaliplar] of Object.entries(OLCU)) {
      if (b[olcu] == null) continue;
      for (const k of kaliplar) for (const m of tum(hamKalip(k), ham)) {
        const [bas, son] = m.indices[1];
        ekle(bas, son, bicim(m[1], b[olcu]), olcu, m[1]);
      }
    }
    if (b.alt) for (const re of ALT) for (const m of tum(re, ham)) ['R', 'I', 'B'].forEach((x, j) => {
      const [bas, son] = m.indices[j + 1];
      ekle(bas, son, String(b.alt[x]), 'kadro alt ' + x, m[j + 1]);
    });
    for (const m of ham.matchAll(/<b data-sayac>([^<]*)<\/b><span>(?:<span data-i18n="k\d+">)?([^<]*)</gd)) {
      const etiket = m[2].trim(), es = KUTU.find(([r]) => r.test(etiket));
      if (!es || b[es[1]] == null) continue;
      const [bas, son] = m.indices[1];
      ekle(bas, son, bicim(m[1], b[es[1]]), es[1], m[1]);
      if (es[2] && b[es[2]] != null) {
        const ic = etiket.match(es[0])[1], [eb] = m.indices[2], off = m[2].indexOf(ic);
        ekle(eb + off, eb + off + ic.length, String(b[es[2]]), es[2], ic);
      }
    }
  }
  for (const m of ham.matchAll(/"envanter"\s*:\s*\{([^{}]*)\}/gd)) {
    const [gb] = m.indices[1], blok = m[1];
    for (const [anahtar, kaynak] of Object.entries(GOMULU)) {
      const v = new RegExp(`"${anahtar}"\\s*:\\s*(\\d+)`, 'd').exec(blok);
      if (v && env.sayilar[kaynak] != null) ekle(gb + v.indices[1][0], gb + v.indices[1][1], String(env.sayilar[kaynak]), 'gömülü ' + anahtar, v[1]);
    }
    const a = /"an"\s*:\s*"([^"]*)"/d.exec(blok), yeni = an_yaz(env.an);
    if (a && yeni) ekle(gb + a.indices[1][0], gb + a.indices[1][1], yeni, 'gömülü an', a[1]);
  }
  return d.sort((x, y) => x.bas - y.bas).filter((x, i, l) => i === 0 || x.bas >= l[i - 1].son);
}

export function uygula(ham, d) {
  let s = ham;
  for (const x of [...d].sort((p, q) => q.bas - p.bas)) s = s.slice(0, x.bas) + x.yeni + s.slice(x.son);
  return s;
}

// Tembel sözlük (_dil/<özet>.js = sha1("[TR,EN]")[:10], biçim tools/kur/ka22_metin.py _yaz ile aynı: Python json.dumps, ensure_ascii=False).
// Sözlükteki TR ve EN cümleleri sayfanın metnidir: aynı kalıplarla düzeltilir; içerik değişince ad değişir, sayfalardaki başvuru yenilenir.
// Eski sözlük dosyası silinmez (silme yok); başvurusu kalmaz.
const pyJson = (v) => (Array.isArray(v) ? '[' + v.map(pyJson).join(', ') + ']'
  : v && typeof v === 'object' ? '{' + Object.entries(v).map(([k, x]) => JSON.stringify(k) + ': ' + pyJson(x)).join(', ') + '}'
    : JSON.stringify(v));
export function sozluk_oku(metin) {
  const i = metin.indexOf('=[');
  return JSON.parse(metin.slice(i + 1, metin.lastIndexOf(']') + 1));
}
export function sozluk_yaz(tr, en) {
  const veri = '[' + pyJson(tr) + ',' + pyJson(en) + ']', oz = createHash('sha1').update(veri).digest('hex').slice(0, 10);
  return { oz, govde: '(window.__rcDil=window.__rcDil||{})[' + JSON.stringify(oz) + ']=' + veri + ';\n' };
}

function main() {
  const yaz = process.argv.includes('--uygula');
  const env = JSON.parse(readFileSync(path.join(KOK, 'tools/kur/envanter-son.json'), 'utf8'));
  let sayiSay = 0;
  const kirilim = {}, yeni = {}, eski = {}, sozluk = {};
  const say = (d, yer) => {
    sayiSay += d.length;
    for (const x of d) { kirilim[x.olcu] = (kirilim[x.olcu] || 0) + 1; if (!yaz) console.log(`  ${yer}: ${x.olcu} ${x.eski} → ${x.yeni}`); }
  };
  for (const f of dosyalar()) {
    const ham = readFileSync(path.join(KOK, f), 'utf8'), d = duzeltmeler(ham, env, f);
    eski[f] = ham; yeni[f] = d.length ? uygula(ham, d) : ham;
    say(d, f);
  }
  const ozler = [...new Set(Object.values(yeni).flatMap((h) => [...h.matchAll(/\/_dil\/([0-9a-f]{10})\.js/g)].map((m) => m[1])))].sort();
  for (const oz of ozler) {
    const [tr, en] = sozluk_oku(readFileSync(path.join(KOK, '_dil', oz + '.js'), 'utf8'));
    if (sozluk_yaz(tr, en).oz !== oz) throw new Error(`_dil/${oz}.js: özet yeniden hesaplanınca tutmuyor (biçim farkı); yazma 0`);
    let n = 0;
    for (const [dil, s] of [['tr', tr], ['en', en]]) for (const k of Object.keys(s)) {
      if (typeof s[k] !== 'string') continue;
      const d = duzeltmeler(s[k], env, '.html');
      if (d.length) { s[k] = uygula(s[k], d); n += d.length; say(d, `_dil/${oz}.js ${dil}.${k}`); }
    }
    if (n) sozluk[oz] = sozluk_yaz(tr, en);
  }
  for (const f of Object.keys(yeni)) for (const [oz, y] of Object.entries(sozluk)) yeni[f] = yeni[f].split(oz).join(y.oz);   // yol VE betikteki window.__rcDil["<özet>"] araması (bütün geçişler)
  const degisen = Object.keys(yeni).filter((f) => yeni[f] !== eski[f]);
  if (yaz) {
    for (const y of Object.values(sozluk)) writeFileSync(path.join(KOK, '_dil', y.oz + '.js'), y.govde);
    for (const f of degisen) writeFileSync(path.join(KOK, f), yeni[f]);
  }
  console.log(`site_sayi: envanter ${env.an} · ${yaz ? 'yazılan' : 'değişecek'} ${sayiSay} sayı · sayfa ${degisen.length} · sözlük ${Object.keys(sozluk).length}` +
    (sayiSay ? ' · ' + Object.entries(kirilim).map(([k, v]) => `${k} ${v}`).join(' · ') : ''));
  return !yaz && sayiSay ? 1 : 0;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) process.exitCode = main();
