#!/usr/bin/env python3
"""
Recla — ROBOT HAREKET DEFTERİ SINAMASI (0103)
=============================================
Kullanıcı 8 Eki 23:5x (fiş 20261008-2346): "kayıt tutuyor sanıyorsun ama tutmuyor". Bu sınama göçün söylediğini yerel Postgres'te
ölçer (robot_canli_nabiz_sinama.py düzeni):

  (A) YALITILMIŞ: <db>_defter sıfırdan: shim → SUPABASE VARSAYILAN YETKİLERİ (anon'a her yeni tablo ve işlev "grant all") →
      0103 iki kez (yeniden koşulabilir). "anon yalnız okur" iddiası yetki VERİLMİŞKEN göçün kendi revoke'larıyla ölçülür.
  (B) YIĞIN: <db> (calistir.sh'ın bütün migration'larla kurduğu veritabanı) varsa, BEGIN … ROLLBACK: yazım + anon okuma.

  python3 robot_hareket_defter_sinama.py <veritabani>
  PGHOST_ARG="-h 127.0.0.1 -p 5499 -U postgres"   (calistir.sh ile aynı değişken)
  RECLA_DEFTER_ORNEK=<jsonl>  (isteğe bağlı) toplayıcının gerçek yayın satırları: hepsi CHECK'lerden geçmeli

Çıkış kodu 0 = hepsi yeşil.
"""
import json, os, shlex, subprocess, sys

