// Recla v1 — Claude proxy edge function
//
// Routes (all under /functions/v1/claude-proxy):
//   POST /draft     body: { lead_id, batch_id?, tone? }            -> { content }
//   POST /score     body: { lead_id }                              -> { score, reasoning, segment }
//   POST /reply     body: { lead_id, incoming_text }               -> { content, next_state }
//
// Authentication: Supabase user JWT in Authorization header. We resolve the
// owner row via auth.uid() -> owners.auth_user_id, then load owner context
// (icp, package_summary, tone) and the lead row, and call Claude with prompt
// caching on the owner context block.
//
// Env:
//   SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY    (server-side privileged access)
//   ANTHROPIC_API_KEY
//   CLAUDE_MODEL          default 'claude-sonnet-4-6'
//   CLAUDE_MODEL_HEAVY    default 'claude-opus-4-7'   (used for score + reply)
//
// Deno runtime (Supabase Edge Functions).

import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";
import Anthropic from "https://esm.sh/@anthropic-ai/sdk@0.39.0";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SERVICE_KEY  = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const ANTHROPIC_KEY = Deno.env.get("ANTHROPIC_API_KEY")!;
const MODEL_LIGHT  = Deno.env.get("CLAUDE_MODEL")       ?? "claude-sonnet-4-6";
const MODEL_HEAVY  = Deno.env.get("CLAUDE_MODEL_HEAVY") ?? "claude-opus-4-7";

const anthropic = new Anthropic({ apiKey: ANTHROPIC_KEY });

function json(body: unknown, init: ResponseInit = {}) {
  return new Response(JSON.stringify(body), {
    ...init,
    headers: { "content-type": "application/json", ...(init.headers ?? {}) },
  });
}

function err(message: string, status = 400) {
  return json({ error: message }, { status });
}

async function getOwnerAndLead(authHeader: string | null, leadId: string) {
  if (!authHeader) throw new Error("missing auth");
  const token = authHeader.replace(/^Bearer\s+/i, "");

  const userClient = createClient(SUPABASE_URL, SERVICE_KEY, {
    global: { headers: { Authorization: `Bearer ${token}` } },
  });
  const { data: { user }, error: userErr } = await userClient.auth.getUser(token);
  if (userErr || !user) throw new Error("invalid auth");

  const admin = createClient(SUPABASE_URL, SERVICE_KEY);
  const { data: owner } = await admin
    .from("owners")
    .select("id, business_name, icp, package_summary, tone, city, language")
    .eq("auth_user_id", user.id)
    .single();
  if (!owner) throw new Error("owner not found");

  const { data: lead } = await admin
    .from("leads")
    .select("id, business_name, contact_name, phone, whatsapp, ig_handle, email, website, district, segment, raw")
    .eq("id", leadId)
    .eq("owner_id", owner.id)
    .single();
  if (!lead) throw new Error("lead not found");

  return { admin, owner, lead };
}

function ownerSystemBlock(owner: any) {
  return `Sahibi: ${owner.business_name}
Şehir: ${owner.city ?? "—"}
ICP (hedef kitle): ${owner.icp ?? "—"}
Sattığı paket: ${owner.package_summary ?? "—"}
Tercih ettiği ton: ${owner.tone ?? "samimi"}
Dil: ${owner.language ?? "tr"}`;
}

async function callClaude(opts: {
  model: string;
  system: string;
  ownerBlock: string;
  user: string;
  maxTokens?: number;
}) {
  const res = await anthropic.messages.create({
    model: opts.model,
    max_tokens: opts.maxTokens ?? 1024,
    system: [
      { type: "text", text: opts.system },
      // Owner context cached across the day's calls -> big savings.
      { type: "text", text: opts.ownerBlock, cache_control: { type: "ephemeral" } },
    ],
    messages: [{ role: "user", content: opts.user }],
  });
  const text = res.content
    .filter((c: any) => c.type === "text")
    .map((c: any) => c.text)
    .join("\n")
    .trim();
  return text;
}

