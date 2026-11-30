// =============================================================================
// n8n KİLİT TABLOSU — test/n8n-kilit.test.mjs bu tabloya karşı sınar. HER öğe burada: tabloda olmayan
// Postgres düğümü, IF/Switch düğümü, 0077 sabiti ya da Resend olay tipi = test KIRMIZI.
//
// Neden (24 Eyl 2. tur bağımsız sınama, 25 yeni mutasyonun 10'u kaçtı): kilitler tek tek, bilinen düğümlere
// yazılmıştı. resend-bekci / resend-geriye-donuk'ta queryReplacement yer değişimi (N1-N4), 0077'de liste ve
// süre değişimi (T2 · T3 · Z4 · Z5), parse düğümünde olay zamanı kaynağı (Z3) ve bounced'ın "tanındı" sayılması
// (T1) testlerden geçti. Bu tablo her öğeyi adıyla yazar; yeni öğe eklenince test kendiliğinden kapsar.
//
// Bir değişiklik bilerek yapıldıysa: önce ilgili düğümü / SQL'i değiştir, test hangi satırın değiştiğini
// yazar, satırı burada GÜNCELLE (ve PR'da neden değiştiğini söyle). Tablo elle doldurulmadı: düğümlerden
// test/sql-esleme.mjs ile üretildi, sonra her satır okunup adla hedef karşılaştırıldı (24 Eyl).
// =============================================================================

import fs from 'node:fs';
import path from 'node:path';
import { MIG_DIR } from './sql-esleme.mjs';

// onay_tuket(uuid, jsonb) göçü (0095, PR #135) ağaçta mı? Birleşme sırası #135 → #133; #133 tek başına koşarken
// çözümleyici fonksiyonu tanımaz ('ifade'), #135'le birleşik ağaçta imzayı ölçer ('fn:onay_tuket.p_id').
// Elle çevirmek yerine göç dosyalarından ölçülür; başka bir yuva ya da düğüm değişirse kilit yine kırmızı.
export const ONAY_TUKET_GOCU_VAR = fs.readdirSync(MIG_DIR).filter((f) => f.endsWith('.sql'))
  .some((f) => /create\s+or\s+replace\s+function\s+onay_tuket\s*\(\s*p_id\s+uuid\s*,\s*p_icerik\s+jsonb\s*\)/i
    .test(fs.readFileSync(path.join(MIG_DIR, f), 'utf8')));