DB = sys.argv[1] if len(sys.argv) > 1 else "recla_test"
YALITIK = DB + "_defter"
REPO = os.environ.get("RECLA_REPO", os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..")))
HOST = shlex.split(os.environ.get("PGHOST_ARG", "-h /var/run/postgresql -U postgres"))
GOC = "supabase/migrations/0103_robot_hareket_defter.sql"
SONUC = []
SUPABASE_VARSAYILAN = """
alter default privileges in schema public grant all on tables    to anon, authenticated, service_role;
alter default privileges in schema public grant all on functions to anon, authenticated, service_role;
alter default privileges in schema public grant all on sequences to anon, authenticated, service_role;
"""


def psql(sql, db, rol=None):
    on = ("set role %s;\n" % rol) if rol else ""
    r = subprocess.run(["psql", *HOST, "-d", db, "-v", "ON_ERROR_STOP=1", "-Atq", "-f", "-"], input=on + sql,
                       capture_output=True, text=True)
    return r.returncode, r.stdout.strip(), r.stderr.strip()


def kontrol(ad, kosul, ayrinti=""):
    SONUC.append((ad, bool(kosul)))
    print("  %s %s%s" % ("✅" if kosul else "❌", ad, ("  · " + str(ayrinti)[:240]) if ayrinti and not kosul else ""))


def lit(v):
    return "'" + json.dumps(v, ensure_ascii=False).replace("'", "''") + "'::jsonb"


def satir(i, z="2026-10-08T01:00:00Z", **ek):
    s = {"i": "%016x" % i, "z": z, "k": "ust", "a": "bash", "s": "komut", "d": "yapilan", "r": None, "t": "Dosyaları listele", "g": 0}
    s.update(ek)
    return s


def yaz(paket, db, rol="service_role"):
    return psql("select public.robot_hareket_defter_yaz(%s);" % lit(paket), db, rol)


def say(db):
    return int(psql("select count(*) from public.robot_hareket_defter;", db)[1] or -1)


def kur():
    subprocess.run(["psql", *HOST, "-d", "postgres", "-qc", "drop database if exists %s;" % YALITIK], capture_output=True)
    if subprocess.run(["psql", *HOST, "-d", "postgres", "-qc", "create database %s;" % YALITIK], capture_output=True).returncode:
        sys.exit("❌ %s kurulamadı" % YALITIK)
    for dosya in ("supabase/tests/00_supabase_shim.sql", None, GOC, GOC):
        sql = SUPABASE_VARSAYILAN if dosya is None else open(os.path.join(REPO, dosya), encoding="utf-8").read()
        k, _, e = psql(sql, YALITIK)
        if k:
            sys.exit("❌ kurulum (%s): %s" % (dosya or "varsayılan yetkiler", e[:300]))


def yalitik():
    print("(A) yalıtılmış: %s" % YALITIK)
    kur()
    db = YALITIK
    k, o, e = yaz({"surum": 1, "satirlar": [satir(1), satir(2, d="okunan", a="read", s="okuma"),
                                            satir(3, d="reddedilen", r="cikis", t=None, g=1)]}, db)
    kontrol("service_role 3 satır yazar", k == 0 and json.loads(o)["yeni"] == 3, e or o)
    k, o, e = yaz({"surum": 1, "satirlar": [satir(1)]}, db)
    kontrol("aynı kimlik ikinci kez: yeni 0 (kopya yok)", k == 0 and json.loads(o)["yeni"] == 0, e or o)
    for ad, bozuk in (("açıklamada @", satir(10, t="ali@ornek.com yaz")), ("açıklamada adres", satir(11, t="https sayfa aç: https://x")),
                      ("açıklamada jeton", satir(12, t="sk-ant-api03 dene")), ("gizli + açıklama birlikte", satir(13, g=1)),
                      ("bilinmeyen anahtar", dict(satir(14), yol="/Users/x")), ("bilinmeyen sınıf", satir(15, d="silinen")),
                      ("ret yalnız reddedilende", satir(16, r="izin")), ("kimlik biçimi", dict(satir(17), i="toolu_01ABC")),
                      ("açıklamada iç yol", satir(18, t="bak /Users/thereader dosyasına")), ("bilinmeyen kaynak", satir(19, k="sef"))):
        once = say(db)
        k, o, e = yaz({"surum": 1, "satirlar": [satir(20 + len(SONUC)), bozuk]}, db)
        kontrol("biçim dışı paket reddedilir, hiçbir satır girmez: %s" % ad, k != 0 and say(db) == once, o)
    k, _, e = psql("delete from public.robot_hareket_defter;", db, "service_role")
    kontrol("service_role satır silemez (tetik)", k != 0 and say(db) == 3, e)
    k, _, e = psql("update public.robot_hareket_defter set t = null;", db, "service_role")
    kontrol("service_role satır değiştiremez (tetik)", k != 0, e)
    k, _, e = psql("delete from public.robot_hareket_defter;", db)
    kontrol("sahip (postgres) de silemez (tetik)", k != 0 and say(db) == 3, e)
    k, _, e = yaz({"surum": 1, "satirlar": [satir(30)]}, db, "anon")
    kontrol("anon yazamaz", k != 0 and say(db) == 3, e)
    k, o, e = psql("select count(*) from public.robot_hareket_defter;", db, "anon")
    kontrol("anon tabloyu doğrudan okuyamaz", k != 0, o)
    k, o, e = yaz({"surum": 1, "mutabakat": [{"gun": "2026-10-08", "dokum": 4, "defter": 3, "bekleyen": 1}]}, db)
    kontrol("mutabakat yazılır", k == 0 and json.loads(o)["gun"] == 1, e or o)
    yaz({"surum": 1, "mutabakat": [{"gun": "2026-10-08", "dokum": 2, "defter": 1, "bekleyen": 0}]}, db)
    _, o, _ = psql("select dokum || '/' || defter || '/' || bekleyen from public.robot_hareket_defter_gun;", db)
    kontrol("mutabakat azalmaz (greatest); bekleyen günceldir", o == "4/3/0", o)
    k, o, e = psql("select public.robot_hareket_defter_oku(2);", db, "anon")
    d = json.loads(o) if k == 0 else {}
    kontrol("anon okuyucu: son 2 satır, en yeni önce", k == 0 and len(d.get("satirlar", [])) == 2, e or o)
    kontrol("okuyucu toplamı: satır 3 · okunan 1 · yapılan 1 · reddedilen 1 · gizli 1",
            d.get("toplam", {}).get("satir") == 3 and d["toplam"].get("okunan") == 1 and d["toplam"].get("reddedilen") == 1
            and d["toplam"].get("gizli") == 1, d.get("toplam"))
    kontrol("okuyucu mutabakatı: döküm 4 · defter 3", d.get("mutabakat", {}).get("dokum") == 4 and d["mutabakat"].get("defter") == 3,
            d.get("mutabakat"))
    kontrol("okuyucu çıktısında döküm kimliği/yol yok", "toolu" not in o and "/Users" not in o, o[:200])
    k, o, e = psql("select jsonb_array_length(public.robot_hareket_defter_oku(100000)->'satirlar');", db, "anon")
    kontrol("n sınırı (≤500) taşmaz", k == 0 and int(o) == 3, e or o)
    k, o, e = psql("select jsonb_array_length(public.robot_hareket_defter_oku(10, null, null, 'okunan')->'satirlar');", db, "anon")
    kontrol("sınıf süzgeci", k == 0 and int(o) == 1, e or o)
    k, _, e = yaz({"surum": 1, "satirlar": [satir(41), satir(40, z="2099-01-01T00:00:00Z")]}, db)
    kontrol("gelecek zamanlı satırlı paket reddedilir (sessiz düşme yok)", k != 0 and say(db) == 3, e)
    ornek = os.environ.get("RECLA_DEFTER_ORNEK")
    if ornek:
        satirlar = [json.loads(l) for l in open(ornek, encoding="utf-8")]
        once, bas, red = say(db), 0, []
        while bas < len(satirlar):
            parti = satirlar[bas:bas + 2000]
            k, o, e = yaz({"surum": 1, "satirlar": parti}, db)
            if k:
                red.append(e[:200])
            bas += 2000
        kontrol("toplayıcının GERÇEK %d yayın satırının hepsi CHECK'lerden geçer" % len(satirlar),
                not red and say(db) - once == len({s["i"] for s in satirlar}), red[:2])


def yigin():
    k, _, _ = psql("select 1 from pg_proc where proname = 'robot_hareket_defter_yaz';", DB)
    if k:
        print("(B) yığın: %s yok, atlandı" % DB)
        return
    print("(B) yığın: %s (BEGIN … ROLLBACK)" % DB)
    k, o, e = psql("begin; set local role service_role; select public.robot_hareket_defter_yaz(%s); reset role; "
                   "set local role anon; select (public.robot_hareket_defter_oku(5)->'toplam'->>'satir'); rollback;"
                   % lit({"surum": 1, "satirlar": [satir(1)]}), DB)
    kontrol("yığında yazım + anon okuma", k == 0 and o.splitlines()[-1] == "1", e or o)


if __name__ == "__main__":
    yalitik()
    yigin()
    kac = sum(1 for _, g in SONUC if not g)
    print("%s %d/%d" % ("YEŞİL" if not kac else "KIRMIZI", len(SONUC) - kac, len(SONUC)))
    sys.exit(1 if kac else 0)
