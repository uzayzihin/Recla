-- ============================================================================
-- 0056 — RET SAYFASININ ARKA UCU  (m.9/4 — giriş istemeyen, tek tıkla ret)
-- ============================================================================
-- BULUNUŞ (2026-08-02): `owner_compliance.unsub_base_url` her iletinin altına
--   https://recla.app/ret/<token>
-- yazıyor. Ama `vercel.json` her yolu index.html'e yönlendiriyor ve index.html
-- giriş ekranı açıyor. Yani **ret bağlantısına basan alıcı giriş ekranına
-- düşüyordu.**
--
-- Yön. m.9/4 bunu açıkça yasaklıyor: ret imkânı **giriş şartına bağlanamaz.**
-- Bağlantı vardı, sayfa yoktu — en kötü hâl: uyum görünüyor ama çalışmıyor.
--
-- BU MIGRATION iki fonksiyon açar ve `anon` rolüne verir:
--   ret_durum(token)  → salt okuma. Hangi adres, hangi firma? Sayfa bunu gösterir.
--   ret_al(token)     → bastırma + lead damgası + İYS kuyruğu + olay kaydı.
--
-- ⚠️ NEDEN OTOMATİK DEĞİL DE TIKLAMAYLA:
--   Gmail/Outlook bağlantıları ÖN YÜKLER. Sayfa açılır açılmaz ret alsaydı,
--   posta istemcisinin tarayıcısı insanları istemeden listeden çıkarırdı.
--   Sayfa açılır → adres gösterilir → TEK TIK → ret alınır. m.9/4 "tek tık"
--   diyor, "sayfa açılınca" demiyor.
--
-- GÜVENLİK: token 64 haneli hex (ensure_unsub_token, iki uuid birleşimi).
--   Tahmin edilemez. Ham lead_id ASLA kullanılmaz — başkası adına ret verilirdi.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- 1) ret_durum — sayfa ne göstereceğini buradan öğrenir
-- ---------------------------------------------------------------------------
create or replace function ret_durum(p_token text)
returns table (
  gecerli    boolean,
  zaten_ret  boolean,
  adres      text,      -- maskelenmiş
  firma      text,
  gonderen   text
)
language plpgsql
stable
security definer
set search_path = public, pg_catalog
as $$
declare v_lead leads%rowtype; v_owner owners%rowtype; v_comp owner_compliance%rowtype;
begin
  if p_token is null or length(btrim(p_token)) < 32 then
    gecerli := false; zaten_ret := false; return next; return;
  end if;

  select * into v_lead from leads where unsub_token = p_token;
  if not found then
    gecerli := false; zaten_ret := false; return next; return;
  end if;

  select * into v_owner from owners where id = v_lead.owner_id;
  select * into v_comp  from owner_compliance where owner_id = v_lead.owner_id;

  gecerli   := true;
  zaten_ret := is_contact_suppressed('email', v_lead.email, v_lead.owner_id);
  -- adresi MASKELE: bağlantıyı ele geçiren biri tam adresi görmesin
  adres     := case when v_lead.email is null then null
                    else regexp_replace(v_lead.email, '^(.).*(.)@', '\1***\2@') end;
  firma     := v_lead.business_name;
  gonderen  := coalesce(v_comp.legal_name, v_owner.business_name);
  return next;
end $$;

comment on function ret_durum(text) is
  '0056: ret sayfasının okuma tarafı. Adres MASKELİ döner — token ele geçse
   bile tam adres sızmaz. Giriş istemez (m.9/4).';


-- ---------------------------------------------------------------------------
-- 2) ret_al — asıl iş. İdempotent: ikinci tık zarar vermez.
-- ---------------------------------------------------------------------------
create or replace function ret_al(p_token text)
returns table (ok boolean, mesaj text)
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
declare v_lead leads%rowtype;
begin
  if p_token is null or length(btrim(p_token)) < 32 then
    ok := false; mesaj := 'Bağlantı geçersiz.'; return next; return;
  end if;

  select * into v_lead from leads where unsub_token = p_token;
  if not found then
    ok := false; mesaj := 'Bağlantı geçersiz ya da süresi dolmuş.'; return next; return;
  end if;

  if v_lead.email is null or btrim(v_lead.email) = '' then
    ok := false; mesaj := 'Bu kayıtta e-posta adresi yok.'; return next; return;
  end if;

  -- 1) bastırma listesi  (0054 tetikleyicisi buradan İYS kuyruğuna düşürür)
  perform suppress_contact('email', v_lead.email, 'opt_out',
                           v_lead.owner_id, v_lead.id, 'inbound_keyword',
                           'ret bağlantısı tıklandı');

  -- 2) lead damgası — 'replied' YAZMAZ, last_reply_at'e DOKUNMAZ (BULGU 1)
  perform mark_lead_optout(v_lead.id);

  -- 3) denetim izi (§13.3 kontrol 3)
  perform log_event(v_lead.owner_id, 'lead.optout', v_lead.id,
                    jsonb_build_object('kanal','email','kaynak','ret_sayfasi'),
                    'lead', 'warn');

  ok := true;
  mesaj := 'Kaydedildi. Bu adrese bir daha ticari ileti gönderilmeyecek.';
  return next;
