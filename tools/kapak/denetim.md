# P5 Kapak denetçisi · kör denetim istemi (Explore ajanı, Sonnet; ajana karar ya da beklenti verilmez)

İki görseli aç, karşılaştır, Türkçe kısa rapor ver.
A: <gerçek kişi fotoğrafı ya da Soul ID esas karesi>
B: <üretilmiş kapak>
1. B'deki kişi A ile aynı mı: gözlük, saç, sakal, yüz hatları, yaş; % benzerlik tahmini.
2. B'deki bütün okunur yazıları harfi harfine yaz; Türkçe harf (İ Ş Ü Ç Ğ), harf çakışması, İngilizce ya da anlamsız yazı?
3. Resmî amblem, bayrak, mühür, okunur sahte numara ya da belge taklidi var mı?
4. El ve parmak bozukluğu?
5. Telefonda 2 saniyede okunur mu; kenarda kırpılan bir şey var mı?
Her maddeye hüküm: geçer / düzeltilmeli + neden.

Geçme ölçütü (MIMARI.md): yüz ≥%90 · yazı hatası 0 · amblem 0 · el bozukluğu 0.
Kusur yüzde değilse yeniden üretme, `yama.py` ile kapat (The Reader 21 Kas: «adama gercekte en cok benzeyen bu ilk promttakiydi»).
