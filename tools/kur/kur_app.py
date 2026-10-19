#!/usr/bin/env python3
"""Magician K5 · ADIM 4 · /app/ = claude.ai mobil web kabuğu (giriş sonrası), Recla metniyle.

Düzen kaynağı (ölçüldü, 7 Eki): Bilinc/orkestra/plan-anlik/20261007-MAGICIAN-K5/adim0/oturumlu/*.json + ekranlar
(yeni sohbet · çekmece · sohbet · projeler + profil sayfası) ve claude.ai CSS jetonları (açık/koyu; WebKit'te çözüldü).
Metin kuralı: her görünür metin ya canlı /app'te (main 4b5f27f8, canlıyla md5 eşit) birebir var ya da kullanıcının
7 Eki videosunda söylediği karşılık (KULLANICI listesi, plan D3 "K"). Başka metin yok; bulunamayan → DUR.
Yazı tipi: sistem fontu, iOS sabit boyları (kullanıcı kararı, DUR-ONAR). Anthropic/Claude adı ve logosu 0.
Kullanım: python3 tools/kur/kur_app.py --zorla [--sina]
KİLİT (şef 8 Eki, devir öncesi): /app 8 Eki'den beri m/app/index.html + assets/magician-app.* üzerinde ELLE tutuluyor (K7); bu betik bayat,
çalıştırılırsa K7 işlerini siler. --zorla olmadan hiçbir kipte çalışmaz, yazma 0 (bkz Bilinc/orkestra/plan-anlik/20261008-APP-HIZMET-PROTOTIP-SONUC.md Tur 30).
"""
import html
import re
import sys
from pathlib import Path

KOK = Path(__file__).resolve().parents[2]
KAYNAK = KOK / "tools" / "kur" / "kaynak" / "app-main-4b5f27f8.html"   # canlı recla.app/app (md5 f1115416…)
HEDEF = KOK / "m" / "app" / "index.html"
SITE = KOK / "tools" / "kur" / "kaynak" / "index-main-4b5f27f8.html"   # canlı recla.app ana sayfa (teşhis satırının adı buradan)
# "müşteri" görünür 0 (hafıza musteri-kelimesi-yok; şef 7 Eki 22:3x: kural canlıdaki kullanımdan önce gelir) → canlı ana sayfanın birebir sözü
SITE_SOZ = {"İş ortağı", "Alıcı Kaçağı Teşhisi"}

# Kullanıcının 7 Eki 04:00-04:09 videosunda claude.ai yuvaları için söylediği karşılıklar (plan D3, "K" işaretli olanlar)
KULLANICI = {
    "Projeler": "“projects yaziyor ya, Recla fabrikasindan konumlandirilmis pre set projects olacak”",
    "Raporlar": "“artifact e girince raporlar görecekler”",
    "Robots": "“bu recents yazan yerde robots yazacak”",
    "More robots": "“more models yerine more robots”",
    "Engine": "“effort yerinde engine lar olacak”",
    "Prospect robotu": "“prospect robotu secili olacak fable 5.1 yerine”",
    "Background tasks": "“bacground tasks olacak yine”",
    "Website": "“devices yazan yerde Website yanında … google business gibi”",
    "Google Business": "“mesela google business gibi”",
    "MONEY IN engine": "“Recla yazisi olacak altinda da kucuk MONEY IN engine yazabilir” (iki menü anlaşması; canlı dal index.html pb2 markası birebir)",
    "Aktif İşler": "“Son Sohbet tabirini istemiyorum, onun yerine Aktif İşler olabilir.” (28 Eyl 06:50; hafıza recla-beyni-tasarim-dili)",
}


