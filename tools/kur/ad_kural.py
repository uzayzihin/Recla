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


# "okundu:" kaynak izi bağı (şef 9 Eki (a) mekanik): görünür yazı "kaynak"/"source", href aynı (kanıt düzeneği, Authenticity)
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
    (None, "tr", BAG(r"(?:ibm\.com/think/topics/ai-agents|arxiv\.org/abs/2311\.09735)"), "kaynak"),
    (None, "en", BAG(r"(?:ibm\.com/think/topics/ai-agents|arxiv\.org/abs/2311\.09735)"), "source"),
    (IS, "tr", BAG("RevenueBase"), "bir şirket veritabanı"), (IS, "en", BAG("RevenueBase"), "a company database"),
    (IS, "tr", BAG("Türkiye Yapay Zeka İnisiyatifi"), "Ulusal bir yapay zekâ girişimi"),
    (IS, "en", R(r"The (<a [^>]*>)Türkiye Artificial Intelligence Initiative</a> keeps a map of startups"), r"A national AI initiative keeps a \1map of startups</a>"),
    # şef 9 Eki: "İstanbul Kalkınma Ajansı yapay zekâ desteği veriyor mu?" SSS sorusu patronun arama cümlesi (I8Lbr9v6), kaynak değil konu → KALIR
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
    # şef 9 Eki: geo-araclari'nda dört araç "GEO ölçüm aracı" (harf aynı: A Profound · B Otterly.AI · C Semrush · D Peec AI); önce koşar
    (GA, "tr", R(SINIR_ON + r"Semrush'ın AI Visibility paketi"), "Ölçüm aracı C'nin paketi"), (GA, "tr", R(SINIR_ON + r"Semrush'ın"), "Ölçüm aracı C'nin"),
    (GA, "en", R(SINIR_ON + r"Semrush's AI Visibility plan"), "Measurement tool C's plan"), (GA, "en", R(SINIR_ON + r"Semrush's"), "Measurement tool C's"),
    (GA, "tr", R(SINIR_ON + r"(?:Semrush AI Visibility|Semrush)" + r"(?![\w])"), "Ölçüm aracı C"), (GA, "en", R(SINIR_ON + r"(?:Semrush AI Visibility|Semrush)(?![\w])"), "Measurement tool C"),
    (GA, "tr", R(SINIR_ON + r"Profound(?![\w])"), "Ölçüm aracı A"), (GA, "en", R(SINIR_ON + r"Profound(?![\w])"), "Measurement tool A"),
    (GA, "tr", R(SINIR_ON + r"Otterly\.(?:AI|ai)(?![\w])"), "Ölçüm aracı B"), (GA, "en", R(SINIR_ON + r"Otterly\.(?:AI|ai)(?![\w])"), "Measurement tool B"),
    (GA, "tr", R(SINIR_ON + r"Peec AI(?![\w])"), "Ölçüm aracı D"), (GA, "en", R(SINIR_ON + r"Peec AI(?![\w])"), "Measurement tool D"),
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
RAKIP += [((GA, IS), "tr", BAG(OKUNDU_RAKIP), "kaynak"), ((GA, IS), "en", BAG(OKUNDU_RAKIP), "source"),
          (VG, "tr", R(r", yazımlar parantezde;"), ";"), (VG, "en", R(r", with the spellings in brackets;"), ";")]

# şef 9 Eki (3): "Rekla" ad karışıklığı bulgusu anlamıyla kalsın; küçük harfli yazımlar da (reclaim.ai · recla.org)
RAKIP += [
    (LL, "tr", R(r"arama sonuçlarında reclaim\.ai ve recla\.org gibi başka adlar çıktı"),
     "arama sonuçlarında Firma J ve adı Recla'ya benzeyen başka bir site gibi başka adlar çıktı"),
    (LL, "en", R(r"its search results showed other names such as reclaim\.ai and recla\.org"),
     "its search results showed other names, such as Firm J and another site with a name close to Recla's"),
    (LL, "tr", R(r"Perplexity adı Firma L'ye eşledi"), "Perplexity adı, adı Recla'ya çok benzeyen Firma L'ye eşledi"),
    (LL, "en", R(r"Perplexity matched the name to Firm L\b"), "Perplexity matched the name to Firm L, whose name is very close to Recla's"),
]
ANON_TR, ANON_EN = "Firma adları anonimleştirildi.", "Firm names have been anonymised."
ANON_P = '<p class="aciklama"><span data-i18n="kanon">' + ANON_TR + "</span></p>"


