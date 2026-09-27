// GEO System Builder · (d) Önce-Sonra Doğrulayıcı.
// Bir kriter hipotezi ("açık fiyat yazan şirket öneriliyor") ancak şu deneyle "dogrulandi" olur:
//   1) Müdahale kaydı: recla.app'te YALNIZ o kritere dokunan değişiklik (PR no, canlı tarih, dokunulan sayfalar = hedef sorular).
//   2) ÖNCE: müdahaleden önce aynı motor + aynı yöntem + aynı sorular, en az ESIK.tekrar koşu.
//   3) SONRA: canlıya çıktıktan sonra aynı koşullarla en az ESIK.tekrar koşu.
//   4) Hedef sorularda anılma oranı en az ESIK.artis puan artar VE kontrol sorularında (müdahalenin dokunmadığı sorular)
//      artış bundan belirgin küçüktür (fark-farkı ≥ ESIK.fark). Kontrol de artarsa sebep motorun kendi oynaklığı sayılır.
// Eksik koşul → 'hipotez' kalır (sebep yazılır). Yeterli veri + artış yok → 'curutuldu'. Yapay zekânın beyanı bu kararı DEĞİŞTİRMEZ.

export const ESIK = { tekrar: 2, artis: 0.25, fark: 0.2 };

// Bir koşu: { tarih, motor, yontem, anilma: { q01: true|false, ... } }
const oran = (kosular, sorular) => {
  let n = 0, e = 0;
  for (const k of kosular) for (const q of sorular) if (q in k.anilma) { n++; if (k.anilma[q]) e++; }
  return n ? e / n : null;
};

export function dogrula({ kriter, mudahale, once = [], sonra = [], kontrol = [] }) {
  const sebep = [];
  if (!mudahale || !mudahale.canli || !mudahale.pr) sebep.push('müdahale kaydı yok (PR + canlı tarih)');
  const hedef = (mudahale && mudahale.sorular) || [];
  if (!hedef.length) sebep.push('müdahalenin hedef sorusu yok');
  if (!kontrol.length) sebep.push('kontrol sorusu yok');
  const ayni = (k) => mudahale && k.motor === mudahale.motor && k.yontem === mudahale.yontem;
  const o = once.filter((k) => ayni(k) && (!mudahale.canli || k.tarih < mudahale.canli));
  const s = sonra.filter((k) => ayni(k) && mudahale.canli && k.tarih >= mudahale.canli);
  if (o.length < ESIK.tekrar) sebep.push(`önce koşusu ${o.length} < ${ESIK.tekrar}`);
  if (s.length < ESIK.tekrar) sebep.push(`sonra koşusu ${s.length} < ${ESIK.tekrar}`);
  if (sebep.length) return { kriter, durum: 'hipotez', sebep };
  const h = { once: oran(o, hedef), sonra: oran(s, hedef) };
  const c = { once: oran(o, kontrol), sonra: oran(s, kontrol) };
  if ([h.once, h.sonra, c.once, c.sonra].some((x) => x === null)) return { kriter, durum: 'hipotez', sebep: ['koşularda hedef/kontrol sorusu ölçülmemiş'] };
  const artis = h.sonra - h.once, kontrolArtis = c.sonra - c.once;
  const olcum = { hedef: h, kontrol: c, artis, kontrolArtis, farkFarki: artis - kontrolArtis, once: o.length, sonra: s.length };
  if (artis >= ESIK.artis && artis - kontrolArtis >= ESIK.fark) return { kriter, durum: 'dogrulandi', olcum };
  return { kriter, durum: 'curutuldu', olcum, sebep: [artis < ESIK.artis ? `hedef artışı ${artis.toFixed(2)} < ${ESIK.artis}` : `kontrol de arttı (fark-farkı ${(artis - kontrolArtis).toFixed(2)} < ${ESIK.fark})`] };
}
