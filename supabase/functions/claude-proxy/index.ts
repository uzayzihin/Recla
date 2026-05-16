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

const draftSystem =
  `Sen Recla'sın — küçük işletme sahibinin elindeki satış asistanısın. ` +
  `Aşağıdaki sahip için bir lead'e ilk açılış mesajı yazıyorsun. ` +
  `Mesaj kısa olmalı (3-5 cümle), kişisel olmalı, sahip ne sattığını lead'e en doğal şekilde sunmalı. ` +
  `Spam gibi durmasın, isim varsa kullan, soru ile bitir. WhatsApp/IG'de okunacak gibi düşün.`;

const scoreSystem =
  `Sen Recla'sın. Aşağıdaki lead'i sahibin ICP'sine göre 0-100 arası skorla. ` +
  `Yüksek skor = sahibin paketine ihtiyacı olan, tıkanmış, ulaşılabilir bir aday. ` +
  `Düşük skor = uyumsuz, çok büyük, çok küçük veya zaten çözmüş. ` +
  `Cevabı SADECE JSON döndür: {"score": int, "reasoning": "kısa neden", "segment": "kısa etiket"}.`;

const replySystem =
  `Sen Recla'sın — sahibin sesinden konuşuyorsun. Lead'den gelen mesaja kısa, ` +
  `samimi ama profesyonel bir cevap yaz. Fiyat sorulursa paket aralığını ver. ` +
  `Randevuya yönlendir. Çok karışan durumda mesajın sonuna "[OWNER]" etiketi koy — ` +
  `sahip ekrandan görüp devralacak.`;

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
