# tools/kapak · M-T Kapak motoru araçları (O5 İçerik makinesi, recla-bilinc#792)

Girdi: kiracı kapak tanımı (JSON; yazılar metin makinesinden #756) + Soul ID karakteri (tools/kimlik).
Çıktı: denetimden geçmiş 16:9 kapak seti.
Dayanak:
- AI Creative · Picture Me This (l1K3vOqx) `kareler-ocr.jsonl:384`
- AI Creative · AI UGC - No Face No Case (01KZBXEP) `:86`
- SM · How to position your offer… (E05-27) `02-ALTYAZI-ASR-SES.txt:451` «if you try and fake things or lie your way»

| Probot | Tool | Komut |
|---|---|---|
| P4 Kapak üretici | `istem.py` (Türkçe büyük harf İ/I, kimlik cümlesi, yazı dışı yasaklar) | `python3 -I istem.py ornek-elif.json [V1]` |
| P4 Kapak üretici | Higgsfield Image: Soul ID karakteri + istem + 16:9 · düğme UNLIMITED ise Claude basar, kredili ise insan | yerleşik tarayıcı |
| P4 Kapak üretici | `indir.sh` | `bash indir.sh user_… hf_… çıktı.png` |
| P5 Kapak denetçisi | `denetim.md` (kör denetim istemi, Explore/Sonnet) | ajan |
| P5 Kapak denetçisi | `yama.py` (yüze dokunmadan kutu/yazı/elips) | `python3 -I yama.py girdi.png çıktı.png yama.json` |
| P6 Yerleştirici | dev'e PR, «Temsilî görsel · yapay zekâ ile üretildi» | CLAUDE.md §5 |

Ölçülen tuzaklar (21 Kas, Elif):
- Çoklu referansta başka bir yüz karışıyor; tek kaynak Soul ID.
- Oran «Auto» kalırsa 4:3 çıkıyor.
- «SiLivri» gibi karışık harf çıkabiliyor; istemde «all capital letters with Turkish dotted İ» şart.
- Tabelada İngilizce yazı çıkabiliyor; yasaklanıyor.
- Belgeye ay-yıldız/amblem konabiliyor; yasaklanıyor, kalırsa yamayla kapatılır.

## Ölçülen tuzak (22 Kas)
- Higgsfield Unlimited aynı anda 1 üretim kabul eder; fazla tıklama sessizce düşer. Üretimler sırayla gönderilir, her gönderimden sonra «Processing» sayısı 0 olana dek beklenir.
