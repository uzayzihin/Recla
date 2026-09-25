#!/usr/bin/env python3
"""
Recla — TESLİM BEKÇİSİ SINAMASI  (0077 + üç n8n akışının SQL'i, gerçek satırlarla)
=================================================================================
n8n_sql_denetimi.py sorguları yalnız PLANLAR (PREPARE). Bu betik n8n akışlarındaki
SQL'i DOSYADAN okur ve gerçek satırlarla ÇALIŞTIRIR:

  mail-bounce.json         İmza sırrı: Vault · Olay kaydı (events) · email_suppressions upsert ·
                           En son mesajı bounced işaretle
  resend-bekci.json        Bekçi raporu · Bekçi izi (events)
  resend-geriye-donuk.json Okunmamış kimlikler · İz (events)

Tek transaction içinde: kurulum → PREPARE (akıştaki metin, birebir) → CREATE TEMP TABLE AS
EXECUTE → her test kendi DO bloğunda → rapor → ROLLBACK. Veritabanında iz kalmaz.
Vault imzası Python hmac ile (ve Svix belgesinin yayımlanmış örneğiyle) karşılaştırılır.
35-37 AKIŞ ZİNCİRİ: akis_zinciri.mjs (node) mail-bounce.json'un Kapı 1 · Kapı 2 · Olay parse kodunu koşar,
Vault ve Olay kaydı düğümlerinin KENDİ queryReplacement'ını değerlendirir; o dizi burada $1..$n olarak AYNI
sırayla gerçek fonksiyonlara geçer (n8n gibi). node yoksa sınama koşmaz (eksik zincir yeşil sayılmaz).

  python3 teslim_bekcisi_sinama.py <veritabani>
  PGHOST_ARG="-h 127.0.0.1 -p 5499 -U postgres"   (calistir.sh ile aynı değişken)

Çıkış kodu 0 = hepsi yeşil.
"""
import base64, hashlib, hmac, json, os, re, shlex, shutil, subprocess, sys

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
    """SQL metin literali (tek tırnak kaçışlı)."""
    return "'" + str(v).replace("'", "''") + "'"


def svix(sir_b64, id_, ts, govde):
    return base64.b64encode(hmac.new(base64.b64decode(sir_b64), f"{id_}.{ts}.".encode() + govde, hashlib.sha256).digest()).decode()


# ── Vault için sahte sır (yalnız bu sınamada; hiçbir yere yazılmaz, ROLLBACK) ────────────
SAHTE_SIR = base64.b64encode(hashlib.sha256(b"teslim-bekcisi-sahte-sir").digest()[:24]).decode()
GOVDE = json.dumps({"type": "email.bounced", "data": {"to": ["şükrü@örnek.com"], "bounce": {"message": "550 – \"tırnak\""}}}, ensure_ascii=False).encode()
BEKLENEN = svix(SAHTE_SIR, "msg_vault", "1700000000", GOVDE)
# Svix belgesi (docs.svix.com/receiving/verifying-payloads/how-manual) yayımlanmış örneği
SVIX_SIR = "MfKQ9r8GKYqrTwjUPD8ILPZIo2LaLaSw"
SVIX_BEKLENEN = "g0hM9SsE+OTPJTGt/tmIKtSyZlE3uFJELVlNIOLJ1OE="
assert svix(SVIX_SIR, "msg_p5jXN8AQM9LWM0D4loKWxJek", "1614265330", b'{"test": 2432232314}') == SVIX_BEKLENEN

Q = {
    "vault":   sorgu("mail-bounce.json", "İmza sırrı: Vault (beklenen imza)"),
    "olay":    sorgu("mail-bounce.json", "Olay kaydı (events)"),
    "upsert":  sorgu("mail-bounce.json", "email_suppressions upsert"),
    "isaret":  sorgu("mail-bounce.json", "En son mesajı bounced işaretle"),
    "rapor":   sorgu("resend-bekci.json", "Bekçi raporu"),
    "iz":      sorgu("resend-bekci.json", "Bekçi izi (events)"),
    "gd_oku":  sorgu("resend-geriye-donuk.json", "Okunmamış kimlikler"),
    "gd_iz":   sorgu("resend-geriye-donuk.json", "İz (events)"),
}


def olay(ad, svix_id, tip, email_id, payload, sev="info", zaman=""):
    return (f"create temp table {ad} as execute q_olay({lit(svix_id)}, {lit(tip)}, {lit(email_id)}, "
            f"{lit(json.dumps(payload, ensure_ascii=False))}, {lit(sev)}, {lit(zaman)});")


def rapor(ad, simdi="now() + interval '1 minute'"):
    # akıştaki sorgu now() kullanır; sınama sabit zaman ister → aynı fonksiyon, aynı parametre biçimi
    return (f"create temp table {ad} as select 'kontrol'::text as mod, "
            f"resend_bekci_raporu({simdi}, '24 hours'::interval, '30 minutes'::interval) as rapor;")


def test(no, ad, kosul_sql, detay_sql="null"):
    return f"""
do $t$ declare v_ok boolean; v_d text;
begin
  v_ok := ({kosul_sql});
  v_d := ({detay_sql})::text;
  insert into _tb values ({no}, {lit(ad)}, coalesce(v_ok, false), v_d);
exception when others then
  insert into _tb values ({no}, {lit(ad)}, false, 'HATA: ' || left(sqlerrm, 160));
end $t$;"""


S = []
S.append(r"\set ON_ERROR_STOP on")
S.append(r"\pset pager off")
S.append("begin;")
S.append("create temp table _tb (no int, ad text, gecti boolean, detay text);")
S.append("create temp table _t0 as select now() as t0;")
for k, v in Q.items():
    S.append(f"prepare q_{k} as {v};")

# ── kurulum: owner · lead · gönderilmiş e-posta (mail-outbound'un yazdığı biçimde) ──
S.append("""
create temp table _ctx as
with o as (insert into owners (business_name, city, plan) values ('__TB__ Bekçi Sınama', 'İstanbul', 'pro') returning id),
     l as (insert into leads (owner_id, business_name, email, segment, status)
           select id, '__TB__ Lead', 'Lead@Ornek.test', 'catering', 'reached' from o returning id, owner_id),
     m as (insert into messages (owner_id, lead_id, direction, content, status, provider_message_id, sent_at)
           select owner_id, id, 'out', 'merhaba', 'sent', 'e-lead-1', now() - interval '3 hours' from l returning id)
select (select id from o) as owner_id, (select id from l) as lead_id, (select id from m) as msg_id;""")

