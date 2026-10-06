-- ============================================================================
-- 0101 · PCS B2B MONEY IN kaydı · DAVRANIŞ sınaması (yalnız test DB; tek işlem, sonda ROLLBACK)
-- ============================================================================
-- supabase/tests/pcs_abonelik_odeme_sinama.py koşturur (Supabase varsayılan yetkileriyle yalıtılmış DB).
-- Kırmızı örnekler (fiş 20261006-0234 + plan D2): patron kendi ödeme/abonelik durumunu yazar · patron
-- ödeme tablosunu ya da tutarı okur · çalışan aboneliği/ödemeyi okur · rolsüz/anon dokunur · IBAN
-- kayda girer · kayıt silinir · ödeme izi events'e (bütün üyelere açık) düşer.
-- Yeşil: yönetici "ödendi" işaretler → patron ekranında yalnız "abonelik açık" (acik) görünür.
-- Roller gerçekten değiştirilir (set local role) ve JWT iddiası (request.jwt.claim.sub) konur.
-- ============================================================================
\set ON_ERROR_STOP on
begin;

create temp table _b (no int, ad text, gecti boolean, detay text);
create temp table _d (ad text primary key, deger text);
grant all on _b, _d to anon, authenticated, service_role;
create or replace function pg_temp.u(k text) returns uuid language sql as $$ select deger::uuid from _d where ad = k $$;
create or replace function pg_temp.d(k text) returns text language sql as $$ select deger from _d where ad = k $$;
-- Beklenen hata: komut koşar; SQLSTATE (ve verilirse ileti kalıbı) tutarsa yeşil. Komut geçerse de
-- etkisi alt işlemle geri alınır (__gecti__), böylece bir kırmızı sonraki satırları zincirleme bozmaz.
create or replace function pg_temp.ret(p_no int, p_ad text, p_sql text, p_kod text, p_mesaj text default null)
returns void language plpgsql as $$
begin
  begin
    execute p_sql;
    raise exception '__gecti__';
  exception when others then
    if sqlerrm = '__gecti__' then
      insert into _b values (p_no, p_ad, false, 'geçti (RET bekleniyordu)');
    else
      insert into _b values (p_no, p_ad, sqlstate = p_kod and (p_mesaj is null or sqlerrm like p_mesaj), sqlstate || ' ' || sqlerrm);
    end if;
  end;
end $$;
-- Beklenen kabul: komut hatasız koşmalı; etkisi yine geri alınır (sayımları bozmaz).
create or replace function pg_temp.kabul(p_no int, p_ad text, p_sql text)
returns void language plpgsql as $$
begin
  begin
    execute p_sql;
    raise exception '__gecti__';
  exception when others then
    insert into _b values (p_no, p_ad, sqlerrm = '__gecti__', case when sqlerrm = '__gecti__' then 'kabul' else sqlstate || ' ' || sqlerrm end);
  end;
end $$;
create or replace function pg_temp.kimlik(k text) returns void language sql as $$
  select set_config('request.jwt.claim.sub', coalesce(pg_temp.d(k), ''), true);
  select set_config('request.jwt.claim.role', 'authenticated', true);
$$;
grant execute on function pg_temp.u(text), pg_temp.d(text), pg_temp.ret(int, text, text, text, text), pg_temp.kabul(int, text, text), pg_temp.kimlik(text)
  to anon, authenticated, service_role;

insert into _d values
  ('pA', '00000000-0000-4000-8000-0000000101a1'), ('pB', '00000000-0000-4000-8000-0000000101b1'),
  ('cA', '00000000-0000-4000-8000-0000000101c1'), ('y',  '00000000-0000-4000-8000-0000000101e1'),
  ('x',  '00000000-0000-4000-8000-0000000101d1'),
  ('A',  '00000000-0000-4000-8000-0000000101a0'), ('B',  '00000000-0000-4000-8000-0000000101b0'),
  ('C',  '00000000-0000-4000-8000-0000000101c0');

insert into auth.users (id, email) values
  (pg_temp.u('pA'), '__t0101_pa@recla.invalid'), (pg_temp.u('pB'), '__t0101_pb@recla.invalid'),
  (pg_temp.u('cA'), '__t0101_c@recla.invalid'),  (pg_temp.u('y'),  '__t0101_y@recla.invalid'),
  (pg_temp.u('x'),  '__t0101_x@recla.invalid');
insert into owners (id, auth_user_id, business_name) values
  (pg_temp.u('A'), pg_temp.u('pA'), '__TEST__ 0101 A'),
  (pg_temp.u('B'), pg_temp.u('pB'), '__TEST__ 0101 B'),
  (pg_temp.u('C'), null,            '__TEST__ 0101 C aboneliksiz');
