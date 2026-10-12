#!/usr/bin/env python3
"""0106 · recla-geo erişim durumu sınaması + ters göç (supabase/tests/calistir.sh deseni).

Yalıtılmış DB (<DB>_geoerisim): shim → Supabase varsayılan yetkileri → göçler 0105'e kadar → pg_dump A → 0106 → geo_erisim_sinama.sql
(18) + geo_kopru_sinama.sql (0105, 39) → tohum erişim kaydı → GERİ → pg_dump B = A · veri geri_0106'da → 0106 tekrar → iki sınama yine.
Kullanım: PGHOST_ARG="…" PG_DUMP=… geo_erisim_sinama.py [DB]
"""
import difflib, os, re, shlex, subprocess, sys

REPO = os.environ.get("RECLA_REPO") or os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
HOST = shlex.split(os.environ.get("PGHOST_ARG", "-h /var/run/postgresql -U postgres"))
PG_DUMP = os.environ.get("PG_DUMP", "pg_dump")
DB = (sys.argv[1] if len(sys.argv) > 1 else os.environ.get("RECLA_TEST_DB", "recla_test")) + "_geoerisim"
GOC = os.path.join(REPO, "supabase", "migrations")
GERI = os.path.join(REPO, "supabase", "rollback", "0106_geo_erisim_geri.sql")
VARSAYILAN = """
alter default privileges in schema public grant all on tables    to anon, authenticated, service_role;
alter default privileges in schema public grant all on functions to anon, authenticated, service_role;
alter default privileges in schema public grant all on sequences to anon, authenticated, service_role;
"""
TOHUM = """
insert into auth.users (id, email) values ('00000000-0000-4000-8000-0000000106f1', '__t0106geri@recla.invalid');
insert into owners (auth_user_id, business_name) values ('00000000-0000-4000-8000-0000000106f1', 'T0106 geri');
select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-0000000106f1', false);
select geo_erisim_bildir(geo_profil_kaydet('erisim-geri.test', '{"ad":"g","alan_adi":"erisim-geri.test"}'::jsonb), 'depo', 'kaldirildi');
"""
SON = []


def sina(ad, k, ay=""):
    SON.append(bool(k))
    print("  %s %s%s" % ("✅" if k else "❌", ad, (" · " + str(ay)[:400]) if not k and ay != "" else ""))


def psql(args, girdi=None, db=DB):
    return subprocess.run(["psql", *HOST, "-d", db, "-v", "ON_ERROR_STOP=1", "-q", "-tA", *args], input=girdi, capture_output=True, text=True)


def uygula(y, tek=True):
    r = psql((["--single-transaction"] if tek else []) + ["-f", y])
    if r.returncode:
        raise SystemExit("❌ %s: %s" % (os.path.basename(y), (r.stderr.strip().splitlines() or ["?"])[-1][:300]))


def dok():
    r = subprocess.run([PG_DUMP, *HOST, "-d", DB, "--schema-only", "-n", "public", "--no-owner", "--no-privileges"], capture_output=True, text=True)
    if r.returncode:
        raise SystemExit("❌ pg_dump: " + r.stderr[-300:])
    return [x for x in r.stdout.splitlines() if not x.startswith(("-- Dumped", "\\restrict", "\\unrestrict"))]


def sinama(dosya, desen):
    r = psql(["-f", os.path.join(REPO, "supabase", "tests", dosya)])
    m = re.search(desen, r.stderr)
    kir = [x for x in r.stderr.splitlines() if "❌" in x][:3]
    return (bool(m) and "✅" in m.group(0)), (m.group(0) if m else r.stderr.strip()[-200:]), kir


def main():
    psql(["-c", "drop database if exists %s;" % DB], db="postgres")
    psql(["-c", "create database %s;" % DB], db="postgres")
    uygula(os.path.join(REPO, "supabase/tests/00_supabase_shim.sql"), False)
    psql(["-c", VARSAYILAN])
    goc = sorted((f for f in os.listdir(GOC) if f.endswith(".sql")), key=lambda f: [int(p) if p.isdigit() else p for p in re.split(r"(\d+)", f)])
    for f in goc:
        if int(f[:4]) < 106:            # 0106 sonrası göçler bu sınamanın kapsamı dışı (kendi sınamalarında)
            uygula(os.path.join(GOC, f), False)
    a = dok()
    for tur in (1, 2):
        uygula(os.path.join(GOC, "0106_geo_erisim.sql"))
        ok, n, kir = sinama("geo_erisim_sinama.sql", r"0106 (✅|❌) geo erişim sınaması \d+/\d+")
        sina("%d. ileri koşu: %s" % (tur, n), ok, kir)
        ok, n, kir = sinama("geo_kopru_sinama.sql", r"0105 (✅|❌) geo köprü sınaması \d+/\d+")
        sina("%d. ileri koşu: 0105 köprü sınaması 0106 üstünde %s" % (tur, n), ok, kir)
        if tur == 1:
            r = psql([], TOHUM)
            sina("tohum erişim kaydı yazıldı", r.returncode == 0, r.stderr[-200:])
            uygula(GERI)
            b = dok()
            f = list(difflib.unified_diff(a, b, "0105", "geri", lineterm="", n=0))
            sina("geri sonrası public şema 0105 ile eş (pg_dump fark 0)", not f, "\n".join(f[:20]))
            say = psql(["-c", "select count(*) from geri_0106.erisimler where erisimler->'depo'->>'durum' = 'kaldirildi';"]).stdout.strip()
            sina("erişim kaydı silinmedi: geri_0106.erisimler 1 satır", say == "1", say)
    uygula(GERI)
    sina("ikinci geri (geri_0106 dolu) hata vermez + public yine 0105", dok() == a)
    psql(["-c", "drop database if exists %s;" % DB], db="postgres")
    print("== 0106 sınaması %d/%d" % (sum(SON), len(SON)))
    return 0 if all(SON) else 1


if __name__ == "__main__":
    sys.exit(main())