# ── 1-8 · resend_olay_yaz (akıştaki "Olay kaydı" sorgusu) ──
S.append(olay("r1", "sv-1", "resend.email.sent", "e-lead-1", {"to": ["Lead@Ornek.test"], "subject": "Teklif", "kaynak": None}, "info", "2026-09-23T10:00:00Z"))
S.append(test(1, "sent: yeni satır, mesaja ve owner'a bağlanır",
  "(select yeni from r1) and (select message_id from r1) = (select msg_id from _ctx) "
  "and (select owner_id from events where id = (select event_id from r1)) = (select owner_id from _ctx)",
  "(select row_to_json(r1) from r1)"))
S.append(olay("r2", "sv-1", "resend.email.sent", "e-lead-1", {"to": ["Lead@Ornek.test"]}, "info", ""))
S.append(test(2, "aynı svix-id (Resend tekrar denemesi) ikinci satır YAZMAZ",
  "not (select yeni from r2) and (select event_id from r2) = (select event_id from r1) "
  "and (select count(*) from events where type like 'resend.%' and payload->>'svix_id' = 'sv-1') = 1",
  "(select row_to_json(r2) from r2)"))
S.append(olay("r3", "sv-2", "resend.email.delivered", "e-lead-1", {"to": ["Lead@Ornek.test"]}, "info", "2026-09-23T10:00:05Z"))
S.append(test(3, "delivered: delivered_at yazılır, status 'sent' KALIR",
  "(select teslim_isaretlendi from r3) and (select delivered_at from messages where id = (select msg_id from _ctx)) = '2026-09-23T10:00:05Z'::timestamptz "
  "and (select status::text from messages where id = (select msg_id from _ctx)) = 'sent'",
  "(select status::text || ' · ' || delivered_at from messages where id = (select msg_id from _ctx))"))
S.append(olay("r4", "sv-3", "resend.email.delivered", "e-lead-1", {}, "info", "2026-09-23T11:00:00Z"))
S.append(test(4, "ikinci delivered ilk teslim zamanını EZMEZ",
  "(select yeni from r4) and not (select teslim_isaretlendi from r4) "
  "and (select delivered_at from messages where id = (select msg_id from _ctx)) = '2026-09-23T10:00:05Z'::timestamptz"))
S.append(olay("r5", "sv-4", "resend.email.suppressed", "e-hello-1",
  {"to": ["hello@recla.app"], "subject": "Yeni arama özeti", "detay": {"suppressed": {"type": "OnAccountSuppressionList"}}}, "error", "2026-09-23T13:00:00Z"))
S.append(olay("r5b", "sv-4b", "resend.email.opened", "e-zaman-1", {"to": ["q@ornek.test"]}, "info", "dün öğlen"))
S.append(test(5, "mesajsız olay (hello@ bildirimi): owner NULL; zaman okunamazsa NULL + ham değer görünür",
  "(select yeni from r5) and (select message_id from r5) is null "
  "and (select owner_id is null and ref_id is null from events where id = (select event_id from r5)) "
  "and (select payload->>'olay_zamani' is null and payload->>'olay_zamani_ham' = 'dün öğlen' "
  "       from events where id = (select event_id from r5b))",
  "(select payload::text from events where id = (select event_id from r5b))"))
S.append(test(6, "svix_id boş → HATA (sessiz çift satır yok)",
  "false",
  "(select resend_olay_yaz('', 'resend.email.sent', 'x', '{}'::jsonb))"))
S.append("update _tb set gecti = detay like 'HATA: resend_olay_yaz: svix_id boş%' where no = 6;")
S.append(test(7, "tip 'resend.' ile başlamazsa → HATA",
  "false",
  "(select resend_olay_yaz('sv-x', 'bekci.uyari', 'x', '{}'::jsonb))"))
S.append("update _tb set gecti = detay like 'HATA: resend_olay_yaz: tip%' where no = 7;")
S.append(test(8, "events append-only korunur (resend satırı güncellenemez)",
  "false", "(select 1 from (select 1) x where false)"))
S.append("""do $t$ begin
  update events set severity = 'debug' where id = (select event_id from r1);
  update _tb set gecti = false, detay = 'update GEÇTİ' where no = 8;
exception when others then
  update _tb set gecti = sqlerrm like 'events append-only%', detay = left(sqlerrm, 80) where no = 8;
end $t$;""")

# ── 9-10 · bounce dalı regresyonu (upsert + işaretleme, akıştaki metin) ──
S.append(olay("r6", "sv-5", "resend.email.bounced", "e-lead-1",
  {"to": ["Lead@Ornek.test"], "detay": {"bounce": {"type": "Permanent", "message": "550 5.1.1"}}}, "error", "2026-09-23T12:00:00Z"))
# INSERT … RETURNING "CREATE TABLE AS EXECUTE" ile alınamaz (SELECT değil) → psql \gset ile değişkene, oradan tabloya
S.append("execute q_upsert('Lead@Ornek.test', 'hard_bounce', '{\"emailId\": \"e-lead-1\"}') \\gset r7_")
S.append("create temp table r7 as select :'r7_email'::text as email, :'r7_reason'::text as reason;")
S.append("create temp table r8 as execute q_isaret('Lead@Ornek.test', 'e-lead-1', '550 5.1.1');")
S.append(test(9, "bounce: email_suppressions + mesaj 'bounced' (provider id eşleşmesi)",
  "(select reason from r7) = 'hard_bounce' and (select marked_message_id from r8) = (select msg_id from _ctx) "
  "and (select status::text from messages where id = (select msg_id from _ctx)) = 'bounced'",
  "(select row_to_json(r8) from r8)"))

# ── 10 · akıştaki "Bekçi raporu" sorgusu birebir (now() ile) ──
S.append("create temp table k0 as execute q_rapor('kontrol', '24 hours', '30 minutes');")
S.append(test(10, "akış sorgusu 'Bekçi raporu' koşar: mod + 7 alanlı rapor",
  "(select mod = 'kontrol' and rapor ?& array['sayilar','sorunlar','yeni_sorunlar','webhook','kanal','geriye_donuk','simdi'] from k0)",
  "(select string_agg(k, ',') from k0, jsonb_object_keys(k0.rapor) k)"))

