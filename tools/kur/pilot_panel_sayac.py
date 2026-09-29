# -*- coding: utf-8 -*-
"""Supervise pilot paneli · sayaçların ölçümü (salt okuma) → tools/kur/pilot-panel/sayac-<zaman>.json

    python3 tools/kur/pilot_panel_sayac.py          # ölçer, yeni kesit yazar, yolu basar
    python3 tools/kur/pilot_panel_sayac.py --kuru   # ölçer, yazmaz (özet ekrana)
    python3 tools/kur/pilot_panel_sayac.py --kuru --kesim 2026-09-29T22:53:39+03:00   # o ana kadar kayda girenleri sayar

Kesim (denetçi 30 Eyl E1): her sayı ölçüm anına bağlıdır. Yalnız zamanı ölçüm anından önce ya da ona eşit olan kayıt sayılır
(koşuda klasör adındaki başlangıç anı, hükümde hukum.json 'zaman' alanı); sonradan kayda giren koşu ya da hüküm sayıyı
değiştirmez, bir sonraki ölçümde eklenir. Zamanı okunamayan kayıt sayılmaz. Sınır: ölçüm anında süren koşunun araç ve dakika
sayısı sonradan büyür; o kesit yeniden alınır.
Tanım, 24 Eyl taslağının ham envanteriyle aynı (Bilinc/recla/kararlar-24eyl/pilot-paneli/olcum/envanter.py:3-4 ·
supervise-kosular.json); 24 Eyl klasörlerinde bugünkü dosyalarla 28 · 2.163 · 511,0 · 9 · 22 verir (--kuru 'taban' satırı):
  tarama   Robotlar/{kurulum,musteri-bulma,organizasyon,satis,site}/{kayit,kayit-pr-disi}/*/
  eşleşme  'supervise' ya da müşteri kartındaki hitap adı (Bilinc/recla/musteriler/supervise.md 'Karar verici' satırı;
           ad bu dosyaya yazılmaz, çalışma anında okunur) · gorev.txt · istem.txt · fis.md · dosyalar.txt · kosu.txt · klasör adı
  doğrudan akis.jsonl var + eşleşme + (gorev.txt başlığında eşleşme ya da robot satış)
  denetçi  organizasyon/**/hukum.json + (dal ya da klasör adında eşleşme)
  araç     akis.jsonl type=assistant içindeki tool_use · dakika: type=result duration_ms toplamı
  sonuçsuz result satırı yok ya da is_error · geri çevirme: site rapor.md KALDI (kur_log HUKUM_KALIP) + denetçi incomplete
  yeniden denetim: geri çevirmeden sonra AYNI işte (PR numarası; PR'sız site turunda dal/sayfa) yeni hüküm var mı
Kesitte kişi adı ve e-posta yok: klasör adındaki hitap adı '…' ile basılır (maske()).
"""
import collections
import datetime
import json
import pathlib
import re
import subprocess
import sys
import urllib.request

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import kur_musteri as km  # noqa: E402  (KOK · katla)

ROBOT_KOK = km.KOK / "Robotlar"
MUSTERI = km.KOK / "Bilinc" / "recla" / "musteriler" / "supervise.md"
TABAN = km.KOK / "Bilinc" / "recla" / "kararlar-24eyl" / "pilot-paneli" / "olcum" / "tum-kayit.json"
CIKTI = pathlib.Path(__file__).resolve().parent / "pilot-panel"
ROBOTS = ["kurulum", "musteri-bulma", "organizasyon", "satis", "site"]
HUKUM_KALIP = [   # kur_log.py:100-105 (site öz-denetim hükmü)
    re.compile(r"^\**\s*HÜKÜM:\s*\**\s*(KALDI|kaldı|Kaldı|GEÇTİ|geçti|Geçti)\b", re.M),
    re.compile(r"^#{1,3}\s*Sonuç:\s*\*\*(KALDI|GEÇTİ)\*\*", re.M),
    re.compile(r"^\*\*(?:GENEL|Genel):\s*(KALDI|GEÇTİ)\.?\*\*", re.M),
    re.compile(r"^#{1,3}\s*Sonuç\s*\n+\*\*(KALDI|GEÇTİ)\*\*", re.M),
    re.compile(r"^#{1,3}\s*\(d\)\s*Hüküm\s*\n+\*\*(KALDI|GEÇTİ)\*\*", re.M),
]
ARAC_TR = {"Bash": "komut satırı", "Read": "okuma", "Write": "yazma", "Grep": "dosya arama", "Glob": "dosya arama",
           "Edit": "düzenleme", "NotebookEdit": "düzenleme", "MultiEdit": "düzenleme", "WebSearch": "web araması",
           "WebFetch": "web getirme", "ToolSearch": "araç arama", "Agent": "alt ajan", "Task": "alt ajan"}


