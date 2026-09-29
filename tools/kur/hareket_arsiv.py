# -*- coding: utf-8 -*-
"""Hareket arşivi: eski dökümleri SIKIŞTIRIP $/_arsiv/log/ altına TAŞIR. Silme yok, sayaç etkilenmez.

NEDEN (plan, söz alıntısı DEĞİL): 25-CANLI-PLAN K22 · K23 (Context :427 ve karar tablosu): sayaç asla eksilmez, altındaki log zamanla
arşivlenir. Planın orada "birebir" diye yazdığı 26 Eyl sözünün döküm karşılığı yok (soz_topla bul, 538 döküm: 0). Sayaç (tools/kur/hareket_sayac.py) her yanıtı, çağrıyı, dökümü defterine bir kez yazar ve yayına MAX(yüksek su, SUM) verir;
döküm yerinden kalktığında defterdeki satırı ve imleci kalır, sayı düşmez. Bu betik yalnız dökümün YERİNİ değiştirir.

KURAL (her dosya için, hepsi sağlanmazsa dosyaya DOKUNULMAZ):
  1 · son yazımı en az --gun gün önce (varsayılan 30: Claude Code'un varsayılan temizlik süresi; o silmeden önce arşivde olsun)
  2 · sayaç defteri dosyayı SONUNA KADAR okumuş: imleçte aynı inode, ofset = boyut, aynı mtime (önce bir sayaç turu koşulur)
  3 · hedef: $/_arsiv/log/<kaynak>/<göreli yol>.gz (RECLA_ARSIV_KOK); hedef varsa ve içeriği farklıysa DUR (üzerine yazılmaz)
  4 · sıkıştır → geçici dosya → fsync → AÇ ve SHA-256'yı kaynakla karşılaştır → yeniden adlandır → defterin arsiv tablosuna yaz
  5 · yalnız --uygula ile ve ancak 4 geçtiyse kaynak yerinden kaldırılır (taşıma). --kopyala: kaynak yerinde kalır.
Varsayılan KURU: ne taşınacağını ve kaç bayt olduğunu yazar, hiçbir dosyaya dokunmaz.

  python3 tools/kur/hareket_arsiv.py                 kuru (sayaç turu + liste; dosyaya dokunmaz)
  python3 tools/kur/hareket_arsiv.py --gun 45        eşik
  python3 tools/kur/hareket_arsiv.py --kopyala       arşive yaz, kaynak yerinde kalsın
  python3 tools/kur/hareket_arsiv.py --uygula        arşive yaz, doğrula, sonra kaynağı kaldır (taşı)
  python3 tools/kur/hareket_arsiv.py --sina          kırmızı/yeşil (sahte kökler; gerçek döküm okunmaz, taşınmaz)

Kaynak izi: a0GjG6td "Log everything - every action auditable" (kareler-ocr.jsonl:7568). Sıkıştırma, sha doğrulaması, eşik: ders
kapsamıyor [TÜRETİLDİ]. Kök kural "silme yok (taşı)": $/CLAUDE.md §4.
"""
import datetime as dt
import gzip, hashlib, json, os, pathlib, shutil, stat, sys, time

KUR = pathlib.Path(__file__).resolve().parent
sys.path.insert(0, str(KUR))
import hareket as H             # noqa: E402
import hareket_sayac as HSY     # noqa: E402

ARSIV_KAYNAK = ("oturum", "masaustu", "robot")      # eylem defteri küçük ve şefin kaydı: taşınmaz


def arsiv_kok():
    return pathlib.Path(os.environ.get("RECLA_ARSIV_KOK", str(H.OLCUM_KOK / "_arsiv" / "log")))


def _sha(yol, gz=False):
    h = hashlib.sha256()
    with (gzip.open(yol, "rb") if gz else open(yol, "rb")) as f:
        for parca in iter(lambda: f.read(1 << 20), b""):
            h.update(parca)
    return h.hexdigest()


