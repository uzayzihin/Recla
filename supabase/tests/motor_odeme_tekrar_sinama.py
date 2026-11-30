#!/usr/bin/env python3
"""0119 · Ek motor ödeme defteri · tekrar bildirimi sınaması (supabase/tests/calistir.sh çağırır).

Yalıtılmış veritabanı (<DB>_motor_odeme): shim → Supabase varsayılan yetkileri (göçün revoke'ları ancak böyle sınanır)
→ 0111 taklitleri (bucket sınır sütunları, Vault) → TÜM göçler (sort -V) → motor_odeme_tekrar_sinama.sql (tek işlem, ROLLBACK) → eşzamanlılık sınaması (iki bağlantı,
aynı işlem kimliği: ikincisi «zaten», defterde tek satır). Çıkış 0 = 32/32 + 1/1 yeşil.
Kalıp: teshis_kill_switch_sinama.py. Kullanım: motor_odeme_tekrar_sinama.py [DB]
"""
import os, re, shlex, subprocess, sys, time

REPO = os.environ.get("RECLA_REPO") or os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
HOST = shlex.split(os.environ.get("PGHOST_ARG", "-h /var/run/postgresql -U postgres"))
DB = (sys.argv[1] if len(sys.argv) > 1 else os.environ.get("RECLA_TEST_DB", "recla_test")) + "_motor_odeme"
SUPABASE_VARSAYILAN = """
alter default privileges in schema public grant all on tables    to anon, authenticated, service_role;
alter default privileges in schema public grant all on functions to anon, authenticated, service_role;
alter default privileges in schema public grant all on sequences to anon, authenticated, service_role;
"""
# 0111'in istediği, shim'de olmayan Supabase parçaları (yalnız bu yalıtılmış DB'de; kalıp: tools/paylasim/isci/sina-0111/taklit.sql).
# Ana yığın (calistir.sh) bu parçalar olmadan 0111'de duruyor: ayrı onarım işi.
TAKLIT_0111 = """
alter table storage.buckets add column if not exists file_size_limit bigint, add column if not exists allowed_mime_types text[];
create schema if not exists vault;
create table if not exists vault.secrets (id uuid primary key default gen_random_uuid(), name text unique, secret text not null,
  description text not null default '', updated_at timestamptz default now());
create or replace view vault.decrypted_secrets as select id, name, description, secret as decrypted_secret from vault.secrets;
create or replace function vault.create_secret(new_secret text, new_name text default null, new_description text default '', new_key_id uuid default null)
  returns uuid language sql as $$ insert into vault.secrets (secret, name, description) values (new_secret, new_name, coalesce(new_description, '')) returning id $$;
create or replace function vault.update_secret(secret_id uuid, new_secret text default null, new_name text default null, new_description text default null, new_key_id uuid default null)
  returns void language sql as $$ update vault.secrets set secret = coalesce(new_secret, secret), name = coalesce(new_name, name),
  description = coalesce(new_description, description), updated_at = now() where id = secret_id $$;
revoke all on schema vault from public;
"""
OWNER = "00000000-0000-4000-8000-0000000119e1"
CAGRI = ("set role service_role; select 'SONUC=' || isletme_motoru_satin_alindi('%s', 'icerik', now() + interval '30 days', "
         "'app_store', 'ESZ-2000000999');" % OWNER)


def psql(args, girdi=None, db=DB):
    return subprocess.run(["psql", *HOST, "-d", db, "-v", "ON_ERROR_STOP=1", "-q", *args],
                          input=girdi, capture_output=True, text=True)


def eszamanli():
    """Birinci bağlantı yazıp 3 sn açık bekler; ikincisi aynı kimlikle o arada gelir: eşsiz dizinde bekler, sonra «zaten»."""
    r = psql(["-c", "insert into owners (id, business_name) values ('%s', '__t0119_esz');" % OWNER])
    if r.returncode:
        return False, "sahip eklenemedi: " + r.stderr.strip()[:200]
    bir = subprocess.Popen(["psql", *HOST, "-d", DB, "-v", "ON_ERROR_STOP=1", "-qtA"], stdin=subprocess.PIPE,
                           stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True)
    bir.stdin.write("begin;\n%s\nselect pg_sleep(3);\ncommit;\n" % CAGRI)
    bir.stdin.close()
    time.sleep(1)
    bas = time.time()
    iki = subprocess.run(["psql", *HOST, "-d", DB, "-v", "ON_ERROR_STOP=1", "-qtA", "-c", CAGRI],
                         capture_output=True, text=True)
    sure = time.time() - bas
    c1 = bir.stdout.read(); bir.wait()
    s1 = re.findall(r"SONUC=(\w+)", c1); s2 = re.findall(r"SONUC=(\w+)", iki.stdout)
    say = psql(["-tAc", "select count(*) from isletme_motoru_odemeleri where islem_kimligi = 'ESZ-2000000999';"]).stdout.strip()
    ok = s1 == ["acik"] and s2 == ["zaten"] and say == "1" and sure > 1.0
    return ok, "birinci %s · ikinci %s · defter %s satır · ikinci %.1f sn bekledi %s" % (s1, s2, say, sure, iki.stderr.strip()[:200])


def main():
    psql(["-c", "drop database if exists %s;" % DB], db="postgres")
    if psql(["-c", "create database %s;" % DB], db="postgres").returncode:
        sys.exit("❌ %s kurulamadı" % DB)
    goc = sorted((f for f in os.listdir(os.path.join(REPO, "supabase", "migrations")) if f.endswith(".sql")),
                 key=lambda f: [int(p) if p.isdigit() else p for p in re.split(r"(\d+)", f)])
    adimlar = [("shim", ["-f", os.path.join(REPO, "supabase/tests/00_supabase_shim.sql")], None),
               ("varsayılan yetkiler", [], SUPABASE_VARSAYILAN), ("0111 taklitleri", [], TAKLIT_0111)]
    for f in goc:
        adimlar.append((f, ["-f", os.path.join(REPO, "supabase/migrations", f)], None))
    for ad, args, girdi in adimlar:
        r = psql(args, girdi)
        if r.returncode:
            hata = [x for x in r.stderr.splitlines() if "ERROR" in x] or [r.stderr.strip()]
            print("  ❌ %s: %s" % (ad, hata[0].strip()[:400]))
            return 1
    r = psql(["-f", os.path.join(REPO, "supabase/tests/motor_odeme_tekrar_sinama.sql")])
    for satir in (r.stdout + r.stderr).splitlines():
        if re.search(r"(✅|❌)", satir) and "0119 ✅ motor ödeme defteri (" not in satir:
            print(re.sub(r"^psql:[^:]+:\d+: NOTICE:\s+", "  ", satir.rstrip()))
    if r.returncode:
        for satir in r.stderr.splitlines():
            if "ERROR" in satir:
                print("  ❌ sınama durdu: " + satir.strip()[:300])
    sql_ok = r.returncode == 0 and "0119 ✅ motor ödeme tekrarı sınaması" in r.stderr
    esz_ok, detay = eszamanli()
    print("  %s 33 · eşzamanlı iki aynı bildirim: biri açar, öteki bekleyip «zaten» döner (%s)" % ("✅" if esz_ok else "❌", detay))
    psql(["-c", "drop database if exists %s;" % DB], db="postgres")
    return 0 if sql_ok and esz_ok else 1


if __name__ == "__main__":
    sys.exit(main())
