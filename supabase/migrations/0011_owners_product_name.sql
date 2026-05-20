-- Recla — owners.product_name (kullanıcının ürün/iş adı, hitap için)
--
-- Reader Claud hitap kuralı: kullanıcıya değil, ürünün/işin adına seslen.
-- "Halı satışına çok uygun" / "Web sitesi işine ideal" / "Tavuk satışları
-- arttı". Şimdiye kadar bu ad her seferinde owner.icp'den parse ediliyordu;
-- riskli + tutarsız. Bu kolon plan onayında set edilir, sistem prompt'ta
-- net olarak Reader Claud'a geçer.

alter table owners
  add column if not exists product_name text;