# Projeler = fabrika evreleri (yerleştirme tarifi §2; sıra EVRE-SIRASI-SONUC §5, Lead bul ilk). Ad: fişin Türkçe evre adları.
# sm/aa: ESLEME-SONUC satırları (tarif §2 sütunları); adlar çalışma anında fabrika/SM|AA/hat-govde.json "ad" alanından (elle yazılmaz).
# hazir: canlı /app'te abonenin işletmesi için kurulu ölçüldü (Lead bul CA:6439 · Outreach CA:5859 · Ödev CA:7269). 7 Eki 22:2x ölçümü
# öbürleri için YOK: Prototip (lead başına akış yok, "prototip" yalnız yorum) · Görüşme (Recla yapmaz, yalnız booked) · Ödeme (Stripe yalnız Recla
# aboneliği; sold_amount_tl elle) · Teslim (onboarding abonenin Recla'ya girişi) · Upsell (haftalık rapor Recla→abone). fabrika recla.durum: hepsi
# "ölçülmedi"; launchd app.recla.* + Robotlar/ = Recla'nın kendi iç işi, abonede kurulu değil → durum basılmaz.
# basari: achievement = canlı statusLabel (CA:6439) sözü; para türü olmayan evrede boş.
EVRELER = [
    ("Lead bul", ["R001", "R011", "R013", "R016"], ["A005", "A013", "A021", "A024", "A015"], True, ["yeni", "sıcak"]),
    ("Prototip", ["R003", "R015", "R047"], ["A038", "A044"], False, []),
    ("Outreach", ["R005", "R017", "R019", "R020"], ["A055", "A080", "A064", "A228", "A230"], True, ["cevap geldi", "randevu"]),
    ("Ödev", ["R024", "R022", "R127", "R025"], ["A354", "A078", "A079", "A239", "A083"], True, []),   # canlı /app lead eylemi "🔬 Araştır" (CA:6684 · :7066 · :7269: site · sosyal · yorum araştırması) = R024/A354; 7 Eki 22:2x ölçüm
    ("Görüşme", ["R027", "R046", "R050", "R051"], ["A119", "A120", "A130"], False, ["randevu"]),
    ("Ödeme", ["R052", "R053"], ["A130", "A198", "A201", "A203", "A205"], False, ["kazanıldı"]),
    ("Teslim", ["R054", "R057", "R059"], ["A135", "A201", "A202", "A131", "A302", "A353"], False, []),
    ("Upsell", ["R121", "R122", "R124", "R145"], ["A343", "A157", "A353", "A196", "A051", "A136"], False, ["kazanıldı"]),
]
DERS = {ad: "fiş 20261007-2038 / EVRE-SIRASI-SONUC §5 evre adı" for ad, *_ in EVRELER}
FABRIKA = KOK.parents[1] / "Bilinc" / "motor-ders" / "fabrika"


def fabrika_adlari():
    import json
    ad = {}
    for hat in ("SM", "AA"):
        for r in json.loads((FABRIKA / hat / "hat-govde.json").read_text(encoding="utf-8"))["robotlar"]:
            ad[r["id"]] = r["ad"]
    return ad


class Dur(Exception):
    pass


def canli_metinler(t):
    govde = re.sub(r"<script\b.*?</script>|<style\b.*?</style>", "", t, flags=re.S)
    m = {html.unescape(x).strip() for x in re.sub(r"<[^>]+>", "\n", govde).split("\n") if x.strip()}
    m |= {html.unescape(x) for x in re.findall(r'(?:placeholder|aria-label)="([^"]*)"', t)}
    bet = "".join(re.findall(r"<script\b[^>]*>(.*?)</script>", t, re.S))
    m |= set(re.findall(r'"([^"\n]{2,80})"', bet))   # betikteki dizgeler
    m |= {x.replace("\\'", "'") for x in re.findall(r"'((?:[^'\\\n]|\\.){2,200})'", bet)}   # tek tırnaklı (giriş kapısı · sistem kataloğu)
    m |= {x.strip() for x in re.findall(r">([^<>`$]{2,200})<", bet) if x.strip()}            # şablon içi metin parçaları
    return m


def canli_kapi(t):
    """RC_GIRIS_EKRANLARI nesnesini canlı kaynaktan ayrıştırır: anahtar → (başlık, özet, [(madde, açıklama)])."""
    g = re.search(r"const RC_GIRIS_EKRANLARI = \{(.*?)\n\};", t, re.S).group(1)
    s = lambda x: x.replace("\\'", "'")
    kapi = {}
    for m in re.finditer(r"\n  (\w+): \{\n    baslik: '((?:[^'\\]|\\.)*)',\n    ozet: '((?:[^'\\]|\\.)*)',\n    maddeler: \[(.*?)\],\n  \}", g, re.S):
        kapi[m.group(1)] = (s(m.group(2)), s(m.group(3)), [(s(a), s(b)) for a, b in re.findall(r"\['((?:[^'\\]|\\.)*)', '((?:[^'\\]|\\.)*)'\]", m.group(4))])
    for k in ("sistemler", "rapor", "onay", "musteri"):
        if k not in kapi:
            raise Dur(f"canlı giriş kapısı yok: {k}")
    return kapi


def canli_katalog(t):
    g = re.search(r"const catalog = \[(.*?)\];", t, re.S).group(1)
    return re.findall(r"name: '([^']+)', desc: '([^']+)'", g)


