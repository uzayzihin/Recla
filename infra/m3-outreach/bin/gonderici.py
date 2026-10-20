"""m3 gönderici modülü · KİLİTLİ (DKS §DP · fiş 1013 EK 2).

Canlı tarif: (07) AI Outreach (05) yerel:121-124 (pitch + 3 takip aynı thread) · (05) yerel:37 · :52 (3-2-2) ·
(06) yerel:22 (Gmail API). Gönderim Gmail API `users.messages.send` ile, takipler aynı threadId + In-Reply-To.

Kilit katmanları (hepsi geçilmeden ağ modülü içe aktarılmaz bile):
  1. PAKET_PASIF sabiti True → RET. Açılış = bu satırın değiştiği ayrı fiş + PR + The Reader "evet".
  2. config _recla_acik True değilse → RET.
  3. config test_mode True ise → RET (gerçek gönderim yolu; kuru koşu ayrı fonksiyon).
  4. OAuth jetonu ortamda yoksa → RET (credential 0; Recla'nın anahtarı 0, §CO1).
Kuru koşu (`kuru_kuyruk`) yalnız mesaj nesnesini kurar: ağ 0, bellek yazımı 0.
"""
import base64, json, os, re
# email.message / email.utils (stdlib) socket + urllib.parse'ı yükler (çağrı yok); denetçi B1 → yalnız mesaj_kur içinde,
# böylece `import gonderici` ve kilit yolu ağ ile ilgili hiçbir modül yüklemez.

PAKET_PASIF = True
GMAIL_GONDER = "https://gmail.googleapis.com/gmail/v1/users/me/messages/send"   # izinli ağ: Gmail (DKS §CJ)
ADIMLAR = ("pitch", "fu1", "fu2", "fu3")
YER_RE = re.compile(r"\{\{\s*([a-zA-Z_]+)\s*\}\}")


class Kilit(Exception):
    pass


def doldur(metin, degisken):
    """{{ad}} yer tutucuları doldurur; eksik değişken → None (o lead'e o temas kurulmaz)."""
    eksik = [a for a in YER_RE.findall(metin) if not str(degisken.get(a, "")).strip()]
    if eksik:
        return None, eksik
    return YER_RE.sub(lambda m: str(degisken[m.group(1)]), metin), []


def mesaj_kur(adim, sablon, lead, gonderen, onceki):
    """Bir temasın MIME iletisini kurar. onceki = {'subject','message_id','thread_id'} (pitch'ten), takiplerde zorunlu."""
    from email.message import EmailMessage
    from email.utils import make_msgid
    t = sablon["templates"][adim]
    degisken = dict(lead)
    degisken.setdefault("sender_name", gonderen.get("sender_name", ""))
    if adim == "pitch":
        konu, eksik = doldur((t.get("subject_options") or [""])[0], degisken)
    else:
        if not onceki or not onceki.get("message_id") or not onceki.get("thread_id"):
            raise Kilit(f"{adim}: pitch thread'i yok (takip yalnız aynı thread'de)")
        degisken["original_subject"] = onceki["subject"]
        konu, eksik = doldur(t["subject"], degisken)
    govde, eksik2 = doldur(t["body"], degisken)
    if eksik or eksik2:
        return None, sorted(set(eksik + eksik2))
    m = EmailMessage()
    m["To"] = lead["email"]
    m["From"] = gonderen["adres"]
    m["Subject"] = konu
    m["Message-ID"] = make_msgid(domain=gonderen["adres"].split("@", 1)[1])
    if adim != "pitch":
        m["In-Reply-To"] = onceki["message_id"]
        m["References"] = onceki["message_id"]
    # (03) şablon: HTML yalnız paragraf; burada düz metin + paragraf HTML alternatifi
    m.set_content(govde)
    m.add_alternative("".join(f"<p>{p}</p>" for p in govde.split("\n\n")), subtype="html")
    istek = {"raw": base64.urlsafe_b64encode(m.as_bytes()).decode()}
    if adim != "pitch":
        istek["threadId"] = onceki["thread_id"]
    return {"adim": adim, "konu": konu, "message_id": m["Message-ID"], "in_reply_to": m["In-Reply-To"], "istek": istek}, []


def kilit_denetle(c):
    """Varsayılan KİLİTLİ: alan yoksa ya da tam True/False değilse kilit kapalı kalır (denetçi B2)."""
    if PAKET_PASIF:
        raise Kilit("paket_pasif: açılış ayrı fiş + The Reader 'evet' (DKS §DO3 · §DP4)")
    if c.get("_recla_acik") is not True:
        raise Kilit("acik_degil")
    if c.get("test_mode") is not False:
        raise Kilit("test_mode")
    if not os.environ.get(c.get("_recla_google_jeton_env") or "M3_GOOGLE_OAUTH_TOKEN_JSON"):
        raise Kilit("credential_yok")


def gonder_bir(c, mesaj):
    """Gerçek gönderim. Kilit geçilmeden _gmail_cagir çağrılmaz, ağ modülü yüklenmez."""
    kilit_denetle(c)
    return _gmail_cagir(c, mesaj["istek"])


def _gmail_cagir(c, istek):  # pragma: canlıda sınanmadı (açılış fişinde ölçülür)
    import urllib.request  # ağ modülü YALNIZ burada, kilitten sonra
    jeton = json.loads(os.environ[c.get("_recla_google_jeton_env") or "M3_GOOGLE_OAUTH_TOKEN_JSON"])
    r = urllib.request.Request(GMAIL_GONDER, data=json.dumps(istek).encode(), method="POST")
    r.add_header("Authorization", "Bearer " + jeton["access_token"])  # yenileme akışı ████ açılış fişi
    r.add_header("Content-Type", "application/json")
    with urllib.request.urlopen(r, timeout=30) as f:
        return json.loads(f.read().decode())       # {id, threadId}


def kuru_kuyruk(sablon, lead_listesi, gonderen):
    """Sentetik veride dört temasın kuyruğunu kurar: konu, thread bağı, In-Reply-To. Ağ 0."""
    cikti = []
    for lead in lead_listesi:
        onceki, dizi, atlanan = None, [], None
        for adim in ADIMLAR:
            m, eksik = mesaj_kur(adim, sablon, lead, gonderen, onceki)
            if m is None:
                atlanan = {"adim": adim, "eksik": eksik}
                break
            if adim == "pitch":
                onceki = {"subject": m["konu"], "message_id": m["message_id"], "thread_id": "kuru-thread-" + lead["email"]}
            dizi.append({"adim": adim, "konu": m["konu"], "thread": m["istek"].get("threadId", "(yeni)"),
                         "in_reply_to_pitch": m["in_reply_to"] == onceki["message_id"]})
        if atlanan:
            dizi = []   # dizinin bir adımı kurulamıyorsa pitch de kuyruğa girmez (yarım dizi yok)
        cikti.append({"lead": lead["email"], "dizi": dizi, "atlanan": atlanan})
    return cikti
