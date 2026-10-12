#!/usr/bin/env python3
"""
Recla — ROBOT HAREKETİ · SAYAÇ ROL KIRILIMI SINAMASI  (0078 + 0082 + 0083 + 0088 + 0089 + 0104)
================================================================================================
DKS K74·2 (plan-anlik/20261009-ders-kararlari-log-everything.md:19): "Yanlış kovadan çıkan robot=0 sitede yayımlanmaz."
0104: yazıcı sürüm 6 (rol · robot_kirilim · rol_kontrol), /robots/sayac.json'da rol alanı, kaynak.robot yok.

  (A) YALITILMIŞ: <db>_sayac_rol sıfırdan: shim → SUPABASE VARSAYILAN YETKİLERİ (anon'a her yeni tablo ve fonksiyon "grant all") →
      0078 → 0082 → 0083 → 0088 → 0089 → 0104 (iki kez: yeniden koşulabilir). Ölçülenler:
        · yaz5 gövdesi = 0089'un yazıcısı (ayrı bir 0089-yalnız veritabanındaki prosrc ile birebir)
        · boş tablo: "rol": {} (0 uydurulmaz), yazici 5 (toplayıcı yoklaması), kaynak.robot yok
        · sürüm 5 gerçek paket (hareket_sayac.py'nin kendi kodu, sahte kökler) aynen yazılır; robot kaynak satırı tabloda VAR,
          okuyucuda YOK (kırmızı: "kaynak.robot alanı gelirse okuyucu okumamalı")
        · sürüm 6 = aday (robot_hareket_sayac_rol_aday.json, 9 Eki 15:26): okuyucu çıktısı adayla ALAN ALAN aynı
        · kırmızı sürüm 6 paketleri: eksik/fazla kova, eksik birim, metin, negatif, çağrılı > döküm, çift sayım (kırılım ≠ robot),
          rol kontrolü farkı, defter ≠ rol, rol > birim.cagri, yol anahtarı … → REDDEDİLİR, hiçbir tablo değişmez, hata değer
          yankılamaz
        · yeniden sınıflama (robot dökümü günlüğe geçer) kabul: rol görüntüdür, sayaç değil; eski ölçüm yenisini ezmez
        · tetik: service_role bile rol görüntüsünü silemez, eski ölçümle güncelleyemez
        · geriye uyum: main toplayıcısının yoklaması (yazici 5 + birim) geçer; sayac_kapisi yeni alanları tanımıyorsa bu ÖLÇÜLÜR
          ve yazılır (yüksek su kaynağı olarak kullanılmaz); tools/kur/hareket_rol.py varsa (PR #158) kapısı okuyucu çıktısını GEÇİRİR
          ve sabit cümleler birebir
  (B) YIĞIN: <db> (calistir.sh'ın bütün migration'larla kurduğu veritabanı), BEGIN … ROLLBACK: sürüm 6 yazımı + anon okuyucu.

  python3 robot_hareket_sayac_rol_sinama.py <veritabani>
  PGHOST_ARG="-h 127.0.0.1 -p 5499 -U postgres"   (calistir.sh ile aynı değişken)
  RECLA_0104=<yol>  göç dosyası yerine başka dosya (mutant sınaması)

Çıkış kodu 0 = hepsi yeşil.
"""
import datetime as dt, json, os, re, shlex, subprocess, sys

DB = sys.argv[1] if len(sys.argv) > 1 else "recla_test"
YALITIK = DB + "_sayac_rol"
YALNIZ89 = DB + "_sayac_rol89"
REPO = os.environ.get("RECLA_REPO", os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..")))
HOST = shlex.split(os.environ.get("PGHOST_ARG", "-h /var/run/postgresql -U postgres"))
MIG0104 = os.environ.get("RECLA_0104", os.path.join(REPO, "supabase/migrations/0104_robot_hareket_sayac_rol.sql"))
ADAY = json.load(open(os.path.join(REPO, "supabase/tests/robot_hareket_sayac_rol_aday.json"), encoding="utf-8"))
SONUC = []
SIRLAR = ("kirlangic", "Kırlangıç", "/Users/", "gizli", "Failing row", "ghp_", "ali.veli", "219836", "ustareader", "thereader")
KOVA = ("robot", "insan", "sef", "siniflanmadi", "gunluk")
ROBOT = ("fisli_isci", "robot_sh", "denetci", "alt_ajan", "is_akisi")
sys.path.insert(0, os.path.join(REPO, "tools", "kur"))
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))


