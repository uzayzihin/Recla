#!/usr/bin/env python3
"""0100 · YAPAY ZEKÂ HARCAMA KAPISI sınaması (G20, 6 Eki 2026). supabase/tests/calistir.sh çağırır.

Yalıtılmış veritabanı (<DB>_ai): shim → Supabase varsayılan yetkileri (anon/authenticated her yeni fonksiyona
"grant all" alır; göçün revoke'ları ancak böyle sınanır) → TÜM göçler (sort -V). Her durum kendi işleminde,
ROLLBACK. Eşzamanlılık durumu (iki oturum, aynı anda) yalıtılmış DB'de commit eder; DB sonda silinir.

Kırmızı örnekler: kill switch kapalı · bayrak satırı yok · tavan sayı değil · yol tavanı dolu · işletme/platform
$ dolu · istek başı en kötü $ fazla → izin=false ve ai.ret satırı. Kilit sökülünce eşzamanlı iki koşu ikisi de
geçer (kilidin işe yaradığının kanıtı).

Kaynak izi: a0GjG6td ASR:5428-5431 · lX9YlG3M ASR:226-227, :395 · YV7bVCQO ASR:48 · HGrVMaJI ASR:9
Kullanım: ai_harcama_sinama.py [DB]   PGHOST_ARG="-h 127.0.0.1 -p 5499 -U postgres"
"""
import json, os, re, shlex, subprocess, sys, time

REPO = os.environ.get("RECLA_REPO") or os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
HOST = shlex.split(os.environ.get("PGHOST_ARG", "-h /var/run/postgresql -U postgres"))
DB = (sys.argv[1] if len(sys.argv) > 1 else os.environ.get("RECLA_TEST_DB", "recla_test")) + "_ai"
GOC = os.path.join(REPO, "supabase/migrations/0100_ai_harcama_kapisi.sql")
SUPABASE_VARSAYILAN = """
alter default privileges in schema public grant all on tables    to anon, authenticated, service_role;
alter default privileges in schema public grant all on functions to anon, authenticated, service_role;
alter default privileges in schema public grant all on sequences to anon, authenticated, service_role;
"""
A, B = "00000000-0000-4000-8000-00000000a100", "00000000-0000-4000-8000-00000000b100"
FIXTURE = f"""
insert into auth.users (id, email) values ('00000000-0000-4000-8000-0000000001a1', '__t0100_a@recla.invalid'),
                                          ('00000000-0000-4000-8000-0000000001b1', '__t0100_b@recla.invalid');
insert into owners (id, auth_user_id, business_name, plan) values
  ('{A}', '00000000-0000-4000-8000-0000000001a1', '__TEST__ 0100 A', 'free'),
  ('{B}', '00000000-0000-4000-8000-0000000001b1', '__TEST__ 0100 B', 'business');
"""
SONUC = []


def psql(sql, db=DB, args=()):
    return subprocess.run(["psql", *HOST, "-d", db, "-v", "ON_ERROR_STOP=1", "-Atq", *args, "-f", "-"],
                          input=sql, capture_output=True, text=True)


def kontrol(ad, kosul, ayrinti=""):
    SONUC.append(bool(kosul))
    print("  %s %s%s" % ("✅" if kosul else "❌", ad, ("  · " + str(ayrinti)[:300]) if ayrinti and not kosul else ""))


def islem(govde):
    """BEGIN; fixture; govde; ROLLBACK — son select'in satırlarını döndürür (| ayraçlı)."""
    r = psql("begin;\n" + FIXTURE + govde + "\nrollback;\n")
    return r.returncode, r.stdout.strip().splitlines(), r.stderr.strip()


def ac(owner=A, yol="chat", model="claude-sonnet-5", mt=8000, isl=0.10, plat=1.00, kotu=0.08):
    return f"select izin, coalesce(sebep,'-'), kosu_id is not null from ai_kosu_ac('{owner}', '{yol}', 'anthropic', '{model}', {mt}, {isl}, {plat}, {kotu});"


