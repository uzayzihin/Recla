-- Recla — leads.notes (kullanıcının kişisel kayıtları)
--
-- Robotun otomatik topladığı veriden (raw JSONB, score_reasoning) ayrı,
-- kullanıcının manuel girdiği serbest metin not. Müşteri salı arandı,
-- fiyat itirazı vs gibi soft bilgiler. Reader Claud sistem prompt'unda
-- buna erişebilir, gelecekteki draft mesajlarda referans alır.

alter table leads
  add column if not exists notes text;
