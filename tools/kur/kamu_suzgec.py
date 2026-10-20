#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Kamu çıktı süzgeci · KİKS §EM: yayından hemen önce bütün kamu HTML'lerine TEK süzgeç (§DN7 · §CQ1).

NEDEN: §EE2/§EI'den sonra 82 kamu sayfası kilitli üretici/test arkasında ham kaynak kimliği taşıyordu (cevap · old/ KA22 · supervise ·
satin-al · ana sayfa …). Kilitler açılmaz (EM2: dayanak satırı birebir · pilot girdisi · KA22 kendi işleri); kimlik kuralı yalnız
görünür çıktıyı ilgilendirir. Bu yüzden depodaki kaynak sayfa DEĞİŞMEZ; yayına onun süzülmüş kopyası gider.

Ne yapar (süz):
  · görünür kimlik → tuzlu takma ad (kaynak_kimlik.gizle; §EI2) · çip çapası bağları da
  · B63 çipi "kimlik · başlık" → "Kaynak İzi · doğrulandı" (/kaynak-izi'de doğrulanmışsa) ya da "Kaynak İzi · dayanağı var" (EM1)
  · balon sözlükleri: RC_SOZ alıntı → kaydın etiketi · RC_KIMLIK başlık → "Kaynak İzi" (kaynak_izi_hukum.soz_yaz; §EL)
  · görünür metindeki ders başlığı (ders haritası "baslik") → ████ (EM1: kaynak başlığı kalkar)
  · §EN (19 Eki): HTML dışı her yayın dosyası da (JS · JSON · prototip · SVG · MD; sayfaların çalışırken okuduğu) aynı süzgeçten; ham
    dosyada ya da sözlükteki kaynak cümlesinde birebir geçen 6+ sözcüklük dizi ████ (EN4); denetim yayına giden BÜTÜN dosyalara bakar (EN5)
  · §EE2 r9: yayındaki her 10 sözcüklük pencere BÜTÜN ders derlemine karşı (derlem bu makinede akış hâlinde, sonuç önbellekte);
    düğme balonundaki kaynak cümlesi etikete; depoda yalnız eşleşen pencerelerin sha256 özeti (tools/kur/kamu-alinti-ozet.txt, CI ölçüsü)
Nereye: süzülen sayfa _yayin/<aynı yol>.htm (HTML dışı: _yayin/<yol>.kamu + içerik türü başlığı); ham kaynak .vercelignore'da (yayına
gitmez); adres vercel.json'da kopyaya yeniden yazılır. _arsiv/ bütünüyle yayın dışı (EN2).
Tuz kasada, ders haritası bu makinede: süzgeç YEREL ve deterministik koşar (Vercel'de değil); çıktı depoya girer, CI onu sınar.
Kapsam dışı: app/** (/app kabuk süzgeci PR #203 · §EH3) · zaten kimliksiz sayfalar (dokunulmaz).

  python3 tools/kur/kamu_suzgec.py --kuru      ne değişecek (yazma 0)
  python3 tools/kur/kamu_suzgec.py --uygula    _yayin/ + .vercelignore bloğu + vercel.json yeniden yazımları
  python3 tools/kur/kamu_suzgec.py --sina      _yayin güncel mi + yayın kümesinde kimlik · başlık · alıntı 0 + kırmızı örnekler
  python3 tools/kur/kamu_suzgec.py --liste     yayına giden (adresi 200 dönen) dosyalar (tuz ve harita gerekmez)
"""
import hashlib
import html
import json
import os
import pathlib
import re
import subprocess
import sys

BURASI = pathlib.Path(__file__).resolve().parent
DEPO = BURASI.parent.parent
sys.path.insert(0, str(BURASI))
import kaynak_kimlik as KK        # noqa: E402
import kaynak_izi_hukum as KH     # noqa: E402

YAYIN = "_yayin/"
UZANTI = ".htm"   # kopya .htm: depoyu "*.html" ile gezen tarayıcılar (kaynak kuralları) türev kopyayı görmez; Vercel .htm'i text/html sunar


# KİKS §EN (19 Eki, #85 hükmü): kamu = adresi 200 dönen HER yayın dosyası (HTML · JS · JSON · prototip). HTML dışı dosya aynı tek
# süzgeçten geçer (EN2): kimlik → tuzlu takma ad · başlık → ████ · ham dosyada birebir 6+ kelimelik dizi → ████ · sözlük değeri → etiket.
# Kopya _yayin/<yol>.kamu (depo tarayıcıları *.js/*.json gezer); ham kaynak .vercelignore'da, adres vercel.json'da kopyaya yazılır,
# içerik türü başlıkla verilir. Kaynakta değişmeyen (zaten temiz) dosyaya dokunulmaz.
EK_UZANTI = ".kamu"
TUR = {".js": "application/javascript; charset=utf-8", ".mjs": "application/javascript; charset=utf-8",
       ".json": "application/json; charset=utf-8", ".webmanifest": "application/manifest+json; charset=utf-8",
       ".css": "text/css; charset=utf-8", ".svg": "image/svg+xml", ".xml": "application/xml; charset=utf-8",
       ".md": "text/markdown; charset=utf-8", ".txt": "text/plain; charset=utf-8"}
ALINTI_N = 6      # §EN4: yayında 6+ kelimelik İngilizce dizi ham dosyada birebir geçiyorsa kaynağın kendi cümlesidir
HAM_TOKEN = re.compile(r"(?<![A-Za-z0-9])(?:[A-Za-z0-9]{8}|[0-9A-Z]{26})(?![A-Za-z0-9])")
# Recla ana logosu (tek logo dosyası): robotun ağzındaki iz çizimin parçası, atıf değil; kaynak_kimlik.GIZLI'deki istisnanın aynısı
LOGO = ">KPnYjr42</text>"
RUN = re.compile(r"(?:[A-Za-z][A-Za-z'’]*[\s,.;:!?—–-]+){%d,}[A-Za-z][A-Za-z'’]*" % (ALINTI_N - 1))


def html_mi(rel):
    return rel.endswith((".html", ".htm"))


def uzanti(rel):
    return "." + rel.rsplit(".", 1)[-1] if "." in rel.rsplit("/", 1)[-1] else ""


def kopya_yolu(rel):
    return rel[:-len(".html")] + UZANTI if rel.endswith(".html") else rel + EK_UZANTI


_BILINEN = None


def bilinen():
    """Ham kimlik kümesi: ders haritası + kaynak izi sözlüğünün (tools/kur/kimlikler3.js) anahtarları. Sözlükte haritada olmayan kısa
    biçimler de var (01M080C5 · 01KZ7WTX: 26 haneli kimliğin ilk 8'i; desene uymaz, çipte kimliktir)."""
    global _BILINEN
    if _BILINEN is None:
        t = (BURASI / "kimlikler3.js").read_text(encoding="utf-8")
        a = set()
        for m in re.finditer(r"window\.RC_(?:KIMLIK|SOZ)\s*=\s*(\{.*?\});", t, re.S):
            a |= set(json.loads(m.group(1)))
        _BILINEN = set(KH.harita()) | {k for k in a if HAM_TOKEN.fullmatch(k)}
        global _EK_AD
        ek = sorted((k for k in a if len(k) >= 8 and not HAM_TOKEN.fullmatch(k)), key=len, reverse=True)
        _EK_AD = re.compile(r"(?<![\w-])(?:" + "|".join(re.escape(k) for k in ek) + r")(?![\w-])") if ek else re.compile(r"(?!x)x")
    return _BILINEN


_EK_AD = None


def ek_ad():
    """Sözlükteki öteki kaynak adları (01KZRKNR8F · "CS Triage §2" · "sales-calls.md L11" …): HTML dışı dosyada takma ada."""
    bilinen()
    return _EK_AD


SOZ_TUM = re.compile(r"(window\.RC_(?:KIMLIK|SOZ)\s*=\s*)(\{.*?\})(;)", re.S)


def sozluk_takma(t):
    """RC_KIMLIK · RC_SOZ anahtarı (kimlik ya da kaynak adı) → takma ad; değerler soz_yaz'a kalır."""
    def bir(m):
        d = json.loads(m.group(2))
        y = {(KK.takma(k) if (k in bilinen() or ek_ad().fullmatch(k)) else k): v for k, v in d.items()}   # "CS" · "PS" kısaltması kimlik değil, kalır
        return m.group(1) + (json.dumps(y, ensure_ascii=False) if y != d else m.group(2)) + m.group(3)
    return SOZ_TUM.sub(bir, t)


def _logo(t, m):
    return t[max(0, m.start() - 1):m.end() + 7] == LOGO


def ham_kimlik(t):
    """Ders haritasında olan ham kimlikler (desen biçiminden bağımsız: ⟦V0COES6K⟧ · küçük harfli tgbi10vb da)."""
    h = bilinen()
    return [m.group(0) for m in HAM_TOKEN.finditer(t) if m.group(0) in h and not _logo(t, m)]


def kimlik_takma(t):
    h = bilinen()
    return HAM_TOKEN.sub(lambda m: KK.takma(m.group(0)) if m.group(0) in h and not _logo(t, m) else m.group(0), t)


_TERS = None


def ters():
    """takma ad → kimlik (tuz kasada; yalnız bu makinede). Takma adlı dosyanın dayandığı ham dosyalar da taranır (EN4: sonuca bakar)."""
    global _TERS
    if _TERS is None:
        _TERS = {KK.takma(k): k for k in bilinen()}
    return _TERS


def kaynaklar(t):
    return set(ham_kimlik(t)) | {ters()[a] for a in re.findall(r"kz[0-9a-f]{8}", t) if a in ters()}


_YEDI_K = {}


def _yedi_k(k):
    if k not in _YEDI_K:
        w = KH._ham_metin([k]).split()
        _YEDI_K[k] = frozenset(hash(" ".join(w[i:i + ALINTI_N])) for i in range(len(w) - ALINTI_N + 1))
    return _YEDI_K[k]


_SOZ6 = None


def soz6():
    """Kaynak izi sözlüğündeki (kimlikler3.js RC_SOZ) bütün kaynak cümlelerinin 6 kelimelik pencereleri: sayfa o kaynağı anmasa da
    cümlesini taşıyorsa alıntıdır (CI ölçüsünün aynısı; 19 Eki: _dil · old/cevap'ta 4 cümle, kaynağı sayfada yoktu)."""
    global _SOZ6
    if _SOZ6 is None:
        t = (BURASI / "kimlikler3.js").read_text(encoding="utf-8")
        m = re.search(r"window\.RC_SOZ\s*=\s*(\{.*?\});", t, re.S)
        _SOZ6 = set()
        for v in (json.loads(m.group(1)).values() if m else []):
            w = KH._katla(str(v)).split()
            _SOZ6 |= {hash(" ".join(w[i:i + ALINTI_N])) for i in range(len(w) - ALINTI_N + 1)}
    return _SOZ6


KELIME = re.compile(r"[A-Za-z0-9'’‘]+")   # _katla'nın sözcükleri (Türkçe harf, noktalama, tırnak sözcüğü böler)


# Kod bağlamı (betik · JS · JSON-LD): yalnız dizge ve yorum içi cümledir; kodun kendisine dokunulmaz (19 Eki: ham ders dosyasındaki CSS
# «@media …» /robots stilini ████ yapmıştı). Kaçışlı tırnak (\") dizgenin içidir.
JS_DIZGE = re.compile(r'"(?:[^"\\\n]|\\.)*"|\'(?:[^\'\\\n]|\\.)*\'|`(?:[^`\\]|\\.)*`|/\*[\s\S]*?\*/|//[^\n]*')


def kod_parcalari(t):
    """[(baş, son)] dizge ve yorum içleri."""
    out = []
    for m in JS_DIZGE.finditer(t):
        a, b = m.span()
        if t[a] in "\"'`":
            out.append((a + 1, b - 1))
        else:
            out.append((a + 2, b - (2 if t[a + 1] == "*" else 0)))
    return out


# §EE2 r9 (denetçi r8 ✗, §EW): alıntı ölçüsü dosyanın andığı kaynaklarla sınırlı kalmaz; yayındaki her 10 sözcüklük pencere BÜTÜN ders
# derlemine (ders haritasının bütün ham dosyaları) karşı aranır. Ham metin depoya girmez: derlem bu makinede akış hâlinde taranır (paralel),
# sonuç makinede önbellekte (bakılan · eşleşen pencere özetleri); depoya yalnız yayında görülmüş eşleşen pencerelerin sha256 özeti girer
# (tools/kur/kamu-alinti-ozet.txt, sitenin kendi kataloğu): CI bu listeyle haritasız sınar.
DERLEM_N = 10
_HARF = re.compile("[a-z]")
OZET_LISTE = pathlib.Path(os.environ.get("RECLA_OZET_LISTE") or (BURASI / "kamu-alinti-ozet.txt"))   # ortam: yalnız kırmızı sınaması
ONBELLEK = pathlib.Path(os.environ.get("RECLA_DERLEM_ONBELLEK") or (pathlib.Path.home() / "Library/Caches/recla-kamu-derlem.bin"))
_EKSIK = {}       # özet → pencere (derlemle henüz karşılaştırılmamış)
_DERLEM = None    # {"parmak", "bakilan": set(int), "eslesen": set(str)}


def ozet10(p):
    return hashlib.sha256(p.encode("utf-8")).hexdigest()[:16]


def derlem_dosyalari():
    h, m, out = KH.harita(), KH.MASTERS, set()
    for x in h.values():
        kok = (m / x["yol"]) if (x and m and x.get("yol")) else None
        if kok and kok.is_dir():
            for f in x.get("ham") or []:
                q = kok / f
                if f.endswith((".txt", ".vtt", ".md", ".jsonl", ".json")) and q.is_file():
                    out.add(q)
    return sorted(out)


def _parmak(yollar):
    z = hashlib.sha256()
    for q in yollar:
        st = q.stat()
        z.update(("%s\t%d\t%d\n" % (q, st.st_size, st.st_mtime_ns)).encode("utf-8"))
    return z.hexdigest()


def derlem():
    """Önbellek: derlem parmak izi tutarsa bakılan/eşleşen kümeleri; derlem değiştiyse boş başlar (hepsi yeniden taranır)."""
    global _DERLEM
    if _DERLEM is None:
        yollar = derlem_dosyalari()
        parmak = _parmak(yollar) if yollar else ""
        _DERLEM = {"parmak": parmak, "bakilan": set(), "eslesen": set(), "yollar": yollar}
        if yollar and ONBELLEK.is_file():
            b = ONBELLEK.read_bytes()
            bas = json.loads(b[:b.index(b"\n")].decode("utf-8"))
            if bas.get("parmak") == parmak and bas.get("n") == DERLEM_N:
                govde = b[b.index(b"\n") + 1:]
                _DERLEM["bakilan"] = {govde[i:i + 8] for i in range(0, len(govde), 8)}
                _DERLEM["eslesen"] = set(bas.get("eslesen") or [])
        if not yollar and OZET_LISTE.is_file():       # derlem yok (başka makine): yalnız depodaki liste
            _DERLEM["eslesen"] = {l.strip() for l in OZET_LISTE.read_text(encoding="utf-8").splitlines() if l.strip() and not l.startswith("#")}
    return _DERLEM


def _tara_dosya(q):
    p, voc = _TARA
    w = KH._katla(q.read_text(encoding="utf-8", errors="replace")).split()
    bul, i, n = set(), 0, len(w)
    while i <= n - DERLEM_N:                            # yalnız sözlüğü yayında olan sözcük dizileri (pencere bu dizinin içinde olmalı)
        if w[i] not in voc:
            i += 1
            continue
        j = i
        while j < n and w[j] in voc:
            j += 1
        for a in range(i, j - DERLEM_N + 1):
            x = " ".join(w[a:a + DERLEM_N])
            if x in p:
                bul.add(x)
        i = j
    return bul


_TARA = None


def derlem_cozumle():
    """Bekleyen pencereler derlemle karşılaştırılır (paralel), önbellek yazılır. Döner: taranan pencere sayısı."""
    global _TARA
    d = derlem()
    if not _EKSIK or not d["yollar"]:
        _EKSIK.clear()
        return 0
    p = set(_EKSIK.values())
    _TARA = (p, {x for y in p for x in y.split()})
    import multiprocessing as mp
    bul = set()
    with mp.get_context("fork").Pool(os.cpu_count() or 4) as havuz:
        for b in havuz.imap_unordered(_tara_dosya, d["yollar"], chunksize=16):
            bul |= b
    _TARA = None
    n = len(_EKSIK)
    d["bakilan"] |= {bytes.fromhex(k) for k in _EKSIK}
    d["eslesen"] |= {ozet10(x) for x in bul}
    _EKSIK.clear()
    ONBELLEK.parent.mkdir(parents=True, exist_ok=True)
    bas = json.dumps({"parmak": d["parmak"], "n": DERLEM_N, "eslesen": sorted(d["eslesen"])}).encode("utf-8")
    ONBELLEK.write_bytes(bas + b"\n" + b"".join(sorted(d["bakilan"])))
    return n


def alinti_araliklari(t, kim):
    """Ham dosyada ya da sözlükteki kaynak cümlesinde birebir geçen 6 sözcüklük pencereler (birleşmiş) → [(baş, son)]. Pencere noktalama
    ve tırnak üstünden de sayılır («AI, they say “we need a…”» bölünmez): ölçü _katla'nınkiyle aynı (CI ölçüsü de bu)."""
    ks = list(KELIME.finditer(t))
    if len(ks) < ALINTI_N:
        return []
    w = [KH._katla(m.group(0)) for m in ks]
    hs = [hash(" ".join(w[i:i + ALINTI_N])) for i in range(len(ks) - ALINTI_N + 1)]
    kume = set(hs)
    hit = kume & soz6()
    for k in kim:                                      # küme kesişimi (C hızında); pencere başına kimlik döngüsü yok
        hit |= kume & _yedi_k(k)
    isaret = [False] * len(ks)
    for i, h in enumerate(hs):
        if h in hit:
            for n in range(i, i + ALINTI_N):
                isaret[n] = True
    d = derlem()                                       # bütün derlem: 10 sözcüklük pencere (özetle)
    for i in range(len(ks) - DERLEM_N + 1):
        if not all(_HARF.search(y) for y in w[i:i + DERLEM_N]):  # harfsiz sözcüklü pencere (1 2 3 … sayımı) cümle değil
            continue
        x = " ".join(w[i:i + DERLEM_N])
        o = ozet10(x)
        if o in d["eslesen"]:
            for n in range(i, i + DERLEM_N):
                isaret[n] = True
        elif d["yollar"] and bytes.fromhex(o) not in d["bakilan"]:
            _EKSIK[o] = x
    if not any(isaret):
        return []
    out, i = [], 0
    while i < len(ks):
        if not isaret[i]:
            i += 1
            continue
        n = i
        while n + 1 < len(ks) and isaret[n + 1]:
            n += 1
        out.append((ks[i].start(), ks[n].end()))
        i = n + 1
    return out


def alinti_sus(t, kim):
    """Bulunan her aralık → ████."""
    out, son = [], 0
    for a, b in alinti_araliklari(t, kim):
        out += [t[son:a], MASKE]
        son = b
    return "".join(out) + t[son:] if out else t


def kod_sus(t, kim):
    """Betik/JS: yalnız dizge ve yorum içinde."""
    out, son = [], 0
    for a, b in kod_parcalari(t):
        out += [t[son:a], alinti_sus(t[a:b], kim)]
        son = b
    return "".join(out) + t[son:]


def alinti_parcalari(f, h):
    """Alıntı ölçüsünün baktığı parçalar: HTML'de görünür metin + betik dizge/yorumları · JS'de dizge/yorum · CSS yok · SVG/XML'de metin ·
    JSON'da dizgeler · öteki (MD …) bütün metin. Süzgeç de aynı parçaları süzer."""
    u = uzanti(f[:-len(EK_UZANTI)] if f.endswith(EK_UZANTI) else f)
    if html_mi(f):
        betik = [m.group(1) for m in re.finditer(r"<script\b[^>]*>(.*?)</script>", h, re.S)]
        return dizgeler(f, h) + [x[a:b] for x in betik for a, b in kod_parcalari(x)]
    if u in (".js", ".mjs"):
        return [h[a:b] for a, b in kod_parcalari(h)]
    if u == ".css":
        return []
    if u in (".svg", ".xml"):
        return re.split(r"<[^>]+>", h)
    return dizgeler(f, h)


def liste_sus(y, kim):
    """Art arda dizge maddeleri (alt_adimlar …) okurun gözünde tek metindir: kaynak cümlesi maddelere bölünmüşse birleşik metinde bulunur,
    örtüşen madde parçaları ████ (r9: app-hizmet A005 adımları 12 sözcüklük ders cümlesini maddelere bölüyordu)."""
    ayrac = "\n"
    birlesik, bas, n = ayrac.join(y), [], 0
    for v in y:
        bas.append(n)
        n += len(v) + len(ayrac)
    out = list(y)
    for a, b in sorted(alinti_araliklari(birlesik, kim), reverse=True):
        for i, v in enumerate(y):
            s0, s1 = bas[i], bas[i] + len(v)
            if a < s1 and b > s0:
                x0, x1 = max(a, s0) - s0, min(b, s1) - s0
                out[i] = out[i][:x0] + MASKE + out[i][x1:]
    return out


def json_suz(metin, etk):
    """JSON: kaynak[] → kimlik takma ad · ad "Kaynak İzi" · alıntı yerine kaydın etiketi · satır no çıkar; iz listeleri (iz_kodlari · iz)
    takma ad; anahtar ve dizgelerde ham kimlik takma ad, ders başlığı ████, ham dosyadaki 6+ kelimelik dizi ████. Döner: (metin, değişti)."""
    d = json.loads(metin)
    kim = kaynaklar(metin)
    def dizge(t):
        t = ek_ad().sub(lambda m: KK.takma(m.group(0)), kimlik_takma(t))
        return _alinti_maske(alinti_sus(baslik_re().sub(MASKE, t), kim))
    def gez(x, anahtar=None):
        if isinstance(x, dict):
            if set(x) >= {"kimlik", "alinti"}:                      # kaynak satırı
                t = KK.takma(str(x["kimlik"]))
                return {"kimlik": t, "ad": "Kaynak İzi", "alinti": etk.get(t, KH.ETIKET_VAR)}
            return {(kimlik_takma(k) if isinstance(k, str) else k): gez(v, k) for k, v in x.items()}
        if isinstance(x, list):
            if anahtar in ("iz_kodlari", "iz") and all(isinstance(v, str) for v in x):
                return [v if re.fullmatch(r"kz[0-9a-f]{8}", v) else KK.takma(v) for v in x]   # "kzmbhxdm" gerçek kimlik, takma ad değil
            y = [gez(v, anahtar) for v in x]
            return liste_sus(y, kim) if len(y) > 1 and all(isinstance(v, str) for v in y) else y
        return dizge(x) if isinstance(x, str) else x
    y = gez(d)
    if y == d:
        return metin, False
    if isinstance(y, dict):
        y.setdefault("_meta", {})["kamu_kaynak"] = __import__("hashlib").sha256(metin.encode("utf-8")).hexdigest()
    return json.dumps(y, ensure_ascii=False, separators=(",", ":")), True


def metin_suz(metin, etk, rel=""):
    """JS · CSS · SVG · MD …: aynı süzgeç bütün metne (dizge, yorum, sözlük). Döner: (metin, değişti)."""
    kim = kaynaklar(metin)
    y = ek_ad().sub(lambda m: KK.takma(m.group(0)), sozluk_takma(kimlik_takma(metin)))
    y, _ = KH.soz_yaz(y, etk)
    y = baslik_re().sub(MASKE, y)
    u = uzanti(rel)
    if u in (".js", ".mjs"):
        y = kod_sus(y, kim)
    elif u in (".svg", ".xml"):
        y = "".join(x if i % 2 else alinti_sus(x, kim) for i, x in enumerate(re.split(r"(<[^>]+>)", y)))
    elif u != ".css":
        y = alinti_sus(y, kim)
    y = _alinti_maske(y)
    return y, y != metin


def ozet_ekle(rel, y, ham):
    sha = __import__("hashlib").sha256(ham.encode("utf-8")).hexdigest()
    u = uzanti(rel)
    if u in (".js", ".mjs", ".css"):
        return "/* recla-kaynak: %s */\n" % sha + y
    k = "<!-- recla-kaynak: %s -->" % sha
    if y.startswith("<?xml"):
        i = y.index("?>") + 2
        return y[:i] + k + y[i:]
    return k + "\n" + y


def dogrula(rel, y):
    """Süzülen kopya çalışır kalmalı: JSON ayrışır · JS sözdizimi (node --check) · SVG/XML ayrışır. Bozulursa DUR (yazılmaz)."""
    u = uzanti(rel)
    if u in (".json", ".webmanifest"):
        json.loads(y)
    elif u in (".js", ".mjs"):
        r = subprocess.run(["node", "--check"], input=y, capture_output=True, text=True)
        if r.returncode:
            r = subprocess.run(["node", "--check", "--input-type=module"], input=y, capture_output=True, text=True)
        if r.returncode:
            raise KH.HukumDurdu("kamu_suzgec: %s süzülünce sözdizimi bozuldu (%s). YAZILMADI" % (rel, r.stderr.strip().splitlines()[-1:]))
    elif u in (".svg", ".xml"):
        import xml.etree.ElementTree as ET
        ET.fromstring(y.encode("utf-8"))


def dosya_suz(rel, metin, etk):
    """HTML dışı yayın dosyası. Döner: süzülmüş kopya (özetli) ya da None (değişmedi · tür süzülmez)."""
    u = uzanti(rel)
    if u not in TUR:
        return None
    if u in (".json", ".webmanifest"):
        y, d = json_suz(metin, etk)
    else:
        y, d = metin_suz(metin, etk, rel)
        y = ozet_ekle(rel, y, metin) if d else y
    if not d:
        return None
    dogrula(rel, y)
    return y
KAPSAM_DISI = KH.YAYIN_DISI + (YAYIN, "app/", "_arsiv/")   # §EN2: _arsiv/ bütünüyle yayın dışı (.vercelignore); yalnız _arsiv/old/ değil
BLOK_BAS = "# KAMU SÜZGECİ · otomatik (tools/kur/kamu_suzgec.py --uygula; elle düzenleme yok) · ham kaynak yayına gitmez, _yayin/ kopyası gider"
BLOK_SON = "# /KAMU SÜZGECİ"
B63 = re.compile(r'<code class="k"((?:\s+id="k-[^"]*")?)>\s*([A-Za-z0-9]{4,40}) · [^<]+</code>')
CIP_EK = re.compile(r'<code class="k"((?:\s+[\w-]+="[^"]*")+)>\s*([A-Za-z0-9]{4,40})((?: · [^<]*)?)\s*</code>')
CIP_DUSEN = ("title", "data-tr", "data-en", "data-tr-title", "data-en-title", "aria-label")


def cip_sade(h):
    """Ek öznitelikli çip (title="KİMLİK · BAŞLIK · ASR:633" · data-tr="KİMLİK" …): kimlik/başlık/satır taşıyan öznitelikler düşer,
    yalnız id kalır; çip B63 biçimindeyse başlığı da işaretlenir. Sonra gizle aynı takma ada çevirir."""
    def bir(m):
        oz = dict(re.findall(r'\s([\w-]+)="([^"]*)"', m.group(1)))
        if not any(k in oz for k in CIP_DUSEN):
            return m.group(0)
        kal = "".join(' %s="%s"' % (k, v) for k, v in oz.items() if k not in CIP_DUSEN)
        return '<code class="k"%s>%s%s</code>' % (kal, m.group(2), m.group(3))
    return CIP_EK.sub(bir, h)
MASKE = "████"


def kaynak_sayfalar(depo=DEPO):
    fs = subprocess.run(["git", "ls-files", "*.html"], cwd=depo, capture_output=True, text=True).stdout.split()
    return [f for f in fs if not f.startswith(KAPSAM_DISI) and (depo / f).is_file()]


_BASLIK = None
# Dersin adı bir dış aracın adıysa ("Google Places API", "Bing Webmaster", "Stripe Webhooks") o ad sitede aracın kendisidir (ör. /kvkk
# işleyen listesi), ders başlığı değil: marka ile başlayan en çok 3 kelimelik başlık süzgeç listesine girmez (19 Eki ölçümü: 10 sayfa yanlış alarm)
ARAC_ADI = re.compile(r"^(?:Google|Bing|Stripe|Meta|Facebook|Instagram|WhatsApp|LinkedIn|TikTok|YouTube|Shopify|Wix|Webflow|WordPress|n8n|Make|"
                      r"Zapier|Notion|Airtable|Supabase|Vercel|OpenAI|ChatGPT|Claude|Gemini|Perplexity|Hunter|Apollo|Calendly|Cal\.com|Twilio|Vapi|"
                      r"Retell|ElevenLabs|Canva|Figma|HubSpot|GoHighLevel|Slack|Discord|Gmail|Outlook)(?:\s+\S+){0,2}$")


def baslik_re():
    """Ders haritasındaki ders başlıkları (14+ karakter; kısa başlıklar sıradan söze karışır), uzun önce."""
    global _BASLIK
    if _BASLIK is None:
        b = sorted({t for t in (str(x.get("baslik") or "").strip() for x in KH.harita().values()) if len(t) >= 14 and not ARAC_ADI.match(t)},
                   key=len, reverse=True)
        if not b:
            raise KH.HukumDurdu("kamu_suzgec: ders haritası yok; başlık süzülemez. YAZILMADI")
        _BASLIK = re.compile(_trie(b))
    return _BASLIK


def _trie(sozler):
    """Sözcük listesinden önek ağacı regex'i: aynı eşleşme (en uzun önce, açgözlü), binlerce başlığın düz alternasyonundan çok hızlı
    (19 Eki profil: --sina'nın ~%60'ı başlık aramasıydı)."""
    agac = {}
    for w in sozler:
        d = agac
        for c in w:
            d = d.setdefault(c, {})
        d[""] = {}
    def kalip(d):
        dal = [re.escape(c) + kalip(d[c]) for c in sorted(k for k in d if k)]
        if not dal:
            return ""
        r = dal[0] if len(dal) == 1 else "(?:" + "|".join(dal) + ")"
        return "(?:%s)?" % r if "" in d else r
    return kalip(agac)


ALINTI_EN = re.compile(r"«([^»]{20,400})»")
OZ_ATTR = re.compile(r'(\s(?:data-tr|data-en|title|aria-label|alt)=")([^"]*)(")')


def _alinti_maske(t):
    """«…» içinde Türkçe harfi olmayan 6+ kelimelik İngilizce dizi kaynağın kendi cümlesidir (/zincir Kaynak İzi blokları) → ████."""
    def bir(m):
        x = m.group(1)
        return "«%s»" % MASKE if len(re.findall(r"[A-Za-z']+", x)) >= 6 and not re.search(r"[çğıöşüÇĞİÖŞÜ]", x) else m.group(0)
    return ALINTI_EN.sub(bir, t)


def _metin_degistir(h, fn):
    """Yalnız görünür metin düğümleri (etiket, betik, stil dışı) fn'den geçer."""
    parca = re.split(r"(<script\b.*?</script>|<style\b.*?</style>|<[^>]+>)", h, flags=re.S)
    return "".join(p if (p.startswith("<") or not p.strip()) else fn(p) for p in parca)


def etiketler(depo=DEPO):
    h = (depo / "kaynak-izi/index.html").read_text(encoding="utf-8")
    return {m.group(1): m.group(2) for m in re.finditer(r'<section class="r-iz-kayit" id="([^"]+)">.*?<p data-iz-etiket>([^<]*)</p>', h, re.S)}


CS_CIP = re.compile(r'<code class="k"((?:\s+[\w-]+="[^"]*")*)>(CS(?:[ ·]+[^<\s][^<]*)?)</code>')


def cs_suz(h):
    """"CS …" kaynak adı (CS Triage §2 · CS Website …) çipte, çip id'sinde, çapa bağında ve sözlük anahtarında kalmaz: takma ada döner.
    data-k = sözlükte çözülen anahtarın takma adı (/kaynak-izi'deki CS bölümüyle aynı; kaynak_kimlik.cs_gizle)."""
    if not CS_CIP.search(h):                           # yalnız görünür CS çipi olan sayfa (sözlükteki tek "CS" anahtarı görünmez, izinli)
        return h
    soz = {}
    m = re.search(r"window\.RC_KIMLIK\s*=\s*(\{.*?\});", h, re.S)
    if m:
        soz = json.loads(m.group(1))
    def anahtar(t):                                    # çip betiğinin bul() kuralı: tam ad · ilk sözcük · "CS"
        return t if t in soz else (t.split()[0] if t.split()[0] in soz else ("CS" if "CS" in soz else None))
    ek = {}
    def cip(x):
        t = x.group(2).strip()
        oz = re.sub(r'\sid="k-(CS[^"]*?)-(\d+)"', lambda y: ' id="k-%s-%s"' % (KK.takma(y.group(1)), y.group(2)), x.group(1))
        oz = re.sub(r'\sdata-k="[^"]*"', "", oz)
        if anahtar(t):
            ek[KK.takma(t)] = anahtar(t)               # çipin kendi adının takma adı sözlükte, eski kuralın bulduğu kayıtla
        return '<code class="k"%s data-k="%s">Kaynak İzi</code>' % (oz, KK.takma(t))
    h = CS_CIP.sub(cip, h)
    h = re.sub(r'(href="[^"#]*#k-)(CS[^"]*?)(-\d+")', lambda y: y.group(1) + KK.takma(y.group(2)) + y.group(3), h)
    for rx in (r"window\.RC_KIMLIK\s*=\s*(\{.*?\});", r"window\.RC_SOZ\s*=\s*(\{.*?\});"):
        m = re.search(rx, h, re.S)
        if m:
            ham = json.loads(m.group(1))
            d = {(KK.takma(k) if k.startswith("CS") else k): v for k, v in ham.items()}
            d.update({t: ham[k] for t, k in ek.items() if k in ham})
            if d != ham:
                h = h[:m.start(1)] + json.dumps(d, ensure_ascii=False) + h[m.end(1):]
    if ' data-k="kz' in h:
        h = h.replace(KK.CIP_OKU_ESKI, KK.CIP_OKU_YENI)
    return h


BALON_I = re.compile(r'(<span class="k-balon"[^>]*>(?:\s*<b>[^<]*</b>)?\s*)<i>([^<]*)</i>(\s*</span>)')


def suz(h, etk):
    """Tek süzgeç. Döner: süzülmüş sayfa (değişiklik yoksa aynısı)."""
    # §EE2 r9: düğme balonu (<button class="k">…<span class="k-balon"><b>kaynak izi</b><i>KAYNAĞIN CÜMLESİ</i>) da etikete (robotla-konus)
    h = BALON_I.sub(lambda m: m.group(1) + "<i>" + KH.ETIKET_VAR + "</i>" + m.group(3) if m.group(2).strip() != KH.ETIKET_VAR else m.group(0), h)
    b63 = set()
    kim = kaynaklar(h)                                                 # §EN4: sayfanın dayandığı ham dosyalar (ham kimlik + takma adın karşılığı)
    def b63_cip(m):
        b63.add(m.group(2))
        return '<code class="k"%s>%s</code>' % (m.group(1), m.group(2))
    h = B63.sub(b63_cip, cip_sade(h))                                  # EM1: başlık düşer, kimlik gizle'ye kalır
    h, ad = KK.gizle(h)
    for k in b63:                                                      # B63 çipi: "Kaynak İzi · doğrulandı" + takma ad
        t = ad.get(k) or KK.takma(k)
        yazi = "Kaynak İzi · doğrulandı" if str(etk.get(t, "")).startswith("Doğrulandı") else "Kaynak İzi · dayanağı var"
        h = re.sub(r'(<code class="k"[^>]*data-k="%s">)Kaynak İzi(</code>)' % t, r"\g<1>%s\g<2>" % yazi, h)
    h = cs_suz(h)
    h = sozluk_takma(h)                                                # §EN5: sözlükte kalan ham anahtar ("CS Triage" · 01KZRKNR8F …) da takma ada
    h, _ = KH.soz_yaz(h, etk)
    fn = lambda t: _alinti_maske(alinti_sus(baslik_re().sub(MASKE, t), kim))
    h = _metin_degistir(h, fn)
    # dil düğmesi ve yardımcı metin (data-tr · data-en · title · aria-label · alt) da görünür olur: aynı süzgeç (öznitelik kaçışlı metin)
    def oz(m):
        u = html.unescape(m.group(2))
        y = fn(u)
        return m.group(1) + html.escape(y, quote=True).replace("&#x27;", "'") + m.group(3) if y != u else m.group(0)
    h = OZ_ATTR.sub(oz, h)
    h = re.sub(r"(<script\b[^>]*>)(.*?)(</script>)", lambda m: m.group(1) + kod_sus(m.group(2), kim) + m.group(3), h, flags=re.S)   # betik dizgesi
    return disari_takma(h)


ADRES = re.compile(r'((?:src|href|srcset|action)="[^"]*")')


def disari_takma(h):
    """§EN5: çipte/sözlükte olmayan ham kimlik de kalmaz (betik ve stil yorumu · data-k · ⟦…⟧ · dosya adı · "Kaynak İzi · KİMLİK :141"):
    adres öznitelikleri (src · href · srcset · action) dışındaki her yerde takma ada. Adres bozulmasın diye adrese dokunulmaz; adreste
    kimlik kalırsa denetim ayrıca sayar."""
    parca = ADRES.split(h)
    h = "".join(x if i % 2 else kimlik_takma(x) for i, x in enumerate(parca))
    return re.sub(r'(\sdata-k=")([^"]+)(")', lambda m: m.group(1) + KK.takma(m.group(2)) + m.group(3)
                  if (m.group(2) in bilinen() or ek_ad().fullmatch(m.group(2))) else m.group(0), h)   # data-k="CS Triage §2" (boş çip)


OZET = re.compile(r'<meta name="recla-kaynak" content="[0-9a-f]{64}">')


def ozet_koy(y, ham):
    """Kopyaya kaynağının sha256 özeti (CI tuzsuz da bayatlığı yakalar: kaynak değişip süzgeç koşmazsa özet tutmaz)."""
    import hashlib
    m = '<meta name="recla-kaynak" content="%s">' % hashlib.sha256(ham.encode("utf-8")).hexdigest()
    y = OZET.sub("", y)
    return y.replace("<head>", "<head>" + m, 1) if "<head>" in y else m + y


def url(rel):
    if not rel.endswith(".html"):
        return "/" + rel
    if rel == "index.html":
        return "/"
    if rel.endswith("/index.html"):
        return "/" + rel[:-len("/index.html")]
    return "/" + rel[:-len(".html")] if rel.endswith(".html") else "/" + rel


def plan(depo=DEPO):
    """Döner: {rel: süzülmüş} (yalnız süzgeçten değişerek çıkanlar). Derlemle karşılaştırılmamış pencere kaldıysa önce derlem taranır,
    sonra süzgeç bir kez daha koşar (ikinci koşuda bekleyen 0)."""
    out = _plan(depo)
    if derlem_cozumle():
        out = _plan(depo)
    return out


def _plan(depo=DEPO):
    etk = etiketler(depo)
    out = {}
    vi = (depo / ".vercelignore").read_text(encoding="utf-8")
    ds = desenler(re.sub(re.escape(BLOK_BAS) + r".*?" + re.escape(BLOK_SON), "", vi, flags=re.S))   # ham kaynak kümesi: süzgeç bloğu yokmuş gibi
    for f, t in kamu_dosyalari(depo, ds):                              # §EN2: HTML dışı her yayın dosyası (sayfaların çalışırken okuduğu)
        if html_mi(f) or f.startswith((YAYIN, "app/")):
            continue
        y = dosya_suz(f, t, etk)
        if y is not None:
            out[f] = y
    for f in kaynak_sayfalar(depo):
        h = (depo / f).read_text(encoding="utf-8")
        y = suz(h, etk)
        if y != h:
            out[f] = ozet_koy(y, h)
    return out


def vercelignore_yaz(metin, rels):
    satir = [BLOK_BAS] + ["/" + r for r in sorted(rels)] + [BLOK_SON]
    eski = re.compile(re.escape(BLOK_BAS) + r".*?" + re.escape(BLOK_SON) + r"\n?", re.S)
    metin = eski.sub("", metin).rstrip("\n") + "\n"
    return metin + "\n".join(satir) + "\n"


def vercel_yaz(metin, rels):
    """rewrites dizisinin başına (genel kurallardan önce) her süzülmüş sayfa için tek satır; eski _yayin satırları çıkar."""
    satirlar = [s for s in metin.split("\n") if '"/_yayin/' not in s and '"kamu-suzgec"' not in s]
    i = next(n for n, s in enumerate(satirlar) if s.strip().startswith('"rewrites": ['))
    j = next(n for n, s in enumerate(satirlar) if s.strip().startswith('"headers": ['))
    ek_bas = ['    { "source": "%s", "headers": [{ "key": "Content-Type", "value": "%s" }, { "key": "X-Recla", "value": "kamu-suzgec" }] },'
              % (url(r), TUR[uzanti(r)]) for r in sorted(rels) if not r.endswith(".html")]
    satirlar = satirlar[:j + 1] + ek_bas + satirlar[j + 1:]
    yeni = ['    { "source": "%s", "destination": "/%s%s" },' % (url(r), YAYIN, kopya_yolu(r)) for r in sorted(rels, key=lambda r: (url(r).count("/"), url(r)), reverse=True)]
    out = "\n".join(satirlar[:i + 1] + yeni + satirlar[i + 1:])
    json.loads(out)
    return out


def kos(yaz, depo=DEPO):
    p = plan(depo)
    kok = depo / YAYIN.rstrip("/")
    degisen = []
    for rel, y in p.items():
        hedef = kok / kopya_yolu(rel)
        if not hedef.is_file() or hedef.read_text(encoding="utf-8") != y:
            degisen.append(rel)
            if yaz:
                hedef.parent.mkdir(parents=True, exist_ok=True)
                hedef.write_text(y, encoding="utf-8")
    beklenen = {kopya_yolu(r) for r in p}
    bayat = sorted(str(x.relative_to(kok)) for x in list(kok.rglob("*" + UZANTI)) + list(kok.rglob("*" + EK_UZANTI))
                   if str(x.relative_to(kok)) not in beklenen) if kok.is_dir() else []
    if yaz:
        for b in bayat:                                                # silme yok: artık süzülmesi gerekmeyen kopya arşive taşınır
            a = depo / "_arsiv" / "yayin-onceki" / b
            a.parent.mkdir(parents=True, exist_ok=True)
            (kok / b).rename(a)
        vi = depo / ".vercelignore"
        vi.write_text(vercelignore_yaz(vi.read_text(encoding="utf-8"), p), encoding="utf-8")
        vj = depo / "vercel.json"
        vj.write_text(vercel_yaz(vj.read_text(encoding="utf-8"), p), encoding="utf-8")
        if derlem()["yollar"]:
            kaynak_tara(depo)                          # ham kaynakların ve yazılan kopyaların bütün parçaları derlemle karşılaştırılır
            OZET_LISTE.write_text(ozet_liste_metni(), encoding="utf-8")
    return p, degisen, bayat


def kaynak_tara(depo=DEPO):
    """Özet listesi "yayın kaynaklarında görülmüş" pencereleri taşısın: süzgeç balonu etikete çevirdiği için ham balon cümlesi hiç
    ölçülmezdi. Ham kaynakların (süzgeç bloğu yokmuş gibi) ve yayın kümesinin bütün alıntı parçaları + düğme balonları kaydedilir."""
    vi = (depo / ".vercelignore").read_text(encoding="utf-8")
    ds = desenler(re.sub(re.escape(BLOK_BAS) + r".*?" + re.escape(BLOK_SON), "", vi, flags=re.S))
    for f, t in kamu_dosyalari(depo, ds) + kamu_dosyalari(depo):
        if f.startswith("app/"):
            continue
        for x in alinti_parcalari(f, t) + ([html.unescape(m.group(2)) for m in BALON_I.finditer(t)] if html_mi(f) else []):
            alinti_araliklari(x, set())
    derlem_cozumle()


def ozet_liste_satirlari():
    return {l.strip() for l in OZET_LISTE.read_text(encoding="utf-8").splitlines() if l.strip() and not l.startswith("#")} if OZET_LISTE.is_file() else set()


def ozet_liste_metni():
    """Liste yalnız büyür (denetçi r9: eşitlik önbellek geçmişine bağlıydı): depodaki satırlar ∪ bu koşunun bulduğu pencereler."""
    return ("# KİKS §EE2 r9 · §EW: yayın kaynaklarında görülmüş, ders derleminde birebir geçen 10 sözcüklük pencerelerin sha256 özeti (ilk 16 hane).\n"
            "# Ham metin yok. Üreten: tools/kur/kamu_suzgec.py --uygula (derlem bu makinede). CI: yayındaki hiçbir pencerenin özeti burada olamaz.\n"
            + "".join(x + "\n" for x in sorted(ozet_liste_satirlari() | derlem()["eslesen"])))


def yayin_kumesi(depo=DEPO):
    """Yayına giden HTML'ler: kapsamdaki kaynaklardan süzülmeyenler (zaten temiz) + _yayin kopyaları (yol, metin)."""
    vi = (depo / ".vercelignore").read_text(encoding="utf-8")
    m = re.search(re.escape(BLOK_BAS) + r"(.*?)" + re.escape(BLOK_SON), vi, re.S)
    gizli = {x.strip().lstrip("/") for x in (m.group(1).split("\n") if m else []) if x.strip()}
    out = [(f, (depo / f).read_text(encoding="utf-8")) for f in kaynak_sayfalar(depo) if f not in gizli]
    kok = depo / YAYIN.rstrip("/")
    out += [(YAYIN + str(x.relative_to(kok)), x.read_text(encoding="utf-8")) for x in sorted(kok.rglob("*" + UZANTI))] if kok.is_dir() else []
    out += [(YAYIN + str(x.relative_to(kok)), x.read_text(encoding="utf-8")) for x in sorted(kok.rglob("*" + EK_UZANTI))] if kok.is_dir() else []
    return out


# KİKS §EN (19 Eki, #85 hükmü): kamu = adresi 200 dönen HER yayın dosyası (HTML · JS · JSON · prototip). Yayın kümesi .vercelignore'dan
# hesaplanır (Vercel'in ignore kuralı = .gitignore sözdizimi: son eşleşen desen kazanır, dışlanan klasörün altı geri alınamaz).
SUNUCU_DISI = ("api/",)   # Vercel işlevleri: kaynak dosyası durağan sunulmaz


def _desen(p):
    neg = p.startswith("!")
    p = p[1:] if neg else p
    dizin = p.endswith("/")
    p = p.rstrip("/")
    bagli = "/" in p
    p = p.lstrip("/")
    rx, i = "", 0
    while i < len(p):
        if p[i:i + 3] == "**/":
            rx, i = rx + "(?:.*/)?", i + 3
        elif p[i:i + 2] == "**":
            rx, i = rx + ".*", i + 2
        elif p[i] == "*":
            rx, i = rx + "[^/]*", i + 1
        elif p[i] == "?":
            rx, i = rx + "[^/]", i + 1
        else:
            rx, i = rx + re.escape(p[i]), i + 1
    return neg, dizin, re.compile(("^" if bagli else r"^(?:.*/)?") + rx + "$")


def desenler(metin):
    return [_desen(s.strip()) for s in metin.splitlines() if s.strip() and not s.strip().startswith("#")]


def yok_sayilir(rel, ds):
    parca = rel.split("/")
    for n in range(1, len(parca) + 1):
        yol, d, durum = "/".join(parca[:n]), n < len(parca), None
        for neg, dizin, rx in ds:
            if (not dizin or d) and rx.match(yol):
                durum = not neg
        if durum:
            return True
    return False


def metin_mi(p):
    try:
        b = p.read_bytes()
    except OSError:
        return None
    if b"\0" in b[:8192]:
        return None
    try:
        return b.decode("utf-8")
    except UnicodeDecodeError:
        return None


def kamu_dosyalari(depo=DEPO, ds=None):
    """Yayına giden (adresi 200 dönen) bütün metin dosyaları: [(rel, metin)] · HTML dahil; _yayin kopyaları dahil."""
    if ds is None:
        ds = desenler((depo / ".vercelignore").read_text(encoding="utf-8"))
    fs = subprocess.run(["git", "ls-files"], cwd=depo, capture_output=True, text=True).stdout.split("\n")
    kok = depo / YAYIN.rstrip("/")
    fs += [YAYIN + str(x.relative_to(kok)) for x in kok.rglob("*") if x.is_file()] if kok.is_dir() else []
    out = []
    for f in sorted(set(x for x in fs if x)):
        if f.startswith(SUNUCU_DISI) or yok_sayilir(f, ds) or not (depo / f).is_file():
            continue
        t = metin_mi(depo / f)
        if t is not None:
            out.append((f, t))
    return out


def dizgeler(f, h):
    """Okurun (ya da okuyan sayfanın) gördüğü dizgeler: HTML'de sayfa metni + betik sözlükleri (RC_KIMLIK · RC_SOZ, boşluk-esnek);
    JSON'da (kopya ya da ham) bütün anahtar ve dizge değerleri; öteki metin dosyasında (JS · SVG · MD …) bütün metin."""
    if html_mi(f):
        return KH.gorunur(h)
    if uzanti(f[:-len(EK_UZANTI)] if f.endswith(EK_UZANTI) else f) in (".json", ".webmanifest"):
        try:
            d = json.loads(h)
        except ValueError:
            return [h]
        out = []
        def gez(x):
            if isinstance(x, dict):
                for k, v in x.items():
                    out.append(str(k))
                    gez(v)
            elif isinstance(x, list):
                for v in x:
                    gez(v)
            elif isinstance(x, str):
                out.append(x)
        gez(d)
        return out
    return [h]


_TUZSUZ = None


def tuzsuz():
    """Tuzsuz (kimlik listesinden herkesin yeniden üretebileceği, geri çözülen) takma ad biçimleri (EN5): yayında görülürse RET."""
    global _TUZSUZ
    if _TUZSUZ is None:
        import hashlib
        import hmac
        _TUZSUZ = {}
        for k in bilinen():
            b = k.encode()
            for x in (hashlib.sha256(b), hashlib.sha1(b), hashlib.md5(b), hmac.new(b"", b, hashlib.sha256)):
                _TUZSUZ["kz" + x.hexdigest()[:8]] = k
    return _TUZSUZ


# §EE2 EK 14 (denetçi #218 B2): eski /old sayfalarında görünür «Masters» (ders arşivinin adı) ve OCR/altyazı betik adı da kaynak izidir
ESKI_YOL = ("old/", YAYIN + "old/")
BETIK_AD = re.compile(r"(?<![\w.-])[\w.-]*(?:\.(?:py|command|vtt|jsonl|sh)(?![\w])|OCR|ASR)[\w.-]*")


def dosya_sorun(f, h):
    """§EN5 tek dosya: ham kimlik · ders başlığı · ham dosyada birebir 6+ kelimelik dizi · tuzsuz takma ad. Döner: [sorun, …]."""
    s = []
    n = len(ham_kimlik(h))
    if html_mi(f):
        n += len(KK.iz(h)) + len(KK.cip_kimlik(h)) + len(KK.sozluk_kimlik(h)) + len(KK.CAPA_HAM.findall(h))
    else:
        n += len(ek_ad().findall(h)) + sum(1 for m in SOZ_TUM.finditer(h) for k in json.loads(m.group(2)) if k in bilinen() or ek_ad().fullmatch(k))
    if n:
        s.append("%s: kimlik %d" % (f, n))
    d = dizgeler(f, h)
    b = [x for t in d for x in baslik_re().findall(t)]
    if b:
        s.append("%s: ders başlığı %d (%s)" % (f, len(b), b[0][:30]))
    kim = kaynaklar(h)
    for t in alinti_parcalari(f, h):
        r = alinti_araliklari(t, kim)
        if r:
            s.append("%s: alıntı «%s»" % (f, " ".join(KH._katla(t[r[0][0]:r[0][1]]).split()[:ALINTI_N])))
            break
    if f.startswith(ESKI_YOL):
        g = " ".join(dizgeler(f, h))
        m, bt = len(re.findall(r"Masters", g)), sorted(set(BETIK_AD.findall(g)))
        if m or bt:
            s.append("%s: eski sayfada Masters %d · OCR/betik adı %d (%s)" % (f, m, len(bt), (bt or ["Masters"])[0]))
    z = sorted(set(re.findall(r"kz[0-9a-f]{8}", h)) & set(tuzsuz()))
    if z:
        s.append("%s: tuzsuz takma ad %d (%s)" % (f, len(z), z[0]))
    return s


def denetle(depo=DEPO, tum=None):
    s = _denetle(depo, tum)
    if derlem_cozumle():                               # derlemle karşılaştırılmamış pencere vardı: tarandı, denetim yeniden
        s = _denetle(depo, tum)
    return s


def _denetle(depo=DEPO, tum=None):
    """§EN5 · yayına giden BÜTÜN dosyalar (HTML · JS · JSON · prototip · _yayin kopyaları; /app kabuğu §EH3 süzgecinde, #203). Sonuca bakar:
    kopyanın kendisi taranır, desen biçimine (RC_SOZ boşluklu/boşluksuz, ⟦…⟧ içinde kimlik) dayanmaz. Döner: [sorun, …]."""
    if tum is None:
        tum = [(f, t) for f, t in kamu_dosyalari(depo) if not f.startswith("app/")]
    return [x for f, h in tum for x in dosya_sorun(f, h)]


def _ham_orneği(k):
    """Kırmızı örnek: k'nin ham dosyasından birebir 6 İngilizce kelime (bellekte; diske/çıktıya yazılmaz)."""
    w = KH._ham_metin([k]).split()
    for i in range(len(w) - ALINTI_N):
        p = w[i:i + ALINTI_N]
        if all(re.fullmatch(r"[a-z]{3,}", x) for x in p):
            return " ".join(p)
    return None


def sina(depo=DEPO):
    hata = []
    p, degisen, bayat = kos(False, depo)
    if degisen or bayat:
        hata.append("_yayin güncel değil: değişecek %d · bayat %d (python3 tools/kur/kamu_suzgec.py --uygula)" % (len(degisen), len(bayat)))
    vi = (depo / ".vercelignore").read_text(encoding="utf-8")
    if vercelignore_yaz(vi, p) != vi:
        hata.append(".vercelignore bloğu güncel değil")
    vj = (depo / "vercel.json").read_text(encoding="utf-8")
    if vercel_yaz(vj, p) != vj:
        hata.append("vercel.json yeniden yazımları güncel değil")
    hata += denetle(depo)[:20]
    if derlem()["yollar"]:                             # KAPSAMA: bu koşunun (önbellek boşsa taze) bulduğu her pencere listede (r10)
        eksik = derlem()["eslesen"] - ozet_liste_satirlari()
        if eksik:
            hata.append("tools/kur/kamu-alinti-ozet.txt %d eşleşen pencereyi kapsamıyor (python3 tools/kur/kamu_suzgec.py --uygula)" % len(eksik))
    etk = etiketler(depo)
    for ad, h, beklenen in (("çip", '<p>x <code class="k">XWobK9US</code></p>', "XWobK9US"),
                            ("B63", '<p><code class="k" id="k-Bodmxk4H-1">Bodmxk4H · Pricing</code></p>', "Pricing"),
                            ("başlık", "<p>Proof Stack or Proof Proxy dersinde</p>", "Proof Stack or Proof Proxy"),
                            ("sözlük", '<script>window.RC_SOZ = {"kzaaaaaaaa": "Proof is best. Proxies are acceptable. Lying is never allowed."};</script>', "Proof is best"),
                            ("sözlük bitişik", '<script>window.RC_SOZ={"kzaaaaaaaa":"Proof is best. Proxies are acceptable. Lying is never allowed."};</script>', "Proof is best"),
                            ("CS adı", '<p><code class="k" id="k-CS-Triage-2-1">CS Triage §2</code></p>', "CS Triage")):
        if beklenen in suz(h, etk):
            hata.append("kırmızı süzülmedi: " + ad)
    # §EN5 kırmızı: HTML dışı dosyada ham kimlik · başlık · 6 kelimelik ham dizi · tuzsuz takma ad → denetim yakalar, süzgeç temizler
    import hashlib
    k = "XWobK9US"
    o = _ham_orneği(k)
    if not o:
        hata.append("kırmızı kurulamadı: %s ham dosyası okunmadı" % k)
        return hata
    tz = "kz" + hashlib.sha256(k.encode()).hexdigest()[:8]
    kirmizi = (("JS ham kimlik", "assets/x.js", 'var a = "%s";' % k, "kimlik"),
               ("JS ⟦⟧ içinde kimlik", "assets/x.js", 'var a = "(⟦%s⟧)";' % k, "kimlik"),
               ("JSON başlık", "assets/x.json", json.dumps({"a": "Proof Stack or Proof Proxy dersi"}), "ders başlığı"),
               ("JS 6 kelimelik ham dizi", "assets/x.js", 'var a = "%s"; var k = "%s";' % (o, KK.takma(k)), "alıntı"),
               ("JSON 6 kelimelik ham dizi", "assets/x.json", json.dumps({"k": KK.takma(k), "a": o.capitalize() + "."}), "alıntı"),
               ("tuzsuz takma ad", "assets/x.js", 'var a = "%s";' % tz, "tuzsuz"),
               ("EK 14 /old Masters", "old/x.html", "<p>Masters klasöründen 00-OCR-VISION.py okundu</p>", "eski sayfada"))
    # r9 kırmızısı: gerçek cümle, depoya yazılmadan ham kaynaktan (robotla-konus balonu; dosyanın andığı kaynak yok → yalnız derlem yakalar)
    gercek = [html.unescape(m.group(2)) for m in BALON_I.finditer((depo / "robotla-konus.html").read_text(encoding="utf-8"))
              if len(KELIME.findall(m.group(2))) >= DERLEM_N + 2]
    if derlem()["yollar"]:
        if not gercek:
            hata.append("r9 kırmızısı kurulamadı: robotla-konus balonunda 12+ sözcüklük cümle yok")
        else:
            kirmizi += (("derlem: gerçek balon cümlesi (JS)", "assets/x.js", "var a = %s;" % json.dumps(gercek[0]), "alıntı"),
                        ("derlem: gerçek balon cümlesi (HTML)", "x.html", "<p>%s</p>" % html.escape(gercek[0]), "alıntı"))
            for _, f, h, _ in kirmizi[-2:]:
                dosya_sorun(f, h)
            derlem_cozumle()
    for ad, f, h, beklenen in kirmizi:
        if not any(beklenen in x for x in dosya_sorun(f, h)):
            hata.append("EN5 kırmızı yakalanmadı: " + ad)
        if beklenen not in ("tuzsuz", "eski sayfada"):
            y = suz(h, etk) if html_mi(f) else (dosya_suz(f, h, etk) or h)
            if dosya_sorun(f, y):
                hata.append("EN5 kırmızı süzülmedi: %s (%s)" % (ad, dosya_sorun(f, y)[0][:60]))
    return hata


if __name__ == "__main__":
    if "--sina" in sys.argv:
        h = sina()
        print("kamu_suzgec --sina:", "GEÇTİ" if not h else "KALDI", *h[:20], sep="\n  ", file=sys.stderr)
        sys.exit(1 if h else 0)
    if "--liste" in sys.argv:                          # yayına giden (adresi 200 dönen) dosyalar; tuz ve ders haritası gerekmez (CI)
        print("\n".join(f for f, _ in kamu_dosyalari()))
        sys.exit(0)
    if "--uygula" in sys.argv or "--kuru" in sys.argv:
        p, d, b = kos("--uygula" in sys.argv)
        print("kamu_suzgec: süzülen %d dosya (HTML %d · öteki %d) · değişen %d · bayat %d"
              % (len(p), sum(r.endswith(".html") for r in p), sum(not r.endswith(".html") for r in p), len(d), len(b)))
        sys.exit(0)
    print(__doc__)
