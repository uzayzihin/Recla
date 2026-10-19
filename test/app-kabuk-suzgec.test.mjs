// /app kabuk süzgeci (KİKS §EC2): kart kapısının süzgeci (/robots kamu_kart §DN · §EA) kabuğun görünür dizgelerine uygulanır.
// Yasak: iç adlar (§CH3: aday · prototip · ulaşım · ödev · büyütme · yol bulma · upsell) · "lead" · "segment" · fiyat deseni (§BV1c) · "ürün" (§DX2).
// Kavramın kamu adı "müşteri" (§EC1). Anlamı değişen ya da karşılığı olmayan yerler SM yazım sürecindedir (§DX): SM_BEKLIYOR'da gerekçesiyle durur;
// listede olmayan her yeni geçiş RET. Kırmızı örnek: «Adaylar» RET · «Müşteriler» GEÇER.
//   node --test test/app-kabuk-suzgec.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { createHash } from 'node:crypto';

const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const oku = (f) => readFileSync(path.join(KOK, f), 'utf8');
// KİKS §EE2: ders kaynak kimlikleri kamu metninde 0. Tanım tools/kur/gizlilik.py KIMLIK ile aynı: 8 harf (büyük + küçük + rakam) ya da
// rakamsız gerçek kimlik listesi (gizlilik-rakamsiz-kimlik.json) · ayrıca 26 harflik uzun kimlik. Logo yazısı (>KPnYjr42</text>) muaf (gizlilik.MUAF).
const RAKAMSIZ = JSON.parse(oku('tools/kur/gizlilik-rakamsiz-kimlik.json'));
const KIMLIK = new RegExp('(?<![\\w$#/.\\\\-])(?:(?=[A-Za-z0-9]{8}(?![\\w$-]))(?=[A-Za-z0-9]*[a-z])(?=[A-Za-z0-9]*[A-Z])(?=[A-Za-z0-9]*\\d)[A-Za-z0-9]{8}|' + RAKAMSIZ.join('|') + '|[0-9A-Z]{26})(?![\\w$-])', 'g');
// Bilinen ders kimliği (ders haritasındaki 6248 kimliğin sha256 özeti, tools/kur/kur_kimlik_ozet.py) her biçimde kimliktir: kod biçimi
// (#X · .X · X-1 · X= · X( · x.X · {X:}) dahil (denetçi #203 r2 B2). Biçimden yakalanan ama listede olmayan ad yalnız kod biçiminde ya da
// "harf + sonda rakam" sürüm/model adıysa (iPhone15 · MacBook2) kimlik sayılmaz; harita yenilenmeden gelen yeni kimlik biçimden yine yakalanır.
const KIMLIK_OZET = new Set(JSON.parse(oku('tools/kur/gizlilik-kimlik-ozet.json')));
const bilinenKimlik = (w) => KIMLIK_OZET.has(createHash('sha256').update(w).digest('hex').slice(0, 16));
const SEKIZ = /(?<![A-Za-z0-9])[A-Za-z0-9]{8}(?![A-Za-z0-9])/g;
const SURUM_ADI = /^[A-Za-z]+\d+$/;
// Kod adı yalnız kod biçiminde: bildirim/özellik erişimi/karşılaştırma öncesi · bitişik çağrı "(" · ".ad" · atama · nesne anahtarı "{x:".
// Cümle sonu noktalaması ("XWobK9US." · "XWobK9US:" · "XWobK9US (") kimliktir (denetçi #203 B).
const kimlikKodMu = (h, a, b) => {
  const once = h.slice(Math.max(0, a - 16), a), sonra = h.slice(b, b + 3);
  if (/(?:const|let|var|function|class)\s+$|\.$|[!=]==?\s*['"`]$|animation(?:-name)?:\s*$/.test(once)) return true;
  if (/^\(|^\.[\w$]|^\s*=(?!=)/.test(sonra)) return true;
  return /[{,]\s*$/.test(once) && /^\s*:/.test(sonra);
};

const TERIM = /(?<![\p{L}\p{N}_$.@/|-])((?:[Aa]day|[Ll]ead|[Ss]egment|SEGMENT|[Üü]rün|[Pp]rototip|[Uu]laşım|[Öö]dev|[Uu]psell)[\p{L}']*|[Bb]üyütme(?![\p{L}])|[Yy]ol bulma)(?![\p{L}\p{N}_$])/gu;   // cümle sonu . ? ( sonrası da terim (denetçi #202); kod biçimi kodMu'da
// kamu_kart.py FIYAT deseninin para kısmı. Kabukta yüzde kalıbı (CSS genişliği "40%") ve "$1" geri başvurusu fiyat değildir → dışarıda.
const FIYAT = /\d[\d.,]*\s*(?:\$|₺|€|£|tl\b|usd\b|dolar|lira|euro)|[₺€£]\s*\d|\$\s*\d[\d.,]*\d|(?:binlerce|milyon|milyar|çeyrek milyon)\s+(?:dolar|lira|\$)/giu;
// görünür olmayan: stil blokları · JSON-LD · yorumlar · keywords meta · sınıf adları · dosya yolları
const GIZLI = [/<style[^>]*>[\s\S]*?<\/style>/g, /<script type="application\/ld\+json"[^>]*>[\s\S]*?<\/script>/g, /\/\*[\s\S]*?\*\//g, /<!--[\s\S]*?-->/g,
  /<meta name="keywords"[^>]*>/g, /class(?:Name)?="[^"]*"/g, /(?:src|href|srcset|srcSet)="[^"]*"/g, /fetch\("[^"]*"/g, />KPnYjr42<\/text>/g];

// SM §DX bekleyenler (değişmez): bağlam alt dizesi → gerekçe. Her biri kaynakta birebir bulunmalı.
export const SM_BEKLIYOR = [
  ['<h1>Recla sana <em>aday bulur</em>', 'h1: anlam değişir'],
  ['<h1>Adayını bulur, mesajını yazar', 'h1: anlam değişir'],
  ['"Kazanıldı": "İş ortağın olmuş aday"', 'huni etiketi: "iş ortağın olmuş müşteri" çelişir'],
  ['"Aiming leads"', 'İngilizce durum etiketi'],
  ['"Hedef segment netleştiriliyor"', 'segment: karşılığı yok'],
  ['segment uyumu', 'segment: karşılığı yok'],
  ['lead update', 'araç eylemi adı (İngilizce)'],
  [', segment ${m.tur', 'Recla bağlam öneki: segment alanı'],
  ['Görsel at: ürün fotoğrafımı analiz et', 'iş ortağının ürünü: karşılığı yok'],
  ['Ürün/menü/fiyat seviyesi', 'iş ortağının ürünü (araştırma istemi): karşılığı yok'],
  ['"Prototip: akış ve renk"', 'yalnız çerçeve/karşılaştırma kipinde görünen ayar'],
  ['satiraKaydir("Prototip: akış ve renk")', 'aynı ayarın kaydırma çağrısı'],
  ['"Örn: Aylık 4.500₺ / Tek seferlik 25.000₺"', 'iş ortağının kendi fiyat örneği (satış DNA formu yer tutucusu), Recla fiyatı değil'],
  ['para: "Aylık paket · işletme başına 1.500 ₺"', 'karşılama iş fikri: iş ortağının teklif fiyatı'],
  ['para: "Ayda 12 gönderi · 4.000 ₺"', 'karşılama iş fikri: iş ortağının teklif fiyatı'],
  ['para: "Kurulum 5.000 ₺ + aylık abonelik 500 ₺"', 'karşılama iş fikri: iş ortağının teklif fiyatı'],
  ['para: "4 oturumluk paket · 2.400 ₺"', 'karşılama iş fikri: iş ortağının teklif fiyatı'],
  ['para: "Kurulum 3.000 ₺ + aylık 750 ₺"', 'karşılama iş fikri: iş ortağının teklif fiyatı'],
  ['[["0", "0 ₺"], ["1000", "1.000 ₺ altı"]', 'karşılama bütçe seçeneği: iş ortağının reklam bütçesi'],
];
// KOD/VERİ (görünür değil): satır başı → atlanır
const KOD_SATIR = ['const F5_KURAL = ', '  const foundLeads = '];

function gorunurAralik(h) {
  const maske = new Uint8Array(h.length);
  for (const rx of GIZLI) for (const m of h.matchAll(rx)) maske.fill(1, m.index, m.index + m[0].length);
  for (const k of KOD_SATIR) { const i = h.indexOf(k); if (i >= 0) maske.fill(1, i, h.indexOf('\n', i)); }
  return maske;
}
// Parametre yalnız çağrı listesinde: "f(" ile terim arasında yalnız ad · nokta · boşluk · virgül. Dizge ya da metin içindeki virgüllü liste
// ("Sohbet, aday, sistem") ve parantez ("(aday)") koddan sayılmaz (denetçi #202 r2).
const parametreMi = (h, a) => /[\w$]\([\w$.\s,]*$/.test(h.slice(Math.max(0, a - 80), a));
function kodMu(h, a, b, w) {
  const once = h.slice(Math.max(0, a - 14), a), sonra = h.slice(b, b + 3);
  if (/^\(|^\.[\p{Ll}_$]|^\[|^\?\./u.test(sonra)) return true;                                  // bitişik çağrı · özellik (küçük harfle) · dizin · ?.
  if (/^\s*:/.test(sonra) && /[{,]\s*$/.test(once)) return true;                                   // nesne anahtarı
  if ((/(?:const|let|var|function)\s+$/.test(once) || parametreMi(h, a)) && /^\s*[,)=]/.test(sonra)) return true; // değişken/parametre
  if (/[A-Z_]/.test(w.slice(1))) return true;                                                         // camelCase / ALT_CIZGI
  const q = h.slice(Math.max(0, a - 40), a).match(/["'`]([a-z0-9_-]*)$/), r = h.slice(b, b + 40).match(/^([a-z0-9_-]*)["'`]/);
  return !!(q && r && /^[a-z0-9_-]+$/.test(q[1] + w + r[1]));                                       // salt-ad dizge ("ekle-aday")
}
export function kabukSuz(h) {
  const maske = gorunurAralik(h), sm = SM_BEKLIYOR.map(([k]) => { const i = h.indexOf(k); return [i, i + k.length]; });
  const ret = [], bekleyen = [], dolu = SM_BEKLIYOR.map(() => 0);
  for (const rx of [TERIM, FIYAT]) for (const m of h.matchAll(rx)) {
    const a = m.index, b = a + m[0].length;
    if (maske[a] || (rx === TERIM && kodMu(h, a, b, m[0]))) continue;
    const bag = h.slice(Math.max(0, a - 30), b + 20).replace(/\s+/g, ' ');
    const k = sm.findIndex(([i, j]) => i >= 0 && i <= a && a < j);
    if (k >= 0) { dolu[k]++; bekleyen.push(`${m[0]} · ${bag}`); } else ret.push(`${m[0]} · ${bag}`);
  }
  ret.push(...kimlikIz(h, maske));
  return { ret, bekleyen, bos: SM_BEKLIYOR.filter((_, k) => !dolu[k]).map(([x]) => x) };
}
export function kimlikIz(h, maske = gorunurAralik(h)) {
  const s = [];
  const yaz = (w, a, b) => s.push(`kaynak kimliği ${w} · ${h.slice(Math.max(0, a - 30), b + 20).replace(/\s+/g, ' ')}`);
  for (const m of h.matchAll(SEKIZ)) if (!maske[m.index] && bilinenKimlik(m[0])) yaz(m[0], m.index, m.index + 8);
  for (const m of h.matchAll(KIMLIK)) {
    const a = m.index, b = a + m[0].length;
    if (maske[a] || (m[0].length === 8 && bilinenKimlik(m[0])) || kimlikKodMu(h, a, b) || SURUM_ADI.test(m[0])) continue;
    yaz(m[0], a, b);
  }
  return s;
}

const SAYFA = 'app/index.html';

test('EC2 · /app kabuğunun görünür dizgelerinde iç ad · lead · segment · ürün · fiyat deseni 0 (SM bekleyenler hariç)', () => {
  const h = oku(SAYFA), { ret } = kabukSuz(h);
  assert.deepEqual(ret, []);
});

test('EC2 · SM bekleyen listesi güncel: her girdi kaynakta birebir var ve en az bir geçiş taşıyor (bayat liste RET)', () => {
  const h = oku(SAYFA);
  for (const [k, neden] of SM_BEKLIYOR) assert.ok(h.includes(k), `SM listesinde kaynakta olmayan girdi: ${k} (${neden})`);
  assert.deepEqual(kabukSuz(h).bos, [], 'SM listesinde artık geçiş taşımayan girdi (liste bayat: çıkar)');
});

test('EC2 kırmızı: «Adaylar» RET · «Müşteriler» GEÇER · lead / segment / ürün / fiyat / prototip eklenince RET', () => {
  const h = oku(SAYFA), kok = (x) => kabukSuz(h.replace('<span>Müşteriler</span>', `<span>${x}</span>`)).ret.length;
  assert.ok(h.includes('<span>Müşteriler</span>'));
  assert.equal(kok('Müşteriler'), 0);
  for (const x of ['Adaylar', 'Lead ara', 'Yeni segment', 'Ürün kataloğu', 'Ayda 1.500 ₺', 'Prototip', 'Ulaşım', 'Upsell', 'yol bulma']) assert.ok(kok(x) >= 1, `${x} yakalanmadı`);
  // denetçi #202: cümle sonu noktalamasıyla biten terim (mutant 11/11)
  const NOKTALI = ['aday.', 'lead?', 'Hangi lead?', 'en sıcak lead.', 'segment,', 'ürün:', 'aday)', 'lead!', '«aday»', 'lead (yeni)', 'Prototip.'];
  assert.equal(NOKTALI.length, 11);
  for (const x of NOKTALI) assert.ok(kok(x) >= 1, `${x} yakalanmadı`);
  assert.ok(kabukSuz(h.replace('Recla\'dan müşteri iste', 'Recla\'dan aday iste')).ret.length >= 1, 'aria-label içindeki aday yakalanmadı');
  // denetçi #202 r2: virgüllü liste · parantez · dizge içi liste · büyük harfle başlayan "nokta + sözcük" metindir (mutant 9/9)
  for (const x of ['Sohbet, aday, sistem', '(aday)', '<p>Bugün: müşteri, lead, mesaj</p>', 'lead.Sayılarla', 'lead', 'Hangi aday?', 'lead = yeni']) assert.ok(kok(x) >= 1, `${x} yakalanmadı`);
  const yer = 'placeholder="Sohbet, müşteri, sistem, ekran"', istem = '{cmd: "/musteri", label: "Müşteri ara", prompt: "Müşteri bulmaya başla"}';
  assert.ok(h.includes(yer) && h.includes(istem));
  assert.ok(kabukSuz(h.replace(yer, 'placeholder="Sohbet, aday, sistem, ekran"')).ret.length >= 1, 'yer tutucu virgüllü liste yakalanmadı');
  assert.ok(kabukSuz(h.replace(istem, istem.replace('prompt: "Müşteri bulmaya başla"', 'prompt: "Sıcak müşteri, lead, takip"'))).ret.length >= 1, 'istem dizgesindeki liste yakalanmadı');
  assert.ok(kabukSuz(h.replace('Recla\'dan müşteri iste', 'Yeni aday, hemen')).ret.length >= 1, 'aria-label virgüllü aday yakalanmadı');
  // kod adları yanlış alarm vermez
  assert.equal(kabukSuz('<script>const lead = 1; x.lead; adayGuncelle(); f(lead, 2); y = {aday: 1}; z("ekle-aday"); lead.id; lead(1); leads[0]; m?.lead?.ad</script>').ret.length, 0);
});

test('EE2 · /app görünür dizgelerinde ders kaynak kimliği 0 (kabuk + kardeş sayfalar + eski uygulama); kırmızı örnekler RET', () => {
  for (const f of ['app/index.html', 'app/uygulama/index.html', 'app/moduller/index.html', 'app/hesaplar/index.html', 'app/mentor/index.html', 'app/runkeyboard/index.html', 'app/ekip/index.html'])
    assert.deepEqual(kimlikIz(oku(f)), [], f);
  const h = oku(SAYFA), ek = (x) => kimlikIz(h.replace('<span>Müşteriler</span>', `<span>${x}</span>`)).length;
  assert.equal(ek('Müşteriler'), 0);
  const KIRMIZI = ['XWobK9US', 'XWobK9US.', 'XWobK9US:', 'XWobK9US (', 'XWobK9US,', '(XWobK9US)', '«XWobK9US»', 'kaynak: XWobK9US', 'iycsZcQC.', 'gw3Zs3Zn:', 'Kaynak <code>XWobK9US</code> der', '01M3Q6YPVGABCDEFGHJKMNPQRS', '01M3Q6YPVGABCDEFGHJKMNPQRS.'];
  assert.equal(KIRMIZI.length, 13);
  for (const x of KIRMIZI) assert.ok(ek(x) >= 1, `${x} yakalanmadı`);
  for (const x of ['WhatsApp', 'LinkedIn', 'Strategic']) assert.equal(ek(x), 0, `${x} yanlış alarm`);
  assert.equal(kimlikIz('<script>const b64uBayt = 1; x.v2rNabiz(); f = {b64uBayt: 1}; if (n === \'v2rNabiz\') g()</script>').length, 0, 'kod adı yanlış alarm');
  // denetçi #203 r2 B2: bilinen kimlik kod biçiminde de RET (r2'de 6 kaçış) · listede olmayan sürüm/model adı yanlış alarm 0
  const KOD_BICIMI = ['#XWobK9US', 'Kaynak.XWobK9US', 'XWobK9US-1', 'XWobK9US=ders', 'ders XWobK9US(1)', 'x.XWobK9US', '{gw3Zs3Zn: 1}', 'VyrcSmS5'];
  for (const x of KOD_BICIMI) assert.ok(ek(x) >= 1, `${x} yakalanmadı`);
  assert.equal(kimlikIz('<script>f = {gw3Zs3Zn: 1}; x.XWobK9US(); const iycsZcQC = 1</script>').length, 3, 'bilinen kimlik kodda');
  for (const x of ['iPhone15', 'MacBook2', 'Galaxy23']) assert.equal(ek(x), 0, `${x} yanlış alarm`);
  assert.ok(ek('Zq7TkW2x') >= 1, 'listede olmayan kimlik biçimi yine yakalanmalı');
  assert.equal(kimlikIz(oku(SAYFA)).length, 0);
});

// denetçi #203 r1 ✗ · r2 B1: ekrandaki kaynak kodu çipi (class="k") 0 olunca onu anlatan lejant ve ölü CSS de 0; geri gelirse RET.
export function lejantIz(u) {
  const s = [];
  if (/rc-k-lejant/.test(u)) s.push('rc-k-lejant');
  if (/küçük kod/.test(u)) s.push('lejant cümlesi «küçük kod»');
  if (/class(?:Name)?=["']k["']/.test(u)) s.push('kaynak kodu çipi class="k"');
  if (/(?:^|[\s,}>])\.k(?=[\s{:.,])|\.k-balon|@keyframes k-gir/m.test(u)) s.push('.k / .k-balon / k-gir CSS');
  return s;
}
const LEJANT = '    <div class="rc-k-lejant">Cümlelerin yanındaki küçük kod o cümlenin kaynak izi: dayandığı yazılı talimatın kimliği. Üstüne gel ya da dokun, kaydın adını gör. Balonda “bir daha dokun: kaynak izi” çıkarsa bir daha dokun, kaynağın kendi cümlesi açılır.</div>';

test('EE2 · B1: kaynak kodu çipi, onu anlatan lejant ve ölü CSS eski uygulamada 0; kırmızı: biri geri gelirse RET', () => {
  const u = oku('app/uygulama/index.html');
  assert.deepEqual(lejantIz(u), []);
  const stil = u.indexOf('</style>');
  const ekle = (x) => u.slice(0, stil) + x + '\n' + u.slice(stil);
  const KIRMIZI = [
    u.replace('</body>', LEJANT + '\n</body>'),
    ekle('.rc-k-lejant{font:400 11.5px/1.45 var(--v2-yazi);color:var(--dz-ink2);margin:-4px 0 12px}'),
    ekle('.k{font-family:ui-monospace,"SF Mono",Menlo,monospace;font-size:11px}'),
    ekle('.k .k-balon{display:none}'),
    ekle('@keyframes k-gir{from{opacity:0}to{opacity:1}}'),
    u.replace('</body>', '<div>Genelci olma, niş uzmanı ol. <code class="k">ab</code></div>\n</body>'),
  ];
  for (const [i, x] of KIRMIZI.entries()) assert.ok(lejantIz(x).length >= 1, `kırmızı ${i + 1} yakalanmadı`);
  assert.deepEqual(lejantIz(ekle('.kart{color:red} .k-yok-degil{}')), [], 'benzer sınıf adı yanlış alarm');
});

test('EE1 · ölü ipucu kartı (rc-onbintro) yok; nişan bilgi satırı ve ipucu kurulum u1\'de, Path two satırıyla aynı biçim', () => {
  const u = oku('app/uygulama/index.html'), h = oku(SAYFA);
  assert.equal((u.match(/rc-onbintro__|className = 'rc-bub rc-a rc-onbintro'/g) || []).length, 0);
  assert.match(h, /\{id: "u1", ad: "İşletme kaydı", tamam: false, oto: true, bilgi: YOL_BILGI\.metin, nisan: nisanSatiri\(\), ipucu: ILK_IPUCU\}/);
  assert.match(h, /\{id: "u1", ad: "İşletme kaydı", tamam: true, oto: true, bilgi: YOL_BILGI\.metin, nisan: nisanSatiri\(\), ipucu: ILK_IPUCU\}/);
  // KİKS §EG1: nişan satırı çipsiz (işletmeye özel karar), Path two satırı çipli (kaynak izi)
  assert.match(h, /\$\{x\.nisan && h`<small className="gorev-bilgi" data-yer="dz1-nisan">\$\{x\.nisan\}<\/small>`\}/);
  const nisanSablon = h.match(/\$\{x\.nisan && h`[^`]*`\}/)[0], yolSablon = h.match(/\$\{x\.bilgi && h`[^`]*`\}/)[0];
  assert.equal((nisanSablon.match(/Kaynak İzi/g) || []).length, 0, 'nişan satırında çip');
  assert.equal((yolSablon.match(/Kaynak İzi/g) || []).length, 1, 'Path two satırında çip yok');
  const kod = h.match(/const NISAN_BILGI = [^\n]*\n(?:\/\*[^\n]*\*\/\n)?const nisanSatiri = [^\n]*/)[0];
  const kur = (yolMetin) => new Function('const YOL_BILGI = {metin: ' + JSON.stringify(yolMetin) + '};\n' + kod + '; return [NISAN_BILGI, nisanSatiri];')();
  // KİKS §EG2: çıktı yokken U1-C doluysa satır yok; U1-C boşsa U2-A durum satırı geri gelir
  let [B, ns] = kur('Yol seçmen gerekmez: müşteri bulma işi senin işine göre kurulur, yönü Recla belirler.');
  assert.equal(ns(), '', 'U1-C doluyken çıktısız nişan satırı çizilmemeli');
  [B, ns] = kur('');
  assert.equal(ns(), 'Müşterilerini nerede bulacağını Recla seçiyor; hazır olunca burada yazar.', 'U1-C boşken U2-A çizilmeli');
  B.cikti = { musteri: 'diş klinikleri', dert: 'boş koltuk' };
  assert.ok(!ns().includes('████') && ns().includes('diş klinikleri') && ns().includes('boş koltuk'), 'çıktı varken hüküm yuvaları dolar');
});

test('EK 13 · paylaşım açıklaması Y1-B3 (vaatsız) · ipucu Y5-E · /app ve /app/uygulama og + twitter eşit', () => {
  const Y1B3 = 'Müşteri bulmak zor mu? Recla sana müşteri olabilecekleri bulur, her birine mesajını hazırlar.';
  for (const f of ['app/index.html', 'app/uygulama/index.html']) {
    const h = oku(f);
    for (const ad of ['property="og:description"', 'name="twitter:description"']) {
      const m = h.match(new RegExp(`<meta ${ad} content="([^"]*)"`)); assert.ok(m, `${f} ${ad}`);
      assert.equal(m[1], Y1B3, `${f} ${ad}`);
      assert.ok(!/onaylamadan/.test(m[1]), 'paylaşım açıklamasında onay vaadi');
    }
  }
  assert.match(oku(SAYFA), /const ILK_IPUCU = "İpucu: İşini müşterine anlattığın gibi yaz, tek satır yeter\.";/);
});

test('EC3 · ilk adım komutu segment/lead istemez; nişanı Recla alır, adım yalnız başlatır', () => {
  const h = oku(SAYFA);
  assert.equal((h.match(/segmentinde \d+ yeni/g) || []).length, 0);
  assert.equal((h.match(/\[SEGMENT\]/g) || []).length, 0);
  assert.match(h, /const adimlar = \[\["Kime mesaj gideceğini bul", \(db\.musteri \|\| \[\]\)\.length > 0, \(\) => ui\.yeniSohbet\("Müşteri bulmaya başla"\)\]/);
  // U5 (kullanıcı 19 Eki 16:30): komut metni U5-A, sohbet kartı düğmesi U5-B; geçici "Müşteri bul" dizgesi 0 (kırmızı: geri gelirse RET)
  const geciciMi = (x) => (x.match(/"Müşteri bul"/g) || []).length;
  assert.equal(geciciMi(h), 0, 'geçici "Müşteri bul" metni kaldı');
  assert.equal(geciciMi(h.replace('gonder("Müşteri bulmaya başla")', 'gonder("Müşteri bul")')), 1, 'kırmızı örnek yakalanmadı');
  assert.equal((h.match(/ui\.yeniSohbet\("Müşteri bulmaya başla"\)|gonder\("Müşteri bulmaya başla"\)|\["Yeni müşteri ara", "Müşteri bulmaya başla"\]|prompt: "Müşteri bulmaya başla"/g) || []).length, 4, 'U5-A dört komut yerinde değil');
  assert.match(h, /dugmeler: \[\["Evet, müşteri bul", "bul", 1\]\]/);
  assert.match(h, /const IPUCU_ILK = "İşini yaz, müşteriyi Recla bulsun";/);
  assert.match(h, /const E_ODUL = \["Ödülü: ilk mesajların kime gideceği belli",/);
  assert.match(h, /\{id: "u2", ad: "Mesaj gidecek ilk liste", tamam:/);
});
