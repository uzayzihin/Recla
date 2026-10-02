# -*- coding: utf-8 -*-
"""Canlı hareket: /robots'taki "Canlı hareket" bölümü (kur_r.py içe aktarır) + /robots/hareket tam liste sayfası.

  python3 tools/kur/kur_hareket.py          robots/hareket/index.html basar (RECLA_HEDEF, varsayılan depo kökü)
  python3 tools/kur/kur_hareket.py --sina   kırmızı (anlık dosyaya iz enjekte → basım DURUR) + yeşil
  python3 tools/kur/kur_hareket.py --ic-terim-yerinde   canlı betiğe iç terim süzgeci (icTerim) basılı iki sayfaya yerinde

VERİ: iki katman, aynı biçim (0078 robot_hareket_oku() cevabı):
  basılı  tools/kur/hareket-son.json · `python3 tools/kur/hareket.py --anlik tools/kur/hareket-son.json` yazar.
          Sayfa bu dosyadan basılır; JS çalışmasa da, canlı akış hiç bağlanmasa da sayfa son ölçülen hâli gösterir.
  canlı   /robots/hareket.json (özet, 30 satır) · /robots/hareket-tam.json (500 satır): Vercel rewrite → Supabase
          PostgREST GET (anon, STABLE RPC). AYNI KÖKEN: CSP connect-src 'self' değişmez.
Kip (JS, `window.RC_HAREKET.durum`): cevap geçerliyse son_yazim ≤ 60 dk → "canlı · son güncelleme N dk önce";
  > 60 dk → "akış durdu · son güncelleme N sa önce" (liste o anki hâliyle kalır, gizlenmez); cevap yoksa/bozuksa basılı
  son durum ve basım anı yazılı kalır. Uydurma yok: sayfa yalnız ölçülen hareketi basar.
Sonsuz animasyon yok (nabız noktası durağan); dakika yazısı 60 sn'de bir yeniden hesaplanır, sekme gizliyken istek yok.

ONARIM (24 Eyl 20:5x, PR #60): D1 başlık "Recla 7/24 çalışıyor · son 24 saatte N hareket" (kullanıcı 20:3x) N yalnız GERÇEK
  iş; sınama ve sonradan değiştirilen akış sürümündeki çalışma ayrı sayaçta ve listede soluk satır. D4 satırdaki bağlantı
  "kayıt" değil "günlük · son satırı <saat>": günlük sayfaları basıldıkları anda donar, bağlantı bunu söyler (saat,
  günlüğün kendi en yeni <time> öğesinden okunur). D5 cevap geçerli ama hareket listesi boşsa "canlı" denmez.
ÖZ-DENETİM 1. TUR (25 Eyl 01:0x, PR #60): E1 başlığın altına ölçülmüş ayrım satırı (ayrim_html: hareket öbek öbek gelir,
  sistem açıklığı ayrı ölçülür, ölçüm kurulana dek yüzde yok). E2 /robots/hareket meta açıklaması ≤160, güven cümlesi başta
  (DESC_UST · TITLE_UST kapısı; --sina kırmızı örneği).
H1 (25 Eyl, fiş HAREKET-KAYNAKLARI.md:137): /robots/hareket konuşma satırını da gösterir (okuma yolu robot_hareket_konusmali_oku,
  0082): "Recla · şef · konuşmada karar: <özet>". Özet toplayıcının gizlilik süzgecinden geçmiş tek cümledir; Türkçedir,
  İngilizce görünümde de Türkçe kalır (lang="tr"), uydurma çeviri yok. Konuşma kaydı "hareket" sayısına girmez, ayrı sayılır.
  /robots bölümü (robot_hareket_oku) konuşma satırı göstermez; basılı durumda da ayıklanır.

Kaynak izi (ham Masters, grep -F): XJUqWH34 "And you've got process proof, which is your delivery framework," ·
SJ9l98kf "That is not a pitch. That is a paper trail." · a0GjG6td "Log everything - every action auditable" ·
IcFneFCE "What we did → What we learned → Next" · zuZSOozp "AI does not reward intelligence, it rewards presence."

HER ŞEY HAREKET (27 Eyl, kullanıcı 16:09 "uretilen hareket ayri · yapian hareket ayri · denenen hareket ayri · okunan ayri";
  29-HAREKET-ANAYASASI.md §2 H1/H3/H5/H6 + H4): iki sayfada da dört sınıf sayacı (+ reddedilen). KAYNAK YALNIZ CANLI ANON OKUYUCU
  (0088 robot_hareket_oku → sinif): basımda /robots/hareket-tam.json okunur (sinif_oku), tarayıcıda sayfanın kendi kaynağı. Okunamazsa
  sayı yerine "ölçülemedi ████" (XJUqWH34:15); elle sayı yok. Biçim bozuksa (metin sayı, H1-H26 dışı anahtar) basım DURUR.
"""
import datetime as dt, html, json, os, pathlib, re, sys

KUR = pathlib.Path(__file__).resolve().parent
sys.path.insert(0, str(KUR))
import hareket as H

ANLIK = pathlib.Path(os.environ.get("RECLA_HAREKET_ANLIK", str(KUR / "hareket-son.json")))
KAYNAK_OZET = "/robots/hareket.json"
KAYNAK_TAM = "/robots/hareket-tam.json"
DURDU_DK = 60
OZET_GORUNUR = 10
DESC_UST, TITLE_UST = 160, 60   # E2: arama sonucu ve bağlantı önizlemesi 160'ta keser (12-MAGICIAN §3 M13)

ROBOT_AD = {
    "organizasyon": ("denetçi", "auditor"), "site": ("Recla · site", "Recla · site"),
    "satis": ("satış robotu", "sales robot"), "kurulum": ("kurulum robotu", "setup robot"),
    "musteri-bulma": ("müşteri bulma robotu", "customer-finding robot"), "birlestirme": ("birleştirme robotu", "merge robot"),
    "yayin": ("yayın bekçisi", "release watcher"), "akis": ("otomasyon akışı", "automation flow"),
    "insan": ("insan onayı", "human approval"), "sef": ("Recla · lider robot", "Recla · lead robot"),
}
SONUC_AD = {   # anahtar → (TR, EN, sınıf)
    "gecti": ("geçti", "passed", "s-iyi"), "basarili": ("başarılı", "succeeded", "s-iyi"),
    "kaldi": ("kaldı", "failed", "s-kotu"), "sapti": ("saptı", "drifted", "s-kotu"), "hata": ("hata", "error", "s-kotu"),
    "eksik": ("eksik", "incomplete", "s-orta"), "yarim": ("yarım kaldı", "unfinished", "s-orta"),
    "bekliyor": ("bekliyor", "pending", "s-notr"), "kaydedildi": ("kaydedildi", "recorded", "s-notr"),
}
TUR_AD = {"denetim": ("denetim", "audit"), "ozdenetim": ("öz-denetim", "self-audit"), "kosu": ("robot görevi", "robot task"),
          "birlesme": ("birleşme", "merge"), "yayin": ("yayın kontrolü", "release check"),
          "akis_calismasi": ("akış çalışması", "flow run"), "kayit": ("iş kaydı", "work record"),
          "sinama": ("sınama ya da eski sürüm çalışması", "test or old-version run"),
          "konusma": ("konuşma kaydı", "conversation record"), "ajan": ("ajan koşusu", "agent run")}
# 0083: ajan koşusunun durumu (yalnız ajan bölümünde; /robots'un SONUC_AD'ı ve betiği değişmez)
AJAN_SONUC_AD = {"bitti": ("bitti", "finished", "s-iyi"), "durduruldu": ("durduruldu", "stopped", "s-orta"),
                 "hata": ("hata", "error", "s-kotu"), "yarim": ("yarım kaldı", "unfinished", "s-orta")}
assert set(AJAN_SONUC_AD) == set(H.AJAN_SONUC)
GECMEYEN = ("kaldi", "sapti", "hata", "eksik", "yarim")
assert set(ROBOT_AD) == set(H.ROBOT) and set(SONUC_AD) == set(H.SONUC) and set(TUR_AD) == set(H.TUR)
AY = ("", "Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran", "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık")
AY_EN = ("", "January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December")


class HareketSayfaDurdu(SystemExit):
    """Anlık dosya yok, bozuk ya da beyaz liste dışı iz taşıyor. Sayfa BASILMAZ."""


def anlik_oku(yol=None):
    yol = pathlib.Path(yol or ANLIK)
    if not yol.is_file():
        raise HareketSayfaDurdu("anlık dosya yok: %s (önce: python3 tools/kur/hareket.py --anlik %s). BASILMADI" % (yol.name, yol.name))
    metin = yol.read_text(encoding="utf-8")
    v = json.loads(metin)
    if v.get("surum") != 1 or not isinstance(v.get("son"), list) or not isinstance(v.get("sayac"), dict):
        raise HareketSayfaDurdu("anlık dosyanın biçimi tanınmadı. BASILMADI")
    # İki biçim: 0078 dönemi (ozet alanı yok) ve 0082 (ozet alanı her satırda; yalnız konuşma satırında dolu). Karışık dosya DURUR.
    alan1 = set(H.ALANLAR_V1) - {"id"} | {"tr", "en"}
    alan2 = alan1 | {"ozet"}
    bicim = {frozenset(r) for r in v["son"]}
    if bicim and not (bicim == {frozenset(alan1)} or bicim == {frozenset(alan2)}):
        raise HareketSayfaDurdu("anlık satırda beyaz liste dışı alan. BASILMADI")
    for r in v["son"]:
        # sahip anlık dosyaya yazılmaz (genel liste); yapı kapısı için Recla verilir: konuşma satırının sahibi zaten Recla.
        # 0083: ajan alanları anlık listede yok (ajan koşuları ayrı bölümde, canlı): yapı kapısı için boş verilir.
        sahte = dict({k: r[k] for k in H.ALANLAR_V1 if k != "id"}, id="0" * 40, sahip="recla", ozet=r.get("ozet"),
                     tus=None, arac=None, jeton=None, ust=None, adimlar=None)
        try:
            H.yapi_kapisi([sahte])
        except H.HareketDurdu as e:
            raise HareketSayfaDurdu("anlık satır yapı kapısında durdu (%s). BASILMADI" % e)
        if (r["tr"], r["en"]) != H.ETIKET[r["etiket"]]:
            raise HareketSayfaDurdu("anlık satırın metni sözlükle aynı değil (serbest metin?). BASILMADI")
    try:
        H.metin_kapisi(metin, set())
    except H.HareketDurdu as e:
        raise HareketSayfaDurdu("anlık dosya metin kapısında durdu (%s). BASILMADI" % e)
    return v


def _an(iso):
    return dt.datetime.fromisoformat(iso).astimezone(H.TR_SAAT)

def _gun(iso):
    a = _an(iso)
    return ("%d %s %d" % (a.day, AY[a.month], a.year), "%d %s %d" % (a.day, AY_EN[a.month], a.year))

def _gun_kisa(iso):
    a = _an(iso)
    return ("%d %s" % (a.day, AY[a.month][:3]), "%s %d" % (AY_EN[a.month][:3], a.day))

def _basim(v):
    a = _an(v["simdi"])
    return ("%d %s %s" % (a.day, AY[a.month], a.strftime("%H:%M")), "%s %d, %s" % (AY_EN[a.month], a.day, a.strftime("%H:%M")))


def gunluk_son(depo=None):
    """D4: her günlük sayfasının EN YENİ satırı (sayfanın kendi <time datetime> öğelerinden). Günlükler basıldıkları anda
    donar; satırdaki bağlantı "kayıt" değil, günlüğün nereye kadar yazıldığını söyleyen ad taşır. Saat yoksa None."""
    depo = pathlib.Path(depo or KUR.parent.parent)
    son = {}
    for yol in H.KANIT:
        m = re.match(r"^/robots/([a-z-]+)/log$", yol)
        if not m:
            continue
        f = depo / "robots" / m.group(1) / "log" / "index.html"
        zamanlar = re.findall(r'<time datetime="(\d{4}-\d\d-\d\dT\d\d:\d\d)', f.read_text(encoding="utf-8")) if f.is_file() else []
        son[yol] = max(zamanlar) if zamanlar else None
    return son


GUNLUK_SON = gunluk_son()


def kanit_adi(yol):
    """Bağlantının adı (TR, EN). Günlük: "günlük · son satırı 24 Eyl 07:04" (saatsiz günlükte "tarihsiz")."""
    if yol in GUNLUK_SON:
        z = GUNLUK_SON[yol]
        if not z:
            return ("günlük · tarihsiz", "log · undated")
        a = dt.datetime.fromisoformat(z)
        return ("günlük · son satırı %d %s %s" % (a.day, AY[a.month][:3], a.strftime("%H:%M")),
                "log · last entry %s %d, %s" % (AY_EN[a.month][:3], a.day, a.strftime("%H:%M")))
    return ("sayfa", "page")


def _s(m, tr, en):
    """Aynı (TR, EN) için aynı i18n anahtarı: yüzlerce satırın sözlüğü şişmesin (TOGGLE aynı anahtarı her öğeye yazar)."""
    onbellek = m.__dict__.setdefault("_hk", {})
    if (tr, en) not in onbellek:
        onbellek[(tr, en)] = m.s(tr, en)
    return onbellek[(tr, en)]


def is_metni(r):
    tr, en = H.ETIKET[r["etiket"]]
    if r["pr"]:
        tr += " · değişiklik %d" % r["pr"]
        en += " · change %d" % r["pr"]
    return tr, en


# S9-2 · K59b (kullanıcı 29 Eyl 02:43 "Müşteri sayfasından çıksın"): canlı satırın metnindeki iç dil (ordu · komutan · army ·
# commander · şef) sayfada gösterilirken maskelenir; canlı kaynağa yazılmaz. Sözcük başı + sözcük sonu (Türkçe harf duyarlı):
# "-yordu" eki ve "şeffaf" eşleşmez. Eşleme sonrası kök kalırsa (bilinmeyen ek) özet hiç gösterilmez. Tek kaynak: JS'e de bu basılır.
IC_SOZ = [("komutan ve asistan robotlardan oluşan bir ordu", "lider ve asistan robotlardan oluşan bir ekip"),
          ("ordusunun", "ekibinin"), ("orduları", "ekipleri"), ("ordular", "ekipler"), ("ordusu", "ekibi"), ("orduyu", "ekibi"), ("orduya", "ekibe"), ("ordunun", "ekibin"), ("orduda", "ekipte"),
          ("ordudan", "ekipten"), ("ordu", "ekip"), ("komutanlar", "liderler"), ("komutanı", "lideri"), ("komutan", "lider"),
          ("armies", "teams"), ("army", "team"), ("commanders", "leads"), ("commander", "lead"),
          ("şefi", "lider robotu"), ("şefin", "lider robotun"), ("şef", "lider robot")]
# F5 (2 Eki): canlı satırda "müşteri" de maskelenir; biçimler kur_kelime.ORTAK_EK'ten (tek kaynak; canlı kayıtlar Recla'nın ödeyen tarafını anlatır).
import kur_kelime as _KW  # noqa: E402
IC_SOZ = ([("müşterilerinki", _KW.KELIME["ortak"].replace("ortağı", "ortaklarınınki"))]
          + sorted((("müşteri" + e, y) for e, y in _KW.ORTAK_EK.items()), key=lambda x: -len(x[0])) + IC_SOZ)
IC_KOK = r"(?:ordu|komutan|arm(?:y|ies)|commander|şef(?!f)|müşter)"
_HARF = "a-zçğıöşüâîûA-ZÇĞİÖŞÜÂÎÛ"


def ic_maske(s):
    """Görünen metinde iç dili ortak dile çevirir; çevrilemeyen kalırsa None (özet gösterilmez)."""
    if not s:
        return s
    for a, b in IC_SOZ:
        s = re.sub(r"(?<![%s])%s(?![%s])" % (_HARF, re.escape(a), _HARF),
                   lambda m, b=b: (("İ" if b[0] == "i" else b[0].upper()) + b[1:]) if m.group(0)[0].isupper() else b, s, flags=re.I)
    return None if re.search(r"(?<![%s])%s" % (_HARF, IC_KOK), s, re.I) else s


# B52b: canlı satırın görünen metninde yapım düzeninin iç terimi (fiş · başsız · eylem defteri) ve "prototip" yok. Tarayıcı aynı
#   dönüşümü yapar: tablolar ve desenler kur_kelime'den basılır (ic_terim · prototip_cevir; tek kaynak), sözcük karşılıkları Python
#   işlevinin kendi çıktısıdır. Geriye bakış "(^|[^…])" ön yakalamasına çevrilir (eski tarayıcıda da derlenir); Python'un \w'si \p{L}\p{N}_.
#   Dizgelerde Türkçe harf ve ünlüler \u kaçışlı (hiçbir sözcük düz yazılmaz): sayfa katmanı (kur_kelime --bas) betikteki sözlüğe dokunmaz. Ham veri değişmez, yalnız gösterilen metin.
def _js_desen(rx):
    m = re.match(r"\(\?<!\[(.*?)\]\)", rx.pattern)
    assert m, ("baştaki geriye bakış bekleniyordu", rx.pattern)
    w = lambda x: x.replace("\\w", "\\p{L}\\p{N}_")
    assert "(?<" not in rx.pattern[m.end():], rx.pattern
    return "(^|[^" + w(m.group(1)) + "])" + w(rx.pattern[m.end():])


def _js_kac(o):
    return re.sub(r"\\u[0-9a-fA-F]{4}|\\.|[aeiouAEIOU]", lambda m: m.group(0) if m.group(0)[0] == "\\" else "\\u%04x" % ord(m.group(0)),
                  json.dumps(o, ensure_ascii=True))


def ic_terim_tablo():
    sayi = _KW.ic_terim("7 fiş")
    t = {"kalip": [list(p) for p in _KW.IC_TERIM], "sayi": _js_desen(_KW.IC_TERIM_SAYI), "sayiY": sayi[1:],
         "no": _js_desen(_KW.IC_TERIM_NO), "fis": _js_desen(_KW.IC_TERIM_FIS),
         "fisSoz": {e: _KW.ic_terim("fiş" + e) for e in _KW._FIS_EK},
         "bas": _js_desen(_KW.IC_TERIM_BASSIZ), "basSoz": _KW.ic_terim("başsız"),
         "pkalip": [list(p) for p in _KW.PROTOTIP_KALIP], "proto": _js_desen(_KW.PROTOTIP),
         "protoSoz": {e: _KW.prototip_cevir("prototip" + e) for e in _KW._PROTO_EK}}
    assert sayi.startswith("7 ") and t["basSoz"] and not any(_KW.IC_TERIM_GOVDE.search(y) or _KW.PROTOTIP.search(y)
                                                            for y in list(t["fisSoz"].values()) + list(t["protoSoz"].values()) + [t["basSoz"]])
    return t


