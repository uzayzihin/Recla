![Recla Beyni: robot kafası, iki pil göz, küme noktaları, onay kapısı ve ödül yolu](beyin-sahne.png)

# Recla Beyni

Recla'nın robotlarının gerçek hareket kaydını canlı bir robot kafasında gösteren sayfa. Her nokta bir kayıt, her ışık yeni bir satır. **Robotların para kazandırdığı gösterilmedi: ödül ışığı bugüne kadar 0 kez yandı.**

**Nasıl çalışır.** Sayfa `/robots/hareket.json`'u okur (15 dakikada bir yazılan hareket kaydı). Son 7 günün kaydı robot başına kümelere dağılır: nokta sayısı kayıt sayısıdır. Yeni satır geldiğinde bir ışık girdiden o robotun kümesine gider; birleşme satırı onay kapısına, yayın satırı çıktıya uzanır. Başarısız sonuç (hata, kaldı, saptı, eksik, yarım) kırmızı yanar. Ödül yolu çıktıdan robotun ağzına döner. Ağızdaki `KPnYjr42` bir kaynak izi; o kaynağın adı MONEY IN. Bu ışık yalnız gelir defterinde kanıtlı bir satır olduğunda yanar. Kayıt 60 dakikadan eskiyse sayfa "akış durdu" der, pil gözler boşalır ve hiçbir şey kıpırdamaz.

Bu bir sinir ağı değil. "Beyin" bir benzetme: noktalar kayıt, kümeler robot. Karar veren tek bir ağ yok.

## Bak

```
https://<önizleme>/beyin
```

Açılışta son 30 gerçek satır bir kez, hızlandırılmış olarak oynar ve üstünde "tekrar N/30" yazar. Sonra sayfa bekler; yeni satır gelince yalnız o satır yanar. Hareket azaltma açıksa parçacık oynamaz: kümeler son 30 satırın sayısına göre durağan yanar, tablo aynıdır.

## Deneme modu

Yeni ya da değişen robot önce deneme koşusunda (`sinama`) çalışır. Deneme satırı gerçek iş sayılmaz ve beyinde yanmaz; sayfada ayrı bir sayı olarak durur (ölçüm 28 Eyl 2026 16:33: deneme 7 gün 271 · gerçek iş 7 gün 732).

## Onay kapısı

Dışarıya giden her şey kapıdan geçer: yayın, e-posta, ödeme, hesap açma ve ana sürüme birleştirme. Kural: sen onaylamadan gitmez. Kapıda iki tür ışık var:

| Satır | Kapı | Neden |
|---|---|---|
| `robot = insan` | yeşil | insan birleştirdi ya da dalı eşitledi |
| `robot = birlestirme` | sarı | satırda denetçi onayı var; insan sözü eylem defterinde; bu akışa taşınmıyor |

## Kafes

- Yayın, e-posta, ödeme, hesap açma: açık "evet" olmadan yok.
- Ana sürüme birleştirme: yalnız o değişiklik için insanın açık sözüyle.
- Silme yok: eski dosya taşınır.
- Uydurma yok: ölçülmeyen şey `████` ve sebebiyle yazılır.
- Ücretli çağrı: harcama kapısından geçmeden yok.

## Ölçülmemiş olan

- **Para.** Gelir defterinde (`para-girisi.jsonl`) kanıtlı satır 0 (ölçüm 28 Eyl 2026 16:57). Ödül ışığı hiç yanmadı.
- **Müşteri robotları.** Burada yalnız Recla'nın kendi robotları var. Müşteri kaydı yalnız o müşterinin portalında.
- **İnsan onayının izi.** Robot birleşmesinde insan sözü eylem defterinde (`eylem-defteri/20260928.jsonl` onay alanı, 10/10 PR: #97 #103 #105–#112, TR 03:35–07:29); bu akışa taşınmıyor. Kapıdaki sarı ışık "onaysız" demek değildir.
- **Müşteri bulma robotu.** 7 günde 0 kayıt, kümesi boş.
- **Okuma hâli.** Şef turları ve okunan kaynak izleri toplayıcıda yok; beyinde görünmez.
- **Gerçek zaman.** Tekrar oynatma hızlandırılmıştır; yalnız canlı gelen satır kendi zamanında yanar.

## Veri

| Kaynak | Ne | Yazan |
|---|---|---|
| `/robots/hareket.json` | son 30 satır · 7 gün sayaçları · bugünün hareket sınıfları | toplayıcı, 15 dakikada bir |
| `/beyin/odul.json` | gelir defterindeki kanıtlı satır **sayısı** (ad, tutar yok) | `python3 tools/beyin/kur_odul.py <para-girisi.jsonl>` |

## Esin

Kavram [nftechie/stonkfly](https://github.com/nftechie/stonkfly)'dan (MIT) geliyor: gerçek girdi → "beyin" → korumalı eylem → ödül, kâğıt varsayılan ve dürüst sınır. Kod, görsel, istem, ad ve veri alınmadı. Kripto, işlem, cüzdan yok.
