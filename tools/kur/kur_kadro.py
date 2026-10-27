# -*- coding: utf-8 -*-
"""/robots kadro bölümleri, sayfadaki sırayla: kadro (tepe: The Reader · The Run Keyboard · Recla · lider robot · One Key Robotu · Recla'nın
asistan robotları) · adlı robotlar · işçi asistan robotları · kayıtlar · sistemler · araçlar ve sahipleri · numaralı robotlar · kaynak
alanları. Sıra hiyerarsi_kapisi() ile ölçülür (kullanıcı 25 Eyl 23:0x-23:2x). Veri tools/kur/envanter-son.json'dan (envanter.py'nin basılı son ölçümü); metin envanter.py'nin sabit
sözlüğünden. Sayfada elle yazılmış sayı yok: her sayı JSON'dan basılır (test/robots-envanter.test.mjs bayt bayt karşılaştırır).

Kullanıcı (25 Eyl 2026, birebir): "recla.app/robots sayfasinda kaynak izi bile vemiyorsun neyin ne oldugu belli degil ne olctu belli
degil ne ogrendi belli degil next step belli degil logs sayfasini da bulamiyorum".
Kural: yalnız ölçülen veri; süs ve sonsuz animasyon yok (HAREKET-KAYNAKLARI B8 · XJUqWH34:15). Kişi, müşteri adı, açıklama, dosya
yolu basılmaz. Yeni metinde "ders", "kampüs" ve para sözcükleri 0 (kadro_kapisi)."""
import collections, datetime, html, json, pathlib, re, sys

KUR = pathlib.Path(__file__).resolve().parent
sys.path.insert(0, str(KUR))
import envanter as E
import isim_gocu as _ig
import k59_metin

SON = KUR/"envanter-son.json"
# Son hareket basılı saat taşımaz: canlı hareket betiği (kur_hareket.JS · sonHareket) /robots/hareket.json'un en yeni satırından doldurur,
# okunamazsa nedenini yazar. Betiksiz hâl yalnız "okunuyor" der.
SON_HAREKET = ('<span data-son-hareket>son hareket: canlı listeden okunuyor</span>',
               '<span data-son-hareket>last activity: reading the live list</span>')
AY = {1: "Oca", 2: "Şub", 3: "Mar", 4: "Nis", 5: "May", 6: "Haz", 7: "Tem", 8: "Ağu", 9: "Eyl", 10: "Eki", 11: "Kas", 12: "Ara"}
AY_EN = {1: "Jan", 2: "Feb", 3: "Mar", 4: "Apr", 5: "May", 6: "Jun", 7: "Jul", 8: "Aug", 9: "Sep", 10: "Oct", 11: "Nov", 12: "Dec"}
AY_UZUN = {1: "Ocak", 2: "Şubat", 3: "Mart", 4: "Nisan", 5: "Mayıs", 6: "Haziran", 7: "Temmuz", 8: "Ağustos", 9: "Eylül", 10: "Ekim",
           11: "Kasım", 12: "Aralık"}
AY_UZUN_EN = {1: "January", 2: "February", 3: "March", 4: "April", 5: "May", 6: "June", 7: "July", 8: "August", 9: "September",
              10: "October", 11: "November", 12: "December"}
# Akış metni dosya adına bağlı (akışın kendi adı basılmaz: iç sözcük taşıyabiliyor). envanter.py'den taşındı (25 Eyl):
# test/kur-teshis-uretici.test.mjs akış yazabilecek betiği metninden tanıyor; ölçüm betiği yalnız okur.
AKIS_METIN = {
  "teshis-formu": ("Teşhis formu", "Diagnosis form", "Sitedeki formdan gelen başvuruyu kaydeder, rızayı yazar, ekibe haber verir; onay e-postası şu an gönderilmiyor.",
                   "Records an application from the site form, stores consent and notifies the team; the confirmation email is not being sent right now."),
  "cal-booking": ("Randevu kaydı", "Booking record", "Takvimden gelen randevuyu adayın kaydına işler.", "Writes a calendar booking onto the lead's record."),
  "mail-outbound": ("Giden e-posta", "Outgoing email", "Uyum kapısından geçen e-postayı gönderir.", "Sends the emails that pass the compliance gate."),
  "mail-inbound": ("Gelen e-posta", "Incoming email", "Gelen e-postayı doğru kayda bağlar.", "Attaches an incoming email to the right record."),
  "mail-bounce": ("Teslim olayları", "Delivery events", "Teslim, geri dönüş ve şikâyet olaylarını kaydeder.", "Records delivery, bounce and complaint events."),
  "resend-bekci": ("Teslim bekçisi", "Delivery watcher", "İki saatte bir teslim sorunu arar, sabah özet gönderir.", "Looks for delivery problems every two hours and sends a morning summary."),
  "resend-geriye-donuk": ("Geriye dönük teslim okuması", "Backfill of delivery events", "Kaçan teslim olaylarını bir kez geriye dönük okur.", "Reads missed delivery events once, backwards."),
  "robot-hareket": ("Hareket yazıcısı", "Activity writer", "Toplayıcının paketini canlı hareket listesine yazar.", "Writes the collector's package to the live activity list."),
  "isletme-tanisi": ("İşletme teşhisi", "Business diagnosis", "Ana sayfadaki kutudan gelen işletme için kaynak izli teşhis üretir.", "Produces a diagnosis with a Source Trail for the business typed into the home page box."),
  "insider-test": ("İçeriden görüşme formu", "Insider interview form", "Görüşme formunun cevabını kaydeder ve bildirir.", "Records and announces an interview form answer."),
  "lead-search": ("Aday arama", "Lead search", "İşletme sahibinin kendi anahtarıyla haritada işletme arar.", "Searches the map for businesses with the owner's own key."),
  "enrich-lead": ("Aday zenginleştirme", "Lead enrichment", "Adayın alan adından iletişim adresini bulur.", "Finds a contact address from a lead's domain."),
  "cron-followup": ("Sabah takibi", "Morning follow-up", "Her sabah takip taslaklarını hazırlar.", "Prepares follow-up drafts every morning."),
  "cron-retry": ("Bekleyen mesaj denemesi", "Queued message retry", "Bekleyen mesajları sabah yeniden dener.", "Retries queued messages in the morning."),
  "ig-inbound": ("Instagram gelen mesaj", "Instagram incoming message", "Gelen Instagram mesajını imza kapısından geçirip kaydeder.", "Records an incoming Instagram message after a signature check."),
  "ig-outbound": ("Instagram cevap", "Instagram reply", "Onaylanan cevabı Instagram'dan gönderir.", "Sends an approved reply on Instagram."),
  "wa-inbound": ("WhatsApp gelen mesaj", "WhatsApp incoming message", "WhatsApp'tan gelen mesajı işler.", "Handles an incoming WhatsApp message."),
  "wa-outbound": ("WhatsApp gönderim", "WhatsApp sending", "Onaylanan mesajı WhatsApp'tan gönderir.", "Sends an approved message on WhatsApp."),
  "channel-connect": ("Kanal bağlama", "Channel connect", "İşletmenin kanalını (e-posta, mesaj) Recla'ya bağlar.", "Connects a business's channel (email, messaging) to Recla."),
  "channel-disconnect": ("Kanal ayırma", "Channel disconnect", "Bağlı kanalı ayırır.", "Disconnects a channel."),
  "wa-command-panel": ("WhatsApp komut paneli", "WhatsApp command panel", "WhatsApp'tan komut ve sohbet paneli.", "A command and chat panel over WhatsApp."),
  "batch-fire": ("Toplu gönderim (eski)", "Batch sending (old)", "Onaylanan toplu gönderimi eski mesaj hattından yollardı.", "Used to send approved batches over the old messaging line."),
  "lead-pipeline": ("Aday hattı (eski)", "Lead pipeline (old)", "Haritadan aday çekip veritabanına yazardı.", "Used to pull leads from the map into the database."),
  "wa-webhook": ("Eski WhatsApp girişi", "Old WhatsApp webhook", "Eski mesaj sağlayıcısından gelen mesaj ve durum olaylarını alırdı.", "Used to receive messages and status events from the old provider."),
  "canli:vapi-arama-ozeti": ("Sesli görüşme özeti", "Voice call summary", "Sesli görüşme bitince özetini kaydeder ve bildirir.", "Records and announces a voice call's summary when it ends."),
  "canli:vapi-randevu": ("Sesli asistanın randevu aracı", "Voice assistant's booking tool", "Sesli asistan için takvimden boş saati okur ve randevu yazar.", "Reads open slots and books a call for the voice assistant."),
  "canli:vapi-web": ("Tarayıcıdan sesli görüşme", "Voice call from the browser", "Sitedeki konuşma düğmesinin görüşmesini açar; tavanı sayar.", "Opens the call behind the site's talk button and counts its cap."),
}

# Araç tablosunda Türkçe kalan ad ve sahip parçalarının EN'i (öz-denetim 4: EN'de 2 Türkçe satır). Özel adlar çevrilmez.
ARAC_AD_EN = {"Trends ve otomatik tamamlama": "Trends and autocomplete", "açık kaynak topluluk": "open-source community",
              "Google Workspace (robot kimliği)": "Google Workspace (robot identity)", "Instagram (mesaj)": "Instagram (messages)"}
# Üretici satırının "Basar:" hedefi Türkçe olanların EN'i (öz-denetim 5: EN'de "Prints: hukuk ve bilgi sayfaları").
URETICI_HEDEF_EN = {"hukuk ve bilgi sayfaları": "legal and information pages", "/robots sayıları": "/robots numbers"}
# "kurulu" her yerde aynı renk (öz-denetim 11-C3: robot/sistem satırında soluk, hizmet satırında yeşildi); "kısmen" soluk kalır.
DURUM_SINIF = {"calisiyor": "kurulu", "kurulu": "kurulu", "kismen": "insa", "kurulmadi": "yok"}
SISTEM_SINIF = {"acik": "kurulu", "yuklu": "kurulu", "kurulu": "kurulu", "onay": "insa", "kapali": "yok", "depoda": "yok",
                "yuklenmedi": "yok", "zamanlayici_kapali": "yok", "emekli": "yok", "eski": "yok"}
ARAC_SINIF = {"kullanildi": "kurulu", "denendi": "yok", "kod": "insa"}
# Yeni metinde yayına çıkmayanlar (HAREKET-KAYNAKLARI süzgeci + kur_ortak.TERIM_TR): katlanmış metinde gövde araması.
YASAK_YENI = E.YASAK_YENI                  # tek kaynak: envanter.py (görev adı süzgeci aynı deseni kullanır)


class KadroDurdu(SystemExit):
    """Envanter okunamadı ya da yeni bölümde yasak sözcük/biçim var. Sayfa BASILMAZ."""


def oku(yol=SON):
    try:
        v = json.loads(pathlib.Path(yol).read_text(encoding="utf-8"))
    except (OSError, ValueError) as e:
        raise KadroDurdu("kadro: envanter okunamadı (%s): %s. Önce: python3 tools/kur/envanter.py --yaz %s. BASILMADI" % (e.__class__.__name__, yol, yol))
    if v.get("surum") != E.SURUM:
        raise KadroDurdu("kadro: envanter sürümü %r, beklenen %r. BASILMADI" % (v.get("surum"), E.SURUM))
    try:
        E.kapi(v)
    except E.EnvanterDurdu as e:
        raise KadroDurdu("kadro: envanter kapıdan geçmedi: %s. BASILMADI" % e)
    return v


def _t(iso_s):
    return datetime.datetime.fromisoformat(iso_s) if iso_s else None

def tarih(iso_s, en=False):
    t = _t(iso_s)
    if not t:
        return "saat kayıtta yok" if not en else "time not in the record"
    return ("%s %d, %s" % (AY_EN[t.month], t.day, t.strftime("%H:%M"))) if en else ("%d %s %s" % (t.day, AY[t.month], t.strftime("%H:%M")))

def gun(iso_s, en=False):
    t = _t(iso_s)
    if not t:
        return "tarih kayıtta yok" if not en else "date not in the record"
    return ("%s %d" % (AY_EN[t.month], t.day)) if en else ("%d %s" % (t.day, AY[t.month]))

def uzun(iso_s, en=False):
    t = _t(iso_s)
    return ("%d %s %d, %s" % (t.day, AY_UZUN_EN[t.month], t.year, t.strftime("%H:%M"))) if en else \
           ("%d %s %d saat %s" % (t.day, AY_UZUN[t.month], t.year, t.strftime("%H:%M")))

def _e(s):
    return html.escape(str(s), quote=False)

def _bas(s, tr=True):
    """Cümle başı büyük harf; Türkçede i → İ, ı → I (str.upper() 'i'yi 'I' yapar)."""
    if not s:
        return s
    ilk = {"i": "İ", "ı": "I"}.get(s[0], s[0].upper()) if tr else s[0].upper()
    return ilk + s[1:]

# K59 şef eki (29 Eyl): envanter kesiti (envanter-son.json, 27 Eyl) şef birimini eski EN adıyla taşıyor; sayı aynı kalır, yalnız ad
# envanter.py'nin bugünkü sözlüğündeki karşılığıyla basılır ("conductor" müşteri sayfasında 0, test/k59-ic-unvan.test.mjs).
_BIRIM_EN = {"conductor sessions": "lead robot sessions"}
# İ07 (29 Eyl): envanterin basılı son ölçümü (27 Eyl) birimi eski adıyla taşıyor; görünen ad kaynaktaki yeni adla (envanter.py:700).
_BIRIM_TR = {"şef oturumu": "lider robot oturumu"}
_SEF_AD = re.compile(r"(?<![\wçğıöşüÇĞİÖŞÜ])[Şş]ef(?![\wçğıöşüÇĞİÖŞÜ])")

