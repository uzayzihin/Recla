-- Recla — leads.won_from_message_id
--
-- Lead won olduğunda hangi outbound mesaj kararı verdirdi. Default
-- olarak son outbound message ID'si yazılır; kullanıcı değiştirebilir.
-- İleride Reports'ta "en başarılı mesaj template" analizi için kullanılır:
--   en çok satış getiren mesaj içeriği = template'i Reader Claud'a ver
--   → o template'i yeni lead'lere de uygula.

alter table leads
  add column if not exists won_from_message_id uuid references messages(id) on delete set null;

create index if not exists leads_won_from_idx
  on leads (won_from_message_id)
  where won_from_message_id is not null;
