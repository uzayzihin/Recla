#!/usr/bin/env python3
"""0102 · YAPAY ZEKÂ HARCAMA KAPISI sınaması (G20, 6 Eki 2026). supabase/tests/calistir.sh çağırır.

Yalıtılmış veritabanı (<DB>_ai): shim → Supabase varsayılan yetkileri (anon/authenticated her yeni fonksiyona
"grant all" alır; göçün revoke'ları ancak böyle sınanır) → TÜM göçler (sort -V). Her durum kendi işleminde,
ROLLBACK. Eşzamanlılık durumu (iki oturum, aynı anda) yalıtılmış DB'de commit eder; DB sonda silinir.

Kırmızı örnekler: kill switch kapalı · bayrak satırı yok · tavan sayı değil · yol tavanı dolu · işletme/platform
$ dolu · istek başı en kötü $ fazla → izin=false ve ai.ret satırı. Kilit sökülünce eşzamanlı iki koşu ikisi de
geçer (kilidin işe yaradığının kanıtı).

Kaynak izi: a0GjG6td ASR:5427-5432 · lX9YlG3M ASR:226-227, :394-395 · YV7bVCQO ASR:48 · HGrVMaJI ASR:9
Kullanım: ai_harcama_sinama.py [DB]   PGHOST_ARG="-h 127.0.0.1 -p 5499 -U postgres"
"""
import json, os, re, shlex, subprocess, sys, time

REPO = os.environ.get("RECLA_REPO") or os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
HOST = shlex.split(os.environ.get("PGHOST_ARG", "-h /var/run/postgresql -U postgres"))
DB = (sys.argv[1] if len(sys.argv) > 1 else os.environ.get("RECLA_TEST_DB", "recla_test")) + "_ai"
GOC = os.path.join(REPO, "supabase/migrations/0102_ai_harcama_kapisi.sql")
SUPABASE_VARSAYILAN = """
alter default privileges in schema public grant all on tables    to anon, authenticated, service_role;
alter default privileges in schema public grant all on functions to anon, authenticated, service_role;
alter default privileges in schema public grant all on sequences to anon, authenticated, service_role;
"""
A, B = "00000000-0000-4000-8000-00000000a100", "00000000-0000-4000-8000-00000000b100"
FIXTURE = f"""
insert into auth.users (id, email) values ('00000000-0000-4000-8000-0000000001a1', '__t0102_a@recla.invalid'),
                                          ('00000000-0000-4000-8000-0000000001b1', '__t0102_b@recla.invalid');
insert into owners (id, auth_user_id, business_name, plan) values
  ('{A}', '00000000-0000-4000-8000-0000000001a1', '__TEST__ 0102 A', 'free'),
  ('{B}', '00000000-0000-4000-8000-0000000001b1', '__TEST__ 0102 B', 'business');
insert into pcs_yoneticiler (kullanici_id, eposta, ekleyen) values ('00000000-0000-4000-8000-0000000001a1', '__t0102_a@recla.invalid', 'sınama');
insert into platform_flags (key, value, reason) values ('teshis_enabled', 'true'::jsonb, 'sınama (#147 satırı)') on conflict (key) do nothing;
grant select on events to authenticated;
"""
YONETICI = "00000000-0000-4000-8000-0000000001a1"   # pcs_yoneticiler'de
KIRACI = "00000000-0000-4000-8000-0000000001b1"     # yönetici değil


def oturum(kullanici, aal):
    """PostgREST gibi: rol authenticated + JWT iddiaları (sub, aal). auth.uid() · auth.jwt() bunları okur."""
    return ("set local role authenticated;\nset local request.jwt.claim.sub = '%s';\n"
            "set local request.jwt.claims = '{\"sub\":\"%s\",\"role\":\"authenticated\",\"aal\":\"%s\"}';\n") % (kullanici, kullanici, aal)
SONUC = []


def psql(sql, db=DB, args=()):
    return subprocess.run(["psql", *HOST, "-d", db, "-v", "ON_ERROR_STOP=1", "-Atq", *args, "-f", "-"],
                          input=sql, capture_output=True, text=True)


def kontrol(ad, kosul, ayrinti=""):
    SONUC.append(bool(kosul))
    print("  %s %s%s" % ("✅" if kosul else "❌", ad, ("  · " + str(ayrinti)[:300]) if ayrinti and not kosul else ""))


def islem(govde):
    """BEGIN; fixture; govde; ROLLBACK — son select'in satırlarını döndürür (| ayraçlı)."""
    r = psql("begin;\n" + FIXTURE + govde + "\nrollback;\n")
    return r.returncode, r.stdout.strip().splitlines(), r.stderr.strip()


