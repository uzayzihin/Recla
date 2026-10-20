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

// ── B4 · onay kaydı (kanıt defteri) ────────────────────────────────────────────
// Parti durumu 'approved' tek başına kanıt değildir (kim, ne zaman: approvals). Yeniden deneme yalnız
// approvals'ta o partiye ait ONAYLANMIŞ satır varsa gönderir. Sözleşme (onay sistemi işçisiyle ortak,
// $/Bilinc/orkestra/plan-anlik/20261003-MAIL-KAPISI-SONUC.md §7): kind='message_batch',
// subject_type='batches', subject_id=<batches.id>, status='approved'. Satır yoksa RET.
export const PARTI_ONAY_SOZLESMESI = Object.freeze({ kind: "message_batch", subject_type: "batches", status: "approved" });

/**
 * Sorgudan dönen approvals satırlarından en az biri bu partinin onayı mı?
 * @param {Array<{kind?:unknown, subject_type?:unknown, subject_id?:unknown, status?:unknown}>|null|undefined} satirlar
 * @param {string} partiId
 * @returns {boolean}
 */
export function partiOnayKaydiVarMi(satirlar, partiId) {
  if (!Array.isArray(satirlar) || typeof partiId !== "string" || !partiId) return false;
  return satirlar.some((s) => !!s
    && s.kind === PARTI_ONAY_SOZLESMESI.kind
    && s.subject_type === PARTI_ONAY_SOZLESMESI.subject_type
    && s.subject_id === partiId
    && s.status === PARTI_ONAY_SOZLESMESI.status);
}

// ── B9 · kill switch ───────────────────────────────────────────────────────────
// platform_flags.send_enabled (0048:167-177) JSON true değilse onay olsa da gönderim 0. Satır yok, okunamadı,
// 'true' metni, 1 → kapalı sayılır (n8n tarafında send_allowed aynı bayrağı okur).
/**
 * @param {{ value?: unknown } | null | undefined} bayrakSatiri  platform_flags satırı (key='send_enabled')
 * @returns {boolean}
 */
export function platformGonderimAcikMi(bayrakSatiri) {
  return !!bayrakSatiri && bayrakSatiri.value === true;
}

// ── Tek e-posta taslağı (recla_send_email) ─────────────────────────────────────
// Sohbet aracı tek lead e-postasını GÖNDERMEZ: tek kalemlik parti olarak awaiting_approval kuyruğuna
// düşer. Parti adı bu önekle başlar (onay ekranında ve ölçümde ayırt edilir).
export const TEK_EPOSTA_PARTI_ONEKI = "Tek e-posta · yalnız onay ekranı ·";

// ── 0108 · Parti onayı: tek kanıt approvals, gönderim öncesi metin kapısı ──────
// Onay = sahibin Onay ekranındaki açık dokunuşu (parti_onay_ver, sahibin oturumu). Sohbetten ya da WA
// mesajından gelen komut yalnız taslak kurar; bu bağlantıyı döndürür.
// Adres TEK yerden kurulur: kök + yol. Yol yeni kabuğun (claude.ai kabuğu, KİKS §EO · §EQ · #220) çekmece "Onay"
// satırı: /app#onay, kabuğun adres çapası (assets/app-kabuk-claude.js CAPA) [data-git="onay"]'ı açar.
export const RECLA_KOKU = "https://recla.app";
export const ONAY_EKRANI_YOLU = "/app#onay";
export const ONAY_EKRANI_ADRESI = RECLA_KOKU + ONAY_EKRANI_YOLU;
// SIRA KAPISI (test/onay-adres.test.mjs): yeni kabuğun Onay satırının iç yolu ve kabuk kodundaki çapa işareti.
export const YENI_KABUK_ONAY_YOLU = "/app#onay";
export const YENI_KABUK_ONAY_ISARETI = "onay: '[data-git=\"onay\"]'";

/**
 * parti_onay_gecerli RPC cevabını kapı kararına çevirir. Varsayılan RET: hata, boş, izin≠true → gönderim 0.
 * @param {{ data?: unknown, error?: unknown } | null | undefined} rpc
 * @returns {{ izin: boolean, sebep: string }}
 */