// ── Postgres düğümleri: yuva başına [queryReplacement öğesi | {{ }} ifadesi, hedefler] ──
// Satır i = $i ($N sorgular) ya da sorgudaki i. {{ }} (eski, gömülü sorgular). Hedef dili test/sql-esleme.mjs
// başında: fn:F.p (imza migration'dan, tür karşılaştırılır) · col:T.c / kar:T.c (şema migration'dan, tür
// karşılaştırılır) · json:k · as:a · kosul · ~ (dönüştürülmüş değer) · sql-parcasi · yorum-ici.
export const PG_ESLEME = {
  "cal-booking.json :: Lead eşle + durum + olay": [
    ["$json.email || ''", "kar:leads.email · kosul"],
    ["$json.phone_digits || ''", "kar:leads.phone · kosul"],
    // 26 Eki: canlıdaki 12 Eki tekrar kapısı depoya alındı ($3 tür adında · $4 cal.uid eşlemesinde de geçer)
    ["$json.durum", "ifade · kosul · ~col:leads.status · ~fn:log_event.p_type"],
    ["JSON.stringify($json.cal)", "json:cal · json:cal_booking · kosul · ~col:leads.notes · ~col:leads.raw · ~fn:log_event.p_payload · ~kar:events.payload->>cal->>uid"],
    ["$json.event", "json:event · ~col:leads.notes · ~fn:log_event.p_payload"],
  ],
  "channel-connect.json :: Channels upsert (Gmail)": [
    ["{{ $('Webhook POST /channel-connect').item.json.body.owner_id }}", "col:channels.owner_id"],
    ["{{ $json.emailAddress }}", "col:channels.identifier"],
    ["{{ $('Gmail OAuth — code → token').item.json.access_token }}", "~col:channels.credentials›access_token"],
    ["{{ $('Gmail OAuth — code → token').item.json.refresh_token }}", "~col:channels.credentials›refresh_token"],
    ["{{ Date.now() + ($('Gmail OAuth — code → token').item.json.expires_in * 1000) }}", "~col:channels.credentials›expires_at"],
    ["{{ $json.emailAddress }}", "~col:channels.credentials›user_email"],
  ],
  "channel-connect.json :: Channels upsert (Resend)": [
    ["{{ $('Webhook POST /channel-connect').item.json.body.owner_id }}", "col:channels.owner_id"],
    ["{{ $('Webhook POST /channel-connect').item.json.body.from_address }}", "col:channels.identifier"],
    ["{{ $('Webhook POST /channel-connect').item.json.body.api_key }}", "~col:channels.credentials›api_key"],
    ["{{ $('Webhook POST /channel-connect').item.json.body.from_address }}", "~col:channels.credentials›from_address"],
  ],
  "channel-connect.json :: Channels upsert (Instagram)": [
    ["{{ $('Webhook POST /channel-connect').item.json.body.owner_id }}", "col:channels.owner_id"],
    ["{{ $json.name }}", "col:channels.identifier"],
    ["{{ $('Webhook POST /channel-connect').item.json.body.access_token }}", "~col:channels.credentials›access_token"],
    ["{{ $json.id }}", "~col:channels.credentials›ig_user_id"],
  ],
  "channel-connect.json :: Channels upsert (WhatsApp pending)": [
    ["{{ $('Webhook POST /channel-connect').item.json.body.owner_id }}", "col:channels.owner_id"],
    ["{{ $json.qr }}", "~col:channels.credentials›qr"],
    ["{{ $json.session_id }}", "~col:channels.credentials›session_id"],
  ],
  "channel-disconnect.json :: Fetch existing channel": [
    ["{{ $json.body.owner_id }}", "kar:channels.owner_id"],
    ["{{ $json.body.type }}", "kar:channels.type"],
  ],
  "channel-disconnect.json :: Delete channels row": [
    ["{{ $('Webhook POST /channel-disconnect').item.json.body.owner_id }}", "kar:channels.owner_id"],
    ["{{ $('Webhook POST /channel-disconnect').item.json.body.type }}", "kar:channels.type"],
  ],
  "cron-followup.json :: Stale lead secimi (TR uyum filtreli)": [],
  // G20 (6 Eki): Anthropic isteği 0102 harcama kapısından geçer; taslak metni maliyet düğümünden (boşsa yazılmaz).
  "cron-followup.json :: Kapı: AI koşu aç (0102)": [
    ["$json.owner_id", "kar:owners.id"],
  ],
  "cron-followup.json :: Koşu kaydı (ai_istek_kaydet)": [
    ["$json.kosu_id", "fn:ai_istek_kaydet.p_kosu_id"],
    ["$('Stale lead secimi (TR uyum filtreli)').item.json.owner_id", "fn:ai_istek_kaydet.p_owner_id"],
    ["JSON.stringify($json.jeton)", "fn:ai_istek_kaydet.p_jeton"],
    ["$json.usd", "fn:ai_istek_kaydet.p_usd"],
    ["$json.sonuc", "fn:ai_istek_kaydet.p_sonuc"],
  ],
  "cron-followup.json :: messages.out (followup draft, drafted)": [
    ["$('Stale lead secimi (TR uyum filtreli)').item.json.owner_id", "col:messages.owner_id"],
    ["$('Stale lead secimi (TR uyum filtreli)').item.json.id", "col:messages.lead_id · kar:messages.lead_id"],
    ["$('Maliyet (resmi tarife)').item.json.metin", "col:messages.content"],
    ["$('Stale lead secimi (TR uyum filtreli)').item.json.system_id", "col:messages.system_id"],
  ],
  "cron-retry.json :: Y-2: iptal edilen batch mesajlarini blocked yap": [],
  "cron-retry.json :: 7+ gun queued'i failed yap": [],
  "cron-retry.json :: Queued mesajlar (TR uyum + batch filtreli)": [],
  "enrich-lead.json :: Lead + owner.meta oku": [
    ["$json.body.lead_id", "kar:leads.id"],
    ["$json.body.owner_id", "kar:owners.id"],
  ],
  // 26 Eki istek sınırı (0110): Hunter'dan ÖNCE kota; $1 owner · $2 lead · $3 alan adı
  "enrich-lead.json :: Hunter kotası al (istek sınırı)": [
    ["$json.owner_id", "fn:enrich_hunter_kota_al.p_owner_id"],
    ["$json.id", "fn:enrich_hunter_kota_al.p_lead_id"],
    ["$json.hunter_domain", "as:hunter_domain · fn:enrich_hunter_kota_al.p_alan_adi"],
  ],
  "enrich-lead.json :: Lead güncelle (kurumsal e-posta + kaynak)": [
    ["$json.lead_id", "kar:leads.id"],
    ["$json.owner_id", "kar:leads.owner_id"],
    ["$json.email", "col:leads.email · kosul"],
    ["$json.kaynak_url", "col:leads.source_url"],
  ],
  "ig-inbound.json :: Ret (opt-out) tespiti": [
    ["$json.text", "fn:detect_tr_optout.p_text"],
  ],
  "ig-inbound.json :: Owner + lead match": [
    ["$('Meta webhook parse').item.json.ig_user_id", "kar:channels.credentials->>ig_user_id"],
    ["$('Meta webhook parse').item.json.sender_id", "kar:messages.meta->>from_igsid"],
  ],
  "ig-inbound.json :: İmza sırrı: Vault (beklenen imza)": [
    ["$json.govde_b64", "fn:meta_imza_beklenen.p_govde_b64"],
  ],
  "ig-inbound.json :: Meta doğrulama: Vault (fail-closed)": [
    ["String(($json.query || {})['hub.mode'] || '')", "kosul"],
    ["String(($json.query || {})['hub.verify_token'] || '')", "fn:meta_webhook_jetonu_dogru.p_jeton"],
  ],
  "ig-inbound.json :: Bastir + lead reddedildi": [
    ["$('Meta webhook parse').item.json.sender_id", "col:messages.source_address · fn:suppress_contact.p_addr · json:from_igsid · ~col:messages.meta"],
    ["$json.owner_id || ''", "col:messages.owner_id · fn:log_event.p_owner_id · fn:suppress_contact.p_owner_id · kosul"],
    ["$json.lead_id || ''", "col:messages.lead_id · fn:log_event.p_ref_id · fn:mark_lead_optout.p_lead_id · fn:suppress_contact.p_lead_id"],
    ["$('Ret (opt-out) tespiti').item.json.optout_pattern", "fn:suppress_contact.p_evidence · json:pattern · ~fn:log_event.p_payload"],
    ["$('Meta webhook parse').item.json.text", "col:messages.content · ~fn:log_event.p_payload · ~json:text_excerpt"],
    ["$('Meta webhook parse').item.json.ig_message_id", "col:messages.provider_message_id"],
    ["$('Ret (opt-out) tespiti').item.json.optout_sole", "json:sole_token · ~fn:log_event.p_payload"],
    ["$('Ret (opt-out) tespiti').item.json.optout_ambiguous", "json:ambiguous · ~fn:log_event.p_payload"],
  ],
  "ig-inbound.json :: messages.in insert": [
    ["$json.owner_id", "col:messages.owner_id"],
    ["$json.lead_id", "col:messages.lead_id"],
    ["$('Meta webhook parse').item.json.text", "col:messages.content"],
    ["$('Meta webhook parse').item.json.sender_id", "col:messages.source_address · json:from_igsid · ~col:messages.meta"],
    ["$('Meta webhook parse').item.json.ig_message_id", "col:messages.provider_message_id"],
  ],
  "ig-inbound.json :: leads.status = replied": [
    ["$('Owner + lead match').item.json.lead_id", "kar:leads.id"],
  ],
  "ig-outbound.json :: Mesaj + IG kanal + IGSID + bastirma": [
    ["$json.body.message_id", "kar:messages.id"],
  ],
  "ig-outbound.json :: messages.status = sent": [
    ["$('Kapi karari (uyum + yonetisim + Meta penceresi)').item.json.id", "kar:messages.id"],
    ["$json.message_id || null", "col:messages.provider_message_id"],
  ],
  "ig-outbound.json :: messages.status = suppressed/blocked": [
    ["$json.id", "fn:log_event.p_ref_id · kar:messages.id"],
    ["$json.block_status", "col:messages.status"],
    ["$json.gate_reason_text", "col:messages.error"],
    ["$json.owner_id", "fn:log_event.p_owner_id"],
    ["$json.gate_code", "json:gate_code · ~fn:log_event.p_payload"],
    ["$json.checks_run", "json:checks_run · ~fn:log_event.p_payload"],
    ["$json.checks_skipped", "json:checks_skipped · ~fn:log_event.p_payload"],
  ],
  "insider-test.json :: events: insider satırı": [
    ["JSON.stringify($json.payload)", "fn:log_event.p_payload · ~kar:events.payload->>soru · ~kar:events.payload->>yanit_no"],
    ["$json.tip", "fn:log_event.p_type · kar:events.type"],
  ],
  "insider-test.json :: Bildirim düştüyse iz": [
    ["$json.notify_ok === true", "kosul"],
    ["$json.owner_id || ''", "fn:log_event.p_owner_id"],
    ["$json.uyari", "fn:log_event.p_payload"],
  ],
  // 30 Kas 2026: canlı akış KMYp83'te «Kill switch» ve «events: teşhis koşusu» düğümleri yok; satırları
  // test/_canlida-yok/n8n-kilit-tablosu-canlida-yok.mjs'de durur, canlıya taşınınca geri gelir (recla-bilinc#843).
  "lead-search.json :: Owner + meta.api_keys oku": [
    ["$json.body.owner_id", "kar:owners.id"],
  ],
  "lead-search.json :: Leads tablosu upsert": [
    ["(girdi alanları ad ad eşlenir)", "col:leads.*"],
    ["(eşleme anahtarı owner_id)", "kar:leads.owner_id"],
    ["(eşleme anahtarı place_id)", "kar:leads.place_id"],
  ],
  // 26 Eki: mail-bounce kapısının aynısı, 0110 ayrı Vault sırrı
  "mail-inbound.json :: İmza sırrı: Vault (beklenen imza)": [
    ["$json.id", "fn:resend_inbound_imza_beklenen.p_id"],
    ["$json.ts", "fn:resend_inbound_imza_beklenen.p_ts"],
    ["$json.govde_b64", "fn:resend_inbound_imza_beklenen.p_govde_b64"],
  ],
  "mail-bounce.json :: İmza sırrı: Vault (beklenen imza)": [
    ["$json.id", "fn:resend_imza_beklenen.p_id"],
    ["$json.ts", "fn:resend_imza_beklenen.p_ts"],
    ["$json.govde_b64", "fn:resend_imza_beklenen.p_govde_b64"],
  ],
  "mail-bounce.json :: Olay kaydı (events)": [
    ["$json.svixId", "fn:resend_olay_yaz.p_svix_id"],
    ["$json.olayTipi", "fn:resend_olay_yaz.p_tip"],
    ["$json.emailId", "fn:resend_olay_yaz.p_email_id"],
    ["JSON.stringify($json.olayPayload)", "fn:resend_olay_yaz.p_payload"],
    ["$json.severity", "fn:resend_olay_yaz.p_severity"],
    ["$json.olayZamani", "fn:resend_olay_yaz.p_olay_zamani"],
  ],
  "mail-bounce.json :: email_suppressions upsert": [
    ["$('Olay parse (Resend)').first().json.email", "col:email_suppressions.email"],
    ["$('Olay parse (Resend)').first().json.suppressionReason", "col:email_suppressions.reason"],
    ["JSON.stringify($('Olay parse (Resend)').first().json.metadata)", "col:email_suppressions.metadata"],
  ],
  "mail-bounce.json :: En son mesajı bounced işaretle": [
    ["$('Olay parse (Resend)').first().json.email", "kar:leads.email"],
    ["$('Olay parse (Resend)').first().json.emailId", "kar:messages.provider_message_id · kosul"],
    ["$('Olay parse (Resend)').first().json.markError", "col:messages.error"],
  ],
  "mail-inbound.json :: system_replies audit log": [
    ["$json.alias", "col:system_replies.alias"],
    ["$json.lead_id", "col:system_replies.lead_id"],
    ["JSON.stringify($json.raw_payload)", "col:system_replies.raw_payload"],
    ["$json.parse_status", "col:system_replies.parse_status"],
  ],
  "mail-inbound.json :: RET: suppression + lead + IYS": [
    ["$('To header parse (alias+lead_id)').item.json.lead_id", "kar:leads.id"],
    ["$('To header parse (alias+lead_id)').item.json.alias", "json:alias · ~col:email_suppressions.metadata · ~fn:log_event.p_payload"],
    ["$('To header parse (alias+lead_id)').item.json.ret_kaynagi", "kosul · ~col:email_suppressions.metadata"],
    ["$('To header parse (alias+lead_id)').item.json.ret_eslesen", "json:eslesen · ~col:email_suppressions.metadata · ~fn:log_event.p_payload"],
    ["$('To header parse (alias+lead_id)').item.json.ret_turu", "as:ret_turu · json:ret_turu · kosul · ~col:leads.last_reply_at · ~col:leads.status · ~col:leads.unsubscribed_at · ~fn:log_event.p_payload"],
    ["$('To header parse (alias+lead_id)').item.json.content", "col:messages.content"],
    ["$('To header parse (alias+lead_id)').item.json.from_address", "col:messages.source_address"],
  ],
  "mail-inbound.json :: Lead bilgisi oku": [
    ["$('To header parse (alias+lead_id)').item.json.lead_id", "kar:leads.id"],
  ],
  "mail-inbound.json :: messages.in insert": [
    ["$json.owner_id", "col:messages.owner_id"],
    ["$('To header parse (alias+lead_id)').item.json.lead_id", "col:messages.lead_id"],
    ["$('To header parse (alias+lead_id)').item.json.content", "col:messages.content"],
    ["$('To header parse (alias+lead_id)').item.json.from_address", "col:messages.source_address"],
  ],
  "mail-inbound.json :: leads.status = replied": [
    ["$('To header parse (alias+lead_id)').item.json.lead_id", "kar:leads.id"],
  ],
  // B13 (3-4 Eki): $2 göç ağaçtaysa onay_tuket'in p_id parametresi (imza ve tür ölçülür), değilse 'ifade'.
  "mail-outbound.json :: Onay tuket (onay_tuket · B13)": [
    ["$json.body.message_id", "kar:messages.id"],
    ["$json.body.onay_id", ONAY_TUKET_GOCU_VAR ? "fn:onay_tuket.p_id" : "ifade"],
    ["$('Webhook POST /send-mail').first().json.body.subject || ''", "as:icerik · json:konu"],
    ["$json.body.content_sha", "kosul"],
  ],
  "mail-outbound.json :: Mesaj + owner + alias": [
    ["$('Kapi: kimlik basligi + message_id').first().json.body.message_id", "kar:messages.id"],
    ["{{ $items().length }}", "yorum-ici"],
  ],
  "mail-outbound.json :: messages.status = sent": [
    ["$('Zorunlu alanlar + konu + footer (m.8/m.9)').first().json.message_id", "kar:messages.id"],
    ["$json.id", "col:messages.provider_id · col:messages.provider_message_id · json:provider_message_id · ~fn:log_event.p_payload"],
    ["$('Zorunlu alanlar + konu + footer (m.8/m.9)').first().json.provider", "json:provider · ~fn:log_event.p_payload"],
    ["$('Kapi karari (TR uyum)').first().json.email_status_karar", "json:email_status_karar · ~fn:log_event.p_payload"],
  ],
  "mail-outbound.json :: messages.status = blocked/suppressed": [
    ["$json.message_id", "kar:messages.id"],
    ["$json.block_status", "col:messages.status"],
    ["$json.block_reason", "col:messages.error · json:reason · ~fn:log_event.p_payload"],
    ["JSON.stringify($json.missing_fields || [])", "json:missing_fields · ~fn:log_event.p_payload"],
    ["JSON.stringify($json.checks_run || [])", "~fn:log_event.p_checks_run"],
    ["JSON.stringify($json.checks_skipped || [])", "~fn:log_event.p_checks_skipped"],
  ],
  "resend-bekci.json :: Bekçi raporu": [
    ["$json.mod", "as:mod"],
    ["'24 hours'", "fn:resend_bekci_raporu.p_pencere"],
    ["'30 minutes'", "fn:resend_bekci_raporu.p_sessiz_esik"],
  ],
  "resend-bekci.json :: Bekçi izi (events)": [
    ["$json.tur", "fn:log_event.p_type"],
    ["JSON.stringify($json.payload)", "fn:log_event.p_payload"],
    ["$json.severity", "fn:log_event.p_severity"],
  ],
  "resend-geriye-donuk.json :: Okunmamış kimlikler": [
    ["$json.liste", "~as:email_id"],
    ["$json.deneme", "as:deneme · kar:events.payload->>deneme"],
  ],
  "resend-geriye-donuk.json :: İz (events)": [
    ["JSON.stringify($json.payload)", "fn:log_event.p_payload"],
    ["$json.severity", "fn:log_event.p_severity"],
  ],
  "robot-hareket.json :: Hareket yaz (0078)": [
    ["JSON.stringify($json.body)", "fn:robot_hareket_yaz.p_paket"],
  ],
  "teshis-formu.json :: Recla owner + lead + rıza + olay": [
    ["$json.ad", "col:leads.contact_name"],
    ["$json.telefon", "col:iys_consents.address · col:leads.phone · ~kar:leads.phone"],
    ["$json.isletme", "col:leads.business_name"],
    ["$json.eposta || ''", "col:iys_consents.address · col:leads.email · kosul"],
    ["$json.iys_eposta === true", "json:iys_email_optin · kosul · ~fn:log_event.p_payload"],
    ["JSON.stringify($json.raw)", "~col:leads.raw · ~json:teshis_formu"],
    ["$json.kaynak_url", "col:iys_consents.evidence_url"],
  ],
  "teshis-formu.json :: messages.out (notice, queued)": [
    ["$json.owner_id", "col:messages.owner_id"],
    ["$json.lead_id", "col:messages.lead_id"],
    ["$json.content", "col:messages.content"],
    ["$json.system_id", "col:messages.system_id"],
    ["$json.html", "json:html · ~col:messages.meta"],
    ["$json.subject", "json:subject · ~col:messages.meta"],
  ],
  "teshis-formu.json :: Sonuç olayı (events)": [
    ["$json.owner_id", "fn:log_event.p_owner_id"],
    ["$json.lead_id", "fn:log_event.p_ref_id"],
    ["JSON.stringify({ workflow: 'teshis-formu', email: $json.email, notify: $json.notify, mail_hazir: $json.mail_hazir, mail_sebep: $json.mail_sebep })", "fn:log_event.p_payload"],
    ["$json.severity", "fn:log_event.p_severity"],
  ],
  // vapi-ozet / vapi-web (sesli ajan, Robotlar/satis/skills/sesli-ajan/akislar.py üretir): 29 Eyl denetimi, satır satır
  // okundu ve yerel PG16'da gerçek satırla koşuldu. Dördü de executeQuery + $N::tür + queryReplacement dizisi, sorguda
  // {{ }} yok; webhook'lar Header Auth. İstekten türeyen değerler: vapi-ozet'te Vapi raporundan kurulan payload ($1,
  // JSON.stringify) · vapi-web'de ip_hash ($2; "Kapı: istek" boşlukları siler, 64 karakter). İkisi de bağlı. Dikkat: $N'ler SQL yorum satırında da geçiyor; n8n'in biçimleyicisi yorumdakini de değiştirir, ham
  // satır sonu taşıyan değer yorumdan kaçar (yerelde kanıtlandı). Bugün kaçamaz: değerler JSON.stringify · metin() ·
  // sabit · DB çıktısı. Kapı'daki boşluk temizliği bu yüzden yük taşır.
  "vapi-ozet.json :: events: arama.ozet": [
    ["JSON.stringify($json.payload)", "fn:log_event.p_payload"],
    ["$json.severity", "fn:log_event.p_severity"],
  ],
  "vapi-ozet.json :: Bildirim düştüyse iz": [
    ["$json.notify_sent === true", "kosul"],
    ["$json.owner_id || ''", "fn:log_event.p_owner_id"],
    ["$json.uyari", "fn:log_event.p_payload"],
  ],
  // kar:?.ip · kar:?.toplam = CTE sütunu (r.ip = payload->>'ip_ozet' text · s.toplam, s.ip = count int); analizci CTE'yi
  // şemaya çözemez (PG_BILINEN_KUSUR'da). $1 "ifade" = işlem kilidi hashtext('recla:vapi-web:' || $1): kilit satırı
  // silinirse bu hedef düşer ve test kırmızı olur (kilitsiz 5 eşzamanlı istekte 5/5 ayrıldı, kilitliyken 2/5).
  "vapi-web.json :: Defter: yer ayır": [
    ["$json.kanal", "ifade · json:kanal · kar:events.payload->>kanal · ~fn:log_event.p_payload"],
    ["$json.ip_ozet", "json:ip_ozet · kar:?.ip · ~fn:log_event.p_payload"],
    ["$json.gun_basi_iso", "kar:events.created_at"],
    ["30", "kar:?.toplam"],
    ["2", "kar:?.ip"],
  ],
  "vapi-web.json :: Defter: boşa düştü": [
    ["$json.rez_id || ''", "json:rez · ~fn:log_event.p_payload"],
    ["$('Kapı: istek').first().json.kanal", "json:kanal · ~fn:log_event.p_payload"],
    ["String($json.vapi_kod || '')", "json:vapi_kod · ~fn:log_event.p_payload"],
  ],
  // wa-command-panel.json EMEKLİ (n8n-workflows/_eski/, 24 Eyl; $/Bilinc/recla/kararlar-24eyl/WA-PANEL-KARAR.md): kilit
  // test canlı akış dizinini tarar, arşiv buraya girmez. Üç sorgunun kilidi n8n-yapi.test.mjs '_eski/wa-command-panel.json: Kapı'.
  "wa-inbound.json :: Ret (opt-out) tespiti": [
    ["$json.text", "fn:detect_tr_optout.p_text"],
  ],
  "wa-inbound.json :: Owner + lead match": [
    ["$('Payload parse').item.json.session_id", "kar:wa_sessions.id"],
    ["$('Payload parse').item.json.from_wa", "fn:recla_norm_addr.p_addr"],
  ],
  "wa-inbound.json :: Bastir + lead reddedildi": [
    ["$('Payload parse').item.json.from_wa", "col:messages.source_address · fn:suppress_contact.p_addr"],
    ["$json.owner_id || ''", "col:messages.owner_id · fn:log_event.p_owner_id · fn:suppress_contact.p_owner_id · kosul"],
    ["$json.lead_id || ''", "col:messages.lead_id · fn:log_event.p_ref_id · fn:mark_lead_optout.p_lead_id · fn:suppress_contact.p_lead_id"],
    ["$('Ret (opt-out) tespiti').item.json.optout_pattern", "fn:suppress_contact.p_evidence · json:pattern · ~fn:log_event.p_payload"],
    ["$('Payload parse').item.json.text", "col:messages.content · ~fn:log_event.p_payload · ~json:text_excerpt"],
    ["$('Payload parse').item.json.wa_message_id", "col:messages.provider_message_id"],
    ["$('Ret (opt-out) tespiti').item.json.optout_sole", "json:sole_token · ~fn:log_event.p_payload"],
    ["$('Ret (opt-out) tespiti').item.json.optout_ambiguous", "json:ambiguous · ~fn:log_event.p_payload"],
  ],
  "wa-inbound.json :: messages.in insert": [
    ["$json.owner_id", "col:messages.owner_id"],
    ["$json.lead_id", "col:messages.lead_id"],
    ["$('Payload parse').item.json.text", "col:messages.content"],
    ["$('Payload parse').item.json.from_wa", "col:messages.source_address"],
    ["$('Payload parse').item.json.wa_message_id", "col:messages.provider_message_id"],
  ],
  "wa-inbound.json :: leads.status = replied": [
    ["$('Owner + lead match').item.json.lead_id", "kar:leads.id"],
  ],
  "wa-outbound.json :: Mesaj + WA session + kanal + bastirma": [
    ["$json.body.message_id", "kar:messages.id"],
  ],
  "wa-outbound.json :: messages.status = sent": [
    ["$('Kapi karari (uyum + yonetisim)').item.json.id", "kar:messages.id"],
    ["$json.provider_id || null", "col:messages.provider_message_id"],
  ],
  "wa-outbound.json :: messages.status = suppressed/blocked": [
    ["$json.id", "fn:log_event.p_ref_id · kar:messages.id"],
    ["$json.block_status", "col:messages.status"],
    ["$json.gate_reason_text", "col:messages.error"],
    ["$json.owner_id", "fn:log_event.p_owner_id"],
    ["$json.gate_code", "json:gate_code · ~fn:log_event.p_payload"],
    ["$json.checks_run", "json:checks_run · ~fn:log_event.p_payload"],
    ["$json.checks_skipped", "json:checks_skipped · ~fn:log_event.p_payload"],
  ],
};

