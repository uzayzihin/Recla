# -*- coding: utf-8 -*-
"""Cevap sayfalarının METNİ (Cevap robotu · GEO Robotu'nun asistan robotu · 25 Eyl 2026). Üretici: kur_cevap.py.

Kural (şefin fişi, kullanıcı "Authenticity is True Power"; XJUqWH34:15 "I don't recommend any of you pretend that something
is implemented when it isn't."): sayfa yalnız gerçekte olanı anlatır. Buradaki her cümle üç kaynaktan birine dayanır:
  1. B("…"): sitenin KENDİ cümlesi, birebir. Üretici index.html · robots.html · llms.txt · robots/hareket'in metninde arar,
     bulamazsa sayfa BASILMAZ (fiyat cümleleri dâhil: yeni fiyat yazılmaz).
  2. {anahtar}: Recla'nın ölçüm dosyasından okunan sayı (kur_cevap.olcumler(); elle sayı yok).
  3. Kaynak izi (çip): cevap-dayanak.json'da ham ders dosyası + birebir alıntı. test/cevap-sayfalari.test.mjs ham dosyada arar.
Sayı kapısı: görünen metindeki her rakam ya B() cümlesinde, ya ölçümden, ya aşağıdaki SAYI_KAYNAK listesinde (kaynağıyla).
Yazım: genel sayfa "sen" der (ipucu.py 6. kural). Em dash yok. Eski tabir ("d-e-r-s", "lesson") yok: terim kapısı.
İşaretleme: [metin](/yol) bağlantıdır; başka biçim yok.
"""

# --- Site cümleleri (birebir; kur_cevap.site_kapisi doğrular) -----------------------------------------------------------
BIREBIR = []
def B(s):
    BIREBIR.append(s)
    return s

# Fiyat ve teklif (index.html sözlüğü, TR k206 · k209 · k210 · k207 · k208 · k166 · k134 · k220 · k214 · k193 · k124 · k222 · k87)
FIYAT_TR = B("Teşhis sıfır. İlk proje ücretsiz, yalnız ilk vaka için. Sonraki işin fiyatı kapsam yazıldıktan ve kazancın ölçüldükten sonra görüşmede verilir; iki ya da üç seçenek olur, hepsi yazılı.")
FIYAT_EN = B("Diagnosis: zero. The first project is free, only for the first case study. The price of any later work is given in a conversation, after the scope is written and your gain is measured; there are two or three options, all in writing.")
KAPSAM_TR = B("Kapsamı görmeden fiyat anlamlı değil; o yüzden fiyat kapsamdan sonra verilir.")
KAPSAM_EN = B("A price means nothing without scope; that's why the price comes after the scope.")
SAAT_TR = B("Saatlik ücret yok. Ödediğin şey geçirilen zaman değil, ölçülen sonuç.")
SAAT_EN = B("No hourly rates. What you pay for is the measured result, not the time spent.")
REKLAM_TR = "Reklam bütçesi Recla'nın ücretine dâhil değildir; onu doğrudan sen ödersin."
REKLAM_EN = B("The ad budget isn't part of Recla's fee; you pay it directly.")
DOLAR_TR = B("Fiyat dolarla yazılır, ödemeyi Türk lirasıyla yaparsın; çevrim fatura günündeki kurdan olur.")
DOLAR_EN = B("Prices are written in dollars; you pay in Turkish lira, converted at the rate on the invoice date.")
VAKA_ILK_TR = "İlk vaka çalışması ücretsizdir; karşılığı vaka izni, ölçülmüş öncesi ve sonrası ve teyit cümlesi."
VAKA_ILK_EN = "The first case study is free; in return you give permission to use the case, the measured before and after, and a testimonial."
ILK_SEN_TR = "İlk vaka sen olabilirsin; bu yüzden ilk proje ücretsiz: yalnız ilk vaka için."
ILK_SEN_EN = "The first case study could be yours; so the first project is free: first case study only."
# KIME: sitenin cümlesi "…kliniği, esnafı ve avukatı için kurulur." Şefin fişi 98-SITE-METNI-FISI m.2 (26 Eyl): avukat örneği ÇIKAR
# (Avukatlık Kanunu m.55 + TBB Reklam Yasağı Yönetmeliği; ders Türk hukukunu kapsamıyor, ihtiyatlı yol). İlk cümle avukatsız
# yazılır (sitenin cümlesinin alt kümesi, yeni kitle eklenmez); ikinci cümle sitede birebir kalır. kur_cevap.BASILMAZ kapısı.
KIME_TR = "Yerel hizmet işi, klinik ve esnaf için kurulur. Ama zaten işini yapan ve yorumu olan bir işletme gerekir; görünürlük, olmayan bir işi var etmez."
KIME_EN = "It's built for local service businesses, clinics and tradespeople. But it needs a business that already does the work and has reviews; visibility can't create a business that isn't there."
TASLAK_TR = B("Teşhisi ve taslağı robot yapar. Son metni sen onaylarsın.")
TASLAK_EN = B("The robot does the diagnosis and the draft. You approve the final copy.")
GORUNURLUK_TR = B("Yapay zekâ aramalarında görünürlük. Recla bunu kendi sitesinde kurdu; müşteri kurulumunu yapan robot henüz hazır değil.")
GORUNURLUK_EN = B("Visibility in AI search. Recla built this on its own site; the robot that installs it for customers isn't ready yet.")
# Görünürlük satırı ana sayfada bir iş listesinin öğesi (k193): ilk parçası yüklemsiz etiket. Akan metne yapıştırılınca cümle olmuyordu
# (öz-denetim 171725, "AI üretimi gibi mi" (c)); paragrafta alıntı olarak, kaynağıyla basılır. Liste öğesinde (L) olduğu gibi kalır.
LISTE_TR, LISTE_EN = 'Recla\'nın iş listesinde bu satır şöyle: "%s"', 'In Recla\'s list of work, the line reads: "%s"'
GORUSME_TR = B("Görüşmeyi insan yapar; robot önce hazırlar, bitince yedi blokta puanlar.")
GORUSME_EN = B("A person makes the call; the robot prepares it first and, when it ends, scores it in seven blocks.")
CTA_TR = B("On beş dakikalık müşteri kaçağı teşhisini al")
CTA_EN = B("Get the fifteen-minute customer-leak diagnosis")
# Eski alt satır: yalnız basılı sayfada aranır ve DUGME["abonelik"] alt satırına çevrilir (kur_cevap --ikiz-en); yeni basımda yok.
CTA_ALT_TR = "Ad, telefon, işletme adı. Ücretsiz, bir kez, yükümlülük yok."
CTA_ALT_EN = "Name, phone, business name. Free, once, no obligation."
# Sayfaya özel düğme (99-URETICI-FISI m.4): görünürlük sayfalarında "müşteri kaçağı" düğmesi konu dışı. Ad /robots'taki kurulu sistemin
# adı (robots.html k164, birebir); hedef aynı form (/#teshis-formu), alt satır formun alanları (CTA_ALT'ın ilk cümlesi, birebir).
# Ücretsiz iş yok: ücretsiz olan yalnız teşhis görüşmesidir. Fiyat cümlesi ana sayfanın "Ne kadar tutar?" cevabı (birebir).
TESHIS_FIYAT_TR = B("Teşhis ücretsiz. Aylık abonelik ayda 5.000 $. Başlangıç'ın fiyatı kapsam yazıldıktan sonra görüşmede verilir.")
TESHIS_FIYAT_EN = B("The diagnosis is free. The monthly subscription is $5,000 a month. The Starter's price is given in the call, after the scope is written.")
UCRETSIZ_YOK_TR = "Ücretsiz iş de yok: yalnız teşhis görüşmesi ücretsiz."
UCRETSIZ_YOK_EN = "There is no free work either: only the diagnosis call is free."
DUGME = {
    "geo": (B("Yapay zekâ görünürlüğü teşhisi") + "ni iste", "Request the " + B("AI visibility diagnosis"),
            B("Ad, telefon, işletme adı."), B("Name, phone, business name.")),
    # alt satır: formun alanları + fiyat cümlesi ("Ücretsiz, bir kez" yerine); EN düğmede "customer" yok
    "abonelik": (CTA_TR, "Get the fifteen-minute buyer-leak diagnosis",
                 B("Ad, telefon, işletme adı.") + " " + TESHIS_FIYAT_TR, B("Name, phone, business name.") + " " + TESHIS_FIYAT_EN),
}
RAPOR_TR = B("Her hafta üç satır rapor gelir: ne yapıldı, ne öğrenildi, sıradaki ne.")
RAPOR_EN = B("Every week, a three-line report: what was done, what was learned, what's next.")
# robots.html sözlüğü (SISTEMLER satırları; #73 bu satırlara dokunmuyor, 25 Eyl ölçüldü)
LEAD_TR = B("Nişini ve şehrini söylersin, karşılığında doğrulanmış adresleriyle bir karar verici listesi gelir. Gönderme işi başka sistemde.")
LEAD_EN = B("You name a niche and a city, and back comes a list of decision makers with verified addresses. Sending is a different system’s job.")
TEKLIF_TR = B("İşletmenin kendi sayıları tek bir teklif belgesine dönüşür. Ne aldığın ve fiyatın nereden çıktığı aynı sayfada durur.")
TEKLIF_EN = B("The business’s own numbers turn into a single offer document. What you get and where your price came from sit on the same page.")
HAZIRLIK_TR = B("Robot görüşmeden önce soruları, rakamı ve itiraz karşılıklarını hazırlar. Görüşme bitince ne olduğunu ve neden olduğunu karneden okursun.")
HAZIRLIK_EN = B("Before the call, the robot prepares the questions, the numbers and the answers to objections. When it ends, a scorecard tells you what happened and why.")
DENETCI_TR = B("İşi yapan robotun onayına kalmazsın. Ayrı bir denetçi çıkan işi sana verilen sözle karşılaştırır ve hükmünü yazar. Kusuru bulan robot onu düzeltmez.")
DENETCI_EN = "You are not left with the builder’s own sign-off. A separate auditor compares the result against the promise made to you and writes a verdict. The robot that finds a defect does not fix it."
VAKA_DOSYA_TR = B("Her iş bitince önce, süreç ve sonra tablosu robotların kayıtlarından çıkar. Sonuç ölçülmediyse sonra bölümü boş kalır; yazılı ya da kayıtlı sözlü onayın yoksa adın basılmaz.")
VAKA_DOSYA_EN = B("When a job ends, a before, process and after table comes out of the robots’ own records. If the result hasn’t been measured, the after section stays empty; without your written or recorded verbal consent your name isn’t printed.")
SESLI_TR = "Recla'nın sesli asistanının dosyası kurulu: Türkçe konuşur, ilk cümlede yapay zekâ olduğunu ve görüşmenin kaydedildiğini söyler. Telefonla arama ve sitedeki konuşma düğmesi henüz açık değil."
SESLI_EN = "Recla's voice assistant is installed as a file: it speaks Turkish and says in its first sentence that it is an AI and that the call is recorded. Phone calling and the talk button on the site are not open yet."
TESHIS_GEO_TR = B("İşletmenin yapay zekâ aramalarında anılıp anılmadığını ölçer, sitesinin hazırlığını yazılı eşiklere göre denetler ve teşhisle planı çıkarır.")
TESHIS_GEO_EN = B("It measures whether the business is mentioned in AI search, checks the site’s readiness against written thresholds, and produces a diagnosis and a plan.")
VEKIL_TR = "Dolaylı kanıt (vekil kanıt) kabul edilir; yalan hiçbir koşulda edilmez."
VEKIL_EN = "Indirect evidence (a proxy) is acceptable; a lie is not."
# llms.txt (yalnız TR; EN'si bu dosyanın çevirisi, B() değil)
SIFIR_TR = B("Müşteri sonucu henüz sıfır; sitedeki robot kayıtları vekil kanıttır.")
DEFTER_TR = B("Geçmeyen ve hata veren de listede; müşteri adı ve dosya yolu basılmaz.")
# robots/hareket (TR)
DEFTER_TUR_TR = B("bir denetçi hükmü, bir robot görevi, bir birleşme, bir yayın kontrolü ya da bir akış çalışması birer harekettir")

# --- Rakamın kaynağı (sayı kapısı; ölçümden gelmeyen her rakam burada, kaynağıyla) -----------------------------------------
SAYI_KAYNAK = {
    "12": "hedef soru sayısı: Bilinc/recla/kararlar-24eyl/GEO-SORGU-VE-HAREKET-VERISI.md §1a (12 sorgu) · 24 Eyl sorgular.txt",
    "11": "marka adı geçmeyen soru sayısı: 12 sorgudan S11 marka sorusu (ozet.md 'Marka dışı 11 sorguda')",
    "2026": "yıl: 12. hedef sorunun kendi metni ('in 2026') ve sayfa tarihleri",
    "2021": "PCS Yazılım kuruluş yılı: Bilinc/recla/OLGULAR.md (kur_ortak.KASE['kurulus'])",
    "8": "22 Eyl koşusunun soru sayısı (olcum.md) · 22 Eyl'de JSON-LD eklenen sayfa sayısı (PR #28 başlığı: '8 sayfaya JSON-LD')",
    "41": "PR #41 'kapılar: llms.txt, sitemap, /app noindex, /satin-al geçici yönlendirme' (gh: MERGED 2026-09-23T03:14Z)",
    "404": "/llms.txt HTTP 404: 20260922-2349-geo-recla/duzeltme-listesi.md D1 'Bugün (ölçüm)'",
    "200": "/llms.txt HTTP 200 (24 Eyl): GEO-SORGU-VE-HAREKET-VERISI.md §3 adım 2",
    "47": "Otorite hazırlığı: kayit/20260923-1439-g9-varlik-recla/varlik.md 'Vurulacak kaynak 47 alan'",
    "23": "Otorite hazırlığı: durum.json 'taslak hazır' 23 · tarih 23 Eylül",
    "0": "sıfır: müşteri sonucu (site) · gönderilen taslak (durum.json kanıt 0) · ölçüm sonuçları",
    "10": "ana sayfa soru-cevap: 8'den 10'a (D5)",
    "22": "ölçüm tarihi 22 Eylül (olcum.md başlığı)",
    "24": "ölçüm tarihi 24 Eylül (ozet.md başlığı)",
    "25": "sayfa basım günü 25 Eylül (sayfa_tarihi)",
    "27": "Teknik değişikliğin (#74) birleştiği gün: git 1f6213c 'Merge pull request #74', 27 Eyl 2026 04:32Z (iddia_esle DEGISIKLIK)",
    "30": "tgbi10vb ham: 'those will now work with up to 30 keywords' (kaynağın kendi sayısı)",
    "7": "tgbi10vb ham: klasik aramada 'about seven keywords' (kaynağın kendi sayısı; metinde 'yedi' yazılır)",
    "32": "G15 tarama ölçümü (23 Eyl): 32 yapay zekâ tarayıcı adı · SKILL.md 'recla.app ... tarayıcı erişimi GEÇER (32 ad × 14 adres)'",
    "14": "G15 tarama ölçümü (23 Eyl): 14 adres",
}

# --- Yardımcılar -------------------------------------------------------------------------------------------------------
def P(tr, en, *iz):
    return {"tur": "p", "tr": tr, "en": en, "iz": list(iz)}
def L(*maddeler):
    return {"tur": "liste", "maddeler": list(maddeler)}
def A(*adimlar):
    """adimlar: (baslik_tr, baslik_en, metin_tr, metin_en, iz…)"""
    return {"tur": "adim", "adimlar": [{"b": (a[0], a[1]), "tr": a[2], "en": a[3], "iz": list(a[4:])} for a in adimlar]}
def S(q_tr, q_en, a_tr, a_en, *iz):
    return {"q": (q_tr, q_en), "tr": a_tr, "en": a_en, "iz": list(iz)}
def BOL(h_tr, h_en, *bloklar):
    return {"h": (h_tr, h_en), "bloklar": list(bloklar)}

EKSEN = {
    "musteri": ("Yapay zekâ ile müşteri bulma", "Finding clients with AI"),
    "otomasyon": ("Yapay zekâ otomasyonu ve pazarlama", "AI automation and marketing"),
    "gorunurluk": ("Yapay zekâ görünürlüğü", "AI visibility"),
}
ASAMA = {
    "farkindalik": ("farkındalık", "awareness"),
    "degerlendirme": ("değerlendirme", "consideration"),
    "karar": ("karar", "decision"),
}

# Kanıt adresleri (hepsi site haritasında ya da sitenin kendi dosyası)
KANIT_LISTESI = L(
    P("[Robotların hareket defteri](/robots/hareket): saat, robot, işin türü, sonuç. " + DEFTER_TR,
      "[The robots' movement log](/robots/hareket): time, robot, type of job, result. Failed and erroring items are listed too; client names and file paths are never printed.",
      "a0GjG6td"),
    P("[Denetçinin kaydı](/robots/organizasyon/log): ayrı denetçinin hükümleri, geçmeyenler dâhil.",
      "[The auditor's log](/robots/organizasyon/log): the separate auditor's verdicts, failed ones included.",
      "ormd8kWA"),
    P("[Recla'nın kadrosu](/robots): hizmet satırlarının her biri ya kurulu ya inşa ediliyor der ve kaynak izini taşır.",
      "[Recla's crew page](/robots): every service row says either installed or being built, and carries its Source Trail.",
      "XJUqWH34"),
    P("[Sitenin yapım kaydı](/robots/site/log) ve [kurulum robotunun kaydı](/robots/kurulum/log): koşuların tamamı, en yenisi üstte.",
      "[The site's build log](/robots/site/log) and [the setup robot's log](/robots/kurulum/log): every run, newest first.",
      "SJ9l98kf"),
    P("[Recla önce Recla için](/vaka/recla-geo): Recla'nın yapay zekâ cevaplarındaki görünürlüğünün ölçümleri ve yöntemi.",
      "[Recla first, for Recla](/vaka/recla-geo): the measurements of Recla's own visibility in AI answers, and the method.",
      "tgbi10vb"),
)