def _say_en(n, cogul):
    """EN sayı + ad uyumu: 1'de tekil ("1 run", "1 migration record"), öteki sayılarda verilen çoğul. Öz-denetim 9
    (Robotlar/site/kayit/20260926-022843): TR'de sayıdan sonra tekil ad doğru olduğu için EN'e "1 runs" yapışıyordu."""
    if n == 1 and cogul.endswith("s") and not cogul.endswith("ss"):
        return "1 %s" % cogul[:-1]
    return "%d %s" % (n, cogul)

def _iz(k, kim, ids, n=3):
    ids = [i for i in (ids or []) if i in kim][:n]
    return k(*ids) if ids else ""

def _satir(m, ad_tr, ad_en, durum_html, notlar, iz_html="", bag_html=""):
    """Mevcut `.sistem` satır bileşeni: ad · durum çipi · not satırları · kaynak izi · varsa günlük bağlantısı."""
    return ('<div class="sistem"><div class="ad">' + m.s(ad_tr, ad_en) + "</div>" + durum_html +
            "".join('<div class="not">' + m.s(tr, en) + "</div>" for tr, en in notlar if tr) + bag_html + iz_html + "</div>")

def _cip(m, sinif, tr, en):
    return '<span class="durum %s">' % sinif + m.s(tr, en) + "</span>"

def _bag(m, href, tr, en):
    return '<p class="kayit-bag"><a href="%s">' % href + m.s(tr, en) + "</a></p>"


# ——— kayıtlar: canlı hareket + beş günlük, sayfanın en üstüne yakın ———————————————————————————————————————————
def kayitlar(m, kayit_bag, robotlar_, kesit_tr, kesit_en, saat):
    """Günlük bağlantıları kur_ortak.kayit_bag() biçiminde ("‹başlık› (tamamı): N ‹birim›"): sayı günlüğün kendi sayısı
    (test/sayi-esligi.test.mjs). Canlı hareket listesi ayrı ve en üstte: donmuş günlükten yeni işi o gösterir."""
    return ('<section class="bolum" id="kayitlar"><h2 class="gozetim">' + m.s("Kayıtlar: robotlar ne yaptı", "Records: what the robots did") + "</h2>"
            '<p class="duz">' + m.s("Bu sayfadaki her sayı kayıttan ölçüldü; kaydı dışarıya açık olanların bağlantısı satırında, henüz açılmayanlar “hazırlanıyor” der. Canlı hareket listesi robotların ve akışların işini on beş dakikada bir toplar; beş robotun yapım günlüğü de burada.",
                                   "Every number on this page is measured from a record; where that record is open, its link is on the row, and where it is not yet open the row says “in preparation”. The live activity list collects the robots' and flows' work every fifteen minutes; the five robots' build logs are here too.") + "</p>" +
            _bag(m, "/robots/hareket", "Canlı hareket: tam liste, günlere göre", "Live activity: the full list, by day") +
            "".join(kayit_bag(m, r) for r in robotlar_) +
            '<p class="aciklama">' + m.s(
                "Günlükler %s saat %s kesitinden basıldı ve o anda dondu; ondan yeni iş canlı hareket listesinde. Yukarıdaki kadro sayıları ayrı bir ölçümden; ölçüm anı kendi bölümünde yazar."
                % (kesit_tr, saat),
                "The logs were printed from the %s, %s snapshot and froze at that moment; newer work is in the live activity list. The crew numbers above come from a separate measurement; its time is written in its own section."
                % (kesit_en, saat)) + "</p></section>")


# ——— 0 · The Reader · 1 · Recla ve asistan robotları —————————————————————————————————————————————————
def _rol_satirlari(m, k, kim, ozet, sahip_tr, sahip_en):
    parca = []
    for x in ozet:
        tr, en, ne_tr, ne_en, iz = E.ROL[x["rol"]]
        altlar = []
        for y in x["alt"]:
            ytr, yen = E.ROL[y["rol"]][:2]
            ttr, ten = E.ROL_TAMLAYAN[x["rol"]]
            altlar.append(("↳ %s asistan robotu (%s): %d koşu" % (ttr, ytr[:1].lower() + ytr[1:], y["kosu"]),
                           "↳ %s assistant robot (%s): %s" % (ten, yen[:1].lower() + yen[1:], _say_en(y["kosu"], "runs"))))
        if x["kosu"]:
            say = ("%d koşu: %d bitti · %d durduruldu · %d sürüyor · ilk %s · son %s · adım adım günlüğü hazırlanıyor"
                   % (x["kosu"], x["bitti"], x["durduruldu"], x["suruyor"], gun(x["ilk"]), gun(x["son"])),
                   "%s: %d finished · %d stopped · %d running · first %s · last %s · step-by-step log in preparation"
                   % (_say_en(x["kosu"], "runs"), x["bitti"], x["durduruldu"], x["suruyor"], gun(x["ilk"], True), gun(x["son"], True)))
        else:
            say = ("kendisi bu sahipte koşmadı; yalnız asistan robotu koştu", "did not run itself under this owner; only its assistant robot ran")
        # Her kalem için "ne ölçtü · ne öğrendi · sonraki adım": asistan robotun raporu dökümde serbest metin; kişi ve müşteri adı
        # taşıyabildiği için basılmaz, ne olduğu açıkça söylenir (uydurma özet yok).
        rapor = ("Ne ölçtü · ne öğrendi · sonraki adım: kendi dökümünde serbest metin; basılmaz",
                 "What it measured · learned · next step: free text in its own transcript; not printed")
        parca.append(_satir(m, "%s · %s asistan robotu" % (tr, sahip_tr), "%s · %s assistant robot" % (en, sahip_en), "",
                            [(ne_tr, ne_en), say] + altlar + [rapor], _iz(k, kim, iz)))
    return "".join(parca)

def _toplam(ozet):
    return len({x["rol"] for x in ozet if x["kosu"]} | {y["rol"] for x in ozet for y in x["alt"]}), \
           sum(x["kosu"] + sum(y["kosu"] for y in x["alt"]) for x in ozet)

def _isci_ozeti(v):
    return v["asistan"].get("isci", [])

def kadro(m, v, k, kim):
    """Kadro bölümü: sayılar + TEPE (bitişik, bu sırayla; aralarına satır girmez, hiyerarsi_kapisi ölçer):
    1 The Reader · The Run Keyboard (tek robot) · 2 Recla · 3 One Key Robotu · 4 Recla'nın asistan robotları."""
    s, rd, rr = v["sayilar"], v["reader"], v["reader_robot"]
    h = rd["hafta"]
    reader_ozet = v["asistan"].get("reader", [])
    r_rol, r_kosu = _toplam(reader_ozet)
    i_rol, i_kosu = _toplam(_isci_ozeti(v))
    sef = next((r for r in v["robotlar"] if r["id"] == "reader-claude"), None)
    n_k = s["robot_kurulmadi"]                               # kurulmamış adlı robot yoksa cümle "0" demez
    kur_tr = (", kurulmamış %d adlı robot sayıya girmez" % n_k) if n_k else ""
    kur_en = (", and %d named robot that is not installed is not counted" % n_k) if n_k else ""
    b_kosu = s["asistan_kosu"] - r_kosu - i_kosu            # başsız robot koşularının açtığı asistan robotlar (robotun kendisi ya da kayıtta yok)
    p = ['<section class="bolum" id="kadro"><h2 class="gozetim">' + m.s("Kadro: kim çalışıyor, kaç kez çalıştı", "The crew: who works and how often") + "</h2>"
         '<p class="duz">' + m.s(
            "%d robot (tepede %d · adlı %d · GEO ekibi %d · görev adıyla %d · numaralı %d; hem tepede hem adlı robotlarda duran robot bir kez sayılır%s) · %d asistan robot rolünde %d koşu (Recla'nın %d, işçi oturumlarının %d, başsız robot koşularının %d) · %d sistem · %d araç. Kadro tepeden aşağı dizili; en üstteki dört kartın sırası değişmez. Robot sayısı ile koşu sayısı ayrı tutulur: robot, tanımı ya da görev adı kayıtlı işçidir; koşu, onun bir çalışmasıdır."
            % (s["robot"], s["tepe_robot"], s["adli_robot"], s["ordu_robot"], s["gorev_robot"], s["numarali_robot"], kur_tr, s["asistan_rol"], s["asistan_kosu"], r_kosu, i_kosu, b_kosu, s["sistem"], s["arac_tam"]),
            "%d robots (%d at the top · %d named · %d in the GEO team · %d named by their task · %d numbered; a robot that stands both at the top and among the named robots is counted once%s) · %d runs in %d assistant robot roles (Recla's %d, the worker sessions' %d, the headless robot runs' %d) · %d systems · %d tools. The crew is listed from the top down; the order of the top four cards never changes. Robots and runs are counted apart: a robot is a worker with a recorded definition or task name; a run is one of its jobs."
            % (s["robot"], s["tepe_robot"], s["adli_robot"], s["ordu_robot"], s["gorev_robot"], s["numarali_robot"], kur_en, s["asistan_kosu"], s["asistan_rol"], r_kosu, i_kosu, b_kosu, s["sistem"], s["arac_tam"])) + "</p>" + _iz(k, kim, ["XJUqWH34", "a0GjG6td"]) +
         '<p class="aciklama">' + m.s(
            "Ölçüm: %s. Robotların tanım dosyaları, kayıt klasörleri, oturum dökümleri ve ajan kayıtları diskten sayıldı; ajanın açıklaması, görev metni, kişi ve iş ortağı adı buraya basılmaz, yalnız rolü ve sayısı. Kurulmamış olan 0 diye değil “kurulmadı” diye yazar. ████ işareti iki yerde durur: kayıtta henüz olmayan bir bilginin yeri (tahminle doldurulmaz) ya da kayıtta olup yayına çıkmayan bir parça (yol, sır, iç dosya adı, iş ortağı adı)."
            % uzun(v["an"]),
            "Measured: %s. The robots' definition files, record folders, session transcripts and agent records were counted from disk; an agent's description, task text and any person or client name are not printed here, only its role and count. Anything not installed says “not installed”, not 0. The ████ mark stands for information not yet in the record; it is never filled with a guess."
            % uzun(v["an"], True)) + " " + _iz(k, kim, ["XJUqWH34"]) + "</p>"]
    # TEPE 1 · The Reader · The Run Keyboard (tek robot; insan olan yalnız The Reader)
    rd_uye = next((x for x in v.get("insanlar", []) if x["id"] == "the-reader"), {})
    a_tr, a_en, n_tr, n_en = E.INSAN_METIN["the-reader"]
    p.append('<div class="rol" data-tepe="1"><h3>' + m.s(a_tr, a_en) + "</h3><p>" + m.s(n_tr, n_en) +
        "</p>" + _iz(k, kim, rd_uye.get("iz")) +
        '<p class="sayac">' + m.s(
            "Bu kart robot sayısına tek robot olarak girer. İnsan sayısı ayrıca tutulur: %d, yalnız The Reader; adı yayında yok." % s["insan"],
            "This card counts as one robot. The number of humans is kept apart: %d, The Reader only; the name is not published." % s["insan"]) + "</p>"
        '<p class="sayac">' + m.s(
            "Son %d günde: %d mesaj · %d oturum · %d etkin gün · mesaj gönderdiği %d ayrı saat · ilk %s · son %s"
            % (h["gun"], h["mesaj"], h["oturum"], h["etkin_gun"], h["etkin_saat"], tarih(h["ilk"]), tarih(h["son"])),
            "Last %d days: %d messages · %d sessions · %d active days · %d separate hours with a message · first %s · last %s"
            % (h["gun"], h["mesaj"], h["oturum"], h["etkin_gun"], h["etkin_saat"], tarih(h["ilk"], True), tarih(h["son"], True))) + "</p>"
        '<p class="sayac">' + m.s(
            "Tek tuşla başlayan işçi oturumu: %d (bir mesajla açıldı, insan başka tuşa basmadan çalıştı). %s tarihinden beri toplam %d mesaj, %d oturum. Mesajın içeriği sayılmaz, yalnız zamanı."
            % (rd["tek_tus"], gun(rd["toplam"]["ilk"]), rd["toplam"]["mesaj"], rd["toplam"]["oturum"]),
            "Worker sessions started with one key: %d (opened with one message, then worked with no further key press). Since %s: %d messages, %d sessions in total. Only a message's time is counted, never its content."
            % (rd["tek_tus"], gun(rd["toplam"]["ilk"], True), rd["toplam"]["mesaj"], rd["toplam"]["oturum"])) + "</p>" + run_keyboard(m, v, k, kim) + "</div>")
    # TEPE 2 · Recla
    p.append('<div class="rol" data-tepe="2"><h3>' + m.s(TEPE_RECLA, "Recla · lead robot") + "</h3><p>" +
             m.s(*E.ROBOT_METIN["reader-claude"][2:]) + "</p>" + _iz(k, kim, sef["iz"] if sef else []) +
             '<p class="sayac">' + m.s(
                "%d lider robot oturumu (%s tarihinden beri) · %d iş akışı · asistan robotları: %d rol, %d koşu · %s"
                % (rr["sef_oturumu"], gun(rr["ilk"]), rr["is_akisi"], r_rol, r_kosu, SON_HAREKET[0]),
                "%s (since %s) · %s · assistant robots: %s, %s · %s"
                % (_say_en(rr["sef_oturumu"], "lead robot sessions"), gun(rr["ilk"], True), _say_en(rr["is_akisi"], "workflows"),
                   _say_en(r_rol, "roles"), _say_en(r_kosu, "runs"), SON_HAREKET[1])) + "</p>" +
             '<p class="sayac">' + m.s(
                "Recla'nın açtığı işçi oturumu: %d; onların asistan robotları: %d rol, %d koşu." % (s["isci_oturumu"], i_rol, i_kosu),
                "Worker sessions Recla opened: %d; their assistant robots: %s, %s." % (s["isci_oturumu"], _say_en(i_rol, "roles"), _say_en(i_kosu, "runs"))) + "</p></div>")
    # TEPE 3 · One Key Robotu (işi ölçülmedi: ████; tek tuş sayısıyla bağ kurulmaz)
    ok = next((x for x in v.get("tepe", []) if x["id"] == "one-key"), {})
    soz = ('<p class="sayac">' + m.s("The Reader'ın sözü: “%s”" % TEPE_SOZ_GIZLI, "In The Reader's words: “%s”" % TEPE_SOZ_GIZLI) + "</p>") if ok.get("kaynak") else ""
    p.append('<div class="rol" data-tepe="3"><h3>' + m.s(*E.TEPE_METIN["one-key"][:2]) + "</h3><p>" + m.s(*E.TEPE_METIN["one-key"][2:]) + "</p>" + soz + "</div>")
    # TEPE 4 · Recla'nın asistan robotları
    p.append('<details class="tik" data-tepe="4"><summary>' + m.s("Recla'nın asistan robotları", "Recla's assistant robots") +
             '<span class="rozet">' + m.s("%d rol · %d koşu" % (r_rol, r_kosu), "%s · %s" % (_say_en(r_rol, "roles"), _say_en(r_kosu, "runs"))) + "</span></summary>"
             '<div class="ic"><div class="sistemler">' + _rol_satirlari(m, k, kim, reader_ozet, "Recla'nın", "Recla's") + "</div>"
             '<p class="aciklama">' + m.s(
                "Rol, koşunun açıklamasından sabit kurallarla bulunur; açıklamanın kendisi basılmaz. Bir ajanın açtığı ajan, açanın altında “asistan robotu” olarak sayılır. Adım adım günlük hazırlanıyor: her koşunun kaydı canlı hareket listesine bağlanınca bu satırlar ona bağlanacak; o güne dek bağlantı verilmez.",
                "A run's role is found from its description with fixed rules; the description itself is not printed. An agent opened by another agent is counted under the one that opened it, as its “assistant robot”. The step-by-step log is being prepared: once every run is wired into the live activity list these rows will link to it; until then no link is given.") +
             " " + _iz(k, kim, ["01M080C5", "01M0YYWE"]) + "</p></div></details>")
    p.append("</section>")
    return "".join(p)