// Kapsam dışı, BİLİNEN kusurlar: analizcinin bulduğu hata listesi burada AYNEN kilitli (düzelirse test
// kırmızı olur, satır silinir). Şu an 1 düğüm; akış kusuru DEĞİL, analizcinin sınırı:
//   vapi-web "Defter: yer ayır" (29 Eyl): $2 · $4 · $5 CTE sütunlarıyla karşılaştırılıyor (r.ip · s.toplam · s.ip);
//   test/sql-esleme.mjs yalnız şema tablolarını çözer, CTE'yi çözmez. Türler yerel PG16'da ölçüldü: r.ip text (= $2
//   metin), s.toplam / s.ip int (= $4::int / $5::int); n8n SQL denetimi PREPARE 59/59 hatasız. Analizci CTE'yi
//   çözmeyi öğrenince bu üç satır "artık yok" diye kırmızı olur, silinir.
//   Kapanan (24 Eyl): enrich-lead.json "Lead güncelle (email + contact)" şemada olmayan 5 sütuna yazıyordu
//   (contact_first_name · contact_last_name · contact_position · enrich_confidence · enriched_at). Canlıda
//   ölçüldü: beşi de yok (PostgREST 42703; kontrol leads.email 200). Migration YAZILMADI: kişi adı / soyadı /
//   pozisyonu ürünün KVKK kuralına aykırı (uyum.js kvkkFiltresi · claude-proxy "contact_name YAZILMAZ"); akış
//   mevcut sütunlara (email · source_url) indi, test/enrich-lead.test.mjs.
export const PG_BILINEN_KUSUR = {
  "vapi-web.json :: Defter: yer ayır": [
    "$2: 'ip' hiçbir tabloya çözülemedi",
    "$4: 's.toplam' hiçbir tabloya çözülemedi",
    "$5: 's.ip' hiçbir tabloya çözülemedi",
  ],
};

