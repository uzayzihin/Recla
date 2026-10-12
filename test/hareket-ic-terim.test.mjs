// Canlı hareket betiğinin iç terim süzgeci (icTerim): /robots/hareket ve /robots canlı listeyi Supabase'den aynı kökenle okur; satır
//   metni, konuşma özeti, ajan özeti ve log adımı gösterilmeden önce süzülür (ham veri değişmez). Tablolar kur_kelime'den basılır:
//   betikteki dönüşüm Python ic_terim + prototip_cevir ile birebir aynı olmalı.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import vm from 'node:vm';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { k22Eski, k22Yeni } from './_ka22.mjs';

const KOK = process.env.TEK_KOK || path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const oku = (f) => readFileSync(path.join(KOK, k22Yeni(f)), 'utf8');
const betikler = (f) => [...oku(f).matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]);
// Görünür iç terim: ekten bağımsız gövde (kur_kelime.IC_TERIM_GOVDE) + "prototip" (yayin-ic-iz PROTO); Türkçe harf duyarlı, \b yok.
const GOVDE = /(?<![A-Za-zÇĞİÖŞÜçğıöşü])(?:[Ff]iş(?!ek|e?k[a-zçğıöşü])|FİŞ|[Bb]aşsız)|[İi]şçi oturum|[Ee]ylem defter/gu;
const PROTO = /(?<![\p{L}\p{N}_/.\-])(?:Prototip|prototip|PROTOT[İI]P)\p{Ll}*(?![\p{L}\p{N}_/\-]|\.[A-Za-z])/gu;
const kalan = (s) => [...(s.match(GOVDE) || []), ...(s.match(PROTO) || [])];

function icTerimAl(betik) {
  const satir = betik.split('\n').find((x) => x.startsWith('  var IC_TR='));
  assert.ok(satir, 'betikte icTerim tanımı yok');
  const ctx = {};
  vm.runInNewContext(satir + '\nthis.f=icTerim;', ctx);
  return ctx.f;
}
const ANA = (f) => betikler(f).find((b) => b.includes('RC_HAREKET={'));
const AJAN = (f) => betikler(f).find((b) => b.includes('RC_AJAN={'));

const KIRMIZI = [
  ['denetçi değişikliği fişiyle karşılaştırdı', 'denetçi değişikliği kontrol etti'],   // kur_kelime.IC_TERIM kalıbı (basılı sayfayla aynı söz)
  ['Başsız oturumu', 'Kendi başına koşusu'],
  ['prototipte', 'örnekte'],
  ['kuralı fişte yazılı', 'kuralı iş emrinde yazılı'],
  ['işin fişiyle', 'işin göreviyle'],
  ['FİŞİ okundu · Fişler · fişlerini', 'GÖREVİ okundu · Görevler · görevlerini'],
  ['fiş 20260928-0738 uygulandı', 'görev uygulandı'],
  ['182 fiş', '182 yazılı görev'],
  ['başsız kaldı', 'kendi başına kaldı'],
  ['eylem defterinde', 'iş kaydında'],
  ['Prototip dalı · PROTOTİP · prototipleri', 'Deneme dalı · ÖRNEK · örnekleri'],
  ['ek bir prototip üretildi', 'ek bir örnek üretildi'],
  ['açık değişiklik fişleri, kesin kararlar', 'açık değişiklik görevleri, kesin kararlar'],
];
// Dokunulmayanlar: afiş · fişek · varlık yolu ve kod adı · İngilizce metin · tanınmayan ek (kapı sayar, betik uydurmaz)
const YESIL = ['afişte fişek', 'PROTOTİPİ', '/prototip/asistan.css', 'kur_prototip.py', 'prototip.mjs', 'checked a change against its brief', 'Recla 7/24', ''];

for (const [ad, f, b] of [['/robots/hareket ana', 'robots/hareket/index.html', ANA], ['/robots/hareket ajan', 'robots/hareket/index.html', AJAN],
  ['/robots canlı kutu', 'robots.html', ANA]]) {
  test(`${ad}: icTerim kırmızı örnekleri çevirir, yeşilleri olduğu gibi bırakır`, () => {
    const icTerim = icTerimAl(b(f));
    for (const [g, c] of KIRMIZI) assert.equal(icTerim(g), c, g);
    for (const g of YESIL) assert.equal(icTerim(g), g, g);
    assert.equal(icTerim(null), null);
  });
}

test('betik çağrı noktaları: satır metni, konuşma özeti, ajan özeti ve log adımı icTerim\'den geçer', () => {
  for (const f of ['robots/hareket/index.html', 'robots.html']) {
    const a = ANA(f);
    assert.ok(a.includes('icTerim(icMaske(l==="en"?r.en:r.tr))') && a.includes('var ozm=icTerim(icMaske(r.ozet));'), f);
  }
  const j = AJAN('robots/hareket/index.html');
  assert.ok(j.includes('el("li","ha-adim",icTerim(k.ozet))') && j.includes('(a[2]?" · "+icTerim(a[2]):"")'));
});

