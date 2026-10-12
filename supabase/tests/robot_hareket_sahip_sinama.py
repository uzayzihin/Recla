#!/usr/bin/env python3
"""
Recla — ROBOT HAREKETİ · SAHİP + KONUŞMA SINAMASI  (0078 + 0082, robot-hareket.json'un SQL'i, gerçek satırlarla)
=========================================================================================================
Fiş: Bilinc/recla/kararlar-25eyl/HAREKET-KAYNAKLARI.md:137-138 (H1 konuşma kaynağı · H2 working-robots sahibe göre canlı).
İki veritabanında koşar (robot_hareket_sinama.py düzeni):

  (A) YALITILMIŞ: <db>_sahip sıfırdan: shim → SUPABASE VARSAYILAN YETKİLERİ (anon'a her yeni tablo ve fonksiyon için
      "grant all"; canlı Supabase böyle) → 0078 → 0082. "anon ortak gövdeyi ve yazıcıyı çağıramaz" iddiası yetki
      VERİLMİŞKEN migration'ın kendi revoke'larıyla ölçülür.
  (B) YIĞIN: <db> (calistir.sh'ın bütün migration'larla kurduğu veritabanı), BEGIN … ROLLBACK.

Paketler tools/kur/hareket.py'nin GERÇEK kuru çıktısı: sürüm 1 (--kuru --json) ve sürüm 2 (--kuru --json --surum 2; sahip +
konuşma satırı + kaynak durumu). Kayıt kökü yoksa (CI) sabit küçük paket. Yazıcı, n8n akışının DOSYADAKİ sorgusuyla çağrılır.

  python3 robot_hareket_sahip_sinama.py <veritabani>
  PGHOST_ARG="-h 127.0.0.1 -p 5499 -U postgres"   (calistir.sh ile aynı değişken)

Çıkış kodu 0 = hepsi yeşil.
"""
import json, os, shlex, subprocess, sys

