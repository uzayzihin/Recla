#!/usr/bin/env python3
"""m3 outreach paketi · PASİF (gönderim 0, dış istek 0).

Tarif: canlı AA (04) 3. Selling The Future/(05) Outreach Engine - Written Pathway/(07) AI Outreach (DKS §DP1).
  yapılandırma → leads (m1 çıktısı) → takvim → cevap izleme (saatlik nabız) → bildirim.
Koştuğu yer: iş ortağının SUNUCUSU (DKS §DP3a · §CZ). Mac'te koşmaz; sabit yol/anahtar 0 (§CQ7).

Alt komutlar (hepsi yerel; ağ modülü içe aktarılmaz):
  dogrula  --config C [--sablon T]           yapılandırma + şablon kapısı
  ice-al   --config C --csv F --db D         Lead Finder CSV → yerel bellek (kişi süzgeci §CC)
  takvim   --config C --db D --baslangic ISO dört temasın planı (gönderim YOK, yalnız 'planlanan')
  gonder   --config C --db D [--kuru]        gönderici (KİLİTLİ, gonderici.py): --kuru yalnız kuyruk/thread kurar;
                                             kuru değilse her çağrı kilitte RET (ağ modülü yüklenmez)
  nabiz    --config C --db D --kuru K        saatlik nabız: K = sabitlenmiş gelen kutusu JSON'u
                                             (canlı okuma _recla_acik=false iken koşmaz)
Çıkış: JSON (stdout). Kapı RET → çıkış kodu 2.
Python 3.9 uyumlu, yalnız standart kütüphane.
"""
import argparse, csv, datetime as dt, json, os, random, re, sqlite3, sys, unicodedata

KOK = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

# ── Türkçe katlama (Recla CLAUDE.md §2 · rcTrKatla karşılığı): iki tarafa da uygulanır ──
_TR = str.maketrans({"ç": "c", "ğ": "g", "ı": "i", "İ": "i", "I": "i", "ö": "o", "ş": "s", "ü": "u",
                     "Ç": "c", "Ğ": "g", "Ö": "o", "Ş": "s", "Ü": "u"})


def katla(s):
    s = (s or "").translate(_TR)
    s = unicodedata.normalize("NFKD", s)
    return "".join(c for c in s if not unicodedata.combining(c)).lower()


# ── §CC kişi verisi kapısı ──
# Ücretsiz posta sağlayıcıları (§CC5 listesi + yaygın uzantılar) → RET
UCRETSIZ = {"gmail.com", "googlemail.com", "hotmail.com", "hotmail.com.tr", "outlook.com", "outlook.com.tr",
            "live.com", "msn.com", "yahoo.com", "yahoo.com.tr", "ymail.com", "yandex.com", "yandex.com.tr",
            "yandex.ru", "icloud.com", "me.com", "mac.com", "proton.me", "protonmail.com", "aol.com", "mail.ru", "gmx.com"}
# Kurumsal kutu = rol adresi (§CC1 "kurumsal kutu"). İzin listesi: listede olmayan yerel kısım kişiyi tanımlayabilir → RET.
# [TÜRETİLDİ: liste] ders kişi adresine yazmayı öğretir; kapı H dersi ezer (§CC).
ROL_KUTU = {"info", "iletisim", "contact", "hello", "merhaba", "bilgi", "randevu", "destek", "support", "satis", "sales",
            "office", "ofis", "admin", "yonetim", "muhasebe", "hr", "ik", "kariyer", "basvuru", "rezervasyon",
            "booking", "klinik", "clinic", "team", "ekip", "mail", "posta", "help", "yardim", "siparis", "order"}
EPOSTA_RE = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")


def eposta_kapisi(adres):
    """(geçer_mi, sebep). Yalnız kurumsal rol kutusu geçer."""
    a = katla(adres).strip()
    if not EPOSTA_RE.match(a):
        return False, "biçim"
    yerel, alan = a.split("@", 1)
    if alan in UCRETSIZ:
        return False, "ucretsiz_saglayici"
    if yerel not in ROL_KUTU:
        return False, "rol_kutusu_degil"
    return True, ""


