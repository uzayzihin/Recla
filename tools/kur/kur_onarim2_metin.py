"""Tek prototip · onarım 2 · tur 2 tamamlama: metin isteyen ciddiler (fiş Bilinc/orkestra/fisler/uretilen/20261005-0804-tek-prototip-onar-m-tur-2-tama.md).

Yalnız METIN-SONUC (Bilinc/orkestra/plan-anlik/20261004-TEK-PROTOTIP-METIN-SONUC.md) §3 · §4 · §5 · §6.2-§6.4 eşlemesindeki BİREBİR metin;
eşleme yoksa değişiklik yok (████, copy robot yazmaz). EN karşılıkları eşlemede yok → EN sözlüğü değişmez (████).
kur_onarim1.yamalar() ve coklu() bu listeleri ekler; uygulama ve --sina kur_onarim1'de.
"""
import re

import kur_anasayfa_e as ke

# METIN §6.3 C9 birebir; "İşletmenin" → "İşletmen" yazım hatası, "teşhis" forma bağlı (çıkmaz cümle olmasın).
# KAPI (test/teshis-metni · zincir-vaka · cevap-sayfalari kamusal · zincir_metin --say): kamusal sayfada Recla teklifi "ücretsiz" 0.
#   METIN E5 metni bu kapıyla çelişiyor → cevap sayfalarında ve /geo'da METIN metninden YALNIZ "ücretsiz" sözcüğü düşer, düğme
#   E5'in kendi dar biçimi «Teşhis al». Ana sayfa (izinli bağlam, k13) değişmez. Çelişki SONUC'ta şefe.
C9_TR = 'İşletmen alıcı kaybediyorsa <a href="/#teshis-formu">on beş dakikalık teşhis</a> var.'
A37_TR = "Recla.app içindeki asistan soruları yazılı cevaplar. Yapay zekâ hizmeti bugün Google Gemini'nin ücretsiz kotası (ayrıntısı Gizlilik'te)."
K12 = ('Recla, işletmene gelen talebin nerede kaybolduğunu bulur, kapatır ve her talebe geri döner. '
       'Aydan aya abonelik; ilk adım on beş dakikalık ücretsiz teşhis.')