# ── 11-12 · resend_teslim görünümü ──
S.append(olay("r9",  "sv-6", "resend.email.sent", "e-old-1", {"to": ["x@ornek.test"]}, "info", "")) # created_at = t0
S.append(olay("r10", "sv-7", "resend.email.sent", "e-cmp-1", {"to": ["y@ornek.test"]}, "info", "2026-09-23T09:00:00Z"))
S.append(olay("r11", "sv-8", "resend.email.delivered", "e-cmp-1", {}, "info", "2026-09-23T09:00:02Z"))
S.append(olay("r12", "sv-9", "resend.email.complained", "e-cmp-1", {}, "error", "2026-09-23T15:00:00Z"))
S.append(test(11, "durum: delivered+bounced → bounce · suppressed → bastirildi · delivered sonra complained → sikayet",
  "(select durum from resend_teslim where email_id = 'e-lead-1') = 'bounce' "
  "and (select durum from resend_teslim where email_id = 'e-hello-1') = 'bastirildi' "
  "and (select durum from resend_teslim where email_id = 'e-cmp-1') = 'sikayet' "
  "and (select durum from resend_teslim where email_id = 'e-old-1') = 'bekliyor'",
  "(select string_agg(email_id || '=' || durum, ' ' order by email_id) from resend_teslim)"))
S.append(test(12, "görünüm: alıcı/konu/ilk gönderim/son detay",
  "(select alici = 'hello@recla.app' and konu = 'Yeni arama özeti' and son_detay->'suppressed'->>'type' = 'OnAccountSuppressionList' "
  "   from resend_teslim where email_id = 'e-hello-1') "
  "and (select gonderildi_at = '2026-09-23T10:00:00Z'::timestamptz and teslim_at = '2026-09-23T10:00:05Z'::timestamptz "
  "   from resend_teslim where email_id = 'e-lead-1')"))

# ── 13-20 · bekçi raporu (fonksiyon; pencere sabit zamanlı) ──
# Pencereyi olay zamanlarına göre kur: t0 = şimdi; olaylar 2026-09-23 → rapor zamanı 2026-09-23T16:00Z
S.append(rapor("k1", "'2026-09-23T16:00:00Z'::timestamptz"))
S.append(test(13, "rapor sayıları (bekçi hariç, pencere 24 sa)",
  "(select (rapor->'sayilar'->>'bounce')::int = 1 and (rapor->'sayilar'->>'sikayet')::int = 1 "
  "        and (rapor->'sayilar'->>'gonderilen')::int = 2 from k1)",
  "(select rapor->'sayilar' from k1)"))
S.append(test(14, "sorunlar: bounce + sikayet + bastirildi (e-old-1 pencere dışı)",
  "(select jsonb_agg(x->>'anahtar' order by x->>'anahtar') = '[\"e-cmp-1:sikayet\", \"e-hello-1:bastirildi\", \"e-lead-1:bounce\"]'::jsonb "
  "   from k1, jsonb_array_elements(rapor->'sorunlar') x where x->>'sinif' = 'eposta')",
  "(select rapor->'sorunlar' from k1)"))
S.append(test(15, "yeni_sorunlar = sorunlar (henüz hiçbiri bildirilmedi)",
  "(select jsonb_array_length(rapor->'yeni_sorunlar') = jsonb_array_length(rapor->'sorunlar') from k1)"))
# bekçi izi — akıştaki "Bekçi izi (events)" sorgusu: e-hello-1 ve e-lead-1 bildirildi
S.append("create temp table z1 as execute q_iz('bekci.uyari', '{\"anahtarlar\": [\"e-hello-1:bastirildi\", \"e-lead-1:bounce\"], \"resend_id\": \"e-bekci-1\"}', 'warn');")
S.append(rapor("k2", "'2026-09-23T16:00:00Z'::timestamptz"))
S.append(test(16, "bildirilen sorun bir daha YENİ sayılmaz; bildirilmeyen kalır",
  "(select jsonb_agg(x->>'anahtar') = '[\"e-cmp-1:sikayet\"]'::jsonb from k2, jsonb_array_elements(rapor->'yeni_sorunlar') x)",
  "(select rapor->'yeni_sorunlar' from k2)"))
S.append("create temp table z2 as execute q_iz('bekci.uyari_dustu', '{\"anahtarlar\": [\"e-cmp-1:sikayet\"], \"resend_id\": null}', 'critical');")
S.append(rapor("k3", "'2026-09-23T16:00:00Z'::timestamptz"))
S.append(test(17, "gönderilemeyen uyarı (uyari_dustu) bildirilmiş SAYILMAZ → yeniden denenir",
  "(select jsonb_array_length(rapor->'yeni_sorunlar') = 1 from k3)"))
# sessiz: gönderildi, 30 dk geçti, teslim olayı yok
S.append(olay("r13", "sv-10", "resend.email.sent", "e-ses-1", {"to": ["z@ornek.test"]}, "info", "2026-09-23T15:00:00Z"))
S.append(olay("r14", "sv-11", "resend.email.sent", "e-ses-2", {"to": ["z@ornek.test"]}, "info", "2026-09-23T15:50:00Z"))
S.append(rapor("k4", "'2026-09-23T16:00:00Z'::timestamptz"))
S.append(test(18, "30 dk'da teslim olayı gelmeyen 'sessiz' (10 dk'lık henüz değil)",
  "(select bool_or(x->>'anahtar' = 'e-ses-1:sessiz') and not bool_or(x->>'anahtar' like 'e-ses-2:%') "
  "   from k4, jsonb_array_elements(rapor->'sorunlar') x)",
  "(select rapor->'sorunlar' from k4)"))
# bekçinin kendi iletisi geri döndü → uyarı DOĞURMAZ, kanal kırık
S.append(olay("r15", "sv-12", "resend.email.sent", "e-bekci-2", {"to": ["yusuf@recla.app"], "kaynak": "bekci"}, "info", "2026-09-23T15:10:00Z"))
S.append(olay("r16", "sv-13", "resend.email.bounced", "e-bekci-2", {"to": ["yusuf@recla.app"], "kaynak": "bekci"}, "error", "2026-09-23T15:10:03Z"))
S.append(rapor("k5", "'2026-09-23T16:00:00Z'::timestamptz"))
S.append(test(19, "bekçi iletisinin bounce'u: sorunlarda YOK, kanal 'kirik' (döngü yok)",
  "(select not exists (select 1 from jsonb_array_elements(rapor->'sorunlar') x where x->>'email_id' = 'e-bekci-2') "
  "        and rapor->'kanal'->>'durum' = 'kirik' and (rapor->'kanal'->>'bekci_sorun')::int = 1 from k5)",
  "(select rapor->'kanal' from k5)"))
# e-posta dışı / tanınmayan olay (GTlPX3W1: beklenmeyen olay → yöneticiye)
S.append(olay("r17", "sv-14", "resend.suppression.added", "", {"to": ["hello@recla.app"], "detay": {"data": {"email": "hello@recla.app"}}}, "error", ""))
S.append(olay("r18", "sv-15", "resend.domain.created", "", {}, "info", ""))
S.append(rapor("k6"))
S.append(test(20, "suppression.added sorun sayılır (sinif olay), info düzeyli domain.created sayılmaz",
  "(select bool_or(x->>'anahtar' = 'olay:sv-14') and not bool_or(x->>'anahtar' = 'olay:sv-15') "
  "   from k6, jsonb_array_elements(rapor->'sorunlar') x)"))