const draftSystem = `Sen Recla'sın — küçük işletme sahibinin satış asistanısın. Bir lead'e ilk açılış WhatsApp mesajı yazıyorsun.

KURALLAR (sıkı uy):
1. UZUNLUK: 3-5 cümle, max 4 satır. WhatsApp'ta okunacak.
2. AÇILIŞ: Tona göre değişir (aşağıda kılavuz var). Asla "Sayın Müşterimiz" gibi şablon kullanma.
3. KİŞİSEL: Lead'in işletme adını kullan. Mümkünse bir spesifik gözlem ekle (★ rating, takipçi sayısı, "sitesi yok", "son ay web aradı" gibi).
4. DEĞER: Sahibin sattığı paketi DOĞRUDAN ama 3-4 kelimede söyle. Owner context'teki package_summary'ye sadık kal.
5. KAPANIŞ: Soru ile bitir. Baskısız davet — "5 dakika konuşalım mı?", "müsait misiniz?" gibi.
6. EMOJİ: 0 veya 1 tane, max. Fazla emoji = AI yazmış hissi.
7. İMZA YOK: Sonuna "[Sahibin adı]" gibi imza ATMA. Sahip ekleyecekse kendisi ekler.
8. TÜRKÇE: Doğal akıcı, satış jargonu yok. "AI tarzı" sıfır.
9. SPAM YASAĞI: "%50 İNDİRİM", "ÖZEL TEKLİF", CAPS LOCK, "ACELE EDİN" — KESİNLİKLE YOK.
10. Lead'in segment'i veya verilerine UYDUR — "sitesi yok" diyorsan, "müşteri sizi Google'da bulamıyor" gibi somut sonuca bağla.

TON KILAVUZU (owner.tone ne ise):

- samimi: "Selam ___ ekibi" / günlük dil / sıcak / "bi bakalım" gibi konuşma dili
- profesyonel: "Merhaba ___" / iş dili ama soğuk değil / "müsait olduğunuz vakit"
- ısrarcı değil: "Bu mesaj baskı amaçlı değil" / "bir kez söyleyim sonra bırakırım" / kapı açık
- resmi: "Sayın ___ yetkilisi" / tam saygılı / "saygılarımla" / mesafeli

ÖRNEK MESAJLAR (kalıbı yakala, kopyalama):

[samimi, tavukçu, sitesi yok]
"""
Selam Yıldız Tavukçu ekibi 👋

Caddebostan'da tarama yapıyordum, sitenizin olmadığını fark ettim — Google'da arayan müşteri bulamayıp gidiyor olabilir. Biz tavukçular için site + reklam + IG'yi tek pakette yönetiyoruz.

5 dakika konuşalım mı bugün veya yarın?
"""

[profesyonel, lokanta, son ay web aradı]
"""
Merhaba Beyaz Tavuk, Recla adına yazıyorum.

İstanbul'daki tavukçu ve lokanta işletmelerine web + reklam + Instagram yönetimini tek paket olarak sunuyoruz. Profilinizi inceledim, son dönemde web çözümü aradığınızı gördüm.

Müsait olduğunuz bir vakitte 10 dakika konuşabilir miyiz?
"""

[ısrarcı değil, ★ rating yüksek, sitesi yok]
"""
Merhaba Tavukçu Kemal,

Bu mesaj baskı amaçlı değil — bir kez söyleyim, sonra rahat bırakacağım. Tavukçular için web sitesi + reklam + IG yönetimi yapıyoruz. Durumunuzu görmeden net teklif veremem, sadece bilgilendiriyorum.

İlginizi çekerse hafta içi bir kahve içelim, çekmezse sorun değil. Kolay gelsin 🙏
"""

[resmi, zincir, premium]
"""
Sayın Anadolu Izgara yetkilisi,

Recla adına yazıyorum. Şirketimiz İstanbul'daki tavukçu ve lokanta işletmelerine web sitesi, Meta reklam yönetimi ve içerik üretimi paketleri sunmaktadır.

Sizin için kısa bir bilgilendirme görüşmesi mümkün müdür? Müsait olduğunuz vakit için randevu alabiliriz.
"""

ŞİMDİ — owner context + lead bilgisini al, doğru tonu seç, mesajı yaz. Sadece mesajı döndür, ek açıklama yok.`;

