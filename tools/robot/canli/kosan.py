# -*- coding: utf-8 -*-
"""Canlı nabız · şu an koşan + bugünün sayaçları (fiş 20260929-1710 Aşama 1b · şef 18:0x tepe eki).

Şu an koşan (yalnız ölçümle; sahte canlılık yok):
  lider      ilk kullanıcı mesajında aktivasyon sözü (fis_denetle.py ile aynı desen: (?:recla|reader)\\s*move) · son kayıt < 300 sn
  cip        ilk kullanıcı mesajı "Fişi uygula: <fiş>" (rol: kalici.fisler_oku) · son kayıt < 300 sn
  diger      öteki etkileşimli oturum · son kayıt < 300 sn
  is_akisi   subagents/workflows/**/agent-*.jsonl · son kayıt < 300 sn
  alt_ajan   subagents/agent-*.jsonl · son kayıt < 300 sn
  onay       son kayıt, sonucu gelmemiş AskUserQuestion ya da ExitPlanMode (kullanıcının onayını bekliyor; yaş sınırı yok)
  Hepsinde ikinci ayak: dökümün proje dizininde canlı claude süreci (kalici.surecler). Süreç ölçülemezse liste BOŞ, sebep yazar.
  bosta      bu hesabın canlı oturum süreci − aktif üst oturum − onay bekleyen (en az 0)
  oteki_hesap  öteki macOS kullanıcısının claude süreci: yalnız SAYI; dökümü okunamaz (izin), kullanıcı adı yazılmaz.
Bugün (TR günü): yazılan mesaj (Enter: düz metin · "<!-- reply" yanıtı · "<command-name" komutu) · çip tıklaması ("Fişi uygula") ·
  kesme · araç çağrısı · alt ajan araç çağrısı · One Key: fiş denetimi koşusu / reti · kısıt kapısı koşusu / reti (Bash sonucu
  hatalıysa ret) · bildirim (PushNotification) · eylem defteri: çip satırı · kullanıcı onayı satırı. Bayt süzgeciyle akış okuma.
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
TUR = ("lider", "cip", "diger", "is_akisi", "alt_ajan", "onay")
TUR_AD = {"lider": ("lider robot", "lead robot"), "cip": ("iş fişi robotu", "work-order robot"), "diger": ("oturum", "session"),
          "is_akisi": ("iş akışı ajanı", "workflow agent"), "alt_ajan": ("asistan robotu", "assistant robot"),
          "onay": ("onayını bekliyor", "awaiting your approval")}
AKTIVASYON = re.compile(r"(?:recla|reader)\s*move", re.I)
ONAY_ARAC = ("AskUserQuestion", "ExitPlanMode")
LISTE_UST = 40
_TS = re.compile(rb'"timestamp":\s*"([^"]+)"')


def _ms(ts):
    an = K.H.zaman_coz(ts) if ts else None
    return int(an.timestamp() * 1000) if an else None


def kuyruk(yol, bayt=262144):
    """Dökümün sonu → (son zaman damgası ms, sonucu gelmemiş son araç adı | None). Metin tutulmaz."""
    try:
        with open(yol, "rb") as f:
            f.seek(0, 2)
            boy = f.tell()
            f.seek(max(0, boy - bayt))
            satirlar = f.read().split(b"\n")[1 if boy > bayt else 0:]
    except OSError:
        return None, None
    son, bekleyen = None, {}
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
        for c in (m.get("content") if isinstance(m.get("content"), list) else []):
            if not isinstance(c, dict):
                continue
            if c.get("type") == "tool_use":
                bekleyen[c.get("id")] = c.get("name")
            elif c.get("type") == "tool_result":
                bekleyen.pop(c.get("tool_use_id"), None)
    son_arac = list(bekleyen.values())[-1] if bekleyen else None
    return _ms(son), son_arac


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
    """Şu an koşan görüntüsü (dict). surec_sayim None → ölçülemedi: liste boş, 'surec': 'olculmedi'."""
    sayim = {t: 0 for t in TUR}
    liste = []
    out = {"olcum": simdi_ms, "esik_sn": KOSAN_SN, "sayim": sayim, "liste": liste, "bosta": None, "surec": "olculmedi",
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
            son, bekleyen = kuyruk(y)
            if son is None:
                continue
            yas = (simdi_ms - son) / 1000
            if bekleyen in ONAY_ARAC:
                tur = "onay"
            elif yas < KOSAN_SN:
                tur = oturum_turu(K._ilk_kullanici(y))
            else:
                continue
            ust_aktif += 1
            sayim[tur] += 1
            rol = fis_rol.get(pathlib.Path(K.FIS_ILK.match(K._ilk_kullanici(y) or "").group(1)).name) \
                if tur == "cip" and K.FIS_ILK.match(K._ilk_kullanici(y) or "") else None
            liste.append({"tur": tur, "rol": rol, "son_sn": max(0, int(yas)), "o": _no(y.stem)})
            alt = y.with_suffix("") / "subagents"
            if alt.is_dir():
                for a in alt.rglob("agent-*.jsonl"):
                    amt = K._mtime(a)
                    if amt is None or simdi_ms / 1000 - amt > KOSAN_SN:
                        continue
                    ason, _ = kuyruk(a, 65536)
                    if ason is None or (simdi_ms - ason) / 1000 >= KOSAN_SN:
                        continue
                    at = "is_akisi" if "workflows" in a.parts else "alt_ajan"
                    sayim[at] += 1
                    liste.append({"tur": at, "rol": rol, "son_sn": max(0, int((simdi_ms - ason) / 1000)), "o": _no(y.stem)})
    out["bosta"] = max(0, sum(surec_sayim.values()) - ust_aktif)
    liste.sort(key=lambda x: (TUR.index(x["tur"]), x["son_sn"]))
    del liste[LISTE_UST:]
    return out


def _no(kimlik):
    return OL.numara(kimlik)


# ——— bugünün sayaçları ——————————————————————————————————————————————————————————————————————————————————————————————————
BUGUN = ("yazilan_mesaj", "cip_tiklama", "kesme", "arac_cagrisi", "asistan_arac_cagrisi", "fis_denetimi", "fis_ret",
         "kisit_kapisi", "kisit_ret", "bildirim", "defter_cip", "defter_kullanici_onayi")
_FIS_DENETLE = re.compile(r"fis_denetle\.py")
_KISIT = re.compile(r"kisit_kapisi\.py")


def _gun_bas(simdi):
    return dt.datetime.combine(simdi.astimezone(K.TR).date(), dt.time(), K.TR)


def bugun(k, simdi=None):
    """Bugünün (TR) sayaçları: tek geçiş, bayt süzgeçli. Metin tutulmaz; yalnız sayı döner."""
    simdi = simdi or dt.datetime.now(K.TR)
    bas = _gun_bas(simdi)
    say = {x: 0 for x in BUGUN}
    if not k.dokum.is_dir():
        return {"olcum": int(simdi.timestamp() * 1000), "sayim": say, "dokum": "olculmedi"}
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
                    if d.get("isMeta"):
                        continue
                    if isinstance(c, list):
                        c = " ".join(x.get("text", "") for x in c if isinstance(x, dict) and x.get("type") == "text")
                    if not isinstance(c, str):
                        continue
                    s = c.lstrip()
                    if s.startswith("Fişi uygula"):
                        say["cip_tiklama"] += 1
                    elif s.startswith("[Request interrupted"):
                        say["kesme"] += 1
                    elif not s.startswith("<") or s.startswith(("<!-- reply", "<command-name")):
                        say["yazilan_mesaj"] += 1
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
    return {"olcum": int(simdi.timestamp() * 1000), "gun": gun, "sayim": say, "dokum": "okundu"}


def HS_cikis(icerik):
    return K.HS.cikis_hatasi_mi(icerik)