def bas(t):
    global KAPI, KATALOG
    KAPI, KATALOG = canli_kapi(t), canli_katalog(t)
    var = canli_metinler(t)
    kullanilan = []

    fab = fabrika_adlari()

    def kaynakta(x):
        """canlı kaynakta tırnak/etiket sınırları arasında birebir (tek tırnaklı dizgede kesme işareti \\' yazılır)"""
        for c in {x, x.replace("'", "\\'"), html.escape(x, quote=False)}:
            if re.search(r"[\"'`>]\s*" + re.escape(c) + r"\s*[\"'`<]", t):
                return True
        return False

    def M(x):
        """Görünür metin: canlı /app'te birebir ya da kullanıcı listesinde ya da ders evre adı / fabrika özel adı; değilse DUR."""
        if x in SITE_SOZ:
            if not re.search(r"[>\"'`\s]" + re.escape(x) + r"[\s<\"'`.,]", SITE.read_text(encoding="utf-8")):   # söz birebir (cümle içinde de)
                raise Dur(f"canlı ana sayfada yok: {x!r}")
        elif x not in var and x not in KULLANICI and x not in DERS and x not in fab.values() and not kaynakta(x):
            raise Dur(f"metin canlı /app'te yok: {x!r}")
        kullanilan.append(x)
        return html.escape(x)

    ik = {   # kendi çizimimiz (24×24 ızgara, 1.5 çizgi); referans simgelerinin yerini tutar
        "kenar": '<svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><rect x="2.75" y="3.75" width="14.5" height="12.5" rx="2.5" fill="none" stroke="currentColor" stroke-width="1.4"/><path d="M7.5 4v12" stroke="currentColor" stroke-width="1.4"/></svg>',
        "kapat": '<svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><path d="m5 5 10 10M15 5 5 15" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg>',
        "ara": '<svg width="18" height="18" viewBox="0 0 20 20" aria-hidden="true"><circle cx="8.5" cy="8.5" r="5.75" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="m13 13 4.5 4.5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>',
        "arti": '<svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><path d="M10 4v12M4 10h12" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>',
        "proje": '<svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><path d="M3.5 6.5h13v9a1.5 1.5 0 0 1-1.5 1.5H5a1.5 1.5 0 0 1-1.5-1.5zM5 4h10M6.5 2h7" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/></svg>',
        "rapor": '<svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><path d="M5 2.75h6.5L15 6.25V17.25H5z" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/><path d="M7.5 10h5M7.5 13h5" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg>',
        "sistem": '<svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><path d="m7 6-4 4 4 4M13 6l4 4-4 4" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
        "onay": '<svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="7.25" fill="none" stroke="currentColor" stroke-width="1.4"/><path d="M10 6v4l2.5 2" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg>',
        "bag": '<svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><path d="M8.5 11.5a3 3 0 0 0 4.24 0l2.5-2.5a3 3 0 0 0-4.24-4.24l-.75.75M11.5 8.5a3 3 0 0 0-4.24 0l-2.5 2.5a3 3 0 0 0 4.24 4.24l.75-.75" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg>',
        "musteri": '<svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="7" r="3.25" fill="none" stroke="currentColor" stroke-width="1.4"/><path d="M3.75 17c.6-3.3 3.1-5 6.25-5s5.65 1.7 6.25 5" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg>',
        "sohbet": '<svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><path d="M3.5 9.5a6.5 6 0 1 1 3 5.1L3.5 16l.9-3a6 6 0 0 1-.9-3.5z" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/></svg>',
        "kod": '<svg width="18" height="18" viewBox="0 0 20 20" aria-hidden="true"><path d="m7 6-4 4 4 4M13 6l4 4-4 4" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>',
        "asagi": '<svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true"><path d="m4 6 4 4 4-4" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
        "uygulama": '<svg width="18" height="18" viewBox="0 0 20 20" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="1.4"><rect x="3" y="3" width="5.5" height="5.5" rx="1.5"/><rect x="11.5" y="3" width="5.5" height="5.5" rx="1.5"/><rect x="3" y="11.5" width="5.5" height="5.5" rx="1.5"/><rect x="11.5" y="11.5" width="5.5" height="5.5" rx="1.5"/></g></svg>',
        "mikrofon": '<svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><rect x="7.25" y="2.75" width="5.5" height="9.5" rx="2.75" fill="none" stroke="currentColor" stroke-width="1.4"/><path d="M4.5 9.5a5.5 5.5 0 0 0 11 0M10 15v2.5" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg>',
        "gonder": '<svg width="18" height="18" viewBox="0 0 20 20" aria-hidden="true"><path d="M10 16V4M5 9l5-5 5 5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
        "nokta3": '<svg width="18" height="18" viewBox="0 0 20 20" aria-hidden="true"><g fill="currentColor"><circle cx="10" cy="4.5" r="1.4"/><circle cx="10" cy="10" r="1.4"/><circle cx="10" cy="15.5" r="1.4"/></g></svg>',
        "sirala": '<svg width="18" height="18" viewBox="0 0 20 20" aria-hidden="true"><path d="M6.5 15.5V4.5M3.5 7.5l3-3 3 3M13.5 4.5v11M10.5 12.5l3 3 3-3" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
        "tik": '<svg width="18" height="18" viewBox="0 0 20 20" aria-hidden="true"><path d="m4.5 10.5 3.5 3.5 7.5-8" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
        "sag": '<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="m6 4 4 4-4 4" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
        "kopya": '<svg width="16" height="16" viewBox="0 0 20 20" aria-hidden="true"><rect x="6.5" y="6.5" width="10" height="10" rx="2" fill="none" stroke="currentColor" stroke-width="1.4"/><path d="M13.5 6.5v-2a1.5 1.5 0 0 0-1.5-1.5H5A1.5 1.5 0 0 0 3.5 4.5V12A1.5 1.5 0 0 0 5 13.5h1.5" fill="none" stroke="currentColor" stroke-width="1.4"/></svg>',
    }
    ik["geri"] = '<svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><path d="m12.5 4-6 6 6 6" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>'
    kapi_not = f'{M("Girişten sonra bu ekran")} <b>{M("kendi verinle")}</b> {M("dolar. Sahte örnek göstermiyoruz.")}'   # canlı rcGirisKapisi notu, birebir
    logo = ('<img class="a-logo a-logo-acik" src="/prototip/recla-logo-ana-acik.svg" alt="" width="24" height="24">'
            '<img class="a-logo a-logo-koyu" src="/prototip/recla-logo-ana.svg" alt="" width="24" height="24">')   # zemine göre (marka kuralı)

    robotlar = [("Strategic Marketing", "Teşhis · avatar · araştırma · metin · lansman"),
                ("AI Automation", "Teklif · hedef liste · outreach · karar görüşmesi"),
                ("Business Mastery", None)]   # alt yazı "…müşteri ilişkisi" kalktı (şef 22:3x)

    def satir(simge, ad, hedef=None, secili=False, nokta=False):
        return (f'<button type="button" class="a-satir{" a-secili" if secili else ""}"{f" data-git={chr(34)}{hedef}{chr(34)}" if hedef else ""}>'
                f'<span class="a-satir-simge">{ik[simge]}</span><span class="a-satir-ad">{M(ad)}</span>'
                f'{"<span class=" + chr(34) + "a-nokta" + chr(34) + " aria-hidden=" + chr(34) + "true" + chr(34) + "></span>" if nokta else ""}</button>')

    cekmece = f"""<aside class="a-cekmece" id="a-cekmece" aria-label="{M('Sohbetler')}" data-cekmece>
  <div class="a-cekmece-ust">
    <button type="button" class="a-ikon" data-cekmece-kapat aria-label="{M('Kapat')}">{ik["kapat"]}</button>
    <span class="a-marka">{M('Recla')}</span>
    <div class="a-kip" role="group"><button type="button" class="a-kip-dugme a-kip-acik" aria-pressed="true" aria-label="{M('Sohbet')}">{ik["sohbet"]}</button><button type="button" class="a-kip-dugme" aria-pressed="false" aria-label="{M('Sistemler')}" data-git="sistemler">{ik["kod"]}</button></div>
  </div>
  <label class="a-arama">{ik["ara"]}<input type="search" placeholder="{M('Ara')}" aria-label="{M('Ara')}" data-arama></label>
  <nav class="a-cekmece-kaydir">
    <div class="a-satirlar">
      {satir("arti", "Yeni sohbet", "yeni", secili=True)}
      {satir("proje", "Projeler", "projeler")}
      {satir("rapor", "Raporlar", "raporlar")}
      {satir("sistem", "Sistemler", "sistemler")}
      {satir("onay", "Onay", "onay")}
      {satir("musteri", "İş ortağı", "musteriler")}
      {satir("bag", "Bağlantılar", "baglantilar")}
    </div>
    <div class="a-grup"><div class="a-grup-bas">{M('Robotlar')}</div>
      {"".join(f'<button type="button" class="a-satir a-satir-yalin" data-git="sohbet" data-robot="{html.escape(ad)}"><span class="a-satir-simge">{ik["sohbet"]}</span><span class="a-satir-ad">{M(ad)}</span></button>' for ad, _ in robotlar)}
    </div>
    <div class="a-grup" data-aktif-cekmece></div>
  </nav>
  <div class="a-cekmece-alt">
    <button type="button" class="a-profil" data-sayfa-ac="profil"><span class="a-avatar">{M('R')}</span><span class="a-profil-ad">{M('Misafir')}</span>{ik["asagi"]}</button>
    <button type="button" class="a-ikon" aria-label="{M('Uygulama')}" data-sayfa-ac="profil">{ik["uygulama"]}</button>
  </div>
</aside>"""

    marka = (f'<a class="a-ust-marka" href="/m/" aria-label="Recla">{logo}<span class="a-ust-marka-yazi"><span>{M("Recla")}</span><small>{M("MONEY IN engine")}</small></span></a>')
    # G2: site çubuğundaki ≡ ile aynı çizim (m-hamburger: iki uzun + bir kısa çizgi, 24 px)
    site_menu = f'<a class="a-ikon a-site-menu" href="/m/?menu=1" aria-label="{M("Menü")}"><span class="a-ham"><i></i><i></i><i class="a-ham-kisa"></i></span></a>'
    ham = '<svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path d="M4.3 6.3h15.4M4.3 12h15.4M4.3 17.7h15.4" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>'
    # sitedeki sırayla aynı (her yerde aynı deneyim): sol = logo + Recla / MONEY IN engine + ≡ (/app çekmecesi) · sağ = ≡ (site menüsü)
    ust_yeni = f"""<header class="a-ust">{marka}<button type="button" class="a-ikon a-cekmece-ac" data-cekmece-ac aria-label="{M('Sohbetler')}">{ham}</button><span class="a-ust-bosluk"></span>{site_menu}</header>"""
    def kutu(yer, tek):
        """yeni sohbet: kutu [editör / + … mikrofon · gönder], altında [Projeler ˅ · robot]; sohbet (referans 03): kutu [editör · gönder], altında [+ · mikrofon ˅ · robot]."""
        arti = f'<button type="button" class="a-ikon" data-sayfa-ac="arti" aria-label="{M("+")}">{ik["arti"]}</button>'
        mik = f'<span class="a-ikon a-sus" aria-hidden="true">{ik["mikrofon"]}</span>'
        gonder = f'<button type="submit" class="a-gonder" aria-label="{M("Gönder")}" disabled>{ik["gonder"]}</button>'
        robot = f'<button type="button" class="a-alt-dugme a-model" data-sayfa-ac="robot"><span data-secili-robot>{M("Prospect robotu")}</span> <span class="a-soluk">{M("Engine")}</span></button>'
        if tek:
            ic_ = f'<textarea class="a-yazi" rows="1" placeholder="{M(yer)}" aria-label="{M(yer)}" data-yazi></textarea><div class="a-kutu-arac">{gonder}</div>'
            alt = f'<span class="a-alt-sol">{arti}{mik}</span>{robot}'
        else:
            ic_ = f'<textarea class="a-yazi" rows="1" placeholder="{M(yer)}" aria-label="{M(yer)}" data-yazi></textarea><div class="a-kutu-arac">{arti}<span class="a-kutu-sag">{mik}{gonder}</span></div>'
            alt = f'<button type="button" class="a-alt-dugme" data-git="projeler">{M("Projeler")}{ik["asagi"]}</button>{robot}'
        return f"""<div class="a-kutu-kap{' a-kutu-tek' if tek else ''}">
      <form class="a-kutu" data-kutu>{ic_}</form>
      <div class="a-alt-arac">{alt}</div>
    </div>"""

    ekran_yeni = f"""<section class="a-ekran a-ekran-yeni" data-ekran="yeni" aria-label="{M('Yeni sohbet')}">
  {ust_yeni}
  <div class="a-yeni-orta">
    <h1 class="a-selam">{logo}<span>{M('Bugün ne yapalım?')}</span></h1>
    <div class="a-son" data-aktif-ana><h2 class="a-son-bas">{M('Aktif İşler')}</h2><ul class="a-son-liste" data-aktif-ana-liste></ul><p class="a-son-bos" data-aktif-bos>{kapi_not}</p></div>
  </div>
  {kutu("Recla'ya yaz...", False)}
</section>"""

    ekran_sohbet = f"""<section class="a-ekran a-ekran-sohbet" data-ekran="sohbet" hidden aria-label="{M('Sohbet')}">
  <header class="a-ust"><button type="button" class="a-ikon" data-cekmece-ac aria-label="{M('Sohbetler')}">{ik["kenar"]}</button>
    <button type="button" class="a-ust-baslik" data-sayfa-ac="uc"><span data-sohbet-baslik>{M('Recla')}</span>{ik["asagi"]}</button>
    <button type="button" class="a-ikon" data-sayfa-ac="uc" aria-label="{M('Ayarlar')}">{ik["nokta3"]}</button></header>
  <div class="a-mesajlar" data-mesajlar>
    <div class="a-yanit"><p class="a-yanit-bas">{M('Tek adım')} · {M('Üç satır, sonra arıyorum')}</p><p>{M('Sadece aramak için gereken üç şey. Gerisini sonra, iş üstünde sorarım.')}</p>
      <div class="a-eylem"><button type="button" class="a-ikon a-kucuk" data-kopyala aria-label="{M('Kopyala')}">{ik["kopya"]}</button><span class="a-zaman" data-kopya-durum hidden>{M('Kopyalandı')}</span><time class="a-zaman" data-zaman></time></div></div>
  </div>
  <p class="a-uyari">{M('Sen onaylamadan gitmez')}</p>
  {kutu("Recla'ya yaz...", True)}
</section>"""

    def evre_alt(sm, aa):
        return f'{html.escape(sm[0])} {M(fab[sm[0]])} · {html.escape(aa[0])} {M(fab[aa[0]])}'
    proje_kartlari = "".join(f'<li class="a-proje"><button type="button" class="a-proje-ic" data-git="evre-{i}"><span class="a-proje-bas"><span class="a-evre-no">{i}</span>{M(ad)}</span><span class="a-proje-alt">{evre_alt(sm, aa)}</span>{f"""<span class="a-evre-durum"><span class="a-yesil" aria-hidden="true"></span>{M("Hazır")}</span>""" if hazir else ""}</button></li>' for i, (ad, sm, aa, hazir, _) in enumerate(EVRELER, 1))
    # E-2 (şef 22:2x): teşhis Lead bul makinesi değil → sonda ayrı satır; "müşteri" geçen /app sözü kullanılmaz → canlı ana sayfanın teklif kartı adı
    if not re.search(r">\s*Alıcı Kaçağı Teşhisi\s*<", SITE.read_text(encoding="utf-8")):
        raise Dur("canlı ana sayfada 'Alıcı Kaçağı Teşhisi' yok")
    kullanilan.append("Alıcı Kaçağı Teşhisi")
    proje_kartlari += '<li class="a-proje a-proje-not"><button type="button" class="a-proje-ic" data-git="yeni"><span class="a-proje-bas">Alıcı Kaçağı Teşhisi</span></button></li>'

    ekran_projeler = f"""<section class="a-ekran a-ekran-projeler" data-ekran="projeler" hidden aria-label="{M('Projeler')}">
  {ust_yeni}
  <div class="a-proje-ust"><h1 class="a-proje-h1">{M('Projeler')}</h1><span class="a-proje-arac"><span class="a-ikon" aria-hidden="true">{ik["ara"]}</span><span class="a-ikon" aria-hidden="true">{ik["sirala"]}</span></span></div>
  <ul class="a-proje-liste">{proje_kartlari}</ul>
</section>"""

    def kapi(anahtar):
        """canlı /app'in oturumsuz giriş kapısı (rcGirisKapisi · RC_GIRIS_EKRANLARI): özet + maddeler + not + Google düğmesi; metin birebir."""
        e = KAPI[anahtar]
        maddeler = "".join(f'<li><b>{M(b_)}</b><span>{M(a_)}</span></li>' for b_, a_ in e[2])
        return (f'<div class="a-kapi"><p class="a-kapi-ozet">{M(e[1])}</p>{f"""<ul class="a-kapi-liste">{maddeler}</ul>""" if maddeler else ""}'
                f'<a class="a-koyu-dugme a-kapi-dugme" href="/app">{M("Google ile devam et")}</a><p class="a-kapi-not">{kapi_not}</p></div>')

    def liste_ekran(ad, baslik, ic_):
        return f"""<section class="a-ekran a-ekran-liste" data-ekran="{ad}" hidden aria-label="{baslik}">
  {ust_yeni}
  <div class="a-proje-ust"><h1 class="a-proje-h1">{baslik}</h1></div>
  <div class="a-liste-govde">{ic_}</div>
</section>"""

    def evre_ekran(i, ad, sm, aa, hazir, basari):
        sat = lambda ids: "".join(f'<li class="a-evre-satir"><span class="a-evre-kod">{html.escape(k)}</span><span>{M(fab[k])}</span></li>' for k in ids)
        ust = f"""<header class="a-ust"><button type="button" class="a-ikon" data-git="projeler" aria-label="{M('Geri')}">{ik["geri"]}</button><span class="a-ust-bosluk"></span></header>"""
        durum = f'<p class="a-evre-durum"><span class="a-yesil" aria-hidden="true"></span>{M("Hazır")}</p>' if hazir else ""
        bas_ = f'<div class="a-evre-basari">{"".join(f"<span class=a-cip>{M(x)}</span>" for x in basari)}</div>' if basari else ""
        return f"""<section class="a-ekran a-ekran-liste a-ekran-evre" data-ekran="evre-{i}" hidden aria-label="{M(ad)}">
  {ust}
  <div class="a-proje-ust"><h1 class="a-proje-h1"><span class="a-evre-no">{i}</span>{M(ad)}</h1></div>
  <div class="a-liste-govde">{durum}
    <h2 class="a-grup-bas">{M('Strategic Marketing')}</h2><ul class="a-evre-liste">{sat(sm)}</ul>
    <h2 class="a-grup-bas">{M('AI Automation')}</h2><ul class="a-evre-liste">{sat(aa)}</ul>
    {bas_}{f'<p class="a-kapi-not">{kapi_not}</p>' if basari else ""}
  </div>
</section>"""

    ekran_evreler = "\n".join(evre_ekran(i, *e) for i, e in enumerate(EVRELER, 1))
    katalog = "".join(f'<li class="a-evre-satir a-iki-satir"><b>{M(ad)}</b><span>{M(ac)}</span></li>' for ad, ac in KATALOG)
    ekran_sistemler = liste_ekran("sistemler", M("Sistemler"), kapi("sistemler") + f'<ul class="a-evre-liste a-katalog">{katalog}</ul>')
    ekran_raporlar = liste_ekran("raporlar", M("Raporlar"), kapi("rapor"))
    ekran_onay = liste_ekran("onay", M("Onay"), kapi("onay"))
    ekran_musteri = liste_ekran("musteriler", M("İş ortağı"), kapi("musteri"))
    baglar = (f'<li class="a-evre-satir a-iki-satir"><b>{M("Website")}</b></li>'
              f'<li class="a-evre-satir a-iki-satir"><b>{M("Google Business")}</b></li>'
              f'<li class="a-evre-satir a-iki-satir"><b>{M("Gmail bağla")}</b></li>'
              f'<li class="a-evre-satir a-iki-satir"><b>{M("WhatsApp")}</b><span>{M("WhatsApp bağlama: 360dialog kayıt akışı yakında.")}</span></li>'
              f'<li class="a-evre-satir a-iki-satir"><b>{M("Instagram")}</b><span>{M("Instagram bağlama: Meta App Review onayından sonra açılır.")}</span></li>')
    ekran_baglantilar = liste_ekran("baglantilar", M("Bağlantılar"), f'<ul class="a-evre-liste">{baglar}</ul><p class="a-kapi-not">{kapi_not}</p>')

    sayfa = lambda ad, ic_, etiket: f'<div class="a-sayfa" data-sayfa="{ad}" role="dialog" aria-modal="true" aria-label="{etiket}" hidden><div class="a-sayfa-ortu" data-sayfa-kapat></div><div class="a-sayfa-kutu"><div class="a-tutamak" aria-hidden="true"></div>{ic_}</div></div>'
    profil = sayfa("profil", f"""<div class="a-sayfa-grup">{"".join(f'<button type="button" class="a-sayfa-satir">{M(x)}</button>' for x in ("Hesap", "Profil", "Faturalama"))}</div>
      <div class="a-ayrac"></div><div class="a-sayfa-grup">{"".join(f'<button type="button" class="a-sayfa-satir">{M(x)}</button>' for x in ("Bağlantılar", "Uygulama", "Ayarlar", "Yardım"))}</div>
      <div class="a-ayrac"></div><div class="a-sayfa-grup"><button type="button" class="a-sayfa-satir">{M('Oturumu kapat')}</button></div>""", M("Hesap"))
    robot_alt = lambda alt: f'<span class="a-robot-alt">{M(alt)}</span>' if alt else ""
    robot = sayfa("robot", f"""<div class="a-sayfa-grup">{"".join(f'<button type="button" class="a-robot-satir" data-robot-sec="{html.escape(ad)}"><span class="a-robot-metin"><span class="a-robot-ad">{M(ad)}</span>{robot_alt(alt)}</span><span class="a-robot-tik" aria-hidden="true">{ik["tik"]}</span></button>' for ad, alt in robotlar)}</div>
      <div class="a-ayrac"></div><div class="a-sayfa-grup"><div class="a-sayfa-satir a-iki-uc"><span>{M('Engine')}</span></div><button type="button" class="a-sayfa-satir a-iki-uc"><span>{M('More robots')}</span>{ik["sag"]}</button></div>""", M("Robotlar"))
    arti = sayfa("arti", f"""<div class="a-sayfa-grup"><button type="button" class="a-sayfa-satir a-simgeli">{ik["bag"]}<span>{M('Bağlantılar')}</span></button><button type="button" class="a-sayfa-satir a-simgeli">{ik["bag"]}<span>{M('Website')}</span></button><button type="button" class="a-sayfa-satir a-simgeli">{ik["bag"]}<span>{M('Google Business')}</span></button></div>""", M("Bağlantılar"))
    uc = sayfa("uc", f"""<div class="a-sayfa-grup"><button type="button" class="a-sayfa-satir">{M('Background tasks')}</button></div>""", M("Ayarlar"))

    return f"""<!doctype html>
<html lang="tr" class="a-kok">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover,interactive-widget=resizes-content">
<meta name="robots" content="noindex, nofollow">
<meta name="theme-color" content="#fcfcfb" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#151515" media="(prefers-color-scheme: dark)">
<title>Recla · app · magician prototipi</title>
<link rel="icon" href="/icon.svg" type="image/svg+xml">
<link rel="stylesheet" href="/assets/magician-app.css">
</head>
<body class="a-govde">
<div class="a-cerceve" data-cerceve>
{cekmece}
<main class="a-ana" id="a-ana">
{ekran_yeni}
{ekran_sohbet}
{ekran_projeler}
{ekran_evreler}
{ekran_sistemler}
{ekran_raporlar}
{ekran_onay}
{ekran_musteri}
{ekran_baglantilar}
</main>
</div>
{profil}
{robot}
{arti}
{uc}
<script src="/assets/magician-app.js" defer></script>
</body>
</html>
""", kullanilan


