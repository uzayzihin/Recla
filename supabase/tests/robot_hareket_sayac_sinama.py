#!/usr/bin/env python3
"""
Recla — ROBOT HAREKETİ · SAYAÇ SINAMASI  (0078 + 0082 + 0083 + 0088 + 0089, gerçek paketle)
==========================================================================================
Kullanıcı (birebir; döküm 1495f1d1, 29 Eyl 05:26): "LOG EVERYTHING - EVERY ACTION AUDITABLE". Plan (söz alıntısı değil): K22, sayaç
asla eksilmez (25-CANLI-PLAN Context :427; oradaki 26 Eyl sözünün döküm karşılığı yok). İki veritabanında koşar (robot_hareket_sinif_sinama.py düzeni):

  (A) YALITILMIŞ: <db>_sayac sıfırdan: shim → SUPABASE VARSAYILAN YETKİLERİ (anon'a her yeni tablo ve fonksiyon "grant all") →
      0078 → 0082 → 0083 → 0088 → 0089 (iki kez: yeniden koşulabilir). "anon sayaç tablolarına ve yazıcıya dokunamaz" iddiası yetki
      VERİLMİŞKEN göçün kendi revoke'larıyla ölçülür. Toplamı küçülten paket REDDEDİLİR (hepsi ya da hiç), aynı paket iki kez = aynı,
      eksilten güncelleme / silme / truncate tetikle reddedilir, hata metni değer yankılamaz, okuyucular yol/metin basmaz.
  (B) YIĞIN: <db> (calistir.sh'ın bütün migration'larla kurduğu veritabanı), BEGIN … ROLLBACK: sürüm 5 yazımı + anon okuyucular.

Paket tools/kur/hareket_sayac.py'nin GERÇEK kodundan (sahte köklerle bir tur → paket(); ağsız, gerçek döküm okunmaz). Yazıcı n8n
akışının DOSYADAKİ sorgusuyla.

  python3 robot_hareket_sayac_sinama.py <veritabani>
  PGHOST_ARG="-h 127.0.0.1 -p 5499 -U postgres"   (calistir.sh ile aynı değişken)

Çıkış kodu 0 = hepsi yeşil.
"""
import datetime as dt, json, os, re, shlex, subprocess, sys, tempfile

DB = sys.argv[1] if len(sys.argv) > 1 else "recla_test"
YALITIK = DB + "_sayac"
REPO = os.environ.get("RECLA_REPO", os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..")))
HOST = shlex.split(os.environ.get("PGHOST_ARG", "-h /var/run/postgresql -U postgres"))
SONUC = []
SIRLAR = ("kirlangic", "Kırlangıç", "/Users/", "gizli", "Failing row", "ghp_", "ali.veli", "34 milyar", "ustareader", "thereader")
sys.path.insert(0, os.path.join(REPO, "tools", "kur"))


def psql(sql, db, rol=None):
    on = ("set role %s;\n" % rol) if rol else ""
    r = subprocess.run(["psql", *HOST, "-d", db, "-v", "ON_ERROR_STOP=1", "-Atq", "-f", "-"],
                       input=on + sql, capture_output=True, text=True)
    return r.returncode, r.stdout.strip(), r.stderr.strip()


def kontrol(ad, kosul, ayrinti=""):
    SONUC.append((ad, bool(kosul)))
    print("  %s %s%s" % ("✅" if kosul else "❌", ad, ("  · " + str(ayrinti)[:240]) if ayrinti and not kosul else ""))


def akis_sorgusu():
    wf = json.load(open(os.path.join(REPO, "n8n-workflows", "robot-hareket.json"), encoding="utf-8"))
    n = next(x for x in wf["nodes"] if x["name"] == "Hareket yaz (0078)")
    return n["parameters"]["query"].strip().rstrip(";")


def lit(v):
    return "'" + str(v).replace("'", "''") + "'"


def yaz(paket, db, on=""):
    sql = on + "prepare q_yaz(text) as %s;\nexecute q_yaz(%s);\n" % (AKIS, lit(json.dumps(paket, ensure_ascii=False)))
    return psql(sql, db)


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
                  "supabase/migrations/0088_robot_hareket_sinif.sql", "supabase/migrations/0089_robot_hareket_sayac.sql",
                  "supabase/migrations/0089_robot_hareket_sayac.sql"):
        sql = SUPABASE_VARSAYILAN if dosya is None else open(os.path.join(REPO, dosya), encoding="utf-8").read()
        rc, _, e = psql(sql, YALITIK)                                  # 0089 iki kez: yeniden koşulabilir (idempotent) olmalı
        if rc:
            sys.exit("❌ %s: %s" % (dosya or "varsayılan yetkiler", e[:400]))


