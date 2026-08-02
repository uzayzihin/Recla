-- ============================================================================
-- RECLA — DAVRANIŞ TESTLERİ  (uyum + motor kuralları, canlı veriyle)
-- ============================================================================
-- Bu dosya ŞEMA doğrulamaz — DAVRANIŞ doğrular.
-- Her test, ai-automation-core motorunun somut bir kuralına ya da Türk ticari
-- iletişim mevzuatının bir maddesine bağlıdır. Kural bozulursa KIRMIZI yanar.
--
--   psql -d recla_test -f uyum_testleri.sql
--   Çıkışta "KIRMIZI: 0" değilse yığın gönderime çıkamaz.
--
-- Tasarım notları:
--   · Açık transaction YOK — sonuçlar tablo olarak hayatta kalsın diye.
--     Sonda elle temizlik var; test verisi '__TEST__' ile damgalı.
--   · Her test kendi hatasını yakalar; biri patlarsa diğerleri koşmaya devam eder.
--   · Testler İDEMPOTENT — arka arkaya çalıştırılabilir.
-- ============================================================================

\set ON_ERROR_STOP off
\pset pager off

-- önceki koşudan kalıntı varsa temizle
do $$
declare o uuid;
begin
  for o in select id from owners where business_name like '\_\_TEST\_\_%' loop
    delete from email_suppressions where owner_id = o;
    delete from owners where id = o;
  end loop;
  perform recla_kill_switch(true, 'test sonrası varsayılan açık');
end $$;

drop table if exists _sonuc;
create table _sonuc (no int, ad text, kural text, gecti boolean, detay text);

create or replace function _t(p_no int, p_ad text, p_kural text,
                              p_gecti boolean, p_detay text default null)
returns void language sql as $$
  insert into _sonuc values (p_no, p_ad, p_kural, p_gecti, p_detay);
$$;

drop table if exists _ctx;
create table _ctx (owner_id uuid, lead_id uuid, lead2_id uuid, offer_id uuid);


-- ── ortak kurulum ───────────────────────────────────────────────────────────
do $$
declare v_owner uuid; v_lead uuid; v_lead2 uuid;
begin
  insert into owners (business_name, city, plan)
  values ('__TEST__ Recla Uyum', 'İstanbul', 'pro') returning id into v_owner;

  insert into leads (owner_id, business_name, email, phone, segment, status, district)
  values (v_owner, '__TEST__ Güven Tabldot', 'info@guventabldot.test',
          '+902164718428', 'catering', 'discovered', 'Ataşehir')
  returning id into v_lead;

  insert into leads (owner_id, business_name, email, segment, status)
  values (v_owner, '__TEST__ Altaş Yemek', 'info@altasyemek.test',
          'catering', 'reached')
  returning id into v_lead2;

  insert into _ctx values (v_owner, v_lead, v_lead2, null);

  -- 0055: anahtar adı 'send_enabled'. Yanlış ad artık KISIT tarafından reddedilir.
  perform recla_kill_switch(true, '__TEST__ başlangıç');
end $$;


-- ════════════════════════════════════════════════════════════════════════════
-- T1 · §2.2 · m.8/2 — ZORUNLU ALANLAR YOKKEN GÖNDERİM KAPALI
-- ════════════════════════════════════════════════════════════════════════════
do $$
declare o uuid; r record;
begin
  select owner_id into o from _ctx;
  select * into r from send_allowed(o) limit 1;
  perform _t(1, 'Zorunlu alanlar yokken gönderim KAPALI', '§2.2 · m.8/2',
             r.allowed is not true and r.reason like '%compliance%',
             'sebep=' || coalesce(r.reason,'—'));
exception when others then
  perform _t(1, 'Zorunlu alanlar yokken gönderim KAPALI', 'HATA', false, left(SQLERRM,110));
end $$;