def istek(cost, owner=A, gun="now()"):
    # Geçmiş tarihli satır için events'e doğrudan ekleme (ekle-yalnız tetikleyici INSERT'e izin verir).
    return (f"insert into events (owner_id, type, payload, created_at) values ('{owner}', 'ai.istek', "
            f"jsonb_build_object('cost_usd', {cost}, 'kosu_id', 0), {gun});")


def kur():
    psql("drop database if exists %s;" % DB, db="postgres")
    if psql("create database %s;" % DB, db="postgres").returncode:
        sys.exit("❌ %s kurulamadı" % DB)
    goc = sorted((f for f in os.listdir(os.path.join(REPO, "supabase", "migrations")) if f.endswith(".sql")),
                 key=lambda f: [int(p) if p.isdigit() else p for p in re.split(r"(\d+)", f)])
    adimlar = [("shim", open(os.path.join(REPO, "supabase/tests/00_supabase_shim.sql"), encoding="utf-8").read()),
               ("varsayılan yetkiler", SUPABASE_VARSAYILAN)]
    adimlar += [(f, open(os.path.join(REPO, "supabase/migrations", f), encoding="utf-8").read()) for f in goc]
    for ad, sql in adimlar:
        r = psql(sql)
        if r.returncode:
            sys.exit("❌ %s: %s" % (ad, r.stderr.strip()[:400]))


def n8n_sorgu(dugum):
    d = json.load(open(os.path.join(REPO, "n8n-workflows/cron-followup.json"), encoding="utf-8"))
    return next(n for n in d["nodes"] if n["name"] == dugum)["parameters"]["query"]


