#!/usr/bin/env python3
"""Teşhis talebi uçtan uca yerel sınama (S3 huni onarım fişi 13 Eki · göç 0107).

n8n `teshis-formu` ve `cal-booking` akışlarındaki GERÇEK SQL, depodaki göçlerden kurulmuş şemada
PREPARE/EXECUTE ile gerçek satırlarla, BEGIN … ROLLBACK içinde koşar (yan etki 0):
  1 · form sürüm 1 (bugünkü tek adımlı form) → lead 1, talep satırı 0 (eski davranış aynen)
  2 · form sürüm 2 → aynı telefon: lead yine 1 (tekilleşme) · talep satırı 1 · alanlar birebir · lead.website dolu
  3 · aynı kişi ikinci kez sürüm 2 → talep satırı 2 (her gönderim bir satır), lead 1
  4 · "Sitem yok" → site_adresi null · ikisi birden verilirse CHECK reddeder · ikisi de yoksa kabul (DKS §BU4)
  5 · Cal.com BOOKING_CREATED → EN SON talep: durum 'randevu' + randevu_zamani · ilk talep değişmez
  6 · aynı uid ikinci teslim → talep yeniden güncellenmez (tekrar kapısı)
  7 · BOOKING_CANCELLED → randevu_zamani null, durum 'talep'
  8 · rızasız satır yazılamaz (riza_zamani NOT NULL) · e-postasız satır yazılamaz (K12)
  9 · DKS §BM: Cal'a yalnız ad + e-posta gider → randevu TELEFONSUZ gelir; aynı e-posta (büyük/küçük harf farkıyla)
      form + randevu = TEK lead · TEK talep, talep 'randevu' olur (yeni lead/talep 0)

  PGHOST_ARG="-h 127.0.0.1 -p 5499 -U postgres" python3 supabase/tests/teshis_talep_sinama.py recla_test
Önce supabase/tests/calistir.sh ile şema kurulmuş olmalı.
"""
import json, os, shlex, subprocess, sys

DB = sys.argv[1] if len(sys.argv) > 1 else "recla_test"
REPO = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
HOST = shlex.split(os.environ.get("PGHOST_ARG", "-h /var/run/postgresql -U postgres"))


def sorgu(dosya, dugum):
    for n in json.load(open(os.path.join(REPO, "n8n-workflows", dosya), encoding="utf-8"))["nodes"]:
        if n["name"] == dugum:
            return n["parameters"]["query"].strip().rstrip(";")
    raise SystemExit(f"{dosya}: '{dugum}' düğümü yok")


T = sorgu("teshis-formu.json", "Recla owner + lead + rıza + olay")
C = sorgu("cal-booking.json", "Lead eşle + durum + olay")
lit = lambda s: "'" + str(s).replace("'", "''") + "'"


def talep(**k):
    t = {"ad": "Ayşe", "soyad": "Yılmaz", "eposta": "ayse@ornek.invalid", "telefon": "+905550001107",
         "isletme": "TEST · S3 Kuaför", "sehir": "İzmir", "sektor": "Güzellik", "darbogaz": "Randevu",
         "ekip": "2-5", "site_adresi": "https://ornek.invalid", "sitem_yok": False,
         "riza_zamani": "2026-10-13T10:00:00Z", "riza_metni_surumu": "riza-test-1", "iys_eposta": False,
         "kaynak_sayfa": "https://recla.app/teshis", "olay_yer": "hero"}
    t.update(k)
    return json.dumps(t, ensure_ascii=False)


HAM = json.dumps({"test": "S3"})


def form(ad, tel, eposta, talep_json):
    return f"execute t({lit(ad)},{lit(tel)},{lit('TEST · S3 Kuaför')},{lit(eposta)},false,{lit(HAM)},{lit('https://recla.app/teshis')},{lit(talep_json)});"


def cal(durum, olay, uid, start, eposta="ayse@ornek.invalid", tel="905550001107"):
    c = json.dumps({"uid": uid, "start": start, "attendee": {"email": eposta}})
    return f"execute c({lit(eposta)},{lit(tel)},{lit(durum)},{lit(c)},{lit(olay)});"


def olc(ad, sql):
    return f"select {lit(ad)} || '=' || coalesce(({sql})::text, 'NULL');"