// ── IF / Switch düğümleri: koşul (parametrelerin tamamı) + sürüm + dallar (çıkış sırasıyla hedef düğümler) ──
export const KOSUL_DUGUMLERI = {
  // m1 ders yolu 2-b (14 Eki, DKS §CD · §CF): AA Lean Mean Lead Finder (03) If · If1 (token boşsa dur, Halxx7QP) · If2 (numBusinesses > maxItems dur, zuGOnW1X). Doğru dalı boş = dur.
  "m1-isletme-bulma.json :: If": { tur: "if", surum: 2.2,
    parametreler: {"conditions":{"options":{"caseSensitive":true,"leftValue":"","typeValidation":"strict","version":2},"conditions":[{"id":"k1","leftValue":"={{ $json.NextPageToken }}","rightValue":"","operator":{"type":"string","operation":"empty","singleValue":true}}],"combinator":"and"},"options":{}},
    dallar: [[],["Wait"]] },
  "m1-isletme-bulma.json :: If1": { tur: "if", surum: 2.2,
    parametreler: {"conditions":{"options":{"caseSensitive":true,"leftValue":"","typeValidation":"strict","version":2},"conditions":[{"id":"k1","leftValue":"={{ $json.NextPageToken }}","rightValue":"","operator":{"type":"string","operation":"empty","singleValue":true}}],"combinator":"and"},"options":{}},
    dallar: [[],["Get row(s) in sheet"]] },
  "m1-isletme-bulma.json :: If2": { tur: "if", surum: 2.2,
    parametreler: {"conditions":{"options":{"caseSensitive":true,"leftValue":"","typeValidation":"strict","version":2},"conditions":[{"id":"k1","leftValue":"={{ $json.numBusinesses }}","rightValue":"={{ $('Edit Fields').item.json.maxItems }}","operator":{"type":"number","operation":"gt"}}],"combinator":"and"},"options":{}},
    dallar: [[],["Wait"]] },
  // >>> m1 kişi akışı (2-c) · W2-C/kaynak/kilit_satirlari.py üretir
  "m1-get-persons-hunter.json :: If": { tur: "if", surum: 2.2,
    parametreler: {"conditions":{"options":{"caseSensitive":true,"leftValue":"","typeValidation":"loose","version":2},"conditions":[{"id":"b5c60fbc-a816-5b1f-9ea1-ebf33d484a6e","leftValue":"={{ ($json.emails || []).length }}","rightValue":0,"operator":{"type":"number","operation":"gt"}}],"combinator":"and"},"options":{}},
    dallar: [["Split Out"], ["Wait1"]] },
  "m1-get-persons-hunter.json :: If1": { tur: "if", surum: 2.2,
    parametreler: {"conditions":{"options":{"caseSensitive":true,"leftValue":"","typeValidation":"loose","version":2},"conditions":[{"id":"0e6551cb-b6b9-54c4-9419-aaded300b0ce","leftValue":"={{ $json.kayit }}","rightValue":"","operator":{"type":"boolean","operation":"true"}}],"combinator":"and"},"options":{}},
    dallar: [["Append row in sheet"], ["Wait"]] },
  "m1-get-persons-v1.json :: If": { tur: "if", surum: 2.2,
    parametreler: {"conditions":{"options":{"caseSensitive":true,"leftValue":"","typeValidation":"loose","version":2},"conditions":[{"id":"b5c60fbc-a816-5b1f-9ea1-ebf33d484a6e","leftValue":"={{ $input.all().filter(i => Object.keys(i.json).length > 0).length }}","rightValue":0,"operator":{"type":"number","operation":"gt"}}],"combinator":"and"},"options":{}},
    dallar: [["Loop Over Items"], ["Send a message"]] },
  "m1-get-persons-v1.json :: Switch": { tur: "switch", surum: 3.2,
    parametreler: {"rules":{"values":[{"conditions":{"options":{"caseSensitive":false,"leftValue":"","typeValidation":"loose","version":2},"conditions":[{"id":"4c219076-9260-548b-b92c-1f385e819a9e","leftValue":"={{ String($json.output ?? '').trim() }}","rightValue":"^(```json|\\{|\\[)","operator":{"type":"string","operation":"regex"}}],"combinator":"and"},"renameOutput":true,"outputKey":"all good"},{"conditions":{"options":{"caseSensitive":false,"leftValue":"","typeValidation":"loose","version":2},"conditions":[{"id":"dbbe98c3-21a5-55bc-a2a7-3120a41055a5","leftValue":"={{ String($json.output ?? $json.error ?? '') }}","rightValue":"too many requests","operator":{"type":"string","operation":"contains"}}],"combinator":"and"},"renameOutput":true,"outputKey":"too many"}]},"options":{"fallbackOutput":"extra","renameFallbackOutput":"Fallback"}},
    dallar: [["Code in JavaScript"], ["AI Agent2"], ["Send a message1"]] },
  "m1-get-persons-v1.json :: Switch2": { tur: "switch", surum: 3.2,
    parametreler: {"rules":{"values":[{"conditions":{"options":{"caseSensitive":false,"leftValue":"","typeValidation":"loose","version":2},"conditions":[{"id":"cced37a1-3bcd-5d56-bc53-46006d1b6216","leftValue":"={{ String($json.output ?? '').trim() }}","rightValue":"^(```json|\\{|\\[)","operator":{"type":"string","operation":"regex"}}],"combinator":"and"},"renameOutput":true,"outputKey":"all good"},{"conditions":{"options":{"caseSensitive":false,"leftValue":"","typeValidation":"loose","version":2},"conditions":[{"id":"55670a9e-fd62-5905-8d3a-483fd607495b","leftValue":"={{ String($json.output ?? $json.error ?? '') }}","rightValue":"too many requests","operator":{"type":"string","operation":"contains"}}],"combinator":"and"},"renameOutput":true,"outputKey":"too many"}]},"options":{"fallbackOutput":"extra","renameFallbackOutput":"Fallback"}},
    dallar: [["Code in JavaScript"], ["Send a message2"], ["Send a message2"]] },
  "m1-get-persons-v1.json :: If1": { tur: "if", surum: 2.2,
    parametreler: {"conditions":{"options":{"caseSensitive":true,"leftValue":"","typeValidation":"loose","version":2},"conditions":[{"id":"0e6551cb-b6b9-54c4-9419-aaded300b0ce","leftValue":"={{ $json.kayit }}","rightValue":"","operator":{"type":"boolean","operation":"true"}}],"combinator":"and"},"options":{}},
    dallar: [["Append row in sheet"], ["Update row in sheet1"]] },
  // <<< m1 kişi akışı (2-c)
  // G20 (6 Eki): izin yoksa Anthropic isteği 0 (false dalı boş); boş metinle taslak yazılmaz.
  "cron-followup.json :: AI koşu izinli mi?": { tur: "if", surum: 1,
    parametreler: {"conditions":{"boolean":[{"value1":"={{ $json.izin === true }}","value2":true}]}},
    dallar: [["Recla takip mesaji yaz"]] },
  "cron-followup.json :: Metin var mı?": { tur: "if", surum: 1,
    parametreler: {"conditions":{"boolean":[{"value1":"={{ $('Maliyet (resmi tarife)').item.json.metin !== '' }}","value2":true}]}},
    dallar: [["messages.out (followup draft, drafted)"]] },
  "cal-booking.json :: Geçerli mi?": { tur: "if", surum: 1,
    parametreler: {"conditions":{"boolean":[{"value1":"={{ $json.ok }}","value2":true}]}},
    dallar: [["Lead eşle + durum + olay"],["Respond: reddedildi"]] },
  "channel-connect.json :: Channel type routing": { tur: "switch", surum: 3.2,
    parametreler: {"rules":{"values":[{"conditions":{"options":{"caseSensitive":false,"leftValue":"","typeValidation":"loose"},"conditions":[{"leftValue":"={{ $json.body.type }}","rightValue":"gmail","operator":{"type":"string","operation":"equals"}}]},"renameOutput":false},{"conditions":{"options":{"caseSensitive":false,"leftValue":"","typeValidation":"loose"},"conditions":[{"leftValue":"={{ $json.body.type }}","rightValue":"resend","operator":{"type":"string","operation":"equals"}}]},"renameOutput":false},{"conditions":{"options":{"caseSensitive":false,"leftValue":"","typeValidation":"loose"},"conditions":[{"leftValue":"={{ $json.body.type }}","rightValue":"instagram","operator":{"type":"string","operation":"equals"}}]},"renameOutput":false},{"conditions":{"options":{"caseSensitive":false,"leftValue":"","typeValidation":"loose"},"conditions":[{"leftValue":"={{ $json.body.type }}","rightValue":"whatsapp","operator":{"type":"string","operation":"equals"}}]},"renameOutput":false}]},"options":{}},
    dallar: [["Gmail OAuth — code → token"],["Resend — validate API key"],["Instagram — validate Meta token"],["WA — Baileys worker init"]] },
  "channel-disconnect.json :: Channel type routing": { tur: "switch", surum: 3.2,
    parametreler: {"rules":{"values":[{"conditions":{"options":{"caseSensitive":false},"conditions":[{"leftValue":"={{ $json.type }}","rightValue":"email","operator":{"type":"string","operation":"equals"}}]}},{"conditions":{"options":{"caseSensitive":false},"conditions":[{"leftValue":"={{ $json.type }}","rightValue":"instagram","operator":{"type":"string","operation":"equals"}}]}},{"conditions":{"options":{"caseSensitive":false},"conditions":[{"leftValue":"={{ $json.type }}","rightValue":"whatsapp","operator":{"type":"string","operation":"equals"}}]}}]},"options":{}},
    dallar: [["Gmail — revoke token (best-effort)"],["Instagram — revoke Meta token (best-effort)"],["WhatsApp — Baileys logout"]] },
  "enrich-lead.json :: Hunter key + website var mı?": { tur: "if", surum: 1,
    parametreler: {"conditions":{"string":[{"value1":"={{ $json.meta?.api_keys?.hunter }}","operation":"isNotEmpty"},{"value1":"={{ $json.website }}","operation":"isNotEmpty"}],"combineOperation":"all"}},
    dallar: [["Domain extract"],["Respond: key veya website yok"]] },
  "enrich-lead.json :: Hunter'a sorulacak mı?": { tur: "if", surum: 1,
    parametreler: {"conditions":{"boolean":[{"value1":"={{ $json.sorulacak }}","value2":true}]}},
    dallar: [["Hunter kotası al (istek sınırı)"],["Respond: Hunter'a sorulmadı"]] },
  // 26 Eki: kimlik kapısı + istek sınırı
  "enrich-lead.json :: Geçerli mi?": { tur: "if", surum: 1,
    parametreler: {"conditions":{"boolean":[{"value1":"={{ $json.ok }}","value2":true}]}},
    dallar: [["Lead + owner.meta oku"],["Respond: reddedildi"]] },
  "enrich-lead.json :: Kota var mı?": { tur: "if", surum: 1,
    parametreler: {"conditions":{"boolean":[{"value1":"={{ $json.izin }}","value2":true}]}},
    dallar: [["Hunter.io domain-search"],["Respond: istek sınırı (429)"]] },
  "ig-inbound.json :: Token dogru mu?": { tur: "if", surum: 1,
    parametreler: {"conditions":{"boolean":[{"value1":"={{ $json.verify_ok }}","value2":true}]}},
    dallar: [["Respond: hub.challenge"],["Respond: dogrulama basarisiz"]] },
  "ig-inbound.json :: Ret beyani var mi?": { tur: "if", surum: 1,
    parametreler: {"conditions":{"boolean":[{"value1":"={{ $('Ret (opt-out) tespiti').item.json.is_optout }}","value2":true}]}},
    dallar: [["Bastir + lead reddedildi"],["Lead bulundu mu?"]] },
  "ig-inbound.json :: Lead bulundu mu?": { tur: "if", surum: 1,
    parametreler: {"conditions":{"boolean":[{"value1":"={{ !!$json.lead_id }}","value2":true}]}},
    dallar: [["messages.in insert"],["Respond: no match (Meta 200)"]] },
  "ig-inbound.json :: İmza başlığı var mı?": { tur: "if", surum: 1,
    parametreler: {"conditions":{"boolean":[{"value1":"={{ $json.ok }}","value2":true}]}},
    dallar: [["İmza sırrı: Vault (beklenen imza)"],["Respond: reddedildi"]] },
  "ig-inbound.json :: İmza geçerli mi?": { tur: "if", surum: 1,
    parametreler: {"conditions":{"boolean":[{"value1":"={{ $json.ok }}","value2":true}]}},
    dallar: [["Meta webhook parse"],["Respond: reddedildi"]] },
  "ig-outbound.json :: Kapi acik mi?": { tur: "if", surum: 1,
    parametreler: {"conditions":{"boolean":[{"value1":"={{ $json.gate_ok }}","value2":true}]}},
    dallar: [["Meta Graph API send"],["messages.status = suppressed/blocked"]] },
  "insider-test.json :: Geçerli mi?": { tur: "if", surum: 1,
    parametreler: {"conditions":{"boolean":[{"value1":"={{ $json.ok }}","value2":true}]}},
    dallar: [["events: insider satırı"],["Respond: reddedildi"]] },
  "insider-test.json :: Bildirim gerekli mi?": { tur: "if", surum: 1,
    parametreler: {"conditions":{"boolean":[{"value1":"={{ $json.gonder }}","value2":true}]}},
    dallar: [["hello@ bildirimi (Resend)"],["Sonuç özeti"]] },
  "isletme-tanisi.json :: Geçerli mi?": { tur: "if", surum: 1,
    parametreler: {"conditions":{"boolean":[{"value1":"={{ $json.ok }}","value2":true}]}},
    dallar: [["Yol: Haiku mu?"],["Respond: reddedildi"]] },
  "isletme-tanisi.json :: Teşhis geçerli mi?": { tur: "if", surum: 1,
    parametreler: {"conditions":{"boolean":[{"value1":"={{ $json.ok }}","value2":true}]}},
    dallar: [["Respond OK"],["Karar: 2. Haiku denemesi"]] },
  "isletme-tanisi.json :: Yeniden denensin mi?": { tur: "if", surum: 1,
    parametreler: {"conditions":{"boolean":[{"value1":"={{ $json.yeniden }}","value2":true}]}},
    dallar: [["Gemini yedek: 2. deneme (red gerekçeli)"],["Hata: yalnız sunucu logu"]] },
  // 30 Kas 2026 · kademe (#836): Kapı `yol` verir; Haiku ana, hata/red → 2. Haiku → Gemini ücretli yedek.
  "isletme-tanisi.json :: Yol: Haiku mu?": { tur: "if", surum: 1,
    parametreler: {"conditions":{"string":[{"value1":"={{ $json.yol }}","value2":"haiku"}]}},
    dallar: [["Gemini: teşhis"],["Gemini yedek: teşhis (3.5-flash-lite)"]] },
  "isletme-tanisi.json :: 2. Haiku mı?": { tur: "if", surum: 1,
    parametreler: {"conditions":{"string":[{"value1":"={{ $json.hedef }}","value2":"haiku2"}]}},
    dallar: [["Claude: 2. deneme (Haiku düşünmesiz)"],["Lite'a mı?"]] },
  "isletme-tanisi.json :: Lite'a mı?": { tur: "if", surum: 1,
    parametreler: {"conditions":{"string":[{"value1":"={{ $json.hedef }}","value2":"lite"}]}},
    dallar: [["Gemini yedek: teşhis (3.5-flash-lite)"],["Karar: lite yeniden deneme (K47)"]] },
  "lead-search.json :: Geçerli mi?": { tur: "if", surum: 1,
    parametreler: {"conditions":{"boolean":[{"value1":"={{ $json.ok }}","value2":true}]}},
    dallar: [["Owner + meta.api_keys oku"],["Respond: reddedildi"]] },
  "lead-search.json :: Google Places key var mı?": { tur: "if", surum: 1,
    parametreler: {"conditions":{"string":[{"value1":"={{ $json.meta?.api_keys?.google_places }}","operation":"isNotEmpty"}]}},
    dallar: [["Google Places API (kullanıcı key)"],["Respond: key yok"]] },
  // 26 Eki: mail-inbound svix kapısı (mail-bounce'unkinin aynısı)
  "mail-inbound.json :: Başlıklar tamam mı?": { tur: "if", surum: 1,
    parametreler: {"conditions":{"boolean":[{"value1":"={{ $json.ok }}","value2":true}]}},
    dallar: [["İmza sırrı: Vault (beklenen imza)"],["Respond: reddedildi"]] },
  "mail-inbound.json :: İmza geçerli mi?": { tur: "if", surum: 1,
    parametreler: {"conditions":{"boolean":[{"value1":"={{ $json.ok }}","value2":true}]}},
    dallar: [["To header parse (alias+lead_id)"],["Respond: reddedildi"]] },
  "mail-bounce.json :: Başlıklar tamam mı?": { tur: "if", surum: 1,
    parametreler: {"conditions":{"boolean":[{"value1":"={{ $json.ok }}","value2":true}]}},
    dallar: [["İmza sırrı: Vault (beklenen imza)"],["Respond: reddedildi"]] },
  "mail-bounce.json :: İmza geçerli mi?": { tur: "if", surum: 1,
    parametreler: {"conditions":{"boolean":[{"value1":"={{ $json.ok }}","value2":true}]}},
    dallar: [["Olay parse (Resend)"],["Respond: reddedildi"]] },
  "mail-bounce.json :: Yeni olay mı?": { tur: "if", surum: 1,
    parametreler: {"conditions":{"boolean":[{"value1":"={{ $json.yeni }}","value2":true}]}},
    dallar: [["Suppress edilecek mi?"],["Respond: tekrar"]] },
  "mail-bounce.json :: Suppress edilecek mi?": { tur: "if", surum: 1,
    parametreler: {"conditions":{"boolean":[{"value1":"={{ $('Olay parse (Resend)').first().json.shouldSuppress }}","value2":true}]}},
    dallar: [["email_suppressions upsert"],["Respond: kaydedildi"]] },
  "mail-inbound.json :: Lead ID parse oldu mu?": { tur: "if", surum: 1,
    parametreler: {"conditions":{"string":[{"value1":"={{ $('To header parse (alias+lead_id)').item.json.parse_status }}","operation":"equal","value2":"parsed"}]}},
    dallar: [["Ret (unsubscribe) mi?"],["Respond: no match"]] },
  "mail-inbound.json :: Ret (unsubscribe) mi?": { tur: "if", surum: 1,
    parametreler: {"conditions":{"boolean":[{"value1":"={{ $('To header parse (alias+lead_id)').item.json.is_unsubscribe }}","value2":true}]}},
    dallar: [["RET: suppression + lead + IYS"],["Lead bilgisi oku"]] },
  // 26 Eki: Postgres v2 boş sonuçta {success:true} üretir → send-mail message_id'siz çağrılıyordu (her gün 400).
  "cron-retry.json :: Mesaj var mı?": { tur: "if", surum: 1,
    parametreler: {"conditions":{"boolean":[{"value1":"={{ !!($json.id) }}","value2":true}]}},
    dallar: [["Mail outbound workflow tetikle"],[]] },
  "mail-outbound.json :: Kimlik gecerli mi?": { tur: "if", surum: 1,
    parametreler: {"conditions":{"boolean":[{"value1":"={{ $json.ok }}","value2":true}]}},
    dallar: [["Onay tuket (onay_tuket · B13)"],["Respond: yetkisiz"]] },
  "mail-outbound.json :: Onay gecerli mi?": { tur: "if", surum: 1,
    parametreler: {"conditions":{"boolean":[{"value1":"={{ $json.onay_izin }}","value2":true}]}},
    dallar: [["Mesaj + owner + alias"],["Respond: onaysiz"]] },
  "mail-outbound.json :: Gonderilebilir mi?": { tur: "if", surum: 1,
    parametreler: {"conditions":{"boolean":[{"value1":"={{ $json.can_send }}","value2":true}]}},
    dallar: [["Provider sec (BYO oncelikli)"],["messages.status = blocked/suppressed"]] },
  "mail-outbound.json :: Resend API cagrisi mi?": { tur: "if", surum: 1,
    parametreler: {"conditions":{"string":[{"value1":"={{ $json.provider }}","operation":"regex","value2":"user_resend|recla_trial"}]}},
    dallar: [["Resend API (kullanici veya trial key)"],["Respond: Gmail/SMTP TODO"]] },
  "resend-bekci.json :: Gönderilecek mi?": { tur: "if", surum: 1,
    parametreler: {"conditions":{"boolean":[{"value1":"={{ $json.gonder }}","value2":true}]}},
    dallar: [["Resend → yusuf@ (bekçi)"],[]] },
  "teshis-formu.json :: Geçerli mi?": { tur: "if", surum: 1,
    parametreler: {"conditions":{"boolean":[{"value1":"={{ $json.ok }}","value2":true}]}},
    dallar: [["Recla owner + lead + rıza + olay"],["Respond: reddedildi"]] },
  "teshis-formu.json :: E-posta verildi mi?": { tur: "if", surum: 1,
    parametreler: {"conditions":{"boolean":[{"value1":"={{ $json.has_email }}","value2":true}]}},
    dallar: [["messages.out (notice, queued)"],["Operatöre bildirim (Resend)"]] },
  // vapi-* (29 Eyl denetimi): altısı da "=== true" katı koşul; ok / yaz yalnız Kapı doğrulayınca true (başlık · rapor
  // türü · araç adı + alanlar · defterde yer · Vapi 2xx + webCallUrl · boş saat). Yanlış dal 401 / 429 / 502 ya da
  // araç sonucu ile biter, yazmaz. Yerelde gerçek Code düğümleriyle eşleşen + eşleşMEyen girdiyle koşuldu.
  "vapi-ozet.json :: Rapor mu?": { tur: "if", surum: 1,
    parametreler: {"conditions":{"boolean":[{"value1":"={{ $json.ok === true }}","value2":true}]}},
    dallar: [["events: arama.ozet"],["Respond: yok say"]] },
  "vapi-randevu.json :: Cal.com'a sor?": { tur: "if", surum: 1,
    parametreler: {"conditions":{"boolean":[{"value1":"={{ $json.ok === true }}","value2":true}]}},
    dallar: [["Cal.com: boş saatler"],["Respond: araç sonucu"]] },
  "vapi-randevu.json :: Yazılacak mı?": { tur: "if", surum: 1,
    parametreler: {"conditions":{"boolean":[{"value1":"={{ $json.yaz === true }}","value2":true}]}},
    dallar: [["Cal.com: randevu yaz"],["Respond: araç sonucu"]] },
  "vapi-web.json :: İstek geçerli mi?": { tur: "if", surum: 1,
    parametreler: {"conditions":{"boolean":[{"value1":"={{ $json.ok === true }}","value2":true}]}},
    dallar: [["Defter: yer ayır"],["Respond: sonuç"]] },
  "vapi-web.json :: Geçti mi?": { tur: "if", surum: 1,
    parametreler: {"conditions":{"boolean":[{"value1":"={{ $json.ok === true }}","value2":true}]}},
    dallar: [["JWT: kısa ömürlü public jeton"],["Respond: sonuç"]] },
  "vapi-web.json :: Açıldı mı?": { tur: "if", surum: 1,
    parametreler: {"conditions":{"boolean":[{"value1":"={{ $json.ok === true }}","value2":true}]}},
    dallar: [["Respond: sonuç"],["Defter: boşa düştü"]] },
  // wa-command-panel.json EMEKLİ (_eski/, 24 Eyl): 6 IF satırı kaldırıldı — arşiv kilit dizininde değil.
  "wa-inbound.json :: Ret beyani var mi?": { tur: "if", surum: 1,
    parametreler: {"conditions":{"boolean":[{"value1":"={{ $('Ret (opt-out) tespiti').item.json.is_optout }}","value2":true}]}},
    dallar: [["Bastir + lead reddedildi"],["Lead bulundu mu?"]] },
  "wa-inbound.json :: Lead bulundu mu?": { tur: "if", surum: 1,
    parametreler: {"conditions":{"boolean":[{"value1":"={{ !!$json.lead_id }}","value2":true}]}},
    dallar: [["messages.in insert"],["Respond: no match"]] },
  "wa-outbound.json :: Kapi acik mi?": { tur: "if", surum: 1,
    parametreler: {"conditions":{"boolean":[{"value1":"={{ $json.gate_ok }}","value2":true}]}},
    dallar: [["Baileys worker'a forward"],["messages.status = suppressed/blocked"]] },
  // S hat (19 Eki, fiş 20261019-1012): döngü durma ölçütleri — A325 tavan_tur 3 · A326 max_deneme 3 (test/s-donguler.test.mjs).
  "s-seo-title-outline.json :: Yeniden dene?": { tur: "if", surum: 2.2,
    parametreler: {"conditions":{"options":{"caseSensitive":true,"leftValue":"","typeValidation":"strict","version":2},"conditions":[{"id":"k1","leftValue":"={{ $json.karar }}","rightValue":"yeniden","operator":{"type":"string","operation":"equals"}}],"combinator":"and"},"options":{}},
    dallar: [["Koşu sınırı"], ["Final Output"]] },
  "s-fix-until-green.json :: Query Succeeded?": { tur: "if", surum: 2.2,
    parametreler: {"conditions":{"options":{"caseSensitive":true,"leftValue":"","typeValidation":"strict","version":2},"conditions":[{"id":"k1","leftValue":"={{ $json.ok }}","rightValue":"","operator":{"type":"boolean","operation":"true","singleValue":true}}],"combinator":"and"},"options":{}},
    dallar: [["Final Output - Success"], ["Log Fix If Retry"]] },
  "s-fix-until-green.json :: Max Attempts Reached?": { tur: "if", surum: 2.2,
    parametreler: {"conditions":{"options":{"caseSensitive":true,"leftValue":"","typeValidation":"strict","version":2},"conditions":[{"id":"k1","leftValue":"={{ $json.deneme }}","rightValue":"={{ $json.max_deneme }}","operator":{"type":"number","operation":"gte"}}],"combinator":"and"},"options":{}},
    dallar: [["Final Output - Failed"], ["Prepare Retry"]] },
};

