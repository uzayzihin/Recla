#!/usr/bin/env python3
# TEK TAM · açık PR #134 (copy/iki-soz-duzelt a8ddae46) sayfa metinleri: PR yalnız üreticiyi (kur_cerceve) değiştiriyor; tek-son'da
# /hakkimizda · /kosullar · /gizlilik canlı (L2) tabanlı ve EN katmanlı (data-tr/data-en). Bu betik PR'ın TR sözlerini (kur_cerceve.py
# HAK/KOS/GIZ değişimleri, birebir) sayfaya düz metin olarak yazar, en-ceviri.json'da eski anahtarı yenisiyle değiştirir; kur_en sarar.
# /kvkk ve /gizlilik işleyen tabloları O25 kur_hukuk bölgesinden (Gemini satırı orada zaten var) → PR'ın KVKK_DEGIS'i gerekmez.
#   python3 tools/kur/tek_134.py   (tekrar koşturulabilir: eski metin yoksa dokunmaz)
import json, pathlib, re, html
K = pathlib.Path(__file__).resolve().parents[2]
GEM_TR = ("Recla uygulamasındaki yapay zekâ bugün Google Gemini'nin ücretsiz kotasıyla çalışır. Google'ın koşullarına göre bu kotada "
          "gönderilen içerik Google'ın ürünlerini geliştirmek için kullanılabilir ve insan inceleyiciler tarafından okunabilir; Google bu kotaya "
          "gizli ya da kişisel bilgi gönderilmemesini ister.")
GEM_EN = ("The AI in the Recla app runs today on Google Gemini's free tier. Under Google's terms, content sent on this tier may be used to "
          "improve Google's products and may be read by human reviewers; Google asks that no confidential or personal information be sent on this tier.")