# ——— işçi ve öteki asistan robotlar (adlı robotlardan sonra) ——————————————————————————————————————————————
def isci_asistan(m, v, k, kim):
    isci_ozet = _isci_ozeti(v)
    i_rol, i_kosu = _toplam(isci_ozet)
    return ('<section class="bolum" id="isci-asistan"><h2 class="gozetim">' + m.s("İşçi oturumlarının asistan robotları", "Worker sessions' assistant robots") + "</h2>"
            '<p class="duz">' + m.s(
                "Recla'nın açtığı işçi oturumları kendi asistan robotlarını koşturur: %d rol, %d koşu. Adlı robotların kendi asistan robotları yukarıda, her robotun satırında."
                % (i_rol, i_kosu),
                "The worker sessions Recla opens run their own assistant robots: %s, %s. The named robots' own assistant robots are above, on each robot's row."
                % (_say_en(i_rol, "roles"), _say_en(i_kosu, "runs"))) + "</p>" +
            ('<details class="tik"><summary>' + m.s("Rollerin dökümü", "Breakdown by role") +
             '<span class="rozet">' + m.s("%d rol · %d koşu" % (i_rol, i_kosu), "%s · %s" % (_say_en(i_rol, "roles"), _say_en(i_kosu, "runs"))) + "</span></summary>"
             '<div class="ic"><div class="sistemler">' + _rol_satirlari(m, k, kim, isci_ozet, "işçi oturumunun", "the worker session's") +
             "</div></div></details>" if isci_ozet else "") + "</section>")


# ——— 2 · adlı robotlar ————————————————————————————————————————————————————————————————————————————————
def robotlar(m, v, k, kim):
    rb = v["robotlar"]
    s = v["sayilar"]
    # Özet, satırlardaki dört durum etiketinin hepsini sayısıyla anar (öz-denetim 12-C3: "kurulu ya da kısmen kurulu" 16 "çalışıyor"u anmıyordu).
    # Biçim sayfanın öteki durum öbekleriyle aynı (öz-denetim 13): TR "16 çalışıyor" (sayı + etiket), EN "running (16)" (etiket + sayı).
    d_say = {d: sum(1 for r in rb if r["durum"] == d) for d in DURUM_SINIF}
    p = ['<section class="bolum" id="robotlar"><h2 class="gozetim">' + m.s("Adlı robotlar", "Named robots") + "</h2>"
         '<p class="duz">' + m.s(
            "%d adlı robot: %d son 7 günde çalıştı · %d kurulu · %d kısmen%s. “Son 7 günde çalıştı”: envanterin ölçüm anından önceki %d günde saatli kaydı ya da canlı listede açık akışı var. “Kurulu”: tanım ve çalıştırılabilir parçası var, son %d günde kaydı yok ya da kaydı okunmadı. “Kısmen”: bir parçası açık, gerekli kanalı bağlı değil."
            % (s["adli_robot"], d_say["calisiyor"], d_say["kurulu"], d_say["kismen"],
               (" · %d kurulmadı" % s["robot_kurulmadi"]) if s["robot_kurulmadi"] else "; kurulmamış adlı robot yok", E.CALISIYOR_GUN, E.CALISIYOR_GUN),
            "%d named robots: ran in the last 7 days (%d) · installed (%d) · partly (%d)%s. “Ran in the last 7 days”: it has a timed record in the %d days before the inventory was measured or a switched-on flow in the live list. “Installed”: it has a definition and a runnable part, but no record in the last %d days or its record was not read. “Partly”: one part is on, a required channel is not connected."
            % (s["adli_robot"], d_say["calisiyor"], d_say["kurulu"], d_say["kismen"],
               (" · not installed (%d)" % s["robot_kurulmadi"]) if s["robot_kurulmadi"] else "; no named robot is uninstalled", E.CALISIYOR_GUN, E.CALISIYOR_GUN)) + "</p>"
         '<div class="sistemler">']
    for r in rb:
        tr, en, ne_tr, ne_en = E.ROBOT_METIN.get(r["id"], (r["id"], r["id"]) + E.ROBOT_METIN_YOK)
        d_tr, d_en = E.DURUM[r["durum"]]
        notlar = [(ne_tr, ne_en)]
        if r.get("not"):
            notlar.append((_bas(r["not"][0]) + ".", _bas(r["not"][1], False) + "."))
        kos = ("%d %s" % (r["kosu"], r["birim"][0]), _say_en(r["kosu"], _BIRIM_EN.get(r["birim"][1], r["birim"][1]))) if r["kosu"] is not None else ("koşu sayısı kayıtta yok", "run count not in the record")
        notlar.append(("Son kayıt: %s · %s" % (tarih(r["son"]), kos[0]), "Last record: %s · %s" % (tarih(r["son"], True), kos[1])))
        notlar.append(("Ne ölçtü: %s · Ne öğrendi: %s · Sonraki adım: %s" % (r["olctu"][0], r["ogrendi"][0], r["sonraki"][0]),
                       "What it measured: %s · What it learned: %s · Next step: %s" % (r["olctu"][1], r["ogrendi"][1], r["sonraki"][1])))
        own = v["asistan"].get(r["id"])
        if own:
            n_rol, n_kosu = _toplam(own)
            notlar.append(("Asistan robotları: %d rol, %d koşu (%s)" % (n_rol, n_kosu, " · ".join("%s %d" % (E.ROL[x["rol"]][0], x["kosu"]) for x in own)),
                           "Assistant robots: %s, %s (%s)" % (_say_en(n_rol, "roles"), _say_en(n_kosu, "runs"), " · ".join("%s %d" % (E.ROL[x["rol"]][1], x["kosu"]) for x in own))))
        if r["log"] and r["log"].endswith("/log"):
            # Öz-denetim 5 (Robotlar/site/kayit/20260926-004806): satırdaki sayı günlükten yeni; bağlantı bunu söyler.
            # İ09 (29 Eyl): "daha yeni" sözü ölçüme bağlı değildi (envanter 27 Eyl, günlük kesiti 29 Eyl: satırdaki sayı DAHA ESKİ idi).
            bag = _bag(m, r["log"], "Günlüğü: basıldığı anda donmuş kayıt (satırdaki sayı ayrı ölçüm: kadro envanteri)",
                       "Its log: the record frozen when it was printed (the count on this row is a separate measurement: the crew inventory)")
        elif r["log"]:
            bag = _bag(m, r["log"], "Hareketleri canlı listede", "Its actions in the live list")
        else:
            bag = '<div class="not">' + m.s("Günlük: hazırlanıyor", "Log: in preparation") + "</div>"
        iz = _iz(k, kim, r["iz"])
        if not iz:                                         # uydurma iz yok: tanımda sözlükte bulunan kimlik yoksa bu yazılır
            iz = '<div class="not">' + m.s("Kaynak izi: tanım dosyasında kayıtlı kimlik yok", "Source Trail: no recorded ID in its definition file") + "</div>"
        p.append(_satir(m, tr, en, _cip(m, DURUM_SINIF[r["durum"]], d_tr, d_en), notlar, iz, bag))
    o = v["oturum"]
    rs = o["robot_sahibi"]
    # Öz-denetim 4 (Robotlar/site/kayit/20260926-002448): "robotu kayıtta yok 14" kalıbı kırıyordu ("ad + sayı").
    # Liste içinde adın " · rol" eki kalkar: "Organizasyon robotu · denetçi 141" ayraçla karışıyordu (öz-denetim 12-C2).
    ad = lambda i: (E.ROBOT_METIN.get(i, (None, None))[0] or "robotu kayıtta olmayan").split(" · ")[0]
    ad_en = lambda i: (E.ROBOT_METIN.get(i, (None, None))[1] or "no robot in the record").split(" · ")[0]
    dokum_tr = " · ".join("%s %d" % (ad(i), n) for i, n in sorted(rs.items(), key=lambda x: (-x[1], x[0])))
    dokum_en = " · ".join("%s %d" % (ad_en(i), n) for i, n in sorted(rs.items(), key=lambda x: (-x[1], x[0])))
    # Öz-denetim 5: "döküm sayısı onu doğrulayan ikinci kaynaktır" beş çiftin beşinde tutmuyordu: döküm OTURUM sayar, satır KOŞU/hüküm.
    # Başsız koşuların açtığı asistan robotlar da sahibine göre adlandırılır (kadro özetindeki sayının dökümü).
    bas_sahip = [(sh, _toplam(oz)[1]) for sh, oz in v["asistan"].items() if sh not in ("reader", "isci")]
    bas_tr = " · ".join("%s %d" % (ad(sh.replace("robot_bilinmiyor", "")), n) for sh, n in sorted(bas_sahip, key=lambda x: (-x[1], x[0])))
    bas_en = " · ".join("%s %d" % (ad_en(sh.replace("robot_bilinmiyor", "")), n) for sh, n in sorted(bas_sahip, key=lambda x: (-x[1], x[0])))
    p.append("</div>" + '<p class="aciklama">' + m.s(
        "Robotların başsız koşu dökümü: %d oturum (%s). Döküm oturum sayar; robot satırı günlük sayfasıyla aynı tanımdan koşu ya da hüküm sayar. İki ayrı ölçüdür; birbirine eşit çıkması beklenmez. Başsız koşuların açtığı asistan robot koşuları: %s."
        % (o["robot"], dokum_tr, bas_tr),
        "The robots' headless run transcripts: %d sessions (%s). The transcripts count sessions; a robot row counts runs or verdicts, with the same definition as its log page. They are separate measures and are not expected to match. Assistant robot runs opened by headless runs: %s."
        % (o["robot"], dokum_en, bas_en)) + "</p></section>")
    return "".join(p)


# ——— 4 · sistemler ———————————————————————————————————————————————————————————————————————————————————
def _sistem_adi(x, v):
    sid = x["id"]
    if sid.startswith("n8n:") or sid.startswith("canli:"):
        a = AKIS_METIN.get(sid.split(":", 1)[1] if sid.startswith("n8n:") else sid)
        return a if a else (sid, sid) + E.SISTEM_METIN_YOK
    if sid.startswith("uretici:"):
        u = E.URETICI.get(sid.split(":", 1)[1])
        # "<robot>" gibi yer tutucu HTML etiketi sanılıp yutuluyordu ("/robots//log"; öz-denetim 3, Robotlar/site/kayit/20260926-001507)
        return (u[0], u[1], "Basar: %s." % _e(u[2]), "Prints: %s." % _e(URETICI_HEDEF_EN.get(u[2], u[2]))) if u else (sid, sid) + E.SISTEM_METIN_YOK
    if sid in E.SISTEM_METIN:
        t = E.SISTEM_METIN[sid]
        if sid == "veritabani:goc" and x.get("ek"):
            return (t[0], t[1], "%s %d göç · %d tablo." % (t[2], x["ek"]["goc"], x["ek"]["tablo"]),
                    "%s %d migrations · %d tables." % (t[3], x["ek"]["goc"], x["ek"]["tablo"]))
        return t
    return (sid, sid) + E.SISTEM_METIN_YOK

