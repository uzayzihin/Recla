#!/usr/bin/env python3
"""
Recla — KİMLİKSİZ WEBHOOK ONARIMI SINAMASI  (0079 + üç n8n akışının SQL'i, gerçek satırlarla)
==========================================================================================
Kaynak: $/Bilinc/recla/kararlar-24eyl/RECLA-POSTGRES-KOPUK.md §4 E (24 Eyl). n8n_sql_denetimi.py
sorguları yalnız PLANLAR; bu betik akışlardaki SQL'i DOSYADAN okur ve gerçek satırlarla ÇALIŞTIRIR:

  ig-inbound.json        İmza sırrı: Vault (beklenen imza) · Meta doğrulama: Vault (fail-closed)
  _eski/wa-command-panel.json  Owner match (from_wa) · Top 10 lead · Pending batch sayısı  (emekli akış; SQL yine sınanır)
  lead-search.json       Owner + meta.api_keys oku

Tek transaction: kurulum → PREPARE (akıştaki metin, birebir) → EXECUTE (n8n'in $1..$n'i gibi) →
her test kendi DO bloğunda → rapor → ROLLBACK. Veritabanında iz kalmaz.
Meta imzası Python hmac ile karşılaştırılır: "sha256=" + hex(HMAC-SHA256(App Secret, HAM gövde))
(developers.facebook.com/docs/graph-api/webhooks/getting-started, 24 Eyl okundu) [TÜRETİLDİ: derslerde yok].
Enjeksiyon örnekleri parametre olarak geçer; sorgu metni hiçbir girdide değişmez.

  python3 meta_imza_sinama.py <veritabani>
  PGHOST_ARG="-h 127.0.0.1 -p 5499 -U postgres"   (calistir.sh ile aynı değişken)

Çıkış kodu 0 = hepsi yeşil.
"""
import base64, hashlib, hmac, json, os, shlex, subprocess, sys

