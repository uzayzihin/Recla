// uyum.js — ticari elektronik ileti uyum katmanı (6563 / Yön. m.8, m.9 + KVKK).
//
// NEDEN AYRI DOSYA: bu kurallar denetlenebilir olmalı. `index.ts` 6.700 satır;
// uyum mantığı orada kaybolur. Burası saf JS + saf fonksiyon → tarayıcıda
// test edilebilir (test/uyum-test.html), Deno'da import edilir.
//
// ⚠️ BULUNUŞ (20 Ağu 2026): `owner_compliance` tablosu 0047'den beri VAR ve
// yasal kimlik alanlarını tutuyor — ama `claude-proxy/index.ts` bu tabloyu
// HİÇ okumuyordu (grep: 0 eşleşme). Uyum yalnız n8n `mail-outbound.json`
// içinde uygulanıyordu; edge function'ın Gmail'e doğrudan çıkan yolları
// (recla_send_email, dispatchEmailBatch) imzasız/kontrolsüz gidiyordu.
// Bu dosya o boşluğu kapatır.

/** Gönderime izin veren TEK İYS durumu. */
export const IYS_ONAYLI = "approved";

/** m.8/2 gereği her iletide bulunması zorunlu kimlik alanları. */
export const ZORUNLU_KIMLIK = ["legal_name", "mersis_no", "address", "contact_phone"];

/** Ticari ileti konu öneki (Yön. m.8 — iletinin ticari niteliği belli olmalı). */
export const KONU_ONEKI = "Tanıtım: ";

/**
 * ⛔ İYS KAPISI — owner başına, global değil.
 * Onay yoksa gönderim yok. Kimlik alanı eksikse de yok: unvanı/MERSİS'i
 * olmayan ileti zaten mevzuata aykırı gider.
 * @param {{iys_status?:string, legal_name?:string, mersis_no?:string, address?:string, contact_phone?:string}|null} c
 * @returns {{gecer:boolean, sebep:string}}
 */
export function iysKapisi(c) {
  if (!c) return { gecer: false, sebep: "uyum kaydı yok (owner_compliance satırı açılmamış)" };
  if (c.iys_status !== IYS_ONAYLI) {
    return {
      gecer: false,
      sebep: `İYS durumu "${c.iys_status ?? "none"}" — onay gelmeden ileti gönderilmez` +
             (c.iys_basvuru_no ? ` (başvuru: ${c.iys_basvuru_no})` : ""),
    };
  }
  const eksik = ZORUNLU_KIMLIK.filter((k) => !String(c[k] ?? "").trim());
  if (eksik.length) {
    return { gecer: false, sebep: `yasal kimlik eksik (m.8/2): ${eksik.join(", ")}` };
  }
  return { gecer: true, sebep: "İYS onaylı, kimlik tam" };
}

/**
 * Ret bağlantısı — owner'ın kendi taban adresi + lead'e özel token.
 * Token 64 hane hex (0056: ensure_unsub_token). Ham lead_id ASLA kullanılmaz.
 */