def sistemler(m, v, k, kim):
    sis = v["sistemler"]
    say = v["sayilar"]["sistem_durumlu"]
    gruplar = []
    for g in ("n8n", "veritabani", "uretici", "zamanli", "skill"):
        xs = [x for x in sis if x["grup"] == g]
        gruplar.append((g, xs))
    ozet_tr = " · ".join("%s %d" % (E.SISTEM_GRUP[g][0].lower(), sum(1 for x in xs if x["sayilir"])) for g, xs in gruplar)
    ozet_en = " · ".join("%s %d" % (E.SISTEM_GRUP[g][1].lower(), sum(1 for x in xs if x["sayilir"])) for g, xs in gruplar)
    liste = v.get("n8n_liste") or {}
    p = ['<section class="bolum" id="sistemler"><h2 class="gozetim">' + m.s("Sistemler", "Systems") + "</h2>" + sistem_siniflari(m, v, k, kim) +
         '<h3 class="alt-bas">' + m.s("Durumu ve kaynak izi ölçülen sistemler", "Systems with a measured status and Source Trail") + "</h3>"
         '<p class="duz">' + m.s("%d sistem: %s. Emekli ve eski sürümler listede durur, sayıya girmez." % (say, ozet_tr),
                                "%d systems: %s. Retired and old versions stay in the list but are not counted." % (say, ozet_en)) + "</p>"]
    if liste.get("an"):
        p.append('<p class="aciklama">' + m.s(
            "Akışların açık ya da kapalı olduğu, otomasyon sunucusunun %s tarihli kayıtlı listesinden okundu; canlı sunucuya bu ölçümde bağlanılmadı."
            % tarih(liste["an"]),
            "Whether a flow is on or off was read from the automation server's saved list of %s; the live server was not contacted in this measurement."
            % tarih(liste["an"], True)) + "</p>")
    for g, xs in gruplar:
        if g == "skill":
            kur = sum(1 for x in xs if x["durum"] == "kurulu")
            onay = sum(1 for x in xs if x["durum"] == "onay")
            p.append('<div class="rol"><h3>' + m.s(*E.SISTEM_GRUP[g]) + '</h3><p class="sayac">' + m.s(
                "%d hizmet dosyası. Kurulu hizmet olarak sayılan: %d; bunlar aşağıdaki hizmet bölümlerinde satır satır duruyor. Dosyası yazılmış, kurulu hizmet sayısına girmesi lider robot onayı bekleyen: %d."
                % (len(xs), kur, onay),
                "%d service files. Counted as installed services: %d; they are listed row by row in the service sections below. Written but awaiting the lead robot's approval before they count as installed services: %d."
                % (len(xs), kur, onay)) + "</p></div>")
            continue
        n_say = sum(1 for x in xs if x["sayilir"])
        parca_tr, parca_en = [], []
        # Rozet, sayılan her satırın durumunu söyler (parçaların toplamı = baştaki sayı); etiket satırın çipiyle birebir.
        # Önce yalnız açık · yüklü · kurulu sayılıyordu: "8 · 1 zamanlanmış · 2 kurulu" 5 satırı söylemiyordu (öz-denetim 3).
        for d in E.SISTEM_DURUM:
            n = sum(1 for x in xs if x["durum"] == d and x["sayilir"])
            if n:
                parca_tr.append("%d %s" % (n, E.SISTEM_DURUM[d][0]))
                parca_en.append("%s (%d)" % (E.SISTEM_DURUM[d][1], n))   # EN'de durum öbeği sıfat: "3 old version" yerine "old version, not live (3)"
        if sum(int(x.split(" ")[0]) for x in parca_tr) != n_say:
            raise KadroDurdu("kadro: %s rozeti %d satırın %d'ini söylüyor. BASILMADI" % (g, n_say, sum(int(x.split(" ")[0]) for x in parca_tr)))
        # Rozet kısa (ortak CSS'te white-space:nowrap; uzun rozet 375 px'te taşıyordu); durum dökümü açılan bölümün ilk satırında.
        rozet = ("%d sistem" % n_say, "%d systems" % n_say)
        # Öz-denetim 4: grupta sayıya girmeyen satırlar (emekli, eski sürüm) da listede durur; döküm onları ayrıca adlandırır.
        dis_tr, dis_en = [], []
        for d in E.SISTEM_DURUM:
            n = sum(1 for x in xs if x["durum"] == d and not x["sayilir"])
            if n:
                dis_tr.append("%d %s" % (n, E.SISTEM_DURUM[d][0])); dis_en.append("%s (%d)" % (E.SISTEM_DURUM[d][1], n))
        ek_tr = ("; listede duran ama sayıya girmeyen: %s" % " · ".join(dis_tr)) if dis_tr else ""
        ek_en = ("; listed but not counted: %s" % " · ".join(dis_en)) if dis_en else ""
        dokum = '<p class="sayac">' + m.s("Durum: %s (toplam %d)%s." % (" · ".join(parca_tr), n_say, ek_tr),
                                          "Status: %s (%d in total)%s." % (" · ".join(parca_en), n_say, ek_en)) + "</p>"
        kp = v.get("n8n_kopru") or {}
        if g == "n8n" and kp.get("canli"):
            # Öz-denetim 12 4. koşu D3: yukarıdaki "Otomasyon akışları (canlı liste)" tablosu ile bu grup hiçbir cümlede bağlanmıyordu.
            if kp["esli"] + kp["sinama"] + kp["essiz"] != kp["canli"]:
                raise KadroDurdu("kadro: akış köprüsü %d satırın %d'ini söylüyor. BASILMADI" % (kp["canli"], kp["esli"] + kp["sinama"] + kp["essiz"]))
            dokum += '<p class="aciklama">' + m.s(
                "Canlı liste tablosuyla bağı: listedeki akış satırı %d. Bu gruptaki akışlardan birine denk gelen satır %d (%d açık · %d kapalı; aynı akışın eski sürümleri de ayrı satırdır). Sınama kopyası %d. Bu gruptaki hiçbir akışa denk gelmeyen %d (açık olan %d)."
                % (kp["canli"], kp["esli"], kp["esli_acik"], kp["esli_kapali"], kp["sinama"], kp["essiz"], kp["essiz_acik"]),
                "Link to the live list table: flow rows in the list: %d. Rows matching one of the flows in this group: %d (%d on · %d off; old versions of the same flow are separate rows). Test copies: %d. Rows matching no flow in this group: %d (%d of them on)."
                % (kp["canli"], kp["esli"], kp["esli_acik"], kp["esli_kapali"], kp["sinama"], kp["essiz"], kp["essiz_acik"])) + "</p>"
        satirlar = []
        for x in xs:
            a_tr, a_en, n_tr, n_en = _sistem_adi(x, v)
            d_tr, d_en = E.SISTEM_DURUM[x["durum"]]
            satirlar.append(_satir(m, a_tr, a_en, _cip(m, SISTEM_SINIF[x["durum"]], d_tr, d_en), [(n_tr, n_en)], _iz(k, kim, x.get("iz"))))
        if g == "n8n":
            son = (_bag(m, "/robots/hareket", "Son çalışmaları canlı hareket listesinde", "Their latest runs are in the live activity list") +
                   '<p class="aciklama">' + m.s("Ne ölçtüğü, ne öğrendiği ve sonraki adımı: akış kendi başına rapor yazmaz; çalışmasının sonucu canlı hareket listesinde. Kaynak izi, akış dosyasında kayıtlı kimlik varsa satırında.",
                                               "What it measured, learned and does next: a flow writes no report of its own; the result of each run is in the live activity list. The Source Trail is on its row when the flow file records an ID.") + "</p>")
        else:
            son = '<p class="aciklama">' + m.s("Son çalışma, ne ölçtüğü, ne öğrendiği ve sonraki adımı: bu sistemler kendi başına rapor yazmaz, kayıtta yok. Kaynak izi, dosyasında kayıtlı kimlik varsa satırında.",
                                              "Last run, what it measured, learned and does next: these systems write no report of their own; not in the record. The Source Trail is on its row when its file records an ID.") + "</p>"
        p.append('<details class="tik"><summary>' + m.s(*E.SISTEM_GRUP[g]) + '<span class="rozet">' + m.s(*rozet) + "</span></summary>"
                 '<div class="ic">' + dokum + '<div class="sistemler">' + "".join(satirlar) + "</div>" + son + "</div></details>")
    p.append("</section>")
    return "".join(p)


# ——— 5 · araçlar ve sahipleri ——————————————————————————————————————————————————————————————————————————
def araclar(m, v, k, kim, bag=None):
    """bag: tam ad listesinin adresi (/robots/kadro); verilirse 2071 araç ad ad burada basılmaz, yalnız sayıları ve bağlantı (arac_listesi)."""
    ar = v["araclar"]
    tablo = {a[0]: a for a in E.ARAC}
    sahipler = []
    for x in ar:
        s = tablo[x["id"]][2]
        if s not in sahipler:
            sahipler.append(s)
    sayi = {d: sum(1 for x in ar if x["durum"] == d) for d in E.ARAC_DURUM}
    p = ['<section class="bolum" id="araclar"><h2 class="gozetim">' + m.s("Araçlar ve sahipleri", "Tools and their owners") + "</h2>" + arac_listesi(m, v, k, kim, bag) +
         '<h3 class="alt-bas">' + m.s("Dış servis araçları ve sahipleri", "External service tools and their owners") + "</h3>"
         '<p class="duz">' + m.s(
            "Dış servislerden kullanılan %d araç, %d sahip. %d aracın kullanıldığı kayıtta görülüyor, %d araç denendi ve çalışmadı, %d araç yalnız kodda ya da yapılandırmada. Her aracın kanıtı dosyası ve satırıyla ölçüldü; dosya yolları iç bilgi olduğu için basılmaz."
            % (len(ar), len(sahipler), sayi["kullanildi"], sayi["denendi"], sayi["kod"]),
            "%d tools from external services, %d owners. %d tools are seen in use in the records, %d were tried and did not work, %d exist only in code or configuration. Each tool's evidence was measured with its file and line; file paths are internal, so they are not printed."
            % (len(ar), len(sahipler), sayi["kullanildi"], sayi["denendi"], sayi["kod"])) + "</p>"]
    satirlar = []
    for s in sahipler:
        for x in ar:
            aid, ad, sahip, tr, en, _, _ = tablo[x["id"]]
            if sahip != s:
                continue
            d_tr, d_en = E.ARAC_DURUM[x["durum"]]
            satirlar.append(_satir(m, "%s · %s" % (ad, sahip), "%s · %s" % (ARAC_AD_EN.get(ad, ad), ARAC_AD_EN.get(sahip, sahip)), _cip(m, ARAC_SINIF[x["durum"]], d_tr, d_en),
                                   [(_bas(tr) + ".", _bas(en, False) + ".")]))   # Türkçe i → İ (öz-denetim 6: "Işletmenin")
    p.append('<details class="tik"><summary>' + m.s("Araçların dökümü", "Breakdown by tool") + '<span class="rozet">' +
             m.s("%d araç · %d sahip" % (len(ar), len(sahipler)), "%d tools · %d owners" % (len(ar), len(sahipler))) + "</span></summary>"
             '<div class="ic"><div class="sistemler">' + "".join(satirlar) + "</div></div></details></section>")
    return "".join(p)


# ——— numaralı robotlar: araçlardan SONRA, kaynak alanlarından ÖNCE ———————————————————————————————————————————————
def numarali(m, v, k, kim):
    """Bilinen numaralı robotlar (6. Robot; robot sayısına girer) + açıklanmamış yer ("1–5. Robot · zamanla açıklanacak"; girmez).
    Kullanıcı (25 Eyl 23:0x): "bunlar insan degil ve de neredeyse hiyerarside sonlara geliyorlar"."""
    s = v["sayilar"]
    p = ['<section class="bolum" id="numarali"><h2 class="gozetim">' + m.s("Numaralı robotlar", "Numbered robots") + "</h2>"
         '<p class="duz">' + m.s("Numarası açıklanmış robot: %d (%s); robot sayısına girer. Adları ve kullanıcı adları yayında yok."
                                % (s["numarali_robot"], ", ".join(E.NUMARALI_METIN[x["id"]][0] for x in v.get("numarali", []))),
                                "Robots whose number is announced: %d (%s); counted among the robots. Names and handles are not published."
                                % (s["numarali_robot"], ", ".join(E.NUMARALI_METIN[x["id"]][1] for x in v.get("numarali", [])))) + "</p>"]
    for x in v.get("numarali", []):
        a_tr, a_en, n_tr, n_en = E.NUMARALI_METIN[x["id"]]
        katki = E.NUMARALI_KATKI.get(x["id"])
        p.append('<div class="rol" data-numarali="%s"><h3>' % x["id"] + m.s(a_tr, a_en) + "</h3><p>" + m.s(n_tr, n_en) + "</p>" + _iz(k, kim, x.get("iz")) +
                 ('<p class="sayac">' + m.s("İlk katkısı (%s kaydı): %s." % (tarih(x.get("katki")), katki[0]),
                                            "First contribution (record of %s): %s." % (tarih(x.get("katki"), True), katki[1])) + "</p>" if katki else "") +
                 "</div>")
    for y in v.get("numarali_acik_yer", []):
        tr, en = E.ACIKLANMAMIS_METIN[y["id"]]
        p.append('<p class="aciklama">' + m.s(tr + ". Robot sayısına girmez.", en + ". Not counted among the robots.") + "</p>")
    p.append("</section>")
    return "".join(p)


