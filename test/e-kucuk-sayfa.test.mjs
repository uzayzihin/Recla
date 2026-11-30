// E dalı e-kucuk-sayfa (fiş 20261002-2333 · VAAT S6 · A20 · D9/S15): /karsilastirma ana menü · /teshis/takip prototip notu 0 ·
// /satin-al Kaynak İzi okunur adla + kaynakta iç hafıza adı 0 · gizlilik süzgecinde "hafıza adı" deseni (kırmızı örnekli).
// Kırmızı örnek: aynı kurallar taban f484e6bd sayfalarında ihlal bulur.
//   node --test test/e-kucuk-sayfa.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { tabloDisiMusteri } from './_musteri.mjs';   // DKS §AV: KA23 tablosu dışı "müşteri" (patronun müşterisi izinli)
import { k22Eski, k22Yeni } from './_ka22.mjs';

const K = join(dirname(fileURLToPath(import.meta.url)), '..');
const TABAN = 'f484e6bd';
const oku = f => readFileSync(join(K, f), 'utf8');
const tabandan_ = (c, f) => { const r = spawnSync('git', ['-C', K, 'show', `${c}:${f}`], { encoding: 'utf8', maxBuffer: 1 << 26 }); return r.status === 0 ? r.stdout : null; };
const tabandan = f => { const r = spawnSync('git', ['-C', K, 'show', `${TABAN}:${f}`], { encoding: 'utf8', maxBuffer: 1 << 26 }); return r.status === 0 ? r.stdout : null; };
const py = (args, opt = {}) => spawnSync('python3', args, { cwd: K, encoding: 'utf8', ...opt });
const govde = s => s.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>|<!--[\s\S]*?-->/g, ' ');
const metin = s => govde(s).replace(/<[^>]+>/g, ' ');
const FIYAT_TR = "Aylık abonelik ücreti, işinize getireceğimiz tahmini yeni aylık kârın %10-20'si. Ölçülen yeni kârdan %10 performans payı.";
const FIYAT_EN = 'The monthly subscription fee is 10-20% of the estimated new monthly profit we will bring to your business. Plus a 10% performance share of the measured new profit.';
// Yetkili 30 Kas: satış komisyonu %1,5-6 (kâr hesabı yok) + aylık sabit abonelik: /satin-al ve /karsilastirma (#833: Recla'nın fiyatı her yerde aynı cümle). FIYAT_TR/FIYAT_EN eski kâr hâli, yalnız ESKİ örnek olarak durur
const FIYAT_SA_TR = "Aylık sabit abonelik ve Recla'nın getirdiği satışlardan %1,5 ile %6 arası komisyon alınır; abonelik tutarı ve kesin oran görüşmede, seçenekli olarak belirlenir.";
const FIYAT_SA_EN = 'A fixed monthly subscription plus 1.5–6% commission on the sales Recla brings in; the subscription amount and exact rate are set in the call, with options.';
const KAR = 'karsilastirma/index.html', TK = 'teshis/takip/index.html', SA = 'satin-al/index.html';
// Onarım 1 (şef 2 Eki 23:5x): eski "aylık 5.000 $" dili meta ve /karsilastirma Fiyat bölümünde de B56'ya geçer; kırmızı örnek bu uçta
const ONARIM1_TABAN = 'e4eee6f1';
const coz = s => s.replace(/&#x27;|&#39;|&apos;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, '&');
const ESKI_FIYAT = /[Aa]ylık 5\.000 \$|aydan aya\. Önce|\$5,000 per month/g;
const fiyatBolumu = s => (s.match(/<section id="fiyat"[\s\S]*?<\/section>/) || [''])[0];

// beklenen ana menü: pb2_site.src.js MENU + kur_pb_v2_site.menu_ek() (/ ve öteki sayfaların çizdiği sıra)
const beklenenMenu = () => {
  const r = py(['-c', `import sys, json, re; sys.path.insert(0, 'tools/kur'); import kur_tek_kars as k
s, ek = k.menu_kaynak(); o = []
for m in s:
    o.append(m[0])
    if m[0] == '/app': o += [g['yol'] for g in ek if g.get('ust') == '/app']
for g in ek:
    if g.get('ust') == '/app': continue
    o.append(g['yol']); o += [x['yol'] for x in g.get('alt', [])]
print(json.dumps(o + ['/app', '/app#b']))`]);
  assert.equal(r.status, 0, r.stderr); return JSON.parse(r.stdout); };
const menuBaglari = s => { const m = s.match(/<nav class="menu-panel"[^>]*>([\s\S]*?)<\/nav>/); return m ? [...m[1].matchAll(/<a [^>]*href="([^"]+)"/g)].map(x => x[1]) : []; };

const KURALLAR = {
  [KAR]: {
    'ana menü / ile aynı satırlar, aynı sıra': s => { const b = beklenenMenu(), m = menuBaglari(s); return JSON.stringify(m) === JSON.stringify(b) ? [] : [`menü ${m.length} bağ · beklenen ${b.length}`]; },
    'üst çubukta yuvarlak menü + Giriş düğmesi': s => (/<summary class="yuvarlak" aria-label="Menü">/.test(s) && /<a class="yuvarlak sag" href="\/app"/.test(s)) ? [] : ['yuvarlak düğme yok'],
    'Fiyat bölümü B56 dilinde (metin + görsel etiketi · eski dil 0)': s => { const f = coz(fiyatBolumu(s)), h = [];
      if (!f.includes(FIYAT_SA_TR)) h.push('B56 cümlesi yok'); if (!f.includes(`alt="Varsayılan · ${FIYAT_SA_TR}"`) || !f.includes(`<b>Varsayılan · ${FIYAT_SA_TR}</b>`)) h.push('görsel alt + figcaption');
      return h.concat(f.match(ESKI_FIYAT) || []); },
    // denetçi 2 Eki (A20): /karsilastirma'da görünen "prototip" 0 (yerine "taslak"); görsel alt metni de görünür sayılır
    'görünen "prototip" 0 (metin + alt)': s => [...(metin(s).match(/prototip/gi) || []), ...(s.match(/\balt="[^"]*prototip[^"]*"/gi) || [])],
  },
  [TK]: {
    'prototip notu 0': s => [...(s.match(/data-prototip-notu|>Prototip\.</g) || [])],
    'görünen "prototip" 0': s => [...(metin(s).match(/prototip/gi) || [])],
  },
  [SA]: {
    'meta açıklama B56 cümlesiyle (eski dil 0)': s => { const d = coz((s.match(/<meta name="description" content="([^"]*)"/) || ['', ''])[1]);
      return (d.startsWith(FIYAT_SA_TR) ? [] : ['meta B56 değil']).concat(d.match(ESKI_FIYAT) || []); },
    'kaynakta iç hafıza adı 0': s => [...(s.match(/hafıza [a-z0-9]+(?:-[a-z0-9]+)+/g) || [])],
    'görünen "türetildi" 0': s => [...(metin(s).match(/türetildi/g) || [])],
    'altyazı satırı izi 0 (vtt:/ASR:)': s => [...(s.match(/\b(?:vtt|ASR[\w-]*):\d/g) || [])],
    'Kaynak İzi çipi satır kırar (adla uzadı · 375 taşma 0)': s => [...(s.match(/\.sa code\.k\{[^}]*white-space:nowrap/g) || [])],
    'anayasa kodu 0 (kaynak dahil)': s => [...(s.match(/03-ANAYASA|kural \d/g) || [])],
    // B56 fiyat dili (şef eki · dayanak SM F1 madde 4): fiyat satırı birebir, EN aynı anlam, Kaynak İzi Pricing + GET PAID NOW aynı paragrafta
    'fiyat satırı (B56) TR + EN + iki Kaynak İzi': s => { const p = (s.match(/<p class="sa-fiyat-not"><span data-tr="Aylık sabit abonelik ve Recla(?:'|&#x27;)nın getirdiği satışlardan[\s\S]*?<\/p>/) || [''])[0];
      const h = []; if (!p.includes(`>${FIYAT_SA_TR}</span>`)) h.push('TR cümle yok'); if (!p.includes(`data-en="${FIYAT_SA_EN}"`)) h.push('EN yok');
      if (!/>Bodmxk4H · Pricing</.test(p) || !/>vnigEOnG · GET PAID NOW</.test(p)) h.push('Kaynak İzi çipi');   // B63: çip kimlik · başlık
      if (/<div class="sa-fiyat">|5[.,]000 ?\$/.test(s)) h.push('büyük fiyat rakamı duruyor (DKS §BU6/§BV1: fiyat sayısı yüzeyde yazılmaz)'); return h; },
  },
};
// iki sayfada ortak: görünür kod çipinde kimlik varsa yanında okunur ad (kimlik · Başlık; B63 kampüs adı yok)
const ADSIZ = s => [...govde(s).matchAll(/<code\b[^>]*>([^<]*)<\/code>/g)].map(m => m[1]).filter(t => /^[A-Za-z0-9]{8}$/.test(t.trim()));
const ORTAK = { '#FF0033 · #E0002E 0': s => [...(s.match(/#FF0033|#E0002E/gi) || [])], 'tablo dışı "müşteri" 0 (KA23)': s => tabloDisiMusteri(metin(s)), 'adsız kimlik çipi 0': ADSIZ };

test('üç sayfa: bütün kurallar geçer', () => {
  for (const [f, kk] of Object.entries(KURALLAR)) { const s = oku(f);
    for (const [ad, fn] of Object.entries({ ...kk, ...ORTAK })) assert.deepEqual(fn(s), [], `${f} · ${ad}`); }
  const s = oku(SA); const adli = [...govde(s).matchAll(/<code class="k"[^>]*>([^<]*)<\/code>/g)].map(m => m[1]);
  assert.equal(adli.length, 23, '/satin-al kimlik çipi 23 (#833 satın alma: 27 − Örnek sayfa notu 1 − sahte "iki e-posta" satırı 2 [Stripe Webhooks; havalede otomatik e-posta yok] − kaldırılan teşhis çağrısı 2 + Başlat formu 1)');
  assert.ok(adli.every(t => /^[A-Za-z0-9]{8} · \S/.test(t) && !/AI Automation|Strategic Marketing|Business Mastery/.test(t)), adli.find(t => !/ · /.test(t)));   // B63: kimlik · başlık
});

test('kırmızı örnek: taban f484e6bd sayfalarında her kural ihlal bulur', t => {
  for (const [f, kk] of Object.entries(KURALLAR)) { const s = tabandan(f);
    if (s == null) { t.skip('taban commit yok'); return; }
    for (const [ad, fn] of Object.entries(kk)) assert.ok(fn(s).length > 0, `kırmızı: ${f} · ${ad} tabanda 0 buldu`); }
  assert.ok(ADSIZ(tabandan(SA)).length >= 20 && ADSIZ(tabandan(TK)).length === 2, 'kırmızı: adsız çip tabanda sayılmadı');
});

test('kırmızı örnek (onarım 1): e4eee6f1 meta + /karsilastirma Fiyat kuralları ihlal bulur · fiyat görseli yeniden çekildi', t => {
  const kar = tabandan_(ONARIM1_TABAN, KAR), sa = tabandan_(ONARIM1_TABAN, SA);
  if (kar == null || sa == null) { t.skip('onarım tabanı yok'); return; }
  assert.ok(KURALLAR[KAR]['Fiyat bölümü B56 dilinde (metin + görsel etiketi · eski dil 0)'](kar).length > 0, 'kırmızı: /karsilastirma');
  assert.ok(KURALLAR[KAR]['görünen "prototip" 0 (metin + alt)'](kar).length === 5, 'kırmızı: e4eee6f1 /karsilastirma görünen "prototip" 5');
  assert.ok(KURALLAR[SA]['meta açıklama B56 cümlesiyle (eski dil 0)'](sa).length > 0, 'kırmızı: meta');
  const g = 'karsilastirma/gorsel/d-fiyat-varsayilan-375.webp';
  const eski = spawnSync('git', ['-C', K, 'show', `${ONARIM1_TABAN}:${g}`], { maxBuffer: 1 << 26 }).stdout;
  assert.ok(eski.length > 0 && Buffer.compare(eski, readFileSync(join(K, g))) !== 0, 'fiyat-varsayilan görseli e4eee6f1 ile aynı (yeniden çekilmedi)');
  const en = JSON.parse(oku('tools/kur/parca/en-ceviri.json'));
  for (const [sf, m] of Object.entries(en)) if (sf === SA || sf === KAR) for (const a of Object.keys(m)) assert.equal((a.match(ESKI_FIYAT) || []).length, 0, `EN anahtarı eski dil: ${sf} · ${a}`);
});

test('üreticiler: /karsilastirma kapıları + bayt eşit · kur_form takip notsuz · EN katmanı tutarlı · ortak blok aynı', () => {
  const r = py(['tools/kur/kur_tek_kars.py', '--sina']); assert.equal(r.status, 0, r.stdout);
  assert.match(r.stdout, /✓ basılı sayfa üreticiyle eşit/);
  const f = py(['-c', "import sys; sys.path.insert(0,'tools/kur'); import kur_form as k; t=k.takip(); s=k.tesekkur(); print(int('data-prototip-notu' in t), int('data-prototip-notu' in s), int('jmTJB6AG · FULL GOOGLE SEARCH ADS' in t and 'Strategic Marketing' not in t))"]);
  assert.equal(f.stdout.trim(), '0 1 1', 'kur_form: takip notsuz + adlı (B63: kimlik · başlık, kampüs adı yok), teşekkür kapsam dışı (değişmedi)');
  const e = py(['tools/kur/kur_en.py', '--sina']); assert.equal(e.status, 0, e.stdout.slice(-400));
  const sa = py(['tools/kur/kur_satin_al.py', '--sina']); assert.equal(sa.status, 0, sa.stdout + sa.stderr);
});

test('gizlilik süzgeci: "hafıza adı" deseni kırmızı örnekle yakalar, düz Türkçe yanlış alarm 0', () => {
  const r = py(['tools/kur/gizlilik.py', '--kirmizi']); assert.equal(r.status, 0, r.stdout.slice(-600));
  assert.match(r.stdout, /✓ yakaladı hafıza adı/);
  const t = py(['-c', "import sys; sys.path.insert(0,'tools/kur'); import gizlilik as g; print(g.tara(open('satin-al/index.html',encoding='utf-8').read())['hafıza adı'], g.tara('hafıza kaydı açık')['hafıza adı'])"]);
  assert.equal(t.stdout.trim(), '0 0');
  const k = py(['-c', `import sys, subprocess; sys.path.insert(0,'tools/kur'); import gizlilik as g; s = subprocess.run(['git','show','${TABAN}:satin-al/index.html'],capture_output=True,text=True).stdout; print(g.tara(s)['hafıza adı'])`]);
  assert.equal(k.stdout.trim(), '1', 'kırmızı: taban /satin-al hafıza adını süzgeç yakalamalı');
});