def adaylar(db, gun, simdi=None):
    """(kaynak, yol, göreli, boyut, neden|None). neden None = taşınabilir; değilse neden yazılır, dosyaya dokunulmaz."""
    simdi = simdi or time.time()
    esik = simdi - gun * 86400
    k = HSY.kokler()
    for kaynak in ARSIV_KAYNAK:
        kok = k[kaynak]
        if not kok.is_dir():
            continue
        for p, rel in HSY.dosyalar(kaynak, kok):
            try:
                st = os.stat(p)
            except OSError:
                continue
            if st.st_mtime > esik:
                continue
            r = db.execute("select cihaz, inode, ofset, mtime from imlec where yol = ?", (str(p),)).fetchone()
            if r is None:
                yield kaynak, p, rel, st.st_size, "sayaç defterinde yok"
            elif (r[0], r[1]) != (st.st_dev, st.st_ino) or r[2] != st.st_size or r[3] != st.st_mtime:
                yield kaynak, p, rel, st.st_size, "sayaç sonuna kadar okumamış"
            else:
                yield kaynak, p, rel, st.st_size, None


def _klasor_yalniz_sahip(kok, klasor):
    """Arşiv kökünden hedef klasöre kadar her klasör 700 doğar ve 700 kalır: kaynak dökümler 600, arşivi başka hesap okumasın."""
    klasor.mkdir(mode=0o700, parents=True, exist_ok=True)
    x = klasor
    while True:
        try:
            os.chmod(str(x), 0o700)
        except OSError:
            pass
        if x == kok or x.parent == x:
            break
        x = x.parent


def tasi(db, kaynak, p, rel, kip):
    """Bir dosya: sıkıştır → doğrula → (kip 'tasi' ise) kaynağı kaldır. Dönüş: 'arsivlendi' | 'tasindi' | 'zaten' | hata metni."""
    kok = arsiv_kok()
    hedef = kok / kaynak / (rel + ".gz")
    kaynak_sha = _sha(p)
    if hedef.exists():
        if _sha(hedef, gz=True) != kaynak_sha:
            return "hedef var ve içeriği farklı: DOKUNULMADI"
        HSY._yalniz_sahip(hedef)                                   # önceki sürümün 644 bıraktığı arşiv de 600'e iner
        durum = "zaten"
    else:
        _klasor_yalniz_sahip(kok, hedef.parent)
        gecici = hedef.with_name(hedef.name + ".yaziliyor")
        with open(p, "rb") as g, os.fdopen(os.open(str(gecici), os.O_CREAT | os.O_WRONLY | os.O_TRUNC, 0o600), "wb") as ham:
            os.fchmod(ham.fileno(), 0o600)                         # önceden kalmış geçici dosya da 600
            with gzip.GzipFile(fileobj=ham, mode="wb", compresslevel=9, mtime=int(os.stat(p).st_mtime)) as z:
                shutil.copyfileobj(g, z, 1 << 20)
            ham.flush()
            os.fsync(ham.fileno())
        if _sha(gecici, gz=True) != kaynak_sha:
            return "arşiv kopyası doğrulanmadı: kaynak yerinde"   # geçici dosya kalır, kanıt olarak
        os.replace(str(gecici), str(hedef))
        durum = "arsivlendi"
    with db:
        db.execute("insert or ignore into arsiv (yol, hedef, boyut, sha256, zaman) values (?,?,?,?,?)",
                   (str(p), str(hedef), os.stat(p).st_size, kaynak_sha, HSY.utc_metin(dt.datetime.now(dt.timezone.utc))))
    if kip == "tasi":
        if _sha(p) != kaynak_sha:                                  # doğrulama ile kaldırma arasında değiştiyse dokunma
            return "kaynak doğrulamadan sonra değişti: yerinde"
        os.remove(str(p))
        return "tasindi"
    return durum


def kos(gun=30, kip="kuru", simdi=None):
    t, s, _ = HSY.tur_kos()                                        # önce defter dosyaları sonuna kadar okusun
    db = t.db
    rapor = {"uygun": 0, "uygun_bayt": 0, "atlanan": {}, "sonuc": {}}
    for kaynak, p, rel, boyut, neden in list(adaylar(db, gun, simdi)):
        if neden:
            rapor["atlanan"][neden] = rapor["atlanan"].get(neden, 0) + 1
            continue
        rapor["uygun"] += 1
        rapor["uygun_bayt"] += boyut
        if kip != "kuru":
            r = tasi(db, kaynak, p, rel, kip)
            rapor["sonuc"][r] = rapor["sonuc"].get(r, 0) + 1
    t2, s2, _ = HSY.tur_kos()                                      # sonra: sayaç düşmedi mi (defter + yüksek su)
    rapor["sayac_once"] = {x: s["birim"].get(x) for x in ("jeton", "cagri", "dokum", "yanit")}
    rapor["sayac_sonra"] = {x: s2["birim"].get(x) for x in ("jeton", "cagri", "dokum", "yanit")}
    t.db.close()
    t2.db.close()
    return rapor


