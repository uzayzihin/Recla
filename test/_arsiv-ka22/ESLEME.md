# KA22 test eşleme tablosu (DKS §V V1 · §Y · 12 Eki 2026)

Kural: kalite koşulu yeni kapıya taşınır; yalnız eski düzeni ya da bayt eşitliğini sınayan test arşive gider. Assert silme / skip 0.
Arşivdeki dosyalar varsayılan koşuda (`node --test test/*.test.mjs`) taranmaz; elle koşulabilir.
Yardımcılar: `test/_ka22.mjs` (`k22Eski` → `old/` arşiv sayfası · `k22Yeni` → kökteki canlı sayfa · `k22Dil` → sayfanın `/_dil/` sözlüğü), `tools/kur/ka22_yol.py` (`yol` · `yeni_yol`).

| Eski test (dosya · alt test) | Yeni kapı / karşılık | Tür |
|---|---|---|
| sayfa-tarihi · `kur_cerceve --tarih-denetle` | `site_harita.py --denetle` (lastmod = sayfa_tarihi, sayfa beyanı = lastmod) | yeni kapı |
| sayfa-tarihi · `kur_cerceve --tarih-sina` (sahte tazelik kırmızı/yeşil) | **arşiv** `sayfa-tarihi-kur-cerceve.test.mjs` · kural `kur_ortak.sayfa_tarihi` site_harita'da yaşar | arşiv |
| sayfa-tarihi · sitemap ↔ sayfa beyanı + 2 kırmızı | aynı test, canlı sayfa (`k22Yeni`) · `<time datetime>` biçimi tanınır · kırmızıda "yanlış alarm 0" şartı | uyarlama |
| ust-cagri-sss · `/sss → /#sss` + ana sayfada `#sss` (2 test) | `/sss` gerçek sayfa, yönlendirme 0, SSS görünür + FAQPage (plan :3514 h2-ii) | yeni kapı |
| ust-cagri-sss · çağrı kırmızısı | `old/robots.html` ortak katmanı (pb2) | arşiv sayfası |
| zincir-vaka · ücretsiz izin tablosu | + izinli düğme "Ücretsiz teşhisi başlat" (DKS §AX-düzeltme 13 Eki; §Y'nin "İşletme profilini aç" kısmı düştü) + takip programı soru başlığı · çıplak "ücretsiz teşhis" kırmızısı KALIR | izin |
| zincir-vaka · JSON-LD #hizmet · ████ hücre · vakada ücretsiz | birden çok blok · maske sarmalayıcısı · §Y düğmesi dışında 0 | uyarlama |
| teshis-metni · sayfa listesi | ana sayfa 1 + `/sss` 1 (SSS taşındı) · EN `/_dil/`'de · /yatirimci teşhis örnek bileşeni `old/yatirimci.html` | uyarlama |
| odeme-cumlesi-esligi · /yatirimci TR sözlüğü + kırmızı 2-3 | sözlük `/_dil/` dosyasında; mutasyon oraya | uyarlama |
| app-fiyat · teşhis formu çapası | `/teshis#teshis-formu` (form `/teshis`'te) | uyarlama |
| runkeyboard · e-mentor-rk · birincil çağrı | `/teshis#teshis-formu` | uyarlama |
| robot-hareket · CSP connect-src | `'self'` + yalnız Clarity (`*.clarity.ms`, `c.bing.com`) — (a) ölçüm satırı | uyarlama |
| baslik-uzunlugu · `/robots/hareket` istisnası | istisna 0 (başlık 59) | sıkılaştırma |
| ka23-musteri-kaynak · kapı kırmızısı | `hakkimizda/index.html` | uyarlama |
| vercel-ret-bolge · vaka-askida · yönlendirme benzetimi | `has` host koşulu (www → kök kuralı recla.app'e uygulanmaz) | uyarlama |
| yatirimci-koyu | `old/yatirimci.html` + `kur_yatirimci_koyu` old/'a basar | arşiv sayfası |
| landing-v6 | `old/index.html` (v6 ana sayfa arşivde) | arşiv sayfası |
| cevap-sayfalari | canlı cevap sayfaları (eski 23'ün hepsi canlıda şartı + yeni 5) | uyarlama |
| iddia-esle · kısaltma kuralı (eski cevap sözlüğü) | `old/cevap/*.html` satır içi sözlük | arşiv sayfası |
| sayfa-tarihi · kırmızı "öz-denetim 7. tur" | sorun sayısı yerine "yalnız bozulan 4 sayfa" şartı (yeni sayfada her sayfa iki beyan taşır) | uyarlama |
| kadro-saat · envanter ad süzgeci | `recla-geo` herkese açık site yolu serbest (12 Eki iç dosya adı RECLA-GEO-SONUC çakıştı; main'de de) | onarım |
| robots-envanter · sayi-esligi | eski robots/ana/yatırımcı sayfaları `old/` (kur_r · bas.py basar) · bas.py yazımı ka22_yol (kökteki yeni ana sayfa ezilmez) | arşiv sayfası |
| kaynak-adi · kadro sayfasında iş ortağı adı | `old/robots/kadro` · yayın taraması `palet/ pb/` hariç (.vercelignore) · sızıntı 2 kaldırıldı (magician.js yorumu · hareket günlüğü) | uyarlama + onarım |
| kur-log-kisa-ad · kayıt bölgesi | `old/robots.html` | arşiv sayfası |
| robots-son-hareket · robots-tanim-sinif | envanter birleşik ağaçta yeniden ölçüldü (`envanter.py --yaz`), eski robots sayfaları yeniden basıldı | onarım |
| vaka-askida · `/teshis/` zinciri | `308 /teshis → 200 teshis/index.html` (plan :3514 h2-ii: /teshis gerçek sayfa) | yeni kapı |
| app-kaynak-izi · tablo sözlüğü | main'den gelen 9 tablo /app sözlüğünde (ad göç açıklamalarından) | onarım |
| tek-cekmece · D1–D4 · Kaynak İzi işareti · minik robotlar · site çubuğu (4) | **arşiv** `tek-cekmece.test.mjs` — eski çubuk/çekmece katmanı (pb2) bayt ve düzen sınaması; yeni sayfalar magician çubuğunu taşır (DKS §AD) | arşiv |
| ppb-palet · F1 doğrudan açılış · üretici --sina (2) | **arşiv** `ppb-palet.test.mjs` — eski palet/tema katmanı (DKS §AD) | arşiv |
| tek-kars · 5 fark kapandı (1) | **arşiv** `tek-kars.test.mjs` — eski pb2 site bloğu düzeni (DKS §AD) | arşiv |
| pzt-sayfalar · Vercel benzetimi | `has` host koşulu + sorgu dizesi dosya çözümünü etkilemez · yayın taraması canlı ağaç (`k22Yeni`) · em dash ve iç bağlantı görünür gövdede (betik verisindeki Kaynak İzi birebir alıntıları ölçü dışı) · parça kırmızısı `/kvkk#cerezler` | uyarlama |
| pzt-sayfalar · `/vaka ve /geo taze basıma` · `/supervise/pilot taze basıma` | **arşiv** `pzt-taze-basim.test.mjs` — /supervise/pilot görünür metni taze basımla EŞİT (fark yalnız pb2 katmanı, ölçüldü 12 Eki) · /vaka /geo canlıda magician sayfası, eski kur_vaka çıktısı `old/`; kalite kapısı `kur_vaka --dizin-sina` 15/15 kalır | arşiv |
| timeturk-portal · yayın taraması | canlı ağaç (`k22Yeni`) · `has` host koşulu | uyarlama |
| timeturk-portal · `/timeturk taze basıma` | **arşiv** `timeturk-taze-basim.test.mjs` — görünür metin taze basımla EŞİT (fark yalnız pb2 katmanı; X'te de kırmızı) · `kur_timeturk --sina` kalır | arşiv |
| supervise-prototip · `basılı sayfalar taze basıma` | **arşiv** `supervise-prototip-taze-basim.test.mjs` — 6 sayfanın görünür metni taze basımla EŞİT (pb2 katmanı; X'te de kırmızı) | arşiv |
| portal-uretici · `basılı portallar taze basıma` | **AÇIK** (arşiv değil): fark içerik — sayfalarda X'te elle gelen "iş ortağı" + /bekirzade "Site kurtarma" bölümü, `kur_portal.py` hâlâ "müşteri kaydı" basıyor (X'te de kırmızı) → üretici veriye hizalanmalı | açık |
| hukuk-isleyenler · `kur_hukuk` işaretli bölgeler (O25, yalnız X'te) | `kur_hukuk` `old/kvkk.html` · `old/gizlilik.html` okur/basar (ka22_yol) · canlı /kvkk /gizlilik = main hukuk metni birebir (DKS §AD hukuk) · O25 işleyen listesinin canlıya çıkışı avukat kararı (E34) | uyarlama |
| kur-log-kisa-ad · kamu metni (iğne ayırımı) | `kur_log.KAMU_HARIC` taşınan günlük sayfalarını `old/robots/*/log` · `old/robots/hareket` altında da kayıt metni sayar (önce kamu sayılıp "sent" iğnesini düşürüyordu) | onarım |
| kur-log-kisa-ad · M10b (llms.txt'ye elle ad) | **yeni kapı** `site_harita.denetle` → `kur_log.ad_metin_sorunlari(llms)`; --uygula'da DURUR, yazılan 0 (kur_cevap emekli) | yeni kapı |
| kur-log-kisa-ad · M10b kaynak kopyası | geçici kopya `ka22_yol` ile (kaynak ve hedef old/ eşlemeli) | uyarlama |
| envanter-kapisi · kalıplar | tek kaynak `tools/kur/kadro_kalip.mjs` (kapı + üretici aynı kalıp) · taşınan sayfa `old/<ad>` anahtarıyla, kırmızı örnekler çözücüyle (`A()`) | uyarlama |
| envanter-kapisi · sayfa sayıları (magician sayfaları elle tutuluyordu) | **yeni üretici** `tools/kur/site_sayi.mjs` (--uygula / kuru koşu, idempotent): cümle · kutu · kurulu · EN · kadro alt sayıları (kur_kadro formülü) · gömülü kopya · tembel sözlükler (özet yeniden adlandırma, eski dosya silinmez) · sınama `test/site-sayi.test.mjs` | yeni üretici |
| robots-envanter · kelime katmanı | yeniden basılan `old/robots.html` · `old/robots/kadro` sayfalarına `kur_kelime --bas` (X zincirinin metin adımı; düzen katmanları arşivde) | onarım |
| robot-kalici · sayi-esligi · yayin-ic-iz (canlı günlükler 5 Eki'de donmuştu) | **yeni üretici** `tools/kur/site_log.py`: kayıt taze basımdan (kur_log → old/ + kur_kelime) canlı magician çerçevesine; magician dönüşümü (C7 · maske · kod · K13) S'ye uygulanınca 19/21 sayfa canlıyla bayt eşit (sadakat ölçümü); log-bas/h1/başlık/açıklama/meta.tsv yalnız sayı (S→F eşlemesi, tarih hariç, iyelik eki); çip çapası yeniden numara; idempotent (iki hash tohumu) | yeni üretici |
| (yeni) dil-sozluk-esligi | **yeni kapı**: her sayfada yüklenen `/_dil/<özet>.js` = betikteki `__rcDil["<özet>"]` araması, dosya kendi adıyla kayıtlı · olay: site_sayi/site_log ilk sürümü 29 sayfada yalnız yolu değiştirdi (EN sessizce boş), onarıldı | yeni kapı |
| ipucu-kapisi · açıklama cümlesi (4. kural) | `ipucu.bagli_sozluk`: sayfanın tembel sözlüğündeki (yalnız sayfada kullanılan anahtar) TR/EN de sayfanın metni · ölçüm: 69 → 16 sayfa, sıkılaşma 0 · h1-uzunluk muafiyeti `old/cevap/` (soru başlıkları) | uyarlama |
| ipucu-kapisi · açıklama cümlesi eksik 16 sayfa | `tools/kur/ka22_iz.py` (main onaylı p.aciklama birebir; A paragraf · C EN sayfada TR değer · D iç anahtarın EN değeri) 11 sayfa · kapı: EN cümlesi çerçeveli (m-ana) sayfada yalnız gövde EN'li ise (5 sayfa main'de de yalnız TR; düğme çerçeveden) · --sina 64/64 | onarım + uyarlama |
| yorum-suz · yayına yeni giren dosyalar | X'te `m/` yayın dışıydı (.vercelignore); taşınınca 32 dosya (assets · _js · old/robots) süzüldü (`kur_yorum_suz`, bozulan 0) · içerik adresli `_js/<özet>.js` yeniden adlandı, `olcum.js?v=` yenilendi (78 sayfa) · **m/app/index.html hariç** (/app: önce sor) → kalan 1 | onarım |
| zincir-onizleme · PPB renk kümesi | kaynak `old/beyin/index.html` (PPB Beyin arşivde; kökteki /beyin magician) | uyarlama |
| e-kucuk · kur_satin_al ortak blok | arşiv bloğu eski çapada kalır (tek-kars sınar); `kur_satin_al.blok()` kaynağa 8452d3e2 eşlemesini uygular (/robots#sistemler → /robots/sistemler · #araclar → /araclar) | uyarlama |
| landing-v6 · v6 iskeleti (X'te de kırmızı) · e-zincir-menu yeniden basım bayt eşitliği (X'te de kırmızı) | **arşiv** `landing-v6-iskelet` · `e-zincir-menu-basim` (eski düzen / bayt) · landing-v6 "ikinci h1" kırmızısı sınıflı h2'ye uyarlandı | arşiv + uyarlama |
| hareket-defter · bölüm canlı sayfalarda (DKS §AD) | **yeni üretici** `tools/kur/ka22_hareket.py`: canlı /robots'a hareket özeti (taze basım old/robots.html, kur_hareket) + defter, magician sarmalı `#canli-hareket` (öne çıkan bölümün ardı), "hk" önekli sözlük, FAZ 0 çip çapası · `defter_yerlestir` canlı /robots ve /robots/hareket'e yazar (tarih site_harita'da; metin kapısı yalnız yeni bölüm) · sıra ka22_hareket → defter_yerlestir → ka22_iz, idempotent | yeni üretici |
| hareket-sayac(-rol) · betik birebir | yayın kopyası B15 yorum süzgecinden geçer: karşılaştırma `kur_yorum_suz.js_suz(üretici)` ile · üretici yorumundan iç kod "K74·2" çıktı (anlam aynı), arşiv sayfalarına süzgecin sildiği işaret yorumu temiz hâliyle geri | uyarlama + onarım |
| ipucu · kur_ortak.ipucu_kapisi | üretici kapısı da tembel sözlüğü okur (ipucu.bagli_sozluk) | uyarlama |
| cevap-sayfalari · answer-first (13 sayfa) | **yeni araç** `tools/kur/ka22_faq.py`: FAQ ilk sorusu = H1, cevabı p.kisa (8 sayfa, yerinde) · X'in yeni 5 cevap sayfasına görünür SSS'ten FAQPage + öteki cevaplarla aynı BreadcrumbList · yeni metin 0 · test: html/LD öznitelikli, çip id'li, tembel sözlük, SSS /sss, H1 boşluk | yeni araç + uyarlama |
| cevap-sayfalari · EN düğmesi (X C5) · dil modeli | 6 EN cevap sayfasında içerik düğmesi `mailto:hello@recla.app` "Contact us in English" (X onaylı C5; EN form yok) · gövde dili = sözlükte dolu dil (iki dilli 4 EN sayfanın TR sözlüğü korundu; yalnız-TR/yalnız-EN sayfaya karşı dil eklenmez) · ipucu kapısı aynı modeli kullanır (`sozluk_dilleri`) · test: içerik sözlüğü tembel olan, izinli düğmenin magician EN'si | onarım + uyarlama |
| k51-tek-anlam · kapsam | `k51.varsayilan_dosyalar` canlı yollar (4 → 36 sayfa; önce /hakkimizda · /yatirimci · /robots · cevap · /cevaplar sessizce kapsam dışıydı) · `k51.metin`/`_sozluk` tembel sözlüğü okur (EN metin de taranır) · --sina 96/96 · yeni ihlal 0 | onarım |
| k51-tek-anlam · bas.py / kur_cerceve / kur_cevap üretici sınamaları (4) | **arşiv** `k51-emekli-uretici.test.mjs` (V1 emekli üreticiler); K51 koşulu canlı sayfa taramasında | arşiv |
| canli-dogruluk · başka ürün adı | betik içi kalıp listesi (magician kod_sar ad istisnaları) söz değil; JSON-LD kalır | uyarlama |
| metin-dogruluk · /iletisim emekli panel | canlı sayfada X'in canlı doğruluk düzeltmesi: "WhatsApp'tan Recla'yla konuşma henüz açık değil." (fce2d5b9) | onarım |
| sayi-esligi (canlı karşılığı) | `site_log` günlük bağı adımı: canlı sayfalarda "(tamamı): N" · "koşu günlüğü · N koşu" · "son satırı …" · denetçi rozeti günlükten (kesit bağı dokunulmaz) · sınama `test/site-log.test.mjs` (3/3) | yeni kapı |
| sayi-esligi · arşiv sayfaları arası (old/index · old/yatirimci donmuş, old/robots/*/log yeniden basılı) | **arşiv** `sayi-esligi-arsiv-sayfalari.test.mjs`; canlı karşılığı site-log test 2 | arşiv |
| robot-kalici-sayfa · veri çifti | 58c4a4bd birleşiminde `kalici.json` X'ten, `denetci`/`prototip` `kosular.json` main'den alınmıştı (109↔108 · 63↔62); X'teki fazla koşu main dosyasına eklendi (KA23 kayit_cevir uygulandı), sıkı JSON biçimi korundu · sızıntı kapısı 0 | onarım |
| robot-kalici-sayfa · K10 yayından çekilen | `tools/robot/sayfa.py` çekilen günlüğü noindex basar ve kartta bağ vermez (tek kaynak `kur_pb_v2_site.YAYINDAN_CEKILEN`; X'te son işlem adımıydı) · canlı /robots/olcum/log noindex (KA22 76 sayfa index,follow adımı onu yanlışlıkla açmıştı), sitemap 77 → 76 · `sayfa.py --log` yazımı ka22_yol (kökte canlı günlükleri ezmez) | onarım |
| supervise-kilit/girdi/defter/prototip · portal-uretici (DKS §AH) | sayfalar üreticiden yeniden basıldı: `kur_musteri supervise` (5) · `kur_prototip` (pilot + 5 prototip) · `kur_portal` (8 portal); metin düzeltmeleri KA23 kaynağından · pb2/tek-son katman blokları üreticide olmadığı için girmedi (§AH2) · /bekirzade "Site kurtarma" COPY-BEKLEYEN C6 | onarım |
| yayin-ic-iz B52 (DKS §AI) | **yeni araç** `tools/kur/ka22_terim.py`: canlı 33 sayfa + 16 sözlük TR, yalnız B52 (kur_kelime.ic_terim) + alıntı koruması · 620 cümle · önce/sonra `plan-anlik/20261012-KA22-PR/B52-ONCE-SONRA.md` · soğuk okur (Sonnet) 622/622, 2 geri (GERI) · kalan tablo soruları COPY-BEKLEYEN T1-T5 | yeni araç |
| supervise çıktı kilidi ↔ yorum süzgeci | `kur_musteri.uret` çıktısını B15 süzgecinden geçirir (kilit süzülmüş çıktıyla karşılaştırır; node --check depo düzeyinde yorum-suz'da) | onarım |
| kucukler · hakkimizda "Hetzner 0" + `aws ec2`·`frankfurt` ad şartı | **arşiv** `hakkimizda-altyapi-ad.test.mjs` (old/hakkimizda) · doğruluk `hakkimizda-altyapi.test.mjs` (DKS §AL4: barındırma/otomasyon sunucusu/veritabanı satırı ölçülen yeri söyler · Hetzner/Falkenstein/us-east-1 0 · AL1 giriş cümlesi · AL2 kişisel hesap iddiası 0) | arşiv + yeni kapı |
| hukuk-altyapi · `hakkimizda.html` adlı EN_AZ (Supabase · n8n sunucusu · Vercel) | aynı arşiv + aynı yeni kapı (§AL4 kalıbı; kvkk · gizlilik · kosullar hukuk-altyapi'de kalır) | arşiv + yeni kapı |
| kurum-jsonld · knowsAbout KAYNAK (main cümleleri) · X hesabı "markada eksik olmaz" | DKS §AK1: değer değer magician'da görünen terim (index · /robots/kadro · /robots/sistemler) · §AK3: X ölçüm 7bfa4419 GEÇTİ → "markada eksik olmaz" + "şirkete yazılmaz" ikisi de kalır · §AK2 yeni kırmızı: ayrı Organization #marka | uyarlama |
| n8n-kilit · cal-booking.json eşlemesi (a0 ölçüm satırı eaf4dd64) | **DKS §AN4: kapsam dışı.** `n8n-workflows/cal-booking.json` main d80dbc77 sürümüne döndü (git apply -R); a0 ölçüm satırı kendi PR'ında | kapsam dışı |
| 12 test · KB1-KB12 (yayin-ic-iz ×4 · k51 ×2 · pzt · cevap ×2 · baslik · metin-dogruluk · canli İ05) | **DKS §AN3: kurucu bekliyor** kaydı `test/_kurucu-bekliyor.mjs` (muafiyet yalnız listedeki "dosya: terim"; yeni bulgu ve kapanan bulgu kırmızı) · insan listesi plan-anlik/20261012-KA22-PR/KURUCU-BEKLIYOR.md · k51 GEÇTİ satırı canlı yolla (k22Yeni) | kurucu bekliyor |
| canli-dogruluk İ04 · /hakkimizda ücretsiz | DKS §Y düğmesi izinli (zincir-vaka emsali) + kırmızı örnek | izin |
| app-kaynak-izi E3 (G20 bildirimsiz 4 istemci) · E1′ (0101 PCS tabloları) | DKS §AO1: G20 istemcileri `yoneticiIstemci("ai-kapi", "engine")` · engine listesi + KB13 (uç adı copy) · E1′ 0101'in belgeli istisnası (denetçi 152) + karşılık sınaması (sunucu_% 0 · kendi iz tetiği 3) | onarım |
| runkeyboard-erisim S6 | DKS §AO1: KA22 çapası (8452d3e2) üreticide · sök() kabuk katmanını söker | onarım |
| logo-ucgen (head robot izi · üretici --denetle/--sina) | DKS §AN5 · §AO3: pb2 katmanında robot logosu → site üçgeni (/icon.svg), Beyin bandı + pb2 onay kutusu #34C759 → magician --m-kil #C6613F (26/27 sayfa, üreticiden) · kapsam yayınla eş (old/ · pb/ → /app · tools/ .vercelignore) · işaret sayımı magician <img src=/icon.svg>'yi de sayar · sahne/zincir KB15/KB16 · --sina kırmızısı canlı yolla | onarım + kurucu bekliyor |
| e-kucuk-sayfa · /karsilastirma üreticileri (kur_satin_al) | kaynak blok old/hakkimizda → canlı randevu.html (old/ artık basılmıyor; ortak blok canlıda 25 sayfada bayt eşit) | uyarlama |
| yayin-ic-iz B63 · görünür kampüs adı 0 | **DKS §AP: kampüs adları izinli** (kullanıcı 9 Eki · ad_kural.py:12-13). Kapı `tools/kur/ad_kapi.py`: ad_kural kaynak + arac kuralları canlı 126 sayfada 0 değişiklik (araç adı · kaynak şahıs/kurum adı yasak kalır) + kırmızı örnek (araç adı · kaynak adresi yakalanır, kampüs adı geçer). kampusSay tanı olarak durur | hizalama |
| (yeni) site-harita-tarih | denetçi #162 r5 A3: lastmod dürüst tarih (kök ∪ m/ ilk görünüş · son commit · X tabanı; bugün asla) · 'yarın' benzetimi + eski mantık kırmızı | yeni kapı |
| (yeni) f5-musteri · zincir-onizleme/e-zincir-menu/e-kucuk 'müşteri 0' · ppb-palet 'Müşteri kaçağı' | DKS §AV: çıplak 'müşteri 0' kilitleri (1 Eki kuralı) → KA23 tablo dışı 'müşteri' 0 (test/_musteri.mjs; iş ortağına 'müşteri' kırmızı kalır) · şerit kontrolü eski senaryo girdisinin tam adı | uyarlama |
