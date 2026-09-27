#!/usr/bin/env python3
"""
Recla — ROBOT HAREKETİ · SINIF SAYAÇLARI SINAMASI  (0078 + 0082 + 0083 + 0088, gerçek sayaçlarla)
==================================================================================================
Kullanıcı 27 Eyl (birebir): "sadece uretilen hareket olamaz her sey hareket" · "Log everything - every action auditable."
İki veritabanında koşar (robot_hareket_ajan_sinama.py düzeni):

  (A) YALITILMIŞ: <db>_sinif sıfırdan: shim → SUPABASE VARSAYILAN YETKİLERİ (anon'a her yeni tablo ve fonksiyon "grant all") →
      0078 → 0082 → 0083 → 0088. "anon sayaç tablosunu, yazıcıyı, proxy sayacını, özet yardımcısını kullanamaz" iddiası yetki
      VERİLMİŞKEN göçün kendi revoke'larıyla ölçülür. Sayaç ekle-yalnız (greatest + eksilme/silme tetiği), kırmızı paket hepsi ya
      da hiç, hata metni değer yankılamaz, okuyucu oturum kimliği ve araç dökümü basmaz.
  (B) YIĞIN: <db> (calistir.sh'ın bütün migration'larla kurduğu veritabanı), BEGIN … ROLLBACK: sürüm 4 yazımı + proxy sayacı
      (chat_messages gerçek tablo) + anon okuyucu.

Paketler tools/kur/hareket.py'nin GERÇEK kuru çıktısı (`--kuru --json --surum 4`, ağsız: RECLA_HAREKET_DIS=0); ajan kökü yoksa (CI)
sabit küçük paketler. Yazıcı n8n akışının DOSYADAKİ sorgusuyla.

  python3 robot_hareket_sinif_sinama.py <veritabani>
  PGHOST_ARG="-h 127.0.0.1 -p 5499 -U postgres"   (calistir.sh ile aynı değişken)

Çıkış kodu 0 = hepsi yeşil.
"""
import json, os, re, shlex, subprocess, sys