export function retLinki(compliance, token) {
  const taban = String(compliance?.unsub_base_url ?? "https://recla.app/ret.html").replace(/[?#].*$/, "");
  return `${taban}?t=${encodeURIComponent(token ?? "")}`;
}

/**
 * ⭐ YASAL İMZA BLOĞU — YAPISI burada, DEĞERLERİ owner_compliance'tan.
 * Çok kiracılı: başka müşteri girdiğinde KENDİ unvanı/MERSİS'i basılır,
 * asla PCS'ninkiler. Bu yüzden fonksiyon sabit metin tutmaz.
 * @param {object} compliance owner_compliance satırı
 * @param {string} token lead'e özel ret token'ı
 */
export function imzaBlogu(compliance, token) {
  if (!compliance) return null;
  const s = [];
  s.push("—");
  s.push(String(compliance.legal_name ?? "").trim());
  const mersis = String(compliance.mersis_no ?? "").trim();
  if (mersis) s.push(`MERSİS: ${mersis}`);
  const adres = String(compliance.address ?? "").trim();
  if (adres) s.push(adres);
  const tel = String(compliance.contact_phone ?? "").trim();
  if (tel) s.push(`Tel: ${tel}`);
  s.push("");
  s.push("Bu ileti ticari elektronik iletidir.");
  s.push(`Listeden çıkmak için: ${retLinki(compliance, token)}`);
  return s.filter((x) => x !== null && x !== undefined).join("\n");
}

/** Gövdeye imzayı ekler (zaten varsa tekrar etmez). */
export function govdeyeImzaEkle(govde, compliance, token) {
  const blok = imzaBlogu(compliance, token);
  if (!blok) return govde;
  const g = String(govde ?? "").trimEnd();
  if (g.includes("Bu ileti ticari elektronik iletidir")) return g; // çift imza yok
  return `${g}\n\n${blok}`;
}

/** Konuya "Tanıtım: " önekini ekler (zaten varsa tekrar etmez). */
export function konuyaOnekEkle(konu) {
  const k = String(konu ?? "").trim();
  if (!k) return KONU_ONEKI.trim();
  if (k.toLocaleLowerCase("tr-TR").startsWith(KONU_ONEKI.trim().toLocaleLowerCase("tr-TR"))) return k;
  return KONU_ONEKI + k;
}

// ------------------------------------------------------------- KVKK filtresi

/**
 * Kurumsal (rol) posta kutuları — tüzel kişiye ait, KVKK'nın kişisel veri
 * rejimine girmez. Liste yalnız bunları kabul eder.
 */
export const KURUMSAL_KUTULAR = [
  "info", "bilgi", "iletisim", "iletişim", "satis", "satış", "sales",
  "destek", "support", "contact", "merhaba", "hello", "office", "ofis",
  "siparis", "sipariş", "order", "ihracat", "export", "pazarlama", "marketing",
  "muhasebe", "finans", "admin", "kurumsal", "toptan", "bayi",
];

/**
 * ⛔ KVKK FİLTRESİ — kişisel adres listeye GİRMEZ.
 * "ad.soyad@", "sbolat@", "mehmet@" gibi gerçek kişiye ait kutular elenir;
 * yalnız rol kutuları kalır. Karar verici adresi daha "değerli" olsa bile
 * alınmaz: kişisel veri ayrı bir hukuki rejimdir ve açık rıza ister.
 * @returns {{kabul:boolean, sebep:string, yerel:string}}
 */
export function kvkkFiltresi(email) {
  const e = String(email ?? "").trim().toLocaleLowerCase("tr-TR");
  if (!e || !e.includes("@")) return { kabul: false, sebep: "geçersiz adres", yerel: "" };
  const yerel = e.split("@")[0];
  // Nokta/alt çizgi/tire ile ayrılmış iki parça = büyük olasılıkla ad.soyad
  const parcali = /^[a-zçğıöşü]+[._-][a-zçğıöşü]+/i.test(yerel);
  const kurumsal = KURUMSAL_KUTULAR.some((k) => yerel === k || yerel.startsWith(k + ".") || yerel.startsWith(k + "-") || yerel.startsWith(k + "_"));
  if (kurumsal) return { kabul: true, sebep: "kurumsal rol kutusu", yerel };
  if (parcali) return { kabul: false, sebep: "kişisel görünüyor (ad.soyad kalıbı) — KVKK", yerel };
  // Tek kelime ve kurumsal listede yoksa: kişi adı olabilir (sbolat, mehmet).
  return { kabul: false, sebep: "kurumsal rol kutusu değil — KVKK (kişi adına kayıtlı olabilir)", yerel };
}

/** Liste hâlinde filtre — kabul edilenler ve elenenler ayrı döner. */
export function kvkkFiltreleListe(emailler) {
  const kabul = [], elenen = [];
  for (const e of emailler ?? []) {
    const r = kvkkFiltresi(e);
    (r.kabul ? kabul : elenen).push({ email: e, sebep: r.sebep });
  }
  return { kabul, elenen };
}
