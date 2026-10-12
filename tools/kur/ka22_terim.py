"""KA22 · DKS §AI (12 Eki 2026): canlı (magician) sayfalarda iç terimler YALNIZ X'te onaylı B52 sözlüğüyle sade Türkçeye.
Tablo tek kaynak: tools/kur/kur_kelime.py ic_terim (IC_TERIM kalıp ifadeleri · sayılı "N fiş" · "fiş <no>" · kalan fiş · başsız). Tabloda
olmayan terim değişmez ("lider robot", "Recla Move", "prototip", kampüs adı bu araçta yok → tablo sorusu COPY-BEKLEYEN'e). Yeni cümle 0.
Alıntı korunur (kur_kelime.donustur ile aynı koruma: tırnaklı alıntı · ölçülen sorgular · dış adlar). Uygulama yeri: canlı sayfanın
HTML'i (etiket dışı metin + görünen öznitelikler) ve tembel sözlüğün TR değerleri (EN değişmez). Sözlük özeti yeniden hesaplanır.
Önce/sonra listesi: Bilinc/orkestra/plan-anlik/20261012-KA22-PR/B52-ONCE-SONRA.md (sayfa · eski cümle · yeni cümle) — §AI2 soğuk okur.
GERI listesindeki cümleler (soğuk okumada anlamı bozulan) değişmez, COPY-BEKLEYEN'e gider. İdempotent.
  python3 tools/kur/ka22_terim.py --uygula | --denetle"""
import html as H, json, pathlib, re, sys

KOK = pathlib.Path(__file__).resolve().parents[2]
sys.path.insert(0, str(KOK / "tools/kur"))
import kur_kelime as KK   # noqa: E402
from ka22_cumle import _dil, _oku_dil, _yaz_dil   # noqa: E402

LISTE = KOK.parents[1] / "Bilinc/orkestra/plan-anlik/20261012-KA22-PR/B52-ONCE-SONRA.md"
HARIC = ("old/", "m/", "_arsiv/", "tools/", "test/", "docs/", "node_modules/", "palet/", "pb/", "supabase/", "outputs/", "infra/")
GERI = {   # soğuk okumada anlamı bozulan özgün cümleler (birebir); değişmez → COPY-BEKLEYEN (soğuk okur 12 Eki, 622/622 okundu)
    "denetle:fiş robotu",   # #89 · kod biçimli ölçülmüş etiket adı
    "Görev fişini yazdı: tek sonuç, kapsam, ölçülecek alanlar, iş ortağı sitesine yazma yasağı",   # #606 · ek hatası ("tanımıni")
}


def b52(metin):
    """kur_kelime.donustur'un alıntı korumasıyla yalnız ic_terim."""
    alinti = []
    def sakla(m):
        alinti.append(m.group(0)); return "\x00A%d\x00" % (len(alinti) - 1)
    metin = KK.ALINTI.sub(sakla, metin)
    for q in sorted(KK.SORGU, key=len, reverse=True):
        if q in metin:
            alinti.append(q); metin = metin.replace(q, "\x00A%d\x00" % (len(alinti) - 1))
    for i, d in enumerate(KK.DIS_AD):
        metin = metin.replace(d, "\x00D%d\x00" % i)
    metin = KK.ic_terim(metin)
    for i, d in enumerate(KK.DIS_AD):
        metin = metin.replace("\x00D%d\x00" % i, d)
    for i, a in enumerate(alinti):
        metin = metin.replace("\x00A%d\x00" % i, a)
    return metin


CUMLE = re.compile(r"[^.!?]*[.!?]?")


def degistir(metin, kayit, yer):
    """metni cümle cümle çevirir; GERI'deki cümle aynen kalır; değişen her cümle kayda."""
    if not KK.IC_TERIM_GOVDE.search(metin):
        return metin
    out = []
    for c in CUMLE.findall(metin):
        if not c:
            continue
        y = c if c.strip() in GERI else b52(c)
        if y != c:
            kayit.append((yer, c.strip(), y.strip()))
        out.append(y)
    return "".join(out)