end $$;

comment on function ret_al(text) is
  '0056: tek tıkla ret. Giriş İSTEMEZ (m.9/4). İdempotent — ikinci tık zarar
   vermez. suppress_contact üzerinden 0054 tetikleyicisi İYS kuyruğuna düşürür
   (m.9/6, 3 iş günü).';


-- ---------------------------------------------------------------------------
-- 3) anon rolüne ver — ret sayfası oturumsuz çalışır
-- ---------------------------------------------------------------------------
-- ⚠️ Bu iki fonksiyon dışında `anon` hiçbir şeye erişmez. Tablolar RLS altında.
grant execute on function ret_durum(text) to anon, authenticated, service_role;
grant execute on function ret_al(text)    to anon, authenticated, service_role;


-- ---------------------------------------------------------------------------
-- 4) DOĞRULAMA — oturumsuz ret gerçekten çalışıyor mu?
-- ---------------------------------------------------------------------------
do $$
declare
  o uuid; l uuid; tok text; r record; n int;
  v_adres text := 'ret-sayfa-' || gen_random_uuid() || '@0056.test';
begin
  insert into owners (business_name) values ('__0056_dogrulama__') returning id into o;
  insert into leads (owner_id, business_name, email)
  values (o, 'Kurgu Firma', v_adres) returning id into l;

  tok := ensure_unsub_token(l);
  if tok is null or length(tok) < 32 then
    raise exception '0056 DOĞRULAMA BAŞARISIZ — jeton üretilemedi';
  end if;

  -- (a) durum okunuyor mu, adres MASKELİ mi?
  select * into r from ret_durum(tok) limit 1;
  if not r.gecerli then raise exception '0056 DOĞRULAMA BAŞARISIZ — geçerli jeton geçersiz göründü'; end if;
  if r.zaten_ret then  raise exception '0056 DOĞRULAMA BAŞARISIZ — henüz ret yokken "zaten ret" dedi'; end if;
  if r.adres = v_adres then
    raise exception '0056 DOĞRULAMA BAŞARISIZ — adres MASKELENMEDİ (%)', r.adres;
  end if;

  -- (b) ret alınıyor mu?
  select * into r from ret_al(tok) limit 1;
  if not r.ok then raise exception '0056 DOĞRULAMA BAŞARISIZ — ret alınamadı: %', r.mesaj; end if;

  -- (c) zincir tam mı? bastırma + lead durumu + İYS kuyruğu
  if not is_contact_suppressed('email', v_adres, o) then
    raise exception '0056 DOĞRULAMA BAŞARISIZ — bastırma listesine yazılmadı';
  end if;
  if (select status::text from leads where id = l) not in ('unsubscribed','rejected') then
    raise exception '0056 DOĞRULAMA BAŞARISIZ — lead durumu ret olmadı';
  end if;
  if (select last_reply_at from leads where id = l) is not null then
    raise exception '0056 DOĞRULAMA BAŞARISIZ — last_reply_at KİRLENDİ (BULGU 1 geri geldi)';
  end if;
  select count(*) into n from iys_queue where owner_id = o and op = 'remove';
  if n <> 1 then raise exception '0056 DOĞRULAMA BAŞARISIZ — İYS kuyruğuna düşmedi (% satır)', n; end if;

  -- (d) ikinci tık zarar vermiyor mu? (idempotens)
  select * into r from ret_al(tok) limit 1;
  if not r.ok then raise exception '0056 DOĞRULAMA BAŞARISIZ — ikinci tık hata verdi'; end if;
  select * into r from ret_durum(tok) limit 1;
  if not r.zaten_ret then raise exception '0056 DOĞRULAMA BAŞARISIZ — ret sonrası "zaten ret" demedi'; end if;

  -- (e) sahte jeton reddediliyor mu?
  select * into r from ret_al(repeat('f', 64)) limit 1;
  if r.ok then raise exception '0056 DOĞRULAMA BAŞARISIZ — SAHTE JETON KABUL EDİLDİ'; end if;

  delete from owners where id = o;
  delete from channel_suppressions where addr_norm like '%@0056.test';
  raise notice '0056 ✅ doğrulandı — oturumsuz ret çalışıyor, adres maskeli, zincir tam, sahte jeton reddediliyor.';
end $$;