# ——— TAM SAYIM (26 Eyl, S10): The Run Keyboard beş madde · robotlar ad ad · sistemler sınıf sınıf · araçlar ad ad · ek kategoriler ————
# Sayfada elle yazılmış sayı yok: her sayı envanter-son.json'dan; satır sayısı JSON'daki listenin boyuna eşit (test/robots-envanter).
TEPE_SOZ_GIZLI = E.TEPE_SOZ.replace("an empire", "an " + E.GIZLI)     # büyük söz ölçülmüş müşteri sonucu gelene dek gizli (madde 5)
SAHIP_ETIKET = {"reader": ("Recla'nın asistan robotları · lider robot oturumlarından", "Recla's assistant robots · from lead robot sessions"),
                "isci": ("Recla'nın işçi oturumlarının asistan robotları", "Assistant robots of Recla's worker sessions"),
                "bilinmiyor": ("Sahibi kayıtta olmayan", "Owner not in the record"), "robot_bilinmiyor": ("Sahibi kayıtta olmayan başsız koşular", "Headless runs with no owner in the record")}
KAYNAK_ETIKET = {"alt_ajan": ("alt ajan", "subagent"), "is_akisi": ("iş akışı", "workflow"), "robot_sh": ("başsız koşu", "headless run")}

def _kisa(iso_s):
    t = _t(iso_s)
    return "%d.%02d" % (t.day, t.month) if t else "–"

def _aralik(x):
    a, b = _kisa(x.get("ilk")), _kisa(x.get("son"))
    return a if a == b else "%s–%s" % (a, b)

# ——— GÖRÜNEN AD SÜZGECİ (27 Eyl, #78 öz-denetim 1 C4 + B4/B5): yalnız sayfada görünen ad; kayıt verisi (envanter-son.json) ve sayım aynen.
# Görev adları ajana verilmiş görev metninin ilk satırından geliyor; 18 adda iç çalışma talimatı ("SALT OKUMA", "HİÇBİR DOSYAYI
# DÜZENLEME", "Görev:", "Dosyalar: …", "Adımlar: …"), 9 adda kesikten kalan eşsiz tırnak, 3 adda em dash yayına çıkıyordu. Kurallar:
#  ① talimat parçası atılır: "Görev:" etiketi (içerik kalır) · "Dosyalar/Adımlar/Çalışma dizini" ve sonrası · "salt okuma" ifadesi ·
#    "hiçbir …", "yalnız oku …", "rapor yalnız …", "cevabın yalnız …", "tek koşu …", "depoya ve canlıya …" yan cümlesi (sonraki . ; ya da ada kadar);
#  ② eşsiz tırnak (" · “” · sözcük arası olmayan ') atılır; ③ em dash → " · ".
# Türkçe harf düzeltmesi YAPILMAZ (ASCII yazılmış ad olduğu gibi kalır); tamamı ████ olan ad dokunulmadan kalır. Eşleştirme katlanmış
# metinde (CLAUDE.md §2; \b yok), kesim özgün metinde aynı konumdan (katla uzunluğu korur, korumazsa süzgeç devre dışı).
_TALIMAT_SONA = re.compile(r"(?:^|(?<=[\s.;,:(]))(?:(?:dosyalar|calisma dizini)\s*(?::|$)|adimlar\s*:).*$")
# 27 Eyl (denetçi @016dec2 küçük c): koşu biçimi talimatı ("tek koşu, paralel koşu yok") ve yazma yasağı ("Depoya ve canlıya …") da
# birleşen satırın adında "×7 koşu" sözüyle çelişiyordu.
_TALIMAT_CUMLE = re.compile(r"\s*(?:hicbir|yalniz oku|rapor yalniz|cevabin yalniz|tek kosu|depoya ve canliya)(?![a-z])[^.;]*[.;]?")
_TALIMAT_IFADE = re.compile(r"salt okuma(?![a-z])\s*[:;,]?\s*")
_TALIMAT_ETIKET = re.compile(r"^gorev\s*:\s*")

def _essiz_tirnak(s):
    """Eşsiz tırnakları atar: düz " (tek sayıdaysa sonuncusu), “ ” (yığınla), sözcük arası olmayan ' (tek sayıdaysa sonuncusu)."""
    if s.count('"') % 2:
        i = s.rfind('"'); s = s[:i] + s[i + 1:]
    at, yigin = set(), []
    for i, c in enumerate(s):
        if c == "“":
            yigin.append(i)
        elif c == "”":
            (yigin.pop() if yigin else at.add(i))
    at |= set(yigin)
    s = "".join(c for i, c in enumerate(s) if i not in at)
    tek = [i for i, c in enumerate(s) if c == "'" and not (0 < i < len(s) - 1 and s[i - 1].isalnum() and s[i + 1].isalpha())]
    if len(tek) % 2:
        s = s[:tek[-1]] + s[tek[-1] + 1:]
    return s

def gorunen_ad(ad):
    """Görünen ad süzgeci (yukarıdaki üç kural). Dönüş: (ad, kuyruk_atildi) — kuyruk atıldıysa kesik işareti anlamsızdır."""
    if not ad or re.fullmatch(r"[█\s·.:;,/\-\d]*", ad):
        return ad, False
    f = E.katla(ad)
    kuyruk = False
    if len(f) == len(ad):
        sil = [False] * len(ad)
        def isle(rx):
            nonlocal kuyruk
            for x in rx.finditer(f):
                for i in range(x.start(), x.end()):
                    sil[i] = True
                if x.end() == len(f) and x.end() > x.start():
                    kuyruk = True
        for rx in (_TALIMAT_ETIKET, _TALIMAT_SONA, _TALIMAT_CUMLE, _TALIMAT_IFADE):
            isle(rx)
        yeni = "".join(c for i, c in enumerate(ad) if not sil[i])
        if yeni.strip(" .:;,·") and yeni != ad:
            ad = yeni
        else:
            kuyruk = False
    ad = re.sub(r"\s*—\s*", " · ", ad)
    ad = _essiz_tirnak(ad)
    ad = re.sub(r"\s{2,}", " ", ad)
    ad = re.sub(r"(?:\s*·\s*)+$", "", ad).strip(" ,;:")
    ad = re.sub(r"^[\s·.,;:]+", "", ad)
    ad = re.sub(r"\s+([,.;:])(?=\s|$)", r"\1", ad)
    # İsim göçü (fiş 20260928-1805): kayıttaki eski robot adı ("Recla Core …") görünen adda Recla olur; kayıt değişmez.
    ad = _ig.donustur(ad)
    # İ07 (fiş 20260929-1836): kayıttaki çıplak "şef" görünen adda "lider robot" olur (K59 EN karşılığı "lead robot"); kayıt değişmez.
    ad = _SEF_AD.sub("lider robot", ad)
    return ad, kuyruk

def _robot_ad(ad):
    """Tekil görev = "<görev> robotu"; ad zaten robot sözcüğüyle bitiyorsa ("Kaynak izi robotu") eklenmez. Öz-denetim 12 3. koşu C7:
    önce adın herhangi bir yerinde "robot" aranıyordu; "/robots", "robot/kadro-…" gibi yol parçaları eki düşürüyordu (62 satır).
    Öz-denetim 12 4. koşu D1 (136 satır): ek cümle sonu noktalamasına yapışıyordu ("14. koşu. robotu"); sondaki . : ; , düşer.
    Kesik ad ("…") kesildiğini göstermeye devam eder, ek kesilen yerden sonra gelir: "… (…) robotu". Aynı görünen adın sayacı
    (" · 2/7") ekten sonra kalır. "inşa:robot" gibi etiketteki robot, ad sonu robot sözcüğü sayılmaz (ek alır)."""
    sayac = re.search(r" · \d+/\d+$", ad)
    govde, son = (ad[:sayac.start()], sayac.group(0)) if sayac else (ad, "")
    govde = govde.rstrip()
    kesik = govde.endswith("…")
    govde, kuyruk = gorunen_ad(govde.rstrip("…"))
    kesik = kesik and not kuyruk                       # kesilen yer atılan talimat kuyruğunun içindeyse "(…)" anlamsız
    govde = govde.rstrip("…").rstrip(" .:;,")
    if re.search(r"(?:^|\s)robot\w*$", E.katla(govde)) and not re.search(r"[:/\-]robot\w*$", govde, re.I):
        return govde + (" (…)" if kesik else "") + son
    return govde + (" (…)" if kesik else "") + " robotu" + son

def _odeyen(v):
    """Envanterin müşteri defteri ölçümünden ödeyen müşteri sayısı; ölçülmediyse ████ (0 yazılmaz)."""
    n = next((p["sayi"] for e in v.get("ek", []) if e.get("id") == "musteri" for p in e.get("parca", []) if p.get("id") == "odeyen"), None)
    return str(n) if isinstance(n, int) else E.GIZLI

RK_ISTEK = "the run keyboard önemli bir detay the run keyboard u netleştirmeliyiz"   # 23-VIZYON-VE-TALEPLER.md:138, birebir
def run_keyboard(m, v, k, kim):
    """The Run Keyboard, beş madde (21-IS-LISTESI-24eyl.md:66): tetik etiketi · canlı günlük · tek açıklama · Enter sayımı · büyük söz gizli."""
    rk = v.get("run_keyboard") or {}
    t, b = rk.get("tetik") or {}, rk.get("bugun") or {}
    wh_tr = "████ (bu ölçümde okunmadı)" if t.get("webhook") is None else str(t.get("webhook"))
    wh_en = "████ (not read in this measurement)" if t.get("webhook") is None else str(t.get("webhook"))
    soz = ("The Reader'ın sözü: “%s”." % E.RK_SOZ, "In The Reader's words: “%s”." % E.RK_SOZ) if rk.get("tanim") else ("", "")
    return ('<p class="sayac">' + m.s("The Run Keyboard, beş madde:", "The Run Keyboard, five points:") + "</p><ol class=\"rk\">"
            "<li>" + m.s("Tetik etiketi (son 7 gün): kullanıcı isteği %d · lider robot fişi %d · zamanlayıcı %d · webhook %s. İsteğin metni basılmaz, yalnız türü ve sayısı."
                         % (t.get("kullanici", 0), t.get("sef_fisi", 0), t.get("zamanlayici", 0), wh_tr),
                         "Trigger label (last 7 days): user request %d · lead robot brief %d · schedule %d · webhook %s. The request text is not printed, only its type and count."
                         % (t.get("kullanici", 0), t.get("sef_fisi", 0), t.get("zamanlayici", 0), wh_en)) + "</li>"
            "<li>" + m.s("Canlı günlük: tuşun arkasındaki hareket canlı listede; robot günlükleri basıldıkları anda donmuş kayıttır.",
                         "Live log: the activity behind the key is in the live list; the robot logs are records frozen when they were printed.") +
            ' <a href="/robots/hareket">' + m.s("canlı hareket", "live activity") + "</a></li>"
            "<li>" + m.s("Tek açıklama: " + E.RK_ACIKLAMA[0] + " " + soz[0], "One description: " + E.RK_ACIKLAMA[1] + " " + soz[1]) + "</li>"
            # Onarım O10 (denetim 30 Eyl): "ölçüm günü" tam gün değil, günün başından envanterin ölçüm anına kadar; aralık yazılır.
            "<li>" + m.s("Enter sayımı, %s 00:00–%s arası (envanterin ölçüm anına dek): %d tuş → %d araç çağrısı. Tuş = The Reader'ın mesajı (alt sınır); içerik sayılmaz. Canlı sayı yukarıdaki panoda."
                         % (gun(v["an"]), _t(v["an"]).strftime("%H:%M"), b.get("tus", 0), b.get("arac_cagrisi", 0)),
                         "Enter count, %s 00:00–%s (up to the inventory's measurement): %d keys → %d tool calls. A key = one of The Reader's messages (a lower bound); content is not counted. The live count is on the board above."
                         % (gun(v["an"], True), _t(v["an"]).strftime("%H:%M"), b.get("tus", 0), b.get("arac_cagrisi", 0))) + "</li>"
            # Onarım O9 (denetim 30 Eyl): "Müşteri sonucu: 0." elle yazılıydı; sayı artık müşteri defterinin ölçümü (envanter, kendi anıyla).
            "<li>" + m.s("Büyük söz: ölçülmüş iş ortağı sonucu gelene dek gizli. Ödeyen iş ortağı: %s (iş ortağı defteri, %s envanteri)."
                         % (_odeyen(v), gun(v["an"])),
                         "The big claim: hidden until a measured client result exists. Paying clients: %s (client ledger, %s inventory)."
                         % (_odeyen(v), gun(v["an"], True))) + "</li></ol>" +
            '<p class="sayac">' + m.s("Beş madde The Reader'ın isteğinden: “%s”." % RK_ISTEK, "The five points come from The Reader's request: “%s”." % RK_ISTEK) +
            " " + _iz(k, kim, ["dkgzCY1z", "XJUqWH34", "a0GjG6td"]) + "</p>")

def _tablo(m, bas, satirlar, sinif="lt"):
    """Kompakt liste tablosu: başlık TR/EN bir kez; satırlar ad ve sayı (ad çevrilmez: adıdır)."""
    return ('<div class="lt-kap"><table class="%s"><thead><tr>' % sinif + "".join("<th>%s</th>" % m.s(tr, en) for tr, en in bas) +
            "</tr></thead><tbody>" + "".join(satirlar) + "</tbody></table></div>")

