# -*- coding: utf-8 -*-
"""Ölçüm kesiti: ölçüm kökünün (RECLA_OLCUM_KOK) belli bir andaki hâlini salt okunur bir görünüm olarak kurar.

NEDEN: / · /yatirimci · /robots aynı sayımdan basılır (kur_ortak.py "TEK KAYNAK" notu) ve üçü de yapım günlüklerine
sayılı bağlantı verir. /robots'un metni değiştiğinde / ile /yatirimci'yi basan bas.py koşamıyorsa (PR #51: işin fişinde
yasak), /robots bugünkü diskten basılırsa sayılar öteki iki sayfadan ayrışır (sınayıcı 24 Eyl: 128 · 19 · 65 ↔ 161 · 24 ·
72). Kesit, öteki sayfaların basıldığı anın diskini kurar; /robots ve günlükler o anın sayımıyla basılır.

NASIL: kesitten SONRA doğan dosya ve dizin görünüme girmez; öncekiler APFS klonudur (clonefile: yazınca ayrılan kopya,
yer kaplamaz; doğum ve değişiklik anı korunur). Sembolik bağ kullanılmaz, çünkü kur_karne notlar dosyasını resolve() ile
beceri dizininin içinde arıyor ve bağ özgün yola çözülüyor. Ölçüm köküne yazma yok. Ölçüt dosyanın doğum anıdır
(st_birthtime). Sembolik bağlar ve araç dizinleri (.venv · node_modules · .git · __pycache__) atlanır: hiçbir üretici
onları okumaz.

SINIR: kesitten sonra DEĞİŞTİRİLMİŞ dosya bugünkü içeriğiyle girer (kesit bunları sayar ve adıyla basar), kesitten sonra
SİLİNMİŞ ya da taşınmış dosya geri gelmez. Bu yüzden kesitle yapılan basım, aynı anın basılı sayfalarıyla bayt bayt
karşılaştırılır; fark varsa kesit o anı kuramamıştır.

Kullanım:
  python3 tools/kur/kesit.py 2026-09-23T10:46:05 <boş hedef dizin>
  RECLA_OLCUM_KOK=<hedef> RECLA_KESIT=2026-09-23T10:46:05 python3 tools/kur/kur_r.py robots.html
  RECLA_OLCUM_KOK=<hedef> RECLA_HEDEF=<dizin> python3 tools/kur/kur_log.py
"""
import ctypes, ctypes.util, datetime, os, pathlib, sys

KAYNAK = pathlib.Path(os.environ.get("RECLA_OLCUM_KOK", pathlib.Path.home()/"Documents"/"$"))
# Üreticilerin ölçüm kökünden okuduğu yerler (kur_ortak · kur_log · kur_kosu · kur_karne · kur_vaka).
ALAN = ("Robotlar", "Bilinc/kartlar", "Bilinc/recla/OLGULAR.md", "Bilinc/recla/vakalar")
ATLA = {".venv", "node_modules", ".git", "__pycache__"}


class KesitDurdu(SystemExit):
    """Kesit kurulamadı. Görünüm yarım kalmasın diye durur."""


_LIBC = ctypes.CDLL(ctypes.util.find_library("c"), use_errno=True)
def klonla(kaynak, hedef):
    if not hasattr(_LIBC, "clonefile"):
        raise KesitDurdu("kesit: clonefile yok (yalnız macOS APFS)")
    if _LIBC.clonefile(os.fsencode(str(kaynak)), os.fsencode(str(hedef)), 0) != 0:
        e = ctypes.get_errno()
        raise KesitDurdu("kesit: klonlanamadı (%s): %s" % (os.strerror(e), kaynak))


def kur(an, hedef, kaynak=KAYNAK):
    t = an.timestamp()
    hedef = pathlib.Path(hedef)
    if hedef.exists() and any(hedef.iterdir()):
        raise KesitDurdu("kesit: hedef boş değil: %s" % hedef)
    say = {"dosya": 0, "dizin": 0, "sonra_dogan": 0, "sonra_degisen": []}
    for alan in ALAN:
        k = kaynak/alan
        if not k.exists():
            raise KesitDurdu("kesit: ölçüm kaynağı yok: %s" % k)
        if k.stat().st_birthtime > t:
            say["sonra_dogan"] += 1
            continue
        if k.is_file():
            (hedef/alan).parent.mkdir(parents=True, exist_ok=True)
            klonla(k, hedef/alan)
            say["dosya"] += 1
            if k.stat().st_mtime > t:
                say["sonra_degisen"].append(alan)
            continue
        for kok, dizinler, dosyalar in os.walk(k):
            p = pathlib.Path(kok)
            yer = hedef/p.relative_to(kaynak)
            yer.mkdir(parents=True, exist_ok=True)
            say["dizin"] += 1
            kalan = []
            for d in sorted(dizinler):
                q = p/d
                if d in ATLA or q.is_symlink():
                    continue
                if q.stat().st_birthtime > t:
                    say["sonra_dogan"] += 1
                    continue
                kalan.append(d)
            dizinler[:] = kalan
            for f in sorted(dosyalar):
                q = p/f
                if q.is_symlink():
                    continue
                if q.stat().st_birthtime > t:
                    say["sonra_dogan"] += 1
                    continue
                klonla(q, yer/f)
                say["dosya"] += 1
                if q.stat().st_mtime > t:                      # SINIR'daki durum: görünür kalsın, gizlenmesin
                    say["sonra_degisen"].append(str(q.relative_to(kaynak)))
    return say


if __name__ == "__main__":
    if len(sys.argv) != 3:
        raise SystemExit("kullanım: python3 kesit.py <YYYY-MM-DDTHH:MM:SS> <boş hedef dizin>")
    an = datetime.datetime.fromisoformat(sys.argv[1])
    say = kur(an, sys.argv[2])
    print("kesit %s · kaynak %s · klonlanan dosya %d · dizin %d · kesitten sonra doğan (girmedi) %d · kesitten sonra "
          "değişmiş, bugünkü içerikle girdi %d" % (an.isoformat(), KAYNAK, say["dosya"], say["dizin"], say["sonra_dogan"],
                                                  len(say["sonra_degisen"])))
    for y in sorted(say["sonra_degisen"])[:10]:
        print("  değişmiş: %s" % y)
