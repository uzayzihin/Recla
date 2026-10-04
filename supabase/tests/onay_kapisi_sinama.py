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

  python3 onay_kapisi_sinama.py <veritabani> [--satir-yaz <dosya.json>] [--onay-gocu <onay_tuket göçü.sql>]
  PGHOST_ARG="-h 127.0.0.1 -p 5499 -U postgres"   (calistir.sh ile aynı değişken)

--satir-yaz: her vakanın Kapı'nın okuduğu onay alanlarını JSON'a yazar; test/send-mail-kimlik.test.mjs
bu satırları Kapı düğümüne verir (elle yazılmaz, bu betik üretir). --onay-gocu: B13 asıl kapısı "Onay tuket (onay_tuket · B13)" düğümünün SQL'ini onay_tuket(uuid, jsonb) tanımlayan göçle
(0084 tasarımı; depoda henüz yok → yeni numara 0095+, ayrı işçi) AYNI transaction içinde koşar: göç uygulanır,
onay_iste ile gerçek onay açılır, düğüm sorgusu gerçek satırlarla çalışır, ROLLBACK. Verilmezse bu bölüm ATLANIR
ve raporda öyle yazar (yeşil sayılmaz).
Çıkış kodu 0 = hepsi yeşil.
"""
import json, os, shlex, subprocess, sys

ARG = sys.argv[1:]
SATIR_YAZ = None
if "--satir-yaz" in ARG:
    i = ARG.index("--satir-yaz")
    SATIR_YAZ = ARG[i + 1]
    del ARG[i:i + 2]
ONAY_GOCU = None
if "--onay-gocu" in ARG:
    i = ARG.index("--onay-gocu")
    ONAY_GOCU = ARG[i + 1]
    del ARG[i:i + 2]
DB = ARG[0] if ARG else "recla_test"
REPO = os.environ.get("RECLA_REPO", os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..")))
HOST = shlex.split(os.environ.get("PGHOST_ARG", "-h /var/run/postgresql -U postgres"))

wf = json.load(open(os.path.join(REPO, "n8n-workflows", "mail-outbound.json"), encoding="utf-8"))
Q = next(n for n in wf["nodes"] if n["name"] == "Mesaj + owner + alias")["parameters"]["query"].strip().rstrip(";")
QO = next(n for n in wf["nodes"] if n["name"] == "Onay tuket (onay_tuket · B13)")["parameters"]["query"].strip().rstrip(";")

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


S = [r"\set ON_ERROR_STOP on", r"\pset pager off", "begin;",
     # 0095 onarım 2: karar yalnız PostgREST oturumundan (session_user = 'authenticator'); canlıda rol hazır,
     # yerel kümede yoksa işlem içinde kurulur (ROLLBACK ile gider).
     "do $$ begin if not exists (select 1 from pg_roles where rolname = 'authenticator') then "
     "create role authenticator noinherit login; end if; end $$;",
     "grant anon, authenticated, service_role to authenticator;", f"prepare q_mo as {Q};",
     "create temp table _ok (ad text, satir json);",
     # 0095 onarımı (denetçi #135 R1-R3): karar yalnız sahibin oturumuyla → sınama sahibine giriş kimliği verir.
     "insert into auth.users (id, email) values ('00000000-0000-4000-8000-00000000a133', '__onay133@recla.invalid');",
     "create temp table _o as with o as (insert into owners (business_name, city, plan, auth_user_id) "
     "values ('__ONAY__', 'İstanbul', 'free', '00000000-0000-4000-8000-00000000a133') returning id) select id from o;",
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

# ── B13 · asıl kapı: Onay tuket düğümü + onay_tuket (göçle) ─────────────────
# Sözleşme ('mail' kanonik içeriği) burada düğümden BAĞIMSIZ yazılır: onay_iste'ye giden içerik ile düğümün
# kurduğu içerik birebir aynı değilse mühür tutmaz ve yeşil vaka kırmızı olur.
ONAY_VAKA = []   # (ad, beklenen izin, beklenen sebep, tüketildi mi)
if ONAY_GOCU:
    S.append(open(ONAY_GOCU, encoding="utf-8").read())
    S.append(f"prepare q_onay(text, text, text, text) as {QO};")
    S.append("create temp table _on (ad text, izin boolean, sebep text, tuketildi boolean);")
    S.append("create temp table _karar (ad text, sonuc text);")
    S.append("update platform_flags set value = 'true'::jsonb where key = 'send_enabled';")

    def icerik(msg_tablo, konu="Konu A"):
        return (f"jsonb_build_object('tur','mail','message_id',(select id from {msg_tablo})::text,"
                f"'alici',jsonb_build_array('alici@ornek.test'),'konu',{lit(konu)},"
                f"'metin',(select content from messages where id=(select id from {msg_tablo})),"
                f"'html',null::text,'ekler','[]'::jsonb)")

    def onay_ac(ad, msg_tablo, durum="approved", konu="Konu A", sure="interval '24 hours'"):
        S.append(f"create temp table a_{ad} as select * from onay_iste((select id from _o), 'mail', 'sınama {ad}', "
                 f"{icerik(msg_tablo, konu)}, {sure});")
        if durum == "approved":
            onayla(ad)

    def onayla(ad):
        # Sahibin /app oturumu gibi: JWT rolü authenticated + sub = sahibin auth.uid() → onay_karar (ekrandaki mühürle).
        S.append("select set_config('request.jwt.claim.role', 'authenticated', true), "
                 "set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-00000000a133', true) \\gset _")
        # Karar sessizce düşerse (giris_yok · muhur_uyusmuyor …) yalnız yeşil vakalar bozulurdu; dönüş ayrıca denetlenir.
        # 0095 onarım 2: sahibin /app isteği gibi authenticator oturumu → authenticated rolü (doğrudan SQL oturumu karar veremez).
        S.append(f"select id as kid, content_hash as kh from a_{ad} \\gset")
        S.append("set local session authorization authenticator; set local role authenticated;")
        S.append("select onay_karar(:'kid'::uuid, 'approved', :'kh') as karar \\gset")
        S.append("reset role; reset session authorization;")
        S.append(f"insert into _karar select {lit(ad)}, :'karar';")
        S.append("select set_config('request.jwt.claim.role', 'service_role', true), "
                 "set_config('request.jwt.claim.sub', '', true) \\gset _")

    def cagir(ad, msg_tablo, onay_sql, sha_sql, konu="Konu A"):
        S.append(f"select (select id from {msg_tablo})::text as m, ({onay_sql})::text as o, ({sha_sql})::text as h \\gset")
        # EXECUTE alt sorgu olamaz (cannot use EXECUTE as subquery) → önce ara tablo
        S.append(f"create temp table x_{ad} as execute q_onay(:'m', :'o', {lit(konu)}, :'h');")
        S.append(f"insert into _on select {lit(ad)}, onay_izin, onay_sebep, "
                 f"(select tuketildi_at is not null from approvals where id::text = :'o') from x_{ad};")

    def mesaj(ad, durum="drafted", yon="out", metin="Merhaba, teklif ektedir."):
        S.append(f"create temp table om_{ad} as with m as (insert into messages (owner_id, lead_id, direction, content, "
                 f"status, kind, channel_type) select (select id from _o), (select id from _l), {lit(yon)}, {lit(metin)}, "
                 f"{lit(durum)}::message_status, 'outreach', 'email' returning id) select id from m;")

    # 1 · KIRMIZI ÖRNEK (B13): onaysız 'drafted' ileti — onay kaydı yok
    mesaj("kirmizi")
    cagir("drafted_onay_yok", "om_kirmizi", "gen_random_uuid()", "repeat('a', 64)")
    ONAY_VAKA.append(("drafted_onay_yok", False, "muhur_uyusmuyor", None))
    S.append("select encode(sha256(convert_to(" + icerik("om_kirmizi") + "::text,'UTF8')),'hex') as dogru_sha \\gset")
    cagir("drafted_onay_kaydi_yok_dogru_sha", "om_kirmizi", "gen_random_uuid()", ":'dogru_sha'")
    ONAY_VAKA.append(("drafted_onay_kaydi_yok_dogru_sha", False, "bulunamadi", None))
    # 2 · onay bekliyor (pending)
    mesaj("bekleyen"); onay_ac("bekleyen", "om_bekleyen", durum="pending")
    cagir("onay_bekliyor", "om_bekleyen", "(select id from a_bekleyen)", "(select content_hash from a_bekleyen)")
    ONAY_VAKA.append(("onay_bekliyor", False, "onaylanmadi_pending", False))
    # 3 · onaylı, YANLIŞ mühür → onay_tuket çağrılmaz, onay HARCANMAZ
    mesaj("yanlis"); onay_ac("yanlis", "om_yanlis")
    cagir("muhur_yanlis_harcanmaz", "om_yanlis", "(select id from a_yanlis)", "repeat('b', 64)")
    ONAY_VAKA.append(("muhur_yanlis_harcanmaz", False, "muhur_uyusmuyor", False))
    # 4 · onaydan SONRA metin değişti, çağıran eski mührü yolluyor → harcanmaz
    mesaj("degisti"); onay_ac("degisti", "om_degisti")
    S.append("update messages set content = content || ' (değişti)' where id = (select id from om_degisti);")
    cagir("icerik_degisti_eski_muhur", "om_degisti", "(select id from a_degisti)", "(select content_hash from a_degisti)")
    ONAY_VAKA.append(("icerik_degisti_eski_muhur", False, "muhur_uyusmuyor", False))
    # 5 · onaydan sonra metin değişti, çağıran YENİ içeriğin mührünü yolluyor → onay_tuket 'icerik_degisti'
    S.append("select encode(sha256(convert_to(" + icerik("om_degisti") + "::text,'UTF8')),'hex') as yeni_sha \\gset")
    cagir("icerik_degisti_yeni_muhur", "om_degisti", "(select id from a_degisti)", ":'yeni_sha'")
    ONAY_VAKA.append(("icerik_degisti_yeni_muhur", False, "icerik_degisti", False))
    # 6 · konu değişti (gövde subject) → mühür tutmaz
    mesaj("konu"); onay_ac("konu", "om_konu")
    cagir("konu_degisti", "om_konu", "(select id from a_konu)", "(select content_hash from a_konu)", konu="Başka konu")
    ONAY_VAKA.append(("konu_degisti", False, "muhur_uyusmuyor", False))
    # 7 · kill switch kapalı → onay olsa da gönderim 0 (B9), harcanmaz
    mesaj("kill"); onay_ac("kill", "om_kill")
    S.append("update platform_flags set value = 'false'::jsonb where key = 'send_enabled';")
    cagir("kill_switch_kapali", "om_kill", "(select id from a_kill)", "(select content_hash from a_kill)")
    ONAY_VAKA.append(("kill_switch_kapali", False, "platform_send_disabled", False))
    S.append("update platform_flags set value = 'true'::jsonb where key = 'send_enabled';")
    # 8 · süresi dolmuş
    # expires_at mühürlüdür (tetikleyici değiştirmeyi yasaklar) ve now() işlem içinde sabittir → süresi geçmiş
    # satır doğrudan eklenir (mühür onay_iste'ninkiyle aynı hesap: sha256(icerik::text)).
    mesaj("sure")
    # 0095 onarımı: onaylı satır doğrudan eklenemez → onay_iste + sahibin onayı, sonra yalnız sınamada geri tarihle.
    onay_ac("sure", "om_sure")
    S.append("alter table approvals disable trigger approvals_dis_eylem_koru_trg;")
    S.append("update approvals set expires_at = now() - interval '1 second' where id = (select id from a_sure);")
    S.append("alter table approvals enable trigger approvals_dis_eylem_koru_trg;")
    cagir("suresi_doldu", "om_sure", "(select id from a_sure)", "(select content_hash from a_sure)")
    ONAY_VAKA.append(("suresi_doldu", False, "suresi_doldu", False))
    # 9 · GELEN ileti (received) → içerik yok
    mesaj("gelen", durum="received", yon="in"); onay_ac("gelen", "om_gelen")
    cagir("gelen_ileti", "om_gelen", "(select id from a_gelen)", "(select content_hash from a_gelen)")
    ONAY_VAKA.append(("gelen_ileti", False, "mesaj_yok", False))
    # 10 · YEŞİL: onaylı, mühür tutuyor → izin, tüketildi
    mesaj("yesil"); onay_ac("yesil", "om_yesil")
    cagir("onayli_gecer", "om_yesil", "(select id from a_yesil)", "(select content_hash from a_yesil)")
    ONAY_VAKA.append(("onayli_gecer", True, "onaylandi", True))
    # 11 · aynı onay ikinci kez → tek kullanımlık
    cagir("ikinci_kullanim", "om_yesil", "(select id from a_yesil)", "(select content_hash from a_yesil)")
    ONAY_VAKA.append(("ikinci_kullanim", False, "zaten_kullanildi", True))
    # 12 · başka mesajın onayı bu mesaja (message_id içerikte) → mühür tutmaz
    mesaj("baska"); onay_ac("baska", "om_baska")
    cagir("baska_mesajin_onayi", "om_yesil", "(select id from a_baska)", "(select content_hash from a_baska)")
    ONAY_VAKA.append(("baska_mesajin_onayi", False, "muhur_uyusmuyor", False))
    S.append("select 'ONAY|' || json_agg(json_build_array(ad, izin, sebep, tuketildi))::text from _on;")
    S.append("select 'KARAR|' || coalesce(json_agg(json_build_array(ad, sonuc)), '[]')::text from _karar;")
S.append("rollback;")

p = subprocess.run(["psql", *HOST, "-d", DB, "-X", "-q", "-At", "-v", "ON_ERROR_STOP=1"],
                   input="\n".join(S) + "\n", capture_output=True, text=True)
if p.returncode != 0:
    print("❌ sınama betiği koşmadı (kurulum/PREPARE hatası):")
    print("\n".join(l for l in p.stderr.splitlines() if l.strip())[:2000])
    sys.exit(1)

veri = json.loads(next(l for l in p.stdout.splitlines() if l.startswith("SATIR|"))[len("SATIR|"):])
onay_veri = {}
if ONAY_GOCU:
    for ad, izin, sebep, tuk in json.loads(next(l for l in p.stdout.splitlines() if l.startswith("ONAY|"))[len("ONAY|"):]):
        onay_veri[ad] = (izin, sebep, tuk)
    karar_veri = json.loads(next(l for l in p.stdout.splitlines() if l.startswith("KARAR|"))[len("KARAR|"):])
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
toplam = len(VAKALAR)
if ONAY_GOCU:
    print(f"B13 · Onay tuket düğümü + onay_tuket ({os.path.basename(ONAY_GOCU)}) — {len(ONAY_VAKA)} vaka")
    for ad, izin, sebep, tuk in ONAY_VAKA:
        g = onay_veri.get(ad)
        ok = g is not None and g[0] == izin and g[1] == sebep and (tuk is None or g[2] == tuk)
        kirmizi += 0 if ok else 1
        print(f" {'✅' if ok else '❌'} {ad:34s} izin={izin!s:5s} sebep={sebep:22s} tüketildi={tuk}"
              + ("" if ok else f"\n      → gerçek: {g}"))
    toplam += len(ONAY_VAKA)
    # Sahibin onayı (onay_karar, sahip JWT'siyle) her onaylı vakada 'onaylandi' dönmeli.
    kotu = [k for k in karar_veri if k[1] != "onaylandi"]
    ok = bool(karar_veri) and not kotu
    kirmizi += 0 if ok else 1
    toplam += 1
    print(f" {'✅' if ok else '❌'} sahip onayı (onay_karar)         {len(karar_veri)} karar · 'onaylandi' dışı {len(kotu)}"
          + ("" if ok else f"\n      → {kotu}"))
else:
    print("B13 · Onay tuket düğümü: ATLANDI (--onay-gocu verilmedi; onay_tuket göçü depoda yok) — yeşil SAYILMAZ")
print("─" * 78)
print(f"YEŞİL: {toplam - kirmizi}   KIRMIZI: {kirmizi}   TOPLAM: {toplam}")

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
