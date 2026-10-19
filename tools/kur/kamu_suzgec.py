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
Nereye: süzülen sayfa _yayin/<aynı yol>.htm; ham kaynak .vercelignore'da (yayına gitmez); adres vercel.json'da kopyaya yeniden yazılır.
Tuz kasada, ders haritası bu makinede: süzgeç YEREL ve deterministik koşar (Vercel'de değil); çıktı depoya girer, CI onu sınar.
Kapsam dışı: app/** (/app kabuk süzgeci PR #203 · §EH3) · zaten kimliksiz sayfalar (dokunulmaz).

  python3 tools/kur/kamu_suzgec.py --kuru      ne değişecek (yazma 0)
  python3 tools/kur/kamu_suzgec.py --uygula    _yayin/ + .vercelignore bloğu + vercel.json yeniden yazımları
  python3 tools/kur/kamu_suzgec.py --sina      _yayin güncel mi + yayın kümesinde kimlik · başlık · alıntı 0 + kırmızı örnekler
"""
import html
import json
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


# HTML dışı yayın dosyaları (KİKS #85 hükmü bekleniyor; sızıntısı ölçülen önce): /app kart verisi, magician-app.js fetch ile okur
EK_DOSYA = ("assets/app-hizmet.json",)
EK_UZANTI = ".kamu"   # kopya: depo tarayıcıları *.json gezer; Vercel'de içerik türü başlıkla verilir (vercel.json headers)


def kopya_yolu(rel):
    if rel in EK_DOSYA:
        return rel + EK_UZANTI
    return rel[:-len(".html")] + UZANTI if rel.endswith(".html") else rel + UZANTI


_YEDI = {}


def yedili(kimlikler):
    """Ham dosyaların (ders haritası · Masters) 7 kelimelik dizilerinin özet kümesi; alt dize aramasından binlerce kat hızlı."""
    a = tuple(kimlikler)
    if a not in _YEDI:
        w = KH._ham_metin(list(a)).split()
        _YEDI[a] = {hash(" ".join(w[i:i + 7])) for i in range(len(w) - 6)}
    return _YEDI[a]


def json_suz(metin, etk):
    """app-hizmet.json: kaynak[] → kimlik takma ad · ad "Kaynak İzi" · alıntı yerine kaydın etiketi · satır no çıkar; iz listeleri
    (iz_kodlari · yetenek.iz) takma ad; bütün dizgelerde görünür kimlik takma ad, ders başlığı ████, İngilizce «alıntı» ████."""
    d = json.loads(metin)
    kimlikler = sorted(set(KH.harita()) & set(re.findall(r"[A-Za-z0-9]{8}|[0-9A-Z]{26}", metin)))
    yedi = yedili(kimlikler)
    def ham_mi(t):                                     # §EL4: dizgede ham dosyada birebir 7 kelimelik dizi → dizge kaynağın kendi metni
        w = KH._katla(t).split()
        return any(hash(" ".join(w[i:i + 7])) in yedi for i in range(len(w) - 6))
    def dizge(t):
        if ham_mi(t):
            return MASKE
        t2 = re.sub(KK.KIMLIK.pattern, lambda m: KK.takma(m.group(0)), t)
        return _alinti_maske(baslik_re().sub(MASKE, t2))
    def gez(x, anahtar=None):
        if isinstance(x, dict):
            if set(x) >= {"kimlik", "alinti"}:                      # kaynak satırı
                t = KK.takma(str(x["kimlik"]))
                return {"kimlik": t, "ad": "Kaynak İzi", "alinti": etk.get(t, KH.ETIKET_VAR)}
            return {k: gez(v, k) for k, v in x.items()}
        if isinstance(x, list):
            if anahtar in ("iz_kodlari", "iz") and all(isinstance(v, str) for v in x):
                return [KK.takma(v) for v in x]
            return [gez(v, anahtar) for v in x]
        return dizge(x) if isinstance(x, str) else x
    y = gez(d)
    y.setdefault("_meta", {})["kamu_kaynak"] = __import__("hashlib").sha256(metin.encode("utf-8")).hexdigest()
    return json.dumps(y, ensure_ascii=False, separators=(",", ":"))
KAPSAM_DISI = KH.YAYIN_DISI + (YAYIN, "app/")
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
        _BASLIK = re.compile("|".join(re.escape(x) for x in b))
    return _BASLIK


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


def suz(h, etk):
    """Tek süzgeç. Döner: süzülmüş sayfa (değişiklik yoksa aynısı)."""
    b63 = set()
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
    h, _ = KH.soz_yaz(h, etk)
    fn = lambda t: _alinti_maske(baslik_re().sub(MASKE, t))
    h = _metin_degistir(h, fn)
    # dil düğmesi ve yardımcı metin (data-tr · data-en · title · aria-label · alt) da görünür olur: aynı süzgeç (öznitelik kaçışlı metin)
    h = OZ_ATTR.sub(lambda m: m.group(1) + html.escape(fn(html.unescape(m.group(2))), quote=True).replace("&#x27;", "'") + m.group(3)
                    if (baslik_re().search(html.unescape(m.group(2))) or ALINTI_EN.search(html.unescape(m.group(2)))) else m.group(0), h)
    return h


OZET = re.compile(r'<meta name="recla-kaynak" content="[0-9a-f]{64}">')


def ozet_koy(y, ham):
    """Kopyaya kaynağının sha256 özeti (CI tuzsuz da bayatlığı yakalar: kaynak değişip süzgeç koşmazsa özet tutmaz)."""
    import hashlib
    m = '<meta name="recla-kaynak" content="%s">' % hashlib.sha256(ham.encode("utf-8")).hexdigest()
    y = OZET.sub("", y)
    return y.replace("<head>", "<head>" + m, 1) if "<head>" in y else m + y


def url(rel):
    if rel in EK_DOSYA:
        return "/" + rel
    if rel == "index.html":
        return "/"
    if rel.endswith("/index.html"):
        return "/" + rel[:-len("/index.html")]
    return "/" + rel[:-len(".html")] if rel.endswith(".html") else "/" + rel


def plan(depo=DEPO):
    """Döner: {rel: süzülmüş} (yalnız süzgeçten değişerek çıkanlar)."""
    etk = etiketler(depo)
    out = {f: json_suz((depo / f).read_text(encoding="utf-8"), etk) for f in EK_DOSYA if (depo / f).is_file()}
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
    ek_bas = ['    { "source": "%s", "headers": [{ "key": "Content-Type", "value": "application/json; charset=utf-8" }, { "key": "X-Recla", "value": "kamu-suzgec" }] },'
              % url(r) for r in sorted(rels) if r in EK_DOSYA]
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
    return p, degisen, bayat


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


def dizgeler(f, h):
    """Görünür dizgeler: HTML'de sayfa metni + betik sözlükleri (RC_KIMLIK · RC_SOZ, boşluk-esnek); JSON kopyada bütün dizge değerleri."""
    if f.endswith(EK_UZANTI):
        out = []
        def gez(x):
            if isinstance(x, dict):
                for v in x.values():
                    gez(v)
            elif isinstance(x, list):
                for v in x:
                    gez(v)
            elif isinstance(x, str):
                out.append(x)
        gez(json.loads(h))
        return out
    return KH.gorunur(h)


def denetle(depo=DEPO):
    """Yayın kümesinde kimlik (görünür + çip + sözlük + çapa) · ders başlığı · ham dosyada birebir alıntı. Döner: [sorun, …]."""
    sorun = []
    tum = yayin_kumesi(depo)
    kimlikler = sorted(set(KH.harita()) & {x for _, h in tum for x in re.findall(r"[A-Za-z0-9]{8}|[0-9A-Z]{26}", h)})
    for f, h in tum:
        n = (len(KK.KIMLIK.findall(h)) if f.endswith(EK_UZANTI) else
             len(KK.iz(h)) + len(KK.cip_kimlik(h)) + len(KK.sozluk_kimlik(h)) + len(KK.CAPA_HAM.findall(h)))
        if n:
            sorun.append("%s: kimlik %d" % (f, n))
        b = baslik_re().findall(" ".join(dizgeler(f, h)))
        if b:
            sorun.append("%s: ders başlığı %d (%s)" % (f, len(b), b[0][:30]))
    yedi = yedili(kimlikler)
    for f, h in tum:
        for t in dizgeler(f, h):
            for run in re.findall(r"(?:[A-Za-z][A-Za-z'’]*[\s,.;:!?—–-]+){6,}[A-Za-z][A-Za-z'’]*", t):
                w = KH._katla(run).split()
                if any(hash(" ".join(w[i:i + 7])) in yedi for i in range(len(w) - 6)):
                    sorun.append("%s: alıntı «%s»" % (f, " ".join(w[:7])))
                    break
    return sorun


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
    etk = etiketler(depo)
    for ad, h, beklenen in (("çip", '<p>x <code class="k">XWobK9US</code></p>', "XWobK9US"),
                            ("B63", '<p><code class="k" id="k-Bodmxk4H-1">Bodmxk4H · Pricing</code></p>', "Pricing"),
                            ("başlık", "<p>Proof Stack or Proof Proxy dersinde</p>", "Proof Stack or Proof Proxy"),
                            ("sözlük", '<script>window.RC_SOZ = {"kzaaaaaaaa": "Proof is best. Proxies are acceptable. Lying is never allowed."};</script>', "Proof is best"),
                            ("CS adı", '<p><code class="k" id="k-CS-Triage-2-1">CS Triage §2</code></p>', "CS Triage")):
        if beklenen in suz(h, etk):
            hata.append("kırmızı süzülmedi: " + ad)
    return hata


if __name__ == "__main__":
    if "--sina" in sys.argv:
        h = sina()
        print("kamu_suzgec --sina:", "GEÇTİ" if not h else "KALDI", *h[:20], sep="\n  ", file=sys.stderr)
        sys.exit(1 if h else 0)
    if "--uygula" in sys.argv or "--kuru" in sys.argv:
        p, d, b = kos("--uygula" in sys.argv)
        print("kamu_suzgec: süzülen %d sayfa · değişen %d · bayat %d" % (len(p), len(d), len(b)))
        sys.exit(0)
    print(__doc__)