def _anon_sozluk(h):
    import json
    i = h.find("var TR=")
    if i < 0:
        return h
    tr, son = json.JSONDecoder().raw_decode(h, i + len("var TR="))
    en, son_en = json.JSONDecoder().raw_decode(h, son + len(", EN="))
    tr["kanon"], en["kanon"] = ANON_TR, ANON_EN
    return h[:i + len("var TR=")] + json.dumps(tr, ensure_ascii=False) + ", EN=" + json.dumps(en, ensure_ascii=False) + h[son_en:]


def _anon_not(h, desenler):
    """şef 9 Eki (2): alıntıyı/tabloyu değiştirdiğimizi saklamayalım — her anonim blok sonunda tek satır not (TR+EN)."""
    n = 0
    for d in desenler:
        h, k = re.subn(d, lambda m: m.group(0) + ANON_P, h, count=1, flags=re.S)
        n += k
    return _anon_sozluk(h) if n else h


def _benzer_ad(h):   # marka tablosu "Öne sürülen başka ad": adı Recla'ya benzeyen firmalar (J · K · L) bulgusu harfte kaybolmasın
    def hucre(m):
        return re.sub(r"(Reclaim\.ai|Reco \(reco\.ai\)|Rekla\.(?:AI|ai))(?! \(adı)", r"\1 (adı Recla'ya benzer)", m.group(0))   # ad eşlemesinden önce koşar
    return re.sub(r'<td data-etiket="Öne sürülen başka ad">.*?</td>', hucre, h, flags=re.S)


def _firma_hucre(h):
    """100 soru tablosu: "Cevapta sayılan firmalar" hücresi adsız sayı olur (sonuç aynı)."""
    def say(m):
        ic = re.sub(r"<[^>]+>", "", m.group(2)).strip()
        if not ic or ic in ("—", "-") or "data-i18n" in m.group(2):   # "firma yok" hücresi aynen
            return m.group(0)
        return m.group(1) + f"{len([x for x in ic.split(',') if x.strip()])} firma" + m.group(3)
    h = re.sub(r'(<td data-etiket="Cevapta sayılan firmalar"><span>)((?:(?!</td>).)*?)(</span></td>)', say, h, flags=re.S)
    return re.sub(r'(?<= \()<span data-i18n="c\d+">yazımlar: </span>[^<]*\)', ")", h).replace(" ()", "")


def _vg(h):
    h = _benzer_ad(_firma_hucre(h))
    return _anon_not(h, [r'<table class="vaka-tablo genis" aria-labelledby="v-ad">.*?</table>',
                         r'<ol class="liste"><li data-kova="olcum" data-iz="#claude-100">.*?</ol>',
                         r'<table\b(?:(?!</table>).)*data-etiket="Cevapta sayılan firmalar".*?</table>'])


SAYFA_ISLEV = {"rakip": {VG: _vg, GA: lambda h: _anon_not(h, [r'<span data-i18n="c7">.*?</p>']),
                         IS: lambda h: _anon_not(h, [r'<span data-i18n="c7">.*?</p>']),
                         LL: lambda h: _anon_not(h, [r'<span data-i18n="c23">.*?</p>'])}}