IC_TERIM_JS = ('  var IC_TR=__IC_TR__; function icTerim(s){ if(typeof s!=="string"||!s) return s; var T=IC_TR, R; '
               'try{ R=[new RegExp(T.sayi,"gu"),new RegExp(T.no,"gu"),new RegExp(T.fis,"gu"),new RegExp(T.bas,"gu"),new RegExp(T.proto,"gu")]; }catch(e){ return s; } '
               'var has=function(o,k){ return Object.prototype.hasOwnProperty.call(o,k); }, ust=function(y){ return y.replace(/i/g,"\\u0130").toUpperCase(); }, '
               'bas1=function(y){ return y.charAt(0).toUpperCase()+y.slice(1); }; '
               'T.kalip.forEach(function(p){ s=s.split(p[0]).join(p[1]); }); '
               's=s.replace(R[0],function(m,on,n){ return on+n+T.sayiY; }).replace(R[1],function(m,on,k){ return on+k; }); '
               's=s.replace(R[2],function(m,on,k,ek){ var u=k===k.toUpperCase(), e=u?ek.replace(/\\u0130/g,"i").replace(/I/g,"\\u0131").toLowerCase():ek; '
               'if(!has(T.fisSoz,e)) return m; var y=T.fisSoz[e]; return on+(u?ust(y):(k.charAt(0)!==k.charAt(0).toLowerCase()?bas1(y):y)); }); '
               's=s.replace(R[3],function(m,on,b){ return on+(b!==b.toLowerCase()?bas1(T.basSoz):T.basSoz); }); '
               'T.pkalip.forEach(function(p){ s=s.split(p[0]).join(p[1]); }); '
               'return s.replace(R[4],function(m,on,k,ek){ if(!has(T.protoSoz,ek)) return m; var y=T.protoSoz[ek]; '
               'return on+(k===k.toUpperCase()?ust(y):(k.charAt(0)!==k.charAt(0).toLowerCase()?bas1(y):y)); }); }\n')
# Çağrı noktaları: betiğin gösterdiği canlı metin (satır metni · konuşma özeti · ajan özeti · log adımı) icTerim'den geçer.
IC_TERIM_CAGRI = (('icMaske(l==="en"?r.en:r.tr)', 'icTerim(icMaske(l==="en"?r.en:r.tr))'),
                  ("var ozm=icMaske(r.ozet);", "var ozm=icTerim(icMaske(r.ozet));"),
                  ('el("li","ha-adim",k.ozet)', 'el("li","ha-adim",icTerim(k.ozet))'),
                  ('(a[2]?" · "+a[2]:"")', '(a[2]?" · "+icTerim(a[2]):"")'))
IC_TERIM_CAPA = ("return IC_KOK.test(s)?null:s; }\n", 'var K=document.querySelector("[data-ha]"); if(!K) return;\n')


def ic_terim_kat(doc):
    """(yeni metin, eklenen tanım sayısı). Betiğe icTerim tanımını çapadan sonra ekler (varsa yeniler), çağrı noktalarını sarar.
    Yinelenince aynı sonucu verir."""
    doc = re.sub(r"(?m)^  var IC_TR=.*\n", "", doc)
    for e, y in IC_TERIM_CAGRI:
        doc = doc.replace(y, e).replace(e, y)
    sn = IC_TERIM_JS.replace("__IC_TR__", _js_kac(ic_terim_tablo()))
    n = 0
    for c in IC_TERIM_CAPA:
        n += doc.count(c)
        doc = doc.replace(c, c + sn)
    return doc, n


def ozet_html(r):
    """H1: konuşma satırının özeti. Türkçe tek cümle; İngilizce görünümde de aynen kalır (lang="tr"), sözlüğe girmez."""
    o = ic_maske(r.get("ozet"))
    return (': <span lang="tr">%s</span>' % html.escape(o, quote=False)) if o else ""


def satir_html(m, r, gun=True):
    rtr, ren = ROBOT_AD[r["robot"]]
    str_, sen, sinif = SONUC_AD[r["sonuc"]]
    itr, ien = is_metni(r)
    zaman = _an(r["zaman"]).strftime("%H:%M")
    g = ('<span class="hk-gun">' + _s(m, *_gun_kisa(r["zaman"])) + "</span>") if gun else ""
    kanit = (' <a class="hk-kanit" href="%s">%s</a>' % (r["kanit_yolu"], _s(m, *kanit_adi(r["kanit_yolu"])))) if r["kanit_yolu"] else ""
    li = "hk-s hk-sinama" if r["tur"] == H.SINAMA_TUR else "hk-s"
    return ('<li class="%s"><time datetime="%s">%s%s</time><span class="hk-is"><span class="hk-r">%s</span> %s%s%s</span>'
            '<span class="hk-sonuc %s">%s</span></li>' % (li, r["zaman"], g, zaman, _s(m, rtr, ren), _s(m, itr, ien), ozet_html(r),
                                                         kanit, sinif, _s(m, str_, sen)))


def durum_html(m, v, k):
    btr, ben = _basim(v)
    return ('<p class="hk-durum" data-hk-durum><span class="hk-nokta" data-hk-nokta aria-hidden="true"></span>'
            '<span data-hk-durum-metin>' + m.s(
                "Basılı son durum: %s. Canlı akış bağlandığında bu satır son güncellemenin kaç dakika önce olduğunu yazar." % btr,
                "Printed snapshot: %s. Once the live feed is connected, this line shows how many minutes ago it last updated." % ben)
            + "</span> " + k("zuZSOozp") + "</p>")


def sayaclar(v):
    """D1: s24 · g7 · gecmeyen7 · birlesme7 yalnız GERÇEK iş (0078 okuyucu ve hareket.ozet böyle sayar); sınama ayrı."""
    sy = v["sayac"]
    return {"s24": sy["s24"], "g7": sy["g7"], "gecmeyen7": sum(sy["sonuc"].get(x, 0) for x in GECMEYEN),
            "birlesme7": sy["tur"].get("birlesme", 0), "sinama24": sy.get("sinama24", 0), "sinama7": sy.get("sinama7", 0)}


SAYAC_AD = (("s24", "son 24 saatte hareket", "actions in the last 24 hours"),
            ("g7", "son 7 günde hareket", "actions in the last 7 days"),
            ("gecmeyen7", "7 günde geçmeyen ya da hata veren", "did not pass or failed in 7 days"),
            ("birlesme7", "7 günde birleşen değişiklik", "changes merged in 7 days"),
            ("sinama7", "7 günde sınama ya da eski sürüm çalışması (sayılara girmez)", "test or old-version runs in 7 days (not in the counts)"))


# ——— her şey hareket · sınıf sayaçları (0088) ————————————————————————————————————————————————————————————————————————————
# Tanımlar 29-HAREKET-ANAYASASI.md §2'den (H1 okunan · H3 denenen · H5 yapılan · H6 üretilen · H4 reddedilen ya da başarısız).
# Alt döküm (sinif.alt · sinif.kaynak) basılmaz: H3'ün alt dökümü araç adıdır (0088: anon'a çıkmaz).
SINIF_URL = os.environ.get("RECLA_HAREKET_SINIF_URL", "https://recla.app" + KAYNAK_TAM)
SINIF_AD = (("H1", "okunan", "read", "bilgi alan her çağrı", "every call that takes in information"),
            ("H3", "denenen", "tried", "her girişim, sonucu ne olursa olsun", "every attempt, whatever the result"),
            ("H5", "yapılan", "done", "başarılı yazma ya da çalıştırma", "successful writes and runs"),
            ("H6", "üretilen", "produced", "ortaya çıkan eser: dosya, sayfa sürümü, kayıt", "what comes out: a file, a page version, a record"),
            ("H4", "reddedilen ya da başarısız", "refused or failed", "hata, izin reddi, kapı reddi", "errors, denied permissions, closed gates"))
# Toplayıcının kaynakları (hareket.py kaynaklar); yalnız "okunamadi" olanlar sayfada adıyla anılır. Araç adı yok (metin kapısı).
KAYNAK_AD = {"dagitim": ("dağıtım", "deployment"), "depo": ("kod deposu", "code repository"), "git": ("sürüm geçmişi", "version history"),
             "ajan": ("ajan koşuları", "agent runs"), "akis": ("otomasyon akışları", "automation flows"), "oturum": ("oturum dökümleri", "session transcripts"),
             "kayit": ("iş kayıtları", "work records"), "konusma": ("konuşma kaydı", "conversation records"),
             "toplayici": ("toplayıcının kendi günlüğü", "the collector's own log"), "olay": ("olay kaynağı", "event source")}
_SINIF_ANAHTAR = re.compile(r"^H(?:[1-9]|1[0-9]|2[0-6])$")
_GUN_ISO = re.compile(r"^\d{4}-\d\d-\d\d$")
GIZLI = "████"
_SINIF_CANLI = object()          # bolum()/sayfa() varsayılanı: canlı okuyucudan oku (basım başına bir kez)
_SINIF_ONBELLEK = {}


def sinif_kapisi(sn):
    """Okuyucunun sinif nesnesi → yalnız sayılar (toplam · g7 · bugun) + pencere günleri. Anahtar H1-H26 kapalı kümesi, değer
    negatif olmayan tamsayı; değilse basım DURUR (yazılan dosya 0). Eksik anahtar 0'dır: okuyucu sıfırı yazmaz (bugun'de H15 yok)."""
    if not isinstance(sn, dict):
        raise HareketSayfaDurdu("sınıf sayacı nesne değil. BASILMADI")
    o = {}
    for alan in ("toplam", "g7", "bugun"):
        d = sn.get(alan)
        if not isinstance(d, dict):
            raise HareketSayfaDurdu("sınıf sayacında %s yok. BASILMADI" % alan)
        for a, x in d.items():
            if not _SINIF_ANAHTAR.match(str(a)):
                raise HareketSayfaDurdu("sınıf sayacında küme dışı anahtar (%s). BASILMADI" % str(a)[:6])
            if type(x) is not int or x < 0:
                raise HareketSayfaDurdu("sınıf sayacında sayı olmayan değer (%s.%s). BASILMADI" % (alan, a))
        o[alan] = {h: d.get(h, 0) for h, *_ in SINIF_AD}
    for alan in ("ilk_gun", "son_gun"):
        if not _GUN_ISO.match(str(sn.get(alan))):
            raise HareketSayfaDurdu("sınıf sayacında %s biçim dışı. BASILMADI" % alan)
        o[alan] = sn[alan]
    return o


def sinif_oku(url=None):
    """Canlı anon okuyucu (GET, anahtarsız). Dönüş {"sinif": kapıdan geçmiş sayılar ya da None, "okunamayan": [kaynak], "okundu": ISO,
    "neden": okunamadıysa}. Ağ kapalıysa (RECLA_HAREKET_DIS=0, sınamalar) ya da istek düşerse sinif None: sayfa "ölçülemedi" basar."""
    url = url or SINIF_URL
    if url in _SINIF_ONBELLEK:
        return _SINIF_ONBELLEK[url]
    import ssl, urllib.error, urllib.request
    o = {"sinif": None, "okunamayan": [], "okundu": dt.datetime.now(H.TR_SAAT).replace(microsecond=0).isoformat(), "neden": None}
    if os.environ.get("RECLA_HAREKET_DIS", "1").strip() == "0":
        o["neden"] = "ağ kapalı"
    elif not url.startswith("https://"):
        o["neden"] = "adres https değil"
    else:
        try:
            istek = urllib.request.Request(url, headers={"Accept": "application/json"})
            with urllib.request.urlopen(istek, timeout=60, context=ssl.create_default_context()) as f:
                v = json.loads(f.read().decode("utf-8"))
        except (urllib.error.URLError, OSError, ValueError) as e:
            v = None
            o["neden"] = "okuyucu okunamadı (%s)" % type(e).__name__
        if isinstance(v, dict) and "sinif" in v:
            o["sinif"] = sinif_kapisi(v["sinif"])
            ky = v.get("kaynaklar") if isinstance(v.get("kaynaklar"), dict) else {}
            o["okunamayan"] = sorted(a for a, d in ky.items() if isinstance(d, dict) and d.get("durum") == "okunamadi")
        elif v is not None:
            o["neden"] = "okuyucu cevabında sinif yok"
    _SINIF_ONBELLEK[url] = o
    return o


def baslik_html(m, v, k):
    """Kullanıcı kararı (24 Eyl 20:3x, 01-DURUM): "Recla 7/24 çalışıyor". Sayı yalnız GERÇEK iş (D1); sınama yanında ayrı."""
    s = sayaclar(v)
    return ('<p class="hk-baslik">' + m.s("Recla 7/24 çalışıyor", "Recla runs 24/7") + ' · '
            + m.s("son 24 saatte", "in the last 24 hours:") + ' <b data-hk-sayac="s24">%d</b> ' % s["s24"]
            + m.s("hareket", "actions") + "</p>"
            + '<p class="hk-alt">' + m.s("Sınama ve sonradan değiştirilen akış sürümlerindeki çalışmalar bu sayıya girmez, ayrı sayılır: son 24 saatte",
                                         "Test runs and runs on flow versions replaced later are not in this number; they are counted separately: last 24 hours")
            + ' <b data-hk-sayac="sinama24">%d</b>' % s["sinama24"] + m.s(", 7 günde", ", last 7 days")
            + ' <b data-hk-sayac="sinama7">%d</b>.' % s["sinama7"] + " " + k("XJUqWH34") + "</p>"
            + ayrim_html(m))


def konusma_html(m, v, k):
    """H1: konuşma kaydının ayrı sayacı (/robots/hareket). Anlık dosya konuşma kaynağından önce yazıldıysa 0 değil "bu basımda yok"
    yazılır (XJUqWH34:15); canlı cevap konuşma sayacını taşıyınca betik satırı sayıyla yeniden yazar."""
    sy = v["sayac"]
    if isinstance(sy.get("konusma24"), int) and isinstance(sy.get("konusma7"), int):
        tr = "Konuşma kaydı bu sayılara girmez, ayrı sayılır: son 24 saatte %d, 7 günde %d." % (sy["konusma24"], sy["konusma7"])
        en = "Conversation records are not in these numbers; they are counted separately: last 24 hours %d, last 7 days %d." % (
            sy["konusma24"], sy["konusma7"])
    else:
        tr = "Konuşma kaydı bu basımda yok: basılı son durum konuşma kaynağından önce yazıldı; canlı akış bağlanınca burada ayrı sayılır."
        en = ("Conversation records are not in this snapshot: it was written before the conversation source was added; once the "
              "live feed is connected, they are counted here separately.")
    # 5. satır (PR #71 onarım 2): cümlenin kaynak izi span DIŞINDA; canlı cevap yalnız span'ı yeniden yazar, çip kalır.
    return '<p class="hk-alt" data-hk-konusma><span data-hk-konusma-metin>' + m.s(tr, en) + "</span> " + k("XJUqWH34") + "</p>"


def ayrim_html(m):
    """E1 (öz-denetim 1. tur, 24 Eyl 22:0x): "7/24" şirketin sözü; robot hareketi saat saat ölçülünce öbek çıkıyor
    (7 günlük pencerede 71/161 saat, 18-22 Eyl'de dört ~20-23,5 saatlik sessizlik). Sistemlerin (site · otomasyon
    sunucusu · veritabanı) açıklığı bu listeden AYRI ölçülür; ölçüm kurulana dek sayfa yüzde basmaz (uydurma yok).
    Ders XJUqWH34:15 "I don't recommend any of you pretend that something is implemented when it isn't." """
    return ('<p class="hk-alt">' + m.s(
        "7/24 şirketi anlatır, bu listeyi değil: robot hareketleri gün içinde öbekler hâlinde gelir, her saatte iş yoktur. "
        "Sitenin, otomasyon sunucusunun ve veritabanının açık kalma süresi bu listeden ayrı ölçülür; o ölçüm kurulana dek burada açıklık yüzdesi yazmaz.",
        "24/7 describes the company, not this list: robot actions come in clusters over the day, and not every hour has work. "
        "The uptime of the site, the automation server and the database is measured apart from this list; until that measurement is in place, no uptime percentage is printed here.")
        + "</p>")

def sayac_html(m, v, k, robots=True):
    s = sayaclar(v)
    if robots:   # /robots'ta üstte basım anının koşu/hüküm sayıları var: ikisi karışmasın
        not_ = ("Sayılar hareket sayısıdır; yukarıdaki koşu ve hüküm sayılarından ayrı tutulur, çünkü o sayılar sayfanın basıldığı anın dosyalarından sayıldı.",
                "These are counts of actions; they are kept apart from the run and verdict counts above, which were counted from the files at the moment the page was printed.")
    else:
        not_ = ("Sayılar hareket sayısıdır: bir denetçi hükmü, bir robot görevi, bir birleşme, bir yayın kontrolü ya da bir akış çalışması birer harekettir.",
                "These are counts of actions: an audit verdict, a robot task, a merge, a release check or a flow run each count as one action.")
    not_ = (not_[0] + " Sınama ve eski sürüm çalışması dışında.", not_[1] + " Test and old-version runs are left out.")
    return ('<div class="hk-sayac">' + "".join(
        '<div><b data-hk-sayac="%s">%d</b><span>%s</span></div>' % (a, s[a], m.s(tr, en)) for a, tr, en in SAYAC_AD)
        + "</div>" + '<p class="hk-alt">' + m.s(*not_) + " " + k("XJUqWH34") + "</p>")


def _gun_uzun(g):
    a = dt.date.fromisoformat(g)
    return ("%d %s" % (a.day, AY[a.month]), "%d %s" % (a.day, AY_EN[a.month]))


