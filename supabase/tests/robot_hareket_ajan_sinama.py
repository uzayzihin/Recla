#!/usr/bin/env python3
"""
Recla — ROBOT HAREKETİ · AJAN KOŞULARI + GÖRÜNÜRLÜK SINAMASI  (0078 + 0082 + 0083, robot-hareket.json'un SQL'i, gerçek satırlarla)
=================================================================================================================================
Kullanıcı 25 Eyl (birebir): "recla app tum musterilerde olur, tum musteriler de /recla da olur, ama bir baska musteri bir baska
musteride olmaz" · "robotlarin gercek logunu paylsalim". İki veritabanında koşar (robot_hareket_sahip_sinama.py düzeni):

  (A) YALITILMIŞ: <db>_ajan sıfırdan: shim → SUPABASE VARSAYILAN YETKİLERİ (anon'a her yeni tablo ve fonksiyon için "grant all";
      canlı Supabase böyle) → 0078 → 0082 → 0083. "anon adım tablosunu, müşteri tablosunu, yardımcıları ve yazıcıyı kullanamaz"
      iddiası yetki VERİLMİŞKEN migration'ın kendi revoke'larıyla ölçülür. Görünürlük SAHTE ikinci müşteriyle (kirlangic) ölçülür.
  (B) YIĞIN: <db> (calistir.sh'ın bütün migration'larla kurduğu veritabanı), BEGIN … ROLLBACK.

Paketler tools/kur/hareket.py'nin GERÇEK kuru çıktısı: `--kuru --json --surum 3` (--gonder'in boş defterle göndereceği ana paket +
ajan paketleri, adımlarıyla). Kayıt kökü ya da ajan kökü yoksa (CI) sabit küçük paketler. Yazıcı n8n akışının DOSYADAKİ sorgusuyla.

  python3 robot_hareket_ajan_sinama.py <veritabani>
  PGHOST_ARG="-h 127.0.0.1 -p 5499 -U postgres"   (calistir.sh ile aynı değişken)

Çıkış kodu 0 = hepsi yeşil.
"""
import json, os, re, shlex, subprocess, sys