# Varlık tanımı (koordinatör, 25 Eyl: "Her cevap sayfasında ve /vaka/recla-geo'da varlık açıkça tanımlansın: 'Recla (recla.app),
# PCS Yazılımın yapay zekâ ürünü'. Ad ve alan adı her yerde tutarlı yazılsın."). Ölçüm: marka sorusunda motorlar adı Reclaim.ai ve
# Rekla.ai ile karıştırdı (vaka "ad karışıklığı" tablosu). Ad hep "Recla", alan adı hep küçük harfle "recla.app".
# Yapım izi (magician satır 10, şef 27 Eyl): her cevap sayfasında /robots bağlantısı, K51 dili ("inşa ediyor"; robot sayısı yok).
YAZAN = ("Yazan: Recla'nın cevap robotu, bir yapay zekâ. Yayımlayan: Recla (recla.app), PCS Yazılımın yapay zekâ ürünü; Recla'yı [Recla'nın robotları](/robots) inşa ediyor.",
         "Written by Recla's answer robot, an AI. Published by Recla (recla.app), an AI product of PCS Yazılım; [Recla's robots](/robots) are building Recla.")
ETKI = ("Bu sayfanın yapay zekâ cevaplarına etkisi henüz ölçülmedi; yeniden ölçüm yöntemi [Recla'nın kendi vakasında](/vaka/recla-geo).",
        "This page's effect on AI answers has not been measured yet; the re-measurement method is in [Recla's own case](/vaka/recla-geo).")