# 1 · ARAÇ ADLARI (SM uhgWRc4g "no tool names no ai just what happens" · BjdAwbAU "Tools don't get paid, outcomes get paid."):
# görünür metinde ne olduğu söylenir, adı değil. İSTİSNA [TÜRETİLDİ]: yapay zekâ ürün adları (kalır, patronun arama dili) · kanal adları
# (Instagram, WhatsApp) · "Google ile devam et" · gizlilik/KVKK/koşullar veri işleyen bildirimi (yasa) · araç listesi betik adları
# ("adı gizli" kuralı, ayrı).
KART = [   # robots/araclar "Dış servis araçları ve sahipleri" kart başlığı: (eski TR, yeni TR, yeni EN)
    ("Places API · Google", "Harita arama servisi", "Map search service"),
    ("Gmail API · Google", "Posta kutusu bağlantısı", "Mailbox connection"),
    ("Trends ve otomatik tamamlama · Google", "Arama eğilimi verisi", "Search trend data"),
    ("Lighthouse · Google", "Hız ölçüm aracı", "Speed measurement tool"),
    ("Google Workspace (robot kimliği) · Google", "Robotun posta ve takvim hesabı", "The robot’s mail and calendar account"),
    ("Playwright · Microsoft", "Başsız tarayıcı", "Headless browser"),
    ("GitHub · GitHub (Microsoft)", "Kod deposu", "Code repository"),
    ("GitHub Actions · GitHub (Microsoft)", "Zamanlanmış görev servisi", "Scheduled job service"),
    ("Vercel · Vercel", "Site barındırma", "Site hosting"),
    ("Supabase · Supabase", "Veritabanı servisi", "Database service"),
    ("n8n · n8n GmbH", "Otomasyon akışı sunucusu", "Automation flow server"),
    ("Resend · Resend", "E-posta gönderim servisi", "Email sending service"),
    ("Cal.com · Cal.com", "Takvim ve randevu servisi", "Calendar and booking service"),
    ("Vapi · Vapi", "Sesli asistan servisi", "Voice assistant service"),
    ("Hunter · Hunter", "İletişim adresi bulma servisi", "Contact lookup service"),
    ("360dialog · 360dialog", "WhatsApp gönderim servisi", "WhatsApp sending service"),
    ("Baileys · açık kaynak topluluk", "WhatsApp bağlantı kütüphanesi", "WhatsApp connection library"),
    ("Fly.io · Fly.io", "Barındırma servisi", "Hosting service"),
    ("Stripe · Stripe", "Ödeme servisi", "Payment service"),
    ("Brave Search API · Brave", "Web arama servisi", "Web search service"),
    ("GoDaddy · GoDaddy", "Alan adı kaydı", "Domain registrar"),
    ("jsDelivr · jsDelivr", "Kütüphane dağıtım ağı", "Library delivery network"),
]
KART_EN = {"Trends ve otomatik tamamlama · Google": "Trends and autocomplete · Google",
           "Google Workspace (robot kimliği) · Google": "Google Workspace (robot identity) · Google",
           "Baileys · açık kaynak topluluk": "Baileys · open-source community"}
ARAC = []
for _e, _t, _n in KART:
    ARAC.append((A, "tr", R("^" + re.escape(_e) + "$"), _t))
    ARAC.append((A, "en", R("^" + re.escape(KART_EN.get(_e, _e)) + "$"), _n))
SI = "m/robots/sistemler/index.html"
KD = "m/robots/kadro/index.html"
HK = "m/hakkimizda/index.html"
LL_ = "m/cevap/istanbul-yapay-zeka-ajansi/index.html"
ARAC += [
    (A, "tr", R(r"komut satırı hesabı: GitHub, Supabase, Google Workspace"), "komut satırı hesabı: kod deposu, veritabanı, posta ve takvim"),
    (A, "en", R(r"command-line accounts: GitHub, Supabase, Google Workspace"), "command-line accounts: code repository, database, mail and calendar"),
    (KD, "tr", R(r"\bGitHub robotu\b"), "Kod deposu robotu"), (KD, "en", R(r"\bGitHub robot\b"), "Code repository robot"),
    # sistemler: otomasyon akışı adları (işlev adı) + dış servisler tablosu (sahip satırı) · AI üreticileri, Meta (kanal) ve Google kalır
    (SI, None, R(r"\bn8n:vapi-"), "akış:sesli-"),
    (SI, "tr", R(r"Cal\.com Booking"), "Takvim Randevusu"), (SI, "tr", R(r"→ Cal\.com boş saat"), "→ takvim boş saat"),
    (SI, "tr", R(r"\(Google Places BYO\)"), "(harita arama)"),
    (SI, "tr", R(r"\(Resend webhook\)"), "(e-posta olayı)"), (SI, "tr", R(r"Recla - Resend olayları"), "Recla - E-posta olayları"),
    (SI, "tr", R(r"\(Baileys webhook\)"), "(WhatsApp bağlantısı)"), (SI, "tr", R(r"\(Baileys\)"), "(WhatsApp bağlantısı)"),
    (SI, "tr", R(r"\bVapi\b"), "Sesli asistan"),
    (SI, "tr", R(r"^GitHub Actions iş akışları$"), "Zamanlanmış görev akışları"), (SI, "en", R(r"^GitHub Actions workflows$"), "Scheduled job workflows"),
]
for _e, _y in (("GitHub (Microsoft)", "Kod deposu"), ("Microsoft", "Tarayıcı sağlayıcısı"), ("Vercel", "Site barındırma"),
               ("Supabase", "Veritabanı servisi"), ("n8n GmbH", "Otomasyon akışı sunucusu"), ("Resend", "E-posta gönderim servisi"),
               ("Cal.com", "Takvim ve randevu servisi"), ("Hunter", "İletişim adresi bulma servisi"), ("360dialog", "WhatsApp gönderim servisi"),
               ("Fly.io", "Barındırma servisi"), ("Stripe", "Ödeme servisi"), ("Brave", "Web arama servisi"), ("GoDaddy", "Alan adı kaydı"),
               ("jsDelivr", "Kütüphane dağıtım ağı"), ("esm.sh", "Modül dağıtım ağı")):
    ARAC.append((SI, "tr", R("^" + re.escape(_e) + "$"), _y))
