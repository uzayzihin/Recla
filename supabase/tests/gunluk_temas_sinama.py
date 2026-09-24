#!/usr/bin/env python3
"""
Recla — GÜNLÜK TEMAS TAVANI SINAMASI  (mail-outbound + cron-retry SQL'i, gerçek satırlarla)
==========================================================================================
Ders: JyW8M2wX 00-ALTYAZI-en.vtt:37 "One touch per day." · :41 "One prospect means one touch max."
· :49 "No email and then DM on the same day to be safe."

n8n_sql_denetimi.py sorguları yalnız PLANLAR. Bu betik akış dosyalarındaki SQL'i DOSYADAN okur ve
gerçek satırlarla ÇALIŞTIRIR:
  mail-outbound.json  "Mesaj + owner + alias"                 → bugun_temas · gunluk_temas_tavani
  mail-outbound.json  "messages.status = blocked/suppressed"  → erteleme durumu DEĞİŞTİRMEZ
  cron-retry.json     "Queued mesajlar (TR uyum + batch filtreli)" → lead başına tek mesaj
Tek transaction: kurulum → PREPARE (akıştaki metin, birebir) → EXECUTE → her test kendi DO bloğunda →
rapor → ROLLBACK. Veritabanında iz kalmaz. Her vaka kendi owner'ında (sayım owner'a bağlı → vakalar
birbirini görmez).

  python3 gunluk_temas_sinama.py <veritabani> [--satir-yaz <dosya.json>]
  PGHOST_ARG="-h 127.0.0.1 -p 5499 -U postgres"   (calistir.sh ile aynı değişken)

--satir-yaz: "Mesaj + owner + alias"ın gerçek çıktısından üç satırı (0 · 1 · kanal) JSON'a yazar;
test/send-mail-kimlik.test.mjs bu satırları Kapı düğümüne verir (elle yazılmaz, bu betik üretir).
Çıkış kodu 0 = hepsi yeşil.
"""
import json, os, shlex, subprocess, sys

ARG = sys.argv[1:]
SATIR_YAZ = None
if "--satir-yaz" in ARG:
    i = ARG.index("--satir-yaz")
    SATIR_YAZ = ARG[i + 1]
    del ARG[i:i + 2]
DB = ARG[0] if ARG else "recla_test"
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
  insert into _gt values ({no}, {lit(ad)}, coalesce(v_ok, false), v_d);
exception when others then
  insert into _gt values ({no}, {lit(ad)}, false, 'HATA: ' || left(sqlerrm, 160));
end $t$;"""


Q = {
    "mo": sorgu("mail-outbound.json", "Mesaj + owner + alias"),
    "blk": sorgu("mail-outbound.json", "messages.status = blocked/suppressed"),
    "cr": sorgu("cron-retry.json", "Queued mesajlar (TR uyum + batch filtreli)"),
}

S = [r"\set ON_ERROR_STOP on", r"\pset pager off", "begin;",
     "create temp table _gt (no int, ad text, gecti boolean, detay text);",
     # İstanbul takvim gününün başı — sorgudaki ifadenin aynısı
     "create temp table _gun as select (date_trunc('day', now() at time zone 'Europe/Istanbul') "
     "at time zone 'Europe/Istanbul') as bas;"]
for k, v in Q.items():
    S.append(f"prepare q_{k} as {v};")


def vaka(ad, eposta="Sukru@Ornek.test", durum="queued"):
    """Kendi owner'ı + lead'i + hedef mesajı olan vaka. v_<ad> tablosu: owner_id, lead_id, msg_id."""
    return f"""
create temp table v_{ad} as
with o as (insert into owners (business_name, city, plan) values ('__GT__ {ad}', 'İstanbul', 'free') returning id),
     l as (insert into leads (owner_id, business_name, email, segment, status)
           select id, '__GT__ lead', {lit(eposta)}, 'catering', 'reached' from o returning id, owner_id),
     m as (insert into messages (owner_id, lead_id, direction, content, status, kind, channel_type)
           select owner_id, id, 'out', 'hedef', {lit(durum)}, 'outreach', 'email' from l returning id)