BETIK = re.compile(r"(<script\b[^>]*>.*?</script>|<style\b[^>]*>.*?</style>)", re.S)
ETIKET = re.compile(r"(<[^>]+>)")
OZNITELIK = re.compile(r'((?:aria-label|title|alt|placeholder|content)=")([^"]*)(")')


def sayfa(h, rel, kayit):
    parca = BETIK.split(h)
    for i, p in enumerate(parca):
        if i % 2:      # betik/stil: dokunulmaz (JSON-LD dahil değil; aşağıda ayrı)
            if p.startswith('<script type="application/ld+json"'):
                parca[i] = re.sub(r'("(?:name|text|description)":\s*")((?:[^"\\]|\\.)*)(")',
                                  lambda m: m.group(1) + degistir(m.group(2), kayit, rel + " (JSON-LD)") + m.group(3), p)
            continue
        alt = ETIKET.split(p)
        for j, a in enumerate(alt):
            if j % 2:
                alt[j] = OZNITELIK.sub(lambda m: m.group(1) + degistir(m.group(2), kayit, rel + " (öznitelik)") + m.group(3), a)
            else:
                alt[j] = degistir(a, kayit, rel)
        parca[i] = "".join(alt)
    return "".join(parca)


def main():
    uygula = "--uygula" in sys.argv
    KK.sorgu_topla()   # ölçülen sorgular alıntı korumasına (kur_kelime.bas ile aynı)
    kayit, yaz, sozluk = [], {}, {}
    for p in sorted(KOK.glob("**/*.html")):
        rel = p.relative_to(KOK).as_posix()
        if rel.startswith(HARIC):
            continue
        h = p.read_text(encoding="utf-8")
        y = sayfa(h, rel, kayit)
        oz = _dil(y)
        if oz:
            tr, en = _oku_dil(oz)
            tr2 = {k: degistir(v, kayit, "%s (sözlük %s)" % (rel, k)) if isinstance(v, str) else v for k, v in tr.items()}
            if tr2 != tr:
                yoz, govde = _yaz_dil(tr2, en)
                y = y.replace(oz, yoz); sozluk[yoz] = govde
        if y != h:
            yaz[p] = y
    satir = ["# #162 · B52 iç terim önce/sonra (DKS §AI · tools/kur/ka22_terim.py)", "",
             "Tablo: tools/kur/kur_kelime.py ic_terim (X onaylı B52). Yalnız TR; EN değişmez. Soğuk okuma: anlamı bozulan cümle GERI'ye girer, değişmez.", "",
             "| # | Sayfa | Önce | Sonra |", "|---|---|---|---|"]
    tekil = list(dict.fromkeys(kayit))
    for i, (yer, a, b) in enumerate(tekil, 1):
        satir.append("| %d | %s | %s | %s |" % (i, yer, a.replace("|", "\\|")[:400], b.replace("|", "\\|")[:400]))
    if uygula:
        for oz, g in sozluk.items():
            (KOK / "_dil" / ("%s.js" % oz)).write_text(g, encoding="utf-8")
        for p, y in yaz.items():
            p.write_text(y, encoding="utf-8")
    if tekil:
        (LISTE if uygula else pathlib.Path("/private/tmp/claude-502/-Users-thereader-Documents/60ca25bd-364c-41dc-9a51-837f15925df3/scratchpad/B52-kuru.md")).write_text("\n".join(satir) + "\n", encoding="utf-8")
    print("ka22_terim: %s %d sayfa · sözlük %d · değişen cümle %d (tekil %d)%s" % (
        "yazılan" if uygula else "değişecek", len(yaz), len(sozluk), len(kayit), len(tekil), "" if uygula else " (yazılmadı)"))
    return 1 if yaz and not uygula else 0


if __name__ == "__main__":
    sys.exit(main())
