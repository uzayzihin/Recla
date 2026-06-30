-- v388: Profesyonel Satış DNA
-- Reader Claud her mail draft'ını kullanıcının USP/proof/fiyat/itiraz
-- DNA'sıyla yazsın. leads.sales_score search aşamasında 0-100 hesaplanıp
-- saklanır; Onay Kuyruğu skor görünür yapar.

ALTER TABLE owners
  ADD COLUMN IF NOT EXISTS sales_profile JSONB DEFAULT '{}'::jsonb;

COMMENT ON COLUMN owners.sales_profile IS
  'v388 Satış DNA: { usp, price, social_proof, common_objection, decision_maker_titles[] }';

ALTER TABLE leads
  ADD COLUMN IF NOT EXISTS sales_score INTEGER;

COMMENT ON COLUMN leads.sales_score IS
  'v388 0-100 qualification skoru (rating + reviews + no_website + phone + email). Onay Kuyruğunda gösterilir, 70+ default mail eligible.';

CREATE INDEX IF NOT EXISTS idx_leads_sales_score
  ON leads (owner_id, sales_score DESC)
  WHERE sales_score IS NOT NULL;