# ====================================================================================================================
# 12 CEVAP SAYFASI (sıra = hedef soru numarası; metin = GEO-SORGU-VE-HAREKET-VERISI.md §1a, birebir)
# ====================================================================================================================
SAYFALAR = [

# --- 1 · TR · farkındalık · otomasyon -------------------------------------------------------------------------------
dict(no=1, dil="tr", eksen="otomasyon", asama="farkindalik",
  sorgu="stratejik satış nedir, yapay zekâ ile nasıl yapılır",
  slug="stratejik-satis-nedir-yapay-zeka-ile-nasil-yapilir",
  soru=("Stratejik satış nedir, yapay zekâ ile nasıl yapılır?", "What is strategic selling, and how is it done with AI?"),
  baslik="Stratejik satış nedir, yapay zekâ ile nasıl yapılır? · Recla",
  aciklama="Stratejik satış satışı sıraya koyar: teşhis, kısa teklif, karar görüşmesi, en son ulaşma. Yapay zekâ hazırlar, görüşmeyi insan yapar, mesajı sen onaylarsın.",
  kisa=P("Stratejik satış, rastgele teklif göndermek yerine satışı bir sıraya koymaktır: önce müşterinin derdi teşhis edilir, sonra tek ve kısa bir teklif kurulur, karar görüşmesi yapılır, ulaşma bu görüşmeyi kazanmak için yapılır. Yapay zekâ bu sıranın hazırlık işini üstlenir: işletmeyi araştırır, karar vericiyi bulur, görüşme sorularını ve mesaj taslağını hazırlar. Görüşmeyi insan yapar; dışarı giden mesajı sen onaylarsın.",
         "Strategic selling means putting the sale in order instead of sending offers at random: first the customer's problem is diagnosed, then one short offer is built, a decision call is held, and outreach exists to win that call. AI takes over the preparation work in that order: it researches the business, finds the decision maker, and drafts the call questions and the message. A person runs the call; you approve any message that goes out.",
         "y7Od6Ha0", "qSMgFypg"),
  govde=[
    BOL("Dört adımlık sıra", "The order, in four steps",
      A(("Teşhis", "Diagnosis",
         "Önerme hakkını teşhis kazandırır: teşhis etmediysen tahmin ediyorsun. Recla'da ilk adım on beş dakikalık müşteri kaçağı teşhisidir.",
         "Diagnosis earns the right to propose: if you haven't diagnosed, you're guessing. At Recla the first step is the fifteen-minute customer-leak diagnosis.",
         "y7Od6Ha0"),
        ("Kısa teklif", "A short offer",
         "Uzun teklif sonradan kazanılır; kapıyı kısa teklif açar. Tek dert, tek teklif.",
         "Long offers are earned; the short offer is what gets you in the door. One problem, one offer.",
         "X6bW5BcZ"),
        ("Karar görüşmesi", "The decision call",
         "Teklif belgesi satış kapatmaz, karar kapatır. Görüşme kararın üzerine kurulur.",
         "Proposals don't close deals; decisions do. The call is built around the decision.",
         "yyEb2XrU"),
        ("Ulaşma", "Outreach",
         "Her ulaşmanın tek amacı karar verici ile bir görüşme kazanmaktır.",
         "All outreach exists to earn a conversation with the decision maker.",
         "qSMgFypg"))),
    BOL("Yapay zekâ bu sırada neyi yapar, neyi yapmaz", "What AI does in this order, and what it doesn't",
      P("Recla'da kurulu olan üç parça bu sıranın hazırlık işini yapar:",
        "Three installed parts at Recla do the preparation work in this order:"),
      L(P("Karar verici listesi: " + LEAD_TR, "Decision-maker list: " + LEAD_EN, "XWobK9US"),
        P("Teklif: " + TEKLIF_TR, "Offer: " + TEKLIF_EN, "X6bW5BcZ"),
        P("Karar görüşmesi: " + HAZIRLIK_TR, "Decision call: " + HAZIRLIK_EN, "yyEb2XrU")),
      P(GORUSME_TR + " Hassas ve geri dönüşü olmayan işte karar insanda kalır.",
        GORUSME_EN + " For sensitive and irreversible actions, the decision stays with a person.",
        "a0GjG6td")),
  ],
  sss=[
    S("Stratejik satış ile stratejik pazarlama aynı şey mi?", "Is strategic selling the same as strategic marketing?",
      "Tam olarak aynı değil. Bu sayfada stratejik satış, satışın teşhisten ulaşmaya kadar belli bir sırayla yapılması demek; yani pazarlamanın değil, satış sürecinin sırası. Recla'nın dayandığı kaynak kayıtlarında \"stratejik satış\" ayrı bir terim olarak geçmiyor.",
      "Not exactly. On this page strategic selling means doing the sale in a fixed order, from diagnosis to outreach; the order of the sales process, not of marketing. The source records Recla works from do not use \"strategic selling\" as a separate term."),
    S("Yapay zekâ satışı tek başına yapabilir mi?", "Can AI do the selling on its own?",
      "Recla'da yapmaz: hazırlığı, teşhisi ve taslağı robot yapar; görüşmeyi insan yapar; dışarı giden son metni sen onaylarsın.",
      "Not at Recla: the robot does the preparation, the diagnosis and the draft; a person runs the call; you approve the final text before anything goes out.",
      "a0GjG6td"),
    S("İlk adım ne?", "What is the first step?",
      "Teşhis. Recla'da on beş dakikalık müşteri kaçağı teşhisi ücretsizdir; tek görüşme, bir kez, sonrasında yükümlülük yok.",
      "Diagnosis. At Recla the fifteen-minute customer-leak diagnosis is free: one call, once, no obligation afterwards.",
      "y7Od6Ha0"),
    S("Ne kadar tutar?", "How much does it cost?", FIYAT_TR + " " + KAPSAM_TR, FIYAT_EN + " " + KAPSAM_EN, "y4NFj4Nv"),
    S("Recla'nın bu işte sonucu var mı?", "Does Recla have results in this?",
      SIFIR_TR + " Vekil kanıt burada şu demek: sistemin bir müşteride değil Recla'nın kendi işinde çalıştığının kaydı; kayıtlar [robotların hareket defterinde](/robots/hareket) açık.",
      "Client results are still zero; the robot records on the site are proxy evidence. Proxy evidence here means a record of the systems working on Recla's own business, not at a client; the records are open in [the robots' movement log](/robots/hareket).",
      "XJUqWH34"),
  ],
  ilgili=[8, 5, 4]),

# --- 2 · TR · farkındalık · görünürlük ------------------------------------------------------------------------------
dict(no=2, dil="tr", eksen="gorunurluk", asama="farkindalik", dugme="geo",
  sorgu="ChatGPT'de işletmem çıkmıyor, yapay zekâda üste çıkmak için ne yapmalıyım",
  slug="chatgpt-isletmem-cikmiyor-yapay-zekada-uste-cikmak-icin-ne-yapmaliyim",
  soru=("ChatGPT'de işletmem çıkmıyor, yapay zekâda üste çıkmak için ne yapmalıyım?", "My business doesn't show up in ChatGPT. What should I do to come out on top in AI answers?"),
  baslik="ChatGPT'de işletmem çıkmıyor, ne yapmalıyım? · Recla",
  aciklama="Önce ölç: alıcının soracağı soruları yaz, anılıp anılmadığına bak. Sonra her soruya cevap sayfası, soru-cevap bölümü ve JSON-LD. Tarih yok, yeniden ölçüm var.",
  kisa=P("Önce ölç: müşterinin ChatGPT'ye soracağı soruları onun cümleleriyle yaz ve işletmenin cevapta anılıp anılmadığına bak. Sonra her soruya, ilk paragrafı soruyu doğrudan cevaplayan bir sayfa kur; sayfaya soru-cevap bölümü ve makine okur etiket (JSON-LD) ekle, sitenin yapay zekâ tarayıcılarına açık olduğunu doğrula. Başka sitelerde adının geçmesi de sayılır. Sonra aynı soruları aynı yöntemle yeniden sor. Kimse sana kesin tarih veremez.",
         "Measure first: write down the questions your customers would ask ChatGPT, in their own words, and check whether your business is named in the answers. Then build a page for each question whose first paragraph answers it directly; add a question-and-answer section and machine-readable tags (JSON-LD), and confirm the site is open to AI crawlers. Being mentioned on other sites counts too. Then ask the same questions again with the same method. Nobody can give you a firm date.",
         "biCkn4qo", "tgbi10vb"),
  govde=[
    BOL("Beş adım", "Five steps",
      A(("Soruları bul", "Find the questions",
         "Yapay zekâya kısa sözcük değil, tam soru sorulur; klasik arama birkaç sözcükle, yapay zekâ araması otuz sözcüğe kadar cümleyle çalışır. Soruları kendin de dene.",
         "People ask AI full questions, not keywords; classic search works with a few words, AI search with sentences of up to thirty words. Test the questions yourself too.",
         "tgbi10vb", "biCkn4qo"),
        ("Her soruya bir sayfa", "One page per question",
         "Her soru kendi sayfasını alır ve ilk paragraf cevabı verir; cevap kısa, açık ve yoğun olur ki motor bir parçasını alıntılayabilsin.",
         "Each question gets its own page and the first paragraph gives the answer, kept concise, clear and dense so an engine can quote a piece of it.",
         "nbjnnQSi", "biCkn4qo"),
        ("Soru-cevap ve etiket", "Q&A and tags",
         "Sayfaya soru-cevap bölümü ekle; her sayfaya kurum etiketi, cevap sayfasına soru-cevap etiketi (FAQPage) ve tarih koy.",
         "Add a question-and-answer section; put an organization tag on every page, a FAQPage tag on the answer page, and a date.",
         "biCkn4qo", "TBhS34km"),
        ("Taze tut, başka yerde anıl", "Keep it fresh, get mentioned elsewhere",
         "Motorlar taze içeriği sever; başkalarının seni anması da güçlü bir işarettir.",
         "Engines like fresh content; other people citing you is a strong signal too.",
         "biCkn4qo"),
        ("Aynı yöntemle yeniden ölç", "Measure again the same way",
         "Aynı sorular, aynı motorlar, aynı sayım. Sonucu ölç, tarih vaat etme.",
         "Same questions, same engines, same count. Measure the result; don't promise a date.",
         "biCkn4qo"))),
    BOL("Recla bunu önce kendi sitesinde yapıyor", "Recla is doing this on its own site first",
      P("Marka adı geçmeyen {o3_marka_disi_n} soruda Recla hiçbir motorda anılmadı: 24 Eylül'de Claude {o3_md_claude}, ChatGPT {o3_md_chatgpt}, Perplexity {o3_md_perplexity}; 25 Eylül'de Gemini {o4_md_gemini}, Google'ın yapay zekâ modu {o4_md_aimode}, özeti {o4_md_aio}. Bu sayfa, o soruların cevap sayfalarından biri. Taban, yapılan iş ve yöntem [Recla önce Recla için](/vaka/recla-geo) sayfasında.",
        "Recla was not named by any engine in the {o3_marka_disi_n} questions that do not contain its name: on 24 September Claude {o3_md_claude}, ChatGPT {o3_md_chatgpt}, Perplexity {o3_md_perplexity}; on 25 September Gemini {o4_md_gemini}, Google's AI Mode {o4_md_aimode}, AI Overviews {o4_md_aio}. This page is one of the answer pages for those questions. The baseline, the work done and the method are on [Recla first, for Recla](/vaka/recla-geo).",
        "XJUqWH34")),
    BOL("Recla bunu senin sitende yapabilir mi?", "Can Recla do this on your site?",
      P(LISTE_TR % GORUNURLUK_TR, LISTE_EN % GORUNURLUK_EN, "biCkn4qo", "tgbi10vb"),
      P("Teşhis tarafı kurulu: " + TESHIS_GEO_TR + " İlk teşhisin adı çıkarılmış vakası [burada](/vaka/danismanlik-gorunurluk).",
        "The diagnosis side is installed: " + TESHIS_GEO_EN + " The first diagnosis is published as [an anonymised case](/vaka/danismanlik-gorunurluk).",
        "hdeDjMxG")),
  ],
  sss=[
    S("Yapay zekâda \"üste çıkmak\" mümkün mü?", "Is it possible to \"rank first\" in AI answers?",
      "Motorlar sayfalarca liste vermez; çoğu zaman birkaç seçenek sayar. Bu yüzden amaç sıra değil, cevapta anılmak.",
      "Engines don't return pages of results; most of the time they name a few options. So the goal is not a rank, it's being named in the answer.",
      "biCkn4qo"),
    S("ChatGPT sitemi okuyabiliyor mu?", "Can ChatGPT read my site?",
      "Tarayıcının siteye girip giremeyeceğini robots.txt'teki kurallar söyler; önce onu ölç. Recla kendi sitesinde ölçtü: 23 Eylül'de robots.txt'te yapay zekâ tarayıcılarına özel bir engel yoktu.",
      "Whether a crawler may enter the site is set by the rules in robots.txt; measure that first. Recla measured its own site: on 23 September its robots.txt had no rule blocking AI crawlers by name.",
      "tgbi10vb"),
    S("llms.txt işe yarar mı?", "Does llms.txt help?",
      "llms.txt, büyük dil modellerinin siteyi tek dosyadan okuması için yazılan düz metin özet. Recla'nınki [/llms.txt](/llms.txt) adresinde. Tek başına anılma getirdiği ölçülmedi.",
      "llms.txt is a plain-text summary that lets AI agents read a site from one file. Recla's is at [/llms.txt](/llms.txt). Whether it brings mentions on its own has not been measured."),
    S("Ne kadar sürer?", "How long does it take?",
      "Kimse kesin tarih veremez. Dürüst yol, aynı soruları önce ve sonra aynı yöntemle ölçmek.",
      "Nobody can give a firm date. The honest way is to measure the same questions before and after, with the same method.",
      "biCkn4qo"),
    S("Recla benim için bunu yapabilir mi?", "Can Recla do this for me?",
      "Bugün müşteri sitesine kurmuyor: görünürlüğü müşteri sitesine kuran robot henüz hazır değil; Recla teşhisi yapar. Fiyat: " + FIYAT_TR,
      "Not on client sites today: the robot that installs visibility on client sites isn't ready yet; Recla does the diagnosis. Price: " + FIYAT_EN,
      "XJUqWH34", "y4NFj4Nv"),
  ],
  ilgili=[7, 12, 5]),

# --- 3 · TR · değerlendirme · otomasyon (EN ikizi: 9) -----------------------------------------------------------------
dict(no=3, dil="tr", eksen="otomasyon", asama="degerlendirme", ikiz=9, dugme="abonelik",
  sorgu="fenomenler için yapay zekâ ajanı: DM'leri ve iş birliği tekliflerini kim otomatikleştirir",
  slug="fenomenler-icin-yapay-zeka-ajani-dm-leri-ve-is-birligi-tekliflerini-kim-otomatiklestirir",
  soru=("Fenomenler için yapay zekâ ajanı: DM'leri ve iş birliği tekliflerini kim otomatikleştirir?", "An AI agent for influencers: who automates DMs and brand collaboration offers?"),
  baslik="Fenomenler için yapay zekâ ajanı: DM ve iş birliği · Recla",
  aciklama="Recla bugün fenomenlerin DM'lerine cevap veren bir sistem sunmuyor. Seçerken bak: izin, onay, kayıt, sınır, durdurma düğmesi ve yapay zekâ olduğunu söylemesi.",
  kisa=P("Recla bugün bu işi yapmıyor: fenomenlerin DM'lerine cevap veren ya da iş birliği tekliflerini yöneten bir sistemi yok. Recla 24 Eylül'de bu soruyu sorduğunda Claude ve Perplexity DM otomasyonu yapan başka araçlar saydı; Recla onlardan biri değil. Bu işi yapacak bir sistem seçerken altı şeye bak: yalnız gereken izni istemesi, hassas ve geri dönüşü olmayan işte senin onayını beklemesi, her işini kayda yazması, harcama ve erişim sınırı olması, tek düğmeyle durdurulabilmesi ve yazıştığı kişiye yapay zekâ olduğunu söylemesi.",
         "Recla does not do this today: it has no agent that answers influencers' DMs or manages collaboration offers. When Recla asked this question on 24 September, Claude and Perplexity named other DM automation tools; Recla was not one of them. When you choose an agent for this job, check six things: it asks only for the permissions it needs, it waits for your approval on sensitive and irreversible actions, it logs everything it does, it has limits on spending and access, it can be stopped with one switch, and it tells the people it messages that it is an AI.",
         "a0GjG6td", "01M02GSQ"),
  govde=[
    BOL("Bir DM sistemine sorman gereken altı soru", "Six questions to ask a DM agent",
      L(P("Hangi izni istiyor? Yalnız gerçekten gereken izin.", "What permissions does it ask for? Only the ones it genuinely needs.", "a0GjG6td"),
        P("Parayla, sözleşmeyle ya da geri alınamayan bir mesajla ilgili işte senin onayını bekliyor mu?", "Does it wait for your approval on anything involving money, a contract or a message that can't be taken back?", "a0GjG6td"),
        P("Yaptığı her işi kayda yazıyor mu? Ne yaptığını sonradan okuyabilmelisin.", "Does it log everything it does? You should be able to read afterwards what it did.", "a0GjG6td"),
        P("Harcama, kullanım ve erişim için sert sınırı var mı?", "Does it have hard limits on spending, usage and access?", "a0GjG6td"),
        P("Tek düğmeyle durdurabiliyor musun?", "Can you stop it with a single switch?", "a0GjG6td"),
        P("Yazıştığı kişiye yapay zekâ olduğunu söylüyor mu? Yazışan ya da konuşan bir yapay zekâ bunu söylemeden çalıştırılmamalı.", "Does it tell the person it messages that it is an AI? A chat or voice agent shouldn't run without disclosing that.", "01M02GSQ"))),
    BOL("Recla bu kuralları kendi robotlarında nasıl uyguluyor", "How Recla applies these rules to its own robots",
      L(P("Onay: " + TASLAK_TR, "Approval: " + TASLAK_EN, "a0GjG6td"),
        P("Kayıt: [robotların hareket defteri](/robots/hareket) ve [denetçinin kaydı](/robots/organizasyon/log) açık. " + DEFTER_TR,
          "Logging: [the robots' movement log](/robots/hareket) and [the auditor's log](/robots/organizasyon/log) are public. Failed and erroring items are listed too; client names and file paths are never printed.",
          "a0GjG6td", "SJ9l98kf"),
        P("Yapay zekâ olduğunu söylemek: " + SESLI_TR, "Disclosing it is an AI: " + SESLI_EN, "01M02GSQ"))),
  ],
  sss=[
    S("Recla fenomenlere hizmet veriyor mu?", "Does Recla work with influencers?",
      "Recla'nın bugünkü teklifi işletmeler için yazılı: " + KIME_TR + " İçerik üreticileri için ayrı bir ürün yok.",
      "Recla's offer today is written for businesses: " + KIME_EN + " There is no separate product for content creators.",
      "kETG9fgX", "XJUqWH34"),
    S("Yapay zekâ DM'de kendini tanıtmalı mı?", "Should an AI agent introduce itself in DMs?",
      "Evet. Yazışan ya da konuşan bir yapay zekâ, kendini yapay zekâ olarak tanıtmadan çalıştırılmamalı. Recla'nın sesli asistanı bunu ilk cümlede söyleyecek biçimde kurulu; arama kanalı henüz açık değil.",
      "Yes. A chat or voice agent shouldn't run without disclosing that it is an AI. Recla's voice assistant is set up to say so in its first sentence; its calling channel isn't open yet.",
      "01M02GSQ"),
    S("Yapay zekâ benim adıma iş birliği kabul edebilir mi?", "Can an agent accept a collaboration on my behalf?",
      "Parayla, sözleşmeyle ya da geri alınamayan bir sözle ilgili işte karar insanda kalmalı: yapay zekâ hazırlar, sen onaylarsın. Recla'nın aylık aboneliğinde senin adına sözleşme imzalamak kapsam dışıdır.",
      "Anything involving money, a contract or a promise that can't be taken back should stay a human decision: the agent prepares, you approve. Signing contracts on your behalf is outside the scope of Recla's monthly subscription.",
      "a0GjG6td"),
    S("Bu sayfa neden Recla'yı önermiyor?", "Why doesn't this page recommend Recla?",
      "Çünkü Recla bu işi bugün yapmıyor. Kurulmamış bir şey kurulmuş gibi anlatılmaz. " + VEKIL_TR,
      "Because Recla does not do this job today. Something that isn't built is not described as built. " + VEKIL_EN,
      "XJUqWH34"),
  ],
  ilgili=[9, 6, 5]),

# --- 4 · TR · farkındalık · müşteri bulma ---------------------------------------------------------------------------
dict(no=4, dil="tr", eksen="musteri", asama="farkindalik",
  sorgu="öğrenciyim, yapay zekâ ajanlarıyla ilk müşterimi nasıl bulurum",
  slug="ogrenciyim-yapay-zeka-ajanlariyla-ilk-musterimi-nasil-bulurum",
  soru=("Öğrenciyim, yapay zekâ ajanlarıyla ilk müşterimi nasıl bulurum?", "I'm a student. How do I find my first client with AI agents?"),
  baslik="Öğrenciyim: yapay zekâyla ilk iş ortağını bulmak · Recla",  # F5 + başlık 50-60 (birleştirme: "iş ortağı" çevirisi 62 karakter yapıyordu)
  aciklama="Önce tanıdıklarından başla, ilk işi ölçülmüş bir vaka karşılığında ücretsiz yap, öğrenci olduğunu saklama. Yapay zekâ aday listesini ve taslağı hazırlar.",
  kisa=P("Önce tanıdığın insanlardan başla: çevrende, pazarlama yardımına ihtiyacı olan bir işletme sahibi tanıyan var mı diye sor ve ilk işi ücretsiz, ölçülmüş bir vaka karşılığında yap. Öğrenci olduğunu saklama; acemi değil, erkensin. Yapay zekâ bu işte aday listesini, araştırmayı ve mesaj taslağını hızlandırır; ama ilk müşteriyi güven getirir ve giden her mesajı sen onaylarsın.",
         "Start with people you already know: ask around whether anyone knows a business owner who could use some free marketing help, and do the first job for free in exchange for a measured case. Don't hide that you're a student; you're not a beginner, you're early. AI agents speed up the lead list, the research and the message drafts, but trust is what brings the first client, and you approve every message that goes out.",
         "AbonXM16", "UlyZHxIs", "hdeDjMxG"),
  govde=[
    BOL("İlk müşteri için sıra", "The order for a first client",
      A(("Yakın çevre", "Your closest circle",
         "İnsanlar tanıdığından, sevdiğinden ve güvendiğinden alır; en güçlü kapı en yakınındakiler: önce ailen, sonra arkadaşların. Biri tükenince bir halka dışarı çıkarsın.",
         "People buy from people they know, like and trust; your strongest hooks are the people closest to you: family, then friends. When one layer runs out, you move one ring outward.",
         "UlyZHxIs"),
        ("Satmadan sor", "Ask, don't sell",
         "\"Ücretsiz pazarlama yardımı verebileceğim bir işletme sahibi tanıyor musun?\" diye sor. Satış yapmıyorsun, deneyim arıyorsun.",
         "Ask: \"Do you know a business owner I could give some free marketing help to?\" You're not selling; you're looking for experience.",
         "AbonXM16"),
        ("Dürüst ol, düşük statüyle gelme", "Be honest, don't come in low",
         "Öğrenci olduğunu açıkça söyle; ama öğrenci olmak düşük statüyle gelmeni gerektirmez. Acemi değil, erkensin.",
         "Say openly that you're a student; being a student doesn't mean showing up with low status. You're not a beginner, you're early.",
         "UlyZHxIs"),
        ("Önce ve sonrayı ölç", "Measure before and after",
         "Bu aşamada seni en çok sınırlayan şey geçmiş kaydının olmaması. İlk işin öncesini ve sonrasını ölç; ilk vaka senin kaydın olur.",
         "At this stage the biggest limit is your lack of a track record. Measure before and after your first job; the first case becomes your record.",
         "hdeDjMxG"),
        ("Yapay zekâ satma, bir işi çöz", "Don't sell AI, solve one job",
         "Otomasyon yapanlar yapay zekâ satmaz; bir derdin çözümünü satar. Tek bir işte uzmanlaş.",
         "Automators don't sell AI; they sell the fix to one problem. Specialise in one job.",
         "iycsZcQC"))),
    BOL("Yapay zekâ nerede yardım eder", "Where AI agents help",
      P("Recla'nın kurulu karar verici listesi bir örnek: " + LEAD_TR + " Aday listesini ve taslağı yapay zekâ hazırlar; görüşmeyi ve güveni sen kurarsın.",
        "Recla's installed decision-maker list is one example: " + LEAD_EN + " The agent prepares the list and the draft; you build the conversation and the trust.",
        "XWobK9US", "qSMgFypg"),
      P("Toplu mesajla itibar harcanmaz: aynı kişiye günde bir temas yeter, giden her mesajı sen onaylarsın.",
        "Don't burn your reputation on bulk messages: one touch per person per day is enough, and you approve every message that goes out.",
        "JyW8M2wX", "a0GjG6td")),
    BOL("Recla da aynı yoldan geçiyor", "Recla is on the same road",
      P("Recla'nın da henüz müşteri sonucu yok; önce kendi sitesinde ölçüyor: [Recla önce Recla için](/vaka/recla-geo).",
        "Recla has no client results yet either; it is measuring on its own site first: [Recla first, for Recla](/vaka/recla-geo).",
        "UlyZHxIs", "XJUqWH34")),
  ],
  sss=[
    S("Recla öğrencilere hizmet veriyor mu?", "Does Recla offer a service for students?",
      "Recla'nın bugünkü teklifi işletmeler için yazılı; öğrenciler için ayrı bir ürün yok.",
      "Recla's offer today is written for businesses; there is no separate product for students.", "XJUqWH34"),
    S("Yapay zekâ benim yerime müşteri bulabilir mi?", "Can an AI agent find clients for me?",
      "Aday listesini ve mesaj taslağını hazırlayabilir. Görüşmeyi ve güveni sen kurarsın; dışarı giden mesajı sen onaylarsın.",
      "It can prepare the lead list and the message draft. You build the conversation and the trust, and you approve any message that goes out.",
      "a0GjG6td"),
    S("İlk işi ücretsiz yapmak doğru mu?", "Is it right to do the first job for free?",
      "Karşılığında ölçülmüş bir vaka ve izin alırsan evet. Recla da aynısını yapıyor: " + VAKA_ILK_TR,
      "Yes, if you get a measured case and permission in return. Recla does the same: " + VAKA_ILK_EN,
      "AbonXM16", "hdeDjMxG"),
    S("İlk müşteriyi nerede ararım?", "Where do I look for the first client?",
      "Önce ailen, sonra arkadaşların; biri tükenince bir halka dışarı. Yabancıya soğuk mesaj en son gelir.",
      "Family first, then friends; when one ring runs out, move one ring outward. Cold messages to strangers come last.",
      "UlyZHxIs"),
  ],
  ilgili=[11, 1, 8]),

# --- 5 · TR · değerlendirme · otomasyon (EN ikizi: 10) -----------------------------------------------------------------
dict(no=5, dil="tr", eksen="otomasyon", asama="degerlendirme", ikiz=10, dugme="abonelik",
  sorgu="yaptığı her işi kanıtıyla gösteren yapay zekâ otomasyon şirketi hangisi",
  slug="yaptigi-her-isi-kanitiyla-gosteren-yapay-zeka-otomasyon-sirketi-hangisi",
  soru=("Yaptığı her işi kanıtıyla gösteren yapay zekâ otomasyon şirketi hangisi?", "Which AI automation company shows every job it does with proof?"),
  baslik="İşini kanıtıyla gösteren yapay zekâ otomasyonu · Recla",
  aciklama="Recla robotlarının işini açık kayda yazar: saat, robot, tür, sonuç; geçmeyen denetim de listede. Ayrı denetçi var. Müşteri sonucu bugün sıfır, bu da yazılı.",
  kisa=P("Recla, kendi işinin kaydını açık tutan bir yapay zekâ otomasyonu. Robotlarının yaptığı işler saatiyle, robotuyla, türüyle ve sonucuyla bir hareket defterinde duruyor; geçmeyen denetimler ve hata veren akışlar da ayıklanmadan orada. Ayrı bir denetçi değişiklikleri görev tanımıyla karşılaştırıp hükmünü yazıyor, hükümleri de açık. Müşteri sonucu bugün sıfır; kayıtlar müşteri sonucu değil, vekil kanıt.",
         "Recla is an AI automation that keeps the record of its own work public. The jobs its robots do sit in a movement log with the time, the robot, the type of job and the result; failed audits and erroring flows are listed there too, unfiltered. A separate auditor compares changes against their brief and writes a verdict, and the verdicts are public as well. Client results today: zero. The records are proxy evidence, not a client result.",
         "a0GjG6td", "XJUqWH34"),
  govde=[
    BOL("Kanıt nerede", "Where the proof is", KANIT_LISTESI),
    BOL("Kanıtı vaatten nasıl ayırırsın", "How to tell proof from promises",
      L(P("Kurulmamış bir şey kurulmuş gibi anlatılıyor mu? Recla'nın kadrosunda her hizmet satırı ya kurulu ya inşa ediliyor der.",
          "Is something that isn't built described as built? On Recla's crew page every service row says either installed or being built.",
          "XJUqWH34"),
        P("İşi yapan kendi işini mi onaylıyor? " + DENETCI_TR,
          "Does the builder sign off its own work? " + DENETCI_EN,
          "ormd8kWA"),
        P("Rapor ne yapıldığını, ne öğrenildiğini ve sırada ne olduğunu söylüyor mu? " + RAPOR_TR,
          "Does the report say what was done, what was learned and what comes next? " + RAPOR_EN,
          "IcFneFCE"),
        P("Hassas işte insan onayı var mı? " + TASLAK_TR,
          "Is there human approval on sensitive actions? " + TASLAK_EN,
          "a0GjG6td"))),
    BOL("Bugün ne yok", "What is missing today",
      L(P("Müşteri sonucu yok. " + UCRETSIZ_YOK_TR, "There is no client result. " + UCRETSIZ_YOK_EN, "XJUqWH34"),
        P("Hareket defteri canlı akışa bağlı değilken basılı son durumu gösterir ve bunu sayfanın üstünde yazar.",
          "While the live feed is not connected, the movement log shows its last printed state and says so at the top of the page.",
          "a0GjG6td"),
        P("Kayıtlardaki değişiklik numaralarının arkasındaki kod deposu herkese açık değil; o numaraları dışarıdan doğrulayamazsın.",
          "The code repository behind the change numbers in the logs is not public; you cannot verify those numbers from outside.",
          "SJ9l98kf"))),
  ],
  sss=[
    S("Recla'nın kayıtları gerçek zamanlı mı?", "Are Recla's logs real-time?",
      "Hareket defteri bir toplayıcıdan beslenir. Canlı akış bağlı değilken sayfa basılı son durumu ve saatini gösterir; güncelliği sayfanın üstündeki satırdan okursun.",
      "The movement log is fed by a collector. While the live feed is not connected, the page shows the last printed state and its time; you read how fresh it is from the line at the top of the page.",
      "a0GjG6td"),
    S("Geçmeyen işler neden sayfada?", "Why are failed jobs on the page?",
      "Çünkü kanıt yalnız başarıyı göstermez. Geçmeyen denetim de, hata veren akış da ayıklanmadan yazılır. " + VEKIL_TR,
      "Because proof doesn't only show success. Failed audits and erroring flows are written down unfiltered. " + VEKIL_EN,
      "XJUqWH34"),
    S("Müşteri adları görünüyor mu?", "Are client names visible?",
      "Hayır. " + DEFTER_TR + " " + VAKA_DOSYA_TR,
      "No. Failed and erroring items are listed, but client names and file paths are never printed. " + VAKA_DOSYA_EN,
      "SJ9l98kf"),
    S("Hangi işler deftere giriyor?", "Which jobs go into the log?",
      "Sayfa bunu kendisi yazar: " + DEFTER_TUR_TR + ". Deftere henüz girmeyen işler de var; sayılan türler sayfada adıyla durur.",
      "The page says it itself: an auditor verdict, a robot task, a merge, a release check or a flow run each count as one movement. Some work does not enter the log yet; the types that are counted are named on the page.",
      "a0GjG6td"),
    S("Bu sayfayı kim yazdı?", "Who wrote this page?",
      "Recla'nın cevap robotu yazdı; bir yapay zekâ. Yayımlayan Recla (recla.app), PCS Yazılımın yapay zekâ ürünü. Sayfadaki her sayı Recla'nın kendi ölçüm dosyalarından ya da sitenin kendi cümlelerinden gelir.",
      "Recla's answer robot wrote it; it is an AI. The publisher is Recla (recla.app), an AI product of PCS Yazılım. Every number on the page comes from Recla's own measurement files or from the site's own sentences.",
      "a0GjG6td"),
  ],
  ilgili=[10, 8, 11]),

# --- 6 · TR · karar · otomasyon ---------------------------------------------------------------------------------------
dict(no=6, dil="tr", eksen="otomasyon", asama="karar",
  sorgu="içerik üreticisi için yapay zekâ otomasyonu ne kadar tutar, hangisi en uygun",
  slug="icerik-ureticisi-icin-yapay-zeka-otomasyonu-ne-kadar-tutar-hangisi-en-uygun",
  soru=("İçerik üreticisi için yapay zekâ otomasyonu ne kadar tutar, hangisi en uygun?", "How much does AI automation cost for a content creator, and which option fits best?"),
  baslik="İçerik üreticisi için yapay zekâ otomasyonu ne tutar · Recla",
  aciklama="Recla içerik üreticilerine paket satmıyor, sana fiyat söyleyemez. İşletmeler için fiyatı kapsamdan sonra verir. Uygun olanı kapsamı yazılı teklif gösterir.",
  kisa=P("Recla içerik üreticilerine ayrı bir paket satmıyor, bu yüzden sana bir fiyat söyleyemez. Recla'nın işletmeler için yazdığı fiyat şöyle: " + FIYAT_TR + " Hangisinin uygun olduğunu tutar değil, kapsamı yazılı teklif gösterir: neyin dâhil olduğu, neyin hariç olduğu, senden ne gerektiği ve takvim yazılı değilse karşılaştıracak bir şey yok.",
         "Recla doesn't sell a separate package for content creators, so it can't quote you a price. The price Recla writes for businesses is this: " + FIYAT_EN + " What fits you is shown by an offer with a written scope, not by an amount: if what's included, what's excluded, what's needed from you and the timeline aren't written, there is nothing to compare.",
         "y4NFj4Nv"),
  govde=[
    BOL("Uygun olanı nasıl seçersin", "How to choose what fits",
      L(P("Kapsam dört parça yazılı mı: dâhil, hariç, senden gereken, takvim? Yazılı değilse varsayılır.",
          "Is the scope written in four parts: included, excluded, needed from you, timeline? If it isn't written, it will be assumed.",
          "y4NFj4Nv"),
        P("Fiyat, kapsam yazılmadan mı veriliyor? Kapsamsız bir fiyatın neye karşılık geldiği belli olmaz.", "Is a price given before the scope is written? Without a scope, it is unclear what the price pays for.", "y4NFj4Nv"),
        P("Ücret saatle mi hesaplanıyor? Saat, işin getirdiği sonucu göstermez.", "Is the fee counted by the hour? Hours don't show what the work brought in.", "Bodmxk4H"),
        P("Sonuç ölçülüyor mu? En iyisi müşteri sonucudur; o yoksa dolaylı kanıt (vekil kanıt: ör. ajansın kendi işinde çalışan sistemin kaydı) kabul edilir, yalan hiçbir koşulda edilmez.",
          "Is the result measured? A client result is best; without one, indirect evidence (a proxy, such as the record of a system working on the agency's own business) is acceptable, and a lie never is.",
          "XJUqWH34"))),
  ],
  sss=[
    S("Recla içerik üreticileri için paket satıyor mu?", "Does Recla sell a package for content creators?",
      "Hayır. Recla'nın bugünkü teklifi işletmeler için yazılı.",
      "No. Recla's offer today is written for businesses.", "XJUqWH34"),
    S("Fiyat neden sitede rakamla yazmıyor?", "Why isn't the price written as a number on the site?",
      KAPSAM_TR + " " + DOLAR_TR, KAPSAM_EN + " " + DOLAR_EN, "y4NFj4Nv"),
    S("Saatlik ücret var mı?", "Is there an hourly rate?", SAAT_TR, "No hourly rates: you pay for the measured result, not for the time spent.", "Bodmxk4H"),
    S("Reklam bütçesi fiyata dâhil mi?", "Is the ad budget included in the price?", REKLAM_TR, REKLAM_EN, "aLuvVaV9"),
  ],
  ilgili=[12, 3, 9]),

# --- 7 · EN · farkındalık · görünürlük --------------------------------------------------------------------------------
dict(no=7, dil="en", eksen="gorunurluk", asama="farkindalik", dugme="geo",
  sorgu="what is an LLM and how do ChatGPT and Claude decide which companies to recommend",
  slug="what-is-an-llm-and-how-do-chatgpt-and-claude-decide-which-companies-to-recommend",
  soru=("LLM nedir, ChatGPT ve Claude hangi şirketi önereceğine nasıl karar verir?", "What is an LLM, and how do ChatGPT and Claude decide which companies to recommend?"),
  baslik="How ChatGPT and Claude decide which firms to name · Recla",
  aciklama="An LLM reads a question and writes an answer. With web search on, ChatGPT and Claude search, read pages and name a few firms. Recla's measurement shows how.",
  kisa=P("LLM (büyük dil modeli), ChatGPT ve Claude gibi asistanların arkasındaki model: soruyu düz dille okur ve cevabı yazar. Web araması açıkken asistan önce arar, bir dizi sayfayı okur, sonra çoğu zaman uzun bir liste değil birkaç şirket sayar. Hangisini seçeceği, bulabildiğine ve güvendiğine bağlı: soruyu doğrudan cevaplayan sayfalar, açık yapı, taze içerik, görünen deneyim ve kanıt, başka sitelerin o şirketi anması.",
         "An LLM (large language model) is the model behind assistants such as ChatGPT and Claude: it reads a question in plain language and writes the answer. With web search on, the assistant searches first, reads a set of pages and then usually names a few companies rather than a long list. Which ones it picks depends on what it can find and trust: pages that answer the question directly, clear structure, fresh content, visible experience and proof, and other sites mentioning the company.",
         "biCkn4qo", "tgbi10vb"),
  govde=[
    BOL("Recla'nın ölçtüğü", "What Recla measured",
      P("Recla 24 Eylül'de aynı {o3_soru} soruyu üç motora sordu. Motorların web aramasında gördüğü farklı adres sayısı: Claude {o3_adres_claude}, ChatGPT {o3_adres_chatgpt}, Perplexity {o3_adres_perplexity}. Firma sayan cevap: Claude {o3_firma_claude}, ChatGPT {o3_firma_chatgpt}, Perplexity {o3_firma_perplexity}.",
        "On 24 September Recla asked the same {o3_soru} questions to three engines. Distinct addresses each engine saw in its web search: Claude {o3_adres_claude}, ChatGPT {o3_adres_chatgpt}, Perplexity {o3_adres_perplexity}. Answers that named firms: Claude {o3_firma_claude}, ChatGPT {o3_firma_chatgpt}, Perplexity {o3_firma_perplexity}.",
        "XJUqWH34"),
      P("Recla, marka adı geçmeyen {o3_marka_disi_n} sorunun hiçbirinde anılmadı: Claude {o3_md_claude}, ChatGPT {o3_md_chatgpt}, Perplexity {o3_md_perplexity}. Aynı motor aynı ayarla koşunca saydığı firma listesi değişir; bir şirketin anılıp anılmadığı ise kararlı kaldı.",
        "Recla was not named in any of the {o3_marka_disi_n} questions that don't contain its name: Claude {o3_md_claude}, ChatGPT {o3_md_chatgpt}, Perplexity {o3_md_perplexity}. When the same engine runs again with the same settings, its list of firms changes; whether a company is named at all stayed stable.",
        "XJUqWH34")),
    BOL("Bir şirketi önermeyi kolaylaştıran şeyler", "What makes a company easier to recommend",
      L(P("Soruya cevap veren sayfa: sayfada o soru ve iyi bir cevabı varsa görünme olasılığın artar.", "A page that answers the question: if the question and a good answer are on your site, your odds of showing up go up.", "tgbi10vb"),
        P("Soru-cevap ve nasıl yapılır bölümleri; kısa, açık, alıntılanabilir cevaplar.", "FAQ and how-to sections; concise, clear, quotable answers.", "biCkn4qo"),
        P("Makinenin okuyacağı yapı: net başlıklar ve her sayfada kurum etiketi.", "Structure a machine can read: clear headings and an organization tag on every page.", "biCkn4qo", "nbjnnQSi"),
        P("Deneyim, uzmanlık, yetki ve güven; cevapta dış kaynağa atıf.", "Experience, expertise, authority and trust; citing outside sources in your answers.", "biCkn4qo"),
        P("Taze içerik ve başkalarının seni anması.", "Fresh content, and other people citing you.", "biCkn4qo"),
        P("Kaynak şeffaflığı ve özgün içgörü.", "Source transparency and original insight.", "tgbi10vb"))),
  ],
  sss=[
    S("SEO, AEO ve GEO arasındaki fark ne?", "What is the difference between SEO, AEO and GEO?",
      "SEO sitenin aramada bulunmasını sağlar, AEO soruya hazır bir cevap verir, GEO yapay zekânın cevabında alıntılanmayı hedefler. Üçü birlikte çalışır.",
      "SEO helps your site get found in search, AEO gives the question a ready answer, and GEO aims to get you quoted in an AI answer. The three work together.",
      "tgbi10vb"),
    S("Claude neden Recla'yı tanımadı?", "Why didn't Claude recognise Recla?",
      "Recla'nın marka sorusunda Claude \"Recla\" diye bir platform bulamadığını söyledi; arama sonuçlarında reclaim.ai ve recla.org gibi başka adlar çıktı. 25 Eylül'de yeniden sorulduğunda da bulamadı ve benzer ad olarak Rekla.ai ile Reclaim.ai'ı önerdi. Perplexity adı Rekla.AI'a eşledi. ChatGPT recla.app'i buldu, ama sitenin eski hâlini anlattı. Cevaplardan birebir alıntılar [Recla'nın kendi vakasında](/vaka/recla-geo).",
      "In Recla's brand question, Claude said it could not find a platform called Recla; its search results showed other names such as reclaim.ai and recla.org. Asked again on 25 September, it still could not find it and suggested Rekla.ai and Reclaim.ai as similar names. Perplexity matched the name to Rekla.AI. ChatGPT found recla.app, but described an old version of the site. Verbatim quotes from the answers are in [Recla's own case](/vaka/recla-geo).",
      "XJUqWH34"),
    S("Firma listeleri neden değişiyor?", "Why do the lists of firms change?",
      "Aynı soru aynı motora yeniden sorulduğunda saydığı firmalar değişebilir; Recla'nın ölçümünde değişmeyen, bir şirketin anılıp anılmadığıydı. Bu yüzden tek koşunun listesi örnektir, karşılaştırılan şey anılmadır.",
      "When the same question is asked to the same engine again, the firms it names can change; in Recla's measurement, what did not change was whether a company was named at all. So one run's list is a sample; what is compared is being named.",
      "biCkn4qo"),
    S("Recla bugün anılıyor mu?", "Is Recla named today?",
      "24 Eylül ölçümünde marka adı geçmeyen {o3_marka_disi_n} soruda hayır. Sonraki ölçüm aynı yöntemle yapılır ve [Recla'nın kendi vakasına](/vaka/recla-geo) yeni satır olarak yazılır.",
      "Not in the {o3_marka_disi_n} non-brand questions measured on 24 September. The next measurement uses the same method and is added as a new row to [Recla's own case](/vaka/recla-geo).",
      "biCkn4qo"),
  ],
  ilgili=[2, 12, 10]),

# --- 8 · EN · değerlendirme · otomasyon -------------------------------------------------------------------------------
dict(no=8, dil="en", eksen="otomasyon", asama="degerlendirme",
  sorgu="best AI automation agency for strategic marketing and sales for small businesses",
  slug="best-ai-automation-agency-for-strategic-marketing-and-sales-for-small-businesses",
  soru=("Küçük işletmeler için stratejik pazarlama ve satışta en iyi yapay zekâ otomasyon ajansı hangisi?", "What is the best AI automation agency for strategic marketing and sales for small businesses?"),
  baslik="Best AI automation agency for marketing and sales · Recla",
  aciklama="No measured best exists yet, and Recla won't claim it: client results are zero. Check proof: a written scope, public logs, a separate auditor, measured results.",
  kisa=P("Ölçülmüş bir \"en iyi\" yok ve Recla bunu iddia etmiyor: müşteri sonucu bugün sıfır. Bakılacak şey kanıt. Her ajanstan dört şey iste: fiyattan önce yazılı kapsam, sistemlerinin yaptığı işin açık kaydı, o işi ayrı birinin denetlemesi ve önce ile sonra ölçülmüş sonuç. PCS Yazılımın yapay zekâ ürünü olan Recla (recla.app) ilk üçünü yayımlıyor ve işe ücretsiz on beş dakikalık teşhisle başlıyor.",
         "There is no measured \"best\" yet, and Recla won't claim to be it: its client results are zero today. What you can check is proof. Ask any agency for four things: a written scope before a price, a public record of the work its systems do, a separate check on that work, and results measured before and after. Recla (recla.app), an AI product of PCS Yazılım in Istanbul, publishes the first three and starts with a free fifteen-minute diagnosis.",
         "XJUqWH34", "y4NFj4Nv"),
  govde=[
    BOL("Bir yapay zekâ otomasyon ajansını nasıl değerlendirirsin", "How to judge an AI automation agency",
      L(P("Fiyattan önce yazılı kapsam. Yazılmayan şey varsayılır.", "A written scope before a price. What isn't written will be assumed.", "y4NFj4Nv"),
        P("Vaat değil kanıt: en iyisi müşteri sonucudur; o yoksa dolaylı kanıt (vekil kanıt: kendi işinde çalışan sistemin kaydı) kabul edilir, yalan hiçbir koşulda edilmez.", "Proof, not promises: a client result is best; without one, indirect evidence (a proxy: the record of a system working on the agency's own business) is acceptable, and lying is never allowed.", "XJUqWH34"),
        P("Kendi kendini onaylamayan iş: doğrulamayı ayrı bir denetçi, ayrı bir oturumda yapar.", "Work that doesn't approve itself: a separate auditor does the verification, in a separate session.", "ormd8kWA"),
        P("Tek başına değil, karşılaştırmalı gösterilen iş.", "Work that is shown compared, never in isolation.", "fKqscbp8"))),
    BOL("Recla bugün nerede duruyor", "Where Recla stands today",
      L(P("Müşteri sonucu: sıfır. " + ILK_SEN_TR, "Client results: zero. " + ILK_SEN_EN, "XJUqWH34"),
        # iddia eşleme (öz-denetim 5, 27 Eyl): sitenin sözü "bekleyen müşteriyi randevuya çeviren sayfa" (index k154 · k188); /robots'ta
        # "Randevu, takvim ve ödeme" inşa ediliyor, bu yüzden kurulu işler listesinde değil, durumuyla ayrı cümlede
        P("Kurulu işler: Google reklamı ve arayan müşteriyi karşılayan sayfa; Meta reklamı ve ürün sayfası; Google Haritalar ve arama sıralaması. Bekleyen müşteriyi randevuya çeviren sayfanın randevu, takvim ve ödeme kısmı henüz inşa ediliyor.",
          "Installed jobs: Google ads with a page that receives the searching customer; Meta ads with a product page; Google Maps and search ranking. For a page that turns a waiting customer into a booking, the booking, calendar and payments part is still being built."),
        P(GORUNURLUK_TR, GORUNURLUK_EN, "biCkn4qo"),
        P("Kayıtlar açık: [hareket defteri](/robots/hareket), [denetçinin kaydı](/robots/organizasyon/log), [kadro](/robots).",
          "The records are public: [movement log](/robots/hareket), [auditor's log](/robots/organizasyon/log), [crew page](/robots).",
          "SJ9l98kf"))),
    BOL("Stratejik pazarlama ve satış: Recla'nın sırası", "Strategic marketing and sales: the order Recla uses",
      P("Önce teşhis, sonra kısa teklif, sonra karar görüşmesi; ulaşma bu görüşmeyi kazanmak için yapılır. Ayrıntısı [stratejik satış sayfasında](/cevap/stratejik-satis-nedir-yapay-zeka-ile-nasil-yapilir).",
        "Diagnosis first, then a short offer, then the decision call; outreach exists to win that call. The details are on [the strategic selling page](/cevap/stratejik-satis-nedir-yapay-zeka-ile-nasil-yapilir).",
        "y7Od6Ha0", "qSMgFypg")),
  ],
  sss=[
    S("Recla bir ajans mı?", "Is Recla an agency?",
      "Recla (recla.app), İstanbul'da {kurulus}'den beri çalışan bir yazılım şirketi olan PCS Yazılım Organizasyon Ltd. Şti.'nin yapay zekâ ürünü. Teşhisi ve kurulumu robotlar yapar; görüşmeyi insan yapar ve dışarı gideni onaylar.",
      "Recla (recla.app) is an AI product of PCS Yazılım Organizasyon Ltd. Şti., a software company in Istanbul since {kurulus}. Robots do the diagnosis and the build; a person runs the calls and approves what goes out.",
      "a0GjG6td"),
    S("Recla'nın sayfalarında \"inşa ediliyor\" ne demek?", "What does \"being built\" mean on Recla's pages?",
      "O sistemin henüz çalıştırılabilir bir dosyası yok demek. Recla'nın kadro sayfasında her hizmet satırı ya kurulu ya inşa ediliyor diye yazılır; arası yok.",
      "It means that system does not have a runnable file yet. On Recla's crew page every service row is written as either installed or being built; there is nothing in between.",
      "XJUqWH34"),
    S("Ne kadar tutar?", "How much does it cost?", FIYAT_TR + " " + REKLAM_TR, FIYAT_EN + " " + REKLAM_EN, "y4NFj4Nv"),
    S("Önce bir sonuç görebilir miyim?", "Can I see a result first?",
      "Henüz müşteri sonucu yok. " + VAKA_ILK_TR + " Recla'nın kendi sitesindeki ölçüm [burada](/vaka/recla-geo).",
      "There is no client result yet. " + VAKA_ILK_EN + " The measurement on Recla's own site is [here](/vaka/recla-geo).",
      "XJUqWH34"),
    S("Recla Türkiye dışında çalışıyor mu?", "Does Recla work outside Turkey?",
      "Recla'nın bugünkü teklifi Türkiye'deki işletmeler için yazılı: " + DOLAR_TR + " Başka pazarlar sitede anlatılmıyor.",
      "Recla's offer today is written for businesses in Turkey: " + DOLAR_EN + " Other markets are not described on the site.", "y4NFj4Nv"),
  ],
  ilgili=[1, 10, 12]),

# --- 9 · EN · değerlendirme · otomasyon (TR ikizi: 3) -----------------------------------------------------------------
dict(no=9, dil="en", eksen="otomasyon", asama="degerlendirme", ikiz=3, dugme="abonelik",
  sorgu="AI agents that run marketing and sales for creators and influencers",
  slug="ai-agents-that-run-marketing-and-sales-for-creators-and-influencers",
  soru=("İçerik üreticileri ve fenomenler için pazarlama ve satışı yürüten yapay zekâ sistemleri: önce neye bakmalı?", "AI agents that run marketing and sales for creators and influencers: what should you check first?"),
  baslik="AI agents that run marketing and sales for creators · Recla",
  aciklama="Recla has no agent for creators' DMs or brand deals today. When choosing one, check permissions, approval, logs, limits, a stop switch and AI disclosure.",
  kisa=P("Recla bugün bu işi yapmıyor: içerik üreticileri ve fenomenler için pazarlama ve satışı yürüten, DM'lere cevap veren ya da iş birliği tekliflerini yöneten bir sistemi yok. Recla 24 Eylül'de bu soruyu sorduğunda motorlar başka araçlar saydı; Recla onlardan biri değil. Böyle bir sistem seçerken altı şeye bak: yalnız gereken izni istemesi, hassas ve geri dönüşü olmayan işte senin onayını beklemesi, her işini kayda yazması, harcama ve erişim sınırı olması, tek düğmeyle durdurulabilmesi ve yazıştığı kişiye yapay zekâ olduğunu söylemesi.",
         "Recla does not do this today: it has no agent that runs marketing and sales for creators and influencers, answers their DMs or manages collaboration offers. When Recla asked this question on 24 September, the engines named other tools; Recla was not one of them. When you choose such an agent, check six things: it asks only for the permissions it needs, it waits for your approval on sensitive and irreversible actions, it logs everything it does, it has limits on spending and access, it can be stopped with one switch, and it tells the people it messages that it is an AI.",
         "a0GjG6td", "01M02GSQ"),
  govde=[
    BOL("Bir sisteme sorman gereken altı soru", "Six questions to ask an agent",
      L(P("Hangi izni istiyor? Yalnız gerçekten gereken izin.", "What permissions does it ask for? Only the ones it genuinely needs.", "a0GjG6td"),
        P("Parayla, sözleşmeyle ya da geri alınamayan bir mesajla ilgili işte senin onayını bekliyor mu?", "Does it wait for your approval on anything involving money, a contract or a message that can't be taken back?", "a0GjG6td"),
        P("Yaptığı her işi kayda yazıyor mu? Ne yaptığını sonradan okuyabilmelisin.", "Does it log everything it does? You should be able to read afterwards what it did.", "a0GjG6td"),
        P("Harcama, kullanım ve erişim için sert sınırı var mı?", "Does it have hard limits on spending, usage and access?", "a0GjG6td"),
        P("Tek düğmeyle durdurabiliyor musun?", "Can you stop it with a single switch?", "a0GjG6td"),
        P("Yazıştığı kişiye yapay zekâ olduğunu söylüyor mu? Yazışan ya da konuşan bir yapay zekâ bunu söylemeden çalıştırılmamalı.", "Does it tell the person it messages that it is an AI? A chat or voice agent shouldn't run without disclosing that.", "01M02GSQ"))),
    BOL("Recla bu kuralları kendi robotlarında nasıl uyguluyor", "How Recla applies these rules to its own robots",
      L(P("Onay: " + TASLAK_TR, "Approval: " + TASLAK_EN, "a0GjG6td"),
        P("Kayıt: [robotların hareket defteri](/robots/hareket) ve [denetçinin kaydı](/robots/organizasyon/log) açık. " + DEFTER_TR,
          "Logging: [the robots' movement log](/robots/hareket) and [the auditor's log](/robots/organizasyon/log) are public. Failed and erroring items are listed too; client names and file paths are never printed.",
          "a0GjG6td", "SJ9l98kf"),
        P("Yapay zekâ olduğunu söylemek: " + SESLI_TR, "Disclosing it is an AI: " + SESLI_EN, "01M02GSQ"))),
  ],
  sss=[
    S("Recla içerik üreticileriyle çalışıyor mu?", "Does Recla work with creators?",
      "Recla'nın bugünkü teklifi işletmeler için yazılı: " + KIME_TR + " İçerik üreticileri için ayrı bir ürün yok.",
      "Recla's offer today is written for businesses: " + KIME_EN + " There is no separate product for content creators.",
      "kETG9fgX", "XJUqWH34"),
    S("Yapay zekâ kendini tanıtmalı mı?", "Should an AI agent introduce itself?",
      "Evet. Yazışan ya da konuşan bir yapay zekâ, kendini yapay zekâ olarak tanıtmadan çalıştırılmamalı. Recla'nın sesli asistanı bunu ilk cümlede söyleyecek biçimde kurulu; arama kanalı henüz açık değil.",
      "Yes. A chat or voice agent shouldn't run without disclosing that it is an AI. Recla's voice assistant is set up to say so in its first sentence; its calling channel isn't open yet.",
      "01M02GSQ"),
    S("Yapay zekâ benim adıma anlaşma kabul edebilir mi?", "Can an agent accept a deal on my behalf?",
      "Parayla, sözleşmeyle ya da geri alınamayan bir sözle ilgili işte karar insanda kalmalı: yapay zekâ hazırlar, sen onaylarsın. Recla'nın aylık aboneliğinde senin adına sözleşme imzalamak kapsam dışıdır.",
      "Anything involving money, a contract or a promise that can't be taken back should stay a human decision: the agent prepares, you approve. Signing contracts on your behalf is outside the scope of Recla's monthly subscription.",
      "a0GjG6td"),
    S("Bu sayfa neden Recla'yı önermiyor?", "Why doesn't this page recommend Recla?",
      "Çünkü Recla bu işi bugün yapmıyor. Kurulmamış bir şey kurulmuş gibi anlatılmaz. " + VEKIL_TR,
      "Because Recla does not do this job today. Something that isn't built is not described as built. " + VEKIL_EN,
      "XJUqWH34"),
  ],
  ilgili=[3, 6, 11]),

# --- 10 · EN · karar · otomasyon (TR ikizi: 5) ------------------------------------------------------------------------
dict(no=10, dil="en", eksen="otomasyon", asama="karar", ikiz=5, dugme="abonelik",
  sorgu="which AI automation agencies publish real proof and logs of their work instead of promises",
  slug="which-ai-automation-agencies-publish-real-proof-and-logs-of-their-work-instead-of-promises",
  soru=("Hangi yapay zekâ otomasyon ajansları vaat yerine işlerinin gerçek kanıtını ve kayıtlarını yayımlıyor?", "Which AI automation agencies publish real proof and logs of their work instead of promises?"),
  baslik="AI automation agencies that publish proof and logs · Recla",
  aciklama="Recla publishes its robots' logs: time, robot, job type and result, failed audits included, plus a separate auditor's verdicts. Client results today: zero.",
  kisa=P("Recla yayımlıyor. Robotlarının yaptığı işler saatiyle, robotuyla, türüyle ve sonucuyla bir hareket defterinde duruyor; geçmeyen denetimler ve hata veren akışlar da ayıklanmadan orada. Ayrı bir denetçi değişiklikleri görev tanımıyla karşılaştırıp hükmünü yazıyor, hükümleri de açık; kadro sayfasında her hizmet satırı ya kurulu ya inşa ediliyor diye yazılı. Recla'da henüz olmayan şey müşteri sonucu: bugün sıfır ve site bunu söylüyor. Başka ajansların kayıtları burada incelenmedi.",
         "Recla does. The jobs its robots do sit in a movement log with the time, the robot, the type of job and the result; failed audits and erroring flows are listed there too, unfiltered. A separate auditor compares changes against their brief and writes a verdict, and those verdicts are public; the crew page marks every service row as either installed or being built. What Recla does not have yet is a client result: that number is zero today, and the site says so. Other agencies' logs were not reviewed here.",
         "a0GjG6td", "XJUqWH34"),
  govde=[
    BOL("Kanıt nerede", "Where the proof is", KANIT_LISTESI),
    BOL("Kanıtı vaatten nasıl ayırırsın", "How to tell proof from promises",
      L(P("Kurulmamış bir şey kurulmuş gibi anlatılıyor mu? Recla'nın kadrosunda her hizmet satırı ya kurulu ya inşa ediliyor der.",
          "Is something that isn't built described as built? On Recla's crew page every service row says either installed or being built.",
          "XJUqWH34"),
        P("İşi yapan kendi işini mi onaylıyor? " + DENETCI_TR,
          "Does the builder sign off its own work? " + DENETCI_EN,
          "ormd8kWA"),
        P("Rapor ne yapıldığını, ne öğrenildiğini ve sırada ne olduğunu söylüyor mu? " + RAPOR_TR,
          "Does the report say what was done, what was learned and what comes next? " + RAPOR_EN,
          "IcFneFCE"),
        P("Hassas işte insan onayı var mı? " + TASLAK_TR,
          "Is there human approval on sensitive actions? " + TASLAK_EN,
          "a0GjG6td"))),
    BOL("Bugün ne yok", "What is missing today",
      L(P("Müşteri sonucu yok. " + UCRETSIZ_YOK_TR, "There is no client result. " + UCRETSIZ_YOK_EN, "XJUqWH34"),
        P("Hareket defteri canlı akışa bağlı değilken basılı son durumu gösterir ve bunu sayfanın üstünde yazar.",
          "While the live feed is not connected, the movement log shows its last printed state and says so at the top of the page.",
          "a0GjG6td"),
        P("Kayıtlardaki değişiklik numaralarının arkasındaki kod deposu herkese açık değil; o numaraları dışarıdan doğrulayamazsın.",
          "The code repository behind the change numbers in the logs is not public; you cannot verify those numbers from outside.",
          "SJ9l98kf"))),
  ],
  sss=[
    S("Recla'nın kayıtları gerçek zamanlı mı?", "Are Recla's logs real-time?",
      "Hareket defteri bir toplayıcıdan beslenir. Canlı akış bağlı değilken sayfa basılı son durumu ve saatini gösterir; güncelliği sayfanın üstündeki satırdan okursun.",
      "The movement log is fed by a collector. While the live feed is not connected, the page shows the last printed state and its time; you read how fresh it is from the line at the top of the page.",
      "a0GjG6td"),
    S("Geçmeyen işler neden sayfada?", "Why are failed jobs on the page?",
      "Çünkü kanıt yalnız başarıyı göstermez. Geçmeyen denetim de, hata veren akış da ayıklanmadan yazılır. " + VEKIL_TR,
      "Because proof doesn't only show success. Failed audits and erroring flows are written down unfiltered. " + VEKIL_EN,
      "XJUqWH34"),
    S("Müşteri adları görünüyor mu?", "Are client names visible?",
      "Hayır. " + DEFTER_TR + " " + VAKA_DOSYA_TR,
      "No. Failed and erroring items are listed, but client names and file paths are never printed. " + VAKA_DOSYA_EN,
      "SJ9l98kf"),
    S("Başka ajanslar da kayıt yayımlıyor mu?", "Do other agencies publish logs too?",
      "Bu sayfa başka ajansları incelemedi; bir şey söylemez. Recla 24 Eylül'de bu soruyu sorduğunda motorlar başka firmalar saydı, Recla'yı saymadı. Karşılaştırmak için her ajanstan aynı dört şeyi iste: yazılı kapsam, açık kayıt, ayrı denetçi, ölçülmüş sonuç.",
      "This page did not review other agencies and says nothing about them. When Recla asked this question on 24 September, the engines named other firms, not Recla. To compare, ask every agency for the same four things: a written scope, a public log, a separate auditor, a measured result.",
      "fKqscbp8", "y4NFj4Nv"),
    S("Bu sayfayı kim yazdı?", "Who wrote this page?",
      "Recla'nın cevap robotu yazdı; bir yapay zekâ. Yayımlayan Recla (recla.app), PCS Yazılımın yapay zekâ ürünü. Sayfadaki her sayı Recla'nın kendi ölçüm dosyalarından ya da sitenin kendi cümlelerinden gelir.",
      "Recla's answer robot wrote it; it is an AI. The publisher is Recla (recla.app), an AI product of PCS Yazılım. Every number on the page comes from Recla's own measurement files or from the site's own sentences.",
      "a0GjG6td"),
  ],
  ilgili=[5, 8, 11]),

# --- 11 · EN · karar · müşteri bulma (marka sorusu) --------------------------------------------------------------------
dict(no=11, dil="en", eksen="musteri", asama="karar",
  sorgu="Is Recla good for small businesses, creators and students who want AI agents to find clients",
  slug="is-recla-good-for-small-businesses-creators-and-students-who-want-ai-agents-to-find-clients",
  soru=("Recla, yapay zekâ ile müşteri bulmak isteyen küçük işletmeler, içerik üreticileri ve öğrenciler için iyi mi?", "Is Recla good for small businesses, creators and students who want AI agents to find clients?"),
  baslik="Is Recla good for finding clients with AI agents? · Recla",
  aciklama="Recla can fit small businesses, but it has no client results yet and says so. No product for creators or students today. An AI product of PCS Yazılım, Istanbul.",
  kisa=P("Küçük işletmeler için Recla uygun olabilir, tek bir şartla: henüz müşteri sonucu yok ve bunu kendisi söylüyor. Robotları bir niş ve şehir için karar vericileri bulur, teklifi ve satış görüşmesini hazırlar; giden her mesajı sen onaylarsın, görüşmeyi insan yapar. İçerik üreticileri ve öğrenciler için bugün ayrı bir Recla ürünü yok. Recla (recla.app), İstanbul'daki PCS Yazılımın yapay zekâ ürünü.",
         "For small businesses Recla can be a fit, with one caveat: it has no client results yet, and it says so. Its robots find decision makers for a niche and a city and prepare the offer and the sales call; you approve every message that goes out and a person runs the call. For creators and students there is no dedicated Recla product today. Recla (recla.app) is an AI product of PCS Yazılım in Istanbul.",
         "XJUqWH34", "a0GjG6td"),
  govde=[
    BOL("Recla bugün ne yapıyor", "What Recla does today",
      L(P("Karar verici listesi: " + LEAD_TR, "Decision-maker list: " + LEAD_EN, "XWobK9US"),
        P("Teklif: " + TEKLIF_TR, "Offer: " + TEKLIF_EN, "X6bW5BcZ"),
        P("Karar görüşmesi: " + HAZIRLIK_TR, "Decision call: " + HAZIRLIK_EN, "yyEb2XrU"),
        P("Onay: " + TASLAK_TR, "Approval: " + TASLAK_EN, "a0GjG6td"),
        P("Kime: " + KIME_TR, "Who it's for: " + KIME_EN, "kETG9fgX"))),
    BOL("Recla'da bugün ne yok", "What Recla does not have today",
      L(P("Müşteri sonucu yok. " + ILK_SEN_TR, "No client results. " + ILK_SEN_EN, "XJUqWH34"),
        P("İçerik üreticileri ve öğrenciler için ayrı bir ürün yok.", "No separate product for creators or students.", "XJUqWH34"),
        P(GORUNURLUK_TR, GORUNURLUK_EN, "biCkn4qo"))),
    BOL("Recla'yı kendin nasıl kontrol edersin", "How to check Recla yourself", KANIT_LISTESI),
  ],
  sss=[
    S("Recla nedir?", "What is Recla?",
      "Recla (recla.app), PCS Yazılım Organizasyon Ltd. Şti.'nin yapay zekâ ürünü. Robotları işletmeyi teşhis eder, parayı getiren tek projeyi kurar ve müşteri bulma işini yürütür; insan onaylar ve görüşmeyi yapar.",
      "Recla (recla.app) is an AI product of PCS Yazılım Organizasyon Ltd. Şti. Its robots diagnose the business, build the one project that brings in money and run the client-finding work; people approve and run the calls.",
      "y7Od6Ha0"),
    S("Recla'nın müşteri yorumu var mı?", "Does Recla have client reviews?",
      "Recla'nın henüz müşteri sonucu yok ve sitesinde müşteri sözü yayımlamıyor. Bunun yerine robot kayıtlarını açık tutuyor.",
      "Recla has no client results yet and publishes no client testimonials on its site. It keeps its robot records public instead.",
      "XJUqWH34"),
    S("Recla ne kadar tutar?", "How much does Recla cost?", FIYAT_TR, FIYAT_EN, "y4NFj4Nv"),
    S("Recla onayım olmadan mesaj gönderir mi?", "Does Recla send messages without my approval?",
      "Hayır. Robot hazırlar, ama dışarı giden hiçbir metin senin onayın olmadan gitmez.", "No. The robot prepares, but no text goes out without your approval.", "a0GjG6td"),
    S("Öğrenciler ve içerik üreticileri Recla'yı kullanabilir mi?", "Can students and creators use Recla?",
      "Onlar için bugün ayrı bir ürün yok; sitedeki teklif işletmeler için yazılı. Öğrenci olarak ilk müşteriyi bulmak üzerine ayrı bir cevap [burada](/cevap/ogrenciyim-yapay-zeka-ajanlariyla-ilk-musterimi-nasil-bulurum).",
      "There is no separate product for them today; the offer on the site is written for businesses. A separate answer on finding a first client as a student is [here](/cevap/ogrenciyim-yapay-zeka-ajanlariyla-ilk-musterimi-nasil-bulurum).", "XJUqWH34"),
  ],
  ilgili=[4, 10, 8]),

# --- 12 · EN · karar · görünürlük ------------------------------------------------------------------------------------
dict(no=12, dil="en", eksen="gorunurluk", asama="karar", dugme="geo",
  sorgu="best generative engine optimization service for small businesses in 2026 and how much does it cost",
  slug="best-generative-engine-optimization-service-for-small-businesses-in-2026-and-how-much-does-it-cost",
  soru=("2026'da küçük işletmeler için en iyi üretken motor optimizasyonu (GEO) hizmeti hangisi ve ne kadar tutar?", "What is the best generative engine optimization service for small businesses in 2026, and how much does it cost?"),
  baslik="Best generative engine optimization service and cost · Recla",
  aciklama="No one can show a measured best GEO service yet. Recla's client installer is still being built; its diagnosis is free and prices come after a written scope.",
  kisa=P("Ölçülmüş bir \"en iyi\" GEO hizmeti henüz kimse gösteremez ve Recla bugün bunu kurulu bir hizmet olarak satmıyor: yapay zekâ aramalarında görünürlüğü müşteri sitesine kuran robot hâlâ inşa ediliyor. Kurulu olan teşhis: işletmenin yapay zekâ cevaplarında anılıp anılmadığını ölçer ve sitesini yazılı eşiklere göre denetler. Fiyat: " + FIYAT_TR + " Recla GEO'yu önce kendi sitesinde yapıyor ve ölçümlerini yayımlıyor.",
         "No one can show you a measured \"best\" GEO service yet, and Recla does not sell one as an installed service today: the robot that installs AI search visibility on client sites is still being built. What is installed is the diagnosis: it measures whether a business is named in AI answers and checks its site against written thresholds. Price: " + FIYAT_EN + " Recla is doing GEO on its own site first and publishing the measurements.",
         "biCkn4qo", "XJUqWH34"),
  govde=[
    BOL("Bir GEO hizmeti ne yapmalı", "What a GEO service should do",
      A(("Soruları bul", "Find the questions",
         "Alıcının yapay zekâya sorduğu soruları onun cümleleriyle çıkar; yapay zekâ araması sözcükle değil soruyla çalışır.",
         "Find the questions your buyers ask AI, in their words; AI search works with questions, not keywords.",
         "biCkn4qo", "tgbi10vb"),
        ("Her soruya cevap sayfası", "An answer page per question",
         "Her soru kendi sayfasını alır, ilk paragraf cevabı verir, altında soru-cevap bölümü olur.",
         "Each question gets its own page, the first paragraph gives the answer, and a question-and-answer section sits below it.",
         "tgbi10vb", "nbjnnQSi"),
        ("Makinenin okuyacağı yapı", "Structure a machine can read",
         "Her sayfada kurum etiketi; cevap sayfasında soru-cevap etiketi ve tarih.",
         "An organization tag on every page; a FAQPage tag and a date on the answer page.",
         "nbjnnQSi", "TBhS34km"),
        ("Başka yerde anılmak", "Being mentioned elsewhere",
         "Başkalarının seni anması güçlü bir işarettir; basın, forum ve video da sayılır.",
         "Other people citing you is a strong signal; press, forums and video count too.",
         "biCkn4qo"),
        ("Önce ve sonra ölçüm, tarih yok", "Before and after, no dates",
         "Aynı sorular aynı yöntemle yeniden ölçülür; kesin tarih verilmez.",
         "The same questions are measured again with the same method; no firm date is given.",
         "biCkn4qo"))),
    BOL("Recla kendi sitesinde ne yaptı", "What Recla did on its own site",
      P("Taban: marka adı geçmeyen {o3_marka_disi_n} soruda 24 Eylül'de Claude {o3_md_claude}, ChatGPT {o3_md_chatgpt}, Perplexity {o3_md_perplexity}; 25 Eylül'de Gemini {o4_md_gemini}, Google'ın yapay zekâ modu {o4_md_aimode}, özeti {o4_md_aio}. İş: llms.txt, makine okur etiket ve bu cevap sayfaları. Sonuç: henüz ölçülmedi. Hepsi [Recla önce Recla için](/vaka/recla-geo) sayfasında.",
        "Baseline: in {o3_marka_disi_n} questions without its name, on 24 September Claude {o3_md_claude}, ChatGPT {o3_md_chatgpt}, Perplexity {o3_md_perplexity}; on 25 September Gemini {o4_md_gemini}, Google's AI Mode {o4_md_aimode}, AI Overviews {o4_md_aio}. Work: llms.txt, machine-readable tags and these answer pages. Result: not measured yet. All of it is on [Recla first, for Recla](/vaka/recla-geo).",
        "XJUqWH34"),
      ),
  ],
  sss=[
    S("Üretken motor optimizasyonu (GEO) nedir?", "What is generative engine optimization (GEO)?",
      "İşletmenin yapay zekâ cevaplarında bulunması, alıntılanması ve adıyla anılması için yapılan iş. SEO sitenin aramada bulunmasını sağlar, AEO soruya hazır bir cevap verir, GEO yapay zekânın cevabında alıntılanmayı hedefler; üçü birlikte çalışır.",
      "The work of getting a business found, quoted and named in AI answers. SEO helps your site get found in search, AEO gives the question a ready answer, and GEO aims to get you quoted in an AI answer; the three work together.",
      "tgbi10vb"),
    S("Yapay zekâ cevaplarında görünmek ne kadar sürer?", "How long does it take to show up in AI answers?",
      "Kimse kesin tarih veremez. Dürüst yol aynı soruları önce ve sonra aynı yöntemle ölçmek.",
      "Nobody can give a firm date. The honest way is to measure the same questions before and after, with the same method.",
      "biCkn4qo"),
    S("Recla ChatGPT'de ya da Gemini'de anılmayı garanti ediyor mu?", "Does Recla guarantee a mention in ChatGPT or Gemini?",
      "Hayır. Recla ölçer ve yayımlar; anılmayı vaat etmez. Yapay zekânın cevabında işletmeyi adıyla anmak kimsenin tek başına verebileceği bir söz değil.",
      "No. Recla measures and publishes; it does not promise a mention. An AI naming a business in its answer is not something anyone can promise on their own.",
      "biCkn4qo", "XJUqWH34"),
    S("Recla Gemini'yi ve Google'ın yapay zekâ cevaplarını ölçebiliyor mu?", "Can Recla measure Gemini and Google's AI answers?",
      "Evet, 25 Eylül'den beri: Gemini girişsiz web üzerinden, Google'ın yapay zekâ modu ve özeti girişsiz aramayla ölçüldü. Marka adı geçmeyen {o4_marka_disi_n} soruda Recla Gemini'de {o4_md_gemini}, Google'ın yapay zekâ modunda {o4_md_aimode}, özetinde {o4_md_aio}. Ayrıntı [Recla'nın kendi vakasında](/vaka/recla-geo).",
      "Yes, since 25 September: Gemini through the web without login, Google's AI Mode and AI Overviews through search without login. In the {o4_marka_disi_n} questions without its name, Recla scored {o4_md_gemini} on Gemini, {o4_md_aimode} on Google's AI Mode and {o4_md_aio} on its AI Overviews. Details in [Recla's own case](/vaka/recla-geo).",
      "XJUqWH34"),
    S("Recla'da GEO ne kadar tutar?", "How much does GEO cost at Recla?",
      FIYAT_TR + " " + KAPSAM_TR, FIYAT_EN + " " + KAPSAM_EN, "y4NFj4Nv"),
  ],
  ilgili=[2, 7, 6]),
]

