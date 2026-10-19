# m3 · Outreach paketi (PASİF)

**Durum:** kurulu, kapalı. Gönderim 0 · gelen kutusu okuma 0 · dış istek 0 · credential 0. `_recla_acik: false` ve `test_mode: true` iken `bin/m3.py` canlı yola girmez; kapı bunu kırmızı örnekle sınar (`test/m3-outreach.test.mjs`).
**Açılış:** m2 teklif + prototip bitti (DKS §BR2) · avukat kapısı (§BS) · The Reader'ın "evet"i (§DO3 · §DP4).
**Tarif:** canlı AA `(04) 3. Selling The Future/(05) Outreach Engine - Written Pathway/(07) AI Outreach` (DKS §DP1). Kalkan n8n tarifi (Variables & AI · Outreach System · Notification Automation) kurulmaz.

## Nerede koşar (DKS §DP3 · §CZ · §CV1)
İş ortağının **kendi sunucusunda** (tek kod paketinin bir parçası). Mac'te ve iş ortağının telefonunda koşmaz; iş ortağı yalnız /app'ten izin verir ve bildirimi okur. Sabit yol ve anahtar yok: veri dizini `M3_VERI_DIZINI`, Google istemci ve jeton JSON'u `M3_GOOGLE_OAUTH_CLIENT_JSON` · `M3_GOOGLE_OAUTH_TOKEN_JSON` ortam değişkenlerinden. Derste inşa aracı Codex'tir ((02) yerel:4); çalışma anında gerekmez, betikler kendi başına koşar.

## Klasör (derste gösterilen düzen, (03) 01-EKRAN.md kare 7-17)
| Ders | Burada | Not |
|---|---|---|
| `config.json` | `config.ornek.json` (şema) | alanlar dersteki gibi; `_recla_*` ek alanlar |
| `templates/email_templates.json` | aynı | 4 temas, metin **yer tutucu** (copy SM yazım sürecinden; robot copy yazmaz) |
| `leads/` (Lead Finder CSV) | `leads/BOS-SABLON.csv` | yalnız başlık; gerçek satır 0 |
| `data/` (ajan belleği, "small database") | `data/sema.sql` (SQLite) | sunucuda |
| `agents/` · `prompt.MD` · `RUN_COMMANDS.md` | `agents/README.md` | Codex'e özgü; çalışma anında yok |
| Python yardımcıları | `bin/m3.py` | `dogrula` · `ice-al` · `takvim` · `nabiz` |

## Akış (§DP1 sırası)
1. **Yapılandırma** `m3.py dogrula`: config + şablon kapısı. Şablonda `████` varsa gönderim adayı 0.
2. **Leads** `m3.py ice-al`: m1 CSV'si → bellek. Sütunlar (03) yerel:418-436 (`email · first_name · company_name · website_domain · phone`). Kişi süzgeci §CC: e-posta yalnız kurumsal rol kutusu, ücretsiz sağlayıcı RET, ad/soyad sütunu dolu satır RET (§CD4), tekrar atlanır ((04) "deduping").
3. **Takvim** `m3.py takvim`: pitch + 3 takip aynı thread'de, **3 · 2 · 2 gün** ((05) yerel:37 · :52). Günlük tavan 30 ((03) yerel:220), iki gönderim arası 240-420 sn ((03) yerel:286-289), iş saati 08-20 ((03) yerel:247), hafta sonu atlanır. Yalnız `planlanan` yazılır.
4. **Cevap izleme** `m3.py nabiz` saatlik ((04) yerel:82): cevap gelince kalan takipler durur (A062), otomatik cevap ayrı sayılır. Pasifte yalnız `--kuru` (sabitlenmiş gelen kutusu).
5. **Bildirim**: cevap geldi · son takipten sonra cevapsız → "telefonla ara" (telefon yalnız bunun için, (03) yerel:442). Pasifte `bildirim` tablosunda kuyrukta, gönderilmez.

## Gönderici (KİLİTLİ · `bin/gonderici.py`)
Canlı tarif: Gmail API ile pitch + 3 takip **aynı thread'de** ((05) yerel:121-124 · (06) yerel:22), 3-2-2 takvim. Takipler `threadId` + `In-Reply-To`/`References` = pitch Message-ID ile gider; dizinin bir adımı kurulamıyorsa (eksik değişken) pitch de kuyruğa girmez.
Kilit katmanları, sırayla (her biri tek başına RET; testte tek tek kaldırılıp sınanır):
1. `PAKET_PASIF = True` (kod sabiti). Açılış = bu satırı değiştiren ayrı fiş + PR + The Reader "evet".
2. `_recla_acik` true değil.
3. `test_mode` true.
4. OAuth jetonu ortamda yok (`M3_GOOGLE_OAUTH_TOKEN_JSON`).
Ağ modülü yalnız `_gmail_cagir` içinde, dört kilitten sonra yüklenir. `m3.py gonder --kuru` sentetik şablonla (`test-veri/sablon-kuru.json`) kuyruğu kurar: ağ 0, yazma 0. Jeton yenileme ve canlı çağrı **canlıda sınanmadı** (████ açılış fişi).

