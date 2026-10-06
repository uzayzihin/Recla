#!/usr/bin/env python3
"""0099 · Kullanım öncesi rıza sınaması (G19: üç ayrı rıza · metin sürümü · zaman · geri alma · ekleme kaydı) (supabase/tests/calistir.sh çağırır).

Yalıtılmış veritabanı (<DB>_onay): shim → Supabase varsayılan yetkileri (canlıda anon/authenticated
public şemadaki her yeni tablo ve fonksiyon için "grant all" alır; göçün revoke'ları ancak böyle sınanır)
→ TÜM göçler (sort -V; 0099'dan hemen önce bir 'eski' işletme + çalışan: göç onlara varsayılan rıza yazmamalı)
→ kullanim_riza_sinama.sql (tek işlem, ROLLBACK). Çıkış 0 = 52/52 yeşil.
Kalıp: isletme_uyelik_sinama.py. Kullanım: kullanim_riza_sinama.py [DB]
"""
import os, re, shlex, subprocess, sys

REPO = os.environ.get("RECLA_REPO") or os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
HOST = shlex.split(os.environ.get("PGHOST_ARG", "-h /var/run/postgresql -U postgres"))
DB = (sys.argv[1] if len(sys.argv) > 1 else os.environ.get("RECLA_TEST_DB", "recla_test")) + "_riza"
SUPABASE_VARSAYILAN = """
alter default privileges in schema public grant all on tables    to anon, authenticated, service_role;
alter default privileges in schema public grant all on functions to anon, authenticated, service_role;
alter default privileges in schema public grant all on sequences to anon, authenticated, service_role;
"""


ESKI_ISLETMELER = """
insert into auth.users (id, email) values
  ('00000000-0000-4000-8000-000000009911', '__t0099_eski@recla.invalid'),
  ('00000000-0000-4000-8000-000000009912', '__t0099_eski_c@recla.invalid');
insert into owners (id, auth_user_id, business_name) values
  ('00000000-0000-4000-8000-000000009910', '00000000-0000-4000-8000-000000009911', '__TEST__ 0099 eski');
insert into isletme_uyeleri (owner_id, kullanici_id, rol, durum, eposta) values
  ('00000000-0000-4000-8000-000000009910', '00000000-0000-4000-8000-000000009912', 'calisan', 'aktif', '__t0099_eski_c@recla.invalid');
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
    for f in goc:
        if f.startswith("0099_"):
            # Göçten ÖNCE var olan işletme + çalışan: 0099 yapı denetimi onlara rıza satırı yazılmadığını ölçer
            adimlar.append(("göç öncesi işletmeler", [], ESKI_ISLETMELER))
        adimlar.append((f, ["-f", os.path.join(REPO, "supabase/migrations", f)], None))
    for ad, args, girdi in adimlar:
        r = psql(args, girdi)
        if r.returncode:
            hata = [x for x in r.stderr.splitlines() if "ERROR" in x] or [r.stderr.strip()]
            print("  ❌ %s: %s" % (ad, hata[0].strip()[:400]))
            return 1
    r = psql(["-f", os.path.join(REPO, "supabase/tests/kullanim_riza_sinama.sql")])
    for satir in (r.stdout + r.stderr).splitlines():
        if re.search(r"(✅|❌)", satir):
            print(re.sub(r"^psql:[^:]+:\d+: NOTICE:\s+", "  ", satir.rstrip()))
    if r.returncode:
        for satir in r.stderr.splitlines():
            if "ERROR" in satir:
                print("  ❌ sınama durdu: " + satir.strip()[:300])
    psql(["-c", "drop database if exists %s;" % DB], db="postgres")
    return 0 if r.returncode == 0 and "0099 ✅ kullanım rızası sınaması" in r.stderr else 1


if __name__ == "__main__":
    sys.exit(main())