def sinif_html(m, k, o):
    """Her şey hareket: beş kutu (H1 · H3 · H5 · H6 · H4), toplam büyük, altında 7 gün ve son gün. o: sinif_oku() dönüşü.
    Ölçülemediyse sayı yerine ████ ve nedeni; 0 basılmaz. Canlı cevap sinif taşıyınca betik kutuları yeniden yazar."""
    sn = o.get("sinif")
    kutu = ""
    for h, tr, en, atr, aen in SINIF_AD:
        if sn:
            alt = _s(m, "7 günde %d · son gün %d" % (sn["g7"][h], sn["bugun"][h]), "7 days %d · last day %d" % (sn["g7"][h], sn["bugun"][h]))
            sayi = "%d" % sn["toplam"][h]
        else:
            alt, sayi = _s(m, "ölçülemedi", "not measured"), GIZLI
        kutu += ('<div><b data-hk-sinif-sayac="%s">%s</b><span>%s</span><small>%s</small><small data-hk-sinif-alt="%s">%s</small></div>'
                 % (h, sayi, _s(m, tr, en), _s(m, atr, aen), h, alt))
    if sn:
        itr, ien = _gun_uzun(sn["ilk_gun"]); str_, sen = _gun_uzun(sn["son_gun"])
        tr = ("Sınıflar ayrı sayılır ve toplanmaz: bir araç çağrısı hem denenen hem okunan olabilir. Pencere %s – %s, son gün %s. "
              "Sayılar canlı okuyucudan." % (itr, str_, str_))
        en = ("The classes are counted apart and not added up: one tool call can be both tried and read. Window %s – %s, last day %s. "
              "The numbers come from the live reader." % (ien, sen, sen))
        # Okunamayan kaynak eki AYRI span'da: /robots'un özet cevabı kaynak durumu taşımaz; betik pencere cümlesini her cevapta
        # yazar, eki yalnız kaynak durumu gelince (denetçi #97 @4b98229: ek yüzünden pencere günü de basılı kalıyordu).
        oku = [KAYNAK_AD.get(a, ("bir kaynak", "one source")) for a in o.get("okunamayan") or []]
        if len(oku) == 1:
            ek = ("Şu an okunamayan kaynak: %s; bu kaynağın hareketi sayılara girmedi." % oku[0][0],
                  "Source not readable right now: %s; its activity is not in the counts." % oku[0][1])
        elif oku:
            ek = ("Şu an okunamayan kaynaklar: %s; bu kaynakların hareketi sayılara girmedi." % ", ".join(x[0] for x in oku),
                  "Sources not readable right now: %s; their activity is not in the counts." % ", ".join(x[1] for x in oku))
        else:
            ek = None
    else:
        tr = ("Sınıf sayaçları bu basımda ölçülemedi: canlı okuyucu okunamadı. Sayı uydurulmaz; canlı akış bağlanınca burada yazar.")
        en = ("The class counters could not be measured for this snapshot: the live reader could not be read. No number is made up; "
              "once the live feed is connected, they appear here.")
        ek = None
    return ('<div class="hk-sinif" data-hk-sinif><p class="hk-baslik">' + m.s("Her şey hareket: okunan · denenen · yapılan · üretilen",
                                                                          "Everything is activity: read · tried · done · produced")
            + '</p><div class="hk-sayac">' + kutu + "</div>"
            + '<p class="hk-alt"><span data-hk-sinif-metin>' + m.s(tr, en) + "</span> <span data-hk-sinif-kaynak>"
            + (m.s(*ek) if ek else "") + "</span> " + k("a0GjG6td", "XJUqWH34") + "</p></div>")


def bolum(m, v, k, sinif=_SINIF_CANLI):
    """/robots bölümü. m: sayfanın Metin'i · v: anlik_oku() · k: sayfanın çip işlevi. Konuşma satırı bu bölümde yok (canlı okuyucu
    robot_hareket_oku da vermez): basılı ve canlı hâl aynı listeyi söyler."""
    son = [r for r in v["son"] if r.get("kaynak") != "konusma"][:30]
    ust, alt = son[:OZET_GORUNUR], son[OZET_GORUNUR:]
    devam = ('<details class="tik hk-devam"><summary>' + m.s("Son 30 hareketin kalanı", "The rest of the last 30 actions")
             + '<span class="rozet" data-hk-devam-sayi>%d</span></summary><div class="ic"><ol class="hk-liste" data-hk-devam>' % len(alt)
             + "".join(satir_html(m, r) for r in alt) + "</ol></div></details>")
    return ('<section class="bolum hk" id="hareket" data-hk data-hk-kip="ozet" data-hk-kaynak="%s">' % KAYNAK_OZET
            + '<h2 class="gozetim">' + m.s("Canlı hareket", "Live activity") + "</h2>" + baslik_html(m, v, k)
            + '<p class="duz">' + m.s(
                "Robotların ve otomasyon akışlarının yaptığı iş, en yenisi üstte. Liste seçilmez: denetçi hükmü, robot görevi, birleşme, yayın kontrolü ve akış çalışması kaydedildikçe buraya düşer; geçmeyen ve hata veren de.",
                "The work done by the robots and the automation flows, newest first. Nothing is picked: audit verdicts, robot tasks, merges, release checks and flow runs land here as they are recorded, including the ones that did not pass or failed.")
            + " " + k("a0GjG6td", "SJ9l98kf") + "</p>"
            + durum_html(m, v, k) + sayac_html(m, v, k) + sinif_html(m, k, sinif_oku() if sinif is _SINIF_CANLI else sinif)
            + '<ol class="hk-liste" data-hk-liste>' + "".join(satir_html(m, r) for r in ust) + "</ol>" + devam
            + '<p class="aciklama">' + m.s(
                "Her satır sabit bir sözlükten basılır: saat, robot, işin türü, sonuç, varsa değişiklik numarası. Dal adı, dosya yolu, görev metni, müşteri adı ve kullanılan aracın adı basılmaz. Soluk satır sınama ya da sonradan değiştirilen akış sürümündeki çalışmadır, sayılara girmez. Günlükler basıldıkları anda donar: bağlantıdaki saat günlüğün son satırıdır, ondan yeni iş o günlükte henüz yoktur, bu listede vardır.",
                "Every row is printed from a fixed vocabulary: time, robot, kind of work, result and, if any, the change number. Branch names, file paths, task text, client names and the name of the tool used are not printed. A faded row is a test run or a run on a flow version replaced later and is not in the counts. The logs freeze when they are printed: the time on the link is the log's last entry, and newer work is not in that log yet, only in this list.")
            + " " + k("GsM5Mjkk") + ' <a class="hk-tam" href="/robots/hareket">' + m.s("Tam liste, günlere göre", "Full list, by day")
            + "</a></p></section>")


# ——— stil + davranış ————————————————————————————————————————————————————————————————————————————————
CSS = """
.hk-durum{font-size:14px;line-height:1.5;color:var(--soluk);margin-top:12px}
.hk-nokta{width:9px;height:9px;border-radius:50%;background:var(--soluk);display:inline-block;margin-right:7px;vertical-align:0}
.hk-durum.hk-canli .hk-nokta{background:var(--iyi)}
.hk-durum.hk-canli{color:var(--murekkep)}
.hk-durum.hk-durdu .hk-nokta{background:var(--vurgu)}
.hk-durum.hk-durdu{color:var(--vurgu-metin)}
.hk-sayac{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:10px 16px;margin-top:14px}
.hk-sayac b{display:block;font-family:var(--serif);font-size:26px;line-height:1.1;font-variant-numeric:tabular-nums}
.hk-sayac span{display:block;font-size:13.5px;line-height:1.35;color:var(--soluk);margin-top:2px}
.hk-sayac small{display:block;font-size:12px;line-height:1.35;color:var(--soluk);margin-top:2px;font-variant-numeric:tabular-nums}
.hk-sinif{margin-top:18px}
.hk-sinif .hk-baslik{font-size:18px}
.hk-alt{font-size:13px;color:var(--soluk);margin-top:8px;line-height:1.5}
.hk-liste{list-style:none;margin:14px 0 0;padding:4px 16px;background:var(--kart);border-radius:22px;box-shadow:var(--golge);font-size:14.5px;line-height:1.45}
.hk-devam .hk-liste{margin:0;padding:0;background:transparent;box-shadow:none}
.hk-s{display:grid;grid-template-columns:auto minmax(0,1fr) auto;gap:4px 12px;align-items:baseline;padding:10px 0;border-top:1px solid var(--cizgi)}
.hk-s:first-child{border-top:0}
.hk-s time{font-family:var(--mono);font-size:12.5px;color:var(--soluk);font-variant-numeric:tabular-nums;white-space:nowrap;display:grid}
.hk-gun{font-size:11px}
.hk-is{min-width:0;overflow-wrap:anywhere}
.hk-r{font-weight:600}
.hk-kanit{color:var(--soluk);font-size:13px;text-underline-offset:2px;white-space:nowrap}
.hk-sonuc{font-size:11px;font-weight:600;letter-spacing:.06em;text-transform:uppercase;border-radius:6px;padding:2px 6px;white-space:nowrap}
.hk-sonuc.s-iyi{color:var(--iyi);border:1px solid var(--iyi)}
.hk-sonuc.s-kotu{color:var(--vurgu-metin);border:1px solid var(--vurgu-metin)}
.hk-sonuc.s-orta{color:var(--soluk);border:1px dashed var(--soluk)}
.hk-sonuc.s-notr{color:var(--soluk);background:var(--cip)}
.hk-baslik{font-family:var(--serif);font-size:22px;line-height:1.3;margin-top:10px}
.hk-baslik b{font-variant-numeric:tabular-nums}
.hk-alt b{font-variant-numeric:tabular-nums;color:var(--murekkep)}
.hk-sinama{opacity:.62}
.hk-alt + .duz{margin-top:12px}
.hk-tam{font-weight:600;color:var(--murekkep);text-underline-offset:2px;white-space:nowrap}
.hk-gunler{margin-top:22px}
.hk-gunler .hk-liste{margin-top:0}
@media (max-width:420px){.hk-s{grid-template-columns:auto minmax(0,1fr)}.hk-sonuc{grid-column:2;justify-self:start}}
"""