# AD AD LİSTELERİN YERİ (27 Eyl, #78 hız): /robots 589.117 bayt, Lighthouse mobil perf 80-82, LCP 3,6-3,9 sn (magician M9 "<3 sn ·
# PageSpeed ≥80"). Ağırlığın yarısı iki ad listesiydi: 1256 robot satırı (~130 KB) + 2071 araç satırı (~95 KB). Şef kararı: sayılar ve
# kategori özetleri /robots'ta KALIR, ad listesi silinmez, /robots/kadro'ya TAŞINIR (üretici aynı, kesit aynı: kur_r iki sayfayı birlikte
# basar). bag verilirse (özet kipi) tablo yerine öbek özeti + düz <a href> bağlantısı basılır (JS kapalıyken de çalışır); bag=None tam
# liste (alt sayfa ve envanter.py --sina). Sayım ve veri aynı: yalnız HTML'in nereye basıldığı değişir.
KADRO_YOL = "/robots/kadro"
ARAC_LISTE_ID = "arac-listesi"

def _liste_bag(m, bag, tr, en):
    return '<p class="kayit-bag"><a href="%s">' % bag + m.s(tr, en) + "</a></p>"

def robot_listesi(m, v, k, kim, bag=None):
    """Robotlar ad ad: GEO ordusu + görev adıyla her robot (sahibine göre öbek), geçmişten geleceğe; okunamayan hesap ████.
    bag: özet kipi (öbek başına sayı + tam listeye bağlantı); None: tam liste."""
    s, gr, ordu, ok = v["sayilar"], v.get("gorev_robotlari") or [], v.get("ordu") or [], v.get("okunamayan") or {}
    # Tek tanım (denetçi 27 Eyl @016dec2 küçük a · K50): aynı işin paralel ya da sıralı koşuları o robotun KOŞUSUDUR, ayrı asistan sayılmaz.
    # Önce satırda "Asistan" sütunu ve paragrafta "Aynı adla paralel koşan … asistan robotudur (23)" vardı; kural notu tersini söylüyordu.
    # Asistan yalnız bir ajanın açtığı ajandır (↳). Envanterdeki "asistan" alanı ölçüm verisi olarak kalır, sayfada asistan diye basılmaz.
    bas = [("Robot", "Robot"), ("Koşu", "Runs"), ("İlk–son", "First–last")]
    bas_ = '<section class="bolum" id="robot-listesi"><h2 class="gozetim">' + m.s("Robotlar ad ad", "Every robot by name") + "</h2>"
    if bag:
        # Özet kipi (öz-denetim 1 C3, 27 Eyl): satır biçimini (↳, "sıra/toplam", ████, sıralama) anlatan cümleler listeyle birlikte alt
        # sayfada; burada yalnız sayım tanımı ve sayılar kalır.
        p = [bas_ + '<p class="duz">' + m.s(
            "%d robot görev adıyla: her ayrı iş bir robottur (“görev adı + robotu”); aynı işin tekrarları tek robot sayılır, %d görev adından (kural aşağıda). Aynı işin paralel ya da sıralı koşuları o robotun koşusudur, ayrı asistan sayılmaz; asistan yalnız bir ajanın açtığı ajandır, açanın asistanıdır (%d koşu). Toplam %d koşu; adı olmayan %d iş akışı adımı robot sayılmaz. Kaynak: alt ajan kayıtları, iş akışı etiketleri ve başsız koşuların görev dosyaları. Öbeklere göre sayılar aşağıda; adlar, satırlar ve adların nasıl süzüldüğü ayrı sayfada."
            % (s["gorev_robot"], s.get("gorev_ad", s["gorev_robot"]), s["ic_ice_asistan"], s["gorev_kosu"], s["adsiz_kosu"]),
            "%d robots named by their task: every separate job is a robot (“task name + robot”); repeats of the same job count as one robot, from %d task names (rule below). Parallel or sequential runs of the same job are that robot's runs and are not counted as separate assistants; an assistant is only an agent opened by another agent, the opener's assistant (%s). %s in total; %d workflow steps without a name are not counted as robots. Sources: subagent records, workflow labels and the task files of headless runs. The counts by group are below; the names, the rows and how the names are filtered are on a separate page."
            % (s["gorev_robot"], s.get("gorev_ad", s["gorev_robot"]), _say_en(s["ic_ice_asistan"], "runs"), _say_en(s["gorev_kosu"], "runs"), s["adsiz_kosu"])) +
            "</p>" + _iz(k, kim, ["a0GjG6td", "XJUqWH34"])]
    else:
        p = [bas_ + '<p class="duz">' + m.s(
            "%d robot görev adıyla: her ayrı iş bir robottur (“görev adı + robotu”); aynı işin tekrarları tek robot sayılır, %d görev adından (kural aşağıda). Aynı işin paralel ya da sıralı koşuları o robotun koşusudur, ayrı asistan sayılmaz; asistan yalnız bir ajanın açtığı ajandır, açanın asistanıdır (%d koşu, satırında ↳). Toplam %d koşu; adı olmayan %d iş akışı adımı robot sayılmaz. Kaynak: alt ajan kayıtları, iş akışı etiketleri ve başsız koşuların görev dosyaları; sıralama ilk koşuya göre, geçmişten bugüne. Adda yol, iç dosya adı, sır, e-posta, iş ortağı adı ya da yayına çıkmayan sözcük varsa o parça ████ olur (%d adda); başsız koşu görevlerinde parantez içi ayrıntı, tarih, sha ve PR numarası düşer. Görünen addan ajana verilmiş çalışma talimatı (salt okuma, dosya listesi, adımlar gibi) ve eşsiz tırnak atılır; kayıt aynen kalır. Adın sonundaki “sıra/toplam” (ör. · 2/7), süzgeçten sonra aynı görünen ayrı görevleri ayırır; adın içindeki #63 gibi numara görevi yazanın kendi yazımıdır. Görev silinmez."
            % (s["gorev_robot"], s.get("gorev_ad", s["gorev_robot"]), s["ic_ice_asistan"], s["gorev_kosu"], s["adsiz_kosu"], s["gorev_gizli_ad"]),
            "%d robots named by their task: every separate job is a robot (“task name + robot”); repeats of the same job count as one robot, from %d task names (rule below). Parallel or sequential runs of the same job are that robot's runs and are not counted as separate assistants; an assistant is only an agent opened by another agent, the opener's assistant (%s, marked ↳ on its row). %s in total; %d workflow steps without a name are not counted as robots. Sources: subagent records, workflow labels and the task files of headless runs; ordered by first run, from the past to today. Where a name holds a path, internal file name, secret, email, client name or a word that is not published, that part becomes ████ (in %d names); in headless run tasks the bracketed detail, dates, commit hashes and pull request numbers are dropped. Working instructions given to the agent (read-only notes, file lists, steps and the like) and unmatched quotation marks are removed from the shown name; the record stays as it is. The “number/total” at the end of a name (e.g. · 2/7) tells apart separate tasks that look the same after filtering; a number such as #63 inside a name was written by whoever wrote the task. The task is not deleted."
            % (s["gorev_robot"], s.get("gorev_ad", s["gorev_robot"]), _say_en(s["ic_ice_asistan"], "runs"), _say_en(s["gorev_kosu"], "runs"), s["adsiz_kosu"], s["gorev_gizli_ad"])) +
            "</p>" + _iz(k, kim, ["a0GjG6td", "XJUqWH34"])]
    

    # SAYIM KURALI (27 Eyl, K50 · ders kararları 8): tek paragraf açık not; sayılar envanterden (envanter.tekrar_birlestir).
    _tur = [x for x in gr if x.get("kural") == "tur"]
    _seri = [x for x in gr if x.get("kural") == "seri"]
    if _tur or _seri:
        _ut, _us = sum(x["birlesen"] for x in _tur), sum(x["birlesen"] for x in _seri)
        _ham = s.get("robot_ham", s["robot"])
        p.append('<p class="aciklama" id="sayim-kurali">' + m.s(
            "Sayım kuralı: robot, ayrı iş yapan birimdir; aynı işin paralel ya da sıralı tekrarları tek robot sayılır ve koşuları o robotun satırında yazar, ayrı asistan sayılmaz. İki tekrar birleşir: yalnız “N. TUR” eki farklı aynı fiş (%d grup, %d ad) ve yalnız sıra numarası farklı aynı etiket serisi (kart:001 … kart:110 gibi; %d grup, %d ad). Başka hedefe işaret eden numara (onar:42 ile onar:51 gibi), adı süzgeçte aynı görünen ayrı görevler ve benzer ama ayrı işler birleşmez. Bu kuralla %d görev adı %d robota indi, koşu sayısı (%d) değişmedi; kural gelmeden önce aynı envanter %d robot sayıyordu."
            % (len(_tur), _ut, len(_seri), _us, s.get("gorev_ad", s["gorev_robot"]), s["gorev_robot"], s["gorev_kosu"], _ham),
            "Counting rule: a robot is a unit doing a separate job; parallel or sequential repeats of the same job count as one robot, their runs are written on that robot’s row and are not counted as separate assistants. Two kinds of repeat are merged: the same brief differing only by its “round N” suffix (%d groups, %d names) and the same label series differing only by its sequence number (such as kart:001 … kart:110; %d groups, %d names). Numbers that point to a different target (such as onar:42 and onar:51), separate tasks whose names look the same after filtering, and similar but separate jobs are not merged. With this rule %d task names come down to %d robots and the run count (%d) is unchanged; before the rule the same inventory counted %d robots."
            % (len(_tur), _ut, len(_seri), _us, s.get("gorev_ad", s["gorev_robot"]), s["gorev_robot"], s["gorev_kosu"], _ham)) + "</p>")

# Öz-denetim 12 3. koşu C4: başsız oturumu olan ama görev adıyla robotu çıkmayan robotlar (görev dosyası yazmıyor) sessiz kalmasın
    bas_sahip = collections.Counter(sh for x in gr if "robot_sh" in x["kaynak"] for sh in x["sahip"])
    yok = [(r, n) for r, n in sorted(v["oturum"].get("robot_sahibi", {}).items(), key=lambda x: (-x[1], x[0]))
           if n and r != "bilinmiyor" and not bas_sahip.get(r)]
    if yok and not bag:                               # "burada görev adıyla robotu çıkmayan": listenin yanında anlamlı (öz-denetim 1 C3)
        _rol_ad = lambda i: tuple(x.split(" · ")[0] for x in E.ROBOT_METIN[i][:2])
        p.append('<p class="aciklama">' + m.s(
            "Kendi başına koşusu olup burada görev adıyla robotu çıkmayan robotlar (kendi başına koşu sayısıyla): %s. Bu robotların kayıt klasörleri görev dosyası taşımıyor; koşuları kendi adlı robot satırında sayılır."
            % " · ".join("%s %d" % (_rol_ad(r)[0], n) for r, n in yok),
            "Robots with self-running sessions but no task-named robot here (with their self-running session count): %s. Their record folders hold no task file; their runs are counted on their own named-robot row."
            % " · ".join("%s %d" % (_rol_ad(r)[1], n) for r, n in yok)) + "</p>")
    # görev robotları, sahibine göre öbek (özet kipinde de aynı öbekleme: sayılar tam listeyle birebir)
    oncelik = {"reader": 0, "isci": 1}
    obek = collections.OrderedDict()
    for x in gr:
        sh = sorted(x["sahip"], key=lambda z: (oncelik.get(z, 2), z))[0] if x["sahip"] else "bilinmiyor"
        obek.setdefault(sh, []).append(x)
    def _etiket(sh):
        if sh in SAHIP_ETIKET:
            return SAHIP_ETIKET[sh]
        ad = E.ROBOT_METIN.get(sh, (sh, sh))
        return ("Başsız koşu görevleri · %s" % ad[0], "Headless run tasks · %s" % ad[1])
    sira = sorted(obek, key=lambda z: (oncelik.get(z, 2), -len(obek[z]), z))
    if bag:
        ozet = ['<tr data-o><td>%s</td><td>%d</td></tr>' % (m.s("GEO ekibi", "The GEO robot team"), len(ordu))]
        ozet += ['<tr data-o><td>%s</td><td>%d</td></tr>' % (m.s(*_etiket(sh)), len(obek[sh])) for sh in sira]
        p.append(_tablo(m, [("Öbek", "Group"), ("Robot", "Robots")], ozet) +
                 _liste_bag(m, bag, "Tam sayım, ad ad: görev adıyla robotların ve GEO ekibinin adı, koşusu ve tarihi ayrı sayfada",
                            "Full count, by name: the name, runs and dates of every task-named robot and of the GEO robot team are on a separate page"))
        _okunamayan(m, ok, p)
        p.append("</section>")
        return "".join(p)
    # GEO ordusu (adlı, planlı dahil): geleceğe dönük robotlar da burada
    satir = []
    for x in ordu:
        tr, en = next((o[1], o[2]) for o in E.ORDU if o[0] == x["id"])
        # B6 (öz-denetim 1): tabloda tek biçim "… robotu" (envanterdeki özel ad "GEO Robotu" kayıtta aynen kalır). C2: durum EN'de İngilizce.
        tr, en = re.sub(r"Robotu$", "robotu", tr), re.sub(r"Robot$", "robot", en)
        durum = ("%d koşu" % x["kosu"], _say_en(x["kosu"], "runs")) if x["kosu"] else ("planlı · 0 koşu", "planned · 0 runs")
        satir.append('<tr data-r="ordu"><td>%s <small>%s</small></td><td>%d</td><td>%s</td></tr>' % (m.s(_e(tr), _e(en)), m.s(*durum), x["kosu"], _aralik(x)))
    p.append('<details class="tik"><summary>' + m.s("GEO ekibi", "The GEO robot team") + '<span class="rozet">' +
             m.s("%d robot" % len(ordu), _say_en(len(ordu), "robots")) + "</span></summary><div class=\"ic\">" +
             '<p class="aciklama">' + m.s("Lider robot ölçer, kurar, sokar ve yeniden ölçer. Koşusu olmayan robot “planlı · 0 koşu” yazar; uydurma koşu yok.",
                                        "The lead robot measures, builds, places and measures again. A robot with no run says “planned · 0 runs”; no invented runs.") + "</p>" +
             _tablo(m, bas, satir) + "</div></details>")
    # Süzgeç iki ayrı görevi aynı görünen ada indirirse (ör. talimat kuyruğu atılınca) "sıra/toplam" eklenir: aynı görünen ayrı görevleri
    # ayırma kuralı envanterdekiyle aynı (adın sonundaki · i/n). Satır ve sayı değişmez.
    import kur_kelime                                  # görev adındaki iç terim (fiş · başsız) sade Türkçe
    gorunen = {id(x): kur_kelime.ic_terim(k59_metin.oturum_oneksiz(_robot_ad(x["ad"]))) for x in gr}   # oturum başlığı öneki görünür metinde 0 (5 Eki)
    esler = collections.defaultdict(list)
    for x in gr:
        esler[E.katla(gorunen[id(x)])].append(x)
    for xs_ in esler.values():
        if len(xs_) > 1:
            for i, x in enumerate(xs_, 1):
                gorunen[id(x)] += " · %d/%d" % (i, len(xs_))
    for sh in sira:
        xs = obek[sh]
        et = _etiket(sh)
        satir = []
        for x in xs:
            alt = "".join("<br><small>↳ %s (%d)</small>" % (_e(k59_metin.oturum_oneksiz(gorunen_ad(a["ad"])[0])), a["kosu"]) for a in x["alt"])
            if x.get("birlesen"):                    # K50: birleşen robotun koşusu satırında ("×110 koşu")
                alt = ("<br><small>" + (m.s("×%d koşu · %d tur tek robot" % (x["kosu"], x["birlesen"]),
                                            "×%s · %d rounds as one robot" % (_say_en(x["kosu"], "runs"), x["birlesen"])) if x["kural"] == "tur" else
                                        m.s("×%d koşu · %d numaralı görev tek robot" % (x["kosu"], x["birlesen"]),
                                            "×%s · %d numbered tasks as one robot" % (_say_en(x["kosu"], "runs"), x["birlesen"])))
                       + "</small>" + alt)
            satir.append('<tr data-r="gorev"><td>%s%s</td><td>%d</td><td>%s</td></tr>' % (_e(gorunen[id(x)]), alt, x["kosu"], _aralik(x)))
        p.append('<details class="tik"><summary>' + m.s(*et) + '<span class="rozet">' + m.s("%d robot" % len(xs), _say_en(len(xs), "robots")) +
                 "</span></summary><div class=\"ic\">" + _tablo(m, bas, satir) + "</div></details>")
    _okunamayan(m, ok, p)
    p.append("</section>")
    return "".join(p)

