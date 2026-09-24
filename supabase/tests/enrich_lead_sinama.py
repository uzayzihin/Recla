#!/usr/bin/env python3
"""
Recla — ENRICH-LEAD SINAMASI  (enrich-lead.json'un iki Postgres sorgusu, gerçek satırlarla)
==========================================================================================
n8n_sql_denetimi.py sorguları yalnız PLANLAR (PREPARE). Bu betik akıştaki SQL'i DOSYADAN okur ve gerçek
satırlarla ÇALIŞTIRIR:

  Lead + owner.meta oku                       $1 lead_id · $2 owner_id (webhook gövdesinden)
  Lead güncelle (kurumsal e-posta + kaynak)   $1 lead_id · $2 owner_id · $3 e-posta · $4 kaynak URL

Parametreler PL/pgSQL `EXECUTE … USING` ile bağlanır: n8n'in queryReplacement'ı ($1..$n bağlı parametre) ile
aynı anlam; değer SQL metnine hiç girmez. Tek transaction: kurulum → testler → rapor → ROLLBACK. İz kalmaz.

Neden (24 Eyl): eski akış webhook gövdesini sorgunun içine metin olarak koyuyordu (lead_id alanına yazılan tek bir
OR true bütün sahiplerin meta'sını döndürüyordu), bulunamayan adreste e-postayı boşa eziyordu ve şemada olmayan
5 sütuna yazıyordu. Bu testler üçünün geri gelmesini gerçek şemada yakalar.

  python3 enrich_lead_sinama.py <veritabani>
  PGHOST_ARG="-h 127.0.0.1 -p 5499 -U postgres"   (calistir.sh ile aynı değişken)

Çıkış kodu 0 = hepsi yeşil.
"""
import json, os, shlex, subprocess, sys