-- ════════════════════════════════════════════════════════════════════════════
-- T2 · §3.9 — KİLİTLİ TEKLİF OLMADAN OUTREACH BAŞLAMAZ
-- ════════════════════════════════════════════════════════════════════════════
do $$
declare o uuid; r record;
begin
  select owner_id into o from _ctx;

  insert into owner_compliance (owner_id, legal_name, mersis_no, address,
                                contact_phone, iys_brand_code, iys_verified_at,
                                sender_domain, unsub_base_url)
  values (o, 'Recla Yazılım A.Ş.', '0123456789012345', 'Ataşehir/İstanbul',
          '+902161112233', 'BRAND-TEST', now(), 'recla.app', 'https://recla.app/ret')
  on conflict (owner_id) do update set
    legal_name=excluded.legal_name, mersis_no=excluded.mersis_no,
    address=excluded.address, contact_phone=excluded.contact_phone,
    iys_brand_code=excluded.iys_brand_code, iys_verified_at=excluded.iys_verified_at,
    sender_domain=excluded.sender_domain, unsub_base_url=excluded.unsub_base_url;

  select * into r from send_allowed(o) limit 1;
  perform _t(2, 'Kilitli teklif yokken outreach BAŞLAMIYOR', '§3.9',
             r.allowed is not true and r.reason = 'no_locked_offer',
             'sebep=' || coalesce(r.reason,'—'));
exception when others then
  perform _t(2, 'Kilitli teklif yokken outreach BAŞLAMIYOR', 'HATA', false, left(SQLERRM,110));
end $$;


-- ════════════════════════════════════════════════════════════════════════════
-- T3 · §3.9 + §2.2 — TEKLİF KAPISI ve GÖNDERİM KAPISI
do $$
declare o uuid; v_offer uuid; r record; v_eksik_kilitlendi boolean;
begin
  select owner_id into o from _ctx;

  -- (a) EKSİK teklif KİLİTLENEMEZ — §3 kapısı veritabanı kısıtına gömülü
  begin
    insert into offers (owner_id, pain_label, outcome_metric, operating_cost_tl,
                        price_tl, status, locked_at)
    values (o, '__TEST__ eksik teklif', 'ölçüt', 10000, 45000, 'locked', now());
    v_eksik_kilitlendi := true;                 -- buraya düşmemeli
  exception when check_violation then
    v_eksik_kilitlendi := false;                -- doğru davranış
  end;

  -- (b) TAM teklif kilitlenir. price_floor_tl GENERATED (maliyet×3) — elle yazılmaz.
  insert into offers (
    owner_id, system_id, buyer_role, buyer_segment, buyer_city, buyer_recipient_class,
    buyer_can_say_yes, buyer_can_say_no, buyer_controls_budget,
    pain_label, pain_cost_kind, pain_90d_cost_tl, pain_90d_source,
    outcome_metric, outcome_value, outcome_unit, outcome_deadline_days,
    mechanism_steps, scope_included, scope_excluded, scope_duration_days, scope_revisions,
    operating_cost_tl, price_tl, proof_kind,
    fifteen_sec_text, fifteen_sec_passed_at, status, locked_at,
    -- §3.8 · 15 SANİYE KAPISI — on altı bayrağın HEPSİ doğru olmadan kilit yok
    fs_has_outcome, fs_has_mechanism, fs_has_difference, fs_has_next_step,
    fs_order_ok, fs_no_steps, fs_no_tool_names, fs_no_proof, fs_no_price,
    fs_standing, fs_no_notes, fs_mid_conversation, fs_no_filler, fs_neutral,
    fs_pressure_free_invite, fs_seconds)
  values (
    o, 'default', 'işletme sahibi', 'catering', 'İstanbul', 'merchant',
    true, true, true,
    'Yeni kurumsal müşteri düzensiz geliyor', 'money', 180000,
    'Sahibin beyanı: aylık ~60.000 TL kaçan sözleşme × 3 ay',
    'aylık yeni kurumsal sözleşme', 2, 'adet/ay', 30,
    array['ilçedeki firmaları listele',
          'ilk teması kur',
          'onaylı mesajı gönder'],                          -- §3.4: TAM 3 adım
    array['tek segment','30 gün','haftalık rapor'],
    array['ödeme tahsilatı','sözleşme hukuku','tasarım'],
    30, 1,
    10000, 45000, 'paid_pilot',
    'Ayda 2 yeni kurumsal sözleşme. Üç adım: listele, temas et, onaylı gönder. '
    'Fark: giden her mesajı önce siz onaylıyorsunuz. Sonraki adım: 15 dakikalık görüşme.',
    now(), 'locked', now(),
    true, true, true, true,
    true, true, true, true, true,
    true, true, true, true, true,
    true, 13.5)
  returning id into v_offer;
  update _ctx set offer_id = v_offer;

  select * into r from send_allowed(o) limit 1;
  perform _t(3, 'Eksik teklif kilitlenmez · tam teklif gönderimi AÇAR', '§3.9 · §2.2',
             v_eksik_kilitlendi is false and r.allowed is true,
             'eksik kilitlenebildi=' || v_eksik_kilitlendi
             || ' · kapı=' || coalesce(r.reason,'—'));