JS = r"""
/* Canlı hareket. Veri aynı kökenden (__KAYNAK__; sunucu tarafında yeniden yazılır, dış köken yok).
   Cevap yoksa ya da biçimi tanınmazsa basılı son durum olduğu gibi kalır. Metin yalnız textContent ile yazılır.
   Ölü CSS ayıklaması betiğin sınıflarını buradan okur: class="hk-s hk-sinama hk-gun hk-is hk-r hk-kanit hk-sonuc s-iyi s-kotu s-orta s-notr hk-canli hk-durdu bolum gozetim hk-liste"
   D1 sınama satırı soluk ve sayılara girmez · D4 bağlantı adı günlüğün son satırı · D5 hareket listesi boşsa "canlı" denmez. */
(function(){
  var K=document.querySelector("[data-hk]"); if(!K) return;
  var TAM=K.getAttribute("data-hk-kip")==="tam", URL=K.getAttribute("data-hk-kaynak");
  var ROBOT=__ROBOT__, SONUC=__SONUC__, KANIT=__KANIT__, GECMEYEN=__GECMEYEN__, DURDU=__DURDU__, GORUNUR=__GORUNUR__;
  var KANIT_AD=__KANIT_AD__, SINAMA=__SINAMA__, KONUSMA=__KONUSMA__;
  /* S9-2 · K59b: canlı satırdaki iç dil gösterilirken maskelenir (kaynağa yazılmaz); sözlük kur_hareket.IC_SOZ'den basılır. */
  var IC_SOZ=__IC_SOZ__, HARF="__HARF__", IC_KOK=new RegExp("(^|[^"+HARF+"])__IC_KOK__","i");
  function icMaske(s){ if(!s) return s;
    IC_SOZ.forEach(function(p){ s=s.replace(new RegExp("(^|[^"+HARF+"])("+p[0]+")(?![" +HARF+"])","gi"),function(m,on,w){ var b=p[1]; return on+(w.charAt(0)!==w.charAt(0).toLocaleLowerCase("tr")?b.charAt(0).toLocaleUpperCase("tr")+b.slice(1):b); }); });
    return IC_KOK.test(s)?null:s; }
  /* Her şey hareket (0088 sinif): yalnız sayı yazılır; anahtar H1-H26, değer negatif olmayan tamsayı, yoksa basılı hâl kalır. */
  var SINIF=__SINIF__, SKAYNAK=__SKAYNAK__;
  var MS={tr:{g7:"7 günde ",son:" · son gün ",m1:"Sınıflar ayrı sayılır ve toplanmaz: bir araç çağrısı hem denenen hem okunan olabilir. Pencere ",m2:", son gün ",m3:". Sayılar canlı okuyucudan.",ok1:"Şu an okunamayan kaynak: ",ok2:"; bu kaynağın hareketi sayılara girmedi.",okn1:"Şu an okunamayan kaynaklar: ",okn2:"; bu kaynakların hareketi sayılara girmedi."},
          en:{g7:"7 days ",son:" · last day ",m1:"The classes are counted apart and not added up: one tool call can be both tried and read. Window ",m2:", last day ",m3:". The numbers come from the live reader.",ok1:"Source not readable right now: ",ok2:"; its activity is not in the counts.",okn1:"Sources not readable right now: ",okn2:"; their activity is not in the counts."}};
  var AY={tr:__AY__,en:__AY_EN__};
  var M={tr:{canli:"Canlı · son güncelleme ",cevrimdisi:"Çevrimdışı · son okuma ",cevrimdisi2:". Liste o anki hâliyle duruyor; bağlantı gelince kendiliğinden güncellenir.",durdu:"Akış durdu · son güncelleme ",durdu2:". Liste o anki hâliyle duruyor; toplayıcı yeniden yazınca kendiliğinden güncellenir.",sayfa:"sayfa",degisiklik:" · değişiklik ",hareket:" hareket",takilan:" geçmedi ya da hata verdi",sinama:" sınama ya da eski sürüm",konusma:" konuşma kaydı",konusma1:"Konuşma kaydı bu sayılara girmez, ayrı sayılır: son 24 saatte ",konusma2:", 7 günde ",okunamadi:"Canlı akış okunamadı; aşağıdaki liste basılı son durumdur. 5 dakikada bir yeniden denenir.",sonh:"son hareket ",sonhOkunamadi:"son hareket okunamadı: canlı liste cevap vermedi",sonhBos:"son hareket yok: canlı listede satır yok",sonhSinama:"son hareket yok: canlı listede yalnız sınama satırı var"},
         en:{canli:"Live · last update ",cevrimdisi:"Offline · last read ",cevrimdisi2:". The list stays as it was; it refreshes on its own when the connection returns.",durdu:"Feed stopped · last update ",durdu2:". The list stays as it was; it refreshes on its own when the collector writes again.",sayfa:"page",degisiklik:" · change ",hareket:" actions",takilan:" did not pass or failed",sinama:" test or old-version runs",konusma:" conversation records",konusma1:"Conversation records are not in these numbers; they are counted separately: last 24 hours ",konusma2:", last 7 days ",okunamadi:"The live feed could not be read; the list below is the printed snapshot. Retried every 5 minutes.",sonh:"last activity ",sonhOkunamadi:"last activity unreadable: the live list did not respond",sonhBos:"no last activity: the live list has no rows",sonhSinama:"no last activity: the live list has only test rows"}};
  var VERI=null, T0=0, HATA=false, BOS=false, ONBELLEK=null;
  function dil(){ return document.documentElement.lang==="en"?"en":"tr"; }
  function once(dk,l){
    if(dk<1) return l==="en"?"just now":"az önce";
    if(dk<60) return l==="en"?dk+" min ago":dk+" dk önce";
    var s=Math.floor(dk/60); if(s<48) return l==="en"?s+" h ago":s+" sa önce";
    var g=Math.floor(s/24); return l==="en"?g+" days ago":g+" gün önce";
  }
  function gecerli(v){
    if(!v||v.surum!==1||!Array.isArray(v.son)||!v.son.length||!v.sayac||!v.son_yazim||!v.simdi) return false;   /* D5: boş liste = cevap yok */
    if(isNaN(Date.parse(v.son_yazim))||isNaN(Date.parse(v.simdi))) return false;
    for(var i=0;i<v.son.length;i++){ var r=v.son[i];
      if(!r||!ROBOT[r.robot]||!SONUC[r.sonuc]||typeof r.tr!=="string"||typeof r.en!=="string"||isNaN(Date.parse(r.zaman))) return false;
      if(r.kanit_yolu!=null&&KANIT.indexOf(r.kanit_yolu)<0) return false;
      if(r.ozet!=null&&(typeof r.ozet!=="string"||r.kaynak!==KONUSMA)) return false; }
    return true;
  }
  function durum(v,gecen){
    if(!gecerli(v)) return {kip:"basili"};
    var dk=Math.max(0,Math.round((Date.parse(v.simdi)-Date.parse(v.son_yazim)+(gecen||0))/60000));
    return {kip:dk<=DURDU?"canli":"durdu",dk:dk};
  }
  var PARCA=null; try{ PARCA=new Intl.DateTimeFormat("en-GB",{timeZone:"Europe/Istanbul",year:"numeric",month:"numeric",day:"numeric",hour:"2-digit",minute:"2-digit",hourCycle:"h23"}); }catch(e){}
  function an(iso){ var d=new Date(iso), o={};
    if(PARCA){ PARCA.formatToParts(d).forEach(function(p){ o[p.type]=p.value; }); return {y:+o.year,a:+o.month,g:+o.day,s:o.hour+":"+o.minute}; }
    var t=new Date(d.getTime()+3*3600000); function p2(n){ return (n<10?"0":"")+n; }
    return {y:t.getUTCFullYear(),a:t.getUTCMonth()+1,g:t.getUTCDate(),s:p2(t.getUTCHours())+":"+p2(t.getUTCMinutes())}; }
  function gunKisa(a,l){ return l==="en"?AY.en[a.a].slice(0,3)+" "+a.g:a.g+" "+AY.tr[a.a].slice(0,3); }
  function gunUzun(a,l){ return l==="en"?a.g+" "+AY.en[a.a]+" "+a.y:a.g+" "+AY.tr[a.a]+" "+a.y; }
  function el(ad,sinif,metin){ var e=document.createElement(ad); if(sinif) e.className=sinif; if(metin!=null) e.textContent=metin; return e; }
  function satir(r,l,gunlu){
    var a=an(r.zaman), li=el("li",r.tur===SINAMA?"hk-s hk-sinama":"hk-s"), t=el("time");
    t.setAttribute("datetime",r.zaman);
    if(gunlu) t.appendChild(el("span","hk-gun",gunKisa(a,l)));
    t.appendChild(document.createTextNode(a.s)); li.appendChild(t);
    var is=el("span","hk-is"); is.appendChild(el("span","hk-r",ROBOT[r.robot][l==="en"?1:0]));
    is.appendChild(document.createTextNode(" "+(icMaske(l==="en"?r.en:r.tr)||"")+(r.pr?M[l].degisiklik+r.pr:"")));
    var ozm=icMaske(r.ozet); if(ozm){ is.appendChild(document.createTextNode(": ")); var oz=el("span",null,ozm); oz.setAttribute("lang","tr"); is.appendChild(oz); }
    if(r.kanit_yolu){ var ka=KANIT_AD[r.kanit_yolu], k=el("a","hk-kanit",ka?ka[l==="en"?1:0]:M[l].sayfa); k.href=r.kanit_yolu; is.appendChild(document.createTextNode(" ")); is.appendChild(k); }
    li.appendChild(is);
    var s=SONUC[r.sonuc]; li.appendChild(el("span","hk-sonuc "+s[2],s[l==="en"?1:0]));
    return li;
  }
  function doldur(kap,satirlar,l,gunlu){ if(!kap) return; while(kap.firstChild) kap.removeChild(kap.firstChild); satirlar.forEach(function(r){ kap.appendChild(satir(r,l,gunlu)); }); }
  /* Son hareket: en yeni sınama dışı satırın zamanı (aynı cevaptan, ikinci istek yok); okunamazsa saat değil neden yazılır. */
  function sonHareket(v,l,neden){
    if(!document.querySelectorAll) return;
    var z=0; if(v) v.son.forEach(function(r){ var t=Date.parse(r.zaman); if(r.tur!==SINAMA&&t>z) z=t; });
    var a=z?an(new Date(z).toISOString()):null, metin=a?M[l].sonh+gunKisa(a,l)+" "+a.s:M[l][neden||"sonhSinama"];
    [].forEach.call(document.querySelectorAll("[data-son-hareket]"),function(e){ e.textContent=metin; if(a) e.setAttribute("data-zaman",new Date(z).toISOString()); else e.removeAttribute("data-zaman"); });
  }
  function cizHata(){
    sonHareket(null,dil(),"sonhOkunamadi");
    var kutu=K.querySelector("[data-hk-durum]"), yazi=K.querySelector("[data-hk-durum-metin]"); if(!kutu||!yazi) return;
    kutu.classList.remove("hk-canli"); kutu.classList.add("hk-durdu"); kutu.setAttribute("data-hk-hata","");
    yazi.removeAttribute("data-i18n"); yazi.textContent=M[dil()].okunamadi;
  }
  function ciz(){
    if(!VERI){ if(HATA) cizHata(); else if(BOS) sonHareket(null,dil(),"sonhBos"); return; }
    var l=dil(), v=VERI, d=durum(v,Date.now()-T0); sonHareket(v,l);
    if(ONBELLEK&&d.kip!=="basili") d={kip:"cevrimdisi",dk:d.dk};
    var kutu=K.querySelector("[data-hk-durum]"), yazi=K.querySelector("[data-hk-durum-metin]");
    if(kutu&&yazi&&d.kip!=="basili"){
      kutu.removeAttribute("data-hk-hata");
      kutu.classList.remove("hk-canli","hk-durdu"); kutu.classList.add(d.kip==="canli"?"hk-canli":"hk-durdu");
      yazi.removeAttribute("data-i18n");
      if(d.kip==="cevrimdisi"){ var ao=an(ONBELLEK); yazi.textContent=M[l].cevrimdisi+gunKisa(ao,l)+" "+ao.s+M[l].cevrimdisi2; }
      else yazi.textContent=(d.kip==="canli"?M[l].canli:M[l].durdu)+once(d.dk,l)+(d.kip==="durdu"?M[l].durdu2:"");
    }
    var sy=v.sayac, gec=0; GECMEYEN.forEach(function(x){ gec+=(sy.sonuc&&sy.sonuc[x])||0; });
    var deger={s24:sy.s24,g7:sy.g7,gecmeyen7:gec,birlesme7:(sy.tur&&sy.tur.birlesme)||0,sinama24:sy.sinama24,sinama7:sy.sinama7};
    [].forEach.call(K.querySelectorAll("[data-hk-sayac]"),function(b){ var x=deger[b.getAttribute("data-hk-sayac")]; if(typeof x==="number") b.textContent=String(x); });
    cizSinif(v,l);
    var kz=K.querySelector("[data-hk-konusma-metin]");
    if(kz&&typeof sy.konusma24==="number"&&typeof sy.konusma7==="number"){ kz.removeAttribute("data-i18n"); kz.textContent=M[l].konusma1+sy.konusma24+M[l].konusma2+sy.konusma7+"."; }
    if(TAM){
      var gunler=K.querySelector("[data-hk-gunler]"); if(!gunler) return;
      while(gunler.firstChild) gunler.removeChild(gunler.firstChild);
      var grup={}, sira=[];
      v.son.forEach(function(r){ var a=an(r.zaman), key=a.y+"-"+a.a+"-"+a.g; if(!grup[key]){ grup[key]={a:a,s:[]}; sira.push(key); } grup[key].s.push(r); });
      sira.forEach(function(key){ var g=grup[key], tk=0, sn=0, kn=0; g.s.forEach(function(r){ if(r.tur===SINAMA) sn++; else if(r.tur===KONUSMA) kn++; else if(GECMEYEN.indexOf(r.sonuc)>=0) tk++; });
        var sec=el("section","bolum"), h=el("h2","gozetim",gunUzun(g.a,l)+" · "+(g.s.length-sn-kn)+M[l].hareket+(tk?" · "+tk+M[l].takilan:"")+(kn?" · "+kn+M[l].konusma:"")+(sn?" · "+sn+M[l].sinama:""));
        var ol=el("ol","hk-liste"); sec.appendChild(h); sec.appendChild(ol); doldur(ol,g.s,l,false); gunler.appendChild(sec); });
    } else {
      doldur(K.querySelector("[data-hk-liste]"),v.son.slice(0,GORUNUR),l,true);
      doldur(K.querySelector("[data-hk-devam]"),v.son.slice(GORUNUR,30),l,true);
      var n=K.querySelector("[data-hk-devam-sayi]"); if(n) n.textContent=String(Math.max(0,Math.min(30,v.son.length)-GORUNUR));
    }
  }
  function sinifGecerli(sn){
    if(!sn||typeof sn!=="object"||!/^\d{4}-\d\d-\d\d$/.test(sn.ilk_gun||"")||!/^\d{4}-\d\d-\d\d$/.test(sn.son_gun||"")) return false;
    return ["toplam","g7","bugun"].every(function(a){ var d=sn[a]; if(!d||typeof d!=="object") return false;
      return Object.keys(d).every(function(h){ return /^H([1-9]|1[0-9]|2[0-6])$/.test(h)&&typeof d[h]==="number"&&d[h]>=0&&d[h]%1===0; }); });
  }
  function gunAd(g,l){ var p=g.split("-"); return +p[2]+" "+AY[l][+p[1]]; }
  function cizSinif(v,l){
    var sn=v.sinif, kap=K.querySelector("[data-hk-sinif]"); if(!kap||!sinifGecerli(sn)) return;
    SINIF.forEach(function(h){
      var b=kap.querySelector('[data-hk-sinif-sayac="'+h+'"]'), a=kap.querySelector('[data-hk-sinif-alt="'+h+'"]');
      if(b) b.textContent=String(sn.toplam[h]||0);
      if(a){ a.removeAttribute("data-i18n"); a.textContent=MS[l].g7+(sn.g7[h]||0)+MS[l].son+(sn.bugun[h]||0); }
    });
    /* Pencere cümlesi her geçerli cevapta yazılır. Okunamayan kaynak eki yalnız cevap kaynak durumunu taşıyınca (/robots/hareket);
       /robots'un özet cevabı taşımaz: ek basılı hâliyle kalır. */
    var mt=kap.querySelector("[data-hk-sinif-metin]");
    if(mt){ mt.removeAttribute("data-i18n"); mt.textContent=MS[l].m1+gunAd(sn.ilk_gun,l)+" – "+gunAd(sn.son_gun,l)+MS[l].m2+gunAd(sn.son_gun,l)+MS[l].m3; }
    var ke=kap.querySelector("[data-hk-sinif-kaynak]");
    if(ke&&v.kaynaklar&&typeof v.kaynaklar==="object"){
      var ok=Object.keys(v.kaynaklar).sort().filter(function(x){ var d=v.kaynaklar[x]; return d&&d.durum==="okunamadi"; })
        .map(function(x){ var ad=SKAYNAK[x]; return ad?ad[l==="en"?1:0]:(l==="en"?"one source":"bir kaynak"); });
      ke.removeAttribute("data-i18n");
      ke.textContent=ok.length===1?MS[l].ok1+ok[0]+MS[l].ok2:(ok.length?MS[l].okn1+ok.join(", ")+MS[l].okn2:"");
    }
  }
  function yenile(){
    if(document.hidden||!window.fetch) return;
    /* Hata sessiz yutulmaz: konsola iz + veri hiç gelmediyse durum satırında okunur hata. Önceki veri varsa o kalır.
       Geçerli ama boş liste (D5) hata değildir: basılı son durum kalır, konsola yalnız not düşer. */
    function hata(neden){ HATA=true; if(window.console) console.error("canlı hareket okunamadı", neden); if(!VERI) cizHata(); }
    /* Service worker ağ yokken önbellek kopyasını X-Recla-Onbellek (önbelleğe yazılış anı) başlığıyla verir: o veri canlı sayılmaz. */
    var ob=null;
    fetch(URL,{cache:"no-store",headers:{Accept:"application/json"}}).then(function(r){ ob=r.headers&&r.headers.get?r.headers.get("X-Recla-Onbellek"):null; return r.ok?r.json():null; })
      .then(function(v){ if(gecerli(v)){ VERI=v; ONBELLEK=ob&&!isNaN(Date.parse(ob))?ob:null; HATA=false; BOS=false; T0=Date.now(); ciz(); }
        else if(v&&v.surum===1&&Array.isArray(v.son)&&!v.son.length){ BOS=true; if(!VERI) sonHareket(null,dil(),"sonhBos"); if(window.console) console.info("canlı hareket: liste boş, basılı son durum kalıyor"); }
        else hata("cevap yok ya da geçersiz"); })
      .catch(function(e){ hata((e&&e.message)||"istek düştü"); });
  }
  window.RC_HAREKET={durum:durum,once:once,gecerli:gecerli};
  if(window.MutationObserver) new MutationObserver(ciz).observe(document.documentElement,{attributes:true,attributeFilter:["lang"]});
  yenile(); setInterval(function(){ if(VERI&&!document.hidden) ciz(); },60000); setInterval(yenile,300000);
  document.addEventListener("visibilitychange",function(){ if(!document.hidden) yenile(); });
})();
"""


def js(tam=False):
    j, n = ic_terim_kat(_js_ham(tam))
    assert n == 1 and j.count("icTerim(icMaske(") == 2, n
    return j


def _js_ham(tam):
    return (JS.replace("__KAYNAK__", KAYNAK_TAM if tam else KAYNAK_OZET)
              .replace("__ROBOT__", json.dumps(ROBOT_AD, ensure_ascii=False))
              .replace("__SONUC__", json.dumps(SONUC_AD, ensure_ascii=False))
              .replace("__KANIT__", json.dumps(list(H.KANIT)))
              .replace("__GECMEYEN__", json.dumps(list(GECMEYEN)))
              .replace("__KANIT_AD__", json.dumps({y: kanit_adi(y) for y in H.KANIT}, ensure_ascii=False))
              .replace("__SINAMA__", json.dumps(H.SINAMA_TUR)).replace("__KONUSMA__", json.dumps(H.KONUSMA_TUR))
              .replace("__IC_SOZ__", json.dumps([[re.escape(a_), b_] for a_, b_ in IC_SOZ]))   # \u kaçışlı: kur_kelime basılı sözlüğe dokunmaz
              .replace("__HARF__", _HARF).replace("__IC_KOK__", json.dumps(IC_KOK)[1:-1])
              .replace("__SINIF__", json.dumps([x[0] for x in SINIF_AD]))
              .replace("__SKAYNAK__", json.dumps(KAYNAK_AD, ensure_ascii=False))
              .replace("__DURDU__", str(DURDU_DK)).replace("__GORUNUR__", str(OZET_GORUNUR))
              .replace("__AY__", json.dumps(list(AY), ensure_ascii=False)).replace("__AY_EN__", json.dumps(list(AY_EN))))


# ——— 0083 · ajan koşuları (YALNIZ /robots/hareket; /robots bölümünün ortak CSS · JS · sözlüğü bayt aynı kalır) ——————————————————
# Kullanıcı 25 Eyl (birebir): "sen neden robotlari sistemleri yok sayiyior log vermiyorsun robots/hareket sayfasinda da eksik her
# sey" · "hangi robotun ajanlariysa onlara o robotun asistan robotu de ve robotlarin gercek logunu paylsalim". Basılı hâl dürüst boş
# durumdur (anlık dosya ajan verisi taşımaz); sayılar, liste ve log tarayıcıda aynı kökenden gelir: /robots/hareket-ajan/<sayfa>
# (0083 robot_hareket_ajan_oku) ve /robots/hareket-log/<koşu>/<sayfa> (robot_hareket_log_oku). Ders a0GjG6td "Log everything - every
# action auditable" (kareler-ocr.jsonl:7568) · XJUqWH34:15 (ölçülemeyen "ölçülemedi", bitmemiş koşu listede yok).
KAYNAK_AJAN = "/robots/hareket-ajan/"
KAYNAK_LOG = "/robots/hareket-log/"
KOSAN_TAZE_DK = 20      # toplayıcı 15 dk'da bir yazar: "şu an koşan" satırı yalnız son yazım bu kadar tazeyken görünür, yoksa gizli


def kosan_html(m):
    """Sayfanın üstündeki "şu an koşan ajan" satırı: basılı hâlde GİZLİ (veri yoksa gösterilmez); canlı akış taze sayı verince açılır."""
    return ('<p class="ha-kosan" data-ha-kosan hidden><span class="hk-nokta" aria-hidden="true"></span>'
            '<span data-ha-kosan-metin></span></p>')


def ajan_bolumu(m, k):
    S = m.s
    return ('<section class="bolum ha" id="ajanlar" data-ha data-ha-kaynak="%s" data-ha-log="%s">' % (KAYNAK_AJAN, KAYNAK_LOG)
            + '<h2 class="gozetim">' + S("Ajan koşuları · asistan robotlar", "Agent runs · assistant robots") + "</h2>"
            + '<p class="duz">' + S(
                "Robotların açtığı ajanlar da iş yapar: kaynak okur, denetler, çürütür, sınar, ölçer, yazar, kod değiştirir. Her koşu bir satırdır ve açan robotun asistan robotu diye adlandırılır: lider robotun açtığı ajan \"Recla'nın asistan robotu\", bir ajanın kendi açtığı yardımcı o ajanın asistan robotudur. Satırda tuş (lider robotun iş emri mi, iş akışı mı), saat, süre, araç adımı sayısı, işlenen jeton ve son durum yazar; her koşunun logu adım adım açılır.",
                "The agents the robots open do work too: they read sources, audit, refute, test, measure, write and change code. Every run is one row, named as the assistant robot of the robot that opened it: an agent opened by the lead robot is \"Recla's assistant robot\", and a helper an agent opens is that agent's assistant robot. Each row shows the trigger (the lead robot's brief or a workflow), the time, the duration, the number of tool steps, the units the model processed and the final status; each run's log opens step by step.")
            + " " + k("a0GjG6td") + "</p>"
            + '<p class="hk-baslik"><span data-ha-ozet-metin>' + S(
                "Ajan koşuları canlı akıştan gelir; akış bağlanınca burada rol ve koşu sayısı yazar.",
                "Agent runs come from the live feed; once it is connected, the number of roles and runs appears here.") + "</span> "
            + k("a0GjG6td") + "</p>"
            + '<p class="hk-alt" data-ha-alt hidden></p><p class="hk-alt ha-roller" data-ha-roller hidden></p>'
            + '<ol class="hk-liste" data-ha-liste></ol>'
            + '<nav class="ha-sayfa" data-ha-sayfa hidden aria-label="' + "Ajan koşularının sayfaları" + '">'
            + '<button type="button" data-ha-once>' + S("‹ önceki", "‹ previous") + "</button>"
            + '<span data-ha-sayfa-metin></span>'
            + '<button type="button" data-ha-sonra>' + S("sonraki ›", "next ›") + "</button></nav>"
            + '<p class="aciklama">' + S(
                "Logda adımın saati, türü (komut · okuma · yazma · arama · alt ajan · tarayıcı · rapor · diğer araç) ve kısa açıklaması yazar. Komutun kendisi, dosya yolu, dosya içeriği, çıktı, kişi ve müşteri adı, e-posta, telefon ve iç kimlik basılmaz; açıklamasında bunlardan biri geçen adım silinmez, \"adım · ayrıntı gizli (gizlilik)\" diye sayılır. İşlenen jeton, koşunun son model çağrısında işlenen birim sayısıdır; ölçülemeyen koşuda \"ölçülemedi\" yazar. Bitmemiş koşu listeye girmez, bitince girer. Müşteri için yapılan koşuda müşterinin adı yazmaz, \"müşteri için\" yazar.",
                "The log shows each step's time, its type (command · read · write · search · sub-agent · browser · report · other tool) and a short description. The command itself, file paths, file contents, output, names of people and clients, emails, phone numbers and internal IDs are not printed; a step whose description contains any of these is not deleted, it is counted as \"step · detail hidden (privacy)\". The units processed are the count the model processed in the run's last model call; where it could not be measured the row says \"not measured\". An unfinished run joins the list once it finishes. For a run done for a client, the client's name is not printed; it says \"for a client\".")
            + " " + k("XJUqWH34") + "</p></section>")


AJAN_CSS = """
.ha-kosan{font-size:15px;line-height:1.45;margin:4px 0 14px;color:var(--murekkep)}
.ha-kosan .hk-nokta{background:var(--iyi)}
.ha-kosan.ha-yok .hk-nokta{background:var(--soluk)}
.ha-etiket{font-size:11px;font-weight:600;letter-spacing:.04em;border:1px solid var(--cizgi);border-radius:6px;padding:1px 6px;margin-left:6px;white-space:nowrap;color:var(--soluk)}
.ha-alt{display:block;font-size:13px;line-height:1.45;color:var(--soluk);margin-top:2px}
.ha-log{margin-top:6px}
.ha-log summary{cursor:pointer;font-size:13px;color:var(--murekkep);text-underline-offset:2px;min-height:32px;display:flex;align-items:center}
.ha-adimlar{list-style:none;margin:6px 0 0;padding:0 0 0 10px;border-left:2px solid var(--cizgi);font-size:13px;line-height:1.5}
.ha-adim{padding:2px 0;overflow-wrap:anywhere}
.ha-adim time{font-family:var(--mono);font-size:12px;color:var(--soluk);margin-right:6px;display:inline}
.ha-gizli{color:var(--soluk);font-style:italic}
.ha-son{font-weight:600;margin-top:4px}
.ha-daha,.ha-sayfa button{font:inherit;font-size:13px;border:1px solid var(--cizgi);background:var(--kart);color:var(--murekkep);border-radius:10px;padding:6px 12px;min-height:44px;cursor:pointer}
.ha-sayfa button:disabled{opacity:.45;cursor:default}
.ha-sayfa{display:flex;flex-wrap:wrap;gap:8px 12px;align-items:center;margin-top:12px;font-size:13.5px;color:var(--soluk)}
.ha-roller{overflow-wrap:anywhere}
"""

