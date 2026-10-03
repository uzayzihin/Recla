// onay-kapisi.js — Edge tarafında ONAY kapısı (saf JS: Deno'da import edilir, Node'da sınanır).
//
// Site sözü: "Onayın olmadan dışarı hiçbir mesaj gitmez." (recla.app /) · "Her taslak onayınıza tabi;
// onaysız dışarı gönderilmez." (/kosullar).
//
// ⚠️ BULUNUŞ (3 Eki 2026, $/Bilinc/orkestra/plan-anlik/20261003-MAIL-KAPISI-SONUC.md): /scheduled/queued-retry
// partinin durumunu OKUYUP DENETLEMİYORDU. Partideki 'queued' iletileri 'drafted'a çevirip dispatchEmailBatch'e
// veriyordu; dispatchEmailBatch partide 'sent' ve 'failed' dışındaki her iletiyi Gmail'e gönderir. Onay
// bekleyen (awaiting_approval) ya da iptal edilmiş (cancelled) bir partide 'queued' ileti kalırsa sabah
// yeniden denemesi onu onaysız gönderirdi. n8n cron-retry.json aynı işi `b.status in ('approved',
// 'sending', 'sent')` süzgeciyle yapıyor; liste buradan aynısı.
//
// İzin listesi, varsayılan RET: listede olmayan, boş ya da bilinmeyen durum onaysız sayılır.

/** Gönderime izin veren parti durumları (batch_status enum'u, 0001_init). cron-retry.json ile aynı. */
export const ONAYLI_PARTI_DURUMLARI = Object.freeze(["approved", "sending", "sent"]);

/**
 * Parti onaylı mı? Yalnız satırın KENDİ status alanına bakar; parti yoksa / durum bilinmiyorsa false.
 * @param {{ status?: unknown } | null | undefined} parti
 * @returns {boolean}
 */
export function partiOnayliMi(parti) {
  if (!parti || typeof parti.status !== "string") return false;
  return ONAYLI_PARTI_DURUMLARI.includes(parti.status);
}