# ── 21-24 · webhook doğrulayıcı (bizim kaydımız ↔ Resend olayları) ──
# 0080: ilk Resend olayından (fikstürlerde created_at = t0) ÖNCE yazılmış kayıt ölçülemez → kayıtlar t0 + 1 sa,
# rapor t0 + 3 sa (eşik 30 dk). 0077'de kayıtlar t0 − 2 sa, rapor t0 + 1 dk idi.
S.append("""insert into events (owner_id, type, payload, actor, severity, created_at) values
  (null, 'teshis.notified', '{"notify": {"sent": true, "provider_id": "e-yok-1"}}', 'system', 'info', (select t0 from _t0) + interval '1 hour'),
  (null, 'message.sent', '{"workflow": "mail-outbound", "provider_message_id": "e-ses-1"}', 'system', 'info', (select t0 from _t0) + interval '1 hour');""")
S.append(rapor("k7", "(select t0 from _t0) + interval '3 hours'"))
S.append(test(21, "bizim 2 kaydımızdan 1'inin olayı yok → webhook 'eksik' + sorun",
  "(select rapor->'webhook'->>'durum' = 'eksik' and (rapor->'webhook'->>'bizim_kayit')::int = 2 "
  "        and (rapor->'webhook'->>'resend_gormedi')::int = 1 "
  "        and exists (select 1 from jsonb_array_elements(rapor->'yeni_sorunlar') x where x->>'anahtar' = 'webhook:eksik') from k7)",
  "(select rapor->'webhook' from k7)"))
S.append("""insert into events (owner_id, type, payload, actor, severity, created_at) values
  (null, 'bekci.uyari', '{"anahtarlar": ["webhook:eksik"]}', 'cron', 'warn', (select t0 from _t0) + interval '2 hours');""")
S.append(rapor("k8", "(select t0 from _t0) + interval '3 hours'"))
S.append(test(22, "webhook uyarısı 24 saat içinde tekrarlanmaz",
  "(select not exists (select 1 from jsonb_array_elements(rapor->'yeni_sorunlar') x where x->>'anahtar' = 'webhook:eksik') "
  "        and exists (select 1 from jsonb_array_elements(rapor->'sorunlar') x where x->>'anahtar' = 'webhook:eksik') from k8)"))
S.append(rapor("k9", "(select t0 from _t0) + interval '26 hours'"))
S.append(test(23, "pencerede kayıt yoksa 'trafik_yok' (sessizlik kırık sayılmaz, uydurulmaz)",
  "(select rapor->'webhook'->>'durum' = 'trafik_yok' from k9)", "(select rapor->'webhook' from k9)"))
S.append("""insert into events (owner_id, type, payload, actor, severity, created_at) values
  (null, 'teshis.notified', '{"notify": {"sent": true, "provider_id": "e-yok-2"}}', 'system', 'info', (select t0 from _t0) + interval '30 hours');""")
S.append(rapor("k10", "(select t0 from _t0) + interval '32 hours'"))
S.append(test(24, "yalnız olayı gelmeyen kayıt varsa webhook 'kirik'",
  "(select rapor->'webhook'->>'durum' = 'kirik' from k10)", "(select rapor->'webhook' from k10)"))

# ── 25 · kanal sağlam: bekçi iletisi teslim ──
S.append("""insert into events (owner_id, type, payload, actor, severity, created_at) values
  (null, 'bekci.ozet', '{"anahtarlar": [], "resend_id": "e-bekci-3"}', 'cron', 'info', (select t0 from _t0) + interval '40 hours');""")
S.append(olay("r19", "sv-16", "resend.email.sent", "e-bekci-3", {"to": ["yusuf@recla.app"], "kaynak": "bekci"}, "info", ""))
S.append(olay("r20", "sv-17", "resend.email.delivered", "e-bekci-3", {"to": ["yusuf@recla.app"], "kaynak": "bekci"}, "info", ""))
S.append(rapor("k11", "(select t0 from _t0) + interval '41 hours'"))
S.append(test(25, "bekçinin son iletisi teslim → kanal 'saglam'",
  "(select rapor->'kanal'->>'durum' = 'saglam' and rapor->'kanal'->>'son_ileti_id' = 'e-bekci-3' from k11)",
  "(select rapor->'kanal' from k11)"))

# ── 26-28 · geriye dönük okuma (akıştaki iki sorgu) ──
S.append("create temp table g1 as execute q_gd_oku('01a0-a,01a0-b,01a0-c', 'd1');")
S.append("create temp table g2 as execute q_gd_iz('{\"email_id\": \"01a0-a\", \"deneme\": \"d1\", \"last_event\": \"suppressed\", \"hata\": null}', 'error');")
S.append("create temp table g3 as execute q_gd_iz('{\"email_id\": \"01a0-b\", \"deneme\": \"d1\", \"last_event\": null, \"hata\": \"restricted_api_key\"}', 'warn');")
S.append("create temp table g4 as execute q_gd_oku('01a0-a,01a0-b,01a0-c', 'd1');")
S.append("create temp table g5 as execute q_gd_oku('01a0-a,01a0-b,01a0-c', 'd2');")
S.append(test(26, "okunmamış: 3 → okunan (401 dahil) düşer → 1; yeni DENEME ile yeniden 3",
  "(select count(*) from g1) = 3 and (select array_agg(email_id) from g4) = array['01a0-c'] and (select count(*) from g5) = 3",
  "(select count(*) from g1) || '/' || (select count(*) from g4) || '/' || (select count(*) from g5)"))
S.append("create temp table g6 as execute q_gd_oku('', 'd1');")
S.append(test(27, "boş liste 0 satır (akış durur; sahte kimlik üretilmez)", "(select count(*) from g6) = 0"))
S.append(rapor("k12"))
S.append(test(28, "rapor geriye_donuk alanı: okunan 2 · hata 1 · suppressed 1",
  "(select (rapor->'geriye_donuk'->>'okunan')::int = 2 and (rapor->'geriye_donuk'->>'hata')::int = 1 "
  "        and (rapor->'geriye_donuk'->'son_olaylar'->>'suppressed')::int = 1 from k12)",
  "(select rapor->'geriye_donuk' from k12)"))