def _okunamayan(m, ok, p):
    if ok.get("okunamadi"):
        p.append('<p class="aciklama">' + m.s(
            "████ okunamadı: bu bilgisayardaki %d öteki hesabın %d'inde de Claude koşuyor; dökümüne erişim izni yok, robotları bu sayıya girmedi."
            % (ok.get("hesap", 0), ok["okunamadi"]),
            "████ could not be read: Claude also runs in %d of the %d other accounts on this computer; there is no permission to read its transcripts, so its robots are not in this count."
            % (ok["okunamadi"], ok.get("hesap", 0))) + "</p>")

DURUM_ISARET = {"acik": "●", "yuklu": "●", "kurulu": "●", "kapali": "○", "zamanlayici_kapali": "○", "onay": "◐"}
def sistem_siniflari(m, v, k, kim):
    st, say = v.get("sistem_tam") or [], v["sayilar"]["sistem"]
    ozet_tr = " · ".join("%s %d" % (E.SISTEM_SINIF_METIN[x["sinif"]][0].lower(), len(x["satir"])) for x in st)
    ozet_en = " · ".join("%s %d" % (E.SISTEM_SINIF_METIN[x["sinif"]][1].lower(), len(x["satir"])) for x in st)
    p = ['<p class="duz">' + m.s("%d sistem, %d sınıf: %s. Her satır diskten ya da kayıttan sayıldı; akışların açık/kapalı durumu canlı listeden." % (say, len(st), ozet_tr),
                                "%d systems in %d classes: %s. Every row was counted from disk or records; whether a flow is on or off comes from the live list." % (say, len(st), ozet_en)) + " " + _iz(k, kim, ["a0GjG6td", "XJUqWH34"]) + "</p>"
         '<p class="aciklama">' + m.s("● açık ya da yüklü · ○ kapalı · ◐ kurulu, sayıya girmesi lider robot onayı bekliyor. Otomasyon akışlarının adı canlı listenin satırında %d harfte kesili gelir (“…”); aynı görünen akışlar “sıra/toplam” ile ayrılır, her satır listede ayrı bir akıştır. Adda ████, kayıtta olup yayına çıkmayan bir parçadır (kaynağın özel adı, iç dosya adı ya da kimlik); satır yine sayılır." % E.N8N_AD_KESIM,
                                     "● on or loaded · ○ off · ◐ installed, awaiting the lead robot's approval to count. Flow names arrive cut at %d characters in the live list row (“…”); flows that look the same are told apart by “number/total”, and every row is a separate flow in the list. ████ in a name is a part that is in the record but not published (a source's own name, an internal file name or an ID); the row still counts." % E.N8N_AD_KESIM) + "</p>"]
    for x in st:
        satir = ['<tr><td>%s</td><td>%s</td></tr>' % (_e(y["ad"]), DURUM_ISARET.get(y.get("durum"), "")) for y in x["satir"]]
        p.append('<details class="tik"><summary>' + m.s(*E.SISTEM_SINIF_METIN[x["sinif"]]) + '<span class="rozet">' +
                 m.s("%d sistem" % len(x["satir"]), _say_en(len(x["satir"]), "systems")) + "</span></summary><div class=\"ic\">" +
                 _tablo(m, [("Ad", "Name"), ("Durum", "Status")], satir) + "</div></details>")
    return "".join(p)

ARAC_TUR = {"arac_cagrisi": ("Araç çağrısı adları (döküm)", "Tool call names (transcripts)"),
            "komut": ("Kabuk programları", "Shell programs"), "betik": ("Betikler", "Scripts")}
def arac_listesi(m, v, k, kim, bag=None):
    """Araçlar ad ad (türe göre üç tablo). bag: özet kipi (sayı cümlesi + tam listeye bağlantı); None: tam liste."""
    at, s = v.get("arac_tam") or [], v["sayilar"]
    n = {t: sum(1 for x in at if x["tur"] == t) for t in ARAC_TUR}
    # Öz-denetim 1 C1 (27 Eyl): söz "adı gizli araç listede ████ olarak durur" diyordu, listede ████ satırı 0 (2041/2071). Envanter gizli
    # araçların yalnız SAYISINI tutar (tür ve çağrı kayıtta yok), satır basmak uydurma olurdu: söz ölçülene göre düzeltildi.
    liste_cagri = sum(x["cagri"] for x in at if x["tur"] == "arac_cagrisi")
    p = ['<p class="duz">' + m.s(
            "%d araç: dökümdeki araç çağrısı adı %d · Bash'in çalıştırdığı kabuk programı %d · betik %d · adı gizli %d. Toplam %d araç çağrısı; araç çağrısı adları tablosunda ad ad %d çağrı var, kalan %d çağrı listede satırı olmayan adlarda. Kabuk programı ve betik tablolarındaki sayı, Bash çağrılarının içinde çalışan program sayısıdır; bu toplama eklenmez. Kabuk programı, bir Bash komutunun çalıştırdığı addır: PATH'teki program ya da kabuk yerleşiği (cd, set gibi); betik, yorumlayıcıyla ya da yoluyla çalıştırılan dosyadır (yol parçası düşer, yalnız dosya adı). Değişken ataması ve tırnak içindeki kod araç sayılmaz. Adı gizli: adı kayıtta olup yayına çıkmayan araç (yol, sır, iç dosya adı ya da kimlik taşıyor); listede satırı yok, yalnız bu sayıya girer. Listede %d araç ad ad."
            % (s["arac_tam"], n["arac_cagrisi"], n["komut"], n["betik"], s["arac_gizli"], s["arac_cagrisi"], liste_cagri, s["arac_cagrisi"] - liste_cagri, len(at)),
            "%d tools: %d tool call names in the transcripts · %d shell programs run by Bash · %d scripts · %d with a hidden name. %d tool calls in total; the tool call names table lists %d of them by name, the other %d are under names with no row in the list. The number in the shell program and script tables counts programs run inside Bash calls; it is not added to this total. A shell program is the name a Bash command runs: a program on the PATH or a shell builtin (such as cd or set); a script is a file run through an interpreter or by its path (the path is dropped, only the file name stays). Variable assignments and quoted code are not counted as tools. Hidden name: a tool whose name is in the record but not published (it holds a path, a secret, an internal file name or an ID); it has no row in the list and is counted only in this number. %d tools are listed by name."
            % (s["arac_tam"], n["arac_cagrisi"], n["komut"], n["betik"], s["arac_gizli"], s["arac_cagrisi"], liste_cagri, s["arac_cagrisi"] - liste_cagri, len(at))) + " " + _iz(k, kim, ["a0GjG6td", "XJUqWH34"]) + "</p>"]
    if bag:
        p.append(_liste_bag(m, bag + "#" + ARAC_LISTE_ID, "Tam sayım, ad ad: adı yayında olan %d aracın adı ve çağrı sayısı ayrı sayfada" % len(at),
                            "Full count, by name: the name and call count of the %d tools with a published name are on a separate page" % len(at)))
        return "".join(p)
    for t in ARAC_TUR:
        satir = ['<tr data-a><td>%s</td><td>%d</td></tr>' % (_e(x["ad"]), x["cagri"]) for x in at if x["tur"] == t]
        p.append('<details class="tik"><summary>' + m.s(*ARAC_TUR[t]) + '<span class="rozet">' + m.s("%d araç" % n[t], _say_en(n[t], "tools")) +
                 "</span></summary><div class=\"ic\">" + _tablo(m, [("Ad", "Name"), ("Çağrı", "Calls")], satir) + "</div></details>")
    return "".join(p)

def arac_listesi_bolumu(m, v, k, kim):
    """Alt sayfa (/robots/kadro) için araçlar ad ad bölümü: arac_listesi'nin tam kipi kendi başlığıyla."""
    return ('<section class="bolum" id="%s"><h2 class="gozetim">' % ARAC_LISTE_ID + m.s("Araçlar ad ad", "Every tool by name") + "</h2>" +
            arac_listesi(m, v, k, kim) + "</section>")

def ek_kategoriler(m, v, k, kim):
    ek = v.get("ek") or []
    p = ['<section class="bolum" id="ek"><h2 class="gozetim">' + m.s("Ek kategoriler: kadronun izi", "More categories: the crew's trail") + "</h2>"
         '<p class="duz">' + m.s("Robot, sistem ve araç dışında sayılan her şey: talimat, referans, karar, kanıt ve ötekiler. Hesaplarda yalnız ad, sırlarda ve iş ortaklarında yalnız sayı yazar.",
                                "Everything counted beyond robots, systems and tools: instructions, references, decisions, evidence and more. Accounts show names only; secrets and clients show counts only.") + " " + _iz(k, kim, ["a0GjG6td", "XJUqWH34"]) + "</p>"
         '<div class="ek-izgara">']
    for x in ek:
        par = " · ".join("%s %s" % ("████" if q["sayi"] is None else str(q["sayi"]), E.EK_PARCA[q["id"]][0]) for q in x["parca"])
        par_en = " · ".join("%s %s" % ("████" if q["sayi"] is None else str(q["sayi"]),
                                       E.EK_PARCA[q["id"]][2] if q["sayi"] == 1 and len(E.EK_PARCA[q["id"]]) > 2 else E.EK_PARCA[q["id"]][1])
                            for q in x["parca"])
        buyuk = getattr(E, "EK_BUYUK", {}).get(x["id"])
        toplam = sum(q["sayi"] or 0 for q in x["parca"] if not buyuk or q["id"] in buyuk)
        ad = (": " + ", ".join(x["adlar"])) if x.get("adlar") else ""
        p.append('<div class="ek-kart"><b>%d</b><span>' % toplam + m.s(E.EK_METIN[x["id"]][0], E.EK_METIN[x["id"]][1]) +
                 "</span><small>" + m.s(par + _e(ad), par_en + _e(ad)) + "</small></div>")
    p.append("</div></section>")
    return "".join(p)


# ——— KESME İŞARETİ: tek biçim (’) · öz-denetim 7-c (kıvrık 5 · düz 36); şef 26 Eyl: "kesme işareti tek biçim (’)" ————————————
# Harf ya da sayıdan sonra harften önce (Recla'nın · 21'i · agent's) ya da İngilizce çoğul iyelik (robots' data · runs' 8);
# öz-denetim 8 (Robotlar/site/kayit/20260926-014233): çoğul iyelik yakalanmıyordu, EN'de iki biçim kalmıştı.
_KESME = re.compile(r"(?<=[^\W_])'(?=[^\W\d_])|(?<=[sS])'(?=[\s,.;:)])")
def kesme(s):
    """Harf arasındaki düz kesme işaretini (Recla'nın · Recla's) tipografik kesmeye (’) çevirir; tırnak ve kod dokunulmaz."""
    return _KESME.sub("’", s)


# ——— ROZET KAPISI: ortak CSS'te .rozet white-space:nowrap; uzun rozet 375 px'te sağdan taşar (26 Eyl ölçümü: 4 öğe) ———————
ROZET_EN_COK = 24

