-- ============================================================================
-- 0113 · Platform bayrak listesine icerik_enabled (içerik motoru platform DUR'u)
-- ============================================================================
-- Bulgu (19 Kas 2026, canlı kurulum): 0111 icerik_platform_dur ve kurulum betiği platform_flags'a 'icerik_enabled' yazar,
-- ama 0055'in platform_flags_bilinen_anahtar kısıtı yalnız dört anahtarı kabul ediyor → "DUR: bayrak yazılamadı"
-- (dagit-icerik.sh uygula, 2/5). 0111 sınama taklidinde kısıt yoktu, bu yüzden sınama yakalamadı.
-- Kısıt, bilinen bütün anahtarların birleşimiyle yeniden kurulur (0055 + 0100 teshis + 0102 ai + 0111 icerik); 0100 ve 0102
-- de aynı birleşimi yazacak şekilde güncellendi, sırayla hangisi sonra uygulanırsa uygulansın anahtar düşmez.
-- Var olan satırlara dokunmaz; yeniden koşulabilir. İş kaydı: uzayzihin/recla-bilinc#262.
alter table platform_flags drop constraint if exists platform_flags_bilinen_anahtar;
alter table platform_flags add constraint platform_flags_bilinen_anahtar
  check (key in ('send_enabled','outreach_engine_enabled',
                 'call_engine_enabled','lead_search_enabled','teshis_enabled',
                 'ai_harcama_enabled','ai_gunluk_kosu_tavani',
                 'icerik_enabled'));