def sina():
    import tempfile
    sonuc = []

    def kontrol(ad, kosul, ayrinti=""):
        sonuc.append((ad, bool(kosul)))
        print("  %s %s%s" % ("✅" if kosul else "❌", ad, ("  · " + str(ayrinti)[:200]) if ayrinti and not kosul else ""))

    asil = {k: os.environ.get(k) for k in ("RECLA_SAYAC_CC", "RECLA_SAYAC_COWORK", "RECLA_SAYAC_ROBOT", "RECLA_SAYAC_EYLEM",
                                           "RECLA_SAYAC_MASTERS", "RECLA_SAYAC_DEFTER", "RECLA_SAYAC_GIT", "N8N_API_KEY", "RECLA_ARSIV_KOK",
                                           "RECLA_SAYAC_BASILI")}
    d = pathlib.Path(tempfile.mkdtemp(prefix="hareket-arsiv-sina-"))
    try:
        cc = d / "cc"
        os.environ.update(RECLA_SAYAC_CC=str(cc), RECLA_SAYAC_COWORK=str(d / "yok"), RECLA_SAYAC_ROBOT=str(d / "yok"),
                          RECLA_SAYAC_EYLEM=str(d / "yok"), RECLA_SAYAC_MASTERS=str(d / "yok"), RECLA_SAYAC_DEFTER=str(d / "defter.sqlite"),
                          RECLA_SAYAC_GIT="", N8N_API_KEY="", RECLA_ARSIV_KOK=str(d / "_arsiv" / "log"),
                          RECLA_SAYAC_BASILI="")

        def dokum(ad, n, yas_gun):
            p = cc / "proje" / ad
            p.parent.mkdir(parents=True, exist_ok=True)
            with open(p, "w", encoding="utf-8") as f:
                for i in range(n):
                    f.write(json.dumps({"type": "assistant", "sessionId": ad, "timestamp": "2026-08-01T00:00:%02dZ" % i, "message": {
                        "id": "%s_%d" % (ad, i), "usage": {"input_tokens": 1, "output_tokens": 2, "cache_read_input_tokens": 100,
                                                          "cache_creation_input_tokens": 0},
                        "content": [{"type": "tool_use", "id": "t_%s_%d" % (ad, i), "name": "Read", "input": {}}]}}) + "\n")
            eski = time.time() - yas_gun * 86400
            os.utime(p, (eski, eski))
            return p

        eski1 = dokum("eski1.jsonl", 3, 40)
        eski2 = dokum("eski2.jsonl", 2, 35)
        yeni = dokum("yeni.jsonl", 4, 2)
        t, s0, _ = HSY.tur_kos()
        t.db.close()
        # okunmamış eski dosya: sayaç turundan SONRA eklenmiş satır (mtime yine eski) → taşınmaz
        with open(eski2, "a", encoding="utf-8") as f:
            f.write(json.dumps({"type": "assistant", "sessionId": "x", "message": {"id": "m9", "usage": {"input_tokens": 1},
                                                                                    "content": []}}) + "\n")
        o = time.time() - 35 * 86400
        os.utime(eski2, (o, o))
        db = HSY.defter_ac()
        liste = {p.name: neden for _, p, _, _, neden in adaylar(db, 30)}
        db.close()
        kontrol("kuru: 30 günden eski ve sonuna kadar okunmuş 1 dosya uygun; okunmamış kısmı olan eski dosya atlanır; 2 günlük dosya listede yok",
                liste == {"eski1.jsonl": None, "eski2.jsonl": "sayaç sonuna kadar okumamış"}, liste)
        # --uygula: kos() önce tur koşar (eski2 de okunur), sonra taşır, sonra tur: sayaç düşmez
        r = kos(30, "tasi")
        hedef1 = d / "_arsiv" / "log" / "oturum" / "proje" / "eski1.jsonl.gz"
        kontrol("uygula: iki eski dosya arşivde (.gz), kaynak yerinden kalktı, yeni dosya yerinde",
                r["sonuc"] == {"tasindi": 2} and hedef1.exists() and not eski1.exists() and not eski2.exists() and yeni.exists(), r)
        kontrol("arşiv kopyası açılınca kaynakla bayt bayt aynı (3 satır, JSON)",
                len(gzip.open(hedef1, "rt", encoding="utf-8").read().splitlines()) == 3)
        izin = {str(x.relative_to(d)): stat.S_IMODE(os.stat(x).st_mode)
                for x in (hedef1, hedef1.parent, hedef1.parent.parent, d / "_arsiv" / "log")}
        kontrol("arşiv yalnız sahibince okunur: .gz 600, arşiv klasörleri 700 (kaynak dökümler 600; iki kullanıcılı Mac)",
                izin[str(hedef1.relative_to(d))] == 0o600 and all(v == 0o700 for k, v in izin.items() if not k.endswith(".gz")),
                {k: oct(v) for k, v in izin.items()})
        kontrol("sayaç düşmedi (jeton · çağrı · döküm · yanıt aynı ya da büyük)",
                all(r["sayac_sonra"][x] >= r["sayac_once"][x] for x in r["sayac_once"]) and r["sayac_sonra"]["cagri"] == 9, r)
        # yeni sayaç turu da düşürmez; arsiv tablosu satırı silinemez
        t, s1, _ = HSY.tur_kos()
        kontrol("taşımadan sonraki tur: çağrı 9, döküm 3 (taşınan döküm sayıda kalır)", s1["birim"]["cagri"] == 9 and s1["birim"]["dokum"] == 3,
                (s1["birim"]["cagri"], s1["birim"]["dokum"]))
        kontrol("defterin arsiv tablosunda 2 satır (yol · hedef · sha256)", t.db.execute("select count(*) from arsiv where sha256 is not null").fetchone()[0] == 2)
        t.db.close()
        # hedef var ve içeriği farklı → dokunulmaz
        catisma = dokum("catisma.jsonl", 1, 50)
        hc = d / "_arsiv" / "log" / "oturum" / "proje" / "catisma.jsonl.gz"
        with gzip.open(hc, "wt") as f:
            f.write("başka içerik\n")
        r2 = kos(30, "tasi")
        kontrol("hedefte farklı içerik: kaynak yerinde, üzerine yazılmadı", catisma.exists() and r2["sonuc"].get("hedef var ve içeriği farklı: DOKUNULMADI") == 1, r2)
        # --kopyala: kaynak yerinde kalır
        kopya = dokum("kopya.jsonl", 1, 60)
        r3 = kos(30, "kopyala")
        kontrol("kopyala: arşivde var, kaynak yerinde", kopya.exists() and (d / "_arsiv" / "log" / "oturum" / "proje" / "kopya.jsonl.gz").exists(), r3)
    finally:
        for k, v in asil.items():
            if v is None:
                os.environ.pop(k, None)
            else:
                os.environ[k] = v
        shutil.rmtree(str(d), ignore_errors=True)
    kalan = [a for a, ok in sonuc if not ok]
    print("hareket_arsiv sınama: %d/%d yeşil%s" % (len(sonuc) - len(kalan), len(sonuc), (" · KALAN: " + " | ".join(kalan)) if kalan else ""))
    return 0 if not kalan else 1


def main(argv):
    if "--sina" in argv:
        return sina()
    gun = int(argv[argv.index("--gun") + 1]) if "--gun" in argv else 30
    kip = "tasi" if "--uygula" in argv else ("kopyala" if "--kopyala" in argv else "kuru")
    r = kos(gun, kip)
    print("ARŞİV (%s · eşik %d gün · hedef %s): uygun %d dosya, %s bayt · atlanan %s · sonuç %s · sayaç önce %s · sonra %s" % (
        kip, gun, arsiv_kok(), r["uygun"], HSY._bin(r["uygun_bayt"]), json.dumps(r["atlanan"], ensure_ascii=False),
        json.dumps(r["sonuc"], ensure_ascii=False), json.dumps(r["sayac_once"]), json.dumps(r["sayac_sonra"])))
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