ARAC += [
    # araç listesi: görev/robot adlarında araç adı → işlev (dosya adları "adı gizli" kuralında, kur_magician.ad_kaldir)
    (AL, "tr", R(r"\bn8n\b"), "otomasyon akışı"), (AL, "tr", R(r"\bResend\b"), "e-posta servisi"),
    (AL, "tr", R(r"\bHunter\b"), "iletişim servisi"), (AL, "tr", R(r"\bStripe\b"), "ödeme servisi"),
    (AL, "tr", R(r"\bGitHub’dan\b"), "kod deposundan"), (AL, "tr", R(r"\bGitHub\b"), "kod deposu"),
    (AL, "tr", R(r"Otorite 3: semrush \+ edvido \+ ek dizinler"), "Otorite 3: SEO aracı + bir dizin sitesi + ek dizinler"),
    # cevap sayfaları · şef 9 Eki: ölçülmüş sorgu metni ve ondan gelen SSS sorusu patronun arama cümlesi (I8Lbr9v6 "Their words, not yours.")
    # → araç adı kuralı uygulanmaz (vaka 69. soru "n8n kurulum ücreti", geo-hizmeti SSS "n8n kurulum ücreti ne kadar?" birebir)
    (GH, "tr", R(r"Recla n8n kurulumunu"), "Recla otomasyon akışı kurulumunu"),
    (GH, "en", R(r"Recla doesn't sell n8n setup"), "Recla doesn't sell automation-flow setup"),
    (GH, "tr", R(r"n8n'in kendi fiyat sayfasına"), "Otomasyon aracının kendi fiyat sayfasına"),
    (GH, "en", R(r"According to n8n's own pricing page"), "According to the automation tool's own pricing page"),
    (GH, None, BAG(r"n8n (?:fiyatları|pricing)"), "fiyat sayfası"),
    (LL_, "tr", R(r"süreç otomasyonu ya da n8n kuran"), "süreç otomasyonu ya da otomasyon akışı kuran"),
    (LL_, "tr", R(r"süreç otomasyonu ya da n8n kurulumu"), "süreç otomasyonu ya da otomasyon akışı kurulumu"),
    (LL_, "en", R(r"process automation or n8n workflows"), "process automation or automation workflows"),
    (LL_, "en", R(r"process automation or n8n setup"), "process automation or automation-flow setup"),
    # Search Console = Google'ın site sahibi aracı (araç anlamında Google) → işlev adı; "Google tarafında/için" önde olduğundan "Google'ın" tekrar edilmez
    (None, "tr", R(r"\bSearch Console'daki"), "Google'ın site sahibi panelindeki"), (None, "tr", R(r"\bSearch Console'un"), "site sahibi panelinin"),
    (None, "en", R(r"\bin Search Console\b"), "in Google's site-owner console"), (None, "en", R(r"\bSearch Console's"), "the site-owner console's"),
    (MK, "tr", BAG(r"Google Ads'in dönüşüm ölçümü sayfası"), "Reklam platformunun dönüşüm ölçümü sayfası"),
    (MK, "en", BAG(r"Google Ads' page on conversion measurement"), "An ad platform's page on conversion measurement"),
    # hakkımızda altyapı satırları (veri işleyen bildirimi yalnız gizlilik/KVKK/koşullarda istisna; burada işlev adı) · AWS/Frankfurt kalır
    (HK, "tr", R(r"Vercel \(sayfalar"), "barındırma servisi (sayfalar"), (HK, "tr", R(r"; n8n self-host\)"), "; otomasyon akışları kendi kurulumumuzda)"),
    (HK, "tr", R(r"Supabase Postgres"), "Postgres veritabanı"), (HK, "tr", R(r"Resend altyapı"), "e-posta gönderim altyapısı"),
]