JS_AJAN = r"""
/* Ajan koşuları: robotların açtığı ajanlar, açan robotun asistan robotu olarak. Veri aynı kökenden: liste data-ha-kaynak + sayfa
   numarası, log data-ha-log + koşu + sayfa. Metin yalnız textContent ile yazılır; sonsuz animasyon yok; sekme gizliyken istek yok.
   Şu an koşan ajan sayısı yalnız toplayıcının son yazımı __TAZE__ dk'dan tazeyse görünür; veri yoksa satır gizli kalır.
   Ölü CSS ayıklaması betiğin sınıflarını buradan okur: class="ha-s ha-alt ha-etiket ha-log ha-adimlar ha-adim ha-gizli ha-son ha-daha ha-yok hk-s hk-is hk-r hk-gun hk-sonuc s-iyi s-kotu s-orta s-notr" */
(function(){
  var K=document.querySelector("[data-ha]"); if(!K) return;
  var KAYNAK=K.getAttribute("data-ha-kaynak"), LOG=K.getAttribute("data-ha-log");
  var ROL=__ROL__, TUS=__TUS__, SONUC=__SONUC__, ADIM=__ADIM__, TAZE=__TAZE__, AY={tr:__AY__,en:__AY_EN__};
  var M={tr:{rol:" rol",kosu:" koşu",s24:"son 24 saatte ",g7:"7 günde ",roller:"Rol başına: ",sayfa:"Sayfa ",sayfaBasi:"sayfa başı ",tus:"tuş: ",adim:" araç adımı",jeton:"işlenen jeton ",olculemedi:"ölçülemedi",gizliAdim:" adımın ayrıntısı gizli",log:"log",daha:"daha fazla adım",logYok:"log okunamadı",gizli:"adım · ayrıntı gizli (gizlilik)",sonDurum:"son durum: ",sure:"süre ",sureYok:"süre ölçülemedi",reader:"Recla'nın asistan robotu",belirsiz:"üstü belirsiz asistan robot",musteri:"müşteri için",icin:" için",kosan:"Şu an koşan ajan: ",kosanYok:"Şu an koşan ajan yok",tur:" · toplayıcının son turu ",durum:"canlı · son güncelleme ",okunamadi:"Ajan koşuları canlı akıştan okunamadı; 5 dakikada bir yeniden denenir."},
         en:{rol:" roles",kosu:" runs",s24:"last 24 hours ",g7:"last 7 days ",roller:"By role: ",sayfa:"Page ",sayfaBasi:"per page ",tus:"trigger: ",adim:" tool steps",jeton:"units processed ",olculemedi:"not measured",gizliAdim:" steps with hidden detail",log:"log",daha:"more steps",logYok:"the log could not be read",gizli:"step · detail hidden (privacy)",sonDurum:"final status: ",sure:"duration ",sureYok:"duration not measured",reader:"Recla's assistant robot",belirsiz:"assistant robot, parent unknown",musteri:"for a client",icin:"",kosan:"Agents running now: ",kosanYok:"No agent running now",tur:" · collector's last round ",durum:"live · last update ",okunamadi:"Agent runs could not be read from the live feed; retried every 5 minutes."}};
  var VERI=null, T0=0, MUSTERI={}, HATA=false;
  function dil(){ return document.documentElement.lang==="en"?"en":"tr"; }
  function el(ad,sinif,metin){ var e=document.createElement(ad); if(sinif) e.className=sinif; if(metin!=null) e.textContent=metin; return e; }
  var PARCA=null; try{ PARCA=new Intl.DateTimeFormat("en-GB",{timeZone:"Europe/Istanbul",month:"numeric",day:"numeric",hour:"2-digit",minute:"2-digit",second:"2-digit",hourCycle:"h23"}); }catch(e){}
  function an(ms){ var d=new Date(ms), o={};
    if(PARCA){ PARCA.formatToParts(d).forEach(function(p){ o[p.type]=p.value; }); return {a:+o.month,g:+o.day,s:o.hour+":"+o.minute,sn:o.hour+":"+o.minute+":"+o.second}; }
    var t=new Date(d.getTime()+3*3600000); function p2(n){ return (n<10?"0":"")+n; }
    return {a:t.getUTCMonth()+1,g:t.getUTCDate(),s:p2(t.getUTCHours())+":"+p2(t.getUTCMinutes()),sn:p2(t.getUTCHours())+":"+p2(t.getUTCMinutes())+":"+p2(t.getUTCSeconds())}; }
  function once(dk,l){ if(dk<1) return l==="en"?"just now":"az önce"; if(dk<60) return l==="en"?dk+" min ago":dk+" dk önce"; var s=Math.floor(dk/60); return l==="en"?s+" h ago":s+" sa önce"; }
  function sure(sn,l){ if(typeof sn!=="number") return M[l].sureYok; if(sn<60) return sn+(l==="en"?" s":" sn"); var dk=Math.round(sn/60); if(dk<60) return dk+(l==="en"?" min":" dk"); var s=Math.floor(dk/60), k=dk%60; return s+(l==="en"?" h":" sa")+(k?" "+k+(l==="en"?" min":" dk"):""); }
  function sayi(n,l){ return String(n).replace(/\B(?=(\d{3})+(?!\d))/g,l==="en"?",":"."); }
  function buyuk(s,l){ return (l==="tr"&&s.charAt(0)==="i")?"İ"+s.slice(1):s.charAt(0).toUpperCase()+s.slice(1); }
  function ustAd(u,l){ if(u==="reader") return M[l].reader; if(u==="belirsiz") return M[l].belirsiz; var r=ROL[u]; return l==="en"?r[2]+"'s assistant robot":r[1]+" asistan robotu"; }
  function kosuGecerli(k){ return !!(k&&ROL[k.rol]&&SONUC[k.sonuc]&&TUS[k.tus]&&(k.ust==="reader"||k.ust==="belirsiz"||ROL[k.ust])&&typeof k.kosu==="string"&&/^[0-9a-f]{12}$/.test(k.kosu)
      &&!isNaN(Date.parse(k.zaman))&&typeof k.arac==="number"&&(k.jeton===null||typeof k.jeton==="number")&&typeof k.ozet==="string"&&typeof k.sahip==="string"); }
  function gecerli(v){ if(!v||v.surum!==1||!Array.isArray(v.kosular)||!v.sayac||typeof v.sayac.toplam!=="number"||typeof v.sayfa!=="number"||typeof v.sayfa_sayisi!=="number") return false;
    for(var i=0;i<v.kosular.length;i++) if(!kosuGecerli(v.kosular[i])) return false; return true; }
  function logGecerli(v){ if(!v||v.surum!==1||!Array.isArray(v.adimlar)||typeof v.sayfa!=="number"||typeof v.sayfa_sayisi!=="number") return false;
    for(var i=0;i<v.adimlar.length;i++){ var a=v.adimlar[i]; if(!Array.isArray(a)||a.length!==4||typeof a[0]!=="number"||!ADIM[a[1]]||(a[2]!==null&&typeof a[2]!=="string")||(a[3]!==0&&a[3]!==1)||(a[3]===1&&a[2]!==null)) return false; }
    return true; }
  function al(URL){ return fetch(URL,{cache:"no-store",headers:{Accept:"application/json"}}).then(function(r){ return r.ok?r.json():null; }); }
  function etiket(k,l){ if(!k.sahip||k.sahip==="recla") return null; var ad=k.sahip!=="musteri"&&MUSTERI[k.sahip];
    return ad?(l==="en"?"for "+ad:ad+M[l].icin):M[l].musteri; }
  function adimSatiri(bas,a,l){ var li=el("li",a[3]?"ha-adim ha-gizli":"ha-adim"); li.appendChild(el("time",null,an(bas+a[0]*1000).sn));
    li.appendChild(document.createTextNode(ADIM[a[1]][l==="en"?1:0]+(a[3]?" · "+M[l].gizli:(a[2]?" · "+a[2]:"")))); return li; }
  function kosuSatiri(k,l){
    var bas=Date.parse(k.zaman), a=an(bas), li=el("li","hk-s ha-s"), t=el("time"), so=SONUC[k.sonuc];
    t.setAttribute("datetime",k.zaman); t.appendChild(el("span","hk-gun",a.g+" "+AY[l][a.a].slice(0,3))); t.appendChild(document.createTextNode(a.s)); li.appendChild(t);
    var is=el("span","hk-is"); is.appendChild(el("span","hk-r",buyuk(ROL[k.rol][l==="en"?2:0],l)));
    is.appendChild(document.createTextNode(" · "+ustAd(k.ust,l)));
    var e=etiket(k,l); if(e) is.appendChild(el("span","ha-etiket",e));
    is.appendChild(el("span","ha-alt",M[l].tus+TUS[k.tus][l==="en"?1:0]+" · "+sayi(k.arac,l)+M[l].adim+" · "+sure(k.sure_sn,l)+" · "+M[l].jeton
      +(k.jeton===null?M[l].olculemedi:sayi(k.jeton,l))+(k.gizli?" · "+sayi(k.gizli,l)+M[l].gizliAdim:"")));
    var d=el("details","ha-log"), ol=el("ol","ha-adimlar"), daha=el("button","ha-daha",M[l].daha), yuklenen=0;
    d.appendChild(el("summary",null,M[l].log+" · "+sayi(k.arac,l)+M[l].adim)); daha.type="button"; daha.hidden=true;
    var oz=el("li","ha-adim",k.ozet); oz.setAttribute("lang","tr"); ol.appendChild(oz);
    d.appendChild(ol); d.appendChild(daha);
    function logYukle(n){ al(LOG+k.kosu+"/"+n).then(function(v){
        if(!logGecerli(v)){ ol.appendChild(el("li","ha-adim",M[l].logYok)); return; }
        yuklenen=v.sayfa; v.adimlar.forEach(function(x){ ol.appendChild(adimSatiri(bas,x,l)); });
        daha.hidden=yuklenen>=v.sayfa_sayisi;
        if(daha.hidden) ol.appendChild(el("li","ha-adim ha-son",M[l].sonDurum+so[l==="en"?1:0]+" · "+M[l].sure+sure(k.sure_sn,l)));
      }).catch(function(){ ol.appendChild(el("li","ha-adim",M[l].logYok)); }); }
    d.addEventListener("toggle",function(){ if(d.open&&!yuklenen) logYukle(1); });
    daha.addEventListener("click",function(){ daha.hidden=true; logYukle(yuklenen+1); });
    is.appendChild(d); li.appendChild(is);
    li.appendChild(el("span","hk-sonuc "+so[2],so[l==="en"?1:0]));
    return li;
  }
  function cizKosan(){
    if(!VERI) return;
    var l=dil(), v=VERI, kp=document.querySelector("[data-ha-kosan]"), km=document.querySelector("[data-ha-kosan-metin]");
    if(!kp||!km) return;
    var dk=(v.son_yazim&&v.simdi)?Math.max(0,Math.round((Date.parse(v.simdi)-Date.parse(v.son_yazim)+(Date.now()-T0))/60000)):NaN;
    if(typeof v.kosan==="number"&&!isNaN(dk)&&dk<=TAZE){
      km.textContent=(v.kosan>0?M[l].kosan+sayi(v.kosan,l):M[l].kosanYok)+M[l].tur+once(dk,l)+".";
      kp.classList.toggle("ha-yok",v.kosan===0); kp.hidden=false;
    } else kp.hidden=true;
  }
  function cizHata(){
    var oz=K.querySelector("[data-ha-ozet-metin]"); if(!oz) return;
    oz.removeAttribute("data-i18n"); oz.textContent=M[dil()].okunamadi; oz.setAttribute("data-ha-hata","");
  }
  function ciz(){
    if(!VERI){ if(HATA) cizHata(); return; }
    var l=dil(), v=VERI, sy=v.sayac;
    MUSTERI=(v.musteri_adlari&&typeof v.musteri_adlari==="object")?v.musteri_adlari:{};
    cizKosan();
    var roller=Object.keys(sy.rol||{}).filter(function(r){ return ROL[r]; }).sort(function(a,b){ return sy.rol[b]-sy.rol[a]; });
    var oz=K.querySelector("[data-ha-ozet-metin]");
    if(oz){ oz.removeAttribute("data-i18n"); oz.removeAttribute("data-ha-hata"); oz.textContent=sayi(roller.length,l)+(l==="en"&&roller.length===1?" role":M[l].rol)+", "+sayi(sy.toplam,l)+(l==="en"&&sy.toplam===1?" run":M[l].kosu); }
    var alt=K.querySelector("[data-ha-alt]");
    if(alt){ var p=[M[l].s24+sayi(sy.s24||0,l),M[l].g7+sayi(sy.g7||0,l)];
      Object.keys(sy.sonuc||{}).forEach(function(x){ if(SONUC[x]) p.push(SONUC[x][l==="en"?1:0]+" "+sayi(sy.sonuc[x],l)); });
      Object.keys(sy.tus||{}).forEach(function(x){ if(TUS[x]) p.push(TUS[x][l==="en"?1:0]+" "+sayi(sy.tus[x],l)); });
      alt.textContent=p.join(" · ")+"."; alt.hidden=false; }
    var rp=K.querySelector("[data-ha-roller]");
    if(rp){ rp.textContent=M[l].roller+roller.map(function(r){ return ROL[r][l==="en"?2:0]+" "+sayi(sy.rol[r],l); }).join(" · ")+"."; rp.hidden=!roller.length; }
    var ol=K.querySelector("[data-ha-liste]");
    if(ol){ while(ol.firstChild) ol.removeChild(ol.firstChild); v.kosular.forEach(function(k){ ol.appendChild(kosuSatiri(k,l)); }); }
    var nav=K.querySelector("[data-ha-sayfa]");
    if(nav){ var sm=nav.querySelector("[data-ha-sayfa-metin]"), bo=nav.querySelector("[data-ha-once]"), bs=nav.querySelector("[data-ha-sonra]");
      if(sm) sm.textContent=M[l].sayfa+sayi(v.sayfa,l)+" / "+sayi(v.sayfa_sayisi,l)+" · "+M[l].sayfaBasi+v.n;
      if(bo) bo.disabled=v.sayfa<=1; if(bs) bs.disabled=v.sayfa>=v.sayfa_sayisi; nav.hidden=!v.kosular.length; }
  }
  function yukle(n){
    if(document.hidden||!window.fetch) return;
    /* Hata sessiz yutulmaz: konsola iz + veri hiç gelmediyse özet satırında okunur hata. Önceki veri varsa o kalır. */
    function hata(neden){ HATA=true; if(window.console) console.error("ajan koşuları okunamadı", neden); if(!VERI) cizHata(); }
    al(KAYNAK+n).then(function(v){ if(gecerli(v)){ VERI=v; HATA=false; T0=Date.now(); ciz(); } else hata("cevap yok ya da geçersiz"); })
      .catch(function(e){ hata((e&&e.message)||"istek düştü"); });
  }
  var bo=K.querySelector("[data-ha-once]"), bs=K.querySelector("[data-ha-sonra]");
  if(bo) bo.addEventListener("click",function(){ if(VERI&&VERI.sayfa>1) yukle(VERI.sayfa-1); });
  if(bs) bs.addEventListener("click",function(){ if(VERI&&VERI.sayfa<VERI.sayfa_sayisi) yukle(VERI.sayfa+1); });
  window.RC_AJAN={gecerli:gecerli,logGecerli:logGecerli,sure:sure,once:once,ustAd:ustAd};
  if(window.MutationObserver) new MutationObserver(ciz).observe(document.documentElement,{attributes:true,attributeFilter:["lang"]});
  yukle(1); setInterval(cizKosan,60000);
  setInterval(function(){ if(!K.querySelector("details.ha-log[open]")) yukle(VERI?VERI.sayfa:1); },300000);
  document.addEventListener("visibilitychange",function(){ if(!document.hidden&&!K.querySelector("details.ha-log[open]")) yukle(VERI?VERI.sayfa:1); });
})();
"""


def js_ajan():
    j, n = ic_terim_kat(_js_ajan_ham())
    assert n == 1 and j.count("icTerim(") == 3, n
    return j


def _js_ajan_ham():
    return (JS_AJAN.replace("__ROL__", json.dumps({k: list(v) for k, v in H.ROL_AD.items()}, ensure_ascii=False))
            .replace("__TUS__", json.dumps({k: list(v) for k, v in H.TUS_AD.items()}, ensure_ascii=False))
            .replace("__SONUC__", json.dumps({k: list(v) for k, v in AJAN_SONUC_AD.items()}, ensure_ascii=False))
            .replace("__ADIM__", json.dumps({k: list(v) for k, v in H.ADIM_AD.items()}, ensure_ascii=False))
            .replace("__TAZE__", str(KOSAN_TAZE_DK))
            .replace("__AY__", json.dumps(list(AY), ensure_ascii=False)).replace("__AY_EN__", json.dumps(list(AY_EN))))


# ——— /robots/hareket ———————————————————————————————————————————————————————————————————————————————
# E2 (öz-denetim 1. tur, 24 Eyl 22:0x): ≤160 karakter, güven cümlesi BAŞTA; eski 217 karakterlik açıklama arama sonucunda
# tam "müşteri adı ve dosya yolu basılmaz" cümlesinde kesiliyordu. Kimlik eşiği TBhS34km "description 150–160 karakter".
# ——— HER HAREKET (fiş 20260928-1856 · kullanıcı 28 Eyl 18:5x "/robots sayfasi log everything - every action auditable ever
# movement") · YALNIZ PROTOTİP ——————————————————————————————————————————————————————————————————————————————————————————
# 30 satır tavanı yerine GÜNLÜK SAYFA: veri robots/hareket/gun/<YYYYMMDD>.json + gunler.json (hareket.py --gun-yayin basar; aynı
# köken, durağan dosya: veritabanı ve CSP değişmez). Basımda son gün okunur; ilk HH_SAYFA satır HTML'de (JS kapalıyken de görünür),
# kalanını betik sayfalar. Süzgeç: gün · sınıf (H1-H26) · kaynak · robot · tür · onay · serbest arama; durum adrese yazılır (#hh=…),
# bağlantı paylaşılınca aynı süzgeç açılır. ÖLÇÜM KAPISI: başlıktaki "bugün N" = paketteki satır sayısı = kaynak toplamı ve defter
# kaynağı = eylem defterinin satır sayısı (hareket.gun_kapisi paket yazılırken de ölçer; burada sayfa basılırken yeniden).
import hareket_sinif as HS
HH_SAYFA = 50
HH_KOK = pathlib.Path(os.environ.get("RECLA_HH_KOK", str(KUR.parent.parent / "robots" / "hareket")))
HH_KAYNAK_RENK = {"defter": "var(--vurgu)", "oturum": "var(--soluk)", "hukum": "var(--iyi)", "prototip": "var(--bekle, #8A5A00)",
                  "git": "var(--murekkep)", "akis": "var(--vurgu-metin)"}
