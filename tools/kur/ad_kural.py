"""Görünür ad kuralları (şef 9 Eki · kullanıcı "Strategic Marketing ve AI Automation uzmanlarının ders talimatlarını uyglciaz" ·
"B2B müşterilerimin adı ve kurumları olabilir · kaynaklarda şahıs ve kurum olamaz"). Kaynak kayıt/veri değişmez; yalnız basılan sayfa.

Her kural: (sayfa ya da None = bütün sayfalar, dil "tr"/"en"/None = iki dil, desen, yerine). Desen yalnız metin parçasına uygulanır (etiket içermez). Uygulama kur_magician.ad_donustur'da: görünür metin,
öznitelik değeri (title · alt · aria-label · content · placeholder · data-tr/data-en), JSON-LD ve TR/EN sözlük — sayfanın diline göre.
Yeni metin en kısa, anlamı aynı (şef); şüpheli satırlar SONUC'ta.
"""
import re

R = re.compile

# 2 · KAMPÜS ADLARI — GERİ ALINDI (KULLANICI KARARI 9 Eki: "bu isimler genel ad her kurum her şahıs sahip olabilir bu tarz isimlere";
# K7 f41abbe3 aynı karar). Kural verisi kayıt için durur, KURALLAR'da yok → kampüs adları sayfada eskisi gibi.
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


def BAG(ad):   # bağ yazısı: metin parçasının tamamı (HTML) ya da sözlükte > … < arası
    return R(r"(?:(?<=>)|^)" + ad + r"(?=<|$)")


# 3 · KAYNAK KURUMLARI (kullanıcı 9 Eki "kaynaklarda şahıs ve kurum olamaz"): adsız, en kısa; bağın hedefi ve Kaynak İzi kodu aynı kalır
KI = "m/cevap/kucuk-isletmeler-icin-yapay-zeka/index.html"
MK = "m/cevap/musteri-kacagi-teshisi/index.html"
SO = "m/cevap/yapay-zeka-ile-satis-otomasyonu-nasil-kurulur/index.html"
OA = "m/cevap/yapay-zeka-otomasyon-ajansi-nedir-nasil-kurulur/index.html"
IS = "m/cevap/istanbul-yapay-zeka-ajansi/index.html"
GH = "m/cevap/geo-hizmeti-ve-otomasyon-kurulumu-ne-kadar-tutar/index.html"
YT = "m/yatirimci/index.html"
KAYNAK = [
    (KI, "tr", R(r"Harvard Business Review'daki bir araştırma"), "Bir araştırma"),
    (KI, "en", R(r"Research in Harvard Business Review reports"), "Research reports"),
    (KI, "tr", BAG("HBR"), "kaynak"), (KI, "en", BAG("HBR"), "source"),
    (MK, "tr", R(r"Harvard Business Review'da 2011'de yayımlanan bir çalışma"), "2011'de yayımlanan bir çalışma"),
    (MK, "en", R(r"a study published in Harvard Business Review in 2011"), "a study published in 2011"),
    (SO, "tr", R(r"Harvard Business Review'da 2011'de yayımlanan bir araştırma"), "2011'de yayımlanan bir araştırma"),
    (SO, "en", R(r"Research published in Harvard Business Review in 2011"), "Research published in 2011"),
    (SO, None, BAG("HBR, The Short Life of Online Sales Leads"), "The Short Life of Online Sales Leads"),
    (OA, "tr", R(r"IBM yapay zekâ ajanını"), "Bir kaynak yapay zekâ ajanını"),
    (OA, "en", R(r"IBM defines an AI agent"), "One source defines an AI agent"),
    (OA, None, BAG("IBM, What are AI agents"), "What are AI agents"),
    (OA, "tr", BAG("IBM"), "kaynak"), (OA, "en", BAG("IBM"), "source"),
    (None, "tr", BAG(r"(?:ibm\.com/think/topics/ai-agents|arxiv\.org/abs/2311\.09735)"), "kaynak sayfa"),
    (None, "en", BAG(r"(?:ibm\.com/think/topics/ai-agents|arxiv\.org/abs/2311\.09735)"), "source page"),
    (IS, "tr", BAG("RevenueBase"), "bir şirket veritabanı"), (IS, "en", BAG("RevenueBase"), "a company database"),
    (IS, "tr", BAG("Türkiye Yapay Zeka İnisiyatifi"), "Ulusal bir yapay zekâ girişimi"),
    (IS, "en", R(r"The (<a [^>]*>)Türkiye Artificial Intelligence Initiative</a> keeps a map of startups"), r"A national AI initiative keeps a \1map of startups</a>"),
    (IS, "tr", R(r"^İstanbul Kalkınma Ajansı yapay zekâ desteği veriyor mu\?$"), "Kalkınma ajansı yapay zekâ desteği veriyor mu?"),
    (IS, "en", R(r"^Does the Istanbul Development Agency support AI projects\?$"), "Does the development agency support AI projects?"),
    (IS, "tr", BAG("İstanbul Kalkınma Ajansı"), "bölgenin kalkınma ajansı"),
    (IS, "en", BAG("Istanbul Development Agency"), "regional development agency"),
    (YT, None, R(r"\bTÜİK, "), "resmî istatistik, "), (YT, "en", R(r"\bTurkStat, "), "official statistics, "),
    (YT, None, R(r"IAB Türkiye \+ Deloitte, "), "sektör araştırması, "), (YT, "en", R(r"IAB Turkey \+ Deloitte, "), "industry research, "),
    (YT, "tr", R(r"Kaynak notu: TÜİK satırları resmî istatistik\. Zaim Teknopark ve ASKON satırları"),
     "Kaynak notu: resmî istatistik satırları kamu verisi. Zaim Teknopark ve iş derneği satırları"),
    (YT, "tr", R(r"ASKON'un ana sayfa sayacı"), "Derneğin ana sayfa sayacı"),
    (YT, "en", R(r"Source note: the TurkStat rows are official statistics\. The Zaim Teknopark and ASKON rows"),
     "Source note: the official-statistics rows are public data. The Zaim Teknopark and business-association rows"),
    (YT, "en", R(r"ASKON's homepage counter"), "The association's homepage counter"),
    (YT, None, R(r"^ASKON$"), "Bir iş insanları derneği"), (YT, None, R(r"^2025 · askon\.org\.tr$"), "2025 · derneğin kendi sitesi"),
    (YT, None, R(r"^MarketsandMarkets · Grand View Research$"), "ticari araştırma şirketleri"),
]

