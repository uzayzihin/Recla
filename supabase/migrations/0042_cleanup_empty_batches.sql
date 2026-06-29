-- v387 cleanup: 2026-06-29 canlı testte tespit edilen "boş batch" kalıntıları.
-- Bug A: send_batch tool 0-mail durumunda batch row insert ediyordu (Hunter
-- domain bulamayınca, sitesi olmayan niş için). UI'da "0 mesaj · email batch"
-- görünüyordu, _reclaUpdateApprovalsPill saçma sayım veriyordu, approve-batch
-- silent geçiyordu (Bug B). v387'de send_batch + approve-batch guard'ları
-- eklendi; geçmişe dair temizlik bu migration ile yapılır.
--
-- Etki: status='awaiting_approval' AND 0 'out' message → status='cancelled'.
-- Veri kaybı yok — row'lar duruyor, note ile işaretleniyor.

UPDATE batches
SET
  status = 'cancelled',
  note = COALESCE(note || ' | ', '') || 'v387 auto-cancelled 2026-06-29: 0 messages, send_batch domain çakışması'
WHERE
  status = 'awaiting_approval'
  AND id NOT IN (
    SELECT DISTINCT batch_id FROM messages
    WHERE direction = 'out' AND batch_id IS NOT NULL
  );

-- Doğrulama (manuel çalıştırma için):
-- SELECT count(*) FROM batches WHERE status = 'awaiting_approval'
--   AND id NOT IN (SELECT DISTINCT batch_id FROM messages WHERE direction='out' AND batch_id IS NOT NULL);
-- Beklenen: 0