# ── 29-31 · Vault imzası (sır DB'de; n8n'e yalnız beklenen imza) ──
S.append(f"create temp table v0 as execute q_vault('msg_vault', '1700000000', {lit(base64.b64encode(GOVDE).decode())});")
S.append(test(29, "Vault yoksa NULL (akış $env yoluna düşer)", "(select beklenen is null from v0)"))
S.append("create schema if not exists vault;")
S.append("create table vault.decrypted_secrets (name text, decrypted_secret text, created_at timestamptz default now());")
S.append(f"insert into vault.decrypted_secrets (name, decrypted_secret) values ('resend_webhook_secret', {lit('whsec_' + SAHTE_SIR)});")
S.append(f"create temp table v1 as execute q_vault('msg_vault', '1700000000', {lit(base64.b64encode(GOVDE).decode())});")
S.append(f"create temp table v2 as execute q_vault('msg_vault', '1700000001', {lit(base64.b64encode(GOVDE).decode())});")
S.append(test(30, "Vault imzası == Python hmac (Türkçe/tırnaklı ham gövde); zaman değişince imza değişir",
  f"(select beklenen from v1) = {lit(BEKLENEN)} and (select beklenen from v2) <> {lit(BEKLENEN)}",
  "(select beklenen from v1)"))
S.append("delete from vault.decrypted_secrets;")
S.append(f"insert into vault.decrypted_secrets (name, decrypted_secret) values ('resend_webhook_secret', {lit('whsec_' + SVIX_SIR)});")
SVIX_GOVDE_B64 = base64.b64encode(b'{"test": 2432232314}').decode()
S.append(f"create temp table v3 as execute q_vault('msg_p5jXN8AQM9LWM0D4loKWxJek', '1614265330', {lit(SVIX_GOVDE_B64)});")
S.append(f"create temp table v4 as execute q_vault('', '1614265330', 'e30=');")
S.append(test(31, "Svix belgesinin yayımlanmış örneği DB'de de tutar; boş svix-id → NULL",
  f"(select beklenen from v3) = {lit(SVIX_BEKLENEN)} and (select beklenen is null from v4)",
  "(select beklenen from v3)"))

# ── 32 · yetki: anon/authenticated çağıramaz (imza üretmek = webhook sahteciliği) ──
S.append(test(32, "anon/authenticated: 3 fonksiyon + görünüm KAPALI",
  "not has_function_privilege('anon', 'resend_imza_beklenen(text,text,text)', 'execute') "
  "and not has_function_privilege('authenticated', 'resend_imza_beklenen(text,text,text)', 'execute') "
  "and not has_function_privilege('anon', 'resend_olay_yaz(text,text,text,jsonb,text,text)', 'execute') "
  "and not has_function_privilege('authenticated', 'resend_bekci_raporu(timestamptz,interval,interval)', 'execute') "
  "and not has_table_privilege('anon', 'resend_teslim', 'select') "
  "and not has_table_privilege('authenticated', 'resend_teslim', 'select')"))

# ── 33 · rapor, RLS'e tabi bir rolle çağrılsa da satırları görür (security definer) ──
# n8n'in bağlandığı rolün RLS'i atlayıp atlamadığı ölçülmedi; atlamasa rapor sessizce 0 derdi.
S.append("create role tb_rls_rol nologin;")
S.append("grant execute on function resend_bekci_raporu(timestamptz, interval, interval) to tb_rls_rol;")
S.append("set local role tb_rls_rol;")
S.append("create temp table k13 as select resend_bekci_raporu('2026-09-23T16:00:00Z'::timestamptz) as rapor;")
S.append("reset role;")
S.append(test(33, "RLS'e tabi rol (events yetkisi yok) raporu çağırınca da sayılar dolu",
  "(select (rapor->'sayilar'->>'bounce')::int = 1 and (rapor->'sayilar'->>'sikayet')::int = 1 from k13)",
  "(select rapor->'sayilar' from k13)"))

# ── 34 · 19 olay seçili (kullanıcı 24 Eyl gece panelde hepsini işaretledi; §3 8 olay diyordu) ──
# Yalnız opened/clicked/received/scheduled olayı gelen e-posta (ör. webhook'tan ÖNCE gönderilmiş, sonra
# açılmış) teslim durumuna girmemeli: girerse 'bekliyor' → 30 dk sonra yanlış "sessiz" uyarısı.
# Olayın kendisi events'te kalır (a0GjG6td "Log everything").
S.append(rapor("k14a", "'2026-09-23T16:00:00Z'::timestamptz"))
S.append(olay("r21", "sv-18", "resend.email.opened", "e-acik-1", {"to": ["eski@ornek.test"]}, "info", "2026-09-23T14:00:00Z"))
S.append(olay("r22", "sv-19", "resend.email.clicked", "e-acik-1", {"to": ["eski@ornek.test"]}, "info", "2026-09-23T14:05:00Z"))
S.append(olay("r23", "sv-20", "resend.email.received", "e-gelen-1", {"to": ["gelen@recla.app"]}, "info", "2026-09-23T14:00:00Z"))
S.append(olay("r24", "sv-21", "resend.email.scheduled", "e-plan-1", {"to": ["plan@ornek.test"]}, "info", "2026-09-23T14:00:00Z"))
S.append(rapor("k14b", "'2026-09-23T16:00:00Z'::timestamptz"))
S.append(test(34, "yalnız opened/clicked/received/scheduled gelen e-posta sorun ve sayı DOĞURMAZ; olay events'te kalır",
  "(select not exists (select 1 from jsonb_array_elements(rapor->'sorunlar') x "
  "                     where x->>'email_id' in ('e-acik-1', 'e-gelen-1', 'e-plan-1')) from k14b) "
  "and (select rapor->'sayilar' from k14b) = (select rapor->'sayilar' from k14a) "
  "and not exists (select 1 from resend_teslim where email_id in ('e-acik-1', 'e-gelen-1', 'e-plan-1')) "
  "and (select count(*) from events where type like 'resend.email.%' and payload->>'email_id' in ('e-acik-1', 'e-gelen-1', 'e-plan-1')) = 4",
  "(select jsonb_build_object('sorunlar', (select jsonb_agg(x->>'anahtar') from k14b, jsonb_array_elements(rapor->'sorunlar') x), "
  "                           'once', (select rapor->'sayilar' from k14a), 'sonra', (select rapor->'sayilar' from k14b)))"))

# ── 35-37 · AKIŞ ZİNCİRİ: düğümlerin KENDİ parametreleri → GERÇEK fonksiyonlar, AYNI sırayla ──
# Neden: 24 Eyl bağımsız sınama G1 · F4 · G2. Yukarıdaki testler q_vault/q_olay'a parametreyi ELLE veriyor;
# akıştaki queryReplacement'ta id↔ts (canlıda HER gerçek olay 401) ya da svixId→emailId / tip↔email_id yer
# değişse de yeşil kalıyorlardı.
NODE = shutil.which("node")
if not NODE:
    sys.exit("❌ node yok: akış zinciri (35-37) koşturulamaz — zinciri sınanmamış akış yeşil sayılmaz")
