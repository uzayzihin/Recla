#!/usr/bin/env python3
"""0105 · ters göç sınaması: 0104 → 0105 → geri → 0105 tekrar (yalıtılmış DB <DB>_geogeri, Supabase varsayılan yetkileri).

Ölçüler: (1) her iki ileri koşuda geo_kopru_sinama.sql 0105 ✅ · (2) geri sonrası `pg_dump --schema-only -n public` 0104 ile
fark 0 · (3) geo verisi silinmedi, geri_0105 şemasında (profil · sonuç · engine_runs geo satırı) · (4) ikinci 0105 şeması
birincisiyle fark 0 · (5) geri sonrası 0104 hâlinde engine_runs eski CHECK'leri 'geo' satırını RET eder.
Kullanım: PGHOST_ARG="-h 127.0.0.1 -p 5517 -U postgres" geo_kopru_geri_sinama.py [DB]  (PG_DUMP ortamdan, yoksa PATH)
"""
import difflib, os, re, shlex, subprocess, sys

REPO = os.environ.get("RECLA_REPO") or os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
HOST = shlex.split(os.environ.get("PGHOST_ARG", "-h /var/run/postgresql -U postgres"))
PG_DUMP = os.environ.get("PG_DUMP", "pg_dump")
DB = (sys.argv[1] if len(sys.argv) > 1 else os.environ.get("RECLA_TEST_DB", "recla_test")) + "_geogeri"
SUPABASE_VARSAYILAN = """
alter default privileges in schema public grant all on tables    to anon, authenticated, service_role;
alter default privileges in schema public grant all on functions to anon, authenticated, service_role;
alter default privileges in schema public grant all on sequences to anon, authenticated, service_role;
"""
GOC = os.path.join(REPO, "supabase", "migrations")
GERI = os.path.join(REPO, "supabase", "rollback", "0105_geo_kopru_geri.sql")
TOHUM = """
insert into auth.users (id, email) values ('00000000-0000-4000-8000-0000000105f1', '__t0105geri@recla.invalid');
insert into owners (auth_user_id, business_name) values ('00000000-0000-4000-8000-0000000105f1', 'T0105 geri');
select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-0000000105f1', false);
select geo_is_iste(geo_profil_kaydet('geri-ornek.test', '{"ad":"g","alan_adi":"geri-ornek.test"}'::jsonb), '0-5');
set role service_role;
select geo_sonuc_yaz(run_id, 0, 'profil', 'BITTI', '{"sayfa":1}'::jsonb) from geo_is_al('geri-sinama', 1);
"""
SONUC = []


def sina(ad, kosul, ayrinti=""):
    SONUC.append(bool(kosul))
    print("  %s %s%s" % ("✅" if kosul else "❌", ad, (" · " + str(ayrinti)[:400]) if not kosul and ayrinti != "" else ""))


def psql(args, girdi=None, db=DB):
    return subprocess.run(["psql", *HOST, "-d", db, "-v", "ON_ERROR_STOP=1", "-q", "-tA", *args],
                          input=girdi, capture_output=True, text=True)


def uygula(yol, tek_islem=True):
    r = psql((["--single-transaction"] if tek_islem else []) + ["-f", yol])
    if r.returncode:
        raise SystemExit("❌ %s: %s" % (os.path.basename(yol), (r.stderr.strip().splitlines() or ["?"])[-1][:300]))
    return r


def dok():
    r = subprocess.run([PG_DUMP, *HOST, "-d", DB, "--schema-only", "-n", "public", "--no-owner", "--no-privileges"],
                       capture_output=True, text=True)
    if r.returncode:
        raise SystemExit("❌ pg_dump: " + r.stderr.strip()[-300:])
    return [x for x in r.stdout.splitlines() if not x.startswith("-- Dumped") and not x.startswith("\\restrict") and not x.startswith("\\unrestrict")]


