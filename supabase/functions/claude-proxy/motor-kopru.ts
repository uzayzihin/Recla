/**
 * ═══════════════════════════════════════════════════════════════════════════
 * MOTOR KÖPRÜSÜ — skill_chunks → sistem promptu
 * ---------------------------------------------------------------------------
 * `0045` tabloyu açtı, `skill-yukle.mjs` doldurdu, `0057` sorgu fonksiyonlarını
 * yazdı. Son halka bu: Edge Function'ın karar anında motora SORMASI.
 *
 * BUGÜNKÜ DURUM (bu dosyadan önce):
 *   chatSystem koda gömülü. Kural değişince yeniden deploy gerekiyor ve
 *   ürünün davranışı ile motorun yazdığı kural birbirinden ayrı düşüyor.
 *
 * BUNDAN SONRA:
 *   Motor değişir → skill-yukle.mjs → ürün davranışı değişir. Deploy yok.
 *
 * ⚠️ NEDEN SADECE KAPILAR YÜKLENİYOR:
 *   Motorun tamamı ~200.000 token. Her isteğe koymak hem pahalı hem gereksiz.
 *   Yüklenen: `kind='gate'` parçalar — yani "bu geçilmeden şu yapılmaz"
 *   diyen kurallar. Prosedür ve örnekler ihtiyaç anında `skill_ara` ile gelir.
 *   Kapı kaçırmak kural kaçırmaktan beterdir; bütçe önce oraya harcanır.
 * ═══════════════════════════════════════════════════════════════════════════
 */

export type MotorKapi = {
  engine: string;
  section: string;
  heading: string;
  body: string;
};

/** Bir isteğe konulacak azami motor bütçesi (yaklaşık token). */
const KAPI_BUTCE = 12_000;

/** TR metinde kabaca 3.6 karakter ≈ 1 token. */
const tokenTahmin = (s: string) => Math.ceil(s.length / 3.6);

/**
 * Aktif motorun kapılarını getirir.
 * @param admin  service_role istemcisi (RPC yalnız service_role'a açık)
 * @param engine null → tüm motorlar; 'offer'|'outreach'|'legal'|… → tek motor
 */
export async function motorKapilari(
  admin: { rpc: (fn: string, args: Record<string, unknown>) => Promise<{ data: unknown; error: unknown }> },
  engine: string | null = null,
): Promise<MotorKapi[]> {
  try {
    const { data, error } = await admin.rpc("skill_kapilar", { p_engine: engine });
    if (error || !Array.isArray(data)) return [];
    return data as MotorKapi[];
  } catch {
    return [];   // motor okunamıyorsa ürün DURMAZ — gömülü kurallar devrede kalır
  }
}

/**
 * Kapıları sistem promptu bloğuna çevirir. Bütçe aşılırsa KESER ve
 * kaç kapının düştüğünü AÇIKÇA yazar — sessiz kırpma yapmaz.
 *
 * Sessiz kırpma neden yasak: model "bütün kapılar bunlar" sanır ve
 * eksik kapıyı yokmuş gibi işler. Eksikliği bilmek, eksikliğin kendisinden
 * daha az tehlikelidir.
 */
export function kapiBloguKur(kapilar: MotorKapi[]): string | null {
  if (!kapilar.length) return null;

  const bas =
    "# MOTOR KAPILARI — geçilmeden ilerlenmez\n" +
    "Bu kurallar veritabanındaki aktif motor sürümünden okundu.\n" +
    "Bir kapı ile kullanıcının isteği çelişirse KAPI KAZANIR ve\n" +
    "çelişkiyi kullanıcıya yazılı olarak bildir.\n";

  const parcalar: string[] = [];
  let butce = tokenTahmin(bas);
  let dusen = 0;

  for (const k of kapilar) {
    const p = `\n## [${k.engine}] ${k.section} — ${k.heading}\n${k.body.trim()}\n`;
    const t = tokenTahmin(p);
    if (butce + t > KAPI_BUTCE) { dusen++; continue; }
    parcalar.push(p);
    butce += t;
  }

  const dip = dusen
    ? `\n---\n⚠️ BÜTÇE SINIRI: ${dusen} kapı bu isteğe SIĞMADI. ` +
      `Bir konuda emin değilsen "motorda bu konuda bir kapı olabilir" de ve ` +
      `\`skill_ara\` ile sorgulanmasını iste. Kapı yokmuş gibi davranma.\n`
    : `\n---\nToplam ${parcalar.length} kapı — hepsi yüklendi, eksik yok.\n`;

  return bas + parcalar.join("") + dip;
}

/**
 * Tek çağrı: kapıları çek, bloğu kur.
 * Motor okunamazsa `null` döner ve çağıran gömülü kurallarla devam eder.
 */
export async function motorBlogu(
  admin: Parameters<typeof motorKapilari>[0],
  engine: string | null = null,
): Promise<string | null> {
  return kapiBloguKur(await motorKapilari(admin, engine));
}

/**
 * Serbest sorgu — model bir kural arıyorsa bunu tool olarak açabilirsin.
 * Örn: "outreach'te takip mesajı ne kadar uzun olmalı?"
 */
export async function motorAra(
  admin: Parameters<typeof motorKapilari>[0],
  engine: string | null,
  sorgu: string,
  limit = 4,
): Promise<string | null> {
  try {
    const { data, error } = await admin.rpc("skill_ara", {
      p_engine: engine, p_sorgu: sorgu, p_limit: limit,
    });
    if (error || !Array.isArray(data) || !data.length) return null;
    return (data as Array<{ section: string; heading: string; body: string; kind: string }>)
      .map((r) => `## ${r.section} — ${r.heading}  [${r.kind}]\n${r.body.trim()}`)
      .join("\n\n");
  } catch {
    return null;
  }
}