select (select id from o) as owner_id, (select id from l) as lead_id, (select id from m) as msg_id;"""


def diger(ad, durum="sent", zaman="(select bas from _gun) + interval '1 minute'", yon="out",
          kanal="email", lead="(select lead_id from v_{ad})", owner="(select owner_id from v_{ad})"):
    """Vakanın owner'ında başka bir mesaj (bugünkü temas adayı)."""
    lead = lead.format(ad=ad)
    owner = owner.format(ad=ad)
    return (f"insert into messages (owner_id, lead_id, direction, content, status, sent_at, kind, channel_type) "
            f"values ({owner}, {lead}, '{yon}', 'diger', '{durum}', {zaman}, 'outreach', '{kanal}');")


def oku(ad):
    return (f"select msg_id as hedef from v_{ad} \\gset\n"
            f"create temp table s_{ad} as execute q_mo(:'hedef');")


def say(ad):
    return f"(select bugun_temas from s_{ad})"


# ── vakalar ────────────────────────────────────────────────────────────────
VAKA = []

S.append(vaka("bos")); S.append(oku("bos"))
VAKA.append(("bos", "başka mesaj yok → 0", f"{say('bos')} = 0"))

S.append(vaka("bugun")); S.append(diger("bugun")); S.append(oku("bugun"))
VAKA.append(("bugun", "aynı lead'e bugün (İstanbul 00:01) gönderilmiş → 1", f"{say('bugun')} = 1"))

S.append(vaka("dun")); S.append(diger("dun", zaman="(select bas from _gun) - interval '1 minute'")); S.append(oku("dun"))
VAKA.append(("dun", "İstanbul gece yarısından 1 dk önce (UTC'de aynı gün olabilir) → 0", f"{say('dun')} = 0"))

S.append(vaka("adres"))
S.append("insert into leads (owner_id, business_name, email, segment, status) "
         "select owner_id, '__GT__ ikiz lead', 'sukru@ornek.test', 'catering', 'reached' from v_adres;")
S.append(diger("adres", lead="(select id from leads where owner_id = (select owner_id from v_adres) "
               "and business_name = '__GT__ ikiz lead')"))
S.append(oku("adres"))
VAKA.append(("adres", "aynı owner, BAŞKA lead ama aynı adres (büyük/küçük harf farklı) → 1", f"{say('adres')} = 1"))

S.append(vaka("sahip"))
S.append("create temp table v_sahip2 as with o as (insert into owners (business_name, city, plan) "
         "values ('__GT__ sahip2', 'İstanbul', 'free') returning id), l as (insert into leads (owner_id, business_name, "
         "email, segment, status) select id, '__GT__ lead', 'sukru@ornek.test', 'catering', 'reached' from o "
         "returning id, owner_id) select (select id from o) as owner_id, (select id from l) as lead_id;")
S.append(diger("sahip", lead="(select lead_id from v_sahip2)", owner="(select owner_id from v_sahip2)"))
S.append(oku("sahip"))
VAKA.append(("sahip", "BAŞKA owner aynı adrese bugün gönderdi → 0 (tavan gönderen başına)", f"{say('sahip')} = 0"))

S.append(vaka("kanal")); S.append(diger("kanal", kanal="whatsapp")); S.append(oku("kanal"))
VAKA.append(("kanal", "aynı lead'e bugün WhatsApp gitti → 1 (e-posta + DM aynı gün yok, :49)", f"{say('kanal')} = 1"))

# Gelen mesaj 'read' olabilir (sahibi okudu): durum listesi onu eleMEZ, yalnız yön süzgeci eler.
S.append(vaka("gelen"))
for d in ("received", "read", "delivered"):
    S.append(diger("gelen", durum=d, yon="in"))
S.append(oku("gelen"))
VAKA.append(("gelen", "lead'den GELEN mesaj (received · read · delivered) → 0 (temas bizden gidendir)", f"{say('gelen')} = 0"))

S.append(vaka("gitmeyen"))
for d in ("failed", "queued", "drafted", "blocked", "suppressed"):
    S.append(diger("gitmeyen", durum=d))
S.append(oku("gitmeyen"))
VAKA.append(("gitmeyen", "bugün failed · queued · drafted · blocked · suppressed → 0 (gitmedi)", f"{say('gitmeyen')} = 0"))

S.append(vaka("gitti"))
for d in ("delivered", "read", "bounced"):
    S.append(diger("gitti", durum=d))
S.append(oku("gitti"))
VAKA.append(("gitti", "bugün delivered · read · bounced → 3 (gitti; bounced güvenli yönde sayılır)", f"{say('gitti')} = 3"))