def psql(sql, db, rol=None):
    on = ("set role %s;\n" % rol) if rol else ""
    r = subprocess.run(["psql", *HOST, "-d", db, "-v", "ON_ERROR_STOP=1", "-Atq", "-f", "-"],
                       input=on + sql, capture_output=True, text=True)
    return r.returncode, r.stdout.strip(), r.stderr.strip()


def kontrol(ad, kosul, ayrinti=""):
    SONUC.append((ad, bool(kosul)))
    print("  %s %s%s" % ("✅" if kosul else "❌", ad, ("  · " + str(ayrinti)[:300]) if ayrinti and not kosul else ""))


def akis_sorgusu():
    wf = json.load(open(os.path.join(REPO, "n8n-workflows", "robot-hareket.json"), encoding="utf-8"))
    n = next(x for x in wf["nodes"] if x["name"] == "Hareket yaz (0078)")
    return n["parameters"]["query"].strip().rstrip(";")


def lit(v):
    return "'" + str(v).replace("'", "''") + "'"


def yaz(paket, db, on=""):
    """n8n akışının DOSYADAKİ sorgusuyla (webhook gövdesi aynen $1): akış değişmeden sürüm 6'yı taşır."""
    sql = on + "prepare q_yaz(text) as %s;\nexecute q_yaz(%s);\n" % (AKIS, lit(json.dumps(paket, ensure_ascii=False)))
    return psql(sql, db)


SUPABASE_VARSAYILAN = """
alter default privileges in schema public grant all on tables    to anon, authenticated, service_role;
alter default privileges in schema public grant all on functions to anon, authenticated, service_role;
alter default privileges in schema public grant all on sequences to anon, authenticated, service_role;
"""
ONCEKI = ("supabase/migrations/0078_robot_hareket.sql", "supabase/migrations/0082_robot_hareket_sahip.sql",
          "supabase/migrations/0083_robot_hareket_ajan.sql", "supabase/migrations/0088_robot_hareket_sinif.sql",
          "supabase/migrations/0089_robot_hareket_sayac.sql")


def kur(db, dosyalar):
    subprocess.run(["psql", *HOST, "-d", "postgres", "-qc", "drop database if exists %s;" % db], capture_output=True)
    if subprocess.run(["psql", *HOST, "-d", "postgres", "-qc", "create database %s;" % db], capture_output=True).returncode:
        sys.exit("❌ %s kurulamadı" % db)
    for dosya in ("supabase/tests/00_supabase_shim.sql", None) + tuple(dosyalar):
        yol = dosya if dosya is None or os.path.isabs(dosya) else os.path.join(REPO, dosya)
        sql = SUPABASE_VARSAYILAN if dosya is None else open(yol, encoding="utf-8").read()
        rc, _, e = psql(sql, db)
        if rc:
            sys.exit("❌ %s: %s" % (dosya or "varsayılan yetkiler", e[:400]))


def tr_iso(t):
    return t.astimezone(dt.timezone(dt.timedelta(hours=3))).replace(microsecond=0).isoformat()


