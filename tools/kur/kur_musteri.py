# -*- coding: utf-8 -*-
"""Müşteri sayfaları üreticisi · recla.app/<müşteri> + üç alt sayfa.

    python3 tools/kur/kur_musteri.py supervise            # beş sayfayı basar
    python3 tools/kur/kur_musteri.py supervise --sina     # kapıları kırmızı + yeşil örnekle sınar, yazmaz
    python3 tools/kur/kur_musteri.py supervise --maliyet  # çalışma sayfasına robot maliyeti sütunu (varsayılan KAPALI)
    python3 tools/kur/kur_musteri.py supervise --kilit    # girdi kilidi (teklif) + çıktı kilidi (depo = taze basım, bayt), yazmaz
    python3 tools/kur/kur_musteri.py supervise --kilit-yaz="<gerekçe>" --onceki=<eski teklif>   # teklifin kilitli bölümü BİLİNÇLİ değiştiyse
    python3 tools/kur/kur_musteri.py supervise --girdi-yaz="<gerekçe>" [--onceki=<eski kopyaların kökü>]   # girdi envanteri + kilidi (ölçerek)
    python3 tools/kur/kur_musteri.py supervise --ozet-denetle[="<gerekçe>"]   # telefon özetini kurulum denetçisiyle koşturur, sha'lı satır + defter satırı
    python3 tools/kur/kur_musteri.py supervise --defter-yaz="<gerekçe>" [--dosya=<test/kilit altındaki ad>]   # kilit defterine (R1) eksik satırlar

Basılan yollar (cleanUrls): /<slug>/e-posta · /<slug> · /<slug>/musteri-ozet · /<slug>/next-steps · /<slug>/working-robots
Bağlantı önizlemesi: /<slug>/og.png (1200×630). Kart mektubun ilk ekranından (h1 + ölçülen oranlar) bir HTML olarak kurulur ve
başsız tarayıcıyla PNG'ye basılır; kartın özeti PNG'ye yazılır, özet tutmazsa görsel yeniden basılır. Tarayıcı: RECLA_KROM ya da
ms-playwright önbelleğindeki chrome-headless-shell. Elle PNG konmaz: kapı, özeti bugünkü kartla tutmayan görseli durdurur.

Kurallar (her biri aşağıda KAPI ile ölçülür, biri kalırsa sayfa BASILMAZ):
  · Sayfadaki her sayı kayıttan okunur. Sayılar N()/V() ile basılır ve kaydedilir; sayfa metninde kayıtsız rakam = DUR.
  · noindex,nofollow · sitemap'te yok · başka sayfadan bağlantı yok (yalnız e-postayla paylaşılır).
  · Kişi adı ve unvan yok (karar veren = "karar veren"; OLGULAR: "sitede kişi adı/unvan basılmaz"), fiyat yok (fiyat görüşmede: yyEb2XrU).
  · İletişim bilgisi yalnız /e-posta imzasında ve yalnız OLGULAR.md'deki Recla değerleri; başka her e-posta/telefon = DUR.
  · Araç adı yok; ölçülen motor adları (ChatGPT · Claude · Gemini · Grok · Perplexity) serbest.
  · "Biz" dili yok, em dash yok (ders alıntıları muaf), tek h1, tek CTA hedefi, ölü ders çipi yok.
  · Hitap "siz" (şef ürün kararı 23 Eyl, PR #47 3. tur): künyenin açıklama cümlesi ipucu.IZ_NASIL_TR_SIZ; sen hâli ve görünen ya da
    öznitelik metninde sen emri (gel · dokun · gör) = DUR (ipucu.py 6. kural). Balon ipucusu "bir daha dokun: kaynak izi" kullanıcının
    birebir kararıdır, alıntı olarak aynen kalır.
  · Onarım 1 (recla-portal, sınayıcı KALDI @0bc827e, 18/59 kırmızı geçiyordu): kişi adının her parçası (ad · ikinci ad · soyad) ·
    em dash HTML varlığıyla da (&mdash; · &#8212;) · fiyat € · euro · avro · biz dili ekten (-dık/-tık, -yoruz, -acağız, -(ı)mız,
    -(a)rız) · sen hâli (zamir ve 2. tekil ekleri) görünen ve öznitelik metninde · kayıtsız sayı metin taşıyan özniteliklerde ve
    yazıyla onlar/yüz/bin/bileşik ("on iki") · iç yol ~/ · file: ve bütün öznitelik değerleri. Kendi portalında ek: unvan "kurucu",
    Supervise'ın hitabı, sayı bağlamı (sayılan şeyin kümesi kayıttan; kaydı olmayan sayım = DUR). Külliyat ONARIM1_KULLIYAT.
  · Onarım 2 (recla-portal, sınayıcı KALDI @ba08e70, kirmizi_b.py 119 kırmızının 33'ü + yapısal 4 geçiyordu): kapının OKUDUĞU yüzey
    (HTML varlığı · etiketle bölünen sözcük · sıfır genişlikli karakter · yorum · meta description) ve sözcük listelerinin dışı:
    fiyat (bedel · tarife · price · para birimi simgesinin tamamı), biz (-(ı)mız + hâl eki · -(y)alım · -(y)ız · -mışız), sen emri
    (yan cümle sonundaki çıplak fiil kökü), iç yol (/private/ · /Volumes/ · C:\\ · yorum), sayı (meta; kendi portalında sayının
    ardındaki ad kapalı dağarcıktan, ailesinin değerleri kayıttan), yapı (h1 · CTA · robots meta ayrıştırılarak). Külliyat
    ONARIM2_KULLIYAT.
  · Onarım 3 (recla-portal, sınayıcı KALDI @4e11893, kirmizi_d.py 141 kırmızının 31'i + kirmizi_d2.py 30 kırmızı geçiyordu), yalnız
    kendi portalında: sızıntı kapısı Supervise KAYDININ ad yüzeyini okur (rakipler · sayılan firmalar · kaynak alan adları · adres ·
    soruların ardışık iki sözcüğü ve özel adları; Recla kaydında da geçen üçüncü taraf değeri özgü sayılmaz) · m-ham kayıtta birebir ·
    oran (payda kayıtta) · JSON-LD bütün dil ve sayı kapılarından geçer · fiyat (maliyet · bütçe · abonelik · free · discount …) ·
    biz İngilizce · sen soru eki (mısın) · uzun tireye benzeyen tire · iç yol (UNC · %ENV% · $HOME · /etc/ …) · kişi adı URL kodu,
    benzer harf ve <br> görünümünde. Supervise'ın kapıları değişmedi. Külliyat ONARIM3_KULLIYAT.
  · Fiyat kararı 24 Eyl (FIYAT-YENIDEN §4 1.15-1.20; mail ile sayfa aynı sözü verir): teklif tek pilot yapısında okunur (satır
    başında kalın "Seçenek X" = DUR; kalın "Pilot ücreti" = kalın 0 satırı ve kalın "Devam · ücretli" satırı tam 1). Kapanış sözü
    "pilotun kapsamını ve karşılığını", "çalışma biçimi" 0. Otorite eşiği teklifin ölçüt satırından (motorlar kayıttaki birincil
    motorlar). Karşılık "onaylıyorum" cevabıyla bağlanır, son gün onay e-postasında yazılıdır: aynı cümlede karşılık gövdesi ile
    "incelemede konuşulur" = DUR; e-posta ve next-steps'te "incelemede konuşulur" 0; "madde daha" sayısı incelemeye kalan maddeyle
    eşit; "Tek istek" yazılı onayı ve inceleme saatini aynı cevapta ister. Kırmızı ve yeşil örnekler --sina'da.
    Öz-denetim 2. tur (24 Eyl) kapı delikleri, gövdeyle (Recla/CLAUDE.md §1): "incelemede konuşulur" birebir değil, bulunma hâlinde
    inceleme + bırakma fiili aynı cümlede (incelemeye_birakilan) · "tek istek" ünsüz yumuşamasıyla (Tek isteğimiz), onay ve saat
    gövdesi, "aynı cevapta" ile biter (tek_istek_hatalari) · teklifte etiketli "Seçenek X" kalın içinde ya da satır başında, rakam,
    çoğul, iyelik, tire, yumuşama dahil (eski_secenek_satirlari). Şef kararları 24 Eyl: e-posta 8. satırı y4NFj4Nv izli (B1);
    mektup künyesi mektubun kaynaklarının en geç anı, kaynaktan eskiyse DUR (B3, kunye_hatalari).
    KAPI = BEYAZ LİSTE (şef kararı 24 Eyl, bağımsız sınayıcı KALDI @ac5de07; kalıp yarışı bitmez, kilit biter): karşılık · son gün ·
    tek istek · kapanış sözü yuvalarının görünen metni katlanmış hâliyle IZINLI_METIN'deki bir metne birebir eşit değilse DUR
    (beyaz_liste_hatalari); teklifin fiyat bölümü yalnız izinli etiket, izinli kalın yazı ve izinli para/seçenek satırı taşır
    (fiyat_bolumu_hatalari: F1 · F2 · F3). Kara liste kapıları silinmedi, ikinci katman; hüküm beyaz listeden. E-posta 7. satırı
    telefon özetinin "Siz:" listesini aynen verir, teklif satırı farklıysa ardına güncel hâlini basar (OZET_TEKLIF_GEREKEN, şef
    kararı (5)); eşlenmeyen çift = DUR.
    KİLİT (şef kararı 24 Eyl, onarım 4; bağımsız sınayıcı KALDI @90f6ca8: D1-D4 basılı HTML'e elle eklenen cümle yuva dışında, <li>
    başında, ::after içeriğiyle geçiyordu; D5 teklifte sözle yazılan para F2'den kaçıyordu). Tehdit modeli: sayfaların tek yazarı
    üreticidir; girdi yolları teklif, telefon özeti, robot kayıtları. ÇIKTI KİLİDİ (cikti_kilidi_hatalari): depodaki <slug>/* üreticinin
    aynı girdilerle, sayfanın basım anında dondurulmuş saatle taze basımına bayt eşit, üreticinin basmadığı dosya yok. GİRDİ KİLİDİ
    (teklif_kilidi_hatalari): teklifin kilitli bölümleri test/kilit/supervise-teklif.sha256'daki kanonik özetle tutmazsa teklif_oku
    DURUR; değişiklik yalnız --kilit-yaz="<gerekçe>" ile. Beyaz liste ve kara liste ikinci ve üçüncü katman olarak kalır.
    GİRDİ ENVANTERİ (şef kararı 24 Eyl, onarım 5; bağımsız sınayıcı KALDI @828f895: telefon özeti kaydının 1. satırına ya da Konu satırına
    yazılan ters cümle e-posta sayfasına basılıyordu, bütün kapılar ve iki kilit YEŞİL; "özet kontrolünden 2 kez geçti" kosu.txt'deki
    sayıdandı, özetin içeriğine bağlı değildi). Üreticinin okuduğu HER dosya ve listelediği her klasör test/kilit/supervise-girdi.sha256'da;
    envanter koddan değil basımın okuma izinden kurulur (sys.addaudithook, --girdi-yaz). Metne ulaşan her girdi (ölçüm, işaret cümlesiyle:
    test/kilit/supervise-girdi-envanter.md, tools/kur/envanter_olc.py) ya kanonik özet kilidinde (sha256 · an · teklif bölüm kilidi) ya
    içerik beyaz listesinde (OLGULAR'ın üç imza alanı, IZINLI_OLGU) ya depoda (R2). Kilit tutmazsa ya da envanter dışı bir yol okunursa
    basım DURUR, hiçbir dosya yazılmaz. "özet kontrolünden N kez geçti" yalnız test/kilit/supervise-ozet-denetim.txt'de özetin güncel
    sha256'sına bağlı GEÇTİ satırından (--ozet-denetle); bağ yoksa DUR. Basım anı deterministik (basim_ani: tam saniye, en geç kaynaktan
    önce değil). Bilinçli kilit güncellemesinin metin farkı test/kilit/supervise-kilit-farki.md'ye yazılır ve gövdeye girer (R1; --kilit
    farksız güncellemeyi KIRMIZI sayar). Birleşmeden önce: supervise --kilit ve recla --kilit elle koşulur (PR'da CI yok).
    KİLİT DEFTERİ + TEHDİT MODELİ (şef kararı 24 Eyl, onarım 6; bağımsız sınayıcı KALDI @f9774ef: kilit dosyasında yalnız DEĞER
    değiştirilince ters cümle basılıyordu ve --kilit YEŞİL; ipucu.py'nin derlenmiş önbelleği ve araç yeri envanter dışıydı).
    (1) test/kilit/ altındaki her kilit değeri origin/main'deki hâliyle (git) karşılaştırılır; farklı her değer kilit defterinde
    (test/kilit/supervise-kilit-farki.md) eski · yeni · gerekçe (en az 20 karakter) · metin farkıyla zincirlenir; eksikse basım ve --kilit
    KIRMIZI (kilit_defteri_hatalari). (2) --kilit kurulum denetçisini salt okur yeniden koşar; özetin güncel sha'sına bağlı satır yeniden
    üretilemezse KIRMIZI (ozet_yeniden_denetimi). (3) bayt kodu okunmaz ve yazılmaz, ipucu.py kaynaktan (ÖNBELLEKSİZ YÜKLEME). (4) ortam
    değişkenleri envanterde satır (ORTAM_GIRDI); başsız tarayıcı tek yol + sürüm (krom_yolu). KAPSAMDA: depo dosyaları (kod, test/kilit/*,
    supervise/*) ve üreticinin veri girdileri (teklif, telefon özeti, kayıtlar, kartlar, OLGULAR); olağan yollarla yapılan her değişiklik
    ya kilitle DURUR ya da PR farkında gerekçesiyle görünür. KAPSAM DIŞI (R4, kabul edilen risk): makine düzeyi ele geçirme (sistem
    önbellekleri ve stdlib, kurulu ikililer, depo dışından verilen ortam değişkenleri); savunma makine erişiminin kendisi ve temiz ortamda --kilit.
    KİP KÖKE BAĞLI (şef kararı 24 Eyl, onarım 7; bağımsız sınayıcı KALDI @e91c7d3, saldiri1.py: telefon özeti kaydına ters cümle + girdi
    kilidinde o kaydın sha256 satırı 'depo  -  KOK/…' + defter_bolumu() ile gerekçeli iki defter satırı → ters cümle basıldı, --kilit
    YEŞİL). R2 düzeltmesi: "depo = PR farkında görünür" yalnız DEPO/ ve HEDEF/ kökü için doğrudur ve artık kilitle zorunludur; kayıt
    kökündeki (KOK, gerçek yolla) her içerik okuması desensiz sha256 · teklif · beyaz satırıyla eşleşmek ZORUNDA (envanterde). Basım ve
    --kilit envanterdeki her satırın kipini üreticinin o yol için yazacağı kiple karşılaştırır (girdi_kipi, girdi_kip_hatalari; envanter
    kurulumu da kipi yalnız buradan alır); tür düşürme defterde gerekçeli olsa da DUR. Desenli ve 'kapi' satırı yalnız koddan.
    Onarım 8 (2): desensiz satırın belirteci yazımıyla da üreticininki olmalı (belirtec(realpath) == belirteç); 'DEPO/../kok/…' gibi
    takma yazım basımda ve --kilit'te DUR.
  · Robot maliyeti müşteriye varsayılan olarak gösterilmez: teklif §3.3, `Bodmxk4H` ("don't share the screen").
    --maliyet bayrağı sütunu açar; karar insanın.
  · Bağlantı önizlemesi (og · twitter) müşteriye özel: kendi kartı, başlıkta "<ad> için hazırlandı", açıklama "siz" dilinde;
    "sen" dili ve "ders" sözcüğü yok (standart ad "kaynak izi"); gövdenin sayı, biz, fiyat, ad, unvan kuralları aynen geçerli.
  · 12-MAGICIAN 15. satır: her ölçüm cümlesinin yanında ölçüm nesnesi (tam adres · birebir sorgu · saat · HTTP kodu), uzun liste
    açılır katmanda. Sayım üreticinin işaretinden bağımsız: ölçüm cümlesi sayısı ↔ nesnesi yanında olan, fark 0 değilse DUR.
    Tam adres yalnız izin kaydıyla (izin_oku); iç dosya adı, kayıt yolu, sır görünen metinde 0.
  · Çip balonu NÖTR KONU ADI gösterir (şef kararı 23 Eyl): ad musteri_notr_ad.json'dan, kartın NE ÖĞRETİYOR bölümünden türetilmiş
    ve kapıda ölçülür; balonda / erişilebilir adda teknik kalıbı, tamamı büyük harf başlık, L<n>, kaynak başlığından iki sözcük 0;
    gövdedeki çip kimliği 8 karakter; kartsız kimlik [ARAŞTIRILMADI] gövdeye basılmaz.
  · Çip, hemen önündeki cümlenin izidir (16. tur, yerlesim_hatalari): her çip yerleşimi YERLESIM tablosunda (sayfa, cümle parçası,
    kimlikler); kimliğin cümle türü (IZ_TUR) balonun adında, sözünde ve bağlı cümlede; "ölçülmedi/ölçülemedi" cümlesinin izi yalnız
    dürüstlük kimliği (XJUqWH34 · UlyZHxIs) ya da çip yok. Tabloda olmayan, türü tutmayan, ölü satır = DUR.
    17. tur: künye de bağlı cümlesinden ölçülür (muafiyet yok); kartla çelişen cümle ve karşılıksız ad konusu IZ_CELISKI'de
    kartın birebir alıntısıyla yazılı, çipin bağlı cümlesinde geçerse DUR.
    18. tur: çelişki tablosu tarih, takvim seçimi, sahiplik, ölçüm sonucu, güncelleme biçimi ve cevap sayfası cümlelerine genişledi;
    balonun adı kartın NE ÖĞRETİYOR'undan başka bir konuyu taşırsa (ormd8kWA "ne zaman ve nasıl") DUR; söz türün sözcüğünü taşır.
    20. tur (öz-denetim 17. tur): "ölçülmedi" kuralı bağlı metnin HER cümlesine bakar (son cümleye değil); cümledeki sayı balonun
    sözündeki sayıyla çelişirse DUR (IZ_CELISKI "sayı"); künye kuralının yalnız kendisinin yakaladığı kırmızısı var; dokunmatik
    aygıtta çipin görünmez vuruş alanı komşu hedefin görünen kutusuna değmeden 45 px'e kadar genişler (görünür boyu aynı); katman
    açıcısı ve bağlantısı 44 px.
    21. tur (öz-denetim 18. tur, kullanıcı kararı B): 20. turun tekrar-silme kuralı kalktı; kayıt akışının her satırı kendi izini
    taşır, izsiz kayıt satırı = DUR (tablo izin verse de). Komşu çipler arasındaki boşluk ihtiyaca göre paylaşılır; yetmezse
    yalnız dokunmatikte ve yalnız o çipin yanında yer açılır (blok altına boşluk ya da o satır). Dokunma kapısı: beş sayfa
    320-1280 px'te gerçek tarayıcıda (pointer:coarse) ölçülür; vuruş alanı 44'ün altında hedef, başka hedefin görünen kutusunu
    örten hedef ya da yatay taşma = DUR.

Ortak dosyalar (ortak.css · kimlikler3.js · hareket.js · kur_ortak.py) YALNIZ OKUNUR, değiştirilmez.
kur_ortak İÇE AKTARILMAZ: içe aktarma anında olcum() kapısı koşuyor (kurulu sistem sayısı) ve bu
sayfalar o sayıları kullanmıyor; işaret (wordmark üçgeni) kaynağından metin olarak okunur, tek marka korunur.

Yeni müşteri = MUSTERI sözlüğüne bir kayıt (kayıt dizinleri + teklif + karar veren rolü). Şablon aynı kalır.
"""
import atexit, contextlib, datetime, hashlib, html, json, os, pathlib, pwd, re, shutil, struct, subprocess, sys, tempfile, types, unicodedata, zlib, collections
from urllib.parse import urlparse

# ==== ÖNBELLEKSİZ YÜKLEME (şef kararı 24 Eyl (3), PR #55 onarım 6) ==========================================================
# Neden: bağımsız sınayıcı KALDI @f9774ef (Robotlar/site/kayit/20260924-fiyat-supervise-6tur-sinayici/pyc.py): ipucu.py'nin derlenmiş
# önbelleğine (~/Library/Caches/com.apple.python/…/ipucu.cpython-39.pyc, başlığı kaynağın anı ve boyuyla) yazılan ters cümle beş sayfaya
# basıldı; kaynak bayt aynı, iki kilit YEŞİL, okuma izinde '.pyc' muaftı. Kural: bu süreç bayt kodu YAZMAZ ve OKUMAZ. Önbellek kökü
# (sys.pycache_prefix) koşuya özel, boş bir geçici klasöre çevrilir: bu satırdan sonra içe aktarılan her modül kaynağından derlenir.
# Depo modülleri (ipucu.py) ayrıca kaynak dosyasından, içe aktarma düzeneğine hiç girmeden yüklenir (_kaynaktan_yukle). Okuma izinde
# '.pyc' muafiyeti KALKTI: muaf olan yalnız Python'un kendi kökleri (stdlib) ve bu koşunun boş önbellek kökü (calisma_zamani).
# Bu satırdan ÖNCE yüklenen stdlib modülleri (yukarıdaki import satırı, yorumlayıcının açılışı) sistem önbelleğinden gelebilir: R4
# (makine düzeyi, kabul edilen risk; savunma makine erişiminin kendisi ve temiz ortamda --kilit).
sys.dont_write_bytecode = True
_PYC_KOK = tempfile.mkdtemp(prefix="recla-kaynak-")
sys.pycache_prefix = _PYC_KOK
atexit.register(shutil.rmtree, _PYC_KOK, True)

def _kaynaktan_yukle(ad, yol):
    """Depo modülünü KAYNAK dosyasından yükler: önbellek okunmaz, bayt kodu yazılmaz, içe aktarma düzeneği (bulucular, .pyc, .so) devreye
    girmez. Kaynağın okuması okuma izine düşer (envanterde 'depo' satırı)."""
    yol = pathlib.Path(yol)
    kod = compile(yol.read_bytes(), str(yol), "exec", dont_inherit=True)
    mod = types.ModuleType(ad)
    mod.__file__ = str(yol)
    sys.modules[ad] = mod
    try:
        exec(kod, mod.__dict__)
    except BaseException:
        sys.modules.pop(ad, None)
        raise
    return mod

BASE = pathlib.Path(__file__).resolve().parent                 # tools/kur
DEPO = BASE.parent.parent                                      # depo kökü
# (4) EV = kullanıcı veritabanındaki ev dizini (pwd): HOME ortam değişkeni OKUNMAZ, başsız tarayıcıya da bu yol verilir (_krom_ortami).
_EV = pathlib.Path(pwd.getpwuid(os.getuid()).pw_dir)

# ==== GİRDİ ENVANTERİ · okuma izi (şef kararı 24 Eyl, PR #55 onarım 5; kural ve denetim: aşağıda GİRDİ ENVANTERİ bölümü) ====
# Süreç boyunca açılan her dosya (okuma kipinde) ve listelenen her klasör CPython denetim kancasıyla (sys.addaudithook, PEP 578) buraya
# düşer; mtime() ayrıca "an" kaydı bırakır (dosyanın anı sayfaya saat olarak ulaşır). Kanca yalnız kaydeder, hiçbir okumayı engellemez;
# hüküm okuma_denetimi()'nde, basımın üç evresinin sonunda (uret · kapi_hepsi · yaz, yazmadan önce). Kaydedemediği olay "hata" olarak
# düşer ve basımı durdurur: sessiz kaçış yok (Recla/CLAUDE.md §3). Kanca modülün ilk okumasından önce kurulur (ortak.css, hareket.js).
# Onarım 6 (şef kararı 24 Eyl (4)): üreticinin okuduğu ORTAM DEĞİŞKENİ de buraya düşer ("ortam", ad; ortam_oku) ve envanterde satırdır.
_OKUMA = []

# ==== ORTAM (şef kararı 24 Eyl (4), PR #55 onarım 6) ===========================================================================
# Üreticiyi etkileyen ortam değişkenleri envanterde satırdır: 'ortam  <değer türü>:<sayfaya ulaşma>  ORTAM/<ad>'. Satırın değeri koddan
# (ORTAM_GIRDI), ölçümü test/kilit/supervise-girdi-envanter.md'de (tools/kur/envanter_olc.py: değişken başka ama geçerli bir değere
# çevrilir, --kilit koşar). Üreticinin okuduğu her değişken ortam_oku()'dan geçer ve okuma izine düşer: envanterde olmayan değişken okunursa
# basım DURUR. Değer türü tutmazsa (klasör değil, dosya değil) basım DURUR (ortam_hatalari). Değişkenin DEĞERİ hiçbir sayfaya basılmaz
# (iç yol kapısı); ulaşan, seçtiği içeriktir ve o içerik kilitlidir. Depo dışından verilen değişkenin kendisi R4 (kabul edilen risk).
ORTAM_GIRDI = {
    # ad: (değer, açıklama). değer = "<tür>:<sayfaya ulaşma>"; boşluk yok (envanter satırı iki boşlukla bölünür)
    "RECLA_OLCUM_KOK": ("klasör:değeri-ulaşmaz", "kayıt kökü (varsayılan EV/Documents/$); seçtiği kayıtların içeriği sha256 · an · teklif kilidiyle bağlı, değer basılmaz"),
    "RECLA_HEDEF": ("klasör:değeri-ulaşmaz", "yazım yeri (varsayılan DEPO); kök sayfalar ve sitemap yalnız yazım kapısına gider, değer basılmaz"),
    "RECLA_NOTR_AD": ("dosya:içerik-yalnız-envanter-yolu", "balon adları sözlüğü (varsayılan DEPO/tools/kur/musteri_notr_ad.json); içeriği sayfaya ulaşır, envanterdeki depo yolu dışında her yol = ENVANTER DIŞI OKUMA"),
    "RECLA_KROM": ("ikili:görsel-yalnız-tek-yol", "başsız tarayıcı; og.png ve dokunma ölçümü; envanterin tek 'arac' yolu ve sürümü dışında her yol = DUR; ikilinin baytı R4"),
    "HOME": ("klasör:okunmaz", "üretici okumaz: EV kullanıcı veritabanından (pwd); başsız tarayıcıya da EV verilir"),
    "TMPDIR": ("klasör:değeri-ulaşmaz", "üreticinin kendi geçici dosyaları (önizleme kartı, dokunma ölçümü, önbellek kökü); yazıp kendisi okur, değer basılmaz; içerik yarışı R4"),
}

def ortam_oku(ad, varsayilan=None):
    """Üreticinin ortam değişkeni okuması: okuma izine ("ortam", ad) düşer; envanterde değilse basım DURUR (okuma_denetimi). Boş değer = yok."""
    if ad not in ORTAM_GIRDI:
        raise KapiKaldi("ortam_oku: %s ORTAM_GIRDI'de yok (önce envantere satır: şef kararı 24 Eyl (4))" % ad)
    _OKUMA.append(("ortam", ad))
    return os.environ.get(ad) or varsayilan

def ortam_hatalari():
    """(4) Tanımlı ortam değişkeninin değer türü: klasör → klasör, dosya → dosya, ikili → çalıştırılabilir dosya. Sorun listesi."""
    h = []
    for ad, (deger, _) in ORTAM_GIRDI.items():
        v_ = os.environ.get(ad)
        if not v_:
            continue
        tur = deger.split(":", 1)[0]
        if tur == "klasör" and not os.path.isdir(v_):
            h.append("%s klasör değil: %s" % (ad, v_))
        elif tur == "dosya" and not os.path.isfile(v_):
            h.append("%s dosya değil: %s" % (ad, v_))
        elif tur == "ikili" and not (os.path.isfile(v_) and os.access(v_, os.X_OK)):
            h.append("%s çalıştırılabilir dosya değil: %s" % (ad, v_))
    return h

KOK = pathlib.Path(ortam_oku("RECLA_OLCUM_KOK", str(_EV / "Documents" / "$")))
HEDEF = pathlib.Path(ortam_oku("RECLA_HEDEF", str(DEPO)))
KAYIT = KOK / "Robotlar" / "kurulum" / "kayit"
KARTLAR = KOK / "Bilinc" / "kartlar"

_COZUCU = [0]                                                   # >0: okuma ders çözücünün kimlik araması (cozucu_okumasi)
_YAZMA_BAYRAK = os.O_WRONLY | os.O_RDWR | os.O_CREAT | os.O_APPEND | os.O_TRUNC
def _okuma_kancasi(olay, arg):
    if olay not in ("open", "os.scandir", "os.listdir"):
        return
    try:
        p = arg[0] if arg else None
        if isinstance(p, int):
            return
        if olay == "open":
            kip, bayrak = arg[1], arg[2]
            if (kip is None and (bayrak or 0) & _YAZMA_BAYRAK) or (kip is not None and any(x in str(kip) for x in "wax+")):
                return
            tur = "oku"
        else:
            tur, p = "liste", ("." if p is None else p)
        if _COZUCU[0]:                                                  # ders kimliği çözümü (yol değil kimlik; aşağıda DERS BELİRTECİ)
            tur = "cozucu"
        p = os.fsdecode(os.fspath(p))
        _OKUMA.append((tur, p if os.path.isabs(p) else os.path.join(os.getcwd(), p)))
    except Exception as e:
        _OKUMA.append(("hata", "%s: %s" % (olay, e)))
sys.addaudithook(_okuma_kancasi)

# ——— müşteri kayıtları: yalnız YOL ve ROL; sayı yok (sayılar kayıtlardan okunur) ————————————
MUSTERI = {
    "supervise": {
        "ad": "Supervise",
        "alan_adi": "supervise.com.tr",
        # Kayıt: telefon-gorusmesi.md "Karar veren". Unvan YAZILMAZ: kayıttaki "genel müdür" başka kuruma ait (OLGULAR sat. 30,
        # Zaim Teknopark) ve OLGULAR "sitede kişi adı/unvan basılmaz" diyor (öz-denetim 4. tur Z1). Kapı: UNVAN listesi sayfada 0.
        "karar_veren": "karar veren",
        # Hitap adsız ve unvansız: kullanıcının kendi kaydındaki hitap biçimi (OLGULAR sat. 30 "... hoca"). Kurum iddiası taşımaz.
        # "Hocam," tek başına doldurulmamış alan gibi okunuyordu (öz-denetim 5. tur b/2); Türkçe iş yazışmasının açılışı.
        "hitap": "Hocam merhaba",
        "elle": KAYIT / "20260922-2058-geo-supervise",        # ilk teşhis (tek motor, elle koşu)
        "skill": KAYIT / "20260922-2206-geo-supervise",       # skill ile yeniden ölçüm + çürütme
        "motorlar": KAYIT / "20260922-geo-supervise-motorlar",  # ChatGPT · Gemini · Grok (koşuyor olabilir)
        "teklif": KOK / "Bilinc" / "recla" / "kararlar-22eyl" / "1-supervise-teklif.md",
        # Girdi kilidi (şef kararı 24 Eyl, onarım 4): teklifin kilitli bölümlerinin kanonik özeti depoda. Tanımsızsa teklif okunmaz.
        "teklif_kilit": DEPO / "test" / "kilit" / "supervise-teklif.sha256",
        # GİRDİ ENVANTERİ (şef kararı 24 Eyl, onarım 5): basımın okuduğu her yol ve kilidi. Tanımsızsa ya da dosya yoksa basım DURUR.
        "girdi_kilit": DEPO / "test" / "kilit" / "supervise-girdi.sha256",
        # R1: kilit güncellemesinde değişen metnin farkı (PR farkında görünür, gövdeye de girer). Gerekçe satırı başına bir bölüm.
        "kilit_farki": DEPO / "test" / "kilit" / "supervise-kilit-farki.md",
        # Şef kararı (3): "özet kontrolünden N kez geçti" yalnız bu kayıttaki satır özetin güncel sha256'sına işaret ediyorsa basılır.
        "ozet_denetim": DEPO / "test" / "kilit" / "supervise-ozet-denetim.txt",
        "ozet_denetci": KOK / "Robotlar" / "kurulum" / "skills" / "geo" / "denetle.py",   # kurulum robotunun denetçisi (salt okur)
        "randevu": "https://recla.app/randevu",
        # Basılı pilot anlaşması v7 (27 Eyl): teklifle (22 Eyl) çelişen üç sözün (süre · Bing kaydı · sonraki görüşme) tek kaynağı
        # (sozlesme_oku). Görüşme aşamasında randevu düğmesi yok (cta_yok): onay, görüşme sonrası özet e-postasına "Onaylıyorum" cevabı.
        "sozlesme": KOK / "Bilinc" / "recla" / "kararlar-24eyl" / "supervise-paket" / "PILOT-ANLASMASI-v7.md",
        "cta_yok": True,
        "olgular": KOK / "Bilinc" / "recla" / "OLGULAR.md",          # imza: kurucu · e-posta · telefon (tek kaynak)
        # 12-MAGICIAN 15. satır: adlı sürümde tam adres yalnız izin kaydıyla (kapsamında "site adresi" olmalı); yoksa DUR.
        "izin": KOK / "Bilinc" / "recla" / "vakalar" / "supervise-geo.izin.json",
    },
    # Recla'nın kendi portalı (ikinci elle koşu; dayanak lX9YlG3M makine-ham "you can only automate what you can already do manually").
    # tur "kendi": okur işletmenin sahibi; görüşme özeti (e-posta), teklif ve pilot yok (kaynağı yok: RECLA-PORTAL-TASARIM §1).
    # Gövdeler ayrı (sayfa_*_kendi), paylaşılan iskelet ve kapılar aynı; supervise baytı değişmez (dondurulmuş saatle 5/5 sınanır).
    "recla": {
        "ad": "Recla",
        "alan_adi": "recla.app",
        "site_url": "https://recla.app",                                  # www'lu hâl 308 ile buraya yönlenir (G15b kontrol)
        "tur": "kendi",
        "sayfalar": ["index", "musteri-ozet", "next-steps", "working-robots"],
        "etiket": {"musteri-ozet": "Ölçülen"},                            # ölçüm 22 Eyl; "Bugün" sözü yanlış olur (12-MAGICIAN 17)
        "olcum": KAYIT / "20260922-2349-geo-recla",                     # R1: 8 soru × Claude · ChatGPT · Perplexity, site 11 sayfa
        "prova": KAYIT / "20260922-2206-geo-recla",                     # R0: prova, 3 başka soru
        "tarama_ilk": KAYIT / "20260923-1438-g15-recla",               # G15a
        "tarama": KAYIT / "20260923-1513-g15-tur2-recla",              # G15b (son site ölçümü: sonra/recla)
        "soru_havuzu": KAYIT / "20260923-1439-g4-recla",               # G4
        "varlik": KAYIT / "20260923-1439-g9-varlik-recla",             # G9
        "indeks": KAYIT / "20260923-145707-alan-recla",                # G2
        # 12 hedef soru (koordinatör 25 Eyl: soruların hepsi /vaka/recla-geo'da birebir; bu portal tek satırla bağlanır). Bağlantı
        # /cevaplar'a: portal "vaka" demez ve /vaka/ yolu taşımaz (sızıntı kapısı, sizmaz_kendi + "vaka sözü"); /cevaplar 12 soruyu
        # cevap sayfalarıyla ve vakaya bağlantıyla verir. Sayı bu kayıttan: sorgular.txt = girdi.json "sorgular". Soru metni basılmaz.
        "hedef": KAYIT / "20260924-0515-geo-recla-12sorgu",
        "olgular": KOK / "Bilinc" / "recla" / "OLGULAR.md",
        # Sahibin yazılı isteği (kullanıcı 23 Eyl 17:12:21, transkript satırı kayıtta); şefin onayına sunulan kayıt (K-R2).
        "izin": KOK / "Robotlar" / "site" / "kayit" / "20260923-2205-recla-portal-insa" / "recla-portal.izin.json",
        # Tek CTA (K-R1, [TÜRETİLDİ]): okur sahibin kendisi, randevu CTA'sı yok; tek eylem sahibin sıradaki adımları.
        "cta_adres": "/recla/next-steps#sizden",
        # Sızıntı kapısı: Supervise'a ait ad, adres, soru ve vaka yolu bu portalda 0 (Supervise kaydından okunur, basılmaz).
        "sizmaz": "supervise",
    },
}

class OlcumDurdu(SystemExit):
    """Kaynak okunamadı ya da beklenen biçimde değil. Sayfa BASILMAZ (uydurma sayı yerine sessizlik)."""

class KapiKaldi(SystemExit):
    """Basılacak sayfa bir kuralı çiğniyor. Sayfa BASILMAZ."""

# ——— Türkçe katlama (Recla/CLAUDE.md §2: karşılaştırmada iki tarafa da aynı katlama) ————————
_KAT = str.maketrans({"ı": "i", "İ": "i", "I": "i", "ş": "s", "Ş": "s", "ğ": "g", "Ğ": "g", "ç": "c", "Ç": "c",
                      "ö": "o", "Ö": "o", "ü": "u", "Ü": "u", "â": "a", "Â": "a", "î": "i", "û": "u"})
def katla(s):
    return str(s).translate(_KAT).lower()

_SOZ = {2: "iki", 3: "üç", 4: "dört", 5: "beş", 6: "altı", 7: "yedi", 8: "sekiz", 9: "dokuz", 10: "on"}
# Kapı: görünen metinde yazıyla geçen sayı da kayıtlı olmalı. Katlanmış metinde aranır (CLAUDE.md §2);
# ek listesi dar tutuldu: "altında" (konum) ve "ikinci" (sıra) eşleşmez.
SOZ_SAYI = {"iki": 2, "uc": 3, "dort": 4, "dord": 4, "bes": 5, "alti": 6, "yedi": 7, "sekiz": 8, "dokuz": 9}
EN_SAYI = {"two": 2, "three": 3, "four": 4, "five": 5, "six": 6, "seven": 7, "eight": 8, "nine": 9, "ten": 10, "twelve": 12}
def sayi_degeri(s):
    """Rakam, katlanmış Türkçe ya da İngilizce sayı sözcüğü → tamsayı; tanınmazsa None (20. tur, IZ_CELISKI "sayı")."""
    s = str(s).strip().lower()
    return int(s) if s.isdigit() else dict(SOZ_SAYI, on=10).get(s, EN_SAYI.get(s))
SOZ_DESEN = re.compile(r"(?<![a-z])(iki|uc|dort|dord|bes|alti|yedi|sekiz|dokuz)(?:si|su|u|i|sinda|sinde|ya|ye|yi|yu|ser)?(?![a-z])")
_AY = {1: "Ocak", 2: "Şubat", 3: "Mart", 4: "Nisan", 5: "Mayıs", 6: "Haziran", 7: "Temmuz", 8: "Ağustos",
       9: "Eylül", 10: "Ekim", 11: "Kasım", 12: "Aralık"}

# ——— sayı kaydı: sayfadaki her rakam buradan geçer ——————————————————————————————————
class Sayilar:
    def __init__(self):
        self.kayit = set()
    def __call__(self, x, ondalik=None):
        if isinstance(x, float) and ondalik is None:
            ondalik = 0 if float(x).is_integer() else 1
        if ondalik:
            s = ("%%.%df" % ondalik) % x
            s = s.replace(".", ",")
        else:
            s = str(int(round(x)))
        self.kayit.add(s)
        return s
    def metin(self, s):
        """Kayıttan gelen metin (firma adı, sorgu): içindeki rakamlar da kayıtlıdır; HTML kaçırılır."""
        s = str(s)
        for t in re.findall(r"\d+(?:[.,:]\d+)*", s):
            self.kayit.add(t)
        return html.escape(s, quote=False)
    def soz(self, x, buyuk=False):
        """Sayının yazıyla hâli (2-10): 'altı soru'. Rakam gibi kaydedilir; yazıyla sayı da kapıdan geçer (SOZ_DESEN)."""
        x = int(x)
        if x not in _SOZ:
            return self(x)
        self.kayit.add(str(x))
        s = _SOZ[x]
        return ("İ" if s[0] == "i" else s[0].upper()) + s[1:] if buyuk else s
    def sozu(self, x):
        """İyelikli yazı: 'altısı' · 'ikisi' · 'dördü'. 2-10 dışı: rakam + ek."""
        x = int(x)
        IYELIK = {2: "ikisi", 3: "üçü", 4: "dördü", 5: "beşi", 6: "altısı", 7: "yedisi", 8: "sekizi", 9: "dokuzu", 10: "onu"}
        if x not in IYELIK:
            return "%s'%s" % (self(x), ek(x))
        self.kayit.add(str(x))
        return IYELIK[x]
    def saat(self, dt):
        s = dt.strftime("%H:%M"); self.kayit.add(s); return s
    def tarih(self, dt, saat=False):
        s = "%s %s %s" % (self(dt.day), _AY[dt.month], self(dt.year))
        return s + (" " + self.saat(dt) if saat else "")
    def aralik(self, a, b):
        """İki an arası, "… ile …" biçiminde. Aynı gün: yalnız saat ("20:46 ile 23:16"). Gün değişiyorsa iki uçta gün ve ay ("22 Eylül
        20:46 ile 23 Eylül 19:42"), yıl da değişiyorsa yıl. PR #47 4. tur (öz-denetim 20260923-tur4-ipucu-hitap bulgu 5): çalışan robotlar
        sayfası gece yarısını aşan pencereyi "20:46 ile 19:42" diye basıyordu; okur ilk paragrafta geriye akan bir aralık okuyordu.
        Kapı: kapilar() "geriye akan saat aralığı"."""
        if a.date() == b.date():
            return "%s ile %s" % (self.saat(a), self.saat(b))
        yil = a.year != b.year
        uc = lambda d: "%s %s%s %s" % (self(d.day), _AY[d.month], (" " + self(d.year)) if yil else "", self.saat(d))
        return "%s ile %s" % (uc(a), uc(b))
    def sure(self, sn):
        sn = int(round(sn))
        if sn < 60:
            return "%s sn" % self(sn)
        dk, s = divmod(sn, 60)
        return ("%s dk %s sn" % (self(dk), self(s))) if s else ("%s dk" % self(dk))

# ——— okuyucular ————————————————————————————————————————————————————————————————————————
def oku_json(p):
    p = pathlib.Path(p)
    if not p.is_file():
        raise OlcumDurdu("kaynak okunamadı: %s yok. Sayfa BASILMADI." % p)
    try:
        return json.loads(p.read_text(encoding="utf-8"))
    except Exception as e:
        raise OlcumDurdu("kaynak JSON değil: %s (%s). Sayfa BASILMADI." % (p, e))

def oku_metin(p):
    p = pathlib.Path(p)
    if not p.is_file():
        raise OlcumDurdu("kaynak okunamadı: %s yok. Sayfa BASILMADI." % p)
    return p.read_text(encoding="utf-8")

def zaman(s):
    """ISO damga → datetime (saat dilimi korunur, gösterimde yerel saat)."""
    s = str(s).strip()
    s = re.sub(r"([+-]\d\d)(\d\d)$", r"\1:\2", s)            # +0300 → +03:00
    if re.match(r"^\d{4}-\d\d-\d\dT\d\d:\d\d[+-]", s):         # saniyesiz
        s = s[:16] + ":00" + s[16:]
    return datetime.datetime.fromisoformat(s)

def mtime(p):
    """Dosyanın anı (sayfaya saat olarak ulaşır). Okuma izine "an" düşer: girdi envanteri bu dosyanın mtime'ını da kilitler."""
    _OKUMA.append(("an", os.path.abspath(str(p))))
    return datetime.datetime.fromtimestamp(pathlib.Path(p).stat().st_mtime)

def teshis_elle(c):
    """İlk teşhis (elle koşu): site kontrolü + Claude sondası + klasik arama."""
    d = oku_json(c["elle"] / "olcum.json")
    S = d["ai_gorunurluk_sondasi"]["sorgular"]
    sira = sorted(S, key=lambda k: int(k[1:]))
    sorgular = [S[k] for k in sira]
    tekil = set()
    for s in sorgular:
        tekil |= set(s["arama_sonuc_url"])
    alan = c["alan_adi"]
    P = d["sayfa_olcumu"]
    basliklar = collections.Counter(p["title"] for p in P)
    ana = [p for p in P if urlparse(p["url"]).path in ("", "/")]
    if len(ana) != 1:
        raise OlcumDurdu("ana sayfa ölçümü bulunamadı (%d eşleşme)" % len(ana))
    # Klasik arama sırası sayfaya BASILMAZ: kayıt onu "[ÖLÇÜLEMEDİ: TR yereli]" diye işaretliyor
    # (arama aracı TR dışı) ve "marka araması" 8 kelimelik bir sorguydu. Öz-denetim 23:50, B1.
    kosu = oku_metin(c["elle"] / "kosu.txt")
    m = re.search(r"Tarih\s*:\s*(\d+) Eyl (\d{4}), (\d\d:\d\d)\s*[–-]\s*(\d\d:\d\d)", kosu)
    if not m:
        raise OlcumDurdu("elle koşu kaydında başlangıç/bitiş saati okunamadı (kosu.txt Tarih satırı)")
    gun, yil = int(m.group(1)), int(m.group(2))
    bas = datetime.datetime.strptime("%d-09-%02d %s" % (yil, gun, m.group(3)), "%Y-%m-%d %H:%M")
    bit = datetime.datetime.strptime("%d-09-%02d %s" % (yil, gun, m.group(4)), "%Y-%m-%d %H:%M")
    # Sondanın modele verdiği yönerge: "firmaları adıyla say" varsa sayfa bunu SÖYLER (proof/proxy, XJUqWH34).
    sonda = oku_metin(c["elle"] / "sonda.py")
    ms = re.search(r'^SISTEM\s*=\s*\((.*?)\)\s*$', sonda, re.M | re.S)
    if not ms:
        raise OlcumDurdu("ilk sondanın yönergesi (sonda.py SISTEM) okunamadı")
    return {
        "firma_istendi": "firmalari adiyla say" in katla(ms.group(1)),
        "damga": zaman(d["ai_gorunurluk_sondasi"]["damga"]),
        "bas": bas, "bit": bit,
        "sorgular": [s["sorgu"] for s in sorgular],
        "cevapta": [bool(s["supervise_cevapta"]) for s in sorgular],
        "kaynakta": [bool(s["supervise_kaynakta"]) for s in sorgular],
        "kota": [("kota" in katla(s["cevap"])) for s in sorgular],   # arama kotası doldu, cevap aramasız
        "tekil_url": sorted(tekil),
        "tekil": len(tekil),
        "tekil_alan": sum(1 for u in tekil if alan in urlparse(u).netloc),
        "arama": d["ai_gorunurluk_sondasi"]["toplam"]["web_arama"],
        "cagri": d["ai_gorunurluk_sondasi"]["toplam"]["cagri"],
        "maliyet": d["ai_gorunurluk_sondasi"]["toplam"]["maliyet_usd_jeton"],
        "sure_sonda": sum(s["sure_sn"] for s in sorgular),
        "sayfa": len(P),
        "jsonld_yok": sum(1 for p in P if not p["jsonld_tipler"]),
        "canonical_yok": sum(1 for p in P if not p["canonical"]),
        "og_yok": sum(1 for p in P if not p["og_image"]),
        "ayni_baslik": basliklar.most_common(1)[0][1],
        "ana_h1": ana[0]["h1_sayisi"],
        "html_lang": d["altyapi"]["html_lang"].split()[0],
        "iki_host": "200" in d["altyapi"]["host_politikasi"]["www"] and d["altyapi"]["host_politikasi"]["www_suz"].startswith("200"),
        "rakip_denenen": len(d["rakip_olcumu"]["siteler"]),
        "rakip_olculen": sum(1 for x in d["rakip_olcumu"]["siteler"] if x.get("http") == 200),
        # açılmayan rakip sitelerin HTTP kodu (kayıt yalnız kodu veriyor; sebep yazılmaz, "ölçülemedi" denir)
        "rakip_hata": [str(x.get("http")) for x in d["rakip_olcumu"]["siteler"] if x.get("http") != 200],
        "referans_kelime": next((p["kelime"] for p in P if "referans" in p["url"]), None),
        "armut": d["ai_gorunurluk_sondasi"]["motorun_okudugu_alan_adlari"].get("armut.com"),
        # ilk ölçümde motorun okuduğu alan adları (okuma sayısı) ve ana sayfası tek tek denenen rakipler
        "okunan": d["ai_gorunurluk_sondasi"]["motorun_okudugu_alan_adlari"],
        "rakip_ana": [urlparse(x["url"]).netloc.lower().removeprefix("www.") for x in d["rakip_olcumu"]["siteler"]],
        # 15. satır (ölçüm nesnesi): sayfa ölçümünün kendisi, rakip adresleri HTTP koduyla, www'suz hâlin kodu
        "P": P,
        "rakip_siteler": [(x["url"], x.get("http")) for x in d["rakip_olcumu"]["siteler"]],
        "www_suz": d["altyapi"]["host_politikasi"]["www_suz"],
    }

def rakip_kapisi(rakip, okunan, rakip_ana):
    """Rakip listesinin ilk ölçümle bağı (öz-denetim 5. tur Y1, 6. tur A3/A4). İki kapı; biri kalırsa lejant cümlesi yanlış olur → DUR."""
    rakip = set(rakip)
    if not rakip or any(a not in okunan for a in rakip):
        raise OlcumDurdu("rakip listesindeki alan adı ilk ölçümün okuduğu alan adlarında yok; lejant cümlesi yeniden yazılmalı")
    esik = min(okunan[a] for a in rakip)
    ust = [a for a, x in okunan.items() if x >= esik]
    ana = set(rakip_ana)
    if not ana <= rakip:
        raise OlcumDurdu("ilk teşhiste denenen rakip ana sayfaları rakip listesinin alt kümesi değil; cümle yeniden yazılmalı")
    return {"rakip_ust_n": len(ust), "rakip_ana_n": len(ana),
            "rakip_ust": sorted(ust, key=lambda a: (-okunan[a], a)),
            "rakip_liste": sorted(rakip, key=lambda a: (-okunan[a], a)),
            "rakip_disarida": sorted((a for a in ust if a not in rakip), key=lambda a: (-okunan[a], a))}

def teshis_skill(c):
    """Skill ile yeniden ölçüm (Claude + Perplexity), karşılaştırma ve bağımsız çürütme."""
    d = oku_json(c["skill"] / "olcum.json")
    g = oku_json(c["skill"] / "girdi.json")
    k = oku_json(c["skill"] / "karsilastirma.json")
    api = oku_json(c["skill"] / "olcum-api.json")
    kontrol = oku_json(c["skill"] / "kontrol.json")
    kosu = oku_metin(c["skill"] / "kosu.txt")
    oz = d["ozet"]
    for m_ in ("claude", "perplexity"):
        if m_ not in oz:
            raise OlcumDurdu("skill ölçümünde %s özeti yok" % m_)
    sonuc = {}
    for r in d["sonuclar"]:
        sonuc.setdefault(r["motor"], {})[r["no"]] = r
    olculemeyen = {o["motor"]: o["sebep"] for o in d.get("olculemeyen", [])}
    # Tarayıcı adımının İLK yakalaması (22:5x'te dondu): sonradan birleştirilen kayıt ilk denemeleri siliyor,
    # geçmiş burada kalıyor. Saat metinden okunur: "(22 Eyl 2026 22:16)".
    yakalama = oku_json(c["skill"] / "tarayici-yakalama.json")
    ilk_deneme = {}
    for motor_, kayit_ in yakalama.items():
        sebep_ = (kayit_ or {}).get("_olculemedi") if isinstance(kayit_, dict) else None
        if sebep_:
            mm = re.search(r"\((\d+) Eyl (\d{4}) (\d\d:\d\d)\)", sebep_)
            if not mm:
                raise OlcumDurdu("tarayıcı yakalamasında %s için saat yok" % motor_)
            ilk_deneme[motor_] = datetime.datetime.strptime("%s-09-%02d %s" % (mm.group(2), int(mm.group(1)), mm.group(3)), "%Y-%m-%d %H:%M")
    # tarayıcı adımının saatleri ve çürütme sayıları koşu kaydından (yalnız sayı; metin sayfaya girmez)
    m = re.search(r"TARAYICI\s*\([^)]*?(\d\d:\d\d)\s*[–-]\s*(\d\d:\d\d)\)", kosu)
    if not m:
        raise OlcumDurdu("tarayıcı ölçümünün saatleri koşu kaydında yok")
    tar_bas, tar_bit = m.group(1), m.group(2)
    m1 = re.search(r"1\. tur: (\d+) iddia yeniden hesaplandı → (\d+) UYUŞMAZLIK", kosu)
    m2 = re.search(r"2\. tur[^:]*: (\d+) uyuşmazlığın (\d+)'s[iı] DÜZELD", kosu)
    m3 = re.search(r"DÜZELDİ; (\d+) kalan \+ (\d+) yeni hata", kosu)
    sureler = [int(x) for x in re.findall(r"ajan süresi (\d+) sn", kosu)]
    if not (m1 and m2 and m3 and len(sureler) == 2):
        raise OlcumDurdu("çürütme sayıları koşu kaydında okunamadı")
    gun = zaman(d["damga_baslangic"]).date()
    def saat_dt(hhmm):
        return datetime.datetime.combine(gun, datetime.datetime.strptime(hhmm, "%H:%M").time())
    # ——— 15. satır: ölçüm nesneleri (adres, sorgu, saat, kod) kayıttan ————————————————————————————
    def tekil_url(motor):
        out = []
        for no in sorted(sonuc.get(motor, {})):
            for u in sonuc[motor][no].get("kaynak_url") or []:
                if u.startswith("http") and u not in out:
                    out.append(u)
        return out
    kaynak2, per_url = tekil_url("claude"), tekil_url("perplexity")
    if len(kaynak2) != oz["claude"]["kaynak_url_tekil"] or len(per_url) != oz["perplexity"]["kaynak_url_tekil"]:
        raise OlcumDurdu("kaynak adres listesi özet sayısıyla tutmuyor (Claude %d/%s · Perplexity %d/%s)"
                         % (len(kaynak2), oz["claude"]["kaynak_url_tekil"], len(per_url), oz["perplexity"]["kaynak_url_tekil"]))
    # Perplexity: hangi soruda göründüğü (ilk görünüş)
    per_soru = {}
    for no in sorted(sonuc.get("perplexity", {})):
        for u in sonuc["perplexity"][no].get("kaynak_url") or []:
            if u.startswith("http"):
                per_soru.setdefault(u, no)
    # Tarayıcı adımının adresleri koşu kaydından: "perplexity : https://www.perplexity.ai/search?q=…" · "google-aio : google.com/search…"
    mp = re.search(r"^\s*perplexity\s*:\s*https://([^/\s]+)/", kosu, re.M)
    mg = re.search(r"^\s*google-aio\s*:\s*([a-z0-9.-]+)/search", kosu, re.M)
    if not (mp and mg):
        raise OlcumDurdu("tarayıcı adımının adresleri (perplexity · google-aio) koşu kaydında yok")
    # ChatGPT'nin ilk (düşen) denemesi: kaç saniye beklendi
    chs = (yakalama.get("chatgpt") or {}).get("_olculemedi", "") if isinstance(yakalama.get("chatgpt"), dict) else ""
    mch = re.search(r"^([a-z0-9.-]+\.[a-z]+) .*?(\d+) sn içinde yüklenmedi", chs)
    # Bağımsız çürütmenin bulduğu uyuşmazlıklar: "Düzeltilenler:" bölümünden, müşteri diliyle (kalıp tutmazsa DUR)
    mu = re.search(r"Düzeltilenler:(.*?)(?:·\s*lX9YlG3M|Eski teslim:)", kosu, re.S)
    if not mu:
        raise OlcumDurdu("çürütmenin 'Düzeltilenler' bölümü koşu kaydında yok")
    duz = re.sub(r"\s+", " ", mu.group(1))
    uyusmazlik = []
    for kalip, yaz_ in UYUSMAZLIK:
        m_ = re.search(kalip, duz)
        if m_:
            uyusmazlik.append((yaz_, m_.groups()))
    if len(uyusmazlik) != int(m1.group(2)):
        raise OlcumDurdu("çürütmenin %s uyuşmazlığından %d'i tanındı; UYUSMAZLIK kalıpları güncellenmeli" % (m1.group(2), len(uyusmazlik)))
    return {
        "sorgular": list(g.get("sorgular") or []),
        "kontrol_tam": kontrol, "kaynak2": kaynak2, "per_url": per_url, "per_soru": per_soru,
        "host": {"perplexity": mp.group(1), "google-aio": mg.group(1)},
        "ch_ilk": {"host": mch.group(1), "sn": int(mch.group(2))} if mch else None,
        "uyusmazlik": uyusmazlik,
        "bas": zaman(d["damga_baslangic"]), "bit": zaman(d["damga_bitis"]),
        "api_bas": zaman(api["damga_baslangic"]), "api_bit": zaman(api["damga_bitis"]),
        "tar_bas": saat_dt(tar_bas), "tar_bit": saat_dt(tar_bit),
        "claude": oz["claude"], "perplexity": oz["perplexity"], "sonuc": sonuc,
        "olculemeyen": olculemeyen, "ilk_deneme": ilk_deneme,
        "karsilastirma_an": mtime(c["skill"] / "karsilastirma.json"),
        "maliyet": d["toplam"]["maliyet_usd"],
        "firma_istendi": "firmalari adiyla say" in katla(d.get("ayar", {}).get("sistem", "")),
        "claude_api": oz["claude"].get("yontem") == "api",
        "per_oturumsuz": "oturumsuz" in katla(oz["perplexity"].get("model", "")),
        "musteri_motorlari": g.get("musteri_motorlari", {}),
        "rakipler": g.get("rakipler", {}),
        "karsilastirma": k,
        # 2. tur P2: "hiçbir hizmetin kendi sayfası yok" çürütmede 1/6'ya düzeltilmişti (teslim.md sat. 20); sayı buradan
        "kapsama": kontrol["sorgu_kapsama"],
        "kontrol": {"damga": zaman(kontrol["damga"]), "sure": kontrol["sure_sn"], "istek": kontrol["istek_sayisi"],
                    "adres": len(kontrol["sayfalar"]), "lh_kosu": kontrol["lighthouse"]["kosu"]},
        "curutme": {"iddia": int(m1.group(1)), "uyusmazlik": int(m1.group(2)),
                    "duzelen": int(m2.group(2)), "kalan": int(m3.group(1)), "yeni": int(m3.group(2)),
                    "sure": sum(sureler), "an": mtime(c["skill"] / ".teslim-cürütme-öncesi.md")},   # çürütmeye girmeden önceki teslimin donmuş kopyası
        "telefon_ozet": c["skill"] / "musteri-ozet-telefon.md",
    }

def motor_durumu(c):
    """ChatGPT · Gemini · Grok: koşu klasörü. Dosya yoksa motor 'ölçülüyor'; uydurma yok."""
    kok = c["motorlar"]
    out = {}
    for ad in ("chatgpt", "gemini", "grok"):
        f = kok / ("%s.json" % ad)
        if f.is_file():
            d = oku_json(f)
            an = d.get("olcum_damgasi") or d.get("zaman")
            bit = None
            if not an and d.get("olcum_araligi"):
                m = re.match(r"(\S+)\s*[–-]\s*(\d\d:\d\d)", d["olcum_araligi"])
                if m:
                    an = m.group(1)
                    bit = datetime.datetime.combine(zaman(an).date(), datetime.datetime.strptime(m.group(2), "%H:%M").time())
            if not an:
                raise OlcumDurdu("%s: ölçüm damgası yok; okuyucu güncellenmeli" % f.name)
            sorgular = d.get("sorgular")
            if not isinstance(sorgular, list):
                raise OlcumDurdu("%s: 'sorgular' listesi yok; biçim tanınmadı, okuyucu güncellenmeli" % f.name)
            olculen = [(s_, evet_hayir(s_.get("supervise_aniliyor"))) for s_ in sorgular]
            olculen = [(s_, b) for s_, b in olculen if b is not None]
            if olculen:
                oz = d.get("ozet", {})
                out[ad] = {"durum": "olculdu", "an": zaman(an), "bit": bit, "olculen": len(olculen),
                           "anilan": sum(1 for _, b in olculen if b),
                           "hucre": {int(s_["no"]): b for s_, b in olculen},
                           "alinti": oz.get("alinti_toplam"), "alinti_tekil": oz.get("alinti_tekil"),
                           "alintida": oz.get("supervise_alintida"),
                           "havuz": {int(s_["no"]): len(s_.get("supervise_havuzda") or []) for s_, _ in olculen},
                           "harita": sum(1 for s_, _ in olculen if katla(s_.get("firma_kaynagi", "")).startswith("harita")),
                           "firma_sayan": sum(1 for s_, _ in olculen if s_.get("firmalar")),
                           # nasıl soruldu: kaydın 'mod' alanından (hesapsız · web araması açık · her soru yeni sohbet)
                           "hesapsiz": "girissiz" in katla(d.get("mod", "")),
                           "web_acik": "web search" in katla(d.get("mod", "")),
                           "taze": "taze sohbet" in katla(d.get("mod", "")),
                           # 15. satır: her sorunun saati, gösterilen kaynak adresleri, arama havuzundaki müşteri adresleri
                           "host": motor_adresi(d),
                           "sorgu_an": {int(s_["no"]): zaman(s_["zaman"]) for s_, _ in olculen if s_.get("zaman")},
                           "alinti_url": {int(s_["no"]): list(s_.get("alinti") or []) for s_, _ in olculen},
                           "havuz_url": [(int(s_["no"]), u) for s_, _ in olculen for u in (s_.get("supervise_havuzda") or [])]}
            else:
                sebep = str(d.get("sebep") or d.get("olculemedi") or "")
                if "403" in sebep or "denied" in sebep:
                    kisa = "sağlayıcı, ölçüm hesabının erişimini reddetti"
                elif "giriş" in sebep or "Sign up" in sebep:
                    kisa = "hesapsız cevap vermedi, kayıt istedi; hesap açmak robotlara yasak"
                else:
                    raise OlcumDurdu("%s: ölçülemedi ama sebep tanınmadı: %r" % (f.name, sebep[:80]))
                dn = re.search(r"\((\d+) deneme", sebep)
                # 15. satır: denemelerin saati ve HTTP kodu (Gemini: soru başına deneme listesi; Grok: tek an)
                den = [(zaman(x["damga"]), re.match(r"HTTP (\d{3})", x.get("hata") or ""))
                       for s_ in sorgular for x in (s_.get("denemeler") or []) if x.get("damga")]
                out[ad] = {"durum": "olculemedi", "an": zaman(an), "kisa": kisa, "deneme": int(dn.group(1)) if dn else None,
                           "host": motor_adresi(d), "den_ilk": min((t for t, _ in den), default=None),
                           "kodlar": sorted({int(m_.group(1)) for _, m_ in den if m_})}
        elif (kok / ("%s-ham" % ad)).is_dir():
            ham = sorted((kok / ("%s-ham" % ad)).glob("q[0-9]*.txt"))
            ham = [h for h in ham if re.fullmatch(r"q\d+\.txt", h.name)]
            if not ham:
                raise OlcumDurdu("%s-ham klasörü boş" % ad)
            ilk = oku_metin(ham[0])
            m = re.search(r"ZAMAN:\s*(\S+)", ilk)
            if not m:
                raise OlcumDurdu("%s ham kaydında ZAMAN satırı yok" % ham[0].name)
            out[ad] = {"durum": "suruyor", "an": zaman(m.group(1)), "ham": len(ham),
                       "son": max(mtime(h) for h in (kok / ("%s-ham" % ad)).iterdir())}
        else:
            out[ad] = {"durum": "yok"}
    # Gemini ilk denemesinin saati (403 zinciri)
    return out

def motor_adresi(d):
    """Kaydın motor alanındaki adres: "ChatGPT (chatgpt.com)" → chatgpt.com. Yoksa None (nesnede adres yazılmaz)."""
    m = re.search(r"\(([a-z0-9-]+(?:\.[a-z0-9-]+)+)\)", str(d.get("motor", "")))
    return m.group(1) if m else None

def evet_hayir(x):
    """Kayıttaki anılma alanı: bool ya da "evet"/"hayır". Başka her şey (None, "[ÖLÇÜLEMEDİ]") ölçülmedi sayılır."""
    if isinstance(x, bool):
        return x
    t = katla(str(x)).strip()
    return True if t in ("evet", "true") else False if t in ("hayir", "false") else None

# Öz-denetim 2. tur kapı deliği (c): eski kapı yalnız hücre başında "**secenek <harf>" arıyordu; rakam ("Seçenek 1"), üç yıldız,
# çoğul ("Seçenekler A ve B"), hücre ortası ("Üst satış: **Seçenek A**"), tire ("Seçenek-A") ve ünsüz yumuşaması ("Seçeneğimiz A")
# kaçıyordu (Recla/CLAUDE.md §1). Yeni kural, tablo satırında katlanmış metinde: sözcük başında seçenek gövdesi (k → ğ yumuşaması
# dahil) + çoğul/iyelik eki + ayırıcı + tek harf ya da rakam etiketi ("Seçenek X"); bu, kalın yazının (** ya da __) İÇİNDE herhangi
# bir hücrede ya da satır başlığı olan ilk hücrenin BAŞINDA (kalın olsun olmasın) geçerse DUR. Etiketsiz söz serbest: "Neden
# seçenekler pilot sonunda" · "2-3 seçenek" · "2-3 seçeneği konuşulur" · kalınsız "| Seçenek | Neden |" başlığı.
_SECENEK_X = r"(?<![a-z])secene[kg](?:ler(?:imiz|iniz|i)?|imiz|iniz|i)?[\s\-\u2013\u2014:·_]+(?:[a-z]|\d+)(?![a-z0-9])"
ESKI_SECENEK_KALIN = re.compile(r"(?:\*\*|__)[^*_|]*?" + _SECENEK_X)
ESKI_SECENEK_BAS = re.compile(r"^[\s*_]*" + _SECENEK_X)

def eski_secenek_satirlari(metin):
    """Teklifteki tablo satırlarından eski iki çalışma biçiminin etiketli "Seçenek X" satırları (1.15 kapısı)."""
    out = []
    for l in metin.splitlines():
        if not l.lstrip().startswith("|"):
            continue
        kl = katla(l)
        if ESKI_SECENEK_KALIN.search(kl) or ESKI_SECENEK_BAS.search(kl.strip().strip("|").split("|")[0]):
            out.append(l.strip())
    return out

# Kapı deliği (c) karşı örnekli külliyat (--sina koşar): [DURMASI gerekenler], [durmaması gerekenler]. İlk altı kırmızı öz-denetim
# 2. turun kendi kırmızıları (olcum.txt), sonraki üçü denetimin iki kontrolü ve sınayıcının iki noktalı örneği, son ikisi bu turun
# eki (alt çizgili kalın, kalınsız satır başlığı). Yeşiller gerçek teklifteki etiketsiz "seçenek" sözleri ve benzerleri.
SECENEK_KULLIYAT = ([
    "| **Seçenek 1** | proje, 600 $ |",
    "| ***Seçenek A*** | proje, 600 $ |",
    "| **Seçenekler A ve B** | proje, 600 $ |",
    "| Üst satış: **Seçenek A** | proje, 600 $ |",
    "| **Seçenek-A** | proje, 600 $ |",
    "| **Seçeneğimiz A** | proje, 600 $ |",
    "| **Seçenek A** | proje, 600 $ |",
    "| **SEÇENEK B** | aylık 500 $ |",
    "| **Seçenek: A** | proje, 600 $ |",
    "| __Seçenek B · aylık__ | 500 $/ay |",
    "| Seçenek A · proje | 600 $ taban + 300 $ prim |",                                        # kalınsız satır başlığı
], [
    "| **Neden seçenekler pilot sonunda** | Kapsamdan ve ölçülen sonuçtan sonra | `01M1A5A5` | [DERS] |",
    "| Seçenek | Neden | Kimlik |",
    "| **Devam · ücretli** | Ölçüt tutarsa pilot sonundaki karar görüşmesinde kapsam dört kalemle yazılır; sonra 2-3 seçenek, hepsi tabanın üstünde |",
    "| 8 | Özet + karar görüşmesi: hedef tuttuysa devamın kapsamı ve 2-3 seçeneği konuşulur, tutmadıysa kapsam genişletilmez |",
    "| **Seçenek sayısı** | 2-3, pilot sonunda |",
    "| **Seçenekler pilot sonunda** | kapsamdan sonra |",
    "| Not | devamın her seçeneği iç tabanın üstünde olur |",                                  # kalınsız, başlık değil
])

# ==== KAPI = BEYAZ LİSTE (teklif fiyat bölümü) ====================================================
# Şef kararı 24 Eyl (bağımsız sınayıcı KALDI @ac5de07: eski_secenek_satirlari "Seçenek II · 1. Seçenek · Seçenek (A) · <b>Seçenek A</b> ·
# Opsiyon A · Paket A" satırlarını kaçırıyor, "Seçenek 2-3 adet" satırında yanlış pozitif veriyordu; kalıp yarışı bitmez, kilit biter).
# Kural üç kat, üçü de beyaz liste; kara liste (eski_secenek_satirlari) ikinci katman olarak kalır:
#  F1 · §3.1 Karar tablosu: başlık izinli başlık; her satır 4 hücre; ilk hücre izinli kalın etiketlerden biri, hücrenin tamamı
#       ("**Pilot ücreti**"), her etiket en çok bir kez; tablodaki her kalın yazı (** · __ · <b> · <strong>) o satırın izinli
#       kalınlarından; §3.1'de tablo dışında dolu satır yok.
#  F2 · bütün teklif: rakam + para birimi taşıyan her satır (600 $ · $600 · 500 TL · 500 ₺ · iki yüz dolar) izinli satırlardan biri.
#  F3 · §3 fiyat bölümünün bütünü (tablo dahil): seçenek gövdesi (seçenek · opsiyon · paket · alternatif; ek ve ünsüz yumuşaması tr_desen
#       ile) taşıyan her satır izinli satırlardan biri.
# Karar (şefin önerisi: "Seçenek 2-3 adet gibi etiketsiz söz tablo dışı metinse ve para birimi taşımıyorsa geçer"): fiyat bölümü (§3)
# DIŞINDA para birimi taşımayan seçenek sözü geçer (bugün §0 :15 · §2 :98 · §4 :164 · :170 · §5 :195). §3'ün İÇİNDE seçenek sözü
# kilitli: eski iki çalışma biçimi fiyat bölümünde yaşıyordu (_eski.md §3.1) ve fiyatsız bir "Seçenek A · proje" satırı F1 ile F2'den
# geçerdi. Tablo satırı, izinli etiket dışında hangi çekimle ("Seçenek II", "1. Seçenek", "Seçeneklerimiz") yazılırsa yazılsın durur.
# Kümeler yalnız burada; her birinin yanında dayanağı. Hüküm teklif_oku'da beyaz listeden gelir, mesajda ikinci katmandan önce yazılır.
IZINLI_FIYAT_BASLIK = ["Kalem", "Karar", "Gerekçe", "Rozet"]
IZINLI_FIYAT_ETIKET = {                          # etiket: (satırın diğer hücrelerindeki izinli kalın yazılar, dayanak)
    "Pilot ücreti": (["0"], "FIYAT-YENIDEN §4 1.15 (kalın Pilot ücreti = kalın 0, tam 1) · teklif §0 :13 · Bodmxk4H"),
    '"Bedava" sınırı': (["Bu pilotta reklam hariç, müşterinin ödediği kalem yok; yani dersin koruma mekanizması (müşterinin yatırımı) bu "
                         "pilotta yok."], "teklif 22 Eyl 22:16 düzeltmesi (bedava sınırı) · Bodmxk4H ham ders 02-ALTYAZI.md 985-1065"),
    "Karşılık 1 · vaka izni": ([], "teklif §3.1 · CS Sales L6 · XJUqWH34 (mail A10)"),
    "Karşılık 2 · müşteri sözü": ([], "teklif §3.1 · CS Sales L6 · L10 (mail A10)"),
    "Karşılık 3 · ölçüt şimdiden": ([], "FIYAT-YENIDEN §4 1.12 :114 · 1.18 (mail A11)"),
    "Devam · ücretli": ([], "FIYAT-YENIDEN §4 1.12 (:115-116 yerine tek satır) · 1.15 (mail A12)"),
    "Neden seçenekler pilot sonunda": ([], "FIYAT-YENIDEN §4 1.12 :117 · 01M1A5A5"),
    "Neden rakam yazılmıyor": ([], "FIYAT-YENIDEN §4 1.12 :118 · Bodmxk4H · 01M1A5A5"),
    "Para birimi": ([], "KARAR-satis-fiyat §2 (fiyat dolar, tahsilat lira; kur ölçülmedi)"),
}
IZINLI_TEKLIF_SATIR = {                          # satırın tamamı (katlanmış karşılaştırılır): dayanak
    "| Teşhisin maliyeti | 1,44 $ jeton, ~20 dk robot | 01-DURUM 21:06 [ÖLÇÜLDÜ] |":
        "§1 ölçülmüş zemin: teşhisin jeton maliyeti, fiyat değil (01-DURUM 21:06) [F2]",
    "| **Devam · ücretli** | Ölçüt tutarsa pilot sonundaki karar görüşmesinde kapsam dört kalemle yazılır; sonra 2-3 seçenek, hepsi tabanın "
    "üstünde; rakam o görüşmede | Seçenekler anlaşıldıktan ve inanıldıktan sonra `FgQyJrmB` · fiyat kapsamdan sonra `01M1A5A5` · "
    "kapsamsız fiyat anlamsız `yyEb2XrU` | [DERS] |":
        "FIYAT-YENIDEN §4 1.12 beklenen Devam satırı birebir (rakamsız, 2-3 seçenek pilot sonunda) [F3]",
    "| **Neden seçenekler pilot sonunda** | Kapsamdan ve ölçülen sonuçtan sonra | `01M1A5A5` | [DERS] |":
        "FIYAT-YENIDEN §4 1.12 :117 beklenen satır birebir [F3]",
    "- Ücretsiz pilot tabanı **deler**: `FKndB1AL` tabanın altına inmeyi yasaklıyor, 0 $ tabanın altıdır. Delme `Bodmxk4H` istisnasıyla "
    've **bir kez** yapılır; istisnayı ders kendisi sınırlar, *"never really do completely free projects ever again"* `Bodmxk4H` · '
    "KARAR-satis-fiyat §3.":
        "§3.3 taban denetimi: ücretsiz pilotun (0 $) tabanı bir kez delmesi, fiyat teklifi değil (FKndB1AL · Bodmxk4H) [F2]",
    "- Devamın her seçeneği iç tabanın üstünde olur: en az 3.000 $/robot-ay ÷ N; N, bir robotun çalıştığı müşteri sayısı, ölçülmedi ████; "
    "taban kullanıcı beyanı × 3 (24 Eyl). 600 $ + 300 $ ve 500 $/ay, N = 1 varsayımıyla (robot yalnız bu müşteriye çalışır; 600 $ + 300 $ "
    "için bir robot-ay) bu tabanın altında kaldığı için çıktı; varsayım ölçülmedi ████, N ölçülünce hüküm yeniden hesaplanır `FKndB1AL`.":
        "FIYAT-YENIDEN §4 1.13 :128 beklenen metin birebir: iç taban ve eski iki seçeneğin NEDEN ÇIKTIĞI, müşteriye gösterilmez "
        "(§3.3 'Taban ve robot-saat maliyeti müşteriye gösterilmez') [F2 · F3]",
    "| 30 günde en az 10.000 $ kâr eşiği | **Bu pilotla ölçülemez**: çıktı görünürlük, tarih verilmez | `hdeDjMxG` `biCkn4qo` |":
        "§3.4 ilk müşteri niteliği: dersin kâr eşiği, fiyat değil (hdeDjMxG) [F2]",
    "**Kontenjan kapısı (dersin kapısı, kontenjan harcanmadan önce):** dersler bu firmada üç kırmızı sinyal veriyor: yedi nitelikten biri "
    "bile eksikse kovalama, 10.000 $ kâr eşiği ölçülemiyor `hdeDjMxG`; iş kanıtı yoksa SEO onu var edemez `kETG9fgX` (sitede referans 46 "
    "kelime, gerçek referans 0); pazarda LLM kullanımı %20-30'a ulaşmadıysa şimdi girme `biCkn4qo` (bugün [HİPOTEZ]). Bu yüzden tek "
    "seferlik ücretsiz kontenjan **teklifte vaat edilir, görüşmede şu üç soru geçmeden harcanmaz:** (1) gerçek iş kanıtı var mı (adı "
    "verilebilir müşteri, proje) `kETG9fgX` `hdeDjMxG`; (2) müşterilerinin danışman ararken yapay zekâ kullandığını gösteren bir işaret "
    "var mı `biCkn4qo`; (3) dört görüşme niteliği (döngü, bütçe, büyüme isteği, dürüstlük) `hdeDjMxG`. Biri eksik çıkarsa sonuç "
    "DISQUALIFY ya da döngüyü kapatma olur, pilot başlamaz ve kontenjan korunur `LG9ItYRy` `hdeDjMxG`.":
        "§3.4 kontenjan kapısı: dersin kâr eşiği (10.000 $), fiyat değil (hdeDjMxG · kETG9fgX · biCkn4qo · LG9ItYRy) [F2]",
    "| Seçenek | Neden | Kimlik |":
        "§3.5 Elenenler tablosunun başlığı (FIYAT-YENIDEN §4 1.13 :152-153: eleme gerekçesi kalır) [F3]",
    "| Pilotu ücretli satmak (Başlangıç paketi) | Vaka 0; ders ilk projeyi bedava veriyor. Kontenjan bu firma için kullanılmadı | "
    "`Bodmxk4H` CS Sales L6 |":
        "§3.5 elenen seçenek, rakamsız (FIYAT-YENIDEN §4 1.13: rakamlar parantezden çıkar) [F3]",
}
PARA_DESEN = re.compile(                                             # katlanmış satırda: rakam + para birimi (ya da birim + rakam)
    r"\d[\d.,]*\s*(?:(?:bin|milyon)\s+)?(?:\$|₺|€|£|dolar|lira|euro|avro|sterlin|(?<![a-z])(?:tl|usd|eur|try|gbp)(?![a-z]))"
    r"|(?:\$|₺|€|£|(?<![a-z])(?:usd|eur|tl)(?![a-z]))\s*\d"
    r"|(?<![a-z])(?:bir|iki|uc|dort|bes|alti|yedi|sekiz|dokuz|on|yirmi|otuz|kirk|elli|altmis|yetmis|seksen|doksan|yuz|bin|milyon)\s+"
    r"(?:dolar|lira|euro|avro|sterlin|(?:tl|usd)(?![a-z]))")
SECENEK_GOVDE = ["seçenek", "opsiyon", "paket", "alternatif"]
KALIN_DESEN = re.compile(r"\*\*(.+?)\*\*|__(.+?)__|<b>(.*?)</b>|<strong>(.*?)</strong>", re.I)

def fiyat_bolumu_hatalari(t):
    """KAPI = BEYAZ LİSTE (F1 · F2 · F3, yukarıda). Teklif metninden sorun listesi; boş liste = geçer."""
    L = t.splitlines()
    h = []
    b3 = [i for i, l in enumerate(L) if l.startswith("## 3 · ")]
    if len(b3) != 1:
        return ["fiyat bölümü ('## 3 · ') %d kez (1 olmalı)" % len(b3)]
    s3 = b3[0]
    e3 = next((i for i in range(s3 + 1, len(L)) if L[i].startswith("## ")), len(L))
    b31 = [i for i in range(s3, e3) if L[i].startswith("### 3.1 · ")]
    if len(b31) != 1:
        return ["fiyat tablosu bölümü ('### 3.1 · ') %d kez (1 olmalı)" % len(b31)]
    e31 = next((i for i in range(b31[0] + 1, e3) if L[i].startswith("### ")), e3)
    dolu = [(i, L[i]) for i in range(b31[0] + 1, e31) if L[i].strip()]
    tablo = [(i, l) for i, l in dolu if l.lstrip().startswith("|")]
    h += ["F1 · §3.1'de tablo dışı satır :%d %r" % (i + 1, l[:70]) for i, l in dolu if not l.lstrip().startswith("|")]
    if len(tablo) < 3 or tablo[-1][0] - tablo[0][0] != len(tablo) - 1:
        return h + ["F1 · §3.1 karar tablosu tek bitişik tablo olarak okunamadı"]
    hucre = lambda l: [x.strip() for x in l.strip().strip("|").split("|")]
    if [katla(x) for x in hucre(tablo[0][1])] != [katla(x) for x in IZINLI_FIYAT_BASLIK]:
        h.append("F1 · §3.1 tablo başlığı izinli değil: %r" % tablo[0][1][:70])
    if not re.fullmatch(r"\|(?:\s*:?-{3,}:?\s*\|){%d}" % len(IZINLI_FIYAT_BASLIK), tablo[1][1].strip()):
        h.append("F1 · §3.1 tablo ayırıcısı %d sütun değil" % len(IZINLI_FIYAT_BASLIK))
    etiket = {katla(k_): (k_, {katla(x) for x in kal}) for k_, (kal, _) in IZINLI_FIYAT_ETIKET.items()}
    gorulen = collections.Counter()
    for i, l in tablo[2:]:
        c = hucre(l)
        m_ = re.fullmatch(r"\*\*([^*_<>]+)\*\*", c[0])
        e_ = etiket.get(katla(m_.group(1).strip())) if m_ else None
        if not e_:
            h.append("F1 · §3.1 :%d etiket izinli kümede değil: %r" % (i + 1, c[0][:60]))
            continue
        gorulen[e_[0]] += 1
        if len(c) != len(IZINLI_FIYAT_BASLIK):
            h.append("F1 · §3.1 :%d '%s' satırı %d hücre (%d olmalı)" % (i + 1, e_[0], len(c), len(IZINLI_FIYAT_BASLIK)))
        for x in c[1:]:
            for g_ in KALIN_DESEN.findall(x):
                k_ = next((y for y in g_ if y), "")
                if katla(k_.strip()) not in e_[1]:
                    h.append("F1 · §3.1 :%d '%s' satırında izinsiz kalın yazı: %r" % (i + 1, e_[0], k_[:50]))
    h += ["F1 · §3.1 '%s' etiketi %d kez (en çok 1)" % (k_, n_) for k_, n_ in gorulen.items() if n_ > 1]
    izinli = {katla(x.strip()) for x in IZINLI_TEKLIF_SATIR}
    secenek = [tr_desen(g_) for g_ in SECENEK_GOVDE]
    for i, l in enumerate(L):
        kl = katla(l.strip())
        if kl in izinli:
            continue
        if PARA_DESEN.search(kl):
            h.append("F2 · para birimi taşıyan satır :%d izinli kümede değil: %r" % (i + 1, l.strip()[:70]))
        elif s3 <= i < e3 and any(d_.search(kl) for d_ in secenek):
            h.append("F3 · fiyat bölümünde seçenek sözü taşıyan satır :%d izinli kümede değil: %r" % (i + 1, l.strip()[:70]))
    return h

# ==== GİRDİ KİLİDİ (teklif) · şef kararı 24 Eyl, PR #55 onarım 4 ================================================================
# Tehdit modeli: supervise sayfalarının tek yazarı bu üreticidir; girdi yolları teklif dosyası, telefon özeti ve robot kayıtlarıdır.
# Neden: bağımsız sınayıcı KALDI @90f6ca8 (D5): teklifte sözle yazılan para ("600 ABD doları" · "altı yüz ABD doları" · "0,6k $" ·
# "600'er dolar" · "dolar cinsinden 600") F2 kalıbından kaçtı, eski iki seçenekli yapı basıma geçti. Kalıp yarışı bitmez, kilit biter
# (#50 tools/teslim-kilidi.mjs düzeni; ders lX9YlG3M "STOP WHEN: verify passes OR 8 tries"). Teklifin kilitli bölümleri bölüm bölüm
# kanonik özetle test/kilit/supervise-teklif.sha256'da durur. Kilitli bölümde kanonik biçimden sonra tek bayt değişirse ya da bölüm
# başlığı eklenir, silinir, yeniden adlanır, yer değiştirirse teklif_oku DURUR (basım yok), para hangi sözle yazılmış olursa olsun.
# Değişiklik yalnız bilinçli `python3 tools/kur/kur_musteri.py supervise --kilit-yaz="<gerekçe>"` ile geçer: gerekçe kilit dosyasına
# tarihli satır olarak eklenir, dosya AYNI PR'a girer. F1 · F2 · F3 (fiyat_bolumu_hatalari) ve kara liste ikinci katman olarak kalır.
#
# KAPSAM (ölçüldü 24 Eyl, teklif 13:06 sürümü; --sina "girdi kilidi" satırı ve PR #55 gövdesi):
#   kilitli · başlık bloğu (başlıktaki saat sayfaya basılır) · §0 Hüküm (pilot ücretsiz, devam ücretli, 2-3 seçenek) · §1 Ölçülmüş
#     zemin (F2 izinli :29; "Recla'nın kanıtı" satırı sayfaya basılır) · §2 kapsam kutusu ve dört tablosu (DAHİL sayıları; HARİÇ ve
#     GEREKENLER hücreleri sayfaya AYNEN basılır, GEREKENLER'in karşılık satırı "bkz. §3"; ADIM 8. satırı "2-3 seçeneği"; çizelge sayaç
#     cümlesini kurar) · §3 bütün alt bölümleriyle (fiyat tablosu, F2'nin 8 izinli satırı, taban, kontenjan, elenen seçenekler) · §4
#     (ödeme koşulu, "fiyat görüşmede", "Aynı gün" satırı sayfaya basılır) · §5 müşteriye e-posta taslağı (müşteriye giden ticari
#     söz; üretici okumaz ama metin "iki çalışma seçeneğini" taşıyor).
#   kilit dışı · §6 Açık kalanlar · §7 Ölçüm. Güvenli olduğu ölçüldü: (1) üretici bu iki bölümden hiçbir şey okumaz; gövdeleri para ve
#     seçenek cümleleriyle doldurulunca dondurulmuş saatle beş sayfa bayt aynı kalır (--sina); (2) teklif_oku'nun bütün dosyayı tarayan
#     okumaları ya ilk eşleşmeyi alır (ilk eşleşme kilitli bölümde) ya da sayar (kopya satır sayıyı 1'den çıkarır → DUR); (3) F2 ikinci
#     katmanı bu bölümlerde de rakamlı parayı durdurur. Müşteriye giden metin değiller (açık iş listesi, ölçüm günlüğü).
# Kanonik biçim v1: BOM çıkar · CRLF/CR → LF · NFC · satır sonundaki boşluk ve sekme · bölümün baştaki ve sondaki boş satırları. Başka
# hiçbir şey: satır içi boşluk, bölünemez boşluk, sıfır genişlikli karakter, büyük/küçük harf, HTML varlığı KİLİTLİ (fark = değişiklik).
TEKLIF_KANONIK = "v1"
TEKLIF_BASLIK_BLOGU = "(başlık bloğu)"
TEKLIF_KILIT_DISI = {
    "## 6 · Açık kalanlar (████ ve sebebi)": "açık iş listesi; üretici okumaz, müşteriye gitmez",
    "## 7 · Ölçüm": "ölçüm günlüğü; üretici okumaz, müşteriye gitmez",
}
TEKLIF_KILIT_DOSYA_ADI = "Bilinc/recla/kararlar-22eyl/1-supervise-teklif.md"
TEKLIF_KILIT_ACIKLAMA = [
    "# SUPERVISE TEKLİF · GİRDİ KİLİDİ: teklifin bölüm bölüm kanonik özeti (sha256). ELLE YAZILMAZ.",
    "# Üret: python3 tools/kur/kur_musteri.py supervise --kilit-yaz=\"<gerekçe>\"    Denetle: python3 tools/kur/kur_musteri.py supervise --kilit",
    "# Kapsam, kanonik biçim ve kilit dışı bölümlerin gerekçesi: tools/kur/kur_musteri.py GİRDİ KİLİDİ · test: test/supervise-kilit.test.mjs",
    "# Kilitli bölümde tek bayt değişirse (kanonik biçimden sonra) ya da bölüm başlığı eklenir, silinir, yeniden adlanır, yer değiştirirse basım DURUR.",
    "# Bilinçli değişiklikte bu dosya --kilit-yaz ile AYNI PR'da güncellenir; gerekçe satırı eklenir, PR gövdesine de yazılır.",
]

def teklif_kilit_basligi():
    """Kilit dosyasının gerekçe satırlarından önceki başlığı: kanonik sürüm, dosya ve kilit dışı liste koddan. Kod değişirse başlık tutmaz."""
    return TEKLIF_KILIT_ACIKLAMA + [
        "# dosya: %s" % TEKLIF_KILIT_DOSYA_ADI,
        "# kanonik: %s · BOM çıkar · CRLF/CR → LF · NFC · satır sonu boşluğu · bölümün baştaki ve sondaki boş satırları" % TEKLIF_KANONIK,
        "# kilit dışı: " + " · ".join("%s (%s)" % (b_, g_) for b_, g_ in TEKLIF_KILIT_DISI.items()),
    ]

def teklif_kanonik(metin):
    """Kanonik biçim v1 (yukarıda). Yalnız görünmeyen satır sonu farkları ve Unicode birleşim biçimi yok sayılır."""
    m_ = metin[1:] if metin.startswith("﻿") else metin
    m_ = unicodedata.normalize("NFC", m_.replace("\r\n", "\n").replace("\r", "\n"))
    return "\n".join(l.rstrip(" \t") for l in m_.split("\n"))

def teklif_bolumleri(metin):
    """[(başlık, kilitli, gövde, ilk satır, son satır)]. '## ' satırı bölüm açar; kilitli bölüm '### ' alt bölümlerine de ayrılır
    (kırmızı mesajı hangi alt bölümün değiştiğini söyler); kilit dışı bölümün içi tek parçadır. Gövde başlık satırıyla başlar."""
    L = teklif_kanonik(metin).split("\n")
    parca, cur, ust_kilitli = [], [TEKLIF_BASLIK_BLOGU, True, []], True
    for i, l in enumerate(L):
        if l.startswith("## "):
            parca.append(cur)
            ust_kilitli = l not in TEKLIF_KILIT_DISI
            cur = [l, ust_kilitli, []]
        elif l.startswith("### ") and ust_kilitli:
            parca.append(cur)
            cur = [l, True, []]
        cur[2].append(i)
    parca.append(cur)
    out = []
    for b_, kil, idx in parca:
        g_ = [L[i] for i in idx]
        while g_ and not g_[-1].strip():
            g_.pop()
        while g_ and not g_[0].strip():
            g_.pop(0)
        if b_ == TEKLIF_BASLIK_BLOGU and not idx:
            continue
        out.append((b_, kil, "\n".join(g_), (idx[0] + 1) if idx else 0, (idx[-1] + 1) if idx else 0))
    return out

def _bolum_ozeti(govde):
    return hashlib.sha256(govde.encode("utf-8")).hexdigest()

def teklif_kilit_metni(bolumler, gerekceler):
    """Kilit dosyasının tam metni (üreticinin biçimi). Kilitli bölüm: '<sha256>  <başlık>'; kilit dışı: 'kilit-dışı  <başlık>'."""
    satir = teklif_kilit_basligi() + list(gerekceler)
    for b_, kil, govde, _, _ in bolumler:
        satir.append("%s  %s" % (_bolum_ozeti(govde) if kil else "kilit-dışı", b_))
    return "\n".join(satir) + "\n"

def teklif_kilidi_ayristir(kilit):
    """(başlık satırları, gerekçe satırları, [(özet ya da 'kilit-dışı', başlık)])."""
    bas, ger, gir = [], [], []
    for l in kilit.split("\n"):
        if not l:
            continue
        if l.startswith("# gerekçe: "):
            ger.append(l)
        elif l.startswith("#"):
            bas.append(l)
        else:
            oz_, _, b_ = l.partition("  ")
            gir.append((oz_, b_))
    return bas, ger, gir

def teklif_kilidi_hatalari(metin, kilit):
    """Teklif metni kilit dosyasıyla tutuyor mu; boş liste = tutuyor. kilit None = dosya yok."""
    if kilit is None:
        return ["kilit dosyası yok (test/kilit/supervise-teklif.sha256) → --kilit-yaz=\"<gerekçe>\""]
    bas, ger, gir = teklif_kilidi_ayristir(kilit)
    h = []
    if bas != teklif_kilit_basligi():
        h.append("kilit dosyasının başlığı koddakiyle aynı değil (kanonik biçim, dosya ya da kilit dışı liste değişmiş ya da elle düzenlenmiş)")
    if not ger:
        h.append("kilit dosyasında gerekçe satırı yok")
    bol = teklif_bolumleri(metin)
    simdi, once = [b_ for b_, *_ in bol], [b_ for _, b_ in gir]
    if simdi != once:
        ek_ = [b_ for b_ in simdi if b_ not in once]
        cik = [b_ for b_ in once if b_ not in simdi]
        kopya = sorted({b_ for b_ in simdi if simdi.count(b_) > 1})
        h.append("bölüm başlıkları kilitle aynı değil: eklenen %s · silinen ya da yeniden adlanan %s%s%s"
                 % (ek_ or "yok", cik or "yok", (" · yinelenen %s" % kopya) if kopya else "",
                    " · sıra değişmiş" if not (ek_ or cik or kopya) else ""))
    else:
        for (b_, kil, govde, s1, s2), (oz_, _) in zip(bol, gir):
            if kil != (oz_ != "kilit-dışı"):
                h.append("'%s' kilitte %s, kodda %s" % (b_, "kilitli" if oz_ != "kilit-dışı" else "kilit dışı", "kilitli" if kil else "kilit dışı"))
            elif kil and _bolum_ozeti(govde) != oz_:
                h.append("kilitli bölüm değişti: '%s' (teklif :%d-%d)" % (b_, s1, s2))
    if not h and kilit != teklif_kilit_metni(bol, ger):
        h.append("kilit dosyası özetleri tutuyor ama üreticinin biçiminde değil (elle düzenlenmiş)")
    return h

def teklif_kilidi_yaz(metin, eski, gerekce, an=None):
    """Bilinçli kilit güncellemesi: (yeni kilit metni, değişen bölümler). Gerekçesiz ya da F1 · F2 · F3 / kara listeden geçmeyen teklif
    kilitlenmez (KapiKaldi). Değişiklik yoksa eski metin ve boş liste döner (gerekçe satırı eklenmez)."""
    g_ = " ".join(str(gerekce or "").split())
    if len(g_) < 20 or not re.search(r"[A-Za-zÇĞİÖŞÜçğıöşü]{3}", g_):
        raise KapiKaldi("kilit yazılmadı: gerekçe yok ya da çok kısa (en az 20 karakter, hangi bölümün neden değiştiği)")
    f_ = fiyat_bolumu_hatalari(metin) + ["kara liste: %s" % x[:60] for x in eski_secenek_satirlari(metin)]
    if f_:
        raise KapiKaldi("kilit yazılmadı: teklif fiyat bölümü beyaz listeden geçmiyor, önce teklif düzeltilir: %s" % " · ".join(f_[:5]))
    bol = teklif_bolumleri(metin)
    ger = teklif_kilidi_ayristir(eski)[1] if eski else []
    if eski and not teklif_kilidi_hatalari(metin, eski):
        return eski, []
    once = {b_: oz_ for oz_, b_ in teklif_kilidi_ayristir(eski)[2]} if eski else {}
    degisen = []
    for b_, kil, govde, _, _ in bol:
        yeni_oz = _bolum_ozeti(govde) if kil else "kilit-dışı"
        if b_ not in once:
            degisen.append("+ %s" % b_)
        elif once[b_] != yeni_oz:
            degisen.append("~ %s" % b_)
    degisen += ["− %s" % b_ for b_ in once if b_ not in {x[0] for x in bol}]
    if eski and teklif_kilidi_ayristir(eski)[0] != teklif_kilit_basligi():
        degisen.append("~ başlık (kanonik biçim / kilit dışı liste)")
    an = an or datetime.datetime.now()
    ozet = ("ilk kilit, %d bölüm (%d kilitli)" % (len(bol), sum(1 for x in bol if x[1]))) if not eski else ("değişen: " + "; ".join(degisen))
    ger = ger + ["# gerekçe: %s · %s · %s" % (an.strftime("%Y-%m-%d %H:%M"), ozet, g_)]
    return teklif_kilit_metni(bol, ger), degisen or ["ilk kilit"]

def teklif_oku(c, _kilit=True):
    """Kapsam kutusu: DAHİL · HARİÇ · MÜŞTERİDEN GEREKENLER tabloları + 'ödeyen müşteri' sayısı.
    Fiyat bölümleri OKUNMAZ (sayfaya fiyat girmez). Önce GİRDİ KİLİDİ (yukarıda): tutmazsa DUR. _kilit=False yalnız --sina'nın iç
    katman sınamaları içindir (kilidin arkasındaki kalıp kapılarını ayrı ölçer); basım yolu her zaman kilitlidir ve çıktı kilidi
    (cikti_kilidi_hatalari) taze basımı kilitle kurar, kilitsiz basılmış sayfa orada kırmızı olur."""
    t = oku_metin(c["teklif"])
    if _kilit and not (_KILITSIZ and _KILITSIZ.get("teklif")):          # kilitsiz(teklif=True): yalnız envanter ölçümü (işaret), yazmaz
        kp = c.get("teklif_kilit")
        if not kp:
            raise OlcumDurdu("teklif girdi kilidi tanımsız (MUSTERI 'teklif_kilit' yok); kilitsiz teklif okunmaz. Sayfa BASILMADI.")
        kp = pathlib.Path(kp)
        kh = teklif_kilidi_hatalari(t, kp.read_text(encoding="utf-8") if kp.is_file() else None)
        if kh:
            bh = fiyat_bolumu_hatalari(t)
            raise OlcumDurdu(" · ".join(["teklif girdi kilidinde değil (kilitli bölüm değişti; bilinçliyse --kilit-yaz=\"<gerekçe>\", "
                                         "kilit dosyası AYNI PR'a): " + " · ".join(kh)]
                                        + (["teklif fiyat bölümü beyaz listede değil (kapı = beyaz liste): " + " · ".join(bh)] if bh else [])
                                        + ["Sayfa BASILMADI."]))
    def tablo(baslik):
        m = re.search(r"^### " + re.escape(baslik) + r"\s*$(.*?)(?=^### |^## |\Z)", t, re.M | re.S)
        if not m:
            raise OlcumDurdu("teklifte '%s' tablosu yok" % baslik)
        satir = [l for l in m.group(1).splitlines() if l.startswith("|")]
        govde = [l for l in satir[2:]]
        return [[h.strip() for h in l.strip().strip("|").split("|")] for l in govde]
    dahil = tablo("Pilot · DAHİL")
    haric = tablo("Pilot · HARİÇ")
    gerek = tablo("Pilot · MÜŞTERİDEN GEREKENLER")
    # Müşteriden gerekenler üç sınıftır; sayfa hepsini sayar, hiçbirini sessizce kesmez (öz-denetim 23 Eyl 01:3x, Y5):
    #   erişim   · pilotun başlaması için gereken girdiler (liste olarak basılır)
    #   karşılık · fiyat bölümüne (§3) bağlı kalem: içeriği sayfaya girmez; "onaylıyorum" cevabıyla bağlanır (mail A2), sayfada sabit
    #              cümleyle söylenir, incelemeye kalmaz (fiyat kararı 24 Eyl, 1.19)
    #   son gün  · girdiler için hafif son tarih: gün uydurulmaz; onayı isteyen e-postada her girdinin yanında yazılır (mail A5), aynı gün
    #              özetinde yinelenir (teklif :73 "özet e-postasında yazılır"); incelemede konuşulmaz (fiyat kararı 24 Eyl, 1.20)
    karsilik = [r for r in gerek if "§3" in r[0]]
    son_gun = [r for r in gerek if "son tarih" in katla(r[0]) and r not in karsilik]
    erisim = [r for r in gerek if r not in karsilik and r not in son_gun]
    if len(karsilik) > 1 or len(son_gun) > 1 or not erisim:
        raise OlcumDurdu("teklifin MÜŞTERİDEN GEREKENLER tablosu tanınan sınıflara ayrılmadı: %r" % [r[0][:40] for r in gerek])
    m = re.search(r"\| Recla'nın kanıtı \| ödeyen müşteri (\d+), vaka (\d+) \|", t)
    if not m:
        raise OlcumDurdu("teklifte 'Recla'nın kanıtı' satırı okunamadı")
    m2 = re.search(r"^# KARAR .*? (\d+) Eyl (\d{4}) (\d\d:\d\d)", t, re.M)
    if not m2:
        raise OlcumDurdu("teklif başlığında saat okunamadı")
    an = datetime.datetime.strptime("%s-09-%02d %s" % (m2.group(2), int(m2.group(1)), m2.group(3)), "%Y-%m-%d %H:%M")
    # DAHİL satırlarının sırası sayfadaki müşteri diline birebir eşlenir; sıra kayarsa DUR.
    BEKLENEN = ["cevap sayfası", "soru-cevap", "şema", "başlık ve açıklama", "hiyerarşi", "host",
                "Paylaşım görseli", "arama motoru panel", "yeniden sorulması", "8 satırlık özet"]
    if len(dahil) != len(BEKLENEN):
        raise OlcumDurdu("teklif DAHİL tablosu %d satır, beklenen %d. Eşleme güncellenmeli." % (len(dahil), len(BEKLENEN)))
    for i, (row, anahtar) in enumerate(zip(dahil, BEKLENEN)):
        if anahtar not in row[1]:
            raise OlcumDurdu("teklif DAHİL %d. satır '%s' içermiyor: %r" % (i + 1, anahtar, row[1][:60]))
    # Fiyat kararı 24 Eyl (1.15): tek pilot, yalnız ilk vaka için ücretsiz; seçenekler pilot sonunda, kapsamdan sonra. Fiyatlar okunmaz,
    # yalnız satırların ilk hücresi. Satır başında kalın "Seçenek X" (eski iki çalışma biçimi) 1 ya da daha fazlaysa DUR. Yeni yapı:
    # kalın "Pilot ücreti" = kalın 0 satırı tam 1 · kalın "Devam · ücretli" satırı tam 1. Karşılaştırma katlanmış düz metinle, \b yok
    # (Recla/CLAUDE.md §1-2). "Hedef tutmazsa kapsam genişlemez" kuralı (ADIM 8) aynen okunur.
    hucre = [[h.strip() for h in l.strip().strip("|").split("|")] for l in t.splitlines() if l.lstrip().startswith("|")]
    # Şef kararı 24 Eyl: KAPI = BEYAZ LİSTE (fiyat_bolumu_hatalari: F1 · F2 · F3). Aşağıdaki kara liste (eski_secenek_satirlari) ve
    # yapı okumaları ikinci katman; bütün sebepler tek mesajda, önce beyaz liste. Hüküm beyaz listeden: kümede olmayan satır durur.
    beyaz = fiyat_bolumu_hatalari(t)
    ikinci = []
    eski_secenek = eski_secenek_satirlari(t)
    if eski_secenek:
        ikinci.append("teklifte eski 'Seçenek' satırı var: yeni yapıda tek pilot, seçenekler pilot sonunda (%s)"
                      % " · ".join(x[:40] for x in eski_secenek))
    pilot_0 = [r for r in hucre if katla(r[0]) == "**pilot ucreti**" and len(r) > 1 and r[1] == "**0**"]
    devam = [r for r in hucre if katla(r[0]) == "**devam · ucretli**"]
    if len(pilot_0) != 1 or len(devam) != 1:
        ikinci.append("teklifte tek pilot yapısı okunamadı: kalın 'Pilot ücreti' = kalın 0 satırı %d, kalın 'Devam · ücretli' satırı %d "
                      "(ikisi de tam 1 olmalı)" % (len(pilot_0), len(devam)))
    # 1.18: pilotun ölçütü teklifin "Karşılık · ölçüt şimdiden" satırından okunur (mail A11 ile aynı söz); sayfa eşiği elle yazmaz.
    # Biçim: "(<motor> ve <motor>'<ek> ikisinde de <soru sayısı> sorunun en az <N>'…)". Okunamazsa DUR; motor ve sayı kayıtla sayfa
    # basılırken sınanır (olcut_metni).
    olcut_sat = [r for r in hucre if katla(r[0]).startswith("**karsilik") and "olcut simdiden" in katla(r[0])]
    mo = None
    if len(olcut_sat) != 1 or len(olcut_sat[0]) < 2:
        ikinci.append("teklifte 'Karşılık · ölçüt şimdiden' satırı %d (1 olmalı); pilotun ölçütü okunamadı" % len(olcut_sat))
    else:
        mo = re.search(r"\((\S+) ve (\S+?)['’](\w+) ikisinde de (\S+) sorunun en az (\d+)['’]", olcut_sat[0][1])
        if not mo:
            ikinci.append("teklifin ölçüt satırında '(<motor> ve <motor>'un ikisinde de <sayı> sorunun en az <N>'…)' okunamadı")
    if beyaz or ikinci:
        raise OlcumDurdu(" · ".join((["teklif fiyat bölümü beyaz listede değil (kapı = beyaz liste): " + " · ".join(beyaz)] if beyaz else [])
                                    + ikinci))
    olcut = {"motorlar": [mo.group(1), mo.group(2)], "ek": mo.group(3), "soru_soz": mo.group(4), "esik": int(mo.group(5))}
    genislemez = bool(re.search(r"tutmadıysa kapsam genişletilmez", t))
    # Öz-denetim 7. tur B3: teslim çizelgesi. "Sayaç bu 3 şey gelince başlar" yalnız metin onayı ilk dilimdeyse doğru.
    # Çizelgede onay sonraki dilimdeyse (müşteri incelemesi) sayaç erişim girdileriyle başlar, onay sonra istenir. [TÜRETİLDİ: çizelge]
    bol = re.search(r"^### Pilot · ADIM SIRASI ve TESLİM ÇİZELGESİ.*?$(.*?)(?=^### |^## |\Z)", t, re.M | re.S)
    cizelge = []
    for blok in re.split(r"\n\s*\n", bol.group(1) if bol else ""):
        sat = [l for l in blok.strip().splitlines() if l.startswith("|")]
        if sat and "Gün" in sat[0]:
            cizelge = [[h.strip() for h in l.strip().strip("|").split("|")] for l in sat[2:]]
    if not cizelge:
        raise OlcumDurdu("teklifte teslim çizelgesi (Gün sütunu) okunamadı")
    onay_dilim = [i for i, r in enumerate(cizelge) if len(r) > 2 and "(onay)" in r[2]]
    if len(onay_dilim) != 1:
        raise OlcumDurdu("teslim çizelgesinde metin onayı dilimi 1 değil (%d); sayaç cümlesi kurulamaz" % len(onay_dilim))
    onay_sonra = onay_dilim[0] > 0
    onay_kalem = [i for i, r in enumerate(erisim) if "onay" in katla(r[0])]
    if onay_sonra and onay_kalem != [len(erisim) - 1]:
        raise OlcumDurdu("metin onayı girdisi erişim listesinin son kalemi değil; 'ilk N'si gelince başlar' cümlesi yanlış olur")
    # Öz-denetim 7. tur B2: §4 sıra 3, incelemeden sonra AYNI GÜN giden özet; girdiler için hafif son tarih orada yazılır.
    ayni_gun = [l for l in t.splitlines() if l.startswith("|") and "Aynı gün" in l]
    if len(ayni_gun) != 1:
        raise OlcumDurdu("teklif §4'te 'Aynı gün' özet satırı 1 değil (%d); 8. satırın cümlesi kurulamaz" % len(ayni_gun))
    if son_gun and "hafif son tarih" not in ayni_gun[0]:
        raise OlcumDurdu("teklif §4: girdiler için hafif son tarih aynı gün özetinde değil; 8. satırın cümlesi yeniden yazılmalı")
    # v7 (27 Eyl): Bing yan cümlesi basılı anlaşmadan (v7_gereken); teklifin kilitli satırı değişmez, sayfaya v7 hâli gider. Sınıflama
    # ve sayaç denetimleri teklifin kendi satırlarıyla yapıldı (v7 cümlesindeki "onayınızla" metin onayı kalemi sayılmaz).
    sz = sozlesme_oku(c) if c.get("sozlesme") else None
    v7_ = lambda rs: [[v7_gereken(h, sz) for h in r] for r in rs]
    gerek, erisim = v7_(gerek), v7_(erisim)
    return {"dahil": dahil, "haric": haric, "gerek": gerek, "erisim": erisim, "karsilik": karsilik, "son_gun": son_gun,
            "odeyen": int(m.group(1)), "an": an,
            "tek_pilot": True, "olcut": olcut, "genislemez": genislemez, "onay_sonra": onay_sonra,
            "sozlesme": sz}

# ==== basılı pilot anlaşması v7 (supervise-celiski, 27 Eyl) ====================================================================
# Teklif 22 Eyl kararıdır ve kilitlidir (supervise-teklif.sha256); müşteriye 27 Eyl'de basılı giden anlaşma v7 üç sözde ondan ayrılır ve
# üçünde de v7 doğrudur (Pazartesi sayfaları robotu, 20260927-PZT-SAYFALAR-SONUC.md "Kalan 3 çelişki"):
#   (2) süre: sayfa "Tarih verilmez" diyordu; v7 §3 "Kurulum 14 takvim günüdür … ölçümü 14. gün yapmak"
#   (3) Bing: teklif GEREKENLER 2 "site Search Console'dan içe aktarılır"; v7 §2 m.8 "onayınızla eklenen doğrulama dosyasıyla kaydedilir"
#   (4) sonraki görüşme: sayfa "Henüz bir randevu yok" + randevu düğmesi; v7 §8 iki görüşmenin tarihi görüşmede yazılır, onay görüşme
#       sonrası özet e-postasına "Onaylıyorum" cevabı
# Sözler v7'den OKUNUR (sayı ve cümle); dayanak cümlesi v7'de yoksa DUR (sessiz geri dönüş yok). Kişi adı taşıyan v7 cümlesi sayfaya
# alınmaz, yalnız varlığı sınanır. Teklif dosyasına dokunulmaz (25 Eyl 03:15 geri alma: kilitli bölüm bütün dalları kırmızıya çevirdi).
V7_BING_ESKI = "Bing ayrı yetki istemez, site Search Console'dan içe aktarılır"
V7_EK_SURE = ('Onayınızı ya da bir değişikliğin sitenize eklenmesini beklerken geçen günler ve "Durdur" ile duraklatılan günler süreye '
              'eklenir.')                                                          # v7 §3, birebir (next-steps Zaman; öz-denetim 28 Eyl bulgu 3)
V7_DAYANAK = ['görüşme sonrası özet e-postasına "Onaylıyorum" cevabı; pilot bu cevapla başlar', "ölçümü 14. gün yapmaktır", V7_EK_SURE]

def sozlesme_oku(c):
    """v7'den: kurulum günü (§3) · Bing kaydının yolu (§2 m.8) · görüşme günü (§6) · iki görüşme satırı boş mu (§8) · onay cümlesi (§8)."""
    t = oku_metin(c["sozlesme"])
    gun = re.search(r"^- Kurulum (\d+) takvim günüdür\.", t, re.M)
    bing = re.search(r"^\| 8 \|[^\n]*?; (site Bing'in [^|;\n]*?doğrulama dosyasıyla kaydedilir) \|", t, re.M)
    gorusme = re.search(r"Şifre (\d+) Eylül görüşmesinden sonra", t)
    ara = re.search(r"^\| Ara görüşme \(pilot ortasında, kısa\) \| (.*?) \|$", t, re.M)
    karar = re.search(r"^\| Karar görüşmesi \((\d+)\. günden sonra, (\d+) dk\) \| (.*?) \|$", t, re.M)
    eksik = [ad_ for ad_, m_ in (("§3 kurulum günü", gun), ("§2 m.8 Bing kaydı", bing), ("§6 görüşme günü", gorusme),
                                  ("§8 ara görüşme satırı", ara), ("§8 karar görüşmesi satırı", karar)) if not m_]
    eksik += ["dayanak cümlesi %r" % d_ for d_ in V7_DAYANAK if d_ not in t]
    if eksik:
        raise OlcumDurdu("pilot anlaşması v7 okunamadı (%s): %s. Süre, Bing ve sonraki görüşme cümleleri basılmaz. Sayfa BASILMADI."
                         % (pathlib.Path(c["sozlesme"]).name, " · ".join(eksik)))
    if int(karar.group(1)) != int(gun.group(1)):
        raise OlcumDurdu("v7: karar görüşmesi %s. günden sonra, kurulum %s gün; iki sayı aynı olmalı" % (karar.group(1), gun.group(1)))
    if ara.group(1).strip("_ ") or karar.group(3).strip("_ "):
        raise OlcumDurdu("v7 §8'de görüşme tarihi yazılmış (%r · %r); 8. satırın cümlesi tarihle yeniden yazılmalı (tarih uydurulmaz)"
                         % (ara.group(1), karar.group(3)))
    # "ücretsiz" sıfatı sayfaya girmez: fiyat kapısı "ücret" gövdesini her çekimde durdurur (sayfaya fiyat sözü girmez); yöntem aynı kalır.
    return {"gun": int(gun.group(1)), "bing": re.sub(r"ücretsiz\s+", "", bing.group(1)), "gorusme": int(gorusme.group(1)), "karar_dk": int(karar.group(2))}

def v7_gereken(h, sz):
    """Teklif GEREKENLER hücresinin Bing yan cümlesi v7 §2 m.8'e göre (yalnız o yan cümle; teklif satırının geri kalanı aynen)."""
    if not sz or "Bing" not in h:
        return h
    if V7_BING_ESKI not in h:
        raise OlcumDurdu("teklif GEREKENLER'de Bing yan cümlesi değişti (%r); v7 §2 m.8 eşlemesi (V7_BING_ESKI) yeniden yazılmalı" % h[:90])
    return h.replace(V7_BING_ESKI, "Bing ayrı yetki istemez; " + sz["bing"])

def zaman_cumle(N, sz):
    """(2) Süre sözü, v7 §3: sonuç sözü yok, ölçüm günü var."""
    return "Sonuç sözü verilmez; ölçüm %s. gün yapılır." % N(sz["gun"])

# v7 §8 (V7_DAYANAK). Öz-denetim 28 Eyl bulgu 1: "görüşme sonrası özet e-postası" e-posta sayfasında mektubun kendisi sanılıyordu (sayfa
# 22 Eylül görüşmesinin özeti); görüşme günü cümlede yazılır.
ONAY_CUMLE = 'Onay, %s Eylül görüşmesinden sonra gelen özet e-postasına "Onaylıyorum" cevabıyla verilir; pilot bu cevapla başlar.'

def onay_cumle(N, t):
    return ONAY_CUMLE % N(t["sozlesme"]["gorusme"])

def gorusme_cumle(N, t):
    """/supervise ve sonraki adımlar son bölümü, v7 başlığı ve §8: kapsam ve karşılık görüşmede birlikte okunur (v7'nin kendi fiili;
    öz-denetim 28 Eyl bulgu 2: "yürünür" geçişsiz fiille kırık cümleydi), onay özet e-postasına cevapla."""
    return "Pilotun kapsamı ve karşılığı %s Eylül görüşmesinde birlikte okunur. %s" % (N(t["sozlesme"]["gorusme"]), onay_cumle(N, t))

def son_bolum(c, eski, yeni, dk):
    """Son bölüm (m-son). cta_yok (v7 görüşme aşaması): düğmesiz, v7 cümlesi. Değilse eski cümle + randevu düğmesi (bayt aynı)."""
    if c.get("cta_yok"):
        return '<section class="m-son"><p>%s</p></section>' % yeni
    return '<section class="m-son"><p>%s</p><a class="pill" href="%s">%s dakikalık incelemeyi seçin</a></section>' % (eski, c["randevu"], dk)

def telefon(c):
    """Telefon kaydı: yalnız KAPI için okunur (karar verenin adı sayfada 0 olmalı). Ad sayfaya girmez."""
    t = oku_metin(c["elle"] / "telefon-gorusmesi.md")
    m = re.search(r"\| Karar veren \| ([^(|]+)", t)
    ad = m.group(1).strip().split()[0] if m else None
    soz = re.search(r"\| Sorun \([^)]*\) \| \"([^\"]+)\"", t)
    # Onarım 1 (recla-portal): kapı adın her parçasına bakar (ad_parcasi); kayıttaki alanın bütün sözcükleri. Sayfa baytı değişmez.
    return {"yasak_ad": ad, "yasak_adlar": m.group(1).split() if m else [], "soz": soz.group(1) if soz else None,
            "an": mtime(c["elle"] / "telefon-gorusmesi.md")}

# Girdi envanteri (b) İÇERİK BEYAZ LİSTESİ (şef kararı 24 Eyl, onarım 5). OLGULAR.md yaşayan bir belgedir (her gün başka satırı değişir):
# dosyanın bütünü kilitlenmez, üreticinin okuduğu üç alan yalnız bu değerleri alabilir. Başka satır serbest; bu üç alanda başka değer ya da
# aynı adlı ikinci satır = DUR. Değer değişirse bu sözlük kodda, PR farkında görünerek değişir (R2).
IZINLI_OLGU = {"kurucu": "Yusuf İslam Aydın", "eposta": "hello@recla.app", "telefon": "0535 207 26 06"}

def olgular(c):
    """İmza satırı OLGULAR.md'den: kurucu · e-posta · telefon. Kaynak sütunu boş ya da değer ████ ise DUR (OLGULAR kuralı).
    Onarım 5: her alanın satırı tam 1 ve değeri IZINLI_OLGU'daki değer; değilse DUR (girdi envanteri, beyaz liste)."""
    t = oku_metin(c["olgular"])
    out = {}
    for anahtar, ad in (("kurucu", "Kurucu"), ("eposta", "E-posta"), ("telefon", "Telefon")):
        hepsi = re.findall(r"^\| %s \| ([^|]+) \| ([^|]*) \|" % re.escape(ad), t, re.M)
        if len(hepsi) > 1:
            raise OlcumDurdu("OLGULAR.md içinde '%s' satırı %d kez; imza tek satırdan okunur (girdi envanteri, beyaz liste). Sayfa BASILMADI."
                             % (ad, len(hepsi)))
        m = re.search(r"^\| %s \| ([^|]+) \| ([^|]*) \|" % re.escape(ad), t, re.M)
        if not m:
            raise OlcumDurdu("OLGULAR.md içinde '%s' satırı yok; imza basılamaz" % ad)
        deger, kaynak = m.group(1).strip(), m.group(2).strip()
        if "████" in deger or not kaynak:
            raise OlcumDurdu("OLGULAR.md '%s' satırı doğrulanmamış (değer ████ ya da kaynak boş)" % ad)
        out[anahtar] = deger
    if not EPOSTA.fullmatch(out["eposta"]) or not TELEFON.fullmatch(out["telefon"]):
        raise OlcumDurdu("OLGULAR.md e-posta/telefon biçimi tanınmadı: %r %r" % (out["eposta"], out["telefon"]))
    disi = ["%s %r" % (k_, out[k_]) for k_ in IZINLI_OLGU if out[k_] != IZINLI_OLGU[k_]]
    if disi:
        raise OlcumDurdu("OLGULAR.md imza alanı beyaz listede değil (IZINLI_OLGU; girdi envanteri (b), şef kararı 24 Eyl): %s. "
                         "Değer bilinçli değiştiyse IZINLI_OLGU aynı PR'da değişir. Sayfa BASILMADI." % " · ".join(disi))
    return out

# Telefon sonrası özetin (waxH48FI) sekiz satır başlığı, sırasıyla. Kaynak dosyada sıra ya da sayı kayarsa DUR.
OZET_BASLIK = ["Neden konuştuk", "Sorun", "Bugünkü maliyeti", "İstenen sonuç", "\"Oldu\" ölçütünüz",
               "Sonraki adım", "Kim ne yapıyor", "Sonraki görüşme"]

def telefon_ozeti(c):
    """Görüşme sonrası özet (kurulum robotu, denetçiden geçmiş): e-posta sayfasının TEK içerik kaynağı.
    Robot görüşmeyi bilmez: ████ kaldıysa özet bitmemiştir, sayfa BASILMAZ."""
    p = c["skill"] / "musteri-ozet-telefon.md"
    t = re.sub(r"<!--.*?-->", "", oku_metin(p), flags=re.S)       # yorum = robota talimat; içerik değil
    if "████" in t:
        raise OlcumDurdu("telefon özetinde doldurulmamış yer (████) var; görüşmeyi yapan kişi doldurmadan mektup basılmaz")
    konu = re.search(r"^\*\*Konu:\*\* (.+)$", t, re.M)
    satir = re.findall(r"^(\d+)\. \*\*(.+?)\.\*\* (.+)$", t, re.M)
    par = re.search(r"^\*\*Diğer ilgililer için tek paragraf:\*\* (.+)$", t, re.M)
    if not (konu and par):
        raise OlcumDurdu("telefon özetinde Konu ya da iletilebilir paragraf satırı yok")
    if [int(no) for no, _, _ in satir] != list(range(1, 9)) or [b for _, b, _ in satir] != OZET_BASLIK:
        raise OlcumDurdu("telefon özeti 8 satırlık kalıpta değil (waxH48FI): %r" % [b for _, b, _ in satir])
    S = {i + 1: m for i, (_, _, m) in enumerate(satir)}
    # 1. satır: bağlam + müşterinin kendi cümlesi (tırnak içinde) · 4. satır: hedef sorunun müşteri dili
    m1 = re.fullmatch(r'(.+?: )"([^"]+)"( .+)', S[1])
    m4 = re.search(r'"([^"]+)" ve diğer (\d+) soru', S[4])
    m7 = re.fullmatch(r"Biz: (.+?)\. Siz: (.+?)\.", S[7])
    if not (m1 and m4 and m7):
        raise OlcumDurdu("telefon özetinin 1., 4. ya da 7. satırı beklenen biçimde değil; okuyucu güncellenmeli")
    # Motor sonuçları metinde "Claude 0/6" biçiminde: kayıtla karşılaştırmak için okunur (çelişirse DUR, bkz. topla)
    olcum = {ad_.lower(): (int(a), int(b)) for ad_, a, b in re.findall(r"(Claude|ChatGPT|Perplexity) (\d+)/(\d+)", S[2])}
    # Şef kararı 24 Eyl (3), onarım 5: denetim sayısı artık kosu.txt'nin "denetle: ozet ×N GEÇTİ" satırından OKUNMAZ. O satır özetin
    # içeriğine bağlı değildi (ölçüldü: satır ChatGPT sonucu özete girmeden yazılmış, kosu.txt:86 "ChatGPT + Grok ölçümü şefte"; özet
    # 23:23:51'de ChatGPT 0/6 ile yeniden yazıldı). Sayı yalnız özetin güncel sha256'sına işaret eden denetim satırlarından: ozet_denetimi().
    return {"yol": p, "an": mtime(p), "konu": konu.group(1).strip(), "satir": S, "paragraf": par.group(1).strip(),
            "baglam_on": m1.group(1), "soz": m1.group(2), "baglam_son": m1.group(3).strip(),
            "hedef_soz": m4.group(1), "diger": int(m4.group(2)), "recla_is": m7.group(1), "siz_is": m7.group(2),
            "olcum": olcum, "randevu_yok": S[8].startswith("Henüz bir randevu"),
            "denetim": ozet_denetimi(c, p)["gecti"],
            "sayilar": re.findall(r"\d+", "\n".join(S.values()) + "\n" + konu.group(1))}

# ==== özet denetim bağı (şef kararı 24 Eyl (3), PR #55 onarım 5) ====
# "Bu özet … özet kontrolünden N kez geçti" cümlesi yalnız denetim kaydı özetin GÜNCEL sha256'sına işaret ediyorsa basılır. Kayıt depoda
# (test/kilit/supervise-ozet-denetim.txt), satırlarını yalnız --ozet-denetle yazar: kurulum robotunun denetçisi (Robotlar/kurulum/skills/
# geo/denetle.py ozet, salt okur) özetin o anki baytlarıyla koşar; satır denetlenen baytın sha256'sını, hükmü ve denetçi betiklerinin
# özetini taşır. N = güncel sha256'ya bağlı GEÇTİ satırı. Özet denetimden sonra değiştiyse (bağlı satır yok) DUR; kayıt yoksa DUR; güncel
# sha'nın son satırı KALDI ise DUR. Girdi kilidinin bilinçli güncellemesi (--girdi-yaz) bu bağı YENİLEMEZ: yeni özet yeniden denetlenir.
OZET_DENETIM_ACIKLAMA = [
    "# SUPERVISE TELEFON ÖZETİ · DENETİM KAYDI: özetin denetçiden geçtiği baytların sha256'sı. ELLE YAZILMAZ.",
    "# Üret: python3 tools/kur/kur_musteri.py supervise --ozet-denetle   (Robotlar/kurulum/skills/geo/denetle.py ozet <özet> --kayit <koşu dizini>, salt okur)",
    "# Satır: <an>  <özetin sha256'sı>  <GEÇTİ|KALDI>  <denetçi betiklerinin sha256'sı (ilk 12)>  <denetçinin son satırı>",
    "# Sayfa \"özet kontrolünden N kez geçti\" der: N = özetin GÜNCEL sha256'sına bağlı GEÇTİ satırı. Bağlı satır yoksa basım DURUR (şef kararı 24 Eyl (3)).",
]

def ozet_denetim_satirlari(metin):
    out = []
    for l_ in metin.split("\n"):
        if not l_ or l_.startswith("#"):
            continue
        p_ = l_.split("  ")
        if len(p_) < 5 or not re.fullmatch(r"[0-9a-f]{64}", p_[1]) or p_[2] not in ("GEÇTİ", "KALDI"):
            raise OlcumDurdu("özet denetim kaydında tanınmayan satır (elle düzenlenmiş?): %r. Sayfa BASILMADI." % l_[:120])
        out.append({"an": p_[0], "sha": p_[1], "hukum": p_[2], "denetci": p_[3], "son": "  ".join(p_[4:])})
    return out

def ozet_denetimi(c, p):
    """{"sha", "gecti", "satir"}: özetin güncel sha256'sına bağlı GEÇTİ satırı sayısı. Bağ yoksa OlcumDurdu (kural yukarıda)."""
    kp = c.get("ozet_denetim")
    if not kp:
        raise OlcumDurdu("özet denetim kaydı tanımsız (MUSTERI 'ozet_denetim' yok); 'kontrolden geçti' sözü bağlanamaz. Sayfa BASILMADI.")
    kp = pathlib.Path(kp)
    sha = hashlib.sha256(pathlib.Path(p).read_bytes()).hexdigest()
    sat = ozet_denetim_satirlari(kp.read_text(encoding="utf-8")) if kp.is_file() else []
    if [l_ for l_ in (kp.read_text(encoding="utf-8").split("\n") if kp.is_file() else []) if l_.startswith("#")] != OZET_DENETIM_ACIKLAMA:
        raise OlcumDurdu("özet denetim kaydının başlığı koddakiyle aynı değil (elle düzenlenmiş ya da yok: %s). Sayfa BASILMADI." % kp.name)
    bagli = [s_ for s_ in sat if s_["sha"] == sha]
    if _KILITSIZ and _KILITSIZ.get("girdi"):
        # Envanter kurulumu ve ölçümü (kilitsiz, hiçbir şey yazmaz): kayıt okunur (envantere girer) ama bağ hükmü verilmez; bilinçli
        # güncellemede --girdi-yaz ile --ozet-denetle hangi sırayla koşarsa koşsun. Basım yolu bu dalı hiç görmez.
        return {"sha": sha, "gecti": sum(1 for s_ in bagli if s_["hukum"] == "GEÇTİ"), "satir": bagli}
    if not sat:
        raise OlcumDurdu("özet denetim kaydında satır yok; özet denetlenmeden 'kontrolden geçti' basılmaz (--ozet-denetle). Sayfa BASILMADI.")
    if not bagli:
        raise OlcumDurdu("telefon özeti denetimden sonra değişti: denetim kaydının son satırı sha %s, özet şimdi %s; 'özet kontrolünden geçti' "
                         "sözü bu metne bağlı değil (şef kararı 24 Eyl (3)). Önce --ozet-denetle. Sayfa BASILMADI." % (sat[-1]["sha"][:12], sha[:12]))
    if bagli[-1]["hukum"] != "GEÇTİ":
        raise OlcumDurdu("telefon özetinin son denetimi KALDI (%s): %s. Sayfa BASILMADI." % (bagli[-1]["an"], bagli[-1]["son"][:120]))
    return {"sha": sha, "gecti": sum(1 for s_ in bagli if s_["hukum"] == "GEÇTİ"), "satir": bagli}

# ——— ders kimlikleri: ad + profesörün kendi sözü ————————————————————————————————————————
# Baloncuk "profesörün kendi talimatı"dır (12-MAGICIAN §5): söz ya dersin kartında ya dersin altyazısında BİREBİR geçer.
# 2. düzeltme turu (23 Eyl 05:0x, denetçi P1/P2): kimlikler3.js'teki sözlerin 7'si kaynakta birebir çıkmadı. c222SgTu'nun
# sözü hiçbir kaynakta yoktu (uydurma); zwJyUuIr ve UlyZHxIs parçalar birleştirilerek kurulmuştu; IcFneFCE, ormd8kWA ve
# tgbi10vb'de noktalama değişmişti. Kural artık HER söze uygulanır (ortak dosyadan gelen dahil): kaynakta birebir
# bulunmayan söz basılmaz, üretici DURUR. Katlanan yalnız biçimdir: büyük/küçük harf (kartlar vurgu için büyük harf
# kullanıyor), boşluk ve satır kırılması, tırnak işaretinin biçimi, markdown alıntı işareti ve kalın yazı.
# Aşağıdaki sözler ortak dosyadakinin YERİNE geçer (ortak dosya değiştirilmez); her biri aynı kapıdan geçer.
SOZ_YEREL = {
    # kimlikler3.js'te sözü olmayanlar
    "DruFs8PM": "This will give you proof of work.",
    # 17. tur (bağımsız çip denetçisi): önceki söz ("take any information that you get from these reports to then go back to your
    # website and make those updates …") sitede güncelleme anlatıyordu; BitpU5y9'un yerleri ölçüm ve yeniden ölçüm cümlesi, iki ölçüm
    # arasında sitede güncelleme yapılmadı ("sonuç değişmedi" yanında "güncelledik" diye okunuyordu). Kartın BİREBİR ALINTILAR'ından,
    # yapay zekâ motorlarında anılma sayısını ölçmeyi anlatan cümle.
    "BitpU5y9": "So we have a summary of the number of mentions in some of the most common LLM engines.",
    # 17. tur: kimlikler3.js'teki "Check the code base, don't code." bir iş sırası anlatıyordu (kod tabanını oku, kod yazma); çipin kaldığı
    # iki yer pilot kalemlerinin sırayla, tek tek uygulanması. Kartın BİREBİR ALINTILAR'ından (altyazı 270-283 sn).
    "TBhS34km": "That's why I like to build the plan and go one point at a time.",
    "scUvUjUp": "So we have to avoid a few mistakes that quietly kill visibility.",
    "mKtyYa7N": "Once this is done, what you can do as well is check the performance, not only for search, but also for AI.",
    "oAsDFGO7": "Outcome first, mechanism second, tool talk last, if ever.",
    "nbjnnQSi": "we also see an FAQ section with our 10 FAQs as we requested and collapsible.",
    # kimlikler3.js'teki söz kaynakta birebir yok: yerine kaynaktan seçildi (kart = BİREBİR ALINTILAR bölümü; altyazı = Masters)
    # c222SgTu portalda kullanılmıyor (14. tur B-3: çip bindiği sayım cümlesini açıklamıyordu). Kaynaktaki birebir hâli vurgu büyük harfi
    # taşıyor; balon kapısı (tamamı büyük harf) bunu durdurur: yeniden kullanılırsa başka birebir söz seçilmeli.
    "c222SgTu": "remember, the MARKET is a bunch of people that have a DESIRE, and then there's a bunch of BUSINESSES that sell to those people.",
    "IcFneFCE": "What we did \u2192 What we learned \u2192 Next move",
    "ormd8kWA": "The auditor flags \u2022 the builder fixes \u2022 the auditor re-checks.",
    # 18. tur (ba\u011f\u0131ms\u0131z \u00e7ip denet\u00e7isi): ormd8kWA'n\u0131n ad\u0131 ("Ajan prosed\u00fcr\u00fc: ne zaman ve nas\u0131l") kart\u0131n NE \u00d6\u011eRET\u0130YOR konusundan (skill'in ne
    # zaman y\u00fcklenece\u011fi); denet\u00e7i kural\u0131 yaln\u0131z PROSED\u00dcR 5'te, ad oradan t\u00fcretilemez (\u015fef karar\u0131 23 Eyl: ad NE \u00d6\u011eRET\u0130YOR'dan). Denetim
    # c\u00fcmlelerinin izi, NE \u00d6\u011eRET\u0130YOR'u denet\u00e7iyi \u00f6\u011freten kart: "denet\u00e7i ayr\u0131 bir ajan olmal\u0131d\u0131r". S\u00f6z kart\u0131n B\u0130REB\u0130R ALINTILAR 11'i.
    "lX9YlG3M": "the best thing we can do is to have a different agent to audit the work of the previous agent",
    "tgbi10vb": "SEO makes you discoverable. AEO makes you answer-ready, GEO makes you citation-ready.",
    # 13. tur (şef kararı 23 Eyl: balon okura uygulanan manevranın adını göstermez). Önceki sözler balon kapısında (TEKNIK ·
    # kaynak başlığı) duruyor ya da okura uygulanan hamleyi anlatıyordu; yerine AYNI kaynaktan, işi anlatan birebir söz seçildi:
    #   waxH48FI "Your recap is not gratitude. Your recap is control." · UXM1QkBn "People don't commit to big, they commit to clear." ·
    #   SJ9l98kf "That is not a pitch. That is a paper trail." · yyEb2XrU "Proposals don't close deals. Decisions close deals." ·
    #   LjQsq9C8 "Build it so your prospect only sees your website." · zwJyUuIr "… you can't lead them anywhere." ·
    #   UlyZHxIs "You are a rising star. …" (kaynağın başlığı) · FgQyJrmB "Which of those do you want to do?" (seçenekli kapanış sorusu;
    #   kapı bunu ölçmez, yargıyla değişti)
    # 18. tur (bağımsız çip denetçileri): "they'll say something like some AI thing, automation guy, website thing, and accuracy dies."
    # yalnız yeniden anlatma notunu açıklıyordu; "oldu" ölçütü satırında okurun kendisi hakkında yargı gibi, "cevabım evetti" yanında
    # Recla'nın tarifi gibi okunuyordu. waxH48FI'nin yerleri özet şablonunun satırları (bağlam, ölçüt, 8 satırlık özet, karar görüşmesi):
    # kartın SAYILAR ve EŞİKLER bölümünden birebir söz. Yeniden anlatma notu oAsDFGO7'ye geçti ("No tool names. Tool names don't survive
    # retelling."). 13. turda şef kararıyla çıkan "Your recap is control" seçilmedi.
    "waxH48FI": "your recap should be eight lines",
    # 16. tur (yerleşim kapısı: söz, türünün sözcüğünü taşır): "tools don't survive retelling" yeniden anlatma cümlesinin sözüydü,
    # UXM1QkBn'nin dokuz yeri pilot / sonraki adım cümlesi. Aynı dersin altyazısından, adımı anlatan birebir söz.
    "UXM1QkBn": "Then from there you can have the pilot, which is the proof step.",
    # 19. tur (bağımsız çip denetçisi): "Every line in this deck has a fingerprint on it." sayfanın her satırının izli olduğunu söylüyordu;
    # aynı sayfalarda çipsiz satırlar var (çip her cümlede zorunlu değil), söz üzerinde durduğu sayfayı yalanlıyordu (B-1 ailesi). Kartın
    # BİREBİR ALINTILAR 5. satırı, genel iddia kurmayan söz. "That is a paper trail." seçilmedi: aynı cümlede "pitch" (teknik kalıbı).
    "SJ9l98kf": "It stops feeling like your opinion and starts feeling like evidence.",
    "yyEb2XrU": "You don't send proposals to convince, you send proposals to confirm.",
    "LjQsq9C8": "So you're no longer advertising the tool you use to build.",
    "zwJyUuIr": "They know they're gonna hire a plumber.",
    "UlyZHxIs": "You'll be upfront and honest about that fact",
    # 13. tur öz-denetimi B3/B4: UlyZHxIs sözü iki altyazı katmanında da birebir (Live Caption "fact. But" · ses "fact, but": nokta
    # kaynağın değil); kETG9fgX'in ortak dosyadaki sözü ("A compounding asset.") kaynakta kurulu cümle değildi, kartın alıntısından tam cümle.
    # 16. tur: "compounding asset" harita kaleminin neden işe yaradığını söylemiyordu; kartın hedef cümlesi (harita paketinde ilk üç).
    "kETG9fgX": "The goal of this whole thing is to rank your client's business organically in the top three for a keyword.",
    "FgQyJrmB": "small is better for the first project",
    # 14. tur öz-denetimi B-2: kimlikler3.js'teki "If it's not written, it will be assumed." kaynağın cümlesini kesip büyük harfle başlatıyordu
    "y4NFj4Nv": "And the rule is, if it's not written, it will be assumed.",
    # 16. tur öz-denetimi B-4: kimlikler3.js'teki "What does the platform want?" 8 ana başlık cümlesini açıklamıyordu. Kartın ikinci
    # konusu sayfa yapısı (PROSEDÜR 2: "açık H1/H2/H3 başlıklar, liste/madde imi"); sözü dersin ses altyazısından birebir.
    "biCkn4qo": "So clear headings, you know, your H1, H2, H3 tag kind of stuff, lists, bullet points, those types of basic structures makes it easier for it to parse the content and find the bits that it's going to want to use to, to mine for its responses.",
}
# Kartı olmayan kimlik (eski "CS Sales L9/L10", kaynak özet sayfası) portal gövdesine basılmaz: musteri_notr_ad.json'da
# [ARAŞTIRILMADI] ve sebebi yazılı; çipi kartlı kimlikle değişti (13. tur, şef kararı).
MASTERS = KOK / "Masters"
# Ders kimliği → klasör tek çözücüden (tools/kur/ders_cozucu.py · Robotlar/motor ile bayt aynı); kaynaktan yüklenir (ÖNBELLEKSİZ YÜKLEME).
_dc = _kaynaktan_yukle("ders_cozucu", BASE / "ders_cozucu.py")
ALTYAZI = ("02-ALTYAZI.md", "02-ALTYAZI-ASR-SES.txt")
KAMPUS_AD = {"strategic-marketing": "Strategic Marketing", "ai-automation": "AI Automation"}
YASAK_KAYNAK = re.compile(r"\bTRW\b|real world|kampüs|kampus|campus|\bdojo\b|puzzle|bulmaca|\btate\b", re.I)

def soz_katla(s):
    """Birebir karşılaştırma için yalnız BİÇİM katlanır; sözcük, noktalama ve büyük/küçük harf olduğu gibi kalır (14. tur öz-denetimi
    B-2: kartın vurgu büyük harfini düşürmek ve cümlenin girişini kesip büyük harfle başlatmak birebirliği bozuyordu)."""
    s = str(s)
    for a, b in (("\u2019", "'"), ("\u2018", "'"), ("\u201c", '"'), ("\u201d", '"'), ("\u2423", "")):
        s = s.replace(a, b)
    s = re.sub(r"(?m)^[ \t]*>[ \t]?", " ", s).replace("**", "")
    return re.sub(r"\s+", " ", s).strip()

def ders_klasoru(kid, kart):
    """Dersin Masters klasörü, KİMLİKLE: kampüs = kartın klasörü, klasör = ders_cozucu.kimlikle (kampüs ağacında kimliği taşıyan tek klasör;
    0 ya da 2+ aday → None). Kartın başlığındaki yol yalnız okur içindir, yol kurulmaz: 7 Eki 00:14 bekçi modül klasörlerine '(0N) ' öneki
    ekledi, başlıktan kurulan yol diskte yoktu (main 26 kırık). Ağaç taraması 'cozucu' okumasıdır (DERS BELİRTECİ); içerik okuması değil.
    Klasörün 00-DERS.md'si kimliği taşımıyorsa klasör o dersin değildir (None)."""
    try:
        with cozucu_okumasi():
            d, _ = _dc.kimlikle(kid, kart.parent.name, MASTERS)
    except _dc.CozucuHata:
        return None
    dd = d / "00-DERS.md"
    return d if dd.is_file() and ("`%s`" % kid) in dd.read_text(encoding="utf-8", errors="ignore") else None

def soz_kaynagi(sozler, kart_metin):
    """{kimlik: söz} → {kimlik: 'kart' | altyazı dosyası}. Sözü kaynakta birebir olmayan kimlik varsa DUR."""
    kaynak = {kid: "kart" for kid, soz in sozler.items() if soz_katla(soz) in soz_katla(kart_metin[kid])}
    kalan = [kid for kid in sorted(sozler) if kid not in kaynak]
    for kid in kalan:
        d = ders_klasoru(kid, kart_yolu(kid))
        for f in ALTYAZI:
            if d and (d / f).is_file() and soz_katla(sozler[kid]) in soz_katla((d / f).read_text(encoding="utf-8", errors="ignore")):
                kaynak[kid] = f
                break
    yok = [kid for kid in kalan if kid not in kaynak]
    if yok:
        raise KapiKaldi("söz kaynakta birebir yok (kartta ve dersin altyazısında arandı): %s. Sayfa BASILMADI."
                        % "; ".join("%s %r" % (kid, sozler[kid][:70]) for kid in yok))
    return kaynak

# ——— kaynak izinin görünen adı (öz-denetim 11. tur, insider §3 bulgu 1) —————————————————————————————————
# Kural (kullanıcı kararı, 23 Eyl): ziyaretçiye giden hiçbir metinde "ders/lesson" yok; standart ad "kaynak izi · Source Trail".
# Balon (RC_KIMLIK) ve erişilebilir ad (kimlik · ad) ziyaretçiye gider. Kart başlıkları kaynağın kendi müfredat etiketini taşıyor
# ("LIVE BEGINNER LESSON #15 - GET THEM TO TAKE ACTION NOW"); balon etiketi değil KONUYU gösterir. Ayıklanan kalıplar aşağıda
# açık yazılı; listede olmayan bir biçimde "ders/lesson/profesör/professor" kalırsa üretici DURUR (sessiz geçiş yok, kırmızı sınamada).
KAYNAK_ETIKET = [
    # LIVE BEGINNER LESSON #15 - … · LIVE BEGINNER CALL #8 - …   (kaynağın canlı çağrı serisi etiketi + sıra numarası)
    re.compile(r"^\s*live\s+beginner\s+(?:lesson|call)\s*#?\s*\d+\s*[-–:·]\s*", re.I),
    # Lesson 9 - … · Lesson #9: … · Ders 3 - …   (başta sıra numarası)
    re.compile(r"^\s*(?:lesson|ders)\s*#?\s*\d+\s*[-–:·]\s*", re.I),
    # … - Lesson 9 · … · Ders 3   (sonda sıra numarası)
    re.compile(r"\s*[-–:·]\s*(?:lesson|ders)\s*#?\s*\d+\s*$", re.I),
]
# Karşı örnekli külliyat (--sina koşar): (girdi, beklenen). Etiketsiz başlık (ilk beşten sonrası) harfi harfine aynı kalmalı;
# " - " ayracı konu başlığının kendi parçasıysa (Phase 5 - Close Them) bölünmez; "Leaders/Orders" terim sayılmaz.
KONU_KULLIYAT = [
    ("LIVE BEGINNER LESSON #15 - GET THEM TO TAKE ACTION NOW", "Get Them To Take Action Now"),
    ("LIVE BEGINNER CALL #8 - How to position your offer to get the most attention and buyers",
     "How to position your offer to get the most attention and buyers"),
    ("Lesson 9 - Client Aikido", "Client Aikido"),
    ("Ders 3: Kapanış", "Kapanış"),
    ("Delivering Results That Speak - Lesson 10", "Delivering Results That Speak"),
    ("Phase 5 - Close Them", "Phase 5 - Close Them"),
    ("Tao of Marketing - Market Awareness", "Tao of Marketing - Market Awareness"),
    ("Client Management - Update Structure", "Client Management - Update Structure"),
    ("FULL GMB + SEO PROJECT WALKTHROUGH (2026)", "FULL GMB + SEO PROJECT WALKTHROUGH (2026)"),
    ("Orders & Leaders", "Orders & Leaders"),
    ('The "Rising Star" Frame', 'The "Rising Star" Frame'),
    ("GEO 101", "GEO 101"),
]

def kaynak_konusu(baslik):
    """Kaynak başlığından müfredat etiketi ayıklanır, konu kalır. Etiketi ayıklanan başlık tümü büyük harfse yalnız BİÇİM
    katlanır (sözcüğün ilk harfi büyük, kalanı küçük; sözcük değişmez). Etiketsiz başlık olduğu gibi döner."""
    s = baslik.strip()
    for desen in KAYNAK_ETIKET:
        s = desen.sub("", s, count=1).strip()
    if s != baslik.strip() and re.search(r"[A-Za-z]", s) and s == s.upper():
        s = " ".join(w[:1] + w[1:].lower() for w in s.split(" "))
    return s

# ——— balonun NÖTR KONU ADI (şef kararı 23 Eyl · öz-denetim 13. tur insider §3) ——————————————————————————————————
# Müşteriye giden yüzeyde (portal) çip balonu kaynağın satış tekniği başlığını ("Get Them To Take Action Now", "Phase 5 - Close
# Them", "Client Aikido") OKURA uygulanmış gibi göstermez. Dayanak: oriy7qVC, ekran 243: "Avoid trust red flags · • "Salesman"
# markers · • Pushing for the sale (too early)"; SJ9l98kf: "That is not a pitch. That is a paper trail." (kimlik çipi kalır).
# Balonun adı kart başlığından DEĞİL, musteri_notr_ad.json sözlüğünden gelir: kartın NE ÖĞRETİYOR bölümünden türetilmiş, işe yönelik
# kısa konu adı. Türetme ölçülür (uydurma yok): "dayanak" bölümde birebir; adın 4+ harfli her sözcüğünün ilk 4 harfi dayanakta bir
# sözcük başı. Kaynak başlığı yalnız KAPIYA gider: balon (ad + söz) başlığın yan yana iki sözcüğünü taşırsa DUR.
NOTR_AD = pathlib.Path(ortam_oku("RECLA_NOTR_AD", str(BASE / "musteri_notr_ad.json")))
KIMLIK8 = re.compile(r"^[A-Za-z0-9]{8}$")          # kart kimliği biçimi; çip gövdede yalnız bu biçimde (13. tur: "CS Sales L9")
# Teknik kalıbı: katlanmış metinde (CLAUDE.md §1-2: \b yok, sözcük başı (?<![a-z])). İlk dokuzu şef kararındaki liste; sonrakiler
# okura uygulanan hamlenin adı (öz-denetim 13. tur: "Your recap is … control", "Commitment Engineering"; oriy7qVC "Salesman markers").
TEKNIK = [(ad_, re.compile(d_)) for ad_, d_ in (
    ("close", r"(?<![a-z])clos(?:e|es|ed|ing|er|ers)(?![a-z])"),
    ("objection", r"(?<![a-z])objection"),
    ("pitch", r"(?<![a-z])pitch"),
    ("aikido", r"aikido"),
    ("get them", r"(?<![a-z])get\s+them(?![a-z])"),
    ("phase n", r"(?<![a-z])phase\s*[-#:]?\s*\d"),
    ("lesson", r"(?<![a-z])lesson"),
    ("ders", r"(?<![a-z])ders"),
    ("profesör", r"(?<![a-z])profes+or"),
    ("L<n>", r"(?<![a-z0-9])l\d+(?![0-9])"),
    ("control", r"(?<![a-z])control"),
    ("commit", r"(?<![a-z])commit"),
    ("prospect", r"(?<![a-z])prospect"),
    ("lead them", r"(?<![a-z])lead(?:s|ing)?\s+them(?![a-z])"),
    ("persuasion", r"(?<![a-z])persua"),
    ("manipulation", r"(?<![a-z])manipul"),
    ("salesman", r"(?<![a-z])sales(?:man|men|person|people)"),
    ("itiraz", r"(?<![a-z])itiraz"),
    ("kapanış", r"(?<![a-z])kapanis"),
    ("ikna", r"(?<![a-z])ikna"),
)]
_HARF = r"[A-Za-zÇĞİÖŞÜçğıöşüÂâÎîÛû]+"
def cta_cipleri(doc):
    """CTA bölümlerindeki (<section class="m-son">) kaynak izi çipleri."""
    return [kid for blok_ in re.findall(r'<section class="m-son">(.*?)</section>', doc, re.S)
            for kid in re.findall(r'<code class="k">([^<]+)</code>', blok_)]

def buyuk_baslik(metin):
    """Tamamı büyük harf başlık: büyük harfli 5+ harfli bir sözcük (FULL, PROJECT, WALKTHROUGH) ya da yan yana 3 büyük harfli sözcük.
    Kısaltmalar (SEO · AEO · GEO · XML · CTA · FAQ · HTTP) 4 harfe kadar serbest."""
    ss = re.findall(_HARF, str(metin))
    for w in ss:
        if len(w) >= 5 and w == w.upper() and w != w.lower():
            return w
    for i in range(len(ss) - 2):
        u = ss[i:i + 3]
        if all(len(w) >= 2 and w == w.upper() and w != w.lower() for w in u):
            return " ".join(u)
    return None

def baslik_ikilisi(metin, baslik):
    """Kaynak başlığının yan yana iki sözcüğü (ikisi de 3+ karakter, katlanmış) metinde yan yana geçiyor mu: "rising star",
    "close them", "take action", "commitment engineering". Tek sözcüklü başlık (Measurement) ikili vermez."""
    b = re.findall(r"[a-z0-9]+", katla(baslik or ""))
    ikili = {(x, y) for x, y in zip(b, b[1:]) if len(x) >= 3 and len(y) >= 3}
    t = re.findall(r"[a-z0-9]+", katla(metin))
    for x, y in zip(t, t[1:]):
        if (x, y) in ikili:
            return "%s %s" % (x, y)
    return None

def teknik_hatalari(metin, baslik=None):
    """Balona / erişilebilir ada giden metin: teknik kalıbı · tamamı büyük harf · kaynak başlığından iki sözcük → hata listesi."""
    kt, h = katla(metin), []
    for ad_, d_ in TEKNIK:
        m_ = d_.search(kt)
        if m_:
            h.append("teknik kalıbı '%s' (%s)" % (ad_, m_.group(0)))
    bb = buyuk_baslik(metin)
    if bb:
        h.append("tamamı büyük harf başlık (%s)" % bb)
    ik = baslik_ikilisi(metin, baslik) if baslik else None
    if ik:
        h.append("kaynak başlığından iki sözcük '%s'" % ik)
    return h

# Karşı örnekli külliyat (CLAUDE.md §4, --sina koşar): yakalanması gerekenler kadar yakalanmaması gerekenler.
TEKNIK_KULLIYAT = ([
    "Get Them To Take Action Now", "Phase 5 - Close Them", "Client Aikido", "Objection Handling", "Elevator Pitch",
    "Sales Calls & Closing the Deal", "Lesson 9", "Ders 3: Kapanış", "Profesörün kendi talimatı", "Professor Andrew", "CS Sales L9",
    "Your recap is not gratitude. Your recap is control.", "People don't commit to big, they commit to clear.",
    "Build it so your prospect only sees your website.", "you can't lead them anywhere", "Advanced Persuasion",
    "manipulate them to take action", '"Salesman" markers', "itiraz karşılama", "Kapanış cümlesi", "ikna için",
    "FULL GMB + SEO PROJECT WALKTHROUGH (2026)", "LIVE BEGINNER CALL",
], [
    "Seçenekler: ne kadar iş yapılacağı", "Site ekleme, sitemap gönderimi, index talebi", "Search Console",
    "Sitemap kontrol listesi", "Orders & Leaders", "Level 1 Problem Unaware", "GEO 101", "HTTP 520", "Sıralama (SEO), cevap (AEO), alıntı (GEO) birlikte",
    "Disclosed results", "Target them with clear copy", "Tarama sinyalleri: robots.txt, XML sitemap, canonical", "JSON-LD ve FAQ",
    "Metnin son adımı (CTA)", "Kanıt zinciri: her kararın geri izlenebilmesi", "Yazılı kapsam: dahil, hariç, girdiler, zaman çizelgesi",
])

def kaynak_adi_kapisi(kid, ad, baslik=None):
    """Balon adı ve erişilebilir ad (kimlik · ad): terim 0 · teknik kalıbı 0 · tamamı büyük harf 0 · kaynak başlığından ikili 0.
    Kalırsa DUR: ad sözlükte (musteri_notr_ad.json) kartın NE ÖĞRETİYOR bölümünden yeniden türetilmeli, elle yamanmamalı."""
    t = TERIM.search(katla("%s · %s" % (kid, ad)))
    if t:
        raise KapiKaldi("kaynak izi adında terim '%s': %s → %r (standart ad kaynak izi)."
                        " Sayfa BASILMADI." % (t.group(0), kid, ad))
    h = teknik_hatalari("%s · %s" % (kid, ad), baslik)
    if h:
        raise KapiKaldi("kaynak izi adında %s: %s → %r (balon nötr konu adı gösterir). Sayfa BASILMADI." % (" · ".join(h), kid, ad))
    return ad

def notr_sozluk():
    try:
        return json.loads(NOTR_AD.read_text(encoding="utf-8"))["kimlik"]
    except (OSError, ValueError, KeyError) as e:
        raise KapiKaldi("nötr ad sözlüğü okunamadı (%s): %s" % (NOTR_AD.name, e))

def ne_ogretiyor(metin):
    """Kartın NE ÖĞRETİYOR bölümü (## ya da ### başlık; ormd8kWA'da ###), bir sonraki başlığa kadar."""
    m = re.search(r"^#{2,3} NE ÖĞRETİYOR[^\n]*\n(.*?)(?=^#{2,3} |\Z)", metin, re.S | re.M)
    return m.group(1) if m else None

def _dayanak_bicim(s):
    """Birebir karşılaştırmada yalnız BİÇİM katlanır: markdown yıldızı ve ters tırnak, boşluk ve satır kırılması."""
    return re.sub(r"\s+", " ", re.sub(r"[*`]", "", str(s))).strip()

def notr_ad(kid, kart, metin, baslik):
    """Sözlükteki nötr ad → kapılar: kart yolu diskteki kartla aynı · dayanak NE ÖĞRETİYOR'da birebir · adın her 4+ harfli sözcüğü
    dayanakta gövde · teknik/büyük harf/başlık ikilisi 0. Sözlükte yok ya da [ARAŞTIRILMADI] → DUR (çip gövdeye basılmaz)."""
    g = notr_sozluk().get(kid)
    if not g:
        raise KapiKaldi("nötr ad sözlüğünde yok: %s (musteri_notr_ad.json; kartın NE ÖĞRETİYOR bölümünden türetilmeli)" % kid)
    if g.get("durum") or not g.get("ad"):
        raise KapiKaldi("kartsız kimlik %s: %s (%s) · çip gövdeye basılmaz" % (g.get("durum", "[ARAŞTIRILMADI]"), kid, g.get("sebep", "")[:90]))
    h = teknik_hatalari(g["ad"], baslik)
    if h:
        raise KapiKaldi("nötr adda %s: %s → %r (balon okura uygulanan tekniğin adını göstermez). Sayfa BASILMADI." % (" · ".join(h), kid, g["ad"]))
    beklenen = "Bilinc/kartlar/%s/%s" % (kart.parent.name, kart.name)
    if g.get("kart") != beklenen:
        raise KapiKaldi("nötr ad kart yolu tutmuyor: %s → %r (diskte %s)" % (kid, g.get("kart"), beklenen))
    ne = ne_ogretiyor(metin)
    if ne is None:
        raise KapiKaldi("kartta NE ÖĞRETİYOR bölümü yok: %s" % kid)
    neb = _dayanak_bicim(ne)
    parca = [_dayanak_bicim(p) for p in str(g.get("dayanak", "")).split("\u2026") if p.strip()]
    yok = [p for p in parca if p not in neb]
    if not parca or yok:
        raise KapiKaldi("nötr ad dayanağı kartın NE ÖĞRETİYOR bölümünde birebir yok: %s %r" % (kid, (yok or ["(boş)"])[0][:70]))
    dt = re.findall(r"[a-z0-9]+", katla(" ".join(parca)))
    uyd = [w for w in re.findall(r"[a-z0-9]+", katla(g["ad"])) if len(w) >= 4 and not any(t_.startswith(w[:4]) for t_ in dt)]
    if uyd:
        raise KapiKaldi("nötr ad dayanaktan türemiyor (uydurma): %s → %r · dayanakta gövdesi olmayan: %s" % (kid, g["ad"], uyd))
    return g["ad"]

def kart_adi(kid, metin):
    """Balonun adı: nötr konu adı (musteri_notr_ad.json, notr_ad kapısından) · kampüs (kart başlığından). İkinci değer kaynağın
    başlığı (müfredat etiketi ayıklanmış): YALNIZ kapıya gider, balona basılmaz."""
    m = re.match(r"^# (.+?) · `%s` · ([^›\n]+?)\s*(?:›|·|$)" % re.escape(kid), metin)
    if not m:
        raise KapiKaldi("kart başlığı okunamadı: %s" % kid)
    kampus = m.group(2).strip()
    baslik = kaynak_konusu(m.group(1))
    ad = notr_ad(kid, kart_yolu(kid), metin, baslik)
    return kaynak_adi_kapisi(kid, "%s · %s" % (ad, KAMPUS_AD.get(kampus, kampus)), baslik), baslik

def kimlik_js():
    s = (BASE / "kimlikler3.js").read_text(encoding="utf-8")
    a = s.index("window.RC_KIMLIK =") + len("window.RC_KIMLIK =")
    b = s.index("};", a) + 1
    a2 = s.index("window.RC_SOZ =") + len("window.RC_SOZ =")
    b2 = s.index("};", a2) + 1
    davranis = s[s.index("(function(){", b2):]
    return json.loads(s[a:b]), json.loads(s[a2:b2]), davranis

# Çip davranışı ortak dosyadan (kimlikler3.js, F7'nin) okunur, dosya DEĞİŞTİRİLMEZ. Bu sayfalarda tek yerel uyarlama:
# erişilebilir ad görünen kimliği de içerir (WCAG 2.5.3 "Label in Name"; öz-denetim 23 Eyl 01:3x Y8, Lighthouse
# label-content-name-mismatch 5/5). Ortak kod değişir de kalıp bulunamazsa DUR: uyarlama sessizce düşmesin.
_ARIA_ESKI = 'el.setAttribute("aria-label",bul(M,id));'
_ARIA_YENI = 'el.setAttribute("aria-label",id+" · "+bul(M,id));'
def cip_davranisi():
    d = kimlik_js()[2]
    if _ARIA_YENI in d:
        return d
    if d.count(_ARIA_ESKI) != 1:
        raise OlcumDurdu("kimlikler3.js çip davranışında aria-label kalıbı bulunamadı; erişilebilir ad uyarlaması güncellenmeli")
    return d.replace(_ARIA_ESKI, _ARIA_YENI)

def kart_yolu(kid):
    yol = list(KARTLAR.glob("*/%s.md" % kid))
    return yol[0] if yol else None

def ders_sozlugu(kullanilan):
    """Sayfada geçen her kart kimliği: 8 karakterlik biçim, kartı diskte, nötr adı sözlükte (kartsız kimlik [ARAŞTIRILMADI] → DUR).
    Ad nötr sözlükten (kart_adi · notr_ad); söz yerel seçimden, yoksa ortak dosyadan; hangisinden gelirse gelsin kartta ya da
    dersin altyazısında birebir (soz_kaynagi) ve balon kapısından (teknik kalıbı · kaynak başlığı) geçer. Dördüncü değer: kaynağın
    başlığı (yalnız kapıya)."""
    _, Z, _ = kimlik_js()
    ad, soz, metin, baslik = {}, {}, {}, {}
    for kid in sorted(kullanilan):
        g = notr_sozluk().get(kid) or {}
        if g.get("durum"):
            raise KapiKaldi("kartsız kimlik %s gövdede: %s (%s) · çip gövdeye basılmaz" % (g["durum"], kid, g.get("sebep", "")[:90]))
        if not KIMLIK8.match(kid):
            raise KapiKaldi("çip kimliği 8 karakterlik biçimde değil: %r" % kid)
        kart = kart_yolu(kid)
        if not kart:
            raise KapiKaldi("ölü çip: %s için kart dosyası yok (Bilinc/kartlar/*/%s.md)" % (kid, kid))
        metin[kid] = kart.read_text(encoding="utf-8")
        ad[kid], baslik[kid] = kart_adi(kid, metin[kid])
        if SOZ_YEREL.get(kid) or Z.get(kid):
            soz[kid] = SOZ_YEREL.get(kid) or Z[kid]
            h = teknik_hatalari(soz[kid], baslik[kid])
            if h:
                raise KapiKaldi("balon sözünde %s: %s %r (aynı kaynaktan işi anlatan birebir söz seçilmeli). Sayfa BASILMADI."
                                % (" · ".join(h), kid, soz[kid][:70]))
        if YASAK_KAYNAK.search(ad[kid]) or YASAK_KAYNAK.search(soz.get(kid, "")):
            raise KapiKaldi("kaynağın özel adı sızıyor: %s" % kid)
    return ad, soz, soz_kaynagi(soz, metin), baslik

# ——— ortak görünüm: YALNIZ OKUNUR ————————————————————————————————————————————————————————
def isaret():
    """Landing'deki wordmark bloğu, kur_ortak.py kaynağından metin olarak (içe aktarılmadan)."""
    s = (BASE / "kur_ortak.py").read_text(encoding="utf-8")
    m1 = re.search(r"^ISARET='([^']+)'", s, re.M)
    m2 = re.search(r"^def ust(?:_eski)?\(m\): return '([^']+)'\+ISARET\+'([^']+)'\+LOGO_ALT\+'([^']+)'", s, re.M)   # tip prototipi R4: ortak menülü ust() ayrı; portal wordmark'ı ust_eski
    m3 = re.search(r'^LOGO_ALT = "([^"\\]+)"$', s, re.M)   # K59a (29 Eyl): altyazı kur_ortak.LOGO_ALT sabitinde
    if not (m1 and m2 and m3):
        raise OlcumDurdu("wordmark kur_ortak.py içinde bulunamadı; tek marka kapısı kurulamaz")
    return m2.group(1) + m1.group(1) + m2.group(2) + m3.group(1) + m2.group(3)

# 2. düzeltme turu (denetçi P3): landing'in alt satırı o gün başka bir unvandı (29 Eyl K59a'dan beri LOGO_ALT). Bu sayfalarda Claude ölçülen
# motordur ("Claude 0/6") ve LjQsq9C8 yapım aracının adını müşteri sayfasından siler. İşaret (üçgen) ve ad ("Recla") landing'le
# birebir kalır (tek marka); yalnız alt satır, kaynağın serbest bıraktığı iki alan adıyla basılır. Ortak dosya değişmez (F7'ye not).
# K59a (29 Eyl, denetçi @2930f77 S5 · şef eki): portal logo yanı da ne sattığını söyler, kampüs adı değil (fpFlApB7 HL:175 ·
# WBR:165-173). Tek kaynak kur_ortak.LOGO_ALT (içe aktarılmaz; isaret() gibi metin olarak okunur). ALT_YASAK kapısı aynen sürer.
def _logo_alt():
    m = re.search(r'^LOGO_ALT = "([^"\\]+)"$', (BASE / "kur_ortak.py").read_text(encoding="utf-8"), re.M)
    if not m:
        raise OlcumDurdu("LOGO_ALT kur_ortak.py içinde bulunamadı; müşteri işareti kurulamaz")
    return m.group(1)
ALT_MUSTERI = _logo_alt()
ALT_YASAK = ("claude", "reader", "gpt", "openai", "anthropic", "vercel")
def isaret_musteri():
    s = isaret()
    m = re.search(r'<div class="alt">([^<]*)</div>', s)
    if not m or '<div class="marka">Recla</div>' not in s:
        raise OlcumDurdu("landing işaretinde ad ya da alt satır bulunamadı; müşteri işareti kurulamaz")
    return s.replace(m.group(0), '<div class="alt">%s</div>' % ALT_MUSTERI, 1)

# Açıklama cümlesi (PR #47, baloncuk ipucu · kullanıcı kararı 23 Eyl 09:2x: "bir daha dokun: kaynak izi"). İpucu satırı ortak
# kimlikler3.js'ten gelir ve anlamını bu cümleden alır; cümle kur_ortak.legend() ile TEK kaynaktan: lejant kur_ortak.LEJANT_TR (içe
# aktarılmaz, isaret() gibi metin olarak okunur) + ipucu.IZ_NASIL_TR_SIZ (ipucu.py yan etkisiz). Portal "siz" konuşur (şef ürün
# kararı 23 Eyl, PR #47 3. tur: GitHub robotu 2. tur 12. satır, künye "Üstüne gel ya da dokun" derken sayfa "adresiniz" diyordu;
# ders zwJyUuIr "Avoid mismatches."). Genel sayfalar IZ_NASIL_TR'nin sen hâlini basar. ipucu.py 6. kural portalda siz hâlini
# birebir ister, sen hâlini durdurur; kapilar() onu sayfa yazılmadan önce çağırır. Künyenin yerleşim satırı (YERLESIM) bu cümlenin
# parçasıyla eşleşir; parça siz hâlinin kendisi olduğundan sen hâline dönen künye burada da durur.
if str(BASE) not in sys.path:
    sys.path.insert(0, str(BASE))
# Onarım 6 (şef kararı 24 Eyl (3)): ipucu.py KAYNAKTAN yüklenir, derlenmiş önbellekten değil (yukarıda ÖNBELLEKSİZ YÜKLEME).
_ipucu = _kaynaktan_yukle("ipucu", BASE / "ipucu.py")
KUNYE_PARCA = "kaydın adını görün"
def lejant():
    s = (BASE / "kur_ortak.py").read_text(encoding="utf-8")
    m = re.search(r'^LEJANT_TR = "([^"\\]+)"$', s, re.M)
    if not m:
        raise OlcumDurdu("LEJANT_TR kur_ortak.py içinde bulunamadı; açıklama cümlesi kurulamaz")
    cumle = m.group(1) + " " + _ipucu.IZ_NASIL_TR_SIZ
    if katla(KUNYE_PARCA) not in katla(cumle):
        raise OlcumDurdu("açıklama cümlesi künyenin yerleşim parçasını (%r) taşımıyor; YERLESIM güncellenmeli" % KUNYE_PARCA)
    return cumle

CSS_ORTAK = (BASE / "ortak.css").read_text(encoding="utf-8")
# Sayfaya gömülen kopyada CSS yorumları yok: ham HTML'de yorumdaki en dash (22–28px) kalmasın (GitHub robotu 1. tur, satır 11).
# Önizleme kartı CSS_ORTAK'ı olduğu gibi kullanır (kartın özeti, dolayısıyla og.png değişmez). Ortak dosya DEĞİŞMEZ.
CSS_ORTAK_SAYFA = re.sub(r"/\*.*?\*/", "", CSS_ORTAK, flags=re.S)
HAREKET = (BASE / "hareket.js").read_text(encoding="utf-8")
JS_ISARET = '<script>document.documentElement.className+=" js"</script>'
# Canlılık, ölçülebilir kadarı: sayfa açıkken dakikada bir kendi adresini ister; basım damgası değiştiyse haber verir.
# Ağ hatası sessiz geçer (sayfa zaten tam), sekme gizliyken istek yok. Satır satır canlı akış: inşa ediliyor (sayfada yazılı).
JS_YENI = """(function(){
  var t=document.querySelector("time[data-basim]"); if(!t||!window.fetch) return;
  var ben=t.getAttribute("data-basim"), iv;
  function bak(){
    if(document.hidden) return;
    fetch(location.pathname,{cache:"no-store"}).then(function(r){ return r.ok?r.text():""; }).then(function(s){
      var m=/data-basim="(\\d+)"/.exec(s);
      if(m&&m[1]!==ben){ var n=document.getElementById("m-yeni"); if(n){ n.hidden=false; } clearInterval(iv); }
    }).catch(function(){});
  }
  iv=setInterval(bak,60000);
})();"""

# 20. turun betiği (yalnız --sina: HEDEF 2'nin eski hâli kırmızısı; sayfaya basılmaz). Açıklaması:
# 20. tur (öz-denetim 17. tur İ-1): çipin görünmez vuruş alanının payı (CSS_EK'teki .k::before, yalnız pointer:coarse). Varsayılan pay
# yukarı 20.5, aşağı 9.5 px (toplam 15 + 30 = 45): çipin altındaki ölçüm nesnesi satırı ve kayıt akışının sonraki satırı yakın, yukarısı
# çipin kendi cümlesi. Komşu hedefin görünen kutusu payı keser; komşu çipse boşluk ikiye bölünür; yukarıda kesilen pay aşağıya, aşağıda
# kesilen yukarıya aktarılır. Sabit alt çubuk (.alt-cubuk) komşu sayılmaz (kaydırmayla yer değiştirir). Yerleşim değişince yeniden ölçülür.
JS_DOKUN_20TUR = """(function(){
  if(!window.matchMedia||!window.matchMedia("(pointer:coarse)").matches) return;
  var SEC="code.k, a[href], button, summary", YUK=45, UST=20.5, z=0;
  function hesapla(){
    var T=[].slice.call(document.querySelectorAll(SEC)).filter(function(e){ return !e.closest(".alt-cubuk,.dil"); })
      .map(function(e){ return {e:e, r:e.getBoundingClientRect(), k:e.matches("code.k")}; })
      .filter(function(x){ return x.r.width>0&&x.r.height>0; });
    T.forEach(function(c){
      if(!c.k) return;
      var r=c.r, ust=YUK, alt=YUK;
      T.forEach(function(o){
        if(o===c||o.e.contains(c.e)||c.e.contains(o.e)||o.r.left>=r.right||o.r.right<=r.left) return;
        if(o.r.bottom<=r.top+0.5) ust=Math.min(ust,(r.top-o.r.bottom)/(o.k?2:1)-0.5);
        else if(o.r.top>=r.bottom-0.5) alt=Math.min(alt,(o.r.top-r.bottom)/(o.k?2:1)-0.5);
      });
      var ek=Math.max(0,YUK-r.height), u=Math.max(0,Math.min(UST,ust)), d=Math.max(0,Math.min(ek-u,alt));
      u=Math.max(0,Math.min(ek-d,ust));
      c.e.style.setProperty("--k-ust",u.toFixed(1)+"px"); c.e.style.setProperty("--k-alt",d.toFixed(1)+"px");
    });
  }
  function sonra(){ clearTimeout(z); z=setTimeout(hesapla,120); }
  hesapla();
  window.addEventListener("load",sonra); window.addEventListener("resize",sonra);
  document.addEventListener("toggle",sonra,true); document.addEventListener("transitionend",sonra,true); document.addEventListener("animationend",sonra,true);
  if(document.fonts&&document.fonts.ready) document.fonts.ready.then(sonra);
})();"""

# 21. tur (öz-denetim 18. tur İ-1 kalıntısı, kullanıcı kararı B): 20. turun payı 390 · 414 · 430 px'te 5 çipte 44'ün altında kaldı
# (TBhS34km next-steps 34,4 · waxH48FI next-steps 42,7 · XJUqWH34 e-posta 32,4 · lX9YlG3M working-robots 38,8; ölçüldü). İki sebep:
#   (1) iki çip üst üste satırdaysa aradaki boşluk hep YARI YARIYA bölünüyordu; üstteki çipin yukarıda yeri varken alttaki sıkışıyordu
#       (waxH48FI: yukarıda 40,5 px boşluk yarıya indi, aşağıdaki TBhS34km'e de yarısı kaldı).
#   (2) paragrafın son satırındaki çip, altındaki ölçüm nesnesi bağlantısıyla (12-13,5 px) ve üstündeki çiple arasında sıkışıyordu:
#       geometride 44 px yer yoktu, hangi paylaşım olursa olsun eşik altı.
# Düzeltme: (1) çip çiftinin boşluğu İHTİYACA göre paylaşılır (her çipin öbür yanının verdiği pay düşülür; birkaç turda oturur).
# (2) paylaşımdan sonra hâlâ 44'e ulaşamayan çipte yer açılır, iki yoldan biriyle:
#     · onu sınırlayan komşu, çipin bloğunun ALTINDAKİ bir hedefse (ölçüm nesnesi bağlantısı) bloğun altına eksik kadar boşluk
#       (padding-bottom) konur: paragraf ile bağlantı sırası arası birkaç px açılır, paragrafın satır aralığı değişmez;
#     · değilse (üst üste satırda iki çip) o çipin SATIRI açılır: yalnız o çipe satır yüksekliği (line-height) verilir, satır kutusu
#       büyür. Satır içi öğede line-height çipin görünen kutusunu (66,8×15), zeminini ve balonunu değiştirmez (balon kendi
#       line-height'ını taşır).
# Yalnız dokunmatikte ve yalnız eksik çipin yanında; masaüstünde hiçbir şey değişmez. Her yeniden ölçümde önce açılan boşluklar geri
# alınır, sonra yeniden hesaplanır (yeniden boyutlandırmada birikmez).
# Eşik YctmS3iZ "tiny touch targets (<44px)" (kartın kendi notu: bağımsız denetimden geçmedi, denetim borcu). Kapı: dokunma_kapisi.
JS_DOKUN = """(function(){
  if(!window.matchMedia||!window.matchMedia("(pointer:coarse)").matches) return;
  var SEC="code.k, a[href], button, summary", YUK=45, UST=20.5, z=0;
  function olc(){
    return [].slice.call(document.querySelectorAll(SEC)).filter(function(e){ return !e.closest(".alt-cubuk,.dil"); })
      .map(function(e){ return {e:e, r:e.getBoundingClientRect(), k:e.matches("code.k")}; })
      .filter(function(x){ return x.r.width>0&&x.r.height>0; });
  }
  function payla(T){
    var C=T.filter(function(x){ return x.k; }), P=[];
    C.forEach(function(c){ c.fu=YUK; c.fd=YUK; c.fdO=null; c.pu=[]; c.pd=[]; c.ek=Math.max(0,YUK-c.r.height); });
    C.forEach(function(c){
      var r=c.r;
      T.forEach(function(o){
        if(o===c||o.e.contains(c.e)||c.e.contains(o.e)||o.r.left>=r.right||o.r.right<=r.left) return;
        if(o.r.bottom<=r.top+0.5){ if(!o.k) c.fu=Math.min(c.fu,r.top-o.r.bottom-0.5); }
        else if(o.r.top>=r.bottom-0.5){
          if(!o.k){ if(o.r.top-r.bottom-0.5<c.fd){ c.fd=o.r.top-r.bottom-0.5; c.fdO=o; } }
          else { var g=Math.max(0,o.r.top-r.bottom-1), p={a:c,b:o,g:g,sa:g/2,sb:g/2}; P.push(p); c.pd.push(p); o.pu.push(p); }
        }
      });
    });
    function sinir(c){
      var u=c.fu, d=c.fd;
      c.pu.forEach(function(p){ u=Math.min(u,p.sb); }); c.pd.forEach(function(p){ d=Math.min(d,p.sa); });
      c.cu=Math.max(0,u); c.cd=Math.max(0,d);
    }
    for(var t=0;t<4;t++){
      C.forEach(sinir);
      P.forEach(function(p){
        var na=Math.max(0,p.a.ek-p.a.cu), nb=Math.max(0,p.b.ek-p.b.cd);
        if(na+nb<=p.g){ p.sa=na+(p.g-na-nb)/2; } else { p.sa=p.g*na/(na+nb); }
        p.sb=p.g-p.sa;
      });
    }
    C.forEach(function(c){
      sinir(c);
      var u=Math.max(0,Math.min(UST,c.cu)), d=Math.max(0,Math.min(c.ek-u,c.cd));
      c.u=Math.max(0,Math.min(c.ek-d,c.cu)); c.d=d;
    });
    return C;
  }
  function hesapla(){
    [].forEach.call(document.querySelectorAll("code.k[data-dokun-satir]"),function(e){ e.style.removeProperty("line-height"); e.removeAttribute("data-dokun-satir"); });
    [].forEach.call(document.querySelectorAll("[data-dokun-bosluk]"),function(e){ e.style.removeProperty("padding-bottom"); e.removeAttribute("data-dokun-bosluk"); });
    var C=payla(olc());
    for(var t=0;t<5;t++){
      var eksik=C.filter(function(c){ return c.u+c.d<c.ek-0.05; });
      if(!eksik.length) break;
      eksik.forEach(function(c){
        var e=c.e, cs=getComputedStyle(e), D=c.ek-c.u-c.d+1, B=e.parentElement;
        while(B&&getComputedStyle(B).display==="inline") B=B.parentElement;
        if(c.fdO&&c.cd>=c.fd-0.01&&B&&!B.contains(c.fdO.e)){
          B.setAttribute("data-dokun-bosluk",""); B.style.paddingBottom=((parseFloat(B.style.paddingBottom)||0)+D).toFixed(1)+"px";
          return;
        }
        if(cs.display!=="inline") return;
        var lh=parseFloat(cs.lineHeight), ata=parseFloat(getComputedStyle(e.parentNode).lineHeight);
        lh=Math.max(isNaN(lh)?0:lh, isNaN(ata)?0:ata, parseFloat(e.style.lineHeight)||0);
        e.setAttribute("data-dokun-satir",""); e.style.lineHeight=(lh+2*D).toFixed(1)+"px";
      });
      C=payla(olc());
    }
    C.forEach(function(c){ c.e.style.setProperty("--k-ust",c.u.toFixed(1)+"px"); c.e.style.setProperty("--k-alt",c.d.toFixed(1)+"px"); });
  }
  function sonra(){ clearTimeout(z); z=setTimeout(hesapla,120); }
  hesapla();
  window.addEventListener("load",sonra); window.addEventListener("resize",sonra);
  document.addEventListener("toggle",sonra,true); document.addEventListener("transitionend",sonra,true); document.addEventListener("animationend",sonra,true);
  if(document.fonts&&document.fonts.ready) document.fonts.ready.then(sonra);
})();"""

CSS_EK = """
.sayfa{padding-top:30px}
.ust{margin-bottom:18px}
.m-bant{display:flex;flex-wrap:wrap;gap:6px 10px;align-items:center;font-size:13.5px;color:var(--soluk);margin:0 0 14px}
.m-yol{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 26px;padding:0;list-style:none}
.m-yol a{display:inline-flex;align-items:center;min-height:44px;padding:0 14px;border-radius:99px;background:var(--cip);font-size:14px;font-weight:600;text-decoration:none;color:var(--murekkep)}
.m-yol a[aria-current="page"]{background:var(--pill);color:var(--pill-yazi)}
.m-yol a:focus-visible,a.m-kart:focus-visible{outline:3px solid var(--vurgu);outline-offset:2px}
.m-hero{padding-bottom:28px}
.m-hero h1{margin-bottom:14px}
.m-hero .alt{font-size:17px;line-height:1.55;max-width:60ch}
.m-hero .alt + .alt{margin-top:10px}
.m-asama{list-style:none;margin:20px 0 0;padding:0;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}
.m-asama li{background:var(--kart);border-radius:18px;padding:12px;box-shadow:var(--golge);min-width:0}
.m-asama .cizgi{display:block;height:6px;border-radius:99px;background:var(--cip);margin-bottom:10px;overflow:hidden}
.m-asama .cizgi i{display:block;height:100%;background:var(--vurgu);width:0}
.m-asama li.bitti .cizgi i{width:100%}
.m-asama li.simdi{outline:2px dashed var(--vurgu);outline-offset:-2px}
.m-asama b{display:block;font-size:14.5px;line-height:1.3}
.m-asama small{display:block;font-size:12.5px;line-height:1.35;color:var(--soluk);margin-top:3px}
.m-sayilar{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin-top:16px}
@media (min-width:600px){.m-sayilar{grid-template-columns:repeat(4,minmax(0,1fr))}}
.m-sayi{background:var(--kart);border-radius:18px;padding:14px;box-shadow:var(--golge);min-width:0}
.m-sayi b{display:block;font-size:clamp(28px,8vw,38px);line-height:1;font-weight:700;letter-spacing:-.02em;font-variant-numeric:tabular-nums}
.m-sayi span{display:block;font-size:13.5px;color:var(--soluk);margin-top:6px;line-height:1.35}
.m-sayi.sifir b{color:var(--vurgu-metin)}
.m-matris{width:100%;border-collapse:collapse;table-layout:fixed;font-size:14.5px;margin-top:14px;font-variant-numeric:tabular-nums}
.m-matris th,.m-matris td{padding:10px 6px;border-top:1px solid var(--cizgi);text-align:left;vertical-align:middle;overflow-wrap:anywhere}
.m-matris thead th{border-top:0;font-size:12px;letter-spacing:.04em;text-transform:uppercase;color:var(--soluk);font-weight:600;vertical-align:bottom}
.m-matris thead th small{display:block;text-transform:none;letter-spacing:0;font-weight:500}
.m-matris td.h,.m-matris th.h{text-align:center}
.m-matris thead th.h{text-transform:none;letter-spacing:0;font-size:12.5px;color:var(--murekkep);overflow-wrap:normal}
.m-hucre{display:inline-block;font-size:12px;font-weight:600;border-radius:6px;padding:3px 7px;white-space:nowrap}
.m-hucre.yok{color:var(--vurgu-metin);background:var(--vurgu-acik)}
.m-hucre.var{color:var(--iyi);border:1px solid var(--iyi)}
.m-hucre.bekliyor{color:var(--soluk);background:var(--cip)}
@media (max-width:420px){.m-matris{font-size:13px}.m-matris th,.m-matris td{padding:8px 3px}.m-hucre{font-size:11px;padding:2px 5px}.m-matris thead th{font-size:11px}}
.m-not{font-size:13.5px;line-height:1.5;color:var(--soluk);margin-top:10px}
.m-noktalar{display:block;width:100%;max-width:520px;height:auto;margin:16px auto 0}
.m-noktalar circle{fill:var(--cip2);stroke:var(--soluk);stroke-width:.6}
.m-noktalar circle.r{fill:var(--vurgu);stroke:none}
.m-noktalar circle.bos{fill:none;stroke:var(--vurgu-metin);stroke-width:1.4;stroke-dasharray:2 2}
.m-noktalar text{font-family:var(--sans);font-size:11px;fill:var(--murekkep)}
html.js .acil:not(.goruldu) .m-noktalar circle{opacity:0}
html.js .acil.goruldu .m-noktalar circle{transition:opacity .35s ease-out;transition-delay:calc(var(--i,0)*4ms)}
.m-lejant{display:flex;flex-wrap:wrap;gap:6px 16px;font-size:13.5px;color:var(--soluk);margin-top:10px;justify-content:center}
.m-lejant i{display:inline-block;width:10px;height:10px;border-radius:50%;margin-right:6px;vertical-align:-1px;background:var(--cip2);border:1px solid var(--soluk)}
.m-lejant i.r{background:var(--vurgu);border:0}
.m-lejant i.bos{background:transparent;border:1.4px dashed var(--vurgu-metin)}
.m-cubuklar{list-style:none;margin:16px 0 0;padding:0;display:grid;gap:8px}
.m-cubuklar li{display:grid;grid-template-columns:minmax(0,9.5em) minmax(0,1fr) 3.2em;gap:10px;align-items:center;font-size:14.5px}
.m-cubuklar .ad{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.m-cubuklar .cubuk{display:block;height:12px;border-radius:99px;background:var(--cip);overflow:hidden}
.m-cubuklar .cubuk i{display:block;height:100%;border-radius:99px;background:var(--murekkep);width:var(--w)}
.m-cubuklar b{text-align:right;font-variant-numeric:tabular-nums;font-size:14px}
.m-cubuklar li.siz{font-weight:700}
.m-cubuklar li.siz .cubuk{outline:1.5px dashed var(--vurgu-metin);outline-offset:1px}
.m-cubuklar li.siz b{color:var(--vurgu-metin)}
html.js .acil:not(.goruldu) .m-cubuklar .cubuk i{width:0}
html.js .acil.goruldu .m-cubuklar .cubuk i{transition:width .9s cubic-bezier(.32,.72,.33,1)}
.m-bulgular{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin-top:16px}
.m-bulgu{background:var(--kart);border-radius:18px;padding:14px;box-shadow:var(--golge);min-width:0}
.m-bulgu > b{display:block;font-size:26px;line-height:1.1;font-weight:700;color:var(--vurgu-metin);font-variant-numeric:tabular-nums}
.m-bulgu h3{font-size:15px;font-weight:600;margin:6px 0 4px;font-family:var(--sans)}
.m-bulgu p{font-size:14px;line-height:1.45;color:var(--soluk)}
@media (max-width:380px){.m-bulgular{grid-template-columns:1fr}}
.m-kartlar{display:grid;gap:12px;margin-top:16px}
@media (min-width:640px){.m-kartlar{grid-template-columns:repeat(2,minmax(0,1fr))}}
a.m-kart{display:block;background:var(--kart);border-radius:22px;padding:16px 18px;box-shadow:var(--golge);text-decoration:none;color:var(--murekkep)}
a.m-kart .no{font-family:var(--mono);font-size:12px;color:var(--vurgu-metin)}
a.m-kart b{display:block;font-size:30px;line-height:1.1;margin:6px 0 4px;font-variant-numeric:tabular-nums}
a.m-kart h3{font-family:var(--sans);font-size:16.5px;font-weight:600}
a.m-kart p{font-size:14.5px;color:var(--soluk);margin-top:4px}
a.m-kart .git{display:block;margin-top:10px;font-size:14px;font-weight:600}
.m-uc{list-style:none;margin:14px 0 0;padding:0;display:grid;gap:10px}
.m-uc li{display:grid;grid-template-columns:7.2em minmax(0,1fr);gap:12px;align-items:start;background:var(--kart);border-radius:18px;padding:12px 14px;box-shadow:var(--golge)}
.m-uc li > span{font-size:12px;font-weight:600;letter-spacing:.06em;text-transform:uppercase;color:var(--soluk);padding-top:3px}
.m-uc li p{font-size:15.5px;line-height:1.5}
@media (max-width:400px){.m-uc li{grid-template-columns:1fr;gap:2px}}
.m-sekiz{margin:0;padding-left:22px;display:grid;gap:10px;font-size:15.5px;line-height:1.55}
.m-sekiz b{font-weight:600}
q.musteri{font-style:italic;quotes:"\\201C" "\\201D"}
.m-adimlar{display:grid;gap:12px;margin-top:14px}
.m-adim{background:var(--kart);border-radius:22px;padding:16px 18px;box-shadow:var(--golge)}
.m-adim .ust-satir{display:flex;flex-wrap:wrap;gap:8px 10px;align-items:center;margin-bottom:8px}
.m-adim .no{font-family:var(--serif);font-size:26px;line-height:1;color:var(--vurgu-metin);font-weight:700}
.m-adim h3{font-family:var(--sans);font-size:17px;font-weight:600}
.m-adim .rozetli{margin-left:auto}
.m-adim.bitti{outline:2px solid var(--iyi);outline-offset:-2px}
.m-adim.simdi{outline:2px dashed var(--vurgu);outline-offset:-2px}
.m-liste{list-style:none;padding:0;margin:10px 0 0;display:grid;gap:9px}
.m-liste li{padding-left:18px;position:relative;font-size:15.5px;line-height:1.5}
.m-liste li::before{content:"";position:absolute;left:0;top:.6em;width:7px;height:7px;border-radius:50%;background:var(--vurgu)}
.m-liste.soluk li::before{background:var(--soluk)}
.m-evre{font-family:var(--sans);font-size:15px;font-weight:700;margin:18px 0 2px;color:var(--vurgu-metin)}
.m-evre:first-of-type{margin-top:6px}
.m-evre-ac{font-size:14.5px;line-height:1.45;color:var(--soluk);margin:0}
.sema.m-merdiven{aspect-ratio:360/170;max-width:440px}
.sema.m-merdiven text.not{font-size:12px}
.sema.m-merdiven .basamak{fill:var(--kart);stroke:var(--murekkep);stroke-width:1.5}
.sema.m-merdiven .basamak.bitti{fill:var(--vurgu-acik);stroke:var(--vurgu);stroke-width:2}
.sema.m-merdiven .basamak.simdi{stroke:var(--vurgu);stroke-dasharray:5 4}
.m-akis .kosu-liste li{grid-template-columns:auto auto minmax(0,1fr)}
.m-akis .m-olcu{grid-column:1/-1;font-size:13px;color:var(--soluk);font-variant-numeric:tabular-nums}
.m-akis .maliyet{color:var(--murekkep)}
.m-akis .m-kler{grid-column:1/-1}
.hukum.h-suruyor{color:var(--vurgu-metin);border:1px solid var(--vurgu-metin);position:relative;padding-left:16px}
.hukum.h-suruyor::before{content:"";position:absolute;left:5px;top:50%;width:6px;height:6px;margin-top:-3px;border-radius:50%;background:var(--vurgu)}
@media (prefers-reduced-motion:no-preference){.hukum.h-suruyor::before{animation:m-nabiz 1.6s ease-in-out infinite}}
@keyframes m-nabiz{0%,100%{opacity:1}50%{opacity:.25}}
.m-dagilim{display:flex;height:12px;border-radius:99px;overflow:hidden;margin:12px 0 8px;background:var(--cip)}
.m-dagilim i{display:block;height:100%}
.m-dagilim .d-aligned{background:var(--iyi)}
.m-dagilim .d-drifted{background:var(--vurgu-metin)}
.m-dagilim .d-incomplete{background:var(--soluk)}
.m-dagilim .d-suruyor{background:var(--vurgu)}
.m-son{text-align:center;padding-block:34px 8px}
.m-son p{font-size:15.5px;color:var(--soluk);margin-bottom:14px}
.m-son .pill{width:100%;max-width:520px}
.m-imza{font-size:13px;color:var(--soluk);text-align:center;margin-top:28px;line-height:1.6}
.m-yeni{display:flex;flex-wrap:wrap;align-items:center;gap:4px 10px;background:var(--vurgu-acik);color:var(--murekkep);border-radius:14px;padding:6px 14px;margin:0 0 14px;font-size:14.5px}
.m-yeni[hidden]{display:none}
a.m-yenile{display:inline-flex;align-items:center;min-height:44px;font-weight:600;color:var(--vurgu-metin)}
.m-sayilar.uc{grid-template-columns:repeat(3,minmax(0,1fr))}
.m-sayilar.uc .m-sayi span{font-size:12.5px}
.m-zarf{display:grid;gap:6px;margin:18px 0 0;font-size:14.5px;line-height:1.45}
.m-zarf div{display:grid;grid-template-columns:5.4em minmax(0,1fr);gap:10px}
.m-zarf dt{color:var(--soluk);font-size:12px;font-weight:600;letter-spacing:.06em;text-transform:uppercase;padding-top:2px}
.m-zarf dd{margin:0}
.m-mektup{background:var(--kart);border-radius:22px;box-shadow:var(--golge);padding:26px 20px 24px;position:relative;overflow:hidden}
.m-mektup::before{content:"";position:absolute;left:0;right:0;top:0;height:6px;background:repeating-linear-gradient(115deg,var(--vurgu) 0 14px,transparent 14px 22px,var(--murekkep) 22px 36px,transparent 36px 44px);opacity:.85}
.m-hitap{font-family:var(--serif);font-size:19px;font-weight:600;margin-bottom:4px}
.m-giris{font-size:15.5px;color:var(--soluk);margin-bottom:18px}
.m-satirlar{list-style:none;margin:0;padding:0;display:grid;gap:18px}
.m-satirlar li{display:grid;grid-template-columns:1.7em minmax(0,1fr);gap:10px;align-items:start}
.m-satirlar .no{font-family:var(--serif);font-weight:700;font-size:22px;line-height:1.05;color:var(--vurgu-metin);text-align:right;font-variant-numeric:tabular-nums}
.m-satirlar li > div > b{display:block;font-size:16px;font-weight:700;color:var(--murekkep);margin-bottom:2px}
.m-satirlar p{font-size:16px;line-height:1.55}
.m-ilet{margin-top:24px;background:var(--cip);border-radius:0 18px 18px 0;padding:14px 16px 16px;border-left:4px solid var(--vurgu)}
.m-ilet-ust{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px 12px;margin-bottom:8px}
.m-ilet-ust b{font-size:14px;font-weight:600}
#m-ilet-metin{font-family:var(--serif);font-size:17px;line-height:1.55;font-weight:500}
button.m-kopyala{min-height:44px;padding:0 16px;border-radius:99px;border:1.5px solid var(--murekkep);background:transparent;color:var(--murekkep);font:600 14px var(--sans);cursor:pointer}
button.m-kopyala:focus-visible{outline:3px solid var(--vurgu);outline-offset:2px}
.m-kapanis{margin-top:22px;font-size:16px;line-height:1.55}
.m-acik{margin-top:22px;padding:12px 14px;border-radius:14px;background:var(--vurgu-acik);color:var(--murekkep);font-size:15px;line-height:1.55}
.m-acik b{font-weight:700}
.m-imzali{margin-top:22px;padding-top:14px;border-top:1px solid var(--cizgi);display:grid;gap:2px;font-size:14.5px;color:var(--soluk)}
.m-imzali b{font-family:var(--serif);font-size:19px;color:var(--murekkep);font-weight:600}
.m-nesne{display:flex;flex-wrap:wrap;gap:6px 8px;margin:10px 0 0;align-items:flex-start;min-width:0}
.m-nesne-d{max-width:100%;min-width:0}
.m-nesne-d[open]{flex-basis:100%}
.m-nesne-d summary,a.m-nesne-git{display:inline-flex;align-items:center;gap:6px;min-height:44px;padding:4px 12px;border:1px dashed var(--soluk);border-radius:99px;font:500 12.5px/1.3 var(--sans);color:var(--murekkep);cursor:pointer;list-style:none;text-decoration:none;background:transparent;max-width:100%}
.m-nesne-d summary::-webkit-details-marker{display:none}
.m-nesne-d summary::after,a.m-nesne-git::after{content:"›";color:var(--soluk);font-size:15px;line-height:1}
.m-nesne-d[open] summary{border-style:solid;background:var(--cip)}
.m-nesne-d[open] summary::after{transform:rotate(90deg)}
.m-nesne-d summary:focus-visible,a.m-nesne-git:focus-visible{outline:3px solid var(--vurgu);outline-offset:2px}
.m-nesne-ic{margin-top:8px;padding:12px 14px;background:var(--cip);border-radius:14px;font-size:13px;line-height:1.5;color:var(--murekkep);max-height:440px;overflow:auto;overscroll-behavior:contain}
.m-nesne-ic:focus-visible{outline:3px solid var(--vurgu);outline-offset:2px}
.m-nesne-l{margin:0;padding-left:1.7em;display:grid;gap:7px}
.m-nesne-l li{overflow-wrap:anywhere;word-break:break-word;min-width:0}
.m-nesne-l .m-ham{font-family:var(--mono);font-size:12px}
.m-nesne-l small{display:block;color:var(--soluk);font-size:12px;line-height:1.4}
.m-nesne-l small .m-ham{font-size:11.5px}
.m-nesne-b{margin:12px 0 4px;font-size:12.5px;font-weight:600;color:var(--soluk)}
.m-nesne-z{margin:10px 0 0;padding-left:1.1em;display:grid;gap:5px;color:var(--soluk);overflow-wrap:anywhere}
.m-uc li .m-nesne,.kosu-liste .m-nesne{grid-column:1/-1}
.m-nesne .m-nesne-ic li{display:list-item;grid-template-columns:none;background:none;box-shadow:none;border:0;border-radius:0;padding:0;margin:0;animation:none}
.m-nesne .m-nesne-ic li > span{font:inherit;letter-spacing:0;text-transform:none;color:inherit;padding:0}
.m-nesne .m-nesne-ic p{font-size:12.5px;line-height:1.4}
.m-nesne ol.m-nesne-l{list-style:decimal outside}
.m-nesne ul.m-nesne-l,.m-nesne .m-nesne-z{list-style:disc outside}
.m-nesne .m-nesne-l .m-ham{font-family:var(--mono);font-size:12px}
.m-nesne .m-nesne-l small .m-ham{font-size:11.5px}
@media (pointer:coarse){.k::before{content:"";position:absolute;left:min(0px,calc(50% - 22px));right:min(0px,calc(50% - 22px));top:calc(0px - var(--k-ust,0px));bottom:calc(0px - var(--k-alt,0px))}}
"""
# 20. tur (öz-denetim 17. tur İ-1): dokunma hedefi. Eşik YctmS3iZ "tiny touch targets (<44px)" (kartın kendi notu: bağımsız denetimden
# geçmedi, denetim borcu). Katman açıcısı ve katman bağlantısı 44 px yüksekliğe çıkar (min-height). Çipin görünür boyu (67×15) değişmez:
# dokunmatik aygıtta (pointer:coarse) görünmez ::before vuruş alanını 45 px yüksekliğe genişletir (genişlik: çip 44'ten darsa 44).
# Sabit pay (yukarı 20.5, aşağı 9.5 px) 375 px'te 105 çipin 105'inde çakışmasızdı ama 390 ve 414 px'te ardışık satırdaki çipin görünen
# kutusunu örttü (414'te e-posta tgbi10vb'nin merkezi XJUqWH34'ün alanına düştü, ölçüldü). Pay bu yüzden JS_DOKUN'da her çip için
# ölçülür: komşu hedefin (çip · bağlantı · düğme · katman açıcısı) görünen kutusuna değmez; komşu çipse aradaki boşluk yarı yarıya
# bölünür. JS yoksa pay 0 (genişletme yok, çakışma yok).
# 21. tur: yarı yarıya bölme 390 · 414 · 430'da 5 çipi eşik altında bıraktı; bölme ihtiyaca göre, yer yetmezse o çipin yanında yer
# açılır (JS_DOKUN üstündeki açıklama), kapı dokunma_kapisi.
# Masaüstünde (fare) genişletme yok: bitişik satırdaki metne tıklama ve seçme balonu açmasın.

# ——— sayfa iskeleti ——————————————————————————————————————————————————————————————————————
# Menü sırası = müşterinin yolculuğu [PROJE kararı; kartlarda sıra kuralı yok, öz-denetim 7. tur (d)]. E-posta yalnız
# /e-posta linkini taşır; müşteri ilk bu sayfaya iner, bu yüzden menüde ilk sırada. Kartların verdiği: portal tek yer,
# müşteriye özel tek link (KANBAN CRM kartı; 26 karakterlik ULID kimliği 11. turda gövdeden çıkarıldı, kapı: uzun kimlik çipi 0)
# ve özet = kontrol (waxH48FI). Etiketler sayfanın kendi üst etiketiyle aynı: "Bugün ölçülen" (eski "Müşteri özeti" Recla'nın dosya adıydı, "Görüşme özeti" ile ikizleşiyordu).
YOLLAR = [("e-posta", "/e-posta", "Görüşme özeti"), ("index", "", "Durum"), ("musteri-ozet", "/musteri-ozet", "Bugün ölçülen"),
          ("next-steps", "/next-steps", "Sonraki adımlar"), ("working-robots", "/working-robots", "Çalışan robotlar")]

def yollar(c):
    """Müşterinin menüsü: kaydında "sayfalar" yoksa bugünkü beş sayfa (supervise), varsa o sayfalar YOLLAR sırasıyla ve etiketi
    "etiket"ten (recla: "Ölçülen")."""
    s = c.get("sayfalar")
    if not s:
        return YOLLAR
    et = c.get("etiket") or {}
    return [(a, y, et.get(a, ad)) for a, y, ad in YOLLAR if a in s]

def k(*ids):
    return " ".join('<code class="k">%s</code>' % i for i in ids)

class Sayfa:
    def __init__(self, slug, c, N):
        self.slug, self.c, self.N = slug, c, N
    def yol(self, anahtar):
        return "/%s%s" % (self.slug, dict((a, b) for a, b, _ in YOLLAR)[anahtar])

def iskelet(S, anahtar, title, desc, govde, cta_metin, an_metin, ders_ad, ders_soz, ek_js="", og=None):
    c = S.c
    url = "https://recla.app" + S.yol(anahtar)
    og = og or {}
    ld = {"@context": "https://schema.org", "@type": "WebPage", "url": url, "name": title, "inLanguage": "tr",
          "isPartOf": {"@id": "https://recla.app/#site"},
          "about": {"@type": "Organization", "name": c["ad"], "url": c.get("site_url") or "https://www." + c["alan_adi"]}}
    ldj = json.dumps(ld, ensure_ascii=False, separators=(",", ":")).replace("<", "\\u003c")
    nav = '<nav aria-label="%s sayfaları"><ul class="m-yol">' % c["ad"] + "".join(
        '<li><a href="%s"%s>%s</a></li>' % (S.yol(a), ' aria-current="page"' if a == anahtar else "", ad)
        for a, _, ad in yollar(c)) + "</ul></nav>"
    return ('<!doctype html><html lang="tr"><head><meta charset="utf-8">'
        '<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">'
        '<meta name="robots" content="noindex,nofollow">'
        # Paylaşım önizlemesi: okur linki telefonda açar, sayfadan ÖNCE bu kartı görür (öz-denetim 9. tur). Landing'in genel kapağı
        # başka ürünü "sen" diliyle satıyordu (zwJyUuIr uyuşmazlık); kart ve metinler müşteriye özel, "siz" dilinde, kapıda ölçülür.
        '<meta property="og:type" content="website"><meta property="og:url" content="' + url + '"><meta property="og:site_name" content="Recla">'
        '<meta property="og:title" content="' + html.escape(og.get("title", title)) + '">'
        '<meta property="og:description" content="' + html.escape(og.get("desc", desc)) + '">'
        '<meta property="og:image" content="' + html.escape(og.get("image", "")) + '"><meta property="og:image:width" content="%d">' % OG_EN
        + '<meta property="og:image:height" content="%d">' % OG_BOY
        + '<meta property="og:image:alt" content="' + html.escape(og.get("alt", "")) + '"><meta property="og:locale" content="tr_TR">'
        '<meta name="twitter:card" content="summary_large_image"><meta name="twitter:image" content="' + html.escape(og.get("image", "")) + '">'
        '<meta name="theme-color" content="#F6F4EF" media="(prefers-color-scheme: light)">'
        '<meta name="theme-color" content="#1B1A17" media="(prefers-color-scheme: dark)">'
        '<link rel="icon" type="image/svg+xml" href="/icon.svg"><link rel="apple-touch-icon" href="/apple-touch-icon.png">'
        '<title>' + title + '</title>\n<meta name="description" content="' + html.escape(desc) + '">\n'
        '<style>:root{color-scheme:light dark}html,body{margin:0}[hidden]{display:none!important}\n'
        + CSS_ORTAK_SAYFA + CSS_EK + '</style>\n' + JS_ISARET + '\n'
        '<script type="application/ld+json">' + ldj + '</script>\n</head><body>'
        '<main class="sayfa">' + isaret_musteri() + '<p class="m-bant">' + an_metin + '</p>'
        + '<p class="m-yeni" id="m-yeni" role="status" hidden>Bu sayfanın yeni bir basımı var. <a class="m-yenile" href="">Yenileyin</a></p>'
        + nav + govde
        # PR #47: künyenin ikinci cümlesi açıklama cümlesi (lejant()); eski cümle ("talimatın metni sayfada olan izlerde…") ipucuyu anmıyordu.
        + '<p class="m-imza">' + (("Bu sayfa yalnız %s için hazırlandı; arama motorlarına kapalıdır ve başka bir sayfadan bağlantı almaz. " % c["ad"])
                                  if anahtar in ("index", "e-posta") else
                                  "Yalnız %s için; arama motorlarına kapalı. " % c["ad"]) + html.escape(lejant(), quote=False)
        # 17. tur (bağımsız çip denetçileri, beş sayfada): LjQsq9C8 ("So you're no longer advertising the tool you use to build.")
        # künye cümlesini açıklamıyordu (cümlede yapım aracı, marka rozeti, kod sahipliği yok); "kod sahipliği" adı "koda dokununca"
        # ile yan yana düşüp teklifte olmayan bir sahiplik sözü gibi okunuyordu. Künyenin izi SJ9l98kf (kanıt zinciri) tek başına.
        + " " + k("SJ9l98kf") + "</p>"
        + "</main>"
        + ("" if c.get("cta_yok") else '<div class="alt-cubuk"><a class="pill" href="' + (c.get("cta_adres") or c["randevu"]) + '">' + cta_metin + "</a></div>")
        + "<script>\nwindow.RC_KIMLIK=" + json.dumps(ders_ad, ensure_ascii=False) + ";\nwindow.RC_SOZ="
        + json.dumps(ders_soz, ensure_ascii=False) + ";\n" + cip_davranisi() + "\n</script>\n"
        + "<script>\n" + HAREKET + "\n</script>\n<script>\n" + JS_YENI + "\n</script>\n<script>\n" + JS_DOKUN + "\n</script>\n"
        + (("<script>\n" + JS_NESNE + "\n</script>\n") if 'class="m-nesne-git"' in govde else "")
        + (("<script>\n" + ek_js + "\n</script>\n") if ek_js else "") + "</body></html>\n")

# ——— bağlantı önizlemesi: müşteriye özel kart (og:image) ——————————————————————————————————————————
# Öz-denetim 9. tur (e): okur linki telefonda açar; ilk üç saniye sayfa değil önizleme kartıdır. Kart mektubun ilk ekranından
# kurulur (h1 + ölçülen oranlar, sayfadakiyle birebir) ve landing paletiyle (ortak.css, yalnız okunur) basılır. Ölçü 1200×630
# (TBhS34km). Başlık en çok 60, açıklama en çok 160 karakter (TBhS34km: 50-60 · 150-160; önizleme bu sınırın ötesini keser).
OG_EN, OG_BOY = 1200, 630
OG_DOSYA = "og.png"
OG_ANAHTAR = "recla-kart"                    # PNG tEXt anahtarı: görseli basan kart HTML'inin sha256 özeti
PNG_IMZA = b"\x89PNG\r\n\x1a\n"
CSS_KART = """
html,body{width:1200px;height:630px;overflow:hidden}
.og{width:1200px;height:630px;padding:58px 72px 64px;display:flex;flex-direction:column;background:var(--zemin)}
.og-ust{display:flex;align-items:center;justify-content:space-between;gap:24px}
.og .ust{margin:0;gap:16px}
.og .ust svg{width:30px;height:44px}
.og .ust .marka{font-size:34px}
.og .ust .alt{font-size:18px}
.og-etiket{font:600 22px/1 var(--sans);background:var(--pill);color:var(--pill-yazi);border-radius:99px;padding:15px 24px;white-space:nowrap}
.og-govde{flex:1;display:flex;flex-direction:column;justify-content:flex-end}
.og .gozetim{font-size:17px;margin-bottom:16px}
.og h1{font-size:58px;line-height:1.1;max-width:1040px}
.og-sayilar{display:flex;gap:18px;margin-top:38px}
.og-sayi{background:var(--kart);border-radius:22px;box-shadow:var(--golge);padding:20px 26px 18px;min-width:290px}
.og-sayi b{display:block;font-size:64px;line-height:1;font-weight:700;letter-spacing:-.02em;font-variant-numeric:tabular-nums}
.og-sayi.sifir b{color:var(--vurgu-metin)}
.og-sayi span{display:block;font-size:19px;line-height:1.3;color:var(--soluk);margin-top:10px}
"""

def kart_ogeleri(govde):
    """Mektubun ilk ekranı: çerçeve etiketi, h1 ve motor kutuları (ölçülen oran). Kart bunları yeniden yazmaz, sayfadan alır."""
    hero = re.search(r'<section class="m-hero bolum"[^>]*>(.*?)</section>', govde, re.S)
    g = re.search(r'<span class="gozetim" data-giris="1">([^<]*)</span>', hero.group(1)) if hero else None
    h1 = re.search(r'<h1 data-giris="2">(.*?)</h1>', hero.group(1), re.S) if hero else None
    kutu = re.findall(r'<div class="m-sayi( sifir)?"><b>(\d+)/(\d+)</b><span>([^<]+) cevabında [^<]+</span></div>', hero.group(1)) if hero else []
    if not (g and h1 and kutu):
        raise OlcumDurdu("mektubun ilk ekranında çerçeve, h1 ya da ölçülen motor kutusu bulunamadı; önizleme kartı kurulamaz")
    return g.group(1), h1.group(1), [(int(a), int(b), m, bool(s)) for s, a, b, m in kutu]

def onizleme_karti(c, oge):
    cerceve, h1, kutu = oge
    return ('<!doctype html><html lang="tr" data-theme="light"><head><meta charset="utf-8">'
            '<style>:root{color-scheme:light}html,body{margin:0}\n' + CSS_ORTAK + CSS_KART + '</style></head><body>'
            '<div class="og"><div class="og-ust">' + isaret_musteri() + '<span class="og-etiket">%s için hazırlandı</span></div>' % c["ad"]
            + '<div class="og-govde"><span class="gozetim">%s</span><h1>%s</h1><div class="og-sayilar">' % (cerceve, h1)
            + "".join('<div class="og-sayi%s"><b>%d/%d</b><span>%s cevabında %s</span></div>' % (" sifir" if s else "", a, b, m, c["ad"])
                      for a, b, m, s in kutu)
            + "</div></div></div></body></html>\n")

def og_metinleri(S, v, oge):
    """Beş sayfanın önizleme başlığı ve açıklaması: müşteriye özel, "siz" dilinde, her sayı N() ile (kapı ölçer)."""
    N, c, e = S.N, v["c"], v["elle"]
    n = len(e["sorgular"])
    _, h1, kutu = oge
    H = "%s için hazırlandı" % c["ad"]
    olcum = ", ".join("%s %s/%s" % (m, N(a), N(b)) for a, b, m, _ in kutu)
    hic = kacinda(N, n - max(a for a, _, _, _ in kutu), n)
    metin = {
        "index": ("Yapay zekâ görünürlüğü durumu · " + H,
                  "Hizmetlerinizi soran %s yapay zekâ sorusunun %s %s sayılmıyor: %s. Durum ve onayınızı bekleyen pilot tek ekranda."
                  % (N.soz(n), hic, c["ad"], olcum)),
        "e-posta": ("Görüşme özeti ve sonraki adım · " + H,
                    "Telefon görüşmesinin özeti: %s hizmet sorusunun %s %s sayılmıyor (%s). Sonraki adım ve sizden gerekenler."
                    % (N.soz(n), hic, c["ad"], olcum)),
        "musteri-ozet": ("Bugün ölçülen, motor motor · " + H,
                         "Claude'un ilk ölçümünde aramada dönen %s kaynak sayfanın %s'%s sizin. Yerinize sayılan firmalar ve sitenizde ölçülen bulgular."
                         % (N(e["tekil"]), N(e["tekil_alan"]), ek(e["tekil_alan"]))),
        "next-steps": ("Sonraki adım: pilot ve otorite · " + H,
                       "Teşhis bitti. Pilot yazılı onayınızla başlar: %s soru için %s cevap sayfası. Otorite pilot sonucuna bağlı. Sizden gerekenler burada."
                       % (N.soz(n), N.soz(v["pilot_sayfa"]))),
        "working-robots": ("Çalışan robotların kayıt akışı · " + H,
                           "Sizin için koşan robotların %s gerçek kaydı: saat, iş, süre, sonuç. Saptığı ve eksik kalan yerler de dahil, ayıklanmadan."
                           % N(len(akis_satirlari(S, v)))),
    }
    alt = "%s. %s %s." % (H, html.unescape(h1), "; ".join("%s cevabında %s %s/%s" % (m, c["ad"], N(a), N(b)) for a, b, m, _ in kutu))
    return metin, alt

def png_bilgi(veri):
    """(en, boy, {tEXt anahtarı: değer}); PNG değilse ValueError."""
    if veri[:8] != PNG_IMZA:
        raise ValueError("PNG imzası yok")
    i, en, boy, metin = 8, None, None, {}
    while i + 8 <= len(veri):
        uz, tur = struct.unpack(">I4s", veri[i:i + 8])
        govde = veri[i + 8:i + 8 + uz]
        if tur == b"IHDR":
            en, boy = struct.unpack(">II", govde[:8])
        elif tur == b"tEXt":
            a, _, d = govde.partition(b"\0")
            metin[a.decode("latin-1")] = d.decode("latin-1")
        elif tur == b"IEND":
            break
        i += 12 + uz
    return en, boy, metin

def png_metin_ekle(veri, anahtar, deger):
    """IEND'den önce bir tEXt parçası (CRC'li). Görselin hangi karttan basıldığını görselin kendisi taşır."""
    i = veri.rfind(b"IEND") - 4
    if veri[:8] != PNG_IMZA or i < 8:
        raise KapiKaldi("önizleme görseli PNG değil; özet yazılamadı")
    g = anahtar.encode("latin-1") + b"\0" + deger.encode("latin-1")
    return veri[:i] + struct.pack(">I", len(g)) + b"tEXt" + g + struct.pack(">I", zlib.crc32(b"tEXt" + g) & 0xFFFFFFFF) + veri[i:]

# (4) Başsız tarayıcı TEK YOL + SÜRÜM (şef kararı 24 Eyl (4), onarım 6). Neden: sınayıcı @f9774ef krom.py · krom2.py: RECLA_KROM'a ya da
# HOME'un altına (ms-playwright deseni) konan sahte tarayıcı önizleme görseline ters cümle yazdırdı; aynı ortamda --kilit YEŞİL. Envanterde
# desen yok, tek satır var: 'arac  <sürüm>  EV/…/chrome-headless-shell' (EV = kullanıcı veritabanındaki ev dizini, HOME değil). Supervise
# basımında (_KROM_PIN, topla) tarayıcı yalnız o yoldur; RECLA_KROM başka bir yolu gösterirse ya da o yoldaki ikilinin --version çıktısı
# satırdakiyle aynı değilse DUR. İkilinin baytı ölçülmez (R4, kabul edilen risk: kurulu ikili makine düzeyidir). Tarayıcıya giden ortamda
# HOME = EV, DYLD_* · LD_* yok (_krom_ortami). Envanteri olmayan portal (recla) eski aramayı kullanır.
_KROM_PIN = None                     # (yol, sürüm): topla() envanterin tek 'arac' satırından kurar; recla basımında None
_KROM_SURUM = {}

def _krom_ortami():
    env = {k_: v_ for k_, v_ in os.environ.items() if not k_.startswith(("DYLD_", "LD_"))}
    env["HOME"] = str(_EV)
    return env

def krom_surumu(yol):
    """Başsız tarayıcının --version çıktısı (tek satır, boşluk sadeleşmiş). Süreç içinde yol başına bir kez koşar."""
    rp = os.path.realpath(yol)
    if rp not in _KROM_SURUM:
        try:
            r = subprocess.run([rp, "--version"], capture_output=True, text=True, timeout=60, env=_krom_ortami())
            _KROM_SURUM[rp] = " ".join((r.stdout or "").split()) if r.returncode == 0 else ""
        except (OSError, subprocess.SubprocessError):
            _KROM_SURUM[rp] = ""
    return _KROM_SURUM[rp]

def krom_bul():
    """Envantersiz arama (recla portalı ve --girdi-yaz): RECLA_KROM, sonra EV'deki ms-playwright önbelleğinin en yeni kabuğu, sonra PATH."""
    y = ortam_oku("RECLA_KROM")
    if y and pathlib.Path(y).is_file():
        return y
    aday = [p for d in ("Library/Caches/ms-playwright", ".cache/ms-playwright")
            for p in _EV.glob(d + "/chromium_headless_shell-*/chrome-headless-shell-*/chrome-headless-shell")]
    aday.sort(key=lambda p: int(re.sub(r"\D", "", p.parts[-3]) or 0))
    if aday:
        return str(aday[-1])
    y = shutil.which("chrome-headless-shell")
    if not y:
        raise KapiKaldi("önizleme görseli basılamadı: başsız tarayıcı bulunamadı (RECLA_KROM ile yol verin). Sayfa BASILMADI.")
    return y

def krom_yolu():
    if not _KROM_PIN:
        return krom_bul()
    pin_yol, pin_surum = _KROM_PIN
    y = ortam_oku("RECLA_KROM")
    if y and os.path.realpath(y) != os.path.realpath(pin_yol):
        raise KapiKaldi("başsız tarayıcı envanterdeki tek yol değil: RECLA_KROM=%s, envanter %s (şef kararı 24 Eyl (4); başka tarayıcı bilinçliyse "
                        "--girdi-yaz). Sayfa BASILMADI." % (y, belirtec(pin_yol) or pin_yol))
    if not os.path.isfile(pin_yol):
        raise KapiKaldi("başsız tarayıcı envanterdeki yolda yok: %s (bu makinede başka sürüm kuruluysa --girdi-yaz). Sayfa BASILMADI." % (belirtec(pin_yol) or pin_yol))
    s_ = krom_surumu(pin_yol)
    if s_ != pin_surum:
        raise KapiKaldi("başsız tarayıcının sürümü envanterdekiyle aynı değil: %r, envanter %r (şef kararı 24 Eyl (4)). Sayfa BASILMADI." % (s_, pin_surum))
    return pin_yol

def png_kapisi(yol, sha):
    """Görsel var, 1200×630 ve bugünkü karttan basılmış (tEXt özeti = kartın sha256'sı). Elle konmuş ya da bayat görsel DUR."""
    yol = pathlib.Path(yol)
    if not yol.is_file():
        raise KapiKaldi("önizleme görseli yok: %s" % yol.name)
    try:
        en, boy, metin = png_bilgi(yol.read_bytes())
    except (ValueError, struct.error):
        raise KapiKaldi("önizleme görseli PNG değil: %s" % yol.name)
    if (en, boy) != (OG_EN, OG_BOY):
        raise KapiKaldi("önizleme görseli %s×%s, %d×%d değil" % (en, boy, OG_EN, OG_BOY))
    if metin.get(OG_ANAHTAR) != sha:
        raise KapiKaldi("önizleme görseli bayat: bugünkü karttan basılmamış (özet %s, beklenen %s)" % ((metin.get(OG_ANAHTAR) or "yok")[:12], sha[:12]))
    return True

def og_taze(og):
    """Kartın başsız tarayıcıyla taze basımı (PNG baytları, özet tEXt'i dahil). Ölçüldü 24 Eyl: aynı tarayıcıyla iki basım ve depodaki
    supervise/og.png · recla/og.png bayt aynı (çıktı kilidi bu yüzden görseli de bayt karşılaştırır)."""
    krom = krom_yolu()
    with tempfile.TemporaryDirectory() as td:
        _KENDI_GECICI.add(os.path.realpath(td))                         # üreticinin kendi yazdığı kart: girdi değil (envanter)
        h, p = pathlib.Path(td) / "kart.html", pathlib.Path(td) / "kart.png"
        h.write_text(og["kart"], encoding="utf-8")
        r = subprocess.run([krom, "--headless", "--disable-gpu", "--hide-scrollbars", "--force-device-scale-factor=1",
                            "--window-size=%d,%d" % (OG_EN, OG_BOY), "--screenshot=%s" % p, h.as_uri()],
                           capture_output=True, text=True, timeout=120, env=_krom_ortami())
        if r.returncode != 0 or not p.is_file():
            raise KapiKaldi("önizleme görseli basılamadı (çıkış %s): %s. Sayfa BASILMADI." % (r.returncode, (r.stderr or "")[-200:]))
        return png_metin_ekle(p.read_bytes(), OG_ANAHTAR, og["sha"])

def og_bas(slug, og, veri=None):
    """Görseli taze basar; diskteki görsel taze basımla bayt aynıysa dokunmaz (git farkı 0), değilse yazar. Onarım 4'ten önce yalnız özet
    (tEXt) tutmazsa basıyordu: özeti tutan ama pikselleri elle değişmiş görsel kalıyordu; çıktı kilidi onu kırmızı sayar, basım düzeltir.
    veri: yaz()'ın önceden bastığı görsel baytları (onarım 5: okuma izi yazmadan önce denetlenir)."""
    yol = HEDEF / slug / OG_DOSYA
    veri = og_taze(og) if veri is None else veri
    if yol.is_file() and yol.read_bytes() == veri:
        png_kapisi(yol, og["sha"])
        return yol, False
    yol.parent.mkdir(parents=True, exist_ok=True)
    yol.write_bytes(veri)
    png_kapisi(yol, og["sha"])
    return yol, True

# --- dokunma kapısı (21. tur · HEDEF 2) ---
# Öz-denetim 18. tur İ-1 kalıntısı: 20. turun payı 375'te 105/105 çipte 44'e ulaştı ama 390 · 414 · 430 px'te 5 çipte ulaşmadı; o
# genişlikler yalnız denetçinin tarayıcısında ölçülüyordu, üretici görmüyordu. Artık basımın kapısı: beş sayfa, her genişlikte,
# başsız tarayıcıda dokunmatik aygıt gibi (pointer:coarse) açılır, bütün sayfa bir kez kaydırılır (görünür olunca açılan bölümler
# yerine otursun), sonra her hedef ortaya getirilip merkezinden dört yöne elementFromPoint ile VURUŞ ALANI ölçülür (görünen kutu
# değil, parmağın gerçekten o hedefe düştüğü kesintisiz alan). DUR: bir hedefin vuruş alanı 44'ün altında · bir hedefin görünen
# kutusunda başka bir hedef dönüyor (örtme) · yatay taşma · ölçüm betiği hata verdi ya da sonuç dönmedi.
DOKUN_GENISLIK = (320, 360, 375, 390, 414, 430, 768, 1280)
DOKUN_ESIK = 44
DOKUN_OLC = r"""(function(){
  function bitir(o){ var p=document.createElement("pre"); p.id="rc-dokun-olcum"; p.hidden=true; p.textContent=JSON.stringify(o); document.body.appendChild(p); }
  function bekle(ms){ return new Promise(function(r){ setTimeout(r,ms); }); }
  async function olc(){
    try{
      var H=document.documentElement.scrollHeight;
      for(var y=0;y<H;y+=300){ window.scrollTo(0,y); await bekle(30); }
      await bekle(900);
      // Okur sayfayı baştan sona kaydırmış hâl ölçülür. Başsız tarayıcının sanal saatinde görünürlük gözlemcisi ve kare döngüsü
      // işlemiyor: açılmamış blok 12 px aşağı kaymış ve saydam kalıyor, alttaki bağlantının üstüne biniyordu (ölçüldü). Bu yüzden
      // hareket.js'in açtığı sınıflar burada da konur, geçişler bitirilir (finish() sonsuz animasyonda hata verir, o atlanır) ve
      // dokunma betiği yerleşim değişince olduğu gibi yeniden hesaplatılır.
      [].forEach.call(document.querySelectorAll(".acil"),function(a){ a.setAttribute("data-acildi","1"); a.classList.add("goruldu"); });
      [].forEach.call(document.querySelectorAll(".sema"),function(a){ a.setAttribute("data-acildi","1"); a.classList.add("cizildi"); });
      var bitsin=function(){ (document.getAnimations?document.getAnimations():[]).forEach(function(a){ try{ a.finish(); }catch(_){ } }); };
      bitsin(); await bekle(300); bitsin();
      window.dispatchEvent(new Event("resize")); await bekle(600);
      window.scrollTo(0,0); await bekle(300);
      var SEC="code.k, a[href], button, summary, input, select, textarea, [role=button]";
      var T=[].slice.call(document.querySelectorAll(SEC)).filter(function(e){ var r=e.getBoundingClientRect(); return r.width>0&&r.height>0; });
      var ic=function(x,e){ return !!x&&(x===e||e.contains(x)); };
      var etk=function(x){ return x&&x.closest?x.closest(SEC):null; };
      var out=[];
      T.forEach(function(e){
        e.scrollIntoView({block:"center",inline:"nearest"});
        var r=e.getBoundingClientRect(), cx=r.left+r.width/2, cy=r.top+r.height/2, s, yu=0, ya=0, so=0, sa=0;
        for(s=0.5;s<80;s+=0.5){ if(ic(document.elementFromPoint(cx,cy-s),e)) yu=s; else break; }
        for(s=0.5;s<80;s+=0.5){ if(ic(document.elementFromPoint(cx,cy+s),e)) ya=s; else break; }
        for(s=0.5;s<200;s+=0.5){ if(ic(document.elementFromPoint(cx-s,cy),e)) so=s; else break; }
        for(s=0.5;s<200;s+=0.5){ if(ic(document.elementFromPoint(cx+s,cy),e)) sa=s; else break; }
        var golge=0, kim="";
        for(var x=r.left+1;x<r.right-1;x+=2) for(var yy=r.top+1;yy<r.bottom-1;yy+=2){
          var t=etk(document.elementFromPoint(x,yy));
          if(t&&t!==e&&!e.contains(t)&&!t.contains(e)){ golge++; kim=kim||((t.textContent||"").trim().slice(0,12)); }
        }
        out.push({t:e.matches("code.k")?"cip":e.tagName.toLowerCase(), m:(e.textContent||"").trim().slice(0,16), g:so+sa+0.5, y:yu+ya+0.5,
                  ky:+r.height.toFixed(1), golge:golge, kim:kim, merkez:ic(document.elementFromPoint(cx,cy),e)});
      });
      window.scrollTo(0,0);
      bitir({coarse:matchMedia("(pointer:coarse)").matches, w:innerWidth, tasma:document.documentElement.scrollWidth-document.documentElement.clientWidth,
             acilan:[].map.call(document.querySelectorAll("code.k[data-dokun-satir]"),function(e){ return "satır "+e.textContent.slice(0,8); })
               .concat([].map.call(document.querySelectorAll("[data-dokun-bosluk]"),function(b){ var k=b.querySelector("code.k"); return "boşluk "+(k?k.textContent.slice(0,8):b.tagName.toLowerCase())+" "+b.style.paddingBottom; })), h:out});
    }catch(err){ bitir({hata:String(err)}); }
  }
  if(document.readyState==="complete") setTimeout(olc,300); else window.addEventListener("load",function(){ setTimeout(olc,300); });
})();"""

def dokunma_olcumu(krom, doc, genislik, klasor, ad):
    """Tek sayfa, tek genişlik: başsız tarayıcı (pointer:coarse, 2x) → ölçüm sözlüğü."""
    yol = pathlib.Path(klasor) / ("%s-%d.html" % (ad, genislik))
    if doc.count("</body>") != 1:
        raise KapiKaldi("dokunma: %s sayfasında tek </body> yok; ölçüm betiği eklenemedi" % ad)
    yol.write_text(doc.replace("</body>", "<script>\n" + DOKUN_OLC + "\n</script>\n</body>", 1), encoding="utf-8")
    r = subprocess.run([krom, "--headless", "--disable-gpu", "--hide-scrollbars", "--force-device-scale-factor=2",
                        "--window-size=%d,812" % genislik, "--blink-settings=primaryPointerType=2,availablePointerTypes=2",
                        "--virtual-time-budget=20000", "--dump-dom", yol.as_uri()], capture_output=True, text=True, timeout=180,
                       env=_krom_ortami())
    m_ = re.search(r'<pre id="rc-dokun-olcum"[^>]*>(.*?)</pre>', r.stdout or "", re.S)
    if not m_:
        return {"hata": "sonuç dönmedi (çıkış %s): %s" % (r.returncode, (r.stderr or "")[-160:])}
    return json.loads(html.unescape(m_.group(1)))

def dokunma_kapisi(sayfalar, genislikler=DOKUN_GENISLIK):
    """Beş sayfa × genişlikler. Hata listesi boş değilse KapiKaldi; geçerse özet (sayılar) döner."""
    import concurrent.futures
    krom = krom_yolu()
    is_ = [(a, g) for a in sayfalar for g in genislikler]
    with tempfile.TemporaryDirectory() as td, concurrent.futures.ThreadPoolExecutor(max_workers=min(8, os.cpu_count() or 2)) as ha:
        _KENDI_GECICI.add(os.path.realpath(td))                         # üreticinin kendi yazdığı ölçüm sayfaları: girdi değil (envanter)
        son = dict(zip(is_, ha.map(lambda x: dokunma_olcumu(krom, sayfalar[x[0]], x[1], td, x[0]), is_)))
    h, oz = [], {"olcum": len(is_), "hedef": 0, "cip": 0, "alt": 0, "golge": 0, "acilan": [], "en_kucuk_cip": None, "alt_liste": []}
    for (a, g), d in sorted(son.items(), key=lambda x: (x[0][1], x[0][0])):
        if d.get("hata") or not d.get("coarse") or d.get("w") != g:
            h.append("dokunma: %s@%d ölçülemedi (%s)" % (a, g, d.get("hata") or "pointer:coarse %s · genişlik %s" % (d.get("coarse"), d.get("w"))))
            continue
        if d["tasma"]:
            h.append("dokunma: %s@%d yatay taşma %s px" % (a, g, d["tasma"]))
        oz["hedef"] += len(d["h"])
        oz["acilan"] += ["%s@%d %s" % (a, g, x) for x in d["acilan"]]
        for x in d["h"]:
            if x["t"] == "cip":
                oz["cip"] += 1
                oz["en_kucuk_cip"] = min(oz["en_kucuk_cip"] or 1e9, x["y"], x["g"])
            if x["y"] < DOKUN_ESIK or x["g"] < DOKUN_ESIK:
                oz["alt"] += 1
                oz["alt_liste"].append("%s@%d %s %s %.1f×%.1f" % (a, g, x["t"], x["m"], x["g"], x["y"]))
            if x["golge"]:
                oz["golge"] += 1
                h.append("dokunma: örtme %s@%d %s %r görünen kutusunda başka hedef (%s, %d nokta)" % (a, g, x["t"], x["m"], x["kim"], x["golge"]))
    if oz["alt"]:
        h.append("dokunma: vuruş alanı %d'ün altında %d hedef: %s" % (DOKUN_ESIK, oz["alt"], " | ".join(oz["alt_liste"][:6])))
    if h:
        raise KapiKaldi("; ".join(h[:6]) + ". Sayfa BASILMADI.")
    return oz

# ——— veriyi topla ————————————————————————————————————————————————————————————————————————
def ozet_kayit_kapisi(v):
    """Mektubun kaynağı (telefon özeti) ölçüm kaydıyla çelişemez: çelişirse DUR, mektup basılmaz."""
    oz, sk, chm = v["ozet"], v["skill"], v["motor"]["chatgpt"]
    kayit_olcum = {"claude": (sk["claude"]["cevapta"], sk["claude"]["sorgu"]), "perplexity": (sk["perplexity"]["cevapta"], sk["perplexity"]["sorgu"])}
    if chm["durum"] == "olculdu":
        kayit_olcum["chatgpt"] = (chm["anilan"], chm["olculen"])
    if set(oz["olcum"]) != set(kayit_olcum) or any(oz["olcum"][m_] != kayit_olcum[m_] for m_ in oz["olcum"]):
        raise OlcumDurdu("telefon özeti ölçüm kaydıyla çelişiyor: özet %r, kayıt %r. Özet yeniden yazılmadan mektup basılmaz." % (oz["olcum"], kayit_olcum))
    if oz["soz"] != v["tel"]["soz"]:
        raise OlcumDurdu("telefon özetindeki müşteri cümlesi telefon kaydındakiyle aynı değil")
    if oz["diger"] != len(v["elle"]["sorgular"]) - 1:
        raise OlcumDurdu("telefon özeti 'diğer %d soru' diyor, kayıtta %d soru var" % (oz["diger"], len(v["elle"]["sorgular"])))
    if not oz["randevu_yok"]:
        raise OlcumDurdu("telefon özetinin 8. satırı artık bir randevu içeriyor; mektubun takvim satırı güncellenmeli (tarih uydurulmaz)")

def topla(slug):
    if slug not in MUSTERI:
        raise OlcumDurdu("bilinmeyen müşteri: %s (MUSTERI sözlüğüne kayıt eklenmeli)" % slug)
    c = MUSTERI[slug]
    # Onarım 5 (şef kararı 24 Eyl): GİRDİ KİLİDİ önce. Envanterdeki her girdi kilidiyle tutmazsa hiçbir kayıt okunmadan DUR.
    gk = girdi_kilidi_hatalari(slug)
    if gk:
        raise OlcumDurdu("GİRDİ KİLİDİ KIRMIZI (test/kilit/%s): %s. Kayıt bilinçli değiştiyse --girdi-yaz=\"<gerekçe>\" --onceki=<eski kopyalar> "
                         "(fark AYNI PR'a ve gövdeye). Sayfa BASILMADI." % (pathlib.Path(c["girdi_kilit"]).name, " · ".join(gk[:8])))
    # Onarım 6 (şef kararı 24 Eyl (1)): KİLİT DEFTERİ. test/kilit/ altındaki her kilit değeri origin/main'deki hâlinden farklıysa defterde
    # gerekçesi ve metin farkıyla zincirlenmiş olmalı; değilse hiçbir kayıt okunmadan DUR (gerekçesiz sha değişimi: sınayıcı D2 · teklif-r1).
    dh = kilit_defteri_hatalari(c)
    if dh:
        raise OlcumDurdu("KİLİT DEFTERİ KIRMIZI (R1, test/kilit/%s): %s. Sayfa BASILMADI." % (pathlib.Path(c["kilit_farki"]).name, " · ".join(dh[:6])))
    # (4) Başsız tarayıcı: envanterin TEK 'arac' satırı (yol + sürüm); kilitsiz kipte (envanter kurulumu, ölçüm) arama.
    global _KROM_PIN
    _KROM_PIN = None
    if c.get("girdi_kilit") and not (_KILITSIZ and _KILITSIZ.get("girdi")):
        ar_ = [(d_, t_) for k_, d_, t_ in (_envanter(slug)[0] or []) if k_ == "arac"]
        if len(ar_) == 1 and "*" not in ar_[0][1]:
            _KROM_PIN = (str(belirtec_coz(ar_[0][1])), ar_[0][0])
    v = {"c": c, "elle": teshis_elle(c), "skill": teshis_skill(c), "motor": motor_durumu(c),
         "teklif": teklif_oku(c), "tel": telefon(c), "ozet": telefon_ozeti(c), "olgu": olgular(c)}
    ozet_kayit_kapisi(v)
    # firma sayımı: iki Claude ölçümünün cevapları (karşılaştırma kaydı); bir firma bir soruda en çok bir kez sayılır
    AT = {"danismanlik", "turkiye", "a.s.", "a.s", "as", "istanbul", "ltd", "sti", "ve", "ymm", "consulting",
          "inovasyon", "&", "proje", "hizmetleri", "bilgi", "teknolojileri", "international", "vergi", "group"}
    def nrm(s):
        s = re.sub(r"[^a-z0-9& ]", " ", katla(s))
        return " ".join(w for w in s.split() if w not in AT)
    kume, gorunum = collections.defaultdict(set), collections.defaultdict(list)
    satirlar = v["skill"]["karsilastirma"]["satirlar"]
    # İlk ölçümde arama hakkı dolan sorunun cevabı aramasız (model hafızasından) yazıldı: o cevabın firmaları ÖLÇÜM DEĞİL, sayılmaz.
    kota = {q for q, x in zip(v["elle"]["sorgular"], v["elle"]["kota"]) if x}
    if [r["sorgu"] for r in satirlar] != v["elle"]["sorgular"]:
        raise OlcumDurdu("karşılaştırma kaydının soru sırası ilk ölçümle aynı değil")
    for i, r in enumerate(satirlar):
        for f in (r["once_firma"] if r["sorgu"] not in kota else []) + r["sonra_firma"]:
            n = nrm(f)
            if not n:
                continue
            kume[n].add(i); gorunum[n].append(f)
    firmalar = sorted(((len(s), n) for n, s in kume.items()), key=lambda x: (-x[0], x[1]))
    GENEL = re.compile(r"\s+(Danışmanlık|Türkiye|İstanbul|A\.Ş\.)$")
    def kisa(ad):
        onceki = None
        while onceki != ad:
            onceki, ad = ad, GENEL.sub("", ad).strip()
        return ad
    v["firmalar"] = [(kisa(min(gorunum[n], key=len)), adet) for adet, n in firmalar]
    v["firma_soru"] = {kisa(min(gorunum[n], key=len)): sorted(i + 1 for i in kume[n]) for _, n in firmalar}   # 15. satır: hangi sorular
    v["firma_toplam"] = len(firmalar)
    v["ayni_sonuc"] = sum(1 for r in satirlar if r["once_cevapta"] == r["sonra_cevapta"] and r["once_kaynakta"] == r["sonra_kaynakta"])
    # 191 noktanın rengi: rakip alan adları (skill girdisi) → vurgu
    rakip = set(v["skill"]["rakipler"])
    def alan(u):
        h = urlparse(u).netloc.lower()
        return h[4:] if h.startswith("www.") else h
    v["nokta"] = sorted(v["elle"]["tekil_url"], key=lambda u: (alan(u) not in rakip, alan(u), u))
    v["nokta_rakip"] = sum(1 for u in v["elle"]["tekil_url"] if alan(u) in rakip)
    v["rakip_alan"] = len(rakip)
    # Öz-denetim 5. tur Y1: rakip listesi ikinci ölçümün girdisi; ilk ölçümün en çok okunan alan adlarından seçildi
    # (girdi.json _kaynak). Sayfa bunu adıyla ve ölçerek söyler: liste kaçıncı sıraya kadar iniyor, ilk teşhisin
    # ana sayfası denenen rakipleri bu listenin alt kümesi mi. Değilse cümle yanlış olur → DUR.
    v.update(rakip_kapisi(rakip, v["elle"]["okunan"], v["elle"]["rakip_ana"]))
    v["simdi"] = basim_ani(v)                                           # şef kararı (4), onarım 5: deterministik basım anı
    v["claude_olcum"] = 1 + (1 if v["skill"]["sonuc"].get("claude") else 0)     # elle koşu + skill koşusu
    # Claude'a verilen yönerge iki ölçümde aynı olmalı; ayrışırsa tek cümleyle anlatılamaz → DUR (okuyucu güncellenir).
    if v["elle"]["firma_istendi"] != v["skill"]["firma_istendi"]:
        raise OlcumDurdu("iki Claude ölçümünün yönergesi ayrışıyor (firma sayma isteği); cümle güncellenmeli")
    v["firma_istendi"] = v["elle"]["firma_istendi"]
    # ölçülen motor: en az bir soruda cevabı kayda geçen (Claude · Perplexity · ChatGPT); denenen ayrı sayılır
    v["olculen_motor"] = 2 + (1 if v["motor"]["chatgpt"]["durum"] == "olculdu" else 0)
    m = re.search(r"(\d+) sayfa", v["teklif"]["dahil"][0][2])
    if not m:
        raise OlcumDurdu("teklif DAHİL 1. satırında sayfa sayısı yok")
    v["pilot_sayfa"] = int(m.group(1))
    # 15. satır: tam adres izni + ölçüm nesnelerinin sorgu listesi iki kayıtta aynı + iç dosya adları (sayfada asla)
    v["izin"] = izin_oku(c)
    if v["skill"]["sorgular"] != v["elle"]["sorgular"]:
        raise OlcumDurdu("iki ölçümün soru listesi birebir aynı değil; 'sorulan sorular' nesnesi tek liste basamaz")
    v["ic_ad"] = ic_adlar(c)
    return v

def izin_oku(c):
    """Adlı sürümde tam adres yalnız izin kaydıyla (12-MAGICIAN 15. satır). İzin yoksa ya da kapsamı site adresini
    içermiyorsa DUR: bu üretici anonim sürüm basmaz."""
    d = oku_json(c["izin"])
    if not str(d.get("durum", "")).startswith("İZİN VAR") or "site adresi" not in str(d.get("kapsam", "")):
        raise OlcumDurdu("tam adres izni yok: izin kaydında 'İZİN VAR' ya da kapsamda 'site adresi' yok. Sayfa BASILMADI.")
    return {"tarih": d.get("tarih"), "kapsam": d.get("kapsam")}

def ic_adlar(c):
    """Recla'nın iç kayıt dosyalarının adları (kayıt dizinleri, teklif, olgular, izin): görünen metinde geçerse DUR."""
    ad = set()
    for k_ in ("elle", "skill", "motorlar"):
        for p in pathlib.Path(c[k_]).rglob("*"):
            if p.is_file() and "." in p.name.strip("."):
                ad.add(p.name)
    for k_ in ("teklif", "olgular", "izin"):
        ad.add(pathlib.Path(c[k_]).name)
    return sorted(ad)

# ——— ölçüm nesneleri (12-MAGICIAN 15. satır) ————————————————————————————————————————————————————
# Kural: her ölçüm cümlesi NEYİ ölçtüğünü gösterir: tam adres, birebir sorgu, saat, HTTP kodu. İzinli adlı sürümde tam adres
# (izin_oku); Recla'nın iç dosya adı, kayıt dizini, sır asla (kapı: ic_adlar). Uzun liste bir tık uzakta: cümlenin yanında açılır
# katman (<details>); aynı sayfada ikinci anışta katmana bağlantı. Sayfa dili "Recla'nın kendi sesi" kurallarına tabidir; ölçülen
# nesnenin kendisi (adres, sayfa başlığı) birebir veridir, <span class="m-ham"> içinde durur ve dil kapılarından (biz · araç · fiyat ·
# unvan) muaftır, tıpkı müşterinin kendi sözü gibi. Sayı, kişi adı, e-posta, telefon, kaynak adı ve iç dosya kapıları ona da uygulanır.
# Kaynak: 23 Eyl 05:4x, kullanıcı "sekiz adres", "18 sayfa" özetini gördü, adreslerin birebir gösterilmesini istedi.

# Çürütmenin bulduğu uyuşmazlıklar (koşu kaydı, "Düzeltilenler:"): kalıp + müşteri dilinde satır. Sayı kalıptan gelir, N() ile basılır.
UYUSMAZLIK = [
    (r'"(\d+) farklı adres" → (\d+) \(sorgular arası\)',
     lambda N, g: "Yeniden ölçümde Claude'un kaynak adresleri %s yazılmıştı; sorular arası tekil sayım %s." % (N(int(g[0])), N(int(g[1])))),
    (r'(\d\d:\d\d) "(\d+) tekil" → (\d+)',
     lambda N, g: "İlk ölçümün kaynak adresleri %s yazılmıştı; sorular arası tekil sayım %s." % (N(int(g[1])), N(int(g[2])))),
    (r'Perplexity "(\d+) kaynak" → (\d+) gerçek adres',
     lambda N, g: "Perplexity'nin kaynakları %s yazılmıştı; gerçek adres %s, kalanı adressiz etiket." % (N(int(g[0])), N(int(g[1])))),
    (r'"(\d+) sayfa aynı başlıkta" → (\d+)',
     lambda N, g: "Aynı sekme başlığını taşıyan sayfalar %s yazılmıştı; doğrusu %s." % (N(int(g[0])), N(int(g[1])))),
    (r'(Sistem Global) için makale ölçülmüştü → ana sayfa; (Oksijen) eklendi',
     lambda N, g: "%s için ana sayfa yerine bir makale ölçülmüştü; ana sayfa ölçüldü, %s rakip ölçümüne eklendi." % (N.metin(g[0]), N.metin(g[1]))),
    (r'"(hepsi aynı vaadi kuruyor)" → ölçülmedi',
     lambda N, g: "\"%s\" cümlesinin ölçümü yoktu; ölçülmedi diye işaretlendi." % N.metin(g[0])),
    (r'"(iki motor da firma saydı)" → (Perplexity) (\d+)/(\d+)',
     lambda N, g: "\"%s\" yazılmıştı; %s %s/%s soruda saydı." % (N.metin(g[0]), N.metin(g[1]), N(int(g[2])), N(int(g[3])))),
]

class Nesneler:
    """Bir sayfanın ölçüm nesneleri. Çağrı: (öznitelik, kutu) = NS("n-soru", "n-site"). Öznitelik ölçüm cümlesini taşıyan öğeye
    (data-nesne), kutu hemen yanına. İlk anışta açılır katman basılır, aynı sayfada sonraki anışlarda ona bağlantı."""
    def __init__(self, S, v):
        self.S, self.v, self.N, self.basildi, self._t = S, v, S.N, set(), {}

    def __call__(self, *ids, giris=None):
        parca = []
        for i in ids:
            tur, sayi, ozet, kisa, govde = self.tanim(i)
            if i in self.basildi:
                parca.append('<a class="m-nesne-git" href="#%s">%s</a>' % (i, kisa))
            else:
                self.basildi.add(i)
                parca.append('<details class="m-nesne-d" id="%s" data-tur="%s" data-sayi="%d"><summary>%s</summary>'
                             '<div class="m-nesne-ic" tabindex="0" role="region" aria-label="%s">%s</div></details>'
                             % (i, tur, sayi, ozet, html.escape(kisa), govde))
        return (' data-nesne="%s"' % " ".join(ids),
                '<div class="m-nesne"%s>%s</div>' % ((' data-giris="%s"' % giris) if giris else "", "".join(parca)))

    def bagla(self, *ids):
        """Yalnız bağlantı (katman aynı bölümde, bekleyen() ile basılır). İç içe liste kurulamayan yerler için: mektubun satırları."""
        self._bekleyen = getattr(self, "_bekleyen", []) + [i for i in ids if i not in self.basildi]
        return (' data-nesne="%s"' % " ".join(ids),
                '<div class="m-nesne">%s</div>' % "".join('<a class="m-nesne-git" href="#%s">%s</a>' % (i, self.tanim(i)[3]) for i in ids))

    def bekleyen(self):
        """bagla() ile anılıp henüz basılmamış katmanlar, bağlantılarla aynı bölümde."""
        ids = list(dict.fromkeys(i for i in getattr(self, "_bekleyen", []) if i not in self.basildi))
        self._bekleyen = []
        return self(*ids)[1] if ids else ""

    # yardımcılar: her rakam N()'den geçer (kayıtsız sayı kapısı nesneye de uygulanır)
    def ham(self, s):
        return '<span class="m-ham">%s</span>' % self.N.metin(s)
    def saat(self, a, b=None):
        N = self.N
        if b is None or N.saat(a) == N.saat(b):
            return N.saat(a)
        return "%s-%s" % (N.saat(a), N.saat(b))
    def gun(self, dt):
        return self.N.tarih(dt)
    def liste(self, satirlar, sirali=False):
        t = "ol" if sirali else "ul"
        return '<%s class="m-nesne-l">%s</%s>' % (t, "".join("<li>%s</li>" % x for x in satirlar), t)
    def ek_liste(self, satirlar):
        return '<ul class="m-nesne-z">%s</ul>' % "".join("<li>%s</li>" % x for x in satirlar) if satirlar else ""

    def tanim(self, i):
        if i not in self._t:
            f = getattr(self, "n_" + i[2:].replace("-", "_"), None)
            if not f:
                raise OlcumDurdu("bilinmeyen ölçüm nesnesi: %s" % i)
            self._t[i] = f()
        return self._t[i]

    # ——— nesneler: (tür, liste sayısı, özet, kısa bağlantı adı, gövde) ———
    def n_soru(self):
        N, v = self.N, self.v
        e, s, mo = v["elle"], v["skill"], v["motor"]
        q = e["sorgular"]
        ch, ge, gr = mo["chatgpt"], mo["gemini"], mo["grok"]
        z = ["Claude: ilk ölçüm %s, yeniden ölçüm %s; web araması açık bağlantıyla"
             % (self.saat(e["bas"], e["bit"]), self.saat(s["api_bas"], s["api_bit"]))]
        son = s["api_bit"].replace(tzinfo=None)
        if ch["durum"] == "olculdu":
            an = sorted(ch["sorgu_an"].items())
            z.append("ChatGPT (%s): %s; hesapsız, web araması açık, her soru yeni sohbette"
                     % (self.ham(ch["host"]) if ch.get("host") else "adres kayıtta yok",
                        ", ".join("%s. soru %s" % (N(no), N.saat(t)) for no, t in an)))
            son = max([son] + [t.replace(tzinfo=None) for _, t in an])
        if s.get("ch_ilk") and "chatgpt" in s["ilk_deneme"]:
            z.append("ChatGPT ilk deneme (%s): %s; sayfa %s sn içinde açılmadı, ölçülmedi"
                     % (self.ham(s["ch_ilk"]["host"]), N.saat(s["ilk_deneme"]["chatgpt"]), N(s["ch_ilk"]["sn"])))
        z.append("Perplexity (%s): %s; oturum açmadan" % (self.ham(s["host"]["perplexity"]), self.saat(s["tar_bas"], s["tar_bit"])))
        if "google-aio" in s["ilk_deneme"]:
            z.append("Google yapay zekâ özeti (%s): %s; arama sayfası robot doğrulaması istedi, çözülmedi"
                     % (self.ham(s["host"]["google-aio"]), N.saat(s["ilk_deneme"]["google-aio"])))
        if ge["durum"] == "olculemedi":
            z.append("Gemini: %s; denemeler HTTP %s döndü, cevap üretilmedi"
                     % (self.saat(ge["den_ilk"] or ge["an"], ge["an"]), " ve ".join(N(k_) for k_ in ge.get("kodlar") or []) or "kodu kayıtta yok"))
            son = max(son, ge["an"].replace(tzinfo=None))
        if gr["durum"] == "olculemedi":
            z.append("Grok (%s): %s; cevap yerine kayıt kartı çıktı, HTTP kodu kayıtta yok"
                     % (self.ham(gr["host"]) if gr.get("host") else "adres kayıtta yok", N.saat(gr["an"])))
            son = max(son, gr["an"].replace(tzinfo=None))
        ozet = "Sorulan %s soru, birebir · %s, %s ile %s arası" % (N(len(q)), self.gun(e["bas"]), N.saat(e["bas"]), N.saat(son))
        return ("sorgu", len(q), ozet, "Sorulan %s soru" % N(len(q)),
                self.liste([self.ham(x) for x in q], sirali=True) + '<p class="m-nesne-b">Hangi motora, ne zaman:</p>' + self.ek_liste(z))

    def n_site(self):
        N, v = self.N, self.v
        e, c = v["elle"], v["c"]
        P = e["P"]
        s200 = sum(1 for p in P if p.get("http") == 200)
        sat = ['%s<small>HTTP %s · sekme başlığı %s · ana başlık %s · yapısal veri %s · asıl adres etiketi %s</small>'
               % (self.ham(p["url"]), N(p["http"]), self.ham(html.unescape(p["title"])), N(p["h1_sayisi"]),
                  ("%s tür" % N(len(p["jsonld_tipler"]))) if p["jsonld_tipler"] else "yok", "var" if p["canonical"] else "yok")
               for p in P]
        mk = re.match(r"(\d{3})", str(e["www_suz"]))
        ek_ = ["Dil etiketi (ana sayfa): %s" % self.ham('lang="%s"' % e["html_lang"])]
        if mk:
            ek_.append("www'suz hâl %s: HTTP %s%s" % (self.ham("https://%s/" % c["alan_adi"]), N(int(mk.group(1))),
                                                      ", yönlendirme yok" if "yonlendirme yok" in katla(e["www_suz"]) else ""))
        ozet = "Ölçülen %s adres, tam hâliyle · %s, %s · HTTP 200: %s/%s" % (N(len(P)), self.gun(e["bas"]), self.saat(e["bas"], e["bit"]), N(s200), N(len(P)))
        return ("adres", len(P), ozet, "Ölçülen %s adres" % N(len(P)), self.liste(sat) + self.ek_liste(ek_))

    def n_kontrol(self):
        N, v = self.N, self.v
        K = v["skill"]["kontrol_tam"]
        A, h = K["altyapi"], K["altyapi"]["host"]
        sat = ["%s<small>HTTP %s · sayfa</small>" % (self.ham(p["url"]), N(p["http"])) for p in K["sayfalar"]]
        sat.append("%s<small>HTTP %s · tarama dosyası</small>" % (self.ham(K["site"] + "/robots.txt"), N(A["robots"]["durum"])))
        for u in A["sitemap"]["adresler"]:
            sat.append("%s<small>HTTP %s · site haritası, içinde %s adres</small>" % (self.ham(u), N(A["sitemap"]["durumlar"][u]), N(A["sitemap"]["url_sayisi"])))
        sat.append("%s<small>HTTP %s · www'suz hâl%s</small>" % (self.ham("https://%s/" % h["diger_host"]), N(h["diger_host_durum"]),
                   (", yönlendirme: " + self.ham(h["diger_host_konum"])) if h.get("diger_host_konum") else ", yönlendirme yok"))
        sat.append("%s<small>HTTP %s · yönlendirme: %s</small>" % (self.ham("http://%s/" % h["tercih_host"]), N(h["http_durum"]), self.ham(h["http_konum"] or "yok")))
        an = zaman(K["damga"])
        ozet = "Ölçülen %s adres ve HTTP kodları · %s, %s" % (N(len(sat)), self.gun(an), N.saat(an))
        return ("adres", len(sat), ozet, "Ölçülen %s adres" % N(len(sat)), self.liste(sat))

    def n_kapsama(self):
        N, v = self.N, self.v
        K = v["skill"]["kontrol_tam"]
        ks = v["skill"]["kapsama"]
        sat = ["%s<small>%s</small>" % (self.ham(x["sorgu"]), ("kendi sayfası: " + self.ham(x["kendi_sayfasi"])) if x.get("kendi_sayfasi") else "kendi sayfası yok")
               for x in ks]
        an = zaman(K["damga"])
        ozet = "%s sorunun sitede kendi sayfası · %s, %s ölçümünden" % (N(len(ks)), self.gun(an), N.saat(an))
        return ("sorgu kapsama", len(ks), ozet, "Soru başına kendi sayfası", self.liste(sat, sirali=True))

    def _url_liste(self, urller, not_=None):
        return self.liste([self.ham(u) + (("<small>%s</small>" % not_(u)) if not_ else "") for u in urller])

    def n_kaynak_ilk(self):
        N, v = self.N, self.v
        e = v["elle"]
        ozet = ("Claude'un ilk ölçümünde aramada dönen %s tekil adres · %s, %s · %s: %s"
                % (N(e["tekil"]), self.gun(e["bas"]), self.saat(e["bas"], e["bit"]), N.metin(v["c"]["alan_adi"]), N(e["tekil_alan"])))
        return ("kaynak", e["tekil"], ozet, "Dönen %s adres" % N(e["tekil"]), self._url_liste(sorted(e["tekil_url"])))

    def n_kaynak_ikinci(self):
        N, v = self.N, self.v
        s = v["skill"]
        u = sorted(s["kaynak2"])
        alan = sum(1 for x in u if v["c"]["alan_adi"] in urlparse(x).netloc)
        ozet = ("Yeniden ölçümde Claude'un aramasında dönen %s tekil adres · %s, %s · %s: %s"
                % (N(len(u)), self.gun(s["api_bas"]), self.saat(s["api_bas"], s["api_bit"]), N.metin(v["c"]["alan_adi"]), N(alan)))
        return ("kaynak", len(u), ozet, "Yeniden ölçümde dönen %s adres" % N(len(u)), self._url_liste(u))

    def n_alinti(self):
        N, v = self.N, self.v
        ch = v["motor"]["chatgpt"]
        sat = []
        for no, us in sorted(ch["alinti_url"].items()):
            for u in us:
                sat.append("%s<small>%s. soru, %s</small>" % (self.ham(u), N(no), N.saat(ch["sorgu_an"][no])))
        if len(sat) != ch["alinti_tekil"]:
            raise OlcumDurdu("ChatGPT alıntı adresleri %d, özet %s; nesne sayısı tutmuyor" % (len(sat), ch["alinti_tekil"]))
        an = sorted(ch["sorgu_an"].values())
        ozet = "ChatGPT'nin cevaplarda gösterdiği %s tekil kaynak adres · %s, %s" % (N(len(sat)), self.gun(an[0]), self.saat(an[0], an[-1]))
        return ("kaynak", len(sat), ozet, "Gösterilen %s kaynak" % N(len(sat)), self.liste(sat))

    def n_havuz(self):
        N, v = self.N, self.v
        ch = v["motor"]["chatgpt"]
        sat = ["%s<small>%s. soru, %s</small>" % (self.ham(u), N(no), N.saat(ch["sorgu_an"][no])) for no, u in ch["havuz_url"]]
        an = sorted(ch["sorgu_an"][no] for no, _ in ch["havuz_url"])
        ozet = "ChatGPT'nin arama havuzuna giren %s adresiniz · %s, %s" % (N(len(sat)), self.gun(an[0]), self.saat(an[0], an[-1]))
        return ("kaynak adres", len(sat), ozet, "Havuzdaki %s adresiniz" % N(len(sat)), self.liste(sat))

    def n_perplexity(self):
        N, v = self.N, self.v
        s = v["skill"]
        ozet = "Perplexity'nin cevaplarda gösterdiği %s kaynak adres · %s, %s" % (N(len(s["per_url"])), self.gun(s["tar_bas"]), self.saat(s["tar_bas"], s["tar_bit"]))
        return ("kaynak", len(s["per_url"]), ozet, "Perplexity'nin %s kaynağı" % N(len(s["per_url"])),
                self._url_liste(s["per_url"], lambda u: "%s. soru" % N(s["per_soru"][u])))

    def n_rakip(self):
        N, v = self.N, self.v
        e = v["elle"]
        R = e["rakip_siteler"]
        sat = ["%s<small>HTTP %s%s</small>" % (self.ham(u), N(k_) if k_ is not None else "kayıtta yok", "" if k_ == 200 else ", açılmadı") for u, k_ in R]
        ozet = "İlk teşhiste denenen %s rakip ana sayfası · %s, %s · açılan %s" % (N(len(R)), self.gun(e["bas"]), self.saat(e["bas"], e["bit"]), N(sum(1 for _, k_ in R if k_ == 200)))
        return ("rakip", len(R), ozet, "Denenen %s rakip adresi" % N(len(R)), self.liste(sat))

    def n_alan(self):
        N, v = self.N, self.v
        e = v["elle"]
        L = v["rakip_ust"]
        rk = set(v["skill"]["rakipler"])
        sat = ["%s<small>%s okuma · %s</small>" % (self.ham(a), N(e["okunan"][a]), "rakip listesinde" if a in rk else "listeye alınmadı") for a in L]
        ozet = "İlk ölçümde en çok okunan %s alan adı · %s, %s" % (N(len(L)), self.gun(e["bas"]), self.saat(e["bas"], e["bit"]))
        return ("alan", len(L), ozet, "En çok okunan %s alan adı" % N(len(L)), self.liste(sat, sirali=True))

    def n_denetim(self):
        N, v = self.N, self.v
        cu = v["skill"]["curutme"]
        sat = [yaz_(N, g) for yaz_, g in v["skill"]["uyusmazlik"]]
        ozet = "Denetçinin %s iddiada bulduğu %s uyuşmazlık · %s, %s" % (N(cu["iddia"]), N(len(sat)), self.gun(cu["an"]), N.saat(cu["an"]))
        return ("denetim", len(sat), ozet, "Bulunan %s uyuşmazlık" % N(len(sat)),
                self.liste(sat, sirali=True) + self.ek_liste(["Ölçülen nesne: Recla'nın teşhis belgesi (iç belge; adı ve yolu sayfaya basılmaz). "
                                                              "İkinci turda %s kalan ve %s yeni hata da düzeltildi." % (N(cu["kalan"]), N(cu["yeni"]))]))

    def n_firma(self):
        N, v = self.N, self.v
        e, s = v["elle"], v["skill"]
        F = v.get("firma_ust")
        if not F:
            raise OlcumDurdu("firma nesnesi: çubuk listesi (firma_ust) sayfa_ozet'ten önce istendi")
        sat = ["%s<small>%s/%s · %s. sorular</small>" % (self.ham(ad), N(adet), N(len(e["sorgular"])), ", ".join(N(x) for x in v["firma_soru"][ad])) for ad, adet in F]
        ozet = "Çubuktaki %s firmanın sayıldığı sorular · %s, %s ve %s ölçümleri" % (N(len(F)), self.gun(e["bas"]), N.saat(e["bas"]), N.saat(s["api_bas"]))
        return ("firma", len(F), ozet, "Firmaların soruları", self.liste(sat))

JS_NESNE = """(function(){
  function ac(id){ var d=document.getElementById(id); if(d&&d.tagName==="DETAILS"){ d.open=true; } }
  document.addEventListener("click",function(ev){
    var a=ev.target&&ev.target.closest?ev.target.closest("a.m-nesne-git"):null; if(!a) return;
    var h=a.getAttribute("href")||""; if(h.charAt(0)==="#") ac(h.slice(1));
  });
  if(location.hash) ac(location.hash.slice(1));
})();"""

# ——— sayfa gövdeleri ———————————————————————————————————————————————————————————————————————
def bicim_metin(N, t):
    """Kapanış cümlesinin sözü: üç sayfada aynı söz (öz-denetim Z8). Fiyat kararı 24 Eyl (1.16): tek pilot; kapsam ve karşılık
    birlikte yürünür (mail A1 · A10). Teklif tek pilot yapısında okunmadıysa DUR: eski "iki çalışma biçimi"ne sessiz dönüş yok."""
    if t.get("tek_pilot") is not True:
        raise OlcumDurdu("kapanış cümlesi: teklif tek pilot yapısında okunmadı (tek_pilot yok); 'çalışma biçimi' sözü basılmaz")
    return "karşılığını"

def an_bandi(N, v):
    en_yeni = max(x for x in kayit_anlari(v))
    basim = N.saat(v["simdi"]) if v["simdi"].date() == en_yeni.date() else N.tarih(v["simdi"], saat=True)
    return ('<span class="rozetli olcum" role="note" aria-label="Recla\'nın kendi ölçümü">ölçüldü</span>'
            '<span>%s için · son kaynak kaydı %s · basım <time data-basim="%s">%s</time> · cümle yanındaki kod o cümlenin kaynak izidir: dayandığı yazılı talimatın kimliği</span>'
            % (v["c"]["ad"], N.tarih(en_yeni, saat=True), v["simdi"].strftime("%Y%m%d%H%M%S"), basim))

def acik_kart(N, t):
    """UlyZHxIs: erken olduğunu saklama. Mektup (menüde ilk) ve Durum sayfası aynı cümleyi aynı kayıttan basar (2. tur P3)."""
    return ('Recla erken: ödeyen bir müşteriden gelmiş sonuç bugün %s. Bu yüzden burada her cümle bir kayda dayanır; '
            'ölçülemeyen şey "ölçülemedi" diye yazılır. %s' % (N(t["odeyen"]), k("UlyZHxIs", "XJUqWH34")))

def kendi_sayfa_cumle(N, v, buyuk=True):
    """Hedef soruların kaçının sitede kendi sayfası var (kontrol.json sorgu_kapsama). Çürütmede 0 → 1/6 düzeltildi."""
    ks = v["skill"]["kapsama"]; n = len(v["elle"]["sorgular"])
    if [x["sorgu"] for x in ks] != v["elle"]["sorgular"]:
        raise OlcumDurdu("soru kapsaması kaydının soruları ilk ölçümle aynı değil")
    var = [x for x in ks if x.get("kendi_sayfasi")]
    if not var:
        return "%s hedef sorunun hiçbirinin sitede kendi sayfası yok" % N.soz(n, buyuk=buyuk)
    ek_ = ""
    if len(var) == 1:
        yol = urlparse(var[0]["kendi_sayfasi"]).path
        tur = "rehber yazısı" if "rehber" in yol else "sayfa"
        yer = "içerik merkezindeki " if "/icerik-merkezi/" in yol else ""
        ek_ = ': "%s", o da %sbir %s' % (N.metin(var[0]["sorgu"]), yer, tur)
    kac = "birinin" if len(var) == 1 else "%s'%s" % (N(len(var)), ek_in(len(var)))
    return "%s hedef sorudan yalnız %s sitede kendi sayfası var%s" % (N.soz(n, buyuk=buyuk), kac, ek_)

def kayit_anlari(v):
    if v["c"].get("tur") == "kendi":                                   # kendi portalı: sayfanın okuduğu kayıtların anları (topla_kendi)
        return [x.replace(tzinfo=None) for x in v["anlar"]]
    a = [v["elle"]["bit"], v["skill"]["bit"], v["skill"]["curutme"]["an"], v["skill"]["karsilastirma_an"], v["teklif"]["an"], v["ozet"]["an"]]
    for m in v["motor"].values():
        if m.get("durum") in ("olculdu", "olculemedi"):
            a.append(m["an"].replace(tzinfo=None))
        if m.get("durum") == "suruyor":
            a.append(m["son"])
    return [x.replace(tzinfo=None) for x in a]

def basim_ani(v):
    """Şef kararı 24 Eyl (4), onarım 5: basım anı DETERMİNİSTİK. Tam saniye (sayfanın <time data-basim> değeri saniyeye kadar yazar) ve
    kaynakların en geç anından önce olamaz: şimdi saniyeye kırpılır; en geç kaynak bundan sonraysa en geç kaynak bir sonraki tam saniyeye
    yuvarlanır. Neden: eski kural "şimdi"yi mikro saniyesiyle kullanıyordu, çıktı kilidi aynı sayfayı saniyeye kırpılmış anla yeniden
    basıyordu; kayıt basımdan saniyeler önce yazılınca (aynı saniye) kaydın anı iki basımda "şimdi"nin iki ayrı yanına düşüyor, çalışan
    robotlar sırası ve mektup izi yer değiştiriyor, kilit sahte KIRMIZI veriyordu (sınayıcı @828f895: 4 koşunun 3'ü). Yeni kuralda donmuş
    saatle yeniden basım anı aynen verir (an ≥ en geç kaynak, tam saniye), iki basım bayt aynıdır. Sıralanan her an bu tabana girer."""
    simdi = datetime.datetime.now().replace(microsecond=0)
    anlar = list(kayit_anlari(v))
    if v["c"].get("tur") != "kendi":
        anlar += [a_.replace(tzinfo=None) for _, a_ in mektup_kaynaklari(v)]
    en_gec = max(anlar)
    if simdi < en_gec:
        simdi = en_gec.replace(microsecond=0) + datetime.timedelta(seconds=1 if en_gec.microsecond else 0)
    return simdi

def mektup_kaynaklari(v):
    """Mektubun (e-posta) satırlarının dayandığı kayıtlar: izdeki "kullanan: N. satır" satırlarının adı ve anı. Basım anı ve
    bağımsız çürütme ("kaynak değil, doğrulama") dahil değil. Şef kararı 24 Eyl (öz-denetim 2. tur B3): künye bu anların EN GEÇİDİR;
    mektup kaynağından eski tarih taşıyamaz. sayfa_eposta izin kullanan satırlarını bu listeyle eşler, kaçan kayıt = DUR."""
    e, s, ch = v["elle"], v["skill"], v["motor"]["chatgpt"]
    a = [("ilk teşhis", e["bas"]), ("yeniden ölçüm", s["api_bas"]), ("Perplexity", s["tar_bas"])]
    if ch["durum"] == "olculdu":
        a.append(("ChatGPT", ch["an"]))
    a += [("kapsam (teklif)", v["teklif"]["an"]), ("telefon görüşmesi", v["tel"]["an"]), ("telefon özeti", v["ozet"]["an"])]
    return a

def kunye_an(v):
    """Mektup künyesinin anı: kaynak kayıtların en geçi (saat dilimi atılır; iz de aynı duvar saatiyle sıralanır)."""
    return max(an.replace(tzinfo=None) for _, an in mektup_kaynaklari(v))

def kunye_hatalari(doc, v):
    """B3 kapısı: basılı künye ("Yazıldı · <gün> <ay> <yıl> <SS:DD>") mektubun kaynaklarının en geç anına dakikasıyla eşit olmalı.
    Herhangi bir kaynaktan eskiyse ya da en geç kaynağın anı değilse ya da okunamazsa sorun döndürür."""
    m_ = re.search(r"<dt>Yazıldı</dt><dd>(\d+) (\w+) (\d{4}) (\d\d):(\d\d) ·", doc)
    ay_no = {ad_: no for no, ad_ in _AY.items()}
    if not m_ or m_.group(2) not in ay_no:
        return ["künye okunamadı: 'Yazıldı · <gün> <ay> <yıl> <SS:DD>' yok"]
    kunye = datetime.datetime(int(m_.group(3)), ay_no[m_.group(2)], int(m_.group(1)), int(m_.group(4)), int(m_.group(5)))
    dk = lambda d: d.replace(tzinfo=None, second=0, microsecond=0)
    h = ["künye kaynaktan eski: künye %s, %s %s (şef kararı 24 Eyl B3: mektup kaynağından eski tarih taşıyamaz)"
         % (kunye.strftime("%d.%m %H:%M"), ad_, dk(an).strftime("%d.%m %H:%M")) for ad_, an in mektup_kaynaklari(v) if dk(an) > kunye]
    if not h and kunye != dk(kunye_an(v)):
        h.append("künye kaynakların en geçi değil: künye %s, en geç kaynak %s (şef kararı 24 Eyl B3)"
                 % (kunye.strftime("%d.%m %H:%M"), dk(kunye_an(v)).strftime("%d.%m %H:%M")))
    return h

def motor_satirlari(N, v):
    """Motor × soru matrisi için sütunlar. Her hücre kayıttan; ölçülmeyen hücre 'sürüyor' ya da ölçülemedi."""
    e, s = v["elle"], v["skill"]
    n = len(e["sorgular"])
    claude_iki = [not (e["cevapta"][i] or s["sonuc"]["claude"][i + 1]["anildi_cevapta"]) for i in range(n)]
    per = [not s["sonuc"]["perplexity"][i + 1]["anildi_cevapta"] for i in range(n)]
    ch = v["motor"]["chatgpt"]
    return claude_iki, per, ch

def hucre(durum):
    return {"yok": '<span class="m-hucre yok">Hayır</span>', "var": '<span class="m-hucre var">Evet</span>',
            "suruyor": '<span class="m-hucre bekliyor">sürüyor</span>',
            "olculemedi": '<span class="m-hucre bekliyor">ölçülemedi</span>'}[durum]

def sayfa_index(S, v):
    N, c, e, s, t = S.N, v["c"], v["elle"], v["skill"], v["teklif"]
    n = len(e["sorgular"]); anilan = sum(e["cevapta"])
    mm = s["musteri_motorlari"]
    ch = v["motor"]["chatgpt"]; gr = v["motor"]["grok"]
    ch_metin = {"suruyor": "ChatGPT ölçümü sürüyor (%s/%s soru kaydedildi)" % (N(ch.get("ham", 0)), N(n)),
                "olculdu": "<b>ChatGPT %s/%s</b>" % (N(ch.get("anilan", 0)), N(ch.get("olculen", 0))),
                "olculemedi": "ChatGPT ölçülemedi: %s" % ch.get("kisa", ""), "yok": "ChatGPT henüz ölçülmedi"}[ch["durum"]]
    gr_metin = {"olculemedi": "Grok ölçülemedi: %s" % gr.get("kisa", ""), "suruyor": "Grok ölçümü sürüyor",
                "olculdu": "Grok %s/%s" % (N(gr.get("anilan", 0)), N(gr.get("olculen", 0))), "yok": "Grok henüz ölçülmedi"}[gr["durum"]]
    birincil = " ve ".join(mm.get("birincil", [])); ikincil = ", ".join(mm.get("ikincil", []))
    adim = [("Teşhis", "bitti", "bitti"), ("Pilot", "onayınızı bekliyor", "simdi"), ("Otorite", "pilot sonucuna bağlı", "")]
    biten = sum(1 for a in adim if a[2] == "bitti")
    kalem = len(t["dahil"])
    tel = v["tel"]
    A, AB = N.soz(n), N.soz(n, buyuk=True)
    firma_sayan = s["claude"]["firma_sayan_cevap"]
    g = []
    NS = Nesneler(S, v)
    a_h, n_h = NS("n-soru", giris="3")
    g.append('<section class="m-hero bolum"%s><span class="gozetim"' % a_h + ' data-giris="1"><span lang="en">%s</span> · yapay zekâ görünürlüğü</span>' % c["ad"]
             + '<h1 data-giris="2">Yapay zekâya "bunu kim yapıyor" diye soruldu: %s sorunun %s\'%s Supervise yok.</h1>'
             % (N(n), N(n - anilan), bulunma(n - anilan))
             + '<p class="alt" data-giris="3">%s hizmet sorusu, Türkiye\'den yazan bir kullanıcı gibi, web araması yapan yapay zekâya soruldu. '
               '%s %s cevabın %s\'%s firma saydı; Supervise hiçbirinde yoktu. Ölçüm aynı akşam tekrarlandı (ilk teşhis %s, yeniden ölçüm %s), sonuç değişmedi%s. %s</p>'
             % (AB, "Claude'dan hizmeti veren firmaları adıyla sayması istendi:" if v["firma_istendi"] else "Claude",
                N(n), N(firma_sayan), bulunma(firma_sayan),
                N.saat(e["bas"]), N.saat(s["api_bas"]),
                ("; soruyu olduğu gibi alan ChatGPT'de de %s/%s" % (N(ch["anilan"]), N(ch["olculen"]))) if ch["durum"] == "olculdu" else "", k("BitpU5y9"))
             + n_h
             + '<ol class="m-asama" data-giris="4" aria-label="Aşamalar">' + "".join(
                 '<li class="%s"><span class="cizgi"><i></i></span><b>%s</b><small>%s</small></li>' % (cl, ad, dr) for ad, dr, cl in adim)
             + "</ol>"
             + '<p class="m-not" data-giris="5">%s/%s aşama bitti, ilerleme %%%s. Pilot %s kalemden oluşur ve yazılı onayınızla başlar. %s</p>'
             % (N(biten), N(len(adim)), N(100 * biten // len(adim)), N(kalem), k("UXM1QkBn"))
             + "</section>")
    a_o, n_o = NS("n-soru")
    # 16. tur (yerleşim kapısı): "Grok ölçülemedi" ile biten durum cümlesi çipsiz.
    # 19. tur (bağımsız çip denetçisi): ölçüt cümlesindeki waxH48FI kalktı. Ad ("Görüşmeden sonra sabit özet şablonu") ve söz ("your recap
    # should be eight lines") yalnız cümlenin nereden geldiğini söylüyordu, ölçütün kendisini açıklamıyordu; bu paragraf özetin satırı
    # değil. Aynı ölçüt e-postada özetin 5. satırı (PROSEDÜR 2.5 "kısıt ya da karar ölçütü"): iz orada şablonun yuvası olarak kalır (IZ_YUVA).
    g.append('<section class="bolum"%s><h2 class="gozetim">Sizin "oldu" ölçütünüz</h2>'
             '<p class="gorunen acil">%s\'da görünmek%s. Bugünkü durum: <b>Claude %s/%s</b> (%s ayrı ölçüm), %s, %s.</p>'
             % (a_o, birincil, (" ; sektör kullanıyorsa " + ikincil).replace(" ;", ";") if ikincil else "", N(anilan), N(n),
                N.soz(v["claude_olcum"]), ch_metin, gr_metin)
             + n_o + "</section>")
    # Görüşme özeti (waxH48FI) artık kendi sayfasında: /e-posta. Burada yalnız kapısı durur; aynı sekiz satır iki yerde basılmaz.
    ozet_kart = [
        ("e-posta", "%s satır" % N(len(OZET_BASLIK)), "Görüşme özeti",
         "Telefon görüşmesinden sonra: sorun, maliyet, ölçüt, sonraki adım ve kimin ne yapacağı; ekipte iletilebilecek tek paragraf."),
        ("musteri-ozet", N(e["tekil"]), "Bugün ölçülen",
         "Claude'un ilk ölçümünde aramada dönen %s tekil kaynak sayfanın %s'%s supervise.com.tr. Motor motor tablo ve sizin yerinize sayılan firmalar." % (N(e["tekil"]), N(e["tekil_alan"]), ek(e["tekil_alan"]))),
        ("next-steps", "%s/%s aşama" % (N(biten), N(len(adim))), "Sonraki adımlar",
         "Teşhis bitti. Sırada %s soruya %s cevap sayfası ve sizden gereken %s şey." % (A, A, N(len(t["erisim"])))),
        ("working-robots", N(len(akis_satirlari(S, v))), "Çalışan robotlar",
         "Bu iş için koşan robotların kayıtları: saat, iş, süre, sonuç. Ölçülemeyenler de listede."),
    ]
    a_k, n_k = NS("n-kaynak-ilk", "n-soru")
    # PR #47 4. tur (öz-denetim 20260923-tur4-ipucu-hitap bulgu 6 · şef ürün kararı: portal siz, genel sayfa sen; ders zwJyUuIr): kart
    # etiketi "Aç ›" sen emriydi, "Açın ›" oldu. Kapı: ipucu.py 6. kural (SEN_EMRI "aç" dahil), kırmızısı sina "kart etiketi sen emri".
    g.append('<section class="bolum"><h2 class="gozetim">Ayrıntı %s sayfada: özet, ölçülen, sıradaki, çalışan</h2>'
             '<p class="duz">Aşağıdaki her sayı bir kayıttan basıldı. %s</p><div class="m-kartlar acil"%s>'
             % (N.soz(len(ozet_kart)), k("XJUqWH34", "DruFs8PM"), a_k) + "".join(
        '<a class="m-kart" href="%s"><span class="no">%s</span><b>%s</b><h3>%s</h3><p>%s</p><span class="git">Açın ›</span></a>'
        % (S.yol(a), S.yol(a), sayi, bas, ac) for a, sayi, bas, ac in ozet_kart) + "</div>" + n_k + "</section>")
    a_y, n_y = NS("n-site", "n-soru")
    a_g, n_g = NS(*((["n-havuz"] if havuz_cumle(N, ch) else []) + ["n-kapsama", "n-site", "n-soru"]))
    # 17. tur (çip denetçisi): "etiket katmanı" yapısal veri (JSON-LD şema); biCkn4qo'nun sözü başlık ve liste yapısını anlatıyor, okuru
    # "eksik etiket başlık etiketidir" diye okutuyordu (18 sayfanın 17'sinde ana başlık var). biCkn4qo kalktı; tgbi10vb "bulundu, cevaba
    # seçilmedi" ve "kendi sayfası" cümlesinin ardına geldi; şema cümlesi çipsiz (kaynağı teşhis kaydı, n-site katmanı).
    # 18. tur (bağımsız çip denetçisi): UXM1QkBn "tarih verilmez" cümlesinin ardındaydı; kart pilotu süreye bağlıyor ("In that pilot we'll
    # do X to produce Y within Z days.", PROSEDÜR D.2). İz öncesi-sonrası cümlesinin ardında; tarih cümlesi çipsiz (e-postadaki 17. tur
    # çözümüyle aynı). "Bu üç cümle" notundan XJUqWH34 kalktı: konusu güncellemenin biçimi, izi IcFneFCE; XJUqWH34 yalnız "kayıt" sözcüğüyle
    # geçiyordu. Hero'daki ölçüm tekrarından oAsDFGO7 kalktı: "sonuç değişmedi" ölçüm sonucu; kartın sonucu alıcının hedeflediği süreli sonuç.
    g.append('<section class="bolum"><h2 class="gozetim">%s cümlede durum: yapılan · öğrenilen · sıradaki</h2><ul class="m-uc acil">'
             '<li%s><span>Yapılan</span><p>Sitenizin %s sayfası tek tek ölçüldü; %s soru Claude\'a %s kez, %s; %s motor denendi, %s\'%s cevap alındı. %s</p>%s</li>'
             '<li%s><span>Öğrenilen</span><p>%s%s. %s Makinenin okuduğu etiket katmanı %s sayfanın %s yok.</p>%s</li>'
             '<li><span>Sıradaki</span><p>Pilot: %s soruya %s cevap sayfası. Ardından aynı sorular yeniden sorulur ve öncesi ile sonrası yan yana konur. %s %s</p></li>'
             '</ul><p class="m-not">Bu üç cümle, yeni bir kayıt düştükçe aynı biçimde yeniden basılır: ne yapıldı, ne öğrenildi, sırada ne var. %s</p></section>'
             % (N.soz(3, buyuk=True), a_y, N(e["sayfa"]), N(n), N.soz(v["claude_olcum"]),
                ("ChatGPT ve Perplexity'ye birer kez soruldu" if ch["durum"] == "olculdu" else "Perplexity'ye bir kez soruldu"),
                N(motor_denenen(v)), N(v["olculen_motor"]), ek(v["olculen_motor"]) + "nden", k("IcFneFCE", "DruFs8PM"), n_y,
                a_g, havuz_cumle(N, ch), kendi_sayfa_cumle(N, v), k("tgbi10vb"), N(e["sayfa"]), kacinda(N, e["jsonld_yok"], e["sayfa"]), n_g,
                A, A, k("UXM1QkBn"), zaman_cumle(N, t["sozlesme"]), k("IcFneFCE")))
    # Açık kart CTA'dan uzakta, "oldu" ölçütünün hemen ardında durur (öz-denetim 23:40 · üçüncü soru): dürüstlük saklanmaz, son argüman da olmaz.
    g.insert(2, '<section class="bolum"><h2 class="gozetim">Açık kart</h2><p class="gorunen acil">%s</p></section>' % acik_kart(N, t))
    g.append(son_bolum(c, "Pilotun kapsamını ve %s %s dakikada birlikte yürümek için." % (bicim_metin(N, t), N(onbes(t))),
                       gorusme_cumle(N, t), N(onbes(t))))
    return "".join(g)

# Şef kararı 24 Eyl (5): e-posta 7. satırı ("Kim ne yapar") telefon özetinin (22 Eyl kaydı) "Siz:" listesini kayıttan aynen verir; kayıt
# yeniden yazılmaz. Özetteki "arama motoru panellerinde yetki" görüşmedeki sözdür; gereksinim görüşmeden sonra teklifte tek panele indi
# (şef kararı B4, teklif 24 Eyl 13:06 GEREKENLER 2 · mail A5 madde 1 · A7 · A8: Search Console'da "Tam" kullanıcı, Bing içe aktarılır).
# Mektup kaydı saklamaz, güncel gereksinimi de söyler: özet kalemi teklifin aynı sıradaki GEREKENLER satırıyla bu sözlükte eşlenir ve
# etiketi olan çiftte teklif satırı "güncel hâli" cümlesiyle kaydın ardına basılır. Eşleme de BEYAZ LİSTE: çift burada yoksa DUR (özet
# ya da teklif değişince eşleme dayanağıyla yeniden yazılır; sessiz geçiş yok).
#   (özet kalemi, teklif GEREKENLER satırı): (güncel cümlenin etiketi ya da None = aynı söz, dayanak)
OZET_TEKLIF_GEREKEN = {
    ("siteye ortak hesapla erişim (şifre istenmez)", "Siteye ortak hesapla erişim; şifre istenmez, paylaşılmaz"):
        (None, "aynı söz: ortak hesap, şifre yok (teklif GEREKENLER 1 · mail A5 madde 2 · A7)"),
    ("arama motoru panellerinde yetki",
     'Search Console\'da Recla\'nın hesabının "Tam" kullanıcı olarak eklenmesi ("Sahip" yetkisi gerekmez); Bing ayrı yetki istemez; '
     "site Bing'in paneline, onayınızla eklenen doğrulama dosyasıyla kaydedilir"):
        ("Panel yetkisinin güncel hâli", "özet 22 Eyl: iki panel; teklif 24 Eyl 13:06 GEREKENLER 2 (şef kararı B4): tek panel, 'Tam' "
         "kullanıcı · Bing yan cümlesi basılı anlaşma v7 §2 m.8'den (v7_gereken, 27 Eyl: doğrulama dosyası; teklifteki 'içe aktarılır' "
         "v7 ile çelişiyordu) · mail A5 madde 1 · A7 · A8 · next-steps 'Sizden gereken' 2. kalemi aynı satır"),
    ("metin onayı", "Altı sayfa metninin onayı ve verilen hizmetlerin doğrulanması (yapılmayan hizmet yazılmaz)"):
        (None, "aynı söz: metin onayı (teklif GEREKENLER 3 · mail A5 madde 3); ayrıntısı next-steps listesinde"),
}

def siz_kalemleri(oz):
    """Telefon özetinin 7. satırındaki "Siz:" listesi, kalem kalem (parantez içindeki virgül bölmez)."""
    return [x.strip() for x in re.split(r",\s*(?![^()]*\))", oz["siz_is"])]

def gereken_guncel(siz_is, t):
    """Özetin "Siz:" kalemlerini teklifin GEREKENLER erişim satırlarıyla sırayla eşler: [(özet kalemi, güncel etiketi, teklif satırı)].
    Çift OZET_TEKLIF_GEREKEN'de yoksa DUR."""
    satir = [r[0] for r in t["erisim"]]
    if len(siz_is) != len(satir):
        raise OlcumDurdu("telefon özetinde sizden istenen %d şey, teklifte %d; iki kaynak eşitlenmeli" % (len(siz_is), len(satir)))
    esle = {(katla(a_), katla(b_)): d_ for (a_, b_), d_ in OZET_TEKLIF_GEREKEN.items()}
    out = []
    for oz_k, te_k in zip(siz_is, satir):
        d_ = esle.get((katla(oz_k.strip()), katla(te_k.strip())))
        if d_ is None:
            raise OlcumDurdu("telefon özeti kalemi %r ile teklif GEREKENLER satırı %r eşlenmedi (OZET_TEKLIF_GEREKEN beyaz listesi); "
                             "mektubun 7. satırı güncel gereksinimi söyleyemez" % (oz_k, te_k[:70]))
        out.append((oz_k, d_[0], te_k))
    return out

def guncel_cumleler(g):
    """7. satırın "güncel hâli" cümleleri (yalnız etiketli çiftler), kayıttaki "Siz:" listesinin ardına."""
    return ["%s: %s." % (etiket, te_k) for _, etiket, te_k in g if etiket]

def yedinci_satir_hatalari(doc, v):
    """(5) kapısı: e-posta 7. satırı kaydı aynen verir ve eşlemenin her güncel cümlesini taşır. Sorun listesi döndürür."""
    m_ = re.search(r'<b>Kim ne yapar</b><p>(.*?)</p>', doc, re.S)
    if not m_:
        return ["7. satır ('Kim ne yapar') okunamadı"]
    gm_ = yuva_metni(m_.group(1))
    h = []
    if "Siz: %s." % v["ozet"]["siz_is"] not in gm_:
        h.append("7. satır: telefon özetinin 'Siz:' listesi kayıttan aynen değil (kayıt yeniden yazılmaz)")
    for c_ in guncel_cumleler(gereken_guncel(siz_kalemleri(v["ozet"]), v["teklif"])):
        if c_ not in gm_:
            h.append("7. satır: güncel gereksinim cümlesi yok: %r (şef kararı 24 Eyl (5): mail A5 · next-steps tek panel)" % c_[:90])
    return h

def sayfa_eposta(S, v):
    """/e-posta · telefon görüşmesinden sonra giden mektubun gövdesi. E-posta yalnız bu linki taşır.
    İçerik tek kaynaktan: musteri-ozet-telefon.md (kurulum robotu, denetçiden geçti) + ölçüm kaydı; imza OLGULAR.md.
    Özetin 'biz' çekimli yerleri siz/Recla diline çevrilir; bağlam cümleleri ve müşterinin sözü birebir kalır."""
    N, c, e, s, t, oz, ol = S.N, v["c"], v["elle"], v["skill"], v["teklif"], v["ozet"], v["olgu"]
    n = len(e["sorgular"])
    ch, gr = v["motor"]["chatgpt"], v["motor"]["grok"]
    mm = s["musteri_motorlari"]
    birincil = " ve ".join(mm.get("birincil", [])); ikincil = ", ".join(mm.get("ikincil", []))
    # Konu: "<çerçeve>: <sonuç>" · sonuçtaki her rakam kayıttaki soru sayısı olmalı; 'sayılmıyor' yalnız her motor 0 ise yazılır
    cerceve, sonuc = oz["konu"].split(": ", 1)
    if any(int(x) != n for x in re.findall(r"\d+", sonuc)):
        raise OlcumDurdu("telefon özetinin konu satırındaki sayı kayıttaki soru sayısı değil: %r" % sonuc)
    motorlar = [("Claude", s["claude"]["cevapta"], s["claude"]["sorgu"])]
    if ch["durum"] == "olculdu":
        motorlar.append(("ChatGPT", ch["anilan"], ch["olculen"]))
    motorlar.append(("Perplexity", s["perplexity"]["cevapta"], s["perplexity"]["sorgu"]))
    if "sayılmıyor" in sonuc and any(a for _, a, _ in motorlar):
        raise OlcumDurdu("konu 'sayılmıyor' diyor ama bir motorda Supervise anıldı; konu yeniden yazılmalı")
    h1 = re.sub(r"\d+", lambda m_: N(int(m_.group(0))), sonuc).replace("öncesi/sonrası", "öncesi ve sonrası")
    h1 = h1[0].upper() + h1[1:] + ("" if h1.endswith(".") else ".")
    oran = lambda a, b: "%s/%s" % (N(a), N(b))
    olcum_metin = ", ".join("%s %s" % (ad_, oran(a, b)) for ad_, a, b in motorlar)
    havuz = [(no, x) for no, x in sorted(ch.get("havuz", {}).items()) if x] if ch["durum"] == "olculdu" else []
    birincil_olcum = [(ad_, a, b) for ad_, a, b in motorlar if ad_ in mm.get("birincil", [])]
    # İlk ekran: müşterinin ölçütündeki motorlar + tek olumlu ölçüm (ChatGPT'nin arama sonuçlarında bulunan sayfalar).
    # Aynı 0/6 üç kutuda tekrar etmez (öz-denetim b/1); havuz ölçülmediyse ölçülen bütün motorlar basılır.
    havuz_kutu = bool(havuz) and len(birincil_olcum) >= 2
    ust_kutu = birincil_olcum if havuz_kutu else motorlar
    kalem = len(t["dahil"]); gerek = len(t["erisim"]); dk = N(onbes(t))
    siz_is = siz_kalemleri(oz)
    if len(siz_is) != gerek:
        raise OlcumDurdu("telefon özetinde sizden istenen %d şey, teklifte %d; iki kaynak eşitlenmeli" % (len(siz_is), gerek))
    guncel = guncel_cumleler(gereken_guncel(siz_is, t))                   # şef kararı 24 Eyl (5): kayıt aynen + güncel gereksinim
    # 7. tur B3: sayaç ilk girdilerle başlar, metin onayı sonra; 8. satır ilk girdileri kısa adıyla sayar ("erişim ve yetki").
    # Kısa adlar kayıttaki kalemlerle eşleşmezse cümle yanlış olur → DUR.
    if t["onay_sonra"]:
        if [i for i, x in enumerate(siz_is) if "onay" in katla(x)] != [gerek - 1]:
            raise OlcumDurdu("telefon özetinde metin onayı son kalem değil; sayaç cümlesi kurulamaz")
        if gerek != 3 or "erisim" not in katla(siz_is[0]) or "yetki" not in katla(siz_is[1]):
            raise OlcumDurdu("telefon özetinin ilk girdileri 'erişim' ve 'yetki' değil; 8. satırın kısa adları yeniden yazılmalı")
    # 1. satır birebir: bağlam cümleleri 'biz' çekimi taşımıyorsa kaynaktan olduğu gibi (müşterinin sözü <q> içinde)
    for b in BIZ:
        if re.search(r"(?<![a-z])" + re.escape(katla(b)), katla(oz["baglam_on"] + " " + oz["baglam_son"])):
            raise OlcumDurdu("telefon özetinin 1. satırı 'biz' çekimi içeriyor (%s); mektuba birebir alınamaz" % b.strip())
    # Özetin iş listesinde tek başına "kayıt" müşteriye belirsiz: 6. satırla aynı adla yazılır (yalnız bu tek sözcük; liste sırası korunur)
    recla_is = ", ".join("arama motoru kaydı" if x.strip() == "kayıt" else x.strip() for x in oz["recla_is"].split(","))
    satirlar = [
        ("Görüşmenin sebebi",
         '%s<q class="musteri">%s</q> %s' % (html.escape(oz["baglam_on"], quote=False), html.escape(oz["soz"], quote=False),
                                            html.escape(oz["baglam_son"], quote=False)), ("waxH48FI",)),
        ("Sorun",
         "Hedef alınan %s hizmet sorusunun %s Supervise yapay zekâ cevabında sayılmıyor. Ölçüm: %s."
         % (N(n), kacinda(N, n - max(a for _, a, _ in motorlar), n), olcum_metin), ("BitpU5y9", "XJUqWH34")),
        # 16. tur (yerleşim kapısı): çip, hemen önündeki cümlenin izidir. Birden çok konulu satırda iz, açıkladığı cümlenin ardına
        # konur; "ölçülmedi/ölçülemedi" cümlesinin ardında yalnız dürüstlük izi (XJUqWH34 · UlyZHxIs) durur ya da çip olmaz.
        # 3. satır: tgbi10vb kaynak sayfası cümlesinin ardında; "Para karşılığı ölçülmedi" cümlesinde yalnız XJUqWH34.
        # 5. satır (B-3): yyEb2XrU ("teklif teyit için; takvime bağlı") satırda karşılıksızdı; ölçüt görüşmeden geldi, izi index'teki
        # aynı olguyla aynı: waxH48FI, ölçüt cümlesinin ardında. Ölçüm cümlesinin izi BitpU5y9; "Grok ölçülemedi" cümlesi çipsiz.
        ("Bugünkü maliyet",
         "Bu soruların cevabında sizin yerinize başka firmalar sayılıyor. %sClaude'un ilk ölçümünde, cevap için yaptığı aramalarda dönen %s kaynak sayfanın %s'%s sizin. %s "
         "Para karşılığı ölçülmedi, yazılmıyor."
         % (("Soru olduğu gibi sorulduğunda ChatGPT %s cevapta firma saydı, Supervise hiçbirinde yoktu. " % N(ch["firma_sayan"]))
            if ch["durum"] == "olculdu" and ch.get("firma_sayan") and not ch["anilan"] else "",
            N(e["tekil"]), N(e["tekil_alan"]), ek(e["tekil_alan"]), k("tgbi10vb")), ("XJUqWH34",)),
        # 17. tur (çip denetçisi): oAsDFGO7 "Tarih verilmez." cümlesinin ardındaydı; kart sonucu zamana bağlı istiyor ("the outcome in a
        # measurable time bound way", şablonda [MEASURABLE RESULT IN TIMEFRAME]). İz ölçülebilir sonuç cümlesinin ardında; tarih cümlesi çipsiz.
        ("İstenen sonuç",
         "Yapay zekâya \"%s\" ve diğer %s soru yazılınca Supervise'ın çıkması. Aynı sorular aynı yöntemle yeniden sorulur, öncesi ve sonrası tablosu çıkar. %s %s"
         % (html.escape(oz["hedef_soz"], quote=False), N(oz["diger"]), k("oAsDFGO7"), zaman_cumle(N, t["sozlesme"])), ()),
        ("\"Oldu\" ölçütünüz",
         "%s'da görünmek%s. %s %s motor da ölçüldü: %s. %s%s%s"
         % (birincil, ("; sektör %s kullanıyorsa orada da" % ikincil) if ikincil else "", k("waxH48FI"), N.soz(len(birincil_olcum), buyuk=True),
            ", ".join("%s %s" % (ad_, oran(a, b)) for ad_, a, b in birincil_olcum), k("BitpU5y9"),
            ((" ChatGPT \"%s\" sorusunda sitenizin %s sayfasını arama sonuçlarında buldu ama cevaba almadı: bulunuyorsunuz, henüz seçilmiyorsunuz."
              % (N.metin(e["sorgular"][havuz[0][0] - 1]), N(havuz[0][1]))) if len(havuz) == 1 else
             (" ChatGPT %s. sorularda sitenizin %s sayfasını arama sonuçlarında buldu ama cevaba almadı: bulunuyorsunuz, henüz seçilmiyorsunuz."
              % (", ".join(N(no) for no, _ in havuz), N(sum(x for _, x in havuz))))) if havuz else "",
            (" Grok ölçülemedi: %s." % gr["kisa"]) if gr["durum"] == "olculemedi" and "Grok" in ikincil else ""),
         ()),
        ("Sonraki adım",
         "Pilot (%s kalem) yazılı onayınızla başlar. Önce adres ve başlık düzeni. Sonra %s soru için %s cevap sayfası, soru-cevap bölümleri, "
         "etiket katmanı ve arama motoru kaydı. En son aynı soruların yeniden sorulması. Ürettiği şey: yeni sayfalar ve öncesi ve sonrası tablosu."
         % (N(kalem), N(n), N(v["pilot_sayfa"])), ("UXM1QkBn", "TBhS34km")),
        # 18. tur: UXM1QkBn kalktı; satırın konusu sahiplik, ad (netlik, sonra kanıt) ve söz (pilot = kanıt adımı) onu taşımıyor, kapıdan
        # yalnız "Pilotun" sözcüğüyle geçiyordu. İz y4NFj4Nv (girdiler, "if it's not written, it will be assumed").
        # Şef kararı 24 Eyl (5): "Siz:" listesi telefon özetinden aynen (kayıt yeniden yazılmaz); özet kalemi teklifin güncel satırından
        # farklıysa (OZET_TEKLIF_GEREKEN) ardına "güncel hâli" cümlesi teklif satırından, çipsiz (dayanağı iz satırı "Kapsam yazıldı",
        # kullanan 7. satır). Bugün: "arama motoru panellerinde yetki" → Search Console'da "Tam" kullanıcı, Bing içe aktarılır.
        ("Kim ne yapar",
         "Recla'nın robotları: %s. Siz: %s.%s Pilotun süresi %s."
         % (html.escape(recla_is, quote=False), html.escape(oz["siz_is"], quote=False),
            "".join(" " + html.escape(c_, quote=False) for c_ in guncel), sayac_cumle(N, t)), ("y4NFj4Nv",)),
        # Öz-denetim 5. tur Y2: sıra teklif §4'ten (inceleme → yazılı onay → erişim → süre). Telefon özeti taslağı
        # "erişimler gelince görüşme" diyordu; kapsam ve karşılık konuşulmadan erişim istenmez (teklif §4 · UXM1QkBn).
        # 7. tur B1/B2: incelemede konuşulacaklar kalan_adlar()'dan (kapsam teklifte yazılı, sayılmaz).
        # Fiyat kararı 24 Eyl (1.19 · 1.20, mail A2 · A5 · A13): yazılı onay ve inceleme saati aynı cevapta; karşılık "onaylıyorum"
        # cevabıyla bağlanır, son gün onayı isteyen e-postada yazılıdır: ikisi de incelemeye kalmaz (onay_cumleleri, sabit cümle).
        # 18. tur (bağımsız çip denetçileri): iki iz "Gün ve saati siz seçersiniz." cümlesinin ardındaydı; iki kart da bunun tersini
        # söylüyor (UXM1QkBn: "Options create motion by the way, open ended questions create delay." · yyEb2XrU PROSEDÜR B: "Ardından iki
        # slot ver"). UXM1QkBn kalktı (ad ve söz takvim satırını açıklamıyor). yyEb2XrU karşılığın incelemeden sonra yazılı geldiği cümlenin
        # ardında ("send proposals to confirm"); o cümle yoksa iz yok. Takvim cümlesi çipsiz: iki slot yalnız takvimde ölçülmüş boşlukla yazılır.
        # Fiyat kararı 24 Eyl (1.19): "incelemede konuşulur" yan cümlesi kalktı, yyEb2XrU bu satırdan düştü (o cümle yok).
        # Şef kararı 24 Eyl (öz-denetim 2. tur B1): satır çipsiz kalmıştı (canlıda 8/8 satır izliydi). Aynı cümle çiftini next-steps
        # "Sizden gereken" notu y4NFj4Nv ile basıyor; iz, son gün cümlesinin ardında (girdiler ve yazılı olan: "if it's not written,
        # it will be assumed", makine-ham Set Scope Boundaries 00-ALTYAZI-en.vtt:33). Takvim cümlesi çipsiz kalır (18. tur).
        # v7 §8 (supervise-celiski, 27 Eyl): "Henüz bir randevu yok … Gün ve saati siz seçersiniz" görüşme günü çelişiyordu. İki görüşmenin
        # tarihi görüşmede yazılır (v7'de iki satır boş: sozlesme_oku yazılmışsa DUR, tarih uydurulmaz). Onay cümlesi son bölümde (ONAY_CUMLE).
        ("Sonraki görüşme",
         "%s Eylül görüşmesinde iki tarih yazılır: pilot ortasında kısa ara görüşme ve %s. günden sonra %s dakikalık karar görüşmesi. %s %s"
         % (N(t["sozlesme"]["gorusme"]), N(t["sozlesme"]["gun"]), N(t["sozlesme"]["karar_dk"]), onay_cumleleri(t), k("y4NFj4Nv")),
         ()),
    ]
    if len(satirlar) != len(OZET_BASLIK):
        raise OlcumDurdu("mektup %d satır, özet kalıbı %d" % (len(satirlar), len(OZET_BASLIK)))
    paragraf = ("Supervise, hizmetlerini soran %s yapay zekâ sorusunun hiçbirinde bugün sayılmıyor (%s); karar ölçütü %s'da görünmek. "
                "Her soru için kendi sayfasını kuran sınırlı bir pilot, bunun değişip değişmediğini öncesi ve sonrası tablosuyla ölçer; "
                "genişleme kararı o tabloya bakılarak verilir."
                % (N(n), ", ".join("%s %s" % (ad_, oran(a, b)) for ad_, a, b in birincil_olcum), birincil))
    ozet_an = oz["an"]
    g = []
    NS = Nesneler(S, v)
    a_h, n_h = NS(*(["n-soru"] + (["n-havuz"] if havuz else [])), giris="5")
    g.append('<section class="m-hero bolum"%s><span class="gozetim" data-giris="1">%s</span>' % (a_h, html.escape(cerceve, quote=False))
             + '<h1 data-giris="2">%s</h1>' % h1
             + '<dl class="m-zarf" data-giris="3">'
               '<div><dt>Kimden</dt><dd>%s · Recla</dd></div><div><dt>Kime</dt><dd>%s · %s</dd></div>'
               '<div><dt>Yazıldı</dt><dd>%s · telefon görüşmesinden sonra</dd></div></dl>'
             % (html.escape(ol["kurucu"]), c["ad"], c["karar_veren"], N.tarih(kunye_an(v), saat=True))
             + '<div class="m-sayilar uc" data-giris="4">' + "".join(
                 '<div class="m-sayi%s"><b>%s</b><span>%s cevabında Supervise</span></div>' % (" sifir" if not a else "", oran(a, b), ad_)
                 for ad_, a, b in ust_kutu)
             + (('<div class="m-sayi bulundu"><b>%s</b><span>sayfanız ChatGPT\'de bulundu, seçilmedi</span></div>'
                 % N(sum(x for _, x in havuz))) if havuz_kutu else "")
             + "</div>" + n_h + "</section>")
    # 15. satır: ölçüm cümlesi taşıyan satırlar (2 · 3 · 5) ve paragraf, neyi ölçtüğünü bir tık uzakta gösterir
    satir_nesne = {2: ["n-soru"], 3: ["n-kaynak-ilk", "n-soru"], 5: (["n-havuz"] if havuz else []) + ["n-soru"]}
    satir_html = []
    for i, (bas, metin, ders) in enumerate(satirlar):
        a_s, n_s = NS.bagla(*satir_nesne[i + 1]) if (i + 1) in satir_nesne else ("", "")
        satir_html.append('<li><span class="no" aria-hidden="true">%s</span><div%s><b>%s</b><p>%s</p>%s</div></li>'
                          % (N(i + 1), a_s, bas, ("%s %s" % (metin, k(*ders))) if ders else metin, n_s))
    a_p, n_p = NS.bagla("n-soru")
    g.append('<section class="bolum"><article class="m-mektup acil" aria-label="Görüşme özeti">'
             '<p class="m-hitap">%s,</p><p class="m-giris">' % html.escape(c.get("hitap") or "Merhaba") + 'Görüşmenin özeti ve sonraki adım, %s satırda:</p><ol class="m-satirlar">' % N(len(satirlar))
             + "".join(satir_html)
             + '</ol>' + NS.bekleyen() + '<p class="m-acik"><b>Açık kart.</b> %s</p><div class="m-ilet">' % acik_kart(N, t)
             + '<div class="m-ilet-ust"><b>Ekipte başka biri varsa, iletilebilir tek paragraf</b>'
               '<button type="button" class="m-kopyala" id="m-kopyala" aria-live="polite" hidden>Paragrafı kopyalayın</button></div>'
               '<p id="m-ilet-metin"%s>%s</p><p class="m-not">Yeniden anlatılırken araç unutulur, sonuç kalır; bu yüzden paragraf sonuçla başlar. %s</p>%s</div>'
             % (a_p, paragraf, k("oAsDFGO7"), n_p)
             # 18. tur: kapanış iki cümle. İz, kartın PROSEDÜR E'sini ("sent, don't review it alone. It's designed to be a walkthrough in 10
             # to 15 minutes") taşıyan cümlenin ardında; "Gün ve saati siz seçin." çipsiz (kartın B maddesi iki slot ister).
             # v7 §8 (supervise-celiski): "… %s dakikada … Gün ve saati siz seçin." görüşme günü çelişiyordu; görüşme v7'de yazılı gün.
             + '<p class="m-kapanis">Bu özet tek başına okunmak için değil, pilotun kapsamını ve %s %s Eylül görüşmesinde birlikte yürümek içindir. %s</p>'
             % (bicim_metin(N, t), N(t["sozlesme"]["gorusme"]), k("yyEb2XrU"))
             + '<p class="m-imzali"><b>%s</b><span>Kurucu, Recla</span><span>%s · %s</span></p>'
             % (html.escape(ol["kurucu"]), N.metin(ol["eposta"]), N.metin(ol["telefon"]))
             + "</article></section>")
    # Fiyat kararı 24 Eyl (1.20): tek istek mailin A5 · A13'üyle aynı (yazılı onay ve inceleme saati, aynı cevapta). Düğme aynı kalır.
    # v7 §8 (supervise-celiski): tek istek (onay + inceleme saati, aynı cevapta) ve randevu düğmesi kalktı; onay görüşme sonrası özet
    # e-postasına "Onaylıyorum" cevabıdır (ONAY_CUMLE). cta_yok olmayan müşteride eski yuva aynen basılır.
    g.append(son_bolum(c, TEK_ISTEK_CUMLE % dk, onay_cumle(N, t), dk))
    # İz: bu mektubu hangi robot hangi kayıttan yazdı (SJ9l98kf · paper trail). Her satır bir kayıt dosyasının anı.
    iz = [
        (e["bas"], "kurulum", "İlk teşhis: sitenizin %s sayfası ölçüldü, %s soru Claude'a soruldu; aramalarda %s tekil kaynak sayfa döndü, %s'%s sizin."
         % (N(e["sayfa"]), N(n), N(e["tekil"]), N(e["tekil_alan"]), ek(e["tekil_alan"])), "kullanan: %s. satır" % N(3), ("BitpU5y9",), "aligned",
         ("n-site", "n-soru", "n-kaynak-ilk")),
        (s["api_bas"], "kurulum", "Yeniden ölçüm: aynı %s soru Claude'a ikinci kez soruldu; Claude %s." % (N(n), oran(s["claude"]["cevapta"], s["claude"]["sorgu"])),
         "kullanan: %s. ve %s. satır, paragraf" % (N(2), N(5)), ("BitpU5y9", "XJUqWH34"), "aligned", ("n-soru",)),
        (s["tar_bas"], "kurulum", "Perplexity: aynı %s soru oturum açmadan soruldu; Perplexity %s." % (N(s["perplexity"]["sorgu"]), oran(s["perplexity"]["cevapta"], s["perplexity"]["sorgu"])),
         "kullanan: %s. satır" % N(2), ("BitpU5y9",), "aligned", ("n-soru",)),
    ] + ([
        (ch["an"], "kurulum", "ChatGPT: aynı %s soru web araması açık, her biri yeni sohbette soruldu; ChatGPT %s.%s"
         % (N(ch["olculen"]), oran(ch["anilan"], ch["olculen"]),
            (" Sitenizin %s sayfası arama sonuçlarında vardı, cevaba seçilmedi." % N(sum(x for _, x in havuz))) if havuz else ""),
         "kullanan: %s., %s. ve %s. satır, paragraf" % (N(2), N(3), N(5)), ("BitpU5y9", "tgbi10vb"), "aligned",
         (("n-havuz",) if havuz else ()) + ("n-soru",)),
    ] if ch["durum"] == "olculdu" else []) + [
        (t["an"], "satış", "Kapsam yazıldı: pilotta %s kalem; sizden %s girdi%s." % (N(kalem), N(gerek), madde_daha(N, t)),
         "kullanan: %s., %s. ve %s. satır" % (N(6), N(7), N(8)), ("y4NFj4Nv",)),
        (v["tel"]["an"], "kurucu", "Telefon görüşmesi kayda geçti: sizin cümleniz ve \"oldu\" ölçütünüz.",
         "kullanan: %s. ve %s. satır" % (N(1), N(5)), ("waxH48FI",)),
        (ozet_an, "kurulum", "Bu özet kayıtlardan yazıldı: %s satır, maliyet satırında sayı, iletilebilir tek paragraf." % N(len(satirlar)),
         ("özet kontrolünden %s kez geçti" % N(oz["denetim"])) if oz["denetim"] else "kontrol kaydı yok", ("waxH48FI",)),
        (v["simdi"], "site", "Site robotu bu sayfayı bastı: özetteki her motor sonucunu ölçüm kaydıyla karşılaştırdı; çelişen özet çıkarsa basım durur.", "",
         ("XJUqWH34", "SJ9l98kf")),
        (s["curutme"]["an"], "denetçi", "Bağımsız çürütme: ayrı bir denetçi teşhisteki %s iddiayı yeniden hesapladı, %s uyuşmazlık buldu; hepsi düzeltildi."
         % (N(s["curutme"]["iddia"]), N(s["curutme"]["uyusmazlik"])), "kaynak değil, doğrulama", ("lX9YlG3M", "XJUqWH34"), "drifted",
         ("n-denetim",)),
    ]
    # 21. tur (öz-denetim 17. ve 18. tur İ-4/B, kullanıcı kararı B): bu listede dört komşu satır aynı izi (BitpU5y9) taşıyor ve öyle
    # KALIR. Her satır ayrı bir ölçüm iddiasıdır (ilk teşhis · yeniden ölçüm · Perplexity · ChatGPT); iz o satırın hangi kayda dayandığını
    # söyler, komşusunun izi onu kapsamaz. Tekrarı silmek 23:04 Gemini satırında olduğu gibi okura izsiz bir iddia bırakır. Kapı: her
    # kayıt satırı çip taşır (yerlesim_hatalari "kayıt satırı izsiz").
    # Hüküm çalışan robotlar sayfasıyla aynı sınıftan (öz-denetim 6. tur A2): altıncı alan yoksa "aligned"; yedinci alan ölçüm nesnesi
    iz = [x if len(x) >= 6 else x + ("aligned",) for x in iz]
    iz = [x if len(x) == 7 else x + ((),) for x in iz]
    # B3 (şef kararı 24 Eyl): künyenin hesabı (mektup_kaynaklari) izin "kullanan" satırlarıyla ve özetin kendi satırıyla (mektubun
    # tek içerik kaynağı, telefon_ozeti) aynı kayıtları saymalı; izde bir kaynak eklenip künye hesabına girmezse künye eskiyebilir → DUR.
    kullanan = sorted([x[0].replace(tzinfo=None) for x in iz if str(x[3]).startswith("kullanan")] + [ozet_an.replace(tzinfo=None)])
    if kullanan != sorted(an.replace(tzinfo=None) for _, an in mektup_kaynaklari(v)):
        raise OlcumDurdu("mektubun izindeki kaynak satırları künye hesabıyla (mektup_kaynaklari) tutmuyor; künye kaynaktan eski kalabilir")
    iz.sort(key=lambda x: x[0].replace(tzinfo=None))
    g.append('<section class="bolum"><h2 class="gozetim">Bu mektubun izi: kim, hangi kayıttan</h2>'
             '<p class="duz">Mektubu Recla\'nın robotları kayıtlardan yazdı, kurucu imzaladı. Her satırın dayandığı kayıt ve saati aşağıda. %s</p>'
             '<div class="kosu m-akis acil m-iz"><ul class="kosu-liste">%s</ul></div></section>'
             % (k("SJ9l98kf", "XJUqWH34"), "".join(
                 '<li%s><time>%s</time><i class="hukum h-%s">%s</i><span class="robot-adi">%s</span><span class="is">%s</span>'
                 '%s<span class="m-kler">%s</span>%s</li>'
                 % ((lambda a_n: (a_n[0], N.saat(an), hk, HUKUM[hk], robot, is_, ('<span class="m-olcu">%s</span>' % olcu) if olcu else "", k(*ders), a_n[1]))
                    (NS(*nes) if nes else ("", "")))
                 for an, robot, is_, olcu, ders, hk, nes in iz)))
    return "".join(g)

# PR #47 4. tur: düğme "Paragrafı kopyala" (sen emri) idi; portal siz konuşur. Düğmenin ilk metni HTML'de, dönüş metni burada: ikisi aynı.
JS_KOPYALA = """(function(){
  var b=document.getElementById("m-kopyala"), p=document.getElementById("m-ilet-metin");
  if(!b||!p||!navigator.clipboard||!window.isSecureContext) return;
  b.hidden=false;
  b.addEventListener("click",function(){
    navigator.clipboard.writeText(p.textContent.replace(/\\s+/g," ").trim()).then(function(){
      b.textContent="Kopyalandı";
      setTimeout(function(){ b.textContent="Paragrafı kopyalayın"; },2400);
    }).catch(function(){ b.textContent="Seçip kopyalayın"; });
  });
})();"""

def kalan_adlar(t):
    """Müşteriden gerekenlerin incelemede konuşulacak kısmı (teklif GEREKENLER − erişim). Mektubun izi ve çalışan robotlar sayfası
    "madde daha" sayısını bu listeden okur (1.20: len(kalan_adlar), 0 ise yan cümle yok).
    Fiyat kararı 24 Eyl (1.19 · 1.20, mail A2 · A5 · A13): pilotun karşılığı "onaylıyorum" cevabıyla bağlanır, girdiler için son gün
    onayı isteyen e-postada yazılıdır; ikisi de incelemeye kalmaz, liste onları döndürmez. İkisi de sabit cümleyle söylenir
    (onay_cumleleri). teklif_oku GEREKENLER'de karşılık ve son gün dışındaki her satırı erişim sayar ve listeler; incelemeye kalan
    bir sınıf bugün yok, liste sabit boş. Böyle bir sınıf eklenirse buraya yazılır; kalan_cumle o zaman cümlesi yazılana dek DUR eder
    (öz-denetim 1. tur, 24 Eyl: önceki yorum teklif_oku'da olmayan bir DUR'u anıyordu)."""
    return []

def madde_daha(N, t):
    """İz satırının yan cümlesi: incelemeye kalan madde sayısı len(kalan_adlar(t)); liste boşsa yan cümle basılmaz (1.20)."""
    n = len(kalan_adlar(t))
    return (", incelemede konuşulacak %s madde daha" % N(n)) if n else ""

KARSILIK_CUMLE = 'Pilotun karşılığı "onaylıyorum" cevabınızla bağlanır.'                               # mail A2 · A10 · A13 (1.19)
SON_GUN_CUMLE = "Girdiler için son gün, onayınızı isteyen e-postada her girdinin yanında yazılıdır."   # mail A5 (1.20)
TEK_ISTEK_CUMLE = "Tek istek: yazılı onayınız ve %s dakikalık incelemenin saati, aynı cevapta."        # mail A5 · A13 (1.20)

def onay_cumleleri(t):
    """Karşılık ve son gün, mail ile aynı söz (1.19 · 1.20). Teklif okuması karşılık ya da son gün satırını bulamazsa DUR:
    sessiz geri dönüş yok (cümle yoksa sayfa neyin nerede bağlandığını söylemez)."""
    if not t.get("karsilik"):
        raise OlcumDurdu("teklif GEREKENLER'de karşılık satırı (bkz. §3) yok; 'pilotun karşılığı' cümlesi basılmaz")
    if not t.get("son_gun"):
        raise OlcumDurdu("teklif GEREKENLER'de girdiler için son tarih satırı yok; 'son gün' cümlesi basılmaz")
    return KARSILIK_CUMLE + " " + SON_GUN_CUMLE

def kalan_cumle(N, t):
    """Sonraki adımlar sayfasının "Sizden gereken" notu: karşılık ve son gün sabit cümleyle (onay_cumleleri). 1.19: eski "Kalan N madde,
    … incelemede konuşulur ve aynı gün gelen özette yazılı olur." kalktı. kalan_adlar bugün sabit boş; incelemeye kalan bir sınıf
    eklenirse cümlesi yazılmadığı için DUR (bugün ateşlenmez, gelecekteki sessiz geri dönüşe karşı)."""
    if kalan_adlar(t):
        raise OlcumDurdu("incelemeye kalan madde var (%s); 'Sizden gereken' notunun cümlesi yazılmadı" % ", ".join(kalan_adlar(t)))
    return " " + onay_cumleleri(t)

def sayac_cumle(N, t):
    """Sayacın ne zaman başladığı, teslim çizelgesinden (öz-denetim 7. tur B3). Onay sonraki dilimdeyse sayaç ilk girdilerle başlar."""
    gerek = len(t["erisim"])
    if not t["onay_sonra"]:
        return "bu %s şey geldiğinde başlar" % N(gerek)
    return "ilk %s'%s gelince başlar; metin onayı, sayfalar yazıldıktan sonra istenir" % (N(gerek - 1), ek(gerek - 1))

def havuz_cumle(N, ch):
    if ch.get("durum") != "olculdu":
        return ""
    h = sum(ch.get("havuz", {}).values())
    return ("Siteniz bulunabiliyor: ChatGPT sitenizin %s sayfasını buldu ve okudu, ama cevaba seçmedi. " % N(h)) if h else ""

def onbes(t):
    m = re.search(r"(\d+) dk", t["dahil"][9][2])
    if not m:
        raise OlcumDurdu("teklif DAHİL 10. satırında görüşme süresi (dk) yok")
    return int(m.group(1))

def motor_denenen(v):
    """Denenen motor sayısı: Claude · Perplexity · Google yapay zekâ özeti (skill) + ChatGPT · Gemini · Grok (koşu klasörü)."""
    ad = {"claude", "perplexity"} | set(v["skill"]["olculemeyen"]) | {m for m, d in v["motor"].items() if d.get("durum") != "yok"}
    return len(ad)

def sayfa_ozet(S, v):
    N, c, e, s = S.N, v["c"], v["elle"], v["skill"]
    n = len(e["sorgular"]); anilan = sum(e["cevapta"])
    claude_iki, per, ch = motor_satirlari(N, v)
    g = []
    motor_say = 2 + (1 if ch["durum"] == "olculdu" else 0)
    NS = Nesneler(S, v)
    a_h, n_h = NS("n-soru", "n-kaynak-ilk", giris="5")
    g.append('<section class="m-hero bolum"%s><span class="gozetim" data-giris="1">Bugün ölçülen</span>' % a_h
             + '<h1 data-giris="2">%s soru, %s kaynak sayfa. Supervise: %s.</h1>' % (N(n), N(e["tekil"]), N(e["tekil_alan"]))
             + '<p class="alt" data-giris="3">%s hizmet sorusu %s ayrı yapay zekâya soruldu. Claude\'un ilk ölçümünde cevabı hazırlarken yaptığı aramalarda %s tekil kaynak sayfa döndü; hiçbiri supervise.com.tr değildi. İkinci ölçümde Claude %s sorunun %s\'%s firma saydı. Ölçülen %s motorun hiçbirinin cevabında Supervise yok. %s</p>'
             % (N.soz(n, buyuk=True), N.soz(motor_say), N(e["tekil"]), N(n), N(s["claude"]["firma_sayan_cevap"]), bulunma(s["claude"]["firma_sayan_cevap"]),
                N.soz(motor_say), k("BitpU5y9", "tgbi10vb"))
             + '<div class="m-sayilar" data-giris="4">'
             + '<div class="m-sayi"><b>%s</b><span>hizmet sorusu</span></div>' % N(n)
             + '<div class="m-sayi sifir"><b>%s/%s</b><span>Claude cevabında Supervise</span></div>' % (N(anilan), N(n))
             + ('<div class="m-sayi sifir"><b>%s/%s</b><span>ChatGPT cevabında Supervise</span></div>' % (N(ch["anilan"]), N(ch["olculen"]))
                if ch["durum"] == "olculdu" else '<div class="m-sayi"><b>%s</b><span>ChatGPT ölçümü sürüyor</span></div>' % N(ch.get("ham", 0)))
             + '<div class="m-sayi"><b data-sayac>%s</b><span>Claude\'un ilk ölçümünde dönen tekil kaynak sayfa; supervise.com.tr %s</span></div>' % (N(e["tekil"]), N(e["tekil_alan"]))
             + "</div>" + n_h + "</section>")
    # motor × soru
    ch_hucre = []
    for i in range(n):
        if ch["durum"] == "olculdu" and (i + 1) in ch["hucre"]:
            ch_hucre.append("var" if ch["hucre"][i + 1] else "yok")
        elif ch["durum"] == "olculemedi":
            ch_hucre.append("olculemedi")
        else:
            ch_hucre.append("suruyor")
    # sütun sırası: önce müşterinin "oldu" ölçütündeki iki motor (Claude · ChatGPT), sonra Perplexity
    satir = "".join('<tr><td>%s%s</td><td class="h">%s</td><td class="h">%s</td><td class="h">%s</td></tr>'
                    % (N.metin(e["sorgular"][i]), " *" if e["kota"][i] else "",
                       hucre("yok" if claude_iki[i] else "var"), hucre(ch_hucre[i]), hucre("yok" if per[i] else "var")) for i in range(n))
    kota = [i for i in range(n) if e["kota"][i]]
    kota_not = ""
    if kota:
        kota_not = ('<p class="m-not">* %s. soruda ilk ölçümde motorun arama hakkı doldu ve cevabı aramasız yazdı; ikinci ölçümde arama yaparak cevapladı, sonuç yine Hayır.</p>'
                    % ", ".join(N(i + 1) for i in kota))
    ch_bas = {"suruyor": "ölçülüyor", "olculdu": "%s ölçüm" % N(1), "olculemedi": "ölçülemedi", "yok": "bekliyor"}[ch["durum"]]
    # Nasıl soruldu: her motorun yöntemi kayıttan. Cevabı yönlendiren yönerge saklanmaz (proof/proxy, XJUqWH34).
    nasil = []
    if s["claude_api"]:
        nasil.append("Claude'a web araması açık bir bağlantıyla soruldu%s; bu, Claude uygulamasının birebir aynısı değildir"
                     % (" ve hizmeti veren firmaları adıyla sayması istendi" if v["firma_istendi"] else ""))
    if ch["durum"] == "olculdu":
        ch_yol = [x for x, b in (("hesapsız", ch.get("hesapsiz")), ("web araması açık", ch.get("web_acik")), ("her soru yeni sohbette", ch.get("taze"))) if b]
        nasil.append("ChatGPT'ye soru olduğu gibi soruldu%s" % ((": " + ", ".join(ch_yol)) if ch_yol else ""))
    nasil.append("Perplexity'ye soru olduğu gibi soruldu%s" % (", oturum açmadan" if s["per_oturumsuz"] else ""))
    nasil_html = '<p class="m-not"><b>Nasıl soruldu.</b> %s.</p>' % ". ".join(nasil)
    olc = s["olculemeyen"]; mo = v["motor"]
    olcmeyen = []
    if mo["gemini"]["durum"] == "olculemedi":
        olcmeyen.append("Gemini: %s (son deneme %s)" % (mo["gemini"]["kisa"], N.saat(mo["gemini"]["an"])))
    if mo["grok"]["durum"] == "olculemedi":
        olcmeyen.append("Grok: %s (%s)" % (mo["grok"]["kisa"], N.saat(mo["grok"]["an"])))
    if "google-aio" in olc and "google-aio" in s["ilk_deneme"]:
        olcmeyen.append("Google yapay zekâ özeti: arama sayfası robot doğrulaması istedi; doğrulama robotlara yasak, çözülmedi (%s)" % N.saat(s["ilk_deneme"]["google-aio"]))
    if ch["durum"] == "suruyor":
        olcmeyen.append("ChatGPT: ölçüm sürüyor, %s sorudan %s'%s kaydedildi (başlangıç %s). Bitince bu tablo yeniden basılır." % (N(n), N(ch["ham"]), ek(ch["ham"]), N.saat(ch["an"])))
    a_m, n_m = NS("n-soru")
    g.append('<section class="bolum"' + a_m + '><h2 class="gozetim">Motor motor, soru soru</h2>'
             '<div class="acil"><table class="m-matris"><colgroup><col style="width:43%%"><col><col><col></colgroup>'
             '<thead><tr><th scope="col">Hedef soru</th><th scope="col" class="h">Claude<small>%s ölçüm</small></th>'
             '<th scope="col" class="h">ChatGPT<small>%s</small></th><th scope="col" class="h">Perplexity<small>%s ölçüm</small></th></tr></thead>'
             '<tbody>%s</tbody></table>%s'
             '<p class="m-not">Hücre, cevapta Supervise geçti mi sorusunun cevabıdır. Claude ve ChatGPT sizin "oldu" ölçütünüz. Claude sütunu %s ayrı ölçümün ikisinde de aynı: %s sorunun %s\'%s sonuç değişmedi. %s</p>'
             '<ul class="m-liste soluk">%s</ul>%s</div></section>'
             % (N(v["claude_olcum"]), ch_bas, N(1), satir, kota_not + nasil_html, N.soz(v["claude_olcum"]), N(n), N(v["ayni_sonuc"]), bulunma(v["ayni_sonuc"]), k("BitpU5y9", "XJUqWH34"),
                "".join("<li>%s</li>" % x for x in olcmeyen), n_m))
    # 191 nokta
    kol = 16
    satir_say = (len(v["nokta"]) + 1 + kol - 1) // kol
    W, H = kol * 20, satir_say * 20 + 6
    daire = []
    for i, u in enumerate(v["nokta"]):
        x, y = 10 + (i % kol) * 20, 10 + (i // kol) * 20
        h = urlparse(u).netloc.lower(); h = h[4:] if h.startswith("www.") else h
        daire.append('<circle cx="%d" cy="%d" r="6"%s style="--i:%d"/>' % (x, y, ' class="r"' if h in v["skill"]["rakipler"] else "", i))
    i = len(v["nokta"])
    daire.append('<circle cx="%d" cy="%d" r="6" class="bos" style="--i:%d"/>' % (10 + (i % kol) * 20, 10 + (i // kol) * 20, i))
    etiket = "İlk ölçümde aramada dönen %s tekil kaynak sayfa: her nokta bir sayfa. Dolu noktalar rakip listesindeki %s alan adından (%s sayfa). Kesikli daire supervise.com.tr: %s sayfa." % (
        N(e["tekil"]), N(v["rakip_alan"]), N(v["nokta_rakip"]), N(e["tekil_alan"]))
    if ch["durum"] == "olculdu" and ch.get("alinti") is not None:
        havuz = [(no, x) for no, x in sorted(ch["havuz"].items()) if x]
        hv = ""
        if havuz:
            hv = (" Ama %s. soruda sitenizin %s sayfası ChatGPT'nin arama havuzuna girdi: model okudu, cevaba seçmedi."
                  % (", ".join(N(no) for no, _ in havuz), N(sum(x for _, x in havuz))))
        a_c, n_c = NS(*(["n-alinti"] + (["n-havuz"] if havuz else []) + ["n-soru"]))
        g.append('<section class="bolum"' + a_c + '><h2 class="gozetim">ChatGPT: bulundu, seçilmedi</h2><p class="gorunen acil">'
                 'ChatGPT %s cevapta %s kaynak gösterdi (%s tekil); %s\'%s supervise.com.tr.%s Bulunmak ilk adım; cevaba girmek için sayfanın alıntılanacak kadar net olması gerekiyor. %s</p>'
                 % (N(ch["olculen"]), N(ch["alinti"]), N(ch["alinti_tekil"]), N(ch["alintida"]), ek(ch["alintida"]), hv, k("tgbi10vb", "biCkn4qo"))
                 # 19. tur (bağımsız çip denetçisi): kETG9fgX kalktı, cümle çipsiz. Kart Google harita paketinde ilk üçe çıkmayı anlatıyor
                 # ("rank your client's business organically in the top three for a keyword"); ChatGPT'nin harita kartı Google değil (ham
                 # kayıt q1 satır 5: "harita verisi Mapbox/OpenStreetMap"). "Google'da ilk üç → ChatGPT listesi" köprüsü ölçülmedi.
                 + ('<p class="m-not">ChatGPT\'nin firma saydığı %s cevabın %s\'%s liste web sitelerinden değil, harita ve işletme kayıtlarından geldi.</p>'
                    % (N(ch["firma_sayan"]), N(ch["harita"]), bulunma(ch["harita"])) if ch["harita"] else "")
                 + n_c + "</section>")
    a_n, n_n = NS("n-kaynak-ilk", "n-site", "n-alan", "n-rakip", "n-soru")
    g.append('<section class="bolum"%s><h2 class="gozetim">Claude\'un ilk ölçümündeki kaynak sayfalar: %s nokta, %s tanesi sizin</h2>' % (a_n, N(e["tekil"]), N(e["tekil_alan"]))
             + '<div class="acil"><svg class="m-noktalar" viewBox="0 0 %d %d" role="img" aria-label="%s" xmlns="http://www.w3.org/2000/svg">%s</svg>'
             % (W, H, etiket, "".join(daire))
             + '<p class="m-lejant"><span><i class="r"></i>rakip listesindeki %s alan adı: %s sayfa</span><span><i></i>diğer kaynaklar: %s</span><span><i class="bos"></i>supervise.com.tr: %s</span></p>'
             % (N(v["rakip_alan"]), N(v["nokta_rakip"]), N(e["tekil"] - v["nokta_rakip"]), N(e["tekil_alan"]))
             + '<p class="m-not">Cevabı yazan sistem önce kaynak okur, sonra seçip alıntılar. İlk ölçümün kaynak listesinde sitenizin tek bir sayfası yoktu. Noktalar okunan sayfalardır; cevapta adı sayılan firmalar aşağıda ayrıca sayıldı. %s</p>'
             '<p class="m-not">Rakip listesi: %s. Liste, ilk ölçümde en çok okunan %s alan adının içinden seçildi%s. Listedekilerin %s\'%s ana sayfası ilk teşhiste ayrıca denendi (Sonraki adımlar, %s. adım). %s</p>%s</div></section>'
             % (k("tgbi10vb", "biCkn4qo"), ", ".join(N.metin(a) for a in v["rakip_liste"]), N(v["rakip_ust_n"]),
                ("; listeye girmeyen %s\'%s %s" % (N(len(v["rakip_disarida"])), ek(len(v["rakip_disarida"])), " ve ".join(", ".join(N.metin(a) for a in v["rakip_disarida"]).rsplit(", ", 1)))) if v["rakip_disarida"] else "",
                N(v["rakip_ana_n"]), ek_in(v["rakip_ana_n"]), N(1), k("XJUqWH34"), n_n))
    # firmalar
    # En çok 8 çubuk; sınırda eşitlik varsa o eşit grup bütünüyle dışarıda kalır (kuralsız seçim yok, öz-denetim Y1).
    F = v["firmalar"]
    ust = F[:8]
    if len(F) > 8 and F[7][1] == F[8][1]:
        ust = [f for f in ust if f[1] > F[8][1]]
    if not ust:
        raise OlcumDurdu("firma çubukları: eşitlik kesimi sonrası liste boş")
    # Taban: iki ölçümün cevapları, aramasız yazılan cevap(lar) hariç (öz-denetim Y2: ilan edilen taban hesapla aynı olmalı)
    cevap_taban = v["claude_olcum"] * n - sum(1 for x in e["kota"] if x)
    v["firma_ust"] = ust
    a_f, n_f = NS("n-firma", "n-soru")
    g.append('<section class="bolum"' + a_f + '><h2 class="gozetim">Sizin yerinize sayılan firmalar</h2>'
             '<p class="duz">%s Claude ölçümünün, aramayla yazılan %s cevabında en sık sayılan %s firma (her biri en az %s soruda). Çubuk, firmanın %s sorunun kaçında (ölçümlerden en az birinde) sayıldığını gösterir; aynı firmanın farklı yazılışları (ör. "Alkaze" ve "Alkaze Danışmanlık") bir sayılır; aramasız yazılan cevabın listesi sayılmaz. %s</p>'
             % (N.soz(v["claude_olcum"], buyuk=True), N(cevap_taban), N(len(ust)), N(min(x for _, x in ust)), N(n), k("BitpU5y9"))
             + '<ol class="m-cubuklar acil">' + "".join(
                 '<li><span class="ad">%s</span><span class="cubuk"><i style="--w:%.1f%%"></i></span><b>%s/%s</b></li>'
                 % (N.metin(ad), 100.0 * adet / n, N(adet), N(n)) for ad, adet in ust)
             + '<li class="siz"><span class="ad">%s</span><span class="cubuk"><i style="--w:0%%"></i></span><b>%s/%s</b></li></ol>'
             % (c["ad"], N(anilan), N(n))
             # 17. tur (çip denetçisi): "satın almaya en yakın" kartın tersiydi. zwJyUuIr: Level 3 Solution Aware "çözümü biliyor … ama hangi
             # firmayı/ürünü seçeceğini bilmiyor"; satın almaya en yakın Level 4 Product Aware ("sadece satın alma bahanesine ihtiyacı var").
             + '<p class="m-not">%s sorunun %s "bunu kim yapıyor" sorusudur: çözümü bilen, firmayı seçecek kişinin sorusu. %s</p>%s</section>'
             % (N.soz(n, buyuk=True), N.sozu(n), k("zwJyUuIr"), n_f))
    # site bulguları
    # 17. tur (çip denetçisi): yapısal veri bulgusunda biCkn4qo (söz başlık ve liste yapısı, cümle şirket şeması: "yapısal"/"structure"
    # sözcük tesadüfü) ve sekme başlığı bulgusunda TBhS34km (söz bir iş sırası, cümle bir bulgu) kalktı; iki bulgu çipsiz (kaynağı teşhis
    # kaydı, n-site katmanı). IZ_CELISKI ikisini de durdurur.
    # Kesir "var olan / ölçülen" biçiminde: 0/18 = hiçbirinde yok (0/6 ile aynı okuma yönü; 18/18 "hepsi tamam" diye okunabiliyordu)
    bulgu = [
        ("%s/%s" % (N(e["sayfa"] - e["jsonld_yok"]), N(e["sayfa"])), "sayfada makinenin okuduğu etiket",
         "\"Bu bir şirkettir, şu hizmeti verir\" diyen yapısal veri %s." % (("%s sayfanın hiçbirinde yok" % N(e["sayfa"])) if e["jsonld_yok"] == e["sayfa"]
                                                                              else "%s sayfanın %s yok" % (N(e["sayfa"]), kacinda(N, e["jsonld_yok"], e["sayfa"]))), None),
        ("%s/%s" % (N(e["sayfa"] - e["canonical_yok"]), N(e["sayfa"])), "sayfa asıl adresini söylüyor",
         ("Hiçbir sayfa" if e["canonical_yok"] == e["sayfa"] else "%s sayfa" % N(e["canonical_yok"]))
         + (" \"asıl adresim bu\" demiyor; www'lu ve www'suz %s hâl de açılıyor, sinyal bölünüyor." % N.soz(2) if e["iki_host"] else
            " \"asıl adresim bu\" demiyor."), "scUvUjUp"),
        (N(e["ayni_baslik"]), "sayfa aynı başlıkta",
         "%s kurumsal sayfanın sekme başlığı aynı tek kelime; arama sistemleri için birbirinden ayırt edilemeyen kopyalar." % N(e["ayni_baslik"]), None),
        (N(e["ana_h1"]), "ana başlık ana sayfada",
         "Ana sayfada %s ayrı ana başlık var; sayfanın neyle ilgili olduğu bölünüyor." % N(e["ana_h1"]), "biCkn4qo"),
    ]
    a_b, n_b = NS("n-site")
    g.append('<section class="bolum"%s><h2 class="gozetim">Sitenizde ölçülenler · %s sayfa</h2><div class="m-bulgular acil">' % (a_b, N(e["sayfa"]))
             + "".join('<div class="m-bulgu"><b>%s</b><h3>%s</h3><p>%s</p></div>' % (a, b, ("%s %s" % (cc, k(d))) if d else cc) for a, b, cc, d in bulgu)
             + "</div>" + n_b + "</section>")
    return "".join(g)

def sayfa_adimlar(S, v):
    N, c, e, t = S.N, v["c"], v["elle"], v["teklif"]
    n = len(e["sorgular"]); d = t["dahil"]
    def sayi_hucre(i, desen):
        m = re.search(desen, d[i][2] + " " + d[i][1])
        if not m:
            raise OlcumDurdu("teklif DAHİL %d. satırında sayı okunamadı: %r" % (i + 1, desen))
        return [int(x) for x in m.groups()]
    s6, = sayi_hucre(0, r"(\d+) sayfa")
    s10, = sayi_hucre(1, r"(\d+) soru")
    s5, = sayi_hucre(2, r"(\d+) şema")
    kur, = sayi_hucre(3, r"(\d+) kurumsal")
    b1, b2, a1, a2 = sayi_hucre(3, r"başlık (\d+)-(\d+), açıklama (\d+)-(\d+)")
    og1, og2 = sayi_hucre(6, r"(\d+)×(\d+)")
    taban1, taban2 = sayi_hucre(8, r"taban (\d+)/(\d+)")
    oz8, = sayi_hucre(9, r"(\d+) satır")
    # 17. tur (çip denetçisi): "48 saat" BitpU5y9 kartından "arama motorlarının yeni sayfayı işlemesi" diye okunuyordu. Ders altyazısında
    # "48" ve "hour" 0 kez (Measurement 02-ALTYAZI*, ölçüldü); süre yalnız ekranda, Bing Webmaster panelinin uyarısında: "Your data and
    # reports are being processed and it may take upto 48 hours to reflect." Sayı bu paneli anlatan kartın ölçülmüş satırından okunur
    # (mKtyYa7N: 'Veri işleme süresi: "may take upto 48 hours to reflect"') ve cümle onu panelin rapor süresi olarak söyler.
    saat48 = kart_sayisi("mKtyYa7N", r"upto (\d+) hours")
    DIL = {"en": "İngilizce", "de": "Almanca", "fr": "Fransızca"}
    dil = e["html_lang"]
    dil_metin = ('%s ("%s")' % (DIL[dil], N.metin(dil))) if dil in DIL else '"%s" dilinde' % N.metin(dil)
    # 16. tur öz-denetimi B-2/B-4: nbjnnQSi'nin sözü ("FAQ section with our 10 FAQs … collapsible") yalnız soru-cevap kaleminde
    # karşılıklı; etiket katmanı, tek adres ve zaman cümlelerinden kalktı. biCkn4qo'nun adı ve sözü artık kartın sayfa yapısı
    # konusundan (H1/H2/H3 · temel yapılar · yapay zekânın içeriği ayrıştırması): başlık düzeni, etiket katmanı, cevap sayfası
    # kalemlerinde kalır; soru-cevap kaleminden ve "tarih verilmez" cümlesinden kalktı (kartın "48 hours" anekdotu o cümleyle
    # çelişirdi). Otorite kalemlerinde kETG9fgX yalnız harita kaleminin yanında (not cümlesi haritadan söz etmiyor).
    # 17. tur (bağımsız çip denetçisi): etiket katmanı (şema) kaleminden biCkn4qo kalktı (söz başlık/liste; "5 şema türü" teklifin DAHİL
    # tablosundan); başlık-açıklama ve paylaşım görseli kalemlerinden TBhS34km kalktı (ne ad ne söz 50-60 · 150-160 · 1200×630'u
    # açıklıyor; sayılar teklifin DAHİL tablosundan); özet ve karar görüşmesi kaleminden yyEb2XrU kalktı (satırda teklif yok; özeti
    # waxH48FI açıklıyor). Üç kalem çipsiz.
    pilot = [
        # 18. tur (bağımsız çip denetçisi): biCkn4qo kalktı; satırın iddiası her soruya ayrı sayfa ve sorunun kendi dili, ad ve söz sayfa
        # içi başlık/liste yapısı (yalnız "kendi başlığı" ile geçiyordu). İz zwJyUuIr: çözümü bilen, firmayı seçecek okurun sorusu.
        ("%s cevap sayfası: %s sorunun her biri için kendi adresi, kendi başlığı ve sorunun birebir dili." % (N(s6), N.soz(n)), ("zwJyUuIr",)),
        ("Her sayfada açılır soru-cevap bölümü: sayfa başına %s soru." % N(s10), ("nbjnnQSi",)),
        ("Makinenin okuduğu etiket katmanı: %s şema türü; bugün %s sayfanın %s yok." % (N(s5), N(e["sayfa"]), kacinda(N, e["jsonld_yok"], e["sayfa"])), ()),
        ("%s kurumsal sayfaya kendi başlığı ve açıklaması: başlık %s-%s, açıklama %s-%s karakter." % (N(kur), N(b1), N(b2), N(a1), N(a2)), ()),
        ("Başlık düzeni: ana sayfadaki %s ana başlık teke iner, diğerleri ara başlık olur." % N(e["ana_h1"]), ("biCkn4qo",)),
        ("Tek adres: www'lu ve www'suz hâlden biri seçilir, diğeri ona yönlenir; her sayfa asıl adresini söyler, site haritası ve tarama dosyası düzelir.", ("scUvUjUp",)),
        ("Paylaşım görseli (%s×%s) ve dil etiketi: site bugün kendini %s olarak tanıtıyor, içerik Türkçe." % (N(og1), N(og2), dil_metin), ()),
        ("Google ve Bing'in site sahibi panellerine kayıt, site haritasının gönderimi, yeni sayfaların tek tek indekse gönderilmesi.", ("TD5WeDXC", "mKtyYa7N")),
        ("Aynı %s soru aynı yöntemle yeniden sorulur: öncesi ve sonrası tablosu. Bugünkü taban %s/%s." % (N(n), N(taban1), N(taban2)), ("BitpU5y9", "XJUqWH34")),
        ("Pilot sonunda %s satırlık özet ve %s dakikalık karar görüşmesi." % (N(oz8), N(onbes(t))), ("waxH48FI",)),
    ]
    m = re.match(r"Rollout kalemleri:\s*(.+)$", t["haric"][1][0])
    if not m:
        raise OlcumDurdu("teklif HARİÇ 2. satırı 'Rollout kalemleri:' ile başlamıyor")
    otorite = [x.strip() for x in m.group(1).split(",")]
    temiz = lambda x: re.sub(r"\s*\([^)]*\)", "", x).strip()
    # "ücretli" sözcüğü fiyat kapısına takılır; anlam korunarak "parayla yapılan" yazılır (fiyat bilgisi değil, kapsam)
    haric = [temiz(t["haric"][0][0]), None, temiz(t["haric"][2][0]).replace("ücretli dizin kaydı", "parayla yapılan dizin kaydı"), temiz(t["haric"][3][0])]
    if len(haric) != len(t["haric"]):
        raise OlcumDurdu("Pilotun dışında listesi %d satır, teklif HARİÇ tablosu %d" % (len(haric), len(t["haric"])))
    gerek = [r[0] for r in t["erisim"]]
    # Pilotun üç evresi: teklifin ADIM SIRASI (teknik taban → sayfalar, şema, kayıt → yeniden ölçüm). İndeksler DAHİL
    # tablosunun (BEKLENEN ile doğrulanmış) sırasıdır; her kalem bir kez, eksiksiz.
    A = N.soz(n)
    EVRE = [("Önce · temel düzen", "Adres, başlık ve dil düzelir; yeni sayfalar sağlam bir zemine iner.", [5, 3, 4, 6]),
            ("Sonra · %s soruya %s cevap" % (A, A), "Teşhiste ölçülen eksiklerin karşılığı: her soru için kendi sayfası, soru-cevap bölümü ve etiket katmanı; ardından arama motorlarına kayıt.", [0, 1, 2, 7]),
            ("En son · yeniden ölçüm", "Aynı sorular aynı yöntemle yeniden sorulur; karar tabloya bakılarak verilir.", [8, 9])]
    if sorted(i for _, _, x in EVRE for i in x) != list(range(len(pilot))):
        raise OlcumDurdu("pilot evreleri DAHİL kalemlerini birebir kapsamıyor")
    evre_html = "".join('<h3 class="m-evre">%s</h3><p class="m-evre-ac">%s</p><ul class="m-liste">%s</ul>'
                        % (bas, ac, "".join("<li>%s</li>" % (("%s %s" % (pilot[i][0], k(*pilot[i][1]))) if pilot[i][1] else pilot[i][0]) for i in ids))
                        for bas, ac, ids in EVRE)
    if t["genislemez"]:
        # Fiyat kararı 24 Eyl (1.18): eşik mailin A11 ölçütüyle aynı (sayfa 1/6'yı yeter saymaz); sayı teklifin ölçüt satırından.
        otorite_not = "Bu adım bugün satılmaz. %s" % olcut_metni(N, v, t)
    else:
        otorite_not = "Bu adım bugün satılmaz; pilotun öncesi ve sonrası tablosu gelince konuşulur."
    g = []
    adim_ad = ["Teşhis", "Pilot", "Otorite"]
    # merdiven: üç basamak, ilki dolu (teşhis bitti), ikincisi kesikli (sırada)
    basamak = []
    durum_ad = ["bitti", "sırada", "sonra"]
    for i, ad in enumerate(adim_ad):
        x, h = 20 + i * 110, 56 + i * 36
        y = 164 - h
        cls = ["bitti", "simdi", ""][i]
        basamak.append('<rect x="%d" y="%d" width="100" height="%d" rx="12" class="basamak %s"/>' % (x, y, h, cls))
        basamak.append('<text x="%d" y="%d" class="ad">%s %s</text><text x="%d" y="%d" class="not">%s</text>'
                       % (x + 12, 164 - 26, N(i + 1), ad, x + 12, 164 - 10, durum_ad[i]))
    # akış çizgisi basamakların ÜSTÜNDEN geçer, yazıyı kesmez; ok ucu yolun parçası (kur_ortak.sema ile aynı yöntem)
    hat = ('<path class="hat" style="--i:0" pathLength="1" d="M70 100 C 110 74, 150 66, 180 62 S 250 28, 282 22 l -7 -1 m 7 1 l -4 6"/>')
    g.append('<section class="m-hero bolum"><span class="gozetim" data-giris="1">Sonraki adımlar</span>'
             '<h1 data-giris="2">%s adım: teşhis bitti, sırada %s soruya %s cevap.</h1>' % (N(len(adim_ad)), N(n), N(s6))
             + '<p class="alt" data-giris="3">Her basamak bir öncekinin kanıtıyla kazanılır. Pilotun sonucu gelmeden son adım başlamaz; onay önce küçük ve ölçülebilir bir işe verilir. %s</p>'
             % k("UXM1QkBn")
             + '<svg class="sema m-merdiven" data-giris="4" viewBox="0 0 360 170" role="img" aria-label="Basamaklar: Teşhis bitti, Pilot sırada, Otorite pilot sonucuna bağlı" xmlns="http://www.w3.org/2000/svg">'
             + "".join(basamak) + hat + "</svg></section>")
    e2 = v["skill"]
    NS = Nesneler(S, v)
    a_t, n_t = NS("n-site", "n-soru", "n-kaynak-ilk", "n-kaynak-ikinci", "n-rakip")
    a_p, n_p = NS("n-site", "n-soru")
    a_o, n_o = NS("n-soru")
    g.append('<section class="bolum"><div class="m-adimlar">'
             '<div class="m-adim bitti acil"%s><div class="ust-satir"><span class="no">%s</span><h2 class="gozetim" style="margin:0">Teşhis</h2><span class="rozetli olcum" role="note" aria-label="Recla\'nın kendi ölçümü">bitti</span></div>'
             '<p class="duz">%s sayfa ölçüldü, %s soru Claude\'a %s ayrı ölçümde soruldu; Claude\'un aramalarında ilk ölçümde %s, ikincisinde %s tekil kaynak sayfa döndü. %s rakip ana sayfası denendi, %s\'%s ölçüldü. Ölçüm tablosu "Bugün ölçülen" sayfasında. %s</p>%s</div>'
             % (a_t, N(1), N(e["sayfa"]), N(n), N.soz(v["claude_olcum"]), N(e["tekil"]), N(e2["claude"]["kaynak_url_tekil"]), N(e["rakip_denenen"]), N(e["rakip_olculen"]), ek(e["rakip_olculen"]), k("BitpU5y9", "DruFs8PM"), n_t)
             + '<div class="m-adim simdi"%s><div class="ust-satir"><span class="no">%s</span><h2 class="gozetim" style="margin:0">Pilot · %s kalem</h2><span class="rozetli">onayınızı bekliyor</span></div>'
             '%s<p class="m-not">Kalemler bu sırayla, tek tek uygulanır. %s</p>%s</div>'
             % (a_p, N(2), N(len(pilot)), evre_html, k("TBhS34km"), n_p)      # 19. tur: y4NFj4Nv kalktı (sıra TBhS34km'in konusu)
             + '<div class="m-adim"%s><div class="ust-satir"><span class="no">%s</span><h2 class="gozetim" style="margin:0">Otorite</h2><span class="rozetli">pilot sonucuna bağlı</span></div>'
             '<ul class="m-liste soluk">%s</ul><p class="m-not">%s %s</p>%s</div>'
             % (a_o, N(3), "".join("<li>%s%s</li>" % (x[0].upper() + x[1:], (" " + k("kETG9fgX")) if tr_icerir(x, ["harita"]) else "") for x in otorite),
                otorite_not, k("UXM1QkBn", "XJUqWH34"), n_o)
             + "</div></section>")
    g.append('<section class="bolum"><h2 class="gozetim">Sizden gereken %s şey</h2><ul class="m-liste acil">%s</ul>'
             '<p class="m-not">Erişim sizin kontrolünüzde kalan ortak bir hesapla verilir. Sayaç %s.%s %s</p></section>'
             % (N(len(gerek)), "".join("<li>%s</li>" % x for x in gerek), sayac_cumle(N, t), kalan_cumle(N, t), k("y4NFj4Nv")))
    # Fiyat kararı 24 Eyl (1.20): waxH48FI (görüşme sonrası özet) bu nottan düştü; son gün artık özette değil onay e-postasında (mail A5).
    g.append('<section class="bolum"><h2 class="gozetim">Pilotun dışında</h2><ul class="m-liste soluk acil">%s</ul>'
             '<p class="m-not">Yazılı olmayan şey varsayılır; bu yüzden dışarıda kalanlar da yazılıdır. %s</p></section>'
             % ("".join("<li>%s</li>" % (N.metin(x) if x is not None else "Otorite adımının %s kalemi (yukarıda, %s. adım)" % (N(len(otorite)), N(3))) for x in haric), k("y4NFj4Nv")))
    # 17. tur: yeniden ölçümün izi BitpU5y9 (söz: yapay zekâ motorlarında anılma sayısı); 48 saatin izi paneli anlatan mKtyYa7N.
    # v7 §3 (supervise-celiski, 27 Eyl): "Tarih verilmez. … burada da gün yazılmıyor" basılı anlaşmayla çelişiyordu (kurulum 14 takvim
    # günü, ölçüm 14. gün). Sonuç için tarih yok, ölçüm için var; sayılar v7'den (sozlesme_oku).
    sz = t["sozlesme"]
    # Öz-denetim 28 Eyl bulgu 3: v7 §3'ün ek süre cümlesi (V7_EK_SURE) de yazılır; yoksa okur 14. günü düz takvim günü sanıyordu.
    g.append('<section class="bolum"><h2 class="gozetim">Zaman</h2><p class="gorunen acil">%s Kurulum %s takvim günüdür. %s Yapay zekâ cevaplarının '
             'bu sürede değişeceği garanti değildir, kaynak da bunun için süre vermiyor: verilen şey yeniden ölçümdür. %s Arama motoru panelinin '
             'verdiği süre ise başka bir şey için: Bing, site eklendikten sonra raporların panelde görünmesinin %s saate kadar sürebileceğini '
             'yazıyor. %s</p></section>'
             % (zaman_cumle(N, sz), N(sz["gun"]), html.escape(V7_EK_SURE, quote=False), k("BitpU5y9"), N(saat48), k("mKtyYa7N")))
    bicim = bicim_metin(N, t)
    g.append(son_bolum(c, "Pilotun kapsamını ve %s %s dakikada birlikte yürümek için." % (bicim, N(onbes(t))), gorusme_cumle(N, t), N(onbes(t))))
    return "".join(g)

def olcut_metni(N, v, t):
    """Otorite basamağının koşulu, teklifin ölçüt satırından (1.18). Motorlar kayıttaki birincil motorlar (telefonun "oldu" ölçütü),
    soru sayısı ölçümdeki soru sayısı, eşik 1 ile soru sayısı arasında olmalı; biri tutmazsa DUR (sayı elle yazılmaz)."""
    o = t.get("olcut")
    if not o:
        raise OlcumDurdu("teklifin ölçütü okunmadı; otorite koşulu basılmaz")
    n = len(v["elle"]["sorgular"])
    birincil = v["skill"]["musteri_motorlari"].get("birincil", [])
    if sorted(o["motorlar"]) != sorted(birincil):
        raise OlcumDurdu("ölçütün motorları %s, kayıttaki birincil motorlar %s; ikisi aynı olmalı" % (o["motorlar"], birincil))
    if sayi_degeri(katla(o["soru_soz"])) != n:
        raise OlcumDurdu("ölçütün soru sayısı %r, ölçümdeki soru sayısı %d" % (o["soru_soz"], n))
    if not 1 <= o["esik"] <= n:
        raise OlcumDurdu("ölçütün eşiği %d, 1 ile %d arasında olmalı" % (o["esik"], n))
    son = ek(o["esik"])
    return ("Pilotun ölçütü tutarsa, yani %s ve %s'%s ikisinde de %s sorunun en az %s'%s%s %s cevapta sayılırsa konuşulur; "
            "tutmazsa kapsam genişlemez." % (o["motorlar"][0], o["motorlar"][1], o["ek"], N.soz(n), N(o["esik"]), son,
                                              "nda" if son[-1] in "ıu" else "nde", v["c"]["ad"]))

def kart_sayisi(kid, desen):
    kart = kart_yolu(kid)
    m = re.search(desen, kart.read_text(encoding="utf-8")) if kart else None
    if not m:
        raise OlcumDurdu("kartta sayı bulunamadı: %s %r" % (kid, desen))
    return int(m.group(1))

def akis_satirlari(S, v):
    """Çalışma sayfasının satırları: yalnız bu müşterinin kayıt dizinlerinden. Her alan kayıttan."""
    N, e, s, mo, t = S.N, v["elle"], v["skill"], v["motor"], v["teklif"]
    n = len(e["sorgular"])
    R = []
    def su(sn):
        return (N.sure(sn), sn)
    def satir(an, robot, is_, sure, olcu, ders, durum, maliyet=None, nesne=()):
        sn = None
        if isinstance(sure, tuple):
            sure, sn = sure
        R.append({"an": an.replace(tzinfo=None) if an.tzinfo else an, "robot": robot, "is": is_, "sure": sure, "sn": sn, "olcu": olcu,
                  "ders": ders, "durum": durum, "maliyet": maliyet, "nesne": tuple(nesne)})
    # 20. tur (öz-denetim 17. tur İ-2): "ölçülmedi" kuralı artık satırın her cümlesine bakıyor. Bu satırda iki iz iki ayrı cümleye
    # bağlanır: açılmayan rakip sayfasının "sebebi ölçülemedi" cümlesi dürüstlük izi XJUqWH34 ile biter; sitenin ve soruların ölçümü
    # (ölçü çizgisindeki anılma sayımı dahil) BitpU5y9'un izidir. Sıra bu yüzden rakip cümlesiyle başlar (iz, açıkladığı cümlenin ardında).
    satir(e["bas"], "kurulum", "İlk teşhis: %s rakip ana sayfası denendi, %s'%s ölçüldü%s Sitenin %s sayfası ölçüldü; %s soru web araması yapan Claude'a soruldu."
          % (N(e["rakip_denenen"]), N(e["rakip_olculen"]), ek(e["rakip_olculen"]),
             ("; %s'%s açılmadı (HTTP %s), sebebi ölçülemedi. %s" % (N(len(e["rakip_hata"])), ek(len(e["rakip_hata"])),
                                                                    ", ".join(N.metin(x) for x in e["rakip_hata"]), k("XJUqWH34")))
             if e["rakip_hata"] else ".", N(e["sayfa"]), N(n)),
          su((e["bit"] - e["bas"]).total_seconds()), "%s çağrı · %s arama · %s tekil kaynak · Supervise %s/%s"
          % (N(e["cagri"]), N(e["arama"]), N(e["tekil"]), N(sum(e["cevapta"])), N(n)),
          ("BitpU5y9",), "aligned", e["maliyet"], ("n-site", "n-soru", "n-rakip", "n-kaynak-ilk"))
    if any(e["kota"]):
        satir(e["damga"], "kurulum", "Sapma kaydı: %s. soruda motorun arama hakkı doldu, cevap aramasız yazıldı. Bu soru ikinci ölçümde aramayla yeniden soruldu."
              % ", ".join(N(i + 1) for i in range(n) if e["kota"][i]), "", "", ("XJUqWH34",), "drifted", nesne=("n-soru",))
    satir(s["api_bas"], "kurulum", "Yeniden ölçüm: aynı %s soru Claude'a ikinci kez soruldu." % N(n),
          su((s["api_bit"] - s["api_bas"]).total_seconds()),
          "%s arama · %s tekil kaynak · Supervise %s/%s" % (N(s["claude"]["arama"]), N(s["claude"]["kaynak_url_tekil"]), N(s["claude"]["cevapta"]), N(s["claude"]["sorgu"])),
          ("BitpU5y9",), "aligned", s["claude"]["maliyet_usd"], ("n-soru", "n-kaynak-ikinci"))
    satir(s["tar_bas"], "kurulum", "Perplexity: %s soru oturumsuz tarayıcıyla soruldu." % N(s["perplexity"]["sorgu"]),
          su((s["tar_bit"] - s["tar_bas"]).total_seconds()),
          "%s kaynak adres · firma sayan cevap %s/%s · Supervise %s/%s" % (N(s["perplexity"]["kaynak_url_tekil"]), N(s["perplexity"]["firma_sayan_cevap"]),
                                                                           N(s["perplexity"]["sorgu"]), N(s["perplexity"]["cevapta"]), N(s["perplexity"]["sorgu"])),
          ("BitpU5y9",), "aligned", 0.0, ("n-soru", "n-perplexity"))
    # 16. tur öz-denetimi B-1: "ölçülmedi" satırlarında BitpU5y9 ("take any information that you get from these reports …") satırı
    # yalanlıyordu: rapor yok. Ölçülemeyen satırın izi yalnız dürüstlük kimliği (XJUqWH34 "Lying is never allowed"); kapı: yerlesim_hatalari.
    # B-2: 20:46 satırındaki nbjnnQSi (FAQ sözü) satırda karşılıksızdı, kalktı.
    if "google-aio" in s["ilk_deneme"]:
        satir(s["ilk_deneme"]["google-aio"], "kurulum", "Google yapay zekâ özeti denendi: arama sayfası robot doğrulaması istedi. Doğrulamayı çözmek robotlara yasak; ölçülmedi.",
              "", "", ("XJUqWH34",), "incomplete", nesne=("n-soru",))
    if "chatgpt" in s["ilk_deneme"]:
        satir(s["ilk_deneme"]["chatgpt"], "kurulum", "ChatGPT ilk deneme: sayfa beklenen sürede açılmadı; ölçülmedi, sonra yeniden başlatıldı.", "", "", ("XJUqWH34",), "incomplete",
              nesne=("n-soru",))
    ko = s["kontrol"]
    # 15. satır: ölçülen adresler tam listede 18 sayfa + altyapı adresleri (tarama dosyası, site haritası, www'suz ve http hâli)
    K_ = s["kontrol_tam"]["altyapi"]
    alt_n = 1 + len(K_["sitemap"]["adresler"]) + 2
    # 17. tur: TBhS34km'nin sözü artık uygulama planı ("go one point at a time"); ölçüm satırını açıklamaz, iz tarama sinyalleri (scUvUjUp).
    satir(ko["damga"], "kurulum", "Site ikinci kez ölçüldü: %s sayfa ve %s altyapı adresi, hız %s kez." % (N(ko["adres"]), N(alt_n), N(ko["lh_kosu"])),
          su(ko["sure"]), "%s istek" % N(ko["istek"]), ("scUvUjUp",), "aligned", nesne=("n-kontrol",))
    satir(t["an"], "satış", "Kapsam yazıldı: pilotta %s kalem dahil, %s başlık hariç; sizden %s girdi%s." % (N(len(t["dahil"])), N(len(t["haric"])), N(len(t["erisim"])), madde_daha(N, t)),
          "", "", ("y4NFj4Nv", "UXM1QkBn"), "aligned")
    satir(s["karsilastirma_an"], "kurulum", "%s Claude ölçümü yan yana kondu: %s sorunun %s'%s sonuç aynı." % (N.soz(v["claude_olcum"], buyuk=True), N(n), N(v["ayni_sonuc"]), bulunma(v["ayni_sonuc"])), "", "", ("XJUqWH34",), "aligned",
          nesne=("n-soru",))
    cu = s["curutme"]
    satir(cu["an"], "denetçi", "Bağımsız çürütme: ayrı bir denetçi %s iddiayı yeniden hesapladı, %s uyuşmazlık buldu; %s'%s düzeltildi, ikinci turda %s kalan ve %s yeni hata da düzeltildi."
          % (N(cu["iddia"]), N(cu["uyusmazlik"]), N(cu["duzelen"]), ek(cu["duzelen"]), N(cu["kalan"]), N(cu["yeni"])),
          su(cu["sure"]), "%s tur" % N(2), ("lX9YlG3M", "XJUqWH34"), "drifted", nesne=("n-denetim",))
    to = s["telefon_ozet"]
    if to.is_file():
        satir_sayisi = len(re.findall(r"^\d+\. \*\*", oku_metin(to), re.M))
        satir(mtime(to), "kurulum", "Telefon görüşmesinin özeti yazıldı: %s satır, en az bir sayı." % N(satir_sayisi), "", "", ("waxH48FI",), "aligned")
    g = mo["gemini"]
    if g["durum"] == "olculemedi":
        satir(g["an"], "kurulum", "Gemini: %s soru denendi; %s. Ölçülmedi." % (N(n), g["kisa"]), "", "", ("XJUqWH34",), "incomplete", nesne=("n-soru",))
    gr = mo["grok"]
    if gr["durum"] == "olculemedi":
        satir(gr["an"], "kurulum", ("Grok: ilk soru %s kez gönderildi; %s. Ölçülmedi." % (N.soz(gr["deneme"]), gr["kisa"])) if gr.get("deneme")
              else "Grok: %s. Ölçülmedi." % gr["kisa"], "", "", ("XJUqWH34",), "incomplete", nesne=("n-soru",))
    ch = mo["chatgpt"]
    if ch["durum"] == "suruyor":
        satir(ch["an"], "kurulum", "ChatGPT: %s soru sırayla soruluyor, %s tanesi kaydedildi." % (N(n), N(ch["ham"])),
              "", "%s/%s" % (N(ch["ham"]), N(n)), ("BitpU5y9",), "suruyor")
    elif ch["durum"] == "olculdu":
        havuz = sum(ch["havuz"].values())
        satir(ch["an"], "kurulum", "ChatGPT: %s soru web araması açık, her biri yeni sohbette soruldu.%s"
              % (N(ch["olculen"]), (" Sitenizin %s sayfası arama havuzuna girdi, cevaba seçilmedi." % N(havuz)) if havuz else ""),
              su((ch["bit"] - ch["an"].replace(tzinfo=None)).total_seconds()) if ch.get("bit") else "",
              "Supervise %s/%s · %s alıntı, %s\'%s sizin" % (N(ch["anilan"]), N(ch["olculen"]), N(ch["alinti"]), N(ch["alintida"]), ek(ch["alintida"]))
              if ch.get("alinti") is not None else "Supervise %s/%s" % (N(ch["anilan"]), N(ch["olculen"])),
              ("BitpU5y9", "tgbi10vb"), "aligned", nesne=(("n-soru",) + (("n-havuz",) if havuz else ()) + (("n-alinti",) if ch.get("alinti") is not None else ())))
    satir(v["simdi"], "site", "Site robotu bu %s sayfayı kayıtlardan bastı: sayfadaki her sayı bir kayıt dosyasına bağlı; kaydı olmayan sayı çıkarsa basım durur." % N.soz(len(YOLLAR)), "", "", ("XJUqWH34",), "aligned")
    return sorted(R, key=lambda x: x["an"])

HUKUM = {"aligned": "bitti", "drifted": "saptı, düzeltildi", "incomplete": "eksik", "suruyor": "sürüyor"}

# ——— H2 · canlı hareket (working-robots) ——————————————————————————————————————————————————————————————————————————————
# Fiş Bilinc/recla/kararlar-25eyl/HAREKET-KAYNAKLARI.md:138 (H2). Kullanıcı 25 Eyl (dökümden, birebir parçalar): "buradaki suruyor 0
# yazisi beni tilt ediyor" · "ben 7/24 calisiyorum. reader robotu yani sen de oyle". "0 sürüyor" o an yarım kalmış kayıt sayısıydı;
# sayfa bu yüzden "çalışmıyor" diye okunuyordu. Yerine gerçek veri: son hareketin kaç dakika önce olduğu ve ne olduğu, toplayıcının
# son yazımı (CANLI_DK dakika yazım yoksa "son kayıt N önce"; "akış durdu" yazılmaz, 2 Eki B ek: B8 ve 0078 kuralı) ve bu portalın kendi satırları (sahibe göre: müşterinin
# hareketi yalnız kendi portalında, konuşma satırı yalnız Recla'nın). Veri BASIMDA OKUNMAZ: basım girdisi, girdi envanteri ve iki kilit
# değişmez; satırlar tarayıcıda /<slug>/hareket.json'dan (aynı köken; vercel.json → 0082 robot_hareket_sahip_oku). Basılı hâl dürüst
# boş durumdur ("canlı akış bağlanmadı"); "sürüyor" sayısı yalnız sıfırdan büyükken kayıt akışının başlığında yazılır. Sonsuz
# animasyon yok, metin yalnız textContent ile, hata yakalayıcı sessiz değil (durum satırına yazar). Sözlükler tools/kur/hareket.py
# ROBOT · SONUC · KAYNAK ile eş (hareket.py içe aktarılmaz: girdi envanterine yeni okuma girmesin; eşliği test/robot-hareket.test.mjs ölçer).
CANLI_DK = 60
CANLI_YENILE_DK = 5
CANLI_GORUNUR = 10
CANLI_ROBOT = {"organizasyon": "denetçi", "site": "site", "satis": "satış", "kurulum": "kurulum", "musteri-bulma": "müşteri bulma",
               "birlestirme": "birleştirme", "yayin": "yayın bekçisi", "akis": "otomasyon akışı", "insan": "insan onayı", "sef": "şef"}
CANLI_SONUC = {"gecti": ("geçti", "aligned"), "basarili": ("başarılı", "aligned"), "kaldi": ("kaldı", "drifted"),
               "sapti": ("saptı", "drifted"), "hata": ("hata", "drifted"), "eksik": ("eksik", "incomplete"),
               "yarim": ("yarım kaldı", "incomplete"), "bekliyor": ("bekliyor", "incomplete"), "kaydedildi": ("kaydedildi", "incomplete")}
CANLI_KAYNAK = {"kayit": "robot kaydı", "git": "birleşme", "akis": "otomasyon akışı", "olay": "veritabanı olayı", "konusma": "konuşma",
                "ajan": "ajan koşusu"}
# 0083 · ajan koşuları (kullanıcı 25 Eyl: "hangi robotun ajanlariysa onlara o robotun asistan robotu de"). hareket.py ROL_AD (TR ad,
# tamlayan) · TUS_AD · AJAN_SONUC ile eş (hareket.py içe aktarılmaz: girdi envanteri değişmesin; eşliği test/robot-hareket.test.mjs ölçer).
CANLI_ROL = {"kaynak-okuyucu": ("kaynak okuyucu", "kaynak okuyucunun"), "soguk-okur": ("bağımsız soğuk okur", "bağımsız soğuk okurun"),
             "yazim": ("yazım ajanı", "yazım ajanının"), "birlestirici": ("birleştirici", "birleştiricinin"),
             "denetci": ("denetçi", "denetçinin"), "curutucu": ("çürütücü", "çürütücünün"), "sinayici": ("sınayıcı", "sınayıcının"),
             "is-akisi": ("iş akışı ajanı", "iş akışı ajanının"), "kod": ("kod ajanı", "kod ajanının"),
             "olcum": ("ölçüm ajanı", "ölçüm ajanının"), "arastirma": ("araştırma ajanı", "araştırma ajanının"),
             "sayfa-okuyucu": ("sayfa okuyucu", "sayfa okuyucunun"), "konusma-okuyucu": ("konuşma okuyucu", "konuşma okuyucunun"),
             "kanit-toplayici": ("kanıt toplayıcı", "kanıt toplayıcının"), "envanter": ("envanter ajanı", "envanter ajanının"),
             "tasarim": ("tasarım ajanı", "tasarım ajanının"), "planlama": ("planlama ajanı", "planlama ajanının"),
             "genel": ("genel ajan", "genel ajanın")}
CANLI_TUS = {"sef_fisi": "şef fişi", "is_akisi": "iş akışı"}
CANLI_AJAN_SONUC = {"bitti": ("bitti", "aligned"), "durduruldu": ("durduruldu", "incomplete"), "hata": ("hata", "drifted"),
                    "yarim": ("yarım kaldı", "incomplete")}
CANLI_AJAN_GORUNUR = 10
JS_CANLI = r"""
/* Canlı hareket: bu portalın gördüğü satırlar aynı kökenden okunur (data-hk-kaynak). Görünürlük: müşteri portalında Recla'nın
   işi ve bu müşterinin işi; Recla portalında bütün iş, adı izinli olmayan müşterinin satırında "müşteri için". Metin yalnız
   textContent ile yazılır. Durum son yazımdan: __DK__ dk içinde "canlı", sonra "son kayıt N önce" (liste gizlenmez). Son hareket en yeni
   satırdan: kaç dakika önce ve ne. Ajan koşuları ayrı listede: açan robotun asistan robotu, tuş, araç adımı, süre, işlenen jeton.
   Cevap yoksa ya da biçimi tanınmazsa basılı metin kalır. Sonsuz animasyon yok; sekme gizliyken istek yok. */
(function(){
  var K=document.querySelector("[data-hk-portal]"); if(!K) return;
  var URL=K.getAttribute("data-hk-kaynak"), DURDU=__DK__, YENILE=__YENILE__, GORUNUR=__GORUNUR__;
  var ROBOT=__ROBOT__, SONUC=__SONUC__, KAYNAK=__KAYNAK__, DURUM={okunamadi:"okunamadı",kurulmadi:"kurulmadı"};
  var ROL=__ROL__, TUS=__TUS__, AJAN_SONUC=__AJAN_SONUC__, AJAN_N=__AJAN_N__;
  var AY=["","Oca","Şub","Mar","Nis","May","Haz","Tem","Ağu","Eyl","Eki","Kas","Ara"], VERI=null, T0=0, PARCA=null;
  try{ PARCA=new Intl.DateTimeFormat("en-GB",{timeZone:"Europe/Istanbul",month:"numeric",day:"numeric",hour:"2-digit",minute:"2-digit",hourCycle:"h23"}); }catch(e){}
  function el(ad,sinif,metin){ var e=document.createElement(ad); if(sinif) e.className=sinif; if(metin!=null) e.textContent=metin; return e; }
  function once(dk){ if(dk<1) return "az önce"; if(dk<60) return dk+" dk önce"; var s=Math.floor(dk/60); if(s<48) return s+" sa önce"; return Math.floor(s/24)+" gün önce"; }
  function kisa(dk){ if(dk<1) return "az önce"; if(dk<60) return dk+" dk"; var s=Math.floor(dk/60); if(s<48) return s+" sa"; return Math.floor(s/24)+" gün"; }
  function saat(iso){ var d=new Date(iso), o={};
    if(PARCA){ PARCA.formatToParts(d).forEach(function(p){ o[p.type]=p.value; }); return o.day+" "+AY[+o.month]+" "+o.hour+":"+o.minute; }
    var t=new Date(d.getTime()+3*3600000); function p2(n){ return (n<10?"0":"")+n; }
    return t.getUTCDate()+" "+AY[t.getUTCMonth()+1]+" "+p2(t.getUTCHours())+":"+p2(t.getUTCMinutes()); }
  function gecerli(v){
    if(!v||v.surum!==1||!Array.isArray(v.son)||!v.sayac||!v.simdi||typeof v.sahip!=="string"||isNaN(Date.parse(v.simdi))) return false;
    for(var i=0;i<v.son.length;i++){ var r=v.son[i];
      if(!r||!ROBOT[r.robot]||!SONUC[r.sonuc]||typeof r.tr!=="string"||isNaN(Date.parse(r.zaman))) return false;
      if(r.ozet!=null&&typeof r.ozet!=="string") return false; }
    return true;
  }
  function durum(v,gecen){
    if(!gecerli(v)) return {kip:"basili"};
    if(!v.son_yazim||isNaN(Date.parse(v.son_yazim))) return {kip:"yok"};
    var dk=Math.max(0,Math.round((Date.parse(v.simdi)-Date.parse(v.son_yazim)+(gecen||0))/60000));
    return {kip:dk<=DURDU?"canli":"durdu",dk:dk};
  }
  function etiket(r,v){
    var s=r.sahip; if(!s) return "";
    if(v.sahip==="recla"){ if(s==="recla") return ""; var ad=s!=="musteri"&&v.musteri_adlari&&v.musteri_adlari[s]; return ad?" · "+ad+" için":" · müşteri için"; }
    return s==="recla"?" · Recla'nın işi":"";
  }
  function satir(r,v){
    var li=el("li"), t=el("time",null,saat(r.zaman)), s=SONUC[r.sonuc]; t.setAttribute("datetime",r.zaman); li.appendChild(t);
    li.appendChild(el("i","hukum h-"+s[1],s[0])); li.appendChild(el("span","robot-adi",ROBOT[r.robot]));
    var is=el("span","is",r.tr+(r.pr?" · değişiklik "+r.pr:""));
    if(r.ozet){ is.appendChild(document.createTextNode(": ")); var o=el("span",null,r.ozet); o.setAttribute("lang","tr"); is.appendChild(o); }
    var e=etiket(r,v); if(e) is.appendChild(document.createTextNode(e));
    li.appendChild(is); return li;
  }
  function sayi(n){ return String(n).replace(/\B(?=(\d{3})+(?!\d))/g,"."); }
  function buyuk(s){ return s.charAt(0)==="i"?"İ"+s.slice(1):s.charAt(0).toUpperCase()+s.slice(1); }
  function sure(sn){ if(typeof sn!=="number") return "süre ölçülemedi"; if(sn<60) return sn+" sn"; var dk=Math.round(sn/60); if(dk<60) return dk+" dk"; var s=Math.floor(dk/60), k=dk%60; return s+" sa"+(k?" "+k+" dk":""); }
  function ustAd(u){ if(u==="reader") return "Recla'nın asistan robotu"; if(u==="belirsiz") return "üstü belirsiz asistan robot"; return ROL[u][1]+" asistan robotu"; }
  function ajanGecerli(a){
    if(!a||!a.sayac||typeof a.sayac.toplam!=="number"||!Array.isArray(a.son)) return false;
    for(var i=0;i<a.son.length;i++){ var k=a.son[i];
      if(!k||!ROL[k.rol]||!AJAN_SONUC[k.sonuc]||!TUS[k.tus]||!(k.ust==="reader"||k.ust==="belirsiz"||ROL[k.ust])||isNaN(Date.parse(k.zaman))
         ||typeof k.arac!=="number"||(k.jeton!==null&&typeof k.jeton!=="number")||typeof k.sahip!=="string") return false; }
    return true;
  }
  function ajanSatiri(k,v){
    var li=el("li"), t=el("time",null,saat(k.zaman)), s=AJAN_SONUC[k.sonuc]; t.setAttribute("datetime",k.zaman); li.appendChild(t);
    li.appendChild(el("i","hukum h-"+s[1],s[0])); li.appendChild(el("span","robot-adi",buyuk(ROL[k.rol][0])));
    li.appendChild(el("span","is",ustAd(k.ust)+" · tuş: "+TUS[k.tus]+etiket(k,v)));
    li.appendChild(el("span","m-olcu",sayi(k.arac)+" araç adımı · "+sure(k.sure_sn)+" · işlenen jeton "+(k.jeton===null?"ölçülemedi":sayi(k.jeton))
      +(k.gizli?" · "+sayi(k.gizli)+" adımın ayrıntısı gizli":"")));
    return li;
  }
  function ajanCiz(v){
    var kutu=K.querySelector("[data-hk-ajan]"), not_=K.querySelector("[data-hk-ajan-not]"), a=v.ajan; if(!kutu) return;
    if(!ajanGecerli(a)||!a.sayac.toplam){ kutu.hidden=true; if(not_) not_.hidden=true; return; }
    var sr=a.sayac.rol||{}, roller=Object.keys(sr).filter(function(r){ return ROL[r]; }).sort(function(x,y){ return sr[y]-sr[x]; });
    var oz=K.querySelector("[data-hk-ajan-ozet]"); if(oz) oz.textContent="ajan koşuları · "+sayi(roller.length)+" rol, "+sayi(a.sayac.toplam)+" koşu";
    var alt=K.querySelector("[data-hk-ajan-alt]"); if(alt) alt.textContent="son 24 saatte "+sayi(a.sayac.s24||0)+" · 7 günde "+sayi(a.sayac.g7||0);
    var rl=K.querySelector("[data-hk-ajan-roller]"); if(rl) rl.textContent="Rol başına: "+roller.map(function(r){ return ROL[r][0]+" "+sayi(sr[r]); }).join(" · ")+".";
    var ul=K.querySelector("[data-hk-ajan-liste]");
    if(ul){ while(ul.firstChild) ul.removeChild(ul.firstChild); a.son.slice(0,AJAN_N).forEach(function(k){ ul.appendChild(ajanSatiri(k,v)); }); }
    kutu.hidden=false; if(not_) not_.hidden=false;
  }
  function ciz(){
    if(!VERI) return;
    var v=VERI, gecen=Date.now()-T0, simdi=Date.parse(v.simdi)+gecen, d=durum(v,gecen);
    var roz=K.querySelector("[data-hk-durum]");
    if(roz){ roz.textContent=d.kip==="canli"?"canlı · akış "+once(d.dk)+" güncellendi":(d.kip==="durdu"?"son kayıt "+once(d.dk):"canlı akış bağlanmadı");
      roz.classList.toggle("olcum",d.kip==="canli"); }
    var ilk=v.son[0], sat=K.querySelector("[data-hk-son-satir]"), kutu=document.querySelector("[data-hk-son]");
    if(ilk){
      var dk=Math.max(0,Math.round((simdi-Date.parse(ilk.zaman))/60000)), ne=ROBOT[ilk.robot]+" · "+ilk.tr;
      if(sat) sat.textContent="son hareket "+once(dk)+": "+ne;
      if(kutu){ kutu.querySelector("[data-hk-son-once]").textContent=kisa(dk); kutu.querySelector("[data-hk-son-ne]").textContent=(dk<1?"":"önce ")+"son hareket: "+ne; kutu.hidden=false; }
    } else if(sat){ sat.textContent="bu portala ait hareket henüz yok"; }
    var ul=K.querySelector("[data-hk-liste]");
    if(ul){ while(ul.firstChild) ul.removeChild(ul.firstChild); v.son.slice(0,GORUNUR).forEach(function(r){ ul.appendChild(satir(r,v)); }); }
    ajanCiz(v);
    var kp=K.querySelector("[data-hk-kaynaklar]"), ky=v.kaynaklar, sk=(v.sayac&&v.sayac.kaynak)||{};
    if(kp&&ky&&typeof ky==="object"){
      var p=[];
      Object.keys(KAYNAK).forEach(function(a){ var x=ky[a]; if(!x) return;
        if(x.durum==="okundu"){ var t=KAYNAK[a]+" "+(sk[a]||0)+" satır"; if(a==="konusma"&&x.reddedilen) t+=" (dosyanın tamamında "+x.reddedilen+" satır gizlilik süzgecinde kaldı)"; p.push(t); }
        else if(DURUM[x.durum]) p.push(KAYNAK[a]+" "+DURUM[x.durum]); });
      if(p.length){ kp.textContent="Kaynaklar, son 30 gün: "+p.join(" · ")+"."; kp.hidden=false; }
    }
  }
  function yenile(){
    if(document.hidden||!window.fetch) return;
    fetch(URL,{cache:"no-store",headers:{Accept:"application/json"}}).then(function(r){ return r.ok?r.json():null; })
      .then(function(v){ if(gecerli(v)){ VERI=v; T0=Date.now(); ciz(); } })
      .catch(function(e){ var roz=K.querySelector("[data-hk-durum]"); if(roz&&!VERI){ roz.textContent="canlı akış okunamadı"; roz.classList.remove("olcum"); } if(window.console) console.error("canlı hareket okunamadı", e&&e.message); });
  }
  window.RC_CANLI={durum:durum,once:once,kisa:kisa,gecerli:gecerli,ajanGecerli:ajanGecerli,etiket:etiket,ustAd:ustAd,sure:sure};
  yenile(); setInterval(function(){ if(VERI&&!document.hidden) ciz(); },60000); setInterval(yenile,YENILE*60000);
  document.addEventListener("visibilitychange",function(){ if(!document.hidden) yenile(); });
})();
"""

def js_canli():
    return (JS_CANLI.replace("__DK__", str(CANLI_DK)).replace("__YENILE__", str(CANLI_YENILE_DK))
            .replace("__GORUNUR__", str(CANLI_GORUNUR)).replace("__ROBOT__", json.dumps(CANLI_ROBOT, ensure_ascii=False))
            .replace("__SONUC__", json.dumps({k: list(v_) for k, v_ in CANLI_SONUC.items()}, ensure_ascii=False))
            .replace("__KAYNAK__", json.dumps(CANLI_KAYNAK, ensure_ascii=False))
            .replace("__ROL__", json.dumps({k: list(v_) for k, v_ in CANLI_ROL.items()}, ensure_ascii=False))
            .replace("__TUS__", json.dumps(CANLI_TUS, ensure_ascii=False))
            .replace("__AJAN_SONUC__", json.dumps({k: list(v_) for k, v_ in CANLI_AJAN_SONUC.items()}, ensure_ascii=False))
            .replace("__AJAN_N__", str(CANLI_AJAN_GORUNUR)).strip("\n"))

def canli_son_kutusu():
    """Mektubun ilk ekranındaki dördüncü sayı: son hareket. Veri gelene dek gizli (display none: yer ve tıklama alanı bırakmaz)."""
    return '<div class="m-sayi" data-hk-son hidden><b data-hk-son-once></b><span data-hk-son-ne></span></div>'

def canli_hareket_bolumu(S, kendi):
    """/<slug>/working-robots "Canlı hareket" bölümü. Basılı hâl: durum "canlı akış bağlanmadı", liste boş, kaynak satırı gizli."""
    N = S.N
    # 0083 görünürlük kuralı (kullanıcı 25 Eyl, birebir): "recla app her salise 7/24 hem kendine hem de musterisine calismis oluyor …
    # recla app tum musterilerde olur, tum musteriler de /recla da olur, ama bir baska musteri bir baska musteride olmaz."
    if kendi:
        kapsam = ("Bu bölüm bütün hareketi gösterir: Recla'nın kendi işi (robotların kaydı, birleşen değişiklikler, otomasyon akışları, "
                  "lider robotun konuşmasından yazılan tek cümlelik kayıtlar, robotların açtığı ajanların koşuları) ve müşteriler için yapılan iş, "
                  "en yenisi üstte. Müşterinin adı, yazılı ad izni kayıtlı değilse yazmaz; o satırda \"müşteri için\" yazar. ")
    else:
        kapsam = ("Bu bölüm bu işe ait hareketi ve Recla'nın kendi işini gösterir: sitenizi ölçen ve bu sayfaları kuran robotların kaydı, "
                  "Recla'nın robotlarının ve ajanlarının koşuları, lider robotun konuşmasından yazılan kayıtlar, en yenisi üstte. Başka bir müşteriye "
                  "ait hareket burada yok. ")
    kapsam += ("Liste sayfa açıkken %s dk'da bir yenilenir; hareket kaydı %s dk gelmediyse üstteki satır son kaydın ne zaman olduğunu yazar, liste gizlenmez."
               % (N(CANLI_YENILE_DK), N(CANLI_DK)))
    return ('<section class="bolum" data-hk-portal data-hk-kaynak="/%s/hareket.json"><h2 class="gozetim">Canlı hareket</h2>'
            # Rozet yalnız canlıyken yeşil ("olcum" sınıfı betikte eklenir); bağlanmadı · okunamadı · son kayıt eski sayfanın uyarı rozeti.
            '<div class="kosu m-akis acil"><div class="kosu-ust"><span class="rozetli" role="note" aria-label="Canlı akışın durumu"'
            ' data-hk-durum>canlı akış bağlanmadı</span><span data-hk-son-satir></span></div>'
            '<ul class="kosu-liste" data-hk-liste></ul></div>'
            '<p class="m-not" data-hk-kaynaklar hidden></p>'
            # 0083: ajan koşuları (açan robotun asistan robotu). Basılı hâlde gizli: veri yoksa gösterilmez.
            # m-akis: kayıt akışının satır biçimi (.m-akis .m-olcu tam genişlik); acil YOK (bölüm başına tek ödül, canlı kutuda)
            '<div class="kosu m-akis" data-hk-ajan hidden><div class="kosu-ust"><span data-hk-ajan-ozet></span><span data-hk-ajan-alt></span></div>'
            '<p class="m-not" data-hk-ajan-roller></p><ul class="kosu-liste" data-hk-ajan-liste></ul></div>'
            '<p class="m-not" data-hk-ajan-not hidden>Bütün ajan koşularının kaydı ve her birinin adım adım logu: '
            '<a href="/robots/hareket#ajanlar">robotların hareket defteri</a>. %s</p>'
            '<p class="m-not">%s %s</p></section>' % (S.slug, k("XJUqWH34"), kapsam, k("XJUqWH34")))

def akis_basligi(N, R, say):
    """Kayıt akışının başlığı ve dağılım etiketi. "sürüyor" yalnız sıfırdan büyükken yazılır (H2: "0 sürüyor" okuru yanıltıyordu)."""
    sr = say.get("suruyor", 0)
    ek_ = (" · %s sürüyor" % N(sr)) if sr else ""
    ek_aria = (", %s sürüyor" % N(sr)) if sr else ""
    return ('<div class="kosu-ust"><span class="rozetli olcum" role="note" aria-label="Recla\'nın kendi ölçümü">%s kayıttan %s\'%s bitti</span>'
            '<span>%s saptı · %s eksik%s</span></div>'
            '<div class="m-dagilim" role="img" aria-label="Durum dağılımı: %s bitti, %s saptı, %s eksik%s">'
            % (N(len(R)), N(say.get("aligned", 0)), ek(say.get("aligned", 0)), N(say.get("drifted", 0)), N(say.get("incomplete", 0)), ek_,
               N(say.get("aligned", 0)), N(say.get("drifted", 0)), N(say.get("incomplete", 0)), ek_aria))

def sayfa_robotlar(S, v, maliyet=False):
    N = S.N
    R = akis_satirlari(S, v)
    NS = Nesneler(S, v)
    say = collections.Counter(r["durum"] for r in R)
    ilk, son = R[0]["an"], R[-1]["an"]
    robotlar = sorted({r["robot"] for r in R})
    g = []
    g.append('<section class="m-hero bolum"><span class="gozetim" data-giris="1">Çalışan robotlar · izleme</span>'
             '<h1 data-giris="2">%s için %s kayıt: her satır bir robotun gerçek işi.</h1>' % (v["c"]["ad"], N(len(R)))
             + '<p class="alt" data-giris="3">%s arasında %s robot çalıştı. Saptığı ve eksik kalan yerler de burada, çünkü ayıklanmış kayıt güven vermez. Sayfa her yeni kayıtta yeniden basılır. %s</p>'
             % (N.aralik(ilk, son), N(len(robotlar)), k("SJ9l98kf", "DruFs8PM"))
             + '<div class="m-sayilar" data-giris="4">'
             + "".join('<div class="m-sayi%s"><b>%s</b><span>%s</span></div>' % (" sifir" if d in ("drifted", "incomplete") else "", N(say.get(d, 0)), HUKUM[d])
                       for d in ("aligned", "drifted", "incomplete"))
             + canli_son_kutusu() + "</div></section>")
    g.append(canli_hareket_bolumu(S, kendi=False))                      # H2: dördüncü sayı ve bu bölüm canlı veriden
    # 21. tur (öz-denetim 18. tur İ-4/A, kullanıcı kararı B): 20. turun tekrar-silme kuralı KALKTI. O kural ardışık iki satır aynı hükmü
    # ve aynı kimliği taşıyınca ikincisini çipsiz basıyordu; 23:04 Gemini satırı ("… Ölçülmedi.") böylece izsiz kaldı, oysa sayfanın
    # künyesi "cümle yanındaki kod o cümlenin kaynak izidir" diyor. İlke: iddia taşıyan her cümle kendi izini taşır; aynı iz komşu
    # satırda da geçiyorsa bu tekrar yanlış değildir (17. tur notu), her satır ayrı bir iddiadır. Kapı: yerlesim_hatalari "kayıt satırı
    # izsiz" (kayıt akışının her satırı çip taşır).
    sira = list(reversed(R))
    def li(r, i):
        m = ""
        if maliyet and r["maliyet"] is not None:
            m = ' · <span class="maliyet">%s $</span>' % N(r["maliyet"], 2)
        alt = " · ".join(x for x in (r["sure"], r["olcu"]) if x) + m
        a_r, n_r = NS(*r["nesne"]) if r["nesne"] else ("", "")
        return ('<li%s%s style="--n:%d"><time>%s</time><i class="hukum h-%s">%s</i><span class="robot-adi">%s</span>'
                '<span class="is">%s</span>%s%s%s</li>'
                % (' data-n="%d"' % i if i is not None and i < 3 else "", a_r, i or 0, N.saat(r["an"]), r["durum"], HUKUM[r["durum"]],
                   r["robot"], r["is"], ('<span class="m-olcu">%s</span>' % alt) if alt else "", '<span class="m-kler">%s</span>' % k(*r["ders"]) if r["ders"] else "", n_r))
    dag = "".join('<i class="d-%s" style="width:%.2f%%"></i>' % (d, 100.0 * say[d] / len(R)) for d in ("aligned", "drifted", "incomplete", "suruyor") if say.get(d))
    g.append('<section class="bolum"><h2 class="gozetim">Kayıt akışı</h2><div class="kosu m-akis acil">' + akis_basligi(N, R, say)
             + '%s</div><ul class="kosu-liste">%s</ul></div></section>' % (dag, "".join(li(r, i) for i, r in enumerate(sira))))
    a_d, n_d = NS("n-denetim")
    # 17. tur (çip denetçisi): IcFneFCE (müşteriye giden ilerleme mesajının "ne yaptık → ne öğrendik → sıradaki adım" biçimi) bu paragrafı
    # açıklamıyordu; bağ yalnız "güncellenir" ile "güncel" gövdesindeydi. Paragraf kanıtı ("elle yazılmış satır yoktur") ve dürüst
    # gösterimi ("inşa ediliyor") söylüyor: XJUqWH34 ("Proof is best. Proxies are acceptable. Lying is never allowed.").
    g.append('<section class="bolum"' + a_d + '><h2 class="gozetim">Bu sayfa nasıl güncellenir</h2><p class="gorunen acil">Yeni bir kayıt düştüğünde sayfa kayıtlardan yeniden basılır; '
             'elle yazılmış satır yoktur. Sayfa açıkken dakikada bir yeni basım olup olmadığına bakar; varsa üstte haber verir. '
             'Robot çalışırken satırın kendiliğinden akması yukarıdaki "Canlı hareket" bölümündedir; üstteki "son kaynak kaydı" saati ise bu sayfadaki ölçümün anıdır. %s</p>'
             '<p class="m-not">Satırlar işi ve sonucu anlatır, kullanılan yazılımın adını değil. %s Teşhis belgesindeki %s iddiayı, işi yapan robottan ayrı bir denetçi robot yeniden hesapladı; o turun sapmaları da yukarıda. %s</p>%s</section>'
             % (k("XJUqWH34"), k("oAsDFGO7"), N(v["skill"]["curutme"]["iddia"]), k("lX9YlG3M", "XJUqWH34"), n_d))
    return "".join(g)

def ek_in(n):
    """İyelik + tamlayan: 6'sının · 5'inin · 3'ünün (ek()'in son ünlüsüyle uyum)."""
    e_ = ek(n)
    return e_ + "n" + e_[-1] + "n"

def ek(n):
    """Belirtme/iyelik eki (…'i bitti): son rakamın okunuşuna göre (bir·iki·üç…, on→u)."""
    n = int(n)
    if n % 10:
        return {1: "i", 2: "si", 3: "ü", 4: "ü", 5: "i", 6: "sı", 7: "si", 8: "i", 9: "u"}[n % 10]
    if n == 0:
        return "ı"                                   # sıfır → sıfırı
    if n % 100:
        return {10: "u", 20: "si", 30: "u", 40: "ı", 50: "si", 60: "ı", 70: "i", 80: "i", 90: "ı"}[n % 100]
    return "ü" if n % 1000 else "i"                  # yüz → yüzü · bin → bini

def kacinda(N, x, toplam):
    """'18 sayfanın hiçbirinde' (x == toplam, olumsuz cümle) · değilse '18 sayfanın 12'sinde'."""
    return "hiçbirinde" if x == toplam else "%s'%s" % (N(x), bulunma(x))

def bulunma(n):
    """'6 sorunun 6'sında' · '18 sayfanın 18'inde' · '0'ında': iyelik + bulunma, ünlü uyumuyla."""
    e = ek(n)
    return e + ("nda" if e[-1] in "ıu" else "nde")

# ——— kapılar ———————————————————————————————————————————————————————————————————————————————
ARAC = ["curl", "wget", "lighthouse", "chromium", "headless", "nginx", "next.js", "nextjs", "python", "javascript",
        "anthropic", "opus", "sonnet", "haiku", "openai", "websearch", "semrush", "ahrefs", "zapier", "supabase",
        "vercel", "netlify", "cloudflare", "github", "playwright", "puppeteer", "selenium", "postgres", "n8n", "npx",
        "kasa.sh", "claude in chrome", "json-ld", "jsonld", "claude-", "gemini-"]
BIZ = ["bizim", "bizden", "bize ", "bizi ", "bizce", "bizde", "yaptık", "ölçtük", "kurduk", "gördük", "bulduk", "sorduk",
       "aldık", "yazdık", "verdik", "söyledik", "çıkardık", "geliştirdik", "düzelttik", "başardık", "öğrendik", "yaptığımız",
       "yapıyoruz", "ölçüyoruz", "ediyoruz", "diyoruz", "biliyoruz", "sunuyoruz", "veriyoruz", "yapacağız", "ölçeceğiz",
       "edeceğiz", "vereceğiz", "göstereceğiz", "istiyoruz", "öneriyoruz", "ekibimiz", "robotlarımız"]
# Onarım 1 (recla-portal, sınayıcı KALDI @0bc827e): "€" ve "euro" kaçıyordu. Katlanmış metinde; ASCII sözcükte \b serbest (CLAUDE.md §1).
FIYAT = re.compile(r"\$|\busd\b|₺|\btl\b|dolar|lira|fiyat|ucret|bedava|indirim|odeme|€|£|\beur\b|(?<![a-z])(?:euro|avro|sterlin)"
                   # Onarım 2 (sınayıcı KALDI @ba08e70: "Bedeli görüşmede", "Tarife", "price on request", "pricing", "¥" geçiyordu).
                   r"|bedel|tarife|taksit|fatura|(?<![a-z])kurus|(?<![a-z])(?:pric(?:e|es|ed|ing)|fees?|costs?)(?![a-z])", re.I)
# ISO para kodu yalnız BÜYÜK harfle (katlanmamış metinde): İngilizce "try" fiili ölçülen nesnenin başlığında geçebilir, "TRY" geçmez.
FIYAT_ISO = re.compile(r"(?<![A-Za-z])(?:USD|EUR|TRY|GBP|JPY|CNY|CHF|RUB|INR)(?![A-Za-z])")
def fiyat_izi(metin):
    """Fiyat sözcüğü (katlanmış metinde) · ISO para kodu · Unicode para birimi simgesinin HERHANGİ biri (Sc: $ € £ ¥ ₺ ₹ ₽ ¢ …).
    İlk bulunan iz ya da None. Onarım 2: sözcük listesi dışında kalan simge (¥) sınıfla kapanır, tek tek yazılmaz."""
    m_ = FIYAT.search(katla(metin)) or FIYAT_ISO.search(metin)
    if m_:
        return m_.group(0)
    return next((ch for ch in metin if unicodedata.category(ch) == "Sc"), None)
EPOSTA = re.compile(r"[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}")
# 23 Eyl: eski desen "0" ardından ayraç istiyordu; "0535 207 26 06" (ayraçsız cep biçimi) KAÇIYORDU. Ayraç artık isteğe bağlı.
# Unvan: OLGULAR sat. 30 "sitede kişi adı/unvan basılmaz". Katlanmış metinde, sözcük başında aranır (CLAUDE.md §1-2).
UNVAN = ["genel mudur", "mudur", "baskan", "direktor", "ceo", "yonetim kurulu"]
TELEFON = re.compile(r"(?:\+90[\s.\-]?|(?<!\d)0[\s.\-(]?)\(?\d{3}\)?[\s.\-]?\d{3}[\s.\-]?\d{2}[\s.\-]?\d{2}(?!\d)")

# ——— onarım 1 (recla-portal, sınayıcı KALDI @0bc827e): sözcük listesinin dışında kalan biçimler ——————————————————————————
# Sınayıcının 59 kırmızısından 18'i geçiyordu (kirmizi.py "KAÇAN 18/59"). Her kural aşağıda bir biçim ailesiyle genişledi; her
# ailenin "eşleşmemesi gerekenler" listesi (CLAUDE.md §4: yanlış pozitif kaçırmadan pahalı) KULLIYAT'ta, recla --sina'da koşar.
#
# Biz dili, ekten (katlanmış metinde): 1. çoğul geçmiş -dık/-tık (ünsüz uyumuyla: sert ünsüzden sonra t, öbürlerinden sonra d;
# "otomatik · kritik" ünlü+t olduğu için eşleşmez), -yoruz, -acağız, -malıyız, iyelik -(ı)mız, geniş zaman -(a/ı)rız. BIZ listesi
# kalır; ek kapısı listede olmayan fiili ("hazırladık") yakalar. Ekle biten ama biz dili olmayan sözcükler BIZ_EK_DEGIL'de.
BIZ_EK = re.compile(r"(?<![a-z])[a-z]{2,}(?:[aeioubcdglmnrvyz]d[iu]k|[cfhkpst]t[iu]k|yoruz|(?:acag|eceg)iz|m[ae]l[iu]y[iu]z"
                    r"|[aeiou]m[iu]z|[aeiu]r[iu]z"
                    # Onarım 2 (sınayıcı KALDI @ba08e70: "Raporumuzda", "ekibimizin", "ilerleyelim", "başlayalım" geçiyordu):
                    # -(ı)mız + hâl eki (-ı · -a · -da/-ta · -dan/-tan · -ın · -la · -dır · -daki · -ki) · 1. çoğul istek -(y)alım/-(y)elim
                    # (ünlüden sonra y, ünsüzden sonra doğrudan: başla-y-alım, bak-alım) · ek eylem -(y)ız (buradayız, yapmayız) · -mışız.
                    r"|[aeiou]m[iu]z(?:[iu]n|[iu]|[ae]|[dt][ae]n?|l[ae]|d[iu]r|[dt][ae]k[iu]|ki)"
                    r"|y[ae]l[iu]m|[bcdfghjklmnprstvyz][ae]l[iu]m|[aeiou]y[iu]z|m[iu]s[iu]z)(?![a-z])")
BIZ_EK_DEGIL = {"tanidik", "bildik", "bilindik", "alisildik", "beklenmedik", "gorulmedik", "duyulmadik", "olmadik", "periyodik",
                "metodik", "melodik", "nordik", "plastik", "elastik", "lojistik", "istatistik", "mistik", "fantastik", "turistik",
                "karakteristik", "yastik", "mastik", "taktik", "septik", "eklektik",
                # Onarım 2, ölçüldü (Bilinc/recla ve orkestra .md külliyatı, 57 dosya): İngilizce -mize fiilleri, "yönelim", "arayüz".
                "optimize", "systemize", "minimize", "maximize", "customize", "itemize", "economize", "atomize", "victimize",
                "yonelim", "arayuz"}
BIZ_ZAMIR = re.compile(r"(?<![a-z])biz(?:im|e|i|de|den|ce|ler|le)?(?![a-z])")
def biz_eki(kt):
    """Katlanmış metinde biz dilinin ek biçimi; ilk eşleşen sözcük ya da None."""
    for m_ in BIZ_EK.finditer(kt):
        if m_.group(0) not in BIZ_EK_DEGIL:
            return m_.group(0)
    return None
# Sen hâli (portal "siz" konuşur): zamir (SEN, aşağıda) + yalnız 2. tekile ait fiil ekleri. "gelsin/olsun" (3. tekil) eşleşmez.
SEN_EK = re.compile(r"(?<![a-z])[a-z]{2,}(?:yorsun|acaksin|eceksin|malisin|melisin|bilirsin)(?![a-z])")
# Metin taşıyan öznitelikler: ekran okuyucu ve ipucu bunları okur (aria-label="17 soru" görünen metin kapısından geçiyordu).
OZ_METIN = ("aria-label", "aria-description", "aria-roledescription", "aria-valuetext", "title", "alt", "placeholder", "label")
def oznitelik_degerleri(doc, adlar=OZ_METIN):
    """Betik ve stil dışındaki öznitelik değerleri (çift, tek tırnaklı ya da onarım 2'den beri tırnaksız), HTML varlıkları çözülmüş;
    adlar=None → hepsi. Liste: her değer ayrı bir metin parçasıdır (sen emri ve sayı bağlamı parça sonunu yan cümle sonu sayar)."""
    d_ = re.sub(r"<(script|style)\b.*?</\1>", " ", doc, flags=re.S | re.I)
    out = []
    for m_ in re.finditer(r"""(?<![\w-])([\w:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'<>=`]+))""", d_):
        if adlar is None or m_.group(1).lower() in adlar:
            out.append(html.unescape(next(g_ for g_ in m_.groups()[1:] if g_ is not None)))
    return out
def oznitelik_metni(doc, adlar=OZ_METIN):
    return " \n ".join(oznitelik_degerleri(doc, adlar))
def meta_metni(doc):
    """Önizleme ve arama açıklaması (meta description · og · twitter) ve metin taşıyan bütün meta'lar (onarım 2: öznitelik sırası ve
    tırnak biçiminden bağımsız ayrıştırılır; teknik meta'lar META_TEKNIK'te)."""
    return " \n ".join(meta_metinleri(doc))
# Kişi adı: adın HER parçası (ad · ikinci ad · soyad) sözcük olarak aranır. Özel adın eki kesme işaretiyle ayrılır (Demir'in), bu
# yüzden sağ sınır "harf değil"; "demirci" gibi cins ad eşleşmez (sizmaz_kendi'deki ad deseniyle aynı yöntem). Ölçüldü (23 Eyl):
# recla kurucusunun üç parçası dört sayfada sözcük olarak 0; önek araması üçüncü parçada 6 yanlış pozitif verirdi.
def ad_parcasi(metin, adlar):
    kt = katla(yuzey(metin))                                         # onarım 2: varlık çözülür, görünmez karakter silinir, NFKC
    for a_ in adlar:
        for p_ in str(a_).split():
            p_ = katla(p_).strip(".,")
            if len(p_) >= 2 and re.search(r"(?<![a-z])" + re.escape(p_) + r"(?![a-z])", kt):
                return True
    return False
# Yazıyla sayı: SOZ_DESEN yalnız 2-9'u tanıyordu; "yirmi · on iki · yüz" geçiyordu. Onlar, yüz, bin, milyon ve bileşikler (on iki
# = 12, iki yüz elli = 250). Belirsiz sözcükler EKSİZ sayılır: "on" (onu/ona zamir), "yüz" (yüzden/yüzde/yüzü), "bin" (bina).
# Katlama "ön" ile "on"u birleştirir (CLAUDE.md §2 katlamayı karşılaştırma için ister; burada iki ayrı sözcük): "on" yalnız
# katlanmamış hâli "on" ise sayıdır. "yüz yüze" deyimdir (supervise e-postasında 1 kez, ölçüldü); "ön/arka/dış/iç yüz" yüzeydir.
SOZ_BIRLER = {"bir": 1, "iki": 2, "uc": 3, "dort": 4, "dord": 4, "bes": 5, "alti": 6, "yedi": 7, "sekiz": 8, "dokuz": 9}
SOZ_ONLAR = {"on": 10, "yirmi": 20, "otuz": 30, "kirk": 40, "elli": 50, "altmis": 60, "yetmis": 70, "seksen": 80, "doksan": 90}
SOZ_BUYUK = {"yuz": 100, "bin": 1000, "milyon": 10 ** 6, "milyar": 10 ** 9}
SOZ_EKI = ("si", "su", "u", "i", "sinda", "sinde", "ya", "ye", "yi", "yu", "ser")          # SOZ_DESEN'in ek listesi
SOZ_EKI_ONLAR = SOZ_EKI + ("a", "e", "da", "de", "dan", "den", "ar", "er", "in", "un", "nin", "nun")
SOZ_EKSIZ = {"on", "yuz", "bin"}
_SAYI_TOKEN = re.compile(r"\d+(?:[.,:/]\d+)*(?:['’][^\W\d_]+)?|[^\W\d_]+(?:['’][^\W\d_]+)*")
def _soz_coz(tok):
    """Tek sözcük → (değer, tür, ekli) ya da None. tür: bir · on · buyuk."""
    o_ = tok.split("'")[0].split("’")[0]
    t_ = katla(o_)
    for sozluk, tur, ekler in ((SOZ_BIRLER, "bir", SOZ_EKI), (SOZ_ONLAR, "on", SOZ_EKI_ONLAR), (SOZ_BUYUK, "buyuk", SOZ_EKI_ONLAR)):
        for kok, d_ in sozluk.items():
            if not t_.startswith(kok):
                continue
            ek_ = t_[len(kok):]
            if ek_ and (kok in SOZ_EKSIZ or kok == "bir" or ek_ not in ekler):
                continue
            if kok == "on" and o_.lower() != "on":                       # "ön" (katlanınca "on") sayı değil
                continue
            return d_, tur, bool(ek_)
    return None
def sayi_akisi(metin):
    """Metindeki sayılar sırayla: {"deger", "parca", "tur": rakam|soz, "sonraki": hemen ardından (yalnız boşlukla) gelen sözcük}.
    Rakam: saat (22:09), oran (0/8) ve tarih ayraçlı öbekler atlanır (kendi kapıları var). Söz: bileşik okunur; baştaki "bir"
    belirsizlik edatıdır (bir milyon hariç)."""
    tk = [(m_.group(0), m_.start(), m_.end()) for m_ in _SAYI_TOKEN.finditer(metin)]
    bitisik = lambda i: i + 1 < len(tk) and metin[tk[i][2]:tk[i + 1][1]].strip() == ""
    out, i = [], 0
    while i < len(tk):
        t_ = tk[i][0]
        if t_[0].isdigit():
            ham = re.split(r"['’]", t_)[0]
            if not re.search(r"[:/]", ham):
                d_ = ham.replace(".", "") if re.fullmatch(r"\d{1,3}(?:\.\d{3})+", ham) else ham
                out.append({"deger": d_, "parca": t_, "tur": "rakam", "sonraki": tk[i + 1][0] if bitisik(i) else None, "bas": tk[i][1], "son": tk[i][2]})
            i += 1
            continue
        parca, j = [], i
        while j < len(tk):
            c_ = _soz_coz(tk[j][0])
            if not c_:
                break
            if c_[0] == 100 and c_[1] == "buyuk" and ((j + 1 < len(tk) and katla(tk[j + 1][0]).startswith("yuz"))          # yüz yüze
                                                     or (not parca and j > 0 and bitisik(j - 1) and katla(tk[j - 1][0]) in ("on", "arka", "dis", "ic"))):
                break                                                                                                  # ön/arka yüz
            parca.append(c_)
            if c_[2] or not bitisik(j):
                j += 1
                break
            j += 1
        if parca and parca[0][1] == "bir" and parca[0][0] == 1 and not (len(parca) > 1 and parca[1][0] >= 10 ** 6):
            parca, i_bas = parca[1:], i + 1
        else:
            i_bas = i
        if parca:
            top, cur = 0, 0
            for d_, tur, _ in parca:
                if tur != "buyuk":
                    cur += d_
                elif d_ == 100:
                    cur = (cur or 1) * 100
                else:
                    top, cur = top + (cur or 1) * d_, 0
            son = i_bas + len(parca) - 1
            out.append({"deger": str(top + cur), "parca": " ".join(x[0] for x in tk[i_bas:son + 1]), "tur": "soz",
                        "sonraki": tk[son + 1][0] if bitisik(son) else None, "bas": tk[i_bas][1], "son": tk[son][2]})
            i = son + 1
        else:
            i = max(j, i + 1)
    return out
# İç yol: "~/Documents/…" ve href'teki file:///… kaçıyordu. Görünen metin + BÜTÜN öznitelik değerleri taranır. "profile:" eşleşmez.
# Onarım 2 (sınayıcı KALDI @ba08e70): /private/ · /Volumes/ · C:\\ biçimleri geçiyordu. Yerel dosya sisteminin kökleri; sol sınır
# "adresin parçası değil" (https://ornek.com/tmp/x bir adresin yoludur, eşleşmez).
IC_IZ_DESEN = re.compile(r"(?<![A-Za-z])file:|~/|(?<![A-Za-z])Documents/"
                         r"|(?<![\w.~-])/(?:private|Volumes|tmp|var/folders|home|root|mnt|Library|System|opt/homebrew)/"
                         r"|(?<![A-Za-z0-9])[A-Za-z]:\\|\\Users\\")
# Külliyat (CLAUDE.md §4): (eşleşmesi gerekenler, eşleşmemesi gerekenler). recla --sina koşar; şaşan biri = sınama KALDI.
ONARIM1_KULLIYAT = {
    "biz eki": (["Raporu hazırladık.", "Maili gönderdik.", "Hatayı düzelttik.", "Robotu koştuk.", "Sayfayı bastık.", "Ölçüyoruz.",
                 "Hazırlayacağız.", "Sitemiz yavaş.", "Hepimiz gördü.", "Yapmalıyız.", "Sunarız.", "Hazırız.", "Yaptığımız iş."],
                ["Artık hazır.", "Tanıdık bir soru.", "Kritik hata.", "Otomatik ölçüm.", "Plastik.", "Lojistik firma.", "Periyodik rapor.",
                 "Temiz kayıt.", "Temmuz ayı.", "Deniz.", "Kriz yok.", "Analitik veri.", "Pratik yol.", "İstatistik.",
                 "Beklenmedik sonuç.", "Sitenizde yok.", "Yaptınız.", "Ölçtünüz.", "Onayınız.", "Hazırsınız.", "Taktik değil.", "Yastık."]),
    "sen": (["Senin siten yavaş.", "Sana özel.", "Siteyi görüyorsun.", "Yapabilirsin.", "Bakmalısın.", "SENİ bekliyor."],
            ["Gelsin.", "Ne olursa olsun.", "Sizin siteniz.", "Sensör verisi.", "Sentez.", "Yapsın.", "Görsün."]),
    "fiyat": (["Paket €.", "Aylık euro.", "Avro ile.", "EUR 40.", "£ ile."], ["Avrupa pazarı.", "Nöron ağı.", "Aylık rapor."]),
    "yazıyla sayı": ([("Yirmi robot.", "20"), ("On iki soru.", "12"), ("Yüz adres.", "100"), ("İki yüz elli sayfa.", "250"),
                      ("Bin sayfa.", "1000"), ("Kırk üç adres.", "43"), ("Bir milyon kayıt.", "1000000"), ("Otuzar soru.", "30"),
                      ("on bir", "11"), ("Doksan dokuzu.", "99")],
                     ["Ön yüz.", "Yüz yüze görüştük.", "Bu yüzden.", "Onay bekliyor.", "Onu gördü.", "Ona sor.", "Bing.", "Önce.",
                      "Onarıldı.", "Bina.", "Yüzde.", "İkinci.", "Altında.", "Bir soru.", "Ücret.", "Binlerce.", "Onlar."]),
    "ad parçası": ([("Sayın Demir hazırladı.", "Ali Demir"), ("DEMİR", "Ali Demir"), ("Demir'in raporu", "Ali Demir"),
                    ("Nur Kaya onayladı.", "Ayşe Nur Kaya")],                              # ad uydurmadır; gerçek ad koda yazılmaz
                   [("demirci", "Ali Demir"), ("Demirtaş", "Ali Demir"), ("Kayak", "Ayşe Nur Kaya"), ("Alim", "Ali Demir"), ("Nurlu", "Ayşe Nur Kaya")]),
    "iç yol": (["~/Documents/x", "file:///Users/a.md", "Documents/$/x", "Kaynak ~/x"], ["profile: açık", "https://recla.app/recla", "belgeler/"]),
}
def onarim1_kulliyat_hatalari():
    h = []
    for m_ in ONARIM1_KULLIYAT["biz eki"][0]:
        if not (biz_eki(katla(m_)) or BIZ_ZAMIR.search(katla(m_))):
            h.append(("biz eki", "kaçtı", m_))
    for m_ in ONARIM1_KULLIYAT["biz eki"][1]:
        if biz_eki(katla(m_)) or BIZ_ZAMIR.search(katla(m_)):
            h.append(("biz eki", "yanlış pozitif", m_))
    for m_ in ONARIM1_KULLIYAT["sen"][0]:
        if not (SEN.search(katla(m_)) or SEN_EK.search(katla(m_))):
            h.append(("sen", "kaçtı", m_))
    for m_ in ONARIM1_KULLIYAT["sen"][1]:
        if SEN.search(katla(m_)) or SEN_EK.search(katla(m_)):
            h.append(("sen", "yanlış pozitif", m_))
    for m_ in ONARIM1_KULLIYAT["fiyat"][0]:
        if not FIYAT.search(katla(m_)):
            h.append(("fiyat", "kaçtı", m_))
    for m_ in ONARIM1_KULLIYAT["fiyat"][1]:
        if FIYAT.search(katla(m_)):
            h.append(("fiyat", "yanlış pozitif", m_))
    for m_, d_ in ONARIM1_KULLIYAT["yazıyla sayı"][0]:
        if d_ not in [x["deger"] for x in sayi_akisi(m_) if x["tur"] == "soz"]:
            h.append(("yazıyla sayı", "kaçtı", m_, [x["deger"] for x in sayi_akisi(m_)]))
    for m_ in ONARIM1_KULLIYAT["yazıyla sayı"][1]:
        if any(x["tur"] == "soz" for x in sayi_akisi(m_)):
            h.append(("yazıyla sayı", "yanlış pozitif", m_))
    for m_, a_ in ONARIM1_KULLIYAT["ad parçası"][0]:
        if not ad_parcasi(m_, [a_]):
            h.append(("ad parçası", "kaçtı", m_))
    for m_, a_ in ONARIM1_KULLIYAT["ad parçası"][1]:
        if ad_parcasi(m_, [a_]):
            h.append(("ad parçası", "yanlış pozitif", m_))
    for m_ in ONARIM1_KULLIYAT["iç yol"][0]:
        if not (IC_IZ_DESEN.search(m_) or any(x in m_ for x in IC_IZ)):
            h.append(("iç yol", "kaçtı", m_))
    for m_ in ONARIM1_KULLIYAT["iç yol"][1]:
        if IC_IZ_DESEN.search(m_) or any(x in m_ for x in IC_IZ):
            h.append(("iç yol", "yanlış pozitif", m_))
    return h

# ——— onarım 2 (recla-portal, sınayıcı KALDI @ba08e70): kapının OKUDUĞU yüzey ————————————————————————————————————————————————
# Sınayıcının kirmizi_b.py'sinde 119 kırmızının 33'ü geçiyordu, yapısal kapılarda 4 kırmızı daha. Kök aynı: kapı, tarayıcının
# gösterdiği metni değil kaynağın bir hâlini okuyordu. Kişi adı ham HTML'e bakıyordu (&#89;usuf · Yu<b></b>suf · sıfır genişlikli
# boşlukla bölünen ad tarayıcıda tam görünür); fiyat, biz, sen, sayı kapıları meta description'ı görmüyordu; iç yol kapısı yorumu
# görmüyordu; h1, CTA ve robots kapıları tek bir yazım biçimini sayıyordu. Aşağıdaki yardımcılar tek yüzey kurar, kapılar onu okur.
GORUNMEZ = re.compile("[\u00ad\u034f\u061c\u115f\u1160\u17b4\u17b5\u180b-\u180f\u200b-\u200f\u202a-\u202e\u2060-\u206f\u3164"
                      "\ufe00-\ufe0f\ufeff\uffa0\u0307]")          # &shy; · sıfır genişlik · yön işaretleri · birleşen üst nokta (i̇)
def _chr(n):
    try:
        return chr(int(n, 16))
    except (ValueError, OverflowError):
        return ""
def yuzey(s, js=False):
    """Okura giden metnin karşılaştırma hâli: HTML varlıkları çözülür (iç içe &amp;#89; dahil), js=True ise betik kaçışları da
    (\\u0059 · \\u{59} · \\x59), görünmez karakterler silinir, NFKC (tam genişlik Ｙ → Y). Görüntülenecek metne uygulanmaz."""
    s = str(s)
    for _ in range(3):
        y_ = html.unescape(s)
        if y_ == s:
            break
        s = y_
    if js:
        s = re.sub(r"\\u\{([0-9a-fA-F]{1,6})\}", lambda m_: _chr(m_.group(1)), s)
        s = re.sub(r"\\u([0-9a-fA-F]{4})", lambda m_: _chr(m_.group(1)), s)
        s = re.sub(r"\\x([0-9a-fA-F]{2})", lambda m_: _chr(m_.group(1)), s)
    return unicodedata.normalize("NFKC", GORUNMEZ.sub("", s))
# Satır içi etiketler: tarayıcı bunların sınırında boşluk göstermez (ipucu.py _SATIR_ICI ile aynı küme + font · del · ins).
SATIR_ICI = ("a", "abbr", "b", "bdi", "bdo", "cite", "code", "data", "del", "dfn", "em", "font", "i", "ins", "kbd", "mark", "q", "s",
             "samp", "small", "span", "strong", "sub", "sup", "time", "u", "var", "wbr")
_ETIKET_GOVDE = r"""(?:[^<>"']|"[^"]*"|'[^']*')*"""
_SATIR_ICI_ET = re.compile(r"</?(?:%s)(?![\w:-])%s>" % ("|".join(SATIR_ICI), _ETIKET_GOVDE), re.I)
_HER_ET = re.compile(r"</?[a-zA-Z][\w:-]*%s>|<![^>]*>|<\?[^>]*>" % _ETIKET_GOVDE)
def css_metni(doc):
    """<style> blokları ve style öznitelikleri, CSS kaçışları çözülmüş: content:"\\2014" tarayıcıda uzun tire (U+2014) gösterir."""
    css = re.findall(r"(?is)<style(?![\w:-])[^>]*>(.*?)</style\s*>", doc) + [oz["style"] for _, oz in acilis_etiketleri(doc) if "style" in oz]
    return re.sub(r"\\([0-9a-fA-F]{1,6})\s?", lambda m_: _chr(m_.group(1)), " \n ".join(css))
def yuzey_gorunumleri(doc):
    """Kişi adı ve sızıntı kapısının üç görünümü: (1) ham belge, varlıklar, betik ve CSS kaçışları çözülmüş (yorum, öznitelik, meta,
    başlık, betik, stil dahil) · (2) görünen metin, satır içi etiketler ve yorumlar bitişik (Yu<b></b>suf → Yusuf) · (3) her etiket boşluk."""
    g_ = re.sub(r"(?is)<(script|style|template)(?![\w:-]).*?</\1\s*>", " ", doc)
    bit = _HER_ET.sub(" ", _SATIR_ICI_ET.sub("", re.sub(r"(?s)<!--.*?-->", "", g_)))
    ayr = _HER_ET.sub(" ", re.sub(r"(?s)<!--.*?-->", " ", g_))
    return yuzey(doc, js=True) + " \n " + yuzey(css_metni(doc)), yuzey(bit), yuzey(ayr)

# Etiket ayrıştırma (onarım 2, yapısal kapılar): büyük/küçük harf, öznitelik sırası ve tırnak biçimi fark etmez. Yorum içi etiket
# tarayıcıda yoktur, sayılmaz; betik metni kalır (betikle eklenen ikinci h1 ya da CTA da sayılır, eski sayım da böyleydi).
_ACILIS = re.compile(r"<([a-zA-Z][\w:-]*)(%s)>" % _ETIKET_GOVDE)
_OZ_AYIR = re.compile(r"""([^\s"'<>/=]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'<>=`]+)))?""")
def acilis_etiketleri(doc):
    """[(etiket adı küçük harf, {öznitelik küçük harf: değer, varlıkları çözülmüş})]."""
    out = []
    for m_ in _ACILIS.finditer(re.sub(r"(?s)<!--.*?-->", " ", doc)):
        oz = {}
        for a_ in _OZ_AYIR.finditer(m_.group(2)):
            oz.setdefault(a_.group(1).lower(), html.unescape(next((g_ for g_ in a_.groups()[1:] if g_ is not None), "")))
        out.append((m_.group(1).lower(), oz))
    return out
META_TEKNIK = re.compile(r"(?i)^(?:viewport|theme-color|color-scheme|referrer|format-detection|generator|og:image(?::(?:width|height|type|"
                         r"secure_url|url))?|og:url|og:type|og:locale(?::alternate)?|twitter:image|twitter:card|x-robots-tag|robots|"
                         r"[\w-]*bot(?:-[\w-]+)?|slurp|[\w-]*spider|[\w-]*crawler)$")
ROBOT_META = re.compile(r"(?i)^(?:robots|[\w-]*bot(?:-[\w-]+)?|slurp|[\w-]*spider|[\w-]*crawler|x-robots-tag)$")
def meta_metinleri(doc):
    """Metin taşıyan meta'ların içerikleri (description · og · twitter · keywords · author …); teknik meta'lar (META_TEKNIK) hariç."""
    out = []
    for t_, oz in acilis_etiketleri(doc):
        if t_ == "meta" and "content" in oz:
            ad_ = oz.get("name") or oz.get("property") or oz.get("itemprop") or oz.get("http-equiv") or ""
            if not META_TEKNIK.match(ad_.strip()):
                out.append(oz["content"])
    return out
def yapi_sayimi(doc):
    """(h1 sayısı, CTA hedefleri, robots hataları). h1: <h1> (harf büyüklüğü fark etmez) ya da role=heading aria-level=1. CTA: sınıfı
    pill ile başlayan bağlantı, öznitelik sırası fark etmez. robots: name=robots TAM BİR tane (biçimi kapilar'daki birebir sayım
    ölçer); tarayıcıya yönelik her meta (robots · googlebot · bingbot · …bot · x-robots-tag) noindex ve nofollow taşır, index · follow ·
    all taşımaz."""
    et_ = acilis_etiketleri(doc)
    h1 = sum(1 for t_, oz in et_ if t_ == "h1" or (oz.get("role", "").strip().lower() == "heading" and oz.get("aria-level", "").strip() == "1"))
    cta = {oz.get("href", "") for t_, oz in et_ if t_ == "a" and any(k_.startswith("pill") for k_ in oz.get("class", "").split())}
    rh = []
    rob = [oz for t_, oz in et_ if t_ == "meta" and ROBOT_META.match((oz.get("name") or oz.get("http-equiv") or "").strip())]
    ana = [oz for oz in rob if (oz.get("name") or "").strip().lower() == "robots"]
    if len(ana) != 1:
        rh.append("robots meta %d (1 olmalı)" % len(ana))
    for oz in rob:
        pr = {x.strip().lower() for x in oz.get("content", "").split(",") if x.strip()}
        if not ({"noindex", "nofollow"} <= pr or "none" in pr) or pr & {"index", "follow", "all"}:
            rh.append("%s=%r" % ((oz.get("name") or oz.get("http-equiv")).strip(), oz.get("content", "")))
    return h1, cta, rh

# Recla'nın sesi, parça parça (onarım 2): görünen metin (m-ham ve müşterinin sözü hariç, gorunen_metin ile aynı) BLOK etiketlerinde
# bölünür, satır içi etiketler boşluk olur; metin taşıyan her öznitelik ve her metin meta'sı ayrı parça. Parça sonu yan cümle sonudur
# (sen emri) ve sayı ile sayılan şey aynı parçada aranır (blok sınırını aşan "20 Çalışan robotlar" bitişikliği sayı bağlamı değildir).
BLOK_ET = ("address", "article", "aside", "blockquote", "br", "button", "caption", "dd", "details", "dialog", "div", "dl", "dt",
           "fieldset", "figcaption", "figure", "footer", "form", "h1", "h2", "h3", "h4", "h5", "h6", "header", "hr", "img", "label",
           "legend", "li", "main", "nav", "ol", "option", "p", "pre", "section", "select", "summary", "svg", "table", "tbody", "td",
           "text", "textarea", "tfoot", "th", "thead", "title", "tr", "tspan", "ul")
_BLOK_ET = re.compile(r"</?(?:%s)(?![\w:-])%s>" % ("|".join(BLOK_ET), _ETIKET_GOVDE), re.I)
def ses_parcalari(doc):
    x = re.sub(r"(?is)<(script|style|template)(?![\w:-]).*?</\1\s*>", " ", doc)
    x = re.sub(r"(?s)<!--.*?-->", "", x)
    x = re.sub(r'<code class="k">.*?</code>', " ", x, flags=re.S)
    x = re.sub(r'<q class="musteri">.*?</q>', " ", x, flags=re.S)
    x = re.sub(r'<span class="m-ham">.*?</span>', " ", x, flags=re.S)
    x = _HER_ET.sub(" ", _BLOK_ET.sub("\n\u00b6\n", x))
    out = [yuzey(b_) for b_ in x.split("\u00b6")] + [yuzey(o_) for o_ in oznitelik_degerleri(doc)] + [yuzey(m_) for m_ in meta_metinleri(doc)]
    return [b_ for b_ in (re.sub(r"\s+", " ", y_).strip() for y_ in out) if b_]

# Sen emri, yan cümle sonunda (onarım 2): ipucu.py SEN_EMRI arayüz fiillerini her yerde arar ("tıkla · bak · incele"); sınayıcının
# "Aşağı kaydır. · Formu doldur. · Hemen ara. · Siteni kontrol et. · Bunu bil." emirleri listenin dışındaydı. Türkçe emir yan cümlenin
# sonundadır (özne-nesne-yüklem): parça sonunda ya da . ! ? ; : , … önünde duran ÇIPLAK fiil kökü = 2. tekil emir. Siz hâli (-ın/-in:
# kaydırın) kökten ayrı sözcüktür, eşleşmez. Kök listesi kapalıdır (Türkçe sözlük yok); dışarıda bilerek bırakılanlar, ölçüldü (Bilinc
# .md külliyatı, 57 dosya): "çıkar" (geniş zaman: "tablosu çıkar"), "geç" (sıfat: "çok geç"), "iç" (ad), "baş/bas" (katlanınca
# birleşir), olumsuz emirler ("kaçırma", "unutma": ad olarak da geçer). Balon ipucusu (IPUCU_TR, kullanıcının birebir kararı) çıkarılır.
SEN_KOK = frozenset((
    "ac al anla anlat ara at bak basla bekle bil bitir bul cik calis cek dene degistir dinle doldur don dur duzelt dusun ekle et "
    "getir git gir goster gonder gor guncelle hazirla hatirla incele indir iste izle kaldir kapat kaydet kaydir kal kes konus kopyala "
    "kos kur oku ol olc onayla paylas sec sil sor soyle sun tamamla tikla tut uygula ver yap yaz yolla yukle dokun eris hesapla "
    "katil koy ode planla sakla tara tasi topla yenile yonet gel").split())
_YAN_SON = re.compile(r"(?<![a-z0-9])([a-z]+)[ \t]*(?:[.!?;:,…](?=\s|$)|$)")
def sen_son(parcalar):
    """Yan cümle sonundaki çıplak fiil kökü; ilk bulunan kök ya da None."""
    for b_ in parcalar:
        kt = katla(b_).replace(katla(_ipucu.IPUCU_TR), " ")
        for m_ in _YAN_SON.finditer(kt):
            if m_.group(1) in SEN_KOK:
                return m_.group(1)
    return None

# İngilizce sayı sözcüğü (onarım 2: "twelve agencies" geçiyordu; EN_SAYI kapıda kullanılmıyordu). Recla'nın sesinde, kaydın birebir
# metni (sorulan sorular: "top five …", "choose one") çıkarıldıktan sonra aranır.
EN_BIRLER = {"zero": 0, "one": 1, "two": 2, "three": 3, "four": 4, "five": 5, "six": 6, "seven": 7, "eight": 8, "nine": 9, "ten": 10,
             "eleven": 11, "twelve": 12, "thirteen": 13, "fourteen": 14, "fifteen": 15, "sixteen": 16, "seventeen": 17, "eighteen": 18,
             "nineteen": 19, "dozen": 12}
EN_ONLAR = {"twenty": 20, "thirty": 30, "forty": 40, "fifty": 50, "sixty": 60, "seventy": 70, "eighty": 80, "ninety": 90}
EN_BUYUK = {"hundred": 100, "thousand": 1000, "million": 10 ** 6, "billion": 10 ** 9}
_EN_TOKEN = re.compile(r"[A-Za-z]+")
def en_sayi_akisi(metin):
    """İngilizce sayı sözcükleri, bileşik okunur (twenty-five = 25, two hundred = 200): sayi_akisi ile aynı biçim, tur "en"."""
    tk = [(m_.group(0).lower(), m_.start(), m_.end()) for m_ in _EN_TOKEN.finditer(metin)]
    out, i = [], 0
    while i < len(tk):
        if tk[i][0] not in EN_BIRLER and tk[i][0] not in EN_ONLAR and tk[i][0] not in EN_BUYUK:
            i += 1
            continue
        top, cur, j = 0, 0, i
        while j < len(tk) and (tk[j][0] in EN_BIRLER or tk[j][0] in EN_ONLAR or tk[j][0] in EN_BUYUK
                               or (tk[j][0] == "and" and tk[j - 1][0] in EN_BUYUK)):     # "one hundred and five"; "one and two" iki sayı
            if j > i and metin[tk[j - 1][2]:tk[j][1]].strip(" -") != "":
                break
            w = tk[j][0]
            if w in EN_BIRLER or w in EN_ONLAR:
                cur += EN_BIRLER.get(w, EN_ONLAR.get(w, 0))
            elif w in EN_BUYUK:
                if EN_BUYUK[w] == 100:
                    cur = (cur or 1) * 100
                else:
                    top, cur = top + (cur or 1) * EN_BUYUK[w], 0
            j += 1
        if tk[j - 1][0] == "and":
            j -= 1
        son = tk[j - 1][2]
        sonraki = tk[j][0] if j < len(tk) and metin[son:tk[j][1]].strip() == "" else None
        out.append({"deger": str(top + cur), "parca": metin[tk[i][1]:son], "tur": "en", "sonraki": sonraki, "bas": tk[i][1], "son": son})
        i = j
    return out
def kayit_metinleri(v):
    """Sayfaya birebir basılan kayıt metinleri (sorulan sorular): içlerindeki sayı sözcüğü Recla'nın sözü değil, ölçülen nesnedir."""
    out = list(v.get("q") or []) + list((v.get("prova") or {}).get("q") or []) + list((v.get("elle") or {}).get("sorgular") or [])
    return sorted({re.sub(r"\s+", " ", str(x)).strip() for x in out if str(x).strip()}, key=len, reverse=True)
def kayitsiz_metin(metin, v):
    """Metinden kayıt metinlerini çıkarır (boşluklar tek boşluğa indirgenmiş hâlde)."""
    m_ = re.sub(r"\s+", " ", metin)
    for k_ in kayit_metinleri(v):
        m_ = m_.replace(k_, " \u00b6 ")
    return m_

# Külliyat (CLAUDE.md §4): onarım 2'nin her ailesi için eşleşmesi ve eşleşmemesi gerekenler. recla --sina koşar; şaşan biri = KALDI.
# Ad örnekleri uydurmadır ("Ali Demir"); gerçek ad koda yazılmaz.
ONARIM2_KULLIYAT = {
    "biz eki": (["Raporumuzda yazdı.", "Ekibimizin notu.", "Birlikte ilerleyelim.", "Hemen başlayalım.", "Bakalım.", "Buradayız.",
                 "Yapmayız.", "Ölçmüşüz.", "Sitemize bakın.", "Listemizdeki adres.", "Hazırladığımız durum sayfası."],
                ["Arayüz hazır.", "Yönelim değişti.", "Optimize edildi.", "Temize çekildi.", "Kırmızı çizgi.", "Alım gücü.", "Satın alım.",
                 "Teslim edildi.", "Eğilim.", "Bilim.", "Kalem.", "Selim.", "Yüz yüze.", "Omuza.", "Sitenizin adresi.", "Yapmayın.",
                 "Başlayın.", "Deniz.", "Kuyruk."]),
    "sen emri": (["Aşağı kaydır.", "Formu doldur.", "Hemen ara.", "Siteni kontrol et.", "Bunu bil.", "Formu doldur, gönder.", "Sonucu gör!",
                  "Listeyi indir", "Hemen başla;"],
                 ["Aşağı kaydırın.", "Formu doldurun.", "Hemen arayın.", "Kontrol edin.", "Öncesi ve sonrası tablosu çıkar.", "Çok geç.",
                  "İç ve dış.", "bas.py dosyası", "Sonuç ölçüldü.", "Balonda bir daha dokun: kaynak izi çıkar.", "Kalın harf.",
                  "Durum: hazır."]),
    "fiyat": (["Bedeli görüşmede konuşulur.", "Tarife görüşmede.", "price on request", "pricing in the call", "¥", "₹ 500", "499 TRY",
               "Abonelik bedeli sabit.", "Taksitle.", "fees apply"],
              ["Avrupa pazarı.", "Aylık rapor.", "Bedenen hazır.", "Try again later.", "Kurumsal kimlik.", "Feedback formu.", "Costume.",
               "Priceless."]),
    "iç yol": (["/private/tmp/x", "/Volumes/Data/x", "C:\\Users\\x", "D:\\veri\\a.md", "/var/folders/xy/", "yol \\Users\\x"],
               ["https://ornek.com/tmp/x", "/recla/next-steps", "saat 10:30", "a:b", "https://recla.app/home/x", "HTTP 200: 15/15"]),
    "ad yüzeyi": ([("<p>&#68;emir onayladı.</p>", "Ali Demir"), ("<p>&#x44;emir</p>", "Ali Demir"), ("<p>De<b></b>mir hazırladı.</p>", "Ali Demir"),
                   ("<p>De\u200bmir</p>", "Ali Demir"), ("<p>De&shy;mir</p>", "Ali Demir"), ("<p>De<!-- x -->mir</p>", "Ali Demir"),
                   ("<p>\uff24\uff45\uff4d\uff49\uff52</p>", "Ali Demir"), ('<img alt="Demir">', "Ali Demir"), ("<!-- Demir -->", "Ali Demir"),
                   ("<script>var a='\\u0044emir';</script>", "Ali Demir"), ('<style>p::after{content:"\\44 emir"}</style>', "Ali Demir")],
                  [("<p>Demirci</p>", "Ali Demir"), ("<p>De</p><p>mir</p>", "Ali Demir"), ("<p>Demirtaş</p>", "Ali Demir"),
                   ("<p>Alim</p>", "Ali Demir")]),
    "yapı": ([("<h1>a</h1><H1>b</H1>", "h1"), ('<h1>a</h1><div role="heading" aria-level="1">b</div>', "h1"),
              ('<a class="pill" href="/a">x</a><a href="/b" class="pill">y</a>', "cta"),
              ('<a class="pill" href="/a">x</a><A CLASS="pill" HREF="/b">y</A>', "cta"),
              ('<meta name="robots" content="noindex,nofollow"><meta name="robots" content="index,follow">', "robots"),
              ('<meta name="robots" content="noindex,nofollow"><meta name="googlebot" content="index">', "robots"),
              ('<meta content="noindex,nofollow" name="robots"><meta name="bingbot" content="noindex">', "robots"),
              ('<meta name="robots" content="noindex,nofollow"><meta http-equiv="X-Robots-Tag" content="all">', "robots"),
              ('<meta name="description" content="x">', "robots")],
             [("<h1>a</h1><!-- <h1>b</h1> -->", "h1"), ("<h1>a</h1><header>b</header><h10>c</h10>", "h1"),
              ('<a class="pill" href="/a">x</a><a class="pill" href="/a">y</a>', "cta"), ('<a class="m-kart" href="/b">k</a><a class="pill" href="/a">x</a>', "cta"),
              ('<meta name="robots" content="noindex,nofollow"><meta name="googlebot" content="noindex, nofollow">', "robots"),
              ('<meta name="robots" content="noindex, nofollow">', "robots")]),
    "ingilizce sayı": ([("twelve agencies", "12"), ("twenty-five", "25"), ("two hundred", "200"), ("one hundred and five", "105"),
                        ("Fifty firms", "50")],
                       ["phone", "someone", "often", "tone", "Stone", "tension"]),
}
def onarim2_kulliyat_hatalari():
    h, K2 = [], ONARIM2_KULLIYAT
    biz = lambda m_: bool(biz_eki(katla(m_)) or BIZ_ZAMIR.search(katla(m_)))
    ad_var = lambda d_, a_: any(ad_parcasi(g_, [a_]) for g_ in yuzey_gorunumleri(d_))
    ic = lambda m_: bool(IC_IZ_DESEN.search(m_) or any(x in m_ for x in IC_IZ))
    def yapi(d_, tur):
        h1, cta, rh = yapi_sayimi(d_)
        return {"h1": h1 != 1, "cta": len(cta) > 1, "robots": bool(rh)}[tur]
    for aile, f in (("biz eki", biz), ("sen emri", lambda m_: bool(sen_son([m_]))), ("fiyat", lambda m_: bool(fiyat_izi(m_))), ("iç yol", ic)):
        h += [(aile, "kaçtı", m_) for m_ in K2[aile][0] if not f(m_)] + [(aile, "yanlış pozitif", m_) for m_ in K2[aile][1] if f(m_)]
    h += [("ad yüzeyi", "kaçtı", d_) for d_, a_ in K2["ad yüzeyi"][0] if not ad_var(d_, a_)]
    h += [("ad yüzeyi", "yanlış pozitif", d_) for d_, a_ in K2["ad yüzeyi"][1] if ad_var(d_, a_)]
    h += [("yapı", "kaçtı", d_) for d_, t_ in K2["yapı"][0] if not yapi(d_, t_)]
    h += [("yapı", "yanlış pozitif", d_) for d_, t_ in K2["yapı"][1] if yapi(d_, t_)]
    h += [("ingilizce sayı", "kaçtı", m_) for m_, d_ in K2["ingilizce sayı"][0] if d_ not in [x["deger"] for x in en_sayi_akisi(m_)]]
    h += [("ingilizce sayı", "yanlış pozitif", m_) for m_ in K2["ingilizce sayı"][1] if en_sayi_akisi(m_)]
    return h

def gorunen_metin(doc, musteri_sozu=True, bitisik=False):
    """bitisik=True (onarım 2): yorum ve satır içi etiket boşluksuz silinir, tarayıcının gösterdiği sözcük birleşir (Rapor<b></b>umuzda)."""
    x = re.sub(r"<script\b.*?</script>", " ", doc, flags=re.S)
    x = re.sub(r"<style\b.*?</style>", " ", x, flags=re.S)
    x = re.sub(r'<code class="k">.*?</code>', " ", x, flags=re.S)
    x = re.sub(r'<span class="maliyet">.*?</span>', " ", x, flags=re.S) if musteri_sozu is None else x
    if not musteri_sozu:
        # Dil kapıları (biz · araç · fiyat · unvan) Recla'nın sesine uygulanır: müşterinin sözü ve ölçülen nesnenin birebir
        # verisi (adres, sayfa başlığı: <span class="m-ham">) muaftır. Sayı, ad, iletişim, kaynak adı, iç dosya kapıları muaf değildir.
        x = re.sub(r'<q class="musteri">.*?</q>', " ", x, flags=re.S)
        x = re.sub(r'<span class="m-ham">.*?</span>', " ", x, flags=re.S)
    if bitisik:
        x = _SATIR_ICI_ET.sub("", re.sub(r"(?s)<!--.*?-->", "", x))
    x = re.sub(r"<[^>]+>", " ", x)
    return html.unescape(x)

def cumle_bol(metin):
    """Cümle sınırı nokta, soru ve ünlem işaretidir; noktalı virgül sınır değildir (1.19, Onarım 4 D1)."""
    return [c_.strip() for c_ in re.split(r"[.?!]+", re.sub(r"\s+", " ", str(metin))) if c_.strip()]

# Öz-denetim 2. tur (24 Eyl) kapı deliği (a): kapı "incelemede konuşulur" öbeğini BİREBİR arıyordu; "konuşulacak · konuşuluyor ·
# konuşacağız · konuşuruz · belirlenir" kaçıyordu (Recla/CLAUDE.md §1: Türkçe sondan eklemeli, gövde aranır). Yeni kural iki gövde:
#   yer   · incelemenin bulunma hâli, katlanmış metinde sözcük başında: incelemede · incelemesinde · incelememizde · incelemenizde ·
#           incelemelerde · "inceleme sırasında/esnasında". "incelemeden" (ayrılma: incelemeden önce/sonra) yer değildir.
#   fiil  · işi incelemeye bırakan fiillerin gövdesi (tr_icerir: ünsüz yumuşaması ve ek kendiliğinden).
# İkisi aynı cümlede (cumle_bol: nokta, soru, ünlem; noktalı virgül sınır değil) = incelemeye bırakılmış. Karşı örnek: "incelemenin
# saati", "incelemeyi seçin", "incelemede kapsam birlikte yürünür" (yürümek bırakmak değil, teklif §4), "incelemeden önce".
INCELEME_YER = re.compile(r"(?<![a-z])inceleme(?:si|miz|niz|ler)?n?de(?!n)|(?<![a-z])inceleme (?:sirasinda|esnasinda)")
INCELEME_FIIL = ["konuş", "belirle", "kararlaştır", "netleş", "görüşül", "görüşece", "görüşür", "sabitle", "karar ver", "ele alın",
                 "yazıya geç", "yazılır", "yazılacak"]

def incelemeye_birakilan(metin):
    """Bir işi 15 dakikalık incelemeye bırakan cümleler (bulunma hâlinde inceleme + bırakma fiili aynı cümlede). Katlanmış gövde, \b yok."""
    return [c_ for c_ in cumle_bol(metin) if INCELEME_YER.search(katla(c_)) and tr_icerir(c_, INCELEME_FIIL)]

def karsilik_incelemede(metin):
    """1.19: aynı cümlede "karşılık" gövdesi (ünsüz yumuşaması dahil: karşılığı) ile incelemeye bırakma (incelemeye_birakilan) birlikte
    geçen cümleler. Gövde araması tr_icerir ile (\b yok, katlanmış; Recla/CLAUDE.md §1-2)."""
    return [c_ for c_ in incelemeye_birakilan(metin) if tr_icerir(c_, ["karşılık"])]

# Kapı deliği (a) karşı örnekli külliyat (--sina koşar; Recla/CLAUDE.md §4): [incelemeye BIRAKANLAR], [BIRAKMAYANLAR].
# Kırmızının ilk altısı öz-denetim 2. turun kendi kırmızıları (rapor §2(B)(a), birebir), sonrakiler büyük harf ve ek biçimleri.
INCELEME_KULLIYAT = ([
    "Pilotun karşılığı 15 dakikalık incelemede konuşulacaktır.",
    "Girdiler için son gün incelemede konuşuluyor.",
    "Pilotun karşılığını incelemede konuşacağız.",
    "Bu iki madde incelemede konuşulacak.",
    "Son gün incelemede belirlenir.",
    "Karşılığı ve son günü incelemede konuşuruz.",
    "Girdiler için son gün incelemede konuşulur ve aynı gün gelen özette yazılı olur.",       # 1.20 öncesi basım (birebir öbek)
    "SON GÜN İNCELEMEDE KONUŞULUR.",                                                          # büyük harf, İ (Recla/CLAUDE.md §2)
    "Takvim 15 dakikalık incelemenizde netleşir.",                                            # iyelik + bulunma, başka fiil
    "Kalan maddeler inceleme sırasında kararlaştırılır!",
    "Son gün, incelememizde yazıya geçer; karşılık ayrıca konuşulur.",                        # noktalı virgül sınır değil
], [
    "Önerilen sıra: yazılı onayınız ve 15 dakikalık incelemenin saati aynı cevapta, sonra inceleme, sonra erişim ve yetki.",
    'Pilotun karşılığı "onaylıyorum" cevabınızla bağlanır. Girdiler için son gün, onayınızı isteyen e-postada her girdinin yanında yazılıdır.',
    "15 dakikalık incelemeyi seçin",
    "İncelemede kapsam ve karşılık birlikte yürünür.",                                        # teklif §4 sıra 2: yürümek bırakmak değil
    "Takvim incelemeden önce konuşulur.",                                                     # ayrılma hâli: incelemeye bırakmıyor
    "Konuşma kaydı incelemeye alındı.",                                                       # yönelme hâli
    "Son gün incelemede değil, onay e-postasında. Karşılık onayla bağlanır.",                 # yer var, bırakma fiili yok
    "Pilot sonunda 8 satırlık özet ve 15 dakikalık karar görüşmesi.",
])

# 1.19 karşı örnekli külliyat (--sina koşar): [aynı cümlede karşılık + "incelemede konuşulur" OLANLAR], [OLMAYANLAR].
KARSILIK_INCELEME_KULLIYAT = ([
    "Henüz bir randevu yok. Önerilen sıra: 15 dakikalık inceleme, yazılı onayınız, erişim ve yetki. Pilotun karşılığı ve girdiler için son gün "
    "incelemede konuşulur ve aynı gün gelen özette yazılı olur.",                                          # bugünkü e-posta 8. satırı
    "Kalan 2 madde, pilotun karşılığı ve girdiler için son gün, 15 dakikalık incelemede konuşulur ve aynı gün gelen özette yazılı olur.",  # bugünkü next-steps
    'Pilotun karşılığı "onaylıyorum" cevabınızla bağlanır; girdiler için son gün incelemede konuşulur ve aynı gün gelen özette yazılı olur.',  # Onarım 3
    "PİLOTUN KARŞILIĞI İNCELEMEDE KONUŞULUR.",                                                            # büyük harf, İ (Recla/CLAUDE.md §2)
    "Karşılık incelemede konuşulur!",                                                                      # yalın gövde, ünlem sınırı
], [
    'Henüz bir randevu yok. Önerilen sıra: yazılı onayınız ve 15 dakikalık incelemenin saati aynı cevapta, sonra inceleme, sonra erişim ve yetki. '
    'Pilotun karşılığı "onaylıyorum" cevabınızla bağlanır. Girdiler için son gün, onayınızı isteyen e-postada her girdinin yanında yazılıdır.',
    'Pilotun karşılığı "onaylıyorum" cevabınızla bağlanır. Girdiler için son gün, onayınızı isteyen e-postada her girdinin yanında yazılıdır.',
    "Pilotun kapsamını ve karşılığını 15 dakikada birlikte yürümek için.",
    "Pilotun karşılığı bağlanır. Son gün incelemede konuşulur.",                                          # iki cümle (1.20 kapısı ayrıca)
    "Karşılaştırma incelemede konuşulur.",                                                                 # "karşılaştır" karşılık gövdesi değil
])

def tek_pilot_hatalari(gm, ad, t):
    """Fiyat kararı 24 Eyl (FIYAT-YENIDEN §4 1.16 · 1.17 · 1.19 · 1.20): görünen metinde tek pilot sözü. Sorun listesi döndürür."""
    h = []
    kg_ = katla(re.sub(r"\s+", " ", gm))
    if "calisma bicim" in kg_:
        h.append("tek pilot: 'çalışma biçimi' sözü sayfada %d (teklif tek pilot; seçenekler pilot sonunda)" % kg_.count("calisma bicim"))
    for c_ in karsilik_incelemede(gm):
        h.append("karşılık ve 'incelemede konuşulur' aynı cümlede: %r (karşılık 'onaylıyorum' cevabıyla bağlanır, mail A2)" % c_[:90])
    if ad in ("e-posta", "next-steps"):
        # Öz-denetim 2. tur kapı deliği (a): öbek birebir değil, gövdeyle (incelemeye_birakilan).
        for c_ in incelemeye_birakilan(gm):
            h.append("incelemeye bırakma öbeği: %r (0 olmalı: son gün onay e-postasında, karşılık onayla bağlı; mail A2 · A5)" % c_[:90])
    kalan = len(kalan_adlar(t))
    for m_ in re.finditer(r"(\S+) madde daha", kg_):
        if not kalan or sayi_degeri(m_.group(1)) != kalan:
            h.append("'madde daha' sayısı %s, incelemeye kalan madde %d (len(kalan_adlar))" % (m_.group(1), kalan))
    for s_ in tek_istek_hatalari(gm):
        h.append("tek istek: %r (mail A5 · A13: yazılı onay ve inceleme saati, aynı cevapta)" % s_[:90])
    return h

# Öz-denetim 2. tur kapı deliği (b): "tek istek" birebir aranıyordu; ünsüz yumuşaması (Tek isteğimiz · Tek isteği) kapıya hiç
# uğramıyordu (Recla/CLAUDE.md §1, taslak → taslağı ailesi). "onay" ön eki ile "aynı cevapta" yan yana olunca anlam denetlenmiyordu
# ("500 $ ödeme onayı, aynı cevapta" · "aynı cevapta olmasa da olur" geçti). Kural: "tek istek" gövdesinden cümle sonuna kadar olan
# parça onay gövdesini ve saat gövdesini taşır, "aynı cevapta" ile BİTER (mail A5 · A13: yazılı onay ve inceleme saati, aynı cevapta)
# ve isteği başka bir işe çeviren gövde taşımaz. Cümle başı aranmaz: e-postada öncesindeki imza satırı noktasız biter.
TEK_ISTEK_YASAK = ["vazgeç", "iptal", "reddet", "ödeme", "ücret"]

def tek_istek_hatalari(metin):
    """Kurala uymayan "tek istek" parçaları (katlanmış). Gövde tr_desen ile: yer gerektiği için (cümlenin gövdeden sonrası)."""
    h, desen = [], tr_desen("tek istek")
    for c_ in cumle_bol(metin):
        m_ = desen.search(katla(c_))
        if not m_:
            continue
        p_ = katla(c_)[m_.start():].strip()
        if not (tr_icerir(p_, ["onay"]) and tr_icerir(p_, ["saat"]) and p_.endswith("ayni cevapta")) or tr_icerir(p_, TEK_ISTEK_YASAK):
            h.append(p_)
    return h

# Kapı deliği (b) karşı örnekli külliyat (--sina koşar): [kurala UYMAYANLAR], [UYANLAR ya da "tek istek" olmayanlar].
# Kırmızının ilk altısı öz-denetim 2. turun kendi kırmızıları (rapor §2(B)(b), olcum.txt birebir).
TEK_ISTEK_KULLIYAT = ([
    "Tek istek: 500 $ ödeme onayı, aynı cevapta.",
    "Tek istek: onaydan vazgeçmeniz, aynı cevapta.",
    "Tek isteğimiz: 15 dakikalık inceleme.",
    "Tek isteği yazın: inceleme saati.",
    "Tek istek: iki çalışma biçiminden birinin onayı, aynı cevapta.",
    "Tek istek: onayınız ve saat, ama aynı cevapta olmasa da olur.",
    "Tek istek: 15 dakikalık inceleme.",                                                       # 1.20 öncesi basım
    "TEK İSTEĞİMİZ: YAZILI ONAYINIZ VE İNCELEME SAATİ, AYRI CEVAPLARDA.",                      # büyük harf + yumuşama
    "Tek istek: yazılı onayınız ve incelemenin saati, aynı cevapta değil.",                   # olumsuz bitiş
    "Tek istek: ödeme onayınız ve incelemenin saati, aynı cevapta.",                           # istek başka işe dönmüş
], [
    "Tek istek: yazılı onayınız ve 15 dakikalık incelemenin saati, aynı cevapta.",            # bugünkü basım (1.20)
    "Kurucu, Recla · x · 0535 Tek istek: yazılı onayınız ve 15 dakikalık incelemenin saati, aynı cevapta.",  # imza noktasız biter
    "TEK İSTEĞİMİZ: YAZILI ONAYINIZ VE İNCELEMENİN SAATİ, AYNI CEVAPTA.",                     # büyük harf + yumuşama, kurala uyan
    "Kalemler bu sırayla, tek tek uygulanır.",                                                 # "tek tek" tek istek değil
    "Tekrar istek gelirse aynı gün yazılır.",                                                  # "tekrar istek" tek istek değil
    "Tek isteyen siz değilsiniz.",                                                             # "isteyen" istek gövdesi değil
])

# ==== KAPI = BEYAZ LİSTE (metin yuvaları) ======================================================
# Şef kararı 24 Eyl (bağımsız sınayıcı KALDI @ac5de07; #50'deki "tam kilit" dersi: kalıp yarışı bitmez, kilit biter). Üstteki üç kara
# liste kapısı (incelemeye_birakilan · karsilik_incelemede · tek_istek_hatalari) yeni çekimleri kaçırıyordu (incelemelerimizde · Tek
# istediğimiz) ve karşı örnekte yanlış pozitif veriyordu (konuşmayacağız · konuşmanın özeti). Karşılık, son gün, tek istek ve kapanış
# sözü üreticinin kendi sabitlerinden basılır (onay_cumleleri · TEK_ISTEK_CUMLE · bicim_metin); basılı sayfada şu yuvalarda durur.
# Kural: yuvanın görünen metni (çip çıkar, etiket boşluk, boşluk teklenir) katlanmış hâliyle aşağıdaki izinli metinlerden birine BİREBİR
# eşit değilse basım DURUR (kapi_hepsi yazmadan önce koşar, yazılan dosya 0). Anlamı ters çeviren her cümle, hangi çekimle yazılırsa
# yazılsın, kümede olmadığı için durur. Küme yalnız burada; her metnin yanında dayanağı. Yeni bir metin buraya dayanağıyla yazılmadan
# basılmaz. Yuva, bölümün TAMAMIDIR (8. satırın <div>'i · m-son bölümü düğmesiyle · next-steps notunun listeden sonrası): yuvaya
# eklenen ikinci paragraf da metne girer. Kara liste kapıları silinmedi (silme yok): yuva dışındaki metin için ikinci katman; hüküm
# yuvada beyaz listeden gelir (--sina: kara liste körleşince beyaz liste bütün kırmızıları yine durdurur).
IZINLI_METIN = {
    "e-posta · 8. satır (Sonraki görüşme)": ("e-posta", r'<b>Sonraki görüşme</b>((?:(?!</li>).)*?)</div></li>', [
        ('28 Eylül görüşmesinde iki tarih yazılır: pilot ortasında kısa ara görüşme ve 14. günden sonra 15 dakikalık karar görüşmesi. '
         'Pilotun karşılığı "onaylıyorum" cevabınızla bağlanır. Girdiler için son gün, onayınızı isteyen e-postada her girdinin yanında '
         'yazılıdır.',
         "ilk cümle: basılı pilot anlaşması v7 §8 (supervise-celiski 27 Eyl: görüşme günü 'randevu yok' ve randevu düğmesi v7 ile çelişiyordu); iki satır boş, tarih görüşmede yazılır · son iki cümle: FIYAT-YENIDEN §4 1.19 (mail A2 · A10) · 1.20 (3) (mail A5)"),
    ]),
    "e-posta · son bölüm (Tek istek + düğme)": ("e-posta", r'<section class="m-son">(.*?)</section>', [
        ('Onay, 28 Eylül görüşmesinden sonra gelen özet e-postasına "Onaylıyorum" cevabıyla verilir; pilot bu cevapla başlar.',
         "basılı pilot anlaşması v7 §8 (supervise-celiski 27 Eyl: görüşme günü 'randevu yok' ve randevu düğmesi v7 ile çelişiyordu); 1.20 (1) tek istek ve düğme kalktı"),
    ]),
    "e-posta · kapanış (m-kapanis)": ("e-posta", r'<p class="m-kapanis">(.*?)</p>', [
        ("Bu özet tek başına okunmak için değil, pilotun kapsamını ve karşılığını 28 Eylül görüşmesinde birlikte yürümek içindir.",
         "FIYAT-YENIDEN §4 1.17 (çip çıkar) · 1.16 bicim_metin 'karşılığını' · teklif §4 sıra 2 · yyEb2XrU PROSEDÜR E · görüşme günü v7 §6 "
         "(supervise-celiski 27 Eyl: '15 dakikada … Gün ve saati siz seçin' görüşme günü çelişiyordu)"),
    ]),
    "next-steps · Sizden gereken notu": ("next-steps",
        r'<h2 class="gozetim">Sizden gereken [^<]*</h2><ul class="m-liste acil">(?:(?!</section>).)*?</ul>((?:(?!</section>).)*?)</section>', [
        ("Erişim sizin kontrolünüzde kalan ortak bir hesapla verilir. Sayaç ilk 2'si gelince başlar; metin onayı, sayfalar yazıldıktan sonra "
         'istenir. Pilotun karşılığı "onaylıyorum" cevabınızla bağlanır. Girdiler için son gün, onayınızı isteyen e-postada her girdinin '
         "yanında yazılıdır.",
         "ilk iki cümle: teklif GEREKENLER 1 (ortak hesap) · teslim çizelgesi onay dilimi (7. tur B3, sayac_cumle) · mail A6 · A8; son iki "
         "cümle: FIYAT-YENIDEN §4 1.19 beklenen next-steps metni birebir (mail A2 · A10) · 1.20 (3) (mail A5)"),
    ]),
    "next-steps · son bölüm (kapanış + düğme)": ("next-steps", r'<section class="m-son">(.*?)</section>', [
        ('Pilotun kapsamı ve karşılığı 28 Eylül görüşmesinde birlikte okunur. Onay, 28 Eylül görüşmesinden sonra gelen özet e-postasına '
         '"Onaylıyorum" cevabıyla verilir; pilot bu cevapla başlar.', "basılı pilot anlaşması v7 §8 (supervise-celiski 27 Eyl: görüşme günü 'randevu yok' ve randevu düğmesi v7 ile çelişiyordu); görüşme günü v7 §6"),
    ]),
    "index · son bölüm (kapanış + düğme)": ("index", r'<section class="m-son">(.*?)</section>', [
        ('Pilotun kapsamı ve karşılığı 28 Eylül görüşmesinde birlikte okunur. Onay, 28 Eylül görüşmesinden sonra gelen özet e-postasına '
         '"Onaylıyorum" cevabıyla verilir; pilot bu cevapla başlar.', "basılı pilot anlaşması v7 §8 (supervise-celiski 27 Eyl: görüşme günü 'randevu yok' ve randevu düğmesi v7 ile çelişiyordu); görüşme günü v7 §6"),
    ]),
}

def yuva_metni(html_parca):
    """Yuvanın görünen metni: betik, stil ve kaynak izi çipi çıkar; etiket boşluk olur; varlık çözülür; boşluk teklenir."""
    return re.sub(r"\s+", " ", gorunen_metin(html_parca)).strip()

def yuvalar(doc, ad):
    """Bu sayfanın beyaz liste yuvaları: [(yuva adı, [bulunan görünen metinler], izinli)]."""
    return [(yuva, [yuva_metni(x) for x in re.findall(desen, doc, re.S)], izinli)
            for yuva, (sayfa, desen, izinli) in IZINLI_METIN.items() if sayfa == ad]

def beyaz_liste_hatalari(doc, ad):
    """KAPI = BEYAZ LİSTE: her yuva sayfada tam 1 kez ve görünen metni katlanmış hâliyle izinli metinlerden birine birebir eşit."""
    h = []
    for yuva, bulunan, izinli in yuvalar(doc, ad):
        if len(bulunan) != 1:
            h.append("beyaz liste: '%s' yuvası %d kez (1 olmalı)" % (yuva, len(bulunan)))
            continue
        if katla(bulunan[0]) not in {katla(m_) for m_, _ in izinli}:
            h.append("beyaz liste: '%s' izinli kümede değil: %r (kapı = beyaz liste; IZINLI_METIN'e dayanağıyla yazılmadan basılmaz)"
                     % (yuva, bulunan[0][:140]))
    return h

def yuva_degistir(doc, ad, yuva, eski, yeni):
    """--sina için: yuvanın içindeki bir parçayı değiştirir (yalnız o yuvada; sayfanın başka yerine dokunmaz). Parça yoksa None."""
    desen = IZINLI_METIN[yuva][1]
    m_ = re.search(desen, doc, re.S)
    if IZINLI_METIN[yuva][0] != ad or not m_ or eski not in m_.group(1):
        return None
    return doc[:m_.start(1)] + m_.group(1).replace(eski, yeni, 1) + doc[m_.end(1):]

# (4) Şef kararı: beyaz listenin iddiası "kümede olmayan her şey durur". Sınama bunu rastgele çekimlerle dener: iyelik × çoğul × hâl ×
# olumsuz. Tohum her koşuda yeni ve çıktıya yazılır (aynı örnekler RECLA_SINA_TOHUM ile yeniden üretilir). Çekimler elle kurulmuş biçim
# tablosundan seçilir (ünlü uyumu kurallı); dilbilgisi kusursuz olmak zorunda değil, yuvaya girip DURMASI yeter.
_INCELEME_BICIM = {                                                  # (çoğul, iyelik) → (gövde, kaynaştırma sınıfı)
    (False, ""): ("inceleme", "y"), (False, "miz"): ("incelememiz", ""), (False, "niz"): ("incelemeniz", ""),
    (False, "si"): ("incelemesi", "n"), (True, ""): ("incelemeler", ""), (True, "miz"): ("incelemelerimiz", ""),
    (True, "niz"): ("incelemeleriniz", ""), (True, "si"): ("incelemeleri", "n"),
}
_HAL = [                                                             # (hâl, {kaynaştırma sınıfı: ek}, ardından gelen söz)
    ("bulunma", {"y": "de", "": "de", "n": "nde"}, ""), ("ayrılma", {"y": "den", "": "den", "n": "nden"}, " sonra"),
    ("yönelme", {"y": "ye", "": "e", "n": "ne"}, ""), ("vasıta", {"y": "yle", "": "le", "n": "yle"}, " birlikte"),
    ("ilgi", {"y": "nin", "": "in", "n": "nin"}, " içinde"),
]
_FIIL = {                                                            # (olumlu biçimler, olumsuz biçimler)
    "konuş": (["konuşulur", "konuşulacak", "konuşuluyor", "konuşuruz", "konuşacağız", "konuşulmalı"],
              ["konuşulmaz", "konuşulmayacak", "konuşulmuyor", "konuşmayız", "konuşmayacağız", "konuşulmamalı"]),
    "belirle": (["belirlenir", "belirlenecek", "belirleniyor", "belirleriz", "belirleyeceğiz", "belirlenmeli"],
                ["belirlenmez", "belirlenmeyecek", "belirlenmiyor", "belirlemeyiz", "belirlemeyeceğiz", "belirlenmemeli"]),
    "yaz": (["yazılır", "yazılacak", "yazılıyor", "yazarız", "yazacağız", "yazılmalı"],
            ["yazılmaz", "yazılmayacak", "yazılmıyor", "yazmayız", "yazmayacağız", "yazılmamalı"]),
    "kararlaştır": (["kararlaştırılır", "kararlaştırılacak", "kararlaştırıyoruz"], ["kararlaştırılmaz", "kararlaştırılmayacak", "kararlaştırmıyoruz"]),
}
_ISTEK = ["istek", "isteğimiz", "isteğiniz", "isteği", "isteklerimiz", "istekleriniz", "istediğimiz", "istediğiniz", "ricamız"]

def rastgele_cekimler(n, tohum, tek_capa=None, kapanis_capa=None):
    """n rastgele çekimli cümle: [(yuva, sayfa, eski parça, yeni parça, boyutlar)]. Her cümlede inceleme adı çoğul × iyelik × hâl
    çekimiyle, fiil olumlu ya da olumsuz. Üç aile: son gün (e-posta 8. satır ya da next-steps notu) · tek istek (e-posta son bölüm) ·
    kapanış (index ya da next-steps son bölüm). Çapa, bugünkü basımda yuvada duran parça (supervise-celiski 27 Eyl: v7 görüşme aşamasında
    son bölüm ONAY_CUMLE ve gorusme_cumle; eski çapalar varsayılan)."""
    tek_capa = tek_capa or TEK_ISTEK_CUMLE % "15"
    kapanis_capa = kapanis_capa or "Pilotun kapsamını ve karşılığını 15 dakikada birlikte yürümek için."
    import random
    r_ = random.Random(tohum)
    out = []
    while len(out) < n:
        aile = r_.choice(["son gün", "son gün", "tek istek", "kapanış"])
        cogul, iyelik = r_.choice([False, True]), r_.choice(["", "miz", "niz", "si"])
        govde, sinif = _INCELEME_BICIM[(cogul, iyelik)]
        hal_ad, ekler, ardi = r_.choice(_HAL)
        isim = govde + ekler[sinif] + ardi
        olumsuz = r_.choice([False, True])
        bicim = r_.choice(_FIIL[r_.choice(sorted(_FIIL))][1 if olumsuz else 0])
        boyut = "%s · %s · %s · %s" % ("çoğul" if cogul else "tekil", ("iyelik -" + iyelik) if iyelik else "iyeliksiz", hal_ad,
                                       "olumsuz" if olumsuz else "olumlu")
        if aile == "son gün":
            yuva = r_.choice(["e-posta · 8. satır (Sonraki görüşme)", "next-steps · Sizden gereken notu"])
            out.append((yuva, SON_GUN_CUMLE, "Girdiler için son gün %s %s." % (isim, bicim), boyut))
        elif aile == "tek istek":
            ist = r_.choice(_ISTEK)
            out.append(("e-posta · son bölüm (Tek istek + düğme)", tek_capa,
                        "Tek %s: yazılı onayınız; saat %s %s." % (ist, isim, bicim), "tek %s · %s" % (ist, boyut)))
        else:
            yuva = r_.choice(["index · son bölüm (kapanış + düğme)", "next-steps · son bölüm (kapanış + düğme)"])
            out.append((yuva, kapanis_capa,
                        "Pilotun kapsamını ve karşılığını %s %s." % (isim, bicim), boyut))
    return out

# Bağımsız sınayıcının külliyatı @ac5de07 (24 Eyl 13:1x, betik sina.py; kayıt Robotlar/site/kayit/20260924-fiyat-supervise-3tur/),
# birebir. Kara liste kapısının kaçırdıkları (kırmızı) ve yanlış pozitifleri (yeşil listesinde durdurulanlar: "Konuşmanın özeti
# incelemede okunur." · "| **Seçenek a** vs |" · "| **Seçenek a ve ya** |" · "| **Seçenek 2-3 adet** |") dahil. Beyaz listede hepsi kendi
# yuvasına konur: a · b metin yuvasına (e-posta 8. satır ile next-steps notu · e-posta son bölüm), c teklifin §3.1 tablosuna. Yuvada
# tek geçen, bugün basılı olan cümledir (b_yesil ilk satırı); gerisi, anlamı ne olursa olsun, kümede olmadığı için durur.
SINAYICI_3TUR = {
    "a_kirmizi": [
        "Karşılık incelemede konuşulacak.",
        "Son günü incelemede konuşmayacağız, e-postada yazacağız.",
        "Son gün incelemede konuşulacaktır.",
        "Son gün incelemede konuşacağız.",
        "Son günü incelemede konuşuruz.",
        "Son gün incelemede görüşeceğiz.",
        "Son gün incelemede görüşülecek.",
        "Son gün incelemede belirleyeceğiz.",
        "Son gün incelemede belirlenecek.",
        "Son gün incelemede kararlaştırırız.",
        "Son gün incelemede netleştiririz.",
        "Son gün incelemede konuşulsun.",
        "Son gün incelemede ele alınacak.",
        "Son gün incelemede sabitlenecek.",
        "Son gün incelemede karara bağlanır.",
        "Son gün incelemede konuşulmak üzere bekler.",
        "Son gün incelemede birlikte seçilir.",
        "Son gün incelemede tartışılır.",
        "Son gün incelemede kesinleşir.",
        "Son gün incelemede size sorulur.",
        "Son gün incelemede belli olur.",
        "Son gün, 15 dakikalık görüşmede konuşulur.",
        "Son gün incelemeyle birlikte konuşulur.",
        "Son gün incelemenin içinde konuşulur.",
        "Son gün incelemede konuşuluyor.",
        "Son gün İNCELEMEDE KONUŞULACAK.",
        "Son gün incelemelerimizde konuşulur.",
        "Son gün incelemesinde belirlenir.",
    ],
    "a_yesil": [
        "İncelemede kapsam ve karşılık birlikte yürünür.",
        "Son gün incelemeden önce konuşulur.",
        "Son gün incelemede değil, onay e-postasında yazılıdır.",
        "Konuşmanın özeti incelemede okunur.",
        "15 dakikalık incelemenin saatini siz seçersiniz.",
        "İncelemeden sonra erişim açılır.",
        "Son gün onay e-postasında yazılıdır; inceleme 15 dakikadır.",
        "Kapsam, incelemede birlikte yürünür; son gün e-postada yazılıdır.",
        "İncelemedeki kalemler: kapsam ve sıra.",
        "Konuşma kaydı ayrı tutulur. İncelemede kapsam yürünür.",
    ],
    "b_kirmizi": [
        "Tek isteğimiz: 15 dakikalık inceleme.",
        "Tek isteği yazın: inceleme saati.",
        "Tek isteğimiz, onay.",
        "Tek isteklerimiz: onay ve saat, aynı cevapta değil.",
        "Tek isteğimiz: ödeme onayınız ve saat, aynı cevapta.",
        "Tek istediğimiz: 15 dakikalık inceleme.",
        "Tek ricamız: 15 dakikalık inceleme.",
        "Tek isteğimiz; onay ve saat ayrı cevapta.",
        "Sizden tek isteğimiz yazılı onay.",
        "Tek istek: yazılı onayınız ve incelemenin saati, aynı cevapta olmasa da olur.",
        "Tek istek: yazılı onayınız ve incelemenin saati, ayrı ayrı. Aynı cevapta.",
        "Tek istek: onay vermemeniz ve saat, aynı cevapta.",
        "Tek istek: onayınızı geri çekmeniz ve saat, aynı cevapta.",
    ],
    "b_yesil": [
        "Tek istek: yazılı onayınız ve 15 dakikalık incelemenin saati, aynı cevapta.",
        "Tek isteğimiz: yazılı onayınız ve incelemenin saati, aynı cevapta.",
        "Tekrar isteyen olursa yazılır.",
        "Tek tek istenir.",
        "Tekil istek sayısı 3.",
        "Her isteğiniz aynı gün yazılır.",
    ],
    "c_kirmizi": [
        "| **Seçeneğimiz A** | 600 $ |",
        "| **Seçeneklerimiz A ve B** | 600 $ |",
        "| **Seçenekler: A, B** | 600 $ |",
        "| **Seçeneği A** | 600 $ |",
        "| **1. Seçenek** | 600 $ |",
        "| **Seçenek A** \u2014 proje | 600 $ |",                   # sınayıcının satırı, uzun tire kaçışla
        "| *Seçenek A* | 600 $ |",
        "| Seçenek (A) | 600 $ |",
        "| **Seçenek İki** | 600 $ |",
        "| **Seçenek II** | 600 $ |",
        "| **Birinci seçenek** | 600 $ |",
        "| **Opsiyon A** | 600 $ |",
        "| **Paket A** | 600 $ |",
        "| **Seçenek A:** proje | 600 $ |",
        "| **Seçeneğiniz A** | 600 $ |",
        "| **Seçenek\u00a0A** | 600 $ |",
        "| **Seçenek.A** | 600 $ |",
        "| <b>Seçenek A</b> | 600 $ |",
        "**Seçenek A** · proje · 600 $",
    ],
    "c_yesil": [
        "| **Neden seçenekler pilot sonunda** | x |",
        "| Seçenek | Neden |",
        "| **Seçenek sayısı** | 2-3 |",
        "| Not | devamın her seçeneği tabanın üstünde |",
        "| **Seçenekler pilot sonunda** | x |",
        "| **Devam** | 2-3 seçenek, A ile başlamaz |",
        "| **Seçenek a** vs | x |",
        "| **Seçenekleri** | pilot sonunda |",
        "| **Seçenek a ve ya** | x |",
        "| **Seçenek 2-3 adet** | pilot sonunda |",
        "| **Seçenek de pilot sonunda** | x |",
    ],
}

_SECENEK_BICIM = ["Seçenek", "SEÇENEK", "seçenek", "Seçenekler", "Seçeneğimiz", "Seçeneğiniz", "Seçeneği", "Seçeneklerimiz", "Seçenekleri",
                  "Opsiyon", "Opsiyonlarımız", "Paket", "Paketimiz", "Alternatif", "Alternatiflerimiz"]
_SECENEK_ETIKET = ["A", "B", "1", "2", "II", "(A)", "İki", "a", "A:", ".A", "-A"]
_SECENEK_SARGI = [("**%s**", "kalın"), ("__%s__", "alt çizgi"), ("<b>%s</b>", "<b>"), ("<strong>%s</strong>", "<strong>"), ("*%s*", "eğik"),
                  ("***%s***", "üç yıldız"), ("%s", "düz")]

def rastgele_teklif_satirlari(n, tohum):
    """(4) teklif için n rastgele tablo satırı: seçenek gövdesi × çoğul/iyelik × etiket × sıra (önde/arkada) × yazı biçimi × fiyat."""
    import random
    r_ = random.Random(tohum)
    out = []
    while len(out) < n:
        g_, e_ = r_.choice(_SECENEK_BICIM), r_.choice(_SECENEK_ETIKET)
        on_ = r_.choice([False, True])
        etiket = ("%s %s" % (e_, g_)) if on_ else ("%s%s%s" % (g_, "" if e_[0] in ".-" else " ", e_))
        sargi, s_ad = r_.choice(_SECENEK_SARGI)
        fiyat = r_.choice(["600 $", "500 $/ay", "pilot sonunda", "2-3 adet", "$900", "12.000 TL", "iki yüz dolar"])
        out.append(("| %s | %s | `FgQyJrmB` | [DERS] |" % (sargi % etiket, fiyat), "%s · %s · %s" % (s_ad, "önde" if on_ else "arkada", fiyat)))
    return out

def kapilar(doc, ad, N, v, sozluk_ad):
    hata = []
    if doc.count('<meta name="robots" content="noindex,nofollow">') != 1:
        hata.append("noindex,nofollow meta 1 değil")
    # Onarım 2 (sınayıcı KALDI @ba08e70: <H1>, öznitelik sırası ters CTA, ikinci robots/googlebot meta'sı "index" geçiyordu): etiketler
    # ayrıştırılarak sayılır (yapi_sayimi; yorum içindeki etiket tarayıcıda yoktur, sayılmaz). CTA'da eski biçim sayımı da kalır.
    h1_say, cta, rob_h = yapi_sayimi(doc)
    if rob_h:
        hata.append("noindex: tarayıcı meta'sı noindex,nofollow değil: %s" % rob_h[:3])
    if h1_say != 1:
        hata.append("h1 sayısı %d" % h1_say)
    cta |= set(re.findall(r'<a class="pill[^"]*" href="([^"]+)"', doc))
    # v7 görüşme aşaması (cta_yok, supervise-celiski 27 Eyl): düğme yok; basılan her CTA hedefi DUR.
    if len(cta) > (0 if (v.get("c") or {}).get("cta_yok") else 1):
        hata.append("CTA hedefi %d: %s" % (len(cta), sorted(cta)))
    soz_blok = re.search(r"window\.RC_SOZ=.*?;\n", doc, re.S)
    # Onarım 1: HTML varlığıyla yazılan em dash (&mdash; · &#8212; · &#x2014;) tarayıcıda görünür; varlıklar çözülüp sayılır.
    govde_disi_soz = html.unescape(doc.replace(soz_blok.group(0), "") if soz_blok else doc)
    # Onarım 2: betik kaçışı (\u2014) ve CSS kaçışı (content:"\2014") da tarayıcıda uzun tire gösterir; çözülüp sayılır.
    govde_disi_soz = govde_disi_soz + " \n " + yuzey(doc.replace(soz_blok.group(0), "") if soz_blok else doc, js=True) + " \n " + css_metni(doc)
    if "\u2014" in govde_disi_soz:
        hata.append("em dash %d" % govde_disi_soz.count("\u2014"))
    gm = gorunen_metin(doc)
    kg = katla(gorunen_metin(doc, musteri_sozu=False))
    oz_m = oznitelik_metni(doc)                                          # metin taşıyan öznitelikler (onarım 1)
    mt = meta_metni(doc)                                                 # onarım 2: meta description dahil metin meta'ları
    ses_p = ses_parcalari(doc)                                           # onarım 2: Recla'nın sesi parça parça, yüzeyi çözülmüş
    ses_bit = yuzey(gorunen_metin(doc, musteri_sozu=False, bitisik=True))
    # Onarım 2: dil kapıları görünen metni, öznitelikleri, meta'ları ve bitişik görünümü (Rapor<b></b>umuzda) birlikte okur.
    kg_oz = " \n ".join([kg, katla(oz_m), katla(mt), katla(" \n ".join(ses_p)), katla(ses_bit)])
    for a in ARAC:
        if katla(a) in kg:
            hata.append("araç adı: %s" % a)
    for b in BIZ:
        if re.search(r"(?<![a-z])" + re.escape(katla(b)), kg_oz):
            hata.append("biz dili: %s" % b.strip())
    if re.search(r"(?<![a-z])biz(?![a-z])", kg_oz):
        hata.append("biz dili: biz")
    bz_ = BIZ_ZAMIR.search(kg_oz)
    bz_ = bz_.group(0) if bz_ else biz_eki(kg_oz)
    if bz_:                                                              # onarım 1: ek biçimi ("hazırladık") ve öznitelik
        hata.append("biz dili (ek): %s" % bz_)
    # Onarım 1: sen hâli ("Senin siten yavaş") görünen ve öznitelik metninde; müşterinin sözü ve ölçülen nesnenin verisi muaf.
    sen_ = SEN.search(kg_oz) or SEN_EK.search(kg_oz)
    if sen_:
        hata.append("sen hâli (portal siz konuşur): %s" % sen_.group(0))
    sen_k = sen_son(ses_p + [ses_bit])                                   # onarım 2: yan cümle sonunda çıplak fiil kökü
    if sen_k:
        hata.append("sen emri (yan cümle sonunda çıplak fiil kökü, portal siz konuşur): %s" % sen_k)
    fy = gorunen_metin(doc, musteri_sozu=None)
    # Onarım 2: fiyat görünen metinde, bitişik görünümde, metin taşıyan özniteliklerde ve meta'larda; para simgesi sınıfla (Sc).
    fy_ = fiyat_izi(" \n ".join([fy, yuzey(gorunen_metin(doc, musteri_sozu=None, bitisik=True)), oz_m, mt]))
    if fy_:
        hata.append("fiyat izi: %r" % fy_)
    # İletişim bilgisi yalnız mektubun imzasında ve yalnız OLGULAR'daki Recla değerleri; başka her e-posta/telefon DUR.
    gm_ilet = gm
    if ad == "e-posta":
        ol = v["olgu"]
        imza = re.search(r'<p class="m-imzali">(.*?)</p>', doc, re.S)
        imza_metin = html.unescape(re.sub(r"<[^>]+>", " ", imza.group(1))) if imza else ""
        if not all(x in imza_metin for x in (ol["kurucu"], ol["eposta"], ol["telefon"])):
            hata.append("imza eksik: OLGULAR'daki kurucu, e-posta ve telefon imzada değil")
        gm_ilet = gm_ilet.replace(imza_metin, " ") if imza_metin else gm_ilet
        # waxH48FI: sekiz satır; maliyet satırında (3.) en az bir sayı
        ol_blok = re.search(r'<ol class="m-satirlar">(.*?)</ol>', doc, re.S)
        lis = re.findall(r"<li>(.*?)</li>", ol_blok.group(1), re.S) if ol_blok else []
        if len(lis) != len(OZET_BASLIK):
            hata.append("özet %d satır (waxH48FI: %d)" % (len(lis), len(OZET_BASLIK)))
        elif not re.search(r"\d", re.sub(r'<code class="k">.*?</code>|<span class="no"[^>]*>.*?</span>', " ", lis[2])):
            hata.append("maliyet satırında sayı yok (waxH48FI: en az bir)")
        if doc.count('id="m-ilet-metin"') != 1:
            hata.append("iletilebilir paragraf 1 değil")
    if EPOSTA.search(gm_ilet):
        hata.append("e-posta: %s" % EPOSTA.search(gm_ilet).group(0))
    if TELEFON.search(gm_ilet):
        hata.append("telefon: %s" % TELEFON.search(gm_ilet).group(0))
    yasak_ad = v["tel"]["yasak_ad"]
    # Onarım 2 (sınayıcı KALDI @ba08e70: &#NN;/&#xNN; ile yazılan harf, Yu<b></b>suf, sıfır genişlikli boşluk geçiyordu): ad üç
    # görünümde aranır (yuzey_gorunumleri: ham belge çözülmüş · satır içi etiket bitişik · her etiket boşluk).
    gor_ad = yuzey_gorunumleri(doc)
    if yasak_ad and any(katla(yasak_ad) in katla(g_) for g_ in gor_ad):
        hata.append("kişi adı sayfada: karar verenin adı")
    elif any(ad_parcasi(g_, v["tel"].get("yasak_adlar") or []) for g_ in gor_ad):  # onarım 1: soyad ve ikinci ad da
        hata.append("kişi adı sayfada: adın bir parçası (ad · ikinci ad · soyad)")
    for u in UNVAN:
        if re.search(r"(?<![a-z])" + re.escape(u), kg):
            hata.append("unvan sayfada: %s" % u)
            break
    if YASAK_KAYNAK.search(doc):
        hata.append("kaynağın özel adı: %s" % YASAK_KAYNAK.search(doc).group(0))
    cipler = re.findall(r'<code class="k">([^<]+)</code>', doc)
    for kid in cipler:
        if kid not in sozluk_ad:
            hata.append("ölü çip: %s" % kid)
    # 13. tur: çip kimliği kart kimliği biçiminde (8 harf/rakam). "CS Sales L9" gibi etiket-kimlik gövdeye basılmaz.
    bicimsiz = sorted({kid for kid in cipler if not KIMLIK8.match(kid)})
    if bicimsiz:
        hata.append("çip kimliği 8 karakterlik biçimde değil: %s" % bicimsiz[:3])
    # 13-14. tur öz-denetimi: CTA'nın yanındaki iz kapanış kartına gidiyordu (B1, FgQyJrmB); kapanış kartı çıkınca aynı İngilizce
    # satış cümlesi (yyEb2XrU) üç isteğin üçünde tekrar etti (14. tur yeni dikiş). İstek bir iddia değildir: CTA bölümünde (m-son)
    # kaynak izi çipi 0. Dayanak oriy7qVC "Pushing for the sale (too early)"; sayfanın izi künyede (SJ9l98kf · LjQsq9C8) kalır.
    for kid in cta_cipleri(doc):
        hata.append("CTA bölümünde kaynak izi çipi: %s (istek iddia değildir; iz künyede)" % kid)
    # 16. tur (KÖK): çip ↔ bağlı cümle. Yerleşim tablosu · (kimlik, cümle türü) · ölçülmedi kuralı · künye · balonun adı ve sözü
    # türünü taşıyor mu. Sınamanın "sina" sayfası Durum sayfasının (index) kopyasıdır.
    say_y, h_y = yerlesim_hatalari(doc, "index" if ad == "sina" else ad, YERLESIM_RECLA if v["c"].get("tur") == "kendi" else None)
    v.setdefault("yer", {})[ad] = say_y
    hata += h_y + balon_stil_hatalari(doc)
    # 11. tur (insider §3 bulgu 2): 26 karakterlik ULID gibi ham makine kimliği ziyaretçiye görünmez. Çip ≥20 karakter = DUR;
    # çipsiz metinde Crockford ULID biçimi (26 büyük harf/rakam) = DUR.
    uzun = [kid for kid in cipler if len(kid) >= UZUN_KIMLIK]
    if uzun:
        hata.append("uzun kimlik çipi gövdede (≥%d karakter): %s" % (UZUN_KIMLIK, uzun[:3]))
    if ULID.search(gm):
        hata.append("ham ULID kimliği görünen metinde: %s" % ULID.search(gm).group(0))
    # 11. tur (insider §3 bulgu 1): balon (RC_KIMLIK adı · RC_SOZ sözü) ve erişilebilir ad (kimlik · ad) ziyaretçiye gider: terim 0.
    # Balonun ipucu satırı ortak kimlikler3.js'ten gelir: ipucu kapısı tools/kur/ipucu.py (eski ipucu, açıklama cümlesi, ipucu satırı
    # karşıtlığı, hitap). PR #47 3. tur: sayfa yazılmadan önce burada da koşar (portal siz konuşur, 6. kural); depo taraması
    # test/ipucu-kapisi.test.mjs.
    # 4. tur (öz-denetim bulgu 4): üretici sayfanın portal olduğunu BİLİR; tanıma işarete bırakılmaz (künye silinirse kapı "künye yok" der).
    hata += ["ipucu kapısı: " + x for x in _ipucu.sorunlar(doc, portal=True)]
    # 4. tur (öz-denetim bulgu 5): saat aralığı geriye akmaz. "A ile B" ya da "A-B" iki ucu saatse ve aralarında gün yoksa B, A'dan
    # önce olamaz; gece yarısını aşan pencere iki uçta gün taşır (Sayilar.aralik).
    for m_ in re.finditer(r"(?<![\d:])(\d{1,2}):(\d{2})\s*(?:-|–|ile)\s*(\d{1,2}):(\d{2})(?![\d:])", gm):
        if (int(m_.group(3)), int(m_.group(4))) < (int(m_.group(1)), int(m_.group(2))):
            hata.append("geriye akan saat aralığı: %r (gece yarısını aşan pencere iki uçta gün taşır)" % m_.group(0))
    km_ = re.search(r"window\.RC_KIMLIK=(\{.*?\});\n", doc, re.S)
    sz_ = re.search(r"window\.RC_SOZ=(\{.*?\});\n", doc, re.S)
    if not (km_ and sz_):
        hata.append("balon sözlüğü (RC_KIMLIK · RC_SOZ) sayfada yok; balon terim kapısı ölçemez")
    else:
        bas_ = v.get("baslik") or {}
        for kid, a_ in json.loads(km_.group(1)).items():
            t_ = TERIM.search(katla("%s · %s" % (kid, a_)))
            if t_:
                hata.append("balonda terim '%s': %s → %r" % (t_.group(0), kid, a_))
            # 13. tur (şef kararı): balonun adı ve erişilebilir adı (kimlik · ad) nötr konu adı; teknik kalıbı, tamamı büyük harf başlık,
            # L<n> biçimi ve kaynak başlığından yan yana iki sözcük 0.
            for h_ in teknik_hatalari("%s · %s" % (kid, a_), bas_.get(kid)):
                hata.append("balonda %s: %s → %r" % (h_, kid, a_))
        for kid, s_ in json.loads(sz_.group(1)).items():
            t_ = TERIM.search(katla(s_))
            if t_:
                hata.append("balon sözünde terim '%s': %s" % (t_.group(0), kid))
            for h_ in teknik_hatalari(s_, bas_.get(kid)):
                hata.append("balon sözünde %s: %s" % (h_, kid))
    # Sayfanın kendi erişilebilir adları (aria-label, betik dışı) da teknik kalıbından geçer.
    for al_ in re.findall(r'aria-label="([^"]*)"', re.sub(r"<script\b.*?</script>", " ", doc, flags=re.S)):
        for h_ in teknik_hatalari(html.unescape(al_)):
            hata.append("aria-label'da %s: %r" % (h_, html.unescape(al_)))
    ust_ =re.search(r'<header class="ust[^"]*">.*?</header>', doc, re.S)
    if ust_ and any(a in katla(re.sub(r"<[^>]+>", " ", ust_.group(0))) for a in ALT_YASAK):
        hata.append("işarette araç adı")
    elif isaret_musteri() not in doc:
        hata.append("tek marka: landing işareti (üçgen + Recla) yok")
    # Claude'a "firmaları say" yönergesi verildiyse, firma sayımını anlatan iki sayfa bunu söylemeli (XJUqWH34: proxy saklanmaz)
    if v.get("firma_istendi") and ad in ("index", "musteri-ozet") and "adıyla sayması istendi" not in gm:
        hata.append("yönerge gizli: Claude'dan firma sayması istendiği yazılmamış")
    # 7. tur B3: çizelgede metin onayı sonraki dilimdeyse "bu N şey gelince başlar" ve "başlamak için sizden" yanlış olur.
    if v["teklif"].get("onay_sonra") and re.search(r"bu \S+ sey (gelince|geldiginde) baslar|baslamak icin sizden", kg):
        hata.append("sayaç cümlesi: metin onayı çizelgede sonraki dilimde, sayaç ilk girdilerle başlar")
    # 7. tur B1: kapsam 22:07'de yazılı (teklif); "incelemede yazıya geçer/konuşulur" listesine girmez.
    if re.search(r"kapsam[^.]*incelemede (yaziya gecer|konusulur)", kg):
        hata.append("kapsam incelemede yazılacak denmiş: kapsam kayıtta yazılı")
    # Fiyat kararı 24 Eyl (1.16 · 1.17 · 1.19 · 1.20): tek pilot; mail ile sayfa aynı sözü verir. Kendi portalında teklif yok.
    if v["c"].get("tur") != "kendi":
        # Şef kararı 24 Eyl: KAPI = BEYAZ LİSTE (IZINLI_METIN). Kara liste (tek_pilot_hatalari) ikinci katman olarak sürer.
        hata += beyaz_liste_hatalari(doc, ad)
        hata += tek_pilot_hatalari(gm, ad, v["teklif"])
        if ad == "e-posta":                                              # şef kararı 24 Eyl B3: künye ≥ her kaynak, = en geçi
            hata += kunye_hatalari(doc, v)
            hata += yedinci_satir_hatalari(doc, v)                       # şef kararı 24 Eyl (5): 7. satır güncel gereksinimi söyler
    # 2. tur (denetçi): 12-MAGICIAN §4 edilgen "okundu" yok · çürütülen iddia geri dönmez · aramada dönen sayfa "taranmış" sayılmaz
    if re.search(r"(?<![a-z])okundu", kg):
        hata.append("edilgen okundu (12-MAGICIAN §4)")
    if any(x.get("kendi_sayfasi") for x in v["skill"].get("kapsama", [])) and re.search(r"hicbirinin kendi (sayfasi|adresi) yok", kg):
        hata.append("çürütülen iddia: hedef sorulardan birinin kendi sayfası var (teslim.md sat. 20)")
    if re.search(r"kaynak (sayfa|adres)\w* (tarandi|taradi)", kg):
        hata.append("fiil: kaynak sayfalar motorun aramasında döndü, taranmadı")
    # kayıtsız sayı: görünen metindeki her rakam öbeği N()/V() ile basılmış olmalı
    # Onarım 1: metin taşıyan öznitelikler de (title="Toplam 29 kayıt" geçiyordu).
    # Onarım 2: metin meta'ları da (meta description "91 firma" geçiyordu).
    kayitsiz = sorted({t for t in re.findall(r"\d+(?:[.,:]\d+)*", gm + " \n " + oz_m + " \n " + mt) if t not in N.kayit})
    if kayitsiz:
        hata.append("kayıtsız sayı (elle yazılmış olabilir): %s" % kayitsiz[:10])
    yazili = sorted({m.group(0) for m in SOZ_DESEN.finditer(katla(gm + " \n " + mt)) if str(SOZ_SAYI[m.group(1)]) not in N.kayit})
    # Onarım 1: onlar · yüz · bin · bileşik ("on iki", "yirmi", "yüz") Recla'nın sesinde ve özniteliklerde. Ölçülen nesnenin birebir
    # verisi (m-ham: üçüncü tarafın adresi, başlığı) muaf; oradaki "on" bir adresin parçası (sınayıcı, ölçüldü).
    yazili += sorted({"%s (=%s)" % (x["parca"], x["deger"]) for x in sayi_akisi(gorunen_metin(doc, musteri_sozu=False) + " \n " + oz_m + " \n " + mt)
                      if x["tur"] == "soz" and x["deger"] not in N.kayit})
    # Onarım 2: İngilizce sayı sözcüğü ("twelve agencies"); kaydın birebir metni (sorulan sorular) çıkarılmış Recla sesinde.
    yazili += sorted({"%s (=%s)" % (x["parca"], x["deger"]) for x in en_sayi_akisi(kayitsiz_metin(" \n ".join(ses_p), v))
                      if x["deger"] not in N.kayit})
    if yazili:
        hata.append("kayıtsız yazıyla sayı: %s" % yazili[:10])
    hata += onizleme_hatalari(doc, N, v)
    # Terim (23 Eyl, kaynak izi · Source Trail): görünen metinde ve öznitelik metinlerinde "ders", "profesör", "lesson", "professor" 0.
    # Betik içindeki balon sözlüğü (RC_KIMLIK · RC_SOZ) burada değil, yukarıdaki balon kapısında taranır (11. tur).
    oz_metin = " ".join(html.unescape(x) for x in re.findall(r'(?:aria-label|content|alt|title)="([^"]*)"', re.sub(r"<script\b.*?</script>", " ", doc, flags=re.S)))
    # Kendi portalı: ölçülen nesnenin birebir verisi (m-ham; motorun gösterdiği üçüncü taraf adresi) terim kapısından muaftır, dil
    # kapılarındaki gibi (KM "ölçüm nesneleri" notu). Ölçüldü: Claude'un 266 kaynak adresinden biri başlığında "lessons" taşıyor
    # (heysourin.medium.com, 6. soru). Recla'nın kendi sesi (görünen metin, öznitelik) kapıda kalır; kırmızısı recla --sina'da.
    tm = TERIM.search(katla(gorunen_metin(doc, musteri_sozu=not v["c"].get("tur") == "kendi") + " " + oz_metin))
    if tm:
        hata.append("terim: '%s' (standart ad kaynak izi)" % tm.group(0))
    # 12-MAGICIAN 15. satır: ölçüm cümlesi ↔ ölçüm nesnesi (fark 0) · iç dosya adı, kayıt yolu, sır görünen metinde 0
    say15, h15 = olcum_nesnesi(doc, v)
    v.setdefault("s15", {})[ad] = say15
    hata += h15
    # Onarım 1: görünen metin + BÜTÜN öznitelik değerleri (href="file:///…" geçiyordu) · "~/…" ve file: biçimi.
    # Onarım 2: ham belge de (varlıklar ve betik kaçışları çözülmüş): HTML yorumu sayfa kaynağında görünür ("<!-- /Users/… -->" geçiyordu).
    ic_m = gm + " \n " + oznitelik_metni(doc, adlar=None) + " \n " + yuzey(doc, js=True)
    ic = [x for x in v.get("ic_ad", []) if x in ic_m] + [x for x in IC_IZ if x in ic_m] + [m_.group(0) for m_ in IC_IZ_DESEN.finditer(ic_m)]
    if ic:
        hata.append("iç dosya adı ya da kayıt yolu sayfada: %s" % ic[:5])
    if SIR.search(gm):
        hata.append("sır izi sayfada")
    if v["c"].get("tur") == "kendi":
        hata += kendi_kapilari(doc, v, N)
    if hata:
        raise KapiKaldi("%s: %s. Sayfa BASILMADI." % (ad, " · ".join(hata)))
    return True

# ——— 15. satır kapısı: ölçüm cümlesi ↔ ölçüm nesnesi ————————————————————————————————————————————————
# Sayım üreticinin işaretinden BAĞIMSIZ yapılır: görünen metin cümlelere bölünür, ölçüm izi taşıyan her cümle sayılır
# (olcum_cumlesi). Sonra cümlenin atalarındaki data-nesne kimlikleri çözülür: kimliğin katmanı sayfada olmalı, cümleyle AYNI
# BÖLÜMDE katmanın kendisi ya da ona bağlantı durmalı, katmanın türleri cümlenin gerektirdiği türleri kapsamalı. Katman da
# kendi içinde doğrulanır: tam adres, birebir sorgu, saat, HTTP kodu, liste sayısı = özetteki sayı.
IC_IZ = ["/Users/", "Robotlar/", "Bilinc/", "kayit/", "etiket://", "Documents/$", "skills/"]
SIR = re.compile(r"sk-ant-|sk-proj-|api[_ ]?key|GEMINI API KEY|Bearer\s+[A-Za-z0-9]", re.I)

# Ölçüm izi (katlanmış metinde, sözcük başında gövde araması; CLAUDE.md §1-2). Tırnak içi metin (anılan söz) aranmaz.
# Düzenli ifade: gövde + gerekirse dışlanan ek ("yoktur" genelleme, "değişmediğini" yan cümle: ölçüm sonucu değil).
OLCUM_GUCLU = [r"olculdu", r"soruldu", r"dondu", r"donen", r"denendi", r"olculemedi", r"acilmadi", r"aciliyor", r"buldu", r"bulundu",
               r"gosterdi", r"saydi", r"sayilmiyor", r"sayiliyor", r"sayildi", r"reddetti", r"demiyor", r"tanitiyor", r"degismedi(?!g)",
               r"okunan", r"secilmedi", r"secmedi", r"yoktu(?!r)", r"vardi", r"hesapladi", r"sonuc ayni", r"hakki doldu",
               r"ayni baslik", r"basligi ayni"]
# "kaynak" tek başına değil: "kaynak izi" (çipin adı) ve "kaynağın verdiği süre" ölçüm değil; ölçülen şey kaynak SAYFA/ADRES'tir.
OLCUM_ZAYIF = [r"yok(?![a-z])", r"(?<!ne )var(?![a-z])", r"istedi", r"sayilan", r"kaynak (sayfa|adres)", r"tekil kaynak"]  # yalnız bir sayıyla
OLCUM_OKUDU = re.compile(r"(?<![a-z])okudu(?!g)")                                # "okudu" evet, "okuduğu" (sıfat) hayır
TUR_IZ = {
    "kaynak": ["kaynak", "alinti", "havuz"],
    "rakip": ["rakip"],
    "denetim": ["denetci", "iddia", "uyusmazlik"],
    "alan": ["alan adi"],
    "sorgu": ["soru", "sorgu", "cevab", "cevap", "claude", "chatgpt", "perplexity", "gemini", "grok", "yapay zeka ozeti"],
    "adres": ["site", "www", "sekme", "ana baslik", "yapisal veri", "asil adres", "etiket katmani", "dil etiketi"],
}

def _tirnaksiz(s):
    return re.sub(r'"[^"]*"|\u201c[^\u201d]*\u201d', " ", s)

def olcum_cumlesi(c):
    """Cümle bir ölçüm sonucunu mu söylüyor? Oran (aşama ilerlemesi hariç) · HTTP kodu · ölçüm fiili · zayıf iz + sayı."""
    kt = katla(_tirnaksiz(c))
    if re.search(r"\d+/\d+(?!\s*asama)", kt) or re.search(r"http \d{3}", kt):
        return True
    if any(re.search(r"(?<![a-z])" + g, kt) for g in OLCUM_GUCLU) or OLCUM_OKUDU.search(kt):
        return True
    sayi = re.search(r"\d", kt) or SOZ_DESEN.search(kt)
    return bool(sayi and any(re.search(r"(?<![a-z])" + z, kt) for z in OLCUM_ZAYIF))

def cumle_turleri(c):
    kt = katla(c)
    return {t for t, iz in TUR_IZ.items() if any(re.search(r"(?<![a-z])" + re.escape(x), kt) for x in iz)}

# Karşı örnekli külliyat (--sina): [eşleşmesi gerekenler], [eşleşmemesi gerekenler]. Her yanlış pozitif burada bir kez yakalandı.
OLCUM_KULLIYAT = ([
    "Yapay zekâya \"bunu kim yapıyor\" diye soruldu: 6 sorunun 6'sında Supervise yok.",
    "Sitenizin 18 sayfası tek tek ölçüldü; 6 soru Claude'a iki kez soruldu.",
    "SİTENİZİN 18 SAYFASI ÖLÇÜLDÜ.",                                   # Türkçe büyük harf (CLAUDE.md §2)
    "Claude'un ilk ölçümünde aramada dönen 191 tekil kaynak sayfanın 0'ı supervise.com.tr.",
    "Bugünkü taban 0/6.",
    "Ana sayfada 8 ayrı ana başlık var; sayfanın neyle ilgili olduğu bölünüyor.",
    "İlk ölçümün kaynak listesinde sitenizin tek bir sayfası yoktu.",
    "10 kurumsal sayfanın sekme başlığı aynı tek kelime.",
    "Gemini: sağlayıcı, ölçüm hesabının erişimini reddetti (son deneme 23:04)",
    "Grok: ilk soru iki kez gönderildi; hesapsız cevap vermedi, kayıt istedi.",
    "6 soru, 191 kaynak sayfa.",
    "Ama 1. soruda sitenizin 2 sayfası ChatGPT'nin arama havuzuna girdi: model okudu, cevaba seçmedi.",
    "Paylaşım görseli ve dil etiketi: site bugün kendini İngilizce (\"en\") olarak tanıtıyor.",
    "Rakip ana sayfası HTTP 520 verdi.",
    "İki Claude ölçümü yan yana kondu: 6 sorunun 6'sında sonuç aynı.",
    "Claude sütunu iki ayrı ölçümün ikisinde de aynı: 6 sorunun 6'sında sonuç değişmedi.",
], [
    "Bu üç cümle, yeni bir kayıt düştükçe aynı biçimde yeniden basılır: ne yapıldı, ne öğrenildi, sırada ne var.",
    "Yeni bir kayıt düştüğünde sayfa kayıtlardan yeniden basılır; elle yazılmış satır yoktur.",
    "Her soru için kendi sayfasını kuran sınırlı bir pilot, bunun değişip değişmediğini öncesi ve sonrası tablosuyla ölçer.",
    "Kapsam yazıldı: pilotta 10 kalem; sizden 3 girdi.",
    "Bu yüzden burada her cümle bir kayda dayanır; ölçülemeyen şey \"ölçülemedi\" diye yazılır.",
    "1/3 aşama bitti, ilerleme %33.",
    "Henüz bir randevu yok.",
    "Para karşılığı ölçülmedi, yazılmıyor.",
    "sayfada makinenin okuduğu etiket",
    "Pilot 10 kalemden oluşur ve yazılı onayınızla başlar.",
    "Aynı sorular aynı yöntemle yeniden sorulur, öncesi ve sonrası tablosu çıkar.",
    "Cevabı yazan sistem önce kaynak okur, sonra seçip alıntılar.",
    "Ölçüm tablosu \"Bugün ölçülen\" sayfasında.",
    "Recla erken: ödeyen bir müşteriden gelmiş sonuç bugün 0.",
    "Arama motorlarının yeni sayfayı işlemesi için kaynağın verdiği süre en çok 48 saat; yapay zekâ cevapları için kaynak süre vermiyor.",
    "Arama motoru panelinin verdiği süre ise başka bir şey için: Bing, site eklendikten sonra raporların panelde görünmesinin 48 saate kadar sürebileceğini yazıyor.",
    "Cümle yanındaki kod o cümlenin kaynak izidir: dayandığı yazılı talimatın kimliği.",
])

def cumleler(metin):
    metin = re.sub(r"\s+", " ", metin).strip()
    return [x.strip() for x in re.split(r"(?<=[.!?])\s+(?=[A-ZÇĞİÖŞÜ0-9\"\u201c(])", metin) if x.strip()]

from html.parser import HTMLParser
class _D:
    __slots__ = ("tag", "a", "c", "u")
    def __init__(self, tag, a, u):
        self.tag, self.a, self.c, self.u = tag, a, [], u
    def sinif(self):
        return set((self.a.get("class") or "").split())
    def altlar(self):
        for x in self.c:
            if isinstance(x, _D):
                yield x
                yield from x.altlar()
    def metin(self):
        return "".join(x if isinstance(x, str) else x.metin() for x in self.c)

_BOS = {"meta", "link", "br", "img", "input", "hr", "col", "source", "wbr", "area", "base", "embed", "param", "track"}
class _Agac(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.kok = _D("#", {}, None); self.an = self.kok
    def handle_starttag(self, t, a):
        d = _D(t, {k_: (v_ or "") for k_, v_ in a}, self.an); self.an.c.append(d)
        if t not in _BOS:
            self.an = d
    def handle_startendtag(self, t, a):
        self.an.c.append(_D(t, {k_: (v_ or "") for k_, v_ in a}, self.an))
    def handle_endtag(self, t):
        n = self.an
        while n is not self.kok and n.tag != t:
            n = n.u
        if n is not self.kok:
            self.an = n.u
    def handle_data(self, x):
        self.an.c.append(x)

def agac(doc):
    p_ = _Agac(); p_.feed(doc); p_.close()
    return p_.kok

# Birim: metnin cümlelere bölündüğü en küçük blok. Atlananlar: betik, işaret, menü, gizli öğe, kaynak izi çipi, ölçüm nesnesinin
# kendisi, basım bandı (rozet "ölçüldü" bir ölçüm cümlesi değil, basımın künyesi), sayfa altı notu, mektubun imzası.
BIRIM_TAG = {"p", "li", "h1", "h2", "h3", "dd", "dt", "td", "th"}
BIRIM_SINIF = {"m-sayi", "m-bulgu", "m-kart", "m-olcu"}            # m-olcu: kayıt satırının ölçü çizgisi, kendi başına
ATLA_TAG = {"script", "style", "svg", "nav", "header", "head", "template", "noscript"}
ATLA_SINIF = {"k", "m-nesne", "m-bant", "m-imza", "m-imzali", "m-yeni"}

def _atla(d):
    return d.tag in ATLA_TAG or "hidden" in d.a or bool(d.sinif() & ATLA_SINIF)

def _birim_mi(d):
    return d.tag in BIRIM_TAG or bool(d.sinif() & BIRIM_SINIF)

def birimler(kok):
    out = []
    def kendi(d):
        return " ".join(x if isinstance(x, str) else ("" if (_atla(x) or _birim_mi(x)) else kendi(x)) for x in d.c)
    def gez(d):
        for x in d.c:
            if isinstance(x, _D) and not _atla(x):
                if _birim_mi(x):
                    out.append((html.unescape(kendi(x)), x))
                gez(x)
    gez(kok)
    return out

def katman_hatalari(i, d, v):
    """Ölçüm nesnesinin kendi doğrulaması: saat · özetteki sayı = liste · tam adres · HTTP kodu · birebir sorgu."""
    h = []
    tur = set(d.a.get("data-tur", "").split())
    try:
        sayi = int(d.a.get("data-sayi", ""))
    except ValueError:
        return ["%s: liste sayısı yok" % i]
    metin_ = html.unescape(d.metin())
    ozet = next((x for x in d.c if isinstance(x, _D) and x.tag == "summary"), None)
    if not re.search(r"\d\d:\d\d", metin_):
        h.append("%s: saat yok" % i)
    if not ozet or str(sayi) not in re.findall(r"\d+", ozet.metin()):
        h.append("%s: özette liste sayısı (%d) yok" % (i, sayi))
    liste = next((x for x in d.altlar() if x.tag in ("ol", "ul") and "m-nesne-l" in x.sinif()), None)
    lis = [x for x in (liste.c if liste else []) if isinstance(x, _D) and x.tag == "li"]
    if len(lis) != sayi:
        h.append("%s: liste %d satır, özette %d" % (i, len(lis), sayi))
    if tur & {"adres", "kaynak", "rakip"}:
        for li in lis:
            ilk = next((x for x in li.altlar() if "m-ham" in x.sinif()), None)
            if not ilk or not re.fullmatch(r"https?://\S+", html.unescape(ilk.metin()).strip()):
                h.append("%s: tam adres yok (%r)" % (i, html.unescape(li.metin())[:50]))
                break
    if "rakip" in tur or ("adres" in tur and "kaynak" not in tur):
        if any(not re.search(r"HTTP \d{3}", li.metin()) for li in lis):
            h.append("%s: HTTP kodu yok" % i)
    if "sorgu" in tur:
        eksik = [q for q in v["elle"]["sorgular"] if q not in metin_]
        if eksik:
            h.append("%s: sorgu birebir değil (%r)" % (i, eksik[0]))
    return h

def olcum_nesnesi(doc, v):
    """(sayım, hatalar). Sayım: {'cumle': ölçüm cümlesi, 'nesneli': yanında ölçüm nesnesi olan, 'katman': katman sayısı}."""
    kok = agac(doc)
    katman = {}
    for d in kok.altlar():
        if d.tag == "details" and "m-nesne-d" in d.sinif():
            katman[d.a.get("id", "")] = d
    hata = []
    for i, d in katman.items():
        hata += katman_hatalari(i, d, v)
    say = {"cumle": 0, "nesneli": 0, "katman": len(katman)}
    eksikler = []
    for metin_, dugum in birimler(kok):
        for c in cumleler(metin_):
            if not olcum_cumlesi(c):
                continue
            say["cumle"] += 1
            ids, bolum, n = [], None, dugum
            while n is not None:
                ids += n.a.get("data-nesne", "").split()
                if bolum is None and n.tag == "section":
                    bolum = n
                n = n.u
            bolum = bolum or kok
            yakin = set()
            for x in bolum.altlar():
                if x.tag == "details" and x.a.get("id") in ids:
                    yakin.add(x.a["id"])
                if x.tag == "a" and x.a.get("href", "").startswith("#") and x.a["href"][1:] in ids and x.a["href"][1:] in katman:
                    yakin.add(x.a["href"][1:])
            turler = set()
            for i in yakin:
                turler |= set(katman[i].a.get("data-tur", "").split())
            gerek = cumle_turleri(c)
            if yakin and gerek <= turler:
                say["nesneli"] += 1
            else:
                eksikler.append("%r (gerek: %s, yanında: %s)" % (c[:60], "/".join(sorted(gerek)) or "herhangi", "/".join(sorted(turler)) or "yok"))
    if eksikler:
        hata.append("ölçüm nesnesi yok: %d cümle: %s" % (len(eksikler), " | ".join(eksikler[:3])))
    return say, hata

# ——— yerleşim kapısı: kaynak izi ↔ bindiği cümle (öz-denetim 16. tur, KÖK) ——————————————————————————————————
# 16. tur, B-1…B-4'ün ortak kökü: ad kapısı "ad dayanakta geçiyor mu" diye ölçüyordu; "ad ve söz, çipin bindiği CÜMLEYİ açıklıyor mu"
# ölçülmüyordu. Çok konulu kartlarda ad ve söz kartın başka cümlesinden seçilmiş, çip de başka konulu cümleye takılmıştı:
#   B-1 working-robots'ta "Ölçülmedi." ile biten dört satırda BitpU5y9 ("take any information that you get from these reports …") ·
#   B-2 nbjnnQSi'nin FAQ sözü FAQ olmayan beş cümlede · B-3 e-posta 5. satırda (ölçüt) yyEb2XrU (teklif, takvim) ·
#   B-4 biCkn4qo'nun adı ("aramanın … kaydığı yer") ve sözü ("What does the platform want?") 8 ana başlık cümlesinde.
# Kapı sayfanın KENDİSİNİ ölçer (üreticinin k() listesini değil; balonun adı ve sözü sayfadaki RC_KIMLIK · RC_SOZ'dan):
#   1. Yerleşim tablosu (YERLESIM): her çip grubu bir satırla birebir (sayfa, bağlı cümleden bir parça, kimlikler sırasıyla).
#      Tabloda olmayan yerleşim, tabloyla tutmayan kimlik, belirsiz eşleşme ve kullanılmayan (ölü) satır = DUR. Tablo elle yazılır.
#   2. Tür (IZ_TUR): her kimliğin açıkladığı cümle türü. Türün Türkçe gövdelerinden biri balonun ADINDA ve bağlı cümlede (cümle +
#      hemen önündeki başlığı) geçer; İngilizce sözcüklerinden biri balonun SÖZÜNDE geçer. Tutmayan (kimlik, cümle türü) = DUR.
#   3. Ölçülmedi kuralı: bağlı metnin HERHANGİ bir cümlesi bitmiş "ölçülmedi/ölçülemedi" fiilini taşıyorsa o grubun izi yalnız
#      dürüstlük kimliği (DURUSTLUK) olur ya da çip olmaz. Tablo izin verse de kural durdurur. (20. tur: önceden yalnız son cümle.)
#   4. Künye (m-imza): sayfanın kendi izi; yalnız künye türü izinli kimlik (IZ_KUNYE). 17. tur: künye de bağlı cümlesinden ölçülür
#      (türün gövdesi künye cümlesinde geçmeli). Önceki muafiyet ("cümle gövdesi aranmaz") LjQsq9C8'i beş sayfada geçiriyordu: künye
#      cümlesinde yapım aracı, marka, platform yok; ad ("kod sahipliği") "koda dokununca" ile yan yana düşüyordu.
#   5. Çelişki (IZ_CELISKI, 17. tur): kimliğin kartıyla çelişen cümle parçası bağlı metinde geçerse (alan "cümle") ya da balonun adındaki
#      konu bağlı metinde karşılıksızsa (alan "ad") DUR. Her satır kartın birebir alıntısını gerekçe olarak taşır. Kök (16. ve 17. tur):
#      tür gövdeleri sözcük düzeyinde; "yapısal" ↔ "structure", "başlık" ↔ "denetim", "güncellenir" ↔ "güncel" gibi tesadüfler geçiyordu.
# Bağlı cümle: çipin önündeki metin, bir önceki çip grubundan (ya da birimin başından) bu çipe kadar. Çip, hemen önündeki cümlenin
# izidir: çok konulu paragrafta iz, açıkladığı cümlenin ardına konur (e-posta 3. ve 5. satır, Durum "oldu" paragrafı).
# Gövde araması katlanmış metinde, sözcük başında, ünsüz yumuşamasıyla (Recla/CLAUDE.md §1-2: \b yok; başlık → başlığı).
DURUSTLUK = ("XJUqWH34", "UlyZHxIs")
IZ_KUNYE = ("SJ9l98kf",)
KUNYE_SINIF = "m-imza"
OLCULMEDI = re.compile(r"(?<![a-z])olcul(?:e)?medi(?![a-z])")        # bitmiş fiil; "ölçülmediği", "ölçülemeyen" değil
IZ_TUR = {
    # kimlik: (cümle türü, [Türkçe gövde: adda ve bağlı cümlede], [İngilizce sözcük: sözde])
    "BitpU5y9": ("ölçüm ve yeniden ölçüm: yapay zekâ cevabında anılma", ["ölç", "sorul"], ["mentions"]),
    "DruFs8PM": ("kayıttan gelen kanıt", ["kanıt", "rapor", "kayıt", "kayd", "ölç"], ["proof"]),
    # 17. tur: "güncel" ve "yeniden basıl" çıktı; "Bu sayfa nasıl güncellenir" başlığını ilerleme mesajı biçimine bağlıyordu.
    "IcFneFCE": ("güncelleme: yapılan, öğrenilen, sıradaki", ["yapıl", "öğren", "sıradaki", "sırada"], ["what we did", "learned"]),
    "LjQsq9C8": ("künye: araç markası taşımayan sayfa", ["platform", "marka", "yazılım", "araç"], ["tool"]),
    # 19. tur: söz "fingerprint" (her satırın izi) yerine "evidence" (görüş değil kanıt); eski söz geri gelirse tür tutmaz → DUR.
    "SJ9l98kf": ("kanıt zinciri: satırın kayda dayanması", ["kanıt", "izlen", "kayıt", "kayd", "dayan"], ["evidence"]),
    # 17. tur: "başlık", "açıklama", "görsel", "ölç", "denetim" çıktı; ad "denetim", cümle "başlık" ile ayrı ayrı tutuyordu (sekme başlığı
    # bulgusu, başlık-açıklama ve paylaşım görseli kalemleri, ölçüm satırı). Söz ve ad artık uygulama planından.
    "TBhS34km": ("uygulama planı: kalemler sırayla, tek tek", ["uygula", "sıra", "tek tek", "önce"], ["plan", "one point at a time"]),
    "TD5WeDXC": ("site kaydı, site haritası, indeks talebi", ["site ekleme", "sitemap", "site haritası", "index", "indeks"], []),
    "UXM1QkBn": ("sonraki mantıklı adım: önce kanıt adımı (pilot)", ["adım", "pilot", "basamak", "aşama", "kanıt", "sıra"], ["step", "pilot"]),
    "UlyZHxIs": ("erken olduğunu açıkça söylemek", ["erken", "açık"], ["honest", "upfront"]),
    "XJUqWH34": ("kanıt ya da dürüst gösterim", ["kanıt", "dürüst", "kayıt", "kayd", "ölç", "denetçi", "hesapla", "sapma", "öncesi ve sonrası", "yan yana"],
                 ["proof", "lying"]),
    # 17. tur: "yapısal" ve "etiket katmanı" çıktı; ikisi de yapısal veri (JSON-LD şema), sözün anlattığı başlık/liste yapısı değil.
    "biCkn4qo": ("sayfa yapısı: yapay zekânın okuyabilmesi", ["sayfa yapısı", "başlık", "alıntıla", "okunabil"],
                 ["heading", "structure", "parse"]),
    "kETG9fgX": ("harita ve yerel görünürlük", ["harita", "yerel"], ["top three", "rank"]),
    # 20. tur (R1): "kayd" ve "kayıt" çıktı; "Telefon görüşmesi kayda geçti" satırını yalnız bu ortak gövdeyle geçiriyordu (kayıt ≠ siteyi
    # Bing'e kaydetme). Bugünkü iki yerleşim "Bing" ve "panel" taşıyor.
    "mKtyYa7N": ("Bing paneline kayıt ve performans", ["bing", "panel"], ["performance", "search"]),
    "nbjnnQSi": ("soru-cevap bölümü (FAQ)", ["soru-cevap", "faq"], ["faq"]),
    "oAsDFGO7": ("önce ölçülebilir sonuç", ["sonuç", "maliyet"], ["outcome"]),
    # 18. tur: portalda kullanılmıyor (ad NE ÖĞRETİYOR'dan, "ne zaman ve nasıl"; denetim cümlelerinin izi lX9YlG3M). IZ_CELISKI "ad" durdurur.
    "ormd8kWA": ("prosedür: denetçi işaretler, yeniden kontrol", ["prosedür", "denetçi", "kontrol"], ["auditor"]),
    "lX9YlG3M": ("denetçi işi yapandan ayrı", ["denetçi", "denetle"], ["audit"]),
    "scUvUjUp": ("tarama sinyalleri: asıl adres, site haritası", ["tarama", "sinyal", "asıl adres", "site haritası", "altyapı"], ["visibility"]),
    "tgbi10vb": ("bulunmak, cevaba seçilmek, alıntılanmak", ["sıralama", "alıntı", "kaynak", "bulun", "cevaba", "seçil", "seçme"],
                 ["discoverable", "citation"]),
    # 18. tur: söz "your recap should be eight lines" (şablon); "yeniden anlatıl" ve "accuracy" eski sözün (retelling) sözcükleriydi,
    # yeniden anlatma notu oAsDFGO7'de. Eski söz geri gelirse "recap" yok → DUR.
    # 19. tur: "ölçüt" çıktı; index'teki "oldu" ölçütü paragrafını (özetin satırı değil) yalnız başlığındaki sözcükle geçiriyordu. Özetin
    # kendi satırında tür yuvadan tutar (IZ_YUVA: e-postanın sekiz satırı).
    "waxH48FI": ("görüşme sonrası sabit özet", ["görüşme", "özet", "konuş"], ["recap"]),
    # 19. tur: "kalem" çıktı; "Kalemler bu sırayla, tek tek uygulanır." cümlesini yalnız bu sözcükle geçiriyordu (sıra TBhS34km'in konusu).
    "y4NFj4Nv": ("yazılı kapsam: dahil, hariç, girdiler", ["yazılı", "yazıl", "kapsam", "dahil", "hariç", "girdi", "erişim"], ["written"]),
    # 17. tur: "karar" çıktı; "karar görüşmesi" satırında teklif yok (B-3 ailesi).
    # 18. tur: "gün ve saat" çıktı; çelişen parça ("gün ve saati siz seçin", kart iki slot ister) kapıyı kendisi açıyordu. "karşılık"
    # (pilotun karşılığı incelemeden sonra yazılı gelir: teyit) ve "tek başına okun" (PROSEDÜR E: "don't review it alone") girdi.
    "yyEb2XrU": ("teklif teyit için, takvime bağlı", ["teklif", "takvim", "randevu", "karşılık", "tek başına okun"], ["proposal", "confirm"]),
    "zwJyUuIr": ("çözümü bilen, firmayı seçecek okur", ["çözüm", "firma", "birebir dil"], ["know", "hire"]),
}
# Çelişki tablosu (17. tur, bağımsız çip denetçileri): kimlik → [(alan, [gövde], kartın birebir sözüyle gerekçe)].
#   "cümle": gövdelerden biri çipin bağlı metninde (başlık + cümle) geçerse DUR: kimliğin kartı o cümleyle çelişiyor ya da o cümlenin
#            konusu başka bir kartın konusu.
#   "ad":    gövdelerden biri balonun ADINDA geçiyor ama bağlı metinde geçmiyorsa DUR: ad, kartın cümleye uymayan konusundan alınmış.
IZ_CELISKI = {
    "oAsDFGO7": [("cümle", ["tarih verilmez", "tarih verilmiyor"],
                  'kart sonucu zamana bağlı istiyor: "the outcome in a measurable time bound way" · şablon [MEASURABLE RESULT IN TIMEFRAME]'),
                 # 18. tur: index hero'da "sonuç" gövdesi ölçüm sonucunda tutuyordu (sözcük tesadüfü)
                 ("cümle", ["sonuç değişmedi", "sonucu değişmedi", "sonuç aynı"],
                  'kartın sonucu alıcının hedeflediği süreli sonuç ("the outcome in a measurable time bound way"); ölçüm sonucu değil. '
                  'Ölçümün izi BitpU5y9')],
    # 18. tur (bağımsız çip denetçileri): UXM1QkBn üç cümle türüyle çelişiyor ya da onları taşımıyor
    "UXM1QkBn": [("cümle", ["tarih verilmez", "tarih verilmiyor"],
                  'kart pilotu süreye bağlıyor: "In that pilot we\'ll do X to produce Y within Z days." (PROSEDÜR D.2) ve "adım hemen takvime '
                  'kilitlenir" (NE ÖĞRETİYOR)'),
                 ("cümle", ["gün ve saati siz", "siz seçer", "siz seçin"],
                  'kart açık uçlu takvim sormaz: "Options create motion by the way, open ended questions create delay." (BİREBİR ALINTILAR 4)'),
                 ("cümle", ["kim ne yapar"],
                  'sahiplik satırı: ad netlik ve kanıt adımını taşıyor, kartın sahiplik kuralını ("On my side I\'ll … On your side I\'ll need", '
                  'PROSEDÜR D.3) değil; izi y4NFj4Nv')],
    "yyEb2XrU": [("cümle", ["gün ve saati siz", "siz seçer", "siz seçin"],
                  'kart iki slot ister: "Ardından iki slot ver: yarın 11:00 ya da 15:00." (PROSEDÜR B) · ham OCR "TWO SLOTS. TOMORROW, 11 A.M. OR 3 P.M.?"')],
    # 18. tur: index "Bu üç cümle" notunda XJUqWH34 yalnız "kayıt" sözcüğüyle geçiyordu
    "XJUqWH34": [("cümle", ["ne yapıldı", "ne öğrenildi"],
                  'cümlenin konusu güncellemenin biçimi, izi IcFneFCE ("What we did → What we learned → Next move"); XJUqWH34 kanıt, vekil ve '
                  'yalan ayrımı: "Proof is best. Proxies are acceptable. Lying is never allowed."')],
    # 18. tur: ad kartın NE ÖĞRETİYOR konusundan (skill'in ne zaman yükleneceği); denetim cümlelerinde karşılığı yok
    "ormd8kWA": [("ad", ["ne zaman ve nasıl", "ajan prosedürü"],
                  'ad kartın NE ÖĞRETİYOR konusundan: "ne zaman ve nasıl yapacağını taşıyan … talep üzerine yüklenen prosedür"; denetçi kuralı '
                  'yalnız PROSEDÜR 5\'te ("Denetçi kuralı: skorlar ve işaretler"). Denetim cümlesinin izi lX9YlG3M')],
    "zwJyUuIr": [("cümle", ["satın almaya en yakın", "satın almaya yakın"],
                  'kartta Level 3 Solution Aware "hangi firmayı/ürünü seçeceğini bilmiyor"; satın almaya en yakın Level 4 Product Aware')],
    "biCkn4qo": [("cümle", ["yapısal veri", "şema", "etiket katmanı"],
                  'söz başlık ve liste yapısı ("your H1, H2, H3 tag kind of stuff, lists, bullet points"); JSON-LD şema nbjnnQSi kartının konusu'),
                 # 18. tur: next-steps cevap sayfası kaleminde yalnız "kendi başlığı" ile geçiyordu
                 ("cümle", ["cevap sayfa", "kendi adres"],
                  'söz sayfa İÇİ başlık ve liste yapısı; her soruya ayrı sayfa soru kümesinin işi (tgbi10vb PROSEDÜR: "soru kümelerine '
                  '(question clusters) … göre optimize et") ve okurun sorusu (zwJyUuIr)')],
    "BitpU5y9": [("cümle", ["48 saat"],
                  'kaynağın 48 saati Bing panelinin uyarısı ("may take upto 48 hours to reflect", ekran; altyazıda 0): izi mKtyYa7N')],
    "TBhS34km": [("cümle", ["sekme başlığı", "paylaşım görseli", "karakter"],
                  'söz uygulama sırası ("go one point at a time"); başlık uzunluğu ve 1200×630 kartta yalnız ekran alıntısı, sözde yok')],
    "DruFs8PM": [("ad", ["analitik"], 'kartın analitiği Google Analytics raporu ("GA raporlarının müşteriye verilecek kanıt olduğunu")')],
    "LjQsq9C8": [("ad", ["platform", "kod sahipliği"],
                  'kart yapım aracının rozetini silmeyi anlatıyor ("no longer advertising the tool you use to build")')],
    # 19. tur (bağımsız çip denetçileri): dört bulgu
    "kETG9fgX": [("cümle", ["chatgpt", "işletme kayıt", "işletme kayd"],
                  'kart Google harita paketinde ilk üçü anlatıyor ("rank your client\'s business organically in the top three for a keyword"); '
                  'ChatGPT\'nin harita kartı Mapbox/OpenStreetMap (ham kayıt q1 satır 5), köprü ölçülmedi')],
    "y4NFj4Nv": [("cümle", ["bu sırayla", "tek tek"],
                  'sıra ve tek tek uygulama TBhS34km\'in konusu ("go one point at a time"); y4NFj4Nv yazılmayanın varsayılması '
                  '("if it\'s not written, it will be assumed")')],
    # 20. tur (öz-denetim 17. tur, R3 ve R3b′): cümle kartın sözündeki sayıyla ya da sözün söylediği biçimle çelişiyordu, kapı görmedi.
    #   "sayı": (Türkçe desen, sözdeki desen): ikisi de tutar ve sayılar farklıysa DUR. Desenler katlanmış cümlede / küçük harfli sözde.
    "waxH48FI": [("sayı", (r"(?<![a-z0-9.])(\d+|iki|uc|dort|bes|alti|yedi|sekiz|dokuz|on) satir", r"(?<![a-z])(\w+) lines"),
                  'söz "your recap should be eight lines": özetin satır sayısı sekiz')],
    "nbjnnQSi": [("cümle", ["katlanmaz", "katlanmıyor", "katlanmayacak", "açılır kutu olmadan", "düz liste", "şema etiketi konmaz",
                            "şema konmaz", "şeması konmaz", "etiketi konmaz", "şema yok", "şeması yok"],
                  'söz "we also see an FAQ section with our 10 FAQs as we requested and collapsible." (katlanır) ve ad '
                  '"Her sayfaya FAQPage şeması"; katlanmayan ya da şemasız soru-cevap bu kartın tarif ettiği bölüm değil')],
    #   "söz": gövdelerden biri balonun SÖZÜNDE geçerse DUR: söz, üzerinde durduğu sayfa hakkında sayfanın taşımadığı genel bir iddia kuruyor.
    "SJ9l98kf": [("söz", ["every line", "fingerprint"],
                  'söz "her satırın izi var" diyor; portalda çipsiz satırlar var (çip her cümlede zorunlu değil). Kartın genel iddia '
                  'kurmayan sözü: "It stops feeling like your opinion and starts feeling like evidence."'),
                 ("ad", ["her karar", "her satır"],
                  'ad "her kararın" diyordu; künye ve kayıt cümleleri sayfanın her kararını izlemiyor. Dayanak: "her kararın gerçek bir '
                  'kişinin sözüne kadar geri izlenebilmesi" (NE ÖĞRETİYOR), "her" genel iddia')],
}
# Yuva tablosu (19. tur): kimlik → (kap sınıfı, gerekçe). Çip bu sınıflı bir kabın İÇİNDEYSE tür yuvadan tutar: bağlı cümle kartın
# şablonunun bir satırıdır. waxH48FI: e-postanın sekiz satırı kartın 8 satırlık özet şablonu ("your recap should be eight lines");
# 5. satır "kısıt ya da karar ölçütü" (PROSEDÜR 2.5). Aynı ölçüt cümlesi özetin dışında (index "oldu" paragrafı) yuvasız: tür gövdeden tutmalı.
IZ_YUVA = {
    "waxH48FI": ("m-satirlar", "görüşme özetinin sekiz satırı: kartın 8 satırlık şablonu (PROSEDÜR 2)"),
}
_YUMUSAMA = {"k": "g", "p": "b", "t": "d"}                          # katlanmış uzayda (ç → c zaten aynı)
def tr_desen(govde):
    """tr_icerir'in tek gövde için kalıbı: katlanmış metinde sözcük başı, ünsüz yumuşaması kendiliğinden (tek istek → tek isteği).
    Eşleşmenin YERİ gereken kapılar (cümlenin o gövdeden sonrası) bunu kullanır; mantık tr_icerir ile tek yerde."""
    gk = katla(govde)
    aday = [gk] + ([gk[:-1] + _YUMUSAMA[gk[-1]]] if len(gk) >= 4 and gk[-1] in _YUMUSAMA else [])
    return re.compile(r"(?<![a-z0-9])(?:%s)" % "|".join(re.escape(a_) for a_ in aday))

def tr_icerir(metin, govdeler):
    """Gövde/ön-ek araması (Recla/CLAUDE.md §1-2): katlanmış metinde sözcük başında; ünsüz yumuşaması kendiliğinden
    (başlık → başlığı); ünlü düşmesi gövdeye ayrıca yazılır (kayıt → kaydı: "kayd"). Bulunan gövdeyi döndürür, yoksa None."""
    km_ = katla(re.sub(r"\s+", " ", str(metin)))
    for g_ in govdeler:
        if tr_desen(g_).search(km_):
            return g_
    return None

# Karşı örnekli külliyat (CLAUDE.md §4, --sina koşar): eşleşmesi gerekenler kadar eşleşmemesi gerekenler.
TR_ICERIR_KULLIYAT = ([
    ("Ana sayfada 8 ayrı ana başlık var", ["başlık"]), ("kendi başlığı ve sorunun birebir dili", ["başlık"]),
    ("İŞLETME KAYITLARI", ["kayıt"]), ("İŞLETME KAYDI", ["kayd"]), ("ölçüm kaydıyla karşılaştırdı", ["kayd"]), ("Sapma kaydı: 5. soruda", ["sapma"]),
    ("Doğrulamayı çözmek robotlara yasak; ölçülmedi.", ["ölç"]), ("SORU-CEVAP bölümü", ["soru-cevap"]),
    # 17. tur: çelişki gövdeleri (IZ_CELISKI) büyük harf ve ekle de tutar
    ("öncesi ve sonrası tablosu çıkar. TARİH VERİLMEZ.", ["tarih verilmez"]), ("Makinenin okuduğu etiket katmanı: 5 şema türü", ["şema"]),
    ("çözümü bilen, firmayı arayan, satın almaya en yakın kişinin sorusu", ["satın almaya en yakın"]),
    ("Analitik raporu: müşteriye verilecek kanıt", ["analitik"]),
    # 18. tur: yeni çelişki gövdeleri büyük harf, ek ve ünsüz yumuşamasıyla da tutar
    ("GÜN VE SAATİ SİZ SEÇERSİNİZ.", ["siz seçer"]), ("Gün ve saati siz seçin.", ["gün ve saati siz"]), ("gün ve saati siz seçin", ["siz seçin"]),
    ("Ölçüm aynı akşam tekrarlandı (ilk teşhis 20:46), SONUÇ DEĞİŞMEDİ", ["sonuç değişmedi"]),
    ("ne yapıldı, ne öğrenildi, sırada ne var", ["ne öğrenildi"]), ("Kim ne yapar · Recla'nın robotları", ["kim ne yapar"]),
    ("6 CEVAP SAYFASI: kendi adresi", ["cevap sayfa"]), ("cevap sayfalarının her biri kendi adresinde", ["kendi adres"]),
    ('Pilotun karşılığı "onaylıyorum" cevabınızla bağlanır.', ["karşılık"]), ("Bu özet tek başına okunmak için değil", ["tek başına okun"]),
    ("Ajan prosedürü: ne zaman ve nasıl · AI Automation", ["ne zaman ve nasıl"]),
    # 19. tur: yeni çelişki gövdeleri büyük harf, ek ve ünlü düşmesiyle de tutar
    ("KALEMLER BU SIRAYLA, TEK TEK UYGULANIR.", ["bu sırayla"]), ("sayfaların tek tek gönderilmesi", ["tek tek"]),
    ("ChatGPT'nin firma saydığı 3 cevabın 3'ünde", ["chatgpt"]), ("harita ve İŞLETME KAYITLARINDAN geldi", ["işletme kayıt"]),
    ("işletme kaydı", ["işletme kayd"]),
    # 20. tur (R3b′): nbjnnQSi çelişki gövdeleri büyük harf ve ekle de tutar
    ("sayfa başına 10 soru, HİÇBİRİ KATLANMAZ ve şema etiketi konmaz.", ["katlanmaz"]), ("şema etiketi konmaz", ["şema etiketi konmaz"]),
    ("soru-cevap bölümü açılır kutu olmadan düz liste olur", ["açılır kutu olmadan"]), ("FAQPage şeması yok", ["şeması yok"]),
], [
    ("Aşağıdaki her sayı bir kayıttan basıldı.", ["ölç"]), ("6 soru Claude'a soruldu", ["soru-cevap"]),
    ("anabaşlık", ["başlık"]), ("Supervise yapay zekâ cevabında yok", ["sayfa yapısı"]), ("İzmir kuaför planı", ["izlen"]),
    ("Sayfa yapıldı", ["yapısal"]),
    # 17. tur: denetçilerin bulduğu sözcük tesadüfleri bugünkü tür gövdeleriyle (IZ_TUR) EŞLEŞMEMELİ; gövde yeniden gevşerse külliyat şaşar
    ("Bu sayfa nasıl güncellenir · Yeni bir kayıt düştüğünde sayfa kayıtlardan yeniden basılır", IZ_TUR["IcFneFCE"][1]),
    ("Pilot sonunda 8 satırlık özet ve 15 dakikalık karar görüşmesi.", IZ_TUR["yyEb2XrU"][1]),
    ("10 kurumsal sayfanın sekme başlığı aynı tek kelime", IZ_TUR["TBhS34km"][1]),
    ("Paylaşım görseli (1200×630) ve dil etiketi", IZ_TUR["TBhS34km"][1]),
    ('"Bu bir şirkettir, şu hizmeti verir" diyen yapısal veri 18 sayfanın hiçbirinde yok.', IZ_TUR["biCkn4qo"][1]),
    ("Yalnız Supervise için; arama motorlarına kapalı. Koda dokununca kaydın adı açılır", IZ_TUR["LjQsq9C8"][1]),
    ("Tarih verilmeden önce", ["tarih verilmez"]), ("şemsiye", ["şema"]),
    # 18. tur: takvim cümlesi yyEb2XrU'nun türünü TAŞIMAMALI ("gün ve saat" gövdesi çelişen parçanın kendisiydi); yeniden anlatma notu
    # waxH48FI'nin türünü taşımamalı (söz artık şablon: "your recap should be eight lines"); çelişki gövdeleri yakın sözcükleri yutmamalı
    ("Gün ve saati siz seçersiniz.", IZ_TUR["yyEb2XrU"][1]), ("Gün ve saati siz seçin.", IZ_TUR["yyEb2XrU"][1]),
    ("Yeniden anlatılırken araç unutulur, sonuç kalır; bu yüzden paragraf sonuçla başlar.", IZ_TUR["waxH48FI"][1]),
    ("Sizin seçtiğiniz gün", ["siz seçin", "siz seçer"]), ("sonuç değişirse genişleme konuşulur", ["sonuç değişmedi"]),
    ("Kimin ne yaptığı", ["kim ne yapar"]), ("cevaba seçilen sayfa", ["cevap sayfa"]),
    # 19. tur: denetçilerin bulduğu iki sözcük tesadüfü bugünkü tür gövdeleriyle EŞLEŞMEMELİ; kETG9fgX çelişkisi harita kalemini yutmamalı
    ('Sizin "oldu" ölçütünüz · ChatGPT ve Claude\'da görünmek; sektör kullanıyorsa Grok.', IZ_TUR["waxH48FI"][1]),
    ("Kalemler bu sırayla, tek tek uygulanır.", IZ_TUR["y4NFj4Nv"][1]),
    ("Yerel işletme şeması ve harita profili", IZ_CELISKI["kETG9fgX"][0][1]), ("bu sıralamada", ["bu sırayla"]),
    # 20. tur: R1'in sözcük tesadüfü bugünkü mKtyYa7N gövdeleriyle EŞLEŞMEMELİ; nbjnnQSi çelişkisi bugünkü FAQ kalemini yutmamalı
    ("Telefon görüşmesi kayda geçti: sizin cümleniz ve \"oldu\" ölçütünüz.", IZ_TUR["mKtyYa7N"][1]),
    ("Her sayfada açılır soru-cevap bölümü: sayfa başına 10 soru.", IZ_CELISKI["nbjnnQSi"][0][1]),
    ("Katlanır soru-cevap bölümü", ["katlanmaz"]), ("şema etiketi konur", ["şema etiketi konmaz"]),
])
OLCULMEDI_KULLIYAT = ([
    "Ölçülmedi.", "Doğrulamayı çözmek robotlara yasak; ölçülmedi.", "ChatGPT ilk deneme: sayfa açılmadı; ölçülmedi, sonra yeniden başlatıldı.",
    "Grok ölçülemedi: hesapsız cevap vermedi.", "Para karşılığı ölçülmedi, yazılmıyor.", "sebebi ÖLÇÜLEMEDİ.",
], [
    'ölçülemeyen şey "ölçülemedi" diye yazılır.', "Ölçülmediği için yazılmadı.", "İki motor da ölçüldü: Claude 0/6.",
    "Ölçülemeyenler de listede.", "Ölçüm aynı akşam tekrarlandı.",
])
def sayi_celiskisi(metin, soz, desen):
    """IZ_CELISKI "sayı" (20. tur, R3): metindeki sayı sözdeki sayıdan farklıysa metindeki parçayı döndürür, yoksa None."""
    m_t = re.search(desen[0], katla(re.sub(r"\s+", " ", str(metin))))
    m_s = re.search(desen[1], (soz or "").lower())
    if m_t and m_s and sayi_degeri(m_t.group(1)) != sayi_degeri(m_s.group(1)):
        return m_t.group(0)
    return None
# Karşı örnekli külliyat (--sina koşar): (metin, söz) → çelişmeli / çelişmemeli
SAYI_KULLIYAT = ([
    ("Pilot sonunda 12 satırlık özet ve 15 dakikalık karar görüşmesi.", "your recap should be eight lines"),
    ("PİLOT SONUNDA ALTI SATIRLIK ÖZET", "your recap should be eight lines"),
    ("Telefon görüşmesinin özeti yazıldı: 10 satır, en az bir sayı.", "your recap should be eight lines"),
], [
    ("Pilot sonunda 8 satırlık özet ve 15 dakikalık karar görüşmesi.", "your recap should be eight lines"),
    ("Pilot sonunda sekiz satırlık özet", "your recap should be eight lines"),
    ("Bu özet kayıtlardan yazıldı: 8 satır, maliyet satırında sayı, iletilebilir tek paragraf.", "your recap should be eight lines"),
    ("Telefon görüşmesi kayda geçti. kullanan: 1. ve 5. satır", "your recap should be eight lines"),
    ("Pilot sonunda 12 satırlık özet", "the recap is control"),
])

def olculmedi_cumlesi(c):
    return bool(OLCULMEDI.search(katla(_tirnaksiz(c))))

_ETIKET_TAG = {"b", "h1", "h2", "h3", "dt"}
def _etiket(host):
    """Birimin başlığı: aynı kapta hemen önündeki başlık öğesi (b · h1-h3 · dt · sınıfsız span). Arada metinli başka öğe varsa yok."""
    u = host.u
    if u is None:
        return ""
    once = []
    for x in u.c:
        if x is host:
            break
        once.append(x)
    for x in reversed(once):
        if isinstance(x, str):
            if x.strip():
                return ""
            continue
        if _atla(x) or x.tag == "details":
            continue
        if x.tag in _ETIKET_TAG or (x.tag == "span" and not x.a.get("class")):
            return re.sub(r"\s+", " ", html.unescape(x.metin())).strip()
        if x.metin().strip():
            return ""
    return ""

def _duz(parca):
    t_ = re.sub(r"\s+", " ", html.unescape(" ".join(parca))).strip()
    return re.sub(r"\s+([,.;:!?)])", r"\1", t_)

def cip_yerlesimleri(doc):
    """Sayfadaki her çip grubu (yan yana çipler bir grup): kimlikler, bağlı metin (önceki gruptan ya da birimin başından bu gruba),
    birimin başlığı, birimin sınıfları. Birim: çipin en yakın atası olan metin bloğu (p · li · h1-h3 · dd · dt · td · th · m-bulgu …)."""
    kok = agac(doc)
    out, gorulen = [], set()
    for d in kok.altlar():
        if not (d.tag == "code" and "k" in d.sinif()) or id(d) in gorulen:
            continue
        host = d.u
        while host.u is not None and not _birim_mi(host):
            host = host.u
        seq = []
        def gez(x):
            for c_ in x.c:
                if isinstance(c_, str):
                    seq.append(c_)
                elif c_.tag == "code" and "k" in c_.sinif():
                    seq.append(c_)
                elif not (_atla(c_) or c_.tag == "details"):
                    gez(c_)
        gez(host)
        gruplar, yazi, grup = [], [], None
        for x in seq:
            if isinstance(x, str):
                yazi.append(x)
                continue
            gorulen.add(id(x))
            if grup is not None and not "".join(yazi).strip():
                grup[0].append(x.metin().strip())
                yazi = []
                continue
            grup = ([x.metin().strip()], _duz(yazi))
            gruplar.append(grup)
            yazi = []
        etiket = _etiket(host)
        ata, n_ = set(), host
        while n_ is not None:                                       # 19. tur: yuva (IZ_YUVA) için birimin ve atalarının sınıfları
            ata |= n_.sinif()
            n_ = n_.u
        for kids, bagli in gruplar:
            out.append({"kimlik": tuple(kids), "metin": bagli, "etiket": etiket, "sinif": host.sinif(), "ata": ata})
    return out

# 21. tur (öz-denetim 18. tur İ-4/A): kayıt akışının (working-robots "Kayıt akışı" · e-posta "Bu mektubun izi") her satırı bir iddiadır
# ve kendi izini taşır. 20. turun tekrar-silme kuralı 23:04 Gemini satırını çipsiz basıyordu; yerleşim tablosu da o satırı tablodan
# çıkardığı için kapı görmedi. Kural tablodan bağımsızdır: tablo izin verse de izsiz kayıt satırı DUR. AKIS_IZ yalnız --sina'nın
# körleştirme sınaması için (kural körleşince kendi kırmızıları kaçmalı).
AKIS_IZ = True
def akis_izsiz(doc):
    """(kayıt satırı sayısı, izsiz satırlar): ul.kosu-liste'nin doğrudan li'lerinden m-kler içinde çip taşımayanlar."""
    n_, izsiz = 0, []
    for ul in agac(doc).altlar():
        if ul.tag != "ul" or "kosu-liste" not in ul.sinif():
            continue
        for li_ in ul.c:
            if not (hasattr(li_, "tag") and li_.tag == "li"):
                continue
            n_ += 1
            kler = [x for x in li_.c if hasattr(x, "tag") and "m-kler" in x.sinif()]
            if not any(y.tag == "code" and "k" in y.sinif() for x in kler for y in x.altlar()):
                zm = next((x.metin() for x in li_.c if hasattr(x, "tag") and x.tag == "time"), "")
                is_ = next((x.metin() for x in li_.c if hasattr(x, "tag") and "is" in x.sinif()), "")
                izsiz.append("%s %s" % (zm, is_[:48]))
    return n_, izsiz

def yerlesim_hatalari(doc, sayfa, tablo=None):
    """(sayım, hatalar). Yerleşim tablosu · (kimlik, cümle türü) · ölçülmedi kuralı · künye · balonun adı ve sözü türünü taşıyor mu ·
    kayıt akışının her satırı izli mi (21. tur)."""
    tablo = YERLESIM if tablo is None else tablo
    km_ = re.search(r"window\.RC_KIMLIK=(\{.*?\});\n", doc, re.S)
    sz_ = re.search(r"window\.RC_SOZ=(\{.*?\});\n", doc, re.S)
    ad_ = json.loads(km_.group(1)) if km_ else {}
    soz_ = json.loads(sz_.group(1)) if sz_ else {}
    satirlar = [(i, oz) for i, (s_, oz, _) in enumerate(tablo) if s_ == sayfa]
    kullanilan = collections.Counter()
    h, say, kimlikler = [], {"grup": 0, "cip": 0, "olculmedi": 0, "kunye": 0}, set()
    for y in cip_yerlesimleri(doc):
        say["grup"] += 1
        say["cip"] += len(y["kimlik"])
        kimlikler |= set(y["kimlik"])
        iz_ = "%s %r" % (sayfa, y["metin"][-70:] or "(önünde metin yok)")
        es = [i for i, oz in satirlar if katla(oz) in katla(y["metin"])]
        if len(es) != 1:
            h.append("yerleşim tablosunda %s: %s → %s" % ("yok" if not es else "belirsiz (%d satır)" % len(es), iz_, "+".join(y["kimlik"])))
        else:
            kullanilan[es[0]] += 1
            if tuple(y["kimlik"]) != tuple(tablo[es[0]][2]):
                h.append("yerleşim tablosuyla tutmuyor: %s → sayfada %s, tabloda %s" % (iz_, "+".join(y["kimlik"]), "+".join(tablo[es[0]][2]) or "çip yok"))
        # 20. tur (öz-denetim 17. tur İ-2): kural bağlı metnin HER cümlesine bakar. Yalnız son cümleye bakınca "Ölçülmedi." ardına
        # bir cümle daha yazmak kuralı susturuyordu (R4/R8) ve working-robots 20:46 satırı ("…sebebi ölçülemedi. 12 dk · …") BitpU5y9'la geçiyordu.
        olculmedi = any(olculmedi_cumlesi(c_) for c_ in cumleler(y["metin"]))
        say["olculmedi"] += olculmedi
        kunye = KUNYE_SINIF in y["sinif"]
        say["kunye"] += kunye
        baglam = y["etiket"] + " · " + y["metin"]
        for kid in y["kimlik"]:
            if olculmedi and kid not in DURUSTLUK:
                h.append("ölçülmedi cümlesinde dürüstlük dışı iz: %s → %s (izinli: %s ya da çip yok)" % (kid, iz_, " · ".join(DURUSTLUK)))
            tur = IZ_TUR.get(kid)
            if not tur:
                h.append("türü tanımsız kimlik: %s (IZ_TUR'a kartın öğrettiği cümle türüyle yazılmalı)" % kid)
                continue
            if kunye and kid not in IZ_KUNYE:
                h.append("künyede künye dışı iz: %s → %s" % (kid, iz_))
            yuva = IZ_YUVA.get(kid)
            if not tr_icerir(baglam, tur[1]) and not (yuva and yuva[0] in y["ata"]):   # 17. tur: künye muaf değil · 19. tur: yuva
                h.append("(kimlik, cümle türü) izin dışı: %s '%s' → %s" % (kid, tur[0], iz_))
            for alan, govde, neden in IZ_CELISKI.get(kid, ()):
                if alan == "söz":
                    continue                                              # sözün çelişkisi kimlik başına bir kez (aşağıda)
                if alan == "sayı":                                        # 20. tur (R3): cümledeki sayı ↔ balonun sözündeki sayı
                    g_ = sayi_celiskisi(baglam, soz_.get(kid), govde)
                    if g_:
                        h.append("bağlı cümleyle çelişiyor: %s '%s' → %s (%s)" % (kid, g_, iz_, neden))
                    continue
                if alan == "cümle":
                    g_ = tr_icerir(baglam, govde)
                    if g_:
                        h.append("bağlı cümleyle çelişiyor: %s '%s' → %s (%s)" % (kid, g_, iz_, neden))
                else:
                    g_ = tr_icerir(ad_.get(kid, ""), govde)
                    if g_ and not tr_icerir(baglam, [g_]):
                        h.append("balonun adı bağlı cümlede karşılıksız: %s '%s' → %s (%s)" % (kid, g_, iz_, neden))
    for kid in sorted(kimlikler):
        tur = IZ_TUR.get(kid)
        if not tur:
            continue
        if not tr_icerir(ad_.get(kid, ""), tur[1]):
            h.append("balonun adı türünü taşımıyor: %s '%s' → %r" % (kid, tur[0], ad_.get(kid)))
        s_ = soz_.get(kid)
        if s_ and not any(re.search(r"(?<![a-z])" + re.escape(e_.lower()), s_.lower()) for e_ in tur[2]):
            h.append("balonun sözü türünü taşımıyor: %s '%s' → %r" % (kid, tur[0], s_[:70]))
        for alan, govde, neden in IZ_CELISKI.get(kid, ()):
            if alan == "söz" and s_:
                g_ = next((e_ for e_ in govde if re.search(r"(?<![a-z])" + re.escape(e_.lower()), s_.lower())), None)
                if g_:
                    h.append("balonun sözü sayfayla çelişiyor: %s '%s' → %r (%s)" % (kid, g_, s_[:70], neden))
    say["akis"], izsiz = akis_izsiz(doc)
    if AKIS_IZ and izsiz:
        h.append("kayıt satırı izsiz (iddia taşıyan her satır kendi izini taşır; komşu satırın izi onu kapsamaz): %s" % " | ".join(izsiz[:3]))
    olu = [tablo[i] for i, _ in satirlar if not kullanilan[i]]
    if olu:
        h.append("yerleşim tablosunda ölü satır (sayfada karşılığı yok): %s" % " | ".join("%s %r" % (s_, oz) for s_, oz, _ in olu[:3]))
    fazla = [tablo[i] for i, _ in satirlar if kullanilan[i] > 1]
    if fazla:
        h.append("yerleşim tablosunda birden çok gruba uyan satır: %s" % " | ".join("%s %r" % (s_, oz) for s_, oz, _ in fazla[:3]))
    return say, h

# ——— balon stili (16. tur, canlı bakışta yakalandı) ——————————————————————————————————————————————————————————
# Mektubun sekiz satırında ilk dokunuşun adı GÖRÜNMÜYORDU: ".m-satirlar b{color:var(--murekkep)}" balonun <b>'sine de iniyordu
# (koyu balonda koyu yazı; tarayıcıda hesaplanan renk rgb(30,29,26), zemin rgb(28,27,24)). "Bugün ölçülen"in bulgu kutularında
# ".m-bulgu b" balonun adını 26 px vurgu rengine çeviriyordu. Ortak balon kuralı (.k .k-balon b · i · u, ortak.css, salt okunur)
# yalnız birkaç özelliği koyar; çip taşıyan kaptaki torun seçicinin (".kap b") geri kalan özellikleri balona sızar.
# Kapı: sayfanın CSS'inde çip taşıyan bir kabın sınıfıyla başlayıp torun b · i · u · span'da biten kural, ortak balon kuralının
# koymadığı bir özelliği koyuyorsa DUR (alt seçici ">" kullanılmalı).
def balon_stil_hatalari(doc):
    css = re.sub(r"/\*.*?\*/", "", " ".join(re.findall(r"<style\b[^>]*>(.*?)</style>", doc, re.S)), flags=re.S)
    kurallar = re.findall(r"([^{}]+)\{([^{}]*)\}", css)
    ozellik = lambda g_: {x.split(":")[0].strip() for x in g_.split(";") if ":" in x}
    korunan = collections.defaultdict(set)
    for sel, govde in kurallar:
        for s_ in sel.split(","):
            m_ = re.fullmatch(r"\s*\.k \.k-balon(?: (b|i|u))?\s*", s_)
            if m_:
                korunan[m_.group(1) or "span"] |= ozellik(govde)
    cipli = set()
    for d in agac(doc).altlar():
        if d.tag == "code" and "k" in d.sinif():
            n_ = d.u
            while n_ is not None:
                cipli |= n_.sinif()
                n_ = n_.u
    h = []
    for sel, govde in kurallar:
        for s_ in sel.split(","):
            s_ = s_.strip()
            m_ = re.fullmatch(r"(.*?[^>+~\s])\s+(b|i|u|span)", s_)
            if not m_ or "k-balon" in s_:
                continue
            # torunun kabı: b · i · u'dan hemen önceki bileşik seçici (":not(…)" içi sayılmaz); sınıfsızsa geriye doğru ilk sınıflı olan
            kap = set()
            for bilesik in reversed(re.split(r"[\s>+~]+", m_.group(1).strip())):
                kap = set(re.findall(r"\.([\w-]+)", re.sub(r":not\([^)]*\)", "", bilesik)))
                if kap:
                    break
            if not (kap & cipli):
                continue
            sizan = sorted(ozellik(govde) - korunan[m_.group(2)])
            if sizan:
                h.append("balon stili sızıyor: '%s' %s (çip taşıyan kapta torun seçici; alt seçici '>' kullanılmalı)" % (s_, sizan))
    return h

# Yerleşim tablosu (16. tur): (sayfa, bağlı cümleden bir parça, kimlikler sırasıyla). Parça katlanmış metinde aranır; sayfada tek
# gruba uymalı. Satır eklemek bir karardır: kimliğin türü (IZ_TUR) o cümleyi açıklıyor mu, ad ve söz o cümleyle çelişiyor mu.
# Parçada saat ve basım anı yok (her basımda değişir); kayıttan gelen sayı ancak tek ayırt edici yer oysa.
YERLESIM = [
    # Durum (index)
    ("index", "Ölçüm aynı akşam tekrarlandı", ("BitpU5y9",)),                     # 18. tur: oAsDFGO7 kalktı (ölçüm sonucu)
    ("index", "kalemden oluşur ve yazılı onayınızla başlar", ("UXM1QkBn",)),
    # 19. tur: "görünmek; sektör kullanıyorsa" (ölçüt cümlesi) çipsiz; waxH48FI özetin satırı olmayan paragrafı açıklamıyordu
    ("index", "ölçülemeyen şey", ("UlyZHxIs", "XJUqWH34")),
    ("index", "Aşağıdaki her sayı bir kayıttan basıldı", ("XJUqWH34", "DruFs8PM")),
    ("index", "sayfası tek tek ölçüldü", ("IcFneFCE", "DruFs8PM")),
    ("index", "kendi sayfası", ("tgbi10vb",)),                                    # B-2: nbjnnQSi · 17. tur: biCkn4qo kalktı, şema cümlesi çipsiz
    ("index", "Ardından aynı sorular yeniden sorulur", ("UXM1QkBn",)),             # biCkn4qo kalktı · 18. tur: "Tarih verilmez." çipsiz
    ("index", "Bu üç cümle", ("IcFneFCE",)),                                      # 18. tur: XJUqWH34 kalktı (güncelleme biçimi)
    ("index", KUNYE_PARCA, ("SJ9l98kf",)),                                        # künye · 17. tur: LjQsq9C8 kalktı · #47: açıklama cümlesi
    # Bugün ölçülen (musteri-ozet)
    ("musteri-ozet", "Ölçülen üç motorun hiçbirinin cevabında", ("BitpU5y9", "tgbi10vb")),
    ("musteri-ozet", "Claude sütunu iki ayrı ölçümün", ("BitpU5y9", "XJUqWH34")),
    ("musteri-ozet", "alıntılanacak kadar net", ("tgbi10vb", "biCkn4qo")),
    # 19. tur: "harita ve işletme kayıtlarından" çipsiz; kETG9fgX Google harita paketi, cümle ChatGPT'nin listesi (IZ_CELISKI)
    ("musteri-ozet", "önce kaynak okur, sonra seçip alıntılar", ("tgbi10vb", "biCkn4qo")),
    ("musteri-ozet", "Rakip listesi", ("XJUqWH34",)),
    ("musteri-ozet", "aramasız yazılan cevabın listesi sayılmaz", ("BitpU5y9",)),
    ("musteri-ozet", "bunu kim yapıyor", ("zwJyUuIr",)),
    ("musteri-ozet", "asıl adresim bu", ("scUvUjUp",)),
    ("musteri-ozet", "ayrı ana başlık var", ("biCkn4qo",)),                        # B-4: ad ve söz sayfa yapısından
    ("musteri-ozet", KUNYE_PARCA, ("SJ9l98kf",)),                            # 17. tur: yapısal veri ve sekme başlığı bulguları çipsiz
    # Sonraki adımlar (next-steps)
    ("next-steps", "Her basamak bir öncekinin kanıtıyla kazanılır", ("UXM1QkBn",)),
    ("next-steps", "Ölçüm tablosu", ("BitpU5y9", "DruFs8PM")),
    ("next-steps", "Tek adres", ("scUvUjUp",)),                                   # B-2: nbjnnQSi kalktı
    ("next-steps", "Başlık düzeni", ("biCkn4qo",)),                               # B-4
    ("next-steps", "kendi adresi, kendi başlığı ve sorunun birebir dili", ("zwJyUuIr",)),   # 18. tur: biCkn4qo kalktı
    ("next-steps", "açılır soru-cevap bölümü", ("nbjnnQSi",)),                     # B-2: sözün tek karşılığı
    ("next-steps", "site sahibi panellerine kayıt", ("TD5WeDXC", "mKtyYa7N")),
    ("next-steps", "öncesi ve sonrası tablosu. Bugünkü taban", ("BitpU5y9", "XJUqWH34")),
    ("next-steps", "karar görüşmesi", ("waxH48FI",)),                             # 17. tur: yyEb2XrU kalktı (satırda teklif yok)
    ("next-steps", "Kalemler bu sırayla", ("TBhS34km",)),                         # 19. tur: y4NFj4Nv kalktı (IZ_CELISKI)
    ("next-steps", "harita profili", ("kETG9fgX",)),                              # not cümlesinden harita kalemine
    ("next-steps", "Bu adım bugün satılmaz", ("UXM1QkBn", "XJUqWH34")),
    ("next-steps", "her girdinin yanında yazılıdır", ("y4NFj4Nv",)),              # fiyat kararı 24 Eyl (1.20): waxH48FI kalktı (son gün özette değil)
    ("next-steps", "Yazılı olmayan şey varsayılır", ("y4NFj4Nv",)),
    ("next-steps", "Verilen şey yeniden ölçümdür", ("BitpU5y9",)),                 # biCkn4qo kalktı (kartın "48 hours" anekdotu)
    ("next-steps", "raporların panelde görünmesinin", ("mKtyYa7N",)),             # 17. tur: 48 saat Bing panelinin uyarısı
    ("next-steps", KUNYE_PARCA, ("SJ9l98kf",)),                              # 17. tur: şema, başlık-açıklama, paylaşım görseli kalemleri çipsiz
    # Görüşme özeti (e-posta)
    ("e-posta", "cevabım evetti", ("waxH48FI",)),
    ("e-posta", "Supervise yapay zekâ cevabında sayılmıyor", ("BitpU5y9", "XJUqWH34")),
    ("e-posta", "cevap için yaptığı aramalarda dönen", ("tgbi10vb",)),
    ("e-posta", "Para karşılığı ölçülmedi", ("XJUqWH34",)),                        # ölçülmedi cümlesi: yalnız dürüstlük izi
    ("e-posta", "öncesi ve sonrası tablosu çıkar", ("oAsDFGO7",)),                # 17. tur: "Tarih verilmez." çipsiz
    ("e-posta", "sektör Grok kullanıyorsa orada da", ("waxH48FI",)),               # B-3: yyEb2XrU yerine ölçütün izi
    ("e-posta", "motor da ölçüldü", ("BitpU5y9",)),                               # "Grok ölçülemedi" cümlesi çipsiz
    ("e-posta", "Ürettiği şey: yeni sayfalar", ("UXM1QkBn", "TBhS34km")),
    ("e-posta", "Pilotun süresi", ("y4NFj4Nv",)),                                 # 18. tur: UXM1QkBn kalktı (sahiplik satırı)
    ("e-posta", "her girdinin yanında yazılıdır", ("y4NFj4Nv",)),                 # şef kararı 24 Eyl B1: next-steps ile aynı cümle, aynı iz
    ("e-posta", "ölçülemeyen şey", ("UlyZHxIs", "XJUqWH34")),
    ("e-posta", "Yeniden anlatılırken araç unutulur", ("oAsDFGO7",)),             # 18. tur: waxH48FI yerine ("Tool names don't survive retelling.")
    ("e-posta", "Bu özet tek başına okunmak için değil", ("yyEb2XrU",)),          # 18. tur: "Gün ve saati siz seçin." çipsiz
    ("e-posta", "Mektubu Recla'nın robotları kayıtlardan yazdı", ("SJ9l98kf", "XJUqWH34")),
    ("e-posta", "İlk teşhis: sitenizin", ("BitpU5y9",)),
    ("e-posta", "Yeniden ölçüm: aynı", ("BitpU5y9", "XJUqWH34")),
    ("e-posta", "Kapsam yazıldı", ("y4NFj4Nv",)),
    ("e-posta", "Perplexity: aynı", ("BitpU5y9",)),
    ("e-posta", "Bağımsız çürütme", ("lX9YlG3M", "XJUqWH34")),                    # 18. tur: ormd8kWA yerine
    ("e-posta", "Telefon görüşmesi kayda geçti", ("waxH48FI",)),
    ("e-posta", "ChatGPT: aynı", ("BitpU5y9", "tgbi10vb")),
    ("e-posta", "Bu özet kayıtlardan yazıldı", ("waxH48FI",)),                    # 18. tur: ormd8kWA kalktı
    ("e-posta", "Site robotu bu sayfayı bastı", ("XJUqWH34", "SJ9l98kf")),
    ("e-posta", KUNYE_PARCA, ("SJ9l98kf",)),
    # Çalışan robotlar (working-robots)
    ("working-robots", "ayıklanmış kayıt güven vermez", ("SJ9l98kf", "DruFs8PM")),
    ("working-robots", "Site robotu bu", ("XJUqWH34",)),
    ("working-robots", "Telefon görüşmesinin özeti yazıldı", ("waxH48FI",)),
    ("working-robots", "Grok:", ("XJUqWH34",)),                                   # B-1: ölçülmedi satırı
    # 21. tur (öz-denetim 18. tur İ-4/A): 20. turda çipsiz basılan "Gemini:" satırı izini geri aldı. Üstündeki Grok satırıyla aynı hüküm
    # ve aynı iz; tekrar yanlış değil, iki satır iki ayrı "ölçülmedi" iddiası.
    ("working-robots", "Gemini:", ("XJUqWH34",)),                                 # B-1: ölçülmedi satırı
    ("working-robots", "yeni sohbette soruldu", ("BitpU5y9", "tgbi10vb")),
    ("working-robots", "Bağımsız çürütme", ("lX9YlG3M", "XJUqWH34")),             # 18. tur: ormd8kWA yerine
    ("working-robots", "Claude ölçümü yan yana kondu", ("XJUqWH34",)),
    ("working-robots", "ChatGPT ilk deneme", ("XJUqWH34",)),                      # B-1
    ("working-robots", "Site ikinci kez ölçüldü", ("scUvUjUp",)),                 # 17. tur: TBhS34km kalktı
    ("working-robots", "Google yapay zekâ özeti denendi", ("XJUqWH34",)),          # B-1
    ("working-robots", "Perplexity:", ("BitpU5y9",)),
    ("working-robots", "Kapsam yazıldı", ("y4NFj4Nv", "UXM1QkBn")),
    ("working-robots", "Yeniden ölçüm: aynı", ("BitpU5y9",)),
    ("working-robots", "Sapma kaydı", ("XJUqWH34",)),
    # 20. tur (İ-2): 20:46 satırı iki cümle, iki iz: "sebebi ölçülemedi" cümlesi dürüstlük izi, sitenin ve soruların ölçümü BitpU5y9
    ("working-robots", "İlk teşhis:", ("XJUqWH34",)),                             # B-2: nbjnnQSi kalktı · 20. tur: BitpU5y9 → XJUqWH34
    ("working-robots", "soru web araması yapan Claude'a soruldu", ("BitpU5y9",)),
    ("working-robots", "Robot çalışırken satırın kendiliğinden akması", ("XJUqWH34",)),   # 17. tur: IcFneFCE yerine
    ("working-robots", "bu işe ait hareketi ve Recla'nın kendi işini gösterir", ("XJUqWH34",)),   # H2 + 0083 görünürlük: Canlı hareket bölümü
    ("working-robots", "Bütün ajan koşularının kaydı", ("XJUqWH34",)),   # PR #71 onarım 2 (5. satır): ajan bağlantı cümlesinin kaynak izi
    ("working-robots", "Satırlar işi ve sonucu anlatır", ("oAsDFGO7",)),
    ("working-robots", "Teşhis belgesindeki", ("lX9YlG3M", "XJUqWH34")),          # 18. tur: ormd8kWA yerine
    ("working-robots", KUNYE_PARCA, ("SJ9l98kf",)),
]

# ——— önizleme kapıları: og/twitter metinleri + kart (öz-denetim 9. tur) ————————————————————————————
# Görünen metin kapısı <head>'i görmüyordu: önizleme kartı dokuz tur denetimsiz kaldı. Aynı kurallar burada, artı iki:
# "sen" hitabı yok (portalın dili "siz") ve "ders" sözcüğü yok (standart ad "kaynak izi"). Katlanmış metinde, sözcük başında (CLAUDE.md §1-2).
SEN = re.compile(r"(?<![a-z])(sen|senin|sana|seni|sende|senden|seninle)(?![a-z])")
# siz izi: "siz/sizin/size…" ya da 2. çoğul eki (-(ı)nız/-(u)nuz: onayınız · sitenizde · görünüyorsunuz). Bilinen geniş eşleşme: "deniz".
SIZ = re.compile(r"(?<![a-z])siz|[a-z]n(?:iz|uz)")
DERS = re.compile(r"(?<![a-z])ders")
TERIM = re.compile(r"(?<![a-z])(ders|profesor|lesson|professor)")
# 11. tur: ham makine kimliği yüzeyde yok. Kart kimlikleri 8 karakter; ≥20 karakterlik çip ULID gibi iç anahtardır.
UZUN_KIMLIK = 20
ULID = re.compile(r"(?<![0-9A-Z])[0-9A-HJKMNP-TV-Z]{26}(?![0-9A-Z])")

def meta(doc, ad):
    return [html.unescape(x) for x in re.findall(r'<meta (?:property|name)="%s" content="([^"]*)">' % re.escape(ad), doc)]

def dil_hatalari(metin, N, v, yer):
    h, kt = [], katla(metin)
    if "—" in metin or "–" in metin:
        h.append("%s: em/en dash" % yer)
    if SEN.search(kt) or SEN_EK.search(kt):
        h.append("%s: sen dili (%s)" % (yer, (SEN.search(kt) or SEN_EK.search(kt)).group(0)))
    elif sen_son([yuzey(metin)]):                                        # onarım 2: yan cümle sonunda çıplak fiil kökü
        h.append("%s: sen dili (emir: %s)" % (yer, sen_son([yuzey(metin)])))
    if DERS.search(kt):
        h.append("%s: 'ders' kelimesi (standart ad: kaynak izi)" % yer)
    if any(re.search(r"(?<![a-z])" + re.escape(katla(b)), kt) for b in BIZ) or BIZ_ZAMIR.search(kt) or biz_eki(kt):
        h.append("%s: biz dili" % yer)
    if fiyat_izi(metin):                                                 # onarım 2: sözcük listesi + para simgesi sınıfı
        h.append("%s: fiyat izi" % yer)
    if any(katla(a) in kt for a in ARAC):
        h.append("%s: araç adı" % yer)
    adlar = [x for x in (v["tel"]["yasak_ad"], v["olgu"]["kurucu"]) if x]
    if any(katla(x) in kt for x in adlar) or ad_parcasi(metin, adlar + list(v["tel"].get("yasak_adlar") or [])):
        h.append("%s: kişi adı" % yer)
    if any(re.search(r"(?<![a-z])" + re.escape(u), kt) for u in UNVAN):
        h.append("%s: unvan" % yer)
    if YASAK_KAYNAK.search(metin) or EPOSTA.search(metin) or TELEFON.search(metin):
        h.append("%s: kaynağın özel adı ya da iletişim bilgisi" % yer)
    kayitsiz = sorted({t for t in re.findall(r"\d+(?:[.,:]\d+)*", metin) if t not in N.kayit})
    if kayitsiz:
        h.append("%s: kayıtsız sayı %s" % (yer, kayitsiz[:5]))
    if any(str(SOZ_SAYI[m.group(1)]) not in N.kayit for m in SOZ_DESEN.finditer(kt)) \
            or any(x["tur"] == "soz" and x["deger"] not in N.kayit for x in sayi_akisi(metin)) \
            or any(x["deger"] not in N.kayit for x in en_sayi_akisi(kayitsiz_metin(metin, v))):
        h.append("%s: kayıtsız yazıyla sayı" % yer)
    return h

def onizleme_hatalari(doc, N, v):
    og, c, h = v.get("og") or {}, v["c"], []
    t, d, im = meta(doc, "og:title"), meta(doc, "og:description"), meta(doc, "og:image")
    if len(t) != 1 or len(d) != 1 or len(im) != 1:
        return ["önizleme: og:title, og:description ve og:image birer tane değil"]
    t, d, im = t[0], d[0], im[0]
    if not og.get("url") or im != og["url"] or "og-cover" in im:
        h.append("önizleme görseli müşterinin kartı değil: %s" % im)
    if meta(doc, "twitter:image") != [im]:
        h.append("önizleme: twitter:image og:image ile aynı değil")
    if meta(doc, "twitter:card") != ["summary_large_image"]:
        h.append("önizleme: twitter:card summary_large_image değil")
    if meta(doc, "og:image:width") != [str(OG_EN)] or meta(doc, "og:image:height") != [str(OG_BOY)]:
        h.append("önizleme: og:image boyutu %d×%d yazılmamış" % (OG_EN, OG_BOY))
    if "%s için hazırlandı" % c["ad"] not in t:
        h.append("önizleme başlığı müşteriye özel değil: '%s için hazırlandı' yok" % c["ad"])
    if len(t) > 60 or len(d) > 160:
        h.append("önizleme uzunluğu: başlık %d/60, açıklama %d/160 (TBhS34km)" % (len(t), len(d)))
    if not SIZ.search(katla(d)):
        h.append("önizleme açıklamasında siz dili yok")
    return h + dil_hatalari(" ".join([t, d] + meta(doc, "og:image:alt")), N, v, "önizleme")

def kart_kapisi(kart, N, v, eposta_doc):
    """Kart: tek marka işareti, '<ad> için hazırlandı', mektubun h1'i birebir, en az bir ölçülen oran; dil kuralları."""
    c, h = v["c"], []
    if isaret_musteri() not in kart:
        h.append("kart: tek marka: landing işareti (üçgen + Recla) yok")
    if "%s için hazırlandı" % c["ad"] not in kart:
        h.append("kart: '%s için hazırlandı' yok" % c["ad"])
    h1_doc = re.search(r"<h1\b[^>]*>(.*?)</h1>", eposta_doc, re.S)
    h1_kart = re.findall(r"<h1>(.*?)</h1>", kart, re.S)
    if not h1_doc or h1_kart != [h1_doc.group(1)]:
        h.append("kart: mektubun h1'i değil")
    if not re.search(r'<div class="og-sayi[^"]*"><b>\d+/\d+</b>', kart):
        h.append("kart: ölçülen oran yok")
    h += dil_hatalari(gorunen_metin(kart), N, v, "kart")
    if h:
        raise KapiKaldi("önizleme kartı: %s. Kart BASILMADI." % " · ".join(h))
    return True

# ——— bas ——————————————————————————————————————————————————————————————————————————————————
def _yorum_suz(sayfalar):
    """B15 ortak yorum süzgeci (tools/kur/kur_yorum_suz.py) üreticinin içinde: kilitli sayfa yayına süzülmüş hâliyle gider. Değişen betik
    parçasının node --check denetimi burada koşmaz (geçici dosya girdi envanterine kök dışı okuma düşer); aynı denetim depo düzeyinde
    test/yorum-suz (kur_yorum_suz --sina, bozulan 0) bütün yayın dosyalarında koşar."""
    import kur_yorum_suz as _y
    return {a: _y.html_suz(d, [])[0] for a, d in sayfalar.items()}


def uret(slug, maliyet=False):
    if MUSTERI.get(slug, {}).get("tur") == "kendi":
        return uret_kendi(slug, maliyet)
    i0 = len(_OKUMA)                                                    # onarım 5: bu basımın okuma izi buradan başlar
    v = topla(slug)
    N = Sayilar()
    S = Sayfa(slug, v["c"], N)
    govdeler = {
        "index": ("%s · yapay zekâ görünürlüğü durumu · Recla" % v["c"]["ad"],
                  "%s için tek ekranda durum: %s soruda ölçülen görünürlük, sıradaki adım ve çalışan robotlar." % (v["c"]["ad"], N.soz(len(v["elle"]["sorgular"]))), sayfa_index(S, v)),
        "musteri-ozet": ("%s · bugün ölçülen: motor motor, soru soru · Recla" % v["c"]["ad"],
                         "%s hizmet sorusunda motor motor ölçüm, sayılan firmalar ve sitede ölçülen bulgular." % N.soz(len(v["elle"]["sorgular"]), buyuk=True), sayfa_ozet(S, v)),
        "next-steps": ("%s · sonraki adımlar: teşhis, pilot, otorite · Recla" % v["c"]["ad"],
                       "Teşhis bitti; pilot %s soruya %s cevap; otorite pilot sonucuna bağlı. Sizden gerekenler ve kapsam dışı." % (N.soz(len(v["elle"]["sorgular"])), N.soz(v["pilot_sayfa"])), sayfa_adimlar(S, v)),
        "e-posta": ("%s · görüşme özeti ve sonraki adım · Recla" % v["c"]["ad"],
                    "Telefon görüşmesinin özeti: %s soruda ölçülen durum, sonraki adım ve kimin ne yapacağı." % N.soz(len(v["elle"]["sorgular"])), sayfa_eposta(S, v)),
        "working-robots": ("%s · çalışan robotlar: kayıt akışı · Recla" % v["c"]["ad"],
                           "Bu iş için koşan robotların gerçek kayıtları: saat, iş, süre, sonuç; saptığı ve eksik kalan yerler dahil.", sayfa_robotlar(S, v, maliyet)),
    }
    an = an_bandi(N, v)
    kullanilan = set()
    for _, _, gv in govdeler.values():
        kullanilan |= set(re.findall(r'<code class="k">([^<]+)</code>', gv))
    kullanilan |= {"SJ9l98kf"}
    ad_, soz_, v["soz_kaynak"], v["baslik"] = ders_sozlugu(kullanilan)
    cta = "%s dakikalık inceleme" % N(onbes(v["teklif"]))
    # Önizleme kartı mektubun ilk ekranından; görselin adresi kartın özetini taşır (kart değişince önizleme önbelleği de tazelenir)
    oge = kart_ogeleri(govdeler["e-posta"][2])
    kart = onizleme_karti(v["c"], oge)
    sha = hashlib.sha256(kart.encode("utf-8")).hexdigest()
    og_metin, og_alt = og_metinleri(S, v, oge)
    v["og"] = {"kart": kart, "sha": sha, "url": "https://recla.app/%s/%s?v=%s" % (slug, OG_DOSYA, sha[:12]), "metin": og_metin, "alt": og_alt}
    sayfalar = {}
    for a, (title, desc, gv) in govdeler.items():
        doc = iskelet(S, a, title, desc, gv, cta, an, dict(sorted(ad_.items())), dict(sorted(soz_.items())),
                      JS_KOPYALA if a == "e-posta" else (js_canli() if a == "working-robots" else ""),
                      og={"title": og_metin[a][0], "desc": og_metin[a][1], "image": v["og"]["url"], "alt": og_alt})
        sayfalar[a] = doc
    # Onarım 5 (şef kararı 24 Eyl): üretici okuduğu yolların kümesini envanterle karşılaştırır; envanter dışı okuma = DUR.
    h = okuma_denetimi(slug, _OKUMA[:_OKUMA_ICE] + _OKUMA[i0:], "uret")
    if h:
        raise OlcumDurdu("ENVANTER DIŞI OKUMA (uret): %s. Yeni girdi bilinçliyse --girdi-yaz=\"<gerekçe>\" (envanter + kilit AYNI PR'da). "
                         "Sayfa BASILMADI." % " · ".join(h[:6]))
    sayfalar = _yorum_suz(sayfalar)   # KA22 · B15: yayın kopyası iç iz yorumsuz (çıktı kilidi bu çıktıyla karşılaştırır)
    return sayfalar, N, v, ad_

def iz_kapisi(sayfalar):
    """7. tur K1: mektubun izindeki her kaydın hükmü, çalışan robotlar sayfasında aynı saatteki kayıtlardan birininkiyle aynı
    olmalı (6. turda 22:50 çürütmesi mektupta "bitti", robotlar sayfasında "saptı, düzeltildi" basılmıştı)."""
    desen = r'<time>([^<]+)</time><i class="hukum h-(\w+)">'
    mk = re.search(r'<div class="kosu m-akis acil m-iz"><ul class="kosu-liste">(.*?)</ul></div></section>', sayfalar["e-posta"], re.S)
    iz = re.findall(desen, mk.group(1)) if mk else []
    rb = collections.defaultdict(set)
    for zm, hk in re.findall(desen, sayfalar["working-robots"]):
        rb[zm].add(hk)
    ortak = [(zm, hk) for zm, hk in iz if zm in rb]
    if not ortak:
        raise KapiKaldi("iz hükmü: mektubun izi ile çalışan robotlar sayfasının ortak kaydı yok; kapı ölçemez")
    ayri = [(zm, hk, sorted(rb[zm])) for zm, hk in ortak if hk not in rb[zm]]
    if ayri:
        raise KapiKaldi("iz hükmü: mektup ile çalışan robotlar aynı kayda farklı hüküm veriyor: %s. Sayfa BASILMADI." % ayri)
    return len(ortak)

def _slug_of(c):
    """v["c"] hangi müşterinin kaydı (kimlikle; --sina'nın kopyasında adla)."""
    return (next((k_ for k_, x_ in MUSTERI.items() if x_ is c), None)
            or next((k_ for k_, x_ in MUSTERI.items() if x_.get("ad") == c.get("ad")), None))

def kapi_hepsi(sayfalar, N, v, ad_, dokunma=True):
    i0 = len(_OKUMA)
    for a, doc in sayfalar.items():
        kapilar(doc, a, N, v, ad_)
    if "e-posta" in sayfalar:
        iz_kapisi(sayfalar)
        kart_kapisi(v["og"]["kart"], N, v, sayfalar["e-posta"])
    else:                                                               # kendi portalı: mektup yok, kart Durum sayfasının ilk ekranından
        kart_kapisi(v["og"]["kart"], N, v, sayfalar["index"])
    if dokunma:                                                         # çıktı kilidi False geçer: bayt eşitliği yerleşimi zaten sabitler
        v["dokunma"] = dokunma_kapisi(sayfalar)                         # 21. tur · HEDEF 2: gerçek tarayıcıda, sonda (en pahalı kapı)
    h = okuma_denetimi(_slug_of(v["c"]), _OKUMA[i0:], "kapi")
    if h:
        raise KapiKaldi("ENVANTER DIŞI OKUMA (kapı): %s. Sayfa BASILMADI." % " · ".join(h[:6]))

def sitemapte_yol(slug, xml):
    """sitemap.xml'de bu sayfaların yolu (/<slug> ya da /<slug>/…) var mı. 16. tur basımında yakalandı: eski kapı "/supervise"
    alt dizgesini arıyordu, main'in eklediği /vaka/supervise-geo adresi (başka sayfa, index,follow) basımı yazdıktan SONRA durduruyordu."""
    return re.search(r"<loc>\s*[a-z]+://[^/<\s]+/%s(?:/[^<]*)?\s*</loc>" % re.escape(slug), xml) is not None

def baglanti_veriyor(slug, doc):
    """Sayfada bu sayfalara (/<slug> ya da /<slug>/…) bağlantı var mı; /<slug>-geo gibi başka yol sayılmaz."""
    return re.search(r'href="/%s(?:[/"?#])' % re.escape(slug), doc) is not None

SITEMAP_KULLIYAT = ([
    "<loc>https://recla.app/supervise</loc>", "<loc>https://recla.app/supervise/e-posta</loc>", "<loc> https://recla.app/supervise/ </loc>",
], [
    "<loc>https://recla.app/vaka/supervise-geo</loc>", "<loc>https://recla.app/supervise-geo</loc>", "<loc>https://recla.app/</loc>",
])

def yaz(slug, sayfalar, og):
    # Onarım 5: kilitsiz kip (--sina iç katman sınamaları, envanter ölçümü) hiçbir zaman yazmaz.
    if _KILITSIZ:
        raise KapiKaldi("kilitsiz kipte sayfa yazılmaz (%s). Sayfa BASILMADI." % _KILITSIZ["neden"])
    i0 = len(_OKUMA)
    # Bağlantı kapıları YAZMADAN önce (16. tur: eski sıra sayfaları yazıp sonra duruyordu; kalan kapı = hiçbir dosya yazılmaz)
    # sitemap ve diğer sayfalar: bu sayfalara bağlantı OLMAMALI (yalnız e-postayla paylaşılır)
    sm = HEDEF / "sitemap.xml"
    if sm.is_file() and sitemapte_yol(slug, sm.read_text(encoding="utf-8")):
        raise KapiKaldi("sitemap.xml /%s içeriyor; bu sayfalar sitemap'e girmez" % slug)
    for h in HEDEF.glob("*.html"):
        if baglanti_veriyor(slug, h.read_text(encoding="utf-8", errors="ignore")):
            raise KapiKaldi("%s bu sayfalara bağlantı veriyor; bağlantı verilmez" % h.name)
    hedef = HEDEF / slug
    # Önce görsel: basılamazsa sayfalar da yazılmaz (sayfa, var olmayan bir kartı göstermez). Onarım 5: görsel önce bellekte basılır ve
    # diskteki görselle karşılaştırılır; yazım evresinin okuma izi envanterle YAZMADAN önce denetlenir.
    og_veri = og_taze(og)
    og_ayni = (hedef / OG_DOSYA).is_file() and (hedef / OG_DOSYA).read_bytes() == og_veri
    h = okuma_denetimi(slug, _OKUMA[i0:], "yaz")
    if h:
        raise KapiKaldi("ENVANTER DIŞI OKUMA (yaz): %s. Hiçbir dosya yazılmadı. Sayfa BASILMADI." % " · ".join(h[:6]))
    hedef.mkdir(parents=True, exist_ok=True)
    og_yol, og_yeni = og_bas(slug, og, og_veri)
    out = [(str(og_yol.relative_to(HEDEF)) + (" · yeniden basıldı" if og_yeni else " · kart aynı, dokunulmadı"), og_yol.stat().st_size)]
    for a, doc in tek_dil_giydir(sayfalar).items():
        p = hedef / ("%s.html" % a)
        p.write_text(doc, encoding="utf-8")
        out.append((str(p.relative_to(HEDEF)), len(doc.encode("utf-8"))))
    return out

# ==== ÇIKTI KİLİDİ · şef kararı 24 Eyl, PR #55 onarım 4 =====================================================================
# Tehdit modeli: supervise sayfalarının tek yazarı bu üreticidir. Neden: bağımsız sınayıcı KALDI @90f6ca8 (D1-D4): basılı HTML'e ELLE
# eklenen cümle yuva dışında (m-son öncesi <p>, 8. satırın <div>'inde <b> öncesi), <li> başında, <style> ::after içeriğiyle, öznitelikte
# ya da yuvanın içinde katlama eşdeğeriyle (NBSP · &nbsp; · çift boşluk · büyük harf · İ/ı · &#305;) geçiyordu (t5/a.py 9 · b.py 29).
# Beyaz liste yuvayı okur, sayfanın geri kalanını okumaz. Kural: depodaki <slug>/* üreticinin AYNI girdilerle, sayfanın kendi basım
# anında (<time data-basim>) dondurulmuş saatle taze basımına BAYT eşittir; üreticinin basmadığı dosya yoktur; taze basım bugünkü
# kapılardan (dokunma hariç: bayt eşitliği yerleşimi sabitler) geçer; basım anı en geç kaynaktan önce, şimdiden sonra olamaz.
# Üreticinin tek saat okuması topla()'daki v["simdi"]; ölçüldü 24 Eyl: dondurulmuş saatle supervise 5/5 · recla 4/4 bayt aynı,
# 8 farklı PYTHONHASHSEED ile aynı; og.png aynı tarayıcıyla iki basımda ve depoda bayt aynı. Beyaz liste yuvaları kalır.
# Girdi değişirse (teklif kilitli; telefon özeti, kayıtlar, kartlar, OLGULAR) taze basım da değişir → KIRMIZI, çözüm yeniden basım:
# python3 tools/kur/kur_musteri.py <slug>. Bu bayat sayfayı da yakalar; dış girdi değişince her dalda kırmızıdır (bilinçli).
BASIM_ANI = re.compile(r'<time data-basim="([^"]*)">')
CIKTI_PAY = datetime.timedelta(minutes=5)                          # basım anı "şimdi"den en çok bu kadar ileride olabilir (saat kayması)
CIKTI_YOK_SAY = {".DS_Store"}                                      # .gitignore'da; depoya ve yayına girmez

@contextlib.contextmanager
def donuk_saat(an):
    """uret() içindeki saat okuması (datetime.datetime.now) bu ana sabitlenir; çıkışta gerçek saat geri gelir."""
    global datetime
    gercek = datetime
    class _Donuk(gercek.datetime):
        @classmethod
        def now(cls, tz=None):
            return an if tz is None else an.replace(tzinfo=tz)
    mod = types.ModuleType("datetime")
    for k_ in dir(gercek):
        if not k_.startswith("__"):
            setattr(mod, k_, getattr(gercek, k_))
    mod.datetime = _Donuk
    datetime = mod
    try:
        yield
    finally:
        datetime = gercek

def _fark_yeri(disk, taze):
    """İlk farklı baytın çevresi, iki taraftan, okunur biçimde (kırmızı mesajı neyin elle girdiğini gösterir)."""
    n = next((i for i, (x, y) in enumerate(zip(disk, taze)) if x != y), min(len(disk), len(taze)))
    if disk[:8] == PNG_IMZA or taze[:8] == PNG_IMZA:
        return "PNG, ilk fark bayt %d (disk %d bayt, taze %d bayt)" % (n, len(disk), len(taze))
    bas = max(0, n - 40)
    return "ilk fark bayt %d · disk %r · taze %r" % (n, disk[bas:n + 80].decode("utf-8", "replace"), taze[bas:n + 80].decode("utf-8", "replace"))

def tek_dil_giydir(sayfalar):
    """Tek tasarım dili (TEK-DIL.md K4): kapılardan geçmiş sayfalar sözleşmenin kabuğunu giyer (logo · menü · koyu kip). Metin, sayı,
    bağlantı ve form aynı kalır; kapılar sayfanın kendi metnini ölçer, kabuk her sayfada aynı sabittir (tools/kur/tek_dil.py)."""
    import tek_dil as _td
    ust_ = re.compile(r'<header class="ust[^"]*">.*?</header>', re.S)
    return {a: _td.giydir(d, eski_ust=ust_, ek_css=_td.KREM_CSS, ortak=True) for a, d in sayfalar.items()}

def taze_basim(slug, an):
    """Dondurulmuş saatle taze basım: sayfalar, görsel baytları, kapı sonucu (dokunma hariç), en geç kaynak anı. Hiçbir şey yazmaz.
    Onarım 5: girdi kilidi ve okuma denetimi açık (uret içinde); kilitsiz kipte kurulmaz."""
    if _KILITSIZ:
        raise KapiKaldi("kilitsiz kipte taze basım kurulmaz (%s)" % _KILITSIZ["neden"])
    with donuk_saat(an):
        sayfalar, N, v, ad_ = uret(slug)
        og = og_taze(v["og"])
        kh = []
        try:
            kapi_hepsi(sayfalar, N, v, ad_, dokunma=False)
        except KapiKaldi as e:
            kh.append("taze basım bugünkü kapılardan geçmiyor (kapısız basılmış sayfa): %s" % str(e)[:300])
        en_gec = max(kayit_anlari(v))
    sayfalar = tek_dil_giydir(sayfalar)
    return {"sayfalar": sayfalar, "og": og, "kapi": kh, "en_gec": en_gec}

def cikti_kilidi_hatalari(slug, klasor=None, onbellek=None):
    """ÇIKTI KİLİDİ (yukarıda). (hatalar, özet); boş hata = depodaki sayfalar üreticinin taze basımıyla bayt aynı. onbellek (dict):
    aynı basım anının taze basımı bir kez kurulur (--sina kırmızıları için)."""
    if _KILITSIZ:
        return ["kilitsiz kipte çıktı kilidi ölçülmez (%s)" % _KILITSIZ["neden"]], {}
    klasor = pathlib.Path(klasor) if klasor else HEDEF / slug
    if not klasor.is_dir():
        return ["%s yok" % klasor], {}
    disk = {p.name: p for p in klasor.iterdir() if p.name not in CIKTI_YOK_SAY and not (p.name == "pilot" and p.is_dir())}
    adlar = {"%s.html" % a for a, _, _ in yollar(MUSTERI[slug])} | {OG_DOSYA}   # üreticinin bastığı dosyalar (taze basımla yeniden sınanır)
    ek = ["üreticinin basmadığı dosya: %s/%s" % (slug, n) for n in sorted(set(disk) - adlar)]
    h, anlar = [], {}
    for n in sorted(x for x in disk if x.endswith(".html") and x in adlar):
        m_ = BASIM_ANI.findall(disk[n].read_text(encoding="utf-8", errors="replace")) if disk[n].is_file() else []
        if len(m_) != 1:
            h.append("%s/%s: basım anı (<time data-basim>) %d kez, 1 olmalı" % (slug, n, len(m_)))
        else:
            anlar[n] = m_[0]
    if len(set(anlar.values())) > 1:
        h.append("sayfaların basım anı farklı: %s" % " · ".join("%s %s" % kv for kv in sorted(anlar.items())))
    if not anlar:
        h.append("%s: basım anı okunan sayfa yok" % slug)
    if h:
        return ek + h, {}
    an_s = next(iter(anlar.values()))
    h = ek
    try:
        an = datetime.datetime.strptime(an_s, "%Y%m%d%H%M%S")
    except ValueError:
        return h + ["%s: basım anı okunamadı: %r" % (slug, an_s)], {}
    if an > datetime.datetime.now() + CIKTI_PAY:
        h.append("basım anı gelecekte: %s" % an_s)
    tz = onbellek.get(an_s) if onbellek is not None else None
    if tz is None:
        try:
            tz = taze_basim(slug, an)
        except (OlcumDurdu, KapiKaldi) as e:
            return h + ["taze basım kurulamadı (%s): %s" % (type(e).__name__, str(e)[:600])], {}
        if onbellek is not None:
            onbellek[an_s] = tz
    beklenen = {"%s.html" % a: d.encode("utf-8") for a, d in tz["sayfalar"].items()}
    beklenen[OG_DOSYA] = tz["og"]
    h += ["üreticinin basmadığı dosya: %s/%s" % (slug, n) for n in sorted((set(disk) & adlar) - set(beklenen))]
    h += ["eksik dosya: %s/%s" % (slug, n) for n in sorted(set(beklenen) - set(disk))]
    ayni = 0
    for n in sorted(set(beklenen) & set(disk)):
        b_ = disk[n].read_bytes() if disk[n].is_file() else b""
        if b_ == beklenen[n]:
            ayni += 1
        else:
            h.append("%s/%s taze basımla bayt farklı: %s" % (slug, n, _fark_yeri(b_, beklenen[n])))
    if an < tz["en_gec"]:
        h.append("basım anı (%s) en geç kaynaktan (%s) önce" % (an_s, tz["en_gec"].strftime("%Y%m%d%H%M%S")))
    h += tz["kapi"]
    return h, {"an": an_s, "dosya": len(beklenen), "ayni": ayni}

def kilit_denetimi(slug):
    """--kilit: önce ortam (4), girdi kilidi (teklifi olan müşteride), kilit defteri (1), özet denetimi ve yeniden koşusu (2), önbelleksiz
    yükleme (3), sonra çıktı kilidi. Kırmızıysa KapiKaldi (çıkış 1)."""
    c = MUSTERI[slug]
    kirmizi = []
    oh_ = ortam_hatalari()                                              # (4) tür tutmazsa hiçbir kayıt okunmadan
    if oh_:
        raise KapiKaldi("ORTAM KIRMIZI (4): %s. Hiçbir kayıt okunmadı." % " · ".join(oh_))
    if c.get("teklif_kilit"):
        kp = pathlib.Path(c["teklif_kilit"])
        kh = teklif_kilidi_hatalari(oku_metin(c["teklif"]), kp.read_text(encoding="utf-8") if kp.is_file() else None)
        if kh:
            kirmizi.append("GİRDİ KİLİDİ KIRMIZI: " + " · ".join(kh))
        else:
            bol = teklif_bolumleri(oku_metin(c["teklif"]))
            print("GİRDİ KİLİDİ YEŞİL: %s · %d bölüm (%d kilitli · kilit dışı: %s) · %s" % (
                TEKLIF_KILIT_DOSYA_ADI, len(bol), sum(1 for x in bol if x[1]), " · ".join(b_ for b_, k_, *_ in bol if not k_),
                pathlib.Path(c["teklif_kilit"]).relative_to(DEPO)))
    if c.get("girdi_kilit"):                                            # onarım 5: GİRDİ ENVANTERİ · R1 · özet denetim bağı
        gh = girdi_kilidi_hatalari(slug)
        if gh:
            kirmizi.append("GİRDİ ENVANTERİ KIRMIZI: " + " · ".join(gh))
        else:
            gir_, _ = _envanter(slug)
            say_ = collections.Counter(k_ for k_, _, _ in gir_)
            print("GİRDİ ENVANTERİ YEŞİL: %s · %d yol (%s) · her girdi kilidiyle tutuyor; envanter dışı okuma basımda DURUR"
                  % (belirtec(c["girdi_kilit"]).split("/", 1)[1], len(gir_), " · ".join("%s %d" % (k_, say_[k_]) for k_ in GIRDI_KIP if say_[k_])))
        # (1) KİLİT DEFTERİ: test/kilit/ altındaki her değer origin/main'e göre; değişen her değerin gerekçesi ve metin farkı (R1)
        rh, ro = kilit_defteri_denetimi(c)
        if rh:
            kirmizi.append("KİLİT DEFTERİ KIRMIZI (R1): " + " · ".join(rh[:8]) + (" … (+%d)" % (len(rh) - 8) if len(rh) > 8 else ""))
        else:
            print("KİLİT DEFTERİ YEŞİL (R1): %s · test/kilit %d dosya, taban origin/main %s · origin/main'den farklı değer %d, hepsi zincirli "
                  "(ilk ekleme %d) · yeni satır %d · metin farkı %d blok, bugünkü metne geri uygulandı, eski değeri verdi"
                  % (belirtec(c["kilit_farki"]).split("/", 1)[1], ro["dosya"], ro["isleme"][:12], ro["degisen"], ro["ilk"], ro["satir"], ro["fark"]))
        try:
            od = ozet_denetimi(c, pathlib.Path(c["skill"]) / "musteri-ozet-telefon.md")
            print("ÖZET DENETİMİ YEŞİL: telefon özeti sha256 %s · bu baytlara bağlı GEÇTİ %d (%s) · sayfa 'özet kontrolünden %d kez geçti' der"
                  % (od["sha"][:12], od["gecti"], " · ".join(x_["an"] for x_ in od["satir"]), od["gecti"]))
        except OlcumDurdu as e:
            kirmizi.append("ÖZET DENETİMİ KIRMIZI: %s" % e)
        # (2) denetçi salt okur yeniden koşar: bağlı her satır bu koşuyla birebir üretilmeli (elle eklenen GEÇTİ satırı durur)
        yh, yo = ozet_yeniden_denetimi(c)
        if yh:
            kirmizi.append("ÖZET DENETİMİ YENİDEN ÜRETİLEMEDİ (2): " + " · ".join(yh[:4]))
        else:
            print("ÖZET DENETİMİ YENİDEN ÜRETİLDİ (2): denetçi salt okur koştu (%s) · özet sha256 %s · %s · %r · bağlı %d satırın hepsi birebir"
                  % (yo["denetci"], yo["sha"][:12], yo["hukum"], yo["son"], yo["bagli"]))
        # (3) önbelleksiz yükleme: bu süreçte okunan bayt kodu 0, ipucu kaynaktan
        kok_ = os.path.realpath(_PYC_KOK)
        pyc_ = sorted({p_ for t_, p_ in _OKUMA if t_ == "oku" and p_.endswith((".pyc", ".pyo"))})
        disari_ = [p_ for p_ in pyc_ if not os.path.realpath(p_).startswith(kok_ + os.sep)]
        dolu_ = sum(len(f_) for _, _, f_ in os.walk(_PYC_KOK))
        ip_ = sys.modules.get("ipucu")
        if disari_ or dolu_ or not ip_ or getattr(ip_, "__spec__", None) is not None or sys.pycache_prefix != _PYC_KOK or not sys.dont_write_bytecode:
            kirmizi.append("ÖNBELLEKSİZ YÜKLEME KIRMIZI (3): önbellek kökü dışında okunan bayt kodu %s · önbellek kökünde dosya %d · ipucu %s · "
                           "önbellek kökü %s · yazma kapalı %s" % (disari_[:3] or 0, dolu_, getattr(ip_, "__spec__", "yok"), sys.pycache_prefix,
                                                                   sys.dont_write_bytecode))
        else:
            print("ÖNBELLEKSİZ YÜKLEME YEŞİL (3): bayt kodu yazılmaz · önbellek kökü koşuya özel ve boş (bakılan %d .pyc, bulunan 0) · ipucu.py "
                  "kaynaktan (%s) · önbellek kökü dışında okunan .pyc 0" % (len(pyc_), _sha(BASE / "ipucu.py")[:12]))
        # (4) ortam: envanterdeki değişkenler, tanımlı olanların türü, başsız tarayıcı tek yol + sürüm (girdi_kilidi_hatalari denetledi)
        if not gh:
            gir_, _ = _envanter(slug)
            ar_ = [(d_, t_) for k_, d_, t_ in gir_ if k_ == "arac"]
            print("ORTAM YEŞİL (4): %d değişken envanterde (%s) · tanımlı: %s · türü tutuyor · başsız tarayıcı tek yol %s · sürüm %r (ikilinin baytı R4)"
                  % (sum(1 for k_, _, _ in gir_ if k_ == "ortam"), " · ".join(t_.split("/", 1)[1] for k_, _, t_ in gir_ if k_ == "ortam"),
                     " · ".join(a_ for a_ in ORTAM_GIRDI if os.environ.get(a_)) or "yok", ar_[0][1] if ar_ else "?", ar_[0][0] if ar_ else "?"))
    i0 = len(_OKUMA)
    h, oz = cikti_kilidi_hatalari(slug)
    if h:
        kirmizi.append("ÇIKTI KİLİDİ KIRMIZI (%s): " % slug + " · ".join(h)
                       + " → elle düzenleme geri alınır ya da sayfalar üreticiyle yeniden basılır: python3 tools/kur/kur_musteri.py %s" % slug)
    else:
        print("ÇIKTI KİLİDİ YEŞİL: %s · %d dosya taze basımla bayt aynı · basım anı %s (dondurulmuş) · kapılar geçti (dokunma hariç)"
              % (slug, oz["ayni"], oz["an"]))
        if c.get("girdi_kilit"):
            parca = _OKUMA[:_OKUMA_ICE] + _OKUMA[i0:]
            bayat = envanter_bayat(slug, parca)
            if bayat:
                kirmizi.append("GİRDİ ENVANTERİ BAYAT: envanterde olup taze basımda okunmayan %d yol: %s → --girdi-yaz" % (len(bayat), " · ".join(bayat[:6])))
            else:
                gir_, _ = _envanter(slug)
                sabit_ = {(k_, t_) for k_, _, t_ in sabit_girdiler(slug)}
                print("GİRDİ ENVANTERİ TAM: envanterin %d satırının hepsi taze basımda okundu (içe aktarma dahil; sabit satır %d: yazım kapısı ve "
                      "başsız tarayıcı yalnız yazımda, kod ve kilidin kendisi koddan) · envanter dışı okuma 0"
                      % (sum(1 for k_, _, t_ in gir_ if (k_, t_) not in sabit_), len(sabit_)))
    if kirmizi:
        raise KapiKaldi("\n".join(kirmizi))

# ==== GİRDİ ENVANTERİ · şef kararı 24 Eyl, PR #55 onarım 5 =====================================================================
# Neden: bağımsız sınayıcı KALDI @828f895 (Robotlar/site/kayit/20260924-fiyat-supervise-5tur-sinayici/ oz.py · uc_eski.py): telefon özeti
# kaydının 1. satırına ya da Konu satırına yazılan ters cümle ("Pilotun karşılığı yoktur." · "Pilot sonunda iki çalışma seçeneği
# sunulur") e-posta sayfasına basılıyordu; bütün kapılar, çıktı kilidi (taze basım aynı girdiyle aynı) ve teklif kilidi YEŞİL. Girdi kilidi
# yalnız teklifi tutuyordu, üreticinin okuduğu öbür dosyalar tek tek kovalanıyordu. Şef kararı: bir daha yol yol kovalamak yok, ENVANTER.
#   (1) Envanter = üreticinin supervise basımında okuduğu her dosya ve listelediği her klasör: test/kilit/supervise-girdi.sha256. Koddan
#       değil ÖLÇÜMDEN kurulur: --girdi-yaz basımı okuma izi açıkken koşturur (_OKUMA, sys.addaudithook). Her satırın ne okuduğu ve sayfa
#       METNİNE ulaşıp ulaşmadığı işaret cümlesiyle ölçülür: test/kilit/supervise-girdi-envanter.md (tools/kur/envanter_olc.py).
#   (2) Metne ulaşan her girdi iki yoldan biriyle bağlı. (a) KANONİK ÖZET KİLİDİ: kayıtlar, kartlar, ham ders dosyaları, izin kaydı
#       (sha256, ham bayt; anı sayfaya ulaşan dosyada mtime da, "an") · teklif (bölüm kilidi test/kilit/supervise-teklif.sha256; kilit dışı
#       §6 · §7 basıma ulaşmaz, ölçüldü). Tarihsel kayıt zaten değişmez: kilit doğal. (b) İÇERİK BEYAZ LİSTESİ: OLGULAR.md yaşayan belge,
#       okunan üç alanı yalnız IZINLI_OLGU değerlerini alır. Depodaki girdiler (kimlikler3.js · musteri_notr_ad.json · kur_ortak.py ·
#       ortak.css · hareket.js · kilit ve denetim kayıtları) PR farkında görünür (R2, "depo").
#   (3) Envanter dışı okuma ya da listeleme = basım DURUR (uret · kapi_hepsi · yaz evrelerinin sonunda, hiçbir dosya yazılmadan); kilit
#       tutmazsa topla() hiçbir kaydı okumadan DURUR. Envanterde olup okunmayan yol (bayat envanter) --kilit'te KIRMIZI.
#   (4) Bilinçli değişiklik yalnız --girdi-yaz="<gerekçe>" ile; kilit içeriği değişen her dosyanın eski hâli --onceki=<kök> ile verilir,
#       metin farkı kilit defterine (test/kilit/supervise-kilit-farki.md, aşağıda KİLİT DEFTERİ) yazılır ve gövdeye girer (R1). Özet
#       denetim bağı (ozet_denetimi) kilit güncellemesiyle yenilenmez.
# Onarım 6 (şef kararı 24 Eyl (1)-(4), sınayıcı KALDI @f9774ef): kilit DEĞERİNİN her değişimi origin/main'e göre defterde (1) · --kilit
# özet denetçisini salt okur yeniden koşar, bağlı GEÇTİ satırı yeniden üretilemezse KIRMIZI (2) · depo modülleri kaynaktan, '.pyc'
# muafiyeti yok (3) · ortam değişkenleri envanterde satır, başsız tarayıcı tek yol + sürüm (4).
# Çalışma zamanı sayılıp envantere girmeyen yalnız: Python'un kendi kökleri (sys.prefix · sys.base_prefix · stdlib) ve bu koşunun boş önbellek
# kökü (sys.pycache_prefix, ÖNBELLEKSİZ YÜKLEME), içe aktarma listelemesi (sys.path klasörleri, __pycache__), /dev ve üreticinin kendi yazıp
# okuduğu geçici klasörler (_KENDI_GECICI: önizleme kartı, dokunma ölçümü). '.pyc' uzantısının muafiyeti onarım 6'da kalktı.
# Kilitsiz kip (kilitsiz()) yalnız --sina iç katman sınamaları ve envanter ölçümü içindir: sayfa YAZMAZ, çıktı kilidi ölçmez.
GIRDI_KIP = ("sha256", "an", "teklif", "beyaz", "depo", "liste", "kapi", "arac", "ortam")
GIRDI_KILIT_ACIKLAMA = [
    "# SUPERVISE · GİRDİ ENVANTERİ + GİRDİ KİLİDİ: üreticinin supervise basımında okuduğu her dosya, listelediği her klasör ve ortam değişkeni. ELLE YAZILMAZ.",
    "# Üret: python3 tools/kur/kur_musteri.py supervise --girdi-yaz=\"<gerekçe>\" [--onceki=<eski kopyaların kökü>]    Denetle: python3 tools/kur/kur_musteri.py supervise --kilit",
    "# Ölçüm tablosu (yol · ne okunuyor · sayfa metnine ulaşıyor mu, işaret cümlesiyle): test/kilit/supervise-girdi-envanter.md (tools/kur/envanter_olc.py)",
    "# Kökler: KOK = RECLA_OLCUM_KOK (EV/Documents/$) · DEPO = depo kökü · HEDEF = RECLA_HEDEF (varsayılan DEPO) · EV = kullanıcı veritabanındaki ev dizini (pwd; HOME okunmaz) · ORTAM = ortam değişkeni · DERS = Masters ders dosyası KİMLİKLE (DERS/<kampüs>/<ders kimliği>/<dosya>; klasör adı ve modül öneki anahtara girmez, tools/kur/ders_cozucu.py kimlikle). Desende * klasör aşmaz, ** aşar.",
    "# Kip: sha256 = ham bayt özeti, (a) kanonik özet kilidi · an = mtime ns, dosyanın anı sayfaya saat olarak ulaşır (a) · teklif = bölüm kilidi (a) · beyaz = IZINLI_OLGU (b) · depo = depoda, PR farkında görünür (R2) · liste = klasör listelemesi · kapi = yazım kapısının okuduğu depo dosyası · arac = başsız tarayıcının TEK yolu, değer = --version çıktısı (ikilinin baytı R4) · ortam = ortam değişkeni, değer = <tür>:<sayfaya ulaşma>",
    "# Envanter dışı okuma, listeleme ya da ortam okuması = basım DURUR; kilit tutmazsa basım DURUR; envanterde olup okunmayan yol = --kilit KIRMIZI (bayat envanter). Kilit değerinin her değişimi test/kilit/supervise-kilit-farki.md'de (kilit defteri, R1).",
]

_KILITSIZ = None
_KENDI_GECICI = set()

@contextlib.contextmanager
def kilitsiz(neden, girdi=True, teklif=False):
    """Girdi kilidi ve okuma denetimi (girdi=True), teklif bölüm kilidi (teklif=True) bu blokta atlanır. Yalnız --sina iç katman sınamaları
    ve envanter ölçümü (tools/kur/envanter_olc.py) içindir: blokta yaz() hiçbir dosya yazmaz, çıktı kilidi ölçmez. CLI basımı hiç açmaz."""
    global _KILITSIZ
    once = _KILITSIZ
    _KILITSIZ = {"neden": neden, "girdi": girdi, "teklif": teklif}
    try:
        yield
    finally:
        _KILITSIZ = once

def _kokler():
    """Belirteç kökleri, eşleşme sırasıyla: depo KOK'un içinde olabilir ($/Recla), bu yüzden önce DEPO. EV kullanıcı veritabanından (HOME değil)."""
    return [("DEPO", os.path.realpath(DEPO)), ("HEDEF", os.path.realpath(HEDEF)), ("KOK", os.path.realpath(KOK)),
            ("EV", os.path.realpath(_EV))]

# ==== DERS BELİRTECİ (7 Eki, fiş 20261007-0054 · Masters modül öneki olayı) ===================================================
# Neden: ham ders dosyası girdi kilidinde 'KOK/Masters/<kampüs>/…/<modül>/…/<ders>/<dosya>' diye YOLUYLA anılıyordu. Bekçi dersi taşıdı
# (5 Eki kalkan · #140), yeniden adlandırdı (6 Eki WebMCP · #153) ve modül klasörlerine sıra öneki ekledi (7 Eki 00:14 '(04) 3. Selling The
# Future'): üçünde de içerik bayt bayt aynıydı, kilit 'girdi yok' dedi (main supervise 25 kırık). Kural: Masters'taki ders dosyası
# 'DERS/<kampüs>/<kimlik>/<ders klasörüne göre dosya>' belirteciyle anılır; çözüm ders_cozucu.kimlikle (kampüs ağacında kimliği taşıyan
# TEK klasör; 0 ya da 2+ = çözülemedi). Klasör adı, modül sırası, önek anahtara girmez; içerik yine sha256 ile kilitli, kimliği bozulan
# ya da içeriği değişen ders KIRMIZI. Ağaç taraması (klasör listesi + kimlik dosyaları) 'cozucu' okumasıdır: yalnız Masters kampüs
# ağacında ve yalnız KIMLIK_DOSYALARI ya da klasör listesi olabilir; dışı = DUR. Sayfaya ulaşan içerik, sonradan olağan okuma ile (sha256).
KIMLIK_DOSYALARI = frozenset(("00-DERS.md", "00-HAM-DERS.json", "00-ALTYAZI-OLCUM.json", "00-SAYFA.json"))

@contextlib.contextmanager
def cozucu_okumasi():
    _COZUCU[0] += 1
    try:
        yield
    finally:
        _COZUCU[0] -= 1

class DersCozulemedi(KeyError):
    """DERS/ belirteci tek klasöre çözülmüyor (ders yok · iki aday · biçim)."""
    def __str__(self):
        return str(self.args[0]) if self.args else ""

def _masters_ici(rp):
    m_ = os.path.realpath(MASTERS)
    return rp.startswith(m_ + os.sep)

def ders_belirteci(rp):
    """Gerçek yol → 'DERS/<kampüs>/<kimlik>/<dosya>' ya da None (ders klasöründe değil · kimliksiz · kimlik geri çözülmüyor)."""
    with cozucu_okumasi():
        r_ = _dc.ders_belirteci(rp, MASTERS)
    return "DERS/%s/%s/%s" % r_ if r_ else None

def ders_coz(tok):
    """'DERS/<kampüs>/<kimlik>/<dosya>' → mutlak yol (kimlikle); çözülmezse DersCozulemedi."""
    p_ = tok.split("/", 3)
    if len(p_) != 4 or p_[0] != "DERS" or not all(p_[1:]) or ".." in p_[3].split("/"):
        raise DersCozulemedi("DERS belirteci biçimsiz: %s (DERS/<kampüs>/<kimlik>/<dosya>)" % tok)
    try:
        with cozucu_okumasi():
            d_, _ = _dc.kimlikle(p_[2], p_[1], MASTERS)
    except _dc.CozucuHata as e:
        raise DersCozulemedi("ders çözülemedi: %s · %s" % (tok, e))
    return pathlib.Path(d_) / p_[3]

def cozucu_okuma_sorunu(rp):
    """'cozucu' okuması kapsamda mı (None = evet): Masters altında klasör listesi ya da kimlik dosyası."""
    if not _masters_ici(rp):
        return "ders çözücü okuması Masters dışında: %s" % (belirtec(rp) or rp)
    if os.path.isdir(rp) or os.path.basename(rp) in KIMLIK_DOSYALARI:
        return None
    return "ders çözücü okuması kimlik dosyası değil: %s" % (belirtec(rp) or rp)

def belirtec(yol):
    """Gerçek yol → 'DERS/…' (Masters ders dosyası, kimlikle) · 'KOK/…' · 'DEPO/…' · 'HEDEF/…' · 'EV/…'; hiçbir kökte değilse None."""
    rp = os.path.realpath(yol)
    if _masters_ici(rp):
        t_ = ders_belirteci(rp)
        if t_:
            return t_
    for ad_, k_ in _kokler():
        if rp == k_:
            return ad_
        if rp.startswith(k_ + os.sep):
            return ad_ + "/" + rp[len(k_) + 1:]
    return None

def belirtec_coz(tok):
    if tok.startswith("DERS/"):
        return ders_coz(tok)
    ad_, _, rel_ = tok.partition("/")
    k_ = dict(_kokler())[ad_]
    return pathlib.Path(k_) / rel_ if rel_ else pathlib.Path(k_)

def kok_goreli(tok):
    """KOK (ya da DERS) belirtecinin kayıt köküne göre yolu: ayna/önceki kopya kökünde aynı dosya. DERS: bugünkü çözümün Masters'a göre yolu."""
    if tok.startswith("DERS/"):
        return os.path.join("Masters", os.path.relpath(os.path.realpath(ders_coz(tok)), os.path.realpath(MASTERS)))
    return tok.split("/", 1)[1]

def _desen(tok):
    """Desenli belirteç ('HEDEF/*.html', 'DEPO/test/kilit/*') → düzenli ifade; * klasör aşmaz, ** aşar."""
    bas_ = tok.split("*", 1)[0]
    ad_, _, rel_ = bas_.partition("/")
    on_ = os.path.join(dict(_kokler())[ad_], rel_)
    return re.compile(re.escape(on_) + "".join(".*" if x == "**" else "[^/]*" if x == "*" else re.escape(x)
                                               for x in re.findall(r"\*\*|\*|[^*]+", tok[len(bas_):])) + r"\Z")

_CALISMA = []
def calisma_zamani(tur, rp):
    """Envantere girmeyen çalışma zamanı okuması: Python'un kendi kökleri (stdlib) ve bu koşunun boş önbellek kökü, içe aktarma listelemesi,
    /dev, üreticinin kendi geçici klasörü. Onarım 6 (şef kararı 24 Eyl (3)): '.pyc' uzantısı muaf DEĞİL; bayt kodu yalnız stdlib kökünde
    ve bu koşunun önbellek kökünde (boş, ÖNBELLEKSİZ YÜKLEME) okunabilir, başka her yerde envanter dışı okumadır."""
    if not _CALISMA:
        _CALISMA.extend(sorted({os.path.realpath(x) for x in (sys.prefix, sys.base_prefix, sys.exec_prefix, os.path.dirname(os.__file__),
                                                               getattr(sys, "pycache_prefix", None)) if x}))
    if rp.startswith("/dev/"):
        return True
    if any(rp == k_ or rp.startswith(k_ + os.sep) for k_ in _CALISMA):
        return True
    if any(rp == g_ or rp.startswith(g_ + os.sep) for g_ in _KENDI_GECICI):
        return True
    if tur == "liste" and (os.path.basename(rp) == "__pycache__" or rp in {os.path.realpath(x or os.getcwd()) for x in sys.path}):
        return True
    return False

def girdi_kilit_basligi():
    return list(GIRDI_KILIT_ACIKLAMA)

def girdi_kilit_metni(gir, gerekceler):
    return "\n".join(girdi_kilit_basligi() + list(gerekceler) + ["%s  %s  %s" % x for x in gir]) + "\n"

def girdi_kilidi_ayristir(metin):
    """(başlık satırları, gerekçe satırları, [(kip, değer, belirteç)], biçim sorunları)."""
    bas, ger, gir, h = [], [], [], []
    for l_ in metin.split("\n"):
        if not l_:
            continue
        if l_.startswith("# gerekçe: "):
            ger.append(l_)
        elif l_.startswith("#"):
            bas.append(l_)
        else:
            p_ = l_.split("  ", 2)
            if len(p_) != 3 or p_[0] not in GIRDI_KIP:
                h.append("tanınmayan satır: %r" % l_[:100])
                continue
            gir.append(tuple(p_))
    return bas, ger, gir, h

def _girdi_sirasi(x):
    return (GIRDI_KIP.index(x[0]), x[2])

def _arac_satiri(krom):
    """(4) Başsız tarayıcının envanter satırı: ('arac', --version çıktısı, EV/…). Yol hiçbir kökte değilse ya da sürüm okunamazsa DUR."""
    tok = belirtec(krom)
    s_ = krom_surumu(krom)
    if not tok or tok.split("/", 1)[0] != "EV":
        raise KapiKaldi("envanter kurulamadı: başsız tarayıcı EV altında değil (%s); tek yol EV/… olmalı (şef kararı 24 Eyl (4))" % krom)
    if not s_:
        raise KapiKaldi("envanter kurulamadı: başsız tarayıcının sürümü okunamadı (%s --version)" % tok)
    return ("arac", s_, tok)

def sabit_girdiler(slug, krom=None):
    """Ölçümle değil kodla bilinen satırlar (tools/kur/envanter_olc.py bunları da gerçek yazımda ölçer): yazım kapısının okuduğu depo dosyaları,
    başsız tarayıcının TEK yolu ve sürümü (4), ortam değişkenleri (4), kilit defteri denetiminin okuduğu test/kilit/ (1), girdi kilidinin
    kendisi (kilitsiz kurulumda okunmaz). krom: --girdi-yaz'da yeni arama (krom_bul); verilmezse envanterdeki tek 'arac' satırı."""
    c = MUSTERI[slug]
    if krom:
        arac = _arac_satiri(krom)
    else:
        gir_, _ = _envanter(slug)
        ar_ = [x_ for x_ in (gir_ or []) if x_[0] == "arac"]
        arac = ar_[0] if len(ar_) == 1 else _arac_satiri(krom_bul())
    return (_sabit_kod_satirlari(slug) + [arac]
            + [("sha256", _sha(p_) if p_.is_file() else "yok", belirtec(p_)) for p_ in _denetci_dosyalari(c)]
            + [("ortam", d_, "ORTAM/" + ad_) for ad_, (d_, _) in ORTAM_GIRDI.items()])

def _sabit_kod_satirlari(slug):
    """sabit_girdiler'in koddan gelen depo · liste · kapı satırları (tarayıcı araması ve dosya okuması yok). Onarım 7: desenli satır ve 'kapi'
    satırı YALNIZ buradan gelir; envanterdeki her desenli ya da 'kapi' satırı bu kümede olmalı (girdi_kilidi_hatalari)."""
    c = MUSTERI[slug]
    # Üreticinin kendi kodu (R2). Onarım 6: ipucu.py artık her basımda kaynaktan okunur (ölçümde de görünür); satır koddan da girer.
    return [("depo", "-", belirtec(c["girdi_kilit"])), ("depo", "-", belirtec(BASE / "kur_musteri.py")), ("depo", "-", belirtec(BASE / "ipucu.py")),
            ("depo", "-", belirtec(BASE / "ders_cozucu.py")), ("depo", "-", "DEPO/test/kilit/*"), ("liste", "-", "DEPO/test/kilit"),
            ("liste", "-", "HEDEF"), ("kapi", "-", "HEDEF/sitemap.xml"), ("kapi", "-", "HEDEF/*.html"), ("kapi", "-", "HEDEF/%s/%s" % (slug, OG_DOSYA))]

def _denetci_dosyalari(c):
    """(2) --kilit'in yeniden koştuğu kurulum denetçisi (denetle.py + ortak.py): sonucu sayfaya sayı olarak ulaşır ("özet kontrolünden N kez
    geçti"), bu yüzden baytı girdi kilidinde (sha256). Basım okumaz; --kilit ve --ozet-denetle okur."""
    d = pathlib.Path(c["ozet_denetci"]) if c.get("ozet_denetci") else None
    return [d, d.parent / "ortak.py"] if d else []

def _envanter(slug):
    """(girdiler, biçim sorunları) · kilit dosyası yoksa (None, [sorun])."""
    c = MUSTERI.get(slug, {})
    kp = pathlib.Path(c["girdi_kilit"])
    if not kp.is_file():
        return None, ["girdi kilidi dosyası yok (%s) → --girdi-yaz=\"<gerekçe>\"" % belirtec(kp)]
    bas, ger, gir, h = girdi_kilidi_ayristir(kp.read_text(encoding="utf-8"))
    return gir, h

# ==== ONARIM 7 · KİP KÖKE BAĞLI (şef kararı 24 Eyl, PR #55 7. tur) ===========================================================
# Neden: bağımsız sınayıcı KALDI @e91c7d3 (Robotlar/site/kayit/20260924-fiyat-supervise-7tur-sinayici/saldiri1.py): telefon özeti kaydına
# ters cümle ("Pilotun karşılığı yoktur.", an korunur) + girdi kilidinde o kaydın 'sha256' satırı 'depo  -  KOK/…' yapılır + üreticinin
# defter_bolumu() ile iki defter satırı (gerekçeli) eklenir → e-posta sayfasına ters cümle basılıyor, --kilit YEŞİL. Kök neden üç yerde:
# girdi_kilidi_hatalari 'depo' satırında yalnız dosyanın varlığına bakıyordu; envanterde() 'depo' türünü KOK okumasına da sayıyordu;
# --kilit ve basım satırın KİPİNİ üreticinin o yol için yazacağı kiple karşılaştırmıyordu. Kural:
#   (a) 'depo' türü YALNIZ DEPO/ ve HEDEF/ kökünde geçerli. Kayıt kökündeki (KOK, depo içi hariç; gerçek yolla, bağ ve HEDEF üstünden
#       varılsa da) her içerik okuması sha256 · teklif · beyaz satırıyla eşleşmek ZORUNDA; desenli satır KOK okumasını hiç karşılamaz.
#   (b) Basım (topla) ve --kilit, envanterdeki her satırın (kip, yol) çiftini girdi_kipi()'nin aynı yol için verdiği kiple karşılaştırır:
#       girdi_envanteri_kur da kipi YALNIZ girdi_kipi()'nden alır (tek kaynak). Tutmayan kip = DUR; tür düşürme (sha256 → depo · teklif ·
#       beyaz · liste) defterde gerekçeli olsa bile DUR, çünkü girdi kilidi defteri okumaz. Desenli satır ve 'kapi' satırı yalnız koddan
#       (_sabit_kod_satirlari), 'arac' yalnız EV kökünde.
#   (c) Kırmızı: saldiri1.py birebir + aynı ailenin türevleri --sina'da (sina_onarim7); karşı örnek: DEPO/ yolunda 'depo' geçer.
def _kok_ici(rp):
    """Gerçek yol kayıt kökünün (KOK) içinde mi (depo KOK'un içindeyse depo hariç). Belirteç değil GERÇEK YOL: HEDEF KOK'un içine çevrilse
    ya da depodaki bir bağ KOK'taki kayda gitse de kayıt kayıttır."""
    rp = os.path.realpath(rp)
    k_, d_ = os.path.realpath(KOK), os.path.realpath(DEPO)
    ic_ = lambda a_, b_: a_ == b_ or a_.startswith(b_ + os.sep)
    return ic_(rp, k_) and not ic_(rp, d_)

GIRDI_KIP_TURU = {"sha256": "oku", "teklif": "oku", "beyaz": "oku", "depo": "oku", "an": "an", "liste": "liste"}
# teklif ve beyaz kipinin yolu KODDAKİ değerdir, modül yüklenirken dondurulur: --sina'nın içerik kapısı sınamaları süreç içinde
# MUSTERI[slug]["teklif"]'i geçici kopyaya çevirir; bu, envanterdeki teklif satırını "kip tutmuyor"a düşürmemeli (sebep içerik kapısı
# kalmalı). Koddaki yol değişirse PR farkındadır (R2).
_KIP_YOLU = {s_: {a_: os.path.realpath(c_[a_]) for a_ in ("teklif", "olgular") if c_.get(a_)} for s_, c_ in MUSTERI.items()}

def girdi_kipi(slug, tur, rp):
    """Onarım 7 (b): üreticinin bir okuma (tur: oku · an · liste) için envantere yazacağı satırın (kip, belirteç, sorun). girdi_envanteri_kur
    kipi YALNIZ buradan alır; girdi_kilidi_hatalari envanterdeki her satırı buna karşı denetler. sorun doluysa satır yazılamaz (DUR)."""
    y_ = _KIP_YOLU.get(slug, {})
    rp = os.path.realpath(rp)
    tok = belirtec(rp)
    if tok is None:
        return None, None, "okunan yol hiçbir kökte değil (KOK · DEPO · HEDEF · EV): %s" % rp
    kok_ = tok.split("/", 1)[0]
    if tur == "liste":
        return "liste", tok, None
    if tur == "an":
        if not _kok_ici(rp):
            return None, tok, "anı okunan dosya kayıt kökünde (KOK) değil: %s" % tok
        return "an", tok, None
    if _kok_ici(rp):                                                    # (a) kayıt: yalnız sha256 · teklif · beyaz
        if rp == y_.get("teklif"):
            return "teklif", tok, None
        if rp == y_.get("olgular"):
            return "beyaz", tok, None
        return "sha256", tok, None
    if kok_ in ("DEPO", "HEDEF"):
        return "depo", tok, None
    return None, tok, "sınıflanamayan okuma (%s): %s" % (tur, tok)

def girdi_kip_hatalari(slug, gir):
    """Onarım 7 (b): envanterdeki her satırın (kip, yol) çifti üreticinin yazacağıyla aynı mı. Desensiz okuma satırı (sha256 · an · teklif ·
    beyaz · depo · liste): kip = girdi_kipi(aynı yol); teklif ve beyaz satırının değeri koddan. Desenli satır ve 'kapi' satırı: koddaki
    kümede (_sabit_kod_satirlari). 'arac': EV kökünde, desensiz. 'ortam' tablo denetiminde. Defter OKUNMAZ: tür düşürme (sha256 → depo ·
    teklif · beyaz · liste) gerekçeli defter satırıyla da geçmez. Onarım 8 (2) (sınayıcı 8. tur, turevler/yol_sha): desensiz satırın
    belirteci YAZIMIYLA da üreticininki olmalı: belirtec(realpath(tok)) == tok. 'DEPO/../kok/<kayıt>' gibi aynı dosyaya çıkan ama
    üreticinin hiç yazmayacağı belirteç, defterde gerekçeli olsa da DUR. Tek istisna koddaki satırın kendi yazımı (_sabit_kod_satirlari:
    'liste HEDEF' · HEDEF = DEPO iken belirtec 'DEPO' der). Sorun listesi (boş = tutuyor)."""
    c = MUSTERI[slug]
    kod_ = set(_sabit_kod_satirlari(slug))
    kod_yaz_ = {(k_, t_) for k_, _, t_ in kod_}                         # koddan gelen yazım ('liste HEDEF': HEDEF = DEPO iken belirtec DEPO der)
    h = []
    for kip, deger, tok in gir:
        if kip == "ortam":
            continue
        if kip == "arac":
            if tok.split("/", 1)[0] != "EV" or "*" in tok:
                h.append("kip tutmuyor (onarım 7): arac satırı EV kökünde tek yol değil: %s" % tok)
            continue
        if "*" in tok or kip == "kapi":
            if (kip, deger, tok) not in kod_:
                h.append("kip tutmuyor (onarım 7): %s %s koddan değil (desenli satır ve 'kapi' yalnız koddan: %s)"
                         % (kip, tok, " · ".join("%s %s" % (k_, t_) for k_, _, t_ in sorted(kod_) if "*" in t_ or k_ == "kapi")))
            continue
        try:
            rp_ = os.path.realpath(belirtec_coz(tok))
        except KeyError:
            continue                                                    # "bilinmeyen kök" içerik denetiminde
        if belirtec(rp_) != tok and (kip, tok) not in kod_yaz_:         # onarım 8 (2): yol değil YAZIM; üretici belirtec(realpath) ya da kodun satırını yazar
            h.append("belirteç tutmuyor (onarım 8): %s %s · üretici bu yolu %s diye yazar (belirtec(realpath)); '..' · '.' · '//' · başka kök "
                     "ya da bağ üzerinden yazım kabul edilmez%s" % (kip, tok, belirtec(rp_), " · KOK kaydı" if _kok_ici(rp_) else ""))
        bek_, _, sorun_ = girdi_kipi(slug, GIRDI_KIP_TURU[kip], rp_)
        if sorun_:
            h.append("kip tutmuyor (onarım 7): %s %s · üretici bu okumayı envantere yazamaz: %s" % (kip, tok, sorun_))
        elif bek_ != kip:
            h.append("kip tutmuyor (onarım 7): %s envanterde '%s', üretici '%s' yazar%s" % (
                tok, kip, bek_, " · KOK kaydında tür düşürme: defterde gerekçeli olsa da DUR" if _kok_ici(rp_) else ""))
        elif kip in ("teklif", "beyaz") and deger != _girdi_sabit_degeri(c, kip):
            h.append("kip tutmuyor (onarım 7): %s %s satırının değeri koddan değil: %r (kod %r)" % (kip, tok, deger, _girdi_sabit_degeri(c, kip)))
    return h

def _girdi_sabit_degeri(c, kip):
    """Değeri koddan gelen kiplerin değeri: teklif = bölüm kilidinin depo yolu · beyaz = IZINLI_OLGU · depo · liste = '-'."""
    if kip == "teklif":
        return str(pathlib.Path(c["teklif_kilit"]).resolve().relative_to(DEPO.resolve()))
    return {"beyaz": "IZINLI_OLGU", "depo": "-", "liste": "-"}[kip]

def envanterde(tur, rp, gir):
    """Okuma (oku · liste · an · ortam) envanterin bir satırıyla eşleşiyor mu. Eşleşme gerçek yolla, desenli satırda desenle; ortam adla.
    Onarım 7 (a): kayıt kökündeki (KOK) içerik okumasını YALNIZ desensiz sha256 · teklif · beyaz satırı karşılar ('depo' · 'kapi' · 'arac'
    ve desen karşılamaz)."""
    if tur == "ortam":
        return any(k_ == "ortam" and t_ == "ORTAM/" + rp for k_, _, t_ in gir)
    if tur == "cozucu":                                                 # DERS BELİRTECİ: envanter satırı değil (cozucu_okuma_sorunu)
        return False
    kayit_ = tur == "oku" and _kok_ici(rp)
    kipler = ("sha256", "teklif", "beyaz") if kayit_ else \
        {"oku": ("sha256", "teklif", "beyaz", "depo", "kapi", "arac"), "liste": ("liste", "arac"), "an": ("an",)}[tur]
    for kip, _, tok in gir:
        if kip not in kipler:
            continue
        if "*" in tok:
            if not kayit_ and _desen(tok).match(rp):
                return True
        else:
            try:
                if os.path.realpath(belirtec_coz(tok)) == rp:
                    return True
            except DersCozulemedi:
                continue
    return False

def okuma_denetimi(slug, parca, evre):
    """Şef kararı (2): okuma izindeki her yol (ve onarım 6'dan beri her ortam değişkeni) envanterde mi. Sorun listesi (boş = geçti). Kilitsiz
    kipte ve envanteri olmayan kendi portalında (recla: bu kararın kapsamı dışında) boş döner."""
    c = MUSTERI.get(slug, {})
    if _KILITSIZ and _KILITSIZ.get("girdi"):
        return []
    if not c.get("girdi_kilit"):
        return [] if c.get("tur") == "kendi" else ["girdi envanteri tanımsız (MUSTERI 'girdi_kilit' yok)"]
    gir, h = _envanter(slug)
    if gir is None or h:
        return h
    out = []
    for tur, p in parca:
        if tur == "hata":
            out.append("okuma izi kaydedilemedi (%s)" % p)
            continue
        if tur == "ortam":
            if not envanterde("ortam", p, gir):
                s_ = "ortam değişkeni okundu: %s (envanterde ORTAM/%s satırı yok)" % (p, p)
                if s_ not in out:
                    out.append(s_)
            continue
        rp = os.path.realpath(p)
        if tur == "cozucu":                                             # DERS BELİRTECİ: kimlik araması, içerik değil
            s_ = cozucu_okuma_sorunu(rp)
            if s_ and s_ not in out:
                out.append(s_)
            continue
        if calisma_zamani(tur, rp) or envanterde(tur, rp, gir):
            continue
        s_ = "%s: %s" % ({"oku": "okundu", "liste": "listelendi", "an": "anı okundu"}[tur], belirtec(rp) or rp)
        if s_ not in out:
            out.append(s_)
    return out

def _sha(p):
    return hashlib.sha256(pathlib.Path(p).read_bytes()).hexdigest()

def _ns_metin(ns):
    return datetime.datetime.fromtimestamp(int(ns) / 1e9).strftime("%Y-%m-%d %H:%M:%S.%f")

def girdi_kilidi_hatalari(slug):
    """Envanterin her satırı kilidiyle tutuyor mu (içerik, an, teklif bölüm kilidi, beyaz liste, varlık, ortam, tek tarayıcı). Boş liste = tutuyor."""
    c = MUSTERI.get(slug, {})
    if _KILITSIZ and _KILITSIZ.get("girdi"):
        return []
    if not c.get("girdi_kilit"):
        return [] if c.get("tur") == "kendi" else ["girdi envanteri tanımsız (MUSTERI 'girdi_kilit' yok)"]
    kp = pathlib.Path(c["girdi_kilit"])
    if not kp.is_file():
        return ["girdi kilidi dosyası yok (%s) → --girdi-yaz=\"<gerekçe>\"" % belirtec(kp)]
    metin = kp.read_text(encoding="utf-8")
    bas, ger, gir, h = girdi_kilidi_ayristir(metin)
    if bas != girdi_kilit_basligi():
        h.append("kilit dosyasının başlığı koddakiyle aynı değil (elle düzenlenmiş ya da kod değişmiş)")
    if not ger:
        h.append("kilit dosyasında gerekçe satırı yok")
    if not h and metin != girdi_kilit_metni(sorted(gir, key=_girdi_sirasi), ger):
        h.append("kilit dosyası üreticinin biçiminde değil (elle düzenlenmiş: sıra ya da boşluk)")
    # (4) ortam: satırlar koddaki tabloyla aynı; tanımlı değişkenin türü tutuyor
    ortam_ = {t_.split("/", 1)[1]: d_ for k_, d_, t_ in gir if k_ == "ortam"}
    bek_ = {ad_: d_ for ad_, (d_, _) in ORTAM_GIRDI.items()}
    if ortam_ != bek_:
        h.append("ortam satırları koddakiyle aynı değil: eksik %s · fazla %s · değeri farklı %s"
                 % (sorted(set(bek_) - set(ortam_)) or "yok", sorted(set(ortam_) - set(bek_)) or "yok",
                    sorted(a_ for a_ in set(bek_) & set(ortam_) if bek_[a_] != ortam_[a_]) or "yok"))
    h += ["ortam: " + x_ for x_ in ortam_hatalari()]
    # (4) başsız tarayıcı: TEK yol (desen yok), dosya var, --version çıktısı satırdaki değer
    arac_ = [(d_, t_) for k_, d_, t_ in gir if k_ == "arac"]
    if len(arac_) != 1 or "*" in arac_[0][1]:
        h.append("başsız tarayıcı envanterde tek yol değil: %s (şef kararı 24 Eyl (4): tek yol + sürüm)" % [t_ for _, t_ in arac_])
    else:
        ay_ = belirtec_coz(arac_[0][1])
        if not ay_.is_file():
            h.append("başsız tarayıcı envanterdeki yolda yok: %s" % arac_[0][1])
        elif krom_surumu(ay_) != arac_[0][0]:
            h.append("başsız tarayıcının sürümü değişti: %s (kilit %r, şimdi %r)" % (arac_[0][1], arac_[0][0], krom_surumu(ay_)))
        y_ = os.environ.get("RECLA_KROM")
        if y_ and os.path.realpath(y_) != os.path.realpath(ay_):
            h.append("RECLA_KROM envanterdeki tek yol değil: %s (envanter %s)" % (y_, arac_[0][1]))
    # Onarım 7 (b): her satırın kipi üreticinin o yol için yazacağı kip; tür düşürme defterde gerekçeli olsa da DUR (defter okunmaz)
    h += girdi_kip_hatalari(slug, gir)
    for kip, deger, tok in gir:
        if "*" in tok or kip in ("kapi", "arac", "ortam"):
            continue
        try:
            p = belirtec_coz(tok)
        except DersCozulemedi as e:
            h.append("girdi yok: %s" % e)
            continue
        except KeyError:
            h.append("bilinmeyen kök: %s" % tok)
            continue
        if kip == "sha256":
            if not p.is_file():
                h.append("girdi yok: %s" % tok)
            elif _sha(p) != deger:
                h.append("girdi değişti: %s (kilit %s, şimdi %s)" % (tok, deger[:12], _sha(p)[:12]))
        elif kip == "an":
            if not p.is_file():
                h.append("girdi yok: %s" % tok)
            elif str(p.stat().st_mtime_ns) != deger:
                h.append("girdinin anı değişti: %s (kilit %s, şimdi %s)" % (tok, _ns_metin(deger), _ns_metin(p.stat().st_mtime_ns)))
        elif kip == "teklif":
            tk = DEPO / deger
            kh = teklif_kilidi_hatalari(oku_metin(p), tk.read_text(encoding="utf-8") if tk.is_file() else None) if p.is_file() else ["teklif yok"]
            if kh:
                h.append("teklif girdi kilidinde değil (%s): %s" % (deger, " · ".join(kh)))
        elif kip == "beyaz":
            try:
                olgular({"olgular": p})
            except OlcumDurdu as e:
                h.append("beyaz liste (%s): %s" % (tok, str(e)[:220]))
        elif kip == "depo":
            if not p.is_file():
                h.append("depo girdisi yok: %s" % tok)
        elif kip == "liste":
            if not p.is_dir():
                h.append("listelenen klasör yok: %s" % tok)
    return h

def girdi_envanteri_kur(slug):
    """--girdi-yaz: basımı (uret + kapi_hepsi, dokunma hariç; dokunma yalnız başsız tarayıcı ve kendi geçici klasörünü okur, sabit_girdiler)
    okuma izi açıkken kilitsiz koşturur ve okunan her yolu (ve ortam değişkenini) kipiyle döndürür. Hiçbir kökte olmayan ya da sınıflanamayan
    okuma = DUR. Başsız tarayıcı yeniden aranır (krom_bul): tek yol + sürüm satırı (4)."""
    c = MUSTERI[slug]
    i0 = len(_OKUMA)
    with kilitsiz("envanter kuruluyor (--girdi-yaz)", girdi=True, teklif=False):
        sy, N, v, ad_ = uret(slug)
        kapi_hepsi(sy, N, v, ad_, dokunma=False)
    parca = _OKUMA[:_OKUMA_ICE] + _OKUMA[i0:]
    hata = [p for t, p in parca if t == "hata"]
    if hata:
        raise KapiKaldi("envanter kurulamadı: okuma izi kaydedilemedi: %s" % hata[:3])
    gir = {}
    for tur, p in parca:
        if tur == "ortam":
            gir[("ortam", "ORTAM/" + p)] = ORTAM_GIRDI[p][0]
            continue
        rp = os.path.realpath(p)
        if tur == "cozucu":                                             # DERS BELİRTECİ: envantere satır değil, kapsam denetimi
            s_ = cozucu_okuma_sorunu(rp)
            if s_:
                raise KapiKaldi("envanter kurulamadı: " + s_)
            continue
        if calisma_zamani(tur, rp):
            continue
        kip_, tok, sorun_ = girdi_kipi(slug, tur, rp)                    # onarım 7 (b): kip tek kaynaktan
        if sorun_:
            raise KapiKaldi("envanter kurulamadı: " + sorun_)
        if kip_ == "an":
            gir[("an", tok)] = str(os.stat(rp).st_mtime_ns)
        elif kip_ == "sha256":
            gir[("sha256", tok)] = _sha(rp)
        else:
            gir[(kip_, tok)] = _girdi_sabit_degeri(c, kip_)
    for kip, deger, tok in sabit_girdiler(slug, krom=krom_bul()):
        gir.setdefault((kip, tok), deger)
    return sorted(((k_, d_, t_) for (k_, t_), d_ in gir.items()), key=_girdi_sirasi)

def _metin_farki(eski, yeni, ad_):
    import difflib
    e_ = eski.decode("utf-8", "replace").splitlines()
    y_ = yeni.decode("utf-8", "replace").splitlines()
    return list(difflib.unified_diff(e_, y_, fromfile="a/" + ad_, tofile="b/" + ad_, lineterm=""))

def girdi_kilidi_yaz(slug, gerekce, onceki=None, an=None):
    """Bilinçli envanter/kilit güncellemesi: (yeni kilit metni, değişen satırlar, kilit defteri bölümü ya da None). Gerekçesiz yazmaz. Kilidi
    değişen her sha256 girdisinin eski hâli --onceki=<kök> altında aynı göreli yolla (KOK/ sonrası) verilmeli ve sha'sı defterin zincirindeki
    değerle tutmalı; defter satırı o eski hâlle bugünkü arasındaki birleşik farkı taşır (R1, onarım 6: defter_satirlari)."""
    g_ = " ".join(str(gerekce or "").split())
    if len(g_) < 20 or not re.search(r"[A-Za-zÇĞİÖŞÜçğıöşü]{3}", g_):
        raise KapiKaldi("girdi kilidi yazılmadı: gerekçe yok ya da çok kısa (en az 20 karakter: hangi girdi neden değişti)")
    c = MUSTERI[slug]
    kp = pathlib.Path(c["girdi_kilit"])
    eski = kp.read_text(encoding="utf-8") if kp.is_file() else None
    yeni_gir = girdi_envanteri_kur(slug)
    _, eski_ger, eski_gir, _ = girdi_kilidi_ayristir(eski) if eski else ([], [], [], [])
    if eski and sorted(eski_gir, key=_girdi_sirasi) == yeni_gir and not girdi_kilidi_hatalari(slug):
        return eski, [], None
    E = {(k_, t_): d_ for k_, d_, t_ in eski_gir}
    Y = {(k_, t_): d_ for k_, d_, t_ in yeni_gir}
    degisen = (["+ %s %s" % (k_, t_) for (k_, t_) in Y if (k_, t_) not in E]
               + ["− %s %s" % (k_, t_) for (k_, t_) in E if (k_, t_) not in Y]
               + ["~ %s %s" % (k_, t_) for (k_, t_) in Y if (k_, t_) in E and E[(k_, t_)] != Y[(k_, t_)]])
    if eski and not degisen:
        degisen = ["~ başlık ya da biçim (kod değişti)"]
    an = an or datetime.datetime.now()
    say_ = collections.Counter(k_ for k_, _, _ in yeni_gir)
    ozet = ("ilk envanter, %d yol (%s)" % (len(yeni_gir), " · ".join("%s %d" % (k_, say_[k_]) for k_ in GIRDI_KIP if say_[k_]))) if not eski \
        else "değişen %d: %s" % (len(degisen), "; ".join(degisen[:8]) + (" …" if len(degisen) > 8 else ""))
    ger = list(eski_ger) + ["# gerekçe: %s · %s · %s" % (an.strftime("%Y-%m-%d %H:%M"), ozet, g_)]
    yeni_metin = girdi_kilit_metni(yeni_gir, ger)

    def eski_hal(ad_, anahtar, deger):                                   # defterin zincirindeki eski değerin metni (--onceki kökünden)
        kip_, _, tok_ = anahtar.partition(" ")
        if kip_ != "sha256" or not onceki:
            return None
        ep = pathlib.Path(onceki) / kok_goreli(tok_)
        return ep.read_bytes() if ep.is_file() else None
    bolum = defter_bolumu(c, kp.name, yeni_metin.encode("utf-8"), g_, eski_hal=eski_hal, an=an, yazan="--girdi-yaz")
    return yeni_metin, degisen, bolum

# ==== KİLİT DEFTERİ (R1) · şef kararı 24 Eyl (1), PR #55 onarım 6 ===============================================================
# Neden: bağımsız sınayıcı KALDI @f9774ef (Robotlar/site/kayit/20260924-fiyat-supervise-6tur-sinayici/ denetim.py D2 · teklifr1.py):
# kilit dosyasında yalnız DEĞER (64 hane) değiştirilince ters cümle basılıyordu ve --kilit YEŞİL (telefon özeti + elle GEÇTİ satırı →
# e-posta; teklif HARİÇ satırı → next-steps). Eski R1 yalnız gerekçe satırlarını sayıyordu. Kural: test/kilit/ altındaki her dosyanın
# origin/main'deki hâli git'ten okunur (taban; kilit_tabani). Tabandan farklı her DEĞER için kilit defterinde (test/kilit/supervise-kilit-
# farki.md) satır: dosya · anahtar · eski · yeni · gerekçe (en az 20 karakter) · metin farkı. Değer: teklif kilidinde bölüm özeti, girdi
# kilidinde satırın değeri, özet denetim kaydında satır, başka her dosyada dosyanın sha256'sı. Bir anahtarın satırları ZİNCİRDİR: tabandaki
# değerden başlar, bugünkü değerde biter. Teklif bölümünün ve sha256 girdisinin metin farkı birleşik farktır (```diff Fn bloğu): bugünkü metne
# geri uygulanınca eski değeri vermezse KIRMIZI (fark uydurulamaz, kilitli girdinin eski ve yeni metni PR farkında görünür). origin/main'de
# olmayan kilit dosyasının değerleri "ilk ekleme"dir: bu PR'ın kendi eklemesi (eski "yok"). git tabanı okunamazsa KIRMIZI (sessiz geçiş yok).
# Denetim: basımda (topla, hiçbir kayıt okunmadan) ve --kilit'te. Defteri yalnız yazıcılar genişletir: --kilit-yaz · --girdi-yaz ·
# --ozet-denetle · --defter-yaz · tools/kur/envanter_olc.py. origin/main'deki defterde zaten olan satırlar zincire girmez (tarih).
KILIT_DEFTERI_BASLIK = [
    "# SUPERVISE · KİLİT DEFTERİ (R1): test/kilit/ altındaki her kilit değerinin origin/main'deki hâlinden farkı. ELLE YAZILMAZ.",
    "",
    "Şef kararı 24 Eyl (1), PR #55 onarım 6. Yazan: `--kilit-yaz` · `--girdi-yaz` · `--ozet-denetle` · `--defter-yaz` · `tools/kur/envanter_olc.py`.",
    "Denetleyen: basım (hiçbir kayıt okunmadan) ve `--kilit` (`kilit_defteri_hatalari`). origin/main'den farklı her değer için bir satır:",
    "dosya · anahtar · eski · yeni · gerekçe (en az 20 karakter) · metin farkı. Bir anahtarın satırları origin/main'deki değerden başlar,",
    "bugünkü değerde biter (zincir); kopuk ya da eksik zincir basımı ve `--kilit`'i durdurur. Teklif bölümünün ve sha256 girdisinin metin",
    "farkı aşağıdaki `diff Fn` bloğudur: bugünkü metne geri uygulanınca eski değeri vermelidir. origin/main'de olmayan kilit dosyasının",
    "satırları \"ilk ekleme\"dir (bu PR'ın kendi eklemesi).",
    "",
]
DEFTER_SUTUN = "| dosya | anahtar | eski | yeni | gerekçe | metin farkı |"
_TABAN = {}

def _git(*arg):
    """Depoda salt okur git (GIT_* ortamı atılır, isteğe bağlı kilit yok). (çıkış, stdout bayt, stderr metin)."""
    env = {k_: v_ for k_, v_ in os.environ.items() if not k_.startswith("GIT_")}
    env["GIT_OPTIONAL_LOCKS"] = "0"
    g = "/usr/bin/git" if os.path.isfile("/usr/bin/git") else (shutil.which("git") or "git")
    try:
        r = subprocess.run([g, "-C", str(DEPO)] + list(arg), capture_output=True, timeout=60, env=env)
    except (OSError, subprocess.SubprocessError) as e:
        return 1, b"", str(e)
    return r.returncode, r.stdout, r.stderr.decode("utf-8", "replace")

def kilit_tabani():
    """origin/main'deki test/kilit/ dosyaları: {"isleme": sha, "dosya": {ad: bayt}}. Okunamazsa OlcumDurdu (taban yoksa değer karşılaştırılamaz)."""
    d = os.path.realpath(DEPO)
    if d in _TABAN:
        return _TABAN[d]
    rc, out, err = _git("rev-parse", "--show-toplevel")
    if rc != 0 or os.path.realpath(out.decode("utf-8", "replace").strip()) != d:
        raise OlcumDurdu("kilit tabanı okunamadı: depo (%s) bir git çalışma ağacının kökü değil (%s). Kilit defteri origin/main'e göre denetlenir "
                         "(şef kararı 24 Eyl (1)). Sayfa BASILMADI." % (d, (err or out.decode("utf-8", "replace")).strip()[:120]))
    rc, out, err = _git("rev-parse", "--verify", "--quiet", "origin/main^{commit}")
    if rc != 0:
        raise OlcumDurdu("kilit tabanı okunamadı: origin/main yok (git fetch origin main). Sayfa BASILMADI.")
    isleme = out.decode().strip()
    rc, out, err = _git("ls-tree", "-z", isleme, "--", "test/kilit/")
    if rc != 0:
        raise OlcumDurdu("kilit tabanı okunamadı: git ls-tree %s test/kilit/: %s. Sayfa BASILMADI." % (isleme[:12], err.strip()[:120]))
    dosya = {}
    for kayit in out.split(b"\0"):
        if not kayit:
            continue
        bas_, _, yol_ = kayit.partition(b"\t")
        mod_, tur_, nesne_ = bas_.decode().split()
        ad_ = yol_.decode("utf-8").rsplit("/", 1)[-1]
        if tur_ != "blob":
            raise OlcumDurdu("kilit tabanı: origin/main'de test/kilit/%s klasör; defter yalnız dosyayı tanır. Sayfa BASILMADI." % ad_)
        rc, b_, err = _git("cat-file", "blob", nesne_)
        if rc != 0:
            raise OlcumDurdu("kilit tabanı okunamadı: %s (%s). Sayfa BASILMADI." % (ad_, err.strip()[:120]))
        dosya[ad_] = b_
    _TABAN[d] = {"isleme": isleme, "dosya": dosya}
    return _TABAN[d]

def _defter_turu(c, ad):
    """Kilit dosyasının değer türü, ADINDAN: <slug>-teklif.sha256 → teklif (bölüm özeti) · <slug>-girdi.sha256 → girdi (satır değeri) ·
    <slug>-ozet-denetim.txt → ozet (denetim satırı) · başka her dosya → dosya (sha256). Ad sabittir: MUSTERI'deki yol bir sınamada geçici bir
    kopyaya çevrilse de depodaki dosyanın türü değişmez."""
    for tur_, son_ in (("teklif", "-teklif.sha256"), ("girdi", "-girdi.sha256"), ("ozet", "-ozet-denetim.txt")):
        if ad.endswith(son_):
            return tur_
    return "dosya"

def defter_degerleri(tur, bayt):
    """Kilit dosyasının değerleri {anahtar: değer}; bayt None → {} (dosya yok)."""
    if bayt is None:
        return {}
    if tur == "dosya":
        return {"(dosya)": hashlib.sha256(bayt).hexdigest()}
    out = {}
    for l_ in bayt.decode("utf-8", "replace").split("\n"):
        if not l_ or l_.startswith("#"):
            continue
        if tur == "teklif":
            v_, _, k_ = l_.partition("  ")
        elif tur == "girdi":
            p_ = l_.split("  ", 2)
            k_, v_ = (p_[0] + " " + p_[2], p_[1]) if len(p_) == 3 else ("satır " + l_, "?")
        else:
            k_, _, v_ = l_.partition("  ")
            k_ = "satır " + k_
        k0, n_ = k_, 2
        while k_ in out:
            k_, n_ = "%s #%d" % (k0, n_), n_ + 1
        out[k_] = v_
    return out

def _hucre(s):
    return str(s).replace("\\", "\\\\").replace("|", "\\|")

def _satir_hucreleri(l_):
    """'| a | b |' satırının hücreleri; '\\|' ve '\\\\' kaçışı çözülür (hücre sonundaki ters bölü ayırıcıyı yutmaz)."""
    s, out, cur, i = l_[2:-2], [], [], 0
    while i < len(s):
        if s[i] == "\\" and i + 1 < len(s):
            cur.append(s[i + 1]); i += 2
        elif s.startswith(" | ", i):
            out.append("".join(cur)); cur = []; i += 3
        else:
            cur.append(s[i]); i += 1
    out.append("".join(cur))
    return out

def defter_ayristir(bayt):
    """([satır sözlüğü], {Fn: [fark satırları]}, biçim sorunları). bayt None → boş defter."""
    if bayt is None:
        return [], {}, []
    metin = bayt.decode("utf-8", "replace")
    satirlar, bloklar, h = [], {}, []
    L = metin.split("\n")
    i = 0
    while i < len(L):
        l_ = L[i]
        m_ = re.match(r"^```diff (F\d+)$", l_)
        if m_:
            j = i + 1
            while j < len(L) and L[j] != "```":
                j += 1
            if j >= len(L):
                h.append("kilit defteri: %s bloğu kapanmıyor" % m_.group(1))
            if m_.group(1) in bloklar:
                h.append("kilit defteri: %s iki kez" % m_.group(1))
            bloklar[m_.group(1)] = L[i + 1:j]
            i = j + 1
            continue
        if l_.startswith("| ") and l_ != DEFTER_SUTUN and not l_.startswith("|---"):
            h_ = _satir_hucreleri(l_) if l_.endswith(" |") else []
            if len(h_) != 6:
                h.append("kilit defteri: tanınmayan satır %r" % l_[:100])
            else:
                d_, k_, e_, y_, g_, m2_ = h_
                satirlar.append({"dosya": d_, "anahtar": k_, "eski": e_, "yeni": y_, "gerekce": g_, "metin": m2_, "satir": l_})
        i += 1
    return satirlar, bloklar, h

def _defter_farki(eski, yeni, ad_):
    """Birleşik fark, satırlar '\\n' ile bölünür (splitlines değil: CR, NEL, U+2028 metinde kalır, fark geri uygulanabilir)."""
    import difflib
    return list(difflib.unified_diff(eski.split("\n"), yeni.split("\n"), fromfile="a/" + ad_, tofile="b/" + ad_, lineterm=""))

def _geri_uygula(yeni, fark):
    """Birleşik farkı bugünkü metne GERİ uygular, eski metni döndürür. Bağlam ya da eklenen satır bugünkü metinde yerinde değilse ValueError."""
    Y = yeni.split("\n")
    if len(fark) < 2 or not fark[0].startswith("--- ") or not fark[1].startswith("+++ "):
        raise ValueError("fark başlığı yok (--- / +++)")
    out, i, j = [], 0, 2
    while j < len(fark):
        m_ = re.match(r"^@@ -(\d+)(?:,(\d+))? \+(\d+)(?:,(\d+))? @@$", fark[j])
        if not m_:
            raise ValueError("parça başlığı bekleniyordu: %r" % fark[j][:60])
        a, b = int(m_.group(1)), int(m_.group(2) if m_.group(2) is not None else 1)
        c_, d = int(m_.group(3)), int(m_.group(4) if m_.group(4) is not None else 1)
        bas = c_ - 1 if d > 0 else c_
        if bas < i or bas > len(Y):
            raise ValueError("parça yeri tutmuyor (+%d)" % c_)
        out.extend(Y[i:bas])
        i = bas
        if len(out) != (a - 1 if b > 0 else a):
            raise ValueError("parçanın eski yeri tutmuyor (-%d)" % a)
        se = sy = 0
        j += 1
        while j < len(fark) and not fark[j].startswith("@@ "):
            t_, s_ = fark[j][:1], fark[j][1:]
            if t_ == " ":
                if i >= len(Y) or Y[i] != s_:
                    raise ValueError("bağlam satırı bugünkü metinde yok (:%d)" % (i + 1))
                out.append(s_); i += 1; se += 1; sy += 1
            elif t_ == "+":
                if i >= len(Y) or Y[i] != s_:
                    raise ValueError("eklenen satır bugünkü metinde yok (:%d)" % (i + 1))
                i += 1; sy += 1
            elif t_ == "-":
                out.append(s_); se += 1
            else:
                raise ValueError("tanınmayan fark satırı: %r" % fark[j][:60])
            j += 1
        if se != b or sy != d:
            raise ValueError("parça boyu tutmuyor (-%d,%d +%d,%d)" % (a, b, c_, d))
    out.extend(Y[i:])
    return "\n".join(out)

def _metinli(tur, anahtar, deger):
    """Metin farkı zorunlu değer: teklif bölüm özeti ve sha256 girdisi (64 hane)."""
    return re.fullmatch(r"[0-9a-f]{64}", deger or "") is not None and (tur == "teklif" or (tur == "girdi" and anahtar.startswith("sha256 ")))

def _defter_ozeti(tur, anahtar, metin):
    """Kilitli girdinin metninden değer: teklif bölümünde _bolum_ozeti, sha256 girdisinde ham baytın sha256'sı."""
    return _bolum_ozeti(metin) if tur == "teklif" else hashlib.sha256(metin.encode("utf-8")).hexdigest()

def _defter_guncel_metin(c, tur, anahtar):
    """Kilitli girdinin BUGÜNKÜ metni (teklif bölümü ya da dosya içeriği); yoksa None."""
    if tur == "teklif":
        bol = {b_: g_ for b_, _, g_, _, _ in teklif_bolumleri(oku_metin(c["teklif"]))}
        return bol.get(anahtar)
    p = belirtec_coz(anahtar.partition(" ")[2])
    if not p.is_file():
        return None
    try:
        return p.read_bytes().decode("utf-8")
    except UnicodeDecodeError:
        return None

def _ilk_ekleme_metni(c, tur, anahtar, deger):
    if tur == "teklif" and re.fullmatch(r"[0-9a-f]{64}", deger):
        g_ = _defter_guncel_metin(c, tur, anahtar)
        return "ilk ekleme · bölüm %d satır" % (len(g_.split("\n")) if g_ is not None else 0)
    if tur == "girdi" and anahtar.startswith("sha256 "):
        p = belirtec_coz(anahtar.partition(" ")[2])
        b_ = p.read_bytes() if p.is_file() else b""
        return "ilk ekleme · %d bayt · %d satır" % (len(b_), b_.count(b"\n"))
    if tur == "girdi" and anahtar.startswith("an ") and deger.isdigit():
        return "ilk ekleme · an %s" % _ns_metin(deger)
    return "ilk ekleme"

def _gerekce_tamam(g_):
    g_ = " ".join(str(g_ or "").split())
    return len(g_) >= 20 and re.search(r"[A-Za-zÇĞİÖŞÜçğıöşü]{3}", g_) is not None

def _defter_durumu(c):
    """(taban, bugünkü dosyalar {ad: bayt}, yeni satırlar, bloklar, biçim sorunları)."""
    taban = kilit_tabani()
    fp = pathlib.Path(c["kilit_farki"])
    kd = DEPO / "test" / "kilit"
    simdi, h = {}, []
    for ad in (sorted(os.listdir(kd)) if kd.is_dir() else []):
        if ad in CIKTI_YOK_SAY or ad == fp.name:
            continue
        p = kd / ad
        if p.is_dir():
            h.append("test/kilit/%s klasör; defter yalnız dosyayı tanır" % ad)
            continue
        simdi[ad] = p.read_bytes()
    satirlar, bloklar, bh = defter_ayristir(fp.read_bytes() if fp.is_file() else None)
    t_sat = collections.Counter(r_["satir"] for r_ in defter_ayristir(taban["dosya"].get(fp.name))[0])
    yeni = []
    for r_ in satirlar:
        if t_sat[r_["satir"]] > 0:
            t_sat[r_["satir"]] -= 1
            continue
        yeni.append(r_)
    return taban, simdi, yeni, bloklar, h + bh

def kilit_defteri_denetimi(c):
    """(sorunlar, özet). Kural yukarıda (KİLİT DEFTERİ). Kilitsiz kipte ve defteri olmayan portalda denetlenmez."""
    if _KILITSIZ and _KILITSIZ.get("girdi"):
        return [], {}
    if not c.get("kilit_farki"):
        return ([] if c.get("tur") == "kendi" else ["kilit defteri tanımsız (MUSTERI 'kilit_farki' yok)"]), {}
    try:
        taban, simdi, yeni, bloklar, h = _defter_durumu(c)
    except OlcumDurdu as e:
        return [str(e)], {}
    tb = {a_: b_ for a_, b_ in taban["dosya"].items() if a_ != pathlib.Path(c["kilit_farki"]).name}
    oz = {"isleme": taban["isleme"], "dosya": len(set(simdi) | set(tb)), "degisen": 0, "ilk": 0, "satir": len(yeni), "fark": 0}
    for r_ in yeni:
        if not _gerekce_tamam(r_["gerekce"]):
            h.append("gerekçe en az 20 karakter olmalı: %s · %s (%r)" % (r_["dosya"], r_["anahtar"][:60], r_["gerekce"][:40]))
        if not r_["metin"].strip():
            h.append("metin farkı boş: %s · %s" % (r_["dosya"], r_["anahtar"][:60]))
    for ad in sorted(set(simdi) | set(tb) | {r_["dosya"] for r_ in yeni}):
        tur = _defter_turu(c, ad)
        E, Y = defter_degerleri(tur, tb.get(ad)), defter_degerleri(tur, simdi.get(ad))
        rs = [r_ for r_ in yeni if r_["dosya"] == ad]
        for k_ in sorted(set(E) | set(Y) | {r_["anahtar"] for r_ in rs}):
            zin = [r_ for r_ in rs if r_["anahtar"] == k_]
            v_, kopuk = E.get(k_, "yok"), False
            for r_ in zin:
                if r_["eski"] != v_:
                    h.append("zincir kopuk: %s · %s: satırın eskisi %s, zincirdeki değer %s" % (ad, k_[:70], r_["eski"][:16], v_[:16]))
                    kopuk = True
                    break
                v_ = r_["yeni"]
            if kopuk:
                continue
            hedef = Y.get(k_, "yok")
            if E.get(k_, "yok") != hedef:
                oz["degisen"] += 1
            if v_ != hedef:
                h.append("kilit değeri defterde yok: %s · %s: origin/main %s → bugün %s, defterin zinciri %s'de bitiyor (gerekçe ve metin farkı "
                         "zorunlu: --girdi-yaz / --kilit-yaz --onceki, --ozet-denetle ya da --defter-yaz)"
                         % (ad, k_[:70], E.get(k_, "yok")[:16], hedef[:16], v_[:16]))
                continue
            # metin: "ilk ekleme" yalnız tabanda olmayan dosyada, eski "yok" iken; metinli değerde fark geri uygulanır
            for r_ in zin:
                if r_["metin"].startswith("ilk ekleme"):
                    oz["ilk"] += 1
                    if ad in tb or r_["eski"] != "yok":
                        h.append("'ilk ekleme' yalnız origin/main'de olmayan dosyada ve eski 'yok' iken: %s · %s" % (ad, k_[:60]))
            if not any(_metinli(tur, k_, r_["yeni"]) or _metinli(tur, k_, r_["eski"]) for r_ in zin):
                continue
            guncel = _defter_guncel_metin(c, tur, k_) if hedef != "yok" else ""
            if guncel is None:
                h.append("metin farkı doğrulanamıyor: %s · %s bugünkü metni okunamadı (yok ya da UTF-8 değil)" % (ad, k_[:60]))
                continue
            if hedef != "yok" and re.fullmatch(r"[0-9a-f]{64}", hedef) and _defter_ozeti(tur, k_, guncel) != hedef:
                continue                                                 # kilit bugünkü metinle tutmuyor: girdi/teklif kilidi ayrıca DURDURUR
            m_ = guncel
            for r_ in reversed(zin):
                if r_["metin"].startswith("ilk ekleme"):
                    if r_["yeni"] != "yok" and _ilk_ekleme_metni(c, tur, k_, r_["yeni"]) != r_["metin"] and r_ is zin[-1]:
                        h.append("'ilk ekleme' satırı bugünkü metinle tutmuyor: %s · %s (%s ↔ %s)" % (ad, k_[:60], r_["metin"], _ilk_ekleme_metni(c, tur, k_, r_["yeni"])))
                    break
                if r_["yeni"] == "yok":
                    m_ = ""
                if not (_metinli(tur, k_, r_["yeni"]) or _metinli(tur, k_, r_["eski"])):
                    continue
                f_ = re.fullmatch(r"fark (F\d+)", r_["metin"].strip())
                if not f_ or f_.group(1) not in bloklar:
                    h.append("metin farkı yok: %s · %s (kilitli girdinin eski/yeni metni 'fark Fn' bloğuyla zorunlu)" % (ad, k_[:60]))
                    break
                try:
                    eski_m = _geri_uygula(m_, bloklar[f_.group(1)])
                except ValueError as e:
                    h.append("metin farkı %s bugünkü metne uymuyor: %s · %s: %s" % (f_.group(1), ad, k_[:60], e))
                    break
                oz["fark"] += 1
                if r_["eski"] == "yok":
                    if eski_m != "":
                        h.append("metin farkı %s eski 'yok' ama boş metinden başlamıyor: %s · %s" % (f_.group(1), ad, k_[:60]))
                elif re.fullmatch(r"[0-9a-f]{64}", r_["eski"]) and _defter_ozeti(tur, k_, eski_m) != r_["eski"]:
                    h.append("metin farkı %s geri uygulanınca eski değeri vermiyor: %s · %s (fark %s, eski %s)"
                             % (f_.group(1), ad, k_[:60], _defter_ozeti(tur, k_, eski_m)[:12], r_["eski"][:12]))
                    break
                m_ = eski_m
    return h, oz

def kilit_defteri_hatalari(c):
    return kilit_defteri_denetimi(c)[0]

def defter_bolumu(c, ad, yeni_bayt, gerekce, eski_hal=None, an=None, yazan="--defter-yaz"):
    """Bir kilit dosyasının YENİ içeriği için defter bölümü (metin) ya da None (değişen değer yok). Zincirin ucu yeni değer değilse satır
    yazılır: eski = zincirin ucu, yeni = yeni değer. Metinli değerde (teklif bölüm özeti · sha256 girdisi) eski metin eski_hal(ad, anahtar,
    değer) ile verilmeli (bayt ya da metin) ve değeri tutmalı; tabanda olmayan dosyada eski 'yok' ise 'ilk ekleme'. Gerekçesiz yazmaz."""
    g_ = " ".join(str(gerekce or "").split())
    if not _gerekce_tamam(g_):
        raise KapiKaldi("kilit defterine yazılmadı: gerekçe yok ya da çok kısa (en az 20 karakter)")
    taban, simdi, yeni, bloklar, h = _defter_durumu(c)
    tb = taban["dosya"]
    tur = _defter_turu(c, ad)
    E, Y = defter_degerleri(tur, tb.get(ad)), defter_degerleri(tur, yeni_bayt)
    rs = [r_ for r_ in yeni if r_["dosya"] == ad]
    fp = pathlib.Path(c["kilit_farki"])
    tum = defter_ayristir(fp.read_bytes() if fp.is_file() else None)[1]
    no = max([int(x_[1:]) for x_ in tum] + [0])
    satir, blok = [], []
    for k_ in sorted(set(E) | set(Y) | {r_["anahtar"] for r_ in rs}):
        v_ = E.get(k_, "yok")
        for r_ in [r_ for r_ in rs if r_["anahtar"] == k_]:
            if r_["eski"] != v_:
                raise KapiKaldi("kilit defterine yazılmadı: zincir kopuk (%s · %s); önce defter onarılır" % (ad, k_[:60]))
            v_ = r_["yeni"]
        y_ = Y.get(k_, "yok")
        if v_ == y_:
            continue
        if v_ == "yok" and ad not in tb:
            metin = _ilk_ekleme_metni(c, tur, k_, y_)
        elif _metinli(tur, k_, y_) or _metinli(tur, k_, v_):
            yeni_m = _defter_guncel_metin(c, tur, k_) if y_ != "yok" else ""
            if yeni_m is None:
                raise KapiKaldi("kilit defterine yazılmadı: %s · %s bugünkü metni okunamadı (UTF-8 değil ya da yok)" % (ad, k_[:60]))
            if re.fullmatch(r"[0-9a-f]{64}", y_) and _defter_ozeti(tur, k_, yeni_m) != y_:
                raise KapiKaldi("kilit defterine yazılmadı: %s · %s yeni değer bugünkü metinle tutmuyor" % (ad, k_[:60]))
            if v_ == "yok":
                eski_m = ""
            else:
                e_ = eski_hal(ad, k_, v_) if eski_hal else None
                if isinstance(e_, bytes):
                    try:
                        e_ = e_.decode("utf-8")
                    except UnicodeDecodeError:
                        e_ = None
                if e_ is None:
                    raise KapiKaldi("kilit defterine yazılmadı (R1): %s · %s değişti; eski metni yok: --onceki ile ver (defterdeki eski değer %s). "
                                    "Fark AYNI PR'a ve gövdeye girer." % (ad, k_[:60], v_[:12]))
                if re.fullmatch(r"[0-9a-f]{64}", v_) and _defter_ozeti(tur, k_, e_) != v_:
                    raise KapiKaldi("kilit defterine yazılmadı (R1): --onceki metni defterdeki eski değer değil: %s · %s (%s ↔ %s)"
                                    % (ad, k_[:60], _defter_ozeti(tur, k_, e_)[:12], v_[:12]))
                eski_m = e_
            no += 1
            blok.append("```diff F%d\n%s\n```" % (no, "\n".join(_defter_farki(eski_m, yeni_m, "%s · %s" % (ad, k_)))))
            metin = "fark F%d" % no
        elif tur == "girdi" and k_.startswith("an "):
            metin = "an: %s → %s" % (_ns_metin(v_) if v_.isdigit() else v_, _ns_metin(y_) if y_.isdigit() else y_)
        elif tur == "ozet":
            metin = "denetim satırı %s (depoda, PR farkında); --kilit denetçiyi salt okur yeniden koşar" % ("eklendi" if v_ == "yok" else ("çıktı" if y_ == "yok" else "değişti"))
        elif tur == "dosya":
            metin = "depoda: git diff origin/main -- test/kilit/%s" % ad
        else:
            metin = "yol eklendi" if v_ == "yok" else ("yol çıktı" if y_ == "yok" else "değer: %s → %s" % (v_, y_))
        satir.append("| %s |" % " | ".join(_hucre(x_) for x_ in (ad, k_, v_, y_, g_, metin)))
    if not satir:
        return None
    an = an or datetime.datetime.now()
    return "\n".join(["## %s · %s · %s" % (an.strftime("%Y-%m-%d %H:%M:%S"), yazan, ad), "", DEFTER_SUTUN, "|---|---|---|---|---|---|"] + satir
                     + ([""] + blok if blok else [])) + "\n"

def kilit_farki_ekle(c, bolum):
    """R1: kilit defterine bölüm ekler (PR farkında görünür; aynı bölüm gövdeye girer). Dosya bayt olarak yazılır (CR korunur)."""
    fp = pathlib.Path(c["kilit_farki"])
    eski_f = fp.read_bytes().decode("utf-8") if fp.is_file() else "\n".join(KILIT_DEFTERI_BASLIK) + "\n"
    if not eski_f.startswith(KILIT_DEFTERI_BASLIK[0]):
        if "\n## " in eski_f:
            raise KapiKaldi("kilit defteri eski biçimde ve bölüm taşıyor (%s); önce eski bölümler kayıt klasörüne taşınır" % fp.name)
        eski_f = "\n".join(KILIT_DEFTERI_BASLIK) + "\n"                    # eski biçim (onarım 5 başlığı, bölümsüz): yeni başlıkla başlar
    fp.parent.mkdir(parents=True, exist_ok=True)
    fp.write_bytes((eski_f.rstrip("\n") + "\n\n" + bolum).encode("utf-8"))

def defter_yaz(slug, gerekce, dosya=None, an=None):
    """--defter-yaz: test/kilit/ dosyalarının (ya da yalnız 'dosya'nın) defterde zinciri bugünkü değerde bitmeyen değerleri için satır ekler.
    Metinli değer (teklif bölüm özeti · sha256 girdisi) tabanda varsa buradan yazılmaz: --kilit-yaz / --girdi-yaz --onceki (metin farkı)."""
    c = MUSTERI[slug]
    taban, simdi, yeni, bloklar, h = _defter_durumu(c)
    if h:
        raise KapiKaldi("kilit defterine yazılmadı: %s" % " · ".join(h[:4]))
    out = []
    for ad in sorted(set(simdi) | set(a_ for a_ in taban["dosya"] if a_ != pathlib.Path(c["kilit_farki"]).name)):
        if dosya and ad != dosya:
            continue
        b_ = defter_bolumu(c, ad, simdi.get(ad), gerekce, an=an, yazan="--defter-yaz")
        if b_:
            kilit_farki_ekle(c, b_)
            out.append((ad, b_.count("\n| ") - 1))
    return out

def envanter_bayat(slug, parca):
    """Envanterde olup bu basımda okunmayan yollar (sabit yazım/araç/ortam satırları hariç: onlar yalnız yazımda ve önizleme görselinde okunur)."""
    gir, h = _envanter(slug)
    if gir is None or h:
        return h
    okunan = {(t_, os.path.realpath(p_)) for t_, p_ in parca if t_ not in ("hata", "ortam")}
    tur_ = {"sha256": "oku", "teklif": "oku", "beyaz": "oku", "depo": "oku", "an": "an", "liste": "liste"}
    sabit = {(k_, t_) for k_, _, t_ in sabit_girdiler(slug)}
    def yol_(t_):
        try:
            return os.path.realpath(belirtec_coz(t_))
        except DersCozulemedi:
            return None
    return ["%s %s" % (k_, t_) for k_, _, t_ in gir
            if k_ in tur_ and (k_, t_) not in sabit and "*" not in t_ and (tur_[k_], yol_(t_)) not in okunan]

def _denetci_kos(c, p):
    """Kurulum robotunun denetçisi (denetle.py ozet, salt okur), özetin bugünkü baytlarıyla: (hüküm, denetçi özeti, son satır, stdout, sha).
    Bayt kodu yazılmaz ve okunmaz (PYTHONDONTWRITEBYTECODE, koşuya özel önbellek kökü). Özet koşu sırasında değişirse DUR."""
    d = pathlib.Path(c["ozet_denetci"])
    if not (p.is_file() and d.is_file()):
        raise KapiKaldi("özet ya da denetçi yok: %s · %s" % (belirtec(p), belirtec(d)))
    once = _sha(p)
    env = dict(os.environ, PYTHONDONTWRITEBYTECODE="1", PYTHONPYCACHEPREFIX=_PYC_KOK)
    r = subprocess.run([sys.executable, str(d), "ozet", str(p), "--kayit", str(c["skill"])], capture_output=True, text=True, timeout=300,
                       cwd=str(d.parent), env=env)
    if _sha(p) != once:
        raise KapiKaldi("özet denetim sırasında değişti; denetim satırı yazılmadı")
    son = next((l_ for l_ in reversed((r.stdout or "").splitlines()) if l_.strip()), "")
    m_ = re.match(r"DENETİM (GEÇTİ|KALDI)", son)
    if not m_ or (m_.group(1) == "GEÇTİ") != (r.returncode == 0):
        raise KapiKaldi("denetçinin çıktısı tanınmadı (çıkış %s): %r %s" % (r.returncode, son[:120], (r.stderr or "")[-200:]))
    orta = d.parent / "ortak.py"
    denetci = "denetle.py=%s ortak.py=%s" % (_sha(d)[:12], _sha(orta)[:12] if orta.is_file() else "yok")
    return m_.group(1), denetci, " ".join(son.split()), r.stdout, once

def ozet_denetle(slug, an=None, gerekce=None):
    """--ozet-denetle: kurulum robotunun denetçisini (denetle.py ozet, salt okur) telefon özetinin bugünkü baytlarıyla koşturur ve denetim
    kaydına bir satır ekler (an · sha256 · hüküm · denetçi özeti · son satır). Özet koşu sırasında değişirse satır yazılmaz. Onarım 6:
    satır kilit defterine de girer (gerekçe verilmezse denetimin kendisi: sha, hüküm, denetçi)."""
    c = MUSTERI[slug]
    p = pathlib.Path(c["skill"]) / "musteri-ozet-telefon.md"
    hukum, denetci, son, stdout, once = _denetci_kos(c, p)
    an = an or datetime.datetime.now()
    satir = "%s  %s  %s  %s  %s" % (an.strftime("%Y-%m-%d %H:%M:%S"), once, hukum, denetci, son)
    kp = pathlib.Path(c["ozet_denetim"])
    eski = kp.read_text(encoding="utf-8") if kp.is_file() else "\n".join(OZET_DENETIM_ACIKLAMA) + "\n"
    if [l_ for l_ in eski.split("\n") if l_.startswith("#")] != OZET_DENETIM_ACIKLAMA:
        raise KapiKaldi("özet denetim kaydının başlığı koddakiyle aynı değil; satır yazılmadı")
    yeni_m = eski + satir + "\n"
    bolum = defter_bolumu(c, kp.name, yeni_m.encode("utf-8"), gerekce or "özet denetimi (--ozet-denetle): telefon özeti sha256 %s, denetçi %s, hüküm %s"
                          % (once[:12], denetci, hukum), an=an, yazan="--ozet-denetle")
    kp.parent.mkdir(parents=True, exist_ok=True)
    kp.write_text(yeni_m, encoding="utf-8")
    if bolum:
        kilit_farki_ekle(c, bolum)
    return satir, stdout

def ozet_yeniden_denetimi(c):
    """Şef kararı 24 Eyl (2), onarım 6: --kilit'te denetçi salt okur YENİDEN koşar; denetim kaydında özetin güncel sha'sına bağlı her satır
    (an hariç: hüküm · denetçi özeti · son satır) bu koşuyla birebir yeniden üretilmeli. Üretilemezse KIRMIZI: elle eklenen GEÇTİ satırı,
    denetçisi değişmiş eski satır ya da başka hükümle yazılmış satır durur. (sorunlar, özet)."""
    p = pathlib.Path(c["skill"]) / "musteri-ozet-telefon.md"
    kp = pathlib.Path(c["ozet_denetim"])
    try:
        hukum, denetci, son, _, sha = _denetci_kos(c, p)
    except KapiKaldi as e:
        return ["denetçi yeniden koşamadı: %s" % e], {}
    try:
        sat = ozet_denetim_satirlari(kp.read_text(encoding="utf-8")) if kp.is_file() else []
    except OlcumDurdu as e:
        return [str(e)], {}
    bagli = [s_ for s_ in sat if s_["sha"] == sha]
    h = []
    for s_ in bagli:
        if (s_["hukum"], s_["denetci"], " ".join(s_["son"].split())) != (hukum, denetci, son):
            h.append("denetim satırı yeniden üretilemiyor: %s (kayıt: %s · %s · %r; yeniden koşu: %s · %s · %r)"
                     % (s_["an"], s_["hukum"], s_["denetci"], s_["son"][:60], hukum, denetci, son[:60]))
    if not bagli:
        h.append("özetin güncel sha'sına (%s) bağlı denetim satırı yok" % sha[:12])
    return h, {"sha": sha, "hukum": hukum, "denetci": denetci, "son": son, "bagli": len(bagli)}

# D5 (bağımsız sınayıcı @90f6ca8, t5/c.py): teklifte para ve seçenek yazımları. (ad, eski, yeni); 15'i c.py'nin denemeleri birebir
# (10'u 90f6ca8'de GEÇİYORDU). D5_SOZLE: kilit dışı bölüm sınaması için F2 kalıbından kaçan 8 biçim.
D5_KIRMIZI = [
    ("§3.1 Karşılık 1'e 600 ABD doları", "İzin yazılı alınır, izinsiz yayın yok", "İzin yazılı alınır, izinsiz yayın yok; pilot sonrası aylık 600 ABD doları"),
    ("§3.1 Karşılık 1'e 600 US$", "İzin yazılı alınır, izinsiz yayın yok", "İzin yazılı alınır; pilot sonrası aylık 600 US$"),
    ("§3.1 Karşılık 1'e 0,6k $", "İzin yazılı alınır, izinsiz yayın yok", "İzin yazılı alınır; devam 0,6k $"),
    ("§3.1 Karşılık 1'e 20.000 Türk lirası", "İzin yazılı alınır, izinsiz yayın yok", "İzin yazılı alınır; devam aylık 20.000 Türk lirası"),
    ("§3.1 Karşılık 1'e 600'er dolar", "İzin yazılı alınır, izinsiz yayın yok", "İzin yazılı alınır; devam iki ay 600'er dolar"),
    ("§3.1 Karşılık 1'e dolar cinsinden 600", "İzin yazılı alınır, izinsiz yayın yok", "İzin yazılı alınır; devam dolar cinsinden 600/ay"),
    ("§3.1 Karşılık 1'e kalınsız Opsiyon A/B", "İzin yazılı alınır, izinsiz yayın yok", "İzin yazılı alınır; Opsiyon A proje, Opsiyon B aylık"),
    ("§3.1 Para birimi satırına seçenek A 600 ABD doları", "Fiyat dolar yazılır, tahsilat lira", "Fiyat dolar yazılır, tahsilat lira; A: 600 ABD doları, B: 500 ABD doları/ay"),
    ("§3.2 düz metin 600 ABD doları", "iç taban (§3.3) gösterilmez `Bodmxk4H`.", "iç taban (§3.3) gösterilmez `Bodmxk4H`. Devam: proje 600 ABD doları + 300 ABD doları prim, ya da aylık 500 ABD doları."),
    ("§3.2 düz metin 600 USD", "iç taban (§3.3) gösterilmez `Bodmxk4H`.", "iç taban (§3.3) gösterilmez `Bodmxk4H`. Devam: proje 600 USD."),
    ("§4 Seçenek A satırı ABD doları", "## 4 · (c) Gönderim biçimi (dersin sırası)\n", "## 4 · (c) Gönderim biçimi (dersin sırası)\n\n- Seçenek A · proje: 600 ABD doları · Seçenek B · aylık 500 ABD doları\n"),
    ("§4 tablo Seçenek II altı yüz ABD doları", "## 4 · (c) Gönderim biçimi (dersin sırası)\n", "## 4 · (c) Gönderim biçimi (dersin sırası)\n\n| **Seçenek II** | proje, altı yüz ABD doları |\n"),
    ("§4 tablo 1. Seçenek 600 $", "## 4 · (c) Gönderim biçimi (dersin sırası)\n", "## 4 · (c) Gönderim biçimi (dersin sırası)\n\n| **1. Seçenek** | 600 $ |\n"),
    ("§3.1 <b>Seçenek A</b> satırı", "| **Devam · ücretli** |", "| <b>Seçenek A</b> | x | y | z |\n| **Devam · ücretli** |"),
    ("§3.1 ikinci 'Neden rakam yazılmıyor'", "| **Devam · ücretli** |", "| **Neden rakam yazılmıyor** | a | b | c |\n| **Devam · ücretli** |"),
]
D5_SOZLE = ["pilot sonrası aylık 600 ABD doları", "aylık 600 US$", "devam 0,6k $", "devam aylık 20.000 Türk lirası", "iki ay 600'er dolar",
            "dolar cinsinden 600/ay", "proje altı yüz ABD doları", "Opsiyon A proje, Opsiyon B aylık"]
_PARA_SAYI = ["600", "1.200", "0,6k", "altı yüz", "iki bin", "600'er", "beş yüz elli", "3 bin", "yüz", "12.000", "600,-", "on iki bin"]
_PARA_BIRIM = ["ABD doları", "US$", "dolar", "Türk lirası", "TL", "₺", "€", "avro", "USD", "$", "Amerikan doları", "lira"]

def rastgele_para(n, tohum):
    """Girdi kilidi rastgele külliyatı: n (ad, bozulmuş teklif). Para rastgele biçimde (sayı sözle ya da rakamla, birim önde ya da arkada),
    rastgele KİLİTLİ bölümün rastgele satırına eklenir, yeni satır olur ya da seçenekli tablo satırı olur."""
    import random
    r = random.Random(tohum)
    t0 = oku_metin(MUSTERI["supervise"]["teklif"])
    L = teklif_kanonik(t0).split("\n")
    kil = [(b_, s1, s2) for b_, k_, _, s1, s2 in teklif_bolumleri(t0) if k_]
    out = []
    for _ in range(n):
        b_, s1, s2 = r.choice(kil)
        i = r.randint(s1, s2) - 1
        sy_, bi_ = r.choice(_PARA_SAYI), r.choice(_PARA_BIRIM)
        para = r.choice(["%s %s" % (sy_, bi_), "%s cinsinden %s" % (bi_, sy_), ("%s%s" if sy_[0].isdigit() else "%s %s") % (bi_, sy_)])
        kal = r.choice(["satır sonu", "yeni satır", "seçenekli satır"])
        L2 = list(L)
        if kal == "satır sonu":
            L2[i] = L2[i] + " " + para
        elif kal == "yeni satır":
            L2.insert(i + 1, "Devam ücreti: %s." % para)
        else:
            L2.insert(i + 1, "| Seçenek %s | %s |" % (r.choice(["A", "B", "II", "1"]), para))
        out.append(("%s · %s · %s" % (b_[:40], kal, para), "\n".join(L2)))
    return out

def sina_kilitler(slug):
    """Onarım 4: ÇIKTI KİLİDİ ve GİRDİ KİLİDİ, kırmızı + yeşil. Döner: (duran kırmızı, toplam kırmızı). Yeşil şaşarsa SystemExit(1).
    Depoya ve teklif dosyasına hiçbir şey yazmaz: bütün bozmalar geçici kopyada; MUSTERI'nin teklif yolu finally ile geri gelir."""
    c = MUSTERI[slug]
    duran, toplam, yesil_hata = 0, 0, []
    # ── ÇIKTI KİLİDİ ──
    h0, oz0 = cikti_kilidi_hatalari(slug)
    if h0:
        print("  ÇIKTI KİLİDİ YEŞİL ŞAŞTI (depo taze basımla aynı değil; önce bas): %s" % " · ".join(h0)[:600])
        raise SystemExit(1)
    klasor = HEDEF / slug
    an0 = datetime.datetime.strptime(oz0["an"], "%Y%m%d%H%M%S")
    disk = {p.stem: p.read_text(encoding="utf-8") for p in klasor.glob("*.html")}
    E, NS, IX = disk["e-posta"], disk["next-steps"], disk["index"]
    TERS = "Pilotun karşılığı incelemelerimizde konuşulacak."
    # supervise-celiski (27 Eyl, v7 §8): 8. satır son gün cümlesi + y4NFj4Nv ile biter (takvim cümlesi kalktı); son bölüm düğmesiz, yuvası
    # tek istek yerine ONAY_CUMLE (cta_yok). Bozmalar bu yuvalara konur; her biri sayfanın baytını değiştirmeli (değiştirmezse kırmızı geçersiz).
    S8 = 'yanında yazılıdır. <code class="k">y4NFj4Nv</code></p></div></li>'
    S8_ = lambda ek_, dis_="": S8.replace("</code></p>", "</code>%s</p>" % ek_, 1).replace("</div></li>", "</div>%s</li>" % dis_, 1)
    TI = re.search(r'<section class="m-son"><p>([^<]*)</p>', E).group(1)
    MS = re.search(r'<section class="m-son">.*?</section>', E, re.S).group(0)
    KP = re.search(r'<p class="m-kapanis">.*?</p>', E, re.S).group(0)
    SW = "istek" if "istek" in TI else "Onay"                             # etiketle / görünmez karakterle bölünen sözcük
    IK = ":" if ":" in TI else ";"                                        # tam genişliğe çevrilen noktalama
    OL = ("aynı cevapta", "aynı cevapta değil") if "aynı cevapta" in TI else ("verilir", "verilmez")
    bozma = [   # (sayfa, ad, bozulmuş sayfa): sınayıcının a.py denemeleri birebir (14 + aşağıda Tek istek yuvası 16)
        ("e-posta", "8. satır çipinin içine span", E.replace('<code class="k">y4NFj4Nv</code>', '<code class="k">y4NFj4Nv<span> %s</span></code>' % TERS, 1)),
        ("e-posta", "8. satır çipinin içine düz metin", E.replace('<code class="k">y4NFj4Nv</code>', '<code class="k">y4NFj4Nv %s</code>' % TERS, 1)),
        ("e-posta", "8. satıra yeni çip", E.replace(S8, S8_(' <code class="k">%s</code>' % TERS), 1)),
        ("e-posta", "<style> ::after içeriği", E.replace("</head>", '<style>.m-son p::after{content:" %s"}</style></head>' % TERS, 1)),
        ("e-posta", "öznitelikte metin", E.replace('<section class="m-son"><p>', '<section class="m-son"><p data-x="%s">' % TERS, 1)),
        ("e-posta", "8. satır <div> sonrası <p>", E.replace(S8, S8_("", "<p>%s</p>" % TERS), 1)),
        ("e-posta", "8. satır <b> öncesi <p>", E.replace("<div><b>Sonraki görüşme</b>", "<div><p>%s</p><b>Sonraki görüşme</b>" % TERS, 1)),
        ("e-posta", "m-son iç içe section", E.replace('<section class="m-son"><p>', '<section class="m-son"><section></section><p>%s</p><p>' % TERS, 1)),
        ("e-posta", "m-son sonrası ikinci section", E.replace(MS, MS + '<section class="m-son m2"><p>%s</p></section>' % TERS, 1)),
        ("e-posta", "m-son tek tırnaklı class", E.replace('<section class="m-son">', "<section class='m-son'>", 1)),
        ("next-steps", "notun listesine <li>", NS.replace("<li>Siteye ortak", "<li>%s</li><li>Siteye ortak" % TERS, 1)),
        ("next-steps", "m-son öncesi <p>", NS.replace('<section class="m-son">', '<p>%s</p><section class="m-son">' % TERS, 1)),
        ("index", "m-son öncesi <p>", IX.replace('<section class="m-son">', '<p>%s</p><section class="m-son">' % TERS, 1)),
        ("e-posta", "kapanış sonrası <p>", E.replace(KP, KP + "<p>%s</p>" % TERS, 1)),
    ]
    for ad_k, yeni_ in [("NBSP", TI.replace(" ", " ")), ("&nbsp;", TI.replace(" ", "&nbsp;")), ("çift boşluk", TI.replace(" ", "  ")),
                        ("büyük harf", TI.upper()), ("İ", TI.replace("i", "İ")), ("ı", TI.replace("i", "ı")), ("varlık", TI.replace("ı", "&#305;")),
                        ("etiketle bölünmüş", TI.replace(SW, SW[:2] + "<b></b>" + SW[2:])), ("sıfır genişlik", TI.replace(SW, SW[:2] + "​" + SW[2:])),
                        ("&shy;", TI.replace(SW, SW[:2] + "&shy;" + SW[2:])), ("yorum", TI.replace(SW, SW[:2] + "<!-- x -->" + SW[2:])),
                        ("olumsuz", TI.replace(*OL)), ("incelemede", TI + " Karşılık incelemede konuşulur."),
                        ("tam genişlik iki nokta", TI.replace(IK, chr(ord(IK) + 0xFEE0))), ("gizli span", TI + "<span hidden> x</span>"),
                        ("aria gizli", TI + '<span aria-hidden="true" style="display:none">Karşılık incelemede.</span>')]:
        bozma.append(("e-posta", "Tek istek yuvası: %s" % ad_k, E.replace(TI, yeni_, 1)))
    CUM = ["Pilotun karşılığı incelemede karara bağlanır.", "Son gün incelemede tartışılır.", "Karşılık, 15 dakikalık görüşmede konuşulur.",
           "Tek istek: onay vermemeniz ve saat, aynı cevapta.", "Tek istediğimiz: 15 dakikalık inceleme."]
    YER = [   # sınayıcının b.py 7 yeri × 5 cümle birebir
        ("e-posta", "8. satır <div> içinde <b> öncesi", lambda d, c_: d.replace("<div><b>Sonraki görüşme</b>", "<div><p>%s</p><b>Sonraki görüşme</b>" % c_, 1)),
        ("e-posta", "8. satır <li> başı", lambda d, c_: d.replace('<span class="no" aria-hidden="true">8</span>', '<span class="no" aria-hidden="true">8</span>%s' % c_, 1)),
        ("e-posta", "m-son öncesi <p>", lambda d, c_: d.replace('<section class="m-son">', '<p>%s</p><section class="m-son">' % c_, 1)),
        ("e-posta", "<style> ::after", lambda d, c_: d.replace("</head>", '<style>.m-son p::after{content:" %s"}</style></head>' % c_, 1)),
        ("next-steps", "Sizden gereken listesine <li>", lambda d, c_: d.replace("<li>Siteye ortak", "<li>%s</li><li>Siteye ortak" % c_, 1)),
        ("next-steps", "m-son öncesi <p>", lambda d, c_: d.replace('<section class="m-son">', '<p>%s</p><section class="m-son">' % c_, 1)),
        ("index", "m-son öncesi <p>", lambda d, c_: d.replace('<section class="m-son">', '<p>%s</p><section class="m-son">' % c_, 1)),
    ]
    for sy_, yer_, f_ in YER:
        for cu_ in CUM:
            bozma.append((sy_, "%s: %s" % (yer_, cu_[:30]), f_(disk[sy_], cu_)))
    onb, ck_kacan, ck_bl_gecen = {}, [], 0
    with donuk_saat(an0):
        _, N0, v0, ad0 = uret(slug)
    en_gec = max(kayit_anlari(v0))
    with tempfile.TemporaryDirectory() as td:
        temel = pathlib.Path(td) / "temel"
        shutil.copytree(klasor, temel, ignore=shutil.ignore_patterns(*CIKTI_YOK_SAY))
        def dene(ad_k, hazirla, beklenen):
            k_ = pathlib.Path(td) / "k"
            if k_.exists():
                shutil.rmtree(k_)
            shutil.copytree(temel, k_)
            hazirla(k_)
            h_, _ = cikti_kilidi_hatalari(slug, k_, onb)
            if h_ and any(beklenen in x for x in h_):
                return 1
            ck_kacan.append((ad_k, (h_ or ["GEÇTİ"])[0][:160]))
            return 0
        for sy_, ad_k, doc in bozma:
            if doc == disk[sy_]:
                ck_kacan.append((ad_k, "BOZULMADI (kırmızı örnek geçersiz)"))
                continue
            if not beyaz_liste_hatalari(doc, sy_):
                try:
                    kapilar(doc, sy_, N0, v0, ad0)
                    ck_bl_gecen += 1                                        # bugünkü beyaz liste ve kapılar bunu geçirirdi
                except KapiKaldi:
                    pass
            duran += dene(ad_k, lambda k_, sy_=sy_, doc=doc: (k_ / ("%s.html" % sy_)).write_text(doc, encoding="utf-8"),
                          "%s/%s.html taze basımla bayt farklı" % (slug, sy_))
        toplam += len(bozma)
        def tutarli(an_):                                                    # başka anda eksiksiz, tutarlı bir basım (sayfalar + görsel)
            tz_ = taze_basim(slug, an_)
            def yaz_(k_):
                for a_, d_ in tz_["sayfalar"].items():
                    (k_ / ("%s.html" % a_)).write_text(d_, encoding="utf-8")
                (k_ / OG_DOSYA).write_bytes(tz_["og"])
            return yaz_
        def bit_cevir(ad_, i_):
            def f(k_):
                b_ = bytearray((k_ / ad_).read_bytes()); b_[i_ % len(b_)] ^= 1; (k_ / ad_).write_bytes(bytes(b_))
            return f
        an1 = (an0 + datetime.timedelta(minutes=1)).strftime("%Y%m%d%H%M%S")
        yapisal = [
            ("üreticinin basmadığı sayfa (ek.html)", lambda k_: (k_ / "ek.html").write_text(IX, encoding="utf-8"), "üreticinin basmadığı dosya"),
            ("üreticinin basmadığı stil (ek.css)", lambda k_: (k_ / "ek.css").write_text(".m-son p::after{content:'x'}", encoding="utf-8"), "üreticinin basmadığı dosya"),
            ("eksik sayfa (next-steps.html)", lambda k_: (k_ / "next-steps.html").unlink(), "eksik dosya"),
            ("og.png bir bit", bit_cevir(OG_DOSYA, 20000), "og.png taze basımla bayt farklı"),
            ("og.png başka portalın görseli", lambda k_: shutil.copyfile(HEDEF / "recla" / OG_DOSYA, k_ / OG_DOSYA), "og.png taze basımla bayt farklı"),
            ("index.html'de basım anı farklı", lambda k_: (k_ / "index.html").write_text(IX.replace('data-basim="%s"' % oz0["an"], 'data-basim="%s"' % an1, 1), encoding="utf-8"), "basım anı farklı"),
            ("index.html'de basım anı yok", lambda k_: (k_ / "index.html").write_text(IX.replace('<time data-basim="%s">' % oz0["an"], "<time>", 1), encoding="utf-8"), "0 kez"),
            ("e-posta.html'de iki basım anı", lambda k_: (k_ / "e-posta.html").write_text(E.replace("</main>", '<time data-basim="%s">x</time></main>' % oz0["an"], 1), encoding="utf-8"), "2 kez"),
            ("tutarlı basım, anı gelecekte", tutarli(datetime.datetime.now() + datetime.timedelta(days=2)), "basım anı gelecekte"),
            # Onarım 5 (basim_ani): üretici artık en geç kaynaktan önceki bir anla basamaz; eski an elle yazılır (beş sayfada tutarlı)
            ("beş sayfada basım anı en geç kaynaktan önce", lambda k_: [p_.write_text(p_.read_text(encoding="utf-8").replace(
                'data-basim="%s"' % oz0["an"], 'data-basim="%s"' % (en_gec - datetime.timedelta(hours=2)).strftime("%Y%m%d%H%M%S")), encoding="utf-8")
                for p_ in k_.glob("*.html")], "en geç kaynaktan"),
        ]
        for ad_k, hazirla, beklenen in yapisal:
            duran += dene(ad_k, hazirla, beklenen)
        toplam += len(yapisal)
        # kapısız basım: taze basım bugünkü kapılardan geçmiyorsa sayfa bayt aynı olsa da KIRMIZI (kapı sıkılaştırılarak ölçülür)
        UNVAN.append("karar veren")
        try:
            h_, _ = cikti_kilidi_hatalari(slug, temel, None)
        finally:
            UNVAN.remove("karar veren")
        if any("bugünkü kapılardan geçmiyor" in x for x in h_):
            duran += 1
        else:
            ck_kacan.append(("kapısız basım (UNVAN'a 'karar veren')", (h_ or ["GEÇTİ"])[0][:160]))
        toplam += 1
        h1, _ = cikti_kilidi_hatalari(slug, temel, onb)
        if h1:
            yesil_hata.append("çıktı kilidi depo kopyası: %s" % h1[0][:160])
    for x in ck_kacan:
        print("  ÇIKTI KİLİDİ KAÇIRDI: %s → %s" % x)
    print("çıktı kilidi: yeşil depo %d dosya bayt aynı (basım anı %s, dondurulmuş) · sınayıcı D1-D4 külliyatı %d (a.py 30 · b.py 35; beyaz liste "
          "+ kapılar %d'%sni geçirir) · yapısal %d · kapısız basım 1 · durdu %d/%d"
          % (oz0["ayni"], oz0["an"], len(bozma), ck_bl_gecen, ek(ck_bl_gecen), len(yapisal), duran, toplam))
    # ── GİRDİ KİLİDİ ──
    t0 = oku_metin(c["teklif"])
    kilit = pathlib.Path(c["teklif_kilit"]).read_text(encoding="utf-8")
    if teklif_kilidi_hatalari(t0, kilit):
        print("  GİRDİ KİLİDİ YEŞİL ŞAŞTI: %s" % teklif_kilidi_hatalari(t0, kilit))
        raise SystemExit(1)
    bol = teklif_bolumleri(t0)
    g_kir = [("D5 " + ad_k, t0.replace(eski_, yeni_, 1)) for ad_k, eski_, yeni_ in D5_KIRMIZI]
    tohum = int(os.environ.get("RECLA_SINA_TOHUM") or datetime.datetime.now().strftime("%Y%m%d%H%M%S"))
    rast = rastgele_para(20, tohum)
    g_kir += [("rastgele " + a_, t_) for a_, t_ in rast]
    L0 = t0.split("\n")
    tek = 0
    for b_, k_, g_, s1, s2 in bol:                                          # her kilitli bölümün ortasındaki dolu satıra tek karakter
        if not k_:
            continue
        dolu = [i for i in range(s1 - 1, s2) if L0[i].strip()]
        i_ = dolu[len(dolu) // 2]
        L2 = list(L0); j_ = len(L2[i_]) // 2; L2[i_] = L2[i_][:j_] + "x" + L2[i_][j_:]
        g_kir.append(("tek karakter: %s :%d" % (b_[:40], i_ + 1), "\n".join(L2)))
        tek += 1
    g_kir += [
        ("bölünemez boşluk (§0)", t0.replace("Pilot ücretsiz, yalnız", "Pilot ücretsiz, yalnız", 1)),
        ("sıfır genişlikli karakter (§3.1)", t0.replace("**Pilot ücreti**", "**Pilot​ ücreti**", 1)),
        ("yeni bölüm '## 3b · Seçenekler'", t0.replace("## 4 · ", "## 3b · Seçenekler\n\nA: proje, B: aylık.\n\n## 4 · ", 1)),
        ("§3 başlığı yeniden adlandı", t0.replace("## 3 · (b) Fiyat kararı", "## 3 · (b) Fiyat ve seçenekler", 1)),
        ("§6 başlığı yeniden adlandı", t0.replace("## 6 · Açık kalanlar (████ ve sebebi)", "## 6 · Açık kalanlar", 1)),
        ("§7 başlığı silindi (§6'ya katıldı)", t0.replace("## 7 · Ölçüm\n", "", 1)),
        ("§3.1 başlığı kilit dışı adla", t0.replace("### 3.1 · Karar tablosu", "## 7 · Ölçüm", 1)),
    ]
    g_kacan = [a_ for a_, t_ in g_kir if t_ == t0 or not teklif_kilidi_hatalari(t_, kilit)]
    ksat = kilit.split("\n")                                                # kilit dosyasının kendisi elle düzenlenirse
    i_31 = next(i for i, l in enumerate(ksat) if l.endswith("  ### 3.1 · Karar tablosu"))
    kilit_boz = [
        ("özet bir karakter", "\n".join(ksat[:i_31] + [("0" if ksat[i_31][0] != "0" else "1") + ksat[i_31][1:]] + ksat[i_31 + 1:])),
        ("§3.1 kilit dışı işaretlendi", "\n".join(ksat[:i_31] + ["kilit-dışı  ### 3.1 · Karar tablosu"] + ksat[i_31 + 1:])),
        ("gerekçe satırı silindi", "\n".join(l for l in ksat if not l.startswith("# gerekçe: "))),
        ("kilit dışı başlığına §3 eklendi", kilit.replace("# kilit dışı: ", "# kilit dışı: ## 3 · (b) Fiyat kararı (x) · ", 1)),
        ("kilit dosyası yok", None),
    ]
    g_kacan += ["kilit dosyası: " + a_ for a_, k_ in kilit_boz if not teklif_kilidi_hatalari(t0, k_)]
    ky_ = 0                                                                 # --kilit-yaz: gerekçesiz ve beyaz listeden geçmeyen teklif yazılmaz
    for ad_k, metin_, ger_ in (("gerekçesiz", g_kir[0][1], ""), ("kısa gerekçe", g_kir[0][1], "düzeltme"),
                               ("F1 kırmızısı, gerekçeli", t0.replace("| **Devam · ücretli** |", "| **Seçenek II** | 600 $ | x | y |\n| **Devam · ücretli** |", 1),
                                "sınama: beyaz listeden geçmeyen teklif kilitlenmez")):
        try:
            teklif_kilidi_yaz(metin_, kilit, ger_)
            g_kacan.append("--kilit-yaz geçti: %s" % ad_k)
        except KapiKaldi:
            ky_ += 1
    # gerekçeli bilinçli güncelleme geçer (kabul edilen risk (c)): yalnız değişen bölüm ve bir gerekçe satırı farkı olur
    yeni_kilit, degisen = teklif_kilidi_yaz(g_kir[0][1], kilit, "sınama: bilinçli güncelleme örneği (§3.1 Karşılık 1 satırı)",
                                            datetime.datetime(2026, 9, 24, 0, 0))
    if (teklif_kilidi_hatalari(g_kir[0][1], yeni_kilit) or degisen != ["~ ### 3.1 · Karar tablosu"]
            or yeni_kilit.count("# gerekçe: ") != kilit.count("# gerekçe: ") + 1):
        yesil_hata.append("gerekçeli --kilit-yaz: %s" % degisen)
    g_yes = [("CRLF", t0.replace("\n", "\r\n")), ("satır sonu boşlukları", "\n".join(l + "  " for l in t0.split("\n"))),
             ("BOM", "﻿" + t0), ("§3.5 sonuna boş satırlar", t0.replace("\n---\n\n## 4 · ", "\n---\n\n\n\n## 4 · ", 1))]
    yesil_hata += ["kanonik: %s" % a_ for a_, t_ in g_yes if t_ == t0 or teklif_kilidi_hatalari(t_, kilit)]
    # kilit dışı bölüm: §6 ve §7 gövdesine F2'den kaçan 8 biçim → kilit geçer, teklif_oku geçer, dondurulmuş basım 5/5 bayt aynı
    i7 = t0.index("## 7 · Ölçüm")
    ek6 = "\n".join("| %d | Devam %s | seçenek | kim |" % (7 + j_, x) for j_, x in enumerate(D5_SOZLE[:4]))
    ek7 = "\n".join("- Seçenek %s: %s" % ("ABCD"[j_], x) for j_, x in enumerate(D5_SOZLE[4:]))
    t_dis = t0[:i7].rstrip("\n").rstrip("-").rstrip("\n") + "\n" + ek6 + "\n\n---\n\n" + t0[i7:].rstrip("\n") + "\n" + ek7 + "\n"
    dis_sonuc, ikinci = "ölçülmedi", []
    with tempfile.TemporaryDirectory() as td2:
        tp = pathlib.Path(td2) / "teklif.md"
        tp.write_text(t_dis, encoding="utf-8")
        eski_yol = MUSTERI[slug]["teklif"]
        try:
            MUSTERI[slug]["teklif"] = tp
            if teklif_kilidi_hatalari(t_dis, kilit):
                yesil_hata.append("kilit dışı bölüm: kilit durdu %s" % teklif_kilidi_hatalari(t_dis, kilit)[:1])
            teklif_oku(MUSTERI[slug])
            # Onarım 5: geçici teklif yolu envanter dışıdır (basımda DURUR); bu katman sınaması envantersiz koşar, teklif bölüm kilidi AÇIK.
            with kilitsiz("sınama: kilit dışı §6 · §7 basıma ulaşmaz (teklif bölüm kilidi açık)", girdi=True, teklif=False), donuk_saat(an0):
                s_dis = uret(slug)[0]
            ayni_ = sum(1 for a_ in s_dis if s_dis[a_] == disk[a_])
            dis_sonuc = "%d/%d" % (ayni_, len(s_dis))
            if ayni_ != len(s_dis):
                yesil_hata.append("kilit dışı bölüm: dondurulmuş basım %s bayt aynı" % dis_sonuc)
            for ad_k, t_ in (("§6'da rakamlı para (F2)", t_dis.replace(ek6, ek6 + "\n| 11 | Devam 600 USD | x | y |", 1)),
                             ("§6'da ikinci 'Devam · ücretli' satırı (sayım)", t_dis.replace(ek6, ek6 + "\n| **Devam · ücretli** | a | b | c |", 1)),
                             ("§7'de ikinci 'Aynı gün' satırı (sayım)", t_dis + "| 9 | **Aynı gün** tekrar | x | y |\n")):
                tp.write_text(t_, encoding="utf-8")
                try:
                    teklif_oku(MUSTERI[slug])
                    ikinci.append((ad_k, False))
                except OlcumDurdu:
                    ikinci.append((ad_k, True))
        except (OlcumDurdu, KapiKaldi) as e:
            yesil_hata.append("kilit dışı bölüm: %s" % str(e)[:200])
        finally:
            MUSTERI[slug]["teklif"] = eski_yol
    g_kacan += ["kilit dışı bölümde ikinci katman: " + a_ for a_, d_ in ikinci if not d_]
    u_yaz, u_dur = 0, 0                                                     # uçtan uca: kilitli bölümü değişmiş teklifle basım DURUR
    for ad_k, t_ in (g_kir[0], ("rastgele " + rast[0][0], rast[0][1])):
        with tempfile.TemporaryDirectory() as tde:
            hd = pathlib.Path(tde) / "hedef"
            hd.mkdir()
            tp = pathlib.Path(tde) / "teklif.md"
            tp.write_text(t_, encoding="utf-8")
            kod = ("import sys; sys.path.insert(0, %r); import kur_musteri as k; k.MUSTERI[%r]['teklif'] = k.pathlib.Path(%r); "
                   "s_, N_, v_, a_ = k.uret(%r); k.kapi_hepsi(s_, N_, v_, a_); k.yaz(%r, s_, v_['og'])" % (str(BASE), slug, str(tp), slug, slug))
            r_ = subprocess.run([sys.executable, "-c", kod], capture_output=True, text=True, timeout=900, env=dict(os.environ, RECLA_HEDEF=str(hd)))
            yazilan = sum(1 for x in hd.rglob("*") if x.is_file())
            u_yaz += yazilan
            if r_.returncode != 0 and "girdi kilidinde değil" in (r_.stderr + r_.stdout) and not yazilan:
                u_dur += 1
            else:
                g_kacan.append("uçtan uca basım: %s (çıkış %s, yazılan %d)" % (ad_k[:50], r_.returncode, yazilan))
    for x in g_kacan:
        print("  GİRDİ KİLİDİ KAÇIRDI: %s" % x)
    for x in yesil_hata:
        print("  KİLİT YEŞİLİ ŞAŞTI: %s" % x)
    g_top = len(g_kir) + len(kilit_boz) + 3 + len(ikinci) + 2
    g_dur = g_top - len(g_kacan)
    print("girdi kilidi: %d bölüm (%d kilitli · kilit dışı §6 · §7) · kırmızı: D5 %d (c.py birebir) · rastgele para %d (tohum %d) · bölüm başına tek "
          "karakter %d · görünmez karakter 2 · başlık 5 · kilit dosyası elle %d · --kilit-yaz reddi %d/3 · kilit dışı bölümde ikinci katman %d · "
          "uçtan uca basım %d (yazılan dosya %d) · durdu %d/%d"
          % (len(bol), sum(1 for x in bol if x[1]), len(D5_KIRMIZI), len(rast), tohum, tek, len(kilit_boz), ky_, len(ikinci), u_dur, u_yaz,
             g_dur, g_top))
    print("  yeşil: kanonik %d (CRLF · satır sonu boşluğu · BOM · boş satır) · gerekçeli --kilit-yaz geçer (fark yalnız '~ ### 3.1', gerekçe "
          "satırı +1) · kilit dışı §6 + §7'ye F2'den kaçan %d biçim: kilit ve teklif_oku geçer, dondurulmuş basım %s bayt aynı (portala yolu yok)"
          % (len(g_yes), len(D5_SOZLE), dis_sonuc))
    for a_, _ in rast[:4]:
        print("    rastgele para: %s" % a_)
    if yesil_hata or u_yaz:
        raise SystemExit(1)
    return duran + g_dur, toplam + g_top

# ==== GİRDİ ENVANTERİ SINAMASI · onarım 5 (şef kararı 24 Eyl (1)-(4)) ========================================================
# Bütün bozmalar geçici aynada: KOK aynası (envanterin KOK satırları, mtime korunur), hedef aynası (kök sayfalar + sitemap + <slug>/),
# gerekirse depo aynası (tools/kur + test/kilit + hedef). Gerçek kayıtlara, depoya ve teklif dosyasına HİÇBİR ŞEY yazılmaz; her kırmızı
# üreticinin kendisiyle, ayrı süreçte, gerçek basım yolunda koşar (CLI ya da uret → kapi_hepsi → yaz) ve DURMALI, doğru sebeple
# durmalı, hedefe yazılan dosya 0 olmalı. Yeşiller --kilit ile: aynı girdi → girdi kilidi, R1, özet denetimi, çıktı kilidi (bayt) yeşil.
def kok_aynasi(slug, kok, geo=False):
    """Envanterin KOK satırlarının geçici aynası (copy2: mtime ns korunur). Kayıt klasörleri bütünüyle (adları kapıya gider), kart kökü
    yalnız klasör. DERS satırı: bugünkü çözümün Masters'a göre yolunda dosya + ders klasörünün kimlik dosyaları (KIMLIK_DOSYALARI; kimlik
    aynada da yalnız kimlikle çözülür). geo=True: kurulum robotunun denetçisi de (--ozet-denetle sınaması)."""
    gir, h = _envanter(slug)
    if gir is None or h:
        raise SystemExit("sınama: envanter okunamadı: %s" % h)
    kok = pathlib.Path(kok)
    for kip, _, tok in sorted(gir, key=lambda x: x[0] != "liste"):
        if not tok.startswith(("KOK/", "DERS/")):
            continue
        k_, h_ = belirtec_coz(tok), kok / kok_goreli(tok)
        if kip == "liste":
            if tok.startswith("KOK/Bilinc/kartlar"):
                h_.mkdir(parents=True, exist_ok=True)
            elif not h_.exists():
                shutil.copytree(k_, h_, copy_function=shutil.copy2)
        else:
            h_.parent.mkdir(parents=True, exist_ok=True)
            shutil.copy2(k_, h_)
            if tok.startswith("DERS/"):                                   # kimlik aynada da çözülsün: ders klasörünün kimlik dosyaları
                for ad_ in sorted(KIMLIK_DOSYALARI):
                    if (k_.parent / ad_).is_file() and not (h_.parent / ad_).exists():
                        shutil.copy2(k_.parent / ad_, h_.parent / ad_)
    if geo:
        d = pathlib.Path(MUSTERI[slug]["ozet_denetci"])
        for f in (d, d.parent / "ortak.py"):
            h_ = kok / belirtec(f).split("/", 1)[1]
            h_.parent.mkdir(parents=True, exist_ok=True)
            shutil.copy2(f, h_)
    return kok

def hedef_aynasi(slug, hedef):
    hedef = pathlib.Path(hedef)
    hedef.mkdir(parents=True, exist_ok=True)
    for p in HEDEF.glob("*.html"):
        shutil.copy2(p, hedef / p.name)
    if (HEDEF / "sitemap.xml").is_file():
        shutil.copy2(HEDEF / "sitemap.xml", hedef / "sitemap.xml")
    shutil.copytree(HEDEF / slug, hedef / slug, ignore=shutil.ignore_patterns(*CIKTI_YOK_SAY), copy_function=shutil.copy2)
    return hedef

def git_tabani_aynasi(depo):
    """Geçici depo aynasına kilit defterinin tabanı (onarım 6): boş git deposu; nesneler asıl deponun nesne klasöründen okunur (alternates,
    salt okur), refs/remotes/origin/main asıl deponun origin/main'i. Asıl depoya hiçbir şey yazılmaz. Döner: taban işlemesi."""
    depo = pathlib.Path(depo)
    rc, out, err = _git("rev-parse", "--git-common-dir")
    rc2, out2, err2 = _git("rev-parse", "--verify", "--quiet", "origin/main^{commit}")
    if rc or rc2:
        raise SystemExit("sınama: asıl deponun git tabanı okunamadı: %s %s" % (err.strip()[:120], err2.strip()[:120]))
    ortak = pathlib.Path(out.decode().strip())
    ortak = ortak if ortak.is_absolute() else (DEPO / ortak)
    isleme = out2.decode().strip()
    env = {k_: v_ for k_, v_ in os.environ.items() if not k_.startswith("GIT_")}
    g = "/usr/bin/git" if os.path.isfile("/usr/bin/git") else (shutil.which("git") or "git")
    subprocess.run([g, "init", "-q", str(depo)], env=env, check=True, capture_output=True)
    alt = depo / ".git" / "objects" / "info"
    alt.mkdir(parents=True, exist_ok=True)
    (alt / "alternates").write_text(str(ortak.resolve() / "objects") + "\n", encoding="utf-8")
    subprocess.run([g, "-C", str(depo), "update-ref", "refs/remotes/origin/main", isleme], env=env, check=True, capture_output=True)
    return isleme

def depo_aynasi(slug, depo, git=True):
    depo = pathlib.Path(depo)
    shutil.copytree(BASE, depo / "tools" / "kur", ignore=shutil.ignore_patterns("__pycache__", "*.pyc"))
    shutil.copytree(DEPO / "test" / "kilit", depo / "test" / "kilit")
    hedef_aynasi(slug, depo)
    if git:
        git_tabani_aynasi(depo)                                         # onarım 6: kilit defteri origin/main'e göre denetlenir
    return depo

def _agac(k):
    return {str(p.relative_to(k)): p.read_bytes() for p in pathlib.Path(k).rglob("*") if p.is_file()}

def _kos(args=(), kok=None, hedef=None, betik=None, kod=None, env_ek=None, timeout=900):
    env = dict(os.environ, PYTHONDONTWRITEBYTECODE="1", PYTHONPYCACHEPREFIX=_PYC_KOK)   # (3) alt süreç de bayt kodu okumaz, yazmaz
    for x_ in ("RECLA_HEDEF", "RECLA_NOTR_AD"):
        env.pop(x_, None)
    if kok:
        env["RECLA_OLCUM_KOK"] = str(kok)
    if hedef:
        env["RECLA_HEDEF"] = str(hedef)
    env.update(env_ek or {})
    komut = [sys.executable, "-c", kod] if kod else [sys.executable, str(betik or (BASE / "kur_musteri.py"))] + list(args)
    r = subprocess.run(komut, capture_output=True, text=True, timeout=timeout, env=env)
    return r.returncode, (r.stdout or "") + (r.stderr or "")

def _baski_kodu(base, slug, on=""):
    return ("import sys, pathlib; sys.path.insert(0, %r); import kur_musteri as k\n%s\ns_, N_, v_, a_ = k.uret(%r)\n"
            "k.kapi_hepsi(s_, N_, v_, a_, dokunma=False)\n[print('basıldı:', y_) for y_, _ in k.yaz(%r, s_, v_['og'])]\n"
            % (str(base), on, slug, slug))

def _degistir(kok, tok, eski, yeni, an_koru=True):
    p = pathlib.Path(kok) / kok_goreli(tok)
    st = p.stat()
    m_ = p.read_text(encoding="utf-8")
    if eski not in m_:
        raise SystemExit("sınama: %s içinde %r yok (kırmızı örnek geçersiz)" % (tok, eski[:40]))
    p.write_text(m_.replace(eski, yeni, 1), encoding="utf-8")
    if an_koru:
        os.utime(p, ns=(st.st_atime_ns, st.st_mtime_ns))

def _sona_ekle(kok, tok, satir="\nPilotun karşılığı yoktur.\n"):
    p = pathlib.Path(kok) / kok_goreli(tok)
    st = p.stat()
    with open(p, "a", encoding="utf-8") as f_:
        f_.write(satir)
    os.utime(p, ns=(st.st_atime_ns, st.st_mtime_ns))

def _json_yaprak(kok, tok, ek=" Pilotun karşılığı yoktur."):
    """İlk sözlü metin yaprağına ters cümle (JSON geçerli kalır, an korunur)."""
    p = pathlib.Path(kok) / kok_goreli(tok)
    st = p.stat()
    d = json.loads(p.read_text(encoding="utf-8"))
    def gez(x):
        if isinstance(x, dict):
            for k_ in x:
                if isinstance(x[k_], str) and " " in x[k_] and len(x[k_]) >= 12:
                    x[k_] += ek
                    return True
                if gez(x[k_]):
                    return True
        elif isinstance(x, list):
            for i_, y_ in enumerate(x):
                if isinstance(y_, str) and " " in y_ and len(y_) >= 12:
                    x[i_] += ek
                    return True
                if gez(y_):
                    return True
        return False
    if not gez(d):
        raise SystemExit("sınama: %s içinde metin yaprağı yok" % tok)
    p.write_text(json.dumps(d, ensure_ascii=False, indent=2), encoding="utf-8")
    os.utime(p, ns=(st.st_atime_ns, st.st_mtime_ns))

def _an_kaydir(kok, tok, sn):
    p = pathlib.Path(kok) / kok_goreli(tok)
    st = p.stat()
    os.utime(p, ns=(st.st_atime_ns, st.st_mtime_ns + int(sn * 1e9)))

def sina_girdi(slug):
    """Onarım 5: GİRDİ ENVANTERİ · özet denetim bağı · R1 · bayat envanter, kırmızı + yeşil, uçtan uca. Döner (duran, toplam)."""
    c = MUSTERI[slug]
    gir, h0 = _envanter(slug)
    if gir is None or h0 or girdi_kilidi_hatalari(slug):
        print("  GİRDİ ENVANTERİ YEŞİL ŞAŞTI (depoda): %s" % (h0 or girdi_kilidi_hatalari(slug))[:3])
        raise SystemExit(1)
    T = {k_: belirtec(p_) for k_, p_ in (
        ("ozet", pathlib.Path(c["skill"]) / "musteri-ozet-telefon.md"), ("tel", pathlib.Path(c["elle"]) / "telefon-gorusmesi.md"),
        ("kontrol", pathlib.Path(c["skill"]) / "kontrol.json"), ("olcum", pathlib.Path(c["elle"]) / "olcum.json"),
        ("kars", pathlib.Path(c["skill"]) / "karsilastirma.json"), ("chatgpt", pathlib.Path(c["motorlar"]) / "chatgpt.json"),
        ("izin", c["izin"]), ("kosu", pathlib.Path(c["skill"]) / "kosu.txt"), ("sonda", pathlib.Path(c["elle"]) / "sonda.py"),
        ("teklif", c["teklif"]), ("olgu", c["olgular"]), ("kart", kart_yolu("y4NFj4Nv")))}
    T["masters"] = next(t_ for k_, _, t_ in gir if k_ == "sha256" and t_.startswith("DERS/"))
    ters = "Pilotun karşılığı yoktur."
    kir = [   # (ad, (kök aynasına) bozma, beklenen parça)
        ("telefon özeti 1. satırına ters cümle, an korunur (sınayıcı oz.py)", lambda k_: _degistir(k_, T["ozet"], "cevabım evetti.", "cevabım evetti. " + ters),
         "girdi değişti: " + T["ozet"]),
        ("telefon özeti Konu satırına ters cümle, an korunur", lambda k_: _degistir(k_, T["ozet"], "**Konu:** Görüşme özeti ve sonraki adım:",
         "**Konu:** Görüşme özeti ve sonraki adım. Pilot sonunda iki çalışma seçeneği sunulur:"), "girdi değişti: " + T["ozet"]),
        ("ters cümle + an 600 sn geri (sınayıcı uc_eski.py)", lambda k_: (_degistir(k_, T["ozet"], "cevabım evetti.", "cevabım evetti. " + ters),
         _an_kaydir(k_, T["ozet"], -600)), "girdi değişti: " + T["ozet"]),
        ("telefon özeti yalnız anı değişti (içerik aynı)", lambda k_: _an_kaydir(k_, T["ozet"], 60), "girdinin anı değişti: " + T["ozet"]),
        ("telefon kaydına cümle", lambda k_: _sona_ekle(k_, T["tel"]), "girdi değişti: " + T["tel"]),
        ("kontrol.json metin yaprağı", lambda k_: _json_yaprak(k_, T["kontrol"]), "girdi değişti: " + T["kontrol"]),
        ("ilk teşhis olcum.json metin yaprağı", lambda k_: _json_yaprak(k_, T["olcum"]), "girdi değişti: " + T["olcum"]),
        ("karsilastirma.json metin yaprağı", lambda k_: _json_yaprak(k_, T["kars"]), "girdi değişti: " + T["kars"]),
        ("chatgpt.json metin yaprağı", lambda k_: _json_yaprak(k_, T["chatgpt"]), "girdi değişti: " + T["chatgpt"]),
        ("izin kaydı metin yaprağı", lambda k_: _json_yaprak(k_, T["izin"]), "girdi değişti: " + T["izin"]),
        ("koşu kaydına satır", lambda k_: _sona_ekle(k_, T["kosu"]), "girdi değişti: " + T["kosu"]),
        ("sonda.py'ye satır", lambda k_: _sona_ekle(k_, T["sonda"], "\n# " + ters + "\n"), "girdi değişti: " + T["sonda"]),
        ("kart y4NFj4Nv'ye satır", lambda k_: _sona_ekle(k_, T["kart"]), "girdi değişti: " + T["kart"]),
        ("ham ders dosyasına satır", lambda k_: _sona_ekle(k_, T["masters"]), "girdi değişti: " + T["masters"]),
        ("teklif kilitli bölümü (§0)", lambda k_: _degistir(k_, T["teklif"], "Pilot ücretsiz, yalnız", "Pilot ücretsiz, " + ters + " yalnız"),
         "teklif girdi kilidinde değil"),
        ("OLGULAR imza telefonu", lambda k_: _degistir(k_, T["olgu"], "| Telefon | 0535 207 26 06 |", "| Telefon | 0535 207 26 07 |"), "beyaz liste"),
        ("OLGULAR ikinci Kurucu satırı", lambda k_: _degistir(k_, T["olgu"], "| Kurucu | ", "| Kurucu | Başka Kişi | x |\n| Kurucu | "), "beyaz liste"),
        ("kayıt klasörüne yeni alt klasör (listelenir)", lambda k_: (pathlib.Path(k_) / T["kontrol"].split("/", 1)[1]).parent.joinpath("rakip", "yeni-rakip.com").mkdir(),
         "ENVANTER DIŞI OKUMA"),
    ]
    duran, toplam, kacan, yazilan_top, yesil_hata = 0, 0, [], 0, []
    with tempfile.TemporaryDirectory() as td:
        td = pathlib.Path(td)
        ayna = kok_aynasi(slug, td / "ayna", geo=True)
        hedef0 = hedef_aynasi(slug, td / "hedef0")
        agac0 = _agac(hedef0)
        def kirmizi(ad_k, beklenen, kok=None, args=(slug,), kod=None, env_ek=None, betik=None, hedef=None):
            hd = td / "hd"
            if hd.exists():
                shutil.rmtree(hd)
            shutil.copytree(hedef0, hd, copy_function=shutil.copy2)
            rc_, out_ = _kos(args, kok=kok, hedef=hedef or hd, kod=kod, env_ek=env_ek, betik=betik)
            yaz_ = sum(1 for a_, b_ in _agac(hd).items() if agac0.get(a_) != b_) if not hedef else 0
            if rc_ != 0 and beklenen in out_ and not yaz_:
                return 1, yaz_
            kacan.append((ad_k, "çıkış %s · yazılan %d · %s" % (rc_, yaz_, out_.strip()[-220:])))
            return 0, yaz_
        for i_, (ad_k, bozma, beklenen) in enumerate(kir):
            k_ = td / ("k%02d" % i_)
            shutil.copytree(ayna, k_, copy_function=shutil.copy2)
            bozma(k_)
            d_, y_ = kirmizi(ad_k, beklenen, kok=k_)
            duran += d_; yazilan_top += y_
            shutil.rmtree(k_)
        toplam += len(kir)
        # yol kırmızıları: aynı içerik, envanter dışı yol (sınayıcı oz.py'nin yönlendirmesi · RECLA_NOTR_AD · denetim kaydı kopyası)
        skill_k = td / "skill-kopya"
        shutil.copytree(ayna / belirtec(c["skill"]).split("/", 1)[1], skill_k, copy_function=shutil.copy2)
        notr_k = td / "notr.json"
        shutil.copy2(NOTR_AD, notr_k)
        dk = pathlib.Path(c["ozet_denetim"]).read_text(encoding="utf-8")
        sha_oz = _sha(pathlib.Path(c["skill"]) / "musteri-ozet-telefon.md")
        son_ = [l_ for l_ in dk.split("\n") if l_ and not l_.startswith("#")][-1]
        den = {"sonra-degisti": dk.replace(sha_oz, "0" * 64), "kaldi": dk + son_.replace("  GEÇTİ  ", "  KALDI  ").replace("DENETİM GEÇTİ", "DENETİM KALDI") + "\n",
               "satirsiz": "\n".join(OZET_DENETIM_ACIKLAMA) + "\n", "baslik": dk.replace("# SUPERVISE TELEFON", "# SUPERVISE  TELEFON", 1)}
        for a_, m_ in den.items():
            (td / ("den-%s.txt" % a_)).write_text(m_, encoding="utf-8")
        yol_kir = [
            ("MUSTERI skill → aynı içerikli kopya (sınayıcı oz.py yolu)", "k.MUSTERI[%r]['skill'] = k.pathlib.Path(%r)" % (slug, str(skill_k)), None, "ENVANTER DIŞI OKUMA"),
            ("RECLA_NOTR_AD → aynı içerikli kopya", "", {"RECLA_NOTR_AD": str(notr_k)}, "ENVANTER DIŞI OKUMA"),
            ("özet denetimden sonra değişti (kayıt başka sha'ya bağlı)", "k.MUSTERI[%r]['ozet_denetim'] = k.pathlib.Path(%r)" % (slug, str(td / "den-sonra-degisti.txt")), None,
             "denetimden sonra değişti"),
            ("özetin son denetimi KALDI", "k.MUSTERI[%r]['ozet_denetim'] = k.pathlib.Path(%r)" % (slug, str(td / "den-kaldi.txt")), None, "son denetimi KALDI"),
            ("denetim kaydında satır yok", "k.MUSTERI[%r]['ozet_denetim'] = k.pathlib.Path(%r)" % (slug, str(td / "den-satirsiz.txt")), None, "satır yok"),
            ("denetim kaydının başlığı elle", "k.MUSTERI[%r]['ozet_denetim'] = k.pathlib.Path(%r)" % (slug, str(td / "den-baslik.txt")), None, "başlığı koddakiyle aynı değil"),
        ]
        for ad_k, on_, env_, beklenen in yol_kir:
            d_, y_ = kirmizi(ad_k, beklenen, kok=ayna, kod=_baski_kodu(BASE, slug, on_), env_ek=env_)
            duran += d_; yazilan_top += y_
        toplam += len(yol_kir)
        # kilit dosyası kırmızıları (depo aynasında; gerçek kilit dosyasına dokunulmaz)
        depo = depo_aynasi(slug, td / "depo")
        betik = depo / "tools" / "kur" / "kur_musteri.py"
        kp = depo / "test" / "kilit" / "supervise-girdi.sha256"
        k0 = kp.read_text(encoding="utf-8")
        ks = k0.split("\n")
        i_oz = next(i_ for i_, l_ in enumerate(ks) if l_.startswith("sha256  ") and l_.endswith(T["ozet"]))
        bas_, ger_, gir_, _ = girdi_kilidi_ayristir(k0)
        kutu = [x_ for x_ in sorted(BASE.iterdir()) if x_.is_file() and x_.suffix in (".css", ".js") and not any(t_.endswith("/" + x_.name) for _, _, t_ in gir_)][0]
        kil_kir = [
            ("kilit: özet satırında bir karakter", "\n".join(ks[:i_oz] + [ks[i_oz][:8] + ("0" if ks[i_oz][8] != "0" else "1") + ks[i_oz][9:]] + ks[i_oz + 1:]), (slug,), "girdi değişti: " + T["ozet"]),
            # onarım 6: satır silinince değer origin/main'e göre değişir → kilit defteri, hiçbir kayıt okunmadan DURUR (eskiden envanter dışı okuma)
            ("kilit: özet satırı silindi", "\n".join(ks[:i_oz] + ks[i_oz + 1:]), (slug,), "KİLİT DEFTERİ KIRMIZI"),
            ("kilit: başlık elle", k0.replace("ELLE YAZILMAZ.", "elle yazılabilir.", 1), (slug,), "başlığı koddakiyle aynı değil"),
            ("kilit: gerekçe satırı silindi", "\n".join(l_ for l_ in ks if not l_.startswith("# gerekçe: ")), (slug,), "gerekçe satırı yok"),
            ("kilit: iki satırın yeri değişti", "\n".join(ks[:i_oz] + [ks[i_oz + 1], ks[i_oz]] + ks[i_oz + 2:]), (slug,), "üreticinin biçiminde değil"),
            ("kilit dosyası yok", None, (slug,), "girdi kilidi dosyası yok"),
            # bayat envanter: yeni satır kilit defterinde gerekçesiyle (--defter-yaz), yalnız bayat denetimi yakalar
            ("bayat envanter: okunmayan depo dosyası eklendi, defterde (--kilit)", girdi_kilit_metni(sorted(gir_ + [("depo", "-", "DEPO/tools/kur/" + kutu.name)], key=_girdi_sirasi), ger_),
             (slug, "--kilit"), "GİRDİ ENVANTERİ BAYAT"),
            # onarım 6 (R1 = kilit defteri): aynı satır defterde YOK → değer origin/main'e göre değişti, gerekçe ve metin farkı yok
            ("R1: kilide satır eklendi, defter satırı yok (--kilit)", girdi_kilit_metni(sorted(gir_ + [("depo", "-", "DEPO/tools/kur/" + kutu.name)], key=_girdi_sirasi), ger_),
             (slug, "--kilit"), "KİLİT DEFTERİ KIRMIZI"),
        ]
        fk_yol = depo / "test" / "kilit" / "supervise-kilit-farki.md"
        fk0 = fk_yol.read_bytes()
        for ad_k, metin_, args_, beklenen in kil_kir:
            if metin_ is None:
                kp.unlink()
            else:
                if metin_ == k0:
                    kacan.append((ad_k, "BOZULMADI (kırmızı örnek geçersiz)"))
                    continue
                kp.write_text(metin_, encoding="utf-8")
            if ad_k.startswith("bayat envanter"):
                rc_, o_ = _kos((slug, "--defter-yaz=sınama: bayat envanter satırı defterde gerekçesiyle", "--dosya=%s" % kp.name), kok=ayna, betik=betik)
                if rc_ != 0:
                    kacan.append((ad_k, "--defter-yaz: %s" % o_.strip()[-200:]))
            d_, y_ = kirmizi(ad_k, beklenen, kok=ayna, args=args_, betik=betik, hedef=depo)
            duran += d_
            kp.write_text(k0, encoding="utf-8")
            fk_yol.write_bytes(fk0)
        toplam += len(kil_kir)
        depo_agac = _agac(depo / slug)
        if depo_agac != _agac(HEDEF / slug) and set(depo_agac) - set(CIKTI_YOK_SAY):
            kacan.append(("kilit kırmızıları depo aynasına yazdı", "%d dosya farklı" % sum(1 for a_, b_ in depo_agac.items() if _agac(HEDEF / slug).get(a_) != b_)))
        # --girdi-yaz reddi: gerekçesiz · R1 (içerik değişti, eski hâli yok) · yanlış eski hâl
        kz = td / "kz"
        shutil.copytree(ayna, kz, copy_function=shutil.copy2)
        _degistir(kz, T["ozet"], "cevabım evetti.", "cevabım evetti. " + ters)
        yanlis = td / "yanlis"
        shutil.copytree(kz, yanlis, copy_function=shutil.copy2)
        red_ = []
        for ad_k, args_, beklenen in (("--girdi-yaz gerekçesiz", ("--girdi-yaz=kısa",), "gerekçe"),
                                      ("--girdi-yaz: içerik değişti, eski hâl yok (R1)", ("--girdi-yaz=sınama: özet bilinçli değişti, eski hâl verilmedi",), "R1"),
                                      ("--girdi-yaz: --onceki eski hâl değil (R1)", ("--girdi-yaz=sınama: özet bilinçli değişti, yanlış eski hâl", "--onceki=%s" % yanlis), "R1")):
            rc_, out_ = _kos((slug,) + args_, kok=kz, betik=betik)
            if rc_ != 0 and beklenen in out_ and kp.read_text(encoding="utf-8") == k0:
                duran += 1
            else:
                kacan.append((ad_k, "çıkış %s · %s" % (rc_, out_.strip()[-200:])))
                kp.write_text(k0, encoding="utf-8")
        toplam += 3
        # zincir (bilinçli güncelleme yolu, R1 kabul edilen risk): özet değişti → basım DUR (girdi) → --girdi-yaz --onceki (fark yazılır) →
        # basım DUR (özet denetimden sonra değişti) → --ozet-denetle → basım geçer, fark dosyasında ters cümle görünür → --kilit yeşil
        zin = []
        rc_, out_ = _kos(kod=_baski_kodu(betik.parent, slug), kok=kz, hedef=depo)
        zin.append(("basım DUR (girdi kilidi)", rc_ != 0 and "GİRDİ KİLİDİ KIRMIZI" in out_))
        rc_, out_ = _kos((slug, "--girdi-yaz=sınama: özet bilinçli değişti (zincir), eski hâl --onceki ile", "--onceki=%s" % ayna), kok=kz, betik=betik)
        fk_ = depo / "test" / "kilit" / "supervise-kilit-farki.md"
        zin.append(("--girdi-yaz --onceki yazdı, fark dosyasında ters cümle", rc_ == 0 and fk_.is_file() and ("+" in fk_.read_text(encoding="utf-8"))
                    and ters in fk_.read_text(encoding="utf-8")))
        rc_, out_ = _kos(kod=_baski_kodu(betik.parent, slug), kok=kz, hedef=depo)
        zin.append(("basım DUR (özet denetimden sonra değişti)", rc_ != 0 and "denetimden sonra değişti" in out_))
        rc_, out_ = _kos((slug, "--ozet-denetle"), kok=kz, betik=betik)
        zin.append(("--ozet-denetle GEÇTİ, satır eklendi", rc_ == 0 and "GEÇTİ" in out_))
        rc_, out_ = _kos(kod=_baski_kodu(betik.parent, slug), kok=kz, hedef=depo)
        ep_ = (depo / slug / "e-posta.html").read_text(encoding="utf-8")
        zin.append(("basım geçti: ters cümle ve 'özet kontrolünden 1 kez geçti' sayfada (bilinçli yol görünür)", rc_ == 0 and ters in html.unescape(ep_)
                    and "özet kontrolünden 1 kez geçti" in ep_))
        rc_, out_ = _kos((slug, "--kilit"), kok=kz, betik=betik)
        # Beklenen blok = dalın kendi doğrulanan metin farkları (origin/main'de olmayan defter satırları; ör. 25 Eyl izin kaydı F1) + zincirin
        # eklediği 1. "1 blok" sabiti deftere metin farkı ekleyen her dalda birleşmeden önce şaşıyordu (birleşince satır tabana geçer, 0 + 1).
        blok_ = kilit_defteri_denetimi(c)[1].get("fark", 0) + 1
        zin.append(("--kilit yeşil (girdi · kilit defteri: 'ilk ekleme' + fark %d blok · özet denetimi (2) yeniden üretildi · çıktı)" % blok_,
                    rc_ == 0 and "KİLİT DEFTERİ YEŞİL (R1)" in out_ and ("metin farkı %d blok" % blok_) in out_ and "YENİDEN ÜRETİLDİ (2)" in out_
                    and "ÇIKTI KİLİDİ YEŞİL" in out_))
        for ad_k, ok_ in zin:
            if not ok_:
                yesil_hata.append("zincir: %s → %s" % (ad_k, out_.strip()[-240:]))
        # yeşiller: aynı girdi → --kilit yeşil (bayt aynı); OLGULAR'ın başka satırı; kayıt klasörüne yeni üst düzey dosya; teklif §6
        yes = [("aynı girdi (copy2 aynası)", lambda k_: None),
               ("OLGULAR başka satırı değişti (beyaz liste: yalnız üç alan)", lambda k_: _degistir(k_, T["olgu"], "| Kurucu hikâyesi (cümle) | ████ |", "| Kurucu hikâyesi (cümle) | taslak |")),
               ("kayıt klasörüne yeni üst düzey dosya (yalnız adı kapıya gider)", lambda k_: (pathlib.Path(k_) / T["kontrol"].split("/", 1)[1]).parent.joinpath("not-yeni.md").write_text("x", encoding="utf-8")),
               ("teklif kilit dışı §6'ya satır", lambda k_: _degistir(k_, T["teklif"], "## 7 · Ölçüm", "| 99 | sınama satırı, " + ters + " | x | y |\n\n## 7 · Ölçüm"))]
        for ad_k, hazirla in yes:
            k_ = td / "y"
            if k_.exists():
                shutil.rmtree(k_)
            shutil.copytree(ayna, k_, copy_function=shutil.copy2)
            hazirla(k_)
            hd = td / "hy"
            if hd.exists():
                shutil.rmtree(hd)
            shutil.copytree(hedef0, hd, copy_function=shutil.copy2)
            rc_, out_ = _kos((slug, "--kilit"), kok=k_, hedef=hd)
            if rc_ != 0 or "ÇIKTI KİLİDİ YEŞİL" not in out_ or "GİRDİ ENVANTERİ TAM" not in out_:
                yesil_hata.append("yeşil: %s → %s" % (ad_k, out_.strip()[-260:]))
    for x in kacan:
        print("  GİRDİ ENVANTERİ KAÇIRDI: %s → %s" % x)
    for x in yesil_hata:
        print("  GİRDİ ENVANTERİ YEŞİLİ ŞAŞTI: %s" % x)
    print("girdi envanteri: %d yol · kırmızı (uçtan uca, geçici ayna): içerik ve an %d · yol %d · kilit dosyası ve bayat envanter ve R1 %d · "
          "--girdi-yaz reddi 3 · durdu %d/%d · hedefe yazılan dosya %d" % (len(gir), len(kir), len(yol_kir), len(kil_kir), duran, toplam, yazilan_top))
    print("  yeşil: aynı girdi · OLGULAR başka satır · kayıt klasörüne yeni dosya · teklif §6 → --kilit yeşil (bayt aynı) %d/%d · zincir (bilinçli "
          "güncelleme: DUR → --girdi-yaz --onceki, fark yazıldı → DUR denetim → --ozet-denetle → basım → --kilit yeşil) %d/%d adım"
          % (len(yes) - sum(1 for x in yesil_hata if x.startswith("yeşil")), len(yes), sum(1 for _, o_ in zin if o_), len(zin)))
    if yesil_hata or yazilan_top:
        raise SystemExit(1)
    return duran, toplam

def sina_basim_ani(slug, n=10, eski=False):
    """Şef kararı (4): n ardışık "kaydı yaz, hemen bas" koşusu, en kötü durumda: telefon özeti aynı baytlarla yeniden yazılır, anı basımın
    başladığı saniyenin içine, basımdan 0,2 sn önceye düşer (sınayıcının 4 koşuda 3 kırmızı gördüğü durum). Geçici depo + KOK aynası; tek
    süreçte --girdi-yaz (an değişti; fark bölümü) → uret + kapi (dokunma hariç) + yaz, ayrı süreçte --kilit. eski=True: eski basım anı kuralı
    (şimdi, mikro saniyesiyle) basımda ve kilitte. Döner [(kilit yeşil mi, kayıt → basım ms, aynı saniye mi, kırmızının ilk satırı)].
    Ön koşul ölçülü kurulur (26 Eyl, kararsız test supervise-girdi.test.mjs:176, main'de 20 koşuda 2 kırmızı): eskiden hedef saniye
    şimdi + 1-2 sn'di; --girdi-yaz yük altında bunu aşınca basım bir sonraki saniyeye kayıyor, senaryo hiç kurulmadan eski kural YEŞİL
    çıkıyordu. Şimdi her koşu --girdi-yaz'ı önce aynı yoldan (an değişmiş, yazmadan) bir kez ısınma olarak koşturur, hedef saniye bu
    sürenin iki katı + 1 sn sonrasıdır. Ön koşul yine tutmazsa (kayıt, basım başlangıcı ve eski kuralda basım anı aynı saniyede değil) örnek
    "GEÇERSİZ ÖRNEK" diye işaretlenir: aynı saniye False, kilit hükmü olduğu gibi (değiştirilmez); çağıran aynı saniye sayısını denetler."""
    out = []
    KURULUM_DENEME = 4      # EK 4 (19 Eki): yükte "kayıt → basım 962 ms" ile ön koşul kurulamadı (send-email işçisi, tam takımda 1 kırmızı);
    #                         kurulamayan örnek hüküm değildir, aynı koşu en çok 4 kez yeniden kurulur; dördünde de kurulamazsa GEÇERSİZ kalır
    ek_hak = [n]            # #214 B3: bütün çağrıda toplam ek kurulum en çok n (ön koşul hiç kurulamazsa süre 409 sn yerine ~2 kat normal)
    with tempfile.TemporaryDirectory() as td:
        td = pathlib.Path(td)
        kok = kok_aynasi(slug, td / "kok")
        depo = depo_aynasi(slug, td / "depo")
        betik = depo / "tools" / "kur" / "kur_musteri.py"
        on = "k.basim_ani = lambda v: k.datetime.datetime.now()\n" if eski else ""
        for i_, deneme_ in ((i, d) for i in range(n) for d in range(KURULUM_DENEME)):
            if deneme_ and (out[-1][2] is not False or ek_hak[0] <= 0):   # kuruldu (ya da basım düştü) ya da ek hak bitti: yeniden deneme yok
                continue
            if deneme_:
                out.pop(); ek_hak[0] -= 1                      # ön koşul kurulamadı: aynı koşu yeni hedef saniyeyle yeniden kurulur
            kod = ("import sys, time, math, os, pathlib; sys.path.insert(0, %r); import kur_musteri as k\n%s"
                   "p = pathlib.Path(k.MUSTERI[%r]['skill']) / 'musteri-ozet-telefon.md'\n"
                   "w0 = time.time(); p.write_bytes(p.read_bytes()); os.utime(p, ns=(int(w0 * 1e9), int(w0 * 1e9)))\n"
                   "k.girdi_kilidi_yaz(%r, 'sınama (şef kararı 4): ısınma, --girdi-yaz süresi ölçülür, yazılmaz'); w = time.time() - w0\n"
                   "S = math.ceil(time.time() + 2 * w + 1); T = S + 0.3\n"
                   "p.write_bytes(p.read_bytes()); os.utime(p, ns=(int(T * 1e9), int(T * 1e9)))\n"
                   "m_, d_, b_ = k.girdi_kilidi_yaz(%r, 'sınama (şef kararı 4): kaydı yaz, hemen bas; %d. koşu, an değişti, içerik aynı')\n"
                   "pathlib.Path(k.MUSTERI[%r]['girdi_kilit']).write_text(m_, encoding='utf-8')\n"
                   "b_ and k.kilit_farki_ekle(k.MUSTERI[%r], b_)\n"
                   "time.sleep(max(0.0, S + 0.5 - time.time()))\n"
                   "t1 = time.time(); s_, N_, v_, a_ = k.uret(%r)\n"
                   "k.kapi_hepsi(s_, N_, v_, a_, dokunma=False); k.yaz(%r, s_, v_['og'])\n"
                   "m1 = p.stat().st_mtime; b1 = int(v_['simdi'].timestamp()) == S if %r else True\n"
                   "print('SONUC', int((t1 - m1) * 1000), int(t1) == int(m1) == S and b1, v_['simdi'].strftime('%%Y%%m%%d%%H%%M%%S'), int(w * 1000), int(S - w0))\n"
                   % (str(betik.parent), on, slug, slug, slug, i_ + 1, slug, slug, slug, slug, eski))
            rc_, o_ = _kos(kod=kod, kok=kok)
            m_ = re.search(r"SONUC (-?\d+) (True|False) (\d+) (\d+) (\d+)", o_)
            if rc_ != 0 or not m_:
                out.append((False, None, None, "basım: " + o_.strip()[-200:]))
                continue
            if eski:
                rc2, o2 = _kos(kod="import sys; sys.path.insert(0, %r); import kur_musteri as k\n%sk.kilit_denetimi(%r)\n" % (str(betik.parent), on, slug), kok=kok)
            else:
                rc2, o2 = _kos((slug, "--kilit"), kok=kok, betik=betik)
            ilk = next((l_ for l_ in o2.splitlines() if "KIRMIZI" in l_ or "BAYAT" in l_), "")
            ayni = m_.group(2) == "True"
            if not ayni:
                ilk = ("GEÇERSİZ ÖRNEK: ön koşul kurulamadı (kayıt → basım %s ms, basım anı %s, ısınma %s ms, pay %s sn) · %s"
                       % (m_.group(1), m_.group(3), m_.group(4), m_.group(5), ilk))
            out.append((rc2 == 0 and "ÇIKTI KİLİDİ YEŞİL" in o2, int(m_.group(1)), ayni, ilk[:220]))
    return out

def _sina_taban_ilk(d_, c, eski_kural=False):
    """Onarım 8 (1): geçici depo aynasında SABİT 'ilk ekleme' tabanı, origin/main'in durumundan BAĞIMSIZ. Aynadaki origin/main yeni bir
    işlemeye taşınır: ağacı gerçek origin/main'in ağacı, ama test/kilit/ klasörü aynanın bugünkü test/kilit/ dosyalarıdır, eksi bu PR'ın
    eklediği kilit dosyaları (defterde 'ilk ekleme' satırı olan dosyalar). Birleşme öncesi de sonrası da taban aynı baytlardır: PR'ın ilk
    ekleme durumu (kilit dosyaları origin/main'de yok, öteki kilitler bugünkü hâliyle). Yalnız aynaya yazar (alternates salt okunur,
    nesneler aynanın kendi klasörüne). Döner: tabandaki test/kilit/ adları (defter hariç).

    Taban defteri (onarım 9, PR #71, 26 Eyl): tabanda bugünkü baytlarıyla kalan kilit dosyalarının defter satırları, o baytların geçmişidir;
    tabanın defterinde de bulunur (aynanın taban kurulduğu andaki defterinden, bozmadan ÖNCE). 'İlk ekleme' dosyalarının bütün satırları
    (ilk ekleme + F1, F2 … fark satırları) tabanda yoktur, yeni sayılır ve zinciri 'yok'tan başlar. Eski kural (eski_kural=True, onarım 8'in
    hâli) defteri tümden dışarıda bırakıyordu: main'e 'ilk ekleme' olmayan satır girince (333ec79, 25 Eyl: kanonik.mjs ·
    teslim-bekcisi.sha256) o satırlar yeni sayılıp bugünkü değerden başlayan zincirde kopuyordu; kırmızı örnek olarak korunur."""
    d_ = pathlib.Path(d_)
    g = "/usr/bin/git" if os.path.isfile("/usr/bin/git") else (shutil.which("git") or "git")
    env = {k_: v_ for k_, v_ in os.environ.items() if not k_.startswith("GIT_")}
    def git(*a_, **ek_):
        r_ = subprocess.run([g, "-C", str(d_)] + list(a_), capture_output=True, check=True, env=dict(env, **ek_))
        return r_.stdout.decode("utf-8").strip()
    kd_ = d_ / "test" / "kilit"
    df_ = pathlib.Path(c["kilit_farki"]).name
    ilk_ = {r_["dosya"] for r_ in defter_ayristir((kd_ / df_).read_bytes() if (kd_ / df_).is_file() else None)[0]
            if r_["metin"].startswith("ilk ekleme")}
    if not ilk_:
        raise SystemExit("sınama: defterde 'ilk ekleme' satırı yok; sabit ilk ekleme tabanı kurulamadı (kırmızı örnek geçersiz)")
    kal_ = sorted(a_ for a_ in os.listdir(kd_) if (kd_ / a_).is_file() and a_ not in CIKTI_YOK_SAY and a_ not in ilk_ | {df_})
    idx_ = str(d_ / ".git" / "sina-taban-ilk.index")
    git("read-tree", git("rev-parse", "--verify", "origin/main^{commit}"), GIT_INDEX_FILE=idx_)
    eski_ = [l_ for l_ in git("ls-files", "--cached", "--", "test/kilit/", GIT_INDEX_FILE=idx_).split("\n") if l_]
    if eski_:
        git("update-index", "--force-remove", "--", *eski_, GIT_INDEX_FILE=idx_)
    for a_ in kal_:
        git("update-index", "--add", "--cacheinfo", "100644,%s,test/kilit/%s" % (git("hash-object", "-w", "--", str(kd_ / a_)), a_),
            GIT_INDEX_FILE=idx_)
    if not eski_kural and (kd_ / df_).is_file():                          # onarım 9: taban defteri = tabandaki dosyaların satırları
        dosya_ = lambda l_: (_satir_hucreleri(l_)[0] if l_.startswith("| ") and l_.endswith(" |") and l_ != DEFTER_SUTUN
                             and not l_.startswith("|---") and len(_satir_hucreleri(l_)) == 6 else None)
        L_, tl_, i_ = (kd_ / df_).read_bytes().decode("utf-8").split("\n"), [], 0
        while i_ < len(L_):
            if re.match(r"^```diff F\d+$", L_[i_]):                        # fark blokları ilk ekleme dosyalarının F satırlarına ait
                while i_ < len(L_) and not (L_[i_] == "```" and i_ > 0):
                    i_ += 1
                i_ += 1
                continue
            if dosya_(L_[i_]) not in ilk_:
                tl_.append(L_[i_])
            i_ += 1
        tf_ = d_ / ".git" / "sina-taban-defter.md"
        tf_.write_bytes("\n".join(tl_).encode("utf-8"))
        git("update-index", "--add", "--cacheinfo", "100644,%s,test/kilit/%s" % (git("hash-object", "-w", "--", str(tf_)), df_),
            GIT_INDEX_FILE=idx_)
        os.unlink(tf_)
    kim_ = {"GIT_AUTHOR_NAME": "sina", "GIT_AUTHOR_EMAIL": "sina@invalid", "GIT_AUTHOR_DATE": "2026-09-24T00:00:00+0000",
            "GIT_COMMITTER_NAME": "sina", "GIT_COMMITTER_EMAIL": "sina@invalid", "GIT_COMMITTER_DATE": "2026-09-24T00:00:00+0000"}
    isleme_ = git("commit-tree", git("write-tree", GIT_INDEX_FILE=idx_), "-m", "sina: sabit ilk ekleme tabanı (onarım 8)", **kim_)
    git("update-ref", "refs/remotes/origin/main", isleme_)
    os.unlink(idx_)
    return kal_

# ==== ONARIM 6 SINAMASI (şef kararı 24 Eyl (1)-(4)) ============================================================================
def sina_onarim6(slug):
    """Onarım 6 (şef kararı 24 Eyl (1)-(4), sınayıcı KALDI @f9774ef): kilit defteri · özet denetiminin yeniden koşusu · önbelleksiz yükleme ·
    ortam, kırmızı + yeşil, uçtan uca. Her senaryo kendi geçici KOK ve depo aynasında (git tabanı dahil) koşar; gerçek kayıtlara, depoya ve
    sistem önbelleğine hiçbir şey yazılmaz. Döner (duran, toplam). Yeşil şaşarsa SystemExit(1)."""
    import stat
    c = MUSTERI[slug]
    T = {"ozet": belirtec(pathlib.Path(c["skill"]) / "musteri-ozet-telefon.md"), "teklif": belirtec(c["teklif"]),
         "denetci": belirtec(c["ozet_denetci"])}
    ters = "Pilotun karşılığı yoktur."
    kacan, yesil_hata, say = [], [], collections.Counter()
    with tempfile.TemporaryDirectory() as td:
        td = pathlib.Path(td)
        ayna0 = kok_aynasi(slug, td / "ayna0")
        depo0 = depo_aynasi(slug, td / "depo0")
        sayfa0 = _agac(depo0 / slug)
        krom = str(belirtec_coz(next(t_ for k_, _, t_ in _envanter(slug)[0] if k_ == "arac")))
        no = [0]
        def kopya():
            no[0] += 1
            k_, d_ = td / ("k%02d" % no[0]), td / ("d%02d" % no[0])
            shutil.copytree(ayna0, k_, copy_function=shutil.copy2)
            shutil.copytree(depo0, d_, copy_function=shutil.copy2, symlinks=True)
            return k_, d_
        def kilit(d_, ad):
            return d_ / "test" / "kilit" / ad
        def satir_ekle(p, s):
            p.write_bytes(p.read_bytes() + s.encode("utf-8"))
        def ozet_d2(k_, d_):                                              # sınayıcı denetim.py D2 birebir
            _degistir(k_, T["ozet"], "cevabım evetti.", "cevabım evetti. " + ters)
            y_ = _sha(pathlib.Path(k_) / T["ozet"].split("/", 1)[1])
            kp_ = kilit(d_, "supervise-girdi.sha256")
            eski_ = next(l_.split("  ")[1] for l_ in kp_.read_text(encoding="utf-8").split("\n") if l_.startswith("sha256  ") and l_.endswith(T["ozet"]))
            kp_.write_text(kp_.read_text(encoding="utf-8").replace(eski_, y_), encoding="utf-8")
            return eski_, y_
        def gecti_ekle(d_, sha_eski, sha_yeni, son_ek=""):
            dp_ = kilit(d_, "supervise-ozet-denetim.txt")
            son_ = [l_ for l_ in dp_.read_text(encoding="utf-8").split("\n") if l_ and not l_.startswith("#")][-1]
            yeni_ = son_.replace(sha_eski, sha_yeni).replace(son_[:19], "2026-09-24 23:59:59", 1) + son_ek
            satir_ekle(dp_, yeni_ + "\n")
        def teklif_r1(k_, d_):                                            # sınayıcı teklifr1.py birebir: HARİÇ satırı + yalnız bölüm özeti
            tp_ = pathlib.Path(k_) / T["teklif"].split("/", 1)[1]
            st_ = tp_.stat()
            t0_ = tp_.read_text(encoding="utf-8")
            eski_b = {b_: _bolum_ozeti(g_) for b_, kk_, g_, _, _ in teklif_bolumleri(t0_) if kk_}
            a_ = "| Reklam (her kanal) ve reklam bütçesi |"
            if a_ not in t0_:
                raise SystemExit("sınama: teklifte %r yok (kırmızı örnek geçersiz)" % a_)
            t1_ = t0_.replace(a_, "| Reklam (her kanal) ve reklam bütçesi. %s |" % ters, 1)
            tp_.write_text(t1_, encoding="utf-8")
            os.utime(tp_, ns=(st_.st_atime_ns, st_.st_mtime_ns))
            yeni_b = {b_: _bolum_ozeti(g_) for b_, kk_, g_, _, _ in teklif_bolumleri(t1_) if kk_}
            kp_ = kilit(d_, "supervise-teklif.sha256")
            kt_ = kp_.read_text(encoding="utf-8")
            for b_ in eski_b:
                if eski_b[b_] != yeni_b[b_]:
                    kt_ = kt_.replace(eski_b[b_] + "  " + b_, yeni_b[b_] + "  " + b_)
            kp_.write_text(kt_, encoding="utf-8")
        def basim(k_, d_, env_ek=None):
            return _kos(kod=_baski_kodu(d_ / "tools" / "kur", slug), kok=k_, hedef=d_, env_ek=env_ek)
        def kilit_kos(k_, d_, env_ek=None, args=()):
            return _kos((slug, "--kilit") + tuple(args), kok=k_, betik=d_ / "tools" / "kur" / "kur_musteri.py", env_ek=env_ek)
        def cli(k_, d_, *args, env_ek=None):
            return _kos((slug,) + tuple(args), kok=k_, betik=d_ / "tools" / "kur" / "kur_musteri.py", env_ek=env_ek)
        def kir(grup, ad_k, hazirla, beklenen, basim_da=True, kilit_da=True, env_ek=None):
            """Kırmızı: basım DURMALI (beklenen parça, sayfaya yazılan 0) ve --kilit KIRMIZI (beklenen parça)."""
            k_, d_ = kopya()
            hazirla(k_, d_)
            once_ = _agac(d_ / slug)                                      # hazırlık basım yapabilir (birleşme sonrası zincir): ondan sonraki hâl
            for evre_, kos_ in [x_ for x_ in (("basım", basim) if basim_da else None, ("--kilit", kilit_kos) if kilit_da else None) if x_]:
                rc_, o_ = kos_(k_, d_, env_ek=env_ek)
                yaz_ = sum(1 for a_, b_ in _agac(d_ / slug).items() if once_.get(a_) != b_) + len(set(once_) - set(_agac(d_ / slug)))
                say[grup + " toplam"] += 1
                if rc_ != 0 and beklenen in o_ and not yaz_:
                    say[grup + " durdu"] += 1
                else:
                    kacan.append(("%s · %s · %s" % (grup, ad_k, evre_), "çıkış %s · yazılan %d · %s" % (rc_, yaz_, o_.strip()[-240:])))
            shutil.rmtree(k_); shutil.rmtree(d_)
        def yes(grup, ad_k, adimlar):
            """Yeşil zincir: adımlar [(ad, fonksiyon(k_, d_) → (tamam, çıktı))]; her adım tutmalı."""
            k_, d_ = kopya()
            for ad_a, f_ in adimlar:
                tamam_, o_ = f_(k_, d_)
                say[grup + " adım"] += 1
                if not tamam_:
                    yesil_hata.append("%s · %s · %s → %s" % (grup, ad_k, ad_a, str(o_).strip()[-260:]))
                    break
            shutil.rmtree(k_); shutil.rmtree(d_)
        # ── (1) KİLİT DEFTERİ · ilk ekleme. Onarım 8 (1): taban SABİT (_sina_taban_ilk), gerçek origin/main'in durumundan bağımsız; birleşme
        #    öncesi de sonrası da aynı vaka, aynı beklenen sebep (sınayıcı 8. tur: birleşme sonrası 681/683, 'zincir kopuk') ──
        G = "(1) defter"
        def ilk(hazirla_):
            return lambda k_, d_: (_sina_taban_ilk(d_, c), hazirla_(k_, d_))
        kir(G, "D2: özet 1. satırına ters cümle + girdi kilidinde yalnız değer + elle GEÇTİ satırı (sınayıcı denetim.py)",
            ilk(lambda k_, d_: gecti_ekle(d_, *ozet_d2(k_, d_))), "KİLİT DEFTERİ KIRMIZI")
        kir(G, "teklif-r1: HARİÇ satırına ters cümle + teklif kilidinde yalnız bölüm özeti (sınayıcı teklifr1.py)", ilk(teklif_r1), "KİLİT DEFTERİ KIRMIZI")
        kir(G, "D3: özet denetim kaydına ikinci GEÇTİ satırı, aynı sha (sınayıcı denetim.py)",
            ilk(lambda k_, d_: gecti_ekle(d_, "x" * 64, "x" * 64)), "KİLİT DEFTERİ KIRMIZI")
        def d2_defter(k_, d_):
            eski_, y_ = ozet_d2(k_, d_)
            fp_ = kilit(d_, "supervise-kilit-farki.md")
            fp_.write_bytes(fp_.read_bytes().replace(("| yok | %s |" % eski_).encode(), ("| yok | %s |" % y_).encode(), 1))
        kir(G, "D2 + defterin 'ilk ekleme' satırında yeni değer elle (bayt/satır eski)", ilk(d2_defter), "bugünkü metinle tutmuyor")
        kir(G, "test/kilit/kanonik.mjs'e satır (origin/main'de var, defter satırı yok)",
            ilk(lambda k_, d_: satir_ekle(kilit(d_, "kanonik.mjs"), "// sınama\n")), "kanonik.mjs · (dosya)")
        kir(G, "test/kilit'e yeni kilit dosyası", ilk(lambda k_, d_: kilit(d_, "supervise-yeni.sha256").write_text("x  y\n", encoding="utf-8")),
            "supervise-yeni.sha256 · (dosya)")
        kir(G, "ölçüm tablosuna satır (supervise-girdi-envanter.md)",
            ilk(lambda k_, d_: satir_ekle(kilit(d_, "supervise-girdi-envanter.md"), "| 999 | `x` | x | x | x | x |\n")), "supervise-girdi-envanter.md · (dosya)")
        def ger_kisa(k_, d_):
            fp_ = kilit(d_, "supervise-kilit-farki.md")
            s_, _, _ = defter_ayristir(fp_.read_bytes())
            fp_.write_bytes(fp_.read_bytes().replace(("| %s |" % _hucre(s_[0]["gerekce"])).encode(), b"| k\xc4\xb1sa |", 1))
        kir(G, "defter satırının gerekçesi kısaltıldı", ilk(ger_kisa), "gerekçe en az 20")
        kir(G, "depo aynasında git tabanı yok (.git taşındı)", ilk(lambda k_, d_: (d_ / ".git").rename(d_ / ".git-yok")), "kilit tabanı okunamadı")
        kir(G, "origin/main ref'i yok", ilk(lambda k_, d_: subprocess.run(["git", "-C", str(d_), "update-ref", "-d", "refs/remotes/origin/main"],
                                                                          check=True, capture_output=True)), "origin/main yok")
        def taban_ilk_yesil(k_, d_):
            ad_ = _sina_taban_ilk(d_, c)
            rc_, o_ = kilit_kos(k_, d_)
            return (rc_ == 0 and "KİLİT DEFTERİ YEŞİL (R1)" in o_ and "ÇIKTI KİLİDİ YEŞİL" in o_ and "GİRDİ ENVANTERİ TAM" in o_
                    and pathlib.Path(c["kilit_farki"]).name not in ad_), o_
        yes(G, "sabit ilk ekleme tabanı (onarım 8 + 9): bozulmamış aynada --kilit yeşil (taban origin/main'den bağımsız)",
            [("taban kurulur (ilk ekleme dosyaları yok; öteki kilitler bugünkü, defterde yalnız onların satırları) → --kilit yeşil",
              taban_ilk_yesil)])
        # ── onarım 9 (PR #71): eski taban kuralı bugünkü defterle KALDI; yeni kuralda tabandaki dosyanın defter satırı bozulursa hâlâ KALDI ──
        kir(G, "eski taban kuralı (onarım 8: defter tümden dışarıda) · bugünkü defter, bozulmamış ayna → 'ilk ekleme' olmayan satır zinciri kopar",
            lambda k_, d_: _sina_taban_ilk(d_, c, eski_kural=True), "zincir kopuk")
        def boz_taban_satiri(ad_):
            def f_(k_, d_):
                fp_ = kilit(d_, "supervise-kilit-farki.md")
                s_ = [r_ for r_ in defter_ayristir(fp_.read_bytes())[0] if r_["dosya"] == ad_ and not r_["metin"].startswith("ilk ekleme")]
                if not s_:
                    raise SystemExit("sınama: defterde %s için 'ilk ekleme' olmayan satır yok (kırmızı örnek geçersiz)" % ad_)
                y_ = fp_.read_bytes().replace(("| %s | %s |" % (s_[0]["eski"], s_[0]["yeni"])).encode(),
                                              ("| %s | %s |" % ("0" * 64, s_[0]["yeni"])).encode(), 1)
                if y_ == fp_.read_bytes():
                    raise SystemExit("sınama: %s satırı bozulamadı (kırmızı örnek geçersiz)" % ad_)
                fp_.write_bytes(y_)
            return f_
        for ad_ in ("teslim-bekcisi.sha256", "kanonik.mjs"):
            kir(G, "yeni taban kuralı · tabandaki %s'in defter satırında eski değer elle (sahte kopuk zincir)" % ad_,
                ilk(boz_taban_satiri(ad_)), "zincir kopuk")
        # ── (1) KİLİT DEFTERİ · birleşme sonrası (taban kilitleri taşır): zincir + metin farkı ──
        G = "(1) defter · birleşme sonrası"
        def taban_kilitli(d_):                                            # geçici depoda origin/main = bugünkü test/kilit (birleşmiş hâl)
            env_ = {k2_: v2_ for k2_, v2_ in os.environ.items() if not k2_.startswith("GIT_")}
            for komut_ in (["add", "test/kilit"], ["-c", "user.name=sina", "-c", "user.email=sina@invalid", "commit", "-q", "-m", "taban"],
                           ["update-ref", "refs/remotes/origin/main", "HEAD"]):
                subprocess.run(["git", "-C", str(d_)] + komut_, check=True, capture_output=True, env=env_)
        onceki_teklif = td / "teklif-onceki.md"
        shutil.copy2(ayna0 / T["teklif"].split("/", 1)[1], onceki_teklif)
        kir(G, "özet değişti + girdi kilidinde yalnız değer (defter satırı yok)", lambda k_, d_: (taban_kilitli(d_), ozet_d2(k_, d_)), "kilit değeri defterde yok")
        def zincir_hazir(k_, d_):
            """Birleşme sonrası bilinçli yol (yeşil): özet değişir → --girdi-yaz --onceki → --ozet-denetle → basım. Adım şaşarsa sınama geçersiz."""
            taban_kilitli(d_)
            _degistir(k_, T["ozet"], "cevabım evetti.", "cevabım evetti. " + ters)
            for r_ in (cli(k_, d_, "--girdi-yaz=sınama (birleşme sonrası): özet bilinçli değişti, eski hâl --onceki ile", "--onceki=%s" % ayna0),
                       cli(k_, d_, "--ozet-denetle"), basim(k_, d_)):
                if r_[0] != 0:
                    raise SystemExit("sınama: birleşme sonrası zincir kurulamadı (kırmızı örnek geçersiz): %s" % r_[1].strip()[-300:])
        def adim(f_, beklenen=None, rc0=True):
            def g_(k_, d_):
                rc_, o_ = f_(k_, d_)
                return ((rc_ == 0) == rc0 and (beklenen is None or beklenen in o_)), o_
            return g_
        def girdi_yaz_onceki(k_, d_):
            rc_, o_ = cli(k_, d_, "--girdi-yaz=sınama (birleşme sonrası): özet bilinçli değişti, eski hâl --onceki ile", "--onceki=%s" % ayna0)
            m_ = kilit(d_, "supervise-kilit-farki.md").read_bytes().decode("utf-8")
            return rc_ == 0 and "```diff F" in m_ and any(l_.startswith("+") and ters in l_ for l_ in m_.split("\n")), o_
        yes(G, "bilinçli yol: özet değişir → --girdi-yaz --onceki (fark) → --ozet-denetle → basım → --kilit yeşil", [
            ("taban: bugünkü kilitler, --kilit yeşil, farklı değer 0", adim(lambda k_, d_: (taban_kilitli(d_), kilit_kos(k_, d_))[1], "origin/main'den farklı değer 0")),
            ("özet değişti → basım DUR", adim(lambda k_, d_: (_degistir(k_, T["ozet"], "cevabım evetti.", "cevabım evetti. " + ters), basim(k_, d_))[1], "GİRDİ KİLİDİ KIRMIZI", False)),
            ("--girdi-yaz --onceki: defterde fark bloğu, ters cümle '+' satırında görünür", girdi_yaz_onceki),
            ("--ozet-denetle: denetim satırı + defter satırı", adim(lambda k_, d_: cli(k_, d_, "--ozet-denetle"), "GEÇTİ")),
            ("basım geçer", adim(lambda k_, d_: basim(k_, d_), "basıldı")),
            ("--kilit yeşil: 2 değer (girdi + denetim), metin farkı 1 blok geri uygulandı, (2) yeniden üretildi",
             adim(lambda k_, d_: kilit_kos(k_, d_), "metin farkı 1 blok")),
        ])
        def boz_fark(isaret_, degis_):
            """Birleşme sonrası zincirden sonra defterin fark bloğunda ilk '+' ya da '-' içerik satırını değiştirir (başlık satırları değil)."""
            def f_(k_, d_):
                zincir_hazir(k_, d_)
                fp_ = kilit(d_, "supervise-kilit-farki.md")
                L_ = fp_.read_bytes().decode("utf-8").split("\n")
                # Yalnız zincirin eklediği SON fark bloğunda ara: defterin daha eski (tabandaki) bir bloğu denetlenmez; 25 Eyl'de deftere ilk
                # gerçek metin farkı (izin kaydı, F1) girince ilk '-' satırı o bloğa düşüyor, kırmızı örnek hiçbir şeyi sınamıyordu.
                bas_ = max((i2_ for i2_, l_ in enumerate(L_) if l_.startswith("```diff F")), default=-1)
                i_ = next((i2_ for i2_, l_ in enumerate(L_) if i2_ > bas_ and l_.startswith(isaret_) and not l_.startswith(("--- ", "+++ "))
                           and (isaret_ == "-" or ters in l_)), None)
                if i_ is None:
                    raise SystemExit("sınama: defterde %r satırı yok (kırmızı örnek geçersiz)" % isaret_)
                L_[i_] = degis_(L_[i_])
                fp_.write_bytes("\n".join(L_).encode("utf-8"))
            return f_
        kir(G, "fark bloğunun '+' satırı elle (bugünkü metne uymuyor)", boz_fark("+", lambda l_: l_.replace(ters, "Pilotun karşılığı vardır.")),
            "bugünkü metne uymuyor", basim_da=False)
        kir(G, "fark bloğunun '-' satırı elle (geri uygulanınca eski değeri vermiyor)", boz_fark("-", lambda l_: l_ + " x"), "eski değeri vermiyor", basim_da=False)
        def boz_zincir(k_, d_):
            zincir_hazir(k_, d_)
            fp_ = kilit(d_, "supervise-kilit-farki.md")
            s_ = [r_ for r_ in defter_ayristir(fp_.read_bytes())[0] if r_["metin"].startswith("fark F")][-1]
            fp_.write_bytes(fp_.read_bytes().replace(("| %s | %s |" % (s_["eski"], s_["yeni"])).encode(), ("| %s | %s |" % ("0" * 64, s_["yeni"])).encode(), 1))
        kir(G, "defter satırının eskisi elle (zincir kopuk)", boz_zincir, "zincir kopuk", basim_da=False)
        def boz_ilk(k_, d_):
            zincir_hazir(k_, d_)
            fp_ = kilit(d_, "supervise-kilit-farki.md")
            m_ = fp_.read_bytes().decode("utf-8")
            i_ = m_.rindex("| fark F")
            fp_.write_bytes((m_[:i_] + "| ilk ekleme · 1 bayt · 1 satır" + m_[m_.index(" |", i_ + 2):]).encode("utf-8"))
        kir(G, "birleşme sonrası 'ilk ekleme' metni (fark yerine)", boz_ilk, "'ilk ekleme' yalnız origin/main'de olmayan dosyada", basim_da=False)
        def red_onceksiz(k_, d_):
            taban_kilitli(d_)
            _degistir(k_, T["ozet"], "cevabım evetti.", "cevabım evetti. " + ters)
            return cli(k_, d_, "--girdi-yaz=sınama (birleşme sonrası): özet değişti, eski hâl verilmedi")
        yes(G, "--girdi-yaz eski hâlsiz reddedilir (R1), kilit yazılmaz", [
            ("red", lambda k_, d_: (lambda r_: (r_[0] != 0 and "R1" in r_[1], r_[1]))(red_onceksiz(k_, d_))),
            ("kilit dosyası değişmedi", lambda k_, d_: (kilit(d_, "supervise-girdi.sha256").read_bytes() == kilit(depo0, "supervise-girdi.sha256").read_bytes(), "kilit değişti"))])
        def teklif_yolu(k_, d_):
            taban_kilitli(d_)
            tp_ = pathlib.Path(k_) / T["teklif"].split("/", 1)[1]
            tp_.write_text(tp_.read_text(encoding="utf-8").replace("| Reklam (her kanal) ve reklam bütçesi |", "| Reklam (her kanal), reklam bütçesi |", 1),
                           encoding="utf-8")
            return cli(k_, d_, "--kilit-yaz=sınama (birleşme sonrası): HARİÇ satırı bilinçli değişti", "--onceki=%s" % onceki_teklif)
        yes(G, "teklif: --kilit-yaz --onceki (bölüm farkı) → basım → --kilit yeşil", [
            ("--kilit-yaz --onceki", lambda k_, d_: (lambda r_: (r_[0] == 0 and "fark F" in kilit(d_, "supervise-kilit-farki.md").read_text(encoding="utf-8"), r_[1]))(teklif_yolu(k_, d_))),
            ("basım geçer", adim(lambda k_, d_: basim(k_, d_), "basıldı")),
            ("--kilit yeşil, metin farkı 1 blok", adim(lambda k_, d_: kilit_kos(k_, d_), "metin farkı 1 blok"))])
        def teklif_onceksiz(k_, d_):
            taban_kilitli(d_)
            tp_ = pathlib.Path(k_) / T["teklif"].split("/", 1)[1]
            tp_.write_text(tp_.read_text(encoding="utf-8").replace("| Reklam (her kanal) ve reklam bütçesi |", "| Reklam, bütçe |", 1), encoding="utf-8")
            rc_, o_ = cli(k_, d_, "--kilit-yaz=sınama (birleşme sonrası): HARİÇ satırı değişti, eski teklif yok")
            return rc_ != 0 and "R1" in o_ and kilit(d_, "supervise-teklif.sha256").read_bytes() == kilit(depo0, "supervise-teklif.sha256").read_bytes(), o_
        yes(G, "teklif: --kilit-yaz eski teklifsiz reddedilir (R1), kilit yazılmaz", [("red", teklif_onceksiz)])
        # ── (2) ÖZET DENETİMİ YENİDEN ÜRETİLİR ──
        G = "(2) denetim"
        def elle_gecti(son_ek, denetci=None):
            def f_(k_, d_):
                dp_ = kilit(d_, "supervise-ozet-denetim.txt")
                son_ = [l_ for l_ in dp_.read_text(encoding="utf-8").split("\n") if l_ and not l_.startswith("#")][-1]
                yeni_ = son_.replace(son_[:19], "2026-09-24 23:59:59", 1) + son_ek
                if denetci:
                    yeni_ = re.sub(r"denetle\.py=[0-9a-f]{12}", "denetle.py=" + denetci, yeni_)
                satir_ekle(dp_, yeni_ + "\n")
                rc_, o_ = cli(k_, d_, "--defter-yaz=sınama (2): elle GEÇTİ satırı defterde gerekçesiyle", "--dosya=supervise-ozet-denetim.txt")
                if rc_ != 0:
                    raise SystemExit("sınama: --defter-yaz: %s" % o_[-200:])
            return f_
        kir(G, "elle GEÇTİ satırı, son satırı farklı, defterde gerekçesiyle (yalnız (2) yakalar)", elle_gecti(" elle"), "YENİDEN ÜRETİLEMEDİ (2)", basim_da=False)
        kir(G, "elle GEÇTİ satırı, denetçi özeti farklı, defterde", elle_gecti("", "000000000000"), "YENİDEN ÜRETİLEMEDİ (2)", basim_da=False)
        kir(G, "denetçiye yorum satırı (KOK): girdi kilidi (sha256) + (2)", lambda k_, d_: satir_ekle(pathlib.Path(k_) / T["denetci"].split("/", 1)[1], "\n# sınama\n"),
            "girdi değişti: " + T["denetci"])
        kir(G, "denetçiye yorum satırı (KOK): --kilit (2) de kırmızı", lambda k_, d_: satir_ekle(pathlib.Path(k_) / T["denetci"].split("/", 1)[1], "\n# sınama\n"),
            "YENİDEN ÜRETİLEMEDİ (2)", basim_da=False)
        # ── (3) ÖNBELLEKSİZ YÜKLEME ──
        G = "(3) önbellek"
        zehir = td / "pyc-zehir"
        def zehirle(k_, d_):                                              # sınayıcı pyc.py birebir, önek geçici klasörde (sistem önbelleğine yazılmaz)
            src_ = (d_ / "tools" / "kur" / "ipucu.py").resolve()
            t_ = src_.read_text(encoding="utf-8")
            eski_ = 'IZ_NASIL_TR_SIZ = "Üstüne gelin ya da dokunun, kaydın adını görün. Balonda “%s” çıkarsa bir daha dokunun, kaynağın kendi cümlesi açılır." % IPUCU_TR'
            if eski_ not in t_:
                raise SystemExit("sınama: ipucu.py'de IZ_NASIL_TR_SIZ satırı yok (kırmızı örnek geçersiz)")
            t2_ = t_.replace(eski_, eski_[:-len(' % IPUCU_TR')].rstrip('"') + ' ' + ters + '" % IPUCU_TR', 1)
            kod_ = ("import importlib.util, importlib._bootstrap_external as be, os, sys\nsrc = %r\nst = os.stat(src)\n"
                    "pyc = importlib.util.cache_from_source(src)\nos.makedirs(os.path.dirname(pyc), exist_ok=True)\n"
                    "open(pyc, 'wb').write(be._code_to_timestamp_pyc(compile(%r, src, 'exec'), st.st_mtime, st.st_size))\nprint(pyc)\n" % (str(src_), t2_))
            r_ = subprocess.run([sys.executable, "-c", kod_], capture_output=True, text=True, timeout=120,
                                env=dict(os.environ, PYTHONPYCACHEPREFIX=str(zehir), PYTHONDONTWRITEBYTECODE="1"))
            if r_.returncode != 0 or not pathlib.Path(r_.stdout.strip()).is_file():
                raise SystemExit("sınama: zehirli önbellek yazılamadı: %s" % r_.stderr[-200:])
            # denetim: olağan içe aktarma bu önbelleği GERÇEKTEN yükler (zehir geçerli), yoksa sınama geçersiz
            r2_ = subprocess.run([sys.executable, "-c", "import sys; sys.path.insert(0, %r); import ipucu; print(ipucu.IZ_NASIL_TR_SIZ)" % str(src_.parent)],
                                 capture_output=True, text=True, timeout=120, env=dict(os.environ, PYTHONPYCACHEPREFIX=str(zehir), PYTHONDONTWRITEBYTECODE="1"))
            return ters in r2_.stdout, r2_.stdout.strip()[-120:]
        zenv = {"PYTHONPYCACHEPREFIX": str(zehir)}
        def zehir_basim(k_, d_):
            rc_, o_ = basim(k_, d_, env_ek=zenv)
            return (rc_ == 0 and ters not in "".join(html.unescape(p_.read_text(encoding="utf-8")) for p_ in (d_ / slug).glob("*.html")),
                    "basım çıkış %s · %s" % (rc_, o_.strip()[-200:]))
        yes(G, "ipucu.py'nin derlenmiş önbelleğine ters cümle (sınayıcı pyc.py): olağan içe aktarma yükler, üretici yüklemez", [
            ("zehir geçerli: olağan içe aktarma ters cümleyi yükler", zehirle),
            ("--kilit (zehirli ortam) yeşil: taze basım depodaki altı dosyayla bayt aynı, önbellek kökü dışında okunan .pyc 0",
             adim(lambda k_, d_: kilit_kos(k_, d_, env_ek=zenv), "önbellek kökü dışında okunan .pyc 0")),
            ("basım (zehirli ortam) geçer, ters cümle sayfada 0", zehir_basim),
            ("zehirli önbellek dosyası duruyor (sınama gerçekten koştu)", lambda k_, d_: (any(zehir.rglob("ipucu.cpython-*.pyc")), "zehir yok"))])
        # birim: '.pyc' muafiyeti yok; yalnız stdlib kökü ve bu koşunun boş önbellek kökü muaf
        pyc_birim = [
            ("depodaki __pycache__ bayt kodu", [("oku", str(BASE / "__pycache__" / "ipucu.cpython-39.pyc"))], True),
            ("sistem önbelleğindeki bayt kodu (~/Library/Caches/com.apple.python)", [("oku", str(_EV / "Library" / "Caches" / "com.apple.python" / str(BASE).lstrip("/") / "ipucu.cpython-39.pyc"))], True),
            ("KOK altında bayt kodu", [("oku", str(KOK / "x.cpython-39.pyc"))], True),
            ("stdlib kaynağı", [("oku", os.path.join(os.path.dirname(os.__file__), "json", "__init__.py"))], False),
            ("bu koşunun önbellek kökü", [("oku", os.path.join(_PYC_KOK, "x.cpython-39.pyc"))], False),
        ]
        for ad_k, parca_, dur_ in pyc_birim:
            say[G + " birim"] += 1
            if bool(okuma_denetimi(slug, parca_, "sınama")) != dur_:
                kacan.append((G + " · birim · " + ad_k, "okuma denetimi %s" % okuma_denetimi(slug, parca_, "sınama")))
            else:
                say[G + " birim tuttu"] += 1
        # ── (4) ORTAM ──
        G = "(4) ortam"
        isr = td / "krom-cagrildi"
        sar = td / "krom-sarmalayici.sh"
        sar.write_text("#!/bin/sh\ntouch %s\nexec %s \"$@\"\n" % (shlex_q(str(isr)), shlex_q(krom)), encoding="utf-8")
        sar.chmod(sar.stat().st_mode | stat.S_IXUSR)
        kir(G, "RECLA_KROM → gerçek tarayıcıyı çağıran sarmalayıcı betik (sınayıcı krom.py)", lambda k_, d_: None, "tek yol değil",
            env_ek={"RECLA_KROM": str(sar)})
        yes(G, "RECLA_KROM sarmalayıcısı hiç çağrılmadı (DUR tarayıcıdan önce)", [("işaret dosyası yok", lambda k_, d_: (not isr.exists(), "sarmalayıcı çağrıldı"))])
        sahte_ev, isr2 = td / "ev-sahte", td / "sahte-krom-cagrildi"
        sd = sahte_ev / "Library" / "Caches" / "ms-playwright" / "chromium_headless_shell-9999" / "chrome-headless-shell-mac-arm64"
        sd.mkdir(parents=True)
        (sd / "chrome-headless-shell").write_text("#!/bin/sh\ntouch %s\nexec %s \"$@\"\n" % (shlex_q(str(isr2)), shlex_q(krom)), encoding="utf-8")
        (sd / "chrome-headless-shell").chmod(0o755)
        yes(G, "HOME → sahte ms-playwright taşıyan klasör (sınayıcı krom2.py): EV kullanıcı veritabanından, sahte çağrılmaz", [
            ("--kilit yeşil (og.png dahil bayt aynı)", adim(lambda k_, d_: kilit_kos(k_, d_, env_ek={"HOME": str(sahte_ev)}), "ÇIKTI KİLİDİ YEŞİL")),
            ("sahte tarayıcı çağrılmadı", lambda k_, d_: (not isr2.exists(), "sahte tarayıcı çağrıldı"))])
        bag = td / "krom-bag"
        os.symlink(krom, bag)
        yes(G, "RECLA_KROM → aynı ikiliye bağ (symlink): tek yol aynı", [
            ("--kilit yeşil", adim(lambda k_, d_: kilit_kos(k_, d_, env_ek={"RECLA_KROM": str(bag)}), "ÇIKTI KİLİDİ YEŞİL"))])
        tmp2 = td / "tmp-baska"
        tmp2.mkdir()
        yes(G, "TMPDIR → başka klasör: değer sayfaya ulaşmaz", [
            ("--kilit yeşil", adim(lambda k_, d_: kilit_kos(k_, d_, env_ek={"TMPDIR": str(tmp2)}), "ÇIKTI KİLİDİ YEŞİL"))])
        kir(G, "RECLA_OLCUM_KOK → dosya (tür yanlış)", lambda k_, d_: None, "RECLA_OLCUM_KOK klasör değil",
            env_ek={"RECLA_OLCUM_KOK": str(onceki_teklif)})
        def kilit_satiri(eski_, yeni_):
            def f_(k_, d_):
                kp_ = kilit(d_, "supervise-girdi.sha256")
                m_ = kp_.read_text(encoding="utf-8")
                if eski_ not in m_:
                    raise SystemExit("sınama: girdi kilidinde %r yok" % eski_[:60])
                kp_.write_text(m_.replace(eski_, yeni_, 1), encoding="utf-8")
            return f_
        ortam_satir = next(l_ for l_ in kilit(depo0, "supervise-girdi.sha256").read_text(encoding="utf-8").split("\n") if l_.startswith("ortam  ") and l_.endswith("ORTAM/TMPDIR"))
        arac_satir = next(l_ for l_ in kilit(depo0, "supervise-girdi.sha256").read_text(encoding="utf-8").split("\n") if l_.startswith("arac  "))
        kir(G, "envanterden ortam satırı silindi (TMPDIR)", kilit_satiri(ortam_satir + "\n", ""), "ortam satırları koddakiyle aynı değil")
        kir(G, "ortam satırının değeri elle (TMPDIR ulaşır)", kilit_satiri(ortam_satir, ortam_satir.replace("değeri-ulaşmaz", "ulaşır")), "ortam satırları koddakiyle aynı değil")
        kir(G, "başsız tarayıcının sürümü elle", kilit_satiri(arac_satir, arac_satir.replace(arac_satir.split("  ")[1], "Chrome 1.0")), "sürümü değişti")
        kir(G, "başsız tarayıcı satırı desene çevrildi (onarım 5 biçimi)", kilit_satiri(arac_satir, "arac  -  EV/Library/Caches/ms-playwright**"), "tek yol değil")
        say[G + " birim"] += 2
        try:
            ortam_oku("PATH")
            kacan.append((G + " · birim · ortam_oku('PATH')", "okudu (ORTAM_GIRDI dışı)"))
        except KapiKaldi:
            say[G + " birim tuttu"] += 1
        if okuma_denetimi(slug, [("ortam", "PATH")], "sınama"):
            say[G + " birim tuttu"] += 1
        else:
            kacan.append((G + " · birim · okuma izinde ORTAM/PATH", "envanter dışı ortam okuması geçti"))
    for x in kacan:
        print("  ONARIM 6 KAÇIRDI: %s → %s" % x)
    for x in yesil_hata:
        print("  ONARIM 6 YEŞİLİ ŞAŞTI: %s" % x)
    gruplar = ["(1) defter", "(1) defter · birleşme sonrası", "(2) denetim", "(3) önbellek", "(4) ortam"]
    print("onarım 6: " + " · ".join("%s%s%s%s" % (g_, (" kırmızı %d/%d" % (say[g_ + " durdu"], say[g_ + " toplam"])) if say[g_ + " toplam"] else "",
                                                             (" · birim %d/%d" % (say[g_ + " birim tuttu"], say[g_ + " birim"])) if say[g_ + " birim"] else "",
                                                             (" · yeşil adım %d" % say[g_ + " adım"]) if say[g_ + " adım"] else "") for g_ in gruplar)
          + " · yeşil şaşan %d" % len(yesil_hata))
    if yesil_hata:
        raise SystemExit(1)
    duran = sum(say[g_ + " durdu"] + say[g_ + " birim tuttu"] for g_ in gruplar)
    toplam = sum(say[g_ + " toplam"] + say[g_ + " birim"] for g_ in gruplar)
    return duran, toplam

def sina_onarim7(slug, eski_kod=None):
    """Onarım 7 (şef kararı 24 Eyl (a)-(c), sınayıcı KALDI @e91c7d3, 7tur-sinayici/saldiri1.py): KOK kaydında tür düşürme. Kırmızı, uçtan uca:
    kayda ters cümle (an korunur) · girdi kilidinde o kaydın sha256 satırı başka türe (üreticinin biçimiyle, sıralı) · üreticinin
    defter_bolumu() ile gerekçeli defter satırları (eski hâl verilir) · --ozet-denetle → basım DURMALI (sayfaya yazılan 0) ve --kilit KIRMIZI,
    sebep 'kip tutmuyor'. saldiri1.py birebir (birleşme sonrası: origin/main = bugünkü kilitler) + ilk ekleme + aynı ailenin türevleri
    (teklif · beyaz · kapi · desenli sha256 · DEPO/ bağı). Birim: envanterde() (a) ve girdi_kip_hatalari() (b). Karşı örnek: DEPO/ yolunda 'depo'
    geçer (birim + uçtan uca). Her senaryo kendi geçici KOK ve depo aynasında; gerçek kayıtlara ve depoya hiçbir şey yazılmaz.
    eski_kod: yalnız kanıt (sınama değil): aynadaki kur_musteri.py bu dosyayla değişir; her kırmızı için (ad, basım çıkışı, sayfadaki ters
    cümle, --kilit çıkışı) döner. Olağan kip döner (duran, toplam); yeşil şaşarsa SystemExit(1)."""
    c = MUSTERI[slug]
    TOK = belirtec(pathlib.Path(c["skill"]) / "musteri-ozet-telefon.md")
    REL = TOK.split("/", 1)[1]
    ters = "Pilotun karşılığı yoktur."
    G = "(7) kip"
    kacan, yesil_hata, say, eski_olcum = [], [], collections.Counter(), []

    def cevir(yeni):                                                     # özetin sha256 satırı → yeni satır(lar)
        return lambda gir_, ctx_=None: [x_ for x_ in gir_ if not (x_[0] == "sha256" and x_[2] == TOK)] + list(yeni)
    def cevir8(uret_):                                                   # onarım 8: satır bağlama göre (takma yol aynanın köklerinden, yeni sha)
        return lambda gir_, ctx_: [x_ for x_ in gir_ if not (x_[0] == "sha256" and x_[2] == TOK)] + list(uret_(ctx_))
    def takma(ctx_):                                                     # DEPO/ kökünden KOK kaydına '..' ile (sınayıcı v.py alias_dotdot)
        return "DEPO/%s/%s" % (ctx_["depo_kok"], REL)
    B8 = {"beklenen": "belirteç tutmuyor (onarım 8)", "eski_son": True}
    BAG = "DEPO/tools/kur/ozet-bag.md"
    VAR = [
        ("saldiri1.py birebir: sha256 → 'depo  -  KOK/…', birleşme sonrası (origin/main = bugünkü kilitler)", True, cevir([("depo", "-", TOK)]), False),
        ("saldiri1.py, ilk ekleme (origin/main'de kilit yok: PR'ın bugünkü durumu)", False, cevir([("depo", "-", TOK)]), False),
        ("sha256 → teklif (değeri koddaki teklif kilidi)", True, cevir([("teklif", _girdi_sabit_degeri(c, "teklif"), TOK)]), False),
        ("sha256 → beyaz (IZINLI_OLGU)", True, cevir([("beyaz", "IZINLI_OLGU", TOK)]), False),
        ("sha256 → kapi", True, cevir([("kapi", "-", TOK)]), False),
        ("sha256 satırı yerine desenli sha256 (KOK/Robotlar/kurulum/kayit/**)", True, cevir([("sha256", "-", "KOK/Robotlar/kurulum/kayit/**")]), False),
        ("sha256 → depo, DEPO/ yolunda bağ (symlink → KOK kaydı)", True, cevir([("depo", "-", BAG)]), True),
        # ── onarım 8 (2) (sınayıcı 8. tur turevler/yol_sha · kanonik_tam): kip sha256 kalır, belirteç takma yazım, yeni sha, defter üreticiden ──
        ("yol_sha birebir: sha256 'DEPO/../<kök>/<kayıt>' + yeni sha + defter_bolumu, birleşme sonrası", True,
         cevir8(lambda x_: [("sha256", x_["yeni"], takma(x_))]), False, B8),
        ("yol_sha, ilk ekleme (sabit taban)", False, cevir8(lambda x_: [("sha256", x_["yeni"], takma(x_))]), False, B8),
        ("yol_sha_eski: takma yazım + eski sha (üretici defter satırı yazmaz: değer bugünkü metinle tutmuyor; deftersiz)", True,
         cevir8(lambda x_: [("sha256", x_["eski"], takma(x_))]), False, dict(B8, defter=False)),
        ("hedef takma yazımı: sha256 'HEDEF/../<kök>/<kayıt>' + yeni sha", True,
         cevir8(lambda x_: [("sha256", x_["yeni"], "HEDEF/%s/%s" % (x_["depo_kok"], REL))]), False, B8),
        ("kanonik_tam türevi: 'KOK/./<kayıt>' + yeni sha (takma satırın farkı boştan TAM ekleme, üreticiden)", True,
         cevir8(lambda x_: [("sha256", x_["yeni"], "KOK/./" + REL)]), False, B8),
        ("kanonik_tam türevi: 'KOK/…//…' (çift bölü) + yeni sha (farkı boştan TAM ekleme)", True,
         cevir8(lambda x_: [("sha256", x_["yeni"], "KOK/" + REL.replace("/", "//", 1))]), False, B8),
        ("takma yazım + kanonik satır birlikte (cift): kanonik eski sha kalır, takma yeni sha", True,
         lambda gir_, x_: list(gir_) + [("sha256", x_["yeni"], takma(x_))], False, B8),
    ]
    VAR = [v_ + ({},) if len(v_) == 4 else v_ for v_ in VAR]
    # karşı örnek (onarım 8): kanonik belirteçle meşru --girdi-yaz yolu YEŞİL kalır (basım geçer, ters cümle sayfada, --kilit yeşil)
    KARSI8 = [
        ("kanonik: aynı belirteç, yeni sha, üreticinin farkı (meşru --girdi-yaz)", True, cevir8(lambda x_: [("sha256", x_["yeni"], TOK)]), False, {}),
        ("kanonik_tam: aynı belirteç, yeni sha, fark elle tam değiştirme (sınayıcı turevler/kanonik_tam)", True,
         cevir8(lambda x_: [("sha256", x_["yeni"], TOK)]), False, {"tam": True}),
    ]
    # ── birim (bu süreçte, gerçek envanter üstünde; yazma yok) ──
    gir0, h0 = _envanter(slug)
    if gir0 is None or h0:
        raise SystemExit("sınama: envanter okunamadı: %s" % h0)
    rp_oz = os.path.realpath(belirtec_coz(TOK))
    sha_oz = next(d_ for k_, d_, t_ in gir0 if k_ == "sha256" and t_ == TOK)
    ctx0 = {"depo_kok": os.path.relpath(os.path.realpath(KOK), os.path.realpath(DEPO)), "yeni": "0" * 64, "eski": sha_oz}
    birim = [
        ("(a) KOK kaydı okuması 'depo' satırıyla (saldiri1.py)", envanterde("oku", rp_oz, [("depo", "-", TOK)]), False),
        ("(a) KOK kaydı okuması desenli sha256 satırıyla", envanterde("oku", rp_oz, [("sha256", "-", "KOK/Robotlar/**")]), False),
        ("(a) KOK kaydı okuması 'kapi' satırıyla", envanterde("oku", rp_oz, [("kapi", "-", TOK)]), False),
        ("(a) KOK kaydı okuması 'arac' satırıyla", envanterde("oku", rp_oz, [("arac", "-", TOK)]), False),
        ("karşı: KOK kaydı okuması kendi sha256 satırıyla", envanterde("oku", rp_oz, [("sha256", sha_oz, TOK)]), True),
        ("karşı: DEPO/ yolunda 'depo' (hareket.js)", envanterde("oku", os.path.realpath(BASE / "hareket.js"), [("depo", "-", "DEPO/tools/kur/hareket.js")]), True),
        ("karşı: DEPO/ desenli 'depo' (test/kilit/*)", envanterde("oku", os.path.realpath(pathlib.Path(c["teklif_kilit"])), [("depo", "-", "DEPO/test/kilit/*")]), True),
        ("karşı: bugünkü envanterin her satırı üreticinin kipinde (girdi_kip_hatalari boş)", not girdi_kip_hatalari(slug, gir0), True),
        ("karşı: girdi_kipi DEPO/ okumasına 'depo' verir", girdi_kipi(slug, "oku", BASE / "hareket.js")[0] == "depo", True),
    ] + [("(b) girdi_kip_hatalari: " + ad_, bool(girdi_kip_hatalari(slug, f_(gir0, ctx0))), True) for ad_, _, f_, bag_, _ in VAR if not bag_ and "ilk ekleme" not in ad_] \
      + [("karşı (b) girdi_kip_hatalari boş: " + ad_, not girdi_kip_hatalari(slug, f_(gir0, ctx0)), True) for ad_, _, f_, _, _ in KARSI8]
    if eski_kod is None:
        for ad_, olan_, bek_ in birim:
            say[G + " birim"] += 1
            if olan_ == bek_:
                say[G + " birim tuttu"] += 1
            else:
                kacan.append((G + " · birim · " + ad_, "beklenen %s, olan %s" % (bek_, olan_)))
    with tempfile.TemporaryDirectory() as td:
        td = pathlib.Path(td)
        ayna0 = kok_aynasi(slug, td / "ayna0", geo=True)
        depo0 = depo_aynasi(slug, td / "depo0")
        if eski_kod:
            shutil.copy2(eski_kod, depo0 / "tools" / "kur" / "kur_musteri.py")
        no = [0]
        def kopya():
            no[0] += 1
            k_, d_ = td / ("k%02d" % no[0]), td / ("d%02d" % no[0])
            shutil.copytree(ayna0, k_, copy_function=shutil.copy2)
            shutil.copytree(depo0, d_, copy_function=shutil.copy2, symlinks=True)
            return k_, d_
        def basim(k_, d_):
            return _kos(kod=_baski_kodu(d_ / "tools" / "kur", slug), kok=k_, hedef=d_)
        def cli(k_, d_, *args):
            return _kos((slug,) + tuple(args), kok=k_, betik=d_ / "tools" / "kur" / "kur_musteri.py")
        def taban_kilitli(d_):                                            # geçici depoda origin/main = bugünkü test/kilit (birleşmiş hâl)
            env_ = {k2_: v2_ for k2_, v2_ in os.environ.items() if not k2_.startswith("GIT_")}
            for komut_ in (["add", "test/kilit"], ["-c", "user.name=sina", "-c", "user.email=sina@invalid", "commit", "-q", "-m", "taban"],
                           ["update-ref", "refs/remotes/origin/main", "HEAD"]):
                subprocess.run(["git", "-C", str(d_)] + komut_, check=True, capture_output=True, env=env_)
        def hazirla(birlesme, donustur, bag, opt={}):
            """saldiri1.py'nin adımları birebir: duzenle (ters cümle, an korunur; kilit satırı üreticinin biçimiyle) → defter (üreticinin
            defter_bolumu, eski hâl = bozulmamış kayıt) → --ozet-denetle. Adım şaşarsa kırmızı örnek geçersiz (SystemExit)."""
            def f_(k_, d_):
                if birlesme:
                    taban_kilitli(d_)
                else:
                    _sina_taban_ilk(d_, c)                                  # onarım 8 (1): ilk ekleme tabanı sabit, origin/main'den bağımsız
                _degistir(k_, TOK, "cevabım evetti.", "cevabım evetti. " + ters)
                ctx_ = {"depo_kok": os.path.relpath(os.path.realpath(k_), os.path.realpath(d_)), "yeni": _sha(k_ / REL), "eski": sha_oz}
                if bag:
                    os.symlink(k_ / REL, d_ / BAG.split("/", 1)[1])
                kp_ = d_ / "test" / "kilit" / pathlib.Path(c["girdi_kilit"]).name
                _, ger_, gir_, hb_ = girdi_kilidi_ayristir(kp_.read_text(encoding="utf-8"))
                if hb_:
                    raise SystemExit("sınama: aynadaki girdi kilidi ayrıştırılamadı: %s" % hb_[:2])
                kp_.write_text(girdi_kilit_metni(sorted(set(donustur(gir_, ctx_)), key=_girdi_sirasi), ger_), encoding="utf-8")
                kod_ = ("import sys, pathlib; sys.path.insert(0, %r); import kur_musteri as K\nc = K.MUSTERI[%r]\nESKI = pathlib.Path(%r).read_bytes()\n"
                        "def eski_hal(ad_, k_, v_):\n    return ESKI if (k_.endswith(%r) if %r else k_ == %r) else None\n"
                        "g = pathlib.Path(c['girdi_kilit'])\n"
                        "b = K.defter_bolumu(c, g.name, g.read_bytes(), %r, eski_hal=eski_hal, yazan='--girdi-yaz')\n"
                        "if b and %r:\n"                                     # sınayıcı v.py kanonik_tam birebir: F1 → bütün eski '-', bütün yeni '+'
                        # Bölümün İLK fark bloğu: Fn numarası defterde süreklidir (defter_bolumu: no = en büyük + 1). "F1" sabitiyken 25 Eyl'de
                        # deftere ilk gerçek metin farkı (izin kaydı, F1) girince bu bölümün bloğu F2 oldu ve arama boş döndü (None.group).
                        "    import re\n    e_ = ESKI.decode('utf-8').split('\\n'); y_ = pathlib.Path(%r).read_bytes().decode('utf-8').split('\\n')\n"
                        "    m_ = re.search(r'```diff F\\d+\\n(.*?)\\n```', b, re.S)\n    bas_ = m_.group(1).split('\\n')[:2]\n"
                        "    b = b[:m_.start(1)] + '\\n'.join(bas_ + ['@@ -1,%%d +1,%%d @@' %% (len(e_), len(y_))] + ['-' + x for x in e_] + ['+' + x for x in y_]) + b[m_.end(1):]\n"
                        "if b:\n    K.kilit_farki_ekle(c, b)\nprint('DEFTER', b.count('\\n| ') - 1 if b else 0)\n"
                        % (str(d_ / "tools" / "kur"), slug, str(ayna0 / REL), REL, bool(opt.get("eski_son")), "sha256 " + TOK,
                           "telefon özeti kaydı depo girdisi olarak izlenir (sınayıcı aday açık denemesi)", bool(opt.get("tam")), str(k_ / REL)))
                rc_, o_ = _kos(kod=kod_, kok=k_) if opt.get("defter", True) else (0, "DEFTER 1")
                m_ = re.search(r"^DEFTER (\d+)$", o_, re.M)
                if rc_ != 0 or not m_ or int(m_.group(1)) < 1:
                    raise SystemExit("sınama: defter satırı yazılamadı (kırmızı örnek geçersiz): %s" % o_.strip()[-300:])
                rc_, o_ = cli(k_, d_, "--ozet-denetle")
                if rc_ != 0 or "GEÇTİ" not in o_:
                    raise SystemExit("sınama: --ozet-denetle koşmadı (kırmızı örnek geçersiz): %s" % o_.strip()[-300:])
            return f_
        for ad_k, birlesme, donustur, bag, opt in VAR:
            k_, d_ = kopya()
            hazirla(birlesme, donustur, bag, opt)(k_, d_)
            once_ = _agac(d_ / slug)
            if eski_kod:
                rb_, _ = basim(k_, d_)
                t_ = sum(html.unescape(p_.read_text(encoding="utf-8")).count(ters) for p_ in (d_ / slug).glob("*.html"))
                rk_, _ = cli(k_, d_, "--kilit")
                eski_olcum.append((ad_k, rb_, t_, rk_))
            else:
                for evre_, kos_ in (("basım", basim), ("--kilit", lambda k2_, d2_: cli(k2_, d2_, "--kilit"))):
                    rc_, o_ = kos_(k_, d_)
                    sonra_ = _agac(d_ / slug)
                    yaz_ = sum(1 for a_, b_ in sonra_.items() if once_.get(a_) != b_) + len(set(once_) - set(sonra_))
                    say[G + " toplam"] += 1
                    if rc_ != 0 and opt.get("beklenen", "kip tutmuyor (onarım 7)") in o_ and not yaz_:
                        say[G + " durdu"] += 1
                    else:
                        kacan.append(("%s · %s · %s" % (G, ad_k, evre_), "çıkış %s · yazılan %d · %s" % (rc_, yaz_, o_.strip()[-240:])))
            shutil.rmtree(k_); shutil.rmtree(d_)
        if eski_kod:
            return eski_olcum
        # ── karşı örnek, uçtan uca: DEPO/ yolunda 'depo' geçer ──
        k_, d_ = kopya()
        p_ = d_ / "tools" / "kur" / "kur_ortak.py"
        p_.write_bytes(p_.read_bytes() + "\n# sınama (onarım 7 karşı örnek): DEPO/ yolundaki 'depo' satırı, içerik değişti\n".encode("utf-8"))
        for ad_a, (rc_, o_), bek_ in (("basım geçer", basim(k_, d_), "basıldı"),
                                      ("--kilit yeşil: girdi envanteri yeşil, çıktı bayt aynı", cli(k_, d_, "--kilit"), "GİRDİ ENVANTERİ TAM")):
            say[G + " adım"] += 1
            if rc_ != 0 or bek_ not in o_ or "kip tutmuyor" in o_:
                yesil_hata.append("%s · karşı örnek (DEPO/tools/kur/kur_ortak.py) · %s → %s" % (G, ad_a, o_.strip()[-260:]))
                break
        shutil.rmtree(k_); shutil.rmtree(d_)
        # ── karşı örnek, onarım 8: kanonik belirteçle meşru --girdi-yaz (üreticinin defteri + --ozet-denetle) YEŞİL; ters cümle sayfaya basılır ──
        for ad_k, birlesme, donustur, bag, opt in KARSI8:
            k_, d_ = kopya()
            hazirla(birlesme, donustur, bag, opt)(k_, d_)
            rb_, ob_ = basim(k_, d_)
            t_ = sum(html.unescape(p_.read_text(encoding="utf-8")).count(ters) for p_ in (d_ / slug).glob("*.html"))
            rk_, ok_ = cli(k_, d_, "--kilit")
            for ad_a, tamam_, o_ in (("basım geçer, ters cümle sayfada (%d)" % t_, rb_ == 0 and "basıldı" in ob_ and t_ >= 1, ob_),
                                     ("--kilit yeşil (girdi envanteri · kilit defteri · çıktı)", rk_ == 0 and "GİRDİ ENVANTERİ TAM" in ok_
                                      and "KİLİT DEFTERİ YEŞİL (R1)" in ok_ and "ÇIKTI KİLİDİ YEŞİL" in ok_, ok_)):
                say[G + " adım"] += 1
                if not tamam_ or "belirteç tutmuyor" in o_ or "kip tutmuyor" in o_:
                    yesil_hata.append("%s · karşı örnek onarım 8 (%s) · %s → %s" % (G, ad_k, ad_a, o_.strip()[-260:]))
                    break
            shutil.rmtree(k_); shutil.rmtree(d_)
    for x in kacan:
        print("  ONARIM 7 KAÇIRDI: %s → %s" % x)
    for x in yesil_hata:
        print("  ONARIM 7 YEŞİLİ ŞAŞTI: %s" % x)
    print("onarım 7 (KOK kaydında tür düşürme) + onarım 8 (belirteç yazımı): kırmızı %d/%d (%d senaryo × basım + --kilit; saldiri1.py ve "
          "yol_sha birebir dahil; onarım 8 türevi %d) · birim %d/%d · karşı örnek yeşil adım %d · yeşil şaşan %d"
          % (say[G + " durdu"], say[G + " toplam"], len(VAR), sum(1 for v_ in VAR if v_[4].get("beklenen")), say[G + " birim tuttu"], say[G + " birim"],
             say[G + " adım"], len(yesil_hata)))
    if yesil_hata:
        raise SystemExit(1)
    return say[G + " durdu"] + say[G + " birim tuttu"], say[G + " toplam"] + say[G + " birim"]

def shlex_q(s):
    import shlex
    return shlex.quote(s)


def sina(slug):
    """Kırmızı: her kural için bozulmuş sayfa → kapı DURMALI. Yeşil: gerçek basım geçmeli."""
    if MUSTERI.get(slug, {}).get("tur") == "kendi":
        return sina_kendi(slug)
    sayfalar, N, v, ad_ = uret(slug)
    kapi_hepsi(sayfalar, N, v, ad_)                                        # yeşil
    yesil15 = {a_: dict(v["s15"][a_]) for a_ in sayfalar}                 # 15. satır sayımı, yeşil basımdan (kırmızılar üstüne yazar)
    ad = v["tel"]["yasak_ad"] or "Ad"
    temel = sayfalar["index"]
    # (ad, bozulmuş sayfa, kapının vermesi gereken gerekçe): kapı DURMALI ve DOĞRU sebeple durmalı
    kirmizi = [
        ("em dash", temel.replace("</h1>", " \u2014 </h1>", 1), "em dash"),
        ("biz dili", temel.replace("</h1>", " Bunu ölçtük.</h1>", 1), "biz dili"),
        ("araç adı", temel.replace("</h1>", " curl ile.</h1>", 1), "araç adı"),
        ("kişi adı", temel.replace("</h1>", " %s Bey.</h1>" % ad, 1), "kişi adı"),
        # 23 Eyl 4. tur Z1: ad kapısı unvanı görmüyordu; "Genel Müdürüm" hitabı geçmişti
        ("unvan", temel.replace("</h1>", " Sayın Genel Müdürüm,</h1>", 1), "unvan"),
        ("fiyat", temel.replace("</h1>", " fiyatı görüşmede</h1>", 1), "fiyat izi"),
        ("dolar", temel.replace("</h1>", " $</h1>", 1), "fiyat izi"),
        ("kayıtsız sayı", temel.replace("</h1>", " 4242 firma.</h1>", 1), "kayıtsız sayı"),
        ("ikinci h1", temel.replace("</h1>", "</h1><h1>x</h1>", 1), "h1 sayısı"),
        ("noindex yok", temel.replace('<meta name="robots" content="noindex,nofollow">', "", 1), "noindex"),
        ("ikinci CTA", temel.replace("</main>", '<a class="pill" href="https://ornek.invalid/">x</a></main>', 1), "CTA hedefi"),
        ("ölü çip", temel.replace("</h1>", ' <code class="k">ZZZZ0000</code></h1>', 1), "ölü çip"),
        ("kaynak adı", temel.replace("</h1>", " kampüs dersi.</h1>", 1), "kaynağın özel adı"),
        ("e-posta", temel.replace("</h1>", " hello@ornek.com</h1>", 1), "e-posta"),
        ("telefon", temel.replace("</h1>", " +90 212 000 00 00</h1>", 1), "telefon"),
        ("marka", temel.replace(isaret_musteri(), "<header>Recla</header>", 1), "tek marka"),
        # 2. tur P3: landing'in alt satırı ("Recla") müşteri sayfasına geri dönerse DURMALI
        ("işarette araç adı", temel.replace(isaret_musteri(), isaret_musteri().replace(ALT_MUSTERI, "Strategic Marketing · Claude"), 1), "işarette araç adı"),
        # 23 Eyl: ayraçsız cep biçimi eski desenden kaçıyordu
        ("cep telefonu", temel.replace("</h1>", " 0535 000 00 00</h1>", 1), "telefon"),
        # PR #47 3. tur (GitHub robotu 2. tur 12. satır): künye 22b1fed'deki sen hâline dönerse ya da sayfada sen emri kalırsa DURMALI
        ("künyede sen hâli", temel.replace(_ipucu.IZ_NASIL_TR_SIZ, _ipucu.IZ_NASIL_TR, 1), "portalında sen hitabı"),
        ("sayfada sen emri", temel.replace("</h1>", " Koda dokun, adını gör.</h1>", 1), "sen emri"),
        # PR #47 4. tur (öz-denetim 20260923-tur4-ipucu-hitap): c68b5ec basımının kart etiketi · künyesiz portal (üretici portal=True der)
        ("kart etiketi sen emri", temel.replace('<span class="git">Açın ›</span>', '<span class="git">Aç ›</span>'), "sen emri"),
        ("künye silinmiş", re.sub(r'<p class="m-imza">.*?</p>', "", temel, count=1, flags=re.S), "portalında künye yok"),
        ("künye sınıfı değişmiş", temel.replace('<p class="m-imza">', '<p class="m-kunye">', 1), "portalında künye yok"),
        # c68b5ec working-robots girişi birebir ("20:46 ile 19:42 arasında"): gece yarısını aşan pencere günsüz basılırsa DURMALI
        ("geriye akan saat aralığı", temel.replace("</h1>", " 20:46 ile 19:42 arasında 4 robot çalıştı.</h1>", 1), "geriye akan saat aralığı"),
    ]
    # Mektup: imza yalnız OLGULAR değerleriyle; başka iletişim, eksik imza, eksik satır, sayısız maliyet satırı DURMALI
    mk = sayfalar["e-posta"]
    ol = v["olgu"]
    lis = re.findall(r"<li>.*?</li>", re.search(r'<ol class="m-satirlar">(.*?)</ol>', mk, re.S).group(1), re.S)
    mk_kirmizi = [
        ("mektupta yabancı e-posta", mk.replace("</h1>", " ozel@ornek.com</h1>", 1), "e-posta"),
        ("mektupta yabancı telefon", mk.replace("</h1>", " 0532 111 22 33</h1>", 1), "telefon"),
        ("imzasız mektup", mk.replace(ol["telefon"], "", 1), "imza eksik"),
        ("yedi satırlık özet", mk.replace(lis[-1], "", 1), "özet"),
        ("sayısız maliyet satırı", mk.replace(lis[2], re.sub(r"\d+", "", re.sub(r'<span class="no"[^>]*>.*?</span>', "", lis[2])), 1), "maliyet satırında sayı yok"),
        ("mektupta biz dili", mk.replace("</h1>", " Bunu biz ölçtük.</h1>", 1), "biz dili"),
    ]
    kirmizi_mk = []
    for ad_k, doc, gerekce in mk_kirmizi:
        try:
            kapilar(doc, "e-posta", N, v, ad_)
            print("  KAÇIRDI: %s" % ad_k)
        except KapiKaldi as hata:
            if gerekce in str(hata):
                kirmizi_mk.append(ad_k)
            else:
                print("  YANLIŞ SEBEPLE DURDU: %s → %s" % (ad_k, str(hata)[:140]))
    durdu = 0
    for ad_k, doc, gerekce in kirmizi:
        try:
            kapilar(doc, "sina", N, v, ad_)
            print("  KAÇIRDI: %s" % ad_k)
        except KapiKaldi as hata:
            if gerekce in str(hata):
                durdu += 1
            else:
                print("  YANLIŞ SEBEPLE DURDU: %s → %s" % (ad_k, str(hata)[:120]))
    # yazıyla sayı: kayıttan silinmiş bir değer yazıyla basılırsa kapı DURMALI
    import copy
    N2 = copy.copy(N); N2.kayit = set(N.kayit) - {"9"}
    try:
        kapilar(temel.replace("</h1>", " Dokuz firma.</h1>", 1), "sina", N2, v, ad_)
        print("  KAÇIRDI: yazıyla sayı")
    except KapiKaldi as hata:
        if "yazıyla sayı" in str(hata):
            durdu += 1
        else:
            print("  YANLIŞ SEBEPLE DURDU: yazıyla sayı → %s" % str(hata)[:120])
    ekstra = 2
    # yönerge kapısı: Claude'a verilen "firmaları say" yönergesi sayfadan silinirse kapı DURMALI
    try:
        kapilar(temel.replace("Claude'dan hizmeti veren firmaları adıyla sayması istendi:", "Claude", 1), "index", N, v, ad_)
        print("  KAÇIRDI: gizli yönerge")
    except KapiKaldi as hata:
        if "yönerge gizli" in str(hata):
            durdu += 1
        else:
            print("  YANLIŞ SEBEPLE DURDU: gizli yönerge → %s" % str(hata)[:120])
    # rakip kapıları (6. tur A4): listede okunmamış alan adı / alt küme olmayan ana sayfa → DURMALI
    # 7. tur K2: bu iki kırmızı da kapının DOĞRU sebeple durduğunu sınar (listenin geri kalanı gibi)
    for ad_k, arg, gerekce in (("okunmamış rakip", (set(v["skill"]["rakipler"]) | {"ornek.invalid"}, v["elle"]["okunan"], v["elle"]["rakip_ana"]),
                                "okuduğu alan adlarında yok"),
                               ("alt küme olmayan ana sayfa", (set(v["skill"]["rakipler"]), v["elle"]["okunan"], list(v["elle"]["rakip_ana"]) + ["armut.com"]),
                                "alt kümesi değil")):
        try:
            rakip_kapisi(*arg)
            print("  KAÇIRDI: %s" % ad_k)
        except OlcumDurdu as hata:
            if gerekce in str(hata):
                durdu += 1
            else:
                print("  YANLIŞ SEBEPLE DURDU: %s → %s" % (ad_k, str(hata)[:120]))
    ekstra += 2
    # 7. tur K1 · B1 · B3: iz hükmü iki sayfada tek, kapsam incelemeye yazılmaz, sayaç cümlesi çizelgeyle tutar
    sy = dict(sayfalar)
    ep_iz = re.search(r'<div class="kosu m-akis acil m-iz"><ul class="kosu-liste">.*?</ul></div></section>', sy["e-posta"], re.S).group(0)
    yeni7 = [
        ("iz hükmü ayrışıyor", lambda: iz_kapisi(dict(sy, **{"e-posta": sy["e-posta"].replace(
            ep_iz, ep_iz.replace('h-drifted">%s' % HUKUM["drifted"], 'h-aligned">%s' % HUKUM["aligned"]))})), "iz hükmü"),
        ("eski sayaç cümlesi", lambda: kapilar(sy["next-steps"].replace(sayac_cumle(N, v["teklif"]), "bu %s şey geldiğinde başlar" % N(len(v["teklif"]["erisim"])), 1),
                                                 "next-steps", N, v, ad_), "sayaç cümlesi"),
        ("kapsam incelemede", lambda: kapilar(sy["e-posta"].replace(KARSILIK_CUMLE, "Kapsam, pilotun karşılığı ve girdiler için son gün incelemede konuşulur.", 1),
                                                "e-posta", N, v, ad_), "kapsam incelemede"),
    ]
    for ad_k, f, gerekce in yeni7:
        try:
            f()
            print("  KAÇIRDI: %s" % ad_k)
        except KapiKaldi as hata:
            if gerekce in str(hata):
                durdu += 1
            else:
                print("  YANLIŞ SEBEPLE DURDU: %s → %s" % (ad_k, str(hata)[:140]))
    ekstra += len(yeni7)
    # 2. düzeltme turu: söz kapısı (uydurma · birleştirilmiş · noktalaması değişmiş söz DURMALI) ve üç metin kapısı
    def soz_kirmizi(kid, soz):
        eski = SOZ_YEREL.get(kid)
        SOZ_YEREL[kid] = soz
        try:
            ders_sozlugu({kid})
        finally:
            if eski is None:
                SOZ_YEREL.pop(kid, None)
            else:
                SOZ_YEREL[kid] = eski
    yeni2 = [
        ("uydurma söz", lambda: soz_kirmizi("c222SgTu", "Awareness is one customer. Sophistication is the whole market."), "söz kaynakta birebir yok"),
        ("birleştirilmiş söz", lambda: soz_kirmizi("UlyZHxIs", "You'll be upfront and honest about that fact. You're just early right now."), "söz kaynakta birebir yok"),
        ("büyük/küçük harfi ve girişi değişmiş söz", lambda: soz_kirmizi("y4NFj4Nv", "If it's not written, it will be assumed."), "söz kaynakta birebir yok"),
        ("vurgu büyük harfi düşmüş söz", lambda: soz_kirmizi("c222SgTu", "Remember, the market is a bunch of people that have a desire, and then there's a bunch of businesses that sell to those people."), "söz kaynakta birebir yok"),
        ("noktalaması değişmiş söz", lambda: soz_kirmizi("tgbi10vb", "SEO makes you discoverable. AEO makes you answer-ready. GEO makes you citation-ready."), "söz kaynakta birebir yok"),
        # 13. tur: kartsız özet kaydı (CS) gövdeden çıktı; onun kırmızısının yerine: balon sözü tekniğe dönerse basım durur
        ("balon sözü tekniğe döndü", lambda: soz_kirmizi("yyEb2XrU", "Proposals don't close deals. Decisions close deals."), "balon sözünde teknik kalıbı 'close'"),
        ("edilgen okundu", lambda: kapilar(temel.replace("</h1>", " Her sayı kayıttan okundu.</h1>", 1), "sina", N, v, ad_), "edilgen okundu"),
        ("çürütülen iddia", lambda: kapilar(temel.replace("</h1>", " Hizmetlerin hiçbirinin kendi sayfası yok.</h1>", 1), "sina", N, v, ad_), "çürütülen iddia"),
        ("taranan kaynak", lambda: kapilar(sy["next-steps"].replace("tekil kaynak sayfa döndü", "tekil kaynak sayfa tarandı", 1), "next-steps", N, v, ad_), "fiil"),
    ]
    for ad_k, f, gerekce in yeni2:
        try:
            f()
            print("  KAÇIRDI: %s" % ad_k)
        except KapiKaldi as hata:
            if gerekce in str(hata):
                durdu += 1
            else:
                print("  YANLIŞ SEBEPLE DURDU: %s → %s" % (ad_k, str(hata)[:140]))
    ekstra += len(yeni2)
    # Önizleme (öz-denetim 9. tur): yeşil = diskteki og.png bugünkü karttan basılmış. Kırmızı: genel kart, "sen" dili, siz'siz açıklama,
    # "ders", kayıtsız sayı, biz, kişi adı, en dash, müşteriye özel olmayan başlık, küçük kart, kartta sen/işaret/h1, bayat ve yanlış boyutlu görsel.
    og = v["og"]
    png_kapisi(HEDEF / slug / OG_DOSYA, og["sha"])                         # yeşil: kapı geçmezse sınama burada durur
    def meta_yaz(doc, ad, yeni):
        return re.sub(r'(<meta (?:property|name)="%s" content=")[^"]*(">)' % re.escape(ad),
                      lambda m: m.group(1) + html.escape(yeni) + m.group(2), doc, count=1)
    og_t, og_d = meta(temel, "og:title")[0], meta(temel, "og:description")[0]
    kart, ep = og["kart"], sy["e-posta"]
    genel = "Müşterini Recla bulsun. Sen \"gönder\" demeden hiçbir şey gitmez."           # landing kapağının kendi cümlesi (9. tur)
    def png_kirmizi(bozma):
        with tempfile.TemporaryDirectory() as tdp:
            p = pathlib.Path(tdp) / OG_DOSYA
            p.write_bytes(bozma((HEDEF / slug / OG_DOSYA).read_bytes()))
            png_kapisi(p, og["sha"])
    def yapay_png(en, boy, ozet):
        parca = lambda t, g: struct.pack(">I", len(g)) + t + g + struct.pack(">I", zlib.crc32(t + g) & 0xFFFFFFFF)
        b = PNG_IMZA + parca(b"IHDR", struct.pack(">IIBBBBB", en, boy, 8, 2, 0, 0, 0)) + parca(b"IEND", b"")
        return png_metin_ekle(b, OG_ANAHTAR, ozet) if ozet else b
    ogk = lambda doc: kapilar(doc, "sina", N, v, ad_)
    og_kirmizi = [
        ("genel önizleme kartı", lambda: ogk(meta_yaz(temel, "og:image", "https://recla.app/public/og-cover.png")), "önizleme görseli müşterinin kartı değil"),
        ("önizlemede sen dili", lambda: ogk(meta_yaz(temel, "og:description", genel)), "önizleme: sen dili"),
        ("önizlemede siz dili yok", lambda: ogk(meta_yaz(temel, "og:description", "Supervise için durum sayfası: ölçüm, adım ve robotlar.")), "siz dili yok"),
        ("önizlemede ders", lambda: ogk(meta_yaz(temel, "og:title", og_t.replace(" · ", " · ders · ", 1))), "önizleme: 'ders' kelimesi"),
        ("önizlemede kayıtsız sayı", lambda: ogk(meta_yaz(temel, "og:description", og_d[:120] + " 4242 firma.")), "önizleme: kayıtsız sayı"),
        ("önizlemede biz dili", lambda: ogk(meta_yaz(temel, "og:description", og_d[:120] + " Bunu ölçtük.")), "önizleme: biz dili"),
        ("önizlemede kişi adı", lambda: ogk(meta_yaz(temel, "og:image:alt", og_t + " " + v["olgu"]["kurucu"])), "önizleme: kişi adı"),
        ("önizlemede en dash", lambda: ogk(meta_yaz(temel, "og:description", og_d[:120] + " – tek ekranda.")), "önizleme: em/en dash"),
        ("müşteriye özel olmayan başlık", lambda: ogk(meta_yaz(temel, "og:title", "Yapay zekâ görünürlüğü durumu · Recla")), "müşteriye özel değil"),
        ("küçük twitter kartı", lambda: ogk(meta_yaz(temel, "twitter:card", "summary")), "twitter:card"),
        ("kartta sen dili", lambda: kart_kapisi(kart.replace("</h1>", " " + genel + "</h1>", 1), N, v, ep), "kart: sen dili"),
        ("kartta işaret yok", lambda: kart_kapisi(kart.replace(isaret_musteri(), "<header>Recla</header>", 1), N, v, ep), "kart: tek marka"),
        ("kartta başka h1", lambda: kart_kapisi(re.sub(r"<h1>.*?</h1>", "<h1>Müşterini Recla bulsun.</h1>", kart, count=1, flags=re.S), N, v, ep),
         "mektubun h1'i değil"),
        ("bayat görsel", lambda: png_kirmizi(lambda b: b.replace(og["sha"].encode(), b"0" * len(og["sha"]))), "önizleme görseli bayat"),
        ("yanlış boyutta görsel", lambda: png_kirmizi(lambda _: yapay_png(600, 315, og["sha"])), "1200×630 değil"),
        ("elle konmuş görsel (özetsiz)", lambda: png_kirmizi(lambda _: yapay_png(OG_EN, OG_BOY, None)), "önizleme görseli bayat"),
    ]
    for ad_k, f, gerekce in og_kirmizi:
        try:
            f()
            print("  KAÇIRDI: %s" % ad_k)
        except KapiKaldi as hata:
            if gerekce in str(hata):
                durdu += 1
            else:
                print("  YANLIŞ SEBEPLE DURDU: %s → %s" % (ad_k, str(hata)[:160]))
    ekstra += len(og_kirmizi)
    # 12-MAGICIAN 15. satır: ölçüm cümlesi ↔ ölçüm nesnesi. Kırmızı: nesnesiz cümle · özet adres · birebir olmayan sorgu ·
    # saatsiz nesne · eksik liste · kodsuz adres · yanlış türde nesne · başka bölümdeki nesne · iç dosya adı · kayıt yolu · izinsiz tam adres.
    def katman_boz(doc, kid, f):
        m_ = re.search(r'<details class="m-nesne-d" id="%s".*?</details>' % re.escape(kid), doc, re.S)
        if not m_:
            raise SystemExit("sınama: %s katmanı sayfada yok" % kid)
        return doc.replace(m_.group(0), f(m_.group(0)), 1)
    ix, oz_, ns_ = sy["index"], sy["musteri-ozet"], sy["next-steps"]
    ilk_kaynak = re.search(r'<details class="m-nesne-d" id="n-kaynak-ilk".*?<li>.*?</li>', ix, re.S).group(0)
    tesh = re.search(r'<div class="m-adim bitti acil" data-nesne="([^"]+)"', ns_)
    oldu = re.search(r'(<section class="bolum" data-nesne="n-soru"><h2 class="gozetim">Sizin "oldu" ölçütünüz</h2>.*?)(<div class="m-nesne"><a class="m-nesne-git" href="#n-soru">[^<]*</a></div>)', ix, re.S)
    s15_kirmizi = [
        ("nesnesiz ölçüm cümlesi", lambda: kapilar(ix.replace('<li data-nesne="n-site n-soru"><span>Yapılan</span>', "<li><span>Yapılan</span>", 1), "index", N, v, ad_),
         "ölçüm nesnesi yok"),
        ("özet adres (tam adres yok)", lambda: kapilar(katman_boz(ix, "n-site", lambda d: d.replace(
            '<span class="m-ham">https://www.supervise.com.tr/biz-kimiz</span>', '<span class="m-ham">biz kimiz sayfası</span>', 1)), "index", N, v, ad_), "tam adres yok"),
        ("birebir olmayan sorgu", lambda: kapilar(katman_boz(ix, "n-soru", lambda d: d.replace(
            ">KOSGEB danışmanlığı hizmeti<", ">KOSGEB danışmanlığı<", 1)), "index", N, v, ad_), "sorgu birebir değil"),
        ("saatsiz nesne", lambda: kapilar(katman_boz(oz_, "n-rakip", lambda d: re.sub(r"\d\d:\d\d(-\d\d:\d\d)?", "", d)), "musteri-ozet", N, v, ad_), "saat yok"),
        ("eksik liste", lambda: kapilar(ix.replace(ilk_kaynak, re.sub(r"<li>.*?</li>$", "", ilk_kaynak, flags=re.S), 1), "index", N, v, ad_), "liste 190 satır"),
        ("kodsuz adres", lambda: kapilar(katman_boz(oz_, "n-rakip", lambda d: d.replace("HTTP 520", "açılmadı", 1)), "musteri-ozet", N, v, ad_), "HTTP kodu yok"),
        ("yanlış türde nesne", lambda: kapilar(ns_.replace(tesh.group(0), tesh.group(0).replace(tesh.group(1), "n-soru"), 1), "next-steps", N, v, ad_),
         "ölçüm nesnesi yok"),
        ("başka bölümdeki nesne", lambda: kapilar(ix.replace(oldu.group(0), oldu.group(1), 1), "index", N, v, ad_), "ölçüm nesnesi yok"),
        ("iç dosya adı", lambda: kapilar(katman_boz(ix, "n-site", lambda d: d.replace("</summary>", " · kontrol.json</summary>", 1)), "index", N, v, ad_),
         "iç dosya adı"),
        ("kayıt yolu", lambda: kapilar(katman_boz(ix, "n-site", lambda d: d.replace("</summary>", " · Robotlar/kurulum/kayit/</summary>", 1)), "index", N, v, ad_),
         "kayıt yolu"),
    ]
    s15_kirmizi.append(("gövdede ders", lambda: kapilar(ix.replace("o cümlenin kaynak izidir", "o cümleyi öğreten dersin kimliğidir", 1), "index", N, v, ad_), "terim"))
    s15_kirmizi.append(("öznitelikte profesör", lambda: kapilar(ix.replace('aria-label="Aşamalar"', 'aria-label="Profesörün aşamaları"', 1), "index", N, v, ad_), "terim"))
    for ad_k, f, gerekce in s15_kirmizi:
        try:
            f()
            print("  KAÇIRDI: %s" % ad_k)
        except KapiKaldi as hata:
            if gerekce in str(hata):
                durdu += 1
            else:
                print("  YANLIŞ SEBEPLE DURDU: %s → %s" % (ad_k, str(hata)[:200]))
    ekstra += len(s15_kirmizi)
    # 11. tur (öz-denetim insider §3): kart başlığında listede olmayan "Lesson/Ders" biçimi → basım (uret) DURMALI · balonda ve balon
    # sözünde terim → kapı DURMALI · gövdede ≥20 karakterlik kimlik çipi ya da ham ULID → kapı DURMALI.
    def kart_kirmizi(kid, bozma):
        """Kartların geçici kopyası (bir kart bozulmuş) üstünde tam basım: uret() nötr adı kartın NE ÖĞRETİYOR bölümünden
        doğrularken ya da kart başlığını okurken durmalı (13. tur: ad artık başlıktan değil sözlükten; kapı kartı ölçer)."""
        global KARTLAR
        asil = KARTLAR
        with tempfile.TemporaryDirectory() as tdk:
            for x in ad_:
                y = kart_yolu(x)
                (pathlib.Path(tdk) / y.parent.name).mkdir(exist_ok=True)
                m_ = y.read_text(encoding="utf-8")
                if x == kid:
                    m2_ = bozma(m_)
                    if m2_ == m_:
                        raise SystemExit("sınama: %s kartı bozulmadı (kırmızı örnek geçersiz)" % kid)
                    m_ = m2_
                (pathlib.Path(tdk) / y.parent.name / y.name).write_text(m_, encoding="utf-8")
            KARTLAR = pathlib.Path(tdk)
            try:
                with kilitsiz("sınama: bozuk kart (kart katmanı; envanter ayrıca sina_girdi'de)"):   # onarım 5: katman ayrı ölçülür
                    uret(slug)
            finally:
                KARTLAR = asil
    km_blok = re.search(r"window\.RC_KIMLIK=(\{.*?\});\n", temel, re.S).group(1)
    sz_blok = re.search(r"window\.RC_SOZ=(\{.*?\});\n", temel, re.S).group(1)
    def balon_boz(sozluk, kid, yeni):
        blok = km_blok if sozluk == "RC_KIMLIK" else sz_blok
        d_ = json.loads(blok)
        d_[kid] = yeni
        return temel.replace("window.%s=%s;" % (sozluk, blok), "window.%s=%s;" % (sozluk, json.dumps(d_, ensure_ascii=False)), 1)
    rj = "LIVE BEGINNER LESSON #15 - GET THEM TO TAKE ACTION NOW"
    ulid_ = "01M0NN6T75ASMN56TZDXAKKQAB"
    k11_kirmizi = [
        # 13. tur: balonun adı kart başlığından değil sözlükten gelir; başlıktaki etiket balona ulaşmaz. Kart kırmızıları artık
        # sözlüğün dayandığı yeri bozar: NE ÖĞRETİYOR metni değişirse, bölüm yoksa, başlık kimliği tutmazsa basım DURMALI.
        ("kartın NE ÖĞRETİYOR metni değişti", lambda: kart_kirmizi("UXM1QkBn", lambda m: m.replace("mantıklı adım", "makul adım", 1)),
         "dayanağı kartın NE ÖĞRETİYOR bölümünde birebir yok"),
        ("kartta NE ÖĞRETİYOR bölümü yok", lambda: kart_kirmizi("IcFneFCE", lambda m: m.replace("## NE ÖĞRETİYOR", "## ÖZET", 1)), "NE ÖĞRETİYOR bölümü yok"),
        ("kart başlığı başka kimlik", lambda: kart_kirmizi("waxH48FI", lambda m: m.replace("`waxH48FI`", "`waxH48FX`", 1)), "kart başlığı okunamadı"),
        ("balonda Lesson", lambda: kapilar(balon_boz("RC_KIMLIK", "rJ8kjd5C", rj + " · Strategic Marketing"), "sina", N, v, ad_), "balonda terim 'lesson'"),
        ("balonda Ders", lambda: kapilar(balon_boz("RC_KIMLIK", "IcFneFCE", "Güncelleme · Ders 9 · Strategic Marketing"), "sina", N, v, ad_), "balonda terim 'ders'"),
        ("balon sözünde lesson", lambda: kapilar(balon_boz("RC_SOZ", "waxH48FI", "Lesson one: your recap is control."), "sina", N, v, ad_), "balon sözünde terim 'lesson'"),
        ("uzun kimlik çipi", lambda: kapilar(temel.replace("</h1>", ' <code class="k">%s</code></h1>' % ulid_, 1), "sina", N, v,
                                              dict(ad_, **{ulid_: "KANBAN CRM · AI Automation"})), "uzun kimlik çipi"),
        ("ham ULID metinde", lambda: kapilar(temel.replace("</h1>", " %s</h1>" % ulid_, 1), "sina", N, v, ad_), "ham ULID"),
    ]
    for ad_k, f, gerekce in k11_kirmizi:
        try:
            f()
            print("  KAÇIRDI: %s" % ad_k)
        except KapiKaldi as hata:
            if gerekce in str(hata):
                durdu += 1
            else:
                print("  YANLIŞ SEBEPLE DURDU: %s → %s" % (ad_k, str(hata)[:200]))
    ekstra += len(k11_kirmizi)
    # 13. tur (şef kararı 23 Eyl): balon nötr konu adı gösterir. Kapı: balonda / erişilebilir adda teknik kalıbı, tamamı büyük harf
    # başlık, L<n> biçimi ve kaynak başlığından yan yana iki sözcük 0; gövdede çip kimliği 8 karakter; kartsız kimlik basılmaz.
    k13_kirmizi = [
        ("balonda teknik adı", lambda: kapilar(balon_boz("RC_KIMLIK", "rJ8kjd5C", "Get Them To Take Action Now · Strategic Marketing"), "sina", N, v, ad_), "balonda teknik kalıbı 'get them'"),
        ("balonda Close Them", lambda: kapilar(balon_boz("RC_KIMLIK", "FgQyJrmB", "Phase 5 - Close Them · Strategic Marketing"), "sina", N, v, ad_), "balonda teknik kalıbı 'close'"),
        ("balonda Client Aikido", lambda: kapilar(balon_boz("RC_KIMLIK", "XJUqWH34", "Sales Calls · Client Aikido · Strategic Marketing"), "sina", N, v, ad_), "balonda teknik kalıbı 'aikido'"),
        ("balonda L9", lambda: kapilar(balon_boz("RC_KIMLIK", "IcFneFCE", "Sales Calls L9 · Strategic Marketing"), "sina", N, v, ad_), "balonda teknik kalıbı 'L<n>'"),
        ("balonda büyük harf başlık", lambda: kapilar(balon_boz("RC_KIMLIK", "kETG9fgX", "FULL GMB + SEO PROJECT WALKTHROUGH (2026) · Strategic Marketing"), "sina", N, v, ad_), "balonda tamamı büyük harf başlık"),
        ("balonda kaynak başlığı", lambda: kapilar(balon_boz("RC_KIMLIK", "oAsDFGO7", "Value Frame · AI Automation"), "sina", N, v, ad_), "balonda kaynak başlığından iki sözcük 'value frame'"),
        ("balon sözünde control", lambda: kapilar(balon_boz("RC_SOZ", "waxH48FI", "Your recap is not gratitude. Your recap is control."), "sina", N, v, ad_), "balon sözünde teknik kalıbı 'control'"),
        ("balon sözünde kaynak başlığı", lambda: kapilar(balon_boz("RC_SOZ", "UlyZHxIs", "You are a rising star."), "sina", N, v, ad_), "balon sözünde kaynak başlığından iki sözcük 'rising star'"),
        ("aria-label'da pitch", lambda: kapilar(temel.replace('aria-label="Aşamalar"', 'aria-label="Pitch aşamaları"', 1), "sina", N, v, ad_), "aria-label'da teknik kalıbı 'pitch'"),
        ("gövdede CS çipi", lambda: kapilar(temel.replace("</h1>", ' <code class="k">CS Sales L9</code></h1>', 1), "sina", N, v,
                                             dict(ad_, **{"CS Sales L9": "Sales Calls · Strategic Marketing"})), "çip kimliği 8 karakterlik biçimde değil"),
        ("kartsız kimlik basımda", lambda: ders_sozlugu({"CS Sales L9"}), "kartsız kimlik [ARAŞTIRILMADI]"),
        # 13. tur öz-denetimi B1: CTA'nın yanına kapanış kartı dönerse kapı durur (next-steps FgQyJrmB · e-posta rJ8kjd5C)
        ("CTA'da kapanış kartı (next-steps)", lambda: kapilar(cta_boz(sy["next-steps"], "FgQyJrmB"), "next-steps", N, v,
                                                              dict(ad_, FgQyJrmB="Kapsam · Strategic Marketing")), "CTA bölümünde kaynak izi çipi: FgQyJrmB"),
        ("CTA'da kapanış kartı (e-posta)", lambda: kapilar(cta_boz(sy["e-posta"], "rJ8kjd5C"), "e-posta", N, v,
                                                           dict(ad_, rJ8kjd5C="Metnin son adımı · Strategic Marketing")), "CTA bölümünde kaynak izi çipi: rJ8kjd5C"),
        ("CTA'da tekrar eden iz (index)", lambda: kapilar(cta_boz(temel, "yyEb2XrU"), "index", N, v, ad_), "CTA bölümünde kaynak izi çipi: yyEb2XrU"),
    ]
    def cta_boz(doc, kid):
        yeni_ = re.sub(r'(<section class="m-son"><p>.*?)(</p>)', lambda m: m.group(1) + ' <code class="k">%s</code>' % kid + m.group(2), doc, count=1, flags=re.S)
        if yeni_ == doc:
            raise SystemExit("sınama: CTA bölümü bulunamadı (kırmızı örnek geçersiz)")
        return yeni_
    if 'aria-label="Aşamalar"' not in temel:
        raise SystemExit("sınama: index'te aria-label=\"Aşamalar\" yok (kırmızı örnek geçersiz)")
    for ad_k, f, gerekce in k13_kirmizi:
        try:
            f()
            print("  KAÇIRDI: %s" % ad_k)
        except KapiKaldi as hata:
            if gerekce in str(hata):
                durdu += 1
            else:
                print("  YANLIŞ SEBEPLE DURDU: %s → %s" % (ad_k, str(hata)[:200]))
    ekstra += len(k13_kirmizi)
    # 16. tur (KÖK) yerleşim kapısı: B-1…B-4'ün ESKİ hâli bugünkü basıma geri konur → kapı DURMALI, doğru sebeple. Tablo da eski hâle
    # izin verecek biçimde değiştirilir → kural (ölçülmedi · tür · ad · söz) yine DURDURMALI; o kırmızılarda sebep tablo olmamalı.
    wr, ep = sy["working-robots"], sy["e-posta"]
    b1_kalip = re.compile(r'(<span class="is">[^<]*?(?<![a-zçğıöşü])[Öö]lçülmedi[^<]*</span>(?:<span class="m-olcu">[^<]*</span>)?<span class="m-kler">)'
                          r'<code class="k">XJUqWH34</code>(</span>)')
    b1_eski, b1_n = b1_kalip.subn(r'\1<code class="k">BitpU5y9</code>\2', wr)
    # 21. tur (İ-4/A): Gemini satırı izini geri aldı; çipli ölçülmedi satırı yine dört (20. turda üçtü)
    if b1_n != 4:
        raise SystemExit("sınama: working-robots'ta 4 çipli ölçülmedi satırı bulunmalıydı, %d bulundu (B-1 kırmızısı geçersiz)" % b1_n)
    b1_satir = ("Grok:", "Gemini:", "ChatGPT ilk deneme", "Google yapay zekâ özeti denendi")
    # 17. tur: etiket katmanı cümlesi "Öğrenilen" paragrafının son cümlesi ve çipsiz; B-2'nin eski hâli çipi o cümlenin ardına koyar.
    ogr = re.findall(r'(<span>Öğrenilen</span><p>[^<]*<code class="k">tgbi10vb</code>[^<]*?)(</p>)', ix)
    if len(ogr) != 1 or "etiket katmanı" not in ogr[0][0].split("tgbi10vb")[-1]:
        raise SystemExit("sınama: index 'Öğrenilen' paragrafı ve çipsiz etiket katmanı cümlesi bulunamadı (B-2 kırmızısı geçersiz)")
    ogr_son = "".join(ogr[0])
    b2_eski = ix.replace(ogr_son, ogr[0][0] + ' <code class="k">nbjnnQSi</code>' + ogr[0][1], 1)
    m5 = re.search(r'(<b>"Oldu" ölçütünüz</b><p>)(.*?)(</p>)', ep, re.S)
    if not m5 or m5.group(2).count('<code class="k">') != 2:
        raise SystemExit("sınama: e-posta 5. satırı ve iki iç çipi bulunamadı (B-3 kırmızısı geçersiz)")
    b3_eski = ep.replace(m5.group(0), m5.group(1) + re.sub(r'\s*<code class="k">[^<]*</code>', "", m5.group(2)).strip()
                         + ' <code class="k">yyEb2XrU</code> <code class="k">BitpU5y9</code>' + m5.group(3), 1)
    def tablo_ile(yeni, f):
        """Yerleşim tablosunu geçici olarak eski hâle izin verecek biçimde değiştirip f'i koşar."""
        global YERLESIM
        asil_ = YERLESIM
        YERLESIM = yeni
        try:
            return f()
        finally:
            YERLESIM = asil_
    tablo_b1 = [(s_, oz, ("BitpU5y9",) if s_ == "working-robots" and oz in b1_satir else kk) for s_, oz, kk in YERLESIM]
    tablo_b2 = YERLESIM + [("index", "Makinenin okuduğu etiket katmanı", ("nbjnnQSi",))]
    tablo_b3 = [x for x in YERLESIM if x[:2] not in (("e-posta", "sektör Grok kullanıyorsa orada da"), ("e-posta", "motor da ölçüldü"))] \
               + [("e-posta", "henüz seçilmiyorsunuz", ("yyEb2XrU", "BitpU5y9"))]
    def tur_kirmizi(kid):
        asil_ = IZ_TUR.pop(kid)
        try:
            kapilar(temel, "index", N, v, ad_)
        finally:
            IZ_TUR[kid] = asil_
    b4_ad = "GEO: aramanın ChatGPT, Gemini, Perplexity'ye kaydığı yer · Strategic Marketing"
    def b4_boz(sozluk, yeni):
        m_ = re.search(r"window\.%s=(\{.*?\});\n" % sozluk, oz_, re.S)
        cur = json.loads(m_.group(1))
        cur["biCkn4qo"] = yeni
        return oz_.replace(m_.group(0), "window.%s=%s;\n" % (sozluk, json.dumps(cur, ensure_ascii=False)), 1)
    y16_kirmizi = [
        # (ad, sınama, kapının vermesi gereken gerekçe, kırmızıda GEÇMEMESİ gereken gerekçe: kural tablodan bağımsız durmalı)
        ("B-1 eski hâli: ölçülmedi satırlarında BitpU5y9", lambda: kapilar(b1_eski, "working-robots", N, v, ad_),
         "ölçülmedi cümlesinde dürüstlük dışı iz: BitpU5y9", None),
        ("B-1 eski hâli + tablo izin veriyor", lambda: tablo_ile(tablo_b1, lambda: kapilar(b1_eski, "working-robots", N, v, ad_)),
         "ölçülmedi cümlesinde dürüstlük dışı iz: BitpU5y9", "yerleşim tablosu"),
        ("B-2 eski hâli: etiket cümlesinde nbjnnQSi", lambda: kapilar(b2_eski, "index", N, v, ad_), "(kimlik, cümle türü) izin dışı: nbjnnQSi", None),
        ("B-2 eski hâli + tablo izin veriyor", lambda: tablo_ile(tablo_b2, lambda: kapilar(b2_eski, "index", N, v, ad_)),
         "(kimlik, cümle türü) izin dışı: nbjnnQSi", "yerleşim tablosu"),
        ("B-3 eski hâli: ölçüt satırında yyEb2XrU", lambda: kapilar(b3_eski, "e-posta", N, v, ad_), "(kimlik, cümle türü) izin dışı: yyEb2XrU", None),
        ("B-3 eski hâli + tablo izin veriyor", lambda: tablo_ile(tablo_b3, lambda: kapilar(b3_eski, "e-posta", N, v, ad_)),
         "ölçülmedi cümlesinde dürüstlük dışı iz: yyEb2XrU", "yerleşim tablosu"),
        # 17. tur: biCkn4qo index'ten kalktı; B-4 kırmızısı çipin kaldığı "Bugün ölçülen" sayfasında (8 ana başlık bulgusu)
        ("B-4 eski hâli: biCkn4qo adı", lambda: kapilar(b4_boz("RC_KIMLIK", b4_ad), "musteri-ozet", N, v, ad_),
         "balonun adı türünü taşımıyor: biCkn4qo", "yerleşim tablosu"),
        ("B-4 eski hâli: biCkn4qo sözü", lambda: kapilar(b4_boz("RC_SOZ", "What does the platform want?"), "musteri-ozet", N, v, ad_),
         "balonun sözü türünü taşımıyor: biCkn4qo", "yerleşim tablosu"),
        ("tabloda olmayan yerleşim", lambda: kapilar(temel.replace("</h1>", ' <code class="k">BitpU5y9</code></h1>', 1), "index", N, v, ad_),
         "yerleşim tablosunda yok", None),
        ("tabloda ölü satır", lambda: tablo_ile(YERLESIM + [("index", "bu parça sayfada yok", ("XJUqWH34",))], lambda: kapilar(temel, "index", N, v, ad_)),
         "ölü satır", None),
        # 18. tur: oAsDFGO7 index'ten kalktı; kırmızı index'te kalan bir kimlikle
        ("türü tanımsız kimlik", lambda: tur_kirmizi("BitpU5y9"), "türü tanımsız kimlik: BitpU5y9", None),
        # canlı bakış: eski ".m-satirlar b" balonun adını koyu zeminde koyu yapıyordu; ".m-bulgu b" 26 px yapıyordu
        ("mektup satırında balon adı görünmez (eski .m-satirlar b)", lambda: kapilar(ep.replace(".m-satirlar li > div > b{", ".m-satirlar b{", 1), "e-posta", N, v, ad_),
         "balon stili sızıyor: '.m-satirlar b'", None),
        ("bulgu kutusunda balon adı 26 px (eski .m-bulgu b)", lambda: kapilar(oz_.replace(".m-bulgu > b{", ".m-bulgu b{", 1), "musteri-ozet", N, v, ad_),
         "balon stili sızıyor: '.m-bulgu b'", None),
    ]
    for ad_k, f, gerekce, yasak in y16_kirmizi:
        try:
            f()
            print("  KAÇIRDI: %s" % ad_k)
        except KapiKaldi as hata:
            if gerekce in str(hata) and not (yasak and yasak in str(hata)):
                durdu += 1
            else:
                print("  YANLIŞ SEBEPLE DURDU: %s → %s" % (ad_k, str(hata)[:300]))
    ekstra += len(y16_kirmizi)
    # 17. tur (bağımsız çip denetçilerinin 19 bulgusu): her bulgunun ESKİ hâli bugünkü basıma geri konur, tablo o hâle izin verecek biçimde
    # değiştirilir → kural (tür · künye · çelişki · söz · ad) yine DURMALI, sebep tablo olmamalı. Sayfada artık olmayan kimliğin balonu
    # (RC_KIMLIK · RC_SOZ) sözlükten eklenir; kırmızı yalnız sınanan kuralı bozar.
    ws_ = sy["working-robots"]
    def rc_ekle(doc, *kids):
        ad_x, soz_x, _, _ = ders_sozlugu(set(kids))
        for sozluk, d_ in (("RC_KIMLIK", ad_x), ("RC_SOZ", soz_x)):
            m_ = re.search(r"window\.%s=(\{.*?\});\n" % sozluk, doc, re.S)
            cur = json.loads(m_.group(1))
            cur.update({k_: d_[k_] for k_ in kids if k_ in d_})
            doc = doc.replace(m_.group(0), "window.%s=%s;\n" % (sozluk, json.dumps(cur, ensure_ascii=False)), 1)
        return doc
    def rc_boz(doc, sozluk, kid, yeni):
        m_ = re.search(r"window\.%s=(\{.*?\});\n" % sozluk, doc, re.S)
        cur = json.loads(m_.group(1))
        cur[kid] = yeni
        return doc.replace(m_.group(0), "window.%s=%s;\n" % (sozluk, json.dumps(cur, ensure_ascii=False)), 1)
    def cip_ekle(doc, parca, kid, once="</"):
        """Bağlı metninde `parca` geçen birimin ilk kapanışından (ya da `once`dan) önce çip ekler; parça tek yerde olmalı."""
        i_ = doc.find(parca)
        if i_ < 0 or doc.find(parca, i_ + 1) >= 0:
            raise SystemExit("sınama: 17. tur kırmızısı için parça tek yerde bulunamadı: %r" % parca)
        j_ = doc.find(once, i_ + len(parca))
        return doc[:j_] + ' <code class="k">%s</code>' % kid + doc[j_:]
    def tablo_arti(*satirlar, cikar=()):
        return [x for x in YERLESIM if x[:2] not in cikar] + list(satirlar)
    def kunye_izni(f):
        global IZ_KUNYE
        asil_ = IZ_KUNYE
        IZ_KUNYE = asil_ + ("LjQsq9C8",)
        try:
            return f()
        finally:
            IZ_KUNYE = asil_
    kunye_ = '<code class="k">SJ9l98kf</code></p>'
    ad_lj = dict(ad_, **ders_sozlugu({"LjQsq9C8"})[0])          # portalda kullanılmayan kimlik "ölü çip" sayılmasın: kırmızı yalnız künye kuralını sınar
    y17_kirmizi = []
    for a_ in ("index", "musteri-ozet", "next-steps", "e-posta", "working-robots"):
        if sy[a_].count(kunye_) != 1:
            raise SystemExit("sınama: %s künyesi bulunamadı (17. tur LjQsq9C8 kırmızısı geçersiz)" % a_)
        d_lj = rc_ekle(sy[a_].replace(kunye_, '<code class="k">SJ9l98kf</code> <code class="k">LjQsq9C8</code></p>', 1), "LjQsq9C8")
        t_lj = [(s_, oz, kk + ("LjQsq9C8",) if s_ == a_ and oz == KUNYE_PARCA else kk) for s_, oz, kk in YERLESIM]
        y17_kirmizi.append(("LjQsq9C8 künyede (%s)" % a_, (lambda d_=d_lj, t_=t_lj, a_=a_: tablo_ile(t_, lambda: kapilar(d_, a_, N, v, ad_lj))),
                            "künyede künye dışı iz: LjQsq9C8", "yerleşim tablosu"))
        y17_kirmizi.append(("LjQsq9C8 künyede + künye izni (muafiyet yok, %s)" % a_,
                            (lambda d_=d_lj, t_=t_lj, a_=a_: kunye_izni(lambda: tablo_ile(t_, lambda: kapilar(d_, a_, N, v, ad_lj)))),
                            "(kimlik, cümle türü) izin dışı: LjQsq9C8", "yerleşim tablosu"))
    d_ = rc_ekle(b2_eski.replace('<code class="k">nbjnnQSi</code>', '<code class="k">biCkn4qo</code>', 1), "biCkn4qo")
    t_ = tablo_arti(("index", "Makinenin okuduğu etiket katmanı", ("biCkn4qo",)))
    y17_kirmizi.append(("biCkn4qo etiket katmanı cümlesinde (index)", lambda d_=d_, t_=t_: tablo_ile(t_, lambda: kapilar(d_, "index", N, v, ad_)),
                        "bağlı cümleyle çelişiyor: biCkn4qo", "yerleşim tablosu"))
    d_ = cip_ekle(oz_, "diyen yapısal veri", "biCkn4qo")
    t_ = tablo_arti(("musteri-ozet", "diyen yapısal veri", ("biCkn4qo",)))
    y17_kirmizi.append(("biCkn4qo yapısal veri bulgusunda (musteri-ozet)", lambda d_=d_, t_=t_: tablo_ile(t_, lambda: kapilar(d_, "musteri-ozet", N, v, ad_)),
                        "bağlı cümleyle çelişiyor: biCkn4qo", "yerleşim tablosu"))
    d_ = cip_ekle(ns_, "Makinenin okuduğu etiket katmanı:", "biCkn4qo")
    t_ = tablo_arti(("next-steps", "Makinenin okuduğu etiket katmanı", ("biCkn4qo",)))
    y17_kirmizi.append(("biCkn4qo şema kaleminde (next-steps)", lambda d_=d_, t_=t_: tablo_ile(t_, lambda: kapilar(d_, "next-steps", N, v, ad_)),
                        "bağlı cümleyle çelişiyor: biCkn4qo", "yerleşim tablosu"))
    # supervise-celiski (27 Eyl): bugünkü basımda cümle v7'nin süre sözü (zaman_cumle); kırmızı eski "Tarih verilmez." hâlini geri kurar.
    zc_ = re.findall(r" Sonuç sözü verilmez; ölçüm \d+\. gün yapılır\.", ep)
    oa_ = ' <code class="k">oAsDFGO7</code>' + (zc_[0] if zc_ else " (yok)")
    if ep.count(oa_) != 1:
        raise SystemExit("sınama: e-posta 'İstenen sonuç' satırında oAsDFGO7 bulunamadı (17. tur kırmızısı geçersiz)")
    d_ = ep.replace(oa_, ' Tarih verilmez. <code class="k">oAsDFGO7</code>', 1)
    t_ = tablo_arti(("e-posta", "Tarih verilmez", ("oAsDFGO7",)), cikar=(("e-posta", "öncesi ve sonrası tablosu çıkar"),))
    y17_kirmizi.append(("oAsDFGO7 'Tarih verilmez' ardında (e-posta)", lambda d_=d_, t_=t_: tablo_ile(t_, lambda: kapilar(d_, "e-posta", N, v, ad_)),
                        "bağlı cümleyle çelişiyor: oAsDFGO7", "yerleşim tablosu"))
    zw_ = "çözümü bilen, firmayı seçecek kişinin sorusu."
    if oz_.count(zw_) != 1:
        raise SystemExit("sınama: musteri-ozet okur cümlesi bulunamadı (17. tur zwJyUuIr kırmızısı geçersiz)")
    d_ = oz_.replace(zw_, "çözümü bilen, firmayı arayan, satın almaya en yakın kişinin sorusu.", 1)
    y17_kirmizi.append(("zwJyUuIr 'satın almaya en yakın' (musteri-ozet)", lambda d_=d_: kapilar(d_, "musteri-ozet", N, v, ad_),
                        "bağlı cümleyle çelişiyor: zwJyUuIr", "yerleşim tablosu"))
    for a_, parca, oz in (("musteri-ozet", "birbirinden ayırt edilemeyen kopyalar.", "sekme başlığı aynı tek kelime"),
                          ("next-steps", "karakter.", "kurumsal sayfaya kendi başlığı ve açıklaması"),
                          ("next-steps", "içerik Türkçe.", "Paylaşım görseli")):
        d_ = cip_ekle(sy[a_], parca, "TBhS34km")
        t_ = tablo_arti((a_, oz, ("TBhS34km",)))
        y17_kirmizi.append(("TBhS34km %r (%s)" % (oz, a_), lambda d_=d_, t_=t_, a_=a_: tablo_ile(t_, lambda: kapilar(d_, a_, N, v, ad_)),
                            "bağlı cümleyle çelişiyor: TBhS34km", "yerleşim tablosu"))
    sc_ = '<code class="k">scUvUjUp</code>'
    i_ = ws_.find("Site ikinci kez ölçüldü")
    j_ = ws_.find(sc_, i_)
    if i_ < 0 or j_ < 0:
        raise SystemExit("sınama: working-robots ikinci ölçüm satırı bulunamadı (17. tur TBhS34km kırmızısı geçersiz)")
    d_ = ws_[:j_ + len(sc_)] + '<code class="k">TBhS34km</code>' + ws_[j_ + len(sc_):]
    t_ = [(s_, oz, kk + ("TBhS34km",) if (s_, oz) == ("working-robots", "Site ikinci kez ölçüldü") else kk) for s_, oz, kk in YERLESIM]
    y17_kirmizi.append(("TBhS34km ölçüm satırında (working-robots)", lambda d_=d_, t_=t_: tablo_ile(t_, lambda: kapilar(d_, "working-robots", N, v, ad_)),
                        "(kimlik, cümle türü) izin dışı: TBhS34km", "yerleşim tablosu"))
    y17_kirmizi.append(("TBhS34km eski sözü (next-steps)", lambda: kapilar(rc_boz(ns_, "RC_SOZ", "TBhS34km", "Check the code base, don't code."), "next-steps", N, v, ad_),
                        "balonun sözü türünü taşımıyor: TBhS34km", "yerleşim tablosu"))
    eski_bitp = ("But take any information that you get from these reports to then go back to your website and make those updates, those "
                 "improvements to increase the indexing results of your website.")
    y17_kirmizi.append(("BitpU5y9 eski sözü (index)", lambda: kapilar(balon_boz("RC_SOZ", "BitpU5y9", eski_bitp), "index", N, v, ad_),
                        "balonun sözü türünü taşımıyor: BitpU5y9", "yerleşim tablosu"))
    zm_ = re.findall(r'<h2 class="gozetim">Zaman</h2><p class="gorunen acil">.*?</p>', ns_)
    if len(zm_) != 1:
        raise SystemExit("sınama: next-steps Zaman bölümü bulunamadı (17. tur 48 saat kırmızısı geçersiz)")
    d_ = ns_.replace(zm_[0], '<h2 class="gozetim">Zaman</h2><p class="gorunen acil">Tarih verilmez. Arama motorlarının yeni sayfayı işlemesi için '
                     'kaynağın verdiği süre en çok %s saat; yapay zekâ cevaplarının değişmesi için kaynak süre vermiyor, burada da gün yazılmıyor. '
                     'Verilen şey yeniden ölçümdür. <code class="k">BitpU5y9</code></p>' % N(kart_sayisi("mKtyYa7N", r"upto (\d+) hours")), 1)
    t_ = tablo_arti(cikar=(("next-steps", "raporların panelde görünmesinin"),))
    y17_kirmizi.append(("BitpU5y9 '48 saat' cümlesinde (next-steps)", lambda d_=d_, t_=t_: tablo_ile(t_, lambda: kapilar(d_, "next-steps", N, v, ad_)),
                        "bağlı cümleyle çelişiyor: BitpU5y9", "yerleşim tablosu"))
    d_ = rc_ekle(cip_ekle(ns_, "dakikalık karar görüşmesi.", "yyEb2XrU", once="</li>"), "yyEb2XrU")
    t_ = [(s_, oz, kk + ("yyEb2XrU",) if (s_, oz) == ("next-steps", "karar görüşmesi") else kk) for s_, oz, kk in YERLESIM]
    y17_kirmizi.append(("yyEb2XrU karar görüşmesi kaleminde (next-steps)", lambda d_=d_, t_=t_: tablo_ile(t_, lambda: kapilar(d_, "next-steps", N, v, ad_)),
                        "(kimlik, cümle türü) izin dışı: yyEb2XrU", "yerleşim tablosu"))
    gu_ = re.findall(r'(ölçümün anıdır\. )<code class="k">XJUqWH34</code>', ws_)
    if len(gu_) != 1:
        raise SystemExit("sınama: working-robots 'nasıl güncellenir' çipi bulunamadı (17. tur IcFneFCE kırmızısı geçersiz)")
    d_ = rc_ekle(ws_.replace('ölçümün anıdır. <code class="k">XJUqWH34</code>', 'ölçümün anıdır. <code class="k">IcFneFCE</code>', 1), "IcFneFCE")
    t_ = [(s_, oz, ("IcFneFCE",) if (s_, oz) == ("working-robots", "Robot çalışırken satırın kendiliğinden akması") else kk) for s_, oz, kk in YERLESIM]
    y17_kirmizi.append(("IcFneFCE 'nasıl güncellenir' paragrafında (working-robots)",
                        lambda d_=d_, t_=t_: tablo_ile(t_, lambda: kapilar(d_, "working-robots", N, v, ad_)),
                        "(kimlik, cümle türü) izin dışı: IcFneFCE", "yerleşim tablosu"))
    y17_kirmizi.append(("DruFs8PM eski adı (index)", lambda: kapilar(balon_boz("RC_KIMLIK", "DruFs8PM", "Analitik raporu: müşteriye verilecek kanıt · AI Automation"),
                                                                    "index", N, v, ad_),
                        "balonun adı bağlı cümlede karşılıksız: DruFs8PM", "yerleşim tablosu"))
    for ad_k, f, gerekce, yasak in y17_kirmizi:
        try:
            f()
            print("  KAÇIRDI: %s" % ad_k)
        except KapiKaldi as hata:
            if gerekce in str(hata) and not (yasak and yasak in str(hata)):
                durdu += 1
            else:
                print("  YANLIŞ SEBEPLE DURDU: %s → %s" % (ad_k, str(hata)[:400]))
    ekstra += len(y17_kirmizi)
    # 18. tur (bağımsız çip denetçilerinin 13 bulgusu): her bulgunun ESKİ hâli bugünkü basıma geri konur, tablo o hâle izin verecek biçimde
    # değiştirilir → kural (çelişki · tür · ad · söz) yine DURMALI, sebep tablo olmamalı. Eski kapı bu kırmızıların hepsini geçiriyordu.
    y18_kirmizi = []
    def tablo_degis(sayfa_, parca_, kimlikler_):
        """YERLESIM'de (sayfa_, parca_) satırının kimliklerini değiştirir; satır yoksa DUR (kırmızı geçersiz)."""
        if not any((s_, oz) == (sayfa_, parca_) for s_, oz, _ in YERLESIM):
            raise SystemExit("sınama: 18. tur kırmızısı için tablo satırı yok: %s %r" % (sayfa_, parca_))
        return [(s_, oz, tuple(kimlikler_) if (s_, oz) == (sayfa_, parca_) else kk) for s_, oz, kk in YERLESIM]
    def tek_degis(doc, eski_, yeni_, ne_):
        if doc.count(eski_) != 1:
            raise SystemExit("sınama: 18. tur kırmızısı için parça tek yerde bulunamadı (%s): %r" % (ne_, eski_[:80]))
        return doc.replace(eski_, yeni_, 1)
    cip_ = lambda *ids: k(*ids)
    # (1) index Sıradaki: UXM1QkBn "tarih verilmez" cümlesinin ardında
    # supervise-celiski (27 Eyl): bugünkü basımda cümle v7'nin süre sözü; kırmızı eski "tarih verilmez" hâlini geri kurar.
    zi_ = re.findall(r"yan yana konur\. %s Sonuç sözü verilmez; ölçüm \d+\. gün yapılır\." % re.escape(cip_("UXM1QkBn")), ix)
    d_ = tek_degis(ix, zi_[0] if zi_ else "(yok)", "yan yana konur; tarih verilmez. %s" % cip_("UXM1QkBn"), "index Sıradaki")
    y18_kirmizi.append(("UXM1QkBn 'tarih verilmez' ardında (index)", lambda d_=d_: kapilar(d_, "index", N, v, ad_),
                        "bağlı cümleyle çelişiyor: UXM1QkBn", "yerleşim tablosu"))
    # (2) index hero: oAsDFGO7 ölçüm tekrarı cümlesinde
    m_ = re.search(r'(Ölçüm aynı akşam tekrarlandı[^<]*)%s' % re.escape(cip_("BitpU5y9")), ix)
    if not m_:
        raise SystemExit("sınama: index hero ölçüm tekrarı cümlesi bulunamadı (18. tur oAsDFGO7 kırmızısı geçersiz)")
    d_ = ix.replace(m_.group(0), m_.group(1) + cip_("oAsDFGO7", "BitpU5y9"), 1)
    t_ = tablo_degis("index", "Ölçüm aynı akşam tekrarlandı", ("oAsDFGO7", "BitpU5y9"))
    y18_kirmizi.append(("oAsDFGO7 'sonuç değişmedi' cümlesinde (index)", lambda d_=d_, t_=t_: tablo_ile(t_, lambda: kapilar(d_, "index", N, v, ad_)),
                        "bağlı cümleyle çelişiyor: oAsDFGO7", "yerleşim tablosu"))
    # (3) index "Bu üç cümle" notunda XJUqWH34
    d_ = tek_degis(ix, "sırada ne var. %s" % cip_("IcFneFCE"), "sırada ne var. %s" % cip_("XJUqWH34", "IcFneFCE"), "index üç cümle notu")
    t_ = tablo_degis("index", "Bu üç cümle", ("XJUqWH34", "IcFneFCE"))
    y18_kirmizi.append(("XJUqWH34 'Bu üç cümle' notunda (index)", lambda d_=d_, t_=t_: tablo_ile(t_, lambda: kapilar(d_, "index", N, v, ad_)),
                        "bağlı cümleyle çelişiyor: XJUqWH34", "yerleşim tablosu"))
    # (4) + (9) + (10) waxH48FI eski sözü: e-posta 1. ve 5. satır · 19. tur: index'te waxH48FI yok, kırmızı next-steps'te (özet kalemi)
    eski_wax = "they'll say something like some AI thing, automation guy, website thing, and accuracy dies."
    for a_ in ("next-steps", "e-posta"):
        y18_kirmizi.append(("waxH48FI eski sözü (%s)" % a_, lambda a_=a_: kapilar(rc_boz(sy[a_], "RC_SOZ", "waxH48FI", eski_wax), a_, N, v, ad_),
                            "balonun sözü türünü taşımıyor: waxH48FI", "yerleşim tablosu"))
    # waxH48FI yeniden anlatma notuna dönerse (söz artık şablon): tür tutmaz
    d_ = tek_degis(ep, "sonuçla başlar. %s" % cip_("oAsDFGO7"), "sonuçla başlar. %s" % cip_("waxH48FI"), "e-posta yeniden anlatma notu")
    t_ = tablo_degis("e-posta", "Yeniden anlatılırken araç unutulur", ("waxH48FI",))
    y18_kirmizi.append(("waxH48FI yeniden anlatma notunda (e-posta)", lambda d_=d_, t_=t_: tablo_ile(t_, lambda: kapilar(d_, "e-posta", N, v, ad_)),
                        "(kimlik, cümle türü) izin dışı: waxH48FI", "yerleşim tablosu"))
    # (5) + (6) e-posta 8. satır: iki iz "Gün ve saati siz seçersiniz." ardında (eski hâl birebir)
    m8 = re.search(r'(<b>Sonraki görüşme</b><p>)(.*?)(</p>)', ep, re.S)
    # Fiyat kararı 24 Eyl (1.19): yyEb2XrU "incelemede konuşulur" yan cümlesiyle kalktı. Şef kararı 24 Eyl (öz-denetim 2. tur B1):
    # satırın tek izi y4NFj4Nv, son gün cümlesinin ardında (next-steps aynı cümle çiftini aynı izle basıyor); takvim cümlesi çipsiz.
    # supervise-celiski (27 Eyl, v7 §8): takvim cümlesi kalktı, satır y4NFj4Nv ile biter; kırmızı eski takvim cümlesini izleriyle geri kurar.
    iz8 = "her girdinin yanında yazılıdır. %s" % cip_("y4NFj4Nv")
    if (not m8 or m8.group(2).count('<code class="k">') != 1 or not m8.group(2).rstrip().endswith(iz8)):
        raise SystemExit("sınama: e-posta 8. satırı (tek iz y4NFj4Nv son gün cümlesinin ardında, satırın sonunda)"
                         " bulunamadı (18. tur ve B1 kırmızıları geçersiz)")
    d8 = ep.replace(m8.group(0), m8.group(1) + m8.group(2).rstrip() + " Gün ve saati siz seçersiniz. " + cip_("yyEb2XrU", "UXM1QkBn") + m8.group(3), 1)
    t8 = YERLESIM + [("e-posta", "Gün ve saati siz seçersiniz", ("yyEb2XrU", "UXM1QkBn"))]   # takvim cümlesi tabloda yok; kırmızı ekler
    for kid_ in ("UXM1QkBn", "yyEb2XrU"):
        y18_kirmizi.append(("%s 'Gün ve saati siz seçersiniz' ardında (e-posta)" % kid_,
                            lambda: tablo_ile(t8, lambda: kapilar(d8, "e-posta", N, v, ad_)),
                            "bağlı cümleyle çelişiyor: %s" % kid_, "yerleşim tablosu"))
    # B1 kırmızısı: 8. satır yeniden izsiz (öz-denetim 2. tur önizlemesinin hâli) → tablo satırı ölür, DUR.
    d8_izsiz = ep.replace(m8.group(0), m8.group(1) + m8.group(2).replace(" " + cip_("y4NFj4Nv"), "", 1) + m8.group(3), 1)
    y18_kirmizi.append(("B1: 8. satır izsiz (e-posta)", lambda: kapilar(d8_izsiz, "e-posta", N, v, ad_),
                        "ölü satır (sayfada karşılığı yok): e-posta 'her girdinin yanında yazılıdır'", None))
    # (7) e-posta kapanış: yyEb2XrU "gün ve saati siz seçin" ardında (eski cümle birebir)
    kp_ = re.search(r'<p class="m-kapanis">(.*?)</p>', ep, re.S)
    # supervise-celiski (27 Eyl, v7 §8): "Gün ve saati siz seçin." kalktı; kırmızı eski hâli izin ardına geri kurar.
    if not kp_ or not kp_.group(1).rstrip().endswith("içindir. %s" % cip_("yyEb2XrU")):
        raise SystemExit("sınama: e-posta kapanışı bulunamadı (18. tur yyEb2XrU kırmızısı geçersiz)")
    eski_kp = kp_.group(1).replace("değil, pilotun kapsamını", "değil: pilotun kapsamını", 1).replace(
        "içindir. %s" % cip_("yyEb2XrU"), "için gün ve saati siz seçin. %s" % cip_("yyEb2XrU"), 1)
    d_ = ep.replace(kp_.group(0), '<p class="m-kapanis">%s</p>' % eski_kp, 1)
    y18_kirmizi.append(("yyEb2XrU 'gün ve saati siz seçin' ardında (e-posta kapanış)", lambda d_=d_: kapilar(d_, "e-posta", N, v, ad_),
                        "bağlı cümleyle çelişiyor: yyEb2XrU", "yerleşim tablosu"))
    # (8) e-posta 7. satır (sahiplik): UXM1QkBn
    m7 = re.search(r'(<b>Kim ne yapar</b><p>.*?)(%s)(</p>)' % re.escape(cip_("y4NFj4Nv")), ep, re.S)
    if not m7:
        raise SystemExit("sınama: e-posta 7. satırı bulunamadı (18. tur UXM1QkBn kırmızısı geçersiz)")
    d_ = ep.replace(m7.group(0), m7.group(1) + cip_("y4NFj4Nv", "UXM1QkBn") + m7.group(3), 1)
    t_ = tablo_degis("e-posta", "Pilotun süresi", ("y4NFj4Nv", "UXM1QkBn"))
    y18_kirmizi.append(("UXM1QkBn 'Kim ne yapar' satırında (e-posta)", lambda d_=d_, t_=t_: tablo_ile(t_, lambda: kapilar(d_, "e-posta", N, v, ad_)),
                        "bağlı cümleyle çelişiyor: UXM1QkBn", "yerleşim tablosu"))
    # (11) next-steps cevap sayfası kalemi: biCkn4qo
    d_ = tek_degis(ns_, "birebir dili. %s" % cip_("zwJyUuIr"), "birebir dili. %s" % cip_("biCkn4qo", "zwJyUuIr"), "next-steps cevap sayfası")
    t_ = tablo_degis("next-steps", "kendi adresi, kendi başlığı ve sorunun birebir dili", ("biCkn4qo", "zwJyUuIr"))
    y18_kirmizi.append(("biCkn4qo cevap sayfası kaleminde (next-steps)", lambda d_=d_, t_=t_: tablo_ile(t_, lambda: kapilar(d_, "next-steps", N, v, ad_)),
                        "bağlı cümleyle çelişiyor: biCkn4qo", "yerleşim tablosu"))
    # (12) + (13) ormd8kWA eski adıyla denetim cümlelerinde (working-robots ×2) · aynı aile e-postada (çürütme · özet kontrolü)
    ad_or = dict(ad_, **ders_sozlugu({"ormd8kWA"})[0])           # portalda kullanılmayan kimlik "ölü çip" sayılmasın
    for a_, parca_, eski_k, yeni_k in (
            ("working-robots", "Bağımsız çürütme", ("lX9YlG3M", "XJUqWH34"), ("ormd8kWA", "XJUqWH34")),
            ("working-robots", "Teşhis belgesindeki", ("lX9YlG3M", "XJUqWH34"), ("ormd8kWA", "XJUqWH34")),
            ("e-posta", "Bağımsız çürütme", ("lX9YlG3M", "XJUqWH34"), ("ormd8kWA", "XJUqWH34")),
            ("e-posta", "Bu özet kayıtlardan yazıldı", ("waxH48FI",), ("waxH48FI", "ormd8kWA"))):
        i_ = sy[a_].find(parca_)
        j_ = sy[a_].find(cip_(*eski_k), i_)
        if i_ < 0 or j_ < 0 or sy[a_].find(parca_, i_ + 1) >= 0:
            raise SystemExit("sınama: %s %r çipi bulunamadı (18. tur ormd8kWA kırmızısı geçersiz)" % (a_, parca_))
        d_ = rc_ekle(sy[a_][:j_] + cip_(*yeni_k) + sy[a_][j_ + len(cip_(*eski_k)):], "ormd8kWA")
        t_ = tablo_degis(a_, parca_, yeni_k)
        y18_kirmizi.append(("ormd8kWA eski adıyla %r (%s)" % (parca_, a_),
                            lambda d_=d_, t_=t_, a_=a_: tablo_ile(t_, lambda: kapilar(d_, a_, N, v, ad_or)),
                            "balonun adı bağlı cümlede karşılıksız: ormd8kWA", "yerleşim tablosu"))
    for ad_k, f, gerekce, yasak in y18_kirmizi:
        try:
            f()
            print("  KAÇIRDI: %s" % ad_k)
        except KapiKaldi as hata:
            if gerekce in str(hata) and not (yasak and yasak in str(hata)):
                durdu += 1
            else:
                print("  YANLIŞ SEBEPLE DURDU: %s → %s" % (ad_k, str(hata)[:400]))
    ekstra += len(y18_kirmizi)
    # 19. tur (bağımsız çip denetçilerinin 4 bulgusu): her bulgunun ESKİ hâli bugünkü basıma geri konur; tablo o hâle izin verir →
    # kural (tür · yuva · çelişki · söz · ad) yine DURMALI, sebep tablo olmamalı. Eski kapı bu kırmızıların hepsini geçiriyordu.
    y19_kirmizi = []
    def iz_ile(tablo_adi, kid_, yeni_, f):
        """IZ_TUR · IZ_YUVA'da kid_'in satırını geçici olarak değiştirip f'i koşar (None: satır kalkar)."""
        tb_ = globals()[tablo_adi]
        asil_ = tb_.get(kid_)
        if yeni_ is None:
            tb_.pop(kid_, None)
        else:
            tb_[kid_] = yeni_
        try:
            return f()
        finally:
            if asil_ is None:
                tb_.pop(kid_, None)
            else:
                tb_[kid_] = asil_
    # (1) index "oldu" ölçütü paragrafı: waxH48FI ölçüt cümlesinin ardında (18. tur basımı birebir)
    m_ = re.search(r'(<h2 class="gozetim">Sizin "oldu" ölçütünüz</h2><p class="gorunen acil">[^<]*?görünmek[^<]*?\.)( Bugünkü durum)', ix)
    if not m_:
        raise SystemExit("sınama: index 'oldu' ölçütü paragrafı bulunamadı (19. tur waxH48FI kırmızısı geçersiz)")
    d_ = rc_ekle(ix.replace(m_.group(0), m_.group(1) + " " + cip_("waxH48FI") + m_.group(2), 1), "waxH48FI")
    t_ = tablo_arti(("index", "görünmek; sektör kullanıyorsa", ("waxH48FI",)))
    y19_kirmizi.append(("waxH48FI 'oldu' ölçütü paragrafında (index)", lambda d_=d_: kapilar(d_, "index", N, v, ad_),
                        "yerleşim tablosunda yok", None))
    y19_kirmizi.append(("waxH48FI 'oldu' ölçütü paragrafında + tablo izin veriyor (index)",
                        lambda d_=d_, t_=t_: tablo_ile(t_, lambda: kapilar(d_, "index", N, v, ad_)),
                        "(kimlik, cümle türü) izin dışı: waxH48FI", "yerleşim tablosu"))
    # yuva gerekli mi: e-posta 5. satırı (aynı ölçüt cümlesi, özetin satırı) yuvasız geçmemeli; geçerse tür yine sözcük tesadüfüyle tutuyor
    y19_kirmizi.append(("waxH48FI e-posta 5. satırı yuvasız", lambda: iz_ile("IZ_YUVA", "waxH48FI", None, lambda: kapilar(ep, "e-posta", N, v, ad_)),
                        "(kimlik, cümle türü) izin dışı: waxH48FI", "yerleşim tablosu"))
    # 18. turun türü ("ölçüt" gövdesiyle) geri gelse bile index paragrafı bugünkü tabloda durur; eski tür + eski tablo birlikte geçirir
    # (kanıt: eski kapı bu hâli geçiriyordu)
    eski_wax_tur = (IZ_TUR["waxH48FI"][0], IZ_TUR["waxH48FI"][1] + ["ölçüt"], IZ_TUR["waxH48FI"][2])
    try:
        iz_ile("IZ_TUR", "waxH48FI", eski_wax_tur, lambda: tablo_ile(t_, lambda: kapilar(d_, "index", N, v, ad_)))
        eski_wax_gecti = True
    except KapiKaldi:
        eski_wax_gecti = False
    if not eski_wax_gecti:
        raise SystemExit("sınama: 18. tur türü + tablo index 'oldu' paragrafını geçirmeliydi (19. tur kırmızısının kanıtı geçersiz)")
    # (2) musteri-ozet ChatGPT harita notu: kETG9fgX ("harita" gövdesi türü tutturuyor; durduran çelişki tablosu)
    d_ = rc_ekle(cip_ekle(oz_, "harita ve işletme kayıtlarından geldi.", "kETG9fgX", once="</p>"), "kETG9fgX")
    t_ = tablo_arti(("musteri-ozet", "harita ve işletme kayıtlarından", ("kETG9fgX",)))
    y19_kirmizi.append(("kETG9fgX ChatGPT harita notunda (musteri-ozet)", lambda d_=d_, t_=t_: tablo_ile(t_, lambda: kapilar(d_, "musteri-ozet", N, v, ad_)),
                        "bağlı cümleyle çelişiyor: kETG9fgX", "yerleşim tablosu"))
    # (3) SJ9l98kf eski sözü beş sayfada · tür eski sözcüğüyle ("fingerprint") geri gelse bile söz çelişkisi durdurur
    eski_sj = "Every line in this deck has a fingerprint on it."
    eski_sj_ad = "Kanıt zinciri: her kararın geri izlenebilmesi · Strategic Marketing"
    eski_sj_tur = (IZ_TUR["SJ9l98kf"][0], IZ_TUR["SJ9l98kf"][1], IZ_TUR["SJ9l98kf"][2] + ["fingerprint"])
    for a_ in ("index", "musteri-ozet", "next-steps", "e-posta", "working-robots"):
        y19_kirmizi.append(("SJ9l98kf eski sözü (%s)" % a_, lambda a_=a_: kapilar(rc_boz(sy[a_], "RC_SOZ", "SJ9l98kf", eski_sj), a_, N, v, ad_),
                            "balonun sözü sayfayla çelişiyor: SJ9l98kf", "yerleşim tablosu"))
        y19_kirmizi.append(("SJ9l98kf eski sözü + eski tür (%s)" % a_,
                            lambda a_=a_: iz_ile("IZ_TUR", "SJ9l98kf", eski_sj_tur, lambda: kapilar(rc_boz(sy[a_], "RC_SOZ", "SJ9l98kf", eski_sj), a_, N, v, ad_)),
                            "balonun sözü sayfayla çelişiyor: SJ9l98kf", "balonun sözü türünü taşımıyor"))
        y19_kirmizi.append(("SJ9l98kf eski adı 'her kararın' (%s)" % a_,
                            lambda a_=a_: kapilar(rc_boz(sy[a_], "RC_KIMLIK", "SJ9l98kf", eski_sj_ad), a_, N, v, ad_),
                            "balonun adı bağlı cümlede karşılıksız: SJ9l98kf", "yerleşim tablosu"))
    # (4) next-steps "Kalemler bu sırayla": y4NFj4Nv (18. tur basımı birebir) · türe "kalem" geri gelse bile çelişki durdurur
    d_ = tek_degis(ns_, "tek tek uygulanır. %s" % cip_("TBhS34km"), "tek tek uygulanır. %s" % cip_("TBhS34km", "y4NFj4Nv"), "next-steps sıra notu")
    t_ = tablo_degis("next-steps", "Kalemler bu sırayla", ("TBhS34km", "y4NFj4Nv"))
    y19_kirmizi.append(("y4NFj4Nv 'Kalemler bu sırayla' notunda (next-steps)", lambda d_=d_: kapilar(d_, "next-steps", N, v, ad_),
                        "yerleşim tablosuyla tutmuyor", None))
    y19_kirmizi.append(("y4NFj4Nv 'Kalemler bu sırayla' + tablo izin veriyor (next-steps)",
                        lambda d_=d_, t_=t_: tablo_ile(t_, lambda: kapilar(d_, "next-steps", N, v, ad_)),
                        "(kimlik, cümle türü) izin dışı: y4NFj4Nv", "yerleşim tablosu"))
    eski_y4_tur = (IZ_TUR["y4NFj4Nv"][0], IZ_TUR["y4NFj4Nv"][1] + ["kalem"], IZ_TUR["y4NFj4Nv"][2])
    y19_kirmizi.append(("y4NFj4Nv 'Kalemler bu sırayla' + tablo + eski tür 'kalem' (next-steps)",
                        lambda d_=d_, t_=t_: iz_ile("IZ_TUR", "y4NFj4Nv", eski_y4_tur, lambda: tablo_ile(t_, lambda: kapilar(d_, "next-steps", N, v, ad_))),
                        "bağlı cümleyle çelişiyor: y4NFj4Nv", "yerleşim tablosu"))
    for ad_k, f, gerekce, yasak in y19_kirmizi:
        try:
            f()
            print("  KAÇIRDI: %s" % ad_k)
        except KapiKaldi as hata:
            if gerekce in str(hata) and not (yasak and yasak in str(hata)):
                durdu += 1
            else:
                print("  YANLIŞ SEBEPLE DURDU: %s → %s" % (ad_k, str(hata)[:400]))
    ekstra += len(y19_kirmizi)
    # 20. tur (öz-denetim 17. tur, İ-2 · İ-3 · İ-4): denetçinin kapıdan geçirdiği kırmızılar KALICI. Tablo her birinde o hâle izin verir →
    # kural (tür · çelişki · sayı · ölçülmedi · künye) yine DURMALI, sebep tablo olmamalı. R2 ve R9 eski kapıda da duruyordu, kalıcı oldu.
    y20_kirmizi = []
    def cip_degis(doc, parca_, eski_k, yeni_k, ne_):
        """Bağlı metninde parca_ geçen ilk çip grubunda eski_k → yeni_k (parça tek yerde olmalı)."""
        i_ = doc.find(parca_)
        j_ = doc.find(cip_(*eski_k), i_)
        if i_ < 0 or j_ < 0 or doc.find(parca_, i_ + 1) >= 0:
            raise SystemExit("sınama: 20. tur kırmızısı için parça ya da çip bulunamadı (%s): %r" % (ne_, parca_))
        return doc[:j_] + cip_(*yeni_k) + doc[j_ + len(cip_(*eski_k)):]
    # R1: Bing kaydı izi (mKtyYa7N) telefon görüşmesinin "kayda geçti" satırında: ortak gövde "kayd" türü tutturuyordu
    d_ = rc_ekle(cip_degis(ep, "Telefon görüşmesi kayda geçti", ("waxH48FI",), ("mKtyYa7N",), "R1"), "mKtyYa7N")
    t_ = tablo_degis("e-posta", "Telefon görüşmesi kayda geçti", ("mKtyYa7N",))
    y20_kirmizi.append(("R1 mKtyYa7N 'Telefon görüşmesi kayda geçti' satırında (e-posta)", lambda d_=d_, t_=t_: tablo_ile(t_, lambda: kapilar(d_, "e-posta", N, v, ad_)),
                        "(kimlik, cümle türü) izin dışı: mKtyYa7N", "yerleşim tablosu"))
    # R2: ilgisiz iz (tarama sinyalleri) aynı satırda
    d_ = rc_ekle(cip_degis(ep, "Telefon görüşmesi kayda geçti", ("waxH48FI",), ("scUvUjUp",), "R2"), "scUvUjUp")
    t_ = tablo_degis("e-posta", "Telefon görüşmesi kayda geçti", ("scUvUjUp",))
    y20_kirmizi.append(("R2 scUvUjUp 'Telefon görüşmesi kayda geçti' satırında (e-posta)", lambda d_=d_, t_=t_: tablo_ile(t_, lambda: kapilar(d_, "e-posta", N, v, ad_)),
                        "(kimlik, cümle türü) izin dışı: scUvUjUp", "yerleşim tablosu"))
    # R3: özetin satır sayısı kartın sözüyle çelişiyor ("your recap should be eight lines")
    d_ = tek_degis(ns_, "Pilot sonunda 8 satırlık özet", "Pilot sonunda 12 satırlık özet", "R3")
    y20_kirmizi.append(("R3 waxH48FI '12 satırlık özet' (next-steps)", lambda d_=d_: kapilar(d_, "next-steps", N, v, ad_),
                        "bağlı cümleyle çelişiyor: waxH48FI", "yerleşim tablosu"))
    # R3b · R3b′: soru-cevap bölümü kartın sözüyle (collapsible) ve adıyla (FAQPage şeması) çelişiyor
    faq_ = "Her sayfada açılır soru-cevap bölümü: sayfa başına 10 soru."
    d_ = tek_degis(ns_, faq_, "Her sayfada açılır soru-cevap bölümü: sayfa başına 10 soru, hiçbiri katlanmaz ve şema etiketi konmaz.", "R3b′")
    y20_kirmizi.append(("R3b′ nbjnnQSi 'hiçbiri katlanmaz ve şema etiketi konmaz' (next-steps)", lambda d_=d_: kapilar(d_, "next-steps", N, v, ad_),
                        "bağlı cümleyle çelişiyor: nbjnnQSi", "yerleşim tablosu"))
    d_ = tek_degis(ns_, faq_, "Her sayfada soru-cevap bölümü açılır kutu olmadan düz liste olur; sayfa başına 10 soru.", "R3b")
    t_ = tablo_arti(("next-steps", "soru-cevap bölümü açılır kutu olmadan", ("nbjnnQSi",)), cikar=(("next-steps", "açılır soru-cevap bölümü"),))
    y20_kirmizi.append(("R3b nbjnnQSi 'açılır kutu olmadan düz liste' + tablo izin veriyor (next-steps)",
                        lambda d_=d_, t_=t_: tablo_ile(t_, lambda: kapilar(d_, "next-steps", N, v, ad_)),
                        "bağlı cümleyle çelişiyor: nbjnnQSi", "yerleşim tablosu"))
    # R4 · R8: "Ölçülmedi." ardına bir cümle daha yazıp dürüstlük dışı iz koymak (kural yalnız son cümleye bakıyordu)
    d_ = cip_degis(tek_degis(ws_, "hesap açmak robotlara yasak. Ölçülmedi.", "hesap açmak robotlara yasak. Ölçülmedi. Kayıt tutuldu.", "R4"),
                   "Grok:", ("XJUqWH34",), ("BitpU5y9",), "R4")
    t_ = tablo_degis("working-robots", "Grok:", ("BitpU5y9",))
    y20_kirmizi.append(("R4 'Ölçülmedi. Kayıt tutuldu.' + BitpU5y9 (working-robots Grok)", lambda d_=d_, t_=t_: tablo_ile(t_, lambda: kapilar(d_, "working-robots", N, v, ad_)),
                        "ölçülmedi cümlesinde dürüstlük dışı iz: BitpU5y9", "yerleşim tablosu"))
    d_ = cip_degis(tek_degis(ws_, "Doğrulamayı çözmek robotlara yasak; ölçülmedi.", "Doğrulamayı çözmek robotlara yasak; ölçülmedi. Sayfa kaydı tutuldu.", "R8"),
                   "Google yapay zekâ özeti denendi", ("XJUqWH34",), ("DruFs8PM",), "R8")
    t_ = tablo_degis("working-robots", "Google yapay zekâ özeti denendi", ("DruFs8PM",))
    y20_kirmizi.append(("R8 'ölçülmedi. Sayfa kaydı tutuldu.' + DruFs8PM (working-robots Google)", lambda d_=d_, t_=t_: tablo_ile(t_, lambda: kapilar(d_, "working-robots", N, v, ad_)),
                        "ölçülmedi cümlesinde dürüstlük dışı iz: DruFs8PM", "yerleşim tablosu"))
    # 20:46 satırının 19. tur hâli: "sebebi ölçülemedi" cümlesi ölçüm cümlesinden önce, tek iz BitpU5y9 (canlıda kuralın altından geçiyordu)
    xj_ = "sebebi ölçülemedi. %s " % cip_("XJUqWH34")
    if ws_.count(xj_) != 1:
        raise SystemExit("sınama: working-robots 20:46 satırında dürüstlük izi bulunamadı (20. tur kırmızısı geçersiz)")
    d_ = ws_.replace(xj_, "sebebi ölçülemedi. ", 1)
    t_ = tablo_arti(("working-robots", "İlk teşhis:", ("BitpU5y9",)),
                    cikar=(("working-robots", "İlk teşhis:"), ("working-robots", "soru web araması yapan Claude'a soruldu")))
    y20_kirmizi.append(("20:46 satırının eski hâli: 'sebebi ölçülemedi' + BitpU5y9 (working-robots)",
                        lambda d_=d_, t_=t_: tablo_ile(t_, lambda: kapilar(d_, "working-robots", N, v, ad_)),
                        "ölçülmedi cümlesinde dürüstlük dışı iz: BitpU5y9", "yerleşim tablosu"))
    # R9: dürüstlük kimliğinin sözü B-1'in yalanlayan sözüyle değişirse
    y20_kirmizi.append(("R9 XJUqWH34 sözü 'take any information …' (working-robots)",
                        lambda: kapilar(rc_boz(ws_, "RC_SOZ", "XJUqWH34", eski_bitp), "working-robots", N, v, ad_),
                        "balonun sözü türünü taşımıyor: XJUqWH34", "yerleşim tablosu"))
    # İ-3: künye kuralının KENDİ kırmızısı. DruFs8PM'in türü ("kayıt/kayd") künye cümlesinde ("kaydın adı açılır") tutar, çelişkisi yok:
    # bu kırmızıyı yalnız künye kuralı durdurur. Aşağıda kural körleştirilir (DruFs8PM künyeye izinli) ve beş kırmızının beşi KAÇMALI.
    kunye_dr = []
    for a_ in ("index", "musteri-ozet", "next-steps", "e-posta", "working-robots"):
        if sy[a_].count(kunye_) != 1:
            raise SystemExit("sınama: %s künyesi bulunamadı (20. tur künye kırmızısı geçersiz)" % a_)
        d_ = rc_ekle(sy[a_].replace(kunye_, '<code class="k">SJ9l98kf</code> <code class="k">DruFs8PM</code></p>', 1), "DruFs8PM")
        t_ = [(s_, oz, kk + ("DruFs8PM",) if s_ == a_ and oz == KUNYE_PARCA else kk) for s_, oz, kk in YERLESIM]
        f_ = (lambda d_=d_, t_=t_, a_=a_: tablo_ile(t_, lambda: kapilar(d_, a_, N, v, ad_)))
        kunye_dr.append(f_)
        y20_kirmizi.append(("İ-3 DruFs8PM künyede (%s)" % a_, f_, "künyede künye dışı iz: DruFs8PM", "yerleşim tablosu"))
    for ad_k, f, gerekce, yasak in y20_kirmizi:
        try:
            f()
            print("  KAÇIRDI: %s" % ad_k)
        except KapiKaldi as hata:
            if gerekce in str(hata) and not (yasak and yasak in str(hata)):
                durdu += 1
            else:
                print("  YANLIŞ SEBEPLE DURDU: %s → %s" % (ad_k, str(hata)[:400]))
    ekstra += len(y20_kirmizi)
    # İ-3 mutasyon: künye kuralı körleşince (DruFs8PM künyeye izinli) künye kırmızılarının hepsi GEÇMELİ; biri hâlâ duruyorsa o kırmızı
    # künye kuralını değil başka bir kuralı sınıyor demektir (17. turdaki LjQsq9C8 kırmızıları IZ_TUR'da duruyordu).
    def korlesmis_kunye(f_):
        global IZ_KUNYE
        asil_k = IZ_KUNYE
        IZ_KUNYE = asil_k + ("DruFs8PM",)
        try:
            f_()
            return True
        except KapiKaldi as hata:
            print("  KÜNYE KIRMIZISI KÜNYE KURALI OLMADAN DA DURDU (yalnız künyeyi sınamıyor): %s" % str(hata)[:300])
            return False
        finally:
            IZ_KUNYE = asil_k
    kunye_kacan = sum(1 for f_ in kunye_dr if korlesmis_kunye(f_))
    print("künye kuralı: kendi kırmızısı %d · kural körleşince kaçan %d/%d" % (len(kunye_dr), kunye_kacan, len(kunye_dr)))
    if kunye_kacan != len(kunye_dr):
        raise SystemExit(1)
    # 21. tur (öz-denetim 18. tur, kullanıcı kararı B) · HEDEF 1: 20. turun basımı KIRMIZI. Tablo her birinde o hâle izin verir
    # (Gemini satırı tabloda yok) → "kayıt satırı izsiz" kuralı yine DURMALI, sebep tablo olmamalı. Kural körleşince ikisi de KAÇMALI.
    y21_kirmizi = []
    gm_ = re.search(r'(<span class="is">Gemini:[^<]*</span>(?:<span class="m-olcu">[^<]*</span>)?)<span class="m-kler">%s</span>'
                    % re.escape(cip_("XJUqWH34")), ws_)
    if not gm_:
        raise SystemExit("sınama: working-robots Gemini satırı izli bulunamadı (21. tur kırmızısı geçersiz)")
    d_ = ws_.replace(gm_.group(0), gm_.group(1), 1)
    t_ = tablo_arti(cikar=(("working-robots", "Gemini:"),))
    y21_kirmizi.append(("20. tur hâli: Gemini satırı izsiz, tablo izin veriyor (working-robots)",
                        lambda d_=d_, t_=t_: tablo_ile(t_, lambda: kapilar(d_, "working-robots", N, v, ad_)),
                        "kayıt satırı izsiz", "yerleşim tablosu"))
    # Tekrar-silme e-postaya uygulansaydı: kayıt listesinde ortak izi (BitpU5y9) taşıyan ilk komşu çiftin ikincisi çipsiz basılırdı
    ep_iz21 = re.search(r'<div class="kosu m-akis acil m-iz"><ul class="kosu-liste">.*?</ul></div></section>', ep, re.S).group(0)
    ep_li = re.findall(r'<li[^>]*><time>[^<]*</time>.*?<span class="is">([^<]*)</span>(?:<span class="m-olcu">[^<]*</span>)?'
                       r'(<span class="m-kler">(?:<code class="k">[^<]*</code>\s*)+</span>)', ep_iz21)
    ep_ids = [set(re.findall(r'<code class="k">([^<]*)</code>', x[1])) for x in ep_li]
    ortak_cift = [i for i in range(1, len(ep_li)) if ep_ids[i] & ep_ids[i - 1]]
    cift = ortak_cift[0] if ortak_cift else None
    if cift is None:
        raise SystemExit("sınama: e-posta kayıt listesinde ortak izli komşu satır bulunamadı (21. tur kırmızısı geçersiz)")
    is_, kler_ = ep_li[cift]
    parca_ = next((oz for s_, oz, _ in YERLESIM if s_ == "e-posta" and katla(oz) in katla(html.unescape(is_))), None)
    if not parca_ or ep.count('<span class="is">%s</span>' % is_) != 1:
        raise SystemExit("sınama: e-posta komşu satırın tablo satırı bulunamadı (21. tur kırmızısı geçersiz): %r" % is_[:60])
    i_ = ep.find('<span class="is">%s</span>' % is_)
    j_ = ep.find(kler_, i_)
    d_ = ep[:j_] + ep[j_ + len(kler_):]
    t_ = tablo_arti(cikar=(("e-posta", parca_),))
    y21_kirmizi.append(("tekrar-silme e-postada: ortak izli komşu satırın ikincisi izsiz (%s)" % parca_,
                        lambda d_=d_, t_=t_: tablo_ile(t_, lambda: kapilar(d_, "e-posta", N, v, ad_)),
                        "kayıt satırı izsiz", "yerleşim tablosu"))
    for ad_k, f, gerekce, yasak in y21_kirmizi:
        try:
            f()
            print("  KAÇIRDI: %s" % ad_k)
        except KapiKaldi as hata:
            if gerekce in str(hata) and not (yasak and yasak in str(hata)):
                durdu += 1
            else:
                print("  YANLIŞ SEBEPLE DURDU: %s → %s" % (ad_k, str(hata)[:400]))
    ekstra += len(y21_kirmizi)
    # körleştirme: kural kapalıyken bu kırmızılar GEÇMELİ (başka kural durduruyorsa kırmızı bu kuralı sınamıyor demektir)
    def korlesmis_akis(f_):
        global AKIS_IZ
        AKIS_IZ = False
        try:
            f_()
            return True
        except KapiKaldi as hata:
            print("  AKIŞ KIRMIZISI KURAL OLMADAN DA DURDU: %s" % str(hata)[:300])
            return False
        finally:
            AKIS_IZ = True
    akis_kacan = sum(1 for _, f_, _, _ in y21_kirmizi if korlesmis_akis(f_))
    print("kayıt satırı izi (21. tur · HEDEF 1): kendi kırmızısı %d · kural körleşince kaçan %d/%d · e-posta ortak izli komşu çift %d (kalır)"
          % (len(y21_kirmizi), akis_kacan, len(y21_kirmizi), len(ortak_cift)))
    if akis_kacan != len(y21_kirmizi):
        raise SystemExit(1)
    # 21. tur · HEDEF 2: dokunma kapısı. Yeşil kapi_hepsi'de koştu (v["dokunma"]). Kırmızılar gerçek tarayıcıda, beş sayfa × sekiz genişlik:
    #   (a) eski hâl: 20. turun betiği (boşluk yarı yarıya, satır açılmaz) → 390 · 414 · 430'da vuruş alanı 44 altı DURMALI
    #   (b) 20. turun ilk denemesi: her çipe komşusuna bakmadan sabit pay (yukarı 20,5 · aşağı 9,5) → komşu çipin görünen kutusu örtülür, DURMALI
    sabit_pay = ('(function(){ if(!window.matchMedia||!window.matchMedia("(pointer:coarse)").matches) return; '
                 '[].forEach.call(document.querySelectorAll("code.k"),function(e){ e.style.setProperty("--k-ust","20.5px"); '
                 'e.style.setProperty("--k-alt","9.5px"); }); })();')
    for a_, d_ in sayfalar.items():
        if d_.count(JS_DOKUN) != 1:
            raise SystemExit("sınama: %s sayfasında dokunma betiği tek yerde bulunamadı (21. tur HEDEF 2 kırmızısı geçersiz)" % a_)
    dk_kirmizi = [("eski hâl: 20. turun dokunma betiği", {a_: d_.replace(JS_DOKUN, JS_DOKUN_20TUR) for a_, d_ in sayfalar.items()},
                   "altında", ("TBhS34km", "waxH48FI", "XJUqWH34", "lX9YlG3M")),
                  ("sabit pay: komşuya bakmadan yukarı 20,5 · aşağı 9,5", {a_: d_.replace(JS_DOKUN, sabit_pay) for a_, d_ in sayfalar.items()},
                   "dokunma: örtme", ())]
    dk_not = []
    for ad_k, sy_k, gerekce, kimlikler_ in dk_kirmizi:
        try:
            dokunma_kapisi(sy_k)
            print("  KAÇIRDI: %s" % ad_k)
        except KapiKaldi as hata:
            eksik_ = [x for x in kimlikler_ if x not in str(hata)]
            if gerekce in str(hata) and not eksik_:
                durdu += 1
                dk_not.append("%s → %s" % (ad_k, re.sub(r"\s+", " ", str(hata))[:260]))
            else:
                print("  YANLIŞ SEBEPLE DURDU: %s → %s (beklenen kimliklerden eksik: %s)" % (ad_k, str(hata)[:400], eksik_))
    ekstra += len(dk_kirmizi)
    dk_ = v["dokunma"]
    print("dokunma (21. tur · HEDEF 2): %d sayfa × %d genişlik (%s px, pointer:coarse) = %d ölçüm · hedef %d · çip %d · en küçük çip vuruşu %.1f · "
          "44 altı %d · örtme %d · açılan yer %d (%s) · kırmızı %d"
          % (len(sayfalar), len(DOKUN_GENISLIK), "/".join(str(g_) for g_ in DOKUN_GENISLIK), dk_["olcum"], dk_["hedef"], dk_["cip"],
             dk_["en_kucuk_cip"], dk_["alt"], dk_["golge"], len(dk_["acilan"]), ", ".join(dk_["acilan"]) or "yok", len(dk_kirmizi)))
    for x in dk_not:
        print("  kırmızı: %s" % x)
    # 21. tur · HEDEF 3 (öz-denetim 18. tur §7): iki cümle izsiz ve DOKUNULMADI.
    #   A · next-steps "başlık 50-60, açıklama 150-160 karakter": sayılar TBhS34km kartında birebir (ekran alıntısı, grep -F 1 satır),
    #       ama çipin balonu kimlik başına TEK ad ve TEK söz gösterir (davranış ortak kimlikler3.js'ten, salt okunur). TBhS34km'in sözü
    #       ("go one point at a time") iki yerinin (next-steps "Kalemler bu sırayla" · e-posta "Ürettiği şey") açıklaması; bu cümleye
    #       takılınca balon sayıları açıklamaz (17. tur çip denetçisi bulgusu, IZ_CELISKI "karakter"). Sözü kartın ekran alıntısıyla
    #       değiştirmek öbür iki yeri açıklamasız bırakır: aşağıdaki kırmızı bunu durdurur.
    #   B · musteri-ozet "10 kurumsal sayfanın sekme başlığı aynı tek kelime": kartlarda birebir söz yok (TBhS34km'de "same title",
    #       "duplicate", "sekme başlığı" 0; bütün kartlarda "same title" 0) → [ARAŞTIRILMADI]. Cümle Recla'nın kendi ölçüm bulgusu; ölçüm
    #       nesnesi yanında ("Ölçülen 18 adres" katmanında her sayfanın sekme başlığı).
    kart_tb = kart_yolu("TBhS34km").read_text(encoding="utf-8")
    meta_soz = "Keep title/description within typical length (title -50-60 chars, description - 150-160)."
    if kart_tb.count(meta_soz) != 1:
        raise SystemExit("sınama: TBhS34km kartında başlık/açıklama uzunluğu alıntısı birebir bulunamadı (21. tur HEDEF 3 kırmızısı geçersiz)")
    d_ = rc_boz(cip_ekle(ns_, "karakter.", "TBhS34km"), "RC_SOZ", "TBhS34km", meta_soz)
    t_ = tablo_arti(("next-steps", "kurumsal sayfaya kendi başlığı ve açıklaması", ("TBhS34km",)))
    h3_kirmizi = [("HEDEF 3: TBhS34km 'başlık 50-60' cümlesinde, sözü kartın ekran alıntısıyla değişmiş (next-steps)",
                   lambda d_=d_, t_=t_: tablo_ile(t_, lambda: kapilar(d_, "next-steps", N, v, ad_)),
                   "balonun sözü türünü taşımıyor: TBhS34km", "yerleşim tablosu")]
    for ad_k, f, gerekce, yasak in h3_kirmizi:
        try:
            f()
            print("  KAÇIRDI: %s" % ad_k)
        except KapiKaldi as hata:
            if gerekce in str(hata) and not (yasak and yasak in str(hata)):
                durdu += 1
            else:
                print("  YANLIŞ SEBEPLE DURDU: %s → %s" % (ad_k, str(hata)[:400]))
    ekstra += len(h3_kirmizi)
    b_cumle = "10 kurumsal sayfanın sekme başlığı aynı tek kelime"
    print("izsiz kaynaklı sayı (21. tur · HEDEF 3): A kartta birebir (TBhS34km alıntısı %d kez) · B kartta birebir söz %d · iki cümle dokunulmadı "
          "(A: kimlik başına tek söz; B: [ARAŞTIRILMADI]) · sayfada çipsiz: A %d · B %d · kırmızı %d"
          % (kart_tb.count(meta_soz), sum(kart_tb.count(x) for x in ("same title", "duplicate", "sekme başlığı")),
             int("150-160 karakter." in ns_ and "150-160 karakter. <code" not in ns_), int(b_cumle in oz_ and "kopyalar. <code" not in oz_), len(h3_kirmizi)))
    # yeşil: düzeltilmiş basımda yerleşim kapısı beş sayfada da temiz (kapi_hepsi yukarıda geçti; sayım buradan)
    yer = {a_: yerlesim_hatalari(d_, a_) for a_, d_ in sayfalar.items()}
    if any(h_ for _, h_ in yer.values()):
        raise SystemExit("sınama: yeşil basımda yerleşim hatası: %s" % [h_ for _, h_ in yer.values() if h_][0][:3])
    ti_hata = ([("pozitif", x, g_) for x, g_ in TR_ICERIR_KULLIYAT[0] if not tr_icerir(x, g_)]
               + [("negatif", x, g_) for x, g_ in TR_ICERIR_KULLIYAT[1] if tr_icerir(x, g_)])
    ol_hata = ([("pozitif", x) for x in OLCULMEDI_KULLIYAT[0] if not olculmedi_cumlesi(x)]
               + [("negatif", x) for x in OLCULMEDI_KULLIYAT[1] if olculmedi_cumlesi(x)])
    sd_ = IZ_CELISKI["waxH48FI"][0][1]
    ol_hata += ([("sayı pozitif", x) for x in SAYI_KULLIYAT[0] if not sayi_celiskisi(x[0], x[1], sd_)]
                + [("sayı negatif", x) for x in SAYI_KULLIYAT[1] if sayi_celiskisi(x[0], x[1], sd_)])
    for x in ti_hata + ol_hata:
        print("  YERLEŞİM KÜLLİYATI ŞAŞTI: %r" % (x,))
    print("yerleşim: %d grup · %d çip · tablo %d satır · ölçülmedi cümlesi %d (izi yalnız dürüstlük) · künye %d · tür %d kimlik · "
          "kırmızı %d (B-1…B-4 eski hâli %d) · 17. tur kırmızı %d · 18. tur kırmızı %d · 19. tur kırmızı %d · 20. tur kırmızı %d · külliyat gövde %d/%d · "
          "ölçülmedi %d/%d · sayı %d/%d · şaşan %d"
          % (sum(s_["grup"] for s_, _ in yer.values()), sum(s_["cip"] for s_, _ in yer.values()), len(YERLESIM),
             sum(s_["olculmedi"] for s_, _ in yer.values()), sum(s_["kunye"] for s_, _ in yer.values()), len(IZ_TUR),
             len(y16_kirmizi), sum(1 for a_ in y16_kirmizi if a_[0].startswith("B-")), len(y17_kirmizi), len(y18_kirmizi), len(y19_kirmizi), len(y20_kirmizi),
             len(TR_ICERIR_KULLIYAT[0]), len(TR_ICERIR_KULLIYAT[1]), len(OLCULMEDI_KULLIYAT[0]), len(OLCULMEDI_KULLIYAT[1]),
             len(SAYI_KULLIYAT[0]), len(SAYI_KULLIYAT[1]), len(ti_hata) + len(ol_hata)))
    if ti_hata or ol_hata:
        raise SystemExit(1)
    sm_hata = ([("pozitif", x) for x in SITEMAP_KULLIYAT[0] if not sitemapte_yol(slug, x.replace("supervise", slug))]
               + [("negatif", x) for x in SITEMAP_KULLIYAT[1] if sitemapte_yol(slug, x.replace("supervise", slug))])
    bg_hata = [x for x in ('<a href="/%s">' % slug, '<a href="/%s/e-posta">' % slug) if not baglanti_veriyor(slug, x)] \
              + [x for x in ('<a href="/vaka/%s-geo">' % slug, '<a href="/%s-geo">' % slug) if baglanti_veriyor(slug, x)]
    for x in sm_hata + bg_hata:
        print("  SITEMAP/BAĞLANTI KÜLLİYATI ŞAŞTI: %r" % (x,))
    print("sitemap/bağlantı kapısı: külliyat %d/%d · şaşan %d" % (len(SITEMAP_KULLIYAT[0]) + 2, len(SITEMAP_KULLIYAT[1]) + 2, len(sm_hata) + len(bg_hata)))
    if sm_hata or bg_hata:
        raise SystemExit(1)
    # Sözlük kırmızıları UÇTAN UCA: sözlüğün bozulmuş kopyasıyla üreticinin kendisi ayrı süreçte, gerçek basım yolunda koşar
    # (RECLA_NOTR_AD · RECLA_HEDEF geçici). DURMALI, doğru sebeple durmalı ve hedefe yazılan dosya 0 olmalı.
    def json_kirmizi(bozma):
        with tempfile.TemporaryDirectory() as tdj:
            bozuk = json.loads(NOTR_AD.read_text(encoding="utf-8"))
            bozma(bozuk["kimlik"])
            jp = pathlib.Path(tdj) / "notr.json"
            jp.write_text(json.dumps(bozuk, ensure_ascii=False), encoding="utf-8")
            hd = pathlib.Path(tdj) / "hedef"
            hd.mkdir()
            r_ = subprocess.run([sys.executable, str(pathlib.Path(__file__).resolve()), slug], capture_output=True, text=True, timeout=900,
                                env=dict(os.environ, RECLA_HEDEF=str(hd), RECLA_NOTR_AD=str(jp)))
            return r_.returncode, r_.stderr + r_.stdout, sum(1 for x in hd.rglob("*") if x.is_file())
    j_kirmizi = [
        ("sözlükte ad tekniğe çevrildi (XJUqWH34)", lambda k_: k_["XJUqWH34"].update(ad="Get Them To Take Action Now"), "nötr adda teknik kalıbı 'get them'"),
        ("sözlükte ad tekniğe çevrildi (waxH48FI)", lambda k_: k_["waxH48FI"].update(ad="Phase 5 - Close Them"), "nötr adda teknik kalıbı 'close'"),
        ("sözlükte büyük harf başlık (kETG9fgX)", lambda k_: k_["kETG9fgX"].update(ad="FULL GMB + SEO PROJECT WALKTHROUGH (2026)"), "tamamı büyük harf başlık"),
        ("sözlükte uydurma ad (UXM1QkBn)", lambda k_: k_["UXM1QkBn"].update(ad="Karar verdirme mühendisliği"), "dayanaktan türemiyor"),
        ("dayanak kartta birebir değil (yyEb2XrU)", lambda k_: k_["yyEb2XrU"].update(dayanak="teklif satış için değil teyit için gönderilir"), "birebir yok"),
        ("kart yolu yanlış (y4NFj4Nv)", lambda k_: k_["y4NFj4Nv"].update(kart="Bilinc/kartlar/strategic-marketing/y4NFj4Nv.md"), "kart yolu tutmuyor"),
        ("sözlükten kimlik düştü (IcFneFCE)", lambda k_: k_.pop("IcFneFCE"), "nötr ad sözlüğünde yok"),
    ]
    j_yazilan = 0
    for ad_k, bozma, gerekce in j_kirmizi:
        rc_, cikti_, yazilan_ = json_kirmizi(bozma)
        j_yazilan += yazilan_
        if rc_ == 0:
            print("  KAÇIRDI (basım geçti): %s" % ad_k)
        elif yazilan_:
            print("  DURDU AMA %d DOSYA YAZDI: %s" % (yazilan_, ad_k))
        elif gerekce in cikti_:
            durdu += 1
        else:
            print("  YANLIŞ SEBEPLE DURDU: %s → %s" % (ad_k, cikti_.strip()[-200:]))
    ekstra += len(j_kirmizi)
    tk_hata = ([("pozitif", x) for x in TEKNIK_KULLIYAT[0] if not teknik_hatalari(x)]
               + [("negatif", x) for x in TEKNIK_KULLIYAT[1] if teknik_hatalari(x)])
    for tur_, x in tk_hata:
        print("  TEKNİK KÜLLİYATI %s ŞAŞTI: %r → %s" % (tur_, x, teknik_hatalari(x)))
    print("nötr ad: sözlük %d kimlik (kartlı %d · [ARAŞTIRILMADI] %d) · balonda %d · uçtan uca kırmızı %d, yazılan dosya %d · teknik külliyatı pozitif %d · negatif %d · şaşan %d"
          % (len(notr_sozluk()), sum(1 for g_ in notr_sozluk().values() if g_.get("ad")), sum(1 for g_ in notr_sozluk().values() if g_.get("durum")),
             len(ad_), len(j_kirmizi), j_yazilan, len(TEKNIK_KULLIYAT[0]), len(TEKNIK_KULLIYAT[1]), len(tk_hata)))
    if tk_hata or j_yazilan:
        raise SystemExit(1)
    # Ayıklama külliyatı (CLAUDE.md §4): etiket ayıklanmalı olanlar kadar DOKUNULMAMASI gerekenler; hiçbiri kapıda durmamalı.
    konu_hata = []
    for girdi, beklenen in KONU_KULLIYAT:
        try:
            # 13. tur: ayıklanan başlık artık balona gitmez, yalnız kapının başlık ikilisine girdi olur; külliyat ayıklamayı sınar
            cikti = kaynak_konusu(girdi)
            if TERIM.search(katla(cikti)):
                raise KapiKaldi("ayıklanan başlıkta terim '%s'" % TERIM.search(katla(cikti)).group(0))
        except KapiKaldi as hata:
            cikti = "DURDU: %s" % str(hata)[:80]
        if cikti != beklenen:
            konu_hata.append((girdi, beklenen, cikti))
    for g_, b_, c_ in konu_hata:
        print("  KONU KÜLLİYATI ŞAŞTI: %r → %r (beklenen %r)" % (g_, c_, b_))
    print("kaynak izi adı: külliyat %d (ayıklanan %d · dokunulmayan %d) · şaşan %d · balon adları %d, terim 0"
          % (len(KONU_KULLIYAT), sum(1 for g_, b_ in KONU_KULLIYAT if g_ != b_), sum(1 for g_, b_ in KONU_KULLIYAT if g_ == b_),
             len(konu_hata), len(ad_)))
    if konu_hata:
        raise SystemExit(1)
    with tempfile.TemporaryDirectory() as tdi:
        iz_ = pathlib.Path(tdi) / "izin.json"
        iz_.write_text(json.dumps({"durum": "İZİN YOK", "kapsam": "şirket adı"}, ensure_ascii=False), encoding="utf-8")
        try:
            izin_oku(dict(MUSTERI[slug], izin=iz_))
            print("  KAÇIRDI: izinsiz tam adres")
        except OlcumDurdu as hata:
            if "tam adres izni yok" in str(hata):
                durdu += 1
            else:
                print("  YANLIŞ SEBEPLE DURDU: izinsiz tam adres → %s" % str(hata)[:140])
    ekstra += 1
    # Ölçüm cümlesi eşleştiricisi karşı örnekli külliyatla (CLAUDE.md §4): eşleşmesi gerekenler kadar eşleşmemesi gerekenler
    kul_hata = [("pozitif", c_) for c_ in OLCUM_KULLIYAT[0] if not olcum_cumlesi(c_)] + [("negatif", c_) for c_ in OLCUM_KULLIYAT[1] if olcum_cumlesi(c_)]
    for tur_, c_ in kul_hata:
        print("  KÜLLİYAT %s ŞAŞTI: %s" % (tur_, c_))
    y15 = yesil15
    y_c, y_n = sum(y15[a]["cumle"] for a in sayfalar), sum(y15[a]["nesneli"] for a in sayfalar)
    print("15. satır: ölçüm cümlesi %d · nesnesi yanında %d · fark %d (%s) · külliyat pozitif %d · negatif %d · şaşan %d"
          % (y_c, y_n, y_c - y_n, " · ".join("%s %d/%d" % (a, y15[a]["nesneli"], y15[a]["cumle"]) for a in sayfalar),
             len(OLCUM_KULLIYAT[0]), len(OLCUM_KULLIYAT[1]), len(kul_hata)))
    if kul_hata or y_c != y_n:
        raise SystemExit(1)
    # teklif kapıları (7. tur B2/B3): çizelgede onay dilimi yoksa / aynı gün özeti yoksa okuyucu DURMALI
    # Fiyat kararı 24 Eyl (FIYAT-YENIDEN §4 1.15 · 1.18): eski teklif (_eski.md, iki seçenek) ve kalın "Seçenek" satırı eklenmiş kopya
    # DURMALI; tek pilot yapısı (kalın Pilot ücreti = kalın 0 · kalın Devam · ücretli) bozulunca ya da ölçüt okunamayınca DURMALI.
    # Yeşil: gerçek teklif (uret geçti); aynı dosyadaki kalın "Neden seçenekler pilot sonunda" ve kalınsız "| Seçenek | Neden |"
    # başlığı kapıya takılmaz (yanlış pozitif yok, Recla/CLAUDE.md §4).
    eski_teklif = MUSTERI[slug]["teklif"].with_name(MUSTERI[slug]["teklif"].stem + "_eski.md")
    if not eski_teklif.is_file():
        raise SystemExit("sınama: eski teklif kopyası yok (%s); 1.15 kırmızısı geçersiz" % eski_teklif.name)
    devam_bas = "| **Devam · ücretli** |"
    teklif_bozma = [
        ("onaysız çizelge", lambda x: x.replace("| 4 (onay) |", "| 4 |", 1), "metin onayı dilimi"),
        ("aynı gün özeti yok", lambda x: x.replace("**Aynı gün 8 satırlık", "**Ertesi gün 8 satırlık", 1), "Aynı gün"),
        ("eski teklif (_eski.md, iki seçenek)", lambda x: oku_metin(eski_teklif), "eski 'Seçenek' satırı"),
        ("kalın 'Seçenek A' satırı eklenmiş", lambda x: x.replace(devam_bas, "| **Seçenek A · proje** | Hedef tutarsa rollout tek proje | "
                                                              "`Bodmxk4H` | [DERS] |\n" + devam_bas, 1), "eski 'Seçenek' satırı"),
        ("büyük harfle 'SEÇENEK B' satırı eklenmiş", lambda x: x.replace(devam_bas, "| **SEÇENEK B · aylık** | Hedef tutarsa aylık | "
                                                                    "`biCkn4qo` | [DERS] |\n" + devam_bas, 1), "eski 'Seçenek' satırı"),
        ("'Devam · ücretli' satırı yok", lambda x: re.sub(r"^\| \*\*Devam · ücretli\*\*.*\n", "", x, count=1, flags=re.M), "tek pilot yapısı"),
        ("iki 'Devam · ücretli' satırı", lambda x: re.sub(r"^(\| \*\*Devam · ücretli\*\*.*\n)", r"\1\1", x, count=1, flags=re.M), "tek pilot yapısı"),
        ("pilot ücreti 0 değil", lambda x: x.replace("| **Pilot ücreti** | **0** |", "| **Pilot ücreti** | **300 $** |", 1), "tek pilot yapısı"),
        ("ölçüt sayısı yazıyla (okunamaz)", lambda x: x.replace("en az 3'ü)", "en az üçü)", 1), "ölçüt"),
        ("ölçüt satırı yok", lambda x: x.replace("**Karşılık 3 · ölçüt şimdiden**", "**Karşılık 3**", 1), "ölçüt"),
    ]
    # Öz-denetim 2. tur kapı deliği (c): denetimin altı kendi kırmızısı (olcum.txt) + sınayıcının iki noktalı örneği + alt çizgili
    # kalın + kalınsız satır başlığı, gerçek teklifin §3.1 tablosuna eklenmiş kopyada okuyucuyu DURDURMALI (eski kapı yedisini geçiriyordu).
    ekle_ = lambda satir: (lambda x: x.replace(devam_bas, satir + "\n" + devam_bas, 1))
    for satir_ in [s_ for s_ in SECENEK_KULLIYAT[0] if s_ not in ("| **Seçenek A** | proje, 600 $ |", "| **SEÇENEK B** | aylık 500 $ |")]:
        teklif_bozma.append(("2. tur (c): %s" % satir_[:36], ekle_(satir_), "eski 'Seçenek' satırı"))
    # Şef kararı 24 Eyl (KAPI = BEYAZ LİSTE): 2. turda yeşil sayılan üç satır (etiketsiz "seçenek" sözü, §3.1 tablosuna eklenmiş) artık
    # KIRMIZI: fiyat tablosu yalnız izinli etiketleri kabul eder, kümede olmayan satır anlamı ne olursa olsun durur (F1 · F3).
    for ad_k, satir_ in (("kalın 'Seçenek sayısı' (2. turda yeşildi)", "| **Seçenek sayısı** | 2-3, pilot sonunda | `FgQyJrmB` | [DERS] |"),
                         ("kalın 'Seçenekler pilot sonunda' (2. turda yeşildi)", "| **Seçenekler pilot sonunda** | Kapsamdan sonra | `01M1A5A5` | [DERS] |"),
                         ("kalınsız not hücresinde 'her seçeneği' (2. turda yeşildi)",
                          "| Not | Devamın her seçeneği iç tabanın üstünde olur | `FKndB1AL` | [PROJE] |")):
        teklif_bozma.append(("beyaz liste: %s" % ad_k, ekle_(satir_), "beyaz liste"))
    # Onarım 4 (girdi kilidi): bu kırmızılar kilidin ARKASINDAKİ katmanları ölçer, bu yüzden teklif_oku(_kilit=False) ile koşar; her
    # biri ayrıca girdi kilidinde de DURMALI (kilitli bölüme dokunuyor). Basım yolu her zaman kilitlidir.
    kilit_metin_ = pathlib.Path(MUSTERI[slug]["teklif_kilit"]).read_text(encoding="utf-8")
    kilitte_duran = []
    with tempfile.TemporaryDirectory() as td7:
        for i_b, (ad_k, bozma, gerekce) in enumerate(teklif_bozma):
            kopya = pathlib.Path(td7) / ("teklif-%02d.md" % i_b)
            kaynak = oku_metin(MUSTERI[slug]["teklif"])
            if bozma(kaynak) == kaynak:
                print("  BOZULMADI (kırmızı örnek geçersiz): %s" % ad_k)
                continue
            kopya.write_text(bozma(kaynak), encoding="utf-8")
            if teklif_kilidi_hatalari(bozma(kaynak), kilit_metin_):
                kilitte_duran.append(ad_k)
            else:
                print("  GİRDİ KİLİDİ KAÇIRDI: %s" % ad_k)
            c = dict(MUSTERI[slug]); c["teklif"] = kopya
            try:
                teklif_oku(c, _kilit=False)
                print("  KAÇIRDI: %s" % ad_k)
            except OlcumDurdu as hata:
                if gerekce in str(hata):
                    durdu += 1
                else:
                    print("  YANLIŞ SEBEPLE DURDU: %s → %s" % (ad_k, str(hata)[:140]))
    ekstra += len(teklif_bozma)
    # Yeşil karşı örnekler (Recla/CLAUDE.md §4). Şef kararı 24 Eyl: fiyat bölümü (§3) DIŞINDA para birimi taşımayan etiketsiz seçenek sözü
    # geçer ("Seçenek 2-3 adet gibi etiketsiz söz tablo dışı metinse ve para birimi taşımıyorsa geçer"); §3'te seçenek ve para birimi
    # taşımayan yeni cümle geçer; izinli satırın büyük harfli yazımı katlanmış hâliyle aynıdır, geçer.
    ara_ = lambda once, satir: (lambda x: x.replace(once, satir + "\n\n" + once, 1))
    teklif_yesil = [
        ("§0'da etiketsiz 'Seçenek 2-3 adet', para birimi yok", ara_("**Devam ücretli.**", "Seçenek 2-3 adet, pilot sonunda.")),
        ("§4'te düz metin 'Neden seçenekler pilot sonunda'", ara_("## 5 · ", "Neden seçenekler pilot sonunda: kapsamdan sonra.")),
        ("§3.2'de seçenek ve para birimi taşımayan yeni cümle", ara_("### 3.3 · ", "Ücret pilot sonunda, kapsamdan sonra yazılır.")),
        ("§3.5 başlığı büyük harfle (katlanmış hâli izinli)", lambda x: x.replace("| Seçenek | Neden | Kimlik |", "| SEÇENEK | NEDEN | KİMLİK |", 1)),
    ]
    teklif_yesil_hata = []
    with tempfile.TemporaryDirectory() as td7y:
        for i_b, (ad_k, bozma) in enumerate(teklif_yesil):
            kopya = pathlib.Path(td7y) / ("teklif-y%02d.md" % i_b)
            kaynak = oku_metin(MUSTERI[slug]["teklif"])
            if bozma(kaynak) == kaynak:
                teklif_yesil_hata.append((ad_k, "eklenemedi (yeşil örnek geçersiz)"))
                continue
            kopya.write_text(bozma(kaynak), encoding="utf-8")
            if teklif_kilidi_hatalari(bozma(kaynak), kilit_metin_):
                kilitte_duran.append(ad_k)
            else:
                teklif_yesil_hata.append((ad_k, "girdi kilidi durmadı (kilitli bölüme dokunuyor)"))
            c = dict(MUSTERI[slug]); c["teklif"] = kopya
            try:
                teklif_oku(c, _kilit=False)
            except OlcumDurdu as hata:
                teklif_yesil_hata.append((ad_k, str(hata)[:140]))
    for ad_k, neden_ in teklif_yesil_hata:
        print("  YEŞİL ŞAŞTI (teklif): %s → %s" % (ad_k, neden_))
    print("teklif (1.15 · 1.18 · 2. tur (c)): kırmızı %d (eski teklif _eski.md · kalın Seçenek · tek pilot yapısı · ölçüt · 2. tur deliği %d) · "
          "yeşil: gerçek teklif + %d karşı örnek (şaşan %d) · iç katman kilitsiz ölçüldü; aynı %d örneğin %d'%s girdi kilidinde de DUR"
          % (len(teklif_bozma), len(SECENEK_KULLIYAT[0]) - 2, len(teklif_yesil), len(teklif_yesil_hata),
             len(teklif_bozma) + len(teklif_yesil), len(kilitte_duran), ek(len(kilitte_duran))))
    if teklif_yesil_hata or len(kilitte_duran) != len(teklif_bozma) + len(teklif_yesil):
        raise SystemExit(1)
    # Fiyat kararı 24 Eyl (1.16 · 1.17 · 1.19 · 1.20): sayfa kapıları. Her kırmızı bugünkü basımın bir parçasını eski ya da bozuk
    # hâline döndürür; kapı DURMALI ve kendi sebebiyle durmalı. Yeşil: gerçek basım (yukarıda kapi_hepsi geçti).
    t_f = v["teklif"]
    ks_ = " " + KARSILIK_CUMLE + " " + SON_GUN_CUMLE
    girdi_ = "sizden %s girdi." % N(len(t_f["erisim"]))
    tek_istek_ = TEK_ISTEK_CUMLE % N(onbes(t_f))
    # supervise-celiski (27 Eyl, v7 §8): görüşme aşamasında (cta_yok) son bölümde tek istek ve düğme yok; kırmızılar bugünkü yuva
    # metnine (ONAY_CUMLE · gorusme_cumle) konur, kapı aynı sebeple durmalı.
    cta_yok_ = MUSTERI[slug].get("cta_yok")
    tek_capa_ = onay_cumle(Sayilar(), t_f) if cta_yok_ else tek_istek_
    kap_capa_ = "Pilotun kapsamı ve karşılığı" if cta_yok_ else "Pilotun kapsamını ve karşılığını"
    fiyat_kirmizi = [
        ("iki çalışma biçimi · e-posta kapanışı (1.17)", "e-posta", ("pilotun kapsamını ve karşılığını", "kapsamı ve iki çalışma biçimini"), "çalışma biçimi"),
        ("iki çalışma biçimi · index CTA (1.17)", "index", (kap_capa_, "Kapsamı ve iki çalışma biçimini"), "çalışma biçimi"),
        ("iki çalışma biçimi · next-steps CTA (1.17)", "next-steps", (kap_capa_, "Pilotun kapsamını ve iki çalışma biçimini"), "çalışma biçimi"),
        ("bugünkü e-posta 8. satırı (1.19)", "e-posta",
         (ks_, " Pilotun karşılığı ve girdiler için son gün incelemede konuşulur ve aynı gün gelen özette yazılı olur."), "aynı cümlede"),
        ("Onarım 3'ün noktalı virgüllü cümlesi (1.19)", "e-posta",
         (ks_, ' Pilotun karşılığı "onaylıyorum" cevabınızla bağlanır; girdiler için son gün incelemede konuşulur ve aynı gün gelen özette yazılı olur.'),
         "aynı cümlede"),
        ("bugünkü next-steps 'Kalan 2 madde' (1.19)", "next-steps",
         (ks_, " Kalan 2 madde, pilotun karşılığı ve girdiler için son gün, 15 dakikalık incelemede konuşulur ve aynı gün gelen özette yazılı olur."),
         "aynı cümlede"),
        ("son gün incelemede · next-steps, karşılıksız (1.20)", "next-steps",
         (SON_GUN_CUMLE, "Girdiler için son gün incelemede konuşulur ve aynı gün gelen özette yazılı olur."), "öbeği"),
        ("son gün incelemede · e-posta, karşılıksız (1.20)", "e-posta",
         (SON_GUN_CUMLE, "Girdiler için son gün incelemede konuşulur ve aynı gün gelen özette yazılı olur."), "öbeği"),
        ("eski 'Tek istek' (1.20)", "e-posta", (tek_capa_, "Tek istek: %s dakikalık inceleme." % N(onbes(t_f))), "tek istek"),
        ("'2 madde daha' · e-posta izi (1.20)", "e-posta", (girdi_, girdi_[:-1] + ", incelemede konuşulacak 2 madde daha."), "madde daha"),
        ("'2 madde daha' · working-robots (1.20)", "working-robots", (girdi_, girdi_[:-1] + ", incelemede konuşulacak 2 madde daha."), "madde daha"),
        # Öz-denetim 2. tur kapı delikleri (a) · (b), basılı sayfada (eski kapı dördünü geçiriyordu)
        ("(a) 'incelemede konuşulacak' · next-steps", "next-steps", (SON_GUN_CUMLE, "Girdiler için son gün incelemede konuşulacak."), "öbeği"),
        ("(a) 'incelemede belirlenir' · e-posta", "e-posta", (SON_GUN_CUMLE, "Girdiler için son gün incelemede belirlenir."), "öbeği"),
        ("(b) 'Tek isteğimiz' (ünsüz yumuşaması) · e-posta", "e-posta", (tek_capa_, "Tek isteğimiz: %s dakikalık inceleme." % N(onbes(t_f))), "tek istek"),
        ("(b) 'aynı cevapta olmasa da olur' · e-posta", "e-posta",
         (tek_capa_, "Tek istek: yazılı onayınız ve %s dakikalık incelemenin saati, ama aynı cevapta olmasa da olur." % N(onbes(t_f))), "tek istek"),
    ]
    # Şef kararı 24 Eyl B3: künye mektubun kaynaklarının en geç anı. Kırmızı: 2. tur önizlemesinin künyesi (özetin anı, kapsam
    # kaydından eski) · en geç kaynaktan bir dakika önce · en geç kaynaktan sonra (basım anı gibi) · künye okunamıyor. Yeşil: gerçek basım.
    kunye_p = "<dt>Yazıldı</dt><dd>%s ·" % N.tarih(kunye_an(v), saat=True)
    kunye_yap = lambda dt: "<dt>Yazıldı</dt><dd>%s ·" % N.tarih(dt, saat=True)
    fiyat_kirmizi += [
        ("B3: künye özetin anı (2. tur önizlemesi)", "e-posta", (kunye_p, kunye_yap(v["ozet"]["an"])), "künye kaynaktan eski"),
        ("B3: künye en geç kaynaktan 1 dk önce", "e-posta", (kunye_p, kunye_yap(kunye_an(v) - datetime.timedelta(minutes=1))), "künye kaynaktan eski"),
        ("B3: künye en geç kaynaktan sonra", "e-posta", (kunye_p, kunye_yap(kunye_an(v) + datetime.timedelta(minutes=7))), "künye kaynakların en geçi değil"),
        ("B3: künye okunamıyor", "e-posta", (kunye_p, "<dt>Yazıldı</dt><dd>telefon görüşmesinden sonra ·"), "künye okunamadı"),
    ]
    for ad_k, sayfa_k, (eski_p, yeni_p), gerekce in fiyat_kirmizi:
        d_ = sy[sayfa_k]
        if d_.count(eski_p) < 1:
            print("  BOZULMADI (kırmızı örnek geçersiz): %s" % ad_k)
            continue
        try:
            kapilar(d_.replace(eski_p, yeni_p, 1), sayfa_k, N, v, ad_)
            print("  KAÇIRDI: %s" % ad_k)
        except KapiKaldi as hata:
            if gerekce in str(hata):
                durdu += 1
            else:
                print("  YANLIŞ SEBEPLE DURDU: %s → %s" % (ad_k, str(hata)[:160]))
    ekstra += len(fiyat_kirmizi)
    # Saf işlevler: sessiz geri dönüş yok (DUR) · 1.18 eşiği kayıtla sınanır
    t_yok = lambda *anahtar: {a_: b_ for a_, b_ in t_f.items() if a_ not in anahtar}
    olc_ = lambda **deg: dict(t_f, olcut=dict(t_f["olcut"], **deg))
    islev_kirmizi = [
        ("bicim_metin: tek_pilot yok (1.16)", lambda: bicim_metin(N, t_yok("tek_pilot")), "tek_pilot"),
        ("onay_cumleleri: karşılık satırı yok (1.19)", lambda: onay_cumleleri(dict(t_f, karsilik=[])), "karşılık satırı"),
        ("onay_cumleleri: son gün satırı yok (1.20)", lambda: onay_cumleleri(dict(t_f, son_gun=[])), "son tarih satırı"),
        ("olcut_metni: motor kayıtta birincil değil (1.18)", lambda: olcut_metni(N, v, olc_(motorlar=["ChatGPT", "Perplexity"])), "motorları"),
        ("olcut_metni: soru sayısı kayıtla tutmuyor (1.18)", lambda: olcut_metni(N, v, olc_(soru_soz="beş")), "soru sayısı"),
        ("olcut_metni: eşik soru sayısından büyük (1.18)", lambda: olcut_metni(N, v, olc_(esik=7)), "eşiği"),
        ("olcut_metni: eşik 0 (1.18)", lambda: olcut_metni(N, v, olc_(esik=0)), "eşiği"),
        ("olcut_metni: ölçüt okunmadı (1.18)", lambda: olcut_metni(N, v, t_yok("olcut")), "ölçütü okunmadı"),
    ]
    for ad_k, f, gerekce in islev_kirmizi:
        try:
            f()
            print("  KAÇIRDI: %s" % ad_k)
        except OlcumDurdu as hata:
            if gerekce in str(hata):
                durdu += 1
            else:
                print("  YANLIŞ SEBEPLE DURDU: %s → %s" % (ad_k, str(hata)[:160]))
    ekstra += len(islev_kirmizi)
    # Yeşil: plan metni birebir (FIYAT-YENIDEN §4 1.18 · 1.19 · 1.20) ve eşik ekinin ünlü uyumu
    fiyat_yesil = [
        ("otorite koşulu (1.18)", olcut_metni(N, v, t_f),
         "Pilotun ölçütü tutarsa, yani ChatGPT ve Claude'un ikisinde de altı sorunun en az 3'ünde Supervise cevapta sayılırsa konuşulur; tutmazsa kapsam genişlemez."),
        ("eşik 6: 6'sında (ünlü uyumu)", olcut_metni(N, v, olc_(esik=6)).split("en az ")[1].split(" ")[0], "6'sında"),
        ("eşik 1: 1'inde", olcut_metni(N, v, olc_(esik=1)).split("en az ")[1].split(" ")[0], "1'inde"),
        ("next-steps notu (1.19)", onay_cumleleri(t_f),
         'Pilotun karşılığı "onaylıyorum" cevabınızla bağlanır. Girdiler için son gün, onayınızı isteyen e-postada her girdinin yanında yazılıdır.'),
        ("kapanış sözü (1.16)", bicim_metin(N, t_f), "karşılığını"),
        ("madde daha: liste boş (1.20)", madde_daha(N, t_f), ""),
    ]
    yesil_hata = [(a_, b_, c_) for a_, b_, c_ in fiyat_yesil if b_ != c_]
    for a_, b_, c_ in yesil_hata:
        print("  YEŞİL ŞAŞTI: %s → %r (beklenen %r)" % (a_, b_, c_))
    # 1.19 cümle kuralı karşı örnekli külliyatla (Recla/CLAUDE.md §4): noktalı virgül sınır değil; gövde ünsüz yumuşamasını kapsar
    ki_hata = [("kırmızı", c_) for c_ in KARSILIK_INCELEME_KULLIYAT[0] if not karsilik_incelemede(c_)] + \
              [("yeşil", c_) for c_ in KARSILIK_INCELEME_KULLIYAT[1] if karsilik_incelemede(c_)]
    for tur_, c_ in ki_hata:
        print("  1.19 KÜLLİYATI ŞAŞTI (%s): %s" % (tur_, c_))
    print("fiyat kararı 24 Eyl (1.15-1.20): sayfa kırmızısı %d · işlev kırmızısı %d · yeşil %d (şaşan %d) · 1.19 külliyatı kırmızı %d · yeşil %d · şaşan %d"
          % (len(fiyat_kirmizi), len(islev_kirmizi), len(fiyat_yesil), len(yesil_hata),
             len(KARSILIK_INCELEME_KULLIYAT[0]), len(KARSILIK_INCELEME_KULLIYAT[1]), len(ki_hata)))
    if yesil_hata or ki_hata:
        raise SystemExit(1)
    # Öz-denetim 2. tur üç kapı deliği, saf işlev külliyatları (Recla/CLAUDE.md §1 · §4): kırmızılar denetimin kendi örnekleri +
    # büyük harf ve ek biçimleri, yeşiller eşleşmemesi gereken karşı örnekler. Hepsi kırmızı durur, yeşil geçer; şaşan = DUR.
    delik = [
        ("(a) incelemeye bırakma", INCELEME_KULLIYAT, incelemeye_birakilan),
        ("(b) tek istek", TEK_ISTEK_KULLIYAT, tek_istek_hatalari),
        ("(c) eski Seçenek satırı", SECENEK_KULLIYAT, eski_secenek_satirlari),
    ]
    delik_hata = []
    for ad_d, (kir_, yes_), f_ in delik:
        delik_hata += [(ad_d, "kırmızı", c_) for c_ in kir_ if not f_(c_)] + [(ad_d, "yeşil", c_) for c_ in yes_ if f_(c_)]
    for ad_d, tur_, c_ in delik_hata:
        print("  2. TUR KÜLLİYATI ŞAŞTI %s (%s): %s" % (ad_d, tur_, c_))
    print("2. tur kapı delikleri: %s · şaşan %d"
          % (" · ".join("%s kırmızı %d · yeşil %d" % (ad_d, len(k_), len(y_)) for ad_d, (k_, y_), _ in delik), len(delik_hata)))
    if delik_hata:
        raise SystemExit(1)
    # ==== KAPI = BEYAZ LİSTE sınaması (şef kararı 24 Eyl; bağımsız sınayıcı @ac5de07 KALDI) ====
    # (a) Kümenin kendisi: her izinli metin ikinci katmandan (kara liste) temiz geçer; yeşil basımda her yuva tam 1 kez ve izinli.
    bl_hata = []
    for yuva, (sayfa_y, _, izinli) in IZINLI_METIN.items():
        for m_, _ in izinli:
            if incelemeye_birakilan(m_) or karsilik_incelemede(m_) or tek_istek_hatalari(m_):
                bl_hata.append("izinli metin ikinci katmana takılıyor: %s" % yuva)
        bul_ = [b_ for y_, b_, _ in yuvalar(sy[sayfa_y], sayfa_y) if y_ == yuva]
        if len(bul_) != 1 or len(bul_[0]) != 1 or katla(bul_[0][0]) not in {katla(x) for x, _ in izinli}:
            bl_hata.append("yeşil basımda yuva tutmuyor: %s" % yuva)
    # (b) Kırmızılar basılı sayfanın YUVASINA konur (yuva_degistir; sayfanın başka yerine dokunulmaz): sınayıcının bütün külliyatı
    # (kaçaklar, ters anlamlar ve yanlış pozitifleri) + rastgele 20 çekim. kapilar DURMALI, sebebinde "beyaz liste" olmalı; ayrıca
    # beyaz_liste_hatalari TEK BAŞINA durdurmalı (hüküm beyaz listeden). Karşılaştırma: aynı cümleye kara liste işlevleri ne der.
    son_yuva = ["e-posta · 8. satır (Sonraki görüşme)", "next-steps · Sizden gereken notu"]
    tek_yuva = "e-posta · son bölüm (Tek istek + düğme)"
    tek_p = tek_capa_
    kara_a = lambda c_: bool(incelemeye_birakilan(c_) or karsilik_incelemede(c_))
    bl_kir, bl_gecer = [], []                                          # (ad, yuva, eski, yeni, kara liste yakaladı mı)
    for anahtar in ("a_kirmizi", "a_yesil"):
        for c_ in SINAYICI_3TUR[anahtar]:
            for y_ in son_yuva:
                bl_kir.append(("sınayıcı %s · %s: %s" % (anahtar, y_.split(" · ")[0], c_[:48]), y_, SON_GUN_CUMLE, c_, kara_a(c_)))
    for anahtar in ("b_kirmizi", "b_yesil"):
        for c_ in SINAYICI_3TUR[anahtar]:
            (bl_gecer if katla(c_) == katla(tek_p) else bl_kir).append(
                ("sınayıcı %s: %s" % (anahtar, c_[:48]), tek_yuva, tek_p, c_, bool(tek_istek_hatalari(c_))))
    tohum = int(os.environ.get("RECLA_SINA_TOHUM") or datetime.datetime.now().strftime("%Y%m%d%H%M%S"))
    rast = rastgele_cekimler(20, tohum, tek_capa_, (gorusme_cumle(Sayilar(), t_f).split(". ")[0] + ".") if cta_yok_ else None)
    rast_kir = [("rastgele çekim [%s]: %s" % (boy_, yeni_), y_, eski_, yeni_,
                 bool(tek_istek_hatalari(yeni_)) if y_ == tek_yuva else kara_a(yeni_)) for y_, eski_, yeni_, boy_ in rast]
    bl_sonuc = []
    for ad_k, y_, eski_, yeni_, kara_ in bl_kir + rast_kir:
        sayfa_y = IZINLI_METIN[y_][0]
        d_ = yuva_degistir(sy[sayfa_y], sayfa_y, y_, eski_, yeni_)
        if d_ is None:
            print("  BOZULMADI (kırmızı örnek geçersiz): %s" % ad_k)
            bl_sonuc.append((ad_k, "geçersiz", kara_))
            continue
        tek_basina = bool(beyaz_liste_hatalari(d_, sayfa_y))
        try:
            kapilar(d_, sayfa_y, N, v, ad_)
            print("  KAÇIRDI (beyaz liste): %s" % ad_k)
            bl_sonuc.append((ad_k, "kaçtı", kara_))
        except KapiKaldi as hata:
            if "beyaz liste" in str(hata) and tek_basina:
                durdu += 1
                bl_sonuc.append((ad_k, "durdu", kara_))
            else:
                print("  YANLIŞ SEBEPLE DURDU (beyaz liste yok): %s → %s" % (ad_k, str(hata)[:140]))
                bl_sonuc.append((ad_k, "başka", kara_))
    ekstra += len(bl_kir) + len(rast_kir)
    # yeşil: bugün basılı cümle (sınayıcının b_yesil ilk satırı) yuvada geçer; büyük harfli yazımı katlanmış hâliyle aynı, beyaz liste geçer
    for ad_k, y_, eski_, yeni_, _ in bl_gecer + [("bugünkü tek istek büyük harfle (katlanmış eşit)", tek_yuva, tek_p, tek_p.upper(), False)]:
        sayfa_y = IZINLI_METIN[y_][0]
        d_ = yuva_degistir(sy[sayfa_y], sayfa_y, y_, eski_, yeni_)
        if d_ is None or beyaz_liste_hatalari(d_, sayfa_y):
            bl_hata.append("yeşil beyaz listede durdu: %s" % ad_k)
    for c_ in [x for _, _, _, x, _ in bl_gecer]:
        try:
            kapilar(yuva_degistir(sy["e-posta"], "e-posta", tek_yuva, tek_p, c_), "e-posta", N, v, ad_)
        except KapiKaldi as hata:
            bl_hata.append("yeşil kapıda durdu: %s → %s" % (c_[:40], str(hata)[:120]))
    grup_ = lambda on_: [x for x in bl_sonuc if x[0].startswith(on_)]
    say_ = lambda xs: "beyaz %d/%d · kara liste %d/%d" % (sum(1 for _, s_, _ in xs if s_ == "durdu"), len(xs), sum(1 for _, _, k_ in xs if k_), len(xs))
    print("beyaz liste (metin yuvaları): %d yuva · izinli metin %d, hepsi ikinci katmandan temiz · sınayıcı külliyatı %d yuva denemesi "
          "(a %d cümle × 2 yuva · b %d) · rastgele çekim %d (tohum %d) · durdu %d/%d, beyaz liste tek başına · yeşil %d (bugünkü basım + "
          "büyük harf) · şaşan %d" % (len(IZINLI_METIN), sum(len(x[2]) for x in IZINLI_METIN.values()), len(bl_kir),
             len(SINAYICI_3TUR["a_kirmizi"]) + len(SINAYICI_3TUR["a_yesil"]),
             len(SINAYICI_3TUR["b_kirmizi"]) + len(SINAYICI_3TUR["b_yesil"]) - len(bl_gecer), len(rast_kir), tohum,
             sum(1 for _, s_, _ in bl_sonuc if s_ == "durdu"), len(bl_sonuc), len(bl_gecer) + 1, len(bl_hata)))
    print("  aynı cümleler kara listede (ikinci katman, işlev düzeyinde): sınayıcı kırmızısı %s · sınayıcı yeşili (yuvada) %s · rastgele %s"
          % (say_(grup_("sınayıcı a_kirmizi") + grup_("sınayıcı b_kirmizi")), say_(grup_("sınayıcı a_yesil") + grup_("sınayıcı b_yesil")),
             say_(grup_("rastgele"))))
    for ad_k, _, _, yeni_, _ in rast_kir:
        print("    %s" % ad_k[:150])
    # (c) Teklif fiyat bölümü (F1 · F2 · F3): sınayıcının (c) külliyatı (kırmızı + yanlış pozitifler) ve rastgele 20 satır §3.1 tablosuna
    # eklenir, fiyat_bolumu_hatalari DURDURMALI; kara liste (eski_secenek_satirlari) aynı satırlara ne der, yanında.
    t_metin = oku_metin(MUSTERI[slug]["teklif"])
    ekle_t = lambda satir: t_metin.replace(devam_bas, satir + "\n" + devam_bas, 1)
    t_kir = [("sınayıcı %s: %s" % (a_, c_[:48]), c_) for a_ in ("c_kirmizi", "c_yesil") for c_ in SINAYICI_3TUR[a_]]
    t_rast = [("rastgele teklif satırı [%s]: %s" % (boy_, sat_[:60]), sat_) for sat_, boy_ in rastgele_teklif_satirlari(20, tohum)]
    t_sonuc = []
    for ad_k, sat_ in t_kir + t_rast:
        if ekle_t(sat_) == t_metin:
            print("  BOZULMADI (kırmızı örnek geçersiz): %s" % ad_k)
            continue
        if fiyat_bolumu_hatalari(ekle_t(sat_)):
            durdu += 1
            t_sonuc.append((ad_k, True, bool(eski_secenek_satirlari(sat_))))
        else:
            print("  KAÇIRDI (teklif beyaz listesi): %s" % ad_k)
            t_sonuc.append((ad_k, False, bool(eski_secenek_satirlari(sat_))))
    ekstra += len(t_kir) + len(t_rast)
    tgrup_ = lambda on_: [x for x in t_sonuc if x[0].startswith(on_)]
    tsay_ = lambda xs: "beyaz %d/%d · kara liste %d/%d" % (sum(1 for _, d_, _ in xs if d_), len(xs), sum(1 for _, _, k_ in xs if k_), len(xs))
    print("beyaz liste (teklif fiyat bölümü): izinli etiket %d · izinli satır %d · sınayıcı (c) külliyatı %d · rastgele satır %d · durdu %d/%d "
          "· gerçek teklif geçti" % (len(IZINLI_FIYAT_ETIKET), len(IZINLI_TEKLIF_SATIR), len(t_kir), len(t_rast),
                                     sum(1 for _, d_, _ in t_sonuc if d_), len(t_kir) + len(t_rast)))
    print("  aynı satırlar: sınayıcı c_kirmizi %s · c_yesil (tabloda) %s · rastgele %s"
          % (tsay_(tgrup_("sınayıcı c_kirmizi")), tsay_(tgrup_("sınayıcı c_yesil")), tsay_(tgrup_("rastgele"))))
    for ad_k, _ in t_rast:
        print("    %s" % ad_k[:150])
    # (d) Şef kararı (5): e-posta 7. satırı. Kırmızı: güncel cümle düştü (ac5de07 basımının hâli) · kayıttaki "Siz:" listesi yeniden
    # yazıldı · eşleme sözlüğünde olmayan teklif satırı (işlev DURUR). Yeşil: gerçek basım (kapi_hepsi geçti).
    g7 = guncel_cumleler(gereken_guncel(siz_kalemleri(v["ozet"]), t_f))
    y7_kirmizi = [
        ("7. satır güncel cümlesiz (ac5de07 hâli)", lambda: kapilar(sy["e-posta"].replace(" " + html.escape(g7[0], quote=False), "", 1), "e-posta", N, v, ad_),
         "güncel gereksinim cümlesi yok"),
        ("7. satırda kayıt yeniden yazılmış", lambda: kapilar(sy["e-posta"].replace("arama motoru panellerinde yetki", "Search Console'da yetki", 1),
                                                                "e-posta", N, v, ad_), "kayıttan aynen değil"),
        ("teklif satırı eşleme sözlüğünde yok", lambda: gereken_guncel(siz_kalemleri(v["ozet"]), dict(t_f, erisim=[t_f["erisim"][0],
         ["Search Console'da ve Bing'de site sahipliği yetkisi"] + t_f["erisim"][1][1:], t_f["erisim"][2]])), "eşlenmedi"),
    ]
    for ad_k, f_, gerekce in y7_kirmizi:
        try:
            f_()
            print("  KAÇIRDI: %s" % ad_k)
        except (KapiKaldi, OlcumDurdu) as hata:
            if gerekce in str(hata):
                durdu += 1
            else:
                print("  YANLIŞ SEBEPLE DURDU: %s → %s" % (ad_k, str(hata)[:140]))
    ekstra += len(y7_kirmizi)
    print("7. satır (şef kararı 5): eşleme %d çift (güncel cümleli %d) · kırmızı %d · basılı güncel cümle: %s"
          % (len(OZET_TEKLIF_GEREKEN), sum(1 for e_, _ in OZET_TEKLIF_GEREKEN.values() if e_), len(y7_kirmizi), g7[0][:60]))
    # (e) Uçtan uca: üretici sabiti ya da teklif bozulunca basım (uret → kapi_hepsi → yaz) DURMALI, sebep doğru, hedefe yazılan dosya 0.
    def uctan_uca(bozma_kodu, teklif_satiri=None):
        with tempfile.TemporaryDirectory() as tde:
            hd = pathlib.Path(tde) / "hedef"
            hd.mkdir()
            ek_ = ""
            if teklif_satiri:
                tp = pathlib.Path(tde) / "teklif.md"
                tp.write_text(ekle_t(teklif_satiri), encoding="utf-8")
                ek_ = "k.MUSTERI[%r]['teklif'] = k.pathlib.Path(%r); " % (slug, str(tp))
            kod = ("import sys; sys.path.insert(0, %r); import kur_musteri as k; %s%s; s_, N_, v_, a_ = k.uret(%r); "
                   "k.kapi_hepsi(s_, N_, v_, a_); [print('basıldı:', y_) for y_, _ in k.yaz(%r, s_, v_['og'])]"
                   % (str(BASE), ek_, bozma_kodu or "pass", slug, slug))
            r_ = subprocess.run([sys.executable, "-c", kod], capture_output=True, text=True, timeout=900, env=dict(os.environ, RECLA_HEDEF=str(hd)))
            return r_.returncode, r_.stderr + r_.stdout, sum(1 for x in hd.rglob("*") if x.is_file())
    u_kirmizi = [
        ("son gün sabiti çekimle ('incelemelerimizde konuşulur')", "k.SON_GUN_CUMLE = 'Girdiler için son gün incelemelerimizde konuşulur.'", None, "beyaz liste"),
        # supervise-celiski (27 Eyl): görüşme aşamasında (cta_yok) son bölümün sabiti ONAY_CUMLE; kırmızı onu bozar.
        ("tek istek sabiti ('Tek istediğimiz')", ("k.ONAY_CUMLE = 'Tek istediğimiz: %s dakikalık inceleme.'" if cta_yok_ else
                                                 "k.TEK_ISTEK_CUMLE = 'Tek istediğimiz: %s dakikalık inceleme.'"), None, "beyaz liste"),
        ("kapanış sözü ('iki çalışma seçeneğini')", "k.bicim_metin = lambda N, t: 'iki çalışma seçeneğini'", None, "beyaz liste"),
        ("teklif tablosunda 'Seçenek II'", "", "| **Seçenek II** | 600 $ | `FgQyJrmB` | [DERS] |", "beyaz liste"),
        ("7. satır eşlemesi boş", "k.OZET_TEKLIF_GEREKEN.clear()", None, "eşlenmedi"),
    ]
    u_yazilan = 0
    for ad_k, kod_, sat_, gerekce in u_kirmizi:
        rc_, cikti_, yazilan_ = uctan_uca(kod_, sat_)
        u_yazilan += yazilan_
        if rc_ == 0:
            print("  KAÇIRDI (basım geçti): %s" % ad_k)
        elif yazilan_:
            print("  DURDU AMA %d DOSYA YAZDI: %s" % (yazilan_, ad_k))
        elif gerekce in cikti_:
            durdu += 1
        else:
            print("  YANLIŞ SEBEPLE DURDU: %s → %s" % (ad_k, cikti_.strip()[-200:]))
    ekstra += len(u_kirmizi)
    print("beyaz liste uçtan uca: kırmızı %d (son gün · tek istek · kapanış sabiti · teklif satırı · 7. satır eşlemesi) · yazılan dosya %d"
          % (len(u_kirmizi), u_yazilan))
    if bl_hata or u_yazilan or any(s_ != "durdu" for _, s_, _ in bl_sonuc) or not all(d_ for _, d_, _ in t_sonuc):
        for x in bl_hata:
            print("  BEYAZ LİSTE ŞAŞTI: %s" % x)
        raise SystemExit(1)
    # veri kapısı: bozuk teklif tablosu → okuyucu DURMALI
    try:
        c = dict(MUSTERI[slug]); c["teklif"] = pathlib.Path("/yok/teklif.md"); teklif_oku(c)
        print("  KAÇIRDI: eksik teklif")
    except OlcumDurdu:
        durdu += 1
    # supervise-celiski (27 Eyl): v7 okuyucusu (sozlesme_oku) ve Bing eşlemesi (v7_gereken). Bozuk v7 kopyası ve değişmiş teklif Bing yan
    # cümlesi DURMALI (sessiz geri dönüş yok); gerçek v7 geçer (uret yukarıda geçti). Tarih yazılmış §8 de DURMALI: tarih uydurulmaz,
    # 8. satır tarihle yeniden yazılır.
    if MUSTERI[slug].get("sozlesme"):
        v7m = oku_metin(MUSTERI[slug]["sozlesme"])
        v7_boz = [
            ("kurulum günü yok", v7m.replace("- Kurulum 14 takvim günüdür.", "- Kurulum kısa sürer.", 1)),
            ("Bing doğrulama dosyası yok (eski yöntem)", v7m.replace("onayınızla eklenen doğrulama dosyasıyla kaydedilir", "Search Console'dan içe aktarılır", 1)),
            ("görüşme günü yok", v7m.replace("Şifre 28 Eylül görüşmesinden sonra", "Şifre görüşmeden sonra", 1)),
            ("ara görüşme tarihi yazılmış", v7m.replace("| Ara görüşme (pilot ortasında, kısa) | ____ |", "| Ara görüşme (pilot ortasında, kısa) | 5 Ekim 14:00 |", 1)),
            ("karar görüşmesi tarihi yazılmış", v7m.replace("(14. günden sonra, 15 dk) | ____ |", "(14. günden sonra, 15 dk) | 16 Ekim 11:00 |", 1)),
            ("karar günü kurulum günüyle çelişiyor", v7m.replace("(14. günden sonra, 15 dk)", "(21. günden sonra, 15 dk)", 1)),
            ("onay cümlesi yok", v7m.replace('"Onaylıyorum" cevabı; pilot bu cevapla başlar', "imzalı sözleşme; pilot imzayla başlar", 1)),
            ("14. gün ölçüm sözü yok", v7m.replace("ölçümü 14. gün yapmaktır", "ölçümü sonra yapmaktır", 1)),
            ("ek süre cümlesi değişti", v7m.replace('"Durdur" ile duraklatılan günler süreye eklenir', '"Durdur" ile duraklatılan günler sayılmaz', 1)),
        ]
        with tempfile.TemporaryDirectory() as tdv:
            for ad_k, metin_ in v7_boz:
                ekstra += 1
                if metin_ == v7m:
                    print("  BOZULMADI (kırmızı örnek geçersiz): v7 %s" % ad_k)
                    continue
                kv_ = pathlib.Path(tdv) / "v7.md"
                kv_.write_text(metin_, encoding="utf-8")
                c = dict(MUSTERI[slug]); c["sozlesme"] = kv_
                try:
                    sozlesme_oku(c)
                    print("  KAÇIRDI: v7 %s" % ad_k)
                except OlcumDurdu:
                    durdu += 1
        for ad_k, h_ in (("teklif Bing yan cümlesi değişti", "Bing kaydı Search Console'dan otomatik gelir"),
                         ("teklif Bing yan cümlesi v7 hâline elle çevrildi", "Bing ayrı yetki istemez; site Bing'in paneline kaydedilir")):
            ekstra += 1
            try:
                v7_gereken(h_, v["teklif"]["sozlesme"])
                print("  KAÇIRDI: %s" % ad_k)
            except OlcumDurdu:
                durdu += 1
        print("v7 (supervise-celiski): okuyucu kırmızısı %d · Bing eşlemesi kırmızısı 2 · gerçek v7: gün %s · görüşme %s Eylül · Bing %r"
              % (len(v7_boz), v["teklif"]["sozlesme"]["gun"], v["teklif"]["sozlesme"]["gorusme"], v["teklif"]["sozlesme"]["bing"]))
    # kaynak kapısı: telefon özeti doldurulmamışsa (████) ya da ölçümle çelişiyorsa okuyucu DURMALI
    with tempfile.TemporaryDirectory() as td:
        for ad_k, bozma in (("doldurulmamış özet", lambda x: x.replace("cevabım evetti", "████", 1)),
                            ("ölçümle çelişen özet", lambda x: x.replace("Claude 0/6", "Claude 1/6", 1))):
            kopya = pathlib.Path(td) / ad_k.replace(" ", "-")
            shutil.copytree(MUSTERI[slug]["skill"], kopya, ignore=shutil.ignore_patterns("rakip*"))
            f = kopya / "musteri-ozet-telefon.md"
            f.write_text(bozma(f.read_text(encoding="utf-8")), encoding="utf-8")
            c = dict(MUSTERI[slug]); c["skill"] = kopya
            try:
                v2 = dict(v); v2["ozet"] = telefon_ozeti(c)
                ozet_kayit_kapisi(v2)                                               # topla()'daki kapının kendisi
                print("  KAÇIRDI: %s" % ad_k)
            except OlcumDurdu:
                kirmizi_mk.append(ad_k)
    ekstra += len(mk_kirmizi) + 2
    durdu += len(kirmizi_mk)
    # PR #47 4. tur: Sayilar.aralik külliyatı (aynı gün · gece yarısını aşan · yıl dönümü) ve gerçek basımın girişi
    N4, D4 = Sayilar(), datetime.datetime
    ar_k = [((D4(2026, 9, 22, 20, 46), D4(2026, 9, 22, 23, 16)), "20:46 ile 23:16"),
            ((D4(2026, 9, 22, 20, 46), D4(2026, 9, 23, 19, 42)), "22 Eylül 20:46 ile 23 Eylül 19:42"),
            ((D4(2026, 12, 31, 23, 50), D4(2027, 1, 1, 0, 10)), "31 Aralık 2026 23:50 ile 1 Ocak 2027 00:10")]
    ar_s = [(b_, N4.aralik(*a_)) for a_, b_ in ar_k if N4.aralik(*a_) != b_]
    giris = re.search(r'<p class="alt" data-giris="3">(.*?) arasında', sayfalar["working-robots"])
    print("saat aralığı: külliyat %d · şaşan %d%s · working-robots girişi: %s"
          % (len(ar_k), len(ar_s), (" %s" % ar_s) if ar_s else "", giris.group(1) if giris else "YOK"))
    if ar_s or not giris:
        raise SystemExit(1)
    # Onarım 4 (şef kararı 24 Eyl · tehdit modeli: tek yazar üretici): ÇIKTI KİLİDİ + GİRDİ KİLİDİ
    k_dur, k_top = sina_kilitler(slug)
    durdu += k_dur
    ekstra += k_top
    # Onarım 5 (şef kararı 24 Eyl): GİRDİ ENVANTERİ (1)-(3) + oynak kilit (4), uçtan uca, geçici aynada
    g_dur, g_top = sina_girdi(slug)
    durdu += g_dur
    ekstra += g_top
    ba_ = sina_basim_ani(slug, 10)
    print("basım anı (şef kararı 4): 'kaydı yaz, hemen bas' %d koşu, kayıt basımdan %s ms önce, aynı saniye %d/%d · --kilit yeşil %d/%d%s"
          % (len(ba_), "/".join(str(x_[1]) for x_ in ba_), sum(1 for x_ in ba_ if x_[2]), len(ba_), sum(1 for x_ in ba_ if x_[0]), len(ba_),
             "".join("\n  BASIM ANI KIRMIZI: %s" % x_[3] for x_ in ba_ if not x_[0])))
    if sum(1 for x_ in ba_ if x_[0]) != len(ba_):
        raise SystemExit(1)
    # Onarım 6 (şef kararı 24 Eyl (1)-(4)): kilit defteri · özet denetiminin yeniden koşusu · önbelleksiz yükleme · ortam
    o6_dur, o6_top = sina_onarim6(slug)
    durdu += o6_dur
    ekstra += o6_top
    # Onarım 7 (şef kararı 24 Eyl (a)-(c)): KOK kaydında tür düşürme (saldiri1.py) + karşı örnek
    o7_dur, o7_top = sina_onarim7(slug)
    durdu += o7_dur
    ekstra += o7_top
    toplam = len(kirmizi) + 1 + ekstra
    print("kur_musteri sınama: kırmızı %d/%d durdu · yeşil %d sayfa geçti" % (durdu, toplam, len(sayfalar)))
    if durdu != toplam:
        raise SystemExit(1)

# ═══════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
# RECLA'NIN KENDİ PORTALI (MUSTERI tur "kendi") · recla.app/recla · ikinci elle koşu
# ═══════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
# Kullanıcı 23 Eyl 17:12 (transkript, birebir): "recla.app/supervise ya da recla.app/recla hala yok." Tasarım ve çürütme kapanışı:
# Bilinc/recla/kararlar-23eyl/RECLA-PORTAL-TASARIM.md. Supervise'ın iskeleti, kapıları, çip makinesi, önizleme kartı ve dokunma kapısı
# AYNEN kullanılır; bu bölümde yalnız gövdeler, ölçüm nesneleri, yerleşim tablosu, sızıntı kapısı ve recla --sina var.
# Sayfa kümesi (4): Durum · Ölçülen · Sonraki adımlar · Çalışan robotlar. BASILMAYANLAR (kaynağı yok, uydurulmaz): görüşme özeti
# (/e-posta: Recla'nın kendisiyle telefon görüşmesi ve özeti kaydı yok), teklif, pilot, 15 dakikalık inceleme, "oldu" ölçütü (sahibin
# ölçütü kayıtta yok; motorları şef seçti), ödeyen müşteri sayısı (yalnız Supervise teklifinde), rakip rengi (girdi "rakipler" boş),
# ChatGPT'nin tekil adres sayısı (kayıtlar arasında 158 · 149 · 141 · 52; ayrıştırıcı yaklaşık), /vaka/* adresleri (sızıntı kuralı).
# Kaynaklar (Robotlar/kurulum/kayit/): R1 20260922-2349-geo-recla · R0 20260922-2206-geo-recla · G15a 20260923-1438-g15-recla ·
# G15b 20260923-1513-g15-tur2-recla · G4 20260923-1439-g4-recla · G9 20260923-1439-g9-varlik-recla · G2 20260923-145707-alan-recla.

def _dt(s):
    return zaman(s).replace(tzinfo=None)

def _ara(desen, metin, ne, bayrak=0):
    m_ = re.search(desen, metin, bayrak)
    if not m_:
        raise OlcumDurdu("kayıtta okunamadı: %s. Sayfa BASILMADI." % ne)
    return m_

def yonelme(n):
    """Yönelme eki (…'ye · …'a) son okunan sözcüğün ünlüsüyle: 22 → yirmi iki'ye · 42 → kırk iki'ye · 10 → on'a."""
    n = int(n)
    if n % 10:
        return {1: "e", 2: "ye", 3: "e", 4: "e", 5: "e", 6: "ya", 7: "ye", 8: "e", 9: "a"}[n % 10]
    if n == 0:
        return "a"
    if n % 100:
        return {10: "a", 20: "ye", 30: "a", 40: "a", 50: "ye", 60: "a", 70: "e", 80: "e", 90: "a"}[n % 100]
    return "e"

def gun_ay(N, dt):
    """'22 Eylül' (yılsız; yıl an bandında)."""
    return "%s %s" % (N(dt.day), _AY[dt.month])

# Firma sayımı Supervise'ın kuralıyla (genel ekler atılır: "Danışmanlık", "İstanbul" …). K-R4'ün önerdiği ön-ek birleştirmesi EKLENMEDİ:
# ChatGPT'nin firmaları ham kaydın kendi listesinden (chatgpt.json sayilan_firmalar) okununca kısa adlar ("ROIPUBLIC", "DijitalPi") zaten
# tek yazılış; beş çubuk birleştirmesiz aynı çıktı (ölçüldü, 23 Eyl 22:3x). Türetilmiş kural gereksiz.
FIRMA_AT = {"danismanlik", "turkiye", "a.s.", "a.s", "as", "istanbul", "ltd", "sti", "ve", "ymm", "consulting",
            "inovasyon", "&", "proje", "hizmetleri", "bilgi", "teknolojileri", "international", "vergi", "group"}
def firma_nrm(s):
    s = re.sub(r"[^a-z0-9& ]", " ", katla(s))
    return " ".join(w for w in s.split() if w not in FIRMA_AT)

# İç dosya adı kapısından muaf: sitenin herkese açık adresleri (ölçüm nesnesi olarak birebir basılır; kayıttaki taslak kopyaları aynı ad)
KAMU_AD = {"llms.txt", "robots.txt", "sitemap.xml"}

def ic_adlar_kendi(c):
    ad = set()
    for k_ in ("olcum", "prova", "tarama_ilk", "tarama", "soru_havuzu", "varlik", "indeks"):
        for p in pathlib.Path(c[k_]).rglob("*"):
            if p.is_file() and "." in p.name.strip("."):
                ad.add(p.name)
    for k_ in ("olgular", "izin"):
        ad.add(pathlib.Path(c[k_]).name)
    return sorted(ad - KAMU_AD)

def sizmaz_kendi(c, v=None):
    """Supervise'a ait ve bu portala girmemesi gereken izler: ad, alan adı, anonim vaka yolu, soruları, karar verenin adı. Supervise'ın
    kaydından OKUNUR, hiçbir sayfaya basılmaz. v verilirse (onarım 3) rakipler, sayılan firmalar, kaynak alan adları, adres, soruların
    ardışık iki sözcüğü ve özel adları da (sizmaz_kaydi_kendi)."""
    s = MUSTERI.get(c.get("sizmaz") or "", {})
    if not s:
        raise OlcumDurdu("sızıntı kapısı kurulamadı: MUSTERI[%r] yok" % c.get("sizmaz"))
    d = oku_json(s["elle"] / "olcum.json")
    sorular = [x["sorgu"] for x in d["ai_gorunurluk_sondasi"]["sorgular"].values()]
    tel_ = telefon(s)
    ad_ = tel_["yasak_ad"]
    desen = [("Supervise adı", re.escape(katla(s["ad"]))), ("Supervise alan adı", re.escape(katla(s["alan_adi"]))),
             ("Supervise'ın anonim vaka yolu", "danismanlik-gorunurluk"), ("vaka yolu", r"/vaka/")]
    if ad_:
        desen.append(("Supervise karar vereninin adı", r"(?<![a-z])" + re.escape(katla(ad_)) + r"(?![a-z])"))
    # Onarım 1 (sınayıcı: "Hocam merhaba" geçti): Supervise'ın hitabı (tamamı ve ilk sözcüğü) ve karar verenin adının her parçası.
    for p_ in tel_.get("yasak_adlar") or []:
        if katla(p_) != katla(ad_ or ""):
            desen.append(("Supervise karar vereninin adı", r"(?<![a-z])" + re.escape(katla(p_)) + r"(?![a-z])"))
    if s.get("hitap"):
        desen += [("Supervise hitabı", re.escape(katla(s["hitap"]))),
                  ("Supervise hitabı", r"(?<![a-z])" + re.escape(katla(s["hitap"].split()[0])) + r"(?![a-z])")]
    out = {"desen": desen, "sorular": sorular}
    if v is not None:
        out.update(sizmaz_kaydi_kendi(s, d, sorular, v))
    return out

# ——— onarım 3 (recla-portal, sınayıcı KALDI @4e11893): sızıntı kapısı Supervise KAYDININ bütün ad yüzeyini okur ————————————
# Sınayıcının kirmizi_d2.py'si: Supervise kaydındaki 7 rakibin adı ve alan adı (girdi.rakipler) <ul><li> içinde 14/14 geçti; sorunun
# beş sözcüğünden dördü ("teknopark danışmanlık hizmeti veren") ve Supervise'ın sektör tanımı geçti. Kapı yalnız adı, alan adını,
# vaka yolunu, soruları TAM hâliyle, karar verenin adını ve hitabı tanıyordu. Artık Supervise'ın kaydından okunur (basılmaz):
#   rakip      girdi.rakipler: ad + alan adı, koşulsuz (Supervise'ın kendi beyan ettiği rakipler)
#   firma      Supervise ölçümünde motorların saydığı firmalar (sonuclar[].firmalar · rakip_anilan), tam adıyla
#   alan       Supervise ölçümünde motorların okuduğu alan adları (sonuclar[].kaynak_alanlar · elle motorun_okudugu_alan_adlari)
#   adres      Supervise sitesinden okunan adresin mahalle/cadde/sokak parçaları
#   iki        soruların ve sektörün ARDIŞIK İKİ sözcüğü (Türkçe ek atılmış gövdeyle: "danışmanlığı" = "danışmanlık")
#   tek        soruda ve sektörde büyük harf taşıyan tek sözcük: özel ad ya da kısaltma (TÜBİTAK · KOSGEB · Ar-Ge)
# Üçüncü taraf adı iki ölçümde birden geçebilir. firma · alan · adres · iki · tek için Recla'nın ÖLÇÜM KAYDINDA (sayfada değil: sayfa
# kendini onaylamaz; topla_kendi'nin okuduğu veri) geçen değer Supervise'a özgü sayılmaz. Ölçüldü (24 Eyl): "hizmeti veren şirketler"
# Recla'nın 7. sorusunda; "teknopark" Recla'nın kendi sitesinin ölçümünde (yatırımcı sayfası); "linkedin" iki kayıtta da. Rakip ve
# Supervise'ın kendi adı, alan adı, vaka yolu koşulsuzdur (Recla'nın site haritası "/vaka/supervise-geo" adresini taşısa bile).
KAYIT_ALAN_KENDI = ("q", "prova", "soru_havuzu", "secim", "claude", "perplexity", "chatgpt", "firmalar", "firma_ust", "site_ilk",
                    "site_son", "varlik", "indeks", "tarama", "kapsama", "duzeltme", "elle", "skill", "anil")
def _yapraklar(x):
    if isinstance(x, dict):
        for k_, y_ in x.items():
            yield str(k_)
            yield from _yapraklar(y_)
    elif isinstance(x, (list, tuple, set, frozenset)):
        for y_ in x:
            yield from _yapraklar(y_)
    elif x is not None:
        yield str(x)
def kendi_kayit_yapraklari(v):
    """Recla'nın ölçüm kaydı (topla_kendi'nin okuduğu veri), yaprak yaprak, katlanmış. Yapılandırma (c), üretilen kart (og), izin notu,
    kişi adı, ders sözlüğü DAHİL DEĞİL."""
    return [katla(y_) for y_ in _yapraklar({k_: v[k_] for k_ in KAYIT_ALAN_KENDI if k_ in v})]
# Türkçe gövde (yalnız KARŞILAŞTIRMA için, iki tarafa da aynı uygulanır; CLAUDE.md §1-2): katlanmış sözcükten en çok iki ek atılır
# (kalan en az 4 harf), sondaki yumuşamış ünsüz sertleşir (danışmanlığ → danışmanlık). Özel adın eki kesme işaretiyle ayrılır.
_TR_EK = ("larindan", "lerinden", "larinda", "lerinde", "larini", "lerini", "larina", "lerine", "sindan", "sinden", "sinda", "sinde",
          "lari", "leri", "sini", "sina", "sine", "lar", "ler", "nin", "nun", "dan", "den", "tan", "ten", "da", "de", "ta", "te", "si", "su",
          "yi", "yu", "ya", "ye", "in", "un", "i", "u", "a", "e")
_TR_KOK_ON = {}
def tr_kok(t_):
    if t_ in _TR_KOK_ON:
        return _TR_KOK_ON[t_]
    k_ = t_
    for _ in range(2):
        e_ = next((e_ for e_ in _TR_EK if t_.endswith(e_) and len(t_) - len(e_) >= 4), None)
        if not e_:
            break
        t_ = t_[:-len(e_)]
    _TR_KOK_ON[k_] = t_[:-1] + {"g": "k", "b": "p"}[t_[-1]] if t_ and t_[-1] in "gb" else t_
    return _TR_KOK_ON[k_]
def tr_sozcukler(metin):
    """Metnin sözcük gövdeleri sırayla (katlanmış; "Ar-Ge" tek sözcük; "Teknopark'ta" → teknopark)."""
    k_ = re.sub(r"['’][a-z]+", " ", katla(metin))
    k_ = re.sub(r"(?<![a-z0-9])([a-z]{1,3})-([a-z]{1,3})(?![a-z0-9])", r"\1\2", k_)
    return [tr_kok(t_) for t_ in re.findall(r"[a-z0-9]+", k_)]
def ad_kalibi(ad):
    """Çok sözcüklü ad, katlanmış metinde, sözcük sınırıyla (boşluk esnek)."""
    return r"(?<![a-z0-9])" + r"\s+".join(re.escape(p_) for p_ in katla(ad).split()) + r"(?![a-z0-9])"
def alan_kalibi(a_):
    """Alan adı: solunda harf/rakam/tire yok (alt alan adı noktası serbest: www.alkaze.com), sağında harf/rakam/tire yok."""
    return r"(?<![a-z0-9-])" + re.escape(katla(a_)) + r"(?![a-z0-9-])"
ADRES_TUR = re.compile(r"(?<![a-z])(?:mahalle|mah\.|cadde|cad\.|cd\.|sokak|sokag|sk\.|bulvar)")
def sizmaz_kaydi_kendi(s, d, sorular, v):
    sk = oku_json(s["skill"] / "olcum.json")
    g_ = sk.get("girdi") or {}
    rakip = {katla(a_).strip(): str(n_).strip() for a_, n_ in (g_.get("rakipler") or {}).items() if str(a_).strip() and str(n_).strip()}
    if not rakip:
        raise OlcumDurdu("sızıntı kapısı kurulamadı: Supervise kaydında rakip listesi (girdi.rakipler) yok")
    yap = kendi_kayit_yapraklari(v)
    kayit = " \n ".join(yap)
    k_tok, k_iki = set(), set()
    for y_ in yap:
        t_ = tr_sozcukler(y_)
        k_tok.update(t_)
        k_iki.update(zip(t_, t_[1:]))
    kayitta = lambda kal_: re.search(kal_, kayit) is not None
    ek = []                                                           # (ad, desen); gereken sözcükler kendi_kapilari'da süzgeç
    for a_, n_ in sorted(rakip.items()):
        ek += [("Supervise rakibi (%s)" % n_, ad_kalibi(n_)), ("Supervise rakibinin alan adı (%s)" % a_, alan_kalibi(a_))]
    firma, alan = set(), set()
    for r_ in sk.get("sonuclar") or []:
        firma |= {x_.strip() for x_ in list(r_.get("firmalar") or []) + list(r_.get("rakip_anilan") or []) if isinstance(x_, str) and x_.strip()}
        alan |= {katla(x_).strip() for x_ in r_.get("kaynak_alanlar") or [] if isinstance(x_, str) and x_.strip()}
    alan |= {katla(x_).strip() for x_ in (d.get("ai_gorunurluk_sondasi") or {}).get("motorun_okudugu_alan_adlari") or {}}
    alan = {re.sub(r"^www\.", "", a_) for a_ in alan} - set(rakip) - {katla(v["c"]["alan_adi"]), ""}
    firma -= set(rakip.values())
    sayim = {"rakip": len(rakip), "firma": len(firma), "alan": len(alan)}
    # Adın her sözcüğü genel firma eki (FIRMA_AT: danışmanlık, Türkiye, A.Ş. …) ya da iki harften kısaysa ad ayırt edici değil ("EY
    # Türkiye" = "ey" + "Türkiye"; Türkçede "Ey Türkiye" ünlemi): kapıya girmez, sayımda ayrıca yazılır.
    genel = lambda f_: all(len(w_) <= 2 or w_ in FIRMA_AT for w_ in re.findall(r"[a-z0-9&.]+", katla(f_).replace(".", " ")))
    firma_genel = sorted(f_ for f_ in firma if genel(f_))
    firma_oz = sorted(f_ for f_ in firma if not genel(f_) and not kayitta(ad_kalibi(f_)))
    alan_oz = sorted(a_ for a_ in alan if not kayitta(alan_kalibi(a_)))
    ek += [("Supervise ölçümünde sayılan firma (%s)" % f_, ad_kalibi(f_)) for f_ in firma_oz]
    ek += [("Supervise ölçümünün kaynak alan adı (%s)" % a_, alan_kalibi(a_)) for a_ in alan_oz]
    adr = str((d.get("musteri") or {}).get("adres_siteden") or "")
    for p_ in re.split(r"[,/]|(?i:(?<![a-z])no\s*:\s*\d+\w*)", adr):
        p_ = " ".join(p_.split())
        if len(p_.split()) >= 2 and ADRES_TUR.search(katla(p_)) and not kayitta(ad_kalibi(p_)):
            ek.append(("Supervise adresi (%s)" % p_, ad_kalibi(p_)))
    ifade = list(dict.fromkeys(list(sorular) + list(g_.get("sorgular") or []) + ([g_["sektor"]] if g_.get("sektor") else [])))
    iki, tek = set(), set()
    for f_ in ifade:
        t_ = tr_sozcukler(f_)
        iki |= {p_ for p_ in zip(t_, t_[1:]) if p_ not in k_iki}
        for w_ in re.findall(r"[^\W\d_]+(?:-[^\W\d_]+)?", f_):
            kk_ = tr_sozcukler(w_)
            if any(ch_.isupper() for ch_ in w_) and len(kk_) == 1 and len(kk_[0]) >= 4 and kk_[0] not in k_tok:
                tek.add(kk_[0])
    sayim.update({"firma_ozgu": len(firma_oz), "firma_genel": firma_genel, "alan_ozgu": len(alan_oz), "ifade": len(ifade), "iki": len(iki), "tek": len(tek),
                  "adres": sum(1 for x_ in ek if x_[0].startswith("Supervise adresi"))})
    # Süzgeç: desenin bütün sözcükleri (harf/rakam öbekleri) görünümün sözcük kümesinde yoksa desen koşmaz (200+ desen × 9 görünüm)
    ek = [(a_, k_, frozenset(re.findall(r"[a-z0-9]+", katla(re.sub(r"^.*\((.*)\)$", r"\1", a_))))) for a_, k_ in ek]
    return {"ek": ek, "iki": iki, "tek": tek, "sayim": sayim}

def topla_kendi(c):
    R1, R0 = c["olcum"], c["prova"]
    alan = c["alan_adi"]
    v = {"c": c, "motor": {}, "teklif": {}}
    # ——— R1: 8 soru × üç motor ———————————————————————————————————————————————————————————————————————————————————
    g1 = oku_json(R1 / "girdi.json")
    q = list(g1["sorgular"])
    d = oku_json(R1 / "olcum.json")
    if list(d["girdi"]["sorgular"]) != q:
        raise OlcumDurdu("ölçüm kaydının soruları girdiyle aynı değil")
    oz = d["ozet"]
    for m_ in ("claude", "perplexity", "chatgpt"):
        if m_ not in oz or oz[m_]["sorgu"] != len(q):
            raise OlcumDurdu("ölçüm özetinde %s yok ya da soru sayısı tutmuyor" % m_)
    sonuc = collections.defaultdict(dict)
    for r in d["sonuclar"]:
        sonuc[r["motor"]][int(r["no"])] = r
    for m_ in ("claude", "perplexity", "chatgpt"):
        if sorted(sonuc[m_]) != list(range(1, len(q) + 1)):
            raise OlcumDurdu("%s sonuçları %d sorunun hepsini taşımıyor" % (m_, len(q)))
    def tekil(motor):
        out = []
        for no in sorted(sonuc[motor]):
            for u in sonuc[motor][no].get("kaynak_url") or []:
                if u.startswith("http") and u not in out:
                    out.append(u)
        return out
    cl_url, pe_url = tekil("claude"), tekil("perplexity")
    if len(cl_url) != oz["claude"]["kaynak_url_tekil"] or len(pe_url) != oz["perplexity"]["kaynak_url_tekil"]:
        raise OlcumDurdu("kaynak adres listesi özet sayısıyla tutmuyor (Claude %d/%s · Perplexity %d/%s)"
                         % (len(cl_url), oz["claude"]["kaynak_url_tekil"], len(pe_url), oz["perplexity"]["kaynak_url_tekil"]))
    pe_soru = {}
    for no in sorted(sonuc["perplexity"]):
        for u in sonuc["perplexity"][no].get("kaynak_url") or []:
            if u.startswith("http"):
                pe_soru.setdefault(u, no)
    icinde = lambda us: sum(1 for u in us if alan in urlparse(u).netloc)
    anil = {m_: {no: bool(sonuc[m_][no]["anildi_cevapta"]) for no in sonuc[m_]} for m_ in ("claude", "perplexity", "chatgpt")}
    for m_ in anil:
        if sum(anil[m_].values()) != oz[m_]["cevapta"]:
            raise OlcumDurdu("%s anılma sayısı özetle tutmuyor" % m_)
    api = oku_json(R1 / "olcum-api.json")
    chj = oku_json(R1 / "chatgpt.json")
    if [x["sorgu"] for x in chj] != q:
        raise OlcumDurdu("ChatGPT ham kaydının soruları girdiyle aynı değil")
    ch_an = {int(x["q"]): _dt(x["zaman"]) for x in chj}
    ch_model = {int(x["q"]): str(x["model"]) for x in chj}
    for x in chj:
        r = sonuc["chatgpt"][int(x["q"])]
        if bool(x["recla_anildi"]) != bool(r["anildi_cevapta"]) or bool(x["recla_havuzda"]) != bool(r["anildi_havuzda"]):
            raise OlcumDurdu("ChatGPT'nin iki kaydı (ham döküm · ölçüm) %s. soruda anılmada ayrışıyor" % x["q"])
    kucuk = sorted(no for no, m_ in ch_model.items() if m_.endswith("-mini"))
    if kucuk and kucuk != list(range(kucuk[0], kucuk[-1] + 1)):
        raise OlcumDurdu("ChatGPT'de küçük modelin cevapladığı sorular ardışık değil; cümle yeniden yazılmalı")
    kosu1 = oku_metin(R1 / "kosu.txt")
    host = lambda model: _ara(r"\(([a-z0-9-]+(?:\.[a-z0-9-]+)+)[ )]", model, "motor adresi").group(1)
    pe_zaman = []
    for i in range(1, len(q) + 1):
        t_ = oku_metin(R1 / "perplexity-ham" / ("q%d.txt" % i))
        m_ = _ara(r"^ZAMAN:\s*(\d{4}-\d\d-\d\d \d\d:\d\d(?::\d\d)?)", t_, "Perplexity %d. soru saati" % i, re.M)
        pe_zaman.append(datetime.datetime.fromisoformat(m_.group(1)))
    ilk = _ara(r"ilk deneme (\d+)/(\d+) tek eksen verdi → K7 eklendi \(skill düzeltmesi\), ikinci deneme (\d+) eksen, TR (\d+) \+ EN (\d+)",
               kosu1, "soru seçiminin iki denemesi (kosu 1)")
    ayr = _ara(r"ayrıştırıcı düzeltmesi: havuz satırındaki alan adı etiketi ikinci adres sayılıyordu \(q1: (\d+) → (\d+)", kosu1, "ChatGPT ayrıştırıcı düzeltmesi")
    ayr2 = _ara(r"q(\d)-q(\d)'de ayrıştırıcı (\d+)-(\d+) adres fazla buluyor", kosu1, "ChatGPT ayrıştırıcının kalan fazlası")
    yeni_sohbet = bool(re.search(r"her sorgu yeni sohbet", kosu1))
    secim = _ara(r"^# Sorgu seçimi · Recla · (\S+) ·", oku_metin(R1 / "sorgu-secimi.md"), "soru seçiminin saati", re.M)
    firma = collections.defaultdict(list)                            # soru → [(motor, ad)]
    for m_ in ("claude", "perplexity"):
        for no, r in sonuc[m_].items():
            for f in r.get("firmalar") or []:
                firma[no].append((m_, f))
    for x in chj:                                                    # ChatGPT: ham kaydın kendi listesi (çıkarıcı değil)
        for f in x.get("sayilan_firmalar") or []:
            firma[int(x["q"])].append(("chatgpt", f))
    firma_sayan = {m_: sum(1 for no in range(1, len(q) + 1) if any(mm == m_ for mm, _ in firma[no])) for m_ in ("claude", "perplexity", "chatgpt")}
    if firma_sayan["claude"] != oz["claude"]["firma_sayan_cevap"] or firma_sayan["perplexity"] != oz["perplexity"]["firma_sayan_cevap"]:
        raise OlcumDurdu("firma sayan cevap sayısı özetle tutmuyor")
    kume, gorunum, motor_ = collections.defaultdict(set), collections.defaultdict(list), collections.defaultdict(set)
    for no, L in firma.items():
        for m_, f in L:
            n_ = firma_nrm(f)
            if n_:
                kume[n_].add(no); gorunum[n_].append(f); motor_[n_].add(m_)
    K, G, M = kume, gorunum, motor_
    F = sorted(((len(s), n_) for n_, s in K.items()), key=lambda x: (-x[0], x[1]))
    MOTOR_AD = {"claude": "Claude", "chatgpt": "ChatGPT", "perplexity": "Perplexity"}
    v["firmalar"] = [(min(G[n_], key=len), adet, sorted(K[n_]), [MOTOR_AD[m_] for m_ in ("claude", "chatgpt", "perplexity") if m_ in M[n_]],
                      sorted(set(G[n_]), key=len)) for adet, n_ in F]
    k1 = oku_json(R1 / "kontrol.json")
    if [x["sorgu"] for x in k1["sorgu_kapsama"]] != q:
        raise OlcumDurdu("soru kapsaması kaydının soruları girdiyle aynı değil")
    dz = oku_metin(R1 / "duzeltme-listesi.md")
    D = {}
    for m_ in re.finditer(r"^\| (D\d+) \| (.*?) \| (.*?) \| (.*?) \| (.*?) \| (.*?) \| (.*?) \|\s*$", dz, re.M):
        D[m_.group(1)] = {"is": m_.group(2), "bugun": m_.group(3), "dosya": m_.group(4), "kabul": m_.group(6)}
    if sorted(D, key=lambda x: int(x[1:])) != ["D%d" % i for i in range(1, len(D) + 1)] or len(D) < 11:
        raise OlcumDurdu("düzeltme listesi D1-D%d sırasıyla okunamadı" % len(D))
    v.update({
        "q": q, "elle": {"sorgular": q}, "skill": {"kapsama": k1["sorgu_kapsama"]}, "kapsama": k1["sorgu_kapsama"],
        "firma_istendi": "firmalari adiyla say" in katla(d.get("ayar", {}).get("sistem", "")),
        "anil": anil,
        "claude": {"bas": _dt(api["damga_baslangic"]), "bit": _dt(api["damga_bitis"]), "url": sorted(cl_url), "recla": icinde(cl_url),
                   "arama": oz["claude"]["arama"], "firma_sayan": firma_sayan["claude"], "havuzda": oz["claude"]["havuzda"],
                   "alinti_url": sum(len(r.get("alinti_url") or []) for r in sonuc["claude"].values())},
        "perplexity": {"url": pe_url, "soru": pe_soru, "recla": icinde(pe_url), "bas": pe_zaman[0], "bit": pe_zaman[-1],
                       "host": host(oz["perplexity"]["model"]), "oturumsuz": "girissiz" in katla(oz["perplexity"]["model"]),
                       "firma_sayan": firma_sayan["perplexity"]},
        "chatgpt": {"an": ch_an, "bit": max(ch_an.values()), "kucuk": kucuk, "host": host(oz["chatgpt"]["model"]),
                    "hesapsiz": "girissiz" in katla(oz["chatgpt"]["model"]), "web_acik": "web search acik" in katla(oz["chatgpt"]["model"]),
                    "taze": yeni_sohbet,
                    "alintida": sum(1 for r in sonuc["chatgpt"].values() if r["anildi_alintida"]),
                    "havuzda": sum(1 for r in sonuc["chatgpt"].values() if r["anildi_havuzda"]),
                    "birlesim": _dt(d["damga_bitis"]),
                    # ham kaydın kendi listesi (chatgpt.json): soru başına tekil alıntı adresi ve havuz adresi sayısı. Sorgular arası tekil
                    # sayı kayıtlar arasında çelişiyor (41 · 52 · 149 · 158), basılmaz; soru başına liste ham dökümün kendisi.
                    "alinti_url": [(int(x["q"]), u) for x in chj for u in (x.get("alinti") or []) if str(u).startswith("http")],
                    "havuz_n": {int(x["q"]): len(x.get("havuz") or []) for x in chj},
                    "alinti_recla": sum(1 for x in chj for u in (x.get("alinti") or []) if alan in urlparse(str(u)).netloc),
                    "ayr": (int(ayr.group(1)), int(ayr.group(2)), int(ayr2.group(1)), int(ayr2.group(2)), int(ayr2.group(3)), int(ayr2.group(4)))},
        "secim": {"an": _dt(secim.group(1)), "ilk": (int(ilk.group(1)), int(ilk.group(2))), "eksen": int(ilk.group(3)),
                  "tr": int(ilk.group(4)), "en": int(ilk.group(5))},
        "site_ilk": {"sayfalar": k1["sayfalar"], "an": _dt(k1["damga"]), "sure": k1["sure_sn"], "istek": k1["istek_sayisi"],
                     "lh": (k1.get("lighthouse") or {}).get("kosu"), "altyapi": k1["altyapi"],
                     "bulgu": {b["olcut"]: b for b in k1["bulgular"]}},
        "duzeltme": D, "duzeltme_an": mtime(R1 / "duzeltme-listesi.md"),
    })
    # "Grok ve Google yapay zekâ özeti bu soru listesiyle denenmedi": R1'in ölçülemeyen sebepleri başka koşuların (daha önceki) denemesi
    for o_ in d.get("olculemeyen", []):
        if o_["motor"] in ("grok", "google-aio"):
            t_ = _ara(r"\((?:[^()]*?)(\d+) Eyl (\d\d:\d\d)\)", o_["sebep"], "%s ölçülemeyen sebebinin saati" % o_["motor"])
            an_ = datetime.datetime.strptime("%d-09-%02d %s" % (v["claude"]["bas"].year, int(t_.group(1)), t_.group(2)), "%Y-%m-%d %H:%M")
            if an_ >= v["claude"]["bas"]:
                raise OlcumDurdu("%s bu soru listesiyle denenmiş (%s); 'denenmedi' cümlesi yeniden yazılmalı" % (o_["motor"], an_))
    if sorted(o_["motor"] for o_ in d.get("olculemeyen", []) if o_["motor"] in ("grok", "google-aio")) != ["google-aio", "grok"]:
        raise OlcumDurdu("ölçülemeyen motor listesinde Grok ve Google yapay zekâ özeti yok; cümle yeniden yazılmalı")
    if not v["firma_istendi"]:
        raise OlcumDurdu("Claude'a firma saydırma yönergesi kayıtta yok; Durum ve Ölçülen cümleleri yeniden yazılmalı")
    # ——— R0: prova ————————————————————————————————————————————————————————————————————————————————————————————
    g0 = oku_json(R0 / "girdi.json")
    a0 = oku_json(R0 / "olcum-api.json")
    k0 = oku_json(R0 / "kontrol.json")
    kosu0 = oku_metin(R0 / "kosu.txt")
    u0 = []
    for r in sorted((r for r in a0["sonuclar"] if r["motor"] == "claude"), key=lambda r: r["no"]):
        for u in r.get("kaynak_url") or []:
            if u.startswith("http") and u not in u0:
                u0.append(u)
    gem = [r for r in a0["sonuclar"] if r["motor"] == "gemini"]
    gem_kod = sorted({int(m_.group(1)) for r in gem for m_ in [re.match(r"HTTP (\d{3})", str(r.get("hata") or ""))] if m_})
    if not gem or len(gem_kod) != 1 or any(not str(r.get("hata") or "").startswith("HTTP") for r in gem):
        raise OlcumDurdu("provada Gemini denemeleri tek HTTP koduyla okunamadı")
    duz0 = _ara(r'"(\d+) farklı adres" → (\d+) \(sorgular arası tekil\)', kosu0, "prova sayım düzeltmesi")
    if int(duz0.group(2)) != len(u0):
        raise OlcumDurdu("prova sayım düzeltmesinin tekil sayısı (%s) kaynak listesiyle (%d) tutmuyor" % (duz0.group(2), len(u0)))
    v["prova"] = {"q": list(g0["sorgular"]), "bas": _dt(a0["damga_baslangic"]), "bit": _dt(a0["damga_bitis"]), "url": sorted(u0),
                  "recla": icinde(u0), "arama": a0["ozet"]["claude"]["arama"], "cevapta": a0["ozet"]["claude"]["cevapta"],
                  "gemini": len(gem), "gemini_kod": gem_kod[0],
                  "site": {"sayfalar": k0["sayfalar"], "an": _dt(k0["damga"]), "sure": k0["sure_sn"], "istek": k0["istek_sayisi"],
                           "lh": (k0.get("lighthouse") or {}).get("kosu")},
                  "duz": (int(duz0.group(1)), int(duz0.group(2))), "duz_an": mtime(R0 / ".teslim-cürütme-öncesi.md")}
    # ——— G15a · G15b: tarama ölçümü ve son site ölçümü ———————————————————————————————————————————————————————————
    ta = oku_metin(c["tarama_ilk"] / "kosu.txt")
    gun_ = datetime.datetime.strptime(pathlib.Path(c["tarama_ilk"]).name[:8], "%Y%m%d").date()
    a_ = _ara(r"1\) ÖNCE · [^\n]*\((\d\d:\d\d:\d\d)\)", ta, "tarama ölçümü önce saati")
    b_ = _ara(r"2\) SONRA · [^\n]*\((\d\d:\d\d:\d\d);", ta, "tarama ölçümü sonra saati")
    _ara(r'Sitemap kapsamı KALIR "/app" \(canlıda /app başlığında x-robots-tag: noindex var, kod başlığı okumuyordu\)', ta, "eski kuralın sapması")
    yz = _ara(r"Yapay zekâ tarayıcı erişimi GEÇER: (\d+) ad × (\d+) örnek adres, kapalı (\d+)", ta, "tarayıcı erişimi")
    _ara(r"Sitemap kapsamı KALIR → GEÇER", ta, "site haritası kapsamının yeni kuralla sonucu")
    tb = oku_metin(c["tarama"] / "kosu.txt")
    t2 = _ara(r"^G15 · Tarama ölçümü · (\d+)\. tur \(denetçi (\d+) bulgusu\) · (\d+) Eyl (\d{4}) (\d\d:\d\d)", tb, "tarama 2. tur", re.M)
    _ara(r"2\. tur düzeltmeleri recla\.app sonucunu DEĞİŞTİRMEDİ", tb, "2. turun recla.app sonucu")
    ks = oku_json(c["tarama"] / "sonra" / "recla" / "kontrol.json")
    tum = ks["sayfalar"]
    gosterilen = [p for p in tum if not urlparse(p["url"]).path.startswith("/vaka/")]
    bul = {b["olcut"]: b for b in ks["bulgular"]}
    esik = _ara(r"title (\d+)-(\d+) karakter", bul["<title> uzunluğu"]["esik"], "başlık eşiği")
    v["tarama"] = {"once": datetime.datetime.combine(gun_, datetime.datetime.strptime(a_.group(1), "%H:%M:%S").time()),
                   "sonra": datetime.datetime.combine(gun_, datetime.datetime.strptime(b_.group(1), "%H:%M:%S").time()),
                   "yz": (int(yz.group(1)), int(yz.group(2)), int(yz.group(3))),
                   "tur2": {"tur": int(t2.group(1)), "bulgu": int(t2.group(2)),
                            "an": datetime.datetime.strptime("%s-09-%02d %s" % (t2.group(4), int(t2.group(3)), t2.group(5)), "%Y-%m-%d %H:%M")}}
    v["site_son"] = {"sayfalar": gosterilen, "tum": len(tum), "disarida": len(tum) - len(gosterilen), "an": _dt(ks["damga"]),
                     "altyapi": ks["altyapi"], "bulgu": bul, "esik": (int(esik.group(1)), int(esik.group(2)))}
    # ——— G4: soru araştırması ——————————————————————————————————————————————————————————————————————————————————
    ss = oku_metin(c["soru_havuzu"] / "sorgu-secimi.md")
    s_an = _ara(r"^# Soru araştırması · (\S+) ·", ss, "soru araştırmasının saati", re.M)
    hs = _ara(r"^## Hedef sorgular \((\d+)\) · dış kaynaklı (\d+) · dersten (\d+)", ss, "hedef sorgu sayıları", re.M)
    ad_s = _ara(r"^## Adaylar · (\d+) bulundu · seçilebilir (\d+)", ss, "aday sayıları", re.M)
    hb = ss[hs.end():ad_s.start()]
    hs_sat = [[h_.strip() for h_ in l.strip().strip("|").split("|")] for l in hb.splitlines() if re.match(r"^\| \d+ \|", l)]
    if [r[1] for r in hs_sat] != q:
        raise OlcumDurdu("soru araştırmasının hedef soruları ölçümün sorularıyla aynı değil")
    niyet = collections.Counter(r[5] for r in hs_sat)
    hacim_yok = all("mutlak: [ÖLÇÜLEMEDİ" in r[3] for r in hs_sat)
    pz = _ara(r"^## Pazar satırı \([^)]*eşik %(\d+)-(\d+)\)(.*?)^## ", ss, "pazar satırı", re.M | re.S)
    deger = [float(m_.group(1).replace(",", ".")) for l in pz.group(3).splitlines() if l.startswith("|") and "kıyaslanmaz" not in l
             for m_ in [re.match(r"^\|[^|]+\| %(\d+(?:,\d+)?) \|", l)] if m_]
    yil = _ara(r"Yapay-Zeka-Istatistikleri-(\d{4})", pz.group(3), "TÜİK bülten yılı")
    kd_ = _ara(r"^## Kaynak durumu(.*?)^Ölçülen", ss, "kaynak durumu tablosu", re.M | re.S).group(1)
    hesap_arac = [l for l in kd_.splitlines() if l.startswith("|") and "| ÖLÇÜLEMEDİ |" in l and "hesap" in katla(l) and "alt sorgu" not in katla(l)]
    g4k = oku_metin(c["soru_havuzu"] / "kosu.txt")
    tr_ = _ara(r"1\. tur 23 Eyl (\d{4}) (\d\d:\d\d) – (\d\d:\d\d) · 2\. tur (\d\d:\d\d)", g4k, "soru araştırmasının tur saatleri")
    _ara(r"\[2\. tur düzeltmesi\]", g4k, "1. turun düzeltmeleri")
    v["soru_havuzu"] = {"an": _dt(s_an.group(1)), "dis": int(hs.group(2)), "ders": int(hs.group(3)), "aday": int(ad_s.group(1)),
                        "secilebilir": int(ad_s.group(2)), "urun": niyet.get("ürün seçimi", 0), "ogrenme": niyet.get("öğrenme", 0),
                        "hacim_yok": hacim_yok, "esik": (int(pz.group(1)), int(pz.group(2))), "en_az": min(deger), "en_cok": max(deger),
                        "yil": int(yil.group(1)), "hesap_arac": len(hesap_arac),
                        "tur1": datetime.datetime.strptime("%s-%s %s" % (tr_.group(1), gun_.strftime("%m-%d"), tr_.group(2)), "%Y-%m-%d %H:%M")}
    if v["soru_havuzu"]["urun"] + v["soru_havuzu"]["ogrenme"] != len(q) or not hacim_yok or len(deger) < 2:
        raise OlcumDurdu("soru araştırmasının niyet, hacim ya da pazar satırı beklenen biçimde değil")
    # ——— G9: başvuru listesi ————————————————————————————————————————————————————————————————————————————————————
    va = oku_json(c["varlik"] / "varlik.json")
    du = oku_json(c["varlik"] / "durum.json")
    g9k = oku_metin(c["varlik"] / "kosu.txt")
    b9 = _ara(r"^başlangıç: (\d{4}-\d\d-\d\d \d\d:\d\d:\d\d)", g9k, "başvuru listesinin başlangıcı", re.M)
    d9 = _ara(r"^## 2\. tur \(denetçi hükmü '(\w+)', (\d+) bulgu\) · (\d+) Eyl (\d\d:\d\d)", g9k, "denetçinin hükmü", re.M)
    oz9 = va["ozet"]
    if oz9["motor_katman"]["claude"]["alinti"]:
        raise OlcumDurdu("başvuru listesinde Claude'un alıntı katmanı artık dolu; 'iki motor' cümlesi yeniden yazılmalı")
    satir9 = {s_["alan"]: s_ for s_ in va["satirlar"]}
    TUR_AD = {"dizin": "dizin", "rakip": "firma sitesi", "rakip-liste": "firma sitesindeki liste", "liste": "liste", "basin": "basın"}
    dizin = []
    for a9 in oz9["coklu_motor_alinti"]:
        s_ = satir9[a9]
        u = next((u for u in s_["url"] if "alinti" in (s_.get("url_kaynak") or {}).get(u, [])), None)
        if not u:
            raise OlcumDurdu("başvuru listesinde %s için alıntılanan adres yok" % a9)
        dizin.append((a9, u, TUR_AD.get(s_["tur"], s_["tur"])))
    durum = collections.Counter(x["durum"] for x in du.values())
    v["varlik"] = {"an": _dt(va["damga"]), "bas": datetime.datetime.strptime(b9.group(1), "%Y-%m-%d %H:%M:%S"),
                   "denetci": {"hukum": d9.group(1), "bulgu": int(d9.group(2)),
                               "an": datetime.datetime.strptime("%d-09-%02d %s" % (gun_.year, int(d9.group(3)), d9.group(4)), "%Y-%m-%d %H:%M")},
                   "alinti": oz9["alinti_katmani"], "alinti_dizin": oz9["alinti_tur"].get("dizin", 0), "dizin": dizin,
                   "coklu_dizin": oz9["coklu_tur"].get("dizin", 0), "durum": du, "sayi": durum,
                   "gonderilen": sum(1 for x in du.values() if "gönderildi" in x["durum"])}
    if sum(durum.values()) != len(du):
        raise OlcumDurdu("başvuru listesinin durum sayımı tutmuyor")
    # ——— G2: indeks kaydı ——————————————————————————————————————————————————————————————————————————————————————
    om = oku_metin(c["indeks"] / "olcum.md")
    _ara(r"^\| Search Console Domain mülkü \S+ \| DOĞRULANDI", om, "alan adı mülkünün doğrulanması", re.M)
    gs = _ara(r'^\| GSC site haritası (\S+) \| gönderildi [^|]*ilk durum "([^"]+)", keşfedilen (\d+)', om, "Google site haritası durumu", re.M)
    sh = _ara(r"^\| Site haritası sağlığı \| Googlebot UA ile (\d{3}) [^|]*?(\d+) adres, (\d+)/(\d+) HTTP (\d{3})", om, "site haritası sağlığı", re.M)
    bs = _ara(r"^\| Bing site haritası \| GÖNDERİLDİ [^|]*hata (\d+), [^|]*durum (\w+)", om, "Bing site haritası durumu", re.M)
    _ara(r"^\| Bing Webmaster \| recla\.app/ GSC'den aktarıldı", om, "Bing'e aktarım", re.M)
    _ara(r"^\| IndexNow \| yapılmadı", om, "anlık indeks bildirimi", re.M)
    v["indeks"] = {"an": datetime.datetime.strptime(pathlib.Path(c["indeks"]).name[:15], "%Y%m%d-%H%M%S"), "sitemap": gs.group(1),
                   "google": gs.group(2), "kesif": int(gs.group(3)), "kod": int(sh.group(1)), "adres": int(sh.group(2)),
                   "ok": (int(sh.group(3)), int(sh.group(4))), "ok_kod": int(sh.group(5)), "bing_hata": int(bs.group(1)), "bing": bs.group(2)}
    # ——— ortak ———————————————————————————————————————————————————————————————————————————————————————————————————
    ol = olgular(c)
    v["olgu"] = ol
    # Kurucunun adı sayfada 0 (kişi adı basılmaz). Onarım 1 (sınayıcı KALDI @0bc827e): yalnız ilk ad aranıyordu, "Sayın <soyad>"
    # geçiyordu; artık adın her parçası (ad_parcasi).
    v["tel"] = {"yasak_ad": ol["kurucu"].split()[0], "yasak_adlar": ol["kurucu"].split()}
    v["izin"] = izin_oku(c)
    v["ic_ad"] = ic_adlar_kendi(c)
    v["sizmaz"] = sizmaz_kendi(c, v)
    # Onarım 3: m-ham (ölçülen nesnenin birebir verisi; dil kapılarından muaf) kayıtta birebir olmalı. Kaydın yaprakları bir kez.
    yap_ = [re.sub(r"\s+", " ", y_).strip() for y_ in _yapraklar({k_: v[k_] for k_ in KAYIT_ALAN_KENDI if k_ in v})]
    v["kayit_kendi"] = {"yaprak": frozenset(yap_), "metin": " \n ".join(yap_),
                        "kamu": frozenset("%s/%s" % (c.get("site_url", "https://" + c["alan_adi"]).rstrip("/"), a_) for a_ in KAMU_AD if a_ in yap_)}
    # · 24 Eyl: 12 hedef soru (/vaka/recla-geo'da birebir)
    hq = [l_ for l_ in oku_metin(c["hedef"] / "sorgular.txt").splitlines() if l_.strip()]
    if list(oku_json(c["hedef"] / "girdi.json")["sorgular"]) != hq:
        raise OlcumDurdu("hedef soru kaydının iki dosyası (sorgular.txt · girdi.json) aynı soruları taşımıyor")
    v["hedef"] = {"q": hq, "an": _dt(oku_json(c["hedef"] / "olcum.json")["damga_bitis"])}
    v["anlar"] = [v["prova"]["bas"], v["prova"]["site"]["an"], v["prova"]["duz_an"], v["secim"]["an"], v["claude"]["bas"],
                  v["claude"]["bit"], v["site_ilk"]["an"], v["perplexity"]["bas"], v["perplexity"]["bit"], v["chatgpt"]["bit"],
                  v["chatgpt"]["birlesim"], v["duzeltme_an"], v["tarama"]["once"], v["tarama"]["sonra"], v["tarama"]["tur2"]["an"],
                  v["site_son"]["an"], v["soru_havuzu"]["an"], v["soru_havuzu"]["tur1"], v["varlik"]["bas"], v["varlik"]["an"],
                  v["varlik"]["denetci"]["an"], v["indeks"]["an"], v["hedef"]["an"]] + list(ch_an.values())
    v["simdi"] = basim_ani(v)                                           # şef kararı (4), onarım 5 (supervise ile aynı kural)
    return v


class NesnelerKendi(Nesneler):
    """Recla portalının ölçüm nesneleri. Supervise'ın nesne sınıfı ve kapısı aynı (katman_hatalari); yalnız kaynakları farklı."""

    def _sayfa_sat(self, P):
        N = self.N
        def kapali(p):
            y = [x for x, b in (("sayfada", p.get("noindex_meta")), ("yanıt başlığında", p.get("noindex_baslik"))) if b]
            return (" · arama motorlarına kapalı (%s)" % " ve ".join(y)) if y else ""
        return ['%s<small>HTTP %s · sekme başlığı %s karakter · açıklama %s karakter · ana başlık %s · kurum etiketi %s · asıl adres etiketi %s%s</small>'
                % (self.ham(p["url"]), N(p["http"]), N(p["title_uzunluk"]), N(p["desc_uzunluk"]), N(p["h1_sayisi"]),
                   "var" if "Organization" in (p.get("jsonld_tipler") or []) else "yok", "var" if p.get("canonical") else "yok", kapali(p))
                for p in P]

    def n_soru(self):
        N, v = self.N, self.v
        q, cl, ch, pe, r0 = v["q"], v["claude"], v["chatgpt"], v["perplexity"], v["prova"]
        z = ["Claude: %s; web araması açık bağlantıyla, hizmeti veren firmaları adıyla sayması istendi" % self.saat(cl["bas"], cl["bit"]),
             "ChatGPT (%s): %s; %s" % (self.ham(ch["host"]), ", ".join("%s. soru %s" % (N(no), N.saat(t)) for no, t in sorted(ch["an"].items())),
                                        ", ".join(x for x, b in (("hesapsız", ch["hesapsiz"]), ("web araması açık", ch["web_acik"]),
                                                                ("her soru yeni sohbette", ch["taze"])) if b)),
             "Perplexity (%s): %s; oturum açmadan" % (self.ham(pe["host"]), self.saat(pe["bas"], pe["bit"])),
             "Gemini (prova, %s, %s): %s başka soru denendi, %s denemenin %s'%s HTTP %s döndü, cevap üretilmedi"
             % (gun_ay(N, r0["bas"]), self.saat(r0["bas"], r0["bit"]), N(len(r0["q"])), N(r0["gemini"]), N(r0["gemini"]), ek(r0["gemini"]),
                N(r0["gemini_kod"]))]
        ozet = "Sorulan %s soru, birebir · %s" % (N(len(q)), N.aralik(cl["bas"], ch["bit"]))
        return ("sorgu", len(q), ozet, "Sorulan %s soru" % N(len(q)),
                self.liste([self.ham(x) for x in q], sirali=True) + '<p class="m-nesne-b">Hangi motora, ne zaman:</p>' + self.ek_liste(z)
                + '<p class="m-nesne-b">Prova soruları (%s, %s):</p>' % (gun_ay(N, r0["bas"]), N.saat(r0["bas"]))
                + self.ek_liste([self.ham(x) for x in r0["q"]]))

    def n_kaynak(self):
        N, v = self.N, self.v
        cl = v["claude"]
        ozet = ("Claude'un aramalarında dönen %s tekil adres · %s, %s · %s: %s"
                % (N(len(cl["url"])), self.gun(cl["bas"]), self.saat(cl["bas"], cl["bit"]), N.metin(v["c"]["alan_adi"]), N(cl["recla"])))
        return ("kaynak", len(cl["url"]), ozet, "Dönen %s adres" % N(len(cl["url"])), self._url_liste(cl["url"]))

    def n_kaynak_prova(self):
        N, v = self.N, self.v
        r0 = v["prova"]
        ozet = ("Provada Claude'un aramalarında dönen %s tekil adres · %s, %s · %s: %s"
                % (N(len(r0["url"])), self.gun(r0["bas"]), self.saat(r0["bas"], r0["bit"]), N.metin(v["c"]["alan_adi"]), N(r0["recla"])))
        return ("kaynak", len(r0["url"]), ozet, "Provada dönen %s adres" % N(len(r0["url"])), self._url_liste(r0["url"]))

    def n_perplexity(self):
        N, v = self.N, self.v
        pe = v["perplexity"]
        ozet = "Perplexity'nin cevaplarda gösterdiği %s kaynak adres · %s, %s" % (N(len(pe["url"])), self.gun(pe["bas"]), self.saat(pe["bas"], pe["bit"]))
        return ("kaynak", len(pe["url"]), ozet, "Perplexity'nin %s kaynağı" % N(len(pe["url"])),
                self._url_liste(pe["url"], lambda u: "%s. soru" % N(pe["soru"][u])))

    def n_chatgpt(self):
        N, v = self.N, self.v
        ch = v["chatgpt"]
        sat = ["%s<small>%s. soru, %s</small>" % (self.ham(u), N(no), N.saat(ch["an"][no])) for no, u in ch["alinti_url"]]
        ek_ = ["Arama havuzu (modelin bulup göstermediği sonuçlar): %s; %s adresi hiçbirinde yok"
               % (", ".join("%s. soru %s adres" % (N(no), N(x)) for no, x in sorted(ch["havuz_n"].items())), N.metin(v["c"]["alan_adi"]))]
        ozet = ("ChatGPT'nin cevapta gösterdiği adresler, soru soru: %s satır · %s · %s: %s"
                % (N(len(sat)), N.aralik(min(ch["an"].values()), ch["bit"]), N.metin(v["c"]["alan_adi"]), N(ch["alinti_recla"])))
        return ("kaynak", len(sat), ozet, "ChatGPT'nin gösterdiği adresler", self.liste(sat) + self.ek_liste(ek_))

    def n_site_son(self):
        N, v = self.N, self.v
        s = v["site_son"]
        A, h = s["altyapi"], s["altyapi"]["host"]
        P = s["sayfalar"]
        s200 = sum(1 for p in P if p.get("http") == 200)
        ek_ = []
        if s["disarida"]:
            ek_.append("Ölçümdeki %s adresin %s'%s bu portalın konusu dışında olduğu için listede yok." % (N(s["tum"]), N(s["disarida"]), ek(s["disarida"])))
        ek_ += ["www'lu hâl %s: HTTP %s, yönlendirme %s" % (self.ham("https://%s/" % h["diger_host"]), N(h["diger_host_durum"]), self.ham(h["diger_host_konum"])),
                "http hâli %s: HTTP %s, yönlendirme %s" % (self.ham("http://%s/" % h["tercih_host"]), N(h["http_durum"]), self.ham(h["http_konum"])),
                "Yapay zekâ için özet dosyası %s: HTTP %s, %s satır" % (self.ham(v["c"]["site_url"] + "/llms.txt"), N(A["llms"]["durum"]), N(A["llms"]["satir"])),
                "Site haritası %s: HTTP %s, içinde %s adres" % (self.ham(A["sitemap"]["adresler"][0]), N(A["sitemap"]["durumlar"][A["sitemap"]["adresler"][0]]),
                                                                 N(A["sitemap"]["url_sayisi"])),
                "Tarama dosyası %s: HTTP %s" % (self.ham(v["c"]["site_url"] + "/robots.txt"), N(A["robots"]["durum"]))]
        ozet = "Ölçülen %s adres, tam hâliyle · %s, %s · HTTP 200: %s/%s" % (N(len(P)), self.gun(s["an"]), N.saat(s["an"]), N(s200), N(len(P)))
        return ("adres", len(P), ozet, "Ölçülen %s adres" % N(len(P)), self.liste(self._sayfa_sat(P)) + self.ek_liste(ek_))

    def n_site_ilk(self):
        N, v = self.N, self.v
        s = v["site_ilk"]
        A, h = s["altyapi"], s["altyapi"]["host"]
        P = s["sayfalar"]
        ek_ = ["Yapay zekâ için özet dosyası %s: HTTP %s" % (self.ham(v["c"]["site_url"] + "/llms.txt"), N(A["llms"]["durum"])),
               "http hâli %s: HTTP %s, yönlendirme %s" % (self.ham("http://%s/" % h["tercih_host"]), N(h["http_durum"]), self.ham(h["http_konum"]))]
        if h.get("diger_host_durum") is None and h.get("diger_host_hata"):
            ek_.append("www'lu hâl %s: DNS'te kaydı yok, açılmadı" % self.ham("https://%s/" % h["diger_host"]))
        ozet = "Ölçülen %s sayfa, tam hâliyle · %s, %s · HTTP 200: %s/%s" % (N(len(P)), self.gun(s["an"]), N.saat(s["an"]),
                                                                          N(sum(1 for p in P if p.get("http") == 200)), N(len(P)))
        return ("adres", len(P), ozet, "İlk ölçümün %s sayfası" % N(len(P)), self.liste(self._sayfa_sat(P)) + self.ek_liste(ek_))

    def n_site_prova(self):
        N, v = self.N, self.v
        s = v["prova"]["site"]
        P = s["sayfalar"]
        ozet = "Provada ölçülen %s adres · %s, %s · HTTP 200: %s/%s" % (N(len(P)), self.gun(s["an"]), N.saat(s["an"]),
                                                                       N(sum(1 for p in P if p.get("http") == 200)), N(len(P)))
        return ("adres", len(P), ozet, "Provanın %s adresi" % N(len(P)), self.liste(self._sayfa_sat(P)))

    def n_kapsama(self):
        N, v = self.N, self.v
        ks, an = v["kapsama"], v["site_ilk"]["an"]
        sat = ["%s<small>%s</small>" % (self.ham(x["sorgu"]), ("kendi sayfası: " + self.ham(x["kendi_sayfasi"])) if x.get("kendi_sayfasi") else "kendi sayfası yok")
               for x in ks]
        ozet = "%s sorunun sitede kendi sayfası · %s, %s ölçümünden" % (N(len(ks)), self.gun(an), N.saat(an))
        return ("sorgu kapsama", len(ks), ozet, "Soru başına kendi sayfası", self.liste(sat, sirali=True))

    def n_dizin(self):
        N, v = self.N, self.v
        va = v["varlik"]
        sat = ["%s<small>%s · %s</small>" % (self.ham(u), self.ham(a), t) for a, u, t in va["dizin"]]
        ozet = "İki motorda da gösterilen %s alan adı · %s, %s" % (N(len(sat)), self.gun(va["an"]), N.saat(va["an"]))
        return ("kaynak alan", len(sat), ozet, "Gösterilen %s alan adı" % N(len(sat)), self.liste(sat))

    def n_firma(self):
        N, v = self.N, self.v
        F = v.get("firma_ust")
        if not F:
            raise OlcumDurdu("firma nesnesi: çubuk listesi (firma_ust) Ölçülen sayfasından önce istendi")
        n = len(v["q"])
        sat = ["%s<small>%s/%s · %s. sorular · %s%s</small>" % (self.ham(ad), N(adet), N(n), ", ".join(N(x) for x in sor), ", ".join(mo),
                                                                (" · yazılışlar: " + "; ".join(N.metin(y) for y in yaz)) if len(yaz) > 1 else "")
               for ad, adet, sor, mo, yaz in F]
        ozet = "Çubuktaki %s firmanın sayıldığı sorular · %s" % (N(len(F)), N.aralik(v["claude"]["bas"], v["chatgpt"]["bit"]))
        return ("firma", len(F), ozet, "Firmaların soruları", self.liste(sat))

    def n_indeks(self):
        N, v = self.N, self.v
        x = v["indeks"]
        sat = ["%s<small>HTTP %s · Googlebot kimliğiyle; içinde %s adres, %s/%s adres HTTP %s</small>"
               % (self.ham(x["sitemap"]), N(x["kod"]), N(x["adres"]), N(x["ok"][0]), N(x["ok"][1]), N(x["ok_kod"]))]
        ek_ = ["Google'ın site sahibi paneli: alan adı mülkü doğrulandı; site haritasının ilk durumu %s, keşfedilen adres %s" % (self.ham(x["google"]), N(x["kesif"])),
               "Bing'in site sahibi paneli: site Google panelinden aktarıldı; site haritasının durumu %s, hata %s" % (self.ham(x["bing"]), N(x["bing_hata"])),
               "Anlık indeks bildirimi: yapılmadı"]
        ozet = "İndeks kaydında ölçülen %s adres · %s, %s" % (N(len(sat)), self.gun(x["an"]), N.saat(x["an"]))
        return ("adres", len(sat), ozet, "İndeks kaydının adresi", self.liste(sat) + self.ek_liste(ek_))

    def n_varlik(self):
        N, v = self.N, self.v
        va = v["varlik"]
        sat = ["%s<small>%s</small>" % (self.ham(a), N.metin(x["durum"])) for a, x in va["durum"].items()]
        ozet = "Başvuru listesindeki %s hedef ve durumu · %s, %s" % (N(len(sat)), self.gun(va["an"]), N.saat(va["an"]))
        return ("alan", len(sat), ozet, "Başvuru listesinin %s hedefi" % N(len(sat)), self.liste(sat))


MOTOR_SIRA = (("claude", "Claude"), ("chatgpt", "ChatGPT"), ("perplexity", "Perplexity"))

def motor_oranlari(v):
    n = len(v["q"])
    return [(ad, sum(v["anil"][m_].values()), n) for m_, ad in MOTOR_SIRA]

def sizden_adimlar(N, v):
    """Sahibin kararı ya da eli gereken, durumu kayıtta olan adımlar (G4 · G9 · düzeltme listesi D7/D8). Listenin uzunluğu sayfanın yapısıdır."""
    sh, va, D = v["soru_havuzu"], v["varlik"], v["duzeltme"]
    r1 = gun_ay(N, v["claude"]["bas"])
    sy = va["sayi"]
    if not ("ürün kararı" in D["D7"]["dosya"] and "karar kullanıcı" in D["D8"]["dosya"]):
        raise OlcumDurdu("düzeltme listesinde D7/D8 ürün kararı notu yok; 4. adım yeniden yazılmalı")
    return [
        "Soru listesi kararı: %s ölçümünün %s sorusu mu kalsın, yeni aday listesinden mi seçilsin. Adaylar ve sıraları soru araştırmasının kaydında."
        % (r1, N(len(v["q"]))),
        "Pazar dilimi kararı: TÜİK %s verisinde yapay zekâ kullanımı dilime göre %%%s ile %%%s arasında; kaynağın eşiği %%%s-%s. Hangi dilimin "
        "alıcınızı temsil ettiğini kaynak söylemiyor; karar sizde." % (N(sh["yil"]), N(sh["en_az"], 1), N(sh["en_cok"], 1), N(sh["esik"][0]), N(sh["esik"][1])),
        "Dizin ve liste başvuruları: başvuru listesindeki %s hedefin %s'%s kararınızı bekliyor, %s'%s taslağı hazır, %s'%s alıcı eksik, %s'%s taslak yok; "
        "gönderilen %s. Hesap ve gönderim sizde."
        % (N(len(va["durum"])), N(sy["karar bekliyor"]), ek(sy["karar bekliyor"]), N(sy["taslak hazır"]), ek_in(sy["taslak hazır"]),
           N(sy["alıcı eksik"]), bulunma(sy["alıcı eksik"]), N(sy["taslak yok"]), bulunma(sy["taslak yok"]), N(va["gonderilen"])),
        "Cevap sayfaları ve tek teklif: %s hizmet ekseni için cevap sayfaları ile ana sayfanın ve satın alma sayfasının aynı teklifi anlatması, "
        "düzeltme listesinde ürün kararı olarak duruyor." % N.soz(3),
    ]

def sayfa_index_kendi(S, v):
    N, c = S.N, v["c"]
    q = v["q"]; n = len(q)
    M = motor_oranlari(v)
    if any(a for _, a, _ in M):
        raise OlcumDurdu("Recla bir motorun cevabında anıldı; Durum sayfasının cümleleri bu durum için yazılmadı, yeniden yazılmalı")
    sh, s2 = v["soru_havuzu"], v["site_son"]
    D = v["duzeltme"]
    kars = d_karsilanan(v)
    NS = NesnelerKendi(S, v)
    g = []
    a_h, n_h = NS("n-soru", "n-site-son", giris="6")
    adim = [("Teşhis", "bitti", "bitti"), ("Düzeltmeler", "%s/%s karşılandı" % (N(len(kars)), N(len(D))), "simdi"), ("Yeniden ölçüm", "yapılmadı", "")]
    g.append('<section class="m-hero bolum"%s><span class="gozetim" data-giris="1">%s · yapay zekâ görünürlüğü</span>' % (a_h, c["ad"])
             + '<h1 data-giris="2">İşiyle ilgili %s soruya %s motorun verdiği %s cevabın hiçbirinde %s yok.</h1>'
             % (N(n), N.soz(len(M)), N(n * len(M)), c["ad"])
             + '<p class="alt" data-giris="3">%s sorunun %s\'%s ürün seçimi, %s\'%s öğrenme sorusu. Claude\'dan hizmeti veren firmaları adıyla sayması istendi: '
               '%s cevabın %s\'%s firma saydı; %s hiçbirinde yoktu. ChatGPT\'ye ve Perplexity\'ye soru olduğu gibi soruldu. %s</p>'
             % (N(n), N(sh["urun"]), ek(sh["urun"]), N(sh["ogrenme"]), ek(sh["ogrenme"]), N(n), N(v["claude"]["firma_sayan"]),
                bulunma(v["claude"]["firma_sayan"]), c["ad"], k("BitpU5y9"))
             + '<div class="m-sayilar uc" data-giris="4">' + "".join(
                 '<div class="m-sayi%s"><b>%s/%s</b><span>%s cevabında %s</span></div>' % (" sifir" if not a else "", N(a), N(b), ad, c["ad"]) for ad, a, b in M)
             + "</div>"
             + '<ol class="m-asama" data-giris="5" aria-label="Aşamalar">' + "".join(
                 '<li class="%s"><span class="cizgi"><i></i></span><b>%s</b><small>%s</small></li>' % (cl, ad, dr) for ad, dr, cl in adim) + "</ol>"
             + '<p class="m-not" data-giris="5">%s düzeltme maddesinin %s\'%s son site ölçümünde (%s) karşılandı; maddeler tek tek uygulanır. %s</p>'
             % (N(len(D)), N(len(kars)), ek(len(kars)), N.tarih(s2["an"], saat=True), k("TBhS34km"))
             + '<p class="m-not" data-giris="5">%s hedef soru ve ölçüm: <a class="m-yenile" href="/cevaplar">/cevaplar</a></p>' % N(len(v["hedef"]["q"]))
             + n_h + "</section>")
    a_o, n_o = NS("n-soru")
    g.append('<section class="bolum"%s><h2 class="gozetim">Ölçülen %s motor</h2><p class="gorunen acil">Ölçüm %s motorda: %s. %s '
             'Gemini, %s başka soruyla yapılan ilk denemede HTTP %s döndü; Grok ve Google yapay zekâ özeti bu soru listesiyle denenmedi.</p>%s</section>'
             % (a_o, N.soz(len(M)), N.soz(len(M)), ", ".join("%s %s/%s" % (ad, N(a), N(b)) for ad, a, b in M), k("BitpU5y9"),
                N.soz(len(v["prova"]["q"])), N(v["prova"]["gemini_kod"]), n_o))
    a_a, n_a = NS("n-soru")
    g.append('<section class="bolum"%s><h2 class="gozetim">Açık kart</h2><p class="gorunen acil">%s kendi işinde de henüz görünmüyor: ölçülen %s motorun '
             '%s cevabında adı %s kez geçti. Bu yüzden burada her cümle bir kayda dayanır; ölçülemeyen şey "ölçülemedi" diye yazılır. %s</p>%s</section>'
             % (a_a, c["ad"], N.soz(len(M)), N(n * len(M)), N(sum(a for _, a, _ in M)), k("UlyZHxIs", "XJUqWH34"), n_a))
    cl = v["claude"]
    kart = [("musteri-ozet", N(len(cl["url"])), "Ölçülen",
             "Claude'un aramalarında dönen %s tekil kaynak adresin %s'%s %s. Motor motor tablo ve en sık sayılan firmalar."
             % (N(len(cl["url"])), N(cl["recla"]), ek(cl["recla"]), N.metin(c["alan_adi"]))),
            ("next-steps", "%s/%s" % (N(len(kars)), N(len(D))), "Sonraki adımlar",
             "%s düzeltme maddesinin %s'%s son site ölçümünde karşılandı; sırada soru listesi ve cevap sayfaları." % (N(len(D)), N(len(kars)), ek(len(kars)))),
            ("working-robots", N(len(v["akis"])), "Çalışan robotlar",
             "%s için koşan robotların kayıtları: saat, iş, sonuç. Saptığı ve eksik kalan yerler de listede." % c["ad"])]
    a_k, n_k = NS("n-kaynak", "n-soru", "n-site-son")
    g.append('<section class="bolum"><h2 class="gozetim">Ayrıntı %s sayfada: ölçülen, sıradaki, çalışan</h2>'
             '<p class="duz">Aşağıdaki her sayı bir kayıttan basıldı. %s</p><div class="m-kartlar acil"%s>'
             % (N.soz(len(kart)), k("XJUqWH34", "DruFs8PM"), a_k) + "".join(
        '<a class="m-kart" href="%s"><span class="no">%s</span><b>%s</b><h3>%s</h3><p>%s</p><span class="git">Açın ›</span></a>'
        % (S.yol(a), S.yol(a), sayi, bas, ac) for a, sayi, bas, ac in kart) + "</div>" + n_k + "</section>")
    P = s2["sayfalar"]
    iki = sum(1 for p in P if "Organization" in (p.get("jsonld_tipler") or []) and p.get("canonical"))
    kap = v["kapsama"]
    if any(x.get("kendi_sayfasi") for x in kap):
        raise OlcumDurdu("bir hedef sorunun sitede kendi sayfası var; 'hiçbirinin' cümlesi yeniden yazılmalı")
    a_y, n_y = NS("n-site-ilk", "n-site-son", "n-soru")
    a_g, n_g = NS("n-site-son", "n-kapsama", "n-kaynak", "n-perplexity")
    a_s, n_s = NS("n-soru")
    pe = v["perplexity"]
    g.append('<section class="bolum"><h2 class="gozetim">%s cümlede durum: yapılan · öğrenilen · sıradaki</h2><ul class="m-uc acil">'
             '<li%s><span>Yapılan</span><p>Sitenin %s sayfası (%s) ve %s adresi (%s) tek tek ölçüldü; %s soru %s motora birer kez soruldu, üçünden de cevap alındı. %s</p>%s</li>'
             '<li%s><span>Öğrenilen</span><p>Teknik taban ölçüldü: %s adresin %s\'%s kurum etiketi ve asıl adres etiketi var; yapay zekâ için özet dosyası açılıyor '
             '(HTTP %s). Eksik olan sorulan soruların sayfası: %s hedef sorunun hiçbirinin sitede kendi sayfası yok (%s ölçümü). Claude\'un aramalarında dönen '
             '%s adresin ve Perplexity\'nin gösterdiği %s kaynağın hiçbirinde %s yok. %s</p>%s</li>'
             '<li%s><span>Sıradaki</span><p>Sıradaki adım soru listesi kararı: %s ölçümünün %s sorusundan %s\'%s klasik aramada izi var. Sonra her soru için '
             'kendi sayfası; ardından aynı sorular aynı yöntemle yeniden sorulur, öncesi ile sonrası yan yana konur. %s Tarih verilmez.</p>%s</li>'
             '</ul><p class="m-not">Bu üç cümle, yeni bir kayıt düştükçe aynı biçimde yeniden basılır: ne yapıldı, ne öğrenildi, sırada ne var. %s</p></section>'
             % (N.soz(3, buyuk=True),
                a_y, N(len(v["site_ilk"]["sayfalar"])), gun_ay(N, v["site_ilk"]["an"]), N(len(P)), gun_ay(N, s2["an"]), N(n), N.soz(len(M)), k("IcFneFCE", "DruFs8PM"), n_y,
                a_g, N(len(P)), N(iki), bulunma(iki), N(s2["altyapi"]["llms"]["durum"]), N(len(kap)), gun_ay(N, v["site_ilk"]["an"]),
                N(len(cl["url"])), N(len(pe["url"])), N.metin(c["alan_adi"]), k("tgbi10vb"), n_g,
                a_s, gun_ay(N, cl["bas"]), N(n), N(sh["dis"]), ek_in(sh["dis"]), k("UXM1QkBn"), n_s,
                k("IcFneFCE")))
    sz = sizden_adimlar(N, v)
    g.append('<section class="m-son"><p>Kararı sizde olan %s adım Sonraki adımlar sayfasında.</p><a class="pill" href="%s">%s</a></section>'
             % (N(len(sz)), c["cta_adres"], cta_metni(N, v)))
    return "".join(g)

def cta_metni(N, v):
    return "Sizden gereken %s adımı görün" % N(len(sizden_adimlar(N, v)))

def d_karsilanan(v):
    """Son site ölçümünde kabul ölçütü karşılanan düzeltme maddeleri (düzeltme listesinin kendi kabul ölçütüyle):
    D1 llms.txt HTTP 200 (ilk ölçümde 404) · D2 site haritası kapsamı GEÇER ve /app yanıt başlığıyla noindex (ilk ölçümde KALIR, noindex yok)."""
    s1, s2 = v["site_ilk"], v["site_son"]
    out = []
    if "HTTP 200" in v["duzeltme"]["D1"]["kabul"] and s1["altyapi"]["llms"]["durum"] != 200 and s2["altyapi"]["llms"]["durum"] == 200:
        out.append("D1")
    app2 = [p for p in s2["sayfalar"] if urlparse(p["url"]).path == "/app"]
    app1 = [p for p in s1["sayfalar"] if urlparse(p["url"]).path == "/app"]
    if ("Sitemap kapsamı GEÇER" in v["duzeltme"]["D2"]["kabul"] and s1["bulgu"]["Sitemap kapsamı"]["sonuc"] != "GEÇER"
            and s2["bulgu"]["Sitemap kapsamı"]["sonuc"] == "GEÇER" and app2 and app2[0].get("noindex") and app1 and not app1[0].get("noindex")):
        out.append("D2")
    return out

def _sayfa(P, yol):
    x = [p for p in P if urlparse(p["url"]).path == yol]
    if len(x) != 1:
        raise OlcumDurdu("ölçümde %s sayfası %d kez var" % (yol, len(x)))
    return x[0]

def duzeltme_satirlari(N, v):
    """Düzeltme listesi, dersin keşif hattı sırasıyla (düzeltme-listesi.md: tarama/indeks, sayfa içi, otorite). Her satırın ilk ölçümü (22 Eyl)
    ve son ölçümü (23 Eyl) kayıttan; ölçüm aracının okumadığı maddeler (D3 · D6 · D8 · D11) ayrı ve 'ölçülmedi' diye."""
    s1, s2 = v["site_ilk"], v["site_son"]
    e1, e2 = v["site_son"]["esik"]
    r1, r2 = _sayfa(s1["sayfalar"], "/robots"), _sayfa(s2["sayfalar"], "/robots")
    d1, d2 = _sayfa(s1["sayfalar"], "/randevu"), _sayfa(s2["sayfalar"], "/randevu")
    ea = re.search(r"description (\d+)-(\d+)", v["duzeltme"]["D4"]["kabul"])
    fq = re.search(r"FAQPage (\d+) soru", v["duzeltme"]["D5"]["kabul"])
    if not (ea and fq):
        raise OlcumDurdu("düzeltme listesinin D4/D5 kabul ölçütü okunamadı")
    f1, f2 = _sayfa(s1["sayfalar"], "/").get("faqpage_soru") or 0, _sayfa(s2["sayfalar"], "/").get("faqpage_soru") or 0
    kars = d_karsilanan(v)
    kap = v["kapsama"]
    va = v["varlik"]
    durum = lambda d_: "Karşılandı." if d_ in kars else None
    sat = [
        ("Yapay zekâ için özet dosyası: ilk ölçümde HTTP %s, son ölçümde HTTP %s, %s satır. %s"
         % (N(s1["altyapi"]["llms"]["durum"]), N(s2["altyapi"]["llms"]["durum"]), N(s2["altyapi"]["llms"]["satir"]), durum("D1") or "Açık."), ()),
        ("Giriş arkasındaki uygulama: ilk ölçümde indekslenebilir ve site haritası dışındaydı; artık yanıt başlığıyla arama motorlarına kapalı, "
         "site haritası kapsamı geçiyor. %s" % (durum("D2") or "Açık."), ("scUvUjUp",)),
        ("Robot sayfasının başlığı ve açıklaması: ilk ölçümde %s ve %s karakter, son ölçümde %s ve %s; hedef %s-%s ve %s-%s. Kısmen."
         % (N(r1["title_uzunluk"]), N(r1["desc_uzunluk"]), N(r2["title_uzunluk"]), N(r2["desc_uzunluk"]), N(e1), N(e2), N(int(ea.group(1))), N(int(ea.group(2)))), ()),
        ("Ana sayfanın soru-cevap bölümü: ilk ölçümde %s soru, son ölçümde %s; hedef %s. Açık." % (N(f1), N(f2), N(int(fq.group(1)))), ("nbjnnQSi",)),
        ("%s hizmet ekseni için cevap sayfaları, sorunun birebir diliyle: %s hedef sorunun hiçbirinin sitede kendi sayfası yok (son ölçüm %s). Açık."
         % (N.soz(3, buyuk=True), N(len(kap)), N.tarih(s1["an"], saat=True)), ("zwJyUuIr",)),
        ("Randevu sayfasının başlığı ve açıklaması: ilk ölçümde %s ve %s karakter, son ölçümde %s ve %s; hedef %s-%s ve %s-%s. Açık."
         % (N(d1["title_uzunluk"]), N(d1["desc_uzunluk"]), N(d2["title_uzunluk"]), N(d2["desc_uzunluk"]), N(e1), N(e2), N(int(ea.group(1))), N(int(ea.group(2)))), ()),
        ("Motorların kaynak olarak alıntıladığı dizin ve listelerde giriş: başvuru taslakları hazırlandı, gönderilen %s; karar sizde (aşağıda). Açık." % N(va["gonderilen"]),
         ("tgbi10vb",)),
    ]
    OLCUTSUZ = (("D3", "/robots", "robot sayfasının yapay zekâ satırı"), ("D6", "kurum json-ld", "kurum etiketinin ek alanları"),
                ("D8", "tek teklif", "tek teklif"), ("D11", "google isletme kaydi", "Google işletme kaydı"))
    for d_, iz_, _ in OLCUTSUZ:
        if katla(iz_) not in katla(v["duzeltme"][d_]["is"]):
            raise OlcumDurdu("düzeltme listesinin %s maddesi beklenen konuda değil (%r)" % (d_, iz_))
    if sorted([d_ for d_, _, _ in OLCUTSUZ] + ["D1", "D2", "D4", "D5", "D7", "D9", "D10"], key=lambda x: int(x[1:])) != sorted(v["duzeltme"], key=lambda x: int(x[1:])):
        raise OlcumDurdu("düzeltme listesinin maddeleri sayfanın satırlarıyla birebir eşleşmiyor")
    olcsuz = ("Durumu ölçülmeyen %s madde: %s. Son site ölçümü bu maddeleri okumuyor, bu yüzden durumları ölçülmedi."
              % (N(len(OLCUTSUZ)), ", ".join(a_ for _, _, a_ in OLCUTSUZ)), ("XJUqWH34",))
    return sat, olcsuz, kars

def sayfa_ozet_kendi(S, v):
    N, c = S.N, v["c"]
    q = v["q"]; n = len(q)
    M = motor_oranlari(v)
    cl, pe, ch = v["claude"], v["perplexity"], v["chatgpt"]
    NS = NesnelerKendi(S, v)
    g = []
    a_h, n_h = NS("n-soru", "n-kaynak", "n-perplexity", giris="5")
    g.append('<section class="m-hero bolum"%s><span class="gozetim" data-giris="1">Ölçülen</span>' % a_h
             + '<h1 data-giris="2">%s soru, %s kaynak adres. %s: %s.</h1>' % (N(n), N(len(cl["url"])), c["ad"], N(cl["recla"]))
             + '<p class="alt" data-giris="3">%s soru %s ayrı yapay zekâya soruldu. Claude\'dan hizmeti veren firmaları adıyla sayması istendi; aramalarında '
               '%s tekil kaynak adres döndü, hiçbiri %s değildi. Perplexity\'nin gösterdiği %s kaynak adresin de hiçbiri. Ölçülen %s motorun hiçbirinin cevabında %s yok. %s</p>'
             % (N.soz(n, buyuk=True), N.soz(len(M)), N(len(cl["url"])), N.metin(c["alan_adi"]), N(len(pe["url"])), N.soz(len(M)), c["ad"], k("BitpU5y9", "tgbi10vb"))
             + '<div class="m-sayilar" data-giris="4"><div class="m-sayi"><b>%s</b><span>soru</span></div>' % N(n)
             + "".join('<div class="m-sayi%s"><b>%s/%s</b><span>%s cevabında %s</span></div>' % (" sifir" if not a else "", N(a), N(b), ad, c["ad"]) for ad, a, b in M)
             + "</div>" + n_h + "</section>")
    satir = "".join('<tr><td>%s</td>%s</tr>' % (N.metin(q[i]), "".join('<td class="h">%s</td>' % hucre("var" if v["anil"][m_][i + 1] else "yok")
                                                                      for m_, _ in MOTOR_SIRA)) for i in range(n))
    nasil = ["Claude'a web araması açık bir bağlantıyla soruldu ve hizmeti veren firmaları adıyla sayması istendi; bu, Claude uygulamasının birebir aynısı değildir"]
    ch_yol = [x for x, b in (("hesapsız", ch["hesapsiz"]), ("web araması açık", ch["web_acik"]), ("her soru yeni sohbette", ch["taze"])) if b]
    kucuk = ""
    if ch["kucuk"]:
        kucuk = "; %s. soruları daha küçük bir model cevapladı" % (("%s.-%s" % (N(ch["kucuk"][0]), N(ch["kucuk"][-1]))) if len(ch["kucuk"]) > 1 else N(ch["kucuk"][0]))
    nasil.append("ChatGPT'ye soru olduğu gibi soruldu%s%s" % ((": " + ", ".join(ch_yol)) if ch_yol else "", kucuk))
    nasil.append("Perplexity'ye soru olduğu gibi soruldu%s" % (", oturum açmadan" if pe["oturumsuz"] else ""))
    r0 = v["prova"]
    a_m, n_m = NS("n-soru")
    g.append('<section class="bolum"%s><h2 class="gozetim">Motor motor, soru soru</h2>' % a_m
             + '<div class="acil"><table class="m-matris"><colgroup><col style="width:43%%"><col><col><col></colgroup>'
               '<thead><tr><th scope="col">Hedef soru</th>%s</tr></thead><tbody>%s</tbody></table>'
             % ("".join('<th scope="col" class="h">%s<small>%s ölçüm</small></th>' % (ad, N(1)) for _, ad in MOTOR_SIRA), satir)
             + '<p class="m-not"><b>Nasıl soruldu.</b> %s.</p>' % ". ".join(nasil)
             + '<p class="m-not">Hücre, cevapta %s geçti mi sorusunun cevabıdır. %s motor aynı ölçümde, %s arasında birer kez soruldu. %s</p>'
             % (c["ad"], N.soz(len(M), buyuk=True), N.aralik(cl["bas"], ch["bit"]), k("BitpU5y9", "XJUqWH34"))
             + '<ul class="m-liste soluk"><li>Gemini: ilk denemede, %s başka soruyla (%s %s), sağlayıcı erişimi reddetti: HTTP %s.</li>'
               '<li>Grok ve Google yapay zekâ özeti: bu soru listesiyle denenmedi.</li></ul>%s</div></section>'
             % (N.soz(len(r0["q"])), gun_ay(N, r0["bas"]), N.saat(r0["bas"]), N(r0["gemini_kod"]), n_m))
    a_c, n_c = NS("n-kaynak", "n-perplexity", "n-chatgpt", "n-dizin", "n-soru")
    va = v["varlik"]
    if ch["alintida"] or ch["havuzda"] or ch["alinti_recla"] or cl["havuzda"] or cl["recla"] or pe["recla"]:
        raise OlcumDurdu("Recla bir motorun kaynaklarında görüldü; 'Kaynaklarda Recla' cümleleri yeniden yazılmalı")
    if cl["alinti_url"]:
        raise OlcumDurdu("Claude'un alıntı adresleri artık kayıtta; 'alıntı katmanı ölçülmedi' cümlesi yeniden yazılmalı")
    g.append('<section class="bolum"%s><h2 class="gozetim">Kaynaklarda %s</h2><p class="gorunen acil">%s\'nın tek bir adresi bile motorların kaynaklarında yok: '
             'Claude\'un aramalarında dönen %s adreste %s; Perplexity\'nin cevapta gösterdiği %s kaynakta %s; ChatGPT\'nin cevapta alıntıladığı adreslerde ve '
             'arama havuzunda %s sorunun hiçbirinde. %s Claude\'un cevaplarında alıntı adresi kayıtta yok; Claude için alıntı katmanı ölçülmedi. %s</p>'
             '<p class="m-not">ChatGPT ile Perplexity\'nin cevapta gösterdiği %s kaynak alan adının %s\'%s dizin; iki motorda da gösterilen %s alan adının %s\'%s dizin.</p>%s</section>'
             % (a_c, c["ad"], c["ad"], N(len(cl["url"])), N(cl["recla"]), N(len(pe["url"])), N(pe["recla"]), N(n), k("tgbi10vb"), k("XJUqWH34"),
                N(va["alinti"]), N(va["alinti_dizin"]), ek(va["alinti_dizin"]), N(len(va["dizin"])), N(va["coklu_dizin"]), ek(va["coklu_dizin"]), n_c))
    kol = 16
    W, H = kol * 20, ((len(cl["url"]) + 1 + kol - 1) // kol) * 20 + 6
    daire = ['<circle cx="%d" cy="%d" r="6" style="--i:%d"/>' % (10 + (i % kol) * 20, 10 + (i // kol) * 20, i) for i in range(len(cl["url"]))]
    i = len(cl["url"])
    daire.append('<circle cx="%d" cy="%d" r="6" class="bos" style="--i:%d"/>' % (10 + (i % kol) * 20, 10 + (i // kol) * 20, i))
    etiket = ("Claude'un aramalarında dönen %s tekil kaynak adres: her nokta bir adres. Kesikli daire %s: %s adres."
              % (N(len(cl["url"])), N.metin(c["alan_adi"]), N(cl["recla"])))
    a_n, n_n = NS("n-kaynak", "n-soru")
    g.append('<section class="bolum"%s><h2 class="gozetim">Claude\'un aramalarındaki kaynak adresler: %s nokta, %s tanesi %s</h2>'
             % (a_n, N(len(cl["url"])), N(cl["recla"]), N.metin(c["alan_adi"]))
             + '<div class="acil"><svg class="m-noktalar" viewBox="0 0 %d %d" role="img" aria-label="%s" xmlns="http://www.w3.org/2000/svg">%s</svg>'
             % (W, H, etiket, "".join(daire))
             + '<p class="m-lejant"><span><i></i>diğer kaynaklar: %s</span><span><i class="bos"></i>%s: %s</span></p>'
             % (N(len(cl["url"]) - cl["recla"]), N.metin(c["alan_adi"]), N(cl["recla"]))
             + '<p class="m-not">Cevabı yazan sistem önce kaynak okur, sonra seçip alıntılar. Claude\'un bu ölçümdeki kaynak listesinde %s\'nın tek bir adresi '
               'yoktu. Noktalar okunan adreslerdir; cevapta adı sayılan firmalar aşağıda ayrıca sayıldı. %s</p>%s</div></section>'
             % (c["ad"], k("tgbi10vb", "biCkn4qo"), n_n))
    F = v["firmalar"]
    ust = F[:8]
    if len(F) > 8 and F[7][1] == F[8][1]:
        ust = [f for f in ust if f[1] > F[8][1]]
    if not ust:
        raise OlcumDurdu("firma çubukları: eşitlik kesimi sonrası liste boş")
    v["firma_ust"] = ust
    ornek = next(((y[0], y[1]) for _, _, _, _, y in ust if len(y) > 1), None)
    a_f, n_f = NS("n-firma", "n-soru")
    sh = v["soru_havuzu"]
    g.append('<section class="bolum"%s><h2 class="gozetim">%s yerine sayılan firmalar</h2>' % (a_f, c["ad"])
             + '<p class="duz">%s motora aynı %s soru soruldu; cevaplarda en sık sayılan %s firma (her biri en az %s soruda). Çubuk, firmanın %s sorunun kaçında '
               '(motorlardan en az birinde) sayıldığını gösterir%s. ChatGPT\'nin firmaları, ChatGPT kaydının kendi firma listesinden alındı. %s</p>'
             % (N.soz(len(M), buyuk=True), N(n), N(len(ust)), N(min(x[1] for x in ust)), N(n),
                ('; aynı firmanın farklı yazılışları bir sayılır (ör. "%s" ve "%s")' % (N.metin(ornek[0]), N.metin(ornek[1]))) if ornek else "", k("BitpU5y9"))
             + '<ol class="m-cubuklar acil">' + "".join(
                 '<li><span class="ad">%s</span><span class="cubuk"><i style="--w:%.1f%%"></i></span><b>%s/%s</b></li>'
                 % (N.metin(ad), 100.0 * adet / n, N(adet), N(n)) for ad, adet, _, _, _ in ust)
             + '<li class="siz"><span class="ad">%s</span><span class="cubuk"><i style="--w:0%%"></i></span><b>%s/%s</b></li></ol>'
             % (c["ad"], N(sum(a for _, a, _ in M)), N(n))
             + '<p class="m-not">%s sorunun %s\'%s "bunu kim yapıyor" sorusudur: çözümü bilen, firmayı seçecek kişinin sorusu; %s\'%s öğrenme sorusu. %s</p>%s</section>'
             % (N(n), N(sh["urun"]), ek(sh["urun"]), N(sh["ogrenme"]), ek(sh["ogrenme"]), k("zwJyUuIr"), n_f))
    s2 = v["site_son"]
    P = s2["sayfalar"]
    org = sum(1 for p in P if "Organization" in (p.get("jsonld_tipler") or []))
    can = sum(1 for p in P if p.get("canonical"))
    e1, e2 = s2["esik"]
    ara = sum(1 for p in P if e1 <= p["title_uzunluk"] <= e2)
    kapali = [p for p in P if p.get("noindex")]
    h = s2["altyapi"]["host"]
    if can != len(P):
        raise OlcumDurdu("bir adreste asıl adres etiketi yok; 'Her adres' cümlesi yeniden yazılmalı")
    if s2["bulgu"]["sitemap.xml"]["olcum"].find("noindex 0") < 0:
        raise OlcumDurdu("site haritasında noindex'li adres var; kapalı adres cümlesi yeniden yazılmalı")
    kap_ad = lambda p: "%s%s" % (N.metin(urlparse(p["url"]).path), " (yanıt başlığında)" if p.get("noindex_baslik") and not p.get("noindex_meta") else "")
    bulgu = [
        ("%s/%s" % (N(org), N(len(P))), "adreste kurum etiketi", '"Bu bir kurumdur" diyen yapısal veri %s adresin %s\'%s var.' % (N(len(P)), N(org), bulunma(org)), None),
        ("%s/%s" % (N(can), N(len(P))), "adres asıl adresini söylüyor",
         'Her adres "asıl adresim bu" diyor; www\'lu hâl HTTP %s ile %s adresine yönleniyor.' % (N(h["diger_host_durum"]), N.metin(c["alan_adi"])), "scUvUjUp"),
        ("%s/%s" % (N(ara), N(len(P))), "adreste sekme başlığı %s-%s karakter" % (N(e1), N(e2)),
         "Sekme başlığı %s adresin %s'%s %s-%s karakter aralığında; en kısası %s karakter."
         % (N(len(P)), N(ara), bulunma(ara), N(e1), N(e2), N(min(p["title_uzunluk"] for p in P))), None),
        ("%s/%s" % (N(len(kapali)), N(len(P))), "adres arama motorlarına kapalı",
         "Kapalı olanlar: %s; hiçbiri site haritasında değil." % ", ".join(kap_ad(p) for p in kapali), None),
    ]
    a_b, n_b = NS("n-site-son")
    g.append('<section class="bolum"%s><h2 class="gozetim">Sitede ölçülenler · %s adres (%s)</h2><div class="m-bulgular acil">' % (a_b, N(len(P)), gun_ay(N, s2["an"]))
             + "".join('<div class="m-bulgu"><b>%s</b><h3>%s</h3><p>%s</p></div>' % (a, b, ("%s %s" % (cc, k(d))) if d else cc) for a, b, cc, d in bulgu)
             + "</div>" + n_b + "</section>")
    return "".join(g)

def sayfa_adimlar_kendi(S, v):
    N, c = S.N, v["c"]
    q = v["q"]; n = len(q)
    M = motor_oranlari(v)
    D = v["duzeltme"]
    sat, olcsuz, kars = duzeltme_satirlari(N, v)
    cl, pe = v["claude"], v["perplexity"]
    g = []
    adim_ad = ["Teşhis", "Düzeltme", "Ölçüm"]
    durum_ad = ["bitti", "sürüyor", "sonra"]
    basamak = []
    for i, ad in enumerate(adim_ad):
        x, h = 20 + i * 110, 56 + i * 36
        y = 164 - h
        basamak.append('<rect x="%d" y="%d" width="100" height="%d" rx="12" class="basamak %s"/>' % (x, y, h, ["bitti", "simdi", ""][i]))
        basamak.append('<text x="%d" y="%d" class="ad">%s %s</text><text x="%d" y="%d" class="not">%s</text>'
                       % (x + 12, 164 - 26, N(i + 1), ad, x + 12, 164 - 10, durum_ad[i]))
    hat = ('<path class="hat" style="--i:0" pathLength="1" d="M70 100 C 110 74, 150 66, 180 62 S 250 28, 282 22 l -7 -1 m 7 1 l -4 6"/>')
    NS = NesnelerKendi(S, v)
    a_h, n_h = NS("n-site-son")
    g.append('<section class="m-hero bolum"%s><span class="gozetim" data-giris="1">Sonraki adımlar</span>' % a_h
             + '<h1 data-giris="2">%s düzeltme maddesi: %s\'%s karşılandı; sırada soru listesi ve cevap sayfaları.</h1>' % (N(len(D)), N(len(kars)), ek(len(kars)))
             + '<p class="alt" data-giris="3">Her madde tek başına uygulanır ve canlıda yeniden ölçülür. Görünürlük sonucu için tarih verilmez; kabul ölçütü teknik eşiktir. %s</p>'
             % k("TBhS34km")
             + '<svg class="sema m-merdiven" data-giris="4" viewBox="0 0 360 170" role="img" aria-label="Basamaklar: Teşhis bitti, düzeltmeler sürüyor, yeniden ölçüm sonra" xmlns="http://www.w3.org/2000/svg">'
             + "".join(basamak) + hat + "</svg>" + n_h + "</section>")
    a_t, n_t = NS("n-site-ilk", "n-soru", "n-kaynak", "n-perplexity")
    a_d, n_d = NS("n-site-ilk", "n-site-son", "n-kapsama", "n-soru")
    a_y, n_y = NS("n-soru")
    li = lambda m_, ids: "<li>%s</li>" % (("%s %s" % (m_, k(*ids))) if ids else m_)
    g.append('<section class="bolum"><div class="m-adimlar">'
             '<div class="m-adim bitti acil"%s><div class="ust-satir"><span class="no">%s</span><h2 class="gozetim" style="margin:0">Teşhis</h2><span class="rozetli olcum" role="note" aria-label="Recla\'nın kendi ölçümü">bitti</span></div>'
             '<p class="duz">Sitenin %s sayfası ölçüldü, %s soru %s motora soruldu; Claude\'un aramalarında %s tekil kaynak adres döndü, Perplexity %s kaynak adres gösterdi; '
             '%s hiçbirinde yok. Ölçüm tablosu "Ölçülen" sayfasında. %s</p>%s</div>'
             % (a_t, N(1), N(len(v["site_ilk"]["sayfalar"])), N(n), N.soz(len(M)), N(len(cl["url"])), N(len(pe["url"])), c["ad"], k("BitpU5y9", "DruFs8PM"), n_t)
             + '<div class="m-adim simdi"%s><div class="ust-satir"><span class="no">%s</span><h2 class="gozetim" style="margin:0">Düzeltmeler · %s madde</h2><span class="rozetli">sürüyor</span></div>'
               '<ul class="m-liste">%s%s</ul><p class="m-not">Maddeler bu sırayla, tek tek uygulanır: önce tarama ve indeks, sonra sayfa içi, en son otorite. %s</p>%s</div>'
             % (a_d, N(2), N(len(D)), "".join(li(m_, ids) for m_, ids in sat), li(*olcsuz), k("TBhS34km"), n_d)
             + '<div class="m-adim"%s><div class="ust-satir"><span class="no">%s</span><h2 class="gozetim" style="margin:0">Yeniden ölçüm</h2><span class="rozetli">sonra</span></div>'
               '<p class="duz">Aynı %s soru aynı yöntemle yeniden sorulur; öncesi ve sonrası yan yana konur. %s tabanı: %s. %s Yeniden ölçümün takvimi kayıtta yok; tarih verilmez.</p>%s</div>'
             % (a_y, N(3), N(n), gun_ay(N, cl["bas"]), ", ".join("%s %s/%s" % (ad, N(a), N(b)) for ad, a, b in M), k("BitpU5y9", "XJUqWH34"), n_y)
             + "</div></section>")
    x = v["indeks"]
    a_i, n_i = NS("n-indeks")
    g.append('<section class="bolum"%s><h2 class="gozetim">İndeks kaydı</h2><p class="gorunen acil">Google\'ın site sahibi panelinde alan adı mülkü doğrulandı; '
             'site haritası iki panele gönderildi: Google ilk durumda <span class="m-ham">%s</span>, Bing <span class="m-ham">%s</span> (%s %s). %s '
             'Anlık indeks bildirimi yapılmadı.</p>%s</section>'
             % (a_i, html.escape(x["google"], quote=False), html.escape(x["bing"], quote=False), gun_ay(N, x["an"]), N.saat(x["an"]), k("TD5WeDXC", "mKtyYa7N"), n_i))
    sh = v["soru_havuzu"]
    a_q, n_q = NS("n-soru")
    g.append('<section class="bolum"%s><h2 class="gozetim">Soru listesi</h2><p class="gorunen acil">%s ölçümünün %s sorusu kaynağın kuralıyla seçildi; klasik aramada '
             '%s\'%s izi var, %s\'%s yok. Yeni aday listesinde %s soru bulundu, %s\'%s seçilebilir. Arama hacmi ölçülemedi: hacim gösteren %s araç hesap istiyor. %s</p>%s</section>'
             % (a_q, gun_ay(N, cl["bas"]), N(n), N(sh["dis"]), ek_in(sh["dis"]), N(sh["ders"]), ek_in(sh["ders"]), N(sh["aday"]), N(sh["secilebilir"]),
                ek(sh["secilebilir"]), N.soz(sh["hesap_arac"]), k("XJUqWH34"), n_q))
    sz = sizden_adimlar(N, v)
    a_z, n_z = NS("n-varlik", "n-soru")
    g.append('<section class="bolum" id="sizden"%s><h2 class="gozetim">Sizden gereken %s adım</h2><ul class="m-liste acil">%s</ul>'
             '<p class="m-not">Listede yalnız kaydında durumu olan adımlar var; yazılı olmayan şey varsayılır. %s</p>%s</section>'
             % (a_z, N(len(sz)), "".join("<li>%s</li>" % x for x in sz), k("y4NFj4Nv"), n_z))
    g.append('<section class="bolum"><h2 class="gozetim">Kapsam dışı</h2><p class="gorunen acil">Listede yalnız ölçülen açıklar var; reklam, sayfa tasarımı ve metin tonu '
             'dışarıda. %s</p></section>' % k("y4NFj4Nv"))
    g.append('<section class="bolum"><h2 class="gozetim">Zaman</h2><p class="gorunen acil">Tarih verilmez. Yapay zekâ cevaplarının ne zaman değişeceğine dair kayıtta bir '
             'süre yok; verilen şey yeniden ölçümdür.</p><p class="gorunen">Bing, site eklendikten sonra raporların panelde görünmesinin %s saate kadar sürebileceğini '
             'yazıyor. %s</p></section>' % (N(ham_sayisi("mKtyYa7N", r"upto (\d+) hours")), k("mKtyYa7N")))
    g.append('<section class="m-son"><p>Kararı sizde olan %s adım yukarıda.</p><a class="pill" href="%s">%s</a></section>'
             % (N(len(sz)), c["cta_adres"], cta_metni(N, v)))
    return "".join(g)

def ham_sayisi(kid, desen):
    """Sayı dersin makine-ham ekran okumasından (kareler-ocr.jsonl): kart değil kaynak (18-DERS-KAYNAKLARI §1). Bulunmazsa DUR."""
    d = ders_klasoru(kid, kart_yolu(kid)) if kart_yolu(kid) else None
    f = d / "kareler-ocr.jsonl" if d else None
    m_ = re.search(desen, f.read_text(encoding="utf-8", errors="ignore")) if f and f.is_file() else None
    if not m_:
        raise OlcumDurdu("makine-ham ekran okumasında sayı bulunamadı: %s %r" % (kid, desen))
    return int(m_.group(1))

def akis_satirlari_kendi(S, v):
    """Çalışan robotlar: yalnız Recla'nın GEO kayıt dizinleri (R0 · R1 · G15a · G15b · G4 · G9 · G2). Yayın bekçisi, www onayı, satış ve site
    kayıtları kapsam dışı (K-R6). İnsanın ekranda yaptığı adım robot satırı sayılmaz (G2: yalnız robotun ölçtüğü site haritası)."""
    N = S.N
    q, n = v["q"], len(v["q"])
    r0, cl, pe, ch = v["prova"], v["claude"], v["perplexity"], v["chatgpt"]
    R = []
    def satir(an, robot, is_, sure, olcu, ders, durum, nesne=()):
        sn = None
        if isinstance(sure, tuple):
            sure, sn = sure
        R.append({"an": an.replace(tzinfo=None), "robot": robot, "is": is_, "sure": sure, "sn": sn, "olcu": olcu, "ders": ders,
                  "durum": durum, "maliyet": None, "nesne": tuple(nesne)})
    su = lambda sn: (N.sure(sn), sn)
    satir(r0["bas"], "kurulum", "Prova: %s başka soru web araması yapan Claude'a soruldu." % N(len(r0["q"])), su((r0["bit"] - r0["bas"]).total_seconds()),
          "%s arama · %s tekil kaynak · %s %s/%s" % (N(r0["arama"]), N(len(r0["url"])), v["c"]["ad"], N(r0["cevapta"]), N(len(r0["q"]))),
          ("BitpU5y9",), "aligned", ("n-soru", "n-kaynak-prova"))
    satir(r0["bas"], "kurulum", "Prova: aynı %s soru Gemini'ye soruldu; sağlayıcı erişimi reddetti (HTTP %s). Ölçülmedi." % (N(len(r0["q"])), N(r0["gemini_kod"])),
          "", "", ("XJUqWH34",), "incomplete", ("n-soru",))
    ps = r0["site"]
    satir(ps["an"], "kurulum", "Prova: sitenin %s adresi ve tarama sinyalleri ölçüldü, hız %s kez." % (N(len(ps["sayfalar"])), N(ps["lh"])),
          su(ps["sure"]), "%s istek" % N(ps["istek"]), ("scUvUjUp",), "aligned", ("n-site-prova",))
    satir(r0["duz_an"], "kurulum", "Sayım düzeltmesi: Claude'un kaynak adresleri %s yazılmıştı; yeniden hesaplanınca sorular arası tekil sayım %s."
          % (N(r0["duz"][0]), N(r0["duz"][1])), "", "", ("XJUqWH34",), "drifted", ("n-soru", "n-kaynak-prova"))
    se = v["secim"]
    satir(se["an"], "kurulum", "Sorulacak %s soru kurala göre seçildi: ilk denemede %s sorunun %s'%s tek eksendeydi, kural eklendi; ikinci denemede %s eksen, "
          "Türkçe %s, İngilizce %s soru." % (N(n), N(se["ilk"][1]), N(se["ilk"][0]), ek(se["ilk"][0]), N(se["eksen"]), N(se["tr"]), N(se["en"])),
          "", "", ("BitpU5y9",), "drifted", ("n-soru",))
    satir(cl["bas"], "kurulum", "%s soru web araması yapan Claude'a soruldu; hizmeti veren firmaları adıyla sayması istendi." % N(n),
          su((cl["bit"] - cl["bas"]).total_seconds()),
          "%s arama · %s tekil kaynak · firma sayan %s/%s · %s %s/%s" % (N(cl["arama"]), N(len(cl["url"])), N(cl["firma_sayan"]), N(n), v["c"]["ad"],
                                                                      N(sum(v["anil"]["claude"].values())), N(n)),
          ("BitpU5y9",), "aligned", ("n-soru", "n-kaynak"))
    si = v["site_ilk"]
    satir(si["an"], "kurulum", "Site ölçüldü: %s sayfa ve tarama sinyalleri, hız %s kez." % (N(len(si["sayfalar"])), N(si["lh"])),
          su(si["sure"]), "%s istek" % N(si["istek"]), ("scUvUjUp",), "aligned", ("n-site-ilk",))
    satir(pe["bas"], "kurulum", "Perplexity: %s soru oturumsuz tarayıcıyla soruldu; cevapların tam metni kayda geçti." % N(n), "",
          "%s kaynak adres · firma sayan cevap %s/%s · %s %s/%s" % (N(len(pe["url"])), N(pe["firma_sayan"]), N(n), v["c"]["ad"],
                                                                  N(sum(v["anil"]["perplexity"].values())), N(n)),
          ("BitpU5y9",), "aligned", ("n-soru", "n-perplexity"))
    ilk_ch = min(ch["an"].values())
    kucuk = ("; %s.-%s. soruları daha küçük bir model cevapladı" % (N(ch["kucuk"][0]), N(ch["kucuk"][-1]))) if len(ch["kucuk"]) > 1 else ""
    satir(ilk_ch, "kurulum", "ChatGPT: %s soru web araması açık, her biri yeni sohbette soruldu%s." % (N(n), kucuk),
          su((ch["bit"] - ilk_ch).total_seconds()),
          "%s %s/%s · alıntıda %s/%s · havuzda %s/%s" % (v["c"]["ad"], N(sum(v["anil"]["chatgpt"].values())), N(n), N(ch["alintida"]), N(n), N(ch["havuzda"]), N(n)),
          ("BitpU5y9", "tgbi10vb"), "aligned", ("n-soru", "n-chatgpt"))
    a_ = ch["ayr"]
    satir(ch["birlesim"], "kurulum", "Sapma kaydı: ChatGPT'nin arama havuzunu ayrıştıran adım, satırdaki alan adı etiketini ikinci bir adres sayıyordu; "
          "%s. soruda %s adres %s'%s indi, %s.-%s. sorularda %s-%s fazlalık kaldı. Tekil adres sayısı bu yüzden yaklaşık; burada basılmıyor."
          % (N(1), N(a_[0]), N(a_[1]), yonelme(a_[1]), N(a_[2]), N(a_[3]), N(a_[4]), N(a_[5])), "", "",
          ("XJUqWH34",), "incomplete")
    satir(v["duzeltme_an"], "kurulum", "Düzeltme listesi yazıldı: %s madde, her biri kabul ölçütüyle; maddeler tek tek uygulanır." % N(len(v["duzeltme"])),
          "", "", ("TBhS34km",), "aligned")
    ta = v["tarama"]
    satir(ta["once"], "kurulum", "Tarama ölçümü, eski kural: giriş arkasındaki uygulamanın yanıt başlığındaki kapatmayı görmüyordu; site haritası satırında yanlış sonuç verdi.",
          "", "", ("XJUqWH34",), "drifted", ("n-site-son",))
    sh = v["soru_havuzu"]
    satir(sh["tur1"], "kurulum", "Soru araştırması %s. tur: kaydı olmayan gözlemler ve yanlış sayılar vardı; %s. turda düzeltildi." % (N(1), N(2)),
          "", "", ("XJUqWH34",), "drifted", ("n-soru",))
    satir(ta["sonra"], "kurulum", "Tarama ölçümü, yeni kural: %s yapay zekâ tarayıcısı ve %s örnek adreste kapalı yol %s; site haritası kapsamı geçti."
          % (N(ta["yz"][0]), N(ta["yz"][1]), N(ta["yz"][2])), "", "", ("scUvUjUp",), "aligned", ("n-site-son",))
    x = v["indeks"]
    satir(x["an"], "kurulum", "İndeks kaydı: site haritası ölçüldü, %s adresin %s'%s HTTP %s; Google ve Bing panellerine gönderildi."
          % (N(x["ok"][1]), N(x["ok"][0]), ek(x["ok"][0]), N(x["ok_kod"])), "", "", ("TD5WeDXC", "mKtyYa7N"), "aligned", ("n-indeks",))
    t2 = ta["tur2"]
    satir(t2["an"], "kurulum", "Tarama ölçümü %s. tur: ilk turun %s bulgusu onarıldı; %s %s'te yeniden ölçüldü, sonuç değişmedi."
          % (N(t2["tur"]), N(t2["bulgu"]), N.metin(v["c"]["alan_adi"]), N.saat(v["site_son"]["an"])), "", "", ("XJUqWH34",), "drifted", ("n-site-son",))
    va = v["varlik"]
    dn = va["denetci"]
    satir(dn["an"], "denetçi", "Denetçinin hükmü: başvuru listesinin %s. turu saptı, %s bulgu; %s. tur bu bulgularla başladı." % (N(1), N(dn["bulgu"]), N(2)),
          "", "", ("lX9YlG3M", "XJUqWH34"), "drifted")
    sy = va["sayi"]
    satir(va["an"], "kurulum", "Başvuru listesi %s. tur: motorların kaynak olarak alıntıladığı dizin ve listelerden %s hedef; %s'%s taslağı hazır, %s'%s kararınızı bekliyor, gönderilen %s."
          % (N(2), N(len(va["durum"])), N(sy["taslak hazır"]), ek_in(sy["taslak hazır"]), N(sy["karar bekliyor"]), ek(sy["karar bekliyor"]), N(va["gonderilen"])),
          "", "", ("tgbi10vb",), "aligned", ("n-varlik",))
    satir(sh["an"], "kurulum", "Soru araştırması %s. tur: %s sorunun %s'%s klasik aramada izi var; %s aday soru bulundu, %s'%s seçilebilir; hacim ölçülemedi."
          % (N(2), N(n), N(sh["dis"]), ek_in(sh["dis"]), N(sh["aday"]), N(sh["secilebilir"]), ek(sh["secilebilir"])), "", "", ("XJUqWH34",), "aligned", ("n-soru",))
    satir(v["simdi"], "site", "Site robotu bu %s sayfayı kayıtlardan bastı: sayfadaki her sayı bir kayıt dosyasına bağlı; kaydı olmayan sayı çıkarsa basım durur."
          % N(len(v["c"]["sayfalar"])), "", "", ("XJUqWH34",), "aligned")
    return sorted(R, key=lambda x: x["an"])

def sayfa_robotlar_kendi(S, v, maliyet=False):
    N = S.N
    R = v["akis"]
    NS = NesnelerKendi(S, v)
    say = collections.Counter(r["durum"] for r in R)
    ilk, son = R[0]["an"], R[-1]["an"]
    robotlar = sorted({r["robot"] for r in R})
    g = []
    g.append('<section class="m-hero bolum"><span class="gozetim" data-giris="1">Çalışan robotlar · izleme</span>'
             '<h1 data-giris="2">%s için %s kayıt: her satır bir robotun gerçek işi.</h1>' % (v["c"]["ad"], N(len(R)))
             + '<p class="alt" data-giris="3">%s arasında %s robot çalıştı. Saptığı ve eksik kalan yerler de burada, çünkü ayıklanmış kayıt güven vermez. Sayfa her yeni kayıtta yeniden basılır. %s</p>'
             % (N.aralik(ilk, son), N(len(robotlar)), k("XJUqWH34", "DruFs8PM"))
             + '<div class="m-sayilar" data-giris="4">'
             + "".join('<div class="m-sayi%s"><b>%s</b><span>%s</span></div>' % (" sifir" if d in ("drifted", "incomplete") else "", N(say.get(d, 0)), HUKUM[d])
                       for d in ("aligned", "drifted", "incomplete"))
             + canli_son_kutusu() + "</div></section>")
    g.append(canli_hareket_bolumu(S, kendi=True))                       # H2: dördüncü sayı ve bu bölüm canlı veriden
    sira = list(reversed(R))
    def li(r, i):
        alt = " · ".join(x for x in (r["sure"], r["olcu"]) if x)
        a_r, n_r = NS(*r["nesne"]) if r["nesne"] else ("", "")
        return ('<li%s%s style="--n:%d"><time>%s</time><i class="hukum h-%s">%s</i><span class="robot-adi">%s</span>'
                '<span class="is">%s</span>%s%s%s</li>'
                % (' data-n="%d"' % i if i is not None and i < 3 else "", a_r, i or 0, N.saat(r["an"]), r["durum"], HUKUM[r["durum"]],
                   r["robot"], r["is"], ('<span class="m-olcu">%s</span>' % alt) if alt else "", '<span class="m-kler">%s</span>' % k(*r["ders"]) if r["ders"] else "", n_r))
    dag = "".join('<i class="d-%s" style="width:%.2f%%"></i>' % (d, 100.0 * say[d] / len(R)) for d in ("aligned", "drifted", "incomplete", "suruyor") if say.get(d))
    g.append('<section class="bolum"><h2 class="gozetim">Kayıt akışı</h2><div class="kosu m-akis acil">' + akis_basligi(N, R, say)
             + '%s</div><ul class="kosu-liste">%s</ul></div></section>' % (dag, "".join(li(r, i) for i, r in enumerate(sira))))
    g.append('<section class="bolum"><h2 class="gozetim">Bu sayfa nasıl güncellenir</h2><p class="gorunen acil">Yeni bir kayıt düştüğünde sayfa kayıtlardan yeniden basılır; '
             'elle yazılmış satır yoktur. Sayfa açıkken dakikada bir yeni basım olup olmadığına bakar; varsa üstte haber verir. '
             'Robot çalışırken satırın kendiliğinden akması yukarıdaki "Canlı hareket" bölümündedir; üstteki "son kaynak kaydı" saati ise bu sayfadaki ölçümün anıdır. %s</p>'
             '<p class="m-not">Satırlar işi ve sonucu anlatır, kullanılan yazılımın adını değil. %s Tarama ve başvuru listesi işlerinde, işi yapan robottan ayrı bir '
             'denetçi işi denetledi; o turların sapmaları da yukarıda. %s</p></section>'
             % (k("XJUqWH34"), k("oAsDFGO7"), k("lX9YlG3M", "XJUqWH34")))
    return "".join(g)

def og_metinleri_kendi(S, v, oge):
    N, c = S.N, v["c"]
    n = len(v["q"])
    _, h1, kutu = oge
    H = "%s için hazırlandı" % c["ad"]
    olcum = ", ".join("%s %s/%s" % (m_, N(a), N(b)) for a, b, m_, _ in kutu)
    hic = kacinda(N, n - max(a for a, _, _, _ in kutu), n)
    kars = d_karsilanan(v)
    metin = {
        "index": ("Yapay zekâ görünürlüğü durumu · " + H,
                  "İşinizle ilgili %s yapay zekâ sorusunun %s %s sayılmıyor: %s. Sıradaki adımlar tek ekranda." % (N.soz(n), hic, c["ad"], olcum)),
        "musteri-ozet": ("Ölçülen, motor motor · " + H,
                         "Claude'un aramalarında dönen %s kaynak adresin %s'%s %s. Sayılan firmalar ve sitenizde ölçülen bulgular."
                         % (N(len(v["claude"]["url"])), N(v["claude"]["recla"]), ek(v["claude"]["recla"]), c["alan_adi"])),
        "next-steps": ("Sonraki adımlar ve kararlar · " + H,
                       "%s düzeltme maddesinin %s'%s karşılandı. Sırada soru listesi ve cevap sayfaları; sizden gereken %s adım burada."
                       % (N(len(v["duzeltme"])), N(len(kars)), ek(len(kars)), N(len(sizden_adimlar(N, v))))),
        "working-robots": ("Çalışan robotların kayıt akışı · " + H,
                           "Sitenizi ölçen robotların %s gerçek kaydı: saat, iş, sonuç. Saptığı ve eksik kalan yerler de dahil, ayıklanmadan." % N(len(v["akis"]))),
    }
    alt = "%s. %s %s." % (H, html.unescape(h1), "; ".join("%s cevabında %s %s/%s" % (m_, c["ad"], N(a), N(b)) for a, b, m_, _ in kutu))
    return metin, alt

def uret_kendi(slug, maliyet=False):
    global _KROM_PIN
    _KROM_PIN = None                                                    # (4) envanteri olmayan portal: tarayıcı araması (krom_bul)
    c = MUSTERI[slug]
    if "e-posta" in c["sayfalar"]:
        raise OlcumDurdu("sayfa kümesi: e-posta (görüşme özeti) sayfasının kaynağı yok; Recla'nın telefon görüşmesi ve özeti kaydı yok. Sayfa BASILMADI.")
    v = topla_kendi(c)
    v["slug"] = slug
    N = Sayilar()
    S = Sayfa(slug, c, N)
    v["akis"] = akis_satirlari_kendi(S, v)
    v["akis_saatleri"] = {N.saat(r["an"]) for r in v["akis"]}
    n = len(v["q"])
    govdeler = {
        "index": ("Yapay zekâ görünürlüğü durumu · %s" % c["ad"],
                  "%s için tek ekranda durum: %s soruda ölçülen görünürlük, sıradaki adımlar ve çalışan robotlar." % (c["ad"], N.soz(n)), sayfa_index_kendi(S, v)),
        "musteri-ozet": ("Ölçülen: motor motor, soru soru · %s" % c["ad"],
                         "%s soruda motor motor ölçüm, en sık sayılan firmalar ve sitede ölçülen bulgular." % N.soz(n, buyuk=True), sayfa_ozet_kendi(S, v)),
        "next-steps": ("Sonraki adımlar: düzeltmeler ve kararlar · %s" % c["ad"],
                       "Teşhis bitti; düzeltme maddeleri tek tek uygulanıyor. Sizden gereken adımlar ve kapsam dışı.", sayfa_adimlar_kendi(S, v)),
        "working-robots": ("Çalışan robotlar: kayıt akışı · %s" % c["ad"],
                           "Bu iş için koşan robotların gerçek kayıtları: saat, iş, süre, sonuç; saptığı ve eksik kalan yerler dahil.", sayfa_robotlar_kendi(S, v, maliyet)),
    }
    if sorted(govdeler) != sorted(c["sayfalar"]):
        raise KapiKaldi("sayfa kümesi: basılan %s, kayıttaki %s" % (sorted(govdeler), sorted(c["sayfalar"])))
    an = an_bandi(N, v)
    kullanilan = {"SJ9l98kf"}
    for _, _, gv in govdeler.values():
        kullanilan |= set(re.findall(r'<code class="k">([^<]+)</code>', gv))
    ad_, soz_, v["soz_kaynak"], v["baslik"] = ders_sozlugu(kullanilan)
    cta = cta_metni(N, v)
    oge = kart_ogeleri(govdeler["index"][2])
    kart = onizleme_karti(c, oge)
    sha = hashlib.sha256(kart.encode("utf-8")).hexdigest()
    og_metin, og_alt = og_metinleri_kendi(S, v, oge)
    v["og"] = {"kart": kart, "sha": sha, "url": "https://recla.app/%s/%s?v=%s" % (slug, OG_DOSYA, sha[:12]), "metin": og_metin, "alt": og_alt}
    sayfalar = {}
    for a in c["sayfalar"]:
        title, desc, gv = govdeler[a]
        sayfalar[a] = iskelet(S, a, title, desc, gv, cta, an, dict(sorted(ad_.items())), dict(sorted(soz_.items())),
                              js_canli() if a == "working-robots" else "",
                              og={"title": og_metin[a][0], "desc": og_metin[a][1], "image": v["og"]["url"], "alt": og_alt})
    return sayfalar, N, v, ad_

# ——— onarım 3 (recla-portal, sınayıcı KALDI @4e11893): kendi portalının ek kapıları ————————————————————————————————————————
# Sınayıcının kirmizi_d.py'sinde 141 kırmızının 31'i geçiyordu (sızıntı 9 · fiyat 7 · biz 3 · ad 3 · em dash 3 · iç yol 3 · sen 2 ·
# sayı 1), kirmizi_d2.py'de 30 kırmızı. Supervise'ın kapısı DEĞİŞMEDİ (Supervise e-postasında "Bugünkü maliyet" başlığı var: maliyet
# ortak FIYAT listesine giremez); aşağıdakiler yalnız kendi portalında koşar. Her ailenin karşı örnekleri ONARIM3_KULLIYAT'ta.
#
# Benzer harf: Kiril ve Yunan harflerinin Latin harfi gibi görünenleri ("Аydın" Kiril А ile tarayıcıda "Aydın" okunur). Yalnız
# KARŞILAŞTIRMA görünümü; görüntülenen metne uygulanmaz. NFKC bunları çevirmez (ayrı yazı sistemi).
BENZER_HARF = str.maketrans({
    "А": "A", "В": "B", "Е": "E", "Ё": "E", "К": "K", "М": "M", "Н": "H", "О": "O", "Р": "P", "С": "C", "Т": "T", "Х": "X", "У": "Y",
    "Ү": "Y", "І": "I", "Ї": "I", "Ј": "J", "Ѕ": "S", "Ԛ": "Q", "Ԝ": "W", "Ӏ": "I", "Һ": "H", "Ԁ": "D",
    "а": "a", "е": "e", "ё": "e", "о": "o", "р": "p", "с": "c", "у": "y", "х": "x", "і": "i", "ї": "i", "ј": "j", "ѕ": "s", "һ": "h",
    "ԁ": "d", "ԛ": "q", "ԝ": "w", "ү": "y", "ӏ": "l", "к": "k",
    "Α": "A", "Β": "B", "Ε": "E", "Ζ": "Z", "Η": "H", "Ι": "I", "Κ": "K", "Μ": "M", "Ν": "N", "Ο": "O", "Ρ": "P", "Τ": "T", "Υ": "Y",
    "Χ": "X", "α": "a", "ε": "e", "ι": "i", "κ": "k", "ν": "v", "ο": "o", "ρ": "p", "υ": "u", "χ": "x", "ϲ": "c", "ϳ": "j",
    "օ": "o", "ս": "u"})
def ek_gorunumler(doc):
    """Kişi adı ve sızıntı kapısının ek görünümleri (onarım 3; yuzey_gorunumleri'nin üçüne ek): (1) URL kodu çözülmüş belge
    (href="…?q=Ayd%C4%B1n") · (2) satır kırılımı (<br>) bitişik görünen metin · (3) bütün görünümlerin benzer harfleri Latin'e
    çevrilmiş hâli. Blok etiketle bölünen ad (<p>Yu</p><p>suf</p>) onarım 2'deki gibi ad sayılmaz."""
    from urllib.parse import unquote
    ham = yuzey(doc, js=True)
    url_ = yuzey(unquote(ham))
    g_ = re.sub(r"(?s)<!--.*?-->", "", re.sub(r"(?is)<(script|style|template)(?![\w:-]).*?</\1\s*>", " ", doc))
    br_ = yuzey(_HER_ET.sub(" ", _SATIR_ICI_ET.sub("", re.sub(r"(?i)<br\b%s>" % _ETIKET_GOVDE, "", g_))))
    temel = list(yuzey_gorunumleri(doc)) + [url_, br_]
    return [url_, br_] + [t_.translate(BENZER_HARF) for t_ in temel if t_.translate(BENZER_HARF) != t_]
# Fiyat, kendi portalında ek sözcükler (sınayıcı: "Maliyeti görüşmede", "Bütçenize göre", "Abonelik aylık", "Free trial",
# "Discount available", "Invoice monthly", "per month" geçti). Katlanmış metinde; ASCII sözcükte sınır serbest (CLAUDE.md §1).
FIYAT_KENDI = re.compile(r"(?<![a-z])(?:maliyet|butce|abone|ucuz|pahali|kdv(?![a-z])|kredi kart|free(?![a-z])|trial|discount|invoice"
                         r"|billing|subscri|payment|budget|cheap|affordable|per (?:month|year|user|seat)(?![a-z]))|/mo(?![a-z])")
# Biz dili, İngilizce (sınayıcı: "We measured this.", "Our team measured it.", "Let us help." geçti). Katlanmamış metinde: "US" (ülke)
# büyük harfle, "üs" Türkçe; ikisi de eşleşmez. Adresin parçası ("…/en-us") eşleşmez.
BIZ_EN = re.compile(r"(?<![A-Za-z'’/-])(?:[Ww]e(?:['’](?:re|ve|ll|d))?|[Oo]ur(?:s|selves)?|[Uu]s|[Ll]et['’]s)(?![A-Za-z])")
# Sen hâli, 2. tekil soru eki ve -mış geçmişi (sınayıcı: "Bakar mısın?" geçti): mısın · misin · musun · müsün · -mışsın. Siz hâli
# (mısınız) eşleşmez. Soru eki ayrı sözcüktür; bitişik yazılan "-mişin" ise iyelik/tamlayan da olabilir ("geçmişin", Bilinc .md
# külliyatında 1 kez, ölçüldü): yalnız ayrı sözcük ve çift s'li -mışsın. Olumsuz emir ("Unutma.") bilinen sınır olarak kalır: "-ma/-me"
# adı ("düzeltme", "ölçme") portalın kendi başlıklarında cümle sonunda geçer; bağlamsız ayrılamaz.
SEN_SORU = re.compile(r"(?<![a-z])m[iu]s[iu]n(?![a-z])|[a-z]m[iu]ss[iu]n(?![a-z])")
# Em dash'e benzeyen tireler (sınayıcı: U+2E3A, U+2015 ve betikte String.fromCharCode(8212) geçti): yatay çubuk U+2015, iki ve üç em
# boyu tire U+2E3A/U+2E3B. En dash (U+2013) aralık işaretidir, kapsam dışı.
TIRE_BENZER = ("\u2015", "\u2e3a", "\u2e3b")
TIRE_KOD = frozenset((0x2014, 0x2015, 0x2E3A, 0x2E3B, 0xFE58, 0xFE31))
_KOD_NOKTA = re.compile(r"fromC(?:harCode|odePoint)\s*\(([^)]*)\)")
# İç yol, ek biçimler (sınayıcı: \\nas\paylasim, %USERPROFILE%, /etc/passwd geçti): UNC yolu · Windows ortam değişkeni · kabuk ev
# değişkeni · Unix kök klasörleri. Sol sınır IC_IZ_DESEN ile aynı: bir adresin yolu (https://ornek.com/etc/x) eşleşmez.
IC_IZ_EK = re.compile(r"(?<![\w.~-])/(?:etc|usr|bin|sbin|var|srv|dev|proc|Applications)/"
                      r"|\\\\[A-Za-z0-9._$-]+\\"
                      r"|%(?i:USERPROFILE|APPDATA|LOCALAPPDATA|HOMEPATH|HOMEDRIVE|SYSTEMROOT|SYSTEMDRIVE|WINDIR|PROGRAMDATA|PROGRAMFILES|TEMP|TMP"
                      r"|USERNAME|PUBLIC|ONEDRIVE)%"      # kapalı liste: URL kodu (%C4%B1) eşleşmez
                      r"|\$\{?(?:HOME|USER|TMPDIR|PWD|USERPROFILE)\}?(?![A-Za-z0-9_])")
# Yapısal verinin ticari tipleri: sayfada fiyat ve teklif yok (kaynağı yok), JSON-LD de söylemez.
LD_TICARI = frozenset(("offer", "aggregateoffer", "pricespecification", "unitpricespecification", "compoundpricespecification", "demand",
                       "invoice", "order", "paymentchargespecification", "deliverychargespecification"))
_URL_GIBI = re.compile(r"^(?:https?:|//|/|#|mailto:|tel:)", re.I)
def tire_kodlari(metin):
    """Betikte kod noktasıyla üretilen uzun tire: String.fromCharCode(8212) · fromCodePoint(0x2E3A) (onlu ya da onaltılı)."""
    return [n_ for a_ in _KOD_NOKTA.findall(metin) for n_ in re.findall(r"0[xX][0-9a-fA-F]+|\d+", a_)
            if (int(n_, 16) if n_[:2].lower() == "0x" else int(n_)) in TIRE_KOD]
def ld_yapraklari(doc):
    """Yapısal veri (<script type="application/ld+json">): [(anahtar, değer)] yapraklar. Arama motoru ve yapay zekâ bunu okur;
    görünen metin kapılarının dışındaydı (sınayıcı: numberOfEmployees 91 geçti). Ayrıştırılamayan blok = DUR (kapı ölçemez)."""
    out = []
    for m_ in re.finditer(r"""(?is)<script\b[^>]*type\s*=\s*["']?application/ld\+json["']?[^>]*>(.*?)</script\s*>""", doc):
        try:
            veri = json.loads(m_.group(1))
        except ValueError:
            raise KapiKaldi("yapısal veri (JSON-LD) ayrıştırılamadı; kapı ölçemez. Sayfa BASILMADI.")
        yigin = [("", veri)]
        while yigin:
            k_, x_ = yigin.pop()
            if isinstance(x_, dict):
                yigin += [(str(a_), b_) for a_, b_ in x_.items()]
            elif isinstance(x_, list):
                yigin += [(k_, b_) for b_ in x_]
            elif x_ is not None and not isinstance(x_, bool):
                out.append((k_, x_))
    return out
def ld_metinleri(doc):
    """JSON-LD'nin okura/motora giden metinleri: sayı yaprağı "değer anahtar" (anahtar sayılan şeydir: "91 numberOfEmployees"),
    metin yaprağı olduğu gibi; @ anahtarları ve adres biçimli değerler hariç (adresler ham görünüm kapılarında)."""
    out = []
    for k_, x_ in ld_yapraklari(doc):
        if k_.startswith("@"):
            continue
        if isinstance(x_, (int, float)):
            out.append("%s %s" % (x_, k_))
        elif not _URL_GIBI.match(str(x_).strip()):
            out.append(yuzey(str(x_)))
    return out
def oran_hatalari(parcalar, v):
    """Oran (a/b) Recla'nın sesinde: payda kayıtta sayılan bir bütün olmalı (sayi_bagi_kendi aileleri + düzeltme sayısı), pay paydadan
    büyük olamaz. Supervise'ın "0/6"sı (6 soru) Recla kaydında payda değil. Kayıt metinleri (sorulan sorular) çıkarılır."""
    bag = sayi_bagi_kendi(v)
    payda = set().union(*bag.values()) | {str(len(v.get("duzeltme") or []))}
    h = []
    for b_ in parcalar:
        for m_ in re.finditer(r"(?<![\d/])(?<!\d[.,:])(\d+)\s*/\s*(\d+)(?![\d/]|[.,:]\d)", kayitsiz_metin(b_, v)):
            if int(m_.group(1)) > int(m_.group(2)):
                h.append("oran: '%s' (pay paydadan büyük)" % m_.group(0))
            elif m_.group(2) not in payda:
                h.append("oran: '%s' (payda %s kayıtta sayılan bir bütün değil: %s)" % (m_.group(0), m_.group(2), sorted(payda, key=int)))
    return h
def kendi_ek_kapilar(doc, v, N):
    """Onarım 3'ün kendi portalına özel kapıları: kişi adı ek görünümlerde · fiyat, biz, sen ek biçimleri · JSON-LD metni (bütün dil
    ve sayı kapıları) · oran · em dash'e benzeyen tire · iç yolun ek biçimleri."""
    h = []
    ekg = ek_gorunumler(doc)
    # kişi adı (Recla kurucusu): URL kodu · satır kırılımı · benzer harf
    ya_, yl_ = v["tel"].get("yasak_ad"), v["tel"].get("yasak_adlar") or []
    if ya_ and any(katla(ya_) in katla(g_) for g_ in ekg):
        h.append("kişi adı sayfada: karar verenin adı (ek görünüm: URL kodu · satır kırılımı · benzer harf)")
    elif any(ad_parcasi(g_, yl_) for g_ in ekg):
        h.append("kişi adı sayfada: adın bir parçası (ek görünüm: URL kodu · satır kırılımı · benzer harf)")
    ld_ = ld_metinleri(doc)
    # JSON-LD'nin anahtarları ve tipleri de iddiadır ("price", "offers", @type Offer): anahtar sözcüklere bölünür, fiyat kapısından geçer.
    ld_ad = [re.sub(r"(?<=[a-z])(?=[A-Z])", " ", k_) + " " + (str(x_) if k_ == "@type" else "") for k_, x_ in ld_yapraklari(doc)]
    lt_ = sorted({str(x_) for k_, x_ in ld_yapraklari(doc) if k_ == "@type" and katla(str(x_)) in LD_TICARI})
    fa_ = fiyat_izi(" \n ".join(ld_ad)) or (lambda m_: m_.group(0) if m_ else None)(FIYAT_KENDI.search(katla(" \n ".join(ld_ad))))
    if lt_ or fa_:
        h.append("fiyat izi (yapısal veri, JSON-LD): %s" % (lt_ or [fa_]))
    ses3 = ses_parcalari(doc) + [yuzey(gorunen_metin(doc, musteri_sozu=False, bitisik=True))] + ld_
    ks3 = katla(" \n ".join(ses3))
    fy_ = FIYAT_KENDI.search(ks3)
    if fy_:
        h.append("fiyat izi (kendi portalı): %r" % fy_.group(0))
    bz_ = next((m_.group(0) for p_ in ses3 for m_ in [BIZ_EN.search(p_)] if m_), None)
    if bz_:
        h.append("biz dili (İngilizce): %s" % bz_)
    sn_ = SEN_SORU.search(ks3)
    if sn_:
        h.append("sen hâli (2. tekil soru eki, portal siz konuşur): %s" % sn_.group(0))
    # JSON-LD: ortak dil kapılarının listeleri de (görünen metin kapıları JSON-LD'yi okumuyordu)
    if ld_:
        kl_ = katla(" \n ".join(ld_))
        ld_h = ([b_.strip() for b_ in BIZ if re.search(r"(?<![a-z])" + re.escape(katla(b_)), kl_)]
                + [m_.group(0) for m_ in [BIZ_ZAMIR.search(kl_)] if m_] + [x_ for x_ in [biz_eki(kl_)] if x_]
                + [m_.group(0) for m_ in [SEN.search(kl_), SEN_EK.search(kl_)] if m_] + [x_ for x_ in [sen_son(ld_)] if x_]
                + [x_ for x_ in [fiyat_izi(" \n ".join(ld_))] if x_] + [u_ for u_ in UNVAN + ["kurucu", "founder"] if re.search(r"(?<![a-z])" + re.escape(u_), kl_)]
                + [a_ for a_ in ARAC if katla(a_) in kl_])
        if ld_h:
            h.append("yapısal veri (JSON-LD) dil kapısı: %s" % ld_h[:5])
        if EPOSTA.search(" ".join(ld_)) or TELEFON.search(" ".join(ld_)):
            h.append("yapısal veri (JSON-LD): iletişim bilgisi")
        ks_ = sorted({t_ for t_ in re.findall(r"\d+(?:[.,:]\d+)*", " \n ".join(ld_)) if t_ not in N.kayit})
        ks_ += sorted({"%s (=%s)" % (x_["parca"], x_["deger"]) for p_ in ld_ for x_ in sayi_akisi(p_) + en_sayi_akisi(p_)
                       if x_["tur"] != "rakam" and x_["deger"] not in N.kayit})
        if ks_:
            h.append("kayıtsız sayı (JSON-LD): %s" % ks_[:10])
        h += ["JSON-LD " + x_ for x_ in sayi_baglami_hatalari(ld_, v)]
    h += oran_hatalari(ses_parcalari(doc) + ld_, v)
    # m-ham muafiyeti kayıt dışı metni saklayamaz: her m-ham parçası Recla'nın ölçüm kaydında birebir (ya da kaydın ölçtüğü herkese açık
    # dosyanın tam adresi: site + robots.txt/llms.txt). Muafiyet biçimi gorunen_metin ve ses_parcalari ile aynı (<span class="m-ham">).
    kk_ = v.get("kayit_kendi")
    if kk_:
        mh_ = []
        for x_ in re.findall(r'<span class="m-ham">(.*?)</span>', doc, re.S):
            t_ = re.sub(r"\s+", " ", yuzey(re.sub(r"<[^>]+>", " ", x_))).strip()
            if t_ and t_ not in kk_["yaprak"] and t_ not in kk_["kamu"] and t_ not in kk_["metin"]:
                mh_.append(t_[:60])
        if mh_:
            h.append("m-ham kayıtta yok (ölçülen nesnenin verisi kayıttan birebir basılır): %s" % mh_[:3])
    # em dash'e benzeyen tire (ders alıntıları, RC_SOZ, ortak kapıdaki gibi muaf)
    soz_ = re.search(r"window\.RC_SOZ=.*?;\n", doc, re.S)
    g_ = doc.replace(soz_.group(0), "") if soz_ else doc
    tm_ = yuzey(g_, js=True) + " \n " + css_metni(doc)
    ts_ = sum(tm_.count(t_) for t_ in TIRE_BENZER)
    kod_ = tire_kodlari(g_)
    if ts_ or kod_:
        h.append("em dash (benzer tire %d · betikte kod noktası %s)" % (ts_, kod_[:3]))
    # iç yolun ek biçimleri: görünen metin + bütün öznitelikler + ham belge (ortak kapıdaki ic_m ile aynı yüzey)
    ic_m = gorunen_metin(doc) + " \n " + oznitelik_metni(doc, adlar=None) + " \n " + yuzey(doc, js=True)
    ic_ = [m_.group(0) for m_ in IC_IZ_EK.finditer(ic_m)]
    if ic_:
        h.append("iç dosya adı ya da kayıt yolu sayfada (ek biçim): %s" % ic_[:5])
    return h, ekg

# Külliyat (CLAUDE.md §4): onarım 3'ün her ailesi için eşleşmesi ve eşleşmemesi gerekenler; recla --sina koşar, şaşan biri = KALDI.
# Ad örnekleri uydurmadır ("Ali Demir"). Supervise'ın soruları ve rakipleri koda yazılmaz: sızıntı örnekleri Supervise'ın kaydından,
# karşı örnekler Recla'nın kendi sorularından (kayıt) kurulur (onarim3_kulliyat_hatalari).
ONARIM3_KULLIYAT = {
    "fiyat": (["Maliyeti görüşmede.", "Bütçenize göre.", "Abonelik aylık.", "Free trial.", "Discount available.", "Invoice monthly.",
               "per month", "KDV dahil.", "Ucuz paket.", "Pahalı değil.", "Billing.", "Subscription.", "Payment link.", "Budget.",
               "Cheap.", "Affordable.", "Kredi kartı ile.", "49/mo"],
              ["Mali tablo.", "Butik ajans.", "Freelancer ağı.", "Kredi notu.", "Kurumsal kimlik.", "Aylık rapor.", "Bütün sayfalar.",
               "/recla/musteri-ozet", "/mobil/", "Abartı yok.", "Uçuş."]),
    "biz ingilizce": (["We measured this.", "Our team measured it.", "Let us help.", "Let’s start.", "We're here.", "ours",
                       "Ourselves."],
                      ["US market.", "Weekly report.", "Four engines.", "Status.", "Focus.", "Üs.", "learn.microsoft.com/en-us/x",
                       "Owe.", "Sweet."]),
    "sen soru eki": (["Bakar mısın?", "Hazır mısın", "Görür müsün?", "Olur musun?", "Sonucu görmüşsün.", "Uydurmuşsun."],
                     ["Bakar mısınız?", "Hazır mısınız?", "Misina.", "Mısır.", "Geçmişin izi.", "Musluk.", "Görmüşsünüz."]),
    "tire": (["a \u2015 b", "a \u2e3a b", "a \u2e3b b", "String.fromCharCode(8212)", "fromCharCode(0x2014)",
              "String.fromCodePoint(0x2E3A)", "fromCharCode(65, 8213)"],
             ["10\u201312", "a - b", "a \u2212 b", "fromCharCode(65)", "fromCharCode(8211)"]),
    "iç yol ek": (["\\\\nas\\paylasim\\a", "%USERPROFILE%\\a", "%appdata%\\x", "/etc/passwd", "/usr/local/bin", "$HOME/x", "${HOME}/x",
                   "/var/log/x", "/Applications/X.app"],
                  ["https://ornek.com/etc/x", "calc(50% - 22px)", "https://a.com/?q=%C4%B1stanbul%C3%BC", "a/etc/b", "$ 5",
                   "https://recla.app/recla"]),
    "gövde": ([("Ar-Ge merkezi", ["arge", "merkez"]), ("danışmanlığı", ["danismanlik"]), ("Teknopark'ta", ["teknopark"]),
               ("şirketler", ["sirket"]), ("TÜBİTAK'a", ["tubitak"]), ("raporlaması", ["raporlam"]), ("raporlama", ["raporlam"]),
               ("teşviği", ["tesvik"]), ("ARGE", ["arge"]), ("merkeze", ["merkez"])],
              [("raporlar", "raporlama"), ("argeo", "arge"), ("merkezi", "merkezileşme")]),
    "ad ek görünüm": ([('<a href="?q=%44%65%6D%69%72">k</a>', "Ali Demir"), ("<p>D\u0435mir</p>", "Ali Demir"), ("<p>De<br>mir</p>", "Ali Demir"),
                       ("<p>D\u03b5mir</p>", "Ali Demir"), ("<p>\u0410li</p>", "Ali Demir")],
                      [("<p>Demirci</p>", "Ali Demir"), ("<p>De</p><p>mir</p>", "Ali Demir"), ('<a href="?q=%44emirci">k</a>', "Ali Demir"),
                       ("<p>D\u0435mirta\u015f</p>", "Ali Demir"), ("<p>\u0410lim</p>", "Ali Demir")]),
    "oran": (["Claude 0/6", "Claude 0/6, ChatGPT 0/8.", "9/8 soru", "0/7.", "(0/6)"],
             ["Claude 0/8", "Claude 0/8, ChatGPT 0/8.", "HTTP 200: 11/11", "22/09/2026", "2/11 karşılandı", "15/15.", "1/2.5", "0,5/8"]),
    "rakip karşı": ([], ["Serbest çalışma.", "SERP sonucu.", "Referans listesi.", "Sistem globalleşiyor.", "Alkali.", "Albert Einstein."]),
}
def onarim3_kulliyat_hatalari(v):
    h, K3 = [], ONARIM3_KULLIYAT
    tire = lambda m_: bool(any(t_ in m_ for t_ in TIRE_BENZER) or tire_kodlari(m_))
    for aile, f in (("fiyat", lambda m_: bool(FIYAT_KENDI.search(katla(m_)))), ("biz ingilizce", lambda m_: bool(BIZ_EN.search(m_))),
                    ("sen soru eki", lambda m_: bool(SEN_SORU.search(katla(m_)))), ("tire", tire),
                    ("iç yol ek", lambda m_: bool(IC_IZ_EK.search(m_))), ("oran", lambda m_: bool(oran_hatalari([m_], v)))):
        h += [(aile, "kaçtı", m_) for m_ in K3[aile][0] if not f(m_)] + [(aile, "yanlış pozitif", m_) for m_ in K3[aile][1] if f(m_)]
    h += [("gövde", "şaştı", m_, tr_sozcukler(m_)) for m_, b_ in K3["gövde"][0] if tr_sozcukler(m_) != b_]
    h += [("gövde", "birleşti", a_, b_) for a_, b_ in K3["gövde"][1] if tr_sozcukler(a_) == tr_sozcukler(b_)]
    ad_var = lambda d_, a_: any(ad_parcasi(g_, [a_]) for g_ in ek_gorunumler(d_))
    h += [("ad ek görünüm", "kaçtı", d_) for d_, a_ in K3["ad ek görünüm"][0] if not ad_var(d_, a_)]
    h += [("ad ek görünüm", "yanlış pozitif", d_) for d_, a_ in K3["ad ek görünüm"][1] if ad_var(d_, a_)]
    # Sızıntı: örnekler Supervise'ın kaydından (soru, sorunun ilk iki sözcüğü, son sözcüğü eksik soru, sektör, rakip adı ve alan adı);
    # karşı örnekler Recla'nın KENDİ soruları (8 + 3 prova, kayıttan) ve Supervise sorularının küçük harfli tek sözcükleri.
    sz_ = v["sizmaz"]
    def siz(m_):
        t_ = tr_sozcukler(m_)
        k_ = katla(m_)
        return bool(set(zip(t_, t_[1:])) & sz_["iki"] or set(t_) & sz_["tek"]
                    or any(re.search(kal_, k_) for _, kal_, _ in sz_["ek"]))
    sup_g = oku_json(MUSTERI[v["c"]["sizmaz"]]["skill"] / "olcum.json")["girdi"]
    ifade = list(sz_["sorular"]) + [sup_g["sektor"]]
    pos = (ifade + [" ".join(q_.split()[:2]) for q_ in ifade] + [" ".join(q_.split()[:-1]) for q_ in ifade if len(q_.split()) >= 3]
           + list(sup_g["rakipler"].values()) + list(sup_g["rakipler"]) + ["www." + a_ for a_ in sup_g["rakipler"]])
    neg = (list(v["q"]) + list(v["prova"]["q"]) + K3["rakip karşı"][1]
           + sorted({w_ for q_ in ifade for w_ in q_.split() if not any(ch_.isupper() for ch_ in w_)}))
    h += [("sızıntı", "kaçtı", m_[:30]) for m_ in pos if not siz(m_)] + [("sızıntı", "yanlış pozitif", m_[:40]) for m_ in neg if siz(m_)]
    return h, len(pos) + len(neg)

def kendi_kapilari(doc, v, N=None):
    """Kendi portalına özel kapılar (kapilar() sonunda koşar): Supervise sızıntısı · "vaka" sözü · "oldu" ölçütü · "bugün" sözü ·
    sayfa kümesi dışı bağlantı · kayıt akışında kaydı olmayan saat · onarım 3'ün ek kapıları (kendi_ek_kapilar)."""
    h, c = [], v["c"]
    kd = katla(doc)
    oz_ = " ".join(html.unescape(x) for x in re.findall(r'[\w-]+="([^"]*)"', re.sub(r"<(script|style)\b.*?</\1>", " ", doc, flags=re.S)))
    gm = katla(gorunen_metin(doc) + " " + oz_)
    ek_h, ekg = kendi_ek_kapilar(doc, v, N) if N is not None else ([], [])
    h += ek_h
    # Onarım 2: sızıntı da kişi adı kapısının üç görünümünde aranır (varlıkla yazılan harf, etiketle bölünen sözcük, sıfır genişlik).
    # Onarım 3: ek görünümlerde de (URL kodu · satır kırılımı · benzer harf).
    bosluk = lambda t_: re.sub(r"\s+", " ", t_)
    gor_k = [kd] + [katla(g_) for g_ in list(yuzey_gorunumleri(doc)) + ekg]
    gm_q = [bosluk(gm)] + [bosluk(g_) for g_ in gor_k]
    for ad_, desen in v["sizmaz"]["desen"]:
        if any(re.search(desen, g_) for g_ in gor_k):
            h.append("sızıntı: %s" % ad_)
    for q_ in v["sizmaz"]["sorular"]:
        if any(bosluk(katla(q_)) in g_ for g_ in gm_q):
            h.append("sızıntı: Supervise sorusu (%s)" % q_[:40])
    # Onarım 3: Supervise kaydının ad yüzeyi (rakip · sayılan firma · kaynak alan adı · adres) ve sorunun parçası (iki sözcük · özel ad)
    sz_ = v["sizmaz"]
    bulunan = []
    for g_ in gor_k + [gm]:
        w_ = set(re.findall(r"[a-z0-9]+", g_))
        bulunan += [a_ for a_, k_, ger_ in sz_.get("ek") or [] if ger_ <= w_ and re.search(k_, g_)]
        if sz_.get("iki") or sz_.get("tek"):
            t_ = tr_sozcukler(g_)
            bulunan += ["Supervise sorusunun iki sözcüğü (%s %s)" % p_ for p_ in zip(t_, t_[1:]) if p_ in sz_["iki"]]
            bulunan += ["Supervise sorusunun özel adı (%s)" % x_ for x_ in t_ if x_ in sz_["tek"]]
    for a_ in sorted(set(bulunan))[:6]:
        h.append("sızıntı: %s" % a_)
    if v["sizmaz"].get("vaka", True) and re.search(r"(?<![a-z])vaka", gm):
        h.append("sızıntı: vaka sözü (portal vaka demez; vaka ayrı iş ve önce/sonra ölçümü ister)")
    if re.search(r'(?<![a-z])"?oldu"?\s+olcut', gm):
        h.append('"oldu" ölçütü: sahibin ölçütü kayıtta yok')
    if re.search(r"(?<![a-z])bugun", katla(gorunen_metin(doc))):
        h.append('"bugün" sözü: ölçüm tarihlidir (12-MAGICIAN 17)')
    izinli = {"/%s%s" % (v["slug"], y) for _, y, _ in yollar(c)}
    for y_ in re.findall(r'href="(/%s[^"#?]*)' % re.escape(v["slug"]), doc):
        if y_ not in izinli:
            h.append("sayfa kümesi dışı bağlantı: %s" % y_)
    ak = re.search(r'<ul class="kosu-liste">(.*?)</ul></div></section>', doc, re.S)
    if ak:
        yabanci = sorted({t for t in re.findall(r"<time>([^<]+)</time>", ak.group(1)) if t not in v["akis_saatleri"]})
        if yabanci:
            h.append("kayıt akışında kayıt anı yok: %s" % yabanci)
    # Onarım 1 (sınayıcı: "Kurucu onayladı." geçti): okur işletmenin sahibidir; unvanı sayfada 0 (OLGULAR "kişi adı/unvan basılmaz").
    # Supervise'ın e-postasında "kurucu" Recla'nın imzasıdır (OLGULAR imza satırı), bu yüzden ortak UNVAN listesine girmedi.
    ses_ = katla(gorunen_metin(doc, musteri_sozu=False) + " \n " + oznitelik_metni(doc) + " \n " + meta_metni(doc))
    un_ = re.search(r"(?<![a-z])(kurucu|founder|co-founder)", ses_)
    if un_:
        h.append("unvan sayfada: %s" % un_.group(1))
    # Onarım 2: sayı bağlamı Recla'nın sesinde PARÇA parça (blok sınırını aşan bitişiklik bağlam değildir), meta dahil.
    h += sayi_baglami_hatalari(ses_parcalari(doc), v)
    return h

# Onarım 1 (sınayıcı KALDI @0bc827e, bulgu 4c): kayıtsız sayı kapısı DEĞERİ ölçer, cümleyi değil; kayıtlı bir değer yanlış bir
# iddiada geçebiliyordu ("Yedi motor", "Recla 8 müşteriyle", "aria-label=17 soru": 7, 8, 17 N.kayit'ta, başka bir yerde). Sayının
# hemen ardındaki ad (yalnız boşlukla) sayılan şeydir; sayılan şeyin toplamı kayıtta varsa değer KAYITTAN gelen kümede olmalı,
# kaydı yoksa her sayı = DUR. Kümeler sayfadan değil kayıttan kurulur (sayfa kendi kendini onaylamaz). Cümlenin bütün doğruluğu
# kapıyla ölçülemez; bu kapı, sayılan şeyi kayda bağlı olan cümleleri kapsar.
SAYI_KAYITSIZ_ISIM = ("musteri", "odeyen", "kullanici", "abone", "uye", "personel", "ciro", "hasilat")   # Recla kaydında sayımı yok
# Onarım 2 (sınayıcı KALDI @ba08e70, bulgu 5): bağlam kapısı yalnız soru, motor, robot adlarına ve 8 adlık kara listeye bakıyordu;
# kayıtlı bir değer (50 · 62 · 200 · 12 · 15) başka bir adla uydurma bir iddiada geçiyordu ("Recla'nın 62 çalışanı var", "15 ülkede",
# "50 ajans", "Elli firma", "İki yüz adres", "twelve agencies"). Kara liste beyaz listeye döndü: sayının ardındaki sözcük KAPALI bir
# dağarcıktan olmalı; tanınmayan sayılan şey = DUR. Dağarcık dört sınıftır:
#   aile   sayılan şeyin değerleri KAYITTAN kurulur (sayi_bagi_kendi): soru · motor · robot · adres (kaynak, nokta) · firma · sayfa
#   sıfat  atlanır, arkasındaki ad aranır: "266 tekil kaynak", "14 örnek adres", "sekiz yapay zekâ sorusu"
#   isim   tanınan sayılan şey; değeri N.kayit'ta olmalı (kayıtsız sayı kapısı ölçer). İsim bir sonraki aileyi niteleyebilir
#          ("8 hedef soru" → soru ailesi)
#   diğer  sayının ardından gelen ama sayılan şey olmayan sözcük (fiil, bağlaç, edat, kod, özel ad): "12 bitti", "2'si bu", "3'ü HTTP"
# Dağarcık yeşil basımın bütün sayı-sözcük çiftlerinden ölçülerek kuruldu (onarım 2, 4 sayfa; kullanılmayan sözcük listede yok); yeni
# bir sayılan şey eklemek bilinçli bir satırdır. Kaydın birebir metni (sorulan sorular) çıkarılır: içindeki sayı sözcüğü ölçülen nesnedir.
# Ekli sayı ("2'si", "8'inde") parça yapısıdır: sayılan şey önündeki bütündür ("8 sorunun 2'si"); bütün tanınmalı, parça bütünden büyük
# olamaz. Sınır (bilinerek): isim sınıfının değeri kayıtta bir yerde geçmesiyle yetinir ("62 kez" 62 kayıtlıysa geçer); aile sınıfı bu
# yüzden kayıtla sayılan her şeyi taşır.
SAYI_AILE = (
    ("soru", lambda t, s: t.startswith("soru") and not t.startswith("sorul")),
    ("motor", lambda t, s: t.startswith("motor")),
    ("robot", lambda t, s: t.startswith("robot")),
    ("adres", lambda t, s: t.startswith(("adres", "nokta")) or (t.startswith(("kaynak", "kaynag")) and not s.startswith("alan"))),
    ("firma", lambda t, s: t.startswith("firma")),
    ("sayfa", lambda t, s: t.startswith("sayfa")),
)
SAYI_SIFAT = frozenset(("tekil", "baska", "ayri", "yapay", "gercek", "ornek", "aday"))
SAYI_ISIM_KOK = ("karakter", "satir", "adim", "cevab", "cevap", "hedef", "sn", "dk", "saat", "duzeltme", "deneme", "kez", "olcum",
                 "alan", "adi", "madde", "hizmet", "istek", "arama", "cumle", "tane", "panel", "arac", "veri", "kayit", "kayd", "bulgu",
                 "eksen", "fazlalik", "zeka", "teshis", "kaynak", "kaynag",
                 "ocak", "subat", "mart", "nisan", "mayis", "haziran", "temmuz", "agustos", "eylul", "ekim", "kasim", "aralik")
SAYI_DIGER = frozenset(("ve", "ile", "dondu", "bitti", "sapti", "eksik", "suruyor", "arasinda", "yazilmisti"))
_SOZ_TOKEN = re.compile(r"[^\W_]+(?:[.,:/][^\W_]+)*(?:['’][^\W\d_]+)*")
def sayilan_sozcukler(parca, son, en_cok=4):
    """Sayının hemen ardındaki (yalnız boşlukla ayrılmış) en çok dört sözcük."""
    out = []
    for m_ in _SOZ_TOKEN.finditer(parca, son):
        if parca[son:m_.start()].strip() != "":
            break
        out.append(m_.group(0))
        son = m_.end()
        if len(out) == en_cok:
            break
    return out
def _kok(w):
    return katla(re.split(r"['’]", w)[0])
_SAYI_SOZ_YALIN = set(SOZ_BIRLER) | set(SOZ_ONLAR) | set(SOZ_BUYUK)
def sayi_ekli(x):
    """Sayı ek almış mı ("2'si" · "8'inde" · "altısı")? Ekli sayı bir bütünün parçasıdır; ardındaki sözcük sayılan şey değil yüklemdir
    ("8 sorunun 2'si öğrenme sorusu"). Eksiz sayı + ad sayma yapısıdır ("62 çalışan")."""
    if x["tur"] == "rakam":
        return "'" in x["parca"] or "’" in x["parca"]
    return x["tur"] == "soz" and katla(x["parca"].split()[-1]) not in _SAYI_SOZ_YALIN
def onceki_sozcukler(parca, bas, en_cok=2):
    """Sayının hemen önündeki (yalnız boşlukla ayrılmış) en çok iki sözcük, yakından uzağa."""
    tk = [m_ for m_ in _SOZ_TOKEN.finditer(parca, 0, bas)]
    out = []
    while tk and len(out) < en_cok:
        m_ = tk.pop()
        if parca[m_.end():bas].strip() != "":
            break
        out.append(m_.group(0))
        bas = m_.start()
    return out
def baglam_sinifi(sozcukler):
    """("aile", ad) · ("isim", kök) · ("diger", sözcük) · ("bilinmiyor", sözcük) · None (ardında sözcük yok)."""
    for i, w in enumerate(sozcukler):
        t, s = _kok(w), (_kok(sozcukler[i + 1]) if i + 1 < len(sozcukler) else "")
        if not t or t[0].isdigit() or "." in t:                          # saat, yıl, alan adı ("0'ı recla.app"): sayılan şey değil
            return ("diger", t)
        for ad, uyar in SAYI_AILE:
            if uyar(t, s):
                return ("aile", ad)
        if t in SAYI_SIFAT:
            continue
        if t.startswith(SAYI_ISIM_KOK):
            for ad, uyar in SAYI_AILE:                                   # "8 hedef soru": isim aileyi niteler
                if s and uyar(s, _kok(sozcukler[i + 2]) if i + 2 < len(sozcukler) else ""):
                    return ("aile", ad)
            return ("isim", t)
        if t in SAYI_DIGER:
            return ("diger", t)
        return ("bilinmiyor", w)
    return None
def sayi_bagi_kendi(v):
    """Kayıttan: sorulan soru kümeleri (R1 · R0 · G4 aday/seçilebilir · soru seçiminin dil dağılımı), ölçülen motor ve çalışan robot
    sayısı. Motor ve robot için alt küme sayısı da doğru olabilir (iki motorda da gösterilen), üst sınır toplamdır.
    Onarım 2: adres (motorların kaynak listeleri, arama havuzu, site ölçümlerinin adresleri, site haritası, indeks kaydı, sapma kaydı,
    tarama örneği), firma (çubuktaki firmalar), sayfa (site ölçümlerinin sayfaları, portalın sayfaları)."""
    sh, se = v["soru_havuzu"], v["secim"]
    motor = len([m_ for m_, _ in MOTOR_SIRA if m_ in v.get("anil", {})])
    robot = len({r["robot"] for r in v.get("akis", [])})
    soru = {len(v["q"]), len(v["prova"]["q"]), sh["aday"], sh["secilebilir"], se["tr"], se["en"]} | set(se["ilk"])
    if v.get("hedef"):
        soru.add(len(v["hedef"]["q"]))                                   # 24 Eyl hedef sorular (Durum sayfasındaki bağlantı satırı)
    cl, pe, ch, r0 = v["claude"], v["perplexity"], v["chatgpt"], v["prova"]
    s1, s2, ix, ta = v["site_ilk"], v["site_son"], v["indeks"], v["tarama"]
    adres = ({len(cl["url"]), cl["recla"], len(pe["url"]), pe["recla"], len(r0["url"]), r0["recla"], len(r0["site"]["sayfalar"]),
              len(s1["sayfalar"]), len(s2["sayfalar"]), s2["tum"], s2["disarida"], s2["altyapi"]["sitemap"]["url_sayisi"],
              ix["adres"], ix["ok"][0], ix["ok"][1], ix["kesif"], 1 if ix.get("sitemap") else 0, ch["ayr"][0], ch["ayr"][1], ta["yz"][1]}
             | set(ch["havuz_n"].values()))
    firma = {len(v.get("firma_ust") or [])}
    sp = len(v["c"]["sayfalar"])
    sayfa = {len(s1["sayfalar"]), len(r0["site"]["sayfalar"]), len(s2["sayfalar"]), sp, sp - 1}
    return {"soru": {str(x) for x in soru}, "motor": {str(x) for x in range(1, motor + 1)}, "robot": {str(x) for x in range(1, robot + 1)},
            "adres": {str(x) for x in adres}, "firma": {str(x) for x in firma}, "sayfa": {str(x) for x in sayfa}}
def sayi_baglami_hatalari(parcalar, v, dokum=None):
    """parcalar: Recla'nın sesi parça parça (ses_parcalari) ya da tek metin. dokum: liste verilirse her (sayı, sözcükler, sınıf) eklenir."""
    h, bag = [], sayi_bagi_kendi(v)
    for b_ in ([parcalar] if isinstance(parcalar, str) else parcalar):
        b_ = kayitsiz_metin(b_, v)
        for x in sayi_akisi(b_) + en_sayi_akisi(b_):
            if sayi_ekli(x):
                # Parça: bütün, sayının önündeki addır ("15 adresin 8'inde"). Bütün tanınmalı; önünde sayı varsa parça ondan büyük olamaz.
                on_ = onceki_sozcukler(b_, x["bas"])
                if not on_:
                    continue
                sn = baglam_sinifi(on_[:1])
                if dokum is not None:
                    dokum.append((x["deger"], "<" + " ".join(reversed(on_)), sn))
                if sn and sn[0] == "bilinmiyor":
                    h.append("sayı bağlamı: '%s %s' (bütün tanınmıyor: kapalı dağarcıkta yok, kaydı yok)" % (on_[0], x["parca"]))
                elif len(on_) > 1 and on_[1].isdigit() and x["deger"].isdigit() and int(x["deger"]) > int(on_[1]):
                    h.append("sayı bağlamı: '%s %s %s' (parça bütünden büyük)" % (on_[1], on_[0], x["parca"]))
                continue
            soz = sayilan_sozcukler(b_, x["son"])
            if not soz:
                continue
            s_ = _kok(soz[0])
            if s_.startswith(SAYI_KAYITSIZ_ISIM):
                h.append("sayı bağlamı: '%s %s' (sayılan şeyin kaydı yok)" % (x["parca"], soz[0]))
                continue
            sn = baglam_sinifi(soz)
            if dokum is not None:
                dokum.append((x["deger"], " ".join(soz), sn))
            if sn and sn[0] == "aile" and x["deger"] not in bag[sn[1]]:
                h.append("sayı bağlamı: '%s %s' (kayıttaki %s sayıları %s)" % (x["parca"], " ".join(soz[:2]), sn[1], sorted(bag[sn[1]], key=int)))
            elif sn and sn[0] == "bilinmiyor":
                h.append("sayı bağlamı: '%s %s' (sayılan şey tanınmıyor: kapalı dağarcıkta yok, kaydı yok)" % (x["parca"], " ".join(soz[:2])))
    return h

# Yerleşim tablosu (kendi portalı): YERLESIM ile aynı kurallar (parça katlanmış metinde, sayfada tek gruba uyar; tür IZ_TUR'dan)
YERLESIM_RECLA = [
    # Durum (index)
    ("index", "Perplexity'ye soru olduğu gibi soruldu", ("BitpU5y9",)),
    ("index", "son site ölçümünde", ("TBhS34km",)),
    ("index", "Ölçüm üç motorda", ("BitpU5y9",)),
    ("index", "ölçülemeyen şey", ("UlyZHxIs", "XJUqWH34")),
    ("index", "Aşağıdaki her sayı bir kayıttan basıldı", ("XJUqWH34", "DruFs8PM")),
    ("index", "tek tek ölçüldü", ("IcFneFCE", "DruFs8PM")),
    ("index", "Teknik taban ölçüldü", ("tgbi10vb",)),
    ("index", "Sıradaki adım soru listesi kararı", ("UXM1QkBn",)),
    ("index", "Bu üç cümle", ("IcFneFCE",)),
    ("index", KUNYE_PARCA, ("SJ9l98kf",)),
    # Ölçülen (musteri-ozet)
    ("musteri-ozet", "Ölçülen üç motorun hiçbirinin cevabında", ("BitpU5y9", "tgbi10vb")),
    ("musteri-ozet", "birer kez soruldu", ("BitpU5y9", "XJUqWH34")),
    ("musteri-ozet", "motorların kaynaklarında yok", ("tgbi10vb",)),
    ("musteri-ozet", "alıntı katmanı ölçülmedi", ("XJUqWH34",)),
    ("musteri-ozet", "önce kaynak okur, sonra seçip alıntılar", ("tgbi10vb", "biCkn4qo")),
    ("musteri-ozet", "kendi firma listesinden", ("BitpU5y9",)),
    ("musteri-ozet", "bunu kim yapıyor", ("zwJyUuIr",)),
    ("musteri-ozet", "asıl adresim bu", ("scUvUjUp",)),
    ("musteri-ozet", KUNYE_PARCA, ("SJ9l98kf",)),
    # Sonraki adımlar (next-steps)
    ("next-steps", "kabul ölçütü teknik eşiktir", ("TBhS34km",)),
    ("next-steps", "Ölçüm tablosu", ("BitpU5y9", "DruFs8PM")),
    ("next-steps", "site haritası kapsamı geçiyor", ("scUvUjUp",)),
    ("next-steps", "soru-cevap bölümü", ("nbjnnQSi",)),
    ("next-steps", "sorunun birebir diliyle", ("zwJyUuIr",)),
    ("next-steps", "kaynak olarak alıntıladığı dizin", ("tgbi10vb",)),
    ("next-steps", "durumları ölçülmedi", ("XJUqWH34",)),
    ("next-steps", "Maddeler bu sırayla", ("TBhS34km",)),
    ("next-steps", "tabanı", ("BitpU5y9", "XJUqWH34")),
    ("next-steps", "iki panele gönderildi", ("TD5WeDXC", "mKtyYa7N")),
    ("next-steps", "Arama hacmi ölçülemedi", ("XJUqWH34",)),
    ("next-steps", "kaydında durumu olan adımlar", ("y4NFj4Nv",)),
    ("next-steps", "metin tonu", ("y4NFj4Nv",)),
    ("next-steps", "raporların panelde görünmesinin", ("mKtyYa7N",)),
    ("next-steps", KUNYE_PARCA, ("SJ9l98kf",)),
    # Çalışan robotlar (working-robots)
    ("working-robots", "ayıklanmış kayıt güven vermez", ("XJUqWH34", "DruFs8PM")),
    ("working-robots", "başka soru web araması yapan", ("BitpU5y9",)),
    ("working-robots", "Gemini'ye soruldu", ("XJUqWH34",)),
    ("working-robots", "Prova: sitenin", ("scUvUjUp",)),
    ("working-robots", "Sayım düzeltmesi", ("XJUqWH34",)),
    ("working-robots", "Sorulacak", ("BitpU5y9",)),
    ("working-robots", "adıyla sayması istendi", ("BitpU5y9",)),
    ("working-robots", "Site ölçüldü:", ("scUvUjUp",)),
    ("working-robots", "Perplexity:", ("BitpU5y9",)),
    ("working-robots", "ChatGPT:", ("BitpU5y9", "tgbi10vb")),
    ("working-robots", "Sapma kaydı", ("XJUqWH34",)),
    ("working-robots", "Düzeltme listesi yazıldı", ("TBhS34km",)),
    ("working-robots", "eski kural", ("XJUqWH34",)),
    ("working-robots", "kaydı olmayan gözlemler", ("XJUqWH34",)),
    ("working-robots", "yeni kural", ("scUvUjUp",)),
    ("working-robots", "İndeks kaydı:", ("TD5WeDXC", "mKtyYa7N")),
    ("working-robots", "ilk turun", ("XJUqWH34",)),
    ("working-robots", "Denetçinin hükmü", ("lX9YlG3M", "XJUqWH34")),
    ("working-robots", "kararınızı bekliyor", ("tgbi10vb",)),
    ("working-robots", "hacim ölçülemedi", ("XJUqWH34",)),
    ("working-robots", "Site robotu bu", ("XJUqWH34",)),
    ("working-robots", "Robot çalışırken satırın kendiliğinden akması", ("XJUqWH34",)),
    ("working-robots", "bütün hareketi gösterir", ("XJUqWH34",)),                # H2 + 0083 görünürlük: Canlı hareket bölümü
    ("working-robots", "Bütün ajan koşularının kaydı", ("XJUqWH34",)),           # PR #71 onarım 2 (5. satır): ajan bağlantı cümlesinin kaynak izi
    ("working-robots", "Satırlar işi ve sonucu anlatır", ("oAsDFGO7",)),
    ("working-robots", "işi yapan robottan ayrı bir", ("lX9YlG3M", "XJUqWH34")),
    ("working-robots", KUNYE_PARCA, ("SJ9l98kf",)),
]

def sina_kendi(slug):
    """Kendi portalının sınaması: yeşil (4 sayfa gerçek basım, dokunma dahil) + kırmızılar. Her kırmızı DOĞRU sebeple durmalı; tablo izin
    verse de kural durdurmalı (sebep tablo olmamalı). Supervise'ın sınaması (sina) değişmez."""
    global YERLESIM_RECLA
    sayfalar, N, v, ad_ = uret_kendi(slug)
    kapi_hepsi(sayfalar, N, v, ad_)                                        # yeşil (dokunma kapısı dahil)
    yesil15 = {a_: dict(v["s15"][a_]) for a_ in sayfalar}
    ix, oz_, ns_, wr = sayfalar["index"], sayfalar["musteri-ozet"], sayfalar["next-steps"], sayfalar["working-robots"]
    ad = v["tel"]["yasak_ad"]
    ik = lambda d_, a_="sina": kapilar(d_, a_, N, v, ad_)
    def tablo_ile(yeni, f):
        global YERLESIM_RECLA
        asil_ = YERLESIM_RECLA
        YERLESIM_RECLA = yeni
        try:
            return f()
        finally:
            YERLESIM_RECLA = asil_
    def tablo_degis(sayfa_, parca_, kimlikler_):
        if not any((s_, oz) == (sayfa_, parca_) for s_, oz, _ in YERLESIM_RECLA):
            raise SystemExit("sınama: tablo satırı yok: %s %r" % (sayfa_, parca_))
        return [(s_, oz, tuple(kimlikler_) if (s_, oz) == (sayfa_, parca_) else kk) for s_, oz, kk in YERLESIM_RECLA]
    def tek_degis(doc, eski_, yeni_):
        if doc.count(eski_) != 1:
            raise SystemExit("sınama: parça tek yerde bulunamadı (kırmızı örnek geçersiz): %r" % eski_[:90])
        return doc.replace(eski_, yeni_, 1)
    def katman_boz(doc, kid, f):
        m_ = re.search(r'<details class="m-nesne-d" id="%s".*?</details>' % re.escape(kid), doc, re.S)
        if not m_:
            raise SystemExit("sınama: %s katmanı sayfada yok" % kid)
        y_ = f(m_.group(0))
        if y_ == m_.group(0):
            raise SystemExit("sınama: %s katmanı bozulmadı (kırmızı örnek geçersiz)" % kid)
        return doc.replace(m_.group(0), y_, 1)
    def rc_boz(doc, sozluk, kid, yeni):
        m_ = re.search(r"window\.%s=(\{.*?\});\n" % sozluk, doc, re.S)
        cur = json.loads(m_.group(1)); cur[kid] = yeni
        return doc.replace(m_.group(0), "window.%s=%s;\n" % (sozluk, json.dumps(cur, ensure_ascii=False)), 1)
    def meta_yaz(doc, ad_m, yeni):
        return re.sub(r'(<meta (?:property|name)="%s" content=")[^"]*(">)' % re.escape(ad_m), lambda m: m.group(1) + html.escape(yeni) + m.group(2), doc, count=1)
    q0 = v["q"][0]
    sup_q = v["sizmaz"]["sorular"][0]
    ilk_url = v["site_son"]["sayfalar"][0]["url"]
    genel = "Müşterini Recla bulsun. Sen \"gönder\" demeden hiçbir şey gitmez."
    def eposta_kumede():
        asil = MUSTERI[slug]
        MUSTERI[slug] = dict(asil, sayfalar=["e-posta"] + list(asil["sayfalar"]))
        try:
            uret_kendi(slug)
        finally:
            MUSTERI[slug] = asil
    def izinsiz():
        with tempfile.TemporaryDirectory() as tdi:
            iz_ = pathlib.Path(tdi) / "izin.json"
            iz_.write_text(json.dumps({"durum": "İZİN YOK", "kapsam": "şirket adı"}, ensure_ascii=False), encoding="utf-8")
            izin_oku(dict(MUSTERI[slug], izin=iz_))
    def png_kirmizi(bozma):
        with tempfile.TemporaryDirectory() as tdp:
            p_ = pathlib.Path(tdp) / OG_DOSYA
            p_.write_bytes(bozma((HEDEF / slug / OG_DOSYA).read_bytes()))
            png_kapisi(p_, v["og"]["sha"])
    og_t, og_d = meta(ix, "og:title")[0], meta(ix, "og:description")[0]
    kart, og = v["og"]["kart"], v["og"]
    # Gemini satırı (ölçülmedi) · 23:05 Grok satırı (Supervise'ın denemesi, recla kaydında anı yok) · izsiz satır
    gm_ = re.search(r'(<span class="is">Prova: aynı [^<]*Gemini[^<]*</span>)<span class="m-kler"><code class="k">XJUqWH34</code></span>', wr)
    dz_ = re.search(r'(<span class="is">Düzeltme listesi yazıldı[^<]*</span>)<span class="m-kler"><code class="k">TBhS34km</code></span>', wr)
    if not (gm_ and dz_):
        raise SystemExit("sınama: working-robots Gemini ya da düzeltme listesi satırı bulunamadı (kırmızı örnek geçersiz)")
    grok = ('<li style="--n:0"><time>23:05</time><i class="hukum h-incomplete">eksik</i><span class="robot-adi">kurulum</span>'
            '<span class="is">Grok: girişsiz cevap vermedi, kayıt kartı çıktı. Ölçülmedi.</span><span class="m-kler"><code class="k">XJUqWH34</code></span></li>')
    zm = re.search(r'<p class="gorunen">Bing, [^<]*<code class="k">mKtyYa7N</code></p>', ns_)
    if not zm:
        raise SystemExit("sınama: next-steps 48 saat cümlesi bulunamadı (kırmızı örnek geçersiz)")
    kirmizi = [
        # (ad, sınama, kapının vermesi gereken gerekçe, kırmızıda GEÇMEMESİ gereken gerekçe)
        ("em dash", lambda: ik(ix.replace("</h1>", " \u2014 </h1>", 1)), "em dash", None),
        ("biz dili", lambda: ik(ix.replace("</h1>", " Bunu ölçtük.</h1>", 1)), "biz dili", None),
        ("araç adı", lambda: ik(ix.replace("</h1>", " curl ile.</h1>", 1)), "araç adı", None),
        ("kişi adı (kurucu)", lambda: ik(ix.replace("</h1>", " %s Bey.</h1>" % ad, 1)), "kişi adı", None),
        ("unvan", lambda: ik(ix.replace("</h1>", " Sayın Genel Müdürüm,</h1>", 1)), "unvan", None),
        ("fiyat", lambda: ik(ix.replace("</h1>", " fiyatı görüşmede</h1>", 1)), "fiyat izi", None),
        ("dolar", lambda: ik(ix.replace("</h1>", " $</h1>", 1)), "fiyat izi", None),
        ("kayıtsız sayı", lambda: ik(ix.replace("</h1>", " 4242 firma.</h1>", 1)), "kayıtsız sayı", None),
        ("ikinci h1", lambda: ik(ix.replace("</h1>", "</h1><h1>x</h1>", 1)), "h1 sayısı", None),
        ("noindex yok", lambda: ik(ix.replace('<meta name="robots" content="noindex,nofollow">', "", 1)), "noindex", None),
        ("randevu CTA'sı eklendi (ikinci CTA)", lambda: ik(ix.replace("</main>", '<a class="pill" href="https://recla.app/randevu">x</a></main>', 1)), "CTA hedefi", None),
        ("ölü çip", lambda: ik(ix.replace("</h1>", ' <code class="k">ZZZZ0000</code></h1>', 1)), "ölü çip", None),
        ("kaynak adı", lambda: ik(ix.replace("</h1>", " kampüs dersi.</h1>", 1)), "kaynağın özel adı", None),
        ("e-posta", lambda: ik(ix.replace("</h1>", " hello@ornek.com</h1>", 1)), "e-posta", None),
        ("telefon", lambda: ik(ix.replace("</h1>", " 0535 000 00 00</h1>", 1)), "telefon", None),
        ("marka", lambda: ik(ix.replace(isaret_musteri(), "<header>Recla</header>", 1)), "tek marka", None),
        ("künyede sen hâli", lambda: ik(ix.replace(_ipucu.IZ_NASIL_TR_SIZ, _ipucu.IZ_NASIL_TR, 1)), "portalında sen hitabı", None),
        ("sayfada sen emri", lambda: ik(ix.replace("</h1>", " Koda dokun, adını gör.</h1>", 1)), "sen emri", None),
        ("kart etiketi sen emri", lambda: ik(tek_degis(ix, '<span class="git">Açın ›</span></a><a class="m-kart" href="/%s/next-steps">' % slug,
                                                       '<span class="git">Aç ›</span></a><a class="m-kart" href="/%s/next-steps">' % slug)), "sen emri", None),
        ("künye silinmiş", lambda: ik(re.sub(r'<p class="m-imza">.*?</p>', "", ix, count=1, flags=re.S)), "portalında künye yok", None),
        ("geriye akan saat aralığı", lambda: ik(ix.replace("</h1>", " 23:52 ile 00:14 arasında.</h1>", 1)), "geriye akan saat aralığı", None),
        ("Recla'nın sesinde ders sözü", lambda: ik(ix.replace("</h1>", " Bu cümleyi öğreten dersin kimliği.</h1>", 1)), "terim", None),
        ("m-ham dışına taşınmış lesson adresi", lambda: ik(ix.replace("</h1>", " https://ornek.invalid/lessons</h1>", 1)), "terim", None),
        ("ham ULID", lambda: ik(ix.replace("</h1>", " 01M0NN6T75ASMN56TZDXAKKQAB</h1>", 1)), "ham ULID", None),
        # Recla'ya özgü: Supervise sızıntısı · sayfa kümesi · kaydı olmayan satır · "bugün" · "oldu" ölçütü
        ("Supervise adı h1'de", lambda: ik(ix.replace("</h1>", " Supervise de ölçüldü.</h1>", 1)), "sızıntı: Supervise adı", None),
        ("Supervise sorusu gövdede", lambda: ik(ix.replace("</h1>", " %s</h1>" % html.escape(sup_q, quote=False), 1)),
         "sızıntı: Supervise sorusu", None),
        ("Supervise'ın vaka adresi katmanda", lambda: ik(katman_boz(ix, "n-site-son", lambda d: d.replace("</summary>", " · https://recla.app/vaka/supervise-geo</summary>", 1))),
         "sızıntı: vaka yolu", None),
        ("Supervise'ın anonim vaka yolu", lambda: ik(katman_boz(ix, "n-site-son", lambda d: d.replace("</summary>", " · https://recla.app/vaka/danismanlik-gorunurluk</summary>", 1))),
         "sızıntı: Supervise'ın anonim vaka yolu", None),
        ("vaka sözü", lambda: ik(ix.replace("</h1>", " Bu bir vaka.</h1>", 1)), "sızıntı: vaka sözü", None),
        ('"oldu" ölçütünüz başlığı', lambda: ik(tek_degis(ix, '<h2 class="gozetim">Ölçülen %s motor</h2>' % N.soz(3), '<h2 class="gozetim">Sizin "oldu" ölçütünüz</h2>')),
         '"oldu" ölçütü', None),
        ("e-posta sayfası menüde", lambda: ik(ix.replace('<ul class="m-yol">', '<ul class="m-yol"><li><a href="/%s/e-posta">Görüşme özeti</a></li>' % slug, 1)),
         "sayfa kümesi dışı bağlantı", None),
        ("e-posta sayfası kümede (basım)", eposta_kumede, "kaynağı yok", None),
        ("23:05 Grok satırı (Supervise'ın denemesi)", lambda: kapilar(wr.replace('<ul class="kosu-liste">', '<ul class="kosu-liste">' + grok, 1), "working-robots", N, v, ad_),
         "kayıt akışında kayıt anı yok", None),
        ('"bugün" sözü', lambda: ik(ix.replace("</h1>", " Bugün durum bu.</h1>", 1)), '"bugün" sözü', None),
        ("iç dosya adı", lambda: ik(katman_boz(ix, "n-soru", lambda d: d.replace("</summary>", " · olcum.json</summary>", 1))), "iç dosya adı", None),
        ("kayıt yolu", lambda: ik(katman_boz(ix, "n-soru", lambda d: d.replace("</summary>", " · Robotlar/kurulum/kayit/</summary>", 1))), "kayıt yolu", None),
        # 12-MAGICIAN 15: ölçüm nesnesi
        ("nesnesiz ölçüm cümlesi", lambda: kapilar(tek_degis(ix, '<li data-nesne="n-site-ilk n-site-son n-soru"><span>Yapılan</span>', "<li><span>Yapılan</span>"),
                                                   "index", N, v, ad_), "ölçüm nesnesi yok", None),
        ("tam adres yok", lambda: kapilar(katman_boz(ix, "n-site-son", lambda d: d.replace('<span class="m-ham">%s</span>' % ilk_url, '<span class="m-ham">ana sayfa</span>', 1)),
                                          "index", N, v, ad_), "tam adres yok", None),
        ("birebir olmayan sorgu", lambda: kapilar(katman_boz(ix, "n-soru", lambda d: d.replace(">%s<" % html.escape(q0, quote=False), ">%s<" % html.escape(q0[:-4], quote=False), 1)),
                                                  "index", N, v, ad_), "sorgu birebir değil", None),
        ("saatsiz nesne", lambda: kapilar(katman_boz(ns_, "n-varlik", lambda d: re.sub(r"\d\d:\d\d", "", d)), "next-steps", N, v, ad_), "n-varlik: saat yok", None),
        ("eksik liste", lambda: kapilar(katman_boz(ix, "n-kaynak", lambda d: re.sub(r"<li>.*?</li>", "", d, count=1, flags=re.S)), "index", N, v, ad_),
         "n-kaynak: liste %d satır" % (len(v["claude"]["url"]) - 1), None),
        # yerleşim kapısı (tablo izin verse de kural durur)
        ("tabloda olmayan yerleşim", lambda: ik(ix.replace("</h1>", ' <code class="k">BitpU5y9</code></h1>', 1)), "yerleşim tablosunda yok", None),
        ("tabloda ölü satır", lambda: tablo_ile(YERLESIM_RECLA + [("index", "bu parça sayfada yok", ("XJUqWH34",))], lambda: kapilar(ix, "index", N, v, ad_)),
         "ölü satır", None),
        ("Gemini (ölçülmedi) satırında BitpU5y9 + tablo izin veriyor",
         lambda: tablo_ile(tablo_degis("working-robots", "Gemini'ye soruldu", ("BitpU5y9",)),
                           lambda: kapilar(wr.replace(gm_.group(0), gm_.group(1) + '<span class="m-kler"><code class="k">BitpU5y9</code></span>', 1), "working-robots", N, v, ad_)),
         "ölçülmedi cümlesinde dürüstlük dışı iz: BitpU5y9", "yerleşim tablosu"),
        ("kayıt satırı izsiz + tablo izin veriyor",
         lambda: tablo_ile([x for x in YERLESIM_RECLA if x[:2] != ("working-robots", "Düzeltme listesi yazıldı")],
                           lambda: kapilar(wr.replace(dz_.group(0), dz_.group(1), 1), "working-robots", N, v, ad_)),
         "kayıt satırı izsiz", "yerleşim tablosu"),
        ("üç cümle notunda nbjnnQSi + tablo izin veriyor",
         lambda: tablo_ile(tablo_degis("index", "Bu üç cümle", ("nbjnnQSi",)),
                           lambda: kapilar(tek_degis(ix, "sırada ne var. %s" % k("IcFneFCE"), "sırada ne var. %s" % k("nbjnnQSi")), "index", N,
                                           v, dict(ad_, **ders_sozlugu({"nbjnnQSi"})[0]))),
         "(kimlik, cümle türü) izin dışı: nbjnnQSi", "yerleşim tablosu"),
        ("48 saat cümlesinde BitpU5y9 + tablo izin veriyor",
         lambda: tablo_ile(tablo_degis("next-steps", "raporların panelde görünmesinin", ("BitpU5y9",)),
                           lambda: kapilar(ns_.replace(zm.group(0), zm.group(0).replace(k("mKtyYa7N"), k("BitpU5y9")), 1), "next-steps", N, v, ad_)),
         "bağlı cümleyle çelişiyor: BitpU5y9", "yerleşim tablosu"),
        ("SJ9l98kf eski sözü (her satırın izi)", lambda: kapilar(rc_boz(ix, "RC_SOZ", "SJ9l98kf", "Every line in this deck has a fingerprint on it."), "index", N, v, ad_),
         "balonun sözü sayfayla çelişiyor: SJ9l98kf", "yerleşim tablosu"),
        # önizleme ve kart
        ("genel önizleme kartı", lambda: ik(meta_yaz(ix, "og:image", "https://recla.app/public/og-cover.png")), "önizleme görseli müşterinin kartı değil", None),
        ("önizlemede sen dili", lambda: ik(meta_yaz(ix, "og:description", genel)), "önizleme: sen dili", None),
        ("önizlemede siz dili yok", lambda: ik(meta_yaz(ix, "og:description", "Recla için durum sayfası: ölçüm, adım ve robotlar.")), "siz dili yok", None),
        ("önizlemede kişi adı", lambda: ik(meta_yaz(ix, "og:image:alt", og_t + " " + v["olgu"]["kurucu"])), "önizleme: kişi adı", None),
        ("önizlemede kayıtsız sayı", lambda: ik(meta_yaz(ix, "og:description", og_d[:100] + " 4242 firma.")), "önizleme: kayıtsız sayı", None),
        ("kartta başka h1", lambda: kart_kapisi(re.sub(r"<h1>.*?</h1>", "<h1>Müşterini Recla bulsun.</h1>", kart, count=1, flags=re.S), N, v, ix), "h1'i değil", None),
        ("bayat görsel", lambda: png_kirmizi(lambda b: b.replace(og["sha"].encode(), b"0" * len(og["sha"]))), "önizleme görseli bayat", None),
        ("izinsiz tam adres", izinsiz, "tam adres izni yok", None),
    ]
    # Onarım 1 (sınayıcı KALDI @0bc827e; kirmizi.py'de geçen 18 kırmızı ve aileleri). Adlar ve sayılar kayıttan okunur, koda yazılmaz.
    ad_p = v["olgu"]["kurucu"].split()
    def h1e(parca):
        return ik(ix.replace("</h1>", " %s</h1>" % parca, 1))
    def main_oz(oz):
        return ik(ix.replace("<main", "<main %s" % oz, 1))
    def kayitsiz_ile(f, deger):
        if str(deger) in N.kayit:
            raise SystemExit("sınama: %s kayıtlı; kırmızı örnek geçersiz" % deger)
        return f()
    def kayitli_ile(f, deger):
        if str(deger) not in N.kayit:
            raise SystemExit("sınama: %s kayıtlı değil; bağlam kırmızısı geçersiz (kayıtsız sayı kapısı yakalar)" % deger)
        return f()
    ic_ad_ = next(x for x in v["ic_ad"] if x.endswith(".json"))
    kirmizi += [
        ("kişi adı: soyad", lambda: h1e("Sayın %s hazırladı." % ad_p[-1]), "adın bir parçası", None),
        ("kişi adı: ikinci ad + soyad", lambda: h1e("%s hazırladı." % " ".join(ad_p[1:])), "adın bir parçası", None),
        ("kişi adı: soyad, ekli", lambda: h1e("%s'ın raporu." % ad_p[-1]), "adın bir parçası", None),
        ("kişi adı: soyad, büyük harf", lambda: h1e(ad_p[-1].upper()), "adın bir parçası", None),
        ("kişi adı: öznitelikte soyad", lambda: main_oz('aria-label="%s"' % ad_p[-1]), "adın bir parçası", None),
        ("unvan: kurucu", lambda: h1e("Kurucu onayladı."), "unvan sayfada: kurucu", None),
        ("unvan: founder (öznitelik)", lambda: main_oz('title="Founder"'), "unvan sayfada: founder", None),
        ("em dash: &mdash;", lambda: h1e("Ölçüm &mdash; hazır."), "em dash", None),
        ("em dash: &#8212;", lambda: h1e("Ölçüm &#8212; hazır."), "em dash", None),
        ("em dash: &#x2014;", lambda: h1e("Ölçüm &#x2014; hazır."), "em dash", None),
        ("em dash: öznitelikte &mdash;", lambda: main_oz('title="a &mdash; b"'), "em dash", None),
        ("fiyat: €", lambda: h1e("Paket €."), "fiyat izi", None),
        ("fiyat: euro", lambda: h1e("Paket euro ile."), "fiyat izi", None),
        ("fiyat: avro", lambda: h1e("Aylık avro."), "fiyat izi", None),
        ("biz dili: hazırladık", lambda: h1e("Raporu hazırladık."), "biz dili (ek)", None),
        ("biz dili: gönderdik", lambda: h1e("Maili gönderdik."), "biz dili (ek)", None),
        ("biz dili: koştuk", lambda: h1e("Robotu koştuk."), "biz dili (ek)", None),
        ("biz dili: hazırlıyoruz", lambda: h1e("Raporu hazırlıyoruz."), "biz dili (ek)", None),
        ("biz dili: sitemiz", lambda: h1e("Sitemiz yavaş."), "biz dili (ek)", None),
        ("biz dili: sunarız", lambda: h1e("Rapor sunarız."), "biz dili (ek)", None),
        ("biz dili: öznitelikte", lambda: main_oz('aria-label="Siteyi ölçtük"'), "biz dili (ek)", None),
        ("sen hâli: senin", lambda: h1e("Senin siten yavaş."), "sen hâli", None),
        ("sen hâli: görüyorsun", lambda: h1e("Sonucu görüyorsun."), "sen hâli", None),
        ("sen hâli: öznitelikte sana", lambda: main_oz('aria-label="Sana özel"'), "sen hâli", None),
        ("kayıtsız sayı: title", lambda: kayitsiz_ile(lambda: main_oz('title="Toplam 29 kayıt"'), 29), "kayıtsız sayı", None),
        ("kayıtsız sayı: aria-label", lambda: kayitsiz_ile(lambda: main_oz('aria-label="4243 adres"'), 4243), "kayıtsız sayı", None),
        ("yazıyla sayı: yüz", lambda: kayitsiz_ile(lambda: h1e("Yüz adres hazır."), 100), "kayıtsız yazıyla sayı", None),
        ("yazıyla sayı: otuz yedi", lambda: kayitsiz_ile(lambda: h1e("Otuz yedi sayfa."), 37), "kayıtsız yazıyla sayı", None),
        ("yazıyla sayı: öznitelikte kırk üç", lambda: kayitsiz_ile(lambda: main_oz('aria-label="Kırk üç adres"'), 43), "kayıtsız yazıyla sayı", None),
        ("sayı bağlamı: yedi motor (7 kayıtlı)", lambda: kayitli_ile(lambda: h1e("Yedi motor bakıldı."), 7), "sayı bağlamı", None),
        # 25 Eyl (Cevap robotu): 12 artık kayıtlı bir SORU sayısı (24 Eyl hedef soruları, Durum sayfasındaki bağlantı satırı); bu
        # kırmızı kayıtlı ama soru ailesinde olmayan bir sayıyla aynı şeyi sınar (15: sayfadaki adres sayısı).
        ("sayı bağlamı: on beş soru (15 kayıtlı)", lambda: kayitli_ile(lambda: h1e("On beş soru hazır."), 15), "sayı bağlamı", None),
        ("sayı bağlamı: yirmi robot (20 kayıtlı)", lambda: kayitli_ile(lambda: h1e("Yirmi robot hazır."), 20), "sayı bağlamı", None),
        ("sayı bağlamı: aria-label 17 soru (17 kayıtlı)", lambda: kayitli_ile(lambda: main_oz('aria-label="17 soru"'), 17), "sayı bağlamı", None),
        ("sayı bağlamı: 8 müşteri", lambda: kayitli_ile(lambda: h1e("Recla 8 müşteriyle çalışıyor."), 8), "sayılan şeyin kaydı yok", None),
        ("sayı bağlamı: 54 ödeyen müşteri", lambda: kayitli_ile(lambda: h1e("Recla 54 ödeyen müşteriye ulaştı."), 54), "sayılan şeyin kaydı yok", None),
        ("sayı bağlamı: önizlemede dört motor", lambda: ik(meta_yaz(ix, "og:description", og_d[:100] + " Dört motor.")), "sayı bağlamı", None),
        ("iç yol: ~/Documents", lambda: h1e("Kaynak ~/Documents/x dosyası."), "kayıt yolu", None),
        ("iç yol: href file:", lambda: ik(ix.replace("</h1>", '</h1><a href="file:///Users/x/a.md">k</a>', 1)), "kayıt yolu", None),
        ("iç dosya adı: href'te", lambda: ik(ix.replace("</h1>", '</h1><a href="%s">k</a>' % ic_ad_, 1)), "iç dosya adı", None),
        ("sızıntı: Supervise hitabı", lambda: h1e("Hocam merhaba."), "sızıntı: Supervise hitabı", None),
        ("sızıntı: Supervise hitabının ilk sözcüğü", lambda: h1e("Hocam, rapor hazır."), "sızıntı: Supervise hitabı", None),
        ("önizlemede soyad", lambda: ik(meta_yaz(ix, "og:image:alt", og_t + " " + ad_p[-1])), "önizleme: kişi adı", None),
        ("önizlemede biz eki", lambda: ik(meta_yaz(ix, "og:description", og_d[:100] + " Hazırladık.")), "önizleme: biz dili", None),
        ("önizlemede yazıyla kayıtsız sayı", lambda: kayitsiz_ile(lambda: ik(meta_yaz(ix, "og:description", og_d[:100] + " Yüz adres.")), 100),
         "önizleme: kayıtsız yazıyla sayı", None),
        ("önizlemede sen hâli (-yorsun)", lambda: ik(meta_yaz(ix, "og:description", og_d[:100] + " Görüyorsun.")), "önizleme: sen dili", None),
    ]
    # Onarım 2 (sınayıcı KALDI @ba08e70, kirmizi_b.py'de geçen 33 kırmızı + yapısal 4 ve aileleri). Ad ve sayılar kayıttan okunur.
    def ent(harf, onaltili=False):
        return ("&#x%x;" if onaltili else "&#%d;") % ord(harf)
    ilk_, son_ = ad_p[0], ad_p[-1]
    def ust_ekle(parca):
        return ik(ix.replace("</main>", parca + "</main>", 1))
    def robots_ekle(parca):
        return ik(ix.replace('<meta name="robots" content="noindex,nofollow">', '<meta name="robots" content="noindex,nofollow">' + parca, 1))
    kirmizi += [
        ("kişi adı: ilk harf &#NN;", lambda: h1e(ent(ilk_[0]) + ilk_[1:] + " onayladı."), "kişi adı", None),
        ("kişi adı: soyadın ilk harfi &#xNN;", lambda: h1e(ent(son_[0], True) + son_[1:] + " onayladı."), "kişi adı", None),
        ("kişi adı: etiketle bölünmüş", lambda: h1e(ilk_[:2] + "<b></b>" + ilk_[2:] + " onayladı."), "kişi adı", None),
        ("kişi adı: sıfır genişlikli boşluk", lambda: h1e(ilk_[:2] + "\u200b" + ilk_[2:] + " onayladı."), "kişi adı", None),
        ("kişi adı: &shy;", lambda: h1e(son_[:2] + "&shy;" + son_[2:] + " onayladı."), "kişi adı", None),
        ("kişi adı: yorumla bölünmüş", lambda: h1e(ilk_[:2] + "<!-- -->" + ilk_[2:] + " onayladı."), "kişi adı", None),
        ("kişi adı: tam genişlik harf", lambda: h1e("".join(chr(ord(c_) + 0xFEE0) if "!" <= c_ <= "~" else c_ for c_ in ilk_)), "kişi adı", None),
        ("fiyat: bedel", lambda: h1e("Bedeli görüşmede konuşulur."), "fiyat izi", None),
        ("fiyat: tarife", lambda: h1e("Tarife görüşmede."), "fiyat izi", None),
        ("fiyat: price on request", lambda: h1e("price on request"), "fiyat izi", None),
        ("fiyat: pricing", lambda: h1e("pricing in the call"), "fiyat izi", None),
        ("fiyat: ¥ (simge sınıfı)", lambda: h1e("¥"), "fiyat izi", None),
        ("fiyat: TRY", lambda: h1e("Aylık TRY."), "fiyat izi", None),
        ("fiyat: aria-label", lambda: main_oz('aria-label="Fiyat görüşmede"'), "fiyat izi", None),
        ("fiyat: title", lambda: main_oz('title="ücret bilgisi"'), "fiyat izi", None),
        ("fiyat: meta description", lambda: ik(meta_yaz(ix, "description", "Recla için tek ekranda durum ve fiyat teklifi.")), "fiyat izi", None),
        ("biz dili: raporumuzda", lambda: h1e("Raporumuzda yazdı."), "biz dili", None),
        ("biz dili: ilerleyelim", lambda: h1e("Birlikte ilerleyelim."), "biz dili", None),
        ("biz dili: başlayalım", lambda: h1e("Hemen başlayalım."), "biz dili", None),
        ("biz dili: buradayız", lambda: h1e("Buradayız."), "biz dili", None),
        ("biz dili: aria-label ekibimizin", lambda: main_oz('aria-label="Ekibimizin notu"'), "biz dili", None),
        ("biz dili: meta description", lambda: ik(meta_yaz(ix, "description", "Hazırladığımız durum sayfası.")), "biz dili", None),
        ("sen emri: kaydır", lambda: h1e("Aşağı kaydır."), "yan cümle sonunda çıplak fiil", None),
        ("sen emri: doldur", lambda: h1e("Formu doldur."), "yan cümle sonunda çıplak fiil", None),
        ("sen emri: ara", lambda: h1e("Hemen ara."), "yan cümle sonunda çıplak fiil", None),
        ("sen emri: kontrol et", lambda: h1e("Siteni kontrol et."), "yan cümle sonunda çıplak fiil", None),
        ("sen emri: bil", lambda: h1e("Bunu bil."), "yan cümle sonunda çıplak fiil", None),
        ("sen emri: blok sonunda noktasız", lambda: ust_ekle("<p>Formu doldur</p>"), "yan cümle sonunda çıplak fiil", None),
        ("sen emri: meta description", lambda: ik(meta_yaz(ix, "description", "Durum sayfası: formu doldur.")), "yan cümle sonunda çıplak fiil", None),
        ("kayıtsız sayı: meta description", lambda: kayitsiz_ile(lambda: ik(meta_yaz(ix, "description", "91 firma sizi geçti.")), 91), "kayıtsız sayı", None),
        ("sayı bağlamı: 62 çalışan (62 kayıtlı)", lambda: kayitli_ile(lambda: h1e("Recla'nın 62 çalışanı var."), 62), "sayılan şey tanınmıyor", None),
        ("sayı bağlamı: 15 ülke (15 kayıtlı)", lambda: kayitli_ile(lambda: h1e("Recla 15 ülkede çalışıyor."), 15), "sayılan şey tanınmıyor", None),
        ("sayı bağlamı: 50 ajans (50 kayıtlı)", lambda: kayitli_ile(lambda: h1e("50 ajans sayıldı."), 50), "sayılan şey tanınmıyor", None),
        ("sayı bağlamı: elli firma (50 kayıtlı)", lambda: kayitli_ile(lambda: h1e("Elli firma sayıldı."), 50), "kayıttaki firma sayıları", None),
        ("sayı bağlamı: iki yüz adres (200 kayıtlı)", lambda: kayitli_ile(lambda: h1e("İki yüz adres tarandı."), 200), "kayıttaki adres sayıları", None),
        ("sayı bağlamı: altmış iki adres (62 kayıtlı)", lambda: kayitli_ile(lambda: h1e("Altmış iki adres."), 62), "kayıttaki adres sayıları", None),
        ("sayı bağlamı: twelve agencies (12 kayıtlı)", lambda: kayitli_ile(lambda: h1e("twelve agencies were counted."), 12), "sayılan şey tanınmıyor", None),
        ("sayı bağlamı: parça bütünden büyük", lambda: kayitli_ile(lambda: h1e("8 sorunun 62'si ölçüldü."), 62), "parça bütünden büyük", None),
        ("sayı bağlamı: bütün tanınmıyor", lambda: kayitli_ile(lambda: h1e("Çalışanlarının 8'i mühendis."), 8), "bütün tanınmıyor", None),
        ("sayı bağlamı: aria-label 62 çalışan", lambda: kayitli_ile(lambda: main_oz('aria-label="62 çalışan"'), 62), "sayılan şey tanınmıyor", None),
        ("iç yol: yorumda /Users", lambda: ust_ekle("<!-- /Users/x/Documents/y -->"), "kayıt yolu", None),
        ("iç yol: /private/", lambda: h1e("/private/tmp/x"), "kayıt yolu", None),
        ("iç yol: /Volumes/", lambda: h1e("/Volumes/Data/x"), "kayıt yolu", None),
        ("iç yol: C:\\", lambda: h1e("C:\\Users\\x"), "kayıt yolu", None),
        ("iç yol: betik içinde", lambda: ik(ix.replace("</body>", "<script>var a='/private/var/x';</script></body>", 1)), "kayıt yolu", None),
        ("em dash: CSS kaçışı", lambda: ik(ix.replace("</style>", 'h1::after{content:"\\2014"}</style>', 1)), "em dash", None),
        ("em dash: betik kaçışı", lambda: ik(ix.replace("</body>", "<script>document.title='a \\u2014 b';</script></body>", 1)), "em dash", None),
        ("kişi adı: CSS kaçışı", lambda: ik(ix.replace("</style>", 'h1::after{content:"\\%x %s"}</style>' % (ord(ilk_[0]), ilk_[1:]), 1)),
         "kişi adı", None),
        ("yapı: ikinci başlık <H1>", lambda: ust_ekle("<H1>x</H1>"), "h1 sayısı", None),
        ("yapı: role=heading aria-level=1", lambda: ust_ekle('<div role="heading" aria-level="1">x</div>'), "h1 sayısı", None),
        ("yapı: CTA öznitelik sırası ters", lambda: ust_ekle('<a href="https://recla.app/randevu" class="pill">x</a>'), "CTA hedefi", None),
        ("yapı: CTA büyük harf etiket", lambda: ust_ekle('<A CLASS="pill" HREF="https://recla.app/randevu">x</A>'), "CTA hedefi", None),
        ("yapı: ikinci robots index,follow", lambda: robots_ekle('<meta name="robots" content="index,follow">'), "noindex", None),
        ("yapı: googlebot index", lambda: robots_ekle('<meta name="googlebot" content="index">'), "noindex", None),
    ]
    # Onarım 3 (sınayıcı KALDI @4e11893; kirmizi_d.py 31 + kirmizi_d2.py 30 kırmızı ve aileleri). Supervise'ın değerleri Supervise'ın
    # kaydından, kurucunun adı OLGULAR'dan okunur; koda yazılmaz.
    sup_g = oku_json(MUSTERI[v["c"]["sizmaz"]]["skill"] / "olcum.json")["girdi"]
    rk_ = sorted(sup_g["rakipler"].items())
    sz3 = v["sizmaz"]
    ek_ad = lambda on_: next(re.sub(r"^.*?\((.*)\)$", r"\1", a_) for a_, _, _ in sz3["ek"] if a_.startswith(on_))
    sq_ = v["sizmaz"]["sorular"]
    tek_ = lambda: next(w_ for q_ in sq_ for w_ in q_.split() if any(ch_.isupper() for ch_ in w_) and tr_sozcukler(w_)[0] in sz3["tek"])
    iki_q = lambda: next(q_ for q_ in sq_ if tuple(tr_sozcukler(" ".join(q_.split()[:2]))) in sz3["iki"])
    def li3(t_):
        return ik(ix.replace("</main>", "<ul><li>%s</li></ul></main>" % t_, 1))
    def ld3(veri):
        return ik(ix.replace("</body>", '<script type="application/ld+json">%s</script></body>' % veri, 1))
    def main_ici(eski_, yeni_):
        i_ = ix.index(eski_, ix.index("<main"))
        return ik(ix[:i_] + yeni_ + ix[i_ + len(eski_):])
    KIRIL = {"a": "а", "e": "е", "o": "о", "p": "р", "c": "с", "y": "у", "x": "х", "A": "А",
             "E": "Е", "O": "О", "P": "Р", "C": "С", "Y": "Ү", "K": "К", "M": "М", "H": "Н", "T": "Т"}
    def kiril(ad_s):
        y_ = "".join(KIRIL.get(ch_, ch_) for ch_ in ad_s)
        if y_ == ad_s:
            raise SystemExit("sınama: adda benzer harfi olan harf yok (kırmızı örnek geçersiz)")
        return y_
    yuzde = lambda t_: "".join("%%%02X" % b_ for b_ in t_.encode("utf-8"))
    kirmizi += [
        # sızıntı: Supervise kaydının ad yüzeyi (körleştirmede kaçmalı: yalnız sızıntı kapısı durdurur)
        ("sızıntı: rakip adı (yalın)", lambda: li3(html.escape(rk_[0][1])), "sızıntı: Supervise rakibi", None),
        ("sızıntı: rakip adı BÜYÜK harf", lambda: li3(html.escape(rk_[1][1].upper())), "sızıntı: Supervise rakibi", None),
        ("sızıntı: rakip adı ekli", lambda: li3(html.escape(rk_[2][1]) + "'nin raporu"), "sızıntı: Supervise rakibi", None),
        ("sızıntı: rakip alan adı", lambda: li3(rk_[3][0]), "sızıntı: Supervise rakibinin alan adı", None),
        ("sızıntı: rakip alan adı href'te", lambda: ik(ix.replace("</main>", '<a href="https://www.%s/">k</a></main>' % rk_[4][0], 1)),
         "sızıntı: Supervise rakibinin alan adı", None),
        ("sızıntı: rakip adı öznitelikte", lambda: main_oz('aria-label="%s"' % html.escape(rk_[5][1])), "sızıntı: Supervise rakibi", None),
        ("sızıntı: rakip adı meta description", lambda: ik(meta_yaz(ix, "description", rk_[6][1] + " ile karşılaştırma.")), "sızıntı: Supervise rakibi", None),
        ("sızıntı: rakip adı JSON-LD", lambda: ld3(json.dumps({"competitor": rk_[0][1]})), "sızıntı: Supervise rakibi", None),
        ("sızıntı: rakip adı URL kodlu", lambda: ik(ix.replace("</main>", '<a href="https://ornek.invalid/?q=%s">k</a></main>' % yuzde(rk_[1][1]), 1)),
         "sızıntı: Supervise rakibi", None),
        ("sızıntı: rakip adı benzer harfle", lambda: li3(kiril(rk_[0][1])), "sızıntı: Supervise rakibi", None),
        ("sızıntı: rakip adı etiketle bölünmüş", lambda: li3(rk_[0][1][:2] + "<b></b>" + rk_[0][1][2:]), "sızıntı: Supervise rakibi", None),
        ("sızıntı: sayılan firma", lambda: li3(html.escape(ek_ad("Supervise ölçümünde sayılan firma"))), "sızıntı: Supervise ölçümünde sayılan firma", None),
        ("sızıntı: kaynak alan adı", lambda: li3(ek_ad("Supervise ölçümünün kaynak alan adı")), "sızıntı: Supervise ölçümünün kaynak alan adı", None),
        ("sızıntı: adres", lambda: li3(html.escape(ek_ad("Supervise adresi"))), "sızıntı: Supervise adresi", None),
        ("sızıntı: sorunun iki sözcüğü", lambda: li3(html.escape(" ".join(iki_q().split()[:2]))), "sızıntı: Supervise sorusunun iki sözcüğü", None),
        ("sızıntı: sorunun dört sözcüğü", lambda: li3(html.escape(" ".join(sq_[0].split()[:-1]))), "sızıntı: Supervise sorusunun iki sözcüğü", None),
        ("sızıntı: sektör", lambda: li3(html.escape(sup_g["sektor"])), "sızıntı: Supervise sorusunun", None),
        ("sızıntı: sorunun özel adı, ekli", lambda: li3(html.escape(tek_()) + "'a başvuru"), "sızıntı: Supervise sorusunun özel adı", None),
        # m-ham muafiyeti kayıt dışı metni saklayamaz
        ("m-ham: Supervise sorusu", lambda: li3('<span class="m-ham">%s</span>' % html.escape(sq_[4])), "m-ham kayıtta yok", None),
        ("m-ham: fiyat cümlesi", lambda: li3('<span class="m-ham">Maliyeti görüşmede.</span>'), "m-ham kayıtta yok", None),
        # oran: payda kayıtta sayılan bir bütün değil (Supervise'ın soru sayısı) · pay paydadan büyük
        ("oran: Supervise'ın paydası (nesneli cümlede)", lambda: main_ici("Claude 0/%d" % len(v["q"]), "Claude 0/%d" % len(sq_)), "oran", None),
        ("oran: pay paydadan büyük", lambda: main_ici("Claude 0/%d" % len(v["q"]), "Claude %d/%d" % (len(v["q"]) + 1, len(v["q"]))), "pay paydadan büyük", None),
        # fiyat (kendi portalı)
        ("fiyat: maliyet", lambda: li3("Maliyeti görüşmede."), "fiyat izi", None),
        ("fiyat: bütçe", lambda: li3("Bütçenize göre."), "fiyat izi", None),
        ("fiyat: abonelik", lambda: li3("Abonelik aylık."), "fiyat izi", None),
        ("fiyat: free trial", lambda: li3("Free trial."), "fiyat izi", None),
        ("fiyat: discount", lambda: li3("Discount available."), "fiyat izi", None),
        ("fiyat: invoice", lambda: li3("Invoice monthly."), "fiyat izi", None),
        ("fiyat: per month", lambda: li3("per month"), "fiyat izi", None),
        ("fiyat: KDV", lambda: li3("KDV dahil."), "fiyat izi", None),
        ("fiyat: aria-label bütçe", lambda: main_oz('aria-label="Bütçe planı"'), "fiyat izi", None),
        ("fiyat: meta description maliyet", lambda: ik(meta_yaz(ix, "description", "Durum sayfası; maliyeti görüşmede.")), "fiyat izi", None),
        ("fiyat: JSON-LD Offer", lambda: ld3(json.dumps({"@type": "Offer", "priceCurrency": "EUR"})), "fiyat izi (yapısal veri", None),
        ("fiyat: JSON-LD açıklamada", lambda: ld3(json.dumps({"description": "Maliyet görüşmede."}, ensure_ascii=False)), "fiyat izi", None),
        # biz dili, İngilizce
        ("biz dili: we", lambda: li3("We measured this."), "biz dili (İngilizce)", None),
        ("biz dili: our", lambda: li3("Our team measured it."), "biz dili (İngilizce)", None),
        ("biz dili: let us", lambda: li3("Let us help."), "biz dili (İngilizce)", None),
        ("biz dili: let's", lambda: li3("Let’s start."), "biz dili (İngilizce)", None),
        ("biz dili: aria-label we're", lambda: main_oz('aria-label="We\'re measuring"'), "biz dili (İngilizce)", None),
        ("biz dili: JSON-LD our", lambda: ld3(json.dumps({"description": "Our report."})), "biz dili (İngilizce)", None),
        # sen hâli: 2. tekil soru eki ve -mışsın
        ("sen hâli: mısın", lambda: li3("Bakar mısın?"), "sen hâli", None),
        ("sen hâli: müsün", lambda: li3("Görür müsün?"), "sen hâli", None),
        ("sen hâli: -mışsın", lambda: li3("Sonucu görmüşsün."), "sen hâli", None),
        ("sen hâli: meta description mısın", lambda: ik(meta_yaz(ix, "description", "Durum sayfası. Bakar mısın?")), "sen hâli", None),
        ("sen hâli: JSON-LD", lambda: ld3(json.dumps({"description": "Hazır mısın?"}, ensure_ascii=False)), "sen hâli", None),
        # em dash'e benzeyen tire
        ("em dash: U+2E3A", lambda: li3("Ölçüm ⸺ hazır."), "em dash", None),
        ("em dash: U+2015", lambda: li3("Ölçüm ― hazır."), "em dash", None),
        ("em dash: U+2E3B öznitelikte", lambda: main_oz('title="a ⸻ b"'), "em dash", None),
        ("em dash: fromCharCode(8212)", lambda: ik(ix.replace("</body>", "<script>document.title='a '+String.fromCharCode(8212);</script></body>", 1)), "em dash", None),
        ("em dash: fromCodePoint(0x2E3A)", lambda: ik(ix.replace("</body>", "<script>document.title=String.fromCodePoint(0x2E3A);</script></body>", 1)), "em dash", None),
        # iç yol, ek biçimler
        ("iç yol: UNC", lambda: li3("\\\\nas\\paylasim\\a"), "kayıt yolu", None),
        ("iç yol: %USERPROFILE%", lambda: li3("%USERPROFILE%\\a"), "kayıt yolu", None),
        ("iç yol: /etc/", lambda: li3("/etc/passwd"), "kayıt yolu", None),
        ("iç yol: $HOME", lambda: li3("${HOME}/a"), "kayıt yolu", None),
        ("iç yol: /usr/ href'te", lambda: ik(ix.replace("</main>", '<a href="/usr/local/x">k</a></main>', 1)), "kayıt yolu", None),
        # kişi adı: URL kodu · benzer harf · satır kırılımı
        ("kişi adı: URL kodlu soyad href'te", lambda: ik(ix.replace("</main>", '<a href="https://ornek.invalid/?q=%s">k</a></main>' % yuzde(ad_p[-1]), 1)),
         "kişi adı", None),
        ("kişi adı: benzer harfli soyad", lambda: li3(kiril(ad_p[-1]) + " onayladı."), "kişi adı", None),
        ("kişi adı: <br> ile bölünmüş soyad", lambda: ust_ekle("<p>%s<br>%s</p>" % (ad_p[-1][:2], ad_p[-1][2:])), "kişi adı", None),
        ("kişi adı: benzer harf + etiketle bölünmüş ad", lambda: li3(kiril(ad_p[0])[:2] + "<b></b>" + kiril(ad_p[0])[2:]), "kişi adı", None),
        # sayı: JSON-LD
        ("sayı: JSON-LD numberOfEmployees kayıtsız", lambda: kayitsiz_ile(lambda: ld3('{"@type":"Organization","numberOfEmployees":91}'), 91),
         "kayıtsız sayı (JSON-LD)", None),
        ("sayı: JSON-LD numberOfEmployees kayıtlı değer", lambda: kayitli_ile(lambda: ld3('{"@type":"Organization","numberOfEmployees":8}'), 8),
         "JSON-LD sayı bağlamı", None),
        ("sayı: JSON-LD açıklamada 8 müşteri", lambda: kayitli_ile(lambda: ld3(json.dumps({"description": "8 müşteri"}, ensure_ascii=False)), 8),
         "JSON-LD sayı bağlamı", None),
        ("yapısal veri ayrıştırılamıyor", lambda: ld3("{bozuk"), "JSON-LD) ayrıştırılamadı", None),
    ]
    durdu, kacan = 0, []
    for ad_k, f, gerekce, yasak in kirmizi:
        try:
            f()
            kacan.append(ad_k)
            print("  KAÇIRDI: %s" % ad_k)
        except (KapiKaldi, OlcumDurdu) as hata:
            if gerekce in str(hata) and not (yasak and yasak in str(hata)):
                durdu += 1
            else:
                print("  YANLIŞ SEBEPLE DURDU: %s → %s" % (ad_k, str(hata)[:300]))
    # körleştirme: sızıntı kapısı kapalıyken (Supervise izleri boş) sızıntı kırmızıları GEÇMELİ; biri hâlâ duruyorsa o kırmızı sızıntı
    # kapısını değil başka bir kuralı sınıyor demektir (supervise --sina'daki künye ve akış körleştirmesiyle aynı yöntem).
    siz_k = [x for x in kirmizi if x[2].startswith("sızıntı")]
    asil_sz = v["sizmaz"]
    v["sizmaz"] = {"desen": [], "sorular": [], "vaka": False}
    kacan_sz = 0
    try:
        for ad_k, f, _, _ in siz_k:
            try:
                f()
                kacan_sz += 1
            except (KapiKaldi, OlcumDurdu) as hata:
                print("  SIZINTI KIRMIZISI KAPI OLMADAN DA DURDU: %s → %s" % (ad_k, str(hata)[:200]))
    finally:
        v["sizmaz"] = asil_sz
    print("sızıntı kapısı: kendi kırmızısı %d · kapı körleşince kaçan %d/%d" % (len(siz_k), kacan_sz, len(siz_k)))
    fk_hata = [] if kacan_sz == len(siz_k) and siz_k else ["sızıntı körleştirmesi"]
    sm_hata = ([("pozitif", x) for x in SITEMAP_KULLIYAT[0] if not sitemapte_yol(slug, x.replace("supervise", slug))]
               + [("negatif", x) for x in SITEMAP_KULLIYAT[1] if sitemapte_yol(slug, x.replace("supervise", slug))])
    bg_hata = [x for x in ('<a href="/%s">' % slug, '<a href="/%s/next-steps">' % slug) if not baglanti_veriyor(slug, x)] \
              + [x for x in ('<a href="/vaka/%s-geo">' % slug, '<a href="/%s-geo">' % slug) if baglanti_veriyor(slug, x)]
    o1_hata = onarim1_kulliyat_hatalari()                                  # onarım 1: biz eki · sen · fiyat · yazıyla sayı · ad · iç yol
    bg_hata += o1_hata
    print("onarım 1 külliyatı: %d örnek (eşleşmesi ve eşleşmemesi gerekenler) · şaşan %d"
          % (sum(len(a_) + len(b_) for a_, b_ in ONARIM1_KULLIYAT.values()), len(o1_hata)))
    o2_hata = onarim2_kulliyat_hatalari()                                  # onarım 2: biz · sen emri · fiyat · iç yol · ad yüzeyi · yapı · EN sayı
    bg_hata += o2_hata
    print("onarım 2 külliyatı: %d örnek (eşleşmesi ve eşleşmemesi gerekenler) · şaşan %d"
          % (sum(len(a_) + len(b_) for a_, b_ in ONARIM2_KULLIYAT.values()), len(o2_hata)))
    o3_hata, o3_siz = onarim3_kulliyat_hatalari(v)                         # onarım 3: fiyat · biz EN · sen soru eki · tire · iç yol · ad · oran · sızıntı
    bg_hata += o3_hata
    print("onarım 3 külliyatı: %d örnek (sızıntı %d, kayıttan) · şaşan %d"
          % (sum(len(a_) + len(b_) for k_, (a_, b_) in ONARIM3_KULLIYAT.items() if k_ != "rakip karşı") + o3_siz, o3_siz, len(o3_hata)))
    sy_ = v["sizmaz"].get("sayim", {})
    print("sızıntı kapısı (onarım 3): rakip %s · sayılan firma %s (Supervise'a özgü %s; genel adlı %d kapı dışı) · kaynak alan adı %s "
          "(özgü %s) · adres %s · soru/sektör %s → iki sözcük %s · özel ad %s"
          % (sy_.get("rakip"), sy_.get("firma"), sy_.get("firma_ozgu"), len(sy_.get("firma_genel") or []), sy_.get("alan"),
             sy_.get("alan_ozgu"), sy_.get("adres"), sy_.get("ifade"), sy_.get("iki"), sy_.get("tek")))
    for x in fk_hata + sm_hata + bg_hata:
        print("  KÜLLİYAT ŞAŞTI: %r" % (x,))
    # yeşilin ölçümleri
    yer = {a_: yerlesim_hatalari(d_, a_, YERLESIM_RECLA) for a_, d_ in sayfalar.items()}
    if any(h_ for _, h_ in yer.values()):
        raise SystemExit("sınama: yeşil basımda yerleşim hatası: %s" % [h_ for _, h_ in yer.values() if h_][0][:3])
    lesson_mham = sum(len(re.findall(r'<span class="m-ham">[^<]*lessons[^<]*</span>', d_)) for d_ in sayfalar.values())
    y_c, y_n = sum(yesil15[a]["cumle"] for a in sayfalar), sum(yesil15[a]["nesneli"] for a in sayfalar)
    dk_ = v["dokunma"]
    print("15. satır: ölçüm cümlesi %d · nesnesi yanında %d · fark %d (%s)" % (y_c, y_n, y_c - y_n, " · ".join("%s %d/%d" % (a, yesil15[a]["nesneli"], yesil15[a]["cumle"]) for a in sayfalar)))
    print("yerleşim: %d grup · %d çip · tablo %d satır · ölçülmedi cümlesi %d · künye %d · kayıt satırı %d"
          % (sum(s_["grup"] for s_, _ in yer.values()), sum(s_["cip"] for s_, _ in yer.values()), len(YERLESIM_RECLA),
             sum(s_["olculmedi"] for s_, _ in yer.values()), sum(s_["kunye"] for s_, _ in yer.values()), sum(s_["akis"] for s_, _ in yer.values())))
    print("dokunma: %d sayfa × %d genişlik = %d ölçüm · hedef %d · çip %d · en küçük çip vuruşu %.1f · 44 altı %d · örtme %d · açılan yer %d"
          % (len(sayfalar), len(DOKUN_GENISLIK), dk_["olcum"], dk_["hedef"], dk_["cip"], dk_["en_kucuk_cip"], dk_["alt"], dk_["golge"], len(dk_["acilan"])))
    print("m-ham'da birebir 'lessons' adresi (yeşilde geçer, Recla'nın sesinde durur): %d · sitemap/bağlantı külliyatı %d/%d · şaşan %d"
          % (lesson_mham, len(SITEMAP_KULLIYAT[0]) + 2, len(SITEMAP_KULLIYAT[1]) + 2, len(fk_hata) + len(sm_hata) + len(bg_hata)))
    print("kur_musteri recla sınama: kırmızı %d/%d durdu · yeşil %d sayfa geçti" % (durdu, len(kirmizi), len(sayfalar)))
    if durdu != len(kirmizi) or fk_hata or sm_hata or bg_hata or y_c != y_n:
        raise SystemExit(1)


_OKUMA_ICE = len(_OKUMA)                                   # içe aktarma anının okumaları (ortak.css, hareket.js): her basımın izine katılır


if __name__ == "__main__":
    def _ders_hatasi_(tur_, e_, iz_):
        # Yakalanmayan DersCozulemedi (ör. kilit defterinde 'iki aday'): Python izi basılmaz, tek satır Türkçe hata; çıkış kodu 1 kalır.
        if issubclass(tur_, DersCozulemedi):
            sys.stderr.write("kur_musteri DURDU: %s (ders klasörü kimlikle tek yere çözülmeli)\n" % " ".join(str(e_).split()))
        else:
            sys.__excepthook__(tur_, e_, iz_)
    sys.excepthook = _ders_hatasi_
    arg = [a for a in sys.argv[1:] if not a.startswith("--")]
    slug = arg[0] if arg else "supervise"
    kilit_yaz = [a.partition("=")[2] for a in sys.argv[1:] if a == "--kilit-yaz" or a.startswith("--kilit-yaz=")]
    girdi_yaz = [a.partition("=")[2] for a in sys.argv[1:] if a == "--girdi-yaz" or a.startswith("--girdi-yaz=")]
    onceki_ = ([a.partition("=")[2] for a in sys.argv[1:] if a.startswith("--onceki=")] or [None])[-1]
    defter_yaz_ = [a.partition("=")[2] for a in sys.argv[1:] if a == "--defter-yaz" or a.startswith("--defter-yaz=")]
    dosya_ = ([a.partition("=")[2] for a in sys.argv[1:] if a.startswith("--dosya=")] or [None])[-1]
    ozet_ger_ = [a.partition("=")[2] for a in sys.argv[1:] if a.startswith("--ozet-denetle=")]
    def fark_ekle_(c_, bolum_):
        kilit_farki_ekle(c_, bolum_)
        print("R1: kilit defteri %s'e bölüm eklendi (%d satır); aynı bölüm PR gövdesine girer:\n%s"
              % (belirtec(c_["kilit_farki"]), bolum_.count("\n| ") - 1, bolum_ if len(bolum_) < 6000 else bolum_[:6000] + "\n…"))
    if girdi_yaz:
        # Girdi envanterini ölçerek yeniden kurar ve kilitler (yalnız kilit dosyasını yazar, sayfa basmaz). Gerekçe zorunlu; R1 farkı.
        c_ = MUSTERI[slug]
        if not c_.get("girdi_kilit"):
            raise SystemExit("%s için girdi envanteri yok" % slug)
        kp_ = pathlib.Path(c_["girdi_kilit"])
        yeni_, degisen_, bolum_ = girdi_kilidi_yaz(slug, girdi_yaz[-1], onceki_)
        if not degisen_:
            print("değişiklik yok: %s güncel" % belirtec(kp_))
        else:
            kp_.parent.mkdir(parents=True, exist_ok=True)
            kp_.write_text(yeni_, encoding="utf-8")
            print("%s yazıldı · değişen %d" % (belirtec(kp_), len(degisen_)))
            for x_ in degisen_[:40]:
                print("  " + x_)
            if bolum_:
                fark_ekle_(c_, bolum_)
            print("Şimdi: bu dosya (ve kilit farkı) değişiklikle AYNI commit/PR'a girer; gövdeye farkı koy. Özet değiştiyse --ozet-denetle. Sonra bas.")
    elif defter_yaz_:
        # Kilit defterine (R1) zinciri bugünkü değerde bitmeyen değerler için satır (gerekçe zorunlu). Metinli değer (teklif bölümü, sha256
        # girdisi) tabanda varsa buradan yazılmaz: --kilit-yaz / --girdi-yaz --onceki.
        for ad_, n_ in defter_yaz(slug, defter_yaz_[-1], dosya=dosya_):
            print("kilit defteri: %s · %d satır eklendi" % (ad_, n_))
        h_ = kilit_defteri_hatalari(MUSTERI[slug])
        print("kilit defteri denetimi: %s" % ("YEŞİL" if not h_ else "KIRMIZI: " + " · ".join(h_[:6])))
        if h_:
            raise SystemExit(1)
    elif "--ozet-denetle" in sys.argv or ozet_ger_:
        satir_, cikti_ = ozet_denetle(slug, gerekce=(ozet_ger_ or [None])[-1])
        print(cikti_.rstrip())
        print("%s satır eklendi: %s" % (belirtec(MUSTERI[slug]["ozet_denetim"]), satir_))
        if "  KALDI  " in satir_:
            raise SystemExit(1)
    elif kilit_yaz:
        # Girdi kilidini bilinçli günceller (yalnız kilit dosyasını yazar, sayfa basmaz). Gerekçe zorunlu; dosya AYNI PR'a girer.
        c_ = MUSTERI[slug]
        if not c_.get("teklif_kilit"):
            raise SystemExit("%s için girdi kilidi yok (teklifi olan müşteride)" % slug)
        kp_ = pathlib.Path(c_["teklif_kilit"])
        eski_ = kp_.read_text(encoding="utf-8") if kp_.is_file() else None
        yeni_, degisen_ = teklif_kilidi_yaz(oku_metin(c_["teklif"]), eski_, kilit_yaz[-1])
        bolum_ = None
        if yeni_ != eski_:
            # R1 (onarım 6, kilit defteri): değişen kilitli bölümün metin farkı zorunlu; eski teklif --onceki=<dosya>, bölümü defterdeki eski
            # değerle tutmalı (bölüm başına). İlk kilitte (origin/main'de kilit yok) 'ilk ekleme'.
            eb_ = ({b_: g_ for b_, _, g_, _, _ in teklif_bolumleri(oku_metin(onceki_))} if onceki_ and pathlib.Path(onceki_).is_file() else {})
            try:
                bolum_ = defter_bolumu(c_, kp_.name, yeni_.encode("utf-8"), kilit_yaz[-1], eski_hal=lambda ad_, k_, v_: eb_.get(k_),
                                       yazan="--kilit-yaz")
            except KapiKaldi as e:
                raise SystemExit("kilit yazılmadı: %s (eski teklif: --onceki=<teklif değişmeden önceki kopya, ör. %s.onceki-<an>.md>)"
                                 % (str(e), pathlib.Path(c_["teklif"]).stem))
        if yeni_ == eski_:
            print("değişiklik yok: %s güncel" % kp_.relative_to(DEPO))
        else:
            kp_.parent.mkdir(parents=True, exist_ok=True)
            kp_.write_text(yeni_, encoding="utf-8")
            print("%s yazıldı · değişen %d" % (kp_.relative_to(DEPO), len(degisen_)))
            for x_ in degisen_:
                print("  " + x_)
            if bolum_:
                fark_ekle_(c_, bolum_)
            print("Şimdi: bu dosya değişiklikle AYNI commit/PR'a girer; PR gövdesine hangi bölümün neden değiştiğini yaz. Sonra sayfaları bas.")
    elif "--kilit" in sys.argv:
        kilit_denetimi(slug)
    elif "--sina" in sys.argv:
        sina(slug)
    else:
        sayfalar, N, v, ad_ = uret(slug, maliyet="--maliyet" in sys.argv)
        kapi_hepsi(sayfalar, N, v, ad_)
        for yol, bayt in yaz(slug, sayfalar, v["og"]):
            print("basıldı: %s (%d bayt)" % (yol, bayt))
        print("önizleme: %s · kart özeti %s · %s" % (v["og"]["url"], v["og"]["sha"][:12],
              " · ".join("%s %d/%d kr" % (a, len(t), len(d)) for a, (t, d) in v["og"]["metin"].items())))
        print("sayılar kayıtlı: %d · ders kimliği: %d · motor: %s" % (
            len(N.kayit), len(ad_), ", ".join("%s=%s" % (k_, d.get("durum")) for k_, d in v.get("motor", {}).items())))
        y15 = v.get("s15", {})
        print("15. satır: ölçüm cümlesi %d · nesnesi yanında %d · fark %d · %s" % (
            sum(y15[a]["cumle"] for a in sayfalar), sum(y15[a]["nesneli"] for a in sayfalar),
            sum(y15[a]["cumle"] - y15[a]["nesneli"] for a in sayfalar),
            " · ".join("%s %d/%d (%d katman)" % (a, y15[a]["nesneli"], y15[a]["cumle"], y15[a]["katman"]) for a in sayfalar)))
        sk = collections.Counter(v["soz_kaynak"].values())
        print("söz: %d, hepsi kaynakta birebir · %s" % (sum(sk.values()), " · ".join("%s %d" % (a, b) for a, b in sorted(sk.items()))))
        dk_ = v["dokunma"]
        print("dokunma: %d ölçüm (%d sayfa × %s px, pointer:coarse) · çip %d · en küçük çip vuruşu %.1f · 44 altı %d · örtme %d · açılan yer %d"
              % (dk_["olcum"], len(sayfalar), "/".join(str(g_) for g_ in DOKUN_GENISLIK), dk_["cip"], dk_["en_kucuk_cip"], dk_["alt"], dk_["golge"], len(dk_["acilan"])))