Z_TS = "1700000000"
def z_govde(tip, zaman):
    return json.dumps({"type": tip, "created_at": zaman,
                       "data": {"email_id": "e-zincir-1", "to": ["Lead@Ornek.test"], "subject": "Zincir",
                                "from": "Recla <sistem@bildirim.recla.app>"}}, ensure_ascii=False).encode()
Z_ISTEK = [("msg_zincir_v", GOVDE),                                                     # 35: Vault
           ("msg_zincir_s", z_govde("email.sent", "2026-09-24T08:00:00.000Z")),         # 36-37: sent
           ("msg_zincir_d", z_govde("email.delivered", "2026-09-24T08:00:05.000Z")),    #        delivered
           ("msg_zincir_d", z_govde("email.delivered", "2026-09-24T08:00:05.000Z"))]    #        Resend tekrar denemesi
Z_GIRDI = {"simdi_ms": int(Z_TS) * 1000, "env_sir": "whsec_" + SAHTE_SIR,
           "istekler": [{"id": i, "ts": Z_TS, "imza": svix(SAHTE_SIR, i, Z_TS, g), "govde_b64": base64.b64encode(g).decode()}
                        for i, g in Z_ISTEK]}
zp = subprocess.run([NODE, os.path.join(REPO, "supabase", "tests", "akis_zinciri.mjs")],
                    input=json.dumps(Z_GIRDI), capture_output=True, text=True)
if zp.returncode != 0:
    sys.exit("❌ akış zinciri (akis_zinciri.mjs) koşmadı:\n" + zp.stderr[-1500:])
Z = json.loads(zp.stdout)


def deger(v):
    return "null" if v is None else lit(v)


def z_dizi(z, alan, n):
    return ", ".join(deger(x) for x in (z[alan] or [None] * n))


S.append("delete from vault.decrypted_secrets;")
S.append(f"insert into vault.decrypted_secrets (name, decrypted_secret) values ('resend_webhook_secret', {lit('whsec_' + SAHTE_SIR)});")
S.append(f"create temp table zv as execute q_vault({z_dizi(Z[0], 'vault', 3)});")
S.append(test(35, "zincir · Vault: akışın KENDİ parametreleri (Kapı 1 + queryReplacement) → DB imzası == svix-signature başlığı",
  f"(select beklenen from zv) = {lit(Z_GIRDI['istekler'][0]['imza'])}",
  f"coalesce((select beklenen from zv), 'NULL') || ' · düğümün parametreleri: ' || {lit(json.dumps(Z[0], ensure_ascii=False)[:220])}"))

S.append("insert into messages (owner_id, lead_id, direction, content, status, provider_message_id, sent_at) "
         "select owner_id, lead_id, 'out', 'zincir', 'sent', 'e-zincir-1', now() - interval '1 hour' from _ctx;")
# Olay kaydı düğümünün parametresi fonksiyonu hataya düşürürse (ör. tip yerine e-posta kimliği) betik durmaz:
# o EXECUTE geri alınır, tablosu oluşmaz, 36-37 "HATA: relation … does not exist" ile KIRMIZI yazılır.
S.append(r"\set ON_ERROR_STOP off")
S.append(r"\set ON_ERROR_ROLLBACK on")
for ad, z in (("zo1", Z[1]), ("zo2", Z[2]), ("zo3", Z[3])):
    if z["olay"] is not None:
        S.append(f"create temp table {ad} as execute q_olay({z_dizi(z, 'olay', 6)});")
S.append(r"\set ON_ERROR_ROLLBACK off")
S.append(r"\set ON_ERROR_STOP on")
Z_DETAY = ("(select jsonb_agg(x) from (select 'zo1' as t, * from zo1 union all select 'zo2', * from zo2 "
           "union all select 'zo3', * from zo3) x)::text || ' · kapılar: ' || "
           + lit(json.dumps([[z["k1_ok"], z["k2_ok"], z["k2_reason"]] for z in Z[1:]])))
S.append(test(36, "zincir · Olay kaydı: aynı e-postanın sent'i ve delivered'ı (farklı svix-id) İKİSİ DE yeni; aynı svix-id tekrar denemesi yazmaz; delivered_at yazılır",
  "(select yeni from zo1) and (select yeni from zo2) and not (select yeni from zo3) "
  "and (select event_id from zo3) = (select event_id from zo2) "
  "and (select teslim_isaretlendi from zo2) "
  "and (select delivered_at = '2026-09-24T08:00:05Z'::timestamptz from messages where provider_message_id = 'e-zincir-1')",
  Z_DETAY))
S.append(test(37, "zincir · events satırı: tip · svix_id · email_id · olay zamanı doğru yerde, mesaja bağlı",
  "(select count(*) from events where type like 'resend.%' and payload->>'email_id' = 'e-zincir-1') = 2 "
  "and (select type = 'resend.email.sent' and payload->>'svix_id' = 'msg_zincir_s' and severity = 'info' "
  "        and (payload->>'olay_zamani')::timestamptz = '2026-09-24T08:00:00Z'::timestamptz "
  "        and payload->>'subject' = 'Zincir' from events where id = (select event_id from zo1)) "
  "and (select type = 'resend.email.delivered' and payload->>'svix_id' = 'msg_zincir_d' "
  "        and ref_id = (select id from messages where provider_message_id = 'e-zincir-1') "
  "        from events where id = (select event_id from zo2))",
  "(select jsonb_agg(jsonb_build_object('type', type, 'svix', payload->>'svix_id', 'email', payload->>'email_id', 'ref', ref_id)) "
  "   from events where type like 'resend.%' and (payload->>'email_id' = 'e-zincir-1' or payload->>'svix_id' like 'msg_zincir%' "
  "                                               or payload->>'svix_id' = 'e-zincir-1'))"))

# ── 38-40 · durum önceliği ve gecikme (24 Eyl bağımsız sınama D4 · D5 · D6: delivery_delayed fikstürü YOKTU) ──
# 0077'deki yorum sırası: sikayet > bounce > bastirildi > basarisiz > teslim > gecikmede > bekliyor.
# Her KOMŞU çift için bir e-posta (hepsinde önce sent): komşu çiftlerin hepsi tutarsa CASE sırası yorumdakinin aynısıdır.
# Severity akıştaki parse düğümünün ürettiğidir (n8n-yapi.test.mjs SEV tablosu): delivery_delayed = warn.
D_SEV = {"sent": "info", "delivered": "info", "delivery_delayed": "warn", "bounced": "error",
         "complained": "error", "failed": "error", "suppressed": "error"}