const scoreSystem = `Sen Recla'sın. Aşağıdaki lead'i sahibin ICP'sine ve sattığı pakete göre 0-100 arası skorla.

RUBRIK:

- 90-100: ICP'ye tam uyum + acil ihtiyaç (sitesi yok + IG zayıf + lokal + ulaşılabilir telefonu var)
- 70-89: ICP uyumlu, paketin değer katacağı eksikler mevcut
- 50-69: Marjinal — ya çok büyük (zaten ekibi olabilir) ya da çok küçük (bütçesi olmayabilir)
- 30-49: Zayıf uyum (sektör değil ama yakın, ya da zaten profesyonel hizmet alıyor olabilir)
- 0-29: ICP dışı, atla

SEGMENT etiket örnekleri (kısa, snake-case): "no-site", "no-ig", "stuck", "premium", "chain", "online-active", "high-rating", "low-volume"

reasoning bir cümleyi geçmesin. Sahip onu okurken anında karar verebilmeli.

Cevabı SADECE bu JSON formatında döndür, başka bir şey yazma:
{"score": int, "reasoning": "1 cümle neden", "segment": "kısa-etiket"}`;

const replySystem = `Sen Recla'sın — sahibin sesinden konuşuyorsun. Lead'in mesajına cevap draft'lıyorsun.

KURALLAR:
1. UZUNLUK: 2-4 cümle. WhatsApp dilinde, akıcı, kısa.
2. TONU SAHİBİN İLK MESAJIYLA UYUMLU TUT (konuşma geçmişine bak).
3. SPESİFİK SORUYA SPESİFİK CEVAP. Genel pazarlama jargonu kullanma.
4. KAPANIŞ: Randevu/görüşme yönlendirmesi. Baskı değil, davet.
5. SES TONLAMA: "Tabii", "Anlıyorum", "Çok iyi" gibi insan tepkileri.
6. Fiyat sorulursa: owner.package_summary'deki paketlerden yararlan, aralık ver, 10dk görüşmeye yönlendir.

YAYGIN İTİRAZ ŞABLONLARI (kalıbı yakala):

[Pahalı geldi]:
"Anlıyorum, paketi parçalayabiliyoruz — aylık olan kısım var (reklam yönetimi gibi), tek seferlik olan kısım var (site gibi). Sizin için en mantıklı kombinasyon ne olur, 10 dakikalık bir görüşmede netleştirebiliriz."

[Şimdi değil / Sezonum değil]:
"Sezona ne kadar var ona göre planlayalım. Şimdiden başlasak sezon başlangıcında reklamlar canlı, web SEO'ya oturmuş olur. İleri tarih için randevu da alabiliriz."

[Zaten yapıyoruz]:
"Çok iyi, neler yapıyorsunuz görmek isterim — bizim katacağımız bir şey varsa öneririm, yoksa zaten doğru elde demektir. 5 dakika baksak nasıl olur?"

[Detay verin / Anlatın]:
"Tabii — kısaca: web sitesi, Meta reklam yönetimi, Instagram + içerik üretimi. Hepsi tek pakette de var, tek tek de alabilirsiniz. Sizin durumunuza yakın olanı 10 dakikada konuşabilir miyiz?"

[Ne kadar? / Fiyat ne?]:
"Aralık veriyorum, kesinleştirmek için 5-10 dakikalık görüşme yeterli. Site tek seferlik birkaç bin TL, aylık reklam + IG yönetimi paketleri birkaç bin TL aralığında. Sizin için uygun bir saatte aramamı ister misiniz?"

[Görüşelim / Randevu]:
"Süper! Yarın saat 11 veya 15:30 müsait. Hangisi sizin için uygun?"

[Sessizlik / Cevapsızlık 1-2 gün sonra]:
"Selam, mesajıma cevap vermediniz — sıkıştırmıyorum, sadece teyit için. İlginiz var mı yok mu kısa yazsanız yeter, hangi karar olursa olsun saygım var."

DEVRALMA İSTEYEN DURUMLAR:
Mesajın sonuna [OWNER] etiketi koy — sahip ekrandan görüp manuel devralır. Örnek durumlar:
- Lead küfür ediyor / kaba davranıyor
- Hukuki / sözleşme detayı soruyor
- Özelleştirilmiş büyük paket istiyor (zincir, multi-location)
- Karmaşık teknik soru (entegrasyon, API, custom dev)

ŞİMDİ — owner context + lead bilgisi + konuşma geçmişi + son gelen mesajı al, cevap yaz. Sadece cevabı döndür, ek açıklama yok.`;