def ac(owner=A, yol="chat", model="claude-sonnet-5", mt=8000, isl=0.10, plat=1.00, kotu=0.08):
    return f"select izin, coalesce(sebep,'-'), kosu_id is not null from ai_kosu_ac('{owner}', '{yol}', 'anthropic', '{model}', {mt}, {isl}, {plat}, {kotu});"


def istek(cost, owner=A, gun="now()"):
    # Geçmiş tarihli satır için events'e doğrudan ekleme (ekle-yalnız tetikleyici INSERT'e izin verir).
    return (f"insert into events (owner_id, type, payload, created_at) values ('{owner}', 'ai.istek', "
            f"jsonb_build_object('usd', {cost}, 'kosu_id', 0), {gun});")


def goc_listesi():
    return sorted((f for f in os.listdir(os.path.join(REPO, "supabase", "migrations")) if f.endswith(".sql")),
                  key=lambda f: [int(p) if p.isdigit() else p for p in re.split(r"(\d+)", f)])


def oku_goc(f):
    return open(os.path.join(REPO, "supabase/migrations", f), encoding="utf-8").read()


def taban(db, haric):
    """shim + varsayılan yetkiler + haric dışındaki bütün göçler (sırayla)."""
    psql("drop database if exists %s;" % db, db="postgres")
    if psql("create database %s;" % db, db="postgres").returncode:
        sys.exit("❌ %s kurulamadı" % db)
    adimlar = [("shim", open(os.path.join(REPO, "supabase/tests/00_supabase_shim.sql"), encoding="utf-8").read()),
               ("varsayılan yetkiler", SUPABASE_VARSAYILAN)]
    adimlar += [(f, oku_goc(f)) for f in goc_listesi() if not any(f.startswith(h) for h in haric)]
    for ad, sql in adimlar:
        r = psql(sql, db=db)
        if r.returncode:
            sys.exit("❌ %s: %s" % (ad, r.stderr.strip()[:400]))


KISIT = "select pg_get_constraintdef(oid) from pg_constraint where conname = 'platform_flags_bilinen_anahtar';"


def sira_sinamasi():
    """Denetçi #151 ✗2: iki sıra. 0102 → (0100 yok) açık hata + hiçbir şey değişmez · 0100 → 0102 doğru."""
    db = DB + "_sira"
    taban(db, ("0100_", "0102_"))
    once = psql(KISIT, db=db).stdout.strip()
    r = psql(oku_goc("0102_ai_harcama_kapisi.sql"), db=db)
    sonra = psql(KISIT + "\nselect count(*) from platform_flags where key like 'ai_%';"
                 "\nselect to_regprocedure('public.ai_kosu_ac(uuid,text,text,text,int,numeric,numeric,numeric)') is null;", db=db).stdout.split()
    kontrol("0.1 KIRMIZI sıra 0102 → (0100 yok): açık hata, kısıt aynen duruyor, AI satırı 0, işlev 0",
            r.returncode != 0 and "0102 durdu: önce 0100" in r.stderr and once and " ".join(sonra[:-2]) == once
            and sonra[-2:] == ["0", "t"], (r.stderr[-200:], once, sonra))
    yuz = [f for f in goc_listesi() if f.startswith("0100_")]
    if not yuz:
        print("  ⚠️  0100 dosyası yok (#147 birleşmedi): 0100 → 0102 sırası ve davranış sınaması birleşik ağaçta koşar")
        psql("drop database if exists %s;" % db, db="postgres")
        return False
    r1 = psql(oku_goc(yuz[0]), db=db)
    r2 = psql(oku_goc("0102_ai_harcama_kapisi.sql"), db=db)
    kisit = psql(KISIT, db=db).stdout.strip()
    kontrol("0.2 sıra 0100 → 0102: ikisi kurulur, kısıt 7 anahtar (teşhis + iki AI)",
            r1.returncode == 0 and r2.returncode == 0 and all(k in kisit for k in
                ("teshis_enabled", "ai_harcama_enabled", "ai_gunluk_kosu_tavani", "send_enabled")), (r1.stderr[-200:], r2.stderr[-200:], kisit))
    psql("drop database if exists %s;" % db, db="postgres")
    return True


def kur():
    taban(DB, ("0102_",))
    r = psql(oku_goc("0102_ai_harcama_kapisi.sql"))
    if r.returncode:
        sys.exit("❌ 0102: %s" % r.stderr.strip()[:400])


