"""Görünür ad kuralları (şef 9 Eki · kullanıcı "Strategic Marketing ve AI Automation uzmanlarının ders talimatlarını uyglciaz" ·
"B2B müşterilerimin adı ve kurumları olabilir · kaynaklarda şahıs ve kurum olamaz"). Kaynak kayıt/veri değişmez; yalnız basılan sayfa.

Her kural: (sayfa ya da None = bütün sayfalar, dil "tr"/"en"/None = iki dil, desen, yerine). Desen yalnız metin parçasına uygulanır (etiket içermez). Uygulama kur_magician.ad_donustur'da: görünür metin,
öznitelik değeri (title · alt · aria-label · content · placeholder · data-tr/data-en), JSON-LD ve TR/EN sözlük — sayfanın diline göre.
Yeni metin en kısa, anlamı aynı (şef); şüpheli satırlar SONUC'ta.
"""
import re

R = re.compile

# 2 · KAMPÜS ADLARI (hafıza sayfada-ders-yok-copy-wwp; Kaynak İzi kodu kalır)
A = "m/robots/araclar/index.html"
AL = "m/robots/araclar-listesi/index.html"
KAMPUS = [   # sıra önemli: önce cümle, sonra tek ad
    (A, "tr", R(r"Strategic Marketing ve AI Automation okuması bitti\. Business Mastery ve Profit Systems okuması sürüyor\."),
     "Pazarlama ve otomasyon alanlarının okuması bitti. İşletme ve kâr sistemleri alanlarının okuması sürüyor."),
    (A, "tr", R(r"21’i Profit Systems’ten, 12’si Business Mastery’den\."), "21’i kâr sistemleri alanından, 12’si işletme alanından."),
    (A, "en", R(r"Reading of Strategic Marketing and AI Automation is finished\. Reading of Business Mastery and Profit Systems is still going on\."),
     "Reading of the marketing and automation fields is finished. Reading of the business and profit-systems fields is still going on."),
    (A, "en", R(r"21 from Profit Systems, 12 from Business Mastery\."), "21 from the profit-systems field, 12 from the business field."),
    (A, None, R(r"^Strategic Marketing$"), "Pazarlama alanı"), (A, None, R(r"^AI Automation$"), "Otomasyon alanı"),
    (A, None, R(r"^Business Mastery$"), "İşletme alanı"), (A, None, R(r"^Profit Systems$"), "Kâr sistemleri alanı"),
    (AL, "tr", R(r"\bAI Automation(?=\s*(?:$|█))"), "Otomasyon alanı"),
    (AL, "tr", R(r"tarama: Business Mastery robotu"), "tarama: işletme alanı robotu"),
    (AL, "tr", R(r"tarama: Strategic Marketing robotu"), "tarama: pazarlama alanı robotu"),
    (AL, "tr", R(r"Start Here \+ Bootcamp robotu"), "giriş modülleri robotu"),
    (AL, "tr", R(r"Profit Systems kararları"), "kâr sistemleri alanı kararları"),
]

KURALLAR = {"kampus": KAMPUS}