def _dosya_gizle(h):
    """sistemler: araç adı taşıyan dosya satırı (betik · göç · zamanlanmış akış) listeden çıkar, tablonun sonunda "adı gizli: N" satırı;
    tablo sayacı aynı (araç listesindeki "adı gizli" kuralıyla aynı ilke)."""
    rx = R(r'<tr><td><code class="m-kod">[^<]*(?:n8n|hunter|resend|vercel|supabase|gmail|github|stripe|vapi|calcom|lighthouse)'
           r'[^<]*</code></td><td>[^<]*</td></tr>', re.I)   # yalnız dosya adı (kod biçimli) satırı; akış ve servis adları metin kuralında
    def tablo(m):
        g, n = rx.subn("", m.group(0))
        return g.replace("</tbody>", f"<tr><td>adı gizli: {n}</td><td></td></tr></tbody>", 1) if n else m.group(0)
    return re.sub(r'<table class="lt">(?:(?!</table>).)*</table>', tablo, h, flags=re.S)


SAYFA_ISLEV["arac"] = {SI: _dosya_gizle}

# SM yazarı 9 Eki (şef kararı (b)), birebir: plan-anlik/20261009-SM-APP-E/atif-cumleleri-SM-SONRA.md — değişen 6 değer; KABUL edilenler
# yukarıdaki mekanik kurallarla kalır. Anahtarın tam değeri (görünür span + TR/EN sözlük); href'ler aynı.
_A = ' target="_blank" rel="noopener"'
_HBR = '<a href="https://hbr.org/2011/03/the-short-life-of-online-sales-leads"' + _A + '>'
_ADS = '<a href="https://support.google.com/google-ads/answer/1722022?hl=tr"' + _A + '>'
_IBM = '<a href="https://www.ibm.com/think/topics/ai-agents"' + _A + '>'
_ANT = '<a href="https://www.anthropic.com/engineering/building-effective-agents"' + _A + '>'
_TAI = '<a href="https://turkiye.ai/girisimler/"' + _A + '>'
SM_ATIF = {
    KI: {"c15": ("Gelen alıcıya hızlı dönüş. 2011'de yayımlanan bir yönetim araştırması, şirketlerin çoğunun çevrim içi gelen adaya yeterince hızlı dönmediğini yazıyor (" + _HBR + "araştırma</a>).",
                 "Fast replies to incoming customers. Management research published in 2011 reports that most companies do not respond to online leads nearly fast enough (" + _HBR + "study</a>).")},
    MK: {"c14": ("Geç dönüşün bedeli yalnız Recla'nın iddiası değil: " + _HBR + "2011'de bir yönetim dergisinde yayımlanan bir çalışma</a>, şirketlerin çoğunun internetten gelen talebe yeterince hızlı dönmediğini ve bu yüzden fırsat kaçırdığını anlatıyor. Çalışma eski ve Türkiye'deki işletmeler için ayrıca ölçülmedi. Kaçağın ikinci saklandığı yer ölçümün kendisi: hangi tıklamanın aramaya dönüştüğü ölçülmüyorsa kayıp görünmez. " + _ADS + "Reklam platformunun dönüşüm ölçümü sayfası</a> bu ölçümün hangi anahtar kelimenin, reklamın ve kampanyanın değerli alıcı hareketi getirdiğini gösterdiğini yazar.",
                 "The cost of calling back late isn't only Recla's claim: " + _HBR + "a study published in a management journal in 2011</a> describes how most companies fail to respond quickly enough to inquiries coming in online, and miss opportunities because of it. The study is old and was not measured separately for businesses in Türkiye. The second place a leak hides is measurement itself: if nobody measures which click turned into a call, the loss stays invisible. " + _ADS + "An ad platform's page on conversion measurement</a> explains that this measurement shows which keywords, ads and campaigns bring valuable customer actions.")},
    SO: {"c43": ("Takibin iki ölçüsü var: ne kadar hızlı dönüldüğü ve nerede durulduğu. 2011'de yayımlanan bir yönetim araştırması, şirketlerin çoğunun çevrim içi gelen adaya yeterince hızlı dönmediğini yazıyor (" + _HBR + "araştırma</a>); bu, hızlı dönüşün önemini gösterir, yapay zekânın onu tek başına çözdüğünü değil. Recla'nın teşhis formunda kural yazılı: formu dolduran kişiyi bir insan bir kez arar.",
                 "Follow-up has two measures: how fast you get back and where you stop. Management research published in 2011 reports that most companies do not respond to online leads nearly fast enough (" + _HBR + "study</a>); that shows why fast replies matter, not that AI alone solves it. Recla's diagnosis form states the rule: a person calls whoever fills in the form once.")},
    OA: {"c12": ("Teknik tarafta iki yapı var. Bir teknoloji şirketinin tanımına göre yapay zekâ ajanı, eldeki araçlarla iş akışı tasarlayarak görevi kendi başına yapan sistemdir (" + _IBM + "tanım</a>). Bir yapay zekâ şirketi ise önceden yazılmış adımlarla ilerleyen iş akışını, adımlarını kendisi seçen ajandan ayırıyor ve en basit çözümle başlamayı öneriyor (" + _ANT + "ajan rehberi</a>).",
                 "On the technical side there are two structures. By one technology company's definition, an AI agent is a system that autonomously performs tasks by designing workflows with available tools (" + _IBM + "definition</a>). An AI company distinguishes a workflow that follows predefined steps from an agent that chooses its own, and recommends starting with the simplest solution (" + _ANT + "guide to agents</a>)."),
         "c39": ("Eldeki araçlarla kendi iş akışını kurup görevi kendi başına yapan sistem (" + _IBM + "tanım</a>). Önceden yazılmış adımları izleyen iş akışından farkı, adımları kendisinin seçmesidir (" + _ANT + "bir yapay zekâ şirketinin ajan rehberi</a>).",
                 "A system that builds its own workflow with the tools at hand and performs the task by itself (" + _IBM + "definition</a>). Unlike a workflow that follows predefined steps, it chooses its own steps (" + _ANT + "an AI company's guide to agents</a>).")},
    IS: {"c32": ("Ulusal bir yapay zekâ topluluğu bir " + _TAI + "girişim haritası</a> tutuyor. Recla, bu haritada olup olmadığını henüz kontrol etmedi.",
                 "A national AI community keeps a " + _TAI + "map of startups</a>. Recla has not yet checked whether it is on it.")},
    YT: {"k85": ("Kaynak notu: resmî istatistik satırları kamu verisi. Zaim Teknopark ve iş derneği satırları kurumların kendi beyanı. Zaim Teknopark satırı teknoparkın kendi sitesinden 23 Eylül 2026'da ölçüldü; firma sayısı orada yayımlanmıyor, bu yüzden satırda sayı yerine \"ölçülemedi\" yazıyor, başka bir kaynaktan sayı alınmadı. Derneğin ana sayfa sayacı 14.000+ üye ve 20.000+ üye işletme diyor, \"Hakkımızda\" sayfası 15 bin üye diyor, iki sayı tutmuyor. Dijital reklam satırı sektör tahmini, 2025 raporu henüz yayımlanmadı. Yapay zekâ ajanı satırı ticari araştırma şirketlerinin tahmini; yalnız 2030 bandı alındı, sonrası açılıyor.",
                 "Source note: the official-statistics rows are public data. The Zaim Teknopark and business-association rows are the institutions' own statements. The Zaim Teknopark row was measured on the technopark's own website on 23 September 2026; its company count is not published there, so the row says \"could not be measured\" instead of a number, and no figure was taken from any other source. The association's homepage counter says 14,000+ members and 20,000+ member businesses while its About page says 15,000 members, and the two don't match. The digital ad row is an industry estimate; the 2025 report isn't out yet. The AI agents row is commercial research firms' estimate; only the 2030 band was taken, later forecasts diverge.")},
}