DB = sys.argv[1] if len(sys.argv) > 1 else "recla_test"
YALITIK = DB + "_sahip"
REPO = os.environ.get("RECLA_REPO", os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..")))
HOST = shlex.split(os.environ.get("PGHOST_ARG", "-h /var/run/postgresql -U postgres"))
SONUC = []
PY = [sys.executable, os.path.join(REPO, "tools", "kur", "hareket.py")]
ORTAM = dict(os.environ, N8N_API_KEY="")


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
    assert n["parameters"]["options"]["queryReplacement"] == "={{ [ JSON.stringify($json.body) ] }}"
    return n["parameters"]["query"].strip().rstrip(";")


def lit(v):
    return "'" + str(v).replace("'", "''") + "'"


def yaz(paket, db, on=""):
    sql = on + "prepare q_yaz(text) as %s;\nexecute q_yaz(%s);\n" % (AKIS, lit(json.dumps(paket, ensure_ascii=False)))
    return psql(sql, db)


TEK_ANLIK = r"""
import datetime as dt, json, os, sys
sys.path.insert(0, sys.argv[1])
import hareket as H
dis = os.environ.get("RECLA_HAREKET_DIS", "1").strip() != "0"
paket, _, _ = H.topla(simdi=dt.datetime.now(H.TR_SAAT), sinif=False, dis=dis)
print(json.dumps({"v1": H.paket_surumu(paket, 1), "v2": H.paket_surumu(paket, 2)}, ensure_ascii=False))
"""


def paketler():
    """(sürüm 1 paketi, sürüm 2 paketi, kaynak açıklaması). Gerçek kuru çıktı; olmazsa sabit küçük paket."""
    # TEK anlık görüntü: iki paket aynı topla() sonucundan basılır. Önceden hareket.py iki ayrı anda koşuyordu; canlı kayda
    # arada tek satır düşünce sürüm 1 ile sürüm 2'nin hareket satırı ayrışıyor (815 ≠ 816) ve "güncellenen = n1" yanlış kırmızı
    # oluyordu (denetçi #165 B1). Biçimlendirici aynı (paket_surumu), main()'in --kuru --json yolunun ayarıyla (sinif yok, dis ortamdan).
    r = subprocess.run([sys.executable, "-c", TEK_ANLIK, os.path.join(REPO, "tools", "kur")], capture_output=True, text=True, env=ORTAM)
    if r.returncode == 0:
        p = json.loads(r.stdout)
        return p["v1"], p["v2"], "gerçek kuru çıktı (tek anlık görüntü)"
    z = "2026-09-25T16:43:00+03:00"
    s = [{"id": "a" * 40, "zaman": z, "robot": "organizasyon", "tur": "denetim", "sonuc": "gecti", "pr": 58, "sure_sn": None,
          "kanit_yolu": "/robots/organizasyon/log", "kaynak": "kayit", "etiket": "denetim_fis", "sahip": "recla", "ozet": None},
         {"id": "b" * 40, "zaman": z, "robot": "kurulum", "tur": "kosu", "sonuc": "basarili", "pr": None, "sure_sn": 60,
          "kanit_yolu": "/robots/kurulum/log", "kaynak": "kayit", "etiket": "geo_teshis", "sahip": "supervise", "ozet": None},
         {"id": "c" * 40, "zaman": z, "robot": "sef", "tur": "konusma", "sonuc": "kaydedildi", "pr": None, "sure_sn": None,
          "kanit_yolu": None, "kaynak": "konusma", "etiket": "konusma_karar", "sahip": "recla",
          "ozet": "Sitenin ana sayfası yeniden ölçüldü ve üç hata düzeltildi."}]
    v1 = {"surum": 1, "satirlar": [{k: x[k] for k in x if k not in ("sahip", "ozet")} for x in s if x["kaynak"] != "konusma"]}
    return v1, {"surum": 2, "satirlar": s, "kaynaklar": {"konusma": {"durum": "okundu", "satir": 1, "reddedilen": 0, "kanitsiz": 0},
                                                         "olay": {"durum": "kurulmadi"}}}, "sabit 3 satır (kayıt kökü yok)"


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
                  "supabase/migrations/0082_robot_hareket_sahip.sql"):
        sql = SUPABASE_VARSAYILAN if dosya is None else open(os.path.join(REPO, dosya), encoding="utf-8").read()
        rc, _, e = psql(sql, YALITIK)
        if rc:
            sys.exit("❌ %s: %s" % (dosya or "varsayılan yetkiler", e[:300]))


def kume(db, ad):
    """CHECK kısıtının kümesi (pg_get_constraintdef'ten): 0082'nin gerçekten ESKİ kısıtı değiştirdiğini ölçer."""
    d = psql("select pg_get_constraintdef(oid) from pg_constraint where conname = '%s';" % ad, db)[1]
    import re
    return sorted(set(re.findall(r"'([^']+)'::text", d)))