HH_SONUC = {"gecti": ("geçti", "s-iyi"), "basarili": ("başarılı", "s-iyi"), "sapti": ("saptı", "s-kotu"), "hata": ("hata", "s-kotu"),
            "eksik": ("eksik", "s-orta"), "sinama": ("sınama", "s-orta"), "acildi": ("açıldı", "s-notr"), "sustu": ("sustu", "s-notr"),
            "islendi": ("işlendi", "s-notr"), "kayit": ("kayıt", "s-notr")}


def hh_oku(kok=None):
    """gunler.json + en yeni günün paketi. Yoksa (None, None): bölüm "ölçülemedi" yazar, sayı uydurmaz."""
    kok = pathlib.Path(kok or HH_KOK)
    try:
        idx = json.loads((kok / "gunler.json").read_text(encoding="utf-8"))
        g = idx["gunler"][0]["gun"]
        p = json.loads((kok / "gun" / (g.replace("-", "") + ".json")).read_text(encoding="utf-8"))
    except (OSError, ValueError, KeyError, IndexError):
        return None, None
    H.gun_kapisi(p)
    if p["toplam"] != idx["gunler"][0]["toplam"]:
        raise HareketSayfaDurdu("her hareket: gunler.json toplamı %s ↔ gün paketi %s" % (idx["gunler"][0]["toplam"], p["toplam"]))
    return idx, p


def _hh_gun_ad(g):
    y, a, d = g.split("-")
    return "%d %s %s" % (int(d), AY[int(a)], y), "%s %d, %s" % (AY_EN[int(a)], int(d), y)


def hh_satir_html(s):
    esc = lambda x: html.escape(x, quote=True)
    ic = []
    if s["h"] is None:
        ic.append('<span class="hh-gizli">ayrıntı gizli</span>')
    elif s["h"]:
        ic.append(esc(s["h"]))
    if s["o"] is None:
        ic.append('<span class="hh-o"><span class="hh-gizli">sonuç gizli</span></span>')
    elif s["o"]:
        ic.append('<span class="hh-o">' + esc(s["o"]) + "</span>")
    etiket = ""
    if s["sn"] in HH_SONUC:
        tr, sin = HH_SONUC[s["sn"]]
        etiket = '<span class="hk-sonuc %s">%s</span>' % (sin, tr)
    ust = ('<span class="hh-k" style="--hh-r:%s">%s</span> <span class="hh-s" title="%s">%s</span> <span class="hk-r">%s</span> · %s%s%s%s'
           % (HH_KAYNAK_RENK[s["k"]], esc(H.GUN_KAYNAK_AD[s["k"]][0]), esc(HS.SINIF_AD[s["s"]][0]) if s["s"] in HS.SINIF_AD else "sınıfsız",
              esc(s["s"]), esc(s["r"]), esc(s["t"]), (" · PR #%d" % s["pr"]) if s["pr"] else "",
              ' · <span class="hh-onay">kullanıcı onayı var</span>' if s["on"] == "var" else "", " · kanıt kayıtlı" if s["kv"] else ""))
    return ('<li class="hk-s hh-s-satir" lang="tr"><time>%s</time><span class="hk-is">%s%s</span>%s</li>'
            % (esc(s["z"]), ust, ("<br>" + " ".join(ic)) if ic else "", etiket))


def hh_saat(p):
    """Saat başına hareket (0-23): Recla Beyni dilinde gerçek akışın ışığı · veri neyse o, dolgu yok."""
    say = [0] * 24
    for s in p["satirlar"]:
        say[int(s["z"][:2])] += 1
    ust = max(say) or 1
    return ('<div class="hh-saat" role="img" aria-label="Saat başına hareket: %s">' % ", ".join("%02d: %d" % (i, n) for i, n in enumerate(say) if n)
            + "".join('<i style="--h:%.3f" title="%02d:00 · %d hareket"></i>' % (n / ust, i, n) for i, n in enumerate(say))
            + '</div><div class="hh-saat-eksen" aria-hidden="true"><span>00</span><span>06</span><span>12</span><span>18</span><span>23</span></div>')


