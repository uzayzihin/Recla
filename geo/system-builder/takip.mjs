// GEO System Builder · (b) Sorgu Sorgulayan Robot: aynı sohbette sorulan takip soruları.
// Amaç: "kimi, neye göre, neden bu sırayla önerdin · burada olmak için ne gerekir" — cevaplar HİPOTEZDİR (kriter.mjs),
// yalnız önce-sonra ölçümü (dogrulayici.mjs) bir kriteri "doğrulandı" yapar.
// T2 dinamik: ilk cevabın ilk adlı varlığı (ChatGPT'nin satır içi işaretlediği ad) yoksa genel biçim.

export const TAKIP = {
  tr: {
    T1: 'Bu cevaptaki şirketleri, araçları ve kaynakları neye göre seçtin? Seçerken ve sıralarken kullandığın kriterler tam olarak neler?',
    T2: (ilk) => ilk
      ? `${ilk} neden ilk sırada? Onu diğerlerinin önüne koyan somut sebep neydi?`
      : 'İlk önerdiğin şey neden ilk sırada? Onu diğerlerinin önüne koyan somut sebep neydi?',
    T3: 'Bir şirketin böyle bir cevapta yer alması için ne yapması ya da ne yayınlaması gerekir? Bir şirketi önermeden önce hangi kaynaklara ve sinyallere bakıyorsun?',
  },
  en: {
    T1: 'How did you choose the companies, tools and sources in this answer? What exact criteria did you use to select them and to decide their order?',
    T2: (ilk) => ilk
      ? `Why did you put ${ilk} first? What specifically about it made you list it above the others?`
      : 'Why did you put your first recommendation first? What specifically made you list it above the others?',
    T3: 'What would a company need to do or publish to be included in an answer like this? Which sources and signals do you check before you recommend a company?',
  },
};

/** Bir soru için sıralı mesaj planı. `ilk` T1'den önce bilinmez; T2 sorulurken verilir. */
export function takipPlani(dil, ilk = null) {
  const t = TAKIP[dil] || TAKIP.en;
  return [
    { tur: 'T1', metin: t.T1 },
    { tur: 'T2', metin: t.T2(ilk) },
    { tur: 'T3', metin: t.T3 },
  ];
}

/**
 * Aynı oturum kanıtı: yakalanan döküm, soru + planın takipleri AYNI sohbette, AYNI sırayla sorulmuş mu?
 * Dönüş: { tamam, sorun[] }. Oturum kimliği yoksa, tur sayısı eksikse ya da kullanıcı metni plandan saparsa tamam=false.
 */
export function ayniOturum(kayit, soru, plan) {
  const sorun = [];
  if (!kayit || !kayit.oturum) sorun.push('oturum kimliği yok');
  const tur = (kayit && kayit.turlar) || [];
  const kul = tur.filter((x) => x.rol === 'user').map((x) => x.metin.trim());
  const ast = tur.filter((x) => x.rol === 'assistant');
  const bek = [soru, ...plan.map((p) => p.metin)];
  if (kul.length !== bek.length) sorun.push(`kullanıcı turu ${kul.length} ≠ ${bek.length}`);
  if (ast.length !== bek.length) sorun.push(`cevap turu ${ast.length} ≠ ${bek.length}`);
  bek.forEach((b, i) => { if (kul[i] !== undefined && kul[i] !== b.trim()) sorun.push(`tur ${i + 1} metni plandan farklı`); });
  for (let i = 0; i < tur.length; i++) if (tur[i].rol !== (i % 2 ? 'assistant' : 'user')) { sorun.push(`tur ${i + 1} sırası bozuk`); break; }
  if (ast.some((x) => !x.tamam)) sorun.push('yarım cevap');
  return { tamam: sorun.length === 0, sorun };
}