def yamalar():
    Y = []
    # A9 · METIN §6.4 #4 (COPY-SM A3 soğuk okur 5/5): üç ana söz yerine bir. H1 «Reklamı büyütmeden daha çok alıcı.» + alt satır;
    #   "Adın yapay zekâ cevaplarında var mı?" gövdeye iner (ikinci başlık); "Recla'nın sorusu: Paran neden girmiyor?" çıkar (SİL).
    #   Anahtarlar yer değiştirir (k11 · k12 · ke1): EN sözlüğü kendi çevirisini taşır, yeni metin 0.
    Y += [('A9', 'index.html', '<h1><span data-i18n="ke1">Adın yapay zekâ cevaplarında var mı?</span></h1>',
           '<h1><span data-i18n="ke1">Reklamı büyütmeden daha çok alıcı.</span></h1><p class="alt"><span data-i18n="k12">' + K12 + '</span></p>'),
          ('A9', 'index.html', '<p class="ust-satir" data-giris="1"><span data-i18n="k10">Recla\'nın sorusu: Paran neden girmiyor?</span></p>'
           '<h2 class="giris-cumle" data-giris="2"><span data-i18n="k11">Reklamı büyütmeden daha çok alıcı.</span></h2>'
           '<p class="alt" data-giris="3"><span data-i18n="k12">' + K12 + '</span></p>',
           '<h2 class="giris-cumle" data-giris="2"><span data-i18n="k11">Adın yapay zekâ cevaplarında var mı?</span></h2>'),
          # K96 (kur_anasayfa_e: ilk ekran h1 = data-i18n="ke1") anahtarı korunur; sözlük değerleri yer değiştirir (yeni metin 0)
          ('A9', 'index.html', '"ke1": "Adın yapay zekâ cevaplarında var mı?"', '"ke1": "Reklamı büyütmeden daha çok alıcı."'),
          ('A9', 'index.html', '"ke1": "Is your name in AI answers?"', '"ke1": "More buyers without growing your ads."'),
          ('A9', 'index.html', '"k11": "Reklamı büyütmeden daha çok alıcı."', '"k11": "Adın yapay zekâ cevaplarında var mı?"'),
          ('A9', 'index.html', '"k11": "More buyers without growing your ads."', '"k11": "Is your name in AI answers?"')]
    # A12 · METIN §6.3 (PD · KU sayfada-ders-yok): iç robot adları ve "müfredat" okurun dilinde
    Y += [('A12', 'index.html', 'Bu adımları yapan robotların adları: run organized teşhis eder · run optimized kurar · run systemized kurulunca takip eder.',
           'Recla üç adımda çalışır: kaçağı bulur, kapatan düzeni kurar, gelen her talebe geri döner.'),
          ('A12', 'index.html', 'Bu iş kurulum robotunun (run optimized) işidir.', 'Bu iş kurulum robotunun işidir.'),
          ('A12', 'index.html', 'Klavyenin hikâyeleri: robotların koşu kayıtları', 'Robotların kayıtları'),
          # «yazılı talimatlara dayanarak çalışır» birebir; cümlede iki kez "çalışır" olmasın diye fiil birleşti
          ('A12', 'index.html', 'günün yirmi dört saati çalışır, müfredattaki talimatları uygular ve gelişir.',
           'günün yirmi dört saati yazılı talimatlara dayanarak çalışır.')]
    # A14 · METIN §6.3 (ÖZ · SİL · XJUqWH34 :80 bir kez söylenir): eksik kanıt altı kez → bir kez, kanıt bölümünde
    Y += [('A14', 'index.html', '<li><span data-i18n="k28">İş ortağı sonucum henüz yok.</span> <code class="k">UlyZHxIs</code></li>', ''),
          ('A14', 'index.html', '<span><span data-i18n="k51">iş ortağı sonucu henüz yok</span></span>', ''),
          ('A14', 'index.html', 'adı gizli bir iş ortağının tabanı ölçüldü: 0/6, sonrası henüz yok', 'adı gizli bir iş ortağının tabanı ölçüldü: 0/6'),
          ('A14', 'index.html', 'alanındaki sorularda anılmıyor. Sonrası henüz ölçülmedi.', 'alanındaki sorularda anılmıyor.'),
          ('A14', 'index.html', '<p class="sonra"><span data-i18n="k22">Sonrası henüz ölçülmedi.</span></p>', ''),
          ('A14', 'index.html', "22 Eylül 2026'da ölçüldü. Sonrası henüz ölçülmedi.", "22 Eylül 2026'da ölçüldü."),
          ('A14', 'index.html', 'Henüz hiçbir iş ortağına sonuç üretilmedi.',
           'Henüz hiçbir iş ortağında sonuç ölçülmedi; ölçülen tek şey başlangıç durumu (0/6).')]
    # A31 · METIN §6.4 #9 + §4 b-9: /geo ilk ekranda yapılan iş + tek eylem; sınır aşağıda tek cümle; "inşa ediliyor" rozeti çıkar
    Y += [('A31', 'geo/index.html', '<h1 data-giris="1">Yapay zekâ aramalarında görünürlük: önce ölçüm, sonra kurulum</h1>',
           '<h1 data-giris="1">Yapay zekâ cevaplarında adın geçiyor mu? Önce ölçeriz.</h1>'),
          ('A31', 'geo/index.html', '<p class="alt" data-giris="2">İş ortağının sitesine düzeltmeyi kendisi taşıyan robot henüz hazır değil; o kısım onayınla elle yapılır. ',
           '<p class="alt" data-giris="2">Recla, işletmenin hizmetini soran soruları yapay zekâ asistanlarına sorar; cevapta adının geçip '
           'geçmediğini ve sitenin kaynak olarak gösterilip gösterilmediğini ayrı ayrı sayar. Bu ölçüm on beş dakikalık teşhisin bir parçasıdır. '),
          ('A31', 'geo/index.html', '<p class="vk-durum" data-giris="3"><span class="rozetli" role="note">inşa ediliyor</span></p>',
           '<p class="vk-durum" data-giris="3" style="margin-top:16px"><a class="pill" href="/#teshis-formu">Teşhis al</a></p>'),
          ('A31', 'geo/index.html', '<p class="vk-durum"><span class="rozetli" role="note">inşa ediliyor</span></p>', ''),
          ('A31', 'geo/index.html', 'Robot üçüncüsünü henüz yapamıyor.', 'Düzeltmeyi sitene bugün robot değil, onayınla bir kişi taşır.')]
    # A37 · METIN §5 c-6: "her zaman aktif" ve "anında" ölçülmedi → çıkar (çalışma süresi ölçümü yok)
    Y += [('A37', 'iletisim.html',
           'data-tr="Recla.app içinde Recla her zaman aktif. Hesabınız varsa hızlı yanıt için önce Recla&#x27;ya sorun: çoğu soruyu anında cevaplar."',
           'data-tr="' + A37_TR.replace("'", '&#x27;') + '"'),
          ('A37', 'iletisim.html',
           ">Recla.app içinde Recla her zaman aktif. Hesabınız varsa hızlı yanıt için önce Recla'ya sorun: çoğu soruyu anında cevaplar.</p>",
           '>' + A37_TR + '</p>')]
    # A41 · METIN §6.3: farkındalık adı Türkçe; "Karne operatörü ölçer" → «Puanı bir kişi verir»; "dört kutu" açıklanmıyor → çıkar.
    #   Karne bloklarının beş İngilizce adı (CALL CONTROL …) copy işi §10 K8 → ████ · "124 numaralı değişiklik" listenin tek satırı,
    #   öteki satırlar (123 · 121 …) eşlemesiz → ████
    Y += [('A41', 'yatirimci.html', '&quot;Solution Aware&quot;', '&quot;Sorunun farkında, çözümü arıyor&quot;'),
          ('A41', 'yatirimci.html', 'Karne operatörü ölçer, görüşmenin sonucunu değil;', 'Puanı bir kişi verir, görüşmenin sonucunu değil;'),
          ('A41', 'yatirimci.html', '<p class="duz" style="margin-top:12px"><span data-i18n="k56">Bu kayıp dört kutudan ikisine giriyor: para ve itibar.</span> '
           '<code class="k" data-k="kpOkVpSC" title="Kaynak İzi"></code></p>', '')]
    # A42 · METIN §6.3 (ÖZ · XJUqWH34 :80): kanıt yokluğu bir kez
    Y += [('A42', 'yatirimci.html', 'İş ortağı sonucu hâlâ sıfır, bu kayıtlar vekil kanıttır.',
           "İş ortağında ölçülmüş sonuç henüz yok; aşağıdaki kayıtlar Recla'nın kendi işinden."),
          ('A42', 'yatirimci.html', '<p class="robot" style="margin-top:8px"><span data-i18n="k154">Sert kanıtım yok: iş ortağı sonucum henüz yok.</span> '
           '<code class="k" data-k="XJUqWH34" title="Kaynak İzi"></code></p>', ''),
          ('A42', 'yatirimci.html', 'hepsi kurgusal sınama notudur; gerçek görüşme karnesi henüz sıfır.', 'hepsi kurgusal sınama notudur.')]
    # C18 · METIN §3.3: üç kaçak kaynak metinden (git 067a856b), "müşteri" → «alıcı»
    f = 'cevap/kucuk-isletmeler-icin-yapay-zeka.html'
    Y += [('C18', f, 'Para getiren iş = trafik + o trafiğin alıcıya dönmesi.', 'Reklam verdin, tıklandı, kimse aramadı.'),
          ('C18', f, '<code class="k">y7Od6Ha0</code></li><li><span data-i18n="c12">',
           '<code class="k">y7Od6Ha0</code></li><li><span>Ya da aradılar, sen geç döndün.</span></li><li><span data-i18n="c12">')]
    # C19 · METIN §3.3 + Bilinc/recla/OLGULAR.md:8: kurucunun adı ilk paragrafta; "Hakkımızda sayfasında" cümleleri çıkar
    f = 'cevap/recla-nedir-kim-kurdu-nasil-calisir.html'
    Y += [('C19', f, 'Kurucusu ve ekibi Hakkımızda sayfasında yazılı.', 'Kurucusu Yusuf İslam Aydın.'),
          ('C19', f, ' Şirketin kurucusunun adı ve geçmişi Hakkımızda sayfasında.', '')]
    # C11 · METIN §6.2 E5 + kod: "görünürlük teşhisi" bağı tanım sayfasına değil forma; ad tek ürün tek sonuç
    for f in ('cevap/llms-txt-nasil-olusturulur-schema-ve-sss-ile-teknik-geo.html', 'cevap/chatgpt-claude-gemini-perplexity-de-nasil-gorunurum.html'):
        Y += [('C11', f, 'hizmet <a href="/cevap/geo-nedir-generative-engine-optimization-ve-aeo-farki">görünürlük teşhisi</a>.',
               'hizmet <a href="/#teshis-formu">on beş dakikalık teşhis</a>. Teşhiste adının yapay zekâ cevaplarında geçip geçmediği de ölçülür.'),
              ('C11', f, 'hizmet <a href=\\"/cevap/geo-nedir-generative-engine-optimization-ve-aeo-farki\\">görünürlük teşhisi<\\/a>.',
               'hizmet <a href=\\"/#teshis-formu\\">on beş dakikalık teşhis<\\/a>. Teşhiste adının yapay zekâ cevaplarında geçip geçmediği de ölçülür.')]
    # S6 (03-ANAYASA "her yerde her yeri gezebilmeliyim") · K11 sonrası /p/sigma-center'ın tek bağı #basvur'du: Recla'ya dönüş yolu 0.
    #   Öteki iş ortağı sayfalarının alt bilgisindeki biçim (zincir/pcssoft · zincir/cryptohighway: düz «recla.app» bağı); yeni cümle 0.
    Y += [('S6', 'p/sigma-center/index.html', 'Osmangazi, Bursa</p><p><span data-i18n="k44">',
           'Osmangazi, Bursa</p><p><a href="/">recla.app</a></p><p><span data-i18n="k44">')]
    return Y