exception when others then
  perform _t(3, 'Alanlar+İYS+kilitli teklif → gönderim AÇIK', 'HATA', false, left(SQLERRM,110));
end $$;


-- ════════════════════════════════════════════════════════════════════════════
-- T4 · §13.3 kontrol 6 — KILL SWITCH AÇIK KAPIYI ANINDA KAPATIR
-- ════════════════════════════════════════════════════════════════════════════
do $$
declare o uuid; r record; onceki boolean;
begin
  select owner_id into o from _ctx;
  select allowed into onceki from send_allowed(o) limit 1;

  perform recla_kill_switch(false, '__TEST__ kill switch');

  select * into r from send_allowed(o) limit 1;

  perform _t(4, 'Kill switch açık kapıyı ANINDA kapatıyor', '§13.3 · kontrol 6',
             onceki is true and r.allowed is not true
             and r.reason = 'platform_send_disabled',
             'önce=' || coalesce(onceki::text,'null')
             || ' → sonra=' || coalesce(r.allowed::text,'null')
             || ' (' || coalesce(r.reason,'—') || ')');

  perform recla_kill_switch(true, '__TEST__ geri açıldı');
exception when others then
  perform recla_kill_switch(true, '__TEST__ geri açıldı (hata sonrası)');
  perform _t(4, 'Kill switch açık kapıyı ANINDA kapatıyor', 'HATA', false, left(SQLERRM,110));
end $$;


-- ════════════════════════════════════════════════════════════════════════════
-- T5 · m.9 — TÜRKÇE RET İFADELERİ YAKALANIYOR
-- ════════════════════════════════════════════════════════════════════════════
do $$
declare
  ifadeler text[] := array[
    'iptal','çıkar beni','bir daha yazmayın','listeden çıkar','abonelikten çık',
    'istemiyorum','istemem','rahatsız etmeyin','mail atmayın','göndermeyin',
    'beni çıkarın','aramayın','numaramı silin','unsubscribe','spam','KVKK'];
  s text; kacirilan text[] := '{}';
begin
  foreach s in array ifadeler loop
    if not exists (select 1 from detect_tr_optout(s)) then
      kacirilan := kacirilan || s;
    end if;
  end loop;
  perform _t(5, 'Türkçe ret ifadeleri yakalanıyor', 'm.9 · §5.6',
             array_length(kacirilan,1) is null,
             case when array_length(kacirilan,1) is null
                  then array_length(ifadeler,1) || '/' || array_length(ifadeler,1) || ' yakalandı'
                  else 'KAÇIRILAN: ' || array_to_string(kacirilan, ' · ') end);
exception when others then
  perform _t(5, 'Türkçe ret ifadeleri yakalanıyor', 'HATA', false, left(SQLERRM,110));
end $$;


