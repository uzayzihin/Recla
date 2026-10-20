// /app kabuk süzgeci (KİKS §EC2): kart kapısının süzgeci (/robots kamu_kart §DN · §EA) kabuğun görünür dizgelerine uygulanır.
// Yasak: iç adlar (§CH3: aday · prototip · ulaşım · ödev · büyütme · yol bulma · upsell) · "lead" · "segment" · fiyat deseni (§BV1c) · "ürün" (§DX2).
// Kavramın kamu adı "müşteri" (§EC1). Anlamı değişen ya da karşılığı olmayan yerler SM yazım sürecindedir (§DX): SM_BEKLIYOR'da gerekçesiyle durur;
// listede olmayan her yeni geçiş RET. Kırmızı örnek: «Adaylar» RET · «Müşteriler» GEÇER.
// Yeni claude.ai kabuğu (KİKS §EO · §FF): süzgeç birebir; eski kabuğun SM bekleyenleri ve eski "ilk adım" testi (EC3) eski kabukla birlikte
// arşivde (test/_arsiv/app-kabuk-suzgec-eski-kabuk.test.mjs, koşulmaz). Yeni kabukta bekleyen 0: her geçiş RET.
//   node --test test/app-kabuk-suzgec.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const oku = (f) => readFileSync(path.join(KOK, f), 'utf8');

const TERIM = /(?<![\p{L}\p{N}_$.@/|-])((?:[Aa]day|[Ll]ead|[Ss]egment|SEGMENT|[Üü]rün|[Pp]rototip|[Uu]laşım|[Öö]dev|[Uu]psell)[\p{L}']*|[Bb]üyütme(?![\p{L}])|[Yy]ol bulma)(?![\p{L}\p{N}_$])/gu;   // cümle sonu . ? ( sonrası da terim (denetçi #202); kod biçimi kodMu'da
// kamu_kart.py FIYAT deseninin para kısmı. Kabukta yüzde kalıbı (CSS genişliği "40%") ve "$1" geri başvurusu fiyat değildir → dışarıda.
const FIYAT = /\d[\d.,]*\s*(?:\$|₺|€|£|tl\b|usd\b|dolar|lira|euro)|[₺€£]\s*\d|\$\s*\d[\d.,]*\d|(?:binlerce|milyon|milyar|çeyrek milyon)\s+(?:dolar|lira|\$)/giu;
// görünür olmayan: stil blokları · JSON-LD · yorumlar · keywords meta · sınıf adları · dosya yolları
const GIZLI = [/<style[^>]*>[\s\S]*?<\/style>/g, /<script type="application\/ld\+json"[^>]*>[\s\S]*?<\/script>/g, /\/\*[\s\S]*?\*\//g, /<!--[\s\S]*?-->/g,
  /<meta name="keywords"[^>]*>/g, /class(?:Name)?="[^"]*"/g, /(?:src|href|srcset|srcSet)="[^"]*"/g, /fetch\("[^"]*"/g];

// SM §DX bekleyenler (değişmez): bağlam alt dizesi → gerekçe. Her biri kaynakta birebir bulunmalı.
export const SM_BEKLIYOR = [];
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
  return { ret, bekleyen, bos: SM_BEKLIYOR.filter((_, k) => !dolu[k]).map(([x]) => x) };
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
  const capa = '<span class="a-satir-ad">Müşteriler</span>';
  const h = oku(SAYFA), kok = (x) => kabukSuz(h.replace(capa, `<span class="a-satir-ad">${x}</span>`)).ret.length;
  assert.ok(h.includes(capa));
  assert.equal(kok('Müşteriler'), 0);
  for (const x of ['Adaylar', 'Lead ara', 'Yeni segment', 'Ürün kataloğu', 'Ayda 1.500 ₺', 'Prototip', 'Ulaşım', 'Upsell', 'yol bulma']) assert.ok(kok(x) >= 1, `${x} yakalanmadı`);
  // denetçi #202: cümle sonu noktalamasıyla biten terim (mutant 11/11)
  const NOKTALI = ['aday.', 'lead?', 'Hangi lead?', 'en sıcak lead.', 'segment,', 'ürün:', 'aday)', 'lead!', '«aday»', 'lead (yeni)', 'Prototip.'];
  assert.equal(NOKTALI.length, 11);
  for (const x of NOKTALI) assert.ok(kok(x) >= 1, `${x} yakalanmadı`);
  // denetçi #202 r2: virgüllü liste · parantez · dizge içi liste · büyük harfle başlayan "nokta + sözcük" metindir (mutant 9/9)
  for (const x of ['Sohbet, aday, sistem', '(aday)', '<p>Bugün: müşteri, lead, mesaj</p>', 'lead.Sayılarla', 'lead', 'Hangi aday?', 'lead = yeni']) assert.ok(kok(x) >= 1, `${x} yakalanmadı`);
  // yeni kabukta yer tutucu ve öznitelik içi metin de görünür sayılır
  const yer = 'placeholder="İşini yaz, müşteriyi Recla bulsun"';
  assert.ok(h.includes(yer));
  assert.ok(kabukSuz(h.replace(yer, 'placeholder="İşini yaz, aday bulsun"')).ret.length >= 1, 'yer tutucudaki aday yakalanmadı');
  // kod adları yanlış alarm vermez
  assert.equal(kabukSuz('<script>const lead = 1; x.lead; adayGuncelle(); f(lead, 2); y = {aday: 1}; z("ekle-aday"); lead.id; lead(1); leads[0]; m?.lead?.ad</script>').ret.length, 0);
});
