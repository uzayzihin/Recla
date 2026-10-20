# -*- coding: utf-8 -*-
"""Robot hareketi toplayıcısı: /robots "Canlı hareket" bölümünün ve /robots/hareket sayfasının verisi.

NEDEN (kullanıcı 24 Eyl 19:4x, birebir): "recla.app/robots sayfasi neden calismiyor, yani sayfa aciliyor ama aktif
calismiyor robotlar tonlarca is yapti, neden kanitlamiyorsun aktif". Ölçüm (Bilinc/recla/kararlar-24eyl/robots-canli/
OLCUM.md): /robots 24 Eyl 10:02'de basılıp donmuş; sayfada veri yolu yok (fetch 0), CSP connect-src 'self'.

NE YAPAR: beş kaynaktan hareketi okur, her hareketi SABİT SÖZLÜKTEN bir satıra çevirir. Serbest metin yalnız konuşma özeti:
  git      main'e birleşmeler (PR numarası + robot mu insan mı; konu satırı BASILMAZ)
  kayit    $/Robotlar/<robot>/kayit/* (denetçi hükmü · robot görevi · öz-denetim · yayın bekçisi · iş kaydı)
  n8n      son 7 günün akış çalışmaları (salt okuma, public API; akış adı BASILMAZ, sabit etikete eşlenir)
  konusma  şef konuşmasının tek cümlelik hareketleri (gizlilik süzgecinden geçen ozet; aşağıda H1)
  events   ████ Supabase events satırları ölçülemedi: kasada service yolu yok (supabase-db), anon RLS [] döner.
Satır alanları (BEYAZ LİSTE): id (sha1, basılmaz) · zaman · robot · tur · sonuc · pr · sure_sn · kanit_yolu · kaynak · etiket ·
sahip · ozet. Her alan ya sayı ya ISO zaman ya da aşağıdaki kümelerden biri; ozet yalnız konuşma satırında ve yalnız süzgeçten
geçmişse dolu. Dal · sha · dizin adı · görev metni · model · maliyet · müşteri adı · e-posta · jeton · akış adı hiçbir alana
yazılmaz; KAPI bunu ölçer (kırmızı örneklerle, --sina).

  python3 tools/kur/hareket.py --kuru            topla + kapı, özet + ilk 12 satır (yazma YOK, ağ yalnız n8n GET)
  python3 tools/kur/hareket.py --kuru --json     aynı, tüm paket JSON olarak stdout'a (sürüm 1; --surum 2 ile sahip + ozet)
  python3 tools/kur/hareket.py --anlik <yol>     sayfaların basılı son durumu (tools/kur/hareket-son.json) yazılır
  python3 tools/kur/hareket.py --sahip-anlik <sahip> <yol>
                                                 /<sahip>/hareket.json'un cevabıyla aynı biçim (yerel önizleme ve sınama)
  python3 tools/kur/hareket.py --kuru --json --surum 3
                                                 --gonder'in BOŞ defterle göndereceği paketlerin hepsi: {"paketler": [ana, ajan…]}
  python3 tools/kur/hareket.py --tam-anlik <yol>  /robots/hareket-tam.json'un cevabıyla aynı biçim (görünürlük + ajan bölümü)
  python3 tools/kur/hareket.py --ajan-yayin <yol[.gz]>
                                                 bütün ajan koşuları, bütün adımlarıyla (yayının ölçüsü; önce kapılar, sonra yazım)
  python3 tools/kur/hareket.py --ajan-kanit <yol> İÇ kanıt: kimlik → oturum · ajan · üst ajan (yayına çıkmaz, depoya girmez)
  python3 tools/kur/hareket.py --gonder          paketi n8n webhook'una POST eder (YALNIZ şef/launchd; kasa.sh ile)
  python3 tools/kur/hareket.py --sina            kırmızı (müşteri adı · e-posta · jeton · yol · dal · sha içeren sahte
                                                 kayıt → çıktıda 0; satıra sızdırılan iz → KAPI durur; gizlilik süzgeci) + yeşil
  python3 tools/kur/hareket.py --sozluk-json     etiket sözlüğü (0078 + 0082 migration'larının tohumuyla eşliği test ölçer)
  python3 tools/kur/hareket.py --kuru [--dis-yok] sınıf sayaçları (0088) dahil: kuru çıktının "SINIF" bölümü; --dis-yok ya da
                                                 RECLA_HAREKET_DIS=0: gh (dağıtım · PR · olay) okunmaz
  python3 tools/kur/hareket.py --kuru --json --surum 4
                                                 sürüm 4 paketleri: ana (+ ilk 5000 sınıf sayacı) · kalan sayaç paketleri · ajan

n8n salt okuma için N8N_API_KEY ortamda olmalı (kasa.sh n8n-api -- …); yoksa n8n kaynağı ATLANIR ve özet bunu söyler.
Gönderim için RECLA_HAREKET_SIR (kasa.sh robot-hareket; şef kurar) + isteğe bağlı RECLA_HAREKET_URL.

ONARIM (24 Eyl 20:5x, PR #60 sınayıcı GEÇTİ sonrası; kullanıcı "Authenticity - True Power", 01-DURUM 24 Sep 19:49):
  D1 SINAMA AYRI: n8n'de 7 günün 291 çalışmasının 76'sı adında SINAMA taşıyan akışta, 174'ü sonradan değiştirilmiş ("-eski")
     sürümde (ölçüm 24 Eyl 20:5x: İşletme Teşhisi'nin 90 çalışmasının hepsi -eski sürümde, 80'i python/curl istemcisinden,
     yani tarayıcıdan değil betikten; gerçek iş olarak kalan 41: 5 akışın bugünkü sürümü). Bunlar
     tur="sinama" alır (etiket akis_sinama · akis_eski_surum); sayfanın "hareket" sayısına GİRMEZ, ayrı sayaçta yazılır.
     Sınıf yalnız akış ADINDAN: akış gövdesi (includeData) okunmaz.
  D2 PENCERE: pakete yalnız son PENCERE_GUN (30) günün satırı girer, en çok PAKET_UST (4000); 0078 5000'den büyük paketi
     reddeder. Eski satırlar veritabanında kalır (upsert), yalnız yeniden gönderilmez. Gelecek zamanlı satır da atılır.
  D3 BOZUK KAYIT: bir kaydın okunamaması ya da kural dışı alanı TOPLAYICIYI DURDURMAZ: o kayıt atlanır, sayacı özette.
     Kök dizin okunamazsa (ör. launchd'nin ~/Documents izni yok) yine DURUR: yarım paket "canlı" gösterilmez.
  D5 BOŞ PAKET gönderilmez (0078 de boş paketle nabzı tazelemez).

H1 · KONUŞMA KAYNAĞI + H2 · SAHİP (25 Eyl, fiş Bilinc/recla/kararlar-25eyl/HAREKET-KAYNAKLARI.md:137-138; kullanıcı 25 Eyl 16:43
"tum bu sureci logluyorsun di mi calisan robotlar ve sistemlerde gozukecek"):
  konusma  Bilinc/orkestra/konusma/hareket-konusma.jsonl (şef oturumlarının okuyucu çıktısı: zaman · tek cümle ozet · tür). Satır
           yalnız kanıt eşi (hareket-konusma-kanit.jsonl, aynı sıra ve zaman) varsa alınır; kanıt dosyası YAYINA ÇIKMAZ, yalnız
           eşleşme sayılır. Serbest metin yalnız bu kaynakta ve yalnız "ozet" alanında: GİZLİLİK SÜZGECİ (ozet_suz) kişi adı ·
           e-posta · adres · telefon · fiyat · araç adı geçen satırı yayına çıkarmaz, sebebiyle sayar; yayın kuralları da aynı
           süzgeçte (kaynak adı · eski tabir · sır · iç iz · müşteri adı · biçim), çünkü sayfa kapıları bunlarda basımı durdurur.
           Aynı (zaman, ozet) iki kez gelirse tek satır (tekrar sayılır). Konuşma kaydı "hareket" sayısına GİRMEZ, ayrı sayılır
           (konusma24 · konusma7): bir birleşme hem git satırı hem konuşma satırı olabilir, iki kez sayılmaz.
  sahip    her satırın portalı: adında (kayıt dizini · dal · akış adı) müşteri kısa adı geçen satır o müşterinindir (SAHIP),
           öteki her satır ve bütün konuşma satırları Recla'nındır. /<sahip>/working-robots yalnız kendi satırını okur.
  sürüm 2  paket sahip + ozet + kaynak durumu taşır; veritabanı yazıcısı sürüm 2'yi 0082 ile öğrenir. Toplayıcı yazıcının
           sürümünü okuyucudan yoklar (yazici_surumu); 0082 uygulanmadıysa sürüm 1 gider (konuşma satırı gitmez, bu yazılır).
  Kurulmamış kaynak "0" değil "kurulmadi" diye yazılır (XJUqWH34:15 "I don't recommend any of you pretend that something
  is implemented when it isn't.").

SINIF SAYAÇLARI (27 Eyl, 0088; 29-HAREKET-ANAYASASI §2; kullanıcı 27 Eyl 16:09 "sadece uretilen hareket olamaz her sey hareket"):
  ana oturum ve alt ajan dökümlerinin her araç çağrısı sonucuyla eşlenir, tools/kur/hareket_sinif.py sınıflar (H1 okunan · H2 ölçülen
  · H3 denenen · H4 reddedilen/başarısız + ret türü · H5 yapılan · H6 üretilen · H9 iletilen · H10 gelen · H11 devredilen · H12
  tetiklenen · H13 bekleyen · H14 kapatılan · H15 yarım · H18 yayınlanan · H25 harcanan jeton · H26 kodlanan satır); dış kaynaklar
  (dağıtım · depo PR/olay · n8n · toplayıcı günlüğü · git) aynı sayaca. Pakete YALNIZ sayı · sınıf · araç kodu · oturum kısa kimliği ·
  gün gider (sinif_kapisi; --sina S7 sızıntı sınaması). git birleşmesi --first-parent ile: dala main'in alınması "dal_esitleme".

AJAN KAYNAĞI + GÖRÜNÜRLÜK (25 Eyl, 0083; kullanıcı 25 Eyl, birebir: "sen neden robotlari sistemleri yok sayiyior log
vermiyorsun robots/hareket sayfasinda da eksik her sey" · "recla app tum musterilerde olur, tum musteriler de /recla da olur,
ama bir baska musteri bir baska musteride olmaz" · "I said Authenticity is True Power."; ölçüm 25 Eyl: 1.478 alt ajan koşusu,
125 iş akışı, hareket defterinde 0):
  ajan     ~/.claude/projects/*/<oturum>/subagents/agent-*.meta.json (+ workflows/wf_*/ ve journal.jsonl) ve eşi agent-*.jsonl.
           Her koşu bir satır: robot = ROL (açıklamadan/iş akışı etiketinden, ROL_FIIL + ROL_KALIP tablosu) · ust = açan robotun
           rolü ("reader" = Recla'nın asistan robotu; zincir meta'daki spawnDepth + toolUseId'den, kurulamazsa "belirsiz") · tus
           (şef fişi | iş akışı) · süre · araç sayısı · jeton (son model çağrısının dört kullanım alanının toplamı: görev
           panelindeki sayıyla aynı tanım; kullanım yoksa null = "ölçülemedi") · durum (bitti | durduruldu | hata | yarım) ·
           sahip · ozet (şablon cümle, ad yok) · adimlar (her araç çağrısı sırasıyla: saat ofseti · tür · kısa açıklama ya da
           "ayrıntı gizli"). Dosyalar akışla okunur, belleğe alınmaz. Bitmemiş koşu satır olmaz, sayılır (son yazımı KOSAN_DK
           dakikadan yeni olan "şu an koşan"). İç kanıt (oturum · ajan · üst ajan kimliği) yalnız toplayıcının defterinde
           (AJAN_DEFTER, yayına çıkmaz); defter aynı koşunun ikinci kez gönderilmesini de önler (yalnız yeni ya da değişen koşu).
  sahip    müşteri sözlüğü (Bilinc/recla/musteriler/*.md: şirket adı, alan adı, hitaplı kişi adları) açıklamada/dalda/proje
           adında geçen koşu o müşterinin; portalı olmayan müşteri "musteri", iki müşteri birden geçerse "musteri".
  görünürlük  müşteri portalı: sahibi Recla ya da o müşteri olan satırlar · /recla: bütün satırlar, ad izni kayıtlı değilse
           müşteri adı yerine "müşteri" · bir müşterinin satırı başka müşterinin portalında ASLA görünmez (sahip_ozet, 0083).

Kaynak izi (ham Masters, grep -F): XJUqWH34 "And you've got process proof, which is your delivery framework," ·
SJ9l98kf "That is not a pitch. That is a paper trail." · a0GjG6td "Log everything - every action auditable" ·
IcFneFCE "What we did → What we learned → Next" · zuZSOozp "AI does not reward intelligence, it rewards presence."
"""
import datetime as dt
import hashlib, json, os, pathlib, re, ssl, subprocess, sys, unicodedata, urllib.error, urllib.request

try:
    from zoneinfo import ZoneInfo
    TR_SAAT = ZoneInfo("Europe/Istanbul")
except Exception:                                   # zoneinfo yoksa sabit +03:00 (Türkiye 2016'dan beri yaz saati yok)
    TR_SAAT = dt.timezone(dt.timedelta(hours=3))

KUR = pathlib.Path(__file__).resolve().parent
DEPO = KUR.parent.parent
OLCUM_KOK = pathlib.Path(os.environ.get("RECLA_OLCUM_KOK", str(pathlib.Path.home() / "Documents" / "$")))
ROBOTLAR = OLCUM_KOK / "Robotlar"
N8N_TABAN = os.environ.get("N8N_BASE", "https://n8n.recla.app").rstrip("/")
GONDER_URL = os.environ.get("RECLA_HAREKET_URL", N8N_TABAN + "/webhook/robot-hareket")
GONDER_BASLIK = "X-Recla-Hareket"
GIT_BASLANGIC = "2026-09-17"                         # ölçüm: main'de 17 Eyl'den beri 208 commit, 39 birleşme
N8N_GUN = 7
YARIM_SAAT = 6                                      # sonuç satırı olmayan robot koşusu bu kadar saatten eskiyse "yarım"
PENCERE_GUN = 30                                    # D2: pakete yalnız bu kadar günün satırı girer
PAKET_UST = 4000                                    # D2: 0078 robot_hareket_yaz 5000'den büyük paketi reddeder
GELECEK_TOLERANS = dt.timedelta(minutes=5)          # 0078 10 dk'dan ileri zamanı reddeder; toplayıcı daha sıkı
SURUM = 1                                           # anlık dosyanın ve okuyucu cevabının biçim sürümü (alan eklendi, biçim aynı)
YAZICI_SURUM = 4                                    # paketin sürümü: 1 = 0078 · 2 = + sahip · ozet · kaynaklar (0082) · 3 = + ajan (0083)
                                                    # · 4 = + siniflar (hareket sınıf sayaçları) + yeni kaynak durumları (0088)
KONUSMA_YOL = pathlib.Path(os.environ.get("RECLA_KONUSMA", str(OLCUM_KOK / "Bilinc" / "orkestra" / "konusma" / "hareket-konusma.jsonl")))
YOKLAMA_URL = os.environ.get("RECLA_HAREKET_YOKLA", "https://recla.app/robots/hareket.json")   # yazıcı sürümü okuyucudan
AJAN_KOK = pathlib.Path(os.environ.get("RECLA_AJAN_KOK", str(pathlib.Path.home() / ".claude" / "projects")))
MUSTERI_KOK = pathlib.Path(os.environ.get("RECLA_MUSTERILER", str(OLCUM_KOK / "Bilinc" / "recla" / "musteriler")))
MUSTERI_DEFTERI = pathlib.Path(os.environ.get("RECLA_MUSTERI_DEFTERI",      # kart listesinin TEK kaynağı (28 Eyl)
                                          str(OLCUM_KOK / "Robotlar" / "motor" / "musteri_defteri.py")))
AJAN_DEFTER = pathlib.Path(os.environ.get("RECLA_AJAN_DEFTER", str(pathlib.Path.home() / ".recla" / "hareket-ajan-defter.json")))
KOSAN_DK = 5                                        # son yazımı bu kadar dakikadan yeni, bitmemiş koşu "şu an koşan"
AJAN_PAKET_BAYT = 1500000                           # ajan paketi en çok bu kadar bayt (adımlarla); aşan koşu sonraki pakete
AJAN_PAKET_SATIR = 400
ADIM_UST = 20000                                    # bir koşunun adım üst sınırı (0083 CHECK ile aynı; ölçüm 25 Eyl 19:1x: en çok 342, medyan 32)

# ——— Kümeler (0078 + 0082 migration'larının CHECK kısıtlarıyla BİREBİR; test/robot-hareket.test.mjs eşliği ölçer) ———————
ROBOT = ("organizasyon", "site", "satis", "kurulum", "musteri-bulma", "birlestirme", "yayin", "akis", "insan", "sef")
TUR = ("denetim", "ozdenetim", "kosu", "birlesme", "yayin", "akis_calismasi", "kayit", "sinama", "konusma", "ajan")
ESITLEME_ETIKET = "dal_esitleme"                    # 0088: main'in dala alınması (ikinci ebeveyn birleşmesi); PR birleşmesi DEĞİL.
                                                    # Tür "birlesme" kalır (sayfa üreticisinin tür sözlüğü değişmez, K51 sonrası
                                                    # sayfa PR'ı "birleşen değişiklik" sayacını etiketle sayar); ayrım etikette.
SINAMA_TUR = "sinama"                               # D1: bu türdeki satır "hareket" sayısına girmez, ayrı sayılır
KONUSMA_TUR = "konusma"                             # H1: konuşma kaydı da "hareket" sayısına girmez, ayrı sayılır
AJAN_TUR = "ajan"                                   # 0083: ajan koşusu da "hareket" sayısına girmez, ayrı sayılır (rol başına)
SONUC = ("gecti", "kaldi", "eksik", "sapti", "basarili", "hata", "bekliyor", "yarim", "kaydedildi")
AJAN_SONUC = ("bitti", "durduruldu", "hata", "yarim")   # 0083: ajan koşusunun durumu (hata/yarım SONUC'ta da var)
KAYNAK = ("git", "kayit", "akis", "konusma", "ajan")   # "n8n" değil: araç adı pakette 0 (YASAK)
# H2 + 0083: portal kısa adları. "recla" = Recla'nın kendi işi · "musteri" = portalı olmayan (ya da iki müşteriye birden ait) müşteri
# işi: yalnız /recla'da "müşteri" diye görünür, hiçbir müşteri portalına düşmez.
MUSTERI_SAHIP = ("supervise",)                      # portalı olan müşteriler (0083 robot_hareket_musteri tohumu ile aynı)
GENEL_MUSTERI = "musteri"
SAHIP = ("recla",) + MUSTERI_SAHIP + (GENEL_MUSTERI,)
KANIT = ("/robots", "/robots/hareket", "/robots/organizasyon/log", "/robots/site/log", "/robots/satis/log",
         "/robots/kurulum/log", "/robots/musteri-bulma/log")
KAYIT_ROBOT = ("organizasyon", "site", "satis", "kurulum", "musteri-bulma")

# Etiket sözlüğü: kod → (TR, EN). Sayfada basılan TEK iş metni budur. Tohum 0078'de; eklenen kod önce migration'a girer.
ETIKET = {
    "denetim_fis":          ("değişikliği fişiyle karşılaştırdı", "checked a change against its brief"),
    "ozdenetim":            ("öz-denetim raporu", "self-audit report"),
    "site_olcum":           ("canlı site ölçümü", "live site measurement"),
    "robot_gorev":          ("bir görevi koştu", "ran a task"),
    "satis_teklif":         ("teklif taslağı", "proposal draft"),
    "satis_gorusme":        ("görüşme hazırlığı", "call preparation"),
    "satis_karne":          ("görüşme karnesi", "call scorecard"),
    "satis_prova":          ("görüşme provası", "call rehearsal"),
    "geo_teshis":           ("yapay zekâ aramalarında görünürlük teşhisi", "visibility check in AI search"),
    "aday_arama":           ("müşteri adayı arama", "prospect search"),
    "yayin_esit":           ("canlı site son sürümle eşit", "the live site matches the latest version"),
    "yayin_bekliyor":       ("yeni sürüm canlıya kuruluyor", "a new version is being deployed"),
    "birlesme_robot":       ("testler yeşil, denetçi onayladı, birleştirdi", "tests green, auditor approved, merged"),
    "birlesme_insan":       ("değişiklik birleşti", "change merged"),
    "is_kaydi":             ("iş kaydı yazıldı", "work record written"),
    "akis_teshis_formu":    ("teşhis formu işlendi", "diagnosis form processed"),
    "akis_isletme_teshisi": ("işletme teşhisi hazırlandı", "business diagnosis prepared"),
    "akis_sesli_ozet":      ("sesli görüşme özeti yazıldı", "voice call summary written"),
    "akis_sesli_randevu":   ("sesli asistan boş saatlere baktı", "voice assistant checked open slots"),
    "akis_sesli_gorusme":   ("sitede sesli görüşme", "voice call on the site"),
    "akis_sinama":          ("akış sınaması · gerçek iş sayılmaz", "flow test · not counted as real work"),
    "akis_eski_surum":      ("akışın sonradan değiştirilen sürümü · gerçek iş sayılmaz",
                             "a flow version replaced later · not counted as real work"),
    "akis_randevu":         ("takvimden randevu kaydı", "booking from the calendar"),
    "akis_test_sayfasi":    ("test sayfası cevabı kaydedildi", "test page answer recorded"),
    "akis_takip":           ("sabah takip taslakları", "morning follow-up drafts"),
    "akis_yeniden_deneme":  ("bekleyen mesajları yeniden deneme", "retrying queued messages"),
    "akis_eposta_giden":    ("e-posta gönderimi", "email sending"),
    "akis_eposta_gelen":    ("gelen e-posta işlendi", "incoming email processed"),
    "akis_eposta_teslim":   ("e-posta teslim olayı", "email delivery event"),
    "akis_aday_arama":      ("aday arama akışı", "prospect search flow"),
    "akis_aday_dogrulama":  ("aday bilgisi doğrulama", "prospect detail check"),
    "akis_mesaj_gelen":     ("gelen mesaj işlendi", "incoming message processed"),
    "akis_mesaj_giden":     ("mesaj gönderimi", "message sending"),
    "akis_komut":           ("komut paneli", "command panel"),
    "akis_diger":           ("bir otomasyon akışı çalıştı", "an automation flow ran"),
    # H1 (0082 tohumu): konuşma satırının türü. Satırın asıl metni süzgeçten geçen ozet; etiket yalnız türünü söyler.
    "konusma_is":           ("konuşmada yapılan iş", "work done in the conversation"),
    "konusma_duzeltme":     ("konuşmada düzeltme", "fix made in the conversation"),
    "konusma_hata":         ("konuşmada bulunan hata", "error found in the conversation"),
    "konusma_karar":        ("konuşmada karar", "decision made in the conversation"),
    "konusma_olcum":        ("konuşmada ölçüm", "measurement made in the conversation"),
    "konusma_ogrenme":      ("konuşmada öğrenilen", "learned in the conversation"),
    # 0083 tohumu: ajan koşusu. Satırın asıl metni rol (ROL_AD) + üst robot + şablon özet; etiket yalnız türünü söyler.
    "ajan_kosusu":          ("ajan koşusu", "agent run"),
    # 0088 tohumu: main'e birleşen dalın içinde, main'in o dala alınması (tarama B #8: 84 birleşmenin 25'i buydu, "insan birleştirdi"
    # diye sayılıyordu). Gerçek iştir (dal eşitlendi) ama PR birleşmesi değildir: etiketi ayrı, satır kimliği aynı (güncellenir).
    "dal_esitleme":         ("dal ana sürümle eşitlendi", "branch synced with main"),
}

# ——— 0083 · ajan koşusu: rol tablosu (robot = rol) ——————————————————————————————————————————————————————————————————————
# kod → (TR ad, TR tamlayan eki almış hâl, EN ad). Sayfa "<Rol> · <üstün tamlayanı> asistan robotu" basar: "Kaynak okuyucu ·
# Recla'nın asistan robotu", "Kanıt toplayıcı · envanter ajanının asistan robotu". Kullanıcı kuralı (25 Eyl): bir robotun açtığı
# her ajan o robotun asistan robotudur; rol adında "ders okuyucu" geçiyorsa yayındaki karşılığı "kaynak okuyucu".
ROL_AD = {
    "kaynak-okuyucu":  ("kaynak okuyucu", "kaynak okuyucunun", "source reader"),
    "soguk-okur":      ("bağımsız soğuk okur", "bağımsız soğuk okurun", "independent cold reader"),
    "yazim":           ("yazım ajanı", "yazım ajanının", "writing agent"),
    "birlestirici":    ("birleştirici", "birleştiricinin", "merger"),
    "denetci":         ("denetçi", "denetçinin", "auditor"),
    "curutucu":        ("çürütücü", "çürütücünün", "refuter"),
    "sinayici":        ("sınayıcı", "sınayıcının", "tester"),
    "is-akisi":        ("iş akışı ajanı", "iş akışı ajanının", "workflow agent"),
    "kod":             ("kod ajanı", "kod ajanının", "code agent"),
    "olcum":           ("ölçüm ajanı", "ölçüm ajanının", "measurement agent"),
    "arastirma":       ("araştırma ajanı", "araştırma ajanının", "research agent"),
    "sayfa-okuyucu":   ("sayfa okuyucu", "sayfa okuyucunun", "page reader"),
    "konusma-okuyucu": ("konuşma okuyucu", "konuşma okuyucunun", "conversation reader"),
    "kanit-toplayici": ("kanıt toplayıcı", "kanıt toplayıcının", "evidence collector"),
    "envanter":        ("envanter ajanı", "envanter ajanının", "inventory agent"),
    "tasarim":         ("tasarım ajanı", "tasarım ajanının", "design agent"),
    "planlama":        ("planlama ajanı", "planlama ajanının", "planning agent"),
    "genel":           ("genel ajan", "genel ajanın", "general agent"),
}
ROL = tuple(ROL_AD)
UST_AD = {"reader": ("Recla", "Recla'nın", "Recla"), "belirsiz": ("üstü belirsiz", "üstü belirsiz", "parent unknown")}
UST = tuple(UST_AD) + ROL                           # ust alanı: açan robotun rolü; "reader" = şefin kendisi
TUS = ("sef_fisi", "is_akisi")                      # K3 "tuş" = tetik türü: şefin fişiyle açılan ajan · iş akışının ajanı
TUS_AD = {"sef_fisi": ("lider robot fişi", "lead robot's brief"), "is_akisi": ("iş akışı", "workflow")}
ADIM_TUR = ("komut", "okuma", "yazma", "arama", "alt_ajan", "tarayici", "rapor", "diger")
ADIM_AD = {"komut": ("komut", "command"), "okuma": ("okuma", "read"), "yazma": ("yazma", "write"), "arama": ("arama", "search"),
           "alt_ajan": ("alt ajan", "sub-agent"), "tarayici": ("tarayıcı", "browser"), "rapor": ("rapor", "report"),
           "diger": ("diğer araç", "other tool")}
# Araç adı → adım türü (araç adı YAYINA ÇIKMAZ, yalnız tür). Açıklama yalnız komutta (Bash "description") ve alt ajanda (Agent
# "description"); öteki araçlarda adımın metni türün adıdır (kullanıcı kuralı 25 Eyl).
ARAC_ADIM = {"Bash": "komut", "BashOutput": "komut", "KillShell": "komut", "PowerShell": "komut",
             "Read": "okuma", "NotebookRead": "okuma",
             "Edit": "yazma", "Write": "yazma", "MultiEdit": "yazma", "NotebookEdit": "yazma",
             "Grep": "arama", "Glob": "arama", "LS": "arama", "WebSearch": "arama", "WebFetch": "arama", "ToolSearch": "arama",
             "Agent": "alt_ajan", "Task": "alt_ajan", "Workflow": "alt_ajan",
             "StructuredOutput": "rapor"}
ARAC_ACIKLAMALI = ("Bash", "Agent", "Task")
# Rol kuralı (Kural tablosu betikte açık: kullanıcı 25 Eyl). Önce ROL_FIIL: iş akışı etiketinin öneki (":"den önce) ve iş akışı
# evresi, ya da açıklamanın İLK sözcüğü (İngilizce açıklama fiille başlar) katlanmış hâliyle bu köklerden biriyse o rol. Olmazsa
# ROL_KALIP: bütün metinde sırayla (ilk tutan). Olmazsa ajan türü: Explore/claude-code-guide → araştırma, web-fetch → sayfa okuyucu
# (en başta), workflow-subagent → iş akışı ajanı, öteki → genel ajan.
ROL_FIIL = (
    ("curutucu", ("curut", "curutme", "curutucu", "refute")),
    ("denetci", ("denet", "denetle", "denetim", "denetci", "audit", "review", "juri", "elestir", "elestiri", "notlandir", "kapi",
                 "oz-denetim", "ozdenetim")),
    ("sinayici", ("sina", "sinama", "test", "dogrula", "verify", "canlan")),
    ("olcum", ("olc", "olcum", "measure", "tara", "scan", "capture", "teshis")),
    ("kanit-toplayici", ("topla", "collect", "gather")),
    ("kaynak-okuyucu", ("kart", "ders", "oku", "read", "cikar", "extract", "summarize")),
    ("yazim", ("yaz", "write", "draft", "metin", "govde", "runbook", "belge", "hitap", "ozet", "tablo")),
    ("birlestirici", ("birlestir", "sentez", "synthesize", "derle", "merge")),
    ("arastirma", ("arastir", "research", "bul", "find", "locate", "trace", "map", "explore", "kesif", "fetch", "search", "esle")),
    ("tasarim", ("tasarla", "tasarim", "design", "landing")),
    ("planlama", ("plan", "planla", "karar", "oner", "strateji", "pilot")),
    ("envanter", ("envanter", "inventory")),
    ("kod", ("onar", "onarim", "onarici", "duzelt", "fix", "repair", "insa", "build", "kur", "yap", "uygula", "implement",
             "complete", "apply", "add", "update", "guncelle", "refactor", "migrate", "create", "port", "rebase", "gecis", "uret",
             "kilit", "kilitle", "hazirla")),
)
ROL_KALIP = (
    ("konusma-okuyucu", r"konusma okuyucu|tam dizin"),
    ("soguk-okur", r"soguk okur|cold read"),
    ("kaynak-okuyucu", r"ders okuyucu"),
    ("curutucu", r"\bcurut|\brefut"),
    ("denetci", r"\bdenet|\baudit|\bjuri\b|\belestir|\breview"),
    ("birlestirici", r"\bbirlestir|\bsentez|synthes"),
    ("kanit-toplayici", r"\bevidence\b|\bkanit topla"),
    ("envanter", r"\benvanter|\binventory"),
    ("kaynak-okuyucu", r"\bders\b|\bdersler|\blesson|\bkart\b|\bcards?\b|\bocr\b|\baltyazi|\btranscript|\bmasters?\b|\bdamitma"
                       r"|\batolye|\bham alinti|\bham ders|\bcheatsheet|\bmastery\b|\bparti\d|\bserit\b|\bmotor\b|\bskill\.md"),
    ("sinayici", r"\bsina(?:ma|masi)?\b|\btest|\bdogrula|\bverify"),
    ("olcum", r"\bolc|\bmeasure|\bcapture|\bteshis|\bsorgu\b"),
    ("yazim", r"\btaslag|\btaslak|\bdraft|\bmaili?\b|\bmetin|\bgovde|\brunbook|\bbelge|\bteklif|\bsozlesme|\bvaka\b|\bwrite|\byaz\b"),
    ("tasarim", r"\btasar|\bdesign|\blogo|\bgorsel|\banimasyon|\bgaleri|\bpalet|\brenk|\bfavicon|\beylem|\blanding"),
    ("planlama", r"\bplan\b|\bplanla|\bkarar\b|\boner|\bstrateji|\byerlestir|\bbuyuklug"),
    ("kod", r"\bonar|\bduzelt|\bfix\b|\binsa|\bbuild|\bkur\b|\buygula|\bimplement|\bpr\b|#\d|\bmigration|\bgenerator|\bcommit"
            r"|\bsayfa|\bpage|\bhazirlig"),
    ("arastirma", r"\barastir|\bresearch|\bkesif|\bkesfi|\bexplore|\bmap\b|\btrace|\bfind|\blocate|\bfetch|\bara\b|\bincele|\berisim"),
)

# H1: konuşma dosyasının türü → (etiket, sonuç). "hata" satırı sonuçta da hata (B6 dürüst hata: bulunan hata gizlenmez);
# ötekiler olmuş bir şeyin kaydıdır: "kaydedildi". Dosyadaki "ders" türü sayfada "öğrenilen" diye basılır (tabir kuralı).
KONUSMA_ESLE = {"is": ("konusma_is", "kaydedildi"), "duzeltme": ("konusma_duzeltme", "kaydedildi"),
                "hata": ("konusma_hata", "hata"), "karar": ("konusma_karar", "kaydedildi"),
                "olcum": ("konusma_olcum", "kaydedildi"), "ders": ("konusma_ogrenme", "kaydedildi")}

# n8n akış adı → etiket. Ad katlanmış (Türkçe harf → ASCII, küçük) hâliyle aranır; SIRA ÖNEMLİ (ilk eşleşen). Ad basılmaz.
# D1: sınama ve eski sürüm bu tablodan ÖNCE ayrılır (n8n_sinif); tablo yalnız bugünkü sürümün işini adlandırır.
N8N_ESLE = (
    ("vapi web gorusmesi", "akis_sesli_gorusme"),
    ("vapi arama ozeti", "akis_sesli_ozet"),
    ("vapi randevu", "akis_sesli_randevu"),
    ("teshis formu", "akis_teshis_formu"),
    ("isletme teshisi", "akis_isletme_teshisi"),
    ("cal.com booking", "akis_randevu"),
    ("insider testi", "akis_test_sayfasi"),
    ("cron follow-up", "akis_takip"),
    ("cron retry", "akis_yeniden_deneme"),
    ("mail outbound", "akis_eposta_giden"),
    ("mail inbound", "akis_eposta_gelen"),
    ("mail bounce", "akis_eposta_teslim"),
    ("resend olaylari", "akis_eposta_teslim"),
    ("resend", "akis_eposta_teslim"),
    ("lead search", "akis_aday_arama"),
    ("lead enrichment", "akis_aday_dogrulama"),
    ("inbound", "akis_mesaj_gelen"),
    ("outbound", "akis_mesaj_giden"),
    ("komut paneli", "akis_komut"),
    ("robot hareketi", None),                       # toplayıcının kendi yazma akışı: kendi kendini saymaz
)
N8N_SONUC = {"success": "basarili", "error": "hata", "crashed": "hata"}   # running · waiting · new · canceled: alınmaz

SATIS_ETIKET = {"teklif": "satis_teklif", "gorusme": "satis_gorusme", "karne": "satis_karne", "roleplay": "satis_prova"}
OZDENETIM = re.compile(r"^\s*(ÖZ-DENETİM|Öz-denetim|öz-denetim)")
SITE_OLCUM = re.compile(r"sitesinde\s+(ÖLÇÜM|OLCUM)\b")
# rapor.md hükmü: kur_log.HUKUM_KALIP'in aynısı (kur_log içe aktarılmaz: ölçüm kapıları koşar, 7/24 toplayıcı onlara bağlanmaz).
HUKUM_KALIP = [
    re.compile(r"^\**\s*HÜKÜM:\s*\**\s*(KALDI|kaldı|Kaldı|GEÇTİ|geçti|Geçti)\b", re.M),
    re.compile(r"^#{1,3}\s*Sonuç:\s*\*\*(KALDI|GEÇTİ)\*\*", re.M),
    re.compile(r"^\*\*(?:GENEL|Genel):\s*(KALDI|GEÇTİ)\.?\*\*", re.M),
    re.compile(r"^#{1,3}\s*Sonuç\s*\n+\*\*(KALDI|GEÇTİ)\*\*", re.M),
    re.compile(r"^#{1,3}\s*\(d\)\s*Hüküm\s*\n+\*\*(KALDI|GEÇTİ)\*\*", re.M),
]
DENETCI_HUKUM = {"aligned": "gecti", "drifted": "sapti", "incomplete": "eksik"}
DAMGA = re.compile(r"^(\d{4})(\d\d)(\d\d)(?:-(\d\d)(\d\d)(\d\d)?)?(?=-|$)")   # kur_log._damga ile aynı kalıp

# ——— KAPI ————————————————————————————————————————————————————————————————————————————————————————————————
# ① YAPI: her alan kümeden/biçimden. ② METİN: paketin JSON'unda iz aranır (kur_kosu.YASAK + kur_log.YASAK_EK'in birleşimi,
# üstüne jeton kalıpları) ve kayıttan toplanan GİZLİ iğneler (dizin adları, slug kelimeleri, dal adları, sha, akış adları).
ALANLAR_V1 = ("id", "zaman", "robot", "tur", "sonuc", "pr", "sure_sn", "kanit_yolu", "kaynak", "etiket")   # 0078 yazıcısı
ALANLAR_V2 = ALANLAR_V1 + ("sahip", "ozet")                                                               # 0082 yazıcısı
ALANLAR = ALANLAR_V2 + ("tus", "arac", "jeton", "ust", "adimlar")                                         # 0083 yazıcısı
# "jeton" (model token sayısı): alanın adı "token" OLAMAZ, YASAK kalıbı (sır izi) o sözcükte paketi durdurur.
ZAMAN_BICIM = re.compile(r"^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d[+-]\d\d:\d\d$")
YASAK = re.compile(
    r"/Users/|/private/|/tmp/|/Documents|~/|\$/|[A-Za-z]:\\"
    r"|[\w.+-]+@[\w-]+\.[\w.]+"
    r"|\+\d{2}[\s\d]{8,}|\b0\d{3}[\s-]?\d{3}[\s-]?\d{2}[\s-]?\d{2}\b"
    r"|https?://|www\.|\b[a-z0-9-]+\.(?:com|net|org|io|dev|ai|co|tr|app|info)\b"
    r"|claude|opus|sonnet|haiku|gpt|gemini|n8n|vercel|github|supabase|playwright|chromium|lighthouse|vapi|resend|hunter"
    r"|kamp[üu]s|\bTRW\b|real world|\bdojo\b|cheatsheet|puzzle|cobra[\s_-]*tate|\btate\b|\btristan\b|hustlers?\s*university"
    r"|\bsk-[A-Za-z0-9]|\bghp_|\bgho_|\bsbp_|\beyJ[A-Za-z0-9_-]{8,}|\bre_[A-Za-z0-9]{8,}|\bwhsec_|token|secret|session", re.I)
GENEL = {"kosu", "kisi", "isletme", "denetim", "sayfa", "canli", "teshis", "olcum", "recla", "robot", "yayin", "site",
         "satis", "kurulum", "gorev", "rapor", "hukum", "tur", "gecti", "kaldi", "eksik", "hata", "akis", "kayit", "birlesme",
         "musteri", "bulma", "organizasyon", "ozdenetim", "sef", "onayli", "fis", "pr", "main", "test", "sinama", "geo",
         "teklif", "gorusme", "karne", "prova", "roleplay", "ipucu", "kontroller", "fiyat", "bekcisi", "insan", "gonder",
         "yeni", "eski", "son", "ilk", "tam", "canli", "hareket", "arama", "aday", "taslak", "ozet", "randevu", "sesli"}


# Sabit sözcük dağarcığı iğne sayılmaz: bir dizin adı "teslim" ya da "karne" taşıyorsa bu sözcük zaten koddadır, sır değildir.
# SAHIP de dağarcıktır: "supervise" bir kayıt dizininin adında da geçer (iğne olur), ama satırın sahip alanı onu bilerek taşır.
GENEL |= {x for kume in (ROBOT, TUR, SONUC, KAYNAK, KANIT, ALANLAR, SAHIP, tuple(ETIKET), ROL, UST, TUS, AJAN_SONUC, ADIM_TUR)
          for v in kume for x in re.split(r"[^a-z0-9]+", v.lower()) if x}


class HareketDurdu(SystemExit):
    """Kaynak okunamadı ya da beyaz liste dışı bir şey pakete girecekti. Paket YAZILMAZ, GÖNDERİLMEZ."""


def katla(s):
    """rcTrKatla'nın Python eşi (Recla/CLAUDE.md §2): İ·I·i·ı → i, aksan düşer, küçük harf."""
    t = str(s).replace("İ", "i").replace("I", "i").replace("ı", "i")
    for a, b in (("ş", "s"), ("Ş", "s"), ("ğ", "g"), ("Ğ", "g"), ("ç", "c"), ("Ç", "c"), ("ö", "o"), ("Ö", "o"),
                 ("ü", "u"), ("Ü", "u"), ("â", "a"), ("î", "i"), ("û", "u")):
        t = t.replace(a, b)
    return t.lower()


def kimlik(kaynak, kaynak_id):
    return hashlib.sha1(("%s:%s" % (kaynak, kaynak_id)).encode("utf-8")).hexdigest()


def iso(an):
    """datetime (tz'li) → '2026-09-24T19:38:18+03:00' (Türkiye saati)."""
    return an.astimezone(TR_SAAT).replace(microsecond=0).isoformat()


_ISO = re.compile(r"^(\d{4}-\d\d-\d\d[T ]\d\d:\d\d(?::\d\d)?)(?:\.(\d+))?(Z|[+-]\d\d:?\d\d)?$")
def zaman_coz(s):
    """ISO zamanı Python 3.9'da da çözer (D3: launchd /usr/bin/python3 3.9; 3.9 fromisoformat '…00.12Z' gibi 3/6 haneden
    farklı kesiri ve 'Z'yi tanımıyor). Saat dilimi yoksa Türkiye saati. Tanınmazsa ValueError (çağıran atlar, sayar)."""
    m = _ISO.match(str(s).strip())
    if not m:
        raise ValueError("zaman biçimi tanınmadı")
    govde, kesir, dilim = m.groups()
    metin = govde.replace(" ", "T") + ("." + (kesir + "000000")[:6] if kesir else "")
    if dilim == "Z":
        metin += "+00:00"
    elif dilim:
        metin += dilim if ":" in dilim else dilim[:3] + ":" + dilim[3:]
    an = dt.datetime.fromisoformat(metin)
    return an if an.tzinfo else an.replace(tzinfo=TR_SAAT)


def satir(kaynak, kaynak_id, zaman, robot, tur, sonuc, etiket, pr=None, sure_sn=None, kanit_yolu=None, sahip="recla", ozet=None,
          tus=None, arac=None, jeton=None, ust=None, adimlar=None):
    return {"id": kimlik(kaynak, kaynak_id), "zaman": iso(zaman), "robot": robot, "tur": tur, "sonuc": sonuc,
            "pr": pr, "sure_sn": sure_sn, "kanit_yolu": kanit_yolu, "kaynak": kaynak, "etiket": etiket, "sahip": sahip, "ozet": ozet,
            "tus": tus, "arac": arac, "jeton": jeton, "ust": ust, "adimlar": adimlar}


def adim_kapisi(adimlar, sure_sn=None):
    """0083: ajan satırının adımları. Her adım [ofset_sn, tür, açıklama | None, gizli 0/1]; gizli adımın açıklaması yok; açıklama
    adım süzgecinden (adim_suz) geçer ve YASAK taşımaz. Kural dışı adım satırı DURDURUR (satır atlanır, sayılır: yapi_suz)."""
    if not isinstance(adimlar, list) or len(adimlar) > ADIM_UST:
        raise HareketDurdu("yapı: adımlar dizi değil ya da üst sınırı aşıyor")
    for a in adimlar:
        if not (isinstance(a, list) and len(a) == 4):
            raise HareketDurdu("yapı: adım dört parçalı değil")
        of, tur, ac, gz = a
        if type(of) is not int or not (0 <= of <= 604800) or tur not in ADIM_TUR or gz not in (0, 1):
            raise HareketDurdu("yapı: adımın ofseti, türü ya da gizli işareti kural dışı")
        if ac is not None and (gz or not isinstance(ac, str) or adim_suz(ac) is not None or YASAK.search(ac)):
            raise HareketDurdu("yapı: adım açıklaması adım süzgecinden geçmiyor")
    return True


def yapi_kapisi(satirlar):
    """① YAPI. Bir alan bile kümenin dışındaysa DURUR (iz taşımasa da: serbest metin kapıdan geçmez)."""
    for s in satirlar:
        if set(s) != set(ALANLAR):
            raise HareketDurdu("yapı: satırda beyaz liste dışı alan var: %s" % sorted(set(s) ^ set(ALANLAR)))
        if not re.match(r"^[0-9a-f]{40}$", str(s["id"])):
            raise HareketDurdu("yapı: id sha1 değil")
        if not ZAMAN_BICIM.match(str(s["zaman"])):
            raise HareketDurdu("yapı: zaman biçimi dışı")
        ajan = s["kaynak"] == "ajan"
        for alan, kume in (("robot", ROL if ajan else ROBOT), ("tur", TUR), ("sonuc", AJAN_SONUC if ajan else SONUC),
                           ("kaynak", KAYNAK), ("etiket", ETIKET), ("sahip", SAHIP)):
            if s[alan] not in kume:
                raise HareketDurdu("yapı: %s kümede yok (serbest metin?)" % alan)
        # H1: konuşma satırı dörtlüsü birlikte (kaynak · tür · robot · etiket); ozet YALNIZ onda ve yalnız süzgeçten geçmişse
        konusma = s["kaynak"] == "konusma"
        if not (konusma == (s["tur"] == KONUSMA_TUR) == (s["robot"] == "sef") == str(s["etiket"]).startswith("konusma_")):
            raise HareketDurdu("yapı: konuşma satırının kaynak · tür · robot · etiket dörtlüsü tutmuyor")
        # 0083: ajan satırı kümesi birlikte (kaynak · tür · etiket · tuş · üst · araç · adımlar); bu alanlar YALNIZ onda dolu
        if not (ajan == (s["tur"] == AJAN_TUR) == (s["etiket"] == "ajan_kosusu") == (s["tus"] is not None)
                == (s["ust"] is not None) == (s["arac"] is not None) == (s["adimlar"] is not None)):
            raise HareketDurdu("yapı: ajan satırının kaynak · tür · etiket · tuş · üst · araç · adım kümesi tutmuyor")
        if not ajan and s["jeton"] is not None:
            raise HareketDurdu("yapı: jeton yalnız ajan satırında dolu olur")
        if konusma:
            if s["sahip"] != "recla":
                raise HareketDurdu("yapı: konuşma satırının sahibi Recla değil")
            if not isinstance(s["ozet"], str) or ozet_suz(s["ozet"]) is not None:
                raise HareketDurdu("yapı: konuşma özeti gizlilik süzgecinden geçmiyor")
        elif ajan:
            if s["tus"] not in TUS or s["ust"] not in UST:
                raise HareketDurdu("yapı: ajan satırının tuşu ya da üstü kümede yok")
            if not isinstance(s["ozet"], str) or ozet_suz(s["ozet"]) is not None:
                raise HareketDurdu("yapı: ajan özeti gizlilik süzgecinden geçmiyor")
            if type(s["arac"]) is not int or s["arac"] != len(s["adimlar"] or []):
                raise HareketDurdu("yapı: ajan satırının araç sayısı adım sayısına eşit değil (adım silinmez)")
            j = s["jeton"]
            if j is not None and (type(j) is not int or not (0 <= j <= 10 ** 10)):
                raise HareketDurdu("yapı: jeton sayı aralığında değil")
            adim_kapisi(s["adimlar"])
        elif s["ozet"] is not None:
            raise HareketDurdu("yapı: ozet yalnız konuşma ve ajan satırında dolu olur (serbest metin?)")
        if s["kanit_yolu"] is not None and s["kanit_yolu"] not in KANIT:
            raise HareketDurdu("yapı: kanıt yolu recla.app iç yol listesinde değil")
        for alan, ust in (("pr", 99999), ("sure_sn", 604800)):
            v = s[alan]
            if v is not None and (type(v) is not int or not (0 <= v <= ust) or (alan == "pr" and v == 0)):
                raise HareketDurdu("yapı: %s sayı aralığında değil" % alan)
    return True


def metin_kapisi(paket_json, gizli):
    """② METİN. Paketin tam JSON'u: yasak kalıp 0, gizli iğne 0 (katlanmış karşılaştırma, iki taraf da katlanır)."""
    m = YASAK.search(paket_json)
    if m:
        raise HareketDurdu("metin: pakette yasak iz var (%s…)" % katla(m.group(0))[:3])
    duz = katla(paket_json)
    for g in sorted(gizli):
        kg = katla(g)
        # Önce düz alt dize araması (C hızında), yalnız bulunursa sınır denetimi: 6000 dizinli kayıtta 87 sn → birkaç sn (D2).
        if len(kg) >= 4 and kg not in GENEL and kg in duz and re.search(r"(?<![a-z0-9])" + re.escape(kg) + r"(?![a-z0-9])", duz):
            raise HareketDurdu("metin: kayıttaki gizli değer pakete sızdı (%d harf)" % len(kg))
    return True


def slug_kelimeleri(ad):
    return {x for x in re.split(r"[^a-z0-9]+", katla(ad)) if x and not x.isdigit()}


def sahip_bul(*adlar):
    """H2: satırın portalı. Adında (kayıt dizini · denetçi hükmündeki dal · birleşmenin dalı · akış adı) bir müşterinin kısa adı
    SÖZCÜK olarak geçen satır o müşterinindir; öteki her satır Recla'nındır. Ad basılmaz, yalnız sahip kümesinden bir değer döner."""
    for ad in adlar:
        if not ad:
            continue
        kel = slug_kelimeleri(ad)
        for m in MUSTERI_SAHIP:
            if m in kel:
                return m
    return "recla"


# ——— H1 · gizlilik süzgeci (konuşma özeti) ——————————————————————————————————————————————————————————————————————————
# Serbest metin yalnız konuşma satırının ozet alanında. Süzgeç satırı BÜTÜN olarak ya geçirir ya reddeder (metin kırpılmaz,
# değiştirilmez) ve ilk tutan sebebi döndürür; reddedilen satır sebebiyle sayılır, yayına çıkmaz. Altı gizlilik sınıfı fişten
# (kişi adı · e-posta · adres · telefon · fiyat · araç adı); altı yayın kuralı sayfa kapılarından (müşteri adı · kaynak adı · eski
# tabir · sır izi · iç iz · biçim). Süzgeç YASAK'ın, kur_ortak.TERIM_TR/EN'in ve kur_musteri FIYAT · TELEFON · ARAC ailelerinin
# ÜST kümesidir: geçen özet paketin metin kapısını ve sayfanın terim kapısını durdurmaz (sina_konusma ölçer). Kişi adı için
# sözlük yok (kayıt kişi adı taşımamalı): unvan, hitap, yaygın ad ve cümle ortasında büyük harfle başlayan bilinmeyen sözcük
# reddedilir. Yanlış pozitif satırı gizler, kaçırma adı yayına çıkarır: şüphede reddedilir.
OZET_ALT, OZET_UST = 10, 300
GIZLILIK_SEBEP = ("kisi", "eposta", "adres", "telefon", "fiyat", "arac")
YAYIN_SEBEP = ("musteri", "kaynak", "terim", "sir", "ic_iz", "bicim", "yasak")
SEBEP_AD = {"kisi": "kişi adı", "eposta": "e-posta", "adres": "adres", "telefon": "telefon", "fiyat": "fiyat", "arac": "araç adı",
            "musteri": "müşteri adı", "kaynak": "kaynak adı", "terim": "eski tabir", "sir": "sır izi", "ic_iz": "iç iz",
            "bicim": "biçim", "yasak": "yasak iz (süzgeç açığı)"}
_OZ_SIR = re.compile(r"sk-|\bghp_|\bgho_|github_pat_|\bsbp_|\beyJ[A-Za-z0-9_-]{8,}|\bre_[A-Za-z0-9]{8,}|\bwhsec_|token|secret|session",
                     re.I)
# Tek başına "@" da: 0082/0083 CHECK'i (özet ve adım açıklaması) her "@"i reddeder; süzgeç ondan gevşek olursa yazıcı BÜTÜN paketi
# reddeder (hepsi ya da hiç). Ölçüldü 25 Eyl: 2 adım açıklaması yalnız "@" taşıyıp süzgeçten geçiyordu, veritabanında durdu.
_OZ_EPOSTA = re.compile(r"[\w.+-]+@[\w-]+\.[\w.]+|@")
_OZ_TELEFON = re.compile(r"\+\d{2}[\s\d]{8,}|(?:\+90[\s.\-]?|(?<!\d)0[\s.\-(]?)\(?\d{3}\)?[\s.\-]?\d{3}[\s.\-]?\d{2}[\s.\-]?\d{2}(?!\d)"
                         r"|(?<!\d)5\d{2}[\s.\-]?\d{3}[\s.\-]?\d{2}[\s.\-]?\d{2}(?!\d)")
_OZ_IC = re.compile(r"/Users/|/private/|/tmp/|/Documents|~/|\$/|[A-Za-z]:\\"                                   # iç yol
                    r"|(?<![0-9a-z])(?=[0-9a-f]*\d)(?=[0-9a-f]*[a-f])[0-9a-f]{7,40}(?![0-9a-z])"               # commit özeti
                    r"|(?<![\w.])[\w-]+\.(?:py|mjs|js|sh|sql|md|jsonl|json|html|css|plist|txt|csv|yml|yaml|rtf)(?!\w)"  # dosya adı
                    r"|(?<!\w)[a-z0-9]+_[a-z0-9_]+(?!\w)", re.I)                                               # tanımlayıcı
# Katlanmış metinde (Recla/CLAUDE.md §2: iki taraf da katlanır; ASCII sözcükte sınır serbest, Türkçede gövde).
_OZ_ADRES = re.compile(r"https?://|www\.|(?<![\w.-])[a-z0-9-]+(?:\.[a-z0-9-]+)*\.(?:com|net|org|io|dev|ai|co|tr|app|info|me|xyz|biz|edu|gov"
                       r"|so|sh|link|site|online|store)(?![\w-])"
                       r"|(?<![a-z])(?:mahalle|mah\.|cadde|cad\.|sokak|sokag|sok\.|bulvar|apartman|apt\.|posta kodu)|(?<![a-z])no\s*[:.]\s*\d")
_OZ_FIYAT = re.compile(r"\$|\busd\b|\btl\b|dolar|lira|fiyat|ucret|bedava|indirim|odeme|(?<![a-z])(?:euro|avro|sterlin)"
                       r"|bedel|tarife|taksit|fatura|(?<![a-z])kurus|(?<![a-z])(?:pric(?:e|es|ed|ing)|fees?|costs?)(?![a-z])"
                       r"|maliyet|butce|abonelik|(?<![a-z])(?:payment|discount|subscription)")
_OZ_FIYAT_ISO = re.compile(r"(?<![A-Za-z])(?:USD|EUR|TRY|GBP|JPY|CNY|CHF|RUB|INR)(?![A-Za-z])")
_OZ_ARAC = re.compile(r"claude|opus|sonnet|haiku|gpt|gemini|n8n|vercel|github|supabase|playwright|chromium|lighthouse|vapi|resend|hunter"
                      r"|anthropic|openai|perplexity|copilot|curl|wget|headless|nginx|next\.?js|python|javascript|typescript|websearch"
                      r"|semrush|ahrefs|zapier|netlify|cloudflare|puppeteer|selenium|postgres|npx|npm|stripe|iyzico|paytr|twilio"
                      r"|calendly|notion|slack|figma|wordpress|docker|launchd|webkit|safari|firefox|json-?ld"
                      r"|(?<![a-z])(?:grok|google|bing|whatsapp|instagram|facebook|linkedin|youtube|tiktok|twitter|chrome|wix|cron|mcp"
                      r"|cal\.com)(?![a-z])")
# Kaynak/referans tarafının şahıs ve kurum adları (kullanıcı 8-9 Eki, birebir: "hayır geçmesin yok et cobrate gibi özel isim şahıs ve
# kurum kalıntılarını" · "B2B müşterilerimin adı ve kurumları olabilir · kaynaklarda şahıs ve kurum olamaz"; hafıza gorunur-ad-kurali).
# Canlıda ölçüldü 9 Eki: referans alınan site adı küçük harfle yazıldığı için büyük harf dedektöründen de bu listeden de kaçtı (9 geçiş).
# Görünür metinde bu sınıf ████ ile örtülmez, KALDIRILIR (kalici._uygula · envanter.kaynaksiz); kaynak kayıt değişmez. İş ortağı adları
# (müşteri sözlüğü) bu listede YOK: onlar kalır. Katlanmış (küçük, ASCII) metinde.
KAYNAK_AD = re.compile(r"cobra[\s_-]*tate|(?<![a-z])(?:andrew\s+|tristan\s+)?tate(?![a-z])|(?<![a-z])tristan(?![a-z])"
                       r"|hustlers?\s*university|(?<![a-z])trw(?![a-z])|(?<![a-z])(?:the\s+)?real\s+world(?![a-z])")
_OZ_KAYNAK = re.compile(r"kampus|(?<![a-z])trw(?![a-z])|real world|(?<![a-z])dojo(?![a-z])|cheatsheet|puzzle|" + KAYNAK_AD.pattern)
_OZ_KAYNAK = re.compile(_OZ_KAYNAK.pattern.replace("|real world|", "|(?<![a-z])real world(?![a-z])|", 1))   # "surreal world" kaynak değil
_OZ_TERIM = re.compile(r"(?<![a-zçğıöşüâîûA-ZÇĞİÖŞÜÂÎÛ])(?:[Dd][Ee][Rr][Ss]|[Pp]rofesör|PROFESÖR)|(?i:\blessons?\b|\bprofessor)")
_OZ_UNVAN = re.compile(r"(?<![a-z])(?:genel mudur|mudur|baskan|direktor|ceo|yonetim kurulu)")
_OZ_HITAP = re.compile(r"(?<![\wçğıöşüâîû])(?:Bey|Beyefendi|Hanım|Hanımefendi|Hoca|Hocam|Abi|Abla|Bay|Bayan|Sayın|Dr\.|Prof\.|Av\.|Mr\.|Mrs\.|Ms\.)"
                       r"(?![\wçğıöşüâîû])")
# Yaygın Türkçe adlar (herkese açık sözlük, kişi kaydı DEĞİL). Büyük harfle geçince kişi adı sayılır. Sıradan sözcükle aynı olanlar
# (Umut · Deniz · Metin · Can · Gül · Nur · Bahar · Barış · Onur · Zafer …) BİLEREK yok: cümle başındaki sözcüğü ad sanmasın.
_OZ_ADLAR = frozenset(katla(a) for a in (
    "Ahmet Mehmet Mustafa Ali Hüseyin Hasan İbrahim İsmail Osman Yusuf Murat Ömer Ramazan Halil Süleyman Abdullah Mahmut Salih "
    "Kemal Recep Fatih Kadir Emre Burak Serkan Hakan Volkan Cem Kaan Eren Emir Enes Furkan Berk Arda Özgür Tolga Erkan Erdem "
    "Gökhan Tuncay Selim Sinan Yiğit Oğuz Uğur Yasin Tarık Cengiz Levent Şahin Serdar Orhan Bülent Cihan Taner Tamer Alper Anıl "
    "Batuhan Berkay Kerem Mert Ozan Sercan Utku Yunus Fatma Ayşe Emine Hatice Zeynep Elif Meryem Şerife Zehra Hanife Merve Esra "
    "Özlem Yasemin Hülya Leyla Aslı Ebru Gülşen Derya Seda Songül Tuğba Büşra Ceren Damla Dilek Gizem İrem Melis Nazlı Pınar "
    "Sibel Selin Şule Tuba Burcu Canan Didem Duygu Esin Gamze Hande Kübra Neslihan Nilay Rabia Sena Serap Sinem Tülay Aylin "
    "Aysel Banu Berna Buket Cansu Demet Eda Emel Feride Nesrin").split())
# Cümle ortasında büyük harfle geçmesi olağan sözcükler (katlanmış gövde): dil adları, marka (Recla), kısaltma dışı ay ve gün adları.
_OZ_OZEL_IZINLI = frozenset(("turkce", "ingilizce", "recla", "reader", "ocak", "subat", "mart", "nisan", "mayis", "haziran", "temmuz",
                             "agustos", "eylul", "ekim", "kasim", "aralik", "pazartesi", "sali", "carsamba", "persembe", "cuma",
                             "cumartesi", "pazar"))
_OZ_SOZCUK = re.compile(r"[A-Za-zÇĞİÖŞÜÂÎÛçğıöşüâîû0-9][\wçğıöşüâîûÇĞİÖŞÜÂÎÛ'’.-]*")


def _ozel_ad(ozet):
    """Cümle ortasında büyük harfle başlayan, bilinen olmayan sözcük (kısaltma değil) ya da yaygın ad → kişi adı olabilir."""
    for m in _OZ_SOZCUK.finditer(ozet):
        s = m.group(0)
        govde = re.split(r"['’]", s, 1)[0].rstrip(".-")
        if not govde or not govde[0].isupper():
            continue
        k = katla(govde)
        if k in _OZ_ADLAR:
            return True
        once = ozet[:m.start()].rstrip()
        if not once or once[-1] in ".!?:;\"'“”‘’(«":
            continue                                                  # cümle başı: büyük harf olağan
        if k in _OZ_OZEL_IZINLI:
            continue
        if govde.upper() == govde and 2 <= len(govde) <= 6:
            continue                                                  # kısaltma (GEO · PR · KOBİ); araç ve kaynak kısaltması önce yakalanır
        return True
    return False


def ozet_suz(ozet, alt=OZET_ALT, ust=OZET_UST):
    """Konuşma özetinin yayın hükmü: None = geçer; değilse ilk tutan sebebin kodu (SEBEP_AD). Metin değiştirilmez.
    alt/ust: uzunluk sınırı (özet 10-300; ajan adımının kısa açıklaması 2-160, adim_suz)."""
    if not isinstance(ozet, str):
        return "bicim"
    o = ozet
    k = katla(o)
    if _OZ_SIR.search(o):
        return "sir"
    if _OZ_EPOSTA.search(o):
        return "eposta"
    if _OZ_TELEFON.search(o):
        return "telefon"
    if _OZ_IC.search(o):
        return "ic_iz"
    if _OZ_ADRES.search(k):
        return "adres"
    if _OZ_FIYAT.search(k) or _OZ_FIYAT_ISO.search(o) or any(unicodedata.category(ch) == "Sc" for ch in o):
        return "fiyat"                                                # Sc: $ € £ ¥ ₺ … bütün para simgeleri (kur_musteri.fiyat_izi)
    if _OZ_ARAC.search(k):
        return "arac"
    if _OZ_KAYNAK.search(k):
        return "kaynak"
    if any(re.search(r"(?<![a-z0-9])%s(?![a-z0-9])" % re.escape(m), k) for m in MUSTERI_SAHIP):
        return "musteri"
    if _OZ_UNVAN.search(k) or _OZ_HITAP.search(o) or _ozel_ad(o):
        return "kisi"
    if _OZ_TERIM.search(o):
        return "terim"
    if not (alt <= len(o) <= ust) or re.search(r"[<>{}\\\x00-\x1f\x7f-\x9f—–]", o) or o != o.strip():
        return "bicim"
    if YASAK.search(o):                                               # emniyet: süzgeç YASAK'ın üst kümesi olmalı; olmazsa burada
        return "yasak"
    return None


# ——— 0083 · adım süzgeci ve müşteri sözlüğü ————————————————————————————————————————————————————————————————————————————————
# Adım açıklaması (Bash/Agent "description") serbest metindir: ozet_suz'un bütün sınıfları + kısa ifade biçimi + iki tireli
# tanımlayıcı (dal · dizin · belge adı) + müşteri sözlüğü + toplayıcının gizli iğnelerinden tanımlayıcı olanlar. Geçmeyen adım
# SİLİNMEZ: açıklaması yayına çıkmaz, adım "ayrıntı gizli (gizlilik)" olarak sayılır; logda kesinti görünmez (kullanıcı 25 Eyl).
ADIM_ALT, ADIM_UST_UZUN = 2, 160
_AD_IZ = re.compile(r"(?<![\w.-])\w+(?:-\w+){2,}(?![\w-])")           # iki ve daha çok tireli tanımlayıcı: dal · dizin · belge adı
_TR_KATLA_BUYUK = str.maketrans("ÇĞİÖŞÜÂÎÛçğıöşüâîû", "CGIOSUAIUcgiosuaiu")
HITAP_AD = re.compile(r"(?<![\wçğıöşüâîûÇĞİÖŞÜÂÎÛ])([A-ZÇĞİÖŞÜ][a-zçğıöşüâîû]{2,})\s+(?:Hanım|Hanımefendi|Bey|Beyefendi|Hoca|Hocam|Abi|Abla)"
                      r"(?![\wçğıöşüâîû])")
GENEL_POSTA = frozenset(("info", "iletisim", "hello", "bildirim", "noreply", "recla", "admin", "destek", "support", "mail", "posta"))


def _musteri_defteri(kok):
    """Müşteri defteri modülü (Robotlar/motor/musteri_defteri.py), kart dizini `kok`a çevrilmiş. Kart listesi ve takma adlar
    YALNIZ buradan: defter üst dizini + kendi-isi/ + taslak/ okur (kart_dosyalari), takma adı "Takma adlar" satırından (kart_oku).
    Yüklenemezse DURUR (sözlük eksik kalıp süzgeç sessizce açık kalmasın)."""
    import importlib.util
    try:
        spec = importlib.util.spec_from_file_location("_recla_musteri_defteri", str(MUSTERI_DEFTERI))
        md = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(md)
        md.KART_DIZIN = str(kok)
        md.kart_dosyalari, md.kart_oku, md.kart_mi       # arayüz yoksa AttributeError → durur
    except Exception as e:                              # dosya yok · sözdizimi · arayüz değişti: hepsi aynı sonuç
        raise HareketDurdu("müşteri sözlüğü okunamadı: müşteri defteri yüklenemedi (%s; RECLA_MUSTERI_DEFTERI); gizlilik süzgeci "
                           "açık kalmasın diye durdu" % type(e).__name__)
    return md


def _ad_ekle(ad, sirket, ifade):
    """Bir ad (dosya adı · takma ad · şirket adı) → tek sözcükse şirket sözcüğü; çok sözcüklüyse İFADE (sözcükler art arda geçmeli)
    + bitişik yazımı. Alan adının (www'siz) gövdesi ayrıca eklenir. Çok sözcüklü adın sözcükleri TEK TEK eklenmez: "mavi kavak" için
    "mavi" her geçtiğinde adım gizlenmesin (görünüm değişmesin)."""
    t = re.sub(r"^(?:https?://)?(?:www\.)?", "", katla(ad).strip().strip("`*"))
    parcalar = [t]
    m = re.match(r"^([a-z0-9-]+)\.(?:[a-z]{2,}\.?)+$", t)
    if m:
        parcalar.append(m.group(1))
    for p in parcalar:
        s = re.findall(r"[a-z0-9]+", p)
        if len(s) == 1:
            sirket.add(s[0])
        elif s:
            ifade.add(" ".join(s))
            sirket.add("".join(s))


def musteri_sozlugu(kok=None):
    """Müşteri defterinin BÜTÜN kartları → {kod: {"sirket": {katlanmış sözcük}, "ifade": {katlanmış çok sözcüklü ad}, "kisi": {katlanmış
    ad}}}. Kart dosyaları ve takma adlar müşteri defterinden (_musteri_defteri: musteriler/*.md + kendi-isi/*.md + taslak/*.md; elle
    liste yok). Önceden yalnız üst dizin okunuyordu: 11 kartın 2'si; kendi-isi/ altındaki 9 işletmenin adı ajan adımı süzgecinden
    geçiyordu (ölçüm 28 Eyl 19:1x, fiş 20260928-2120). Kod dosyanın adı. Şirket/ifade: dosya adı · "Takma adlar" · "Şirket" satırının
    adı (ilk "(" ";" "," "·" ":" öncesi) · müşterinin alan adı. Kişi: hitaplı ad ("<Ad> Hanım/Bey/Hoca") · müşteri alan adındaki
    e-postanın yerel kısmı · "kişi" geçen satırda tırnak içindeki tek sözcük. Sözlük YALNIZ bellekte: hiçbir dosyaya, pakete, sayfaya
    yazılmaz.

    Sözlük okunamazsa DURUR (HareketDurdu: çıkış kodu ≠ 0, paket gönderilmez). Önceden dizin yoksa ya da bir dosya okunamazsa
    sözlük sessizce eksik kalıyor, ajan adımları o müşterinin adına karşı süzülmüyordu: gizlilik süzgeci açık kalıyor, bunu kimse
    görmüyordu (#71 bağımsız denetçi, 27 Eyl). Durma sebepleri: dizin yok · dizin okunamadı · müşteri defteri yüklenemedi · müşteri
    dosyası 0 · bir dosya okunamadı ya da UTF-8 değil. Sebep metninde yalnız dosya sayısı/sırası yazar, müşteri adı yazmaz."""
    kok = pathlib.Path(kok or MUSTERI_KOK)
    out = {}
    try:
        if not kok.is_dir():
            raise HareketDurdu("müşteri sözlüğü okunamadı: dizin yok (RECLA_MUSTERILER); gizlilik süzgeci açık kalmasın diye durdu")
        md = _musteri_defteri(kok)
        dosyalar = [pathlib.Path(f) for f in md.kart_dosyalari() if not pathlib.Path(f).name.startswith(("_", "."))]
    except OSError as e:
        raise HareketDurdu("müşteri sözlüğü okunamadı: dizin okunamadı (%s); gizlilik süzgeci açık kalmasın diye durdu" % type(e).__name__)
    if not dosyalar:
        raise HareketDurdu("müşteri sözlüğü boş: müşteri dosyası 0; gizlilik süzgeci açık kalmasın diye durdu")
    for i, f in enumerate(dosyalar, 1):
        try:
            metin = f.read_text(encoding="utf-8")
        except (OSError, UnicodeError) as e:
            raise HareketDurdu("müşteri sözlüğü okunamadı: %d/%d. dosya okunamadı (%s); gizlilik süzgeci açık kalmasın diye durdu"
                               % (i, len(dosyalar), type(e).__name__))
        kod = katla(f.stem)
        sirket, ifade, kisi = {kod}, set(), set()
        _ad_ekle(f.stem, sirket, ifade)
        for m in re.finditer(r"^\|\s*(?:Şirket|Firma|İşletme|Company)\s*\|\s*([^|]+)", metin, re.M):
            _ad_ekle(re.split(r"[(;,·:]", m.group(1))[0], sirket, ifade)
        if md.kart_mi(str(f)):                         # takma adlar yalnız kartta (karta bağlı ek dosyada değil)
            for t in md.kart_oku(str(f))["takma"]:
                _ad_ekle(t, sirket, ifade)
        alanlar = {d for d in re.findall(r"\b([a-z0-9-]+)\.(?:com|net|org|co|app|io)(?:\.tr)?\b", katla(metin)) if d != "recla"}
        sirket |= alanlar & ({kod} | sirket)                           # yalnız müşterinin kendi alan adı (recla.app değil)
        for m in HITAP_AD.finditer(metin):
            kisi.add(katla(m.group(1)))
        for yerel, alan in re.findall(r"\b([a-z0-9._-]{3,})@([a-z0-9-]+)\.", katla(metin)):
            if alan in sirket and yerel not in GENEL_POSTA:
                kisi.add(yerel)
        for l in metin.splitlines():
            if "kişi" in l.lower():
                for q in re.findall(r"[\"'“‘]([A-Za-zÇĞİÖŞÜçğıöşüâîû]{3,20})[\"'”’]", l):
                    kisi.add(katla(q))
        # Şirket sözcüğü GENEL'le süzülmez: portal kodu (ör. "supervise") GENEL'dedir, ama müşterinin adı olarak aranmalıdır.
        # Recla'nın kendi adı (marka, kendi-isi/recla.md kartı dahil) sözlüğe girmez: her adımı gizlerdi.
        marka = ("recla", "reader")
        out[kod] = {"sirket": {w for w in sirket if len(w) >= 4 and w not in marka},
                    "ifade": {x for x in ifade if not set(x.split()) & set(marka)},
                    "kisi": {w for w in kisi if len(w) >= 3}}
    return out


def musteri_esles(metin, sozluk):
    """Metinde geçen müşteriler: [(kod, "musteri" | "kisi")]. Şirket sözcüğü büyük/küçük harf fark etmeden sözcük olarak; çok sözcüklü
    ad (ifade) sözcükleri art arda geçerse ("Mavi Kavak", "mavi-kavak", "mavi.kavak"); kişi adı BÜYÜK harfle başlayan sözcük olarak
    (sıradan sözcükle aynı ad, ör. "özgür", küçük harfle eşleşmez)."""
    if not metin or not sozluk:
        return []
    dizi = re.findall(r"[a-z0-9]+", katla(metin))
    kelime, dizi = set(dizi), " %s " % " ".join(dizi)
    buyuk = {w.lower() for w in re.findall(r"[A-Za-z0-9]+", str(metin).translate(_TR_KATLA_BUYUK)) if w[:1].isupper()}
    out = []
    for kod, s in sozluk.items():
        if kelime & s["sirket"] or any(" %s " % i in dizi for i in s.get("ifade", ())):
            out.append((kod, "musteri"))
        elif buyuk & s["kisi"]:
            out.append((kod, "kisi"))
    return out


def adim_suz(aciklama, sozluk=None, igne=frozenset()):
    """0083: adım açıklamasının yayın hükmü: None = geçer; değilse sebep kodu (SEBEP_AD). Metin değiştirilmez."""
    if not isinstance(aciklama, str):
        return "bicim"
    o = aciklama
    if not (ADIM_ALT <= len(o) <= ADIM_UST_UZUN) or o != o.strip() or re.search(r"[<>{}\\\x00-\x1f\x7f-\x9f—–]", o):
        return "bicim"
    if _AD_IZ.search(o):
        return "ic_iz"
    es = musteri_esles(o, sozluk)
    if es:
        return "musteri" if any(s == "musteri" for _, s in es) else "kisi"
    if igne:
        for t in re.findall(r"[a-z0-9][a-z0-9._/-]*[a-z0-9]", katla(o)):
            if t in igne or any(p in igne for p in t.split("/")):
                return "ic_iz"
    return ozet_suz(o, ADIM_ALT, ADIM_UST_UZUN)


def ajan_sahibi(metinler, sozluk, portal=MUSTERI_SAHIP):
    """0083: ajan koşusunun sahibi. Metinlerde (açıklama · iş akışı etiketi ve evresi · worktree dalı · proje dizininin adı) tek bir
    müşteri geçiyorsa: portalı varsa o müşteri, yoksa GENEL_MUSTERI. İki müşteri birden geçerse GENEL_MUSTERI (ikisinin de portalına
    düşmez). Hiç geçmezse Recla. Ad dönmez, yalnız sahip kümesinden bir değer."""
    kodlar = set()
    for m in metinler:
        if not m:
            continue
        kodlar |= {k for k, _ in musteri_esles(m, sozluk)}
        kel = slug_kelimeleri(m)
        kodlar |= {p for p in portal if p in kel}
    if not kodlar:
        return "recla"
    if len(kodlar) > 1:
        return GENEL_MUSTERI
    k = kodlar.pop()
    return k if k in portal else GENEL_MUSTERI


def rol_bul(ajan_turu, aciklama=None, etiket=None, evre=None):
    """0083: koşunun rolü (ROL_FIIL → ROL_KALIP → ajan türü). Açıklama yayına çıkmaz; yalnız rol kodu döner."""
    if ajan_turu == "web-fetch":
        return "sayfa-okuyucu"
    adaylar = []
    if etiket:
        adaylar += re.findall(r"[a-z]+", katla(str(etiket).split(":", 1)[0]))
    if evre:
        adaylar += re.findall(r"[a-z]+(?:-[a-z]+)?", katla(evre))
    if aciklama and not etiket:
        ilk = re.findall(r"[a-z][a-z-]*", katla(aciklama))
        adaylar += ilk[:1]
    for a in adaylar:
        for rol, kokler in ROL_FIIL:
            if a in kokler:
                return rol
    metin = katla(" ".join(str(x) for x in (aciklama, etiket, evre) if x))
    for rol, kalip in ROL_KALIP:
        if re.search(kalip, metin):
            return rol
    if ajan_turu in ("Explore", "claude-code-guide"):
        return "arastirma"
    if ajan_turu == "workflow-subagent":
        return "is-akisi"
    return "genel"


def _buyuk_ilk(s):
    return ("İ" + s[1:]) if s[:1] == "i" else (s[:1].upper() + s[1:])


AJAN_FIIL = {"bitti": "%d araç adımıyla işini bitirdi", "durduruldu": "%d araç adımından sonra durduruldu",
             "hata": "%d araç adımından sonra hata verdi", "yarim": "%d araç adımından sonra sonuçsuz kaldı"}


def ajan_ozeti(rol, ust, sonuc, arac):
    """Şablon özet (tarafsız tek cümle, kişi ve müşteri adı yok): yalnız ölçülen alanlardan kurulur, ozet_suz'dan geçer."""
    if ust == "reader":
        bas = "Recla'nın asistan robotu"
    elif ust == "belirsiz":
        bas = "Üstü belirsiz bir asistan robot"
    else:
        bas = _buyuk_ilk(ROL_AD[ust][1]) + " asistan robotu"
    return "%s, %s olarak %s." % (bas, ROL_AD[rol][0], AJAN_FIIL[sonuc] % arac)


# ——— Kaynak 1 · kayıt dizinleri ——————————————————————————————————————————————————————————————————————————
def _damga(ad):
    z = DAMGA.match(ad)
    if not z:
        return None
    if not z.group(4):
        return z.group(0), None                     # yalnız gün: saat uydurulmaz → satır alınmaz
    an = dt.datetime(int(z.group(1)), int(z.group(2)), int(z.group(3)), int(z.group(4)), int(z.group(5)),
                     int(z.group(6) or 0), tzinfo=TR_SAAT)
    return z.group(0), an


def _akis_sonucu(akis):
    """robot.sh stream-json: son 'result' satırı → (sonuc, sure_sn) ya da (None, None) (sonuç yok)."""
    sonuc = None
    try:
        with akis.open(encoding="utf-8", errors="replace") as f:
            for l in f:
                if '"result"' not in l:
                    continue
                try:
                    d = json.loads(l)
                except ValueError:
                    continue
                if d.get("type") == "result":
                    sonuc = d
    except OSError:
        return None, None
    if not sonuc:
        return None, None
    sure = sonuc.get("duration_ms")
    sure = int(sure // 1000) if isinstance(sure, (int, float)) and sure >= 0 else None
    return ("hata" if sonuc.get("is_error") else "basarili"), sure


def _akis_sayaci(akis):
    """O50 (28-OLAY-DEFTERI): başsız koşunun araç çağrısı (tool_use) ve hata (is_error'lı tool_result) sayısı → (arac, hata).
    Yalnız SAYI; komut, yol, metin tutulmaz. Sayılar yerel nota (notlar["kayit"]) yazılır, pakete girmez: 0083 yapı kapısı ve
    yazıcı "arac" alanını yalnız ajan satırında kabul eder (kayıt satırına eklemek göç ister). Ölçüm 2 Eki: 186 koşunun 186'sının
    dökümü ~/.claude/projects'te, yani bu çağrılar sınıf sayacına (oku_oturum, kaynak "oturum") zaten giriyor; burada koşu başına
    kırılım tutulur. Okunamazsa (0, 0)."""
    arac = hata = 0
    try:
        with akis.open(encoding="utf-8", errors="replace") as f:
            for l in f:
                if '"tool_use"' not in l and '"tool_result"' not in l:
                    continue
                try:
                    d = json.loads(l)
                except ValueError:
                    continue
                m = d.get("message") if isinstance(d, dict) else None
                icerik = m.get("content") if isinstance(m, dict) else None
                for c in icerik if isinstance(icerik, list) else []:
                    if isinstance(c, dict) and c.get("type") == "tool_use":
                        arac += 1
                    elif isinstance(c, dict) and c.get("type") == "tool_result" and c.get("is_error") is True:
                        hata += 1
    except OSError:
        return 0, 0
    return arac, hata


YAYIN_CANLI = re.compile(r"^Canlı ölçüm:\s*\*\*(YEŞİL|KIRMIZI)\*\*", re.M)
YAYIN_BEKLE = re.compile(r"^##\s*Bekle\s*·", re.M)
YAYIN_HAZIR = re.compile(r"·\s*READY/PROMOTED\s*$", re.M)


def _yayin_olcum(kid, an, metin, say):
    """O72 (28-OLAY-DEFTERI): yayın bekçisinin Sonuç satırı olmayan çıktısı düşmez. "Canlı ölçüm: **YEŞİL|KIRMIZI**" → canlı site
    ölçümü (geçti | kaldı); "## Bekle ·" → dağıtım bekleme (READY/PROMOTED ise başarılı, değilse bekliyor). Etiketler 0078
    sözlüğünde VAR (site_olcum · yayin_bekliyor): yeni etiket yazıcının FK'sine takılır, bütün paketi düşürürdü (göç 0).
    Tanınmayan çıktı yine satır vermez ama SAYILIR (yayin_tanimsiz), sessiz kayıp yok. Ölçüm 2 Eki: 49 dizinin 7'si Sonuç'suz
    (6 Canlı ölçüm: 5 YEŞİL · 1 KIRMIZI; 1 Bekle)."""
    m = YAYIN_CANLI.search(metin)
    if m:
        return satir("kayit", kid, an, "yayin", "yayin", "gecti" if m.group(1) == "YEŞİL" else "kaldi", "site_olcum")
    if YAYIN_BEKLE.search(metin):
        return satir("kayit", kid, an, "yayin", "yayin", "basarili" if YAYIN_HAZIR.search(metin) else "bekliyor", "yayin_bekliyor")
    say["yayin_tanimsiz"] = say.get("yayin_tanimsiz", 0) + 1
    return None


def sina_v17(kok):
    """V17 · O72 + O50 kırmızı/yeşil (sahte kayıt kökü; gerçek dosya OKUNMAZ, ağ 0, yazma yalnız kok). Eski kodda (e4ec8c80) KALDI:
    O72'de Sonuç'suz 3 yayın çıktısı satır vermiyordu; O50'de koşunun araç/hata sayısı hiçbir yerde yoktu."""
    simdi = dt.datetime(2026, 10, 2, 21, 0, tzinfo=TR_SAAT)
    R = kok / "Robotlar-v17"
    yk = R / "kurulum" / "kayit"
    for ad, metin in (("20261002-070517-yayin-recla", "## Canlı ölçüm · https://recla.app · 07:05:17\n\n| Kontrol | Sonuç |\n"
                                                         "|---|---|\n| Temel | YEŞİL |\n\nCanlı ölçüm: **YEŞİL**\n"),
                      ("20261002-080000-yayin-recla", "## Canlı ölçüm · https://recla.app · 08:00:00\n\n"
                                                      "Canlı ölçüm: **KIRMIZI** (bozulma 3)\n"),
                      ("20261002-090000-yayin-recla", "## Bekle · recla · son üretim dağıtımı · en çok 30 sn\n\n"
                                                      "     1 sn · `abeeee0` · READY/PROMOTED\n"),
                      ("20261002-093000-yayin-recla", "beklenmeyen çıktı\n"),
                      ("20261002-100000-yayin-recla", "| Canlıdaki | `abeeee0` |\n| Sonuç | **0 · eşit** |\n")):
        d = yk / ad; d.mkdir(parents=True)
        (d / "cikti.txt").write_text(metin, encoding="utf-8")
    sk = R / "site" / "kayit" / "20261002-110000-is"; sk.mkdir(parents=True)
    akis = [{"type": "system", "subtype": "init"},
            {"type": "assistant", "message": {"content": [{"type": "tool_use", "id": "a"}, {"type": "tool_use", "id": "b"}]}},
            {"type": "user", "message": {"content": [{"type": "tool_result", "tool_use_id": "a", "is_error": True},
                                                     {"type": "tool_result", "tool_use_id": "b", "is_error": False}]}},
            {"type": "assistant", "message": {"content": [{"type": "text", "text": "tool_use kelimesi metinde"},
                                                          {"type": "tool_use", "id": "c"}]}},
            {"type": "user", "message": {"content": [{"type": "tool_result", "tool_use_id": "c", "is_error": True}]}},
            {"type": "result", "is_error": False, "duration_ms": 5000}]
    (sk / "akis.jsonl").write_text("".join(json.dumps(x) + "\n" for x in akis) + "bozuk {\n", encoding="utf-8")
    sk2 = R / "site" / "kayit" / "20261002-110000-is-2"; sk2.mkdir(parents=True)   # aynı damga: aynı grup, ikinci koşu da sayılır
    (sk2 / "akis.jsonl").write_text(json.dumps(akis[1]) + "\n" + json.dumps(akis[-1]) + "\n", encoding="utf-8")
    satirlar, _, say = oku_kayit(R, simdi)
    yayin = sorted((s["zaman"][11:16], s["sonuc"], s["etiket"]) for s in satirlar if s["robot"] == "yayin")
    beklenen = [("07:05", "gecti", "site_olcum"), ("08:00", "kaldi", "site_olcum"), ("09:00", "basarili", "yayin_bekliyor"),
                ("10:00", "basarili", "yayin_esit")]
    if yayin != beklenen:
        raise AssertionError("V17 O72 KALDI: yayın satırları %r, beklenen %r" % (yayin, beklenen))
    if say.get("yayin_tanimsiz") != 1:
        raise AssertionError("V17 O72 KALDI: tanınmayan çıktı sayılmadı (%r)" % say.get("yayin_tanimsiz"))
    if (say.get("kosu_akis"), say.get("kosu_arac"), say.get("kosu_hata")) != (2, 5, 2):
        raise AssertionError("V17 O50 KALDI: koşu sayacı %r" % ({k: say.get(k) for k in ("kosu_akis", "kosu_arac", "kosu_hata")}))
    yapi_kapisi(satirlar)                           # yeni satırlar 0083 yapı kapısından geçer (alan kümesi · etiket sözlüğü)
    print("hareket V17 sınaması: O72 Sonuç'suz yayın 3/3 satır (YEŞİL→geçti · KIRMIZI→kaldı · Bekle READY→başarılı) + tanınmayan 1 "
          "sayıldı · eski Sonuç'lu satır değişmedi · O50 aynı gruptaki 2 koşu · araç 5 · hata 2 (metindeki 'tool_use' ve bozuk "
          "satır sayılmadı) · "
          "yapı kapısı geçti")


def _rapor_hukmu(rapor):
    try:
        metin = rapor.read_text(encoding="utf-8", errors="replace")
    except OSError:
        return None
    bulunan = {("kaldi" if x.group(1)[:2] in ("KA", "ka", "Ka") else "gecti") for k in HUKUM_KALIP for x in k.finditer(metin)}
    return bulunan.pop() if len(bulunan) == 1 else None


def _pr(ad):
    m = re.search(r"-pr(\d{1,5})(?=-|$)", ad)
    return int(m.group(1)) if m and int(m.group(1)) > 0 else None


def oku_kayit(robotlar=ROBOTLAR, simdi=None):
    """Her (robot, zaman damgası) = bir hareket. Dönüş (satırlar, gizli iğneler, sayaç)."""
    simdi = simdi or dt.datetime.now(TR_SAAT)
    if not robotlar.is_dir():
        raise HareketDurdu("kayıt kökü okunamadı: Robotlar dizini yok")
    satirlar, gizli = [], set()
    say = {"dizin": 0, "saatsiz": 0, "suruyor": 0, "baska_proje": 0, "bozuk": 0}
    for robot in KAYIT_ROBOT:
        kok = robotlar / robot / "kayit"
        if not kok.is_dir():
            continue
        # D3: KÖK okunamazsa (izin, disk) DURUR: o robotun bütün işi eksik kalır, bu yarım paket "canlı" gösterilmez.
        try:
            icerik = sorted(kok.iterdir())
        except OSError as e:
            raise HareketDurdu("kayıt dizini okunamadı (%s): %s/kayit" % (type(e).__name__, robot))
        gruplar = {}
        for d in icerik:
            try:
                if not d.is_dir() or d.name.startswith("_") or d.name.startswith("."):
                    continue
            except OSError:
                say["bozuk"] += 1
                continue
            say["dizin"] += 1
            gizli.add(d.name)
            gizli |= slug_kelimeleri(d.name[len((DAMGA.match(d.name) or [""])[0]):])
            dm = _damga(d.name)
            if robot == "musteri-bulma":
                gruplar.setdefault(("mb", d.name), []).append(d)
            elif dm is None or dm[1] is None:
                an = _hukum_zamani(d)               # saatsiz dizin ("20260928-sef-denetci-pr100"): denetçi hükmünün kendi zamanı
                if an is None:
                    say["saatsiz"] += 1
                else:
                    gruplar.setdefault((d.name, an), []).append(d)
            else:
                gruplar.setdefault(dm, []).append(d)
        for anahtar, dizinler in gruplar.items():
            # D3: tek kayıt (bozuk JSON, tanınmayan zaman, okunamayan dosya, kural dışı alan) bütün toplamayı düşürmez.
            try:
                r = _kayit_grubu(robot, anahtar, dizinler, simdi, say)
            except (OSError, ValueError, TypeError, KeyError, AttributeError, UnicodeError, OverflowError):
                say["bozuk"] += 1
                continue
            if r:
                satirlar.append(r)
        for f in kok.glob("*/hukum.json"):          # dal adı ve sha da iğne: pakete ASLA girmez
            try:
                h = json.loads(f.read_text(encoding="utf-8"))
            except (OSError, ValueError):
                continue
            if not isinstance(h, dict):
                continue
            for a in ("dal", "head_sha", "model", "depo"):
                if h.get(a):
                    gizli.add(str(h[a]))
                    if a == "head_sha":
                        gizli.add(str(h[a])[:7])
    return satirlar, gizli, say


def _hukum_zamani(d):
    """Saatsiz kayıt dizinindeki hukum.json'un AÇIK "zaman" alanı (saat uydurulmaz: alan yoksa, tanınmazsa ya da dosya okunamazsa
    None → satır "saatsiz" sayılır). Ölçüm 28 Eyl: şefin denetçi kayıtları "YYYYAAGG-sef-denetci-prN" adlı (dizin adında saat yok),
    zaman hükmün içinde; toplayıcı bugünkü 16 hükmün 16'sını "saatsiz" diye atıyordu (fiş 20260928-2120)."""
    h = d / "hukum.json"
    try:
        v = json.loads(h.read_text(encoding="utf-8")) if h.is_file() else None
        return zaman_coz(v["zaman"]) if isinstance(v, dict) and isinstance(v.get("zaman"), str) else None
    except (OSError, ValueError, UnicodeError):
        return None


def _kayit_grubu(robot, anahtar, dizinler, simdi, say):
    """Bir (robot, damga) grubunun satırı + H2 sahibi: dizin adları ve (denetçi kaydında) hükmün dalı müşteri kısa adı taşıyorsa
    satır o müşterinindir. Ad pakete girmez; yalnız sahip kümesinden değer."""
    r = _kayit_satiri(robot, anahtar, dizinler, simdi, say)
    if r:
        dallar = []
        for d in dizinler:
            h = d / "hukum.json"
            if h.is_file():
                v = json.loads(h.read_text(encoding="utf-8"))
                if isinstance(v, dict) and v.get("dal"):
                    dallar.append(str(v["dal"]))
        r["sahip"] = sahip_bul(*[d.name for d in dizinler], *dallar)
    return r


def _kayit_satiri(robot, anahtar, dizinler, simdi, say):
    kanit = "/robots/%s/log" % robot
    ad0 = dizinler[0].name
    if robot == "musteri-bulma":
        # Lead verisi (leads.csv, defter.json) HİÇ açılmaz. Zaman yalnız olcum.json'un AÇIK zaman alanından (kur_log kuralı).
        z = None
        o = dizinler[0] / "olcum.json"
        if o.is_file():
            z = _acik_zaman(json.loads(o.read_text(encoding="utf-8")))   # bozuk JSON → ValueError → çağıran sayar
        if not z:
            say["saatsiz"] += 1
            return None
        an = zaman_coz(z)                           # D3: '…00.12Z' Python 3.9'da da çözülür; tanınmazsa ValueError
        return satir("kayit", "musteri-bulma/" + ad0, an, robot, "kosu", "kaydedildi", "aday_arama", kanit_yolu=kanit)
    damga, an = anahtar
    kid = "%s/%s" % (robot, damga)
    for n in dizinler:                              # O50: gruptaki HER koşunun (denetçi dahil) araç/hata sayısı yerel nota
        if (n / "akis.jsonl").is_file():
            arac, hata = _akis_sayaci(n / "akis.jsonl")
            say["kosu_akis"] = say.get("kosu_akis", 0) + 1
            say["kosu_arac"] = say.get("kosu_arac", 0) + arac
            say["kosu_hata"] = say.get("kosu_hata", 0) + hata
    hukum = [d / "hukum.json" for d in dizinler if (d / "hukum.json").is_file()]
    if hukum:                                       # denetçi (organizasyon)
        h = json.loads(hukum[0].read_text(encoding="utf-8"))   # bozuk JSON → ValueError → çağıran sayar
        if not isinstance(h, dict):
            raise ValueError("hüküm nesne değil")
        sonuc = DENETCI_HUKUM.get(str(h.get("hukum", "")))
        if not sonuc:
            return None
        try:
            an = zaman_coz(h.get("zaman", ""))
        except ValueError:
            pass                                    # hükmün kendi zamanı yoksa dizin damgası (saatli) kalır
        pr = h.get("pr")
        try:
            pr = int(pr) if pr not in (None, "") else None
        except (TypeError, ValueError):
            pr = None
        if pr is not None and not (1 <= pr <= 99999):
            say["pr_aralik_disi"] = say.get("pr_aralik_disi", 0) + 1
            pr = None                               # D3: pr 123456 bütün paketi düşürmez; satır numarasız girer
        return satir("kayit", kid, an, robot, "denetim", sonuc, "denetim_fis", pr=pr, kanit_yolu=kanit)
    if any(n.name for n in dizinler if "-yayin-" in n.name or n.name.endswith("-yayin")):
        if not any(re.search(r"-yayin-recla(?:-|$)", n.name) for n in dizinler):
            say["baska_proje"] += 1                 # başka proje ya da sınama: sayfa yalnız recla.app yayınını anlatır
            return None
        cikti = next((n / "cikti.txt" for n in dizinler if (n / "cikti.txt").is_file()), None)
        metin = cikti.read_text(encoding="utf-8", errors="replace") if cikti else ""
        m = re.search(r"^\|\s*Sonuç\s*\|\s*\*\*(\d+)\s*·", metin, re.M)
        if not m:
            return _yayin_olcum(kid, an, metin, say)
        esit = m.group(1) == "0"
        return satir("kayit", kid, an, "yayin", "yayin", "basarili" if esit else "bekliyor",
                     "yayin_esit" if esit else "yayin_bekliyor")
    pr = next((p for p in (_pr(n.name) for n in dizinler) if p), None)
    gorev = next((n / "gorev.txt" for n in dizinler if (n / "gorev.txt").is_file()), None)
    ilk = ""
    if gorev:
        try:
            ilk = gorev.read_text(encoding="utf-8", errors="replace").split("\n", 1)[0]
        except OSError:
            ilk = ""
    akis = next((n / "akis.jsonl" for n in dizinler if (n / "akis.jsonl").is_file()), None)
    kosu_sonuc, sure = _akis_sonucu(akis) if akis else (None, None)
    if akis and kosu_sonuc is None:
        if simdi - an < dt.timedelta(hours=YARIM_SAAT):
            say["suruyor"] += 1                     # koşu sürüyor: sonraki toplamada sonucuyla girer
            return None
        kosu_sonuc = "yarim"
    if robot == "site" and OZDENETIM.search(ilk):
        rapor = next((n / "rapor.md" for n in dizinler if (n / "rapor.md").is_file()), None)
        h = _rapor_hukmu(rapor) if rapor else None
        return satir("kayit", kid, an, robot, "ozdenetim", h or kosu_sonuc or "kaydedildi", "ozdenetim",
                     pr=pr, sure_sn=sure, kanit_yolu=kanit)
    if robot == "site" and SITE_OLCUM.search(ilk):
        return satir("kayit", kid, an, robot, "kosu", kosu_sonuc or "kaydedildi", "site_olcum", sure_sn=sure, kanit_yolu=kanit)
    if robot == "satis":
        tur = {(n.name[len(damga):].lstrip("-").split("-", 1)[0]) for n in dizinler} & set(SATIS_ETIKET)
        if len(tur) == 1:
            return satir("kayit", kid, an, robot, "kosu", kosu_sonuc or "kaydedildi", SATIS_ETIKET[tur.pop()],
                         sure_sn=sure, kanit_yolu=kanit)
    if robot == "kurulum" and any("-geo-" in n.name for n in dizinler):
        return satir("kayit", kid, an, robot, "kosu", kosu_sonuc or "kaydedildi", "geo_teshis", sure_sn=sure, kanit_yolu=kanit)
    if akis:
        return satir("kayit", kid, an, robot, "kosu", kosu_sonuc, "robot_gorev", pr=pr, sure_sn=sure, kanit_yolu=kanit)
    return satir("kayit", kid, an, robot, "kayit", "kaydedildi", "is_kaydi", pr=pr, kanit_yolu=kanit)


ZAMAN_ALANI = re.compile(r"^(zaman|tarih|damga|olcum_damgasi|baslangic|bitis|time|date|timestamp)$", re.I)
def _acik_zaman(o):
    if isinstance(o, dict):
        for k_, v in o.items():
            if ZAMAN_ALANI.match(k_) and isinstance(v, str) and re.match(r"^\d{4}-\d\d-\d\dT\d\d:\d\d", v):
                return v
            r = _acik_zaman(v)
            if r:
                return r
    elif isinstance(o, list):
        for x in o:
            r = _acik_zaman(x)
            if r:
                return r
    return None


# ——— Kaynak 2 · git (main'e birleşmeler) ——————————————————————————————————————————————————————————————————
def oku_git(depo=DEPO, ref="origin/main", baslangic=GIT_BASLANGIC, simdi=None):
    # D2: pencerenin dışındaki birleşme okunmaz (paket zaten atar; git log'u da boşuna büyütmeyelim).
    if simdi is not None:
        baslangic = max(baslangic, (simdi - dt.timedelta(days=PENCERE_GUN)).astimezone(TR_SAAT).strftime("%Y-%m-%d"))
    # 0088 · tarama B #8: "--merges" main'e dalla gelen İKİNCİ ebeveyn birleşmelerini de verir ("Merge branch 'main' into …": dala
    # main'in alınması). Yalnız --first-parent zinciri PR birleşmesidir; öteki birleşme "dal_esitleme" etiketiyle (gerçek iş).
    def _log(*ek):
        try:
            # "--since=YYYY-AA-GG" git'te o günün ŞİMDİKİ saatidir (approxidate), gün başı değil: saat açıkça verilir
            r = subprocess.run(["git", "-C", str(depo), "log", ref, "--merges", *ek, "--since=%sT00:00:00+03:00" % baslangic,
                                "--format=%H%x1f%cI%x1f%s"], capture_output=True, timeout=60)
        except (OSError, subprocess.TimeoutExpired) as e:
            raise HareketDurdu("git okunamadı (%s)" % type(e).__name__)
        if r.returncode:
            raise HareketDurdu("git log %s başarısız" % ref)
        return r.stdout.decode("utf-8", "replace")
    ana_zincir = {l.split("\x1f", 1)[0] for l in _log("--first-parent").splitlines() if l}
    r_metin = _log()
    satirlar, gizli = [], set()
    for l in r_metin.splitlines():
        p = l.split("\x1f")
        if len(p) != 3:
            continue
        h, zaman, konu = p
        gizli |= {h, h[:7]}
        m = re.match(r"^Merge pull request #(\d{1,5})\b", konu)
        pr = int(m.group(1)) if m else None
        dallar = re.findall(r"from [\w-]+/([\w./-]+)", konu) + re.findall(r"into ([\w./-]+)", konu)
        gizli |= set(dallar)                        # dal adı iğne
        robotla = "(robot:" in konu and "denetçi aligned" in konu
        try:
            an = zaman_coz(zaman)
        except ValueError:
            continue                                # D3: tanınmayan tarih satırı atlanır (git %cI hep ISO; savunma)
        robot = "birlestirme" if robotla else "insan"
        if h not in ana_zincir:                     # dala main'in alınması: robot ataması değişmez (yeni çıkarım yok), etiket ayrı
            satirlar.append(satir("git", h, an, robot, "birlesme", "basarili", ESITLEME_ETIKET, sahip=sahip_bul(*dallar)))
            continue
        satirlar.append(satir("git", h, an, robot, "birlesme", "basarili",
                              "birlesme_robot" if robotla else "birlesme_insan", pr=pr,
                              kanit_yolu="/robots/organizasyon/log" if robotla else None, sahip=sahip_bul(*dallar)))
    return satirlar, gizli


# ——— Kaynak 3 · n8n (salt okuma) —————————————————————————————————————————————————————————————————————————
def _n8n(yol, anahtar):
    istek = urllib.request.Request(N8N_TABAN + "/api/v1" + yol)
    istek.add_header("X-N8N-API-KEY", anahtar)
    with urllib.request.urlopen(istek, timeout=60, context=ssl.create_default_context()) as f:
        return json.loads(f.read().decode("utf-8"))


ESKI_SURUM = re.compile(r"\s-eski\s")                # n8n.sh import: eski sürüm pasife alınır, adına " -eski <zaman>" eklenir


def n8n_etiket(ad):
    a = katla(ad)
    for parca, kod in N8N_ESLE:
        if parca in a:
            return kod, True
    return "akis_diger", False


def n8n_sinif(ad):
    """Akış adı → (etiket, tür). D1: yalnız AD okunur (akış gövdesi, girdi verisi okunmaz).
    1) toplayıcının kendi yazma akışı → (None, None): kendi kendini saymaz
    2) adında 'sınama' (katlanmış: SINAMA İKİZİ, [SINAMA 23 Eyl]) → akis_sinama · sinama
    3) adında ' -eski ' (sonradan değiştirilmiş sürüm) → akis_eski_surum · sinama. O sürümün çalışması gerçek bir müşteri
       işi miydi, sınama mıydı: ad söylemez. Gerçek iş diye SAYILMAZ (uydurma yok); ayrı sayaçta, adıyla yazılır.
    4) öteki → N8N_ESLE etiketi · akis_calismasi (bugünkü sürümün işi; hata verdiyse hata diye)."""
    a = katla(ad)
    if "robot hareketi" in a:
        return None, None
    if "sinama" in a:
        return "akis_sinama", SINAMA_TUR
    if ESKI_SURUM.search(a):
        return "akis_eski_surum", SINAMA_TUR
    return n8n_etiket(ad)[0], "akis_calismasi"


def n8n_satirlari(akislar, calismalar, simdi=None, gun=N8N_GUN, say=None):
    """Saf dönüştürücü (sınanabilir): {id: ad} + çalışma listesi → satırlar, gizli (akış adları + kimlikler).
    say verilirse bozuk çalışma (tanınmayan zaman) sayılır; bozuk çalışma atlanır, toplama durmaz (D3)."""
    simdi = simdi or dt.datetime.now(dt.timezone.utc)
    sinir = simdi - dt.timedelta(days=gun)
    say = say if say is not None else {}
    satirlar, gizli = [], set()
    for wid, ad in akislar.items():
        gizli |= {ad, wid}
        gizli |= {x for x in re.split(r"[^\w.]+", ad) if len(x) >= 4}
    for c in calismalar:
        try:
            sonuc = N8N_SONUC.get(c.get("status"))
            if not sonuc or not c.get("startedAt"):
                continue
            bas = zaman_coz(c["startedAt"])
            if bas < sinir:
                continue
            ad = akislar.get(str(c.get("workflowId")), "")
            kod, tur = n8n_sinif(ad)
            if kod is None:
                continue
            sure = None
            if c.get("stoppedAt"):
                sure = max(0, int((zaman_coz(c["stoppedAt"]) - bas).total_seconds()))
                sure = sure if sure <= 604800 else None
            satirlar.append(satir("akis", str(c.get("id")), bas, "akis", tur, sonuc, kod, sure_sn=sure, sahip=sahip_bul(ad)))
        except (ValueError, TypeError, AttributeError, KeyError):
            say["bozuk"] = say.get("bozuk", 0) + 1
    return satirlar, gizli


def _eski_mi(c, sinir):
    try:
        return bool(c.get("startedAt")) and zaman_coz(c["startedAt"]) < sinir
    except ValueError:
        return False


def oku_n8n(anahtar, simdi=None, say=None, ham=None):
    """ham: 0088 sınıf sayacı (verilirse akış sürümü, webhook/zamanlı ayrımı ve başarılı/hatalı dökümü oraya eklenir)."""
    simdi = simdi or dt.datetime.now(dt.timezone.utc)
    ak_ham = [w for w in _n8n("/workflows?limit=250", anahtar).get("data", []) if isinstance(w, dict)]
    akislar = {str(w["id"]): str(w.get("name", "")) for w in ak_ham}
    calismalar, imlec, sinir = [], None, simdi - dt.timedelta(days=N8N_GUN)
    for _ in range(40):                             # en çok 40 × 250 = 10 000 çalışma
        y = "/executions?limit=250&includeData=false" + ("&cursor=" + urllib.request.quote(imlec) if imlec else "")
        d = _n8n(y, anahtar)
        parti = d.get("data", [])
        calismalar += parti
        imlec = d.get("nextCursor")
        if not imlec or not parti or any(_eski_mi(c, sinir) for c in parti):
            break
    if ham is not None:
        n8n_sinif_sayaclari([{k: w.get(k) for k in ("id", "name", "createdAt", "updatedAt")} for w in ak_ham], calismalar, simdi,
                            sayac=ham)
    return n8n_satirlari(akislar, calismalar, simdi, say=say)


# ——— Kaynak 4 · konuşma (H1) —————————————————————————————————————————————————————————————————————————————————
def konusma_kanit_yolu(yol):
    """hareket-konusma.jsonl → hareket-konusma-kanit.jsonl (aynı klasör). Kanıt dosyası iç yollar taşır: YALNIZ sıra ve zaman okunur."""
    yol = pathlib.Path(yol)
    return yol.with_name(yol.stem + "-kanit" + yol.suffix)


def konusma_satirlari(metin, kanit_metin, sayac=None):
    """Saf (dosya okumaz, yazmaz; sınanabilir). metin: hareket-konusma.jsonl içeriği · kanit_metin: kanıt eşinin içeriği ya da None.
    Her dolu satır: bozuk mu (JSON · alan · tür · zaman) → kanıt eşi var mı (aynı sıra, aynı zaman) → tekrar mı (aynı zaman + ozet)
    → gizlilik süzgeci. Geçen satır sabit sözlükle (robot sef · tür konusma · etiket KONUSMA_ESLE) ve ozet'le kurulur, sahibi Recla.
    Dönüş (satırlar, sayaç): okunan · bozuk · kanitsiz · tekrar · reddedilen {sebep: n} · satir."""
    say = {"durum": "okundu", "okunan": 0, "bozuk": 0, "kanitsiz": 0, "tekrar": 0, "reddedilen": {}, "satir": 0}
    kanit = {}
    for l in (kanit_metin or "").splitlines():
        try:
            k = json.loads(l)
        except ValueError:
            continue
        if isinstance(k, dict) and isinstance(k.get("sira"), int) and k.get("kanit"):
            kanit[k["sira"]] = str(k.get("zaman"))
    satirlar, gorulen = [], set()
    for sira, l in enumerate(metin.splitlines(), 1):
        if not l.strip():
            continue
        say["okunan"] += 1
        try:
            d = json.loads(l)
            if not isinstance(d, dict) or d.get("kaynak") != "konusma" or d.get("tur") not in KONUSMA_ESLE \
                    or not isinstance(d.get("ozet"), str) or not isinstance(d.get("zaman"), str):
                raise ValueError("alan")
            an = zaman_coz(d["zaman"])
        except (ValueError, TypeError, OverflowError):
            say["bozuk"] += 1
            continue
        if kanit.get(sira) != d["zaman"]:
            say["kanitsiz"] += 1                    # B3: kanıt eşi olmayan satır yayına çıkmaz (sayılır)
            continue
        ozet = " ".join(d["ozet"].split())
        kid = "%s|%s" % (iso(an), ozet)
        if kid in gorulen:
            say["tekrar"] += 1                      # aynı satır iki kez yazılmaz
            continue
        gorulen.add(kid)
        # KA23: "müşteri" kaynakta düzelir (iş ortağı → "iş ortağı", patronun müşterisi kalır); kimlik (kid) ham özetten kalır,
        # süzgeç ve uzunluk sınırı yayımlanacak metne uygulanır.
        import musteri_metin
        ozet = musteri_metin.kayit_cevir(ozet)
        sebep = ozet_suz(ozet)
        if sebep:
            say["reddedilen"][sebep] = say["reddedilen"].get(sebep, 0) + 1
            continue
        etiket, sonuc = KONUSMA_ESLE[d["tur"]]
        satirlar.append(satir("konusma", kid, an, "sef", KONUSMA_TUR, sonuc, etiket, sahip="recla", ozet=ozet))
    say["satir"] = len(satirlar)
    return satirlar, say


def oku_konusma(yol=None):
    """Kaynak dosyası yoksa KURULMADI (0 değil: XJUqWH34:15); okunamazsa okunamadı. İkisi de toplamayı durdurmaz: öteki kaynaklar
    kendi başına doğrudur. Kanıt eşi yoksa her satır kanıtsız sayılır, yayına çıkmaz."""
    yol = pathlib.Path(yol or KONUSMA_YOL)
    if not yol.is_file():
        return [], {"durum": "kurulmadi", "satir": 0}
    try:
        metin = yol.read_text(encoding="utf-8")
        kyol = konusma_kanit_yolu(yol)
        kanit_metin = kyol.read_text(encoding="utf-8") if kyol.is_file() else None
    except (OSError, UnicodeError) as e:
        return [], {"durum": "okunamadi", "satir": 0, "neden": type(e).__name__}
    return konusma_satirlari(metin, kanit_metin)


def reddedilen_toplam(say):
    return sum((say or {}).get("reddedilen", {}).values())


# ——— Kaynak 5 · ajan koşuları (0083) ————————————————————————————————————————————————————————————————————————————————————
KESILDI = "[Request interrupted by user"


def _journal(wf):
    """İş akışının journal.jsonl'i (akışla): ajan kimliği → (etiket, evre), sonuç veren ve düşen ajanlar. Sonuç metni tutulmaz."""
    bas, sonuc, dusen = {}, set(), set()
    try:
        with (wf / "journal.jsonl").open(encoding="utf-8", errors="replace") as f:
            for l in f:
                try:
                    d = json.loads(l)
                except ValueError:
                    continue
                a = d.get("agentId") if isinstance(d, dict) else None
                if not isinstance(a, str):
                    continue
                t = d.get("type")
                if t == "started":
                    bas[a] = (d.get("label"), d.get("phase"))
                elif t == "result":
                    sonuc.add(a)
                elif t == "failed":
                    dusen.add(a)
    except OSError:
        pass
    return bas, sonuc, dusen


def _kosu_oku(yol):
    """agent-*.jsonl AKIŞLA (satır satır; dosya belleğe alınmaz): ilk ve son zaman, araç çağrıları (zaman, araç, açıklama),
    açtığı alt ajanların çağrı kimlikleri, son kullanım alanı, son olay ve durma sebebi. Metin, komut, çıktı tutulmaz."""
    ilk = son = None
    adimlar, alt, kullanim, son_olay, son_dur, bozuk = [], set(), None, None, None, 0
    with yol.open(encoding="utf-8", errors="replace") as f:
        for l in f:
            try:
                d = json.loads(l)
            except ValueError:
                bozuk += 1
                continue
            if not isinstance(d, dict):
                continue
            ts = d.get("timestamp")
            if isinstance(ts, str) and ts:
                ilk = ts if ilk is None or ts < ilk else ilk
                son = ts if son is None or ts > son else son
            t, m = d.get("type"), d.get("message")
            if not isinstance(m, dict):
                continue
            if t == "assistant":
                if isinstance(m.get("usage"), dict):
                    kullanim = m["usage"]
                son_olay, son_dur = "asistan", m.get("stop_reason")
                for c in m.get("content") or []:
                    if not (isinstance(c, dict) and c.get("type") == "tool_use"):
                        continue
                    ad = str(c.get("name") or "")
                    girdi = c.get("input") if isinstance(c.get("input"), dict) else {}
                    ac = girdi.get("description") if ad in ARAC_ACIKLAMALI and isinstance(girdi.get("description"), str) else None
                    adimlar.append((ts or son, ad, ac))
                    if ad in ("Agent", "Task") and c.get("id"):
                        alt.add(str(c["id"]))
            elif t == "user":
                c = m.get("content")
                if isinstance(c, list) and c and isinstance(c[0], dict) and c[0].get("type") == "text":
                    c = c[0].get("text")
                son_olay = "kesildi" if isinstance(c, str) and c.startswith(KESILDI) else "kullanici"
    return {"ilk": ilk, "son": son, "adimlar": adimlar, "alt": alt, "kullanim": kullanim, "son_olay": son_olay,
            "son_dur": son_dur, "bozuk_satir": bozuk}


def jeton_say(kullanim):
    """Son model çağrısının dört kullanım alanının toplamı (girdi + önbellek yazımı + önbellek okuması + çıktı): Claude Code görev
    panelindeki "tokens" sayısıyla aynı tanım (ölçüldü 25 Eyl: panel 494,1 bin koşu sürerken, koşu bitince 510,9 bin). Toplanamıyorsa
    None ("ölçülemedi"); sayı uydurulmaz."""
    if not isinstance(kullanim, dict):
        return None
    alanlar = ("input_tokens", "cache_creation_input_tokens", "cache_read_input_tokens", "output_tokens")
    degerler = [kullanim.get(a) for a in alanlar]
    if not any(isinstance(v, int) and not isinstance(v, bool) for v in degerler):
        return None
    return sum(v for v in degerler if isinstance(v, int) and not isinstance(v, bool))


def adim_turu(arac):
    if arac in ARAC_ADIM:
        return ARAC_ADIM[arac]
    a = arac.lower()
    if a.startswith("mcp__") and ("browser" in a or "chrome" in a):
        return "tarayici"
    if a.startswith("mcp__") and re.search(r"__(read|get)_", a):
        return "okuma"
    if a.startswith("mcp__") and re.search(r"__(find|search)", a):
        return "arama"
    return "diger"


def oku_ajan(kok=None, simdi=None, sozluk=None, igne=frozenset(), portal=MUSTERI_SAHIP):
    """Her alt ajan ve iş akışı ajanı koşusu = bir satır. Dönüş (satırlar, sayaç). Satırın "_kanit" alanı İÇ kanıttır (oturum · ajan ·
    üst ajan kimliği · proje): paketlenmeden önce ayrılır, yalnız toplayıcının defterine yazılır. Kök yoksa "kurulmadi" (0 değil)."""
    kok = pathlib.Path(kok or AJAN_KOK)
    simdi = simdi or dt.datetime.now(TR_SAAT)
    say = {"durum": "okundu", "meta": 0, "bozuk": 0, "dokumsuz": 0, "tekrar": 0, "suruyor": 0, "kosan": 0, "satir": 0, "adim": 0,
           "gizli": 0, "gizli_sebep": {}, "is_akisi": 0, "ic_ice": 0, "ust_belirsiz": 0}
    if not kok.is_dir():
        return [], {"durum": "kurulmadi", "satir": 0}
    try:
        metalar = sorted(kok.glob("*/*/subagents/**/agent-*.meta.json"))
    except OSError as e:
        return [], {"durum": "okunamadi", "satir": 0, "neden": type(e).__name__}
    journal = {}
    kosular = {}                                                          # ajan kimliği → okunan koşu
    for mf in metalar:
        say["meta"] += 1
        aid = mf.name[len("agent-"):-len(".meta.json")]
        try:
            meta = json.loads(mf.read_text(encoding="utf-8"))
            if not isinstance(meta, dict) or not re.match(r"^[0-9a-z]{6,40}$", aid):
                raise ValueError("meta")
            yol = mf.with_name("agent-%s.jsonl" % aid)
            if not yol.is_file():
                say["dokumsuz"] += 1                                      # koşu açılmış, dökümü diske hiç yazılmamış: saat yok, satır olmaz
                continue
            k = _kosu_oku(yol)
            if not k["ilk"]:
                raise ValueError("zaman yok")
        except (OSError, ValueError, UnicodeError):
            say["bozuk"] += 1
            continue
        parca = mf.relative_to(kok).parts                                 # <proje>/<oturum>/subagents/[workflows/wf_*/]agent-*.meta.json
        wf = mf.parent if mf.parent.name.startswith("wf_") and mf.parent.parent.name == "workflows" else None
        etiket = evre = None
        durum_wf = None
        if wf is not None:
            if wf not in journal:
                journal[wf] = _journal(wf)
            bas, sonuc, dusen = journal[wf]
            etiket, evre = bas.get(aid, (None, None))
            durum_wf = "bitti" if aid in sonuc else ("hata" if aid in dusen else None)
        k.update(aid=aid, meta=meta, proje=parca[0], oturum=parca[1], wf=wf is not None, etiket=meta.get("description") or etiket,
                 evre=meta.get("workflowPhase") or evre, durum_wf=durum_wf)
        onceki = kosular.get(aid)
        if onceki is not None:
            say["tekrar"] += 1                                            # aynı koşu iki yerde (kopyalanmış oturum): bir kez yazılır
            if (onceki["son"] or "") >= (k["son"] or ""):
                continue
        kosular[aid] = k
    # Üst zinciri: iç içe koşunun toolUseId'si aynı oturumdaki hangi koşunun Agent çağrısıysa üstü odur (parentAgentId yalnız teyit).
    cagri = {}
    for a, k in kosular.items():
        for c in k["alt"]:
            cagri[(k["proje"], k["oturum"], c)] = a
    for a, k in kosular.items():
        derin = k["meta"].get("spawnDepth")
        derin = derin if isinstance(derin, int) else 1
        k["ust_ajan"] = None
        if derin <= 1:
            k["ust"] = "reader"
            continue
        say["ic_ice"] += 1
        tid, pid = k["meta"].get("toolUseId"), k["meta"].get("parentAgentId")
        bulunan = cagri.get((k["proje"], k["oturum"], str(tid))) if tid else (pid if pid in kosular else None)
        if bulunan and (not pid or pid == bulunan) and bulunan in kosular:
            k["ust_ajan"] = bulunan
            k["ust"] = None                                               # rolü aşağıda (üstün rolü önce kurulmalı)
        else:
            k["ust"] = "belirsiz"
            say["ust_belirsiz"] += 1
    for k in kosular.values():
        k["rol"] = rol_bul(k["meta"].get("agentType"), None if k["wf"] else k["etiket"], k["etiket"] if k["wf"] else None, k["evre"])
    # Sahip ÖN geçişte, bütün koşular için (sürenler dahil; üst önce başlar): iç içe koşu üstünün müşterisini üst henüz bitmemişken de taşır.
    for k in sorted(kosular.values(), key=lambda x: x["ilk"]):
        sahip = ajan_sahibi([k["etiket"], k["evre"], k["meta"].get("worktreeBranch"), k["proje"]], sozluk or {}, portal)
        u = kosular.get(k["ust_ajan"]) if k["ust_ajan"] else None
        if u is not None and u.get("sahip") not in (None, "recla") and sahip != u["sahip"]:
            sahip = u["sahip"] if sahip == "recla" else GENEL_MUSTERI      # iç içe koşu üstünün müşterisini taşır
        k["sahip"] = sahip
    satirlar = []
    for a, k in sorted(kosular.items(), key=lambda x: x[1]["ilk"]):
        u = kosular.get(k["ust_ajan"]) if k["ust_ajan"] else None
        if k["ust"] is None:
            k["ust"] = u["rol"] if u else "belirsiz"
        # durum: kullanıcı durdurdu > iş akışının hükmü > son mesaj > zaman
        if k["meta"].get("stoppedByUser") or k["son_olay"] == "kesildi":
            sonuc = "durduruldu"
        elif k["durum_wf"]:
            sonuc = k["durum_wf"]
        elif k["son_olay"] == "asistan" and k["son_dur"] in ("end_turn", "stop_sequence"):
            sonuc = "bitti"
        else:
            son_an = zaman_coz(k["son"])
            if simdi - son_an <= dt.timedelta(minutes=KOSAN_DK):
                say["kosan"] += 1
                say["suruyor"] += 1
                continue
            if simdi - son_an < dt.timedelta(hours=YARIM_SAAT):
                say["suruyor"] += 1                                       # bitmemiş: satır olmaz, sonraki turda sonucuyla girer
                continue
            sonuc = "yarim"
        ilk_an, son_an = zaman_coz(k["ilk"]), zaman_coz(k["son"])
        sure = int((son_an - ilk_an).total_seconds())
        sure = sure if 0 <= sure <= 604800 else None
        adimlar = []
        for ts, arac, ac in k["adimlar"]:
            try:
                of = int((zaman_coz(ts) - ilk_an).total_seconds()) if ts else 0
            except ValueError:
                of = 0
            of = min(max(of, 0), 604800)
            tur = adim_turu(arac)
            sebep = adim_suz(ac, sozluk, igne) if ac is not None else None
            if ac is not None and sebep:
                say["gizli"] += 1
                say["gizli_sebep"][sebep] = say["gizli_sebep"].get(sebep, 0) + 1
                adimlar.append([of, tur, None, 1])
            else:
                adimlar.append([of, tur, ac, 0])
        say["adim"] += len(adimlar)
        sahip = k["sahip"]
        tus = "is_akisi" if k["wf"] else "sef_fisi"
        s = satir("ajan", a, ilk_an, k["rol"], AJAN_TUR, sonuc, "ajan_kosusu", sure_sn=sure, kanit_yolu="/robots/hareket",
                  sahip=sahip, ozet=ajan_ozeti(k["rol"], k["ust"], sonuc, len(adimlar)), tus=tus, arac=len(adimlar),
                  jeton=jeton_say(k["kullanim"]), ust=k["ust"], adimlar=adimlar)
        s["_kanit"] = {"oturum": k["oturum"], "ajan": a, "ust_ajan": k["ust_ajan"], "proje": k["proje"]}
        satirlar.append(s)
        say["is_akisi"] += 1 if k["wf"] else 0
    say["satir"] = len(satirlar)
    return satirlar, say


def ic_kanitsiz(s):
    """Paket ve yayın için satır: iç kanıt alanı (oturum · ajan kimliği) ayrılır."""
    return {k: v for k, v in s.items() if k != "_kanit"}


def igne_kimlik(gizli):
    """Gizli iğnelerden adım süzgecine gidenler: tanımlayıcı görünümlü olanlar (tire · alt çizgi · nokta · eğik çizgi ya da rakam
    taşıyan, en az 5 harf): dizin, dal, akış kimliği, sha. Sıradan sözcük iğneleri (slug sözcükleri) adımda aranmaz."""
    return frozenset(katla(g) for g in gizli if len(g) >= 5 and re.search(r"[-_./\d]", g) and " " not in g)


# ——— 0088 · HAREKET SINIF SAYAÇLARI (29-HAREKET-ANAYASASI §2 · tarama A ve B) ————————————————————————————————————————————
# Satır DEĞİL sayaç: her kayıt [kaynak, oturum, gün, sınıf, alt, sayı]. Kaynak kümeden, oturum = döküm kimliğinin ilk 8 onaltılık
# hanesi (ya da "-" = gün toplamı), gün = Türkiye tarihi, sınıf H1-H26, alt = ALT_KOD'dan (ret türü · gelen kökeni · araç kodu ·
# jeton alanı …) ya da "" (sınıfın toplamı), sayı tamsayı. KOMUT METNİ · DOSYA YOLU · KULLANICI MESAJI · ÇIKTI İÇERİĞİ · MODEL ADI ·
# AKIŞ ADI · DAL · SHA HİÇBİR ALANDA YOK (sinif_kapisi ölçer; sina_sinif sahte sırlarla kırmızı).
# Sayaç veritabanında YALNIZ ARTAR (0088: greatest + eksilme tetiği): döküm silinse de, dış API penceresi kaysa da sayı düşmez.
# "" = sınıfın toplamı; alt kodlar o toplamın dökümüdür. H25 (jeton) ve H26 (kod satırı) toplanamaz birimler taşır: yalnız alt.
if str(KUR) not in sys.path:
    sys.path.insert(0, str(KUR))
import hareket_sinif as HS   # noqa: E402 (saf sınıflayıcı; tools/kur/hareket_sinif.py)

SINIF_KAYNAK = ("oturum", "ajan", "git", "dagitim", "depo", "akis", "toplayici")   # "github" değil: araç adı pakette 0 (YASAK)
SINIF_GUN = PENCERE_GUN                              # pakete giden sayaç penceresi (gün); dışındaki gün veritabanında kalır
SINIF_PAKET = 5000                                   # bir pakette en çok bu kadar sayaç (0088 yazıcısı 20 000'den büyüğünü reddeder)
SINIF_UST = 10 ** 13                                 # sayı üst sınırı (jeton günlük 2·10⁹ ölçüldü; 0088 CHECK ile aynı)
DIS_KAYNAK = ("oturum", "dagitim", "depo", "toplayici")   # 0088 nabız kaynak durumuna eklenen kaynaklar (git · akis zaten var)
DEPO_AD = os.environ.get("RECLA_DEPO_AD", "uzayzihin/Recla")
TOPLAYICI_LOG = pathlib.Path(os.environ.get("RECLA_HAREKET_LOG", str(pathlib.Path.home() / "Library" / "Logs" / "recla-hareket.log")))
ALT_EK = {"basarili", "hata", "gercek", "sinama", "toplayici", "webhook", "zamanli", "elle", "diger_mod", "uretim", "onizleme",
          "pr_acildi", "pr_birlesti", "pr_kapandi", "pr_yorum", "push", "dal", "dal_silindi", "akis_surum", "akis_yeni", "gonderim",
          "dosya_yok", "cikis", "commit", "dosya", "eklenen", "silinen", "emek_commit", "emek_dosya", "emek_eklenen", "emek_silinen"}
ALT_KOD = frozenset(HS.alt_kodlari() | ALT_EK)
_KISA = re.compile(r"^[0-9a-f]{8}$")


def kisa_kimlik(ad):
    """Oturum kısa kimliği: dökümün adı uuid ise ilk 8 onaltılık hane; değilse adın sha1'inin ilk 8'i (ad pakete gitmez)."""
    a = str(ad or "").lower()
    return a[:8] if re.match(r"^[0-9a-f]{8}(-|$)", a) else hashlib.sha1(a.encode("utf-8")).hexdigest()[:8]


def gun_of(an):
    return an.astimezone(TR_SAAT).strftime("%Y-%m-%d")


def say_ekle(sayac, kaynak, oturum, gun, sinif, alt="", n=1):
    k = (kaynak, oturum, gun, sinif, alt)
    sayac[k] = sayac.get(k, 0) + n


def _dokum_satirlari(yol):
    with yol.open(encoding="utf-8", errors="replace") as f:
        for l in f:
            try:
                d = json.loads(l)
            except ValueError:
                continue
            if isinstance(d, dict):
                yield d


def dokum_say(yol, kaynak, oturum, sayac, gorulen, simdi, say):
    """Bir döküm dosyası AKIŞLA okunur (belleğe alınmaz). Araç çağrısı sonucuyla eşlenir ve HS.sinifla'ya verilir; sonuç içeriği
    yalnız ret türünü bulmak için bellekte bakılır. gorulen: {"arac", "mesaj", "olay"} tekilleştirme kümeleri (kopyalanmış oturum
    iki proje dizininde: aynı tool_use kimliği bir kez sayılır). H25: döküm akış sırasında aynı mesaja birden çok usage satırı yazar
    (alt ajan dökümünde çıktı jetonu ARTAN; ana oturumda eşit tekrar); mesaj başına SON satır sayılır (0083 _kosu_oku gibi, denetçi
    #89 B1). Dönüş yok; sayac ve say güncellenir."""
    bekleyen, sonuclar, mesajlar = {}, {}, {}
    for d in _dokum_satirlari(yol):
        t, m, ts = d.get("type"), d.get("message"), d.get("timestamp")
        try:
            an = zaman_coz(ts) if isinstance(ts, str) and ts else None
        except ValueError:
            an = None
        if t == "assistant" and isinstance(m, dict) and an is not None:
            mid = m.get("id") or d.get("requestId") or d.get("uuid")
            u = m.get("usage")
            if isinstance(u, dict) and mid and m.get("model") != "<synthetic>":
                mesajlar[mid] = (an, m.get("model"), u)                  # son satır kazanır (dosya sonunda sayılır)
            for c in m.get("content") or []:
                if isinstance(c, dict) and c.get("type") == "tool_use" and c.get("id") and c["id"] not in gorulen["arac"]:
                    gi = c.get("input") if isinstance(c.get("input"), dict) else {}
                    # yalnız sınıflayıcının baktığı alanlar tutulur (komut bellekte kalır, dosyaya/pakete gitmez)
                    bekleyen[c["id"]] = (an, str(c.get("name") or ""), {k: gi.get(k) for k in ("command", "run_in_background", "action")})
        elif t == "user" and isinstance(m, dict):
            c = m.get("content")
            if isinstance(c, list):
                for x in c:
                    if isinstance(x, dict) and x.get("type") == "tool_result" and x.get("tool_use_id"):
                        sonuclar[x["tool_use_id"]] = {"is_error": x.get("is_error") is True, "content": x.get("content")}
            o = d.get("origin")
            kok = HS.GELEN_KOKEN.get(o.get("kind")) if isinstance(o, dict) else None
            if kok and an is not None and d.get("uuid") not in gorulen["olay"]:
                gorulen["olay"].add(d.get("uuid"))
                say_ekle(sayac, kaynak, oturum, gun_of(an), "H10")
                say_ekle(sayac, kaynak, oturum, gun_of(an), "H10", kok)
        elif t == "attachment" and an is not None:
            a = d.get("attachment") or {}
            at = a.get("type")
            alt = None
            if at == "queued_command":                                    # meşgulken gelen: kullanıcı · başka oturum · bildirim
                ok = a.get("origin") if isinstance(a.get("origin"), dict) else {}
                alt = "bildirim" if a.get("commandMode") == "task-notification" else HS.GELEN_KOKEN.get(ok.get("kind"))
                sinif = "H10"
            elif isinstance(at, str) and at.startswith("hook_"):
                alt, sinif = HS.TETIK_OLAY.get(a.get("hookEvent")), "H12"
            if alt and d.get("uuid") not in gorulen["olay"]:
                gorulen["olay"].add(d.get("uuid"))
                say_ekle(sayac, kaynak, oturum, gun_of(an), sinif)
                say_ekle(sayac, kaynak, oturum, gun_of(an), sinif, alt)
        elif t == "system" and d.get("subtype") == "stop_hook_summary" and an is not None and d.get("uuid") not in gorulen["olay"]:
            gorulen["olay"].add(d.get("uuid"))
            say_ekle(sayac, kaynak, oturum, gun_of(an), "H12")
            say_ekle(sayac, kaynak, oturum, gun_of(an), "H12", "durma_kancasi")
    for mid, (an, model, u) in mesajlar.items():
        if mid in gorulen["mesaj"]:                                       # kopyalanmış oturum: mesaj bir kez
            continue
        gorulen["mesaj"].add(mid)
        g, katman = gun_of(an), HS.model_katmani(model)
        for alan, v in HS.jeton_alanlari(u).items():
            if v:
                say_ekle(sayac, kaynak, oturum, g, "H25", alan, v)
                say_ekle(sayac, kaynak, "-", g, "H25", "%s_%s" % (alan, katman), v)
        say_ekle(sayac, kaynak, oturum, g, "H25", "mesaj")
    for cid, (an, arac, girdi) in bekleyen.items():
        sonuc = sonuclar.get(cid)
        if sonuc is None and simdi - an < dt.timedelta(hours=YARIM_SAAT):
            if cid not in gorulen["suruyor"]:                              # sonucu henüz gelmemiş: yalnız sonraki turda sayılır
                gorulen["suruyor"].add(cid)
                say["suruyor"] += 1
            continue
        gorulen["arac"].add(cid)
        siniflar, ret = HS.sinifla(arac, girdi, sonuc)
        g = gun_of(an)
        for s in siniflar:
            say_ekle(sayac, kaynak, oturum, g, s)
        say_ekle(sayac, kaynak, "-", g, "H3", HS.arac_kodu(arac))
        if ret:
            say_ekle(sayac, kaynak, oturum, g, "H4", ret)
        if sonuc is None:                                                 # YARIM_SAAT'ten eski, sonucu hiç gelmemiş: yarım (H15)
            say_ekle(sayac, kaynak, oturum, g, "H15")
            say_ekle(sayac, kaynak, oturum, g, "H15", "sonucsuz")
        if "H13" in siniflar and girdi.get("run_in_background") is True:
            say_ekle(sayac, kaynak, oturum, g, "H13", "arka_plan")
        say["arac"] += 1


def oku_oturum(kok=None, simdi=None, ajan=True):
    """0088 · tarama A1-A3, A6-A10, A14 + kapsam eki 2 (H25): ANA oturum dökümleri (<kök>/<proje>/<oturum>.jsonl) ve alt ajan dökümleri
    (<kök>/<proje>/<oturum>/subagents/**/agent-*.jsonl). Kök bu Mac'te bu kullanıcının ~/.claude/projects'i (RECLA_AJAN_KOK ile
    değiştirilebilir, yalnız sınama). Dönüş (sayac, say). Kök yoksa "kurulmadi" (0 değil)."""
    kok = pathlib.Path(kok or AJAN_KOK)
    simdi = simdi or dt.datetime.now(TR_SAAT)
    say = {"durum": "okundu", "dosya": 0, "alt_dosya": 0, "bozuk": 0, "arac": 0, "suruyor": 0}
    if not kok.is_dir():
        return {}, {"durum": "kurulmadi", "satir": 0}
    try:
        ana = sorted(kok.glob("*/*.jsonl"))
        alt = sorted(kok.glob("*/*/subagents/**/agent-*.jsonl")) if ajan else []
    except OSError as e:
        return {}, {"durum": "okunamadi", "satir": 0, "neden": type(e).__name__}
    sayac, gorulen = {}, {"arac": set(), "mesaj": set(), "olay": set(), "suruyor": set()}
    for yol, kaynak in [(y, "oturum") for y in ana] + [(y, "ajan") for y in alt]:
        try:
            oturum = kisa_kimlik(yol.stem if kaynak == "oturum" else yol.relative_to(kok).parts[1])
            dokum_say(yol, kaynak, oturum, sayac, gorulen, simdi, say)
            say["dosya" if kaynak == "oturum" else "alt_dosya"] += 1
        except (OSError, UnicodeError, ValueError):
            say["bozuk"] += 1
    return sayac, say


# ——— Dış kaynaklar (salt okuma; yalnız SAYI) ——————————————————————————————————————————————————————————————————————————
def _gh(*arg, timeout=90):
    """gh CLI (kullanıcının kendi oturumu, salt okuma: api GET/graphql sorgu). Hata → OSError (çağıran "okunamadi" yazar)."""
    try:
        r = subprocess.run(["gh", *arg], capture_output=True, timeout=timeout)
    except (OSError, subprocess.TimeoutExpired) as e:
        raise OSError("gh çalışmadı (%s)" % type(e).__name__)
    if r.returncode:
        raise OSError("gh %d döndü" % r.returncode)
    return json.loads(r.stdout.decode("utf-8"))


DAGITIM_BITTI = {"SUCCESS": "basarili", "INACTIVE": "basarili", "FAILURE": "hata", "ERROR": "hata"}   # öteki: sürüyor, sayılmaz


def dagitim_siniflari(dugumler, sayac=None):
    """Saf: GitHub dağıtım düğümleri [{createdAt, environment, latestStatus:{state}}] → sayaç (kaynak "dagitim", oturum "-").
    Tarama B #1-#2: üretim başarılı → H5 + H18 (canlı sürüm) · önizleme başarılı → H5 · başarısız → H4 · hepsi H12 (birleşme/itme
    kendiliğinden tetikler). SHA · dal · adres ALINMAZ."""
    sayac = {} if sayac is None else sayac
    say = {"bitti": 0, "suruyor": 0}
    for n in dugumler:
        try:
            an = zaman_coz(n["createdAt"])
            ortam = "uretim" if str(n.get("environment")) == "Production" else "onizleme"
            son = DAGITIM_BITTI.get(((n.get("latestStatus") or {}).get("state") or "").upper())
        except (KeyError, TypeError, ValueError):
            continue
        if not son:
            say["suruyor"] += 1
            continue
        g = gun_of(an)
        say["bitti"] += 1
        say_ekle(sayac, "dagitim", "-", g, "H12")
        say_ekle(sayac, "dagitim", "-", g, "H12", ortam)
        if son == "basarili":
            say_ekle(sayac, "dagitim", "-", g, "H5")
            say_ekle(sayac, "dagitim", "-", g, "H5", ortam)
            if ortam == "uretim":
                say_ekle(sayac, "dagitim", "-", g, "H18")
                say_ekle(sayac, "dagitim", "-", g, "H18", ortam)
        else:
            say_ekle(sayac, "dagitim", "-", g, "H4")
            say_ekle(sayac, "dagitim", "-", g, "H4", ortam)
    return sayac, say


def oku_dagitim(simdi, depo=DEPO_AD, gun=SINIF_GUN):
    sahip, ad = depo.split("/", 1)
    sinir, dugumler, imlec = simdi - dt.timedelta(days=gun), [], None
    for _ in range(20):                                                  # en çok 2000 dağıtım (ölçüm 27 Eyl: toplam 839)
        q = ('query($o:String!,$n:String!,$c:String){repository(owner:$o,name:$n){deployments(first:100,after:$c,orderBy:'
             '{field:CREATED_AT,direction:DESC}){pageInfo{hasNextPage endCursor} nodes{createdAt environment latestStatus{state}}}}}')
        arg = ["api", "graphql", "-f", "query=" + q, "-F", "o=" + sahip, "-F", "n=" + ad] + (["-F", "c=" + imlec] if imlec else [])
        d = _gh(*arg)["data"]["repository"]["deployments"]
        dugumler += d["nodes"]
        if not d["pageInfo"]["hasNextPage"] or any(zaman_coz(x["createdAt"]) < sinir for x in d["nodes"]):
            break
        imlec = d["pageInfo"]["endCursor"]
    return dagitim_siniflari([x for x in dugumler if zaman_coz(x["createdAt"]) >= sinir])


def github_siniflari(prlar, olaylar, sayac=None):
    """Saf: PR'lar [{createdAt, closedAt, mergedAt, comments:{nodes:[{createdAt}]}}] + depo olayları [{type, created_at, payload:{ref_type}}]
    → sayaç (kaynak "depo", oturum "-"). Tarama B #3-#6: PR açıldı H6 · birleşti H5 · birleşmeden kapandı H14 · yorum H10 ·
    push H5 · dal açıldı H6 · dal silindi H14. PR başlığı, gövdesi, yorum metni, kişi adı, dal adı ALINMAZ."""
    sayac = {} if sayac is None else sayac

    def ekle(ts, sinif, alt):
        try:
            g = gun_of(zaman_coz(ts))
        except (TypeError, ValueError):
            return
        say_ekle(sayac, "depo", "-", g, sinif)
        say_ekle(sayac, "depo", "-", g, sinif, alt)
    for p in prlar:
        if p.get("createdAt"):
            ekle(p["createdAt"], "H6", "pr_acildi")
        if p.get("mergedAt"):
            ekle(p["mergedAt"], "H5", "pr_birlesti")
        elif p.get("closedAt"):
            ekle(p["closedAt"], "H14", "pr_kapandi")
        for c in ((p.get("comments") or {}).get("nodes") or []):
            if isinstance(c, dict) and c.get("createdAt"):
                ekle(c["createdAt"], "H10", "pr_yorum")
    for e in olaylar:
        t, ts = e.get("type"), e.get("created_at")
        rt = (e.get("payload") or {}).get("ref_type")
        if t == "PushEvent":
            ekle(ts, "H5", "push")
        elif t == "CreateEvent" and rt == "branch":
            ekle(ts, "H6", "dal")
        elif t == "DeleteEvent" and rt == "branch":
            ekle(ts, "H14", "dal_silindi")
    return sayac


def oku_github(simdi, depo=DEPO_AD, gun=SINIF_GUN):
    sahip, ad = depo.split("/", 1)
    sinir, prlar, imlec = simdi - dt.timedelta(days=gun), [], None
    for _ in range(10):
        q = ('query($o:String!,$n:String!,$c:String){repository(owner:$o,name:$n){pullRequests(first:100,after:$c,orderBy:'
             '{field:UPDATED_AT,direction:DESC}){pageInfo{hasNextPage endCursor} nodes{createdAt closedAt mergedAt updatedAt '
             'comments(last:100){nodes{createdAt}}}}}}')
        arg = ["api", "graphql", "-f", "query=" + q, "-F", "o=" + sahip, "-F", "n=" + ad] + (["-F", "c=" + imlec] if imlec else [])
        d = _gh(*arg)["data"]["repository"]["pullRequests"]
        prlar += d["nodes"]
        if not d["pageInfo"]["hasNextPage"] or any(zaman_coz(x["updatedAt"]) < sinir for x in d["nodes"]):
            break
        imlec = d["pageInfo"]["endCursor"]
    olaylar = []
    for s in (1, 2, 3):                                                  # olay API'si son 300 olayı verir (tarama B #6)
        parti = _gh("api", "repos/%s/events?per_page=100&page=%d" % (depo, s))
        olaylar += [{"type": e.get("type"), "created_at": e.get("created_at"),
                     "payload": {"ref_type": (e.get("payload") or {}).get("ref_type")}} for e in parti if isinstance(e, dict)]
        if len(parti) < 100:
            break
    return github_siniflari(prlar, olaylar), {"pr": len(prlar), "olay": len(olaylar)}


N8N_MOD = {"webhook": ("H10", "webhook"), "trigger": ("H12", "zamanli"), "cron": ("H12", "zamanli"), "manual": (None, "elle")}


def n8n_sinif_sayaclari(akislar, calismalar, simdi, gun=N8N_GUN, sayac=None):
    """Saf: akış listesi [{id, name, createdAt, updatedAt}] + çalışmalar → sayaç (kaynak "akis", oturum "-"). Tarama B #12-#14:
    başarılı H5 / hatalı H4 (her biri gerçek · sınama · toplayıcının kendi yazımı diye alt dökümle) · webhook = gelen H10 · zamanlı =
    tetiklenen H12 · akış sürümü (updatedAt) H5 akis_surum · yeni akış H6. Akış adı yalnız sınıf için okunur, pakete girmez."""
    sayac = {} if sayac is None else sayac
    sinir = simdi - dt.timedelta(days=gun)
    ad = {str(w.get("id")): str(w.get("name", "")) for w in akislar}
    for w in akislar:
        for alan, sinif, alt in (("updatedAt", "H5", "akis_surum"), ("createdAt", "H6", "akis_yeni")):
            try:
                an = zaman_coz(w[alan])
            except (KeyError, TypeError, ValueError):
                continue
            if an >= sinir:
                say_ekle(sayac, "akis", "-", gun_of(an), sinif)
                say_ekle(sayac, "akis", "-", gun_of(an), sinif, alt)
    for c in calismalar:
        try:
            sonuc = N8N_SONUC.get(c.get("status"))
            an = zaman_coz(c["startedAt"])
        except (KeyError, TypeError, ValueError, AttributeError):
            continue
        if not sonuc or an < sinir:
            continue
        kod, tur = n8n_sinif(ad.get(str(c.get("workflowId")), ""))
        tur_alt = "toplayici" if kod is None else ("sinama" if tur == SINAMA_TUR else "gercek")
        g = gun_of(an)
        sinif = "H5" if sonuc == "basarili" else "H4"
        say_ekle(sayac, "akis", "-", g, sinif)
        say_ekle(sayac, "akis", "-", g, sinif, tur_alt)
        msinif, malt = N8N_MOD.get(str(c.get("mode")), (None, "diger_mod"))
        if msinif:
            say_ekle(sayac, "akis", "-", g, msinif)
            say_ekle(sayac, "akis", "-", g, msinif, malt)
    return sayac


_LOG_ZAMAN = re.compile(r"^(\d{4}-\d\d-\d\d) \d\d:\d\d:\d\d")


def toplayici_log_siniflari(metin):
    """Saf: launchd günlüğü (recla-hareket.log) → sayaç (kaynak "toplayici", oturum "-"). Kapsam eki (e) + tarama B #11: kesinti
    NABZIN üzerine yazılmasın, ekle-yalnız H4 olsun. Zamanlı satır: "gönderildi" → H5 gonderim. Zamansız hata satırı (betik hiç
    koşmadığı için zaman basamaz: exit 127) ÖNCEKİ zamanlı satırın gününe yazılır (yoksa sonrakinin): "No such file" → H4 dosya_yok,
    öteki hata → H4 cikis. Bir Python traceback'i (çerçeveleri, istisna satırı, zincirli "During handling…" devamı) TEK kesintidir:
    tek H4 (denetçi #89 B3). Günlüğün metni (yol, cevap gövdesi) pakete girmez."""
    sayac, gun, bekleyen, iz = {}, None, [], None                    # iz: None · "govde" · "son" (istisna satırı geçti) · "zincir"
    for l in metin.splitlines():
        m = _LOG_ZAMAN.match(l)
        k = katla(l)
        if m:
            gun, iz = m.group(1), None
            for alt in bekleyen:
                say_ekle(sayac, "toplayici", "-", gun, "H4")
                say_ekle(sayac, "toplayici", "-", gun, "H4", alt)
            bekleyen = []
        elif iz == "govde":
            if not l.strip() or l[:1] in (" ", "\t"):
                continue
            iz = "son"                                                    # istisna satırı: aynı kesintinin parçası
            continue
        elif iz:
            if not l.strip():
                continue
            if "during handling of the above exception" in k or "above exception was the direct cause" in k:
                iz = "zincir"
                continue
            if iz == "zincir" and "traceback (most recent call last)" in k:
                iz = "govde"
                continue
            iz = None                                                     # traceback bitti: satır olağan yoldan sayılır
        if not m and "traceback (most recent call last)" in k:
            iz = "govde"
        alt = None
        if "no such file" in k or "command not found" in k:
            alt = "dosya_yok"
        elif re.search(r"traceback|hareketdurdu|error|hata:|durdu|exit(?: code)? [1-9]", k) and "gonderildi" not in k:
            alt = "cikis"
        if alt:
            if gun:
                say_ekle(sayac, "toplayici", "-", gun, "H4")
                say_ekle(sayac, "toplayici", "-", gun, "H4", alt)
            else:
                bekleyen.append(alt)
        elif "gonderildi" in k and gun and m:
            say_ekle(sayac, "toplayici", "-", gun, "H5")
            say_ekle(sayac, "toplayici", "-", gun, "H5", "gonderim")
    return sayac


def oku_toplayici_log(yol=None):
    yol = pathlib.Path(yol or TOPLAYICI_LOG)
    if not yol.is_file():
        return {}, {"durum": "kurulmadi", "satir": 0}
    try:
        return toplayici_log_siniflari(yol.read_text(encoding="utf-8", errors="replace")), {"durum": "okundu"}
    except OSError as e:
        return {}, {"durum": "okunamadi", "satir": 0, "neden": type(e).__name__}


_SHORTSTAT = re.compile(r"(\d+) files? changed(?:, (\d+) insertions?\(\+\))?(?:, (\d+) deletions?\(-\))?")


def kod_siniflari(metin, onek="", sayac=None):
    """Saf: `git log --first-parent --diff-merges=first-parent --shortstat --format=%x1e%cI` çıktısı → sayaç (kaynak "git", oturum "-",
    H26 kodlanan): ana daldaki her adımın (PR birleşmesi dahil, birinci ebeveyne göre) dosya · eklenen · silinen satır sayısı ve adım
    sayısı. onek "emek_": aynı ölçü `--no-merges` ile (dallarda yazılıp main'e ulaşan her commit; şefin 27 Eyl ölçüsü bu tanım).
    Karakter sayısı ████ (yamanın tamamını okumak gerekir; 15 dk'lık turda ölçülmedi). Commit konusu, dosya adı ALINMAZ."""
    sayac, gun = ({} if sayac is None else sayac), None
    for l in metin.split("\n"):                     # splitlines() DEĞİL: \x1e'yi de satır sonu sayar, ayraç kaybolur
        if l.startswith("\x1e"):
            try:
                gun = gun_of(zaman_coz(l[1:].strip()))
            except ValueError:
                gun = None
                continue
            say_ekle(sayac, "git", "-", gun, "H26", onek + "commit")
            continue
        m = _SHORTSTAT.search(l)
        if m and gun:
            for i, alt in ((1, "dosya"), (2, "eklenen"), (3, "silinen")):
                if m.group(i):
                    say_ekle(sayac, "git", "-", gun, "H26", onek + alt, int(m.group(i)))
    return sayac


def oku_kod(simdi, depo=DEPO, ref="origin/main", gun=SINIF_GUN):
    bas = (simdi - dt.timedelta(days=gun)).astimezone(TR_SAAT).strftime("%Y-%m-%d")
    sayac = {}
    for onek, secim in (("", ["--first-parent", "--diff-merges=first-parent"]), ("emek_", ["--no-merges"])):
        try:
            r = subprocess.run(["git", "-C", str(depo), "log", ref, *secim, "--shortstat",
                                "--since=%sT00:00:00+03:00" % bas, "--format=%x1e%cI"], capture_output=True, timeout=120)
        except (OSError, subprocess.TimeoutExpired) as e:
            return {}, {"durum": "okunamadi", "neden": type(e).__name__}
        if r.returncode:
            return {}, {"durum": "okunamadi", "neden": "git %d" % r.returncode}
        kod_siniflari(r.stdout.decode("utf-8", "replace"), onek, sayac)
    return sayac, {"durum": "okundu"}


def siniflar_paketle(sayac, simdi, gun=SINIF_GUN):
    """Sayaç → paket listesi [[kaynak, oturum, gün, sınıf, alt, sayı], …]: yalnız son `gun` gün ve bugün (gelecek gün atılır), sıfır
    atılır, sıralı. Ardından kapı (sinif_kapisi): kural dışı tek değer bütün listeyi DURDURUR."""
    alt_g, ust_g = gun_of(simdi - dt.timedelta(days=gun)), gun_of(simdi + GELECEK_TOLERANS)
    liste = sorted([list(k) + [v] for k, v in sayac.items() if v and alt_g <= k[2] <= ust_g])
    sinif_kapisi(liste)
    return liste


def sinif_kapisi(liste):
    """① YAPI: her öğe altı parçalı; kaynak · sınıf · alt kümeden, oturum 8 onaltılık ya da "-", gün tarih, sayı aralıkta.
    ② METİN: listenin JSON'unda YASAK 0 (emniyet: değerler zaten kapalı kümeden). Kural dışı → DURUR (liste gönderilmez)."""
    if not isinstance(liste, list):
        raise HareketDurdu("sınıf: liste değil")
    for x in liste:
        if not (isinstance(x, list) and len(x) == 6):
            raise HareketDurdu("sınıf: sayaç altı parçalı değil")
        kaynak, oturum, gun, sinif, alt, n = x
        if kaynak not in SINIF_KAYNAK or sinif not in HS.SINIF or alt not in ALT_KOD:
            raise HareketDurdu("sınıf: kaynak · sınıf ya da alt kümede yok (serbest metin?)")
        if not (oturum == "-" or (isinstance(oturum, str) and _KISA.match(oturum))):
            raise HareketDurdu("sınıf: oturum kısa kimlik değil")
        if not (isinstance(gun, str) and re.match(r"^\d{4}-\d\d-\d\d$", gun)):
            raise HareketDurdu("sınıf: gün biçimi dışı")
        if type(n) is not int or not (0 < n <= SINIF_UST):
            raise HareketDurdu("sınıf: sayı aralık dışı")
    if YASAK.search(json.dumps(liste, ensure_ascii=False)):
        raise HareketDurdu("sınıf: listede yasak iz")
    return True


def sinif_ozeti(sayac, simdi):
    """Kuru çıktı ve sınama için: sınıf başına toplam (alt "") · bugün · H4/H10/H12 alt dökümü · H25/H26 alanları. Tarama A'nın
    tablosuyla karşılaştırılır (tüm zaman ↔ bugün)."""
    bugun = gun_of(simdi)
    out = {"toplam": {}, "bugun": {}, "kaynak": {}, "alt": {}}
    for (kaynak, oturum, gun, sinif, alt), n in sayac.items():
        if alt == "":
            out["toplam"][sinif] = out["toplam"].get(sinif, 0) + n
            out["kaynak"].setdefault(kaynak, {})
            out["kaynak"][kaynak][sinif] = out["kaynak"][kaynak].get(sinif, 0) + n
            if gun == bugun:
                out["bugun"][sinif] = out["bugun"].get(sinif, 0) + n
        elif sinif != "H3" and not (sinif == "H25" and oturum == "-"):
            d = out["alt"].setdefault(sinif, {})
            d[alt] = d.get(alt, 0) + n
            if gun == bugun:
                d = out["alt"].setdefault(sinif + "_bugun", {})
                d[alt] = d.get(alt, 0) + n
    return out


def sinif_kaynak_durumu(ad, say, satir):
    """0088 nabız kaynak durumu: durum · satir (sayaç sayısı) · dosya (okunan döküm) · suruyor (sonucu beklenen çağrı)."""
    d = {"durum": say.get("durum") or "kurulmadi"}
    if d["durum"] == "okundu":
        d["satir"] = satir
        for a in ("dosya", "suruyor"):
            if isinstance(say.get(a), int):
                d[a] = say[a]
    return d


# ——— Paket ————————————————————————————————————————————————————————————————————————————————————————————————
def yapi_suz(satirlar):
    """D3: yapı kapısından geçmeyen SATIR atlanır ve sayılır (bütün paket düşmez). Atlanan satır pakete girmediği için
    sızıntı değildir; metin kapısı (iğneler) yine bütün paket üzerinde DURUR, çünkü iz bulunması hata demektir."""
    gecen, atlanan = [], 0
    for s in satirlar:
        try:
            yapi_kapisi([s])
            gecen.append(s)
        except HareketDurdu:
            atlanan += 1
    return gecen, atlanan


def paketle(satirlar, gizli, simdi):
    """Saf (sınanabilir): tekilleştir → D2 pencere (son PENCERE_GUN gün; gelecek zaman atılır) → en yeni PAKET_UST →
    D3 satır başına yapı süzgeci → iki kapı. Dönüş (paket, sayaç)."""
    tekil = {}
    for s in satirlar:
        tekil[s["id"]] = s
    alt, ust = simdi - dt.timedelta(days=PENCERE_GUN), simdi + GELECEK_TOLERANS
    say = {"gelen": len(tekil), "pencere_disi": 0, "gelecek": 0, "kesilen": 0, "yapi_disi": 0}
    icerde = []
    for s in tekil.values():
        try:
            an = zaman_coz(s["zaman"])
        except (ValueError, KeyError, TypeError):
            say["yapi_disi"] += 1
            continue
        if an < alt:
            say["pencere_disi"] += 1
        elif an > ust:
            say["gelecek"] += 1
        else:
            icerde.append(s)
    icerde.sort(key=lambda s: (s["zaman"], s["id"]), reverse=True)
    if len(icerde) > PAKET_UST:
        say["kesilen"] = len(icerde) - PAKET_UST
        icerde = icerde[:PAKET_UST]
    gecen, atlanan = yapi_suz(icerde)
    say["yapi_disi"] += atlanan
    yapi_kapisi(gecen)
    paket = {"surum": SURUM, "satirlar": gecen}
    # İğneler (dizin · dal · akış adlarının sözcükleri) sabit sözlüklü alanlarda aranır; konuşma özeti kendi süzgecinden geçer
    # (ölçüldü 25 Eyl: 344 özetin 131'i "bağımsız · yanlış · kimlik" gibi sıradan sözcüklerle iğneye takılıyordu).
    metin_kapisi(json.dumps(ozetsiz(paket), ensure_ascii=False), gizli)
    ozet_kapisi(gecen)
    say["giden"] = len(gecen)
    return paket, say


def ozetsiz(paket):
    """Metin kapısına giden kopya: serbest metin alanları (özet · adım açıklaması) kendi süzgeçlerinden geçer, iğne araması dışında."""
    return dict(paket, satirlar=[dict(s, ozet=None, adimlar=[[a[0], a[1], None, a[3]] for a in s["adimlar"]] if s.get("adimlar") else s.get("adimlar"))
                                 for s in paket["satirlar"]])


def ozet_kapisi(satirlar):
    """② METİN (özet + adım): her dolu ozet süzgeçten geçmeli ve YASAK taşımamalı; her adım açıklaması adım süzgecinden; yoksa paket
    DURUR (yapı süzgecinin arkasında emniyet)."""
    for i, s in enumerate(satirlar, 1):
        o = s.get("ozet")
        if o is not None and (not isinstance(o, str) or ozet_suz(o) is not None or YASAK.search(o)):
            raise HareketDurdu("metin: %d. satırın özeti süzgeçten geçmiyor" % i)
        for a in s.get("adimlar") or []:
            if a[2] is not None and (adim_suz(a[2]) is not None or YASAK.search(a[2])):
                raise HareketDurdu("metin: %d. satırın bir adım açıklaması süzgeçten geçmiyor" % i)
    return True


def paket_surumu(paket, surum):
    """Yazıcıya giden ANA paket. 3: bütün alanlar (ajan alanları ajan dışı satırda boş) + kaynak durumu (0083); ajan satırları ayrı
    paketlerde (ajan_paketleri). 2: 0082 alanları, ajan satırı ve ajan kaynağının durumu yok. 1: 0078 alanları; konuşma ve ajan
    satırı sürüm 1'de taşınamaz, gitmez."""
    ana = [s for s in paket["satirlar"] if s["kaynak"] != "ajan"]
    kaynaklar = paket.get("kaynaklar") or {}
    if surum >= 4:                                   # 0088: + sınıf sayaçlarının ilk dilimi + yeni kaynak durumları
        return {"surum": 4, "satirlar": ana, "kaynaklar": kaynaklar, "sv": HS.SURUM,
                "siniflar": (paket.get("siniflar") or [])[:SINIF_PAKET]}
    # 0088 uygulanmadan: "dal_esitleme" etiketi eski yazıcının sözlüğünde YOK (paket hepsi ya da hiç reddedilir) → eski etiket
    ana = [eski_bicim(s) for s in ana]
    kaynaklar = {k: v for k, v in kaynaklar.items() if k not in DIS_KAYNAK}
    if surum == 3:
        return {"surum": 3, "satirlar": ana, "kaynaklar": kaynaklar}
    if surum == 2:
        return {"surum": 2, "satirlar": [{k: s[k] for k in ALANLAR_V2} for s in ana],
                "kaynaklar": {k: v for k, v in kaynaklar.items() if k != "ajan"}}
    return {"surum": 1, "satirlar": [{k: s[k] for k in ALANLAR_V1} for s in ana if s["kaynak"] != "konusma"]}


def eski_bicim(s):
    """0088 öncesi yazıcı için dal eşitleme satırı eski etiketiyle gider (şişme 0088 uygulanınca düzelir; satır kimliği aynı)."""
    if s["etiket"] != ESITLEME_ETIKET:
        return s
    return dict(s, etiket="birlesme_robot" if s["robot"] == "birlestirme" else "birlesme_insan")


def sinif_paketleri(paket):
    """Ana paketin taşıdığı ilk dilimden sonra kalan sınıf sayaçları: yalnız sayaç taşıyan sürüm 4 paketleri (satırlar boş)."""
    kalan = (paket.get("siniflar") or [])[SINIF_PAKET:]
    return [{"surum": 4, "satirlar": [], "kaynaklar": paket.get("kaynaklar") or {}, "sv": HS.SURUM,
             "siniflar": kalan[i:i + SINIF_PAKET]} for i in range(0, len(kalan), SINIF_PAKET)]


# ——— 0083 · ajan paketleri ve defter (yalnız yeni ya da değişen koşu gider) ——————————————————————————————————————————————————
def ajan_izi(s):
    """Satırın parmak izi (iç kanıt hariç): aynı koşu değişmeden ikinci kez gönderilmez; bitince değişen koşu yeniden gider."""
    return hashlib.sha1(json.dumps(ic_kanitsiz(s), sort_keys=True, ensure_ascii=False).encode("utf-8")).hexdigest()


def defter_oku(yol=None):
    """Toplayıcının iç defteri: {kimlik: {iz, oturum, ajan, ust_ajan, gonderildi}}. Yoksa ya da okunamazsa boş (hepsi yeniden gider:
    yazıcı aynı kimliği ikinci kez yeni satır yapmaz, zarar yok). Defter YAYINA ÇIKMAZ."""
    yol = pathlib.Path(yol or AJAN_DEFTER)
    try:
        v = json.loads(yol.read_text(encoding="utf-8"))
        return v.get("kosular", {}) if isinstance(v, dict) and isinstance(v.get("kosular"), dict) else {}
    except (OSError, ValueError, UnicodeError):
        return {}


def gonderilecek(satirlar, defter):
    """Defterdeki izi farklı (ya da hiç olmayan) koşular: yeni koşu, sonradan biten koşu, süzgeci değişen adım. Aynısı gitmez."""
    return [s for s in satirlar if (defter.get(s["id"]) or {}).get("iz") != ajan_izi(s)]


def defter_isle(defter, satirlar, simdi):
    """Gönderimi yazıcı onaylamış satırları deftere işler (bellekte; dosyaya defter_yaz yazar). İç kanıt eşi burada tutulur."""
    for s in satirlar:
        k = s.get("_kanit") or {}
        defter[s["id"]] = {"iz": ajan_izi(s), "oturum": k.get("oturum"), "ajan": k.get("ajan"), "ust_ajan": k.get("ust_ajan"),
                           "gonderildi": iso(simdi)}
    return defter


def defter_yaz(defter, yol=None):
    """Atomik yazım (geçici dosya + yeniden adlandırma). YALNIZ --gonder, yazıcı 2xx döndükten sonra çağırır."""
    yol = pathlib.Path(yol or AJAN_DEFTER)
    yol.parent.mkdir(parents=True, exist_ok=True)
    gecici = yol.with_name(yol.name + ".yeni")
    gecici.write_text(json.dumps({"surum": 1, "kosular": defter}, ensure_ascii=False, sort_keys=True), encoding="utf-8")
    os.replace(str(gecici), str(yol))


def ajan_paketleri(satirlar, kaynaklar, ust_bayt=AJAN_PAKET_BAYT, ust_satir=AJAN_PAKET_SATIR, surum=3):
    """Ajan satırları (adımlarıyla) sürüm 3 paketlerine bölünür: her paket en çok ust_satir satır ve ust_bayt bayt. En eskiden en yeniye
    (yarıda kesilen gönderimde defter yalnız giden paketleri işler). Her pakette bütün kaynak durumu (yazıcı nabzı değiştirir)."""
    paketler, parca, boy = [], [], 0
    for s in sorted(satirlar, key=lambda s: (s["zaman"], s["id"])):
        b = len(json.dumps(ic_kanitsiz(s), ensure_ascii=False).encode("utf-8"))
        if parca and (len(parca) >= ust_satir or boy + b > ust_bayt):
            paketler.append(parca)
            parca, boy = [], 0
        parca.append(s)
        boy += b
    if parca:
        paketler.append(parca)
    # 0088: sürüm 4'te ajan paketi de sürüm 4 gider (satırlar aynı, sayaç yok): yazıcı yeni kaynak durumlarını nabızda KORUR. Sürüm 3
    # paketi 0083 yazıcısına gider; o yeni kaynak adlarını tanımaz (hepsi ya da hiç) ve nabzın kaynak durumunu baştan yazar.
    if surum >= 4:
        return [{"surum": 4, "satirlar": [ic_kanitsiz(s) for s in p], "kaynaklar": kaynaklar or {}, "sv": HS.SURUM, "siniflar": []}
                for p in paketler], paketler
    eski = {k: v for k, v in (kaynaklar or {}).items() if k not in DIS_KAYNAK}
    return [{"surum": 3, "satirlar": [ic_kanitsiz(s) for s in p], "kaynaklar": eski} for p in paketler], paketler


def ajan_paketle(satirlar, gizli, simdi):
    """Ajan satırlarının kapıları: gelecek zaman atılır (pencere YOK: 1.478 koşunun hepsi, hiçbiri atlanmaz), satır başına yapı süzgeci
    (kural dışı satır atlanır, sayılır), metin kapısı (serbest metin alanları dışında iğne ve YASAK 0), özet ve adım kapısı."""
    ust = simdi + GELECEK_TOLERANS
    say = {"gelen": len(satirlar), "gelecek": 0, "yapi_disi": 0}
    icerde = []
    for s in satirlar:
        if zaman_coz(s["zaman"]) > ust:
            say["gelecek"] += 1
        else:
            icerde.append(s)
    gecen, atlanan = [], 0
    for s in icerde:
        try:
            yapi_kapisi([ic_kanitsiz(s)])
            gecen.append(s)
        except HareketDurdu:
            atlanan += 1
    say["yapi_disi"] = atlanan
    temiz = [ic_kanitsiz(s) for s in gecen]
    metin_kapisi(json.dumps(ozetsiz({"satirlar": temiz}), ensure_ascii=False), gizli)
    ozet_kapisi(temiz)
    say["giden"] = len(gecen)
    return gecen, say


def topla(n8n=True, simdi=None, ajan=True, sinif=True, dis=True):
    """sinif: 0088 sınıf sayaçları (oturum dökümleri · kodlanan · toplayıcı günlüğü; n8n anahtarı varsa akış). dis: ağ isteyen
    sayaç kaynakları (GitHub dağıtım ve PR/olay: gh CLI, salt okuma). Sınama dis=False koşar (ağ 0)."""
    simdi = simdi or dt.datetime.now(TR_SAAT)
    soz = musteri_sozlugu() if ajan else None        # ilk iş: sözlük okunamazsa hiçbir kaynak okunmadan durur (gönderim yok)
    satirlar, gizli, notlar = [], set(), {}
    sayac, sinif_not = {}, {}
    k, g, say = oku_kayit(simdi=simdi)
    satirlar += k; gizli |= g; notlar["kayit"] = dict(say, satir=len(k))
    gs, gg = oku_git(simdi=simdi)
    satirlar += gs; gizli |= gg; notlar["git"] = {"satir": len(gs)}
    anahtar = os.environ.get("N8N_API_KEY", "").strip()
    if n8n and anahtar:
        try:
            nsay = {}
            ns, ng = oku_n8n(anahtar, say=nsay, ham=sayac if sinif else None, simdi=simdi)
            satirlar += ns; gizli |= ng
            notlar["n8n"] = dict(nsay, satir=len(ns), sinama=sum(1 for s in ns if s["tur"] == SINAMA_TUR))
        except (urllib.error.URLError, OSError, ValueError) as e:
            notlar["n8n"] = {"satir": 0, "atlandi": "okunamadı (%s)" % type(e).__name__}
    else:
        notlar["n8n"] = {"satir": 0, "atlandi": "N8N_API_KEY ortamda yok (kasa.sh n8n-api -- ile koş)"}
    notlar["events"] = {"satir": 0, "atlandi": "████ service yolu yok (kasada supabase-db yok), anon RLS []"}
    ks, ksay = oku_konusma()
    satirlar += ks; notlar["konusma"] = ksay
    paket, psay = paketle(satirlar, gizli, simdi)
    notlar["paket"] = psay
    if ajan:
        ajs, asay = oku_ajan(simdi=simdi, sozluk=soz, igne=igne_kimlik(gizli))
        if asay.get("durum") == "okundu":
            ajs, apsay = ajan_paketle(ajs, gizli, simdi)
            asay["paket"] = apsay
        notlar["ajan"] = asay
        paket["ajan"] = ajs
    else:
        notlar["ajan"] = {"durum": "kurulmadi", "satir": 0}
        paket["ajan"] = []
    if sinif:
        ot, osay = oku_oturum(simdi=simdi, ajan=ajan)
        sayac.update(ot)
        sinif_not["oturum"] = sinif_kaynak_durumu("oturum", osay, sum(1 for k in ot if k[0] == "oturum"))
        notlar["oturum"] = osay
        kd, ksay = oku_kod(simdi)
        sayac.update(kd)
        tl, tsay = oku_toplayici_log()
        sayac.update(tl)
        sinif_not["toplayici"] = sinif_kaynak_durumu("toplayici", tsay, len(tl))
        for ad, fn in (("dagitim", oku_dagitim), ("depo", oku_github)):
            if not dis:
                sinif_not[ad] = {"durum": "kurulmadi"}
                continue
            try:
                ds, dsay = fn(simdi)
                sayac.update(ds)
                sinif_not[ad] = {"durum": "okundu", "satir": len(ds)}
                notlar[ad] = dsay
            except (OSError, ValueError, KeyError, TypeError) as e:
                sinif_not[ad] = {"durum": "okunamadi"}
                notlar[ad] = {"atlandi": "okunamadı (%s)" % type(e).__name__}
        paket["siniflar"] = siniflar_paketle(sayac, simdi)
        notlar["sinif"] = {"sayac": len(sayac), "giden": len(paket["siniflar"]), "kod": ksay.get("durum"),
                           "ozet": sinif_ozeti(sayac, simdi)}
    else:
        paket["siniflar"] = []
    paket["kaynaklar"] = kaynak_durumu(notlar)
    paket["kaynaklar"].update(sinif_not)
    return paket, notlar, gizli


def kaynak_durumu(notlar):
    """Sayfanın kaynak satırı (0082/0083 nabız.kaynaklar; beyaz liste: durum · satir · reddedilen · kanitsiz · suruyor · kosan · adim
    · gizli). Her kaynak ya okundu, ya okunamadı, ya kurulmadı. Kurulmamış kaynak 0 diye yazılmaz (XJUqWH34:15 "pretend" yasağı)."""
    n = notlar.get("n8n", {})
    k = notlar.get("konusma", {})
    a = notlar.get("ajan", {})
    out = {"git": {"durum": "okundu", "satir": notlar["git"]["satir"]},
           "kayit": {"durum": "okundu", "satir": notlar["kayit"]["satir"]},
           "akis": {"durum": "okunamadi"} if "atlandi" in n else {"durum": "okundu", "satir": n.get("satir", 0)},
           "olay": {"durum": "kurulmadi"}}
    if k.get("durum") == "okundu":
        out["konusma"] = {"durum": "okundu", "satir": k["satir"], "reddedilen": reddedilen_toplam(k), "kanitsiz": k.get("kanitsiz", 0)}
    else:
        out["konusma"] = {"durum": k.get("durum") or "kurulmadi"}
    if a.get("durum") == "okundu":
        out["ajan"] = {"durum": "okundu", "satir": (a.get("paket") or {}).get("giden", a.get("satir", 0)), "suruyor": a.get("suruyor", 0),
                       "kosan": a.get("kosan", 0), "adim": a.get("adim", 0), "gizli": a.get("gizli", 0), "dokumsuz": a.get("dokumsuz", 0)}
    else:
        out["ajan"] = {"durum": a.get("durum") or "kurulmadi"}
    return out


def gercek_mi(s):
    """D1: sayfanın "hareket" sayısına giren satır. Sınama ve eski sürüm çalışması ayrı sayılır; H1: konuşma kaydı da ayrı; 0083: ajan
    koşusu da ayrı (rol başına)."""
    return s["tur"] not in (SINAMA_TUR, KONUSMA_TUR, AJAN_TUR)


SATIR_ALAN = tuple(k for k in ALANLAR_V2 if k not in ("id", "sahip"))   # okuyucunun satırı: kimlik ve sahip dönmez


def ozet(satirlar, simdi, n=30, konusma=True, kaynaklar=None, sahip_fn=None):
    """0078/0082 robot_hareket_oku() ile AYNI biçim (basılı son durum = canlı cevabın biçimi).
    D1: s24 · g7 · toplam · ilk ve dağılımlar yalnız GERÇEK iş; sınama24 · sinama7 · sinama_toplam ayrı.
    H1: konusma=False iken konuşma satırı hiç yok (robot_hareket_oku(n) varsayılanı: /robots bölümü); True iken listede ve
    konusma24 · konusma7 · konusma_toplam sayaçlarında (robot_hareket_oku(n, true): /robots/hareket)."""
    an = lambda s: zaman_coz(s["zaman"])
    gecmis = [s for s in satirlar if an(s) <= simdi and s["kaynak"] != "ajan" and (konusma or s["kaynak"] != "konusma")]
    gercek = [s for s in gecmis if gercek_mi(s)]
    sinama = [s for s in gecmis if s["tur"] == SINAMA_TUR]
    konus = [s for s in gecmis if s["tur"] == KONUSMA_TUR]
    son24 = lambda xs: sum(1 for s in xs if an(s) > simdi - dt.timedelta(hours=24))
    son7 = lambda xs: [s for s in xs if an(s) > simdi - dt.timedelta(days=7)]
    s7 = son7(gercek)
    def dag(alan):
        d = {}
        for s in s7:
            d[s[alan]] = d.get(s[alan], 0) + 1
        return d
    son = []
    for s in sorted(gecmis, key=lambda s: (s["zaman"], s["id"]), reverse=True)[:n]:
        tr, en = ETIKET[s["etiket"]]
        r = dict({k: s.get(k) for k in SATIR_ALAN}, tr=tr, en=en)
        if sahip_fn is not None:
            r["sahip"] = sahip_fn(s)                                   # 0083: görünürlük kuralıyla yazılan sahip
        son.append(r)
    sayac = {"s24": son24(gercek), "g7": len(s7), "toplam": len(gercek),
             "ilk": min((s["zaman"] for s in gercek), default=None),
             "sinama24": son24(sinama), "sinama7": len(son7(sinama)), "sinama_toplam": len(sinama),
             "tur": dag("tur"), "sonuc": dag("sonuc"), "robot": dag("robot")}
    if konusma:
        sayac.update(konusma24=son24(konus), konusma7=len(son7(konus)), konusma_toplam=len(konus))
    o = {"surum": SURUM, "yazici": YAZICI_SURUM, "simdi": iso(simdi), "son_yazim": iso(simdi), "son": son, "sayac": sayac}
    if kaynaklar is not None:
        o["kaynaklar"] = kaynaklar
    return o


def gorunur_mu(s, izleyen):
    """GÖRÜNÜRLÜK KURALI (0083; kullanıcı 25 Eyl: "recla app tum musterilerde olur, tum musteriler de /recla da olur, ama bir baska
    musteri bir baska musteride olmaz"). İzleyen None (/robots, /robots/hareket) ya da "recla" (/recla portalı): bütün satırlar.
    Müşteri portalı: sahibi Recla ya da o müşteri olan satır; başka müşterinin ve sahipsiz satır (sürüm 1 dönemi) ASLA."""
    if izleyen in (None, "recla"):
        return True
    return s.get("sahip") in ("recla", izleyen)


def sahip_goster(sahip, izleyen, izinli=()):
    """Yayına çıkan sahip: "recla" · izleyenin kendisi · ad izni kayıtlı müşteri · öteki müşteri "musteri" (ad yazılmaz). Supervise'ın
    ad izni 25 Eyl 18:32'den beri ASKIDA (vakalar/supervise-geo.izin.json "durum_25eyl"): izinli boş, /recla'da "müşteri" yazar."""
    if sahip in (None, "recla") or sahip == izleyen or sahip in izinli:
        return sahip
    return GENEL_MUSTERI


def ajan_satiri(s, izleyen=None, izinli=()):
    """Okuyucunun ajan satırı (0083 ile aynı biçim): iç kanıt, kimlik ve adım metinleri yok; kosu = kimliğin ilk 12 hanesi (log bağlantısı)."""
    ad = s["adimlar"] or []
    return {"zaman": s["zaman"], "rol": s["robot"], "ust": s["ust"], "tus": s["tus"], "sonuc": s["sonuc"], "sure_sn": s["sure_sn"],
            "arac": s["arac"], "jeton": s["jeton"], "ozet": s["ozet"], "sahip": sahip_goster(s["sahip"], izleyen, izinli),
            "kosu": s["id"][:12], "adim": len(ad), "gizli": sum(1 for a in ad if a[3])}


def ajan_blok(satirlar, simdi, izleyen=None, izinli=(), n=10, kaynaklar=None):
    """0083 okuyucularının "ajan" bölümü: sayaç (toplam · 24 saat · 7 gün · rol başına · durum · tuş), koşan (toplayıcının son
    turunda bitmemiş ve son yazımı KOSAN_DK dk'dan yeni koşu sayısı; yoksa null) ve son n koşu. Yalnız izleyenin görebildiği satır."""
    aj = [s for s in satirlar if s["kaynak"] == "ajan" and zaman_coz(s["zaman"]) <= simdi and gorunur_mu(s, izleyen)]
    say = lambda alan: {k: sum(1 for s in aj if s[alan] == k) for k in sorted({s[alan] for s in aj})}
    ka = (kaynaklar or {}).get("ajan") or {}
    return {"sayac": {"toplam": len(aj), "s24": sum(1 for s in aj if zaman_coz(s["zaman"]) > simdi - dt.timedelta(hours=24)),
                      "g7": sum(1 for s in aj if zaman_coz(s["zaman"]) > simdi - dt.timedelta(days=7)),
                      "rol": say("robot"), "sonuc": say("sonuc"), "tus": say("tus")},
            "kosan": ka.get("kosan") if ka.get("durum") == "okundu" else None,
            "son": [ajan_satiri(s, izleyen, izinli) for s in sorted(aj, key=lambda s: (s["zaman"], s["id"]), reverse=True)[:n]]}


def gorunur_ozet(satirlar, simdi, izleyen, n=30, kaynaklar=None, izinli=(), ajan_n=10):
    """0083 okuyucusuyla AYNI biçim: izleyen None → /robots/hareket-tam.json (robot_hareket_konusmali_oku) · "recla" ya da bir
    portal müşterisi → /<izleyen>/hareket.json (robot_hareket_sahip_oku). Liste (son) ve sayaçlar ajan satırı taşımaz; ajan koşuları
    "ajan" bölümünde ayrı sayılır. Satırın sahibi görünürlük kuralıyla süzülür ve sahip_goster'le yazılır."""
    gor = [s for s in satirlar if gorunur_mu(s, izleyen)]
    o = ozet(gor, simdi, n=n, konusma=True, sahip_fn=lambda s: sahip_goster(s.get("sahip"), izleyen, izinli))
    alt = simdi - dt.timedelta(days=PENCERE_GUN)
    d = {}
    for s in gor:
        if alt < zaman_coz(s["zaman"]) <= simdi:
            d[s["kaynak"]] = d.get(s["kaynak"], 0) + 1
    if izleyen is not None:
        o["sayac"]["kaynak"] = d
        o["sahip"] = izleyen
    o["ajan"] = ajan_blok(satirlar, simdi, izleyen, izinli, n=ajan_n, kaynaklar=kaynaklar)
    if kaynaklar is not None:
        o["kaynaklar"] = kaynaklar
    if izleyen in (None, "recla"):
        o["musteri_adlari"] = {}                                   # veritabanında ad izni kayıtlı müşterilerin adı; önizlemede ad yok
    return o


def sahip_ozet(satirlar, simdi, sahip, n=30, kaynaklar=None, portal=MUSTERI_SAHIP, izinli=()):
    """/<sahip>/hareket.json'un cevabı (0083 robot_hareket_sahip_oku ile aynı biçim). sahip "recla" ya da bir portal müşterisi."""
    if sahip != "recla" and sahip not in portal:
        raise HareketDurdu("sahip portal kümesinde yok")
    return gorunur_ozet(satirlar, simdi, sahip, n=n, kaynaklar=kaynaklar, izinli=izinli)


AJAN_SAYFA_N, LOG_SAYFA_N = 50, 200


def ajan_sayfasi(satirlar, simdi, sayfa=1, n=AJAN_SAYFA_N, kaynaklar=None, izinli=()):
    """/robots/hareket-ajan/<sayfa> (0083 robot_hareket_ajan_oku ile aynı biçim): BÜTÜN ajan koşuları, en yenisi üstte, sayfalı; hiçbiri
    atlanmaz (sayfa_sayisi × n ≥ toplam). Genel görünüm: müşteri adı yazılmaz."""
    aj = sorted((s for s in satirlar if s["kaynak"] == "ajan" and zaman_coz(s["zaman"]) <= simdi), key=lambda s: (s["zaman"], s["id"]),
                reverse=True)
    toplam = len(aj)
    ss = max(1, -(-toplam // n))
    sayfa = min(max(int(sayfa), 1), ss)
    b = ajan_blok(satirlar, simdi, None, izinli, n=0, kaynaklar=kaynaklar)
    return {"surum": 1, "simdi": iso(simdi), "son_yazim": iso(simdi), "kosan": b["kosan"], "sayac": b["sayac"], "sayfa": sayfa, "n": n,
            "sayfa_sayisi": ss, "musteri_adlari": {}, "kosular": [ajan_satiri(s, None, izinli) for s in aj[(sayfa - 1) * n: sayfa * n]]}


def ajan_logu(s, sayfa=1, n=LOG_SAYFA_N, izinli=()):
    """/robots/hareket-log/<kosu>/<sayfa> (0083 robot_hareket_log_oku ile aynı biçim): bir koşunun adımları sırasıyla. Adım: [ofset_sn,
    tür, açıklama | null, gizli 0/1]; gizli adımın metni yok, adım sayılır."""
    ad = s["adimlar"] or []
    ss = max(1, -(-len(ad) // n))
    sayfa = min(max(int(sayfa), 1), ss)
    return dict(ajan_satiri(s, None, izinli), surum=1, adim_toplam=len(ad), gizli_toplam=sum(1 for a in ad if a[3]), sayfa=sayfa, n=n,
                sayfa_sayisi=ss, adimlar=[list(a) for a in ad[(sayfa - 1) * n: sayfa * n]])


def yazici_surumu(url=None):
    """Veritabanı yazıcısının sürümü (0082 uygulandı mı). Ortamda RECLA_HAREKET_YAZICI (1 | 2) varsa o; yoksa herkese açık okuyucunun
    cevabındaki "yazici" alanı (0082'nin okuyucusu 2 yazar, 0078'inki yazmaz). Okunamazsa 1: 0078 yazıcısı sürüm 2'yi REDDEDER
    (hepsi ya da hiç), sürüm 1 iki yazıcıya da gider. Dönüş (sürüm, neden)."""
    z = os.environ.get("RECLA_HAREKET_YAZICI", "").strip()
    if z in ("1", "2", "3", "4"):
        return int(z), "ortamdan"
    url = url or YOKLAMA_URL
    if not url.startswith("https://"):
        return 1, "yoklama adresi https değil"
    try:
        istek = urllib.request.Request(url, headers={"Accept": "application/json"})
        with urllib.request.urlopen(istek, timeout=30, context=ssl.create_default_context()) as f:
            v = json.loads(f.read().decode("utf-8"))
    except (urllib.error.URLError, OSError, ValueError) as e:
        return 1, "okuyucu okunamadı (%s)" % type(e).__name__
    if isinstance(v, dict) and v.get("yazici") in (2, 3, 4):
        return v["yazici"], "okuyucu yazici %d dedi" % v["yazici"]          # 2 = 0082 · 3 = 0083 (ajan) · 4 = 0088 (sınıf sayacı)
    return 1, "okuyucuda yazici alanı yok (0082 uygulanmadı)"


def gonder(paket):
    # D5: boş paket gönderilmez. Gönderilseydi nabız tazelenir, sayfa hiçbir iş görmeden "canlı" derdi.
    if not paket.get("satirlar") and not paket.get("siniflar"):
        raise HareketDurdu("boş paket: gönderilmedi (sayfa hiçbir iş görmeden 'canlı' demesin)")
    if paket.get("siniflar"):
        sinif_kapisi(paket["siniflar"])                                   # son emniyet: ağa çıkmadan önce kapı bir daha
    sir = os.environ.get("RECLA_HAREKET_SIR", "").strip()
    if not sir:
        raise HareketDurdu("RECLA_HAREKET_SIR yok: kasa.sh n8n-api,robot-hareket -- ile koş (şef kurar)")
    if not GONDER_URL.startswith("https://"):
        raise HareketDurdu("gönderim adresi https değil")
    istek = urllib.request.Request(GONDER_URL, data=json.dumps(paket).encode("utf-8"), method="POST")
    istek.add_header("Content-Type", "application/json")
    istek.add_header(GONDER_BASLIK, sir)
    try:
        with urllib.request.urlopen(istek, timeout=120, context=ssl.create_default_context()) as f:
            return f.status, f.read().decode("utf-8", "replace")[:300]
    except urllib.error.HTTPError as e:
        raise HareketDurdu("gönderim %d döndü" % e.code)


# ——— Sınama ——————————————————————————————————————————————————————————————————————————————————————————————
def sina():
    """KIRMIZI 1: müşteri adı · e-posta · jeton · mutlak yol · dal · sha taşıyan SAHTE kayıt dizini + commit + akış adı
    kurulur; toplayıcının çıktısında bu değerlerin HİÇBİRİ yoktur. KIRMIZI 2: satıra doğrudan sızdırılan her iz ve
    kümenin dışındaki her değer KAPIDA durur. YEŞİL: gerçek kayıt + git (n8n yoksa atlanır) kapıdan geçer."""
    import tempfile, shutil
    kok = pathlib.Path(tempfile.mkdtemp(prefix="hareket-sina-"))
    SIR = {"musteri": "Kırlangıç Nakliyat", "slug": "kirlangic", "eposta": "ali.veli@kirlangic-nakliyat.example",
           "jeton": "ghp_" + "A1b2C3d4E5f6G7h8I9j0K1l2M3n4O5p6Q7r8", "yol": "/Users/ali/Documents/$/gizli.txt",
           "dal": "fiyat-kirlangic-ozel", "sha": "9f3c2a1b7e6d5c4b3a291807f6e5d4c3b2a19081", "telefon": "0532 000 00 00",
           "akis": "Recla - Kırlangıç Özel Akış (ali.veli@kirlangic-nakliyat.example)", "gorev": "ÖZ-DENETİM Kırlangıç Nakliyat için"}
    try:
        R = kok / "Robotlar"
        d1 = R / "organizasyon" / "kayit" / ("20260924-101500-pr77-" + SIR["slug"]); d1.mkdir(parents=True)
        (d1 / "hukum.json").write_text(json.dumps({"pr": "77", "dal": SIR["dal"], "head_sha": SIR["sha"], "hukum": "drifted",
            "kanit": [SIR["yol"], SIR["eposta"]], "zaman": "2026-09-24T10:15:00+03:00", "model": "claude-opus-5",
            "depo": "uzayzihin/Recla"}), encoding="utf-8")
        d2 = R / "site" / "kayit" / ("20260924-111111-" + SIR["slug"] + "-ozdenetim"); d2.mkdir(parents=True)
        (d2 / "gorev.txt").write_text(SIR["gorev"] + "\n" + SIR["eposta"] + " " + SIR["jeton"] + " " + SIR["telefon"], encoding="utf-8")
        (d2 / "rapor.md").write_text("## Sonuç\n\n**KALDI**\n\n" + SIR["musteri"], encoding="utf-8")
        (d2 / "akis.jsonl").write_text(json.dumps({"type": "result", "is_error": False, "duration_ms": 61000,
            "result": SIR["musteri"] + " " + SIR["eposta"], "total_cost_usd": 3.2}) + "\n", encoding="utf-8")
        d3 = R / "satis" / "kayit" / ("20260924-121212-teklif-" + SIR["slug"]); d3.mkdir(parents=True)
        (d3 / "girdi.json").write_text(json.dumps({"isletme": SIR["musteri"], "kisi": "Ali Veli", "eposta": SIR["eposta"]}), encoding="utf-8")
        d4 = R / "kurulum" / "kayit" / "20260924-131313-yayin-recla"; d4.mkdir(parents=True)
        (d4 / "cikti.txt").write_text("| Canlıdaki | `%s` · %s |\n| Sonuç | **0 · eşit** |\n" % (SIR["sha"][:7], SIR["musteri"]), encoding="utf-8")
        d4b = R / "kurulum" / "kayit" / ("20260924-131400-yayin-" + SIR["slug"]); d4b.mkdir(parents=True)   # başka proje: alınmaz
        (d4b / "cikti.txt").write_text("| Sonuç | **0 · eşit** |\n", encoding="utf-8")
        d5 = R / "musteri-bulma" / "kayit" / (SIR["slug"] + "-leadler"); d5.mkdir(parents=True)
        (d5 / "leads.csv").write_text("ad,eposta\n%s,%s\n" % (SIR["musteri"], SIR["eposta"]), encoding="utf-8")
        (d5 / "olcum.json").write_text(json.dumps({"zaman": "2026-09-24T14:00:00+03:00", "hedef": SIR["musteri"]}), encoding="utf-8")
        simdi = dt.datetime(2026, 9, 24, 20, 0, tzinfo=TR_SAAT)
        ks, kg, _ = oku_kayit(R, simdi)
        akis_ad = {"W1": SIR["akis"], "W2": "Recla - Cron Retry (queued mesajları)"}
        cal = [{"id": "901", "workflowId": "W1", "status": "success", "startedAt": "2026-09-24T09:00:00.000Z", "stoppedAt": "2026-09-24T09:00:03.000Z"},
               {"id": "902", "workflowId": "W2", "status": "error", "startedAt": "2026-09-24T02:30:00.000Z", "stoppedAt": "2026-09-24T02:30:01.000Z"},
               {"id": "903", "workflowId": "W2", "status": "running", "startedAt": "2026-09-24T03:30:00.000Z"}]
        ns, ng = n8n_satirlari(akis_ad, cal, simdi.astimezone(dt.timezone.utc))
        # git kırmızısı: geçici depo, konu satırında müşteri adı + dal adı
        g = kok / "depo"; g.mkdir()
        e = dict(os.environ, GIT_AUTHOR_NAME="a", GIT_AUTHOR_EMAIL="a@b.example", GIT_COMMITTER_NAME="a", GIT_COMMITTER_EMAIL="a@b.example",
                 GIT_AUTHOR_DATE="2026-09-24T15:00:00+03:00", GIT_COMMITTER_DATE="2026-09-24T15:00:00+03:00")
        for a in (["init", "-q", "-b", "main"], ["commit", "-q", "--allow-empty", "-m", "ilk"],
                  ["checkout", "-q", "-b", SIR["dal"]], ["commit", "-q", "--allow-empty", "-m", SIR["musteri"] + " " + SIR["eposta"]],
                  ["checkout", "-q", "main"],
                  ["merge", "-q", "--no-ff", SIR["dal"], "-m", "Merge pull request #77 from uzayzihin/%s (robot: testler yeşil + denetçi aligned) %s" % (SIR["dal"], SIR["musteri"])]):
            subprocess.run(["git", "-C", str(g)] + a, check=True, env=e, capture_output=True)
        gs, gg = oku_git(g, "main", "2026-09-01")
        tum = ks + ns + gs
        yapi_kapisi(tum)
        paket = json.dumps({"surum": SURUM, "satirlar": tum}, ensure_ascii=False)
        kirmizi1 = []
        for ad, v in SIR.items():
            for parca in {v, katla(v)} | ({SIR["sha"][:7]} if ad == "sha" else set()):
                if parca in paket or katla(parca) in katla(paket):
                    kirmizi1.append(ad)
        assert not kirmizi1, "KIRMIZI 1 kaçtı: çıktıda %s var" % kirmizi1
        assert len(ks) == 5 and len(ns) == 2 and len(gs) == 1, (len(ks), len(ns), len(gs))
        beklenen = {("organizasyon", "denetim", "sapti", 77), ("site", "ozdenetim", "kaldi", None), ("satis", "kosu", "kaydedildi", None),
                    ("yayin", "yayin", "basarili", None), ("musteri-bulma", "kosu", "kaydedildi", None)}
        assert {(s["robot"], s["tur"], s["sonuc"], s["pr"]) for s in ks} == beklenen, ks
        assert {s["etiket"] for s in ns} == {"akis_diger", "akis_yeniden_deneme"} and {s["sonuc"] for s in ns} == {"basarili", "hata"}
        assert gs[0]["etiket"] == "birlesme_robot" and gs[0]["pr"] == 77
        metin_kapisi(paket, kg | ng | gg)          # iğneler yakalanmadan geçmeli (çıktı temiz)
        # KIRMIZI 2: satıra doğrudan iz
        tuzak = [("etiket", "Kırlangıç Nakliyat teklifi"), ("robot", "kirlangic"), ("tur", "denetim; drop table"),
                 ("sonuc", "geçti"), ("kanit_yolu", "https://github.com/uzayzihin/Recla/pull/77"), ("kanit_yolu", "/robots/../app"),
                 ("zaman", "24 Eylül 10:15"), ("pr", "77"), ("pr", 0), ("sure_sn", -1), ("kaynak", "supabase"), ("id", "abc"),
                 # H1/H2: sahip kümenin dışında · konuşma dışı satırda serbest metin · konuşma türü başka kaynakta · süzgeçsiz özet
                 ("sahip", "kirlangic"), ("ozet", "Kırlangıç Nakliyat için teklif yazıldı."), ("tur", "konusma"),
                 ("robot", "sef")]
        durdu = 0
        for alan, deger in tuzak:
            s = dict(tum[0]); s[alan] = deger
            try:
                yapi_kapisi([s]); raise AssertionError("KIRMIZI 2 kaçtı: %s=%r" % (alan, deger))
            except HareketDurdu:
                durdu += 1
        s = dict(tum[0]); s["not"] = "serbest"
        try:
            yapi_kapisi([s]); raise AssertionError("KIRMIZI 2 kaçtı: fazla alan")
        except HareketDurdu:
            durdu += 1
        metin_tuzak = [SIR["eposta"], SIR["jeton"], SIR["yol"], "https://recla.app/x", SIR["telefon"], "claude-opus-5",
                       SIR["dal"], SIR["sha"][:7], SIR["musteri"], "eyJhbGciOiJIUzI1NiJ9.abc"]
        for iz in metin_tuzak:
            try:
                metin_kapisi(paket[:-2] + ', "x": "%s"}' % iz.replace('"', ''), kg | ng | gg)
                raise AssertionError("KIRMIZI 2 metin kaçtı: %s…" % iz[:4])
            except HareketDurdu:
                durdu += 1
        # sayfa etiketleri kendi kapısından geçer (sözlükte yasak iz 0)
        metin_kapisi(json.dumps(ETIKET, ensure_ascii=False), set())
        sina_onarim(kok)
        sina_konusma(kok)
        sina_ajan(kok)
        sina_sinif(kok)
        sina_v17(kok)
        # YEŞİL: gerçek kaynaklar (n8n anahtarı varsa o da). Kayıt kökü olmayan makinede (CI) atlanır ve bu SÖYLENİR.
        if not ROBOTLAR.is_dir():
            print("hareket sınama: KIRMIZI 1 çıktıda sır 0/%d · KIRMIZI 2 kapı %d/%d durdu · YEŞİL atlandı: kayıt kökü yok"
                  % (len(SIR), durdu, len(tuzak) + 1 + len(metin_tuzak)))
            return
        p, notlar, _ = topla(dis=False)
        print("hareket sınama: KIRMIZI 1 sahte kayıt 6 dizin + 3 çalışma + 1 birleşme → çıktıda sır 0/%d · "
              "KIRMIZI 2 kapı %d/%d durdu · YEŞİL gerçek paket %d satır %s" %
              (len(SIR), durdu, len(tuzak) + 1 + len(metin_tuzak), len(p["satirlar"]),
               json.dumps({k: v.get("satir", v.get("giden")) for k, v in notlar.items()})))
    finally:
        shutil.rmtree(kok, ignore_errors=True)


def sina_onarim(kok):
    """PR #60 onarımının kırmızı örnekleri (her biri e2b99cf'de KIRMIZI, burada yeşil; PR gövdesinde eski kodla ölçümü):
    D1 sınama ayrımı · D2 6000 satırlık geçmiş · D3 bozuk kayıtlar · D5 boş paket · gelecek zaman. Ağ 0, yazma yalnız kok."""
    simdi = dt.datetime(2026, 9, 24, 20, 0, tzinfo=TR_SAAT)
    utc = simdi.astimezone(dt.timezone.utc)
    # ── D1 · akış adından sınıf; sınama "hareket" sayısına girmez ──
    ad = {"A": "Recla - Vapi Web Görüşmesi SINAMA İKİZİ (yalnız canlı tavan sınaması; kanal web-sinama) -eski 20260923-064305",
          "B": "Recla - Insider Testi (recla.app/insider-test → events insider.yanit + bildirim) [SINAMA 23 Eyl 2. koşu]",
          "C": "Recla - İşletme Teşhisi (recla.app/api/isletme → Claude → ders kimlikli teşhis) -eski 20260922-161203",
          "D": "Recla - Vapi Arama Özeti (end-of-call → events arama.ozet + hello@)",
          "E": "Recla - Cron Retry (queued mesajları)",
          "F": "Recla - Robot Hareketi (toplayıcı → robot_hareket, webhook)",
          "G": "Recla - İşletme Teşhisi (recla.app/api/isletme → Claude → ders kimlikli teşhis)"}
    t = lambda dk: (utc - dt.timedelta(minutes=dk)).strftime("%Y-%m-%dT%H:%M:%S.%f")[:-3] + "Z"
    cal = [{"id": str(i), "workflowId": w, "status": st, "startedAt": t(dk), "stoppedAt": t(dk)}
           for i, (w, st, dk) in enumerate([("A", "success", 30), ("A", "success", 40), ("B", "success", 50), ("C", "success", 60),
                                            ("C", "success", 70), ("C", "success", 80), ("D", "success", 90), ("E", "error", 100),
                                            ("F", "success", 110), ("G", "success", 120)])]
    ns, _ = n8n_satirlari(ad, cal, utc)
    sinif = {(s["etiket"], s["tur"]) for s in ns}
    assert sinif == {("akis_sinama", "sinama"), ("akis_eski_surum", "sinama"), ("akis_sesli_ozet", "akis_calismasi"),
                     ("akis_yeniden_deneme", "akis_calismasi"), ("akis_isletme_teshisi", "akis_calismasi")}, sinif
    o = ozet(ns, simdi)
    d1 = (o["sayac"]["s24"], o["sayac"]["sinama24"], len(ns))
    assert d1 == (3, 6, 9), d1                      # 10 çalışma: 1 kendi akışı (sayılmaz) · 3 sınama · 3 eski sürüm · 3 gerçek
    assert all(s["etiket"] != "akis_isletme_teshisi" for s in ns if s["tur"] == "sinama")   # eski sürüm "teşhis hazırlandı" DEMEZ
    # ── D2 · 6000 satırlık geçmiş (60 gün × 100) → pakete yalnız son 30 gün; 30 günde 6000 → en yeni 4000 ──
    R = kok / "Robotlar-d2"
    for i in range(6000):
        an = simdi - dt.timedelta(minutes=14 * i + 7)           # 6000 × 14 dk ≈ 58 gün
        (R / "site" / "kayit" / an.strftime("%Y%m%d-%H%M%S-is")).mkdir(parents=True)
    ks, kg, _ = oku_kayit(R, simdi)
    p, say = paketle(ks, kg, simdi)
    alt = simdi - dt.timedelta(days=PENCERE_GUN)
    assert len(ks) == 6000 and 0 < len(p["satirlar"]) <= PAKET_UST and say["pencere_disi"] > 0, (len(ks), say)
    assert all(zaman_coz(s["zaman"]) >= alt for s in p["satirlar"]), "pencere dışı satır pakette"
    yogun = [satir("kayit", "x%d" % i, simdi - dt.timedelta(minutes=7 * i + 1), "site", "kayit", "kaydedildi", "is_kaydi")
             for i in range(6000)]                               # 6000 × 7 dk ≈ 29 gün: hepsi pencerede
    p2, say2 = paketle(yogun, set(), simdi)
    assert len(p2["satirlar"]) == PAKET_UST and say2["kesilen"] == 2000 and p2["satirlar"][0]["id"] == yogun[0]["id"], say2
    # ── D3 · bozuk kayıtlar toplamayı düşürmez ──
    B = kok / "Robotlar-d3"
    def dz(robot, ad_):
        d = B / robot / "kayit" / ad_; d.mkdir(parents=True); return d
    (dz("organizasyon", "20260924-101500-pr1") / "hukum.json").write_text(json.dumps(
        {"pr": 123456, "hukum": "aligned", "zaman": "2026-09-24T10:15:00+03:00"}), encoding="utf-8")        # pr aralık dışı
    (dz("organizasyon", "20260924-101600-pr2") / "hukum.json").write_text("{bozuk json", encoding="utf-8")   # JSON bozuk
    (dz("organizasyon", "20260924-101700-pr3") / "hukum.json").write_text("[1,2]", encoding="utf-8")         # nesne değil
    (dz("organizasyon", "20260924-101800-pr4") / "hukum.json").write_text(json.dumps(
        {"pr": 4, "hukum": "aligned", "zaman": "2026-09-24T10:18:00.12Z"}), encoding="utf-8")                # 3.9'un tanımadığı kesir
    (dz("musteri-bulma", "a-leadler") / "olcum.json").write_text(json.dumps({"zaman": "2026-09-24T10:00:00.12Z"}), encoding="utf-8")
    (dz("musteri-bulma", "b-leadler") / "olcum.json").write_text(json.dumps({"zaman": "2026-02-30T10:00:00"}), encoding="utf-8")  # yok gün
    (dz("site", "20260924-102000-is") / "akis.jsonl").write_bytes(b"\xff\xfe\x00bozuk\n")                    # sonuç satırı yok
    (dz("site", "20260924-102100-is") / "not.txt").write_text("ok", encoding="utf-8")
    ks3, kg3, say3 = oku_kayit(B, simdi)
    p3, psay3 = paketle(ks3, kg3, simdi)
    beklenen = {("organizasyon", None), ("organizasyon", 4), ("musteri-bulma", None), ("site", None)}
    bulunan = {(s["robot"], s["pr"]) for s in p3["satirlar"]}
    assert bulunan == beklenen and len(p3["satirlar"]) == 5, (bulunan, len(p3["satirlar"]), say3)
    assert say3["bozuk"] == 3 and say3.get("pr_aralik_disi") == 1, say3
    pr4 = next(s for s in p3["satirlar"] if s["pr"] == 4)
    assert pr4["zaman"] == "2026-09-24T13:18:00+03:00", pr4["zaman"]     # kesirli Z zamanı doğru saate çözüldü
    kotu_n8n = {}
    n8n_satirlari({"W": "Recla - Cron Retry"}, [{"id": "1", "workflowId": "W", "status": "error", "startedAt": "dün"},
                                                 {"id": "2", "workflowId": "W", "status": "error", "startedAt": t(5)}], utc, say=kotu_n8n)
    assert kotu_n8n.get("bozuk") == 1
    # ── D5 · boş paket gönderilmez (ağa çıkmadan durur) + gelecek zamanlı satır pakete girmez ──
    try:
        gonder({"surum": SURUM, "satirlar": []}); raise AssertionError("D5 kaçtı: boş paket gönderilecekti")
    except HareketDurdu:
        pass
    ileri = satir("kayit", "ileri", simdi + dt.timedelta(hours=2), "site", "kayit", "kaydedildi", "is_kaydi")
    p5, say5 = paketle([ileri, yogun[0]], set(), simdi)
    assert len(p5["satirlar"]) == 1 and say5["gelecek"] == 1, say5
    print("hareket onarım sınaması: D1 10 çalışma → gerçek %d · sınama %d (kendi akışı 0) · D2 6000 satırlık geçmiş → paket %d "
          "(pencere dışı %d) · 30 günde 6000 → %d (kesilen %d) · D3 bozuk %d + pr aralık dışı %d → toplama sürdü, %d satır · "
          "D5 boş paket durdu · gelecek zaman 1 → 0"
          % (d1[0], d1[1], len(p["satirlar"]), say["pencere_disi"], len(p2["satirlar"]), say2["kesilen"],
             say3["bozuk"], say3["pr_aralik_disi"], len(p3["satirlar"])))


KONUSMA_KIRMIZI = [   # (beklenen sebep, özet): her biri süzgeçte KALMALI; sebep ilk tutan sınıf
    ("kisi", "Ali Veli ile görüşmenin notları kayda geçti."),
    ("kisi", "Karar verici Hanife Hanım onay yazısını bekliyor."),
    ("kisi", "Toplantıda Kırlangıç Nakliyat için yeni plan konuşuldu."),
    ("kisi", "Genel müdür toplantıda onay verdi ve süreç başladı."),
    ("eposta", "Rapor ali.veli@kirlangic-nakliyat.example adresine iletildi."),
    ("eposta", "Başlıktaki @ işareti sayfadan kaldırıldı."),                # tek başına @: veritabanı CHECK'i reddeder
    ("telefon", "Müşteri 0532 000 00 00 numarasından geri arandı."),
    ("adres", "Sonuç https://ornek.example/rapor sayfasında yayında."),
    ("adres", "Ofis Atatürk Mahallesi Çiçek Sokak No: 5 adresine taşındı."),
    ("adres", "recla.app için yeni ölçüm fişi tamamlandı."),
    ("fiyat", "Pilot için aylık 600 dolar konuşuldu."),
    ("fiyat", "Paket aylık 1.500 ₺ olarak yazıldı."),
    ("fiyat", "Fiyat sayfasındaki tutarsızlık düzeltildi."),
    ("arac", "Akış n8n üzerinde yeniden kuruldu."),
    ("arac", "Rapor Claude tarafından yazıldı."),
    ("musteri", "Supervise için yeni ölçüm tamamlandı."),
    ("kaynak", "Kampüsteki yeni modül okunup karta döküldü."),
    ("terim", "Yeni ders kartları motora eklendi."),
    ("sir", "Anahtar ghp" + "_ABCdef1234567890abcd kasaya kondu."),   # sahte; sır tarayıcıları için parçalı yazıldı
    ("ic_iz", "Düzeltme hareket.py dosyasında yapıldı."),
    ("ic_iz", "Değişiklik 9f3c2a1 özetiyle birleşti."),
    ("bicim", "Kısa not."),
    ("bicim", "Bu satır — uzun tire taşıdığı için yayına çıkmaz."),
]
KONUSMA_YESIL = [
    "Sitenin ana sayfası yeniden ölçüldü ve üç hata düzeltildi.",
    "Türkçe metin eşleştirme kuralı kalıcı standart olarak yazıldı.",
    "PR #36'nın son turunda kalan 3 kusur hedefli düzeltmeyle kapatıldı.",
    "25 Eylül'ün bütün kullanıcı mesajları tek dosyada toplandı.",
    "Umut verici bir sonuç ölçüldü; ikinci tur sıfır hatayla bitti.",
    "Recla'nın kendi ölçüm portalı kuruldu ve GEO ölçüm fişi tamamlandı.",
]


def sina_konusma(kok):
    """H1 kırmızı/yeşil (dosya OKUMAZ; tek yazım denemesi kok altında ve kapıda durmalı, yazılan dosya 0):
    K1 süzgeç: KONUSMA_KIRMIZI'nin her satırı beklenen sebeple kalır, KONUSMA_YESIL'in her satırı geçer.
    K2 dosya kuralları: bozuk JSON · bilinmeyen tür · kanıtsız satır · aynı satır iki kez → sayılır, pakete girmez.
    K3 kurulmadı: dosya yoksa durum "kurulmadi", 0 değil.
    K4 emniyet: süzgeçten kaçmış özet (satıra doğrudan) yapı kapısında, paket metin kapısında ve anlık yazımda DURUR; yazılan dosya 0.
    K5 sahip: müşteri adı taşıyan dizin/dal/akış o müşterinin; konuşma satırı Recla'nın; müşteri anlık dosyasında konuşma 0."""
    simdi = dt.datetime(2026, 9, 25, 17, 0, tzinfo=TR_SAAT)
    yanlis = [(b, ozet_suz(o), o) for b, o in KONUSMA_KIRMIZI if ozet_suz(o) != b]
    assert not yanlis, "K1 kırmızı kaçtı ya da başka sebeple kaldı: %s" % yanlis
    gecmeyen = [(ozet_suz(o), o) for o in KONUSMA_YESIL if ozet_suz(o) is not None]
    assert not gecmeyen, "K1 yeşil süzgeçte kaldı: %s" % gecmeyen
    # K2: bir dosya kuruluyormuş gibi metin (yazılmaz)
    z = lambda dk: iso(simdi - dt.timedelta(minutes=dk))
    satirlar = [{"zaman": z(50), "ozet": KONUSMA_YESIL[0], "tur": "is", "kaynak": "konusma"},
                {"zaman": z(50), "ozet": KONUSMA_YESIL[0], "tur": "is", "kaynak": "konusma"},          # tekrar
                {"zaman": z(40), "ozet": KONUSMA_KIRMIZI[0][1], "tur": "karar", "kaynak": "konusma"},  # kişi adı
                {"zaman": z(30), "ozet": KONUSMA_YESIL[1], "tur": "bilinmeyen", "kaynak": "konusma"},  # bozuk
                {"zaman": z(20), "ozet": KONUSMA_YESIL[2], "tur": "hata", "kaynak": "konusma"},        # kanıtsız (zaman tutmaz)
                {"zaman": z(10), "ozet": KONUSMA_YESIL[3], "tur": "ders", "kaynak": "konusma"}]
    metin = "\n".join(json.dumps(s, ensure_ascii=False) for s in satirlar) + "\n{bozuk\n\n"
    kanit = "\n".join(json.dumps({"zaman": s["zaman"] if i != 4 else z(99), "sira": i + 1, "okuyucu": ["x"], "kanit": "x"})
                      for i, s in enumerate(satirlar))
    ks, ksay = konusma_satirlari(metin, kanit)
    beklenen = {"okunan": 7, "bozuk": 2, "kanitsiz": 1, "tekrar": 1, "satir": 2}
    assert {k: ksay[k] for k in beklenen} == beklenen and ksay["reddedilen"] == {"kisi": 1}, ksay
    assert {(s["etiket"], s["sonuc"], s["robot"], s["tur"], s["sahip"]) for s in ks} == {
        ("konusma_is", "kaydedildi", "sef", "konusma", "recla"), ("konusma_ogrenme", "kaydedildi", "sef", "konusma", "recla")}, ks
    ks2, _ = konusma_satirlari(metin, kanit)
    assert [s["id"] for s in ks] == [s["id"] for s in ks2], "aynı satırın kimliği koşudan koşuya değişmemeli (tekilleştirme)"
    _, ksay_k = konusma_satirlari(metin, None)
    assert ksay_k["satir"] == 0 and ksay_k["kanitsiz"] == 5, ksay_k
    # K3
    _, yok = oku_konusma(kok / "olmayan" / "hareket-konusma.jsonl")
    assert yok == {"durum": "kurulmadi", "satir": 0}, yok
    # K4: süzgeci atlayan özet
    kotu = dict(ks[0], id="e" * 40, ozet=KONUSMA_KIRMIZI[4][1])
    durdu = 0
    try:
        yapi_kapisi([kotu]); raise AssertionError("K4 yapı kaçırdı")
    except HareketDurdu:
        durdu += 1
    try:
        ozet_kapisi([kotu]); raise AssertionError("K4 özet kapısı kaçırdı")
    except HareketDurdu:
        durdu += 1
    p, psay = paketle(ks + [kotu], set(), simdi)
    assert len(p["satirlar"]) == 2 and psay["yapi_disi"] == 1, psay                       # D3 gibi: satır atlanır, sayılır
    yol = kok / "anlik-sina.json"
    o = ozet(ks, simdi, n=10)
    o["son"][0]["ozet"] = KONUSMA_KIRMIZI[5][1]
    try:
        anlik_yaz(o, yol); raise AssertionError("K4 anlık yazım kaçırdı")
    except HareketDurdu:
        durdu += 1
    assert not yol.exists(), "K4: kapı durdu ama dosya yazılmış"
    # K5: sahip
    assert sahip_bul("20260922-2058-geo-supervise") == "supervise" and sahip_bul("20260922-2349-geo-recla") == "recla"
    assert sahip_bul("fiyat-supervise-9tur") == "supervise" and sahip_bul("Recla - Cron Retry (queued)") == "recla"
    assert sahip_bul("supervised-learning") == "recla", "sözcük olarak geçmeli, önek değil"
    diger = satir("kayit", "x/1", simdi - dt.timedelta(minutes=5), "kurulum", "kosu", "basarili", "geo_teshis", sahip="supervise")
    sv = sahip_ozet(ks + [diger], simdi, "supervise", kaynaklar={"konusma": {"durum": "okundu", "satir": 2}, "git": {"durum": "okundu"}})
    rc = sahip_ozet(ks + [diger], simdi, "recla")
    # 0083 görünürlük (kullanıcı 25 Eyl): müşteri portalında Recla'nın satırı (konuşma dahil) + kendi satırı; /recla'da hepsi, ad izni
    # kayıtlı olmayan müşterinin satırı "musteri" diye (Supervise'ın ad izni ASKIDA).
    assert [(r["etiket"], r["sahip"]) for r in sv["son"]] == [("geo_teshis", "supervise"), ("konusma_ogrenme", "recla"),
                                                               ("konusma_is", "recla")] and "konusma" in sv["kaynaklar"], sv
    assert [(r["kaynak"], r["sahip"]) for r in rc["son"]] == [("kayit", "musteri"), ("konusma", "recla"), ("konusma", "recla")], rc
    # gerçek dosya (varsa): alınan her özet YASAK ve eski tabir taşımaz (süzgeç üst küme)
    gercek = ""
    if KONUSMA_YOL.is_file():
        rs, rsay = oku_konusma()
        kacan = [s["ozet"][:40] for s in rs if YASAK.search(s["ozet"]) or _OZ_TERIM.search(s["ozet"])]
        assert not kacan, kacan
        gercek = " · gerçek dosya: okunan %d · alınan %d · süzgeçte kalan %d · alınanlarda yasak iz 0" % (
            rsay.get("okunan", 0), rsay.get("satir", 0), reddedilen_toplam(rsay))
    print("hareket konuşma sınaması: K1 kırmızı %d/%d kaldı (sebebiyle) · yeşil %d/%d geçti · K2 bozuk 2 · kanıtsız 1 · tekrar 1 → "
          "2 satır · K3 dosya yok → kurulmadi · K4 süzgeçsiz özet %d/3 kapıda durdu, yazılan dosya 0 · K5 sahip ayrımı%s"
          % (len(KONUSMA_KIRMIZI), len(KONUSMA_KIRMIZI), len(KONUSMA_YESIL), len(KONUSMA_YESIL), durdu, gercek))


def _yayin_satirlari(o):
    """Yayın biçimindeki her satır: ana liste (son) · ajan bölümünün son koşuları · sayfalı ajan listesi (kosular) · yayının tamamı
    (tum_kosular) · tek koşunun logu (kökte kosu alanı olan cevap)."""
    return (([o] if "kosu" in o else []) + list(o.get("son") or []) + list((o.get("ajan") or {}).get("son") or [])
            + list(o.get("kosular") or []) + list(o.get("tum_kosular") or []))


def yayin_kapisi(o):
    """Yayına giden her JSON'un kapısı: serbest metin alanları (özet · adım açıklaması) boşaltılmış kopyada YASAK 0; her özet ve her
    adım açıklaması kendi süzgecinden geçmeli; iç kanıt alanı (_kanit) ve 40 haneli kimlik YOK. Kapı durursa hiçbir şey yazılmaz."""
    def bosalt(x):
        if isinstance(x, dict):
            return {k: (None if k == "ozet" else bosalt(v)) for k, v in x.items()}
        if isinstance(x, list):
            if len(x) == 4 and isinstance(x[0], int) and x[1] in ADIM_TUR:
                return [x[0], x[1], None, x[3]]
            return [bosalt(v) for v in x]
        return x
    duz = json.dumps(bosalt(o), ensure_ascii=False)
    metin_kapisi(duz, set())
    if "_kanit" in duz or re.search(r'"[0-9a-f]{40}"', duz):
        raise HareketDurdu("metin: yayın JSON'unda iç kanıt ya da tam kimlik var")
    for i, r in enumerate(_yayin_satirlari(o), 1):
        oz = r.get("ozet")
        if oz is not None and (not isinstance(oz, str) or ozet_suz(oz) is not None or YASAK.search(oz)):
            raise HareketDurdu("metin: %d. satırın özeti süzgeçten geçmiyor" % i)
    for adimlar in [o.get("adimlar") or []] + [k.get("adimlar") or [] for k in o.get("tum_kosular") or []]:
        adim_kapisi(adimlar)                                          # koşu başına (üst sınır koşu başınadır)
    return True


def sina_ajan(kok):
    """0083 kırmızı/yeşil (sahte ~/.claude/projects ve sahte müşteri dosyaları kok altında; gerçek dosya OKUNMAZ, yazılmaz):
    A1 kişi adlı açıklama yayına çıkmaz (rol yazılır, ad yazılmaz) · A2 aynı koşu iki kez yazılmaz (kopya oturum, kimlik kararlılığı,
    defterle ikinci tur 0) · A3 başka müşterinin satırı sızmaz (sahte ikinci müşteri; /recla'da ad yok, "müşteri") · A4 adım
    kırmızıları (yol · kişi · müşteri adı) gizli, adım sayısı korunur · A5 üst zinciri (toolUseId; bulunamayan "belirsiz") · A6 durum
    (bitti · durduruldu · hata · şu an koşan satır olmaz) ve jeton (kullanım yoksa null) · A7 kapılar: süzgeçsiz adım, eksik adım,
    iç kanıtlı satır ve adlı özet DURUR · yazılan dosya 0 (kapı duran yazım dahil)."""
    simdi = dt.datetime(2026, 9, 25, 19, 0, tzinfo=TR_SAAT)
    utc = lambda dk: (simdi - dt.timedelta(minutes=dk)).astimezone(dt.timezone.utc).strftime("%Y-%m-%dT%H:%M:%S.000Z")
    C = kok / "claude"
    M = kok / "musteriler"; M.mkdir()
    (M / "supervise.md").write_text("# sahte\n| Şirket | Supervise (supervise.example) |\n| Sahibi | Hanife Hanım |\n"
                                    "| Onay | hanife@supervise.example |\n", encoding="utf-8")
    (M / "kirlangic.md").write_text("# sahte\n| Şirket | Kırlangıç Nakliyat (kirlangic-nakliyat.example) |\n| Karar verici | Ali Bey |\n",
                                    encoding="utf-8")
    SIR = ("Hanife", "Nermin", "Kırlangıç", "Kirlangic", "Ali Bey", "/Users/ali", "gizli.txt", "hanife@", "sess-1", "sess-9",
           "proje-ana", "proje-kopya", "a1a1a1a1a1a1a1a1a", "a2a2a2a2a2a2a2a2a", "a4a4a4a4a4a4a4a4a")
    kullanim = {"input_tokens": 2, "cache_creation_input_tokens": 100, "cache_read_input_tokens": 5000, "output_tokens": 300}

    def dokum(dizin, aid, meta, satirlar):
        dizin.mkdir(parents=True, exist_ok=True)
        (dizin / ("agent-%s.meta.json" % aid)).write_text(json.dumps(meta), encoding="utf-8")
        if satirlar is not None:
            (dizin / ("agent-%s.jsonl" % aid)).write_text("".join(json.dumps(x, ensure_ascii=False) + "\n" for x in satirlar), encoding="utf-8")

    def kul(dk, metin):
        return {"type": "user", "timestamp": utc(dk), "message": {"role": "user", "content": metin}}

    def arac(dk, cid, ad, girdi, dur="tool_use"):
        return {"type": "assistant", "timestamp": utc(dk), "message": {"id": "m" + cid, "role": "assistant", "stop_reason": dur,
                "content": [{"type": "tool_use", "id": cid, "name": ad, "input": girdi}], "usage": dict(kullanim, output_tokens=10)}}

    def son(dk, dur="end_turn", u=True):
        m = {"id": "mson", "role": "assistant", "stop_reason": dur, "content": [{"type": "text", "text": "Hanife Hanım için bitti."}]}
        if u:
            m["usage"] = kullanim
        return {"type": "assistant", "timestamp": utc(dk), "message": m}

    S1 = C / "-Users-x-Documents-proje-ana" / "sess-1" / "subagents"
    a1 = [kul(60, "Görev: Hanife Hanım'a mail taslağı; dosya /Users/ali/Documents/$/gizli.txt"),
          arac(59, "t1", "Bash", {"command": "cat /Users/ali/Documents/$/gizli.txt", "description": "Edit /Users/ali/Documents/$/gizli.txt"}),
          arac(58, "t2", "Bash", {"command": "echo", "description": "Mail to Nermin Hanım"}),
          arac(57, "t3", "Bash", {"command": "echo", "description": "Kırlangıç raporunu yaz"}),
          arac(56, "t4", "Bash", {"command": "wc -l", "description": "Count lines in the report"}),
          arac(55, "t5", "Read", {"file_path": "/Users/ali/Documents/$/gizli.txt"}),
          arac(54, "t6", "Agent", {"description": "Check headings", "prompt": "Hanife Hanım"}),
          son(50)]
    dokum(S1, "a1a1a1a1a1a1a1a1a", {"agentType": "general-purpose", "description": "Hanife Hanım mail taslağı", "spawnDepth": 1,
                                    "toolUseId": "toolu_ana"}, a1)
    dokum(S1, "a2a2a2a2a2a2a2a2a", {"agentType": "Explore", "description": "Tools and owners evidence", "spawnDepth": 2, "toolUseId": "t6",
                                    "parentAgentId": "a1a1a1a1a1a1a1a1a"},
          [kul(53, "alt görev"), arac(52, "u1", "Grep", {"pattern": "x"}), son(51)])
    dokum(S1, "a3a3a3a3a3a3a3a3a", {"agentType": "general-purpose", "description": "Read the notes", "spawnDepth": 2, "toolUseId": "toolu_yok"},
          [kul(49, "x"), son(48, u=False)])                                                                      # kullanım yok → jeton null
    dokum(S1, "a4a4a4a4a4a4a4a4a", {"agentType": "general-purpose", "description": "Kırlangıç Nakliyat teklif taslağı", "spawnDepth": 1},
          [kul(47, "x"), arac(46, "v1", "Write", {"file_path": "/tmp/x"}), son(45)])
    dokum(S1, "a5a5a5a5a5a5a5a5a", {"agentType": "general-purpose", "description": "Recla ölçüm turu", "spawnDepth": 1},
          [kul(44, "x"), arac(43, "w1", "Bash", {"command": "curl", "description": "Measure the live page"}),
           arac(43, "w2", "Bash", {"command": "grep", "description": "Grep @ mentions"}),                            # tek başına @
           {"type": "user", "timestamp": utc(42), "message": {"role": "user", "content": [{"type": "text", "text": KESILDI + "]"}]}}])
    dokum(S1, "a6a6a6a6a6a6a6a6a", {"agentType": "general-purpose", "description": "Build the page", "spawnDepth": 1},
          [kul(10, "x"), arac(2, "x1", "Bash", {"command": "make", "description": "Build the page"})])                 # şu an koşan
    dokum(S1, "a0a0a0a0a0a0a0a0a", {"agentType": "general-purpose", "description": "Dökümü yazılmamış koşu", "spawnDepth": 1}, None)
    # müşterinin (Hanife → supervise) henüz SÜREN koşusu ve onun biten yardımcısı: yardımcı üstünün müşterisini taşır
    dokum(S1, "a7a7a7a7a7a7a7a7a", {"agentType": "general-purpose", "description": "Hanife Hanım teklif mektubu", "spawnDepth": 1},
          [kul(20, "x"), arac(3, "t7", "Agent", {"description": "Check the letter", "prompt": "x"})])
    dokum(S1, "b7b7b7b7b7b7b7b7b", {"agentType": "general-purpose", "description": "Check the letter", "spawnDepth": 2, "toolUseId": "t7"},
          [kul(19, "x"), son(15)])
    wf = S1 / "workflows" / "wf_sina-1"
    dokum(wf, "a8a8a8a8a8a8a8a8a", {"agentType": "workflow-subagent", "spawnDepth": 1}, [kul(40, "x"), arac(39, "y1", "StructuredOutput", {}),
                                                                                        kul(38, [{"type": "tool_result"}])])
    dokum(wf, "a9a9a9a9a9a9a9a9a", {"agentType": "workflow-subagent", "spawnDepth": 1}, [kul(37, "x"), arac(36, "z1", "Edit", {})])
    (wf / "journal.jsonl").write_text("\n".join(json.dumps(x) for x in (
        {"type": "launched"}, {"type": "started", "agentId": "a8a8a8a8a8a8a8a8a", "label": "denet:D001", "phase": "Denetim"},
        {"type": "result", "agentId": "a8a8a8a8a8a8a8a8a", "result": "Hanife Hanım raporu"},
        {"type": "started", "agentId": "a9a9a9a9a9a9a9a9a", "label": "onar", "phase": "Onar"},
        {"type": "failed", "agentId": "a9a9a9a9a9a9a9a9a"})) + "\n", encoding="utf-8")
    kopya = C / "-Users-x-Documents-proje-kopya" / "sess-9" / "subagents"          # aynı koşu ikinci proje dizininde (kopyalanmış oturum)
    dokum(kopya, "a1a1a1a1a1a1a1a1a", {"agentType": "general-purpose", "description": "Hanife Hanım mail taslağı", "spawnDepth": 1}, a1)
    dosyalar_once = sorted(str(p) for p in kok.rglob("*"))

    portal = ("supervise", "kirlangic")
    soz = musteri_sozlugu(M)
    rows, say = oku_ajan(C, simdi, sozluk=soz, igne=frozenset({"proje-ana"}), portal=portal)
    rows2, _ = oku_ajan(C, simdi, sozluk=soz, igne=frozenset({"proje-ana"}), portal=portal)
    by = {s["_kanit"]["ajan"][:2]: s for s in rows}
    beklenen = {"satir": 8, "kosan": 2, "suruyor": 2, "tekrar": 1, "dokumsuz": 1, "ic_ice": 3, "ust_belirsiz": 1, "gizli": 4}
    assert {k: say[k] for k in beklenen} == beklenen, say
    assert sorted(by) == ["a1", "a2", "a3", "a4", "a5", "a8", "a9", "b7"], sorted(by)
    assert (by["b7"]["ust"], by["b7"]["sahip"]) == ("yazim", "supervise"), "üst sürerken de müşterisi taşınmalı: %r" % by["b7"]
    # A1 · kişi adlı açıklama: sahip müşteri, rol yazılır, ad hiçbir alanda yok
    a = by["a1"]
    assert (a["sahip"], a["robot"], a["ust"], a["tus"], a["sonuc"]) == ("supervise", "yazim", "reader", "sef_fisi", "bitti"), a
    # A4 · adımlar: 6 araç çağrısı → 6 adım; yol · kişi · müşteri açıklaması gizli, sebepleriyle; temiz açıklama kalır
    ad = a["adimlar"]
    assert a["arac"] == 6 == len(ad), ad
    assert [x[1] for x in ad] == ["komut", "komut", "komut", "komut", "okuma", "alt_ajan"], ad
    assert [x[3] for x in ad] == [1, 1, 1, 0, 0, 0] and ad[3][2] == "Count lines in the report" and ad[5][2] == "Check headings", ad
    assert ad[4][2] is None and ad[4][3] == 0, "açıklamasız araç (okuma): metni türün adı, gizli sayılmaz"
    assert say["gizli_sebep"] == {"ic_iz": 1, "kisi": 1, "musteri": 1, "eposta": 1}, say["gizli_sebep"]
    assert [x[2:] for x in by["a5"]["adimlar"]] == [["Measure the live page", 0], [None, 1]], by["a5"]["adimlar"]
    assert a["jeton"] == 5402 and by["a5"]["jeton"] is not None and by["a3"]["jeton"] is None, (a["jeton"], by["a3"]["jeton"])
    # A5 · zincir: a2'nin toolUseId'si a1'in Agent çağrısı → üst rolü a1'in rolü, sahibi a1'den; a3'ün çağrısı yok → belirsiz
    assert (by["a2"]["ust"], by["a2"]["robot"], by["a2"]["sahip"]) == ("yazim", "kanit-toplayici", "supervise"), by["a2"]
    assert by["a3"]["ust"] == "belirsiz" and by["a3"]["ozet"].startswith("Üstü belirsiz bir asistan robot"), by["a3"]
    assert by["a2"]["ozet"] == "Yazım ajanının asistan robotu, kanıt toplayıcı olarak 1 araç adımıyla işini bitirdi.", by["a2"]["ozet"]
    # A6 · durum ve jeton
    assert (by["a5"]["sonuc"], by["a8"]["sonuc"], by["a9"]["sonuc"]) == ("durduruldu", "bitti", "hata")
    assert (by["a8"]["robot"], by["a8"]["tus"], by["a9"]["robot"], by["a9"]["tus"]) == ("denetci", "is_akisi", "kod", "is_akisi")
    assert by["a4"]["sahip"] == "kirlangic" and by["a5"]["sahip"] == "recla"
    a5u = [x for x in rows if x["_kanit"]["ajan"].startswith("a5")][0]
    assert a5u["sonuc"] == "durduruldu"
    # A2 · aynı koşu iki kez yazılmaz: kopya 1 → 1 satır; kimlik ve iz koşudan koşuya aynı; defterle ikinci tur 0; biten koşu yeniden gider
    assert [s["id"] for s in rows] == [s["id"] for s in rows2] and [ajan_izi(s) for s in rows] == [ajan_izi(s) for s in rows2]
    defter = {}
    ilk_tur = gonderilecek(rows, defter)
    defter_isle(defter, ilk_tur, simdi)
    ikinci_tur = gonderilecek(rows2, defter)
    degisen = [dict(s, sonuc="bitti", ozet=ajan_ozeti(s["robot"], s["ust"], "bitti", s["arac"])) if s["sonuc"] == "durduruldu" else s
               for s in rows2]
    ucuncu_tur = gonderilecek(degisen, defter)
    assert (len(ilk_tur), len(ikinci_tur), len(ucuncu_tur)) == (8, 0, 1), (len(ilk_tur), len(ikinci_tur), len(ucuncu_tur))
    assert all(set(v) == {"iz", "oturum", "ajan", "ust_ajan", "gonderildi"} for v in defter.values())
    # A3 · görünürlük: sahte ikinci müşteri (kirlangic) de portallı
    ana = [satir("kayit", "x/%d" % i, simdi - dt.timedelta(minutes=30 + i), "kurulum", "kosu", "basarili", "geo_teshis", sahip=sp)
           for i, sp in enumerate(("recla", "supervise", "kirlangic"))]
    tum = ana + rows
    sv = sahip_ozet(tum, simdi, "supervise", kaynaklar={"ajan": {"durum": "okundu", "kosan": 1}}, portal=portal)
    kr = sahip_ozet(tum, simdi, "kirlangic", portal=portal)
    rc = sahip_ozet(tum, simdi, "recla", portal=portal)
    rc_izinli = sahip_ozet(tum, simdi, "recla", portal=portal, izinli=("supervise",))
    gorunen = lambda o: ([r["sahip"] for r in o["son"]], sorted(r["sahip"] for r in o["ajan"]["son"]))
    assert gorunen(sv) == (["recla", "supervise"], ["recla"] * 4 + ["supervise"] * 3), gorunen(sv)
    assert gorunen(kr) == (["recla", "kirlangic"], ["kirlangic"] + ["recla"] * 4), gorunen(kr)
    assert gorunen(rc) == (["recla", "musteri", "musteri"], ["musteri"] * 4 + ["recla"] * 4), gorunen(rc)
    assert sorted(r["sahip"] for r in rc_izinli["ajan"]["son"]).count("supervise") == 3, "ad izni kayıtlıysa /recla'da müşterinin kodu yazar"
    assert sv["ajan"]["sayac"]["toplam"] == 7 and kr["ajan"]["sayac"]["toplam"] == 5 and rc["ajan"]["sayac"]["toplam"] == 8
    assert sv["ajan"]["kosan"] == 1 and kr["ajan"]["kosan"] is None
    # Yayına giden her biçim: paketler · üç portal görünümü · genel liste · sayfa · log · yayının tamamı → sır 0, kapılar geçer
    temiz = [ic_kanitsiz(s) for s in rows]
    pk, _ = ajan_paketleri(rows, {"ajan": {"durum": "okundu"}})
    for s in temiz:
        if s["sahip"] in SAHIP:
            yapi_kapisi([s])
        else:                                                              # sahte ikinci müşteri: veritabanının sahip kümesinde yok
            try:
                yapi_kapisi([s]); raise AssertionError("kümede olmayan sahip yapı kapısından geçti")
            except HareketDurdu:
                pass
    yayinlar = [sv, kr, rc, gorunur_ozet(tum, simdi, None, kaynaklar={}), ajan_sayfasi(rows, simdi, 1, n=3), ajan_sayfasi(rows, simdi, 3, n=3),
                ajan_logu(a, 1, n=4), ajan_logu(a, 2, n=4), ajan_yayin(rows, simdi)]
    for o in yayinlar:
        yayin_kapisi(o)
    pk_sahipsiz = [dict(p, satirlar=[dict(s, sahip=None) for s in p["satirlar"]]) for p in pk]     # sahip kodu veritabanı içindir
    sizan = [x for x in SIR for metin in [json.dumps(pk_sahipsiz, ensure_ascii=False)] + [json.dumps(o, ensure_ascii=False) for o in (sv, rc) + tuple(yayinlar[3:])]
             if x.lower() in metin.lower() or katla(x) in katla(metin)]
    assert not sizan, "yayında sır: %s" % sorted(set(sizan))
    assert "kirlangic" not in json.dumps(sv) and "supervise" not in json.dumps(kr) and "kirlangic" not in json.dumps(rc) \
        and "supervise" not in json.dumps(rc), "başka müşterinin kodu görünümde"
    sayfa = ajan_sayfasi(rows, simdi, 1, n=3)
    assert sayfa["sayfa_sayisi"] == 3 and sum(len(ajan_sayfasi(rows, simdi, i, n=3)["kosular"]) for i in (1, 2, 3)) == 8, "sayfalama atladı"
    assert [len(ajan_logu(a, i, n=4)["adimlar"]) for i in (1, 2)] == [4, 2] and ajan_logu(a, 1)["gizli_toplam"] == 3
    # A7 · kapılar: süzgeçsiz adım · adım silinmiş (araç ≠ adım) · iç kanıtlı satır · adlı özet · kümede olmayan tuş · adlı log yazımı
    durdu = 0
    tuzak = [dict(temiz[0], adimlar=[list(x) for x in temiz[0]["adimlar"]][:1] + [[0, "komut", "Edit /Users/ali/Documents/$/gizli.txt", 0]]
                  + [list(x) for x in temiz[0]["adimlar"]][2:]),
             dict(temiz[0], arac=5),
             dict(temiz[0], _kanit={"oturum": "sess-1"}),
             dict(temiz[0], ozet="Hanife Hanım için mail taslağı yazıldı ve gönderildi."),
             dict(temiz[0], tus="kullanici"),
             dict(temiz[0], adimlar=[list(x) for x in temiz[0]["adimlar"]][:5] + [[9, "alt_ajan", "Mail to Nermin Hanım", 0]])]
    for t in tuzak:
        try:
            yapi_kapisi([t]); raise AssertionError("A7 yapı kapısı kaçırdı: %s" % sorted(set(t) - set(ALANLAR)))
        except HareketDurdu:
            durdu += 1
    yol = kok / "ajan-log-sina.json"
    kotu = ajan_logu(a)
    kotu["adimlar"][0] = [1, "komut", "Mail to Hanife Hanım", 0]
    try:
        anlik_yaz(kotu, yol); raise AssertionError("A7 log yazımı kaçırdı")
    except HareketDurdu:
        durdu += 1
    assert not yol.exists(), "A7: kapı durdu ama dosya yazılmış"
    yazilan = sorted(set(str(p) for p in kok.rglob("*")) - set(dosyalar_once))
    assert not yazilan, "sınama dosya yazdı: %s" % yazilan
    print("hareket ajan sınaması: A1 kişi adlı açıklama → rol yazıldı, yayında ad 0/%d · A2 aynı koşu: kopya 1 → 1 satır, ikinci tur 0, "
          "biten koşu 1 · A3 başka müşteri sızıntısı 0 (supervise %d · kirlangic %d · recla %d koşu; recla'da ad yerine \"müşteri\") · "
          "A4 adım kırmızısı yol · kişi · müşteri gizli, adım sayısı korundu %d/%d · A5 üst zinciri (üst rolü + belirsiz + süren üstün müşterisi) · A6 bitti · "
          "durduruldu · hata · şu an koşan 2 satır 0 · A7 kırmızı %d/%d kapıda durdu · yazılan dosya 0"
          % (len(SIR), sv["ajan"]["sayac"]["toplam"], kr["ajan"]["sayac"]["toplam"], rc["ajan"]["sayac"]["toplam"], len(ad), 6, durdu,
             len(tuzak) + 1))


def sina_sinif(kok):
    """0088 kırmızı/yeşil (sahte ~/.claude/projects, sahte git deposu, sahte günlük; gerçek dosya OKUNMAZ, ağ 0, yazma yalnız kok):
    S1 ana oturum: her araç çağrısı tam bir sınıfa (H1 · H4 · H5 · H15) düşer, alt kümeler (H2 H6 H9 H11 H13 H14) ve ret türleri
    (izin · çıkış · zaman · araç) tutar; sonucu gelmemiş yeni çağrı sayılmaz · S2 kopya oturum ve akışla yinelenen mesaj iki kez
    sayılmaz · S3 alt ajan dökümü "ajan" kaynağında · S4 gelen (H10) · tetiklenen (H12) · jeton (H25, model adı yok, katman var) ·
    S5 dış kaynakların saf dönüştürücüleri (dağıtım · GitHub · n8n · toplayıcı günlüğü · kodlanan) · S6 --first-parent: dala main'in
    alınması "dal_esitleme" etiketiyle, sürüm 3 paketinde eski etiketle · S7 SIZINTI: komut · yol · mesaj · çıktı · e-posta · jeton · müşteri adı ·
    dal · akış adı · model adı pakette 0 · S8 kapı: kural dışı sayaç DURUR, gönderilmez."""
    simdi = dt.datetime(2026, 9, 27, 16, 0, tzinfo=TR_SAAT)
    utc = lambda dk: (simdi - dt.timedelta(minutes=dk)).astimezone(dt.timezone.utc).strftime("%Y-%m-%dT%H:%M:%S.000Z")
    SIR = ("Kırlangıç", "kirlangic", "ali.veli", "/Users/ali", "gizli.txt", "ghp_", "fiyat-kirlangic-ozel", "proje-ana", "proje-kopya",
           "claude-opus", "opus", "sonnet", "haiku", "Traceback", "olcum.py", "aaaaaaaa-1111", "Nermin", "Robot Hareketi", "0532",
           "hareket-topla.sh", "Merge branch")
    C = kok / "claude-sinif"
    oturum_ad = "aaaaaaaa-1111-2222-3333-444444444444"
    ana_dizin = C / "-Users-x-Documents-proje-ana"
    ana_dizin.mkdir(parents=True)
    sonuc = {}
    satirlar = []

    def u(dk, metin, koken=None, uuid=None):
        d = {"type": "user", "timestamp": utc(dk), "uuid": uuid or "u%d" % dk, "message": {"role": "user", "content": metin}}
        if koken:
            d["origin"] = {"kind": koken}
        return d

    def a(dk, mid, model, araclar, usage=None):
        m = {"id": mid, "role": "assistant", "model": model, "content": [{"type": "tool_use", "id": i, "name": n, "input": g} for i, n, g in araclar]}
        if usage is not None:
            m["usage"] = usage
        return {"type": "assistant", "timestamp": utc(dk), "uuid": "a%s%d" % (mid, dk), "message": m}

    def r(dk, sonuclar):
        return {"type": "user", "timestamp": utc(dk), "uuid": "r%d" % dk, "message": {"role": "user", "content": [
            dict({"type": "tool_result", "tool_use_id": i, "content": c}, **({"is_error": True} if e else {})) for i, c, e in sonuclar]}}

    YOL = "/Users/ali/Documents/$/gizli.txt"
    us1 = {"input_tokens": 10, "output_tokens": 100, "cache_read_input_tokens": 1000, "cache_creation_input_tokens": 50}
    satirlar += [
        u(400, "Kırlangıç Nakliyat için mail at ali.veli@kirlangic-nakliyat.example, dosya " + YOL, "human"),
        u(399, "[Cross-session] Nermin Hanım'ın notu", "peer"),
        u(398, "<task-notification>ajan bitti</task-notification>", "task-notification"),
        {"type": "attachment", "timestamp": utc(397), "uuid": "q1", "attachment": {"type": "queued_command", "prompt": "0532 000 00 00 ara",
                                                                                   "commandMode": "prompt", "origin": {"kind": "human"}}},
        {"type": "attachment", "timestamp": utc(396), "uuid": "h1", "attachment": {"type": "hook_success", "hookEvent": "SessionStart"}},
        {"type": "attachment", "timestamp": utc(395), "uuid": "h2", "attachment": {"type": "hook_additional_context",
                                                                                   "hookEvent": "UserPromptSubmit", "content": YOL}},
        {"type": "system", "subtype": "stop_hook_summary", "timestamp": utc(394), "uuid": "h3"},
        a(360, "m1", "claude-opus-5-5", [("t1", "Bash", {"command": "cat " + YOL, "description": "Kırlangıç dosyası"})], us1),
        a(360, "m1", "claude-opus-5-5", [("t2", "Bash", {"command": "sed -i s/a/b/ /Users/ali/x.txt"}),
                                         ("t3", "Bash", {"command": "git push origin fiyat-kirlangic-ozel"}),
                                         ("t4", "Bash", {"command": "rm -rf /Users/ali/gizli"}),
                                         ("t5", "Bash", {"command": "python3 olcum.py --kuru"}),
                                         ("t6", "Bash", {"command": "npm test"}),
                                         ("t7", "Edit", {"file_path": YOL, "old_string": "Kırlangıç", "new_string": "x"}),
                                         ("t8", "Read", {"file_path": YOL}),
                                         ("t9", "Write", {"file_path": YOL, "content": "ghp_" + "A1b2C3d4E5f6G7h8I9j0K1l2M3n4O5p6Q7r8"}),
                                         ("t10", "SendMessage", {"to": "kirlangic", "message": "Nermin Hanım"}),
                                         ("t11", "Agent", {"description": "Kırlangıç teklif", "prompt": YOL}),
                                         ("t12", "ScheduleWakeup", {"delaySeconds": 60}),
                                         ("t13", "Bash", {"command": "node sunucu.js", "run_in_background": True}),
                                         ("t14", "mcp__claude-in-chrome__computer", {"action": "screenshot"}),
                                         ("t15", "mcp__ccd_session_mgmt__archive_session", {"session": "x"}),
                                         ("t16", "Bash", {"command": "node --test test/*.test.mjs"}),
                                         ("t17", "Bash", {"command": 'grep -F "Kırlangıç Nakliyat" ' + YOL}),
                                         ("t20", "Bash", {"command": "ls /Users/ali"})], us1),
        r(355, [("t1", "Kırlangıç ghp_" + "A1b2C3d4E5f6G7h8I9j0K1l2M3n4O5p6Q7r8", False), ("t2", "", False), ("t3", "ok", False),
                ("t4", "Permission to use Bash has been denied. " + YOL, True),
                ("t5", "Exit code 1\nTraceback (most recent call last): Kırlangıç", True),
                ("t6", "Command timed out after 2m 0s", True),
                ("t7", "<tool_use_error>String to replace not found in file. " + YOL + "</tool_use_error>", True),
                ("t8", "gizli içerik", False), ("t9", "ok", False), ("t10", "ok", False), ("t11", "Kırlangıç raporu", False),
                ("t12", "ok", False), ("t13", "ok", False), ("t14", [{"type": "text", "text": "ekran"}], False), ("t15", "ok", False),
                ("t16", "ok", False), ("t17", "Kırlangıç Nakliyat", False), ("t20", "Exit code 2\nls: /Users/ali: No such file", False)]),
        a(480, "m2", "claude-sonnet-4-6", [("t18", "Bash", {"command": "cat " + YOL})],                     # 8 sa önce, sonuç yok → yarım
          {"input_tokens": 5, "output_tokens": 20}),
        a(30, "m3", "claude-opus-5-5", [("t19", "Bash", {"command": "cat " + YOL})]),                         # 30 dk önce, sonuç yok → sürüyor
        a(29, "m4", "<synthetic>", [], {"input_tokens": 999, "output_tokens": 999}),                        # sentetik: sayılmaz
    ]
    metin = "".join(json.dumps(x, ensure_ascii=False) + "\n" for x in satirlar) + "{bozuk satır\n"
    (ana_dizin / (oturum_ad + ".jsonl")).write_text(metin, encoding="utf-8")
    kopya = C / "-Users-x-Documents-proje-kopya"
    kopya.mkdir()
    (kopya / (oturum_ad + ".jsonl")).write_text(metin, encoding="utf-8")                 # kopyalanmış oturum: sayı değişmemeli
    alt = ana_dizin / oturum_ad / "subagents"
    alt.mkdir(parents=True)
    (alt / "agent-a1a1a1a1a1a1a1a1a.jsonl").write_text("".join(json.dumps(x, ensure_ascii=False) + "\n" for x in (
        a(300, "m5", "claude-haiku-4-5", [("v1", "Grep", {"pattern": "Kırlangıç"}), ("v2", "Bash", {"command": "cat " + YOL})],
          {"input_tokens": 1, "output_tokens": 2}),
        r(299, [("v1", "Kırlangıç", False), ("v2", "The user doesn't want to proceed with this tool use.", True)]),
        # B1 (denetçi #89): alt ajan dökümü akış sırasında aynı mesaja ARTAN usage yazar; mesaj başına SON satır sayılır
        a(298, "m6", "claude-haiku-4-5", [], {"input_tokens": 1, "output_tokens": 5}),
        a(298, "m6", "claude-haiku-4-5", [], {"input_tokens": 1, "output_tokens": 50}))), encoding="utf-8")
    dosyalar_once = sorted(str(p) for p in kok.rglob("*"))

    sayac, osay = oku_oturum(C, simdi)
    G = "2026-09-27"
    o = lambda s, alt_="", k="oturum", ot="aaaaaaaa": sayac.get((k, ot, G, s, alt_), 0)
    # S1 · bölüşüm ve alt kümeler
    s1 = {s: o(s) for s in ("H1", "H2", "H3", "H4", "H5", "H6", "H9", "H11", "H13", "H14", "H15", "H18")}
    assert s1 == {"H1": 4, "H2": 2, "H3": 19, "H4": 5, "H5": 9, "H6": 4, "H9": 1, "H11": 1, "H13": 2, "H14": 1, "H15": 1, "H18": 0}, s1
    assert o("H1") + o("H4") + o("H5") + o("H15") == o("H3"), "bölüşüm: her sonuçlu çağrı tek sınıfa"
    assert {x: o("H4", x) for x in HS.RET} == {"izin": 1, "cikis": 2, "zaman": 1, "arac": 1, "kesilen": 0, "diger": 0}
    assert o("H13", "arka_plan") == 1 and o("H15", "sonucsuz") == 1 and osay["suruyor"] == 1, (osay, o("H13", "arka_plan"))
    assert o("H3", "bash", ot="-") == 11 and o("H3", "mcp_tarayici", ot="-") == 1 and o("H3", "mcp_kapatma", ot="-") == 1
    # S2 · kopya ve yinelenen mesaj · S3 alt ajan
    assert osay["dosya"] == 2 and osay["alt_dosya"] == 1 and osay["arac"] == 21, osay
    aj = {s: o(s, k="ajan") for s in ("H1", "H3", "H4")}
    assert aj == {"H1": 1, "H3": 2, "H4": 1} and o("H4", "izin", k="ajan") == 1, aj
    # S4 · gelen · tetiklenen · jeton
    assert {x: o("H10", x) for x in ("kullanici", "oturumlar_arasi", "bildirim")} == {"kullanici": 2, "oturumlar_arasi": 1, "bildirim": 1}
    assert o("H10") == 4 and o("H12") == 3 and o("H12", "oturum_basi") == 1 and o("H12", "durma_kancasi") == 1
    assert {x: o("H25", x) for x in HS.H25_ALT} == {"girdi": 15, "cikti": 120, "onbellek_okuma": 1000, "onbellek_yazma": 50, "mesaj": 2}
    assert o("H25", "cikti_buyuk", ot="-") == 100 and o("H25", "cikti_orta", ot="-") == 20
    aj25 = {x: o("H25", x, k="ajan") for x in ("girdi", "cikti", "mesaj")}
    assert aj25 == {"girdi": 2, "cikti": 52, "mesaj": 2}, "artan usage: mesaj başına son satır (2 + 50): %s" % aj25
    assert o("H25", "") == 0, "jetonun sınıf toplamı yok (birimler toplanmaz)"
    # S5 · dış kaynakların saf dönüştürücüleri
    d, dsay = dagitim_siniflari([{"createdAt": utc(60), "environment": "Production", "latestStatus": {"state": "SUCCESS"}, "sha": "9f3c2a1"},
                                 {"createdAt": utc(70), "environment": "Production", "latestStatus": {"state": "INACTIVE"}},
                                 {"createdAt": utc(80), "environment": "Preview", "latestStatus": {"state": "FAILURE"}, "ref": SIR[6]},
                                 {"createdAt": utc(90), "environment": "Preview", "latestStatus": {"state": "SUCCESS"}},
                                 {"createdAt": utc(5), "environment": "Preview", "latestStatus": {"state": "IN_PROGRESS"}}])
    dg = lambda s, x="": d.get(("dagitim", "-", G, s, x), 0)
    assert (dg("H5"), dg("H5", "uretim"), dg("H18"), dg("H4"), dg("H4", "onizleme"), dg("H12"), dsay["suruyor"]) == (3, 2, 2, 1, 1, 4, 1)
    gh = github_siniflari([{"createdAt": utc(100), "mergedAt": utc(50), "title": "Kırlangıç", "comments": {"nodes": [{"createdAt": utc(40),
                                                                                                                     "body": "ali.veli@x.example"}]}},
                           {"createdAt": utc(100), "closedAt": utc(20)}, {"createdAt": utc(10), "comments": {"nodes": [{"createdAt": utc(9)}]}}],
                          [{"type": "PushEvent", "created_at": utc(5), "actor": "ali"}, {"type": "PushEvent", "created_at": utc(6)},
                           {"type": "CreateEvent", "created_at": utc(7), "payload": {"ref_type": "branch", "ref": SIR[6]}},
                           {"type": "CreateEvent", "created_at": utc(7), "payload": {"ref_type": "tag"}},
                           {"type": "DeleteEvent", "created_at": utc(8), "payload": {"ref_type": "branch"}}])
    gg = lambda s, x="": gh.get(("depo", "-", G, s, x), 0)
    assert (gg("H6", "pr_acildi"), gg("H5", "pr_birlesti"), gg("H14", "pr_kapandi"), gg("H10", "pr_yorum"), gg("H5", "push"),
            gg("H6", "dal"), gg("H14", "dal_silindi"), gg("H5"), gg("H6"), gg("H14")) == (3, 1, 1, 2, 2, 1, 1, 3, 4, 2), gh
    ak = [{"id": "W1", "name": "Recla - Kırlangıç Özel Akış (ali.veli@kirlangic-nakliyat.example)", "updatedAt": utc(100), "createdAt": "2026-08-01T00:00:00Z"},
          {"id": "W2", "name": "Recla - Robot Hareketi (toplayıcı → robot_hareket, webhook)"}, {"id": "W3", "name": "Deneme [SINAMA 27 Eyl]"}]
    ca = [{"workflowId": "W1", "status": "success", "mode": "webhook", "startedAt": utc(50)},
          {"workflowId": "W1", "status": "error", "mode": "trigger", "startedAt": utc(55)},
          {"workflowId": "W2", "status": "success", "mode": "webhook", "startedAt": utc(56)},
          {"workflowId": "W3", "status": "success", "mode": "manual", "startedAt": utc(57)},
          {"workflowId": "W1", "status": "running", "mode": "webhook", "startedAt": utc(58)},
          {"workflowId": "W1", "status": "success", "mode": "webhook", "startedAt": utc(60 * 24 * 8)}]
    n8 = n8n_sinif_sayaclari(ak, ca, simdi)
    ng = lambda s, x="": n8.get(("akis", "-", G, s, x), 0)
    assert (ng("H5"), ng("H5", "gercek"), ng("H5", "toplayici"), ng("H5", "sinama"), ng("H5", "akis_surum"), ng("H4", "gercek"),
            ng("H10", "webhook"), ng("H12", "zamanli"), ng("H6")) == (4, 1, 1, 1, 1, 1, 2, 1, 0), n8
    log = ("2026-09-26 23:00:00 gönderildi: 10 satır → 200 · {\"ok\":true}\n" +
           "/bin/bash: /Users/ali/Documents/Recla/hareket-toplayici/tools/launchd/hareket-topla.sh: No such file or directory\n" * 2 +
           "2026-09-27 08:37:00 gönderildi: 12 satır → 200 · {}\nTraceback (most recent call last):\n2026-09-27 09:00:00 gönderildi: 1 satır → 200\n"
           # B3 (denetçi #89): tek kesintinin (zincirli) traceback'i TEK H4; ardından gelen ayrı "No such file" ayrı sayılır
           "Traceback (most recent call last):\n  File \"/x/hareket.py\", line 9, in <module>\n    raise HareketDurdu(\"kapı\")\n"
           "HareketDurdu: kapı durdu\n\nDuring handling of the above exception, another exception occurred:\n\n"
           "Traceback (most recent call last):\n  File \"/x/hareket.py\", line 12, in <module>\n    sys.exit(2)\nSystemExit: 2\n"
           "/bin/bash: /x/hareket-topla.sh: No such file or directory\n")
    tl = toplayici_log_siniflari(log)
    tg = lambda g, s, x="": tl.get(("toplayici", "-", g, s, x), 0)
    assert (tg("2026-09-26", "H4", "dosya_yok"), tg("2026-09-26", "H5", "gonderim"), tg(G, "H4", "cikis"), tg(G, "H5", "gonderim"),
            tg(G, "H4", "dosya_yok"), tg(G, "H4")) == (2, 1, 2, 2, 1, 3), tl
    kd = kod_siniflari("\x1e2026-09-27T10:00:00+03:00\n\n 3 files changed, 40 insertions(+), 2 deletions(-)\n\x1e2026-09-27T11:00:00+03:00\n\n"
                       " 1 file changed, 1 deletion(-)\n")
    assert {k[4]: v for k, v in kd.items()} == {"commit": 2, "dosya": 4, "eklenen": 40, "silinen": 3}, kd
    # S6 · --first-parent: dala main'in alınması birleşme sayılmaz
    g = kok / "depo-sinif"; g.mkdir()
    e = dict(os.environ, GIT_AUTHOR_NAME="a", GIT_AUTHOR_EMAIL="a@b.example", GIT_COMMITTER_NAME="a", GIT_COMMITTER_EMAIL="a@b.example",
             GIT_AUTHOR_DATE="2026-09-27T10:00:00+03:00", GIT_COMMITTER_DATE="2026-09-27T10:00:00+03:00")
    for x in (["init", "-q", "-b", "main"], ["commit", "-q", "--allow-empty", "-m", "ilk"], ["checkout", "-q", "-b", SIR[6]],
              ["commit", "-q", "--allow-empty", "-m", "dal işi"], ["checkout", "-q", "main"], ["commit", "-q", "--allow-empty", "-m", "ana işi"],
              ["checkout", "-q", SIR[6]], ["merge", "-q", "--no-ff", "main", "-m", "Merge branch 'main' into " + SIR[6]],
              ["checkout", "-q", "main"], ["merge", "-q", "--no-ff", SIR[6], "-m", "Merge pull request #5 from uzayzihin/" + SIR[6]]):
        subprocess.run(["git", "-C", str(g)] + x, check=True, env=e, capture_output=True)
    gs, ggz = oku_git(g, "main", "2026-09-01")
    assert sorted((s["tur"], s["etiket"], s["pr"]) for s in gs) == [("birlesme", "birlesme_insan", 5), ("birlesme", "dal_esitleme", None)], gs
    eski = paket_surumu({"satirlar": gs, "kaynaklar": {"git": {"durum": "okundu"}, "oturum": {"durum": "okundu"}}}, 3)
    assert sorted(s["etiket"] for s in eski["satirlar"]) == ["birlesme_insan", "birlesme_insan"] and "oturum" not in eski["kaynaklar"], eski
    # S7 · SIZINTI: bütün sayaçlar tek pakette; sır 0
    hepsi = {}
    for parca in (sayac, d, gh, n8, tl, kd):
        hepsi.update(parca)
    liste = siniflar_paketle(hepsi, simdi)
    yeni = paket_surumu({"satirlar": gs, "kaynaklar": {"oturum": sinif_kaynak_durumu("oturum", osay, len(liste))}, "siniflar": liste}, 4)
    assert yeni["surum"] == 4 and yeni["sv"] == HS.SURUM and len(yeni["siniflar"]) == len(liste) > 50, (len(liste), yeni.keys())
    assert ESITLEME_ETIKET in {s["etiket"] for s in yeni["satirlar"]}
    metin = json.dumps({k: v for k, v in yeni.items() if k != "satirlar"}, ensure_ascii=False)
    sizan = [x for x in SIR if x.lower() in metin.lower() or katla(x) in katla(metin)]
    assert not sizan, "sınıf paketinde sır: %s" % sizan
    metin_kapisi(json.dumps(ozetsiz(yeni), ensure_ascii=False), ggz)
    # S8 · kapı
    tuzak = [["oturum", "aaaaaaaa", G, "H1", "kirlangic", 1], ["oturum", "/Users/ali", G, "H1", "", 1], ["n8n", "-", G, "H1", "", 1],
             ["oturum", "-", G, "H99", "", 1], ["oturum", "-", "27 Eylül", "H1", "", 1], ["oturum", "-", G, "H1", "", -1],
             ["oturum", "-", G, "H1", "", "3"], ["oturum", "-", G, "H1", "", 1, "fazla"], ["oturum", "aaaaaaaa-1111", G, "H1", "", 1],
             ["oturum", "-", G, "H1", "", True], ["oturum", "-", G, "H1", "", SINIF_UST + 1]]
    durdu = 0
    for t in tuzak:
        try:
            sinif_kapisi(liste + [t]); raise AssertionError("S8 sınıf kapısı kaçırdı: %r" % (t,))
        except HareketDurdu:
            durdu += 1
    try:
        gonder({"surum": 4, "satirlar": [], "siniflar": [], "sv": 1}); raise AssertionError("boş sınıf paketi gönderilecekti")
    except HareketDurdu:
        durdu += 1
    try:
        gonder({"surum": 4, "satirlar": [], "siniflar": [tuzak[0]], "sv": 1}); raise AssertionError("kapısız sınıf paketi gönderilecekti")
    except HareketDurdu:
        durdu += 1
    kalan = sinif_paketleri({"siniflar": [["git", "-", G, "H26", "commit", i + 1] for i in range(SINIF_PAKET * 2 + 7)], "kaynaklar": {}})
    assert [len(p["siniflar"]) for p in kalan] == [SINIF_PAKET, 7] and all(p["satirlar"] == [] for p in kalan)
    yazilan = sorted(set(str(p) for p in kok.rglob("*")) - set(dosyalar_once) - {str(p) for p in g.rglob("*")} - {str(g)})
    assert not yazilan, "sınama dosya yazdı: %s" % yazilan
    print("hareket sınıf sınaması: S1 ana oturum H3 %d = H1 %d + H4 %d + H5 %d + H15 %d · ret izin/çıkış/zaman/araç 1/2/1/1 · "
          "S2 kopya oturum ve yinelenen mesaj 1 kez · S3 alt ajan ayrı kaynak · S4 gelen %d · tetiklenen %d · jeton mesaj %d · "
          "S5 dağıtım · GitHub · n8n · günlük · kodlanan · S6 dal eşitleme ayrı, sürüm 3'te eski etiket · "
          "S7 sızıntı 0/%d (%d sayaç) · S8 kırmızı %d/%d kapıda durdu · yazılan dosya 0"
          % (o("H3"), o("H1"), o("H4"), o("H5"), o("H15"), o("H10"), o("H12"), o("H25", "mesaj"), len(SIR), len(liste), durdu, len(tuzak) + 2))


def anlik_yaz(o, yol, gz=False):
    """Basılı son durum / önizleme / yayın dosyası: ÖNCE kapılar (yayin_kapisi), SONRA yazım. Kapı durursa yazılan dosya 0."""
    metin = json.dumps(o, ensure_ascii=False, indent=None if gz else 0) + "\n"
    yayin_kapisi(o)
    if gz:
        import gzip
        veri = gzip.compress(metin.encode("utf-8"), 9)
        pathlib.Path(yol).write_bytes(veri)
        return len(veri)
    pathlib.Path(yol).write_text(metin, encoding="utf-8")
    return len(metin)


def ajan_notu(a):
    """Toplayıcı çıktısındaki ajan satırı: okunan · satır · sürüyor (şu an koşan) · adım · gizli adım (sebep sebep) · dağılımlar."""
    if (a or {}).get("durum") != "okundu":
        return "ajan: %s" % ((a or {}).get("durum") or "kurulmadi")
    red = a.get("gizli_sebep", {})
    dokum = " · ".join("%s %d" % (SEBEP_AD[s], red[s]) for s in sorted(red, key=lambda x: -red[x]))
    return ("ajan: meta %d · satır %d · sürüyor %d (şu an koşan %d) · dökümsüz %d · bozuk %d · tekrar %d · iç içe %d (üstü belirsiz %d)"
            " · adım %d · ayrıntısı gizli adım %d (%s)" % (a["meta"], a["satir"], a["suruyor"], a["kosan"], a.get("dokumsuz", 0), a["bozuk"],
                                                           a["tekrar"], a["ic_ice"], a["ust_belirsiz"], a["adim"], a["gizli"], dokum or "yok"))


def dagilim(satirlar, alan):
    d = {}
    for s in satirlar:
        d[s[alan]] = d.get(s[alan], 0) + 1
    return dict(sorted(d.items(), key=lambda x: (-x[1], x[0])))


def ajan_yayin(ajan_satirlari, simdi, kaynaklar=None, izinli=()):
    """Yayının tamamı (ölçü için): bütün ajan koşuları, her biri BÜTÜN adımlarıyla (sayfalar ve loglar bundan kesilir; SQL okuyucusu aynı
    biçimi sayfa sayfa verir). İç kanıt ve tam kimlik yok."""
    aj = sorted(ajan_satirlari, key=lambda s: (s["zaman"], s["id"]), reverse=True)
    return {"surum": 1, "simdi": iso(simdi), "kaynaklar": {"ajan": (kaynaklar or {}).get("ajan")},
            "sayac": ajan_blok(aj, simdi, None, izinli, n=0, kaynaklar=kaynaklar)["sayac"],
            "tum_kosular": [dict(ajan_satiri(s, None, izinli), adimlar=[list(a) for a in s["adimlar"]]) for s in aj]}


def sinif_notu(notlar):
    """Kuru çıktının sınıf bölümü (0088): sınıf başına toplam ve bugün · H4 ret türü · H10 gelen · H25 jeton · H26 kodlanan ·
    kaynak başına. Tarama A (27 Eyl 16:1x) sayılarıyla karşılaştırılır; ölçülemeyen kaynak durumuyla yazılır."""
    n = notlar.get("sinif")
    if not n:
        return "sınıf: kurulmadi"
    o = n["ozet"]
    sira = lambda d: " · ".join("%s %d" % (k, d[k]) for k in sorted(d, key=lambda x: (len(x), x)))
    satir = ["SINIF (sayaç %d · pakete giden %d · sv %d) · oturum: %s" % (n["sayac"], n["giden"], HS.SURUM,
                                                                          json.dumps(notlar.get("oturum"), ensure_ascii=False)),
             "  tüm zaman: " + sira(o["toplam"]), "  bugün:     " + sira(o["bugun"])]
    for k in sorted(o["kaynak"]):
        satir.append("  kaynak %-9s %s" % (k, sira(o["kaynak"][k])))
    for k in ("H4", "H4_bugun", "H10", "H10_bugun", "H12", "H25", "H25_bugun", "H26", "H26_bugun", "H5", "H6", "H14", "H18"):
        if k in o["alt"]:
            satir.append("  %-9s %s" % (k, sira(o["alt"][k])))
    return "\n".join(satir)


def konusma_notu(k):
    """Toplayıcı çıktısındaki konuşma satırı: okunan · alınan · gizlilik süzgecinin sebep sebep reddettiği · kanıtsız · tekrar."""
    if (k or {}).get("durum") != "okundu":
        return "konuşma: %s" % ((k or {}).get("durum") or "kurulmadi")
    red = k.get("reddedilen", {})
    dokum = " · ".join("%s %d" % (SEBEP_AD[s], red[s]) for s in GIZLILIK_SEBEP + YAYIN_SEBEP if red.get(s))
    return ("konuşma: okunan %d · alınan %d · süzgeçte kalan %d (%s) · kanıtsız %d · tekrar %d · bozuk %d"
            % (k["okunan"], k["satir"], reddedilen_toplam(k), dokum or "yok", k.get("kanitsiz", 0), k.get("tekrar", 0), k.get("bozuk", 0)))


EK_0083 = {"robot": list(ROL), "tur": [AJAN_TUR], "sonuc": ["bitti", "durduruldu"], "kaynak": ["ajan"], "sahip": [GENEL_MUSTERI],
           "etiket": ["ajan_kosusu"]}                        # 0083'ün kümelere eklediği (0078/0082 sınamaları bunları çıkarıp karşılaştırır)
EK_0088 = {"etiket": [ESITLEME_ETIKET]}             # 0088'in eklediği (0078/0082/0083 sınamaları bunu da çıkarır)


def gonder_hepsi(paket, notlar, simdi, surum, defter_yolu=None):
    """--gonder: önce ANA paket (sürüm 1/2/3), sonra (sürüm 3'te) yalnız yeni ya da değişen ajan koşuları, paket paket. Her ajan paketi
    yazıcıdan 2xx dönünce deftere işlenir ve defter yazılır: gönderim yarıda kesilirse gidenler bir daha gitmez, gitmeyenler sonraki
    turda gider. Sürüm 3 değilse ajan koşusu GİTMEZ (0083 uygulanmadı) ve bu yazılır."""
    p = paket_surumu(paket, surum)
    durum, govde = gonder(p)
    out = ["ana paket: %d satır · %d sınıf sayacı → %d · %s" % (len(p["satirlar"]), len(p.get("siniflar") or []), durum, govde[:160])]
    if surum >= 4:
        for sp in sinif_paketleri(paket):
            d2, g2 = gonder(sp)
            out.append("sınıf paketi: %d sayaç → %d" % (len(sp["siniflar"]), d2))
    else:
        out.append("sınıf sayacı GÖNDERİLMEDİ: yazıcı sürüm %d (0088 uygulanmadı)" % surum)
    if surum < 3:
        out.append("ajan koşusu GÖNDERİLMEDİ: yazıcı sürüm %d (0083 uygulanmadı)" % surum)
        return out
    defter = defter_oku(defter_yolu)
    giden = gonderilecek(paket.get("ajan") or [], defter)
    paketler, parcalar = ajan_paketleri(giden, paket.get("kaynaklar"), surum=surum)
    n = 0
    for pk, parca in zip(paketler, parcalar):
        durum, govde = gonder(pk)
        defter_isle(defter, parca, simdi)
        defter_yaz(defter, defter_yolu)
        n += len(parca)
    out.append("ajan: %d koşunun %d'i yeni ya da değişmiş → %d paket, %d koşu gitti (defterde %d)" % (
        len(paket.get("ajan") or []), len(giden), len(paketler), n, len(defter)))
    return out


# ——— GÜN DEFTERİ · her hareket (fiş 20260928-1856; kullanıcı 28 Eyl 18:5x, birebir: "/robots sayfasi log everything - every
# action auditable ever movement") · YALNIZ PROTOTİP ———————————————————————————————————————————————————————————————————————
# Ölçüm (şef 18:5x): /robots/hareket.json'da bugün 21 satır (akış 11 · git 10) ↔ eylem defterinde 292 satır → sayfada 0; çip,
# oturum, denetçi hükmü, prototip dalı ve karar görünmüyordu. Bu bölüm veritabanına YAZMAZ (canlı 0 etki): her gün için durağan bir
# dosya basar (robots/hareket/gun/YYYYMMDD.json + gunler.json), /robots/hareket sayfası onu aynı kökenden okur, sayfalar ve süzer.
#   defter   Bilinc/orkestra/eylem-defteri/<gün>*.jsonl · HER satır bir hareket (bozuk satır da: "bozuk satır" diye; sayı düşmez)
#            alanlar: saat · şef · tür · sınıf · hedef · sonuç · onay TÜRÜ (kullanıcı onayı var/yok; birebir söz YAYINLANMAZ) · kanıt var mı
#   oturum   ~/.claude/projects/*/<oturum>.jsonl ilk ve son zaman damgası: açılış (H12) · 30 dk'dan uzun sessizse son hareket (H14)
#   hukum    Robotlar/*/kayit/*/hukum.json (denetçi hükmü: PR · hüküm · sınıf; dal ve sha BASILMAZ)
#   prototip origin/prototip* dallarına itilmiş, main'de olmayan işlemeler (dal adı süzgeçten geçerse okunur ad, sha BASILMAZ)
#   git      main birleşmeleri (oku_git) · akis: otomasyon akışı çalışmaları (oku_n8n; anahtar yoksa "kurulmadı", 0 yazılmaz)
# Serbest metin (hedef · sonuç · dal adı) GİZLİLİK SÜZGECİNDEN (gun_suz) geçer: sır · e-posta · telefon · kişi adı · müşteri adı
# geçen alan BÜTÜNÜYLE gizlenir; iç iz (yol · dosya · sha · tanımlayıcı) · adres · araç adı · fiyat · kaynak adı · eski tabir ·
# sözlükte küçük harfle hiç geçmeyen büyük harfli sözcük (olası özel ad) yalnız o parçada [gizli] olur. Sonra KAPI (gun_kapisi)
# bütün paketi yeniden tarar; tek iz kalırsa paket YAZILMAZ. --sina-gun kırmızı örneklerle ölçer.
DEFTER_KOK = pathlib.Path(os.environ.get("RECLA_DEFTER_KOK", str(OLCUM_KOK / "Bilinc" / "orkestra" / "eylem-defteri")))
GUN_KAYNAK = ("defter", "oturum", "hukum", "prototip", "git", "akis")
GUN_KAYNAK_AD = {"defter": ("eylem defteri", "action ledger"), "oturum": ("oturum", "work run"), "hukum": ("denetçi hükmü", "auditor verdict"),
                 "prototip": ("prototip dalı", "prototype branch"), "git": ("ana sürüm", "main branch"), "akis": ("otomasyon akışı", "automation flow")}
GUN_ALAN = ("z", "k", "s", "r", "t", "h", "o", "on", "kv", "sn", "pr")
GUN_SONUC = ("gecti", "sapti", "eksik", "basarili", "hata", "sinama", "acildi", "sustu", "islendi", "kayit")
GUN_SIFIR = "[gizli]"
GUN_UST = 240                                       # süzülmüş alanın en çok uzunluğu (fazlası "…" ile kesilir)
SESSIZ_DK = 30                                      # oturumun son yazımı bu kadar dakikadan eskiyse "son hareket" satırı basılır
GUN_PENCERE = 7                                     # en çok bu kadar günün sayfası (akış kaynağı da 7 gün okur)
_GUN_EK_IZ = re.compile(r"[\w.-]+/[\w./-]+"                                   # eğik çizgili tanımlayıcı: dal · göreli yol
                        r"|(?<![\w-])[a-z]+-(?=[a-z0-9]*\d)[a-z0-9]{5,}(?![\w-])"          # rakamlı kimlik: dağıtım · önizleme
                        r"|(?<![\w.])[\w-]+\.(?:vtt|srt|pdf|png|jpe?g|svg|webp|zip|docx|xlsx|pptx|log|tsx?|toml|env|db)(?!\w)", re.I)
GUN_SOZ_YER = "[iş ortağı sözü]"
_GUN_SOZ = re.compile(r"((?:[Kk]ullan[ıi]c[ıi]|KULLANICI|[Yy]usuf|[İi]ş ortağı)[^'\"“”‘’]{0,40}?)(['\"“‘][^'\"“”‘’]{1,600}['\"”’]|['\"“‘][^'\"“”‘’]{1,600}$)")
_GUN_EPOSTA = re.compile(r"[\w.+-]+@[\w-]+\.[\w.]+")
_GUN_SOZCUK = re.compile(r"[A-Za-zÇĞİÖŞÜÂÎÛçğıöşüâîû][\wçğıöşüâîûÇĞİÖŞÜÂÎÛ]*")
_GUN_TUR = re.compile(r"^[a-zçğıöşü][a-zçğıöşü -]{0,23}$")
_GUN_SEF = re.compile(r"^[0-9a-f]{6,8}$")
# Kısa kimlik, TEK SINIF: yalnız rakam ya da yalnız a-f harfi, 7-40 hane ("head 2529350" · "main cedacdb" · "döküm 93266895").
# _OZ_IC commit özetini ancak rakam ve a-f harfi BİRLİKTE geçerse yakalıyor; ölçüm 29 Eyl (tek prototip envanteri): yayındaki gün
# paketlerinde bu sınıftan 3 değer açıktı, gun_kapisi aynı ifadeyi kullandığı için durmadı. Tarih damgası (YYYYMMDD, ardından
# HHMM ya da HHMMSS) kimlik değil, geçer. Yalnız gün yolunda (maske + gun_iz); canlı ajan adımı süzgeci (_OZ_IC) değişmedi.
_GUN_UNVAN_ONBELLEK = []
def _gun_unvan():
    """K59 iç unvan kalıbı (The First Systemized · orkestra şefi · savaş lordu · MONEY IN ATTACK · warlord · conductor) TEK kaynaktan:
    tools/kur/k59_metin.ICI_UNVAN. Kullanıcı 29 Eyl 02:43: iç unvanlar "Müşteri sayfasından çıksın"; /robots/hareket herkese açık,
    defter satırı bu unvanları taşıyabiliyor (ölçüm 29 Eyl: "conductor eki istendi"). Okunamazsa DURUR (süzgeç açık kalmasın)."""
    if not _GUN_UNVAN_ONBELLEK:
        import importlib.util
        try:
            spec = importlib.util.spec_from_file_location("_recla_k59_metin", str(pathlib.Path(__file__).resolve().parent / "k59_metin.py"))
            m = importlib.util.module_from_spec(spec); spec.loader.exec_module(m)
            _GUN_UNVAN_ONBELLEK.append(m.ICI_UNVAN)
        except Exception as e:
            raise HareketDurdu("iç unvan kalıbı okunamadı (k59_metin, %s); gizlilik süzgeci açık kalmasın diye durdu" % type(e).__name__)
    return _GUN_UNVAN_ONBELLEK[0]
_GUN_KIMLIK = re.compile(r"(?<![0-9A-Za-z])(?!20\d\d(?:0[1-9]|1[0-2])(?:0[1-9]|[12]\d|3[01])(?:\d{4}|\d{6})?(?![0-9A-Za-z]))"
                         r"(?:\d{7,40}|[a-fA-F]{7,40})(?![0-9A-Za-z])")
_GUN_ROBOT = re.compile(r"^robot:([a-z0-9_-]{2,40})$")
# Yayın iç iz süzgeci (gün paketinin metin alanları r · t · h · o): oturum başlığı öneki, fiş numarası, oturum kimliği, kullanıcı saat
# damgası, iç karar kodu (K + rakam) ve PR numarası okunur karşılığa döner ya da kırpılır. Sayı ve satır değişmez, yalnız metin.
_GUN_ONEK = {"ÖZ-DENETİM": "Öz denetim · ", "DENETİM": "Denetim · ", "ÜRETİM": "Üretim · ", "ONARIM": "Onarım · ", "LOCAL": "", "WORKTREE": ""}
_GUN_IC_KIRP = (
    (re.compile(r"(?<![\w-])(ÖZ-DENETİM|DENETİM|ÜRETİM|ONARIM|LOCAL|WORKTREE)\s*·\s*"), lambda m: _GUN_ONEK[m.group(1)]),
    (re.compile(r"\(\s*(?:LOCAL|WORKTREE)\s*\)|(?<![\w-])(?:LOCAL|WORKTREE)(?![\w-])"), ""),
    (re.compile(r"\s*\(\s*[Ff]iş\s+20\d{6}(?:-\d{4,6})?\s*\)"), ""),
    (re.compile(r"([Ff]iş(?:i|leri?)?)\s+20\d{6}(?:-\d{4,6})?(?:\s*×\d)?"), r"\1"),
    (re.compile(r"(?<!\w)(?:şef|Recla)\s+\[[0-9a-f]{6,8}\]"), "Recla"),
    (re.compile(r"(?<!\w)şef\s+[0-9a-f]{6,8}(?!\w)"), "Recla"),
    (re.compile(r"\bRecla\s+(?=[0-9]*[a-f])[0-9a-f]{6,8}(?!\w)"), "Recla"),
    (re.compile(r"(?<!\w)\[[0-9a-f]{6}\]"), ""),
    (re.compile(r"(?:[Kk]ullan[ıi]c[ıi]|KULLANICI)(n[ıi]n)?\s+(?:\d{1,2}\s+(?:Eyl|Eki|Ağu|Kas)\w*\s+)?\d{1,2}:\d[0-9x]"),
     lambda m: "iş ortağının" if m.group(1) else "iş ortağı"),
    (re.compile(r"\[(?:[Kk]ullan[ıi]c[ıi]) sözü\]|(?<!\w)[Kk]ullan[ıi]c[ıi] sözü"), lambda m: "[iş ortağı sözü]" if m.group(0)[0] == "[" else "iş ortağı sözü"),
    (re.compile(r"(?<!\w)(oturum)\s+\[?[0-9a-f]{8}\]?(?!\w)"), r"\1"),
    (re.compile(r"(?<!\w)[Şş]ef(in|e|te|i|ten|le|ler)?(?!\w)"), lambda m: "Recla" + _SEF_EK[m.group(1) or ""]),
    (re.compile(r"\s*\(\s*K\d{2,3}[a-z]?\s*\)"), ""),
    (re.compile(r"(?<![\w-])K\d{2,3}[a-z]?(?![\w-])\s*"), ""),
    (re.compile(r"\s*\(\s*(?:PR\s*)?#\d{1,5}\s*\)"), ""),
    (re.compile(r"(?<![\w&#])(?:PR\s*)?#\d{1,5}(?:'[a-zçğıöşü]+)?(?!\w)"), "PR"),
    (re.compile(r"\bPR(?:\s*[/,∩+]\s*PR\b|\s+PR\b)+"), "PR"),
)
_GUN_IC_TOPARLA = ((re.compile(r"\(\s*[,;·+]?\s*\)"), ""), (re.compile(r"\(\s*[,;·+]\s*"), "("), (re.compile(r"\s*·\s*(?:[+,;]\s*)+"), " · "),
                   (re.compile(r"(?:\s*·\s*){2,}"), " · "), (re.compile(r"\s{2,}"), " "))
_GUN_IC_UC = ((re.compile(r"^\s*[+,;·:]\s*"), ""), (re.compile(r"\s*·\s*$"), ""))
# Kapı ve sınama aynı deseni kullanır: kırpmadan sonra tek eşleşme kalırsa paket yazılmaz.
_GUN_IC_IZ = re.compile(r"(?:ÖZ-DENETİM|DENETİM|ÜRETİM|ONARIM|LOCAL|WORKTREE)\s*·|(?<![\w-])(?:LOCAL|WORKTREE)(?![\w-])|[Ff]iş\w*\s+20\d{6}"
                        r"|(?<!\w)şef\s+\[?[0-9a-f]{6,8}\b|\bRecla\s+(?=[0-9]*[a-f])[0-9a-f]{6,8}(?!\w)|(?<!\w)\[[0-9a-f]{6}\]"
                        r"|(?:[Kk]ullan[ıi]c[ıi]|KULLANICI)(?:n[ıi]n)?\s+(?:\d{1,2}\s+\w+\s+)?\d{1,2}:\d"
                        r"|(?<![\w-])K\d{2,3}[a-z]?(?![\w-])|\bPR\s*#\d|(?<![\w&#])#\d{1,5}(?!\w)"
                        r"|(?<!\w)[Şş]ef(?:in|e|te|i|ten|le|ler)?(?!\w)|(?<!\w)oturum\s+\[?[0-9a-f]{8}(?!\w)|[Kk]ullan[ıi]c[ıi] sözü"
                        r"|[Mm]üşteri(?!metre)"
                        r"|(?<![A-Za-zÇĞİÖŞÜçğıöşü])(?:[Ff]iş|FİŞ|[Bb]aşsız)(?!ek|e?k[a-zçğıöşü])|[İi]şçi oturum|[Ee]ylem defter")


_SEF_EK = {"": "", "in": "'nın", "e": "'ya", "te": "'da", "i": "'yı", "ten": "'dan", "le": " ile", "ler": " oturumları"}


def _kelime_katmani(s):
    """Görünür "müşteri" sitenin kelime katmanıyla çevrilir (iş ortağı · alıcı · aday); tanınmayan ek kapıda durur."""
    if "üşteri" not in s:
        return s
    import kur_kelime
    try:
        return kur_kelime.donustur(s, "hareket")[0]
    except kur_kelime.KelimeDurdu:
        return s


def gun_ic_iz_kirp(s, uc=True):
    """Yayına giden metindeki iç izi okunur karşılığa çevirir ya da kırpar (None ve boş dizge aynen döner). uc=False: baştaki ve
    sondaki ayraç ile boşluk korunur (HTML metin düğümü)."""
    if not isinstance(s, str) or not s:
        return s
    for rx, y in _GUN_IC_KIRP + _GUN_IC_TOPARLA + (_GUN_IC_UC if uc else ()):
        s = rx.sub(y, s)
    s = _kelime_katmani(s)
    import kur_kelime
    s = kur_kelime.prototip_cevir(kur_kelime.ic_terim(s))   # iç terim (fiş · başsız · eylem defteri) ve "prototip" → sade Türkçe; kalanı kapı yakalar
    return s.strip() if uc else s


def gun_ic_iz_var(s):
    import kur_kelime
    return bool(isinstance(s, str) and (_GUN_IC_IZ.search(s) or kur_kelime.PROTOTIP.search(s)))


_ONAY_VAR =re.compile(r"^\s*(kullanici|evet|birlestir\s*#)|\bkullanici\s*(\d|:|'|\")")


def gun_musteri_ifadeleri(kok=None):
    """Müşteri defterinin BÜTÜN kartları (musteriler/*.md + kendi-isi/*.md + taslak/*.md; tek doğruluk kaynağı Robotlar/motor/musteri_defteri.py):
    dosya adı + "Takma adlar" satırının her ifadesi (katlanmış). Recla'nın kendi kartı hariç (marka). Ölçüm 28 Eyl 19:1x: musteri_sozlugu
    yalnız üst dizini okuyor (2 kart), kendi-isi/ altındaki 9 kartın adları süzgeçten geçiyordu (örneklemde 2 ad sızdı). Okunamazsa DURUR."""
    kok = pathlib.Path(kok or MUSTERI_KOK)
    # [TÜRETİLDİ · kaynak: hafıza herkes-musteri "tek kaynak musteri_defteri.py"] Kart listesi musteri_sozlugu ile AYNI yoldan
    # (_musteri_defteri(kok).kart_dosyalari: üst dizin + kendi-isi/ + taslak/). Önceki kendi glob'u taslak/'ı okumuyordu (29 Eyl ölçümü).
    dosyalar = [pathlib.Path(f) for f in _musteri_defteri(kok).kart_dosyalari() if not pathlib.Path(f).name.startswith(("_", "."))]
    if not dosyalar:
        raise HareketDurdu("müşteri kartı 0: gizlilik süzgeci açık kalmasın diye durdu")
    out = set()
    for f in dosyalar:
        if f.stem == "recla":
            continue
        try:
            metin = f.read_text(encoding="utf-8")
        except (OSError, UnicodeError) as e:
            raise HareketDurdu("müşteri kartı okunamadı (%s); gizlilik süzgeci açık kalmasın diye durdu" % type(e).__name__)
        ifade = {f.stem, f.stem.replace("-", " "), f.stem.replace("-", "")}
        for m in re.finditer(r"^\|\s*(?:Takma adlar|Şirket)\s*\|\s*([^|]+)", metin, re.M):
            for t in re.split(r"[,;·()]", m.group(1)):
                t = t.strip().strip("`*")
                if t and "████" not in t:
                    ifade |= {t, t.split(".")[0]} if re.search(r"\.[a-z]{2,}", t) else {t}
        out |= {katla(x).strip() for x in ifade if len(katla(x).strip()) >= 4}
    return frozenset(out - {"recla", "recla.app"})


def _musteri_ifade_var(t, ifadeler):
    k = katla(t)
    return any(re.search(r"(?<![a-z0-9])%s(?![a-z0-9])" % re.escape(i), k) for i in ifadeler)


def gun_sozcukleri(kokler=None):
    """Küçük harfle başlayarak en az iki kez geçen sözcükler (katlanmış). Büyük harfli sözcük bu kümede değilse OLASI ÖZEL AD sayılır
    ve maskelenir ("WORKTREE", "Kayıt", "Sistem" geçer; hiç küçük yazılmamış bir ad geçmez). Küme YALNIZ bellekte, yayına çıkmaz."""
    say = {}
    kokler = kokler if kokler is not None else [DEFTER_KOK, OLCUM_KOK / "Bilinc" / "orkestra"]
    for kok in kokler:
        kok = pathlib.Path(kok)
        if not kok.is_dir():
            continue
        for f in list(kok.glob("*.jsonl")) + list(kok.glob("*.md")):
            try:
                metin = f.read_text(encoding="utf-8", errors="replace")
            except OSError:
                continue
            for w in _GUN_SOZCUK.findall(metin):
                if w[0].islower():
                    k = katla(w)
                    say[k] = say.get(k, 0) + 1
    return frozenset(k for k, n in say.items() if n >= 2) - frozenset(katla(a) for a in _OZ_ADLAR)


def _maske_araliklar(o, sozcukler):
    """Maskelenecek [baş, son) aralıkları (katlanmış metin aslıyla aynı uzunlukta olmalı; değilse None → alan gizlenir)."""
    k = katla(o)
    if len(k) != len(o):
        return None
    ar = []
    for rx, metin in ((_OZ_IC, o), (_GUN_KIMLIK, o), (_gun_unvan(), o), (_AD_IZ, o), (_GUN_EK_IZ, o), (_OZ_ADRES, k), (_OZ_ARAC, k), (_OZ_FIYAT, k), (_OZ_FIYAT_ISO, o),
                      (_OZ_KAYNAK, k), (_OZ_TERIM, o), (YASAK, o), (re.compile(r"@"), o)):
        ar += [(m.start(), m.end()) for m in rx.finditer(metin) if m.end() > m.start()]
    ar += [(i, i + 1) for i, ch in enumerate(o) if unicodedata.category(ch) == "Sc"]
    for m in _GUN_SOZCUK.finditer(o):                 # olası özel ad: büyük harfle başlayan, küçük harfle hiç geçmemiş sözcük
        w = m.group(0)
        if not w[0].isupper():
            continue
        kw = katla(w)
        if kw in sozcukler or kw.rstrip("0123456789") in sozcukler:
            continue
        if re.fullmatch(r"[A-ZÇĞİÖŞÜ]{1,3}\d*|[A-Z]\d+", w):   # kısa kısaltma ya da kod (PR · GEO · K56 · H11)
            continue
        ar.append((m.start(), m.end()))
    # Sözcüğün ortasından başlayan/biten aralık bütün sözcüğe genişler (ör. "dersler" → sözcüğün tamamı).
    genis = []
    for a, b in ar:
        while a > 0 and (o[a - 1].isalnum() or o[a - 1] in "_"):
            a -= 1
        while b < len(o) and (o[b].isalnum() or o[b] in "_"):
            b += 1
        genis.append((a, b))
    return sorted(genis)


def gun_suz(metin, sozluk=None, sozcukler=frozenset(), igne=frozenset(), ifadeler=frozenset()):
    """Serbest metnin yayın hâli: (metin | None, sebep | None). None = alan bütünüyle gizli. Sebep kodları SEBEP_AD'dan."""
    if metin is None or metin == "":
        return "", None
    if not isinstance(metin, str):
        return None, "bicim"
    o = re.sub(r"[\x00-\x1f\x7f-\x9f]+", " ", metin).replace("—", "·").replace("–", "-").strip()
    # Kullanıcının birebir sözü yalnız onay alanında değil, hedef/sonuç metninde de alıntılanıyor (ölçüm 28 Eyl: "kullanıcı 02:0x '…'"):
    # tırnak içi söz yayınlanmaz, yerine "[kullanıcı sözü]" yazılır (sözün VARLIĞI görünür, içeriği değil).
    o = _GUN_SOZ.sub(lambda m: m.group(1) + GUN_SOZ_YER, o)
    o = gun_ic_iz_kirp(o)
    if _OZ_SIR.search(o):
        return None, "sir"
    if _GUN_EPOSTA.search(o):
        return None, "eposta"
    if _OZ_TELEFON.search(o):
        return None, "telefon"
    es = musteri_esles(o, sozluk)
    if es or _musteri_ifade_var(o, ifadeler) or any(re.search(r"(?<![a-z0-9])%s(?![a-z0-9])" % re.escape(m), katla(o)) for m in MUSTERI_SAHIP):
        return None, "musteri" if (not es or any(s == "musteri" for _, s in es)) else "kisi"
    if HITAP_AD.search(o) or _OZ_HITAP.search(o) or _OZ_UNVAN.search(katla(o)):
        return None, "kisi"
    if any(w[0].isupper() and katla(w) in _OZ_ADLAR for w in _GUN_SOZCUK.findall(o)):
        return None, "kisi"
    if igne:
        for t in re.findall(r"[a-z0-9][a-z0-9._/-]*[a-z0-9]", katla(o)):
            if len(t) >= 6 and (t in igne or any(p in igne for p in t.split("/") if len(p) >= 6)):
                o = re.sub(re.escape(t), GUN_SIFIR, o, flags=re.I) if len(katla(o)) == len(o) else o
    ar = _maske_araliklar(o, sozcukler)
    if ar is None:
        return None, "bicim"
    parca, i, maske = [], 0, 0
    for a, b in ar:
        if b <= i:
            continue
        a = max(a, i)
        parca.append(o[i:a]); parca.append(GUN_SIFIR); i = b; maske += 1
    parca.append(o[i:])
    s = "".join(parca)
    s = re.sub(r"(?:\[gizli\][\s/.,:;#+-]*){2,}", GUN_SIFIR + " ", s).strip()
    s = re.sub(r"\s{2,}", " ", s)
    if len(s) > GUN_UST:
        s = s[:GUN_UST].rsplit(" ", 1)[0] + " …"
    if gun_iz(s, sozluk, ifadeler):                     # emniyet: maskeden sonra tek iz kalırsa alan bütünüyle gizli
        return None, "yasak"
    return s, ("maske" if maske else None)


def gun_iz(s, sozluk=None, ifadeler=frozenset()):
    """Yayına çıkacak metinde iz var mı: YASAK · sır · e-posta · telefon · iç iz · müşteri · hitap · yaygın ad · eski tabir. [gizli] hariç."""
    t = str(s).replace(GUN_SIFIR, " ").replace(GUN_SOZ_YER, " ")
    if gun_ic_iz_var(t):
        return True
    if YASAK.search(t) or _OZ_SIR.search(t) or "@" in t or _OZ_TELEFON.search(t) or _OZ_IC.search(t) or _GUN_KIMLIK.search(t) \
            or _gun_unvan().search(t) or _AD_IZ.search(t) or _GUN_EK_IZ.search(t):
        return True
    if _musteri_ifade_var(t, ifadeler):
        return True
    if _OZ_TERIM.search(t) or _OZ_KAYNAK.search(katla(t)) or _OZ_ARAC.search(katla(t)) or _OZ_ADRES.search(katla(t)):
        return True
    if musteri_esles(t, sozluk) or any(re.search(r"(?<![a-z0-9])%s(?![a-z0-9])" % re.escape(m), katla(t)) for m in MUSTERI_SAHIP):
        return True
    if HITAP_AD.search(t) or _OZ_HITAP.search(t) or any(w[0].isupper() and katla(w) in _OZ_ADLAR for w in _GUN_SOZCUK.findall(t)):
        return True
    return False


def onay_turu(onay):
    """Onay alanı → "var" (kullanıcının açık sözü kayıtlı) | "yok". Sözün kendisi YAYINLANMAZ."""
    return "var" if isinstance(onay, str) and _ONAY_VAR.search(katla(onay)) else "yok"


def gun_aktor(sef, sozcukler=frozenset()):
    s = str(sef or "").strip()
    if _GUN_SEF.match(s):
        return "Recla"                                  # oturum kimliği yayına çıkmaz
    m = _GUN_ROBOT.match(s)
    if m:
        ad, _ = gun_suz(m.group(1).replace("_", " ").replace("-", " "), None, sozcukler | {katla(x) for x in m.group(1).replace("_", " ").replace("-", " ").split()})
        return "robot · " + (ad or GUN_SIFIR)
    return "belirsiz"


def gun_tur(tur):
    t = katla(str(tur or "")).strip() if False else str(tur or "").strip().lower().replace("İ", "i")
    return t if _GUN_TUR.match(t) and not gun_iz(t) else "diğer"


def _gun_satir(an, kaynak, sinif, aktor, tur, hedef="", sonuc_metni="", onay="yok", kanit=0, sn=None, sira=0):
    return {"z": an.astimezone(TR_SAAT).strftime("%H:%M"), "k": kaynak, "s": sinif, "r": aktor, "t": tur, "h": hedef, "o": sonuc_metni,
            "on": onay, "kv": 1 if kanit else 0, "sn": sn, "pr": None, "_an": an, "_sira": sira}


def defter_satirlari(gun, sozluk, sozcukler, igne=frozenset(), kok=None, say=None, ifadeler=frozenset()):
    """<gün>.jsonl ve <gün>-*.jsonl (şef başına ek defter): her satır bir hareket. Dönüş: (satırlar, defterdeki boş olmayan satır sayısı)."""
    kok = pathlib.Path(kok or DEFTER_KOK)
    say = say if say is not None else {}
    g = gun.replace("-", "")
    dosyalar = sorted(set(kok.glob(g + ".jsonl")) | set(kok.glob(g + "-*.jsonl")))
    out, n = [], 0
    gun_bas = dt.datetime.strptime(gun, "%Y-%m-%d").replace(tzinfo=TR_SAAT)
    for f in dosyalar:
        for i, l in enumerate(f.read_text(encoding="utf-8", errors="replace").splitlines()):
            if not l.strip():
                continue
            n += 1
            try:
                d = json.loads(l)
                if not isinstance(d, dict):
                    raise ValueError
                hh, mm = str(d.get("saat", "")).split(":")[:2]
                an = gun_bas.replace(hour=int(hh), minute=int(mm))
            except (ValueError, TypeError):
                say["bozuk"] = say.get("bozuk", 0) + 1
                out.append(_gun_satir(gun_bas, "defter", "—", "belirsiz", "bozuk satır", "", "", "yok", 0, sira=n))
                continue
            sinif = d.get("sinif") if re.match(r"^H(?:[1-9]|1[0-9]|2[0-6])$", str(d.get("sinif", ""))) else "—"
            h, sh = gun_suz(d.get("hedef"), sozluk, sozcukler, igne, ifadeler)
            o, so = gun_suz(d.get("sonuc"), sozluk, sozcukler, igne, ifadeler)
            for seb in (sh, so):
                if seb:
                    say.setdefault("sebep", {})[seb] = say.setdefault("sebep", {}).get(seb, 0) + 1
            out.append(_gun_satir(an, "defter", sinif, gun_aktor(d.get("sef"), sozcukler), gun_tur(d.get("tur")),
                                  h, o, onay_turu(d.get("onay")), bool(str(d.get("kanit") or "").strip()), sira=n))
    return out, n


def _ilk_son_zaman(yol):
    """Dökümün ilk ve son zaman damgası (baştan ilk 40 satır, sondan 256 KB). Okunamazsa (None, None)."""
    ilk = son = None
    try:
        with open(yol, "rb") as f:
            for _ in range(40):
                l = f.readline()
                if not l:
                    break
                m = re.search(rb'"timestamp":"([^"]+)"', l)
                if m:
                    ilk = zaman_coz(m.group(1).decode()); break
            f.seek(0, 2); boy = f.tell(); f.seek(max(0, boy - 262144))
            for l in reversed(f.read().splitlines()):
                m = re.search(rb'"timestamp":"([^"]+)"', l)
                if m:
                    son = zaman_coz(m.group(1).decode()); break
    except (OSError, ValueError):
        return None, None
    return ilk, son


def oturum_satirlari(gunler, simdi, kok=None, say=None):
    """Üst oturum dökümleri (alt ajan değil): açılış satırı ilk damganın gününde; son damga SESSIZ_DK'dan eskiyse o günde son hareket."""
    kok = pathlib.Path(kok or AJAN_KOK)
    say = say if say is not None else {}
    out = {g: [] for g in gunler}
    alt = min(gunler)
    for yol in kok.glob("*/*.jsonl"):
        try:
            if dt.datetime.fromtimestamp(yol.stat().st_mtime, TR_SAAT).strftime("%Y-%m-%d") < alt:
                continue
        except OSError:
            continue
        ilk, son = _ilk_son_zaman(yol)
        if ilk is None:
            say["okunamadi"] = say.get("okunamadi", 0) + 1
            continue
        gi = gun_of(ilk)
        if gi in out:
            out[gi].append(_gun_satir(ilk, "oturum", "H12", "oturum", "oturum açıldı", sn="acildi"))
        if son and son != ilk and (simdi - son) > dt.timedelta(minutes=SESSIZ_DK):
            gs = gun_of(son)
            if gs in out:
                out[gs].append(_gun_satir(son, "oturum", "H14", "oturum", "oturum sustu", sn="sustu"))
        say["dosya"] = say.get("dosya", 0) + 1
    return out


def hukum_satirlari(gunler, robotlar=None, say=None):
    """Robotlar/*/kayit/*/hukum.json → denetçi hükmü. Zaman: dosyadaki "zaman" · yoksa dizin damgası (saatli) · yoksa dosya zamanı."""
    robotlar = pathlib.Path(robotlar or ROBOTLAR)
    say = say if say is not None else {}
    out = {g: [] for g in gunler}
    for f in sorted(robotlar.glob("*/kayit/*/hukum.json")):
        try:
            d = json.loads(f.read_text(encoding="utf-8"))
            an = None
            if isinstance(d.get("zaman"), str):
                an = zaman_coz(d["zaman"])
            if an is None:
                dm = _damga(f.parent.name)
                an = dm[1] if dm and dm[1] else dt.datetime.fromtimestamp(f.stat().st_mtime, TR_SAAT)
        except (OSError, ValueError, TypeError, AttributeError):
            say["bozuk"] = say.get("bozuk", 0) + 1
            continue
        g = gun_of(an)
        if g not in out:
            continue
        hk = DENETCI_HUKUM.get(str(d.get("hukum", "")).lower())
        sinif = d.get("sinif") if re.match(r"^H(?:[1-9]|1[0-9]|2[0-6])$", str(d.get("sinif", ""))) else "H2"
        out[g].append(_gun_satir(an, "hukum", sinif, "denetçi", "denetçi hükmü", "", "", "yok", 1, sn=hk or "eksik"))
    return out


def prototip_satirlari(gunler, depo=DEPO, sozcukler=frozenset(), sozluk=None, say=None, ifadeler=frozenset()):
    """origin/prototip* dallarında main'de olmayan işlemeler (git log --source: her işleme ilk ulaşılan dala yazılır, bir kez)."""
    say = say if say is not None else {}
    out = {g: [] for g in gunler}
    try:
        r = subprocess.run(["git", "-C", str(depo), "log", "--source", "--remotes=origin/prototip*", "--not", "origin/main",
                            "--since=%sT00:00:00+03:00" % min(gunler), "--format=%H%x1f%cI%x1f%S"], capture_output=True, timeout=60)
    except (OSError, subprocess.TimeoutExpired):
        say["okunamadi"] = 1
        return out, set()
    gizli = set()
    for l in r.stdout.decode("utf-8", "replace").splitlines():
        p = l.split("\x1f")
        if len(p) != 3:
            continue
        h, z, ref = p
        gizli |= {h, h[:7], h[:8], re.sub(r"^(refs/remotes/)?origin/", "", ref)}
        try:
            an = zaman_coz(z)
        except ValueError:
            continue
        g = gun_of(an)
        if g not in out:
            continue
        dal = re.sub(r"^(refs/remotes/)?origin/", "", ref)
        okunur = dal.replace("prototip/", "").replace("prototip-", "").replace("/", " ").replace("-", " ").strip() or "p"
        ad, _ = gun_suz(okunur, sozluk, sozcukler | {katla(x) for x in okunur.split() if x.islower()}, frozenset(), ifadeler)
        out[g].append(_gun_satir(an, "prototip", "H6", "prototip robotu", "prototip dalına işlendi", "prototip · " + (ad or GUN_SIFIR),
                                 "", "yok", 1, sn="islendi"))
    return out, gizli


def gun_paketleri(simdi=None, gunler=None, n8n=True, sozluk=None, sozcukler=None, ajan_kok=None, robotlar=None, defter_kok=None, depo=DEPO,
                  ifadeler=None):
    """Her gün için bir paket (yeni önce). Kaynak okunamazsa o kaynak "kurulmadi"/"okunamadi" diye yazılır, sayısı 0 DEĞİL null."""
    simdi = simdi or dt.datetime.now(TR_SAAT)
    if gunler is None:
        kok = pathlib.Path(defter_kok or DEFTER_KOK)
        varolan = {f.name[:8] for f in kok.glob("2*.jsonl")}
        gunler = [(simdi - dt.timedelta(days=i)).strftime("%Y-%m-%d") for i in range(GUN_PENCERE)]
        gunler = [g for g in gunler if g.replace("-", "") in varolan or g == simdi.strftime("%Y-%m-%d")]
    sozluk = musteri_sozlugu() if sozluk is None else sozluk
    sozcukler = gun_sozcukleri() if sozcukler is None else sozcukler
    ifadeler = gun_musteri_ifadeleri() if ifadeler is None else ifadeler
    durum, gizli = {}, set()
    git_s, g_gizli = oku_git(depo=depo, simdi=simdi)
    gizli |= g_gizli
    pro, p_gizli = prototip_satirlari(gunler, depo, sozcukler, sozluk, say=durum.setdefault("prototip", {}), ifadeler=ifadeler)
    gizli |= p_gizli
    oturum = oturum_satirlari(gunler, simdi, ajan_kok, say=durum.setdefault("oturum", {}))
    hukum = hukum_satirlari(gunler, robotlar, say=durum.setdefault("hukum", {}))
    akis_s = None
    anahtar = os.environ.get("N8N_API_KEY", "").strip()
    if n8n and anahtar:
        try:
            akis_s, a_gizli = oku_n8n(anahtar, simdi=simdi.astimezone(dt.timezone.utc))
            gizli |= a_gizli
            durum["akis"] = {"durum": "okundu"}
        except (HareketDurdu, OSError, ValueError, urllib.error.URLError) as e:
            durum["akis"] = {"durum": "okunamadi", "sebep": type(e).__name__}
    else:
        durum["akis"] = {"durum": "kurulmadi", "sebep": "akış anahtarı ortamda yok" if n8n else "kapalı"}
    # İğne yalnız TANIMLAYICI: dal adı ("/" ya da "-" taşıyan) · sha · akış kimliği (rakam taşıyan). Akış adının düz sözcükleri
    # ("bildirim", "günlük") iğne değil: sıradan cümleyi maskeler; akış adı zaten sabit etikete eşlenir, satıra yazılmaz.
    igne = frozenset(katla(x) for x in gizli if isinstance(x, str) and len(x) >= 6 and re.search(r"[/\-\d]", x))
    paketler = []
    for g in gunler:
        dsay = {}
        dsat, dn = defter_satirlari(g, sozluk, sozcukler, igne, defter_kok, say=dsay, ifadeler=ifadeler)
        satirlar = list(dsat) + oturum[g] + hukum[g] + pro[g]
        for s in git_s:
            an = zaman_coz(s["zaman"])
            if gun_of(an) == g:
                satirlar.append(_gun_satir(an, "git", "H18" if s["etiket"] != ESITLEME_ETIKET else "H5",
                                           "birleştirme robotu" if s["robot"] == "birlestirme" else "insan onayı",
                                           "dal eşitlendi" if s["etiket"] == ESITLEME_ETIKET else "main'e birleşti", "", "", "yok",
                                           1, sn="basarili"))
        if akis_s is not None:
            for s in akis_s:
                an = zaman_coz(s["zaman"])
                if gun_of(an) == g:
                    satirlar.append(_gun_satir(an, "akis", "H3" if s["tur"] == SINAMA_TUR else ("H5" if s["sonuc"] == "basarili" else "H4"),
                                               "otomasyon akışı", "sınama çalışması" if s["tur"] == SINAMA_TUR else "akış çalışması",
                                               ETIKET.get(s["etiket"], ("", ""))[0], "", "yok", 0,
                                               sn="sinama" if s["tur"] == SINAMA_TUR else ("basarili" if s["sonuc"] == "basarili" else "hata")))
        satirlar.sort(key=lambda s: (s["_an"], s["k"] == "defter", s["_sira"]), reverse=True)
        kaynak = {k: sum(1 for s in satirlar if s["k"] == k) for k in GUN_KAYNAK}
        if akis_s is None:
            kaynak["akis"] = None
        paket = {"surum": 1, "gun": g, "basim": iso(simdi), "toplam": len(satirlar), "kaynak": kaynak,
                 "olcum": {"defter_satiri": dn, "defter_bozuk": dsay.get("bozuk", 0)},
                 "gizlilik": {"sebep": dsay.get("sebep", {})},
                 "kaynak_durum": {k: (durum.get(k) or {"durum": "okundu"}).get("durum", "okundu") for k in GUN_KAYNAK},
                 "satirlar": [{k: s[k] for k in GUN_ALAN} for s in satirlar]}
        gun_kapisi(paket, sozluk, igne, ifadeler)
        paketler.append(paket)
    return paketler, durum


def gun_kapisi(p, sozluk=None, igne=frozenset(), ifadeler=frozenset()):
    """KAPI: beyaz liste alanlar · biçim · ölçüm eşitliği (defter satırı = defter kaynağı; toplam = kaynakların toplamı) · iz 0."""
    def dur(neden):
        raise HareketDurdu("gün paketi (%s) kapıdan geçmedi: %s. YAZILMADI" % (p.get("gun"), neden))
    if set(p) != {"surum", "gun", "basim", "toplam", "kaynak", "olcum", "gizlilik", "kaynak_durum", "satirlar"}:
        dur("paket alanları")
    if not re.match(r"^\d{4}-\d\d-\d\d$", str(p["gun"])) or not ZAMAN_BICIM.match(str(p["basim"])):
        dur("gün ya da basım zamanı biçimi")
    if set(p["kaynak"]) != set(GUN_KAYNAK) or p["toplam"] != len(p["satirlar"]):
        dur("kaynak kümesi ya da toplam")
    if p["toplam"] != sum(v for v in p["kaynak"].values() if v is not None):
        dur("toplam kaynakların toplamına eşit değil")
    if p["kaynak"]["defter"] != p["olcum"]["defter_satiri"]:
        dur("defter satırı %s ↔ sayfadaki defter hareketi %s" % (p["olcum"]["defter_satiri"], p["kaynak"]["defter"]))
    for s in p["satirlar"]:
        if set(s) != set(GUN_ALAN):
            dur("satır alanları")
        if s["k"] not in GUN_KAYNAK or not re.match(r"^\d\d:\d\d$", s["z"]) or s["on"] not in ("var", "yok") or s["kv"] not in (0, 1):
            dur("satır biçimi")
        if not (s["s"] == "—" or re.match(r"^H(?:[1-9]|1[0-9]|2[0-6])$", s["s"])):
            dur("sınıf")
        if s["sn"] is not None and s["sn"] not in GUN_SONUC and s["sn"] not in ("eksik",):
            dur("sonuç kümesi")
        if s["pr"] is not None:
            dur("PR numarası yayında")
        for a in ("r", "t", "h", "o"):
            v = s[a]
            if v is None and a in ("h", "o"):
                continue                                # null = alan süzgeçte gizlendi (sayfada "ayrıntı gizli")
            if not isinstance(v, str) or len(v) > GUN_UST + 2:
                dur("metin alanı biçimi")
            if gun_iz(v, sozluk, ifadeler):
                dur("'%s' alanında iz" % a)
            kv = katla(v)
            if igne and any(t in igne for t in re.findall(r"[a-z0-9][a-z0-9._/-]*[a-z0-9]", kv) if len(t) >= 6):
                dur("'%s' alanında gizli iğne" % a)
    metin = json.dumps(p, ensure_ascii=False)
    if _GUN_EPOSTA.search(metin) or re.search(r"/Users/|/private/|\$/|~/", metin):
        dur("paket metninde iz")
    return True


def gun_yayin(dizin, paketler):
    """Kapıdan geçmiş paketleri yazar: <dizin>/gun/YYYYMMDD.json + <dizin>/gunler.json (dizin). Önce hepsi kapıdan, sonra yazım."""
    dizin = pathlib.Path(dizin)
    (dizin / "gun").mkdir(parents=True, exist_ok=True)
    for p in paketler:
        (dizin / "gun" / (p["gun"].replace("-", "") + ".json")).write_text(json.dumps(p, ensure_ascii=False, separators=(",", ":")) + "\n",
                                                                           encoding="utf-8")
    idx = {"surum": 1, "basim": paketler[0]["basim"] if paketler else None,
           "gunler": [{"gun": p["gun"], "toplam": p["toplam"], "kaynak": p["kaynak"], "kaynak_durum": p["kaynak_durum"]} for p in paketler]}
    (dizin / "gunler.json").write_text(json.dumps(idx, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")
    return idx


def gun_ic_iz_yeniden(dizin):
    """Yayındaki gün paketlerini (<dizin>/gun/*.json) iç iz süzgecinden yeniden geçirir: r · t · h · o kırpılır, PR numarası null olur.
    Satır sayısı, kaynak sayıları, basım zamanı ve alan adları değişmez; paket kapıdan geçmezse HİÇBİRİ yazılmaz. Dönüş: [(dosya, değişen alan)]."""
    dizin = pathlib.Path(dizin)
    yeni, rapor = {}, []
    for f in sorted((dizin / "gun").glob("*.json")):
        p = json.loads(f.read_text(encoding="utf-8"))
        once = (p["toplam"], json.dumps(p["kaynak"], sort_keys=True), len(p["satirlar"]), p["basim"])
        n = 0
        for s in p["satirlar"]:
            for a in ("r", "t", "h", "o"):
                y = gun_ic_iz_kirp(s[a])
                if isinstance(y, str) and len(y) > GUN_UST:
                    y = y[:GUN_UST].rsplit(" ", 1)[0] + " …"
                if y != s[a]:
                    s[a] = y; n += 1
            if s["pr"] is not None:
                s["pr"] = None; n += 1
        if (p["toplam"], json.dumps(p["kaynak"], sort_keys=True), len(p["satirlar"]), p["basim"]) != once:
            raise HareketDurdu("%s: sayı değişti. YAZILMADI" % f.name)
        gun_kapisi(p)
        yeni[f] = json.dumps(p, ensure_ascii=False, separators=(",", ":")) + "\n"
        rapor.append((f.name, n))
    for f, metin in yeni.items():
        f.write_text(metin, encoding="utf-8")
    return rapor


def sina_gun_ic_iz():
    """Kırmızı: oturum başlığı öneki · fiş numarası · oturum kimliği · kullanıcı saati · K kodu · PR numarası süzgeçten sonra 0;
    kapı elle sokulan izi ve PR numarasını durdurur. Yeşil: iç izsiz metin aynen kalır."""
    import copy
    kirmizi = [("LOCAL · Kayıt robotu: onarım", "Kayıt robotu: onarım"), ("WORKTREE · liste", "liste"),
               ("DENETİM · kadro", "Denetim · kadro"), ("PB v2 SONUC (fiş 20260928-2234)", "PB v2 SONUC"),
               ("fiş 20260928-1902 GEÇER", "görev GEÇER"), ("fişler 20260928-1856 ×2 GEÇER", "görevler GEÇER"), ("başsız oturum", "kendi başına koşu"), ("Recla’nın fişi mi", "Recla’nın görevi mi"), ("eylem defteri 21 satır", "iş kaydı 21 satır"), ("FİŞ · SATIŞ", "GÖREV · SATIŞ"), ("prototip dalına işlendi", "deneme dalına işlendi"), ("prototip robotu", "örnek sayfa robotu"), ("Prototip talimatları analizi", "Örnek talimatları analizi"), ("tip prototipi ölçüldü, taşma 0", "tip örneği ölçüldü, taşma 0"), ("şef 06ca9f03", "Recla"), ("şef [87765c] kararı", "Recla kararı"),
               ("Recla 1495f1d1 ölçtü", "Recla ölçtü"), ("eşik (kullanıcı 03:17)", "eşik (iş ortağı)"),
               ("kullanıcı 29 Eyl 01:14 onayı", "iş ortağı onayı"), ("oturum 72ebc5ec", "oturum"), ("yeni şefe devir", "yeni Recla'ya devir"),
               ("şefin kararı [kullanıcı sözü]", "Recla'nın kararı [iş ortağı sözü]"), ("müşteri portalı", "iş ortağı portalı"), ("robot arşivlendi (K38)", "robot arşivlendi"),
               ("K59 robotuna iletildi", "robotuna iletildi"), ("PR #114 kapı", "PR kapı"), ("#96 denetçi", "PR denetçi"),
               ("çakışma (∩ #75/#77)", "çakışma (∩ PR)"), ("açık PR 1 (#44)", "açık PR 1")]
    ok = 0
    for g, b in kirmizi:
        y = gun_ic_iz_kirp(g)
        assert y == b and not gun_ic_iz_var(y) and gun_ic_iz_var(g), ("iç iz süzgeci", g, y)
        ok += 1
    for temiz in ("tip örneği ölçüldü, taşma 0", "/prototip/asistan.css yolu", "renk #[gizli] ve #151515", "oturum açıldı", "H11 çip · 12 satır", "0K228JT kimliği", "fişek kutusu"):
        assert gun_ic_iz_kirp(temiz) == temiz and not gun_ic_iz_var(temiz), ("yeşil bozuldu", temiz)
        ok += 1
    assert gun_aktor("06ca9f03") == "Recla"
    simdi = dt.datetime(2026, 9, 28, 12, 0, tzinfo=TR_SAAT)
    satir = {"z": "10:00", "k": "defter", "s": "H2", "r": "Recla", "t": "olcum", "h": "ölçüm", "o": "", "on": "yok", "kv": 0, "sn": None, "pr": None}
    paket = {"surum": 1, "gun": "2026-09-28", "basim": iso(simdi), "toplam": 1, "kaynak": dict({k: 0 for k in GUN_KAYNAK}, defter=1),
             "olcum": {"defter_satiri": 1, "defter_bozuk": 0}, "gizlilik": {"sebep": {}}, "kaynak_durum": {k: "okundu" for k in GUN_KAYNAK},
             "satirlar": [satir]}
    assert gun_kapisi(paket)
    ok += 1
    for alan, deger in (("r", "şef 06ca9f03"), ("h", "LOCAL · iş"), ("o", "fiş 20260928-2234"), ("h", "kullanıcı 06:5x"), ("o", "K59 robotu"),
                        ("h", "PR #114"), ("pr", 114), ("h", "örnek fiş reCAPTCHA")):
        kotu = copy.deepcopy(paket); kotu["satirlar"][0][alan] = deger
        try:
            gun_kapisi(kotu); raise AssertionError("kapı kaçırdı: %s" % deger)
        except HareketDurdu:
            ok += 1
    print("sina-gun-ic-iz: %d/%d geçti (kırmızı %d · yeşil 7 · aktör · kapı yeşil · kapı kırmızı 8)" % (ok, ok, len(kirmizi)))
    return ok


def sina_gun():
    """Kırmızı: sahte defter satırlarına sır · e-posta · telefon · müşteri adı · hitaplı kişi · yaygın ad · iç yol · sha · dal · araç ·
    fiyat · eski tabir · onayda birebir söz → yayında 0; kapıya elle iz sokulunca DURUR; defter sayısı eşitsizse DURUR. Yeşil: temiz satır aynen."""
    import tempfile, copy
    sozluk = {"kirlangic": {"sirket": {"kirlangic", "nakliyat"}, "kisi": {"ayten"}}}
    kirmizi = [
        ("sir", {"hedef": "anahtar sk-ant-abc123DEF456 kasaya", "sonuc": "tamam"}),
        ("eposta", {"hedef": "rapor ali.veli@kirlangic.example adresine", "sonuc": "gitti"}),
        ("telefon", {"hedef": "müşteriyi 0532 000 00 00 ile aradı", "sonuc": "açmadı"}),
        ("musteri", {"hedef": "Kırlangıç Nakliyat teklifi", "sonuc": "hazır"}),
        ("kisi", {"hedef": "Ayten Hanım geri dönüş istedi", "sonuc": "bekliyor"}),
        ("kisi", {"hedef": "görüşme: Mehmet ile ön görüşme", "sonuc": "olumlu"}),
        ("musteri", {"hedef": "supervise portal kartı", "sonuc": "düzeldi"}),
    ]
    maske = [
        ({"hedef": "dosya /Users/x/Documents/$/Recla/tools/kur/hareket.py yazıldı", "sonuc": "sha 4b98229 itildi"}, ("/Users/", "hareket.py", "4b98229")),
        ({"hedef": "dal prototip/robots-her-hareket itildi", "sonuc": "vercel önizleme 200, github PR yok"}, ("robots-her-hareket", "vercel", "github")),
        ({"hedef": "ders kartı okundu ve lesson notu", "sonuc": "fiyat 49 $ önerildi"}, ("ders", "lesson", "$", "fiyat")),
        ({"hedef": "recla.app ölçüldü https://recla.app/robots", "sonuc": "Zorblax şirketi aradı"}, ("recla.app", "https", "Zorblax")),
    ]
    sozcukler = frozenset({"dosya", "yazildi", "sha", "itildi", "dal", "onizleme", "okundu", "ve", "notu", "karti", "olculdu",
                           "sirketi", "aradi", "tamam", "teklifi", "hazir", "portal", "karti", "duzeldi", "gorusme", "on", "ile"})
    ok = 0
    for beklenen, d in kirmizi:
        h, seb = gun_suz(d["hedef"], sozluk, sozcukler)
        assert h is None and seb == beklenen, ("kırmızı kaçtı", beklenen, seb, h)
        ok += 1
    for d, izler in maske:
        for alan in ("hedef", "sonuc"):
            h, _ = gun_suz(d[alan], sozluk, sozcukler)
            assert h is not None and not gun_iz(h, sozluk), ("maske sonrası iz", h)
            for iz in izler:
                assert iz.lower() not in h.lower(), ("maske kaçtı", iz, h)
        ok += 1
    with tempfile.TemporaryDirectory() as d:          # müşteri defteri kartı (kendi-isi/ altında da): adı ve takma adı → alan gizli
        mk = pathlib.Path(d); (mk / "kendi-isi").mkdir()
        (mk / "kendi-isi" / "zorblax.md").write_text("| Alan | Değer | Kaynak |\n|---|---|---|\n| Takma adlar | zorblax, zorblax market, zorbx.com.tr |\n",
                                                     encoding="utf-8")
        (mk / "recla.md").write_text("| Alan | Değer |\n| Takma adlar | recla.app, recla |\n", encoding="utf-8")
        (mk / "taslak").mkdir()                        # taslak/ kartı da (musteri_defteri.kart_dosyalari; 29 Eyl: önceki glob okumuyordu)
        (mk / "taslak" / "quvelta.md").write_text("| Alan | Değer |\n|---|---|\n| Takma adlar | quvelta yapı |\n", encoding="utf-8")
        ifd = gun_musteri_ifadeleri(mk)
        assert "recla" not in ifd and "zorblax market" in ifd and "quvelta yapi" in ifd, ("taslak kartı okunmadı", sorted(ifd))
        assert gun_suz("Quvelta Yapı teklifi hazır", sozluk, sozcukler, ifadeler=ifd) == (None, "musteri"), "taslak kart adı kaçtı"
        for t in ("LOCAL · Zorblax Market robotu: başlat", "zorbx sitesi ölçüldü", "ZORBLAX portalı"):
            assert gun_suz(t, sozluk, sozcukler, ifadeler=ifd) == (None, "musteri"), ("kart adı kaçtı", t)
        assert gun_suz("Recla sitesi ölçüldü", sozluk, sozcukler | {"sitesi", "recla"}, ifadeler=ifd)[0] == "Recla sitesi ölçüldü"
        ok += 1
    h, _ = gun_suz("dal prototip/isim-gocu ve tools/kur/ itildi, ders vtt:556 okundu", sozluk, sozcukler)
    assert h and "isim-gocu" not in h and "tools/kur" not in h and "ders" not in h, ("eğik çizgili iz kaçtı", h)
    h, _ = gun_suz("önizleme recla-2h7uissub ve recla-v3q3audk8 açıldı", sozluk, sozcukler)
    assert h and "2h7uissub" not in h and "v3q3audk8" not in h, ("dağıtım kimliği kaçtı", h)
    ok += 1
    # Tek sınıf kısa kimlik (29 Eyl ölçümü: yayındaki paketlerde 3 değer): maskelenir; tarih damgası geçer; kapı elle sokulanda durur.
    for t, iz in (("head 2529350 itildi", "2529350"), ("main cedacdb birleşti", "cedacdb"), ("döküm 93266895 okundu", "93266895"),
                  ("sha DEADBEEF01 değil ama CAFEBABE itildi", "CAFEBABE")):
        h, _ = gun_suz(t, sozluk, sozcukler | {"head", "main", "birlesti", "dokum", "degil", "ama"})
        assert h is not None and iz not in h and not gun_iz(h, sozluk), ("tek sınıf kimlik kaçtı", t, h)
    assert gun_iz("head 2529350", sozluk) and gun_iz("main cedacdb", sozluk) and gun_iz("döküm 93266895", sozluk)
    assert not gun_iz("gün 20260928 · 202609281910 basımı · 1506 iş · 285034 bayt", sozluk), "tarih damgası ya da sayı kimlik sanıldı"
    ok += 1
    # K59 iç unvan (kullanıcı 29 Eyl 02:43 "Müşteri sayfasından çıksın"): defter satırında geçerse maskelenir, kapı elle sokulanda durur.
    for t, iz in (("conductor eki istendi", "conductor"), ("orkestra şefi oturumu açtı", "şefi"), ("savaş lordu kipi", "lordu"),
                  ("The First Systemized altyazısı", "systemized")):
        h, _ = gun_suz(t, sozluk, sozcukler | {"eki", "istendi", "oturumu", "acti", "kipi", "altyazisi"})
        assert h is not None and iz not in h.lower() and not gun_iz(h, sozluk), ("iç unvan kaçtı", t, h)
    ok += 1
    for t in ("kullanıcı 02:0x 'sistemin isi bu: gizli söz' ve sonra", "kullanıcı: “gizli söz” dedi", "Kullanıcı 18:5x \"gizli söz"):
        h, _ = gun_suz(t, sozluk, sozcukler | {"ve", "sonra", "dedi", "kullanici"})
        assert h is not None and "gizli söz" not in h and GUN_SOZ_YER in h, ("kullanıcı sözü kaçtı", h)
    ok += 1
    assert onay_turu("kullanıcı 18:5x: 'bunu yap'") == "var" and onay_turu("iç") == "yok" and onay_turu("") == "yok"
    ok += 1
    temiz = "tip örneği sayfası ölçüldü, taşma 0"
    assert gun_suz(temiz, sozluk, frozenset({"tip", "ornegi", "sayfasi", "olculdu", "tasma"}))[0] == temiz
    ok += 1
    with tempfile.TemporaryDirectory() as d:
        kok = pathlib.Path(d)
        satirlar = [{"tarih": "2026-09-28", "saat": "10:0%d" % i, "sef": "f75f03dd", "tur": "çip", "sinif": "H11", "onay": "kullanıcı: 'evet gizli söz'",
                     "kanit": "/Users/x/y.md", **dd} for i, (_, dd) in enumerate(kirmizi)]
        (kok / "20260928.jsonl").write_text("\n".join(json.dumps(s, ensure_ascii=False) for s in satirlar) + "\n{bozuk\n", encoding="utf-8")
        out, n = defter_satirlari("2026-09-28", sozluk, sozcukler, kok=kok)
        assert n == len(kirmizi) + 1 == len(out), ("defter sayısı", n, len(out))
        metin = json.dumps(out, ensure_ascii=False, default=str)
        for iz in ("sk-ant", "ali.veli", "0532", "Kırlangıç", "Ayten", "Mehmet", "supervise", "gizli söz", "/Users/"):
            assert iz not in metin, ("defter sızıntısı", iz)
        ok += 1
        simdi = dt.datetime(2026, 9, 28, 12, 0, tzinfo=TR_SAAT)
        paket = {"surum": 1, "gun": "2026-09-28", "basim": iso(simdi), "toplam": len(out), "kaynak": {k: 0 for k in GUN_KAYNAK},
                 "olcum": {"defter_satiri": n, "defter_bozuk": 1}, "gizlilik": {"sebep": {}}, "kaynak_durum": {k: "okundu" for k in GUN_KAYNAK},
                 "satirlar": [{k: s[k] for k in GUN_ALAN} for s in out]}
        paket["kaynak"]["defter"] = len(out)
        assert gun_kapisi(paket, sozluk)
        ok += 1
        for alan, deger in (("h", "rapor ali@x.example"), ("o", "Ayten Hanım aradı"), ("r", "/Users/x"), ("t", "vercel"), ("h", "ders notu"),
                            ("h", "head 2529350"), ("o", "main cedacdb"), ("h", "döküm 93266895"), ("o", "conductor eki")):
            kotu = copy.deepcopy(paket); kotu["satirlar"][0][alan] = deger
            try:
                gun_kapisi(kotu, sozluk); raise AssertionError("kapı kaçırdı: %s" % deger)
            except HareketDurdu:
                ok += 1
        kotu = copy.deepcopy(paket); kotu["olcum"]["defter_satiri"] += 1
        try:
            gun_kapisi(kotu, sozluk); raise AssertionError("sayı kapısı kaçırdı")
        except HareketDurdu:
            ok += 1
        kotu = copy.deepcopy(paket); kotu["satirlar"][0]["onay_soz"] = "kullanıcı: evet"
        try:
            gun_kapisi(kotu, sozluk); raise AssertionError("alan kapısı kaçırdı")
        except HareketDurdu:
            ok += 1
    print("sina-gun: %d/%d geçti (kırmızı %d · maske %d · müşteri kartı · eğik çizgi · tek sınıf kimlik · iç unvan · onay · yeşil · defter sayısı+sızıntı · kapı yeşil · kapı kırmızı 11)"
          % (ok, ok, len(kirmizi), len(maske)))
    return ok


def main(argv):
    if "--sina-gun" in argv:
        return sina_gun() + sina_gun_ic_iz()
    if "--gun-ic-iz" in argv:                      # yayındaki gün paketlerini iç iz süzgecinden yeniden geçirir (kaynak okunmaz)
        for ad, n in gun_ic_iz_yeniden(pathlib.Path(argv[argv.index("--gun-ic-iz") + 1])):
            print("gün paketi %s · değişen alan %d" % (ad, n))
        return
    if "--gun-yayin" in argv:                      # gün defteri (her hareket): ajan ve sınıf taraması YOK, yalnız gün kaynakları
        dizin = pathlib.Path(argv[argv.index("--gun-yayin") + 1])
        paketler, durum = gun_paketleri(n8n="--akis-yok" not in argv)
        idx = gun_yayin(dizin, paketler)
        for p in paketler:
            print("gün %s · toplam %d · %s · defter satırı %d (bozuk %d) · gizlilik %s" % (
                p["gun"], p["toplam"], json.dumps(p["kaynak"], ensure_ascii=False), p["olcum"]["defter_satiri"],
                p["olcum"]["defter_bozuk"], json.dumps(p["gizlilik"]["sebep"], ensure_ascii=False)))
        print("kaynak durumu: %s" % json.dumps({k: v for k, v in durum.items()}, ensure_ascii=False))
        return
    if "--sina" in argv:
        return sina()
    if "--sozluk-json" in argv:
        print(json.dumps({"etiket": ETIKET, "robot": ROBOT, "tur": TUR, "sonuc": SONUC, "kaynak": KAYNAK, "kanit": KANIT,
                          "sahip": SAHIP, "musteri_sahip": MUSTERI_SAHIP, "rol": ROL, "rol_ad": ROL_AD, "ust": UST, "ust_ad": UST_AD,
                          "tus": TUS, "tus_ad": TUS_AD, "ajan_sonuc": AJAN_SONUC, "adim_tur": ADIM_TUR, "adim_ad": ADIM_AD,
                          "ek_0083": EK_0083, "ek_0088": EK_0088, "sinif": HS.SINIF, "sinif_ad": HS.SINIF_AD, "sinif_kaynak": SINIF_KAYNAK,
                          "ret": HS.RET, "alt_kod": sorted(ALT_KOD), "dis_kaynak": DIS_KAYNAK, "sv": HS.SURUM},
                         ensure_ascii=False, indent=1))
        return
    simdi = dt.datetime.now(TR_SAAT)
    # Sınıf sayacı yalnız sürüm 4 paketinde taşınır: eski sürümün JSON'u için okunmaz (sınamalar 3 kez koşar, dökümler ~30 sn).
    # Ağ isteyen sayaç kaynakları (gh): --dis-yok ya da RECLA_HAREKET_DIS=0 ile kapanır (sınamalar ağsız koşar).
    json_surum = int(argv[argv.index("--surum") + 1]) if "--surum" in argv else 1
    sinif = not ("--kuru" in argv and "--json" in argv and json_surum < 4) and not any(
        a in argv for a in ("--anlik", "--sahip-anlik", "--tam-anlik", "--ajan-yayin", "--ajan-kanit")) or "--gonder" in argv
    dis = "--dis-yok" not in argv and os.environ.get("RECLA_HAREKET_DIS", "1").strip() != "0"
    paket, notlar, _ = topla(simdi=simdi, sinif=sinif, dis=dis)
    if "--tam-anlik" in argv:
        yol = pathlib.Path(argv[argv.index("--tam-anlik") + 1])
        o = gorunur_ozet(paket["satirlar"] + paket["ajan"], simdi, None, n=500, kaynaklar=paket.get("kaynaklar"))
        anlik_yaz(o, yol)
        print("tam anlık (/robots/hareket-tam.json biçimi): %s · %d satır · ajan %d koşu, %d rol" % (
            yol.name, len(o["son"]), o["ajan"]["sayac"]["toplam"], len(o["ajan"]["sayac"]["rol"])))
    if "--ajan-yayin" in argv:
        yol = pathlib.Path(argv[argv.index("--ajan-yayin") + 1])
        o = ajan_yayin(paket["ajan"], simdi, paket.get("kaynaklar"))
        b = anlik_yaz(o, yol, gz=yol.suffix == ".gz")
        n = sum(len(k["adimlar"]) for k in o["tum_kosular"])
        print("ajan yayını: %s · %d bayt · %d koşu · %d adım · %d sayfa (sayfa başı %d) · koşu başı log sayfası en çok %d" % (
            yol.name, b, len(o["tum_kosular"]), n, max(1, -(-len(o["tum_kosular"]) // AJAN_SAYFA_N)), AJAN_SAYFA_N,
            max([-(-len(k["adimlar"]) // LOG_SAYFA_N) for k in o["tum_kosular"]] or [0])))
    if "--ajan-kanit" in argv:
        yol = pathlib.Path(argv[argv.index("--ajan-kanit") + 1])     # İÇ kayıt: oturum · ajan · üst ajan kimliği (yayına çıkmaz)
        metin = "".join(json.dumps(dict(id=s["id"], kosu=s["id"][:12], **s["_kanit"]), ensure_ascii=False) + "\n" for s in paket["ajan"])
        yol.write_text(metin, encoding="utf-8")
        print("ajan iç kanıtı: %s · %d satır (yayına çıkmaz)" % (yol.name, len(paket["ajan"])))
    if "--anlik" in argv:
        yol = pathlib.Path(argv[argv.index("--anlik") + 1])
        o = ozet(paket["satirlar"], simdi, n=500, kaynaklar=paket.get("kaynaklar"))
        anlik_yaz(o, yol)
        sy = o["sayac"]
        print("anlık: %s · %d satır · gerçek iş: son 24 saat %d · 7 gün %d · sınama ve eski sürüm (ayrı): 24 saat %d · 7 gün %d"
              " · konuşma kaydı (ayrı): 24 saat %d · 7 gün %d"
              % (yol.name, len(o["son"]), sy["s24"], sy["g7"], sy["sinama24"], sy["sinama7"], sy["konusma24"], sy["konusma7"]))
    if "--sahip-anlik" in argv:
        i = argv.index("--sahip-anlik")
        sahip, yol = argv[i + 1], pathlib.Path(argv[i + 2])
        o = sahip_ozet(paket["satirlar"] + paket["ajan"], simdi, sahip, n=30, kaynaklar=paket.get("kaynaklar"))
        anlik_yaz(o, yol)
        print("sahip anlık: %s · %s · %d satır · kaynak %s · ajan %d koşu" % (sahip, yol.name, len(o["son"]),
                                                                            json.dumps(o["sayac"]["kaynak"]), o["ajan"]["sayac"]["toplam"]))
    if "--gonder" in argv:
        surum, neden = yazici_surumu()
        satirlar = gonder_hepsi(paket, notlar, simdi, surum)
        print("gönderildi · yazıcı sürüm %d (%s) · paket %s · %s%s · %s · %s" % (
            surum, neden, json.dumps(notlar["paket"], ensure_ascii=False), konusma_notu(notlar.get("konusma")),
            "" if surum >= 2 else " · konuşma satırı GÖNDERİLMEDİ (sürüm 1 taşıyamaz)", ajan_notu(notlar.get("ajan")), " · ".join(satirlar)))
    if "--kuru" in argv:
        if "--json" in argv:
            surum = int(argv[argv.index("--surum") + 1]) if "--surum" in argv else 1
            if surum >= 3:   # --gonder'in boş defterle göndereceği paketlerin hepsi (ana + [sınıf] + ajan)
                pk, _ = ajan_paketleri(paket["ajan"], paket.get("kaynaklar"), surum=surum)
                ek = sinif_paketleri(paket) if surum >= 4 else []
                print(json.dumps({"paketler": [paket_surumu(paket, surum)] + ek + pk}, ensure_ascii=False))
            else:
                print(json.dumps(paket_surumu(paket, surum), ensure_ascii=False, indent=1))
            return
        say = {}
        for s in paket["satirlar"]:
            say[s["tur"]] = say.get(s["tur"], 0) + 1
        print("KURU (yazma yok) · %d satır · gerçek %d · sınama ve eski sürüm %d · konuşma kaydı %d · %s" % (
            len(paket["satirlar"]), sum(1 for s in paket["satirlar"] if gercek_mi(s)),
            sum(1 for s in paket["satirlar"] if s["tur"] == SINAMA_TUR),
            sum(1 for s in paket["satirlar"] if s["tur"] == KONUSMA_TUR), json.dumps(say, ensure_ascii=False)))
        print(konusma_notu(notlar.get("konusma")))
        sahip = {}
        for s in paket["satirlar"]:
            sahip[s["sahip"]] = sahip.get(s["sahip"], 0) + 1
        print("sahip: %s" % json.dumps(sahip, ensure_ascii=False))
        aj = paket["ajan"]
        print(ajan_notu(notlar.get("ajan")))
        if aj:
            print("ajan rol (%d rol, %d koşu): %s" % (len(dagilim(aj, "robot")), len(aj), json.dumps(dagilim(aj, "robot"), ensure_ascii=False)))
            for alan in ("sonuc", "tus", "ust", "sahip"):
                print("ajan %s: %s" % (alan, json.dumps(dagilim(aj, alan), ensure_ascii=False)))
            jt = [s["jeton"] for s in aj if s["jeton"] is not None]
            print("ajan jeton: ölçülen %d koşu · ölçülemeyen %d · son çağrı toplamı medyan %s" % (
                len(jt), len(aj) - len(jt), sorted(jt)[len(jt) // 2] if jt else "-"))
        print(sinif_notu(notlar))
        print("kaynaklar: %s" % json.dumps({k: v for k, v in notlar.items() if k not in ("ajan", "sinif", "oturum")}, ensure_ascii=False))
        for s in paket["satirlar"][:12]:
            print("  %s  %-13s %-15s %-10s %-5s %s" % (s["zaman"][:16], s["robot"], s["tur"], s["sonuc"], s["pr"] or "", ETIKET[s["etiket"]][0]))
    if not any(a in argv for a in ("--anlik", "--gonder", "--kuru", "--sahip-anlik", "--tam-anlik", "--ajan-yayin", "--ajan-kanit")):
        print(__doc__)


if __name__ == "__main__":
    main(sys.argv[1:])