def kirmizi_sinama():
    r = psql(["-f", os.path.join(REPO, "supabase", "tests", "geo_kopru_sinama.sql")])
    m = re.search(r"0105 (✅|❌) geo köprü sınaması (\d+)/(\d+)", r.stderr)
    return (m.group(1) == "✅", "%s/%s" % (m.group(2), m.group(3))) if m else (False, r.stderr.strip()[-200:])


def main():
    psql(["-c", "drop database if exists %s;" % DB], db="postgres")
    if psql(["-c", "create database %s;" % DB], db="postgres").returncode:
        sys.exit("❌ %s kurulamadı" % DB)
    uygula(os.path.join(REPO, "supabase/tests/00_supabase_shim.sql"), False)
    psql(["-c", SUPABASE_VARSAYILAN])
    goc = sorted((f for f in os.listdir(GOC) if f.endswith(".sql")),
                 key=lambda f: [int(p) if p.isdigit() else p for p in re.split(r"(\d+)", f)])
    for f in goc:
        if int(f[:4]) >= 105:          # 0105 ve sonrası (0106 0105'e dayanır; 0104 şemasına uygulanamaz — denetçi #165 K1)
            continue
        uygula(os.path.join(GOC, f), False)
    a = dok()
    print("▸ 0104 şeması: %d satır" % len(a))

    uygula(os.path.join(GOC, "0105_geo_kopru.sql"))
    ok, n = kirmizi_sinama()
    sina("1. ileri koşu: geo_kopru_sinama %s" % n, ok, n)
    d1 = dok()
    t = psql([], TOHUM)
    sina("tohum veri yazıldı (profil + iş + sonuç)", t.returncode == 0, t.stderr.strip()[-200:])

    uygula(GERI)
    b = dok()
    fark = list(difflib.unified_diff(a, b, "0104", "geri", lineterm="", n=0))
    sina("geri sonrası public şema 0104 ile eş (pg_dump fark 0)", not fark, "\n".join(fark[:30]))
    say = psql(["-c", "select (select count(*) from geri_0105.geo_profiller) || '/' || (select count(*) from geri_0105.geo_sonuclar)"
                      " || '/' || (select count(*) from geri_0105.engine_runs_geo) || '/' || (select count(*) from engine_runs where engine = 'geo');"]).stdout.strip()
    sina("geo verisi silinmedi: geri_0105 profil/sonuç/iş = 1/1/1, public engine_runs geo = 0", say == "1/1/1/0", say)
    r = psql(["-c", "insert into engine_runs (owner_id, engine, step, status, actor) select id, 'geo', 'x', 'open', 'engine' from owners limit 1;"])
    sina("geri sonrası eski CHECK 'geo' satırını RET eder", r.returncode != 0 and "engine_runs_engine_check" in r.stderr, r.stderr.strip()[-160:])
    r = psql(["-c", "select count(*) from pg_proc where proname like 'geo\\_%';"])
    sina("geri sonrası geo_* fonksiyon 0", r.stdout.strip() == "0", r.stdout.strip())

    uygula(os.path.join(GOC, "0105_geo_kopru.sql"))
    ok, n = kirmizi_sinama()
    sina("2. ileri koşu (geri sonrası): geo_kopru_sinama %s" % n, ok, n)
    c = dok()
    fark = list(difflib.unified_diff(d1, c, "0105-ilk", "0105-tekrar", lineterm="", n=0))
    sina("ikinci 0105 şeması birinciyle eş (pg_dump fark 0)", not fark, "\n".join(fark[:30]))

    uygula(GERI)
    sina("ikinci geri (geri_0105 dolu iken) hata vermez + public yine 0104", dok() == a)
    psql(["-c", "drop database if exists %s;" % DB], db="postgres")
    print("== 0105 GERİ sınaması %d/%d" % (sum(SONUC), len(SONUC)))
    return 0 if all(SONUC) else 1


if __name__ == "__main__":
    sys.exit(main())
