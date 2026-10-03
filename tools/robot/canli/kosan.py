# -*- coding: utf-8 -*-
"""Canlı nabız · şu an koşan + bugünün sayaçları (fiş 20260929-1710 Aşama 1b · şef 18:0x tepe eki · onarım fiş 20260930-0804).

Şu an koşan · TEK TANIM (onarım O3, 30 Eyl; önceki üç tanım: pano "son yazım < 300 sn" · anlik.json · ListAgents meşgul):
  Asistan KOŞUYOR = turu açık (son kullanıcı/yanıt kaydı turu kapatan yanıt değil: model yazıyor ya da araç koşuyor) VE son 300 sn
  içinde dökümüne yazmış. Oturum KOŞUYOR = kendisi turu açık ve son 300 sn'de yazmış YA DA koşan bir asistanı (iş akışı ajanı dahil)
  var. İkisinde de dökümün proje dizininde canlı claude süreci şart. Turu kapanmış ve koşan asistanı olmayan oturum (son kayıt
  yanıtı bitiren kayıt · "[Request interrupted") yeni yazmış olsa da koşmuyor: boşta sayılır. Ölçüm 30 Eyl 14:27: şef turunu
  12 sa önce kapatmıştı ama iş akışı 49 sn önce yazmıştı, ListAgents "meşgul" diyordu; bu tanım ikisini de sayar.
  Tur YALNIZ yanıtı bitiren kayıtla (stop_reason end_turn / stop_sequence) ya da kesmeyle kapanır (2. tur K1, 30 Eyl): asistan
  dökümü düşünme ve ara metin kaydını stop_reason'sız yazar, model aynı yanıtı sürdürür. Önceki kural ("araç çağrısız yanıt = tur
  kapalı") bu kayıtta turu kapalı okuyordu; denetçi ölçümü: 'koşan iş' 5 sn'lik 11.143 noktanın 2.468'inde (%22,1) yanlıştı.
  Asistanlar üst oturumdan bağımsız sayılır (üst oturum asistanını beklerken yazmaz; eski kural asistanı hiç saymıyordu).
  lider      ilk kullanıcı mesajında aktivasyon sözü (fis_denetle.py ile aynı desen: (?:recla|reader)\\s*move)
  cip        ilk kullanıcı mesajı "Fişi uygula: <fiş>" (rol: kalici.fisler_oku)
  diger      öteki etkileşimli oturum
  is_akisi   subagents/workflows/**/agent-*.jsonl
  alt_ajan   subagents/agent-*.jsonl
  onay       sonucu gelmemiş AskUserQuestion ya da ExitPlanMode (kullanıcının onayını bekliyor; yaş sınırı yok)
  Ölçülemeyen (████, sebep sayfada): izin istemi bekleyen araç çağrısı dökümde görünmez (300 sn'ye dek koşan sayılır) · 300 sn'den
  uzun süren ve bu sürede yazmayan tek araç çağrısı koşan sayılmaz · öteki macOS hesabının dökümü okunamaz (izin).
  Süreç ölçülemezse liste BOŞ, sebep yazar.
  bosta      bu hesabın canlı claude SÜRECİ − koşan üst oturum − onay bekleyen (en az 0): süreç sayımıdır, oturum değil (süreç
             argümanında oturum kimliği yok; süreç oturumla birebir eşlenemez).
  oteki_hesap  öteki macOS kullanıcısının claude süreci: yalnız SAYI; dökümü okunamaz (izin), kullanıcı adı yazılmaz.
Bugün (TR günü) · kullanıcı satırı TEK sınıfa girer (mesaj_sinifi; onarım O2: eski sayaç origin'e bakmıyordu, 30 Eyl 07:22'de
  25 ↔ insan yazımı 19):
  insan_mesaj      origin.kind = human, sistem notu (<system-reminder>) ve görsel çıkınca kalan metin boş değil; "<!--" yanıtı,
                   yapıştırma (<pasted…>) ve insanın yazdığı "/komut" (<command-message>/<command-name>) dahil · fiş açılışı, Run
                   düğmesi, kesme hariç (30 Eyl 14:3x ölçümü: yapıştırmalı bir mesaj ve 13 komut 'öteki insan kaydı'na düşüyordu)
  cip_tiklama      "Fişi uygula" (fiş açılışı) · run_dugmesi <bash-input> · yalniz_gorsel yazısız görsel · kesme "[Request interrupted"
  komut_kaydi      insan kökenli olmayan <command-name> kaydı (şefin set_session_model'i "/model" olarak düşer; kip kayıtları)
  baglam_ozeti     isCompactSummary · oturumlar_arasi origin peer · gorev_bildirimi origin task-notification
  insan_diger      insan kökenli, yukarıdakilerin dışında · diger_kayit geri kalan her kullanıcı satırı (sistem kaydı; hiçbiri sessiz düşmez)
  + araç çağrısı · alt ajan araç çağrısı · One Key: fiş denetimi koşusu / reti · kısıt kapısı koşusu / reti (Bash sonucu hatalıysa
  ret) · bildirim (PushNotification) · eylem defteri: çip satırı · kullanıcı onayı satırı. Bayt süzgeciyle akış okuma.
"""
import collections
import datetime as dt
import getpass
import json
import os
import pathlib
import re
import subprocess
import sys

