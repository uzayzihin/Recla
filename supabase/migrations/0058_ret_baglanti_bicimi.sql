-- ============================================================================
-- 0058 — RET BAĞLANTISININ BİÇİMİ SABİTLENİR
-- ============================================================================
-- BULUNUŞ (canlı ölçüm, 2026-08-02):
--   Vercel'de `vercel.json` içindeki **rewrite kuralları hiç uygulanmıyor.**
--   Ölçüm:
--     /ret            → 200 ret.html      (cleanUrls dosyayı buluyor)
--     /ret.html       → 200 ret.html
--     /ret/<jeton>    → 404               ← rewrite yok
--     /rastgele-yol   → 404               ← catch-all da yok
--   Catch-all'ın da çalışmadığı bugüne kadar fark edilmemiş, çünkü uygulama
--   hash yönlendirmesi kullanıyor (recla.app/#/connect).
--
-- SONUÇ: yol tabanlı ret bağlantısı (/ret/<jeton>) ÖLÜ LİNK üretir.
--   Ölü ret bağlantısı = m.9/4 ihlali. Bağlantı görünür ama çalışmaz —
--   hiç olmamasından beter, çünkü uyum sağlanmış sanılır.
--
-- ÇÖZÜM: rewrite'ı zorlamak yerine jetonu SORGU dizesine koy.
--   https://recla.app/ret?t=<jeton>
--   Bu biçim hiçbir yönlendirme kuralına bağlı değil — dosya doğrudan bulunuyor.
--   ret.html iki biçimi de okuyor; üretilen bağlantı artık tek biçim.
--
-- ⚠️ KVKK: jeton sorgu dizesinde ama jeton KİŞİSEL VERİ DEĞİLDİR —
--   rastgele 64 hane, kendi başına kimseyi tanımlamıyor. E-posta adresi
--   URL'ye ASLA konmaz; sayfa adresi maskeli gösterir (ret_durum).
-- ============================================================================

create or replace function ret_baglantisi(p_lead_id uuid)
returns text
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
declare v_owner uuid; v_taban text; v_token text;
begin
  select owner_id into v_owner from leads where id = p_lead_id;
  if v_owner is null then return null; end if;

  select nullif(btrim(unsub_base_url), '') into v_taban
    from owner_compliance where owner_id = v_owner;

  -- Uyum kaydı yoksa bağlantı ÜRETİLMEZ. Boş dönmek doğru davranış:
  -- çağıran taraf (mail-outbound) alan eksikse zaten gönderimi durduruyor.
  if v_taban is null then return null; end if;

  v_token := ensure_unsub_token(p_lead_id);
  if v_token is null then return null; end if;

  -- Sondaki '/' ve olası '?' temizlenir, tek biçim üretilir.
  v_taban := rtrim(split_part(v_taban, '?', 1), '/');
  return v_taban || '?t=' || v_token;
end $$;

comment on function ret_baglantisi(uuid) is
  '0058: iletiye konacak ret bağlantısını üretir. TEK BİÇİM: <taban>?t=<jeton>.
   Yol tabanlı biçim (/ret/<jeton>) Vercel rewrite''ları çalışmadığı için
   ÖLÜ LİNK üretiyordu — canlı ölçümle görüldü. Bağlantıyı elle kurma,
   bu fonksiyonu çağır.';

revoke all on function ret_baglantisi(uuid) from public, anon, authenticated;
grant execute on function ret_baglantisi(uuid) to service_role;


-- ---------------------------------------------------------------------------
-- DOĞRULAMA — üretilen bağlantı gerçekten çözülüyor mu?
-- ---------------------------------------------------------------------------
do $$
declare o uuid; l uuid; b text; tok text; r record;
begin
  insert into owners (business_name) values ('__0058_dogrulama__') returning id into o;
  insert into leads (owner_id, business_name, email)
  values (o, 'Kurgu', 'ret-0058-' || gen_random_uuid() || '@0058.test') returning id into l;

  -- (a) uyum kaydı yokken bağlantı ÜRETİLMEMELİ
  if ret_baglantisi(l) is not null then
    raise exception '0058 DOĞRULAMA BAŞARISIZ — uyum kaydı yokken bağlantı üretildi';
  end if;

  insert into owner_compliance (owner_id, legal_name, mersis_no, address, contact_phone,
                                iys_brand_code, iys_verified_at, sender_domain, unsub_base_url)
  values (o, 'T A.Ş.', '0000000000000001', 'İstanbul', '+900000000000',
          'BR', now(), 'recla.app', 'https://recla.app/ret/');   -- kasten sondaki '/'

  b := ret_baglantisi(l);
  if b is null then raise exception '0058 DOĞRULAMA BAŞARISIZ — bağlantı üretilemedi'; end if;
  if b like '%//?t=%' or b like '%/ret/?t=%' then
    raise exception '0058 DOĞRULAMA BAŞARISIZ — sondaki / temizlenmedi: %', b;
  end if;
  if b not like 'https://recla.app/ret?t=%' then
    raise exception '0058 DOĞRULAMA BAŞARISIZ — biçim yanlış: %', b;
  end if;

  -- (b) bağlantıdaki jeton ret_durum tarafından ÇÖZÜLEBİLMELİ
  tok := split_part(b, '?t=', 2);
  select * into r from ret_durum(tok) limit 1;
  if not r.gecerli then
    raise exception '0058 DOĞRULAMA BAŞARISIZ — üretilen jeton çözülemedi';
  end if;

  -- (c) aynı lead için ikinci çağrı AYNI bağlantıyı vermeli (jeton sabit)
  if ret_baglantisi(l) <> b then
    raise exception '0058 DOĞRULAMA BAŞARISIZ — jeton her çağrıda değişiyor';
  end if;

  delete from owners where id = o;
  delete from channel_suppressions where addr_norm like '%@0058.test';
  raise notice '0058 ✅ doğrulandı — tek biçim bağlantı üretiliyor, jeton sabit ve çözülüyor.';
end $$;
