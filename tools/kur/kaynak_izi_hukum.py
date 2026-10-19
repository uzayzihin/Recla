#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""/kaynak-izi kayıtları: kaynağın kendi metni değil Recla'nın hükmü · KİKS §EL.

NEDEN: PR #206'dan sonra kimlikler takma ad (§EI1), ama kayıtlar kaynağın ham alıntısını (İngilizce, uzman sözü) görünür basıyordu.
Ham metin Recla'nın çekirdeğinin içidir, yalnız merkezde durur (READER-CORE §2 · §3 · §DN1); çevirisi ya da cümle cümle özeti de olmaz (§DN2).

Her kayıtta görünen (EL3):
  · Recla'nın HÜKMÜ: sitede o çipi taşıyan Recla cümlesi (kaydın "kullanıldığı yer" bağının çapasındaki cümle; birebir, yeni metin 0;
    Türkçe sayfanınki önce, en çok iki)
  · takma ad (başlık çipi, §EI1) · kullanıldığı yerler (Recla'nın kendi sayfaları; değişmez)
  · etiket: "Doğrulandı · N dayanak" (alıntı ders haritasının ham dosyasında birebir bulundu) ya da "Dayanağı var"
Görünmeyen: kaynak adı · uzman adı · alıntı · kare · satır numarası. Balondaki ikinci dokunuş (RC_SOZ) da alıntı yerine aynı etiketi açar.

Ham dosyalar (Masters · ders haritası) yalnız BU makinede okunur; yayına giden sayfada yalnız hüküm + etiket kalır.
  python3 tools/kur/kaynak_izi_hukum.py --kuru      ne değişecek (yazma 0)
  python3 tools/kur/kaynak_izi_hukum.py --uygula    /kaynak-izi + /robots sayfalarının RC_SOZ'u
  python3 tools/kur/kaynak_izi_hukum.py --sina      kırmızı örnekler (yazma 0)
"""
import collections
import html
import json
import pathlib
import re
import sys

BURASI = pathlib.Path(__file__).resolve().parent
DEPO = BURASI.parent.parent
_KOK = next((u for u in BURASI.parents if (u / "Bilinc/orkestra/ders-haritasi").is_dir()), None)   # ana depo ve worktree derinliği farklı
HARITA = (_KOK / "Bilinc/orkestra/ders-haritasi") if _KOK else None
MASTERS = (_KOK / "Masters") if _KOK else None
SAYFA = "kaynak-izi/index.html"
KAYIT = re.compile(r'(<section class="r-iz-kayit" id="([^"]+)">)(.*?)(</section>)', re.S)
TR_HARF = re.compile(r"[çğıöşüÇĞİÖŞÜ]")
ETIKET_DOGRU = "Doğrulandı · %d dayanak"
ETIKET_VAR = "Dayanağı var"


class HukumDurdu(SystemExit):
    pass


def kayitlar(h):
    """Kayıt: takma ad · alıntılar · kullanıldığı yerler (href · metin) · ham kimlik (yer bağlarının çapasından, varsa)."""
    out = []
    for m in KAYIT.finditer(h):
        g = m.group(3)
        alinti = [html.unescape(re.sub(r"<[^>]+>", "", x)).strip().strip("“”\"") for x in re.findall(r"<blockquote[^>]*>(.*?)</blockquote>", g, re.S)]
        yer = re.findall(r'<a href="([^"]+)">(.*?)</a>', g, re.S)
        ham = [x for x in re.findall(r"#k-([A-Za-z0-9]+)-\d+", g) if not re.fullmatch(r"kz[0-9a-f]{8}", x)] or \
              ([ters().get(m.group(2))] if ters().get(m.group(2)) else [])   # PR #206 sonrası bağlarda ham kimlik yok: tuzla geri eşleme
        et = re.search(r"<p data-iz-etiket>([^<]*)</p>", g)
        out.append({"takma": m.group(2), "alinti": alinti, "yer": yer, "ham": ham[0] if ham else None, "bas": m.start(), "son": m.end(),
                    "etiket": html.unescape(et.group(1)) if et else None})
    return out


_TERS = None


def ters():
    """takma ad → ham kimlik (yalnız bu makinede: tuz kasadan, kimlikler ders haritasından). Tuz ya da harita yoksa boş."""
    global _TERS
    if _TERS is None:
        try:
            import kaynak_kimlik as KK   # noqa: E402
            _TERS = {KK.takma(x): x for x in harita()}
        except SystemExit:
            _TERS = {}
    return _TERS


def _dosya(depo, adres):
    yol = adres.split("#")[0].strip("/")
    for p in (depo / yol / "index.html", depo / (yol + ".html"), depo / yol):
        if p.is_file():
            return p
    return None


BLOK = re.compile(r"<(?:p|li|td|dd|h2|h3|h4|figcaption|blockquote)\b[^>]*>")


ONCEKI_SPAN = re.compile(r'<span data-i18n="k\d+">([^<]{20,400})</span>(?:\s|<span class="kaynak">|<code class="k"[^>]*>[^<]*</code>)*$')


IC_TERIM = re.compile(r"(?i)lider robot|lead robot|recla move|aylık bakım|bilinc/")   # test/yayin-ic-iz kuralları: iç terim kamuya çıkmaz
TUTAR = re.compile(r"(?i)\d[\d.,]*\s*(?:\$|₺|€|£|tl(?![a-zçğıöşü])|usd|dolar|lira|euro)|[$₺€£]\s*\d")   # §DN4: tutarlı cümle hüküm olmaz
SON_SPAN = re.compile(r'<span data-i18n="[a-z]*k\d+">([^<]{3,320})</span>')


def _temiz(t):
    t = re.sub(r"^[^<>]*>", "", t)                     # dilim bir etiketin ortasından başladıysa artığı at
    t = html.unescape(re.sub(r"<[^>]+>", " ", t))
    t = re.sub(r"\s+", " ", t).strip(" ·—–-:(")
    return re.sub(r"\s+([.,;:!?…)])", r"\1", t)


def _uygun(c, gevsek=False):
    """Hüküm adayı: tam cümle (noktalama ile biter; gevşek turda şart değil), 20-320 karakter, tablo/günlük kalıntısı değil."""
    return (20 <= len(c) <= 320 and (gevsek or re.search(r"[.!?…]$", c)) and not TUTAR.search(c) and not IC_TERIM.search(c) and not c.startswith(('"', "“", "«", "'")) and c.count(" · ") <= 1 and not re.search(r"%\d|\d%|\d\d:\d\d", c)
            and len(c.split()) >= 4)


def _cumle(h, a, gevsek=False):
    """Çipin (a: çip öğesinin başı) önündeki Recla cümlesi. Önce bloğun içinde çipe en yakın çevrilebilir tam cümle (data-i18n span),
    yoksa bloğun son tam cümlesi. Tutar taşıyan, tablo/günlük kalıntısı aday reddedilir. Uygun aday yoksa ''."""
    bas = max([x.end() for x in BLOK.finditer(h, max(0, a - 4000), a)] or [max(0, a - 600)])
    m = ONCEKI_SPAN.search(h[max(0, a - 1500):a])
    adaylar = ([m.group(1)] if m else []) + [x.group(1) for x in reversed(list(SON_SPAN.finditer(h, max(bas, a - 1500), a)))]
    for x in adaylar:                                  # önce çevrilebilir Recla cümlesi (data-i18n): bloğun içinde, çipe en yakın tam cümle
        c = _temiz(x)
        if _uygun(c, gevsek):
            return c
    t = re.sub(r'<code class="k"[^>]*>.*?</code>', " ", h[bas:a], flags=re.S)
    t = _temiz(re.sub(r"<(script|style)\b.*?</\1>", " ", t, flags=re.S))
    for c in reversed([x.strip() for x in re.split(r"(?<=[.!?…])\s+", t) if x.strip()][-3:]):
        if _uygun(c, gevsek):
            return c
    return ""


def _ad(h, a):
    """Üçüncü tur: çipten önceki son çevrilebilir Recla metni (data-i18n span: sistem adı, tablo satırı). Kaynağın bölüm adı (ör.
    günlükteki büyük harfli ders başlığı) data-i18n taşımadığı için buraya giremez."""
    son = list(SON_SPAN.finditer(h, max(0, a - 1500), a))
    for m in reversed(son[-3:]):
        c = _temiz(m.group(1))
        if (len(c) >= 3 and c.lower() != "kaynak izi" and not re.search(r"%\d|\d%|\d\d:\d\d", c) and not TUTAR.search(c) and not IC_TERIM.search(c)
                and not c.startswith(('"', "“", "«", "'"))):
            return c
    return ""


def _dil(h):
    m = re.search(r'<html[^>]*\slang="([a-z]+)', h[:600])
    return m.group(1) if m else "tr"


_HAM_KORPUS = None
YAYIN_DISI = ("tools/", "test/", "docs/", "outputs/", "infra/", "n8n/", "n8n-workflows/", "supabase/", "wa-worker/", "geo/system-builder/",
              "palet/", "pb/", "_arsiv/old/", ".github/", "node_modules/")


def _ham_sayfa(depo, p):
    import kaynak_kimlik as KK   # noqa: E402
    h = p.read_text(encoding="utf-8")
    return bool(KK.iz(h) or KK.cip_kimlik(h))


def ham_korpus(depo):
    """Ham kimlik taşıyan (çıktı süzgecinden henüz geçmemiş) kamu sayfalarının görünür metni. Hüküm bu metinde geçerse cümle o sayfayı,
    o sayfadaki çip de kimliği ele verir (yan kanal) → aday reddedilir."""
    global _HAM_KORPUS
    if _HAM_KORPUS is None:
        import subprocess
        fs = [f for f in subprocess.run(["git", "ls-files", "*.html"], cwd=depo, capture_output=True, text=True).stdout.split()
              if not f.startswith(YAYIN_DISI)]
        _HAM_KORPUS = " ".join(re.sub(r"\s+", " ", _temiz(re.sub(r"<(script|style)\b.*?</\1>", " ", (depo / f).read_text(encoding="utf-8"), flags=re.S)))
                               for f in fs if (depo / f).is_file() and _ham_sayfa(depo, depo / f))
    return _HAM_KORPUS


def hukum(depo, k, en_cok=2, gevsek=False, ad=False):
    """Kaydın çipini taşıyan site cümleleri (birebir), Türkçe sayfanınki önce (sayfanın lang özniteliği). Döner: [cümle, …]."""
    bulunan = []
    for adres, _ in k["yer"]:
        p = _dosya(depo, adres)
        if not p or _ham_sayfa(depo, p):               # ham kimlikli sayfadan hüküm alınmaz (cümle → sayfa → çip → kimlik)
            continue
        h = p.read_text(encoding="utf-8")
        if "#" in adres:
            cap = adres.split("#", 1)[1]
            aday = [re.escape(cap), re.escape(re.sub(r"^k-[A-Za-z0-9]+-", "k-%s-" % k["takma"], cap))]
        else:                                          # çapası düşen bağ (hedef sayfa çevrilmedi): o sayfadaki ilk ham ya da takma adlı çip
            aday = [r"k-%s-\d+" % re.escape(x) for x in (k["ham"], k["takma"]) if x]
        for c in aday:
            m = re.search(r'<code class="k"[^>]*\sid="%s"' % c, h)
            if m:
                s = (_ad(h, m.start()) if _dil(h) == "tr" else "") if ad else _cumle(h, m.start(), gevsek)
                if s and s not in [x for _, x in bulunan] and s not in ham_korpus(depo):
                    bulunan.append((0 if _dil(h) == "tr" else 1, s))
                break
    bulunan.sort(key=lambda x: x[0])
    if not bulunan and not gevsek:
        return hukum(depo, k, en_cok, True)
    if not bulunan and not ad:
        return hukum(depo, k, en_cok, True, True)
    return [s for _, s in bulunan[:en_cok]]


_HARITA = None


def harita():
    global _HARITA
    if _HARITA is None:
        _HARITA = {}
        for f in sorted(HARITA.glob("*.jsonl")) if HARITA and HARITA.is_dir() else []:
            for l in f.read_text(encoding="utf-8").splitlines():
                try:
                    x = json.loads(l)
                except ValueError:
                    continue
                for k in [x.get("kimlik")] + list(x.get("kimlikler") or []):
                    if k:
                        _HARITA.setdefault(k, x)
    return _HARITA


def _katla(t):
    t = re.sub(r"^\d\d:\d\d[:.\d]* --> .*$", " ", t, flags=re.M)          # vtt zaman satırları
    t = t.replace("’", "'").replace("‘", "'").replace("“", '"').replace("”", '"')
    return re.sub(r"[^a-z0-9']+", " ", t.lower()).strip()


def dogrula(k):
    """'dogrulandi' (alıntı haritadaki ham dosyada birebir) · 'bulunamadi' · 'alintisiz' · 'haritada_yok' · 'ham_yok'."""
    if not k["alinti"]:
        return "alintisiz"
    x = harita().get(k["ham"] or "")
    if not x:
        return "haritada_yok"
    kok = MASTERS / x["yol"] if MASTERS else None
    if not kok or not kok.is_dir():
        return "ham_yok"
    metin = " ".join(_katla((kok / f).read_text(encoding="utf-8", errors="replace")) for f in x.get("ham") or []
                     if (kok / f).is_file() and f.endswith((".txt", ".vtt", ".md", ".jsonl", ".json")))
    tam = sum(1 for a in k["alinti"] if _katla(a) and _katla(a) in metin)
    return "dogrulandi" if tam == len(k["alinti"]) else "bulunamadi"


def etiket(k, d):
    return ETIKET_DOGRU % len(k["alinti"]) if d == "dogrulandi" else ETIKET_VAR


def kayit_yaz(govde, hukumler, etk):
    """Kayıt gövdesi: alıntı (blockquote) çıkar; başlık çipinde kaynak adı kalmaz ("CS Sales L11" → data-k, metin "Kaynak İzi");
    başlıktan sonra hüküm + etiket; kullanıldığı yerler aynen."""
    govde = re.sub(r"<blockquote[^>]*>.*?</blockquote>", "", govde, flags=re.S)
    govde = re.sub(r'<code class="k">([^<]+)</code>', lambda m: m.group(0) if m.group(1) == "Kaynak İzi" else
                   '<code class="k" data-k="%s">Kaynak İzi</code>' % m.group(1), govde, count=1)
    ek = "".join('<p data-iz-hukum>%s</p>' % html.escape(s, quote=False) for s in hukumler)
    ek += '<p data-iz-etiket>%s</p>' % html.escape(etk, quote=False)
    return re.sub(r"(</h2>)", r"\1" + ek.replace("\\", "\\\\"), govde, count=1)


def sayfa_yaz(h, depo):
    """Döner: (yeni sayfa, {takma: etiket}, ölçüm)."""
    if not HARITA or not HARITA.is_dir() or not MASTERS or not MASTERS.is_dir():
        raise HukumDurdu("kaynak_izi_hukum: ders haritası ya da Masters bu makinede yok; doğrulama yapılamaz. YAZILMADI")
    olc, etiketler, parca, i = collections.Counter(), {}, [], 0
    for k in kayitlar(h):
        if k["etiket"]:                                # yeniden koşu: dönüşmüş kayda dokunulmaz (alıntı yok, etiket ilk koşunun ölçümü)
            etiketler[k["takma"]] = k["etiket"]
            olc["zaten"] += 1
            continue
        hk = hukum(depo, k)
        d = dogrula(k)
        etiketler[k["takma"]] = etiket(k, d)
        olc[d] += 1
        olc["hukumlu" if hk else "hukumsuz"] += 1
        m = KAYIT.match(h, k["bas"])
        parca += [h[i:k["bas"]], m.group(1) + kayit_yaz(m.group(3), hk, etiketler[k["takma"]]) + m.group(4)]
        i = k["son"]
    parca.append(h[i:])
    return "".join(parca), etiketler, olc


SOZ = re.compile(r"(window\.RC_SOZ\s*=\s*)(\{.*?\})(;)", re.S)
KIM = re.compile(r"(window\.RC_KIMLIK\s*=\s*)(\{.*?\})(;)", re.S)
BALON_ESKI = "'<i>\\u201c'+esc(s)+'\\u201d</i>'"
BALON_YENI = "'<i>'+esc(s)+'</i>'"


def soz_yaz(h, etiketler):
    """Balon: RC_SOZ'un her değeri alıntı değil kaydın etiketi (takma adda ölçülmüş etiket, öteki anahtarda "Dayanağı var");
    RC_KIMLIK'in değeri kaynak adı değil "Kaynak İzi"; ikinci dokunuş tırnak çizmez (alıntı değil Recla'nın etiketi)."""
    n = 0
    for rx, deger in ((SOZ, lambda k, v: etiketler.get(k, ETIKET_VAR)), (KIM, lambda k, v: "Kaynak İzi")):
        m = rx.search(h)
        if not m:
            continue
        eski = json.loads(m.group(2))
        yeni = {k: deger(k, v) for k, v in eski.items()}
        n += sum(1 for k in eski if yeni[k] != eski[k])
        h = h[:m.start(2)] + json.dumps(yeni, ensure_ascii=False) + h[m.end(2):]
    return h.replace(BALON_ESKI, BALON_YENI), n


def gorunur(h):
    """Sayfanın görünür dizgeleri: etiketsiz metin (betik/stil/JSON-LD hariç) + balonda açılan sözlük değerleri (RC_KIMLIK · RC_SOZ)."""
    t = re.sub(r"<(script|style)\b.*?</\1>", " ", h, flags=re.S)
    t = [html.unescape(re.sub(r"<[^>]+>", " ", t))]
    for m in re.finditer(r"window\.RC_(?:KIMLIK|SOZ)\s*=\s*(\{.*?\});", h, re.S):
        try:
            t += list(json.loads(m.group(1)).values())
        except ValueError:
            pass
    return t


def _ham_metin(kimlikler):
    out = []
    for k in kimlikler:
        x = harita().get(k)
        kok = (MASTERS / x["yol"]) if (x and MASTERS) else None
        if kok and kok.is_dir():
            out += [_katla((kok / f).read_text(encoding="utf-8", errors="replace")) for f in x.get("ham") or []
                    if (kok / f).is_file() and f.endswith((".txt", ".vtt", ".md", ".jsonl", ".json"))]
    return " ".join(out)


def alinti_kapisi(h, kimlikler):
    """KİKS §EL4: görünür dizgelerde ham dosyada birebir geçen 7+ kelimelik İngilizce dizi (kaynak alıntısı). Döner: [dizi, …].
    kimlikler: taranacak ham dosyaların kimlikleri (sayfanın geri bağlarındaki ham kimlikler + tuz varsa takma adların karşılığı)."""
    korpus = _ham_metin(kimlikler)
    if not korpus:
        raise HukumDurdu("kaynak_izi_hukum: ham dosya okunamadı; alıntı kapısı ölçemez")
    bulunan = []
    for t in gorunur(h):
        for run in re.findall(r"(?:[A-Za-z][A-Za-z'’]*[\s,.;:!?—–-]+){6,}[A-Za-z][A-Za-z'’]*", t):
            w = _katla(run).split()
            for i in range(len(w) - 6):
                if " " + " ".join(w[i:i + 7]) + " " in " " + korpus + " ":
                    bulunan.append(" ".join(w[i:i + 7]))
                    break
    return bulunan


def sayfa_kimlikleri(h):
    """Kapının taradığı ham dosyalar: sayfadaki ham kimlik çapaları + (tuz varsa) takma adların ham karşılığı."""
    k = set(x for x in re.findall(r"#k-([A-Za-z0-9]+)-\d+", h) if not re.fullmatch(r"kz[0-9a-f]{8}", x))
    try:
        import kaynak_kimlik as KK   # noqa: E402
        takma = set(re.findall(r'id="(kz[0-9a-f]{8})"', h))
        k |= {x for x in harita() if KK.takma(x) in takma}
    except SystemExit:
        pass
    return sorted(k)


def yayin(depo=DEPO):
    import kaynak_kimlik as KK   # noqa: E402
    return KK.yayin_dosyalari(depo)


def kos(yaz=False, depo=DEPO):
    p = depo / SAYFA
    eski = p.read_text(encoding="utf-8")
    yeni, etiketler, olc = sayfa_yaz(eski, depo)
    degisen = {}
    for f in yayin(depo):
        q = depo / f
        e = yeni if f == SAYFA else q.read_text(encoding="utf-8")
        y, n = soz_yaz(e, etiketler)
        if y != q.read_text(encoding="utf-8"):
            degisen[f] = (y, n)
    if yaz:
        for f, (y, _) in degisen.items():
            (depo / f).write_text(y, encoding="utf-8")
    return olc, {f: n for f, (_, n) in degisen.items()}


if __name__ == "__main__":
    if "--uygula" in sys.argv or "--kuru" in sys.argv:
        olc, d = kos(yaz="--uygula" in sys.argv)
        print("kaynak_izi_hukum:", dict(olc), "· değişen", len(d), "sayfa · RC_SOZ değeri", sum(d.values()))
        sys.exit(0)
    print(__doc__)