## Sunucu dağıtım notu (yerel bellek + saatlik nabız · DKS §DP3 · §CZ · §CV1)
- **Yer:** iş ortağının kendi bulut sunucusu, tek kod paketinin (Docker Compose) bir parçası. Mac'te koşmaz; iş ortağının bilgisayarı yok, telefon yalnız ekran (/app).
- **Yerel bellek:** SQLite dosyası `$M3_VERI_DIZINI/m3.db` (kalıcı birim, kapsayıcı yeniden kurulunca silinmez). Yedek ve saklama süresi [RESMİ] avukat (§CC2).
- **Saatlik nabız:** sunucuda zamanlayıcı (kapsayıcı içi cron ya da paketin zamanlayıcısı) `reply_check_interval_minutes` (60) ile `m3.py nabiz` koşar; iş saati dışında da cevap okur, bildirim iş saatinde gider [TÜRETİLDİ]. **Pasifte zamanlayıcı kurulmaz.**
- **Sırlar:** OAuth istemci ve jeton JSON'u sunucunun sır kasasında, ortam değişkeniyle (`M3_GOOGLE_OAUTH_CLIENT_JSON` · `M3_GOOGLE_OAUTH_TOKEN_JSON`); dosyaya ve depoya yazılmaz.
- **Codex:** derste inşa aracı; sunucuda çalışma anında yok.

### Takvim çelişkisi (DKS §DP5)
A059 "Written First Cadence" gün 1/3/5/7 (kayıt 28 Şub 2026) ↔ (07) AI Outreach 3-2-2 gün (kayıt 21 Eyl 2026). **Yeni olan uygulanır: 3-2-2.** A059 bilgi olarak kartta kalır.

## Google izni (yalnız belge · hesap açma 0 · credential 0)
Ders (06) yerel:22 ve devamı: Gmail API · Drive API · People API etkinleştirilir; OAuth istemcisi oluşturulur; giriş outreach için alınmış iş e-postasıyla yapılır. Recla'da (§CZ3 · §CO1):
1. Google Cloud projesi ve OAuth istemcisi **iş ortağının kendi hesabında**. Konsol işi telefonda ağırsa "Recla yapar, iş ortağı onaylar" (§CZ3): Recla ekip davetiyle kurar, iş ortağı telefonda onaylar.
2. İzin ekranı iş ortağının **telefonunda** açılır ("Google ile bağlan"); jeton doğrudan iş ortağının sunucusundaki kasaya yazılır (`M3_GOOGLE_OAUTH_TOKEN_JSON`). Recla'nın anahtarı 0.
3. Kapsamlar ve doğrulama ekranı ████ (ölçülmedi: açılış öncesi Google belgesinden ölçülür).

## Hesap işleri (The Reader'ın sözünü ister · bu pakette YAPILMADI)
- Outreach için alınmış iş e-postası (Google Workspace) · (01) yerel
- **Instantly ısınma** (2 hafta, günlük 50 sınır, günde +4, cevap oranı %45) · (01) yerel: hesap işi
- Google Cloud: Gmail/Drive/People API + OAuth istemcisi · (06) yerel:22
- Bildirim adresi: kurumsal kutu (§CG2; derste kişisel Gmail örneği var, kapı H ezer)

## Kart ↔ parça
| Kart | Parça | Canlı iz |
|---|---|---|
| A073 AI automated outreach system | paketin tamamı (yapılandırma → takvim → izleme → bildirim) | (03) yerel:4 · (04) yerel:82 |
| A078 research system | ████ canlı derste ayrı araştırma akışı yok; Codex siteyi tarayıcıda açıp inceler. Değişkenler (`page · website_problem · …`) şablonda yer tutucu | (05) yerel:91 |
| A080 outreach system | `takvim` + gönderim (kapalı) | (05) yerel:37 · :52 |
| A082 notification system | `nabiz` + `bildirim` | (04) yerel:82 · :85 · (03) yerel:442 |
| A059 · A062 · A070 · A071 · A114 | takvim · cevapta durma · son takip · (evet akışı ve nurture/close insan + SM metni) | numaralı canlı dersler |