D_SIRA = [("complained", "sikayet"), ("bounced", "bounce"), ("suppressed", "bastirildi"), ("failed", "basarisiz"),
          ("delivered", "teslim"), ("delivery_delayed", "gecikmede"), ("sent", "bekliyor")]
D_BEKLENEN = {}
for i in range(len(D_SIRA)):
    eid = f"e-onc-{i + 1}"
    olaylar = ["sent"] + [o for o, _ in D_SIRA[i:i + 2] if o != "sent"]
    for j, o in enumerate(olaylar):
        S.append(olay(f"d{i + 1}_{j}", f"sv-onc-{i + 1}-{j}", "resend.email." + o, eid, {"to": [f"onc{i + 1}@ornek.test"]}, D_SEV[o], ""))
    D_BEKLENEN[eid] = D_SIRA[i][1]
# e-onc-5 = sent + delivered + delivery_delayed → teslim · e-onc-6 = sent + delivery_delayed → gecikmede
S.append(test(38, "durum önceliği (0077 yorumu): sikayet > bounce > bastirildi > basarisiz > teslim > gecikmede > bekliyor — her komşu çift",
  f"(select jsonb_object_agg(email_id, durum) from resend_teslim where email_id like 'e-onc-%') = {lit(json.dumps(D_BEKLENEN))}::jsonb",
  "(select jsonb_object_agg(email_id, durum) from resend_teslim where email_id like 'e-onc-%')"))
S.append(rapor("kd"))
S.append(test(39, "gecikmede e-posta sorun sayılır ve bildirilir (sessiz geçmez)",
  "(select exists (select 1 from jsonb_array_elements(rapor->'sorunlar') x "
  "                where x->>'anahtar' = 'e-onc-6:gecikmede' and x->>'sinif' = 'eposta' and x->>'tur' = 'gecikmede') "
  "        and exists (select 1 from jsonb_array_elements(rapor->'yeni_sorunlar') x where x->>'anahtar' = 'e-onc-6:gecikmede') "
  "        and (rapor->'sayilar'->>'gecikmede')::int >= 1 from kd)",
  "(select jsonb_build_object('sorunlar', (select jsonb_agg(x->>'anahtar') from jsonb_array_elements(rapor->'sorunlar') x), "
  "                           'gecikmede', rapor->'sayilar'->'gecikmede') from kd)"))
S.append(test(40, "aynı gecikme TEK sorun (olay:svix olarak ikinci kez sayılmaz); gecikip teslim edilen sorun değil",
  "(select (select count(*) from jsonb_array_elements(rapor->'sorunlar') x where x->>'email_id' = 'e-onc-6') = 1 "
  "        and not exists (select 1 from jsonb_array_elements(rapor->'sorunlar') x where x->>'tur' = 'email.delivery_delayed') "
  "        and not exists (select 1 from jsonb_array_elements(rapor->'sorunlar') x where x->>'email_id' = 'e-onc-5') from kd)",
  "(select jsonb_agg(x->>'anahtar') from kd, jsonb_array_elements(rapor->'sorunlar') x "
  "   where x->>'email_id' in ('e-onc-5', 'e-onc-6') or x->>'tur' = 'email.delivery_delayed')"))

# ── 41-44 · 25 Eyl 04:00 ilk canlı koşu (n8n yürütme 621) · iki yanlış alarm (0080; 0077 ile KIRMIZI 5 = 41-44 + 21, 21 yeni fikstürde t0'daki bekci.uyari'yi de sayar) ──
# Canlı ölçüm (Robotlar/site/kayit/*-bekci-yanlis-alarm/OLGULAR.md): 3 × domain.updated (warn, DNS doğrulama)
# "teslim sorunu" sayıldı; "webhook kırık" tek kaydı (teshis.notified 14:35Z, send.recla.app) webhook'un ilk
# olayından (18:10:31Z domain.created) ÖNCEYDİ; aynı pencerede 3 e-postanın sent+delivered olayı gelmişti.
# Zaman tabanı B1 = t0 − 200 sa: bu fikstürler events'teki EN ESKİ resend.* satırları (ilk olay kuralı burada ölçülür).
B1 = "((select t0 from _t0) - interval '200 hours')"
def canli(tip, svix, sev, dk_once, payload, email_id=None):
    p = dict(payload); p["svix_id"] = svix; p["email_id"] = email_id
    return (f"insert into events (owner_id, type, payload, actor, severity, created_at) values "
            f"(null, {lit(tip)}, {lit(json.dumps(p, ensure_ascii=False))}::jsonb, 'system', {lit(sev)}, {B1} - interval '{dk_once} minutes');")
def bizim_kayit(rid, dk_once):
    return (f"insert into events (owner_id, type, payload, actor, severity, created_at) values "
            f"(null, 'teshis.notified', '{{\"workflow\": \"teshis-formu\", \"notify\": {{\"sent\": true, \"provider_id\": \"{rid}\"}}}}', "
            f"'system', 'info', {B1} - interval '{dk_once} minutes');")
DNS = {"to": [], "from": None, "subject": None, "kaynak": None, "tags": {}, "detay": {"data": {"name": "bildirim.recla.app", "region": "eu-west-1", "status": "pending"}}}
S.append(bizim_kayit("e-once-1", 630))                                        # 14:35Z: webhook'tan 3,5 sa önce, başka alan
S.append(canli("resend.domain.created", "sv-b1-dc", "info", 420, DNS))         # 18:10:31Z: webhook'un İLK olayı
S.append(canli("resend.domain.updated", "sv-b1-du1", "warn", 418, DNS))        # 18:11:23Z
S.append(canli("resend.domain.updated", "sv-b1-du2", "warn", 417, DNS))        # 18:12:19Z
S.append(canli("resend.domain.updated", "sv-b1-du3", "warn", 414, DNS))        # 18:15:31Z
S.append(rapor("k41", B1))
S.append(test(41, "25 Eyl 04:00: 3 × domain.updated (warn, bilinen tip) sorun DEĞİL; ilk olaydan önceki kayıt ölçülemez → webhook 'trafik_yok', sorun 0 (0077: 4 sorun + kırık)",
  "(select jsonb_array_length(rapor->'sorunlar') = 0 and jsonb_array_length(rapor->'yeni_sorunlar') = 0 "
  "        and rapor->'webhook'->>'durum' = 'trafik_yok' and (rapor->'webhook'->>'bizim_kayit')::int = 0 from k41)",
  "(select jsonb_build_object('sorunlar', (select jsonb_agg(x->>'anahtar') from jsonb_array_elements(rapor->'sorunlar') x), 'webhook', rapor->'webhook') from k41)"))