-- ════════════════════════════════════════════════════════════════════════════
-- T6 · BULGU 1 — RET, "CEVAP VERDİ" OLARAK KAYDEDİLMEZ
-- ════════════════════════════════════════════════════════════════════════════
do $$
declare o uuid; l uuid; v_lead leads%rowtype; v_bastirildi boolean;
begin
  select owner_id, lead_id into o, l from _ctx;

  perform suppress_contact('email', 'info@guventabldot.test', 'opt_out',
                           o, l, 'inbound_keyword', 'istemiyorum');
  perform mark_lead_optout(l);

  select * into v_lead from leads where id = l;
  select is_contact_suppressed('email','info@guventabldot.test', o) into v_bastirildi;

  perform _t(6, 'Ret "cevap verdi" olarak KAYDEDİLMİYOR', 'BULGU 1 · m.10',
             v_bastirildi is true
             and v_lead.status::text in ('unsubscribed','rejected')
             and v_lead.last_reply_at is null,
             'status=' || v_lead.status
             || ' · last_reply_at=' || coalesce(v_lead.last_reply_at::text,'NULL')
             || ' · bastırıldı=' || coalesce(v_bastirildi::text,'null'));
exception when others then
  perform _t(6, 'Ret "cevap verdi" olarak KAYDEDİLMİYOR', 'HATA', false, left(SQLERRM,110));
end $$;


-- ════════════════════════════════════════════════════════════════════════════
-- T7 · m.10 · BULGU 4 — RET SONRASI TAKİP SORGUSU O LEAD'İ SEÇMEZ
-- ════════════════════════════════════════════════════════════════════════════
do $$
declare o uuid; l uuid; n int;
begin
  select owner_id, lead_id into o, l from _ctx;

  update leads set status = 'reached',
                   last_sent_at = now() - interval '5 days',
                   last_reply_at = null
   where id = l;
  perform mark_lead_optout(l);

  select count(*) into n
  from leads lx
  where lx.id = l
    and lx.status in ('reached','in_conversation')
    and (lx.last_reply_at is null or lx.last_reply_at < now() - interval '3 days')
    and lx.last_sent_at < now() - interval '3 days'
    and lx.last_sent_at > now() - interval '30 days'
    and not is_contact_suppressed('email', lx.email, lx.owner_id)
    and lx.status::text not in ('unsubscribed','rejected');

  perform _t(7, 'Ret sonrası takip sorgusu lead''i SEÇMİYOR', 'm.10 · BULGU 4',
             n = 0, 'seçilen satır=' || n);
exception when others then
  perform _t(7, 'Ret sonrası takip sorgusu lead''i SEÇMİYOR', 'HATA', false, left(SQLERRM,110));
end $$;


-- ════════════════════════════════════════════════════════════════════════════
-- T8 · m.9/6 — RET İYS KUYRUĞUNA DÜŞER, BOUNCE DÜŞMEZ
-- ════════════════════════════════════════════════════════════════════════════
do $$
declare o uuid; n int; n_bounce int;
begin
  select owner_id into o from _ctx;

  select count(*) into n from iys_queue
   where owner_id = o and op = 'remove' and channel = 'email'
     and lower(address) = 'info@guventabldot.test';

  perform suppress_contact('email', 'bounce@test.test', 'hard_bounce',
                           o, null, 'provider_webhook', 'smtp 550');
  select count(*) into n_bounce from iys_queue
   where owner_id = o and lower(address) = 'bounce@test.test';

  perform _t(8, 'Ret İYS kuyruğuna düşüyor, bounce düşmüyor', 'm.9/6',
             n > 0 and n_bounce = 0,
             'ret kuyruk=' || n || ' · bounce kuyruk=' || n_bounce);
exception when others then
  perform _t(8, 'Ret İYS kuyruğuna düşüyor, bounce düşmüyor', 'HATA', false, left(SQLERRM,110));
end $$;


-- ════════════════════════════════════════════════════════════════════════════
-- T9 · §5.3 — VARIABLE Y DOĞRULANMAMIŞSA LEAD ATLANIR
-- ════════════════════════════════════════════════════════════════════════════
do $$
declare o uuid; l2 uuid; r record;
begin
  select owner_id, lead2_id into o, l2 from _ctx;

  insert into system_outreach_policy (owner_id, system_id, path, variable_y_lane,
                                      path_reason, decided_actor, decided_at)
  values (o, 'default', 'written', 'web_page',
          '__TEST__ yazılı yol seçildi', 'engine', now())
  on conflict (owner_id, system_id) do update
    set path = 'written', variable_y_lane = 'web_page';

  update leads set system_id = 'default' where id = l2;
  select * into r from outreach_lead_eligible(l2) limit 1;
  perform _t(9, 'Doğrulanmamış Variable Y → lead ATLANIR', '§5.3',
             r.eligible is not true,
             'eligible=' || coalesce(r.eligible::text,'null')
             || ' · sebep=' || coalesce(r.reason,'—'));