def main():
    kur()
    print("── 0100 ai harcama kapısı · yalıtılmış DB %s ──" % DB)

    k, s, e = islem(ac() + ac() + ac(yol="lead-tip", model="claude-haiku-4-5", mt=80, kotu=0.0004)
                    + "select count(*) filter (where type='ai.kosu'), count(*) filter (where type='ai.ret' and severity='warn'), "
                      "max(payload->>'sebep') filter (where type='ai.ret') from events where type in ('ai.kosu','ai.ret');")
    kontrol("1 ilk koşu izin · aynı yol 2. koşu RET (tavan 1, YV7bVCQO :48) · başka yol izin (yol başına)",
            k == 0 and s == ["t|-|t", "f|gunluk_kosu_tavani|f", "t|-|t", "2|1|gunluk_kosu_tavani"], (s, e))

    k, s, e = islem("select count(*) from recla_ai_kill_switch(false, 'sınama: şikâyet', '__t0100@recla.invalid');\n" + ac()
                    + "select severity, payload->>'kim', payload->>'acik' from events where type='platform.ai_kill_switch';"
                    + "select count(*) from recla_ai_kill_switch(true, 'sınama bitti', '__t0100@recla.invalid');\n" + ac())
    kontrol("2 KIRMIZI kill switch kapalı → RET ai_kill_switch, çevirme events'e critical + kim · açınca izin",
            k == 0 and s == ["1", "f|ai_kill_switch|f", "critical|__t0100@recla.invalid|false", "1", "t|-|t"], (s, e))

    k, s, e = islem("delete from platform_flags where key = 'ai_harcama_enabled';\n" + ac())
    kontrol("3 KIRMIZI bayrak satırı yok → RET (fail-closed)", k == 0 and s == ["f|ai_kill_switch|f"], (s, e))

    k, s, e = islem("update platform_flags set value = '\"bir\"'::jsonb where key = 'ai_gunluk_kosu_tavani';\n" + ac())
    kontrol("4 KIRMIZI koşu tavanı sayı değil → 0 sayılır → RET", k == 0 and s == ["f|gunluk_kosu_tavani|f"], (s, e))

    k, s, e = islem(istek(0.06) + istek(0.04) + ac(yol="a") + ac(owner=B, yol="b", isl=0.50))
    kontrol("5 KIRMIZI işletme günlük $ dolu (0,06+0,04 ≥ 0,10) → RET · başka işletmeye sızmaz",
            k == 0 and s == ["f|isletme_gunluk_tavan|f", "t|-|t"], (s, e))

    k, s, e = islem(istek(0.60, owner=B) + istek(0.40, owner=B) + ac(yol="a"))
    kontrol("6 KIRMIZI platform günlük $ dolu (1,00 ≥ 1,00) → RET (lX9YlG3M :226 api key bütçesi)",
            k == 0 and s == ["f|platform_gunluk_tavan|f"], (s, e))

    k, s, e = islem(istek(5.0, gun="ai_gun_basi() - interval '1 minute'") + ac())
    kontrol("7 dünkü harcama (İstanbul gece yarısından 1 dk önce) bugünü doldurmaz", k == 0 and s == ["t|-|t"], (s, e))

    k, s, e = islem(ac(model="claude-opus-5-5", mt=64000, kotu=1.28) + ac(yol="x", mt=0))
    kontrol("8 KIRMIZI istek başı en kötü 1,28 $ > 0,65 → RET · max_tokens 0 → RET",
            k == 0 and s == ["f|istek_tavani|f", "f|max_tokens_yok|f"], (s, e))

    k, s, e = islem("select (select kosu_id from ai_kosu_ac('%s','chat','anthropic','claude-sonnet-5',8000,0.10,1.00,0.08)) as k \\gset\n" % A
                    + "select ai_istek_kaydet(:k, '%s', 'chat', 'claude-sonnet-5', '{\"input_tokens\":1000,\"output_tokens\":500}', 0.007, 'tamam', 1200) is not null;\n" % A
                    + "select ai_istek_kaydet(:k, '%s', 'chat', 'claude-sonnet-5', '{}', 0.002, 'hata', 300) is not null;\n" % A
                    + "select round(sum((payload->>'cost_usd')::numeric), 5), count(*), max(severity) from events "
                      "where type='ai.istek' and (payload->>'kosu_id')::bigint = :k;\n"
                    + "select isletme_harcanan, platform_harcanan, bugun_kosu from ai_harcama_ozet('%s');" % A)
    kontrol("9 koşu başı maliyet = isteklerin toplamı (lX9YlG3M :395 cost per run) · özet aynı sayıyı verir",
            k == 0 and s == ["t", "t", "0.00900|2|warn", "0.009|0.009|1"], (s, e))

    k, s, e = islem("select ai_istek_kaydet(999999, null, 'chat', 'm', '{}', 0, 'tamam', 1);")
    kontrol("10 KIRMIZI açık koşu olmadan maliyet kaydı → hata", k != 0 and "açık koşu yok" in e, e)

    for no, cagri in ((11, "recla_ai_kill_switch(false, '', 'x')"), (12, "recla_ai_kill_switch(false, 'neden', ' ')")):
        k, s, e = islem("select * from %s;" % cagri)
        kontrol("%d KIRMIZI kill switch SEBEP ve KİM zorunlu: %s" % (no, cagri), k != 0 and "zorunlu" in e, e)

    k, s, e = islem("select count(*) from recla_ai_kosu_tavani(3, 'ilk koşu ölçüldü', '__t0100');\n" + ac() + ac() + ac() + ac())
    kontrol("13 koşu tavanı 3'e yükselince 3 izin, 4. RET", k == 0 and s == ["1", "t|-|t", "t|-|t", "t|-|t", "f|gunluk_kosu_tavani|f"], (s, e))

    for rol in ("anon", "authenticated"):
        for cagri in (ac().replace("select izin, coalesce(sebep,'-'), kosu_id is not null from ", "select * from "),
                      "select * from recla_ai_kill_switch(false, 'x', 'y');", "select * from ai_harcama_ozet(null);",
                      "select ai_istek_kaydet(1, null, 'a', 'b', '{}', 0, 'c', 1);", "select * from recla_ai_kosu_tavani(9, 'x', 'y');"):
            k, s, e = islem("set local role %s;\n%s" % (rol, cagri))
            kontrol("14 KIRMIZI %s çalıştıramaz: %s" % (rol, cagri[:40]), k != 0 and "permission denied" in e, e)

    # n8n Cron Follow-up düğümlerinin KENDİ sorguları ($1 → bağlı değer)
    kapi = n8n_sorgu("Kapı: AI koşu aç (0100)").replace("$1::uuid", "'%s'::uuid" % B)
    k, s, e = islem(kapi.rstrip(";") + ";\n" + kapi.rstrip(";") + ";\n"
                    + "select payload->>'isletme_tavan_usd', payload->>'platform_tavan_usd' from events where type='ai.ret';")
    kontrol("15 n8n Kapı sorgusu: ilk lead izin, ikinci RET (business tavanı 0.50 · platform 1.00 kayıtta)",
            k == 0 and len(s) == 3 and s[0].startswith("t||") and s[1].startswith("f|gunluk_kosu_tavani||") and s[2] == "0.50|1.00", (s, e))
    kayit = (n8n_sorgu("Koşu kaydı (ai_istek_kaydet)").replace("$1::bigint", ":k").replace("$2::uuid", "'%s'::uuid" % B)
             .replace("$3::jsonb", "'{\"output_tokens\":300}'::jsonb").replace("$4::numeric", "0.0045").replace("$5::text", "'tamam'"))
    k, s, e = islem("select (select kosu_id from (%s) q) as k \\gset\n" % kapi.rstrip(";").split("-- $1 owner_id\n")[-1]
                    + kayit + "\nselect payload->>'yol', payload->>'model', payload->>'cost_usd' from events where type='ai.istek';")
    kontrol("16 n8n Koşu kaydı sorgusu → ai.istek (yol · model · $)",
            k == 0 and s[-1] == "n8n-cron-followup|claude-sonnet-4-6|0.0045", (s, e))

    # ── eşzamanlılık: tavan 1, iki oturum aynı anda → yalnız biri izin ───────────────────────────────
    def eszamanli(kilitli):
        psql(FIXTURE if kilitli else "")
        if not kilitli:  # KIRMIZI ÖRNEK: işlem kilidi sökülmüş kopya
            govde = open(GOC, encoding="utf-8").read()
            bas = govde.index("create or replace function ai_kosu_ac(")
            son = govde.index("end $$;", bas) + len("end $$;")
            fn = govde[bas:son].replace("perform pg_advisory_xact_lock(hashtext('recla:ai-kosu'));", "")
            r = psql(fn)
            assert r.returncode == 0, r.stderr
        yol = "es-%s" % ("kilitli" if kilitli else "kilitsiz")
        sql = ("begin;\nselect izin from ai_kosu_ac('%s', '%s', 'anthropic', 'claude-sonnet-5', 8000, 0.10, 1.00, 0.08);\n"
               "select pg_sleep(1.5);\ncommit;\n") % (A, yol)
        p1 = subprocess.Popen(["psql", *HOST, "-d", DB, "-Atq", "-f", "-"], stdin=subprocess.PIPE, stdout=subprocess.PIPE, text=True)
        p1.stdin.write(sql); p1.stdin.close()
        time.sleep(0.4)
        p2 = subprocess.Popen(["psql", *HOST, "-d", DB, "-Atq", "-f", "-"], stdin=subprocess.PIPE, stdout=subprocess.PIPE, text=True)
        p2.stdin.write(sql); p2.stdin.close()
        o1, o2 = p1.stdout.read().split(), p2.stdout.read().split()
        p1.wait(); p2.wait()
        return sorted([o1[0] if o1 else "?", o2[0] if o2 else "?"])

    kontrol("17 eşzamanlı iki koşu, tavan 1 → yalnız biri izin (işlem kilidi)", eszamanli(True) == ["f", "t"])
    kirmizi = eszamanli(False)
    kontrol("18 KIRMIZI ÖRNEK: kilit sökülünce ikisi de izin alır (17 boş değil)", kirmizi == ["t", "t"], kirmizi)

    psql("drop database if exists %s;" % DB, db="postgres")
    gecti = sum(SONUC)
    print("════ 0100 ai harcama kapısı: %d/%d %s" % (gecti, len(SONUC), "yeşil" if gecti == len(SONUC) else "KIRMIZI"))
    return 0 if gecti == len(SONUC) else 1


if __name__ == "__main__":
    sys.exit(main())