def rozet_kapisi(h, en):
    """Kadro bölümlerindeki her rozetin TR ve EN metni en çok ROZET_EN_COK karakter. en: {i18n anahtarı: EN metni}."""
    uzun = []
    for kk, tr in re.findall(r'<span class="rozet"><span data-i18n="(k\d+)">([^<]*)</span>', h):
        for t in (tr, en.get(kk, "")):
            if len(t) > ROZET_EN_COK:
                uzun.append(t)
    if uzun:
        raise KadroDurdu("kadro: rozet %d karakteri aşıyor (375 px'te taşar): %r. BASILMADI" % (ROZET_EN_COK, uzun[:3]))
    return True


# ——— SIRA KAPISI (basılı sayfa) ———————————————————————————————————————————————————————————————————————————————
_BOS = {"br", "img", "hr", "input", "meta", "link", "source", "wbr"}
_ETIKET = re.compile(r"<(/?)([a-zA-Z][a-zA-Z0-9]*)\b[^>]*?(/?)>")

def _tepe_araliklari(h):
    """data-tepe="1..4" öğelerinin [başlangıç, bitiş) aralıkları (etiket yığınıyla; boş öğeler sayılmaz)."""
    yigin, aralik = [], {}
    for x in _ETIKET.finditer(h):
        kapan, ad, kendi = x.group(1), x.group(2).lower(), x.group(3)
        if ad in _BOS or kendi:
            continue
        if not kapan:
            t = re.search(r'data-tepe="(\d)"', x.group(0))
            yigin.append((ad, x.start(), t.group(1) if t else None))
            continue
        while yigin:
            a, bas, t = yigin.pop()
            if t:
                aralik[t] = (bas, x.end())
            if a == ad:
                break
    return aralik

def _kaynak_adlari():
    return list(E.KAYNAK_ALAN.values())

def sayfa_sira_kapisi(doc, son_isaret='data-tepe="4"'):
    """SAYFA düzeyi (hero dahil): görünür gövdede hero'nun başından tepe 4'ün başına kadar hiçbir robot adı ve kaynak alanı adı yok;
    ilk anılan tepe adı The Reader. Site geneli başlık satırı (<header>) kapsam dışı: hero'dan başlanır (şef 25 Eyl 23:4x: ayrı fiş).
    son_isaret: tepe kartları olmayan alt sayfada (/robots/kadro) aralığın sonu ilk ad listesidir; kural aynı: listeden önce başka robot
    ya da kaynak alanı adı yok, ilk anılan tepe adı The Reader."""
    g = re.sub(r"<script[\s>][\s\S]*?</script>|<style[\s>][\s\S]*?</style>", "", doc)
    bas, son = g.find('<section class="hero"'), g.find(son_isaret)
    if bas < 0 or son < 0 or son < bas:
        raise KadroDurdu("sıra: hero ya da %s bulunamadı. BASILMADI" % son_isaret)
    on = re.sub(r"<[^>]+>", " ", g[bas:son])
    sizan = [a for a in _robot_adlari() + _kaynak_adlari() if _ad_yeri(a, on) >= 0]
    if sizan:
        raise KadroDurdu("sıra: tepeden önce robot ya da kaynak alanı adı: %r. BASILMADI" % sizan)
    ilk = [(on.find(a), a) for a in ("The Reader", "The Run Keyboard", TEPE_RECLA, "One Key") if a in on]
    if not ilk or sorted(ilk)[0][1] != "The Reader":
        raise KadroDurdu("sıra: sayfada ilk anılan tepe adı The Reader olmalı: %r. BASILMADI" % [a for _, a in sorted(ilk)])
    return True

# K59 (29 Eyl, kullanıcı 02:43 iç unvanlar "Müşteri sayfasından çıksın"; ders 20260929-K59-ISIM-METINLERI-KARAR.md:43): tepe 2'nin
# başlığı unvan değil, kayıttaki tanımından ("Recla’nın lider robotu", envanter.ROBOT_METIN). Kapılar bu sabitle sayar.
TEPE_RECLA = "Recla · lider robot"

BOLUM_SIRASI = ("kadro", "robotlar", "robot-listesi", "isci-asistan", "sistemler", "araclar", "numarali", "kaynaklar", "ek")

def _robot_adlari():
    return [t[0] for rid, t in E.ROBOT_METIN.items() if rid != "reader-claude"] + [o[1] for o in E.ORDU] + \
           [t[0] for t in E.NUMARALI_METIN.values()] + [t[0].split(" · ")[0] for t in E.ACIKLANMAMIS_METIN.values()]

def _ad_yeri(ad, metin):
    """Robot adının metindeki ilk yeri (yoksa -1). Ad rakamla başlıyorsa önünde rakam olmamalı: ölçüm saati "00:06. Robotların" /
    "06:36. Robotların" "6. Robot" sayılıyordu; tepe kontrolü de araç sırası kontrolü de saate bağlı durdu (V22 · 6 Eki)."""
    m = re.search(("(?<![0-9])" if ad[:1].isdigit() else "") + re.escape(ad), metin)
    return m.start() if m else -1

def hiyerarsi_kapisi(h):
    """Basılı kadro HTML'inde sıra (kullanıcı 25 Eyl 23:0x-23:2x): tepe dört öğe data-tepe 1..4, bu sırayla ve BİTİŞİK (aralarında
    boşluktan başka bir şey yok); tepe 4'ten önce hiçbir başka robotun adı yok ve ilk anılan ad The Reader; bölümler kadro · adlı robotlar
    · işçi asistanları · sistemler · araçlar · numaralı robotlar · kaynak alanları sırasıyla; 6. Robot araçlardan sonra. Bozuksa DURUR."""
    ar = _tepe_araliklari(h)
    if sorted(ar) != ["1", "2", "3", "4"]:
        raise KadroDurdu("sıra: tepe öğeleri eksik (%r). BASILMADI" % sorted(ar))
    for i in range(1, 4):
        if ar[str(i)][0] >= ar[str(i + 1)][0] or h[ar[str(i)][1]:ar[str(i + 1)][0]].strip():
            raise KadroDurdu("sıra: tepe %d ile %d bitişik değil ya da arasına bir şey girdi: %r. BASILMADI"
                             % (i, i + 1, h[ar[str(i)][1]:ar[str(i + 1)][0]][:60]))
    on = re.sub(r"<[^>]+>", " ", h[:ar["4"][0]])
    sizan = [a for a in _robot_adlari() if _ad_yeri(a, on) >= 0]
    if sizan:
        raise KadroDurdu("sıra: tepeden önce başka robot adı: %r. BASILMADI" % sizan)
    ilk = [(on.find(a), a) for a in ("The Reader", "The Run Keyboard", TEPE_RECLA, "One Key") if a in on]
    if [a for _, a in sorted(ilk)] != ["The Reader", "The Run Keyboard", TEPE_RECLA, "One Key"]:
        raise KadroDurdu("sıra: tepe adları ilk anılışta The Reader · The Run Keyboard · " + TEPE_RECLA + " · One Key olmalı, bulunan %r. BASILMADI"
                         % [a for _, a in sorted(ilk)])
    yer = [(h.find('<section class="bolum" id="%s"' % b), b) for b in BOLUM_SIRASI]
    yer = [(i, b) for i, b in yer if i >= 0]
    if [b for _, b in sorted(yer)] != [b for _, b in yer]:
        raise KadroDurdu("sıra: bölümler %r sırasında, beklenen %r. BASILMADI" % ([b for _, b in sorted(yer)], [b for _, b in yer]))
    ar_i, ka_i = h.find('id="araclar"'), h.find('id="kaynaklar"')
    for a in [t[0] for t in E.NUMARALI_METIN.values()]:
        i = _ad_yeri(a, h)
        if i >= 0 and ar_i >= 0 and not (ar_i < i and (ka_i < 0 or i < ka_i)):
            raise KadroDurdu("sıra: %s araçlardan sonra, kaynak alanlarından önce durmalı. BASILMADI" % a)
    return True


# ——— 6 · kaynak alanları ——————————————————————————————————————————————————————————————————————————————
def kaynaklar(m, v, k, kim, bitmis=None, iz=None):
    """bitmis: okuması bitmiş alanların kimlikleri (kur_ortak.KART_BITMIS); verilirse cümle ikiye ayırır. iz: (TR, EN) sayfanın
    kaynak izi sayı cümlesi (kur_r'de yer tutucu); hero'dan buraya alındı: alan adları tepeden önce görünmez (şef 25 Eyl 23:4x)."""
    ka = v["kaynak_alanlari"]
    sira = ["strategic-marketing", "ai-automation", "business-mastery", "profit-systems"]
    ka = sorted(ka, key=lambda x: sira.index(x["id"]) if x["id"] in sira else 99)
    ek_tr = ek_en = ""
    if bitmis is not None:
        b = [E.KAYNAK_ALAN[x["id"]] for x in ka if x["id"] in bitmis]
        s_ = [E.KAYNAK_ALAN[x["id"]] for x in ka if x["id"] not in bitmis]
        if b:
            ek_tr += " %s okuması bitti." % " ve ".join(b)
            ek_en += " Reading of %s is finished." % " and ".join(b)
        if s_:
            ek_tr += " %s okuması sürüyor." % " ve ".join(s_)
            ek_en += " Reading of %s is still going on." % " and ".join(s_)
    return ('<section class="bolum" id="kaynaklar"><h2 class="gozetim">' + m.s("Kaynak alanları: robotların okuduğu müfredat", "Source fields: the curriculum the robots read") + "</h2>"
            '<div class="sifir">' + "".join('<div><b>%d</b><span>%s</span></div>' % (x["kayit"], _e(E.KAYNAK_ALAN[x["id"]])) for x in ka) + "</div>"
            '<p class="aciklama">' + m.s(
                "Toplam %d kaynak kaydı; her biri kaynak izli bir kart.%s Sayfadaki küçük kodlar bu kayıtlara gider.%s" % (v["sayilar"]["kaynak_kayit"], ek_tr, (" " + iz[0]) if iz else ""),
                "%d source records in total; each one is a card with a Source Trail.%s The small codes on this page lead to these records.%s" % (v["sayilar"]["kaynak_kayit"], ek_en, (" " + iz[1]) if iz else "")) +
            "</p></section>")


# ——— kapı: yeni bölümlerde yasak sözcük ve biçim 0 ——————————————————————————————————————————————————————————
def kadro_kapisi(parca_html, m_tr, m_en):
    """Yeni bölümlerin görünür metni + TR/EN sözlük değerleri: "ders", "kampüs", para sözcükleri, e-posta, mutlak yol, adres,
    oturum başlığı öneki (k59_metin.OTURUM_BASLIGI) 0."""
    metin = re.sub(r"<[^>]+>", " ", parca_html) + " " + " ".join(m_tr) + " " + " ".join(m_en)
    if re.search(r"geo robotu.{0,4}na hizmet", E.katla(metin)):
        raise KadroDurdu("kadro: \"Her şey GEO Robotu'na hizmet ediyor\" amaç cümlesi sayfaya yazılmaz (kullanıcı 25 Eyl 23:0x). BASILMADI")
    if re.search(r"empire|imparatorluk", E.katla(metin)):
        raise KadroDurdu("kadro: büyük söz (empire) ölçülmüş iş ortağı sonucu gelene dek gizli (21-IS-LISTESI-24eyl.md:66 madde 5). BASILMADI")
    y = YASAK_YENI.search(E.katla(metin))
    if y:
        raise KadroDurdu("kadro: yeni bölümde yasak sözcük: %r. BASILMADI" % y.group(0))
    y = E._YASAK.search(metin)
    if y:
        raise KadroDurdu("kadro: yeni bölümde yasak biçim (e-posta · @kullanıcı adı · yol · adres): %r. BASILMADI" % y.group(0)[:30])
    y = k59_metin.OTURUM_BASLIGI.search(metin)     # 6 Eki (#145 denetçi ◐): /robots/kadro'da iç oturum başlığı 0 (kalici.kapi'nin eşi)
    if y:
        raise KadroDurdu("kadro: görünür metinde oturum başlığı öneki %r (k59_metin.oturum_oneksiz). BASILMADI" % y.group(1))
    return True


class _M:
    def __init__(self): self.tr = {}; self.en = {}; self.n = 0
    def s(self, tr, en):
        self.n += 1; kk = "k%d" % self.n; self.tr[kk] = tr; self.en[kk] = en
        return '<span data-i18n="%s">%s</span>' % (kk, tr)

def sina_html(v, ham=False):
    """envanter.py --sina için: sahte veriden bütün kadro bölümlerini sayfadaki sırayla basar (çip sözlüğü sınırsız). ham: yalnız HTML."""
    m = _M()
    k = lambda *ids: '<span class="kaynak">' + "".join('<code class="k">%s</code>' % i for i in ids) + "</span>"
    kim = set(E.bilinen_izler()) | {"XJUqWH34", "a0GjG6td", "SJ9l98kf", "01M080C5", "01M0YYWE", "lX9YlG3M"}
    h = (kadro(m, v, k, kim) + robotlar(m, v, k, kim) + robot_listesi(m, v, k, kim) + isci_asistan(m, v, k, kim) + sistemler(m, v, k, kim) +
         araclar(m, v, k, kim) + numarali(m, v, k, kim) + kaynaklar(m, v, k, kim) + ek_kategoriler(m, v, k, kim))
    kadro_kapisi(h, m.tr.values(), m.en.values())
    hiyerarsi_kapisi(h)
    rozet_kapisi(h, m.en)
    return h if ham else h + json.dumps(m.tr, ensure_ascii=False) + json.dumps(m.en, ensure_ascii=False)