// ── 0077 sabitleri: nesne başına metin sırasıyla (test/sql-esleme.mjs sqlSabitleri) ──
//   sure  interval sabitleri ve varsayılanları · esik  p_simdi'ye göre pencere/eşik karşılaştırmaları
//   liste [not] in ('…') · desen [not] like · esit = / <> '…'
// Önemliler: sorun_o "severity in ('warn', 'error', 'critical')" (tanınmayan/uyarı düzeyli Resend olayı sorun
// sayılır, mail-bounce sticky) · sorun_o "type not in (…)" (e-posta yaşam döngüsü olayları sorun_e'de bir kez
// sayılır; failed/delayed iki kez sayılmaz) · "ilk_olay_at <= p_simdi - p_sessiz_esik" (sessizlik eşiği
// parametreden) · "u.created_at > p_simdi - interval '24 hours'" (webhook uyarısı 24 saatte bir).
export const SQL_SABITLERI = {
  '0077_teslim_bekcisi.sql': {
    "index events_resend_svix_uq": [
      "desen: type like 'resend.%'",
    ],
    "index events_resend_email_idx": [
      "desen: type like 'resend.%'",
    ],
    "function resend_olay_yaz": [
      "esit: coalesce(p_svix_id, '') = ''",
      "desen: p_tip not like 'resend.%'",
      "esit: coalesce(p_email_id, '') <> ''",
      "esit: m.direction = 'out'",
      "desen: type like 'resend.%'",
      "desen: e.type like 'resend.%'",
      "esit: p_tip = 'resend.email.delivered'",
    ],
    "function resend_imza_beklenen": [
      "esit: coalesce(p_id, '') = ''",
      "esit: coalesce(p_ts, '') = ''",
      "esit: coalesce(v_sir, '') = ''",
    ],
    "view resend_teslim": [
      "desen: type like 'resend.email.%'",
      "liste: type in ('resend.email.sent', 'resend.email.delivered', 'resend.email.delivery_delayed', 'resend.email.bounced', 'resend.email.complained', 'resend.email.failed', 'resend.email.suppressed')",
      "esit: coalesce(payload ->> 'email_id', '') <> ''",
      "esit: coalesce(payload ->> 'from', '') <> ''",
      "esit: coalesce(payload ->> 'subject', '') <> ''",
      "esit: coalesce(payload ->> 'kaynak', '') <> ''",
      "esit: olay = 'email.sent'",
      "esit: olay = 'email.delivered'",
      "esit: olay = 'email.bounced'",
      "esit: olay = 'email.complained'",
      "esit: olay = 'email.failed'",
      "esit: olay = 'email.suppressed'",
      "esit: olay = 'email.delivery_delayed'",
      "esit: payload -> 'detay' <> '{}'",
      "esit: olay = 'email.complained'",
      "esit: olay = 'email.bounced'",
      "esit: olay = 'email.suppressed'",
      "esit: olay = 'email.failed'",
      "esit: olay = 'email.delivered'",
      "esit: olay = 'email.delivery_delayed'",
    ],
    "function resend_bekci_raporu": [
      "sure: p_pencere varsayılan '24 hours'",
      "sure: p_sessiz_esik varsayılan '30 minutes'",
      "esik: coalesce(gonderildi_at, ilk_olay_at) > p_simdi - p_pencere",
      "esik: coalesce(gonderildi_at, ilk_olay_at) <= p_simdi",
      "esit: coalesce(kaynak, '') <> 'bekci'",
      "esit: durum = 'bekliyor'",
      "esit: durum = 'bekliyor'",
      "liste: durum in ('sikayet', 'bounce', 'bastirildi', 'basarisiz', 'gecikmede')",
      "esit: durum = 'bekliyor'",
      "esik: ilk_olay_at <= p_simdi - p_sessiz_esik",
      "desen: type like 'resend.%'",
      "liste: severity in ('warn', 'error', 'critical')",
      "liste: type not in ('resend.email.sent', 'resend.email.delivered', 'resend.email.delivery_delayed', 'resend.email.bounced', 'resend.email.complained', 'resend.email.failed', 'resend.email.suppressed', 'resend.email.opened', 'resend.email.clicked', 'resend.email.scheduled', 'resend.email.received')",
      "esik: created_at > p_simdi - p_pencere",
      "esik: created_at <= p_simdi",
      "esit: type = 'message.sent'",
      "esit: type = 'teshis.notified'",
      "desen: type not like 'resend.%'",
      "esit: coalesce(x.rid, '') <> ''",
      "esik: x.created_at > p_simdi - p_pencere",
      "esik: x.created_at <= p_simdi - p_sessiz_esik",
      "desen: e.type like 'resend.email.%'",
      "desen: type like 'resend.%'",
      "liste: w2.durum in ('kirik', 'eksik')",
      "liste: type in ('bekci.uyari', 'bekci.ozet')",
      "esit: jsonb_typeof(payload -> 'anahtarlar') = 'array'",
      "esit: s.sinif <> 'webhook'",
      "esik: u.created_at > p_simdi - interval '24 hours'",
      "liste: type in ('bekci.uyari', 'bekci.ozet')",
      "esit: coalesce(payload ->> 'resend_id', '') <> ''",
      "esik: created_at <= p_simdi - p_sessiz_esik",
      "esit: coalesce(t.kaynak, '') = 'bekci'",
      "liste: t.durum in ('sikayet', 'bounce', 'bastirildi', 'basarisiz')",
      "esit: type = 'bekci.geriye_donuk'",
      "esit: durum = 'teslim'",
      "esit: durum = 'bounce'",
      "esit: durum = 'sikayet'",
      "esit: durum = 'basarisiz'",
      "esit: durum = 'bastirildi'",
      "esit: durum = 'gecikmede'",
      "esit: durum = 'bekliyor'",
      "liste: son_durum in ('sikayet', 'bounce', 'bastirildi', 'basarisiz')",
      "esit: son_durum = 'teslim'",
    ],
  },
  // 0080: 0077 §5'in yerine geçen resend_bekci_raporu (imza aynı; GOC_IZINLERI'nde). Fark 0077'ye göre: sorun_o
  // "severity in ('error', 'critical')" + "coalesce(payload -> 'detay' ->> 'ham_tip', '') <> ''" (warn düzeyli BİLİNEN olay —
  // domain.updated — sorun değil; tanınmayan tip sorun) · ilk_olay CTE'sinin "type like 'resend.%'" deseni (webhook'un ilk
  // olayından önceki kayıt ölçülemez). Ölçüm: 25 Eyl 04:00 yürütme 621, Robotlar/site/kayit/*-bekci-yanlis-alarm/OLGULAR.md.
  '0080_bekci_yanlis_alarm.sql': {
    "function resend_bekci_raporu": [
      "sure: p_pencere varsayılan '24 hours'",
      "sure: p_sessiz_esik varsayılan '30 minutes'",
      "esik: coalesce(gonderildi_at, ilk_olay_at) > p_simdi - p_pencere",
      "esik: coalesce(gonderildi_at, ilk_olay_at) <= p_simdi",
      "esit: coalesce(kaynak, '') <> 'bekci'",
      "esit: durum = 'bekliyor'",
      "esit: durum = 'bekliyor'",
      "liste: durum in ('sikayet', 'bounce', 'bastirildi', 'basarisiz', 'gecikmede')",
      "esit: durum = 'bekliyor'",
      "esik: ilk_olay_at <= p_simdi - p_sessiz_esik",
      "desen: type like 'resend.%'",
      "liste: severity in ('error', 'critical')",
      "esit: coalesce(payload -> 'detay' ->> 'ham_tip', '') <> ''",
      "liste: type not in ('resend.email.sent', 'resend.email.delivered', 'resend.email.delivery_delayed', 'resend.email.bounced', 'resend.email.complained', 'resend.email.failed', 'resend.email.suppressed', 'resend.email.opened', 'resend.email.clicked', 'resend.email.scheduled', 'resend.email.received')",
      "esik: created_at > p_simdi - p_pencere",
      "esik: created_at <= p_simdi",
      "desen: type like 'resend.%'",
      "esit: type = 'message.sent'",
      "esit: type = 'teshis.notified'",
      "desen: type not like 'resend.%'",
      "esit: coalesce(x.rid, '') <> ''",
      "esik: x.created_at > p_simdi - p_pencere",
      "esik: x.created_at <= p_simdi - p_sessiz_esik",
      "desen: e.type like 'resend.email.%'",
      "desen: type like 'resend.%'",
      "liste: w2.durum in ('kirik', 'eksik')",
      "liste: type in ('bekci.uyari', 'bekci.ozet')",
      "esit: jsonb_typeof(payload -> 'anahtarlar') = 'array'",
      "esit: s.sinif <> 'webhook'",
      "esik: u.created_at > p_simdi - interval '24 hours'",
      "liste: type in ('bekci.uyari', 'bekci.ozet')",
      "esit: coalesce(payload ->> 'resend_id', '') <> ''",
      "esik: created_at <= p_simdi - p_sessiz_esik",
      "esit: coalesce(t.kaynak, '') = 'bekci'",
      "liste: t.durum in ('sikayet', 'bounce', 'bastirildi', 'basarisiz')",
      "esit: type = 'bekci.geriye_donuk'",
      "esit: durum = 'teslim'",
      "esit: durum = 'bounce'",
      "esit: durum = 'sikayet'",
      "esit: durum = 'basarisiz'",
      "esit: durum = 'bastirildi'",
      "esit: durum = 'gecikmede'",
      "esit: durum = 'bekliyor'",
      "liste: son_durum in ('sikayet', 'bounce', 'bastirildi', 'basarisiz')",
      "esit: son_durum = 'teslim'",
    ],
  },
};

