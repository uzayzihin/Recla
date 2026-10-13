# Üretici · `tools/kur`

`recla.app`'in üç sayfası **elle yazılmaz, basılır**: `index.html` · `yatirimci.html` · `robots.html`.
Sayfayı elle düzenlemek yanlıştır; bir sonraki basımda kaybolur. Metni ya da sayıyı burada değiştir, sonra bas.

## Nasıl basılır

```bash
python3 tools/kur/envanter.py --yaz tools/kur/envanter-son.json   # kadro sayıları (envanter değiştiyse sayfalar AYNI değişiklikte basılır: test/envanter-kapisi)
python3 tools/robot/kalici.py && python3 tools/robot/pano.py && python3 tools/robot/sayfa.py --log   # kalıcı robotlar: veri + 16 günlük (ÖNCE bunlar; kur_log ve kur_r okur)
python3 tools/kur/kur_log.py                  # robots/<ad>/log/index.html × 5 (yapım günlüğü; site · satis'e kalıcı koşular bölümü); kur_r ve kur_hareket günlüğün son satırını okur: ÖNCE bu
python3 tools/kur/bas.py                      # index.html + yatirimci.html
python3 tools/kur/kur_r.py robots.html        # robots.html
python3 tools/kur/kur_hareket.py              # robots/hareket/index.html (günlüklerin son satırını basar; kur_cerceve'den ÖNCE: sitemap lastmod onu okur)
python3 tools/kur/kur_vaka.py                 # vaka/<slug>/index.html (anonim; adlı sürüm yalnız izin dosyasıyla)
python3 tools/kur/kur_cevap.py                # cevap/<slug>.html × 12 + cevaplar.html + vaka/recla-geo (GEO cevap sayfaları; --sina · --dayanak)
python3 tools/kur/kur_cerceve.py              # statik sayfaların ortak çerçevesi + AA renkleri + sitemap lastmod · SON: öteki sayfaların dateModified'ını okur (önce koşarsa 'Tek kaynak ayrıştı' ile durur)
python3 tools/kur/kur_logo.py --bas            # site simgeleri = üçgen (icon.svg): favicon.ico + og-cover.png işareti + logo-ucgen.sha256 (--denetle · --sina)
python3 tools/kur/kimlik_ekle.py <kimlik>...  # baloncuk sözlüğüne eksik kaynak izini KARTTAN ekler (--yenile: adı karttan tazeler; "Lesson" düşer)
python3 tools/kur/kur_portal.py               # recla.app/<işletme>: kartı olan her işletme, müşteri kartından (kaç portal: --liste; sınama: --sina); kur_musteri'nin kilitli portallarına ve portal-haric.json'daki yollara dokunmaz
python3 tools/kur/kur_teshis_form.py        # teshis/index.html = teşhis talebi formu (onaylı v6; taban kaynak/landing-kose-04bdd0fc.html · betik teshis_form.src.js · --denetle)
```

**Kesitle basım** (yalnız /robots ve günlükler basılacak, / ile /yatirimci basılamıyorsa): üç sayfa aynı sayımı söylemeli,
bu yüzden ölçüm kökü / ile /yatirimci'nin basıldığı anın kesitine indirilir. Kesit, o andan sonra doğan dosyayı almaz
(APFS klonu, ölçüm köküne yazma yok). `test/sayi-esligi.test.mjs` üç sayfanın günlük sayılarını günlüklerle karşılaştırır.

```bash
python3 tools/kur/kesit.py 2026-09-23T10:46:05 /tmp/kesit
RECLA_OLCUM_KOK=/tmp/kesit RECLA_KESIT=2026-09-23T10:46:05 python3 tools/kur/kur_r.py robots.html
RECLA_OLCUM_KOK=/tmp/kesit python3 tools/kur/kur_log.py
```

Her üretici `--sina` ile kırmızı/yeşil sınanır: `kur_kosu.py` · `kur_karne.py` · `kur_log.py` · `kur_vaka.py`.

**Sayfa tarihi** (sitemap `lastmod` · hukuk sayfalarının "Son güncelleme" satırı · `/robots` `dateModified`) elle yazılmaz:
üçü de `kur_ortak.sayfa_tarihi()`'nden, içeriğin git'te ilk göründüğü gün (içerik yeniyse basım günü). `kur_cerceve.py`
basarken yazar, `kur_r.py` `dateModified`'ı aynı işlevden alır.

```bash
python3 tools/kur/kur_cerceve.py --tarih-denetle   # yan etkisiz: lastmod ↔ içerik günü ↔ sayfanın beyanları
python3 tools/kur/kur_cerceve.py --tarih-sina      # kırmızı 9 · yeşil 2 (depo kopyasında; depoya yazmaz)
```

Varsayılan hedef **depo köküdür**. Başka yere basmak için:

```bash
RECLA_HEDEF=/bir/yol python3 tools/kur/bas.py
```

## Ortam değişkenleri

| Değişken | Ne | Varsayılan |
|---|---|---|
| `RECLA_HEDEF` | sayfaların yazılacağı dizin | depo kökü (`tools/kur/../..`) |
| `RECLA_OLCUM_KOK` | **ölçüm kaynaklarının** kökü: robot skilleri ve ders kartları. Depo dışındadır | `~/Documents/$` |
| `RECLA_ARTIFACT` | sunum artifact'lerinin yazılacağı dizin (nadiren kullanılır) | `$RECLA_OLCUM_KOK/Bilinc/recla` |
| `RECLA_SERVE` | yerel önizleme kopyası (isteğe bağlı; verilmezse kopyalanmaz) | yok |
| `RECLA_KESIT` | /robots'un damgası: ölçüm kökü `kesit.py` ile kurulmuş bir kesitse o anın zamanı (`YYYY-MM-DDTHH:MM:SS`). Verilmezse basım anı | yok |

Ölçüm kaynağı okunamazsa üretici **durur**; sayfa basılmaz. Uydurma sayı yerine sessizlik.

## Kapılar · hiçbiri geçmezse sayfa BASILMAZ