# bağımsız denetim 3180c679 · şef kararı 9 Eki: kurum KAYNAK/ATIF olarak anılıyorsa adsız; konu/ürün/patronun kelimesi olarak kalır
LT = "m/cevap/llms-txt-nasil-olusturulur-schema-ve-sss-ile-teknik-geo/index.html"
CC = "m/cevap/chatgpt-claude-gemini-perplexity-de-nasil-gorunurum/index.html"
KAYNAK += [
    (SO, "tr", R(r"Anthropic'in ajan rehberi en basit"), "Bir yapay zekâ şirketinin ajan rehberi en basit"),
    (SO, "en", R(r"Anthropic's guide to agents recommends"), "An AI company's guide to agents recommends"),
    (SO, "tr", BAG("Anthropic, Building effective agents"), "rehber"), (SO, "en", BAG("Anthropic, Building effective agents"), "guide"),
    (LT, "tr", BAG("(?:OpenAI belgesi|Anthropic sayfası|Perplexity belgesi)"), "platformun belgesi"),
    (CC, "tr", BAG("Anthropic'in yardım sayfasına"), "Claude'un yardım sayfasına"), (CC, "en", BAG("Anthropic's help page"), "Claude's help page"),
    (CC, "tr", R(r"Anthropic üçünün de\b"), "Sayfa üçünün de"),   # robots.txt kod sarmalıyla ayrı parça olabilir (CC, "en", R(r"Anthropic writes that all three"), "The page says that all three"),
    (CC, "tr", R(r"Anthropic bunları kapatmanın"), "Claude'un yardım sayfası bunları kapatmanın"),
    (CC, "en", R(r"Anthropic writes that blocking them"), "Claude's help page says that blocking them"),
    (KI, "tr", BAG("Google İşletme Profili Yardım"), "platformun yardım sayfası"), (KI, "en", BAG("Google Business Profile Help"), "the platform's help page"),
]
ARAC_HK = [   # hakkımızda altyapı (araç adı kuralı; yasal istisna yalnız KVKK/gizlilik veri işleyen bildirimi)
    ("m/hakkimizda/index.html", "tr", R(r"Amazon Web Services \(AWS EC2 · Frankfurt / Almanya"), "bulut sunucu (Frankfurt / Almanya"),
    ("m/hakkimizda/index.html", "tr", R(r"Postgres veritabanı \(AWS eu-central-1 · Frankfurt"), "Postgres veritabanı (bulut · Frankfurt"),
    ("m/hakkimizda/index.html", "tr", R(r"Anthropic Claude API \(Recla’nın beyni\)"), "yapay zekâ modeli (Recla’nın beyni)"),
]
ARAC += ARAC_HK