exception when others then
  perform _t(9, 'Doğrulanmamış Variable Y → lead ATLANIR', 'HATA', false, left(SQLERRM,110));
end $$;


-- ════════════════════════════════════════════════════════════════════════════
-- T10 · §5.4 — HER TAKİP BİR ÖNCEKİNDEN KISA
--   Saha ölçümü: 83 → 69 → 44 → 15 kelime. Mutlak eşik BİLEREK yok.
-- ════════════════════════════════════════════════════════════════════════════
do $$
declare o uuid; l2 uuid; kisa boolean; uzun boolean; olcusuz boolean;
begin
  select owner_id, lead2_id into o, l2 from _ctx;

  insert into messages (owner_id, lead_id, direction, content, status,
                        channel_type, kind, word_count, created_at)
  values (o, l2, 'out', '__TEST__ ilk temas', 'sent', 'email', 'outreach', 83,
          now() - interval '3 days');

  select outreach_followup_length_ok(l2, 69)   into kisa;
  select outreach_followup_length_ok(l2, 90)   into uzun;
  select outreach_followup_length_ok(l2, null) into olcusuz;

  perform _t(10, 'Takip bir öncekinden KISA olmalı', '§5.4',
             kisa is true and uzun is false and olcusuz is false,
             '69→' || coalesce(kisa::text,'null')
             || ' · 90→' || coalesce(uzun::text,'null')
             || ' · ölçülmemiş→' || coalesce(olcusuz::text,'null'));
exception when others then
  perform _t(10, 'Takip bir öncekinden KISA olmalı', 'HATA', false, left(SQLERRM,110));
end $$;


-- ════════════════════════════════════════════════════════════════════════════
-- T11 · §3.6 — KİLİTLİ TEKLİFİN FİYATI DEĞİŞTİRİLEMEZ
-- ════════════════════════════════════════════════════════════════════════════
do $$
declare v_offer uuid; v_engellendi boolean := false; v_hata text;
begin
  select offer_id into v_offer from _ctx;
  if v_offer is null then
    perform _t(11, 'Kilitli teklifin fiyatı DEĞİŞTİRİLEMİYOR', '§3.6',
               false, 'teklif kurulamadı (T3 kırmızı)');
    return;
  end if;

  begin
    perform offer_set_price(v_offer, 20000, 'müşteri pazarlık etti');
  exception when others then
    v_engellendi := true; v_hata := left(SQLERRM, 95);
  end;

  perform _t(11, 'Kilitli teklifin fiyatı DEĞİŞTİRİLEMİYOR', '§3.6',
             v_engellendi, coalesce(v_hata, 'DEĞİŞTİRİLDİ — kural ihlali'));
exception when others then
  perform _t(11, 'Kilitli teklifin fiyatı DEĞİŞTİRİLEMİYOR', 'HATA', false, left(SQLERRM,110));
end $$;


-- ════════════════════════════════════════════════════════════════════════════
-- T12 · §3.6 — TABAN = işletme maliyeti × 3 · GEREKÇESİZ DEĞİŞİKLİK YOK
-- ════════════════════════════════════════════════════════════════════════════
do $$
declare o uuid; v2 uuid; v_floor numeric; v_gerekcesiz boolean := false; v_hata text;
begin
  select owner_id into o from _ctx;

  insert into offers (owner_id, pain_label, outcome_metric, operating_cost_tl, price_tl)
  values (o, '__TEST__ taban testi', 'ölçüt', 10000, 45000) returning id into v2;

  select price_floor_tl into v_floor from offers where id = v2;

  begin
    perform offer_set_price(v2, 40000, null);      -- gerekçe YOK
  exception when others then
    v_gerekcesiz := true; v_hata := left(SQLERRM, 70);
  end;

  perform _t(12, 'Taban = maliyet×3 · gerekçesiz değişiklik YOK', '§3.6',
             v_floor = 30000 and v_gerekcesiz,
             'taban=' || coalesce(v_floor::text,'null')
             || ' (beklenen 30000) · gerekçesiz engellendi=' || v_gerekcesiz);