# ilk olaydan SONRA gönderilen e-postanın olayı geldi (Deneme A/B: sent + delivered) → webhook sağlıklı, sorun yine 0
S.append(bizim_kayit("e-sonra-1", 40))
EP = {"to": ["hello@recla.app"], "from": "Recla Bildirim <sistem@bildirim.recla.app>", "subject": "Deneme", "kaynak": None, "tags": {}, "detay": {}}
S.append(canli("resend.email.sent", "sv-b1-s1", "info", 40, EP, "e-sonra-1"))
S.append(canli("resend.email.delivered", "sv-b1-d1", "info", 39, EP, "e-sonra-1"))
S.append(rapor("k42", B1))
S.append(test(42, "ilk olaydan sonraki kaydın olayı geldi → webhook 'saglikli' (bizim 1 · gelmeyen 0); teslim 1; sorun 0 → bekçi sessiz",
  "(select rapor->'webhook'->>'durum' = 'saglikli' and (rapor->'webhook'->>'bizim_kayit')::int = 1 "
  "        and (rapor->'webhook'->>'resend_gormedi')::int = 0 and (rapor->'sayilar'->>'teslim')::int = 1 "
  "        and jsonb_array_length(rapor->'sorunlar') = 0 from k42)",
  "(select jsonb_build_object('webhook', rapor->'webhook', 'sayilar', rapor->'sayilar', 'sorunlar', rapor->'sorunlar') from k42)"))
# gerçek bounce → tam 1 sorun (e-posta sınıfı), webhook hâlâ sağlıklı
BP = {"to": ["z@ornek.test"], "from": "Recla Bildirim <sistem@bildirim.recla.app>", "subject": "Deneme", "kaynak": None, "tags": {},
      "detay": {"bounce": {"type": "Permanent", "subType": "General", "message": "550 no such user"}}}
S.append(canli("resend.email.sent", "sv-b1-s2", "info", 50, {**BP, "detay": {}}, "e-bounce-1"))
S.append(canli("resend.email.bounced", "sv-b1-b2", "error", 49, BP, "e-bounce-1"))
S.append(rapor("k43", B1))
S.append(test(43, "gerçek bounce → tam 1 sorun ('e-bounce-1:bounce', sınıf eposta), webhook 'saglikli' kalır",
  "(select jsonb_array_length(rapor->'sorunlar') = 1 "
  "        and (select x->>'anahtar' = 'e-bounce-1:bounce' and x->>'sinif' = 'eposta' from jsonb_array_elements(rapor->'sorunlar') x) "
  "        and (rapor->'sayilar'->>'bounce')::int = 1 and rapor->'webhook'->>'durum' = 'saglikli' from k43)",
  "(select jsonb_build_object('sorunlar', (select jsonb_agg(x->>'anahtar') from jsonb_array_elements(rapor->'sorunlar') x), 'webhook', rapor->'webhook') from k43)"))
# e-posta dışı olayda sorun tanımı: tanınmayan tip (ham_tip) ve error düzeyli bilinen tip sorun; warn/info düzeyli bilinen tip değil
B2 = "((select t0 from _t0) - interval '100 hours')"
def olay_b2(tip, svix, sev, detay):
    p = {"to": [], "from": None, "subject": None, "kaynak": None, "tags": {}, "detay": detay, "svix_id": svix, "email_id": None}
    return (f"insert into events (owner_id, type, payload, actor, severity, created_at) values "
            f"(null, {lit(tip)}, {lit(json.dumps(p, ensure_ascii=False))}::jsonb, 'system', {lit(sev)}, {B2} - interval '60 minutes');")
S.append(olay_b2("resend.email.yeni_tip", "sv-b2-ht", "warn", {"ham_tip": "email.yeni_tip"}))     # parse: tanınmayan → warn + ham_tip
S.append(olay_b2("resend.domain.deleted", "sv-b2-dd", "error", {"data": {"name": "bildirim.recla.app"}}))
S.append(olay_b2("resend.domain.updated", "sv-b2-du", "warn", {"data": {"name": "bildirim.recla.app", "status": "verified"}}))
S.append(olay_b2("resend.contact.updated", "sv-b2-cu", "info", {"data": {}}))
S.append(rapor("k44", B2))
S.append(test(44, "e-posta dışı olay: tanınmayan tip (ham_tip, warn) ve error düzeyli bilinen tip (domain.deleted) sorun; warn/info düzeyli bilinen tip (domain.updated · contact.updated) değil",
  "(select jsonb_agg(x->>'anahtar' order by x->>'anahtar') = '[\"olay:sv-b2-dd\", \"olay:sv-b2-ht\"]'::jsonb "
  "   from k44, jsonb_array_elements(rapor->'sorunlar') x)",
  "(select jsonb_agg(x->>'anahtar') from k44, jsonb_array_elements(rapor->'sorunlar') x)"))

S.append(r"\echo '__TB_BAS__'")
S.append("select 'TB|' || no || '|' || gecti || '|' || ad || '|' || coalesce(detay, '') from _tb order by no;")
S.append(r"\echo '__TB_SON__'")
S.append("rollback;")

sql = "\n".join(S) + "\n"
p = subprocess.run(["psql", *HOST, "-d", DB, "-X", "-q", "-At", "-v", "ON_ERROR_STOP=1"],
                   input=sql, capture_output=True, text=True)
if p.returncode != 0:
    print("❌ sınama betiği koşmadı (kurulum/PREPARE hatası):")
    print("\n".join(l for l in p.stderr.splitlines() if l.strip())[:2000])
    sys.exit(1)

satirlar = [l for l in p.stdout.splitlines() if l.startswith("TB|")]
print("=" * 78)
print(f"TESLİM BEKÇİSİ SINAMASI — {len(satirlar)} test · şema: {DB} · SQL akış dosyalarından birebir")
print("=" * 78)
kirmizi = 0
for l in satirlar:
    _, no, gecti, ad, detay = l.split("|", 4)
    ok = gecti == "true"
    kirmizi += 0 if ok else 1
    print(f" {'✅' if ok else '❌'} {int(no):2d} {ad}" + ("" if ok else f"\n      → {detay[:300]}"))
if kirmizi:
    hatalar = [l for l in p.stderr.splitlines() if "ERROR" in l]
    if hatalar:
        print("   psql hataları (geri alınan EXECUTE'lar):")
        for l in hatalar[:6]:
            print("     " + l[:200])
print("─" * 78)
print(f"YEŞİL: {len(satirlar) - kirmizi}   KIRMIZI: {kirmizi}   TOPLAM: {len(satirlar)}")
sys.exit(1 if kirmizi or not satirlar else 0)
