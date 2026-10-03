-- ============================================================================
-- 0090 — /app KAYNAK İZİ: kullanıcının /app'teki her komutu, Recla'nın her cevabı, oturum silme, iş durumu ve veritabanındaki
--        HER tablonun her yazımı/boşaltması denetim günlüğüne (events) · Realtime · kiracıya kilitli iki okuyucu
--        (kaynak_izi_oku · app_robot_hareket_oku)
-- ============================================================================
-- TASLAK · UYGULANMADI. Canlıya uygulamak ayrı "evet" ister (kullanıcı: "0090 evet").
-- SIRA (29 Eyl ölçümü): main abf058b'de son göç 0089 (#115 birleşti; canlıda robot_hareket_sayac VAR, app_robot_eslesme ve
--   kaynak_izi_oku YOK). 0090 0089'a DAYANIR (§7 robot_hareket_sayac_oku · robot_hareket_anlik_oku). #119 0091'i tutuyor (yeni tablo
--   robot_canli_nabiz): 0091 önce uygulanırsa §8 döngüsü, sonra uygulanırsa §8c olay tetiği onu izler; olay tetiği canlıda
--   kurulamadıysa okuyucu 'kapsam.izsiz' 1 sayar ve sayfa bunu yazar.
--   Göç ÖNCE denetler (§0): log_event · 0089 · her tabloya tetik yetkisi · events'in bu göçün satırlarını kabul etmesi. Biri
--   tutmazsa hiçbir şey değişmeden DURUR (tetikler kapalı-hata: uyumsuz kısıt Recla'nın bütün yazımlarını durdurabilirdi).
--   1 · "birleştir #118" → 2 · "0090 evet" → yalnız bu dosya canlıya (supabase.sh tek; uygula.sh --canli TABAN'sız KOŞULMAZ) →
--   3 · ayar satırı (§5b, Recla'nın kendi hesabı; kimlik göçte YOK) → 4 · aşağıdaki salt okuma doğrulaması.
--   Yerel: shim + origin/main'in 0001…0089 göçlerinin HEPSİ sırayla + bu dosya (iki kez) temiz koşar (test/app-kaynak-izi.test.mjs).
--   3 Eki (main e4ec8c80 birleşti, denetçi 3 Eki raporu :7): canlıda 0091 (robot_canli_nabiz) ve 0093 VAR, 0092 (outreach_*) YOK.
--   Test tabanı canlının bugünkü hâli: 0001…0089 + 0091 + 0093 → bu dosya; 0092 sonra (§8c olay tetiği 3 tablosunu izler).
--
-- Neden (kullanıcı 29 Eyl 18:0x, birebir): "the run keyboard u recla.app/app in icine tasiyoruz e o zaman orada bu isleri
--   nasil yurutucem auditable yapmamassin" · "LOG everything - every action auditable."
--   Ölçüm (29 Eyl, depo origin/main 9ea3456):
--     · /app komutu chat_messages'a yazılıyor (claude-proxy index.ts:3199 role 'user'), ama /app oturumu silebiliyor
--       (app/index.html chat_sessions.delete iki yerde) → 0003:25 "on delete cascade" komut satırlarını da siler.
--       Komut geçmişi SİLİNEBİLİR = denetlenemez.
--     · events (0001:158) ekle-yalnız (0048 §2 tetik; 0053 §3 yalnız sahibi silinmiş satırın kaskadına izin verir, KVKK m.7),
--       kiracı kendi satırını okur (0001:231 events_owner_select), yazıcı yalnız service_role/log_event (0048:401-402).
--       claude-proxy events'e HİÇ yazmıyor; yazanlar n8n akışları ve 0051/0053/0055/0056/0073 işlevleri.
--     · supabase_realtime yayını HİÇBİR göçte yok (grep 0); events yayında mı: ████ canlı katalog okuması yapılmadı.
--     · Canlı yetki (29 Eyl 18:xx salt okuma, şef ölçümü): events'te anon ve authenticated'da TRUNCATE · TRIGGER · REFERENCES ·
--       SELECT var.
--
-- Kaynak izi (ham Masters):
--   a0GjG6td · AI Graph Engineering · kareler-ocr.jsonl:7568 · "Log everything - every action auditable"
--   XJUqWH34 · ASR:78-80 · "Proof is best." / "Proxies are acceptable." / "Lying is never allowed."
--   Tetik/RPC biçimi derslerde YOK → [TÜRETİLDİ] (0048 deseni: events ekle-yalnız, tek yazıcı log_event; 0070 deseni: kiracı kilidi).
--
-- DEĞİŞİKLİK (EKLE-YALNIZ; tablo, sütun, satır silinmez; mevcut işlev gövdesi değişmez):
--   1 · app_komut_izi(): chat_messages INSERT → log_event 'app.komut' (user) · 'app.cevap' (assistant) · 'app.arac_sonucu' (tool).
--       İÇERİK KOPYALANMAZ: yalnız oturum kimliği, karakter sayısı, araç çağrısı sayısı. Oturum silinse de iz kalır.
--       AKTÖR YAZANDAN türetilir, role alanından değil: Recla'nın sunucusu (claude-proxy) service_role ile yazar (auth.uid() boş).
--       Kullanıcı oturumuyla (JWT) doğrudan yazılan mesaj (0002:24 politikası sahibin role='assistant' yazmasına izin veriyor)
--       'app.elle_mesaj' olur, aktör 'owner': sahibin elle eklediği satır izde "Recla cevap yazdı" diye GÖRÜNMEZ (denetçi R8).
--   1b · app_yazim_izi(): kullanıcı oturumuyla (JWT) yapılan HER doğrudan tablo yazımı → 'app.yazim' {tablo, islem, alan}.
--       Tablolar /app'in yazdığı yerlerin hepsi (app/index.html'den sayılır, test/app-kaynak-izi.test.mjs eşler): owners ·
--       owner_compliance (uyum_kaydet rpc'si buraya yazar; rpc gövdesi depoda yok, ████) · channels · leads · messages ·
--       batch_leads · offers · batches · upgrade_requests · chat_sessions (ekle/değiştir; silme §2'de) · chat_messages
--       (değiştir/sil; ekleme §1'de). DEĞER KOPYALANMAZ: yalnız tablo adı, işlem, değişen SÜTUN ADLARI. Tek mesaj silme ve
--       düzenleme artık iz bırakır (denetçi R9). Başka tetiğin yaptığı yazım (pg_trigger_depth() > 1) ve FK kaskadı (ebeveyn
--       satırı artık yok: "on delete cascade" silmesi, "on delete set null" boşaltması) ayrıca yazılmaz: asıl hareket zaten izde.
--       Recla'nın sunucu yazımları (service_role · doğrudan bağlantı) bu tetikte YOK: §8'de.
--   2 · app_oturum_silme_izi(): chat_sessions DELETE → 'app.oturum_silindi' (silinen mesaj sayısı: YALNIZ oturum sahibinin
--       satırları; başka kiracının aynı oturum kimliğine yazdığı satır sayılmaz, denetçi R5). Silme de harekettir.
--       Sahip silinirken (owners → chat_sessions kaskadı) iz yazılmaz: sahip satırı yoktur, KVKK imhası durmaz (0053 §3).
--   3 · is_durum_izi(): batches INSERT / status değişimi → 'is.durum' (eski · yeni: batch_status kümesi, serbest metin yok).
--   0c · KİM (E3 AKTÖR, 30 Eyl · denetçi 29 Eyl 23:58 hükmü incomplete): iz_kim(). 2 · 3 · 5b · 8 · 8b'nin aktörü ölçülenden ya da
--       yazanın bildiriminden yazılır; bilinmiyorsa BOŞ kalır. Bu göçün hiçbir tetiği 'system' yazmaz (tahmindi: sahibin
--       "Onayla & gönder"i ile Recla'nın zamanlı işi aynı satırı bırakıyordu). Kimlik taşıma: Recla sunucusu (claude-proxy) her
--       isteğine x-recla-uc · x-recla-aktor · x-recla-uid başlıklarını koyar (PostgREST bunları işlem içi 'request.headers'
--       ayarına yazar), onay ve elle gönderim uçlarında batches.approved_by'a oturum sahibinin giriş kimliğini yazar. Başlık YALNIZ
--       service_role isteğinde okunur; 'owner' için bildirilen kimlik satırın sahibinin giriş kimliği olmalıdır. Başlığın canlıda
--       Supabase kapısından veritabanına ulaştığı ████ ölçülmedi (claude-proxy dağıtılmadı): ulaşmazsa aktör boş kalır (yanlış
--       yazılmaz), onay satırı yine approved_by'dan sahibini taşır ('kanit': 'onay_alani').
--   4 · events → supabase_realtime, SÜTUN LİSTESİYLE (id · owner_id · type · actor · severity · created_at): payload yayına girmez.
--       Realtime'ın sütun listesine uyduğu ████ ölçülmedi; istemci olayı yalnız "yeniden oku" tetiği sayar, satırı basmaz.
--   5 · Yetki temizliği: anon events'e hiç dokunmaz; authenticated yalnız SELECT (TRUNCATE · TRIGGER · REFERENCES geri alınır).
--   6 · kaynak_izi_oku(p_once, p_n, p_ayrinti): SECURITY INVOKER (RLS uygulanır) + açık kiracı süzgeci. Ayrıntı (debug) satırları
--       varsayılan listede yok (sayısı + son anı 'ayrinti'); 'kapsam' katalogdan ölçülür (izlenen/izlenmeyen tablo · giriş izi ·
--       yeni tablo tetiği; izlenmeyenin adı yalnız Recla hesabında). payload DÖNMEZ (n8n olaylarında
--       e-posta/telefon olabilir); yalnız id · zaman · tür · aktör · ciddiyet · atlanan kontrol sayısı · ref + son_hareket + simdi.
--       Kapalı kümeli türlerin kapalı alanları ayrıca döner: app.yazim · sunucu.yazim → tablo · islem · alan (sütun adları)
--       (+ sunucu.yazim'de yol · kim) · is.durum → eski · yeni (batch_status) · app.elle_mesaj → rol (chat_role) ·
--       ayar.robot_defteri → islem · sahip. Serbest metin yok. Ayar satırı 'recla' olan hesap sahipsiz sunucu izini de okur (§8).
--       KİM'in dayanağı (§0c) sunucu.yazim · is.durum · app.oturum_silindi · ayar.robot_defteri'nde döner: yol · kim · uc (biçim
--       denetimli uç adı) · oturum (sahibin doğrulanmış oturumu) · kanit ('onay_alani'). Giriş kimliği dönmez. surum 3.
--   5b · AYAR SATIRI: app_robot_eslesme (owner_id → sahip kodu) = Recla'nın kendi hesabını robot defterine bağlayan tek satır.
--       Sahip kimliği göçe GÖMÜLMEZ; göçten sonra service_role ile yazılır (canlıda 4 owners, 4'ü "Recla" adlı; hangisi ████).
--       Kiracı tabloyu okuyamaz/yazamaz; owners.business_name kiracının yazdığı alan olduğu için ada göre bağ YOK. Bağlama,
--       değiştirme, kaldırma izde: 'ayar.robot_defteri' {islem, sahip, yol, kim} (aktör §0c: bildirilmediyse boş; warn).
--       recla_hesabi_mi(): oturumdaki hesap sahip = 'recla' ile bağlı mı (RLS ve okuyucular buna dayanır).
--   7 · app_robot_hareket_oku(n): Recla robot defteri yalnız EŞLENMİŞ hesapta görünür (sözleşme §4 KARAR-f).
--       Sözleşme "robot_hareket_musteri.owner_id" diyordu; o tablonun kod CHECK'i 'recla'yı dışlıyor (0083:159), bu yüzden
--       eşleme ayrı tabloda (§5b). Eşleme yoksa okuyucu {"eslesme": false} döner, satır 0. Okuyucu robot_hareket_sahip_oku'nun
--       cevabından yalnız kapalı kümeli alanları taşır (zaman · robot · tur · sonuc · etiket · tr · kanit_yolu + son_yazim ·
--       kosan); ozet, pr, sahip, musteri_adlari ÇIKMAZ. sahip = 'recla' eşlemesinde ek olarak 0089'un sayacı (birim → asla
--       azalmayan toplam + ölçüm zamanı) ve anlığı (şu an koşan sınıf sınıf · ölçülemeyen sınıf kodları · son 60 sn) döner;
--       ikisi Recla'nın bütünü olduğu için müşteri portalı eşlemesinde (ör. 'supervise') DÖNMEZ. 0090 bu yüzden 0089'a dayanır.
--   0 · ön denetim (yukarıda) · 0b · iz_oturum(): oturum kimliği, yol, kim, bildirim (uc · adina · bildirilen); HATA VERMEZ (canlı
--       auth.uid() bozuk JWT metninde hata verir; tetikte kullanılsaydı sunucu yazımı düşerdi, doğrulayıcı 29 Eyl). Bütün tetikler
--       bunu kullanır.
--   5c · events TRUNCATE yasak (0048 UPDATE/DELETE'i durduruyordu; boşaltma satır tetiği çalıştırmaz).
--   8 · sunucu_yazim_izi(): public şemasındaki HER tablonun (events ve app_robot_eslesme hariç; ikisi de kendisi iz) her INSERT ·
--       UPDATE · DELETE'i → 'sunucu.yazim' {tablo, islem, alan, yol, kim, uc, oturum}; her TRUNCATE'i → {tablo, islem 'bosalt'}. Kod yolundan
--       bağımsız (Postgres tetiği): claude-proxy (106 yazım) · n8n (robot defteri dahil) · wa-worker · /app · elle SQL. Değer, içerik,
--       kişisel veri yok; satır kimliği uuid (ref_id) ya da tamsayı (satir). Sahipli satırın izi sahibinin /app'inde; sahipsiz
--       satırın izi yalnız ayar satırı 'recla' olan hesapta (politika events_recla_sahipsiz_select). Oturumlu (JWT) yazımı §1b
--       izlemiyorsa burada 'app.yazim' olur. Robot sayaç/durum tabloları, canlı pano nabzı (0091) ve etkinlik yoklaması 'debug'
--       (ayrıntı: kayıtta, varsayılan listede yok; sayısı ve son anı sayfada).
--   8b · giris_hesabi_izi(): auth.users (Supabase giriş sistemi) ekle · değiştir (sütun adı) · sil → 'sunucu.yazim' tablo 'auth.users';
--       kurulabilirse (yetki ████ canlıda ölçülmedi). AÇIK-HATA: iz yazılamazsa giriş durmaz.
--   8c · olay tetiği: sonradan açılan public tablo kendiliğinden izlenir (kurulabilirse; okuyucu ölçer).
--   İzlenmeyen (sayfada yazar): okumalar · şema değişiklikleri · auth şemasının öteki tabloları (oturum, yenileme belirteci) ·
--       depolama (storage) · okuyucunun 'kapsam.izsiz' saydığı tablolar.
--   AKTÖR SINIRI (sayfada yazar): kendini bildirmeyen yazanın aktörü boştur. Bugün bildiren yalnız Recla sunucusu (claude-proxy,
--       dağıtılınca); n8n akışları · wa-worker · yönetici SQL'i · Supabase giriş sistemi bildirmez. Sohbette verilen onayı Recla'nın
--       aracı uygular: izde aktör 'model' (oturum: sahibin doğrulanmış oturumu), approved_by yazılmaz. WhatsApp'tan gelen sahip
--       komutunun yaptığı yazımlarda oturum doğrulanmaz (numara eşleşmesi): aktör boş, uç adı izde (komutun kendisi §1'de rolüyle
--       'owner'). n8n akışlarının log_event'le yazdığı genel 'system' etiketi kimin yaptığını söylemez: sayfa "████ bilinmiyor" basar.
--
-- NASIL DOĞRULANIR
--   yerel: node --test test/app-kaynak-izi.test.mjs (PG16: shim + CANLI auth.uid() tanımı + 0001…0089 hepsi sırayla + bu dosya ×2;
--          T01-T66 + E1 + ön denetim + kırmızı mutasyonlar; E3 AKTÖR: T57-T66)
--   canlı (uygulamadan ÖNCE, salt okuma; §0 bunları göç anında da sınar):
--     select conname, pg_get_constraintdef(oid) from pg_constraint where conrelid = 'public.events'::regclass and contype = 'c';
--     select c.relname from pg_class c join pg_namespace n on n.oid = c.relnamespace where n.nspname = 'public' and c.relkind in ('r','p')
--       and not has_table_privilege(c.oid, 'TRIGGER');                              → 0 satır
--   canlı (uygulandıktan sonra, salt okuma):
--     select pubname, tablename, attnames from pg_publication_tables where pubname = 'supabase_realtime' and tablename = 'events';
--     select grantee, privilege_type from information_schema.role_table_grants where table_name = 'events'
--       and grantee in ('anon','authenticated');                                  → yalnız authenticated · SELECT
--     select count(*) from events where type like 'app.%';                         → /app'te bir komut yazınca artar
--     select type, payload->>'tablo', count(*) from events where type = 'app.yazim' group by 1, 2;  → /app'te bir kayıt değişince artar
--     select payload->>'yol', payload->>'kim', payload->>'tablo', count(*) from events where type = 'sunucu.yazim' group by 1, 2, 3;
--                                                                                  → Recla sunucusu/akışı yazınca artar (kim ölçülür)
--     select actor, payload->>'uc', payload->>'oturum', payload->>'kanit', count(*) from events
--      where type in ('is.durum', 'sunucu.yazim', 'app.oturum_silindi') and created_at > now() - interval '1 day' group by 1, 2, 3, 4;
--                                                  → E3 AKTÖR: /app'te "Onayla & gönder"den sonra actor 'owner' · uc 'approve-batch'
--                                                    (başlık ulaştıysa) ya da kanit 'onay_alani'; actor 'system' 0 satır
--     select count(*) from batches where status in ('approved', 'sent') and approved_at > now() - interval '1 day' and approved_by is null;
--                                                  → claude-proxy dağıtıldıktan sonra /app'ten onaylanan partilerde 0
--     select count(*) from pg_trigger where tgname = 'sunucu_yazim_izi_trg';       → public tablo sayısı − 2 (events · app_robot_eslesme)
--     select tgname from pg_trigger where tgrelid = 'auth.users'::regclass and tgname = 'giris_hesabi_izi_trg';   → 1 satır ya da ████
--     select evtname from pg_event_trigger where evtname = 'sunucu_yazim_izi_yeni_tablo_trg';                       → 1 satır ya da ████
--
-- ROLLBACK (sıra önemli; yazılmış events satırları KALIR, ekle-yalnız)
--   drop function if exists app_robot_hareket_oku(integer); drop function if exists kaynak_izi_oku(bigint, integer, boolean);
--   drop policy if exists events_recla_sahipsiz_select on events;
--   drop policy if exists events_owner_select on events; create policy events_owner_select on events for select using (owner_id = current_owner_id());
--   drop index if exists events_iz_liste_idx; drop index if exists events_iz_ayrinti_idx;
--   drop index if exists events_iz_sahipsiz_idx; drop index if exists events_iz_sahipsiz_ayrinti_idx;
--   drop event trigger if exists sunucu_yazim_izi_yeni_tablo_trg; drop function if exists sunucu_yazim_izi_yeni_tablo();
--   drop trigger if exists giris_hesabi_izi_trg on auth.users; drop function if exists giris_hesabi_izi();
--   do $$ declare t regclass; begin for t in select tgrelid::regclass from pg_trigger where tgname = 'sunucu_yazim_izi_trg' loop
--     execute format('drop trigger if exists sunucu_yazim_izi_trg on %s', t);
--     execute format('drop trigger if exists sunucu_bosaltma_izi_trg on %s', t); end loop; end $$;
--   drop function if exists sunucu_yazim_izi_kur(regclass); drop function if exists sunucu_yazim_izi(); drop function if exists sunucu_bosaltma_izi();
--   drop trigger if exists events_bosaltma_yasak_trg on events; drop function if exists events_bosaltma_yasak();
--   drop function if exists recla_hesabi_mi(); drop table if exists app_robot_eslesme; drop function if exists app_robot_eslesme_izi();
--   drop trigger if exists is_durum_izi_trg on batches;              drop function if exists is_durum_izi();
--   drop trigger if exists app_oturum_silme_izi_trg on chat_sessions; drop function if exists app_oturum_silme_izi();
--   drop trigger if exists app_komut_izi_trg on chat_messages;        drop function if exists app_komut_izi();
--   do $$ declare t text; begin foreach t in array array['owners','owner_compliance','channels','leads','messages','batch_leads',
--     'offers','batches','upgrade_requests','chat_sessions','chat_messages'] loop
--     execute format('drop trigger if exists app_yazim_izi_trg on %I', t); end loop; end $$;
--   drop function if exists app_yazim_izi(); drop function if exists iz_kim(jsonb, uuid); drop function if exists iz_oturum();
--   alter publication supabase_realtime drop table public.events;      -- yalnız bu göç eklediyse
-- ============================================================================


-- ── 0 · ön denetim: canlı şema bu göçü kaldırır mı (HİÇBİR DEĞİŞİKLİKTEN ÖNCE) ─────────────────────────
-- Tetikler bilerek kapalı-hata çalışır (iz yazılamazsa asıl yazım durur: izsiz yazım olmaz). Bu yüzden canlıda uyumsuz bir kısıt
-- Recla'nın bütün yazımlarını durdurabilirdi (doğrulayıcı 29 Eyl notu). Göç önce dener, uymazsa HİÇBİR ŞEY değişmeden durur:
--   a · 0048 log_event ve 0089 okuyucuları var mı · b · izlenecek her tabloya tetik kurulabilir mi (TRIGGER yetkisi)
--   c · events bu göçün yazacağı her tür × aktör × ciddiyet'i kabul ediyor mu (canlı CHECK kısıtları): deneme satırları GERİ ALINIR
--       (events.id dizisi ilerler: numara boşluğu kalır, satır kalmaz).
do $$
declare
  v_yok text;
begin
  if to_regprocedure('public.log_event(uuid,text,uuid,jsonb,text,text,uuid,text[],text[])') is null then
    raise exception '0090 DURDU: log_event (0048) yok';
  end if;
  if to_regprocedure('public.robot_hareket_sayac_oku()') is null or to_regprocedure('public.robot_hareket_anlik_oku()') is null then
    raise exception '0090 DURDU: 0089 okuyucuları yok (robot_hareket_sayac_oku · robot_hareket_anlik_oku): önce 0089';
  end if;
  select string_agg(format('%I', c.relname), ', ' order by c.relname) into v_yok
    from pg_class c join pg_namespace n on n.oid = c.relnamespace
   where n.nspname = 'public' and c.relkind in ('r', 'p') and not c.relispartition
     and c.relname not in ('events', 'app_robot_eslesme')
     and not exists (select 1 from pg_depend d where d.classid = 'pg_class'::regclass and d.objid = c.oid and d.deptype = 'e')
     and not has_table_privilege(c.oid, 'TRIGGER');
  if v_yok is not null then
    raise exception '0090 DURDU: şu tablolara tetik kurulamıyor (TRIGGER yetkisi yok), izsiz kalırlardı: %', v_yok;
  end if;
  begin
    perform log_event(null, x.tur, null, '{}'::jsonb, x.aktor, x.ciddiyet)
       from (values ('app.komut', 'owner', 'info'), ('app.cevap', 'model', 'info'), ('app.arac_sonucu', 'engine', 'info'),
                    ('app.elle_mesaj', 'owner', 'warn'), ('app.yazim', 'owner', 'info'), ('app.yazim', 'owner', 'warn'))
            x(tur, aktor, ciddiyet);
    -- §0c: bu dört türün aktörü ölçülenden ya da bildirilenden yazılır; bilinmiyorsa BOŞ (canlıda actor boş geçilemiyorsa göç durur).
    perform log_event(null, t.tur, null, '{}'::jsonb, a.aktor, t.ciddiyet)
       from (values ('app.oturum_silindi', 'warn'), ('is.durum', 'info'), ('ayar.robot_defteri', 'warn'),
                    ('sunucu.yazim', 'debug'), ('sunucu.yazim', 'info'), ('sunucu.yazim', 'warn')) t(tur, ciddiyet)
      cross join (values ('owner'), ('model'), ('cron'), ('engine'), (null)) a(aktor);
    raise exception using errcode = 'P0001', message = '0090-on-denetim-geri-al';
  exception when others then
    if sqlerrm is distinct from '0090-on-denetim-geri-al' then
      raise exception '0090 DURDU: events bu göçün iz satırını kabul etmiyor (%): %', sqlstate, sqlerrm;
    end if;
  end;
end $$;


-- ── 0b · oturum · yol · kim · bildirim: HATA VERMEZ ─────────────────────────
-- Canlı Supabase auth.uid() request.jwt.claims'i ::jsonb'ye çevirir; bozuk metinde ya da uuid olmayan 'sub'da HATA verir. Tetik
-- gövdesinde auth.uid() kullanılsaydı Recla'nın sunucu yazımı (service_role · doğrudan bağlantı) bozuk bir ayar yüzünden DÜŞERDİ
-- (doğrulayıcı 29 Eyl: 0090 öncesi düşmeyen yazım). iz_oturum() aynı ayarları okur, geçerli JWT'de auth.uid() ile aynı kimliği
-- döner; bozuk metinde hata vermez: oturum yok sayılır, yol 'diger' yazılır, yazım DURMAZ ve iz yine yazılır.
-- Dönüş: {"uid": <uuid|null>, "yol": api | ziyaretci | giris | dogrudan | diger, "kim": <rol adı>,
--         "uc": <uç ya da akış adı>, "adina": <uuid>, "bildirilen": owner | model | cron | engine}
--   yol = 'api' (API anahtarıyla, PostgREST service_role: claude-proxy · Edge) · 'ziyaretci' (anon anahtarı) · 'giris' (Supabase giriş
--         sistemi, oturum rolü supabase_auth_admin) · 'dogrudan' (JWT'siz doğrudan bağlantı: n8n akışları · zamanlı iş · göç · yönetici
--         SQL'i; hangisi olduğu AYRILMAZ) · 'diger' (başka JWT rolü ya da okunamayan JWT metni)
--   kim = JWT'deki rol ya da doğrudan bağlantının oturum rolü (yalnız ^[a-z_][a-z0-9_]{0,62}$ biçiminde; değilse yazılmaz)
-- BİLDİRİM (E3 AKTÖR, 30 Eyl): Recla'nın sunucusu veritabanına service_role ile yazar; veritabanı oturum sahibini GÖREMEZ. Sahibin
--   "Onayla & gönder"i ile Recla'nın zamanlı işi bu yüzden aynı izi bırakıyordu (denetçi 29 Eyl, yerel ölçüm 30 Eyl). Yazan kendini
--   bildirir; bildirim yalnız İKİ yoldan okunur, ötekinde YOK SAYILIR:
--     yol 'api' (service_role anahtarı olan istek) → PostgREST'in işlem içi 'request.headers' ayarı:
--        x-recla-uc (uç adı) · x-recla-aktor (owner | model | cron | engine) · x-recla-uid (sunucunun oturumunu doğruladığı
--        hesap sahibinin giriş kimliği). Kiracının (authenticated) ya da ziyaretçinin (anon) gönderdiği aynı adlı başlık okunmaz.
--     yol 'dogrudan' (JWT'siz bağlantı) → işlem içi özel ayar: recla.uc (akış adı) · recla.aktor (YALNIZ cron | engine; doğrudan
--        bağlantı sahip ya da model adına yazamaz). Bugün depodaki hiçbir akış bu ayarı yazmıyor: akışların izi aktörsüz kalır.
--        KURAL: yalnız `set local` (işlem içi). Oturum düzeyinde `set` havuzlu bağlantıda sonraki yazana sızar; current_setting
--        ikisini ayırmaz: ilk bildiren akış eklenirken kural o akışın sınamasına yazılmalı (sınayıcı 30 Eyl notu).
--   uc yalnız ^[a-z0-9][a-z0-9/_-]{0,47}$ biçiminde; adina yalnız uuid biçiminde. Bozuk başlık metni yazımı DURDURMAZ (bildirim yok sayılır).
create or replace function iz_oturum()
returns jsonb
language plpgsql
stable
set search_path = public, pg_catalog
as $$
declare
  v_sub text := nullif(current_setting('request.jwt.claim.sub', true), '');
  v_rol text := nullif(current_setting('request.jwt.claim.role', true), '');
  v_cl  text := nullif(current_setting('request.jwt.claims', true), '');
  v_bs  text := nullif(current_setting('request.headers', true), '');
  v_j   jsonb;
  v_h   jsonb;
  v_bozuk boolean := false;
  v_yol text;
  v_kim text;
  v_uc  text;
  v_adina text;
  v_bil text;
begin
  if v_cl is not null and (v_sub is null or v_rol is null) then
    begin
      v_j := v_cl::jsonb;
      if jsonb_typeof(v_j) = 'object' then
        if v_sub is null and jsonb_typeof(v_j->'sub') = 'string' then v_sub := v_j->>'sub'; end if;
        if v_rol is null and jsonb_typeof(v_j->'role') = 'string' then v_rol := v_j->>'role'; end if;
      else
        v_bozuk := true;
      end if;
    exception when others then
      v_bozuk := true;                                     -- bozuk JWT metni: yazım durmaz
    end;
  end if;
  if v_sub !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then v_sub := null; end if;
  if v_rol !~ '^[a-z_][a-z0-9_]{0,62}$' then v_rol := null; end if;
  v_yol := case when v_rol = 'service_role' then 'api'
                when v_rol = 'anon' then 'ziyaretci'
                when v_rol is not null or v_bozuk then 'diger'
                when session_user::text = 'supabase_auth_admin' then 'giris'
                else 'dogrudan' end;
  v_kim := coalesce(v_rol, session_user::text);
  if v_kim !~ '^[a-z_][a-z0-9_]{0,62}$' then v_kim := null; end if;
  -- Bildirim: yalnız service_role isteğinin başlığı ve JWT'siz doğrudan bağlantının işlem içi ayarı.
  if v_yol = 'api' and v_bs is not null then
    begin
      v_h := v_bs::jsonb;
      if jsonb_typeof(v_h) = 'object' then
        select max(b.v) filter (where lower(b.k) = 'x-recla-uc'), max(b.v) filter (where lower(b.k) = 'x-recla-uid'),
               max(b.v) filter (where lower(b.k) = 'x-recla-aktor')
          into v_uc, v_adina, v_bil
          from jsonb_each_text(v_h) b(k, v);
      end if;
    exception when others then
      v_uc := null; v_adina := null; v_bil := null;        -- bozuk başlık metni: bildirim yok sayılır, yazım durmaz
    end;
    if v_bil not in ('owner', 'model', 'cron', 'engine') then v_bil := null; end if;
  elsif v_yol = 'dogrudan' then
    v_uc  := nullif(current_setting('recla.uc', true), '');
    v_bil := nullif(current_setting('recla.aktor', true), '');
    if v_bil not in ('cron', 'engine') then v_bil := null; end if;   -- doğrudan bağlantı sahip ya da model adına yazamaz
  end if;
  if v_uc !~ '^[a-z0-9][a-z0-9/_-]{0,47}$' then v_uc := null; end if;
  if v_adina !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then v_adina := null; end if;
  return jsonb_strip_nulls(jsonb_build_object('uid', v_sub, 'yol', v_yol, 'kim', v_kim,
                                              'uc', v_uc, 'adina', lower(v_adina), 'bildirilen', v_bil));
end $$;

revoke all on function iz_oturum() from public, anon, authenticated;


-- ── 0c · KİM: izin aktörü (E3 AKTÖR) · 'system' TAHMİNİ YOK ─────────────────
-- Aktör ölçülenden yazılır, bilinmiyorsa BOŞ bırakılır (sayfa "████ bilinmiyor" der). Sıra:
--   1 · kullanıcı oturumu (JWT 'sub'): yazan hesap sahibinin kendisi → 'owner' (yol · kim yazılmaz: eski davranış).
--   2 · sunucu 'owner' bildirdi VE bildirdiği giriş kimliği satırın sahibinin giriş kimliği → 'owner'. Kimlik tutmuyorsa (başka
--       hesabın satırı, kimliksiz bildirim, sahibi olmayan boşaltma) aktör BOŞ: bildirim tek başına sahip yapmaz. Sahipsiz satır
--       (§8) bildirilen kimliğin hesabına yazılır (oturumlu JWT yazımıyla aynı kural); o hesapta aktör 'owner' olur.
--   3 · sunucu ya da akış 'model' · 'cron' · 'engine' bildirdi → o (Recla'nın kendi işi: sohbette seçtiği araç · zamanlı iş ·
--       gelen mesaj ve ödeme bildirimi).
--   4 · hiçbiri → BOŞ. Yazanın yolu (yol · kim) ve bildirdiyse uç adı (uc) yine izde.
-- SINIR: 'owner' (2) veritabanının kendi ölçümü DEĞİL, Recla sunucusunun bildirimidir: sunucu oturumu Supabase giriş sistemine
--   doğrulatır (auth.getUser), kimliği başlıkla taşır; veritabanı yalnız o kimliğin satırın sahibine ait olduğunu denetler.
-- Dönüş: {"aktor": owner | model | cron | engine | null, "ek": {yol, kim, uc, oturum}}
--   oturum = true: sunucu bu yazımı satırın sahibinin doğrulanmış oturumunda yaptığını bildirdi (aktör model olsa da).
--   Giriş kimliği (adina) ize YAZILMAZ.
create or replace function iz_kim(p_o jsonb, p_sahip uuid)
returns jsonb
language plpgsql
stable
set search_path = public, pg_catalog
as $$
declare
  v_b text := p_o->>'bildirilen';
  v_oturumlu boolean := false;
begin
  if p_o->>'uid' is not null then
    return jsonb_build_object('aktor', 'owner', 'ek', '{}'::jsonb);
  end if;
  if p_o->>'adina' is not null and p_sahip is not null then
    v_oturumlu := exists (select 1 from owners o where o.id = p_sahip and o.auth_user_id = (p_o->>'adina')::uuid);
  end if;
  return jsonb_build_object(
    'aktor', case when v_b = 'owner' then case when v_oturumlu then 'owner' end
                  when v_b in ('model', 'cron', 'engine') then v_b end,
    'ek', jsonb_strip_nulls(jsonb_build_object('yol', p_o->>'yol', 'kim', p_o->>'kim', 'uc', p_o->>'uc',
                                               'oturum', case when v_oturumlu then true end)));
end $$;

revoke all on function iz_kim(jsonb, uuid) from public, anon, authenticated;


-- ── 1 · komut izi ───────────────────────────────────────────────────────────
create or replace function app_komut_izi()
returns trigger
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
begin
  if (iz_oturum()->>'uid') is not null then
    -- Kullanıcı oturumuyla (JWT) doğrudan yazılmış: Recla'nın sunucusu yazmadı. Rol ne olursa olsun aktör sahibin kendisi.
    perform log_event(
      new.owner_id, 'app.elle_mesaj', new.id,
      jsonb_build_object('oturum', new.session_id, 'rol', new.role::text,
                         'karakter', coalesce(char_length(new.content), 0)),
      'owner', 'warn');
    return null;
  end if;
  perform log_event(
    new.owner_id,
    case new.role::text when 'user' then 'app.komut' when 'assistant' then 'app.cevap' else 'app.arac_sonucu' end,
    new.id,
    jsonb_build_object(
      'oturum',   new.session_id,
      'karakter', coalesce(char_length(new.content), 0),
      'arac',     case when jsonb_typeof(new.tool_use) = 'array' then jsonb_array_length(new.tool_use) else 0 end),
    case new.role::text when 'user' then 'owner' when 'assistant' then 'model' else 'engine' end,
    'info');
  return null;
end $$;

revoke all on function app_komut_izi() from public, anon, authenticated;

drop trigger if exists app_komut_izi_trg on chat_messages;
create trigger app_komut_izi_trg
  after insert on chat_messages
  for each row execute function app_komut_izi();


-- ── 1b · /app'in her doğrudan tablo yazımı (kullanıcı oturumuyla) ───────────
-- Değer kopyalanmaz: yalnız tablo adı, işlem (ekle · degistir · sil) ve değişen sütun ADLARI.
create or replace function app_yazim_izi()
returns trigger
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
declare
  v_satir jsonb := case when tg_op = 'DELETE' then to_jsonb(old) else to_jsonb(new) end;
  v_eski  jsonb := case when tg_op = 'UPDATE' then to_jsonb(old) end;
  v_sahip uuid;
  v_ref   uuid;
  v_alan  text[];
  v_var   boolean;
  fk      record;
begin
  if pg_trigger_depth() > 1 then return null; end if;      -- başka tetiğin yaptığı yazım: asıl hareket zaten izde
  if (iz_oturum()->>'uid') is null then return null; end if;  -- sunucu yazımı (service_role · doğrudan): §8'in işi

  -- Kaskad (FK "on delete cascade"): ebeveyn satırı artık yoksa bu silme ebeveynin silinmesidir; o hareket kendi izinde
  -- (oturum silme §2, müşteri adayı silme bu tetik). RI kaskadı tetiği dışarıdaki sorgunun seviyesinde koşturur
  -- (pg_trigger_depth() 1 kalır), bu yüzden ayrı denetlenir.
  if tg_op = 'DELETE' then
    for fk in select c.confrelid::regclass as ebeveyn, pa.attname as ecol, ca.attname as col,
                     format_type(pa.atttypid, pa.atttypmod) as tip
                from pg_constraint c
                join pg_attribute ca on ca.attrelid = c.conrelid  and ca.attnum = c.conkey[1]
                join pg_attribute pa on pa.attrelid = c.confrelid and pa.attnum = c.confkey[1]
               where c.conrelid = tg_relid and c.contype = 'f' and c.confdeltype = 'c' and cardinality(c.conkey) = 1
    loop
      if v_satir->>fk.col is not null then
        execute format('select exists (select 1 from %s where %I = ($1)::%s)', fk.ebeveyn, fk.ecol, fk.tip)
           into v_var using v_satir->>fk.col;
        if not v_var then return null; end if;
      end if;
    end loop;
  end if;

  v_sahip := case tg_table_name
               when 'owners'      then (v_satir->>'id')::uuid
               when 'batch_leads' then (select b.owner_id from batches b where b.id = (v_satir->>'batch_id')::uuid)
               else (v_satir->>'owner_id')::uuid
             end;
  if v_sahip is null or not exists (select 1 from owners o where o.id = v_sahip) then return null; end if;

  v_ref := case
             when tg_table_name = 'owner_compliance' then v_sahip
             when tg_table_name = 'batch_leads' then (v_satir->>'batch_id')::uuid
             when (v_satir->>'id') ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then (v_satir->>'id')::uuid
           end;

  if tg_op = 'UPDATE' then
    select coalesce(array_agg(y.k order by y.k), '{}') into v_alan
      from jsonb_each(v_satir) y(k, v)
     where v_eski->y.k is distinct from y.v
       and y.k <> 'updated_at'
       and not (tg_table_name = 'batches' and y.k = 'status');   -- durum değişimi §3'te (eski · yeni ile)
    -- Kaskad (FK "on delete set null"): sütun boşa döndü VE eski ebeveyn artık yok → ebeveynin silinmesi, bu satırın hareketi değil.
    if exists (select 1 from unnest(v_alan) k where v_satir->>k is null) then   -- yük: katalog yalnız bir sütun boşa döndüyse okunur
      for fk in select c.confrelid::regclass as ebeveyn, pa.attname as ecol, ca.attname as col,
                       format_type(pa.atttypid, pa.atttypmod) as tip
                  from pg_constraint c
                  join pg_attribute ca on ca.attrelid = c.conrelid  and ca.attnum = c.conkey[1]
                  join pg_attribute pa on pa.attrelid = c.confrelid and pa.attnum = c.confkey[1]
                 where c.conrelid = tg_relid and c.contype = 'f' and c.confdeltype = 'n' and cardinality(c.conkey) = 1
      loop
        if fk.col = any(v_alan) and v_satir->>fk.col is null and v_eski->>fk.col is not null then
          execute format('select exists (select 1 from %s where %I = ($1)::%s)', fk.ebeveyn, fk.ecol, fk.tip)
             into v_var using v_eski->>fk.col;
          if not v_var then v_alan := array_remove(v_alan, fk.col::text); end if;
        end if;
      end loop;
    end if;
    if cardinality(v_alan) = 0 then return null; end if;
  elsif tg_op = 'INSERT' and tg_table_name = 'batches' then
    return null;                                                  -- partinin oluşması §3'te
  end if;

  perform log_event(
    v_sahip, 'app.yazim', v_ref,
    jsonb_build_object('tablo', tg_table_name,
                       'islem', case tg_op when 'INSERT' then 'ekle' when 'UPDATE' then 'degistir' else 'sil' end)
      || case when tg_op = 'UPDATE' then jsonb_build_object('alan', to_jsonb(v_alan)) else '{}'::jsonb end,
    'owner',
    case when tg_op = 'DELETE' or (tg_op = 'UPDATE' and 'content' = any(v_alan)) then 'warn' else 'info' end);
  return null;
end $$;

revoke all on function app_yazim_izi() from public, anon, authenticated;

do $$
declare
  t record;
begin
  for t in select * from (values
      ('owners',           'insert or update'),
      ('owner_compliance', 'insert or update or delete'),
      ('channels',         'insert or update or delete'),
      ('leads',            'insert or update or delete'),
      ('messages',         'insert or update or delete'),
      ('batch_leads',      'insert or update or delete'),
      ('offers',           'insert or update or delete'),
      ('batches',          'insert or update or delete'),
      ('upgrade_requests', 'insert or update or delete'),
      ('chat_sessions',    'insert or update'),
      ('chat_messages',    'update or delete')) x(tablo, islem)
  loop
    if to_regclass('public.' || t.tablo) is not null then
      execute format('drop trigger if exists app_yazim_izi_trg on public.%I', t.tablo);
      execute format('create trigger app_yazim_izi_trg after %s on public.%I for each row execute function app_yazim_izi()',
                     t.islem, t.tablo);
    end if;
  end loop;
end $$;


-- ── 2 · oturum silme izi ────────────────────────────────────────────────────
create or replace function app_oturum_silme_izi()
returns trigger
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
declare
  v_k jsonb;
begin
  -- Sahip silinirken (owners → chat_sessions kaskadı) sahip satırı artık yok: iz yazılmaz, silme durmaz.
  if exists (select 1 from owners o where o.id = old.owner_id) then
    v_k := iz_kim(iz_oturum(), old.owner_id);              -- aktör ölçülenden; bilinmiyorsa boş (§0c: 'system' tahmini yok)
    perform log_event(
      old.owner_id, 'app.oturum_silindi', old.id,
      jsonb_build_object('mesaj', (select count(*) from chat_messages m where m.session_id = old.id and m.owner_id = old.owner_id))
        || (v_k->'ek'),
      v_k->>'aktor',
      'warn');
  end if;
  return old;
end $$;

revoke all on function app_oturum_silme_izi() from public, anon, authenticated;

drop trigger if exists app_oturum_silme_izi_trg on chat_sessions;
create trigger app_oturum_silme_izi_trg
  before delete on chat_sessions
  for each row execute function app_oturum_silme_izi();


-- ── 3 · iş durumu izi ───────────────────────────────────────────────────────
-- KİM (E3 AKTÖR): §0c. Ek kanıt, ONAY ALANI: batches.approved_by (0048:352, giriş kimliği) bu yazımda dolduysa ya da değiştiyse VE
-- satırın sahibinin giriş kimliğiyse onaylayan hesap sahibidir ('kanit': 'onay_alani'). Recla sunucusu bu alanı yalnız oturumunu
-- doğruladığı sahibin onay ve elle gönderim uçlarında yazar; başlık veritabanına ulaşmasa da (████ canlıda ölçülmedi) onay satırı
-- sahibini taşır. Alan jsonb üstünden okunur: canlıda şema kaymışsa (sütun yoksa) yazım DURMAZ.
create or replace function is_durum_izi()
returns trigger
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
declare
  v_k     jsonb;
  v_aktor text;
  v_ek    jsonb;
  v_onay  text;
begin
  if tg_op = 'INSERT' or new.status is distinct from old.status then
    v_k := iz_kim(iz_oturum(), new.owner_id);
    v_aktor := v_k->>'aktor';
    v_ek := v_k->'ek';
    if v_aktor is null then
      v_onay := to_jsonb(new)->>'approved_by';
      if v_onay is not null and (tg_op = 'INSERT' or v_onay is distinct from (to_jsonb(old)->>'approved_by'))
         and exists (select 1 from owners o where o.id = new.owner_id and o.auth_user_id::text = v_onay) then
        v_aktor := 'owner';
        v_ek := v_ek || jsonb_build_object('kanit', 'onay_alani');
      end if;
    end if;
    perform log_event(
      new.owner_id, 'is.durum', new.id,
      jsonb_build_object('eski', case when tg_op = 'INSERT' then null else old.status::text end,
                         'yeni', new.status::text) || v_ek,
      v_aktor,
      'info');
  end if;
  return null;
end $$;

revoke all on function is_durum_izi() from public, anon, authenticated;

drop trigger if exists is_durum_izi_trg on batches;
create trigger is_durum_izi_trg
  after insert or update of status on batches
  for each row execute function is_durum_izi();


-- ── 4 · Realtime (sütun listesi: payload yayına girmez) ─────────────────────
-- Sütun listeli yayın PostgreSQL 15+ ister (canlı sürüm ████ ölçülmedi: 15 altında events yayına EKLENMEZ, NOTICE; sayfa zaten
-- 15 sn yoklar). events canlıda önceden TÜM sütunlarıyla yayındaysa (████ canlı katalog okunmadı) payload yayından çıkarılır.
do $$
declare
  v_sutun name[];
begin
  if not exists (select 1 from pg_publication where pubname = 'supabase_realtime') then return; end if;
  select attnames into v_sutun from pg_publication_tables
   where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'events';
  if current_setting('server_version_num')::int < 150000 then
    if v_sutun is not null then
      raise notice '0090: ████ PostgreSQL 15 altı: events yayında ve sütun listesi kurulamıyor (payload yayında olabilir)';
    else
      raise notice '0090: PostgreSQL 15 altı: events yayına eklenmedi (sütun listesi yok; payload yayına girmesin)';
    end if;
    return;
  end if;
  if v_sutun is not null and 'payload' = any(v_sutun) then
    alter publication supabase_realtime drop table public.events;      -- önceden payload'la yayındaydı: sütun listesine çevrilir
    v_sutun := null;
  end if;
  if v_sutun is null then
    alter publication supabase_realtime add table public.events (id, owner_id, type, actor, severity, created_at);
  end if;
end $$;


-- ── 5 · yetki temizliği ─────────────────────────────────────────────────────
revoke all on table events from anon;
revoke insert, update, delete, truncate, references, trigger on table events from authenticated;
grant select on table events to authenticated;

-- ── 5c · events boşaltılamaz: 0048 UPDATE/DELETE'i durdurur ama TRUNCATE satır tetiği çalıştırmaz; denetim günlüğü izsiz silinmesin ──
-- KVKK imhası (sahip silinince kaskad DELETE, 0053 §3) TRUNCATE değildir: etkilenmez.
create or replace function events_bosaltma_yasak()
returns trigger
language plpgsql
set search_path = public, pg_catalog
as $$
begin
  raise exception 'events ekle-yalnız: TRUNCATE yasak (denetim günlüğü)' using errcode = 'raise_exception';
end $$;
revoke all on function events_bosaltma_yasak() from public, anon, authenticated;

drop trigger if exists events_bosaltma_yasak_trg on events;
create trigger events_bosaltma_yasak_trg
  before truncate on events
  for each statement execute function events_bosaltma_yasak();


-- ── 5b · ayar satırı: Recla'nın kendi hesabı (robot defteri · sahipsiz sunucu izi) ──
-- Hangi owners satırının Recla'nın kendi işletme hesabı olduğu GÖÇE GÖMÜLMEZ. Canlı sayım (29 Eyl 21:1x, salt okuma, yalnız sayı):
-- owners 4 satır, 4'ü giriş hesabına bağlı, 4'ünün adı "Recla"; hangisinin bağlanacağı ████ (kimlik okuması yapılmadı).
-- Bağ, göçten SONRA service_role ile tek satırla kurulur (PR #118 kullanıcı adımı):
--   insert into app_robot_eslesme (owner_id, sahip) values ('<Recla hesabının owners.id>', 'recla');
-- Kiracı bu tabloyu okuyamaz, yazamaz. owners.business_name kiracının kendi yazdığı alan: "adı Recla olan hesap" kuralı KULLANILMAZ
-- (başka kiracı adını "Recla" yapıp Recla'nın defterini göremez). Bağlama · değiştirme · kaldırma da harekettir: izde (ayar.robot_defteri).
create table if not exists app_robot_eslesme (
  owner_id   uuid primary key references owners(id) on delete cascade,
  sahip      text not null check (sahip ~ '^[a-z][a-z0-9-]{1,39}$'),
  created_at timestamptz not null default now()
);
alter table app_robot_eslesme enable row level security;
revoke all on table app_robot_eslesme from public, anon, authenticated;
grant select, insert, update, delete on table app_robot_eslesme to service_role;

create or replace function app_robot_eslesme_izi()
returns trigger
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
declare
  v_o jsonb := iz_oturum();
  v_k jsonb;
begin
  -- Yeni bağın sahibi izini görür; bağ başka hesaba taşınırsa ya da kaldırılırsa eski sahip de görür.
  -- Sahip silinirken (owners → app_robot_eslesme kaskadı) iz yazılmaz: sahip satırı yok, KVKK imhası durmaz.
  -- KİM: §0c. Ayar satırını kimin yazdığı (yönetici SQL'i mi, sunucu mu) bildirilmediyse aktör boş, yol · kim izde.
  if tg_op <> 'DELETE' then
    if exists (select 1 from owners o where o.id = new.owner_id) then
      v_k := iz_kim(v_o, new.owner_id);
      perform log_event(new.owner_id, 'ayar.robot_defteri', null,
        jsonb_build_object('islem', case tg_op when 'INSERT' then 'ekle' else 'degistir' end, 'sahip', new.sahip) || (v_k->'ek'),
        v_k->>'aktor', 'warn');
    end if;
    if tg_op = 'INSERT' then return null; end if;
    if old.owner_id is not distinct from new.owner_id then return null; end if;
  end if;
  if exists (select 1 from owners o where o.id = old.owner_id) then
    v_k := iz_kim(v_o, old.owner_id);
    perform log_event(old.owner_id, 'ayar.robot_defteri', null,
      jsonb_build_object('islem', 'sil', 'sahip', old.sahip) || (v_k->'ek'), v_k->>'aktor', 'warn');
  end if;
  return null;
end $$;
revoke all on function app_robot_eslesme_izi() from public, anon, authenticated;

drop trigger if exists app_robot_eslesme_izi_trg on app_robot_eslesme;
create trigger app_robot_eslesme_izi_trg
  after insert or update or delete on app_robot_eslesme
  for each row execute function app_robot_eslesme_izi();

-- Oturumdaki hesap Recla'nın kendi hesabı mı (ayar satırı sahip = 'recla'). RLS politikası ve okuyucular buna dayanır.
create or replace function recla_hesabi_mi()
returns boolean
language sql
stable
security definer
set search_path = public, pg_catalog
as $$
  select exists (select 1 from app_robot_eslesme x where x.owner_id = current_owner_id() and x.sahip = 'recla');
$$;
revoke all on function recla_hesabi_mi() from public, anon;
grant execute on function recla_hesabi_mi() to authenticated, service_role;


-- ── 6 · okuyucu: senin izin ─────────────────────────────────────────────────
-- p_once: bu id'den ESKİ satırlar (sayfalama; null = en yeni). p_n: 1-200. p_ayrinti: ayrıntı (debug) satırları da listelensin mi.
-- Ayrıntı satırları (etkinlik yoklaması · robot sayaç/durum yazımları) varsayılan listede YOK (100 satırlık pencereyi doldurup
-- "işletme bilgin değişti" diye okunuyordu, doğrulayıcı 29 Eyl): sayısı (son 24 sa) ve son anı 'ayrinti' alanında döner.
-- 'kapsam' KATALOGDAN ÖLÇÜLÜR: izlenen/izlenmeyen tablo sayısı (§8) · giriş hesabı tetiği (§8b) · yeni tablo olay tetiği (§8c).
-- İzlenmeyen tabloların ADI yalnız Recla hesabında döner (şema adı müşteriye gösterilmez).
-- E5 · okuyucunun dalları için kısmi indeksler (ayrıntı satırı ayrı indekste: liste indeksi nabızla büyümez). Sahipsiz satırlar ayrı
-- indekste: 'owner_id is null' sıralama için eşitlik sayılmaz (planlayıcı (owner_id, id) indeksinin sırasını kullanamıyordu, 1 M
-- satırda sıralı tarama).
--   events_iz_liste_idx          : senin izin, ayrıntı dışı, en yeniden (id)
--   events_iz_ayrinti_idx        : senin ayrıntın ('listede göster' · son 24 saatin sayısı), zamana göre
--   events_iz_sahipsiz_idx       : Recla hesabında sahipsiz sunucu izi, ayrıntı dışı
--   events_iz_sahipsiz_ayrinti_idx: Recla hesabında sahipsiz sunucu izinin ayrıntısı (nabız · ret sayacı), zamana göre
-- Canlıda events küçükken kurulur (create index kısa süre yazımı bekletir; ████ canlı satır sayısı ölçülmedi).
create index if not exists events_iz_liste_idx on events (owner_id, id desc)
  where owner_id is not null and severity <> 'debug';
create index if not exists events_iz_ayrinti_idx on events (owner_id, created_at desc, id desc)
  where owner_id is not null and severity = 'debug';
create index if not exists events_iz_sahipsiz_idx on events (id desc)
  where owner_id is null and type = 'sunucu.yazim' and severity <> 'debug';
create index if not exists events_iz_sahipsiz_ayrinti_idx on events (created_at desc, id desc)
  where owner_id is null and type = 'sunucu.yazim' and severity = 'debug';

drop function if exists kaynak_izi_oku(bigint, integer);
create or replace function kaynak_izi_oku(p_once bigint default null, p_n integer default 50, p_ayrinti boolean default false)
returns jsonb
language sql
stable
security invoker
set search_path = public, pg_catalog
as $$
  with ayar as (select least(greatest(coalesce(p_n, 50), 1), 200) as n, now() as simdi, current_owner_id() as sahip,
                       recla_hesabi_mi() as recla, coalesce(p_ayrinti, false) as ayrinti,
                       coalesce(p_once, 9223372036854775807) as once),
  -- E5 (denetçi 3 Eki 4. tur): seçim dört İNDEKSLİ dalda, her dal en çok n satır. Okuma süresi ayrıntı satırı sayısından bağımsız
  -- (nabız ≈ 6.300/gün [TÜRETİLDİ]; eski tek sorgu 200 bin satırda 10-12 sn). Dallar: senin izin · Recla hesabında sahipsiz sunucu
  -- izi · ve 'listede göster' açıksa ikisinin ayrıntısı. Hesap dalı dışı satır seçilmez; RLS (aşağıda) ayrıca uygulanır.
  aday as (
    select y.id from (
      (select e.id from events e
        where e.owner_id = (select sahip from ayar) and e.severity <> 'debug' and e.id < (select once from ayar)
        order by e.id desc limit (select n from ayar))
      union all
      (select e.id from events e
        where (select recla from ayar) and e.owner_id is null and e.type = 'sunucu.yazim' and e.severity <> 'debug' and e.id < (select once from ayar)
        order by e.id desc limit (select n from ayar))
      union all
      (select e.id from events e
        where (select ayrinti from ayar) and e.owner_id = (select sahip from ayar) and e.severity = 'debug' and e.id < (select once from ayar)
        order by e.created_at desc, e.id desc limit (select n from ayar))
      union all
      (select e.id from events e
        where (select ayrinti from ayar) and (select recla from ayar) and e.owner_id is null and e.type = 'sunucu.yazim' and e.severity = 'debug' and e.id < (select once from ayar)
        order by e.created_at desc, e.id desc limit (select n from ayar))) y
    order by y.id desc limit (select n from ayar)),
  sec as (
    select e.id, e.created_at, e.type, e.actor, e.severity, e.ref_id,
           coalesce(array_length(e.checks_skipped, 1), 0) as atlanan,
           -- Kapalı kümeli alanlar (serbest metin değil): yalnız bu türlerde, yalnız bu anahtarlar.
           case when e.type in ('app.yazim', 'sunucu.yazim') then jsonb_strip_nulls(jsonb_build_object(
                  'tablo', e.payload->>'tablo', 'islem', e.payload->>'islem',
                  'alan', case when jsonb_typeof(e.payload->'alan') = 'array' then e.payload->'alan' end,
                  'satir', case when jsonb_typeof(e.payload->'satir') = 'number' then e.payload->'satir' end,
                  'yol', case when e.type = 'sunucu.yazim' then e.payload->>'yol' end,
                  'kim', case when e.type = 'sunucu.yazim' then e.payload->>'kim' end))
                when e.type = 'is.durum' then jsonb_strip_nulls(jsonb_build_object(
                  'eski', e.payload->>'eski', 'yeni', e.payload->>'yeni'))
                when e.type = 'app.elle_mesaj' then jsonb_strip_nulls(jsonb_build_object('rol', e.payload->>'rol'))
                when e.type = 'ayar.robot_defteri' then jsonb_strip_nulls(jsonb_build_object(
                  'islem', e.payload->>'islem', 'sahip', e.payload->>'sahip'))
                else '{}'::jsonb end
           -- KİM'in dayanağı (§0c · E3 AKTÖR), kapalı küme: yazanın yolu · rolü · bildirdiği uç adı (biçim denetimli) · sahibin
           -- doğrulanmış oturumu mu · onay alanı kanıtı. Giriş kimliği (adina) izde de okuyucuda da YOK.
           || case when e.type in ('sunucu.yazim', 'is.durum', 'app.oturum_silindi', 'ayar.robot_defteri') then jsonb_strip_nulls(jsonb_build_object(
                  'yol', case when e.type <> 'sunucu.yazim' then e.payload->>'yol' end,
                  'kim', case when e.type <> 'sunucu.yazim' then e.payload->>'kim' end,
                  'uc', case when e.payload->>'uc' ~ '^[a-z0-9][a-z0-9/_-]{0,47}$' then e.payload->>'uc' end,
                  'oturum', case when e.payload->'oturum' = 'true'::jsonb then true end,
                  'kanit', case when e.type = 'is.durum' and e.payload->>'kanit' = 'onay_alani' then 'onay_alani' end))
                else '{}'::jsonb end as kapali
      from events e
     where e.id in (select id from aday)),
  kap as (
    select c.relname::text as tablo,
           exists (select 1 from pg_trigger g where g.tgrelid = c.oid and g.tgname = 'sunucu_yazim_izi_trg' and g.tgenabled <> 'D')
       and exists (select 1 from pg_trigger g where g.tgrelid = c.oid and g.tgname = 'sunucu_bosaltma_izi_trg' and g.tgenabled <> 'D') as izli
      from pg_class c join pg_namespace n on n.oid = c.relnamespace
     where n.nspname = 'public' and c.relkind in ('r', 'p') and not c.relispartition
       and c.relname not in ('events', 'app_robot_eslesme')
       and not exists (select 1 from pg_depend d where d.classid = 'pg_class'::regclass and d.objid = c.oid and d.deptype = 'e'))
  select jsonb_build_object(
    'surum', 3,
    'simdi', (select simdi from ayar),
    -- son hareket: iki dalın en yeni (en büyük id) ayrıntı olmayan satırının zamanı.
    'son_hareket', (select max(z.t) from (
                     (select e.created_at as t from events e
                       where e.owner_id = (select sahip from ayar) and e.severity <> 'debug' order by e.id desc limit 1)
                     union all
                     (select e.created_at from events e
                       where (select recla from ayar) and e.owner_id is null and e.type = 'sunucu.yazim' and e.severity <> 'debug'
                       order by e.id desc limit 1)) z),
    'ayrinti', (select jsonb_build_object('sayi_24sa', coalesce(sum(z.c), 0), 'son', max(z.s), 'listede', (select ayrinti from ayar))
                  from (select count(*) as c, max(e.created_at) as s from events e
                         where e.owner_id = (select sahip from ayar) and e.severity = 'debug' and e.created_at > (select simdi from ayar) - interval '24 hours'
                        union all
                        select count(*), max(e.created_at) from events e
                         where (select recla from ayar) and e.owner_id is null and e.type = 'sunucu.yazim' and e.severity = 'debug'
                           and e.created_at > (select simdi from ayar) - interval '24 hours') z),
    'kapsam', (select jsonb_build_object(
                  'izli', count(*) filter (where k.izli), 'izsiz', count(*) filter (where not k.izli),
                  'giris_izi', exists (select 1 from pg_trigger g where g.tgrelid = to_regclass('auth.users')
                                         and g.tgname = 'giris_hesabi_izi_trg' and g.tgenabled <> 'D'),
                  'olay_tetigi', exists (select 1 from pg_event_trigger v where v.evtname = 'sunucu_yazim_izi_yeni_tablo_trg'
                                           and v.evtenabled <> 'D'))
                  || case when (select recla from ayar)
                          then jsonb_build_object('izsiz_adlar', coalesce(jsonb_agg(k.tablo order by k.tablo) filter (where not k.izli), '[]'::jsonb))
                          else '{}'::jsonb end
                 from kap k),
    'satirlar', coalesce((select jsonb_agg(jsonb_build_object(
                   'id', s.id, 'zaman', s.created_at, 'tur', s.type, 'aktor', s.actor, 'ciddiyet', s.severity,
                   'ref', s.ref_id, 'atlanan', s.atlanan) || s.kapali order by s.id desc) from sec s), '[]'::jsonb));
$$;

revoke all on function kaynak_izi_oku(bigint, integer, boolean) from public, anon;
grant execute on function kaynak_izi_oku(bigint, integer, boolean) to authenticated, service_role;


-- ── 7 · okuyucu: Recla robot defteri, yalnız eşlenmiş hesapta ───────────────
-- Eşleme tablosu §5b'de (ayar satırı). Eşleme satırı BU GÖÇTE YAZILMAZ.
-- Sayaç (0089 robot_hareket_sayac: asla azalmayan toplamlar) ve anlık (0089 robot_hareket_anlik: şu an koşan, sınıf sınıf)
-- Recla'nın BÜTÜNÜDÜR, sahip kırılımı yok: yalnız sahip = 'recla' eşlemesinde döner; müşteri portalı eşlemesinde (ör. 'supervise')
-- dönmez. İkisi de yalnız kapalı küme kodu + sayı + zaman taşır (0089 yazıcısı böyle kabul eder).

create or replace function app_robot_hareket_oku(n integer default 30)
returns jsonb
language sql
stable
security definer
set search_path = public, pg_catalog
as $$
  with es as (select e.sahip from app_robot_eslesme e where e.owner_id = current_owner_id()),
  h as (select robot_hareket_sahip_oku((select sahip from es), least(greatest(coalesce(n, 30), 1), 100)) as j),
  sy as (select robot_hareket_sayac_oku() as j where (select sahip from es) = 'recla'),
  an as (select robot_hareket_anlik_oku() as j where (select sahip from es) = 'recla')
  select case
    when not exists (select 1 from es) or (select j from h) is null
      then jsonb_build_object('surum', 1, 'eslesme', false)
    else jsonb_build_object(
      'surum', 1,
      'eslesme', true,
      'simdi', (select j->'simdi' from h),
      'son_yazim', (select j->'son_yazim' from h),
      'kosan', (select j->'ajan'->'kosan' from h),
      'satirlar', coalesce((select jsonb_agg(jsonb_build_object(
                    'zaman', x->'zaman', 'robot', x->'robot', 'tur', x->'tur', 'sonuc', x->'sonuc',
                    'etiket', x->'etiket', 'tr', x->'tr', 'kanit_yolu', x->'kanit_yolu'))
                    from h, jsonb_array_elements(h.j->'son') x), '[]'::jsonb))
      || coalesce((select jsonb_build_object('sayac', jsonb_build_object(
                    'olcum_zamani', sy.j->'olcum_zamani', 'birim', sy.j->'birim')) from sy), '{}'::jsonb)
      || coalesce((select jsonb_build_object('anlik', jsonb_build_object(
                    'olcum_zamani', an.j->'olcum_zamani', 'kosan_toplam', an.j->'kosan_toplam', 'kosan', an.j->'kosan',
                    'olculemedi', an.j->'olculemedi', 'son60', an.j->'son60')) from an), '{}'::jsonb)
  end;
$$;

revoke all on function app_robot_hareket_oku(integer) from public, anon;
grant execute on function app_robot_hareket_oku(integer) to authenticated, service_role;

-- ── 8 · sunucu yazım izi: kod yolundan BAĞIMSIZ, veritabanındaki HER tablo ──────────────────────────────
-- Ölçüm (depo, 29 Eyl): claude-proxy 106 doğrudan yazım (service_role) · 11 tablo; n8n akışları (n8n-workflows · _eski · n8n/workflows)
-- 8 tablo + robot defteri akışı robot_hareket_yaz ile 8 robot_hareket* tablosu; wa-worker 1 tablo; /app 11 tablo. Liste tutmak yerine
-- tetik public şemasındaki HER tabloya kurulur (göç anında var olan hepsi + sonradan açılan, §8c): yeni bir yazıcı, elle SQL ya da
-- depoda olmayan bir akış da izsiz kalmaz. Dışarıda kalan 2 tablo adıyla: events (denetim günlüğünün kendisi: her satırı zaten bir
-- iz; ekle-yalnız 0048 · 0053, boşaltma §5c'de yasak) · app_robot_eslesme (kendi izi var: ayar.robot_defteri, §5b). Eklenti tabloları
-- (pg_depend 'e') uygulamanın değil eklentinin: dışarıda. test/app-kaynak-izi.test.mjs depodaki her yazımı yeniden sayar.
-- Her INSERT · UPDATE · DELETE → events 'sunucu.yazim' {tablo, islem, alan (UPDATE'te değişen SÜTUN ADLARI), yol, kim (§0b)};
-- her TRUNCATE → {tablo, islem: 'bosalt', yol, kim} (sahipsiz, warn).
-- DEĞER, İÇERİK, KİŞİSEL VERİ KOPYALANMAZ. Satır kimliği: 'id' sütunu uuid ise ref_id, tamsayı ise 'satir'. Öteki anahtarlar
-- yazılmaz: wa_link_codes'un anahtarı bağlama KODU (sır), e-posta gibi doğal anahtarlar değerdir; robot defterinin kimliği sha1 özeti
-- (0078: "id dönmez"). batch_leads → parti kimliği. Sahip: owners → id · batch_leads → partinin sahibi · 'owner_id' sütunu uuid
-- biçimindeyse o. Dönüşümler biçim denetimli: canlıda tipi kaymış bir sütun yazımı DURDURMAZ, iz sahipsiz yazılır.
-- Sahipsiz satırın izi (robot defteri · ayar tabloları · sahipsiz engel kayıtları · boşaltma) owner_id boş yazılır ve YALNIZ ayar
-- satırı 'recla' olan hesapta görünür (politika events_recla_sahipsiz_select + kaynak_izi_oku). İstisna: yazan kullanıcı oturumuyla
-- (JWT) ya da Recla sunucusu oturumunu doğruladığı sahip adına (bildirilen kimlik, §0c) yazdıysa iz o hesabın (tablo · işlem · sütun
-- adı; değer yok).
-- Kullanıcı oturumuyla (JWT) yazım: app_yazim_izi (§1b) o tablo × işlemi izliyorsa onun işi; izlemiyorsa (oturumlu rpc'nin yazdığı
-- tablo) burada 'app.yazim' (aktör owner) yazılır: hiçbir yol izsiz kalmaz.
-- Çift iz yok: sohbet mesajı ekleme §1 · oturum silme §2 · parti oluşma ve durum §3 kendi izinde. Başka tetiğin yazımı
-- (pg_trigger_depth() > 1) ve FK kaskadı ayrıca yazılmaz (§1b ile aynı kural).
-- AYRINTI (debug): etkinlik yoklaması (yalnız last_active_at) ve robot defterinin üzerine yazılan durum/sayaç tabloları. Kayda düşer;
-- okuyucu onları varsayılan listede göstermez, sayısını ve son anını verir, istenince (p_ayrinti) listeler (§6).
-- robot_canli_nabiz (0091, canlıda): /robots panosunun tek satırlık nabzı, gözcü saniyede 1'e kadar UPSERT eder (Ekim'de 17.550 nabız
-- ≈ 6.100/gün [TÜRETİLDİ], denetçi 3 Eki E2′). 'info' sayılınca Recla hesabının 50 satırlık listesinin 47'si nabızdı; sahibin ve
-- Recla'nın gerçek işi listeden düşüyordu. Her nabız yine kayda düşer (silinmez, sayısı ve son anı sayfada), yalnız ayrıntıdır.
-- outreach_ret_sayac · outreach_ret_tuz (0092, canlıda değil): girişsiz ret fonksiyonunun (outreach_ret_al, anon) her başarısız
-- denemesi sayaca yazar, saatlik temizlik satırları siler. 'info' ve silme 'warn' sayılınca 60 girişsiz deneme Recla listesinin
-- 50/50'sini dolduruyordu (denetçi 3 Eki 4. tur E4). Bu iki tabloda silme dahil her yazım ayrıntı (c_gecici, silme kuralından önce).
-- İz yazılamazsa yazım DURUR (izsiz yazım olmaz; §0 ön denetimi bunun canlıda kısıt yüzünden olmayacağını göç anında sınar).
create or replace function sunucu_yazim_izi()
returns trigger
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
declare
  c_uuid  constant text := '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$';
  c_durum constant text[] := array['robot_hareket_adim', 'robot_hareket_nabiz', 'robot_hareket_sayac', 'robot_hareket_sayac_kaynak',
                                   'robot_hareket_sayac_nabiz', 'robot_hareket_anlik', 'robot_hareket_dakika', 'robot_hareket_sinif',
                                   'robot_canli_nabiz'];
  -- Kendini temizleyen geçici sayaç/tuz (0092): girişsiz (anon) ret denemesi her başarısız denemede yazar, saatlik/günlük kendini
  -- siler. Ekleme · değiştirme · SİLME ayrıntıdır (silme 'uyarı' sayılmaz): internetten gelen deneme Recla listesini dolduramaz.
  c_gecici constant text[] := array['outreach_ret_sayac', 'outreach_ret_tuz'];
  v_satir jsonb := case when tg_op = 'DELETE' then to_jsonb(old) else to_jsonb(new) end;
  v_eski  jsonb := case when tg_op = 'UPDATE' then to_jsonb(old) end;
  v_bit   integer := case tg_op when 'INSERT' then 4 when 'DELETE' then 8 else 16 end;
  v_o     jsonb;
  v_k     jsonb;
  v_uid   uuid;
  v_sahip uuid;
  v_ref   uuid;
  v_ek    jsonb := '{}'::jsonb;
  v_alan  text[];
  v_var   boolean;
  fk      record;
begin
  if pg_trigger_depth() > 1 then return null; end if;      -- başka tetiğin yazımı: asıl hareket zaten izde
  if (tg_table_name = 'chat_messages' and tg_op = 'INSERT') or (tg_table_name = 'chat_sessions' and tg_op = 'DELETE')
     or (tg_table_name = 'batches' and tg_op = 'INSERT') then
    return null;                                            -- §1 · §2 · §3 kendi izinde
  end if;
  v_o := iz_oturum();
  v_uid := (v_o->>'uid')::uuid;
  if v_uid is not null and exists (select 1 from pg_trigger t where t.tgrelid = tg_relid and t.tgname = 'app_yazim_izi_trg'
                                     and t.tgenabled <> 'D' and (t.tgtype & v_bit) <> 0) then
    return null;                                            -- kullanıcı oturumu: §1b bu tablo × işlemi izliyor
  end if;

  -- FK kaskadı (§1b ile aynı): ebeveyn artık yoksa bu silme ebeveynin silinmesidir.
  if tg_op = 'DELETE' then
    for fk in select c.confrelid::regclass as ebeveyn, pa.attname as ecol, ca.attname as col,
                     format_type(pa.atttypid, pa.atttypmod) as tip
                from pg_constraint c
                join pg_attribute ca on ca.attrelid = c.conrelid  and ca.attnum = c.conkey[1]
                join pg_attribute pa on pa.attrelid = c.confrelid and pa.attnum = c.confkey[1]
               where c.conrelid = tg_relid and c.contype = 'f' and c.confdeltype = 'c' and cardinality(c.conkey) = 1
    loop
      if v_satir->>fk.col is not null then
        execute format('select exists (select 1 from %s where %I = ($1)::%s)', fk.ebeveyn, fk.ecol, fk.tip)
           into v_var using v_satir->>fk.col;
        if not v_var then return null; end if;
      end if;
    end loop;
  end if;

  if tg_op = 'UPDATE' then
    select coalesce(array_agg(y.k order by y.k), '{}') into v_alan
      from jsonb_each(v_satir) y(k, v)
     where v_eski->y.k is distinct from y.v
       and y.k <> 'updated_at'
       and not (tg_table_name = 'batches' and y.k = 'status');   -- durum değişimi §3'te (eski · yeni ile)
    if exists (select 1 from unnest(v_alan) k where v_satir->>k is null) then   -- yük: katalog yalnız bir sütun boşa döndüyse okunur
      for fk in select c.confrelid::regclass as ebeveyn, pa.attname as ecol, ca.attname as col,
                       format_type(pa.atttypid, pa.atttypmod) as tip
                  from pg_constraint c
                  join pg_attribute ca on ca.attrelid = c.conrelid  and ca.attnum = c.conkey[1]
                  join pg_attribute pa on pa.attrelid = c.confrelid and pa.attnum = c.confkey[1]
                 where c.conrelid = tg_relid and c.contype = 'f' and c.confdeltype = 'n' and cardinality(c.conkey) = 1
      loop
        if fk.col = any(v_alan) and v_satir->>fk.col is null and v_eski->>fk.col is not null then
          execute format('select exists (select 1 from %s where %I = ($1)::%s)', fk.ebeveyn, fk.ecol, fk.tip)
             into v_var using v_eski->>fk.col;
          if not v_var then v_alan := array_remove(v_alan, fk.col::text); end if;
        end if;
      end loop;
    end if;
    if cardinality(v_alan) = 0 then return null; end if;
    v_ek := jsonb_build_object('alan', to_jsonb(v_alan));
  end if;

  v_sahip := case
               when tg_table_name = 'owners' then case when v_satir->>'id' ~* c_uuid then (v_satir->>'id')::uuid end
               when tg_table_name = 'batch_leads' then
                 case when v_satir->>'batch_id' ~* c_uuid
                      then (select b.owner_id from batches b where b.id = (v_satir->>'batch_id')::uuid) end
               when v_satir->>'owner_id' ~* c_uuid then (v_satir->>'owner_id')::uuid
             end;
  if v_uid is not null then v_sahip := coalesce(v_sahip, (select o.id from owners o where o.auth_user_id = v_uid limit 1)); end if;
  -- Sunucu, oturumunu doğruladığı sahibin isteğinde sahipsiz bir satır yazdıysa iz o hesabın (oturumlu yazımla aynı kural).
  if v_sahip is null and v_o->>'adina' is not null then
    v_sahip := (select o.id from owners o where o.auth_user_id = (v_o->>'adina')::uuid limit 1);
  end if;
  if v_sahip is not null and not exists (select 1 from owners o where o.id = v_sahip) then
    return null;                                            -- sahip silinirken (KVKK imhası) iz yazılmaz, silme durmaz
  end if;

  v_ref := case
             when tg_table_name = 'batch_leads' then case when v_satir->>'batch_id' ~* c_uuid then (v_satir->>'batch_id')::uuid end
             when v_satir->>'id' ~* c_uuid then (v_satir->>'id')::uuid
           end;
  if v_ref is null and v_satir->>'id' ~ '^[0-9]{1,18}$' then v_ek := v_ek || jsonb_build_object('satir', (v_satir->>'id')::bigint); end if;

  if v_uid is not null then
    perform log_event(
      v_sahip, 'app.yazim', v_ref,
      jsonb_build_object('tablo', tg_table_name,
                         'islem', case tg_op when 'INSERT' then 'ekle' when 'UPDATE' then 'degistir' else 'sil' end) || v_ek,
      'owner', case when tg_op = 'DELETE' then 'warn' else 'info' end);
    return null;
  end if;

  v_k := iz_kim(v_o, v_sahip);                              -- KİM: §0c (ölçülen ya da bildirilen; bilinmiyorsa boş)
  perform log_event(
    v_sahip, 'sunucu.yazim', v_ref,
    jsonb_build_object('tablo', tg_table_name,
                       'islem', case tg_op when 'INSERT' then 'ekle' when 'UPDATE' then 'degistir' else 'sil' end)
      || (v_k->'ek') || v_ek,
    v_k->>'aktor',
    case when tg_table_name = any(c_gecici) then 'debug'
         when tg_op = 'DELETE' then 'warn'
         when tg_table_name = any(c_durum) then 'debug'
         when tg_op = 'UPDATE' and v_alan <@ array['last_active_at']::text[] then 'debug'
         else 'info' end);
  return null;
end $$;

revoke all on function sunucu_yazim_izi() from public, anon, authenticated;

-- Boşaltma (TRUNCATE) satır tetiği çalıştırmaz: ayrı deyim tetiği. Hangi satırların gittiği bilinmez; iz sahipsiz (Recla hesabı).
create or replace function sunucu_bosaltma_izi()
returns trigger
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
declare
  v_k jsonb := iz_kim(iz_oturum(), null);                   -- KİM: §0c; boşaltmanın sahibi yok, 'owner' yazılamaz
begin
  perform log_event(null, 'sunucu.yazim', null,
    jsonb_build_object('tablo', tg_table_name, 'islem', 'bosalt') || (v_k->'ek'), v_k->>'aktor', 'warn');
  return null;
end $$;

revoke all on function sunucu_bosaltma_izi() from public, anon, authenticated;

-- Tek kurulum yolu: göç anındaki her tablo (aşağıda), sonradan açılan tablo (§8c olay tetiği) ve elle (sonraki göç
-- `select sunucu_yazim_izi_kur('public.<tablo>');` der). Kuran TRIGGER yetkisine sahip olmalı (SECURITY INVOKER).
create or replace function sunucu_yazim_izi_kur(p_tablo regclass)
returns void
language plpgsql
set search_path = public, pg_catalog
as $$
begin
  execute format('drop trigger if exists sunucu_yazim_izi_trg on %s', p_tablo);
  execute format('create trigger sunucu_yazim_izi_trg after insert or update or delete on %s '
                 'for each row execute function sunucu_yazim_izi()', p_tablo);
  execute format('drop trigger if exists sunucu_bosaltma_izi_trg on %s', p_tablo);
  execute format('create trigger sunucu_bosaltma_izi_trg after truncate on %s '
                 'for each statement execute function sunucu_bosaltma_izi()', p_tablo);
end $$;

revoke all on function sunucu_yazim_izi_kur(regclass) from public, anon, authenticated;

do $$
declare
  t record;
begin
  for t in select c.oid::regclass as tablo
             from pg_class c join pg_namespace n on n.oid = c.relnamespace
            where n.nspname = 'public' and c.relkind in ('r', 'p') and not c.relispartition
              and c.relname not in ('events', 'app_robot_eslesme')
              and not exists (select 1 from pg_depend d where d.classid = 'pg_class'::regclass and d.objid = c.oid and d.deptype = 'e')
  loop
    perform sunucu_yazim_izi_kur(t.tablo);
  end loop;
end $$;

-- ── 8b · Supabase giriş sistemi (auth.users): giriş · çıkış bağlantısı üretme (claude-proxy /pwa generateLink) · hesap açma/silme ──
-- auth şeması Supabase'in: tetik kurulabilirse kurulur (yetki yoksa göç DURMAZ, NOTICE yazar; okuyucu 'giris_izi' ile ölçer, sayfa
-- "izlenmiyor" der). Bu tetik bilerek AÇIK-HATA: iz yazılamazsa giriş DURMAZ (giriş durursa kimse /app'e giremez), WARNING yazılır.
-- Değer yok: yalnız işlem ve değişen SÜTUN ADLARI (ör. last_sign_in_at · recovery_sent_at). Giriş kimliği ize yazılmaz (ref yok).
-- Sahip: owners.auth_user_id; hesap silinirken sahip satırı önce gider (kaskad), iz sahipsiz kalır (kişisel veri yok).
create or replace function giris_hesabi_izi()
returns trigger
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
declare
  v_satir jsonb;
  v_eski  jsonb;
  v_alan  text[];
  v_sahip uuid;
  v_k     jsonb;
begin
  begin
    v_satir := case when tg_op = 'DELETE' then to_jsonb(old) else to_jsonb(new) end;
    if tg_op = 'UPDATE' then
      v_eski := to_jsonb(old);
      select coalesce(array_agg(y.k order by y.k), '{}') into v_alan
        from jsonb_each(v_satir) y(k, v)
       where v_eski->y.k is distinct from y.v and y.k <> 'updated_at';
      if cardinality(v_alan) = 0 then return null; end if;
    end if;
    if v_satir->>'id' ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
      select o.id into v_sahip from owners o where o.auth_user_id = (v_satir->>'id')::uuid limit 1;
    end if;
    v_k := iz_kim(iz_oturum(), v_sahip);                    -- KİM: §0c; giriş sistemi kendini bildirmez → aktör boş, yol 'giris'
    perform log_event(
      v_sahip, 'sunucu.yazim', null,
      jsonb_build_object('tablo', 'auth.users',
                         'islem', case tg_op when 'INSERT' then 'ekle' when 'UPDATE' then 'degistir' else 'sil' end)
        || (v_k->'ek')
        || case when tg_op = 'UPDATE' then jsonb_build_object('alan', to_jsonb(v_alan)) else '{}'::jsonb end,
      v_k->>'aktor', case when tg_op = 'DELETE' then 'warn' else 'info' end);
  exception when others then
    raise warning '0090 giris_hesabi_izi: iz yazılamadı (%) · giriş durdurulmadı', sqlstate;
  end;
  return null;
end $$;

revoke all on function giris_hesabi_izi() from public, anon, authenticated;

do $$
begin
  if to_regclass('auth.users') is null then
    raise notice '0090: auth.users yok · giriş izi kurulmadı';
  elsif not has_table_privilege('auth.users', 'TRIGGER') then
    raise notice '0090: ████ auth.users için tetik yetkisi yok · giriş hesabı değişiklikleri izlenmez (okuyucu giris_izi=false)';
  else
    drop trigger if exists giris_hesabi_izi_trg on auth.users;
    create trigger giris_hesabi_izi_trg after insert or update or delete on auth.users
      for each row execute function giris_hesabi_izi();
  end if;
exception when others then
  raise notice '0090: ████ auth.users''a tetik kurulamadı (% %) · giriş hesabı değişiklikleri izlenmez (okuyucu giris_izi=false)', sqlstate, sqlerrm;
end $$;

-- ── 8c · sonradan açılan tablo: olay tetiği (CREATE TABLE → sunucu_yazim_izi_kur) ─────────────────────
-- Kurulamazsa (yetki: ████ canlıda olay tetiği izni ölçülmedi) göç DURMAZ; o durumda yeni tablo izsiz kalır ve okuyucu 'kapsam'
-- bunu SAYAR (sayfa "izlenmeyen tablo: N" der), sonraki göç sunucu_yazim_izi_kur çağırmalı. Olay tetiği içindeki hata tabloyu
-- açan komutu DURDURMAZ (WARNING).
create or replace function sunucu_yazim_izi_yeni_tablo()
returns event_trigger
language plpgsql
set search_path = public, pg_catalog
as $$
declare
  r record;
begin
  for r in select * from pg_event_trigger_ddl_commands()
            where object_type = 'table' and schema_name = 'public'
  loop
    begin
      if exists (select 1 from pg_class c where c.oid = r.objid and c.relkind in ('r', 'p') and not c.relispartition
                   and c.relname not in ('events', 'app_robot_eslesme')) then
        perform sunucu_yazim_izi_kur(r.objid::regclass);
      end if;
    exception when others then
      raise warning '0090: yeni tablo % izsiz kaldı (%): sunucu_yazim_izi_kur elle çağrılmalı', r.object_identity, sqlerrm;
    end;
  end loop;
end $$;

revoke all on function sunucu_yazim_izi_yeni_tablo() from public, anon, authenticated;

do $$
begin
  drop event trigger if exists sunucu_yazim_izi_yeni_tablo_trg;
  create event trigger sunucu_yazim_izi_yeni_tablo_trg on ddl_command_end
    when tag in ('CREATE TABLE', 'CREATE TABLE AS', 'SELECT INTO')
    execute function sunucu_yazim_izi_yeni_tablo();
exception when others then
  raise notice '0090: ████ olay tetiği kurulamadı (% %) · sonradan açılan tablo kendiliğinden izlenmez; okuyucu kapsamı sayar (olay_tetigi=false)', sqlstate, sqlerrm;
end $$;

-- Sahipsiz sunucu izi yalnız Recla'nın kendi hesabında (ayar satırı 'recla'); öteki kiracı görmez.
-- E5 (denetçi 3 Eki 4. tur): işlev çağrısı (select …) içinde: sorgu başına BİR kez değerlendirilir (initplan). Eskisi her satırda
-- recla_hesabi_mi() (security definer, satır içine açılamaz) ve current_owner_id() çağırıyordu: 200 bin satırda 10-12 sn, RLS'siz
-- 64 ms. Görünürlük aynı: koşul değişmedi, yalnız değerlendirme sayısı.
drop policy if exists events_recla_sahipsiz_select on events;
create policy events_recla_sahipsiz_select on events
  for select to authenticated
  using (owner_id is null and type = 'sunucu.yazim' and (select recla_hesabi_mi()));
-- 0001:231 events_owner_select aynı koşulla yeniden: current_owner_id() satır başına değil sorgu başına (görünürlük değişmez).
drop policy if exists events_owner_select on events;
create policy events_owner_select on events
  for select using (owner_id = (select current_owner_id()));


do $$ begin raise notice '0090 ✅ /app kaynak izi: ön denetim · komut → events (içeriksiz) · /app tablo yazımları (değersiz) · oturum silme · iş durumu · her tablonun yazımı ve boşaltması (değersiz) · aktör ölçülen ya da bildirilen (system tahmini yok) · giriş hesabı (kurulabildiyse) · yeni tablo olay tetiği · events boşaltma yasağı · ayar satırı · Realtime · iki okuyucu'; end $$;
