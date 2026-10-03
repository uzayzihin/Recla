#!/usr/bin/env python3
"""
Recla — ONAY KAPISI SINAMASI  (mail-outbound "Mesaj + owner + alias", gerçek satırlarla)
=========================================================================================
Site sözü (recla.app /): "Onayın olmadan dışarı hiçbir mesaj gitmez." · /kosullar: "Her taslak onayınıza
tabi; onaysız dışarı gönderilmez."
Bulgu (3 Eki 2026, $/Bilinc/orkestra/plan-anlik/20261003-MAIL-KAPISI-SONUC.md): canlı Kapı kararı yalnız
sent/delivered/read/suppressed/blocked durduruyordu; 'drafted' iletinin kapıyı GEÇTİĞİ canlı düğümün birebir
kopyasıyla gösterildi. Kapı artık 9. adımda onayı kendisi denetler; bu betik onayın sorgudan GERÇEKTEN
geldiğini (batch_id + batches.status) yerel şemada ölçer.

Tek transaction: kurulum → PREPARE (akıştaki metin, birebir) → EXECUTE → rapor → ROLLBACK. İz kalmaz.

  python3 onay_kapisi_sinama.py <veritabani> [--satir-yaz <dosya.json>]
  PGHOST_ARG="-h 127.0.0.1 -p 5499 -U postgres"   (calistir.sh ile aynı değişken)

--satir-yaz: her vakanın Kapı'nın okuduğu onay alanlarını JSON'a yazar; test/send-mail-kimlik.test.mjs
bu satırları Kapı düğümüne verir (elle yazılmaz, bu betik üretir). Çıkış kodu 0 = hepsi yeşil.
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

wf = json.load(open(os.path.join(REPO, "n8n-workflows", "mail-outbound.json"), encoding="utf-8"))
Q = next(n for n in wf["nodes"] if n["name"] == "Mesaj + owner + alias")["parameters"]["query"].strip().rstrip(";")

# ad → (mesaj durumu, kind, parti durumu | None = partisiz, beklenen batch_status)
VAKALAR = {
    "partisiz_outreach":   ("queued",  "outreach", None),
    "partisiz_notice":     ("queued",  "notice",   None),
    "onayli_queued":       ("queued",  "outreach", "approved"),
    "sending_queued":      ("queued",  "outreach", "sending"),
    "sent_queued":         ("queued",  "outreach", "sent"),
    "bekleyen_queued":     ("queued",  "outreach", "awaiting_approval"),
    "taslak_parti_queued": ("queued",  "outreach", "draft"),
    "iptal_queued":        ("queued",  "outreach", "cancelled"),
    "bekleyen_drafted":    ("drafted", "outreach", "awaiting_approval"),
    "onayli_drafted":      ("drafted", "outreach", "approved"),
    "onayli_failed":       ("failed",  "outreach", "approved"),
}


def lit(v):
    return "'" + str(v).replace("'", "''") + "'"


S = [r"\set ON_ERROR_STOP on", r"\pset pager off", "begin;", f"prepare q_mo as {Q};",
     "create temp table _ok (ad text, satir json);",
     "create temp table _o as with o as (insert into owners (business_name, city, plan) "
     "values ('__ONAY__', 'İstanbul', 'free') returning id) select id from o;",
     "create temp table _l as with l as (insert into leads (owner_id, business_name, email, segment, status) "
     "select id, '__ONAY__ lead', 'alici@ornek.test', 'catering', 'reached' from _o returning id) select id from l;"]
for ad, (durum, kind, parti) in VAKALAR.items():
    if parti:
        S.append(f"create temp table b_{ad} as with b as (insert into batches (owner_id, name, status) "
                 f"select id, '__ONAY__ {ad}', {lit(parti)}::batch_status from _o returning id) select id from b;")
        bid = f"(select id from b_{ad})"
    else:
        bid = "null"
    S.append(f"create temp table m_{ad} as with m as (insert into messages (owner_id, lead_id, batch_id, direction, "
             f"content, status, kind, channel_type) select (select id from _o), (select id from _l), {bid}, 'out', "
             f"'hedef', {lit(durum)}::message_status, {lit(kind)}, 'email' returning id) select id from m;")
    S.append(f"select id as hedef from m_{ad} \\gset")
    S.append(f"create temp table s_{ad} as execute q_mo(:'hedef');\n"
             f"insert into _ok select {lit(ad)}, row_to_json(s) from s_{ad} s;")
S.append("select 'SATIR|' || json_object_agg(ad, satir)::text from _ok;")
S.append("rollback;")

p = subprocess.run(["psql", *HOST, "-d", DB, "-X", "-q", "-At", "-v", "ON_ERROR_STOP=1"],
                   input="\n".join(S) + "\n", capture_output=True, text=True)
if p.returncode != 0:
    print("❌ sınama betiği koşmadı (kurulum/PREPARE hatası):")
    print("\n".join(l for l in p.stderr.splitlines() if l.strip())[:2000])
    sys.exit(1)

veri = json.loads(next(l for l in p.stdout.splitlines() if l.startswith("SATIR|"))[len("SATIR|"):])
print("=" * 78)
print(f"ONAY KAPISI SINAMASI — {len(VAKALAR)} vaka · şema: {DB} · SQL akış dosyasından birebir")
print("=" * 78)
kirmizi = 0
for ad, (durum, kind, parti) in VAKALAR.items():
    s = veri.get(ad) or {}
    hatalar = []
    if "batch_id" not in s or "batch_status" not in s: hatalar.append("sorgu batch_id/batch_status döndürmüyor")
    if s.get("message_status") != durum: hatalar.append(f"message_status={s.get('message_status')}")
    if s.get("kind") != kind: hatalar.append(f"kind={s.get('kind')}")
    if (s.get("batch_id") is not None) != (parti is not None): hatalar.append(f"batch_id={s.get('batch_id')}")
    if s.get("batch_status") != parti: hatalar.append(f"batch_status={s.get('batch_status')} (beklenen {parti})")
    kirmizi += 1 if hatalar else 0
    print(f" {'✅' if not hatalar else '❌'} {ad:22s} {durum:8s} {kind:9s} parti={parti}"
          + ("" if not hatalar else "\n      → " + " · ".join(hatalar)))
print("─" * 78)
print(f"YEŞİL: {len(VAKALAR) - kirmizi}   KIRMIZI: {kirmizi}   TOPLAM: {len(VAKALAR)}")

if SATIR_YAZ and not kirmizi:
    # Kimlikler her koşuda değişir: batch_id yalnız var/yok olarak yazılır (Kapı yalnız doluluğa bakar).
    ALAN = ("message_status", "kind", "batch_id", "batch_status")
    cikti = {"_kaynak": "supabase/tests/onay_kapisi_sinama.py --satir-yaz (yerel PG, repo migration'ları; elle yazılmaz)",
             "satirlar": {ad: {a: ("(parti kimliği)" if a == "batch_id" and veri[ad].get(a) else veri[ad].get(a))
                               for a in ALAN} for ad in VAKALAR}}
    with open(SATIR_YAZ, "w", encoding="utf-8") as f:
        f.write(json.dumps(cikti, ensure_ascii=False, indent=2) + "\n")
    print(f"satırlar yazıldı: {SATIR_YAZ}")
sys.exit(1 if kirmizi else 0)