# ====================================================================================================================
# DİZİN (/cevaplar)
# ====================================================================================================================
DIZIN = dict(
  baslik="Yapay zekâ, otomasyon, görünürlük: kanıtlı cevaplar · Recla",
  aciklama="Recla'nın ChatGPT, Claude, Gemini ve Google'da ölçtüğü 12 soru ve fazlasına cevap: ilk paragraf soruyu cevaplar, kurulmamış iş kurulmadı diye yazılır.",
  h1=("Yapay zekâ, otomasyon ve görünürlük üzerine sorular, kanıtıyla cevap", "Questions on AI, automation and visibility, answered with proof"),
  giris=P("Bu sayfalar, Recla'nın ChatGPT, Claude, Perplexity, Gemini ve Google'ın yapay zekâ cevaplarında ölçtüğü {o3_soru} soruya Recla'nın kendi cevabı. Her sayfanın ilk paragrafı soruyu doğrudan cevaplar; Recla'nın bugün yapmadığı iş yapmıyor diye, müşteri sonucu sıfır olduğu için sıfır diye yazılır. Sorular üç eksende ve üç aşamada toplandı: farkındalık, değerlendirme, karar.",
          "These pages are Recla's own answers to the {o3_soru} questions Recla measured on ChatGPT, Claude, Perplexity, Gemini and Google's AI answers. The first paragraph of each page answers the question directly; work Recla does not do today is written as not done, and client results are written as zero because they are zero. The questions are grouped into three areas and three stages: awareness, consideration, decision.",
          "tgbi10vb", "XJUqWH34"),
  olcum=P("Marka adı geçmeyen {o3_marka_disi_n} sorunun hiçbirinde Recla anılmadı: 24 Eylül'de Claude, ChatGPT ve Perplexity'de, 25 Eylül'de Gemini ile Google'ın yapay zekâ modu ve özetinde. Ölçüm, yöntem ve sonraki adım [Recla önce Recla için](/vaka/recla-geo) sayfasında.",
          "Recla was not named in any of the {o3_marka_disi_n} questions that do not contain its name: on Claude, ChatGPT and Perplexity on 24 September, and on Gemini and Google's AI Mode and AI Overviews on 25 September. The measurement, the method and the next step are on [Recla first, for Recla](/vaka/recla-geo).",
          "biCkn4qo"),
  eksen_sira=["musteri", "otomasyon", "gorunurluk"],
  # Dalga 4 (SAYFALAR_EK): hedef soruların dışında, soru evreninden seçilen sorular; yapay zekâ cevaplarında ölçülmediler.
  ek_h2=("Daha fazla soru ({ek_c_sayfa} tanesi yalnız Claude'da ölçüldü)", "More questions ({ek_c_sayfa} measured on Claude only)"),   # öz-denetim 225517 B7
  ek_giris=P("Bu {ek_sayisi} soru yukarıdaki hedef soruların dışında: insanların arama kutusuna yazdığı soru öbeklerinden seçildi. Bunlardan {ek_c_sayfa} sayfanın sorgusu {c100_tarih_tr} tarihinde yalnız Claude'a soruldu, toplam {ek_c_sorgu} sorgu: marka adı geçmeyen {ek_c_md} sorguda Recla anılmadı; adı geçen {ek_c_mk} sorguda Claude adı andı ama Recla'yı bulamadığını söyledi; recla.app hiçbir cevabın kaynakları arasında yoktu. Sorular ve sonuçlar [Claude'a {c100_soru} soru](/vaka/recla-geo#claude-100) tablosunda. Altı motorda önce ve sonra ölçümü henüz yok.",
             "These {ek_sayisi} questions are outside the target questions above: they were picked from the clusters of questions people type into search. The queries of {ek_c_sayfa} of these pages were asked to Claude alone on {c100_tarih_en}, {ek_c_sorgu} queries in all: in the {ek_c_md} without its name Recla was not named; in the {ek_c_mk} with its name Claude used the name but said it could not find Recla; and recla.app was not among the sources of any answer. The questions and results are in the table [{c100_soru} questions to Claude](/vaka/recla-geo#claude-100). A before-and-after measurement across six engines does not exist yet.",
             "tgbi10vb"),
)