DB = sys.argv[1] if len(sys.argv) > 1 else "recla_test"
YALITIK = DB + "_sinif"
REPO = os.environ.get("RECLA_REPO", os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..")))
HOST = shlex.split(os.environ.get("PGHOST_ARG", "-h /var/run/postgresql -U postgres"))
SONUC = []
PY = [sys.executable, os.path.join(REPO, "tools", "kur", "hareket.py")]
ORTAM = dict(os.environ, N8N_API_KEY="", RECLA_HAREKET_DIS="0")
SIRLAR = ("kirlangic", "Kırlangıç", "/Users/", "gizli", "Failing row", "ghp_")
Z = "2026-09-25T16:43:00+03:00"
G = "2026-09-25"


def psql(sql, db, rol=None):
    on = ("set role %s;\n" % rol) if rol else ""
    r = subprocess.run(["psql", *HOST, "-d", db, "-v", "ON_ERROR_STOP=1", "-Atq", "-f", "-"],
                       input=on + sql, capture_output=True, text=True)
    return r.returncode, r.stdout.strip(), r.stderr.strip()


def kontrol(ad, kosul, ayrinti=""):
    SONUC.append((ad, bool(kosul)))
    print("  %s %s%s" % ("✅" if kosul else "❌", ad, ("  · " + ayrinti) if ayrinti and not kosul else ""))


def akis_sorgusu():
    wf = json.load(open(os.path.join(REPO, "n8n-workflows", "robot-hareket.json"), encoding="utf-8"))
    n = next(x for x in wf["nodes"] if x["name"] == "Hareket yaz (0078)")
    return n["parameters"]["query"].strip().rstrip(";")


def lit(v):
    return "'" + str(v).replace("'", "''") + "'"


def yaz(paket, db, on=""):
    sql = on + "prepare q_yaz(text) as %s;\nexecute q_yaz(%s);\n" % (AKIS, lit(json.dumps(paket, ensure_ascii=False)))
    return psql(sql, db)


def kayit_satiri(id_, **ek):
    s = {"id": id_, "zaman": Z, "robot": "kurulum", "tur": "kosu", "sonuc": "basarili", "pr": None, "sure_sn": 60,
         "kanit_yolu": "/robots/kurulum/log", "kaynak": "kayit", "etiket": "geo_teshis", "sahip": "recla", "ozet": None,
         "tus": None, "arac": None, "jeton": None, "ust": None, "adimlar": None}
    s.update(ek)
    return s


def paketler():
    """(sürüm 4 paketleri, açıklama). Gerçek kuru çıktı: ana (+ ilk 5000 sayaç) · kalan sayaç paketleri · ajan paketleri."""
    r = subprocess.run(PY + ["--kuru", "--json", "--surum", "4"], capture_output=True, text=True, env=ORTAM)
    if r.returncode == 0:
        p = json.loads(r.stdout)["paketler"]
        if p and p[0].get("siniflar"):
            return p, "gerçek kuru çıktı"
    k = {"git": {"durum": "okundu", "satir": 2}, "oturum": {"durum": "okundu", "satir": 3, "dosya": 1, "suruyor": 0}}
    ana = {"surum": 4, "sv": 1, "kaynaklar": k,
           "satirlar": [kayit_satiri("a" * 40), kayit_satiri("b" * 40, robot="insan", tur="birlesme", etiket="dal_esitleme",
                                                             kaynak="git", kanit_yolu=None)],
           "siniflar": [["oturum", "aaaaaaaa", G, "H3", "", 19], ["oturum", "aaaaaaaa", G, "H1", "", 4],
                        ["oturum", "aaaaaaaa", G, "H4", "izin", 1], ["oturum", "-", G, "H3", "bash", 11],
                        ["oturum", "aaaaaaaa", G, "H25", "cikti", 120], ["oturum", "-", G, "H25", "cikti_buyuk", 100]]}
    return [ana], "sabit küçük paketler (ajan kökü yok)"


SUPABASE_VARSAYILAN = """
alter default privileges in schema public grant all on tables    to anon, authenticated, service_role;
alter default privileges in schema public grant all on functions to anon, authenticated, service_role;
alter default privileges in schema public grant all on sequences to anon, authenticated, service_role;
"""


def kur_yalitik():
    subprocess.run(["psql", *HOST, "-d", "postgres", "-qc", "drop database if exists %s;" % YALITIK], capture_output=True)
    if subprocess.run(["psql", *HOST, "-d", "postgres", "-qc", "create database %s;" % YALITIK], capture_output=True).returncode:
        sys.exit("❌ %s kurulamadı" % YALITIK)
    for dosya in ("supabase/tests/00_supabase_shim.sql", None, "supabase/migrations/0078_robot_hareket.sql",
                  "supabase/migrations/0082_robot_hareket_sahip.sql", "supabase/migrations/0083_robot_hareket_ajan.sql",
                  "supabase/migrations/0088_robot_hareket_sinif.sql", "supabase/migrations/0088_robot_hareket_sinif.sql"):
        sql = SUPABASE_VARSAYILAN if dosya is None else open(os.path.join(REPO, dosya), encoding="utf-8").read()
        rc, _, e = psql(sql, YALITIK)                                  # 0088 iki kez: yeniden koşulabilir (idempotent) olmalı
        if rc:
            sys.exit("❌ %s: %s" % (dosya or "varsayılan yetkiler", e[:400]))


def kume(db, tablo, ad):
    d = psql("select pg_get_constraintdef(oid) from pg_constraint where conrelid = '%s'::regclass and conname = '%s';" % (tablo, ad), db)[1]
    return sorted(set(re.findall(r"'([^']*)'::text", d)))


def main():
    global AKIS
    AKIS = akis_sorgusu()
    p4, kaynak = paketler()
    ana = p4[0]
    sinif_paket = [p for p in p4 if p.get("surum") == 4]
    n_sayac = sum(len(p["siniflar"]) for p in sinif_paket)
    print("▸ paketler: sürüm 4 %d paket (%d sayaç, ana %d satır) · toplam %d paket · %s" % (
        len(sinif_paket), n_sayac, len(ana["satirlar"]), len(p4), kaynak))
    sozluk = json.loads(subprocess.run(PY + ["--sozluk-json"], capture_output=True, text=True, env=ORTAM).stdout)

    print("▸ (A) yalıtılmış: shim + Supabase varsayılan yetkileri + 0078 + 0082 + 0083 + 0088 (0088 iki kez)")
    kur_yalitik()
    db = YALITIK
    q = lambda sql, rol=None: psql(sql, db, rol)[1]

    # kümeler = hareket.py
    kontrol("kaynak kümesi = hareket.py SINIF_KAYNAK", kume(db, "robot_hareket_sinif", "robot_hareket_sinif_kaynak_check") == sorted(sozluk["sinif_kaynak"]))
    kontrol("sınıf kümesi = hareket_sinif.SINIF (H1-H26)", kume(db, "robot_hareket_sinif", "robot_hareket_sinif_sinif_check") == sorted(sozluk["sinif"]))
    kontrol("alt kümesi = hareket.py ALT_KOD (%d kod)" % len(sozluk["alt_kod"]),
            kume(db, "robot_hareket_sinif", "robot_hareket_sinif_alt_check") == sorted(sozluk["alt_kod"]))
    kontrol("tür kümesi = hareket.py TUR (0088 türe dokunmaz)", kume(db, "robot_hareket", "robot_hareket_tur_check") == sorted(sozluk["tur"]))
    tohum = dict((r.split("|")[0], r.split("|")[1:]) for r in q("select kod||'|'||tr||'|'||en from robot_hareket_etiket;").splitlines())
    kontrol("etiket tohumu (0078 + 0082 + 0083 + 0088) = hareket.py ETIKET (%d kod)" % len(tohum),
            tohum == {k: list(v) for k, v in sozluk["etiket"].items()})

    # yetki: anon hiçbir iç parçaya dokunamaz
    for ad, sql in (("sayaç tablosunu okuyamaz", "select count(*) from robot_hareket_sinif;"),
                    ("yazıcıyı çağıramaz", "select robot_hareket_yaz('{\"surum\":4}'::jsonb);"),
                    ("0083 yazıcısını (yaz3) çağıramaz", "select robot_hareket_yaz3('{\"surum\":3}'::jsonb);"),
                    ("proxy sayacını çağıramaz", "select proxy_cagri_gunluk(30);"),
                    ("sınıf özeti yardımcısını çağıramaz", "select robot_hareket_sinif_ozet();")):
        rc, _, e = psql(sql, db, "anon")
        kontrol("anon %s (yetki VERİLMİŞKEN revoke)" % ad, rc != 0 and "permission denied" in e, e[:120])

    # eski sürümler değişmeden: 0083 yazıcısına devir
    v3 = {"surum": 3, "satirlar": [kayit_satiri("c" * 40)], "kaynaklar": {"git": {"durum": "okundu", "satir": 1}}}
    rc, o, e = yaz(v3, db)
    kontrol("sürüm 3 paket 0083 yazıcısına gider (bugünkü toplayıcı)", rc == 0 and json.loads(o).get("surum") == 3, (o + e)[:200])
    rc, o, e = yaz({"surum": 1, "satirlar": [{k: v for k, v in kayit_satiri("d" * 40).items() if k in (
        "id", "zaman", "robot", "tur", "sonuc", "pr", "sure_sn", "kanit_yolu", "kaynak", "etiket")}]}, db)
    kontrol("sürüm 1 paket de yazılır", rc == 0 and json.loads(o).get("gelen") == 1, (o + e)[:200])

    # sürüm 4: gerçek paketler
    once = int(q("select count(*) from robot_hareket;"))
    toplam_gelen = 0
    for p in p4:
        rc, o, e = yaz(p, db)
        if rc:
            kontrol("sürüm %s paketi yazıldı" % p.get("surum"), False, e[:300])
            break
        toplam_gelen += json.loads(o).get("sinif_gelen", 0)
    satir_sayac = int(q("select count(*) from robot_hareket_sinif;"))
    kontrol("sürüm 4: %d sayaç geldi = tabloda %d satır" % (toplam_gelen, satir_sayac), toplam_gelen == n_sayac == satir_sayac)
    kontrol("sürüm 4: ana satırlar da yazıldı (0083 yazıcısı)", int(q("select count(*) from robot_hareket;")) > once)
    esit = [s for s in ana["satirlar"] if s["etiket"] == "dal_esitleme"]
    kontrol("dal eşitleme satırı 'dal_esitleme' etiketiyle kabul edildi (%d)" % len(esit),
            int(q("select count(*) from robot_hareket where etiket = 'dal_esitleme';")) == len(esit) > 0)
    nb = json.loads(q("select kaynaklar from robot_hareket_nabiz where tek;") or "{}")
    kontrol("nabız: eski kaynaklar + yeni kaynak durumu (oturum)", "oturum" in nb and "git" in nb, str(list(nb)))

    # ekle-yalnız
    toplam = lambda: q("select coalesce(sum(sayi), 0) from robot_hareket_sinif;")
    t0 = toplam()
    kucuk = dict(ana, satirlar=[], siniflar=[x[:5] + [max(1, x[5] - 1)] for x in ana["siniflar"]])
    rc, o, e = yaz(kucuk, db)
    kontrol("küçülen sayaç paketi yazılır ama sayı DÜŞMEZ (greatest): toplam %s = %s" % (t0, toplam()), rc == 0 and toplam() == t0, e[:200])
    buyuk = dict(ana, satirlar=[], siniflar=[ana["siniflar"][0][:5] + [ana["siniflar"][0][5] + 5]])
    rc, o, e = yaz(buyuk, db)
    kontrol("artan sayaç güncellenir (+5)", rc == 0 and int(toplam()) == int(t0) + 5 and json.loads(o).get("sinif_guncellenen") == 1, (o + e)[:200])
    kontrol("satırsız (yalnız sayaç) paket nabzı tazelemez (D5)",
            q("select gelen from robot_hareket_nabiz where tek;") != "0")
    for ad, sql in (("eksilten güncelleme", "update robot_hareket_sinif set sayi = sayi - 1 where sayi > 1;"),
                    ("silme", "delete from robot_hareket_sinif;"), ("truncate", "truncate robot_hareket_sinif;"),
                    ("anahtar değiştirme", "update robot_hareket_sinif set gun = gun - 1;")):
        rc, _, e = psql(sql, db, "service_role")
        kontrol("service_role bile: %s REDDEDİLİR (tetik)" % ad, rc != 0 and toplam() == str(int(t0) + 5), e[:120])

    # kırmızı paketler: hepsi ya da hiç, hata değer yankılamaz
    sayac_once, satir_once = satir_sayac, q("select count(*) from robot_hareket;")
    taban = ["oturum", "bbbbbbbb", G, "H1", "", 1]
    kirmizi = [("alt serbest metin", dict(ana, siniflar=[taban[:4] + ["kirlangic", 1]])),
               ("oturum yol", dict(ana, siniflar=[["oturum", "/Users/ali/gizli", G, "H1", "", 1]])),
               ("kaynak kümede yok", dict(ana, siniflar=[["github", "-", G, "H1", "", 1]])),
               ("gelecek gün", dict(ana, siniflar=[taban[:2] + ["2099-01-01"] + taban[3:]])),
               ("sayı kesirli", dict(ana, siniflar=[taban[:5] + [1.5]])),
               ("negatif sayı", dict(ana, siniflar=[taban[:5] + [-3]])),
               ("yedi parça", dict(ana, siniflar=[taban + ["Kırlangıç"]])),
               ("sv yok", {k: v for k, v in ana.items() if k != "sv"}),
               ("üst alanda serbest metin", dict(ana, not_="Kırlangıç")),
               ("yeni kaynak durumunda fazla alan", dict(ana, kaynaklar={"oturum": {"durum": "okundu", "yol": "/Users/ali"}})),
               ("20 001 sayaç", dict(ana, siniflar=[taban] * 20001))]
    for ad, p in kirmizi:
        p = {("not" if k == "not_" else k): v for k, v in p.items()}
        if ad == "alt serbest metin" or ad == "oturum yol":
            p["satirlar"] = [kayit_satiri("e" * 40)]                    # satır da geri alınmalı (hepsi ya da hiç)
        rc, _, e = yaz(p, db)
        sizan = [x for x in SIRLAR if x in e]
        kontrol("KIRMIZI · %s → reddedildi, tablo değişmedi, hata değer yankılamıyor" % ad,
                rc != 0 and not sizan and q("select count(*) from robot_hareket_sinif;") == str(sayac_once)
                and q("select count(*) from robot_hareket;") == satir_once, (e[:160] + " sızan=%s" % sizan))

    # okuyucular (anon)
    rc, o, e = psql("select robot_hareket_oku(3);", db, "anon")
    d = json.loads(o) if rc == 0 else {}
    si = d.get("sinif") or {}
    kontrol("anon /robots okuyucusu: yazici 4 + sinif (toplam · g7 · bugün · kaynak · alt · proxy)",
            d.get("yazici") == 4 and set(si) >= {"toplam", "g7", "bugun", "kaynak", "alt", "proxy", "sv"}, (o + e)[:200])
    # B5 (denetçi #89, şef kararı): anon proxy'den YALNIZ toplam çıkar (gün/7 gün/bugün/sağlayıcı dökümü yok; müşteri verisi en az yetki)
    kontrol("anon proxy bölümü yalnız toplam: {cagri30} (bugün · 7 gün · sağlayıcı dökümü yok)",
            set((si.get("proxy") or {}).keys()) == {"cagri30"}, json.dumps(si.get("proxy"))[:200])
    oturumlar = {x[1] for p in sinif_paket for x in p["siniflar"] if x[1] != "-"}
    metin = json.dumps(d)
    kontrol("anon cevabında oturum kısa kimliği 0/%d · H3 araç dökümü yok · maliyet yok" % len(oturumlar),
            not any(o_ in metin for o_ in oturumlar) and "H3" not in (si.get("alt") or {}) and "maliyet" not in metin)
    beklenen_h3 = sum(x[5] for p in sinif_paket for x in p["siniflar"] if x[3] == "H3" and x[4] == "")
    kontrol("okuyucunun H3 toplamı = paketlerin H3 toplamı + 5 (artan sayaç sınaması; %d)" % beklenen_h3,
            int(si.get("toplam", {}).get("H3", 0)) in (beklenen_h3, beklenen_h3 + 5))
    rc, o, e = psql("select robot_hareket_konusmali_oku(3);", db, "anon")
    kontrol("anon /robots/hareket-tam okuyucusu da yazici 4 + sinif", rc == 0 and json.loads(o).get("yazici") == 4 and "sinif" in json.loads(o))
    rc, o, e = psql("select robot_hareket_sahip_oku('recla', 3);", db, "anon")
    kontrol("müşteri/portal okuyucusu yazici 4, sınıf tablosu YOK (K51)", rc == 0 and json.loads(o).get("yazici") == 4 and "sinif" not in json.loads(o))
    kontrol("yalıtılmışta chat_messages yok → proxy sayacı '[]' (uydurma 0 yok)", q("select proxy_cagri_gunluk(30);", "service_role") == "[]")
    kontrol("okuyucular STABLE", q("select string_agg(provolatile::text, '' order by proname) from pg_proc where proname in "
                                  "('robot_hareket_oku','robot_hareket_konusmali_oku','robot_hareket_sahip_oku','robot_hareket_sinif_ozet',"
                                  "'proxy_cagri_gunluk');") == "sssss")

    print("▸ (B) yığın: %s (bütün migration'lar) · BEGIN … ROLLBACK" % DB)
    rc, o, e = yaz(ana, DB, on="begin;\n")
    kontrol("yığında sürüm 4 yazıcı çalışır", rc == 0 and json.loads(o.splitlines()[-1]).get("surum") == 4, e[:200])
    psql("rollback;", DB)
    rc, o, e = psql("begin; select jsonb_typeof(proxy_cagri_gunluk(30)); rollback;", DB, "service_role")
    kontrol("yığında proxy sayacı gerçek chat_messages üstünde koşar", rc == 0 and "array" in o, e[:200])
    rc, o, e = psql("begin; select (robot_hareket_oku(3))->>'yazici'; rollback;", DB, "anon")
    kontrol("yığında anon okuyucu yazici 4", rc == 0 and o.strip() == "4", (o + e)[:200])

    kalan = [a for a, ok in SONUC if not ok]
    print("\n%s %d/%d" % ("✅" if not kalan else "❌", len(SONUC) - len(kalan), len(SONUC)))
    sys.exit(1 if kalan else 0)


if __name__ == "__main__":
    main()