def kume(db, tablo, ad):
    d = psql("select pg_get_constraintdef(oid) from pg_constraint where conrelid = '%s'::regclass and conname = '%s';" % (tablo, ad), db)[1]
    return sorted(set(re.findall(r"'([^']*)'::text", d)))


def gercek_paket():
    """hareket_sayac.py'nin kendi kodu, sahte köklerle: bir tur → sayaç + anlık + sürüm 5 paketi (ağ yok, gerçek döküm okunmaz)."""
    import hareket_sayac as HSY
    d = tempfile.mkdtemp(prefix="sayac-sinama-")
    os.environ.update(RECLA_SAYAC_CC=os.path.join(d, "cc"), RECLA_SAYAC_COWORK=os.path.join(d, "yok"),
                      RECLA_SAYAC_ROBOT=os.path.join(d, "yok"), RECLA_SAYAC_EYLEM=os.path.join(d, "eylem"),
                      RECLA_SAYAC_MASTERS=os.path.join(d, "Masters"), RECLA_SAYAC_DEFTER=os.path.join(d, "defter.sqlite"),
                      RECLA_SAYAC_GIT="", N8N_API_KEY="", RECLA_SAYAC_AG="0",                  # ağ sınıfları: ölçülmedi
                      RECLA_SAYAC_PS=os.path.join(d, "ps.json"), RECLA_SAYAC_ZAMANLI=os.path.join(d, "zamanli.txt"))
    cli = "/Applications/Claude.app/Contents/MacOS/Claude"                      # K25 sahte ps: 2 hesap, 3 süreç (gerçek ps okunmaz)
    with open(os.path.join(d, "ps.json"), "w", encoding="utf-8") as f:
        json.dump({"ben": "ali", "hesap": ["ali", "veli"], "surec": [["ali", 1, cli, cli, 0], ["veli", 2, cli, cli, 0],
                                                                    ["veli", 3, "/x/claude", "/x/claude -p", 0]]}, f)
    with open(os.path.join(d, "zamanli.txt"), "w", encoding="utf-8") as f:
        f.write("-\t0\tapp.recla.hareket\n")
    simdi = dt.datetime.now(dt.timezone.utc).replace(microsecond=0) - dt.timedelta(minutes=2)
    ts = lambda dk: (simdi - dt.timedelta(minutes=dk)).strftime("%Y-%m-%dT%H:%M:%S.000Z")
    os.makedirs(os.path.join(d, "cc", "p"))
    os.makedirs(os.path.join(d, "eylem"))
    os.makedirs(os.path.join(d, "Masters", "a"))
    for i in range(3):
        open(os.path.join(d, "Masters", "a", "f%d" % i), "w").close()
    satirlar = []
    for i in range(4):
        satirlar.append({"type": "assistant", "sessionId": "s-1", "timestamp": ts(i), "message": {
            "id": "msg_%d" % i, "usage": {"input_tokens": 1, "output_tokens": 10, "cache_read_input_tokens": 1000 * (i + 1),
                                           "cache_creation_input_tokens": 5},
            "content": [{"type": "tool_use", "id": "toolu_%d" % i, "name": "Bash" if i % 2 else "Read",
                         "input": {"command": "cat /Users/ali/gizli # ali.veli@kirlangic.com.tr"} if i % 2 else {"file_path": "/Users/ali/a"}}]}})
        satirlar.append({"type": "user", "sessionId": "s-1", "timestamp": ts(i), "message": {"content": [
            {"type": "tool_result", "tool_use_id": "toolu_%d" % i, "is_error": i == 3, "content": "Kırlangıç"}]}})
    with open(os.path.join(d, "cc", "p", "s-1.jsonl"), "w", encoding="utf-8") as f:
        f.write("".join(json.dumps(x, ensure_ascii=False) + "\n" for x in satirlar))
    with open(os.path.join(d, "eylem", "20260929.jsonl"), "w", encoding="utf-8") as f:
        f.write(json.dumps({"tarih": "2026-09-29", "saat": "05:00", "hedef": "Kırlangıç"}, ensure_ascii=False) + "\n")
    t, s, a = HSY.tur_kos(simdi)
    p = HSY.paket(s, a, t.db, simdi)
    t.db.close()
    return p, HSY.sozluk()


