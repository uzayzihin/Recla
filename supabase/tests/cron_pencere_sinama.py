#!/usr/bin/env python3
"""
Recla — CRON PENCERE SINAMASI  (cron-followup 14 gün + cron-retry kutu başına 30/gün, gerçek satırlarla)
======================================================================================================
Dersler:
  JyW8M2wX Anti-Spam Law · 00-ALTYAZI-en.vtt:145 "Law 6, Day 14 equals nurture or close."
                          · :161 "No day 27, follow up, no just checking in again."
  B8AaLbl6 Automated AI Outreach · kare v1-00076.5sn.jpg "CAN SEND 30 OUTREACH EMAILS PER DAY"
                          · 02-ALTYAZI-ASR-SES.vtt:52 "set the daily campaign limit to 30"

Akış dosyalarındaki SQL DOSYADAN okunur, gerçek satırlarla ÇALIŞTIRILIR:
  cron-followup.json  "Stale lead secimi (TR uyum filtreli)"
  cron-retry.json     "Queued mesajlar (TR uyum + batch filtreli)"
Tek transaction → ROLLBACK; veritabanında iz kalmaz. Her vaka kendi owner'ında.

  python3 cron_pencere_sinama.py <veritabani>
  PGHOST_ARG="-h 127.0.0.1 -p 5499 -U postgres"   (calistir.sh ile aynı değişken)
Çıkış kodu 0 = hepsi yeşil.
"""
import json, os, shlex, subprocess, sys

