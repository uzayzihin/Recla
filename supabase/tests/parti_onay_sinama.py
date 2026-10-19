#!/usr/bin/env python3
"""0108 · Parti onayı sınaması (approvals parti satırı + gönderim öncesi metin kapısı) (supabase/tests/calistir.sh çağırır).

Yalıtılmış veritabanı (<DB>_parti): shim → Supabase varsayılan yetkileri → TÜM göçler (sort -V) →
parti_onay_sinama.sql (tek işlem, ROLLBACK). Çıkış 0 = 25/25 yeşil. Kalıp: onay_sistemi_sinama.py.
Kullanım: parti_onay_sinama.py [DB]
"""
import os, re, shlex, subprocess, sys

REPO = os.environ.get("RECLA_REPO") or os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
HOST = shlex.split(os.environ.get("PGHOST_ARG", "-h /var/run/postgresql -U postgres"))
DB = (sys.argv[1] if len(sys.argv) > 1 else os.environ.get("RECLA_TEST_DB", "recla_test")) + "_parti"
SUPABASE_VARSAYILAN = """
alter default privileges in schema public grant all on tables    to anon, authenticated, service_role;
alter default privileges in schema public grant all on functions to anon, authenticated, service_role;
alter default privileges in schema public grant all on sequences to anon, authenticated, service_role;
"""


def psql(args, girdi=None, db=DB):
    return subprocess.run(["psql", *HOST, "-d", db, "-v", "ON_ERROR_STOP=1", "-q", *args],
                          input=girdi, capture_output=True, text=True)


def main():
    psql(["-c", "drop database if exists %s;" % DB], db="postgres")
    if psql(["-c", "create database %s;" % DB], db="postgres").returncode:
        sys.exit("❌ %s kurulamadı" % DB)
    goc = sorted((f for f in os.listdir(os.path.join(REPO, "supabase", "migrations")) if f.endswith(".sql")),
                 key=lambda f: [int(p) if p.isdigit() else p for p in re.split(r"(\d+)", f)])
    adimlar = [("shim", ["-f", os.path.join(REPO, "supabase/tests/00_supabase_shim.sql")], None),
               ("varsayılan yetkiler", [], SUPABASE_VARSAYILAN)]
    adimlar += [(f, ["-f", os.path.join(REPO, "supabase/migrations", f)], None) for f in goc]
    for ad, args, girdi in adimlar:
        r = psql(args, girdi)
        if r.returncode:
            print("  ❌ %s: %s" % (ad, r.stderr.strip()[:400]))
            return 1
    r = psql(["-f", os.path.join(REPO, "supabase/tests/parti_onay_sinama.sql")])
    for satir in (r.stdout + r.stderr).splitlines():
        if re.search(r"(✅|❌)", satir):
            print(re.sub(r"^psql:[^:]+:\d+: NOTICE:\s+", "  ", satir.rstrip()))
    if r.returncode:
        for satir in r.stderr.splitlines():
            if "ERROR" in satir:
                print("  " + satir[:300])
    psql(["-c", "drop database if exists %s;" % DB], db="postgres")
    return 0 if r.returncode == 0 and "0108 ✅ parti onayı sınaması" in r.stderr else 1


if __name__ == "__main__":
    sys.exit(main())