# ── yapılandırma kapısı ──
ZORUNLU = ["daily_max_outreach_emails", "business_hours_start", "business_hours_end", "reply_check_interval_minutes",
           "send_delay_seconds_min", "send_delay_seconds_max", "skip_weekends", "test_mode", "follow_up_delays_days",
           "_recla_acik"]


def config_oku(yol):
    with open(yol, encoding="utf-8") as f:
        return json.load(f)


def config_kapisi(c):
    hatalar = []
    for k in ZORUNLU:
        if k not in c:
            hatalar.append(f"eksik:{k}")
    if c.get("_recla_acik") is not False:
        hatalar.append("acik_true:pasif_paket")          # açılış m2 + avukat + 'evet' sonrası (§DO3 · §DP4)
    if c.get("test_mode") is not True:
        hatalar.append("test_mode_false:pasif_paket")
    if list(c.get("follow_up_delays_days") or []) != [3, 2, 2]:
        hatalar.append("takvim:3-2-2_degil")               # §DP5: (07) 21 Eyl > A059 kaynağı 28 Şub
    if not (0 < int(c.get("daily_max_outreach_emails", 0)) <= 30):
        hatalar.append("gunluk_tavan:1-30")                # (03) vtt:220 "Just leave it at 30."
    if int(c.get("send_delay_seconds_min", 0)) < 240 or int(c.get("send_delay_seconds_max", 0)) < int(c.get("send_delay_seconds_min", 0)):
        hatalar.append("aralik:240-420")                   # (03) vtt:286-289
    gon = katla(c.get("sender_email") or "")
    if gon and (not EPOSTA_RE.match(gon) or gon.split("@", 1)[1] in UCRETSIZ):
        hatalar.append("gonderen:is_alan_adi_degil")        # (01): outreach için alınmış iş e-postası
    uyari = c.get("secondary_alert_email") or ""
    if uyari:
        ok, neden = eposta_kapisi(uyari)
        if not ok:
            hatalar.append(f"bildirim_adresi:{neden}")      # §CG2: kişisel adres yazılmaz, kurumsal kutu
    for k, v in c.items():
        if isinstance(v, str) and re.search(r"(sk-|AIza|ya29\.|-----BEGIN)", v):
            hatalar.append(f"sir_degeri:{k}")              # anahtar değeri dosyada 0; yalnız env adı
    return hatalar


def sablon_kapisi(t):
    """Şablon dolu mu (yer tutucu '████' kalmamış) + izinli yer tutucu. Dolmamış şablon gönderim adayı üretmez."""
    hatalar, izinli = [], set(t.get("izinli_yer_tutucular") or [])
    adimlar = (t.get("templates") or {})
    if list(adimlar.keys()) != ["pitch", "fu1", "fu2", "fu3"]:
        hatalar.append("adimlar:pitch-fu1-fu2-fu3")
    if [adimlar.get(a, {}).get("delay_days") for a in ("pitch", "fu1", "fu2", "fu3")] != [0, 3, 2, 2]:
        hatalar.append("delay_days:0-3-2-2")
    metin = json.dumps(adimlar, ensure_ascii=False)
    if "████" in metin:
        hatalar.append("yer_tutucu:copy_SM_surecinden_bekleniyor")
    for ad in re.findall(r"\{\{\s*([a-zA-Z_]+)\s*\}\}", metin):
        if ad not in izinli:
            hatalar.append(f"bilinmeyen_yer_tutucu:{ad}")
    return hatalar


# ── yerel bellek ──
def db_ac(yol):
    d = sqlite3.connect(yol)
    with open(os.path.join(KOK, "data", "sema.sql"), encoding="utf-8") as f:
        d.executescript(f.read())
    return d


def simdi():
    return dt.datetime.now(dt.timezone.utc).replace(microsecond=0).isoformat()