def main():
    # KİKS §EQ (19 Eki 2026): tek /app = app/index.html, elle tutulur; m/app emekli (arşiv + 308). Bu betik m/app'e yazardı → --zorla ile de yazmaz.
    print("EMEKLİ · /m/app kaldırıldı (tek /app: app/index.html). Bu üretici ikinci yüzeyi geri getirirdi; yazma 0.", file=sys.stderr)
    return 2
    if "--zorla" not in sys.argv:   # kilit: önce bu, sonra her şey (yazma 0)
        print("KİLİT · m/app/index.html elle tutulan kaynak; bu betik bayat, K7 işlerini siler — bkz Bilinc/orkestra/plan-anlik/20261008-APP-HIZMET-PROTOTIP-SONUC.md Tur 30. Yine de çalıştırmak için --zorla.", file=sys.stderr)
        return 2
    t = KAYNAK.read_text(encoding="utf-8")
    try:
        sayfa, kullanilan = bas(t)
    except Dur as e:
        print(f"DUR · {e}")
        return 2
    kul = sorted({x for x in kullanilan if x in KULLANICI and x not in canli_metinler(t)})
    if "--sina" in sys.argv:
        print("değişecek", int(not HEDEF.exists() or HEDEF.read_text(encoding="utf-8") != sayfa))
        return 0
    HEDEF.parent.mkdir(parents=True, exist_ok=True)
    HEDEF.write_text(sayfa, encoding="utf-8")
    print(f"yazıldı {HEDEF.relative_to(KOK)} · {len(sayfa)} B · metin {len(set(kullanilan))} (canlıdan {len(set(kullanilan)) - len(kul)}, kullanıcı sözü {len(kul)}: {', '.join(kul)})")
    return 0


if __name__ == "__main__":
    sys.exit(main())