def hitap_adi():
    """Müşteri kartındaki hitap adı (yalnız eşleşme ve maske için; hiçbir çıktıya yazılmaz)."""
    t = MUSTERI.read_text(encoding="utf-8")
    m = re.search(r'^\| Karar verici \|[^\n]*hitab[ıi] "([^"\s]+)', t, re.M)
    if not m:
        raise SystemExit("pilot_panel_sayac: müşteri kartında hitap adı okunamadı (eşleşme tanımı eksik kalır). YAZILMADI")
    return m.group(1)


AD = hitap_adi()
AD_K = km.katla(AD)
SUP = re.compile(r"supervise|%s|%s" % (re.escape(AD), re.escape(AD_K)), re.I)


def maske(s):
    return re.sub(re.escape(AD_K), "…", re.sub(re.escape(AD), "…", str(s), flags=re.I), flags=re.I)


def oku(p):
    try:
        return p.read_text(errors="replace")
    except Exception:
        return ""


def jl(p):
    for s in oku(p).splitlines():
        try:
            yield json.loads(s)
        except Exception:
            pass


def site_hukum(metin):
    b = set()
    for kal in HUKUM_KALIP:
        for x in kal.finditer(metin):
            b.add("KALDI" if x.group(1)[:2] in ("KA", "ka", "Ka") else "GEÇTİ")
    if len(b) == 1:
        return b.pop()
    return "biçimsiz" if b else "yok"


def is_anahtari(robot, gorev, baslik):
    """Aynı iş = aynı PR. PR'sız site turu: fiyat dalı → 55 · pilot prototipi → 81 (dal robot/supervise-pilot-prototip,
    PR #81 aynı gün 01:41'de açıldı) · öbürü portal (36)."""
    m = re.search(r"PR ?#(\d+)", gorev)
    if m:
        return m.group(1)
    if "fiyat-supervise" in gorev:
        return "55"
    if "prototip" in baslik:
        return "81"
    return "36"


def tara():
    out = []
    for r in ROBOTS:
        for sub in ("kayit", "kayit-pr-disi"):
            base = ROBOT_KOK / r / sub
            if not base.is_dir():
                continue
            for k in sorted(base.iterdir()):
                if not k.is_dir():
                    continue
                txt = "".join(oku(k / f) for f in ("gorev.txt", "istem.txt", "fis.md", "dosyalar.txt", "kosu.txt") if (k / f).is_file())
                g = oku(k / "gorev.txt")
                satir = [s for s in g.splitlines() if s.strip()]
                rec = {"robot": r, "klasor": "%s/%s/%s" % (r, sub, k.name),
                       "sup": bool(SUP.search(txt)) or bool(SUP.search(k.name)),
                       "baslik": satir[0][:160] if satir else ""}
                rec["baslik_sup"] = bool(SUP.search(rec["baslik"]))
                a = k / "akis.jsonl"
                if a.is_file():
                    rec["tur"] = "kosu"
                    say, res = collections.Counter(), None
                    for d in jl(a):
                        if d.get("type") == "assistant":
                            for c in (d.get("message") or {}).get("content") or []:
                                if isinstance(c, dict) and c.get("type") == "tool_use":
                                    say[c.get("name")] += 1
                        if d.get("type") == "result":
                            res = d
                    rec.update(araclar=dict(say), arac=sum(say.values()), sonuc_var=res is not None,
                               hata=bool(res.get("is_error")) if res else None, ms=(res.get("duration_ms") or 0) if res else 0,
                               hukum=site_hukum(oku(k / "rapor.md")) if r == "site" else None,
                               is_=is_anahtari(r, g, rec["baslik"]) if r == "site" else None,
                               zaman="%s-%s-%sT%s:%s:%s+03:00" % (k.name[:4], k.name[4:6], k.name[6:8], k.name[9:11], k.name[11:13], k.name[13:15]))
                elif (k / "hukum.json").is_file():
                    rec["tur"] = "denetci"
                    try:
                        h = json.loads(oku(k / "hukum.json"))
                    except Exception:
                        h = {}
                    rec.update(pr=h.get("pr"), dal=h.get("dal"), hukum=h.get("hukum"), zaman=h.get("zaman"),
                               sup_denetci=bool(SUP.search(str(h.get("dal") or ""))) or bool(SUP.search(k.name)),
                               veren="lider robotun denetçisi" if "sef-denetci" in k.name else "GitHub robotunun denetçisi")
                else:
                    rec["tur"] = "elle"
                out.append(rec)
    return out


