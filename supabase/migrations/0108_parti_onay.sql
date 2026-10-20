-- ============================================================================
-- 0108 · Parti onayı · approvals'ta TEK kanıt (kim · ne zaman · hangi metin) + gönderim öncesi metin kapısı
-- ============================================================================
-- Kural: dışarıya giden her ileti partisi (e-posta · yanıt · toplu · WA'dan tetiklenen) aynı kapıdan geçer:
-- parti → awaiting_approval → onay ekranında sahibin açık dokunuşu → approvals satırı → gönderim.
-- Sohbetten ya da WA mesajından gelen komut onay sayılmaz; yalnız taslak kurar.
--
-- Bulgu (19 Eki): approvals'a parti satırını (kind=message_batch · subject_type=batches) hiçbir yol
-- yazmıyordu; /scheduled/queued-retry bu satırı arıyor ama onay ekranı yalnız batches.approved_by/at
-- dolduruyordu. batches alanları onaylanan METNİ taşımaz.
--
-- Bu göç:
--  · parti_metin_ozeti(parti): partinin giden iletilerinin (id · lead_id · content) id sırasıyla jsonb'si
--    → sha256. Durum (drafted/sent/failed) özete girmez: gönderim ve atlama metni değiştirmez.
--  · parti_onay_ver(parti, mühür): YALNIZ sahibin oturumu (PostgREST, authenticated). approvals'a onaylı
--    satır yazar: decided_by = auth.uid() · decided_at · content_hash = o anki metin özeti. Mühür
--    verilirse (ekranın gördüğü özet) o anki özetle aynı olmalı, değilse 'muhur_uyusmuyor'.
--  · parti_onay_gecerli(parti): YALNIZ service_role (gönderici). En son onay satırı var ∧ approved ∧
--    content_hash = o anki metin özeti → izin. Metin onaydan sonra değiştiyse 'metin_degisti' (yeniden onay).
--  · Tetikleyici: subject_type='batches' ONAYLI satır yalnız sahibin oturumuyla doğar (robot service_role
--    ile onay satırı ekleyemez), metin özeti doğuşta gerçek özetle aynı olmalı; sonradan değişmez, silinmez.
-- batches.status / approved_by / approved_at kalır ama kanıt değildir.
-- 0095 nesnelerine dokunulmaz (dis_eylem:* satırları kendi tetikleyicisiyle korunur).
-- ============================================================================

-- ── 1 · Metin özeti ─────────────────────────────────────────────────────────
create or replace function parti_metin_ozeti(p_batch_id uuid) returns text
language sql
stable
security definer
set search_path = public, pg_catalog
as $$
  select case when count(*) = 0 then null else
    encode(sha256(convert_to(
      jsonb_agg(jsonb_build_object('id', m.id, 'lead_id', m.lead_id, 'content', m.content) order by m.id)::text,
      'UTF8')), 'hex') end
    from messages m
   where m.batch_id = p_batch_id and m.direction = 'out';
$$;

-- ── 2 · Parti onay satırı yalnız sahibin oturumuyla doğar, değişmez, silinmez ─
create or replace function approvals_parti_koru() returns trigger
language plpgsql
set search_path = public, pg_catalog
as $$
begin
  if tg_op = 'INSERT' then
    if new.subject_type is distinct from 'batches' then return new; end if;
    -- Bekleyen satır (0048 biçimi) kanıt değildir: kapı yalnız onaylı satırı sayar ve satır sonradan değişmez.
    if new.status = 'pending' and new.decided_at is null and new.decided_by is null then return new; end if;
    if new.kind <> 'message_batch'
       or new.status <> 'approved'
       or new.decided_at is null
       or session_user <> 'authenticator'
       or coalesce(auth.role(), '') <> 'authenticated'
       or auth.uid() is null
       or new.decided_by is distinct from auth.uid()
       or not exists (select 1 from owners o where o.id = new.owner_id and o.auth_user_id = auth.uid())
       or not exists (select 1 from batches b where b.id = new.subject_id and b.owner_id = new.owner_id) then
      raise exception '0108: parti onayı yalnız sahibin oturumuyla verilir (parti_onay_ver); robot onaylayamaz'
        using errcode = 'raise_exception';
    end if;
    if new.content_hash is null or new.content_hash is distinct from parti_metin_ozeti(new.subject_id) then
      raise exception '0108: parti onayının metin özeti partinin metniyle aynı olmalı'
        using errcode = 'raise_exception';
    end if;
    return new;
  end if;
  if tg_op = 'UPDATE' then
    if old.subject_type = 'batches' or new.subject_type = 'batches' then
      raise exception '0108: parti onay satırı değiştirilemez; metin değiştiyse yeniden onay ver'
        using errcode = 'raise_exception';
    end if;
    return new;
  end if;
  -- DELETE
  if old.subject_type = 'batches' then
    raise exception '0108: parti onayı silinmez (kanıt defteri)' using errcode = 'raise_exception';
  end if;
  return old;
end $$;

drop trigger if exists approvals_parti_koru_trg on approvals;
create trigger approvals_parti_koru_trg
  before insert or update or delete on approvals
  for each row execute function approvals_parti_koru();

-- ── 3 · Karar: Onay ekranı dokunuşu (authenticated) ─────────────────────────
-- Dönüş: onaylandi · giris_yok · bulunamadi · iptal · bos_parti · muhur_uyusmuyor.
-- Başka kiracının partisi 'bulunamadi' döner (varlığı sızmaz).
create or replace function parti_onay_ver(p_batch_id uuid, p_muhur text default null)
returns text
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
declare v_owner uuid := current_owner_id(); b batches%rowtype; v_hash text; v_n integer; v_id uuid;
begin
  if v_owner is null or auth.uid() is null then return 'giris_yok'; end if;
  select * into b from batches where id = p_batch_id and owner_id = v_owner for update;
  if not found then return 'bulunamadi'; end if;
  if b.status = 'cancelled' then return 'iptal'; end if;
  v_hash := parti_metin_ozeti(b.id);
  if v_hash is null then return 'bos_parti'; end if;
  if p_muhur is not null and p_muhur is distinct from v_hash then
    perform log_event(v_owner, 'approval.muhur_uyusmuyor', b.id, jsonb_build_object('asama', 'parti_onay'), 'owner', 'warn');
    return 'muhur_uyusmuyor';
  end if;
  select count(*) into v_n from messages where batch_id = b.id and direction = 'out';
  -- clock_timestamp: aynı işlemde (ya da aynı anda) iki onayda da "en son onay" sırası belirli kalsın.
  insert into approvals (owner_id, kind, subject_type, subject_id, summary, payload, status,
                         decided_by, decided_at, content_hash)
  values (v_owner, 'message_batch', 'batches', b.id, left('Parti onayı · ' || v_n || ' ileti', 300),
          jsonb_build_object('ileti_sayisi', v_n), 'approved', auth.uid(), clock_timestamp(), v_hash)
  returning id into v_id;
  perform log_event(v_owner, 'approval.decided', v_id,
    jsonb_build_object('karar', 'approved', 'content_hash', v_hash, 'tur', 'batches', 'parti', b.id,
                       'decided_by', auth.uid()), 'owner');
  return 'onaylandi';
end $$;

-- ── 4 · Gönderim öncesi kapı (service_role) ─────────────────────────────────
-- izin=true yalnız: partinin en son onay satırı var ∧ approved ∧ content_hash = o anki metin özeti.
-- Ret her zaman events'e yazılır.
create or replace function parti_onay_gecerli(p_batch_id uuid)
returns table (izin boolean, sebep text)
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
declare r approvals%rowtype; v_owner uuid; v_hash text; v_sebep text;
begin
  select owner_id into v_owner from batches where id = p_batch_id;
  if not found then izin := false; sebep := 'parti_yok'; return next; return; end if;
  select * into r from approvals a
   where a.subject_type = 'batches' and a.kind = 'message_batch' and a.subject_id = p_batch_id
     and a.owner_id = v_owner
   order by a.decided_at desc nulls last, a.created_at desc
   limit 1;
  v_hash := parti_metin_ozeti(p_batch_id);
  if not found then v_sebep := 'onay_kaydi_yok';
  elsif r.status <> 'approved' then v_sebep := 'onaylanmadi_' || r.status;
  elsif v_hash is null or v_hash is distinct from r.content_hash then v_sebep := 'metin_degisti';
  else v_sebep := null;
  end if;
  if v_sebep is not null then
    perform log_event(v_owner, 'approval.consume_denied', p_batch_id,
      jsonb_build_object('sebep', v_sebep, 'tur', 'batches'), 'engine', 'warn');
    izin := false; sebep := v_sebep; return next; return;
  end if;
  izin := true; sebep := 'onaylandi'; return next;
end $$;

-- ── 5 · Yetkiler (en az yetki) ──────────────────────────────────────────────
revoke all on function parti_metin_ozeti(uuid)        from public, anon, authenticated;
revoke all on function approvals_parti_koru()         from public, anon, authenticated;
revoke all on function parti_onay_ver(uuid, text)     from public, anon;
revoke all on function parti_onay_gecerli(uuid)       from public, anon, authenticated;
grant execute on function parti_metin_ozeti(uuid)     to service_role;
grant execute on function parti_onay_ver(uuid, text)  to authenticated;
grant execute on function parti_onay_gecerli(uuid)    to service_role;

comment on function parti_onay_ver(uuid, text) is
  '0108: Onay ekranı dokunuşu. Sahibin oturumuyla approvals''a parti satırı (kim · zaman · metin özeti).';
comment on function parti_onay_gecerli(uuid) is
  '0108: Gönderici kapısı. Onay satırı yok ya da metin onaydan sonra değiştiyse izin=false.';