insert into isletme_uyeleri (owner_id, kullanici_id, rol, durum, eposta)
  values (pg_temp.u('A'), pg_temp.u('cA'), 'calisan', 'aktif', '__t0101_c@recla.invalid');
insert into pcs_yoneticiler (kullanici_id, eposta, ekleyen) values (pg_temp.u('y'), '__t0101_y@recla.invalid', 'sınama');

-- ── Yönetici abonelik açar
set local role authenticated; select pg_temp.kimlik('y');
insert into _d select 'abA', pcs_abonelik_ac(pg_temp.u('A'))::text;
insert into _d select 'abB', pcs_abonelik_ac(pg_temp.u('B'), 4500)::text;
reset role;
insert into _b select 1, 'yönetici A''ya abonelik açar: varsayılan taban 5.000 USD · aylık · bekliyor',
  count(*) = 1, string_agg(plan || ' ' || tutar || ' ' || para_birimi || ' ' || donem || ' ' || durum, ',')
  from abonelikler where id = pg_temp.u('abA') and plan = 'taban' and tutar = 5000 and para_birimi = 'USD'
   and donem = 'aylik' and durum = 'bekliyor' and olusturan = pg_temp.u('y');
insert into _b select 2, 'yönetici B''ye referanslı tutar yazar (4.500; alt sınır yok)',
  count(*) = 1, count(*)::text from abonelikler where id = pg_temp.u('abB') and tutar = 4500;
set local role authenticated; select pg_temp.kimlik('y');
select pg_temp.ret(3, 'aynı işletmeye ikinci açık abonelik RET',
  format('select pcs_abonelik_ac(%L)', pg_temp.d('A')), '23505');
select pg_temp.ret(4, 'tutar 0 RET', format('select pcs_abonelik_ac(%L, 0)', pg_temp.d('C')), '23514');
select pg_temp.ret(5, 'tanımsız para birimi RET', format('select pcs_abonelik_ac(%L, 100, %L)', pg_temp.d('C'), 'XYZ'), '23514');
reset role;

-- ── Patron A: ödeme öncesi yalnız durum
set local role authenticated; select pg_temp.kimlik('pA');
insert into _b select 6, 'patron A aboneligim(): 1 satır, durum bekliyor',
  count(*) = 1 and bool_and(abonelik_durum = 'bekliyor' and owner_id = pg_temp.u('A')), string_agg(abonelik_durum, ',')
  from aboneligim();
reset role;
insert into _b select 7, 'aboneligim() dönüşünde tutar · para birimi · plan · ödeme sütunu yok',
  pg_get_function_result('aboneligim()'::regprocedure) = 'TABLE(owner_id uuid, abonelik_durum text)',
  pg_get_function_result('aboneligim()'::regprocedure);

