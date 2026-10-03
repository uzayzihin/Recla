#!/usr/bin/env python3
"""
Recla — ROBOT CANLI NABIZ SINAMASI (0091, gerçek nabızla)
=========================================================
Kullanıcı 29 Eyl 17:58 (fiş 20260929-1836): "implement et o zaman live olmaliyiz her salise guncellenmeli". Göç UYGULANMADI (ayrı
"evet"); bu sınama göçün söylediğini yerel Postgres'te ölçer (robot_hareket_sayac_sinama.py düzeni):

  (A) YALITILMIŞ: <db>_canli sıfırdan: shim → SUPABASE VARSAYILAN YETKİLERİ (anon'a her yeni tablo ve işlev "grant all") →
      supabase_realtime yayını (boş) → 0091 iki kez (yeniden koşulabilir). "anon yalnız okur" iddiası yetki VERİLMİŞKEN göçün kendi
      revoke'larıyla ölçülür. Nabız robots/pano.json'daki GERÇEK basılı nabızdır (gozcu.nabiz_kapisi'nden geçmiş).
  (B) YIĞIN: <db> (calistir.sh'ın bütün migration'larla kurduğu veritabanı), BEGIN … ROLLBACK: yazım + anon okuma.

  python3 robot_canli_nabiz_sinama.py <veritabani>
  PGHOST_ARG="-h 127.0.0.1 -p 5499 -U postgres"   (calistir.sh ile aynı değişken)

Çıkış kodu 0 = hepsi yeşil.
"""
import copy, json, os, shlex, subprocess, sys