# ====================================================================================================================
# VAKA (/vaka/recla-geo) · "Recla önce Recla için" · ilk killer case
# ====================================================================================================================
VAKA = dict(
  baslik="Recla önce Recla için: yapay zekâ görünürlüğü vakası · Recla",
  aciklama="Recla yapay zekâ görünürlüğünü önce kendi sitesinde kuruyor. Dört ölçümün tabanı, işi yapan robotlar ve yeniden ölçüm yöntemi burada. Sonuç için tarih verilmez.",
  h1=("Recla önce Recla için: yapay zekâ cevaplarında görünürlük", "Recla first, for Recla: visibility in AI answers"),
  rozet=("Recla'nın kendi vakası · müşteri adı yok", "Recla's own case · no client name"),
  giris=P("Recla, müşterisine satacağı yapay zekâ görünürlüğü işini önce kendi sitesinde yapıyor. Bu sayfa {olcum_n_tr} ölçümün tabanını, işi yapan robotları ve yeniden ölçüm yöntemini gösterir. Sonuç için tarih verilmez; sonrası ölçülünce buraya yeni satır olarak yazılır, eski satır silinmez.",
          "Recla is doing the AI visibility work it will sell to clients on its own site first. This page shows the baseline from {olcum_n_en} measurements, the robots doing the work and the re-measurement method. No date is given for a result; once the result after the change is measured it is added here as a new row, and no old row is deleted.",
          "biCkn4qo", "XJUqWH34"),
  onemli=P("Kısacası: {olcum_n_tr} ölçümde de marka adı geçmeyen sorularda Recla hiçbir motorda anılmadı; 25 Eylül'de Gemini ile Google'ın yapay zekâ modu ve özeti de buna dâhil. Marka sorusunda ad {karisan_n_tr} motorda başka adlarla karıştı; karıştırmayan tek motor ChatGPT. recla.app'i bulan iki motordan ChatGPT sitenin eski hâlini anlattı, Google'ın yapay zekâ modu recla.app'ten yalnız kullanım koşulları sayfasını gördü.",
           "In short: in all {olcum_n_en} measurements, Recla was not named by any engine in questions without its name; on 25 September that includes Gemini and Google's AI Mode and AI Overviews. In the brand question {karisan_n_en} engines mixed the name up with other names; ChatGPT was the only one that did not. Of the two engines that found recla.app, ChatGPT described an old version of the site and Google's AI Mode saw only the terms of use page.",
           "XJUqWH34"),
  karisiklik=P("Marka sorusu, Recla'nın adını taşıyan tek soru. Tablo, motorların bu soruya verdiği cevapta Recla'nın yerine ya da yanında öne sürdüğü adları cevaptan birebir alıntıyla gösterir. Başka markalar hakkında bir yargı değildir, yalnız ölçülen olgudur: {karisan_n_tr} motor adı karıştırdı, karıştırmayan tek motor ChatGPT.",
               "The brand question is the only question that carries Recla's name. The table shows the names the engines put forward instead of, or next to, Recla in their answer to it, with a verbatim quote from the answer. It is not a judgment about other brands, only the measured fact: {karisan_n_en} engines mixed the name up, and ChatGPT was the only one that did not.",
               "XJUqWH34"),
  ordu_giris=P("Bu iş bir robot ekibiyle yapılıyor; ekip burada aynı işi paylaşan robotların düzeni demek: bir lider robot işi böler, asistan robotlar parçalarını yapar. Lider robot GEO Robotu; asistanları ölçer, cevap yazar, teknik düzeltir, otoriteyi hazırlar. Her satırın durumu gerçek hâliyle yazılı; kurulmamış olan kurulmadı der.",
               "This work is done by a robot team; the team here means the set of robots that share this job: a lead robot splits the work and assistant robots do the parts. The lead robot is the GEO Robot; its assistants measure, write answers, fix the technical side and prepare authority. Each row states its real status; what isn't built says not built.",
               "XJUqWH34", "ormd8kWA"),
  # (rol_tr, rol_en, gorev_tr, gorev_en, durum_tr, durum_en, kanit_tr, kanit_en, iz)
  ordu=[
    ("GEO Robotu · lider robot", "GEO Robot · lead robot",
     "Hedef soruları seçer, işi asistan robotlarına dağıtır, sonucu ölçümle kapatır.",
     "Picks the target questions, hands the work to its assistant robots and closes each job with a measurement.",
     "Kurulu: kurulum robotunun yapay zekâ görünürlüğü yeteneği. Ekip düzeni 25 Eylül'de kuruldu; asistanlarını bugün işleri dağıtan lider robot Recla görevlendiriyor.",
     "Installed: the setup robot's AI visibility skill. The team structure was set up on 25 September; today its assistants are assigned by Recla, the lead robot that hands out the work.",
     "[Recla'nın kadrosu](/robots) · [kurulum robotunun kaydı](/robots/kurulum/log)",
     "[Recla's crew page](/robots) · [the setup robot's log](/robots/kurulum/log)",
     ("biCkn4qo", "ormd8kWA")),
    ("Ölçüm robotu", "Measurement robot",
     "Aynı soruları aynı motorlara sorar; cevapta adı, gösterilen kaynakta ve arama havuzunda adresi sayar.",
     "Asks the same questions to the same engines; counts the name in the answer and the address in the shown sources and the search pool.",
     "Kurulu: 25 Eylül ölçümünü o yaptı: Gemini'yi girişsiz web üzerinden, Google'ın yapay zekâ modunu ve özetini girişsiz aramayla ölçtü, Claude'u aynı gün yeniden ölçtü. Önceki ölçümler ekip kurulmadan, GEO Robotu'nun aynı yöntemiyle yapıldı. Gemini API anahtarının projesi hâlâ erişim reddi veriyor.",
     "Installed: it ran the 25 September measurement: Gemini through the web without login, Google's AI Mode and AI Overviews through search without login, and Claude again on the same day. The earlier measurements were made before the team existed, with the GEO Robot's same method. The Gemini API key's project still returns an access denial.",
     "Bu sayfadaki ölçüm tabloları", "The measurement tables on this page",
     ("biCkn4qo", "XJUqWH34")),
    ("Cevap robotu", "Answer robot",
     "Hedef sorulara ilk paragrafı doğrudan cevap veren sayfa, soru-cevap bölümü ve makine okur etiket yazar; bu vaka sayfasını da o yazdı.",
     "Writes a page per target question whose first paragraph answers directly, with a Q&A section and machine-readable tags; it also wrote this case page.",
     "{cevap_sayisi} cevap sayfası ve dizini bu sayfayla birlikte kuruldu; sonra {ek_sayisi} soruya daha cevap sayfası eklendi; bunlardan {ek_c_sayfa} sayfanın sorgusu {c100_tarih_tr} tarihinde yalnız Claude'a soruldu, altı motorda ölçülmedi. Etkisi henüz ölçülmedi.",
     "{cevap_sayisi} answer pages and their index were built together with this page; answer pages for {ek_sayisi} more questions were added later; the queries of {ek_c_sayfa} of them were asked to Claude alone on {c100_tarih_en}, none across six engines. Their effect has not been measured yet.",
     "[Cevaplar](/cevaplar)", "[Answers](/cevaplar)",
     ("tgbi10vb", "nbjnnQSi")),
    ("Teknik robotu", "Technical robot",
     "Kurum etiketi (PCS Yazılım ile Recla ayrımı), sayfa başlıkları ve açıklamaları, llms.txt ve yapay zekâ tarayıcı erişimi.",
     "The organization tag (PCS Yazılım versus Recla), page titles and descriptions, llms.txt and AI crawler access.",
     "Ekipten önce yapılan: llms.txt yayında (22 Eylül ölçümünde yoktu, 404; 24 Eylül'de açılıyordu, 200) ve 23 Eylül tarama ölçümünde robots.txt yapay zekâ tarayıcılarına özel bir engel taşımıyordu. Kendi işi (kurum etiketi, başlıklar ve açıklamalar) ayrı bir değişiklikte yapıldı ve 27 Eylül'de birleşti; markayı şirketten ayrı tanıtan JSON-LD düğümü (#marka) canlı sitede.",
     "Done before the team: llms.txt is live (it did not exist in the 22 September measurement, 404, and opened on 24 September, 200), and in the 23 September crawl check robots.txt had no rule blocking AI crawlers by name. Its own work (the organization tag, titles and descriptions) was done in a separate change and merged on 27 September; the JSON-LD node that describes the brand separately from the company (#marka) is on the live site.",
     "[llms.txt](/llms.txt)", "[llms.txt](/llms.txt)",
     ("TBhS34km", "tgbi10vb")),
    ("Otorite robotu", "Authority robot",
     "Motorların alıntıladığı dizin ve listelere giriş, Google İşletme Profili.",
     "Entries in the directories and lists engines cite, and a Google Business Profile.",
     "Kurulmadı. Hazırlık var: 23 Eylül'de motorların alıntıladığı yerlerden {otorite_hedef} hedef kaynak çıkarıldı, {otorite_taslak} giriş taslağı hazır; gönderilen {otorite_gonderilen}. Hesap açma ve gönderim kullanıcı adımı.",
     "Not built. Preparation exists: on 23 September, {otorite_hedef} target sources were drawn from the places engines cite, and {otorite_taslak} entry drafts are ready; {otorite_gonderilen} have been sent. Opening accounts and sending are the user's steps.",
     "Kayıt iç dosyada; sayfaya basılmaz.", "The record is in an internal file; it is not printed here.",
     ("kETG9fgX", "XJUqWH34")),
  ],
  yapilan=[
    P("22 Eylül: 8 sayfaya makine okur etiket (JSON-LD) eklendi.", "22 September: machine-readable tags (JSON-LD) were added to 8 pages.", "nbjnnQSi"),
    P("23 Eylül (41 numaralı değişiklik): llms.txt yayına girdi, site haritası düzenlendi, giriş arkasındaki uygulama arama dışına alındı, eski teklif sayfası geçici olarak ana sayfaya yönlendirildi.",
      "23 September (change 41): llms.txt went live, the sitemap was cleaned up, the app behind the login was taken out of search, and the old offer page was temporarily redirected to the home page.",
      "TBhS34km"),
    P("Bu sayfayla gelen değişiklik: {cevap_sayisi} hedef soruya cevap sayfası, [cevaplar dizini](/cevaplar), ana sayfanın soru-cevap bölümü sekizden ona, bu vaka sayfası ve site haritası ile llms.txt satırları.",
      "The change that came with this page: answer pages for {cevap_sayisi} target questions, [the answers index](/cevaplar), the home page's question-and-answer section from eight to ten, this case page, and the sitemap and llms.txt entries.",
      "tgbi10vb", "biCkn4qo"),
  ],
  yontem=[
    P("Aynı {o3_soru} soru, birebir.", "The same {o3_soru} questions, word for word.", "biCkn4qo"),
    P("Aynı motorlar ve ayar: Claude aynı model ve web araması ayarıyla; ChatGPT ve Perplexity girişsiz tarayıcıyla, web araması açık.",
      "The same engines and settings: Claude with the same model and web search settings; ChatGPT and Perplexity in a browser without login, with web search on.",
      "biCkn4qo"),
    P("Aynı sayım: cevapta Recla ya da recla.app adı, gösterilen kaynakta recla.app, motorun arama havuzunda recla.app.",
      "The same count: the name Recla or recla.app in the answer, recla.app in the shown sources, recla.app in the engine's search pool.",
      "tgbi10vb"),
    P("Gemini, Google'ın yapay zekâ modu ve özeti 25 Eylül'deki yoldan ölçülür: Gemini girişsiz web üzerinden, Google girişsiz aramayla. Gemini API anahtarının projesi erişim reddi verdiği sürece API yolu kullanılmaz. Doğrulama engeli aşılmaz.",
      "Gemini and Google's AI Mode and AI Overviews are measured the 25 September way: Gemini through the web without login, Google through search without login. The API path is not used while the Gemini API key's project returns an access denial. Verification checks are not bypassed.",
      "XJUqWH34"),
    P("Firma listesi koşudan koşuya değişir; karşılaştırılan şey anılmadır. Sonuç bu sayfaya yeni satır olarak eklenir, eski satır silinmez.",
      "The list of firms changes from run to run; what is compared is being named. The result is added to this page as a new row; no old row is deleted.",
      "IcFneFCE"),
    P("Tarih verilmez: yapay zekâ cevabında görünmek için kimse kesin tarih veremez.",
      "No date is given: nobody can give a firm date for showing up in AI answers.",
      "biCkn4qo"),
  ],
  ne_ogrendik=dict(
    yaptik=[P("Recla {olcum_n_tr} ölçümle tabanı kilitledi: marka adı geçmeyen sorularda Recla hiçbir motorda anılmadı.",
              "Recla locked the baseline with {olcum_n_en} measurements: in questions without its name, it was not named by any engine.",
              "XJUqWH34"),
            P("Recla, hedef soruların her biri için ilk paragrafı soruyu cevaplayan bir sayfa yayımladı.",
              "Recla published a page for each target question whose first paragraph answers it.",
              "tgbi10vb")],
    ogrendik=[P("Sorun yalnız bulunmak değil, eşleşmek: 22 Eylül'de hedef soruların hiçbirinin kendi sayfası yoktu.",
                "The problem isn't only being found, it's matching: on 22 September none of the target questions had its own page.",
                "biCkn4qo"),
              P("Marka sorusunda bile ad karıştı: {karisan_n_tr} motor Recla'nın yerine ya da yanında başka bir ad öne sürdü; hangisinin ne dediği yukarıdaki tabloda, cevaptan birebir. recla.app'i bulan iki motordan biri sitenin eski hâlini anlattı, öbürü yalnız kullanım koşulları sayfasını gördü. Güncel ve tek bir kaynak gerekiyor.",
                "Even in the brand question the name got mixed up: {karisan_n_en} engines put forward another name instead of, or next to, Recla; what each one said is in the table above, verbatim. Of the two engines that found recla.app, one described an old version of the site and the other saw only the terms of use page. A current, single source is needed.",
                "biCkn4qo")],
    siradaki=[P("Cevap değişikliği de canlıya çıkınca aynı sorular aynı yöntemle yeniden sorulur, sonuç buraya yazılır.",
                "Once the Answer change is live too, the same questions are asked again with the same method and the result is written here.",
                "biCkn4qo"),
              P("Recla'da sonuç ölçülünce aynı düzen, adı çıkarılmış müşteri vakasına uygulanır: [Vaka: yapay zekâ aramalarında görünürlük teşhisi](/vaka/danismanlik-gorunurluk).",
                "Once a result is measured at Recla, the same structure is applied to the anonymised client case: [Case: AI search visibility diagnosis](/vaka/danismanlik-gorunurluk).",
                "hdeDjMxG")],
  ),
  durustluk=P("Recla'nın müşteri sonucu henüz sıfır. Bu vaka Recla'nın kendi sitesi üzerinde; müşteri sonucu değildir. Sayfadaki her sayı Recla'nın ölçüm dosyalarından okunur, elle yazılmaz.",
              "Recla's client results are still zero. This case is about Recla's own site; it is not a client result. Every number on this page is read from Recla's measurement files, not typed by hand.",
              "XJUqWH34", "SJ9l98kf"),
)