-- ── Yönetici ödemeyi kendi tarafında doğrulayıp "alındı" işaretler
set local role authenticated; select pg_temp.kimlik('y');
insert into _d select 'odA1', pcs_odeme_kaydet(pg_temp.u('abA'), '2026-10-01', 'alindi', '2026-10-05', 'DEKONT-2026-10-A')::text;
select pg_temp.ret(9, '''alindi'' ödeme tarihi olmadan RET',
  format('select pcs_odeme_kaydet(%L, %L, %L)', pg_temp.d('abA'), '2026-09-01', 'alindi'), '23514');
select pg_temp.ret(10, 'kanıt referansında IBAN biçimli dizi RET',
  format('select pcs_odeme_kaydet(%L, %L, %L, %L, %L)', pg_temp.d('abA'), '2026-09-01', 'bekleniyor', null, 'TR' || repeat('0', 24)), '23514');
select pg_temp.ret(11, 'boşluklu IBAN biçimi de RET',
  format('select pcs_odeme_kaydet(%L, %L, %L, %L, %L)', pg_temp.d('abA'), '2026-09-01', 'bekleniyor', null, 'dekont TR00 0000 0000 0000 0000 0000 00'), '23514');
select pg_temp.ret(12, 'yabancı IBAN (tireli, mod-97 geçerli sentetik) RET',
  format('select pcs_odeme_kaydet(%L, %L, %L, %L, %L)', pg_temp.d('abA'), '2026-09-01', 'bekleniyor', null, 'DE66-0000-0000-0000-0000-42'), '23514');
-- Denetçi 152 ✗1 kanalları (sentetik IBAN TR28 0009 9000 0000 0000 1234 56 · DE66 0000 0000 0000 0000 42; gerçek hesap değil)
insert into _d values ('tr', 'TR280009900000000000123456');
select pg_temp.ret(59, 'noktalı IBAN RET', format('select pcs_odeme_kaydet(%L, %L, %L, %L, %L)', pg_temp.d('abA'), '2026-09-01', 'bekleniyor', null, 'TR28.0009.9000.0000.0000.1234.56'), '23514');
select pg_temp.ret(60, 'eğik çizgili IBAN RET', format('select pcs_odeme_kaydet(%L, %L, %L, %L, %L)', pg_temp.d('abA'), '2026-09-01', 'bekleniyor', null, 'TR28/0009/9000/0000/0000/1234/56'), '23514');
select pg_temp.ret(61, 'alt çizgili IBAN RET', format('select pcs_odeme_kaydet(%L, %L, %L, %L, %L)', pg_temp.d('abA'), '2026-09-01', 'bekleniyor', null, 'TR28_0009_9000_0000_0000_1234_56'), '23514');
select pg_temp.ret(62, 'NBSP ayraçlı IBAN RET', format('select pcs_odeme_kaydet(%L, %L, %L, %L, %L)', pg_temp.d('abA'), '2026-09-01', 'bekleniyor', null, replace('TR28 0009 9000 0000 0000 1234 56', ' ', chr(160))), '23514');
select pg_temp.ret(63, 'ülke kodsuz 24 hane RET', format('select pcs_odeme_kaydet(%L, %L, %L, %L, %L)', pg_temp.d('abA'), '2026-09-01', 'bekleniyor', null, 'hesap 280009900000000000123456'), '23514');
select pg_temp.ret(64, '''IBAN:'' önekli bitişik RET', format('select pcs_odeme_kaydet(%L, %L, %L, %L, %L)', pg_temp.d('abA'), '2026-09-01', 'bekleniyor', null, 'IBAN:' || pg_temp.d('tr')), '23514');
select pg_temp.ret(65, 'plan sütunu IBAN taşıyamaz (rakam RET)', format('select pcs_abonelik_ac(%L, 5000, %L, current_date, %L)', pg_temp.d('C'), 'USD', lower(pg_temp.d('tr'))), '23514');
select pg_temp.ret(68, 'yabancı IBAN (küçük harf, boşluklu, mod-97) RET', format('select pcs_odeme_kaydet(%L, %L, %L, %L, %L)', pg_temp.d('abA'), '2026-09-01', 'bekleniyor', null, 'de66 0000 0000 0000 0000 42'), '23514');
select pg_temp.ret(69, 'TR yapısı sağlama hanesi bozuk olsa da RET', format('select pcs_odeme_kaydet(%L, %L, %L, %L, %L)', pg_temp.d('abA'), '2026-09-01', 'bekleniyor', null, 'TR99 0009 9000 0000 0000 1234 56'), '23514');
-- Ters yön: meşru referanslar geçer (denetçi I12-I14 + Türkçe açıklama)
select pg_temp.kabul(70, 'FAST-2026-000123 kabul', format('select pcs_odeme_kaydet(%L, %L, %L, %L, %L)', pg_temp.d('abA'), '2026-09-01', 'bekleniyor', null, 'FAST-2026-000123'));
select pg_temp.kabul(71, 'EFT20261006AB12345678 kabul', format('select pcs_odeme_kaydet(%L, %L, %L, %L, %L)', pg_temp.d('abA'), '2026-09-01', 'bekleniyor', null, 'EFT20261006AB12345678'));
select pg_temp.kabul(72, 'Dekont 20261006 000123456789 kabul', format('select pcs_odeme_kaydet(%L, %L, %L, %L, %L)', pg_temp.d('abA'), '2026-09-01', 'bekleniyor', null, 'Dekont 20261006 000123456789'));
select pg_temp.kabul(73, 'Türkçe havale açıklaması kabul', format('select pcs_odeme_kaydet(%L, %L, %L, %L, %L)', pg_temp.d('abA'), '2026-09-01', 'bekleniyor', null, 'Havale açıklaması: ŞUBAT 2026 · 5.000 USD · ref 20261006123456'));
-- ── 2. tur (denetçi 152): Unicode kaçışları · SWIFT kaydının örnekleri · Türkçe metin
select pg_temp.ret(78, 'tam genişlik harf/rakamlı IBAN RET (NFKC)',
  format('select pcs_odeme_kaydet(%L, %L, %L, %L, %L)', pg_temp.d('abA'), '2026-09-01', 'bekleniyor', null,
         translate('TR28 0009 9000 0000 0000 1234 56', 'TR0123456789', 'ＴＲ０１２３４５６７８９')), '23514');
insert into _b select 79, 'Kiril Т (U+0422) ile başlayan IBAN yakalanır', metinde_iban_var(chr(1058) || 'R28 0009 9000 0000 0000 1234 56'), 'false';
insert into _b select 80, 'Arap-Hint rakamlı IBAN yakalanır', metinde_iban_var('TR' || translate('280009900000000000123456', '0123456789', '٠١٢٣٤٥٦٧٨٩')), 'false';
insert into _b select 81, 'Kiril Е ile yazılmış yabancı IBAN yakalanır', metinde_iban_var('D' || chr(1045) || '66 0000 0000 0000 0000 42'), 'false';
-- SWIFT IBAN Registry TXT'nin "IBAN electronic format example" satırı (89 ülke, kayıttaki belge örnekleri)
insert into _b select 82, 'SWIFT IBAN Registry''nin 89 örnek IBAN''ının 89''u yakalanır (ülke tablosu birebir)',
  count(*) filter (where metinde_iban_var(x)) = 89 and count(*) = 89,
  coalesce(string_agg(left(x, 2), ',') filter (where not metinde_iban_var(x)), '') || ' / ' || count(*)
  from unnest(array['AD1200012030200359100100', 'AE070331234567890123456', 'AL47212110090000000235698741', 'AT611904300234573201', 'AZ21NABZ00000000137010001944', 'BA391290079401028494',
    'BE68539007547034', 'BG80BNBG96611020345678', 'BH67BMAG00001299123456', 'BI4210000100010000332045181', 'BR6699999A03000010009795493C1', 'BY13NBRB3600900000002Z00AB00',
    'CH9300762011623852957', 'CR05015202001026284066', 'CY17002001280000001200527600', 'CZ6508000000192000145399', 'DE89370400440532013000', 'DJ2100010000000154000100186',
    'DK5000400440116243', 'DO28BAGR00000001212453611324', 'EE382200221020145685', 'EG380019000500000000263180002', 'ES9121000418450200051332', 'FI2112345600000785',
    'FK88SC123456789012', 'FO6264600001631634', 'FR1420041010050500013M02606', 'GB29NWBK60161331926819', 'GE29NB0000000101904917', 'GI75NWBK000000007099453',
    'GL8964710001000206', 'GR1601101250000000012300695', 'GT82TRAJ01020000001210029690', 'HN88CABF00000000000250005469', 'HR1210010051863000160', 'HU42117730161111101800000000',
    'IE29AIBK93115212345678', 'IL620108000000099999999', 'IQ98NBIQ850123456789012', 'IS140159260076545510730339', 'IT60X0542811101000000123456', 'JO94CBJO0010000000000131000302',
    'KW81CBKU0000000000001234560101', 'KZ86125KZT5004100100', 'LB62099900000001001901229114', 'LC55HEMM000100010012001200023015', 'LI21088100002324013AA', 'LT121000011101001000',
    'LU280019400644750000', 'LV80BANK0000435195001', 'LY83002048000020100120361', 'MC5811222000010123456789030', 'MD24AG000225100013104168', 'ME25505000012345678951',
    'MK07250120000058984', 'MN121234123456789123', 'MR1300020001010000123456753', 'MT84MALT011000012345MTLCAST001S', 'MU17BOMM0101101030300200000MUR', 'NI45BAPR00000013000003558124',
    'NL91ABNA0417164300', 'NO9386011117947', 'OM810180000001299123456', 'PK36SCBL0000001123456702', 'PL61109010140000071219812874', 'PS92PALS000000000400123456702',
    'PT50000201231234567890154', 'QA58DOHB00001234567890ABCDEFG', 'RO49AAAA1B31007593840000', 'RS35260005601001611379', 'RU0304452522540817810538091310419', 'SA0380000000608010167519',
    'SC18SSCB11010000000000001497USD', 'SD2129010501234001', 'SE4550000000058398257466', 'SI56263300012039086', 'SK3112000000198742637541', 'SM86U0322509800000000270100',
    'SO211000001001000100141', 'ST23000100010051845310146', 'SV62CENR00000000000000700025', 'TL380080012345678910157', 'TN5910006035183598478831', 'TR330006100519786457841326',
    'UA213223130000026007233566001', 'VA59001123000012345678', 'VG96VPVG0000012345678901', 'XK051212012345678906', 'YE15CBYE0001018861234567891234']) x;
select pg_temp.kabul(83, 'Türkçe metin (ç ğ ı ö ş ü İ) kabul', format('select pcs_odeme_kaydet(%L, %L, %L, %L, %L)', pg_temp.d('abA'), '2026-09-01', 'bekleniyor', null, 'Ödeme ağustos dönemi · güncel · çeşitli · ışık · İstanbul şubesi'));
insert into _d select 'odB1', pcs_odeme_kaydet(pg_temp.u('abB'), '2026-10-15')::text;
select pg_temp.ret(66, 'işaretlerken noktalı IBAN RET', format('select pcs_odeme_isaretle(%L, %L, %L, %L)', pg_temp.d('odB1'), 'alindi', '2026-10-16', 'TR28.0009.9000.0000.0000.1234.56'), '23514');
reset role;
insert into _b select 8, 'yönetici "alındı" işaretler → abonelik acik (ödeme ayrı tabloda, yöntem IBAN, IBAN numarası yok)',
  (select durum from abonelikler where id = pg_temp.u('abA')) = 'acik'
  and exists (select 1 from odemeler where id = pg_temp.u('odA1') and durum = 'alindi' and yontem = 'IBAN'
                and tutar = 5000 and para_birimi = 'USD' and donem_ayi = '2026-10-01' and kaydeden = pg_temp.u('y')),
  (select durum from abonelikler where id = pg_temp.u('abA'));
insert into _b select 13, 'bekleyen ödeme B''yi açmaz; dönem ayın ilk gününe katlanır',
  (select durum from abonelikler where id = pg_temp.u('abB')) = 'bekliyor'
  and (select donem_ayi from odemeler where id = pg_temp.u('odB1')) = '2026-10-01',
  (select durum from abonelikler where id = pg_temp.u('abB'));

-- ── KIRMIZI: patron A ödemeyi/tutarı okur ya da yazar
set local role authenticated; select pg_temp.kimlik('pA');
insert into _b select 14, 'patron A ekranında yalnız "abonelik açık" (acik)',
  count(*) = 1 and bool_and(abonelik_durum = 'acik'), string_agg(abonelik_durum, ',') from aboneligim();
select pg_temp.ret(15, 'patron A abonelikler tablosunu okuyamaz (tutar dahil)', 'select tutar from abonelikler', '42501');
select pg_temp.ret(16, 'patron A ödeme tablosunu okuyamaz', 'select count(*) from odemeler', '42501');
select pg_temp.ret(17, 'patron A iz tablosunu okuyamaz', 'select count(*) from pcs_money_in_izi', '42501');
select pg_temp.ret(18, 'patron A kendine ödeme satırı yazamaz',
  format('insert into odemeler (abonelik_id, owner_id, tutar, para_birimi, donem_ayi, durum, odeme_tarihi) values (%L, %L, 1, %L, %L, %L, %L)',
         pg_temp.d('abA'), pg_temp.d('A'), 'USD', '2026-12-01', 'alindi', '2026-12-01'), '42501');
select pg_temp.ret(19, 'patron A aboneliğini doğrudan güncelleyemez', 'update abonelikler set tutar = 1', '42501');
select pg_temp.ret(20, 'patron A pcs_odeme_kaydet RET',
  format('select pcs_odeme_kaydet(%L, %L, %L, %L)', pg_temp.d('abA'), '2026-12-01', 'alindi', '2026-12-01'), '42501', '0101: yalnız PCS yöneticisi');
select pg_temp.ret(21, 'patron A yönetici listesini göremez', 'select * from pcs_money_in_listesi()', '42501', '0101: yalnız PCS yöneticisi');
select pg_temp.ret(22, 'patron A kendi ödemelerini RPC''den de göremez', format('select * from pcs_odemeler(%L)', pg_temp.d('A')), '42501');
select pg_temp.ret(23, 'patron A abonelik durumunu RPC ile değiştiremez',
  format('select pcs_abonelik_durum(%L, %L)', pg_temp.d('abA'), 'kapali'), '42501');
reset role;

-- ── KIRMIZI: patron B kendi ödeme durumunu yazar
set local role authenticated; select pg_temp.kimlik('pB');
insert into _b select 24, 'patron B yalnız kendi durumunu görür (bekliyor; A yok)',
  count(*) = 1 and bool_and(owner_id = pg_temp.u('B') and abonelik_durum = 'bekliyor'), string_agg(abonelik_durum, ',') from aboneligim();
select pg_temp.ret(25, 'patron B kendi aboneliğini acik yazamaz',
  format('update abonelikler set durum = %L where owner_id = %L', 'acik', pg_temp.d('B')), '42501');
select pg_temp.ret(26, 'patron B kendi ödemesini "alındı" işaretleyemez',
  format('select pcs_odeme_isaretle(%L, %L, %L)', pg_temp.d('odB1'), 'alindi', '2026-10-16'), '42501');
reset role;
insert into _b select 27, 'patron B''nin denemelerinden sonra B hâlâ bekliyor, ödemesi bekleniyor',
  (select durum from abonelikler where id = pg_temp.u('abB')) = 'bekliyor'
  and (select durum from odemeler where id = pg_temp.u('odB1')) = 'bekleniyor', 'durum değişti';

-- ── KIRMIZI: çalışan aboneliği/ödemeyi okur
set local role authenticated; select pg_temp.kimlik('cA');
insert into _b select 28, 'çalışan gerçekten A üyesi (isletme_rolu = calisan)',
  isletme_rolu(pg_temp.u('A')) = 'calisan', coalesce(isletme_rolu(pg_temp.u('A')), 'null');
insert into _b select 29, 'çalışan aboneligim() → 0 satır', count(*) = 0, count(*)::text from aboneligim();
select pg_temp.ret(30, 'çalışan abonelikler tablosunu okuyamaz', 'select count(*) from abonelikler', '42501');
select pg_temp.ret(31, 'çalışan ödeme tablosunu okuyamaz', 'select count(*) from odemeler', '42501');
select pg_temp.ret(32, 'çalışan pcs_odemeler RET', format('select * from pcs_odemeler(%L)', pg_temp.d('A')), '42501');
reset role;

-- ── KIRMIZI: rolsüz hesap ve anon
set local role authenticated; select pg_temp.kimlik('x');
insert into _b select 33, 'rolsüz hesap aboneligim() → 0', count(*) = 0, count(*)::text from aboneligim();
select pg_temp.ret(34, 'rolsüz hesap yönetici listesini göremez', 'select * from pcs_money_in_listesi()', '42501');
select pg_temp.ret(35, 'rolsüz hesap abonelik açamaz', format('select pcs_abonelik_ac(%L)', pg_temp.d('C')), '42501');
reset role;
set local role anon; select set_config('request.jwt.claim.sub', '', true);
select pg_temp.ret(36, 'anon ödeme tablosunu okuyamaz', 'select count(*) from odemeler', '42501');
select pg_temp.ret(37, 'anon aboneligim() çağıramaz', 'select * from aboneligim()', '42501');
reset role;

-- ── Sütun düzeyi ölçüm (has_column_privilege) + IBAN sütunu
insert into _b select 38, 'anon/authenticated: 3 tablonun hiçbir sütununda select/insert/update yetkisi yok',
  count(*) = 0, coalesce(string_agg(g || ':' || c.relname || '.' || a.attname, ','), '0')
  from pg_class c join pg_attribute a on a.attrelid = c.oid and a.attnum > 0 and not a.attisdropped
  cross join unnest(array['anon', 'authenticated']) g
 where c.relname in ('abonelikler', 'odemeler', 'pcs_money_in_izi') and c.relnamespace = 'public'::regnamespace
   and (has_column_privilege(g, c.oid, a.attnum, 'select') or has_column_privilege(g, c.oid, a.attnum, 'insert')
        or has_column_privilege(g, c.oid, a.attnum, 'update'));
insert into _b select 39, 'IBAN numarası tutan sütun yok (adında iban geçen 0)',
  count(*) = 0, coalesce(string_agg(c.relname || '.' || a.attname, ','), '0')
  from pg_class c join pg_attribute a on a.attrelid = c.oid and a.attnum > 0
 where c.relname in ('abonelikler', 'odemeler', 'pcs_money_in_izi') and a.attname ilike '%iban%';

-- ── Yönetici paneli
set local role authenticated; select pg_temp.kimlik('y');
insert into _b select 40, 'yönetici listesi: A acik 5.000 USD son ödeme alındı (toplam 5.000) · B bekliyor 4.500 · C aboneliksiz',
  count(*) filter (where owner_id = pg_temp.u('A') and abonelik_durum = 'acik' and tutar = 5000 and para_birimi = 'USD'
                     and son_odeme_ayi = '2026-10-01' and son_odeme_durum = 'alindi' and alinan_toplam = 5000) = 1
  and count(*) filter (where owner_id = pg_temp.u('B') and abonelik_durum = 'bekliyor' and tutar = 4500 and alinan_toplam = 0) = 1
  and count(*) filter (where owner_id = pg_temp.u('C') and abonelik_id is null) = 1,
  string_agg(isletme_adi || '=' || coalesce(abonelik_durum, '-'), ',')
  from pcs_money_in_listesi() where owner_id in (pg_temp.u('A'), pg_temp.u('B'), pg_temp.u('C'));
insert into _b select 41, 'yönetici A''nın ödemelerini kanıt referansıyla görür',
  count(*) = 1 and bool_and(kanit_ref = 'DEKONT-2026-10-A'), count(*)::text from pcs_odemeler(pg_temp.u('A'));
-- askıya al → patron askida görür → yeni ödeme alındı → yeniden acik
insert into _d select 'r42', pcs_abonelik_durum(pg_temp.u('abA'), 'askida');
reset role;
set local role authenticated; select pg_temp.kimlik('pA');
insert into _b select 42, 'yönetici askıya alır → patron askida görür',
  pg_temp.d('r42') = 'degisti' and (select abonelik_durum from aboneligim()) = 'askida', (select abonelik_durum from aboneligim());
reset role;
set local role authenticated; select pg_temp.kimlik('y');
insert into _d select 'odA2', pcs_odeme_kaydet(pg_temp.u('abA'), '2026-11-01')::text;
insert into _d select 'r43', pcs_odeme_isaretle(pg_temp.u('odA2'), 'alindi', '2026-11-03', 'DEKONT-2026-11-A');
reset role;
insert into _b select 43, 'bekleyen ödeme sonradan "alındı" işaretlenince askıdaki abonelik acik',
  pg_temp.d('r43') = 'degisti' and (select durum from abonelikler where id = pg_temp.u('abA')) = 'acik',
  (select durum from abonelikler where id = pg_temp.u('abA'));
set local role authenticated; select pg_temp.kimlik('y');
insert into _d select 'r44a', pcs_abonelik_durum(pg_temp.u('abB'), 'kapali');
insert into _d select 'r44b', pcs_abonelik_durum(pg_temp.u('abB'), 'acik');
select pg_temp.ret(45, 'kapalı aboneliğe ödeme yazılmaz',
  format('select pcs_odeme_kaydet(%L, %L)', pg_temp.d('abB'), '2026-11-01'), '23514', '0101: kapalı%');
insert into _d select 'abB2', pcs_abonelik_ac(pg_temp.u('B'), 4500, 'USD', '2026-11-01')::text;
reset role;
insert into _b select 44, 'kapanan abonelik yeniden açılmaz (kapali döner); yenisi açılır',
  pg_temp.d('r44a') = 'degisti' and pg_temp.d('r44b') = 'kapali'
  and (select durum from abonelikler where id = pg_temp.u('abB')) = 'kapali' and pg_temp.d('abB2') is not null,
  pg_temp.d('r44a') || '/' || pg_temp.d('r44b');

-- ── Sunucu (service_role) ve süper kullanıcı: silme yok
set local role service_role; select set_config('request.jwt.claim.sub', '', true);
insert into odemeler (abonelik_id, owner_id, tutar, para_birimi, donem_ayi)
  values (pg_temp.u('abA'), pg_temp.u('A'), 5000, 'USD', '2026-12-01');
insert into _b select 46, 'sunucu ödemeleri okur ve doğrudan bekleyen ödeme yazar',
  count(*) = 3, count(*)::text from odemeler where owner_id = pg_temp.u('A');
select pg_temp.ret(47, 'sunucu ödemeyi başka işletmeye bağlayamaz (abonelik A · işletme B)',
  format('insert into odemeler (abonelik_id, owner_id, tutar, para_birimi, donem_ayi) values (%L, %L, 1, %L, %L)',
         pg_temp.d('abA'), pg_temp.d('B'), 'USD', '2026-12-01'), '23503');
select pg_temp.ret(67, 'sunucu doğrudan yazsa da noktalı IBAN RET',
  format('insert into odemeler (abonelik_id, owner_id, tutar, para_birimi, donem_ayi, kanit_ref) values (%L, %L, 1, %L, %L, %L)',
         pg_temp.d('abA'), pg_temp.d('A'), 'USD', '2026-12-01', 'TR28.0009.9000.0000.0000.1234.56'), '23514');
select pg_temp.ret(48, 'sunucu ödeme silemez (tablo yetkisi yok; tetikleyiciden önce)', 'delete from odemeler', '42501', 'permission denied%');
select pg_temp.ret(49, 'sunucu izi değiştiremez', 'update pcs_money_in_izi set yapan_rol = ''x''', '42501');
select pg_temp.ret(50, 'sunucu iz yazamaz (iz yalnız tetikleyiciden)',
  format('insert into pcs_money_in_izi (tablo, kayit_id, owner_id, islem, yeni, yapan_rol) values (%L, %L, %L, %L, %L, %L)',
         'odemeler', pg_temp.d('odA1'), pg_temp.d('A'), 'INSERT', '{}', 'sahte'), '42501');
reset role;
select pg_temp.ret(51, 'süper kullanıcı da ödeme silemez (tetikleyici)', 'delete from odemeler', '42501', '0101:%');
select pg_temp.ret(52, 'süper kullanıcı ödeme tablosunu boşaltamaz', 'truncate odemeler cascade', '42501', '0101:%');
do $$ declare n int; begin
  set local session_replication_role = replica;
  delete from abonelikler;
  get diagnostics n = row_count;
  raise exception '__gecti__ %', n;   -- silme geçtiyse de geri al
exception when others then
  insert into _b values (53, 'replica kipinde de abonelik silinmez (ENABLE ALWAYS)', sqlstate = '42501' and sqlerrm like '0101:%', sqlerrm);
end $$;
select pg_temp.ret(54, 'süper kullanıcı izi değiştiremez', 'delete from pcs_money_in_izi', '42501', '0101:%');
select pg_temp.ret(55, 'işletme silinirse kayıt kalır (owners silme RET)', format('delete from owners where id = %L', pg_temp.d('A')), '23503');

-- ── İz: kim · ne · önce · sonra; events'e düşmez
insert into _b select 56, 'iz: A''da abonelik INSERT/UPDATE + ödeme INSERT/UPDATE, yönetici RPC''leri yapan=y · pcs_yonetici',
  count(*) filter (where tablo = 'abonelikler' and islem = 'INSERT') = 1
  and count(*) filter (where tablo = 'abonelikler' and islem = 'UPDATE') >= 3
  and count(*) filter (where tablo = 'odemeler' and islem = 'INSERT' and yapan = pg_temp.u('y') and yapan_rol = 'pcs_yonetici') = 2
  and count(*) filter (where tablo = 'odemeler' and islem = 'UPDATE' and eski ->> 'durum' = 'bekleniyor' and yeni ->> 'durum' = 'alindi') = 1,
  string_agg(tablo || ':' || islem || ':' || yapan_rol, ',' order by id)
  from pcs_money_in_izi where owner_id = pg_temp.u('A');
insert into _b select 57, 'iz: sunucunun doğrudan yazımı yapan_rol = service_role, yapan boş',
  count(*) = 1, count(*)::text from pcs_money_in_izi
 where owner_id = pg_temp.u('A') and tablo = 'odemeler' and islem = 'INSERT' and yapan is null and yapan_rol = 'service_role';
insert into _b select 58, 'events''e abonelik/ödeme izi düşmez (events bütün üyelere açık)',
  count(*) = 0, coalesce(string_agg(type, ','), '0')
  from events where owner_id in (pg_temp.u('A'), pg_temp.u('B'))
   and (type ilike '%abonelik%' or type ilike '%odeme%' or type ilike '%money%' or payload::text ~ '(tutar|DEKONT|abonelikler|odemeler|pcs_money_in_izi)');
insert into _b select 74, 'iz tablosunda IBAN 0 (kanıt ve plan alanları, önce/sonra)',
  count(*) = 0, count(*)::text from pcs_money_in_izi
 where metinde_iban_var(coalesce(yeni ->> 'kanit_ref', '')) or metinde_iban_var(coalesce(eski ->> 'kanit_ref', ''))
    or coalesce(yeni ->> 'plan', '') ~ '[0-9]';
insert into _b select 77, '3 tabloda yabancı tetik yok (başka göçün yazım izi events''e akmaz)',
  count(*) = 0, coalesce(string_agg(tgname, ','), '0') from pg_trigger
 where tgrelid in ('abonelikler'::regclass, 'odemeler'::regclass, 'pcs_money_in_izi'::regclass)
   and not tgisinternal and tgname like 'sunucu\_%';
set local role authenticated; select pg_temp.kimlik('cA');
insert into _b select 75, 'çalışan events''te ödeme/abonelik olayı görmez',
  count(*) = 0, count(*)::text from events
 where payload::text ~ '(abonelikler|odemeler|pcs_money_in_izi|tutar|kanit_ref)' or type ilike '%odeme%' or type ilike '%abonelik%';
reset role;
set local role authenticated; select pg_temp.kimlik('pA');
insert into _b select 76, 'patron events''te ödeme/abonelik olayı görmez (yalnız aboneligim durumu)',
  count(*) = 0, count(*)::text from events
 where payload::text ~ '(abonelikler|odemeler|pcs_money_in_izi|tutar|kanit_ref)' or type ilike '%odeme%' or type ilike '%abonelik%';
reset role;

-- ── Sonuç
\echo
select format('  %s %2s · %s%s', case when gecti then '✅' else '❌' end, no, ad,
              case when gecti then '' else '  ← ' || coalesce(detay, '') end)
  from _b order by no \g
do $$
declare v_top int; v_kir int;
begin
  select count(*), count(*) filter (where not gecti) into v_top, v_kir from _b;
  if v_kir > 0 or v_top < 83 then
    raise exception '0101 ❌ PCS MONEY IN sınaması: % kırmızı / % (beklenen 83)', v_kir, v_top;
  end if;
  raise notice '0101 ✅ PCS MONEY IN sınaması % / % (patron yalnız durum · patron/çalışan ödeme 0 · IBAN 0 · silme 0 · iz events dışında)', v_top - v_kir, v_top;
end $$;
rollback;