def main():
    global AKIS
    AKIS = akis_sorgusu()
    v1, v2, kaynak = paketler()
    n1, n2 = len(v1["satirlar"]), len(v2["satirlar"])
    nk = sum(1 for s in v2["satirlar"] if s["kaynak"] == "konusma")
    print("▸ paketler: sürüm 1 %d satır · sürüm 2 %d satır (konuşma %d) · %s" % (n1, n2, nk, kaynak))

    print("▸ (A) yalıtılmış: shim + Supabase varsayılan yetkileri + 0078 + 0082")
    kur_yalitik()
    db = YALITIK
    q = lambda sql, rol=None: psql(sql, db, rol)[1]
    sozluk = json.loads(subprocess.run(PY + ["--sozluk-json"], capture_output=True, text=True, env=ORTAM).stdout)

    # yetki
    for f in ("robot_hareket_oku(integer)", "robot_hareket_konusmali_oku(integer)", "robot_hareket_sahip_oku(text,integer)"):
        kontrol("anon %s çağırabilir" % f, q("select has_function_privilege('anon','%s','execute');" % f) == "t")
    kontrol("anon ortak gövdeyi (robot_hareket_ozet_ic) çağıramaz",
            q("select has_function_privilege('anon','robot_hareket_ozet_ic(text,boolean,integer)','execute');") == "f")
    kontrol("anon yazıcıyı çağıramaz", q("select has_function_privilege('anon','robot_hareket_yaz(jsonb)','execute');") == "f")
    kontrol("üç okuyucu da STABLE (PostgREST GET)",
            q("select string_agg(provolatile::text, '') from pg_proc where proname in "
              "('robot_hareket_oku','robot_hareket_konusmali_oku','robot_hareket_sahip_oku');") == "sss")
    kontrol("robot_hareket_oku tek imza (PostgREST aşırı yükleme belirsizliği 0)",
            q("select count(*) from pg_proc where proname = 'robot_hareket_oku';") == "1")
    rc, _, e = psql("select robot_hareket_ozet_ic(null, true, 5);", db, "anon")
    kontrol("anon ortak gövdeyi çağırınca REDDEDİLİR (çalıştırma)", rc != 0 and "permission denied" in e, e[:120])

    # kümeler = hareket.py (0082 eski kısıtı gerçekten değiştirdi). (A) yalnız 0078 + 0082'yi kurar: 0083'ün kümelere eklediği
    # değerler (ek_0083: roller · ajan · musteri …) çıkarılarak karşılaştırılır; 0083'ün eşliğini robot_hareket_ajan_sinama.py ölçer.
    ek83 = sozluk.get("ek_0083", {})
    ek88 = sozluk.get("ek_0088", {})                     # 0088'in eki de (dal eşitleme); eşliğini robot_hareket_sinif_sinama.py ölçer
    for sutun, py_ad in (("robot", "robot"), ("tur", "tur"), ("kaynak", "kaynak"), ("sahip", "sahip")):
        beklenen = sorted(set(sozluk[py_ad]) - set(ek83.get(sutun, [])) - set(ek88.get(sutun, [])))
        kontrol("küme %s = hareket.py %s (0083 eki hariç)" % (sutun, py_ad), kume(db, "robot_hareket_%s_check" % sutun) == beklenen,
                str(kume(db, "robot_hareket_%s_check" % sutun)))
    kontrol("robot · tur · kaynak için tek CHECK (0078'in kısıtı kalmadı)",
            q("select count(*) from pg_constraint where conrelid = 'robot_hareket'::regclass and contype = 'c' "
              "and pg_get_constraintdef(oid) ~ '^CHECK \\(\\((robot|tur|kaynak) = ANY';") == "3")
    tohum = dict((r.split("|")[0], r.split("|")[1:]) for r in q("select kod||'|'||tr||'|'||en from robot_hareket_etiket;").splitlines())
    kontrol("etiket tohumu (0078 + 0082) = hareket.py ETIKET, 0083 eki hariç (%d kod)" % len(tohum),
            tohum == {k: list(v) for k, v in sozluk["etiket"].items() if k not in ek83.get("etiket", []) + ek88.get("etiket", [])})

    # sürüm 1: bugünkü toplayıcı, değişmeden çalışır; satırlar sahipsiz
    rc, o, e = yaz(v1, db)
    d = json.loads(o) if rc == 0 else {}
    kontrol("sürüm 1 paket yazıldı (bugünkü toplayıcı): gelen %d = yeni %d" % (d.get("gelen", -1), d.get("yeni", -1)),
            rc == 0 and d.get("gelen") == n1 == d.get("yeni"), e[:200])
    kontrol("sürüm 1 satırları sahipsiz (portalda görünmez)", q("select count(*) from robot_hareket where sahip is null;") == str(n1))
    s0 = json.loads(q("select robot_hareket_sahip_oku('recla', 30);", "anon"))
    kontrol("sahipsiz satır portal okuyucusuna düşmez (recla son[] 0)", s0 and s0["son"] == [] and s0["sahip"] == "recla", str(s0)[:200])

    # sürüm 2: sahip + konuşma + kaynak durumu
    rc, o, e = yaz(v2, db)
    d = json.loads(o) if rc == 0 else {}
    kontrol("sürüm 2 paket yazıldı: gelen %d · yeni %d (konuşma) · güncellenen %d (sahip eklendi)" % (
        d.get("gelen", -1), d.get("yeni", -1), d.get("guncellenen", -1)),
        rc == 0 and d.get("gelen") == n2 and d.get("yeni") == n2 - n1 and d.get("guncellenen") == n1 and d.get("surum") == 2, o + e[:200])
    kontrol("tabloda %d satır (tekrar yok)" % n2, q("select count(*) from robot_hareket;") == str(n2))
    rc, o, e = yaz(v2, db)
    d = json.loads(o) if rc == 0 else {}
    kontrol("aynı sürüm 2 paket ikinci kez: yeni 0 · güncellenen 0", rc == 0 and d.get("yeni") == 0 and d.get("guncellenen") == 0, o + e[:120])
    kontrol("konuşma satırının hepsi Recla'nın, hepsinde özet",
            q("select count(*) from robot_hareket where kaynak = 'konusma' and (sahip <> 'recla' or ozet is null);") == "0"
            and q("select count(*) from robot_hareket where kaynak = 'konusma';") == str(nk))
    kontrol("nabız kaynak durumu yazıldı (kurulmamış kaynak 'kurulmadi', 0 değil)",
            q("select kaynaklar->'olay'->>'durum' from robot_hareket_nabiz where tek;") == "kurulmadi")

    oku = lambda sql: json.loads(q(sql, "anon"))
    g = oku("select robot_hareket_oku(500);")
    t = oku("select robot_hareket_konusmali_oku(500);")
    kontrol("/robots okuyucusu: konuşma satırı 0 · yazici 2 · satırda ozet alanı · konuşma sayacı yok",
            g.get("yazici") == 2 and all(r["kaynak"] != "konusma" for r in g["son"]) and all("ozet" in r for r in g["son"])
            and "konusma24" not in g["sayac"] and "kaynaklar" not in g)
    kontrol("/robots/hareket okuyucusu: konuşma satırı listede, sayacı ayrı; hareket sayısı /robots ile AYNI",
            (nk == 0 or any(r["kaynak"] == "konusma" for r in t["son"]))
            and [t["sayac"][a] for a in ("s24", "g7", "toplam")] == [g["sayac"][a] for a in ("s24", "g7", "toplam")]
            and t["sayac"]["konusma_toplam"] == int(q("select count(*) from robot_hareket where kaynak = 'konusma' and zaman <= now();"))
            and "konusma" not in t["sayac"]["tur"], json.dumps(t["sayac"])[:300])
    kontrol("konuşma satırının metni okuyucuda: ozet dolu, tr/en etiketten",
            all(isinstance(r["ozet"], str) and r["tr"].startswith("konuşmada") for r in t["son"] if r["kaynak"] == "konusma"))

    sv = oku("select robot_hareket_sahip_oku('supervise', 500);")
    rc_ = oku("select robot_hareket_sahip_oku('recla', 500);")
    sv_n = int(q("select count(*) from robot_hareket where sahip = 'supervise' and zaman <= now();"))
    kontrol("supervise okuyucusu: yalnız Supervise satırı (%d), konuşma 0, konuşma kaynağının durumu 0" % sv_n,
            sv["sahip"] == "supervise" and len(sv["son"]) == min(sv_n, 500) and all(r["kaynak"] != "konusma" for r in sv["son"])
            and "konusma" not in (sv.get("kaynaklar") or {}) and sum(sv["sayac"]["kaynak"].values())
            == int(q("select count(*) from robot_hareket where sahip = 'supervise' and zaman <= now() and zaman > now() - interval '30 days';")),
            json.dumps({k: sv.get(k) for k in ("sahip", "kaynaklar")})[:300])
    kontrol("recla okuyucusu: Supervise satırı 0 · konuşma kaynağının durumu var",
            rc_["sahip"] == "recla" and "konusma" in (rc_.get("kaynaklar") or {})
            and sum(rc_["sayac"]["kaynak"].values()) == int(q(
                "select count(*) from robot_hareket where sahip = 'recla' and zaman <= now() and zaman > now() - interval '30 days';")))
    kontrol("kümede olmayan sahip → null (satır 0)", q("select robot_hareket_sahip_oku('kirlangic', 5) is null;", "anon") == "t")
    kontrol("n sınırı: sahip okuyucusu 100000 → ≤500", len(oku("select robot_hareket_sahip_oku('recla', 100000);")["son"]) <= 500)

    # sürüm 1 yeniden (eski toplayıcı ya da yoklama düştü): sahip korunur, kaynak durumu silinir (eski durum güncel okunmasın)
    rc, o, e = yaz(v1, db)
    kontrol("sürüm 2'den sonra sürüm 1: sahip korunur (sahipsiz satır 0), kaynak durumu silinir",
            rc == 0 and q("select count(*) from robot_hareket where sahip is null;") == "0"
            and q("select kaynaklar is null from robot_hareket_nabiz where tek;") == "t", o + e[:120])

    # KIRMIZI: hepsi ya da hiç; hata metni değeri yankılamaz
    once = q("select count(*) from robot_hareket;")
    k0 = next((s for s in v2["satirlar"] if s["kaynak"] == "konusma"), v2["satirlar"][0])
    t0 = next(s for s in v2["satirlar"] if s["kaynak"] != "konusma")
    def konus(**k):
        x = dict(k0, id="d" * 40, robot="sef", tur="konusma", kaynak="konusma", etiket="konusma_karar", sahip="recla",
                 ozet="Sitenin ana sayfası yeniden ölçüldü ve üç hata düzeltildi.")
        x.update(k)
        return x
    kirmizi = [
        ("özette e-posta", {"surum": 2, "satirlar": [konus(ozet="Rapor ali.veli@kirlangic-nakliyat.com.tr adresine gitti.")]}),
        ("özette adres", {"surum": 2, "satirlar": [konus(ozet="Sonuç https://ornek.com.tr/rapor sayfasında yayında.")]}),
        ("özette denetim karakteri", {"surum": 2, "satirlar": [konus(ozet="Satır bir\nsatır iki diye bölündü ve yazıldı.")]}),
        ("kısa özet", {"surum": 2, "satirlar": [konus(ozet="Kısa.")]}),
        ("özetsiz konuşma satırı", {"surum": 2, "satirlar": [konus(ozet=None)]}),
        ("konuşma satırının sahibi müşteri", {"surum": 2, "satirlar": [konus(sahip="supervise")]}),
        ("konuşma dışı satırda özet", {"surum": 2, "satirlar": [dict(t0, id="d" * 40, ozet="Kırlangıç Nakliyat için teklif yazıldı.")]}),
        ("kümede olmayan sahip", {"surum": 2, "satirlar": [dict(t0, id="d" * 40, sahip="kirlangic")]}),
        ("sürüm 2 satırında sahip yok", {"surum": 2, "satirlar": [{k: v for k, v in t0.items() if k != "sahip"} | {"id": "d" * 40}]}),
        ("sürüm 1'de konuşma satırı", {"surum": 1, "satirlar": [{k: v for k, v in konus().items() if k not in ("sahip", "ozet")}]}),
        ("sürüm 1'de sahip alanı", {"surum": 1, "satirlar": [dict({k: v for k, v in t0.items() if k != "ozet"}, id="d" * 40)]}),
        ("sürüm 1'de kaynak durumu", {"surum": 1, "satirlar": [], "kaynaklar": {"olay": {"durum": "kurulmadi"}}}),
        ("üst düzeyde beyaz liste dışı alan", {"surum": 2, "satirlar": [konus()], "not": "ali.veli@kirlangic-nakliyat.com.tr"}),
        ("kaynak durumunda serbest metin", {"surum": 2, "satirlar": [konus()],
                                           "kaynaklar": {"konusma": {"durum": "okundu", "not": "Ali Veli"}}}),
        ("kaynak durumu kümede değil", {"surum": 2, "satirlar": [konus()], "kaynaklar": {"konusma": {"durum": "bilmiyorum"}}}),
        ("kaynak adı kümede değil", {"surum": 2, "satirlar": [konus()], "kaynaklar": {"supabase": {"durum": "okundu"}}}),
        ("kaynak durumunda eksi sayı", {"surum": 2, "satirlar": [konus()], "kaynaklar": {"git": {"durum": "okundu", "satir": -1}}}),
        ("biri bozuk paket (hepsi ya da hiç)", {"surum": 2, "satirlar": [konus(), konus(id="e" * 40, ozet="Kısa.")]}),
    ]
    yanki = lambda e: any(x in e for x in ("ali.veli", "Ali Veli", "ornek.com", "Kırlangıç", "satır iki", "bilmiyorum")) \
        or "kirlangic" in e.lower() or "Failing row" in e
    for ad, p in kirmizi:
        rc, _, e = yaz(p, db)
        kontrol("KIRMIZI · %s → reddedildi, satır değişmedi, hata değer yankılamaz" % ad,
                rc != 0 and q("select count(*) from robot_hareket;") == once and not yanki(e), e[:160])
    rc, _, e = yaz({"surum": 2, "satirlar": [konus(ozet="Rapor ali.veli@kirlangic-nakliyat.com.tr adresine gitti.")]}, db)
    kontrol("hata metni reddedilen özeti yankılamaz", rc != 0 and "ali.veli" not in e and "kirlangic" not in e.lower(), e[:160])
    rc, o, e = yaz({"surum": 2, "satirlar": [konus()]}, db)
    kontrol("YEŞİL · temiz konuşma satırı yazılır", rc == 0 and json.loads(o).get("yeni") == 1, o + e[:120])
    psql("update robot_hareket_nabiz set son_yazim = now() - interval '3 hours' where tek;", db)
    rc, o, e = yaz({"surum": 2, "satirlar": [], "kaynaklar": {"olay": {"durum": "kurulmadi"}}}, db)
    kontrol("D5 · boş sürüm 2 paketi nabzı tazelemez", rc == 0 and json.loads(o).get("nabiz") == "degismedi"
            and q("select son_yazim < now() - interval '2 hours' from robot_hareket_nabiz where tek;") == "t", o + e[:120])

    print("▸ (B) yığın: %s (bütün migration'lar) · BEGIN … ROLLBACK" % DB)
    rc, o, e = yaz(v2, DB, on="begin;\n")
    kontrol("yığında sürüm 2 yazıcı çalışır (0082 öteki migration'larla uyumlu)",
            rc == 0 and json.loads(o.splitlines()[-1]).get("gelen") == n2, e[:200])
    psql("rollback;", DB)
    rc, o, e = psql("begin; select robot_hareket_sahip_oku('recla', 3)->>'sahip'; rollback;", DB, "anon")
    kontrol("yığında anon sahip okuyucusu çalışır", rc == 0 and "recla" in o, e[:200])

    subprocess.run(["psql", *HOST, "-d", "postgres", "-qc", "drop database if exists %s;" % YALITIK], capture_output=True)
    k = sum(1 for _, g_ in SONUC if not g_)
    print("════ robot hareketi sahip + konuşma: %d/%d yeşil%s" % (len(SONUC) - k, len(SONUC), "" if not k else " · %d KIRMIZI" % k))
    sys.exit(1 if k else 0)


if __name__ == "__main__":
    main()