DB = sys.argv[1] if len(sys.argv) > 1 else "recla_test"
YALITIK = DB + "_canli"
REPO = os.environ.get("RECLA_REPO", os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..")))
HOST = shlex.split(os.environ.get("PGHOST_ARG", "-h /var/run/postgresql -U postgres"))
GOC = "supabase/migrations/0091_robot_canli_nabiz.sql"
SONUC = []
SUPABASE_VARSAYILAN = """
alter default privileges in schema public grant all on tables    to anon, authenticated, service_role;
alter default privileges in schema public grant all on functions to anon, authenticated, service_role;
alter default privileges in schema public grant all on sequences to anon, authenticated, service_role;
do $$ begin if not exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
  create publication supabase_realtime; end if; end $$;
"""


def psql(sql, db, rol=None):
    on = ("set role %s;\n" % rol) if rol else ""
    r = subprocess.run(["psql", *HOST, "-d", db, "-v", "ON_ERROR_STOP=1", "-Atq", "-f", "-"], input=on + sql, capture_output=True, text=True)
    return r.returncode, r.stdout.strip(), r.stderr.strip()


def kontrol(ad, kosul, ayrinti=""):
    SONUC.append((ad, bool(kosul)))
    print("  %s %s%s" % ("✅" if kosul else "❌", ad, ("  · " + str(ayrinti)[:240]) if ayrinti and not kosul else ""))


def lit(v):
    return "'" + json.dumps(v, ensure_ascii=False).replace("'", "''") + "'::jsonb"


def nabiz():
    with open(os.path.join(REPO, "robots", "pano.json"), encoding="utf-8") as f:
        return json.load(f)["nabiz"]


def kur():
    subprocess.run(["psql", *HOST, "-d", "postgres", "-qc", "drop database if exists %s;" % YALITIK], capture_output=True)
    if subprocess.run(["psql", *HOST, "-d", "postgres", "-qc", "create database %s;" % YALITIK], capture_output=True).returncode:
        sys.exit("❌ %s kurulamadı" % YALITIK)
    for dosya in ("supabase/tests/00_supabase_shim.sql", None, GOC, GOC):
        sql = SUPABASE_VARSAYILAN if dosya is None else open(os.path.join(REPO, dosya), encoding="utf-8").read()
        rc, _, e = psql(sql, YALITIK)
        if rc:
            sys.exit("❌ %s: %s" % (dosya or "varsayılan yetkiler", e[:400]))


def main():
    print("══ (A) yalıtılmış: %s ══" % YALITIK)
    kur()
    kontrol("0091 iki kez koştu (yeniden koşulabilir)", True)
    nb = nabiz()
    rc, o, _ = psql("select pubname from pg_publication_tables where tablename = 'robot_canli_nabiz';", YALITIK)
    kontrol("tablo supabase_realtime yayınında (tek kez)", rc == 0 and o == "supabase_realtime", o)
    rc, o, _ = psql("select coalesce(robot_canli_oku()::text, 'YOK');", YALITIK, "anon")
    kontrol("anon: boş tabloda okuyucu null döner", rc == 0 and o == "YOK", o)
    for ad, sql in (("insert", "insert into robot_canli_nabiz(anahtar, nabiz) values ('recla', '{}');"),
                    ("update", "update robot_canli_nabiz set nabiz = '{}';"), ("delete", "delete from robot_canli_nabiz;"),
                    ("yazıcı", "select robot_canli_yaz(%s);" % lit(nb)), ("biçim işlevi", "select _robot_canli_bicim(%s);" % lit(nb))):
        rc, _, e = psql(sql, YALITIK, "anon")
        kontrol("anon %s reddedilir (yetki verilmişken göçün revoke'u)" % ad, rc != 0 and "permission denied" in e, e)
    rc, _, e = psql("select robot_canli_yaz(%s);" % lit(nb), YALITIK, "service_role")
    kontrol("service_role: gerçek nabız yazılır", rc == 0, e)
    nb2 = dict(nb, gonderim=nb["gonderim"] + 1000)
    for _ in range(3):
        psql("select robot_canli_yaz(%s);" % lit(nb2), YALITIK, "service_role")
    rc, o, _ = psql("select count(*) from robot_canli_nabiz;", YALITIK)
    kontrol("tek satır: 4 yazımdan sonra satır 1 (tablo büyümez)", o == "1", o)
    rc, o, _ = psql("select (robot_canli_oku()->>'gonderim')::bigint;", YALITIK, "anon")
    kontrol("anon: okuyucu SON nabzı döner", rc == 0 and o == str(nb2["gonderim"]), o)
    rc, o, _ = psql("select count(*) from robot_canli_nabiz where anahtar = 'recla';", YALITIK, "anon")
    kontrol("anon: tabloyu okur (Realtime postgres_changes için select + politika)", rc == 0 and o == "1", o)
    # kırmızı: biçim dışı nabız REDDEDİLİR, hata metni değer yankılamaz
    kirli = []
    k = copy.deepcopy(nb); k["sinif"] = {"rm -rf /Users/ali": 1}; kirli.append(("sınıf anahtarında serbest metin", k))
    k = copy.deepcopy(nb); k["ek"] = "ali.veli@ornek.com"; kirli.append(("fazla alan (e-posta)", k))
    k = copy.deepcopy(nb); k.pop("butce"); kirli.append(("eksik alan", k))
    k = copy.deepcopy(nb); k["kosan"] = {"sayim": {"cip": 1}, "liste": [{"tur": "cip", "rol": "site", "son_sn": 400, "o": 1}]}
    kirli.append(("300 sn'den eski 'koşuyor' satırı (sahte canlılık)", k))
    k = copy.deepcopy(nb); k["kosan"] = {"sayim": {}, "liste": [{"tur": "cip", "rol": "Ali Veli", "son_sn": 3, "o": 1}]}
    kirli.append(("rol alanında kişi adı", k))
    k = copy.deepcopy(nb); k["bugun"] = {"sayim": {}, "not": "/Users/ali/gizli"}; kirli.append(("iç içe alanda yol", k))
    k = copy.deepcopy(nb); k["anahtar"] = "baska"; kirli.append(("anahtar 'recla' değil", k))
    k = copy.deepcopy(nb); k["surum"] = "1"; kirli.append(("sürüm sayı değil", k))
    for ad, k in kirli:
        rc, _, e = psql("select robot_canli_yaz(%s);" % lit(k), YALITIK, "service_role")
        kontrol("kırmızı: %s → REDDEDİLDİ (22023), değer yankılanmaz" % ad,
                rc != 0 and "biçim dışı" in e and "Users" not in e and "ornek" not in e and "Ali" not in e, e)
    rc, o, _ = psql("select (robot_canli_oku()->>'gonderim')::bigint;", YALITIK, "anon")
    kontrol("reddedilen yazım son nabzı değiştirmedi", o == str(nb2["gonderim"]), o)

    print("══ (B) yığın: %s (BEGIN … ROLLBACK) ══" % DB)
    rc, o, e = psql("begin; set local role service_role; select robot_canli_yaz(%s); reset role; set local role anon; "
                    "select (robot_canli_oku()->>'surum'); rollback;" % lit(nb), DB)
    kontrol("yığında 0091 kurulu: yazım + anon okuma", rc == 0 and o.strip().endswith("1"), e or o)
    subprocess.run(["psql", *HOST, "-d", "postgres", "-qc", "drop database if exists %s;" % YALITIK], capture_output=True)
    bozuk = [a for a, ok in SONUC if not ok]
    print("\nrobot canlı nabız: %d/%d yeşil%s" % (len(SONUC) - len(bozuk), len(SONUC), (" · KIRIK: " + "; ".join(bozuk)) if bozuk else ""))
    return 1 if bozuk else 0


if __name__ == "__main__":
    sys.exit(main())
