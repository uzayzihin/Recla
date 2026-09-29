# -*- coding: utf-8 -*-
"""Supervise pilot paneli · erişim ve onay yolu ölçümü (salt okuma) → tools/kur/pilot-panel/erisim-<zaman>.json

    python3 tools/kur/pilot_panel_erisim.py           # ölçer, yeni kesit yazar
    python3 tools/kur/pilot_panel_erisim.py --kuru    # ölçer, yazmaz

Ölçülen: Recla'nın Supervise site deposundaki yetkisi (gh api repos/<depo> .permissions) · ana dal koruması okunabiliyor mu ·
recla.app MX kaydı (dig). Depo adı müşteri kartından (Bilinc/recla/musteriler/supervise.md 'GitHub erişimi' satırı) çalışma anında
okunur, kesite yazılmaz. Gelen kutusuna son teslim (onay yolu) bu betikle ölçülemez: e-posta bağlayıcısıyla elle ölçülür ve önceki
kesitten kaynağıyla taşınır (son_teslim_kaynak); yeniden ölçüm gerekirse yeni değer elle yazılır, kaynak satırı birlikte değişir.
"""
import datetime
import json
import pathlib
import re
import subprocess
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import pilot_panel_sayac as ps  # noqa: E402  (MUSTERI)

PP = pathlib.Path(__file__).resolve().parent / "pilot-panel"


def kos(*a):
    r = subprocess.run(list(a), capture_output=True, text=True, timeout=60)
    return r.returncode, r.stdout.strip(), r.stderr.strip()


def mx_ilk(mx):
    """dig satırları sırasız gelir: öncelik sayısı en küçük kayıt (denetçi 4c2fd35 notu)."""
    k = sorted((int(p[0]), p[1]) for p in (x.split() for x in mx.splitlines()) if len(p) == 2 and p[0].isdigit())
    return k[0][1] if k else "████"


def olc():
    t = ps.MUSTERI.read_text(encoding="utf-8")
    m = re.search(r"^\| GitHub erişimi \| `([\w.-]+/[\w.-]+)`", t, re.M)
    if not m:
        raise SystemExit("pilot_panel_erisim: müşteri kartında depo adı okunamadı. YAZILMADI")
    depo = m.group(1)
    an = datetime.datetime.now().astimezone().isoformat(timespec="seconds")
    kod, cik, _ = kos("gh", "api", "repos/%s" % depo, "--jq", "{p:.permissions,d:.default_branch,o:.private}")
    if kod:
        raise SystemExit("pilot_panel_erisim: depo okunamadı (gh). YAZILMADI")
    j = json.loads(cik)
    kod2, _, hata2 = kos("gh", "api", "repos/%s/branches/%s/protection" % (depo, j["d"]))
    dal = "okunabildi" if kod2 == 0 else "okunamadı (%s)" % ("HTTP 404" if "404" in hata2 else "hata")
    _, mx, _ = kos("dig", "MX", "recla.app", "+short")
    onceki = sorted(PP.glob("erisim-*.json"))
    oy = json.loads(onceki[-1].read_text(encoding="utf-8")).get("onay_yolu", {}) if onceki else {}
    return {
        "olcum_ani": an,
        "yontem": "gh api repos/<Supervise site deposu> (salt okuma) · gh api .../branches/<ana dal>/protection · dig MX recla.app",
        "depo": "Supervise'ın site deposu (%s)" % ("özel" if j.get("o") else "açık"),
        "yetki": {k: bool(j["p"].get(k)) for k in ("admin", "maintain", "push", "pull")},
        "dal_korumasi": dal,
        "onay_yolu": {
            "adres": "hello@recla.app",
            "mx": "recla.app MX → %s (dig, en öncelikli kayıt, %s)" % (mx_ilk(mx), an[:16]),
            "son_teslim": oy.get("son_teslim"),
            "son_teslim_kaynak": oy.get("son_teslim_kaynak") or oy.get("olcum"),
        },
    }


if __name__ == "__main__":
    v = olc()
    if not v["onay_yolu"]["son_teslim"]:
        raise SystemExit("pilot_panel_erisim: onay yolunun gelen kutusu ölçümü yok (önceki kesitte de yok). YAZILMADI")
    if "--kuru" in sys.argv[1:]:
        print(json.dumps(v, ensure_ascii=False, indent=1))
        raise SystemExit(0)
    p = PP / ("erisim-%s.json" % v["olcum_ani"][:16].replace("-", "").replace(":", "").replace("T", "-"))
    p.write_text(json.dumps(v, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    print("yazıldı: tools/kur/pilot-panel/%s · yetki %s · dal koruması %s" % (p.name, v["yetki"], v["dal_korumasi"]))
