# -*- coding: utf-8 -*-
"""Diskten türeyen üç sayım: bekleyen beceri · kurulu beceri · kaldırılmış kart. TEK KAYNAK, kapısız (içe aktarılınca hiçbir ölçüm
kapısı koşmaz): kur_ortak (sayfalar) ve envanter.py (envanter-son.json) aynı fonksiyonu okur, iki yerde iki kural olmaz.

Şef kararı (4 Eki, #138, şef da92227b): "elle karar YOK — diskteki beceri sayısı ne diyorsa o; BEKLEYEN listesi de diskten/tek
kaynaktan türesin" · "KAYITLI_KART / KALDIRILMIS: evet, diskten türetilsin". K1 (plan-anlik/20261004-TEK-PROTOTIP-KARARLAR-sef.md:11):
sayılar elle yazılmaz. Kullanıcı 25 Eyl: robot/ajan/sistem sayısı elle yazılmaz.

· Bekleyen beceri = SKILL.md'si kendini TASLAK ilan eden beceri: ilk başlığında (`# …`) "taslak" sözcüğü. Sahibi beceri dosyasıdır;
  taslak sözü kalkınca beceri kendiliğinden kurulu sayılır (4 Eki ölçümü: olcum/site-denetim "# Site denetimi (taslak · elle 1 →
  beceri)" · moneyin/money-in-suzgeci "# MONEY IN süzgeci · taslak"; öteki 19 başlıkta taslak yok).
· Kurulu beceri = diskteki bütün SKILL.md klasörleri eksi bekleyen.
· Kaldırılmış kart = kart dosyasının üst bölümünde (ilk 8 satır) kaynağın dersi yayından kaldırdığını söyleyen alıntı satırı
  ("> Ders … yayından kaldırılmış"). Kartın içeriği yoktur (4 Eki: AI Automation'da 3; Strategic Marketing'deki mezar taşı kartı
  e6OEMSgt içerikli olduğu için sayılmaz: "kaldırılmış ders (mezar taşı)" notu var, "yayından kaldırılmış" satırı yok).
"""
import pathlib
import re

_TASLAK = re.compile(r"taslak", re.I)
_KALDIRILMIS = re.compile(r"^>\s.*yayından kaldırılmış", re.M)


def _baslik(skill_md):
    for satir in skill_md.read_text(encoding="utf-8", errors="replace").splitlines():
        if satir.startswith("# "):
            return satir
    return ""


def bekleyen_skill(robotlar):
    """{"<rol>/skills/<ad>": sebep} · SKILL.md başlığı taslak diyen beceriler."""
    robotlar = pathlib.Path(robotlar)
    out = {}
    for q in sorted(robotlar.glob("*/skills/*/SKILL.md")):
        b = _baslik(q)
        if _TASLAK.search(b):
            out[str(q.parent.relative_to(robotlar))] = "SKILL.md başlığı taslak diyor: %s" % b[2:].strip()
    return out


def kurulu_skill(robotlar):
    """Kurulu beceriler: diskteki SKILL.md klasörleri eksi bekleyen_skill()."""
    robotlar = pathlib.Path(robotlar)
    disk = {str(q.parent.relative_to(robotlar)) for q in robotlar.glob("*/skills/*/SKILL.md")}
    return disk - set(bekleyen_skill(robotlar))


def kaldirilmis_kart(kartlar, alanlar):
    """Verilen alanlardaki kartlardan üst bölümünde 'yayından kaldırılmış' alıntı satırı olanların sayısı."""
    kartlar = pathlib.Path(kartlar)
    n = 0
    for alan in alanlar:
        for q in sorted((kartlar / alan).glob("*.md")):
            ust = "\n".join(q.read_text(encoding="utf-8", errors="replace").splitlines()[:8])
            if _KALDIRILMIS.search(ust):
                n += 1
    return n