_BURASI = pathlib.Path(__file__).resolve().parent
sys.path.insert(0, str(_BURASI.parent))
sys.path.insert(0, str(_BURASI))
import kalici as K  # noqa: E402
import olay as OL   # noqa: E402  (kanca/gözcü ile aynı numara)

KOSAN_SN = K.KOSAN_SN
# Tanım sürümü (onarım 30 Eyl): nabız bu sayıyı taşır; sayfa yalnız aynı sürümün sayısını bu sürümün tanım cümlesinin yanına yazar.
# Eski gözcünün (tanımsız) nabzında kutu basılı değer ve basılı damgasıyla kalır (değer ile damga birlikte güncellenir).
TANIM = 2
TUR = ("lider", "cip", "diger", "is_akisi", "alt_ajan", "onay")
TUR_AD = {"lider": ("lider robot", "lead robot"), "cip": ("iş fişi robotu", "work-order robot"), "diger": ("oturum", "session"),
          "is_akisi": ("iş akışı ajanı", "workflow agent"), "alt_ajan": ("asistan robotu", "assistant robot"),
          "onay": ("onayını bekliyor", "awaiting your approval")}
AKTIVASYON = re.compile(r"(?:recla|reader)\s*move", re.I)
ONAY_ARAC = ("AskUserQuestion", "ExitPlanMode")
TUR_KAPATAN = ("end_turn", "stop_sequence")   # yanıtı bitiren stop_reason; öteki her yanıt kaydı (null · tool_use) turu açık bırakır
LISTE_UST = 40
_TS = re.compile(rb'"timestamp":\s*"([^"]+)"')


def _ms(ts):
    an = K.H.zaman_coz(ts) if ts else None
    return int(an.timestamp() * 1000) if an else None


def son_durum(yol, bayt=262144):
    """Dökümün sonu → (son zaman damgası ms, sonucu gelmemiş son araç adı | None, tur_acik). Metin tutulmaz.
    tur_acik: son kullanıcı/yanıt kaydı turu kapatan kayıt DEĞİL (model yazıyor ya da araç koşuyor). Turu kapatan: yanıtı bitiren
    kayıt (stop_reason TUR_KAPATAN'da, araç çağrısı taşımıyor) ya da "[Request interrupted" kesme satırı. stop_reason'sız düşünme ve
    ara metin kaydı turu KAPATMAZ (asistan dökümü bunları yanıt sürerken yazar). Sistem, ek ve kuyruk kayıtları (attachment ·
    stop_hook_summary · queue-operation) tur durumunu değiştirmez."""
    try:
        with open(yol, "rb") as f:
            f.seek(0, 2)
            boy = f.tell()
            f.seek(max(0, boy - bayt))
            satirlar = f.read().split(b"\n")[1 if boy > bayt else 0:]
    except OSError:
        return None, None, False
    son, bekleyen, acik = None, {}, False
    for l in satirlar:
        if not l.strip():
            continue
        try:
            d = json.loads(l)
        except ValueError:
            continue
        if not isinstance(d, dict) or d.get("type") not in ("user", "assistant"):
            continue
        son = d.get("timestamp") or son
        m = d.get("message") or {}
        icerik = m.get("content") if isinstance(m.get("content"), list) else []
        arac_var = False
        for c in icerik:
            if not isinstance(c, dict):
                continue
            if c.get("type") == "tool_use":
                bekleyen[c.get("id")] = c.get("name")
                arac_var = True
            elif c.get("type") == "tool_result":
                bekleyen.pop(c.get("tool_use_id"), None)
        if d["type"] == "assistant":
            acik = arac_var or m.get("stop_reason") not in TUR_KAPATAN
        else:
            metin = m.get("content") if isinstance(m.get("content"), str) else " ".join(
                c.get("text", "") for c in icerik if isinstance(c, dict) and c.get("type") == "text")
            acik = not metin.lstrip().startswith("[Request interrupted")
    son_arac = list(bekleyen.values())[-1] if bekleyen else None
    return _ms(son), son_arac, acik


