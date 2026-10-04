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

// Henüz gönderilmemiş giden ileti durumları. Kişide bunlardan biri varsa yeni
// takip taslağı yazılmaz: onay beklemeden tekrarlanan tetik (followup-scan
// cron'u, followup-now düğmesi) aynı kişiye yığılmış takip üretmesin.
export const BEKLEYEN_GIDEN_DURUMLARI = ["drafted", "queued", "awaiting_approval"];

export type TakipKapisi =
  | { ok: true }
  | { ok: false; neden: "bekleyen" | "sinir" | "hata"; ayrinti?: string };

// Takip yazılabilir mi? (1) kişide bekleyen giden ileti yok, (2) giden ileti
// sayısı kişi başı sınırın altında (+1 = ilk açılış mesajı). Sorgu hatasında
// yazılmaz (kapalı başarısız).
export async function takipYazilabilirMi(admin: any, leadId: string, maxPerLead: number): Promise<TakipKapisi> {
  const { count: bekleyen, error: bErr } = await admin.from("messages")
    .select("id", { count: "exact", head: true })
    .eq("lead_id", leadId).eq("direction", "out").in("status", BEKLEYEN_GIDEN_DURUMLARI);
  if (bErr) return { ok: false, neden: "hata", ayrinti: bErr.message };
  if ((bekleyen || 0) > 0) return { ok: false, neden: "bekleyen" };
  const { count: giden, error: gErr } = await admin.from("messages")
    .select("id", { count: "exact", head: true })
    .eq("lead_id", leadId).eq("direction", "out");
  if (gErr) return { ok: false, neden: "hata", ayrinti: gErr.message };
  if ((giden || 0) >= maxPerLead + 1) return { ok: false, neden: "sinir" };
  return { ok: true };
}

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