def coklu():
    A = r'(?:<a [^>]*>|\[)?'
    Z = r'(?:<\\?/a>|\]\([^)]*\))?'
    R = []
    # C8 ikiz koruması (c32 olayı): bağ cümlesinin hemen arkasında fiyat satırı zaten varsa o da yutulur, satır iki kez basılmaz
    IKIZ_TR = r'(?: ' + re.escape(ke.FIYAT_TR) + r')?'
    IKIZ_EN = r'(?: ' + re.escape(ke.FIYAT_EN) + r')?'
    # C8 · METIN §3.3: fiyat soran okur döngüye girmez; "fiyat sayfasında yazılı" yerine fiyat satırı birebir (C7 ile aynı)
    # Tur 2 (şef 8ec51732 kararı B, 5 Eki): sayfada fiyat satırı başka bir birimde zaten varsa bağ cümlesi çevrilmez (C8 aynı
    #   sayfada ikiz üretiyordu: icerik · istanbul · geo-araclari); kur_cevap tekrar kapısı aynı sayfadaki ikizi durdurur.
    YOK_TR = lambda s: ke.FIYAT_TR not in s
    YOK_EN = lambda s: ke.FIYAT_EN not in s
    R += [('C8', ['cevap/*.html'], r'Fiyatın nasıl verildiği ' + A + r'fiyat sayfasında' + Z + r' yazılı\.' + IKIZ_TR, ke.FIYAT_TR, YOK_TR)]
    # C8 EN eşi (test/iddia-esle: TR ve EN aynı sayıyı ve bağı taşır): EN "fiyat cevabına bak" cümlesi yerine FIYAT_EN birebir
    R += [('C8', ['cevap/*.html'], r'What Recla charges is covered in ' + A + r'the pricing answer' + Z + r'\.' + IKIZ_EN, ke.FIYAT_EN, YOK_EN),
          ('C8', ['cevap/*.html'], r'For what the diagnosis and later work cost, see ' + A + r'the pricing answer' + Z + r'\.' + IKIZ_EN, ke.FIYAT_EN, YOK_EN)]
    R += [('C8', ['cevap/*.html'], r"(?:Recla's general pricing is explained in|How later work is priced is explained in|The terms for later projects are in|"
                                   r"Recla's price terms are laid out in|What later work costs is covered in|Recla's prices are spelled out in|Recla's own prices are covered in) " + A + r'(?:the answer on what GEO costs|the answer on GEO costs|the pricing answer)' + Z + r'\.' + IKIZ_EN,
           ke.FIYAT_EN, YOK_EN)]
    R += [('C8', ['cevap/*.html'], r"For Recla's prices, read " + A + r'the answer on what GEO and automation cost' + Z + r'\. (?=The monthly subscription fee)', '')]
    # C19 EN eşi (iddia-esle TR/EN eşliği): TR «Kurucusu Yusuf İslam Aydın.» cümlesinin karşılığı; "About sayfasında" cümlesi çıkar
    f = ['cevap/recla-nedir-kim-kurdu-nasil-calisir.html']
    R += [('C19', f, r'Its founder and team are listed on the ' + A + r'About' + Z + r' page\.', 'Its founder is Yusuf İslam Aydın.'),
          ('C19', f, r" The name and background of the company's founder are on the " + A + r'About' + Z + r' page\.', '')]
    # C11 EN eşi: yalnız bağ hedefi (metin EN eşlemede yok → ████)
    R += [('C11', ['cevap/*.html'], re.escape('is <a href=\\"/cevap/geo-nedir-generative-engine-optimization-ve-aeo-farki\\">the visibility diagnosis'),
           'is <a href=\\"/#teshis-formu\\">the visibility diagnosis')]
    # C10 · METIN §6.2 E5: aynı form, tek ad «On beş dakikalık ücretsiz teşhisi al»
    for eski in ('Yapay zekâ görünürlüğü teşhisini iste', 'On beş dakikalık alıcı kaçağı teşhisini al'):
        R += [('C10', ['cevap/*.html', 'cevaplar.html'], re.escape(eski), 'Teşhis al')]
    # C9 · METIN §6.3 (WWP nereye gitsin · NÖ): Recla'nın yapmadığı işi soran sayfada satış düğmesi yok, sayfa cevapla biter;
    #   okurun işi kısmen Recla'nınsa (GEO hizmeti fiyatı · ajans) tek cümle. EN sayfa (C5 kararı: İngilizce iletişim) değişmez.
    SON = r'<section class="son"><a class="pill" href="/#teshis-formu">(?:(?!</section>).)*</section>'
    R += [('C9', ['cevap/fenomenler-icin-yapay-zeka-ajani-dm-leri-ve-is-birligi-tekliflerini-kim-otomatiklestirir.html',
                  'cevap/ogrenciyim-yapay-zeka-ajanlariyla-ilk-musterimi-nasil-bulurum.html',
                  'cevap/icerik-ureticisi-icin-yapay-zeka-otomasyonu-ne-kadar-tutar-hangisi-en-uygun.html'], SON, ''),
          ('C9', ['cevap/geo-hizmeti-ve-otomasyon-kurulumu-ne-kadar-tutar.html', 'cevap/yapay-zeka-otomasyon-ajansi-nedir-nasil-kurulur.html'], SON,
           '<section class="son"><p class="aciklama" style="text-align:center">' + C9_TR + '</p></section>')]
    # C19 (bağlı biçim): görünür metinde "Hakkımızda" bağlı; ilk paragrafta ad, öteki iki cümle çıkar (sözlükteki kaçışlı biçim de)
    f = ['cevap/recla-nedir-kim-kurdu-nasil-calisir.html']
    R += [('C19', f, r'Kurucusu ve ekibi ' + A + r'Hakkımızda' + Z + r' sayfasında yazılı\.', 'Kurucusu Yusuf İslam Aydın.'),
          ('C19', f, r'<li data-kova="degil" data-neden="yönlendirme"><span data-i18n="c12">Kurucu ve ekip: ' + A + r'Hakkımızda' + Z + r' sayfasında yazılı\.</span></li>', ''),
          ('C19', f, r' Şirketin kurucusunun adı ve geçmişi ' + A + r'Hakkımızda' + Z + r' sayfasında\.', '')]
    return R