DB = sys.argv[1] if len(sys.argv) > 1 else "recla_test"
REPO = os.environ.get("RECLA_REPO", os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..")))
HOST = shlex.split(os.environ.get("PGHOST_ARG", "-h /var/run/postgresql -U postgres"))


def sorgu(dosya, dugum):
    wf = json.load(open(os.path.join(REPO, "n8n-workflows", dosya), encoding="utf-8"))
    n = next((x for x in wf["nodes"] if x["name"] == dugum), None)
    if n is None:
        sys.exit(f"❌ {dosya}: '{dugum}' düğümü yok")
    return n["parameters"]["query"].strip().rstrip(";")


def lit(v):
    return "'" + str(v).replace("'", "''") + "'"


def test(no, ad, kosul_sql, detay_sql="null"):
    return f"""
do $t$ declare v_ok boolean; v_d text;
begin
  v_ok := ({kosul_sql});
  v_d := ({detay_sql})::text;
  insert into _cp values ({no}, {lit(ad)}, coalesce(v_ok, false), v_d);
exception when others then
  insert into _cp values ({no}, {lit(ad)}, false, 'HATA: ' || left(sqlerrm, 160));
end $t$;"""


S = [r"\set ON_ERROR_STOP on", r"\pset pager off", "begin;",
     "create temp table _cp (no int, ad text, gecti boolean, detay text);",
     "create temp table _gun as select (date_trunc('day', now() at time zone 'Europe/Istanbul') "
     "at time zone 'Europe/Istanbul') as bas;",
     f"prepare q_fu as {sorgu('cron-followup.json', 'Stale lead secimi (TR uyum filtreli)')};",
     f"prepare q_cr as {sorgu('cron-retry.json', 'Queued mesajlar (TR uyum + batch filtreli)')};"]


def owner(ad):
    """Yasal kimliği tam owner (iki sorgu da eksik kimlikli owner'ı eler)."""
    return f"""
create temp table o_{ad} as
with o as (insert into owners (business_name, city, plan) values ('__CP__ {ad}', 'İstanbul', 'free') returning id),
     c as (insert into owner_compliance (owner_id, legal_name, mersis_no, address, contact_phone, unsub_base_url)
           select id, '__CP__ A.Ş.', '0123456789012345', 'İstanbul', '+902161112233', 'https://recla.app/ret' from o
           returning owner_id)
select (select owner_id from c) as id;"""


def leadler(ad, n, son_gonderim=None, etiket="L"):
    """owner'a n lead; son_gonderim = kaç gün önce (followup) ya da None."""
    ls = "null" if son_gonderim is None else f"now() - interval '{son_gonderim} days'"
    return (f"insert into leads (owner_id, business_name, email, segment, status, last_sent_at) "
            f"select (select id from o_{ad}), '__CP__ {etiket}' || g, '{ad}-{etiket.lower()}' || g || '@ornek.test', "
            f"'catering', 'reached', {ls} from generate_series(1, {n}) g;")


def kuyruk(ad, etiket="Q"):
    """owner'ın '__CP__ <etiket>' lead'lerine birer queued e-posta (2 saat önce)."""
    return (f"insert into messages (owner_id, lead_id, direction, content, status, kind, channel_type, created_at) "
            f"select owner_id, id, 'out', 'kuyruk', 'queued', 'outreach', 'email', now() - interval '2 hours' "
            f"from leads where owner_id = (select id from o_{ad}) and business_name like '__CP__ {etiket}%';")


def giden(ad, etiket, n, durum="sent", zaman="(select bas from _gun) + interval '1 minute'", yon="out", kanal="email"):
    """owner'a n yeni '__CP__ <etiket>' lead'i + her birine bir mesaj (bugünkü sayım adayı)."""
    return [leadler(ad, n, etiket=etiket),
            f"insert into messages (owner_id, lead_id, direction, content, status, sent_at, kind, channel_type, created_at) "
            f"select owner_id, id, '{yon}', 'giden', '{durum}', {zaman}, 'outreach', '{kanal}', "
            f"coalesce({zaman}, now()) from leads where owner_id = (select id from o_{ad}) "
            f"and business_name like '__CP__ {etiket}%';"]


VAKA = []

# ── cron-followup: son temastan 3 < gün < 14 ──────────────────────────────────
S.append(owner("fu"))
for gun in (2, 5, 13, 15, 20, 27, 29):
    S.append(leadler("fu", 1, son_gonderim=gun, etiket=f"F{gun:02d}-"))
S.append("create temp table s_fu as execute q_fu;")
VAKA.append(("followup: 2 · 5 · 13 · 15 · 20 · 27 · 29 gün önce temas → yalnız 5 ve 13 seçilir "
             "(14+ gün = nurture ya da close; eski 30 günlük pencere 15 · 20 · 27 · 29'u da seçerdi)",
             "(select array_agg(substr(business_name, 9, 2) order by business_name) from s_fu "
             "where owner_id = (select id from o_fu)) = array['05', '13']",
             "(select array_agg(business_name order by business_name) from s_fu where owner_id = (select id from o_fu))"))

# ── cron-retry: kutu (owner) başına günde 30 ─────────────────────────────────
def retry_vaka(ad, kuyruk_n, beklenen, baslik, *giden_args):
    S.append(owner(ad))
    for i, g in enumerate(giden_args):
        S.extend(giden(ad, f"G{i}-", **g))
    S.append(leadler(ad, kuyruk_n))
    S.append(kuyruk(ad, "L"))
    VAKA.append((f"retry: {baslik} → {beklenen}",
                 f"(select count(*) from s_cr where owner_id = (select id from o_{ad})) = {beklenen}",
                 f"(select count(*) from s_cr where owner_id = (select id from o_{ad}))"))


retry_vaka("bos", 35, 30, "bugün 0 gönderim, 35 kuyruk (eski kodda 35)")
retry_vaka("dolu", 3, 1, "bugün 29 sent, 3 kuyruk (eski kodda 3)", dict(n=29))
retry_vaka("tam", 2, 0, "bugün 30 sent, 2 kuyruk: hak bitti", dict(n=30))
retry_vaka("dun", 2, 2, "30 sent DÜN (İstanbul gece yarısından 1 dk önce), 2 kuyruk",
           dict(n=30, zaman="(select bas from _gun) - interval '1 minute'"))
retry_vaka("wa", 2, 2, "bugün 30 WhatsApp (kutu e-posta kutusu), 2 kuyruk", dict(n=30, kanal="whatsapp"))
retry_vaka("gelen", 2, 2, "bugün 30 GELEN mesaj, 2 kuyruk", dict(n=30, yon="in", durum="read"))
retry_vaka("gitmedi", 2, 2, "bugün 30 failed, 2 kuyruk (gitmeyen sayılmaz)", dict(n=30, durum="failed"))
retry_vaka("karma", 5, 2, "bugün 25 sent + 3 bounced (gitti sayılır), 5 kuyruk",
           dict(n=25), dict(n=3, durum="bounced"))
retry_vaka("damgasiz", 5, 2, "bugün 28 sent sent_at boş (created_at bugün), 5 kuyruk", dict(n=28, zaman="null"))
S.append("create temp table s_cr as execute q_cr;")
VAKA.append(("retry: kutu tavanı owner'lar arası sızmaz (bos 30 + dolu 1 = 31, owner başına ayrı)",
             "(select count(*) from s_cr where owner_id in ((select id from o_bos), (select id from o_dolu))) = 31"))
VAKA.append(("retry: çıktı sütunları akışın beklediği gibi (id · owner_id · lead_id · batch_id · channel_type)",
             "(select count(*) from s_cr where owner_id = (select id from o_bos) "
             "and channel_type = 'email' and batch_id is null and lead_id is not null) = 30"))

for i, v in enumerate(VAKA, 1):
    S.append(test(i, *v))

S.append(r"\echo '__CP_BAS__'")
S.append("select 'CP|' || no || '|' || gecti || '|' || ad || '|' || coalesce(detay, '') from _cp order by no;")
S.append("rollback;")

p = subprocess.run(["psql", *HOST, "-d", DB, "-X", "-q", "-At", "-v", "ON_ERROR_STOP=1"],
                   input="\n".join(S) + "\n", capture_output=True, text=True)
if p.returncode != 0:
    print("❌ sınama betiği koşmadı (kurulum/PREPARE hatası):")
    print("\n".join(l for l in p.stderr.splitlines() if l.strip())[:2000])
    sys.exit(1)

satirlar = [l for l in p.stdout.splitlines() if l.startswith("CP|")]
print("=" * 78)
print(f"CRON PENCERE SINAMASI — {len(satirlar)} test · şema: {DB} · SQL akış dosyalarından birebir")
print("=" * 78)
kirmizi = 0
for l in satirlar:
    _, n, gecti, ad, detay = l.split("|", 4)
    ok = gecti == "true"
    kirmizi += 0 if ok else 1
    print(f" {'✅' if ok else '❌'} {int(n):2d} {ad}" + ("" if ok else f"\n      → {detay[:300]}"))
print("─" * 78)
print(f"YEŞİL: {len(satirlar) - kirmizi}   KIRMIZI: {kirmizi}   TOPLAM: {len(satirlar)}")
sys.exit(1 if kirmizi or not satirlar else 0)