def olay(d, tur, ayrinti=""):
    d.execute("INSERT INTO olay(zaman,tur,ayrinti) VALUES(?,?,?)", (simdi(), tur, ayrinti))


# CSV sütunları (03) vtt:418-436: email · first_name · company_name · website_domain · phone (+ Lead Finder ek sütunları yok sayılır)
SUTUN = {"email": ["email", "e-posta", "eposta", "email address"], "first_name": ["first_name", "firstname", "first name"],
         "last_name": ["last_name", "lastname", "last name"], "position": ["position", "unvan", "title"],
         "company_name": ["company_name", "companyname", "company", "business name", "isletme"],
         "website_domain": ["website_domain", "domain", "domain url", "website"], "phone": ["phone", "phone number", "telefon"]}


def basliklari_esle(basliklar):
    k = {katla(b).strip(): b for b in basliklar}
    return {alan: next((k[katla(a)] for a in adlar if katla(a) in k), None) for alan, adlar in SUTUN.items()}


def ice_al(c, csv_yol, d):
    rapor = {"okunan": 0, "alinan": 0, "ret": {}, "tekrar": 0}
    with open(csv_yol, encoding="utf-8-sig", newline="") as f:
        r = csv.DictReader(f)
        es = basliklari_esle(r.fieldnames or [])
        if not es["email"] or not es["company_name"]:
            raise SystemExit(json.dumps({"RET": "csv_baslik", "eslesen": es}, ensure_ascii=False))
        for i, satir in enumerate(r, start=2):
            rapor["okunan"] += 1
            al = {k: (satir.get(v) or "").strip() if v else "" for k, v in es.items()}
            ok, neden = eposta_kapisi(al["email"])
            if not ok:
                rapor["ret"][neden] = rapor["ret"].get(neden, 0) + 1
                continue
            if al["first_name"] or al["last_name"]:
                rapor["ret"]["ad_sutunu_dolu"] = rapor["ret"].get("ad_sutunu_dolu", 0) + 1   # §CD4: avukat belgesine dek boş
                continue
            try:
                d.execute("INSERT INTO lead(email,position,company_name,website_domain,phone,kaynak,eklendi) VALUES(?,?,?,?,?,?,?)",
                          (katla(al["email"]), al["position"], al["company_name"], al["website_domain"], al["phone"],
                           f"{os.path.basename(csv_yol)}:{i}", simdi()))
                rapor["alinan"] += 1
            except sqlite3.IntegrityError:
                rapor["tekrar"] += 1                                    # (04) vtt: "deduping the leads"
    olay(d, "ice_al", json.dumps(rapor, ensure_ascii=False))
    d.commit()
    return rapor


# ── takvim: pitch + 3 takip, aynı thread; 3/2/2 gün (§DP5); hafta sonu atlanır; iş saati içinde ──
def is_gunune_kaydir(t, c):
    while c.get("skip_weekends", True) and t.weekday() >= 5:
        t = t + dt.timedelta(days=1)
    bas = dt.time.fromisoformat(c["business_hours_start"])
    son = dt.time.fromisoformat(c["business_hours_end"])
    if t.time() < bas:
        t = t.replace(hour=bas.hour, minute=bas.minute, second=0)
    elif t.time() >= son:
        t = (t + dt.timedelta(days=1)).replace(hour=bas.hour, minute=bas.minute, second=0)
        return is_gunune_kaydir(t, c)
    return t