DB = sys.argv[1] if len(sys.argv) > 1 else "recla_test"
REPO = os.environ.get("RECLA_REPO", os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..")))
HOST = shlex.split(os.environ.get("PGHOST_ARG", "-h /var/run/postgresql -U postgres"))

wf = json.load(open(os.path.join(REPO, "n8n-workflows", "enrich-lead.json"), encoding="utf-8"))
Q = {}
for ad, anahtar in (("Lead + owner.meta oku", "oku"), ("Lead güncelle (kurumsal e-posta + kaynak)", "yaz")):
    n = next((x for x in wf["nodes"] if x["name"] == ad), None)
    if n is None:
        sys.exit(f"❌ enrich-lead.json: '{ad}' düğümü yok")
    q = n["parameters"]["query"].strip().rstrip(";")
    if "$q$" in q:
        sys.exit(f"❌ {ad}: sorguda $q$ var, dolar tırnağı çakışır")
    Q[anahtar] = q

A, B = "00000000-0000-0000-0000-0000000000a1", "00000000-0000-0000-0000-0000000000b1"
L_BOS, L_DOLU, L_B, L_BOSLUK = ("10000000-0000-0000-0000-0000000000" + s for s in ("01", "02", "03", "04"))


def lit(v):
    return "'" + str(v).replace("'", "''") + "'"


def oku(*p):
    return f"execute $q${Q['oku']}$q$ using " + ", ".join(lit(x) for x in p)


def yaz(*p):
    return f"execute $q${Q['yaz']}$q$ using " + ", ".join(lit(x) for x in p)


def test(no, ad, govde):
    """govde: v_ok'u ayarlayan PL/pgSQL; v_d isteğe bağlı ayrıntı. Hata → kırmızı + mesaj (beklenen hata testte yakalanır)."""
    return f"""
do $t$ declare v_ok boolean; v_d text; v_n int; v_y int; r record;
begin
  {govde}
  insert into _tb values ({no}, {lit(ad)}, coalesce(v_ok, false), v_d);
exception when others then
  insert into _tb values ({no}, {lit(ad)}, false, 'HATA: ' || left(sqlerrm, 160));
end $t$;"""


S = [r"\set ON_ERROR_STOP on", "begin;", "create temp table _tb (no int, ad text, gecti boolean, detay text);"]
# akıştaki metin birebir derlenir mi (n8n de parametreli sorgu gönderir)
S.append(f"prepare q_oku as {Q['oku']};")
S.append(f"prepare q_yaz as {Q['yaz']};")
S.append(f"""
insert into owners (id, business_name, meta) values
  ({lit(A)}, '__EL__ Sahip A', '{{"api_keys":{{"hunter":"SAHTE-A"}}}}'),
  ({lit(B)}, '__EL__ Sahip B', '{{"api_keys":{{"hunter":"SAHTE-B"}}}}');
insert into leads (id, owner_id, business_name, website, email) values
  ({lit(L_BOS)},    {lit(A)}, '__EL__ boş',     'https://firma.com.tr', null),
  ({lit(L_DOLU)},   {lit(A)}, '__EL__ dolu',    'https://firma2.com',   'elle@firma2.com'),
  ({lit(L_B)},      {lit(B)}, '__EL__ B lead',  'https://firma3.com',   null),
  ({lit(L_BOSLUK)}, {lit(A)}, '__EL__ boşluk',  'https://firma4.com',   '   ');""")

# ── okuma ──
S.append(test(1, "oku: doğru sahip → tam 1 satır, owner_id ve meta döner", f"""
  v_n := 0;
  for r in {oku(L_BOS, A)} loop v_n := v_n + 1; v_d := r.owner_id::text || ' · ' || (r.meta->'api_keys'->>'hunter'); end loop;
  v_ok := v_n = 1 and v_d = {lit(A + ' · SAHTE-A')};"""))
S.append(test(2, "oku: başka sahibin lead'i → 0 satır (anahtar sızmaz)", f"""
  v_n := 0;
  for r in {oku(L_B, A)} loop v_n := v_n + 1; end loop;
  v_ok := v_n = 0; v_d := v_n::text;"""))
S.append(test(3, "oku: lead_id alanına enjeksiyon metni → uuid hatası, sorgu değişmez (eski sürüm 2 sahibin meta'sını döndürüyordu)", f"""
  begin
    v_n := 0;
    for r in {oku("00000000-0000-0000-0000-000000000000'::uuid or true or l.id = '00000000-0000-0000-0000-000000000000", A)} loop v_n := v_n + 1; end loop;
    v_ok := false; v_d := 'hata yok, ' || v_n || ' satır';
  exception when invalid_text_representation then
    v_ok := true; v_d := left(sqlerrm, 60);
  end;"""))

# ── yazma ──
S.append(test(4, "yaz: e-postası boş lead → yazildi 1, email + source_url yazılır", f"""
  {yaz(L_BOS, A, 'info@firma.com.tr', 'https://firma.com.tr/iletisim')} into v_y;
  get diagnostics v_n = row_count;
  select email || ' · ' || coalesce(source_url, '∅') into v_d from leads where id = {lit(L_BOS)};
  v_ok := v_y = 1 and v_n = 1 and v_d = 'info@firma.com.tr · https://firma.com.tr/iletisim';"""))
S.append(test(5, "yaz: aynı lead'e ikinci yazma → 0, ilk adres EZİLMEZ", f"""
  {yaz(L_BOS, A, 'satis@firma.com.tr', 'https://firma.com.tr/satis')} into v_y;
  select email into v_d from leads where id = {lit(L_BOS)};
  v_ok := v_y = 0 and v_d = 'info@firma.com.tr';"""))
S.append(test(6, "yaz: elle girilmiş e-posta → 0, EZİLMEZ", f"""
  {yaz(L_DOLU, A, 'info@firma2.com', 'https://firma2.com/x')} into v_y;
  select email || ' · ' || coalesce(source_url, '∅') into v_d from leads where id = {lit(L_DOLU)};
  v_ok := v_y = 0 and v_d = 'elle@firma2.com · ∅';"""))
S.append(test(7, "yaz: başka sahibin lead'i (owner_id uyuşmuyor) → 0, dokunulmaz", f"""
  {yaz(L_B, A, 'info@firma3.com', 'https://firma3.com/x')} into v_y;
  select coalesce(email, '∅') into v_d from leads where id = {lit(L_B)};
  v_ok := v_y = 0 and v_d = '∅';"""))
S.append(test(8, "yaz: adres bulunamadı ($3 boş) → 0 ve TAM 1 satır; e-posta boşa EZİLMEZ (eski kusur)", f"""
  {yaz(L_B, B, '', '')} into v_y;
  get diagnostics v_n = row_count;
  select coalesce(email, '∅') into v_d from leads where id = {lit(L_B)};
  v_ok := v_y = 0 and v_n = 1 and v_d = '∅';"""))
S.append(test(9, "yaz: yalnız boşluktan oluşan e-posta boş sayılır → 1; kaynak '' → source_url NULL", f"""
  {yaz(L_BOSLUK, A, 'satis@firma4.com', '')} into v_y;
  select email || ' · ' || coalesce(source_url, 'NULL') into v_d from leads where id = {lit(L_BOSLUK)};
  v_ok := v_y = 1 and v_d = 'satis@firma4.com · NULL';"""))
S.append(test(10, "şema: kişi adı / pozisyon / enrich sütunu YOK (eski akışın yazdığı 5 sütun eklenmedi)", """
  select string_agg(column_name, ', ') into v_d from information_schema.columns
   where table_schema = 'public' and table_name = 'leads'
     and column_name in ('contact_first_name', 'contact_last_name', 'contact_position', 'enrich_confidence', 'enriched_at');
  v_ok := v_d is null;"""))

S.append(r"\echo '__EL_BAS__'")
S.append("select 'EL|' || no || '|' || gecti || '|' || ad || '|' || coalesce(detay, '') from _tb order by no;")
S.append("rollback;")

p = subprocess.run(["psql", *HOST, "-d", DB, "-X", "-q", "-At", "-v", "ON_ERROR_STOP=1"],
                   input="\n".join(S) + "\n", capture_output=True, text=True)
if p.returncode != 0:
    print("❌ sınama betiği koşmadı (kurulum/PREPARE hatası):")
    print("\n".join(l for l in p.stderr.splitlines() if l.strip())[:2000])
    sys.exit(1)

satirlar = [l for l in p.stdout.splitlines() if l.startswith("EL|")]
print("=" * 78)
print(f"ENRICH-LEAD SINAMASI — {len(satirlar)} test · şema: {DB} · SQL akış dosyasından birebir")
print("=" * 78)
kirmizi = 0
for l in satirlar:
    _, no, gecti, ad, detay = l.split("|", 4)
    ok = gecti == "true"
    kirmizi += 0 if ok else 1
    print(f" {'✅' if ok else '❌'} {int(no):2d} {ad}" + ("" if ok else f"\n      → {detay[:300]}"))
print("─" * 78)
print(f"YEŞİL: {len(satirlar) - kirmizi}   KIRMIZI: {kirmizi}   TOPLAM: {len(satirlar)}")
sys.exit(1 if kirmizi or len(satirlar) != 10 else 0)