def her_hareket_html(m, k, idx=None, p=None):
    S = m.s
    esc = lambda x: html.escape(str(x), quote=True)
    if p is None:
        return ('<section class="bolum hh" id="her-hareket"><h2 class="hk-baslik">' + S("Her hareket", "Every action") + "</h2>"
                + '<p class="duz">' + S("Günlük hareket dosyası ölçülemedi ████; sayı uydurulmadı.", "The daily action file could not be measured ████; no number was made up.")
                + "</p></section>")
    gtr, gen = _hh_gun_ad(p["gun"])
    ky = p["kaynak"]
    dag = " · ".join("%s %s" % (("████" if ky[x] is None else ky[x]), H.GUN_KAYNAK_AD[x][0]) for x in H.GUN_KAYNAK)
    dag_en = " · ".join("%s %s" % (("████" if ky[x] is None else ky[x]), H.GUN_KAYNAK_AD[x][1]) for x in H.GUN_KAYNAK)
    gz = p["gizlilik"]["sebep"]
    gizli_n = sum(v for a, v in gz.items() if a != "maske")
    secenek = lambda deger, ad: '<option value="%s">%s</option>' % (esc(deger), esc(ad))
    gunler = "".join('<option value="%s"%s>%s · %d</option>' % (esc(g["gun"]), " selected" if g["gun"] == p["gun"] else "", esc(_hh_gun_ad(g["gun"])[0]), g["toplam"])
                     for g in idx["gunler"])
    siniflar = sorted({s["s"] for s in p["satirlar"]}, key=lambda x: (x == "—", int(x[1:]) if x != "—" else 0))
    robotlar = sorted({s["r"] for s in p["satirlar"]})
    turler = sorted({s["t"] for s in p["satirlar"]})
    ilk = p["satirlar"][:HH_SAYFA]
    sayfa_n = max(1, -(-p["toplam"] // HH_SAYFA))
    return (
        '<section class="bolum hh" id="her-hareket" data-hh data-hh-gun="%s" data-hh-n="%d" data-hh-sayfa-n="%d">' % (esc(p["gun"]), p["toplam"], HH_SAYFA)
        + '<h2 class="hk-baslik">' + S("Her hareket · <span data-hh-gun-ad>%s</span> · <b data-hh-toplam>%d</b> kayıt" % (gtr, p["toplam"]),
                                       "Every action · <span data-hh-gun-ad>%s</span> · <b data-hh-toplam>%d</b> records" % (gen, p["toplam"])) + "</h2>"
        + '<p class="duz">' + S(
            "Yalnız sonuç değil, her hareket: lider robotun eylem defterindeki her satır (çip, karar, ölçüm, gelen ve giden mesaj), her oturumun açılışı ve susuşu, her denetçi hükmü, prototip dallarına her işleme, ana sürüme her birleşme ve her otomasyon akışı çalışması. Her satırın hareket sınıfı (H1-H26), yapanı, türü ve kullanıcı onayı olup olmadığı yazılır.",
            "Not only results, every action: each line of the lead robot's action ledger (chips, decisions, measurements, messages in and out), every work run opening and going quiet, every auditor verdict, every commit to a prototype branch, every merge to main and every automation flow run. Each row shows its action class (H1-H26), who did it, its type and whether the user approved it.")
        + " " + k("a0GjG6td", "IcFneFCE") + "</p>"
        + '<p class="hk-alt" data-hh-dagilim>' + S(dag, dag_en) + "</p>"
        + '<p class="hk-alt" data-hh-olcum>' + S(
            "Ölçüm: eylem defterinde bu gün <b>%d</b> satır, bu listede defterden <b>%d</b> hareket (fark %d). Toplam %d = kaynakların toplamı. Basım %s."
            % (p["olcum"]["defter_satiri"], ky["defter"], ky["defter"] - p["olcum"]["defter_satiri"], p["toplam"], p["basim"][11:16]),
            "Measured: the action ledger has <b>%d</b> lines for this day, this list has <b>%d</b> actions from it (difference %d). Total %d = sum of the sources. Printed %s."
            % (p["olcum"]["defter_satiri"], ky["defter"], ky["defter"] - p["olcum"]["defter_satiri"], p["toplam"], p["basim"][11:16])) + "</p>"
        + hh_saat(p)
        + '<form class="hh-suz" data-hh-suz role="search" onsubmit="return false">'
        + '<label>' + S("Gün", "Day") + ' <select data-hh-alan="gun">' + gunler + "</select></label>"
        + '<label>' + S("Sınıf", "Class") + ' <select data-hh-alan="s"><option value="">' + S("hepsi", "all") + "</option>"
        + "".join(secenek(x, "%s · %s" % (x, HS.SINIF_AD[x][0]) if x in HS.SINIF_AD else "sınıfsız") for x in siniflar) + "</select></label>"
        + '<label>' + S("Kaynak", "Source") + ' <select data-hh-alan="k"><option value="">' + S("hepsi", "all") + "</option>"
        + "".join(secenek(x, H.GUN_KAYNAK_AD[x][0]) for x in H.GUN_KAYNAK) + "</select></label>"
        + '<label>' + S("Yapan", "Actor") + ' <select data-hh-alan="r"><option value="">' + S("hepsi", "all") + "</option>"
        + "".join(secenek(x, x) for x in robotlar) + "</select></label>"
        + '<label>' + S("Tür", "Type") + ' <select data-hh-alan="t"><option value="">' + S("hepsi", "all") + "</option>"
        + "".join(secenek(x, x) for x in turler) + "</select></label>"
        + '<label>' + S("Onay", "Approval") + ' <select data-hh-alan="on"><option value="">' + S("hepsi", "all") + "</option>"
        + secenek("var", "kullanıcı onayı var") + secenek("yok", "kullanıcı onayı yok") + "</select></label>"
        + '<label class="hh-ara">' + S("Ara", "Search") + ' <input type="search" data-hh-alan="q" autocomplete="off" spellcheck="false"></label>'
        + "</form>"
        + '<p class="hk-alt" data-hh-durum aria-live="polite">' + S("İlk %d satır gösteriliyor · %d sayfa" % (len(ilk), sayfa_n),
                                                                     "Showing the first %d rows · %d pages" % (len(ilk), sayfa_n)) + "</p>"
        + '<ol class="hk-liste hh-liste" data-hh-liste>' + "".join(hh_satir_html(s) for s in ilk) + "</ol>"
        + '<nav class="hh-sayfa" data-hh-sayfa aria-label="' + S("Sayfalar", "Pages") + '"><a href="/robots/hareket/gun/%s.json">' % esc(p["gun"].replace("-", ""))
        + S("bu günün bütün satırları (dosya)", "all rows of this day (file)") + "</a></nav>"
        + '<p class="hk-alt">' + S(
            "Gizlilik: sır, e-posta, telefon, kişi adı ya da müşteri adı geçen alan bütünüyle gizlenir (bugün %d alan); dosya yolu, dal ve sürüm kimliği, adres, araç adı, fiyat ve olası özel ad yalnız o parçada [gizli] olur (bugün %d alan). Kullanıcının sözü yayınlanmaz: yalnız onayın var olup olmadığı yazılır."
            % (gizli_n, gz.get("maske", 0)),
            "Privacy: a field naming a key or password, an email, a phone number, a person or a client is hidden entirely (%d fields today); file paths, branch and version ids, addresses, tool names, prices and possible proper names become [gizli] only in that part (%d fields today). The user's words are not published: only whether approval exists is shown."
            % (gizli_n, gz.get("maske", 0))) + " " + k("XJUqWH34") + "</p>"
        + "</section>")


def hh_kisayol(m, hh=None):
    """Sayfanın başında tek satır: bugünkü her hareketin sayısı ve bölüme atlama (sayı gün paketinden, uydurma yok)."""
    _, p = hh_oku() if hh is None else hh
    if p is None:
        return ""
    gtr, gen = _hh_gun_ad(p["gun"])
    return ('<p class="hh-kisa"><a href="#her-hareket">' + m.s("Her hareket · %s · %d kayıt (eylem defteri %d satır) ↓" % (gtr, p["toplam"], p["kaynak"]["defter"]),
                                                              "Every action · %s · %d records (action ledger %d lines) ↓" % (gen, p["toplam"], p["kaynak"]["defter"]))
            + "</a></p>")


HH_CSS = """
.hh-kisa{margin-top:12px;font-size:15px}.hh-kisa a{font-weight:600;color:var(--vurgu-metin);text-underline-offset:3px}
.hh{margin-top:26px}
.hh .hk-baslik b{font-variant-numeric:tabular-nums}
.hh-saat{display:grid;grid-template-columns:repeat(24,minmax(0,1fr));gap:3px;align-items:end;height:56px;margin-top:14px;padding:8px 10px 0;background:var(--kart);border-radius:14px 14px 0 0;box-shadow:var(--golge)}
.hh-saat i{display:block;height:calc(4px + var(--h) * 44px);border-radius:3px 3px 1px 1px;background:var(--vurgu);opacity:calc(.28 + var(--h) * .72)}
.hh-saat-eksen{display:flex;justify-content:space-between;font-family:var(--mono);font-size:11px;color:var(--soluk);padding:4px 10px 6px;background:var(--kart);border-radius:0 0 14px 14px;box-shadow:var(--golge)}
.hh-suz{display:flex;flex-wrap:wrap;gap:8px 10px;margin-top:16px}
.hh-suz label{display:flex;flex-direction:column;gap:3px;font-size:12px;color:var(--soluk);min-width:0;flex:1 1 130px}
.hh-suz select,.hh-suz input{font:inherit;font-size:14px;color:var(--murekkep);background:var(--kart);border:1px solid var(--cizgi);border-radius:10px;padding:8px 10px;min-height:44px;min-width:0;width:100%;box-sizing:border-box}
.hh-suz .hh-ara{flex:2 1 220px}
.hh-liste{margin-top:10px}
.hh-k{display:inline-flex;align-items:center;gap:5px;font-size:12px;color:var(--soluk)}
.hh-k::before{content:"";width:8px;height:8px;border-radius:50%;background:var(--hh-r)}
.hh-s{font-family:var(--mono);font-size:12px;border:1px solid var(--cizgi);border-radius:6px;padding:0 5px}
.hh-o{color:var(--soluk)}
.hh-gizli{font-style:italic;color:var(--soluk)}
.hh-onay{color:var(--iyi);font-weight:600}
.hh-sayfa{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-top:12px;font-size:14px}
.hh-sayfa button{font:inherit;min-height:44px;min-width:44px;padding:0 14px;border-radius:12px;border:1px solid var(--cizgi);background:var(--kart);color:var(--murekkep);cursor:pointer}
.hh-sayfa button[disabled]{opacity:.45;cursor:default}
.hh-sayfa a{color:var(--soluk);text-underline-offset:2px}
"""

JS_HH = r"""
(function(){
  var kok=document.querySelector("[data-hh]"); if(!kok||!window.fetch) return;
  var N=parseInt(kok.getAttribute("data-hh-sayfa-n"),10)||50, liste=kok.querySelector("[data-hh-liste]"), durum=kok.querySelector("[data-hh-durum]"),
      nav=kok.querySelector("[data-hh-sayfa]"), suz=kok.querySelector("[data-hh-suz]"), toplamEl=kok.querySelector("[data-hh-toplam]");
  var KAD={defter:"eylem defteri",oturum:"oturum",hukum:"denetçi hükmü",prototip:"prototip dalı",git:"ana sürüm",akis:"otomasyon akışı"};
  var KR={defter:"var(--vurgu)",oturum:"var(--soluk)",hukum:"var(--iyi)",prototip:"var(--bekle, #8A5A00)",git:"var(--murekkep)",akis:"var(--vurgu-metin)"};
  var SN={gecti:["geçti","s-iyi"],basarili:["başarılı","s-iyi"],sapti:["saptı","s-kotu"],hata:["hata","s-kotu"],eksik:["eksik","s-orta"],sinama:["sınama","s-orta"],acildi:["açıldı","s-notr"],sustu:["sustu","s-notr"],islendi:["işlendi","s-notr"],kayit:["kayıt","s-notr"]};
  var AY=["","Ocak","Şubat","Mart","Nisan","Mayıs","Haziran","Temmuz","Ağustos","Eylül","Ekim","Kasım","Aralık"];
  var veri=null, gun=kok.getAttribute("data-hh-gun"), sayfa=1, onbellek={};
  function e(s){ return String(s).replace(/[&<>"']/g,function(c){ return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]; }); }
  function katla(s){ return String(s||"").replace(/İ/g,"i").replace(/I/g,"i").replace(/ı/g,"i").toLowerCase().replace(/ş/g,"s").replace(/ğ/g,"g").replace(/ç/g,"c").replace(/ö/g,"o").replace(/ü/g,"u").replace(/â/g,"a").replace(/î/g,"i").replace(/û/g,"u"); }
  function alan(a){ return suz.querySelector('[data-hh-alan="'+a+'"]'); }
  function satir(s){
    var ic=[];
    if(s.h===null) ic.push('<span class="hh-gizli">ayrıntı gizli</span>'); else if(s.h) ic.push(e(s.h));
    if(s.o===null) ic.push('<span class="hh-o"><span class="hh-gizli">sonuç gizli</span></span>'); else if(s.o) ic.push('<span class="hh-o">'+e(s.o)+'</span>');
    var et=SN[s.sn]?'<span class="hk-sonuc '+SN[s.sn][1]+'">'+SN[s.sn][0]+'</span>':"";
    return '<li class="hk-s hh-s-satir" lang="tr"><time>'+e(s.z)+'</time><span class="hk-is"><span class="hh-k" style="--hh-r:'+KR[s.k]+'">'+e(KAD[s.k]||s.k)+'</span> <span class="hh-s">'+e(s.s)+'</span> <span class="hk-r">'+e(s.r)+'</span> · '+e(s.t)
      +(s.pr?" · PR #"+e(s.pr):"")+(s.on==="var"?' · <span class="hh-onay">kullanıcı onayı var</span>':"")+(s.kv?" · kanıt kayıtlı":"")+(ic.length?"<br>"+ic.join(" "):"")+'</span>'+et+'</li>';
  }
  function suzulmus(){
    var f={s:alan("s").value,k:alan("k").value,r:alan("r").value,t:alan("t").value,on:alan("on").value}, q=katla(alan("q").value.trim());
    return veri.satirlar.filter(function(s){
      for(var a in f){ if(f[a]&&String(s[a])!==f[a]) return false; }
      if(q){ var m=katla([s.z,s.s,s.r,s.t,s.h||"",s.o||"",KAD[s.k]||"",s.pr?"#"+s.pr:""].join(" ")); if(m.indexOf(q)<0) return false; }
      return true;
    });
  }
  function adres(){
    var p=["g="+gun]; ["s","k","r","t","on","q"].forEach(function(a){ var v=alan(a).value; if(v) p.push(a+"="+encodeURIComponent(v)); });
    if(sayfa>1) p.push("p="+sayfa);
    try{ history.replaceState(null,"","#hh:"+p.join("&")); son=location.hash; }catch(x){}
  }
  function secenekler(a,degerler,ad){
    var el=alan(a), eski=el.value, h='<option value="">hepsi</option>';
    degerler.forEach(function(v){ h+='<option value="'+e(v)+'">'+e(ad?ad(v):v)+'</option>'; });
    el.innerHTML=h; if(degerler.indexOf(eski)>=0) el.value=eski;
  }
  function ciz(){
    var l=suzulmus(), n=Math.max(1,Math.ceil(l.length/N)); if(sayfa>n) sayfa=n;
    liste.innerHTML=l.slice((sayfa-1)*N,sayfa*N).map(satir).join("")||'<li class="hk-s"><span class="hk-is">Bu süzgeçte hareket yok.</span></li>';
    durum.textContent=l.length+" / "+veri.toplam+" hareket · sayfa "+sayfa+" / "+n;
    toplamEl.textContent=String(veri.toplam);
    var ga=kok.querySelector("[data-hh-gun-ad]"), gp=gun.split("-"); if(ga) ga.textContent=parseInt(gp[2],10)+" "+AY[parseInt(gp[1],10)]+" "+gp[0];
    nav.innerHTML='<button type="button" data-y="-1"'+(sayfa<=1?" disabled":"")+'>‹ önceki</button><span>'+sayfa+" / "+n+'</span><button type="button" data-y="1"'+(sayfa>=n?" disabled":"")+'>sonraki ›</button> <a href="/robots/hareket/gun/'+gun.replace(/-/g,"")+'.json">bu günün bütün satırları (dosya)</a>';
    adres();
  }
  function yukle(g,sonra){
    if(onbellek[g]){ veri=onbellek[g]; gun=g; sonra&&sonra(); ciz(); return; }
    durum.textContent="yükleniyor…";
    var URL="/robots/hareket/gun/"+g.replace(/-/g,"")+".json";   /* aynı köken, durağan dosya */
    fetch(URL,{cache:"no-cache"}).then(function(r){ if(!r.ok) throw 0; return r.json(); }).then(function(d){
      if(!d||!d.satirlar||d.toplam!==d.satirlar.length) throw 0;
      onbellek[g]=d; veri=d; gun=g;
      secenekler("r",Array.from(new Set(d.satirlar.map(function(s){return s.r;}))).sort());
      secenekler("t",Array.from(new Set(d.satirlar.map(function(s){return s.t;}))).sort());
      sonra&&sonra(); ciz();
    }).catch(function(){ durum.textContent="Bu günün dosyası okunamadı; basılı ilk satırlar duruyor."; });
  }
  suz.addEventListener("change",function(ev){ if(ev.target===alan("gun")){ sayfa=1; yukle(alan("gun").value); } else { sayfa=1; if(veri) ciz(); } });
  var bekle; alan("q").addEventListener("input",function(){ clearTimeout(bekle); bekle=setTimeout(function(){ sayfa=1; if(veri) ciz(); },160); });
  nav.addEventListener("click",function(ev){ var b=ev.target.closest("button[data-y]"); if(!b||b.disabled) return; sayfa+=parseInt(b.getAttribute("data-y"),10); ciz(); kok.scrollIntoView({block:"start"}); });
  var son="";
  function adresten(){
    var h=(location.hash.match(/^#hh:(.*)$/)||[])[1], ilk={};
    if(location.hash===son) return; son=location.hash;
    if(h) h.split("&").forEach(function(x){ var i=x.indexOf("="); if(i>0) ilk[x.slice(0,i)]=decodeURIComponent(x.slice(i+1)); });
    var g0=/^\d{4}-\d\d-\d\d$/.test(ilk.g||"")?ilk.g:kok.getAttribute("data-hh-gun");
    if(!alan("gun").querySelector('option[value="'+g0+'"]')) g0=kok.getAttribute("data-hh-gun");
    alan("gun").value=g0;
    yukle(g0,function(){ ["s","k","r","t","on","q"].forEach(function(a){ alan(a).value=ilk[a]!=null?ilk[a]:""; }); sayfa=parseInt(ilk.p,10)||1; });
    if(h) setTimeout(function(){ kok.scrollIntoView({block:"start"}); },60);
  }
  window.addEventListener("hashchange",adresten);
  adresten();
})();
"""


GUVEN_CUMLESI = "Müşteri adı ve dosya yolu basılmaz."
HAREKET_DESC = (GUVEN_CUMLESI + " Recla robotları ve otomasyon akışlarının her işi günlere göre, "
                "en yenisi üstte: saat, robot, tür, sonuç; geçmeyen de var.")


def meta_kapisi(title, desc):
    """Başlık ve açıklama eşiği; geçmezse sayfa BASILMAZ (yazılan dosya 0)."""
    if len(desc) > DESC_UST:
        raise HareketSayfaDurdu("meta açıklaması %d karakter (üst %d). BASILMADI" % (len(desc), DESC_UST))
    if not desc.startswith(GUVEN_CUMLESI):
        raise HareketSayfaDurdu("meta açıklaması güven cümlesiyle başlamıyor. BASILMADI")
    if len(title) > TITLE_UST:
        raise HareketSayfaDurdu("title %d karakter (üst %d). BASILMADI" % (len(title), TITLE_UST))
    return True


def sayfa(v, sinif=_SINIF_CANLI, hh=None):
    import kur_ortak as O
    from kur_ortak import Metin, k, ust, dil_ui, JS_ISARET, ld, meta, kafa, kuyruk
    m = Metin()
    S = m.s
    url = "https://recla.app/robots/hareket"
    title = "Robotların hareket defteri · Recla"
    desc = HAREKET_DESC
    meta_kapisi(title, desc)
    esc = lambda x: html.escape(x, quote=True)
    sy = v["sayac"]
    son = v["son"]
    gruplar = []
    for r in son:
        g = _gun(r["zaman"])
        if not gruplar or gruplar[-1][0] != g:
            gruplar.append((g, []))
        gruplar[-1][1].append(r)
    gun_html = ""
    for (gtr, gen), satirlar in gruplar:
        sn = sum(1 for r in satirlar if r["tur"] == H.SINAMA_TUR)
        kn = sum(1 for r in satirlar if r["tur"] == H.KONUSMA_TUR)
        tk = sum(1 for r in satirlar if r["tur"] not in (H.SINAMA_TUR, H.KONUSMA_TUR) and r["sonuc"] in GECMEYEN)
        bas = _s(m, "%s · %d hareket%s%s%s" % (gtr, len(satirlar) - sn - kn, (" · %d geçmedi ya da hata verdi" % tk) if tk else "",
                                               (" · %d konuşma kaydı" % kn) if kn else "",
                                               (" · %d sınama ya da eski sürüm" % sn) if sn else ""),
                 "%s · %d actions%s%s%s" % (gen, len(satirlar) - sn - kn, (" · %d did not pass or failed" % tk) if tk else "",
                                            (" · %d conversation records" % kn) if kn else "",
                                            (" · %d test or old-version runs" % sn) if sn else ""))
        gun_html += ('<section class="bolum"><h2 class="gozetim">' + bas + '</h2><ol class="hk-liste">'
                     + "".join(satir_html(m, r, gun=False) for r in satirlar) + "</ol></section>")
    turler = sorted(sy["tur"].items(), key=lambda x: -x[1])
    sonuclar = sorted(sy["sonuc"].items(), key=lambda x: -x[1])
    dokum = ('<p class="hk-alt">' + S(" · ".join("%d %s" % (c, TUR_AD[t][0]) for t, c in turler) or "hareket yok",
                                      " · ".join("%d %s" % (c, TUR_AD[t][1]) for t, c in turler) or "no actions")
             + "</p>" + '<p class="hk-alt">' + S(" · ".join("%d %s" % (c, SONUC_AD[x][0]) for x, c in sonuclar) or "",
                                                  " · ".join("%d %s" % (c, SONUC_AD[x][1]) for x, c in sonuclar) or "")
             + " " + k("IcFneFCE") + "</p>")
    dokum += ('<p class="hk-alt">' + S("Bu 7 günde ayrıca %d sınama ya da eski sürüm çalışması var; yukarıdaki sayılara girmez." % sy.get("sinama7", 0),
                                       "These 7 days also have %d test or old-version runs; they are not in the counts above." % sy.get("sinama7", 0))
              + "</p>")
    iz = ('<nav class="iz" aria-label="Konum"><a href="/">recla.app</a><span aria-hidden="true">›</span>'
          '<a href="/robots">' + S("robotlar", "robots") + '</a><span aria-hidden="true">›</span>'
          '<span aria-current="page">' + S("hareket", "activity") + "</span></nav>")
    ilk = _gun(sy["ilk"])[0] if sy.get("ilk") else None
    govde = ('<section class="bolum hk" data-hk data-hk-kip="tam" data-hk-kaynak="%s">' % KAYNAK_TAM
             + "<h1>" + S("Robotların hareket defteri", "The robots' activity log") + "</h1>" + kosan_html(m)
             + '<p class="duz">' + S(
                 "Recla'yı inşa eden robotların ve Recla'da çalışan otomasyon akışlarının yaptığı her iş, en yenisi üstte, günlere göre. Ne yapıldığı ve neyin takıldığı aynı listede: geçmeyen denetim, yarım kalan görev ve hata veren akış ayıklanmadan yazılır.",
                 "Everything done by the robots building Recla and the automation flows running on it, newest first, by day. What was done and what got stuck sit in the same list: failed audits, unfinished tasks and flows that errored are written down without filtering.")
             + " " + k("a0GjG6td", "IcFneFCE") + "</p>" + hh_kisayol(m, hh) + baslik_html(m, v, k) + konusma_html(m, v, k)
             + durum_html(m, v, k) + sayac_html(m, v, k, robots=False)
             + sinif_html(m, k, sinif_oku() if sinif is _SINIF_CANLI else sinif) + dokum + ajan_bolumu(m, k)
             + her_hareket_html(m, k, *(hh_oku() if hh is None else hh))
             + '<div class="hk-gunler" data-hk-gunler>' + gun_html + "</div>"
             + '<section class="bolum log-not"><h2 class="gozetim">' + S("Bu liste neyi kanıtlar, neyi kanıtlamaz", "What this list proves and what it does not") + "</h2>"
             + '<p class="duz">' + S(
                 "Robotların Recla'nın kendi işinde çalıştığını kanıtlar: her satır bir kayıt dosyasından, bir birleşmeden ya da bir akış çalışmasından gelir. Müşteri sonucu değildir; ölçülmüş müşteri sonucu hâlâ sıfır. Adında sınama geçen akışın çalışması ve sonradan değiştirilen akış sürümünde yapılan çalışma soluk yazılır ve sayılmaz: o çalışmanın gerçek bir iş mi sınama mı olduğu akışın adından anlaşılmıyor, bu yüzden gerçek iş diye sayılmıyor.",
                 "It proves the robots are working on Recla's own work: every row comes from a record file, a merge or a flow run. It is not a client result; measured client results are still zero. Runs of a flow whose name marks it as a test, and runs on a flow version that was replaced later, are faded and not counted: the flow's name does not tell whether such a run was real work or a test, so it is not counted as real work.")
             + " " + k("XJUqWH34", "SJ9l98kf") + "</p>"
             + '<p class="duz">' + S(
                 "Konuşma satırı, lider robot Recla'nın konuşmasından yazılmış tek cümlelik bir kayıttır; yalnız kanıt eşi olan satır yayına çıkar. Kişi adı, e-posta, adres, telefon, fiyat ya da araç adı geçen satır, kaynağın adını taşıyan satır ve sayfanın tabir kuralına uymayan satır yayına çıkmaz; süzgeçte kalan satır sayılır. Konuşma satırı hareket sayısına girmez, ayrı sayılır.",
                 "A conversation row is a one-sentence record written from the Recla chief's conversation; only rows with a matching evidence record are published. Rows naming a person, an email, an address, a phone number, a price or a tool, rows naming the source, and rows that break the page's wording rule are not published; the rows held back by the filter are counted. Conversation rows are not in the action counts; they are counted separately.")
             + " " + k("a0GjG6td", "XJUqWH34") + "</p>"
             + '<p class="duz">' + S(
                 "Liste son 30 günün son 500 hareketini gösterir%s. Saati kayıtta olmayan iş kaydı listeye alınmaz; saat tahmin edilmez. Dal adı, dosya yolu, görev metni, müşteri adı ve kullanılan aracın adı basılmaz." % ((", ilk satır " + ilk) if ilk else ""),
                 "The list shows the last 500 actions of the last 30 days%s. A work record without a time in it is left out; the time is not guessed. Branch names, file paths, task text, client names and the name of the tool used are not printed." % ((", first row " + _gun(sy["ilk"])[1]) if ilk else ""))
             + " " + k("GsM5Mjkk") + "</p>"
             + '<p class="duz">' + S(O.LEJANT_TR + " " + O.IZ_NASIL_TR, O.LEJANT_EN + " " + O.IZ_NASIL_EN) + " " + k("SJ9l98kf") + "</p>"
             + "</section></section>"
             + '<p class="imza">Recla · hello@recla.app · <a href="/kvkk">KVKK</a> · <a href="/iletisim">' + S("İletişim", "Contact")
             + "</a><br>" + O.kunye() + "</p>")
    sayfa_dugumu = {"@type": "WebPage", "@id": url + "#sayfa", "url": url, "name": title, "description": desc,
                    "inLanguage": "tr", "isPartOf": {"@id": "https://recla.app/#site"}, "about": {"@id": "https://recla.app/#kurum"},
                    "breadcrumb": {"@id": url + "#iz"}}
    iz_ld = {"@type": "BreadcrumbList", "@id": url + "#iz", "itemListElement": [
        {"@type": "ListItem", "position": 1, "name": "Recla", "item": "https://recla.app/"},
        {"@type": "ListItem", "position": 2, "name": "Robotlar", "item": "https://recla.app/robots"},
        {"@type": "ListItem", "position": 3, "name": "Hareket", "item": url}]}
    iz_css = (".iz{display:flex;flex-wrap:wrap;gap:2px 6px;font-size:13px;color:var(--soluk);margin:-14px 0 22px}"
              ".iz a{color:var(--soluk);text-underline-offset:2px}.iz [aria-current]{color:var(--murekkep);font-weight:600}"
              ".hk h1{margin-bottom:12px}.log-not .duz + .duz{margin-top:10px}")
    # 0083: ajan bölümünün betiği AYRI <script> bloğunda (biri düşerse öteki çalışır); CSS'i yalnız bu sayfada (robots.html değişmez).
    doc = (meta(url, "index,follow", esc(title), esc(desc), esc(title)) + kafa(esc(title), esc(desc), CSS + iz_css + AJAN_CSS + HH_CSS)
           + ld(sayfa=sayfa_dugumu, ekstra=[iz_ld]) + "</head><body>" + JS_ISARET + dil_ui()
           + '<main class="sayfa">' + ust(m) + iz + govde + "</main>"
           + kuyruk(m, js(tam=True) + "\n</script>\n<script>\n" + js_ajan().strip("\n") + "\n</script>\n<script>\n" + JS_HH.strip("\n"), canli=False, kutu=False) + "</body></html>")
    yer = "robots/hareket/index.html"
    doc, _ = O.sayfa_ayikla(doc, yer)
    O.css_kapisi(doc, yer); O.hareket_kapisi(doc, yer); O.cip_kapisi(doc, yer); O.kunye_kapisi(doc, yer); O.terim_kapisi(doc, yer)
    metin_kapisi(doc)
    if doc.count("<h1") != 1:
        raise HareketSayfaDurdu("h1 sayısı %d" % doc.count("<h1"))
    return doc


def metin_kapisi(doc):
    """Basılı sayfanın GÖRÜNÜR gövdesi + i18n sözlüğü: hareket.YASAK 0 (iç bağlantılar, künye e-postası ve imza hariç)."""
    govde = doc.split('<main class="sayfa">', 1)[-1].split("</main>", 1)[0]
    govde = re.sub(r'<p class="imza">.*?</p>', " ", govde, flags=re.S)
    govde = re.sub(r'<header class="ust[^"]*">.*?</header>', " ", govde, flags=re.S)
    govde = re.sub(r'<nav class="iz".*?</nav>', " ", govde, flags=re.S)          # konum izi: "recla.app" marka bağlantısı
    duz = html.unescape(re.sub(r"<[^>]+>", " ", govde))   # rol adı (KAYIT_AD), araç değil
    sozluk = " ".join(re.findall(r'"k\d+": "((?:[^"\\]|\\.)*)"', doc))
    for parca in (duz, re.sub(r"<[^>]+>", " ", sozluk)):
        m_ = H.YASAK.search(parca)
        if m_ and not m_.group(0).lower().startswith("hello@recla.app"):
            raise HareketSayfaDurdu("sayfa metninde yasak iz (%s…). BASILMADI" % H.katla(m_.group(0))[:4])
    return True


def bas():
    v = anlik_oku()
    doc = sayfa(v)
    hedef = pathlib.Path(os.environ.get("RECLA_HEDEF", str(KUR.parent.parent)))
    yol = hedef / "robots" / "hareket" / "index.html"
    yol.parent.mkdir(parents=True, exist_ok=True)
    yol.write_text(doc, encoding="utf-8")
    print("robots/hareket/index.html %d bayt · satır %d · gün %d · çip %d · i18n %d · em dash %d" % (
        len(doc), len(v["son"]), doc.count('<h2 class="gozetim">'), doc.count('<code class="k">'), doc.count("data-i18n="), doc.count("—")))


# Basılı sayfada her hareket listesi ve Yapan/Tür seçenekleri gün paketinden gelir; paket iç iz süzgecinden yeniden geçince (hareket.py
# --gun-ic-iz) aynı süzgeç basılı sayfaya yerinde uygulanır: sayfanın öteki katmanları korunur, yalnız bu bölgelerin metni değişir.
HH_BOLGE = re.compile(r'<ol class="hk-liste hh-liste" data-hh-liste>.*?</ol>|<select data-hh-alan="[rt]">.*?</select>', re.S)
_HH_PR = re.compile(r" · PR #\d{1,5}(?=[ ·<]|$)")


def hh_ic_iz_yerinde(doc):
    """(yeni sayfa, değişen düğüm sayısı). Metin düğümü ve option value: hareket.gun_ic_iz_kirp; basımın eklediği " · PR #N" kalkar;
    aynı değere düşen seçenek bir kez kalır. Kırpmadan sonra bölgede iç iz kalırsa DURUR."""
    say = [0]

    def metin(x):
        ham = html.unescape(x)
        y = H.gun_ic_iz_kirp(_HH_PR.sub("", ham), uc=False)
        if y == ham:
            return x
        say[0] += 1
        return html.escape(y, quote=True)

    def bolge(m):
        b = m.group(0)
        b = re.sub(r'(value=")([^"]*)(")', lambda v: v.group(1) + metin(v.group(2)) + v.group(3), b)
        b = "".join(p if p.startswith("<") else metin(p) for p in re.split(r"(<[^>]+>)", b))
        if b.startswith("<select"):
            gor, out = set(), []
            for p in re.split(r"(<option[^>]*>.*?</option>)", b):
                v = re.match(r'<option value="([^"]*)"', p)
                if v and v.group(1) and v.group(1) in gor:
                    say[0] += 1
                    continue
                if v:
                    gor.add(v.group(1))
                out.append(p)
            b = "".join(out)
        duz = html.unescape(re.sub(r"<[^>]+>", " ", b)) + " " + " ".join(html.unescape(x) for x in re.findall(r'value="([^"]*)"', b))
        if H.gun_ic_iz_var(duz):
            raise HareketSayfaDurdu("her hareket listesinde iç iz kaldı (%s). BASILMADI" % H._GUN_IC_IZ.search(duz).group(0)[:12])
        return b
    yeni = HH_BOLGE.sub(bolge, doc)
    if len(HH_BOLGE.findall(doc)) != 3:
        raise HareketSayfaDurdu("her hareket bölgesi 3 değil (%d). BASILMADI" % len(HH_BOLGE.findall(doc)))
    return yeni, say[0]


def ic_iz_yerinde_bas():
    hedef = pathlib.Path(os.environ.get("RECLA_HEDEF", str(KUR.parent.parent)))
    yol = hedef / "robots" / "hareket" / "index.html"
    doc = yol.read_text(encoding="utf-8")
    yeni, n = hh_ic_iz_yerinde(doc)
    metin_kapisi(yeni)
    if yeni != doc:
        yol.write_text(yeni, encoding="utf-8")
    print("robots/hareket/index.html · iç iz süzgeci yerinde: değişen düğüm %d · %d → %d bayt" % (n, len(doc), len(yeni)))


def sina_ic_iz_yerinde():
    """Kırmızı: listede ve seçenekte iç iz → kırpılır; kırpılamayan elle sokulursa DURUR. Yeşil: temiz bölge bayt bayt aynı."""
    temiz = ('<select data-hh-alan="r"><option value="">hepsi</option><option value="Recla">Recla</option></select>'
             '<select data-hh-alan="t"><option value="olcum">olcum</option></select>'
             '<ol class="hk-liste hh-liste" data-hh-liste><li><span class="hk-r">Recla</span> · olcum<br>ölçüm 12 · taşma 0</li></ol>')
    assert hh_ic_iz_yerinde(temiz) == (temiz, 0), "yeşil bozuldu"
    kirli = temiz.replace('<option value="Recla">Recla</option>', '<option value="Recla">Recla</option><option value="Recla 1495f1d1">Recla 1495f1d1</option>') \
                 .replace("ölçüm 12 · taşma 0", "LOCAL · ölçüm (fiş 20260928-2234) · K59 #114&#x27;e (kullanıcı 03:17)") \
                 .replace(" · olcum<br>", " · olcum · PR #114 · kanıt kayıtlı<br>")
    y, n = hh_ic_iz_yerinde(kirli)
    assert n >= 4 and not H.gun_ic_iz_var(html.unescape(y)) and y.count('value="Recla"') == 1, ("kırmızı kaçtı", y)
    assert "· olcum · kanıt kayıtlı<br>ölçüm · PR (iş ortağı)</li>" in y, y
    try:
        hh_ic_iz_yerinde(temiz.replace("</ol>", "</ol>").replace("<select data-hh-alan=\"t\">", "<select data-hh-alan=\"x\">"))
        raise AssertionError("bölge sayısı kapısı kaçtı")
    except HareketSayfaDurdu:
        pass
    print("sina-ic-iz-yerinde: yeşil 1 · kırmızı 1 · bölge kapısı 1 geçti")
    return True


# Canlı betikteki iç terim süzgeci, tam basım koşmadan basılı sayfalara yerinde: /robots/hareket (liste + ajan betiği) ve /robots
#   (canlı hareket kutusu). Sayfanın öteki katmanları korunur; yalnız betiğe icTerim tanımı eklenir ve çağrı noktaları sarılır.
IC_TERIM_SAYFA = (("robots/hareket/index.html", 2), ("robots.html", 1))


def ic_terim_yerinde_bas():
    hedef = pathlib.Path(os.environ.get("RECLA_HEDEF", str(KUR.parent.parent)))
    for ad, beklenen in IC_TERIM_SAYFA:
        yol = hedef / ad
        doc = yol.read_text(encoding="utf-8")
        yeni, n = ic_terim_kat(doc)
        sarili = sum(yeni.count(y) for _, y in IC_TERIM_CAGRI)
        if n != beklenen or sarili != 2 * beklenen or "icMaske(r.ozet);" in yeni.replace("icTerim(icMaske(r.ozet));", ""):
            raise HareketSayfaDurdu("%s: çapa %d (beklenen %d) · sarılı çağrı %d. BASILMADI" % (ad, n, beklenen, sarili))
        if yeni != doc:
            yol.write_text(yeni, encoding="utf-8")
        print("%s · iç terim süzgeci yerinde: tanım %d · sarılı çağrı %d · %d → %d bayt" % (ad, n, sarili, len(doc), len(yeni)))


def sina():
    """Kırmızı: anlık dosyaya (a) serbest metin etiket (b) müşteri adı taşıyan tr (c) dış kanıt yolu (d) fazla alan
    (e) e-posta → basım DURMALI, yazılan dosya 0. Yeşil: gerçek anlık dosya basılır."""
    import tempfile, copy
    v = anlik_oku()
    tuzak = [("etiket", "Kırlangıç teklifi"), ("tr", "Kırlangıç Nakliyat teklifi"), ("kanit_yolu", "https://github.com/x"),
             ("fazla", "ali.veli@kirlangic.com.tr"), ("en", "mail to ali.veli@kirlangic.com.tr")]
    durdu = 0
    for alan, deger in tuzak:
        vv = copy.deepcopy(v)
        vv["son"][0][alan] = deger
        with tempfile.TemporaryDirectory() as d:
            p = pathlib.Path(d) / "a.json"; p.write_text(json.dumps(vv, ensure_ascii=False), encoding="utf-8")
            try:
                sayfa(anlik_oku(p)); raise AssertionError("kapı kaçırdı: %s" % alan)
            except HareketSayfaDurdu:
                durdu += 1
    # H1: 0082 biçimi (her satırda ozet). Kırmızı: konuşma dışı satırda ozet · konuşma satırında süzgeçten geçmeyen özet.
    # Yeşil: temiz özetli konuşma satırı basılır, özet lang="tr" ile görünür, hareket sayısına girmez.
    def v2(ozet_konusma, ozet_diger=None):
        vv = copy.deepcopy(v)
        for r in vv["son"]:
            r["ozet"] = None
        k0 = vv["son"][0]
        tr, en = H.ETIKET["konusma_karar"]
        k0.update(robot="sef", tur="konusma", kaynak="konusma", etiket="konusma_karar", sonuc="kaydedildi", pr=None, sure_sn=None,
                  kanit_yolu=None, tr=tr, en=en, ozet=ozet_konusma)
        vv["son"][1]["ozet"] = ozet_diger
        vv["sayac"].update(konusma24=1, konusma7=1, konusma_toplam=1)
        return vv
    h1_tuzak = [v2("Sitenin ana sayfası yeniden ölçüldü ve üç hata düzeltildi.", "Kırlangıç Nakliyat için teklif yazıldı."),
                v2("Rapor ali.veli@kirlangic.com.tr adresine iletildi."), v2("Akış n8n üzerinde yeniden kuruldu.")]
    h1_durdu = 0
    for vv in h1_tuzak:
        with tempfile.TemporaryDirectory() as d:
            p = pathlib.Path(d) / "a.json"; p.write_text(json.dumps(vv, ensure_ascii=False), encoding="utf-8")
            try:
                sayfa(anlik_oku(p)); raise AssertionError("H1 kapı kaçırdı")
            except HareketSayfaDurdu:
                h1_durdu += 1
    temiz = "Sitenin ana sayfası yeniden ölçüldü ve üç hata düzeltildi."
    with tempfile.TemporaryDirectory() as d:
        p = pathlib.Path(d) / "a.json"; p.write_text(json.dumps(v2(temiz), ensure_ascii=False), encoding="utf-8")
        yesil = sayfa(anlik_oku(p))
    assert ('<span lang="tr">%s</span>' % temiz) in yesil and "Recla · lider robot" in yesil, "H1 yeşil: özet basılmadı"  # K59b: "şef" → "lider robot"
    assert "Konuşma kaydı bu sayılara girmez, ayrı sayılır: son 24 saatte 1, 7 günde 1." in yesil
    # S9-2 · K59b: iç dil maskesi. Kırmızı: canlıdaki 25 Eyl özeti (komutan · ordu) basılı satırda 0, yerine ortak dil;
    # "-yordu" eki ve "şeffaf" dokunulmaz; çevrilemeyen kök kalırsa özet hiç basılmaz.
    ic = "Yapay zekâ görünürlüğü için komutan ve asistan robotlardan oluşan bir ordu kuruldu."
    with tempfile.TemporaryDirectory() as d:
        p = pathlib.Path(d) / "a.json"; p.write_text(json.dumps(v2(ic), ensure_ascii=False), encoding="utf-8")
        ic_doc = sayfa(anlik_oku(p))
    assert "lider ve asistan robotlardan oluşan bir ekip kuruldu." in ic_doc and ic not in ic_doc, "K59b maske basılı satırda yok"
    assert ic_maske("Sayfa üç robot yazıyordu, şeffaf.") == "Sayfa üç robot yazıyordu, şeffaf." and ic_maske("şefliği") is None
    # E2: 217 karakterlik eski açıklama · güven cümlesi sonda · 61 karakterlik title → üçü de durmalı
    eski = ("Recla robotlarının ve otomasyon akışlarının yaptığı her iş, en yenisi üstte, günlere göre: saat, robot, işin türü, "
            "sonuç. Geçmeyen ve hata veren de listede. Sabit sözlükten basılır; müşteri adı ve dosya yolu basılmaz.")
    meta_tuzak = [("Robotların hareket defteri · Recla", eski), ("Robotların hareket defteri · Recla", HAREKET_DESC[36:] + " " + GUVEN_CUMLESI),
                  ("R" * (TITLE_UST + 1), HAREKET_DESC)]
    meta_durdu = 0
    for t, d in meta_tuzak:
        try:
            meta_kapisi(t, d); raise AssertionError("meta kapısı kaçırdı: %d/%d" % (len(t), len(d)))
        except HareketSayfaDurdu:
            meta_durdu += 1
    doc = sayfa(v)
    # 0083: ajan bölümü basılı hâlde dürüst boş (sayı, satır, log YOK; "şu an koşan" gizli) ve ayrı betikte. Kırmızı: bölümün metnine
    # araç adı ya da eski tabir sızarsa sayfa kapısı basımı DURDURUR.
    assert '<p class="ha-kosan" data-ha-kosan hidden>' in doc and '<ol class="hk-liste" data-ha-liste></ol>' in doc, "ajan bölümü basılı boş değil"
    assert doc.count('id="ajanlar"') == 1 and "RC_AJAN" in doc and "RC_HAREKET" in doc
    global ajan_bolumu
    asil = ajan_bolumu
    ajan_durdu = 0
    for sizinti in ("Sayılar görev panelinden (Claude Code) okunur.", "Her ders kartı da bir koşudur."):
        ajan_bolumu = lambda m, k, s_=sizinti: asil(m, k).replace("</section>", '<p class="duz">%s</p></section>' % s_)
        try:
            sayfa(v); raise AssertionError("ajan bölümü kapısı kaçırdı: %s" % sizinti)
        except (HareketSayfaDurdu, SystemExit):
            ajan_durdu += 1
        finally:
            ajan_bolumu = asil
    # HER ŞEY HAREKET · kırmızı: (1) okuyucu okunamadı → 0 değil ████ + "ölçülemedi" (2) metin sayı ya da küme dışı anahtar → basım
    # DURUR, yazılan dosya 0 (3) alt döküm (araç adı) sayfaya sızmaz · yeşil: canlı 27 Eyl 23:04 değerleri kutularda birebir.
    import urllib.request
    yok = {"sinif": None, "okunamayan": [], "okundu": "2026-09-27T23:04:27+03:00", "neden": "okuyucu okunamadı (URLError)"}
    d_yok = sayfa(v, sinif=yok)
    b_yok = re.findall(r'data-hk-sinif-sayac="(H\d+)">([^<]*)<', d_yok)
    assert [x[0] for x in b_yok] == [x[0] for x in SINIF_AD] and all(x[1] == GIZLI for x in b_yok), b_yok
    assert "ölçülemedi" in d_yok and not re.search(r'data-hk-sinif-sayac="H\d+">0<', d_yok), "ölçülemeyen sınıf 0 basıldı"
    SIN = {"sv": 1, "surum": 1, "ilk_gun": "2026-08-31", "son_gun": "2026-09-27", "proxy": {"cagri30": 0},
           "toplam": {"H1": 49163, "H2": 9117, "H3": 104258, "H4": 5075, "H5": 51047, "H6": 8853, "H15": 5},
           "g7": {"H1": 41071, "H3": 90284, "H4": 4816, "H5": 45427, "H6": 7475}, "bugun": {"H1": 4990, "H3": 12001, "H4": 426, "H5": 6800, "H6": 1138},
           "alt": {"H3": {"Bash": 31542, "WebFetch": 12}}, "kaynak": {"oturum": {"H3": 31542}}}
    asil_ac, asil_url, asil_dis = urllib.request.urlopen, globals()["SINIF_URL"], os.environ.get("RECLA_HAREKET_DIS")
    class _Cevap:
        def __init__(s_, g): s_.g = g
        def __enter__(s_): return s_
        def __exit__(s_, *a): return False
        def read(s_): return json.dumps(s_.g).encode("utf-8")
    sinif_durdu = 0
    try:
        os.environ["RECLA_HAREKET_DIS"] = "1"
        for i, bozuk in enumerate(({"toplam": dict(SIN["toplam"], H1="49163")}, {"toplam": dict(SIN["toplam"], X9=5)},
                                   {"g7": dict(SIN["g7"], H25=-1)}, {"son_gun": "27 Eyl"})):
            urllib.request.urlopen = lambda *a, g=dict(SIN, **bozuk), **kw: _Cevap({"sinif": g})
            globals()["SINIF_URL"] = "https://sina.invalid/%d" % i
            with tempfile.TemporaryDirectory() as d:
                os.environ["RECLA_HEDEF"] = d
                try:
                    bas(); raise AssertionError("sınıf kapısı kaçırdı: %r" % bozuk)
                except HareketSayfaDurdu:
                    sinif_durdu += 1
                assert not any(pathlib.Path(d).rglob("*.html")), "sınıf kapısı durdu ama sayfa yazıldı"
        urllib.request.urlopen = lambda *a, **kw: _Cevap({"sinif": SIN, "kaynaklar": {"dagitim": {"durum": "okunamadi"},
                                                                                         "depo": {"durum": "okunamadi"}, "git": {"durum": "okundu"}}})
        globals()["SINIF_URL"] = "https://sina.invalid/yesil"
        oy = sinif_oku()
    finally:
        urllib.request.urlopen, globals()["SINIF_URL"] = asil_ac, asil_url
        os.environ.pop("RECLA_HEDEF", None)
        if asil_dis is None: os.environ.pop("RECLA_HAREKET_DIS", None)
        else: os.environ["RECLA_HAREKET_DIS"] = asil_dis
        _SINIF_ONBELLEK.clear()
    d_ok = sayfa(v, sinif=oy)
    basili = dict(re.findall(r'data-hk-sinif-sayac="(H\d+)">(\d+)<', d_ok))
    assert basili == {h: str(SIN["toplam"][h]) for h, *_ in SINIF_AD}, basili
    assert "7 günde 41071 · son gün 4990" in d_ok and "Pencere 31 Ağustos – 27 Eylül" in d_ok, "sınıf alt satırı ya da pencere basılmadı"
    assert "okunamayan kaynaklar: dağıtım, kod deposu" in d_ok, "okunamayan kaynak notu basılmadı"
    assert "Bash" not in d_ok and "WebFetch" not in d_ok and "31542" not in d_ok, "sınıf alt dökümü (araç adı) sayfaya sızdı"
    for g in ("okunan", "denenen", "yapılan", "üretilen"):
        assert g in re.sub(r"<[^>]+>", " ", d_ok.split("data-hk-sinif>", 1)[1].split("data-hk-sinif-metin", 1)[0]), g
    print("kur_hareket sınıf: ölçülemedi ████ (0 değil) · kırmızı %d/4 durdu, yazılan dosya 0 · alt döküm sızmadı · yeşil 5 kutu = kaynak"
          % sinif_durdu)
    print("kur_hareket sınama: kırmızı %d/%d durdu · meta kırmızı %d/%d durdu · yeşil %d bayt · açıklama %d karakter · "
          "H1 konuşma kırmızı %d/%d durdu, yeşil özet basıldı (lang tr) ve ayrı sayıldı · ajan bölümü basılı boş (liste 0, şu an koşan "
          "gizli), ayrı betik · ajan kırmızı %d/2 durdu" % (
              durdu, len(tuzak), meta_durdu, len(meta_tuzak), len(doc), len(HAREKET_DESC), h1_durdu, len(h1_tuzak), ajan_durdu))


if __name__ == "__main__":
    if "--sina-ic-iz" in sys.argv:
        sina_ic_iz_yerinde()
    elif "--ic-terim-yerinde" in sys.argv:
        ic_terim_yerinde_bas()
    elif "--ic-iz-yerinde" in sys.argv:
        sina_ic_iz_yerinde()
        ic_iz_yerinde_bas()
    elif "--sina" in sys.argv:
        sina()
    else:
        bas()