DB = sys.argv[1] if len(sys.argv) > 1 else "recla_test"
REPO = os.environ.get("RECLA_REPO", os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..")))
HOST = shlex.split(os.environ.get("PGHOST_ARG", "-h /var/run/postgresql -U postgres"))


def sorgu(dosya, dugum):
    wf = json.load(open(os.path.join(REPO, "n8n-workflows", dosya), encoding="utf-8"))
    n = next((x for x in wf["nodes"] if x["name"] == dugum), None)
    if n is None:
        sys.exit(f"❌ {dosya}: '{dugum}' düğümü yok")
    q = n["parameters"]["query"].strip().rstrip(";")
    if "{{" in q:
        sys.exit(f"❌ {dosya}: '{dugum}' sorgusunda {{{{ }}}} var — gömülü ifade PREPARE edilemez")
    return q


def lit(v):
    """SQL metin literali (tek tırnak kaçışlı)."""
    return "'" + str(v).replace("'", "''") + "'"


def meta_imza(sir, govde):
    return "sha256=" + hmac.new(sir.encode("utf-8"), govde, hashlib.sha256).hexdigest()


def b64(b):
    return base64.b64encode(b).decode()


# ── Vault için sahte sırlar (yalnız bu sınamada; hiçbir yere yazılmaz, ROLLBACK) ─────────
SIR = hashlib.sha256(b"meta-imza-sahte-app-secret").hexdigest()[:32]   # Meta App Secret biçimi: 32 hex
SIR_YENI = hashlib.sha256(b"meta-imza-sahte-app-secret-yeni").hexdigest()[:32]
JETON = "recla-dogrulama-jetonu-ş"
# Meta gövdeyi kaçışlı unicode ile gönderir ve imzalar; ham baytlar imzalanır (yeniden stringify değil)
GOVDE = b'{"object":"instagram","entry":[{"id":"17841400000000001","messaging":[{"sender":{"id":"17841400000000000"},"message":{"text":"Beni listeden \\u00e7\\u0131kar","mid":"m1"}}]}]}'
GOVDE_TR = json.dumps({"text": "şükrü – \"tırnak\" ğüşiöç"}, ensure_ascii=False).encode()
assert meta_imza(SIR, GOVDE) != meta_imza(SIR, json.dumps(json.loads(GOVDE)).encode()), "örnek anlamlı: stringify imzayı değiştirir"

Q = {
    "vault":   sorgu("ig-inbound.json", "İmza sırrı: Vault (beklenen imza)"),
    "dog":     sorgu("ig-inbound.json", "Meta doğrulama: Vault (fail-closed)"),
    "owa":     sorgu("_eski/wa-command-panel.json", "Owner match (from_wa)"),
    "top":     sorgu("_eski/wa-command-panel.json", "Top 10 lead"),
    "bekleyen": sorgu("_eski/wa-command-panel.json", "Pending batch sayısı"),
    "lsown":   sorgu("lead-search.json", "Owner + meta.api_keys oku"),
}
ENJ = "' OR '1'='1"


def test(no, ad, kosul_sql, detay_sql="null"):
    return f"""
do $t$ declare v_ok boolean; v_d text;
begin
  v_ok := ({kosul_sql});
  v_d := ({detay_sql})::text;
  insert into _mt values ({no}, {lit(ad)}, coalesce(v_ok, false), v_d);
exception when others then
  insert into _mt values ({no}, {lit(ad)}, false, 'HATA: ' || left(sqlerrm, 160));
end $t$;"""


S = [r"\set ON_ERROR_STOP on", r"\pset pager off", "begin;",
     "create temp table _mt (no int, ad text, gecti boolean, detay text);"]
for k, v in Q.items():
    S.append(f"prepare q_{k} as {v};")

# ── 1-2 · Vault YOKKEN: imza NULL, jeton false (kapalı arıza; Kapı 2 → 500, GET → 403) ──
S.append("drop table if exists vault.decrypted_secrets;")
S.append(f"create temp table v0 as execute q_vault({lit(b64(GOVDE))});")
S.append(f"create temp table d0 as execute q_dog('subscribe', {lit(JETON)});")
S.append(test(1, "Vault yok → beklenen imza NULL (Kapı 2 secret_not_configured 500)", "(select beklenen is null from v0)", "(select beklenen from v0)"))
S.append(test(2, "Vault yok → GET doğrulaması false (403), $env'e düşmez", "(select verify_ok = false from d0)", "(select verify_ok from d0)"))

# ── Vault kurulumu (Supabase'te vault.decrypted_secrets görünümü; burada aynı sütunlarla tablo) ──
S.append("create schema if not exists vault;")
S.append("create table vault.decrypted_secrets (name text, decrypted_secret text, created_at timestamptz default now());")
S.append(f"create temp table v1 as execute q_vault({lit(b64(GOVDE))});")  # tablo var, sır yok
S.append(test(3, "Vault var ama meta_app_secret yok → NULL", "(select beklenen is null from v1)"))
S.append(f"insert into vault.decrypted_secrets (name, decrypted_secret) values ('meta_app_secret', {lit(SIR)}), ('resend_webhook_secret', 'whsec_baska');")
S.append(f"create temp table v2 as execute q_vault({lit(b64(GOVDE))});")
S.append(f"create temp table v3 as execute q_vault({lit(b64(GOVDE_TR))});")
S.append(f"create temp table v4 as execute q_vault({lit(b64(GOVDE.replace(b'm1', b'm2')))});")
S.append(f"create temp table v5 as execute q_vault({lit(b64(json.dumps(json.loads(GOVDE)).encode()))});")
S.append("create temp table v6 as execute q_vault(null);")
S.append(test(4, "Meta imzası == Python hmac (kaçışlı unicode ham gövde)", f"(select beklenen = {lit(meta_imza(SIR, GOVDE))} from v2)", "(select beklenen from v2)"))
S.append(test(5, "Meta imzası == Python hmac (UTF-8 Türkçe/tırnaklı ham gövde)", f"(select beklenen = {lit(meta_imza(SIR, GOVDE_TR))} from v3)", "(select beklenen from v3)"))
S.append(test(6, "gövde 1 bayt değişince imza değişir", f"(select beklenen = {lit(meta_imza(SIR, GOVDE.replace(b'm1', b'm2')))} and beklenen <> (select beklenen from v2) from v4)"))
S.append(test(7, "parse edilip yeniden stringify edilen gövde FARKLI imza verir (ham gövde şart)", "(select beklenen <> (select beklenen from v2) from v5)"))
S.append(test(8, "gövde NULL → NULL (raw body yoksa imza üretilmez)", "(select beklenen is null from v6)"))
S.append(test(9, "biçim: sha256= + 64 küçük hex (Kapı 2 düzenli ifadesi)", "(select beklenen ~ '^sha256=[0-9a-f]{64}$' from v2)"))
# sır döndürüldü: en yenisi geçerli (0077 ile aynı: order by created_at desc)
S.append(f"insert into vault.decrypted_secrets (name, decrypted_secret, created_at) values ('meta_app_secret', {lit(SIR_YENI)}, now() + interval '1 second');")
S.append(f"create temp table v7 as execute q_vault({lit(b64(GOVDE))});")
S.append(test(10, "sır döndürülünce en yeni Vault kaydı geçerli", f"(select beklenen = {lit(meta_imza(SIR_YENI, GOVDE))} from v7)"))
S.append("delete from vault.decrypted_secrets where name = 'meta_app_secret';")
S.append("insert into vault.decrypted_secrets (name, decrypted_secret) values ('meta_app_secret', '');")
S.append(f"create temp table v8 as execute q_vault({lit(b64(GOVDE))});")
S.append(test(11, "boş sır → NULL (boş anahtarla imza üretilmez)", "(select beklenen is null from v8)"))

# ── GET doğrulama jetonu ──
S.append(f"insert into vault.decrypted_secrets (name, decrypted_secret) values ('meta_webhook_verify_token', {lit(JETON)});")
for ad, mod, jeton in [("d1", "subscribe", JETON), ("d2", "subscribe", "yanlis"), ("d3", "unsubscribe", JETON),
                       ("d4", "subscribe", ""), ("d5", "subscribe", ENJ), ("d6", "", JETON), ("d7", "subscribe", JETON + " ")]:
    S.append(f"create temp table {ad} as execute q_dog({lit(mod)}, {lit(jeton)});")
S.append(test(12, "doğru mod + doğru jeton → true", "(select verify_ok from d1)"))
S.append(test(13, "yanlış jeton · yanlış mod · boş jeton · boş mod · sondaki boşluk → false",
              "(select bool_and(v = false) from (select verify_ok v from d2 union all select verify_ok from d3 union all select verify_ok from d4 "
              "union all select verify_ok from d6 union all select verify_ok from d7) x)"))
S.append(test(14, "jetonda enjeksiyon (' OR '1'='1) → false, sorgu metni değişmez", "(select verify_ok = false from d5)"))

# ── yetki: anon/authenticated RPC ile çağıramaz (imza kâhini olmaz) ──
S.append(test(15, "anon/authenticated: iki 0079 fonksiyonu KAPALI · service_role AÇIK",
              "not has_function_privilege('anon', 'meta_imza_beklenen(text)', 'execute') "
              "and not has_function_privilege('authenticated', 'meta_imza_beklenen(text)', 'execute') "
              "and not has_function_privilege('anon', 'meta_webhook_jetonu_dogru(text)', 'execute') "
              "and not has_function_privilege('authenticated', 'meta_webhook_jetonu_dogru(text)', 'execute') "
              "and has_function_privilege('service_role', 'meta_imza_beklenen(text)', 'execute') "
              "and has_function_privilege('service_role', 'meta_webhook_jetonu_dogru(text)', 'execute')"))

# ── wa-command-panel: gerçek satırlarla ──
S.append("""
create temp table _ctx as
with o as (insert into owners (business_name, plan, wa_phone, meta) values ('__MT__ Komut Paneli', 'pro', '+905321234567', '{}'::jsonb) returning id),
     o2 as (insert into owners (business_name, plan, wa_phone) values ('__MT__ Başka', 'pro', '+905559998877') returning id),
     l as (insert into leads (owner_id, business_name, score, status, created_at)
           select id, x.ad, x.skor, 'discovered', now() - x.yas
             from o, (values ('__MT__ 10 saat', 50, interval '10 hours'),
                             ('__MT__ 3 gün', 90, interval '3 days'),
                             ('__MT__ 10 gün', 70, interval '10 days')) x(ad, skor, yas)
           returning id),
     l2 as (insert into leads (owner_id, business_name, score, status) select id, '__MT__ başkasının', 99, 'discovered' from o2 returning id),
     b as (insert into batches (owner_id, status) select id, s::batch_status from o, (values ('awaiting_approval'), ('awaiting_approval'), ('draft')) v(s) returning id)
select (select id from o) as owner_id, (select id from o2) as owner2_id;""")
S.append(r"select owner_id as oid from _ctx \gset")  # EXECUTE parametresinde alt sorgu olmaz → psql değişkeni
S.append("create temp table w1 as execute q_owa('905321234567');")
S.append(f"create temp table w2 as execute q_owa({lit(ENJ)});")
S.append("create temp table w3 as execute q_owa('');")
S.append("create temp table t1 as execute q_top(:'oid', 1);")
S.append("create temp table t7 as execute q_top(:'oid', 7);")
S.append("create temp table t0 as execute q_top(:'oid', 0);")
S.append("create temp table p1 as execute q_bekleyen(:'oid');")
S.append(test(16, "Owner match: from_wa '905321234567' → '+905321234567' owner'ı (tek satır)",
              "(select count(*) = 1 and bool_and(id = (select owner_id from _ctx)) from w1)"))
S.append(test(17, "Owner match: enjeksiyonlu from_wa → 0 satır (eski gömülü hâl: sınama 25)",
              "(select count(*) = 0 from w2) and (select count(*) = 0 from w3)"))
S.append(test(18, "Top 10: 1 gün → yalnız 10 saatlik lead", "(select array_agg(business_name order by score desc) = array['__MT__ 10 saat'] from t1)",
              "(select array_agg(business_name) from t1)"))
S.append(test(19, "Top 10: 7 gün → 2 lead, skora göre", "(select array_agg(business_name order by score desc) = array['__MT__ 3 gün', '__MT__ 10 saat'] from t7)"))
S.append(test(20, "Top 10: 0 → süzgeç yok (3 lead), başka owner'ın lead'i YOK",
              "(select count(*) = 3 and bool_and(business_name <> '__MT__ başkasının') from t0)"))
S.append(test(21, "Pending batch: yalnız awaiting_approval sayılır (2)", "(select pending = 2 from p1)", "(select pending from p1)"))
# Hata beklenen çağrılar: savepoint + psql'in SQLSTATE değişkeni (rollback'ten ÖNCE yakalanır)
def hata_bekle(no, ad, cagri, beklenen="22P02"):
    return [f"savepoint s{no};", r"\set ON_ERROR_STOP off", cagri + ";", f"\\set h{no} :SQLSTATE",
            r"\set ON_ERROR_STOP on", f"rollback to savepoint s{no};",
            f"insert into _mt values ({no}, {lit(ad)}, :'h{no}' = {lit(beklenen)}, :'h{no}');"]


S += hata_bekle(22, "Top 10: gün yerine eski SQL parçası verilirse tür hatası (metin SQL'e girmez)",
                "execute q_top(:'oid', " + lit("AND created_at > NOW() - INTERVAL '1 day'") + ")")

# ── lead-search: Owner okuma ──
S.append("update owners set meta = '{\"api_keys\":{\"google_places\":\"AIza-sahte\"}}'::jsonb where id = (select owner_id from _ctx);")
S.append("create temp table s1 as execute q_lsown(:'oid');")
S.append(test(23, "lead-search Owner: $1::uuid ile tek owner + meta.api_keys", "(select count(*) = 1 and bool_and(meta->'api_keys'->>'google_places' = 'AIza-sahte') from s1)"))
S += hata_bekle(24, "lead-search Owner: enjeksiyonlu owner_id uuid cast'inde düşer (Kapı 400 ile önünü keser)",
                "execute q_lsown(" + lit("00000000-0000-0000-0000-000000000000'::uuid OR true --") + ")")

# ── ESKİ HÂL (kırmızı örnek, SQL düzeyinde): canlıdaki sürümlerin SQL'i (RECLA-POSTGRES-KOPUK.md §2: depo = canlı),
# n8n'in {{ }} yerleştirmesi gibi METİN olarak doldurulur. Açık gerçekse bu iki test "açık vardı" der.
ESKI_OWA = "SELECT id, business_name, meta, plan FROM owners WHERE replace(wa_phone, '+', '') = '{{ $json.from_wa }}' LIMIT 1"
ESKI_LS = "SELECT id, meta FROM owners WHERE id = '{{ $json.body.owner_id }}'::uuid"
S.append("create temp table e1 as " + ESKI_OWA.replace("{{ $json.from_wa }}", "0' OR '1'='1") + ";")
S.append("create temp table e2 as " + ESKI_LS.replace("{{ $json.body.owner_id }}", "00000000-0000-0000-0000-000000000000'::uuid OR true --") + "\n;")
S.append(test(25, "ESKİ wa-command Owner match: kimsenin olmayan gönderen + enjeksiyon → bir owner'ın satırı döner (açık gerçekti)",
              "(select count(*) = 1 from e1)", "(select business_name from e1)"))
S.append(test(26, "ESKİ lead-search Owner: enjeksiyon → TÜM owner'lar + meta.api_keys döner (açık gerçekti)",
              "(select count(*) >= 2 and count(*) = (select count(*) from owners) from e2)", "(select count(*) from e2)"))

S.append(r"\echo ──────────────────────────────────────────────────────────────────────────────")
S.append("select case when gecti then ' ✅' else ' ❌' end || ' ' || no || ' ' || ad || case when not gecti then '  → ' || coalesce(detay, '') else '' end from _mt order by no;")
S.append(r"\echo ──────────────────────────────────────────────────────────────────────────────")
S.append("select 'YEŞİL: ' || count(*) filter (where gecti) || '   KIRMIZI: ' || count(*) filter (where not gecti) || '   TOPLAM: ' || count(*) from _mt;")
S.append("select 'KIRMIZI_SAYI=' || count(*) filter (where not gecti) from _mt;")
S.append("rollback;")

p = subprocess.run(["psql", *HOST, "-d", DB, "-X", "-q", "-At", "-v", "ON_ERROR_STOP=1"],
                   input="\n".join(S), capture_output=True, text=True)
cikti = p.stdout
print(cikti.replace("KIRMIZI_SAYI=", "").rsplit("\n", 2)[0] if "KIRMIZI_SAYI=" in cikti else cikti)
if p.returncode != 0:
    print(p.stderr[-2000:])
    sys.exit(1)
kirmizi = [l for l in cikti.splitlines() if l.startswith("KIRMIZI_SAYI=")]
sys.exit(0 if kirmizi and kirmizi[0] == "KIRMIZI_SAYI=0" and "TOPLAM: 26" in cikti else 1)