def kuyruk(yol, bayt=262144):
    """Dökümün sonu → (son zaman damgası ms, sonucu gelmemiş son araç adı | None). Metin tutulmaz."""
    son, arac, _ = son_durum(yol, bayt)
    return son, arac


def oturum_turu(ilk):
    if isinstance(ilk, str) and K.FIS_ILK.match(ilk):
        return "cip"
    if isinstance(ilk, str) and AKTIVASYON.search(ilk[:200]):
        return "lider"
    return "diger"


def oteki_hesap():
    """Öteki macOS kullanıcılarının claude CLI süreç sayısı (ad yok). Ölçülemezse None."""
    try:
        ps = subprocess.run(["/bin/ps", "-axo", "user=,command="], capture_output=True, text=True, timeout=20).stdout
    except (OSError, subprocess.SubprocessError):
        return None
    ben, n = getpass.getuser(), 0
    for l in ps.splitlines():
        p = l.strip().split(None, 1)
        if len(p) == 2 and p[0] != ben and re.match(r"^/.*?/claude(?:\.exe)? ", p[1] + " ") and "/Helpers/disclaimer" not in p[1] \
                and "--chrome-native-host" not in p[1]:
            n += 1
    return n


def anlik(k, simdi_ms, surec_sayim, fis_rol, oteki=None):
    """Şu an koşan görüntüsü (dict), TEK TANIM (modül başı). surec_sayim None → ölçülemedi: liste boş, 'surec': 'olculmedi'."""
    sayim = {t: 0 for t in TUR}
    liste = []
    out = {"olcum": simdi_ms, "esik_sn": KOSAN_SN, "tanim": TANIM, "sayim": sayim, "liste": liste, "bosta": None, "surec": "olculmedi",
           "oteki_hesap": {"surec": oteki, "dokum": "okunamaz_izin" if oteki else None}}
    if surec_sayim is None or not k.dokum.is_dir():
        return out
    out["surec"] = "proje_dizini"
    ust_aktif = 0
    try:
        projeler = [p for p in k.dokum.iterdir() if p.is_dir()]
    except OSError:
        return out
    for p in projeler:
        if surec_sayim.get(p.name, 0) <= 0:
            continue
        try:
            dokumler = list(p.glob("*.jsonl"))
        except OSError:
            continue
        for y in dokumler:
            mt = K._mtime(y)
            if mt is None or simdi_ms / 1000 - mt > 86400:
                continue
            son, bekleyen, acik = son_durum(y)
            if son is None:
                continue
            # Asistanlar üst oturumdan BAĞIMSIZ: turu açık ve son 300 sn'de yazmış her asistan koşuyor (üst oturum onu beklerken yazmaz).
            asistan = []
            alt = y.with_suffix("") / "subagents"
            if alt.is_dir():
                for a in alt.rglob("agent-*.jsonl"):
                    amt = K._mtime(a)
                    if amt is None or simdi_ms / 1000 - amt > KOSAN_SN:
                        continue
                    ason, _, aacik = son_durum(a, 65536)
                    ayas = None if ason is None else (simdi_ms - ason) / 1000
                    if ayas is None or ayas >= KOSAN_SN or not aacik:
                        continue
                    asistan.append(("is_akisi" if "workflows" in a.parts else "alt_ajan", ayas))
            yas = (simdi_ms - son) / 1000
            # Üst oturumun kendi etkinliği: kendi son kaydı ya da turu açık asistanının son kaydı (hangisi tazeyse)
            s_yas = yas if bekleyen in ONAY_ARAC else min([yas] + [x[1] for x in asistan])
            kosuyor = bekleyen in ONAY_ARAC or (acik and yas < KOSAN_SN) or bool(asistan)
            if not kosuyor and not asistan:
                continue
            ilk = K._ilk_kullanici(y)
            fm = K.FIS_ILK.match(ilk or "")
            rol = fis_rol.get(pathlib.Path(fm.group(1)).name) if fm else None
            tur = ("onay" if bekleyen in ONAY_ARAC else oturum_turu(ilk)) if kosuyor else None
            if tur:
                ust_aktif += 1
                sayim[tur] += 1
                liste.append({"tur": tur, "rol": rol, "son_sn": max(0, int(s_yas)), "o": _no(y.stem)})
            for at, ayas in asistan:
                sayim[at] += 1
                liste.append({"tur": at, "rol": rol, "son_sn": max(0, int(ayas)), "o": _no(y.stem)})
    out["bosta"] = max(0, sum(surec_sayim.values()) - ust_aktif)
    liste.sort(key=lambda x: (TUR.index(x["tur"]), x["son_sn"]))
    del liste[LISTE_UST:]
    return out