exception when others then
  perform _t(12, 'Taban = maliyet×3 · gerekçesiz değişiklik YOK', 'HATA', false, left(SQLERRM,110));
end $$;


-- ════════════════════════════════════════════════════════════════════════════
-- T13 · §2.1 · m.6/3 — TÜKETİCİYE SATAN DİKEY ENGELLİ
-- ════════════════════════════════════════════════════════════════════════════
do $$
declare r record; kotu text[] := '{}'; s text;
begin
  foreach s in array array['diş kliniği','estetik merkezi','emlak ofisi'] loop
    select * into r from preset_legal_status(s) limit 1;
    if r.status is distinct from 'block' then
      kotu := kotu || (s || '→' || coalesce(r.status,'null'));
    end if;
  end loop;

  perform _t(13, 'Tüketiciye satan dikey ENGELLENİYOR', '§2.1 · m.6/3',
             array_length(kotu,1) is null,
             case when array_length(kotu,1) is null then '3/3 block'
                  else 'GEÇEN: ' || array_to_string(kotu,' · ') end);
exception when others then
  perform _t(13, 'Tüketiciye satan dikey ENGELLENİYOR', 'HATA', false, left(SQLERRM,110));
end $$;


-- ════════════════════════════════════════════════════════════════════════════
-- T14 · §13.3 kontrol 3 — OLAY GÜNLÜĞÜ APPEND-ONLY
-- ════════════════════════════════════════════════════════════════════════════
do $$
declare o uuid; v_id bigint; v_u boolean := false; v_d boolean := false;
begin
  select owner_id into o from _ctx;
  perform log_event(o, '__test__.audit', null, '{"k":1}'::jsonb);
  select id into v_id from events where owner_id = o order by id desc limit 1;

  begin update events set payload='{"k":9}'::jsonb where id=v_id;
  exception when others then v_u := true; end;

  begin delete from events where id=v_id;
  exception when others then v_d := true; end;

  perform _t(14, 'Olay günlüğü append-only (UPDATE+DELETE yasak)', '§13.3 · kontrol 3',
             v_u and v_d,
             'update engellendi=' || v_u || ' · delete engellendi=' || v_d);
exception when others then
  perform _t(14, 'Olay günlüğü append-only (UPDATE+DELETE yasak)', 'HATA', false, left(SQLERRM,110));
end $$;


-- ── RAPOR ───────────────────────────────────────────────────────────────────
\echo ''
\echo '════════════════════════════════════════════════════════════════════════════════'
\echo ' RECLA — UYUM ve MOTOR DAVRANIŞ TESTLERİ'
\echo '════════════════════════════════════════════════════════════════════════════════'

select case when gecti then '✅' else '❌' end as "d",
       lpad(no::text,2)  as "T",
       rpad(ad, 48)      as "test",
       rpad(kural, 19)   as "kural",
       detay             as "gözlem"
from _sonuc order by no;

\echo ''
select 'YEŞİL: ' || count(*) filter (where gecti)
    || '   KIRMIZI: ' || count(*) filter (where not gecti)
    || '   TOPLAM: ' || count(*) as "sonuç"
from _sonuc;


-- ── TEMİZLİK ────────────────────────────────────────────────────────────────
do $$
declare o uuid;
begin
  for o in select id from owners where business_name like '\_\_TEST\_\_%' loop
    delete from email_suppressions where owner_id = o;
    delete from owners where id = o;      -- gerisi CASCADE
  end loop;
  perform recla_kill_switch(true, 'test sonrası varsayılan açık');
end $$;

drop table if exists _ctx;