DB = sys.argv[1] if len(sys.argv) > 1 else "recla_test"
YALITIK = DB + "_ajan"
REPO = os.environ.get("RECLA_REPO", os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..")))
HOST = shlex.split(os.environ.get("PGHOST_ARG", "-h /var/run/postgresql -U postgres"))
SONUC = []
PY = [sys.executable, os.path.join(REPO, "tools", "kur", "hareket.py")]
ORTAM = dict(os.environ, N8N_API_KEY="")
SIRLAR = ("ali.veli", "Ali Veli", "Kırlangıç", "kirlangic-nakliyat", "/Users/", "gizli.txt", "Nermin", "Failing row")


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


Z = "2026-09-25T16:43:00+03:00"


def ajan_satiri(id_, sahip="recla", adimlar=None, **ek):
    adimlar = [[0, "komut", "Count lines in the report", 0], [5, "okuma", None, 0], [9, "komut", None, 1]] if adimlar is None else adimlar
    s = {"id": id_, "zaman": Z, "robot": "kod", "tur": "ajan", "sonuc": "bitti", "pr": None, "sure_sn": 60, "kanit_yolu": "/robots/hareket",
         "kaynak": "ajan", "etiket": "ajan_kosusu", "sahip": sahip,
         "ozet": "Reader'ın asistan robotu, kod ajanı olarak %d araç adımıyla işini bitirdi." % len(adimlar),
         "tus": "sef_fisi", "arac": len(adimlar), "jeton": 5402, "ust": "reader", "adimlar": adimlar}
    s.update(ek)
    return s


def kayit_satiri(id_, sahip, **ek):
    s = {"id": id_, "zaman": Z, "robot": "kurulum", "tur": "kosu", "sonuc": "basarili", "pr": None, "sure_sn": 60,
         "kanit_yolu": "/robots/kurulum/log", "kaynak": "kayit", "etiket": "geo_teshis", "sahip": sahip, "ozet": None,
         "tus": None, "arac": None, "jeton": None, "ust": None, "adimlar": None}
    s.update(ek)
    return s


def paketler():
    """Gerçek kuru çıktı: (ana v3 + ajan paketleri, v2 paketi, v1 paketi, kaynak açıklaması). Olmazsa sabit küçük paketler."""
    r3 = subprocess.run(PY + ["--kuru", "--json", "--surum", "3"], capture_output=True, text=True, env=ORTAM)
    r2 = subprocess.run(PY + ["--kuru", "--json", "--surum", "2"], capture_output=True, text=True, env=ORTAM)
    r1 = subprocess.run(PY + ["--kuru", "--json"], capture_output=True, text=True, env=ORTAM)
    if r3.returncode == 0 and r2.returncode == 0 and r1.returncode == 0:
        p3 = json.loads(r3.stdout)["paketler"]
        if len(p3) > 1:
            return p3, json.loads(r2.stdout), json.loads(r1.stdout), "gerçek kuru çıktı"
    k = {"ajan": {"durum": "okundu", "satir": 2, "suruyor": 1, "kosan": 1, "adim": 5, "gizli": 1, "dokumsuz": 0}}
    ana = {"surum": 3, "satirlar": [kayit_satiri("a" * 40, "recla"), kayit_satiri("b" * 40, "supervise")], "kaynaklar": k}
    aj = {"surum": 3, "satirlar": [ajan_satiri("c" * 40), ajan_satiri("d" * 40, "supervise", [[0, "yazma", None, 0], [3, "komut", None, 1]])],
          "kaynaklar": k}
    v2 = {"surum": 2, "satirlar": [{x: s[x] for x in s if x not in ("tus", "arac", "jeton", "ust", "adimlar")} for s in ana["satirlar"]]}
    v1 = {"surum": 1, "satirlar": [{x: s[x] for x in s if x not in ("tus", "arac", "jeton", "ust", "adimlar", "sahip", "ozet")}
                                   for s in ana["satirlar"]]}
    return [ana, aj], v2, v1, "sabit küçük paketler (kayıt ya da ajan kökü yok)"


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
                  "supabase/migrations/0082_robot_hareket_sahip.sql", "supabase/migrations/0083_robot_hareket_ajan.sql"):
        sql = SUPABASE_VARSAYILAN if dosya is None else open(os.path.join(REPO, dosya), encoding="utf-8").read()
        rc, _, e = psql(sql, YALITIK)
        if rc:
            sys.exit("❌ %s: %s" % (dosya or "varsayılan yetkiler", e[:400]))


def kume(db, ad):
    d = psql("select pg_get_constraintdef(oid) from pg_constraint where conname = '%s';" % ad, db)[1]
    return sorted(set(re.findall(r"'([^']+)'::text", d)))


