// Takip taslağı yazımı (/owner/followup-now).
// Gönderim döngüsü (dispatchEmail · dispatchWhatsApp*) partideki kişileri
// YALNIZ batch_leads'ten okur: taslak mesajı batch_leads bağı olmadan
// yazılırsa onaydan sonra o kişiye hiçbir şey gitmez. Bu yüzden ikisi
// birlikte yazılır (öteki taslak yolları da böyle: index.ts sohbet aracı
// ve aday listesi yolları batch_leads + messages 'drafted').
// Durum 'drafted': message_status enum'unda 'pending' YOK (0001 · 0027 ·
// 0044); eski kod 'pending' yazıyordu, ekleme enum hatasıyla düşüyordu.
// Bu modül gönderim yapmaz: parti onay bekler (awaiting_approval).

export const TAKIP_TASLAK_DURUMU = "drafted";

export type TakipTaslak = {
  ownerId: string;
  systemId: string | null;
  leadId: string;
  channelId: string;
  batchId: string;
  icerik: string;
};

export type TakipSonuc = { ok: true } | { ok: false; hata: string };

export async function takipTaslagiYaz(admin: any, t: TakipTaslak): Promise<TakipSonuc> {
  const { data: msg, error: mErr } = await admin.from("messages").insert({
    owner_id: t.ownerId, system_id: t.systemId, lead_id: t.leadId,
    channel_id: t.channelId, batch_id: t.batchId,
    direction: "out", content: t.icerik.slice(0, 4000), status: TAKIP_TASLAK_DURUMU,
  }).select("id").single();
  if (mErr || !msg) return { ok: false, hata: `messages: ${mErr?.message ?? "satır dönmedi"}` };
  const { error: bErr } = await admin.from("batch_leads").insert({ batch_id: t.batchId, lead_id: t.leadId });
  if (bErr) {
    // Bağsız taslak onay kuyruğunda yanlış görünmesin: gönderim döngüsü
    // 'failed' mesajı atlar.
    await admin.from("messages")
      .update({ status: "failed", error: `batch_leads bağı yazılamadı: ${bErr.message}` })
      .eq("id", msg.id);
    return { ok: false, hata: `batch_leads: ${bErr.message}` };
  }
  return { ok: true };
}