BEKLENEN = {
    "s1_lead": "1", "s1_talep": "0",
    "s2_lead": "1", "s2_talep": "1", "s2_alanlar": "Yılmaz|İzmir|Güzellik|Randevu|2-5|https://ornek.invalid|riza-test-1|talep",
    "s2_website": "https://ornek.invalid", "s2_contact": "Ayşe Yılmaz",
    "s3_talep": "2", "s3_lead": "1",
    "s4_sitem_yok": "true|NULL", "s4_check": "23514", "s4_bos": "false|NULL",
    "s5_son": "randevu|2026-10-20 09:00:00+00", "s5_ilk": "talep|NULL",
    "s6_olay": "1", "s6_son_zaman": "2026-10-20 09:00:00+00",
    "s7_son": "talep|NULL",
    "s8_riza": "23502", "s8_eposta": "23502",
    "s9_lead": "1", "s9_talep": "1", "s9_durum": "randevu|2026-10-21 08:00:00+00",
}

sql = f"""\\set ON_ERROR_STOP on
begin;
set local timezone = 'UTC';
insert into owners (business_name) values ('Recla');
prepare t(text,text,text,text,boolean,text,text,text) as {T};
prepare c(text,text,text,text,text) as {C};
{form('Ayşe', '+905550001107', '', 'null')}
{olc('s1_lead', "select count(*) from leads where phone='+905550001107'")}
{olc('s1_talep', "select count(*) from teshis_talepleri")}
{form('Ayşe Yılmaz', '+905550001107', 'ayse@ornek.invalid', talep())}
{olc('s2_lead', "select count(*) from leads where phone='+905550001107'")}
{olc('s2_talep', "select count(*) from teshis_talepleri")}
{olc('s2_alanlar', "select concat_ws('|', soyad, sehir, sektor, darbogaz, ekip, site_adresi, riza_metni_surumu, durum) from teshis_talepleri")}
{olc('s2_website', "select website from leads where phone='+905550001107'")}
{olc('s2_contact', "select contact_name from leads where phone='+905550001107'")}
{form('Ayşe Yılmaz', '+905550001107', 'ayse@ornek.invalid', talep(darbogaz='Takip'))}
-- tek işlemde now() sabit: canlıda her gönderim ayrı işlem; ikinci talep 1 dk sonra yazılmış sayılır
update teshis_talepleri set created_at = created_at + interval '1 minute' where darbogaz = 'Takip';
{olc('s3_talep', "select count(*) from teshis_talepleri")}
{olc('s3_lead', "select count(*) from leads where phone='+905550001107'")}
{form('Mehmet Kaya', '+905550001108', 'mehmet@ornek.invalid', talep(ad='Mehmet', soyad='Kaya', telefon='+905550001108', eposta='mehmet@ornek.invalid', site_adresi=None, sitem_yok=True))}
{olc('s4_sitem_yok', "select sitem_yok::text || '|' || coalesce(site_adresi, 'NULL') from teshis_talepleri where telefon='+905550001108'")}
savepoint s4;
\\set ON_ERROR_STOP off
insert into teshis_talepleri (owner_id, ad, soyad, eposta, telefon, isletme, sehir, sektor, darbogaz, ekip, site_adresi, sitem_yok, riza_zamani, riza_metni_surumu)
  select id, 'Ali', 'Veli', 'a@b.co', '+905550001109', 'X İş', 'Bursa', 'a', 'b', 'c', 'https://x.invalid', true, now(), 'r' from owners limit 1;
\\set s4h :SQLSTATE
\\set ON_ERROR_STOP on
rollback to savepoint s4;
select 's4_check=' || :'s4h';
-- DKS §BU4 (14 Eki): web sitesi zorunlu değil → adres yok + "Sitem yok" işaretsiz satır kabul edilir
insert into teshis_talepleri (owner_id, ad, soyad, eposta, telefon, isletme, sehir, sektor, darbogaz, ekip, sitem_yok, riza_zamani, riza_metni_surumu)
  select id, 'Can', 'Su', 'c@b.co', '+905550001110', 'Su İş', 'Bursa', 'a', 'b', 'c', false, now(), 'r' from owners limit 1;
{olc('s4_bos', "select sitem_yok::text || '|' || coalesce(site_adresi, 'NULL') from teshis_talepleri where telefon='+905550001110'")}
{cal('booked', 'BOOKING_CREATED', 'uid-s3-1', '2026-10-20T09:00:00Z')}
{olc('s5_son', "select durum || '|' || coalesce(randevu_zamani::text, 'NULL') from teshis_talepleri where telefon='+905550001107' order by created_at desc limit 1")}
{olc('s5_ilk', "select durum || '|' || coalesce(randevu_zamani::text, 'NULL') from teshis_talepleri where telefon='+905550001107' order by created_at asc limit 1")}
{cal('booked', 'BOOKING_CREATED', 'uid-s3-1', '2026-10-27T09:00:00Z')}
{olc('s6_olay', "select count(*) from events where type='teshis.cal_booked'")}
{olc('s6_son_zaman', "select randevu_zamani from teshis_talepleri where telefon='+905550001107' order by created_at desc limit 1")}
{cal('cancelled', 'BOOKING_CANCELLED', 'uid-s3-1', '2026-10-20T09:00:00Z')}
{olc('s7_son', "select durum || '|' || coalesce(randevu_zamani::text, 'NULL') from teshis_talepleri where telefon='+905550001107' order by created_at desc limit 1")}
savepoint s8;
\\set ON_ERROR_STOP off
insert into teshis_talepleri (owner_id, ad, soyad, eposta, telefon, isletme, sehir, sektor, darbogaz, ekip, sitem_yok, riza_metni_surumu)
  select id, 'Ali', 'Veli', 'a@b.co', '+905550001109', 'X İş', 'Bursa', 'a', 'b', 'c', true, 'r' from owners limit 1;
\\set s8a :SQLSTATE
\\set ON_ERROR_STOP on
rollback to savepoint s8;
\\set ON_ERROR_STOP off
insert into teshis_talepleri (owner_id, ad, soyad, telefon, isletme, sehir, sektor, darbogaz, ekip, sitem_yok, riza_zamani, riza_metni_surumu)
  select id, 'Ali', 'Veli', '+905550001109', 'X İş', 'Bursa', 'a', 'b', 'c', true, now(), 'r' from owners limit 1;
\\set s8b :SQLSTATE
\\set ON_ERROR_STOP on
rollback to savepoint s8;
select 's8_riza=' || :'s8a';
select 's8_eposta=' || :'s8b';
-- DKS §BM (14 Eki): Cal'a telefon gitmez → randevu yalnız e-postayla eşleşir; form + randevu = tek kayıt
{form('Zeynep Ak', '+905550001111', 'zeynep@ornek.invalid', talep(ad='Zeynep', soyad='Ak', telefon='+905550001111', eposta='zeynep@ornek.invalid'))}
{cal('booked', 'BOOKING_CREATED', 'uid-s9-1', '2026-10-21T08:00:00Z', eposta='Zeynep@Ornek.invalid', tel='')}
{olc('s9_lead', "select count(*) from leads where lower(email)='zeynep@ornek.invalid'")}
{olc('s9_talep', "select count(*) from teshis_talepleri where lower(eposta)='zeynep@ornek.invalid'")}
{olc('s9_durum', "select durum || '|' || coalesce(randevu_zamani::text, 'NULL') from teshis_talepleri where lower(eposta)='zeynep@ornek.invalid'")}
rollback;
"""

r = subprocess.run(["psql", *HOST, "-d", DB, "-At", "-q", "-v", "ON_ERROR_STOP=1"], input=sql, text=True, capture_output=True)
olcum = dict(l.split("=", 1) for l in r.stdout.splitlines() if "=" in l and l.split("=", 1)[0] in BEKLENEN)
gecen = 0
for ad, b in BEKLENEN.items():
    g = olcum.get(ad, "ÖLÇÜLMEDİ")
    ok = g == b
    gecen += ok
    print(f"  {'✅' if ok else '❌'} {ad}: {g}" + ("" if ok else f"  (beklenen {b})"))
if r.returncode:
    print(r.stderr[-1500:])
print(f"== teshis_talep_sinama {gecen}/{len(BEKLENEN)}")
sys.exit(0 if gecen == len(BEKLENEN) and r.returncode == 0 else 1)