// ── mail-bounce.json "Olay parse (Resend)": olay tipi tablosu ──
// tip → [severity, bastırma nedeni (null = bastırılmaz)]. Parse kodundaki BILINEN + 'email.bounced' ile
// birebir aynı küme olmalı; HER tip tanınır (tanindi=true, detay.ham_tip YOK). Resend panelinde seçili 19 tip
// (24 Eyl gece, kullanıcı) · resend.com/docs/dashboard/webhooks/event-types [TÜRETİLDİ: derslerde yok].
export const OLAY_TIPLERI = {
  'email.sent': ['info', null],
  'email.delivered': ['info', null],
  'email.delivery_delayed': ['warn', null],
  'email.bounced': ['error', 'hard_bounce'], // bounce.type Permanent; Transient/Undetermined → warn + soft_bounce_max
  'email.complained': ['error', 'complaint'],
  'email.failed': ['error', null],
  'email.suppressed': ['error', null],
  'email.opened': ['info', null],
  'email.clicked': ['info', null],
  'email.scheduled': ['info', null],
  'email.received': ['info', null],
  'domain.created': ['info', null],
  'domain.updated': ['warn', null],
  'domain.deleted': ['error', null],
  'contact.created': ['info', null],
  'contact.updated': ['info', null],
  'contact.deleted': ['info', null],
  'suppression.added': ['error', null],
  'suppression.removed': ['info', null],
};