TR = datetime.timezone(datetime.timedelta(hours=3))


def an_coz(z):
    """Kayıt zamanını saat dilimli ana çevirir: ISO ('2026-09-29T22:53:39+03:00' · saniyesiz · 'Z') ya da klasör adı
    ('20260924-212833-pr55'). Dilim yazmıyorsa Türkiye saati; saat yazmıyorsa günün sonu. Okunamazsa None."""
    s = str(z or "").strip()
    m = re.match(r"(\d{4})-?(\d{2})-?(\d{2})(?:[T -]?(\d{2}):?(\d{2})(?::?(\d{2}))?)?", s)
    if not m:
        return None
    y, a, g, sa, dk, sn = m.groups()
    dilim = TR
    d = re.search(r"(Z|[+-]\d{2}:?\d{2})$", s[m.end():]) if s[10:11] == "T" else None   # dilim yalnız ISO biçiminde aranır
    if d:
        t = d.group(1)
        dilim = datetime.timezone.utc if t == "Z" else datetime.timezone(
            (1 if t[0] == "+" else -1) * datetime.timedelta(hours=int(t[1:3]), minutes=int(t[-2:])))
    try:
        if sa is None:
            return datetime.datetime(int(y), int(a), int(g), 23, 59, 59, tzinfo=dilim)
        return datetime.datetime(int(y), int(a), int(g), int(sa), int(dk), int(sn or 0), tzinfo=dilim)
    except ValueError:
        return None


def kayit_ani(o):
    """Kaydın kesimle karşılaştırılan anı: koşuda klasör adındaki başlangıç, hükümde hukum.json 'zaman' (yoksa klasör adı)."""
    return an_coz(o.get("zaman")) or an_coz(o["klasor"].rsplit("/", 1)[-1])


def kesimle(kayit, kesim):
    """Ölçüm anına (kesim) kadar kayda girmiş olanlar. Kesimden sonraki koşu ve hüküm sayılmaz: sayı, sayfada yazan ölçüm
    anına bağlıdır; sonradan eklenen kayıt onu değiştirmez (denetçi 30 Eyl E1). Zamanı okunamayan koşu ve hüküm sayılmaz."""
    k = an_coz(kesim)
    if k is None:
        raise SystemExit("pilot_panel_sayac: kesim anı okunamadı: %r" % (kesim,))
    out = []
    for o in kayit:
        a = kayit_ani(o) if o["tur"] in ("kosu", "denetci") else None
        if o["tur"] == "elle" or (a is not None and a <= k):
            out.append(o)
    return out


def sayilan(o):
    """Sayaca giren kayıt mı (doğrudan koşu ya da Supervise işinin denetçi hükmü)."""
    return dogrudan(o) or (o["tur"] == "denetci" and o.get("sup_denetci") and o["robot"] == "organizasyon")


def kesim_disi(kayit, kesim):
    """Sayaca girecekken kesimin dışında kalanlar: (kesimden sonra kayda girenler, zamanı okunamayanlar)."""
    k = an_coz(kesim)
    sonra = [o for o in kayit if sayilan(o) and kayit_ani(o) is not None and kayit_ani(o) > k]
    zamansiz = [o for o in kayit if sayilan(o) and kayit_ani(o) is None]
    return sonra, zamansiz


def dogrudan(o):
    return o["tur"] == "kosu" and o["sup"] and (o["baslik_sup"] or o["robot"] == "satis")