| Kapı | Nerede | Kural |
|---|---|---|
| Bitmiş külliyat | `kur_ortak.olcum()` KAPI 1 | Alan ADLA tanımlı (`KART_BITMIS`: strategic-marketing · ai-automation; kullanıcı tanımı 22 Eyl), sayı ELLE YAZILMAZ (4 Eki, #138): diskteki kart sayısı envanterin kaydıyla (`envanter-son.json` · `kaynak_alanlari`) birebir tutmalı. Tutmazsa `OlcumDurdu`; büyüme ölçüldüyse `envanter.py --yaz`. Envanter ölçerken (`RECLA_ENVANTER_OLCUYOR`) kapı koşmaz |
| Kurulu sistem | `kur_ortak.olcum()` · `kur_r` KAPI 1 | Sayı ELLE YAZILMAZ (2 Eki): `KAYITLI_SKILL = len(skill_envanteri())` = `Robotlar/*/skills/*/SKILL.md` eksi `BEKLEYEN_SKILL`. Elle 16'da kalan sabit 2 Eki'de diskte 19 olunca bütün basımı durdurmuştu. `BEKLEYEN_SKILL` de elle yazılmaz (4 Eki, #138, şef: "elle karar YOK"): SKILL.md'sinin ilk başlığı (`# …`) "taslak" diyen beceri bekler (`tools/kur/disk_sayim.py`, kapısız; `envanter.py` aynısını okur). Sayıya giren her beceri `/robots`'ta satır ister (kur_r KAPI 1, yoksa `/robots` BASILMAZ). Listedeki yol diskte yoksa liste bayattır, `OlcumDurdu`; kurulu beceri 0 ise `OlcumDurdu` |
| Geçersiz CSS | `kur_ortak.css_kapisi()` | `<style>` içinde `#` + boşluk ile başlayan satır **0**. Python yorumu CSS'e sızarsa ayrıştırıcı ardındaki kuralı da düşürür |
| Ölü çip | `kur_ortak.cip_kapisi()` (her sayfa; `/robots` kendi sözlüğüyle) | sayfada anılan her ders kimliği sözlükte olmalı |
| Karne sızıntısı | `kur_karne.kapi()` + `kur_ortak.karne_sayfa_kapisi()` | karne kaynağındaki işletme/kişi adı ve dizin slug'ı sayfada 0 |
| Canlı kat | `kur_ortak.canli_kat()` | şemanın rol skill toplamı diskteki kurulu sisteme eşit |
| Log beyaz liste | `kur_log.py` | yol, sha, dal, model/araç adı, dizin adı, slug, işletme/kişi adı basılacaksa durur |
| Vaka maskesi + izin | `kur_vaka.py` | maskelenen ad sayfada/adreste 0; adlı sürüm yalnız `<ad>.izin.json` + md'de "yazılı, alındı" ya da "sözlü, kayıtlı" (izin dosyasında tür `sözlü`) |
| Ölü CSS | `kur_ortak.sayfa_ayikla()` (her sayfa) | gövdede ve betiğin sınıf bağlamında (`class="…"`, `classList`, `className`) geçmeyen sınıfın kuralı basılmaz; kalan ölü sınıf 0 |
| Rol adı ↔ başlık | `kur_log.py` (modül başı) | günlük kısa adı ve başlığı `kur_ortak.KAYIT_AD` / `KAYIT_BASLIK`'tan; kadro robotunun başlığı kısa adıyla başlamazsa durur (`-O` ile düşmez) |
| Robot kümesi | `kur_ortak.kume_kapisi()`: kur_ortak içe aktarılırken (beş üreticinin beşi) + `kur_log.py`'de her sözlüğün tanımlandığı satırın altında | robot adı taşıyan yedi sözlük (`KAYIT_AD` · `KAYIT_BASLIK` · `ROL` · `ADLAR` · `IZINLI_HUKUM` · `IZINLI_TUR` · `OKU`) ve `ROL`'ün kadro robotları ↔ `KADRO` diskteki `KIMLIK.md` kümesiyle birebir; bir robot iki rolde olamaz. `KumeDurdu`, `-O` ile düşmez |
| Kaşe künyesi | `kur_ortak.kase()` (içe aktarılırken) + `kur_ortak.kunye_kapisi()` (her sayfa) | künye `Bilinc/recla/OLGULAR.md` "Kaşe (birebir)" satırından okunur; dosya yoksa, 7 satır değilse, MERSİS ≠ `0` + VKN + `00001` ise ya da "Adres" satırı kaşeyle aynı değilse `KunyeDurdu`. Basılı sayfada: görünür künye (unvan · kaşe adresi · MERSİS) var, eski adres biçimi (`İç Kapı`, `No: 281/24`) 0, "Teknopark İstanbul" (Zaim'siz) ve `teknoparkistanbul` 0 (`yanlis_kurum()`: Türkçe harf katlanır, varlıklar iki kez çözülür, iki sözcük arasında harf/rakam dışı her şey ve etiket ayırıcıdır; yalnız küçük harfli cins isim "teknopark" + cümle noktalaması geçer), Organization JSON-LD'de `legalName` + `taxID` + kaşe adresi; bozuk ya da beklenmeyen biçimli JSON-LD de `KunyeDurdu` |
| Yarım basım yok | `bas.py` · `kur_log.py` · `kur_cerceve.sahneli_bas()` | sayfalar önce bütün kapılardan geçer, ancak hepsi geçerse yazılır. `kur_cerceve` bütün adımlarını geçici bir sahne kopyasında koşturur; bir kapı durursa gerçek hedefe yazılan dosya 0 |
| Tek koşu tanımı | `kur_ortak.kosu_sayisi()` | kayıtlı koşu aynı fonksiyonu toplar; şema düğümü ve rol dökümü onu `kayit_sayisi()` üstünden toplar |
| Günlük birimi | `kur_ortak.KAYIT_BIRIM` · `kayit_birimi()` · `toplam_birimi()` · `kayit_sayisi()` | her günlüğün birimi tek yerde (denetçi "hüküm", ötekiler "koşu"); bağlantı, günlük başlığı, gün başlığı, `/robots` dökümü ve şema düğümü buradan basar; birimi karışık toplam "kayıt" der, tek günlüklü rolün düğümü günlüğün kendi birimini. Denetçide `hukum.json` yazmamış dizin (yarım ya da süren koşu, `yarim_kosular()`) sayılmaz, adıyla `OLCUM["yarim"]`'e yazılır; kalan dizin sayısı ≠ okunan hüküm sayısıysa `KatDurdu` |
| Kurulu ↔ disk | `kur_r.py` | sayfada "kurulu" denen her skill diskte olmalı, sayıları eşit olmalı |
| Yer tutucu | `kur_r.py` | `@@` kalmamalı |
| Kesit | `kur_r.kesit_kapisi()` (`RECLA_KESIT` verilince) | ölçüm kökünde kesitten sonra doğan kayıt dosyası ya da `SKILL.md` 0, adı kesitten sonraki bir anı taşıyan koşu dizini 0. Kesit bugünkü diske verilirse sayfa BASILMAZ |
| Sayı eşliği | `test/sayi-esligi.test.mjs` | /, /yatirimci ve /robots'un günlüklere verdiği her sayı (bağlantı, rol toplamı, şema düğümü, toplam kayıt, denetçi özeti) günlüğün kendi sayısıyla eşit; /robots damgası her günlüğün en yeni satırından eski değil |
| Sayfa tarihi | `kur_ortak.sayfa_tarihi()` → `kur_cerceve.son_guncelleme()` · `kur_cerceve.sitemap_lastmod()` · `kur_r` (`dateModified`) + `test/sayfa-tarihi.test.mjs` | bir sayfanın "ne zaman değişti" sözü her yerde aynı gün: sitemap `lastmod` = sayfanın `dateModified`'ı = "Son güncelleme" = içeriğin GÖRÜNÜR gövde metninin (head · script · style · yorum · etiket/öznitelik sayılmaz; tarih alanları maskeli) git'te ilk göründüğü gün (3 Eki, PR #130 sahte tazelik); hiçbir commit'te yoksa basım günü. "Son commit" değil "ilk görünüş": dalda değişip geri alınan sayfa (PR #51'de dört günlük) main'deki gününü korur, aynı içeriği başka gün basmak tarihi değiştirmez. Var olan `lastmod` da güncellenir (önce yalnız eksik olan ekleniyordu: PR #51 öz-denetim 7. tur engel 2). Sitemap adresinin dosyası yoksa, `dateModified` ya da "Son güncelleme" içeriğin gününden ayrıysa (ör. `robots.html` elle değişti) ya da "Son güncelleme" biçimi tanınmıyorsa basım DURUR, yazılan dosya 0. Sınır: içerik eski bir hâline (A → B → A) dönerse A'nın ilk günü döner. Kural değişince üreticisi bugün basamayan sayfaların beyanı `kur_cerceve.py --tarih-goc` ile tek kaynaktan yeniden yazılır (tarih dışı bayt değişirse durur; normal basımda kapalı). Sınama: `kur_cerceve.py --tarih-sina` (kırmızı 12 · yeşil 2; sınama günü 2027-01-15, değişmeyen sayfa gününü korur, yalnız head/script değişen sayfa da) |
| Kaynak izi tabiri | `kur_ortak.terim_kapisi()` (bas · kur_r · kur_log · kur_vaka · kur_cerceve: çerçeve sayfaları + üreticisiz `/isletme-test`) | görünen gövde, TR/EN sözlükleri, kod özniteliği (`KOD_OZNITELIK`: class · id · href · src · type · style · on* …) dışındaki BÜTÜN öznitelikler (tek ve çift tırnak; `data-etiket` gibi CSS `attr()` ile basılanlar dahil), CSS `content:` dizgeleri, JSON-LD, baloncuk ipucu ve kutunun örnek kartlarında "ders", "profesör", "lesson", "professor" 0 (kullanıcı kararı 23 Eyl: tabir **kaynak izi · Source Trail**). Kayıt ADLARI (`RC_KIMLIK` değerleri: baloncuk başlığı + çipin `aria-label`'ı) ve betikte düz metinle basılan `aria-label`/`title` da taranır; kaynağın birebir CÜMLELERİ (`RC_SOZ` değerleri, alıntı) taranmaz. "demek" fiili yalnız `TERIM_FIIL`'deki birebir ifadeyle muaf. Sınama: `python3 tools/kur/kur_ortak.py --terim-sina [sayfa…]` (kırmızı 53 · yeşil 16; ipucu kapısının örnekleri dahil) · `python3 tools/kur/kur_cerceve.py --terim-sina` (kırmızı 6: basım durur, yazılan dosya 0 · yeşil 1) |
| Baloncuk ipucu | `tools/kur/ipucu.py` (TEK kapı, yan etkisiz) → `kur_ortak.ipucu_kapisi()` (terim_kapisi'nin ilk adımı: aynı beş üretici) + `test/ipucu-kapisi.test.mjs` (depodaki BÜTÜN `*.html` + `kimlikler3.js`; üreticisi kur_ortak'ı çağırmayan sayfalar dahil, ör. #36 `supervise/*`) | kullanıcı kararı 23 Eyl 09:2x: ipucu `bir daha dokun: kaynak izi` · EN `tap again: Source Trail`. (1) Eski ipucu kökleri (`ESKI_IPUCU`: "izin götürdüğü", "profesörün", "dersin kendi sözü", "the trail leads to", "professor's own", "lesson's own words"; MEKANIZMA-ADI §3.2a) sayfanın HAM metninde 0: betik, yorum, öznitelik; HTML varlığı (iç içe), JS `\uXXXX` · `\u{…}` · `\xHH` çözülür, NFC/NFD eşlenir, kesmenin her biçimi (’ ʼ …) tek, Türkçe harf katlanır, büyük/küçük ve boşluk farkı yok, etiketle bölünmüş sözcük birleştirilir. (2) Yeni ipucu harfi harfine: katlanınca eşit olan her geçiş birebir yazımla da eşit (`Tap again: source trail` durur). (3) Baloncuk betiği (`className="k-balon"`) olan her betikte iki dilin yeni ipucu yorum dışında birebir. (4) Çipli ve baloncuk betikli sayfa açıklama cümlesini (`ipucu.IZ_NASIL_TR`) birebir taşır; dil düğmesi olan sayfa EN'sini de. (5) İpucu satırının karşıtlığı her tema bloğunda ≥ 4,5:1 (balonun zemin/yazı jetonları sayfadan ve bağlı yerel stil dosyasından; opaklık harmanlanır; ölçülemeyen de durur). Sınama: `python3 tools/kur/ipucu.py --sina` (kırmızı 25 · yeşil 8) · `python3 tools/kur/ipucu.py` (depo taraması). `kur_cerceve`: kimlikler3.js'e eski ipucu geri konursa /hakkimizda'nın gömülü betiği onu taşır, basım durur, yazılan dosya 0 |
| Kaynak izsiz satır | `kur_r.sistem()` | /robots "her satırın kaynak izi yanında" der; kimliksiz sistem satırı basılmaz |
| İz sayısı | `kur_ortak.iz_cumlesi()` | /robots'un sayı cümlesi sayfanın kendi çiplerinden, kart klasörüne göre (müfredat · Business Mastery · Profit Systems · kartsız); adı bilinmeyen alan klasörü = `IzDurdu` |
| Örnek kart tablosu | `kur_ortak._tablo_tazele()` | kutunun örnek kartlarındaki sunucu tablosu metni `dogrula.js` ile aynı olmalı; eşleme tablodan sapmışsa kutu basılmaz |
| K51 tek anlam | `tools/kur/k51.py` (TEK kapı, yan etkisiz) → `kur_ortak.k51_kapisi()`: `bas.py` (index · yatırımcı) + `kur_cerceve.py` (/hakkimizda) + `kur_r.py` (/robots · /robots/kadro) · `test/k51-tek-anlam.test.mjs` (+ llms.txt ve `cevap/*.html`) | ders kararı K51 (27 Eyl): müşteri sayfasında robot sayısı ve araç adı basılmaz, akış "üç adım". Yasak: niteleyicisiz "üç robot" / "3 robot" / "three robots" · "Recla'nın üç robotu" · "üç robotluk kadro" · "hizmet hattı" (EN "service line") · "Recla'yı kuran robot" · "robotları kuruyor" · "Robotlar sırayla çalışır" · "Recla'yı … kurdu" öznesi PCS Yazılım değilse; ana sayfa ve `cevap/*` ayrıca rakamlı robot sayısı ve "ajan" ("ajans", "ajanda" değil); /yatirimci'de rakamlı robot sayısı yalnız kanıt bölümünde (`<section id="kanit">`), paragrafında kadro + sayım kuralı + koşuyla, üst bölümde (başlık + hero) "ajan" 0. /robots ve /robots/kadro'da (`kur_r.py`) kapı yalnız "kurdu" ailesini tarar (27 Eyl, #87: "Recla'yı kuran robot" · "robotları kuruyor" · "Recla'yı … kurdu/kuruyor" öznesi PCS Yazılım değilse); "N robot" orada K51'e uygun. Günlüklerde ve /robots/hareket'te kapı koşmaz. Türkçe: `ipucu.katla` (rcTrKatla karşılığı), `\b` yok. Geçmezse `K51Durdu`, yazılan dosya 0. Sınama: `python3 tools/kur/k51.py --sina` (kırmızı 32 · yeşil 21) · `python3 tools/kur/k51.py` (müşteri sayfaları + llms.txt) |

## Sayılar nereden gelir

Sayfadaki **hiçbir sayı elle yazılmaz**. Hepsi `kur_ortak.olcum()`'dan:

| Sayı | Nasıl |
|---|---|
| ders kartı (511) | `Bilinc/kartlar/{strategic-marketing,ai-automation}/*.md` sayımı; envanter kaydıyla birebir (KAPI 1) |
| içerikli (508) | `kart − kaldirilmis` (türetilir) |
| kaldırılmış (3) | **türetilir** (4 Eki, #138): `disk_sayim.kaldirilmis_kart()`: bitmiş alanlardaki kartın üst 8 satırında `> … yayından kaldırılmış` alıntı satırı (içeriksiz kart). 22 Eyl'de düz metin taraması 10 veriyordu (kaldırmayı ANLATAN kartlar), bu yüzden sabitlenmişti |
| kurulu sistem (türetilir) | `kur_ortak.skill_envanteri()`: `Robotlar/*/skills/*/SKILL.md` sayımı, başlığı taslak diyen beceriler hariç (`disk_sayim`; 4 Eki: 21 − 2 = 19) |
| robot · `/yatirimci` kanıt bölümü · `/robots` | **`olcum()`'dan değil**: kadro envanteri `envanter-son.json` → `sayilar.robot`, `kur_ortak.kadro_sayimi()` (`kur_kadro.oku()`, envanter kapısı; geçmezse sayfa BASILMAZ). Sayfa sayıyı envanterin günüyle basar ("robot (26 Eyl)", "26 Eyl envanteri"): kesitin anından ayrı ölçüm. 26 Eyl'e dek / ve /yatirimci `KADRO`'daki `KIMLIK.md` sayımından "3 robot" diyordu; `olcum()["robot"]` ve `["ust_rol"]` kalktı. Kapı: `test/sayi-esligi.test.mjs` 7 (rakamla her robot sayısı = envanter; yazıyla "üç robot" DUR) · K51 (27 Eyl): / robot sayısı basmaz (sayaç "3 adım"), /yatirimci yalnız kanıt bölümünde (kadro + sayım kuralı + koşu), başlığı "üç adım" |
| adım (3) | `len(ROL)` yazıyla (`kur_ortak.adim_sayisi()`): şemanın düğümleri organized · optimized · systemized adımdır, robot değil ("Recla üç adımda çalışır: önce kaçağı teşhis eder, sonra …", `adim_cumlesi()`; K51 kalıbı birebir). 26 Eyl'e dek "üç robot", #78'de "üç hizmet hattı" idi |
| kayıtlı koşu | `Robotlar/*/kayit/<zaman damgası>` benzersiz sayımı (denetçide yalnız `hukum.json` yazmış dizin) |
| ölçüm tarihi | kaynak dosyaların en yeni `mtime`'ı |

Şirket künyesi de elle yazılmaz: unvan, kaşe adresi, VKN, MERSİS, kuruluş yılı, kurucu ve `/yatirimci`'nin kurumu
`kur_ortak.kase()` ile `Bilinc/recla/OLGULAR.md`'den okunur (şefin dosyası, salt okunur). Posta kodu (34303) kaşede
yok, canlı JSON-LD'deki değer olarak `KURUM`'da durur.

## Kadro envanteri · `/robots` kadro katmanları (25 Eyl, robots-envanter)

Kullanıcı (25 Eyl, birebir): *"robot sayisini yanlis soyluyon sirf benim bildigim 15 tane robot var sen siteye 3 yazmissin"*.
Eski `/robots` "Üç robot, iki üst rol" ve "3 robot" diyordu; "3" `kur_r.py`'de `@@ROBOT@@` = hizmet şemasının **grup** sayısıydı.

| Parça | Dosya | İş |
|---|---|---|
| Ölçüm | `envanter.py` | diskten ve kayıttan: robot (tanım dosyası olan adlı işçi; `KIMLIK.md`'siz klasör sayılmaz) · Recla'nın ve işçi oturumlarının asistan robot koşuları (`~/.claude/projects/**/subagents/*.meta.json`, rol açıklamadan sabit kurallarla) · oturumlar (şef · işçi · başsız robot) · The Reader'ın mesaj ZAMANLARI (içerik okunmaz) · sistemler (akış · veritabanı · üretici · zamanlı iş · skill) · araçlar ve sahipleri (kanıt dosya:satır) · kaynak alanları |
| Basılı son ölçüm | `envanter-son.json` | `envanter.py --yaz` çıktısı; `/robots` bundan basılır (yoksa ya da kapıdan geçmezse sayfa BASILMAZ) |
| Sayfa | `kur_kadro.py` (`kur_r.py` içe aktarır) | Kadro (tepe, bitişik ve değişmez: The Reader · The Run Keyboard (tek robot) · Recla · lider robot · One Key Robotu · Recla'nın asistan robotları) · Adlı robotlar · İşçi oturumlarının asistan robotları · Kayıtlar (beş günlük) · Sistemler · Araçlar ve sahipleri · Numaralı robotlar (6. Robot; "1–5. Robot · zamanla açıklanacak") · Kaynak alanları |
| Kapı | `envanter.kapi()` (+ `sira_kapisi()`) · `kur_kadro.kadro_kapisi()` · `kur_kadro.hiyerarsi_kapisi()` · `test/robots-envanter.test.mjs` | SIRA (kullanıcı 25 Eyl 23:0x-23:2x): katman 0'da yalnız The Reader; tepe dörtlü bitişik, önünde ve arasında başka robot ya da satır yok; numaralı robotlar araçlardan sonra, kaynak alanlarından önce; "Her şey GEO Robotu'na hizmet ediyor" sayfada 0; `sayfa_sira_kapisi()`: hero'dan tepeye kadar robot ya da kaynak alanı adı 0 (site geneli başlık satırı kapsam dışı). SAYIM: robot = `sayilan_robot` (adlı + tepede olup adlılarda olmayan + numaralı), aynı kimlik iki kez = DUR. JSON'a yalnız sayı, zaman, sözlük kimliği girer; ajan açıklaması ve unvanlı ad ("<Ad> Hanım/Bey/Hoca") JSON'da 0; yeni bölümlerde "ders", "kampüs", para sözcükleri 0; sayfadaki her kadro sayısı JSON'la bayt bayt |

```bash
python3 tools/kur/envanter.py                                   # ölçer, özet yazar; dosya yazmaz
python3 tools/kur/envanter.py --sina                            # kırmızı 20 · yeşil 6 (geçici kopyada)
python3 tools/kur/envanter.py --yaz tools/kur/envanter-son.json # sayfanın kaynağı
RECLA_OLCUM_KOK=<kesit> RECLA_KESIT=<an> python3 tools/kur/kur_r.py robots.html   # öteki sayılar kesitle (yukarıda)
node --test test/robots-envanter.test.mjs
```

İki ölçüm, iki saat: kurulu hizmet, kaynak kaydı, kart ve günlük sayıları kesitin (`RECLA_KESIT`) anını; robot, asistan robot,
oturum, sistem ve araç sayıları envanterin anını gösterir. Sayfa ikisini de yazar. Canlı n8n'e bağlanılmaz: akışların açık/kapalı
hâli kayıtlı en yeni liste dosyasından (`n8n.sh` liste çıktısı) okunur, saati sayfada yazar.

## Dosyalar

| Dosya | Ne |
|---|---|
| `bas.py` | `index.html` + `yatirimci.html` basar; `<head>` metası ve JSON-LD burada |
| `kur_ortak.py` | ortak katman: `olcum()` · iki dilli metin · JSON-LD · `css_kapisi()` · CSS |
| `kur_k.py` | kullanıcı sayfasının metni ve teşhis formu |
| `kur_y.py` | yatırımcı sayfasının metni |
| `kur_r.py` | `robots.html` (kadro sayfası), dört kapılı; kadro katmanları `kur_kadro.py` ile `envanter-son.json`'dan |
| `envanter.py` · `envanter-son.json` · `kur_kadro.py` | kadro envanteri ölçümü · basılı son ölçüm · `/robots` kadro bölümleri (yukarıda) |
| `kur_log.py` · `kur_karne.py` | robot başına yapım günlüğü · satış karnesi veri katmanı (beyaz liste) |
| `kur_vaka.py` | anonim vaka sayfası (`Bilinc/recla/vakalar/*-anonim.md`) |
| `kimlik_ekle.py` | eksik ders kimliğini karttan sözlüğe ekler |
| `kur_cerceve.py` | statik sayfaların ortak başlık/altbilgi, AA renkleri, em dash temizliği, kaşe künyesi (`kunye_hizala()`: şirket bloğu, veri sorumlusu, JSON-LD kurum düğümü) |
| `kimlikler3.js` | kaynak izi → kaydın adı ve kaynağın kendi cümlesi (baloncuk; ipucu satırı `bir daha dokun: kaynak izi` · `tap again: Source Trail`); sonradan basılan çipleri de bağlar |
| `kur_cevap.py` · `cevap_metin.py` · `cevap-dayanak.json` | GEO cevap sayfaları (25 Eyl, Cevap robotu): 12 hedef soru (varsayılan dil sorunun dili, öbürü TR/EN düğmesinde) · `/cevaplar` dizini · `/vaka/recla-geo` (sayılar ölçüm dosyalarından) · site haritası ve llms.txt'de YALNIZ kendi satırları. Kapılar: site cümlesi birebir · sayının kaynağı · başlık/açıklama · hedef sorunun kendi sayfası · FAQPage = görünen · kaynak izi ham derste (`--dayanak`) · ölü bağlantı · kişi/müşteri adı · vaka ad karışıklığı tablosu ham cevaplarda birebir · ordu satırı koşu kayıtlarıyla. İddia kovaları (27 Eyl): görünen her paragraf ya kaynak izi çipi (ders) ya ölçüm nesnesi izi ya da tek gerekçeli "iddia değil" taşır; çipsizlerin kovası `cevap-kova.json`'da, `--kova` TSV yazar. K51 kapısı her sayfada; cevap türünde "ajan" muafiyeti metin türüyle ve konumla (`cevap-k51-muaf.json`, basımda üretilir). Varlık tanımı her sayfada: "Recla (recla.app), PCS Yazılımın yapay zekâ ürünü"; JSON-LD `about` Teknik robotunun Brand düğümü (`kur_ortak.MARKA_ID`) varsa `#marka`, yoksa `#kurum`. Vakanın ilk bölümü 12 hedef soru: birebir, cevap sayfasına bağlı, altı motorun tabanıyla; vaka ve dizinde kampüs ve fiyat sözcüğü 0 (soru metni hariç). Sınama `--sina` (kırmızı 28 · yeşil 1) · `test/cevap-sayfalari.test.mjs` |
| `ortak.css` · `canli2.js` | ortak tasarım katmanı · canlı teşhis alanı |
| `kur_t.py` | eski teşhis sayfası (tarihsel; basımda kullanılmaz) |
| `_eski/` | koşturulmayan üreticiler, silinmedi. `kur_n8n.py` (24 Eyl): `n8n-workflows/teshis-formu.json`'un bayat üreticisi; koşarsa webhook Header Auth'u olmayan eski akışı yazar. Sebep ve ölçüm `_eski/README.md`. Kapı `test/kur-teshis-uretici.test.mjs`: `tools/kur` altında (`_eski` dahil) o dosyayı yazan her üretici depo dışı kopyada koşar, yazdığı akışta webhook Header Auth yoksa kırmızı |

## Taşıma notu

Bu dizin 22 Eyl 2026'da `$/Bilinc/recla/kur/`den taşındı. Sebep: üretici git dışındayken
denetçi değişiklikleri diff'te göremiyordu ve versiyonsuz üretici "elle yazılmış sayı 0"
kapısını bir sonraki elle düzenlemede kırardı. Eski konumdaki kopya silinmedi, `00-TASINDI.md` ile işaretlendi.

## Canlı hareket · `/robots` bölümü + `/robots/hareket` (24 Eyl, robots-canli)

Kullanıcı (24 Eyl 19:4x, birebir): *"recla.app/robots sayfasi neden calismiyor, yani sayfa aciliyor ama aktif calismiyor robotlar
tonlarca is yapti, neden kanitlamiyorsun aktif"*. Sayfa 10:02'de basılıp donmuştu; veri yolu yoktu.

| Parça | Dosya | İş |
|---|---|---|
| Toplayıcı | `hareket.py` | kayıt dizinleri + main birleşmeleri + n8n çalışmaları (GET) → sabit sözlüklü satır; YAPI + METİN kapısı, `--sina` kırmızı/yeşil |
| Yazma | `n8n-workflows/robot-hareket.json` → `robot_hareket_yaz()` (0078) | Header Auth; doğrulamanın tamamı veritabanında, hepsi ya da hiç |
| Okuma | `vercel.json` rewrite `/robots/hareket.json` · `/robots/hareket-tam.json` → `robot_hareket_oku()` (anon, STABLE) | aynı köken: CSP `connect-src 'self'` değişmez |
| Basılı son durum | `hareket-son.json` (`hareket.py --anlik`) | JS çalışmasa, akış bağlanmasa da sayfa son ölçülen hâli basar |
| Sayfa | `kur_hareket.py` (bölüm + `/robots/hareket`) · `kur_r.py` bölümü içe aktarır | ≤60 dk "canlı · son güncelleme N dk önce" · >60 dk "akış durdu" · cevap yoksa basılı durum |
| 7/24 | `tools/launchd/app.recla.hareket.plist` + `hareket-topla.sh` | 15 dk; depoda hazır, yüklenmedi |

```bash
python3 tools/kur/hareket.py --kuru                              # yazma yok; n8n için: kasa.sh n8n-api -- python3 …
python3 tools/kur/hareket.py --sina                              # kırmızı: sahte müşteri/e-posta/jeton kaydı → çıktıda 0
kasa.sh n8n-api -- python3 tools/kur/hareket.py --anlik tools/kur/hareket-son.json
RECLA_OLCUM_KOK=<kesit> RECLA_KESIT=<an> python3 tools/kur/kur_r.py robots.html   # /robots'un öteki sayıları kesitle (yukarıda)
python3 tools/kur/kur_hareket.py && python3 tools/kur/kur_hareket.py --sina
```

**Serbest metin 0:** basılan her alan ya sayı, ya zaman, ya kümeden bir değer (`ROBOT` · `TUR` · `SONUC` · `ETIKET`). Dal, sha,
dizin adı, görev metni, model, maliyet, müşteri adı, e-posta, akış adı pakete girmez; girmeye kalkarsa `HareketDurdu`. Aynı kümeler
0078'in CHECK kısıtlarıdır (`test/robot-hareket.test.mjs` eşliği ölçer); veritabanı da serbest metni reddeder
(`supabase/tests/robot_hareket_sinama.py`). Saati kayıtta olmayan iş kaydı alınmaz (saat uydurulmaz). Başka projenin yayın
bekçisi kaydı alınmaz. Supabase `events` satırları ████: kasada service yolu yok.

**Onarım (24 Eyl 20:5x, PR #60 sınayıcı GEÇTİ sonrası; kullanıcı "Authenticity - True Power"):**

| # | Sorun | Onarım | Kırmızı örnek (e2b99cf'de kırmızı, şimdi yeşil) |
|---|---|---|---|
| D1 | n8n'in 291 çalışmasının 250'si sınama ya da sonradan değiştirilen ("-eski") sürüm; sayfa hepsini iş diye sayıyordu | akış ADINDAN tür `sinama` (etiket `akis_sinama` · `akis_eski_surum`, "gerçek iş sayılmaz"); `s24 · g7 · toplam` yalnız gerçek iş, `sinama24 · sinama7` ayrı; başlık "Recla 7/24 çalışıyor · son 24 saatte N hareket" | 10 çalışma → eski s24 9, yeni gerçek 3 · sınama 6 |
| D2 | paket penceresiz: ~30 günde 5000'i geçer, 0078 reddeder, akış durur | son `PENCERE_GUN`=30 gün, en çok `PAKET_UST`=4000; gelecek zaman atılır | 6000 dizinlik geçmiş → eski 6000, yeni 3086 · 30 günde 6000 → 4000 |
| D3 | tek bozuk kayıt (pr 123456, `…00.12Z` Python 3.9) bütün toplamayı düşürüyordu | kayıt başına yakala-say-atla (`bozuk` · `pr_aralik_disi` · `yapi_disi`); `zaman_coz` 3.9'da kesirli Z'yi çözer; KÖK okunamazsa yine durur | eski: `yapı: pr sayı aralığında değil` / `ValueError` · yeni: 5 satır, bozuk 3 |
| D4 | satırdaki "kayıt" bağlantısı sabah donmuş günlüğe gidiyordu (24 satırın 24'ü günlükte yok) | bağlantı adı "günlük · son satırı 24 Eyl 07:04" (günlüğün kendi `<time>` öğesinden); günlükleri yeniden basmak daha büyük değişiklik (kur_log + kesit + sayı eşliği) | test `6 · D4` |
| D5 | boş paket nabzı tazeliyor, sayfa iş görmeden "canlı" diyordu | toplayıcı boş paketi göndermez · 0078 boş paketle nabzı değiştirmez · JS liste boşsa "canlı" demez | eski 0078: boş paket → `son_yazim` dolu, `son[]` 0 |

**Canlı hareket · kurulum:** tam komutlar, doğrulama ve geri dönüş `$/Bilinc/recla/kararlar-24eyl/robots-canli/UYGULAMA.md`'de. Özet (şef, sırayla):
1. **Migration:** `supabase/migrations/0078_robot_hareket.sql` canlıya (birleştirmeden ÖNCE: yoksa `/robots/hareket.json` 404
   döner, sayfa basılı durumda kalır ama tarayıcı konsoluna bir 404 düşer). Doğrula: `curl -s https://ksbxeauuxzcwsccfjgpc.supabase.co/rest/v1/rpc/robot_hareket_oku?apikey=<anon>&n=1` → `{"surum":1,…}`.
2. **İlk toplama:** kasaya `robot-hareket` sırrı (rastgele ≥32 karakter) + `kasa.sh` ESLEME'ye
   `"robot-hareket|robot-hareket*|RECLA_HAREKET_SIR"` → `EK_SIR=robot-hareket n8n.sh credential httpHeaderAuth "Recla Robot Hareket" name=X-Recla-Hareket value=--kasa:RECLA_HAREKET_SIR --uygula`
   → `n8n.sh import n8n-workflows/robot-hareket.json --cred httpHeaderAuth:recla-robot-hareket=<id>:"Recla Robot Hareket" --cred postgres:recla-postgres=0RrRQGJ2Gsb7UA1J:"Recla Supabase Postgres" --uygula`
   → `kasa.sh n8n-api,robot-hareket -- python3 tools/kur/hareket.py --gonder` (beklenen: `gönderildi: N satır → 200`).
3. **launchd:** toplayıcı kendi bağımsız klonundan koşar (worktree değil): `git clone git@github.com:uzayzihin/Recla.git ~/.recla/hareket-toplayici`,
   sonra `sed -e "s#__DEPO__#$HOME/.recla/hareket-toplayici#g" -e "s#__HOME__#$HOME#g" tools/launchd/app.recla.hareket.plist > ~/Library/LaunchAgents/app.recla.hareket.plist`
   (yüklü plist bunu çağırır: `/bin/bash $HOME/.recla/hareket-toplayici/tools/launchd/hareket-topla.sh`)
   → `launchctl bootstrap gui/$(id -u) ~/Library/LaunchAgents/app.recla.hareket.plist` → `tail ~/Library/Logs/recla-hareket.log`.
   ████ ölçülmedi: arka plandaki bash'in `~/Documents` erişimi (macOS izin penceresi) ilk koşuda istenebilir; günlükte "Operation not permitted" görülürse izin verilir.

## H1 konuşma kaynağı + H2 working-robots canlı (25 Eyl)

Fiş `$/Bilinc/recla/kararlar-25eyl/HAREKET-KAYNAKLARI.md:137-138`. Kullanıcı (25 Eyl, birebir): *"tum bu sureci logluyorsun di mi
calisan robotlar ve sistemlerde gozukecek"* · *"buradaki suruyor 0 yazisi beni tilt ediyor"*.

| Parça | Dosya | İş |
|---|---|---|
| Kaynak | `hareket.py` `oku_konusma` · `konusma_satirlari` | `$/Bilinc/orkestra/konusma/hareket-konusma.jsonl` (ya da `RECLA_KONUSMA`); satır yalnız kanıt eşi (`…-kanit.jsonl`, aynı sıra ve zaman) varsa; aynı (zaman, özet) bir kez; dosya yoksa `kurulmadi` (0 değil) |
| Gizlilik süzgeci | `hareket.py` `ozet_suz` | kişi adı · e-posta · adres · telefon · fiyat · araç adı + yayın kuralları (müşteri adı · kaynak adı · eski tabir · sır izi · iç iz · biçim); satır bütün olarak kalır, sebebiyle sayılır; YASAK'ın ve terim kapısının üst kümesi |
| Sahip | `hareket.py` `sahip_bul` | adında (dizin · dal · akış) müşteri kısa adı geçen satır o müşterinin, öteki her satır ve bütün konuşma satırları Recla'nın |
| Yazma | `robot_hareket_yaz()` sürüm 2 (0082) | + `sahip` · `ozet` · kaynak durumu; sürüm 1 (bugünkü toplayıcı) değişmeden çalışır; toplayıcı sürümü okuyucudan yoklar (`yazici_surumu`) |
| Okuma | `vercel.json` · 0082 | `/robots/hareket.json` → `robot_hareket_oku` (konuşmasız, /robots değişmez) · `/robots/hareket-tam.json` → `robot_hareket_konusmali_oku` · `/recla/hareket.json` ve `/supervise/hareket.json` → `robot_hareket_sahip_oku` |
| Sayfa | `kur_hareket.py` · `kur_musteri.py` | /robots/hareket konuşma satırını `lang="tr"` özetle basar, ayrı sayar · working-robots: "0 sürüyor" yok; son hareket kutusu + "Canlı hareket" bölümü tarayıcıda dolar; basılı hâl "canlı akış bağlanmadı" |

```bash
python3 tools/kur/hareket.py --kuru                              # konuşma: okunan · alınan · süzgeçte kalan (sebep sebep)
python3 tools/kur/hareket.py --sahip-anlik recla /tmp/r.json     # /recla/hareket.json'un cevabıyla aynı biçim (önizleme)
PGHOST_ARG="-h 127.0.0.1 -p <port> -U postgres" python3 supabase/tests/robot_hareket_sahip_sinama.py <db>
python3 tools/kur/kur_musteri.py recla && python3 tools/kur/kur_musteri.py supervise   # portallar (kapılar + iki kilit)
```

**Sıra (şef):** (1) `0082` canlıya, BİRLEŞMEDEN ÖNCE (geri uyumlu; yeni okuma yolları birleşince ilk istekte bu fonksiyonları
arar) · (2) birleştir · (3) toplayıcının klonu main'e çekilir: launchd `app.recla.hareket` → `~/.recla/hareket-toplayici`
(bağımsız klon). `hareket-topla.sh` yalnız `git fetch` yapar, checkout yapmaz; kopya kendiliğinden main'e geçmez:
`git -C ~/.recla/hareket-toplayici pull --ff-only origin main`. Okuyucu `"yazici": 2` dediğinde toplayıcı sürüm 2 gönderir,
satırlar sahibiyle portala düşer.
Basılı son durum (`hareket-son.json`) bu değişiklikte tazelenmedi: tazelemek `robots.html`'in kesitle yeniden basımını ister
(test `4`, sayı eşliği).

## Ajan koşuları + görünürlük kuralı (25 Eyl, 0083)

Kullanıcı (25 Eyl, birebir): *"sen neden robotlari sistemleri yok sayiyior log vermiyorsun robots/hareket sayfasinda da eksik her
sey"* · *"recla app tum musterilerde olur, tum musteriler de /recla da olur, ama bir baska musteri bir baska musteride olmaz"* ·
*"hangi robotun ajanlariysa onlara o robotun asistan robotu de ve robotlarin gercek logunu paylsalim"*. Ders a0GjG6td
`kareler-ocr.jsonl:7568` "Log everything - every action auditable".

| Parça | Dosya | İş |
|---|---|---|
| Kaynak | `hareket.py` `oku_ajan` · `_kosu_oku` · `_journal` | `~/.claude/projects/*/<oturum>/subagents/agent-*.meta.json` (+ `workflows/wf_*/journal.jsonl`) ve eşi `agent-*.jsonl`, satır satır (belleğe alınmaz). Her koşu bir satır; bitmemiş koşu satır olmaz, sayılır ("şu an koşan" = son yazımı `KOSAN_DK` dk'dan yeni); dökümü diske yazılmamış koşu "dökümsüz" sayılır |
| Rol | `hareket.py` `ROL_AD` · `ROL_FIIL` · `ROL_KALIP` · `rol_bul` | robot = rol (18 rol, tablo betikte açık); "ders okuyucu" yayında "kaynak okuyucu" |
| Asistan robotu | `oku_ajan` (üst zinciri) | `spawnDepth` 1 → "Recla'nın asistan robotu"; 2 → `toolUseId`'si hangi koşunun Agent çağrısıysa onun rolünün asistanı (`parentAgentId` yalnız teyit); bulunamazsa "üstü belirsiz" |
| Alanlar | `satir` | tuş (şef fişi · iş akışı) · süre · araç sayısı = adım sayısı · jeton (son model çağrısının dört kullanım alanının toplamı; yoksa null = "ölçülemedi") · durum (bitti · durduruldu · hata · yarım) · şablon özet (ad yok) |
| Adım süzgeci | `adim_suz` | `ozet_suz`'un bütün sınıfları + 2-160 biçim + iki tireli tanımlayıcı + müşteri sözlüğü (`musteri_sozlugu`: `Bilinc/recla/musteriler/*.md`; yalnız bellekte) + tanımlayıcı iğneler. Geçmeyen adım silinmez: "adım · ayrıntı gizli (gizlilik)" |
| Sahip | `ajan_sahibi` | açıklama · iş akışı etiketi ve evresi · dal · proje adında tek müşteri → o müşteri (portalı yoksa `musteri`); iki müşteri → `musteri`; yoksa Recla. İç içe koşu üstünün müşterisini taşır (üst sürerken de) |
| İç kanıt + tekrar | `defter_*` · `gonderilecek` | defter (`~/.recla/hareket-ajan-defter.json`, `RECLA_AJAN_DEFTER`): kimlik → oturum · ajan · üst ajan + iz. Yalnız yeni ya da değişen koşu gider; defteri yalnız `--gonder` yazar, yazıcı 2xx döndükten sonra |
| Yazma | `robot_hareket_yaz()` sürüm 3 (0083) | ana paket + ajan paketleri (≤400 satır, ≤1,5 MB); adımlar `robot_hareket_adim`'e; sürüm 1 ve 2 değişmez |
| Görünürlük | 0083 okuyucuları · `gorunur_mu` · `sahip_goster` | müşteri portalı: Recla + o müşteri · /recla: hepsi, ad izni kayıtlı değilse "müşteri" (`robot_hareket_musteri.ad_izni`; Supervise ASKIDA) · başka müşteri ASLA · /robots değişmez |
| Okuma | `vercel.json` · 0083 | `/robots/hareket-ajan/<sayfa>` → `robot_hareket_ajan_oku` · `/robots/hareket-log/<koşu>/<sayfa>` → `robot_hareket_log_oku` (koşu = kimliğin ilk 12 hanesi) |
| Sayfa | `kur_hareket.py` (`ajan_bolumu` · `JS_AJAN`) · `kur_musteri.py` (`JS_CANLI` · `canli_hareket_bolumu`) | /robots/hareket: üstte "şu an koşan ajan", "N rol, M koşu", rol başına toplam, sayfalı liste, her koşunun logu · working-robots: sahip etiketi + son 10 ajan koşusu |

```bash
python3 tools/kur/hareket.py --kuru                                   # ajan: meta · satır · sürüyor · adım · gizli adım (sebep sebep) · rol
python3 tools/kur/hareket.py --kuru --json --surum 3                  # --gonder'in boş defterle göndereceği paketler
python3 tools/kur/hareket.py --ajan-yayin /tmp/ajan-yayin.json.gz     # yayının tamamı (kapılardan sonra yazılır; ölçü)
PGHOST_ARG="-h 127.0.0.1 -p <port> -U postgres" python3 supabase/tests/robot_hareket_ajan_sinama.py <db>
```

**Sıra (şef):** (1) `0082` ve `0083` canlıya, BİRLEŞMEDEN ÖNCE (geri uyumlu) · (2) birleştir · (3) toplayıcı döngüsü bu kodun olduğu
çalışma kopyasına geçer; okuyucu `"yazici": 3` dediğinde toplayıcı ajan paketlerini gönderir (ilk turda bütün koşular, sonra yalnız
yeni ya da değişen). Basılı son durum (`hareket-son.json`) tazelenmedi (robots.html'e dokunulmadı): ajan bölümü basılı hâlde dürüst boş.

## Asla azalmayan sayaç · `/robots/sayac.json` + `/robots/anlik.json` (29 Eyl, S22 · 0089)

Kullanıcı (birebir; döküm 1495f1d1, 29 Eyl 05:26-05:27, `soz_topla.py bul`): *"LOG EVERYTHING - EVERY ACTION AUDITABLE"* ·
*"dalga mi geciyorsun son gunlerde milyonlarca hareket oldu bir sey degismiyor robots sayfasinda"* · *"25- CANLI PLANINDA MILYARLARCA
CIKIYORDU O 4 GUN ONCEKI PLAN SU AN 10 MILYARLARCA CIKMASI LAZIM"*. Plan (söz alıntısı değil): K22 · K23, sayaç asla eksilmez, altındaki
log zamanla arşivlenir (`25-CANLI-PLAN.md` Context :427; oradaki 26 Eyl "birebir" sözünün döküm karşılığı yok, 538 döküm: 0). Ölçüm (29 Eyl 05:3x): canlı `/robots/hareket.json`
7 günde 734 satır; aynı 7 günde dökümlerde 88.759 tekil araç çağrısı ve 18,45 milyar tekil jeton. `sayac.json` / `anlik.json` 404'tü.

| Parça | Dosya | İş |
|---|---|---|
| Toplayıcı | `hareket_sayac.py` | bütün kaynaklar ARTIMLI (dosya başına ofset): `~/.claude/projects` (üst döküm · alt ajan · iş akışı) · masaüstü ajan oturumları (gizli `.claude` iç dökümü dahil) · `Robotlar/**/akis.jsonl` · eylem defteri · bütün ortak git dizinleri · otomasyon sunucusu yürütmeleri (anahtar kasadan) · Masters (dizin mtime'ı) |
| Defter | `~/.recla/hareket-defter.sqlite` (`RECLA_SAYAC_DEFTER`, izin 600) | imleç · yanıt (message.id, alan başına MAX) · çağrı (tool_use_id) · oturum · commit (hash) · eylem · yürütme · arşiv · çapa. Satır SİLİNMEZ (tetik), yüksek su DÜŞMEZ (tetik + `.yuksek-su.json` aynası, sürüm 2: değer + zaman) |
| İkinci ayna | `$/_arsiv/sayac/hareket-yuksek-su.json` (`RECLA_SAYAC_AYNA2`, "" = kapalı; izin 600) | defterden BAŞKA dizinde aynı yüksek su: `~/.recla` bütünüyle kaybolsa da (defter + ayna) sayaç düşmez, yeni hareket aynı turda eklenir (`--sina` T8; kırmızı örnek: ikinci ayna da yoksa düşer). Yalnız küme anahtarı ve sayı taşır. Yazılamazsa tur durmaz, özet satırı "yazilamadi" der |
| Kopya döküm | `imlec.kopya` | kökün içinde başka yola kopyalanan ya da taşınan döküm (aynı kaynakta ilk 4 KB özeti aynı, en az 256 bayt) yeni döküm/koşu sayılmaz; gerçekten yeni döküm sayılır. Yalnız YENİ satırda karar: eski satırlar yeniden sınıflanmaz (sayı düşmez, yüksek suyun altında donmaz). 29 Eyl gerçek defterde 1 örnek: aynı robot koşusunun 3 kopya `akis.jsonl`'i (eski satır, sayıda kalır) |
| Yayın değeri | `sayac_nesnesi()` · `yuksek_su()` | MAX(SUM, yüksek su, çapa terimi): döküm arşivlense ya da silinse de sayı düşmez. Hiç okunmamış kaynağın birimi yazılmaz (0 değil); bir kez yayınlanan anahtar (kaynak kırılımı dahil) bu turda ölçülmese de kalır |
| Defter kaybı | `yuksek_su()` · `capa` tablosu | dış yüksek su: ayna · basılı `sayac-son.json` · `--yaz` hedefi · yayındaki okuyucu. Defterin kendi yüksek suyunu aşan ve defterin W zamanına kadar açıklayamadığı dış değer P ÇAPA olur: yayın = P + W'den sonra doğan hareket. Kayıptan sonra yeni hareket aynı turda eklenir (donma yok), yeniden okunan eski döküm çift sayılmaz (29 Eyl doğrulayıcısı T5 · T6 · T7) |
| Arşiv | `hareket_arsiv.py` | 30 günden eski, defterin SONUNA KADAR okuduğu dökümü `$/_arsiv/log/<kaynak>/…gz`'ye sıkıştırır, açıp SHA-256 ile doğrular; yalnız `--uygula` ile kaynağı kaldırır (taşır). Varsayılan kuru. İzin: `.gz` 600, arşiv klasörleri 700 (kaynak dökümler gibi; iki kullanıcılı Mac) |
| Yazma | `robot_hareket_yaz()` sürüm 5 (0089) | sayaç + kaynak kırılımı + durum + anlık + dakika özeti (H1-H4 × rol). **Toplamı küçülten paket REDDEDİLİR** (hepsi ya da hiç); sürüm 1-4 aynen 0088'e (`robot_hareket_yaz4`) |
| Okuma | `vercel.json` · 0089 | `/robots/sayac.json` → `robot_hareket_sayac_oku` · `/robots/anlik.json` → `robot_hareket_anlik_oku` (anon, STABLE, "yazici": 5). 0088 okuyucuları DEĞİŞMEDİ ("yazici": 4) |
| Basılı son durum | `sayac-son.json` (`hareket_sayac.py --yaz`) | sayfa bundan basılır; kapıdan geçmezse basım DURUR. `--yaz` hedefteki basılı sayıdan küçük ya da eksik anahtarlı sayacı YAZMAZ (küçülme kapısı, çıkış ≠ 0) |
| Sayfa | `kur_hareket.py` `toplam_html` + betik | /robots ve /robots/hareket'te "Asla azalmayan sayaç": jeton · araç çağrısı · model yanıtı · kod satırı · robot koşusu · arşiv dosyası. Yalnız mevcut sınıflar (yeni CSS 0); sayının `<b>`'si içinde eleman yok (`.hk-sayac span` kuralı onu 13,5 px soluk basardı), çeviri anahtarı `<b>`'nin kendisinde. Canlı değer basılıdan küçükse YAZILMAZ |
| 7/24 | `tools/launchd/hareket-topla.sh` | hareket gönderiminin ardından `hareket_sayac.py --gonder`; 0089 uygulanmadıysa "sayaç GÖNDERİLMEDİ" yazar, 0 döner |
| Anlık gönderim (K24) | `hareket_sayac.py --izle` · `tools/launchd/hareket-anlik.sh` · `app.recla.hareket-anlik.plist` (depoda, YÜKLENMEDİ) | **Karar (şef, 29 Eyl 17:1x):** stat imzalı en çok 60 sn'lik yoklama, planın "olay tetikli POST"unun VEKİLİDİR (XJUqWH34 ASR:79 "Proxies are acceptable."); kanca yok. En çok 55 sn'de bir döküm köklerinin ve defterin imzası (yalnız stat, ~0,9 sn) + sınıf sınıf koşan ve son 60 sn; değiştiyse hafif tur (git · akış · arşiv YOK; durumları son tam turdan taşınır) + sürüm 5 paketi. Değişim yoksa tur da gönderim de yok. **Kilit:** 900 sn turu defteri tutarken `--izle` en çok ARALIK kadar bekler (120 değil), sonra o yoklamayı atlar ve bir sonrakinde dener (`--sina`: tutucu 6 sn · sınır 1,5 → 1,5 sn bekleyip atladı; tutucu 4 sn · aralık 1 → 3 yoklama atlandı, bırakınca 0,0 sn'de paket). 900 sn toplayıcısı AYNEN |
| Koşan (K25) | `canli_olc` · `ps_olc` · `kosan_hesapla` · `kosan_kapisi` | **Plan (25-CANLI-PLAN:453, :514) ve şef kararı (29 Eyl 17:1x):** koşan = o an canlı her şey, SINIF SINIF: `surec` (ps: model CLI + uygulama + onların altındaki node; 3 macOS hesabı) · `ust_oturum` · `alt_ajan` · `is_akisi` · `masaustu` · `robot` (son 5 dk'da yazılan döküm, yalnız bu hesap) · `denetci` (denetle.py süreci ya da son 5 dk'da yazılan denetçi kayıt dizini) · `akis_aktif` (otomasyon sunucusu, salt okur GET, kasa `n8n-api`) · `zamanli` (launchctl, etiketinde "recla") · `saglik` (5 servis ucundan HTTP 200 veren) · `sekme` (ölçülmedi: tarayıcı otomasyon izni ister). **ps ALT SINIRDIR:** koşan < ps → kapı DURUR. Ölçülemeyen sınıf 0 yazılmaz: `olculemedi` listesinde, toplama girmez. Sınıflar ayrı katman: aynı iş iki sınıfta görünebilir, toplam "o an canlı nesne" sayısıdır. Yayına yalnız sınıf kodu + sayı (hesap adı · yol · kimlik → DUR); hesap başına kırılım yalnız yerel özette ("bu hesap" / "öteki hesap N") |

```bash
python3 tools/kur/hareket_sayac.py --kuru                       # bir tur + özet (yalnız yerel defter yazılır; ilk tur ~2 dk, sonra ~1-3 sn)
python3 tools/kur/hareket_sayac.py --kuru --json                # sayac.json + anlik.json biçimi + sürüm 5 paketi
kasa.sh n8n-api -- python3 tools/kur/hareket_sayac.py --yaz tools/kur/sayac-son.json   # basılı son durum (yürütmeler dahil)
python3 tools/kur/hareket_sayac.py --sina                       # kırmızı/yeşil 75 (sahte kökler + sahte ps/ağ/launchctl; T5-T8, kopya döküm, K24 izle + kilit, K25 sınıf sınıf)
python3 tools/kur/hareket_sayac.py --izle --kuru --tur 3 --aralik 20   # anlık gönderici, ağ yok: her değişimde gidecek paketin özeti
kasa.sh n8n-api,robot-hareket -- python3 tools/kur/hareket_sayac.py --izle --aralik 55   # anlık gönderici (launchd bunu koşar; 0089 şart)
kasa.sh n8n-api -- python3 tools/kur/hareket_sayac.py --kuru     # sınıf sınıf koşan dahil (aktif akış salt okur GET)
python3 tools/kur/hareket_arsiv.py [--gun 30] [--kopyala|--uygula]   # varsayılan kuru; --sina 9
PGHOST_ARG="-h 127.0.0.1 -p <port> -U postgres" python3 supabase/tests/robot_hareket_sayac_sinama.py <db>   # 0089: 64
```

**Tanım (25-CANLI-PLAN K21):** jeton = her model yanıtı BİR KEZ (message.id), alan başına en büyük değer; usage'daki `iterations` kopyası
sayılmaz. 26 Eyl'in 59,47 milyarı satır satır regex'ti: döküm bir yanıtın usage'ını ortalama 2,02 satıra yazar, `iterations` aynı dört
alanı bir kez daha taşır (29 Eyl: iterations taşıyan 98.975 tekil yanıtın 98.966'sında tek öğe, toplamı üst usage'a eşit; 9'unda boş).
Aynı kesit (`~/.claude/projects`, 26 Eyl 03:30 öncesi) 29 Eyl'de yeniden: regex 59.483.830.046 (157.871 satır; 26 Eyl'deki 59.470.548.968 ·
157.953 ile örtüşür), tekil 17.346.028.875 (78.279 yanıt), 3,43 kat; dosyalardan bağımsız geçiş ile defter aynı sayıyı verdi. (Önceki
sürümdeki "18,25 milyar" bu kesitte tutmadı.) O anın bütün kaynaklı tekil toplamı 27.426.242.214; basılı sayı 34.594.841.362
(29 Eyl 07:59): 3 günde +7,16 milyar, kayıp yok. Sayfa bu yöntem notunu sayaç kartının alt satırında söyler. İş akışı durum dosyaları
(`*/workflows/wf_*.json`) ayrı kaynak değil, ajan dökümlerinin özeti: 133 koşunun 133'ünün dökümü `subagents/workflows` altında okunuyor.
**Kurulum sırası (şef):** PR birleşir → 0089 canlıya (AYRI "evet") → `git -C ~/.recla/hareket-toplayici pull --ff-only origin main` →
sonraki 15 dk turunda sayaç gider. **Kararlar kullanıcıda:** S22 ölçütü "sayac.json jeton ≥ 59,47 milyar" tekil sayımla karşılanamaz
(yalnız çift sayımla aşılır; ölçütün tekil karşılığı 17,34 milyar oturum · 27,42 milyar bütün kaynak) · sayfadaki yöntem notu (59,47 → 17,34)
kalsın mı · sayaç kartının kendisi (mevcut sınıflarla yeni kart; "sayılar mevcut öğelere" tanımına harfiyen uymuyor) ·
öteki iki macOS hesabının dökümleri (okunur durumda; içerik okunmadı) ·
`cleanupPeriodDays` (ayar değişikliği bu işin dışında) · 60 sn anlık kadansı (bugün 15 dk; 60 sn'yi otomasyon sunucusu üzerinden göndermek
günde 1.440 yürütme ekler, doğrudan yazma yolu ayrı karar).
**Anlık gönderim · kurulum (kullanıcı adımı, 0089 canlıya çıktıktan SONRA):** `--izle` yalnız değişim olan dakikada gönderir; sürekli
hareketli bir günde en çok 1.440 yürütme (dakikada 1), sessiz saatlerde 0. Günlük satırı değişim başına bir (29 Eyl ölçümü ≈ 0,6 KB;
en çok ≈ 0,9 MB/gün).
`sed -e "s#__DEPO__#$HOME/.recla/hareket-toplayici#g" -e "s#__HOME__#$HOME#g" tools/launchd/app.recla.hareket-anlik.plist > ~/Library/LaunchAgents/app.recla.hareket-anlik.plist`
→ `launchctl bootstrap gui/$(id -u) ~/Library/LaunchAgents/app.recla.hareket-anlik.plist` → `tail -f ~/Library/Logs/recla-hareket-anlik.log`
(beklenen: "ilk yoklama … gönderildi → 200"). Geri alma: `launchctl bootout gui/$(id -u)/app.recla.hareket-anlik`.