// Olay zamanı kaynağı (olayZamani → resend_olay_yaz p_olay_zamani → delivered_at / teslim_at):
// önce olayın kendi zamanı (gövdenin üst düzey created_at), yoksa data.created_at (e-postanın oluşturulma
// zamanı), ikisi de yoksa '' (SQL satır zamanını kullanır). [gövdede üst düzey, data'da, beklenen]
export const OLAY_ZAMANI_KAYNAGI = [
  ['2026-09-24T10:00:05.000Z', '2026-09-24T07:00:00.000Z', '2026-09-24T10:00:05.000Z'],
  [undefined, '2026-09-24T07:00:00.000Z', '2026-09-24T07:00:00.000Z'],
  ['2026-09-24T10:00:05.000Z', undefined, '2026-09-24T10:00:05.000Z'],
  [undefined, undefined, ''],
];

// ── Bağlantılar (connections): teslim bekçisinin 3 akışı — kaynak → [çıkış 0 hedefleri], [çıkış 1 hedefleri] … ──
// Neden (24 Eyl 3. tur bağımsız sınama, Y10): IF dışı bağlantılar kilitli değildi; resend-bekci'de 2 saatlik cron
// "Mod: özet"e, 06:00 cron'u "Mod: kontrol"e bağlanınca test yalnız ulaşılabilirliğe baktığı için yeşil kaldı.
// Hedef "Ad" = main bağlantısı, giriş 0; başka giriş / tür "Ad ⟨tür giriş N⟩"; main dışı çıkış türü kaynak adında
// "Kaynak ⟨tür⟩". Boş çıkış [] olarak yazılır (IF'in yanlış dalı bilerek boş). Tablo düğümlerden üretildi, satır
// satır okundu (24 Eyl). Tam kilit (test/kilit/) aynı bağlantıları özetle de kilitler; bu tablo okunur hâlidir.
export const BAGLANTILAR = {
  "mail-bounce.json": {
    "Webhook POST /resend-bounce": [["Kapı 1: başlık + ham gövde"]],
    "Kapı 1: başlık + ham gövde": [["Başlıklar tamam mı?"]],
    "Başlıklar tamam mı?": [["İmza sırrı: Vault (beklenen imza)"], ["Respond: reddedildi"]],
    "İmza sırrı: Vault (beklenen imza)": [["Kapı 2: imza doğrula"]],
    "Kapı 2: imza doğrula": [["İmza geçerli mi?"]],
    "İmza geçerli mi?": [["Olay parse (Resend)"], ["Respond: reddedildi"]],
    "Olay parse (Resend)": [["Olay kaydı (events)"]],
    "Olay kaydı (events)": [["Yeni olay mı?"]],
    "Yeni olay mı?": [["Suppress edilecek mi?"], ["Respond: tekrar"]],
    "Suppress edilecek mi?": [["email_suppressions upsert"], ["Respond: kaydedildi"]],
    "email_suppressions upsert": [["En son mesajı bounced işaretle"]],
    "En son mesajı bounced işaretle": [["Respond OK"]],
  },
  "resend-bekci.json": {
    "Cron 2 saatte bir (UTC)": [["Mod: kontrol"]],
    "Cron 06:00 UTC (09:00 TR) özet": [["Mod: özet"]],
    "Mod: kontrol": [["Bekçi raporu"]],
    "Mod: özet": [["Bekçi raporu"]],
    "Bekçi raporu": [["Karar + metin"]],
    "Karar + metin": [["Gönderilecek mi?"]],
    "Gönderilecek mi?": [["Resend → yusuf@ (bekçi)"], []],
    "Resend → yusuf@ (bekçi)": [["Gönderim sonucu"]],
    "Gönderim sonucu": [["Bekçi izi (events)"]],
  },
  "resend-geriye-donuk.json": {
    "Cron saatte bir (iş bitince boş geçer)": [["Kimlik listesi (23 Eyl ölçümü)"]],
    "Kimlik listesi (23 Eyl ölçümü)": [["Okunmamış kimlikler"]],
    "Okunmamış kimlikler": [["Resend: e-posta durumu (GET)"]],
    "Resend: e-posta durumu (GET)": [["Sonuç satırları"]],
    "Sonuç satırları": [["İz (events)"]],
  },
};