def main():
    global AKIS
    AKIS = akis_sorgusu()
    p3, v2, v1, kaynak = paketler()
    ana, ajanlar = p3[0], p3[1:]
    n_ana = len(ana["satirlar"])
    n_ajan = sum(len(p["satirlar"]) for p in ajanlar)
    n_adim = sum(s["arac"] for p in ajanlar for s in p["satirlar"])
    n_gizli = sum(1 for p in ajanlar for s in p["satirlar"] for a in s["adimlar"] if a[3])
    print("▸ paketler: ana (sürüm 3) %d satır · ajan %d paket, %d koşu, %d adım (%d gizli) · %s" % (
        n_ana, len(ajanlar), n_ajan, n_adim, n_gizli, kaynak))
    sozluk = json.loads(subprocess.run(PY + ["--sozluk-json"], capture_output=True, text=True, env=ORTAM).stdout)

    print("▸ (A) yalıtılmış: shim + Supabase varsayılan yetkileri + 0078 + 0082 + 0083")
    kur_yalitik()
    db = YALITIK
    q = lambda sql, rol=None: psql(sql, db, rol)[1]

    # yetki
    for f in ("robot_hareket_oku(integer)", "robot_hareket_konusmali_oku(integer)", "robot_hareket_sahip_oku(text,integer)",
              "robot_hareket_ajan_oku(integer,integer)", "robot_hareket_log_oku(text,integer)"):
        kontrol("anon %s çağırabilir" % f, q("select has_function_privilege('anon','%s','execute');" % f) == "t")
    for f in ("robot_hareket_ozet_ic(text,boolean,integer)", "robot_hareket_yaz(jsonb)", "robot_hareket_ajan_json(text,text,text[])",
              "robot_hareket_sahip_goster(text,text,text[])"):
        kontrol("anon %s çağıramaz" % f, q("select has_function_privilege('anon','%s','execute');" % f) == "f")
    for t in ("robot_hareket_adim", "robot_hareket_musteri"):
        kontrol("anon %s tablosunu okuyamaz" % t, q("select has_table_privilege('anon','%s','select');" % t) == "f")
        kontrol("authenticated %s tablosunu okuyamaz" % t, q("select has_table_privilege('authenticated','%s','select');" % t) == "f")
    kontrol("beş okuyucu da STABLE (PostgREST GET) ve tek imza",
            q("select string_agg(provolatile::text, '' order by proname) || '/' || count(*) from pg_proc where proname in "
              "('robot_hareket_oku','robot_hareket_konusmali_oku','robot_hareket_sahip_oku','robot_hareket_ajan_oku','robot_hareket_log_oku');")
            == "sssss/5")
    rc, _, e = psql("select robot_hareket_ajan_json('x', null, null);", db, "anon")
    kontrol("anon yardımcıyı çağırınca REDDEDİLİR (çalıştırma)", rc != 0 and "permission denied" in e, e[:120])

    # kümeler = hareket.py
    ek88 = sozluk.get("ek_0088", {})                     # 0088'in eki (dal eşitleme etiketi): eşliğini robot_hareket_sinif_sinama.py ölçer
    beklenen = {"robot": sozluk["robot"] + sozluk["rol"], "tur": sozluk["tur"], "sonuc": sorted(set(sozluk["sonuc"]) | set(sozluk["ajan_sonuc"])),
                "kaynak": sozluk["kaynak"], "sahip": sozluk["sahip"], "tus": sozluk["tus"], "ust": sozluk["ust"]}
    for sutun, kum in beklenen.items():
        kontrol("küme %s = hareket.py" % sutun, kume(db, "robot_hareket_%s_check" % sutun) == sorted(kum), str(kume(db, "robot_hareket_%s_check" % sutun)))
    kontrol("adım türü kümesi = hareket.py ADIM_TUR",
            sorted(set(re.findall(r"'([^']+)'::text", q("select pg_get_constraintdef(oid) from pg_constraint where conrelid = "
                                                           "'robot_hareket_adim'::regclass and pg_get_constraintdef(oid) like '%tur =%';"))))
            == sorted(sozluk["adim_tur"]))
    tohum = dict((r.split("|")[0], r.split("|")[1:]) for r in q("select kod||'|'||tr||'|'||en from robot_hareket_etiket;").splitlines())
    kontrol("etiket tohumu (0078 + 0082 + 0083) = hareket.py ETIKET, 0088 eki hariç (%d kod)" % len(tohum),
            tohum == {k: list(v) for k, v in sozluk["etiket"].items() if k not in ek88.get("etiket", [])})
    kontrol("müşteri tablosu: supervise portallı, ad izni ASKIDA (false)", q("select kod||':'||ad_izni||':'||portal from robot_hareket_musteri;")
            == "supervise:false:true")

    # sürüm 1 ve 2 değişmeden çalışır (bugünkü toplayıcı)
    rc, o, e = yaz(v1, db)
    kontrol("sürüm 1 paket 0083'te de yazılır", rc == 0 and json.loads(o).get("gelen") == len(v1["satirlar"]), e[:200])
    rc, o, e = yaz(v2, db)
    kontrol("sürüm 2 paket 0083'te de yazılır", rc == 0 and json.loads(o).get("gelen") == len(v2["satirlar"]), e[:200])

    # sürüm 3: ana + ajan paketleri
    rc, o, e = yaz(ana, db)
    kontrol("sürüm 3 ana paket yazıldı (%d satır)" % n_ana, rc == 0 and json.loads(o).get("surum") == 3, e[:200])
    yeni = adim = 0
    hatali = []
    for i, p in enumerate(ajanlar, 1):
        rc, o, e = yaz(p, db)
        if rc:
            hatali.append((i, e[:200]))
            continue
        d = json.loads(o)
        yeni += d.get("yeni", 0)
        adim += d.get("adim", 0)
    kontrol("ajan paketleri yazıldı: %d paket · yeni %d koşu · %d adım" % (len(ajanlar), yeni, adim),
            not hatali and yeni == n_ajan and adim == n_adim, str(hatali)[:300])
    kontrol("tabloda %d ajan koşusu, %d adım, %d gizli adım (adım silinmedi)" % (n_ajan, n_adim, n_gizli),
            q("select count(*) from robot_hareket where kaynak = 'ajan';") == str(n_ajan)
            and q("select count(*) from robot_hareket_adim;") == str(n_adim)
            and q("select count(*) from robot_hareket_adim where gizli;") == str(n_gizli))
    kontrol("her ajan koşusunda araç sayısı = adım sayısı",
            q("select count(*) from robot_hareket h where kaynak = 'ajan' and arac <> (select count(*) from robot_hareket_adim d where d.hareket_id = h.id);") == "0")
    kontrol("gizli adımın metni yok", q("select count(*) from robot_hareket_adim where gizli and aciklama is not null;") == "0")
    # aynı koşu iki kez yazılmaz
    y2 = a2 = g2 = 0
    for p in ajanlar:
        rc, o, e = yaz(p, db)
        d = json.loads(o) if rc == 0 else {}
        y2 += d.get("yeni", -1); g2 += d.get("guncellenen", -1)
    kontrol("aynı ajan paketleri ikinci kez: yeni 0 · güncellenen 0 · koşu ve adım sayısı değişmedi",
            y2 == 0 and g2 == 0 and q("select count(*) from robot_hareket where kaynak = 'ajan';") == str(n_ajan)
            and q("select count(*) from robot_hareket_adim;") == str(n_adim))
    kontrol("nabız: ajan kaynağının durumu yazıldı (koşan sayısı sayı)",
            q("select jsonb_typeof(kaynaklar->'ajan'->'kosan') from robot_hareket_nabiz where tek;") == "number")

    # GÖRÜNÜRLÜK: sahte ikinci müşteri (kirlangic) portallı olarak eklenir
    psql("alter table robot_hareket drop constraint robot_hareket_sahip_check; alter table robot_hareket add constraint robot_hareket_sahip_check"
         " check (sahip is null or sahip in ('recla','supervise','musteri','kirlangic'));"
         " insert into robot_hareket_musteri (kod, ad, ad_izni, portal) values ('kirlangic', 'Kırlangıç Nakliyat', false, true);", db)
    sahte = {"surum": 3, "satirlar": [kayit_satiri("e" * 40, "kirlangic"), kayit_satiri("f" * 40, "supervise"),
                                      ajan_satiri("1" * 40, "kirlangic"), ajan_satiri("2" * 40, "supervise")]}
    rc, o, e = yaz(sahte, db)
    kontrol("sahte müşteri satırları yazıldı (2 kayıt + 2 ajan)", rc == 0 and json.loads(o).get("yeni") == 4, e[:200])
    oku = lambda sql: json.loads(q(sql, "anon"))
    sv = oku("select robot_hareket_sahip_oku('supervise', 500);")
    kr = oku("select robot_hareket_sahip_oku('kirlangic', 500);")
    rc_ = oku("select robot_hareket_sahip_oku('recla', 500);")
    tam = oku("select robot_hareket_konusmali_oku(500);")
    genel = oku("select robot_hareket_oku(500);")
    sahipler = lambda o: sorted({r.get("sahip") for r in o["son"]} | {r.get("sahip") for r in o["ajan"]["son"]})
    say_sql = lambda kosul, ajan: int(q("select count(*) from robot_hareket where %s and kaynak %s 'ajan' and zaman <= now();" % (kosul, "=" if ajan else "<>")))
    kontrol("supervise portalı: yalnız Recla + Supervise satırı; kirlangic 0",
            sahipler(sv) == ["recla", "supervise"] and "kirlangic" not in json.dumps(sv, ensure_ascii=False).lower()
            and sv["ajan"]["sayac"]["toplam"] == say_sql("sahip in ('recla','supervise')", True), str(sahipler(sv)))
    kontrol("kirlangic portalı: yalnız Recla + kirlangic satırı; Supervise 0",
            sahipler(kr) == ["kirlangic", "recla"] and "supervise" not in json.dumps(kr, ensure_ascii=False).lower()
            and kr["ajan"]["sayac"]["toplam"] == say_sql("sahip in ('recla','kirlangic')", True), str(sahipler(kr)))
    kontrol("/recla: bütün satırlar; ad izni olmayan müşteri 'musteri' (Supervise ASKIDA, kirlangic yok) · müşteri adı 0",
            sahipler(rc_) == ["musteri", "recla"] and rc_["musteri_adlari"] == {} and rc_["ajan"]["sayac"]["toplam"] == say_sql("true", True)
            and not re.search(r"supervise|kirlangic|kırlangıç", json.dumps(rc_, ensure_ascii=False).lower()), str(sahipler(rc_)))
    kontrol("/recla kaynak dağılımı müşterinin satırlarını da sayar (son 30 gün)",
            sum(rc_["sayac"]["kaynak"].values()) == int(q("select count(*) from robot_hareket where zaman <= now() and zaman > now() - interval '30 days';")))
    psql("update robot_hareket_musteri set ad_izni = true where kod = 'supervise';", db)
    rc_i = oku("select robot_hareket_sahip_oku('recla', 500);")
    psql("update robot_hareket_musteri set ad_izni = false where kod = 'supervise';", db)
    kontrol("ad izni kaydedilince /recla'da Supervise adıyla (izin geri alınınca yine 'musteri')",
            "supervise" in sahipler(rc_i) and rc_i["musteri_adlari"] == {"supervise": "Supervise"} and "kirlangic" not in json.dumps(rc_i))
    kontrol("/robots/hareket (genel): müşteri kodu 0, ajan bölümü var",
            not re.search(r"supervise|kirlangic", json.dumps(tam, ensure_ascii=False).lower()) and tam["ajan"]["sayac"]["toplam"] == say_sql("true", True))
    kontrol("/robots (robot_hareket_oku) değişmedi: konuşma 0 · ajan 0 · satırda sahip yok · ajan bölümü yok · yazici 3",
            genel.get("yazici") == 3 and all(r["kaynak"] not in ("konusma", "ajan") and "sahip" not in r for r in genel["son"])
            and "ajan" not in genel and "kaynaklar" not in genel and genel["sayac"]["s24"] == tam["sayac"]["s24"])
    kontrol("hareket sayısı ajan koşusunu saymaz (ajan ayrı)",
            tam["sayac"]["toplam"] == say_sql("tur not in ('sinama','konusma')", False))
    kontrol("portalı olmayan sahip → null", q("select robot_hareket_sahip_oku('musteri', 5) is null and robot_hareket_sahip_oku('yok', 5) is null;", "anon") == "t")

    # ajan okuyucusu: sayfalı, hiçbiri atlanmaz
    t1 = oku("select robot_hareket_ajan_oku(1, 50);")
    toplam = t1["sayac"]["toplam"]
    gorulen = 0
    for i in range(1, t1["sayfa_sayisi"] + 1):
        gorulen += len(oku("select robot_hareket_ajan_oku(%d, 50);" % i)["kosular"])
    kontrol("ajan okuyucusu: %d koşu, %d sayfa; sayfaların toplamı = toplam (hiçbiri atlanmadı)" % (toplam, t1["sayfa_sayisi"]),
            toplam == say_sql("true", True) and gorulen == toplam and t1["sayfa_sayisi"] == -(-toplam // 50))
    kontrol("ajan okuyucusu: kosu 12 hane, tam kimlik ve iç kanıt yok, müşteri adı yok",
            all(re.match(r"^[0-9a-f]{12}$", k["kosu"]) for k in t1["kosular"]) and not re.search(r'"[0-9a-f]{40}"|_kanit|oturum', json.dumps(t1))
            and not re.search(r"supervise|kirlangic", json.dumps(t1).lower()))
    kontrol("n sınırı 200 · sayfa sınırın dışındaysa son sayfa", len(oku("select robot_hareket_ajan_oku(1, 100000);")["kosular"]) <= 200
            and oku("select robot_hareket_ajan_oku(99999, 50);")["sayfa"] == t1["sayfa_sayisi"])
    ornek = q("select left(id, 12) from robot_hareket where kaynak = 'ajan' order by arac desc, id limit 1;")
    lg = oku("select robot_hareket_log_oku('%s', 1);" % ornek)
    arac = int(q("select arac from robot_hareket where left(id, 12) = '%s' and kaynak = 'ajan';" % ornek))
    sayfalar = [oku("select robot_hareket_log_oku('%s', %d);" % (ornek, i)) for i in range(1, lg["sayfa_sayisi"] + 1)]
    tum_adim = [a for s in sayfalar for a in s["adimlar"]]
    kontrol("log okuyucusu: en uzun koşu %d adım · %d sayfa (sayfa başı ≤200) · sayfaların toplamı = araç sayısı · sıra korunur · "
            "gizli adımın metni yok" % (arac, lg["sayfa_sayisi"]),
            lg["adim_toplam"] == arac == len(tum_adim) and lg["sayfa_sayisi"] == max(1, -(-arac // 200))
            and all(len(s["adimlar"]) <= 200 for s in sayfalar) and [a[0] for a in tum_adim] == sorted(a[0] for a in tum_adim)
            and all(a[2] is None for a in tum_adim if a[3] == 1) and lg["gizli_toplam"] == sum(1 for a in tum_adim if a[3] == 1),
            json.dumps({k: lg.get(k) for k in ("adim_toplam", "gizli_toplam", "sayfa_sayisi")}))
    kontrol("log okuyucusu: biçim dışı ya da bilinmeyen kosu → null (40 hane, büyük harf ve ajan olmayan satır dahil)",
            q("select robot_hareket_log_oku('zzz', 1) is null and robot_hareket_log_oku(repeat('a', 40), 1) is null and "
              "robot_hareket_log_oku('ffffffffffff', 1) is null and robot_hareket_log_oku(null, 1) is null;", "anon") == "t")

    # KIRMIZI: hepsi ya da hiç; hata metni değer yankılamaz
    once = q("select count(*) || '/' || (select count(*) from robot_hareket_adim) from robot_hareket;")
    kirmizi = [
        ("adım açıklamasında dosya yolu", [ajan_satiri("9" * 40, adimlar=[[0, "komut", "Edit /Users/ali/Documents/gizli.txt", 0]])]),
        ("adım açıklamasında e-posta", [ajan_satiri("9" * 40, adimlar=[[0, "komut", "Mail ali.veli@kirlangic-nakliyat.com.tr", 0]])]),
        ("gizli adımda metin", [ajan_satiri("9" * 40, adimlar=[[0, "komut", "Nermin Hanım maili", 1]])]),
        ("araç sayısı adım sayısına eşit değil", [ajan_satiri("9" * 40, arac=7)]),
        ("adım türü kümede değil", [ajan_satiri("9" * 40, adimlar=[[0, "github", None, 0]])]),
        ("adım dört parçalı değil", [ajan_satiri("9" * 40, adimlar=[[0, "komut", None]])]),
        ("tuş kümede değil", [ajan_satiri("9" * 40, tus="kullanici")]),
        ("üst kümede değil (kimlik yazılamaz)", [ajan_satiri("9" * 40, ust="a1b2c3d4e5f6a7b8c")]),
        ("ajan satırında özet yok", [ajan_satiri("9" * 40, ozet=None)]),
        ("ajan satırında hareket sonucu", [ajan_satiri("9" * 40, sonuc="gecti")]),
        ("ajan dışı satırda rol", [kayit_satiri("9" * 40, "recla", robot="kod")]),
        ("ajan dışı satırda adım", [kayit_satiri("9" * 40, "recla", adimlar=[[0, "komut", None, 0]])]),
        ("ajan dışı satırda jeton", [kayit_satiri("9" * 40, "recla", jeton=10)]),
        ("satırda iç kanıt alanı", [dict(ajan_satiri("9" * 40), _kanit={"oturum": "Nermin"})]),
        ("biri bozuk paket (hepsi ya da hiç)", [ajan_satiri("8" * 40), ajan_satiri("9" * 40, adimlar=[[0, "komut", "Edit /Users/ali/gizli.txt", 0]])]),
    ]
    for ad, satirlar in kirmizi:
        rc, _, e = yaz({"surum": 3, "satirlar": satirlar}, db)
        kontrol("KIRMIZI · %s → reddedildi, satır ve adım değişmedi, hata değer yankılamaz" % ad,
                rc != 0 and q("select count(*) || '/' || (select count(*) from robot_hareket_adim) from robot_hareket;") == once
                and not any(x in e for x in SIRLAR), e[:160])
    rc, _, e = yaz({"surum": 2, "satirlar": [], "kaynaklar": {"ajan": {"durum": "okundu"}}}, db)
    kontrol("KIRMIZI · sürüm 2'de ajan kaynağının durumu → reddedildi", rc != 0, e[:120])
    rc, _, e = yaz({"surum": 2, "satirlar": [ajan_satiri("9" * 40)]}, db)
    kontrol("KIRMIZI · sürüm 2'de ajan alanları → reddedildi", rc != 0, e[:120])
    psql("update robot_hareket_nabiz set son_yazim = now() - interval '3 hours' where tek;", db)
    rc, o, e = yaz({"surum": 3, "satirlar": [], "kaynaklar": {"ajan": {"durum": "okundu", "kosan": 3}}}, db)
    kontrol("D5 · boş sürüm 3 paketi nabzı tazelemez", rc == 0 and json.loads(o).get("nabiz") == "degismedi"
            and q("select son_yazim < now() - interval '2 hours' from robot_hareket_nabiz where tek;") == "t", o + e[:120])

    print("▸ (B) yığın: %s (bütün migration'lar) · BEGIN … ROLLBACK" % DB)
    sql = "begin;\n" + "".join("prepare q%d(text) as %s;\nexecute q%d(%s);\n" % (i, AKIS, i, lit(json.dumps(p, ensure_ascii=False)))
                               for i, p in enumerate(p3)) + "set role anon;\nselect robot_hareket_ajan_oku(1, 5)->'sayac'->>'toplam';\nrollback;\n"
    r = subprocess.run(["psql", *HOST, "-d", DB, "-v", "ON_ERROR_STOP=1", "-Atq", "-f", "-"], input=sql, capture_output=True, text=True)
    son = r.stdout.strip().splitlines()[-1] if r.stdout.strip() else ""
    kontrol("yığında sürüm 3 yazıcı ve anon ajan okuyucusu çalışır (%s koşu)" % son, r.returncode == 0 and son == str(n_ajan), r.stderr[:200])

    subprocess.run(["psql", *HOST, "-d", "postgres", "-qc", "drop database if exists %s;" % YALITIK], capture_output=True)
    k = sum(1 for _, g_ in SONUC if not g_)
    print("════ robot hareketi ajan + görünürlük: %d/%d yeşil%s" % (len(SONUC) - k, len(SONUC), "" if not k else " · %d KIRMIZI" % k))
    sys.exit(1 if k else 0)


if __name__ == "__main__":
    main()