def main():
    global AKIS
    AKIS = akis_sorgusu()
    p5, soz = gercek_paket()
    print("▸ paket: sürüm %d · %d birim · %d kaynak · %d dakika satırı (hareket_sayac.py'nin kendi kodu, sahte kökler)" % (
        p5["surum"], len(p5["sayac"]), len(p5["sayac_kaynak"]), len(p5["dakika"])))

    print("▸ (A) yalıtılmış: shim + Supabase varsayılan yetkileri + 0078 + 0082 + 0083 + 0088 + 0089 (0089 iki kez)")
    kur_yalitik()
    db = YALITIK
    q = lambda sql, rol=None: psql(sql, db, rol)[1]

    # kümeler = hareket_sayac.py
    kontrol("birim kümesi = hareket_sayac.BIRIM (%d)" % len(soz["birim"]),
            kume(db, "robot_hareket_sayac", "robot_hareket_sayac_birim_check") == sorted(soz["birim"])
            == kume(db, "robot_hareket_sayac_kaynak", "robot_hareket_sayac_kaynak_birim_check"))
    kontrol("kaynak kümesi = hareket_sayac.KAYNAK", kume(db, "robot_hareket_sayac_kaynak", "robot_hareket_sayac_kaynak_kaynak_check") == sorted(soz["kaynak"]))
    kontrol("dakika rol kümesi = hareket_sayac.DAKIKA_ROL (%d)" % len(soz["dakika_rol"]),
            kume(db, "robot_hareket_dakika", "robot_hareket_dakika_rol_check") == sorted(soz["dakika_rol"]))
    kontrol("dakika sınıf kümesi = H1-H4", kume(db, "robot_hareket_dakika", "robot_hareket_dakika_sinif_check") == sorted(soz["dakika_sinif"]))

    # yetki: anon hiçbir iç parçaya dokunamaz
    for ad, sql in (("sayaç tablosunu okuyamaz", "select count(*) from robot_hareket_sayac;"),
                    ("kaynak kırılımını okuyamaz", "select count(*) from robot_hareket_sayac_kaynak;"),
                    ("anlık tablosunu okuyamaz", "select count(*) from robot_hareket_anlik;"),
                    ("dakika tablosunu okuyamaz", "select count(*) from robot_hareket_dakika;"),
                    ("sayaç tablosuna yazamaz", "insert into robot_hareket_sayac (birim, deger) values ('jeton', 1);"),
                    ("yazıcıyı çağıramaz", "select robot_hareket_yaz('{\"surum\":5}'::jsonb);"),
                    ("0088 yazıcısını (yaz4) çağıramaz", "select robot_hareket_yaz4('{\"surum\":4}'::jsonb);")):
        rc, _, e = psql(sql, db, "anon")
        kontrol("anon %s (yetki VERİLMİŞKEN revoke)" % ad, rc != 0 and "permission denied" in e, e[:120])

    # okuyucular boşken: 0 uydurulmaz
    o = json.loads(q("select robot_hareket_sayac_oku();", "anon"))
    kontrol("boş sayaç okuyucusu: yazici 5 · birim {} (0 uydurulmaz)", o.get("yazici") == 5 and o.get("birim") == {} and o.get("olcum_zamani") is None, o)
    o = json.loads(q("select robot_hareket_anlik_oku();", "anon"))
    kontrol("boş anlık okuyucusu: yazici 5 · koşan {} · ölçülemeyen [] · dakika []",
            o.get("yazici") == 5 and o.get("kosan") == {} and o.get("olculemedi") == [] and o.get("dakika") == [], o)

    # eski sürümler değişmeden: 0088 yazıcısına devir
    rc, o, e = yaz({"surum": 4, "sv": 1, "satirlar": [], "kaynaklar": {"git": {"durum": "okundu", "satir": 0}},
                    "siniflar": [["oturum", "aaaaaaaa", "2026-09-28", "H3", "", 7]]}, db)
    kontrol("sürüm 4 paket 0088 yazıcısına gider (sınıf sayacı yazıldı)", rc == 0 and json.loads(o).get("surum") == 4
            and q("select sayi from robot_hareket_sinif;") == "7", (o + e)[:200])
    kontrol("0088 okuyucusu değişmedi: yazici 4 (eski toplayıcı klonu sürüm 4'ten düşmez)",
            json.loads(q("select robot_hareket_oku(3);", "anon")).get("yazici") == 4)

    # sürüm 5: gerçek paket
    rc, o, e = yaz(p5, db)
    c = json.loads(o) if rc == 0 else {}
    kontrol("sürüm 5 gerçek paket yazıldı (%d birim · %d dakika)" % (c.get("sayac_gelen", -1), c.get("dakika_gelen", -1)),
            rc == 0 and c.get("surum") == 5 and c.get("sayac_gelen") == len(p5["sayac"]) and c.get("dakika_gelen") == len(p5["dakika"]), (o + e)[:300])
    s = json.loads(q("select robot_hareket_sayac_oku();", "anon"))
    kontrol("anon sayaç okuyucusu = paketin birimleri (birebir)", s.get("birim") == p5["sayac"], (s.get("birim"), p5["sayac"]))
    kontrol("anon kaynak kırılımı = paketin kırılımı", s.get("kaynak") == p5["sayac_kaynak"], s.get("kaynak"))
    kontrol("durum ve ilk gün okuyucuda", s.get("durum") == p5["durum"] and s.get("ilk_gun") == p5["ilk_gun"], (s.get("durum"), s.get("ilk_gun")))
    a = json.loads(q("select robot_hareket_anlik_oku();", "anon"))
    kontrol("anon anlık okuyucusu: koşan (sınıf sınıf, K25) · ölçülemeyen kodları · son 60 sn · dakika (son 60 dk) paketle aynı",
            a.get("kosan") == p5["anlik"]["kosan"] and a.get("olculemedi") == p5["anlik"]["olculemedi"]
            and a.get("kosan_toplam") == sum(p5["anlik"]["kosan"].values()) and a.get("son60") == p5["anlik"]["son60"]
            and sum(x[3] for x in a.get("dakika", [])) == sum(x[3] for x in p5["dakika"]) > 0, (a.get("dakika"), p5["dakika"]))
    yasak = re.compile(r"/Users/|@|kirlangic|Kırlangıç|toolu_|msg_|s-1|claude|session|token|veli|\"ali\"", re.I)
    kontrol("K25: paketin anlığı sınıf sınıf (süreç 3 = sahte ps · zamanlı 1) · ağ sınıfları ve sekme ölçülemeyenlerde (0 değil)",
            p5["anlik"]["kosan"].get("surec") == 3 and p5["anlik"]["kosan"].get("zamanli") == 1
            and {"akis_aktif", "saglik", "sekme"} <= set(p5["anlik"]["olculemedi"])
            and not set(p5["anlik"]["olculemedi"]) & set(p5["anlik"]["kosan"]), p5["anlik"])
    kontrol("okuyucularda yol · e-posta · müşteri adı · çağrı/oturum kimliği 0", not yasak.search(json.dumps(s, ensure_ascii=False) + json.dumps(a, ensure_ascii=False)))

    # aynı paket iki kez: aynı · büyüyen paket: artar
    rc, o, e = yaz(p5, db)
    kontrol("aynı paket ikinci kez: kabul, artan 0, toplam aynı", rc == 0 and json.loads(o).get("sayac_artan") == 0
            and json.loads(q("select robot_hareket_sayac_oku();"))["birim"] == p5["sayac"], (o + e)[:200])
    buyuk = json.loads(json.dumps(p5))
    buyuk["sayac"]["jeton"] += 1000
    buyuk["sayac_kaynak"]["oturum"]["jeton"] += 1000
    buyuk["dakika"] = [x[:3] + [x[3] + 2] for x in p5["dakika"]]
    rc, o, e = yaz(buyuk, db)
    s2 = json.loads(q("select robot_hareket_sayac_oku();"))
    kontrol("artan paket: jeton +1000, dakika greatest", rc == 0 and s2["birim"]["jeton"] == p5["sayac"]["jeton"] + 1000
            and json.loads(o).get("dakika_guncellenen") == len(p5["dakika"]), (o + e)[:200])

    # kırmızı: toplamı küçülten paket REDDEDİLİR, hepsi ya da hiç (aynı paketteki dakika ve anlık da yazılmaz)
    tablo = lambda: q("select (select string_agg(birim||'='||deger, ',' order by birim) from robot_hareket_sayac) || '|' || "
                      "(select string_agg(kaynak||birim||'='||deger, ',' order by kaynak, birim) from robot_hareket_sayac_kaynak) || '|' || "
                      "(select coalesce(sum(sayi), 0) from robot_hareket_dakika) || '|' || (select kosan::text from robot_hareket_anlik);")
    t0 = tablo()
    sonra = (dt.datetime.now(dt.timezone.utc) - dt.timedelta(seconds=30)).replace(microsecond=0).isoformat()
    dk = (dt.datetime.now(dt.timezone.utc) - dt.timedelta(minutes=1)).replace(second=0, microsecond=0).isoformat()

    def kopya(**ek):
        x = json.loads(json.dumps(buyuk))
        x.update(ek)
        return x
    kucuk = kopya(olcum_zamani=sonra, dakika=[[dk, "H3", "ust_oturum", 999]], anlik=dict(buyuk["anlik"], kosan={"robot": 77}, olculemedi=[]))
    kucuk["sayac"]["cagri"] -= 1
    kirmizi = [("toplamı küçülten paket (cagri −1; aynı pakette yeni dakika ve anlık)", kucuk),
               ("kaynak kırılımı küçülen", kopya(sayac_kaynak=dict(buyuk["sayac_kaynak"], oturum=dict(buyuk["sayac_kaynak"]["oturum"], jeton=1)))),
               ("küme dışı birim (yol)", kopya(sayac=dict(buyuk["sayac"], **{"/Users/ali/gizli": 1}))),
               ("kaynak ile birim eşleşmiyor (akış · jeton)", kopya(sayac_kaynak=dict(buyuk["sayac_kaynak"], akis={"jeton": 5}))),
               ("sayı yerine metin", kopya(sayac=dict(buyuk["sayac"], jeton="34 milyar"))),
               ("kesirli sayı", kopya(sayac=dict(buyuk["sayac"], eylem=1.5))),
               ("negatif sayı", kopya(sayac=dict(buyuk["sayac"], eylem=-1))),
               ("üst sınır aşıldı (10^15 + 1)", kopya(sayac=dict(buyuk["sayac"], jeton=10 ** 15 + 1))),
               ("durumda serbest metin", kopya(durum=dict(buyuk["durum"], oturum="Kırlangıç okundu"))),
               ("üst alanda komut", kopya(komut="cat /Users/ali/gizli")),
               ("anlıkta fazla alan", kopya(anlik=dict(buyuk["anlik"], yol="/Users/ali"))),
               ("anlıkta oturum kimliği", kopya(anlik=dict(buyuk["anlik"], kosan={"11111111-2222": 1}, olculemedi=[]))),
               ("anlıkta hesap adı (koşan anahtarı)", kopya(anlik=dict(buyuk["anlik"], kosan={"ustareader": 3}, olculemedi=[]))),
               ("ölçülemeyende küme dışı kod (hesap adı)", kopya(anlik=dict(buyuk["anlik"], olculemedi=buyuk["anlik"]["olculemedi"] + ["thereader"]))),
               ("ölçülemeyen sınıf 0 ile hem koşanda hem listede", kopya(anlik=dict(buyuk["anlik"], kosan=dict(buyuk["anlik"]["kosan"], sekme=0)))),
               ("ölçülemeyen listesi dizi değil", kopya(anlik=dict(buyuk["anlik"], olculemedi="sekme"))),
               ("ölçülemeyende tekrar", kopya(anlik=dict(buyuk["anlik"], olculemedi=["sekme", "sekme"]))),
               ("dakikada rol yerine e-posta", kopya(dakika=[[dk, "H3", "ali.veli@kirlangic.com.tr", 1]])),
               ("dakikada küme dışı sınıf", kopya(dakika=[[dk, "H9", "ust_oturum", 1]])),
               ("dakika başı değil (:30)", kopya(dakika=[[dk[:17] + "30" + dk[19:], "H3", "ust_oturum", 1]])),
               ("dakika gelecekte", kopya(dakika=[["2099-01-01T00:00:00+00:00", "H3", "ust_oturum", 1]])),
               ("5001 dakika satırı", kopya(dakika=[[dk, "H3", "ust_oturum", 1]] * 5001)),
               ("ölçüm zamanı gelecekte", kopya(olcum_zamani="2099-01-01T00:00:00+00:00")),
               ("ölçüm zamanı biçim dışı", kopya(olcum_zamani="29 Eyl 06:00"))]
    for ad, p in kirmizi:
        rc, _, e = yaz(p, db)
        sizan = [x for x in SIRLAR if x in e]
        kontrol("KIRMIZI · %s → reddedildi, tablolar değişmedi, hata değer yankılamıyor" % ad,
                rc != 0 and not sizan and tablo() == t0, (e[:200] + " sızan=%s" % sizan))

    # anlık: eski ölçüm yenisinin üstüne yazılmaz
    rc, _, e = yaz(kopya(olcum_zamani=sonra, anlik=dict(buyuk["anlik"], kosan={"robot": 3}, olculemedi=[])), db)
    eski = kopya(olcum_zamani="2026-09-01T00:00:00+03:00", anlik=dict(buyuk["anlik"], kosan={"robot": 99}, olculemedi=[]))
    rc2, _, e2 = yaz(eski, db)
    k = json.loads(q("select robot_hareket_anlik_oku();"))["kosan"]
    kontrol("anlık: yeni ölçüm yazılır, eski ölçüm (1 Eyl) yenisinin üstüne yazılmaz", rc == 0 and rc2 == 0 and k == {"robot": 3}, (k, e, e2))

    # tetik: service_role bile eksiltemez, silemez, anahtarı değiştiremez
    t1 = tablo()
    for ad, sql in (("sayaç eksiltme", "update robot_hareket_sayac set deger = deger - 1;"),
                    ("sayaç silme", "delete from robot_hareket_sayac;"), ("sayaç truncate", "truncate robot_hareket_sayac;"),
                    ("sayaç anahtarı", "update robot_hareket_sayac set birim = 'eylem' where birim = 'jeton';"),
                    ("kırılım eksiltme", "update robot_hareket_sayac_kaynak set deger = 0;"),
                    ("kırılım silme", "delete from robot_hareket_sayac_kaynak;"), ("kırılım truncate", "truncate robot_hareket_sayac_kaynak;"),
                    ("dakika eksiltme", "update robot_hareket_dakika set sayi = 1;"), ("dakika silme", "delete from robot_hareket_dakika;"),
                    ("dakika truncate", "truncate robot_hareket_dakika;"), ("dakika anahtarı", "update robot_hareket_dakika set rol = 'genel';")):
        rc, _, e = psql(sql, db, "service_role")
        kontrol("service_role bile: %s REDDEDİLİR" % ad, rc != 0 and tablo() == t1, e[:120])

    kontrol("okuyucular STABLE · SECURITY DEFINER", q("select string_agg(provolatile::text || prosecdef::text, ',' order by proname) from pg_proc "
                                                       "where proname in ('robot_hareket_sayac_oku','robot_hareket_anlik_oku');") == "strue,strue")

    print("▸ (B) yığın: %s (bütün migration'lar) · BEGIN … ROLLBACK" % DB)
    rc, o, e = yaz(p5, DB, on="begin;\n")
    kontrol("yığında sürüm 5 yazıcı çalışır", rc == 0 and json.loads(o.splitlines()[-1]).get("surum") == 5, e[:200])
    psql("rollback;", DB)
    rc, o, e = psql("begin; select (robot_hareket_sayac_oku())->>'yazici'; select (robot_hareket_anlik_oku())->>'yazici'; rollback;", DB, "anon")
    kontrol("yığında anon okuyucular yazici 5", rc == 0 and o.split() == ["5", "5"], (o + e)[:200])
    rc, o, e = psql("begin; select (robot_hareket_oku(3))->>'yazici'; rollback;", DB, "anon")
    kontrol("yığında /robots/hareket.json okuyucusu hâlâ yazici 4", rc == 0 and o.strip() == "4", (o + e)[:200])

    kalan = [a for a, ok in SONUC if not ok]
    print("\n%s %d/%d" % ("✅" if not kalan else "❌", len(SONUC) - len(kalan), len(SONUC)))
    sys.exit(1 if kalan else 0)


if __name__ == "__main__":
    main()