def yeniden_denetim(kos, den):
    ev = [(o["zaman"], o["is_"], o["hukum"], o["klasor"]) for o in kos if o["robot"] == "site" and o["hukum"] in ("KALDI", "GEÇTİ")]
    ev += [(o["zaman"], str(o["pr"]) if o["pr"] else "e-posta", o["hukum"], o["klasor"]) for o in den]
    ev.sort()
    out = []
    for e in ev:
        if e[2] not in ("KALDI", "incomplete"):
            continue
        sonra = [x for x in ev if x[0] > e[0] and x[1] == e[1]]
        out.append({"zaman": e[0], "is": e[1], "hukum": e[2], "kayit": maske(e[3]),
                    "sonraki": ({"zaman": sonra[0][0], "hukum": sonra[0][2], "kayit": maske(sonra[0][3])} if sonra else None)})
    return out


def ozet(kayit):
    kos = [o for o in kayit if dogrudan(o)]
    den = [o for o in kayit if o["tur"] == "denetci" and o["sup_denetci"] and o["robot"] == "organizasyon"]
    rob = collections.OrderedDict()
    for o in sorted(kos, key=lambda x: x["robot"]):
        x = rob.setdefault(o["robot"], {"kosu": 0, "arac": 0, "ms": 0, "sonucsuz": []})
        x["kosu"] += 1
        x["arac"] += o["arac"]
        x["ms"] += o["ms"]
        if not o["sonuc_var"] or o["hata"]:
            x["sonucsuz"].append(o["klasor"])
    dag = collections.Counter()
    for o in kos:
        for n, v in o["araclar"].items():
            dag[ARAC_TR.get(n, n)] += v
    sh = collections.Counter(o["hukum"] for o in kos if o["robot"] == "site")
    dh = collections.Counter(o["hukum"] for o in den)
    yd = yeniden_denetim(kos, den)
    return {
        "kosu": {"deger": len(kos), "kirilim": {k: v["kosu"] for k, v in rob.items()},
                 "sonucsuz": [maske(s) for v in rob.values() for s in v["sonucsuz"]]},
        "arac": {"deger": sum(o["arac"] for o in kos), "kirilim": {k: v["arac"] for k, v in rob.items()}, "dagilim": dict(dag.most_common())},
        "dakika": {"deger": round(sum(o["ms"] for o in kos) / 60000.0, 1), "kirilim": {k: round(v["ms"] / 60000.0, 1) for k, v in rob.items()}},
        "hukum": {"deger": len(den), "kirilim": dict(dh), "veren": dict(collections.Counter(o["veren"] for o in den)),
                  "liste": [{"kayit": maske(o["klasor"]), "pr": o["pr"], "hukum": o["hukum"], "zaman": o["zaman"], "veren": o["veren"]}
                            for o in sorted(den, key=lambda x: x["zaman"] or "")]},
        "red": {"deger": sh.get("KALDI", 0) + dh.get("incomplete", 0), "site_kaldi": sh.get("KALDI", 0), "denetci_eksik": dh.get("incomplete", 0),
                "site_hukum": dict(sh), "yeniden_denetlenen": sum(1 for x in yd if x["sonraki"]), "liste": yd},
        "kosular": [{"kayit": maske(o["klasor"]), "robot": o["robot"], "zaman": o["zaman"], "arac": o["arac"],
                     "dk": round(o["ms"] / 60000.0, 1), "hukum": o["hukum"], "is": o["is_"],
                     "sonucsuz": (not o["sonuc_var"]) or bool(o["hata"])} for o in sorted(kos, key=lambda x: x["zaman"])],
        "son_kayit": max([o["zaman"] for o in kos] + [o["zaman"] or "" for o in den]),
    }


def pr_listesi():
    try:
        c = subprocess.run(["gh", "pr", "list", "--repo", "uzayzihin/Recla", "--state", "all", "--limit", "300",
                            "--json", "number,title,headRefName,state,createdAt,mergedAt"], capture_output=True, text=True, timeout=120)
        d = json.loads(c.stdout)
    except Exception as e:
        return {"hata": "gh okunamadı: %s" % e}
    return [{"pr": x["number"], "durum": x["state"], "baslik": maske(x["title"][:120]), "acildi": x["createdAt"], "birlesti": x["mergedAt"]}
            for x in sorted(d, key=lambda x: x["number"]) if SUP.search(x["title"] + " " + x["headRefName"])]


def canli_sayac():
    try:
        j = json.loads(urllib.request.urlopen("https://recla.app/robots/sayac.json", timeout=20).read().decode("utf-8"))
        return {"url": "https://recla.app/robots/sayac.json", "olcum_zamani": j.get("olcum_zamani"),
                "kosu": (j.get("birim") or {}).get("kosu"), "cagri": (j.get("birim") or {}).get("cagri")}
    except Exception as e:
        return {"url": "https://recla.app/robots/sayac.json", "hata": str(e)}


