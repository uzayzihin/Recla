// =============================================================================
// Zincir vaka "ücretsiz/free" izinli bağlam yardımcısı (saf modül, test çağrısı yok).
// test/zincir-vaka.test.mjs ve test/teshis-metni.test.mjs tarafından ortak kullanılır;
// yan etkisiz olduğu için node --test altında mükerrer koşu üretmez (#1229).
// =============================================================================
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { k22Yeni } from './_ka22.mjs';

const KOK = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const oku = (f) => readFileSync(path.join(KOK, k22Yeni(f)), 'utf8');
const TESHIS = ['TR', 'EN'].map((d) => oku('tools/kur/teshis_metin.py').match(new RegExp(`^TESHIS_${d} = "(.*)"$`, 'm'))[1]);
export const coz = (s) => s.replace(/&quot;/g, '"').replace(/&#x27;|&#39;/g, "'").replace(/&amp;/g, '&').replace(/\\"/g, '"')
  .replace(/\\u0026/g, '&').replace(/\s+/g, ' ');

// İzinli bağlamlar: Recla'nın teklifi değil ya da Karar A kapsamında yalnız ücretsiz teşhis.
// [kalıp, neden, yalnız bu dosyalar (boş = her dosya)]
export const IZIN = [
  [/ücretsiz deneme|free trial/i, 'üçüncü tarafın kendi fiyat sayfası (GEO araçları karşılaştırması)', []],
  [/ücretsiz bir sürümü|free version/i, "n8n'in kendi fiyat sayfası", []],
  [/ilk işi[^.?]{0,70}ücretsiz|işi ücretsiz yapmak|first job for free|ücretsiz pazarlama yardımı|free marketing help/i,
    "öğrenciye/ajans kurana ders (hdeDjMxG · UlyZHxIs); Recla'nın teklifi değil", []],
  [/'free consultation' is not a name/i, 'ders alıntısı (BqtrxpjV), kaynak izi sözlüğü', []],
  [/free help with their marketing/i, 'ders alıntısı (AbonXM16), kaynak izi sözlüğü RC_SOZ (tek prototip: kaynağın kendi cümlesi)', []],
  [/ücretsiz katman|brand-free/i, 'Cal.com gömme betiğinin yorumu (A7xKdtVS · vi8KIeQK)', ['randevu.html']],
  [/ücretsiz kota|free tier/i, "Google Gemini API'nin ücretsiz kotası (üçüncü taraf hizmet koşulu; PR #134)", ['hakkimizda.html', 'gizlilik.html', 'kosullar.html']],
  [/ücretsiz muayene/i, 'kurgusal örnek işletmenin kendi teklifi (teşhis örneği)', ['yatirimci.html']],
  [/recla ücretsiz teşhis|"ücretsiz teşhis" hizmeti|yapay zeka ücretsiz hangisi|programları ücretsiz/i,
    'ölçülmüş sorgu ve cevap kaydı (24-25 Eyl, Recla\'nın kendi GEO vakası)', ['vaka/recla-geo/index.html']],
  [/Ücretsiz teşhisi başlat|Start the free diagnosis/, 'çağrı düğmesi: teşhis ücretsiz, ücretsiz İŞ değil (DKS §AX-düzeltme · K81·3)', []],
  [/takip programı: ücretsiz mi/i, 'cevap sayfası başlığı: üçüncü taraf takip programlarının ücreti soruluyor, Recla teklifi değil', []],
  [/ilk adım ücretsiz teşhis|the first step is a free diagnosis/i, 'Karar A (#779 süresiz): ilk adım ücretsiz teşhis (index.html + llms.txt)', ['index.html', 'llms.txt']],
  [/Recla (?:önce )?ücretsiz teşhisle paranın ve gelen talebin/, 'Karar A (#779 süresiz): ana sayfa açıklama ve giriş cümlesi', ['index.html']],
  [/Müşteri kaçağı teşhisi bunu ücretsiz, bir kez arar/, 'Karar A: llms.txt cevap özeti (teşhis bir kez ücretsiz, iş ortağı sonucu sıfır)', ['llms.txt']],
  [new RegExp(TESHIS.map((c) => c.slice(0, 60).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')), 'teşhisin ücret cümlesi (teshis_metin.py, 21:40 hükmü)', []],
];

export function ucretsizSorunlari(ad, ham) {
  const s = coz(ham);
  const out = [];
  for (const m of s.matchAll(/ücretsiz|\bfree\b|bedava/gi)) {
    const pencere = s.slice(Math.max(0, m.index - 90), m.index + 70);
    const izin = IZIN.find(([k, , yer]) => k.test(pencere) && (yer.length === 0 || yer.includes(ad)));
    if (!izin) out.push(`${ad}: "…${pencere.trim().slice(0, 120)}…"`);
  }
  return out;
}
