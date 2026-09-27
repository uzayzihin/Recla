#!/usr/bin/env python3
"""
Recla — ROBOT HAREKETİ SINAMASI  (0078 + robot-hareket.json'un SQL'i, gerçek satırlarla)
=====================================================================================
İki veritabanında koşar:

  (A) YALITILMIŞ: <db>_hareket sıfırdan kurulur: shim → SUPABASE VARSAYILAN YETKİLERİ (anon ve
      authenticated'a public şemadaki her yeni tablo ve fonksiyon için "grant all"; canlı Supabase
      böyle) → yalnız 0078. Böylece "anon tabloyu okuyamaz, yazıcıyı çağıramaz" iddiası, yetki
      VERİLMİŞKEN migration'ın kendi revoke'larıyla ölçülür (shim tek başına bunu sınayamaz).
  (B) YIĞIN: <db> (calistir.sh'ın bütün migration'larla kurduğu veritabanı), BEGIN … ROLLBACK:
      0078 öteki 77 migration'la birlikte de aynı davranıyor mu.

Paket: tools/kur/hareket.py'nin GERÇEK kuru çıktısı (Robotlar/*/kayit + git; n8n anahtarı varsa o da).
Kayıt kökü yoksa (CI) hareket.py'nin kendi sahte kaydı yerine sabit 3 satırlık paket kullanılır.
Yazıcı, n8n akışının DOSYADAKİ sorgusuyla (n8n-workflows/robot-hareket.json · "Hareket yaz (0078)") çağrılır.

  python3 robot_hareket_sinama.py <veritabani>
  PGHOST_ARG="-h 127.0.0.1 -p 5499 -U postgres"   (calistir.sh ile aynı değişken)

Çıkış kodu 0 = hepsi yeşil.
"""
import json, os, shlex, subprocess, sys

