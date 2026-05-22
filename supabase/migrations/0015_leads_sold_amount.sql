-- Recla — leads.sold_amount_tl
--
-- Won status'a geçen lead'in gerçek satış tutarı (TL). Plan'daki
-- avg_sale_price_tl bir tahmindir; gerçek revenue analizi için
-- kullanıcı won'a geçerken tutarı girer. NULL ise hala görünmez —
-- sadece bilgilendirici, opsiyonel.
--
-- Reports'ta sum(sold_amount_tl where status=won) = gerçek aylık gelir.
-- Recla aboneliği × gerçek ciro karşılaştırması = kullanıcının ROI'si.

alter table leads
  add column if not exists sold_amount_tl numeric(12, 2);

create index if not exists leads_sold_amount_idx
  on leads (owner_id, sold_amount_tl)
  where sold_amount_tl is not null and status = 'won';