def takvim(c, d, baslangic, tohum=None):
    """Her bekleyen lead için dört temas planlar. Günlük tavan ve 240-420 sn aralık (03) vtt:286-289.
    Yalnız 'planlanan' yazılır; gönderim alanı NULL kalır (pasif)."""
    rnd = random.Random(tohum)
    t = is_gunune_kaydir(dt.datetime.fromisoformat(baslangic), c)
    gun, gunluk = t.date(), 0
    planlanan = 0
    gecikme = [0] + list(c["follow_up_delays_days"])
    for (lead_id,) in d.execute("SELECT id FROM lead WHERE durum='bekliyor' ORDER BY id").fetchall():
        if gunluk >= c["daily_max_outreach_emails"]:
            t = is_gunune_kaydir((t + dt.timedelta(days=1)).replace(hour=0, minute=0), c)
            gunluk = 0
        if t.date() != gun:
            gun, gunluk = t.date(), 0
        an = t
        for adim, g in zip(("pitch", "fu1", "fu2", "fu3"), gecikme):
            an = is_gunune_kaydir(an + dt.timedelta(days=g), c)
            d.execute("INSERT OR IGNORE INTO temas(lead_id,adim,planlanan) VALUES(?,?,?)", (lead_id, adim, an.isoformat()))
            planlanan += 1
        d.execute("UPDATE lead SET durum='dizide' WHERE id=?", (lead_id,))
        gunluk += 1
        t = is_gunune_kaydir(t + dt.timedelta(seconds=rnd.randint(c["send_delay_seconds_min"], c["send_delay_seconds_max"])), c)
    olay(d, "takvim", f"planlanan={planlanan}")
    d.commit()
    return {"planlanan_temas": planlanan, "gonderilen": 0}


# ── saatlik nabız (04) vtt:82: cevap izleme → bildirim. Otomatik cevap ayrımı RFC 3834 başlıkları [TÜRETİLDİ] ──
OTOMATIK_BASLIK = ("auto-submitted", "x-autoreply", "x-autorespond", "precedence")


def otomatik_mi(mesaj):
    b = {katla(k): katla(str(v)) for k, v in (mesaj.get("headers") or {}).items()}
    if b.get("auto-submitted", "no") not in ("", "no"):
        return True
    if "x-autoreply" in b or "x-autorespond" in b:
        return True
    return b.get("precedence", "") in ("auto_reply", "bulk", "junk")


def nabiz(c, d, gelen, simdi_iso):
    """gelen: [{thread_id, from_self: bool, headers: {...}}] — kuru koşuda sabitlenmiş JSON; canlı okuma pasifte yok.
    Çıktı: cevap/otomatik işaretleri, takip durdurma (A062: cevap gelince kadans durur), bildirim kuyruğu (gönderilmez)."""
    rapor = {"cevap": 0, "otomatik": 0, "cevapsiz_bitti": 0, "bildirim_kuyrukta": 0, "gonderilen": 0, "durdurulan_temas": 0}
    thread_lead = {r[0]: r[1] for r in d.execute("SELECT thread_id, lead_id FROM temas WHERE thread_id IS NOT NULL")}
    for m in gelen:
        lid = thread_lead.get(m.get("thread_id"))
        if lid is None or m.get("from_self"):
            continue
        tur = "otomatik" if otomatik_mi(m) else "cevap"
        d.execute("INSERT INTO cevap(lead_id,goruldu,tur) VALUES(?,?,?)", (lid, simdi_iso, tur))
        rapor[tur] += 1
        if tur == "cevap":
            d.execute("UPDATE lead SET durum='cevapladi' WHERE id=?", (lid,))
            rapor["durdurulan_temas"] += d.execute("DELETE FROM temas WHERE lead_id=? AND gonderildi IS NULL", (lid,)).rowcount
            d.execute("INSERT INTO bildirim(lead_id,sebep,olustu) VALUES(?,?,?)", (lid, "cevap_geldi", simdi_iso))
            rapor["bildirim_kuyrukta"] += 1
    # son takipten sonra cevapsız → telefonla ara bildirimi ((03) vtt:442: telefon yalnız bildirim için)
    for (lid,) in d.execute("""SELECT l.id FROM lead l JOIN temas t ON t.lead_id=l.id AND t.adim='fu3'
                               WHERE l.durum='dizide' AND t.gonderildi IS NOT NULL AND t.gonderildi <= ?""", (simdi_iso,)).fetchall():
        d.execute("UPDATE lead SET durum='bitti_cevapsiz' WHERE id=?", (lid,))
        d.execute("INSERT INTO bildirim(lead_id,sebep,olustu) VALUES(?,?,?)", (lid, "cevapsiz_ara", simdi_iso))
        rapor["cevapsiz_bitti"] += 1
        rapor["bildirim_kuyrukta"] += 1
    olay(d, "nabiz", json.dumps(rapor))
    d.commit()
    return rapor