DB = sys.argv[1] if len(sys.argv) > 1 else "recla_test"
YALITIK = DB + "_hareket"
REPO = os.environ.get("RECLA_REPO", os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..")))
HOST = shlex.split(os.environ.get("PGHOST_ARG", "-h /var/run/postgresql -U postgres"))
SONUC = []


def psql(sql, db, rol=None, hata_bekle=False):
    """SQL'i stdin'den koşar. rol verilirse `set role` ile. Dönüş (rc, stdout, stderr)."""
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
    assert n["parameters"]["options"]["queryReplacement"] == "={{ [ JSON.stringify($json.body) ] }}"
    return n["parameters"]["query"].strip().rstrip(";")


def lit(v):
    return "'" + str(v).replace("'", "''") + "'"


def yaz(paket, db, rol=None, on=""):
    """Akışın sorgusu PREPARE edilip paketle EXECUTE edilir (n8n'in $1 = JSON.stringify(body))."""
    sql = on + "prepare q_yaz(text) as %s;\nexecute q_yaz(%s);\n" % (AKIS, lit(json.dumps(paket, ensure_ascii=False)))
    return psql(sql, db, rol)


def paket_al():
    r = subprocess.run([sys.executable, os.path.join(REPO, "tools", "kur", "hareket.py"), "--kuru", "--json"],
                       capture_output=True, text=True)
    if r.returncode == 0:
        return json.loads(r.stdout), "gerçek kuru çıktı"
    z = "2026-09-24T19:38:18+03:00"
    return {"surum": 1, "satirlar": [
        {"id": "a" * 40, "zaman": z, "robot": "organizasyon", "tur": "denetim", "sonuc": "gecti", "pr": 58, "sure_sn": None,
         "kanit_yolu": "/robots/organizasyon/log", "kaynak": "kayit", "etiket": "denetim_fis"},
        {"id": "b" * 40, "zaman": z, "robot": "birlestirme", "tur": "birlesme", "sonuc": "basarili", "pr": 58, "sure_sn": None,
         "kanit_yolu": "/robots/organizasyon/log", "kaynak": "git", "etiket": "birlesme_robot"},
        {"id": "c" * 40, "zaman": z, "robot": "akis", "tur": "akis_calismasi", "sonuc": "hata", "pr": None, "sure_sn": 1,
         "kanit_yolu": None, "kaynak": "akis", "etiket": "akis_yeniden_deneme"}]}, "sabit 3 satır (kayıt kökü yok)"


SUPABASE_VARSAYILAN = """
alter default privileges in schema public grant all on tables    to anon, authenticated, service_role;
alter default privileges in schema public grant all on functions to anon, authenticated, service_role;
alter default privileges in schema public grant all on sequences to anon, authenticated, service_role;
"""


def kur_yalitik():
    subprocess.run(["psql", *HOST, "-d", "postgres", "-qc", "drop database if exists %s;" % YALITIK], capture_output=True)
    rc = subprocess.run(["psql", *HOST, "-d", "postgres", "-qc", "create database %s;" % YALITIK], capture_output=True).returncode
    if rc:
        sys.exit("❌ %s kurulamadı" % YALITIK)
    for dosya in ("supabase/tests/00_supabase_shim.sql", None, "supabase/migrations/0078_robot_hareket.sql"):
        sql = SUPABASE_VARSAYILAN if dosya is None else open(os.path.join(REPO, dosya), encoding="utf-8").read()
        rc, _, e = psql(sql, YALITIK)
        if rc:
            sys.exit("❌ %s: %s" % (dosya or "varsayılan yetkiler", e[:300]))


def satir_say(db):
    return int(psql("select count(*) from robot_hareket;", db)[1] or -1)


def gecersiz_paketler(taban):
    s = dict(taban)
    out = []
    def degis(ad, **k):
        x = dict(s); x.update(k); out.append((ad, {"surum": 1, "satirlar": [x]}))
    degis("serbest metin etiket", etiket="Kırlangıç Nakliyat teklifi")
    degis("küme dışı robot", robot="kirlangic")
    degis("küme dışı sonuç", sonuc="geçti")
    degis("dış kanıt yolu", kanit_yolu="https://github.com/uzayzihin/Recla/pull/77")
    degis("gelecek zaman", zaman="2099-01-01T00:00:00+03:00")
    degis("biçimsiz zaman", zaman="24 Eylül 10:15")
    degis("sayı değil pr", pr="77")
    degis("eksi süre", sure_sn=-1)
    degis("sha1 olmayan id", id="kirlangic-nakliyat")
    degis("araç adı kaynak", kaynak="n8n")
    x = dict(s); x["not"] = "ali.veli@kirlangic-nakliyat.com.tr"
    out.append(("beyaz liste dışı alan", {"surum": 1, "satirlar": [x]}))
    out.append(("sürüm 2", {"surum": 2, "satirlar": [s]}))
    out.append(("satirlar dizi değil", {"surum": 1, "satirlar": {"0": s}}))
    ok = dict(s, id="e" * 40)
    out.append(("biri bozuk paket (hepsi ya da hiç)", {"surum": 1, "satirlar": [ok, dict(s, id="f" * 40, etiket="serbest")]}))
    return out


def main():
    global AKIS
    AKIS = akis_sorgusu()
    paket, kaynak = paket_al()
    n = len(paket["satirlar"])
    print("▸ paket: %d satır (%s) · yazıcı = robot-hareket.json 'Hareket yaz (0078)' sorgusu" % (n, kaynak))

    print("▸ (A) yalıtılmış: shim + Supabase varsayılan yetkileri + 0078")
    kur_yalitik()
    db = YALITIK
    q = lambda sql: psql(sql, db)[1]
    for t in ("robot_hareket", "robot_hareket_etiket", "robot_hareket_nabiz"):
        kontrol("anon %s tablosunu okuyamaz (yetki)" % t, q("select has_table_privilege('anon','%s','select');" % t) == "f")
        kontrol("authenticated %s tablosunu okuyamaz" % t, q("select has_table_privilege('authenticated','%s','select');" % t) == "f")
        kontrol("anon %s'e yazamaz" % t, q("select has_table_privilege('anon','%s','insert');" % t) == "f")
    kontrol("anon yazıcıyı çağıramaz (yetki)", q("select has_function_privilege('anon','robot_hareket_yaz(jsonb)','execute');") == "f")
    kontrol("authenticated yazıcıyı çağıramaz", q("select has_function_privilege('authenticated','robot_hareket_yaz(jsonb)','execute');") == "f")
    kontrol("service_role yazıcıyı çağırabilir", q("select has_function_privilege('service_role','robot_hareket_yaz(jsonb)','execute');") == "t")
    kontrol("anon okuyucuyu çağırabilir", q("select has_function_privilege('anon','robot_hareket_oku(integer)','execute');") == "t")
    kontrol("okuyucu STABLE (PostgREST GET)", q("select provolatile from pg_proc where proname='robot_hareket_oku';") == "s")
    kontrol("üç tabloda RLS açık", q("select count(*) from pg_class where relname like 'robot_hareket%' and relkind='r' and relrowsecurity;") == "3")
    sutun = q("select string_agg(column_name||':'||data_type, ',' order by ordinal_position) from information_schema.columns where table_name='robot_hareket';")
    serbest = [c for c in sutun.split(",") if c.endswith(":text") and c.split(":")[0] not in ("id", "robot", "tur", "sonuc", "kanit_yolu", "kaynak", "etiket")]
    kontrol("serbest metin sütunu 0 (her text sütun CHECK kümesi/FK/biçim)", not serbest, str(serbest))

    rc, _, e = psql("select robot_hareket_yaz('{\"surum\":1,\"satirlar\":[]}'::jsonb);", db, "anon")
    kontrol("anon yazıcıyı çağırınca REDDEDİLİR (çalıştırma)", rc != 0 and "permission denied" in e, e[:120])
    rc, _, e = psql("select count(*) from robot_hareket;", db, "anon")
    kontrol("anon tabloyu seçince REDDEDİLİR (çalıştırma)", rc != 0 and "permission denied" in e, e[:120])

    rc, o, e = yaz(paket, db)
    d = json.loads(o) if rc == 0 else {}
    kontrol("gerçek paket yazıldı: gelen %d = yeni %d" % (d.get("gelen", -1), d.get("yeni", -1)), rc == 0 and d.get("gelen") == n == d.get("yeni"), e[:200])
    kontrol("tabloda %d satır" % n, satir_say(db) == n)
    rc, o, e = yaz(paket, db)
    d = json.loads(o) if rc == 0 else {}
    kontrol("aynı paket ikinci kez: yeni 0 · güncellenen 0 (tekrar yok)", rc == 0 and d.get("yeni") == 0 and d.get("guncellenen") == 0, o + e[:120])
    kontrol("tabloda hâlâ %d satır" % n, satir_say(db) == n)
    kontrol("nabız: son_yazim dolu, gelen %d" % n, q("select gelen from robot_hareket_nabiz where tek and son_yazim > now() - interval '1 minute';") == str(n))

    taban = paket["satirlar"][0]
    once = satir_say(db)
    for ad, p in gecersiz_paketler(taban):
        rc, _, e = yaz(p, db)
        kontrol("KIRMIZI · %s → reddedildi, satır değişmedi" % ad, rc != 0 and satir_say(db) == once, e[:120])
    rc, _, e = yaz({"surum": 1, "satirlar": [dict(taban, id="d" * 40, kanit_yolu="/robots/../app")]}, db)
    kontrol("KIRMIZI · kanıt yolu kaçışı (/robots/../app) → reddedildi", rc != 0 and satir_say(db) == once, e[:120])
    rc, _, e = yaz({"surum": 1, "satirlar": [dict(taban, id="d" * 40, etiket="denetim_fis_x")]}, db)
    kontrol("KIRMIZI · sözlükte olmayan etiket (FK) → reddedildi", rc != 0 and satir_say(db) == once, e[:120])
    # hata metni değer yankılamaz (müşteri adı hata kaydına düşmesin)
    rc, _, e = yaz({"surum": 1, "satirlar": [dict(taban, id="d" * 40, zaman="Kırlangıç")]}, db)
    kontrol("hata metni reddedilen değeri yankılamaz", rc != 0 and "Kırlangıç" not in e and "kirlangic" not in e.lower(), e[:160])

    # güncelleme: yarım kalan koşu sonra biter
    x = dict(taban, id="9" * 40, sonuc="yarim", sure_sn=None)
    yaz({"surum": 1, "satirlar": [x]}, db)
    rc, o, e = yaz({"surum": 1, "satirlar": [dict(x, sonuc="basarili", sure_sn=42)]}, db)
    d = json.loads(o) if rc == 0 else {}
    kontrol("yarım → başarılı: güncellenen 1, yeni 0", d.get("guncellenen") == 1 and d.get("yeni") == 0, o + e)
    kontrol("güncellenen satırın sonucu basarili · 42 sn", q("select sonuc||'·'||sure_sn from robot_hareket where id='%s';" % ("9" * 40)) == "basarili·42")

    rc, o, e = psql("select robot_hareket_oku(5);", db, "anon")
    v = json.loads(o) if rc == 0 else {}
    kontrol("anon okur: son[] 5 satır", rc == 0 and len(v.get("son", [])) == 5, e[:160])
    anahtar = {"zaman", "robot", "tur", "sonuc", "pr", "sure_sn", "kanit_yolu", "kaynak", "etiket", "tr", "en"}
    kontrol("okunan satırın alanları beyaz liste (id yok)", all(set(r) == anahtar for r in v.get("son", [])), str(v.get("son", [{}])[0].keys() if v.get("son") else ""))
    sy = v.get("sayac", {})
    kontrol("sayaç: g7 = tür dağılımı toplamı = sonuç dağılımı toplamı", sy and sy["g7"] == sum(sy["tur"].values()) == sum(sy["sonuc"].values()) == sum(sy["robot"].values()))
    kontrol("sayaç: toplam = gelecekte olmayan GERÇEK iş satırı (sınama hariç)", sy and sy["toplam"] == int(q("select count(*) from robot_hareket where zaman <= now() and tur <> 'sinama';")))
    kontrol("son_yazim ve simdi dolu", bool(v.get("son_yazim")) and bool(v.get("simdi")))
    kontrol("son[] en yeni üstte", [r["zaman"] for r in v.get("son", [])] == sorted([r["zaman"] for r in v.get("son", [])], reverse=True))
    rc, o, _ = psql("select jsonb_array_length(robot_hareket_oku(100000)->'son'), jsonb_array_length(robot_hareket_oku(0)->'son'), jsonb_array_length(robot_hareket_oku(null)->'son');", db, "anon")
    a = o.split("|") if rc == 0 else ["?"] * 3
    kontrol("n sınırı: 100000 → ≤500 · 0 → 1 · null → 30", rc == 0 and int(a[0]) <= 500 and a[1] == "1" and int(a[2]) == min(30, satir_say(db)), o)

    # ── PR #60 onarımı (24 Eyl 20:5x) ──
    # D1: sınama satırı "hareket" sayısına girmez, ayrı sayılır; listede görünür (liste seçilmez)
    oku_s = lambda: json.loads(psql("select robot_hareket_oku(500);", db, "anon")[1])["sayac"]
    once_s = oku_s()
    z = psql("select to_char((now() at time zone 'UTC') - interval '5 minutes', 'YYYY-MM-DD\"T\"HH24:MI:SS\"+00:00\"');", db)[1]
    sin = [dict(taban, id=("7%039d" % i), zaman=z, robot="akis", tur="sinama", sonuc="basarili", pr=None, sure_sn=1,
                kanit_yolu=None, kaynak="akis", etiket=e) for i, e in enumerate(("akis_sinama", "akis_eski_surum"))]
    rc, o, e = yaz({"surum": 1, "satirlar": sin}, db)
    sonra_s = oku_s()
    kontrol("D1 · 2 sınama satırı: s24 · g7 · toplam DEĞİŞMEDİ, sinama24 · sinama7 · sinama_toplam +2",
            rc == 0 and [sonra_s[a] for a in ("s24", "g7", "toplam")] == [once_s[a] for a in ("s24", "g7", "toplam")]
            and [sonra_s[a] - once_s[a] for a in ("sinama24", "sinama7", "sinama_toplam")] == [2, 2, 2], json.dumps([once_s, sonra_s])[:300] + e[:120])
    kontrol("D1 · tür dağılımında sınama yok (dağılım gerçek işi sayar)", "sinama" not in sonra_s["tur"] and sonra_s["g7"] == sum(sonra_s["tur"].values()))
    son = json.loads(psql("select robot_hareket_oku(500);", db, "anon")[1])["son"]
    kontrol("D1 · sınama satırı listede görünür (tur sinama, etiketi 'gerçek iş sayılmaz' der)",
            sum(1 for x in son if x["tur"] == "sinama" and "gerçek iş sayılmaz" in x["tr"]) == 2)
    # D5: boş paket nabzı tazelemez
    psql("update robot_hareket_nabiz set son_yazim = now() - interval '3 hours' where tek;", db)
    rc, o, e = yaz({"surum": 1, "satirlar": []}, db)
    d = json.loads(o) if rc == 0 else {}
    eski = q("select son_yazim < now() - interval '2 hours' from robot_hareket_nabiz where tek;")
    kontrol("D5 · boş paket: nabız DEĞİŞMEDİ (son yazım 3 saat önce kaldı, sayfa 'akış durdu' der)",
            rc == 0 and d.get("nabiz") == "degismedi" and d.get("gelen") == 0 and eski == "t", o + e[:120])
    rc, o, e = yaz({"surum": 1, "satirlar": [dict(taban, id="8" * 40)]}, db)
    kontrol("D5 · dolu paket nabzı tazeler", rc == 0 and q("select son_yazim > now() - interval '1 minute' from robot_hareket_nabiz where tek;") == "t", e[:120])
    # D2: ikinci kapı: 5000'den büyük paket reddedilir (toplayıcı en çok 4000 gönderir)
    once = satir_say(db)
    buyuk = [dict(taban, id="%040x" % (10 ** 12 + i)) for i in range(5001)]
    rc, _, e = yaz({"surum": 1, "satirlar": buyuk}, db)
    kontrol("KIRMIZI · D2 5001 satırlık paket → reddedildi, satır değişmedi", rc != 0 and satir_say(db) == once and "5000" in e, e[:120])

    etiket_sayisi = q("select count(*) from robot_hareket_etiket;")
    py = json.loads(subprocess.run([sys.executable, os.path.join(REPO, "tools", "kur", "hareket.py"), "--sozluk-json"], capture_output=True, text=True).stdout)
    tohum = dict((r.split("|")[0], r.split("|")[1:]) for r in q("select kod||'|'||tr||'|'||en from robot_hareket_etiket;").splitlines())
    # (A) yalnız 0078'i kurar: konuşma etiketleri (konusma_*) 0082'nin, ajan etiketi (ek_0083) 0083'ün tohumudur; onların eşliğini
    # robot_hareket_sahip_sinama.py ve robot_hareket_ajan_sinama.py ölçer.
    kontrol("etiket tohumu = hareket.py ETIKET'in 0078 kısmı (%s kod; konusma_* 0082'de, ajan_* 0083'te)" % etiket_sayisi,
            tohum == {k: list(v) for k, v in py["etiket"].items()
                      if not k.startswith("konusma_") and k not in py.get("ek_0083", {}).get("etiket", [])
                      and k not in py.get("ek_0088", {}).get("etiket", [])})

    print("▸ (B) yığın: %s (bütün migration'lar) · BEGIN … ROLLBACK" % DB)
    rc, o, e = yaz(paket, DB, on="begin;\n")
    kontrol("yığında da yazıcı çalışır (0078 öteki migration'larla uyumlu)", rc == 0 and json.loads(o.splitlines()[-1]).get("gelen") == n, e[:200])
    psql("rollback;", DB)
    rc, o, e = psql("begin; select jsonb_typeof(robot_hareket_oku(3)); rollback;", DB, "anon")
    kontrol("yığında anon okuyucu çalışır", rc == 0 and "object" in o, e[:200])

    subprocess.run(["psql", *HOST, "-d", "postgres", "-qc", "drop database if exists %s;" % YALITIK], capture_output=True)
    k = sum(1 for _, g in SONUC if not g)
    print("════ robot hareketi: %d/%d yeşil%s" % (len(SONUC) - k, len(SONUC), "" if not k else " · %d KIRMIZI" % k))
    sys.exit(1 if k else 0)


if __name__ == "__main__":
    main()
