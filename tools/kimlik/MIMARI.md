# Kimlik ve Kapak hizmeti · zincire bağlı kurulu sonuç (taslak mimari, 21 Kas 2026)

**The Reader (birebir, 21 Kas):**
- «Sen yapacaksın, sen. … Sana sadece bir tane web sitesi ya da sosyal medya adresi verecekler. Bitti gitti, her şeyi sen yapacaksın ya.»
- «tools/probots/engines/machines/TheCycle System tarafından tüm zincire bağlanan bir kurulu sonuç hizmetine dönüştürüceksin süreci, ilerde tüm müşterilere lazim olabilir, thumbnail engine olabilir, ya da machine, sen dusun mimariyi.»

## Dayanak (Kaynak İzi)
| Karar | Kod · kampüs · ders · söz |
|---|---|
| Girdi sözleşmesi: müşteriden tek veri, gerisi sistem | `…/Weekly Workshop/Loops For Agentic Systems/02-ALTYAZI-ASR-SES.txt:724-725` · AA · Loops For Agentic Systems (lX9YlG3M) · «That's the only data you have to send in that web hook. This system will do the rest.» |
| Motor = zamanlanmış döngü | `…/(01) Persons Of Interest/02-ALTYAZI-ASR-SES.txt:13` · AA · Persons Of Interest (RrKYCERP) · «you can also schedule the workflow to run automatically» |
| Kimlik referansla kilitlenmez, Soul ID eğitilir | `…/(03) AI Influencers/(03) AI UGC - No Face No Case/kareler-ocr.jsonl:86` · AI Creative · AI UGC - No Face No Case (01KZBXEP3FYPPVY08W0R3WX24E) · «IT CANNOT MAINTAIN A CONSISTENT IDENTITY LOCKED CHARACTER» |
| Kapak: kişinin kendisi + anlatı | `ai-creative/…/(05) Picture Me This/kareler-ocr.jsonl:384` · AI Creative · Picture Me This (l1K3vOqx) · «THAT ARE SIMILAR TO THE INFLUENCERS AND» |
| Kurulum sırası | 33-ZINCIR.md:116 · Manual → SOP → close the loop → schedule (#768) |
SM'de bu konu sorgulanmadı ████; kapak yazısı SM metin makinesinden gelir (#756).

## Zincirdeki yeri
Yeni makine **açılmaz** (makine adları yalnız ders adından, 33-ZINCIR.md:114). Var olan **İçerik / Higgsfield makineleri (O5, #630)** altına iki motor girer:

```
Kaynak İzi ──karar──▶ Beaver Probot ──▶ O5 İçerik makinesi
                                          ├─ M-K  Kimlik motoru   (No Face No Case)
                                          │     P1 Toplayıcı ─ P2 Yüz seçici ─ P3 Soul ID eğitici
                                          └─ M-T  Kapak motoru    (Picture Me This)
                                                P4 Kapak üretici ─ P5 Kapak denetçisi ─ P6 Yerleştirici
sonuç ──ölçüm (benzerlik %, The Reader onayı, sonra tıklanma)──▶ Beaver Probot ──▶ Kaynak İzi
```

## Girdi / çıktı sözleşmesi
- **Girdi (tek veri):** `{kiraci, adresler:[site | instagram | linkedin …]}`.
- **Çıktı:** kiracının Soul ID'si (Higgsfield karakter kimliği) + kiracı başına kapak seti + yerleşim PR'ı.

## Probotlar ve tool'lar (her biri tek girdi, tek çıktı, sınanmış)
| Probot | Tool'lar (bugün var olan) | Kabul ölçütü |
|---|---|---|
| P1 Toplayıcı | `al.html` + `alici.py` (tarayıcı indirir, yerel alıcı yazar) · Instagram açık gömme sayfası okuyucu · site görsel tarayıcı (`askon/topla.py`) | adres başına ≥40 özgün kare; yalnız herkese açık sayfa; iç API yok (21 Kas izin denetimi reddetti) |
| P2 Yüz seçici | `yuzbul.swift` (Apple Vision) · numaralı tabaka · kimlik seçimi (göz/LLM denetçi; Vision kimliği ayırmıyor, ölçüldü) | yalnız hedef kişi; ≥20, hedef ~80 (ders §16); aile/çocuk karesi yok |
| P3 Soul ID eğitici | hash köprüsü (`al.html?mod=yuk` → `higgsfield.ai/character/upload#rc=`) · Characters formu | Higgsfield puanı; **kredi kapısı** (21 kare = 25 kredi) |
| P4 Kapak üretici | metin makinesinden başlık (ISTEMLER.md) · Higgsfield Generate (UNLIMITED ise kendiliğinden, kredili ise kapı) · indirici | 16:9, başlık birebir |
| P5 Kapak denetçisi | kör denetçi ajan (yüz %, Türkçe harf, amblem, el) · SVG yama (`ciz.py`) | yüz ≥%90 Soul ID'ye, yazı hatası 0, amblem 0 |
| P6 Yerleştirici | dev'e PR, «Temsilî görsel · yapay zekâ ile üretildi» notu | CI yeşil; main'e The Reader'ın sözü |

## Motor döngüsü (schedule)
- **M-K:** haftada bir adresleri tarar; yeni kare ≥10 olunca P2→P3 yeniden (kredi kapısıyla).
- **M-T:** metin makinesi yeni başlık ürettikçe ya da kiracı sayfası yeni bölüm açtıkça P4→P6.

## Kiracı başına iz
`kiraci-<ad>/kimlik/{kaynak.tsv, secilen/, soul-id.txt, maliyet.tsv}` ve maliyet satırı defteri (#622, #628).

## Kapılar (insan)
- kredi harcaması (The Reader ya da kiracı bütçesi)
- kişinin rızası (yüzü eğitilen kişi; sözleşmeye madde)
- yayın: main'e geçiş

## Kurulum sırası (AA: Manual → SOP → close the loop → schedule)
1. **Manual (bugün, Elif):** bu klasör; 21 → ~50 kare.
2. **SOP:** bu belge + BENIOKU.md.
3. **Close the loop:** benzerlik ölçümü Kaynak İzi'ne geri yazılır.
4. **Schedule:** M-K haftalık tarama.

Kod `tools/` altına (Recla deposu) dev PR'ıyla taşınır. Geçici klasörde tool yaşamaz (33-ZINCIR kural 5).