def olc(kesim=None):
    an = kesim or datetime.datetime.now().astimezone().isoformat(timespec="seconds")
    tum = tara()
    kayit = kesimle(tum, an)
    sonra, zamansiz = kesim_disi(tum, an)
    v = {"olcum_ani": an, "tanim": "tools/kur/pilot_panel_sayac.py (docstring)",
         "kesim": {"kural": "kayıt zamanı ≤ ölçüm anı (koşu: klasör adındaki başlangıç · hüküm: hukum.json zaman)",
                   "sonra_kayda_giren": len(sonra), "zamani_okunamayan": [maske(o["klasor"]) for o in zamansiz]},
         "bugun": ozet(kayit)}
    if TABAN.is_file():
        taban = {o["klasor"] for o in json.load(open(str(TABAN), encoding="utf-8"))}
        t = ozet([o for o in kayit if o["klasor"] in taban])
        v["taban_24eyl"] = {k: t[k]["deger"] for k in ("kosu", "arac", "dakika", "hukum", "red")}
    v["pr"] = pr_listesi()
    if isinstance(v["pr"], list):   # kesitte geçen ama başlığında Supervise olmayan PR'lar (#71 · #80): tek tek okunur
        var = {x["pr"] for x in v["pr"]}
        gerek = {int(k["is"]) for k in v["bugun"]["kosular"] if (k["is"] or "").isdigit()} | {x["pr"] for x in v["bugun"]["hukum"]["liste"] if x["pr"]}
        for n in sorted(gerek - var):
            try:
                c = subprocess.run(["gh", "pr", "view", str(n), "--repo", "uzayzihin/Recla", "--json", "number,title,state,createdAt,mergedAt"],
                                   capture_output=True, text=True, timeout=60)
                x = json.loads(c.stdout)
                v["pr"].append({"pr": x["number"], "durum": x["state"], "baslik": maske(x["title"][:120]), "acildi": x["createdAt"], "birlesti": x["mergedAt"]})
            except Exception as e:
                v["pr"].append({"pr": n, "hata": "gh okunamadı: %s" % e})
        v["pr"].sort(key=lambda x: x["pr"])
    v["canli_sayac"] = canli_sayac()
    return v


if __name__ == "__main__":
    arg = sys.argv[1:]
    kesim = None
    if "--kesim" in arg:
        if "--kuru" not in arg or arg.index("--kesim") + 1 >= len(arg):
            raise SystemExit("pilot_panel_sayac: --kesim <an> yalnız --kuru ile (kesit her zaman ölçüldüğü anla yazılır). YAZILMADI")
        kesim = arg[arg.index("--kesim") + 1]
        if an_coz(kesim) is None:
            raise SystemExit("pilot_panel_sayac: kesim anı okunamadı: %r. YAZILMADI" % kesim)
    v = olc(kesim)
    b = v["bugun"]
    ozet_satir = "koşu %d · araç %d · dk %s · hüküm %d · red %d (yeniden denetlenen %d) · taban %s · kesim %s: sonra kayda giren %d, zamanı okunamayan %d" % (
        b["kosu"]["deger"], b["arac"]["deger"], b["dakika"]["deger"], b["hukum"]["deger"], b["red"]["deger"],
        b["red"]["yeniden_denetlenen"], v.get("taban_24eyl"), v["olcum_ani"], v["kesim"]["sonra_kayda_giren"], len(v["kesim"]["zamani_okunamayan"]))
    if "--kuru" in arg:
        print(ozet_satir)
        raise SystemExit(0)
    CIKTI.mkdir(parents=True, exist_ok=True)
    p = CIKTI / ("sayac-%s.json" % v["olcum_ani"][:16].replace("-", "").replace(":", "").replace("T", "-"))
    metin = json.dumps(v, ensure_ascii=False, indent=1) + "\n"
    if SUP.pattern and re.search(re.escape(AD_K), km.katla(metin)):
        raise SystemExit("pilot_panel_sayac: kesitte hitap adı kaldı. YAZILMADI")
    p.write_text(metin, encoding="utf-8")
    print("yazıldı: tools/kur/pilot-panel/%s · %s" % (p.name, ozet_satir))