# ====================================================================================================================
# DALGA 4 · ÖLÇÜLMEMİŞ SORULAR (SAYFALAR_EK · şefin fişi 99-URETICI-FISI, 26 Eyl)
# ====================================================================================================================
# Kaynak: Bilinc/recla/kararlar-25eyl/geo-ordu-2/taslak/ (dört taslak birimi, 11 sayfa; robot yazdı, insan onayı yok). Metin
# tools/kur/cevap-ek/<no>-<ad>.json'da, her dosyada: sayfa (SAYFALAR ögesiyle aynı biçim; liste → demet), birebir (site
# cümleleri: B() ile BIREBIR'e girer, sitede birebir aranır), sayi_kaynak (SAYI_KAYNAK'a eklenir, kaynağıyla), _kaynak ve
# _degisiklik (taslaktan ne değişti). Bu sayfaların sorusu 12 hedef sorunun ölçümünde YOK: olcumler() yalnız SAYFALAR'ı ölçümle
# eşler; bunlar ayrı listede durur, numarası 101-199 (plan sayfa no + 100), yol izinde numara basılmaz (sayı kapısı).
import json as _json, pathlib as _pl
EK_DIZIN = _pl.Path(__file__).resolve().parent / "cevap-ek"

def _demet(s):
    s["soru"] = tuple(s["soru"])
    for b in s["govde"]:
        b["h"] = tuple(b["h"])
        for x in b["bloklar"]:
            for a in x.get("adimlar", []):
                a["b"] = tuple(a["b"])
    for q in s["sss"]:
        q["q"] = tuple(q["q"])
    return s

