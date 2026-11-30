// /app kabuğu kurulum listesi (KİKS §ET2 · §EE · §EG · fiş 0952 EK 37): eski kabuğun «Kurulum listesi» yeni kabukta Ayarlar › Kurulum listesi
// penceresinde. Adımlar kayıttan hesaplanır (hepsi otomatik). İlk adımın altında yol satırı (Kaynak İzi çipli), nişan satırı (çipsiz, §EG1;
// çıktı yokken yol satırı varsa çizilmez, yoksa durum satırı, çıktı varsa hüküm kalıbı dolar, §EG2) ve ipucu. Girişsizde örnek, okuma 0.
//   node --test test/app-kabuk-kurulum.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import vm from 'node:vm';

const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const oku = (f) => readFileSync(path.join(KOK, f), 'utf8');
const KABUK = 'app/index.html', KUR = 'assets/app-kabuk-kurulum.js', CLAUDE = 'assets/app-kabuk-claude.js';
const ESKI = '_arsiv/app-20261019/index.html';
const fn = (s, ad) => { const i = s.indexOf('function ' + ad + '('); if (i < 0) return ''; const j = s.indexOf('\n  }\n', i); return s.slice(i, j < 0 ? undefined : j + 4); };

export function kurulumIz({ h, m, c }) {
  const s = [];
  if (!/<script src="\/assets\/app-kabuk-kurulum\.js" defer><\/script>\n(?:<script src="\/assets\/[\w-]+\.js" defer><\/script>\n)*<script src="\/assets\/app-kabuk-claude\.js" defer><\/script>/.test(h)) s.push('kurulum betiği kabukta yok');
  if (!/data-sayfa="uc"[^\n]*<button type="button" class="a-sayfa-satir" data-kutu-ac="kurulum">Kurulum listesi<\/button>/.test(h)) s.push('Ayarlar sayfasında Kurulum listesi satırı yok');
  if (!/data-kutu-pencere="kurulum"[^\n]*<h2 class="a-orta-bas">Kurulum listesi<\/h2><div data-kurulum><\/div>/.test(h)) s.push('Kurulum listesi penceresi yok');
  if (!/kurulumCiz\(v\);/.test(fn(c, 'ciz')) || (c.match(/ayarCiz\(null\); kurulumCiz\(null\);/g) || []).length !== 2) s.push('kurulum açılışa bağlı değil (girişli ya da örnek kip)');
  // modül kayıt okumaz/yazmaz: yalnız verilen kaydı çizer
  if (/O\.iste|fetch\(|XMLHttpRequest|localStorage|\.K\./.test(m)) s.push('kurulum modülü kayıt okuyor/yazıyor');
  // §EG1: çip yalnız yol satırında, nişan satırı çipsiz
  const k = fn(m, 'Kurulum');
  const nisan = (k.match(/if \(x\.nisan\)[^\n]*/) || [''])[0], yol = (k.match(/if \(x\.bilgi\)[^\n]*/) || [''])[0];
  if (/Kaynak İzi|a-kurulum-cip/.test(nisan)) s.push('nişan satırında Kaynak İzi çipi (§EG1)');
  if (!/'a-kurulum-cip', 'Kaynak İzi'/.test(yol)) s.push('yol satırında Kaynak İzi çipi yok');
  // §EG2: çıktı yokken yol satırı varsa nişan satırı çizilmez, yoksa durum satırı
  if (!/return yol \? '' : NISAN\.durum;/.test(fn(m, 'nisanSatiri'))) s.push('nişan satırı §EG2 sırasıyla değil');
  // elle işaretleme yok: adım tıklanmaz, hepsi otomatik
  if (/addEventListener|onclick|<button/.test(k)) s.push('kurulum adımı elle işaretlenebilir');
  if (/(?<!\p{L})lead|Lead/u.test(m.replace(/\/\*[\s\S]*?\*\//g, ''))) s.push('görünür metinde "lead" (§EC)');
  // tek alan (recla-bilinc#829 · #441 «adres dışında zorunlu alan 0»): eksik işletme bandı adres kayıtlıysa kalkar
  if (!/eksik\.hidden = !ornek && !!\(i\.site \|\| \(i\.ad && i\.icp && i\.sehir\)\);/.test(fn(c, 'ayarCiz'))) s.push('eksik işletme bandı adresle kalkmıyor (tek alan)');
  return s;
}
const dosyalar = () => ({ h: oku(KABUK), m: oku(KUR), c: oku(CLAUDE) });

test('kurulum zinciri: Ayarlar › Kurulum listesi · girişli ve örnek kipte çizilir · kayıt okuma 0 · nişan çipsiz · §EG2 sırası', () => {
  assert.deepEqual(kurulumIz(dosyalar()), []);
});

test('kırmızı: betik yok · satır yok · pencere yok · açılışa bağlı değil · modül okur · nişan çipli · yol çipsiz · §EG2 bozuk · elle işaret · "lead" → RET', () => {
  const t = dosyalar();
  const R = [
    { h: t.h.replace('<script src="/assets/app-kabuk-kurulum.js" defer></script>\n', '') },
    { h: t.h.replace('<button type="button" class="a-sayfa-satir" data-kutu-ac="kurulum">Kurulum listesi</button>', '') },
    { h: t.h.replace('<div data-kurulum></div>', '') },
    { c: t.c.replace('    kurulumCiz(v);\n', '') },
    { c: t.c.replace('ornekOnay(); ayarCiz(null); kurulumCiz(null); }', 'ornekOnay(); ayarCiz(null); }') },
    { m: t.m.replace('function liste(v) {', 'function liste(v) { O.iste(\'owners\');') },
    { m: t.m.replace("var n = el('small', 'a-kurulum-bilgi', x.nisan);", "var n = el('small', 'a-kurulum-bilgi', x.nisan); n.appendChild(el('span', 'a-kurulum-cip', 'Kaynak İzi'));") },
    { m: t.m.replace("b.appendChild(el('span', 'a-kurulum-cip', 'Kaynak İzi')); ", '') },
    { m: t.m.replace("return yol ? '' : NISAN.durum;", 'return NISAN.durum;') },
    { m: t.m.replace("li.setAttribute('data-adim', x.id);", "li.setAttribute('data-adim', x.id); li.addEventListener('click', function () { x.tamam = !x.tamam; });") },
    { m: t.m.replace("'Mesaj gidecek ilk liste'", "'İlk lead listesi'") },
    { c: t.c.replace('!!(i.site || (i.ad && i.icp && i.sehir))', '!!(i.ad && i.icp && i.sehir)') },
  ];
  for (const [i, d] of R.entries()) {
    const b = { ...t, ...d };
    assert.ok(Object.keys(d).some((k) => b[k] !== t[k]), `kırmızı ${i + 1} kurulamadı`);
    assert.ok(kurulumIz(b).length >= 1, `kırmızı ${i + 1} yakalanmadı`);
  }
});

test('metinler: eski kabuktan birebir (arşiv) · adaylardan birebir (U4-C · U2-A · U2-H1 · Y5-E)', () => {
  const m = oku(KUR), e = oku(ESKI);
  for (const x of ['Kurulum listesi', 'İşletme kaydı', 'İlk taslağı onayla', 'otomatik', 'adım', 'Yol seçmen gerekmez: müşteri bulma işi senin işine göre kurulur, yönü Recla belirler.']) {
    assert.ok(m.includes(x) || oku(KABUK).includes(x), 'kabukta yok: ' + x); assert.ok(e.includes(x), 'eski kabukta yok: ' + x);
  }
  assert.ok(m.includes("'Mesaj gidecek ilk liste'"));
  assert.ok(m.includes("durum: 'Müşterilerini nerede bulacağını Recla seçiyor; hazır olunca burada yazar.'"));
  assert.ok(m.includes("hukum: 'Recla\\'nın seçimi: müşterin ████; anlatacağımız dert ████. Mesajlar buna göre hazırlanır.'"));
  assert.ok(m.includes("var IPUCU = 'İpucu: İşini müşterine anlattığın gibi yaz, tek satır yeter.';"));
});

// ── sanal ortam: gerçek kurulum modülü ──
function oge(t) {
  return { tagName: t, children: [], attrs: {}, className: '', _m: '',
    get textContent() { return this._m + this.children.map((c) => c.textContent).join(''); }, set textContent(v) { this._m = String(v); this.children = []; },
    appendChild(c) { this.children.push(c); return c; }, setAttribute(k, v) { this.attrs[k] = String(v); }, getAttribute(k) { return this.attrs[k] ?? null; } };
}
const tumu = (e) => [e, ...(e.children || []).flatMap(tumu)];
function ortam() {
  const w = {};
  vm.runInNewContext(oku(KUR), { window: w, document: { createElement: oge, createTextNode: (x) => { const o = oge('#text'); o._m = String(x); return o; } }, String });
  return w.RC_KABUK_KURULUM;
}

test('nişan satırı (§EG2): çıktı → hüküm yuvaları dolar · yol satırı varken çıktısız → yok · yol satırı yokken → durum satırı · yarım çıktı = yok', () => {
  const U = ortam();
  assert.equal(U.nisanSatiri({ musteri: 'diş klinikleri', dert: 'boş koltuk saatleri' }, U.YOL), "Recla'nın seçimi: müşterin diş klinikleri; anlatacağımız dert boş koltuk saatleri. Mesajlar buna göre hazırlanır.");
  assert.equal(U.nisanSatiri(null, U.YOL), '');
  assert.equal(U.nisanSatiri(null, ''), U.NISAN.durum);
  assert.equal(U.nisanSatiri({ musteri: 'diş klinikleri', dert: '  ' }, ''), U.NISAN.durum);
  // kırmızı: çıktıdaki "$&" düz metin kalır (replace kalıbı olarak yorumlanmaz), yuva kalmaz
  const x = U.nisanSatiri({ musteri: 'A $& B', dert: "$'" }, U.YOL);
  assert.ok(x.includes('müşterin A $& B;') && x.includes("dert $'.") && !x.includes('████'), x);
});

test('liste: girişsiz → hepsi açık · eksik kayıt → ilk adım açık · müşteri + onaylanmış karar → 3/3', () => {
  const U = ortam();
  const say = (l) => l.filter((x) => x.tamam).length;
  assert.equal(say(U.liste(null)), 0);
  assert.equal(U.liste(null).map((x) => x.id).join(','), 'u1,u2,u5');
  const eksik = U.liste({ owner: { ozet: 'temizlik', tur: '', sehir: 'Kadıköy' }, musteri: [], ciktilar: [] });
  assert.equal(eksik[0].tamam, false); assert.equal(say(eksik), 0);
  const tam = U.liste({ owner: { ozet: 'temizlik', tur: 'kuaförler', sehir: 'Kadıköy' }, musteri: [{ ad: 'x' }], ciktilar: [['a', 'onaylandı', 'tik']] });
  assert.equal(say(tam), 3);
  // tek alan (recla-bilinc#829): yalnız web sitesi adresi kayıtlı yeni kişi → işletme kaydı adımı tamam
  assert.equal(U.liste({ owner: { ozet: '', tur: '', sehir: '', site: 'https://firmam.com' }, musteri: [], ciktilar: [] })[0].tamam, true);
  assert.equal(U.liste({ owner: { ozet: '', tur: '', sehir: '', site: '' }, musteri: [], ciktilar: [] })[0].tamam, false);
  // kırmızı: yalnız reddedilmiş karar ilk taslak onayı sayılmaz
  assert.equal(U.liste({ owner: { ozet: 'a', tur: 'b', sehir: 'c' }, musteri: [], ciktilar: [['a', 'reddedildi', 'x']] })[2].tamam, false);
});

test('çizim: örnek işareti girişsizde · çip yalnız yol satırında (1) · çıktısız nişan satırı yok · çıktılı nişan satırı çipsiz · sayaç', () => {
  const U = ortam();
  const k1 = oge('div'); U.Kurulum(k1, null);
  assert.ok(tumu(k1).some((x) => x.attrs['data-ornek'] === 'kurulum'));
  assert.equal(tumu(k1).find((x) => x.attrs['data-kurulum-say']).attrs['data-kurulum-say'], '0/3');
  assert.equal(tumu(k1).filter((x) => x.className === 'a-kurulum-cip').length, 1);
  assert.equal(tumu(k1).filter((x) => x.attrs['data-yer'] === 'dz1-nisan').length, 0);
  assert.match(k1.textContent, /İpucu: İşini müşterine anlattığın gibi yaz/);
  assert.equal((k1.textContent.match(/otomatik/g) || []).length, 3);
  const k2 = oge('div');
  U.Kurulum(k2, { owner: { ozet: 'a', tur: 'b', sehir: 'c' }, musteri: [{}], ciktilar: [], nisan: { musteri: 'diş klinikleri', dert: 'boş saatler' } });
  assert.ok(!tumu(k2).some((x) => x.attrs['data-ornek']));
  const n = tumu(k2).find((x) => x.attrs['data-yer'] === 'dz1-nisan');
  assert.ok(n && /müşterin diş klinikleri/.test(n.textContent));
  assert.equal(tumu(n).filter((x) => x.className === 'a-kurulum-cip').length, 0);
  assert.equal(tumu(k2).find((x) => x.attrs['data-kurulum-say']).attrs['data-kurulum-say'], '2/3');
});