# (sayfa, eski öğe deseni, yeni düz HTML, [(eski TR anahtarı | None, yeni TR, EN)])
DEGIS = [
 ("gizlilik.html", r'<li><b data-tr="Recla beyni eğitmek:"[^>]*>Recla beyni eğitmek:</b> <span data-tr="HAYIR\. Verileriniz Anthropic[^"]*"[^>]*>[^<]*</span></li>',
  '<li><b>Yapay zekâ:</b> ' + GEM_TR + '</li>',
  [("Recla beyni eğitmek:", "Yapay zekâ:", "AI:"),
   ('HAYIR. Verileriniz Anthropic Claude\'a giderek model eğitiminde kullanılmaz. Anthropic API "no training" modunda çağrılır', GEM_TR, GEM_EN)]),
 ("kosullar.html", r'<li data-tr="Recla, Anthropic&#x27;in Claude API&#x27;sini kullanır"[^>]*>[^<]*</li>',
  "<li>Recla uygulamasındaki yapay zekâ bugün Google Gemini'yle çalışır; Anthropic Claude uygulamada yalnız yedek yoldur ve bugün kapalıdır</li>",
  [("Recla, Anthropic'in Claude API'sini kullanır",
    "Recla uygulamasındaki yapay zekâ bugün Google Gemini'yle çalışır; Anthropic Claude uygulamada yalnız yedek yoldur ve bugün kapalıdır",
    "The AI in the Recla app runs today on Google Gemini; in the app, Anthropic Claude is only a fallback path and is switched off today")]),
 ("kosullar.html", r'<li data-tr="3\. taraf servis kesintilerinden \(Anthropic, Resend, Meta\)[^"]*"[^>]*>[^<]*</li>',
  "<li>3. taraf servis kesintilerinden (Google, Anthropic, Resend, Meta) sorumlu değiliz, ama yedek planlarımız var</li>",
  [("3. taraf servis kesintilerinden (Anthropic, Resend, Meta) sorumlu değiliz, ama yedek planlarımız var",
    "3. taraf servis kesintilerinden (Google, Anthropic, Resend, Meta) sorumlu değiliz, ama yedek planlarımız var",
    "We are not responsible for third-party service outages (Google, Anthropic, Resend, Meta), but we have backup plans")]),
 ("kosullar.html", r'<li data-tr="Recla&#x27;nın AI eğitimi için verileriniz kullanılmaz[^"]*"[^>]*>[^<]*</li>',
  "<li>" + GEM_TR + "</li>",
  [('Recla\'nın AI eğitimi için verileriniz kullanılmaz (Anthropic "no training" modunda)', GEM_TR, GEM_EN)]),
 ("hakkimizda.html", r'<li><b data-tr="AI:" data-en="AI:">AI:</b> <span data-tr="Anthropic Claude API \(Recla’nın beyni\)"[^>]*>[^<]*</span></li>',
  '<li><b>Yapay zekâ:</b> Google Gemini (Recla uygulaması, bugün ücretsiz kota) · Anthropic Claude (siteyi ve kodu yazan robotlar; uygulamada yalnız yedek yol, bugün kapalı). Ayrıntısı <a href="/gizlilik">gizlilik metninde</a>.</li>',
  [("AI:", "Yapay zekâ:", "AI:"),
   ("Anthropic Claude API (Recla’nın beyni)", "Google Gemini (Recla uygulaması, bugün ücretsiz kota) · Anthropic Claude (siteyi ve kodu yazan robotlar; uygulamada yalnız yedek yol, bugün kapalı). Ayrıntısı",
    "Google Gemini (the Recla app, free tier today) · Anthropic Claude (the robots that write the site and the code; in the app only a fallback path, switched off today). Details in the"),
   (None, "gizlilik metninde", "privacy notice")]),
 ("hakkimizda.html", r'<p data-tr="Altyapı trafiği hiçbir kişisel hesabın[^"]*"[^>]*>[^<]*</p>',
  "<p>Recla.app, PCS Yazılım Organizasyon Ltd. Şti. tüzel kişiliği altında çalışır. Hesapların bugünkü durumu: veritabanı şirketin hesabında; "
  "sitenin kodu (GitHub), sitenin yayını ve uygulamanın yapay zekâ hizmeti (Google Gemini) kurucunun kişisel hesaplarında.</p>",
  [("Altyapı trafiği hiçbir kişisel hesabın üzerinden geçmez. Recla.app, PCS Yazılım Organizasyon Ltd. Şti. tüzel kişiliği altında çalışır.",
    "Recla.app, PCS Yazılım Organizasyon Ltd. Şti. tüzel kişiliği altında çalışır. Hesapların bugünkü durumu: veritabanı şirketin hesabında; "
    "sitenin kodu (GitHub), sitenin yayını ve uygulamanın yapay zekâ hizmeti (Google Gemini) kurucunun kişisel hesaplarında.",
    "Recla.app operates under the legal entity of PCS Yazılım Organizasyon Ltd. Şti. Accounts today: the database is in the company's account; "
    "the site's code (GitHub), the site's hosting and the app's AI service (Google Gemini) are in the founder's personal accounts.")]),
]
def main():
    sozluk_yol = K / "tools/kur/parca/en-ceviri.json"; d = json.loads(sozluk_yol.read_text(encoding="utf-8")); n = 0
    for rel, desen, yeni, anahtar in DEGIS:
        p = K / rel; s = p.read_text(encoding="utf-8")
        s2, k = re.subn(desen, lambda m: yeni, s)
        if k > 1: raise SystemExit("%s: eski öğe %d kez (1 beklenir)" % (rel, k))
        if k: p.write_text(s2, encoding="utf-8"); n += 1
        m = d.setdefault(rel, {})
        for eski, tr, en in anahtar:
            if eski and eski in m and eski != tr and eski not in html.unescape(s2):   # eski söz sayfada kalmadıysa anahtarı da kalmaz
                del m[eski]
            m[tr] = en
    sozluk_yol.write_text(json.dumps(d, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    print("tek_134: değişen öğe", n)
if __name__ == "__main__":
    main()