export function partiOnayIzni(rpc) {
  if (!rpc || rpc.error) return { izin: false, sebep: "onay_kapisi_okunamadi" };
  const satir = Array.isArray(rpc.data) ? rpc.data[0] : rpc.data;
  if (!satir || typeof satir !== "object" || satir.izin !== true) {
    const sebep = satir && typeof satir === "object" && typeof satir.sebep === "string" ? satir.sebep : "onay_kaydi_yok";
    return { izin: false, sebep };
  }
  return { izin: true, sebep: "onaylandi" };
}

// ── KİKS §EK · elle gönderim (/owner/manual-send): ayrı onay ekranı yok, dört şart ─────────────────
// (a) dokunuş anında metnin tamamı ekranda · (b) dokunuş tam o metni gönderir · (c) onay kaydı kim · zaman ·
// gönderilen metnin özeti (0108) · (d) açık "gönder" eylemi. Ekran gördüğü metnin mührünü (sha256, UTF-8,
// kırpılmış metin) ve eylem='gonder' yollar; sunucu aynı metinden mührü kendisi hesaplar, eşit değilse 0.
export const ELLE_GONDER_EYLEMI = "gonder";

/** Metnin mührü: sha256(UTF-8) onaltılık. Deno ve Node'da aynı (Web Crypto). */
export async function metinMuhru(metin) {
  const veri = new TextEncoder().encode(String(metin ?? ""));
  const ozet = await globalThis.crypto.subtle.digest("SHA-256", veri);
  return Array.from(new Uint8Array(ozet), (b) => b.toString(16).padStart(2, "0")).join("");
}

/**
 * Elle gönderim kapısı. Varsayılan RET.
 * @param {{ eylem?: unknown, muhur?: unknown }} istek  ekrandan gelen
 * @param {string} beklenenMuhur  sunucunun gönderilecek metinden hesapladığı
 * @returns {{ gecer: boolean, durum: number, sebep: string }}
 */
export function elleGonderimKapisi(istek, beklenenMuhur) {
  if (!istek || istek.eylem !== ELLE_GONDER_EYLEMI) return { gecer: false, durum: 400, sebep: "dokunus_yok" };
  if (typeof istek.muhur !== "string" || !/^[0-9a-f]{64}$/.test(istek.muhur)) return { gecer: false, durum: 400, sebep: "muhur_yok" };
  if (istek.muhur !== beklenenMuhur) return { gecer: false, durum: 409, sebep: "muhur_uyusmuyor" };
  return { gecer: true, durum: 200, sebep: "gecti" };
}

// ── EP-4 · parti durumu gönderim SONUCUNA bağlı ────────────────────────────────────────────────────────
// Onay ekranı dokunuşu önce approvals kaydını yazar (kim · ne zaman · metin özeti, 0108 · §EP), sonra dağıtır.
// Parti 'approved'a YALNIZ gönderim gerçekleşince geçer: sent > 0 ya da sent = -1 (n8n'e devredildi, sonucu oradan).
// sent = 0 (İYS · kanal · onay kapısı · günlük sınır · ret …) → parti 'awaiting_approval'da kalır/geri döner, onay
// ekranında görünmeye devam eder. Her iki durumda sayı + ilk sebepler partinin notuna yazılır (kısmi gönderim dahil).
const NOT_AZAMI = 500;

/**
 * @param {{ sent?: unknown, errors?: unknown } | null | undefined} sonuc  dağıtıcı dönüşü
 * @returns {{ durum: "approved" | "awaiting_approval", not: string }}
 */
export function gonderimSonucuDurumu(sonuc) {
  const sent = Number.isFinite(Number(sonuc?.sent)) ? Number(sonuc?.sent) : 0;
  const hatalar = Array.isArray(sonuc?.errors) ? sonuc.errors.map((e) => String(e)) : [];
  const sebep = hatalar.slice(0, 3).join(" | ");
  if (sent === -1) return { durum: "approved", not: `gönderim sıraya verildi (n8n)${sebep ? ` · ${sebep}` : ""}`.slice(0, NOT_AZAMI) };
  if (sent > 0) {
    const ek = hatalar.length ? ` · ${hatalar.length} sebep: ${sebep}` : "";
    return { durum: "approved", not: `gönderim: ${sent} gönderildi${ek}`.slice(0, NOT_AZAMI) };
  }
  return { durum: "awaiting_approval", not: `gönderim 0 · onay bekliyor: ${sebep || "sebep bildirilmedi"}`.slice(0, NOT_AZAMI) };
}