# 4 · RAKİP / ÖLÇÜM FİRMALARI ANONİM (31-RECLA-NEDIR: SM akışın yönünü kontrol eder; rakip adı dikkati rakibe çevirir [TÜRETİLDİ]).
# Üç sayfada tek eşleme (sayfalar arası aynı harf); sayılar ve sonuçlar aynı. Çok firmalı ölçüm hücresi "N firma" olur (SAYFA_ISLEV).
VG = "m/vaka/recla-geo/index.html"
GA = "m/cevap/geo-araclari-ve-hizmetleri-karsilastirma/index.html"
FIRMA = [   # (desen gövdesi, harf) · uzun yazım önce
    (r"Semrush AI Visibility", "C"), (r"Otterly\.(?:AI|ai)", "B"), (r"Profound", "A"), (r"Semrush", "C"), (r"Peec AI", "D"),
    (r"Vayes Digital|Vayes", "E"), (r"Webtures", "F"), (r"Ahrefs", "G"), (r"Zeo Agency|Zeo", "H"), (r"Canva AI|Canva", "I"),
    (r"Reclaim\.ai", "J"), (r"Reco \(reco\.ai\)", "K"), (r"Rekla\.(?:AI|ai)", "L"), (r"Clients\.ai", "M"), (r"Relevance AI", "N")]
AJANS = [(r"ARGEO", "A"), (r"The Rank Collective", "B"), (r"Tasaahil", "C"), (r"Remova Tech", "D")]
SINIR_ON, SINIR_SON = r"(?<![\w.])", r"(?![\w])"
LL = "m/cevap/what-is-an-llm-and-how-do-chatgpt-and-claude-decide-which-companies-to-recommend/index.html"
RAKIP = [
    (LL, "tr", R(r"Rekla\.ai ile Reclaim\.ai'ı önerdi"), "Firma L ile Firma J'yi önerdi"),
    (LL, "tr", R(r"Rekla\.AI'a eşledi"), "Firma L'ye eşledi"),
    # Türkçe ek: "Semrush'ın" → "Firma C'nin"; İngilizce iyelik: "Semrush's" → "Firm C's"
    ((VG, GA), "tr", R(SINIR_ON + r"Semrush'ın AI Visibility paketi"), "Firma C'nin paketi"),
    ((VG, GA), "tr", R(SINIR_ON + r"Semrush'ın"), "Firma C'nin"),
    ((VG, GA), "en", R(SINIR_ON + r"Semrush's AI Visibility plan"), "Firm C's plan"),
    ((VG, GA), "en", R(SINIR_ON + r"Semrush's"), "Firm C's"),
]
for _d, _h in FIRMA:
    RAKIP.append(((VG, GA, LL), "tr", R(SINIR_ON + r"(?:" + _d + r")" + SINIR_SON), "Firma " + _h))
    RAKIP.append(((VG, GA, LL), "en", R(SINIR_ON + r"(?:" + _d + r")" + SINIR_SON), "Firm " + _h))
for _d, _h in AJANS:
    RAKIP.append((IS, "tr", R(SINIR_ON + _d + SINIR_SON), "Ajans " + _h))
    RAKIP.append((IS, "en", R(SINIR_ON + _d + SINIR_SON), "Agency " + _h))
OKUNDU_RAKIP = (r"(?:www\.)?(?:tryprofound\.com|otterly\.ai|semrush\.com|peec\.ai|argeo\.ai|therankcollective\.com|tasaahil\.com|"
                r"removatech\.com)[^<\s]*")
RAKIP += [((GA, IS), "tr", BAG(OKUNDU_RAKIP), "kaynak sayfa"), ((GA, IS), "en", BAG(OKUNDU_RAKIP), "source page"),
          (VG, "tr", R(r", yazımlar parantezde;"), ";"), (VG, "en", R(r", with the spellings in brackets;"), ";")]


def _firma_hucre(h):
    """100 soru tablosu: "Cevapta sayılan firmalar" hücresi adsız sayı olur (sonuç aynı)."""
    def say(m):
        ic = re.sub(r"<[^>]+>", "", m.group(2)).strip()
        if not ic or ic in ("—", "-") or "data-i18n" in m.group(2):   # "firma yok" hücresi aynen
            return m.group(0)
        return m.group(1) + f"{len([x for x in ic.split(',') if x.strip()])} firma" + m.group(3)
    h = re.sub(r'(<td data-etiket="Cevapta sayılan firmalar"><span>)((?:(?!</td>).)*?)(</span></td>)', say, h, flags=re.S)
    return re.sub(r'(?<= \()<span data-i18n="c\d+">yazımlar: </span>[^<]*\)', ")", h).replace(" ()", "")


SAYFA_ISLEV = {"rakip": {VG: _firma_hucre}}

KURALLAR = {"kaynak": KAYNAK, "rakip": RAKIP}