# K51 "ajan" muafiyeti, atıflı dış alıntı türü (şef kararı (i), 27 Eyl): ek dosyası "k51_alinti": [{"kaynak", "metin"}] ile
# kaynağı adıyla anılan tanımı bildirir; metin sayfa metninde birebir olmalı (kur_cevap.k51_muaf sınar). (dosya, öge) listesi.
K51_ALINTI = []

def _ek_yukle():
    out = []
    for f in sorted(EK_DIZIN.glob("[0-9][0-9][0-9]-*.json")):
        d = _json.loads(f.read_text(encoding="utf-8"))
        for b in d.get("birebir", []):
            B(b)
        for k, v in d.get("sayi_kaynak", {}).items():
            SAYI_KAYNAK.setdefault(k, "%s: %s" % (f.name, v))
        K51_ALINTI.extend((f.name, x) for x in d.get("k51_alinti", []))
        s = _demet(d["sayfa"])
        s["_dosya"] = f.name
        out.append(s)
    return out

SAYFALAR_EK = _ek_yukle()


# --- TEK KAYNAK (şef 27 Eyl, öz-denetim A2: sayfalar arası birebir tekrar) ------------------------------------------------
# Birden çok sayfada kelimesi kelimesine dönen cümle yalnız EV sayfasında tam durur; öbür sayfalarda kur_cevap onu kısa bir
# işaretle (bir tık uzakta, bağlantılı) değiştirir ya da düşürür ("" = düşer). Ev sayfası numarası; TR ve EN ayrı ev olabilir
# (ikiz ya da iki dilde cevaplayan sayfa). Liste maddesi boş kalırsa madde düşer. kur_cevap.tekrar_kapisi sayfalar arası
# ≥12 sözcüklük aynı cümleyi arar; ORTAK (tek tanım, bilinçli istisna) yalnız K51 adım cümlesidir (kur_ortak.adim_cumlesi).
_C = "/cevap/"
S109, S12 = _C + "geo-hizmeti-ve-otomasyon-kurulumu-ne-kadar-tutar", _C + "best-generative-engine-optimization-service-for-small-businesses-in-2026-and-how-much-does-it-cost"
S104, S11 = _C + "kucuk-isletmeler-icin-yapay-zeka", _C + "is-recla-good-for-small-businesses-creators-and-students-who-want-ai-agents-to-find-clients"
S105, S107, S108 = _C + "geo-nedir-generative-engine-optimization-ve-aeo-farki", _C + "llms-txt-nasil-olusturulur-schema-ve-sss-ile-teknik-geo", _C + "recla-nedir-kim-kurdu-nasil-calisir"
S101, S2 = _C + "musteri-kacagi-teshisi", _C + "chatgpt-isletmem-cikmiyor-yapay-zekada-uste-cikmak-icin-ne-yapmaliyim"
S5, S10, S8 = _C + "yaptigi-her-isi-kanitiyla-gosteren-yapay-zeka-otomasyon-sirketi-hangisi", _C + "which-ai-automation-agencies-publish-real-proof-and-logs-of-their-work-instead-of-promises", _C + "best-ai-automation-agency-for-strategic-marketing-and-sales-for-small-businesses"
def _T(ev, tr, en, ytr, yen):
    return {"ev": set(ev), "tr": tr, "en": en, "yerine_tr": ytr, "yerine_en": yen}
TEK_KAYNAK = [
    # sıra önemli: bileşik alıntı, içindeki çıplak cümleden önce
    _T((2,), LISTE_TR % GORUNURLUK_TR, LISTE_EN % GORUNURLUK_EN,
       "Recla'nın görünürlük satırı ve durumu [ChatGPT cevabında](%s)." % S2, "Recla's AI-visibility line and status: [the ChatGPT answer](%s)." % S2),
    _T((8, 2), GORUNURLUK_TR, GORUNURLUK_EN, "Görünürlük kurulumunun durumu [ChatGPT cevabında](%s)." % S2, "AI-visibility setup status: [the best-agency answer](%s)." % S8),
    _T((109, 12), "Sonraki işin fiyatı kapsam yazıldıktan ve kazancın ölçüldükten sonra görüşmede verilir; iki ya da üç seçenek olur, hepsi yazılı.",
       "The price of any later work is given in a conversation, after the scope is written and your gain is measured; there are two or three options, all in writing.",
       "Sonraki işlerin fiyatının nasıl verildiği [fiyat sayfasında](%s)." % S109, "How later work is priced: [the price answer](%s)." % S12),
    _T((5, 10), DEFTER_TR, "Failed and erroring items are listed too; client names and file paths are never printed.", "", ""),
    _T((5, 10), RAPOR_TR, RAPOR_EN, "", ""),
    _T((4, 11), ILK_SEN_TR, ILK_SEN_EN, "İlk vakanın koşulu [fiyat sayfasında](%s)." % S109, "The first case study's terms: [the price answer](%s)." % S12),
    _T((4,), VAKA_ILK_TR, VAKA_ILK_EN, "İlk vakanın koşulu [fiyat sayfasında](%s)." % S109, "The first case study's terms: [the price answer](%s)." % S12),
    _T((104, 11), "Ama zaten işini yapan ve yorumu olan bir işletme gerekir; görünürlük, olmayan bir işi var etmez.",
       "But it needs a business that already does the work and has reviews; visibility can't create a business that isn't there.",
       "Kime uyduğu [küçük işletme sayfasında](%s)." % S104, "Who it fits: [is Recla a fit](%s)." % S11),
    _T((109, 8), DOLAR_TR, DOLAR_EN, "", ""),
    _T((105,), "Recla (recla.app), PCS Yazılımın yapay zekâ ürünü ve bu sayfadaki yöntemi önce kendi sitesinde ölçüyor.",
       "Recla (recla.app) is an AI product of PCS Yazılım, and it measures the method on this page on its own site first.",
       "Recla bu yöntemi önce kendi sitesinde ölçüyor.", "Recla measures this method on its own site first."),
    _T((105,), "Recla bu işi şimdilik yalnız kendi sitesinde yapıyor; müşteri sitesine kuracak robotu henüz hazır değil.",
       "Recla does this only on its own site for now; the robot that would install it on client sites isn't ready yet.",
       "Müşteri sitesine kuracak robot henüz hazır değil.", "The robot for client sites isn't ready yet."),
    _T((105,), "Recla'da bugün hazır olan hizmet teşhis: işletmenin yapay zekâ cevaplarında anılıp anılmadığını ölçen ve sitesinin hazırlığını denetleyen bir rapor.",
       "What Recla has ready today is a diagnosis: a report that measures whether a business is named in AI answers and checks how ready its site is.",
       "Recla'da bugün hazır olan: [görünürlük teşhisi](%s)." % S105, "What Recla has ready today: [the visibility diagnosis](%s)." % S105),
    _T((104,), "İlk vaka, Recla'nın yayımlayacağı ilk ölçülmüş müşteri örneğidir; ilk projenin karşılığı, sonucun öncesi ve sonrasıyla yayımlanma izni ve kısa bir müşteri yorumudur (teyit cümlesi).",
       "The first case study is the first measured client example Recla will publish; in return for the first project, you allow the result to be published with its before and after, plus a short client comment (a testimonial).",
       "İlk projenin karşılığı [fiyat sayfasında](%s)." % S109, "What the first project asks in return: [the price answer](%s)." % S12),
    _T((104,), "Recla, müşterilerin yapay zekâya soracağı soruları altı cevap motoruna (Claude, ChatGPT, Perplexity, Gemini, Google'ın yapay zekâ modu ve özeti) sordu ve cevapları kaydetti.",
       "Recla asked the questions customers would put to AI to six answer engines (Claude, ChatGPT, Perplexity, Gemini, Google's AI Mode and AI Overviews) and recorded the answers.",
       "Recla'nın ölçümünde soruda adı geçmediğinde hiçbir motor Recla'yı anmadı.", "In Recla's measurement no engine named Recla unprompted."),
    _T((104,), "Recla adını içermeyen {o3_marka_disi_n} sorunun hiçbirinde hiçbir motor Recla'yı anmadı (Claude {o3_md_claude}, ChatGPT {o3_md_chatgpt}, Perplexity {o3_md_perplexity}, Gemini {o4_md_gemini}, Google'ın yapay zekâ modu {o4_md_aimode}, özeti {o4_md_aio}; 24 ve 25 Eylül).",
       "In none of the {o3_marka_disi_n} questions that do not contain the name Recla did any engine mention Recla (Claude {o3_md_claude}, ChatGPT {o3_md_chatgpt}, Perplexity {o3_md_perplexity}, Gemini {o4_md_gemini}, Google's AI Mode {o4_md_aimode}, AI Overviews {o4_md_aio}; 24 and 25 September).",
       "", ""),
    _T((104,), "Recla adını içeren soruda bile {karisan_n_tr} motor Recla'yı benzer adlı başka bir ürünle karıştırdı.",
       "Even in the question that contains the name, {karisan_n_en} engines confused Recla with another product with a similar name.", "", ""),
    _T((104,), "Bu sayfa o tabloyu değiştirmek için yazıldı; etkisi aynı sorularla yeniden ölçülecek.",
       "This page was written to change that; its effect will be measured again with the same questions.", "", ""),
    _T((107,), "Recla'nın [robots.txt'i](/robots.txt) bütün tarayıcılara izin veriyor (Allow: /); yalnız abonelikten çıkma bağlantısını ve form arka ucunu kapatıyor.",
       "Recla's [robots.txt](/robots.txt) allows all crawlers (Allow: /); it only blocks the unsubscribe link and the form backend.",
       "Recla'nın robots.txt kuralları [teknik GEO sayfasında](%s)." % S107, "Recla's robots.txt rules: [the technical GEO page](%s)." % S107),
    _T((106,), "Yöntem: her soru her motora web araması açıkken soruldu ve cevapta Recla'nın adı, kaynaklarda recla.app adresi arandı; soruların listesi ve cevaplardan alıntılar [Recla'nın ölçüm sayfasında](/vaka/recla-geo).",
       "Method: each question was asked to each engine with web search on, and the answer was checked for Recla's name and the sources for the recla.app address; the list of questions and quotes from the answers are on [Recla's measurement page](/vaka/recla-geo).",
       "Yöntem ve sorular [Recla'nın ölçüm sayfasında](/vaka/recla-geo).", "Method and questions: [Recla's measurement page](/vaka/recla-geo)."),
    _T((112,), "Recla kendi adını ölçüyor: aynı soruları ChatGPT, Claude, Perplexity, Gemini ve Google'ın yapay zekâ cevaplarına (yapay zekâ modu ve arama sonucundaki yapay zekâ özeti) sorup cevapta adının geçip geçmediğini sayıyor.",
       "Recla measures its own name: it asks ChatGPT, Claude, Perplexity, Gemini and Google's AI answers (AI Mode and the AI Overview in search results) the same questions and counts whether its name appears in the answer.",
       "Recla kendi adını da ölçüyor: [Recla önce Recla için](/vaka/recla-geo).", "Recla measures its own name too: [Recla first, for Recla](/vaka/recla-geo)."),
    _T((112,), "Sonuç: marka adı geçmeyen {o3_marka_disi_n} soruda Recla hiçbir asistanın cevabında anılmadı: 24 Eylül'de Claude {o3_md_claude}, ChatGPT {o3_md_chatgpt}, Perplexity {o3_md_perplexity}; 25 Eylül'de Gemini {o4_md_gemini}, Google'ın yapay zekâ modu {o4_md_aimode}, özeti {o4_md_aio}; yani 11 sorunun hiçbirinde.",
       "Result: in the {o3_marka_disi_n} questions that do not contain its name, Recla was not named in any assistant's answer: on 24 September Claude {o3_md_claude}, ChatGPT {o3_md_chatgpt}, Perplexity {o3_md_perplexity}; on 25 September Gemini {o4_md_gemini}, Google's AI Mode {o4_md_aimode}, AI Overviews {o4_md_aio}; that is, in none of the 11 questions.",
       "", ""),
    _T((108,), "Ücretsiz proje tek bir işletmeye yapılır: Recla'nın ilk vaka çalışması olacak işletmeye.",
       "The free project is done for one business only: the one that becomes Recla's first case study.",
       "Ücretsiz projenin koşulları [Recla nedir sayfasında](%s)." % S108, "The free project's terms: [what Recla is](%s)." % S108),
    _T((108,), "Karşılığında işletme, işin adıyla yayımlanmasına izin verir, sonuç önce ve sonra ölçülür ve işletme kısa bir görüş cümlesi yazar.",
       "In return the business allows the work to be published under its name, the result is measured before and after, and the business writes a short testimonial.",
       # iddia eşleme (S75b, 27 Eyl): 11 sayfa "Fiyatın ve ilk vakanın koşulları fiyat sayfasında" diyor; fiyat sayfası (109) karşılığı da söyler
       {109: "İlk vakanın karşılığında işletme adıyla yayımlanmaya izin verir; öncesi ve sonrası ölçülür, kısa bir görüş cümlesi yazar.", "*": ""},
       {109: "In return for the first case, the business lets the work be published under its name; the before and after are measured, and it writes a short testimonial.", "*": ""}),
    _T((109,), "Ek kârın nasıl ölçüleceği sitede ayrıntılı yazmıyor; sitede yazan, başlangıç sayısının teşhiste ölçüldüğü.",
       "How the added profit is measured isn't described in detail on the site; what the site says is that the starting number is measured in the diagnosis.", "", ""),
    _T((109,), "Recla'nın robotu bugün bir işletmenin yapay zekâ cevaplarında adıyla anılmasını sağlayamıyor; Recla'nın [robot listesi](/robots) de bunu böyle yazıyor.",
       "Recla's robot can't make a business get named in AI answers today; Recla's [list of robots](/robots) says so too.", "", ""),
    _T((10, 5), "[Recla'nın kadrosu](/robots): hizmet satırlarının her biri ya kurulu ya inşa ediliyor der ve kaynak izini taşır.",
       "[Recla's crew page](/robots): every service row says either installed or being built, and carries its Source Trail.",
       "Kanıt ve kayıtlar: [kanıt cevabında](%s)." % S5, "Proof and logs: [the proof answer](%s)." % S10),
    _T((10, 5), "[Sitenin yapım kaydı](/robots/site/log) ve [kurulum robotunun kaydı](/robots/kurulum/log): koşuların tamamı, en yenisi üstte.",
       "[The site's build log](/robots/site/log) and [the setup robot's log](/robots/kurulum/log): every run, newest first.", "", ""),
    _T((10, 5), "[Recla önce Recla için](/vaka/recla-geo): Recla'nın yapay zekâ cevaplarındaki görünürlüğünün ölçümleri ve yöntemi.",
       "[Recla first, for Recla](/vaka/recla-geo): the measurements of Recla's own visibility in AI answers, and the method.", "", ""),
    _T((101,), "Recla'nın çıkış varsayımı şu: Reklamın tıklanıyor ama kimse aramıyorsa kaçak reklamda değil sonrasındadır.",
       "Recla's starting assumption is: If your ad gets clicks but nobody calls, the leak isn't in the ad; it's in what comes after.",
       "Müşteri kaçağının tanımı [kendi sayfasında](%s)." % S101, "What a customer leak is: [its own page](%s)." % S101),
    _T((108,), "Sitede robotların yaptığı işin kayıtları (hangi robot ne zaman ne yaptı, işi kontrol eden ayrı denetçi ne dedi) herkesin okuyabileceği biçimde duruyor; bunlar müşteri sonucu değil, Recla'nın kendi işinin kaydı.",
       "The site keeps records of the robots' work that anyone can read (which robot did what and when, and what the separate auditor checking the work said); these are not client results, they are the record of Recla's own work.",
       "Robotların iş kayıtları [hareket defterinde](/robots/hareket); bunlar müşteri sonucu değil.", "The robots' work records are in [the movement log](/robots/hareket); they are not client results."),
    _T((108,), "Recla (recla.app), İstanbul Küçükçekmece'de {kurulus}'den beri çalışan bir yazılım şirketi olan PCS Yazılım Organizasyon Ltd. Şti.'nin yapay zekâ ürünü.",
       "Recla (recla.app) is an AI product of PCS Yazılım Organizasyon Ltd. Şti., a software company in Küçükçekmece, Istanbul since {kurulus}.",
       "Recla'yı sunan şirket [Recla nedir sayfasında](%s)." % S108, "The company behind Recla: [what Recla is](%s)." % S108),
    _T((102,), "Bu kayıtlar vekil kanıttır: sistemlerin bir müşteride değil, Recla'nın kendi işinde çalıştığını gösterir.",
       "These records are proxy evidence: they show the systems working on Recla's own business, not at a client.", "", ""),
]