def _no(kimlik):
    return OL.numara(kimlik)


# ——— bugünün sayaçları ——————————————————————————————————————————————————————————————————————————————————————————————————
# yazilan_mesaj adı korunur (pano.py ozet · eski istemci) ama ANLAMI tanım 2'de insan mesajıdır (mesaj_sinifi "insan_mesaj");
# sayfa bu sayıyı yalnız bugun.tanim == TANIM iken yazar.
MESAJ_SINIF = ("yazilan_mesaj", "cip_tiklama", "run_dugmesi", "yalniz_gorsel", "komut_kaydi", "baglam_ozeti", "oturumlar_arasi",
               "gorev_bildirimi", "kesme", "insan_diger", "diger_kayit")
BUGUN = MESAJ_SINIF + ("arac_cagrisi", "asistan_arac_cagrisi", "fis_denetimi", "fis_ret", "kisit_kapisi", "kisit_ret", "bildirim",
                       "defter_cip", "defter_kullanici_onayi")
_FIS_DENETLE = re.compile(r"fis_denetle\.py")
_KISIT = re.compile(r"kisit_kapisi\.py")
_SISTEM_NOTU = re.compile(r"<system-reminder>[\s\S]*?</system-reminder>")


def mesaj_sinifi(d):
    """Üst oturum dökümünün kullanıcı satırı → MESAJ_SINIF'tan TEK sınıf; araç sonucu satırı → None. Metin tutulmaz.
    İnsan mesajı: origin.kind == "human" (envanter.py Run Keyboard sayımıyla aynı kök kuralı) + sistem notu ve görsel çıkınca kalan
    yazılı metin boş değil + fiş açılışı · Run düğmesi · kesme değil. Sistem notu önekli insan mesajı da sayılır (eski kural '<' ile
    başladığı için saymıyordu)."""
    m = d.get("message") or {}
    c = m.get("content")
    if isinstance(c, list) and any(isinstance(x, dict) and x.get("type") == "tool_result" for x in c):
        return None
    if d.get("isCompactSummary"):
        return "baglam_ozeti"
    o = d.get("origin") if isinstance(d.get("origin"), dict) else {}
    tur = o.get("kind")
    if tur == "peer":
        return "oturumlar_arasi"
    if tur == "task-notification":
        return "gorev_bildirimi"
    parca = [c] if isinstance(c, str) else [x for x in (c or []) if isinstance(x, dict)]
    metin = " ".join(x if isinstance(x, str) else x.get("text", "") for x in parca if isinstance(x, str) or x.get("type") == "text")
    gorsel = any(isinstance(x, dict) and x.get("type") == "image" for x in parca)
    yazi = _SISTEM_NOTU.sub(" ", metin).strip()
    if yazi.startswith("Fişi uygula"):
        return "cip_tiklama"
    if yazi.startswith("[Request interrupted"):
        return "kesme"
    if tur == "human":
        if yazi.startswith("<bash-input>"):
            return "run_dugmesi"
        if yazi:                              # düz metin · "<!--" yanıtı · yapıştırma (<pasted…>) · insanın yazdığı /komut (<command-…>)
            return "yazilan_mesaj"
        if not yazi and gorsel:
            return "yalniz_gorsel"
        return "insan_diger"
    if d.get("isMeta"):
        return "diger_kayit"
    if yazi.startswith("<command-name>"):
        return "komut_kaydi"
    return "diger_kayit"


