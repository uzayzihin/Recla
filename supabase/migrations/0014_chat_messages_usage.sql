-- Recla — chat_messages.usage
--
-- Her Claude response sonrası Anthropic API'nin döndüğü token usage
-- bilgisini sakla. Format: { input_tokens, output_tokens,
-- cache_creation_input_tokens, cache_read_input_tokens, cost_usd }.
-- Backend bunu finalMessage.usage'tan turn sonu insert sırasında yazar.
--
-- Why:
-- 1. Admin stats: toplam $/ay maliyet görünür.
-- 2. Per-owner cost: Recla aboneliği X TL, gerçek API maliyeti Y TL —
--    Stripe billing'in dürüst görüntülenebilir.
-- 3. Cost anomaly detection: bir owner aşırı token tüketiyorsa fark
--    edilir (loop, prompt injection, vs).

alter table chat_messages
  add column if not exists usage jsonb;

create index if not exists chat_messages_usage_cost_idx
  on chat_messages ((usage->>'cost_usd'))
  where usage is not null;