test('tek kaynak: betik dönüşümü Python ic_terim + prototip_cevir ile birebir (ek tablosunun her biçimi + canlı örnekler)', () => {
  const kod = `
import json, sys
sys.path.insert(0, 'tools/kur')
import kur_kelime as K
k = []
for e in K._FIS_EK:
    for kok in ('fiş', 'Fiş', 'FİŞ'):
        k += [kok + (e.replace('i', 'İ').upper() if kok == 'FİŞ' else e) + ' x', 'bu ' + kok + e + '.']
for e in K._PROTO_EK:
    for kok in ('prototip', 'Prototip', 'PROTOTİP'):
        k.append('bir ' + kok + (e.replace('i', 'İ').upper() if kok == 'PROTOTİP' else e) + ' hazır')
k += [a for a, _ in K.IC_TERIM] + [a for a, _ in K.PROTOTIP_KALIP]
k += ['fişleriyse', 'Fişek', '12 fiş, 3 fişte', 'fiş 20261001 ile', 'başsızlar', 'Başsız', 'prototipçi', 'prototip-2', 'x/prototip']
print(json.dumps([[s, K.prototip_cevir(K.ic_terim(s))] for s in k], ensure_ascii=False))`;
  const r = spawnSync('python3', ['-c', kod], { cwd: KOK, encoding: 'utf8', timeout: 60000 });
  assert.equal(r.status, 0, r.stderr);
  const cift = JSON.parse(r.stdout);
  assert.ok(cift.length > 150, String(cift.length));
  for (const f of ['robots/hareket/index.html', 'robots.html']) {
    const icTerim = icTerimAl(ANA(f));
    const fark = cift.filter(([g, c]) => icTerim(g) !== c).map(([g, c]) => `${g} → ${icTerim(g)} (Python: ${c})`);
    assert.deepEqual(fark, [], f);
  }
});

// Canlı /robots/hareket-tam.json'dan (2 Eki 22:13 okuması) görünür iç terim taşıyan satır metinleri: 85 satır + 4 özet.
const CANLI = [
  'değişikliği fişiyle karşılaştırdı',
  'Oturum değişimi için devir yazıldı: uçuştaki beş asistan robotun talimatları döküm kaydından birebir çıkarıldı, açık değişiklik fişleri, kesin kararlar ve sıradaki işler yeni oturumun ilk okuyacağı yere kondu.',
  'Pil gözlerin içindeki şimşeklerin pillerle birlikte dönmediği ek bir prototip üretildi.',
  'Her eylemin denetlenebilir kaydı ilkesi beş yayın sayfasına uygulanmak üzere kayda alındı; her sayfa için ayrı iş fişi yazıldı.',
  'Site vurgu renginin iki aday arasında seçilmesi için canlı bir sayfa üzerinde karşılaştırmalı bir prototip hazırlandı.',
];

function kos(cevap) {
  const f = 'robots/hareket/index.html', betik = ANA(f);
  const el = (ad) => ({ ad, textContent: '', cocuk: [], a: {}, className: '', classList: { add() {}, remove() {} },
    appendChild(c) { this.cocuk.push(c); return c; }, removeChild(c) { this.cocuk = this.cocuk.filter((x) => x !== c); },
    get firstChild() { return this.cocuk[0] || null; }, setAttribute(k, v) { this.a[k] = v; }, removeAttribute(k) { delete this.a[k]; } });
  const metin = (e) => (typeof e === 'string' ? e : (e.textContent || '') + e.cocuk.map(metin).join('') + Object.values(e.a).join(' '));
  const gunler = el('div');
  const K = { getAttribute: (a) => (a === 'data-hk-kip' ? 'tam' : '/robots/hareket-tam.json'), querySelectorAll: () => [],
    querySelector: (q) => (q === '[data-hk-gunler]' ? gunler : null) };
  const document = { hidden: false, documentElement: { lang: 'tr' }, addEventListener() {}, querySelector: (q) => (q === '[data-hk]' ? K : null),
    querySelectorAll: () => [], createElement: (ad) => el(ad), createTextNode: (t) => t };
  let bitti; const tamam = new Promise((r) => { bitti = r; });
  const ctx = { document, console: { error() {}, info() {} }, Intl, Date, Math, JSON, String, Object, isNaN, Array, Number, setInterval() {},
    fetch: () => { const p = Promise.resolve({ ok: true, headers: { get: () => null }, json: () => Promise.resolve(cevap) }); p.finally(() => setTimeout(bitti, 0)); return p; } };
  ctx.window = ctx;
  vm.runInNewContext(betik, ctx);
  return tamam.then(() => new Promise((r) => setTimeout(r, 0))).then(() => metin(gunler));
}

test('canlı liste: hareket-tam biçimli cevaptaki iç terim ve "prototip" görünür metinde 0 (ham veri değişmez)', async () => {
  const anlik = JSON.parse(oku('tools/kur/hareket-son.json'));
  const simdi = new Date().toISOString();
  const ornek = anlik.son.find((r) => r.robot === 'organizasyon') || anlik.son[0];
  const son = [{ ...ornek, robot: 'organizasyon', tr: CANLI[0], en: 'checked a change against its brief', zaman: simdi, kanit_yolu: null, ozet: null, sonuc: 'gecti' },
    ...CANLI.slice(1).map((o) => ({ ...ornek, robot: 'sef', tr: 'konuşmada karar', en: 'decision in conversation', zaman: simdi, kanit_yolu: null,
      ozet: o, kaynak: anlik.son.find((r) => r.ozet)?.kaynak ?? 'konusma', tur: 'konusma', sonuc: 'kaydedildi' }))];
  const cevap = { ...anlik, surum: 1, son, son_yazim: simdi, simdi };
  const ham = JSON.stringify(cevap);
  assert.ok(kalan(ham).length >= 5, 'kırmızı veri iç terim taşımıyor');
  const gorunen = await kos(cevap);
  assert.ok(gorunen.includes('denetçi') && gorunen.includes('ek bir örnek üretildi'), gorunen.slice(0, 400));
  assert.deepEqual(kalan(gorunen), []);
  assert.equal(JSON.stringify(cevap), ham, 'ham veri değişti');
});