def _gun_bas(simdi):
    return dt.datetime.combine(simdi.astimezone(K.TR).date(), dt.time(), K.TR)


def bugun(k, simdi=None):
    """Bugünün (TR) sayaçları: tek geçiş, bayt süzgeçli. Metin tutulmaz; yalnız sayı döner."""
    simdi = simdi or dt.datetime.now(K.TR)
    bas = _gun_bas(simdi)
    say = {x: 0 for x in BUGUN}
    if not k.dokum.is_dir():
        return {"olcum": int(simdi.timestamp() * 1000), "gun": bas.date().isoformat(), "tanim": TANIM, "sayim": say, "dokum": "olculmedi"}
    bas_s = bas.timestamp()
    for y in k.dokum.glob("**/*.jsonl"):
        mt = K._mtime(y)
        if mt is None or mt < bas_s:
            continue
        asistan = "subagents" in y.parts
        bekleyen = {}
        try:
            f = open(y, "rb")
        except OSError:
            continue
        with f:
            for l in f:
                ilk_b = l[:300]
                tu, tr, us = b'"tool_use"' in l, b'"tool_result"' in l, b'"type":"user"' in ilk_b or b'"type": "user"' in ilk_b
                if not (tu or tr or us):
                    continue
                z = _TS.search(l)
                an = K.H.zaman_coz(z.group(1).decode()) if z else None
                if an is None or an < bas or an > simdi:
                    continue
                try:
                    d = json.loads(l)
                except ValueError:
                    continue
                m = d.get("message") or {}
                c = m.get("content")
                if d.get("type") == "assistant" and isinstance(c, list):
                    for x in c:
                        if isinstance(x, dict) and x.get("type") == "tool_use":
                            say["asistan_arac_cagrisi" if asistan else "arac_cagrisi"] += 1
                            ad = x.get("name")
                            if ad == "PushNotification":
                                say["bildirim"] += 1
                            komut = (x.get("input") or {}).get("command") if ad == "Bash" else None
                            if isinstance(komut, str) and (_FIS_DENETLE.search(komut) or _KISIT.search(komut)):
                                bekleyen[x.get("id")] = "fis" if _FIS_DENETLE.search(komut) else "kisit"
                elif d.get("type") == "user" and not asistan:
                    if isinstance(c, list) and any(isinstance(x, dict) and x.get("type") == "tool_result" for x in c):
                        for x in c:
                            if isinstance(x, dict) and x.get("tool_use_id") in bekleyen:
                                tur = bekleyen.pop(x["tool_use_id"])
                                hata = x.get("is_error") is True or HS_cikis(x.get("content"))
                                say["fis_denetimi" if tur == "fis" else "kisit_kapisi"] += 1
                                say[("fis_ret" if tur == "fis" else "kisit_ret")] += 1 if hata else 0
                        continue
                    sinif = mesaj_sinifi(d)
                    if sinif:
                        say[sinif] += 1
    gun = bas.date().isoformat()
    if k.defter.is_dir():
        for y in k.defter.glob("*.jsonl"):
            try:
                satirlar = y.read_text(encoding="utf-8", errors="replace").splitlines()
            except OSError:
                continue
            for s in satirlar:
                try:
                    d = json.loads(s)
                except ValueError:
                    continue
                if not isinstance(d, dict) or d.get("tarih") != gun:
                    continue
                if K.kadro_katla(str(d.get("tur") or "")) == "cip":
                    say["defter_cip"] += 1
                if K.kadro_katla(str(d.get("onay") or "")).startswith("kullanici"):
                    say["defter_kullanici_onayi"] += 1
    return {"olcum": int(simdi.timestamp() * 1000), "gun": gun, "tanim": TANIM, "sayim": say, "dokum": "okundu"}


def HS_cikis(icerik):
    return K.HS.cikis_hatasi_mi(icerik)