S.append(vaka("damgasiz")); S.append(diger("damgasiz", zaman="null")); S.append(oku("damgasiz"))
VAKA.append(("damgasiz", "sent ama sent_at boş, created_at bugün → 1 (güvenli yön)", f"{say('damgasiz')} = 1"))

S.append(vaka("kendi", durum="sent")); S.append(oku("kendi"))
VAKA.append(("kendi", "hedef mesajın kendisi sayılmaz → 0", f"{say('kendi')} = 0"))

no = 0
for ad, baslik, kosul in VAKA:
    no += 1
    S.append(test(no, f"bugun_temas · {baslik}", kosul, f"(select row(bugun_temas, gunluk_temas_tavani)::text from s_{ad})"))

# ── tavan tek kaynaktan: gate_params ────────────────────────────────────────
no += 1
S.append(test(no, "gunluk_temas_tavani = gate_params 'outreach.touch.max_per_day' (0045: 1)",
              "(select gunluk_temas_tavani from s_bos) = 1 and "
              "(select gunluk_temas_tavani from s_bos) = (gate_param('outreach.touch.max_per_day') #>> '{}')::int",
              "(select gate_param('outreach.touch.max_per_day'))"))
S.append("update gate_params set value = '2'::jsonb where key = 'outreach.touch.max_per_day';")
S.append("select msg_id as hedef from v_bos \\gset")
S.append("create temp table s_iki as execute q_mo(:'hedef');")
no += 1
S.append(test(no, "gate_params 2'ye çekilince sorgu 2 okur (tavan ayarlanabilir, sabit değil)",
              "(select gunluk_temas_tavani from s_iki) = 2"))
S.append("delete from gate_params where key = 'outreach.touch.max_per_day';")
S.append("create temp table s_yok as execute q_mo(:'hedef');")
no += 1
S.append(test(no, "gate_params satırı yoksa ders değeri 1 (JyW8M2wX:37), NULL değil",
              "(select gunluk_temas_tavani from s_yok) = 1"))

# ── erteleme: "messages.status = blocked/suppressed" durumu DEĞİŞTİRMEZ ─────
for ad, durum in (("ert_q", "queued"), ("ert_d", "drafted")):
    S.append(vaka(ad, durum=durum))
    S.append(f"select msg_id as hedef from v_{ad} \\gset")
    # Kapı düğümünün çıktısıyla aynı sıra: message_id · block_status (= mesajın kendi durumu) · block_reason ·
    # missing_fields · checks_run · checks_skipped (akıştaki queryReplacement)
    S.append(f"create temp table b_{ad} as execute q_blk(:'hedef', '{durum}', 'daily_touch_cap', '[]', '[]', '[]');")
    no += 1
    S.append(test(no, f"erteleme ({durum}): durum {durum} KALIR, error = daily_touch_cap, olay yazılır",
                  f"(select status::text from messages where id = (select msg_id from v_{ad})) = '{durum}' "
                  f"and (select error from messages where id = (select msg_id from v_{ad})) = 'daily_touch_cap' "
                  f"and exists (select 1 from events where ref_id = (select msg_id from v_{ad}) "
                  f"and type = 'message.blocked' and payload->>'reason' = 'daily_touch_cap')",
                  f"(select row(status, error)::text from messages where id = (select msg_id from v_{ad}))"))

# ── cron-retry: lead başına tek mesaj ───────────────────────────────────────
S.append("""
create temp table v_cr as
with o as (insert into owners (business_name, city, plan) values ('__GT__ cron', 'İstanbul', 'free') returning id),
     c as (insert into owner_compliance (owner_id, legal_name, mersis_no, address, contact_phone, unsub_base_url)
           select id, '__GT__ A.Ş.', '0123456789012345', 'İstanbul', '+902161112233', 'https://recla.app/ret' from o
           returning owner_id),
     a as (insert into leads (owner_id, business_name, email, segment, status)
           select id, '__GT__ A', 'a@ornek.test', 'catering', 'reached' from o returning id, owner_id),
     b as (insert into leads (owner_id, business_name, email, segment, status)
           select id, '__GT__ B', 'b@ornek.test', 'catering', 'reached' from o returning id, owner_id),
     a1 as (insert into messages (owner_id, lead_id, direction, content, status, kind, channel_type, created_at)
            select owner_id, id, 'out', 'A eski', 'queued', 'outreach', 'email', now() - interval '3 hours' from a returning id),
     a2 as (insert into messages (owner_id, lead_id, direction, content, status, kind, channel_type, created_at)
            select owner_id, id, 'out', 'A yeni', 'queued', 'outreach', 'email', now() - interval '2 hours' from a returning id),
     b1 as (insert into messages (owner_id, lead_id, direction, content, status, kind, channel_type, created_at)
            select owner_id, id, 'out', 'B', 'queued', 'outreach', 'email', now() - interval '2 hours' from b returning id)
select (select id from o) as owner_id, (select id from a1) as a1, (select id from a2) as a2, (select id from b1) as b1,
       (select owner_id from c) as c;""")