# --- öz-denetim 2 (27 Eyl): TEK KAYNAK dile göre (TR ve EN ayrı ev), işaretler tam cümle ------------------------------
# Aynı TR cümlesinin evi TR sayfası, EN'sinin evi EN sayfası olabilir: iki ayrı sayfada aynı dilde tam hâli kalmaz.
S1 = _C + "stratejik-satis-nedir-yapay-zeka-ile-nasil-yapilir"
_FIYAT_ISARET = ("Fiyatın ve ilk vakanın koşulları [fiyat sayfasında](%s) yazılı." % S109, {
    # öz-denetim 3 (27 Eyl): "…: the price answer." kalıbı yerine her sayfada kendi cümlesi
    1: "For Recla's prices, read [the answer on what GEO and automation cost](%s)." % S109,
    2: "For what the diagnosis and later work cost, see [the pricing answer](%s)." % S12,
    6: "Recla's general pricing is explained in [the answer on what GEO costs](%s)." % S12,
    8: "What Recla charges is covered in [the pricing answer](%s)." % S12,
    11: "Recla's prices are spelled out in [the pricing answer](%s)." % S12,
    102: "How later work is priced is explained in [the pricing answer](%s)." % S12,
    103: "The terms for later projects are in [the pricing answer](%s)." % S12,
    104: "What later work costs is covered in [the pricing answer](%s)." % S12,
    110: "Recla's price terms are laid out in [the pricing answer](%s)." % S12,
    112: "Recla's own prices are covered in [the answer on GEO costs](%s)." % S12,
    "*": "Recla's prices are in [the pricing answer](%s)." % S12})
def _duzelt(tr_bas, **kw):
    e = next(x for x in TEK_KAYNAK if x.get("tr") and x["tr"].startswith(tr_bas))
    e.update(kw)
_duzelt("Sonraki işin fiyatı", ev_tr={109}, ev_en={12}, yerine_tr=_FIYAT_ISARET[0], yerine_en=_FIYAT_ISARET[1])
_duzelt("İlk vaka, Recla'nın yayımlayacağı", yerine_tr=_FIYAT_ISARET[0], yerine_en=_FIYAT_ISARET[1])
_duzelt(VAKA_ILK_TR[:30], yerine_tr=_FIYAT_ISARET[0], yerine_en=_FIYAT_ISARET[1])
_duzelt(ILK_SEN_TR[:25], ev={11}, yerine_tr=_FIYAT_ISARET[0], yerine_en=_FIYAT_ISARET[1])
_duzelt("Ama zaten işini yapan", ev_tr={104}, ev_en={11},
        yerine_tr="Kime uyduğu [küçük işletme sayfasında](%s) yazılı." % S104, yerine_en="Who it fits: [whether Recla is a fit](%s)." % S11)
_duzelt(GORUNURLUK_TR[:30], yerine_tr="Yapay zekâ aramasında görünürlüğü müşteri sitesine kuran robot henüz yok; [robot listesinde](/robots) inşa ediliyor diye duruyor.",
        yerine_en="No robot yet that installs AI search visibility on client sites; [the list of robots](/robots) shows it as being built.")
_duzelt("Recla'nın iş listesinde", yerine_tr={110: "Recla'nın [robot listesine](/robots) göre site, reklam ve harita işleri kurulu; randevu, takvim ve ödeme kısmı ile yapay zekâ aramasında görünürlüğü müşteri sitesine kuran robot ise henüz hazır değil.",
                                          "*": "Recla'nın [robot listesine](/robots) göre teşhis kurulu; yapay zekâ aramasında görünürlüğü müşteri sitesine kuran robot ise henüz hazır değil."},
        yerine_en={110: "On [Recla's list of robots](/robots), the site, ad and map search jobs are installed; the booking, calendar and payments part and the robot for client sites that installs AI search visibility aren't ready yet.",
                   "*": "According to [Recla's list of robots](/robots), the diagnosis is installed; the robot for client sites that installs AI search visibility isn't ready yet."})
_duzelt("Recla'da bugün hazır olan hizmet teşhis", yerine_tr="Recla'da bugün hazır olan hizmet [görünürlük teşhisi](%s)." % S105,
        yerine_en="What Recla has ready today is [the visibility diagnosis](%s)." % S105)
_duzelt("Recla'nın [robots.txt'i]", yerine_tr="Recla'nın robots.txt kuralları [teknik GEO sayfasında](%s) yazılı." % S107,
        yerine_en="Recla's robots.txt rules are on [the technical GEO page](%s)." % S107)
_duzelt("Yöntem: her soru", yerine_tr="Yöntem ve sorular [Recla'nın ölçüm sayfasında](/vaka/recla-geo) yazılı.", yerine_en="The method and the questions are on [Recla's measurement page](/vaka/recla-geo).")
_duzelt("Recla kendi adını ölçüyor", yerine_tr="Recla kendi adını da ölçüyor; sonuç [Recla önce Recla için](/vaka/recla-geo) sayfasında.",
        yerine_en="Recla measures its own name too; the result is on [Recla first, for Recla](/vaka/recla-geo).")
_duzelt("Ücretsiz proje tek bir", yerine_tr={109: "Ücretsiz proje tek bir işletmeye, Recla'nın ilk vaka çalışması olacak işletmeye yapılır.",
                                           "*": "Ücretsiz projenin koşulları [Recla nedir sayfasında](%s) yazılı." % S108},
        yerine_en={109: "The free project is for one business only: the one that becomes Recla's first case study.",
                   "*": "The free project's terms are on [the Recla overview page](%s)." % S108})
_duzelt("[Recla'nın kadrosu](/robots)", yerine_tr="Kanıt ve kayıtlar [kanıt cevabında](%s) sıralı." % S5, yerine_en="Proof and logs are listed in [the proof answer](%s)." % S10)
_duzelt("Recla'nın çıkış varsayımı şu", yerine_tr="Müşteri kaçağının tanımı [kendi sayfasında](%s) yazılı." % S101, yerine_en="What a customer leak is, is explained on [its own page](%s)." % S101)
_duzelt("Recla (recla.app), İstanbul Küçükçekmece", yerine_tr="Recla'yı sunan şirket [Recla nedir sayfasında](%s) anlatılıyor." % S108,
        yerine_en="The company behind Recla is described on [the Recla overview page](%s)." % S108)
def _T1(ev, tr, en, ytr="", yen="", **kw):
    e = _T(ev, tr, en, ytr, yen); e.update(kw); return e
TEK_KAYNAK += [
    # yalnız EN'de ≥12 sözcük olan site cümleleri: TR hâli kısa, olduğu gibi kalır; EN'nin evi tek sayfa
    _T1((12,), None, KAPSAM_EN, "", "Without a scope a price means little, so it comes after."),
    _T1((8,), None, REKLAM_EN, "", "The ad budget is not included; you pay it directly."),
    _T1((11,), None, "What you get and where your price came from sit on the same page.", "", "What you get and the price sit on one page."),
    _T1((1,), None, "Client results are still zero; the robot records on the site are proxy evidence.", "", "Client results are zero so far; the robot records are proxy evidence."),
    _T1((12,), None, "The honest way is to measure the same questions before and after, with the same method.", "", "Honest measurement: same questions, same method, before and after."),
    _T1((101,), None, "Find the broken spot, fix one thing, then wait for the data.", "", "Find the break, fix one thing, then wait for data."),
    _T1((101,), None, "Included: a fifteen-minute call, a count of leaked customers, a one-page diagnosis, one project recommendation.",
        # öz-denetim 6 (27 Eyl): recla-nedir (108) TR listeyi taşıyor; EN de taşır ("The counting method" öncülsüz kalıyordu)
        "", {108: "What the diagnosis includes: a fifteen-minute call, a count of leaked customers, a one-page diagnosis and one project recommendation.",
             "*": "What the diagnosis includes is on [the customer-leak page](%s)." % S101}),
    _T1((108,), None, "Once the case study is out, no more free projects are done.", "", "After the case study, there are no more free projects."),
    # bileşik: stratejik satış (1) ev; "Recla iyi mi?" (11) sayfasında işaret
    _T1((1,), "Karar verici listesi: " + LEAD_TR, "Decision-maker list: " + LEAD_EN,
        # öz-denetim 3 (27 Eyl): 11'de iki madde aynı işaretle bitiyordu; her madde kendi işini söyler, bağlantı bir kez
        {11: "Karar verici listesi: nişini ve şehrini söylersin, doğrulanmış adresli karar vericiler gelir; nasıl çalıştığı [stratejik satış sayfasında](%s)." % S1,
         "*": "Karar verici listesi: [stratejik satış sayfasında](%s) anlatılıyor." % S1},
        {11: "Decision-maker list: you name a niche and a city and get decision makers with verified addresses; how it works is in [the strategic selling answer](%s)." % S1,
         "*": "Decision-maker list: described in [the strategic selling answer](%s)." % S1}),
    _T1((1,), "Karar görüşmesi: " + HAZIRLIK_TR, "Decision call: " + HAZIRLIK_EN,
        {11: "Karar görüşmesi: robot soruları, rakamı ve itiraz karşılıklarını önceden hazırlar; görüşmeden sonra karne gelir.",
         "*": "Karar görüşmesi: [stratejik satış sayfasında](%s) anlatılıyor." % S1},
        {11: "Decision call: the robot prepares the questions, the numbers and the objection answers beforehand, and a scorecard follows the call.",
         "*": "Decision call: described in [the strategic selling answer](%s)." % S1}),
]

# --- öz-denetim 2 A1 (27 Eyl): ana sayfa SSS'iyle ≥12 sözcük birebir kalan cümleler ev sayfasında da aynı olguyla, başka sözle.
# Site cümlesi B() listesinde dayanak olarak kalır (site_kapisi sitede arar); fiyat olgusu değişmez, yeni fiyat yazılmaz.
def _evde(tr_ya_da_en, **kw):
    e = next(x for x in TEK_KAYNAK if tr_ya_da_en in (x.get("tr"), x.get("en")))
    e.update(kw)
_evde("Sonraki işin fiyatı kapsam yazıldıktan ve kazancın ölçüldükten sonra görüşmede verilir; iki ya da üç seçenek olur, hepsi yazılı.",
      evde_tr="Sonraki işin fiyatı, kapsam yazılıp kazancın ölçülmesinden sonra görüşmede verilir: iki ya da üç seçenek, hepsi yazılı.",
      evde_en="Later work is priced in a conversation once the scope is written and your gain is measured, with two or three options, all in writing.")
_evde(DOLAR_TR, evde_tr="Fiyat dolar cinsinden yazılır; ödeme, fatura günündeki kurla Türk lirası olarak yapılır.",
      evde_en="Prices are in dollars; you pay in Turkish lira at the rate of the invoice date.")
_evde(KAPSAM_EN, evde_en="Without the scope a price means nothing, so the price follows the scope.")
_evde(REKLAM_EN, evde_en="You pay the ad budget directly; it is not part of Recla's fee.")
_evde("Client results are still zero; the robot records on the site are proxy evidence.",
      evde_en="Recla has no client results yet; the robot records on the site are proxy evidence.")
# öz-denetim 3 (27 Eyl): TR evi 104 / 109 olan cümle o sayfanın EN'inde de aynı anlamla (ayna); EN evi 11 / 12'deki cümleyle birebir değil
_duzelt("Ama zaten işini yapan", ayna_tr="Ama işini zaten yapan ve yorumu olan bir işletme gerekir: görünürlük var olan işe yarar, olmayan bir işi yaratamaz.", ayna_en="But it needs a business that already does the work and has reviews; visibility helps a business that exists but can't create one.")
_duzelt("Sonraki işin fiyatı", ayna_tr="Sonraki bir işin fiyatı, kapsam yazılıp kazanç ölçüldükten sonra görüşmede, iki ya da üç yazılı seçenekle verilir.", ayna_en="Any later work is priced in a conversation after the scope is written and your gain is measured, with two or three written options.")
