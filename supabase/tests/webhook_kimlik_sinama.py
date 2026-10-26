#!/usr/bin/env python3
"""
Recla — KİMLİKSİZ WEBHOOK ONARIMI 2 SINAMASI (0110, gerçek satırlarla, 26 Eki 2026)
====================================================================================
  enrich-lead.json   "Hunter kotası al (istek sınırı)" → enrich_hunter_kota_al()
  mail-inbound.json  "İmza sırrı: Vault (beklenen imza)" → resend_inbound_imza_beklenen()

Akıştaki SQL DOSYADAN okunur, PREPARE edilir, n8n'in $1..$n'i gibi EXECUTE edilir. Tek transaction → ROLLBACK;
veritabanında iz kalmaz. Svix imzası Python hmac ile karşılaştırılır (resend.com/docs/dashboard/webhooks/
verify-webhooks-requests). Vault yerel kurulumda yok → işlem içinde asgari taklit (vault.decrypted_secrets).

  PGHOST_ARG="-h 127.0.0.1 -p 5499 -U postgres" python3 webhook_kimlik_sinama.py recla_test
Çıkış kodu 0 = hepsi yeşil.
"""
import base64, hashlib, hmac, json, os, shlex, subprocess, sys

DB = sys.argv[1] if len(sys.argv) > 1 else "recla_test"
REPO = os.environ.get("RECLA_REPO", os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..")))
HOST = shlex.split(os.environ.get("PGHOST_ARG", "-h /var/run/postgresql -U postgres"))


def sorgu(dosya, dugum):
    wf = json.load(open(os.path.join(REPO, "n8n-workflows", dosya), encoding="utf-8"))
    q = next(x for x in wf["nodes"] if x["name"] == dugum)["parameters"]["query"].strip().rstrip(";")
    assert "{{" not in q, f"{dosya}: {dugum} sorgusunda {{{{ }}}}"
    return q


def lit(v):
    return "'" + str(v).replace("'", "''") + "'"


KOTA = sorgu("enrich-lead.json", "Hunter kotası al (istek sınırı)")
VAULT = sorgu("mail-inbound.json", "İmza sırrı: Vault (beklenen imza)")

SIR_IN = "whsec_" + base64.b64encode(hashlib.sha256(b"sahte-inbound").digest()[:24]).decode()
SIR_BOUNCE = "whsec_" + base64.b64encode(hashlib.sha256(b"sahte-bounce").digest()[:24]).decode()
GOVDE = json.dumps({"type": "email.received", "data": {"subject": "Beni listenizden çıkarın – \"tırnak\""}}, ensure_ascii=False).encode()
MID, TS = "msg_in_1", "1790000000"


def svix(sir, mid, ts, govde):
    k = base64.b64decode(sir.removeprefix("whsec_"))
    return base64.b64encode(hmac.new(k, f"{mid}.{ts}.".encode() + govde, hashlib.sha256).digest()).decode()


B64 = base64.b64encode(GOVDE).decode()
S = [r"\set ON_ERROR_STOP on", "begin;",
     # psql \\gset NULL değeri değişkene yazmaz → akış sorgusu birebir alt sorgu, dış katman yalnız NULL'u görünür kılar
     f"prepare kota(uuid, uuid, text) as select coalesce(k.izin::text, 'NULL') as izin, coalesce(k.neden, '-') as neden,"
     f" k.lead_24s, k.owner_gun, k.tavan, k.hunter_domain from ({KOTA}) k;",
     f"prepare vault(text, text, text) as select coalesce(v.beklenen, 'NULL') as beklenen from ({VAULT}) v;",
     "create temp table _ctx as with o as (insert into owners (business_name, plan, meta) values ('__WK__ A', 'pro', '{}'::jsonb) returning id),"
     " o2 as (insert into owners (business_name, plan, meta) values ('__WK__ B', 'pro', '{\"hunter_gunluk_tavan\": \"2\"}'::jsonb) returning id),"
     " l as (insert into leads (owner_id, business_name, status) select id, '__WK__ l' || g, 'discovered' from o2, generate_series(1,3) g returning id)"
     " select (select id from o) as a, (select id from o2) as b, (select array_agg(id order by id) from l) as ler;",
     r"select a, b, ler[1] as l1, ler[2] as l2, ler[3] as l3 from _ctx \gset",
     "create temp table _s (ad text, deger text);",
     ]
# EXECUTE bir alt sorguda kullanılamaz → her çağrının çıktısı \gset ile alınır
def kota(ad, owner, lead, alan="firma.com.tr"):
    S.append(f"execute kota(:'{owner}', :'{lead}', {lit(alan)}) \\gset {ad}_")
    S.append(f"insert into _s values ('{ad}', :'{ad}_izin' || '/' || :'{ad}_neden' || '/' || :'{ad}_lead_24s' || '/' || :'{ad}_owner_gun' || '/' || :'{ad}_tavan' || '/' || :'{ad}_hunter_domain');")
    S.append(f"insert into _s select '{ad}#ev', count(*)::text from events where type='enrich.hunter_sorgu';")


kota("t1", "a", "l1")           # A owner (varsayılan 20): lead l1 ilk sorgu → izin
kota("t2", "a", "l1")           # aynı lead 24 saat içinde → lead_gunluk_sinir, yazmaz
kota("t3", "b", "l1")           # B owner (tavan 2): l1 başka owner'ın lead'i ama sayaç owner+lead → izin (1/2)
kota("t4", "b", "l2")           # 2/2 → izin
kota("t5", "b", "l3")           # 3. → owner_gunluk_sinir, yazmaz
S.append("update owners set meta = '{\"hunter_gunluk_tavan\": \"0\"}'::jsonb where id = :'a';")
kota("t6", "a", "l2")           # tavan 0 → 1'e kıstırılır; A'nın bugünkü 1 sorgusu var → owner_gunluk_sinir
S.append("update owners set meta = '{\"hunter_gunluk_tavan\": \"abc\"}'::jsonb where id = :'a';")
kota("t7", "a", "l2")           # bozuk tavan → 20 → izin
# events append-only tetikleyicisi (0048) yalnız bu işlemde susturulur; ROLLBACK geri alır
S.append("set local session_replication_role = replica;")
S.append("update events set created_at = now() - interval '25 hours' where type='enrich.hunter_sorgu' and ref_id = :'l1' and owner_id = :'a';")
S.append("set local session_replication_role = origin;")
kota("t8", "a", "l1")           # 25 saat önceki sorgu lead sınırını düşürür (owner günü ayrı sayılır)
S.append(r"select gen_random_uuid() as yok \gset")
kota("t9", "yok", "l1")         # olmayan owner → owner_yok, yazmaz
# ── Vault ──
S.append(f"execute vault({lit(MID)}, {lit(TS)}, {lit(B64)}) \\gset v0_")
S.append("insert into _s values ('v0', :'v0_beklenen');")
S.append("create schema if not exists vault; create table vault.decrypted_secrets (name text, decrypted_secret text, created_at timestamptz default now());")
S.append(f"insert into vault.decrypted_secrets (name, decrypted_secret) values ('resend_webhook_secret', {lit(SIR_BOUNCE)});")
S.append(f"execute vault({lit(MID)}, {lit(TS)}, {lit(B64)}) \\gset v1_")
S.append("insert into _s values ('v1', :'v1_beklenen');")
S.append(f"insert into vault.decrypted_secrets (name, decrypted_secret) values ('resend_inbound_webhook_secret', {lit(SIR_IN)});")
S.append(f"execute vault({lit(MID)}, {lit(TS)}, {lit(B64)}) \\gset v2_")
S.append("insert into _s values ('v2', :'v2_beklenen');")
S.append(f"execute vault('', {lit(TS)}, {lit(B64)}) \\gset v3_")
S.append("insert into _s values ('v3', :'v3_beklenen');")
S.append("select ad || '=' || deger from _s order by ad;")
S.append("rollback;")

p = subprocess.run(["psql", *HOST, "-d", DB, "-X", "-q", "-At", "-v", "ON_ERROR_STOP=1"], input="\n".join(S),
                   capture_output=True, text=True, timeout=120)
if p.returncode != 0:
    sys.exit(f"❌ psql: {p.stderr.strip()[-600:]}")
g = dict(s.split("=", 1) for s in p.stdout.split("\n") if "=" in s)

BEK = {
    "t1": "true/-/1/1/20/firma.com.tr", "t1#ev": "1",
    "t2": "false/lead_gunluk_sinir/1/1/20/firma.com.tr", "t2#ev": "1",
    "t3": "true/-/1/1/2/firma.com.tr", "t3#ev": "2",
    "t4": "true/-/1/2/2/firma.com.tr", "t4#ev": "3",
    "t5": "false/owner_gunluk_sinir/0/2/2/firma.com.tr", "t5#ev": "3",
    "t6": "false/owner_gunluk_sinir/0/1/1/firma.com.tr", "t6#ev": "3",
    "t7": "true/-/1/2/20/firma.com.tr", "t7#ev": "4",
    "t9": "false/owner_yok/0/0/0/firma.com.tr", "t9#ev": "5",
    "v0": "NULL", "v1": "NULL", "v2": svix(SIR_IN, MID, TS, GOVDE), "v3": "NULL",
}
# t8: 25 saat önceki satır İstanbul gününün içinde de olabilir (gece yarısına yakın koşu) → owner_gun 2 ya da 3
t8_ok = g.get("t8", "").startswith("true/-/1/") and g.get("t8#ev") == "5"
hata = [f"{k}: beklenen {v!r} · gelen {g.get(k)!r}" for k, v in BEK.items() if g.get(k) != v]
if not t8_ok:
    hata.append(f"t8: 25 saat önceki sorgu lead sınırını düşürmeli · gelen {g.get('t8')!r} ev {g.get('t8#ev')!r}")
assert svix(SIR_BOUNCE, MID, TS, GOVDE) != BEK["v2"]
for k in sorted(BEK) + ["t8"]:
    print(("✅ " if not any(h.startswith(k + ":") for h in hata) else "❌ ") + f"{k} = {g.get(k)}")
if hata:
    print("\n".join(hata)); sys.exit(1)
print(f"0110 ✅ {len(BEK) + 1}/{len(BEK) + 1} (kota 9 çağrı · Vault 4 çağrı, ROLLBACK)")