S.append("create temp table s_cr as execute q_cr;")
no += 1
S.append(test(no, "cron-retry: aynı lead'in iki queued mesajından YALNIZ en eskisi seçilir, öbür lead etkilenmez",
              "(select array_agg(id order by id) from s_cr where owner_id = (select owner_id from v_cr)) "
              "= (select array_agg(x order by x) from (select a1 as x from v_cr union all select b1 from v_cr) y)",
              "(select array_agg(id) from s_cr where owner_id = (select owner_id from v_cr))"))
no += 1
S.append(test(no, "cron-retry: çıktı sütunları akışın beklediği gibi (id · owner_id · lead_id · batch_id · channel_type)",
              "(select count(*) from s_cr where owner_id = (select owner_id from v_cr) and channel_type = 'email' "
              "and batch_id is null and lead_id is not null) = 2"))

S.append(r"\echo '__GT_BAS__'")
S.append("select 'GT|' || no || '|' || gecti || '|' || ad || '|' || coalesce(detay, '') from _gt order by no;")
S.append(r"\echo '__GT_SON__'")
if SATIR_YAZ:
    S.append(r"\echo '__SATIR__'")
    S.append("select 'SATIR|' || json_build_object('bos', (select row_to_json(s) from s_bos s), "
             "'bugun', (select row_to_json(s) from s_bugun s), 'kanal', (select row_to_json(s) from s_kanal s))::text;")
S.append("rollback;")

p = subprocess.run(["psql", *HOST, "-d", DB, "-X", "-q", "-At", "-v", "ON_ERROR_STOP=1"],
                   input="\n".join(S) + "\n", capture_output=True, text=True)
if p.returncode != 0:
    print("❌ sınama betiği koşmadı (kurulum/PREPARE hatası):")
    print("\n".join(l for l in p.stderr.splitlines() if l.strip())[:2000])
    sys.exit(1)

satirlar = [l for l in p.stdout.splitlines() if l.startswith("GT|")]
print("=" * 78)
print(f"GÜNLÜK TEMAS TAVANI SINAMASI — {len(satirlar)} test · şema: {DB} · SQL akış dosyalarından birebir")
print("=" * 78)
kirmizi = 0
for l in satirlar:
    _, n, gecti, ad, detay = l.split("|", 4)
    ok = gecti == "true"
    kirmizi += 0 if ok else 1
    print(f" {'✅' if ok else '❌'} {int(n):2d} {ad}" + ("" if ok else f"\n      → {detay[:300]}"))
print("─" * 78)
print(f"YEŞİL: {len(satirlar) - kirmizi}   KIRMIZI: {kirmizi}   TOPLAM: {len(satirlar)}")

if SATIR_YAZ and not kirmizi:
    ham = next(l for l in p.stdout.splitlines() if l.startswith("SATIR|"))[len("SATIR|"):]
    veri = json.loads(ham)
    # Kimlikler ve zaman damgaları her koşuda değişir; Kapı'nın okuduğu alanlar kalır.
    ALAN = ("message_status", "kind", "bugun_temas", "gunluk_temas_tavani")
    cikti = {"_kaynak": "supabase/tests/gunluk_temas_sinama.py --satir-yaz (yerel PG, repo migration'ları; elle yazılmaz)",
             "satirlar": {k: {a: v.get(a) for a in ALAN} for k, v in veri.items()}}
    with open(SATIR_YAZ, "w", encoding="utf-8") as f:
        f.write(json.dumps(cikti, ensure_ascii=False, indent=2) + "\n")
    print(f"satırlar yazıldı: {SATIR_YAZ}")
sys.exit(1 if kirmizi or not satirlar else 0)
