// 30 Kas 2026: canlı akış KMYp83'te bu düğümler yok; canlıya taşınınca geri gelir — recla-bilinc#843
// test/n8n-kilit-tablosu.mjs'den çıkarılan satırlar (isletme-tanisi.json).
export const SORGU_SATIRLARI = {
  "isletme-tanisi.json :: Kill switch: teşhis açık mı?": [],
  "isletme-tanisi.json :: events: teşhis koşusu": [
    ["JSON.stringify($json.kosu)", "fn:teshis_kosu_kaydet.p_kosu"],
  ],
};
// Eski IF dalları (canlıda yok): «Teşhis geçerli mi?» doğru dalı «Bütçe: kullanılmayan payı iade et»;
// «Geçerli mi?» doğru dalı «Claude: teşhis»; «Yeniden denensin mi?» «Claude yedek: 2. deneme (red gerekçeli)».