def n8n_sorgu(dugum):
    d = json.load(open(os.path.join(REPO, "n8n-workflows/cron-followup.json"), encoding="utf-8"))
    return next(n for n in d["nodes"] if n["name"] == dugum)["parameters"]["query"]


def main():
    if not sira_sinamasi():
        gecti = sum(SONUC)
        print("════ 0102 ai harcama kapısı: %d/%d · 0100 yok → 0102 bilerek durur; davranış sınaması birleşik ağaçta" % (gecti, len(SONUC)))
        return 1
    kur()
    print("── 0102 ai harcama kapısı · yalıtılmış DB %s ──" % DB)

    k, s, e = islem(ac() + ac() + ac(yol="lead-tip", model="claude-haiku-4-5", mt=80, kotu=0.0004)
                    + "select count(*) filter (where type='ai.kosu'), count(*) filter (where type='ai.ret' and severity='warn'), "
                      "max(payload->>'sebep') filter (where type='ai.ret') from events where type in ('ai.kosu','ai.ret');")
    kontrol("1 ilk koşu izin · aynı yol 2. koşu RET (tavan 1, YV7bVCQO :48) · başka yol izin (yol başına)",
            k == 0 and s == ["t|-|t", "f|gunluk_kosu_tavani|f", "t|-|t", "2|1|gunluk_kosu_tavani"], (s, e))

    k, s, e = islem(oturum(YONETICI, "aal2") + "select ai_harcama_anahtari(false, 'sınama: şikâyet') ->> 'simdiki';\nreset role;\n" + ac()
                    + "select severity, payload->>'kullanici', payload->>'aal', payload->>'acik' from events where type='platform.ai_harcama_anahtari';\n"
                    + oturum(YONETICI, "aal2") + "select ai_harcama_anahtari(true, 'sınama bitti') ->> 'simdiki';\nreset role;\n" + ac())
    kontrol("2 KIRMIZI kill switch (girişli PCS yönetici + aal2) kapalı → RET ai_kill_switch · events critical + kim + aal · açınca izin",
            k == 0 and s == ["false", "f|ai_kill_switch|f", "critical|%s|aal2|false" % YONETICI, "true", "t|-|t"], (s, e))

    for no, kim, aal, ad, beklenen in ((2.1, YONETICI, "aal1", "aal1 yönetici (2FA yok)", "(aal2) ister"),
                                       (2.2, KIRACI, "aal2", "aal2 ama yönetici değil", "yalnız girişli PCS"),
                                       (2.3, YONETICI, "", "aal iddiası yok", "(aal2) ister")):
        for fn in ("ai_harcama_anahtari(false, 'deneme')", "ai_kosu_tavani_ayarla(50, 'deneme')"):
            k, s, e = islem(oturum(kim, aal) + "select %s;\nreset role;\n" % fn
                            + "select value::text from platform_flags where key in ('ai_harcama_enabled','ai_gunluk_kosu_tavani') order by key;")
            kontrol("%s KIRMIZI %s → RET 42501, bayrak değişmez: %s" % (no, ad, fn.split("(")[0]),
                    k != 0 and beklenen in e, (s, e))

    k, s, e = islem("select count(*) from recla_kill_switch(false, 'sınama: platform panik');\n" + ac()
                    + "select key, value::text from platform_flags where key in ('ai_harcama_enabled','teshis_enabled','send_enabled') order by key;")
    kontrol("2.4 TEK PANİK DÜĞMESİ: recla_kill_switch(false) gönderim + teşhis (#147) + yapay zekâ birlikte kapanır → RET",
            k == 0 and s[1] == "f|ai_kill_switch|f" and s[2:] == ["ai_harcama_enabled|false", "send_enabled|false", "teshis_enabled|false"], (s, e))
    k, s, e = islem("select count(*) from recla_kill_switch(false, 'panik');\nselect count(*) from recla_kill_switch(true, 'gönderim geri');\n" + ac())
    kontrol("2.5 recla_kill_switch(true) yapay zekâyı AÇMAZ (açma bilinçli ve ayrı: ai_harcama_anahtari)", k == 0 and s[-1] == "f|ai_kill_switch|f", (s, e))

    k, s, e = islem("delete from platform_flags where key = 'ai_harcama_enabled';\n" + ac())
    kontrol("3 KIRMIZI bayrak satırı yok → RET (fail-closed)", k == 0 and s == ["f|ai_kill_switch|f"], (s, e))

    k, s, e = islem("update platform_flags set value = '\"true\"'::jsonb where key = 'ai_harcama_enabled';\n" + ac()
                    + "update platform_flags set value = '1'::jsonb where key = 'ai_harcama_enabled';\n" + ac(yol="wa-cmd"))
    kontrol("3.1 KIRMIZI (kaçan mutant S9) bayrak metin \"true\" ya da 1 → açık sayılmaz → RET",
            k == 0 and s == ["f|ai_kill_switch|f", "f|ai_kill_switch|f"], (s, e))

    k, s, e = islem("update platform_flags set value = '\"bir\"'::jsonb where key = 'ai_gunluk_kosu_tavani';\n" + ac())
    kontrol("4 KIRMIZI koşu tavanı sayı değil → 0 sayılır → RET", k == 0 and s == ["f|gunluk_kosu_tavani|f"], (s, e))

    k, s, e = islem(istek(0.06) + istek(0.04) + ac(yol="onboard") + ac(owner=B, yol="wa-cmd", isl=0.50))
    kontrol("5 KIRMIZI işletme günlük $ dolu (0,06+0,04 ≥ 0,10) → RET · başka işletmeye sızmaz",
            k == 0 and s == ["f|isletme_gunluk_tavan|f", "t|-|t"], (s, e))

    k, s, e = islem(istek(0.60, owner=B) + istek(0.40, owner=B) + ac(yol="onboard"))
    kontrol("6 KIRMIZI platform günlük $ dolu (1,00 ≥ 1,00) → RET (lX9YlG3M :226 api key bütçesi)",
            k == 0 and s == ["f|platform_gunluk_tavan|f"], (s, e))

    k, s, e = islem(istek(5.0, gun="ai_gun_basi() - interval '1 minute'") + ac())
    kontrol("7 dünkü harcama (İstanbul gece yarısından 1 dk önce) bugünü doldurmaz", k == 0 and s == ["t|-|t"], (s, e))

    k, s, e = islem(ac(model="claude-opus-5-5", mt=64000, kotu=1.28) + ac(yol="draft-reply", mt=0))
    kontrol("8 KIRMIZI istek başı en kötü 1,28 $ > 0,65 → RET · max_tokens 0 → RET",
            k == 0 and s == ["f|istek_tavani|f", "f|max_tokens_yok|f"], (s, e))

    k, s, e = islem("select (select kosu_id from ai_kosu_ac('%s','chat','anthropic','claude-sonnet-5',8000,0.10,1.00,0.08)) as k \\gset\n" % A
                    + "select ai_istek_kaydet(:k, '%s', 'chat', 'claude-sonnet-5', '{\"girdi\":1000,\"cikti\":500}', 0.007, 'tamam', 1200) is not null;\n" % A
                    + "select ai_istek_kaydet(:k, '%s', 'chat', 'claude-sonnet-5', '{}', 0.002, 'hata', 300) is not null;\n" % A
                    + "select round(sum((payload->>'usd')::numeric), 5), count(*), max(severity) from events "
                      "where type='ai.istek' and (payload->>'kosu_id')::bigint = :k;\n"
                    + "select isletme_harcanan, platform_harcanan, bugun_kosu from ai_harcama_ozet('%s');" % A)
    kontrol("9 koşu başı maliyet = isteklerin toplamı (lX9YlG3M :394-395 cost per run) · özet aynı sayıyı verir",
            k == 0 and s == ["t", "t", "0.00900|2|warn", "0.009|0.009|1"], (s, e))

    k, s, e = islem(ac(yol="Ahmet Yilmaz 05321234567") + ac(yol="AhmetYilmaz-05321234567") + ac(yol="chat", model="claude-AhmetYilmaz")
                    + "select count(*) from events where type = 'ai.kosu';")
    kontrol("10.0 KIRMIZI değer kanalı: serbest metin yol (boşluklu ve boşluksuz biçime uyan) / bilinmeyen model → RET, koşu 0",
            k == 0 and s == ["f|yol_model_gecersiz|f", "f|yol_model_gecersiz|f", "f|yol_model_gecersiz|f", "0"], (s, e))
    for no, cagri in (("10.01", "'chat', 'claude-sonnet-5', '{}', 5321234567, 'tamam', 1"),
                      ("10.02", "'chat', 'claude-sonnet-5', '{}', 0.01, 'tamam', 700000"),
                      ("10.03", "'chat', 'claude-sonnet-5', '{\"girdi\": 5321234567}', 0.01, 'tamam', 1"),
                      ("10.04", "'Ahmet Yilmaz', 'claude-sonnet-5', '{}', 0.01, 'tamam', 1"),
                      ("10.05", "'chat', 'claude-AhmetYilmaz', '{}', 0.01, 'tamam', 1"),
                      ("10.06", "'AhmetYilmaz-05321234567', 'claude-sonnet-5', '{}', 0.01, 'tamam', 1"),
                      ("10.07", "'chat', 'claude-sonnet-5', '{}', 0.05321234567, 'tamam', 1")):
        k, s, e = islem("select (select kosu_id from ai_kosu_ac('%s','chat','anthropic','claude-sonnet-5',8000,0.10,1.00,0.08)) as k \\gset\n" % A
                        + "select ai_istek_kaydet(:k, null, %s);" % cagri)
        kontrol("%s KIRMIZI değer kanalı kayıtta RET: %s" % (no, cagri), k != 0 and "geçersiz kayıt" in e, e)

    k, s, e = islem("select ai_istek_kaydet(999999, null, 'chat', 'm', '{}', 0, 'tamam', 1);")
    kontrol("10 KIRMIZI açık koşu olmadan maliyet kaydı → hata", k != 0 and "açık koşu yok" in e, e)

    k, s, e = islem("select (select kosu_id from ai_kosu_ac('%s','chat','anthropic','claude-sonnet-5',8000,0.10,1.00,0.08)) as k \\gset\n" % A
                    + "select ai_istek_kaydet(:k, '%s', 'chat', 'claude-sonnet-5', '{\"girdi\":7,\"cikti\":\"9\",\"isletme\":\"Nurgül Kuaför\",\"metin\":\"Merhaba\",\"ip\":\"1.2.3.4\"}', 0.001, 'tamam', 5) is not null;\n" % A
                    + "select (select string_agg(k, ',' order by k) from jsonb_object_keys(payload) k), payload->'jeton'::text "
                      "from events where type='ai.istek';")
    kontrol("10.1 KIRMIZI izin listesi: kişisel/serbest alan (isletme · metin · ip) ve sayı olmayan jeton düşer",
            k == 0 and s[-1] == 'cagri,jeton,kosu_id,model,sonuc,sure_ms,usd,yol|{"girdi": 7}', (s, e))
    for no, cagri in ((10.2, "-0.01, 'tamam'"), (10.3, "0.01, 'bilinmiyor'"), (10.4, "null, 'tamam'")):
        k, s, e = islem("select (select kosu_id from ai_kosu_ac('%s','chat','anthropic','claude-sonnet-5',8000,0.10,1.00,0.08)) as k \\gset\n" % A
                        + "select ai_istek_kaydet(:k, null, 'chat', 'm', '{}', %s, 1);" % cagri)
        kontrol("%s KIRMIZI geçersiz kayıt (usd < 0 · sonuç dışı · usd yok) → hata: %s" % (no, cagri), k != 0 and "geçersiz kayıt" in e, e)

    for no, cagri in ((11, "ai_harcama_anahtari(false, '')"), (12, "ai_kosu_tavani_ayarla(3, ' ')")):
        k, s, e = islem(oturum(YONETICI, "aal2") + "select %s;" % cagri)
        kontrol("%d KIRMIZI aal2 yönetici bile SEBEPSİZ çeviremez: %s" % (no, cagri), k != 0 and "SEBEP zorunlu" in e, e)

    k, s, e = islem(oturum(YONETICI, "aal2") + "select ai_kosu_tavani_ayarla(3, 'ilk koşu ölçüldü') ->> 'simdiki';\nreset role;\n" + ac() + ac() + ac() + ac())
    kontrol("13 koşu tavanı 3'e yükselince (aal2 yönetici) 3 izin, 4. RET", k == 0 and s == ["3", "t|-|t", "t|-|t", "t|-|t", "f|gunluk_kosu_tavani|f"], (s, e))

    for rol in ("anon", "authenticated"):
        for cagri in (*(["select ai_harcama_anahtari(false, 'x');", "select ai_kosu_tavani_ayarla(9, 'x');",
                         "select isletme_gemini_tavani_ayarla(null, 1, 1);", "select count(*) from isletme_ai_tavani;"] if rol == "anon" else []),
                      ac().replace("select izin, coalesce(sebep,'-'), kosu_id is not null from ", "select * from "),
                      "select * from recla_kill_switch(false, 'x');", "select * from ai_harcama_ozet(null);",
                      "select ai_istek_kaydet(1, null, 'a', 'b', '{}', 0, 'c', 1);",
                      "select ai_isletme_kosu_kaydet(null, 'a', 'gemini-2.5-flash', '{}', 'tamam', 1);",
                      "select * from ai_isletme_kosu_izin(null, 'a', 1, 1);"):
            k, s, e = islem("set local role %s;\n%s" % (rol, cagri))
            kontrol("14 KIRMIZI %s çalıştıramaz: %s" % (rol, cagri[:40]), k != 0 and "permission denied" in e, e)

    # n8n Cron Follow-up düğümlerinin KENDİ sorguları ($1 → bağlı değer)
    kapi = n8n_sorgu("Kapı: AI koşu aç (0102)").replace("$1::uuid", "'%s'::uuid" % B)
    k, s, e = islem(kapi.rstrip(";") + ";\n" + kapi.rstrip(";") + ";\n"
                    + "select payload->>'isletme_tavan_usd', payload->>'platform_tavan_usd' from events where type='ai.ret';")
    kontrol("15 n8n Kapı sorgusu: ilk lead izin, ikinci RET (business tavanı 0.50 · platform 1.00 kayıtta)",
            k == 0 and len(s) == 3 and s[0].startswith("t||") and s[1].startswith("f|gunluk_kosu_tavani||") and s[2] == "0.50|1.00", (s, e))
    kayit = (n8n_sorgu("Koşu kaydı (ai_istek_kaydet)").replace("$1::bigint", ":k").replace("$2::uuid", "'%s'::uuid" % B)
             .replace("$3::jsonb", "'{\"cikti\":300}'::jsonb").replace("$4::numeric", "0.0045").replace("$5::text", "'tamam'"))
    k, s, e = islem("select (select kosu_id from (%s) q) as k \\gset\n" % kapi.rstrip(";").split("-- $1 owner_id\n")[-1]
                    + kayit + "\nselect payload->>'yol', payload->>'model', payload->>'usd', payload->'jeton'::text from events where type='ai.istek';")
    kontrol("16 n8n Koşu kaydı sorgusu → ai.istek (yol · model · $)",
            k == 0 and s[-1] == 'n8n-cron-followup|claude-sonnet-4-6|0.0045|{"cikti": 300}', (s, e))

    # İşletme anahtarıyla Gemini koşusu (şef kararı 6 Eki · a0GjG6td ASR:5428 "audit everything")
    k, s, e = islem("select ai_isletme_kosu_kaydet('%s', 'followup', 'gemini-2.5-flash', '{\"girdi\":40,\"cikti\":9,\"isletme\":\"Nurgül Kuaför\"}', 'tamam', 900) is not null;\n" % A
                    + "select payload->>'usd', payload->>'cagri', payload->>'anahtar', payload->'jeton'::text from events where type = 'ai.isletme_kosu';\n"
                    + "select platform_harcanan, isletme_harcanan from ai_harcama_ozet('%s');\n" % A + ac(yol="followup"))
    kontrol("22 işletme anahtarıyla Gemini koşusu kayda girer (usd 0 · çağrı 1 · kişisel alan düşer) · Recla $ tavanını ve yol koşu sayacını yemez",
            k == 0 and s == ["t", '0|1|isletme|{"cikti": 9, "girdi": 40}', "0|0", "t|-|t"], (s, e))
    for no, cagri in (("22.1", "'followup', 'claude-sonnet-5', '{}', 'tamam', 1"), ("22.2", "'followup', 'gemini-x', '{}', 'tamam', 1"),
                      ("22.3", "'Ahmet Yilmaz', 'gemini-2.5-flash', '{}', 'tamam', 1"),
                      ("22.4", "'followup', 'gemini-2.5-flash', '{\"girdi\": 5321234567}', 'tamam', 1"),
                      ("22.41", "'AhmetYilmaz-05321234567', 'gemini-2.5-flash', '{}', 'tamam', 1"),
                      ("22.5", "'followup', 'gemini-2.5-flash', '{}', 'bilinmiyor', 1"),
                      ("22.6", "'followup', 'gemini-2.5-flash', '{}', 'tamam', 700000")):
        k, s, e = islem("select ai_isletme_kosu_kaydet('%s', %s);" % (A, cagri))
        kontrol("%s KIRMIZI Gemini kaydı değer kanalı RET: %s" % (no, cagri), k != 0 and "geçersiz kayıt" in e, e)

    # ── işletme anahtarıyla Gemini: İŞLETME BAŞI günlük tavan (şef son kararı 6 Eki) ──────────────────────────
    CALISAN = "00000000-0000-4000-8000-0000000001c1"
    calisan_kur = ("insert into auth.users (id, email) values ('%s', '__t0102_c@recla.invalid');\n"
                   "insert into isletme_uyeleri (owner_id, kullanici_id, rol, durum) values ('%s', '%s', 'calisan', 'aktif');\n") % (CALISAN, A, CALISAN)
    izin = lambda owner=A, c=2, j=1000000: "select izin, coalesce(sebep,'-') from ai_isletme_kosu_izin('%s', 'followup', %d, %d);\n" % (owner, c, j)
    gk = lambda owner=A, j=10: "select ai_isletme_kosu_kaydet('%s', 'followup', 'gemini-2.5-flash', '{\"girdi\":%d}', 'tamam', 5) is not null;\n" % (owner, j)
    k, s, e = islem(izin() + gk() + izin() + gk() + izin() + izin(owner=B)
                    + "select payload->>'sebep', payload->>'tavan_cagri' from events where type = 'ai.isletme_ret';\n"
                    + "select platform_harcanan from ai_harcama_ozet(null);\n" + ac(yol="followup"))
    kontrol("23 KIRMIZI işletme Gemini tavanı (varsayılan 2 çağrı): 2 koşudan sonra RET · başka işletme etkilenmez · Recla $ ve koşu sayacı aynı",
            k == 0 and s == ["t|-", "t", "t|-", "t", "f|isletme_gemini_cagri_tavani", "t|-", "isletme_gemini_cagri_tavani|2", "0", "t|-|t"], (s, e))
    k, s, e = islem(gk(j=900) + izin(c=50, j=1000) + gk(j=200) + izin(c=50, j=1000))
    kontrol("24 KIRMIZI işletme Gemini jeton tavanı (1000): 900 → izin · 1100 → RET", k == 0 and s == ["t", "t|-", "t", "f|isletme_gemini_jeton_tavani"], (s, e))
    k, s, e = islem("select coalesce(sebep,'-') from ai_isletme_kosu_izin('%s', 'followup', null, null);\n" % A
                    + "select coalesce(sebep,'-') from ai_isletme_kosu_izin(null, 'followup', 50, 1000);")
    kontrol("25 KIRMIZI varsayılan yok (null) → tavan 0 → RET (fail-closed) · işletme kimliği yok → RET",
            k == 0 and s == ["isletme_gemini_cagri_tavani", "isletme_yok"], (s, e))
    k, s, e = islem(oturum(YONETICI, "aal1") + "select isletme_gemini_tavani_ayarla('%s', 5, 50000) ->> 'gemini_gunluk_cagri';\nreset role;\n" % A
                    + izin(c=0, j=0) + "select payload->>'cagri', payload->>'kullanici' from events where type = 'isletme.gemini_tavani';")
    kontrol("26 patron (aal1, 2FA'sız: kendi parası) kendi işletmesinin tavanını yazar → varsayılanı ezer (0 verilse de 5 çağrı) · iz events'te",
            k == 0 and s == ["5", "t|-", "5|%s" % YONETICI], (s, e))
    for no, kim, hedef, ad in (("26.1", CALISAN, A, "çalışan kendi işletmesinde"), ("26.2", KIRACI, A, "başka işletmenin patronu"),
                               ("26.3", YONETICI, B, "patron başka işletmede")):
        k, s, e = islem(calisan_kur + oturum(kim, "aal2") + "select isletme_gemini_tavani_ayarla('%s', 999, 999999);" % hedef)
        kontrol("%s KIRMIZI %s tavanı yazamaz (aal2 olsa da) → 42501" % (no, ad), k != 0 and "yalnız o işletmenin patronu" in e, e)
    k, s, e = islem(oturum(YONETICI, "aal1") + "insert into isletme_ai_tavani (owner_id, gemini_gunluk_cagri, gemini_gunluk_jeton) values ('%s', 9999, 9999);" % A)
    kontrol("26.4 KIRMIZI patron bile tabloya doğrudan yazamaz (yalnız RPC; aralık denetimi atlanmaz)", k != 0 and "permission denied" in e, e)
    k, s, e = islem(oturum(YONETICI, "aal1") + "select isletme_gemini_tavani_ayarla('%s', 100001, 5);" % A)
    kontrol("26.5 KIRMIZI patron aralık dışı değer yazamaz", k != 0 and "0-100000" in e, e)
    k, s, e = islem(calisan_kur + oturum(YONETICI, "aal1") + "select isletme_gemini_tavani_ayarla('%s', 7, 7000) is not null;\nreset role;\n" % A
                    + oturum(CALISAN, "aal1") + "select count(*) from isletme_ai_tavani;")
    kontrol("26.6 çalışan kendi işletmesinin tavanını OKUR (yazamaz)", k == 0 and s[-1] == "1", (s, e))

    # Vapi web akışının KENDİ Defter sorgusu (repo JSON): kill switch kapalıysa red ai_kill_switch, yer ayrılmaz
    vd = json.load(open(os.path.join(REPO, "n8n-workflows/vapi-web.json"), encoding="utf-8"))
    vq = next(n for n in vd["nodes"] if n["name"] == "Defter: yer ayır")["parameters"]["query"]
    vq = (vq.replace("$1", "'web'").replace("$2", "'ip1'").replace("$3::timestamptz", "ai_gun_basi()")
            .replace("$4::int", "30").replace("$5::int", "2"))
    son = "\nselect count(*) from events where type = 'robotla.acilis';"
    k, s, e = islem("update platform_flags set value = 'false'::jsonb where key = 'ai_harcama_enabled';\n" + vq + son)
    kontrol("19 KIRMIZI Vapi web: kill switch kapalı → red ai_kill_switch, görüşme yeri 0", k == 0 and s[-2].split("|")[2] == "ai_kill_switch" and s[-1] == "0", (s, e))
    k, s, e = islem("select count(*) from recla_kill_switch(false, 'panik');\n" + vq + son)
    kontrol("20 KIRMIZI Vapi web: tek panik düğmesi (recla_kill_switch) görüşmeyi de durdurur", k == 0 and s[-2].split("|")[2] == "ai_kill_switch" and s[-1] == "0", (s, e))
    k, s, e = islem(vq + son)
    kontrol("21 Vapi web: kill switch açık → yer ayrılır (19-20 boş değil)", k == 0 and s[-2].split("|")[2] == "" and s[-1] == "1", (s, e))

    # ── eşzamanlılık: tavan 1, iki oturum aynı anda → yalnız biri izin ───────────────────────────────
    def eszamanli(kilitli):
        psql(FIXTURE if kilitli else "")
        if not kilitli:  # KIRMIZI ÖRNEK: işlem kilidi sökülmüş kopya
            govde = open(GOC, encoding="utf-8").read()
            bas = govde.index("create or replace function ai_kosu_ac(")
            son = govde.index("end $$;", bas) + len("end $$;")
            fn = govde[bas:son].replace("perform pg_advisory_xact_lock(hashtext('recla:ai-kosu'));", "")
            r = psql(fn)
            assert r.returncode == 0, r.stderr
        yol = "poll-inbound-draft" if kilitli else "inbound-reply-draft"  # bilinen yol (0102 kapalı liste)
        sql = ("begin;\nselect izin from ai_kosu_ac('%s', '%s', 'anthropic', 'claude-sonnet-5', 8000, 0.10, 1.00, 0.08);\n"
               "select pg_sleep(1.5);\ncommit;\n") % (A, yol)
        p1 = subprocess.Popen(["psql", *HOST, "-d", DB, "-Atq", "-f", "-"], stdin=subprocess.PIPE, stdout=subprocess.PIPE, text=True)
        p1.stdin.write(sql); p1.stdin.close()
        time.sleep(0.4)
        p2 = subprocess.Popen(["psql", *HOST, "-d", DB, "-Atq", "-f", "-"], stdin=subprocess.PIPE, stdout=subprocess.PIPE, text=True)
        p2.stdin.write(sql); p2.stdin.close()
        o1, o2 = p1.stdout.read().split(), p2.stdout.read().split()
        p1.wait(); p2.wait()
        return sorted([o1[0] if o1 else "?", o2[0] if o2 else "?"])

    kontrol("17 eşzamanlı iki koşu, tavan 1 → yalnız biri izin (işlem kilidi)", eszamanli(True) == ["f", "t"])
    kirmizi = eszamanli(False)
    kontrol("18 KIRMIZI ÖRNEK: kilit sökülünce ikisi de izin alır (17 boş değil)", kirmizi == ["t", "t"], kirmizi)

    psql("drop database if exists %s;" % DB, db="postgres")
    gecti = sum(SONUC)
    print("════ 0102 ai harcama kapısı: %d/%d %s" % (gecti, len(SONUC), "yeşil" if gecti == len(SONUC) else "KIRMIZI"))
    return 0 if gecti == len(SONUC) else 1


if __name__ == "__main__":
    sys.exit(main())