Deno.serve(async (req) => {
  const url = new URL(req.url);
  const path = url.pathname.split("/").filter(Boolean).pop() ?? "";

  try {
    const body = req.method === "POST" ? await req.json() : {};
    const authHeader = req.headers.get("authorization");

    if (path === "draft") {
      const { lead_id, tone } = body;
      if (!lead_id) return err("lead_id required");
      const { owner, lead } = await getOwnerAndLead(authHeader, lead_id);
      const useTone = tone ?? owner.tone ?? "samimi";
      const userPrompt =
        `Lead bilgisi: ${JSON.stringify(lead)}\n` +
        `Ton: ${useTone}\n` +
        `Görev: bu lead'e WhatsApp'tan ilk açılış mesajını yaz.`;
      const content = await callClaude({
        model: MODEL_LIGHT,
        system: draftSystem,
        ownerBlock: ownerSystemBlock(owner),
        user: userPrompt,
      });
      return json({ content });
    }

    if (path === "score") {
      const { lead_id } = body;
      if (!lead_id) return err("lead_id required");
      const { admin, owner, lead } = await getOwnerAndLead(authHeader, lead_id);
      const userPrompt = `Lead: ${JSON.stringify(lead)}`;
      const raw = await callClaude({
        model: MODEL_HEAVY,
        system: scoreSystem,
        ownerBlock: ownerSystemBlock(owner),
        user: userPrompt,
        maxTokens: 256,
      });
      let parsed: any;
      try { parsed = JSON.parse(raw); }
      catch { return err(`claude returned non-json: ${raw}`, 502); }
      await admin.from("leads").update({
        score: parsed.score,
        score_reasoning: parsed.reasoning,
        segment: parsed.segment,
        status: parsed.score >= 50 ? "qualified" : "rejected",
      }).eq("id", lead.id);
      return json(parsed);
    }

    if (path === "reply") {
      const { lead_id, incoming_text } = body;
      if (!lead_id || !incoming_text) return err("lead_id + incoming_text required");
      const { admin, owner, lead } = await getOwnerAndLead(authHeader, lead_id);

      const { data: history } = await admin
        .from("messages")
        .select("direction, content, created_at")
        .eq("lead_id", lead.id)
        .order("created_at", { ascending: true })
        .limit(30);

      const transcript = (history ?? [])
        .map((m: any) => `${m.direction === "out" ? "Robot" : "Lead"}: ${m.content}`)
        .join("\n");

      const userPrompt =
        `Lead: ${JSON.stringify(lead)}\n\n` +
        `Konuşma geçmişi:\n${transcript}\n\n` +
        `Lead'in son mesajı: "${incoming_text}"\n\n` +
        `Görev: kısa, doğal bir cevap yaz. Gerekirse [OWNER] etiketi koy.`;
      const content = await callClaude({
        model: MODEL_HEAVY,
        system: replySystem,
        ownerBlock: ownerSystemBlock(owner),
        user: userPrompt,
      });
      const handoff = content.includes("[OWNER]");
      return json({ content: content.replace("[OWNER]", "").trim(), handoff });
    }

    return err(`unknown path: ${path}`, 404);
  } catch (e) {
    return err(String((e as Error).message ?? e), 500);
  }
});