def main():
    global AKIS
    AKIS = akis_sorgusu()
    import robot_hareket_sayac_sinama as S89                                  # gerçek sürüm 5 paketi (sahte kökler, ağsız)
    p5, _ = S89.gercek_paket()
    import hareket_sayac as HSY

    print("▸ (A) yalıtılmış: shim + Supabase varsayılan yetkileri + 0078 + 0082 + 0083 + 0088 + 0089 + 0104 (0104 iki kez)")
    kur(YALNIZ89, ONCEKI)
    kur(YALITIK, ONCEKI + (MIG0104, MIG0104))
    db = YALITIK
    q = lambda sql, rol=None: psql(sql, db, rol)[1]
    oku = lambda rol="anon": json.loads(q("select robot_hareket_sayac_oku();", rol))

    kaynak_sql = "select prosrc from pg_proc where proname = '%s' and pronamespace = 'public'::regnamespace;"
    kontrol("yaz5 gövdesi = 0089'un yazıcısı (0089-yalnız veritabanındaki robot_hareket_yaz ile birebir)",
            psql(kaynak_sql % "robot_hareket_yaz5", db)[1] == psql(kaynak_sql % "robot_hareket_yaz", YALNIZ89)[1] != "")
    kontrol("0104 iki kez koştu: yaz5 tek, yaz tek",
            q("select count(*) from pg_proc where proname in ('robot_hareket_yaz5','robot_hareket_yaz') "
              "and pronamespace = 'public'::regnamespace;") == "2")

    # yetki: anon iç parçalara dokunamaz
    for ad, sql in (("rol tablosunu okuyamaz", "select count(*) from robot_hareket_sayac_rol;"),
                    ("rol tablosuna yazamaz", "insert into robot_hareket_sayac_rol (olcum_zamani, rol, robot_kirilim, rol_kontrol) "
                                              "values (now(), '{}', '{}', '{}');"),
                    ("yazıcıyı çağıramaz", "select robot_hareket_yaz('{\"surum\":6}'::jsonb);"),
                    ("0089 yazıcısını (yaz5) çağıramaz", "select robot_hareket_yaz5('{\"surum\":5}'::jsonb);")):
        rc, _, e = psql(sql, db, "anon")
        kontrol("anon %s (yetki VERİLMİŞKEN revoke)" % ad, rc != 0 and "permission denied" in e, e[:120])

    # boş: 0 uydurulmaz, yoklama değişmez
    o = oku()
    kontrol("boş okuyucu: yazici 5 · rol {} · robot_kirilim/tanım yok · birim {} (0 uydurulmaz)",
            o.get("yazici") == 5 and o.get("surum") == 1 and o.get("rol") == {} and o.get("birim") == {}
            and not ({"robot_kirilim", "rol_kontrol", "robot_tanim", "insan_rolu", "kapsam"} & set(o)), o)

    # sürüm 5 gerçek paket: aynen; kaynak.robot tabloda var, okuyucuda yok. Sahte köklerde robot akışı yok: canlıdaki biçimle
    # (9 Eki 12:22Z: cagri 0 · kosu 0 · dokum 554 · jeton 82.753) robot kırılımı eklenir: yanlış kovanın 0'ı
    p5 = json.loads(json.dumps(p5))
    p5["sayac_kaynak"]["robot"] = {"cagri": 0, "kosu": 0, "dokum": 554, "jeton": 82753}
    rc, out, e = yaz(p5, db)
    c = json.loads(out) if rc == 0 else {}
    kontrol("sürüm 5 gerçek paket 0089 yazıcısına gider (surum 5, %d birim)" % c.get("sayac_gelen", -1),
            rc == 0 and c.get("surum") == 5 and c.get("sayac_gelen") == len(p5["sayac"]), (out + e)[:300])
    kontrol("tabloda robot kaynak satırı VAR (cagri 0 dahil 4 satır; silinmedi)",
            q("select count(*) from robot_hareket_sayac_kaynak where kaynak = 'robot';", "service_role") == "4")
    o = oku()
    kontrol("KIRMIZI · kaynak.robot tabloda var → okuyucu YAYIMLAMAZ (K74·2)", "robot" not in o.get("kaynak", {}), o.get("kaynak"))
    kontrol("öteki kaynaklar paketle birebir", o.get("kaynak") == {k: v for k, v in p5["sayac_kaynak"].items() if k != "robot"},
            (o.get("kaynak"), p5["sayac_kaynak"]))
    kontrol("sürüm 5 sonrası rol hâlâ {} (ölçülmedi, 0 değil)", o.get("rol") == {}, o.get("rol"))

    # sürüm 6 = aday (TUR 2): okuyucu çıktısı adayla alan alan aynı
    simdi = dt.datetime.now(dt.timezone.utc) - dt.timedelta(minutes=1)
    p6 = {"surum": 6, "olcum_zamani": tr_iso(simdi), "ilk_gun": ADAY["ilk_gun"], "sayac": ADAY["birim"],
          "sayac_kaynak": ADAY["kaynak"], "durum": ADAY["durum"], "anlik": p5["anlik"], "dakika": [],
          "rol": ADAY["rol"], "robot_kirilim": ADAY["robot_kirilim"], "rol_kontrol": ADAY["rol_kontrol"]}
    rc, out, e = yaz(p6, db)
    c = json.loads(out) if rc == 0 else {}
    kontrol("sürüm 6 aday paketi n8n akışının sorgusuyla yazıldı (surum 6 · rol_yazildi)", rc == 0 and c.get("surum") == 6
            and c.get("rol_yazildi") is True and c.get("sayac_gelen") == len(ADAY["birim"]), (out + e)[:300])
    o = oku()
    for alan in ("rol", "robot_kirilim", "rol_kontrol", "robot_tanim", "insan_rolu", "kapsam", "birim", "durum", "ilk_gun", "surum"):
        kontrol("okuyucu.%s = aday.%s" % (alan, alan), o.get(alan) == ADAY.get(alan), (o.get(alan), ADAY.get(alan)))
    kontrol("okuyucu.kaynak = aday.kaynak (robot yok; p5'in robot satırı tabloda kalsa da)", o.get("kaynak") == ADAY["kaynak"],
            (o.get("kaynak"), ADAY["kaynak"]))
    kontrol("üst alanlar = aday ∪ {yazici, guncellendi}; kaynak.robot 0", set(o) == set(ADAY) | {"yazici", "guncellendi"}
            and "robot" not in o["kaynak"], set(o) ^ (set(ADAY) | {"yazici", "guncellendi"}))
    kontrol("okuyucu.olcum_zamani = paketin ölçüm anı", dt.datetime.fromisoformat(o["olcum_zamani"]) == dt.datetime.fromisoformat(p6["olcum_zamani"]))
    kontrol("çift sayım yok: robot kırılımı toplamı = rol.robot (üç birim)",
            all(sum(o["robot_kirilim"][r][b] for r in ROBOT) == o["rol"]["robot"][b] for b in ("cagri", "dokum", "dokum_cagrili")))
    kontrol("rollere dağılan çağrı = defter (fark 0) ≤ birim.cagri", sum(v["cagri"] for v in o["rol"].values())
            == o["rol_kontrol"]["cagri_defter"] <= o["birim"]["cagri"] and o["rol_kontrol"]["fark"] == 0)
    yasak = re.compile(r"/Users/|@|kirlangic|Kırlangıç|toolu_|msg_|s-1|session|token|ustareader|thereader", re.I)
    kontrol("okuyucuda yol · e-posta · kimlik 0", not yasak.search(json.dumps(o, ensure_ascii=False)))

    # geriye uyum: main toplayıcısı (yoklama) + sayaç kapısı; PR #158 hareket_rol.py varsa onun kapısı ve sabitleri
    kontrol("main toplayıcı yoklaması geçer: yazici == hareket_sayac.YAZICI (%d) ve birim nesne" % HSY.YAZICI,
            o.get("yazici") == HSY.YAZICI and isinstance(o.get("birim"), dict))
    u = {x: o[x] for x in o if x not in ("yazici", "guncellendi")}
    try:
        HSY.sayac_kapisi(u)
        kapi = "geçti"
    except HSY.SayacDurdu as x:
        kapi = "durdu: %s" % x
    if os.path.exists(os.path.join(REPO, "tools", "kur", "hareket_rol.py")):
        import hareket_rol as R
        kontrol("toplayıcı sayac_kapisi (rol alanlı, PR #158) okuyucu çıktısını GEÇİRİR", kapi == "geçti", kapi)
        kontrol("sabit cümleler hareket_rol.py / hareket_sayac.py ile birebir",
                o["robot_tanim"] == R.ROBOT_TANIM and o["insan_rolu"] == R.INSAN_ROLU and o["kapsam"] == HSY.KAPSAM)
        kontrol("kova ve robot kırılımı kümeleri = hareket_rol.KOVA_SIRA / KOVA['robot']",
                tuple(R.KOVA_SIRA) == KOVA and tuple(R.KOVA["robot"]) == ROBOT)
    else:
        kontrol("main sayac_kapisi rol alanlarını tanımıyor → yayın ek yüksek su olarak kullanılmaz (ÖLÇÜLDÜ, PR #158 ile kalkar)",
                kapi.startswith("durdu") and "beyaz liste" in kapi, kapi)
        p_eski = HSY.paket({"olcum_zamani": p6["olcum_zamani"], "ilk_gun": None, "birim": dict(ADAY["birim"], jeton=1),
                            "kaynak": {"oturum": {"jeton": 1}}, "durum": ADAY["durum"]}, p5["anlik"], None,
                           simdi, {x: o[x] for x in o})
        kontrol("main paket() yayındaki birimle yine max alır (küçülen toplam gitmez: jeton 1 → %d)" % ADAY["birim"]["jeton"],
                p_eski["sayac"]["jeton"] == ADAY["birim"]["jeton"])

    # kırmızı sürüm 6
    tablo = lambda: q("select (select string_agg(birim||'='||deger, ',' order by birim) from robot_hareket_sayac) || '|' || "
                      "(select string_agg(kaynak||birim||'='||deger, ',' order by kaynak, birim) from robot_hareket_sayac_kaynak) || '|' || "
                      "(select olcum_zamani::text || rol::text || robot_kirilim::text || rol_kontrol::text from robot_hareket_sayac_rol) || '|' || "
                      "(select olcum_zamani::text from robot_hareket_sayac_nabiz);", "service_role")
    t0 = tablo()
    sonra = tr_iso(dt.datetime.now(dt.timezone.utc) - dt.timedelta(seconds=20))

    def kopya(**ek):
        x = json.loads(json.dumps(p6))
        x["olcum_zamani"] = sonra
        for k, v in ek.items():
            if v is None:
                x.pop(k, None)
            else:
                x[k] = v
        return x

    def rol_ile(kova, birim, deger, alan="rol"):
        x = json.loads(json.dumps(p6[alan]))
        x[kova][birim] = deger
        return x

    cift = rol_ile("fisli_isci", "cagri", ADAY["robot_kirilim"]["fisli_isci"]["cagri"] + 1, "robot_kirilim")
    kayan = rol_ile("robot", "cagri", ADAY["rol"]["robot"]["cagri"] - 1)                 # 1 çağrı robottan düştü, hiçbir yere gitmedi
    kayan["siniflanmadi"]["cagri"] += 0
    fazla = json.loads(json.dumps(p6["rol"])); fazla["ust_oturum"] = {"cagri": 0, "dokum": 0, "dokum_cagrili": 0}
    eksik = json.loads(json.dumps(p6["rol"])); del eksik["siniflanmadi"]
    eksik_b = json.loads(json.dumps(p6["rol"])); del eksik_b["sef"]["dokum_cagrili"]
    yol = json.loads(json.dumps(p6["robot_kirilim"])); yol["/Users/ali/gizli"] = yol.pop("denetci")
    kirmizi = [
        ("sürüm 6'da rol yok", kopya(rol=None)),
        ("sürüm 6'da robot_kirilim yok", kopya(robot_kirilim=None)),
        ("sürüm 6'da rol_kontrol yok", kopya(rol_kontrol=None)),
        ("eksik kova (sınıflanmadı; bilinmeyen 0 sayılmaz)", kopya(rol=eksik)),
        ("küme dışı kova (ust_oturum)", kopya(rol=fazla)),
        ("eksik birim (sef.dokum_cagrili)", kopya(rol=eksik_b)),
        ("robot kırılımında yol anahtarı", kopya(robot_kirilim=yol)),
        ("metin değer", kopya(rol=rol_ile("insan", "cagri", "219836 çağrı"))),
        ("negatif değer", kopya(rol=rol_ile("insan", "dokum", -1))),
        ("kesirli değer", kopya(rol=rol_ile("insan", "dokum", 1.5))),
        ("üst sınır aşıldı (10^15 + 1)", kopya(rol=rol_ile("gunluk", "dokum", 10 ** 15 + 1))),
        ("çağrılı döküm > döküm", kopya(rol=rol_ile("sef", "dokum_cagrili", ADAY["rol"]["sef"]["dokum"] + 1))),
        ("ÇİFT SAYIM: kırılım toplamı ≠ rol.robot (fisli_isci +1)", kopya(robot_kirilim=cift)),
        ("rol kontrolü fark ≠ 0", kopya(rol_kontrol=dict(ADAY["rol_kontrol"], fark=1, cagri_defter=ADAY["rol_kontrol"]["cagri_defter"] + 1))),
        ("rollere dağılan ≠ defter (1 çağrı kayıp)", kopya(rol=kayan, robot_kirilim=dict(p6["robot_kirilim"], is_akisi=dict(
            p6["robot_kirilim"]["is_akisi"], cagri=p6["robot_kirilim"]["is_akisi"]["cagri"] - 1)))),
        ("rol kontrolünde fazla alan (yol)", kopya(rol_kontrol=dict(ADAY["rol_kontrol"], yol="/Users/ali"))),
        ("rollere dağılan çağrı > birim.cagri", kopya(
            rol=rol_ile("siniflanmadi", "cagri", ADAY["rol"]["siniflanmadi"]["cagri"] + ADAY["birim"]["cagri"]),
            rol_kontrol={"cagri_defter": ADAY["rol_kontrol"]["cagri_defter"] + ADAY["birim"]["cagri"],
                         "cagri_rol": ADAY["rol_kontrol"]["cagri_rol"] + ADAY["birim"]["cagri"], "fark": 0})),
        ("rol nesne değil (dizi)", kopya(rol=[1, 2])),
        ("sürüm 6'da sayaç küçülüyor (sürüm 5 kapısı da işler)", kopya(sayac=dict(ADAY["birim"], cagri=ADAY["birim"]["cagri"] - 1))),
        ("sürüm 6'da beyaz liste dışı üst alan", kopya(komut="cat /Users/ali/gizli")),
    ]
    for ad, p in kirmizi:
        rc, _, e = yaz(p, db)
        sizan = [x for x in SIRLAR if x in e]
        kontrol("KIRMIZI · %s → reddedildi, tablolar değişmedi, hata değer yankılamıyor" % ad,
                rc != 0 and not sizan and tablo() == t0, (e[:200] + " sızan=%s" % sizan))

    # yeniden sınıflama kabul (görüntü, sayaç değil): 185 robot dökümü günlüğe geçer
    yeni_rol = json.loads(json.dumps(p6["rol"]))
    yeni_rol["robot"]["dokum"] -= 185; yeni_rol["gunluk"]["dokum"] += 185
    yeni_k = json.loads(json.dumps(p6["robot_kirilim"])); yeni_k["is_akisi"]["dokum"] -= 185
    rc, out, e = yaz(kopya(rol=yeni_rol, robot_kirilim=yeni_k), db)
    o = oku()
    kontrol("yeniden sınıflama kabul: robot döküm −185, günlük +185 (toplam aynı; sayaç değil görüntü)",
            rc == 0 and o["rol"]["robot"]["dokum"] == ADAY["rol"]["robot"]["dokum"] - 185
            and o["rol"]["gunluk"]["dokum"] == ADAY["rol"]["gunluk"]["dokum"] + 185, (out + e)[:200])
    t1 = tablo()
    eski = kopya(rol=p6["rol"], robot_kirilim=p6["robot_kirilim"])
    eski["olcum_zamani"] = "2026-09-01T00:00:00+03:00"
    rc, out, e = yaz(eski, db)
    kontrol("eski ölçüm (1 Eyl) yenisinin üstüne yazılmaz: kabul ama rol_yazildi false, görüntü aynı",
            rc == 0 and json.loads(out).get("rol_yazildi") is False and tablo() == t1, (out + e)[:200])

    # tetik: service_role bile
    for ad, sql in (("rol silme", "delete from robot_hareket_sayac_rol;"), ("rol truncate", "truncate robot_hareket_sayac_rol;"),
                    ("eski ölçümle güncelleme", "update robot_hareket_sayac_rol set olcum_zamani = '2026-01-01';"),
                    ("ilk anı değiştirme", "update robot_hareket_sayac_rol set ilk = now() - interval '1 day';")):
        rc, _, e = psql(sql, db, "service_role")
        kontrol("service_role bile: %s REDDEDİLİR" % ad, rc != 0 and tablo() == t1, e[:120])

    # toplayıcının KENDİ sürüm 6 paketi (hareket_sayac.paket, sahte kökler): okuyucu "rol" taşıyor → sürüm 6; yazıcı kabul eder
    if hasattr(HSY, "YAZICI_ROL"):
        kur(YALITIK + "g", ONCEKI + (MIG0104,))
        t_, s_, a_ = HSY.tur_kos(dt.datetime.now(dt.timezone.utc).replace(microsecond=0) - dt.timedelta(minutes=1))
        uzak = json.loads(psql("select robot_hareket_sayac_oku();", YALITIK + "g", "anon")[1])
        g6 = HSY.paket(s_, a_, t_.db, t_.simdi, uzak)
        g5 = HSY.paket(s_, a_, t_.db, t_.simdi, {k: v for k, v in uzak.items() if k != "rol"})
        t_.db.close()
        kontrol("toplayıcı paket(): boş okuyucu \"rol\": {} taşıyor → sürüm %d; rol anahtarı yoksa sürüm %d" % (g6["surum"], g5["surum"]),
                g6["surum"] == 6 and g5["surum"] == 5 and "rol" not in g5 and "robot" not in g6["sayac_kaynak"], (g6["surum"], g5["surum"]))
        rc, out, e = yaz(g6, YALITIK + "g")
        c = json.loads(out) if rc == 0 else {}
        o6 = json.loads(psql("select robot_hareket_sayac_oku();", YALITIK + "g", "anon")[1]) if rc == 0 else {}
        kontrol("toplayıcının sürüm 6 paketi 0104 yazıcısından geçer (rol_yazildi) · okuyucu.rol = paket.rol · kaynak.robot yok",
                rc == 0 and c.get("surum") == 6 and c.get("rol_yazildi") is True and o6.get("rol") == g6["rol"]
                and o6.get("robot_kirilim") == g6["robot_kirilim"] and o6.get("rol_kontrol") == g6["rol_kontrol"]
                and "robot" not in o6.get("kaynak", {}) and o6.get("birim") == g6["sayac"], (out + e)[:300])
        kontrol("okuyucu çıktısı toplayıcının sayac_kapisi'ndan geçer (yayın yeniden ek yüksek su kaynağı)",
                HSY.sayac_kaynagi({x: o6[x] for x in o6 if x not in ("yazici", "guncellendi")}, "uzak") is not None)

    # eski sürümler değişmeden
    rc, out, e = yaz({"surum": 4, "sv": 1, "satirlar": [], "kaynaklar": {"git": {"durum": "okundu", "satir": 0}},
                      "siniflar": [["oturum", "aaaaaaaa", "2026-09-28", "H3", "", 7]]}, db)
    kontrol("sürüm 4 paket hâlâ 0088 yazıcısına gider (yaz → yaz5 → yaz4)", rc == 0 and json.loads(out).get("surum") == 4, (out + e)[:200])
    kontrol("0088 okuyucusu değişmedi: yazici 4", json.loads(q("select robot_hareket_oku(3);", "anon")).get("yazici") == 4)
    kontrol("okuyucu STABLE · SECURITY DEFINER", q("select provolatile::text || prosecdef::text from pg_proc "
                                                    "where proname = 'robot_hareket_sayac_oku';") == "strue")

    if os.environ.get("RECLA_YIGIN", "1") != "0":
        print("▸ (B) yığın: %s (bütün migration'lar) · BEGIN … ROLLBACK" % DB)
        p6b = dict(p6, olcum_zamani=sonra)
        rc, out, e = yaz(p6b, DB, on="begin;\n")
        kontrol("yığında sürüm 6 yazıcı çalışır", rc == 0 and json.loads(out.splitlines()[-1]).get("surum") == 6, e[:200])
        psql("rollback;", DB)
        rc, out, e = psql("begin; select (robot_hareket_sayac_oku())->>'yazici', (robot_hareket_sayac_oku()) ? 'rol', "
                          "(robot_hareket_sayac_oku())->'kaynak' ? 'robot'; rollback;", DB, "anon")
        kontrol("yığında anon okuyucu: yazici 5 · rol anahtarı var · kaynak.robot yok", rc == 0 and out.strip() == "5|t|f", (out + e)[:200])

    kalan = [a for a, ok in SONUC if not ok]
    print("\n%s %d/%d" % ("✅" if not kalan else "❌", len(SONUC) - len(kalan), len(SONUC)))
    sys.exit(1 if kalan else 0)


if __name__ == "__main__":
    main()