# 5 · KULLANICI KESİN KURALI 9 Eki (birebir: "biz musterilerimize musteri demeyecektik · musterilerimiz musterilerine musteri diyorsa biz de
# diyebiliriz"; patron dili ölçümü müşteri 154 · alıcı 0): patronun müşterisi anlamındaki "alıcı" → "müşteri" (çekim ekleri ünlü uyumuyla:
# a→e · ı→i · o→ö · u→ü; alıcıyı→müşteriyi, alıcınla→müşterinle). Recla'nın KENDİ iş ortağı "iş ortağı" kalır. İSTİSNA: İYS/ileti alıcısı
# (yasal "alıcı" = mesajı alan) ve bağlamı belirsiz denetçi satırı ("alıcının bölg…", SM'ye soruldu). "kalıcı/satıcı" alt dizeleri dokunulmaz.
_UYUM = str.maketrans("aıou", "eiöü")


def _musteri(m):
    w = m.group(0)
    return ("Müşteri" if w[0] == "A" else "müşteri") + w[5:].translate(_UYUM)


MUSTERI = [
    (None, "tr", R(r"(?<![A-Za-zçğıöşüÇĞİÖŞÜ])[Aa]lıcı[a-zçğıöşü]*(?![A-Za-zçğıöşüÇĞİÖŞÜ])(?!\s+İYS)(?<!alıcısında)(?! bölg)"), _musteri),
    (None, "en", R(r"\b([Bb])uyer(s?)\b"), lambda m: ("Customer" if m.group(1) == "B" else "customer") + m.group(2)),
]

KURALLAR = {"kaynak": KAYNAK, "rakip": RAKIP, "arac": ARAC, "musteri": MUSTERI}
# SM_ATIF tam değerleri kurallardan SONRA yazılır → müşteri kuralı onlara da uygulanır (TR: alıcı→müşteri, EN: buyer→customer)
SM_ATIF = {_s: {_k: (MUSTERI[0][2].sub(MUSTERI[0][3], _t), MUSTERI[1][2].sub(MUSTERI[1][3], _e)) for _k, (_t, _e) in _v.items()}
           for _s, _v in SM_ATIF.items()}