def gonder(c, d, sablon, kuru):
    """Gönderici girişi. Kuru: dizideki lead'ler için 4 temasın kuyruğu (ağ 0, yazma 0). Değilse kilit → RET."""
    import gonderici
    hs = sablon_kapisi(sablon)
    if hs:
        print(json.dumps({"RET": hs}, ensure_ascii=False))
        return 2
    leadler = [{"email": r[0], "company": r[1], "company_name": r[1], "website_domain": r[2], "position": r[3]}
               for r in d.execute("SELECT email, company_name, website_domain, position FROM lead WHERE durum='dizide' ORDER BY id")]
    gonderen = {"adres": c.get("sender_email") or "", "sender_name": c.get("sender_name") or ""}
    if kuru:
        if not gonderen["adres"]:
            print(json.dumps({"RET": "sender_email bos"}, ensure_ascii=False))
            return 2
        print(json.dumps({"kuru": gonderici.kuru_kuyruk(sablon, leadler, gonderen), "gonderilen": 0}, ensure_ascii=False))
        return 0
    try:
        gonderici.kilit_denetle(c)
    except gonderici.Kilit as e:
        print(json.dumps({"RET": f"kilit:{e}", "gonderilen": 0}, ensure_ascii=False))
        return 2
    print(json.dumps({"RET": "gonderim dongusu acilis fisinde yazilir"}, ensure_ascii=False))  # erişilmez: PAKET_PASIF
    return 2


def main(argv=None):
    p = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    p.add_argument("komut", choices=["dogrula", "ice-al", "takvim", "gonder", "nabiz"])
    p.add_argument("--config", required=True)
    p.add_argument("--sablon", default=os.path.join(KOK, "templates", "email_templates.json"))
    p.add_argument("--csv")
    p.add_argument("--db")
    p.add_argument("--baslangic")
    p.add_argument("--kuru", nargs="?", const="1", help="nabız: sabitlenmiş gelen kutusu JSON · gonder: bayrak (ağ 0)")
    p.add_argument("--simdi")
    p.add_argument("--tohum", type=int)
    a = p.parse_args(argv)
    c = config_oku(a.config)
    hk = config_kapisi(c)
    if a.komut == "dogrula":
        hs = sablon_kapisi(config_oku(a.sablon))
        print(json.dumps({"config": hk or "GEÇER", "sablon": hs or "GEÇER",
                          "gonderim_adayi": not hk and not hs and c.get("_recla_acik") is True}, ensure_ascii=False))
        return 2 if hk else 0
    if hk:
        print(json.dumps({"RET": hk}, ensure_ascii=False))
        return 2
    d = db_ac(a.db)
    if a.komut == "ice-al":
        print(json.dumps(ice_al(c, a.csv, d), ensure_ascii=False))
    elif a.komut == "takvim":
        print(json.dumps(takvim(c, d, a.baslangic, a.tohum), ensure_ascii=False))
    elif a.komut == "gonder":
        return gonder(c, d, config_oku(a.sablon), bool(a.kuru))
    else:
        if not a.kuru:
            print(json.dumps({"RET": "pasif: canlı gelen kutusu okuma kapalı (_recla_acik=false); --kuru ile koş"}, ensure_ascii=False))
            return 2
        with open(a.kuru, encoding="utf-8") as f:
            gelen = json.load(f)
        print(json.dumps(nabiz(c, d, gelen, a.simdi or simdi()), ensure_ascii=False))
    return 0


if __name__ == "__main__":
    sys.exit(main())
