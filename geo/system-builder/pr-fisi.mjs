// GEO System Builder · (e) PR Üretici.
// Doğrulanmış kriter → DEĞİŞİKLİK fişi (recla.app/müşteri sayfasına dokunan PR'ın gövdesi). Birleştirme HER ZAMAN kullanıcıda
// (CLAUDE.md kural 2: "birleştir #N" sözü); bu modül dağıtım yapmaz, main'e yazmaz, zamanlanmış görev kurmaz.
// Hipotez kriter → DENEY fişi: tek kritere dokunan, hedef + kontrol sorulu, önce koşusu şartlı öneri. Deney fişi de PR değildir;
// deney PR'ı ancak "önce" koşuları (dogrulayici.ESIK.tekrar) diskte olunca açılır.
import { ESIK } from './dogrulayici.mjs';

// olculen: bu koşuda aynı-oturum sınamasını geçen soru kimlikleri — payda ve kontrol soruları YALNIZ bunlardan (ölçülmeyen soru kontrol olamaz).
export function fisUret({ tablo, dogrulama = [], sorular, olculen = null, tarih, kayitDizini }) {
  const d = new Map(dogrulama.map((x) => [x.kriter, x]));
  const dogru = tablo.filter((k) => d.get(k.kod)?.durum === 'dogrulandi');
  const curuk = tablo.filter((k) => d.get(k.kod)?.durum === 'curutuldu');
  const hip = tablo.filter((k) => !d.has(k.kod) || d.get(k.kod).durum === 'hipotez').filter((k) => k.soru > 0);
  const tumQ = olculen || sorular.map((s) => s.q);
  const sayfa = (q) => (sorular.find((s) => s.q === q) || {}).cevap_sayfasi || '—';
  const s = [];
  s.push(`# GEO System Builder · kriter fişi · ${tarih}`, '');
  s.push(`Kaynak: \`${kayitDizini}\` · kriter durumu yalnız önce-sonra ölçümüyle değişir (dogrulayici.mjs; eşik: önce ≥ ${ESIK.tekrar} · sonra ≥ ${ESIK.tekrar} koşu · hedef artışı ≥ ${ESIK.artis} · fark-farkı ≥ ${ESIK.fark}).`, '');
  s.push('## Değişiklik fişleri (doğrulanmış)', '');
  if (!dogru.length) s.push('Yok. Doğrulanmış kriter 0 → recla.app\'e dokunan PR **üretilmedi**.', '');
  for (const k of dogru) {
    const o = d.get(k.kod).olcum;
    s.push(`### ${k.kod} · ${k.ad}`, `- Kanıt: hedef ${(o.hedef.once * 100).toFixed(0)}% → ${(o.hedef.sonra * 100).toFixed(0)}% · kontrol ${(o.kontrol.once * 100).toFixed(0)}% → ${(o.kontrol.sonra * 100).toFixed(0)}% (önce ${o.once} · sonra ${o.sonra} koşu)`,
      `- Dokunulacak yüzey: ${k.recla}`, '- Kabul: sonraki haftalık koşuda hedef oranı korunur; birleştirme kullanıcıda.', '');
  }
  s.push('## Deney fişleri (hipotez · yapay zekânın beyanı, kanıt değil)', '');
  s.push('| Kriter | Beyan eden soru | T1 · T2 · T3 | Hedef sorular (sayfa) | Kontrol soruları | Dokunulacak yüzey |', '|---|---|---|---|---|---|');
  for (const k of hip) {
    const hedef = k.sorular.slice(0, 3);
    const kontrol = tumQ.filter((q) => !k.sorular.includes(q)).slice(0, 3);
    s.push(`| ${k.kod} ${k.ad} | ${k.soru}/${tumQ.length} | ${k.tur.T1} · ${k.tur.T2} · ${k.tur.T3} | ${hedef.map((q) => `${q} \`${sayfa(q)}\``).join('<br>')} | ${kontrol.join(', ') || '— (hepsi beyan etti: kontrol için yeni soru gerekir)'} | ${k.recla} |`);
  }
  s.push('', `Deney sırası: en çok soruda beyan edilen ve yüzeyi recla.app içinde olan kriter önce. Her deney TEK kritere dokunur; önce ${ESIK.tekrar} koşu → PR (kullanıcı birleştirir) → canlı → sonra ${ESIK.tekrar} koşu → dogrulayici.`);
  if (curuk.length) s.push('', '## Çürütülen kriterler', '', ...curuk.map((k) => `- ${k.kod} ${k.ad}: ${(d.get(k.kod).sebep || []).join('; ')}`));
  return s.join('\n') + '\n';
}
