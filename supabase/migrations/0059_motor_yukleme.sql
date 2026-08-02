-- ============================================================================
-- MOTOR YÜKLEME — skill-yukle.mjs --sql ile üretildi. ELLE DÜZENLEME.
-- kaynak: /home/claude/skill-paket/ai-automation-core
-- sürüm : ai-automation-core@2026-08-02   parça: 746   kapı: 104
-- ============================================================================

do $$ begin
  if to_regclass('public.skill_versions') is null then
    raise exception 'skill_versions yok — önce 0045 uygulanmalı';
  end if;
end $$;

insert into skill_versions (version, source_sha256, doc_count, chunk_count, evidence_count, status, notes)
values ('ai-automation-core@2026-08-02', '2f6ea1fe304c3cbb13acf7cc60b986b581674b5313006ff9df63603d36874e5c', 15, 746, 948, 'staged', 'skill-yukle.mjs --sql')
on conflict (version) do update set source_sha256 = excluded.source_sha256,
  doc_count = excluded.doc_count, chunk_count = excluded.chunk_count,
  evidence_count = excluded.evidence_count, status = 'staged', ingested_at = now();

delete from skill_chunks where version_id = (select id from skill_versions where version = 'ai-automation-core@2026-08-02');

insert into skill_chunks (version_id, doc, section, heading, body, kind, engine, step, evidence_count, token_estimate, sha256)
values ((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'SKILL.md', '§0',
   '§0 · KAYNAK KATMANLARI — çelişki çıkarsa hangisi kazanır', '| Katman | Nedir | Öncelik |
|---|---|---|
| **A** | Kursun öğrettiği (transkriptte birebir var) | **1 — üstün** |
| **B** | Denetim/araştırma sonucu eklenen | 2 — tartışmaya açık |
| **H** | Yerel hukuk (KVKK/İYS/6563) | **0 — her şeyi ezer** |

> A ile B çelişirse **A** uygulanır.
> H ile herhangi biri çelişirse **H** uygulanır ve çelişki yazılı olarak
> kullanıcıya bildirilir. *(Gerçek örnek: motorun konu satırı kuralı ile
> zorunlu `Tanıtım:` ibaresi çakışıyor — mevzuat kazandı, açılma oranı
> yapısal olarak düşecek, bu bir metin hatası değil.)*

Her cümle üç durumdan birinde olmalı: `[KANIT]` · `[HİPOTEZ]` · `[ARAŞTIRILMADI]`.
**Etiketsiz cümle uydurmadır.**

---', 'procedure', 'legal', '0',
   1, 188, '380d030a879d7c89d6ef40bddf80927a70244ad6e0155c584d06cb9e711ef40b'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'SKILL.md', '§1',
   '§1 · GİRİŞ KAPISI — kullanıcı ne dediyse buraya bak', '| Kullanıcı ne diyor | Nereye git |
|---|---|
| "Ne satacağım / teklifim ne olsun / fiyat ne" | **§3 TEKLİF** → `references/01-teklif-motoru.md` |
| "Kime satacağım / liste lazım / lead bulamıyorum" | **§4 LİSTE** → `references/07-lead-finder-motoru.md` |
| "Mail yazayım / mesaj atayım / cevap gelmedi" | **§5 OUTREACH** → `references/03-...yazili.md` |
| "Arayacağım / kapı tutucu / telesekreter" | **§5** → `references/04-...telefon-ve-yuzyuze.md` |
| "Görüşmem var / ne soracağım / itiraz geldi" | **§6 GÖRÜŞME** → `references/02-karar-gorusmesi-motoru.md` |
| "Sattım, şimdi ne olacak" | **§7 TESLİM** |
| "Sonuçlar şöyle / işe yaramıyor" | **§8 ÖLÇÜM ve DÜZELTME** |
| Türkiye''ye mesaj gidecek | **§2 HUKUK KAPISI — önce buradan geç** |
| "Bu fırsat/araç işe yarar mı / pazar ne durumda" | **§13 ÇERÇEVE** → `references/05-cerceve-motoru.md` |
| "Prototip kurayım / hangi araç / vibecoding" | **§13** → `references/06-prototip-motoru.md` |
| "Ajan kuracağım / çok ajanlı sistem / güvenlik" | **§13** → `references/08-swarm-governance-motoru.md` |

**Sıra atlanmaz.** Teklif kilitli değilken outreach başlatılmaz (§3.9 kapısı).

---', 'gate', 'offer', '1',
   0, 316, 'ef9e94534fefe2fae6fbf101397400d156c113947aac08c8481b18eaf8ea5625'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'SKILL.md', '§2',
   '§2 · HUKUK KAPISI — Türkiye · her outreach''ten ÖNCE', '> ⛔ **Bu kapı geçilmeden tek mesaj gitmez.** Ceza 2026: onaysız gönderim
> 2.859–14.309 TL, ret ihlali 5.723–42.930 TL, toplu gönderimde **on katına
> kadar** (~143.000 TL).', 'gate', 'outreach', '2',
   0, 49, 'a001447f6115e4aae6d5914b425b1ed48d8d2e0b7381c54387547e8902f06761'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'SKILL.md', '§2.1',
   '2.1 Alıcı testi — ilk ve en sert filtre', '```
Alıcı TACİR veya ESNAF mı?
├── EVET → önceden onay GEREKMEZ  (Ticari İletişim Yön. m.6/3)
│          ama m.6/6 hâlâ zorunlu → 2.2''ye geç
└── HAYIR (tüketici / gerçek kişi / hasta / veli / ev sahibi)
           → ⛔ SOĞUK GÖNDERİM YASAK. Dikey değiştir.
```

**Bu tek kural bir dikey seçimini baştan belirler.** Diş kliniği, estetik,
emlak, özel eğitim, organizasyon — hepsi müşterisi tüketici olduğu için
bu ürünle **yasal olarak servis edilemez**. Dikey seçerken önce bunu sor.', 'gate', 'legal', '2.1',
   0, 134, '1ad3e0fe401c594eb081c8de5b1373c64b061bddf65e78fb85f965c2db63c0cc'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'SKILL.md', '§2.2',
   '2.2 Gönderim öncesi zorunlu 6 adım — tik atılmadan geçilmez', '- [ ] **İYS marka kaydı** hizmet sağlayıcının (senin) adına açık *(m.6/6)*
- [ ] Tüm adresler İYS''ye kaydedildi, **ret kontrolü çalıştırıldı**, ret edenler çıkarıldı
- [ ] Her iletide: **ticaret unvanı + MERSİS no + açık adres + telefon** *(m.8/2)*
- [ ] **Konu satırında nitelik ibaresi**: `Tanıtım:` / `Kampanya:` / `Bilgilendirme:`
- [ ] **Ret bağlantısı** çalışıyor: giriş istemeyen, tek tıkla ret alan sayfa *(m.9/4)*
- [ ] **Ret işleme operasyonu** kurulu: bastırma listesi + 3 iş günü içinde durdurma
      + 3 iş günü içinde İYS bildirimi *(m.10, m.9/6)*', 'gate', 'legal', '2.2',
   0, 157, '5ce20340b2de6f2dadfb1bbd4269f04260d3f8dd10108a14a77412ddea8de51a'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'SKILL.md', '§2.3',
   '2.3 Ek kapılar', '- **KVKK ayrı rejimdir.** Adres gerçek kişiyi tanımlıyorsa kişisel veridir.
  → **Sadece kurumsal kutu** (`info@`, `bilgi@`, `iletisim@`).
  `ad.soyad@` **toplanmaz, listeye alınmaz.**
- **Meslek reklam yasakları:** mali müşavir (3568 s.K. m.44), avukat, hekim
  (12.11.2025 tanıtım yönetmeliği) — bu dikeyler kendileri reklam yapamaz,
  teklifin onlara değeri düşer. Dikey seçiminde ele.
- **Telefonla ticari arama** 6563 kapsamında `[ARAŞTIRILMADI]` — incelenmeden
  arama eskalasyonu başlatma.

---', 'gate', 'legal', '2.3',
   0, 140, 'cc75c4d78528da55967d4ce5407322fddb197abe81eab98bd3cfe844973073d6'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'SKILL.md', '§3',
   '§3 · TEKLİF MOTORU  → references/01-teklif-motoru.md', 'Sekiz adım, sırayla. Her adımın **kabul kriteri** var; geçmeyen adım tekrarlanır.', 'procedure', 'offer', '3',
   0, 23, '7e7cbf934e1758dfefda1cfa1ca9e8e53f14207603effe6d4e6e844b07cba49a'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'SKILL.md', '§3.1',
   '3.1 TEK ALICI', 'Sektör + işletme büyüklüğü + şehir + **karar verenin unvanı**.
**Genişlik testi** `[KANIT]`:
> "If you''re thinking that this could work for lots of people, that''s a signal
> that you''re doing it wrong."

Geniş hissettiriyorsa **daralt**. Ayrıca §2.1 hukuk kapısından geçmeli.', 'text', 'meta', '3.1',
   1, 77, '0782d39b3add899021a4a5be1ea21a9f35f8592c73a94b72b98c9ff180adc386'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'SKILL.md', '§3.2',
   '3.2 TEK ACI — 90 gün filtresi', '> **"Bu acı 90 gün daha sürerse onlara maliyeti ne?"**
> Sade dille, sayıyla cevap veremiyorsan **o acı değildir.** Başkasını seç.

Maliyet tipi belirtilir: para / zaman / risk. Sayının **kaynağı** olur.', 'text', 'meta', '3.2',
   0, 57, '262fdd20d9d4890c01dc8b4bc61d035a9c554df087e98e2176ce717972a8e3b7'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'SKILL.md', '§3.3',
   '3.3 SONUÇ', 'Ölçülebilir + tarihli. "Daha iyi olur" sonuç değildir.', 'text', 'meta', '3.3',
   0, 15, '06cc2adb7e9b5588530fad8a72dc923e5b15fd83923ec5e68245161d60fc681e'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'SKILL.md', '§3.4',
   '3.4 MEKANİZMA — tam 3 adım [KANIT]', '> "in order to get you from A to B, we do X, Y and Z"

4+ adım gerekiyorsa teklif şişkindir. **Adım ekleme — mekanizmayı sadeleştir.**', 'procedure', 'offer', '3.4',
   0, 38, '66685e1fa81c867a92c18baad5857b1ba9c55d28abdf49b3029c29bfbf1de4c3'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'SKILL.md', '§3.5',
   '3.5 KAPSAM SINIRLARI', 'Dahil / hariç / süre / revizyon sayısı. Yazılmayan sınır, satılmış sayılır.', 'text', 'meta', '3.5',
   0, 21, '8892f91b8807202d83a9b7de116a2938ae78744bc30b7066105f9b62f9638666'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'SKILL.md', '§3.6',
   '3.6 FİYAT — Pricing Gravity', '```
TABAN = operating cost × 3          ← minimum, üst sınır değil
```
- **Taban altına inilmez.** Karşılayamıyorlarsa sakince çekilirsin —
  tartışma, gerekçe, savunma yok.
- **Fiyat yalnızca YUKARI hareket eder** `[KANIT]`: sonuç ağırlaşırsa
  (hız ↑, üstlenilen risk ↑, kapsam ↑, kesinlik ↑) artar. Sonuç sabitse fiyat sabit.
  **Baskı yüzünden asla inmez.**
- Karar ağacında **"sonuç hafifledi" dalı yoktur.** Fiyatı düşürüyorsan bu bir
  motor sonucu değil, **operatör kararıdır** — yazılı hâle getir ve gerekçelendir.', 'procedure', 'offer', '3.6',
   1, 146, 'cad6bb92c0d993a0e8678622c2e73bd85b6eff0f68be642e4612a4501841bb26'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'SKILL.md', '§3.7',
   '3.7 KANIT AÇIĞI', 'Referans yoksa: **ücretsiz çalışma değil**, kapsamı daraltılmış **ücretli pilot**
+ sayıyla raporlama. Pilot bir indirim değildir — daraltılmış kapsamın kendi ×3''üdür.

> ⚠️ **Canlı demo, ürünün ÇALIŞTIĞININ kanıtıdır — SONUÇ verdiğinin değil.**
> Bu ayrımı asla bulandırma.', 'text', 'meta', '3.7',
   0, 77, '5c95e3337d2d81d20859cb04724457218bd648640c26bc438677399b7950cb01'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'SKILL.md', '§3.8',
   '3.8 15 SANİYE KAPISI — outreach''in ön şartı', 'Teklifi **ayakta, notsuz, konuşma ortasında, doldurma kelimesiz**, yalnızca
4 bileşenle söyle: **sonuç / mekanizma / fark / sonraki adım**. *(Fiyat ve kanıt yok.)*

Hissin **nötr ve kayıtsız** olmalı. Acele / gergin / hevesliysen teklif kilitli değildir.', 'gate', 'offer', '3.8',
   0, 71, 'cafdb9d0b13c79469c1ef5f168a060eabbf4f93439a0f9d8ba300bd7cd1815a7'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'SKILL.md', '§3.9',
   '3.9 ⛔ KAPI', '**15 saniye testinden geçmeyen teklifle outreach başlatılmaz.**

---', 'gate', 'offer', '3.9',
   0, 19, 'd87d60b61ed4c14cd0886594b959fe15f226f45f1a1a7893e55da08c5c7845f5'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'SKILL.md', '§4.1',
   '4.1 Kaynak sırası', '1. **Resmî/kamusal kayıtlar** (yetki belgesi listeleri, oda kayıtları, kamu dizinleri)
2. Sektör dernekleri / üye listeleri
3. Ticari dizinler — **bayat olduğunu varsay**
4. Firmaların kendi siteleri — **tek doğrulama kaynağı budur**', 'procedure', 'meta', '4.1',
   0, 65, 'db50d2b8891e98ee47a55d9e6c54d972b16e624eddc98c444f0d19812f7a35cf'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'SKILL.md', '§4.2',
   '4.2 Sert kurallar', '- **Uydurma satır yok.** Uydurma e-posta hem işe yaramaz hem **alan adını yakar.**
- `info@<alanadi>` kalıbı **ancak sitede görülüyorsa** yazılır. Görülmediyse boş bırak.
- Her e-posta/telefonun **kaynak URL''si** kaydedilir.
- Kişi adı içeren adres toplanmaz (§2.3).', 'text', 'meta', '4.2',
   0, 74, '7a217e86a607c62c7abeb861f1cd002501f2f521e9f50460ace5d8364642cfb3'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'SKILL.md', '§4.3',
   '4.3 Zorunlu kalite adımları — atlanırsa kampanya ölür', '- **DNS çözüm testi** — dizinlerde %25''e varan ölü alan adı normaldir `[KANIT: saha]`
- **Bounce taraması** — gönderim öncesi
- **Örneklem doğrulama** — en az 4 kaydı kendi sitesine karşı denetle
- **Kapsama raporu** — evrende kaç var, sen kaçına ulaştın, eksik nasıl kapanır', 'text', 'meta', '4.3',
   0, 77, '4d73c3a18dea82380cb4cfe56678882d95a7451fedd60e59a245cabc2ee80d0a'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'SKILL.md', '§4.4',
   '4.4 Eleme işaretleri', 'Silme — **ELE olarak işaretle ve sebebini yaz**: çok şubeli zincir (sahip satışta
değil), holding/hastane bünyesi, ölü site, çalışmayan telefon.

---', 'text', 'meta', '4.4',
   0, 42, '211c0ceead3a1f4e0abfe66cbc14f2c4892d90359f77774202c4227cb81e8ff4'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'SKILL.md', '§5.1',
   '5.1 Yol seçici', '| Durum | Yol |
|---|---|
| Doğrulanmış kurumsal e-posta var, hacim gerekiyor | **YAZILI** → `references/03-` |
| E-posta yok/güvenilmez, telefon var | **TELEFON** → `references/04-` A |
| Coğrafi yoğunluk var, bilet yüksek | **YÜZ YÜZE** → `references/04-` B |', 'procedure', 'meta', '5.1',
   0, 73, '8d5c0993ed3128e1fa2b328bd43529897405cb2479df89cdb4138baecd5cb65a'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'SKILL.md', '§5.2',
   '5.2 Cadence — yazılı yol [KANIT]', '```
G1 ilk temas → G3 takip#2 → G5 takip#3 → G7 takip#4
   → [G7 checkpoint] → G8/G10/G12 eskalasyon → G14 karar
```
**Tavanlar:** günde en fazla 1 dokunuş · Yazılı+Telefon 4/7gün · Yüz yüze 3/7gün.', 'procedure', 'outreach', '5.2',
   0, 55, '381646f23f22e0d21afc62dadd11247b5b883096f4b3da5e1fdd7a0b7a156454'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'SKILL.md', '§5.3',
   '5.3 Email X / Variable Y — motorun kalbi', '- **Email X** = sabit iskelet (her alıcıda aynı)
- **Variable Y** = kişiye özel gözlem (her alıcıda değişir)
- Variable Y **doğrulanmamışsa o lead atlanır.** Uydurma gözlem = güven kaybı.', 'text', 'meta', '5.3',
   0, 52, '333086c48728ad82e5af11270e513bbab16b85e6a45af2f89d7eeffdf02c4c99'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'SKILL.md', '§5.4',
   '5.4 Uzunluk kuralı [KANIT]', '**Her takip bir öncekinden kısa.** Saha ölçümü: 83 → 69 → 44 → 15 kelime.', 'procedure', 'outreach', '5.4',
   0, 21, 'da074a5a5e36f194aae5b4fddf671773822f1346af3f8232b79ae8856d758d53'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'SKILL.md', '§5.5',
   '5.5 Micro yes', 'İlk mesaj satış istemez — **tek satırlık küçük bir "evet"** ister.
Micro yes''ten sonra hiçbir şey yazılmaz. *(Zorunlu alt bilgi bloğu hariç — §2.2.)*', 'text', 'outreach', '5.5',
   0, 42, 'b507eb9a17d4b6d99da3ed44e2552363357b9d29ef0ef307b8f6a6303ea14248');

insert into skill_chunks (version_id, doc, section, heading, body, kind, engine, step, evidence_count, token_estimate, sha256)
values ((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'SKILL.md', '§5.6',
   '5.6 Cevap dalları', 'Her cevap tipine hazır karşılık: ilgi var · fiyat sordu · şu an değil ·
ilgilenmiyorum · kim olduğunu sordu · "bilgi gönder" · **ret talebi**.
→ Tam metinler: `references/03-...yazili.md` §5 · örnek: `ornekler/OSGB-DIZI-V1.md` §6

> **"Bilgi gönder" bir ilerleme DEĞİLDİR** — §6.4''e bak.', 'procedure', 'offer', '5.6',
   0, 80, 'ce2587e756ef1c89c9ac85c0f8203231bc60ed40b40156c3f4e79d8753f98fbb'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'SKILL.md', '§5.7',
   '5.7 Telefon yolu — 4 ilke [KANIT]', 'State Primacy · Outcome Discipline · Authority Through Finality ·
Language Compression.
- Sahip Gün 1 metni **10 saniye**. Gün 3''te Gün 1''den uzun konuşmak **ihlaldir**.
- Kapı tutucu dizisi **Gün 5''te biter** (Gün 7 yoktur).
- Cevap yok Gün 1: ara → **zorunlu hemen tekrar ara** → telesekreter → durum kapanır.
  O gün bir daha aranmaz.
- **Sıkıştırma = içeriği azaltmak, hızı artırmak değil.** *"you speak slower, not faster"*

---', 'procedure', 'meta', '5.7',
   0, 121, 'd94f0eebae93260f5113c539e7403938d52c23b469d5014961896db43adbb2a4'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'SKILL.md', '§6.1',
   '6.1 Canlı sıra — 13 aşama [KANIT]', '```
1 Çağrı Kontrolü → 2 Teşhis → 3 Nicelik → 4 Nitelendirme → 5 Karar Haritası
→ 6 Değer Çerçevesi → [7 Meydan Okuma · 8 İtiraz Önleme · 9 İtiraz Karşılama
   = kesintiler, sıra dışı tetiklenir]
→ 10 Taahhüt Mühendisliği → 11 Teklif Disiplini → 12 Görüşme Sonrası
→ 13 Çıkış Kuralları
```
**Teşhis bitmeden değer çerçevesine geçilmez.** Teklif **asla takvimsiz** verilmez.', 'gate', 'offer', '6.1',
   0, 104, 'ba5e7d72e1d1368dba922dace0f11f23d5ac80d78abe1d3bca1b3045bb8e33b1'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'SKILL.md', '§6.2',
   '6.2 Kabul edilebilir yalnızca üç sonuç [KANIT]', '| Sonuç | Şartı |
|---|---|
| **İLERLET** | Sonraki adım **spesifik + zamana bağlı + karşılıklı kabul edilmiş** — üçü birden |
| **ELE** | Uyumsuzluk **yapısal**: yanlış zaman / otorite / öncelik / uyum. Duygusal tepki geçersiz |
| **DÖNGÜYÜ KAPAT** | Kasıtlı bitiş, sarkan iplik yok. Kayıp değil, **karar** |

**Görünmez dördüncü sonuçlar** — hepsi gecikmedir:
*"düşüneyim"* · *"iletirim"* · *"haftaya dönerim"* · *"temasta kalalım"*.

> **Filtre sorusu:** *"Which of the three outcomes is this heading toward?"*
> Cevaplayamıyorsan sapıyorsun. **Sapma başarısızlıktır.**', 'procedure', 'meta', '6.2',
   0, 159, '3e6b82014486d3ed114202bdf5be022432acfe7d4956a834e10d4db205d5aee6'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'SKILL.md', '§6.3',
   '6.3 Karar durumu testi — üç soru', '1. Tek başına evet diyebilir mi?
2. Onaysız kaynak taahhüt edebilir mi?
3. Konuşmayı kalıcı bitirebilir mi?

**Herhangi birine "hayır" → karar durumunda değilsin.**
Ana teşhis sorusu: **"Riski burada kim taşıyor?"**', 'procedure', 'meta', '6.3',
   0, 60, '80e1ef068c2e82144927933b25def2d99d4a2fb9172a2f7753fddc7f77c094b8'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'SKILL.md', '§6.4',
   '6.4 Sahte ilerleme — 6 sinyal [KANIT]', '| # | Sinyal | Gösterge | Eksik olan |
|---|---|---|---|
| 1 | Muğlak sahiplik | *"yönetime soralım"*, *"iletirim"* | isim + zaman + karar yolu |
| 2 | Bitmeyen açıklama talebi | Sorular sürüyor, adım tanımlanmıyor | yapı |
| 3 | Sürtünme yokluğu | Hiç gerilim yok | baskı — *"real decisions create a slight pressure"* |
| 4 | Absorber dili | *"detay gönderin"*, *"değerlendiriyoruz"* | isim, zaman, tırmandırma taahhüdü |
| 5 | Yapısız bilgi talebi | *"bir bilgi gönderin"* | alıcı + zaman + sonraki etkileşim + ne gönderileceği |
| 6 | Risk sahibi adlandırılamıyor | soru cevapsız | sahiplik |

**Tespit sonrası tek eşik:** *bir kez tırmandır* **ya da** *temiz sonlandır*.
**İkinci tırmandırma yapıyı değil egoyu test eder.**', 'procedure', 'meta', '6.4',
   0, 202, 'f54cd5b030189fcbe9c89de4bc047dd6d81cdd7d0404b4872b21f30f6d053306'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'SKILL.md', '§6.5',
   '6.5 Zorunlu çıkış limitleri [KANIT]', '1 yapısal düzeltme · 1 tırmandırma testi · 1 kaos-altı sıkıştırma. Bitti.

---', 'text', 'meta', '6.5',
   0, 22, '08e0a725572a4bc1b82f611657acb569670746452f0768c95852fafbcc680d5a'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'SKILL.md', '§7',
   '§7 · TESLİM', 'Satılan şey **teslim edilmeden para hak edilmiş sayılmaz.**
Kampüsün teslim hattı (KAT5): proje yönetimi → CRM/booking → takvim → e-posta
otomasyonu → **ödeme (Stripe)** → site optimizasyonu.

> ⚠️ Bu kategorinin dersleri **altyazısız ekran kaydıdır** (47/48) — motor bu
> kısmı **`[ARAŞTIRILMADI]`** olarak taşır. Teslim mimarisi genel mühendislik
> bilgisiyle kurulur, "kurs böyle diyor" denmez.

**Sabit kural:** ödeme akışı ilk günden kurulur. Tahsilat yolu olmayan teklif
satılmaz.

---', 'procedure', 'offer', '7',
   0, 137, '6ae4136c12b9312209c78a1dd72ad3dfa812cbcc1a840d02875554a2d2450755'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'SKILL.md', '§8',
   '§8 · ÖLÇÜM ve DÜZELTME', '| Sinyal | Ne demek | Ne yapılır |
|---|---|---|
| Açılma düşük | Konu satırı **ya da** zorunlu `Tanıtım:` ibaresi (§2.2) | İbare zorunluysa **metni suçlama** |
| Açılıyor, cevap yok | Variable Y zayıf ya da doğrulanmamış | Gözlem kalitesini yükselt |
| Cevap var, randevu yok | Micro yes çok büyük | Talebi küçült |
| Randevu var, kapanış yok | Teşhis atlanmış | §6.1''e dön, sırayı uygula |
| Kapanıyor ama fiyat düşük | Taban ihlali | §3.6 — fiyat yukarı hareket eder |
| Bounce yüksek | Liste bayat | §4.3 — kampanyayı durdur, listeyi temizle |

**Hiçbir eşik uydurulmaz.** Kurs sayı vermiyorsa "kurs sayı vermiyor" yazılır.

---', 'procedure', 'offer', '8',
   0, 176, '956f7fd986576d974e33d5c94111ec022499623a2b647811007313798c710284'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'SKILL.md', '§9',
   '§9 · BU MOTORUN BİLDİĞİ ve BİLMEDİĞİ', '| Kategori | Ders | Transkript | Durum |
|---|---|---|---|
| 3. Selling The Future | 106 | **93** | ✅ tam kapsandı — motorun omurgası |
| 2. Current AI Awareness Cycle | 22 | 21 | ✅ |
| The Future Of Wealth Creation | 6 | 6 | ✅ |
| 5. Previous AI Awareness Cycles | 47 | 2 | ⚠️ ekran kaydı |
| 1. Building Your First AI System | 56 | 10 | ⚠️ n8n build dersleri ekran kaydı |
| 4. Installing | 48 | 1 | ⚠️ ekran kaydı |

**152 ders altyazısız** — bunlar tıklama tarifi veren ekran kayıtlarıdır; kavram
değil uygulama taşırlar. Motor bu boşluğu **gizlemez**: teknik kurulum soruları
geldiğinde "kurs böyle diyor" denmez, genel mühendislik bilgisiyle çözülür ve
öyle etiketlenir.

---', 'procedure', 'meta', '9',
   0, 190, '06940b2139a0ebd27a16aa9f8a89c447a5c65794a864492986a5b05e7dbacb86'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'SKILL.md', '§10',
   '§10 · YAZARLIK SINIRI — pazarlık edilemez', '> **Amacı kullanıcının kendi gelişimi olan ya da YAZARLIĞIN kime ait olduğunun
> önemli olduğu yerlerde Claude ÜRETMEZ — hazırlar, kullanıcı üretir.**

| Claude yapar | Kullanıcı yapar |
|---|---|
| Araştırma, liste, analiz, denetim | Kendi gelişimi için olan alıştırmalar |
| Ticari yazışma **taslağı** | Yazarlığının sorulduğu teslimler |
| Şablon, tablo, hazırlık, akış | **Gönder / Teslim et düğmesi** |

**Dışarıya giden her aksiyon `AKSIYON-KAYDI.md`''ye anında yazılır.**

---', 'procedure', 'meta', '10',
   0, 134, '4e4c88a934067ccb4ccfc782dd939d783c311eca7fe053c3e333b65d656b8cf2'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'SKILL.md', '§11',
   '§11 · DAYANIKLILIK', '> **HER ADIM ÖNCE DİSKE YAZAR, SONRA AĞA GİDER.**

Bir kopma en fazla son ağ çağrısını düşürür, **biriken işi asla.**
Kayıp olursa bu *"yeniden üret"* değil, ***"dosyadan tekrar gönder"*** işidir.

**Test:** *"Bu sohbet şu an kapansa, dosyalar tek başına yeter mi?"*
Cevap hayırsa devir dosyası eksiktir.

---', 'text', 'meta', '11',
   0, 86, '5c90a12af39cb29e6149df7801dc125fc37527bd340f5f42d245d4e799271675'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'SKILL.md', '§13',
   '§13 · TEKNİK KATMAN — sistemi KURARKEN', 'Satış motorları (§3–§8) *ne satacağını* söyler. Bu katman *ne inşa edeceğini*.', 'text', 'meta', '13',
   0, 22, '442fd4b29ac172f7cd831a19c123e73e7896da239b1f2f7cdb060537f0ddc4d3'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'SKILL.md', '§13.1',
   '13.1 Çerçeve → references/05-cerceve-motoru.md', 'Bir fırsat gerçek mi: **döngü ne zaman başlar** (işletme sahibi bunu kendi
gelirine bağladığı an — "ilginçmiş" erken, "artık kaçınamayız" eşik) ·
para en derin teknolojiye değil **en net sonuca** akar · sistem mi araç mı testi.', 'text', 'meta', '13.1',
   0, 64, 'ad62e98484a2506a7ab9d0f51d33a3ad8473d10993b679c1e30d1f00e3d6a84f'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'SKILL.md', '§13.2',
   '13.2 Prototip → references/06-prototip-motoru.md', 'Araç seçim tablosu (v0 · Bolt · Antigravity · Loveable · Cursor · Vercel) ·
**kredi bitince ödeme yapma, kodu GitHub''a itip kredisi olan araçta aç** ·
planlama bedava LLM''de yapılır, kod üretimi ayrı sohbette faz faz.', 'text', 'meta', '13.2',
   0, 61, '6b17935e02c2df2a9bbc915c1ef2e3e27c2ab66624646afbad0f38db1da81327'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'SKILL.md', '§13.3',
   '13.3 Sürü ve yönetişim → references/08-swarm-governance-motoru.md', 'Modern ajan döngüsü (deneme tavanı · onarılamayan hata insana yükselir) ·
**ajanlar birbiriyle konuşmaz, kuyrukla konuşur** (%41,7 çarpışma vergisi) ·
altı zorunlu kontrol · yönetişim sarmalı.

> ⛔ **Sert kural:** bir ajan müşteri verisine dokunuyor, mesaj gönderiyor,
> para harcıyor ya da canlıyı değiştiriyorsa §08''in altı kontrolü **ürünün
> parçasıdır**, sonradan eklenen bir güvenlik katmanı değil.

---', 'gate', 'outreach', '13.3',
   0, 114, 'b2112e168975a726fa8750c4a6364d9db0073adaee8ae512d1cf72992e689b0c'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'SKILL.md', '§12',
   '§12 · DOSYA HARİTASI', '```
references/
  01-teklif-motoru.md                        830 sa · teklif kurma, fiyatlama
  02-karar-gorusmesi-motoru.md             1.209 sa · 13 aşamalı görüşme + itirazlar
  03-outreach-motoru-yazili.md             1.090 sa · Email X/Variable Y, 19 şablon
  04-outreach-motoru-telefon-ve-yuzyuze.md 1.290 sa · durum makineleri
  05-cerceve-motoru.md                       911 sa · farkındalık döngüsü, sistem/araç
  06-prototip-motoru.md                      955 sa · araç seçimi, vibecoding, yayın
  07-lead-finder-motoru.md                 1.038 sa · hız kuralı, para matematiği
  08-swarm-governance-motoru.md              ~300 sa · ajan grafları, altı kontrol
ornekler/                                    ← çalışılmış hâl, KOPYALAMA
  TEKLIF-V1.md · TEKLIF-V2-RECLA.md          teklif motoru gerçek pazarda
  OSGB-DIZI-V1.md                            outreach motoru gerçek dizide
  ISTANBUL-OSGB-LISTE.md                     liste motoru 367 firmada
  URUNLER-CALISMA-DOSYASI.md                 kullanıcının ürünleri — ÇEKİRDEĞE KARIŞMAZ
  RECLA-UYUM-SPEC.md                         §08 altı kontrolün gerçek ürüne uygulanışı
```

**Toplam: 7.600+ satır motor · 1.200+ `[KANIT]` etiketi · 133 dersin transkripti
+ 1 dersin kare okuması.**

> `ornekler/` **çalışılmış örnektir, şablon değildir.** Yeni bir pazarda
> motor baştan çalıştırılır; örnekten kopyalanmaz.', 'procedure', 'offer', '12',
   1, 383, '1e4c3f78b181532ce95033859f6b5318d49cc401854e5a437d762727bbbecfb5'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'ornekler/ISTANBUL-OSGB-LISTE.md', '§1.1',
   '1.1 Kullanılan kaynak', 'Ana kaynak: **istanbulosgblistesi.com** — İstanbul''a özel, ilçe kırılımlı OSGB dizini.
Sitenin kendi beyanı: **584 OSGB** (207 Anadolu Yakası + 377 Avrupa Yakası).
Veri, tek tek **ilçe kategori sayfalarından** çekildi; her satırın alındığı sayfa `kaynak_url` sütununda.

Çekilen ilçe sayfaları:

| İlçe | Kaynak sayfa | Çekilen satır |
|---|---|---|
| Ataşehir | https://www.istanbulosgblistesi.com/osgb-category/anadolu-yakasi-osgb-firmalari/atasehir-osgb-firmalari/ | 29 |
| Avcılar | https://www.istanbulosgblistesi.com/osgb-category/avrupa-yakasi-osgb-firmalari/avcilar-osgb-firmalari/ | 4 |
| Bahçelievler | https://www.istanbulosgblistesi.com/osgb-category/avrupa-yakasi-osgb-firmalari/bahcelievler-osgb-firmalari/ | 14 |
| Bakırköy | https://www.istanbulosgblistesi.com/osgb-category/avrupa-yakasi-osgb-firmalari/bakirkoy-osgb-firmalari/ | 2 |
| Bayrampaşa | https://www.istanbulosgblistesi.com/osgb-category/avrupa-yakasi-osgb-firmalari/bayrampasa-osgb-firmalari/ | 4 |
| Bağcılar | https://www.istanbulosgblistesi.com/osgb-category/avrupa-yakasi-osgb-firmalari/bagcilar-osgb-firmalari/ | 5 |
| Başakşehir | https://www.istanbulosgblistesi.com/osgb-category/avrupa-yakasi-osgb-firmalari/basaksehir-osgb-firmalari/ | 29 |
| Beylikdüzü | https://www.istanbulosgblistesi.com/osgb-category/avrupa-yakasi-osgb-firmalari/beylikduzu-osgb-firmalari/ | 17 |
| Beşiktaş | https://www.istanbulosgblistesi.com/osgb-category/avrupa-yakasi-osgb-firmalari/besiktas-osgb-firmalari/ | 3 |
| Esenler | https://www.istanbulosgblistesi.com/osgb-category/avrupa-yakasi-osgb-firmalari/esenler-osgb-firmalari/ | 4 |
| Esenyurt | https://www.istanbulosgblistesi.com/osgb-category/avrupa-yakasi-osgb-firmalari/esenyurt-osgb-firmalari/ | 29 |
| Fatih | https://www.istanbulosgblistesi.com/osgb-category/avrupa-yakasi-osgb-firmalari/fatih-osgb-firmalari/ | 1 |
| Gaziosmanpaşa | https://www.istanbulosgblistesi.com/osgb-category/avrupa-yakasi-osgb-firmalari/gaziosmanpasa-osgb-firmalari/ | 2 |
| Güngören | https://www.istanbulosgblistesi.com/osgb-category/avrupa-yakasi-osgb-firmalari/gungoren-osgb-firmalari/ | 2 |
| Kadıköy | https://www.istanbulosgblistesi.com/osgb-category/anadolu-yakasi-osgb-firmalari/kadikoy-osgb-firmalari/ | 20 |
| Kartal | https://www.istanbulosgblistesi.com/osgb-category/anadolu-yakasi-osgb-firmalari/kartal-osgb-firmalari/ | 18 |
| Kağıthane | https://www.istanbulosgblistesi.com/osgb-category/avrupa-yakasi-osgb-firmalari/kagithane-osgb-firmalari/ | 5 |
| Küçükçekmece | https://www.istanbulosgblistesi.com/osgb-category/avrupa-yakasi-osgb-firmalari/kucukcekmece-osgb-firmalari/ | 4 |
| Maltepe | https://www.istanbulosgblistesi.com/osgb-category/anadolu-yakasi-osgb-firmalari/maltepe-osgb-firmalari/ | 29 |
| Pendik | https://www.istanbulosgblistesi.com/osgb-category/anadolu-yakasi-osgb-firmalari/pendik-osgb-firmalari/ | 26 |
| Sancaktepe | https://www.istanbulosgblistesi.com/osgb-category/anadolu-yakasi-osgb-firmalari/sancaktepe-osgb-firmalari/ | 6 |
| Tuzla | https://www.istanbulosgblistesi.com/osgb-category/anadolu-yakasi-osgb-firmalari/tuzla-osgb-firmalari/ | 29 |
| Zeytinburnu | https://www.istanbulosgblistesi.com/osgb-category/avrupa-yakasi-osgb-firmalari/zeytinburnu-osgb-firmalari/ | 12 |
| Çekmeköy | https://www.istanbulosgblistesi.com/osgb-category/anadolu-yakasi-osgb-firmalari/cekmekoy-osgb-firmalari/ | 8 |
| Ümraniye | https://www.istanbulosgblistesi.com/osgb-category/anadolu-yakasi-osgb-firmalari/umraniye-osgb-firmalari/ | 25 |
| Üsküdar | https://www.istanbulosgblistesi.com/osgb-category/anadolu-yakasi-osgb-firmalari/uskudar-osgb-firmalari/ | 10 |
| Şişli | https://www.istanbulosgblistesi.com/osgb-category/avrupa-yakasi-osgb-firmalari/sisli-osgb-firmalari/ | 13 |
| Anadolu Yakası (ilçe belirtilmemiş) | https://www.istanbulosgblistesi.com/osgb-category/anadolu-yakasi-osgb-firmalari/ | 1 |
| Avrupa Yakası (ilçe belirtilmemiş) | https://www.istanbulosgblistesi.com/osgb-category/avrupa-yakasi-osgb-firmalari/ | 16 |', 'procedure', 'list', '1.1',
   0, 1101, '6d0abb46e437ef5752f339708e256ac63a528d18036562bdd31227c991413e1c'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'ornekler/ISTANBUL-OSGB-LISTE.md', '§1.2',
   '1.2 Resmî listeye ulaşma denemeleri — SONUÇ: ULAŞILAMADI', 'Görev gereği resmî ÇSGB / İSG-KATİP listesi hedeflendi. Denenen adresler ve neden olmadığı:

| Denenen URL | Sonuç |
|---|---|
| https://www.csgb.gov.tr/isggm/tr/ısg-hizmetleri/ısg-hizmetleri/ | Sayfa açıldı; **yetkilendirilmiş OSGB listesi yok**. Sadece "OSGB Başvuru Rehberi" PDF''i var (csgb.gov.tr/Media/fquimfj1/...). |
| https://isgkatip.csgb.gov.tr/ | Erişilemedi (robots.txt çekimi zaman aşımı). İSG-KATİP zaten **e-Devlet girişi** ister; yetkilendirilmiş kuruluş listesi kamuya açık bir dosya olarak yayınlanmıyor. |
| https://www.csgb.gov.tr/isggm/istatistikler/ | **HTTP 404** — böyle bir sayfa yok. |
| https://turkiyeosgbplatformu.com/osgb-firmalari/istanbul-asya | Erişilemedi (robots.txt çekimi zaman aşımı). Doğrudan `curl` denendi → **egress politikası 403** verdi. |
| https://www.osgb.org.tr/ (OSGBDER) | Dernekte **kamuya açık üye listesi bulunamadı**; sitede yalnızca "Üyelik Başvuru" sayfası var. |
| https://www.osgblistesi.net/?pnum=83 | Açıldı ama **e-posta ve web sitesi sütunu yok** (sadece ad/adres/telefon) → hedef için yetersiz, kullanılmadı. |

**Sonuç:** ÇSGB yetkilendirilmiş OSGB listesi bu ortamdan makine ile alınamadı. Liste, **ikincil ticari dizinden**
çıkarıldı ve aşağıdaki doğrulama adımlarından geçirildi. Resmî listeye erişim için e-Devlet kimliğiyle İSG-KATİP
girişi veya Bakanlığa yazılı **bilgi edinme başvurusu (CİMER)** gerekir — bu, listeyi tamamlamanın kesin yoludur.', 'procedure', 'list', '1.2',
   0, 394, 'eb88d1b490c71d0469f881e615a3dfd1f9087a3930a14bf2f2ead4089bf599aa'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'ornekler/ISTANBUL-OSGB-LISTE.md', '§1.3',
   '1.3 Uygulanan doğrulama', '1. **DNS canlılık kontrolü (31.07.2026):** listedeki **355 alan adının tamamı** hem apex hem `www` olarak sorgulandı
   (3–4 tekrar, geçici hatalar ayrıştırıldı). Çözülmeyen alan adı = ölü site → **ELE**.
   Bulgu bağımsız olarak teyit edildi: WebFetch de aynı alan adları için `Name or service not known` döndü.
2. **Örneklem kaynak-dışı doğrulama:** 4 firma kendi web sitesinden karşılaştırıldı (§5.2).
3. **KVKK filtresi:** kişi adı içeren e-postalar (`ad.soyad@`, `ad@`) **listeye alınmadı** —
   teklif §9.4 kural 2 gereği yalnızca kurumsal/genel posta kutusu toplandı.

---', 'procedure', 'list', '1.3',
   0, 161, '8472dbdffdb49e6f20f7bc905774cbd8db3e7eb8b1262869efcbaeab65a054b3'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'ornekler/ISTANBUL-OSGB-LISTE.md', '§2',
   '2. ANA TABLO — AKTİF HEDEFLER (256 firma)', '| # | Firma adı | İlçe | Web sitesi | Genel e-posta | Telefon | Yetki belge no | Not |
|---|---|---|---|---|---|---|---|
| 1 | ADOK ORTAK SAĞLIK GÜVENLİK BİRİMİ EĞİTİM DANIŞMANLIK MÜHENDİSLİK TİCARET LİMİTED ŞİRKETİ | Ataşehir | www.adok-isg.com | info@adok-isg.com | 0 850 515 07 69 | — |  |
| 2 | ANADOLU SAYGI ORTAK SAĞLIK VE GÜVENLİK BİRİMİ SAĞLIK HİZMETLERİ TİC. LTD. ŞTİ. | Ataşehir | www.anadolusaygiosgb.com | bilgi@anadolusaygiosgb.com | 0 216 577 10 20 | — |  |
| 3 | ANALİST İSG EĞİTİM SAĞLIK DANIŞMANLIK HİZMETLERİ LTD. ŞTİ. | Ataşehir | www.analistisg.com | info@analistisg.com | 0 216 574 60 27 | — |  |
| 4 | ATA ŞEHİR ORTAK SAĞLIK GÜVENLİK BİRİMİ VE TİCARET A.Ş. | Ataşehir |  | info@atasehirosgb.com.tr | 0 216 572 32 32 | — |  |
| 5 | DENİZ ORTAK SAĞLIK VE GÜVENLİK HİZMETLERİ TİCARET ANONİM ŞİRKETİ | Ataşehir | www.denizosgb.com.tr | info@denizosgb.com.tr | 0 216 470 49 46 | — |  |
| 6 | DERİN OSGB ÇEVRE VE ENERJİ TİCARET LİMİTED ŞİRKETİ | Ataşehir | www.derinosgb.com | info@derinosgb.com | 0 216 577 61 16 | — |  |
| 7 | DÖNÜŞEN ADAM ORTAK SAĞLIK GÜVENLİK BİRİMİ HİZMETLERİ LTD. ŞTİ. | Ataşehir | www.donusenadam.com.tr | info@donusenadam.com.tr | 0 216 368 72 20 | — |  |
| 8 | GLC GÜLAY LEVENT CANGRUP SAĞLIK GÜVENLİK ÇEVRE ANONİM ŞİRKETİ | Ataşehir | www.glcgrup.com | info@glcgrup.com | 0 216 469 31 31 | — |  |
| 9 | GÖZTEPE METRO İŞ SAĞLIĞI VE GÜVENLİĞİ EĞİTİM DANIŞMANLIK HİZMETLERİ SANAYİ VE TİC. LTD. ŞTİ. | Ataşehir | www.goztepemetroosgb.com | info@goztepemetroosgb.com | 0 216 256 60 70 | — |  |
| 10 | KARAR İŞ SAĞLIĞI VE GÜVENLİĞİ TİCARET LİMİTED ŞİRKETİ | Ataşehir |  |  | 0 216 576 64 44 | — | Kurumsal e-posta kaynakta bulunamadı — tahmin edilmedi. |
| 11 | LİDER ORTAK SAĞLIK GÜVENLİK BİRİMİ SANAYİ TİCARET LİMİTED ŞİRKETİ | Ataşehir | www.liderosgb.com | info@liderosgb.com | 0 216 632 86 32 | — |  |
| 12 | MARTI AKADEMİ ORTAK SAĞLIK GÜVENLİK BİRİMİ ANONİM ŞİRKETİ | Ataşehir | www.martiisguvenligi.com.tr | info@martiisguvenligi.com.tr | 0 216 456 57 57 | — |  |
| 13 | MOMENTUM İŞ SAĞLIĞI VE İŞ GÜVENLİĞİ MÜHENDİSLİK ÇEVRE ÖLÇÜM LABORATUVAR EĞİTİM DANIŞMANLIK SAĞLIK HİZMETLERİ TİC. LTD. ŞTİ. | Ataşehir | www.momentumosgb.com | info@momentumosgb.com | 0 216 572 01 71 | — |  |
| 14 | NAR ORTAK SAĞLIK GÜVENLİK BİRİMİ VE MÜHENDİSLİK EĞİTİM DAN. SAN. VE TİC. LTD. ŞTİ. | Ataşehir | www.narosgb.com.tr | info@narosgb.com.tr | 0 216 574 62 77 | — |  |
| 15 | NEHİR İŞ SAĞLIĞI VE GÜVENLİĞİ EĞİTİM DANIŞMANLIK HİZMETLERİ TİC. LTD. ŞTİ. | Ataşehir | www.nehirosgb.com | info@nehirosgb.com | 0 216 576 68 58 | — |  |
| 16 | RİSK KONTROL YÖNETİM İŞ SAĞLIĞI VE GÜVENLİĞİ HİZMETLERİ A.Ş. | Ataşehir | www.riskonyonetim.com | info@riskonyonetim.com | 0 216 688 90 34 | — |  |
| 17 | SEM ORTAK SAĞLIK VE GÜVENLİK BİRİMİ EĞİTİM DANIŞMANLIK HİZMETLERİ TİC. LTD. ŞTİ. | Ataşehir | www.semosgb.com | info@semosgb.com | 0 216 315 13 18 | — |  |
| 18 | TEKSEN ORTAK SAĞLIK GÜVENLİK BİRİMİ ANONİM ŞİRKETİ | Ataşehir | www.teksenosgb.com | info@teksenosgb.com | 0 216 575 58 70 | — |  |
| 19 | YENİ METROPOL İŞ GÜVENLİĞİ ÇEVRE EĞİTİM VE DAN. TİC. LTD. ŞTİ. | Ataşehir | www.metropolisguvenligi.net | info@metropolisguvenligi.net | 0 216 575 84 50 | — |  |
| 20 | ÖZDEN ORTAK SAĞLIK GÜVENLİK BİRİMİ TİCARET ANONİM ŞİRKETİ | Ataşehir | www.ozdenosgb.com | bilgi@ozdenosgb.com | 0 216 612 33 60 | — |  |
| 21 | ÖZNE AKADEMİ ORTAK SAĞLIK VE GÜVENLİK BİRİMİ ANONİM ŞİRKETİ | Ataşehir | www.ozneakademi.com.tr | info@ozneakademi.com.tr | 0 216 410 67 67 | — |  |
| 22 | ÜTOPYA İŞ SAĞLIĞI VE GÜVENLİĞİ EĞİTİM DANIŞMANLIK HİZMETLERİ SAN. TİC. LTD. ŞTİ. | Ataşehir | www.isteutopyaisg.com | info@isteutopyaisg.com | 0 216 317 75 06 | — |  |
| 23 | İKON ORTAK SAĞL. GÜV. BİRİMİ. TİC. LTD. ŞTİ. | Ataşehir | www.ikonosgb.com.tr | info@ikonosgb.com.tr | 0 216 315 18 00 | — |  |
| 24 | AVRUPA BİR ORTAK SAĞLIK GÜVENLİK BİRİMİ SANAYİ VE TİCARET LİMİTED ŞİRKETİ | Avcılar | www.avrupabir.com.tr | info@avrupabir.com.tr | 0 850 259 44 55 | — |  |
| 25 | GÜNEŞLİ SAĞLIK AKADEMİ EĞİTİM DANIŞMANLIK ORTAK SAĞLIK GÜVENLİK BİRİMİ VE MÜHENDİSLİK HİZMET. A.Ş. | Avcılar | www.gunesliakademi.com | info@gunesliakademi.com | 0 212 495 13 13 | — |  |
| 26 | AKTİF DENEYİM İŞ SAĞLIĞI VE GÜVENLİĞİ LİMİTED ŞİRKETİ | Bahçelievler | www.akdenosgb.com.tr | info@akdenosgb.com.tr | 0 212 603 32 09 | — |  |
| 27 | CURE ORTAK SAĞLIK GÜVENLİK BİRİMİ VE İSTİHDAM HİZMETLERİ ANONİM ŞİRKETİ | Bahçelievler | www.cure.com.tr |  | 0 212 441 09 00 | — | DNS kontrolü belirsiz — gönderim öncesi elle doğrula. Kurumsal e-posta kaynakta bulunamadı — tahmin edilmedi. |
| 28 | ERAT İŞ SAĞLIĞI VE GÜVENLİĞİ DENETİM EĞİTİM DANIŞMANLIK TİC. LTD. ŞTİ. | Bahçelievler | www.eratosgb.com.tr | info@eratosgb.com.tr | 0 212 639 39 01 | — |  |
| 29 | KABİN ORTAK SAĞLIK GÜVENLİK BİRİMİ VE EĞİTİM HİZMETLERİ SAN. TİC. LTD. ŞTİ. | Bahçelievler | www.kabinosgb.com | info@kabinosgb.com | 0 212 452 00 66 | — |  |
| 30 | KOLLEKTİF İŞ GÜVENLİĞİ EĞİTİM VE DANIŞMANLIK LTD. ŞTİ. | Bahçelievler | www.kollektifisguvenligi.com | info@kollektifisguvenligi.com | 0 212 603 02 26 | — |  |
| 31 | REFORM İŞ SAĞLIĞI VE GÜVENLİĞİ LİMİTED ŞİRKETİ | Bahçelievler | www.reformosgb.com.tr | info@reformosgb.com.tr | 0 850 209 55 22 | — |  |
| 32 | SİZE ÖZEL İŞ SAĞLIĞI VE GÜVENLİĞİ TİCARET LİMİTED ŞİRKETİ | Bahçelievler | www.sizeozelosgb.com | info@sizeozelosgb.com | 0 212 551 85 58 | — |  |
| 33 | AYCAN ORTAK SAĞLIK GÜVENLİK BİRİMİ EĞİTİM VE DANIŞMANLIK LİMİTED ŞİRKETİ | Bayrampaşa | www.aycanosgb.com | info@aycanosgb.com |  | — |  |
| 34 | ENSATURK MÜHENDİSLİK DENETİM SANAYİ VE TİCARET LİMİTED ŞİRKETİ | Bayrampaşa | www.ensaturk.com | info@ensaturk.com | 0 212 544 36 72 | — |  |
| 35 | DÜNYA OSGB KİŞİSEL KOR. DON. SAĞ. VE EĞ. HİZ. DAN. TİC. A.Ş. | Bağcılar | www.dunyaosgb.com.tr | info@dunyaosgb.com.tr | 0 212 655 66 84 | — |  |
| 36 | HİZMET İŞ SAĞLIĞI VE GÜVEN. DEN. EĞİT. DANIŞ. MÜH. TİC. LTD. ŞTİ. | Bağcılar | www.hizmetosgb.com | info@hizmetosgb.com | 0 212 610 81 73 | — |  |
| 37 | MERKEZ İŞ SAĞLIĞI VE GÜVENLİĞİ HİZMETLERİ TİC. LTD. ŞTİ. | Bağcılar | www.merkezosgb.com | info@merkezosgb.com | 0 212 629 09 12 | — |  |
| 38 | ÇÖZER İŞ SAĞLIĞI VE GÜVENLİĞİ HİZMETLERİ MÜHENDİSLİK VE EĞİTİM LTD. ŞTİ. | Bağcılar | www.cozerosgb.com | info@cozerosgb.com | 0 212 777 57 35 | — |  |
| 39 | ALKA ORTAK SAĞLIK GÜVENLİK BİRİMİ TİCARET LİMİTED ŞİRKETİ | Başakşehir | www.alkaosgb.com | info@alkaosgb.com | 0 212 671 70 03 | — |  |
| 40 | ANALİTİK YAŞAM GRUBU SAĞLIK EĞİTİM DANIŞMANLIK SAN. TİC. LTD. ŞTİ. | Başakşehir | www.aygosgb.com | info@aygosgb.com | 0 212 500 04 40 | — |  |
| 41 | ASİL İŞ SAĞLIĞI VE GÜVENLİĞİ HİZ. EĞİTİM. DAN. TİC. A.Ş. | Başakşehir | www.asilosgb.com | info@asilosgb.com | 0 212 670 33 77 | — |  |
| 42 | BÜYÜKŞEHİR ORTAK SAĞ. İŞ GÜV. DAN. EĞ. VE MÜH. HİZ. SAN. TİC. LTD. ŞTİ. | Başakşehir | www.buyuksehirosgb.com.tr | info@buyuksehirosgb.com.tr | 0 212 671 19 68 | — |  |
| 43 | DENGE OSGB DANIŞMANLIK HİZMETLERİ SANAYİ VE TİCARET LİMİTED ŞİRKETİ | Başakşehir | www.dengeosgb.com | info@dengeosgb.com | 0 212 671 50 22 | — |  |
| 44 | ERYILMAZ GROUP İŞ SAĞLIĞI VE GÜVENLİĞİ DANIŞMANLIK HİZMETLERİ A.Ş. | Başakşehir | www.eryilmazgroup.com.tr | info@eryilmazgroup.com.tr | 0 212 424 06 06 | — |  |
| 45 | GELİŞİM ORTAK SAĞLIK GÜVENLİK BİRİMİ TİC. LTD. ŞTİ. | Başakşehir | www.gelisimosgb.com.tr | satis@gelisimosgb.com.tr | 0 850 302 44 02 | — |  |
| 46 | KALE ORTAK SAĞLIK GÜVENLİK BİRİMİ LİMİTED ŞİRKETİ | Başakşehir | www.kaleosgb.com.tr | info@kaleosgb.com.tr | 0 212 485 80 80 | — |  |
| 47 | KENDİ OSGB MÜHENDİSLİK VE DANIŞ. HİZM. SAN. VE TİC. A.Ş. | Başakşehir | www.kendiosgb.com | info@kendiosgb.com | 0 212 671 36 34 | — |  |
| 48 | KONİ MÜHENDİSLİK İŞ SAĞLIĞI VE GÜVENLİĞİ LİMİTED ŞİRKETİ | Başakşehir | www.koniosgb.com | info@koniosgb.com | 0 212 671 81 61 | — |  |
| 49 | LOKMAN ÖZEL SAĞLIK HİZMET. SAN. VE TİC. LTD. ŞTİ. | Başakşehir | www.lokmansaglik.com |  | 0 212 672 60 36 | — | Kurumsal e-posta kaynakta bulunamadı — tahmin edilmedi. |
| 50 | NAS GRUP ÇEVRE VE İŞ GÜV. DAN. MÜH. HİZM. LTD. ŞTİ. | Başakşehir | www.nasgrup.net | info@nasgrup.net | 0 212 671 79 57 | — |  |
| 51 | O MEGA İŞ GÜVENLİĞİ VE DANIŞMANLIK HİZMETLERİ LİMİTED ŞİRKETİ | Başakşehir | www.omegaosgb.com | info@omegaosgb.com | 0 212 671 13 20 | — |  |
| 52 | ONAY ORTAK İŞ SAĞLIĞI VE GÜV. BİR. EĞİT. VE DAN. HİZ. TİC. LTD. ŞTİ. | Başakşehir | www.onayosgb.com | info@onayosgb.com | 0 212 687 78 78 | — |  |
| 53 | SARIYER ORTAK İŞ SAĞLIĞI VE GÜVENLİĞİ LİMİTED ŞİRKETİ | Başakşehir | www.sariyerosgb.com.tr | info@sariyerosgb.com.tr | 0 212 549 10 59 | — |  |
| 54 | TAN İŞ SAĞLIĞI VE GÜVENLİĞİ İNŞAAT TİCARET LİMİTED ŞİRKETİ | Başakşehir | www.tanosgb.com | bilgi@tanosgb.com | 0 212 549 08 32 | — |  |
| 55 | TORAMAN İŞ SAĞLIĞI VE GÜVENLİĞİ DANIŞMANLIK EĞİTİM MÜHENDİSLİK HİZMETLERİ A.Ş. | Başakşehir | www.toramanosgb.com | info@toramanosgb.com | 0 212 671 70 10 | — |  |
| 56 | YENİ HAYAT İŞ SAĞLIĞI VE GÜVENLİĞİ HİZM. TİC. LTD. ŞTİ. | Başakşehir | www.yenihayatosgb.com | info@yenihayatosgb.com | 0 212 549 29 39 | — |  |
| 57 | ZİYA ORTAK SAĞLIK GÜVENLİK BİRİMİ SANAYİ VE TİCARET LİMİTED ŞİRKETİ | Başakşehir | www.ziyaosgb.com | info@ziyaosgb.com | 0 212 486 06 78 | — |  |
| 58 | ÇALIŞKAN ORTAK SAĞLIK GÜVENLİK BİRİMİ TİCARET LİMİTED ŞİRKETİ | Başakşehir | www.caliskanosgb.com.tr | info@caliskanosgb.com.tr | 0 212 549 22 37 | — |  |
| 59 | ÇELEBİ SAĞLIK VE GÜVENLİK BİRİMLERİ SANAYİ VE TİCARET ANONİM ŞİRKETİ | Başakşehir | www.celebisaglik.com.tr | info@celebisaglik.com.tr | 0 212 615 89 89 | — |  |
| 60 | İSTANBUL HEDEF İŞ YERİ HEKİMLİĞİ VE GÜVENLİĞİ LİMİTED ŞİRKETİ | Başakşehir | www.hedefosgb.com.tr | info@hedefosgb.com.tr | 0 212 230 00 67 | — |  |
| 61 | İSTANBULLU ORTAK SAĞLIK GÜVENLİK BİRİMİ LİMİTED ŞİRKETİ | Başakşehir | www.istanbulluosgb.com.tr |  | 0 212 549 23 50 | — | Kurumsal e-posta kaynakta bulunamadı — tahmin edilmedi. |
| 62 | İŞİNİZE SAĞLIK ORTAK SAĞLIK GÜVENLİK BİRİMİ SANAYİ VE TİCARET LTD. ŞTİ. | Başakşehir | www.isinizesaglik.com.tr | info@isinizesaglik.com.tr | 0 212 588 11 12 | — |  |
| 63 | ATACAN İŞ SAĞLIĞI VE İŞ GÜV. EĞ. DAN. MÜH. LİMİTED ŞİRKETİ | Beylikdüzü | www.atacanosgb.com | info@atacanosgb.com | 0 212 422 83 84 | — | www kaydı yok, apex çözülüyor. |
| 64 | AZİM İŞ SAĞLIĞI VE GÜVENLİĞİ HİZM. TİC. LTD. ŞTİ. | Beylikdüzü | www.azimosgb.com.tr | info@azimosgb.com | 0 212 407 05 80 | — | E-posta alan adı (azimosgb.com) site alan adından (azimosgb.com.tr) farklı. |
| 65 | BİRLİK İŞ GÜVENLİĞİ EĞİTİM DAN. UZM. GIDA PAZ. LTD. ŞTİ. | Beylikdüzü | www.birlikosgb.com | info@birlikosgb.com | 0 212 876 98 78 | — |  |
| 66 | EVREN İŞ GÜVENLİĞİ EĞİTİM SAĞLIK MÜH. VE DANIŞ. LTD. ŞTİ. | Beylikdüzü | www.evrenosgb.com | info@evrenosgb.com | 0 212 856 25 65 | — |  |
| 67 | FORUM İŞ SAĞLIĞI VE GÜVENLİĞİ HİZMETLERİ LTD. ŞTİ. | Beylikdüzü | www.forumosgb.com | info@forumosgb.com | 0 212 422 19 19 | — |  |
| 68 | GONCA SAĞLIK HİZMETLERİ MEDİKAL İNŞ. TEMZ. VE NAK. SAN. VE TİC. LTD. ŞTİ. | Beylikdüzü | www.goncaosgb.com | info@goncaosgb.com | 0 212 876 77 66 | — |  |
| 69 | KAVİ DANIŞMANLIK SANAYİ VE TİCARET LİMİTED ŞİRKETİ | Beylikdüzü | www.kavidanismanlik.com | bilgi@kavidanismanlik.com | 0 212 875 34 63 | — |  |
| 70 | MAHİR KALİTE EĞİTİM DANIŞMANLIK VE TEST HİZMETLERİ TİCARET LİMİTED ŞİRKETİ | Beylikdüzü | www.mahirosgb.com | info@mahirosgb.com | 0 212 876 11 12 | — |  |
| 71 | PERSPEKTİF İŞ SAĞLIĞI VE GÜVENLİĞİ EĞİTİM DANIŞMANLIK SANAYİ VE TİCARET LTD. ŞTİ. | Beylikdüzü | www.perspektifosgb.com | info@perspektifosgb.com | 0 212 422 10 06 | — |  |
| 72 | REHBER ORTAK SAĞLIK GÜVENLİK BİRİMİ TİC. LTD. ŞTİ. | Beylikdüzü | www.rehberosgb.com | info@rehberosgb.com | 0 212 879 08 23 | — |  |
| 73 | TAM ÇÖZÜM GÖZETİM DENETİM EĞİTİM İŞ SAĞLIĞI GÜVENLİĞİ TEKNİK HİZMETLER SAN. VE TİC. A.Ş. | Beylikdüzü | www.tam-cozum.com | info@tam-cozum.com | 0 212 422 06 17 | — |  |
| 74 | YETKİ İŞ SAĞLIĞI GÜV. VE DAN. HİZ. A.Ş. | Beylikdüzü | www.yetkiosgb.com | info@yetkiosgb.com | 0 212 422 92 14 | — |  |
| 75 | ÖNCE İŞ SAĞLIĞI VE GÜVENLİĞİ TİCARET LİMİTED ŞİRKETİ | Beylikdüzü | www.onceosgb.com | info@onceosgb.com | 0 212 563 77 38 | — |  |
| 76 | İSTANBUL BİLGE İŞ GÜVENLİĞİ DANIŞMANLIK VE MÜH. LTD. ŞTİ. | Beylikdüzü | www.bilgeisguvenligi.com | info@bilgeisguvenligi.com | 0 212 854 31 18 | — |  |
| 77 | İSTANBUL DİNAMİK ORTAK SAĞLIK GÜVENLİK BİRİMİ SANAYİ VE TİCARET LTD. ŞTİ. | Beylikdüzü | www.istanbuldinamik.com | bilgi@istanbuldinamik.com | 0 212 871 15 05 | — |  |
| 78 | İSTANBUL KUZEY ORTAK SAĞLIK VE GÜVENLİK ANONİM ŞİRKETİ | Beylikdüzü | www.kuzeysaglik.com | info@kuzeysaglik.com | 0 212 873 73 23 | — |  |
| 79 | YARDIMCILAR SAĞLIK EĞİTİM DANIŞMANLIK HİZMETLERİ SANAYİ VE TİCARET A.Ş. | Beşiktaş | www.yardimcilarosgb.com | info@yardimcilarosgb.com | 444 41 62 | — | 444''lü çağrı merkezi hattı — ölçek büyük olabilir, teyit et. |
| 80 | KÜRESEL ORTAK SAĞLIK GÜVENLİK BİRİMİ İŞ SAĞLIĞI GÜVENLİĞİ ÇEVRE DAN. İNŞ. SAN. VE TİC. LTD. ŞTİ. | Esenler | www.kureselosgb.com | info@kureselosgb.com | 0 212 436 96 73 | — |  |
| 81 | AKVA OSGB MÜHENDİSLİK TEKSTİL SANAYİ VE TİCARET LİMİTED ŞİRKETİ | Esenyurt | www.akvaosgb.com.tr | info@akvaosgb.com.tr | 0 212 596 32 33 | — |  |
| 82 | ASLIM OSGB İŞ SAĞLIĞI VE GÜVENLİĞİ HİZMETLERİ DENETİM DANIŞMANLIK LTD. ŞTİ. | Esenyurt | www.aslimosgb.com.tr | bilgi@aslimosgb.com.tr | 0 212 596 91 91 | — |  |
| 83 | BOĞAZİÇİ ORTAK SAĞLIK GÜVENLİK BİRİMİ EĞİTİM VE DANIŞMANLIK TİC. LTD. ŞTİ. | Esenyurt | www.bogaziciosgb.com.tr | info@bogaziciosgb.com.tr | 0 212 854 34 72 | — |  |
| 84 | BOĞAZİÇİ İŞ SAĞLIĞI VE GÜVENLİĞİ EĞİTİM SAĞLIK DANIŞMANLIK MÜHENDİSLİK SAN. TİC. LTD. ŞTİ. | Esenyurt | www.bogaziciosgb.net | info@bogaziciosgb.net | 0 212 689 90 17 | — |  |
| 85 | BULUT ORTAK SAĞLIK GÜVENLİK BİRİMİ İŞ SAĞLIĞI VE GÜVENLİĞİ HİZ. TİC. LTD. ŞTİ. | Esenyurt | www.bulutosgb.com | info@bulutosgb.com | 444 1 853 | — | 444''lü çağrı merkezi hattı — ölçek büyük olabilir, teyit et. |
| 86 | DOĞA İŞ GÜVENLİĞİ SAĞLIK VE EĞİTİM HİZM. LTD. ŞTİ. | Esenyurt | www.dogaosgb.com | info@dogaosgb.com | 0 212 886 30 86 | — |  |
| 87 | EFOR OSGB ORTAK SAĞLIK VE GÜVENLİK BİRİMİ TİCARET LTD. ŞTİ. | Esenyurt | www.eforosgb.com.tr | info@eforosgb.com.tr | 0 212 610 10 24 | — |  |
| 88 | EMİN İŞ SAĞLIĞI VE GÜVENLİĞİ EĞİTİM DANIŞMANLIK HİZMETLERİ LTD. ŞTİ. | Esenyurt | www.eminisg.com | info@eminisg.com | 0 212 450 60 43 | — |  |
| 89 | ERSEV ORTAK SAĞLIK GÜVENLİK BİRİMİ EĞİTİM DANIŞMANLIK TİC. A.Ş. | Esenyurt | www.ersevosgb.com | info@ersevosgb.com | 0 212 620 21 15 | — |  |
| 90 | GÖKÇE İŞ GÜVENLİĞİ VE SAĞLIK HİZMETLERİ İNŞAAT GIDA SANAYİ VE TİCARET LİMİTED ŞİRKETİ | Esenyurt | www.gokceisg.com | info@gokceisg.com | 0 212 853 22 38 | — |  |
| 91 | MAKRO İŞ SAĞLIĞI VE GÜVENLİĞİ HİZMETLERİ LİMİTED ŞİRKETİ | Esenyurt | www.makroisguvenligi.com |  | 0 212 450 09 99 | — | Kurumsal e-posta kaynakta bulunamadı — tahmin edilmedi. |
| 92 | PANORAMA OSGB İŞ SAĞLIĞI VE GÜVENLİĞİ EĞİTİM VE DAN. HİZ. LTD. ŞTİ. | Esenyurt |  |  | 0 212 853 01 65 | — | Kurumsal e-posta kaynakta bulunamadı — tahmin edilmedi. |
| 93 | TURUNCU İŞ SAĞLIĞI VE İŞ GÜVENLİĞİ HİZMETLERİ ANONİM ŞİRKETİ | Esenyurt | www.turuncuosgb.com | info@turuncuosgb.com | 0 212 886 72 27 | — |  |
| 94 | URAS İŞ SAĞLIĞI VE GÜVENLİĞİ HİZMETLERİ TİCARET LİMİTED ŞİRKETİ | Esenyurt | www.urasosgb.com.tr | info@urasosgb.com.tr | 0 212 486 26 44 | — |  |
| 95 | ÇÖZÜM MOBİL LABARATUAR SAĞLIK HİZM. SAN TİC. LTD. ŞTİ. | Esenyurt | www.cozummobil.com.tr | info@cozummobil.com.tr | 0 212 591 22 02 | — |  |
| 96 | ÇÖZÜM İSG İŞ SAĞLIĞI VE İŞ GÜVENLİĞİ HİZMETLERİ SAN. TİC. LTD. ŞTİ. | Esenyurt | www.cozumisg.com.tr | info@cozumisg.com.tr | 0 212 690 33 20 | — |  |
| 97 | ÜÇYILDIZ ORTAK SAĞLIK GÜVENLİK BİRİMİ LTD. ŞTİ. | Esenyurt | www.ucyildiz-osgb.com | info@ucyildiz-osgb.com | 0 212 699 69 04 | — |  |
| 98 | İNSANCA ORTAK SAĞLIK GÜVENLİK BİRİMİ SAĞ. VE EĞİT. TİC. LTD. ŞTİ. | Esenyurt | www.insancaosgb.com | bilgi@insancaosgb.com | 0 212 669 61 11 | — |  |
| 99 | İSTANBUL İŞ SAĞLIĞI MERKEZİ ORTAK SAĞLIK GÜVENLİK BİRİMİ LTD. ŞTİ. | Esenyurt | www.isemosgb.com.tr | info@isemosgb.com.tr | 0 212 596 39 09 | — |  |
| 100 | ŞİNASİ OYMAK İŞ GÜVENLİĞİ ÇEVRE EĞİTİM VE DANIŞMANLIK TİC. LTD. ŞTİ. | Esenyurt | www.sinasioymak.com | info@sinasioymak.com | 0 212 672 62 34 | — |  |
| 101 | ALFA TEK ORTAK SAĞLIK GÜVENLİK BİRİMİ HİZMETLERİ LTD. ŞTİ. | Fatih | www.alfatekcevre.com | info@alfatekcevre.com | 0 212 465 58 46 | — |  |
| 102 | ADA NUR ORTAK SAĞLIK GÜVENLİK BİRİMİ EĞİTİM VE DANIŞMANLIK HİZMETLERİ TİC. LTD. ŞTİ. | Gaziosmanpaşa | www.adanurosgb.com | info@adanurosgb.com | 0 212 545 01 95 | — |  |
| 103 | MONOMER İŞ SAĞLIĞI VE GÜVENLİĞİ HİZMETLERİ TİCARET LİMİTED ŞİRKETİ | Güngören | www.monomerosgb.com | info@monomerosgb.com | 0 212 643 64 36 | — |  |
| 104 | AIR CLINIC İŞ GÜVENLİĞİ HİZMETLERİ LİMİTED ŞİRKETİ | Kadıköy | www.airclinicosgb.com | bilgi@airclinic.com.tr | 444 42 66 | — | 444''lü çağrı merkezi hattı — ölçek büyük olabilir, teyit et. E-posta alan adı (airclinic.com.tr) site alan adından (airclinicosgb.com) farklı. |
| 105 | AKKAŞ ORTAK SAĞLIK GÜVENLİK BİRİMİ LTD. ŞTİ. | Kadıköy | www.akkasosgb.com | info@akkasosgb.com | 0 216 450 60 07 | — |  |
| 106 | ATEŞ İŞ SAĞLIĞI VE GÜVENLİĞİ HİZMETLERİ DANIŞMANLIK TİC. LTD. ŞTİ. | Kadıköy | www.atesosgb.com.tr | info@atesosgb.com.tr | 0 216 356 50 00 | — |  |
| 107 | BİLGECE İŞ GÜVENLİĞİ DANIŞMANLIK SAĞLIK GÜVENLİK EĞİTİM MÜHENDİSLİK TEKNİK SAN. VE TİC. LTD. ŞTİ. | Kadıköy | www.bilgeceosgb.com | info@bilgeceosgb.com | 0 216 450 55 00 | — |  |
| 108 | GÜVENSEN AKADEMİ ORTAK SAĞLIK GÜVENLİK BİRİMİ EĞİTİM DANIŞMANLIK LİMİTED ŞİRKETİ | Kadıköy |  |  | 0 533 409 25 18 | — | Kurumsal e-posta kaynakta bulunamadı — tahmin edilmedi. |
| 109 | KADIKÖY GELİŞİM TIP ORTAK SAĞLIK GÜVENLİK BİRİMİ SANAYİ VE TİCARET LTD. ŞTİ. | Kadıköy | www.gelisimtiposgb.com | info@gelisimtiposgb.com | 0 216 345 14 75 | — |  |
| 110 | KARAELMAS İŞ SAĞLIĞI VE İŞ GÜVENLİĞİ MERKEZİ İNŞAAT ÖZEL SAĞLIK EĞİTİM HİZMETLERİ SAN. TİC. A.Ş. | Kadıköy | www.karaelmasosgb.com | info@karaelmasosgb.com | 0 216 326 70 77 | — |  |
| 111 | KAYI OSGB İŞ SAĞLIĞI VE GÜVENLİĞİ LİMİTED ŞİRKETİ | Kadıköy | www.kayiosgb.net | info@kayiosgb.net | 0 216 452 64 40 | — |  |
| 112 | KORUYUCU ORTAK SAĞLIK VE GÜVENLİK BİRİMİ TİCARET LTD. ŞTİ. | Kadıköy | www.koruyucu.com.tr | bilgi@koruyucu.com.tr | 0 216 330 59 93 | — |  |
| 113 | PAPYON ORTAK SAĞLIK GÜVENLİK BİRİMLERİ EĞİTİM VE DANIŞMANLIK LTD. ŞTİ. | Kadıköy | www.papyonosgb.com.tr | info@papyonosgb.com.tr | 0 850 227 64 83 | — | DNS kontrolü belirsiz — gönderim öncesi elle doğrula. |
| 114 | SES AKADEMİ İŞ SAĞLIĞI GÜVENLİĞİ EĞİTİM VE DANIŞMANLIK İNŞAAT GIDA LTD. ŞTİ. | Kadıköy | www.sesakademi.com.tr | info@sesakademi.com.tr | 0 216 418 25 26 | — |  |
| 115 | TARDU MÜHENDİSLİK İŞ SAĞLIĞI VE GÜVENLİĞİ TİC. A.Ş. | Kadıköy | www.tarduosgb.com | info@tarduosgb.com | 0 216 450 69 00 | — |  |
| 116 | YALIN OSGB SAĞLIK EĞİTİM VE DANIŞMANLIK HİZ. TİC. LTD. ŞTİ. | Kadıköy | www.yalinosgb.com | info@yalinosgb.com | 0 545 350 23 47 | — |  |
| 117 | İSTANBUL AKADEMİ SAĞLIK GÜVENLİK EĞİTİM DANIŞMANLIK HİZMETLERİ LTD. ŞTİ. | Kadıköy | www.istanbulakademi.com.tr | info@istanbulakademi.com.tr | 0 212 549 41 89 | — |  |
| 118 | İSTANBUL ORTAK SAĞLIK GÜVENLİK BİRİMİ TİC. LTD. ŞTİ. | Kadıköy | www.istanbulosgb.com.tr | bilgi@istanbulosgb.com.tr | 0 216 622 58 65 | — |  |
| 119 | AKEL İŞ SAĞLIĞI VE GÜVENLİĞİ EĞİTİM MÜHENDİSLİK SAN. TİC. LTD. ŞTİ. | Kartal | www.akelisg.com | info@akelisg.com | 0 216 470 83 00 | — |  |
| 120 | ALFA 34 ORTAK SAĞLIK GÜVENLİK BİRİMİ EĞİTİM DANIŞMANLIK MEDİKAL MÜHENDİSLİK TURİZM İNŞAAT TAAHHÜT İTH. İHR. SAN. VE TİC. LTD. ŞTİ. | Kartal | www.alfa34.com.tr | info@alfa34.com.tr | 0 216 488 99 44 | — |  |
| 121 | BATI MOMENT İŞ SAĞLIĞI VE GÜVENLİĞİ HİZMETLERİ DANIŞMANLIK MÜHENDİSLİK VE TİCARET LİMİTED ŞİRKETİ | Kartal | www.batimoment.com | info@batimoment.com | 0 544 258 03 00 | — |  |
| 122 | BİZ İŞ SAĞLIĞI VE GÜVENLİĞİ HİZMETLERİ SANAYİ VE TİCARET LİMİTED ŞİRKETİ | Kartal | www.bizisg.com.tr | info@bizisg.com.tr | 0 216 594 19 94 | — |  |
| 123 | DELTA AKADEMİ ORTAK SAĞLIK GÜVENLİK BİRİMİ VE DAN. TİC. A.Ş. | Kartal | www.deltaakademi.com.tr | info@deltaakademi.com.tr | 0 216 417 78 78 | — | www kaydı yok, apex çözülüyor. |
| 124 | FENİX ORTAK SAĞLIK GÜVENLİK BİRİMİ VE TİCARET LİMİTED ŞİRKETİ | Kartal | www.fenixgroup.com.tr | info@fenixgroup.com.tr | 0 216 510 34 52 | — |  |
| 125 | KAPADOKYA İSTANBUL EĞİTİM MÜHENDİSLİK İŞ SAĞLIĞI VE GÜVENLİĞİ HİZMETLERİ TİC. LTD. ŞTİ. | Kartal | www.kapadokyadanismanlik.com | bilgi@kapadokyadanismanlik.com | 0 216 488 47 77 | — |  |
| 126 | KAYIKÇI ORTAK SAĞLIK GÜV. BİR. TURZ. EĞİT. İNŞ. SAN. TİC. LTD. ŞTİ. | Kartal | www.kayikciosgb.com.tr | bilgi@kayikciosgb.com.tr | 0 216 371 42 62 | — |  |
| 127 | NURAN DOĞAN MÜH. İŞ SAĞ. GÜV. HİZMETLERİ A.Ş. | Kartal | www.nurandogan.com |  | 0 216 332 12 01 | — | Kurumsal e-posta kaynakta bulunamadı — tahmin edilmedi. |
| 128 | YAPI AKADEMİ İŞ SAĞLIĞI VE GÜVENLİĞİ DANIŞMANLIK VE MESLEKİ EĞİTİM HİZMETLERİ TİC. LTD. ŞTİ. | Kartal | www.yapiakademi.com.tr | info@yapiakademi.com.tr | 0 216 306 92 74 | — |  |
| 129 | YENİ DERMAN İŞ SAĞLIĞI VE GÜVENLİĞİ EĞİTİM. DAN. HİZM. LTD. ŞTİ. | Kartal | www.yenidermanosgb.com | bilgi@yenidermanosgb.com | 0 216 306 54 60 | — |  |
| 130 | YILDIRIM İŞ SAĞLIĞI VE GÜVENLİĞİ EĞİTİM DANIŞMANLIK TARIM ÜRÜNLERİ VE HAYVANCILIK A.Ş. | Kartal | www.yildirimosgb.com.tr | info@yildirimosgb.com.tr | 0 216 389 59 76 | — |  |
| 131 | YOL OSGB İŞ SAĞLIĞI VE GÜVENLİĞİ DANIŞMANLIK TİCARET LİMİTED ŞİRKETİ | Kartal | www.yolosgb.com.tr |  | 0 216 353 97 07 | — | Kurumsal e-posta kaynakta bulunamadı — tahmin edilmedi. |
| 132 | ÜÇEL İŞ SAĞLIĞI VE GÜVENLİĞİ DANIŞMANLIK EĞİTİM HİZMETLERİ LİMİTED ŞİRKETİ | Kartal | www.ucelosgb.com | info@ucelosgb.com | 0 216 290 18 26 | — |  |
| 133 | AYKAN İŞ SAĞLIĞI VE GÜVENLİĞİ HİZ. TİC. LTD. ŞTİ. | Kağıthane | www.aykanosgb.com | info@aykanosgb.com | 0 212 294 85 16 | — |  |
| 134 | DİYALOG OSGB İŞ SAĞLIĞI VE GÜVENLİĞİ A.Ş. | Kağıthane | www.diyalogosgb.com | info@diyalogosgb.com | 0 212 284 66 87 | — |  |
| 135 | EKOGLOBAL İSG İŞ SAĞLIĞI GÜVENLİĞİ RİSK YÖNETİMİ HİZMETLERİ EĞ. MÜH. MÜŞ. SAN. VE TİC. LTD. ŞTİ. | Kağıthane | www.ekoglobalsaglik.com | info@ekoglobalisg.com | 0 212 230 66 36 | — | E-posta alan adı (ekoglobalisg.com) site alan adından (ekoglobalsaglik.com) farklı. |
| 136 | FIRTINA İŞ SAĞLIĞI VE GÜVENLİĞİ ÇEVRE DANIŞMANLIK EĞİTİM MALZEMELERİ SAN. VE TİC. LTD. ŞTİ. | Kağıthane | www.firtinaosgb.com.tr | info@firtinaosgb.com.tr | 0 212 230 54 97 | — |  |
| 137 | ALTI ÜÇ ÜÇ BİR İŞÇİ SAĞLIĞI İŞ GÜVENLİĞİ TEKNİK MUAYENE MÜHENDİSLİK VE DANIŞMANLIK HİZMETLERİ SAN. TİC. LTD. ŞTİ. | Küçükçekmece | www.6331-osgb.com |  | 0 212 549 20 47 | — | Kurumsal e-posta kaynakta bulunamadı — tahmin edilmedi. |
| 138 | DORUK RİSK YÖNETİMİ VE EĞİTİM HİZMETLERİ ANONİM ŞİRKETİ | Küçükçekmece | www.dorukrisk.com | bilgi@dorukrisk.com | 0 212 541 85 85 | — |  |
| 139 | İSTİKRAR ORTAK SAĞLIK GÜVENLİK BİRİMİ İTH. İHR. SAN. VE TİC. LTD. ŞTİ. | Küçükçekmece | www.istikrarosgb.com | info@istikrarosgb.com | 0 212 470 70 71 | — |  |
| 140 | ANADOLUM ORTAK SAĞLIK GÜVENLİK BİRİMİ İNŞAAT ENERJİ VE MADENCİLİK TİC. LTD. ŞTİ. | Maltepe | www.anadolumosgb.com | info@anadolumosgb.com | 0 216 577 72 62 | — |  |
| 141 | ARTI SAĞLIK ÇEVRE KALİTE DAN. EĞT. ORG. TİC. LTD. ŞTİ. | Maltepe | www.artidanismanlik.com.tr | osgb@artidanismanlik.com.tr | 0 216 340 17 03 | — |  |
| 142 | ATİK İŞ SAĞLIĞI VE GÜV. DEN. EĞ. DAN. MİM. VE MÜH. HİZ. TİC. LTD. ŞTİ. | Maltepe | www.atikosgb.com | info@atikosgb.com | 0 216 352 12 12 | — |  |
| 143 | BAŞAK İŞ SAĞLIĞI VE İŞ GÜV. HİZM. LTD. ŞTİ. | Maltepe | www.basakosgb.com | info@basakgrup.com | 0 216 371 88 45 | — | E-posta alan adı (basakgrup.com) site alan adından (basakosgb.com) farklı. |
| 144 | BAŞARIM ORTAK SAĞLIK GÜVENLİK BİRİMİ VE EĞİTİM HİZMETLERİ TİC. LTD. ŞTİ. | Maltepe | www.basarimosgb.com | info@basarimosgb.com | 0 216 441 70 77 | — |  |
| 145 | BİLEN İŞ SAĞLIĞI GÜVENLİĞİ VE ÇEVRE EĞİTİM DANIŞMANLIK DENETİM SAN. TİC. LTD. ŞTİ. | Maltepe | www.bilenosgb.com | info@bilenosgb.com | 0 216 442 41 06 | — |  |
| 146 | DETAY ENSTİTÜ İŞ SAĞLIĞI VE GÜVENLİĞİ A.Ş. | Maltepe | www.detayakademi.com | detay@detayakademi.com | 0 216 388 05 33 | — |  |
| 147 | DÖNÜŞÜM İŞ SAĞLIĞI VE GÜVENLİĞİ DANIŞMANLIK EĞİTİM YAZILIM MÜH. ORG. SAN. TİC. LTD. ŞTİ. | Maltepe | www.donusumisg.com | donusum@donusumisg.com | 0 216 368 91 16 | — |  |
| 148 | ENGİN İŞ GÜV. MÜH. VE İNŞ. TAAH. SAN. TİC. LTD. ŞTİ. | Maltepe | www.enginosgb.com | mail@enginosgb.com | 0 850 441 67 42 | — |  |
| 149 | FAVORİ İŞ SAĞLIĞI VE GÜVENLİĞİ HİZMETLERİ LİMİTED ŞİRKETİ | Maltepe | www.favoriosgb.com | info@favoriosgb.com | 0 216 572 54 25 | — |  |
| 150 | GRUPİSG İSTANBUL İŞ SAĞLIĞI VE İŞ GÜVENLİĞİ MERKEZİ LTD. ŞTİ. | Maltepe |  |  | 0 216 548 20 85 | — | Kurumsal e-posta kaynakta bulunamadı — tahmin edilmedi. |
| 151 | KARATAŞ ORTAK SAĞLIK VE GÜVENLİK BİRİMİ EĞİTİM DANIŞMANLIK TİC. LTD. ŞTİ. | Maltepe | www.karatasosgb.com | info@karatasosgb.com | 0 216 370 29 88 | — |  |
| 152 | KUZEYBATI ORTAK SAĞLIK GÜVENLİK BİRİMİ TİCARET LİMİTED ŞİRKETİ | Maltepe | www.kuzeybatiosgb.com | info@kuzeybatiosgb.com | 0 216 441 99 98 | — |  |
| 153 | MARMARA İSTANBUL ORTAK SAĞLIK GÜVENLİK BİRİMİ VE EĞİTİM HİZMETLERİ LTD. ŞTİ. | Maltepe | www.marmaraistanbulosgb.com | info@marmaraistanbulosgb.com | 0 216 315 15 99 | — |  |
| 154 | MAS İŞ SAĞLIĞI VE GÜVENLİĞİ HİZMETLERİ LİMİTED ŞİRKETİ | Maltepe | www.masosgb.istanbul | info@masosgb.istanbul | 0 531 612 29 12 | — |  |
| 155 | MERCAN ORTAK SAĞLIK GÜVENLİK BİRİMİ TİCARET LİMİTED ŞİRKETİ | Maltepe | www.mercanosgb.com | info@mercanosgb.com | 0 216 352 10 50 | — |  |
| 156 | NOVA RİSK YÖNETİMİ İŞ SAĞLIĞI VE GÜVENLİĞİ EĞİTİM DANIŞMANLIK HİZMETLERİ SAN. VE TİC. LTD. ŞTİ. | Maltepe | www.novaisguvenligi.com | info@novaisguvenligi.com | 0 216 352 50 44 | — |  |
| 157 | ORHAN ORTAK SAĞLIK VE GÜVENLİK BİRİMİ LİMİTED ŞİRKETİ | Maltepe | www.orhanosgb.com | info@orhanosgb.com | 0 216 688 14 84 | — |  |
| 158 | SERHAT OSGB İŞ SAĞLIĞI VE GÜVENLİĞİ LİMİTED ŞİRKETİ | Maltepe | www.serhatosgb.com |  | 0 216 441 96 94 | — | Kurumsal e-posta kaynakta bulunamadı — tahmin edilmedi. |
| 159 | SİMİN İŞ SAĞLIĞI VE GÜVENLİĞİ EĞİT. DANIŞ. TİC. LTD. ŞTİ. | Maltepe | www.simin.com.tr | simin@simin.com.tr | 0 216 519 83 12 | — |  |
| 160 | ZEN ORTAK SAĞLIK GÜVENLİK BİRİMİ VE TİCARET LİMİTED ŞİRKETİ | Maltepe | www.zenosgb.com | info@zenosgb.com | 0 216 441 44 64 | — |  |
| 161 | ÇİZGİ İŞ SAĞLIĞI VE GÜVENLİĞİ HİZ. TİC. LTD. ŞTİ. | Maltepe | www.cizgiosgb.com | info@cizgiosgb.com | 0 216 392 31 08 | — |  |
| 162 | İNKA ORTAK SAĞLIK VE GÜV. BİRİM TİC. LTD. ŞTİ. | Maltepe | www.inkaosgb.com | info@inkaosgb.com | 0 216 370 66 23 | — |  |
| 163 | AKADEMİ ORTAK SAĞLIK İŞ GÜVENLİĞİ İNŞAAT EĞİTİM TURİZM GIDA VE TİC. LTD. ŞTİ. | Pendik | www.akademiosgb.com.tr | info@akademiosgb.com.tr | 0 553 737 75 01 | — |  |
| 164 | ASİST OSGB İŞ SAĞLIĞI VE GÜVENLİĞİ EĞİTİM VE DAN. TİC. LTD. ŞTİ. | Pendik | www.asistosgb.com | info@asistosgb.com | 0 216 389 01 11 | — |  |
| 165 | BETA OSGB İŞ SAĞLIĞI VE GÜVENLİĞİ LİMİTED ŞİRKETİ | Pendik | www.betaosgb.com | info@betaosgb.com | 0 216 595 24 09 | — |  |
| 166 | EZGİ ORTAK SAĞLIK VE GÜVENLİK BİRİMLERİ EĞİTİM DANIŞMANLIK VE MEDİKAL PAZARLAMA TİC. LTD. ŞTİ. | Pendik | www.ezgiosgb.com | info@ezgiosgb.com | 0 216 646 40 55 | — |  |
| 167 | HARPUT ORTAK SAĞLIK GÜVENLİK BİRİMİ LİMİTED ŞİRKETİ | Pendik |  |  | 0 216 419 01 74 | — | Kurumsal e-posta kaynakta bulunamadı — tahmin edilmedi. |
| 168 | KAHRAMAN DANIŞMANLIK MÜH. İŞ SAĞL. VE GÜVEN. LTD. ŞTİ. | Pendik |  | kahramanosgb@gmail.com | 0 533 332 66 34 | — |  |
| 169 | MANSUR YURT ORTAK SAĞ. GÜV. BİRİM. HİZ. SAN. VE TİC. LTD. ŞTİ. | Pendik | www.myosgb.com | info@myosgb.com | 0 216 378 06 03 | — |  |
| 170 | MOBİL İŞ GÜVENLİĞİ VE SAĞLIK HİZMETLERİ TURİZM TİCARET LİMİTED ŞİRKETİ | Pendik | www.mobilosgb.com | info@mobilosgb.com | 0 216 378 44 55 | — |  |
| 171 | MODEL İŞ SAĞLIĞI VE GÜVENLİĞİ DANIŞMANLIK EĞİTİM MÜHENDİSLİK HİZMETLERİ LTD. ŞTİ. | Pendik | www.modelosgb.com | info@modelosgb.com | 0 216 378 30 11 | — |  |
| 172 | MODİS YAPI MİMARLIK MÜHENDİSLİK İNŞAAT SAĞLIK HİZMETLERİ NAKLİYE SAN. VE TİC. LTD. ŞTİ. | Pendik | www.is-saosgb.com | info@is-saosgb.com | 0 216 494 53 58 | — |  |
| 173 | NİDA OSGB İŞ SAĞLIĞI VE GÜVENLİĞİ HİZMETLERİ LİMİTED ŞİRKETİ | Pendik | www.nidaosgb.com.tr | info@nidaosgb.com.tr | 0 216 353 99 49 | — |  |
| 174 | SOYYILMAZ İŞ SAĞLIĞI VE GÜVENLİĞİ EĞİTİM DANIŞMANLIK HİZ. SAN. VE TİC. LTD. ŞTİ. | Pendik | www.soyyilmazosgb.com | info@soyyilmaz.com.tr | 0 850 480 48 50 | — | E-posta alan adı (soyyilmaz.com.tr) site alan adından (soyyilmazosgb.com) farklı. |
| 175 | SİNA OSGB İŞ SAĞLIĞI VE GÜVENLİĞİ HİZMETLERİ LTD. ŞTİ. | Pendik | www.sinaosgb.com.tr | info@sinaosgb.com.tr | 0 216 511 27 00 | — |  |
| 176 | VENÜS ORTAK SAĞLIK VE GÜVENLİK BİRİMLERİ EĞİTİM VE DANIŞMANLIK HİZMETLERİ TİC. LTD. ŞTİ. | Pendik | www.venusosgb.com | info@venusosgb.com | 0 216 595 15 99 | — |  |
| 177 | ÇEPER ORTAK SAĞLIK GÜVENLİK BİRİMİ EĞİTİM VE DANIŞMANLIK HİZ. LTD. ŞTİ. | Pendik | www.ceperosgb.com | info@ceperosgb.com | 0 216 482 15 09 | — |  |
| 178 | ÇÖZÜM MED İST. MOBİL SAĞLIK HİZMETLERİ TİCARET LTD. ŞTİ. | Pendik | www.cozummedmobilsaglik.com | bilgi@cozummed.com | 0 216 306 05 82 | — | E-posta alan adı (cozummed.com) site alan adından (cozummedmobilsaglik.com) farklı. |
| 179 | İSTANBUL OSGB İŞ SAĞLIĞI VE GÜVENLİĞİ DANIŞMANLIK LİMİTED ŞİRKETİ | Pendik | www.istanbulosgb.net | info@istanbulosgb.net | 0 216 392 08 88 | — |  |
| 180 | EKİPON İŞ SAĞLIĞI GÜVENLİĞİ HİZMETLERİ EĞİTİM SAĞLIK DANIŞMANLIK A.Ş. | Sancaktepe | www.ekipon.com | info@ekipon.com | 0 216 621 36 21 | — |  |
| 181 | HEDEF ORTAK SAĞLIK GÜVENLİK BİRİMİ VE İŞ GÜVENLİĞİ LİMİTED ŞİRKETİ | Sancaktepe | www.hedefisguvenligi.com.tr | hedef@hedefisguvenligi.com.tr | 0 216 365 00 25 | — |  |
| 182 | ÇAMLICA İŞ SAĞLIĞI VE GÜVENLİĞİ HİZMETLERİ LTD. ŞTİ. | Sancaktepe | www.camlicaosgb.com | info@camlicaosgb.com | 0 216 326 74 35 | — |  |
| 183 | ALFA ORTAK SAĞLIK GÜVENLİK BİRİMİ İŞ SAĞLIĞI VE GÜVENLİĞİ ÖZEL EĞİT. VE DAN. HİZM. SAN. VE TİC. LTD. ŞTİ. | Tuzla | www.alfaosgb.com.tr | info@alfaosgb.com.tr | 0 216 494 27 28 | — |  |
| 184 | ANADOLU YÖNETSEL DANIŞIM İŞ SAĞLIK VE GÜVENLİK HİZMETLERİ A.Ş. | Tuzla | www.anadoluisg.com | info@anadoluisg.com | 0 216 394 19 05 | — |  |
| 185 | BAŞAK ÇEVRE DENETLEME SAĞLIK EĞT. TEM. SAN. VE TİC. LTD. ŞTİ. | Tuzla | www.basakosgb.com.tr | info@basakisg.com | 0 216 494 19 23 | — | E-posta alan adı (basakisg.com) site alan adından (basakosgb.com.tr) farklı. |
| 186 | BİLGİLİ İŞ SAĞLIĞI VE GÜV. ÖZEL SAĞ. VE EĞİ. HİZM. TİC. LTD. ŞTİ. | Tuzla | www.bilgiliosgb.com | info@bilgiliosgb.com | 0 216 593 0 444 | — |  |
| 187 | DORUK ÇEVRE TEKNOLOJİLERİ İŞ SAĞLIĞI VE GÜVENLİĞİ HİZMETLERİ DENETİM DANIŞMANLIK MÜHENDİSLİK İNŞAAT LTD. ŞTİ. | Tuzla | www.dorukcevre.com.tr | bilgi@dorukcevre.com.tr | 0 216 593 31 61 | — |  |
| 188 | EGEMEN İŞ SAĞLIĞI VE GÜVENLİĞİ MÜHENDİSLİK EĞİTİM DANIŞMANLIK TAAH. TİC. LTD. ŞTİ. | Tuzla | www.egemenlimited.com.tr | info@egemenlimited.com.tr |  | — |  |
| 189 | ERK İŞ SAĞLIĞI GÜVENLİĞİ DAN. VE EĞİTİM HİZ. LTD. ŞTİ. | Tuzla | www.erkisg.com.tr | info@erkisg.com.tr | 0 216 394 11 66 | — |  |
| 190 | ERSA İŞ SAĞLIĞI VE İŞ GÜVENLİĞİ SAĞLIK HİZMETLERİ EĞİTİM ÇEVRE DANIŞMANLIK TİCARET LİMİTED ŞİRKETİ | Tuzla | www.ersaosgb.com | info@ersaosgb.com | 0 216 392 92 42 | — |  |
| 191 | ERVALP ORTAK SAĞLIK GÜVENLİK BİRİMİ VE TİCARET LİMİTED ŞİRKETİ | Tuzla | www.ervalposgb.com | info@ervalposgb.com |  | — |  |
| 192 | EYMEN İŞ GÜVENLİĞİ HİZMETLERİ LİMİTED ŞİRKETİ | Tuzla | www.eymenosgb.com | info@eymenosgb.com | 0 216 392 25 89 | — |  |
| 193 | KILAVUZ ORTAK SAĞLIK VE GÜVENLİK BİRİMİ A.Ş. | Tuzla | www.kilavuzosgb.com.tr | info@kilavuzosgb.com.tr | 0 216 304 00 71 | — |  |
| 194 | LİSA OSGB ORTAK SAĞLIK GÜVENLİK BİRİMİ İŞ SAĞLIĞI VE GÜVENLİĞİ A.Ş. | Tuzla | www.lisaosgb.com | info@lisaosgb.com | 0 216 423 00 03 | — |  |
| 195 | PERİTON İŞ SAĞLIĞI VE GÜVENLİĞİ A.Ş. | Tuzla | www.peritonosgb.com | info@peritonosgb.com | 0 216 394 28 04 | — |  |
| 196 | SANCAK ORTAK SAĞLIK VE GÜVENLİK BİRİMİ LİMİTED ŞİRKETİ | Tuzla | www.sancakosgb.com | info@sancakosgb.com | 0 216 493 91 11 | — |  |
| 197 | TEK OSGB ORTAK SAĞLIK GÜVENLİK BİRİMİ VE EĞİTİM HİZMETLERİ A.Ş. | Tuzla | www.tekosgb.com | info@tekosgb.com | 0 216 309 30 51 | — |  |
| 198 | TUZLA TEŞHİS VE TEDAVİ EĞT. VE İNŞ. SAN. TİC. LTD. ŞTİ. | Tuzla | www.tuzlaosgb.com.tr | info@tuzlaosgb.com | 0 216 701 20 44 | — | E-posta alan adı (tuzlaosgb.com) site alan adından (tuzlaosgb.com.tr) farklı. |
| 199 | YÖN İŞ SAĞLIĞI VE GÜVENLİĞİ DANIŞMANLIK EĞİTİM HİZMETLERİ SAN. VE TİC. LTD. ŞTİ. | Tuzla | www.yonisg.com.tr |  | 0 216 394 04 40 | — | Kurumsal e-posta kaynakta bulunamadı — tahmin edilmedi. |
| 200 | ZİNCİR ORTAK SAĞLIK GÜVENLİK BİRİMİ LİMİTED ŞİRKETİ | Tuzla | www.zincirosgb.com | info@zincirosgb.com |  | — |  |
| 201 | ÖNLEM EĞİTİM VE SAĞLIK HİZMETLERİ ANONİM ŞİRKETİ | Tuzla | www.onlemortaksaglik.com | info@onlemortaksaglik.com | 0 216 701 11 67 | — |  |
| 202 | İSGER MESLEKİ SAĞLIK GÜV. RİSK DEĞ. EĞİTİM DAN. HİZ. AKADEMİSİ A.Ş. | Tuzla |  |  | 0 216 494 05 00 | — | Kurumsal e-posta kaynakta bulunamadı — tahmin edilmedi. |
| 203 | ALAN AKADEMİ ORTAK SAĞLIK GÜVENLİK BİRİMİ EĞİTİM DANIŞMANLIK HİZMETLERİ SANAYİ VE TİC. LTD. ŞTİ. | Zeytinburnu | www.alanakademi.com | bilgi@alanakademi.com | 0 212 254 66 60 | — |  |
| 204 | DÖRT ES ORTAK SAĞLIK GÜV. BİR. EĞT. VE DAN. HİZM. TİC. LTD. ŞTİ. | Zeytinburnu | www.dortes.com.tr | info@dortes.com.tr | 0 212 483 46 46 | — |  |
| 205 | EMAY ORTAK SAĞLIK GÜVENLİK BİRİMİ DANIŞMANLIK VE TİCARET LTD. ŞTİ. | Zeytinburnu | www.emayosgb.com | info@emayosgb.com | 0 505 108 79 48 | — |  |
| 206 | MİSYON ORTAK SAĞLIK VE İŞ GÜVENLİĞİ HİZMETLERİ DANIŞMANLIK VE TİC. LTD. ŞTİ. | Zeytinburnu | www.misyonosgb.com | info@misyonosgb.com | 0 212 481 82 72 | — |  |
| 207 | TEMA AKADEMİ ÖZEL EĞİTİM VE ÖZEL ÖĞRETİM EĞİTİM DANIŞMANLIĞI HİZMETLERİ LTD. ŞTİ. | Zeytinburnu | www.temaakademi.com.tr |  | 0 212 544 29 00 | — | Kurumsal e-posta kaynakta bulunamadı — tahmin edilmedi. |
| 208 | EN TEPE SAĞLIK VE İŞ GÜVENLİĞİ HİZMETLERİ TİCARET LİMİTED ŞİRKETİ | Çekmeköy | www.entepeosgb.com.tr | info@entepeosgb.com.tr | 0 216 577 49 49 | — |  |
| 209 | PAYİDAR ORTAK SAĞLIK GÜVENLİK BİRİMİ MÜHENDİSLİK EĞİTİM VE DANIŞMANLIK HİZ. TİC. LTD. ŞTİ. | Çekmeköy | www.payidarosgb.com.tr | info@payidarosgb.com.tr | 0 216 999 43 66 | — |  |
| 210 | ÖNEM ORTAK SAĞLIK GÜVENLİK BİRİMİ EĞİTİM DANIŞMANLIK VE TİCARET LTD. ŞTİ. | Çekmeköy | www.onemosgb.com | info@onemosgb.com | 0 216 548 28 83 | — |  |
| 211 | BARAN ORTAK SAĞLIK GÜVENLİK BİRİMİ VE İSTİHDAM HİZMETLERİ LİMİTED ŞİRKETİ | Ümraniye | www.baranosgb.com.tr | info@baranosgb.com.tr | 0 216 505 60 65 | — |  |
| 212 | BİLİM İŞ SAĞLIĞI VE GÜVENLİĞİ EĞİTİM DANIŞMANLIK HİZMETLERİ TİC. LTD. ŞTİ. | Ümraniye | www.bilimisg.com.tr | info@bilimisg.com.tr | 0 216 314 22 29 | — |  |
| 213 | EKOL İŞ SAĞLIĞI İŞ GÜVENLİĞİ VE EĞİTİM HİZM. LTD. ŞTİ. | Ümraniye | www.ekol-osgb.com | bilgi@ekol-osgb.com | 0 216 461 71 77 | — |  |
| 214 | GLOBAL OSGB ORTAK SAĞLIK VE GÜV. BİR. HİZ. A.Ş. | Ümraniye | www.globalosgb.com | info@globalosgb.com | 0 850 227 00 59 | — |  |
| 215 | KARAS SAĞLIK HİZMETLERİ TİCARET LİMİTED ŞİRKETİ | Ümraniye | www.karasosgb.com | info@karasosgb.com | 0 216 466 32 92 | — |  |
| 216 | KAYALAR EĞİTİM ORTAK SAĞLIK VE GÜVENLİK BİRİMLERİ İNŞAAT SAN. VE TİC. LTD. ŞTİ. | Ümraniye | www.kayalarosgb.com | info@kayalarosgb.com | 0 216 344 05 43 | — |  |
| 217 | MES İŞ SAĞLIĞI GÜVENLİĞİ VE EĞİTİM HİZMETLERİ LTD. ŞTİ. | Ümraniye | www.mesosgb.com | bilgi@mesosgb.com | 0 216 314 93 14 | — |  |
| 218 | METROPOL İŞ SAĞLIĞI VE İŞ GÜVENLİĞİ DANIŞMANLIK HİZMETLERİ LTD. ŞTİ. | Ümraniye | www.metropolosgb.com.tr | info@metropolosgb.com.tr | 0 216 632 31 24 | — |  |
| 219 | ORTAK İŞ SAĞLIĞI VE GÜVENLİĞİ LİMİTED ŞİRKETİ | Ümraniye | www.ortakosgb.com.tr | info@ortakosgb.com.tr | 0 216 420 36 24 | — |  |
| 220 | SENTEZ DENETİM ORTAK SAĞLIK GÜVENLİK BİRİMİ TİC. LTD. ŞTİ. | Ümraniye | www.sentezosgb.com.tr | info@sentezosgb.com.tr | 0 216 324 31 68 | — |  |
| 221 | TEMPO ORTAK SAĞLIK GÜVENLİK BİRİMİ TİCARET LİMİTED ŞİRKETİ | Ümraniye | www.tempoosgb.com | info@tempoosgb.com | 0 216 344 53 02 | — |  |
| 222 | YAZGAN EĞİTİM DANIŞMANLIK VE MEDYA İLETİŞİM TİCARET VE SANAYİ LTD. ŞTİ. | Ümraniye | www.yazganosgb.com | info@yazganosgb.com | 0 216 495 95 06 | — |  |
| 223 | İŞTE HAYAT ORTAK SAĞLIK GÜVENLİK BİRİMİ VE ÖZEL EĞİTİM DANIŞMANLIK LTD. ŞTİ. | Ümraniye | www.istehayatosgb.com | info@istehayatosgb.com | 0 216 316 06 26 | — |  |
| 224 | ŞAHİN OSGB İŞ SAĞLIĞI VE GÜVENLİĞİ ORTAK HİZMET BİRİMİ TİCARET LİMİTED ŞİRKETİ | Ümraniye | www.sahinosgb.com | info@sahinosgb.com | 0 216 364 03 23 | — |  |
| 225 | BİR ORTAK SAĞLIK GÜVENLİK BİRİMİ SAN TİC. LTD. ŞTİ. | Üsküdar | www.birosgb.com | info@birosgb.com | 0 850 466 67 42 | — |  |
| 226 | BİZ İM ORTAK SAĞLIK VE GÜVENLİK BİRİMİ SAN. VE TİC. A.Ş. | Üsküdar | www.bizimosgb.com | info@bizimosgb.com | 0 216 532 32 23 | — |  |
| 227 | CANEVİ İŞ SAĞLIĞI VE GÜVENLİĞİ HİZMETLERİ ANONİM ŞİRKETİ | Üsküdar | www.caneviosgb.com | info@caneviosgb.com | 0 216 530 29 28 | — |  |
| 228 | HAYAT YILDIZI EĞİTİM SAĞLIK BİLİŞİM TEKNOLOJİ VE TURİZM HİZM. SAN. TİC. LTD. ŞTİ. | Üsküdar | www.hayatyildiziosgb.com | info@hayatyildiziosgb.com | 0 850 302 30 22 | — |  |
| 229 | MERHABA İŞ GÜVENLİĞİ SAĞLIK EĞİTİM DANIŞMANLIK HİZMETLERİ TİC. LTD. ŞTİ. | Üsküdar | www.merhabaosgb.com | info@merhabaosgb.com | 0 216 474 43 36 | — |  |
| 230 | ÇAMLICA AFİYET ORTAK SAĞLIK GÜVENLİK BİRİMİ TİCARET LİMİTED ŞİRKETİ | Üsküdar | www.camlicaafiyetosgb.com | info@camlicaafiyetosgb.com | 0 216 523 14 38 | — |  |
| 231 | ÜSKÜDAR İŞ SAĞLIĞI VE GÜVENLİĞİ EĞİTİM VE DANIŞMANLIK HİZMETLERİ A.Ş. | Üsküdar | www.uskudarosgb.com.tr | bilgi@uskudarosgb.com.tr | 0 216 344 44 55 | — |  |
| 232 | ÜSTADLAR EĞİTİM DAN. MÜHENDİSLİK TEKNİK HİZM. SAN. VE TİC. LTD. ŞTİ. | Üsküdar | www.ustadlar.com.tr | iletisim@ustadlar.com.tr | 0 216 474 02 74 | — |  |
| 233 | 2DR GRUP SAĞLIK HİZMETLERİ LİMİTED ŞİRKETİ | Şişli | www.2dr.com.tr | info@2dr.com.tr | 0 850 532 00 02 | — |  |
| 234 | BUSES ORTAK SAĞLIK GÜVENLİK BİRİMİ LİMİTED ŞİRKETİ | Şişli | www.buses.com.tr | iletisim@buses.com.tr | 0 212 211 57 44 | — |  |
| 235 | BİLGE MED SAĞLIK HİZMETLERİ TİC. SAN. LTD. ŞTİ. | Şişli | www.bilgemed.com.tr |  | 0 850 224 92 12 | — | Kurumsal e-posta kaynakta bulunamadı — tahmin edilmedi. |
| 236 | EFOR İŞ SAĞLIĞI VE GÜVENLİĞİ LTD. ŞTİ. | Şişli | www.eforosgb.com | info@eforosgb.com | 0 212 211 42 02 | — |  |
| 237 | EKOLİST ORTAK SAĞLIK GÜVENLİK BİRİMİ YÖNETİM DANIŞMANLIĞI LİMİTED ŞİRKETİ | Şişli | www.ekolistosgb.com | bilgi@ekolistosgb.com | 0 212 217 17 47 | — |  |
| 238 | ELİT İŞ GÜVENLİĞİ VE İŞ SAĞLIĞI TİC. LTD. ŞTİ. | Şişli | www.elitosgb.com.tr | bilgi@elitosgb.com.tr | 0 212 274 04 88 | — |  |
| 239 | FENER SAĞLIK HİZMETLERİ VE TİCARET LİMİTED ŞİRKETİ | Şişli |  |  | 0 212 603 32 25 | — | Kurumsal e-posta kaynakta bulunamadı — tahmin edilmedi. |
| 240 | RUMELİ İŞ SAĞLIĞI VE GÜVENLİĞİ EĞİTİM DANIŞMANLIK HİZMETLERİ A.Ş. | Şişli | www.rumeliosgb.com.tr | bilgi@rumeliosgb.com.tr | 0 212 709 33 00 | — |  |
| 241 | ÖZEL ENTEGRE İŞ SAĞLIĞI VE GÜVENLİĞİ HİZMETLERİ ANONİM ŞİRKETİ | Şişli | www.entegreosgb.com | bilgi@entegreosgb.com | 444 60 83 | — | 444''lü çağrı merkezi hattı — ölçek büyük olabilir, teyit et. |
| 242 | İNFON İSTANBUL DESTEK İŞ SAĞLIĞI VE GÜVENLİĞİ HİZMETLERİ ANONİM ŞİRKETİ | Şişli | www.istanbuldestek.com.tr | infon@infon.com.tr | 0 212 217 00 70 | — | E-posta alan adı (infon.com.tr) site alan adından (istanbuldestek.com.tr) farklı. |
| 243 | İSTANBUL KİMLİK ORTAK SAĞLIK VE GÜVENLİK BİRİMİ HİZMETLERİ LİMİTED ŞİRKETİ | Anadolu Yakası (ilçe belirtilmemiş) | www.ikosgb.com | info@ikosgb.com | 0 216 506 11 11 | — | Dizinde SPONSORLU ilan — her ilçe sayfasının başında çıkıyor, bu yüzden ilçesi dizinden anlaşılamıyor. |
| 244 | ADA GRUP İŞ SAĞLIĞI VE GÜVENLİĞİ EĞİTİM VE DANIŞMANLIK HİZMETLERİ TİC. LTD. ŞTİ. | Avrupa Yakası (ilçe belirtilmemiş) | www.adaosgb.com | info@adaosgb.com | 0 212 438 56 77 | — |  |
| 245 | AKSEN İŞ SAĞLIĞI VE GÜVENLİĞİ HİZM. LTD. ŞTİ. | Avrupa Yakası (ilçe belirtilmemiş) | www.aksenosgb.com | info@aksenosgb.com | 0 534 884 64 98 | — | DNS kontrolü belirsiz — gönderim öncesi elle doğrula. |
| 246 | ERAL İŞ SAĞLIĞI VE GÜVENLİĞİ EĞİTİM DANIŞMANLIK HİZMETLERİ TİC. LTD. ŞTİ. | Avrupa Yakası (ilçe belirtilmemiş) | www.eralosgb.com.tr | info@eralosgb.com.tr | 0 212 438 09 97 | — |  |
| 247 | EVEREST İŞ SAĞLIĞI VE GÜVENLİĞİ HİZMETLERİ ORTAK SAĞLIK VE GÜVENLİK BİRİMİ TİC. LTD. ŞTİ. | Avrupa Yakası (ilçe belirtilmemiş) | www.everestosgb.com.tr | info@everestosgb.com.tr | 0 212 438 16 00 | — |  |
| 248 | HEKİM ELİ ORTAK SAĞLIK GÜVENLİK BİRİMİ EĞİTİM DANIŞMANLIK VE MÜHENDİSLİK TİC. LTD. ŞTİ. | Avrupa Yakası (ilçe belirtilmemiş) | www.hekimeliosgb.com | info@hekimeliosgb.com | 0 212 430 33 34 | — |  |
| 249 | KADRO ORTAK SAĞLIK VE GÜVENLİK BİRİMİ EĞİTİM DANIŞMANLIK HİZ. LTD. ŞTİ. | Avrupa Yakası (ilçe belirtilmemiş) | www.kadro-osgb.com | info@kadro-osgb.com | 0 212 436 09 40 | — |  |
| 250 | MAHEDAN İŞ GÜVENLİĞİ VE DANIŞMANLIK HİZMETLERİ LİMİTED ŞİRKETİ | Avrupa Yakası (ilçe belirtilmemiş) | www.mahedan.com | info@mahedan.com | 0 212 509 37 38 | — |  |
| 251 | MAVERA İŞ SAĞLIĞI VE GÜVENLİĞİ HİZMETLERİ TİCARET LİMİTED ŞİRKETİ | Avrupa Yakası (ilçe belirtilmemiş) | www.maveraosgb.com.tr | bilgi@maveraosgb.com.tr | 0 212 438 21 11 | — |  |
| 252 | PRATİK ORTAK SAĞLIK GÜVENLİK BİRİMİ VE EĞİTİM HİZ. LTD. ŞTİ. | Avrupa Yakası (ilçe belirtilmemiş) | www.pratikosgb.com | info@pratikosgb.com | 0 212 438 06 06 | — |  |
| 253 | PUSULA MÜŞAVİRLİK İŞ SAĞLIĞI VE GÜVENLİĞİ HİZMETLERİ LİMİTED ŞİRKETİ | Avrupa Yakası (ilçe belirtilmemiş) | www.pusulaisg.com | info@pusulaisg.com | 0 212 438 13 80 | — |  |
| 254 | SİNYAL İŞ SAĞLIĞI VE GÜVENLİĞİ EĞİTİM DANIŞMANLIK HİZMETLERİ TİC. LTD. ŞTİ. | Avrupa Yakası (ilçe belirtilmemiş) | www.sinyalosgb.com | info@sinyalosgb.com | 0 212 858 21 36 | — |  |
| 255 | YARDIM İŞ SAĞLIĞI VE GÜVENLİĞİ EĞİTİM DANIŞMANLIK HİZ. LTD. ŞTİ. | Avrupa Yakası (ilçe belirtilmemiş) | www.yardimosgb.com | info@yardimosgb.com | 0 212 438 03 20 | — |  |
| 256 | İLKESEL ORTAK SAĞLIK GÜVENLİK BİRİMİ VE TİCARET LİMİTED ŞİRKETİ | Avrupa Yakası (ilçe belirtilmemiş) | www.ilkeselosgb.com.tr | info@ilkeselosgb.com.tr | 0 212 438 78 38 | — |  |

> **Yetki belge no sütunu tamamen boştur.** Yetki belgesi numarası hiçbir açık kaynakta yayınlanmıyor;
> yalnızca İSG-KATİP üzerinden görülebiliyor. Uydurulmadı, boş bırakıldı.

---', 'procedure', 'list', '2',
   0, 11844, 'eb0fb8c739dfa97e4daec551ab46d69fc44712b3dcd79808a05ff9537f4e196a'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'ornekler/ISTANBUL-OSGB-LISTE.md', '§3',
   '3. ELE İŞARETLİLER (111 firma)', 'Silinmedi — sebebiyle birlikte aşağıda. Kampanyaya **dahil edilmez**.

| # | Firma adı | İlçe | Web | E-posta | Telefon | ELE sebebi |
|---|---|---|---|---|---|---|
| 1 | ARGON MESLEKİ SAĞLIK GÜVENLİK GELİŞİM TİCARET VE SAN. LTD. ŞTİ. | Ataşehir | www.ergon.com.tr |  | 0 216 505 64 70 | Web sitesi ölü: alan adı DNS''te çözülmüyor (apex+www, 31.07.2026 kontrolü). E-posta da büyük olasılıkla ölü. Kurumsal e-posta kaynakta bulunamadı — tahmin edilmedi. |
| 2 | BA İŞ SAĞLIĞI İŞ GÜVENLİĞİ VE ÇEVRE ÖLÇÜM MÜH. DAN. EĞT. SAĞL. HİZM. İNŞ. SAN. TİC. LTD. ŞTİ. | Ataşehir | www.baosgb.net | info@baosgb.net | 0 216 574 66 63 | Web sitesi ölü: alan adı DNS''te çözülmüyor (apex+www, 31.07.2026 kontrolü). E-posta da büyük olasılıkla ölü. |
| 3 | FENSEL İŞ SAĞLIĞI VE GÜVENLİĞİ HİZMETLERİ LİMİTED ŞİRKETİ | Ataşehir | www.fenselosgb.com | info@fenselosgb.com | 0 544 325 08 75 | Web sitesi ölü: alan adı DNS''te çözülmüyor (apex+www, 31.07.2026 kontrolü). E-posta da büyük olasılıkla ölü. |
| 4 | MEDİLAB İŞ SAĞLIĞI GÜVENLİĞİ VE EĞİTİM HİZMETLERİ TİCARET LİMİTED ŞİRKETİ | Ataşehir | www.medilabosgb.com | info@medilabosgb.com | 0 850 811 63 34 | Web sitesi ölü: alan adı DNS''te çözülmüyor (apex+www, 31.07.2026 kontrolü). E-posta da büyük olasılıkla ölü. |
| 5 | PLATİN ORTAK SAĞLIK VE GÜVENLİK BİRİMİ LİMİTED ŞİRKETİ | Ataşehir | www.platinosgb.com.tr | bilgi@platinosgb.com.tr | 0 216 455 10 50 | Web sitesi ölü: alan adı DNS''te çözülmüyor (apex+www, 31.07.2026 kontrolü). E-posta da büyük olasılıkla ölü. |
| 6 | SONER İŞ SAĞLIĞI VE GÜVENLİĞİ EĞİTİM VE DAN. HİZ. TİC. LTD. ŞTİ. | Ataşehir | www.sonerosgb.com | info@sonerosgb.com | 0 216 456 55 66 | Web sitesi ölü: alan adı DNS''te çözülmüyor (apex+www, 31.07.2026 kontrolü). E-posta da büyük olasılıkla ölü. |
| 7 | DEFNE İŞ SAĞLIĞI VE GÜVENLİĞİ SAĞLIK EĞİTİM DANIŞMANLIK VE TİC. LTD. ŞTİ. | Avcılar | www.defneosb.com | iletisim@defneosb.com | 0 212 591 43 95 | Web sitesi ölü: alan adı DNS''te çözülmüyor (apex+www, 31.07.2026 kontrolü). E-posta da büyük olasılıkla ölü. |
| 8 | TANI OSGB DANIŞMANLIĞI VE TİCARET LİMİTED ŞİRKETİ | Avcılar | www.taniosgb.com | info@taniosgb.com | 0 212 422 88 27 | Web sitesi ölü: alan adı DNS''te çözülmüyor (apex+www, 31.07.2026 kontrolü). E-posta da büyük olasılıkla ölü. |
| 9 | BAHADIR SAĞLIK HİZMETLERİ VE TİC. LTD. ŞTİ. | Bahçelievler | www.bahadirosgb.com | info@bahadirosgb.com | 0 212 442 62 98 | Web sitesi ölü: alan adı DNS''te çözülmüyor (apex+www, 31.07.2026 kontrolü). E-posta da büyük olasılıkla ölü. |
| 10 | BORA ORTAK SAĞLIK GÜVENLİK BİRİMİ VE İNŞAAT GAYRİMENKUL DANIŞMANLIK SAN. VE TİC. LTD. ŞTİ. | Bahçelievler | www.boraosgb.com.tr | info@boraosgb.com.tr | 0 212 451 21 91 | Web sitesi ölü: alan adı DNS''te çözülmüyor (apex+www, 31.07.2026 kontrolü). E-posta da büyük olasılıkla ölü. |
| 11 | BİRİKİM İŞ SAĞLIĞI VE GÜVENLİĞİ MÜH. MAD. VE İNŞAAT TİC. LTD. ŞTİ. | Bahçelievler | www.birikimisg.com | bilgi@birikimisg.com | 0 212 554 01 21 | Web sitesi ölü: alan adı DNS''te çözülmüyor (apex+www, 31.07.2026 kontrolü). E-posta da büyük olasılıkla ölü. |
| 12 | DETAM DANIŞMANLIK EĞİTİM TEKNİK ARAŞTIRMA MÜH. LTD. ŞTİ. | Bahçelievler | www.detam.com.tr | istanbul@detam.com.tr | 0 212 217 67 06 | Hedef profil dışı: Kurumsal e-posta ''istanbul@'' önekli → birden çok ilde şube işareti |
| 13 | DR GASEMİ SAĞLIK HİZMETLERİ SANAYİ VE TİCARET LİMİTED ŞİRKETİ | Bahçelievler | www.gasemiosgb.com | info@gasemiosgb.com | 0 212 442 32 90 | Web sitesi ölü: alan adı DNS''te çözülmüyor (apex+www, 31.07.2026 kontrolü). E-posta da büyük olasılıkla ölü. |
| 14 | İRİS AKADEMİ İŞ SAĞLIĞI VE GÜVENLİĞİ EĞİTİM DANIŞMANLIK SAĞLIK İNŞAAT GIDA OTOMOTİV TURİZM TİC. LTD. ŞTİ. | Bahçelievler | www.irisosgb.com.tr | istanbul@irisosgb.com.tr | 0 212 603 57 57 | Hedef profil dışı: Kurumsal e-posta ''istanbul@'' önekli → birden çok ilde şube işareti |
| 15 | İSTANBUL ESNAF VE SANATKARLAR İŞ SAĞLIĞI GÜVENLİĞİ DANIŞMANLIK LİMİTED ŞİRKETİ | Bahçelievler | www.esbir.net | info@esbir.net | 0 212 568 45 68 | Hedef profil dışı: Esnaf-sanatkâr örgütü bünyesi şüphesi (doğrulanmadı) |
| 16 | ASTAN İŞ SAĞLIĞI VE GÜVENLİĞİ SAĞ. EĞT. DAN. HİZM. LTD. ŞTİ. | Bakırköy | www.astangrup.com |  | 0 212 465 58 65 | Web sitesi ölü: alan adı DNS''te çözülmüyor (apex+www, 31.07.2026 kontrolü). E-posta da büyük olasılıkla ölü. Kurumsal e-posta kaynakta bulunamadı — tahmin edilmedi. |
| 17 | RASS İŞ SAĞLIĞI VE GÜVENLİĞİ ANONİM ŞİRKETİ | Bakırköy | www.rasssirketleri.com | osgb@rasssirketleri.com | 444 87 27 | Web sitesi ölü: alan adı DNS''te çözülmüyor (apex+www, 31.07.2026 kontrolü). E-posta da büyük olasılıkla ölü. Hedef profil dışı: RASS Şirketler Grubu bünyesinde (e-posta: osgb@rasssirketleri.com) 444''lü çağrı merkezi hattı — ölçek büyük olabilir, teyit et. |
| 18 | BALKAN AKADEMİ ORTAK SAĞLIK GÜVENLİK HİZMETLERİ SAN VE TİC LTD. ŞTİ. | Bayrampaşa | www.balkanosgb.com.tr | info@balkanosgb.com.tr | 0 212 480 03 72 | Web sitesi ölü: alan adı DNS''te çözülmüyor (apex+www, 31.07.2026 kontrolü). E-posta da büyük olasılıkla ölü. |
| 19 | SERCONS İŞ SAĞLIĞI VE GÜVENLİĞİ EĞİTİM DANIŞMANLIK LABORATUVAR MÜH. TİC. LTD. ŞTİ. | Bayrampaşa | www.serconsosgb.com | info@serconsosgb.com | 0 212 437 10 22 | Web sitesi ölü: alan adı DNS''te çözülmüyor (apex+www, 31.07.2026 kontrolü). E-posta da büyük olasılıkla ölü. |
| 20 | İLKYARDIM ORTAK SAĞLIK GÜVENLİK BİRİMİ LİMİTED ŞİRKETİ | Bağcılar | www.ilkyardimosgb.com | info@ilkyardimosgb.com | 0 212 515 65 95 | Web sitesi ölü: alan adı DNS''te çözülmüyor (apex+www, 31.07.2026 kontrolü). E-posta da büyük olasılıkla ölü. |
| 21 | AKADEMİK BAŞARI ORTAK SAĞLIK VE GÜVENLİK BİRİMİ TİCARET LİMİTED ŞİRKETİ | Başakşehir | www.akademikbasari.com.tr | istanbul@akademikbasari.com.tr | 0 212 407 00 27 | Hedef profil dışı: Kurumsal e-posta ''istanbul@'' önekli → birden çok ilde şube işareti |
| 22 | FS İŞ SAĞLIĞI VE GÜVENLİĞİ EĞİTİM VE DANIŞMANLIK TİCARET LİMİTED ŞİRKETİ | Başakşehir | www.fsosgb.com | info@fsosgb.com | 0 212 671 72 22 | Web sitesi ölü: alan adı DNS''te çözülmüyor (apex+www, 31.07.2026 kontrolü). E-posta da büyük olasılıkla ölü. |
| 23 | KANUNİ DENETİM İŞ SAĞLIĞI VE GÜVENLİĞİ LİMİTED ŞİRKETİ | Başakşehir | www.kanunidenetimosgb.com | info@kanunidenetimosgb.com | 0 212 671 22 70 | Web sitesi ölü: alan adı DNS''te çözülmüyor (apex+www, 31.07.2026 kontrolü). E-posta da büyük olasılıkla ölü. |
| 24 | KAVAK İŞ SAĞLIĞI İŞ GÜVENLİĞİ MÜHENDİSLİK TURİZM EĞİTİM VE DANIŞMANLIK HİZMETLERİ TİC. LTD. ŞTİ. | Başakşehir | www.kavakissagligi.com | info@kavakissagligi.com | 0 212 549 02 22 | Web sitesi ölü: alan adı DNS''te çözülmüyor (apex+www, 31.07.2026 kontrolü). E-posta da büyük olasılıkla ölü. |
| 25 | YEDİBÖLGE İŞ SAĞLIĞI VE GÜVENLİĞİ HİZMETLERİ EĞİTİM DANIŞMANLIK SAN. VE TİC. LTD. ŞTİ. | Başakşehir | www.yedibolgeisg.com | info@yedibolgeisg.com | 0 212 549 48 47 | Web sitesi ölü: alan adı DNS''te çözülmüyor (apex+www, 31.07.2026 kontrolü). E-posta da büyük olasılıkla ölü. |
| 26 | TEMA İŞ SAĞLIĞI VE GÜVENLİĞİ EĞİTİM MÜH. HİZ. LTD. ŞTİ. | Beylikdüzü | www.osgbtema.com.tr | info@osgbtema.com | 0 212 428 64 64 | Web sitesi ölü: alan adı DNS''te çözülmüyor (apex+www, 31.07.2026 kontrolü). E-posta da büyük olasılıkla ölü. E-posta alan adı (osgbtema.com) site alan adından (osgbtema.com.tr) farklı. |
| 27 | AFAK İŞ SAĞLIĞI VE GÜVENLİĞİ ÇEVRE EĞİTİM İNŞAAT LİMİTED ŞİRKETİ | Beşiktaş | www.afakosgb.com | info@afakosgb.com | 0 212 212 05 55 | Web sitesi ölü: alan adı DNS''te çözülmüyor (apex+www, 31.07.2026 kontrolü). E-posta da büyük olasılıkla ölü. |
| 28 | İŞ MERKEZLERİ YÖNETİM VE İŞLETİM A.Ş. | Beşiktaş | www.ismer.com.tr | info@ismer.com.tr | 0 212 316 49 98 | Hedef profil dışı: İş merkezi işletmecisi bünyesinde — ana faaliyet OSGB değil |
| 29 | ATEŞAY OSGB İŞ SAĞLIĞI VE GÜVENLİĞİ DANIŞMANLIK HİZ. LTD. ŞTİ. | Esenler | www.atesayosgb.com | info@atesayosgb.com | 0 212 438 07 22 | Web sitesi ölü: alan adı DNS''te çözülmüyor (apex+www, 31.07.2026 kontrolü). E-posta da büyük olasılıkla ölü. |
| 30 | GÖLGE ORTAK SAĞLIK GÜVENLİK BİRİMİ ÇEVRE MÜHENDİSLİK EĞİTİM VE DANIŞMANLIK HİZMETLERİ SANAYİ A.Ş. | Esenler | www.golgeosgb.com | info@golgeosgb.com | 0 212 321 21 02 | Web sitesi ölü: alan adı DNS''te çözülmüyor (apex+www, 31.07.2026 kontrolü). E-posta da büyük olasılıkla ölü. |
| 31 | YURT ORTAK SAĞLIK VE GÜVENLİK BİRİMİ EĞİTİM DANIŞMANLIK MÜHENDİSLİK TİC. LTD. ŞTİ. | Esenler | www.yurtosgb.com | bilgi@yurtosgb.com | 0 212 438 36 80 | Web sitesi ölü: alan adı DNS''te çözülmüyor (apex+www, 31.07.2026 kontrolü). E-posta da büyük olasılıkla ölü. |
| 32 | DSS İSTANBUL SAĞLIK VE İŞ GÜVENLİĞİ HİZM. EĞİTİM VE DAN. LTD. ŞTİ. | Esenyurt | www.dss-osgb.com.tr | bilgi@dss-osgb.com.tr | 0 212 689 23 77 | Web sitesi ölü: alan adı DNS''te çözülmüyor (apex+www, 31.07.2026 kontrolü). E-posta da büyük olasılıkla ölü. |
| 33 | HAYIRLI İŞLER ORTAK SAĞLIK VE GÜVENLİK BİRİMİ TİCARET LİMİTED ŞİRKETİ | Esenyurt | www.hayirliislerosgb.com.tr | info@hayirliislerosgb.com.tr | 0 212 423 33 00 | Web sitesi ölü: alan adı DNS''te çözülmüyor (apex+www, 31.07.2026 kontrolü). E-posta da büyük olasılıkla ölü. |
| 34 | HEKİM SULTAN ORTAK SAĞLIK GÜVENLİK BİRİMİ EĞİTİM DANIŞMANLIK SAN. VE TİC. LTD. ŞTİ. | Esenyurt | www.hekimsultanosgb.com | info@hekimsultanosgb.com | 0 212 854 18 08 | Web sitesi ölü: alan adı DNS''te çözülmüyor (apex+www, 31.07.2026 kontrolü). E-posta da büyük olasılıkla ölü. |
| 35 | TIP 2000 İŞ GÜVENLİĞİ VE SAĞLIK HİZMETLERİ LİMİTED ŞİRKETİ | Esenyurt | www.tip2000osgb.com | info@tip2000osgb.com | 0 212 886 94 44 | Web sitesi ölü: alan adı DNS''te çözülmüyor (apex+www, 31.07.2026 kontrolü). E-posta da büyük olasılıkla ölü. |
| 36 | TUNA OSGB HİZMET VE DANIŞMANLIK LİMİTED ŞİRKETİ | Esenyurt | www.tunaosgb.com | info@tunaosgb.com | 0 212 852 92 82 | Web sitesi ölü: alan adı DNS''te çözülmüyor (apex+www, 31.07.2026 kontrolü). E-posta da büyük olasılıkla ölü. |
| 37 | ULUSAL ORTAK SAĞLIK GÜVENLİK BİRİMİ LİMİTED ŞİRKETİ | Esenyurt | www.ulusalosgb.com.tr | info@ulusalosgb.com.tr | 0 212 853 61 73 | Web sitesi ölü: alan adı DNS''te çözülmüyor (apex+www, 31.07.2026 kontrolü). E-posta da büyük olasılıkla ölü. |
| 38 | ÖZAY İŞ GÜVENLİĞİ SAĞLIK DANIŞMANLIK VE EĞİTİM HİZMETLERİ ANONİM ŞİRKETİ | Esenyurt | www.ozayosgb.com | info@ozayosgb.com | 0 212 596 00 13 | Web sitesi ölü: alan adı DNS''te çözülmüyor (apex+www, 31.07.2026 kontrolü). E-posta da büyük olasılıkla ölü. |
| 39 | ÖZGÜ ORTAK SAĞLIK GÜVENLİK BİRİMİ VE LOJİSTİK HİZMETLERİ DIŞ TİCARET LTD. ŞTİ. | Esenyurt | www.ozguosgb.com | info@ozguosgb.com | 0 212 886 89 01 | Web sitesi ölü: alan adı DNS''te çözülmüyor (apex+www, 31.07.2026 kontrolü). E-posta da büyük olasılıkla ölü. |
| 40 | İŞGÜVEN İŞ SAĞLIĞI VE GÜVENLİĞİ HİZMETLERİ DANIŞMANLIK TİC. LTD. ŞTİ. | Esenyurt | www.isguvenosgb.com | info@isguvenosgb.com | 0 212 689 0 474 | Web sitesi ölü: alan adı DNS''te çözülmüyor (apex+www, 31.07.2026 kontrolü). E-posta da büyük olasılıkla ölü. |
| 41 | AKADEMİK MÜHENDİSLİK İNŞAAT VE KİMYA SAN. TİC. LTD. ŞTİ. | Gaziosmanpaşa | www.akademikosgb.com | info@izgigroup.com | 0 212 417 17 48 | Web sitesi ölü: alan adı DNS''te çözülmüyor (apex+www, 31.07.2026 kontrolü). E-posta da büyük olasılıkla ölü. E-posta alan adı (izgigroup.com) site alan adından (akademikosgb.com) farklı. |
| 42 | KARAT İŞ SAĞLIĞI VE GÜVENLİĞİ LİMİTED ŞİRKETİ | Güngören | www.karatosgb.com.tr | info@karatosgb.com.tr | 0 212 481 67 42 | Web sitesi ölü: alan adı DNS''te çözülmüyor (apex+www, 31.07.2026 kontrolü). E-posta da büyük olasılıkla ölü. |
| 43 | AYA OSGB İŞ SAĞLIĞI VE GÜVENLİĞİ DANIŞMANLIK LİMİTED ŞİRKETİ | Kadıköy | www.ayaakademi.com | info@ayaakademi.com | 0 216 338 73 38 | Web sitesi ölü: alan adı DNS''te çözülmüyor (apex+www, 31.07.2026 kontrolü). E-posta da büyük olasılıkla ölü. |
| 44 | DOĞU BATI İŞ SAĞLIĞI İŞ GÜVENLİĞİ SAĞLIK EĞİTİM VE DANIŞMANLIK HİZMETLERİ TİC. LTD. ŞTİ. | Kadıköy | www.dogubatiosgb.com | info@dogubatiosgb.com | 0 216 410 26 36 | Web sitesi ölü: alan adı DNS''te çözülmüyor (apex+www, 31.07.2026 kontrolü). E-posta da büyük olasılıkla ölü. |
| 45 | GENEL DESTEK ORTAK SAĞLIK VE GÜVENLİK BİRİMİ HİZM. LTD. ŞTİ. | Kadıköy | www.gdosgb.com | info@gdosgb.com | 0 216 337 15 12 | Web sitesi ölü: alan adı DNS''te çözülmüyor (apex+www, 31.07.2026 kontrolü). E-posta da büyük olasılıkla ölü. |
| 46 | HOŞKAL ORTAK SAĞLIK GÜVEN. BİR. SAĞ. EĞT. HİZM. SAN. TİC. A.Ş. | Kadıköy | www.hoskalosgb.com | info@hoskalosgb.com | 0 216 369 75 35 | Web sitesi ölü: alan adı DNS''te çözülmüyor (apex+www, 31.07.2026 kontrolü). E-posta da büyük olasılıkla ölü. |
| 47 | ÇALIK İŞ SAĞLIĞI VE GÜVENLİĞİ HİZMETLERİ LİMİTED ŞİRKETİ | Kadıköy |  |  |  | Kaynakta ne e-posta ne telefon var — kullanılamaz. |
| 48 | AR TEK OSGB İŞ SAĞLIĞI VE GÜV. EĞİTİM DAN. HİZM. TİC. LTD. ŞTİ. | Kartal | www.artekosgb.com | info@artekosgb.com | 0 216 594 19 94 | Web sitesi ölü: alan adı DNS''te çözülmüyor (apex+www, 31.07.2026 kontrolü). E-posta da büyük olasılıkla ölü. |
| 49 | EKO TEKNİK İŞ SAĞLIĞI GÜVENLİĞİ VE ÇEVRE ÖLÇÜM TEK. MÜH. MÜŞ. MATBAA BAS. YAY. DAĞ. HİZ. SAN. TİC. LTD. ŞTİ. | Kartal | www.ekoteknikisg.com | info@ekoteknikisg.com | 0 216 457 61 11 | Web sitesi ölü: alan adı DNS''te çözülmüyor (apex+www, 31.07.2026 kontrolü). E-posta da büyük olasılıkla ölü. |
| 50 | KARTAL GÖZLEM İŞ SAĞLIĞI VE GÜV. DANŞ. EĞİTİM HİZM. TİC. LTD. ŞTİ. | Kartal | www.kartalgozlemosgb.com |  | 0 216 399 98 39 | Web sitesi ölü: alan adı DNS''te çözülmüyor (apex+www, 31.07.2026 kontrolü). E-posta da büyük olasılıkla ölü. Kurumsal e-posta kaynakta bulunamadı — tahmin edilmedi. |
| 51 | YASAL SAĞLIK HİZMETLERİ LABORATUVAR EĞİTİM VE TİCARET ANONİM ŞİRKETİ | Kartal | www.yasalsaglik.com.tr | info@yasalsaglik.com.tr | 0 216 419 08 08 | Web sitesi ölü: alan adı DNS''te çözülmüyor (apex+www, 31.07.2026 kontrolü). E-posta da büyük olasılıkla ölü. |
| 52 | PROAKTİVİTE ORTAK SAĞLIK GÜVENLİK BİRİMİ SANAYİ TİCARET LİMİTED ŞİRKETİ | Kağıthane | www.proaktiviteosgb.com | info@proaktiviteosgb.com | 0 212 210 30 03 | Web sitesi ölü: alan adı DNS''te çözülmüyor (apex+www, 31.07.2026 kontrolü). E-posta da büyük olasılıkla ölü. |
| 53 | ÖRDEKÇİ SAĞLIK HİZMETLERİ LİMİTED ŞİRKETİ | Küçükçekmece | www.osgbissagligi.com | bilgi@osgbissagligi.com | 0 212 472 72 53 | Web sitesi ölü: alan adı DNS''te çözülmüyor (apex+www, 31.07.2026 kontrolü). E-posta da büyük olasılıkla ölü. |
| 54 | 3M İŞ GÜVENLİĞİ ÇEVRE VE TEKNOLOJİ ANONİM ŞİRKETİ | Maltepe | www.3mosgb.com | info@3msaglik.com.tr | 0 216 803 73 63 | Web sitesi ölü: alan adı DNS''te çözülmüyor (apex+www, 31.07.2026 kontrolü). E-posta da büyük olasılıkla ölü. E-posta alan adı (3msaglik.com.tr) site alan adından (3mosgb.com) farklı. |
| 55 | ACIBADEM MOBİL SAĞLIK HİZMETLERİ A.Ş. | Maltepe | www.acibademmobil.com.tr |  | 444 9 724 | Hedef profil dışı: Acıbadem sağlık grubu bünyesinde — sahibi satışta değil Kurumsal e-posta kaynakta bulunamadı — tahmin edilmedi. 444''lü çağrı merkezi hattı — ölçek büyük olabilir, teyit et. |
| 56 | CANÖREN İŞ SAĞLIĞI VE GÜVENLİĞİ HİZMETLERİ LİMİTED ŞİRKETİ | Maltepe | www.canorenosgb.com | info@canorenosgb.com | 0 216 572 61 44 | Web sitesi ölü: alan adı DNS''te çözülmüyor (apex+www, 31.07.2026 kontrolü). E-posta da büyük olasılıkla ölü. |
| 57 | ECE İŞYERİ ORTAK SAĞLIK GÜVENLİK BİRİMİ VE EĞİTİM DANIŞMANLIK HİZMETLERİ TİC. LTD. ŞTİ. | Maltepe | www.eceosgb.com.tr | info@eceosgb.com.tr | 0 216 457 84 57 | Web sitesi ölü: alan adı DNS''te çözülmüyor (apex+www, 31.07.2026 kontrolü). E-posta da büyük olasılıkla ölü. |
| 58 | OBAŞAK İŞ SAĞLIĞI VE GÜVENLİĞİ HİZMETLERİ TİCARET LİMİTED ŞİRKETİ | Maltepe | www.obasakosgb.com | info@obasakosgb.com | 0 216 441 88 45 | Web sitesi ölü: alan adı DNS''te çözülmüyor (apex+www, 31.07.2026 kontrolü). E-posta da büyük olasılıkla ölü. |
| 59 | RİSK MÜHENDİSLİK EĞİTİM DANIŞMANLIK HİZ. SAN. VE TİC. A.Ş. | Maltepe | www.riskmed.com.tr | istanbul@riskmed.com.tr | 0 216 383 65 78 | Hedef profil dışı: Kurumsal e-posta ''istanbul@'' önekli → birden çok ilde şube işareti |
| 60 | ANKA AKADEMİ ORTAK SAĞLIK VE GÜVENLİK BİRİMİ DAN. EĞİT. VE İST. HİZM. TİC. LTD. ŞTİ. | Pendik | www.ankaakademi.com.tr | info@ankaakademi.com.tr | 0 216 348 20 40 | Web sitesi ölü: alan adı DNS''te çözülmüyor (apex+www, 31.07.2026 kontrolü). E-posta da büyük olasılıkla ölü. |
| 61 | AS SEL İŞ SAĞLIĞI VE GÜVENLİĞİ DANIŞMANLIK EĞİTİM SAN. TİC. A.Ş. | Pendik | www.as-sel.com.tr | as-sel@as-sel.com.tr | 0 216 378 03 80 | Web sitesi ölü: alan adı DNS''te çözülmüyor (apex+www, 31.07.2026 kontrolü). E-posta da büyük olasılıkla ölü. |
| 62 | ASAN ORTAK SAĞLIK VE GÜVENLİK BİRİMİ DANIŞMANLIK VE EĞİTİM HİZMETLERİ İNŞAAT SANAYİ LTD. ŞTİ. | Pendik | www.asanosgb.com.tr | info@asanosgb.com.tr | 0 216 379 55 45 | Web sitesi ölü: alan adı DNS''te çözülmüyor (apex+www, 31.07.2026 kontrolü). E-posta da büyük olasılıkla ölü. |
| 63 | ATILIM ORTAK İŞ SAĞLIĞI VE GÜVENLİĞİ ÖZEL EĞİTİM MÜHENDİSLİK İNŞ. LTD. ŞTİ. | Pendik | www.atilimosgb.com | istanbul@atilimosgb.com | 0 216 378 08 70 | Hedef profil dışı: Kurumsal e-posta ''istanbul@'' önekli → birden çok ilde şube işareti |
| 64 | EMSEY MOBİL SAĞLIK HİZMETLERİ LİMİTED ŞİRKETİ | Pendik | www.emseymobilsaglik.com | info@emseymobilsaglik.com | 0 850 811 43 43 | Web sitesi ölü: alan adı DNS''te çözülmüyor (apex+www, 31.07.2026 kontrolü). E-posta da büyük olasılıkla ölü. Hedef profil dışı: Emsey Hospital ile aynı marka — hastane bünyesi şüphesi (doğrulanmadı) |
| 65 | GÜVENPARK ORTAK SAĞLIK GÜVENLİK BİRİMİ DAN. İNŞ. TİC. LTD. ŞTİ. | Pendik | www.guvenparkosgb.com | info@guvenparkosgb.com | 0 216 378 99 99 | Web sitesi ölü: alan adı DNS''te çözülmüyor (apex+www, 31.07.2026 kontrolü). E-posta da büyük olasılıkla ölü. |
| 66 | HAYAT ORTAK İŞ SAĞLIK GÜV. BİRİMİ VE ÖZEL EĞİT. DAN. TİC. A.Ş. | Pendik | www.hayatosgb.com.tr | info@hayatosgb.com.tr | 0 216 392 42 70 | Web sitesi ölü: alan adı DNS''te çözülmüyor (apex+www, 31.07.2026 kontrolü). E-posta da büyük olasılıkla ölü. |
| 67 | TEZ MEDİKAL SAĞLIK TURİZM ANONİM ŞİRKETİ | Pendik | www.tezmedikal.com.tr | istanbulosgb@tezmedikal.com.tr | 0 216 588 50 85 | Hedef profil dışı: Kurumsal e-posta ''istanbul@'' önekli → birden çok ilde şube işareti |
| 68 | ÇAĞDAŞ TIP HİZM. TİC. LTD. ŞTİ. | Pendik | www.cagdasosgb.com.tr | info@cagdasosgb.com.tr | 444 19 98 | Hedef profil dışı: 444''lü çağrı merkezi + tıp merkezi yapısı — ölçek şüphesi (doğrulanmadı) 444''lü çağrı merkezi hattı — ölçek büyük olabilir, teyit et. |
| 69 | ANTİRİSK OSGB İŞ SAĞLIĞI VE GÜVENLİĞİ HİZMETLERİ TİCARET LİMİTED ŞİRKETİ | Sancaktepe | www.antiriskosgb.com | info@antiriskosgb.com | 0 216 561 61 01 | Web sitesi ölü: alan adı DNS''te çözülmüyor (apex+www, 31.07.2026 kontrolü). E-posta da büyük olasılıkla ölü. |
| 70 | ÇOLAKOĞLU İŞ GÜVENLİĞİ ÇEVRE LTD. ŞTİ. | Sancaktepe | www.isguvenlikci.com | info@isguvenlikci.com | 0 216 592 54 78 | Web sitesi ölü: alan adı DNS''te çözülmüyor (apex+www, 31.07.2026 kontrolü). E-posta da büyük olasılıkla ölü. |
| 71 | İDEAL İSG İSTANBUL İŞ SAĞLIĞI VE GÜVENLİĞİ SANAYİ TİCARET LİMİTED ŞİRKETİ | Sancaktepe | www.idealisg.com | info@idealisg.com | 0 312 395 52 52 | Hedef profil dışı: Telefon 0312 (Ankara) → merkez başka ilde, çok illi yapı |
| 72 | BİRHEKİMOĞLU SAĞLIK HİZMETLERİ TİC. LTD. ŞTİ. | Tuzla | www.birhekimoglu.com | info@birhekimoglu.com | 0 216 593 41 09 | Web sitesi ölü: alan adı DNS''te çözülmüyor (apex+www, 31.07.2026 kontrolü). E-posta da büyük olasılıkla ölü. |
| 73 | BİRLİK ORGANİZE SANAYİ BÖLGESİ | Tuzla | www.birlikosb.org.tr | info@birlikosb.org.tr | 0 216 593 20 20 | Hedef profil dışı: OSB tüzel kişiliği bünyesinde — işletme sahibi yok |
| 74 | DENİZ İŞ GÜVENLİĞİ EĞİTİM VE PERSONEL DAN. TİC. LTD. ŞTİ. | Tuzla | www.meslekiegitim.com.tr | info@meslekiegitim.com.tr | 0 216 494 00 25 | Web sitesi ölü: alan adı DNS''te çözülmüyor (apex+www, 31.07.2026 kontrolü). E-posta da büyük olasılıkla ölü. |
| 75 | KÜÇÜK ÖZEL SAĞLIK İŞ GÜV. ÖZEL EĞT. DAN. HİZ. SAN. TİC. LTD. ŞTİ. | Tuzla | www.kucukosgb.com.tr | info@kucukosgb.com.tr | 0 216 394 23 07 | Web sitesi ölü: alan adı DNS''te çözülmüyor (apex+www, 31.07.2026 kontrolü). E-posta da büyük olasılıkla ölü. |
| 76 | NETA İŞ SAĞLIĞI GÜVENLİĞİ DANIŞMANLIK VE EĞİTİM HİZMETLERİ LTD. ŞTİ. | Tuzla | www.netaisg.com | info@netaisg.com | 0 216 394 00 96 | Web sitesi ölü: alan adı DNS''te çözülmüyor (apex+www, 31.07.2026 kontrolü). E-posta da büyük olasılıkla ölü. |
| 77 | SÜLÜN SAĞLIK YATIRIM SANAYİ VE DIŞ TİCARET ANONİM ŞİRKETİ | Tuzla | www.suluntepeosgb.com | info@suluntepeosgb.com | 0 216 494 40 00 | Web sitesi ölü: alan adı DNS''te çözülmüyor (apex+www, 31.07.2026 kontrolü). E-posta da büyük olasılıkla ölü. |
| 78 | TUZLA İHTİSAS ORTAK SAĞ. GÜV. BİRİMİ VE EĞİT. HİZ. LTD. ŞTİ. | Tuzla | www.tuzlaihtisas.com | info@tuzlaihtisas.com | 0 216 447 01 57 | Web sitesi ölü: alan adı DNS''te çözülmüyor (apex+www, 31.07.2026 kontrolü). E-posta da büyük olasılıkla ölü. |
| 79 | İKİ YAKA ORTAK SAĞLIK GÜV. BİRİMİ TEST ÖLÇÜM EĞ. HİZ. A.Ş. | Tuzla | www.ikiyakaosgb.com.tr | bilgi@ikiyakaosgb.com.tr | 0 216 304 00 40 | Web sitesi ölü: alan adı DNS''te çözülmüyor (apex+www, 31.07.2026 kontrolü). E-posta da büyük olasılıkla ölü. |
| 80 | İSTANBUL GEDİK ÜNİVERSİTESİ | Tuzla | osgb.gedik.edu.tr | osgb@gedik.edu.tr | 0 216 393 04 36 | Web sitesi ölü: alan adı DNS''te çözülmüyor (apex+www, 31.07.2026 kontrolü). E-posta da büyük olasılıkla ölü. Hedef profil dışı: Üniversite bünyesinde — işletme sahibi yok E-posta alan adı (gedik.edu.tr) site alan adından (osgb.gedik.edu.tr) farklı. |
| 81 | AKADEMİ İŞ SAĞLIĞI VE GÜV. EĞT. DAN. HİZ. LTD. ŞTİ. | Zeytinburnu | www.akademiisg.com |  | 0 212 230 55 00 | Web sitesi ölü: alan adı DNS''te çözülmüyor (apex+www, 31.07.2026 kontrolü). E-posta da büyük olasılıkla ölü. Kurumsal e-posta kaynakta bulunamadı — tahmin edilmedi. |
| 82 | ARMONİ İŞ SAĞLIĞI VE GÜVENLİĞİ SANAYİ TİCARET LİMİTED ŞİRKETİ | Zeytinburnu | www.armoniosgb.com |  | 0 212 451 27 66 | Web sitesi ölü: alan adı DNS''te çözülmüyor (apex+www, 31.07.2026 kontrolü). E-posta da büyük olasılıkla ölü. Kurumsal e-posta kaynakta bulunamadı — tahmin edilmedi. |
| 83 | DİLEK DIŞ TİC. TAAHHÜT VE TURİZM LTD. ŞTİ. | Zeytinburnu | www.dilekosgb.com | info@dilekosgb.com | 444 13 57 | Web sitesi ölü: alan adı DNS''te çözülmüyor (apex+www, 31.07.2026 kontrolü). E-posta da büyük olasılıkla ölü. 444''lü çağrı merkezi hattı — ölçek büyük olabilir, teyit et. |
| 84 | KANYON OSGB İŞ SAĞLIĞI VE GÜVENLİĞİ TİCARET LİMİTED ŞİRKETİ | Zeytinburnu | www.kanyonosgb.com | info@kanyonosgb.com | 0 212 482 49 46 | Web sitesi ölü: alan adı DNS''te çözülmüyor (apex+www, 31.07.2026 kontrolü). E-posta da büyük olasılıkla ölü. |
| 85 | ÖNCE CAN İŞ GÜVENLİĞİ MÜHENDİSLİK DANIŞMANLIK HİZMETLERİ LİMİTED ŞİRKETİ | Zeytinburnu | www.oncecanosgb.net | info@oncecanosgb.net | 0 850 224 60 52 | Web sitesi ölü: alan adı DNS''te çözülmüyor (apex+www, 31.07.2026 kontrolü). E-posta da büyük olasılıkla ölü. |
| 86 | İHTİSAS İŞ SAĞLIĞI VE GÜVENLİĞİ MÜHENDİSLİK DANIŞMANLIK EĞİTİM SAĞLIK LTD. ŞTİ. | Zeytinburnu | www.ihtisasissagligi.com | info@ihtisasissagligi.com | 0 212 211 22 55 | Web sitesi ölü: alan adı DNS''te çözülmüyor (apex+www, 31.07.2026 kontrolü). E-posta da büyük olasılıkla ölü. |
| 87 | İVME SAĞLIK EĞİTİM VE DANIŞMANLIK HİZMETLERİ TİCARET ANONİM ŞİRKETİ | Zeytinburnu | www.ivmeosgb.com | info@ivmeosgb.com | 0 212 481 16 31 | Web sitesi ölü: alan adı DNS''te çözülmüyor (apex+www, 31.07.2026 kontrolü). E-posta da büyük olasılıkla ölü. |
| 88 | ALGI İŞ SAĞLIĞI VE GÜVENLİĞİ EĞİTİM DANIŞMANLIK HİZMETLERİ LTD. ŞTİ. | Çekmeköy | www.algi-osgb.com | info@algi-osgb.com | 0 216 324 00 67 | Web sitesi ölü: alan adı DNS''te çözülmüyor (apex+www, 31.07.2026 kontrolü). E-posta da büyük olasılıkla ölü. |
| 89 | ARK İŞ DESTEK HİZMETLERİ EĞİTİM VE DANIŞMANLIK LTD. ŞTİ. | Çekmeköy |  |  |  | Kaynakta ne e-posta ne telefon var — kullanılamaz. |
| 90 | HİLAL ORTAK SAĞLIK VE GÜVENLİK BİRİMİ ANONİM ŞİRKETİ | Çekmeköy | www.hilalisguvenligi.com | info@hilalisguvenligi.com | 0 216 640 06 50 | Web sitesi ölü: alan adı DNS''te çözülmüyor (apex+www, 31.07.2026 kontrolü). E-posta da büyük olasılıkla ölü. |
| 91 | LOTUS ORTAK İŞ SAĞLIK VE GÜVENLİK BİRİMİ TİC. LTD. ŞTİ. | Çekmeköy | www.lotusosgb.com | lotus@lotusosgb.com | 0 216 640 07 30 | Web sitesi ölü: alan adı DNS''te çözülmüyor (apex+www, 31.07.2026 kontrolü). E-posta da büyük olasılıkla ölü. |
| 92 | ORGANİZE GROUP İŞ DESTEK HİZMETLERİ TİCARET LİMİTED ŞİRKETİ | Çekmeköy | www.organizeosgb.com.tr | info@organizeosgb.com.tr | 0 216 640 46 47 | Web sitesi ölü: alan adı DNS''te çözülmüyor (apex+www, 31.07.2026 kontrolü). E-posta da büyük olasılıkla ölü. |
| 93 | A PLUS İŞ SAĞLIĞI VE GÜVENLİĞİ LİMİTED ŞİRKETİ | Ümraniye | www.aplusosgb.com.tr |  |  | Kaynakta ne e-posta ne telefon var — kullanılamaz. |
| 94 | AKSİYON İŞ SAĞLIĞI ÇEVRE EĞİTİM VE DANIŞMANLIK SAN. TİC. LTD. ŞTİ. | Ümraniye | www.aksiyonisg.com | istanbul@aksiyonisg.com | 0 216 540 21 41 | Hedef profil dışı: Kurumsal e-posta ''istanbul@'' önekli → birden çok ilde şube işareti |
| 95 | DEVA ORTAK SAĞLIK GÜVENLİK BİRİMİ LİMİTED ŞİRKETİ | Ümraniye |  |  |  | Kaynakta ne e-posta ne telefon var — kullanılamaz. |
| 96 | ESSA İŞ SAĞLIĞI VE GÜVENLİĞİ MÜHENDİSLİK DANIŞMANLIK VE EĞİTİM HİZMETLERİ LTD. ŞTİ. | Ümraniye | www.essa-isg.com | istanbul@essa-isg.com | 0 216 508 15 17 | Hedef profil dışı: Kurumsal e-posta ''istanbul@'' önekli → birden çok ilde şube işareti |
| 97 | GÜRLEK OSGB İŞ SAĞLIĞI VE GÜVENLİĞİ TİCARET LİMİTED ŞİRKETİ | Ümraniye | www.gurlekosgb.com | info@gurlekosgb.com | 0 850 733 37 69 | Web sitesi ölü: alan adı DNS''te çözülmüyor (apex+www, 31.07.2026 kontrolü). E-posta da büyük olasılıkla ölü. |
| 98 | MNE İŞ SAĞLIĞI VE GÜVENLİĞİ EĞİTİM HİZMETLERİ ANONİM ŞİRKETİ | Ümraniye | www.mne.com.tr | info@mne.com.tr | 0 216 316 36 66 | Web sitesi ölü: alan adı DNS''te çözülmüyor (apex+www, 31.07.2026 kontrolü). E-posta da büyük olasılıkla ölü. |
| 99 | SAFRAN İŞ SAĞ. VE İŞ GÜV. HİZ. TİC. LTD. ŞTİ. | Ümraniye | www.safranosgb.com | info@safranosgb.com | 0 216 415 34 11 | Web sitesi ölü: alan adı DNS''te çözülmüyor (apex+www, 31.07.2026 kontrolü). E-posta da büyük olasılıkla ölü. |
| 100 | SZUTEST ORTAK SAĞLIK GÜVENLİK BİRİMİ LTD. ŞTİ. | Ümraniye | www.szutestosgb.com.tr | info@szutestosgb.com.tr | 0 216 644 50 08 | Hedef profil dışı: SZUTEST belgelendirme grubu bünyesinde — çok şubeli |
| 101 | VERİ ORTAK SAĞ. VE GÜV. BİR. EĞT. DAN. TİC. LTD. ŞTİ. | Ümraniye | www.veriosgb.com.tr | info@veriosgb.com.tr | 0 216 335 53 07 | Web sitesi ölü: alan adı DNS''te çözülmüyor (apex+www, 31.07.2026 kontrolü). E-posta da büyük olasılıkla ölü. |
| 102 | ÇAĞAN ORTAK SAĞLIK GÜVENLİK BİRİMİ İŞ GÜVENLİĞİ EĞİTİM DAN. SAN. VE TİC. LTD. ŞTİ. | Ümraniye | www.caganosgb.com | info@caganosgb.com | 0 216 364 25 15 | Web sitesi ölü: alan adı DNS''te çözülmüyor (apex+www, 31.07.2026 kontrolü). E-posta da büyük olasılıkla ölü. |
| 103 | İMES İSTANBUL MADENİ EŞYA SANATKARLARI SİTESİ İŞ SAĞLIĞI İŞ GÜVENLİĞİ VE GENEL SAĞLIK HİZMETLERİ LTD. ŞTİ. | Ümraniye | www.imesosgb.com |  | 0 216 420 70 72 | Hedef profil dışı: Sanayi sitesi kooperatifi bünyesinde Kurumsal e-posta kaynakta bulunamadı — tahmin edilmedi. |
| 104 | YAŞAM FREZYA ORTAK SAĞLIK GÜVENLİK BİRİMİ SAĞLIK HİZMETLERİ LİMİTED ŞİRKETİ | Üsküdar | www.yasamfrezyaosgb.com.tr | info@yasamfrezyaosgb.com.tr | 0 216 341 49 99 | Web sitesi ölü: alan adı DNS''te çözülmüyor (apex+www, 31.07.2026 kontrolü). E-posta da büyük olasılıkla ölü. |
| 105 | ŞEHİR İŞ SAĞLIĞI VE GÜVENLİĞİ EĞİTİM VE DANIŞMANLIK HİZMETLERİ LTD. ŞTİ. | Üsküdar | www.sehirosgb.com | bilgi@sehirosgb.com | 0 216 344 44 20 | Web sitesi ölü: alan adı DNS''te çözülmüyor (apex+www, 31.07.2026 kontrolü). E-posta da büyük olasılıkla ölü. |
| 106 | ODAK OSGB ORTAK SAĞLIK GÜV. BİR. İŞ GÜV. VE EĞİT. HİZM. LTD. ŞTİ. | Şişli | www.odakosgb.com | info@odakosgb.com | 0 212 216 34 34 | Web sitesi ölü: alan adı DNS''te çözülmüyor (apex+www, 31.07.2026 kontrolü). E-posta da büyük olasılıkla ölü. |
| 107 | SEKTÖR ORTAK SAĞLIK GÜVENLİK BİRİMİ TURİZM DANIŞMANLIK SANAYİ VE TİCARET LTD. ŞTİ. | Şişli | www.sektorosgb.com | info@sektorosgb.com | 0 212 219 42 94 | Web sitesi ölü: alan adı DNS''te çözülmüyor (apex+www, 31.07.2026 kontrolü). E-posta da büyük olasılıkla ölü. |
| 108 | YEDİTEPE İŞ SAĞLIĞI VE GÜVENLİĞİ EĞİTİM HİZMETLERİ DANIŞMANLIK A.Ş. | Şişli | www.yeditepeosgb.com.tr | info@yeditepeosgb.com.tr | 0 850 811 63 31 | Web sitesi ölü: alan adı DNS''te çözülmüyor (apex+www, 31.07.2026 kontrolü). E-posta da büyük olasılıkla ölü. |
| 109 | ELİTAŞ SAĞLIK HİZMETLERİ LTD. ŞTİ. | Avrupa Yakası (ilçe belirtilmemiş) | www.elitasosgb.com.tr | iletisim@elitasosgb.com.tr | 0 212 727 44 22 | Web sitesi ölü: alan adı DNS''te çözülmüyor (apex+www, 31.07.2026 kontrolü). E-posta da büyük olasılıkla ölü. |
| 110 | TÜZEN İŞ SAĞLIĞI VE GÜVENLİĞİ HİZMETLERİ MAKİNA VE İNŞAAT SAN. VE TİC. LTD. ŞTİ. | Avrupa Yakası (ilçe belirtilmemiş) | www.tuzenosgb.com | bilgi@tuzenosgb.com | 0 212 438 12 51 | Web sitesi ölü: alan adı DNS''te çözülmüyor (apex+www, 31.07.2026 kontrolü). E-posta da büyük olasılıkla ölü. |
| 111 | UYGUN OSGB ORTAK SAĞLIK VE GÜVENLİK BİRİMİ HİZMETLERİ TİCARET LİMİTED ŞİRKETİ | Avrupa Yakası (ilçe belirtilmemiş) | www.uygunosgb.com | iletisim@uygunosgb.com | 0 212 438 51 30 | Web sitesi ölü: alan adı DNS''te çözülmüyor (apex+www, 31.07.2026 kontrolü). E-posta da büyük olasılıkla ölü. |

**Eleme kuralları ve kaç firmayı vurduğu:**

| Kural | Firma |
|---|---|
| Web sitesi ölü (alan adı DNS''te çözülmüyor) | 91 |
| Hedef profil dışı (holding/hastane/üniversite/OSB bünyesi **veya** çok illi zincir) | 19 |
| Kaynakta hiç iletişim bilgisi yok | 4 |

---', 'procedure', 'list', '3',
   0, 8170, '06f7444ebaeb71865dc86670efbc34dce27fe894c1b20aaf96fb537d3afa8396'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'ornekler/ISTANBUL-OSGB-LISTE.md', '§4.1',
   '4.1 İstanbul''da tahminen kaç OSGB var?', '| Tahmin | Kaynak | Güvenilirlik |
|---|---|---|
| **588** İstanbul (Türkiye geneli 2.152 aktif yetkili OSGB''nin %27''si) | [Bizim OSGB incelemesi](https://www.bizimosgb.com/bizim-osgb-olarak-is-sagligi-ve-guvenligi-ile-ilgili-olarak-istanbul-osgblerinin-yeterli-olup-olmadigina-dair-bir-inceleme-yaptik/), kaynak olarak "İSG-KATİP güncel verileri" gösteriliyor | **Orta** — İSG-KATİP''e atıf var ama **tarih yok**, doğrudan link yok |
| **584** İstanbul (207 Anadolu + 377 Avrupa) | istanbulosgblistesi.com kendi beyanı | **Orta** — ticari dizin, güncellik belirsiz |
| 553 İstanbul (Türkiye 2.173''ün %27''si), 2015 | aynı yazıda aktarılan eski veri | Düşük (eski) |
| Türkiye geneli ≈1.685 (2014) | [Dünya Gazetesi](https://www.dunya.com/ekonomi/bir-yilda-ikiye-katlanan-osgblerde-kizisan-rekabet-kaliteyi-tehdit-haberi-269655) — TEKLIF-V1 §1''de de bu veri kullanılmış | Düşük (2014) |

**Çalışma tahmini: İstanbul''da ~585 kayıtlı OSGB.** İki bağımsız kaynağın 584 ve 588''de buluşması bu sayıyı güçlendiriyor.
**Ancak bu, TEKLIF-V1 §10 Risk-5''te "araştırılmadı" denen açığı kapatmaz** — sayı hâlâ resmî olarak doğrulanmadı.', 'procedure', 'list', '4.1',
   0, 312, '95416e7ccf63517cd4dc20c326e1577e340513f44bbcdd6ad04a115eccaf3af5'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'ornekler/ISTANBUL-OSGB-LISTE.md', '§4.2',
   '4.2 Sen kaçına ulaştın?', '| Ölçü | Sayı | Oran |
|---|---|---|
| Dizinden çekilen ham kayıt | 367 | %63 (tahmini ~585 evrenin) |
| Kampanyaya uygun (AKTİF) | 256 | %44 |
| AKTİF **ve** e-postası olan → **fiilen gönderilebilir** | 238 | **%41** |

**Kapsama oranı: dizin evreninin ~%63''i çekildi; gerçek gönderilebilir kapsama ~%41.**', 'procedure', 'list', '4.2',
   0, 86, 'dfeffb14cb2bf09290f23a776a986034f92c7b8be5f46b0c8d49d076c2a8e68a'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'ornekler/ISTANBUL-OSGB-LISTE.md', '§4.3',
   '4.3 Neden eksik kaldı ve nasıl tamamlanır', '**Eksikliğin tek teknik sebebi:** ilçe sayfaları **30 kayıtta duruyor**; gerisi "DAHA FAZLA OSGB GÖSTER"
butonuyla AJAX ile yükleniyor ve sayfa çekimiyle alınamıyor. Sayfanın kendi beyan ettiği toplamla çekilen fark:

| İlçe | Sayfanın beyanı | Çekilen | Eksik |
|---|---|---|---|
| Başakşehir | 60 | 29 | 31 |
| Esenyurt | 41 | 29 | 12 |
| Ataşehir | 30+ | 29 | ? |
| Maltepe | 30 | 29 | ? |
| Tuzla | 31 | 29 | ? |
| Esenler | çok sayıda | 4 | ? |

**Tamamlama yolu (öncelik sırasıyla):**

1. **Resmî yol — kesin çözüm:** İSG-KATİP''e e-Devlet ile girip İstanbul yetkilendirilmiş OSGB listesini
   dışa aktar; ya da ÇSGB''ye **CİMER/bilgi edinme başvurusu** ile listeyi talep et. Yetki belge no sütunu da böyle dolar.
2. **Tarayıcı otomasyonu:** "DAHA FAZLA OSGB GÖSTER" butonu gerçek tarayıcıda tıklanarak kalan ~215 kayıt alınır
   (bu ortamda tarayıcı aracı yoktu; `curl` egress politikasıyla 403 aldı).
3. **Kalan ilçe sayfaları:** Adalar, Beykoz, Şile, Sultanbeyli, Arnavutköy, Büyükçekmece, Çatalca, Beyoğlu,
   Eyüp, Sarıyer, Silivri, Sultangazi henüz çekilmedi (dizinde sayfaları var).
4. **Çapraz kaynak:** turkiyeosgbplatformu.com ve osgblistesi.net farklı bir ağ/politikadan çekilerek birleştirilir.

---', 'procedure', 'list', '4.3',
   0, 338, '674cdea36fd94f83bbc765e311bdddb176a41ce263190d9505f5ae3fb078fd50');

insert into skill_chunks (version_id, doc, section, heading, body, kind, engine, step, evidence_count, token_estimate, sha256)
values ((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'ornekler/ISTANBUL-OSGB-LISTE.md', '§5.1',
   '5.1 Doluluk', '| Alan | Tüm kayıtlar (367) | AKTİF kayıtlar (256) |
|---|---|---|
| Firma adı | 367 (%100) | 256 (%100) |
| **E-posta (kurumsal)** | 338 (%92) | **238 (%93)** |
| **Telefon** | 359 (%98) | **252 (%98)** |
| Web sitesi | 355 (%97) | — |
| E-posta **ve** telefon birlikte | — | 234 (%91) |
| Yetki belge no | 0 (0%) | 0 (0%) |
| İlçe | 350 (%95) | — |', 'procedure', 'list', '5.1',
   0, 98, '9470318e432625cfe015037d0ab3e183f4de988cf4e886fee6f3be4132a63d7e'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'ornekler/ISTANBUL-OSGB-LISTE.md', '§5.2',
   '5.2 Örneklem doğrulaması — firmanın KENDİ sitesine karşı', '| Firma | Dizindeki e-posta | Kendi sitesinde | Sonuç |
|---|---|---|---|
| MERHABA İŞ GÜVENLİĞİ | info@merhabaosgb.com | info@merhabaosgb.com | **Aynı.** Telefon da aynı; ilçe (Üsküdar) doğrulandı |
| SENTEZ DENETİM OSGB | info@sentezosgb.com.tr | info@sentezosgb.com.tr | **Aynı.** Telefon aynı; ilçe (Ümraniye) doğrulandı |
| EFOR İŞ SAĞLIĞI | info@eforosgb.com | info@eforosgb.com | **E-posta aynı**, ama telefon farklı (dizin 0212 211 42 02 / site 0212 211 7 211) ve **adres Esenler** (dizin Şişli''ye koymuş) |
| KALE OSGB | ~~info@kaleosgb.com~~ | **info@kaleosgb.com.tr** | **FARKLI** — dizin yanlış. Tabloda site verisi kullanıldı |

**Örneklem sonucu: 4/4 firmanın e-postası doğrulandı, ancak 1/4''ünde dizin yanlış (%25 hata),
1/4''ünde ilçe yanlış (%25 hata).** Örneklem küçüktür (n=4) — oran bir tahmindir, kesin hata payı değildir.', 'procedure', 'list', '5.2',
   0, 234, '30852d9175ec2f3d3ee42d544a9f303d937c18d82abcd77af4fa2e2c9c81ae8d'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'ornekler/ISTANBUL-OSGB-LISTE.md', '§5.3',
   '5.3 Bilinen riskler', '| # | Risk | Ne yapılmalı |
|---|---|---|
| 1 | **Dizin bayat.** 91 alan adı (%25) DNS''te hiç çözülmüyor — bu kayıtların e-postaları da büyük olasılıkla ölü. | ELE edildi. Kalanlar için gönderim öncesi e-posta doğrulama (bounce testi) şart. |
| 2 | **İlçe = dizin kategorisi**, firmanın tescilli adresi değil. Efor örneğinde yanlış çıktı. | Yüz yüze/IRL temas planlanacaksa ilçe firma sitesinden teyit edilmeli. |
| 3 | **Firma büyüklüğü (5–25 çalışan) hiçbir satırda doğrulanmadı.** Açık kaynakta çalışan sayısı yok. | Görüşme öncesi elle bakılmalı; teklifin hedef profilinin ana filtresi budur. |
| 4 | **Tek il / çok il ayrımı kısmen tahminî.** Sadece `istanbul@` öneki ve şehirlerarası telefon gibi işaretlere bakıldı. | Yetki belgesi ili İSG-KATİP''ten teyit edilmeli. |
| 5 | **E-posta alan adı ≠ site alan adı** olan satırlar var (Not sütununda işaretli). | Bunlar öncelikli doğrulanmalı. |
| 6 | Bazı satırlarda telefon `444`''lü çağrı merkezi → firma hedeflenenden büyük olabilir. | Not sütununda işaretlendi, elenmedi. |

---', 'procedure', 'list', '5.3',
   0, 287, 'c18f8a8ddc2f5a7f2c810b53649636c006ea8e9edcc27cb24125c0e48b79873a'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'ornekler/ISTANBUL-OSGB-LISTE.md', '§6',
   '6. GÖNDERİM ÖNCESİ ZORUNLU ADIMLAR (TEKLIF-V1 §9)', 'Bu liste **olduğu gibi gönderime hazır değildir.** Teklifin yasal bölümü gereği:

1. **İYS kaydı ve ret kontrolü — pazarlıksız** (Yönetmelik m.6/6). Adresler gönderimden **önce** İYS''ye kaydedilip
   ret durumu sorgulanacak. Ret etmiş olana gönderim yapılamaz.
2. Her iletide **MERSİS no + ticaret unvanı + iletişim bilgisi + konu satırında nitelik ibaresi**
   ("tanıtım"/"bilgilendirme") + çalışan ret bağlantısı (m.8, m.9).
3. Ret gelirse **3 iş günü içinde** durdur ve **3 iş günü içinde** İYS''ye bildir (m.10, m.9/6).
4. Listede **yalnızca kurumsal posta kutusu** var — kişi adı içeren adresler bilerek toplanmadı. Bu ayrım korunmalı.
5. Gönderim öncesi **bounce/doğrulama taraması** yapılmalı: dizin bayat, %25 alan adı zaten ölü çıktı.

---', 'procedure', 'list', '6',
   0, 208, 'b87f20e3963e185d98f905ed8273aaa2b9039c6fbebfcd1b930af8032afd9719'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'ornekler/ISTANBUL-OSGB-LISTE.md', '§7',
   '7. DOSYALAR', '- `/home/claude/leads/ISTANBUL-OSGB-LISTE.md` — bu dosya
- `/home/claude/leads/istanbul-osgb.csv` — aynı veri (sütunlar: firma, ilce, web, email, telefon, kaynak_url, durum, not)', 'text', 'list', '7',
   0, 50, '58d57b2eddeff8d926adabd3fb6c3124bd37ca6cf1bb2931efbd3e9b5782700e'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'ornekler/OSGB-DIZI-V1.md', '⚠️ BU DOSYAYI OKURKEN BİLİNMESİ GEREKEN ',
   '⚠️ BU DOSYAYI OKURKEN BİLİNMESİ GEREKEN ÜÇ ŞEY', '1. **Referans müşteri yok. Sonuç kanıtı yok.** Dizide hiçbir yerde vaka çalışması, oran, "şu kadar
   müşterimiz" veya "%X artış" geçmiyor — çünkü ölçülmedi (teklif §7.2: *"Kaç yanıt geliyor?" → **AÇIK***).
   Dizinin tek kanıtı, alıcının kendi ilçesinde kendi gözüyle doğrulayabileceği **örnek hedef listesidir.**
2. **Motor ile Türk mevzuatı iki noktada doğrudan çakışıyor** (konu satırı nitelik ibaresi + zorunlu
   alt bilgi bloğu). Çakışma **gizlenmedi**; §0.4 ve §2.3''te yazılı. Çakışmada **mevzuat kazanır.**
3. **Örneklerdeki gözlem satırları DOĞRULANMAMIŞTIR.** Ben firmaların sitelerini açmadım. Her satır,
   Yusuf sayfayı açıp teyit ettikten sonra geçerlidir. Teyit edilmezse → **lead atlanır** (motor §3.6 F4).

---', 'procedure', 'offer', '',
   0, 203, 'b12c52da294128400d38f9dc7c14493b4bd005f65c682b4842c336bb782f630b'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'ornekler/OSGB-DIZI-V1.md', '§0',
   '0. GÖNDERİM ÖNCESİ ZORUNLU KONTROL LİSTESİ', '> Bu bölüm nezaket değil. Motor §7.0 + Anti-Spam Yasası §2 + teklif §9 + leads §6''nın birleşimi.
> **Bir kutu boşsa gönderim yok.**', 'text', 'offer', '0',
   0, 37, '9ac13f21f995d8887e82373a09e3b35a9ae82b200bc34ef894fa9b89e945350b'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'ornekler/OSGB-DIZI-V1.md', '§0.1',
   '0.1 KAPI A — YASAL (teklif §9 · pazarlıksız)', '| ☐ | Adım | Dayanak | Kim yapar |
|---|---|---|---|
| ☐ | **İYS marka kaydı Yusuf''un şirketi adına açıldı** — bu kampanyanın hizmet sağlayıcısı Recla/Yusuf''tur, müşteri değil | Yön. m.6/6 | Yusuf — **YAPILMADI** |
| ☐ | **238 adresin tamamı İYS''ye kaydedildi** | m.6/6 | Yusuf — elle |
| ☐ | **Ret kontrolü çalıştırıldı**; ret etmiş adresler listeden **çıkarıldı** | m.6/6 | Yusuf — elle |
| ☐ | Alıcıların tamamı **tacir/esnaf** (şirket) — gerçek kişi yok | m.6/3 | Liste zaten filtreli (leads §1.3/3) |
| ☐ | Alıcı adreslerinin tamamı **kurumsal/genel kutu**; `ad.soyad@` yok | KVKK maruziyeti | Liste zaten filtreli |
| ☐ | **Ticaret unvanı** metne yazıldı | m.8/2 | `[UNVAN]` — **BOŞ** |
| ☐ | **MERSİS numarası** metne yazıldı | m.8/2 | `[MERSİS]` — **BOŞ** |
| ☐ | **İletişim bilgisi** (adres + telefon + e-posta) metne yazıldı | m.8/2 | `[ADRES]` `[TELEFON]` — **BOŞ** |
| ☐ | **Konu satırında nitelik ibaresi** var (`Tanıtım:`) — 4 mesajın hepsinde | m.8/5 | §2.3''te uygulandı |
| ☐ | **Ret bağlantısı çalışıyor**: giriş istemeyen, tek tıkta ret alan, çalışan bir sayfa | m.9/4 | `[RET-BAGLANTISI]` — **BOŞ, KURULMADI** |
| ☐ | **Ret işleme prosedürü kurulu:** 3 iş günü içinde durdur + 3 iş günü içinde İYS''ye bildir | m.10, m.9/6 | Yusuf — elle, **kurulmadı** |
| ☐ | **Bastırma (suppression) listesi** dosyası var ve her gönderimden önce çapraz kontrol ediliyor | m.10 | **kurulmadı** |
| ☐ | Gün 8–12 **arama eskalasyonunun** yasal durumu incelendi *(bkz. §11 R-06 — İNCELENMEDİ)* | 6563 | **KARAR BEKLİYOR** |', 'gate', 'legal', '0.1',
   0, 424, '2c4ac83094ba0da6ad2827c08096cbef979b2fc951497aab70cfb633037015ca'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'ornekler/OSGB-DIZI-V1.md', '§0.2',
   '0.2 KAPI B — LİSTE ve TESLİM EDİLEBİLİRLİK', '| ☐ | Adım | Dayanak |
|---|---|---|
| ☐ | **Bounce/doğrulama taraması** yapıldı — dizin bayat, %25 alan adı zaten ölü çıktı | leads §5.3/1 |
| ☐ | E-posta alan adı ≠ site alan adı olan satırlar elle doğrulandı (Not sütununda işaretli) | leads §5.3/5 |
| ☐ | `444`''lü çağrı merkezi hattı olan firmalar gözden geçirildi — hedef profil 5–25 çalışan | leads §5.3/6 |
| ☐ | **Günlük hacim tavanı** belirlendi ve yazıldı → §1.4 | motor §8.2 (sayı vermiyor — operatör kararı) |
| ☐ | Gönderim `yusuf@recla.app` üzerinden; **tracking link yok, kısaltıcı yok, redirect yok** | motor §2.2 T1 |
| ☐ | Gövdede **tek link** (Yes Flow''da örnek liste); ret bağlantısı gövdede değil **alt bilgi bloğunda** | motor §2.2 T2 |
| ☐ | **Ek dosya yok** — hiçbir mesajda | motor §2.2 T3 |
| ☐ | Konu satırında **üst üste noktalama yok, ALL CAPS yok, tuhaf boşluk yok** | motor §2.2 T4 |
| ☐ | Prospect **tracker''a yazıldı** — dokunmadan önce | motor §1 Adım 0 |', 'gate', 'outreach', '0.2',
   0, 261, '90962e454030b3b510672035ae4057f4af8ca271d671d7b49f010d300d239388'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'ornekler/OSGB-DIZI-V1.md', '§0.3',
   '0.3 KAPI C — LEAD BAZINDA (her firma için ayrı ayrı, gönderimden önce)', '| ☐ | Adım | Dayanak |
|---|---|---|
| ☐ | Firmanın sitesi **fiilen açıldı** ve `<SAYFA>` etiketi teyit edildi | motor §3.4 adım 3 |
| ☐ | `<ACI>` o sayfada **10 saniyede** doğrulandı — tartışma gerekmiyor | motor §3.5 |
| ☐ | `<ACI>` üç testten geçti: **görünür / tek sayfada / karara bağlı** | motor §3.4 adım 4 |
| ☐ | `<FIRMA>` = sitede **kendilerine dedikleri marka adı** (ticaret unvanı değil) | motor §3.5 |
| ☐ | `<ALICI>` ismi **kullanılmadı** — `info@`''ya yazıyoruz, isim bilinmiyor | motor §3.4 adım 8 |
| ☐ | Friction bulunamadıysa → **lead atlandı**, zorlanmadı | motor §3.6 F4 |
| ☐ | §3.8''in **iki 10-saniye testi** geçildi (sistem seviyesi 7 soru + değişken seviyesi 6 soru) | motor §3.8 |', 'gate', 'meta', '0.3',
   0, 196, 'aee1c56137da985f089d47eb83e1b2ad8ffcfc21b96eb3d1622adb38030427d5'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'ornekler/OSGB-DIZI-V1.md', '§0.4',
   '0.4 ⚠️ MOTOR ↔ MEVZUAT ÇAKIŞMASI — çözülemez, yönetilir', '| # | Motor ne diyor | Mevzuat ne diyor | Karar |
|---|---|---|---|
| **Ç1** | Konu satırı **kampanya sinyali taşımayacak**, "pazarlama gibi okunursa tamamen yanlış" (§4.3/6-7, §2.2 T5) | Konu satırında **nitelik ibaresi zorunlu** (m.8/5) | **Mevzuat kazanır.** `Tanıtım:` ön eki kalır. Motorun 3–4 kelime kuralı **ön ekten sonrasına** uygulanır. Bedeli §10''da: açılma oranı yapısal olarak düşük olacak — bunu konu satırı hatası sanma (T9 tuzağı) |
| **Ç2** | Micro yes''ten sonra **hiçbir şey yazılmaz** — imza paragrafı bile friction (§4.1 Blok 5) | Her iletide unvan + MERSİS + iletişim + ret bağlantısı **zorunlu** (m.8/2, m.9/4) | **Mevzuat kazanır.** Alt bilgi, ayırıcı çizginin altında **yasal blok** olarak durur; gövdeye karışmaz, ikinci CTA içermez, tek satır bile satış dili taşımaz |
| **Ç3** | **Tek link** kuralı (§2.2 T2) | Ret bağlantısı zorunlu (m.9/4) | Gövdede **tek link**; ret bağlantısı yasal blokta sayılmaz. Yes Flow''da: 1 gövde linki + 1 ret linki = tavan |

---', 'procedure', 'legal', '0.4',
   0, 274, '26ff56a8d3b41a9cfc799126bf4c500c43582e638ace5f002bb42a1716c1ebc5'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'ornekler/OSGB-DIZI-V1.md', '§1',
   '1. CADENCE — gün gün tablo', '> Motorun yasası: **"We run cadence, not emotion."** (§1) · **Adım 0 atlanamaz:** prospect önce tracker''a.', 'procedure', 'outreach', '1',
   0, 30, '0f8a0ed0c2e2071b7a4208880f7c293a218419e09f4bf79418b5cdd3a3daa1c0'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'ornekler/OSGB-DIZI-V1.md', '§1.1',
   '1.1 Ana tablo — WRITTEN FIRST', '| Gün | Aksiyon | Bu temasın işi | Uzunluk kuralı | Motor § |
|---|---|---|---|---|
| **1** | **Mesaj 1** — İlk temas | Micro yes al: örnek listeyi üretip gönderme izni | Baz (83 kelime) | §4.1 |
| **2** | — | — | — | §2.1 L1 |
| **3** | **Takip 2** | Netlik ekle — aynı sorun, sıkılaştırılmış zincir | **#1''den kısa** (69) | §4.2.A |
| **4** | — | — | — | §2.1 L1 |
| **5** | **Takip 3** | Sıkıştır + sınır koy + (bu kampanyada) routing sorusu | **#2''den kısa** (44) | §4.2.B, §7.2 |
| **6** | — | — | — | §2.1 L1 |
| **7** | **Takip 4** | Binary karar, thread''i kapat | **Dizinin en kısası** (15) | §4.2.C |
| **7** | **CHECKPOINT** | Gün 1–7''de **herhangi** bir engagement var mı? (§1.4 listesi) | — | §7.3 |
| **8 / 10 / 12** | **ESKALASYON — bir kez** (Written → Calls) | Yol değiştir, daha sert basma | — | §1.2 · ⚠️ **§11 R-06 kapısı açılmadan çalıştırılmaz** |
| **14** | **KAPI** | **BOOKED / NURTURE(+30 gün) / CLOSE.** Üçüncü seçenek yok | — | §1.3 |
| **44** | Nurture teması (gün 14''te nurture seçildiyse) | Tek temas | — | §2.1 L6 |

**Gün dizisi:** `1 → 3 → 5 → 7 → [checkpoint] → 8 → 10 → 12 → 14`', 'gate', 'outreach', '1.1',
   0, 310, '8ab19e3d240f6fc36faa7f57485a328bdfb5ec375d54b9ce03c594b6f78e0314'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'ornekler/OSGB-DIZI-V1.md', '§1.2',
   '1.2 Sert tavanlar (Anti-Spam Yasası §2.1)', '| Yasa | Kural | Bu kampanyada karşılığı |
|---|---|---|
| **L1** | Prospect başına **günde 1 dokunuş** | Aynı gün ikinci mesaj yok, aynı gün e-posta + arama yok |
| **L2** | **7 günde max 4 touch** | Gün 1/3/5/7 — beşincisi yok |
| **L4** | **Hafta 1''de yol karıştırma** | Hafta 1 boyunca **sadece e-posta.** WhatsApp yok, Instagram yok, telefon yok |
| **L5** | **Bir kez eskale et** | Gün 8–12 aramaları tek eskalasyon penceresi. Sonrası yok |
| **L6** | **Gün 14 = nurture ya da close.** Nurture = **30 gün sonra** | "Gün 27 takibi" yok, "bir de şunu sorayım" yok |

> **Mutlak yasak (§0.5):** Panic multichannel — e-posta → DM → arama → WhatsApp → Instagram peş peşe.
> Bu tek bir şey haber verir: *"Pipeline''ım yok, spesifik olarak sana ihtiyacım var."*', 'gate', 'outreach', '1.2',
   0, 211, 'a363a6b5b508a19a2bcabe2f8d849072a832d9e340787d7e64ea3339dc04173a'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'ornekler/OSGB-DIZI-V1.md', '§1.3',
   '1.3 Cevap gelirse', '> **"Cadence is for no response. Branches are for response."** (§5)

Cevap geldiği an, **hangi gündeysen ol**, takip dizisi **durur** → §6 Cevap Dalları.
Micro yes geldiyse → §7 Olumlu Cevap Akışı.', 'procedure', 'outreach', '1.3',
   0, 55, '64be5a825fd9ec215fe660945db8e4034476c69b4ef5b87aa5b3d6bb1e05ff66'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'ornekler/OSGB-DIZI-V1.md', '§1.4',
   '1.4 HACİM PLANI — operatör kararı, motor sayı vermiyor', '> Motor §8.2: *"Günlük/haftalık hacim — kaç prospect''e gönderileceği söylenmiyor."* Bu bir boşluktur;
> aşağıdaki sayılar **motordan gelmez**, teklif §3 ve §10 Risk-1''in kısıtından türetilmiştir.

| Karar | Değer | Gerekçe |
|---|---|---|
| Kohort büyüklüğü | **30 firma** | Tek bağlı Gmail''den 250/hafta **doğrulanmadı** (teklif §3). Muhafazakâr başlanır |
| Aynı anda aktif kohort | **1** | Gün 1/3/5/7 × 30 = günlük tavan **30 gönderim** |
| Kohort başlangıcı | Haftada 1 yeni kohort | Bir önceki kohort eskalasyon bölgesindeyken (arama) yeni kohort e-postada olur |
| Toplam süre | 238 ÷ 30 ≈ **8 hafta** | — |
| İlk kohort sonrası zorunlu duraklama | **1. kohortun bounce + şikâyet verisi görülmeden 2. kohort başlamaz** | Motor §2.2 T8: cevaplar toptan düşerse metni değil **deliverability ve listeyi** kontrol et |

---', 'procedure', 'offer', '1.4',
   0, 230, 'd500dcd1a47f6eb91eaf916c478323842361dc03139360d40558b9e9485f7f6d'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'ornekler/OSGB-DIZI-V1.md', '§2',
   '2. MESAJ 1 — İlk temas (Gün 1)', '**Tek işi:** micro yes almak. Toplantı değil, görüşme değil, teklif değil.
**Micro yes = örnek hedef listesini üretip gönderme izni.** (motor §4.1)', 'text', 'offer', '2',
   0, 41, '81cb40eb8084039ed7046fa54e0a38519b78ae2dadc7f61c3879773390719eac'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'ornekler/OSGB-DIZI-V1.md', '§2.1',
   '2.1 Email X — sabit iskelet (Türkçe)', '> Email X = ekranda **göremediğin** kısım: yapı, duruş, düşünce sırası. Prospect''ler arası **sabit** kalır.
> Değişken **olmayanlar** (Email X''e ait): micro yes · teklif · time safety satırı. (motor §3.2)

```
Merhaba,

<SİTE> sitesinde <SAYFA> sayfanıza baktım. Tek bir şey dikkatimi çekti:
<ACI>.

Bu böyle olduğunda genelde şu oluyor: <TANIDIK-SEBEP>.
<SONUÇ-ZİNCİRİ>.

<İLÇE>''de, sizin hedeflediğiniz faaliyet tipinde kısa bir örnek hedef
listesi çıkarıp göndereyim. Nereden geldiği tek tek görünür, birkaç
dakikada bakılır. İşinize yaramazsa dikkate almayın, orada biter.

Hazırlayıp göndereyim mi?

—
<UNVAN> · MERSİS: <MERSİS>
<ADRES> · <TELEFON> · yusuf@recla.app
Bu iletileri almak istemiyorsanız: <RET-BAGLANTISI>
```

**Beş blok denetimi (motor §4.1):**

| Blok | Nerede | Kural | ✓ |
|---|---|---|---|
| 1 · Greeting | `Merhaba,` | Ek satır yok, iltifat yok, ısınma yok. **İsim yok** — bilmiyoruz, yanlış isim isimsizlikten kötüdür | ☑ |
| 2 · Observation | 2. paragraf | Tek sayfada tek spesifik sorun. Sakin dil, abartma yok, hakaret yok. *"Memorable through accuracy, not aggression."* | ☑ |
| 3 · Mechanics | 3. paragraf | Pattern dili, **conditional**. Sayı yok, oran yok, "ayda şu kadar kaybediyorsunuz" yok | ☑ |
| 4 · Free value | 4. paragraf | İlk mailde **gönderilmez, teklif edilir.** Kapsam küçük · hızlı yargılanır · **temiz çıkış** var | ☑ |
| 5 · Micro yes | Son satır | Tek CTA, tek satır, binary izin sorusu. Sonra **dur** | ☑ |', 'procedure', 'offer', '2.1',
   0, 405, '0d48afbf8f5e174ae4ee9cf07688b8b0bb41aaa8bd29f828be0866f938e165ab'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'ornekler/OSGB-DIZI-V1.md', '§2.2',
   '2.2 Variable Y — nasıl üretilir', '> Motor §3.4: **"This order matters because it prevents vague language."** Her lead''de bu 9 adım, bu sırayla.

| Adım | Bu kampanyada karşılığı | Geçerlilik kuralı |
|---|---|---|
| **1 · Sonraki adım** | İşletmenin kazanması için **işyerinin** yapması gereken tek aksiyon: OSGB hizmeti için o firmayla temasa geçmek | Adlandıramıyorsan spesifik olamazsın |
| **2 · Lane** | **Yeni yükümlü işyerinin sözleşmeye giden yolu.** Tek lane — pazarlamaya, siteye, SEO''ya kaymak yasak (R2) | Tek lane |
| **3 · `<SAYFA>`** | O aksiyonun yaşadığı tam sayfa: `İletişim` · `Teklif Al` · `Bize Ulaşın` — **hangisiyse o, siteden bakılır** | Bir yabancıyı tek cümleyle o sayfaya yönlendirebilir misin? |
| **4 · `<ACI>`** | **O sayfa, firmayı zaten bulmuş birine göre kurulu.** Henüz aramaya başlamamış işyeri için bir adım yok | 10 sn''de doğrulanabiliyor mu? Tek sayfada mı? Karara bağlı mı? |
| **5 · `<TANIDIK-SEBEP>`** | Alıcı davranışı: yükümlülüğü yeni doğan işyeri "OSGB" diye aramaya çıkmıyor; tebligat geliyor, ne soracağını bilmiyor, muhasebecisine ya da kendisine ilk ulaşan firmaya soruyor | Bir yabancı gerçek bir işyeri sahibini bunu yaparken **canlandırabiliyor mu?** |
| **6 · `<SONUÇ-ZİNCİRİ>`** | `ilk temas kurulmuyor → işyeri kime soracağını bilmiyor → ilk ulaşana soruyor → masaya ilk temas kuran oturuyor` | Tek zincir. **Sayı yok** |
| **7 · `<FIRMA>` + `<SİTE>`** | Sitede **kendilerine dedikleri** marka adı (ticaret unvanı değil) + temiz alan adı | *"Sitede kendilerine böyle mi diyorlar?"* |
| **8 · `<ALICI>`** | **KULLANILMIYOR.** `info@`''ya yazıyoruz, isim bilinmiyor. *"A wrong name is worse than no name."* | Para bahse girer miydin? Girmezsen yazma |
| **9 · Konu satırı** | **EN SON** yazılır → §2.3 | Micro yes''i aynalamalı |

**Framing kararı (motor §3.7):** Friction bir sonraki adımı **açıkça bloke ediyor** (temas hiç kurulmuyor)
→ **PAIN framing.** Ama gözlem **suçlama değil, tarif:** "sayfanız kötü" değil, "o sayfa şu kişi için kurulu".

**Kanıta en yakın choke point mi? (F3 — "always choose the choke point closest to money"):**
Evet. Bir OSGB için paraya en yakın nokta, sözleşme öncesi **ilk temasın kimden geldiği**dir.

---', 'gate', 'offer', '2.2',
   0, 600, 'fa4fe68529f259eda7af11d6a54bac17e6898d15221add83ba77556fd3b3f59e'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'ornekler/OSGB-DIZI-V1.md', '§3',
   'Variable Y — 3 örnek (listeden gerçek firmalar)', '> ⚠️ **Aşağıdaki `<ACI>` ve `<SAYFA>` değerleri DOĞRULANMAMIŞTIR.** Siteler açılmadı.
> Her satır, Yusuf sayfayı açıp 10 saniyede teyit ettikten sonra geçerlidir. Teyit edilemezse → **lead atlanır.**

| Alan | **Örnek 1** | **Örnek 2** | **Örnek 3** |
|---|---|---|---|
| Kayıt no (liste) | #17 | #43 | #72 |
| Ticaret unvanı | SEM ORTAK SAĞLIK VE GÜVENLİK BİRİMİ EĞİTİM DANIŞMANLIK HİZMETLERİ TİC. LTD. ŞTİ. | DENGE OSGB DANIŞMANLIK HİZMETLERİ SANAYİ VE TİCARET LİMİTED ŞİRKETİ | REHBER ORTAK SAĞLIK GÜVENLİK BİRİMİ TİC. LTD. ŞTİ. |
| `<FIRMA>` *(siteden teyit edilecek)* | SEM OSGB | Denge OSGB | Rehber OSGB |
| `<SİTE>` | semosgb.com | dengeosgb.com | rehberosgb.com |
| Adres | info@semosgb.com | info@dengeosgb.com | info@rehberosgb.com |
| `<İLÇE>` | Ataşehir | Başakşehir | Beylikdüzü |
| `<SAYFA>` *(teyit)* | İletişim | Teklif Al | Bize Ulaşın |
| `<ACI>` *(teyit)* | Sayfa, firmayı zaten bulmuş birine göre kurulu | Form, gelen talebi bekliyor; henüz aramamış işyeri için adım yok | Sayfa yalnızca kendisi arayana cevap veriyor |
| `<TANIDIK-SEBEP>` | Tebligat gelen işyeri "OSGB" diye aramaya çıkmıyor; muhasebecisine ya da kendisine ilk ulaşana soruyor | Aynı — **değişken değil, sabit pattern.** Motor R1: conditional davranış tarifi | Aynı |
| `<SONUÇ-ZİNCİRİ>` | İlk teması kim kurduysa masaya o oturuyor | Aynı | Aynı |
| `<ALICI>` | — (yok) | — (yok) | — (yok) |

> **Not:** 5. ve 6. alanlar üç örnekte de aynı. Bu **hata değil** — motor R1''e göre *recognizable reason*
> ve *consequence mechanics* nişe ait davranış kalıplarıdır, firmaya özel bilgi değildir. Firmaya özel
> olması gereken alanlar 3, 4 ve 7''dir; onlar **her lead''de tek tek doğrulanır.**', 'procedure', 'offer', '3',
   0, 465, 'ce97b77a0b12cfc9f4104ed29a2bfb71150a81b9099907e1ad7216e1ef3d218b'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'ornekler/OSGB-DIZI-V1.md', '§2.3',
   '2.3 Konu satırı — 5 alternatif + hangi kuralla seçildi', '> Motorun kuralı: **"You don''t write subject lines first. You write the body, then you label it."** (§4.3)
> **Zorunlu ön ek: `Tanıtım:`** — Yön. m.8/5, nitelik ibaresi. Ön ek pazarlıksızdır (§0.4 Ç1).
> Motorun 3–4 kelime kuralı **ön ekten sonraki** kısma uygulanır.

| # | Konu satırı | Kelime (ön ek hariç) | Kural denetimi | Sonuç |
|---|---|---|---|---|
| **1** | `Tanıtım: İletişim sayfanız — liste göndereyim mi?` | 6 | K1 ✗ (6>4) · K2 ✓ sade iş dili · **K3 ✓ CTA''yı aynalıyor** · K6 ✓ hype yok · **K8 ✓ ilk satır sözü anında karşılıyor** | ✅ **SEÇİLDİ** |
| 2 | `Tanıtım: Ataşehir listesi göndereyim mi?` | 4 | K1 ✓ · K3 ✓ · **K8 ✗** — ilk satır İletişim sayfasından bahsediyor, konu satırı listeden. Söz karşılanmıyor | ✗ |
| 3 | `Tanıtım: İletişim sayfanızda tek şey` | 4 | K1 ✓ · K8 ✓ · **K3 ✗** — CTA''yı (izin sorusunu) önizlemiyor, bait hissi verir | ✗ |
| 4 | `Tanıtım: SEM OSGB — Ataşehir listesi` | 4 | **K3 ✗** · **K8 ✗** · **K7 ✗** — firma adı + ilçe birleşimi mail-merge kokuyor, toplu kampanya sinyali | ✗ |
| 5 | `Tanıtım: kısa bir soru` | 3 | K1 ✓ · **K3 ✗** belirsiz · **"şablon soru" yaygın hatalar listesinde** | ✗ |

**Seçim gerekçesi:** İki **sert** kural (K3 CTA mirror, K8 subject bir sözdür) yalnızca 1''de birlikte
sağlanıyor. K1 (3–4 kelime) motorun kendi ifadesiyle esnek: *"Anlam kaybetmeden 3–4 kelime olmuyorsa
sıkı tut ama şişirme."* İki sert kuralı korumak için yumuşak kural feda edildi.

**3 aşamalı test (§4.3):**
- **Test 1 (normal iş mesajı mı?):** Ön ek olmasa geçerdi. **`Tanıtım:` ile geçmiyor** — mevzuat gereği kabul edildi (§0.4 Ç1).
- **Test 2 (mirror):** ✓ İzin sorusunu önizliyor.
- **Test 3 (sahte kişiselleştirme):** ✓ İsim zaten yok; isim çıkarınca çökecek bir yapı kurulmadı.', 'procedure', 'legal', '2.3',
   0, 481, 'b6117f66e29c721403f9fb6e3d6e8292a6b619365913f4bda4e9d37928b7bfe7'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'ornekler/OSGB-DIZI-V1.md', '§2.4',
   '2.4 TAM ÖRNEK — SEM OSGB (Ataşehir), doldurulmuş', '**Kime:** `info@semosgb.com`
**Kimden:** `yusuf@recla.app`
**Konu:** `Tanıtım: İletişim sayfanız — liste göndereyim mi?`

```
Merhaba,

semosgb.com sitesinde İletişim sayfanıza baktım. Tek bir şey dikkatimi
çekti: o sayfa, sizi zaten bulmuş birine göre kurulu.

Bu böyle olduğunda genelde şu oluyor: yükümlülüğü yeni doğan bir işyeri
"OSGB" diye aramaya çıkmıyor — tebligat geliyor, ne soracağını bilmiyor,
muhasebecisine ya da kendisine ilk ulaşan firmaya soruyor. İlk teması kim
kurduysa masaya o oturuyor.

Ataşehir''de, sizin hedeflediğiniz faaliyet tipinde kısa bir örnek hedef
listesi çıkarıp göndereyim. Nereden geldiği tek tek görünür, birkaç
dakikada bakılır. İşinize yaramazsa dikkate almayın, orada biter.

Hazırlayıp göndereyim mi?

—
[TİCARET UNVANI] · MERSİS: [MERSİS NO]
[AÇIK ADRES] · [TELEFON] · yusuf@recla.app
Bu iletileri almak istemiyorsanız: [RET-BAGLANTISI]
```

> **Gövde: 83 kelime** (yasal blok hariç) · **Link sayısı (gövde): 0** · **Ek dosya: yok** ·
> **İsim kullanımı: yok** · **Micro yes: tek satır, binary**', 'procedure', 'meta', '2.4',
   0, 289, '183fad6e8038c39e80c7f35b3f304953bf73b2c9ce050f9927239b1d35d32c78'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'ornekler/OSGB-DIZI-V1.md', '§2.5',
   '2.5 Motor eşleşmesi — hangi kural hangi satırı doğurdu', '| Satır | Motor kuralı | § |
|---|---|---|
| `Merhaba,` (tek başına, isimsiz) | Blok 1: "Ek satır yok, iltifat yok, ısınma yok" + Adım 8: "A wrong name is worse than no name" | §4.1, §3.4 |
| `semosgb.com sitesinde İletişim sayfanıza baktım` | Blok 2 credibility lock: baktığını **saldırmadan** kanıtlar; `<SAYFA>` spesifik | §4.1 |
| `Tek bir şey dikkatimi çekti` | R3 **One friction only** — liste değil, audit değil | §3.3 |
| `o sayfa, sizi zaten bulmuş birine göre kurulu` | R5 **No judgmental language** — gözlem, suçlama değil. "Observation vs Accusation" | §3.3, §3.7 |
| `Bu böyle olduğunda genelde şu oluyor` | Blok 3 Mechanics: **pattern dili, conditional.** Analitik gördüğünü iddia etmiyor | §4.1 |
| `yükümlülüğü yeni doğan bir işyeri "OSGB" diye aramaya çıkmıyor…` | Adım 5 **recognizable reason** — davranış, pazarlama cümlesi değil. Testi: canlandırılabiliyor | §3.4 |
| `İlk teması kim kurduysa masaya o oturuyor.` | Adım 6 **consequence mechanics** — tek zincir, **sayı yok** | §3.4, R4 |
| `kısa bir örnek hedef listesi çıkarıp göndereyim` | Blok 4: free value **gönderilmez, teklif edilir.** Kapsam küçük (tek ilçe, tek faaliyet tipi) | §4.1 |
| `birkaç dakikada bakılır` | Blok 4 **fast to judge** + time safety satırı (Email X mülkiyeti) | §4.1, §3.2 |
| `İşinize yaramazsa dikkate almayın, orada biter.` | Blok 4 **safe to decline** — temiz çıkış | §4.1 |
| `Hazırlayıp göndereyim mi?` | Blok 5 **micro yes** — tek soru, tek satır, binary, sonra dur | §4.1 |
| Konu satırı | R6 + K3 CTA mirror + K8 | §3.3, §4.3 |
| Yasal blok | ⚠️ **Motor dışı** — Yön. m.8/2, m.9/4. Motorun "sonrasında hiçbir şey yazma" kuralına istisna (§0.4 Ç2) | teklif §9 |

**Yasak listesi denetimi (motor §2.3):** Garanti yok ☑ · Onların trafiğinden/dönüşümünden bahsetmek yok ☑ ·
AI buzzword yok ☑ · "Full audit"/"strateji seansı" yok ☑ · **Görüşme talebi yok** ☑ · Aciliyet yok ☑ ·
Abartı yok ☑ · Hype yok ☑ · Sayı iddiası yok ☑ · Servis/paket anlatımı yok ☑ · Yargılayıcı ton yok ☑ ·
İkinci CTA yok ☑

---', 'gate', 'legal', '2.5',
   0, 558, '93d97b4bf49b7e3613374c9837d2f772e2367103cd83770ae22508a4283612a2'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'ornekler/OSGB-DIZI-V1.md', '§3',
   '3. TAKİP 2 (Gün 3) — "clarity, not pressure"', '**Tek işi:** Sorunu neden işaret ettiğini yeniden ifade edip **sonucu bariz hale getirmek**, sonra
**aynı micro yes''i tekrarlamak.** (motor §4.2.A)

> **Neden işler:** Çoğu işletme sahibi ilk maile **reddettiği için değil, boğulduğu için** cevap vermez.', 'text', 'meta', '3',
   0, 71, '2b0419a400ed12493c6c6c1bd34d659687045cc135387771a8addb46395ba40c'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'ornekler/OSGB-DIZI-V1.md', '§3.1',
   '3.1 Email X — sabit iskelet', '```
Merhaba,

<SAYFA> sayfanızla ilgili notumun üzerine yazıyorum.

O noktayı pratik bir sebeple işaret etmiştim: <ACI-YENİDEN-İFADE>.
Bu tip bir boşluk genelde aynı sonucu veriyor.

<SIKILAŞTIRILMIŞ-ZİNCİR>.

Göndereceğim şey sadece <İLÇE>''den kısa bir örnek hedef listesi ve o
listeden ilk temasın nasıl kurulduğu — tek sayfa.

Hazırlayıp göndereyim mi?

—
[yasal blok]
```', 'procedure', 'meta', '3.1',
   0, 105, '64fa2e7c0611262f4ed8141fc15c3302563b4ffbdd06d64b16eb40cd14f308cd');

insert into skill_chunks (version_id, doc, section, heading, body, kind, engine, step, evidence_count, token_estimate, sha256)
values ((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'ornekler/OSGB-DIZI-V1.md', '§3.2',
   '3.2 Variable Y — iki kategori (motor §4.2.A)', '| Kategori | Alanlar | Bu mesajda ne oluyor |
|---|---|---|
| **AYNEN KALIR** | `<FIRMA>` · `<SAYFA>` · `<ACI>` | **Yeni bir sorun üretilmez.** Aynı sayfa, aynı friction, aynı çerçeve |
| **SIKILAŞTIRILIR** | recognizable reason · consequence mechanics | Yeni sebep icat edilmez — **daha bariz** hale getirilir. Test: *"Pazarlama yapmayan biri anında anlıyorsa geçer"* |

- **Sıkılaştırılmış sebep:** `sayfa, sizi arayan için çalışıyor — sizi henüz aramayan için değil`
  (tek alıcı aksiyonu + tek tereddüt tetikleyicisi + çok düz dil)
- **Sıkılaştırılmış zincir:** `Yükümlülük doğuyor → işyeri kime soracağını bilmiyor → ilk ulaşana soruyor
  → sıra size geldiğinde konu çoktan kapanmış oluyor` — "waste" evrenseldir, reklam bütçesi iddia edilmeden kullanılır', 'procedure', 'outreach', '3.2',
   0, 212, '2b1d646c2239454fe4535096a9b6f0a2e0ba97a82d082564fd4efd84e3aaa819'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'ornekler/OSGB-DIZI-V1.md', '§3.3',
   '3.3 Konu satırı', '**Aynı thread''e cevap verilir → konu satırı değişmez:**
`Re: Tanıtım: İletişim sayfanız — liste göndereyim mi?`

- Nitelik ibaresi `Re:` ön ekiyle **korunur** (m.8/5 ☑)
- Motor T10 **tek değişken testi**: konu satırı sabit tutulunca gövde değişiminin etkisi ölçülebilir
- Motor K3 CTA mirror: micro yes **değişmediği** için konu satırı da değişmez ☑', 'procedure', 'legal', '3.3',
   0, 97, '8880afb359170c92f7e2cf2aeda87ce3e04fd6b558f7f711b22a4106d6449222'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'ornekler/OSGB-DIZI-V1.md', '§3.4',
   '3.4 TAM ÖRNEK — SEM OSGB', '**Konu:** `Re: Tanıtım: İletişim sayfanız — liste göndereyim mi?`

```
Merhaba,

İletişim sayfanızla ilgili notumun üzerine yazıyorum.

O noktayı pratik bir sebeple işaret etmiştim: sayfa, sizi arayan için
çalışıyor — sizi henüz aramayan için değil. Bu tip bir boşluk genelde
aynı sonucu veriyor.

Yükümlülük doğuyor, işyeri kime soracağını bilmiyor, ilk ulaşana soruyor,
sıra size geldiğinde konu çoktan kapanmış oluyor.

Göndereceğim şey sadece Ataşehir''den kısa bir örnek hedef listesi ve o
listeden ilk temasın nasıl kurulduğu — tek sayfa.

Hazırlayıp göndereyim mi?

—
[TİCARET UNVANI] · MERSİS: [MERSİS NO]
[AÇIK ADRES] · [TELEFON] · yusuf@recla.app
Bu iletileri almak istemiyorsanız: [RET-BAGLANTISI]
```

> **Gövde: 69 kelime** — Mesaj 1''in (83) **altında** ☑ (motor §4.2.A kural 1)', 'procedure', 'outreach', '3.4',
   0, 220, 'cb0efdf54640591704a0b7fc56ebe81dcf60fa5080a57ac6e0ceb5a3fbbaf541'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'ornekler/OSGB-DIZI-V1.md', '§3.5',
   '3.5 Motor eşleşmesi', '| Satır | Motor kuralı | § |
|---|---|---|
| `…notumun üzerine yazıyorum.` | Blok 1 **Acknowledge the follow up** — tek satır, nötr. Özür yok, **"gördünüz mü?" yok** | §4.2.A |
| `O noktayı pratik bir sebeple işaret etmiştim` | Blok 2 **Restate the reason** — neden önemli olduğunu operatör pattern''iyle açıkla | §4.2.A |
| `Bu tip bir boşluk genelde aynı sonucu veriyor.` | **Birebir kilit hamle:** "işletme başarısız" demiyorsun, "bu tip sorun genelde aynı sonucu yaratır" diyorsun | §4.2.A |
| `Yükümlülük doğuyor, … konu çoktan kapanmış oluyor.` | Blok 3 **Consequence mechanics** — daha direkt zincir. **Sayı yok, dönüşüm oranı yok, abartı yok** | §4.2.A |
| `Göndereceğim şey sadece … — tek sayfa.` | Blok 4 **Restate value tek cümlede** — neyi değiştireceğin ve neden | §4.2.A |
| `Hazırlayıp göndereyim mi?` | **Micro yes BİREBİR aynı** — motor bunu 4 ayrı derste tekrar eder | §4.2.D |

**Kural denetimi (7/7):** #1''den kısa ☑ · Aynı sorun/lane/adım ☑ · **Görüşme, takvim, paket, fiyat,
uygulama geçmiyor** ☑ · İç veri ima edilmiyor ☑ · Kızgın değil, passive-aggressive tek kelime yok ☑ ·
Aynı micro yes ☑ · Şirket içinde utanmadan forward edilebilir ☑

---', 'procedure', 'offer', '3.5',
   0, 324, '5fd9d8417418c7679885b171fbca2682ba55c23df3572ab54eccdb7b2562b1c9'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'ornekler/OSGB-DIZI-V1.md', '§4',
   '4. TAKİP 3 (Gün 5) — "compression + boundary"', '**Tek işi:** Thread''i **tek friction + tek outcome + tek küçük evet**''e sıkıştırmak ve
**sonsuza kadar dürtmeyeceğini** bildirmek. Bu sınır tehdit değil, **saygıdır.** (motor §4.2.B)

> **"Confidence isn''t attitude. Confidence is restraint."**', 'text', 'meta', '4',
   0, 68, 'cb80f7c72bb07b7638073d9b2676ad502af11da57e4f7c997cb463317cd8aa24'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'ornekler/OSGB-DIZI-V1.md', '§4.1',
   '4.1 ⚠️ Bu kampanyaya özel: routing satırı eklenir', 'Motor §7.2, gün 5 için iki dersin çakışmasını çözerken **koşullu bir varyant** tanımlıyor:

> *"Routing sorusu koşullu varyanttır: yalnızca yanlış kişide olduğundan şüpheleniyorsan
> (**ör. `info@`''ya yazdın**, imza gelmiyor, kim olduğu belirsiz) ŞABLON 5''in Blok 2''sinden önce
> tek satır routing sorusu eklersin."*

**Bu kampanyada koşul birebir gerçekleşiyor: 238 adresin tamamı `info@`/`bilgi@`/`satis@`.**
→ Routing satırı **eklenir**, Blok 1 ile Blok 2 arasına, **tek satır** olarak.', 'procedure', 'meta', '4.1',
   0, 136, 'fee12c74f98d1b6c8d4d7130fe440a086ef87d6d06fac8ffb6187bcd38372864'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'ornekler/OSGB-DIZI-V1.md', '§4.2',
   '4.2 Email X — sabit iskelet', '```
Merhaba,

Bu konudaki son hatırlatmam — sürekli takip etmeyeceğim.

Bu tarafa bakan kişi siz değilseniz, kimin baktığını yazmanız yeterli.

Göndereceğim tek şey şu: <TEK-ACI-ETİKETİ> ve <İLÇE>''de <TEK-SONUÇ>
için ne gerektiği.

Değerlendirmesi dakikalar sürer, bir proje değil.

Hazırlayıp göndereyim mi?

—
[yasal blok]
```', 'procedure', 'outreach', '4.2',
   0, 92, '11cf4739c4547e3ba054e415969ffeea973fd77d5d78c1c881dfdeff4af38753'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'ornekler/OSGB-DIZI-V1.md', '§4.3',
   '4.3 Variable Y — üç kategori (motor §4.2.B)', '| Kategori | Alanlar | Bu mesajda |
|---|---|---|
| **AYNEN KALIR** | `<FIRMA>` · `<SAYFA>` · `<ACI>` | Gün 5, aynı noktanın sıkıştırılmasıdır |
| **SIKIŞTIRILIR** | `<TEK-ACI-ETİKETİ>` + `<TEK-SONUÇ>` | Geniş açıklama **tek etikete** çevrilir |
| **TAMAMEN ÇIKARILIR** | recognizable reason · consequence mechanics · uzun sorun açıklaması | Bunları önceki temaslarda **zaten hak ettin** |

- **`<TEK-ACI-ETİKETİ>`** = `İletişim sayfanızın gelen talebi beklemesi`
  → Test: *sahibi sayfada nerede yaşadığını **anında canlandırabiliyor mu?*** ☑ Kategori terimi değil, operatör dili
- **`<TEK-SONUÇ>`** = `yeni sözleşme talebi`
  → Test: *sonuç **tam olarak o sayfanın amacı** mı?* ☑ İletişim/Teklif Al sayfasının varlık sebebi budur.
  Geniş bir "iş iyileşmesi" değil

**3 dakika kredibilite kuralı (§4.2.B):** Preview gerçekten küçük — **tek ilçe, tek faaliyet tipi,
tek sayfa liste.** Bu yüzden "dakikalar sürer" iddiası inandırıcı. Preview büyüseydi bu satır
güvensizlik tetiklerdi ve yumuşatılması gerekirdi.', 'procedure', 'offer', '4.3',
   0, 281, '5d7f4bc8322fb0aa86919ea6823402bc43be91e6b7ff50d2e8e1d996e98b3732'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'ornekler/OSGB-DIZI-V1.md', '§4.4',
   '4.4 TAM ÖRNEK — SEM OSGB', '**Konu:** `Re: Tanıtım: İletişim sayfanız — liste göndereyim mi?`

```
Merhaba,

Bu konudaki son hatırlatmam — sürekli takip etmeyeceğim.

Bu tarafa bakan kişi siz değilseniz, kimin baktığını yazmanız yeterli.

Göndereceğim tek şey şu: İletişim sayfanızın gelen talebi beklemesi ve
Ataşehir''de yeni sözleşme talebi için ne gerektiği.

Değerlendirmesi dakikalar sürer, bir proje değil.

Hazırlayıp göndereyim mi?

—
[TİCARET UNVANI] · MERSİS: [MERSİS NO]
[AÇIK ADRES] · [TELEFON] · yusuf@recla.app
Bu iletileri almak istemiyorsanız: [RET-BAGLANTISI]
```

> **Gövde: 44 kelime** — Takip 2''nin (69) **altında** ☑', 'procedure', 'outreach', '4.4',
   0, 170, '6b48ed235fd6b1d0a9431aa89e528c4af9e06c4e6d21c8c00ad32c5319992ca1'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'ornekler/OSGB-DIZI-V1.md', '§4.5',
   '4.5 Motor eşleşmesi', '| Satır | Motor kuralı | § |
|---|---|---|
| `Bu konudaki son hatırlatmam — sürekli takip etmeyeceğim.` | Blok 1 **son faydalı dürtüş işareti.** Özür yok, şikâyet yok, "maillerimi gördünüz mü?" yok | §4.2.B |
| `Bu tarafa bakan kişi siz değilseniz…` | **§7.2 koşullu routing varyantı** — `info@` koşulu gerçekleşti | §7.2 |
| `Göndereceğim tek şey şu: …` | Blok 2 **teklifi odaklı preview olarak yeniden söyle.** *"If you can''t state your scope in one sentence, your scope is too big."* | §4.2.B |
| `Değerlendirmesi dakikalar sürer, bir proje değil.` | Blok 3 **time safety** — birebir "minutes, not a project" | §4.2.B |
| `Hazırlayıp göndereyim mi?` | Blok 4 **micro yes DEĞİŞMEZ**, tek CTA, sonra yazmayı kes | §4.2.B |

**Son duygu testi:** *"Bunu cevaplamak kolay ve görmezden gelirsem dürtmeyi bırakacak."* ☑

---', 'procedure', 'offer', '4.5',
   0, 228, 'da36d3fdf76f9f0ea302bf2d86d53cc66c6ae42c7aa0a55e6e25b1b3555fdbb0'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'ornekler/OSGB-DIZI-V1.md', '§5',
   '5. TAKİP 4 (Gün 7) — "binary close"', '**Tek işi:** Önlerine **tek kelimeyle cevaplanabilir** nihai bir karar koymak. **İkna değil, kapanıştır.**

> **Neden çalışır:** İşletme sahipleri seni iyileşmeden nefret ettikleri için değil,
> **bir süreç açmak istemedikleri için** görmezden geliyorlar. Bu mail o korkuyu kaldırır:
> *"Bu bir süreç değil, bir karar."* (motor §4.2.C)', 'text', 'meta', '5',
   0, 94, '9b8f675b162e7c0a98eb521df5b55ee53239b1d0d43cff3b6b493d1cdcaf1a95'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'ornekler/OSGB-DIZI-V1.md', '§5.1',
   '5.1 Email X — sabit iskelet', '```
Merhaba,

Bu konuyu benim tarafımda kapatıyorum.

<FIRMA> için hazırlayıp göndereyim mi?

—
[yasal blok]
```', 'procedure', 'meta', '5.1',
   0, 32, '76345d91c255d88542320ae4fd59007f75986bcaf0f3fbe5c5daecdf856fe37b'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'ornekler/OSGB-DIZI-V1.md', '§5.2',
   '5.2 Variable Y — dizinin EN KÜÇÜK seti (motor §4.2.C)', '| VAR | YOK |
|---|---|
| `<FIRMA>` — **zorunlu** | `<SAYFA>` |
| free value (sadece adı) | `<ACI>` |
| binary soru | recognizable reason |
| | consequence mechanics |
| | inceleme süresi |
| | **başka hiçbir şey — opsiyonel değişken YOK** |', 'procedure', 'meta', '5.2',
   0, 67, 'ad498aa6d2582b3858019370494a1e398d336b0e6dee0bdb9d400535ffbda029'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'ornekler/OSGB-DIZI-V1.md', '§5.3',
   '5.3 TAM ÖRNEK — SEM OSGB', '**Konu:** `Re: Tanıtım: İletişim sayfanız — liste göndereyim mi?`

```
Merhaba,

Bu konuyu benim tarafımda kapatıyorum.

SEM OSGB için o örnek listeyi hazırlayıp göndereyim mi?

—
[TİCARET UNVANI] · MERSİS: [MERSİS NO]
[AÇIK ADRES] · [TELEFON] · yusuf@recla.app
Bu iletileri almak istemiyorsanız: [RET-BAGLANTISI]
```

> **Gövde: 15 kelime** — dizinin en kısası ☑', 'procedure', 'meta', '5.3',
   0, 101, '1ffb7c7ef57ca13776df85eb53ec876e0a3b52f92f95b15730fbc9571a6eb953'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'ornekler/OSGB-DIZI-V1.md', '§5.4',
   '5.4 Motor eşleşmesi', '| Satır | Motor kuralı | § |
|---|---|---|
| `Merhaba,` | Blok 1. **Önceki temaslarda isim kullanmadıysan burada zorlama** — kullanmadık | §4.2.C |
| `Bu konuyu benim tarafımda kapatıyorum.` | Blok 2 **finality marker.** Duygusal değil, tehdit değil — bir sınır. Düz anlamı: *"I''m not chasing you, I''m closing this thread — unless you want the preview"* | §4.2.C |
| `SEM OSGB için o örnek listeyi hazırlayıp göndereyim mi?` | Blok 3 **binary question** + `<FIRMA>` zorunlu + **micro yes değişmedi.** Sonra **yazmayı kes** | §4.2.C, §4.2.D |

**Gün 7 mutlak kuralı:** *"Don''t patch up your failures from earlier emails on day seven."*
Gün 7 temiz kalır; önceki adımlar **bir sonraki döngüde** düzeltilir. **Gün 7''den sonra cevap yoksa thread biter.**

---', 'procedure', 'meta', '5.4',
   0, 210, '9086655c800945a771c8b4a58ca4ea98605637e2524c2a60e7453b603f49665e'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'ornekler/OSGB-DIZI-V1.md', '§6',
   '6. CEVAP DALLARI — gelen her cevap tipine hazır karşılık', '> **ÇEKİRDEK KURAL:** *"Cadence is for no response. Branches are for response."*
> Cevap geldiği an **hangi gündeysen ol, takip dizisini durdurursun.** (motor §5)
>
> **İtiraz önleme notu (`02` §8.0):** Motor `03` §0.1.5 outreach''te itiraz karşılamayı **yasaklıyor.**
> Bu yüzden itirazlar e-postada **paragrafla değil, yapıyla** önleniyor: time safety satırı, temiz çıkış,
> sıfır sayı iddiası, yasal blok. `02` §6 Değer Çerçevesi (maliyet → sonuç → kaldıraç) ve `02` §8.1''in
> 3 önleme sorusu **e-postaya girmez** — yeri **karar görüşmesidir.**

| Gelen cevap tipi | Örnek cümle | Verilecek karşılık (tam metin) | Sonraki adım |
|---|---|---|---|
| **1 · İLGİ VAR** (Branch 1 → BOOK) | "Görüşelim" · "Detay gönderin" · "Ne yapıyorsunuz tam olarak?" · "Bizi arayın" | `Merhaba,`<br><br>`En kolayı 10 dakika. Salı 10:30 veya Çarşamba 15:00 — hangisi uyar?` | **Aynı gün cevapla.** Açıklama yok, doğrudan booking. Takvime girmezse §6 no-show değil, Branch 2 micro cadence |
| **2 · FİYAT SORDU** (yine Branch 1) | "Fiyat nedir?" · "Ne kadar tutuyor?" | `Merhaba,`<br><br>`Fiyat kapsama göre değişiyor; kapsamı görmeden sayı vermek doğru olmaz.`<br><br>`En kolayı 10 dakika — orada net rakam veririm. Salı 10:30 veya Çarşamba 15:00?` | **Yazıda fiyat verilmez** (motor §8.2: yazılı outreach''te fiyattan bahsetmek yasak). Görüşmede **duraksamadan** söylenir: 45.000 TL kurulum + 14.000 TL/ay, pilot 33.000 TL (teklif §12) |
| **3 · ŞU AN DEĞİL** (Branch 3 → NURTURE) | "Gelecek çeyrek bakarız" · "Şu an çok yoğunuz" · "Bir ay sonra yazın" | `Anladım.`<br><br>`Bu ne zaman tekrar öncelik hâline gelir — önümüzdeki ay mı, önümüzdeki çeyrek mi?`<br><br>*(tarih gelince:)*<br>`Harika, [TARİH] tekrar döneceğim.` | Bu **red değil, zamanlama kısıdı.** Tarihi al, kilitle, **temiz çık.** Normal cadence''i bırak, nurture''a al. ⚠️ Nurture temasından önce **İYS ret kontrolü tekrarlanır** |
| **4 · İLGİLENMİYORUM** (Branch 4 → CLOSED) | "İlgilenmiyoruz" · "İhtiyacımız yok" | *(ton izin veriyorsa, TEK routing sorusu:)*<br>`Anladım. Kapatmadan önce — bu konuya bakan başka biri var mı, yoksa net bir hayır mı?` | **Kesin veya sert ise hiçbir şey yazma, anında kapat.** Savunma yok, kovalama yok, tartışma yok. **Closed means closed** |
| **5 · KİM OLDUĞUNU SORDU** | "Siz kimsiniz?" · "Hangi firmadansınız?" | `Merhaba,`<br><br>`Yusuf [SOYAD] — [TİCARET UNVANI]. OSGB''ler için hedef liste çıkarıp yeni yükümlü işyerleriyle ilk temasın kurulmasıyla ilgileniyorum.`<br><br>`Ataşehir''den kısa bir örnek liste hazırlayıp göndereyim mi?` | **Tek satır kimlik + aynı micro yes.** Motorda ayrı dal yok; en yakın karşılık Branch 2 (soft interest). **"AI satış robotu" denmez** — sonuç dilinde kalınır (`02` §6.6 no tool names) |
| **6 · "BİLGİ GÖNDER"** = **PERMISSION YES** | "Gönderin bakalım" · "Evet, gönderin" · "Görelim" | → **§7 Olumlu Cevap Akışı** çalıştırılır | **Aynı gün.** *"A yes reply is a window"* — geç cevap thread''i öldürür |
| **7 · RET TALEBİ** ⚖️ | "Listenizden çıkarın" · "Bir daha yazmayın" · "Stop" | `Anladım, iletişimi durdurdum. İyi çalışmalar.` | **Yasal yol, motor değil:** ① adres **anında** bastırma listesine ② **3 iş günü içinde** gönderim durdurulur (m.10) ③ **3 iş günü içinde** İYS''ye bildirilir (m.9/6) ④ nurture dâhil **bir daha asla** temas. Bu tek satırlık teyit **ticari ileti değildir** — içinde teklif, soru, CTA olamaz. Motor: *"Tartışma. Lead''i çıkar ve ilerle"* |
| **8 · YANLIŞ KİŞİ / YÖNLENDİRME** | "Ben bakmıyorum, X Bey''e yazın" | `Teşekkürler, ona yazarım.` | Yeni adres **kişi adı içeriyorsa** → KVKK filtresi: bu adres listeye **alınmaz**, ancak kişi kendisi yazarsa cevaplanır. Kurumsal adresse → **yeni prospect olarak tracker''a, gün 1''den başlar** ve önce İYS kontrolü yapılır |', 'gate', 'legal', '6',
   0, 1033, '006af575049e6a4793d441af8e2787e077022c60433ee6261474803994843140'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'ornekler/OSGB-DIZI-V1.md', '§6.1',
   '6.1 Dal seçim matrisi (tek bakışta)', '| Cevapta ne var? | Dal | İlk hamle | Süre |
|---|---|---|---|
| Net ilgi / soru / "göster" / yönlendirme / takvim talebi | **1** | Booking | **Aynı gün** |
| İlgi var ama taahhüt yok — "belki", "meşgulüz", "ne demek istiyorsunuz?" | **2** | Micro cadence (§6.2) | Hızlı — **çürür** |
| Zaman çerçevesi verdi | **3** | Tarih al, kilitle, çık | Nurture |
| Sert hayır / "stop" | **4** | Tek kapanış (veya hiç) | **Anında kapat** |', 'procedure', 'outreach', '6.1',
   0, 120, 'a00866067dfa3128b94f196e8aea54aa2ca2da289a1c35faa077909ad24b809e'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'ornekler/OSGB-DIZI-V1.md', '§6.2',
   '6.2 Branch 2 — Booking micro cadence (soft interest için, 3 adım)', '**Yapı:** (1) tek satırda alakayı doğrula → (2) iki saat öner → (3) binary sor.

```
Anladım. Kısa bir soru — yeni işyeri sözleşmesi tarafına bakan kişi siz misiniz?

Öyleyse en kolayı 10 dakika. Salı 10:30 veya Çarşamba 15:00 uygun olur mu?
```

**Hâlâ booking''den kaçıyorsa (fallback, tek kez):**

```
Sorun değil. Şimdilik kapatayım mı, yoksa gelecek ay tekrar mı döneyim?
```', 'procedure', 'outreach', '6.2',
   0, 106, '798540024410569242273185fcc998ef292ab39226a49c1f0a891470510d3872'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'ornekler/OSGB-DIZI-V1.md', '§6.3',
   '6.3 "ENGAGED" tanımı — cadence''i durduran sinyaller (motor §1.4)', '| ✅ ENGAGED sayılır | ❌ ENGAGED SAYILMAZ |
|---|---|
| İlgiyle cevap veriyor · soru soruyor · "gönderin" diyor | Okundu bilgisi, cevap yok |
| Seni doğru kişiye yönlendiriyor | Tek kelimelik savuşturma, yol yok |
| İtiraz ediyor **ama konuşmaya devam ediyor** | Genel "teşekkürler", hareket yok |
| Daha iyi bir iletişim yolu veriyor · müsaitlik soruyor | |
| **"Şu an değil" bile** — zaman çizelgesi/koşul/sonraki adım veriyorsa | |

> **Operatör kuralı:** Engagement geldiği an tek bir şey yaparsın — onu karar verici konuşmasına çevirirsin.
> **40 mesajlık e-posta ilişkisi başlatmazsın.** *"Text is for access, calls are for decisions."*

---', 'procedure', 'outreach', '6.3',
   0, 180, '8ba9bbe34f26fff0982ff7e66e7e91ad1d36a58293a5a518aa6edd2f1bb6db43'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'ornekler/OSGB-DIZI-V1.md', '§7',
   '7. OLUMLU CEVAP AKIŞI (Yes Flow)', '> **"A yes reply is a window."** Evet dediklerinde **hareket hâlindeler**; bu hareket hızla söner.
> Geç veya dağınık cevap verirsen thread ölür. **"In AI automation, containment is trust."** (motor §4.4)', 'text', 'meta', '7',
   0, 57, '630a088e859eca76aed5b80ccd31baa25089b1360f52f6f745b2e0d546a32784'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'ornekler/OSGB-DIZI-V1.md', '§7.1',
   '7.1 Önce "evet"i sınıflandır', '| Tip | Tanım | Karşılık |
|---|---|---|
| **1 · Permission Yes** | "Gönderin" — free value''ya izin verdi | → §7.2 (bu kampanyanın ana yolu) |
| **2 · Interest Yes** | Meraklı, daha fazla istiyor, **henüz ispat görmedi** | → Önce §7.2 teslim, sonra §7.4 |
| **3 · Engagement Yes** | Öne eğiliyor, **soru soruyor** | → Tek netleştirme cevabı + §7.2 |
| **4 · Call Yes** | **Açıkça görüşme istedi** veya saat önerdi | → Doğrudan §7.4 (hak edilmiş sayılır) |', 'procedure', 'call', '7.1',
   0, 127, 'e8222d3a059975107240e8b1b19cf8d01783a86ce4cc9030a5393330807e00dd'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'ornekler/OSGB-DIZI-V1.md', '§7.2',
   '7.2 Adım 1–4 — teslim + tek soru (birebir metin)', '**Konu:** `Re: Tanıtım: İletişim sayfanız — liste göndereyim mi?`
**Ne zaman:** **Aynı gün.** Liste hazır değilse bile aynı gün teslim edilecek şekilde planla.

```
Merhaba,

Buyurun: [TEK-TEMİZ-BAĞLANTI]

Sadece görüntüleme; birkaç dakikada bakılır ve tek bir şeye odaklı —
Ataşehir''de sizin hedeflediğiniz faaliyet tipindeki işyerleri.

Bakmanız gereken asıl şey: listedeki isimlerin kaçını tanıyorsunuz.

Şu an yeni işyeri sözleşmesi ağırlıkla nereden geliyor — gelen taleplerden
mi, sizin ulaştıklarınızdan mı?

—
[TİCARET UNVANI] · MERSİS: [MERSİS NO]
[AÇIK ADRES] · [TELEFON] · yusuf@recla.app
Bu iletileri almak istemiyorsanız: [RET-BAGLANTISI]
```

> **Gövde: 41 kelime** · **Gövde linki: 1** · **Giriş yok, form yok, ek dosya yok, kurulum yok**

**Motor eşleşmesi:**

| Satır | Kural | § |
|---|---|---|
| `Buyurun: [bağlantı]` | Adım 1 **Confirm and deliver cleanly** — *"one clean link, normal looking domain."* Kısaltıcı yok, üç link yok | §4.4 |
| `Sadece görüntüleme; birkaç dakikada bakılır ve tek bir şeye odaklı` | Adım 2 **Lower click fear in one sentence** — birebir üçlü: view only · kısa inceleme süresi · tek workflow | §4.4 |
| `Bakmanız gereken asıl şey: listedeki isimlerin kaçını tanıyorsunuz.` | Adım 3 **Direct attention** — **tek** izleme talimatı, checklist değil | §4.4 |
| `Şu an yeni işyeri sözleşmesi ağırlıkla nereden geliyor…` | Adım 4 **tek nitelendirme sorusu** — düşünmeden cevaplanır, acıyı doğrular, **bütçe sorulmaz**, operatörden operatöre | §4.4 |
| Görüşme talebi **yok** | Adım 6 **hak edilmeden call isteme** | §4.4 |

**Free value''nun içeriği — ne olur, ne OLMAZ:**

| ✅ Olur | ❌ Olmaz |
|---|---|
| Tek ilçe, tek faaliyet tipi, ~25 kayıt | Tüm İstanbul, çok sayfa, "tam analiz" |
| Her kaydın **kaynağı görünür** | Kaynağı belirsiz "premium veri" |
| Sadece görüntülenen tek sayfa | Excel eki, giriş isteyen panel |
| Firma adı + ilçe + genel iletişim | **Kişi adı, cep telefonu, kişisel veri** |
| Başlık: *"Ataşehir — [faaliyet tipi] işyerleri, örnek liste"* | ⚠️ *"yeni yükümlü olmuş ve hâlâ OSGB''si olmayan işyerleri"* — **bu doğrulanamaz** (§11 R-02) |', 'procedure', 'call', '7.2',
   0, 585, 'db05779d00870e933fbbbb178595063ccc9f45de04015adb7ddb87bac5efc41e'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'ornekler/OSGB-DIZI-V1.md', '§7.3',
   '7.3 Sessizlik protokolü (liste gönderildi, cevap yok)', '| Durum | Aksiyon | Metin |
|---|---|---|
| Gönderdin, **sustu** | Panikleme, suçlulukla kovalama. **Yeni bir sebeple** takip et: inceleme süresini azalt / neye bakacağını netleştir / sonraki adımı **daha da küçült** | `Tek bir satır: listede tanıdığınız isim çıktı mı?` |
| **Açtı ama cevap vermedi** | **Tek evet/hayır sorusu** — döngüyü temiz kapatan cinsten | `Bu liste sizin hedeflediğiniz tipte mi — evet mi, hayır mı?` |
| **Sorularla cevap verdi** | **Doğrudan cevapla**, thread''i kapsanmış tut. **E-posta üzerinden discovery başlatma** | Tek netleştirme cevabı **veya** §7.4 |', 'procedure', 'outreach', '7.3',
   0, 163, '19872d5766cce9655158ba8cf95de638b6afd5c77ec6f61c84f9c85e15c9934d'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'ornekler/OSGB-DIZI-V1.md', '§7.4',
   '7.4 Adım 5 — görüşme köprüsü (sadece HAK EDİLDİĞİNDE)', '**Hak edilmiş sayılır, yalnızca iki durumda:** (a) listeyi gördüler ve alakalı çıktı,
(b) acının gerçek olduğunu doğruladılar ve bir yol istiyorlar.

```
Anladım — o zaman bu taraf sizde canlı.

Kısa bir görüşmede akışı, kısıtları ve neyin "işe yaradı" sayılacağını
netleştirelim mi? Salı 10:30 veya Çarşamba 15:00 uygun olur mu?
```

> **"A call isn''t a reward for replying. A call is a tool for making a decision."**
> Görüşme **pitch gibi** çerçevelenirse başarısız olur; **kapsam ve risk toplantısı** gibi çerçevelenirse kazanır.', 'procedure', 'call', '7.4',
   0, 149, 'ef312ee628bdf75b799d088cb03fa3070dfec3465f0960997ed836308846b36f'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'ornekler/OSGB-DIZI-V1.md', '§7.5',
   '7.5 Adım 6 — sınırlar (güveni koruyan söz)', '| Söz verildi | Tutulacak |
|---|---|
| "Kısa görüşme" | **Kısa olacak** |
| "Sadece görüntüleme" | **Giriş, form, kurulum istenmeyecek** |
| "Tek ilçe, tek faaliyet tipi" | **Kapsam görüşmeye kadar büyümeyecek** |
| "İşinize yaramazsa orada biter" | **Ret geldiğinde gerçekten bitecek** |

> Hiçbir şey güveni **"bir şey söyleyip başka şey teslim etmek"** kadar hızlı yakmaz.', 'procedure', 'call', '7.5',
   0, 105, '410f2a8a20935b28a7962f732378a5781deb0ec346355188bd0099dc992a878c');

insert into skill_chunks (version_id, doc, section, heading, body, kind, engine, step, evidence_count, token_estimate, sha256)
values ((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'ornekler/OSGB-DIZI-V1.md', '§7.6',
   '7.6 Yes Flow yaygın hataları (motor §4.4)', 'Free value''yu **geç göndermek** · evet''ten sonra **fazla açıklamak** · **yeni iddialar** eklemek ·
dağınık link · **birden fazla free value** · **hemen görüşme istemek** · **birden fazla nitelendirme
sorusu** · **heyecanlı ton.**

> **"Excitement reads like sales pressure, whereas calm reads like competence."**

---', 'text', 'call', '7.6',
   0, 89, 'fcc91b139b4b56c75c4298c91fea6bd729d9cb6225f623fd758586ad36b1479c'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'ornekler/OSGB-DIZI-V1.md', '§8',
   '8. GELMEYEN RANDEVU (No Show) — 3 mesaj', '> **Bu, normal cadence kurallarını kırdığımız TEK yerdir.**
> **Ezberlenecek cümle: "No show equals timing problem until proven otherwise."** (motor §6)

| Zaman | Amaç | Kısıt |
|---|---|---|
| **+10 dakika** | Kolay bir çıkış + yeni slot | **Tek girişim.** Spam yok |
| **Aynı gün** | 24–48 saat içinde yeniden planlamak | İki saat seçeneği ver |
| **Ertesi gün** | **Baskısız netlik zorlamak** | **Son girişim** |
| **Sonrası** | **NURTURE** — 30 gün | Kovalamayı bırak |', 'procedure', 'outreach', '8',
   0, 132, 'cdc91823f65ec3cd3fdf9e7ea82290baaff70fd7f5ff9a14da68525ffb050dd9'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'ornekler/OSGB-DIZI-V1.md', '§8.1',
   '8.1 Mesaj 1 — +10 dakika', '```
Sorun değil, buradayım. Şimdi yapalım mı, yoksa bugün ilerisi için mi ayarlayalım?
```', 'procedure', 'outreach', '8.1',
   0, 25, 'ab1a314438ef47d3548833fee3cbce3d28d9c33347bff30a0f2e46389a0be49b'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'ornekler/OSGB-DIZI-V1.md', '§8.2',
   '8.2 Mesaj 2 — aynı gün', '```
Bugün yoğun geçmiş görünüyor. Sorun değil — yarın 10:30 veya 15:00 uygun olur mu?
```', 'procedure', 'outreach', '8.2',
   0, 25, '993acccc5ed5b4b3d7c15c497076835f9a7b1f4cac97ff095bd728a062996547'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'ornekler/OSGB-DIZI-V1.md', '§8.3',
   '8.3 Mesaj 3 — ertesi gün (son girişim)', '```
Şu an öncelik değilse hiç sorun değil. Hangi ay tekrar döneyim söyleyin,
o zamana kadar rahatsız etmem.
```

> Bu, **saygıyı korurken kontrolü geri almanın en temiz yoludur.**', 'procedure', 'outreach', '8.3',
   0, 50, 'baea73f971085ee02f4f37a8671682cdb24c616a2fee9c0968365f041ba0a55a'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'ornekler/OSGB-DIZI-V1.md', '§8.4',
   '8.4 No-show''da YAPILMAYACAKLAR', '❌ Aynı gün beş mesaj ❌ Suçluluk yaratmak ❌ Kırgın ton ❌ Paragraflar yazmak
❌ Bir hafta boyunca "kontrol ediyorum" mesajları.
**No show recovery: fast, controlled, finite.**

> **Yasal not:** Randevu ayarlanmış bir muhataba gönderilen no-show mesajları, mevcut bir görüşmenin
> operasyonel devamıdır. Yine de bu adreste **ret gelmiş olmadığından** her seferinde emin ol.

---', 'text', 'outreach', '8.4',
   0, 104, 'c74f160cdf8fd57d6b4a139376706f5087cae3b000cf92987d124ba918cee1e7'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'ornekler/OSGB-DIZI-V1.md', '§9.1',
   '9.1 Dürüstlük yasakları (bu kampanyaya özel — ihlali dosyayı geçersiz kılar)', '| Yasak | Neden |
|---|---|
| **Uydurma referans** — "X OSGB ile çalışıyoruz", "müşterilerimiz" | **Referans müşteri YOK** (teklif §7.2). Tek kelime uydurma yalan olur |
| **Uydurma sayı** — "%40 daha fazla sözleşme", "haftada 12 randevu", "cevap oranımız %X" | Yanıt oranı ve yanıt→imza oranı **ölçülmedi** (teklif §10 Risk-10) |
| **Uydurma vaka çalışması** | Aynı |
| **"Garantili" / "kesin sonuç" / "iade garantisi"** | Motor §2.3: sonuç garantisi güveni öldürür. Teklif HARİÇ-2: **garanti yok** |
| **Alıcının trafiğinden/dönüşümünden bilgi sahibiymiş gibi konuşmak** | Motor §2.3 + R4: ölçüm iddiası = yalan riski. Scam radarı tetikler |
| **"Yeni yükümlü olmuş ve hâlâ OSGB''si olmayan işyerleri listesi"** | Google Places bu bilgiyi **vermiyor**; İSG-KATİP makineyle erişilemedi (leads §1.2). **Doğrulanamayan iddia** |
| **Recla''nın doğrulanmamış yeteneklerini iddia etmek** — çoklu kutu, ısıtma, İYS entegrasyonu, Instagram/WhatsApp | Ürün dosyası: bunlar **yok** veya **araştırılmadı** (teklif §5 HARİÇ-8, §9.2, §10 Risk-1/3) |
| **Görüşme öncesi fiyat yazmak** | Motor §8.2: yazılı outreach''te fiyat **yasak** |', 'gate', 'legal', '9.1',
   0, 312, 'd52747ba786abffbbb6219a9185b49f3c58b1af4469e03734f13350005b21949'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'ornekler/OSGB-DIZI-V1.md', '§9.2',
   '9.2 Motorun yasakladığı kalıplar (§2.3, §4.3)', 'Aciliyet taktikleri ("son gün", "sınırlı kontenjan") · "ücretsiz" dili · abartı ("devrim", "muazzam",
"oyun değiştirici", "patlama") · AI buzzword''leri ilk satırda · "tam denetim" / "strateji seansı" ·
**Outreach #1''de görüşme istemek** · **ikinci CTA** ("dilerseniz arayabilirsiniz", "her türlü yazın") ·
yargılayıcı/suçlayıcı dil · passive-aggressive ton · alaycı ton · servis/paket/ekip anlatımı ·
newsletter tonu · satış sıfatları · zorlanmış isim kullanımı.', 'gate', 'outreach', '9.2',
   0, 129, 'a5dcf24f8a0962f8f5ef296a7414c19bdd47c231301d7aa7b37f48b11864560a'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'ornekler/OSGB-DIZI-V1.md', '§9.3',
   '9.3 Türkçe spam tetikleyicileri — yazılmayacak kelimeler', '`ÜCRETSİZ` · `BEDAVA` · `KAMPANYA` · `FIRSAT` · `İNDİRİM` · `%50` · `ACELE` · `HEMEN` · `SON GÜN` ·
`SINIRLI SÜRE` · `KAZANÇ` · `PARA KAZANIN` · `TIKLAYIN` · `ŞİMDİ ARAYIN` · `GARANTİ` ·
ALL CAPS cümle · `!!!` · `???` · birden fazla ünlem · renkli/büyük punto HTML.

> ⚠️ **Zorunlu istisna:** Konu satırındaki `Tanıtım:` ibaresi bu listenin ruhuna aykırıdır ama
> **kanunen zorunludur** (§0.4 Ç1). Bilerek kabul edildi.', 'text', 'meta', '9.3',
   0, 117, '1c33b07a82062bd7543cf96c51b3341f6d386482ccfa59c235f4e8820453e5dd'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'ornekler/OSGB-DIZI-V1.md', '§9.4',
   '9.4 Türkçe üslup yasakları — çeviri kokusu', '| ❌ Yazılmaz | ✅ Yerine |
|---|---|
| "Umarım bu e-posta sizi iyi bulur" | *(hiçbir şey — doğrudan gözleme geç)* |
| "Kısaca kendimi tanıtmak isterim" | *(kimlik yasal blokta; sorulursa Dal 5)* |
| "Değerli vaktinizi ayırdığınız için teşekkürler" | *(hiçbir şey)* |
| "Sizinle bir sinerji yakalayabileceğimizi düşünüyorum" | *(tek friction + tek gözlem)* |
| "İşletmenizi bir sonraki seviyeye taşıyalım" | *(sonuç dili, abartısız)* |
| "Detaylı bilgi için web sitemizi ziyaret edebilirsiniz" | *(ikinci CTA — yasak)* |
| "Geri dönüşünüzü bekliyorum" | *(micro yes''ten sonra hiçbir şey)* |', 'gate', 'meta', '9.4',
   0, 164, '6d1e700f0ef4b5da63c5612a4a887d9cf14710f1ce3234fb78c91c29bef66c67'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'ornekler/OSGB-DIZI-V1.md', '§9.5',
   '9.5 Ton kuralı', '**Satış dili değil, operatör dili.** Tonun **markaları eleştiren biri değil, süreç tamir eden biri**
gibi olmalı. Gözlem *"bir müşteri anını tarif ediyor"* gibi duymalı, *"başarısızsınız"* gibi değil.

---', 'text', 'meta', '9.5',
   0, 57, '0d664319d2b089480b2e398c1dbadd0d1e79d84b87af2cc347033d6924c214d7'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'ornekler/OSGB-DIZI-V1.md', '§10',
   '10. ÖLÇÜM', '> ⚠️ **Motor §8.2, birebir:** *"Beklenen oranlar — open rate, reply rate, booking rate: **hiçbir sayı
> verilmiyor.**"* Aşağıdaki eşiklerin **hangisinin motordan, hangisinin operatörden** geldiği
> ayrı ayrı işaretlidir. Motordan gelmeyen hiçbir sayı motor otoritesiyle sunulmaz.

| # | Ölçülen | Nereden | Eşik | Eşikte metin/aksiyon ne değişir |
|---|---|---|---|---|
| 1 | **Bounce oranı** | Gönderim raporu | **%3 üstü** — ⚙️ *operatör kararı, motorda sayı YOK (§2.4)* | **Gönderimi durdur.** Metni değiştirme — **liste temizle.** Motor T8: *"A good email in the wrong inbox is still a ghost"* |
| 2 | **Açılma oranı** | Gönderim raporu | Hedef **YOK** — 📘 *motor sayı vermiyor* | Düşükse **agresifleşme.** Motor T9 üç sebep: deliverability · konu satırı "outreach" gibi duruyor · hedefleme yanlış. ⚠️ **`Tanıtım:` ibaresi bu oranı yapısal olarak düşürür — bunu konu satırı hatası sanma** |
| 3 | **Cevap oranı (her tip)** | Gelen kutusu | Hedef **YOK** — 📘 | **Toptan düştüyse ilk maili YENİDEN YAZMA** → deliverability + liste kalitesi kontrol (T8, §3.9) |
| 4 | **Micro yes oranı** | "Gönderin" diyenler | Hedef **YOK** — 📘 | Dizinin gerçek çıktısı budur. Düşükse friction seçimi zayıf → §3.9 |
| 5 | **"Ne demek istiyorsunuz?" sayısı** | Gelen kutusu | Artıyorsa — 📘 *motor semptom* | **Sebep cümlesi fazla soyut.** Düzeltme: **Variable Y''de sıkılaştır, paragraf ekleme** (§3.9) |
| 6 | **Geçerli friction bulunamayan lead oranı** | Kapı C çıktısı | **Sürekli bulunamıyorsa** — 📘 *motor kuralı* | **LİSTE YANLIŞ** (T11 / F5). Motor: *"Low signal sites produce low signal outreach."* Metni değil **listeyi** değiştir |
| 7 | **Ret talebi sayısı** | Gelen kutusu | Her biri — ⚖️ *yasal* | 3 iş günü içinde durdur + 3 iş günü içinde İYS''ye bildir. Sayı yükseliyorsa **hedefleme yanlış** |
| 8 | **Spam şikâyeti** | Postmaster araçları | **Sıfırdan farklı her değer** — ⚙️ *operatör* | Kohortu durdur, `recla.app` alan adı itibarını incele (§11 R-07) |
| 9 | **Randevu sayısı** | Takvim | — | Dizinin nihai çıktısı |
| 10 | **No-show sayısı** | Takvim | — | §8 protokolü |
| 11 | **Gün 14 dağılımı** | Tracker | Her lead **tam olarak birine** düşer — 📘 | **BOOKED / NURTURE(+30g) / CLOSE.** Üçüncü seçenek yok (§1.3). Bu üçe ayrılmayan lead varsa **tracker bozuk** |', 'procedure', 'legal', '10',
   0, 633, '3a4f4eb09fc948e619d843771ab998c678b8bb80f7345e9f8aab2895db512ef5'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'ornekler/OSGB-DIZI-V1.md', '§10.1',
   '10.1 Test disiplini', '- **T10 — tek değişken:** Konu satırını değiştirirsen **gövdeyi sabit tut.** İkisini aynı anda
  değiştirirsen değişimin sebebini öğrenemezsin. **Bir kohortta bir değişken.**
- **Motorun onarım sırası (§3.9):** Sorun görüldüğünde önce **"fix variables, not structure."**
  Yapıyı değiştirmek son çaredir.
- **Motorun en sık uyarısı:** *"Don''t write harder."* Zayıf bir değişkeni daha çok kelimeyle telafi etme —
  **daha iyi bir friction seç ya da lead''i atla.**', 'procedure', 'meta', '10.1',
   0, 129, 'c06a92055075437265703dd9edd741bd58b6f652014aed87f688d187c3bc2082'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'ornekler/OSGB-DIZI-V1.md', '§10.2',
   '10.2 Tracker''ın kolonları', '> Motor §8.2: *"Tracker zorunlu tutuluyor ama **hangi kolonlar** olacağı söylenmiyor."* → ⚙️ operatör tasarımı.

`firma · ilçe · adres · site · <SAYFA> (teyit) · <ACI> (teyit) · İYS kaydı ✓ · ret kontrolü ✓ ·
kohort · G1 · G3 · G5 · G7 · cevap tipi · dal · micro yes ✓ · liste gönderildi ✓ · randevu ·
gün 14 sonucu · nurture tarihi`

---', 'procedure', 'legal', '10.2',
   0, 94, 'b62ba1c8848d1a06b1b4fda3f765ba6dae17cddedc33249107df4512b8647e71'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'ornekler/OSGB-DIZI-V1.md', '§11',
   '11. AÇIK RİSKLER ve BOŞLUKLAR', '| # | Risk / boşluk | Neden gerçek | Durum / ne yapılmalı |
|---|---|---|---|
| **R-01** | **Motorun friction spesifikasyonu bu teklife tam oturmuyor.** Motor, *web sitesi dönüşüm* teklifleri için tasarlanmış: `<ACI>` bir sayfa kusuru olmalı. Bizim `<ACI>`''mız bir **kanal yokluğu** ("sayfa sizi zaten bulmuş olana göre kurulu") | Bu, checkout''u bloke eden bir kusur kadar sert değil. §3.4 adım 4''ün üç testini geçiyor ama **sınırda** | **Bilinçli kabul.** Alternatif yoktu: gerçek bir sayfa kusuru bulup örnek hedef listesi teklif etmek **R2 one-lane ihlali** olurdu. İlk kohortun micro yes oranı bu kararın testidir |
| **R-02** | **"Yeni yükümlü işyeri" listesi doğrulanamıyor.** Teklif §8.2 FARK''ı "1 Ocak 2025''te yükümlü hâle gelmiş ve hizmeti hâlâ almamış işyerleri" diyor; Google Places bu bilgiyi vermiyor, İSG-KATİP makineyle erişilemedi (leads §1.2) | Free value''da bu iddia edilirse **doğrulanamayan bir vaat** olur | Metinlerde bu iddia **hiç kullanılmadı** (§9.1). Free value "faaliyet tipine göre örnek hedef listesi" olarak dürüstçe adlandırıldı. **Teklif metniyle bu dizi arasında bir gerilim var — teklif tarafı düzeltilmeli** |
| **R-03** | **Konu satırı çelişkisi çözülmedi** (§0.4 Ç1) | `Tanıtım:` ibaresi motorun 8 konu satırı kuralından en az 3''ünü ihlal ediyor ama kanunen zorunlu | **Yönetiliyor, çözülmüyor.** Ölçüm tarafında §10/2''de tuzak notu düşüldü. *Alternatif hiç aranmadı: "Bilgilendirme:" ibaresi denenebilir mi — hukukçu sorusu* |
| **R-04** | **İYS marka kaydı YOK.** Bu kampanyanın hizmet sağlayıcısı Yusuf/Recla''dır, müşteri değil | m.6/6 pazarlıksız. Kayıtsız gönderim = **2.859–14.309 TL**, toplu gönderimde **on katına kadar** | **BLOKE EDİCİ.** §0.1 ilk satır. Çözülmeden tek mesaj gitmez |
| **R-05** | **MERSİS, ticaret unvanı, açık adres, ret bağlantısı — hiçbiri bende yok** | m.8/2 ve m.9/4 zorunlu içerik | **BLOKE EDİCİ.** Metinlerde `[KÖŞELİ PARANTEZ]` olarak bırakıldı — uydurulmadı |
| **R-06** | **Gün 8–12 arama eskalasyonunun yasal durumu İNCELENMEDİ.** Motor §1.2 "Written → Calls" diyor; 6563 kapsamında telefonla ticari arama da düzenleniyor ve teklif §9 **yalnızca e-postayı** analiz etmiş | Motor kuralı ile mevzuat arasında **incelenmemiş bir alan** | **KARAR BEKLİYOR.** İncelenene kadar önerim: **gün 7''den sonra doğrudan nurture/close** — eskalasyon çalıştırılmaz. Bu motorun §1.2''sinden bilinçli bir sapmadır ve sebebi yasaldır |
| **R-07** | **Gönderim `recla.app` ana alan adından yapılıyor.** Bounce/şikâyet, ürünün alan adı itibarını bozabilir | Teklif §10 Risk-2''nin aynısı — ama bu kez **müşterinin değil, kendi** alan adımız | Kohort 30, insan onayı, gönderim öncesi bounce taraması. Yine de bir gerilemedir. Ayrı gönderim alan adı düşünülmeli |
| **R-08** | **Tek bağlı Gmail''in hacim kapasitesi doğrulanmadı** | Teklif §3 ve §10 Risk-1 | §1.4''te muhafazakâr kohort planı. **1. kohort verisi görülmeden ölçek büyütülmez** |
| **R-09** | **Ret işleme prosedürü kurulmadı.** Ret bağlantısı, bastırma listesi, 3 iş günü akışı, İYS bildirimi — hiçbiri mevcut değil | m.9/6, m.10. Ret hakkı ihlali **5.723–42.930 TL**, toplu gönderimde on katına kadar | **BLOKE EDİCİ.** Metin yazmak yetmez; **operasyon kurulacak** |
| **R-10** | **Liste ikincil ticari dizinden.** Örneklem doğrulaması n=4 ve **1/4''ünde e-posta, 1/4''ünde ilçe yanlış** çıktı | leads §5.2 | Kapı B''de bounce taraması zorunlu. İlçe yanlışsa `<İLÇE>` değişkeni yanlış gider — **mesaj alakasız görünür.** İlçe, firmanın kendi sitesinden teyit edilmeli |
| **R-11** | **Hedef profilin ana filtresi (5–25 çalışan) hiçbir satırda doğrulanmadı** | leads §5.3/3 | Teklifin `<ALICI>` tanımı bu filtreye dayanıyor. `444`''lü hatlar ve zincirler elle elenmeli |
| **R-12** | **Free value''nun kalitesi dizinin tek kanıtıdır.** Referans yok, vaka yok, sayı yok | Liste zayıf çıkarsa micro yes''ten sonra thread ölür — ve **micro yes bu dizinin tek çıktısıdır** | İlk 5 listeyi **elle gözden geçir.** Motor: free value hızlı yargılanamıyorsa *"free value değil, ödevdir"* |
| **R-13** | **İsim hiç kullanılmıyor** (238 adresin tamamı kurumsal kutu) | Motor buna izin veriyor (§3.4 adım 8) ama kişiselleştirme yüzeyini daraltıyor | Kabul edildi. Kişiselleştirme yükü tamamen `<SAYFA>` + `<ACI>` + `<İLÇE>` üzerinde — **bu yüzden Kapı C pazarlıksız** |
| **R-14** | **Motor, `info@`''yu "direct decision maker email" saymıyor** (§0.3 Türkiye notu: *"`info@` bulduysan bu direct decision maker email DEĞİLDİR"*) ve S2 → **Calls First** diyor | 238 adresin tamamı `info@` tipinde. Motorun kendi karar ağacı bu kampanyada **Written First''ü tam desteklemiyor** | **Bilinçli sapma.** Gerekçe: R-06 nedeniyle arama yolu yasal olarak açık değil + teklifin kendi kanıt üretim hattı e-posta üzerine kurulu (teklif §7.4). Gün 5''teki **routing satırı** bu zayıflığın motordaki resmî telafisidir (§7.2) |
| **R-15** | **Nurture (+30 gün) temasında İYS ret durumu değişmiş olabilir** | 30 gün içinde firma İYS üzerinden ret vermiş olabilir | **Her nurture temasından önce ret kontrolü tekrarlanır.** §6 Dal 3''e not düşüldü |', 'procedure', 'legal', '11',
   0, 1397, '76a7ec9d87e8d9cb68fd98bb0e4060d5e7bd52a7eb0d63a478edc334e06bb90e'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'ornekler/OSGB-DIZI-V1.md', '§11.1',
   '11.1 Motorun dolduramadığı, bu dosyada operatör kararıyla doldurulan yerler', '| Boşluk | Motorda | Bu dosyada |
|---|---|---|
| Günlük/haftalık gönderim hacmi | **Sayı yok** (§8.2) | §1.4 — kohort 30, günlük tavan 30 · ⚙️ operatör |
| SPF/DKIM/DMARC, ısıtma, bounce eşiği | **Hiç geçmiyor** (§2.4) | §10/1 — %3 · ⚙️ operatör |
| Beklenen oranlar | **Hiçbir sayı** (§8.2) | Hedef konulmadı — sadece **yön** konuldu |
| Tracker kolonları | **Söylenmiyor** (§8.2) | §10.2 · ⚙️ operatör |
| Türkiye/KVKK/İYS | **Transkriptte hiç yok** (§8.2) | §0 · teklif §9''dan |
| Free value''nun nasıl üretileceği | **Anlatılmıyor** (§8.1) | §7.2 tablosu · ⚙️ operatör + ürün yeteneği |', 'procedure', 'legal', '11.1',
   0, 164, 'f10590b06c834f428afa329d0ec47f3a2c965fb7df430ed07b5ae19dce0a6443'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'ornekler/RECLA-UYUM-SPEC.md', 'BULGU',
   'BULGU', 'Recla bugün Türkiye''de **yasal olarak ticari e-posta gönderemiyor.**
Ürün iyi çalışıyor olabilir — mesele kabiliyet değil, **zorunlu alanların yokluğu.**

| Mevzuatın zorunlu kıldığı | Recla''da var mı |
|---|---|
| Ret (unsubscribe) bağlantısı — *Yön. m.9/4* | ❌ görünmüyor |
| Ticaret unvanı + **MERSİS no** + açık adres + telefon — *m.8/2* | ❌ görünmüyor |
| Konu satırında nitelik ibaresi (`Tanıtım:` / `Kampanya:`) — *m.8* | ❌ görünmüyor |
| İYS kaydı ve **gönderim öncesi ret sorgusu** — *m.6/6* | ❌ yok |
| Ret talebinin 3 iş günü içinde işlenmesi + İYS bildirimi — *m.10, m.9/6* | ❌ yok |
| Bastırma (suppression) listesi | ❌ görünmüyor |

**Sonuç:** "Sizin adınıza outreach kuruyorum" teklifi, bugünkü ürünle
**teslim edilemez** — ne senin ne müşterinin adına.

Ceza: onaysız gönderim 2.859–14.309 TL · ret ihlali 5.723–42.930 TL ·
**toplu gönderimde on katına kadar (~143.000 TL).**

> ⚠️ Avukat değilim. Gönderime çıkmadan önce bir avukata bir saatlik
> mütalaa yaptır — bu tabloyu önüne koy, yeter.

---', 'procedure', 'legal', '',
   0, 282, '8809078fb229ec2cda38bd1124cb6d5db8f0063410bf4bed3346a718422e7d96'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'ornekler/RECLA-UYUM-SPEC.md', 'AMA BU KÖTÜ HABER DEĞİL',
   'AMA BU KÖTÜ HABER DEĞİL', 'Motorun §3 testi şunu soruyor: **"bu iddiayı rakibin de yazabilir mi?"**

- *"AI ile lead buluyoruz"* → herkes yazabilir. **Eşitlik noktası.** Orada yarışma.
- *"Türkiye mevzuatına uygun gönderim yapan satış robotu"* → **neredeyse kimse
  yazamaz**, çünkü kimse yapmadı. **Farklılaşma noktası.**

Ve bunu yapabilecek konumdasın: ekibin var, dört aktif proje yürütüyorsun,
ürün senin. Rakiplerin çoğu Amerikan aracı Türkçeleştirmiş bayiler — onlar
İYS entegrasyonu yazamaz.

**Bu, kopyalanması zor bir mekanizma.** Motorun "Aşama 4 istisnası" tam olarak
bunu tarif ediyor: mekanizman etkili, benzersiz ve kopyalanması zorsa
**ileri gitme, orada kal ve pazara hâkim ol.**

---', 'procedure', 'legal', '',
   0, 188, 'abdd17aad0477c8effc54ef77c813c03f717ccac7c5cdb396e63129a454589fe'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'ornekler/RECLA-UYUM-SPEC.md', '§0',
   'P0 — bunlar olmadan tek mesaj gitmez', '**1. İleti alt bilgisi (footer) — şablon alanı**
```
[TİCARET UNVANI] · MERSİS: [NO]
[AÇIK ADRES] · [TELEFON] · [E-POSTA]
Bu iletileri almak istemiyorsanız: [RET-BAĞLANTISI]
```
Hesap ayarlarında bir kez doldurulur, her iletiye otomatik eklenir.
**Boşsa gönderim düğmesi kilitli kalsın.**

**2. Konu satırı ön eki**
Gönderim tipine göre otomatik: `Tanıtım:` · `Kampanya:` · `Bilgilendirme:`
Kullanıcı kaldıramasın.

**3. Ret bağlantısı + bastırma listesi**
- Her alıcı için tekil token''lı URL
- Tıklayınca **giriş istemeden** tek tıkla ret alsın
- Ret edilen adres bastırma listesine düşsün, **bir daha asla gönderilmesin**
- Ret kaydı tarih/saat ile loglansın', 'procedure', 'outreach', '0',
   0, 184, 'da6070da796a0059acf383b014b7d18dae06eeb165d8b30f056adf3088a1b3cf'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'ornekler/RECLA-UYUM-SPEC.md', '§1',
   'P1 — İYS entegrasyonu', '**4. İYS ret sorgusu**
Gönderim öncesi alıcı listesini İYS''ye karşı kontrol et, ret edenleri düşür.
İYS''nin toplu yükleme/sorgulama arayüzü var — önce manuel CSV döngüsü
(yükle → indir → eşleştir) yeterli, API sonra.

**5. Ret bildirimi**
Gelen ret 3 iş günü içinde İYS''ye bildirilecek. Önce bir dışa aktarma
(export) yeterli.', 'procedure', 'legal', '1',
   0, 91, '8d02b7aecd7753ea765a224f7067ecb576c799841099a5830eddb9d61b2df2e9'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'ornekler/RECLA-UYUM-SPEC.md', '§2',
   'P2 — teslim edilebilirlik ve ölçek', '**6. Günlük gönderim tavanı** — hesap başına ayarlanabilir, varsayılan **25**
   *(spam filtresi eşiği — motorun §9d kuralı)*
**7. Bounce yakalama** — sert bounce otomatik bastırma listesine
**8. Ajans / çoklu müşteri modu** — tek panelden N müşteri, ayrı gönderen
   kimliği, ayrı bastırma listesi, ayrı İYS kaydı
   *(bu olmadan her müşteri için ayrı abonelik ve ayrı onay yükü doğuyor —
   fiyat tabanını 39.504 TL''den 60.330 TL''ye çıkaran şey buydu)*

---', 'text', 'legal', '2',
   0, 128, '52450bc74d175a53f5042aaed015e681735eac3de2b929e9d550de1e6e3c0907'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'ornekler/RECLA-UYUM-SPEC.md', 'BUNUN İŞ TARAFINDAKİ KARŞILIĞI',
   'BUNUN İŞ TARAFINDAKİ KARŞILIĞI', '| Önce | Sonra |
|---|---|
| "Sizin adınıza mesaj atıyorum" — müşteri riski üstleniyor | **"Uyumlu gönderim yapan tek sistem"** — risk kalkıyor |
| Fiyat itirazı: "bu ne iş ki" | Fiyat gerekçesi: **ceza 143.000 TL, kurulum 36.000 TL** |
| Ürün: bir otomasyon aracı | Ürün: **bir uyum katmanı** — çok daha savunulabilir |

**P0''ın üçü bir haftalık iş.** Ve o hafta zaten İYS onayını bekliyorsun.

---', 'procedure', 'legal', '',
   0, 111, '1e296250ac889916f9e25c5af75a2843c89d10a4a8c4bfde37495934f3d0a770'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'ornekler/RECLA-UYUM-SPEC.md', 'SIRA',
   'SIRA', '1. İYS başvurusu — bugün, 30 dk, 0 TL
2. Onay beklenirken **P0''ı yaz** — footer, konu ön eki, ret bağlantısı
3. Sahaya çık (yüz yüze — İYS gerekmiyor, bugün açık)
4. Onay gelince P1, sonra ilk kampanya
5. P2''yi ilk müşteri geldikten sonra yaz — önce sat, sonra ölçekle

---', 'procedure', 'legal', '',
   0, 76, '95f94f4119e5161617f589d4873e530b311e70007ea4069993bd2e1c530433bd'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'ornekler/RECLA-UYUM-SPEC.md', 'NE İDDİA ETMİYORUM',
   'NE İDDİA ETMİYORUM', '- Recla''nın panelinde bu özelliklerin **gerçekten yok olduğunu** doğrulayamadım —
  yalnızca **tanıtım sayfasında görünmüyor.** Panelde varsa bu spec''in yarısı düşer.
  **İlk iş: kendi paneline bak.**
- İYS''nin toplu sorgulama arayüzünün tam biçimini doğrulayamadım `[ARAŞTIRILMADI]`
- Hukuki yorum avukat mütalaası değildir.', 'procedure', 'legal', '',
   0, 91, '6e07930db35ac2929ea1122fd9948701f75487aedf05e4eeccea01fe14ebc1c1'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'ornekler/TEKLIF-V1.md', '§0',
   '0. KARAR ÖZETİ', '| Adım | Karar | Gerekçe | Motor kuralı |
|---|---|---|---|
| **1.1 Çıktı filtresi** | Kutu = **Revenue increased** (ikincil: time saved) | Sistem, imzalanan işyeri sözleşmesi sayısını artırıyor; sahibin manuel prospekt saatini de geri veriyor | §1.1 — dört kutudan birine girmezse "oyuncak", teklif yok |
| **2.1 Tek alıcı** | **Tek il yetki belgeli, 5–25 çalışanlı, sahibi tarafından işletilen OSGB''nin kurucu ortağı / genel müdürü** | Evet/hayır/bütçe üçünü de tek kişi taşıyor. Şirket değil kişi seçildi | §2.1 — üç güç birden; "companies don''t buy, a buyer buys" |
| **2.2 Tek acı** | **Yeni işyeri sözleşmesi kaynağı sistemsiz: kimin arayacağı tesadüfe bağlı** | Maliyet tipi = **money**. 90 gün testi sade dille geçiyor (aşağıda) | §2.2 — 4 maliyet tipi + **90 gün filtresi** |
| **2.3 Sonuç** | 14 günde canlı; haftada **250 doğrulanmış hedef işletmeye** İYS kontrollü ilk temas; her yanıt satışçının önünde | Ölçülebilir (adet/hafta) + zaman sınırlı (14 gün) + tek cümle + tek alıcı | §2.3 — ölçülebilir + zaman sınırlı, paragraf olursa ret |
| **2.4 Mekanizma** | "Hedef listeyi çıkarıyoruz, ilk teması sizin adınıza kuruyoruz, sadece dönenleri önünüze koyuyoruz" | Araç adı yok; sense check apaçık | §2.4 — kategori: **capture-qualify-route** (uyarlama notu §4''te) |
| **2.5 Kapsam** | Dahil 7 kalem / Hariç 7 kalem / Girdi 6 kalem / Takvim 5 aşama — hepsi yazılı | "if it''s not written, it will be assumed" | §2.5 — dört başlık zorunlu, para alınmadan önce |
| **2.6 Kanıt** | **Boş bırakıldı.** Yerine: mekanizma sadeliği + yazılı sınırlar + kontrast + additive çerçeve. Referans açığı **daraltılmış ücretli pilot** ile kapatılıyor | Motorda proof inşa dersi yok; sayı yok | §2.6 — "kaynağı bulunca doldur, uydurma"; pilot kaynağı `02` §8.2 |
| **2.7 Fiyat** | Operating cost **22.910 TL** → taban **68.730 TL**. Satış fiyatı **75.000 TL kurulum + 20.000 TL/ay**. Pilot tabanı 47.940 TL → **55.000 TL** | Taban × 3 uygulandı, altına inilmiyor | §2.7 PG-2 — **operating cost × 3**, PG-5 aşağı hareket yasak |
| **2.8 Teklif** | 7 parça yazıldı, **omurga tam 3 adım** | Dört bileşen (sonuç/mekanizma/sınır/fiyat) net | §2.8 OF-2, OF-3 — "three steps, no more" |
| **3 15 sn testi** | Geçti: 37 kelime ≈ 13–14 sn; adım/araç/kanıt/fiyat yok | Yapı-içerik-süre-davet denetimi ☑ | §3 — **15 saniye eşiği** |
| **Yasal kapı (motor dışı, zorunlu)** | Alıcının müşterileri **tacir/esnaf** olmalı → soğuk e-posta önceden onaysız yasal | Yönetmelik m.6/3 + m.6/6 | Motorda yok; Türkiye kısıtı, §9''da tam gerekçe |

---', 'gate', 'offer', '0',
   0, 700, '35eb762010364cfe3e3d34523680c78d096f695db05b05916931783bcef9b087');

insert into skill_chunks (version_id, doc, section, heading, body, kind, engine, step, evidence_count, token_estimate, sha256)
values ((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'ornekler/TEKLIF-V1.md', '§1',
   '1. TEK ALICI', '```
<ALICI> = OSGB kurucu ortağı / genel müdürü (işletme sahibi)
  evet diyebilir mi?   evet
  hayır diyebilir mi?  evet
  bütçe kontrolü?      evet
  "evet" derse onun için değişen şey:
  Ay sonunda kaç yeni işyeri sözleşmesi imzalayacağını artık tahmin edebiliyor.
```

**Tam tanım:**

| Boyut | Değer |
|---|---|
| Sektör | OSGB — Ortak Sağlık ve Güvenlik Birimi (Bakanlık yetki belgeli) |
| İşletme büyüklüğü | 5–25 çalışan; sahibi hâlâ satışın içinde; kurumsal satış ekibi yok |
| Coğrafya | **Satıcının kendi ili** (yüz yüze teslim + IRL outreach mümkün olsun). Kısıt yoksa OSGB yoğunluğunun tarihsel olarak yüksek olduğu iller: İstanbul, Ankara, İzmir, Kocaeli, Bursa — [Dünya Gazetesi](https://www.dunya.com/ekonomi/bir-yilda-ikiye-katlanan-osgblerde-kizisan-rekabet-kaliteyi-tehdit-haberi-269655) **(2014 verisi — güncel dağılım araştırılmadı)** |
| Unvan | Kurucu ortak / genel müdür. *Sorumlu müdür* (İSG Hizmetleri Yönetmeliği m.18) yasal zorunlu roldür ama bütçe sahibi olmayabilir → alıcı değil, yönlendirici (`01` §1.3: "A referral is a win if it routes you to the decision maker") |

**Neden OSGB — yapısal nedenler:**

1. **Hedef evreni kanun tanımlıyor.** 31.12.2024''te erteleme sona erdi; **01.01.2025**''ten itibaren *tehlike sınıfı ve çalışan sayısına bakılmaksızın tüm işyerleri* iş güvenliği uzmanı + işyeri hekimi görevlendirmek zorunda — [Boğaziçi YMM](https://www.bbdas.com.tr/2025-1-elliden-az-calisani-olan-ve-az-tehlikeli-sinifta-bulunan-isyerlerinde-isg-hizmeti-zorunlulugunun-kapsami-b-2639), [CottGroup](https://www.cottgroup.com/tr/blog/calisma-hayati/item/50-den-az-calisani-bulunan-az-tehlikeli-is-yerlerinde-isg-uzmani-ve-is-yeri-hekimi-zorunlulugu-yururluge-girdi). Hedef listesi "kim ilgilenir" değil, "kim kanunen almak zorunda" sorusuyla çıkıyor.
2. **Alıcının müşterisi tacir/esnaf.** Bu, soğuk e-postayı önceden onay olmadan yasal kılan tek kapı (§9).
3. **Hizmet alanı il ile sınırlı** (İSG Hizmetleri Yönetmeliği m.12/5 — yetki belgesindeki adres ve il) → liste motoru dar ve tükenmeyen bir coğrafyada çalışıyor.
4. **Gelir tekrarlıdır.** İmzalanan her işyeri aylık ücret üretir.
5. **OSGB''nin kendisine reklam/tanıtım yasağı yok.** İSG Hizmetleri Yönetmeliği m.17/5 sadece *unvan ve logo kullanımını* sınırlıyor, tanıtımı yasaklamıyor — [yönetmelik metni](https://ankarasayginosgb.com.tr/is-sagligi-ve-guvenligi-hizmetleri-yonetmeligi/).', 'gate', 'offer', '1',
   0, 662, '60da408e8a4c8d32085340328e2dfb237e2193ddeea26013bc960d18e316007b'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'ornekler/TEKLIF-V1.md', '§1',
   '1.A Ön eleme — YASAL KAPI (puanlamadan önce)', 'Kural: **Alıcının kendi müşterileri tacir/esnaf değilse, sattığımız soğuk outreach sistemi Türkiye''de önceden onay olmadan çalıştırılamaz** (Yönetmelik m.6/3 sadece tacir/esnaf alıcıyı kapsar). Tüketiciye soğuk gönderim = İYS''de onay şartı = sistemin ana vaadi çöker.

| Aday sektör | Müşterisi kim | Yasal kapı | Sonuç |
|---|---|---|---|
| Diş / estetik klinik | Hasta (tüketici) | Onay + İYS zorunlu **ve** 12.11.2025 tanıtım yönetmeliği | **ELENDİ** |
| Özel eğitim / kurs | Veli (tüketici) | Onay + İYS zorunlu | **ELENDİ** |
| Emlak | Ağırlıkla tüketici | Onay + İYS zorunlu | **ELENDİ** |
| Düğün / organizasyon | Tüketici | Onay + İYS zorunlu | **ELENDİ** |
| Hukuk bürosu / SMMM | İşletme (tacir) | Kapı geçildi ama **alıcının kendi reklam yasağı** var (3568 m.44) | **ELENDİ** |
| Klima / tadilat | Karışık | Sadece **ticari/endüstriyel** segmentte kapı geçilir | Şartlı — kalır |
| Yazılım / ajans | İşletme (tacir) | Kapı geçilir | Kalır (**ikinci sırada**, gerekçe §10) |
| **OSGB / İSG hizmeti** | **İşletme (tacir/esnaf)** | **Kapı geçilir** | **KALDI** |', 'gate', 'offer', '1',
   0, 298, '20298189dd9b025497c5e5e94d4f543c3a2a74afc08034cc286f986dc0fae588'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'ornekler/TEKLIF-V1.md', '§1',
   '1.B Üç finalistin puanlanması', 'Ölçek 0–5. **Yasal kapı ve reklam hakkı 0 alırsa sektör elenir** (çarpan değil, kapı).

| Kriter | A) OSGB | B) SMMM / mali müşavir bürosu | C) Diş kliniği (implant/estetik) |
|---|---|---|---|
| **K1. Müşterisi tacir/esnaf mı** (yasal kapı) | **5** — tüm müşterileri işyeri | **5** — tüm müşterileri işletme | **0 — KAPI KAPALI** hasta = tüketici, önceden onay + İYS zorunlu |
| **K2. Alıcının reklam/tanıtım hakkı** (kapı) | **5** — yasak yok; yönetmelik sadece unvan/logo sınırlıyor | **0 — KAPI KAPALI** 3568 m.44: *"iş elde etmek için reklam sayılabilecek faaliyetlerde bulunamazlar"* | **1** — 12.11.2025 yönetmeliği: fiyat, kampanya, indirim, hasta yorumu, "uzman" ibaresi yasak |
| **K3. Müşteri başına yıllık değer** | **4** — az tehlikeli ≤10 çalışan: 2.600 + 2.900 = **5.500 TL/ay = 66.000 TL/yıl** (OSGBDER 2026 asgari tarife) | 3 — araştırılmadı | 5 — tek implant 20.000–35.000 TL (klinik ilan fiyatı, tek işlem, tekrarsız) |
| **K4. Gelir tekrarlı mı** | **5** — aylık/yıllık sözleşme | 5 — aylık sözleşme | 1 — çoğunlukla tek seferlik |
| **K5. Hedef evren liste çıkarılabilir mi** | **5** — "tüm işyerleri" kanunla tanımlı + il sınırlı | 4 — aynı evren | 2 — hastalar liste çıkarılamaz |
| **K6. Tarihli tetikleyici olay** | **5** — 01.01.2025 zorunluluk + aylık tekrarlayan **111.263 TL** ceza riski | 1 — yok | 1 — yok |
| **K7. Karar verici tek kişi mi** | **5** — sahip = satışçı | 4 — sahip | 3 — hekim + klinik müdürü ayrışabilir |
| **TOPLAM (kapılar geçilirse)** | **34 / 35** | **ELENDİ (K2 = 0)** | **ELENDİ (K1 = 0)** |

**Kaynaklar:** [OSGBDER 2026 asgari tarife](https://www.temelisg.com.tr/osgbder-2026-asgari-fiyat-tarifesi-yayimlandi) · [2026 İSG idari para cezaları](https://www.cottgroup.com/tr/blog/calisma-hayati/item/50-den-az-calisani-bulunan-az-tehlikeli-is-yerlerinde-isg-uzmani-ve-is-yeri-hekimi-zorunlulugu-yururluge-girdi) · [3568 m.44](https://ismmmo.org.tr/Mevzuat/IV-BOLUM-Cesitli-Hukumler-Madde-39-Madde-52---3991) · [diş kliniği tanıtım yönetmeliği 12.11.2025](https://dogukanyaylaci.com/dis-klinigi-reklam-yasagi-2026/) · [implant fiyat aralığı](https://www.pianodentalclinic.com/implant-fiyatlari/)

> **Motor uyarısı uygulandı** (`01` §2.3): "If you''re thinking that this could work for lots of people, that''s a signal that you''re doing it wrong." Bu teklif **sadece** tek il yetki belgeli, sahibi satışta olan OSGB için yazıldı. Kurumsal temizlik, ticari soğutma, endüstriyel tedarik için **yeniden çalıştırılması gerekir**, kopyalanamaz.

---', 'gate', 'offer', '1',
   0, 694, '31405dcd6f4cf39919573f2828ebdb2e4465f3e87ff4c8533f76237d07a241db'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'ornekler/TEKLIF-V1.md', '§2',
   '2. TEK ACI', '```
<ACI> = Yeni işyeri sözleşmesinin nereden geleceği sistemsiz; kimin arayacağı,
        kime ulaşılacağı ve o hafta kaç temas kurulacağı tesadüfe bağlı.
maliyet tipi: MONEY (birincil) + TIME (ikincil)
90 gün sürerse maliyeti: İmzalanmayan her işyeri için 3 ay × 5.500 TL = 16.500 TL
        doğrudan ciro kaybı; o işyeri rakip OSGB ile sözleşme imzaladığı anda
        kayıp 12 aya (66.000 TL) çıkar ve her yenilemede tekrar eder.
alıcının kendi ifadesi: "we''re leaking money" — "İş kaçırıyoruz, listeyi bir
        türlü toparlayamıyoruz."
```', 'procedure', 'offer', '2',
   0, 152, 'f4641766fd4193d40917efd4ef946819003275cceac9fd05e75a19c5eabe8d88'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'ornekler/TEKLIF-V1.md', '§90',
   '90 GÜN FİLTRESİ — uygulanmış hâli', '**Soru (motor §2.2):** *"If this pain continues for 90 days, what does it cost them?"*

**Cevap, sade dille, sayıyla:**

| Birim | Değer | Kaynak |
|---|---|---|
| Az tehlikeli, ≤10 çalışanlı bir işyerinin aylık bedeli | İş güvenliği uzmanı **2.600 TL** + işyeri hekimi **2.900 TL** = **5.500 TL/ay** | [OSGBDER 2026 asgari fiyat tarifesi](https://www.temelisg.com.tr/osgbder-2026-asgari-fiyat-tarifesi-yayimlandi) |
| Bir sözleşmenin 90 günlük değeri | **16.500 TL** | 5.500 × 3 |
| Bir sözleşmenin 12 aylık değeri | **66.000 TL** | 5.500 × 12 |
| Havuzun tükenme mekaniği | 01.01.2025''te yeni yükümlü hâle gelen işyeri havuzu **sonlu**; her ay rakipler tarafından tüketiliyor | [Boğaziçi YMM](https://www.bbdas.com.tr/2025-1-elliden-az-calisani-olan-ve-az-tehlikeli-sinifta-bulunan-isyerlerinde-isg-hizmeti-zorunlulugunun-kapsami-b-2639) |

**Tek cümlelik hâli (görüşmede söylenecek):**
> "90 gün sistemsiz kalırsanız, kaçırdığınız her işyeri size 16.500 TL''ye mal olur — ve o işyeri rakibinize imza attığı gün rakam 66.000 TL''ye çıkar, her yıl tekrar eder."

**Kaç işyeri kaçıyor?** — **Bu sayı araştırılmadı ve uydurulmayacak.** Adet, görüşmede alıcıya sorulacak niceleme değişkenidir (`02` §5.1 Nicelik, "peçete arkası hesap"). Birim maliyet kaynaklı, çarpan alıcıdan gelir.

**Yasak kelime denetimi (§2.2):** "verimsizlik", "daha iyi olabilir", "otomasyona ihtiyaçları var" — bu ifadelerin hiçbiri kullanılmadı. Acı, TL cinsinden bir sayıya bağlandı.

---', 'gate', 'offer', '90',
   0, 406, 'e065234d3509db7c7d5f1ddaac3b01d6b05bc5c67edf68fbca6634b06991fd44'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'ornekler/TEKLIF-V1.md', '§3',
   '3. SONUÇ', '```
<SONUÇ> = "OSGB sahibini, yeni sözleşme kaynağının tesadüfe kaldığı durumdan,
           14 gün içinde canlıya alınan ve ilindeki yeni yükümlü işyerlerine
           her hafta 250 doğrulanmış ilk temas kurup dönen her yanıtı
           satışçısının önüne koyan bir akışa geçiriyoruz."
ölçü birimi : hafta başına doğrulanmış ilk temas adedi (250) + yönlendirilen yanıt adedi
zaman sınırı: 14 gün (canlıya alma) — tam hacme ulaşma ~28 gün (ısıtma nedeniyle, §5)
düştüğü kutu: REVENUE INCREASED
korktuğu bedel: yeni satış elemanı almak / ajansa aylık bağlanmak
```

**A → B kalıbı (`01` §2.3):**
> "We get the OSGB owner from *new contracts depend on who happens to call* to *250 verified first contacts a week and every reply on the salesperson''s desk* — **without hiring anyone**."

**Kabul kriteri denetimi:**

| Kriter | Durum |
|---|---|
| Ölçülebilir | ☑ 250 doğrulanmış temas/hafta + yönlendirilen yanıt adedi |
| Zaman sınırlı | ☑ 14 gün canlı |
| Dört kutudan birinde | ☑ revenue increased |
| Tek cümle (paragraf değil) | ☑ |
| Tek alıcı / tek acı | ☑ |

**ÖNEMLİ — neyin ölçüldüğü konusunda dürüstlük:** Ölçülen birim **teslim edilen temas ve yönlendirilen yanıt**, imzalanan sözleşme değil. Yanıt oranı ve yanıt→imza oranı **araştırılmadı ve taahhüt edilmiyor** — motor `01` §4.3 bu alanlarda ders sayı vermediğini açıkça söylüyor. Sözleşmeyi imzalayan, alıcının kendi satış görüşmesidir (§5 HARİÇ-1). Bu sınır teklifte açıkça yazılı.

---', 'procedure', 'offer', '3',
   0, 404, '25cbdcfce4ac839c20565078aa4842fc29f92ac424dc11f09ebfd568cf55f336'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'ornekler/TEKLIF-V1.md', '§4',
   '4. MEKANİZMA — tam 3 adım', '```
<MEKANİZMA> = "we build your target list, make the first contact for you and
               hand you only the ones who reply, so new contracts stop depending
               on who happens to call — without adding a salesperson"
kategori          : capture-qualify-route  (uyarlama notu aşağıda)
araç adı geçiyor mu? HAYIR
sense check       : EVET — apaçık
```

**Türkçesi (alıcının önünde söylenecek hâli):**
> "İlinizde yeni yükümlü hâle gelmiş işyerlerinin listesini çıkarıyoruz, ilk teması sizin adınıza kuruyoruz ve sadece dönüş yapanları önünüze koyuyoruz."

**Sense check (`01` §2.4):** *"If I run this mechanism, does the outcome naturally happen?"*
→ Her hafta doğrulanmış hedef listesine temas kuruluyorsa ve dönen yanıtlar tek gelen kutusuna düşüyorsa, satış görüşmesi sayısı **doğal olarak** artar. Cevap apaçık → **basitleştirmeye gerek yok, ekleme yapılmadı.**

**Üç özellik denetimi:** tekrarlanabilir ☑ (haftalık döngü) · anlaşılabilir ☑ (üç fiil) · sonuca bağlı ☑ (yanıt = görüşme = sözleşme).

**Yanlış mekanizma kontrolü:** Dersin verdiği kötü örnek — *"we deploy an AI agent using an LLM with API integrations to automate your workflows"* — bu cümlenin hiçbir parçası teklifte yok. n8n, API, LLM, scraping, otomasyon kelimeleri alıcının önünde **kullanılmayacak** (`02` §6.6: "Tool names don''t survive retelling").

> ### ⚠️ MOTORLA ÇELİŞKİ — açıkça yazılıyor
> Motor `01` §2.4 dört kapalı mekanizma kategorisi veriyor ve hepsi **gelen talebi** işlemek üzerine kurulu ("we capture leads" = gelen sorguyu yakala). Bizim mekanizmamız talebi **dışarıdan üretiyor**. En yakın kategori capture-qualify-route ama birebir örtüşme yok.
> **Karar:** Kategorinin *yapısı* (üç fiil, araçsız, sonuca bağlı) harfiyen korundu; *"capture" kelimesinin gelen-talep anlamı* uyarlandı. Kategori adı motordan, içerik pazardan. Gizlenmiyor, burada yazılı.

---', 'procedure', 'offer', '4',
   0, 518, '822902b2b42c2c269a58ad30cead8d21a678523847a675573c33632fa1d9863b'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'ornekler/TEKLIF-V1.md', '§5',
   '5. KAPSAM SINIRLARI', '> Motor kuralı (`01` §2.5): sınırlar **para alınmadan önce** konur. *"if it''s not written, it will be assumed."*', 'text', 'offer', '5',
   0, 32, '2efab9a05df74a3aa873580a43a26e322a6adfbcdeecd787031172026c08845d'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'ornekler/TEKLIF-V1.md', 'DAHİL (somut kalemler)',
   'DAHİL (somut kalemler)', '1. **Tek il için hedef liste motoru** — yeni yükümlü işyeri kaydı (unvan, adres, ilçe, faaliyet, telefon, web, genel e-posta), tekilleştirilmiş, **haftalık yenilenen**, hedef: 250 doğrulanmış kayıt/hafta
2. **Bir adet çok adımlı ilk temas dizisi** — 1 açılış + 2 takip, Türkçe; Yönetmelik m.8 zorunlu içeriği (MERSİS + unvan + iletişim + konu satırında nitelik ibaresi) ve m.9 ret bağlantısı **gömülü**
3. **İYS ret kontrolü** — gönderim öncesi adreslerin İYS''ye kaydı ve ret durumunun kontrolü (Yönetmelik m.6/6) akışa entegre
4. **E-posta gönderim altyapısı** — 2 ek alan adı, 4 gönderim kutusu, SPF/DKIM/DMARC kaydı, ısıtma programı
5. **Yanıt yönlendirme** — dönen her yanıt tek gelen kutusuna + günlük özet
6. **Tek gösterge paneli** — haftalık gönderim / yanıt / yönlendirilen adet
7. **Bir devir oturumu** (onboarding + handover) + **yayına aldıktan sonra 7 gün ince ayar** *(motor §2.5 örnek kalemi)*', 'procedure', 'offer', '',
   0, 253, '343ac314a5d2951d99a5388ef0eff4c9891698649f305afb531da76c92117717'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'ornekler/TEKLIF-V1.md', 'HARİÇ (açık "yok" ifadeleri)',
   'HARİÇ (açık "yok" ifadeleri)', '1. **Satış görüşmesini biz yapmıyoruz** — randevuya gitmek, teklif vermek, sözleşme imzalamak müşteriye ait
2. **Yanıt oranı / randevu adedi / sözleşme adedi garantisi yok** — taahhüt edilen şey teslim edilen temas ve yönlendirilen yanıttır
3. **İYS marka kaydı, İYS paket bedeli ve KVKK metinlerinin hukuki onayı müşteriye ait** — teknik entegrasyonu biz kurarız, veri sorumlusu sıfatı ve hukuki sorumluluk müşteridedir
4. **Tüketiciye (gerçek kişi) soğuk gönderim yok** — sistem yalnızca tacir/esnaf alıcıya çalışır; bu bir tercih değil, yasal sınırdır (§9)
5. **Web sitesi yenileme yok, reklam yönetimi yok, içerik üretimi yok, CRM göçü yok, özel yazılım geliştirme yok**
6. **7/24 destek yok, sınırsız revizyon yok** — dizi metni için 2 revizyon turu dahil
7. **İkinci il / ikinci hizmet dikeyi kapsam dışı** — ayrı kapsam, ayrı fiyat (§6 kapsam yükselticisi)

> Kural (`01` §2.5): *"If it''s not listed and included, it''s not part of the scope."*
> Yasak kelime denetimi: "tam otomasyon", "uçtan uca yapay zekâ sistemi" gibi ifade **kullanılmadı**.', 'gate', 'offer', '',
   0, 293, '4eb5ec77c2d3f2e9433e1d2ef83c0da583a6c9bef9bd65f25a2c46b3d9dac764'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'ornekler/TEKLIF-V1.md', 'GİRDİLER (müşterinin sorumluluğu)',
   'GİRDİLER (müşterinin sorumluluğu)', '1. İYS marka kaydı + İYS erişimi (veya kaydı yapma yetkisi)
2. **MERSİS numarası ve ticaret unvanı** — her ticari elektronik iletide zorunlu (Yönetmelik m.8/2)
3. Alan adı satın alma onayı ve DNS erişimi
4. Yanıtları karşılayacak **tek kişi** (satış sorumlusu) ve gelen kutusu
5. Hedef tanımı: il, tehlike sınıfı, çalışan sayısı aralığı, dışlanacak mevcut müşteri listesi
6. Karar verici müsait değilken konuşulabilecek bir ekip kontağı

> **"Timeline starts when inputs are received."** — Girdiler eksikse takvim başlamaz.', 'procedure', 'offer', '',
   0, 146, '06587530131012f9055d4a5bb8250b3753a39d21c8000320d9aed542d4562f4b'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'ornekler/TEKLIF-V1.md', '§2.5',
   'TAKVİM (motor §2.5 aşama yapısı)', '| Aşama | İş |
|---|---|
| **Gün 0–2** | Erişim ve kurulum — alan adları, gönderim kutuları, DNS kayıtları, **ısıtma başlar**, İYS bağlantısı |
| **Gün 3–7** | İnşa ve iç test — liste motoru + dizi metni + ret akışı + iç test gönderimi |
| **Gün 8–10** | Müşteri incelemesi ve ince ayar — metin onayı, hedef filtresi, dışlama listesi |
| **Gün 11–14** | **Yayına alma ve devir** — canlı gönderim başlar, devir oturumu |
| **Gün 15–21** | Lansman sonrası 7 gün ince ayar |

> ### ⚠️ AÇIKÇA YAZILAN GERİLİM — 14 gün vs. ısıtma
> Yeni alan adları ve gönderim kutuları teslim edilebilirlik için ısıtma ister. **Gün 14''te sistem canlıdır ama düşük hacimde başlar; haftalık 250 hedefine ~28. günde ulaşılır.** Bu, teklifte ve sözleşmede bu cümleyle yer alır. Motor §2.5''in "yazılmayan varsayılır" kuralı gereği gizlenmiyor. Alternatif: müşteri 7 günde tam hacim isterse → **hız yükselticisi** devreye girer (§6).

---', 'procedure', 'offer', '2.5',
   0, 254, '134d0d2027a64ba1c2fed605f6a07323b29d9003ed582d0bfe3bca3cc2f164d8'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'ornekler/TEKLIF-V1.md', '§6.1',
   '6.1 PG-1 · OPERATING COST — "bunu temiz teslim etmenin bana gerçek maliyeti"', '> Motor kuralı: kapsam = zamanın, araçların, teslimat eforun, dikkatin. **Kazanmak istediğin miktar değil.**

**(a) Zaman**

Saat maliyeti tabanı: Türkiye yazılım geliştirme uzmanı ortalama aylık **69.300 TL** ([eleman.net, 2026](https://www.eleman.net/meslek/yazilim-gelistirme-uzmani/maas)) ÷ 180 saat/ay = **385 TL/saat**.

| Aşama | Saat |
|---|---|
| Gün 0–2 erişim ve kurulum | 6 |
| Gün 3–7 inşa ve iç test | 16 |
| Gün 8–10 inceleme ve ince ayar | 6 |
| Gün 11–14 yayına alma ve devir | 6 |
| Gün 15–21 lansman sonrası ince ayar | 4 |
| İlk ay operasyon ve gözetim | 6 |
| **Toplam** | **44 saat** |

44 × 385 = **16.940 TL**

*(Saat dağılımı: motorun §2.5 aşama yapısına yapılan operatör tahminidir — pazar verisi değildir, öyle sunulmuyor.)*

**(b) Araçlar — araç araç, gerçek güncel fiyatlarla**

| Araç | Rol | Fiyat (kaynak) | USD/EUR | TL/ay |
|---|---|---|---|---|
| **n8n Community (self-hosted)** | akış motoru | **ücretsiz** — [n8n.io/pricing](https://n8n.io/pricing/) | $0 | **0** |
| **Hetzner CX22** (2 vCPU / 4 GB / 40 GB) | n8n''in çalıştığı sunucu | [€4,35/ay](https://vpsfor.dev/posts/hetzner-cx22-pricing-2026/) | €4,35 | **236** |
| **Google Workspace Business Starter** × 4 kutu | gönderim kutuları | [$7/kullanıcı/ay yıllık taahhüt](https://www.emailtooltester.com/en/blog/google-workspace-pricing/) | $28 | **1.328** |
| **Instantly Growth** | ısıtma + dizi + kutu rotasyonu, 5.000 e-posta/ay | [$47/ay](https://instantly.ai/pricing) | $47 | **2.228** |
| **Google Places API** | hedef işletme keşfi | Text Search Pro $32/1.000 (**5.000 ücretsiz çağrı/ay**), Place Details Essentials $5/1.000 (**10.000 ücretsiz/ay**) — [kaynak](https://openplacesapi.com/blog/google-places-api-pricing) | ~1.000 işletme/ay ücretsiz kotanın içinde | **0** |
| **Toplam aylık araç** | | | **~$75 + €4,35** | **3.792** |

| Tek seferlik | Fiyat (kaynak) | TL |
|---|---|---|
| 2 × .com alan adı (yıllık) | [1.089,15 TL/yıl](https://www.natro.com/domain-sorgulama/com-domain-kayit) × 2 | **2.178** |

**LLM/AI API bilinçli olarak stack dışında.** Kişiselleştirme şablon değişkeniyle (unvan, ilçe, faaliyet) yapılıyor — motor §2.4 "basitleştir, ekleme yapma" kuralı. LLM eklenirse maliyet **araştırılmadı**, ayrıca fiyatlanır.

**(c) OPERATING COST — kurulum + ilk ay**

```
Zaman            16.940 TL
Araçlar (1 ay)    3.792 TL
Alan adları       2.178 TL
──────────────────────────
<OPERATING COST> 22.910 TL
```

**(d) Aylık işletim operating cost (kurulumdan sonra)**

```
Araçlar           3.792 TL
Zaman 6 sa × 385  2.310 TL
──────────────────────────
                  6.102 TL / ay
```', 'procedure', 'offer', '6.1',
   0, 723, 'fdc1ee1a5d17dc828fc0b709dd870df20dc3488d78663b6feee103d053b0f82a'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'ornekler/TEKLIF-V1.md', '§6.2',
   '6.2 PG-2 · FİYAT TABANI = operating cost × 3', '> Motorun verdiği **tek** fiyat çarpanı: 3. *"the moment that you violate your own pricing floor you lose authority even if the deal closes"*

| Kalem | Operating cost | **× 3 = TABAN** | **SATIŞ FİYATI** |
|---|---|---|---|
| Tam kurulum (14 gün + ilk ay) | 22.910 TL | **68.730 TL** | **75.000 TL** |
| Aylık işletim | 6.102 TL | **18.306 TL** | **20.000 TL / ay** |
| **Daraltılmış pilot** (4 hafta, tek il, panel yok, 26 saat) | 15.980 TL | **47.940 TL** | **55.000 TL** |

**Üç fiyatın üçü de kendi tabanının üstünde.** Taban altına inilmiyor — kibar olmak için değil, deneyim kazanmak için değil, daha hızlı kapatmak için değil (PG-2 üç yasak gerekçe).

**Fiyat aralığı:** **55.000 TL (pilot) → 75.000 TL kurulum + 20.000 TL/ay (standart) → 120.000 TL + 35.000 TL/ay (yükselticili).**

**Değer çapası (`02` §6.1 üç parçalı çerçeve):**
Bir imzalanan az tehlikeli ≤10 çalışanlı işyeri = **66.000 TL/yıl**. Yani **75.000 TL kurulum ≈ tek bir işyeri sözleşmesinin bir yıllık değeri**; 20.000 TL/ay ≈ **3,6 işyeri/ay** eşiği. Bu, savunulan bir rakam değil, sonuç ağırlığıyla eşleştirilmiş bir rakamdır.

**Piyasa çapraz kontrolü:** Türkiye''de dijital ajans aylık yönetim ücretleri Google Ads/SEO için **27.500–51.000+ TL/ay**, web projeleri **15.000–100.000+ TL** ([Avangard 2026](https://avangardreklam.com/blog/reklam-ajansi-fiyatlari-2026/)). Teklif bu bandın içinde ve aylık tarafında **altında** kalıyor — fiyat pazar dışı değil.', 'gate', 'offer', '6.2',
   0, 399, 'a3e5fb4aefaf03bca6c32a137ea5d8c338b4c28921cb2107c4caf11b28535d20'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'ornekler/TEKLIF-V1.md', '§6.3',
   '6.3 PG-3 · WALKAWAY RULE (görüşmeden önce yazıldı)', '```
<WALKAWAY RULE> = "Alıcı fiyatı karşılayamıyorsa sakince çekilirim.
                   Tartışmam, gerekçelendirmem, savunmam."
```
Sakince çekildikten sonra iki daldan biri: (a) çerçeveye teslim olur → devam; (b) reddeder → doğru eşleşme değil, sorun yok. **Her iki dalda da fiyat değişmez.**
> *"buyers relax when they feel certainty and they push when they feel need"*', 'procedure', 'offer', '6.3',
   0, 104, 'b5ba722907ac42eb17e34b1dd49549d23456495ab39d58fe21b1e3c505bd1e7f'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'ornekler/TEKLIF-V1.md', '§6.4',
   '6.4 PG-4 · YÜKSELTİCİLER (pazarlık değil, seçim)', '| # | Yükseltici | Bu teklifteki karşılığı | İlk müşteride seçili mi |
|---|---|---|---|
| 1 | **Hız** | Baz: 14 gün canlı / ~28 gün tam hacim. **7 günde tam hacim** isteniyorsa hazır ısıtılmış altyapı + öncelikli takvim → premium | Hayır |
| 2 | **Risk üstlenme** | "Ayda N yanıtın altında kalırsa o ayın ücreti alınmaz" tipi taahhüt | **HAYIR — bilinçli.** Baz veri yok; veri olmadan sonuç garantisi vermek fiyat çerçevesini değil, işi riske atar. İlk kohort ölçüldükten sonra açılır |
| 3 | **Kapsam** | +2. il, +telefon kanalı, +CRM''e yazma, +teklif şablonu üretimi, +ikinci dizi | Hayır |
| 4 | **Kesinlik** | Haftalık rapor + aylık gözden geçirme + yedek gönderim alan adı + teslim edilebilirlik izleme | **Evet** (standart pakette) |', 'procedure', 'offer', '6.4',
   0, 206, '2a7a96f5f100708eb7792c59cb620648ded62a9bf187eec8620b7700166f1cce'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'ornekler/TEKLIF-V1.md', '§6.5',
   '6.5 PG-5 · AŞAĞI HAREKET YASAĞI', '```
Sonuç ağırlığı arttı mı?
  ├─ EVET → fiyat artar
  ├─ HAYIR → fiyat sabit
  └─ Alıcı karşılayamıyor → sakince çekil
```

**Pilot bir indirim DEĞİLDİR.** 55.000 TL, *daraltılmış kapsamın kendi operating cost''unun × 3''üdür*. Kapsam küçüldüğü için fiyat küçüldü — baskı geldiği için değil. Bu ayrım korunmazsa PG-5 ihlal edilmiş olur.

---', 'procedure', 'offer', '6.5',
   0, 95, 'f689e04925c077ddf2a4bbcb3420e1dbefcd107f80404a0813de1904bb060f5d'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'ornekler/TEKLIF-V1.md', '§7.1',
   '7.1 Motor ne diyor', 'Motor `01` §2.6 ve §4.1 açık: **"Proof Stack / Proof Proxy" adında bir ders bu iki dosyada YOK.** Elde iki kırıntı var:

1. `[KANIT]` Proof, teklifin beş "clear"ından biri sayılıyor (*"Clear buyer, clear pain, clear outcome, clear scope, clear proof"*).
2. `[KANIT]` **Proof 15 saniyelik versiyona GİRMEZ** — *"no steps no tools no proof stacking no pricing those come in later"*.

> Motorun talimatı: *"Ders bu konuda hiçbir sayı vermiyor — kaç referans, kaç vaka çalışması, hangi metrik: yok. Uydurma. Proof bölümünü boş bırak ve kaynağı bulunca doldur."*

**Yani: "Proof Proxy mantığı uygulanabilir mi?" sorusunun dürüst cevabı — motorda uygulanacak bir Proof Proxy mantığı yok.** Uydurulmuş bir proof-proxy prosedürü buraya yazılmayacak.', 'procedure', 'offer', '7.1',
   2, 206, 'bb72d2139d5ae041dfbcac96a736d64cc52f5e7723329a4f67e9495db9139eaf'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'ornekler/TEKLIF-V1.md', '§7.2',
   '7.2 Motorun boşluk için verdiği yedek — bunlar uygulandı', '| Yedek güven mekanizması | Bu teklifte nerede |
|---|---|
| **Mekanizmanın sadeliği** (§2.4) | Üç fiil, araç adı yok, sense check apaçık — §4 |
| **Yazılı sınırlar** (§2.5) | 7 dahil / 7 hariç / 6 girdi / 5 aşamalı takvim — §5. Ayrıca ısıtma gerilimi ve "garanti yok" açıkça yazılı |
| **Kontrast cümlesi** (§2.8) | "Çoğu firma bunu satın alınmış listeyle, ajans reklamıyla ya da bir satış elemanı daha alarak çözmeye çalışıyor. Biz farklı yapıyoruz." |
| **Additive çerçeveleme** (§2.8) | "Bu, mevcut satış akışınızın üstüne oturur. OSGB''nizi ya da İSG-KATİP süreçlerinizi yeniden kurmaz." — *"buyers don''t want rebuilds, they want upgrades"* |', 'procedure', 'offer', '7.2',
   0, 180, 'a635c0904226b6d9fda807fa44987c1effc80e89964ed138b304bf8d2fc11639'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'ornekler/TEKLIF-V1.md', '§7.3',
   '7.3 Referans yokluğunun operasyonel çözümü — kaynaklı', 'Kaynak motor `01` değil, **motor `02` §8.2 LCDC "De-risk"** — bütçe/risk endişesinin nötrleştirilmesi için verilen birebir cümle:

> `[KANIT]` *"That''s why the next step is small. We can run a diagnostic or pilot to create certainty before we roll anything out."*
> Onay sorusu: *"If the pilot proves X, is the budget still a blocker?"*

**Uygulanmış hâli:**

```
Daraltılmış pilot — 4 hafta, tek il, tek tehlike sınıfı
  Fiyat  : 55.000 TL   (kendi operating cost''unun × 3''ü — indirim DEĞİL)
  Teslim : ~1.000 doğrulanmış hedef + tam dizi + yanıt yönlendirme
  Ölçülen: teslim edilen temas adedi, yanıt adedi, yanıt→randevu adedi
  Sonuç  : Bu sayılar, ikinci müşteriye satılacak KANITIN kendisidir.
```

**Ücretsiz çalışma yapılmıyor.** Motor `01` §2.7 ücretsiz veya taban altı çalışmaya izin vermiyor: *"not to gain experience"* açıkça yasak gerekçeler arasında. Kanıt açığı **fiyat düşürerek değil, kapsam daraltarak ve ölçüm taahhüdü vererek** kapatılıyor.

**Ek dürüstlük hamlesi (`02` §7.3, sakin baskınlık):** Referans sorulduğunda savunmaya geçilmiyor, gerçek söyleniyor ve çerçeve sonuca döndürülüyor:
> "Bu hizmette ilk müşterimsiniz — bu yüzden kapsamı 4 haftaya ve tek ile daralttım ve size sayıyla rapor veriyorum. Sizin ölçtüğünüz şey, benim bir sonraki müşteriye göstereceğim şey. İkimizin de işine gelen tek yapı bu."

---', 'gate', 'offer', '7.3',
   1, 372, 'a3249536e5f2270f3ed7e6b0b07cd4474349c8a1c88ed284cb1b893db30694e4'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'ornekler/TEKLIF-V1.md', 'Türkçe (ayakta, notsuz söylenecek hâli)',
   'Türkçe (ayakta, notsuz söylenecek hâli)', '> **"OSGB sahiplerinin yeni sözleşmeyi tesadüfe bırakmasını bitiriyoruz. İlinde yeni yükümlü olmuş işyerlerini buluyoruz ve ilk teması onlar adına kuruyoruz. Çalışıyor çünkü bu işyerleri hizmeti kanunen almak zorunda. Sonraki adım, sizin kurulumunuza oturuyor mu diye kısa bir görüşme."**', 'procedure', 'offer', '',
   0, 80, '0db533091e5923c82f2a8024493452ad933e596f1901c993014da4434ec3ae13'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'ornekler/TEKLIF-V1.md', 'English',
   'English', '> **"We stop OSGB owners from leaving new contracts to chance. We find the workplaces in their province that are now legally required to have this, and make first contact for them. It works because those workplaces have to buy it by law. The next step is a short call to see if this fits your setup."**', 'text', 'offer', '',
   0, 84, '360f0660eb7166eca2294cdfbd5f34ff73660c956e6790e75ac1941cffa176b5'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'ornekler/TEKLIF-V1.md', '§8.1',
   '8.1 TAM DENETİM ÇİZELGESİ — çalıştırıldı', '```
A. YAPI
   ☑ "We help <ALICI> get <SONUÇ>."      → "OSGB sahiplerinin ... bitiriyoruz"
   ☑ "We do this through <MEKANİZMA>."   → "İşyerlerini buluyoruz ve ilk teması kuruyoruz"
   ☑ "It works because <FARK>."          → "çünkü kanunen almak zorunda"
   ☑ "The next step is <SONRAKİ ADIM>."  → "kısa bir görüşme"
   ☑ Sıra doğru
B. İÇERİK
   ☑ Adım anlatımı YOK    ☑ Araç adı YOK (n8n/API/AI geçmiyor)
   ☑ Kanıt yığma YOK      ☑ Fiyat YOK
C. TESLİM
   ☑ Ayakta  ☑ Notsuz  ☑ Konuşma ortasında  ☑ Doldurma kelime yok
      ("yani", "şey", "aslında" — hiçbiri yok)
D. DUYGU
   ☑ Nötr ve kayıtsız — hedef durum. Acele/gergin/hevesli değil.
      Kontrol: fiyat tabanı yazılı olduğu için "kapatmam lazım" baskısı yok (PG-3).
E. SÜRE
   ☑ 37 kelime ≈ 13–14 saniye (≤15 sn)
F. DAVET
   ☑ "sizin kurulumunuza oturuyor mu diye kısa bir görüşme"
      = dersin birebir kalıbı "a short call to see if this fits your <KURULUM>"
      Baskısız devam daveti ☑

TÜMÜ ☑ → TEKLİF KİLİTLİ. Karar görüşmesi ve outreach aşamasına geçilebilir.
```', 'procedure', 'offer', '8.1',
   0, 287, '5c217c5d11d6753dd643f7de2f12276b8c1acf56be82006ad666982ed4d82bfd'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'ornekler/TEKLIF-V1.md', '§8.2',
   '8.2 Tam teklif — 7 parçalı iskelet (01 §2.8 OF-3, sıra değiştirilmedi)', '```
1 SONUÇ     : OSGB sahibini, yeni sözleşmenin tesadüfe kaldığı durumdan, ilindeki
              yeni yükümlü işyerlerine her hafta doğrulanmış ilk temasın kurulduğu
              ve dönen her yanıtın satışçısının önüne düştüğü bir akışa geçiriyoruz
              — yeni personel almadan.

2 MEKANİZMA : Bunu, hedef listeyi çıkarıp ilk teması sizin adınıza kurarak ve
              sadece dönenleri önünüze koyarak yapıyoruz.

3 OMURGA    : Bunu yapmak için (1) ilinizdeki yeni yükümlü işyerlerini bulup
  [TAM 3]     doğruluyoruz, (2) izin durumunu kontrol edip ilk teması kuruyoruz,
              (3) dönen her yanıtı satışçınıza yönlendiriyoruz.

4 FARK      : Bu çalışıyor çünkü hedef kitle rastgele değil — 1 Ocak 2025''te
              yükümlü hâle gelmiş ve kanunen almak zorunda olduğu hizmeti hâlâ
              almamış işyerleri; ve gönderim tacir/esnaf istisnası ile İYS ret
              kontrolü üzerine kurulu, yani kapatılabilir bir kanal değil.
  KONTRAST  : Çoğu firma bunu satın alınmış listelerle, ajans reklamıyla ya da bir
              satış elemanı daha işe alarak çözmeye çalışıyor. Biz farklı yapıyoruz.

5 SINIR     : Bu, mevcut satış akışınızın üstüne oturur. Yeni sözleşme kaynağını
              düzeltir; OSGB''nizi ya da İSG-KATİP süreçlerinizi yeniden kurmaz.
              Kurulum 14 gün sürer ve sonra sürekli çalışır.

6 FİYAT     : Bunun gibi çözümler kapsama göre 75.000 TL kurulum + 20.000 TL/ay''dan
              başlıyor.

7 SONRAKİ   : Sonraki adım, yatırımı güvenceye alıp uygulamaya başlamak.
```

**Omurga eşiği denetimi (`01` §2.8):** *"There''s three steps, no more."* → **3 adım. ☑** 4+ adım çıkmadı; İYS kontrolü ayrı adım yapılmadı, 2. adımın içine gömüldü.', 'procedure', 'offer', '8.2',
   0, 474, 'cc89cdfdc13a2a8368dd46bebcc1ae78fe4260e4272f7d8afaee2e7de2675ab2'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'ornekler/TEKLIF-V1.md', '§8.3',
   '8.3 Değer çerçevesi — üç parça (02 §6.1–6.2)', '> "Söylediklerinize göre asıl mesele **yeni sözleşmenin nereden geleceğinin belirsiz olması**. Maliyeti kabaca **kaçırdığınız her işyeri için ayda 5.500 TL, 90 günde 16.500 TL**. İstediğimiz sonuç, **14 gün içinde her hafta ilinizdeki yeni yükümlü işyerlerine ulaşan bir akış ve dönen her yanıtın satışçınızın önüne düşmesi**. Yolu basit: **hedef listeyi çıkarıyoruz, ilk teması sizin adınıza kuruyoruz, dönenleri size veriyoruz.** Böylece bu, adam almadan durur."
>
> **— sonra DUR ve tepkisini bekle.** (`02` §6.2)

**Kapatan soru (`02` §6.8):**
> "Bu sonucu 14 günde verip o maliyeti ortadan kaldırabilseydik, temiz bir sonraki adımı görmek ister miydiniz?"', 'procedure', 'offer', '8.3',
   0, 184, '6132f75e805a00e3f00ccb10cc02ff8571f4eb445ee2f3eed5be89a7eb4bb5de');

insert into skill_chunks (version_id, doc, section, heading, body, kind, engine, step, evidence_count, token_estimate, sha256)
values ((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'ornekler/TEKLIF-V1.md', '§8.4',
   '8.4 İtiraz önleme — teklif ETMEDEN önce sorulacak 3 satır (02 §8.1)', '1. "Bunun sizin için apaçık bir ''evet'' olması için neyi görmeniz gerekirdi?"
2. "İkimize de mantıklı gelse bile, bunun olmasını ne durdurabilir?"
3. "Sonuçlar cazip olsa da, tereddüt etmenize sebep olacak, emin olmadığınız bir şey var mı?"

**Bu teklife özgü, önceden hazırlanmış cevaplar:**

| Beklenen endişe | LABEL → CLARIFY → DE-RISK → CONFIRM |
|---|---|
| **"Bu yasal mı? İYS''den ceza yeriz."** | "Yasal risk, anladım." → "Endişeniz onay mı, İYS kaydı mı, KVKK mı?" → "Sistem yalnızca tacir/esnaf alıcıya gidiyor; Yönetmelik m.6/3 önceden onay aramıyor, m.6/6 uyarınca adresler İYS''ye kaydediliyor ve ret kontrol ediliyor; her iletide MERSİS, unvan, konu satırında nitelik ibaresi ve ret bağlantısı var. Gerçek kişi adresi hedeflenmiyor." → "Bu, endişeyi kaldırıyor mu?" |
| **"Referansınız yok."** | "Doğru, bu hizmette ilk müşterimsiniz." → "Endişeniz sonuç mu, teslim riski mi?" → "Bu yüzden kapsamı 4 haftaya ve tek ile daralttım; ölçtüğüm her sayıyı size raporluyorum." → "Pilot bu sayıları çıkarırsa, geri kalan bir engel kalır mı?" |
| **"Bizde zaten bir satış elemanı var."** | (etiketle) → "O eleman haftada kaç yeni işyerine ilk temas kuruyor?" → *(araca/kişiye saldırma — sonuca dön)* "Mesele eleman değil, hafta başına kaç doğrulanmış temas çıktığı." |
| **"Pahalı."** | "Bütçeye göre mi pahalı, algılanan değere göre mi?" → "Değer netse ve risk düşükse bütçe hâlâ engel mi?" → "Asıl soru fiyat değil, hâlihazırda her ay ödediğiniz maliyetten ucuz olup olmadığı: kaçırdığınız her işyeri yılda 66.000 TL." → "Kapsamı daraltıp sonucu önce kanıtlarsak fiyat endişesi kalkar mı?" |

---', 'procedure', 'offer', '8.4',
   0, 445, '3953e3d4ff07aab0775acf07ea48debdf0dc328f0a3cdb316039e967369a84fb'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'ornekler/TEKLIF-V1.md', '§9',
   '9. YASAL ÇERÇEVE — KVKK / İYS', '> **Bu bölüm teklifin süsü değil, ürünün çalışma koşuludur.** Yanlışsa satılan sistem yasadışıdır.', 'text', 'offer', '9',
   0, 28, '2d3627f926ac6b4091f21559e35826ff717905ef1488581917d418f41dbce66b'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'ornekler/TEKLIF-V1.md', '§9.1',
   '9.1 Soğuk ticari e-posta Türkiye''de ne gerektirir?', '**Adım 1 — Bu bir "ticari elektronik ileti"dir.** 6563 sayılı Kanun m.2: *"elektronik posta, kısa mesaj hizmeti gibi vasıtalar kullanılarak elektronik ortamda gerçekleştirilen ve ticari amaçlarla gönderilen veri, ses ve görüntü içerikli iletiler."* Soğuk satış e-postası tam olarak budur. — [6563 sayılı Kanun](https://www.mevzuat.gov.tr/MevzuatMetin/1.5.6563.pdf)

**Adım 2 — Ana kural: ÖNCEDEN ONAY.** Yönetmelik m.5: hizmet sağlayıcı mal/hizmetlerini tanıtmak, pazarlamak veya işletmesini tanıtmak amacıyla gönderdiği iletiler için **önceden onay alır**; İYS''de onayı bulunmayan alıcıya ileti gönderilemez.

**Adım 3 — B2B İSTİSNASI VAR. Bu teklifin yasal omurgası budur.**

> **Yönetmelik m.6/3 (birebir):**
> *"Tacir veya esnaf olan alıcıların elektronik iletişim adreslerine gönderilen ticari elektronik iletiler için önceden onay alınması zorunlu değildir. Ancak tacir ve esnafların 9 uncu maddede yer alan reddetme hakkını kullanması halinde onayları alınmadan ticari elektronik ileti gönderilemez."*

> **Yönetmelik m.6/6 (birebir) — ATLANIRSA HER ŞEY ÇÖKER:**
> *"Üçüncü fıkra kapsamında ileti gönderilmesinden önce tacir veya esnaf olan alıcıların elektronik iletişim adresleri hizmet sağlayıcı tarafından İYS''ye kaydedilir ve İYS üzerinden alıcıların ret hakkını kullanıp kullanmadığı kontrol edilir."*

— [Yönetmelik konsolide metin, Lexpera](https://www.lexpera.com.tr/mevzuat/yonetmelikler/ticari-iletisim-ve-ticari-elektronik-iletiler-hakkinda-yonetmelik) · [mevzuat.gov.tr PDF](https://www.mevzuat.gov.tr/File/GeneratePdf?mevzuatNo=20914&mevzuatTur=KurumVeKurulusYonetmeligi&mevzuatTertip=5)

**Yani B2B istisnası "İYS''siz gönder" demek DEĞİL. Şu demek: onay toplamak yerine ret kontrol et.**', 'procedure', 'offer', '9.1',
   0, 475, '49600ee679671d091cd09490e4b8b22834ab1ed6932ad09a95ed003ceb095151'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'ornekler/TEKLIF-V1.md', '§9.2',
   '9.2 Her iletide zorunlu içerik (Yönetmelik m.8, m.9)', '| Zorunluluk | Madde |
|---|---|
| **Tacir gönderici:** MERSİS numarası + ticaret unvanı | m.8/2 |
| **Esnaf gönderici:** ad-soyad + T.C./vergi kimlik numarası | m.8/2 |
| İletişim bilgileri (telefon, e-posta vb.) | m.8/5 |
| **Nitelik ibaresi** — "tanıtım / kampanya / bilgilendirme" — e-postada **KONU satırında** | m.8/6 |
| **Ret imkânı her iletide** (URL, müşteri hizmetleri numarası vb.) | m.9/3, m.9/4 |
| Ret bildirimi alınınca **3 iş günü içinde** gönderim durur | m.10 |
| Ret bildirimi **3 iş günü içinde** İYS''ye bildirilir | m.9/6 |', 'procedure', 'offer', '9.2',
   0, 152, '446a330cc29986105382feef3d6f511de37a39e37bedc92df90289284a6d015f'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'ornekler/TEKLIF-V1.md', '§9.3',
   '9.3 KVKK katmanı — 6563''ten AYRI ve ek', '6563''e uymak KVKK''ya uymak demek değildir. İki ayrı rejim.

- **Adres gerçek kişiyi tanımlıyorsa** (`ahmet.yilmaz@firma.com`, esnafın şahsi adresi) → kişisel veridir → KVKK m.5 işleme şartı + m.10 aydınlatma yükümlülüğü doğar. Tacir/esnaf istisnası bunu **otomatik karşılamaz** — [Gün + Partners analizi](https://gun.av.tr/tr/goruslerimiz/guncel-yazilar/ticari-elektronik-ileti-gonderimi-hakkinda-kisisel-verileri-koruma-kurulu-kararlari)
- **Tam bu senaryo Kurul önüne gelmiştir:** *"İlgili kişinin internet arama motorlarında yapılan aramalardan elde edilen iş yeri e-postasının açık rızası alınmaksızın veri sorumlusu bir pazarlama şirketi tarafından ticari elektronik ileti gönderilmesi suretiyle işlenmesi"* — [KVKK Kurul kararı 01/09/2022, 2022/861](https://www.kvkk.gov.tr/Icerik/7580/2022-861). **Karar metnine erişilemedi (robots kısıtı); başlık birebir alıntıdır, hüküm ve ceza tutarı araştırılmadı.**
- **Alenileştirme (kamuya açık olma) tek başına yetmez.** KVKK "Alenileştirme Hakkında Kamuoyu Duyurusu": veri kamuya açık olsa bile, kişi **alenileştirme iradesini** ortaya koymuş olmalı ve veri **alenileştirme amacıyla sınırlı** işlenmelidir; sosyal medyada paylaşılan iletişim bilgisinin reklam amacıyla işlenmesi bu amacı aşar — [duyuru](https://www.kvkk.gov.tr/Icerik/6843/-ALENILESTIRME-HAKKINDA-KAMUOYU-DUYURUSU), [özet](https://www.narterlaw.com/alenilestirme-hakkinda-kamuoyu-duyurusu/)
- **YENİ VE ÖNEMLİ NÜANS:** Anayasa Mahkemesi **17.06.2026** tarihli *ViennaLife Emeklilik ve Hayat A.Ş.* kararında, "alenileştirme amacına aykırı kullanım" ölçütünün kanunda değil yalnızca idari bir rehberde yer aldığını tespit ederek **suçta ve cezada kanunilik ilkesinin ihlal edildiğine** hükmetmiştir — [Erdem & Erdem](https://www.erdem-erdem.av.tr/bilgi-bankasi/kvkk-kapsaminda-verilen-idari-para-cezasina-iliskin-anayasa-mahkemesi-karari-yayimlandi), [Alomaliye](https://www.alomaliye.com/2026/06/16/kvkk-cezasinda-anayasa-mahkemesinden-onemli-iptal-karari/), [Memurlar.net](https://www.memurlar.net/haber/1170248/anayasa-mahkemesi-kvkk-nin-idari-para-cezasini-iptal-etti.html).
  **Bu bir serbestlik belgesi değildir:** yalnızca "alenileştirme amacına aykırılık" gerekçeli cezanın dayanağını sarsar. Aydınlatma yükümlülüğü ve geçerli işleme şartı ihtiyacı yerinde durur. Karar taze; içtihada nasıl oturacağı **belirsiz**.', 'procedure', 'offer', '9.3',
   0, 650, '82a7c3fb45a7c2127b9fdc6a9eb0f3d7adbd3d61d7a361813809c63f363d6a77'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'ornekler/TEKLIF-V1.md', '§9.4',
   '9.4 UYGULANACAK KURAL SETİ — sistemin içine gömülü', '| # | Kural | Dayanak |
|---|---|---|
| 1 | **Yalnızca tacir/esnaf alıcıya gönderim.** Tüketiciye asla. | m.6/3 |
| 2 | **Yalnızca kurumsal/genel posta kutuları** (`info@`, `bilgi@`, `iletisim@`, `satis@`). Gerçek kişi adı içeren adres hedeflenmez. | Gerçek kişiyi tanımlamayan adres kişisel veri sayılmaz → KVKK maruziyeti asgariye iner |
| 3 | **Gönderim öncesi adresler İYS''ye kaydedilir ve ret durumu kontrol edilir.** | **m.6/6 — pazarlıksız** |
| 4 | Her iletide MERSİS + unvan + iletişim + **konu satırında nitelik ibaresi** + ret bağlantısı. | m.8/2, m.8/5, m.8/6, m.9/4 |
| 5 | Ret gelince **3 iş günü içinde** durdur; **3 iş günü içinde** İYS''ye bildir. Kalıcı bastırma listesi. | m.10, m.9/6 |
| 6 | Veri sorumlusu = **müşteri (OSGB)**. Satıcı teknik kurucudur; sözleşmede rol ayrımı ve müşterinin İYS/KVKK sorumluluğu yazılı. | KVKK |
| 7 | İYS marka kaydı müşteri adına. Manuel yönetim için **"Temel Hizmetler" paketi ücretsiz**; toplu/entegre yönetim için en küçük paket **İLETİ-5: 4.601 TL/yıl (5.000 adres, KDV dahil)**. | [VatanSMS İYS tarifesi](https://www.vatansms.com/iys-fiyat-tarifesi) |', 'procedure', 'offer', '9.4',
   0, 309, 'd73945cf857c2122cb6c1d720b98cc72dcb37fb6bfb5517f6188ecdedc9d0dd3'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'ornekler/TEKLIF-V1.md', '§9.5',
   '9.5 Ceza riski — uyulmazsa (2026 tutarları)', '| Aykırılık | 2026 idari para cezası |
|---|---|
| Ticari elektronik iletinin onaysız / onaya aykırı gönderilmesi | **2.859 – 14.309 TL** |
| Ret hakkı ve promosyon şartı yükümlülüklerine aykırılık | **5.723 – 42.930 TL** |

**Çarpan uyarısı:** İletinin **birden çok alıcıya** gönderilmesi hâlinde ceza **on katına kadar** artırılarak uygulanır ([BTS Legal](https://www.bts-legal.com/insights/publications/hizmet-saglayicilar-icin-ticari-elektronik-ileti-yonetim-sistemi-kayit-yukumlulugu-hakkinda-sikca-sorulan-sorular/)) → toplu gönderimde onaysız/kuralsız gönderim pratik tavanı **~143.000 TL**''ye çıkar. — [2026 tebliğ özeti, Erdem & Erdem](https://www.erdem-erdem.av.tr/bilgi-bankasi/elektronik-ticaret-kanunu-kapsaminda-idari-para-cezalari-2026-yili-icin-guncellendi)', 'procedure', 'offer', '9.5',
   0, 215, '42281fc97d8be71f8c1e4482e27ffe2587063b1e324d0f44755c5ecac88ba257'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'ornekler/TEKLIF-V1.md', '§9.6',
   '9.6 TEK PARAGRAFLIK SONUÇ', 'Türkiye''de bir işletmeye soğuk ticari e-posta göndermek, alıcı **tacir veya esnaf** ise önceden onay gerektirmez (Ticari İletişim ve Ticari Elektronik İletiler Hakkında Yönetmelik m.6/3) — ama bu bir muafiyet değil, **koşullu bir istisnadır**: gönderimden önce alıcı adreslerinin **İYS''ye kaydedilmesi ve ret hakkını kullanıp kullanmadıklarının İYS üzerinden kontrol edilmesi zorunludur** (m.6/6); her iletide MERSİS numarası + ticaret unvanı, iletişim bilgileri, konu satırında "tanıtım/kampanya/bilgilendirme" nitelik ibaresi ve çalışan bir ret bağlantısı bulunmalı (m.8, m.9), gelen ret 3 iş günü içinde uygulanıp İYS''ye bildirilmelidir (m.10, m.9/6). Tüketiciye (gerçek kişiye) soğuk gönderimde bu istisna **yoktur** — bu yüzden hasta, veli, ev sahibi gibi tüketici hedefleyen hiçbir dikey bu ürünle yasal olarak servis edilemez. KVKK ayrı ve ek bir rejimdir: adres gerçek kişiyi tanımlıyorsa kişisel veridir, işleme şartı ve aydınlatma yükümlülüğü doğar (Kurul''un 2022/861 sayılı kararı tam olarak "arama motorundan bulunan iş yeri e-postasına açık rıza olmadan ticari ileti gönderimi" senaryosuna ilişkindir); AYM''nin 17.06.2026 tarihli ViennaLife kararı "alenileştirme amacına aykırılık" gerekçeli cezaların kanuni dayanağını sarsmışsa da aydınlatma ve geçerli işleme şartı ihtiyacını kaldırmaz. **Güvenli kanal ve tasarım kararı: yalnızca tacir/esnaf alıcıya, yalnızca kurumsal/genel posta kutularına (`info@`, `bilgi@`), İYS kaydı ve ret kontrolü yapılmış, m.8 içerik zorunluluklarına uygun, tek tıkla ret içeren e-posta.** Uyulmazsa 2026''da onaysız gönderim 2.859–14.309 TL, ret ihlali 5.723–42.930 TL ve toplu gönderimde on katına kadar artırılır.

---', 'text', 'offer', '9.6',
   0, 462, '9802d5216f5e5d3b8f6c5d85a86242e3440dd2af059371c12b7a005a3cfdbb2c'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'ornekler/TEKLIF-V1.md', '§10',
   '10. AÇIK RİSKLER', '| # | Risk | Neden gerçek | Azaltma / durum |
|---|---|---|---|
| 1 | **E-posta bulunabilirlik oranı bilinmiyor.** Google Places işletmenin web sitesini verir, e-postasını değil; küçük Türk işletmelerinin önemli bir kısmının sitesi/yayınlanmış e-postası yok. | 250 doğrulanmış temas/hafta hedefi **doğrulanmadı** | **Araştırılmadı.** Pilotun 1. haftasında ölçülecek ilk sayı budur. Hedef tutmazsa hacim taahhüdü aşağı revize edilir — fiyat değil (PG-5). Yedek kaynak: oda/dernek üye dizinleri, sektörel rehberler |
| 2 | **Yanıt oranı ve yanıt→imza oranı bilinmiyor.** | Motor `01` §4.3: bu alanlarda ders sayı vermiyor | Taahhüt edilmiyor, kapsam dışı yazıldı (§5 HARİÇ-2). Pilot ölçer |
| 3 | **14 gün canlı ≠ 14 gün tam hacim.** Isıtma ~28 gün ister. | Teslim edilebilirlik riski + beklenti uyuşmazlığı | §5''te açıkça yazılı; hız isteyene yükseltici (PG-4/1) |
| 4 | **Acı yanlış teşhis edilmiş olabilir.** Motor `02` §7.2/1: *"leads aren''t usually the problem. They''re the visible symptom."* OSGB''nin gerçek darboğazı kapanış oranı veya churn ise bu teklif yanlış ilaçtır. | Yüksek olasılıklı | Karar görüşmesinde **meydan okuma tip 1** zorunlu: "Hacme koşmadan önce kaçağın nerede olduğunu görmek isterim." Kaçak kapanışta ise teklif satılmaz, diskalifiye edilir |
| 5 | **Güncel OSGB sayısı ve il dağılımı bilinmiyor.** Elde 2014 tarihli veri var (≈1.685). | Pazar büyüklüğü hesaplanamıyor | **Araştırılmadı.** İSG-KATİP / Bakanlık istatistiğinden doğrulanmalı |
| 6 | **OSGBDER tarifesi "asgari tavsiye"dir, gerçekleşen fiyat değil.** Sektörde fiyat kırma tarihsel olarak raporlanmış. | 5.500 TL/ay değer çapası şişkin olabilir | Görüşmede alıcının **kendi ortalama sözleşme bedeli** sorulacak; hesap onun sayısıyla yapılacak (`02` §5.1.3) |
| 7 | **Yasal rejim hareket hâlinde.** AYM ViennaLife kararı 17.06.2026 tarihli; KVKK''nın tepkisi ve içtihat oturması belirsiz. | Uyum tasarımı eskiyebilir | İYS/KVKK kural seti kod içinde tek yerde tutulur (parametre), mevzuat değişince güncellenir. Müşteri sözleşmesine "mevzuat değişikliği" maddesi |
| 8 | **Veri sorumlusu / veri işleyen rol ayrımı sözleşmeyle netleşmezse satıcı da muhatap olabilir.** | KVKK sorumluluk riski | Sözleşmede rol ayrımı + müşterinin İYS ve aydınlatma sorumluluğu yazılı (§5 HARİÇ-3). **Hukukçu incelemesi alınmadı — alınmalı** |
| 9 | **Fiyat tabanı tek bir müşteriye tahsis edilmiş araç maliyetine dayanıyor.** İkinci müşteride sunucu/n8n paylaşılır, birim maliyet düşer. | Taban aşağı kayabilir | Motor kuralı: fiyat maliyet düştü diye **düşmez**; marj artar. Taban yeniden hesaplanır, satış fiyatı korunur (PG-5) |
| 10 | **Yedek kanal riski: telefon ve WhatsApp.** Sesli arama da İYS kapsamındadır. WhatsApp''ın İYS kapsamı tartışmalıdır. | Kanal genişletmesi yeni yasal analiz ister | Bu teklif **yalnızca e-posta** kanalıyla sınırlı. Telefon/WhatsApp kapsam yükselticisi olarak ayrı analiz gerektirir — **araştırılmadı** |
| 11 | **Referans yok.** | İlk müşteride kapanış zorlaşır | §7: daraltılmış ücretli pilot + sayıyla raporlama. **Ücretsiz çalışma yok, taban altı fiyat yok** |

---', 'procedure', 'offer', '10',
   0, 855, '5927addb04f228890b2a9b676f879b3c00f86473bb0ef5761cad6a8e0d047352'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'ornekler/TEKLIF-V1.md', 'EK: MOTOR AKIŞ DENETİMİ — hangi adım ner',
   'EK: MOTOR AKIŞ DENETİMİ — hangi adım nerede çalıştırıldı', '```
[0]   Semptom → kök neden TEKLİF                                    ☑ §0
[1]   ÇIKTI FİLTRESİ: 4 kutudan biri? → revenue increased           ☑ §0
[2.1] <ALICI> 3 güce sahip tek kişi?                                ☑ §1
[2.2] <ACI> 4 maliyet tipi + 90 gün testi sade dille?               ☑ §2 (money, 16.500 TL)
[2.3] <SONUÇ> ölçülebilir + zaman sınırlı + tek cümle?              ☑ §3
[2.4] <MEKANİZMA> araçsız + kategori + sense check apaçık?          ☑ §4 (+ çelişki notu)
[2.5] SINIRLAR dahil/hariç/girdi/takvim yazılı?                     ☑ §5 (para alınmadan önce)
[2.6] PROOF → kaynak ders yok, BOŞ BIRAKILDI                        ☑ §7 (yedekler uygulandı)
[2.7] FİYAT = operating cost × 3 + walkaway + 4 yükseltici yazılı?  ☑ §6
[2.8] TEKLİF 4 bileşen + 7 parça + omurga TAM 3 adım?               ☑ §8.2
[3]   15 SANİYE TESTİ: yapı/içerik/teslim/duygu/süre/davet          ☑ §8.1 — TÜMÜ ☑

→ TEKLİF KİLİTLİ. Sıradaki: Karar Görüşmesi (02) ve Outreach (03–04).
```

**Motorun üç zorunlu çıktısı** (`01` §0):
1. **Duraksamadan söylenebilen fiyat** → 75.000 TL kurulum + 20.000 TL/ay (taban 68.730 / 18.306 yazılı olduğu için duraksama yok)
2. **Tek sayfalık teklif** → §8.2
3. **Baskı altında söylenebilen 15 saniyelik versiyon** → §8

---', 'procedure', 'offer', '',
   0, 347, '7f9c2e50fb0e6f6237096bcb8ebffcc9972ff822a2e0d61686be74c8601b3efe'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'ornekler/TEKLIF-V1.md', 'KAYNAKLAR',
   'KAYNAKLAR', '**Mevzuat**
- [6563 sayılı Elektronik Ticaretin Düzenlenmesi Hakkında Kanun](https://www.mevzuat.gov.tr/MevzuatMetin/1.5.6563.pdf)
- [Ticari İletişim ve Ticari Elektronik İletiler Hakkında Yönetmelik — konsolide metin (Lexpera)](https://www.lexpera.com.tr/mevzuat/yonetmelikler/ticari-iletisim-ve-ticari-elektronik-iletiler-hakkinda-yonetmelik) · [mevzuat.gov.tr PDF](https://www.mevzuat.gov.tr/File/GeneratePdf?mevzuatNo=20914&mevzuatTur=KurumVeKurulusYonetmeligi&mevzuatTertip=5) · [Ticaret Bakanlığı yayını](https://kayseri.ticaret.gov.tr/yayinlar/tuketici/ticari-iletisim-ve-ticari-elektronik-iletiler-hakkinda-yonetmelik)
- [İş Sağlığı ve Güvenliği Hizmetleri Yönetmeliği](https://ankarasayginosgb.com.tr/is-sagligi-ve-guvenligi-hizmetleri-yonetmeligi/)
- [3568 sayılı Kanun m.44 — SMMM reklam yasağı (İSMMMO)](https://ismmmo.org.tr/Mevzuat/IV-BOLUM-Cesitli-Hukumler-Madde-39-Madde-52---3991)

**KVKK / İYS**
- [KVKK Kurul kararı 01/09/2022, 2022/861](https://www.kvkk.gov.tr/Icerik/7580/2022-861) *(başlık alıntılandı; tam metne erişilemedi)*
- [KVKK "Alenileştirme" Kamuoyu Duyurusu](https://www.kvkk.gov.tr/Icerik/6843/-ALENILESTIRME-HAKKINDA-KAMUOYU-DUYURUSU) · [özet: Narter & Partners](https://www.narterlaw.com/alenilestirme-hakkinda-kamuoyu-duyurusu/)
- [Gün + Partners — ticari elektronik ileti ve KVKK kararları](https://gun.av.tr/tr/goruslerimiz/guncel-yazilar/ticari-elektronik-ileti-gonderimi-hakkinda-kisisel-verileri-koruma-kurulu-kararlari)
- [AYM ViennaLife kararı, 17.06.2026 — Erdem & Erdem](https://www.erdem-erdem.av.tr/bilgi-bankasi/kvkk-kapsaminda-verilen-idari-para-cezasina-iliskin-anayasa-mahkemesi-karari-yayimlandi) · [Alomaliye](https://www.alomaliye.com/2026/06/16/kvkk-cezasinda-anayasa-mahkemesinden-onemli-iptal-karari/) · [Memurlar.net](https://www.memurlar.net/haber/1170248/anayasa-mahkemesi-kvkk-nin-idari-para-cezasini-iptal-etti.html)
- [2026 e-ticaret idari para cezaları — Erdem & Erdem](https://www.erdem-erdem.av.tr/bilgi-bankasi/elektronik-ticaret-kanunu-kapsaminda-idari-para-cezalari-2026-yili-icin-guncellendi) · [BTS Legal SSS](https://www.bts-legal.com/insights/publications/hizmet-saglayicilar-icin-ticari-elektronik-ileti-yonetim-sistemi-kayit-yukumlulugu-hakkinda-sikca-sorulan-sorular/)
- [İYS paket fiyatları — VatanSMS](https://www.vatansms.com/iys-fiyat-tarifesi) · [İYS SSS — Mysoft](https://iletiyonetimi.com/sss)

**Pazar**
- [OSGBDER 2026 asgari fiyat tarifesi](https://www.temelisg.com.tr/osgbder-2026-asgari-fiyat-tarifesi-yayimlandi) · [Anka Tek OSGB](https://ankatekosgb.com.tr/2025-yili-guncel-osgb-ucretleri/)
- [01.01.2025 İSG zorunluluğu — Boğaziçi YMM](https://www.bbdas.com.tr/2025-1-elliden-az-calisani-olan-ve-az-tehlikeli-sinifta-bulunan-isyerlerinde-isg-hizmeti-zorunlulugunun-kapsami-b-2639) · [CottGroup (2026 ceza tutarları)](https://www.cottgroup.com/tr/blog/calisma-hayati/item/50-den-az-calisani-bulunan-az-tehlikeli-is-yerlerinde-isg-uzmani-ve-is-yeri-hekimi-zorunlulugu-yururluge-girdi)
- [OSGB rekabeti — Dünya Gazetesi (2014)](https://www.dunya.com/ekonomi/bir-yilda-ikiye-katlanan-osgblerde-kizisan-rekabet-kaliteyi-tehdit-haberi-269655)
- [Diş kliniği tanıtım yönetmeliği 12.11.2025](https://dogukanyaylaci.com/dis-klinigi-reklam-yasagi-2026/) · [implant fiyat aralığı](https://www.pianodentalclinic.com/implant-fiyatlari/)
- [Türkiye ajans fiyatları 2026 — Avangard](https://avangardreklam.com/blog/reklam-ajansi-fiyatlari-2026/)
- [Yazılım geliştirme uzmanı maaşı 2026 — eleman.net](https://www.eleman.net/meslek/yazilim-gelistirme-uzmani/maas)

**Araç fiyatları**
- [n8n pricing](https://n8n.io/pricing/) · [Hetzner CX22](https://vpsfor.dev/posts/hetzner-cx22-pricing-2026/) · [Google Workspace 2026](https://www.emailtooltester.com/en/blog/google-workspace-pricing/) · [Instantly](https://instantly.ai/pricing) · [Google Places API 2026](https://openplacesapi.com/blog/google-places-api-pricing) · [Natro .com](https://www.natro.com/domain-sorgulama/com-domain-kayit)
- [TCMB kurları 30.07.2026](https://www.turkiye.gov.tr/doviz-kurlari)', 'text', 'offer', '',
   0, 1120, '416d884b32e062695dfd68ae2bf22021fe47afa8ad17b691003e54f007cc3ed7'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'ornekler/TEKLIF-V2-RECLA.md', '§0',
   '0. KARAR ÖZETİ', '| Adım | Karar | V1''e göre | Motor kuralı |
|---|---|---|---|
| **1.1 Çıktı filtresi** | Kutu = **Revenue increased** | Değişmedi | §1.1 |
| **2.1 Tek alıcı** | Tek il yetki belgeli, 5–25 çalışanlı, sahibi işletmede olan OSGB''nin kurucu ortağı / genel müdürü | Değişmedi | §2.1 |
| **2.2 Tek acı** | Yeni işyeri sözleşmesi kaynağı sistemsiz. Maliyet tipi **money**. 90 gün = **16.500 TL/işyeri** | Değişmedi | §2.2 |
| **2.3 Sonuç** | **7 günde** canlı; haftada **250 doğrulanmış hedefe** İYS kontrollü ilk temas; her yanıt satışçının önünde; **tam hacim ~7. günde (ısıtma yok)** | **Süre 14→7 gün, tam hacim ~28→~7 gün** | §2.3 |
| **2.4 Mekanizma** | "Hedef listeyi çıkarıyoruz, ilk teması sizin adınıza kuruyoruz, sadece dönenleri önünüze koyuyoruz" | **Değişmedi — değişmesi motor ihlali olurdu (§4.1)** | §2.4 |
| **2.5 Kapsam** | Dahil 7 / Hariç 8 / Girdi 7 / Takvim 5 aşama | Gönderim altyapısı DAHİL''den çıktı; onay kuyruğu girdi | §2.5 |
| **2.6 Kanıt** | Boş bırakma **korundu** + **canlı demo** eklendi (çalışırlık kanıtı). Sonuç kanıtı hâlâ **YOK** | Demo yeni | §2.6 |
| **2.7 Fiyat** | Operating cost **22.910 → 13.168 TL** (**-%42,5**). Taban **68.730 → 39.504 TL**. Satış **75.000 → 45.000 TL kurulum**, **20.000 → 14.000 TL/ay**. Pilot **55.000 → 33.000 TL** | **DÜŞTÜ. Gizlenmiyor. §6.2 ve §6.6''da tam hesap ve çelişki notu** | §2.7 PG-1/PG-2 |
| **2.8 Teklif** | 7 parça, omurga **tam 3 adım** | Sınır ve fiyat satırı güncellendi | §2.8 OF-2/OF-3 |
| **3 15 sn testi** | Geçti — metin **V1 ile birebir aynı** | Değişmedi | §3 |
| **Yasal kapı** | Tacir/esnaf istisnası + İYS ret kontrolü. **Recla''da İYS yok → elle** | **Yeni yük: elle İYS, aylık operasyon saatine yazıldı** | Motor dışı, §9 |

---', 'procedure', 'offer', '0',
   0, 477, '8410284da39e4f54495f7ed1ab5c8efdcdaa980816631269d45f790abc7ec16e'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'ornekler/TEKLIF-V2-RECLA.md', '§1',
   '1. TEK ALICI', '**V1 §1 ile birebir aynı. Yeniden çalıştırıldı, çıktı değişmedi.**

```
<ALICI> = OSGB kurucu ortağı / genel müdürü (işletme sahibi)
  evet diyebilir mi?   evet
  hayır diyebilir mi?  evet
  bütçe kontrolü?      evet
  "evet" derse onun için değişen şey:
  Ay sonunda kaç yeni işyeri sözleşmesi imzalayacağını artık tahmin edebiliyor.
```

**Neden değişmedi:** Motor §2.1''in üç güç testi alıcıyla ilgilidir, **teslimat teknolojisiyle değil.**
Recla''nın varlığı alıcıyı değiştirmez. Alıcı seçim gerekçeleri (hedef evrenini kanun tanımlıyor, alıcının
müşterisi tacir/esnaf, hizmet alanı il ile sınırlı, gelir tekrarlı, alıcının reklam yasağı yok) ve
finalist puanlaması için **TEKLIF-V1 §1, §1.A, §1.B geçerlidir** — kopyalanmadı, ikinci bir doğruluk
kaynağı yaratmamak için oraya bakılır.

**Hedef listesi hazır:** `/home/claude/leads/ISTANBUL-OSGB-LISTE.md` — 256 aktif kayıt,
**238''i fiilen gönderilebilir** (kurumsal e-postası olan). Kapsama ~%41.

---', 'procedure', 'offer', '1',
   0, 265, '03faa945910acf22aaf716291741bc98011ae58e4d446b3e1d41a594a3be6073'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'ornekler/TEKLIF-V2-RECLA.md', '§2',
   '2. TEK ACI', '**V1 §2 ile birebir aynı.**

```
<ACI> = Yeni işyeri sözleşmesinin nereden geleceği sistemsiz; kimin arayacağı,
        kime ulaşılacağı ve o hafta kaç temas kurulacağı tesadüfe bağlı.
maliyet tipi: MONEY (birincil) + TIME (ikincil)
90 gün sürerse maliyeti: İmzalanmayan her işyeri için 3 ay × 5.500 TL = 16.500 TL
        doğrudan ciro kaybı; o işyeri rakip OSGB ile sözleşme imzaladığı anda
        kayıp 12 aya (66.000 TL) çıkar ve her yenilemede tekrar eder.
alıcının kendi ifadesi: "we''re leaking money" — "İş kaçırıyoruz, listeyi bir
        türlü toparlayamıyoruz."
```

| Birim | Değer | Kaynak |
|---|---|---|
| Az tehlikeli, ≤10 çalışanlı işyerinin aylık bedeli | 2.600 + 2.900 = **5.500 TL/ay** | [OSGBDER 2026 asgari tarife](https://www.temelisg.com.tr/osgbder-2026-asgari-fiyat-tarifesi-yayimlandi) |
| 90 günlük değer | **16.500 TL** | 5.500 × 3 |
| 12 aylık değer | **66.000 TL** | 5.500 × 12 |

**Kaç işyeri kaçıyor? — araştırılmadı, uydurulmayacak.** Çarpan görüşmede alıcıdan gelir (`02` §5.1).

---', 'procedure', 'offer', '2',
   0, 283, 'cd4916d9d7d69a621fffcdd7a99f683cde5d310f6d237f449dafc023ec25a3a6'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'ornekler/TEKLIF-V2-RECLA.md', '§3',
   '3. SONUÇ', '```
<SONUÇ> = "OSGB sahibini, yeni sözleşme kaynağının tesadüfe kaldığı durumdan,
           7 gün içinde canlıya alınan ve ilindeki yeni yükümlü işyerlerine
           her hafta 250 doğrulanmış ilk temas kurup dönen her yanıtı
           satışçısının önüne koyan bir akışa geçiriyoruz."
ölçü birimi : hafta başına doğrulanmış ilk temas adedi (250) + yönlendirilen yanıt adedi
zaman sınırı: 7 gün (canlıya alma) — tam hacme ulaşma da ~7 gün (ISITMA YOK, §11)
düştüğü kutu: REVENUE INCREASED
korktuğu bedel: yeni satış elemanı almak / ajansa aylık bağlanmak
```

**A → B kalıbı (`01` §2.3):**
> "We get the OSGB owner from *new contracts depend on who happens to call* to *250 verified first contacts
> a week and every reply on the salesperson''s desk*, **live in 7 days** — without hiring anyone."

| Kabul kriteri | Durum |
|---|---|
| Ölçülebilir | ☑ 250 doğrulanmış temas/hafta + yönlendirilen yanıt adedi |
| Zaman sınırlı | ☑ **7 gün** |
| Dört kutudan birinde | ☑ revenue increased |
| Tek cümle | ☑ |
| Tek alıcı / tek acı | ☑ |', 'procedure', 'offer', '3',
   0, 288, '9856e558b0333ae6d1a76e1c1887e6f1904048e9459a2366833aa8f5492d986d'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'ornekler/TEKLIF-V2-RECLA.md', '§250',
   '⚠️ AÇIKÇA YAZILAN GERİLİM — 250/hafta tek bağlı Gmail''den çıkar mı?', 'Recla `[KANIT]` **"Bağlı Gmail''den gönderim"** diyor. Sitede **çoklu gönderim kutusu, ayrı gönderim alan
adı veya ısıtma geçmiyor** (`urunler/URUNLER-CALISMA-DOSYASI.md` §1.6). Bu şu demek:

- 250/hafta = **günde ~50 gönderim, tek kutudan.**
- Bu hacmin tek kutudan teslim edilebilirliği **doğrulanmadı ve taahhüt edilmiyor.**
- **Pilotun 1. haftasında ölçülür.** Tutmazsa **hacim taahhüdü aşağı revize edilir — fiyat değil**
  (motor §2.7 PG-5). Bu, V1 §10 Risk-1''in aynı disiplinidir.
- Alternatif mimari (çoklu kutu + ısıtma) ve onun **fiyat etkisi** §11 "R2 sapması"nda hesaplı duruyor.

**Neyin ölçüldüğü konusunda dürüstlük (V1 ile aynı):** Ölçülen birim **teslim edilen temas ve yönlendirilen
yanıt**, imzalanan sözleşme değil. Yanıt oranı ve yanıt→imza oranı **araştırılmadı ve taahhüt edilmiyor** —
motor `01` §4.3 bu alanlarda ders sayı vermediğini açıkça söylüyor.

---', 'procedure', 'offer', '250',
   1, 245, '28fa7328ef0157ace58a2635312d81e13f48df8554db3b6f89c84a5ea780ad28'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'ornekler/TEKLIF-V2-RECLA.md', '§4',
   '4. MEKANİZMA — tam 3 adım', '```
<MEKANİZMA> = "we build your target list, make the first contact for you and
               hand you only the ones who reply, so new contracts stop depending
               on who happens to call — without adding a salesperson"
kategori          : capture-qualify-route  (V1 §4''teki uyarlama notu geçerli)
araç adı geçiyor mu? HAYIR — "Recla" kelimesi bu cümlede YOK
sense check       : EVET — apaçık
```

**Türkçesi (alıcının önünde söylenecek hâli):**
> "İlinizde yeni yükümlü hâle gelmiş işyerlerinin listesini çıkarıyoruz, ilk teması sizin adınıza kuruyoruz
> ve sadece dönüş yapanları önünüze koyuyoruz."', 'procedure', 'offer', '4',
   0, 171, '6e94274bb0cbe3327f1f16428b8df95172c8266e75681fd46a0b15a3a179ea5e'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'ornekler/TEKLIF-V2-RECLA.md', '§4.1',
   '4.1 ⚠️ NEDEN MEKANİZMA DEĞİŞMEDİ — motorun en sert kuralı burada', 'Motor `01` §2.4, birebir:
> **"Mekanizma senin ''nasıl''ın. Teknoloji, araçlar, AI ajanları, otomasyonlar veya LLM''ler değil."**
> "A decision maker does not buy the tool chain. They buy a simple process that sounds inevitable."

**Recla bir araçtır. Dolayısıyla mekanizma cümlesine giremez.** "Recla ile yapıyoruz", "AI satış robotu
kuruyoruz", "Claude tabanlı bir sistem" — bu cümlelerin hiçbiri teklifin içinde **yoktur ve olmayacaktır.**
Ürün değişti, mekanizma değişmedi; çünkü mekanizma ürünün adı değil, sürecin kendisidir.

**Recla''nın doğru konumu:** *mekanizmanın motoru.* Üç fiili (bul / temas kur / yönlendir) fiilen icra eden
şey. Alıcının önünde **adı geçmez, ekranda görünür** — ve nerede görüneceği §13''te yazılı.

**Yanlış mekanizma kontrolü:** Dersin verdiği kötü örnek — *"we deploy an AI agent using an LLM with API
integrations to automate your workflows"* — Recla tam olarak buna benzeyen bir şeydir ve **tam da bu yüzden
adı teklifte geçmez.** Ürünün var olması, ürün dilini serbest bırakmaz; tersine, kullanma isteğini
yarattığı için kuralı daha da önemli hâle getirir.

**Üç özellik denetimi:** tekrarlanabilir ☑ · anlaşılabilir ☑ · sonuca bağlı ☑

---', 'text', 'offer', '4.1',
   0, 327, '0a43ed08f29d16b24b0cf18f6f8f587996817e58fd658a58ab7935603add27a9'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'ornekler/TEKLIF-V2-RECLA.md', '§5',
   '5. KAPSAM SINIRLARI', '> Motor kuralı (`01` §2.5): sınırlar **para alınmadan önce** konur. *"if it''s not written, it will be assumed."*', 'text', 'offer', '5',
   0, 32, '2efab9a05df74a3aa873580a43a26e322a6adfbcdeecd787031172026c08845d'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'ornekler/TEKLIF-V2-RECLA.md', 'DAHİL (somut kalemler)',
   'DAHİL (somut kalemler)', '1. **Tek il için hedef liste motoru** — ilçe × faaliyet sorgu kalıpları kurulmuş, tekilleştirilmiş,
   haftalık yenilenen kayıt akışı; hedef **250 doğrulanmış kayıt/hafta**
2. **Bir adet çok adımlı ilk temas dizisi** — 1 açılış + 2 takip, Türkçe; Yönetmelik m.8 zorunlu içeriği
   (MERSİS + unvan + iletişim + konu satırında nitelik ibaresi) ve m.9 ret bağlantısı **metne gömülü**
3. **İYS ret kontrolü — ELLE** — gönderim öncesi adreslerin İYS''ye kaydı ve ret kontrolü
   *(V1''de akışa entegre edilecekti; V2''de **elle yapılır**, çünkü üründe İYS entegrasyonu yok. Bu iş
   aylık operasyon saatinin içinde fiyatlıdır — §6.1)*
4. **Gönderim** — **müşterinin kendi bağlı Gmail hesabından**, onay kuyruğu üzerinden
   *(V1''deki 2 ek alan adı + 4 kutu + SPF/DKIM/DMARC + ısıtma **kapsamdan çıktı**)*
5. **Onay kuyruğu işletimi** — gönderilecek her mesajın haftalık gözden geçirilmesi ve onaylanması
   *(V1''de yoktu — otomatik gönderim vardı. **Bu yeni bir dahil kalemidir ve maliyeti fiyatlıdır**)*
6. **Yanıt yönlendirme + haftalık gösterge** — dönen yanıtların satış sorumlusuna yönlendirilmesi;
   haftalık gönderim / yanıt / yönlendirilen adet raporu
7. **Bir devir oturumu** (onay kuyruğu eğitimi dâhil) + **yayına aldıktan sonra 7 gün ince ayar**
   *(motor §2.5 örnek kalemi)*', 'procedure', 'offer', '',
   0, 356, '235a1c6f215aa36c76fcafde261d92aec7e043c066b4aa1ae9ec3c3e64f303c4'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'ornekler/TEKLIF-V2-RECLA.md', 'HARİÇ (açık "yok" ifadeleri)',
   'HARİÇ (açık "yok" ifadeleri)', '1. **Satış görüşmesini biz yapmıyoruz** — randevuya gitmek, teklif vermek, sözleşme imzalamak müşteriye ait
2. **Yanıt oranı / randevu adedi / sözleşme adedi garantisi yok**
3. **İYS marka kaydı, İYS paket bedeli ve KVKK metinlerinin hukuki onayı müşteriye ait** — veri sorumlusu
   sıfatı müşteridedir
4. **Tüketiciye (gerçek kişi) soğuk gönderim yok** — yasal sınır (§9)
5. **Web sitesi yenileme yok, reklam yönetimi yok, içerik üretimi yok, CRM göçü yok, özel yazılım
   geliştirme yok**
6. **7/24 destek yok, sınırsız revizyon yok** — dizi metni için 2 revizyon turu dahil
7. **İkinci il / ikinci hizmet dikeyi kapsam dışı** — ayrı kapsam, ayrı fiyat (§6.4)
8. **YENİ — Instagram DM ve WhatsApp kanalları kapsam dışı.** Kullanılan ürünün bu kanalları
   *(Pro: Instagram DM · Business: WhatsApp Business)* olmasına rağmen bu teklif **yalnızca e-posta**
   kanalını kapsar. Sebep: bu kanalların Türkiye''de İYS/6563 kapsamındaki durumu **araştırılmadı**
   (V1 §10 Risk-10). Analiz yapılmadan satılmaz.

> **Yasak kelime denetimi:** "tam otomasyon", "uçtan uca yapay zekâ sistemi" **kullanılmadı.**
> Ürün adı da kullanılmadı.', 'gate', 'offer', '',
   0, 314, '04aa3ba1666c484372fbf0d708f058705e99702ac7d405d00d8e1e83b6b7fd46'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'ornekler/TEKLIF-V2-RECLA.md', 'GİRDİLER (müşterinin sorumluluğu)',
   'GİRDİLER (müşterinin sorumluluğu)', '1. İYS marka kaydı + İYS erişimi (veya kaydı yapma yetkisi)
2. **MERSİS numarası ve ticaret unvanı** — her ticari elektronik iletide zorunlu (m.8/2)
3. **YENİ — Gönderim yapılacak kurumsal e-posta hesabı ve bağlama izni.** Sistem **bağlı Gmail** üzerinden
   çalışır. Müşterinin postası Google Workspace değilse **bir Workspace kutusu açılır** (maliyeti §6.1''de
   fiyatlıdır)
4. **YENİ — Onay kuyruğunu haftalık gözden geçirecek bir kişi** (satış sorumlusu ya da sahibin kendisi).
   Onay tamamen bize bırakılacaksa kapsam yükselticisi devreye girer (§6.4)
5. Yanıtları karşılayacak **tek kişi** ve gelen kutusu
6. Hedef tanımı: il, tehlike sınıfı, çalışan sayısı aralığı, **dışlanacak mevcut müşteri listesi**
7. Karar verici müsait değilken konuşulabilecek bir ekip kontağı

> **"Timeline starts when inputs are received."** — Girdiler eksikse takvim başlamaz.', 'procedure', 'offer', '',
   0, 240, 'f293c01d2ea249acfb901ed7c9a32807fbee07e1811470f356479ffe051aa552'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'ornekler/TEKLIF-V2-RECLA.md', '§7',
   'TAKVİM — 7 gün', '| Aşama | İş | Saat |
|---|---|---|
| **Gün 0–1** | Erişim ve kurulum — hesap, Gmail bağlama, onboarding + katalog (hizmet tanıtımı), İYS bağlantısı, dışlama listesi | 3 |
| **Gün 2–4** | Ayar ve iç test — ilçe × faaliyet sorgu kalıpları, dizi metinleri (m.8 içeriği gömülü), ret akışı, iç test gönderimi | 7 |
| **Gün 5–6** | Müşteri incelemesi ve ince ayar — metin onayı, hedef filtresi | 5 |
| **Gün 7** | **Yayına alma ve devir** — canlı gönderim başlar, onay kuyruğu eğitimi | 5 |
| **Gün 8–14** | Lansman sonrası 7 gün ince ayar | 3 |
| İlk ay | Operasyon: haftalık onay kuyruğu + elle İYS ret kontrolü + gözetim | 8 |

> **V1''deki "14 gün canlı ama ~28 günde tam hacim" gerilimi V2''de YOK** — çünkü yeni alan adı ve yeni kutu
> açılmıyor, mevcut ve itibarlı bir alan adından düşük hacimle başlanıyor. **Isıtma penceresi ortadan
> kalktı.** Bunun bedeli §10 Risk-2''de yazılı: soğuk gönderim müşterinin **ana** alan adı itibarına biner.

---', 'procedure', 'offer', '7',
   0, 263, '3ee948bce4dfa2757e8c194cc3663a5a5121ff6e6a01951cc0fd6eee3bb237ec'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'ornekler/TEKLIF-V2-RECLA.md', '§6.1',
   '6.1 PG-1 · OPERATING COST — yeniden hesaplandı', '> Motor kuralı: kapsam = zamanın, araçların, teslimat eforun, dikkatin. **Kazanmak istediğin miktar değil.**

**Saat maliyeti tabanı V1 ile aynı:** yazılım geliştirme uzmanı ortalama aylık **69.300 TL**
([eleman.net, 2026](https://www.eleman.net/meslek/yazilim-gelistirme-uzmani/maas)) ÷ 180 saat = **385 TL/saat**.', 'text', 'offer', '6.1',
   0, 88, '049bbdc38253849f768f9279c81651a587843d6b2123a93f4f3a595c1a9bfc56'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'ornekler/TEKLIF-V2-RECLA.md', '§1',
   '(a) Zaman — V1 ile yan yana', '| Aşama | V1 saat | **V2 saat** | Fark | Neden |
|---|---|---|---|---|
| Erişim ve kurulum | 6 | **3** | −3 | Alan adı, 4 kutu, DNS (SPF/DKIM/DMARC), ısıtma başlatma **yok** |
| İnşa ve iç test | 16 | **7** | −9 | Akış motoru, Places entegrasyonu, panel **kurulmuyor**; kalan iş sorgu kalıpları + dizi metni + test |
| Müşteri incelemesi | 6 | **5** | −1 | Onay kuyruğu müşteriye görünürlük verdiği için tur sayısı azalıyor `[HİPOTEZ]` |
| Yayına alma ve devir | 6 | **5** | −1 | Türkçe arayüz devri kolaylaştırıyor; **ama onay kuyruğu eğitimi yeni bir iş** |
| Lansman sonrası ince ayar | 4 | **3** | −1 | Daha az kırılacak parça |
| **İlk ay operasyon** | 6 | **8** | **+2** | **Onay kuyruğu insan emeği + elle İYS ret kontrolü** |
| **Toplam** | **44** | **31** | **−13 (−%30)** | |

31 × 385 = **11.935 TL**

*(Saat dağılımı motorun §2.5 aşama yapısına yapılan operatör tahminidir — pazar verisi değildir.
Onay saatinin doğruluğu `urunler/…` §6 soru 11''e — "toplu onay var mı, bir mesaj kaç saniye" — bağlıdır.)*', 'procedure', 'offer', '1',
   0, 283, '00a1424fc83a1578813f094e7069ec32ac81080b8950aff9efbf6bd3aa43a6bc');

insert into skill_chunks (version_id, doc, section, heading, body, kind, engine, step, evidence_count, token_estimate, sha256)
values ((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'ornekler/TEKLIF-V2-RECLA.md', '(b) Araçlar — araç araç',
   '(b) Araçlar — araç araç', '| Araç | Rol | V1 TL/ay | **V2 TL/ay** | Not |
|---|---|---|---|---|
| n8n Community (self-hosted) | akış motoru | 0 | **—** | Gerekmiyor |
| **Hetzner CX22** | n8n''in sunucusu | 236 | **0** | Ürün barındırılmış geliyor |
| **Google Workspace Business Starter** | gönderim kutusu | 1.328 (**4 kutu**) | **332 (1 kutu)** | $7 × 47,4126. *Müşterinin postası zaten Gmail ise **0** — muhafazakâr olsun diye baz senaryoya konuldu* |
| **Instantly Growth** | ısıtma + dizi + kutu rotasyonu | 2.228 | **0** | Mevcut itibarlı alan adı + düşük hacim + insan onayı ⇒ ısıtma katmanı kapsamdan çıktı **(R1 varsayımı, §11)** |
| **Google Places API** | hedef işletme keşfi | 0 (ücretsiz kota) | **0** | Üründe "Lead arama (Google Places)" dahil |
| LLM / metin üretimi | kişiselleştirme | **stack dışı** | **0** | Üründe: `[KANIT]` "Anthropic API bizim" |
| **Recla Pro aboneliği** | çalıştıran motor | — | **901** | $19 × 47,4126 |
| **Toplam aylık araç** | | **3.792** | **1.233** | **−2.559 TL (−%67)** |

| Tek seferlik | V1 | **V2** |
|---|---|---|
| 2 × .com alan adı | **2.178 TL** | **0** — müşterinin mevcut alan adı kullanılıyor |', 'procedure', 'offer', '',
   1, 314, '1719b7de82dd36efde6acf176defea0af2c411094c841c30b403bfb142db8371'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'ornekler/TEKLIF-V2-RECLA.md', '(c) OPERATING COST — kurulum + ilk ay',
   '(c) OPERATING COST — kurulum + ilk ay', '```
                     V1              V2
Zaman            16.940 TL       11.935 TL
Araçlar (1 ay)    3.792 TL        1.233 TL
Alan adları       2.178 TL            0 TL
──────────────────────────────────────────
<OPERATING COST> 22.910 TL   →  13.168 TL      −9.742 TL   (−%42,5)
```', 'procedure', 'offer', '',
   0, 80, 'a845e482907020cd1052771155d8ac48656d9457101513bd7184251e70af08e3'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'ornekler/TEKLIF-V2-RECLA.md', '(d) Aylık işletim operating cost (kurulu',
   '(d) Aylık işletim operating cost (kurulumdan sonra)', '```
                     V1              V2
Araçlar           3.792 TL        1.233 TL
Zaman             2.310 TL        3.080 TL     (6 sa → 8 sa: onay kuyruğu + elle İYS)
──────────────────────────────────────────
                  6.102 TL   →    4.313 TL      −1.789 TL   (−%29,3)
```

> **Dikkat çeken tersine hareket:** Recla, **kurulum** zamanını düşürüyor (16→7 saat inşa) ama
> **işletim** zamanını **artırıyor** (6→8 saat/ay), çünkü "onaylanırsa gönderir" mimarisi her ay
> insan emeği ister. Toplam yine de düşüyor, ama bu kalem gizlenmemeli: **onay kuyruğu bedava değildir,
> yalnızca yeri değişmiştir.**', 'procedure', 'offer', '',
   0, 172, 'dad37837471b38f9214790e7da7859c10a658199403d135ee2fbf697e4337893'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'ornekler/TEKLIF-V2-RECLA.md', '§6.2',
   '6.2 PG-2 · FİYAT TABANI = operating cost × 3 — YENİDEN HESAP', '> Motorun verdiği **tek** fiyat çarpanı: 3. *"the moment that you violate your own pricing floor you lose
> authority even if the deal closes"*

| Kalem | Operating cost | **× 3 = TABAN** | **SATIŞ FİYATI** | Taban üstü pay |
|---|---|---|---|---|
| **Tam kurulum** (7 gün + ilk ay) | **13.168 TL** | **39.504 TL** | **45.000 TL** | +%13,9 |
| **Aylık işletim** | **4.313 TL** | **12.939 TL** | **14.000 TL / ay** | +%8,2 |
| **Daraltılmış pilot** (4 hafta, tek il, 23 saat: 3+5+3+4+8) | **10.088 TL** | **30.264 TL** | **33.000 TL** | +%9,0 |

**Üçünün üçü de kendi tabanının üstünde.** ☑', 'procedure', 'offer', '6.2',
   0, 164, 'dcb928c129e3564cc856b63b888065e665b38988a0e94dc7f5dac13932775408'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'ornekler/TEKLIF-V2-RECLA.md', '§6.3',
   '6.3 V1 → V2 FİYAT DEĞİŞİMİ — düşüş gizlenmiyor', '| | V1 | **V2** | Değişim |
|---|---|---|---|
| Operating cost (kurulum + 1 ay) | 22.910 TL | **13.168 TL** | **−%42,5** |
| Taban (kurulum) | 68.730 TL | **39.504 TL** | **−%42,5** |
| **Satış — kurulum** | **75.000 TL** | **45.000 TL** | **−%40** |
| Aylık operating cost | 6.102 TL | **4.313 TL** | −%29,3 |
| Taban (aylık) | 18.306 TL | **12.939 TL** | −%29,3 |
| **Satış — aylık** | **20.000 TL** | **14.000 TL** | **−%30** |
| **Pilot** | **55.000 TL** | **33.000 TL** | **−%40** |
| 12 aylık toplam (standart) | 315.000 TL | **213.000 TL** | −102.000 TL (−%32,4) |
| 12 aylık kaba marj oranı | %71,4 | **%71,5** | **≈ aynı** |

> **Marj oranı neredeyse hiç değişmiyor** — çünkü hem V1 hem V2 tabanın ~3,5 katına satılıyor.
> Değişen şey mutlak tutar ve **alıcının ödediği giriş bedeli.**

**Değer çapası (`02` §6.1):** Bir imzalanan az tehlikeli ≤10 çalışanlı işyeri = **66.000 TL/yıl.**
- V1: kurulum ≈ tek bir sözleşmenin **tam yıllık değeri** (75.000 / 66.000 = 1,14)
- **V2: kurulum ≈ tek bir sözleşmenin yıllık değerinin %68''i** (45.000 / 66.000 = 0,68)
- Aylık eşik: V1 **3,64 işyeri/ay** → **V2 2,55 işyeri/ay** (14.000 / 5.500)

**Piyasa çapraz kontrolü:** Türkiye''de dijital ajans aylık yönetim ücretleri **27.500–51.000+ TL/ay**
([Avangard 2026](https://avangardreklam.com/blog/reklam-ajansi-fiyatlari-2026/)). V2''nin aylık kalemi
bu bandın **belirgin biçimde altında** kalıyor. Bu bir zayıflık sinyali de olabilir — §10 Risk-8.', 'procedure', 'offer', '6.3',
   0, 402, '669fa0977fd1c054922ebf2a3377be5fb53e0ffebf8f9fae9ce08c5ddf19f2b6'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'ornekler/TEKLIF-V2-RECLA.md', '§6.4',
   '6.4 PG-3 · WALKAWAY RULE (görüşmeden önce yazıldı)', '```
<WALKAWAY RULE> = "Alıcı fiyatı karşılayamıyorsa sakince çekilirim.
                   Tartışmam, gerekçelendirmem, savunmam."
```
İki dal: (a) çerçeveye teslim olur → devam; (b) reddeder → doğru eşleşme değil.
**Her iki dalda da fiyat değişmez.** *"buyers relax when they feel certainty and they push when they feel need"*

**V2''ye özgü walkaway tetikleyicisi:** Alıcı *"aracı 19 dolara ben de alırım"* deyip fiyatı oraya çekmeye
çalışırsa — bu bir fiyat itirazı değil, **çerçeve testidir.** Cevabı §8.4''te yazılı; cevaptan sonra
fiyat **oynatılmaz**, gerekirse sakince çekilinir.', 'procedure', 'offer', '6.4',
   0, 163, '95e93f13a54acef59a1e521cac7e90fb448db94d1e6d23bb4b4abd710f0d75be'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'ornekler/TEKLIF-V2-RECLA.md', '§6.5',
   '6.5 PG-4 · YÜKSELTİCİLER (pazarlık değil, seçim)', '| # | Yükseltici | V2''deki karşılığı | İlk müşteride seçili mi |
|---|---|---|---|
| 1 | **Hız** | **Baz zaten hızlandı: 7 gün canlı, ısıtma yok.** Daha hızlısı (48 saat) için ek premium tanımlanabilir | Hayır — **hız baza gömüldü** (bkz. §6.6 çelişki) |
| 2 | **Risk üstlenme** | "Ayda N yanıtın altında kalırsa o ayın ücreti alınmaz" | **HAYIR — bilinçli.** Baz veri yok |
| 3 | **Kapsam** | +2. il · +onayı tamamen biz yapalım · +ikinci dizi · +CRM''e yazma | Hayır — **türetilmiş örnek aşağıda** |
| 4 | **Kesinlik** | Haftalık rapor + aylık gözden geçirme + teslim edilebilirlik izleme | **Evet** (standart pakette) |

**Yükseltici fiyatı nasıl türetilir — örnek (+2. il):**
```
Ek kurulum zamanı  6 sa × 385 =  2.310 TL  → × 3 = 6.930 TL  → satış +8.000 TL
Ek aylık zaman     4 sa × 385 =  1.540 TL  → × 3 = 4.620 TL  → satış +5.000 TL/ay
(Recla aboneliği aynı hesapta kaldığı için ek araç maliyeti yok)
```
**Kural:** Her yükseltici kendi operating cost''undan × 3 ile türetilir. Elde hazır bir "yükseltilmiş paket
fiyatı" **yok** — istendiğinde hesaplanır.', 'procedure', 'offer', '6.5',
   0, 295, 'cacde33282c5c1fd322442368f1611458475f92b776d3c40cfe4cd90d1300f7a'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'ornekler/TEKLIF-V2-RECLA.md', '§6.6',
   '6.6 PG-5 · AŞAĞI HAREKET YASAĞI — ve ⚠️ MOTORLA AÇIK ÇELİŞKİ', '```
Sonuç ağırlığı arttı mı?
  ├─ EVET → fiyat artar
  ├─ HAYIR → fiyat sabit kalır
  └─ Alıcı karşılayamıyor → sakince çekil
```

**Burada bir çelişki var ve saklanmayacak. Üç katmanlı:**

**(1) Motorun harfi V2 fiyatını DÜŞÜRMEZ.**
PG-2, taban için *"minimum kabul edilebilir fiyat"* diyor — **üst sınır koymuyor.** PG-5 fiyatın yalnızca
**sonuç ağırlığıyla** hareket ettiğini söylüyor: *"If the outcomes stay the same, the price stays the same."*
Maliyetin düşmesi bu ağacın hiçbir dalında geçmiyor.

**(2) Üstelik V2''de sonuç ağırlığı iki noktada ARTTI — yani motor fiyatı YUKARI itiyor.**

| Kuvvet | Yön | Motor kuralı |
|---|---|---|
| Canlıya alma 14 → **7 gün**; tam hacim ~28 → **~7 gün** | **YUKARI** | PG-4/1 Hız: *"speed compresses time and time compression increases the value"* |
| Kurulum belirsizliği ortadan kalktı — çalışan ürün gösteriliyor | **YUKARI** | PG-4/4 Kesinlik: *"Buyers pay more to remove uncertainty."* |
| Gönderim altyapısı **kurulmuyor**; kapsam küçüldü | AŞAĞI | PG-4/3 tersi: *"more scope equals more cognitive load which equals a higher price"* |
| Onay kuyruğunun bir kısmı müşteriye geçti (GİRDİ-4) | AŞAĞI | Aynı |
| Hacim taahhüdü tek kutuya bağlandı, doğrulanmadı (§3) | AŞAĞI | — |
| Taban %42,5 düştü | (nötr) | PG-2 taban minimumdur, hedef değil |

**(3) Motorda EKSİK olan dal:** Karar ağacında **"sonuç hafifledi"** diye bir dal **yok.** Motor sadece
*ağırlaştı / aynı kaldı / alıcı karşılayamıyor* diyor. V2''deki durum (bazı boyutlarda ağırlaştı, bazılarında
hafifledi, taban çok düştü) **motorun karar ağacının dışındadır.**

> ### KARAR — operatör kararı olarak, yazılı
>
> **Varsayılan: V2 fiyatı yeni tabana göre kuruldu ve düştü** (45.000 + 14.000/ay; pilot 33.000).
> Bu, motorun **zorunlu kıldığı** sonuç değil, motorun **yasaklamadığı** bir seçimdir:
> - PG-2 ihlali **yok** — üç fiyat da kendi yeni tabanının üstünde.
> - PG-5 ihlali **yok** — PG-5''in yasakladığı şey **baskı kaynaklı** düşüştür ("because of the pressure").
>   Burada baskı yok; **kapsam ve maliyet değişti.** Bu, V1 §6.5''teki pilot mantığının aynısıdır:
>   *"Kapsam küçüldüğü için fiyat küçüldü — baskı geldiği için değil."*
> - Yasak gerekçelerin hiçbiri kullanılmadı: kibar olmak için değil, **deneyim kazanmak için değil**,
>   daha hızlı kapatmak için değil.
>
> **Alternatif — eşit derecede motor-uyumlu: SEÇENEK A.** V1 fiyatı korunur (75.000 + 20.000/ay),
> yeni maliyetle marj **%71 → %81''e** çıkar. Bunun motor gerekçesi de sağlamdır: sonuç ağırlığı
> hız ve kesinlik boyutunda arttı.
>
> | | Seçenek A — V1 fiyatı korunur | **Seçenek B — varsayılan** |
> |---|---|---|
> | Kurulum | 75.000 TL | **45.000 TL** |
> | Aylık | 20.000 TL | **14.000 TL** |
> | Taban üstü pay (kurulum) | ×5,7 | ×3,4 |
> | 12 aylık gelir | 315.000 TL | **213.000 TL** |
> | 12 aylık kaba marj | 254.389 TL (%80,8) | **152.389 TL (%71,5)** |
> | Ana risk | *"Kurulacak bir şey yokken 75.000 TL"* — savunma pozisyonuna düşme riski (PG-3: duraksama transfer olur) | Masada para bırakma riski |
>
> **B seçildi** çünkü kanıt henüz yok (§7), hacim ölçülmedi (§3) ve ürünün fiyatı halka açık (§8.4).
> **Fiyat yukarı hareket serbesttir (PG-4):** pilot hacmi ölçüldükten ve ilk sonuç kanıtı çıktıktan sonra
> ikinci müşteride A seviyesine çıkılabilir. Aşağı hareket ise buradan itibaren **kapalıdır.**

---', 'gate', 'offer', '6.6',
   0, 921, '51ebf7ae1a97629077ac35f4fdebe2359d2ed9c68d075e0b2d616427b80eecb9'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'ornekler/TEKLIF-V2-RECLA.md', '§7.1',
   '7.1 Motor ne diyor — V1 ile aynı, değişmedi', 'Motor `01` §2.6 ve §4.1 açık: **"Proof Stack / Proof Proxy" dersi bu iki dosyada YOK.**
- `[KANIT]` Proof, teklifin beş "clear"ından biri.
- `[KANIT]` **Proof 15 saniyelik versiyona GİRMEZ.**
- Motorun talimatı: *"Ders bu konuda hiçbir sayı vermiyor… Uydurma. Proof bölümünü boş bırak."*

**Recla bu boşluğu KAPATMIYOR.** Uydurulmuş bir proof-proxy prosedürü buraya da yazılmayacak.', 'procedure', 'offer', '7.1',
   2, 107, 'f78888f7fe89b880fa43c3556654ccd83fe014bbd567c06d5153407ae97b72da'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'ornekler/TEKLIF-V2-RECLA.md', '§7.2',
   '7.2 Recla''nın gerçekten eklediği şey — ve eklemediği', '| V1''in açığı | Recla ne ekliyor | Kalan açık |
|---|---|---|
| "Bu sistem gerçekten var mı?" | **Canlı demo** (§13) — çalışırlık kanıtı | Kapandı |
| "Kurabilir misin?" | Zaten kurulmuş — kurulum riski yok | Kapandı |
| "Mesajlar kontrolümden çıkar mı?" | Onay kuyruğu ekranda gösteriliyor | Kapandı |
| **"Kaç yanıt geliyor?"** | **Hiçbir şey.** Sitede referans/vaka yok; dışarıda bağımsız kayıt bulunamadı | **AÇIK** |

> **Korunacak sınır cümlesi:** Canlı demo **çalışırlık** kanıtıdır, **sonuç** kanıtı değildir.
> "Şu kadar yanıt alıyor" cümlesi ölçülmüş bir sayı olmadan kurulmaz (motor `01` §4.3).', 'procedure', 'offer', '7.2',
   0, 169, 'd0beca5685cb73f37e9dd97292639fd94f4a23bbb1de2aaec28c6c0199e2ae1b'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'ornekler/TEKLIF-V2-RECLA.md', '§7.3',
   '7.3 Motorun yedekleri — hepsi uygulandı (V1 ile aynı)', '| Yedek güven mekanizması | V2''de nerede |
|---|---|
| **Mekanizmanın sadeliği** (§2.4) | §4 — üç fiil, araç adı yok |
| **Yazılı sınırlar** (§2.5) | §5 — 7 dahil / **8 hariç** / 7 girdi / 5 aşama |
| **Kontrast cümlesi** (§2.8) | "Çoğu firma bunu satın alınmış listeyle, ajans reklamıyla ya da bir satış elemanı daha alarak çözmeye çalışıyor. Biz farklı yapıyoruz." |
| **Additive çerçeveleme** (§2.8) | "Bu, mevcut satış akışınızın üstüne oturur. OSGB''nizi ya da İSG-KATİP süreçlerinizi yeniden kurmaz." |', 'procedure', 'offer', '7.3',
   0, 141, '47b80ea0337ae73ed2a3704f7abcce4eb39aebe6db2a766ef47b4fe490cb9c06'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'ornekler/TEKLIF-V2-RECLA.md', '§7.4',
   '7.4 Referans yokluğunun operasyonel çözümü', 'Kaynak: motor `02` §8.2 LCDC "De-risk" `[KANIT]`:
> *"That''s why the next step is small. We can run a diagnostic or pilot to create certainty before we roll
> anything out."* · Onay sorusu: *"If the pilot proves X, is the budget still a blocker?"*

```
Daraltılmış pilot — 4 hafta, tek il, tek tehlike sınıfı
  Fiyat  : 33.000 TL   (kendi operating cost''unun × 3''ü — indirim DEĞİL)
  Teslim : ~1.000 doğrulanmış hedef + tam dizi + onay kuyruğu işletimi + yanıt yönlendirme
  Ölçülen: teslim edilen temas adedi, yanıt adedi, yanıt→randevu adedi
  Sonuç  : Bu sayılar, ikinci müşteriye satılacak KANITIN kendisidir.
```

**Ücretsiz çalışma yapılmıyor** (motor §2.7: *"not to gain experience"* yasak gerekçedir).

**Ek kanıt hattı — müşteriden bağımsız:** Elde 238 gönderilebilir İstanbul OSGB kaydı var
(`/home/claude/leads/ISTANBUL-OSGB-LISTE.md`). Sistem **kendi üzerimizde** çalıştırılıp sayılar
raporlanabilir. Bu, tek bir müşteri beklemeden sonuç kanıtı üretmenin tek meşru yoludur.
**Ön koşul: önce İYS kaydı ve ret kontrolü** (§9).

**Dürüstlük hamlesi (`02` §7.3):**
> "Bu hizmette ilk müşterimsiniz. Sistemi şu anda ekranda çalışırken göreceksiniz — ama size kaç yanıt
> geleceğini söylemeyeceğim, çünkü ölçmedim. Kapsamı 4 haftaya ve tek ile daralttım ve size sayıyla rapor
> veriyorum. Sizin ölçtüğünüz şey, benim bir sonraki müşteriye göstereceğim şey."

---', 'gate', 'offer', '7.4',
   1, 380, '3838b28040febb9b02c0101985103c0d9b99e2c62cfd1ea87e8b161947ce60b2'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'ornekler/TEKLIF-V2-RECLA.md', '§1',
   'V1 ile BİREBİR AYNI — ve neden aynı olması gerektiği', '> **"OSGB sahiplerinin yeni sözleşmeyi tesadüfe bırakmasını bitiriyoruz. İlinde yeni yükümlü olmuş
> işyerlerini buluyoruz ve ilk teması onlar adına kuruyoruz. Çalışıyor çünkü bu işyerleri hizmeti
> kanunen almak zorunda. Sonraki adım, sizin kurulumunuza oturuyor mu diye kısa bir görüşme."**

**Neden değişmedi:** 15 saniyelik versiyonun içeriği motor `01` §3.2''de kapalı bir listedir —
**sonuç, mekanizma, fark, sonraki adım.** Araç adı, adımlar, kanıt yığma ve fiyat **yasaktır.**
Recla bunların hiçbirine dokunmaz. Teslim süresinin 14→7 güne inmesi bile bu metne girmez
(metinde süre yok). **Bu metni Recla yüzünden değiştirmek doğrudan motor ihlali olurdu.**', 'gate', 'offer', '1',
   0, 185, 'ffeb4522404f52134ea49bdb7ee7b8eb3080c6c13558e29b81f5822e141a7ded'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'ornekler/TEKLIF-V2-RECLA.md', '§8.1',
   '8.1 TAM DENETİM ÇİZELGESİ — yeniden çalıştırıldı', '```
A. YAPI
   ☑ "We help <ALICI> get <SONUÇ>."      → "OSGB sahiplerinin ... bitiriyoruz"
   ☑ "We do this through <MEKANİZMA>."   → "İşyerlerini buluyoruz ve ilk teması kuruyoruz"
   ☑ "It works because <FARK>."          → "çünkü kanunen almak zorunda"
   ☑ "The next step is <SONRAKİ ADIM>."  → "kısa bir görüşme"
   ☑ Sıra doğru
B. İÇERİK
   ☑ Adım anlatımı YOK    ☑ Araç adı YOK — "Recla" / "Claude" / "AI" hiçbiri geçmiyor
   ☑ Kanıt yığma YOK      ☑ Fiyat YOK
C. TESLİM
   ☑ Ayakta  ☑ Notsuz  ☑ Konuşma ortasında  ☑ Doldurma kelime yok
D. DUYGU
   ☑ Nötr ve kayıtsız. Kontrol: fiyat tabanı yazılı (39.504 / 12.939) → duraksama yok
E. SÜRE
   ☑ 37 kelime ≈ 13–14 saniye (≤15 sn)
F. DAVET
   ☑ "sizin kurulumunuza oturuyor mu diye kısa bir görüşme" — baskısız devam daveti

TÜMÜ ☑ → TEKLİF KİLİTLİ.
```', 'procedure', 'offer', '8.1',
   0, 225, '1dd8e971a8f5f1f4561055e36385317bbe5a6c2e457ed329ccb5fd97a9ad8d90'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'ornekler/TEKLIF-V2-RECLA.md', '§8.2',
   '8.2 Tam teklif — 7 parçalı iskelet (01 §2.8 OF-3, sıra değiştirilmedi)', '```
1 SONUÇ     : OSGB sahibini, yeni sözleşmenin tesadüfe kaldığı durumdan, ilindeki
              yeni yükümlü işyerlerine her hafta doğrulanmış ilk temasın kurulduğu
              ve dönen her yanıtın satışçısının önüne düştüğü bir akışa geçiriyoruz
              — yeni personel almadan.

2 MEKANİZMA : Bunu, hedef listeyi çıkarıp ilk teması sizin adınıza kurarak ve
              sadece dönenleri önünüze koyarak yapıyoruz.

3 OMURGA    : Bunu yapmak için (1) ilinizdeki yeni yükümlü işyerlerini bulup
  [TAM 3]     doğruluyoruz, (2) izin durumunu kontrol edip ilk teması kuruyoruz,
              (3) dönen her yanıtı satışçınıza yönlendiriyoruz.

4 FARK      : Bu çalışıyor çünkü hedef kitle rastgele değil — 1 Ocak 2025''te
              yükümlü hâle gelmiş ve kanunen almak zorunda olduğu hizmeti hâlâ
              almamış işyerleri; ve gönderim tacir/esnaf istisnası ile İYS ret
              kontrolü üzerine kurulu, yani kapatılabilir bir kanal değil.
  KONTRAST  : Çoğu firma bunu satın alınmış listelerle, ajans reklamıyla ya da bir
              satış elemanı daha işe alarak çözmeye çalışıyor. Biz farklı yapıyoruz.

5 SINIR     : Bu, mevcut satış akışınızın üstüne oturur. Yeni sözleşme kaynağını
   [GÜNCEL]   düzeltir; OSGB''nizi ya da İSG-KATİP süreçlerinizi yeniden kurmaz.
              Kurulum 7 GÜN sürer ve sonra sürekli çalışır.

6 FİYAT     : Bunun gibi çözümler kapsama göre 45.000 TL kurulum + 14.000 TL/ay''dan
   [GÜNCEL]   başlıyor.

7 SONRAKİ   : Sonraki adım, yatırımı güvenceye alıp uygulamaya başlamak.
```

**Omurga eşiği denetimi:** *"There''s three steps, no more."* → **3 adım ☑**
(Onay kuyruğu ayrı adım yapılmadı — 2. adımın içinde. 4 adıma çıkarsa teklif şişer.)', 'procedure', 'offer', '8.2',
   0, 473, '2f83f40608f1984b48d74635b333ac0592e9ecfc25776dd11ac3447572c44d02'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'ornekler/TEKLIF-V2-RECLA.md', '§8.3',
   '8.3 Değer çerçevesi — üç parça (02 §6.1–6.2)', '> "Söylediklerinize göre asıl mesele **yeni sözleşmenin nereden geleceğinin belirsiz olması**. Maliyeti
> kabaca **kaçırdığınız her işyeri için ayda 5.500 TL, 90 günde 16.500 TL**. İstediğimiz sonuç, **7 gün
> içinde her hafta ilinizdeki yeni yükümlü işyerlerine ulaşan bir akış ve dönen her yanıtın satışçınızın
> önüne düşmesi**. Yolu basit: **hedef listeyi çıkarıyoruz, ilk teması sizin adınıza kuruyoruz, dönenleri
> size veriyoruz.** Böylece bu, adam almadan durur."
>
> **— sonra DUR ve tepkisini bekle.**

**Kapatan soru:** "Bu sonucu 7 günde verip o maliyeti ortadan kaldırabilseydik, temiz bir sonraki adımı
görmek ister miydiniz?"', 'procedure', 'offer', '8.3',
   0, 178, 'cae9093dd49d6509e64efcaf486fb839f931fd5d838cb198f07dae89685b7847'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'ornekler/TEKLIF-V2-RECLA.md', '§8.4',
   '8.4 İtiraz önleme (02 §8.1) — teklif ETMEDEN önce sorulacak 3 satır', '1. "Bunun sizin için apaçık bir ''evet'' olması için neyi görmeniz gerekirdi?"
2. "İkimize de mantıklı gelse bile, bunun olmasını ne durdurabilir?"
3. "Sonuçlar cazip olsa da, tereddüt etmenize sebep olacak, emin olmadığınız bir şey var mı?"

**Hazırlanmış cevaplar** (V1''in dördü geçerli + **V2''ye özgü üç yenisi**):

| Beklenen endişe | LABEL → CLARIFY → DE-RISK → CONFIRM |
|---|---|
| **⭐ YENİ — "Bu aracı ben de 19 dolara alırım."** | "Doğru, alabilirsiniz — fiyatı açık." → "Sizi asıl ilgilendiren maliyet mi, sonuç mu?" → **"Aracı satmıyorum. Hedef sorgunuzu kurmayı, mesajınızı yasal zorunluluklara uygun yazmayı, gönderim öncesi İYS ret kontrolünü yapmayı, her hafta kuyruğu işletmeyi ve size sayıyla rapor vermeyi satıyorum. Bunları kendiniz yapacaksanız araç zaten yeter — ve o zaman ben doğru adam değilim."** → "Bu işleri kendi ekibinizle mi yürütmek istersiniz?" |
| **⭐ YENİ — "Sistem sizin ürününüz; siz batarsanız biz ne yaparız?"** | "Süreklilik endişesi, yerinde." → "Endişeniz veri mi, hizmetin durması mı?" → "Sözleşmeye çıkış maddesi ve veri dışa aktarımı yazılır; hedef listeniz ve yazışma geçmişiniz sizindir." → "Bu, endişeyi kaldırıyor mu?" *(Bu maddenin sözleşmede fiilen yazılması ŞART — §10 Risk-5)* |
| **⭐ YENİ — "Mesajları ben mi onaylayacağım? O zaman iş bende."** | "Kontrol yükü, anladım." → "Her mesajı mı görmek istersiniz, yoksa örnekleme mi?" → "Baz kurgu: kuyruğu biz işletiyoruz, siz haftada bir örnekleme bakıyorsunuz. Tamamen bize bırakmak isterseniz kapsam yükselticisi var; hiç bırakmak istemezseniz de kuyruk sizde kalır." → "Hangisi size uyar?" |
| "Bu yasal mı? İYS''den ceza yeriz." | (V1 §8.4 ile aynı) → "…adresler İYS''ye kaydediliyor ve ret kontrol ediliyor; her iletide MERSİS, unvan, konu satırında nitelik ibaresi ve ret bağlantısı var." **V2 eki: "Üstelik hiçbir mesaj insan onayı olmadan gitmiyor — bunu birazdan ekranda göstereceğim."** |
| "Referansınız yok." | "Doğru, bu hizmette ilk müşterimsiniz." → "Endişeniz sonuç mu, teslim riski mi?" → **"Sistemi kurma riski yok — birazdan çalışırken göreceksiniz. Kalan tek bilinmeyen kaç yanıt geleceği; onu da ölçüp size raporluyorum."** → "Pilot bu sayıları çıkarırsa, geri kalan bir engel kalır mı?" |
| "Bizde zaten bir satış elemanı var." | "O eleman haftada kaç yeni işyerine ilk temas kuruyor?" *(kişiye saldırma — sonuca dön)* |
| "Pahalı." | "Bütçeye göre mi, algılanan değere göre mi?" → "Kaçırdığınız her işyeri yılda 66.000 TL. Kurulum onun %68''i." → "Kapsamı daraltıp sonucu önce kanıtlarsak fiyat endişesi kalkar mı?" |

---', 'procedure', 'offer', '8.4',
   0, 706, '2085350abce4d305bb66025365e07f97ee67cc72c5ef0d46c17544b729344404'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'ornekler/TEKLIF-V2-RECLA.md', '§9',
   '9. YASAL ÇERÇEVE — KVKK / İYS', '> **Bu bölüm teklifin süsü değil, ürünün çalışma koşuludur.**
> **Mevzuat V1''den beri değişmedi.** Tam gerekçe, madde metinleri ve kaynaklar için
> **TEKLIF-V1 §9 geçerlidir** — buraya kopyalanmadı (tek doğruluk kaynağı korunuyor).
> Aşağıda **özet kural seti** ve **V2''ye özgü değişiklikler** var.', 'text', 'offer', '9',
   0, 83, 'adadb3a172a77aa4d19c3d13bf3fd558373aa98f959618b1a9ede699858a3907'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'ornekler/TEKLIF-V2-RECLA.md', '§9.1',
   '9.1 Kural seti — sistemin içine gömülü (V1 §9.4 ile aynı)', '| # | Kural | Dayanak | V2''de kim/nasıl yapıyor |
|---|---|---|---|
| 1 | Yalnızca **tacir/esnaf** alıcıya gönderim. Tüketiciye asla | Yön. m.6/3 | Hedef tanımı (GİRDİ-6) |
| 2 | Yalnızca **kurumsal/genel posta kutuları** (`info@`, `bilgi@`, `satis@`) | KVKK maruziyetini asgariye indirme | Liste filtresi |
| 3 | Gönderim öncesi adresler **İYS''ye kaydedilir ve ret kontrol edilir** | **m.6/6 — pazarlıksız** | ⚠️ **ELLE** — üründe İYS yok |
| 4 | Her iletide MERSİS + unvan + iletişim + **konu satırında nitelik ibaresi** + ret bağlantısı | m.8/2, m.8/5, m.8/6, m.9/4 | Dizi metnine gömülü (DAHİL-2) |
| 5 | Ret gelince **3 iş günü** içinde durdur; **3 iş günü** içinde İYS''ye bildir | m.10, m.9/6 | ⚠️ **ELLE** + bastırma listesi |
| 6 | Veri sorumlusu = **müşteri (OSGB)**; satıcı teknik kurucu | KVKK | Sözleşme |
| 7 | İYS marka kaydı müşteri adına; paket bedeli müşteriye ait | — | GİRDİ-1, HARİÇ-3 |

**Ceza riski (2026):** onaysız/onaya aykırı gönderim **2.859–14.309 TL**; ret hakkı ihlali
**5.723–42.930 TL**; **toplu gönderimde on katına kadar** artırılır (pratik tavan ~143.000 TL).', 'procedure', 'offer', '9.1',
   0, 304, 'aea79f2107577332860933f865d804df5ae06a0ad486fbbcece73581fc451e48'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'ornekler/TEKLIF-V2-RECLA.md', '§9.2',
   '9.2 V2''YE ÖZGÜ DEĞİŞİKLİKLER — dördü de yeni', '| # | Değişiklik | Sonuç |
|---|---|---|
| **1** | **İYS entegrasyonu üründe YOK** (`urunler/…` §1.6). V1''de akışa gömülecekti | Kural 3 ve 5 **elle** yürür. Maliyeti aylık 8 saatin içinde. **Hacim büyürse elle kontrol darboğaz olur** — §10 Risk-3 |
| **2** | **Gönderim müşterinin KENDİ alan adından** yapılıyor (ayrı gönderim alan adı yok) | m.8 zorunlu içeriği zaten müşterinin unvanı/MERSİS''i ile uyumlu — **yasal olarak daha temiz.** Ama itibar riski doğuyor — §10 Risk-2 |
| **3** | **Üçüncü taraf ürün müşterinin posta kutusuna bağlanıyor** ("bağlı Gmail") | Ürün sağlayıcı (PCS Yazılım / recla.app) fiilen **alt-işleyen (sub-processor)** konumuna geliyor. Sözleşmede bildirim ve rol ayrımı gerekir. **Hukukçu incelemesi ALINMADI** — §10 Risk-6 |
| **4** | **Instagram DM ve WhatsApp kanalları üründe var** ama teklifte **kapsam dışı** (HARİÇ-8) | Bu kanalların İYS/6563 kapsamındaki durumu **araştırılmadı.** Analiz yapılmadan satılmaz, demoda da vaat edilmez |', 'procedure', 'offer', '9.2',
   0, 270, 'fa775ac967d5896aa9121de5402440e7a4350967a295a481dfdedbea9cb60ab8'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'ornekler/TEKLIF-V2-RECLA.md', '§9.3',
   '9.3 Tek paragraflık sonuç', 'Türkiye''de bir işletmeye soğuk ticari e-posta göndermek, alıcı **tacir veya esnaf** ise önceden onay
gerektirmez (Yön. m.6/3) — ama bu koşullu bir istisnadır: gönderimden önce adreslerin **İYS''ye kaydı ve
ret kontrolü zorunludur** (m.6/6); her iletide MERSİS + unvan + iletişim + konu satırında nitelik ibaresi
+ çalışan ret bağlantısı bulunmalı (m.8, m.9); ret 3 iş günü içinde uygulanıp İYS''ye bildirilmelidir
(m.10, m.9/6). **V2''de bu adımların İYS ayağı otomatik değil, ELLE yürür** — çünkü kullanılan ürün İYS
entegrasyonu içermiyor. Bu, teklifin en kırılgan operasyonel noktasıdır ve fiyatın içinde saatle
karşılanmıştır. Tüketiciye soğuk gönderimde istisna **yoktur.** Tam gerekçe ve kaynaklar: TEKLIF-V1 §9.

---', 'procedure', 'offer', '9.3',
   0, 200, '5c38d96fbb9043f237208d22b80e24675abb94fe21189169e93799daaf5e0f80'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'ornekler/TEKLIF-V2-RECLA.md', '§10',
   '10. AÇIK RİSKLER', '| # | Risk | Neden gerçek | Azaltma / durum |
|---|---|---|---|
| 1 | **Tek bağlı Gmail''den 250/hafta çıkar mı bilinmiyor.** Günde ~50 gönderim demek | Ürün sitesinde çoklu kutu/ısıtma **yok** | **Pilotun 1. haftasında ölçülür.** Tutmazsa hacim taahhüdü aşağı revize edilir — fiyat değil (PG-5). Alternatif mimarinin fiyat etkisi §11 "R2 sapması"nda hesaplı |
| 2 | **YENİ — Müşterinin ANA alan adından soğuk gönderim yapılıyor.** Bounce/şikâyet, müşterinin günlük ticari yazışmasının teslim edilebilirliğini bozabilir | V1''de ayrı alan adı vardı, ana alan adı korunuyordu | Düşük hacim + insan onayı + yalnızca kurumsal adres + gönderim öncesi bounce taraması. **Yine de bu bir gerileme; müşteriye açıkça söylenecek.** İstenirse ayrı alan adı = kapsam yükselticisi |
| 3 | **YENİ — İYS ret kontrolü elle.** Üründe entegrasyon yok | Yasal kapı m.6/6 pazarlıksız | Aylık 8 saatin içinde fiyatlı. **Hacim artarsa darboğaz.** Entegre edilebilirse aylık taban düşer (`urunler/…` §6 soru 1) |
| 4 | **YENİ — Onay kuyruğu insan darboğazı.** 250 mesaj/hafta tek tek onaylanacaksa süre patlar | Onay hızı ölçülmedi | `urunler/…` §6 soru 11 cevaplanmadan 8 saat/ay tahmini **geçicidir** |
| 5 | **YENİ — Tedarikçi / süreklilik riski.** Ürün **v1 pilot.** Kapanır veya bozulursa taahhüt edilen hizmet durur | V1''de altyapı self-hosted''dı ve müşteriye devredilebilirdi; V2''de teslim edilen şey ürüne bağımlı | Sözleşmeye **çıkış maddesi + veri dışa aktarımı** yazılacak. Ayrıca ürün sahibi = satıcı olduğu için kontrol satıcıda — bu hem avantaj hem tek nokta arızası |
| 6 | **YENİ — Alt-işleyen (sub-processor) ilişkisi.** Üçüncü taraf ürün müşterinin posta kutusuna erişiyor | KVKK sorumluluk zinciri | Sözleşmede rol ayrımı ve alt-işleyen bildirimi. **Hukukçu incelemesi ALINMADI — alınmalı** |
| 7 | **YENİ — Ürünün fiyatı halka açık ($19–79/ay).** Alıcı bulup fiyat çapasını oraya çekebilir | recla.app açık site, fiyatlar yazılı | §8.4''te hazır cevap var. **Gizlemek denenmeyecek** — denenirse güven kaybı fiyat kaybından büyük |
| 8 | **YENİ — Fiyat piyasa bandının altına düştü.** Aylık 14.000 TL, ajans bandının (27.500–51.000) belirgin altında | Düşük fiyat "ucuz iş" sinyali verebilir | Bilinçli seçim (§6.6 Seçenek B). İkinci müşteride A seviyesine çıkma yolu açık; aşağı hareket kapalı |
| 9 | **E-posta bulunabilirlik oranı bilinmiyor.** Google Places e-posta vermez | V1 Risk-1 **kapanmadı**, V2''de aynen duruyor | `urunler/…` §6 soru 4. Pilotun ilk ölçtüğü sayı |
| 10 | **Yanıt oranı / yanıt→imza oranı bilinmiyor** | Motor `01` §4.3: ders sayı vermiyor | Taahhüt edilmiyor (HARİÇ-2). Pilot ölçer |
| 11 | **Acı yanlış teşhis edilmiş olabilir.** Gerçek darboğaz kapanış oranı veya churn ise bu teklif yanlış ilaçtır | `02` §7.2/1: *"leads aren''t usually the problem. They''re the visible symptom."* | Karar görüşmesinde meydan okuma zorunlu. Kaçak kapanıştaysa **satılmaz, diskalifiye edilir** |
| 12 | **OSGBDER tarifesi "asgari tavsiye"dir**, gerçekleşen fiyat değil | 5.500 TL/ay çapası şişkin olabilir | Görüşmede alıcının **kendi** ortalama sözleşme bedeli sorulacak |
| 13 | **Yasal rejim hareket hâlinde** (AYM ViennaLife, 17.06.2026) | Uyum tasarımı eskiyebilir | Kural seti tek yerde tutulur; sözleşmeye "mevzuat değişikliği" maddesi |
| 14 | **Güncel OSGB sayısı resmî olarak doğrulanmadı** (~585 tahmin, iki ikincil kaynak) | Pazar büyüklüğü kesin değil | İSG-KATİP / CİMER başvurusu ile kapanır |
| 15 | **Referans yok** | İlk müşteride kapanış zorlaşır | §7: ücretli daraltılmış pilot + demo + kendi üzerimizde ölçüm. **Ücretsiz çalışma yok, taban altı fiyat yok** |

---', 'procedure', 'offer', '10',
   0, 997, 'f79065530bfb73c24f5f94130cdb73c76ea10e4daca85a4b8189e4fce11737dc'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'ornekler/TEKLIF-V2-RECLA.md', '§11.1',
   '11.1 Kalem kalem karşılaştırma', '| Kalem | **Sıfırdan (V1)** | **Recla ile (V2)** | Fark |
|---|---|---|---|
| Akış motoru | n8n Community — kurulacak | Hazır, kurulacak bir şey yok | −9 saat inşa |
| Sunucu | Hetzner CX22, **236 TL/ay** | Yok (barındırma üründe) | **−236 TL/ay** |
| Lead kaynağı | Google Places API entegrasyonu yazılacak | `[KANIT]` "Lead arama (Google Places)" hazır | −entegrasyon işi |
| Gönderim altyapısı | 2 alan adı + **4 Workspace kutusu** + SPF/DKIM/DMARC | `[KANIT]` "Bağlı Gmail''den gönderim" — **1 kutu** | **−2.178 TL tek sefer · −996 TL/ay** |
| Isıtma / dizi motoru | Instantly Growth **2.228 TL/ay** | Gerekmiyor *(R1 varsayımı)* | **−2.228 TL/ay** |
| Metin kişiselleştirme | Şablon değişkeni; LLM **stack dışı** | `[KANIT]` "Anthropic API bizim" — dahil | −0 TL, +yetenek |
| Gönderim kontrolü | **Yok** — otomatik gönderim | `[KANIT]` "Şeffaf onay kuyruğu" | **+2 saat/ay insan emeği** |
| Rapor | Panel yazılacak | `[KANIT]` `Rapor` hazır | −inşa |
| **Kurulum emeği** | **44 saat** | **31 saat** | **−13 saat (−%30)** |
| **Canlıya alma** | **14 gün** | **7 gün** | **−7 gün** |
| **Tam hacme ulaşma** | **~28 gün** (ısıtma) | **~7 gün** (ısıtma yok) | **−21 gün** |
| Abonelik | — | Recla Pro **901 TL/ay** | +901 TL/ay |
| **Aylık araç toplamı** | **3.792 TL** | **1.233 TL** | **−2.559 TL (−%67)** |
| Tek seferlik alan adı | 2.178 TL | 0 | −2.178 TL |
| **OPERATING COST (kurulum+1 ay)** | **22.910 TL** | **13.168 TL** | **−9.742 TL (−%42,5)** |
| **TABAN (× 3)** | **68.730 TL** | **39.504 TL** | **−29.226 TL** |
| **SATIŞ** | 75.000 + 20.000/ay | **45.000 + 14.000/ay** | −%40 / −%30 |
| **Aylık operating cost** | 6.102 TL | **4.313 TL** | −%29,3 |
| Ürün bağımlılığı | Yok — self-hosted, devredilebilir | **Var** — ürün durursa hizmet durur | risk transferi |', 'procedure', 'offer', '11.1',
   5, 494, 'bccb880567dcebdc8762f93dd8a5a50c5ad09f3a70149c1789da976458becc59'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'ornekler/TEKLIF-V2-RECLA.md', '§11.2',
   '11.2 ⚠️ "R2 SAPMASI" — açık sorunun fiyat etkisi, hesaplanmış', '**Baz senaryo (R1, yukarıdaki tablo):** Recla tek bağlı Gmail''den 250/hafta taşıyor; ısıtma katmanı
gerekmiyor.

**R2 senaryosu:** Tek kutu hacmi taşımıyor ve 250/hafta korunacak → V1''in gönderim altyapısı geri gelir
(2 alan adı + 4 kutu + Instantly), Recla lead + onay + rapor katmanı olarak kalır.

```
R2 zaman     : 35 saat (DNS + ısıtma yönetimi geri geliyor) × 385 = 13.475 TL
R2 araçlar/ay: Recla 901 + Workspace 4 kutu 1.328 + Instantly 2.228 = 4.457 TL
R2 alan adı  : 2.178 TL
──────────────────────────────────────────────────────────────────────────────
R2 OPERATING COST = 20.110 TL   →  TABAN = 60.330 TL  →  satış ≈ 65.000 TL
```

| | V1 | **V2 / R1 (baz)** | **V2 / R2 (sapma)** |
|---|---|---|---|
| Operating cost | 22.910 TL | **13.168 TL** | 20.110 TL |
| Taban | 68.730 TL | **39.504 TL** | 60.330 TL |
| V1''e göre düşüş | — | **−%42,5** | **−%12,2** |

> **Sonuç: `urunler/…` §6''daki 2 numaralı soru ("çoklu kutu / ısıtma var mı?") tek başına fiyat tabanını
> 39.504 ile 60.330 TL arasında oynatıyor.** V2 fiyatı bu soru cevaplanana kadar **geçicidir.**
> R2''de iki mimarinin (ürünün gönderimi ile Instantly''nin gönderimi) birbirine nasıl bağlanacağı
> **çözülmemiş bir tasarım sorusudur** — maliyet tahmini bu belirsizlikle birlikte okunmalıdır.

---', 'procedure', 'offer', '11.2',
   0, 354, 'b1a4a6ce679e509680765499b50b8d33df411a4a18d6ee28f1aa66d056bc382e'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'ornekler/TEKLIF-V2-RECLA.md', '§12',
   '12. İKİ FİYAT SEVİYESİ', '**Her ikisi de YENİ tabana göre kuruldu. İkisi de kendi operating cost''unun × 3''ünün üstünde.**', 'text', 'offer', '12',
   0, 27, '1786e9dea9b70fe96120b8707dfee7a279dbfc9ed3beefb8faeac75d9c83e28e');

insert into skill_chunks (version_id, doc, section, heading, body, kind, engine, step, evidence_count, token_estimate, sha256)
values ((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'ornekler/TEKLIF-V2-RECLA.md', '§1',
   'Seviye 1 — PİLOT (giriş)', '```
Fiyat        : 33.000 TL   (operating cost 10.088 → taban 30.264 → +%9,0)
Süre         : 4 hafta, tek il, tek tehlike sınıfı
Emek         : 23 saat (3 kurulum + 5 ayar + 3 inceleme + 4 devir + 8 operasyon)
Dahil        : hedef liste motoru · dizi (1+2) · elle İYS ret kontrolü ·
               onay kuyruğu işletimi · yanıt yönlendirme · haftalık sayı raporu
Hariç        : gösterge paneli kurulumu, ikinci dizi, ikinci il
Ölçülen      : teslim edilen temas · yanıt adedi · yanıt→randevu adedi
Ne işe yarar : (a) alıcı için risk düşürücü, (b) satıcı için KANIT üretim hattı
```
> **Pilot bir indirim DEĞİLDİR.** 33.000 TL, *daraltılmış kapsamın kendi operating cost''unun × 3''üdür.*
> Kapsam küçüldüğü için fiyat küçüldü — baskı geldiği için değil. Bu ayrım korunmazsa PG-5 ihlal edilir.', 'procedure', 'offer', '1',
   0, 220, 'ef228016558be2b81913945af904d6b643101ecb420dab58f917fb2a4514a062'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'ornekler/TEKLIF-V2-RECLA.md', '§2',
   'Seviye 2 — STANDART', '```
Fiyat        : 45.000 TL kurulum   (operating cost 13.168 → taban 39.504 → +%13,9)
             + 14.000 TL / ay      (operating cost  4.313 → taban 12.939 → +%8,2)
Süre         : 7 günde canlı, sonra sürekli
Emek         : 31 saat kurulum + 8 saat/ay
Dahil        : §5 DAHİL listesinin tamamı (gösterge dahil)
Kesinlik     : haftalık rapor + aylık gözden geçirme (PG-4/4 seçili)
12 aylık     : 213.000 TL
```', 'procedure', 'offer', '2',
   0, 115, '873501433465681589b66bf8bf839b9914b3d1e075ec51f309ca4419b96500e5'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'ornekler/TEKLIF-V2-RECLA.md', 'İki seviyenin yan yana hâli',
   'İki seviyenin yan yana hâli', '| | **Pilot** | **Standart** |
|---|---|---|
| Operating cost | 10.088 TL | 13.168 TL (+ 4.313/ay) |
| **Taban (×3)** | **30.264 TL** | **39.504 TL** (+ 12.939/ay) |
| **Satış** | **33.000 TL** | **45.000 TL + 14.000/ay** |
| V1 karşılığı | 55.000 TL | 75.000 TL + 20.000/ay |
| Değişim | **−%40** | **−%40 / −%30** |
| Değer çapası | 1 sözleşmenin yıllık değerinin **yarısı** (33.000 / 66.000 = 0,50) | yıllık değerin **%68''i** |

> **Pilot ile standart arasındaki fark V1''e göre DARALDI** (V1: 55.000 vs 75.000 = %27 fark;
> V2: 33.000 vs 45.000 = %27 fark — oran aynı ama mutlak fark 20.000 → 12.000 TL''ye indi).
> Sebep yapısal: Recla inşa işini kestiği için pilotun kısabileceği alan küçüldü. **Pilotu daha da
> ucuzlatma alanı yok** — 30.264 TL taban ve altına inilmiyor.

**Fiyat aralığının tamamı:** 33.000 TL (pilot) → 45.000 + 14.000/ay (standart) →
yükselticili bant **istendiğinde §6.5 formülüyle türetilir** (hazır bir üst fiyat yok, uydurulmadı).

---', 'procedure', 'offer', '',
   0, 269, '53ab1f835dc0dbe68035af2028f427b98b48f5d464c02d371b354b69c8420877'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'ornekler/TEKLIF-V2-RECLA.md', '§13.1',
   '13.1 Demonun kuralları — önce bunlar', '| # | Kural | Motor dayanağı |
|---|---|---|
| 1 | **Demo, 15 saniyelik teklifin İÇİNDE DEĞİL.** Karar görüşmesinin ortasında, teklif söylendikten sonra | `01` §3.2: 15 sn versiyonda "no tools, no proof stacking" — *"those come in later"* |
| 2 | **Ürün adı öne çıkarılmaz.** Ekranda görünür; anlatım sonuç dilinde kalır ("sistem", "akış", "kuyruk"). Alıcı sorarsa **dürüst cevap verilir** | `01` §1.1 dil kuralı + `02` §7.3 sakin baskınlık |
| 3 | **Vaat edilmeyen hiçbir şey gösterilmez.** Instagram DM ve WhatsApp sekmeleri açılmaz — kapsam dışı (HARİÇ-8) | §5 |
| 4 | **Sayı uydurulmaz.** Ekranda ne çıkarsa o. "Genelde şu kadar yanıt gelir" **denmez** | `01` §4.3 |
| 5 | **Alıcının kendi ili, kendi hedef segmenti** kullanılır — hazır bir demo hesabı değil | `01` §1.3: *"prototypes create belief"* — inandırıcılık tanıdıklıktan gelir |
| 6 | **Önceden bir kez prova edilir** ve ekran kaydı yedekte durur | Canlı demo patlarsa görüşme çöker |', 'procedure', 'offer', '13.1',
   0, 264, 'ecb224901db34a996f37aca7839863f8e2cdacd629ac25bc8c84299e00ec9272'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'ornekler/TEKLIF-V2-RECLA.md', '§13.2',
   '13.2 Akış', '| Süre | Ne yapılıyor | Ne söyleniyor / hedef |
|---|---|---|
| **0:00–0:20** | Ekran paylaşımı açılır. Kurulu sistem gösterilir | *"Şunu anlatmak yerine göstereyim. Bu, sizin ilinizde şu anda çalıştırabileceğim hâli."* → **Kurulum riskini masadan kaldırır** |
| **0:20–1:00** | **Lead arama.** Alıcının ili + ilçesi + hedef faaliyet girilir; liste canlı çıkar | Alıcı **kendi tanıdığı işletme adlarını** görür. Konuşma: *"Bunlar sizin ilinizde, sizin hedeflediğiniz tipte işyerleri."* Tek soru sorulur: **"Bu listede tanıdığınız isim var mı?"** → sus |
| **1:00–1:40** | **Robot''a tanıt / Katalog.** OSGB''nin hizmeti tanıtılır, mesaj taslağı üretilir. Zorunlu alanlar gösterilir: unvan, MERSİS, konu satırında nitelik ibaresi, ret bağlantısı | *"Her mesajın altında bunlar zorunlu; sizin unvanınız ve MERSİS''iniz buraya giriyor, ret bağlantısı burada."* → **Yasal itirazı demoyla öldürür** |
| **1:40–2:20** | **Onay kuyruğu — demonun kalbi.** Üç mesaj gösterilir: biri **reddedilir**, biri **düzeltilir**, biri **onaylanır** | *"Hiçbir mesaj siz onaylamadan gitmiyor. Bakın, bunu gönderme diyorum — gitmiyor."* → **"Kontrolüm kaybolur" itirazını öldürür.** V1''in yapamayacağı tek hamle budur |
| **2:20–2:45** | **Rapor.** Haftalık gönderim / yanıt / yönlendirilen görünümü | *"Hafta sonunda size gelen tablo bu: kaç temas gitti, kaç yanıt döndü, kaçı satışçınıza düştü."* |
| **2:45–3:00** | **Kapat ve DUR.** | *"Sizin listenizde bunu dört hafta çalıştırırsak, konuşacağımız sayılar bunlar olur."* → **sus, tepkiyi bekle** (`02` §6.2) |', 'procedure', 'offer', '13.2',
   0, 428, '13f4406d6b3d96ff63da9c8656188a27a21b2c30d51c643e40de33478572eb25'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'ornekler/TEKLIF-V2-RECLA.md', '§13.3',
   '13.3 Demodan sonra tek soru', '> **"Bunu kendi listenizde çalışır hâlde görmek için önce hangi ilçeden başlardınız?"**

Bu bir kapanış sorusu değil, **ilerleme testidir** (`01` §1.3): alıcı ilçe söylüyorsa zincirde
outreach→satış yönünde hareket var, **kazanç.** Sadece "güzelmiş" diyorsa **gürültü** — teklife dönülür.', 'procedure', 'offer', '13.3',
   0, 80, '06d13652b952465a87d64bf3abf2f0fa0d7c1ffb24a81bdca81345eb65f1f7d9'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'ornekler/TEKLIF-V2-RECLA.md', '§13.4',
   '13.4 Demoda YAPILMAYACAKLAR', '- ❌ Model/teknoloji adı ("Opus", "Claude", "Anthropic") **övgü olarak** anlatılmaz — alıcının terfi
  kriteri teknoloji değil (`01` §1.1).
- ❌ "Yapay zekâ yazıyor" denmez; "mesaj taslağı çıkıyor, siz onaylıyorsunuz" denir.
- ❌ Fiyat demonun içinde söylenmez — fiyatın kendi sırası var (§8.2 parça 6).
- ❌ Gerçek bir işletmeye demo sırasında **canlı gönderim yapılmaz** (İYS ret kontrolü yapılmamış olur).

---', 'procedure', 'offer', '13.4',
   0, 114, '1c9dc9b94b3e996d73dd2ef1b32efe6366bb35d9cefe75f0c3cbbeada77ed97b'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'ornekler/TEKLIF-V2-RECLA.md', '§14',
   '14. V1''DEN NE DEĞİŞTİ ve NEDEN', '| # | Bileşen | V1 | **V2** | Neden değişti / değişmedi |
|---|---|---|---|---|
| 1 | **Alıcı** | OSGB kurucu ortağı | **Aynı** | Motor §2.1 alıcıyla ilgilidir, teslimat teknolojisiyle değil |
| 2 | **Acı** | Sözleşme kaynağı sistemsiz, 16.500 TL/90 gün | **Aynı** | Ürün alıcının acısını değiştirmez |
| 3 | **Mekanizma cümlesi** | 3 fiil, araç adı yok | **Aynı** | **Motor §2.4: mekanizma araç DEĞİLDİR.** Değiştirmek doğrudan ihlal olurdu (§4.1) |
| 4 | **15 saniyelik metin** | 37 kelime | **Birebir aynı** | §3.2 içerik listesi kapalı: sonuç/mekanizma/fark/sonraki adım. Recla hiçbirine dokunmuyor |
| 5 | **Sonuç — süre** | 14 gün canlı, ~28 gün tam hacim | **7 gün canlı, ~7 gün tam hacim** | Kurulacak altyapı yok + ısıtma penceresi yok (§11) |
| 6 | **Sonuç — hacim** | 250/hafta (doğrulanmamış) | **250/hafta (doğrulanmamış + tek kutu kısıtı eklendi)** | Mimari değişti; sayı ölçülmedi, uydurulmadı (§3 gerilim notu) |
| 7 | **Kapsam — DAHİL** | 2 alan adı, 4 kutu, SPF/DKIM/DMARC, ısıtma | **Çıktı.** Yerine: bağlı Gmail + **onay kuyruğu işletimi** | Ürün gönderimi taşıyor; ama onay yeni bir insan işi |
| 8 | **Kapsam — İYS** | Akışa **entegre** edilecekti | **ELLE yapılıyor** | Üründe İYS yok (`urunler/…` §1.6). En kırılgan nokta (§10 Risk-3) |
| 9 | **Kapsam — HARİÇ** | 7 madde | **8 madde** | **YENİ:** Instagram DM / WhatsApp kapsam dışı — yasal analiz yapılmadı |
| 10 | **Girdiler** | 6 madde | **7 madde** | **YENİ:** bağlanacak Gmail hesabı + onay kuyruğunu görecek kişi |
| 11 | **Kurulum emeği** | 44 saat | **31 saat** | İnşa 16→7 saat düştü, operasyon 6→8 saat **çıktı** |
| 12 | **Aylık araç maliyeti** | 3.792 TL | **1.233 TL** | Sunucu, 3 kutu ve ısıtma aracı gitti; 901 TL abonelik geldi |
| 13 | **Operating cost** | 22.910 TL | **13.168 TL** | **−%42,5** |
| 14 | **Fiyat tabanı** | 68.730 TL | **39.504 TL** | operating cost × 3 yeniden hesaplandı |
| 15 | **Satış fiyatı** | 75.000 + 20.000/ay · pilot 55.000 | **45.000 + 14.000/ay · pilot 33.000** | **DÜŞTÜ (−%40 / −%30 / −%40).** Motorun zorunlu kıldığı değil, yazılı operatör kararı — §6.6 |
| 16 | **Kanıt** | Boş bırakıldı + motor yedekleri | **Aynı + canlı demo** | Demo = *çalışırlık* kanıtı. **Sonuç kanıtı hâlâ YOK** |
| 17 | **Kanıt üretim hattı** | Sadece ücretli pilot | **+ kendi üzerimizde çalıştırma** (238 kayıtlık İstanbul listesi) | Müşteri beklemeden ölçüm mümkün hâle geldi |
| 18 | **İtiraz seti** | 4 hazır cevap | **7** | **YENİ 3:** "19 dolara ben alırım" · "siz batarsanız" · "onayı ben mi yapacağım" |
| 19 | **Risk seti** | 11 madde | **15 madde** | **YENİ 6:** tek kutu hacmi · ana alan adı itibarı · elle İYS · onay darboğazı · tedarikçi/süreklilik · alt-işleyen · halka açık fiyat · piyasa altı fiyat *(2 eski risk birleşti)* |
| 20 | **Bağımlılık profili** | Altyapı müşteriye devredilebilir | **Ürüne bağımlı** | Satılabilirliği artırdı, süreklilik riskini doğurdu (§10 Risk-5) |

---', 'procedure', 'offer', '14',
   0, 807, '9a5e0412838438a1caf8992bbd09474e6393b12a435d12611da29d0c0d07bbb6'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'ornekler/TEKLIF-V2-RECLA.md', '§2',
   'EK A: MOTOR AKIŞ DENETİMİ — V2 için yeniden çalıştırıldı', '```
[0]   Semptom → kök neden TEKLİF                                    ☑ §0
[1]   ÇIKTI FİLTRESİ: 4 kutudan biri? → revenue increased           ☑ §0
[2.1] <ALICI> 3 güce sahip tek kişi?                                ☑ §1 (değişmedi)
[2.2] <ACI> 4 maliyet tipi + 90 gün testi sade dille?               ☑ §2 (money, 16.500 TL)
[2.3] <SONUÇ> ölçülebilir + zaman sınırlı + tek cümle?              ☑ §3 (7 gün, 250/hafta + gerilim notu)
[2.4] <MEKANİZMA> araçsız + kategori + sense check apaçık?          ☑ §4 (ürün adı YOK — §4.1)
[2.5] SINIRLAR dahil/hariç/girdi/takvim yazılı?                     ☑ §5 (7/8/7/5)
[2.6] PROOF → kaynak ders yok, BOŞ BIRAKILDI                        ☑ §7 (demo = çalışırlık kanıtı, ayrı tutuldu)
[2.7] FİYAT = operating cost × 3 + walkaway + 4 yükseltici yazılı?  ☑ §6 (+ AÇIK ÇELİŞKİ §6.6)
[2.8] TEKLİF 4 bileşen + 7 parça + omurga TAM 3 adım?               ☑ §8.2
[3]   15 SANİYE TESTİ: yapı/içerik/teslim/duygu/süre/davet          ☑ §8.1 — TÜMÜ ☑

→ TEKLİF KİLİTLİ (fiyat, §11.2 R2 sorusu cevaplanana kadar GEÇİCİ).
```

**Motorun üç zorunlu çıktısı** (`01` §0):
1. **Duraksamadan söylenebilen fiyat** → 45.000 TL + 14.000 TL/ay (taban 39.504 / 12.939 yazılı)
2. **Tek sayfalık teklif** → §8.2
3. **Baskı altında söylenebilen 15 saniyelik versiyon** → §8', 'procedure', 'offer', '2',
   0, 358, 'be3e01f83644b6075a276b3673425f45b310665d66f7431dd40639c4355a2990'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'ornekler/TEKLIF-V2-RECLA.md', 'EK B: MOTORLA ÇELİŞKİLERİN LİSTESİ — hep',
   'EK B: MOTORLA ÇELİŞKİLERİN LİSTESİ — hepsi metinde açık', '| # | Çelişki | Nerede |
|---|---|---|
| 1 | Mekanizma kategorileri gelen talep üzerine kurulu; bizimki talebi dışarıdan üretiyor | V1 §4''te yazılı, V2''de geçerli |
| 2 | **PG-5 karar ağacında "sonuç hafifledi" dalı yok**; V2 durumu ağacın dışında | **§6.6** |
| 3 | **Motorun harfi V2 fiyatını düşürmüyor** — düşüş bir operatör kararıdır, motor sonucu değil | **§6.6** |
| 4 | Motorda proof inşa dersi yok; demo bir "proof proxy" prosedürü olarak sunulmuyor | §7.1 |
| 5 | Motor yanıt/dönüşüm oranı için sayı vermiyor; hiçbiri uydurulmadı | §3, §10 Risk-10 |
| 6 | Motorda İYS/KVKK yok — Türkiye kısıtı motor dışıdır, §9''da ayrıca kurulmuştur | §9 |

---', 'procedure', 'offer', '',
   0, 182, 'e0b8874be367d8d2da16741f8ccc82912158aaa37a123357e79787f5f4e370a7'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'ornekler/TEKLIF-V2-RECLA.md', 'KAYNAKLAR',
   'KAYNAKLAR', '**Ürün (birincil)**
- [recla.app](https://recla.app) — 31.07.2026''da üç çekimle okundu. Doğrulanmış özellik listesi ve
  **sitede olmayanlar**: `/home/claude/urunler/URUNLER-CALISMA-DOSYASI.md` §1

**Mevzuat, KVKK/İYS, pazar, araç fiyatları**
- **Tamamı TEKLIF-V1 §"KAYNAKLAR" bölümünde**, birebir bağlantılarıyla. V2 aynı kaynak setini kullanır.
- V2''de yeni kullanılan/güncellenen tek fiyat kaynağı: ürünün kendi fiyat sayfası (yukarıda) ve
  [TCMB kurları 30.07.2026](https://www.turkiye.gov.tr/doviz-kurlari)
- Saat maliyeti: [eleman.net 2026](https://www.eleman.net/meslek/yazilim-gelistirme-uzmani/maas) ·
  Workspace: [emailtooltester 2026](https://www.emailtooltester.com/en/blog/google-workspace-pricing/) ·
  Instantly: [instantly.ai/pricing](https://instantly.ai/pricing) ·
  Hetzner: [CX22 2026](https://vpsfor.dev/posts/hetzner-cx22-pricing-2026/) ·
  Ajans bandı: [Avangard 2026](https://avangardreklam.com/blog/reklam-ajansi-fiyatlari-2026/) ·
  OSGB tarifesi: [OSGBDER 2026](https://www.temelisg.com.tr/osgbder-2026-asgari-fiyat-tarifesi-yayimlandi)

**Hedef listesi**
- `/home/claude/leads/ISTANBUL-OSGB-LISTE.md` — 256 aktif, **238 gönderilebilir** kayıt', 'text', 'offer', '',
   0, 326, '54a2aa43f0020288cec9eef540628931d574cb8121a1b0eda91256aec80df632'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'ornekler/URUNLER-CALISMA-DOSYASI.md', '§1',
   '1. NE OLDUĞU — doğrulanmış özellikler', '**Kaynak:** `https://recla.app` — 31.07.2026''da üç ayrı çekimle okundu.
Aşağıdaki her satır sitede yazılı olduğu hâliyle alınmıştır. **Sitede yazmayan hiçbir yetenek bu bölüme
girmedi** — bilinmeyenler §6 AÇIK SORULAR''da.', 'text', 'meta', '1',
   0, 62, '2c96e5f9f9b926d0451ad4296be2a49c2732457d220f59bb1cda29fdf7d9d7fd'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'ornekler/URUNLER-CALISMA-DOSYASI.md', '§1.1',
   '1.1 Ürünün kendi cümlesi [KANIT]', '> **"Lead bulur, mesaj atar, takibi tutar — onaylanırsa gönderir."**
> **"Beyni Reader Claud. Eli bağlı Gmail."**', 'text', 'outreach', '1.1',
   0, 32, '2f8d5bd2fc25686b43c430e0596916886988610325e75eb8bbcfea21e2f42229'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'ornekler/URUNLER-CALISMA-DOSYASI.md', '§1.2',
   '1.2 Planlar ve içerikleri — sitede yazıldığı gibi [KANIT]', '| Plan | Fiyat | Sitede listelenen maddeler |
|---|---|---|
| **Classic** | **$0/ay** (≈ 0 TL) | Reader Claud kurulum + plan · Lead arama (Google Places) · Bağlı Gmail''den gönderim · Şeffaf onay kuyruğu · Sınırsız chat |
| **Pro** *("EN POPÜLER")* | **$19/ay** (≈ **901 TL/ay**) | Classic''teki her şey · Instagram DM (Meta Business) · Görsel pazarda geniş erişim · Aynı plan, daha fazla kanal · **"Anthropic API bizim"** |
| **Business** | **$79/ay** (≈ **3.746 TL/ay**) | Pro''daki her şey · WhatsApp Business Messages (**360dialog dahil**) · Türkiye''nin %95 mesajlaşma kanalı · Esnafa direkt ulaşım · Premium öncelikli destek |', 'procedure', 'legal', '1.2',
   0, 175, 'a7fe919a201ebbbb2fd863bee371229924cf906b4b7f291e21dcd15e31c556e6'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'ornekler/URUNLER-CALISMA-DOSYASI.md', '§1.3',
   '1.3 Arayüz bölümleri — sitede görünen [KANIT]', '`Robot''a tanıt` · `Onboarding` · `Katalog` · `Müşteriler` · `Onay` · `Rapor` / `Raporlar`', 'text', 'meta', '1.3',
   0, 25, '068b3e6fe177994e0f83d7c8f8e22d9c48f3e02c41fd81664f7ac1af3a3eb218'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'ornekler/URUNLER-CALISMA-DOSYASI.md', '§1.4',
   '1.4 Model beyanı [KANIT]', '> "Opus 4.8 · Adaptive Thinking · Max Effort · Plan Mode · Web Search · Deep Research · Claude Code"', 'text', 'meta', '1.4',
   0, 28, 'bada8f17fe3abfd8a53445a7f931458d9f0fa0e588c5de7051d5b6dbab532c7b'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'ornekler/URUNLER-CALISMA-DOSYASI.md', '§1.5',
   '1.5 Durum ve kimlik [KANIT]', '| Alan | Sitedeki hâli |
|---|---|
| Aşama | **"v1 pilot dönemi — Classic ve Pro test kullanıcılarına açık"** · Business için iletişim |
| Çağrı butonu | "Hemen başla" |
| Hedef kitle (kendi ifadesi) | "işletmenin satış robotu" · "Esnafa direkt ulaşım" |
| Arayüz dili | Türkçe |
| Sayfada geçen kurucu bilgisi | "PCS Yazılım ve Organizasyon Şirketi" (sayfa üstverisi) |', 'procedure', 'legal', '1.5',
   0, 103, 'a8d05c2b806bc03e38f402a33f8211038a2afa61b27cb087a31c9be6689d8ed5'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'ornekler/URUNLER-CALISMA-DOSYASI.md', '§1.6',
   '1.6 SİTEDE OLMAYANLAR — iddia edilmeyecekler [KANIT: yokluk doğrulandı]', 'Bu maddeler sitede **hiç geçmiyor.** Teklifte, demoda ve görüşmede **var gibi anlatılmayacak.**

| Konu | Site |
|---|---|
| İYS, KVKK, ret/opt-out linki, MERSİS, 6563 uyumu | **SAYFADA YOK** |
| E-posta ısıtma, SPF/DKIM/DMARC, ayrı gönderim alan adı, **çoklu gönderim kutusu** | **SAYFADA YOK** |
| Lead/mesaj kotası, günlük veya aylık gönderim sınırı | **SAYFADA YOK** |
| Ekip / çok kullanıcı / **ajans (çok müşteri) modu** / white-label | **SAYFADA YOK** |
| Referans, müşteri yorumu, vaka çalışması, sayısal sonuç | **SAYFADA YOK** |
| Google Places kotasının kime ait olduğu (Anthropic API''nin "bizim" olduğu yazılı, Places için ifade yok) | **SAYFADA YOK** |
| CRM entegrasyonu, dış sistemlere yazma | **SAYFADA YOK** |

**Dış kaynak kontrolü:** Recla için bağımsız web araması yapıldı — **üçüncü taraf haber, inceleme, dizin
kaydı veya kullanıcı yorumu bulunamadı.** Yani bugün ürünün dışarıdan doğrulanabilir hiçbir sosyal kanıtı
yok. (Arama sonuçları tamamen aynı adlı ilgisiz uygulamalara çıktı.)

---', 'procedure', 'legal', '1.6',
   0, 282, 'cb42009e72cfed4365a4243fe834aa8a68bc93f7004635968d23b8c8c891ea79'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'ornekler/URUNLER-CALISMA-DOSYASI.md', '§2',
   '2. KAMPÜS DERSLERİYLE EŞLEŞME TABLOSU', '> ### ⚠️ KAYNAK UYARISI — okumadan tabloya bakma
> "Lean Mean Lead Finder Machine" dersinin transkripti **bu makinede yok.** `/home/claude/kat4/` yalnızca
> 7 satış dersini içeriyor (`01-The-Universal-Game` … `07-Outreach-Engine-IRL-Pathway`). Modül
> numaraları (M2/M3/M4) ve içerikleri **görev brief''inden** alındı, **doğrulanmadı.**
> Aşağıdaki "Kampüs dersi" sütunu bu yüzden `[DOĞRULANMADI]` etiketlidir. "Recla''da karşılığı"
> sütunu ise `[KANIT]` — siteden.

| # | Kampüs dersi / modül | Ne öğrettiği | Recla''daki karşılığı | Kurulması gereken mi, hazır mı |
|---|---|---|---|---|
| 1 | **Lean Mean Lead Finder — M2** `[DOĞRULANMADI]` | Brief: Google Places API ile hedef işletme keşfi | **"Lead arama (Google Places)"** `[KANIT]` | **HAZIR** — kurulacak bir şey yok |
| 2 | **M3** `[DOĞRULANMADI]` | Brief: n8n akışında veriyi işleme / zenginleştirme | `Müşteriler` bölümü var `[KANIT]`. **Ama Places işletme e-postası vermez** — Recla e-postayı nasıl buluyor, site söylemiyor | **KISMEN — AÇIK SORU (§6/4)** |
| 3 | **M4** `[DOĞRULANMADI]` | Brief: e-posta otomasyonu / dizi / gönderim | **"Bağlı Gmail''den gönderim"**, **"takibi tutar"** `[KANIT]` | **HAZIR — ama tek bağlı kutu** (çoklu kutu sitede yok) |
| 4 | Akış motorunun kendisi (n8n) | Brief: n8n üzerinde kurulum | Ürün barındırılmış geliyor; n8n ve sunucu gerekmiyor | **HAZIR** — sunucu maliyeti sıfır |
| 5 | Kişiselleştirme / metin üretimi | Kampüs dersinde LLM opsiyonel | **"Anthropic API bizim"**, Opus 4.8 beyanı `[KANIT]` | **HAZIR — üstelik dersten fazlası** |
| 6 | Raporlama | Dersin kapsamı bilinmiyor | `Rapor` / `Raporlar` `[KANIT]` | **HAZIR (içerik bilinmiyor — §6/8)** |
| 7 | **İnsan onayı / kontrol** | Derste **yok** `[HİPOTEZ]` — otomasyon dersi | **"Şeffaf onay kuyruğu"** `[KANIT]` | **DERSTE OLMAYAN, RECLA''DA OLAN** |
| 8 | Çok kanallılık (IG DM, WhatsApp) | Derste **yok** `[HİPOTEZ]` | Pro: Instagram DM · Business: WhatsApp Business `[KANIT]` | **DERSTE OLMAYAN, RECLA''DA OLAN** |
| 9 | **İYS kaydı ve ret kontrolü** (Türkiye zorunluluğu) | Derste yok — ABD/UK dersi | **SAYFADA YOK** | **NE DERSTE NE RECLA''DA — elle kurulacak** |
| 10 | **Isıtma / çoklu kutu / SPF-DKIM-DMARC** | Brief kapsamında `[DOĞRULANMADI]` | **SAYFADA YOK** | **AÇIK — fiyatı en çok değiştiren soru (§6/2)** |
| 11 | **Yanıt yönlendirme** (tek gelen kutusu, günlük özet) | Dersin kapsamı bilinmiyor | Yanıtların nereye düştüğü sitede yazmıyor | **AÇIK SORU (§6/6)** |

**Tablonun tek cümlelik özeti:** Kampüs dersinin *kurmayı öğrettiği* şeyin çekirdeği (1, 3, 4, 5) Recla''da
**hazır**; dersin *öğretmediği* iki şey (7, 8) Recla''da **fazladan var**; teklifin Türkiye''de yasal olması
için gereken iki şey (9, 10) **ne derste ne Recla''da** — bunlar hâlâ elle kurulacak ve hâlâ maliyet.

---', 'procedure', 'legal', '2',
   8, 768, 'ba8f38c456419059f7754a3561224c066a55a2140a18b28de4f0ff36079d16d8'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'ornekler/URUNLER-CALISMA-DOSYASI.md', '§3.1',
   '3.1 Mekanizma mı? — HAYIR.', 'Motor `01` §2.4, birebir:
> "Mekanizma senin ''nasıl''ın. Teknoloji, araçlar, AI ajanları, otomasyonlar veya LLM''ler **değil**."
> "A decision maker does not buy the tool chain. They buy a simple process that sounds inevitable."

Recla bir araçtır. Dolayısıyla **mekanizma cümlesine giremez.** Mekanizma V1''de neyse V2''de de odur:
*"hedef listeyi çıkarıyoruz, ilk teması sizin adınıza kuruyoruz, sadece dönenleri önünüze koyuyoruz."*

**Doğru konumu: mekanizmanın MOTORU.** Mekanizmanın üç fiilini (bul / temas kur / yönlendir) fiilen icra
eden şey. Alıcının önünde adı geçmez; ekranda görünür (§5 demo kuralı).', 'text', 'meta', '3.1',
   0, 170, 'bab13ca255667ffd45772077e5919ae7abc292c13514fa57721170fd4e0f0701'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'ornekler/URUNLER-CALISMA-DOSYASI.md', '§3.2',
   '3.2 Kanıt mı? — KISMEN, ve ancak bir türü için.', 'Motor `01` §2.6 açık: **proof inşa dersi bu iki dosyada yok**, sayı yok, yöntem yok, "uydurma" diyor.
Uydurulmuş bir proof-proxy prosedürü buraya da yazılmayacak. Ama iki kanıt türünü ayırmak motorun
kendi diliyle mümkün:

| Kanıt türü | Recla veriyor mu | Neden |
|---|---|---|
| **Çalışırlık kanıtı** ("bu şey gerçekten var ve çalışıyor") | **EVET** | Canlı demo, alıcının kendi ilinde, görüşmenin içinde. Motor `01` §1.3 zincirin 2. halkası: `[KANIT]` *"prototypes create belief"* |
| **Sonuç kanıtı** ("bu şey şu kadar yanıt/randevu/sözleşme üretti") | **HAYIR** | Ne sitede referans var, ne dışarıda bağımsız kayıt. Yanıt oranı **araştırılmadı ve taahhüt edilmiyor** |

Bu ayrım korunmazsa demo, olmayan bir sonuç kanıtı gibi sunulmuş olur — bu bir uydurmadır.', 'procedure', 'call', '3.2',
   1, 213, 'd65a58af6fd5ce30ba13f633a162a3e053e433694e35a19b7c630b055f181b7f'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'ornekler/URUNLER-CALISMA-DOSYASI.md', '§3.3',
   '3.3 Ürün mü? — Sadece A yolunda.', '- **A yolu** (abonelik satmak): Recla **satılan şeyin kendisidir**.
- **B yolu** ("sizin yerinize çalıştırıyorum"): Recla **satılan şey değil, tedarik kalemidir** —
  aylık 901 TL, teslimatçının operating cost''una girer (bkz. TEKLIF-V2-RECLA §6.1).', 'text', 'offer', '3.3',
   0, 69, '93978a65c653b91eb7b1ad4737dd55822ded6bca9c7c01f2c43b00a995def9da'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'ornekler/URUNLER-CALISMA-DOSYASI.md', '§3.4',
   '3.4 Üçü birden olabilir mi? — Evet, ama aynı alıcının önünde aynı anda DEĞİL.', 'Recla üç rolü de oynayabilir. Yasak olan, **tek görüşmede ikisini birden öne sürmek:**

- Motor `01` §2.1: *"Offers don''t get bought by companies, they get bought by a buyer."* — **tek alıcı.**
- Motor `01` §2.3: *"one outcome for one buyer solving one expensive problem."* — **tek sonuç.**
- Motor `01` §2.8 OF-2: teklifin **tam dört** bileşeni var; fiyat bunlardan biri.

**Somut çöküş senaryosu:** Aynı görüşmede hem "sonucu satın alın (45.000 TL)" hem "aracı da alabilirsiniz
($19/ay)" denirse, alıcının kafasındaki fiyat çapası **$19''a** kayar ve 45.000 TL''lik kalem savunulacak bir
sayıya dönüşür. Motor `01` §2.7 PG-3: *"You''re not defending a number."* — savunma başladığı an çerçeve
gitmiştir.

**Kural:** Bir görüşmede Recla ya ürün olarak satılır, ya mekanizmanın motoru olarak görünür. İkisi bir arada
değil. (Alıcı kendisi sorarsa dürüst cevap verilir — bkz. §4.4.)

---', 'gate', 'offer', '3.4',
   0, 246, 'd1817493c5d67a8ee636b9fa9b1bd6645c6a195656b2b1bdd0de8b9fde57cd24'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'ornekler/URUNLER-CALISMA-DOSYASI.md', '§4.1',
   '4.1 Karşılaştırma tablosu', '| Boyut | **A) Abonelik ($19–79/ay)** | **B) "Sizin yerinize çalıştırıyorum" (yüksek bilet)** |
|---|---|---|
| Satılan şey | Yazılıma erişim | **Sonuç** — haftalık doğrulanmış ilk temas + yönlendirilen yanıt |
| Alıcı | "esnaf" — geniş, tanımsız kitle | Tek kişi: tek il yetki belgeli OSGB''nin kurucu ortağı (TEKLIF-V1 §1) |
| Birim gelir | 901 – 3.746 TL/ay | **45.000 TL kurulum + 14.000 TL/ay** (V2 §12) |
| Aynı geliri üretmek için gereken müşteri | 14.000 TL/ay için **~16 Pro** veya **~4 Business** abone | **1** |
| Satış eforu | Düşük/müşteri başına, ama **çok sayıda** gerekiyor | Yüksek/müşteri başına, **az sayıda** gerekiyor |
| Onay kuyruğunu kim işletiyor | Müşteri (kendi zamanı) | **Sen** (aylık 8 saat — V2 §6.1''de fiyatlı) |
| Kanıt ihtiyacı | Ürün ekranı yeterli olabilir | Sonuç kanıtı gerekiyor — **bugün yok** |
| Ölçeklenme sınırı | Sunucu/destek | **Senin saatin** — onay kuyruğu insan darboğazı |
| Yasal sorumluluk (TR) | Kullanıcıda (İYS/KVKK ona ait) | **Paylaşılıyor** — sözleşmede rol ayrımı şart (V2 §9) |
| Nakit akışı | Küçük, aylık, gecikmeli | Büyük, peşin ağırlıklı |
| Bugünkü hazırlık durumu | **v1 pilot** — Classic/Pro test kullanıcılarına açık | Motorla kurulmuş teklif hazır (V2), müşteri yok |', 'procedure', 'legal', '4.1',
   0, 344, '2f0faf8c479369c802399871292c853413f301459a350b9ca8d7a08448ca39b1'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'ornekler/URUNLER-CALISMA-DOSYASI.md', '§4.2',
   '4.2 Motor kurallarına göre hangisi — B', 'Motorun ilgili kuralları tek tek, gerekçeyle:

| # | Motor kuralı (birebir) | A''ya ne diyor | B''ye ne diyor |
|---|---|---|---|
| 1 | `01` §1.1 `[KANIT]` **"Outcome first, tools second always."** | A''da satılan şey **araçtır**; sıra yapısal olarak ters | B''de satılan şey sonuç. **Uyumlu** |
| 2 | `01` §1.1 `[KANIT]` *"when you show up talking about agents, GPT, automations, integrations and workflows, you''re speaking a language that does not map to their world. It creates confusion and confusion kills sales."* | A''yı satmak, **ürünün kendisini anlatmayı zorunlu kılar** — yasaklanan dilin ta kendisi | B''de ürün adı hiç geçmez. **Uyumlu** |
| 3 | `01` §1.2 `[KANIT]` *"They don''t need AI, they need relief. Your job is to package relief as an outcome."* | A rahatlama değil **erişim** satar | B rahatlama satar. **Uyumlu** |
| 4 | `01` §1.2 `[KANIT]` ölçek notu: B2B''de para **"chunk"lar hâlinde** hareket eder; ders tüketiciyi küçük tutara ikna etmeye çalışmıyor | A tam olarak "küçük tutar × çok kişi" | B chunk. **Uyumlu** |
| 5 | `01` §2.3 `[KANIT]` *"If you''re thinking that this could work for lots of people, that''s a signal that you''re doing it wrong."* | A''nın **ekonomisi** "birçok kişiye uyar"a dayanır — motorun ret sinyalinin tanımı | B tek alıcıya daraltılmış. **Uyumlu** |
| 6 | `01` §2.7 **PG-2** `[KANIT]` taban = operating cost × 3 | 901 TL/ay abonelikte müşteri başına **1 saatlik** onboarding bile 385 TL maliyet demek → ×3 = 1.155 TL > 901 TL → **taban ihlali.** A ancak insan teması ~sıfırsa taban tutar | 45.000 > 39.504 ve 14.000 > 12.939. **Uyumlu** |
| 7 | `01` §2.8 **OF-1** `[KANIT]` *"An offer is a promise of an outcome."* · *"buyers do not buy effort. They buy relief, certainty, a result."* | Abonelik bir **erişim listesi**, sonuç vaadi değil | B sonuç vaadi. **Uyumlu** |
| 8 | `01` §2.7 **PG-4** `[KANIT]` fiyat 4 yükselticiyle artar: hız, risk üstlenme, kapsam, kesinlik | A''da yükseltici yok — kademeler **ürün özelliğine** bağlı, sonuç ağırlığına değil | B''de dördü de kullanılabilir. **Uyumlu** |

**KARAR: B — "Sizin yerinize çalıştırıyorum". Sekiz kuralın sekizi B''yi işaret ediyor.**
Belirleyici olan tek kural, 5 ile 6''nın birleşimidir: motor teklifi **tek alıcıya daraltmayı** ve fiyatı
**operating cost × 3''ün altına indirmemeyi** aynı anda emrediyor; abonelik modeli ikisini birden ihlal
ediyor.', 'gate', 'offer', '4.2',
   8, 652, 'efd36887d980f1e86733ba2613dc33fd6d3061097ed4aabe48c53642920b2777');

insert into skill_chunks (version_id, doc, section, heading, body, kind, engine, step, evidence_count, token_estimate, sha256)
values ((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'ornekler/URUNLER-CALISMA-DOSYASI.md', '§4.3',
   '4.3 ⚠️ MOTORLA ÇELİŞKİ — açıkça yazılıyor', '**Bu, "A kötü bir iştir" demek DEĞİLDİR.** Motor `01`+`02`, hizmet/danışmanlık teklifi kurma motorudur;
ürün-liderli (self-serve SaaS) büyümenin prosedürünü **içermiyor** — `01` §4.2''de motora girmeyenler
listesi bunu doğruluyor. A yolu, elimizdeki motorun **kapsamı dışındadır**; motor A''yı reddetmiyor,
A hakkında **konuşmuyor**.

**Doğru ifade:** *Elimizdeki motor çalıştırıldığında çıkan cevap B''dir. A''nın değerlendirilmesi için
elimizde olmayan bir motor gerekir.*', 'procedure', 'offer', '4.3',
   0, 131, 'cdf536acf2e51918aac05c7014bfec6c6a70a506b7e44a453492cb9e75665496'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'ornekler/URUNLER-CALISMA-DOSYASI.md', '§4.4',
   '4.4 A ve B birlikte nasıl yaşar — üç kural', '1. **A, B''nin kanıt hattıdır.** v1 pilot kullanıcıları ölçülür (kaç lead, kaç onay, kaç gönderim, kaç yanıt).
   Bu sayılar B''nin bugün sahip olmadığı **sonuç kanıtını** üretir. Motor `02` §8.2 de-risk mantığının
   ücretsiz olmayan versiyonu budur.
2. **Fiyat çapası ayrı tutulur.** B görüşmesinde $19 rakamı **ilk ağızdan telaffuz edilmez** (motor `01`
   §3.2: 15 saniyelik versiyonda fiyat yok; fiyat kendi sırasında gelir).
3. **Alıcı bulursa dürüst cevap.** recla.app halka açık ve fiyatı yazılı. Alıcı bunu bulacaktır.
   Motor `02` §7.3''ün sakin baskınlık hattı — hazır cevap TEKLIF-V2-RECLA §8.4''e **yazıldı**:
   > "Evet, aracı 19 dolara siz de alabilirsiniz. Aracı satmıyorum. Hedef sorgunuzu kurmayı, mesajınızı
   > yasal zorunluluklara uygun yazmayı, gönderim öncesi ret kontrolünü yapmayı, her hafta kuyruğu
   > işletmeyi ve size sayıyla rapor vermeyi satıyorum. Bunları kendiniz yapacaksanız araç zaten yeter —
   > ve o zaman ben doğru adam değilim."

---', 'procedure', 'offer', '4.4',
   0, 271, 'd71f085d3874813537894b40a6457aeac46d87f745f6c99cbc5f63dcc7b2e5cb'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'ornekler/URUNLER-CALISMA-DOSYASI.md', '§5',
   '5. RECLA''NIN KANIT (PROOF) DEĞERİ', '**Problem (TEKLIF-V1 §7 ve §10 Risk-11):** Bu hizmette referans müşteri yok. Motor `01` §2.6 kanıt inşa
dersi vermiyor; V1 bu bölümü bilinçli **boş bırakmış** ve yerine motorun yedeklerini koymuştu.

**Recla''nın kapattığı ve kapatmadığı kısım:**

| V1''in kanıt açığı | Recla ne yapıyor | Kalan açık |
|---|---|---|
| "Bu sistem gerçekten var mı, yoksa slayt mı?" | **Canlı demo** — alıcının ili, alıcının hedef segmenti, görüşmenin içinde, 3 dakikada (V2 §13) | Yok — bu kısım kapandı |
| "Kurabilir misin?" | **Zaten kurulmuş.** Kurulum riski satıcıdan alıcıya değil, ortadan kalkıyor | Yok |
| "Mesajlar kontrolümden çıkar mı?" | **Onay kuyruğu ekranda gösterilir**; bir mesaj görüşme sırasında reddedilir | Yok — itiraz demo ile ölür |
| **"Kaç yanıt geliyor?"** | **HİÇBİR ŞEY.** Site referans, yorum, vaka çalışması içermiyor; dışarıda bağımsız kayıt yok | **AÇIK — ve kapatılamaz** |
| "Kim kullanıyor?" | v1 pilot; kullanıcı sayısı **araştırılmadı**, sitede yazmıyor | **AÇIK** |

**Üç meşru kanıt hamlesi — hepsi bugün yapılabilir, hiçbiri uydurma değil:**

1. **Canlı demo** (V2 §13). Zincir kuralı `01` §1.3 `[KANIT]`: *"prototypes create belief"* — ve ilerleme
   testi: demo, outreach→satış yönünde hareket ettiriyorsa kazanç, sadece ilgi çekiyorsa gürültü.
2. **Ekran kaydı** — demo canlıda patlarsa yedek (API hatası, boş sonuç). Önceden alınır, **kurgulanmaz**;
   gösterilen sayı ekranda ne çıktıysa odur.
3. **Kendi üzerinde çalıştırılmış sonuç — en güçlüsü.** Elde hazır bir hedef listesi var:
   `/home/claude/leads/ISTANBUL-OSGB-LISTE.md` → **238 fiilen gönderilebilir İstanbul OSGB kaydı.**
   Recla bu liste üzerinde çalıştırılır ve çıkan sayılar (gönderim / yanıt / görüşme) raporlanır.
   Bu, satıcının **kendi ilacını kendi üzerinde** kullandığının kanıtıdır ve tek bir müşteri gerektirmez.

> **Sınır — bu cümle korunacak:** Canlı demo *çalışırlık* kanıtıdır, *sonuç* kanıtı değildir.
> "Şu kadar yanıt alıyor" cümlesi, ölçülmüş bir sayı olmadan **kurulmayacak.** Motor `01` §4.3:
> yanıt/dönüşüm oranlarında **ders sayı vermiyor** — buraya sayı uydurulmaz.

---', 'procedure', 'offer', '5',
   1, 580, '9d74eb9f260599a06ec30e72d8e90c5e7d235c185fb8126b8427bb48bddc0200'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'ornekler/URUNLER-CALISMA-DOSYASI.md', '§6',
   '6. AÇIK SORULAR — kullanıcıya sorulacaklar', 'Sıralama, **teklifi ve fiyatı değiştirme gücüne** göre. İlk beşi cevaplanmadan V2 fiyatı geçicidir.

| # | Soru | Neden kritik — teklifin neresini kırıyor |
|---|---|---|
| **1** | **Recla''ya İYS (ret) kontrolü ve zorunlu ileti alanları (MERSİS, unvan, konu satırında nitelik ibaresi, ret bağlantısı) eklenebilir mi? Bugün yok — elle mi yapılacak?** | **Yasal kapı.** Yönetmelik m.6/6 pazarlıksız. Elle yapılacaksa aylık 8 saatlik operasyon kalemi doğru; entegre edilebilirse aylık maliyet ve dolayısıyla **aylık fiyat tabanı düşer** |
| **2** | **Gönderim yalnızca TEK bağlı Gmail''den mi? Çoklu kutu, ayrı gönderim alan adı, ısıtma destekleniyor mu?** | **Fiyatı en çok oynatan soru.** Desteklenmiyorsa 250 temas/hafta tek kutudan ~50/gün demektir ve ısıtma altyapısı (Instantly + 3 ek kutu + 2 alan adı) geri gelir → operating cost 13.168 → **20.110 TL**, taban 39.504 → **60.330 TL** (V2 §11 "R2 sapması") |
| **3** | **Bir hesapla kaç müşteri yönetilebilir? Ajans/çok müşteri modu var mı — yoksa her müşteri için ayrı Recla hesabı mı?** | Ölçeklenme ve maliyet. Müşteri başına ayrı hesapsa 901 TL/ay/müşteri doğru; tek hesapta N müşteri olabiliyorsa birim maliyet düşer |
| **4** | **Lead''in e-posta adresi nereden geliyor? Google Places e-posta vermez — site taraması var mı? Bulunma oranı nedir?** | V1 Risk-1 hâlâ açık: e-posta bulunabilirlik oranı bilinmiyor → **250/hafta hedefi bu sayıya bağlı** |
| **5** | **Müşterinin kendi Gmail''i mi bağlanıyor, senin hesabın mı? Recla (PCS) bu akışta veri işleyen mi?** | KVKK. Müşterinin posta kutusuna üçüncü taraf erişimi = **alt-işleyen** ilişkisi; sözleşmede bildirim ve rol ayrımı gerekir. Hukukçu incelemesi **alınmadı** |
| 6 | Yanıtlar nereye düşüyor — Recla içinde bir gelen kutusu var mı, yoksa Gmail''de mi kalıyor? Bildirim/özet var mı? | Teklifin DAHİL-5 kalemi ("dönen her yanıt tek gelen kutusuna + günlük özet") bunu varsayıyor |
| 7 | Takip dizisi kaç adım, aralıkları ayarlanabiliyor mu, yanıt gelince duruyor mu? | DAHİL-2 kalemi ("1 açılış + 2 takip") bunu varsayıyor |
| 8 | `Rapor` ekranında tam olarak hangi metrikler var? Gönderim / yanıt / dönüşüm sayılabiliyor mu? Dışa aktarılabiliyor mu? | DAHİL-6 (gösterge paneli) ve pilotun **ölçüm taahhüdü** buna dayanıyor |
| 9 | Bastırma (suppression) listesi ve kalıcı "bir daha yazma" işareti var mı? | Ret gelince 3 iş günü içinde durdurma zorunluluğu (m.10) |
| 10 | Günlük/aylık gönderim veya lead kotası var mı? Google Places kotası kimin faturasında? | Hacim taahhüdünün üst sınırı; maliyetin kime ait olduğu |
| 11 | Onay kuyruğunda toplu onay var mı, tek tek mi? Bir mesajı onaylamak kaç saniye sürüyor? | **8 saat/ay operasyon tahmini buna dayanıyor** — tek tek onaysa 250/hafta insan darboğazı olur |
| 12 | Instagram DM ve WhatsApp kanalları Türkiye''de İYS kapsamında nasıl konumlanıyor? | V2''de bu iki kanal **kapsam dışı** bırakıldı çünkü yasal analiz yapılmadı (V1 Risk-10) |
| 13 | Ürün sürekliliği: v1 pilot kapanırsa müşteriye taahhüt edilen hizmet ne olur? Çıkış/veri taşıma yolu var mı? | **Tedarikçi riski.** V1''de altyapı müşteriye devredilebilirdi (self-hosted); V2''de teslim edilen şey ürüne bağımlı |
| 14 | Faturalama: PCS Yazılım mı kesiyor? MERSİS var mı? USD fiyat Türkiye''de nasıl tahsil ediliyor? | Kendi ticari iletilerinde MERSİS zorunlu (m.8/2); ayrıca müşteriye maliyet kalemi olarak gösterilecekse fatura gerekir |
| 15 | Pilot kapasitesi: şu an kaç eşzamanlı kullanıcı taşıyor? Ölçek testi yapıldı mı? | Aynı anda 3–5 OSGB müşterisi alınırsa sistem taşır mı |
| 16 | Sözleşmesel taahhüt verilebilir mi — uptime, veri saklama, yedekleme? | Müşteriye "kesinlik" (PG-4/4) satılacaksa arkasında bir taahhüt olmalı |

---', 'procedure', 'legal', '6',
   0, 1020, '8247e8a77176e1d92fb42ba349daa919e59bbd0774943071716394a2146f1b67'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'ornekler/URUNLER-CALISMA-DOSYASI.md', '§7',
   '7. BU DOSYADAN ÇIKAN İŞ LİSTESİ', '| # | İş | Neden | Kim |
|---|---|---|---|
| 1 | §6''daki **ilk 5 soruyu** cevapla | V2 fiyatı bunlar cevaplanmadan geçicidir | Yusuf |
| 2 | Recla''yı `/home/claude/leads/ISTANBUL-OSGB-LISTE.md` üzerinde çalıştır (238 kayıt) | Tek meşru sonuç kanıtı hattı (§5/3) — **önce İYS kaydı ve ret kontrolü** | Yusuf |
| 3 | Demo provası: alıcının ilinde bir kez önceden çalıştır + ekran kaydı al | Canlı demo patlarsa yedek (§5/2) | Yusuf |
| 4 | Recla''nın kendi ticari iletileri için MERSİS + unvan + ret bağlantısı kontrolü | Kendi ürünü m.8''e uymuyorsa müşteriye uyum satılamaz | Yusuf |
| 5 | Alt-işleyen (sub-processor) ve rol ayrımı için hukukçu incelemesi | V1 Risk-8 kapanmadı, V2''de büyüdü | Hukukçu |

---

**İLGİLİ DOSYALAR**
- `/home/claude/teklif/TEKLIF-V2-RECLA.md` — bu dosyadan çıkan B yolunun tam teklifi
- `/home/claude/teklif/TEKLIF-V1.md` — Recla''sız, sıfırdan kurulum versiyonu
- `/home/claude/motor/01-teklif-motoru.md` — motor (değiştirilmedi)
- `/home/claude/leads/ISTANBUL-OSGB-LISTE.md` — 238 gönderilebilir kayıt (kanıt hattının girdisi)', 'procedure', 'legal', '7',
   0, 294, 'a9c5f23badd5d69c628f2cce6b849cebc36257d016a7cc732d274b9378cd13e6'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/01-teklif-motoru.md', '§0',
   '0. BU MOTOR NE ZAMAN ÇALIŞIR', 'Aşağıdakilerden **herhangi biri** doğruysa motoru baştan çalıştır. Bunlar dersteki teşhis ifadelerinden türetilmiş tetikleyicilerdir.

| # | Tetikleyici durum | Nereye git |
|---|---|---|
| 0.1 | Fiyatı söylerken duraksıyorsun / rahatsız hissediyorsun | **Bölüm 2.7** (Pricing Gravity) — ama önce 2.1–2.5, çünkü ders kök nedeni teklif olarak gösteriyor |
| 0.2 | Satış görüşmesi "ısrarcı / manipülatif" hissettiriyor | **Bölüm 2.0** teşhis kapısı |
| 0.3 | Outreach "rastgele" hissettiriyor, cevap gelmiyor | **Bölüm 2.0** → sonra 2.1–2.8 |
| 0.4 | Ne sattığını tek nefeste anlatamıyorsun | **Bölüm 3** (15 saniye testi) |
| 0.5 | Elinde bir araç/otomasyon var ama alıcı yok | **Bölüm 1.1** (Outcome first) + **2.1** |
| 0.6 | "Bu birçok kişiye uyar" diye düşünüyorsun | **Bölüm 2.8 / kural OF-2** — bu bir hata sinyalidir |
| 0.7 | İş kapsamı büyüyor, bitmeyen revizyon var | **Bölüm 2.5** (Scope Boundaries) |
| 0.8 | Pazarlık/indirim baskısı geldi | **Bölüm 2.7 / kural PG-3 + PG-5** |
| 0.9 | Networking/spontane ortamda ne dediğini bilmiyorsun | **Bölüm 3** |

**Motorun tek çıkış ürünü** — ders bunu üç somut çıktı olarak sayıyor: `[KANIT]` · ders `uc2OeGUL` Reeeaaaal Badman
> "a price you can say confidently without flinching, a one-page offer that actually makes sense to buyers and a 15-second explanation that you can deliver under pressure"

Yani motoru çalıştırdıktan sonra elinde şunlar olacak: (1) duraksamadan söyleyebildiğin bir fiyat, (2) tek sayfalık teklif, (3) baskı altında söylenebilen 15 saniyelik versiyon. Bu üçü yoksa motor bitmemiştir.

---', 'procedure', 'offer', '0',
   1, 436, '8710514aca21abbf7eb704126cb9441c41a914e442e4f9881d98446e76da61eb'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/01-teklif-motoru.md', '§1.1',
   '1.1 ÇIKTI FİLTRESİ — "Sonuç yoksa satış yok" [KANIT] · ders: BjdAwbAU Outcomes > Tools', '**Durum:** Bir sistem/otomasyon/hizmet fikrin var ve satmayı düşünüyorsun.

**Yap:** Fikri şu dört kutudan birine yerleştirmeye çalış. Ders bu dördü kapalı bir liste olarak veriyor:

| Kutu | Alıcının kafasındaki karşılığı `[KANIT]` |
|---|---|
| **Time saved** (zaman kazandırma) | "your team stops drowning" |
| **Cost reduced** (maliyet düşürme) | "we remove waste" |
| **Revenue increased** (gelir artırma) | "more money. The same traffic." |
| **Risk removed** (risk kaldırma) | "we stop leaks before they cost you" |

**Eğer dört kutunun hiçbirine girmiyorsa → DUR, teklif yok.**
> "If you can''t attach your system to one of those, you don''t have an offer, you have a toy."

**Karar kuralı (her fikirde çalıştır):**
> "If it doesn''t create an outcome, it doesn''t matter."

Yani: havalı otomasyon → önemsiz. Güzel sistem → önemsiz. Şık workflow → önemsiz. Test tek: bu dört kutudan birini üretiyor mu?

**Sıra kuralı — asla ters çevirme:**
> "Outcome first, tools second always."

Ders bunu şöyle formüle ediyor: iş "yapay zekâ inşa etmek" değil, "bir sonuç bul, sonra onun etrafına yapay zekâ inşa et."

**Dil kuralı `[KANIT]`:** Alıcının önünde araç/teknoloji dili kullanma.
> "when you show up talking about agents, GPT, automations, integrations and workflows, you''re speaking a language that does not map to their world. It creates confusion and confusion kills sales."

**Neden işe yarıyor `[KANIT]`:** Muhatabın terfi kriteri teknoloji değil.
> "They do not get promoted for using AI. They get promoted for increasing sales, lowering workload, reducing mistakes and improving performance."

**Kapanış çerçevesi (üç parçalı, ezberle) `[KANIT]`:**
> "here''s what you''re losing, here''s what we can fix and here''s the outcome."

Türkçesi: kaybettiğin şu → düzeltebileceğimiz şu → çıkan sonuç şu. Üç parça, bu sırayla.

---', 'procedure', 'offer', '1.1',
   4, 509, '75e9570e5a8668904f9c9345673de11dd96d552a0a12b12b96f8bcd81e895dd5'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/01-teklif-motoru.md', '§1.2',
   '1.2 ÜÇ KOŞUL KAPISI — para neden gelmiyor [KANIT] · ders: ivAdwJYz $0 to $100k', '**Durum:** Çalışıyorsun ama gelir yok, sebebini bilmiyorsun.

**Yap:** Üç koşulu tek tek evet/hayır işaretle. Ders bunu mekanik bir sonuç olarak tanımlıyor, üçü birden gerekiyor:
1. Pipeline (hedef listesi) var mı?
2. Satılabilir bir `<SONUÇ>` var mı?
3. Karar vericiyi dönüştürebiliyor musun?

**Eğer bir tanesi bile "hayır" ise → gelir yok.** Ders üç tipik yarım-kalmışlığı sayıyor `[KANIT]`:
> "They either learn tools with no pipeline, build systems with no selling, or outreach with no offer."

- Araç öğrenip pipeline''ı olmayan → **Bölüm 1.3** zincirinde 1. adıma dön.
- Sistem kurup satmayan → bu motoru çalıştır.
- Offer''sız outreach yapan → bu motoru çalıştır, outreach''i durdur.

**İki tuzak — davranış yasağı `[KANIT]`:**
- **Aşırı inşa (over building):** üretkenmiş gibi hissettirdiği için inşaya saklanmak.
  > "building without a buyer is just procrastination"
  **Kural:** Alıcı belirlenmeden inşa yok. `<ALICI>` boşsa build durur.
- **Nişan almadan hacim sıkmak:**
  > "spraying volume with no aim"
  **Kural:** Teklif kilitlenmeden mesaj atma.

**Satılan şey `[KANIT]`:**
> "They don''t need AI, they need relief. Your job is to package relief as an outcome."

**İşin tek cümlelik tanımı `[KANIT]`:**
> "Money goes to the person who can do one thing. Turn business pain into a decision that is sales."

**Ölçek notu `[KANIT]`:** Ders B2B''de paranın "chunk"lar halinde hareket ettiğini, tüketiciyi küçük tutara ikna etmeye çalışmadığını söylüyor. **Ders bu bölümde hedef fiyat sayısı vermiyor** (fiyat sayısı için Bölüm 2.7''ye bak).

---', 'gate', 'offer', '1.2',
   5, 432, 'dccfa6d4bfada7855e3ba116882248af4936a6220e8852be8b98928541e228d7'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/01-teklif-motoru.md', '§1.3',
   '1.3 ZİNCİR VE İLERLEME TESTİ [KANIT] · ders: qSMgFypg Sales Order', '**Durum:** Bir aktivite yaptın (mesaj attın, cevap aldın, prototip gönderdin) ve bunun "ilerleme" olup olmadığını bilmiyorsun.

**Zincir — 6 halka, ders bu sırayla veriyor:**
1. Lead bulma (işletme + kişi) → 2. Bu lead''lere prototip → 3. Outreach → 4. Satış / karar verici görüşmesi → 5. Ödeme → 6. Teslimat ve retention

**Her halkanın işlevi `[KANIT]`:**
> "leads give you targets, prototypes create belief, outreach earns the conversation, sales converts the decision maker, then payment becomes a consequence and delivery and retention turns one win into a business."

**Yap — her aktiviteden sonra tek soruyu sor `[KANIT]`:**
> "Did this step move me forward in the chain? If it''s yes it''s a win. If not it''s noise."

**Eğer cevap "evet" ise → kazanç, kaydet ve devam. Eğer "hayır" ise → gürültü, bırak.**

**Uygulanmış hâli — dersin verdiği üç örnek `[KANIT]`:**
> "A reply is a win if it moves you from outreach towards sale. A send it over is a win if it moves prototype towards a call. A referral is a win if it routes you to the decision maker."

Dikkat: cevap/ilgi tek başına kazanç değil; **yönü** varsa kazanç.

**Outreach''in tanımı — hedef sapmasını önleyen kural `[KANIT]`:**
> "All outreach exists to earn a decision-maker conversation. Not to get attention, not to get replies, not to build rapport. To earn a conversation with the person who can say yes, no, and here''s the budget."

> "Outreach is not the goal. Outreach is the path. The goal is the decision maker conversation."

**5. adım saplantısı — teşhis `[KANIT]`:** Yeni başlayanlar sadece ödemeye odaklanıp 1–4''ü atlıyor ya da kötü yapıyor. Kural: **ödeme bir başlangıç değil, önceki adımlar doğru yapıldığında ortaya çıkan sonuçtur.** Ödeme gelmiyorsa, ödemeye değil zincirde bir önceki kırık halkaya bak.

**Davranış değişimi `[KANIT]`:**
> "You stop chasing, you start filtering"

**Endgame''i önce öğrenme kuralı `[KANIT]`:** Bitişin neye benzediğini bilmeden outreach yapılırsa dersin saydığı dört hata çıkar: mesajlarda aşırı açıklama, düşük niyetli konuşmaların peşine düşme, yanlış kişilerle konuşma, ilgiyi ilerleme sanma. **Bu yüzden teklif ve karar görüşmesi outreach''ten önce öğretiliyor.**

---', 'procedure', 'offer', '1.3',
   7, 607, 'ece8e8b151555e606763d9000502a6d177c853a2555691efaeb42657ca8a53b9'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/01-teklif-motoru.md', '§1.4',
   '1.4 "SELL ME THIS PEN" — beceri tanımı ve öğrenme sırası [KANIT] · ders: n59XOLgp Sell Me This Pen', '**Durum:** Satışın ne olduğunu tanımlaman gerekiyor.

**Ders dört bileşenli bir beceri tanımı veriyor `[KANIT]`:**
> "Sell me this pen is a test not of your ability to talk, a test of your ability to find what the person actually wants, frame value in their language, make the decision feel logical and move them toward action."

Çalıştırılabilir hâli — her görüşmede sırayla:
1. Kişinin gerçekte ne istediğini **bul** (tahmin etme, çıkar).
2. Değeri **onun dilinde** çerçevele (Bölüm 1.1 dört kutu).
3. Kararı **mantıklı** hissettir.
4. Onu **eyleme** doğru hareket ettir (Bölüm 2.8 "the next step is").

> "Anyone can describe the pen. Only a salesperson can make it necessary."

**Kural:** Ürünü tarif etmek satış değildir. Test: konuşmandan sonra alıcı bunu *gerekli* buluyor mu?

**Öğrenme/uygulama sırası — ders bu sırayı "tek çalışan sıra" olarak veriyor `[KANIT]`:**
1. **Offer Blueprint** — temiz satılan bir teklif. Ders beş "clear" sayıyor:
   > "Clear buyer, clear pain, clear outcome, clear scope, clear proof. No confusion, no jargon, no custom solution for everyone."
   *(Not: "clear proof" burada bileşen olarak sayılıyor ama bu iki dosyada proof inşa dersi yok — Bölüm 4''e bak.)*
2. **Decision Call** — karar verici görüşmesi. Sebep: kazanmanın neye benzediğini bilmezsen yanlış mesaj atar, yanlış kişiyi kovalarsın.
3. **Outreach Engine** — yazılı (e-posta/DM), telefon, IRL. Ders bunu "rastgele spam değil, disiplinli bir sistem" olarak niteliyor.

**Kural:** Sıra atlanmaz. Teklif kilitli değilse 2 ve 3 çalışmaz.

---', 'procedure', 'offer', '1.4',
   2, 428, 'be9f6d2bd911334693518c79e2302e2f7c8dd79526d036ac3d697758cc1a6d74'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/01-teklif-motoru.md', '§2',
   '2. TEKLİF İNŞA PROSEDÜRÜ (Offer Blueprint)', 'Her adım şu formatta: **Sorulacak soru → Kabul kriteri → Reddetme kriteri → Çıktı formatı.**
Bir adım reddedilirse **bir sonraki adıma geçme**, aynı adımı yeniden çalıştır.

---', 'procedure', 'offer', '2',
   0, 50, '24cbdbae93c9f0473ade29c0986361ebbeb2e7a301f4e0a8338cae63d76b0fec'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/01-teklif-motoru.md', '§2.0',
   '2.0 TEŞHİS KAPISI — kök neden her zaman teklif [KANIT] · ders: uc2OeGUL Reeeaaaal Badman', '**Durum:** Outreach, görüşme veya fiyatlama kötü gidiyor ve nerede sorun olduğunu arıyorsun.

**Sorulacak soru:** "Ne sunduğumu ve neden birinin bunu alması gerektiğini net anlatabiliyor muyum?"

**Ders başarısızlığın nedenini eleyerek tanımlıyor `[KANIT]`:**
> "The reason most people fail is not because they can''t run outreach. It''s not because they''re bad on calls. It''s not because they don''t work hard. It''s because they cannot clearly explain what they offer and why anyone should buy it."

**Semptom → kök neden eşlemesi `[KANIT]`:**
> "when the offer is weak, pricing feels uncomfortable, sales feels pushy and manipulative outreach feels random but when your offer is right pricing becomes calm your sales becomes controlled and predictable and the outreach starts working like clockwork"

| Hissettiğin şey | Ders ne diyor | Yapılacak |
|---|---|---|
| Fiyat söylerken rahatsızlık | Teklif zayıf | Bölüm 2.1''e dön |
| Satış ısrarcı/manipülatif hissi | Teklif zayıf | Bölüm 2.1''e dön |
| Outreach rastgele hissi | Teklif zayıf | Bölüm 2.1''e dön |

**Kabul kriteri:** Ne sunduğunu ve neden alınması gerektiğini net anlatabiliyorsan geç.
**Reddetme kriteri:** Anlatamıyorsan — outreach''i, aramaları, fiyat çalışmasını **durdur**, 2.1''den başla.

**Doğru teklifin hissi `[KANIT]`:** fiyatlama sakin (calm), satış kontrollü ve öngörülebilir (controlled and predictable), outreach saat gibi işler (like clockwork). Bu üç his çıktı kalitesi göstergesidir.

**Sayısal iddialar `[KANIT]` — bunlar eşik değil, eğitmenin beyanı:** çoklu 7 ve 8 haneli ölçekleme "under six months"; ekip geliri "18x / 1,700% increase in six months"; öğrenci hedefi olarak "$10,000 a month". **Bunları kendi hedef/eşiğin olarak kullanma; ders bunları operasyonel eşik olarak sunmuyor.**

---', 'gate', 'offer', '2.0',
   4, 493, '840a0d42056ee15a0aec3b8200abbe8c265dcc427bc9a1992b64aa251e7240f5'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/01-teklif-motoru.md', '§2.1',
   '2.1 ADIM 1 — PICK ONE BUYER (Tek Alıcı) [KANIT] · ders: UIW8S9SA Pick One Buyer', '**Sorulacak soru:** "Bu teklifi kim satın alacak — şirket değil, hangi **kişi**?"

**Alıcı tanımı — üç güç, üçü birden olmak zorunda `[KANIT]`:**
1. "Evet" diyebiliyor
2. "Hayır" diyebiliyor
3. Bütçeyi kontrol ediyor

> "Offers don''t get bought by companies, they get bought by a buyer."

**Kabul kriteri:** `<ALICI>` = tek bir rol/kişi ve üç gücün üçüne de sahip.

**Reddetme kriteri:**
- Cevabın bir şirket/sektör adı ise → **reddet**, kişiye in.
- Üç güçten biri eksikse → o kişi alıcı değil. **Karar:** ya bu kişiyi karar vericiye yönlendiren bir yol olarak kullan (Bölüm 1.3: "A referral is a win if it routes you to the decision maker"), ya da bırak.

**Yazma kuralı `[KANIT]`:** İşletmeye değil, o kişiye yazıyorsun.
> "you''re not writing for a business, you''re writing for that person."

**Alıcının umursadığı iki şey `[KANIT]`:** araçları değil, **savunabileceği (justify edebileceği) sonuçları**; ne inşa ettiğini değil, **"evet" derse ne değişeceğini.**

**Çıktı formatı:**
```
<ALICI> = [tek rol/unvan]
  evet diyebilir mi?   evet/hayır
  hayır diyebilir mi?  evet/hayır
  bütçe kontrolü?      evet/hayır
  "evet" derse onun için değişen şey: [tek cümle]
```

**Not `[KANIT]`:** Ders, alıcıyı *bulma* probleminin önceki lead bulma aşamasında zaten çözüldüğünü söylüyor; bu adım bulma değil, **seçme ve sabitleme** adımıdır.

---', 'procedure', 'offer', '2.1',
   4, 373, '4c3bd0a15e757df6c893e7003f11886c654471da60b59918e104c02388324f18'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/01-teklif-motoru.md', '§2.2',
   '2.2 ADIM 2 — CHOOSE ONE PAIN (Tek Acı) [KANIT] · ders: kpOkVpSC Choose One Pain', '**Sorulacak soru:** "`<ALICI>` için maliyeti olan **tek** problem nedir?"

**Acı tanımı — dört maliyet tipi, kapalı liste `[KANIT]`:**
> "A real business pain has a cost. It either costs time, money, risk or reputation. If you cannot point to one of those costs, you don''t have a pain. You have an opinion."

| Maliyet tipi | Dersteki örnek acılar `[KANIT]` | Alıcının kendi cümlesi `[KANIT]` |
|---|---|---|
| **Time** | lead''lere yeterince hızlı dönülmemesi; admin işin üretken saatleri yemesi; personelin bilgi kovalaması; manuel ve tekrar eden süreçler | "we''re drowning we can''t keep up" |
| **Money** | kaçan lead = kaçan gelir; yavaş yanıt = kaybedilen anlaşma; manuel iş için yüksek işgücü maliyeti; kötü dönüşüm yüzünden boşa giden reklam harcaması | "we''re leaking money" |
| **Risk** | uyum/compliance sorunları; veri karmaşası; tutarsız müşteri yönetimi; iade/itiraz/chargeback''e yol açan hatalar | "one mistake could cost us" |
| **Reputation** | yavaş yanıtın amatör göstermesi; bozuk site deneyiminin güveni düşürmesi; tutarsız takibin rahatsız etmesi; kötü devirlerin olumsuz yorum üretmesi | "people don''t trust us" |

**REDDETME FİLTRESİ — 90 GÜN TESTİ (dersin verdiği tek acı eşiği) `[KANIT]`:**
> "If this pain continues for 90 days, what does it cost them? If you can''t answer that in plain English, it''s not the pain. Pick another."

**Karar:** Bu acı **90 gün** sürerse maliyeti ne? Sade bir dille cevaplayabiliyorsan → kabul. Cevaplayamıyorsan → **başka acı seç**, devam etme.

**Yasak kelime kuralı `[KANIT]`:** "verimsizlik", "daha iyi olabilir", "otomasyona ihtiyaçları var" gibi ifadeler acı değil.
> "That''s not a pain. That''s a consultant word."

**Niş kuralı `[KANIT]`:** Gerçek acıyı niş bilgisi olmadan bulamazsın — her nişin farklı iş akışı, darboğazı, standardı, satış döngüsü ve müşteri beklentisi var.
> "AI for businesses fails but AI for a niche works"

**Farkındalık döngüsü `[KANIT]`:** Güncel AI farkındalık döngüsü işletmelerin şu an neye hazır olduğunu söyler; kullan — ama daha derin ilke şudur: ne satarsan sat, **kaldırdığın acıyı ve o acının maliyetini adlandırabilmelisin.** Bunu yapabilmen "AI''cı"yı problem çözücüye dönüştürür.

**Kabul kriteri:** Tek acı + dört maliyet tipinden en az birine bağlı + 90 günlük maliyeti sade dille söylenebiliyor.
**Reddetme kriteri:** Birden fazla acı; maliyeti isimlendirilemeyen acı; danışman jargonu.

**Çıktı formatı:**
```
<ACI> = [tek cümle, gözle görülür sonucu olan]
maliyet tipi: time / money / risk / reputation  (en az biri)
90 gün sürerse maliyeti: [sade dille, tek cümle]
alıcının kendi ifadesi: "..." (yukarıdaki dört çeviriden biri)
```

---', 'gate', 'offer', '2.2',
   7, 734, '45fed2d705320641cfcc0a20afd5cfb27da584e8e0266e0024c8295c462b6f70'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/01-teklif-motoru.md', '§2.3',
   '2.3 ADIM 3 — DEFINE THE OUTCOME (Sonucu Tanımla) [HİPOTEZ] · bu isimde ayrı ders bu iki dosyada YOK', '**Uyarı:** İstenen adım listesinde "Define The Outcome" var, ancak `01` ve `02` dosyalarında bu başlıkta bir ders bulunmuyor. Aşağıdaki kriterler iki ayrı dersten çıkarılmıştır; kaynak satırları verilmiştir.

**Kriter kaynakları:**
- `uhgWRc4g` Create The Mechanism, açılış cümlesi `[KANIT]` — sonucun iki zorunlu özelliği:
  > "You now have the pain that costs, the outcome that''s measurable, plus time bound."
  Yani `<SONUÇ>` **ölçülebilir** ve **zaman sınırlı** olmak zorunda.
- `rRE438X3` The Offer `[KANIT]` — sonucun cevapladığı soru:
  > "the outcome answers one question. What is my life or business like after this works?"
- `BjdAwbAU` `[KANIT]` — sonuç, Bölüm 1.1''deki dört kutudan birine düşmek zorunda.

**Sorulacak soru:** "`<ALICI>`, `<ACI>` çözülünce A noktasından B noktasına nasıl geçiyor — ölçülebilir ve zaman sınırlı olarak?"

**Yapı kalıbı `[KANIT]` (ders `rRE438X3`):** "we get you from A to B"
```
"We get <ALICI> to <SONUÇ ÖLÇÜSÜ> [zaman sınırı] without <ALICI''NIN KORKTUĞU BEDEL>."
```

**REDDETME EŞİĞİ — uzunluk testi `[KANIT]`:**
> "If your outcome needs a paragraph, it''s not clear enough."

**REDDETME EŞİĞİ — genişlik testi `[KANIT]`:**
> "If you''re thinking that this could work for lots of people, that''s a signal that you''re doing it wrong."

**Sabit kural `[KANIT]`:** "one outcome for one buyer solving one expensive problem". Genişletirsen netlik ve kesinlik kaybolur, alıcı neden seni seçeceğini anlamaz.

**Kabul kriteri:** ölçülebilir + zaman sınırlı + dört kutudan birinde + tek paragraf değil tek cümle + tek alıcı/tek acı.
**Reddetme kriteri:** paragraf gerekiyorsa; birden fazla alıcı/acıya uyuyorsa; ölçü yoksa; zaman sınırı yoksa.

**Çıktı formatı:**
```
<SONUÇ> = "We get <ALICI> [A durumundan] to [B durumu, ölçülü, zaman sınırlı]"
ölçü birimi: ...        zaman sınırı: ...
düştüğü kutu: time saved / cost reduced / revenue increased / risk removed
```

---', 'procedure', 'offer', '2.3',
   7, 530, 'c9dc7b3e2f6efaec6fdc02fa95bd3e19fdf6c483e503fab6c90770229fbda923'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/01-teklif-motoru.md', '§2.4',
   '2.4 ADIM 4 — CREATE THE MECHANISM (Mekanizmayı Kur) [KANIT] · ders: uhgWRc4g Create The Mechanism', '**Sorulacak soru:** "`<SONUÇ>` **nasıl** oluyor — araç adı kullanmadan, sade süreç olarak?"

**Mekanizma tanımı `[KANIT]`:** Mekanizma senin "nasıl"ın. Teknoloji, araçlar, AI ajanları, otomasyonlar veya LLM''ler değil.
> "A decision maker does not buy the tool chain. They buy a simple process that sounds inevitable."

**Hedef duygu `[KANIT]`:** Alıcı içinden şunu demeli:
> "Yeah, that could work."

**Formül `[KANIT]`:**
```
"we do <SADE SÜREÇ> so that <SONUÇ> happens without <ŞİRKET ACISI / RİSKİ>"
```

**Yanlış mekanizma — dersin verdiği kötü örnek `[KANIT]`:**
> "we deploy an AI agent using an LLM with API integrations to automate your workflows"

Alıcının duyduğu: karmaşıklık, risk, bağımlılık ve "bu kesin bozulur." **Kural: teknik konuşma yok.**

**Doğru mekanizma — dersin verdiği iyi örnek `[KANIT]`:**
> "we capture every inquiry, respond instantly and follow up automatically until they book."

**Kabul kriterleri — üç özellik `[KANIT]`:** tekrarlanabilir (repeatable), anlaşılabilir (understandable), sonuca bağlı (outcome linked).

**Dört B2B mekanizma kategorisi — dersin verdiği hazır kalıplar `[KANIT]`:**

| Kategori | Birebir kalıp |
|---|---|
| Capture, qualify and route | > "we capture leads, qualify them, then route them to the right person with the right context" |
| Respond, follow up and book | > "we respond fast follow up automatically and drive them to a booking" |
| Collect, organize and alert | > "we collect info organize it and alert the team only when action is needed" |
| Standardize, reduce errors and prove compliance | > "we standardize the process reduce mistakes and create a clear audit trail" |

**Dikkat `[KANIT]`:** Bu kalıpların hiçbirinde araç adı ya da "AI" geçmiyor — sadece **ne olduğu** var.

**SENSE CHECK — reddetme testi `[KANIT]`:**
> "If I run this mechanism, does the outcome naturally happen? If the answer isn''t obvious, you need to simplify it."

**Karar:** Cevap apaçık değilse → mekanizmayı **basitleştir**, ekleme yapma.

**En sık yapılan hata `[KANIT]`:** Ölçülebilir sonucu açıkça üretmeyen "havalı" bir mekanizma kurmak.

**Çıktı formatı:**
```
<MEKANİZMA> = "we <fiil 1>, <fiil 2> and <fiil 3> so that <SONUÇ> happens without <RİSK>"
kategori: capture-qualify-route / respond-followup-book / collect-organize-alert / standardize-reduce-prove
araç adı geçiyor mu? hayır (evet ise sil)
sense check: mekanizmayı çalıştırınca sonuç doğal olarak çıkıyor mu? evet/hayır
```

---', 'procedure', 'offer', '2.4',
   10, 680, 'b3f8774a34c8f7374ba3666c0381b56cbefd8cb13294f9038029fcedac0dcd1f'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/01-teklif-motoru.md', '§2.5',
   '2.5 ADIM 5 — SET SCOPE BOUNDARIES (Kapsam Sınırları) [KANIT] · ders: y4NFj4Nv Set Scope Boundaries', '**Sorulacak soru:** "Neyi yapıyorum, neyi yapmıyorum, müşteriden ne alıyorum, ne zaman teslim ediyorum?"

**Neden `[KANIT]`:** İyi bir teklifi yok etmenin en hızlı yolu belirsiz kapsamdır — sonsuz istek, sonsuz revizyon, kayan hedefler, gece paniği.

**ZAMANLAMA KURALI `[KANIT]`:** Sınırlar **para alınmadan önce** konur. Zorlaştırmak için değil, profesyonel olmak için.

**ANA KURAL `[KANIT]`:**
> "if it''s not written, it will be assumed"

**Dört tanım — hepsi zorunlu `[KANIT]`:**

**(1) What''s included** — müşterinin tam olarak ne aldığı. Kısa ve somut.
Dersin verdiği örnek kalemler `[KANIT]`: bir otomatik takip iş akışı; bir rezervasyon sayfası + bir giriş formu; bir gösterge paneli; bir onboarding ve devir oturumu; **yedi (7) gün** lansman sonrası ince ayar.
**Yasak kelimeler `[KANIT]`:** "full automation", "end-to-end AI system" gibi bulanık ifadeler.

**(2) What''s excluded** — scope creep''i durdurur, seni korur. Yazmazsan sonradan sürpriz beklenti olarak geri gelir.
Dersin saydığı yaygın hariç tutmalar `[KANIT]`: web sitesi yeniden tasarımı yok; reklam yönetimi yok; içerik üretimi yok; CRM göçü yok; özel uygulama geliştirme yok; 7/24 destek yok; sınırsız revizyon yok.
**Kural `[KANIT]`:**
> "If it''s not listed and included, it''s not part of the scope."

**(3) Client inputs** — projenin takılmaması için müşterinin sorumluluğu.
Dersin saydığı girdiler `[KANIT]`: e-posta, takvim, CRM, web sitesi erişimi; marka varlıkları; teklif detayları; SSS/politikalar; karar verici müsait değilken konuşulabilecek bir ekip kontağı.
**Operatör seviyesi cümle `[KANIT]`:**
> "timeline starts when inputs are received"

**(4) Delivery timeline** — aşamalı, net takvim.
Dersin verdiği **örnek** yapı `[KANIT]` (bunlar dersin örnek sayıları, evrensel eşik değil):
```
Gün 0–2   : erişim ve kurulum (access and setup)
Gün 3–7   : inşa ve iç test (build and internal test)
Gün 8–10  : müşteri incelemesi ve ince ayar (client review and tweaks)
Gün 11–14 : yayına alma ve devir (go live and handover)
```
**Etkisi `[KANIT]`:** Teklifi gerçek hissettirir ve iki günde bir gelen "bu ne zaman biter?" sorusunu önler.

**Kabul kriteri:** Dört başlık da yazılı; dahil listesi somut ve kısa; hariç listesi açıkça yazılmış; girdiler müşteriye atanmış; takvim aşamalı.
**Reddetme kriteri:** Herhangi bir başlık boşsa; bulanık kelime varsa; takvim tek bir "yaklaşık X hafta" ise.

**Sonuç `[KANIT]`:** Bu dördü netse teklif **satması, teslim etmesi, fiyatlaması ve elde tutması** daha kolay olur.

**Çıktı formatı:**
```
DAHİL   : 1) ... 2) ... 3) ...            (somut kalemler)
HARİÇ   : 1) ... 2) ... 3) ...            (açık "yok" ifadeleri)
GİRDİLER: 1) ... 2) ...  → "timeline starts when inputs are received"
TAKVİM  : Gün a–b: ... / Gün c–d: ... / Gün e–f: ... / Gün g–h: ...
```

---', 'gate', 'offer', '2.5',
   13, 775, '8a0380fa45af3728e7476681530529e9d062a8a5d45dd5f580edd0ac9a314ac5'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/01-teklif-motoru.md', '§2.6',
   '2.6 ADIM 6 — PROOF STACK / PROOF PROXY [HİPOTEZ] · bu iki dosyada DERS YOK', '**Durum:** İstenen adım listesinde var, ancak `01` ve `02` dosyalarında bu başlıkta ders yok. Elde sadece iki referans var:

- `n59XOLgp` Sell Me This Pen `[KANIT]` — proof, teklifin beş "clear"ından biri olarak sayılıyor:
  > "Clear buyer, clear pain, clear outcome, clear scope, clear proof."
- `X6bW5BcZ` The 15 Second Offer Test `[KANIT]` — proof''un **nereye girmeyeceği** söyleniyor:
  > "no steps no tools no proof stacking no pricing those come in later"

**Buradan çıkan iki çalıştırılabilir kural:**
1. `[KANIT]` **Proof, 15 saniyelik versiyona GİRMEZ.** Proof stacking sonraki aşamaya aittir.
2. `[HİPOTEZ]` Proof, teklifin gerekli bir bileşenidir (beş "clear"dan biri) ama **inşa yöntemi bu iki derste anlatılmıyor.** Proof stack / proof proxy prosedürü için kaynak ders eksik.

**Ders bu konuda hiçbir sayı vermiyor** — kaç referans, kaç vaka çalışması, hangi metrik: **yok.** Uydurma.

**Ne yapmalı:** Proof bölümünü boş bırak ve kaynağı bulunca doldur. Bu arada proof yerine dersin verdiği güven mekanizmalarını kullan: mekanizmanın sadeliği (2.4), yazılı sınırlar (2.5), kontrast cümlesi ve "additive" çerçeveleme (2.8).

---', 'procedure', 'offer', '2.6',
   3, 317, '15104c4b1e1d6192ea1f000d9595aff83533a51c8026736f6b7dd572c6018e6c'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/01-teklif-motoru.md', '§2.7',
   '2.7 ADIM 7 — PRICING GRAVITY (Fiyat Yerçekimi) [KANIT] · ders: FKndB1AL Pricing Gravity', '**Çerçeve `[KANIT]`:**
> "Pricing intuitively is not a math problem. It''s a certainty problem."

**Teşhis — fiyatlama neden bozuluyor `[KANIT]`:** Duygusal fiyatlama; fiyatı söylerken duraksama; pazarlığa dönüşme korkusu; **fiyatı görüşmeden önce değil, görüşme sırasında belirlemek.**
> "Your hesitation transfers, your uncertainty transfers. And once that happens, the frame is gone."

**Fiyatı ne belirler `[KANIT]`:** Başkalarının ücretleri değil, "adil" hissi değil, "evet der mi" tahmini değil.
> "your price is decided by operational reality"', 'procedure', 'offer', '2.7',
   3, 153, 'b53ef0b464169e3e8a1b0577cb5e9d13e8e535b82041b3420434cefb76b104ef'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/01-teklif-motoru.md', '§1',
   'PG-1 · Operating cost''u hesapla [KANIT]', '**Sorulacak soru:** "Bunu **temiz** teslim etmenin bana gerçek maliyeti nedir?"
Kapsam: zamanın, araçların, teslimat eforun, dikkatin. **Kazanmak istediğin miktar değil.**
**Kabul kriteri:** Dürüst ve yazılı bir sayı.
**Reddetme kriteri:** "Ne kazanmak istiyorum" ile başlamak.', 'text', 'offer', '1',
   0, 77, 'e513e235181fded4dbc09d69abbe78c2be47ab35f5e58775a721a49d5eafe022'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/01-teklif-motoru.md', '§2',
   'PG-2 · Price floor = operating cost × 3 [KANIT]', '**Dersin verdiği tek fiyat çarpanı: 3.**
```
<FİYAT TABANI> = <OPERATING COST> × 3
```
**Kural `[KANIT]`:** Bu sayının **asla** altına inilmez. Bu ideal fiyat ya da hedef fiyat değil, **minimum kabul edilebilir fiyat.**
Ders üç yasak gerekçe sayıyor: kibar olmak için değil, deneyim kazanmak için değil, daha hızlı kapatmak için değil.
> "the moment that you violate your own pricing floor you lose authority even if the deal closes"

**Karar:** Teklif tabanın altında mı → **hayır de.** Anlaşma kapansa bile otorite kaybı gerçekleşir.', 'gate', 'offer', '2',
   1, 149, '577aa08c156ee6c82029990cafefabb40ed9ec7ac9b0d1b8eef1b348980daf5d'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/01-teklif-motoru.md', '§3',
   'PG-3 · Walkaway rule''u kur [KANIT]', '**Sorulacak soru — görüşmeden ÖNCE cevaplanacak:** "Alıcı fiyatımı karşılayamazsa ne yapacağım?"
**Cevap sabittir `[KANIT]`:**
> "You disengage calmly. No arguing, no justifying, no defending."

Tartışma yok, gerekçelendirme yok, savunma yok.
**Neden çalışıyor `[KANIT]`:**
> "buyers relax when they feel certainty and they push when they feel need"

**İki sonuçlu karar ağacı `[KANIT]` — sakince geri çekildikten sonra alıcının yüzünde bir değişim olur, iki ihtimalden biri gerçekleşir:**
- **Senin çerçeveye teslim oluyor** → fiyat tabanına geri dönmüş demektir → devam et.
- **Çerçeveni reddediyor** → doğru eşleşme değil → sorun yok, bırak.
Ders bunu iki tarafı da kazançlı ("win-win") bir durum olarak tanımlıyor. **Her iki dalda da fiyat değişmez.**', 'procedure', 'offer', '3',
   3, 210, '52d1c9d48f8169c866932545526c0ed50dc7422ef4f224388c4265ce4a6d2b05'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/01-teklif-motoru.md', '§4',
   'PG-4 · Outcome escalation — fiyat nasıl ARTAR [KANIT]', '**Kural `[KANIT]`:** Fiyat sen daha çok istediğin için artmaz; **sonuç ağırlaştığı için** artar. Sonuçlar tek yönde hareket eder, fiyatı asla düşürmezler.

**Dört yükseltici (price escalators):**

| # | Yükseltici | Ders ne diyor `[KANIT]` |
|---|---|---|
| 1 | **Speed** (hız) | Daha hızlı sonuç = daha yüksek fiyat. Normal teslim penceresi = baz fiyat. Dersin **örnek** kademesi: teslim penceresi 72 saat ise, 48 saat isteniyorsa daha yüksek fiyat; anında/gerçek zamanlı/24 saat isteniyorsa premium fiyat. "speed compresses time and time compression increases the value" · Ayrıca: "those who are actually serious, they will always pay for speed" |
| 2 | **Risk absorbed** (riski üstlenme) | Garantiler, sonuç bazlı taahhütler. "if you take the risk off the buyer the buyer pays more" |
| 3 | **Scope** (kapsam) | Daha fazla sorumluluk = daha yüksek fiyat. Daha çok sisteme dokunma, sonucun daha fazlasını sahiplenme, alıcının eforunu daha çok azaltma. "more scope equals more cognitive load which equals a higher price" |
| 4 | **Certainty** (kesinlik) | Tekrarlanabilir sistemler, kanıtlanmış süreçler, sıkı kontroller, az değişken. "Buyers pay more to remove uncertainty." |

**Uyarı `[KANIT]`:** 72/48/24 saat rakamları dersin **örneğidir**, evrensel eşik değildir. Kendi teslim pencereni yaz, kademeleri ona göre kur.

**Kural `[KANIT]`:**
> "These are what''s called your price escalators. You do not negotiate them. You select them."

Pazarlık konusu değil, **seçim** konusu.', 'procedure', 'offer', '4',
   4, 412, 'adc12aa289a02f0d77e851bc9dd8c86681e0839470fdd722f4e373e62d5d88ba'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/01-teklif-motoru.md', '§5',
   'PG-5 · Aşağı yönlü hareket yasağı [KANIT]', '**Ders dört duygusal gerekçeyi tek tek reddediyor:** kibar oldukları için değil, erken davrandıkları için değil, tereddüt ettikleri için değil, anlaşmayı istediğin için değil.
> "emotional pricing always destroys your authority"

**Tek satırlık karar kuralı `[KANIT]`:**
> "price only moves up when outcomes get heavier and pricing never moves down because of the pressure. If the outcomes stay the same, the price stays the same. If the outcomes increase, price increases. If they can''t meet that, you walk away."

Karar ağacı:
```
Sonuç ağırlığı arttı mı?
  ├─ EVET → fiyat artar
  ├─ HAYIR → fiyat sabit kalır
  └─ Alıcı karşılayamıyor → sakince çekil (PG-3)
```

**Zorunlu yazılı çıktılar `[KANIT]` — ders bunları yazmadan devam edilmemesini söylüyor:**
```
1. <OPERATING COST>  = ...
2. <FİYAT TABANI>    = operating cost × 3 = ...
3. <WALKAWAY RULE>   = "sakince çekilirim; tartışmam, gerekçelendirmem, savunmam"
4. <YÜKSELTİCİLER>   Hız: ... / Risk: ... / Kapsam: ... / Kesinlik: ...
```
> "If you don''t do this now, the next two lessons will not work."

Yani PG çıktıları yazılı değilse **Bölüm 2.8 ve Bölüm 3 çalışmaz.**

**Sonuç durumu `[KANIT]`:** Belirlenmiş bir taban ve net bir çıkış varken duygusal satmayı bırakırsın; fiyatlama sakinleşir, satış öngörülebilir ve kontrollü hâle gelir. "You''re not defending a number. You''re matching the price to the outcome weight."

---', 'procedure', 'offer', '5',
   3, 386, '47a59864a865ea1703cddac35807e8d5f8ec1d909994a87ed3145546c34442e7'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/01-teklif-motoru.md', '§2.8',
   '2.8 ADIM 8 — THE OFFER (Teklifin Kendisi) [KANIT] · ders: rRE438X3 The Offer', '**Kritiklik uyarısı `[KANIT]`:** Bu adım atlanırsa aşağı akıştaki her şey kırılır — outreach çalışmaz, satış görüşmeleri dönüşmez, fiyat rahatsız hissettirir. Sebep yetenek değil, **teklifin belirsizliğidir.**

**Hedef `[KANIT]`:** "We are not building a perfect offer. We are building a sellable one." Mükemmel değil, **satılabilir.** Bugün pazara götürülebilir olmalı.', 'procedure', 'offer', '2.8',
   2, 103, 'f279af19bc0e541509902318d0cc8b205d464232c7ae5b87a1341d2d678078c6');

insert into skill_chunks (version_id, doc, section, heading, body, kind, engine, step, evidence_count, token_estimate, sha256)
values ((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/01-teklif-motoru.md', '§1',
   'OF-1 · Teklif nedir / ne değildir [KANIT]', '**Değildir:** "Reklam yönetirim / site yaparım / AI otomasyonu yaparım" — bu bir görev listesidir.
> "An offer is a promise of an outcome."

> "buyers do not buy effort. They buy relief, certainty, a result."

**Kural:** Teklifin bir fiil listesiyse teklif değildir. Vaat edilen bir sonuç mu var? Yoksa 2.3''e dön.', 'text', 'offer', '1',
   0, 87, '94f85d1d5aed2248aff1e6fbd1777b5da06b740ebdbf3de06aff7c2142a6000c'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/01-teklif-motoru.md', '§2',
   'OF-2 · Dört bileşen — tam olarak dört [KANIT]', '```
1. Outcome (sonuç)
2. Mechanism (mekanizma)
3. Boundaries (sınırlar)
4. Price (fiyat)
```
> "Not five, not six, but four."
> "If these four are clear, you will close deals. If even one is missing, you will struggle."

**Kural:** Dördü de net → devam. Biri eksik → o adıma geri dön (sırasıyla 2.3, 2.4, 2.5, 2.7). Bu dördün dışında hiçbir şey teklifin parçası değildir.', 'procedure', 'offer', '2',
   0, 104, '85a384d5097cb7b2d35a7b039c31971c520423177b9a12426390cfc7400bc8d6'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/01-teklif-motoru.md', '§3',
   'OF-3 · Yedi parçalı tam teklif iskeleti [KANIT]', 'Ders tam teklifi yedi sıralı parça olarak birleştiriyor. **Sırayı değiştirme.**

| # | Parça | Birebir kalıp (İngilizce orijinal) | Türkçe açıklama |
|---|---|---|---|
| 1 | Outcome | > "We help \<ALICI\> go from \<ACI - önceki durum\> to \<net sonraki durum\> without \<ACI\>" | A''dan B''ye, tek cümle |
| 2 | Mechanism | > "We do this through \<MEKANİZMA\>" | Sade İngilizce süreç, araç adı yok |
| 3 | The way / spine | > "In order to make that happen, we \<X\>, \<Y\> and \<Z\>" | **Üç adım, daha fazlası değil** |
| 4 | Differentiator | > "This works because \<FARK\>" | Neden başkaları başaramazken bu çalışıyor |
| 5 | Boundary — nerede yaşıyor | > "This runs inside / on top of / alongside your existing \<MEVCUT SİSTEM\>" | Mevcut sistemin üstüne oturur |
| 6 | Price anchor | > "Solutions like this typically start at \<FİYAT\> depending on the scope" | Fiyat çapası, aralık olabilir |
| 7 | Execution step | > "The next step is we secure the investment and begin execution" | Yürütmeye geçiş |', 'procedure', 'offer', '3',
   0, 279, '612cee71e2a45c7bb39ff17a08019c0c87025cee88fad7c20dcd86e577c03f54'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/01-teklif-motoru.md', '§4',
   'OF-4 · Bileşen bileşen kabul/ret kriterleri [KANIT]', '**Outcome**
- Soru: "What is my life or business like after this works?" — bu soruya cevap veriyor mu?
- Kalıp: "we get you from A to B"
- **Ret:** paragraf gerekiyorsa net değil. **Ret:** "birçok kişiye uyar" hissi varsa yanlış yapıyorsun.

**Mechanism**
- Kalıp: "we do this through \<MEKANİZMA\>"
- **Ret kuralı `[KANIT]`:** Araçları erken anarsan ilgiyi ya da anlaşılırlığı kaybedersin.
- Kabul hissi: "simple, contained, intentional" — alıcı bunun **kontrol edilebilir bir değişken** olduğunu hissetmeli; bu da onu güvenli kılar.

**The way / spine — ÜÇ ADIM EŞİĞİ `[KANIT]`**
- Kalıp: "in order to get you from A to B, we do X, Y and Z"
- **Eşik: tam 3 adım.** "There''s three steps, no more."
- **Ret `[KANIT]`:** "If you need four, five or six steps, your offer is bloated. And bloated offers never sell."
- Karar: 4+ adım çıktıysa → mekanizmayı sadeleştir (2.4 sense check), adım ekleme.

**Differentiator**
- **Ret listesi `[KANIT]`:** "çok çalışırım", "önemsiyorum", "iyi iletişim kurarım" — bunlar sıradan asgari şartlar (table stakes), farklılaştırıcı değil.
- Kalıp: "this works because \<FARK\>"
- **Kural `[KANIT]`:** Rakiplere ya da müşterinin mevcut personeline saldırmıyorsun; **gerçeği açıklıyorsun.**

**Kontrast cümlesi (netliği keskinleştirme) `[KANIT]`**
- Kalıp: > "Most people try to solve this by \<X, Y, Z\>. We do it differently."
- Neden: kontrast anlayış üretir, anlayış güven üretir.

**Additive çerçeveleme — korkuyu düşüren kural `[KANIT]`**
> "buyers don''t want rebuilds, they want upgrades"
- Kalıplar: "this runs inside your existing \<MEVCUT SİSTEM\>" / "this sits on top of your current \<AKIŞ\>" / "this fixes the broken part without replacing your current system"
- Etki: bir şey *yerine geçmek* yerine *eklenmek* gibi hissettiğinde korku ciddi biçimde düşer.

**Boundaries (teklif içindeki hâli)**
- **Kural `[KANIT]`:** Bunun **ne olduğunu ve ne olmadığını** tanımlıyorsun — ne kadar sürdüğünü değil.
- Kalıp: "This fixes \<DAR PROBLEM\>. It does not rebuild your entire \<GENİŞ SİSTEM\>. Setup takes \<X GÜN\> and runs continuously."
- Gerekçe `[KANIT]`: Net kapsam kızgınlığı ve scope creep''i önler; kızgınlık ve scope creep **retention''ı öldürür.**

**Execution step**
- **Konum kuralı `[KANIT]`:** Bu aşamada görüşme satmıyorsun — görüşme zaten oldu, içindesin. **Yürütme satıyorsun.**
- Kalıp: "The next step is we secure the investment and begin implementation immediately."
- Devam kalıbı: "Once the investment is secured, setup begins and you''ll have this live within \<X GÜN\>; after delivery, we''ll do a walkthrough so your team knows exactly how this works."
- Ton hedefi `[KANIT]`: "Calm and certain."', 'procedure', 'offer', '4',
   11, 738, '944733cb79985fc6a0ddb36c986edf16819ab0e7813769687f3c0f1ac7b1150c'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/01-teklif-motoru.md', '§5',
   'OF-5 · Adım kapısı [KANIT]', '> "If you cannot say your offer like this, you need to fix the offer first."

Teklifini yukarıdaki yedi parçayla **sesli olarak** söyleyemiyorsan Bölüm 3''e geçme; 2.1–2.7 arasında eksik olan adımı bul ve düzelt.

**Çıktı formatı — tek sayfa teklif:**
```
1 SONUÇ      : We help <ALICI> go from <ACI> to <SONUÇ> without <BEDEL>.
2 MEKANİZMA  : We do this through <MEKANİZMA>.
3 OMURGA     : In order to make that happen, we <X>, <Y> and <Z>.       [tam 3]
4 FARK       : This works because <FARK>.
  KONTRAST   : Most people try to solve this by <...>. We do it differently.
5 SINIR      : This runs inside/on top of your existing <MEVCUT SİSTEM>.
               This fixes <DAR PROBLEM>. It does not rebuild <GENİŞ SİSTEM>.
               Setup takes <X GÜN> and runs continuously.
6 FİYAT      : Solutions like this typically start at <FİYAT> depending on the scope.
7 SONRAKİ    : The next step is we secure the investment and begin execution.
```

---', 'procedure', 'offer', '5',
   0, 265, '14b19aa87fa745ccae533497170c11c3964f54278622455fc3395ca6654f33c7'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/01-teklif-motoru.md', '§3',
   '3. TEKLİF DENETİM LİSTESİ — 15 SANİYE TESTİ', '`[KANIT]` · ders: `X6bW5BcZ` The 15 Second Offer Test

**Testin amacı `[KANIT]`:** Teklifi daha iyi söylemek değil, **anladığını kanıtlamak.**
> "if you cannot compress your offer into 15 seconds without losing clarity, you do not own it. You''re just reciting words on a page."

Kurduğu şey: **baskı altında otomatik netlik** (automatic clarity under stress).

**Ne zaman devreye girer `[KANIT]`:** networking etkinlikleri, soğuk aramalar, referanslar, spor salonu sohbetleri, beklenmedik sorular.

**Neden kısa `[KANIT]`:**
> "when time is short, buyers don''t evaluate logic, they evaluate your certainty"

Uzun açıklama = belirsizlik ve kontrol eksikliği sinyali. Kısa açıklama = ustalık ve otorite sinyali. 15 saniyede sakin görünürsen alıcı her yerde sakin olduğunu varsayar.', 'text', 'offer', '3',
   4, 217, 'f348ac00a076f6f764c62a467039e6f2b5531dbac43e7959451fa21b101b4b55'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/01-teklif-motoru.md', '§3.1',
   '3.1 Zorunlu yapı — ezberle, doğaçlama yapma [KANIT]', '> "We help \<WHO\> get \<OUTCOME\>. We do this through \<MECHANISM\>. It works because \<DIFFERENTIATOR\>. The next step is \<NEXT STEP\>."

Türkçesi: kime + hangi sonuç → hangi mekanizma → neden çalışıyor → sonraki adım. Bu sırayla, dört cümle.

**Kural `[KANIT]`:** "if you add words, you''re compensating." — Kelime eklediysen bir eksiği telafi ediyorsun demektir.', 'procedure', 'offer', '3.1',
   1, 102, 'acd0a455a4f29eac3426b5eb20d6e04b92dfb09c5cd65df7672d762f4bd32bd3'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/01-teklif-motoru.md', '§3.2',
   '3.2 İÇERİK DENETİMİ — sadece dört bileşen [KANIT]', '| Var olmalı | Olmamalı |
|---|---|
| ☐ Outcome (sonuç) | ☒ Adımlar (steps) |
| ☐ Mechanism (mekanizma) | ☒ Araç adları (tools) |
| ☐ Differentiator (fark) | ☒ Proof stacking (kanıt yığma) |
| ☐ Next step (sonraki adım) | ☒ Fiyat (pricing) |

> "nothing else no steps no tools no proof stacking no pricing those come in later"

**Karar:** Sağ sütundan biri varsa → **sil.** Bunlar sonraki aşamalara ait.
**Kapsam kuralı `[KANIT]`:** "the purpose of your 15 second opener is to get in the door not the whole house" — kapıdan girmek, evin tamamı değil.', 'procedure', 'offer', '3.2',
   1, 153, 'b3ccdf0087b69659833ad4df208f09e998a46bc21ef81778e2ca0a30f525c49d'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/01-teklif-motoru.md', '§3.3',
   '3.3 TESLİM DENETİMİ — dört koşullu icra testi [KANIT]', 'Ders dört koşulu tek cümlede sayıyor; dördü birden sağlanmalı:

☐ **Ayakta** (while standing)
☐ **Not olmadan** (without notes)
☐ **Konuşmanın ortasında** (in the middle of a conversation)
☐ **Doldurma kelime olmadan** (without filler words)

> "If you cannot deliver your 15-second offer while standing, without notes, in the middle of a conversation, without filler words, you''re going to sound like every other person in the world."

**Karar:** Dördünden biri bile başarısızsa → teklif kilitli değil, **Bölüm 2.8''e dön.**', 'procedure', 'offer', '3.3',
   0, 146, 'c73faa9c34215319aa4e1fd73dab0029b840944ed451c540468bf385a2a5da7a'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/01-teklif-motoru.md', '§3.4',
   '3.4 DUYGU DENETİMİ — kendi üzerinde ölç [KANIT]', '| Hissettiğin | Anlamı | Karar |
|---|---|---|
| Acele (rushed) | Teklif yeterince kilitli değil | 2.8''e dön |
| Gergin (nervous) | Teklif yeterince kilitli değil | 2.8''e dön |
| Hevesli / istekli (eager) | Teklif yeterince kilitli değil | 2.8''e dön |
| **Nötr ve sonuca kayıtsız (neutral and indifferent)** | **Doğru durum** | Devam |

> "indifference is not arrogance, it''s absolute certainty"

Not `[HİPOTEZ]`: "eager" (hevesli) hissi Bölüm 2.7''deki "buyers push when they feel need" ile aynı sinyal ailesinde görünüyor — ihtiyaç sinyali fiyat çerçevesini de bozuyor. Ders bu iki dersi açıkça birbirine bağlamıyor, bağlantı çıkarım.', 'procedure', 'offer', '3.4',
   0, 177, '65da208958264cc34a8e5ce79729d8db12646add3ca61d91138ff42c952a7d56'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/01-teklif-motoru.md', '§3.5',
   '3.5 SÜRE VE DAVET DENETİMİ', '☐ **Süre ≤ 15 saniye** `[KANIT]` — dersin verdiği tek süre eşiği.
☐ **Baskısız devam daveti içeriyor** `[KANIT]` — "each one invites continuation without pressure". Sonraki adım cümlesi bir dayatma değil, devam davetidir. Dersin örneklerindeki kalıplar: "a short call to see if this fits your \<KURULUM\>" / "mapping this to your \<AKIŞ\>" / "deciding if this fits your \<HEDEF\>".', 'procedure', 'offer', '3.5',
   2, 106, '9c11a2072f64305bbd29eea8beead05f37f11c6b73142c48902aae8214a9fc28'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/01-teklif-motoru.md', '§3.6',
   '3.6 STATÜ KURALI [KANIT]', '> "This 15-second version is not optional. This is your default operating state. Long offers are earned. Short offers is what gets you in the door."

15 saniyelik versiyon opsiyonel değil, **varsayılan işletim durumun.** Uzun teklifler hak edilir; kısa teklif kapıyı açar.', 'text', 'offer', '3.6',
   0, 76, '6a0163d8c6cce50420db0e8a6b6ea0e4115e827f78a9718495a7feec6c13a20f'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/01-teklif-motoru.md', '§3.7',
   '3.7 TAM DENETİM ÇİZELGESİ (tek geçişte çalıştır)', '```
A. YAPI
   ☐ "We help <ALICI> get <SONUÇ>."               → var/yok
   ☐ "We do this through <MEKANİZMA>."            → var/yok
   ☐ "It works because <FARK>."                   → var/yok
   ☐ "The next step is <SONRAKİ ADIM>."           → var/yok
   ☐ Sıra bu sırada mı?                           → evet/hayır
B. İÇERİK
   ☐ Adım anlatımı YOK      ☐ Araç adı YOK
   ☐ Kanıt yığma YOK        ☐ Fiyat YOK
C. TESLİM
   ☐ Ayakta  ☐ Notsuz  ☐ Konuşma ortasında  ☐ Doldurma kelime yok
D. DUYGU
   ☐ Nötr ve kayıtsız (acele/gergin/hevesli DEĞİL)
E. SÜRE
   ☐ ≤ 15 saniye
F. DAVET
   ☐ Baskısız devam daveti var

TÜMÜ ☑ → teklif kilitli, outreach''e geçilebilir (Bölüm 1.4 sıra 3).
HERHANGİ BİRİ ☐ → Bölüm 2''ye dön, ilgili adımı yeniden çalıştır.
```

**Zincir bağlantısı `[KANIT]`:** Bölüm 1.3''e göre outreach''in tek işi karar verici görüşmesini kazanmaktır; Bölüm 2.0''a göre teklif zayıfsa outreach rastgele hisseder. Bu yüzden bu denetim geçmeden outreach başlatılmaz.

---', 'gate', 'offer', '3.7',
   1, 270, '72ffdfddd0140e38302b3bddfa333e32c7166a8985f726bf6fea0aaaa2a0160c'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/01-teklif-motoru.md', '§4.1',
   '4.1 İstenen ama transkriptte OLMAYAN adımlar', '| Adım | Durum | Ne biliyoruz |
|---|---|---|
| **Define The Outcome** | Bu isimde ayrı ders **yok** | Kriterler iki dersten türetildi (Bölüm 2.3): ölçülebilir + zaman sınırlı (`uhgWRc4g` açılışı, `[KANIT]`), "A''dan B''ye" kalıbı ve paragraf/genişlik ret eşikleri (`rRE438X3`, `[KANIT]`). Ayrı ders olmadığı için 2.3 `[HİPOTEZ]` etiketli. |
| **Proof Stack or Proof Proxy** | Ders **yok** | Sadece iki referans: proof teklifin beş "clear"ından biri (`n59XOLgp`, `[KANIT]`); proof stacking 15 saniyelik versiyona girmez, "sonra gelir" (`X6bW5BcZ`, `[KANIT]`). İnşa prosedürü, kanıt tipi, adet — **ders hiçbir sayı ve yöntem vermiyor.** Bölüm 2.6 bu yüzden boş bırakıldı. |', 'procedure', 'offer', '4.1',
   4, 187, '309bb5b2acc144e98fab7cf79182c15d7f5c042587a07ed55fa7de7d15afb615'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/01-teklif-motoru.md', '§4.2',
   '4.2 Motora girmeyen içerikler ve nedenleri', '| İçerik | Ders | Neden motora girmedi |
|---|---|---|
| Eğitmen biyografisi (ordu geçmişi, muharebe görevleri, 18x / %1.700 / 7–8 haneli ölçekleme, "$10,000 a month") | `uc2OeGUL` | Otorite kurma amaçlı; karar kuralı veya eşik değil. Yalnızca Bölüm 2.0''da "bunlar eşik değildir" uyarısıyla listelendi. |
| "0 to 100k", "1999" gibi anlatı içindeki sayılar | `ivAdwJYz` | Motivasyon ve ölçek anlatısı; operasyonel eşik değil. Kullanılabilir kısmı (üç koşul + iki tuzak) Bölüm 1.2''ye alındı. |
| "This campus isn''t luck, it''s sequence", "reps create results", "show up" bölümü | `ivAdwJYz` | Motivasyon dili. Tek çalıştırılabilir kırıntısı — sıra atlanmaz kuralı — Bölüm 1.4''e taşındı. |
| Lead bulma / prototip üretme prosedürü | `ivAdwJYz`, `UIW8S9SA`, `qSMgFypg` | Zincirin 1. ve 2. halkası olarak **anılıyor** ama bu iki dosyada nasıl yapıldığı anlatılmıyor. Motor bunları "çözülmüş girdi" kabul ediyor (Bölüm 2.1). |
| Decision Call (karar görüşmesi) prosedürü | `n59XOLgp` sırada 2. olarak anılıyor | İçeriği bu iki dosyada yok — `03-The-Decision-Call.txt` ayrı dosyada. Motor teklif kilitlendikten sonra oraya devrediyor. |
| Outreach Engine (yazılı / arama / IRL) | `n59XOLgp`, `qSMgFypg` | Sadece hedef ve sıra kuralı olarak anıldı (Bölüm 1.3, 1.4). Pathway içerikleri `04`–`07` dosyalarında. |
| Sektöre özgü örnekler (belirli bir klinik tipi, belirli bir CRM adı, belirli fiyat rakamı, "under five seconds" gibi örnek metrikler) | `kpOkVpSC`, `rRE438X3`, `X6bW5BcZ` | Kural 2 gereği motora sektör/ürün adı konmadı. Bu örneklerin **yapısı** kalıplaştırılıp `<...>` yer tutucularına çevrildi; sayıları eşik olarak taşınmadı. |', 'procedure', 'offer', '4.2',
   0, 454, 'f84872eb09df9f5103e9f263cae6f84c3061b7df16e3adcfcd2575d951c922e0'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/01-teklif-motoru.md', '§4.3',
   '4.3 Ders sayı VERMEYEN alanlar — buraya sayı uydurma', 'Aşağıdaki konularda `01` ve `02` transkriptlerinde **hiçbir sayı yok.** Bir sayıya ihtiyaç duyarsan kaynağını başka yerde bulmalısın:

- Outreach hacmi (günde/haftada kaç mesaj, kaç arama) — **ders sayı vermiyor**
- Cevap oranı, görüşme oranı, kapanış oranı hedefleri — **ders sayı vermiyor**
- Takip (follow-up) sayısı ve aralığı — **ders sayı vermiyor**
- Kaç kanıt/vaka/referans gerektiği — **ders sayı vermiyor**
- Karar görüşmesinin süresi — **ders sayı vermiyor**
- İndirim yüzdesi — **ders sayı vermiyor** (zaten aşağı yönlü hareket yasak, PG-5)
- Garanti süresi/koşulları — **ders sayı vermiyor** (sadece "risk absorbing fiyatı artırır" der)
- Ödeme planı, peşinat oranı — **ders sayı vermiyor**
- Retention/yenileme süresi — **ders sayı vermiyor**
- Hedef fiyat aralığı — **ders yalnızca çarpanı verir: operating cost × 3 = taban.** Üst sınır yok.', 'gate', 'offer', '4.3',
   0, 238, 'fcad9b00f45d82f43d508a98911b73a6a6f0db3d943f19361af26f3a39b24cad'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/01-teklif-motoru.md', '§4.4',
   '4.4 Motorda kullanılan TÜM sayıların kaynak listesi', '| Sayı | Anlamı | Ders | Tip |
|---|---|---|---|
| 4 | Sonuç kutusu (time/cost/revenue/risk) | `BjdAwbAU` | Kapalı liste `[KANIT]` |
| 3 | 0→100k için gerekli koşul | `ivAdwJYz` | Kapalı liste `[KANIT]` |
| 6 | Zincir halkası | `qSMgFypg` | Kapalı liste `[KANIT]` |
| 3 | Alıcının gücü (evet/hayır/bütçe) | `UIW8S9SA` | Kapalı liste `[KANIT]` |
| 4 | Acı maliyet tipi (time/money/risk/reputation) | `kpOkVpSC` | Kapalı liste `[KANIT]` |
| **90 gün** | Acı seçme filtresi | `kpOkVpSC` | **Eşik `[KANIT]`** |
| 4 | Mekanizma kategorisi | `uhgWRc4g` | Kapalı liste `[KANIT]` |
| 4 | Kapsam tanımı (dahil/hariç/girdi/takvim) | `y4NFj4Nv` | Kapalı liste `[KANIT]` |
| 7 gün | Lansman sonrası ince ayar | `y4NFj4Nv` | **Örnek** `[KANIT]` |
| 0-2 / 3-7 / 8-10 / 11-14 gün | Teslim takvimi aşamaları | `y4NFj4Nv` | **Örnek** `[KANIT]` |
| **× 3** | Operating cost → fiyat tabanı | `FKndB1AL` | **Eşik `[KANIT]`** |
| 4 | Fiyat yükseltici | `FKndB1AL` | Kapalı liste `[KANIT]` |
| 72 / 48 / 24 saat | Hız kademesi | `FKndB1AL` | **Örnek** `[KANIT]` |
| 4 | Teklif bileşeni | `rRE438X3` | Kapalı liste `[KANIT]` |
| **3 adım** | Omurga üst sınırı ("no more") | `rRE438X3` | **Eşik `[KANIT]`** |
| 7 | Tam teklif iskelet parçası | `rRE438X3` | Kapalı liste `[KANIT]` |
| **15 saniye** | Sıkıştırma testi süresi | `X6bW5BcZ` | **Eşik `[KANIT]`** |
| 4 | 15 saniyelik versiyonun bileşeni | `X6bW5BcZ` | Kapalı liste `[KANIT]` |
| 4 | Teslim koşulu (ayakta/notsuz/konuşma içinde/doldurmasız) | `X6bW5BcZ` | Kapalı liste `[KANIT]` |

---', 'procedure', 'offer', '4.4',
   19, 423, '710de52c9f749240d7bf0824b89592f0a883bf4209df525084985539e9b799e8'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/01-teklif-motoru.md', 'EK: MOTORUN TEK SAYFALIK AKIŞI',
   'EK: MOTORUN TEK SAYFALIK AKIŞI', '```
[0] Semptom var mı? (fiyat rahatsız / satış ısrarcı / outreach rastgele)
      → EVET: kök neden TEKLİF. Aşağı in.
[1] SONUÇ FİLTRESİ: fikir 4 kutudan birinde mi?
      → HAYIR: oyuncak. Dur.
[2.1] <ALICI> = 3 güce sahip tek kişi?          → hayır: yeniden seç
[2.2] <ACI> = 4 maliyet tipinden biri +
      90 gün testini sade dille geçiyor?        → hayır: başka acı seç
[2.3] <SONUÇ> = ölçülebilir + zaman sınırlı +
      tek cümle + tek alıcı?                    → hayır: daralt
[2.4] <MEKANİZMA> = araçsız, 4 kategoriden biri,
      sense check apaçık?                       → hayır: basitleştir
[2.5] SINIRLAR = dahil/hariç/girdi/takvim yazılı? → hayır: yaz (para almadan önce)
[2.6] PROOF → kaynak ders yok, boş bırak
[2.7] FİYAT = operating cost × 3 taban +
      walkaway kuralı + 4 yükseltici yazılı?    → hayır: yaz, yoksa 2.8 çalışmaz
[2.8] TEKLİF = 4 bileşen net + 7 parça sesli
      söylenebiliyor + omurga tam 3 adım?       → hayır: eksik adıma dön
[3]   15 SANİYE TESTİ: yapı/içerik/teslim/duygu/
      süre/davet — hepsi ☑?                     → hayır: 2.8''e dön
      → EVET: teklif kilitli. Karar görüşmesi ve
        outreach aşamasına geç (03–07 dosyaları).
```', 'procedure', 'offer', '',
   0, 330, '435bb75d91e4dedd92ef9ef3a448e840fd9b97b2ddafde33fb91bfd2b603d7e1'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/02-karar-gorusmesi-motoru.md', 'Yer tutucular (sektör/ürün bağımsız)',
   'Yer tutucular (sektör/ürün bağımsız)', '| Yer tutucu | Anlamı | Görüşmede nereden dolar |
|---|---|---|
| `<ALICI>` | Karşındaki kişi/rol (ekonomik alıcı ya da haberci) | Durum 5 (Karar Haritası) |
| `<ACI>` | Yüzeydeki semptomun altındaki gerçek problem | Durum 2 (Teşhis) |
| `<SONUÇ>` | Ölçülebilir, süreye bağlı hedef çıktı | Durum 6 (Değer Çerçevesi) |
| `<FİYAT>` | Yatırım / ödeme koşulları | Durum 11 (Teklif) — asla erken |
| `<MALİYET>` | `<ACI>`nın aylık ölçülmüş bedeli (zaman/para/risk/itibar) | Durum 3 (Nicelik) |
| `<SÜRE>` | Sonucun teslim edileceği zaman aralığı | Durum 6 |
| `<MEKANİZMA>` | Sonucu üreten yöntem, **düz İngilizce/Türkçe, araç adı yok** | Durum 6 |

> Yer tutucuları görüşme sırasında **kendi ağzınla** doldur. Ders bunu iki kez açıkça söylüyor: `[KANIT]` — *RjZ0GTHJ · Qualification*: "I do not want you to copy my scripts verbatim as much as you''d like to. But you have your own manner in which you communicate."', 'procedure', 'call', '',
   1, 253, '182db4088eda5f56989831bcb657299ab03d489279b4f09ab6b59bea7529fe28'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/02-karar-gorusmesi-motoru.md', 'Etiketler',
   'Etiketler', '- `[KANIT]` = Derste açıkça söylenmiş. Yanında ders id + başlık var.
- `[HİPOTEZ]` = Benim çıkarımım / derlemem. Transkriptte bu haliyle yok.
- `> ` bloğundaki İngilizce cümleler **birebir transkriptten**. Parafraz edilmemiştir; transkripsiyon bozuklukları dahil korunmuştur (bozuk yerler altta not düşülmüştür).', 'text', 'call', '',
   1, 87, '87adf594c0775f67d6101bc22464040d1bbff625c7b74133940c2cb288e9afe0'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/02-karar-gorusmesi-motoru.md', 'Motorun tek üst kuralı',
   'Motorun tek üst kuralı', '`[KANIT]` — *iBfWjTFg · Call Control*
> if you haven''t diagnosed, you haven''t earned the right to propose

Bu kural her durumda geçerlidir. Durum 2 (Teşhis) tamamlanmadan Durum 6 (Değer) veya Durum 10 (Taahhüt) **açılmaz**.', 'text', 'call', '',
   1, 62, 'c82d040b3f820b8d319807f7191d1bbba955a6d3442f731251111a3c782aa8d1'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/02-karar-gorusmesi-motoru.md', '"Kazanma"nın tanımı — motorun çıkış hede',
   '"Kazanma"nın tanımı — motorun çıkış hedefi', '`[KANIT]` — *cL0ouDul · The End Game*
> A win is not they liked you. A win is not they were interested. A win is you uncover the real pain that costs you confirm the decision maker is real and qualified, you frame the outcome in a way they can justify, and you secure a clear next step.

Dört bileşen: (1) maliyeti olan gerçek acı, (2) doğrulanmış + nitelikli karar verici, (3) içeride savunulabilir çerçevelenmiş sonuç, (4) net sonraki adım. **Dördü de yoksa görüşme kazanılmamıştır.**

---', 'procedure', 'call', '',
   1, 137, '39c22599e55352385399a389451f2402b0746acc0e9b2dc528976b18f4ad0333'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/02-karar-gorusmesi-motoru.md', '§0',
   '0. GÖRÜŞME ÖNCESİ KONTROL', 'Bu bölümün maddeleri derslerin sonundaki "your action" görevlerinden birebir çıkarılmıştır. Görüşmeye girmeden önce **yazılı** olarak hazır olmalı.

| # | Hazır olmalı | Biçim | Kaynak |
|---|---|---|---|
| 0.1 | Açılış çerçeven, kendi kelimelerinle | 4 parça: zaman onayı → gündem → görüşme çıktısı → yönetme izni | `[KANIT]` *iBfWjTFg · Call Control* |
| 0.2 | Teşhis akışın | 8–10 soru, 5 katman korunarak (surface, mechanism, impact, attempts, priority) | `[KANIT]` *y7Od6Ha0 · Diagnosis First* |
| 0.3 | Niceleme soruların | 8 soru: 2 zaman, 2 para, 2 risk, 2 itibar | `[KANIT]` *B7qro138 · Quantity* |
| 0.4 | Nitelendirme soruların | 6 soru: 2 uygunluk, 2 öncelik, 2 yetki/zaman | `[KANIT]` *RjZ0GTHJ · Qualification* |
| 0.5 | Değer çerçeven | 4 satır: problem/kök neden → maliyet → ölçülebilir+süreli sonuç → düz dille mekanizma | `[KANIT]` *oAsDFGO7 · Value Frame* |
| 0.6 | 5 meydan okuma cevabın | Semptom-kök neden / ucuz-hızlı baskısı / araç takıntısı / kapsam kayması / "düşüneceğim" | `[KANIT]` *CJlRsgNg · The Challenge Skill* |
| 0.7 | 3 itiraz önleme cümlen (ezber) | Aşağıdaki 3 satır | `[KANIT]` *ilfPMKyL · Objection Prevention* |
| 0.8 | Kendi nişindeki en olası 2 itiraz senaryon | clarify → isolate → reframe → confirm sırasıyla yazılı | `[KANIT]` *kzmbhxdm · Objection Handling* |
| 0.9 | 3 sonraki adım teklifin | "We do X so you get Y within Z" formatında: teşhis / pilot / tam kurulum | `[KANIT]` *UXM1QkBn · Commitment Engineering* |
| 0.10 | Özet (recap) şablonun | 8 satır, bir kez yaz, her görüşmede kullan | `[KANIT]` *waxH48FI · Post-Call Follow Through* |
| 0.11 | En kritik 3 çıkış tetikleyicin + çıkış cümlelerin | Kısa, sakin, profesyonel | `[KANIT]` *LDzpbktg · Exit Rules* |
| 0.12 | Takvimin açık, önünde | İki somut slot seçilebilir durumda | `[KANIT]` *UXM1QkBn* — "Let''s book it while you''re here. Are you upfront with your calendar" |
| 0.13 | Ezberlenmiş iki kural | "No proposal without a calendar." / "A proposal is a decision document, not a price sheet." | `[KANIT]` *yyEb2XrU · Proposal Discipline* |

**0.14 — Görüşmeye girme koşulu** `[HİPOTEZ]`: Yukarıdaki 13 maddeden 0.1, 0.2, 0.9, 0.12 yoksa görüşmeyi ertele. Gerekçe: bu dördü olmadan sırasıyla çerçeve, teşhis, sonraki adım ve takvim kapanışı yapılamaz — yani dersin tanımladığı "kazanma"nın 4 bileşeninden 3''ü baştan imkânsızdır.

---', 'procedure', 'call', '0',
   13, 652, '01777dd72beb3adb36afbd06060732e4062f3e688f3eba0a573a97bf2c696d0f'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/02-karar-gorusmesi-motoru.md', '§1',
   '1. AKIŞ SIRASI — Pure-Call Flow Ordering', '`[KANIT]` — *ev343gwu · Pure-Call Flow Ordering*: "the call has a real sequence. This is how it happens. Live." Ders ayrıca uyarır: dersler bu sırayla **öğretilmez** ama görüşme bu sırayla **yaşanır**.
> This is what you should write down and keep it next to you.', 'procedure', 'call', '1',
   1, 74, '3524ea1f36ecdc55cb32011fe6acba5d4aca33cb673b23bb27ac2db414a74cbc'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/02-karar-gorusmesi-motoru.md', '§1.0',
   '1.0 Durum makinesi haritası [HİPOTEZ] (13 durumun akış hâline getirilmiş biçimi; durumların kendisi [KANIT])', '```
              ┌──────────────────────────────────────────────────┐
              │  KESİNTİ İŞLEYİCİLERİ (her an tetiklenebilir)    │
              │  D7  Meydan Okuma   — sapma olduğunda            │
              │  D8  İtiraz Önleme  — görüşme boyunca            │
              │  D9  İtiraz Karşılama — itiraz belirdiğinde      │
              └───────────────▲──────────────────────────────────┘
                              │ (biter → çağıran duruma DÖN)
D1 Çağrı Kontrolü
   └→ D2 Teşhis ──→ D3 Nicelik ──→ D4 Nitelendirme ──→ D5 Karar Haritası
                                        │                    │
                                   (kapı düşer)         (haberci)
                                        ↓                    ↓
                                   D13 ÇIKIŞ         ekonomik alıcıya rota
                                                             │
                                                             ↓
                                   D6 Değer Çerçevesi ──→ D10 Taahhüt Mühendisliği
                                                             │
                                              ┌──────────────┴───────────┐
                                              ↓                          ↓
                                   D11 Teklif Disiplini            (teklif gerekmiyor)
                                    (sadece gerekliyse,                  │
                                     takvim olmadan asla)                │
                                              └──────────┬───────────────┘
                                                         ↓
                                              D12 Görüşme Sonrası Özet
```

---', 'procedure', 'call', '1.0',
   0, 472, 'dfc0c53148c49a0e580b1321a9a17471edb7a8af82c889ecc2a2deabe8619df4');

insert into skill_chunks (version_id, doc, section, heading, body, kind, engine, step, evidence_count, token_estimate, sha256)
values ((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/02-karar-gorusmesi-motoru.md', '§1',
   'DURUM 1 — ÇAĞRI KONTROLÜ (Call Control)', '`[KANIT]` — *ev343gwu*: "Number one. Call Control. And this is the opening frame. You set agenda, time, outcome, permission to direct. If you don''t control the first 60 seconds, you spend the next 30 minutes trying to get it back."

- **AMAÇ:** Satıcı değil, süreç yöneten akran (peer) olarak konumlanmak; görüşmenin kabını sahiplenmek.
- **SORULACAK:** Bölüm 2''deki 4 adımlık açılış (zaman → gündem → çıktı → izin).
- **ÇIKIŞ KOŞULU:** 2 mikro-evet alındı ("Still good?" → evet, "Sound fair?" → evet).
- **SONRAKİ DURUM:** D2.
- **DALLANMA:**
  - Zaman onayı **hayır** / "aslında 5 dakikam var" → gündemi tek cümleye indir, ya da yeniden randevu. `[HİPOTEZ]`
  - "Sound fair?" → **hayır/direnç** → D7 (Meydan Okuma: izin + amaç şeridi), sonra D1''e dön. `[HİPOTEZ]`

---', 'procedure', 'call', '1',
   1, 214, '1f79d7cd7913c9e616e6857dd5d53451d44ad7d2bbcced3346860021f99d38f0'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/02-karar-gorusmesi-motoru.md', '§2',
   'DURUM 2 — TEŞHİS (Diagnose)', '`[KANIT]` — *ev343gwu*: "Number two, diagnose. First, you find the real problem under the surface symptoms."

- **AMAÇ:** Semptomun altındaki `<ACI>`yı ortaya çıkarmak.
- **SORULACAK:** Bölüm 4''teki 5 katman (surface → mechanism → impact → attempts → priority) ve birebir soru listesi.
- **ÇIKIŞ KOŞULU:** 5 katmanın hepsi cevaplandı **ve** özetin ("Let me make sure I get this right...") onaylandı.
- **SONRAKİ DURUM:** D3.
- **DALLANMA:**
  - Alıcı yüzeyde kalıyor / semptom tekrarlıyor → altın sorular: "tell me more about that" / "what''s the real reason". `[KANIT]` *y7Od6Ha0*
  - Sen açıklamaya/öğretmeye başladıysan → **DUR**, D2''ye dön. `[KANIT]` *y7Od6Ha0*: "Never pitch inside discovery or diagnosis."

---', 'procedure', 'call', '2',
   3, 199, '6582143148db0020baf39fbfa59e2eb6c1a5a46533bf20c915d53254f8b86e2b'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/02-karar-gorusmesi-motoru.md', '§3',
   'DURUM 3 — NİCELİK (Quantify)', '`[KANIT]` — *ev343gwu*: "Number three, quantify. You convert the problem into cost, time, money, risk, reputation. This is where urgency becomes real without pressure."

- **AMAÇ:** `<ACI>`yı `<MALİYET>`e çevirmek — baskı değil, ölçülmüş gerçeklik.
- **SORULACAK:** Bölüm 5.1''deki 5 adımlı niceleme prosedürü + en çok acıtan şeritteki sorular.
- **ÇIKIŞ KOŞULU:** Ortada bir sayı var **ve** alıcı onu onayladı ("directionally is that accurate" → evet).
- **SONRAKİ DURUM:** D4.
- **DALLANMA:**
  - "That''s not too bad" / "we can live with that" / "maybe later" → **maliyet hâlâ sis**; başka şeride geç ya da büyüklüğü derinleştir. `[KANIT]` *B7qro138*: "It usually means one thing. The cost is still fog."
  - Sayı onaylandıktan sonra çözüme atlama isteği → **ANTİ-PITCH KİLİDİ** (Bölüm 5.1''in sonu), önce aciliyet sorusu.

---', 'procedure', 'call', '3',
   2, 230, 'd3dda567a322e133fd0d5d2b8edeea6cb75c61b132304498f70060a49fa7ad48'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/02-karar-gorusmesi-motoru.md', '§4',
   'DURUM 4 — NİTELENDİRME (Qualification)', '`[KANIT]` — *ev343gwu*: "Number four, qualification. You confirm. Is this a priority? Are they able to buy? Is there a timeline? Is it fit?"

- **AMAÇ:** Üç kapıyı (fit / priority / ability) + zaman ekseni doğrulamak.
- **SORULACAK:** Bölüm 5.2''deki nitelendirme çerçevesi ve kapı soruları.
- **ÇIKIŞ KOŞULU:** Üç kapı da geçildi **ve** özet-onay alındı ("is that accurate?" → evet).
- **SONRAKİ DURUM:** D5.
- **DALLANMA:**
  - Herhangi bir kapı düşerse → **D13 (Çıkış Kuralları)**. `[KANIT]` *RjZ0GTHJ*: "If it''s not a priority with a timeline, it''s not a deal. It''s a future maybe."
  - Özet-onayda tereddüt → bu bir kayıp değil, kazançtır; gerçek itiraz erken yüzeye çıktı → D9. `[KANIT]` *RjZ0GTHJ*: "If they hesitate, you''ve surfaced the real objection early and that''s a win."

---', 'procedure', 'call', '4',
   3, 219, '5d2b04cb419a586d27740ec7437b53c830f4694b69d8ea310e8d78ee9f1546ab'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/02-karar-gorusmesi-motoru.md', '§5',
   'DURUM 5 — KARAR HARİTASI (Decision Map)', '`[KANIT]` — *ev343gwu*: "Number five, decision map. Now that the pain is clear, you map who signs off, what approvals exist, what kills deals internally."

- **AMAÇ:** Dört kutuyu doldurmak: ekonomik alıcı / etkileyiciler / süreç adımları / anlaşma katilleri.
- **SORULACAK:** Bölüm 3''teki tek ana soru + dört kutu soruları + harita kilitleme cümlesi.
- **ÇIKIŞ KOŞULU:** Dört kutu da dolu **ve** "is that accurate?" onaylandı.
- **SONRAKİ DURUM:** D6.
- **DALLANMA:**
  - Karşındaki **ekonomik alıcı değil** (haberci tuzağı) → yeni hedef: onaylayana giden rotayı haritala. `[KANIT]` *TS1A8X1O*: "If you''re not with the economic buyer, your job is to map the route to them."
  - Yetki sorusunda tereddüt → boşluk bulundu; haritalamadan ilerleme. `[KANIT]` *TS1A8X1O*: "If they hesitate, you found a gap. And gaps kill deals unless you map them."
  - Yetki tamamen yok + rota da yok → **D13 (Çıkış: no authority)**.

---', 'procedure', 'call', '5',
   3, 256, '059f4794a00a6d54f7aee9ab76bd98946b31fabcc292c3d61b687443e329b576'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/02-karar-gorusmesi-motoru.md', '§6',
   'DURUM 6 — DEĞER ÇERÇEVESİ (Value Frame)', '`[KANIT]` — *ev343gwu*: "Number six, value frame. You summarize the problem, the cost, the outcome, and the simple mechanism. Outcome first, no tool talk."

- **AMAÇ:** Çözümü kaçınılmaz hissettirmek; sonra sus.
- **SORULACAK:** Bölüm 6''daki 3 parçalı çerçeve + kapanış kontrol sorusu.
- **ÇIKIŞ KOŞULU:** Kapanış sorusuna evet: "would you want to see the clean next step?"
- **SONRAKİ DURUM:** D10.
- **DALLANMA:**
  - "How does it work?" → katman 1 ile cevapla, **dur**. Israr ederse katman 2. Sadece zorlarsa katman 3. `[KANIT]` *oAsDFGO7*
  - Araç adı sorulursa → D7 (araç takıntısı meydan okuması).
  - Çerçeve tutmuyorsa → D2/D3''e geri dön (teşhis veya sayı eksik). `[HİPOTEZ]`

---', 'procedure', 'call', '6',
   2, 192, 'cef51d5725fd8eccafc486b0fc9373e2bece83c7079c2b79356f3001ee06aea7'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/02-karar-gorusmesi-motoru.md', '§7',
   'DURUM 7 — MEYDAN OKUMA (Challenge Skill) — KESİNTİ, görüşme boyunca', '`[KANIT]` — *ev343gwu*: "Number seven, challenge skill. And this is as needed throughout the conversation. Anytime they drift, you reframe calmly."

- **AMAÇ:** Sapmayı sakinlikle düzeltmek; otoriteyi saldırganlıksız korumak.
- **SORULACAK:** Bölüm 7''deki 4 adımlı sıra (anchor → permission → reframe → better path).
- **ÇIKIŞ KOŞULU:** Daha iyi yol sunuldu ve kabul/anlaşıldı.
- **SONRAKİ DURUM:** **Kesintiden önceki duruma dön.**
- **DALLANMA:** Duygusal hissediyorsan meydan okumuyorsundur, tepki veriyorsundur → sus, yavaşla. `[KANIT]` *CJlRsgNg*: "If you feel emotional, you''re not challenging, you''re reacting."

---', 'procedure', 'call', '7',
   2, 174, '565ac6e699df17cd5a0cbeeb718461b9fb3471d6913afd2d8a2eca03200f6f36'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/02-karar-gorusmesi-motoru.md', '§8',
   'DURUM 8 — İTİRAZ ÖNLEME (Objection Prevention) — KESİNTİ, görüşme boyunca', '`[KANIT]` — *ev343gwu*: "Number eight, objection. Prevention. And again, this is throughout the call. You surface constraints and decision criteria early so objections don''t form later on."

- **AMAÇ:** Kısıtları ve karar kriterlerini **teklif etmeden önce** yüzeye çıkarmak.
- **SORULACAK:** Bölüm 8.1''deki 3 satır (kriterler → engeller → tereddüt).
- **ÇIKIŞ KOŞULU:** Karar kriteri ve engeller sözlü olarak alındı.
- **SONRAKİ DURUM:** D10''dan önce mutlaka çalıştırılmış olmalı. `[KANIT]` *ilfPMKyL*: "And you need to ask this before you propose."

---', 'procedure', 'call', '8',
   2, 155, 'dd6bcddcc42e2855e304dc9aee47f680e1a8ca30b315268f70e9e01f6ac68d40'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/02-karar-gorusmesi-motoru.md', '§9',
   'DURUM 9 — İTİRAZ KARŞILAMA (Objection Handling) — KESİNTİ, itiraz belirdiğinde', '`[KANIT]` — *ev343gwu*: "Number nine, objection. Handling. And this is when it appears. If it shows up in the call, you need to clarify, isolate, reframe and confirm. No arguments, no over talking."

- **AMAÇ:** Anın mantığını kontrol etmek, kendini savunmak değil.
- **SORULACAK:** Bölüm 8.3''teki tablo satırı, dört sütun sırayla.
- **ÇIKIŞ KOŞULU:** Confirm adımında "evet/fair" alındı.
- **SONRAKİ DURUM:** Kesintiden önceki duruma dön.
- **DALLANMA:**
  - Confirm tutmadıysa → clarify''a geri dön. `[KANIT]` *kzmbhxdm*: "if it still doesn''t land, then what you do, you loop back to clarify"
  - Döngüye takıldıysan → **diskalifiye et**, döngüye devam etme. `[KANIT]` *kzmbhxdm*: "Sometimes the correct move is just to disqualify."

---', 'procedure', 'call', '9',
   3, 205, 'd2073a6b30d4a3748ae1f44bdddabe41e538e0a4ef7fb4d20273db05d5f1b9e1'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/02-karar-gorusmesi-motoru.md', '§10',
   'DURUM 10 — TAAHHÜT MÜHENDİSLİĞİ (Commitment Engineering)', '`[KANIT]` — *ev343gwu*: "Number 10, commitment. Engineering. And this is the next step. You propose the next correct step and lock it into the calendar with ownership."

- **AMAÇ:** Takvimde, sahipliği belli, tek bir sonraki adım.
- **SORULACAK:** Bölüm 9''daki merdiven seçimi + takvim kapanışı 5 adımı.
- **ÇIKIŞ KOŞULU:** Tarih + saat + iki taraflı sahiplik netleşti, davet gönderiliyor.
- **SONRAKİ DURUM:** Teklif isteniyorsa D11, değilse D12.
- **DALLANMA:**
  - "Send me something first" → killer #1 cevabı (Bölüm 9.5).
  - Rezervasyon yapmıyor → D13. `[KANIT]` *yyEb2XrU*: "if they won''t book. Understand this, they are not serious"

---', 'procedure', 'call', '10',
   2, 179, 'c9e333252c46cdd38e768c5046a557db5c5f8753dc8aff65993a91926348886d'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/02-karar-gorusmesi-motoru.md', '§11',
   'DURUM 11 — TEKLİF DİSİPLİNİ (Proposal Discipline)', '`[KANIT]` — *ev343gwu*: "Number 11. Proposal. Discipline only if necessary and never without a booked review slot."

- **AMAÇ:** Teklifi ikna aracı değil, **onay belgesi** olarak göndermek.
- **SORULACAK:** Bölüm 10.1''deki 4 gereklilik testi; sonra inceleme slotunu isteme cümlesi.
- **ÇIKIŞ KOŞULU:** İnceleme görüşmesi takvime kondu.
- **SONRAKİ DURUM:** D12.
- **DALLANMA:** Slot yoksa → **teklif gönderme** → D13. `[KANIT]` *yyEb2XrU*: "no proposal without a calendar"

---', 'procedure', 'call', '11',
   2, 133, 'c94d77bfb227cebb1e858eb3038bca5f2eb3d693270c1fc3f37780e3d2b10ecf'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/02-karar-gorusmesi-motoru.md', '§12',
   'DURUM 12 — GÖRÜŞME SONRASI (Post-Call Follow Through)', '`[KANIT]` — *ev343gwu*: "Number 12, post call follow through. This is recap that advances decisions, numbers, next step, date and time and ownership."

- **AMAÇ:** Anlaşmanın iç konuşmalarda hayatta kalması.
- **SORULACAK:** — (yazılı adım) Bölüm 11''deki 8 satırlık özet.
- **ÇIKIŞ KOŞULU:** Özet gönderildi, sayı içeriyor, takvim doğrulandı, iletilebilir paragraf eklendi.
- **SONRAKİ DURUM:** Bir sonraki randevu / kapanış.

---', 'procedure', 'call', '12',
   1, 120, '5cccefcc6756032aee8f74601e318198af97a385bc5975e82f344fbbe1de9299'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/02-karar-gorusmesi-motoru.md', '§13',
   'DURUM 13 — ÇIKIŞ KURALLARI (Exit Rules)', '`[KANIT]` — *ev343gwu*: "Number 13, exit rules. If it''s weak, disqualify cleanly. Protect time, keep your pipeline clean."

- **AMAÇ:** Zamanı ve itibarı korumak; boru hattını temiz tutmak.
- **SORULACAK:** Bölüm 12''deki 4 adımlı çıkış merdiveni.
- **ÇIKIŞ KOŞULU:** Temiz kapanış + geri dönüş kapısı açık bırakıldı.
- **SONRAKİ DURUM:** **BİTİŞ.** Kovalama yok. `[KANIT]` *LDzpbktg*: "you never chase, you never argue, you never follow up 12 times"

---', 'procedure', 'call', '13',
   2, 127, 'ceee98a49f57b8405fc179b0e14789d7a4e7cd9cd5b4a0249662d172592dd67a'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/02-karar-gorusmesi-motoru.md', '§1.1',
   '1.1 Neden dersler bu sırayla öğretilmiyor', '`[KANIT]` — *ev343gwu*: bazı beceriler önce kurulmazsa gerisi çöker.
> If you don''t understand decision map, you''ll close a. Yes, that dies internally. If you can''t quantify, you''ll have a nice chat with no urgency. If you can''t, commitment engineer, you''ll end every call with, I''ll think about it. And if you don''t have exit rules, you''ll chase weak prospects and bleed time.

**Motor kuralı `[HİPOTEZ]`:** Bu dört cümle aynı zamanda birer teşhis testidir. Görüşmen bu dört sonuçtan biriyle bittiyse, hangi durumun eksik çalıştığı doğrudan bellidir: içeride ölen "evet" → D5; aciliyetsiz güzel sohbet → D3; "düşüneceğim" → D10; kovalama → D13.

---', 'procedure', 'call', '1.1',
   1, 181, '7a1ee86131999990679cf51fd82ef1a943ce76f1e9a00c13c1445d68d9457971'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/02-karar-gorusmesi-motoru.md', '§2.1',
   '2.1 Neden ilk 60 saniye', '`[KANIT]`: Karar verici bilinçaltında dört soru sorar.
> is it worth my time? Is this person competent? Am I about to get pitched? Do I control this conversation? Or do they?

Cevaplamazsan varsayılana düşerler:
> Vendor pitch. Incoming. Keep distance.

**Motor kuralı `[KANIT]`:** Açılışın tek işi şudur — açıklama değil, çerçeveleme.
> Your opening is not for explanation. Your opening is for framing.', 'text', 'call', '2.1',
   2, 112, 'ecee9b571073dc0f0211beb6f6438dc3720bfce02c71eb32a11910a6323e14ca'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/02-karar-gorusmesi-motoru.md', '§2.2',
   '2.2 Açılış — 4 adım, sırayla', '**ADIM 1 — Zamanı onayla** `[KANIT]`
> We''ve got 15 minutes. Still good?

*Türkçe:* Süreyi teyit etmek hem saygı hem kontrol sinyalidir. "Evet" gelirse kabı sen sahiplenmiş olursun.
**Dallanma:** Evet → Adım 2. Hayır/kısaldı → gündemi tek cümleye indir veya yeniden randevu (`[HİPOTEZ]`).

**ADIM 2 — Gündem** `[KANIT]`
> Perfect. Here''s what I want to do. I''m going to ask you a few questions to understand your current setup and what it''s costing you. If there''s a real fit, I''ll explain what I''d recommend and what the next steps would be. If not, I''ll tell you that quickly. Sound fair?

*Türkçe:* Bu tek cümle dört iş yapar `[KANIT]`: rastgele pitch korkusunu siler, teşhis çerçevesi kurar, seni seçici/akran konumuna alır, "bana satılmasın" savunmasını önceden karşılar.
**Dallanma:** "Sound fair?" → evet → Adım 3. Direnç → D7 (izin + amaç şeridi) → geri dön.

**ADIM 3 — Görüşmenin çıktısı** `[KANIT]`
> By the end of this call, we should know one of two things. Either there''s a clear problem worth solving and we map out the next step, or we shake hands and we keep moving. Deal.

*Türkçe:* Görüşmenin bir sonu olduğunu duyunca alıcı rahatlar. İki uçlu çıktı = çıkış hakkını baştan almak.

**ADIM 4 — Yönetme izni** `[KANIT]`
> Cool. Let me start with this.

*Türkçe:* Artık sen sürüyorsun. Ders farkı şöyle koyar: "vendors ask for permission to exist, whereas peers set the process."', 'procedure', 'call', '2.2',
   5, 388, 'bf20c3afaa3a26b8dd4ba635b1d13d5f0cce82c253b5bfe237c768c22206a739'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/02-karar-gorusmesi-motoru.md', '§2.3',
   '2.3 Tam açılış senaryosu (tek parça) [KANIT]', '> Still good for 15. Perfect. I''ll ask a few questions to understand what''s happening and what''s costing you. If there''s a real fit, I''ll tell you exactly what I''d recommend and we''ll decide the next steps. If not, we''ll know fast. Sound fair?', 'text', 'call', '2.3',
   0, 68, '8d45b3ec3cca9d995bd692be0a886da4a1f7576a8fb2eaf423dcf01e85d7423e'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/02-karar-gorusmesi-motoru.md', '§2.4',
   '2.4 İki ölümcül açılış hatası [KANIT]', '| Hata | Ne der | Neden öldürür |
|---|---|---|
| **The friendly waffle** | "Hey, how are you? How''s your day? How long have you been in business?" | "That''s fine socially, but deadly." Çerçeve kurmuyorsan sürecin olmadığını söylüyorsun. |
| **The instant pitch** | Doğrudan ne yaptığını anlatmaya başlamak | Savunma sistemini anında tetikler: "No one wants a solution before they feel their problem has been seen." |

`[KANIT]` benzetme: "It''s like going to see a doctor and then prescribing you with medication before you''ve even told them what the problem is."', 'procedure', 'call', '2.4',
   1, 157, '2d52fb8e1002e921c4fde40301a915d0c8970ff0f533133a26cc396f9b5bf6a5'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/02-karar-gorusmesi-motoru.md', '§2.5',
   '2.5 Mikro-evet mekaniği [KANIT]', '> Time still good? Yes. Agenda sound fair? Yes. These yeses do something powerful. They turn the call into a joint process, not you performing for someone.

**Motor kuralı `[HİPOTEZ]`:** Açılışta 2 mikro-evet alınmadan D2''ye geçme. Alınmadıysa çerçeve kurulmamıştır; teşhis soruları "sorgu" gibi hissedilir.', 'text', 'call', '2.5',
   0, 86, 'a0c63576038263d33cdd897f884f36a8ff441602df831b7be5c32cf33c7bb655'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/02-karar-gorusmesi-motoru.md', '§2.6',
   '2.6 Akran sinyali vs. satıcı sinyali [KANIT]', '| Güçlü açılışın sinyali | Zayıf açılışın sinyali |
|---|---|
| structure, clarity, time discipline, certainty of next steps → low friction, low chaos, low risk | uncertainty, permissibility, mission seeking (izin arayışı), anxiety, hidden agenda → **high risk** |

En güçlü sinyal `[KANIT]`: "you''re willing to walk away. Not as a tactic, as a standard."

---', 'procedure', 'call', '2.6',
   1, 100, '01abf1621bc4f117b46d4c9984feb54427d252632550881189253f96422decef'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/02-karar-gorusmesi-motoru.md', '§3.0',
   '3.0 Neden burada', '`[KANIT]`: "A lot of deals die after a call. Not because your offer was bad, because you never mapped out how decisions actually happen inside the business."
Psikoloji `[KANIT]`: "decisions of, risk managed, not idea loved" — karar vericiler havalı şeyler denemek için değil, **hata yapmamak** için maaş alır. İçerideki satın alma "evet mi hayır mı" değil, **"bunu güvenle savunabilir miyiz?"**dir.', 'text', 'call', '3.0',
   2, 111, '6c7c4cedb7ad075d5dd576306e25d862f41bd9c2fce0e093fc65b79f439854c5'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/02-karar-gorusmesi-motoru.md', '§3.1',
   '3.1 Tek ana soru — sonra sus [KANIT]', '> Walk me through how you make decisions like this.

*Türkçe:* Bu soruyu nezaket için değil, **zaman çizelgesini kontrol etmek için** sorarsın. Cevap sana şunları verir: yetki, hız, engeller, kimler dahil ve karşındakinin alıcı mı yoksa haberci mi olduğu. Sorduktan sonra **sus**.', 'text', 'call', '3.1',
   0, 78, 'e77e3d70339c1f9769e200ce31bdfd7219e906686566b34c630967f0958c8588'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/02-karar-gorusmesi-motoru.md', '§3.2',
   '3.2 Dört kutu — hepsi dolmadan görüşmeyi bitirme', '`[KANIT]`: "if you leave the call without those four, you''re gambling."

**KUTU 1 — Ekonomik alıcı (bütçeyi kim kontrol ediyor)** `[KANIT]`
Sorma: "are you the decision maker?" — bu zayıf çerçevedir. Bunun yerine:
> What do you when this gets approved, whose name is on the spend? If we decide to move, who signs off? Who has final authority on this?

*(Transkripsiyon bozuk: ilk cümle muhtemelen "What happens when this gets approved…". Anlam: onay geldiğinde harcama kimin adına yazılıyor.)*
**Dallanma:** Tereddüt varsa → boşluk bulundu → haritalamadan ilerleme.
`[KANIT]`: "Titles lie, power doesn''t."

**KUTU 2 — Etkileyiciler (kim durdurabilir / kutsayabilir)** `[KANIT]`
> who else will weigh in on this? Who would have concerns? If someone internal says no, who is that?

Tipik katiller `[KANIT]`: operations manager ("They will disrupt this deal"), finance ("it''s not budgeted"), legal/compliance ("It might be a risk"), marketing ("They already have a tool that can do this"), internal tech ("We don''t want external systems").
`[KANIT]`: "Influencers don''t need power to kill a deal. They just need proximity to the decision maker."

**KUTU 3 — İç süreç ve nasıl ilerlediği** `[KANIT]`
> What''s the normal process for approving something like this? Does this require budget approval, legal or up sign off? What''s the timeline you usually follow? What would need to be true for you to greenlight this quickly?

*Türkçe:* Hedef, "içeride konuşuruz"u adımları olan gerçek bir güzergâha çevirmek. `[KANIT]`: "a vague process means delay and a clear process means control."

**KUTU 4 — İçeride anlaşmaları ne öldürür (mayınlar)** `[KANIT]`
> what usually stops things like this from going ahead? What made you say no to something similar before? Or if we don''t move forward, will there be a reason

*Türkçe:* Bu yüzeye çıkarır: gizli itirazlar, değişim korkusu, geçmiş kötü deneyimler, iç politika, bütçe kısıtları. "it forces honesty early, not later."', 'procedure', 'call', '3.2',
   9, 544, '6afab45a9635854b0e08c62961ebba6aa52745a5c4b958f55bb723623406da36'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/02-karar-gorusmesi-motoru.md', '§3.3',
   '3.3 En büyük anlaşma katili: HABERCİ TUZAĞI (the messenger trap)', '**Test `[HİPOTEZ]`:** `<ALICI>` = ekonomik alıcı mı, haberci mi? Kutu 1 sorularına net bir isim gelmiyorsa `<ALICI>` habercidir.
`[KANIT]`: "If you are speaking to someone who can''t approve spend, you''re at risk. Not because they''re useless, but because your value gets distorted in retelling. They will summarize your offer badly."
> Tools don''t survive retelling. Outcomes do.

**Dallanma — haberciyle konuşuyorsan** `[KANIT]`, tek hedef rotayı haritalamaktır:
> if this makes sense. What''s the fastest path to get this in front of the person who approves it?', 'text', 'call', '3.3',
   2, 156, '5fd90e52636d39b063dc9b69e1761dbe42057013c7cea7a12e3ede468677f492'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/02-karar-gorusmesi-motoru.md', '§3.4',
   '3.4 Haritayı kilitle — görüşmeyi bitirmeden önce [KANIT]', '> just so I''m aligned. You''re the final sign off. Ops will weigh in and finance needs to confirm budget. Our next step is we do X and then we make decision by why is that accurate?

*(Transkripsiyon bozuk: "by why" = "by [tarih]. Is that accurate?")*
*Türkçe:* İki iş yapar: gerçeği teyit eder ve sonradan sürpriz çıkmasını engeller. `[KANIT]`: "Surprises are where deals die."', 'text', 'call', '3.4',
   1, 105, '896f264a471893639fe62ff8bc5666ca5cd112fffd0252dee8c2501bf32836f5');

insert into skill_chunks (version_id, doc, section, heading, body, kind, engine, step, evidence_count, token_estimate, sha256)
values ((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/02-karar-gorusmesi-motoru.md', '§3.5',
   '3.5 Karar haritası kontrol tablosu [HİPOTEZ] (dört kutu [KANIT])', '| Kutu | Dolduruldu mu | Boşsa ne yap |
|---|---|---|
| Ekonomik alıcı — harcamada kimin adı var (`<ALICI>` bu kişi mi?) | ☐ | Kutu 1 sorularını tekrar sor; hâlâ boşsa D13 (no authority) |
| Etkileyiciler — kim engeller/kutsar | ☐ | Kutu 2 sorusu; isim çıkmıyorsa "who would have concerns?" |
| Süreç adımları — bütçe / legal / ops | ☐ | Kutu 3 dizisi; muğlak kalırsa gecikme beklenmeli |
| Anlaşma katilleri — geçmişte neyi durdurdu | ☐ | Kutu 4 sorusu; boşsa itirazlar sonra çıkacak |

---', 'procedure', 'call', '3.5',
   0, 137, 'ea5f87fcb1946e8ed9978ac6c3241ee2fc338cb7aebd2b2adc2066070a6fb210'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/02-karar-gorusmesi-motoru.md', '§4.0',
   '4.0 Kural', '`[KANIT]`: "Diagnosis earns the right to propose. If you haven''t diagnosed, you''re guessing. And buyers don''t fund guesses."
Alıcının ilk verdiği şey semptomdur `[KANIT]`: "Leads are low, we''re busy. Follow ups are messy." — "Symptoms are safe."
Neden gerçek problemi saklarlar `[KANIT]`: yetersizlik itirafı gibi hissettirir, dağınık görünmek istemezler, sana henüz güvenmezler, güvenli olup olmadığını test ederler.', 'text', 'call', '4.0',
   3, 116, '5672d7346c5bff32038ae32a207939534c267fdf06b08c826ba865d22198445f'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/02-karar-gorusmesi-motoru.md', '§4.1',
   '4.1 Beş katman [KANIT]', '| # | Katman | Ne bulur |
|---|---|---|
| 1 | **Surface** | Ne oluyor |
| 2 | **Mechanism** | Nerede kırılıyor |
| 3 | **Impact** | Neye mal oluyor |
| 4 | **Attempts** | Daha önce ne denendi |
| 5 | **Priority** | Neden şimdi önemli |

`[KANIT]`: "If you can run these five layers cleanly, you will never pitch early because the buyer will walk you through the sale themselves."', 'procedure', 'call', '4.1',
   1, 106, '2d769758cfd4bfe3f267b540c7f92f4babcb1844c59f2b6614c816f67733b7b4'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/02-karar-gorusmesi-motoru.md', '§4.2',
   '4.2 Katman katman birebir sorular', '**KATMAN 1 — Surface (semptom)** `[KANIT]`
> What''s happening right now? What''s made you take this call? What would you like to be different?

**Kilit `[KANIT]`:** "Your only goal here is clarity. You do not fix. You do not advise, you do not explain."

**KATMAN 2 — Mechanism (kırılma noktası)** `[KANIT]`
> walk me through what happens from start to finish. Where does it break most often? What part feels messy or manual when it goes wrong? What''s usually the cause?

`[KANIT]`: "This is where you separate amateurs from operators, because operators think in systems"

**KATMAN 3 — Impact (maliyet)** `[KANIT]`
> what does that cost you in a normal week, if nothing changes, what happens in the next 90 days? How does this affect revenue, time, risk, or reputation? What''s the hidden cost people don''t see.

`[KANIT]`: "If you skip this, you get interesting and maybe later."

**KATMAN 4 — Attempts (denenenler)** `[KANIT]`
> what have you tried so far? What worked a little and what didn''t? Why do you think it hasn''t been solved yet? What are you worried will happen if you try again?

İki avantaj `[KANIT]`: (1) daha önce başarısız olmuş bir şeyi önermekten kurtulursun, (2) mantık kılığına girmiş duygusal direnci görürsün.

**KATMAN 5 — Priority (neden şimdi)** `[KANIT]`
> why is this important to fix now? Where does this sit compared to your other priorities? What happens if we do nothing? What would make this a, clear win for you?

`[KANIT]` denklem: "no motive equals no deal. Motive plus cost plus timeline equals decision energy."', 'text', 'call', '4.2',
   10, 430, '8aa3d77ff35a7689c8a0026f3a2000787f0593e0f6c42f6c1e07056a0a26262c'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/02-karar-gorusmesi-motoru.md', '§4.3',
   '4.3 İki altın soru — tekrar tekrar kullan [KANIT]', '> tell me more about that

> what''s the real reason

Kullanım biçimleri `[KANIT]`:
> What''s the real reason this is on your mind? What''s the real block here? What''s driving this?

*Türkçe:* İkincisini **nazikçe** kullan. Bu ikisi kök nedeni yüzeye çıkarır.', 'text', 'call', '4.3',
   1, 72, 'd977781391ecaeb9da4d97c6e3a5f55901627d6038b0fbc03c0f648fa4b8da77'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/02-karar-gorusmesi-motoru.md', '§4.4',
   '4.4 Teşhis sonu özeti [KANIT]', '> Let me make sure I get this right.

Ardından sırayla söyle: semptom → kırılma noktası → maliyet → denedikleri → neden şimdi önemli.
`[KANIT]`: "This summary does something powerful. It creates the feeling of being understood. And being understood is the gateway to being sold."', 'procedure', 'call', '4.4',
   1, 78, 'd59fdd831b161a04f4d2a35744fea12e0a4f22c799567d6cf409099d87606c32'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/02-karar-gorusmesi-motoru.md', '§4.5',
   '4.5 Tam teşhis senaryosu — birebir kopyalanabilir omurga [KANIT]', '> What prompted this call? What''s happening right now? Walk me through your process from start to finish. Where does it break most often? What does that cost you in a normal week? What have you tried so far? Why do you think it hasn''t been solved yet? Why is this important to fix now? What would a clear win look like? In the next 30 days.

*Türkçe:* Nişine uyarlayabilirsin ama yeniden icat etmene gerek yok.', 'text', 'call', '4.5',
   0, 114, 'a7eb1d892b316954e771fe06e6467497b6d6410a45e379695dd8fdac8c089c76'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/02-karar-gorusmesi-motoru.md', '§4.6',
   '4.6 Teşhiste yasaklar [KANIT]', '| Yasak | Neden |
|---|---|
| Teşhis içinde pitch / öğretme | "The moment you start teaching, you lose control because you''ve moved from diagnosing them to performing you" |
| Rastgele sorular | "Random questions feel like an interview... flow questions feel like a process and buyers trust processes." |

---', 'gate', 'call', '4.6',
   0, 86, 'f1ceb271548ce7617a3c5f5158e4dcbe45735b98c7f91b20cecc61263857286f'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/02-karar-gorusmesi-motoru.md', '§5.1',
   '5.1 NİCELİK — Ders: B7qro138 · Quantity', '`[KANIT]`: "Diagnosis or discovery finds the problem. Quantification makes it priority."
Karar vericiyi hareket ettiren hesap `[KANIT]`: "doing nothing is more expensive than fixing it."
Baskı ile aciliyet farkı `[KANIT]`: "pressure is when you try to force speed. And urgency is when they can see the cost of delay."', 'text', 'call', '5.1',
   3, 89, 'ad86115a694ade2c70eca60b5e6761e6aefab32829b3dc8c6c1a649dd6b96e02'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/02-karar-gorusmesi-motoru.md', '§5.1.1',
   '5.1.1 Niceleme prosedürü — 5 adım, sırayla [KANIT]', '| # | Adım | Birebir cümle / soru |
|---|---|---|
| 1 | **Anchor** (semptomu sabitle) | > You said X is happening. Let''s put a number on it. |
| 2 | **Frequency** (sıklığa çevir) | > How often does this happen? Daily, weekly, monthly. |
| 3 | **Magnitude** (büyüklüğe çevir) | > When it happens, how big is it? Minutes, hours, dollars, lost, deals, complaints. |
| 4 | **Project** (öne yansıt) | > So over 30 days, that''s roughly [hours lost / money lost / deals lost / complaints] |
| 5 | **Confirm** (yumuşat ve onayla) | > is that fair or am I missing something? |

*Türkçe:* 5. adım işi **işbirlikçi** tutar, karşı karşıya getirmez.', 'procedure', 'call', '5.1.1',
   0, 177, 'de7f2e71c605a4f704ac3ad1c6550cde30a19ff567934ed889607f42025f0bda'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/02-karar-gorusmesi-motoru.md', '§5.1.2',
   '5.1.2 Dört şerit — hepsini değil, en çok acıtanı seç', '`[KANIT]`: "Your goal is not to hit all four every time. Your goal is to find one lane that hurts most for the niche that you''re in."

**ŞERİT 1 — ZAMAN** (en temiz giriş; savunmayı düşürür) `[KANIT]`
> how many hours a week does this eat? Who is doing it? What is that person supposed to be doing instead? If we gave those hours back, what would change?

Nicelemesi `[KANIT]`:
> So you''re saying six hours a week across two staff, that''s 50 hours a month.

`[KANIT]`: "Time is not soft. Time is payroll, and time is missed execution. Time is growth delayed."

**ŞERİT 2 — PARA** — kaçak (leakage) hedeflenir, hayali kazanç değil `[KANIT]`
İki tür para: **leakage** (kaçırılan gelir/israf) ve **cost** (sert harcama).
Kaçak için:
> how many leads come in per week, Roughly how many go cold because of this? What''s an average client worth? So if even two a month slip, that''s a [rakam]

`[KANIT]`: "Leakage is powerful because it''s already happening. You''re not promising upside, you''re pointing at the hole."
Sert harcama için:
> what does this cost in staff time or external spend? Are there any tools that you are paying for that aren''t being used properly? What''s the cost of rework or mistakes?

**ŞERİT 3 — RİSK** (sessiz katil; maruziyet) `[KANIT]`
> what happens when this fails? Has it caused issues before? What''s the worst case if this happens again? Does this touch? Compliance refunds disputes

Nicelemesi şöyle duyulur `[KANIT]`: "one mistake could cost X, one complaint turns into a review spiral or one compliance issue becomes a legal headache."
`[KANIT]`: "You''re not being dramatic here, you''re just mapping out reality."

**ŞERİT 4 — İTİBAR** (güven = gelir) `[KANIT]`
> how fast do you respond right now? Do you lose people before you even speak to them? Any complaints or negative reviews tied to this? If a competitor responded in five minutes, what happens?

`[KANIT]`: "Reputation isn''t branding, it''s conversion."', 'text', 'call', '5.1.2',
   11, 539, '0aafc01ab0ca770d1ba3accd2c76e14901b5955d8b3e60f5c6d06e10e30185ce'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/02-karar-gorusmesi-motoru.md', '§5.1.3',
   '5.1.3 Peçete arkası hesap [KANIT]', '> If you get 40 leads a month and 20% go cold because response is slow, that''s eight leads. If one of your clients is worth 1,000, that''s 8,000amonth in leakage.

*(Transkripsiyon bozuk: "8,000amonth" = "$8,000 a month". Bu rakamlar **dersin örneğidir**, eşik değil.)*
Yumuşatma `[KANIT]`:
> That''s rough numbers, but directionally is that accurate.

Kapanış `[KANIT]`: "it''s costing you X every month. That''s not pressure. Clarity."', 'text', 'call', '5.1.3',
   2, 121, '01cb2f664657e5358621b3a9220c296ef7558c34708c720d3438dd1fabba397e'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/02-karar-gorusmesi-motoru.md', '§5.1.4',
   '5.1.4 ANTİ-PITCH KİLİDİ — nicelemeden hemen sonra [KANIT]', '`[KANIT]`: "Do not jump into the solution. As soon as you quantify, you want to hold the frame after cost, ask"
> how urgent is it to fix. If we solve this in the next 30 days, what would that unlock? Is this worth prioritizing?

**Dallanma `[KANIT]`:** Evet derlerse kendi kendilerine taahhüt etmiş olurlar — "Now you have earned the right to move forward." Hayır/kaçamak ise → D4 nitelendirme kapıları veya D13.

---', 'procedure', 'call', '5.1.4',
   2, 117, '9ec7bfb59b7b4959d9a24423e65094204d5c73678d3a0d09e46083d09dcfd961'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/02-karar-gorusmesi-motoru.md', '§5.2',
   '5.2 NİTELİK — Ders: RjZ0GTHJ · Qualification', '`[KANIT]`: "Qualification is not about screening. Qualification is respect."
`[KANIT]`: "If it''s not a priority, it''s not a deal."
Psikoloji `[KANIT]`: "people don''t buy when they''re uncertain... a decision maker can like you and still not buy because buying requires internal certainty."', 'text', 'call', '5.2',
   3, 80, 'bb8d96d778a2243c6e641688aa6bdba992730af81863e7dc67933b05737a041b'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/02-karar-gorusmesi-motoru.md', '§5.2.1',
   '5.2.1 Nitelendirme çerçevesi — kapıları açmadan önce söyle [KANIT]', '> Let me ask you a few straight questions just to confirm. This is worth solving. If it is, we''ll map the cleanest next step. If it isn''t, I''ll tell you that too.

*Türkçe:* Üç iş yapar: nitelendirme iznini verir, seni seçici konumlar, tuhaflığı ortadan kaldırır.', 'text', 'call', '5.2.1',
   0, 74, 'af33b9c73011d60c256cb298a1eb3e5f3b2d85d7fdfc27e26f9b3718e8b57183'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/02-karar-gorusmesi-motoru.md', '§5.2.2',
   '5.2.2 Üç kapı + zaman ekseni', '`[KANIT]`: "a deal only exists if it passes three gates" — fit, priority, ability. "Timeline sits across all of these."

**KAPI 1 — FIT (doğru problem, doğru şerit mi)** `[KANIT]`
> If we solve this, would it move the needle? Is this the core issue or just a symptom of something else? What happens if this stays unsolved for 90 days? What would a win look like in a time frame you cared about?

Test ettiğin: sonucun netliği, çözülebilirlik, gerçek darboğaz mı.
**Dallanma `[KANIT]`:** "If it''s not clear, it''s not a fit. As simple as that." → D13.

**KAPI 2 — PRIORITY (yeterince acil mi)** `[KANIT]`
> where does this sit on your priority list? What else is competing for attention right now? Why is this important to fix now and not later? On a scale of 1 to 10, how urgent is this

`[KANIT]`: "Priority is not what they say. Priority is what they do."

**KAPI 3 — ABILITY (gerçekten yapabilirler mi)** `[KANIT]`
"do you have the budget?" diye **sorma** — "That feels a bit beggish". Bunun yerine:
> is budget already allocated for solving this? Would you invest in something like this? What''s the normal approval path? If we decide to move forward, what could stop it?

`[KANIT]`: "you''re not asking for their bank balance, you''re mapping financial reality, decision, friction, or any internal blockers."
`[KANIT]`: "ability isn''t just money, it''s attention, access and internal alignment... a buyer with budget but no bandwidth is still not qualified."

**ZAMAN EKSENİ — gizli anlaşma sinyali** `[KANIT]`
> when do you want this solved by? Is there a deadline driving this? If we did nothing for the next 30 days, what happens? What date would you want the measurable change by

*Not `[KANIT]`:* Eğitmen üçüncü soruyu kendisi sevmediğini söylüyor — "I don''t personally like that one, but I''m still giving you examples."
`[KANIT]`: "If there''s no timeline, there''s no decision energy."', 'gate', 'call', '5.2.2',
   11, 525, '82d514619a69f26c6821cd4d0ccc280a6f00cfc697c0a09b1192eb422d02b95d'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/02-karar-gorusmesi-motoru.md', '§5.2.3',
   '5.2.3 Nitelendirme sonu özet-onay [KANIT]', '> okay, based on what you said, this is a priority because the cost is roughly [MALİYET] and you want it improved by [tarih] budget is allocated or needs of approval and the decision path is [yol], is that accurate?

**Dallanma `[KANIT]`:** Onaylarsa → hizalanma + momentum. Tereddüt ederse → "you''ve surfaced the real objection early and that''s a win" → D9.', 'procedure', 'call', '5.2.3',
   1, 100, '352d33707b6382d3e2044382036c0ef71c775b36ee55be55d1bc7062068121dd'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/02-karar-gorusmesi-motoru.md', '§5.2.4',
   '5.2.4 Kovalamayı bitiren kural [KANIT]', '> If it''s not a priority with a timeline, it''s not a deal. It''s a future maybe.

*Türkçe:* "And future maybes are not where you spend your energy."', 'text', 'call', '5.2.4',
   0, 41, '2caa2eb8d552e6b556590888ff799ca2797897b36b96b0c186b498bbed25cde9'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/02-karar-gorusmesi-motoru.md', '§5.3',
   '5.3 ELEME KRİTERLERİ TABLOSU [HİPOTEZ] (satırların içeriği [KANIT])', '| Kapı | GEÇTİ sinyali | KALDI sinyali | Kaldıysa hareket |
|---|---|---|---|
| **Fit** | Sonuç net, çözülebilir, gerçek darboğaz | "Bu ana mesele değil" / netleşmiyor | D13 — misalignment çıkışı |
| **Priority** | Öncelik listesinde üstte, "şimdi" gerekçesi var | "İlginç ama acil değil" | D13 — no priority çıkışı |
| **Ability** | Bütçe ayrılmış ya da net onay yolu var | Yetki yok, onay yolu yok, bant genişliği yok | Rota haritala (3.3) → yoksa D13 |
| **Timeline** | Bir tarih ya da kaba bir zaman ufku var | "Bir ara" / "someday" | D13 — no timeline çıkışı |
| **Nicelik (ön koşul)** | Onaylanmış bir sayı var | "That''s not too bad" | Şerit değiştir; yine olmazsa D13 |

---', 'procedure', 'call', '5.3',
   0, 190, 'cef4eba9baa01d0c733224795836dfe69d3839b2f4843ba15ef97a8d3ba1f9b0'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/02-karar-gorusmesi-motoru.md', '§6.0',
   '6.0 Kural', '`[KANIT]`: "frame value until the solution feels inevitable. Then, and only then, add details. Outcome first, mechanism second, tool talk last, if ever."
Neden `[KANIT]`: "When a business owner hears technical detail, subconsciously, they think complexity. They think more moving parts, more failure points, more dependence and more headaches."
Çeviri hedefi `[KANIT]`: teknik detayı **kaldıraca** çevir — more output with less input, risk reduction, speed to result, certainty. "That''s what safe feels like. And safe sells."', 'text', 'call', '6.0',
   3, 146, 'b81da90fb46e35b2b3370611b546653b6e877f9e60e6aa4a2ca2368cabc498f5'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/02-karar-gorusmesi-motoru.md', '§6.1',
   '6.1 Üç parçalı çerçeve [KANIT]', '| # | Parça | İçerik |
|---|---|---|
| 1 | **Current cost** | Şu anda ne kanatıyorlar (`<MALİYET>`) |
| 2 | **Outcome** | Ölçülebilir ve süreye bağlı (`<SONUÇ>` içinde `<SÜRE>`) |
| 3 | **Leverage** | Ek iş yükü eklemeden neden çalışıyor (`<MEKANİZMA>`) |

`[KANIT]`: "That''s it. Not ten minutes of explanation, just three parts."', 'procedure', 'call', '6.1',
   1, 92, '0e60ad73641fc8693e32d2447316556d970a0728b6bcc5c67d1487f3a4963dcc'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/02-karar-gorusmesi-motoru.md', '§6.2',
   '6.2 Değer çerçevesi senaryosu — birebir [KANIT]', '> based on what you told me the core issue is [<ACI>], the cost is roughly [<MALİYET> — time, money, risk or reputation], the outcome we want is [<SONUÇ> + <SÜRE>]. The way we get it is simple. We [<MEKANİZMA>, plain English]. So this stops happening without adding headcount.

**Sonra DUR** `[KANIT]`: "Then you stop and let them react."', 'text', 'call', '6.2',
   1, 94, 'dd70c365e0d48de366cd6b368742118b69ee51ad05c1f2297c610d6b46f7f33f'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/02-karar-gorusmesi-motoru.md', '§6.3',
   '6.3 Karar vericinin duyduğu değer kelimeleri [KANIT]', '> reduce, remove, eliminate, protect, increase, standardize, capture, convert

`[KANIT]`: "Notice how none of these are tech words. They are business outcomes."', 'text', 'call', '6.3',
   1, 45, '817ff020d83497074d24e4325fc7f726d566ac122795f00949e4d2c05abd38bb'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/02-karar-gorusmesi-motoru.md', '§6.4',
   '6.4 Dört değer şeridi — 1 ya da 2 seç', '`[KANIT]`: "you do not use all full value lanes... If you try to hit all four, you sound like marketing. Pick the value that hurts most in the niche."
Şeritler (D3''teki niceleme şeritleriyle aynı eksen): zaman kazancı, para, risk, itibar.', 'text', 'call', '6.4',
   1, 67, '256f458c44c4708f9b4567e1b0aeeb21dc361dad60dd797b6ac2456ea875fa94'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/02-karar-gorusmesi-motoru.md', '§6.5',
   '6.5 "Kaçınılmaz" çerçevesi [KANIT]', 'Hedef: alıcı içinden "yeah, we need that" desin; eylemsizlik **mantıksız** hissedilsin. Baskısız yol:
> If nothing changes, you keep paying the cost every month. The fix is simply removing the bottleneck.

`[KANIT]`: "No hype, just cause and effect."', 'text', 'call', '6.5',
   1, 70, '9a61bf1c800d91053c32da4ae7fd33cd60f1e8ee41e9a93e6b090b5e1f7629d8');

insert into skill_chunks (version_id, doc, section, heading, body, kind, engine, step, evidence_count, token_estimate, sha256)
values ((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/02-karar-gorusmesi-motoru.md', '§6.6',
   '6.6 İki anti-jargon hamlesi [KANIT]', '| Hamle | Kural | Gerekçe |
|---|---|---|
| **No tool names** | Araç/model/entegrasyon adı verme | "Tool names don''t survive retelling. If you say LLM agent or API integration, they''ll repeat it wrong and any repeated wrong becomes a risk." |
| **No engineering lecture** | Sormadılarsa anlatma | "If they want detail, they''ll ask. If they don''t, ask, don''t offer. Because extra explanation before commitment kills momentum." |', 'procedure', 'call', '6.6',
   0, 119, '57376c1b041243f550498de91dd8daff259b5f4f76169b9a55206b849e08a8df'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/02-karar-gorusmesi-motoru.md', '§6.7',
   '6.7 "How does it work?" — katmanlı cevap [KANIT]', '| Katman | Ne zaman | Birebir cevap |
|---|---|---|
| 1 (güvenli, üst düzey) | Her zaman buradan başla, sonra **dur** | > It''s a simple workflow. We capture, respond, follow up and book |
| 2 (hâlâ teknik değil) | Daha fazla isterlerse | > It plugs into what you already use and we set rules so it behaves consistently. |
| 3 (hafif teknik) | **Sadece zorlarlarsa** | > We connect your CRM so actions happen automatically based on triggers. |

`[KANIT]`: "You don''t lead with the last layer."', 'procedure', 'call', '6.7',
   1, 137, 'd7ae266544fae1c16e29b62afb63be9385d7e5f8f41f83d35f7b135ae100e130'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/02-karar-gorusmesi-motoru.md', '§6.8',
   '6.8 Değer çerçevesini kapatan soru [KANIT]', '> If we could deliver outcome in time frame and remove cost, would you want to see the clean next step?

`[KANIT]`: "That''s not a pitch, that''s a logical checkpoint."
**Dallanma `[HİPOTEZ]`:** Evet → D10. Tereddüt → D8 (tereddüt sorusu). Hayır → D9 veya D13.

---', 'procedure', 'call', '6.8',
   1, 74, '34bf8d6f23cd98b1283fd846cb0ede1a62411e9b910718ea898f842ccf511ddb'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/02-karar-gorusmesi-motoru.md', '§7',
   '7. MEYDAN OKUMA BECERİSİ (The Challenge Skill)', '**Ders:** `CJlRsgNg · The Challenge Skill`', 'text', 'call', '7',
   0, 12, '6f38dbff50d77979bb0ecfec3cf0e5c169bdba18f6be4c1826abd8d12d35de55'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/02-karar-gorusmesi-motoru.md', '§7.0',
   '7.0 Neden', '`[KANIT]`: "Most sellers think being liked closes deals wrong. Being respected closes deals. Respect comes from one thing. You can tell the truth under tension."
Alıcı sürekli test eder `[KANIT]`: "Do you fold? Are you over explaining? Are you getting emotional, becoming needy? Or you''re just agreeing with them to be happy?" — Bunlardan birine düşersen **satıcı (vendor)** olursun.
`[KANIT]`: "if you can''t challenge them, you won''t challenge their team. Delays, missing inputs, scope creep, or even internal blockers. And they know it."
`[KANIT]`: "That''s what high ticket buyers pay for. Not the tool, not the automation, the leadership."', 'text', 'call', '7.0',
   4, 179, '3181a2243597ae3f2a081ab9b1bd09152623bf7c699b13df032e3ff2f16bc932'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/02-karar-gorusmesi-motoru.md', '§7.1',
   '7.1 Meydan okuma sırası — 4 adım, atlanmaz [KANIT]', '| # | Adım | Birebir cümleler | İşlevi |
|---|---|---|---|
| 1 | **Anchor the relationship** | > Totally fair. I hear you. That makes sense. Good question. | Güvenlik mekanizması: duyguyu onayla, **sonucu değil**. "This keeps the nervous system calm." |
| 2 | **Permission to direct** | > Can I be direct? Let me push back for a second. I''m going to challenge you on that because it affects the result. | "Now you''re not arguing, you''re leading." |
| 3 | **Reframe with a reason** | > The reason I''m saying this is because what typically happens here is the real issue isn''t X, it''s Y. | Mantığı devreye sokar |
| 4 | **Offer the better path** | > here''s what I''d recommend instead. If we want this outcome, this is the sequence. | "Challenge without a replacement is just friction." |', 'procedure', 'call', '7.1',
   0, 219, '3d75677be584a381ea0709bc2e6eff3dcd2dee48cbf4c0b9578052625a6af2c6'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/02-karar-gorusmesi-motoru.md', '§7.2',
   '7.2 Beş meydan okuma tipi — birebir cevap tablosu [KANIT]', '| # | Tip | Alıcı ne der | Birebir meydan okuma | Sonrasında sunulan yol |
|---|---|---|---|---|
| 1 | **False problem** | "we need more leads" | > maybe. But leads aren''t usually the problem. They''re the visible symptom. Before we chase volume, I''d like to see where leads are leaking. Otherwise you''ll pay twice. | Kaçağın nerede olduğunu görmek — "This is how you prevent building the wrong thing." |
| 2 | **Speed / cheap** | "we just Want something quick and cheap" | > If quick and cheap is the priority, you''ll get quick and cheap outcomes. The question is, do you want a system that looks good or a system that produces results? | > We can do a contained pilot fast, but we don''t cut the corners that protect the outcome. |
| 3 | **Tool obsession** | "are you using ChatGPT or Claude? What stack" | > Tool choice doesn''t matter to the result. Outcomes do. If we hit the outcome, the tool is invisible. If we miss the outcome, the tool names won''t save you. | > Let''s define the outcome and constraints first. Then we pick the simplest mechanism |
| 4 | **Scope creep** | "can you also add X, Y and Z?" | > We can, but that''s a scope change. If we expand, scope, timeline and cost can change too. | > we deliver the core outcome first and then we expand. — "This is how you survive delivery." |
| 5 | **Think about it** | "let me think about it" | > Yeah, so when someone tells me that, usually they mean one of three things. The priority isn''t high, the path I''ve laid out isn''t clear, or there''s a concern that hasn''t surfaced yet. Which one is it? | Cevaba göre D9''a dallan `[HİPOTEZ]` |

`[KANIT]` (tip 3 hakkında): "that instantly positions you above commodity sellers."
`[KANIT]` (tip 5 hakkında): "This is elite. Because it''s true. You''re not pushing for. Yes, you''re pulling truth forward."', 'procedure', 'call', '7.2',
   2, 502, 'ff8b34cbbf719019dd44f84a94cfcfa321bfe5046bcf1672e0fa32404b13f9d0'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/02-karar-gorusmesi-motoru.md', '§7.3',
   '7.3 Sakin baskınlık — ton kuralı [KANIT]', 'Meydan okuma **değildir**: sarcasm, arguing, gotcha, ego flex.
Meydan okuma **şudur**: "slow voice, short sentences, direct language, no extra fluff or words."
> And you don''t need to win. What you''re trying to do is clarify.

> If you feel emotional, you''re not challenging, you''re reacting.

`[KANIT]`: "operators don''t react, they redirect."', 'text', 'call', '7.3',
   1, 96, '93cbfd30f025aee20286d4db42d78103ceaa276ae76132736d7fbfb449a0de58'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/02-karar-gorusmesi-motoru.md', '§7.4',
   '7.4 Ezberlenecek iki şerit [KANIT]', '| Şerit | Birebir cümle |
|---|---|
| **Lane 1 — permission and purpose** | > Let me challenge you on that for a second. Because it impacts the result. |
| **Lane 2 — reframe** | > The real constraint isn''t X, it''s Y. |

`[KANIT]`: "These two lines will change how decision makers treat you."', 'procedure', 'call', '7.4',
   1, 82, '6e6ce5354996377a0701d9bc5e16e9167e030671b84b34f2c77ef3f9469c8a01'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/02-karar-gorusmesi-motoru.md', '§7.5',
   '7.5 Meydan okumanın koruduğu şey [KANIT]', 'Alıcı üç yoldan biriyle teklifini düşürmeye çalışır: sonucu küçültmek, süreni sıkıştırmak, kapsamı genişletmek — hepsi teklifini "sıradan bir araca" çevirir. Meydan okuma çerçeveyi korur:
> outcome, cost, priority, next step. That''s how you keep control.

---', 'procedure', 'call', '7.5',
   0, 72, 'f42b20d9b0ca0a671510372b3b616bb28c951154ebeecd36f93ace0ef0a8294a'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/02-karar-gorusmesi-motoru.md', '§8',
   '8. İTİRAZ ÖNLEME → İTİRAZ KARŞILAMA', '**Dersler:** `ilfPMKyL · Objection Prevention` ve `kzmbhxdm · Objection Handling`', 'text', 'call', '8',
   0, 23, '90b07bcadd20c7b692799bec326650825df0b4eb562aae7e15fc94a6442cde7e'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/02-karar-gorusmesi-motoru.md', '§8.0',
   '8.0 Çerçeve', '`[KANIT]` *ilfPMKyL*: "objections aren''t pushback. Most objections are simply late information. The buyer had a constraint the whole time, and you didn''t surface it early."
> That''s not an objection problem, that''s a sequence problem.

`[KANIT]`: "elite sellers don''t handle objections. They prevent them."
Psikoloji `[KANIT]`: "humans reject what feels unsafe. A buyer says no when the risk feels high, or uncertainty, maybe even effort feels high... Or maybe the decision is hard to justify internally."
Önlemenin hedefi `[KANIT]`: "make the decision safe, simple, and justifiable. Before you even ask, ask for the decision."

---', 'text', 'call', '8.0',
   4, 176, '715ad9eb2b1e305a698981e233e58855e3e339bc43fa54cb5851b898b9992351'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/02-karar-gorusmesi-motoru.md', '§8.1',
   '8.1 ÖNLEME — Ezberlenecek 3 satır (teklif ETMEDEN önce sorulur) [KANIT]', '| # | Amaç | Ders içi tam biçim | Ezber biçimi (dersin "action" listesi) |
|---|---|---|---|
| 1 | **Decision criteria** — evet için ne doğru olmalı | > If we were to move forward, what would you need to see or believe for it to be an obvious yes? | > for this to be an obvious yes. What would you need to see? |
| 2 | **Constraints** — içeride neyi engelleyebilir | > what could stop this from happening? Even if it made sense to both of us | > what could stop this? Even if it made sense |
| 3 | **Hesitation** — teklif öncesi son güvenlik | > is there anything you''re unsure about? Even though the outcomes are attractive | > Is there anything you''re unsure about that would make you hesitate? |

`[KANIT]`: "these two questions kill 80% of objections" (1 ve 2 için). 1. soru şunu açığa çıkarır: "what they value, what they fear, what they measure, what their boss or team will care about."
3. satır hakkında `[KANIT]`: "this is a magic line because it gives them a safe moment to be honest. Most objections form when buyers don''t feel safe."

**Cevabı sınıflandır `[KANIT]`:** money / time / risk / control / past pain / internal blocker. "Your job is to clarify and de-risk."

---', 'procedure', 'call', '8.1',
   3, 330, '2e98e91fce14234e5242725b9e085f15c5b88316a282e74ffa2b8da95a83ccd8'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/02-karar-gorusmesi-motoru.md', '§8.2',
   '8.2 ÖNLEME — LCDC çerçevesi (yüzeye çıkan endişeyi nötrleştirme) [KANIT]', 'Sıra: **Label → Clarify → De-risk → Confirm**

| Endişe | LABEL | CLARIFY | DE-RISK | CONFIRM |
|---|---|---|---|---|
| **Bütçe** — "budget might be tight" | > okay, budget constraint. | > is it not allocated or can''t justify? | > That''s why the next step is small. We can run A diagnostic or pilot to create certainty before we roll anything out. | > If the pilot proves X, is the budget still a blocker? |
| **Legal** — "legal might block it" | (etiket) | > what specifically would legal be concerned about? Is it data handling? Is it permissions? Is it compliance? | > If we keep it within your existing stack and avoid sensitive data | > does that remove the concern? |
| **Araç** — "we already have a tool / we already have AI" | (etiket) | > Got it. What outcomes does that tool actually deliver? | (saldırma — sonuca dön) | — |

`[KANIT]` legal hakkında: "Vague blockers kill deals. Concrete blockers can be designed around."
`[KANIT]` araç hakkında: "this is rarely real. What it usually means is they don''t use it properly, it doesn''t produce the outcome they need. They don''t even trust implementation, and they want to avoid another change."
`[KANIT]`: "You''re not attacking the tool. You''re returning to the only thing that matters, outcomes."', 'procedure', 'call', '8.2',
   3, 349, '29c9dce73e27892b49b54cadee3b2df7b7d7d023f5ed93bc961bdda2c5633974'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/02-karar-gorusmesi-motoru.md', '§8.2.1',
   '8.2.1 İtirazsız geçiş cümlesi (önleme sonrası) [KANIT]', '> based on what you''ve said, if we can deliver outcome within time frame whilst respecting constraint, that gives you enough certainty to make a decision without risk.

`[KANIT]`: "This feels inevitable because it''s literally built from their criteria, not from yours."

---', 'text', 'call', '8.2.1',
   1, 77, '2ee2af07a57ebd9530c06c238576f257d6cc7cb48c15b60c72554e64a0eb7fda'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/02-karar-gorusmesi-motoru.md', '§8.3',
   '8.3 KARŞILAMA — Ana itiraz tablosu (birebir, doğrudan kullanılabilir)', '**Ders:** `kzmbhxdm · Objection Handling`
`[KANIT]`: İtiraz üç şeyden birini gösterir — "They''re missing information, they feel risk, or they''re testing your certainty."
`[KANIT]` görünen itiraz gerçek itiraz değildir: "it''s a placeholder for uncertainty, fear of the change that you''re proposing. Maybe it''s a lack of priority for them or a lack of authority... or they know that there''s going to be some internal politics."
**Kural 1 `[KANIT]`:** "never answer an unclear objection. You need to clarify first."
**Sıra `[KANIT]`:** CLARIFY → ISOLATE → REFRAME → CONFIRM. "No arguing, no long speeches or over talking."

| # | İtiraz | 1. CLARIFY (netleştir) | 2. ISOLATE (tek engel mi) | 3. REFRAME (anlamı değiştir, olguyu değil) | 4. CONFIRM (oturdu mu) |
|---|---|---|---|---|---|
| 1 | **"It''s too expensive"** | > totally fair. Is it expensive relative to budget or is it expensive relative to perceived value? | > If the value is clear and the path is low, risk is budget still the blocker. | > The real question isn''t price, it''s whether it''s cheaper than the cost you''re already paying monthly. From what you''ve said, you''re leaking, roughly [<MALİYET>]. And that''s why we can start with a contained pilot. | > If we keep it contained and prove the outcome first, does this remove the price concern? |
| 2 | **"We don''t have the time right now"** | > When you say time, do you mean your team is overloaded or you don''t want another project? | > If this required minimal amount of time from your team, could we move forward | > The point of this is to give you time back. That''s why we scope it so your input to the deliverables are light and our outcomes are measurable. | > So if we keep the inputs to just two inputs, I''d need to get the work done, we''d handle the rest. Can we take the next step? |
| 3 | **"We already have a tool for that"** | > Got it. So what outcome was that tool meant to deliver and is it still delivering this outcome today? | > If it''s not delivering the outcome, would you be open to a better path? Not a better tool, a better path. | > Tools don''t matter if the outcome is missing. That gap is what''s costing you. We''re not here to replace tools for fun. We''re here to remove the bottleneck. | > if we could prove the outcome without disrupting what you already use. Is that fair? |
| 4 | **"I need to think about it"** | > Of course, when someone tells me this usually or two things, priority, risk or missing information, which one is it? | > So if we solve that, are you comfortable moving forward? | > Thinking is Fine. I just don''t want you to be stuck in limbo. Let''s get the real concern on the table so you can decide cleanly. | > What would you need to see to make it an obvious yes or no? |
| 5 | **"Now is not a good time"** *(derste "Objection 6" olarak numaralanmış)* | > Is that because of budget cycles, workload, or is it just not a priority yet? | > If timing was ideal, would you do it? | > If that cost is happening monthly, then doesn''t delaying it have a price? The clean move here is to run a small diagnostic now so when that timing opens, you''re ready. | > Would it make sense to at least map it out now so you''re not starting from zero later? |', 'procedure', 'call', '8.3',
   4, 892, '5d17140ff55698161f75fc7078e069eb9768c99eb4430c2f936e3964109fd036'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/02-karar-gorusmesi-motoru.md', '§8.3.1',
   '8.3.1 Genel amaçlı netleştirme kalıpları [KANIT]', '> When you say [itiraz], do you mean A or B?

> Help me understand what part concerns you. Is it about budget, risk, timing or confidence?

*Türkçe:* İşin adı: "you''re trying to turn fog into something real."', 'text', 'call', '8.3.1',
   0, 58, 'be6d674006e73a179a6469e6e42a1c4c0960d87d1d5bef9aa38e5417e601ed64'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/02-karar-gorusmesi-motoru.md', '§8.3.2',
   '8.3.2 Genel amaçlı izolasyon kalıpları [KANIT]', '> If we handle that, is there anything else stopping you?

> Assuming that''s resolved, are you comfortable taking the next?

> Is this the main blocker?

*Türkçe:* "it prevents you from trying to fix five things when only one thing actually matters."', 'text', 'call', '8.3.2',
   0, 70, '512425b041d01d1c07cec927b5f7d4950b16941fd8c64ee57ffe0a9f02caee62'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/02-karar-gorusmesi-motoru.md', '§8.3.3',
   '8.3.3 Yeniden çerçeveleme eksenleri [KANIT]', '| İtiraz türü | Hangi eksene çevir |
|---|---|
| Price | cost of inaction, risk reduction |
| Time | time saved, minimal burden, pilot |
| Tool overlap | outcome gap + usage reality — "Do they actually use that tool? Because if they did, would they actually have this problem?" |
| Think about it | missing certainty — "this is on you to give them the criteria" |', 'procedure', 'call', '8.3.3',
   0, 101, 'f36cff89d8e1f357d41b84d4e2b7ec271edbad5895857d635d5642dffd9b8876'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/02-karar-gorusmesi-motoru.md', '§8.3.4',
   '8.3.4 Onaylama kalıpları [KANIT]', '> does that address it Fair? So we can agree the next step is

**Dallanma `[KANIT]`:** Oturmadıysa → CLARIFY''a geri dön ("you loop back to clarify").', 'procedure', 'call', '8.3.4',
   1, 42, '1874cfabac575f305ce4ebc7bf0172736123938aba3bd8822a86187e7dbf42b4'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/02-karar-gorusmesi-motoru.md', '§8.3.5',
   '8.3.5 Aşırı konuşma kilidi [KANIT]', '> after you reframe, you should stop. Silence is actually part of the control and over talking signals insecurity and decision makers don''t trust insecure', 'text', 'call', '8.3.5',
   0, 43, 'b2ea01a4dce46a54fb44400697daa4059a4744a0bfef89701a55fdd0a84ffd0e'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/02-karar-gorusmesi-motoru.md', '§8.3.6',
   '8.3.6 Döngüden çıkış — doğru hamle bazen diskalifiyedir [KANIT]', '> No worries. It sounds like this isn''t a priority right now. If anything changes, hit me up and we can revisit. If you''d like, I can send a short summary so it''s easy to pick up later.

*Türkçe:* "What this does, it maintains status and protects your time."
**Motor eşiği `[HİPOTEZ]`:** Aynı itiraz CLARIFY→CONFIRM döngüsünü ikinci kez tamamlamadan geri dönüyorsa, üçüncü tura girme — yukarıdaki diskalifiye cümlesine geç. (Ders sayı vermiyor; sadece "don''t continuously keep going through the loop" diyor.)

---', 'procedure', 'call', '8.3.6',
   0, 143, 'eeb3280b4d33eb82ff414aafe0a1f644a0c8016de5ef1a72674da0c05d786e01'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/02-karar-gorusmesi-motoru.md', '§9',
   '9. TAAHHÜT MÜHENDİSLİĞİ (Commitment Engineering)', '**Ders:** `UXM1QkBn · Commitment Engineering`', 'text', 'call', '9',
   0, 13, 'cb8bfa1568ebbd59ec4c6bfb328abda3152146c61b33b1da1956ae4144f06ae9'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/02-karar-gorusmesi-motoru.md', '§9.0',
   '9.0 Tanım', '`[KANIT]`: "a decision call is not a good conversation. What it actually is, it is a purpose driven conversation that ends with a locked next step. Not I''ll think about it, not send me info, not we''ll talk internally. A specific next step on the calendar with clear ownership."
Psikoloji `[KANIT]`: "people don''t commit to big, they commit to clear." Karar vericiler şu durumlarda taahhütten kaçar: sonraki adımın kendisi riskli görünüyor, kapsam belirsiz, kendi taraflarındaki efor çok, sonuç belirsiz.
`[KANIT]`: "you don''t sell a rollout first. What you should do is you sell the next logical step that reduces risk and increases certainty."', 'procedure', 'call', '9.0',
   3, 179, 'ed44b5841c53639610c743bf2d543c51a8daa65601abeb473ffd783872643fbc'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/02-karar-gorusmesi-motoru.md', '§9.1',
   '9.1 Taahhüt merdiveni — üç basamak [KANIT]', '| Basamak | Ne zaman kullanılır | Çıktısı (birebir) |
|---|---|---|
| **Audit / Diagnostic** (clarity step) | Problem gerçek ama dağınık; bir plana ihtiyaçları var; çok paydaş var; veri/süreç haritalanmalı | > here''s exactly what''s broken and what to do in what order |
| **Pilot** (proof step) | Sonuç istiyorlar ama riskten korkuyorlar; hızlı bir kazanca ihtiyaç var; ölçeklenmeden önce inanç gerekiyor | > we prove the outcome in a contained scope |
| **Rollout** | Kanıt zaten var; aciliyet yüksek; operasyonu başlatmak istiyorlar | > we install it across the business and maintain it |

**Başparmak kuralı `[KANIT]`:** "If they''re uncertain, don''t push for a full rollout. What you do is you pull them down the ladder."', 'procedure', 'call', '9.1',
   1, 202, 'e5a72c651c6e458a39b8507166b431eae586d646cd05ac67cae26f7c63fb5019');

insert into skill_chunks (version_id, doc, section, heading, body, kind, engine, step, evidence_count, token_estimate, sha256)
values ((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/02-karar-gorusmesi-motoru.md', '§9.2',
   '9.2 Basamak seçimi — içinden çalıştırılan karar ağacı [KANIT]', 'Ders bunu görüşme sırasında **kendine** soracağın 4 soru olarak verir:

| Soru | EVET ise | HAYIR ise |
|---|---|---|
| Are they clear on the problem and ready? | Pilot ya da doğrudan Rollout | Audit / Diagnostic |
| Do they have fear, low trust, or you sense some internal blockers? | Pilot | Mümkünse doğrudan Rollout |
| Is the outcome measurable quickly? | Pilot | Büyük ihtimalle Audit / Diagnostic |
| Is there a decision maker and budget clarity? | (devam) | Audit / Diagnostic — hizalanma ve içeride savunulabilirlik yaratmak için |', 'procedure', 'call', '9.2',
   0, 150, 'b2f63ff00535e10f81cc7322f298096aed832b6433af93e4faf9c8516fdb442a'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/02-karar-gorusmesi-motoru.md', '§9.3',
   '9.3 Taahhüt senaryosu — birebir [KANIT]', '> based on everything you''ve told me, the clean next step is to pilot the lead capture system first. So not a full rollout. And we do this to reduce risk and give you certainty. If it proves the outcome, then we''ll decide whether to expand. Does that make sense?

*Türkçe:* "lead capture system" yerine kendi `<MEKANİZMA>`nın en dar dilimini koy. Bu cümle sonraki adımı "güvenli, mantıklı, kontrollü" konumlar — tuzak değil.', 'procedure', 'call', '9.3',
   0, 118, '7dfbf713ca98ba5e65c98f3b1c10b9c12c559927a7b2991043f73688e925588a'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/02-karar-gorusmesi-motoru.md', '§9.4',
   '9.4 Takvim kapanışı — 5 adım, sırayla [KANIT]', '| # | Adım | Birebir cümle | Kural |
|---|---|---|---|
| 1 | **Confirm agreement** | > Sounds like the next step is capturing the leads coming in on your website, agreed? | — |
| 2 | **Define what happens next** — tek cümle | > In that pilot, we''ll do X to produce Y within Z days. | "That is it." |
| 3 | **Assign ownership** — muğlaklık yok | > on my side I''ll [senin sorumluluğun] on your side I''ll need [onların sorumluluğu] | `[KANIT]`: "If ownership is unclear, the next step is not going to happen." Onlardan tipik olarak: introductions, access, approvals, data |
| 4 | **Takvime şimdi koy** | > Let''s book it while you''re here. Are you upfront with your calendar > I can do Tuesday 11am or Wednesday 3pm which works | `[KANIT]`: "Options create motion by the way open ended questions create delay. You don''t want to go ahead and give them a complete choice of the entire calendar." |
| 5 | **Confirm the commitment** | > Perfect, I''ll send the invite now. Once that''s booked I''ll send you a short recap so your team can get aligned | — |', 'procedure', 'call', '9.4',
   2, 291, '43faa8aefcd6cf57a45176553ecfdf1bc7930b71fe539c1e4b494944f9c476a4'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/02-karar-gorusmesi-motoru.md', '§9.5',
   '9.5 İki taahhüt katili ve düzeltmeleri [KANIT]', '| Katil | Birebir düzeltme |
|---|---|
| **"Send me something first"** | > Happy to. What I don''t want is you reading a doc and it going nowhere. Let''s book a 15 minute slot now and I''ll send you a summary to support that. |
| **Killer 2** — *(derste "an awfully common one" deniyor; adı transkriptte geçmiyor. Düzeltme cümlesinden anlaşıldığı kadarıyla: "içeride/ortağımla konuşmam lazım" tipi bir taahhüt erteleme)* `[HİPOTEZ]` — düzeltme cümlesi `[KANIT]` | > makes sense. Let''s go ahead and book a short call with them on it so I can answer questions directly. Otherwise it becomes a messy game of retelling. |', 'procedure', 'call', '9.5',
   1, 171, '2a55d58d036bac2ec60fa714bc10f77e343986ad7f0900daa1bef2bc380f191e'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/02-karar-gorusmesi-motoru.md', '§9.6',
   '9.6 Görüşme sonrası özet — taahhüdün parçası [KANIT]', '`[KANIT]`: "this actually stops internal death after the call". Kısa özet şunları içermeli: the problem, the quantified cost, agreed next steps, date and time, what you owe and what they owe.
Neden `[KANIT]`: "retelling distortion... creates internal confusion and you kind of get this buyer''s remorse."
> Remember tools don''t survive, retelling outcomes do. So the recap must be outcome first orientated.

(Tam 8 satırlık yapı için → Bölüm 11.)', 'procedure', 'call', '9.6',
   2, 124, 'a54eb298a1fffd2b06d1008fd49829b657345ac4ccf488bd50a0b64165bbc847'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/02-karar-gorusmesi-motoru.md', '§9.7',
   '9.7 Ezberlenecek operatör cümlesi [KANIT]', '> The call isn''t complete until the next step is booked.

*Türkçe:* "Not because you''re pushy, because without a next step nothing happens."

---', 'text', 'call', '9.7',
   0, 41, 'a120babfe5772ebe70767fbf1367554f72102ee9417bde1fa0d9dbf953600708'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/02-karar-gorusmesi-motoru.md', '§10',
   '10. TEKLİF DİSİPLİNİ (Proposal Discipline)', '**Ders:** `yyEb2XrU · Proposal Discipline`', 'text', 'call', '10',
   0, 12, '82c0a41ef1f812ab015b784a9bb68aaf6f0c001f2cb38ca677538919fba310c9'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/02-karar-gorusmesi-motoru.md', '§10.0',
   '10.0 Kural', '`[KANIT]`: "Proposals don''t close deals. Decisions close deals. A proposal is just a document that supports a decision that''s already 80% made."
> You don''t send proposals to convince, you send proposals to confirm.', 'text', 'call', '10.0',
   1, 60, 'f9725bbe243ab8341448500104514dae9261a2b00e3ff7c9949a6180a0e161c2'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/02-karar-gorusmesi-motoru.md', '§10.1',
   '10.1 Teklif gerekli mi — gereklilik testi [KANIT]', 'En az biri doğruysa gönderirsin:
1. Görüşmede birden fazla paydaşın ihtiyacı olduğu belirlendiyse
2. Satın alma (procurement) gerektiriyorsa / resmî bir iç süreç varsa
3. Kapsamın netlikle yazılması gerekiyorsa
4. Hizalanmadan **sonra** kendileri istediyse

**Erken (premature) sayılır `[KANIT]`:** Görüşmede şunlar hizalanmadıysa — problem, nicelenmiş maliyet, sonuç, zaman çizelgesi, karar yolu. "That''s not being thorough, that''s losing control."', 'procedure', 'call', '10.1',
   1, 125, 'dd703c6c7cc6f56411a6fed1d77715826f19bfdc162544c5c86abe473a855907'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/02-karar-gorusmesi-motoru.md', '§10.2',
   '10.2 Teklif tuzağı [KANIT]', 'Teklifin **teşhis, bağlam, karar kriteri veya risk kontrolü yerine geçmeye** başladığı an tuzağa düşmüşsündür. Alıcının gördüğü şey şuna dönüşür: "Here''s a service and here''s a price" → "you just become a line item."
> The goal is to not send proposals. The goal is send a decision document.

**Karar belgesi şunu okutur `[KANIT]`:** the problem you confirmed, the cost you quantified, the outcome you agreed, the path you chose, the constraints you respected, the next step you booked.
`[KANIT]`: "That way it can''t be compared on price alone."', 'procedure', 'call', '10.2',
   2, 152, 'cf3c62f90c7e3f6305cb128ff6f02e006579d3e41d98a69f3c68784472f0cee9'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/02-karar-gorusmesi-motoru.md', '§10.3',
   '10.3 Altın kural ve isteme cevabı [KANIT]', '> no proposal without a calendar

Teklif istendiğinde birebir:
> Absolutely, I''ll send it. Let''s book 15 minutes now to review it so it doesn''t end up sitting in your inbox.

Ardından iki slot: > Two slots tomorrow, 11am or 3pm
**Dallanma `[KANIT]`:** "if they won''t book. Understand this, they are not serious and what you''ve done is you''ve just saved yourself time." → D13.
Gerekçe `[KANIT]`: "once it leaves your hand it enters internal politics most likely and even inbox chaos."', 'procedure', 'call', '10.3',
   2, 135, '21e74379b20e79d25678e790f742feb03a0aaad019bd6fe3309e344ab224108d'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/02-karar-gorusmesi-motoru.md', '§10.4',
   '10.4 Teklif yazım kuralları — 5 madde [KANIT]', '| # | Kural | Birebir örnek / gerekçe |
|---|---|---|
| 1 | **Başlığa sonucu koy** | "AI automation proposal" **değil**. Bunun yerine: > reduce lead response time by sub 5 minutes in 14 days / > stop missed follow ups and recover lost bookings — "If the title is outcome based, the brain reads value first." |
| 2 | **Teşhis tek sayfa** | İlk bölüm: ne anlattıkları, mevcut durum, kırılma noktası, nicelenmiş maliyet, neden şimdi. "it makes it feel like the proposal is bespoke and already anchored in their reality." |
| 3 | **Kapsam kutusu (scope box)** | Net dahil/hariç listesi. "most price comparison happens when scope is ambiguous... ambiguity invites negotiations, whereas clarity shuts it down." |
| 4 | **Risk kontrol merdiveni** | diagnostic → pilot → rollout. "you''re not selling them everything, you''re de risking their decision... process beats freelancers." |
| 5 | **Karar kriteri satırı** | > This makes sense if you care about X and want Y by Z. — "now the proposal is a filter and it''s not a pitch." |', 'procedure', 'call', '10.4',
   0, 284, '05931b6b970a28763358c33eeeeddb907590c196271d1362366a0d82a57d131e'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/02-karar-gorusmesi-motoru.md', '§10.5',
   '10.5 Teklifin içeriği — fazlası yok [KANIT]', 'outcome · problem recap and cost · proposed next step · scope · timeline · owner inputs (what you provide, what they provide) · investment (`<FİYAT>` ve ödeme koşulları) · decision step.
> No essays, no long list, no filler.', 'text', 'call', '10.5',
   0, 63, 'fb44d40865b247cbb51d3ba2b62b2e29346b65584febd81ac92497ab04bddbb5'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/02-karar-gorusmesi-motoru.md', '§10.6',
   '10.6 Gönderirken eklenecek mesaj [KANIT]', '> sent, don''t review it alone. It''s designed to be a walkthrough in 10 to 15 minutes so we can align and decide and then we''re still on for [tarih ve saat]', 'text', 'call', '10.6',
   0, 44, '0b7ae1dd97bb5eed0cdf1d355345a89d571e8e11e7b99a22cacd09adc7f98c0f'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/02-karar-gorusmesi-motoru.md', '§10.7',
   '10.7 İnceleme görüşmesinde ne yaparsın [KANIT]', 'Slayt sunmazsın. Yaptığın: sonucu ve maliyeti teyit etmek, kapsam sınırlarını tekrar yürümek, sonraki adım ve sahipliği teyit etmek, karar istemek.
`[KANIT]`: "always make sure that you get whoever needs to weigh in on the call. So it doesn''t become a game of multiple calls."', 'procedure', 'call', '10.7',
   1, 77, '5ff1a127399f3702ed23d5de9a7423e12e16b0a2edb22b765d59591a033709ea'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/02-karar-gorusmesi-motoru.md', '§10.8',
   '10.8 İki teklif katili [KANIT]', '| Katil | Birebir cevap |
|---|---|
| **"Just send me pricing"** | > happy to. But price without scope is meaningless. I want you to understand two people can say website and they could mean completely different deliverables. Let me send you the outcome, the scope and the investment so it''s clean. → sonra takvim adımına dön |
| **"We''re just getting a few quotes"** | > makes sense. Just make sure you''re comparing outcomes and scope, not labels. If you want, tell me what they''re quoting and I can tell you what''s missing. — "That''s authority without aggression." |

---', 'procedure', 'call', '10.8',
   0, 160, 'd0f19dcde3a7be94cd07dcdc96be575c8ba7c5a01a387032f9e802bc98c87d8e'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/02-karar-gorusmesi-motoru.md', '§11',
   '11. GÖRÜŞME SONRASI (Post-Call Follow Through)', '**Ders:** `waxH48FI · Post-Call Follow Through`', 'text', 'call', '11',
   0, 14, '19c675b1b376838bcc6bcfffd0ea5f455313f1bbe5c6c3921785c07d0429a22d'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/02-karar-gorusmesi-motoru.md', '§11.0',
   '11.0 Kural', '`[KANIT]`: "Most deals don''t die on the call, they die after the call."
> Your recap is not gratitude. Your recap is control. A good recap makes the next step inevitable.

Yeniden anlatım neden öldürür `[KANIT]`: alıcı seni içeride yanlış basitleştirir — "some AI thing, automation guy, website thing, and accuracy dies."', 'text', 'call', '11.0',
   2, 90, 'c0e4125fc986879864b130e4fdc9b8e8787810381706ded720e425d6b799ff58'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/02-karar-gorusmesi-motoru.md', '§11.1',
   '11.1 Özet e-postası — 8 satır, bu sırayla [KANIT]', '**Konu satırı: önce sonuç.** Birebir örnek:
> recap plus next steps. Reduce missed follow ups book Tuesday 11am

| # | Satır | İçerik kuralı |
|---|---|---|
| 1 | **Decision context** | Tek cümle: bu görüşmeyi neden yaptılar |
| 2 | **The real problem (diagnosis)** | Büyük paragraf yok; madde işareti olabilir, kısa ve net |
| 3 | **The cost quantified** | Zaman / para / risk / itibar — **en az bir sayı zorunlu** |
| 4 | **The desired outcome** | Zamana bağlı: öncesi, sonrası, süre |
| 5 | **Constraint / decision criteria** | Evet için neyin doğru olması gerektiği |
| 6 | **The next step, locked** | Tam olarak ne olduğu **ve** ne ürettiği |
| 7 | **Ownership** | Sen vs onlar — ne borçlusun, ne borçlular |
| 8 | **Calendar confirmation** | Tarih, saat, kimlerin katılacağı |

`[KANIT]`: "No fluff, no thanks for your time. You can be polite, but don''t waste pixels."', 'procedure', 'call', '11.1',
   1, 243, '5412e255bd7807058f305561aa857d679b5c37bb63f72b88ca56e160eafe4b07'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/02-karar-gorusmesi-motoru.md', '§11.2',
   '11.2 İki pro hamle [KANIT]', '**Pro hamle 1 — iletilebilir paragraf** (telefon oyunu ölümünü engeller):
> summary for anyone else involved. We''re addressing problem currently costing number with a contained pilot audit to prove outcome before any rollout.

**Pro hamle 2 — girdiler için hafif son tarih:**
> Please share X by Friday so we can hit the pilot timeline.

`[KANIT]`: "deadlines create motion without pressure."', 'text', 'call', '11.2',
   1, 109, 'b32e90523cc771b45087837a1706578d78ae9269f93390763b240a3c61bc950d'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/02-karar-gorusmesi-motoru.md', '§11.3',
   '11.3 Neden bu bölüm atlanmaz [KANIT]', '> students win the call and they lose the follow through and that means you didn''t win anything. The recap is where operators keep deals alive.

---', 'text', 'call', '11.3',
   0, 42, '16e3d34e20cc7c5577e11579d176037a9d23e2b9ea6f4d16089546015d8b9d18'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/02-karar-gorusmesi-motoru.md', '§12.0',
   '12.0 Çerçeve', '`[KANIT]`: "Sales is about selection. High performers don''t win because they close everyone. They win because they protect time, protect reputation and keep a clean pipeline."
Zayıf müşteri adayının gizli maliyeti `[KANIT]`: endless messages, scope creep, delayed payments, sonuç emek isteyince kızmak, itibar riski, duygusal yıpranma.
> the deals you don''t take determine genuinely the quality of your life', 'text', 'call', '12.0',
   2, 114, '75fa85cce886d8ab1c1a612c412709a665447f713285b6c7616ac756e64338df'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/02-karar-gorusmesi-motoru.md', '§12.1',
   '12.1 Yedi çıkış kriteri — biri bile varsa D13 [KANIT]', '| # | Kriter | Tanım (birebir) |
|---|---|---|
| 1 | **No priority** | > They like the idea, but it''s not urgent. |
| 2 | **No timeline** | > Someday is not a deal. |
| 3 | **No ability to buy** | > They don''t have no authority. No budget path, no approvals. |
| 4 | **No respect for process** | > They won''t book follow ups, they won''t provide any input |
| 5 | **Price only mindset** | > They only compare on cost, not outcome. |
| 6 | **Misalignment** | > It''s just a wrong fit. You can''t deliver the outcome they want cleanly. |
| 7 | **High friction early** | > If it''s hard before money, it''s going to be hell after money. |

`[KANIT]`: "Take these as operator rules, not emotions."', 'procedure', 'call', '12.1',
   1, 192, '7082f7edec385be821feeb49c89a74309735b575e4bc9f0fcb1bd933d1833823'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/02-karar-gorusmesi-motoru.md', '§12.2',
   '12.2 Çıkış merdiveni — 4 adım [KANIT]', '| Adım | Ne yaparsın | Birebir cümle |
|---|---|---|
| 1 | **Clarify reality** | > Just so I''m accurate. Where does this sit on your priority list? |
| 2 | **Offer the clean path** | > If it''s a priority, the next step is X and we''ll lock it in on the calendar. |
| 3 | **Disqualify** (taahhüt vermiyorlarsa) | > No worries. It sounds like this isn''t live enough to act upon right now. |
| 4 | **Leave a door open** (statünü korur) | > If that changes, reach out and we can pick it back up. |

Sonrası `[KANIT]`: "you never chase, you never argue, you never follow up 12 times, hoping they become serious. You just leave it at that."', 'procedure', 'call', '12.2',
   1, 176, '9a4aef533dcea2ecfe0e60f50375d458f878ed667d70342986a1318f22e4e0b0'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/02-karar-gorusmesi-motoru.md', '§12.3',
   '12.3 Beş çıkış senaryosu — birebir [KANIT]', '| # | Tetikleyici | Birebir çıkış cümlesi |
|---|---|---|
| 1 | **Öncelik değil** | > totally fair. From what I''m hearing, this isn''t a priority right now. I''d not like to take your time. If it''s not live, if it becomes urgent later, message me and we''ll reopen it. |
| 2 | **Zaman çizelgesi yok** | > makes sense. Without a timeline, it''s hard to do this properly. Let''s pause it when you have a date. You want this solved by, feel free to give me a call and we can move forward. |
| 3 | **Yetki yok** | > Got it. It sounds like someone else would need to sign off. The clean next step is we get them on a short call. If that''s not possible, we should pause until it is. |
| 4 | **Sadece fiyat / teklif toplama** | > if you''re choosing purely on lowest price. I''m not the best fit. We focus on outcome and control. I don''t want to win a deal if I can''t win on quality. |
| 5 | **Hayalet / takip etmiyor** | > I''m going to close this out for now so it doesn''t sit open. If you want to restart. Just reply with a time that works well and we''ll pick it up from there. |

`[KANIT]` 5. hakkında: "That line is powerful, by the way. I''m going to close this out. It signals you''re not waiting around."', 'procedure', 'call', '12.3',
   1, 332, '099813657fff452f2a66c3da738ea222213a70de4ba3977b4dcb4228cb6ab4d9');

insert into skill_chunks (version_id, doc, section, heading, body, kind, engine, step, evidence_count, token_estimate, sha256)
values ((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/02-karar-gorusmesi-motoru.md', '§12.4',
   '12.4 Köprüleri yakmadan çıkma [KANIT]', '- Asla kişiselleştirme; **prosedürel** tut.
- "Not now" dili kullan, "your bad" dili değil. > you''re not rejecting them, you''re protecting the process
- Temiz bir geri dönüş kapısı bırak: > When X is true, we can move. — X örnekleri: "when budget is allocated" / "when the decision maker is involved".

`[KANIT]`: "Nurture is for content. Sales is for decision."

---', 'procedure', 'call', '12.4',
   1, 102, '2a13c1cf2976bbce21b186f2d1e2e06b96bbd7893f9c448f7a8bab15073237b7'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/02-karar-gorusmesi-motoru.md', '§13',
   '13. PUAN KARTI (Scorecard) — çalıştırılabilir kontrol listesi', '**Ders:** `RPM72U4M · Scorecard`
`[KANIT]` — Eğitmen bu dersi şöyle sunar:
> I want you to keep this next to you on every call. Print it, screenshot it, memorize it. This is the live order of a real decision maker conversation. I''ll, let the video run for a bit. Feel free to pause it and write down what''s on the screen.

**Uyarı `[KANIT]`:** Puan kartının **içeriği sesli okunmamıştır** — ekranda gösterilmiştir, dolayısıyla transkriptte yoktur. Aşağıdaki tablo, dersin kendi tarifine sadık kalarak (`"the live order of a real decision maker conversation"`) *ev343gwu*''nun 13 canlı adımından ve her dersin kendi kontrol noktalarından **yeniden inşa edilmiştir**. Derleme `[HİPOTEZ]`; her satırın içeriği kaynağıyla `[KANIT]`.', 'procedure', 'call', '13',
   3, 202, '86022be340caf95c0a4888997564dd11be1e183ac39f911b74435cfbb492e1c7'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/02-karar-gorusmesi-motoru.md', '§13.1',
   '13.1 CANLI PUAN KARTI — görüşme sırasında işaretle', '| # | Aşama | GEÇTİ kriteri (işaretle) | KALDIYSA hareket | Kaynak |
|---|---|---|---|---|
| 1 | **Call Control** | ☐ Süre teyit edildi ☐ Gündem söylendi ☐ Görüşme çıktısı iki uçlu tanımlandı ☐ Yönetme izni alındı ☐ 2 mikro-evet | Çerçeveyi baştan kur; kuramıyorsan sohbete dönme — yeniden randevu | *iBfWjTFg* |
| 2 | **Diagnose** | ☐ Surface ☐ Mechanism ☐ Impact ☐ Attempts ☐ Priority ☐ "Let me make sure I get this right" özeti onaylandı | Eksik katmana dön; altın soruları kullan; **pitch yok** | *y7Od6Ha0* |
| 3 | **Quantify** | ☐ Anchor ☐ Frequency ☐ Magnitude ☐ 30 günlük projeksiyon ☐ "is that fair or am I missing something?" onayı ☐ Ortada bir sayı var | "That''s not too bad" duyduysan maliyet hâlâ sis → şerit değiştir | *B7qro138* |
| 4 | **Qualification** | ☐ Fit ☐ Priority ☐ Ability ☐ Timeline ☐ Özet-onay ("is that accurate?") | Kapı düştüyse → satır 13 (Exit) | *RjZ0GTHJ* |
| 5 | **Decision Map** | ☐ Ekonomik alıcı ☐ Etkileyiciler ☐ Süreç adımları ☐ Anlaşma katilleri ☐ Harita kilitlendi ve onaylandı | Haberciyle konuşuyorsan → onaylayana giden en hızlı rotayı sor | *TS1A8X1O* |
| 6 | **Value Frame** | ☐ Mevcut maliyet ☐ Ölçülebilir + süreli sonuç ☐ Düz dille mekanizma ☐ **Araç adı geçmedi** ☐ Söyledikten sonra sustun ☐ Kapanış sorusuna evet | Araç konuşmasına girdiysen satır 7''ye geç; çerçeve tutmadıysa 2/3''e dön | *oAsDFGO7* |
| 7 | **Challenge** (gerektiğinde) | ☐ Anchor ☐ Permission ☐ Reframe with a reason ☐ **Daha iyi yol sunuldu** ☐ Ton sakin, cümleler kısa | Daha iyi yolu sunmadıysan meydan okuma değil sürtünme ürettin | *CJlRsgNg* |
| 8 | **Objection Prevention** (teklif ÖNCESİ) | ☐ "what would you need to see" soruldu ☐ "what could stop this" soruldu ☐ "anything you''re unsure about" soruldu | Üçü sorulmadan D10''a geçme | *ilfPMKyL* |
| 9 | **Objection Handling** (belirdiğinde) | ☐ Clarify ☐ Isolate ☐ Reframe ☐ Confirm ☐ Reframe sonrası sustun | Oturmadıysa clarify''a dön; ikinci turda da oturmadıysa diskalifiye | *kzmbhxdm* |
| 10 | **Commitment Engineering** | ☐ Doğru basamak seçildi ☐ Tek cümlelik tanım ☐ Sahiplik iki taraflı atandı ☐ **İki slot sunuldu ve takvime kondu** ☐ Davet/özet sözü verildi | Rezervasyon yoksa görüşme tamamlanmamıştır → satır 13 | *UXM1QkBn* |
| 11 | **Proposal Discipline** (sadece gerekliyse) | ☐ 4 gereklilik testinden en az biri doğru ☐ **İnceleme slotu takvimde** ☐ Başlık sonuç odaklı ☐ Kapsam kutusu var ☐ Karar kriteri satırı var | Slot yoksa gönderme; ısrar ediyorlarsa ciddi değiller → satır 13 | *yyEb2XrU* |
| 12 | **Post-Call Follow Through** | ☐ 8 satırlık özet gönderildi ☐ En az bir sayı var ☐ Sahiplik yazılı ☐ Takvim doğrulandı ☐ İletilebilir paragraf ☐ Girdi son tarihi | Özet yoksa görüşmeyi kazanmadın | *waxH48FI* |
| 13 | **Exit Rules** | ☐ 7 kriterden biri tetiklendi mi kontrol edildi ☐ Merdiven 4 adımı uygulandı ☐ Kapı açık bırakıldı ☐ Kovalama yok | Kovalamaya başladıysan kural ihlali | *LDzpbktg* |', 'procedure', 'call', '13.1',
   0, 807, '911795a388b5d78b003d011112b313ab014cf874b9e6534e8ca046f3cad4937e'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/02-karar-gorusmesi-motoru.md', '§13.2',
   '13.2 GÖRÜŞME SONU — "kazandım mı" testi (4/4 gerekir) [KANIT] cL0ouDul · The End Game', '| ☐ | Bileşen | Kanıtı ne |
|---|---|---|
| ☐ | Maliyeti olan gerçek acı ortaya çıktı | Onaylanmış bir `<MALİYET>` sayısı var |
| ☐ | Karar verici gerçek ve nitelikli | `<ALICI>` ekonomik alıcı olarak doğrulandı (ya da ona giden rota kilitlendi); dört kutu dolu + üç kapı geçildi |
| ☐ | Sonuç, içeride savunulabilir biçimde çerçevelendi | `<SONUÇ>` + `<SÜRE>` + `<MEKANİZMA>` düz dille söylendi, araç adı yok |
| ☐ | Net sonraki adım güvenceye alındı | Takvimde tarih + saat + iki taraflı sahiplik |

**4/4 değilse:** görüşme "iyi geçti" olabilir ama **kazanılmamıştır**. `[KANIT]`: "A win is not they liked you. A win is not they were interested."', 'procedure', 'call', '13.2',
   1, 181, 'c33cd219c076cd66040bc9b34ab7d6a4721117e6253e3cad7067e1242bdedaee'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/02-karar-gorusmesi-motoru.md', '§13.3',
   '13.3 KIRMIZI BAYRAKLAR — biri bile varsa puan kartı düşer [KANIT] (derleme [HİPOTEZ])', '| Bayrak | Kaynak cümle | Nereye git |
|---|---|---|
| Teşhis etmeden öneri yaptın | "if you haven''t diagnosed, you haven''t earned the right to propose" *iBfWjTFg* | D2 |
| Teşhis içinde öğretmeye başladın | "Never pitch inside discovery or diagnosis." *y7Od6Ha0* | D2 |
| Sayı yok, "ilginç" var | "If you skip this, you get interesting and maybe later." *y7Od6Ha0* | D3 |
| Dört değer şeridinin hepsini kullandın | "If you try to hit all four, you sound like marketing." *oAsDFGO7* | D6 |
| Araç/model adı söyledin | "Tool names don''t survive retelling." *oAsDFGO7* | D6 |
| Reframe sonrası konuşmaya devam ettin | "over talking signals insecurity" *kzmbhxdm* | D9 |
| Duygusal hissettin | "If you feel emotional, you''re not challenging, you''re reacting." *CJlRsgNg* | D7 |
| "İçeride konuşuruz" ile kapattın | "we''ll talk internally" taahhüt sayılmaz *UXM1QkBn* | D10 |
| Takvimsiz teklif gönderdin | "no proposal without a calendar" *yyEb2XrU* | D11 |
| Aynı kişiyi tekrar tekrar takip ediyorsun | "you never follow up 12 times" *LDzpbktg* | D13 |', 'procedure', 'call', '13.3',
   0, 292, '2a9f1d889f7d5452a2f6e619c378769eb3fe9d4b5af8f0531a2fce6802604ce2'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/02-karar-gorusmesi-motoru.md', '§13.4',
   '13.4 GÖRÜŞME SONRASI ÖZ-DEĞERLENDİRME — dört tanı cümlesi [KANIT] ev343gwu', '| Görüşmen böyle bittiyse | Bozuk olan durum |
|---|---|
| "Evet" aldın ama içeride öldü | D5 — Decision Map |
| Güzel sohbet, aciliyet yok | D3 — Quantify |
| "I''ll think about it" | D10 — Commitment Engineering |
| Zayıf adayları kovalıyor, zaman kanatıyorsun | D13 — Exit Rules |

---', 'procedure', 'call', '13.4',
   0, 80, 'a07a0e7384341079fa65a0206cfc3a8a0a6d8ba192b9a49d935e9dfc9e976633'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/02-karar-gorusmesi-motoru.md', '§14',
   '14. DERSTEN ÇIKAN AMA MOTORA GİRMEYENLER', 'Bu bölüm, transkriptte olup **görüşme akış makinesinin parçası olmayan** ya da **transkriptte eksik/bozuk olduğu için motora alınmayan** şeyleri kayıt altına alır. Motor bunlarla çalıştırılmaz; bilgi bütünlüğü için buradadır.', 'text', 'call', '14',
   0, 63, 'f841f1958190c4fc8e6a67e63c36dfe50837d4d4fd5385377dbfc1309c0ac8d2'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/02-karar-gorusmesi-motoru.md', '§14.1',
   '14.1 Bu kurs neden outreach''ten ÖNCE öğretiliyor [KANIT] cL0ouDul · The End Game', 'Gerçek sıra outreach → görüşmedir:
> In real life, sales starts with outreach. You reach out first, you earn the conversation, then you run the decision maker call. That''s the real order.

Ama bitiş noktasını bilmeden yapılan outreach nişan almaz:
> if you don''t know what the end game looks like, you will outreach with no aim. You''ll chase replies over, explain, talk to the wrong people, accept interesting as progress, and drift off.

**Motora girmedi çünkü:** Bu bir müfredat gerekçesi, görüşme adımı değil. **Ama outreach motorunun hedef tanımı budur** `[HİPOTEZ]`: her outreach''in tek amacı bir karar görüşmesi kazanmaktır.
`[KANIT]` operatör standardı: "Operators diagnose first, then they frame, then they ask for commitment."', 'procedure', 'call', '14.1',
   1, 205, '6e6cc91c94fa3e9065a804fa1d7048b2bf936e445037c32052473fe300132a65'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/02-karar-gorusmesi-motoru.md', '§14.2',
   '14.2 RPM72U4M · Scorecard dersinin içeriği transkriptte YOK [KANIT]', 'Ders 244 karakter uzunluğunda ve yalnızca "ekranda gösterileni yazın" talimatı içeriyor. Ekrandaki liste sesli okunmadığı için transkriptte hiçbir madde yok. **Bu yüzden Bölüm 13 bir yeniden inşadır**, dersin birebir puan kartı değildir. Orijinal ekran görüntüsüne erişilirse Bölüm 13 onunla karşılaştırılmalı.', 'text', 'call', '14.2',
   0, 87, '19d2bd4684c6478878567890bb45f65360674651c6f5e06dbf41107011e698ef'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/02-karar-gorusmesi-motoru.md', '§14.3',
   '14.3 H2FBl3RW · Systems > Feelings — destek kanalı mimarisi [KANIT]', 'Görüşme mekaniği değil, kampüs içi çalışma altyapısı. Motora girmedi.
- **Sales chat** — "your live battlefield": kazançlar, kayıplar, canlı konumlandırma soruları, takip zamanlaması, teklif yapısı. "If it affects your revenue, it goes here."
- **Written pathway help** — cold email, DM script, follow-up dizileri, konu satırları. Paylaşmadan önce filtre: > Did I test this on real prospects or is it still just theory? Is every line making the next line worth reading? If I read it out loud, does it sound natural and confident? — düz metin paylaş; kimi hedeflediğini, ne sunduğunu ve tek satırlık teklifini ekle.
- **Call pathway help** — sözlü olan her şey: görüşme senaryoları, rol yapma kayıtları, gerçek görüşme kayıtları, itiraz karşılama klipleri. Paylaşırken belirt: kim, görüşmenin amacı neydi, nerede kırıldığını düşünüyorsun, hangi itirazlar çıktı. > No feelings, no frustration, just data.
- **IRL pathway help** — yüz yüze: kapı kapı, networking, salon içi etkileşim, etkinlik yaklaşımları, walk-in. Belirt: neredeydin, kimdi, niyet neydi, açılışın neydi, sonuç ne oldu.

`[KANIT]`: "This structure exists for one reason. To take you from theory to real world testing to disciplined refinement to consistent revenue."', 'text', 'call', '14.3',
   1, 342, '3d9b3f79d9ca79026cc0f22aab5586c210048cd87c8cba732d07e4e9e1004ca5'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/02-karar-gorusmesi-motoru.md', '§14.4',
   '14.4 İtiraz numaralandırmasında boşluk [KANIT]', '`kzmbhxdm · Objection Handling` dersinde senaryolar 1, 2, 3, 4 ve **6** olarak numaralanmış. **"Objection 5" transkriptte hiç geçmiyor.** Bölüm 8.3''te beşinci satır olarak yer alan "now is not a good time", derste "Objection 6" başlığıyla anlatılandır. Eksik olan 5 numaralı senaryo bilinmiyor — **uydurulmadı**.', 'text', 'call', '14.4',
   0, 87, '41412327b45fb57540d536fb34d1a530f4b3bfdc7b4bd66ebbe392068541cc22'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/02-karar-gorusmesi-motoru.md', '§14.5',
   '14.5 Transkripsiyon bozuklukları — motorda birebir korundu, burada işaretlendi', '| Yer | Transkriptteki hâli | Muhtemel doğrusu `[HİPOTEZ]` |
|---|---|---|
| Karar haritası, ekonomik alıcı sorusu | "What do you when this gets approved, whose name is on the spend?" | "What happens when this gets approved…" |
| Karar haritası kilidi | "we make decision by why is that accurate?" | "we make a decision by [tarih]. Is that accurate?" |
| Peçete hesabı | "that''s 8,000amonth in leakage" | "that''s $8,000 a month in leakage" |
| Fiyat itirazı izolasyonu | "If the value is clear and the path is low, risk is budget still the blocker." | "If the value is clear and the path is low risk, is budget still the blocker?" |
| "Düşüneceğim" netleştirmesi | "when someone tells me this usually or two things, priority, risk or missing information" | "…usually [means] one or two things…" |
| Zaman itirazı onayı | "If we keep the inputs to and you can plug in a number here and handle the rest" | Konuşmacının kendi düzeltmesi hemen ardından geliyor: "So if we keep the inputs to just two inputs, I''d need to get the work done, we''d handle the rest." |
| Risk şeridi | "Does this touch? Compliance refunds disputes" | "Does this touch compliance, refunds, disputes?" |
| Taahhüt katili 2 | Katilin adı hiç söylenmemiş, sadece düzeltmesi var | İçeriden onay/ortakla konuşma erteleme (Bölüm 9.5) |', 'procedure', 'call', '14.5',
   0, 362, 'af1dac5763e4cd9e3de9faccf08bb75fbac26009285a0dfb554452dd9bfe6b56'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/02-karar-gorusmesi-motoru.md', '§14.6',
   '14.6 Dersin verdiği ama eşik/sayı olarak kullanılamayacak örnek rakamlar [KANIT]', 'Bunlar **örnektir, kural değildir**; motora eşik olarak girmedi:
- "We''ve got 15 minutes" — açılış örneği
- "six hours a week across two staff, that''s 50 hours a month" — *(aritmetik yaklaşık: 6 sa × 2 kişi = 12 sa/hafta; ders 50 sa/ay diyor)*
- "40 leads a month and 20% go cold… eight leads… worth 1,000… 8,000amonth"
- "Tuesday 11am or Wednesday 3pm" / "Two slots tomorrow, 11am or 3pm"
- "sub 5 minutes in 14 days", "next 30 days", "next 90 days", "scale of 1 to 10"
- "these two questions kill 80% of objections"
- "a decision that''s already 80% made"
- "walkthrough in 10 to 15 minutes"
- "8 to 10 questions", "8 quantification questions", "6 qualification questions", "5 challenge responses", "3 next step offers", "8 lines" — bunlar **ödev formatlarıdır** ve Bölüm 0''da o şekilde kullanılmıştır.', 'example', 'call', '14.6',
   0, 224, '8288b24a4a4d416677a51a001d97ae2824c476e6810bf03c9aa19b7572db7dd5'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/02-karar-gorusmesi-motoru.md', '§14.7',
   '14.7 Kursta atıfta bulunulan ama burada öğretilmeyen konu [KANIT]', '*CJlRsgNg · The Challenge Skill* içinde:
> Challenge links to your prototype strategy... Your prototype is there to create belief. Challenge, protect that belief.

Prototip stratejisinin kendisi bu 17 derste tanımlanmıyor. **Motorda yer tutucu bırakıldı:** meydan okuma becerisi, prototiple yaratılan inancı korur (Bölüm 7.5).', 'text', 'call', '14.7',
   0, 91, 'b5c06651b8b72b3a1e9c90535da90a2faa9ac694ad183c99a7007b1f373038b1'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/02-karar-gorusmesi-motoru.md', '§14.8',
   '14.8 Motoru kullanırken tek kişisel kural [KANIT] RjZ0GTHJ · Qualification', '> I do not want you to copy my scripts verbatim as much as you''d like to. But you have your own manner in which you communicate. The manner in which you communicate will be extremely different in the manner in which I communicate.

*Türkçe:* Bu dosyadaki İngilizce bloklar **yapıyı** verir. Kendi ağzına çevir, yapıyı bozma. `[KANIT]` *LDzpbktg*: "you really need to reword it so it comes off naturally from your own tongue."

---', 'text', 'call', '14.8',
   1, 120, 'bb15c0669b79a4c3b6472dbb026b3b392474b47dac1d5a69371f39dd7593f325'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/02-karar-gorusmesi-motoru.md', '§17',
   'KAYNAK DERS DİZİNİ (17)', '| # | Ders id | Başlık | Motorda nerede |
|---|---|---|---|
| 1 | `cL0ouDul` | The End Game | Kazanma tanımı, Bölüm 13.2, 14.1 |
| 2 | `ev343gwu` | Pure-Call Flow Ordering | Bölüm 1 (tüm durum makinesi), 13.4 |
| 3 | `iBfWjTFg` | Call Control | Bölüm 2, D1 |
| 4 | `TS1A8X1O` | Decision Map | Bölüm 3, D5 |
| 5 | `y7Od6Ha0` | Diagnosis First | Bölüm 4, D2 |
| 6 | `B7qro138` | Quantity | Bölüm 5.1, D3 |
| 7 | `RjZ0GTHJ` | Qualification | Bölüm 5.2, D4 |
| 8 | `oAsDFGO7` | Value Frame | Bölüm 6, D6 |
| 9 | `CJlRsgNg` | The Challenge Skill | Bölüm 7, D7 |
| 10 | `ilfPMKyL` | Objection Prevention | Bölüm 8.1–8.2, D8 |
| 11 | `kzmbhxdm` | Objection Handling | Bölüm 8.3, D9 |
| 12 | `UXM1QkBn` | Commitment Engineering | Bölüm 9, D10 |
| 13 | `yyEb2XrU` | Proposal Discipline | Bölüm 10, D11 |
| 14 | `waxH48FI` | Post-Call Follow Through | Bölüm 11, D12 |
| 15 | `LDzpbktg` | Exit Rules | Bölüm 12, D13 |
| 16 | `RPM72U4M` | Scorecard | Bölüm 13 (içeriği transkriptte yok — 14.2) |
| 17 | `H2FBl3RW` | Systems > Feelings | Bölüm 14.3 (motor dışı) |', 'procedure', 'call', '17',
   0, 292, '981f68c233b38d9b8a28d32ae3d1e069a7522dc2fce15ba8fefbb6b4904da29d'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/03-outreach-motoru-yazili.md', '§30',
   'NASIL KULLANILIR — 30 SANİYELİK ÇALIŞTIRMA', '1. Prospect''i **önce tracker''a yaz**, sonra dokun. → §1
2. §0.3 karar ağacından **tek bir yol** seç. Hafta 1 boyunca değiştirme. → §0
3. §3.4''teki 9 adımlı sırayla Variable Y''yi doldur. → §3
4. §4''teki şablonları Gün 1 · 3 · 5 · 7 sırasıyla gönder. → §4
5. Cevap gelirse cadence''i **anında bırak**, §5 dallarına geç. → §5
6. Gün 14''te ya randevu var ya lead kapanır. Üçüncü seçenek yok. → §1.3

**Motorun tek cümlelik yasası:**
> "Outreach is not selling. Outreach is how you earn the right to sell." `[KANIT]` `[jU73G7gz · The Three Pathways]`

---', 'procedure', 'outreach', '30',
   1, 153, 'dd222f9e0e787092ec8c50704deffc8936b23e56635a8a46adf01a9a99b09832'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/03-outreach-motoru-yazili.md', 'YER TUTUCU SÖZLÜĞÜ (sektör bağımsız çeki',
   'YER TUTUCU SÖZLÜĞÜ (sektör bağımsız çekirdek)', '| Yer tutucu | Anlamı | Derste karşılığı | Kaynak |
|---|---|---|---|
| `<ALICI>` | Karar verici insan + onun rolü | first name + "decision maker" | `[jU73G7gz]` `[NYO8E9eD]` |
| `<ACI>` | Bir sonraki adımı bloke eden **tek** sürtünme | "website problem" / "one friction" | `[NYO8E9eD · Outreach #1 Variable Y]` |
| `<SONUÇ>` | O sayfanın var oluş amacı olan iş sonucu | "one outcome" (leads, bookings, purchases, applications, inquiries) | `[GmIS3hQ1 · Follow-up #3 Variable Y]` |
| `<KANIT>` | Yargılanabilir küçük ispat parçası | "free value" / "proof proxy" / "prototype" | `[WeGOs99b]` `[Ut0BcX8v]` |
| `<LANE>` | Alıcının aksiyonu aldığı yer (sayfa/form/checkout/booking widget) | "lane" | `[H4E8purO · Email X Variable Y]` |
| `<SAYFA>` | Sürtünmenin **tam** yaşadığı yer | "page" | `[NYO8E9eD]` |
| `<FIRMA>` | İşletmenin kendini çağırdığı marka adı | "company name" | `[NYO8E9eD]` |

> ⚠ Not: `[KANIT]` (köşeli parantez) = kaynak etiketi. `<KANIT>` (açılı parantez) = ispat yer tutucusu. Karıştırma.

---', 'procedure', 'outreach', '',
   1, 282, '24022659829b4a486e5b76f39d93773154e74d9a0efa9c0e334d1682d3434a11'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/03-outreach-motoru-yazili.md', '§0.1',
   '0.1 Outreach''in tanımı — motorun ön koşulu', '| Kural | İçerik | Etiket | Kaynak |
|---|---|---|---|
| 0.1.1 | Karar vericiye ulaşmanın **sadece 3 yolu** var: Written (email + sosyal DM), Calls, IRL. Gerisi bunların varyasyonu. | `[KANIT]` | `jU73G7gz · The Three Pathways` |
| 0.1.2 | Üçünün de **tek amacı**: "Earn a decision maker conversation." | `[KANIT]` | `jU73G7gz` |
| 0.1.3 | Outreach = kapı kolu. Kapıda yaşamazsın; dokunur, açar, odaya girersin. Oda = karar verici konuşması. | `[KANIT]` | `jU73G7gz` |
| 0.1.4 | Outreach **tam olarak 3 iş** yapar: (a) alaka doğrula (niş + sonuç), (b) hızla inanç yarat (`<KANIT>`/proof proxy/prototip), (c) tek bir sonraki adım iste (kısa konuşma). Bundan fazlası = friction. | `[KANIT]` | `jU73G7gz` |
| 0.1.5 | Outreach''te **YAPMADIKLARIN**: öğretmek, tartışmak, mekanizmayı tam anlatmak, itiraz karşılamak, ilişki kurmak. | `[KANIT]` | `jU73G7gz` |
| 0.1.6 | Karar vericinin beyni gürültü dolu (personel, müşteri, nakit akışı, ego riski). Yarattığın friction ne kadar azsa erişim ihtimali o kadar yüksek. | `[KANIT]` | `jU73G7gz` |
| 0.1.7 | Yazılı outreach''in çıktısı **"Is this worth a quick call?"** cevabıdır — kapanış değil. | `[KANIT]` | `jU73G7gz` |', 'procedure', 'outreach', '0.1',
   7, 323, '967c2e942365f762e0b05cbff119feeb535d9a2a24e0f2d4c97b2b95b9993921'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/03-outreach-motoru-yazili.md', '§0.2',
   '0.2 Üç yol — karşılaştırma karar tablosu', '| Yol | Tek cümlelik kimliği | Kazandığı yer | Battığı yer | Kaynak |
|---|---|---|---|---|
| **A · Written** (email / DM) | "Fastest to scale" | Kısa yazabildiğinde, hızlı inanç yaratabildiğinde, prototip gibi bir proof proxy''ye işaret edebildiğinde. Alıcının kendini seçmesine izin veren bir filtre. | Deneme yazdığında, feature pitch''lediğinde, nerd gibi konuştuğunda, yanlış kişiyi hedeflediğinde. | `jU73G7gz` |
| **B · Calls** | "Fastest to truth" | Inbox''ı by-pass eder, gerçek zamanlı otorite yaratır, anında niteler, kontrollü eskalasyona izin verir. | Anında pitch''lediğinde, duygusallaştığında, açılış frame''ini kontrol edemediğinde, gatekeeper''ı yönetemediğinde. | `jU73G7gz` |
| **C · IRL** | "Highest trust per minute" | Güven transferi yüz yüze daha hızlı; şüpheciliği by-pass eder; sosyal ortamda karar vericiler daha açık. | Zorlama olduğunda geri teper. | `jU73G7gz` `IlGVVb0J` |', 'procedure', 'outreach', '0.2',
   0, 250, '80bce690f52f9d2fa74b7fdad771cd0d2c78212cb3464edd1f4669f880c09c53'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/03-outreach-motoru-yazili.md', '§0.3',
   '0.3 PATHWAY SELECTOR — bağlayıcı karar ağacı', '**Seçim 3 kritere dayanır:** (1) Access — doğru kişiye gerçekten ulaşabiliyor musun? (2) Speed — sinyale ne kadar hızlı ihtiyacın var? (3) Context — bu iş ispat/açıklama gerektiriyor mu? `[KANIT]` `[vBSNlJrr · Pathway Selector]`

**Ana kural:** "Pick the route that gives you the cleanest access with least friction." `[KANIT]` `[vBSNlJrr]`

**Soruları BU SIRAYLA sor:** `[KANIT]` `[vBSNlJrr]`

| # | Soru | EVET → | HAYIR → |
|---|---|---|---|
| S1 | Bu kişiye **yazılı olarak doğrudan** ulaşabiliyor muyum? | **WRITTEN FIRST** | S2''ye geç |
| S2 | Telefonla **güvenilir** şekilde ulaşabiliyor muyum? (direkt numara + işletme telefona çıkıyor + niş callable) | **CALLS FIRST** | S3''e geç |
| S3 | Fiziksel yakınlık ya da **doğal bir ziyaret sebebi** var mı? | **IRL FIRST** | **Varsayılan: WRITTEN FIRST + lead data kalitesini düzelt** ("find an email, god damn it") |

**Yol bazlı tetikleyici koşullar:**

| Yol | Şu koşulların hepsi/çoğu varsa seç | Etiket | Kaynak |
|---|---|---|---|
| Written first | Direkt email veya güvenilir DM kanalı var · mesaj netlik ve yapıdan fayda görüyor · bir prototip/ispat/hızlı fikir iliştirmek veya referans vermek istiyorsun · alıcı meşgul ve async cevap veriyor (işletme sahiplerinde çok yaygın) | `[KANIT]` | `vBSNlJrr` |
| Calls first | Direkt numara var veya işletme tutarlı cevaplıyor · hız önemli · bu hafta içinde hızlı sinyal istiyorsun · niş telefon-dostu (yerel hizmetler, klinikler) · gatekeeper''ı erimeden geçebiliyorsun | `[KANIT]` | `vBSNlJrr` |
| IRL first | Fiziksel olarak yakınsın ve gitmek tuhaf durmuyor · ilişki-odaklı niş (yerel işletme, konaklama/hospitality) · yüz yüze güven ekrandan hızlı kazanılıyor · **doğal bir ziyaret sebebi var** ("I''m just here to pitch you" değil) | `[KANIT]` | `vBSNlJrr` |

**Türkiye yerel işletme uyarlaması:** S1''in cevabı çoğu yerel işletmede "hayır" (sadece `info@` var), S2 ise genelde "evet" (esnaf telefona çıkar). Bu durumda ders **Calls First** diyor. Ama bu dosya Written yolu motorudur — o yüzden ilk hamle: **`info@` bulduysan bu "direct decision maker email" DEĞİLDİR**, karar verici mailini bul veya DM şeridine geç. `[HİPOTEZ]` (sentez; ders S1/S2 sırasını verir, Türkiye özelinde veri vermez) `[vBSNlJrr]` `[WvMkcHdT]`', 'procedure', 'outreach', '0.3',
   6, 619, 'd448c517b09259db0e629daf307a806f06422fe755c0611787ef4472acef0e33'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/03-outreach-motoru-yazili.md', '§0.4',
   '0.4 WRITTEN İÇİ ALT-ŞERİT: Email mi DM mi?', 'Written **tek** yoldur; içinde iki alt şerit var: **Email** ve **DM** (LinkedIn, IG, X, TikTok). İkisini aynı anda çalıştırmak = "I don''t have a system" sinyali. `[KANIT]` `[WvMkcHdT · Written = Email/SM]`

| Alt şerit | Şu durumda birincil seç | Etiket | Kaynak |
|---|---|---|---|
| **Email** ("professional default") | Direkt karar verici maili var (**generic `info@` DEĞİL**) · niş daha formal ve ofis tabanlı · DM erişimin zayıf veya kapalı | `[KANIT]` | `WvMkcHdT` |
| **DM** ("access default") | Gerçekten kullandıkları platformda güvenilir ulaşabiliyorsun · niş o platformda yaşıyor (ör. LinkedIn) · mailler bulunamıyor veya bounce ediyor · hıza ihtiyacın var ve informallik işe yarıyor (kısa mesaj, hızlı cevap) | `[KANIT]` | `WvMkcHdT` |

**Kararı veren tek soru:** "Where is my best chance of reaching the right person directly without friction?" `[KANIT]` `[WvMkcHdT]`
Temiz direkt mail varsa → email ile başla. Temiz + aktif DM varsa → DM ile başla. `[KANIT]` `[WvMkcHdT]`

**Cadence her iki şeritte de AYNIDIR:** Gün 1 / 3 / 5 / 7. `[KANIT]` `[WvMkcHdT]` `[Ut0BcX8v]`

**Neden işliyor (platform değil, psikoloji):** "They ignore you the first time, they notice you the second time, they respond when it becomes relevant." Cadence bu yüzden çalışır — email sihri değil, **profesyonel ısrar**. `[KANIT]` `[WvMkcHdT]`', 'procedure', 'outreach', '0.4',
   7, 369, '594268d66ba1b8c904c4d3a76fd40dc6e3aa6e970fcda43dfed5a5af4d075e9f'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/03-outreach-motoru-yazili.md', '§0.5',
   '0.5 MUTLAK YASAK: Panic Multichannel', '> Email → DM → Call → LinkedIn → WhatsApp → Instagram (hepsi peş peşe)

Bu, tek bir şey haber verir: **"Pipeline''ım yok, spesifik olarak sana ihtiyacım var."** Asla bu sinyali verme. Hafta 1''de tek yol, gerekirse **bir kez** eskalasyon, gün 14''te nurture ya da close. `[KANIT]` `[vBSNlJrr · Pathway Selector]`

---', 'gate', 'outreach', '0.5',
   1, 88, '98dc68afa256ea7e16bf81b7c7b499bcbabbbbfb28b25223ef93fdf6262c13a8'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/03-outreach-motoru-yazili.md', '§1',
   '1. CADENCE HARİTASI (The Outreach Cadence Map)', '**Motorun temel yasası:** "We run cadence, not emotion." `[KANIT]` `[reNTvFS0 · The Outreach Cadence Map]`
**Adım 0 (atlanamaz):** Her prospect **önce** tracker''a girer. Takip etmediğin an beynin "bu belki de O''dur" demeye başlar — kovalama böyle başlar. `[KANIT]` `[reNTvFS0]`', 'procedure', 'outreach', '1',
   2, 77, '0740d642a9810c4b15368cf79988b99209072a7ea22414dab7e5499a467a3a86'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/03-outreach-motoru-yazili.md', '§1.1',
   '1.1 GÜN GÜN TABLO — üç yolun tamamı', '| Gün | A · WRITTEN FIRST | B · CALLS FIRST | C · IRL FIRST |
|---|---|---|---|
| **1** | Email/DM #1 (ilk temas) | Call #1 **+ recap email** | Ziyaret #1 |
| **2** | — | — | Follow-up mesajı |
| **3** | Follow-up #2 | Call #2 | — |
| **5** | Follow-up #3 | Call #3 | **Opsiyonel** call veya tekrar ziyaret (yalnız temiz tetik varsa) |
| **7** | Follow-up #4 | Close-loop email | — |
| **7 (checkpoint)** | "Gün 7''ye kadar herhangi bir cevap var mı?" → EVET = engaged, **aynı gün** cevapla · HAYIR = **bir kez** eskale et | Aynı checkpoint | Aynı checkpoint |
| **Hafta 1 tavan** | **4 touch** | **4 touch** | **3 touch** |
| Kaynak | `reNTvFS0` `Ut0BcX8v` `WvMkcHdT` | `reNTvFS0` `P1B1OPlL` | `reNTvFS0` `IlGVVb0J` |

`[KANIT]` — tüm satırlar transkriptten birebir.

**Gün dizisi (Written first + eskalasyon):** `1 → 3 → 5 → 7 → [checkpoint] → 8 → 10 → 12 → 14`', 'procedure', 'outreach', '1.1',
   1, 240, 'bc88da12d439ca1904ab7edcf02cbd6184ec53b87358fe7d04189d62e52ab70e');

insert into skill_chunks (version_id, doc, section, heading, body, kind, engine, step, evidence_count, token_estimate, sha256)
values ((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/03-outreach-motoru-yazili.md', '§1.2',
   '1.2 ESKALASYON BÖLGESİ — Gün 8–14', '| Kural | İçerik | Etiket | Kaynak |
|---|---|---|---|
| 1.2.1 | Gün 7''de hareket yoksa **eskalasyon bölgesine** girersin: gün 8–14. | `[KANIT]` | `reNTvFS0` |
| 1.2.2 | Eskalasyon = **yol değiştirmek**. Daha sert basmak DEĞİL, double-text DEĞİL. | `[KANIT]` | `reNTvFS0` `JyW8M2wX` |
| 1.2.3 | Yaygın eskalasyon: **Written → Calls**. Gün 8 = Call 1, Gün 10 = Call 2, Gün 12 = Call 3. | `[KANIT]` | `reNTvFS0` |
| 1.2.4 | Eskalasyon **bir kez** yapılır. Sonrası dürtme değil, pipeline''a dönmek. | `[KANIT]` | `JyW8M2wX · Anti-Spam Law` |', 'procedure', 'outreach', '1.2',
   4, 150, 'c8005cb73f18815359f97bde56ea89010bc07f1f6b3c1f39dd705ba1cb6e82af'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/03-outreach-motoru-yazili.md', '§1.3',
   '1.3 GÜN 14 KAPISI — üç seçenek yok, iki seçenek var', '| Sonuç | Aksiyon | Etiket | Kaynak |
|---|---|---|---|
| Hareket VAR → booked | Decision call takvimde. Motor durur, satış modülü başlar. | `[KANIT]` | `reNTvFS0` |
| Hareket YOK → **NURTURE** | **30 gün sonra** tekrar temas. Arada hiçbir şey yok. | `[KANIT]` | `reNTvFS0` `JyW8M2wX` |
| Hareket YOK → **CLOSE** | Lead kapanır. | `[KANIT]` | `reNTvFS0` |

> "By day 14, you''ve either converted your outreach into a decision maker call or you haven''t. That''s it." `[KANIT]` `[reNTvFS0]`
> Kaçınılan beginner günahı: **"One message every day for a month."** `[KANIT]` `[reNTvFS0]`', 'gate', 'outreach', '1.3',
   5, 161, '28365a91e7ef81341a026ac4ff82256d585616a80da747e7f6e45614c6f03090'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/03-outreach-motoru-yazili.md', '§1.4',
   '1.4 "ENGAGED" TANIMI — cadence''i durduran sinyal listesi', '**Engaged ≠ booked. Engaged = hareket.** `[KANIT]` `[Ut0BcX8v · Written First Cadence]`

| ✅ ENGAGED sayılır | ❌ ENGAGED SAYILMAZ |
|---|---|
| İlgiyle cevap veriyor | Seen / read receipt, cevap yok |
| Soru soruyor | Tek kelimelik savuşturma, yol yok |
| "Send it over" / "show me" diyor | Genel "thanks", hareket yok |
| Seni doğru kişiye yönlendiriyor | |
| İtiraz ediyor (fiyat, zamanlama) **ama konuşmaya devam ediyor** | |
| Daha iyi bir iletişim yolu veriyor | |
| Müsaitlik / takvim soruyor | |
| **"Not now" bile** — eğer bir zaman çizelgesi, koşul veya doğru sonraki adım veriyorsa | |

`[KANIT]` `[Ut0BcX8v]`

**Operatör kuralı:** Engagement geldiği an tek bir şey yaparsın — onu karar verici konuşmasına çevirirsin. 40 mesajlık DM ilişkisi başlatmazsın. `[KANIT]` `[Ut0BcX8v]`
> "Text is for access, calls are for decisions." `[KANIT]` `[Ut0BcX8v]`', 'procedure', 'outreach', '1.4',
   4, 239, '78d8a15664cf5be9f296eb288007fccf09ba89f4b43a51fee27034db6e22ebdc'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/03-outreach-motoru-yazili.md', '§1.5',
   '1.5 İKİ AŞAMALI ERİŞİM — cadence ile written pathway''i uzlaştıran kural', 'Cadence Map "engagement → decision call" der. Written Pathway ise Outreach #1''de **call istemeyi yasaklar** ve micro yes ister. Bu çelişki değil, iki aşamadır:

> **Aşama 1 (Gün 1–7):** Micro yes = `<KANIT>` göndermek için izin. `[KANIT]` `[WeGOs99b]`
> **Aşama 2 (Yes Flow):** `<KANIT>` gönderilir → 1 nitelendirme sorusu → **hak edildiyse** kısa call. `[KANIT]` `[dDrZq0ai · Yes Flow]`
> Yani decision call, cadence''in çıktısı değil; **Yes Flow''un** çıktısıdır. `[HİPOTEZ]` (iki dersin sentezi)

---', 'gate', 'outreach', '1.5',
   2, 140, '1314a939995325c6e3a0ff24d935aab1f550bd1a68a2d099aa710d0745bcdebf'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/03-outreach-motoru-yazili.md', '§2',
   '2. ANTİ-SPAM YASASI — ZORUNLU TEKNİK KONTROL LİSTESİ', '> "This lesson is not advice, these are rules." `[KANIT]` `[JyW8M2wX · Anti-Spam Law]`
> Korunan iki şey: **reputation** ve **deliverability**. Kuralı kırarsan tek prospect''i değil, **tüm nişte adını** yakarsın. `[KANIT]` `[JyW8M2wX]`', 'text', 'outreach', '2',
   2, 65, 'ee80aaac56e2c28c480a14236dc29da2294c721d6fd6669fb3a7e2ed77260b06'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/03-outreach-motoru-yazili.md', '§2.1',
   '2.1 ALTI YASA — ezberlenecek', '| # | Yasa | Sayısal eşik | Etiket | Kaynak |
|---|---|---|---|---|
| **L1** | **Max one touch per day.** Bir prospect = günde **1 dokunuş**. Çift mesaj yok, aynı gün "bumping" yok, aynı gün email + DM yok. | 1 / gün | `[KANIT]` | `JyW8M2wX` |
| **L2** | **Written veya Calls: 7 günde max 4 touch.** Hafta 1''in sert tavanı. | 4 / 7 gün | `[KANIT]` | `JyW8M2wX` |
| **L3** | **IRL: 7 günde max 3 touch.** IRL yüksek güven ama yüksek risk — abartırsan "memorable" değil "that guy" olursun. | 3 / 7 gün | `[KANIT]` | `JyW8M2wX` |
| **L4** | **Hafta 1''de yolları karıştırma.** Written seçtiysen hafta 1 boyunca written. Calls seçtiysen calls. IRL seçtiysen IRL. Karıştırmak panik gibi görünür, panik cevap oranını öldürür. | — | `[KANIT]` | `JyW8M2wX` |
| **L5** | **Escalate once only.** Eskalasyon "daha sert dene" değil, **"yolu bir kez değiştir"** demektir. Hafta 2''de hareket yoksa 1 eskalasyon penceren var. Sonrası yok. | 1 eskalasyon | `[KANIT]` | `JyW8M2wX` |
| **L6** | **Gün 14 = nurture ya da close.** Nurture = **30 gün sonra** takip. "Day 27 follow-up" yok, "just checking in again" yok. | 14. gün / 30 gün | `[KANIT]` | `JyW8M2wX` |

> "Here we do sequences, not harassment. We earn access, not replies. We protect reputation at scale." `[KANIT]` `[JyW8M2wX]`', 'procedure', 'outreach', '2.1',
   7, 353, '7bdfdbd58c50c1832db01399a06865a912f3ee745f2acb781a1c78ade3a59220'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/03-outreach-motoru-yazili.md', '§2.2',
   '2.2 TEKNİK / DELIVERABILITY KONTROL LİSTESİ (gönderim öncesi)', '| # | Zorunluluk | Etiket | Kaynak |
|---|---|---|---|
| T1 | **Link:** Gerçek domain kullan. **Tracking link YOK. Kısaltıcı (shortener) YOK. Tuhaf redirect YOK.** | `[KANIT]` | `NYO8E9eD · Outreach #1 Variable Y` |
| T2 | **Tek link.** Üç link + duvar gibi metin = şüphe + tıklama kaybı. `<KANIT>` tek şey, tek yerde olacak. | `[KANIT]` | `dDrZq0ai · Yes Flow` |
| T3 | **Attachment yok.** Login yok, erişim talebi yok, kurulum yok, form yok. `<KANIT>` **view-only** olacak. | `[KANIT]` | `dDrZq0ai` |
| T4 | **Subject line''da plain text kazanır.** Üst üste noktalama yok, ALL CAPS yok, tuhaf boşluk yok. | `[KANIT]` | `djbTXA5U · Subject Line` |
| T5 | **Bulk campaign pattern''i yok.** "Tıklanmak için mühendislik edilmiş" görünen hiçbir şey. | `[KANIT]` | `djbTXA5U` |
| T6 | **Urgency dili ve "free" dili yok. Newsletter tonu yok. Satış sıfatları yok.** Bunlar doğrudan deliverability sorunu yaratır. | `[KANIT]` | `djbTXA5U` |
| T7 | **Zorlanmış isim kullanımı deliverability''ye zarar verebilir.** İsim ancak birebir mesaj gibi okunuyorsa kullanılır. | `[KANIT]` | `djbTXA5U` |
| T8 | **Cevaplar toptan düştüyse ilk maili yeniden yazma** — deliverability ve liste kalitesini kontrol et. "A good email in the wrong inbox is still a ghost." | `[KANIT]` | `H4E8purO · Email X Variable Y` |
| T9 | **Düşük open rate = 3 sebepten biri:** (a) deliverability zayıf, (b) subject line "outreach" gibi görünüyor, (c) hedefleme yanlış. Çözüm agresifleşmek değil: outreach sinyallerini azalt, netliği sıkılaştır, deliverability''yi koru. | `[KANIT]` | `djbTXA5U` |
| T10 | **Tek değişken testi:** Subject line''ı değiştirirsen **body''yi sabit tut** ki değişimin sebebini öğrenebilesin. | `[KANIT]` | `djbTXA5U` |
| T11 | **Liste kalitesi bir deliverability meselesidir:** Bir nişte sürekli geçerli friction bulamıyorsan **liste yanlıştır**. Gerçek trafiği ve gerçek müşteri yolculuğu olan işletmeler gerekir. "Low signal sites produce low signal outreach." | `[KANIT]` | `H4E8purO` |', 'procedure', 'outreach', '2.2',
   11, 549, '12cbeb51ee509192874a33846e93ada4cba660a3f97dd895fede9d815fae0313'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/03-outreach-motoru-yazili.md', '§2.3',
   '2.3 "DO NOT USE" — mesajda geçmesi YASAK olanlar', '| Yasak | Neden | Etiket | Kaynak |
|---|---|---|---|
| Sonuç garantisi vermek | Güveni öldürür | `[KANIT]` | `NYO8E9eD` |
| Onların conversion rate''inden veya trafiğinden **biliyormuş gibi** bahsetmek | Scam radarı tetikler | `[KANIT]` | `NYO8E9eD` `H4E8purO` |
| İlk satırda AI buzzword''leri | Silme refleksi | `[KANIT]` | `NYO8E9eD` |
| "Full audit" / "strategy session" iddiası | İş yükü hissi | `[KANIT]` | `NYO8E9eD` |
| **Outreach #1''de call istemek** | En büyük korkuyu (satış süreci) tetikler | `[KANIT]` | `NYO8E9eD` `WeGOs99b` |
| "Limited spots" / aciliyet taktikleri | Kampanya sinyali | `[KANIT]` | `NYO8E9eD` |
| Abartılı "massive gains" dili | Silinir | `[KANIT]` | `NYO8E9eD` |
| Hype dili: "game changer", "massive", "explode", "revolutionary" | Operatör mesajı olmaktan çıkar, gürültü olur | `[KANIT]` | `WeGOs99b · Outreach #1 Email X` |
| Sayı / conversion rate iddiası / "you''re losing X per month" | Ölçüm iddiası = yalan riski | `[KANIT]` | `WeGOs99b` `NYO8E9eD` |
| Servis/ekip/paket/sonuç anlatmak (agency pitch) | Outreach''i pitch''e çevirir | `[KANIT]` | `WeGOs99b` |
| Yargılayıcı dil / suçlama tonu | Savunmaya geçirir, cevap gelmez | `[KANIT]` | `H4E8purO` `NYO8E9eD` |
| Passive-aggressive / kızgın / alaycı ton | Cevabı öldürür, şikayeti artırır | `[KANIT]` | `SyEViEwF` `tjK0kf7p` |
| İkinci CTA ("happy to chat", "if you want to call") | Friction yaratır, cevabı öldürür | `[KANIT]` | `WeGOs99b` |', 'gate', 'outreach', '2.3',
   13, 398, '20ec7e568eba9de0e5f51b7090bb09f2ca276cc29b02ab01e2ab785e8b3bf386'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/03-outreach-motoru-yazili.md', '§2.4',
   '2.4 KAPSAM DIŞI — derste OLMAYAN teknik konular', 'Bu iki transkript **e-posta kimlik doğrulama altyapısını hiç konuşmuyor**: SPF, DKIM, DMARC, warm-up süresi, günlük gönderim hacmi, domain ayrımı, bounce oranı eşiği — **hiçbiri yok, sayı da yok.** Motor bu konularda sana kural veremez; harici kaynaktan tamamlaman gereken bir boşluktur. `[HİPOTEZ]` (yokluk tespiti — §8''de de listelendi)

---', 'text', 'outreach', '2.4',
   0, 96, '6b23872ee893d2dcdec9d74535003cea23f518f8bc7ba2077120c9d7b729f76d'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/03-outreach-motoru-yazili.md', '§3.1',
   '3.1 Tanım ve ayrım', '| | **EMAIL X** | **VARIABLE Y** |
|---|---|---|
| Ne? | Ekranda **göremediğin** kısım | Ekranda **gördüğün** parantezler |
| Rolü | "The delivery mechanism" — yapı, duruş, düşünce sırası | "The proof of relevance" — prospect başına değişen girdiler |
| Değişir mi? | Prospect''ler arası **büyük ölçüde sabit** | **Her prospect''te değişir** |
| Bozulursa ne olur? | Değişkenler "yapıştırılmış" gibi durur | Mesaj tahmin/fluff gibi okunur |

`[KANIT]` `[H4E8purO · Email X Variable Y]` `[WeGOs99b · Outreach #1 Email X]`

**Neden bloklu (redacted) öğretiliyor:** Mükemmel bir mail verilirse çoğu kişi kopyalar, gönderir, görmezden gelinir ve **hiçbir şey öğrenmez**. Sonra da sorunu deliverability/şansa yükler — halbuki sorun mesajın gerçek bir şeye bağlı olmamasıdır. `[KANIT]` `[H4E8purO]`

**Soğuk mail 3 duygu hızlıca oluşursa çalışır:** `[KANIT]` `[H4E8purO]`
1. **"This is about me"** → `<SAYFA>` ve `<ACI>` tek tıkla doğrulanacak kadar spesifik olduğunda.
2. **"This reduces risk"** → Email X isteği küçük, kapsamı dar, zaman maliyetini düşük tuttuğunda.
3. **"This moves towards a clear next step without pressure"** → Email X tek satırda cevaplanabilir bir micro yes ile bittiğinde.', 'procedure', 'outreach', '3.1',
   3, 331, '0dcf052846cea8892e54f1afa800f9301d690c289c7909be756f75608d780da6'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/03-outreach-motoru-yazili.md', '§3.2',
   '3.2 VARIABLE Y''NİN TAM ALAN LİSTESİ — bu 8''i, sadece bu 8''i', '| # | Alan | Bizim yer tutucu | Notu |
|---|---|---|---|
| 1 | first name | `<ALICI>` | Emin değilsen **kullanma** |
| 2 | company name | `<FIRMA>` | |
| 3 | website | — | Temiz domain |
| 4 | page | `<SAYFA>` | Sürtünmenin yaşadığı yer |
| 5 | website problem | `<ACI>` | **Tüm dizinin en yüksek kaldıraçlı değişkeni** |
| 6 | recognizable reason | — | Alıcı davranışı |
| 7 | consequence mechanics | — | Sebep-sonuç zinciri, sayısız |
| 8 | subject line | — | Karar etiketi |

> "Anything else is not a variable. It belongs inside Email X as structure, posture and risk reversal." `[KANIT]` `[H4E8purO]`
> **Değişken OLMAYANLAR (Email X''e aittir):** the micro yes · the offer · the time safety line. `[KANIT]` `[H4E8purO]`', 'procedure', 'outreach', '3.2',
   2, 202, '8ed00e15f002f35e28f723892909b36c11feda9d8487cc771c94cd3fd62b00f6'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/03-outreach-motoru-yazili.md', '§3.3',
   '3.3 VARIABLE Y''NİN 7 KURALI', '| # | Kural | Etiket | Kaynak |
|---|---|---|---|
| R1 | Parantezdeki her şey **observable veya conditional** olmak zorunda. Observable = herkese açık doğrulanabilir. Conditional = ölçtüğünü iddia etmeden yaygın alıcı davranışını tarif etmek. | `[KANIT]` | `H4E8purO` `NYO8E9eD` |
| R2 | **One lane only.** Lane = müşterinin bir sonraki adımı. Booking''se booking''de kal, quote form''sa orada kal. Genel pazarlama muhabbetine kayarsan tüm kredibiliteyi kaybedersin. | `[KANIT]` | `H4E8purO` |
| R3 | **One friction only.** Liste değil, audit değil. Tek tereddüt noktası, tek sayfa/adıma bağlı. | `[KANIT]` | `H4E8purO` |
| R4 | **No internal measurement claims.** Conversion rate''ten bahsetme. Ziyaretçilerin ne yaptığını **gerçek gibi** söyleme. Gelir kaybı iddia etme. **Mekanizmayı tarif et, metriği değil.** | `[KANIT]` | `H4E8purO` |
| R5 | **No judgmental language.** Suçlamıyorsun; bir adımdaki alıcı deneyimini tarif ediyorsun. | `[KANIT]` | `H4E8purO` |
| R6 | **Subject line micro yes''i aynalamak zorunda.** Subject bir kararı ima edip body başka bir şey isterse, bu bait gibi okunur ve görmezden gelinir. | `[KANIT]` | `H4E8purO` `djbTXA5U` |
| R7 | **Bir değişken zayıfsa, daha çok kelimeyle telafi etme.** "Don''t write harder." Daha iyi bir friction seç ya da lead''i atla. | `[KANIT]` | `H4E8purO` |', 'procedure', 'outreach', '3.3',
   7, 364, '0819a6ca77a424e9e0fea309e33306e3c7185a4b1e11e9a705ef63cdb044531b'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/03-outreach-motoru-yazili.md', '§3.4',
   '3.4 VARIABLE Y İNŞA SIRASI — her seferinde bu 9 adım, bu sırayla', '> "This order matters because it prevents vague language." `[KANIT]` `[H4E8purO]`

| Adım | Ne yaparsın | Çıktı | Geçerlilik kuralı |
|---|---|---|---|
| **1** | Müşterinin **bir sonraki adımını** tanımla: işletmenin kazanması için alıcının yapması gereken tek aksiyon (book a call / submit / buy). | next step | Sonraki adımı adlandıramıyorsan spesifik olamazsın. |
| **2** | **Lane''i seç:** aksiyonun gerçekleştiği yer (sayfa, form, checkout, booking widget). **Tek lane.** | `<LANE>` | R2 |
| **3** | **Konumu kilitle** → bu senin `<SAYFA>`''n. Anında açabilecekleri tam sayfa/adım etiketi. | `<SAYFA>` | Belirsiz konum = tahmin etmiş gibi görünürsün. |
| **4** | **Tek friction bul** → bu senin `<ACI>`''n. Friction stil, renk veya görüş değildir; **karar anında tereddüt/belirsizlik yaratan şeydir.** | `<ACI>` | **3 test:** (a) **Visible fast** — 10 saniyenin altında görünür. (b) **Logical** — tek sayfada/adımda yaşar. (c) **Decision tied** — sonraki adımı alma isteğini/kabiliyetini etkiler. **Herhangi birinde kalırsa kullanma.** |
| **5** | **Recognizable reason yaz:** operatörü başını salladıracak alıcı davranış kalıbı. Performans iddiası değil, pazarlama cümlesi değil. | — | **Standart:** Bir yabancı okuyunca gerçek bir ziyaretçiyi yaparken **canlandırabiliyorsa** geçer. Pazarlama cümlesi gibiyse kalır. |
| **6** | **Consequence mechanics yaz:** sayısız sebep-sonuç. "Friction varken şu olur: tereddüt artar, netlik düşer, insanlar çıkar veya erteler." Ölçtüğünü iddia etmiyorsun; yaygın bir zincirleme reaksiyonu tarif ediyorsun. | — | Tek zincir. Sayı yok. |
| **7** | **Website + company name''i ayarla.** Sitede kullandıkları marka adını kullan. Tüm temaslarda tutarlı tut. | `<FIRMA>` | — |
| **8** | **First name''i sadece eminsen seç.** "A wrong name is worse than no name." Emin değilsen **çıkar**. | `<ALICI>` | Para bahse girer misin? Girmezsen kullanma. |
| **9** | **Subject line''ı yaz.** Email X''teki micro yes ile eşleşen bir **karar etiketi**. Body''de istenen izni önizlemeli. | — | R6 |

`[KANIT]` `[H4E8purO · Email X Variable Y]`', 'procedure', 'outreach', '3.4',
   2, 573, '89a6874083618c57b24addde1198545fa9b118a6bce366e3c5aeef32347307bc'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/03-outreach-motoru-yazili.md', '§3.5',
   '3.5 ALAN ALAN GEÇERLİLİK TABLOSU (Outreach #1 Variable Y)', '| Alan | Nereden bulunur | GÜÇLÜ | ZAYIF | Geç/Kal testi |
|---|---|---|---|---|
| **first name** `<ALICI>` | Site "team"/"leadership" sayfaları, LinkedIn, işletme rehberleri, basın sayfaları | Doğru ve sade | Yanlış kişi, takma ad | "Para bahse girer miydin? Girmezsen yaz." |
| **company name** `<FIRMA>` | Header, logo metni, footer, about sayfası, halka açık listeler | Tanıdıkları tam marka etiketi | Tanıdık olmayan resmi ünvan | "Sitede kendilerine böyle mi diyorlar? Evet → geçer. Evrak gibi mi? → kalır." |
| **website** | Tarayıcı URL çubuğu, footer linkleri, resmi listeler | Temiz ve bariz | Spam/redirect kokan her şey | "Kendi siteleri olduğunu anında tanıyorlar mı?" |
| **page** `<SAYFA>` | Site navigasyonu + aksiyonun gerçekleştiği tam adım | homepage, pricing, booking, contact, checkout, application | "your website", "your landing page", "your funnel" | "Bir yabancıyı tek cümleyle o sayfaya yönlendirebilir misin?" |
| **website problem** `<ACI>` | Siteyi **alıcı gibi** tara: sayfayı aç, "karar vermeye hazırım" varsay, sor: **"What would stop me from taking the next step right now?"** Aradığın şey **choke point**. | Herhangi bir alıcının duraklama sebebi olarak tanıyacağı şey | Tasarım şikayeti, görüş, "iyileştirilebilir" belirsizliği | "Sahibi **sana katılmak zorunda kalmadan 10 saniyede** doğrulayabiliyor mu? Evet → geçer. Tartışması gerekiyorsa → kalır." |
| **recognizable reason** | Onların işinden değil, **gerçeklikten**: soğuk ziyaretçilerin online davranışı. Soğuk ziyaretçi düşünmek istemez; kesinlik, ispat ve net bir sonraki adım ister. | Görsel ve somut | "unclear value prop", "poor UX", "low conversion needs optimization" | "Ziyaretçinin aksiyonunu gözünde canlandırabiliyor musun? Evet → geçer. Slayt gibiyse → kalır." |
| **consequence mechanics** | Sadece zincir: **friction → hesitation → momentum break → exit or delay → therefore fewer leads / fewer bookings / fewer purchases.** Tek zincir. | Hareketi tarif eder | "it costs conversions" gibi soyut, açıklamasız cümleler | "Zincir bir şüpheciye bile mantıklı geliyor mu? Evet → geçer. Satış iddiası gibiyse → kalır." |
| **subject line** | §4.3 | Hızlı yazılmış iç yazışma notu gibi okunur | Pazarlama metni gibi okunur | "Sadece subject line''ı ve mailin son satırını okuyup cevap verebilirler mi? Evet → geçer." |

`[KANIT]` `[NYO8E9eD · Outreach #1 Variable Y]`', 'procedure', 'outreach', '3.5',
   1, 658, '7c1436921875900d597c19fd7839daa178497c6ef4c09f697aaffb25bc3c1ceb'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/03-outreach-motoru-yazili.md', '§3.6',
   '3.6 FRICTION SEÇİM KURALLARI', '| Kural | İçerik | Etiket | Kaynak |
|---|---|---|---|
| F1 | Birden fazla sorun görüyorsan **bir sonraki aksiyona en yakın olanı** seç. En yakın = lead veya satıştan **önceki son adım**. | `[KANIT]` | `NYO8E9eD` |
| F2 | Örnek hiyerarşi: sonraki adım booking ise, **kafa karıştıran booking widget''ı** > "sitede testimonial yok". Sonraki adım checkout ise, **ağır checkout akışı** > landing page''deki belirsiz başlık. | `[KANIT]` | `NYO8E9eD` |
| F3 | **"Always choose the choke point closest to money."** | `[KANIT]` | `NYO8E9eD` |
| F4 | Gerçek bir friction bulamıyorsan **zorlama**: sayfayı değiştir, lane''i değiştir veya lead''i atla. Zayıf friction''ları zorlamaya devam edersen **kendine spam yazmayı öğretirsin.** | `[KANIT]` | `NYO8E9eD` |
| F5 | Bir nişte **sürekli** geçerli friction bulamıyorsan **liste yanlıştır** (bkz. T11). | `[KANIT]` | `H4E8purO` |
| F6 | Geçerli bir friction bulduysan onu lane değiştirmeye zorlama; ya olduğu gibi kullan ya lead''i atla. | `[KANIT]` | `H4E8purO` |', 'procedure', 'outreach', '3.6',
   6, 277, '22e99bbe6cf75300e37164a3f1ccb5d06f7f1e60d4ba0980e5a1d0e3c6656215'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/03-outreach-motoru-yazili.md', '§3.7',
   '3.7 PAIN mi OUTCOME mu? — framing karar kuralı', '| Koşul | Framing | Neden | Etiket | Kaynak |
|---|---|---|---|---|
| Friction bir sonraki adımı **açıkça bloke ediyorsa** | **PAIN framing** (ne sızıyor, ne bloke oluyor) | Dağınık akışlarda aciliyet yaratır | `[KANIT]` | `NYO8E9eD` |
| Marka zaten **güçlü ve cilalıysa** | **OUTCOME framing** (friction kalkarsa ne iyileşir) | Olgun markalarda saygılı hissettirir | `[KANIT]` | `NYO8E9eD` |

Her iki halde de: **one lane, one friction, one outcome.** `[KANIT]` `[NYO8E9eD]`

**Observation vs Accusation:** Gözlemin "bir müşteri anını tarif ediyor" gibi duymalı, "başarısızsınız" gibi değil. Nötr dil, pattern dili, yargı yok. Tonun **markaları eleştiren biri değil, süreç tamir eden biri** gibi olmalı. `[KANIT]` `[NYO8E9eD]`', 'procedure', 'outreach', '3.7',
   4, 202, '238fa22c04a47c708b1da90a2c9a35d5908a1e86ef490a1f8eb1abbabc714da9'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/03-outreach-motoru-yazili.md', '§3.8',
   '3.8 10 SANİYELİK GÖNDERİM TESTİ — her gönderimden önce', '**Sistem seviyesi (Email X + Variable Y birlikte)** `[KANIT]` `[H4E8purO]`
1. Sorunu **tek tıkla** doğrulayabiliyorlar mı?
2. Friction **tek şey** mi (liste değil)?
3. Friction müşterinin **bir sonraki adımına bağlı** mı?
4. Recognizable reason bir **davranış** mı (pazarlama cümlesi değil)?
5. Consequence mechanics **sayısız bir zincir** mi?
6. Subject line, mailin sorduğu **kararla eşleşiyor** mu?
7. Mail **şirket içinde forward edilse güvenli** olur muydu?

→ Herhangi biri "hayır" ise **gönderme.**

**Değişken seviyesi (Outreach #1 Variable Y)** `[KANIT]` `[NYO8E9eD]`
1. Sorunu 10 saniyede doğrulayabiliyor musun?
2. Tek sayfada tek friction mı?
3. Recognizable reason bir davranış mı, teori değil mi?
4. Consequence mechanics bir zincir mi, iddia değil mi?
5. Herhangi bir yer **pitch gibi** duruyor mu?
6. Subject line, Email X''teki micro yes ile eşleşiyor mu?

→ Geçerse gönder. Kalırsa: **"fix variables, not structure."**', 'procedure', 'outreach', '3.8',
   2, 260, 'a25605e2cffaf10bcad8475989290c5f38cfd3966e6681f005c86f7db9d1d759'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/03-outreach-motoru-yazili.md', '§3.9',
   '3.9 SEMPTOM → TEŞHİS TABLOSU (motorun kendini onarma bölümü)', '| Gördüğün semptom | Gerçek sebep | Doğru düzeltme | Etiket | Kaynak |
|---|---|---|---|---|
| Outreach #1''i tek sorunla yazamıyorsun | Yanlış friction seçtin | Sonraki adıma **daha yakın** bir friction seç | `[KANIT]` | `WeGOs99b` |
| Sonucu metrik uydurmadan açıklayamıyorsun | Mekanizmayı anlamamışsın | Alıcı davranışına indir, sadeleştir | `[KANIT]` | `WeGOs99b` |
| Free value''yu hafif anlatamıyorsun | Kapsam çok büyük | Hızlı yargılanabilir hale gelene kadar kapsamı küçült | `[KANIT]` | `WeGOs99b` |
| FU#2''yi yeni sorun eklemeden yazamıyorsun | İlk friction zayıf / karara bağlı değildi | Kaynağı düzelt: sonraki adıma daha yakın friction seç. **Sorun yığmayarak düzelt.** | `[KANIT]` | `SyEViEwF` |
| "Ne demek istiyorsun?" cevapları geliyor | Reason cümlen fazla soyut | **Variable Y''de sıkılaştır**, paragraf ekleme | `[KANIT]` | `SyEViEwF` |
| Mekanizmayı iddia gibi durmadan sıkılaştıramıyorsun | Orijinal friction yeterince güçlü değildi | Güçlü friction, sonucu **veri diline gerek kalmadan** bariz yapar | `[KANIT]` | `L9wbBnCJ` |
| Follow-up''ı kısa tutamıyorsun | Zayıf netliği telafi ediyorsun | Netliği **daha fazla yazarak değil, daha iyi friction seçerek** düzelt | `[KANIT]` | `L9wbBnCJ` |
| FU#3''ü tek friction + tek outcome''a sıkıştıramıyorsun | Orijinal friction karara bağlı değildi veya çok genişti | Uzun gün-5 maili yazma; **bir sonraki döngüde daha iyi friction seç** | `[KANIT]` | `GmIS3hQ1` |
| Sürekli uzun gün-5 follow-up''ı yazıyorsun | Kendine kovalamayı öğretiyorsun | Kovalamak inbox placement''ı ve cevapları öldürür — kes | `[KANIT]` | `GmIS3hQ1` |
| Gün 7''de kelime ekleme dürtüsü | Kurduğun thread''e güvenmiyorsun | Güveni **daha çok yazarak değil**, sonraki döngüde friction seçimi ve netlikle onar | `[KANIT]` | `NxPwYXua` |
| Değişkenler güçlü ama cevaplar **toptan** düştü | Deliverability / liste | İlk maili yeniden yazma; deliverability + liste kalitesini kontrol et | `[KANIT]` | `H4E8purO` |
| "stop" cevabı geldi | — | **Tartışma.** Lead''i çıkar ve ilerle | `[KANIT]` | `L9wbBnCJ` |

---', 'procedure', 'outreach', '3.9',
   12, 567, 'd9da4422158c9716d88e2822eaa0588d25440d4e180fd4842b5b183d09806142'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/03-outreach-motoru-yazili.md', '§4',
   '4. ŞABLON SETİ (birebir, doldurmalı)', '> **ŞABLONLARIN STATÜSÜ — dürüst uyarı:** Derslerde e-postalar ekranda **kasıtlı olarak karartılmış (redacted)** gösteriliyor; transkript **tam mail gövdesi içermiyor.** Aşağıdaki iskeletler, derslerin blok blok verdiği yapıya ve transkriptte **birebir geçen İngilizce cümlelere** göre kurulmuştur.
> Her satır ayrı etiketlidir: `[KANIT]` = transkriptte birebir/neredeyse birebir geçen ifade · `[HİPOTEZ]` = derste tarif edilen bloğun spesifikasyona uygun yeniden kurgusu.

**Tüm dizide sabit kalanlar (Email X mülkiyeti):** the micro yes · the offer · the time safety line. `[KANIT]` `[H4E8purO]`', 'text', 'outreach', '4',
   2, 166, '5620e859e72bb26ee850e043d2219dbe6474b55c4a1347854af003003d804a2d'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/03-outreach-motoru-yazili.md', '§4.1',
   '4.1 Outreach #1 — Email X + Variable Y (GÜN 1)', '**Tek işi:** micro yes almak. Toplantı değil, call değil, teklif değil. **Micro yes = `<KANIT>` üretip gönderme izni.** `[KANIT]` `[WeGOs99b · Outreach #1 Email X]`

**İşletme sahibinin sessiz filtresi (mail bu 4 soruyu geçmek zorunda):** `[KANIT]` `[WeGOs99b]`
| Soru | Email X''in cevabı |
|---|---|
| "How long will this take?" | **Time safety:** kısa yazı + düşük frictionlı sonraki adım |
| "Is this actually about my business?" | **Relevance:** tek sayfada tek net sorun |
| "What does this person want from me?" | **Intent:** göndermek için izin, satmak için izin değil |
| "Is this a trap that turns into a sales process?" | **Trap avoidance:** sınırlar + temiz çıkış |', 'procedure', 'outreach', '4.1',
   2, 188, '6495ae7d0e0fc573a9fe27f035b4e9ca650fd5d2885a59fc4e56271f4011377b'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/03-outreach-motoru-yazili.md', '§5',
   'Email X — 5 blok', '| Blok | Adı | İşi | Kuralları | Etiket |
|---|---|---|---|---|
| 1 | **Greeting** | İnsani ve düz | "Hi, [first name]". **Ek satır yok, iltifat yok, ısınma yok.** Isınmaları gerçek iş yapmamış olanlar kullanır. | `[KANIT]` |
| 2 | **Observation** | **Credibility lock** — baktığını saldırmadan kanıtlar | Tek sayfada tek spesifik sorun. Sayfa yoksa mesaj tahmin gibi okunur; sorun yoksa fluff gibi okunur. **Sakin dil, abartma yok, hakaret yok, poz yok.** "Memorable through accuracy, not aggression." | `[KANIT]` |
| 3 | **Mechanics** | Eleştiriyi **iş gözlemine** çevirir | Pattern dili, **conditional**. Analitik gördüğünü iddia etmezsin. Tek temiz zincir, sonra tereddüdü **recognizable reason**''a bağlarsın. **Sayı yok, conversion rate iddiası yok, "you''re losing X per month" yok, jargon yok.** Görsel tut — sahibi gözünde canlandırabiliyorsa doğru yaptın. | `[KANIT]` |
| 4 | **Offer of free value** | Risk reversal | **İlk mailde free value GÖNDERMEZSİN**; "evet" dedikten sonra **üretip göndermeyi teklif edersin.** 3 şart: **small in scope** (tek friction — audit değil, teardown değil, rebuild değil) · **fast to judge** (hızlı okunur/izlenir; hızlı yargılanamıyorsa free value değil, ödevdir) · **safe to decline** (temiz çıkış). | `[KANIT]` |
| 5 | **Micro yes** | Tek CTA | **İzin sorusu.** Toplantı talebi değil, takvim linki değil, "are you free?" değil. Binary: **evet üret ve gönder / hayır gönderme.** **Tek soru, tek satır, sonra dur.** İkinci CTA yok, "happy to chat" yok, "if you want to call" yok. | `[KANIT]` |

**Neden kısa kalmak zorunda:** Kısa = basit değil, **disiplin**. Tek friction''ı açıklamak ve tek küçük değer parçası teklif etmek için uzun maile ihtiyacın varsa **yanlış friction''ı seçmişsin.** Bu mail "omuza sakin bir dokunuş" gibi hissettirmeli. `[KANIT]` `[WeGOs99b]`', 'procedure', 'outreach', '5',
   6, 503, 'c1a3b9d6f7a907f96a9ba628c9793207f9c35c70a069a6c2de0c8459dd1c0cc6'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/03-outreach-motoru-yazili.md', '§1',
   'ŞABLON 1 — Outreach #1 (EN, doldurmalı)', '```
Subject: {{subject_line}}            ← §4.3 kurallarıyla, EN SON yazılır
```
> **Hi {{first_name}},**  `[KANIT — "Hi, first name"]`
>
> I was looking at **{{website}}** and noticed one thing on your **{{page}}** — **{{website_problem}}**.  `[HİPOTEZ — Blok 2 spesifikasyonu: tek sayfa + tek sorun + sakin dil]`
>
> Usually when that''s there, **decision-ready visitors arrive, they hesitate at that step and they leave** — mostly because **{{recognizable_reason}}**. **{{consequence_mechanics}}**.  `[KANIT — "decision ready. Visitors arrive, they hesitate at that step and they leave"]` + `[HİPOTEZ — reason/mechanics yerleşimi]`
>
> **I''ll put together a short piece of free value focused on this one friction. You can judge it fast. If it''s not useful, ignore it and it ends.**  `[KANIT — birebir]`
>
> **Want me to create it and send it over?**  `[HİPOTEZ — Blok 5 spesifikasyonu: tek satır, binary izin sorusu; derste tarif "Yes, create and send it. No, don''t."]`

> ⛔ Buradan sonra **hiçbir şey yazma.** İmza paragrafı, "either way", "let me know" → hepsi friction. `[KANIT]` `[WeGOs99b]` `[NxPwYXua]`', 'gate', 'outreach', '1',
   1, 309, '4ff8a99fe13c74a24311db8852ebf9ab46d0dbb802340c18baff6ef8a390a5ff'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/03-outreach-motoru-yazili.md', '§2',
   'ŞABLON 2 — Outreach #1 (TR uyarlaması, yerel işletme)', '> **Merhaba {{isim}},**
>
> **{{site}}** üzerinde **{{sayfa}}** sayfanıza baktım; tek bir şey dikkatimi çekti — **{{aci}}**.
>
> Bu olduğunda genelde şu oluyor: karar vermeye hazır gelen ziyaretçi o adımda duraksıyor ve çıkıyor. Sebebi genelde **{{tanidik_sebep}}**. **{{sonuc_zinciri}}**.
>
> Sadece bu tek noktaya odaklı kısa bir örnek hazırlayıp göndereyim. Hızlıca değerlendirirsiniz. İşinize yaramazsa dikkate almayın, orada biter.
>
> Hazırlayıp göndereyim mi?

`[HİPOTEZ]` — çeviri/uyarlama; iskelet `[KANIT]` (`WeGOs99b` + `NYO8E9eD`).', 'procedure', 'outreach', '2',
   1, 151, '3fbbcb1992de5d0f668eba587b04e85aa7e5581176e4aa28edd48d8ed6f38423'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/03-outreach-motoru-yazili.md', '§1',
   'Outreach #1 kalite kontrolü (gönderimden önce, 7 soru)', '1. Kısa ve hızlı okunur mu? 2. Ton sakin ve olgusal mı? 3. Gözlem **tek sayfada tek sorun** mu? 4. Mekanikler **pattern olarak** mı tarif edilmiş (metrik iddiası değil)? 5. Free value **"evet" dedikten sonra üreteceğin** bir şey olarak mı çerçevelenmiş? 6. **Temiz çıkış** var mı? 7. CTA **tek bir izin sorusu** mu?
→ Herhangi biri kalırsa **göndermeden önce düzelt.** `[KANIT]` `[WeGOs99b]`

---', 'procedure', 'outreach', '1',
   1, 110, '46f9e2a590a7b2e75e9ecb90ff1ac46c32ca04fc97a49879b0c3e30305de8ea0'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/03-outreach-motoru-yazili.md', '§4.2',
   '4.2.A FOLLOW-UP #2 — GÜN 3 ("clarity, not pressure")', '**Tek işi:** Sorunu neden işaret ettiğini yeniden ifade edip **sonucu bariz hale getirmek**, sonra **aynı micro yes''i tekrarlamak.** `[KANIT]` `[SyEViEwF · Follow-up #2 Email X]`
**Neden işler:** Çoğu işletme sahibi ilk maile **reddettiği için değil, boğulduğu için** cevap vermez. `[KANIT]`

**7 kural** `[KANIT]` `[SyEViEwF]`
| # | Kural |
|---|---|
| 1 | **Outreach #1''den KISA olmak zorunda.** |
| 2 | Aynı sorun, aynı lane, aynı adım. |
| 3 | **Call, scheduling, paketleme, fiyat, implementation''dan bahsetmez.** |
| 4 | İç veriye sahip olduğunu **ima etmez.** |
| 5 | **Kızgın durmaz.** Passive-aggressive tek kelime yok. |
| 6 | **Aynı micro yes** korunur. |
| 7 | Şirket içinde **utanmadan forward edilebilir** olmak zorunda. |

**Variable Y — iki kategori** `[KANIT]` `[L9wbBnCJ · Follow-up #2 Variable Y]`
| Kategori | Alanlar | Kural |
|---|---|---|
| **AYNEN KALIR** | first name, company name, page, website problem | Aynı friction, aynı çerçeveleme. **Yeni bir website problem üretmezsin.** |
| **SIKILAŞTIRILIR** | recognizable reason, consequence mechanics | Yeni sebep/mekanik icat etmezsin — **daha bariz** hale getirirsin. |

- **recognizable reason (FU2 formu):** Outreach #1''de tanıtım olduğu için biraz uzun olabilir; FU2''de **daha sade** olmalı: **tek alıcı aksiyonu + tek tereddüt tetikleyicisi + çok düz dil.** Test: *"Pazarlama yapmayan biri anında anlıyorsa geçer."* `[KANIT]`
- **consequence mechanics (FU2 formu):** Zincir **daha direkt** olur. Ders örneği birebir: *"traffic arrives → next step feels unclear or risky → people leave → attention gets wasted because action didn''t happen."* "Waste" evrenseldir; **ad spend iddia etmeden** kullanılabilir. `[KANIT]`

**4 blok** `[KANIT]` `[SyEViEwF]`
| Blok | İşi | Kural |
|---|---|---|
| 1 | **Acknowledge the follow up** | Tek satır, sakin, nötr. Amacı nezaket değil **bağlam**: "bu ikinci temas" der ve dikkati sıfırlar. Fazla açıklama yok, özür yok, **"gördünüz mü?" yok.** Sadece thread''i işaretle. |
| 2 | **Restate the reason** | İlk mailde friction''ı işaret ettin; burada **neden önemli olduğunu** genel operatör pattern''i ile açıklarsın. Kilit hamle: "işletme başarısız" demiyorsun; **"bu tip sorun genelde aynı sonucu yaratır"** diyorsun. |
| 3 | **Consequence mechanics** | Follow-up''ın değeri burada. **Yeni = daha net, farklı değil.** Kısa sebep-sonuç zinciri. Sayı yok, conversion rate yok, abartı yok. Hedef: sahibin başını sallayıp **"fair point"** demesi. |
| 4 | **Restate value + repeat micro yes** | Free value''yu **tek cümlede** yeniden söyle: neyi değiştireceğin ve neden. Sonra **birebir aynı** micro yes. **Tek CTA. İkinci soru yok. Bir kez sor ve dur.** |

##### ŞABLON 3 — Follow-up #2 (EN, doldurmalı)

> **Hi {{first_name}},**  `[KANIT]`
>
> **Following up on my note about {{page}}.**  `[HİPOTEZ — Blok 1: tek satır, nötr, thread işaretleme]`
>
> **I pointed at {{website_problem}} for a practical reason: this type of issue usually creates the same outcome.**  `[KANIT — "this type of issue usually creates the same outcome"]` + `[HİPOTEZ — reason framing cümlesi]`
>
> **Traffic arrives, the next step feels unclear or risky, and people leave without taking that step** — **{{consequence_mechanics_tightened}}**.  `[KANIT — birebir zincir cümlesi]`
>
> **The free value is just {{what_youd_change}} and why — {{one_line_reason}}.**  `[HİPOTEZ — Blok 4: "what you''d change and why", tek cümle]`
>
> **Want me to create it and send it over?**  `[KANIT — micro yes değişmez]`

##### ŞABLON 4 — Follow-up #2 (TR)

> **Merhaba {{isim}},**
>
> **{{sayfa}}** ile ilgili notumun üzerine yazıyorum.
>
> **{{aci}}** noktasını pratik bir sebeple işaret etmiştim: bu tip bir sorun genelde aynı sonucu yaratıyor.
>
> Trafik geliyor, sonraki adım belirsiz ya da riskli hissettiriyor, insanlar o adımı atmadan çıkıyor — **{{sikilastirilmis_zincir}}**.
>
> Göndereceğim şey sadece **{{neyi_degistirirdim}}** ve nedeni — tek sayfa.
>
> Hazırlayıp göndereyim mi?

`[HİPOTEZ]` — uyarlama; iskelet `[KANIT]` (`SyEViEwF` + `L9wbBnCJ`).

**FU#2 kalite kontrolü:** Outreach #1''den kısa mı? · Hâlâ tek adımda tek sorun mu? · Mekanikleri **özel veri ima etmeden** açıklıyor mu? · Free value **hafif ve yargılanabilir** mi? · Micro yes **değişmemiş ve binary** mi? · Ton sakin mi (muhtaç veya agresif değil)? · İşletme sahibi bunu **ekibine forward etse rahat** olur muydun? → Hayır varsa **yapıyı düzelt, sonra gönder.** `[KANIT]` `[SyEViEwF]` `[L9wbBnCJ]`

---', 'procedure', 'outreach', '4.2',
   10, 1235, '40b793a9591f5e6380a247840ab21b2448df64fde08815f9f53d409c825499be');

insert into skill_chunks (version_id, doc, section, heading, body, kind, engine, step, evidence_count, token_estimate, sha256)
values ((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/03-outreach-motoru-yazili.md', '§4.2',
   '4.2.B FOLLOW-UP #3 — GÜN 5 ("compression + boundary")', '**Tek işi:** Thread''i **tek friction + tek outcome + tek küçük evet**''e sıkıştırmak ve **sonsuza kadar dürtmeyeceğini** bildirmek. Bu sınır tehdit değil, **saygıdır.** `[KANIT]` `[tjK0kf7p · Follow-up #3 Email X]`

**Gün 5''te hâlâ cevap yoksa 3 sebepten biridir:** (a) fark etmedi, (b) fark etti ama cevaplamayı önceliklendirmedi, (c) **fark etti ve bunun bir sürece dönüşeceğini varsaydı.** FU#3 **(c)** için tasarlanmıştır: "This isn''t a process, this is a three minute decision." `[KANIT]` `[tjK0kf7p]`

> "The shorter your emails get across touches, the more confident you appear. **Confidence isn''t attitude. Confidence is restraint.**" `[KANIT]` `[tjK0kf7p]`

**7 kural** `[KANIT]` `[tjK0kf7p]`
1. FU#2''den **kısa** olmalı. 2. Mekanikleri **yeniden açıklamamalı.** 3. Her şeyi **tek friction + tek outcome**''a indirmeli, fazlası yok. 4. **Bir sınır (boundary) içermeli** — bundan sonra dürtmeyeceksin. 5. Aynı izin temelli micro yes korunmalı. 6. **Sakin kalmalı** — suçluluk yok, passive aggression yok, hayal kırıklığı yok. 7. Toplantı, call, fiyat, paket, implementation''dan **bahsetmemeli.**

**Variable Y — üç kategori** `[KANIT]` `[GmIS3hQ1 · Follow-up #3 Variable Y]`
| Kategori | Alanlar | Kural |
|---|---|---|
| **AYNEN KALIR** | first name, company name, page, website problem | Değiştirme. Gün 5 **aynı noktanın sıkıştırılmasıdır.** |
| **SIKIŞTIRILIR** | **one friction label** + **one outcome** | Daha önceki geniş açıklamayı **tek etikete** çevir. Yeni sorun tanıtmıyorsun; **aynı sorunu daha sade adlandırıyorsun.** |
| **TAMAMEN ÇIKARILIR** | recognizable reason · consequence mechanics · uzun form sorun açıklaması | Bunları önceki temaslarda zaten hak ettin. Geri getirirsen maili uzatır ve gün-5 duruşunu zayıflatırsın. |

- **one friction label:** görünür · sonraki adıma bağlı · **önceki maillerden hatırlayacakları kadar spesifik** · soyut değil. **Bir stratejistin değil, bir operatörün söyleyeceği gibi** duymalı. Test: *sahibi sayfada **nerede yaşadığını anında gözünde canlandırabiliyorsa** geçer; kategori terimi gibi duruyorsa kalır.* `[KANIT]`
- **one outcome:** friction''ın kalkmasının desteklediği **doğrudan iş sonucu.** **Sonraki adım sonucu** olmak zorunda — uzun vadeli hayal değil. Sayfanın amacına dayanmalı. Geçerli örnekler: **leads, bookings, purchases, applications, inquiries.** Sayfa booking ise sonuç booking ile ilgili; sayfa checkout ise sonuç satın alma ile ilgili. Test: *sonuç **tam olarak o sayfanın amacı** ise geçer; geniş bir "iş iyileşmesi" ise kalır.* `[KANIT]`

**3 DAKİKA KREDİBİLİTE KURALI:** FU#3 genelde daha kısa bir **zaman iddiası** içerir. Bu iddia yalnızca **inandırıcıysa** güvenlidir. İnandırıcı = (a) sahibin **preview kapsamının gerçekten küçük olduğunu** anlaması, (b) dilin **performatif durmaması.** **Preview genişse "üç dakika" diyemezsin — güvensizlik tetikler. Kural: preview ne kadar küçükse, time safety iddian o kadar güçlü olabilir. Preview büyükse zaman çerçevesini yumuşat.** Bu ikna değil, **kredibilitedir.** `[KANIT]` `[GmIS3hQ1]`

**4 blok** `[KANIT]` `[tjK0kf7p]`
| Blok | İşi |
|---|---|
| 1 | **Son faydalı dürtüş işareti** — tek cümle. Zamanına saygı duyduğunu ve bundan sonra duracağını söyler. Pes ettiğinden değil, **inbox gürültüsü olmayacağından.** Özür yok, şikayet yok, "maillerimi gördünüz mü?" yok. |
| 2 | **Teklifi odaklı bir preview olarak yeniden söyle** — kısa, tek friction, tek outcome. Bu bir **teslimat listesi değil, kapsam sınırıdır.** *"If you can''t state your scope in one sentence, your scope is too big."* |
| 3 | **Time safety''yi pekiştir** — ne kadar hızlı yargılanabileceğini tekrarla: **"minutes, not a project."** Tek satır. Risk reversal. |
| 4 | **Micro yes''i tekrarla ve dur.** Tek CTA, önceki temaslarla aynı izin sorusu. Sonra yazmayı kes. |

Son duygu şu olmalı: **"Bunu cevaplamak kolay ve görmezden gelirsem dürtmeyi bırakacak."** `[KANIT]` `[tjK0kf7p]`

##### ŞABLON 5 — Follow-up #3 (EN, doldurmalı)

> **Hi {{first_name}},**  `[KANIT]`
>
> **Last nudge on this — I won''t keep following up.**  `[HİPOTEZ — Blok 1: tek cümle, nötr sınır; ders "mark it as the last useful nudge" diyor]`
>
> **The preview is one thing: {{one_friction_label}} on your {{page}}, and what it would take to support more {{one_outcome}}.**  `[HİPOTEZ — Blok 2: tek cümlelik kapsam sınırı, tek friction + tek outcome]`
>
> **It takes minutes to judge, not a project.**  `[KANIT — "minutes, not a project"]`
>
> **Want me to create it and send it over?**  `[KANIT — micro yes değişmez]`

##### ŞABLON 6 — Follow-up #3 (TR)

> **Merhaba {{isim}},**
>
> Bu konudaki son hatırlatmam — sürekli takip etmeyeceğim.
>
> Göndereceğim şey tek bir şey: **{{sayfa}}** sayfasındaki **{{tek_aci_etiketi}}** ve daha fazla **{{tek_sonuc}}** için ne gerektiği.
>
> Değerlendirmesi dakikalar sürer, bir proje değil.
>
> Hazırlayıp göndereyim mi?

`[HİPOTEZ]` — uyarlama; iskelet `[KANIT]` (`tjK0kf7p` + `GmIS3hQ1`).

**FU#3 kalite kontrolü:** FU#2''den kısa mı? · Sadece **tek friction + tek outcome** mu? · **Dürtmeyi bırakacağını** söyleyen net bir sınır var mı? · Yargılamanın **dakikalar** sürdüğünü pekiştiriyor mu? · Micro yes **tek istek** mi? · Sakin ve profesyonel mi? · **Bir sürece girmeden "evet" demek güvenli** hissettiriyor mu? · Aynı sorun/aynı sayfa mı? · Zaman iddiası inandırıcı mı? · Hiçbir yeri pitch gibi okunmuyor mu? → Hayır varsa **yeniden yaz.** `[KANIT]` `[tjK0kf7p]` `[GmIS3hQ1]`

---', 'procedure', 'outreach', '4.2',
   13, 1502, '2ad45f840c1c2586f9208ec6308d345d6d5b2b165a2e6c8101482e3f3e32c0b0'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/03-outreach-motoru-yazili.md', '§4.2',
   '4.2.C FOLLOW-UP #4 — GÜN 7 ("binary close")', '**Tek işi:** Önlerine **tek kelimeyle cevaplanabilir** nihai bir karar koymak. **İkna değil, kapanıştır.** `[KANIT]` `[NxPwYXua · Follow-up #4 Email X]`

**Dizinin mantığı:** Outreach #1 izni kazandı → FU#2 netlik ekledi → FU#3 sıkıştırdı ve duracağını bildirdi → **FU#4 kararı önlerine koyar.** `[KANIT]` `[NxPwYXua]`

**Neden çalışır:** İşletme sahipleri seni **iyileşmeden nefret ettikleri için** görmezden gelmiyor; **bir süreç açmak istemedikleri için** görmezden geliyorlar. Açıklamak istemiyorlar, randevu ayarlamak istemiyorlar, dostane bir sorunun arkasına saklanmış satış konuşması istemiyorlar. **Nihai binary mail bu korkuyu kaldırır:** "Bu bir süreç değil, bir karar." `[KANIT]` `[NxPwYXua]`

**Kurallar** `[KANIT]` `[NxPwYXua]`
- Dizinin **en kısa** maili.
- **Açıklama yok, mekanik yok, sorunu yeniden anlatma yok, value stack yok.**
- Satış dili yok, konumlandırma yok, "what we do" yok, ispat yok, suçluluk yok, aciliyet yok, passive-aggressive yok.
- İstek **binary ve izin temelli**, **tek satır.**
- **İkincil CTA yok, takvim linki yok.**
- Şirket içinde forward edilse güvenli hissettirmeli. **Kovalama gibi okunuyorsa başarısızdır.**

**Variable Y — dizinin EN KÜÇÜK seti** `[KANIT]` `[r5AuLGly · Follow-up #4 Variable Y]`
| Var | Yok |
|---|---|
| first name | page |
| company name | website problem |
| free value | recognizable reason |
| binary question | consequence mechanics |
| | time to review |
| | **başka hiçbir şey — opsiyonel değişken YOK** |

**Sabit kalması gerekenler:** company name + free value. Diğer tüm değişkenler **tamamen çıkarılır.** `[KANIT]` `[r5AuLGly]`

**3 blok** `[KANIT]` `[NxPwYXua]`
| Blok | İçerik |
|---|---|
| 1 | **Greeting** — "Hi, {{first_name}}". Önceki temaslarda isim kullanmadıysan **burada zorlama.** Yanlış isim, isimsizlikten kötüdür — bu **daima** standarttır. |
| 2 | **Finality marker** — thread''i kapattığını bildiren tek kısa satır. Duygusal değil, tehdit değil; **bir sınır.** Nötr tut: özür yok, gerekçe yok, "just bumping this" yok. Düz anlamı: **"I''m not chasing you, I''m closing this thread — unless you want the preview."** |
| 3 | **Binary question** — tek satır: **"Do you want me to send the free value for {{company_name}}?"** Sonra **yazmayı kes.** Ek cümle yok, "either way" yok, "let me know" yok, thread''i yeniden açan imza paragrafı yok. |

> "If they have to read more than a few seconds, they postpone replying. If they postpone, they forget. **Short isn''t style here, short is strategy.**" `[KANIT]` `[NxPwYXua]`

##### ŞABLON 7 — Follow-up #4 (EN, doldurmalı)

> **Hi {{first_name}},**  `[KANIT]`
>
> **Closing this thread on my end.**  `[HİPOTEZ — Blok 2 finality marker; ders anlamı birebir verir: "I''m not chasing you, I''m closing this thread unless you want the preview"]`
>
> **Do you want me to send the free value for {{company_name}}?**  `[KANIT — birebir]`

##### ŞABLON 8 — Follow-up #4 (TR)

> **Merhaba {{isim}},**
>
> Bu konuyu benim tarafımda kapatıyorum.
>
> **{{firma}}** için hazırladığım örneği göndermemi ister misiniz?

`[HİPOTEZ]` — uyarlama; iskelet `[KANIT]` (`NxPwYXua` + `r5AuLGly`).

**Gün 7 mutlak kuralı:** *"Don''t patch up your failures from earlier emails on day seven. Keep day seven clean and then fix the earlier steps for the next cycle."* **Gün 7''den sonra cevap yoksa thread biter.** `[KANIT]` `[r5AuLGly]`

---', 'procedure', 'outreach', '4.2',
   11, 929, 'bc6013fb51029c6459b8356367feb5103fadd08e5a4fcfda093b5acc8304fd18'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/03-outreach-motoru-yazili.md', '§4.2',
   '4.2.D Follow-up karşılaştırma matrisi (motor kontrol paneli)', '| | **Outreach #1** (G1) | **FU #2** (G3) | **FU #3** (G5) | **FU #4** (G7) |
|---|---|---|---|---|
| Amaç | Micro yes al | Netlik ekle | Sıkıştır + sınır koy | Binary karar |
| Uzunluk | Baz | **#1''den kısa** | **#2''den kısa** | **Dizinin en kısası** |
| first name | ✅ (eminsen) | ✅ aynı | ✅ aynı | ✅ aynı |
| company name | ✅ | ✅ aynı | ✅ aynı | ✅ **zorunlu** |
| website | ✅ | — | — | ❌ |
| page `<SAYFA>` | ✅ | ✅ **aynı** | ✅ **aynı** | ❌ |
| website problem `<ACI>` | ✅ | ✅ **aynı** | ✅ **aynı** (tek etiket) | ❌ |
| recognizable reason | ✅ | ✅ **sıkılaştırılmış** | ❌ **çıkarılır** | ❌ |
| consequence mechanics | ✅ | ✅ **sıkılaştırılmış** | ❌ **çıkarılır** | ❌ |
| one outcome `<SONUÇ>` | (framing içinde) | — | ✅ **tek** | ❌ |
| free value `<KANIT>` | ✅ teklif | ✅ tek cümle | ✅ preview olarak | ✅ sadece adı |
| time safety line | ✅ | — | ✅ "minutes, not a project" | ❌ |
| **micro yes** | ✅ | ✅ **DEĞİŞMEZ** | ✅ **DEĞİŞMEZ** | ✅ **DEĞİŞMEZ (binary)** |
| boundary | — | — | ✅ "son dürtüş" | ✅ "thread kapanıyor" |
| Yasak | call istemek | call/fiyat/paket | toplantı/call/fiyat/paket | **her şey** |

`[KANIT]` — `WeGOs99b` `NYO8E9eD` `SyEViEwF` `L9wbBnCJ` `tjK0kf7p` `GmIS3hQ1` `NxPwYXua` `r5AuLGly`

> **DEĞİŞMEZ:** Micro yes tüm temas noktalarında **birebir aynı** kalır. Ders bunu 4 ayrı derste tekrar eder. `[KANIT]`

---', 'gate', 'outreach', '4.2',
   2, 372, '11d0e94acf3e6e357425e05bc515cb9c115a2b2d4433ccf7dc26172fc7ac12c6'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/03-outreach-motoru-yazili.md', '§4.3',
   '4.3 Subject Line kuralları', '**Ne değil:** reklam başlığı değil, hook değil, satış yeri değil. **Ne:** bir iş mesajının **etiketi.** Tek işi, hızlı tarayan ve daha hızlı silen birinden **tek tık** kazanmak. `[KANIT]` `[djbTXA5U · Subject Line]`

**Rakibin kim:** Diğer pazarlamacılar değil — **yorgunluk (fatigue).** Kazanma yolu: **sakin, spesifik, sonraki adım konusunda net.** `[KANIT]`

**İşletme sahibi ne zaman açar:** (1) "Bu benim operasyonumla ilgili olabilir", (2) "Bu vaktimi harcamayacak." Bir subject line **bir tedarikçiden / ortaktan / şirket içinden biri**nden geliyor gibi okunduğunda çalışır; **"outreach" gibi okunduğunda** başarısız olur. `[KANIT]`', 'procedure', 'outreach', '4.3',
   3, 178, '3b1e8fcbb05860ee1a5294e3b4c9ceaf66b8c489ea5bde231dbf74098e371551'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/03-outreach-motoru-yazili.md', '§8',
   '8 kural', '| # | Kural | Detay | Etiket |
|---|---|---|---|
| 1 | **3–4 kelime** (mümkün olduğunca) | Kısalık netliği zorlar ve seni pazarlama alanından çıkarır. Anlam kaybetmeden 3–4 kelime olmuyorsa sıkı tut ama **şişirme.** | `[KANIT]` |
| 2 | **Plain business voice** | Gerçek bir insanın hızlıca yazdığı gibi hissettirmeli, mühendislik edilmiş gibi değil. | `[KANIT]` |
| 3 | **CTA MIRROR RULE** | Subject, mailin içindeki **istenen aksiyonu önizlemek zorunda.** Subject bir kararı ima edip body başkasını isterse **bait** hissi verir. | `[KANIT]` |
| 4 | **İsim sadece doğal duruyorsa** | Zorlanmış first name otomatik görünür ve **deliverability''ye zarar verebilir.** Sadece gerçek birebir mesaj gibi okunuyorsa kullan. | `[KANIT]` |
| 5 | **Sayı sadece netliği artırıyorsa** | Çoğu sayı **ikna aksesuarıdır.** Sadece mesajı daha kesin yapıyorsa kullan. | `[KANIT]` |
| 6 | **Hype dili yok** | Trend kelime yok, "game changer" yok, "massive" yok, büyük vaat yok. **Reklam gibi duruyorsa tamamen yanlıştır.** | `[KANIT]` |
| 7 | **Kampanya sinyallerinden kaçın** | Aşırı noktalama, aşırı büyük harf, satış sıfatları, spam şeklindeki sorular, tuhaf boşluk. **Plain text kazanır.** | `[KANIT]` |
| 8 | **Subject bir sözdür** (transkriptte "Rule A" diye geçiyor — sıradaki 8. kural) | Mailin **ilk satırı** onu **anında** yerine getirmek zorunda. Subject ile ilk satır eşleşmezse güveni ve cevabı anında kaybedersin. | `[KANIT]` |', 'procedure', 'outreach', '8',
   8, 395, '6a1d912bcf7d2859e238b27ea322f03d5d7b63d76fd150242d49eb96fe936f00'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/03-outreach-motoru-yazili.md', 'CTA Mirror doktrini (birebir)',
   'CTA Mirror doktrini (birebir)', '| Mailin CTA''sı | Subject neyi önizler |
|---|---|
| İzin temelli | **İzin** |
| **Micro yes** | **Micro yes** ← bizim yazılı dizide daima bu |
| Call | Call — **ama sadece lead o adım için yeterince sıcaksa** |

> "Subject line ve CTA bir çifttir. Eşleştiklerinde mail güvenli ve dürüst hissettirir; eşleşmediklerinde **tuzak** gibi hissettirir." `[KANIT]` `[djbTXA5U]`', 'procedure', 'outreach', '',
   1, 103, 'd1d7806b6c5f2e4d68061887aa5439f61ac6e8ac8e476f6ed95c1c08200e08de'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/03-outreach-motoru-yazili.md', 'Yazma sırası (motorun kritik detayı)',
   'Yazma sırası (motorun kritik detayı)', 'Çoğu inbox **subject + preview snippet**''i birlikte gösterir. Yani subject tek başına iyi olamaz — **mailin ilk kelimeleriyle birleşince temiz bir iş cümlesi kurmalı.** Subject + preview birlikte "outreach" gibi okunuyorsa kaybettin.
> **"That''s why you don''t write subject lines first. You write the body, then you label it."** `[KANIT]` `[djbTXA5U]`', 'text', 'outreach', '',
   1, 98, 'fb82a31669f16328970bb0a20e493b14f11d8a1d46c64e16537dfb225c165d80'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/03-outreach-motoru-yazili.md', 'Pattern interrupt = klounluk değil, spes',
   'Pattern interrupt = klounluk değil, spesifiklik', '| Çoğu outreach | Sen |
|---|---|
| Belirsiz | **Spesifik** |
| Hype | **Sakin** |
| Uzun | **Kısa ve sıkı** |

`[KANIT]` `[djbTXA5U]`', 'procedure', 'outreach', '',
   1, 38, '640cc3e9b0afa9376488599185f0c7dabad77d7abf8d155af8bf0e092c1956a5'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/03-outreach-motoru-yazili.md', '§3',
   '3 aşamalı 10 saniye pass/fail testi [KANIT] [djbTXA5U]', '**Test 1 — normal iş mesajı mı?**
1. Zaten çalıştığın bir tedarikçiden gelse **normal** görünür müydü?
2. Şirket içinden biri gönderse **normal** görünür müydü?
3. **İş e-postası mı yoksa pazarlama mı?** → Pazarlamaya aitse subject line **yanlıştır.**

**Test 2 — mirror:** Mailin içindeki CTA''yı önizliyor mu? → Hayır ise **yeniden yaz.**

**Test 3 — sahte kişiselleştirme:** Alıcının **ismini çıkarınca hâlâ birebir** hissettiriyor mu? → İsimsiz çöküyorsa sahte kişiselleştirmeye dayanıyordu, **yeniden yaz.**', 'procedure', 'outreach', '3',
   0, 142, 'd4a7652346ab59d978fbcc8a40342f0397bf3af479fa51c9bd34f5fae5aefffd'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/03-outreach-motoru-yazili.md', 'Kaçınılacaklar',
   'Kaçınılacaklar', 'Genel samimiyet · zekice hook''lar · belirsiz vaatler · newsletter tarzı · reklam gibi duran her şey · sert bir pitch geleceğini ima eden her şey.
> **"If you can hear a marketer''s voice when you''re reading this subject line, it''s completely wrong."** `[KANIT]` `[djbTXA5U]`', 'text', 'outreach', '',
   1, 76, 'f44a25a0b9be25c7c10db406018333b5f2ec66bd490b7c50f0aceb8ad3040a05'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/03-outreach-motoru-yazili.md', 'Yaygın hatalar',
   'Yaygın hatalar', 'Subject''i **headline gibi** yazmak · şablon sorular kullanmak · etkileyici görünmek için sayı kullanmak · aşırı büyük harf/noktalama · **subject–body uyumsuzluğu** · tuhaflıkla dikkat çekmeye çalışmak. `[KANIT]` `[djbTXA5U]`', 'text', 'outreach', '',
   1, 63, '94a34d69629da29bca89b08e057b99c035cc2163bb8a98fdd77cc7067464b7bb'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/03-outreach-motoru-yazili.md', 'Kapanış checklist''i',
   'Kapanış checklist''i', '☐ Mümkünse 3–4 kelime ☐ Plain business voice ☐ Hype yok ☐ Tuhaf noktalama yok ☐ Normal iş yazışması gibi duruyor ☐ İlk satır preview''ıyla temiz eşleşiyor ☐ İçerideki CTA''yı aynalıyor ☐ Toplu kampanya gibi durmuyor → **Geçerse kullan.** `[KANIT]` `[djbTXA5U]`', 'procedure', 'outreach', '',
   1, 72, '539a04464094baa68a6fc2eb08d5b10059daa9621d9baa11d1e02315f0b67790'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/03-outreach-motoru-yazili.md', '§9',
   'ŞABLON 9 — Subject line kalıp bankası (kurallara göre üretilmiş)', '> ⚠ Transkriptte **hiçbir örnek subject line verilmiyor** — aşağıdakiler §4.3''ün 8 kuralına ve CTA mirror doktrinine **birebir uyularak** üretilmiş kalıplardır. `[HİPOTEZ]`

| Micro yes''i aynalayan kalıp (EN) | Kelime | TR karşılığı |
|---|---|---|
| `{{page}} — quick note` | 3 | `{{sayfa}} — kısa not` |
| `One thing on {{page}}` | 4 | `{{sayfa}} sayfasında tek şey` |
| `Send you something?` | 3 | `Bir şey göndereyim mi?` |
| `{{company_name}} — {{page}} step` | 3–4 | `{{firma}} — {{sayfa}} adımı` |
| `Quick {{page}} question` | 3 | `Kısa {{sayfa}} sorusu` |

**Kullanım kuralı:** Subject''i **body''yi yazdıktan sonra** seç ve Test 1–2–3''ten geçir. Body''nin ilk satırı subject''in verdiği sözü **anında** karşılamıyorsa subject''i değiştir, body''yi değil (T10 ile birlikte oku). `[KANIT]` `[djbTXA5U]`

---', 'procedure', 'outreach', '9',
   1, 225, '4485ea926ddc12f3d2a9622c3b201006fccc287f1015b21c94129df4c0c8dfe5'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/03-outreach-motoru-yazili.md', '§4.4',
   '4.4 Yes Flow — olumlu cevap gelince ne yapılır', '**Tanım:** Prospect "evet" dediği anda çalıştırdığın **operasyon dizisi.** Akıcı olmakla, zekice olmakla, kapatmakla ilgili değil — etkileşimi **düşük riskli, yüksek güvenli** tutmak ve **tek temiz adım** ilerletmekle ilgili. `[KANIT]` `[dDrZq0ai · Yes Flow]`

**3 başarısızlık modu:** Yeni başlayanlar **donar** · orta seviyeler **doğrudan call''a atlayıp baskıyı yükseltir** · kötü operatörler **"evet"i tuzak gibi hissettirir** ve thread ölür. `[KANIT]`

> **"A yes reply is a window."** Evet dediklerinde **hareket halindedirler**; bu hareket hızla söner çünkü operatörler işlerine geri döner. Geç veya dağınık cevap verirsen thread ölür. `[KANIT]`
> **"In AI automation, containment is trust."** `[KANIT]`', 'procedure', 'outreach', '4.4',
   4, 197, 'f4f1bf3df3fb705fb8e1f08aa9e03a670348fc56fcaf7f3c92829922eeef195d'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/03-outreach-motoru-yazili.md', '§8',
   '8 kural', '| # | Kural | Etiket |
|---|---|---|
| 1 | **Thread sıcakken cevapla.** Hız burada çaresizlik değil, **yetkinliktir.** Yavaş cevap momentumu çöpe atar. | `[KANIT]` |
| 2 | **Anlaşmayı thread ortasında değiştirme.** Bir şey almaya evet dediler → **o şeyi gönderirsin.** Pitch''e dönmezsin. | `[KANIT]` |
| 3 | **View-only ve düşük friction.** Attachment yok, login yok, erişim talebi yok, kurulum yok, form yok. | `[KANIT]` |
| 4 | **Neye bakacaklarına dair TEK talimat ver.** Rehbersiz gönderilen varlık tüketilmez. | `[KANIT]` |
| 5 | **TEK nitelendirme sorusu sor.** Cevaplaması kolay olsun. Amaç **yönlendirme (routing)**, sorgulama değil. | `[KANIT]` |
| 6 | **Hak etmeden call isteme.** Hak edilmiş = free value''yu gördüler **veya** acının gerçek olduğunu doğruladılar. | `[KANIT]` |
| 7 | **Opsiyonaliteyi koru.** "Evet" **geri alınabilir** hissettirmeli. Tuzağa düştüklerini hissederlerse cevap vermeyi bırakırlar. | `[KANIT]` |
| 8 | **Kapsamı kontrol et.** **Tek workflow''da kal.** Yes flow''da kapsamı büyütürsen implementation korkusu yaratırsın ve thread yavaşlar. | `[KANIT]` |', 'procedure', 'outreach', '8',
   8, 303, 'deb614a4862842a41d6f810e7c3d912ddac397e52ae79c8cdc6b56b73d0357de'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/03-outreach-motoru-yazili.md', 'Cevap vermeden ÖNCE: "evet"i sınıflandır',
   'Cevap vermeden ÖNCE: "evet"i sınıflandır', '| Tip | Tanım | Etiket |
|---|---|---|
| **1 · Permission Yes** | Free value göndermeye izin verdiler | `[KANIT]` |
| **2 · Interest Yes** | Meraklılar, daha fazlasını istiyorlar ama **henüz ispat görmediler** | `[KANIT]` |
| **3 · Engagement Yes** | Öne eğiliyorlar, **soru soruyorlar** | `[KANIT]` |
| **4 · Call Yes** | **Açıkça call istediler** veya zaman önerdiler | `[KANIT]` |

Cevabın tipe göre değişir; ilke aynı kalır: **one step forward, low risk, clear next action.** `[KANIT]` `[dDrZq0ai]`', 'procedure', 'outreach', '',
   5, 140, 'a777063019078ad20962695ad9aee4932ac0cedfe8a5e14d69ff365b3fbd11cf'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/03-outreach-motoru-yazili.md', '§6',
   '6 ADIM', '| Adım | Adı | Ne yapılır | Etiket |
|---|---|---|---|
| **1** | **Confirm and deliver cleanly** | Sakin bir teyitle cevapla ve free value''yu **söz verdiğin gibi** teslim et. Ekstra satış yok, ekstra paragraf yok, yeni iddia yok. Teslimat **scam içgüdüsünü azaltmalı**: **tek temiz link, normal görünen domain.** Link kısaltıcı yok, rastgele attachment yok, **birden fazla link yok.** Üç link + duvar metin = şüphe + tıklama kaybı. **`<KANIT>` tek şey, tek yerde, view-only.** | `[KANIT]` |
| **2** | **Lower click fear in one sentence** | Güvenmelerini isteme; **korkuyu kaldır.** Çerçeve: **view only · kısa inceleme süresi · tek workflow''a odaklı.** Hype yok, risk azaltma var. | `[KANIT]` |
| **3** | **Direct attention** | Çoğu prospect varlığı tüketmez çünkü **neye bakacağını bilmez.** Bunu **tek net izleme talimatı** vererek engellersin. Checklist değil — **tek birincil şey.** Bir dakikanın altında anlarlarsa devam ederler; kafaları karışırsa dururlar. | `[KANIT]` |
| **4** | **Ask one qualifying question that feels natural** | Nitelendirme saldırganlık değil, **saygıdır.** İki kısıt: **düşünmeden cevaplanabilir** + **workflow''un canlı/takip edilmeye değer olup olmadığını ortaya çıkarır.** **Bütçe sorma.** Soru 3 şeyi yapar: acıyı/hedef sonucu doğrular · **doğru kişi olduklarını** doğrular · **baskısızca sonraki adımı kurar.** Satış script''i gibi hissettirirse kopar — **operatörden operatöre** olmalı. | `[KANIT]` |
| **5** | **Bridge to a short call only when earned** | Call önermek için **sadece 2 geçerli sebep** var: (a) free value''yu gördüler ve workflow alakalıydı (bunu nitelendirme sorusundan öğrenirsin), (b) acının gerçek olduğunu doğruladılar ve bir yol istiyorlar. **"A call isn''t a reward for replying. A call is a tool for making a decision."** Call **pitch gibi hissettiğinde** başarısız olur; **kapsam ve risk toplantısı** gibi hissettiğinde kazanır. Çerçevele: kısa · kapsanmış · spesifik amaçlı — workflow''da hizalanmak, kısıtları doğrulamak, başarının neye benzediğini netleştirmek, fizibiliteyi doğrulamak, sonraki adımları doğrulamak. **Risk reversal:** onları seni dinlemeye davet etmiyorsun; **belirsizliği hızla azaltmayı** teklif ediyorsun. | `[KANIT]` |
| **6** | **Set boundaries and protect trust** | Bait-and-switch yok. **Kısa call sözü verdiysen kısa olacak. Tek workflow dediysen tek workflow kalacak. View-only dediysen view-only kalacak.** Hiçbir şey güveni "bir şey söyleyip başka şey teslim etmek" kadar hızlı yakmaz. | `[KANIT]` |

##### ŞABLON 10 — Yes Flow ilk cevabı (EN, doldurmalı)

> **Hi {{first_name}},**  `[HİPOTEZ — greeting standardı Email X''ten devam]`
>
> **Here it is: {{single_clean_link}}**  `[KANIT — "one clean link... one thing in one place"]`
>
> **It''s view only, takes a couple of minutes, and it''s focused on one workflow — {{one_workflow}}.**  `[KANIT — "view only, short review time, focused on one workflow"]`
>
> **The main thing to look at is {{one_viewing_instruction}}.**  `[KANIT — "one clear viewing instruction... one primary thing, not a checklist"]`
>
> **{{one_qualifying_question}}**  `[KANIT — "ask one qualifying question... easy to answer without thinking"]`

**`{{one_qualifying_question}}` üretme kuralı:** Tek soruyla 3 şeyi birden yapmalı — acı/hedef teyidi + doğru kişi teyidi + baskısız sonraki adım kurulumu. Bütçe sorusu **yasak.** Ton: operatörden operatöre. `[KANIT]` `[dDrZq0ai]`

##### ŞABLON 11 — Yes Flow ilk cevabı (TR)

> **Merhaba {{isim}},**
>
> Buyurun: **{{tek_temiz_link}}**
>
> Sadece görüntüleme, birkaç dakika sürer ve tek bir akışa odaklı — **{{tek_workflow}}**.
>
> Bakmanız gereken asıl şey: **{{tek_bakma_talimati}}**.
>
> **{{tek_nitelendirme_sorusu}}**

`[HİPOTEZ]` — uyarlama; iskelet `[KANIT]` (`dDrZq0ai`).

##### ŞABLON 12 — Call köprüsü (hak edildiyse)

> **{{workflow_confirmation}} — worth a short call to align on the workflow, confirm the constraints and what success looks like, and confirm feasibility and next steps?**  `[KANIT — call çerçeveleme unsurları birebir dersten: "align on the workflow, confirm the constraints, what does success look like, confirm feasibility and confirm the next steps"]`

**TR:** *"{{workflow_teyidi}} — kısa bir görüşmede akışta hizalanıp kısıtları, başarının neye benzediğini ve uygulanabilirliği netleştirelim mi?"* `[HİPOTEZ]`', 'gate', 'outreach', '6',
   8, 1195, '9af247eaf12a6c882c9b9fa0f1ce66fe76dfc13fdb7f6e6c8474b17eb3ee60ab'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/03-outreach-motoru-yazili.md', 'Yes Flow yaygın hataları',
   'Yes Flow yaygın hataları', 'Free value''yu **geç göndermek** (momentum tamamen ölür) · evet''ten sonra **fazla açıklamak** (pitch''e döner) · **yeni iddialar** eklemek · dağınık link / dağınık free value göndermek · **birden fazla free value** göndermek · **hemen call istemek** · **birden fazla nitelendirme sorusu** (sorguya döner) · **heyecanlı ton.**
> **"Excitement reads like sales pressure, whereas calm reads like competence."** `[KANIT]` `[dDrZq0ai]`', 'text', 'outreach', '',
   1, 119, 'dc154feb9c9979ece2d50ad28e2d6c628fb7dc8c4866c3ba17da2a07043b89fb'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/03-outreach-motoru-yazili.md', '§9',
   'Yes Flow kalite checklist''i (gönderimden önce, 9 soru)', '☐ Hızlı cevap verdin mi? ☐ Tam olarak söylediğin şeyi mi teslim ettin? ☐ Free value **view-only ve temiz erişimli** mi? ☐ Tıklama korkusunu düşürdün mü? ☐ **Bakılacak tek şeyi** söyledin mi? ☐ **Tek kolay** nitelendirme sorusu sordun mu? ☐ Hak edilmedikçe call istemekten kaçındın mı? ☐ Opsiyonel ve düşük baskılı hissettiriyor mu? ☐ Kapsam **tek workflow**''da kapsanmış mı? → **Bir tanesi bile kalırsa göndermeden önce düzelt.** `[KANIT]` `[dDrZq0ai]`', 'procedure', 'outreach', '9',
   1, 126, '2f0427520fba467d8fa66e029ab60fc17ae3f9cf5e9c03841cc8008a425af68d'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/03-outreach-motoru-yazili.md', 'Yes Flow sonrası sessizlik protokolü',
   'Yes Flow sonrası sessizlik protokolü', '| Durum | Aksiyon | Etiket |
|---|---|---|
| Evet dedi, free value''yu gönderdin, **sustu** | Panikleme, **suçlulukla kovalama.** **Yeni bir sebeple liderlik ederek** takip et: (a) inceleme süresini azalt, (b) neye bakacaklarını netleştir, (c) sonraki adımı **daha da küçült.** | `[KANIT]` |
| **Görüntüledi ama cevap vermedi** | **Tek bir evet/hayır sorusu** sor — döngüyü temiz kapatan cinsten. | `[KANIT]` |
| **Sorularla cevap verdi** | **Doğrudan cevapla** ve thread''i kapsanmış tut. Kapsamı büyütme, **email üzerinden discovery başlatma.** Ya **tek bir netleştirme cevabı** ver ya da **net amaçlı kısa bir call** öner. | `[KANIT]` |

---', 'procedure', 'outreach', '',
   3, 179, 'e4ba966a440981b89220c02b95382106570063213f57999a568c3ddd269b7eee'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/03-outreach-motoru-yazili.md', '§5',
   '5. CEVAP DALLARI (Reply Branches) — gelen her cevap tipine karşılık', '> **ÇEKİRDEK KURAL: "Cadence is for no response. Branches are for response."**
> Cevap geldiği an **hangi gün cadence''inde olursan ol** follow-up''ı **durdurursun** ve dala göre cevap verirsin. `[KANIT]` `[s3Wbjw78 · Reply Branches]`

| Dal | Tetikleyici örnekler (birebir) | Doğru karşılık | Etiket |
|---|---|---|---|
| **1 · ENGAGED → BOOK** | "Yes" · "Send details" · "What is this exactly?" · "How much does it cost?" · "Can you show me?" · "Call me tomorrow" · seni doğru kişiye forward ediyorlar · takvimini istiyorlar | **Aynı gün cevapla.** Her şeyi açıklama. **Doğrudan booking''e geç.** Tek amaç: karar verici konuşmasının **takvime girmesi.** | `[KANIT]` |
| **2 · SOFT INTEREST → BOOKING MICRO CADENCE** | "Sounds interesting" · "Maybe" · "Send something over" · "What do you mean?" · "We''re kind of busy right now" | Ne evet ne hayır — **havada duruyorlar.** **Micro cadence** çalıştır (aşağıda). Tek amacı: **bir zaman almak.** **Soft interest hızla çevrilmezse çürür.** | `[KANIT]` |
| **3 · NOT NOW → NURTURE** | "We''re sorting this out next quarter" · "Message me in a month" · "We''re busy right now" | Bu **reddetme değil, zamanlama kısıtıdır.** **Saygı göster · zaman çerçevesi al · sonraki temasi ayarla · temiz çık.** | `[KANIT]` |
| **4 · NOT INTERESTED → CLOSED** | "Not interested" · "Stop messaging" · "We don''t need this" | **Tek kibar kapanış.** Ton izin veriyorsa **tek temiz routing sorusu.** Kesin veya düşmancaysa **anında kapat.** **Savunma yok, kovalama yok, tartışma yok. Closed means closed.** | `[KANIT]` |', 'procedure', 'outreach', '5',
   5, 429, 'af449c2e1a75b37d42cf4b81e9c501b31f09a363040bedc021f8ffca85f0d2c1'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/03-outreach-motoru-yazili.md', '§5.1',
   '5.1 ŞABLON 13 — Branch 2 · Booking micro cadence (3 adım, birebir)', '**Yapı:** (1) tek satırda alakayı doğrula → (2) **iki saat öner veya onlarınkini sor** → (3) **binary sor** (book / not priority). `[KANIT]` `[s3Wbjw78]`

> **"Got it. Quick one — are you the person who handles {{X}}? If yes, easiest 10 minutes. I can do {{time_A}} or {{time_B}}, which works?"** `[KANIT — birebir]`

**Cevap veriyor ama hâlâ booking''den kaçıyorsa (fallback):**
> **"No worries. Should I close this for now or circle back next month?"** `[KANIT — birebir]`

**TR:**
> *"Anladım. Kısa bir soru — **{{X}}** tarafına bakan kişi siz misiniz? Öyleyse en kolayı 10 dakika. **{{saat_A}}** veya **{{saat_B}}** uygun olur mu?"*
> *"Sorun değil. Şimdilik kapatayım mı, yoksa gelecek ay tekrar mı döneyim?"* `[HİPOTEZ]` — uyarlama.', 'procedure', 'outreach', '5.1',
   1, 205, 'a27681ba3ff9445c0be4b076e06413b9779d8398defa7a33317d06beffa639a9'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/03-outreach-motoru-yazili.md', '§5.2',
   '5.2 ŞABLON 14 — Branch 3 · Not now → nurture (2 adım)', '**Netlik satırı:**
> **"Understood. When does this become a priority again — next month or next quarter?"** `[KANIT — birebir]`

**Kilitleme satırı:**
> **"Perfect. I''ll circle back {{specific_week_or_date}}."** `[KANIT — birebir]`

Sonra: **normal cadence''i bırak, nurture''a al.** `[KANIT]` `[s3Wbjw78]`

**TR:** *"Anladım. Bu ne zaman tekrar öncelik haline gelir — önümüzdeki ay mı, önümüzdeki çeyrek mi?"* → *"Harika, **{{tarih}}** tekrar döneceğim."* `[HİPOTEZ]`', 'procedure', 'outreach', '5.2',
   1, 130, '7ffb0c49eb3f250b2e1cbf31e89a208c9bc62f9f768ff9de39bdc496ff2e16cb'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/03-outreach-motoru-yazili.md', '§5.3',
   '5.3 ŞABLON 15 — Branch 4 · Not interested → closed', '**Ton izin veriyorsa TEK routing sorusu (fazlası yok):**
> **"Understood. Before I close this — is there someone else who owns this, or is it a firm overall no?"** `[KANIT — birebir]`

**Kesin / düşmanca ise:** hiçbir şey yazma, **anında kapat.** `[KANIT]` `[s3Wbjw78]`

**TR:** *"Anladım. Kapatmadan önce — bu konuya bakan başka biri var mı, yoksa net bir hayır mı?"* `[HİPOTEZ]`', 'procedure', 'outreach', '5.3',
   1, 106, 'af6a0ff7ee832649e61f6c6547fc95eaf110c24b33be5cfa538b6aac9da0e59b'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/03-outreach-motoru-yazili.md', '§5.4',
   '5.4 ŞABLON 16 — Branch 1 · Engaged → book', '**Kural:** aynı gün, açıklama yok, doğrudan booking. `[KANIT]` `[s3Wbjw78]`
> **"Easiest is 10 minutes. I can do {{time_A}} or {{time_B}} — which works?"** `[HİPOTEZ — "move directly to booking" + Branch 2''deki birebir "easiest 10 minutes / time A or time B" kalıbının Branch 1''e taşınması]`

**TR:** *"En kolayı 10 dakika. **{{saat_A}}** veya **{{saat_B}}** — hangisi uyar?"* `[HİPOTEZ]`', 'text', 'outreach', '5.4',
   1, 108, '85ff46c451f6396b2d3a2180ef9f813f8d6b9ae06db42e322d311472d3434b4d');

insert into skill_chunks (version_id, doc, section, heading, body, kind, engine, step, evidence_count, token_estimate, sha256)
values ((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/03-outreach-motoru-yazili.md', '§5.5',
   '5.5 Dal seçim matrisi (tek bakışta)', '| Cevapta ne var? | Dal | İlk hamle | Süre |
|---|---|---|---|
| Net ilgi / soru / "göster" / yönlendirme / takvim talebi | **1** | Booking | **Aynı gün** |
| İlgi var ama taahhüt yok, "belki", "meşgulüz" | **2** | Micro cadence | Hızlı — **çürür** |
| Zaman çerçevesi verdi ("gelecek çeyrek") | **3** | Tarih al, kilitle, çık | Nurture |
| Sert hayır / "stop" | **4** | Tek kapanış (veya hiç) | **Anında kapat** |

`[KANIT]` `[s3Wbjw78]` · "stop" gelirse tartışma, lead''i çıkar `[KANIT]` `[L9wbBnCJ]`

---', 'procedure', 'outreach', '5.5',
   2, 141, '5391bdf686900a282710a50c5af7cf9180b483596a910466c67685772b42d569'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/03-outreach-motoru-yazili.md', '§6',
   '6. GELMEYEN RANDEVU (No Show Recovery)', '> **Bu, normal cadence kurallarını kırdığımız TEK yerdir.** Sebep: **no show ≠ ilgisizlik.** Çoğu no show **zamanlama kaosudur** — kaçırılan takvim uyarısı, arka arkaya toplantılar, unutma, geç kalıp utanma. `[KANIT]` `[n5sxiqNq · No Show Recovery]`
> **Ezberlenecek cümle: "No show equals timing problem until proven otherwise."** `[KANIT]`', 'text', 'outreach', '6',
   2, 95, '58969cbdbdc64f94e00fdddeab0fbc20a3bfd7e77e2a810c1a1a4640590240d4'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/03-outreach-motoru-yazili.md', '§6.1',
   '6.1 No-show cadence — pazarlık edilemez', '| Zaman | Aksiyon | Amaç | Kısıt | Etiket |
|---|---|---|---|---|
| **+10 dakika** | **Anında reschedule girişimi.** Bir kez mesaj — kısa ve sakin. Call ise **10. dakikada bir kez** arayabilirsin. | Kolay bir çıkış + yeni bir slot ver | **Tek girişim. Spam yok.** | `[KANIT]` |
| **Aynı gün** | **İkinci girişim** — hâlâ profesyonel. Cevap gelmediyse aynı gün takip mesajı. | **24–48 saat içinde** yeniden planlamak | İki saat seçeneği ver | `[KANIT]` |
| **Ertesi gün** | **Son girişim.** | **Baskısız netlik zorlamak** | Son. | `[KANIT]` |
| **Sonrası** | **NURTURE.** Kovalamayı bırak. | **30 gün sonra** veya bir tetikleyici olduğunda (yeni bir sistem, yeni bir AI farkındalık dalgası) | — | `[KANIT]` |', 'procedure', 'outreach', '6.1',
   4, 197, 'eab7acaf5dece283c9f13bbf52c5f1ef0aa34a190fec4d323614eb2733a72d46'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/03-outreach-motoru-yazili.md', '§6.2',
   '6.2 ŞABLON 17 — No show +10 dakika', '> **"All good, I''m here. Want to run it now or should we rebook for later today?"** `[KANIT — birebir]`
**TR:** *"Sorun değil, buradayım. Şimdi yapalım mı yoksa bugün ilerisi için mi ayarlayalım?"* `[HİPOTEZ]`', 'text', 'outreach', '6.2',
   0, 59, 'c6c3aeaeba8bb489470968a937ec7d25f3cb61f3d39ad141963c191c956c69c4'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/03-outreach-motoru-yazili.md', '§6.3',
   '6.3 ŞABLON 18 — No show aynı gün', '> **"Looks like today got away from you. No worries — I can do {{time_A}} or {{time_B}} tomorrow, which works?"** `[KANIT — birebir]`
**TR:** *"Bugün yoğun geçmiş görünüyor. Sorun değil — yarın **{{saat_A}}** veya **{{saat_B}}** uygun olur mu?"* `[HİPOTEZ]`', 'text', 'outreach', '6.3',
   0, 72, '4120fcf8585bdee4523361dfedcd2f01aae037ffba2d5c251597342276867750'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/03-outreach-motoru-yazili.md', '§6.4',
   '6.4 ŞABLON 19 — No show ertesi gün (son girişim)', '> **"If it''s not priority right now, all good. Tell me what month to circle back and I''ll leave you alone until then."** `[KANIT — birebir]`
**TR:** *"Şu an öncelik değilse hiç sorun değil. Hangi ay tekrar döneyim söyleyin, o zamana kadar rahatsız etmem."* `[HİPOTEZ]`

> Bu, **saygıyı korurken kontrolü geri almanın en temiz yoludur.** `[KANIT]` `[n5sxiqNq]`', 'text', 'outreach', '6.4',
   1, 100, 'a3585c6c191a53e4a786fc0653a740c0f10a98134f82b512aa81a6f176c023ea'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/03-outreach-motoru-yazili.md', '§6.5',
   '6.5 No show''da YAPILMAYACAKLAR', '❌ Aynı gün beş mesaj ❌ Suçluluk yaratmak (guilt trip) ❌ Kırgın ses tonu ❌ Paragraflar yazmak ❌ Bir hafta boyunca "just checking in".
**No show recovery: fast, controlled, finite.** `[KANIT]` `[n5sxiqNq]`

---', 'text', 'outreach', '6.5',
   1, 58, '50fe65c6f9b69e76144cc64066103e828da04cf837619f68691c2753fbe18e5d'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/03-outreach-motoru-yazili.md', '§7',
   '7. WRITTEN FIRST CADENCE — TAM ÇALIŞTIRMA SIRASI', '> "This is the written first operating system. Same cadence whether you''re using email or DMs. Because written is written. **Platforms change, people don''t.**" `[KANIT]` `[Ut0BcX8v · Written First Cadence]`
> **Program pazarlık edilemez:** Gün 1 Email/DM 1 · Gün 3 Follow-up 2 · Gün 5 Follow-up 3 · Gün 7 Follow-up 4. **Max one touch per day. No doubles, no panicking.** `[KANIT]`', 'text', 'outreach', '7',
   2, 106, '04e8d9679aae504b4fd621ffdf7e5fc02b163ffaba889984466e8b35059a900d'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/03-outreach-motoru-yazili.md', '§7.0',
   '7.0 Ön koşullar (dokunmadan önce)', '| ☐ | Kontrol | Kaynak |
|---|---|---|
| ☐ | Prospect **tracker''a** yazıldı | `reNTvFS0` |
| ☐ | §0.3 karar ağacı ile **Written first** seçildi | `vBSNlJrr` |
| ☐ | §0.4 ile **tek alt şerit** seçildi (Email **veya** DM, ikisi değil) | `WvMkcHdT` |
| ☐ | §3.4''ün 9 adımı ile Variable Y dolduruldu | `H4E8purO` |
| ☐ | `<ACI>` 3 testten geçti (visible fast / logical / decision tied) | `H4E8purO` |
| ☐ | `<ACI>` **paraya en yakın choke point** mi kontrol edildi | `NYO8E9eD` |
| ☐ | Pain mi outcome mu framing kararı verildi | `NYO8E9eD` |
| ☐ | Body yazıldı, **sonra** subject line etiketlendi | `djbTXA5U` |
| ☐ | 10 saniye testi (§3.8, iki set) geçildi | `H4E8purO` `NYO8E9eD` |
| ☐ | Deliverability kontrol listesi (§2.2) geçildi | `djbTXA5U` `dDrZq0ai` |', 'procedure', 'outreach', '7.0',
   0, 211, '82702c33392eccf0340d29e457861ca9bce0a8fa3e6c7dd26f527536fa69dfc4'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/03-outreach-motoru-yazili.md', '§7.1',
   '7.1 Gün gün çalıştırma tablosu', '| Gün | Ders adı | Bu temasın İŞİ | Gönderilen | Yasak | Kaynak |
|---|---|---|---|---|---|
| **1** | Email/DM 1 | **Pattern interrupt + relevance + basit CTA.** 3 şeyi hızla yapar: kime ulaştığın (niş spesifik) · neden önemli (**sonuç**, araç değil) · **tek net sonraki adım** (küçük istek). "A knock on the door, not a presentation." | **ŞABLON 1/2** | Tüm teklifi açıklamak · teknoloji boşaltmak · sert pitch · "check if you saw this" enerjisi · **call istemek** | `Ut0BcX8v` `WeGOs99b` `NYO8E9eD` |
| **3** | Follow-up 2 | **Tek proof point ekle + friction''ı azalt.** Çoğu insan gün 1''de sıkıcı sebeplerle cevap vermez (meşgul, kaçırdı, unuttu). Gün 3 bir sebep daha ekler: **proof proxy — bizim senaryomuzda prototip** · mikro içgörü veya spesifik gözlem. Sonra **aynı basit CTA''yı tekrar sor.** → **"One new reason, same ask."** | **ŞABLON 3/4** | Yeni sorun eklemek · call/fiyat/paket · veri ima etmek · #1''den uzun olmak | `Ut0BcX8v` `SyEViEwF` `L9wbBnCJ` |
| **5** | Follow-up 3 | **Netlik + hedefi daraltma.** Gün 5, en yaygın başarısızlığı kaldırır: **yanlış kişiyle konuşmak.** İki şeyden **birini** yaparsın: (a) temiz **routing sorusu** — *"Is this you?"* / *"Who owns this?"* veya (b) **problem cümlesini sıkılaştır** ki kimin cevaplaması gerektiği bariz olsun. "Day 5 is designed to hit the correct brain in the building." | **ŞABLON 5/6** | Mekanikleri yeniden açıklamak · yeni friction · toplantı/call/fiyat · duygusal ton | `Ut0BcX8v` `tjK0kf7p` `GmIS3hQ1` |
| **7** | Follow-up 4 | **Binary karar + engagement tetiği.** Baskısız netlik. Kolay cevaplanır binary soru: *"Worth a quick look — yes or no?"* / *"Should I speak to you or someone else?"* **Gün 7 bir checkpoint''tir; outreach sonsuz değildir.** | **ŞABLON 7/8** | Açıklama · mekanik · sorunu tekrarlamak · ikincil CTA · takvim linki | `Ut0BcX8v` `NxPwYXua` `r5AuLGly` |

`[KANIT]` — tüm satırlar.', 'gate', 'outreach', '7.1',
   1, 521, 'bf0d3db08487596a94aed65b1a1ac19cb65d0131710e834d91377b7e46124e6f'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/03-outreach-motoru-yazili.md', '§7.2',
   '7.2 GÜN 5 ÇAKIŞMASININ ÇÖZÜMÜ (motor kararı)', 'İki ders gün 5 için farklı vurgu veriyor:
- `Ut0BcX8v · Written First Cadence`: gün 5 = **routing sorusu / hedefi daraltma** ("Is this you? Who owns this?"). `[KANIT]`
- `tjK0kf7p + GmIS3hQ1 · Follow-up #3`: gün 5 = **tek friction + tek outcome''a sıkıştırma + sınır.** `[KANIT]`

**Motor kararı:** Written Pathway (FU#3) **birincil spesifikasyondur** — çünkü blok blok, kural kural verilmiştir. Routing sorusu ise **koşullu varyanttır**: yalnızca **yanlış kişide olduğundan şüpheleniyorsan** (ör. `info@`''ya yazdın, imza gelmiyor, kim olduğu belirsiz) ŞABLON 5''in Blok 2''sinden **önce** tek satır routing sorusu eklersin. Aksi halde saf sıkıştırma uygularsın. `[HİPOTEZ]` — iki dersin sentezi.', 'text', 'outreach', '7.2',
   2, 193, 'a97e29b6d93aa4f6cec9c8bf3cb55e3b0fb24711cff50718f36568f62d34c058'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/03-outreach-motoru-yazili.md', '§7.3',
   '7.3 Gün 7 checkpoint kararı', '```
Gün 1–7 içinde HERHANGİ bir anda engagement var mı?  (§1.4 listesiyle kontrol et)
├── EVET → cadence DUR. §5 dallarına geç. AYNI GÜN cevap ver.
└── HAYIR → Bir kez eskale et (Written → Calls):
             Gün 8  Call 1
             Gün 10 Call 2
             Gün 12 Call 3
             └── Gün 14 → BOOKED / NURTURE (30 gün) / CLOSE
```
`[KANIT]` `[reNTvFS0]` `[JyW8M2wX]` `[Ut0BcX8v]`', 'procedure', 'outreach', '7.3',
   1, 109, 'c033e8d286ed1d2e0f6bae0657846f6f073507500a591561a9183e2b15679e22'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/03-outreach-motoru-yazili.md', '§7.4',
   '7.4 Tam yaşam döngüsü (tek diyagram)', '```
Tracker''a yaz
   ↓
Pathway Selector (S1→S2→S3)  →  WRITTEN FIRST
   ↓
Alt şerit seç: Email VEYA DM   (asla ikisi)
   ↓
Variable Y (9 adım) → 10 sn testi ×2 → deliverability listesi
   ↓
G1 ─ G3 ─ G5 ─ G7      [max 1 touch/gün, hafta 1''de max 4 touch]
   │
   ├─ CEVAP GELDİ → §5 Dallar
   │     ├─ Branch 1 Engaged  → aynı gün booking
   │     ├─ Branch 2 Soft     → micro cadence (§5.1)
   │     ├─ Branch 3 Not now  → tarih al → nurture (§5.2)
   │     └─ Branch 4 No       → tek kapanış → CLOSED (§5.3)
   │
   ├─ MICRO YES GELDİ → §4.4 YES FLOW (6 adım)
   │     → <KANIT> teslim → 1 nitelendirme sorusu
   │     → hak edildiyse KISA CALL → Decision Call
   │           └─ NO SHOW olursa → §6 (+10dk / aynı gün / ertesi gün / nurture)
   │
   └─ CEVAP YOK (G7) → ESKALASYON (1 kez): G8 · G10 · G12 call
                          ↓
                       GÜN 14 → BOOKED | NURTURE (+30 gün) | CLOSE
```
`[KANIT]` — tüm düğümler derslerden; diyagram formu `[HİPOTEZ]`.', 'procedure', 'outreach', '7.4',
   1, 271, '10612ee0e211d23ce4f688f0f2d99c894f0d030b8e282c11302c6b827d97dae3'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/03-outreach-motoru-yazili.md', '§7.5',
   '7.5 Written yolunun üç mutlak cümlesi', '1. **"Written is not talking. Written is earning the right to talk."** `[KANIT]` `[WvMkcHdT]`
2. **"Text is for access, calls are for decisions."** `[KANIT]` `[Ut0BcX8v]`
3. **"Your goal is not a long DM conversation or a long email. Your goal is one simple outcome: book the decision maker conversation."** `[KANIT]` `[WvMkcHdT]`

---', 'procedure', 'outreach', '7.5',
   3, 94, '2aace12098fac51ebc55d2bde3e54da531a466ae45351d1f829f2b794d8b076f'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/03-outreach-motoru-yazili.md', '§8.1',
   '8.1 Bilinçli olarak dışarıda bırakılanlar (başka modülün konusu)', '| Konu | Nerede geçiyor | Neden burada değil |
|---|---|---|
| **Calls First tam oyun kitabı** — call 1''in 5 hedefi, recap email''in 5 bileşeni (kim olduğun, neyle yardım ettiğin/sonuç, neden aradığın, sonraki adım link/saatler), gatekeeper yönetimi (doğru kişi / en iyi saat / direkt hat veya email), close-loop enerjisi (*"I''ll assume now isn''t priority, I''ll close this out and circle back later"*), "ne zaman kovalamayı bırakmalı" listesi, calls''ta "movement" tanımı | `P1B1OPlL · Calls First Cadence` | Bu dosya **yazılı** yol motorudur. Sadece §1.1 tablosunda cadence satırı olarak var. Ayrı motor gerekir. `[KANIT]` |
| **IRL First tam oyun kitabı** — gün 1 ziyaretin 5 hedefi, gün 2 follow-up mesajının 3 satırlık yapısı (ziyareti referansla / sonucu tekrarla / toplantı veya doğru kişiyi iste), gün 5''in 4 "temiz tetik" koşulu, IRL''de engaged/not engaged listeleri, "clean exit" protokolü | `IlGVVb0J · IRL First Cadence` | Aynı sebep. `[KANIT]` |
| **Decision Call''ın kendisi** — flow kontrolü, diagnose, quantify, qualify, next step kilitleme | `jU73G7gz` (sadece işaret ediliyor) | Ders bunu "gerçek satışın olduğu yer" diye tarif edip **başka modüle** bırakıyor (`03-The-Decision-Call.txt`). `[KANIT]` |
| **Free value / prototype''ın nasıl üretileceği** | Her yerde `<KANIT>` olarak referans veriliyor | İki transkript de **nasıl yapıldığını anlatmıyor** — sadece nasıl **çerçeveleneceğini** anlatıyor (küçük kapsam, hızlı yargılanır, view-only, tek workflow). Üretim yöntemi **başka modülde.** `[KANIT]` |', 'procedure', 'outreach', '8.1',
   4, 422, '2acced234899bb782fb745dc92d969cfe87e9ab1fc9eeb55850ca15278430e55'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/03-outreach-motoru-yazili.md', '§8.2',
   '8.2 Derste OLMAYAN — motorun dolduramayacağı boşluklar', '| Boşluk | Durum | Etiket |
|---|---|---|
| **Tam e-posta gövdeleri** | Ekranda **kasıtlı karartılmış**; transkriptte tam mail metni yok. §4''teki şablonlar blok spesifikasyonundan kurgulanmıştır. | `[HİPOTEZ]` |
| **Örnek subject line''lar** | **Hiç verilmiyor.** Sadece 8 kural + 3 test. ŞABLON 9 kurallardan türetilmiştir. | `[HİPOTEZ]` |
| **Teknik e-posta altyapısı** | SPF / DKIM / DMARC / domain warm-up / günlük gönderim limiti / bounce eşiği — **hiçbiri geçmiyor, sayı yok.** Anti-Spam Law dersi **davranışsal**, teknik değil. | `[HİPOTEZ]` |
| **Beklenen oranlar** | Open rate, reply rate, booking rate — **hiçbir sayı verilmiyor.** "Low open rate" için sebep listesi var, hedef yok. | `[HİPOTEZ]` |
| **Günlük/haftalık hacim** | Kaç prospect''e gönderileceği söylenmiyor. Sadece nitel kural: *"If you turn it into a research project, you''ll never send enough to learn."* ve *"the fix is more prospects."* | `[KANIT]` (nitel) / sayı `[HİPOTEZ]` |
| **Tracker''ın alanları** | Tracker zorunlu tutuluyor ama **hangi kolonlar** olacağı söylenmiyor. | `[HİPOTEZ]` |
| **Fiyat / teklif yapısı** | Yazılı outreach''te **fiyattan bahsetmek yasak** — teklifin kendisi başka modülün konusu (`02-Offer-Blueprint.txt`). | `[KANIT]` (yasak) |
| **"3 dakika" iddiasının kaynağı** | Ders "three minute decision" ve "3 dakika kredibilite kuralı" der ama **hangi kapsamın kaç dakika ettiğini** tanımlamaz — sadece "preview küçükse iddia güçlü olabilir" der. | `[KANIT]` (kural) / kalibrasyon `[HİPOTEZ]` |
| **DM''e özel uyarlama** | Cadence "email ve DM''de aynı" der ama **DM için ayrı şablon verilmez.** Yazılı şablonlar DM''de de kullanılır; subject line kısmı düşer. | `[HİPOTEZ]` (çıkarım) |
| **Türkiye/yerel bağlam** | WhatsApp, Instagram DM ağırlığı, esnafta e-posta okuma alışkanlığı, KVKK/ticari elektronik ileti izni (İYS) — **transkriptte hiç yok.** | `[HİPOTEZ]` — ⚠ **Türkiye''de ticari e-posta gönderiminin yasal izin rejimi bu dersin kapsamı dışıdır; harici kontrol şart.** |', 'gate', 'outreach', '8.2',
   3, 550, 'afbb4af1b357406326e7abfb5f2bc09d68cddddeef3619b87add113058aa5a1c'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/03-outreach-motoru-yazili.md', '§8.3',
   '8.3 Anlatılan ama motor kuralına dönüşmeyen kavramlar (arka plan)', '- Written''ın "filter" olması — alıcının kendini seçmesi. `[KANIT]` `[jU73G7gz]`
- Calls''ın "trading minutes of talk for weeks of waiting" olması. `[KANIT]` `[jU73G7gz]`
- Redaksiyonun (blacked-out email) pedagojik gerekçesi. `[KANIT]` `[H4E8purO]`
- "Panic multichannel"in psikolojik sebebi (pipeline yokluğu). `[KANIT]` `[vBSNlJrr]`
- Beginner''ların gün 9''da "desperate" görünmesi hikayesi. `[KANIT]` `[reNTvFS0]`

---', 'text', 'outreach', '8.3',
   5, 117, 'df38acafde0e93eeb32042a76f6773093400f0cc176ae53b10a4a70c166dfddd'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/03-outreach-motoru-yazili.md', 'EK: MOTOR TEK SAYFA ÖZET KARTI',
   'EK: MOTOR TEK SAYFA ÖZET KARTI', '| Karar noktası | Kural | § |
|---|---|---|
| Hangi yol? | S1 yazı → S2 telefon → S3 yakınlık; hiçbiri yoksa yazı + liste düzelt | §0.3 |
| Email mi DM mi? | Friction''sız direkt erişim nerede? | §0.4 |
| Kaç dokunuş? | **Written/Calls 4/7gün · IRL 3/7gün · günde max 1** | §2.1 |
| Hangi günler? | **1 · 3 · 5 · 7** (+ eskalasyon 8 · 10 · 12 · karar 14) | §1.1 |
| Kaç friction? | **1** — paraya en yakın choke point | §3.6 |
| Kaç outcome? | **1** — o sayfanın amacı | §4.2.B |
| Kaç CTA? | **1** — hep aynı micro yes | §4.1 |
| Kaç link? | **1** — temiz domain, view-only | §2.2 |
| Kaç nitelendirme sorusu? | **1** | §4.4 |
| Cevap gelince? | Cadence dur, **dala** geç | §5 |
| No show? | **+10dk / aynı gün / ertesi gün / nurture** | §6 |
| Ne zaman biter? | **Gün 14**: booked / nurture(+30 gün) / close | §1.3 |
| Ne zaman call? | Sadece **hak edildiğinde** (free value görüldü veya acı doğrulandı) | §4.4 |

---

**Kaynak ders envanteri (21/21 işlendi)**

`04-Outreach-Engine-Introduction.txt` — `jU73G7gz` The Three Pathways · `reNTvFS0` The Outreach Cadence Map · `JyW8M2wX` Anti-Spam Law · `vBSNlJrr` Pathway Selector · `WvMkcHdT` Written = Email/SM · `Ut0BcX8v` Written First Cadence · `P1B1OPlL` Calls First Cadence · `IlGVVb0J` IRL First Cadence · `s3Wbjw78` Reply Branches · `n5sxiqNq` No Show Recovery

`05-Outreach-Engine-Written-Pathway.txt` — `H4E8purO` Email X Variable Y · `WeGOs99b` Outreach #1 Email X · `NYO8E9eD` Outreach #1 Variable Y · `SyEViEwF` Follow-up #2 Email X · `L9wbBnCJ` Follow-up #2 Variable Y · `tjK0kf7p` Follow-up #3 Email X · `GmIS3hQ1` Follow-up #3 Variable Y · `NxPwYXua` Follow-up #4 Email X · `r5AuLGly` Follow-up #4 Variable Y · `djbTXA5U` Subject Line · `dDrZq0ai` Yes Flow', 'procedure', 'outreach', '',
   0, 478, '8cc41ce8ecb7fa08c46d41c60f02c911e17e84a060c8135969bccd3b7147879b'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/04-outreach-motoru-telefon-ve-yuzyuze.md', '§0.1',
   '0.1 Gösterim', '| İşaret | Anlamı |
|---|---|
| `[KANIT]` | Transkriptte açıkça söylenmiş kural / sayı / cümle |
| `[HİPOTEZ]` | Transkriptteki yapıdan türetilmiş; ders birebir söylemedi |
| `>` blok | **İngilizce orijinal, birebir korunmuş.** Değiştirme. |
| `TR uyarlama` | Türkçeye ve sektöre uyarlanmış şablon — her zaman `[HİPOTEZ]` |
| `[xxxxxxxx]` | Kaynak ders id''si |', 'procedure', 'outreach', '0.1',
   1, 100, '76cc887ff3c5043c5b30dec76c7c74bc60c9c202c7e7c72eb6039705e29d0b80'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/04-outreach-motoru-telefon-ve-yuzyuze.md', '§0.2',
   '0.2 Yer tutucular (sektör bağımsız)', '| Yer tutucu | Karşılığı | Örnek doldurma |
|---|---|---|
| `<ALICI>` | Konuştuğun kişinin adı / karar sahibi | "Ben" |
| `<ACI>` | Gözlemlediğin somut, doğrulanabilir aksaklık | "chatbot yanıt süresi" |
| `<SONUÇ>` | Bu temasın üretmesi gereken çıktı | "2 dakikalık uygunluk testi" |

> Kural: `<ACI>` **senin hakkında değil, onun hakkında** olmak zorundadır ve **gözlemlenmiş** olmalıdır. Kimlik/kredi ile açılış yasaktır. `[KANIT]` *[aa7BDtdN] Owner State Control > Context Creation - Day 1* — "Bad reps tend to open up with credentials. Good reps tend to open up with context."', 'gate', 'outreach', '0.2',
   1, 162, 'bd296579eba2d3e9d59c680b6ba5786d90427f1eb2f66431e60e9a902716bdca'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/04-outreach-motoru-telefon-ve-yuzyuze.md', '§0.3',
   '0.3 Motorun giriş sözleşmesi', 'Motor sana ne yapacağını sormaz. Sen motora **iki olgu** bildirirsin, motor durumu döndürür. `[KANIT]` *[rZvcYx40] The Call State Engine*

> You do not need to figure out what to do next. You report facts to the system. What day of the call sequence are you on? Who answered the phone, what happened? That''s it.

Girdi = (1) dizinin kaçıncı günü, (2) telefonu kim açtı / ne oldu.
Çıktı = durum + o durumun tek amacı + izin verilen metin + sonraki eylem.

> If two reps are in the same state on the same day, they take the same action.

Aynı gün + aynı durumdaki iki farklı kişi **aynı** eylemi yapar. Tutarlılık buradan gelir; sonuçlar buradan ölçeklenir. `[KANIT]` *[rZvcYx40]*

> You don''t use the call state engine to decide what feels right. You use it to execute what is correct.

**Sıfır tahmin, sıfır duygusal geçersiz kılma, sıfır baskı altında doğaçlama.** `[KANIT]` *[rZvcYx40]*', 'text', 'outreach', '0.3',
   3, 247, 'ec5bee20bdf25a61a258f82e05fc1ac46a0fcf1374d4a0d278f12f33ef76ccbb'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/04-outreach-motoru-telefon-ve-yuzyuze.md', '§0.4',
   '0.4 Her iki yolun ortak kabul kriteri', 'Her temas **üç sonuçtan** biriyle bitmek zorundadır: **ilerlet (advance) / ele (disqualify) / döngüyü kapat (close the loop)**. Dördüncü yoktur. `[KANIT]` *[OefXzt2F] Outcome Discipline* + *[LG9ItYRy] The Only Three Acceptable Outcomes*

---

# BÖLÜM A — TELEFON YOLU (19 ders)', 'text', 'outreach', '0.4',
   1, 77, '3e116fbd91f4a72ed4c5ae2346fd0091f6ab0f8ec3a027c8347ef3fcb8a30a96'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/04-outreach-motoru-telefon-ve-yuzyuze.md', '§1',
   'A1. ÇAĞRI DURUM MOTORU (The Call State Engine)', '**Kaynak:** *[rZvcYx40] Ring! Ring! > The Call State Engine*', 'text', 'outreach', '1',
   0, 17, '3db73c467fcea850d8953e3fe2438e90510b9f26f2aaebbb65d2113bff5a3a80'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/04-outreach-motoru-telefon-ve-yuzyuze.md', '§1.1',
   'A1.1 Ana durum tablosu', 'Toplam **üç** durum vardır. Dört değil, beş değil. Üç. `[KANIT]` *[jFJenl6o] State Primacy*

| DURUM | GÖZLEM (tetikleyici) | DURUMUN TEK İŞİ | EYLEM | SONRAKİ DURUM / ÇIKIŞ |
|---|---|---|---|---|
| **S1 — SAHİP** (Owner) | Karar sahibi hattı aldı | Netlik + karar | O günün sahip metni (A3) | Karar alındı → ÇIKIŞ (ilerlet / ele / kapat) |
| **S2 — KAPI TUTUCU** (Gatekeeper) | Karar sahibi dışında biri açtı | Yönlendirme (routing) | O günün kapı metni (A4) | Aktarıldı → S1 · Aktarılmadı → durum tamam, ÇIKIŞ |
| **S3 — CEVAP YOK** (No Answer) | Kimse açmadı | Takip icrası | Sabit dizi: ara → hemen tekrar ara → telesekreter (A5) | Telesekreter bırakıldı → gün kapandı, ertesi güne geç |

**Kural A1.1** `[KANIT]` *[jFJenl6o]*: Metin ne olacağına karar vermez, **durum** karar verir. Metin, durumu doğru tanımanın çıktısıdır.

> Scripts don''t decide what happens next, the state does. The script is just an output of recognizing which state you are in correctly.

**Kural A1.2 — Panik teşhisi** `[KANIT]` *[jFJenl6o]*: Bir çağrıda donuyorsan sebep kelime eksikliği değildir; **yanlış duruma doğru metni zorluyorsundur.** Teşhis sorusu: "Şu an hangi durumdayım?" — cevap yoksa konuşmayı durdur.', 'gate', 'outreach', '1.1',
   3, 333, 'dd561b865cc753c7087c186185313d1791bf9f38f3ccfc624c0a8d528d17221a'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/04-outreach-motoru-telefon-ve-yuzyuze.md', '§1.2',
   'A1.2 Durum sınırı kuralı', '`[KANIT]` *[izdFETjl] Availability Windows*: Durumlar birbirine akmaz. CEVAP YOK durumu KAPI TUTUCU''ya dönüşmez, SAHİP konuşmasına dönüşmez ve "bir kere daha deneyeyim"i haklı çıkarmaz.

> No answers never roll into another state.

---', 'gate', 'outreach', '1.2',
   1, 66, '2498796972e96d7c94b898ddfa1ca7e927a07cab1d4568ec22bc82707e1ebe58');

insert into skill_chunks (version_id, doc, section, heading, body, kind, engine, step, evidence_count, token_estimate, sha256)
values ((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/04-outreach-motoru-telefon-ve-yuzyuze.md', '§1',
   'İLKE 1 — DURUM ÖNCELİĞİ (State Primacy)', '**Kaynak:** *[jFJenl6o] Call Control > State Primacy* `[KANIT]`

**Kural:** Önce durumu tanı, sonra konuş. Her durumun **tek** bir işi vardır — kişiliği, havası, sohbeti yoktur.

| Durum | Tek işi |
|---|---|
| Sahip | Netlik ve karar (clarity and a decision) |
| Kapı tutucu | Yönlendirme (routing) |
| Cevap yok | Takip icrası (follow up execution) |

**Birebir örnek (doğru mantık):**
> If you''re in the owner state, your job is clarity and a decision. If you''re in the gatekeeper state, your job is routing. If you''re in the no answer state, your job is follow up execution.

**Karşı örnek (yasak):** Kapı tutucuya sahip metnini okumak; sahibe kapı tutucu nezaketiyle yaklaşmak; cevap yok durumunda "acaba beni engelliyor mu" diye yorum yapmak. Hepsi *yanlış problemi çözmektir* → kulağa garip, duygusal veya satıcı gibi gelirsin. `[KANIT]` *[jFJenl6o]*

---', 'gate', 'outreach', '1',
   2, 240, '2a53535f5c03500a3eeed02de6d52e0f9bdfbaf6db4b72e1d3215f25031073ed'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/04-outreach-motoru-telefon-ve-yuzyuze.md', '§2',
   'İLKE 2 — SONUÇ DİSİPLİNİ (Outcome Discipline)', '**Kaynak:** *[OefXzt2F] Call Control > Outcome Discipline* `[KANIT]`

**Kural:** Konuşmalar işi ilerletmez, sonuçlar ilerletir. Geçerli üç bitiş: **ilerlet / ele / döngüyü kapat.** Başka her şey gürültüdür.

**Eşik / karar kuralı** `[KANIT]`:
- İyi hissettiren ama **belirsiz** biten çağrı = **başarısız** çağrı.
- Rahatsız hissettiren ama **kesin bir eylemle** biten çağrı = **başarılı** çağrı.

> A call that feels good but ends unclear is a failed call. A call that feels uncomfortable but ends in a decisive action is a successful one.

**Düşman gerilim değil, belirsizliktir** `[KANIT]`:
> But tension isn''t the problem. Ambiguity is.

**Birebir örnek (doğru):** Evet → ilerlet. Hayır → ele. Açıkça uygun değil → döngüyü kapat.
> If the answer is yes, advance. If the answer is no, disqualify. If it''s clearly not a right fit, close the loop.

**Karşı örnek (yasak):** Hatta gereğinden uzun kalmak, gereksiz kelime eklemek, gerilim yaratmamak için karar sormaktan kaçınmak. `[KANIT]` *[OefXzt2F]*

**Ölçüt:** "Sevilmek işin değil; durumu bir sonuca bağlamak işin." — *Your job on a call isn''t to be liked. It''s to bring the situation to a conclusion.* `[KANIT]`

---', 'gate', 'outreach', '2',
   5, 326, '29131a84c018fcfb90765f099ca5acd0bf7b071b276abbd6a029044521cc49d0'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/04-outreach-motoru-telefon-ve-yuzyuze.md', '§3',
   'İLKE 3 — SONLANDIRMA YOLUYLA OTORİTE (Authority Through Finality)', '**Kaynak:** *[K1yxzZjE] Call Control > Authority Through Finality* `[KANIT]`

**Kural:** Yürüyüp gitmeye razı olan kişi en fazla güce sahiptir. Sonsuz takip bağlılık sinyali değildir; **muhtaçlık** sinyalidir.

> Endless follow up does not signal commitment. It signals nothing but desperation and neediness.

**Karar kuralı:** Gün 5 ve Gün 7 yalvarmak için değil, **döngüyü kontrollü kapatmak** için vardır. `[KANIT]`

**Birebir örnek (doğru — son teşebbüs cümlesi):**
> does it make sense to move forward, or should I close this out?

*TR uyarlama `[HİPOTEZ]`:* "İlerlemek mantıklı mı, yoksa burayı kapatayım mı?"
Bu cümle vazgeçmek değildir; **karşı tarafa karar verme izni verirken kendi zamanına saygıyı korumaktır.** `[KANIT]`

**Karşı örnek (yasak) `[KANIT]`:**
> just checking in

"Sadece kontrol ediyordum" mesajları spamlamak; tırmandırmadan aramaya devam etmek; sessizliğin bir şekilde ilgiye dönüşeceğini ummak.

**Otoritenin tanımı** `[KANIT]`:
> Authority says, I know why I''m reaching out, I know what I''m offering, and I''m perfectly fine walking away if this isn''t a fit.

---', 'gate', 'outreach', '3',
   5, 304, '2ac52a7fde181bf33c3157ecc3a637fead7fa65f22ad393843340477258a61fa'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/04-outreach-motoru-telefon-ve-yuzyuze.md', '§4',
   'İLKE 4 — DİL SIKIŞTIRMA İLKESİ (Language Compression Principle)', '**Kaynak:** *[H08by21P] Call Control > Language Compression Principle* `[KANIT]`

**Kural:** **Bağlam dili sıkıştırır.** Ne kadar çok bağlam varsa, o kadar az kelimeye ihtiyacın vardır.

> Context compresses language. The more context that exists, the fewer words you need.

**Eşik (kelime bütçesi eğrisi)** `[KANIT]`:

| Gün | Bağlam durumu | Dilin işi |
|---|---|---|
| Gün 1 | Bağlam yok | Bağlamı **yarat** |
| Gün 3 | Bağlam var | Kendini tanıtma, uzun açıklama, hikâye **yok** — sadece kabul + yön |
| Gün 5 | Bağlam + sessizlik konuşmuş | Yön **beyan et** |
| Gün 7 | Her şey söylenmiş | Sadece **kapanış** |

**Denetim kuralı `[KANIT]` *[BO8FxSur]*:** Gün 3''te Gün 1''den **daha uzun** konuşuyorsan bir şey ciddi biçimde yanlıştır.
> If you sound longer on day three than day one, something is very wrong.

**Takip metninin izin verilen üç işi (bundan fazlası sürtünmedir)** `[KANIT]`:
> Acknowledge the prior attempt, clarify relevance. Force a decision now, later, or not at all.

**Karşı örnek (yasak):** Takipte daha çok konuşmak, açıklamak, gerekçelendirmek. Aşırı açıklama **belirsizlik** sinyalidir — çağrının haklı olduğuna kendini ikna ediyormuş gibi duyulur. `[KANIT]`
> Those with confidence know that they must compress the amateurs with insecurity. Expand.

---', 'gate', 'outreach', '4',
   5, 356, 'a46bc1f26b45e7e1e250489455ee81169aaa03db8ea5d12238767c846b3a3c12'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/04-outreach-motoru-telefon-ve-yuzyuze.md', '§3',
   'A3. SAHİP DURUMU (Owner State Control) — Gün 1/3/5/7', '**Kaynak:** *[ydHcvYRS] Mission Constraints · [aa7BDtdN] Day 1 · [BO8FxSur] Day 3 · [xJI8W8Mi] Day 5 · [YLBMSbdv] Day 7*', 'text', 'outreach', '3',
   0, 34, 'd99a50048c02e5de4ee5c4f60e7d6f1a9008ae2a43d1c14dae4c0518a0b39666'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/04-outreach-motoru-telefon-ve-yuzyuze.md', '§3.0',
   'A3.0 Durum kısıtları (Mission Constraints) [KANIT] [ydHcvYRS]', 'Sahip durumu **bir karar durumudur.** Sohbet durumu değil, yakınlık kurma durumu değil, keşif durumu değil.

> This is not a conversation state. This is not a rapport state. This is not a discovery state. It is a decision state.

- **Amaç:** Netlik yarat ve karara doğru hareket ettir.
- **Başarılı sonuçlar (üçü de başarıdır):** evet → ilerlet · hayır → ele · uygun değil → temiz kapat. Bunun dışındaki her şey başarısızlıktır. `[KANIT]`
- **Yanlış içgüdü uyarısı:** sevilir, etkileyici, ilginç olmaya çalışmak → çok konuşmak, çok açıklamak, hikâyeye kaymak. Bu profesyonellik değil, **kaçınmadır.** `[KANIT]`
> Owners don''t need to be entertained. They need to decide.
- **Netlik ≠ baskı** `[KANIT]`: *Ambiguity creates resistance and clarity creates respect.*', 'procedure', 'outreach', '3.0',
   3, 212, 'c60d3179ba276468443f2e697ffb499969e44d183fefa5a581980a38b4863ec8'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/04-outreach-motoru-telefon-ve-yuzyuze.md', '§3.1',
   'A3.1 GÜN 1 — Bağlam Yaratma (Context Creation) [KANIT] [aa7BDtdN]', '**Metnin üç işi, bu sırayla:** 1) İlgililik (relevance) kur → 2) Niyeti beyan et → 3) Karara doğru hareket ettir. Biri eksikse çağrı **sürüklenir.**

**Beş adımlı yapı** `[KANIT]`:
1. Kiminle konuştuğunu **teyit et — soru sorarak değil.**
2. İlgililiği hızlıca kur.
3. Neden aradığını söyle.
4. Net bir sonraki adım sun.
5. Karar iste.

**Birebir metin (orijinal, koru):**
> Hey Ben, I was on your site earlier and noticed your chat bot took a while to respond to a couple questions I had. That''s actually why I''m calling. Would it be totally crazy for a two minute chat to see if this is even relevant on your end.

**Süre eşiği:** `[KANIT]` — *That''s it. 10 seconds.* Kaçamak yok, hikâye yok, dolgu yok.

*TR uyarlama `[HİPOTEZ]`:*
"Merhaba `<ALICI>`, bugün `<ACI>`''yi fark ettim. Aramamın sebebi tam olarak bu. `<SONUÇ>` için iki dakikalık bir konuşma sizin tarafınızda anlamlı mı, buna bakmak çılgınca olur mu?"

**Karşı örnek (yasak) `[KANIT]`:**
> hey, is this Ben?

Doğru kişiyle konuşup konuşmadığını **sormak** yasaktır; kiminle konuştuğunu **beyan edersin.**

**Teşhis `[KANIT]`:** Burada zorlanmanın sebebi kelime eksikliği değil, **liderlikten kaçınmadır.**
> You are not trying to be liked. You are trying to be clear and concise.', 'gate', 'outreach', '3.1',
   4, 346, '3cf27c6817394f8b207edc3d7fe60d8a7031d178754f3964fab8d44a8b15af98'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/04-outreach-motoru-telefon-ve-yuzyuze.md', '§3.2',
   'A3.2 GÜN 3 — Sıkıştırılmış Netlik (Compressed Clarity) [KANIT] [BO8FxSur]', '**Değişen şey:** Artık yabancı değilsin. Adın görünmüş, bir teşebbüs yapılmış. **İlgililik zaten var — yeniden kurma, varsay.**

**Üç adımlı yapı** `[KANIT]`: 1) Önceki teması kabul et → 2) Neden takip ettiğini söyle → 3) Karar noktasını sun.

**Birebir metin (orijinal, koru):**
> Hey, Ben, I called earlier this week after noticing something on your site around the chatbot response time to see if it''s worth a quick two minute chat. Or if I just close the loop here.

*TR uyarlama `[HİPOTEZ]`:*
"Merhaba `<ALICI>`, bu hafta başında `<ACI>` ile ilgili bir şey fark ettikten sonra aramıştım — `<SONUÇ>` için kısa bir konuşma değer mi, yoksa burayı kapatayım mı diye."

**Kural:** Bu cümleden sonraki **her ekstra kelime otoriteyi zayıflatır.** `[KANIT]`

**Karşı örnekler (yasak — en büyük Gün 3 hatası özür dilemektir) `[KANIT]`:**
> Just following up. Sorry to bother you. I wanted to circle back.

Bu ifadeler **belirsizlik** iletir. Gün 3 kararlı ve temellenmiş duyulmalı, tereddütlü değil.

**Duruş kuralı:** İlgililiği varsaymak kibir değil, **profesyonelliktir.** İş önemliyse ilgilenirler; değilse çok hızlı öğrenirsin. **İki sonuç da kazançtır.** `[KANIT]`', 'gate', 'outreach', '3.2',
   4, 324, '89fd3434b3269d528736236f6a9bd98bc5a197c55498433948ad8b7a4f304ebd'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/04-outreach-motoru-telefon-ve-yuzyuze.md', '§3.3',
   'A3.3 GÜN 5 — Karar (The Decision) [KANIT] [xJI8W8Mi]', '**Değişen şey:** Uzattın, takip ettin, bağlam var ve **sessizliğin konuşmaya vakti oldu.** Gün 5 sohbetin devamı değil, **karar noktasıdır.**

**Metnin tek işi:** Net bir evet ya da net bir hayır zorlamak — baskıyla değil, **sonlandırmayla (finality).**

**Dört adımlı yapı** `[KANIT]`: 1) Önceki teşebbüsleri kabul et → 2) Aramanın sebebini söyle → 3) Karar çatalını sun → 4) **DUR.**

**Birebir metin (orijinal, koru):**
> Hey, Ben, I''ve reached out a couple times after reviewing your site before I move on, just wanted to give you the opportunity to give a clear yes or no on this. No hard feelings either way.

*TR uyarlama `[HİPOTEZ]`:*
"Merhaba `<ALICI>`, `<ACI>` ile ilgili birkaç kez ulaştım. Devam etmeden önce net bir evet ya da hayır verme fırsatını size bırakmak istedim. Hangisi olursa olsun sorun değil."

**Sessizlik kuralı `[KANIT]`:**
> You do not feel the silence. You let the decision land.

Sessizliği **sen doldurmazsın.** Buradaki sessizlik garip değil, **kasıtlıdır.** Otorite ses yüksekliğiyle değil, **kendini tutmayla (restraint)** yükselir.

**Gün 5''te kesin yasaklar (hepsi otoriteyi tümden bozar) `[KANIT]`:**
- Yeni bilgi eklemek
- Yeniden sunum yapmak (pitch)
- Neden aradığını gerekçelendirmek
- Takip için özür dilemek

> Day five is about closing the decision window, not reopening it.

**Eşik `[KANIT]`:** Gün 5''te hâlâ **açıklıyorsan**, kaldıracı çoktan kaybetmişsindir.', 'gate', 'outreach', '3.3',
   4, 391, '9842bc3db0bcfeee5dfcea92e2ecd38fb46494e312082201e4ab180aed83c21c'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/04-outreach-motoru-telefon-ve-yuzyuze.md', '§3.4',
   'A3.4 GÜN 7 — Döngü Kapanışı (Loop Closure) [KANIT] [YLBMSbdv]', '**Gün 7 satış değil, saygıdır.** Senin zamanına, onun zamanına ve sürecin kendisine saygı.

**Dört adımlı yapı** `[KANIT]`: 1) Teşebbüsleri kabul et → 2) Döngüyü kapattığını beyan et → 3) Kapıyı **çekmeden** açık bırak → 4) Temiz çık.

**Kritik ayrım `[KANIT]`:**
> You''re not asking them for a response, you''re informing them of a decision that''s already been made.

Cevap **istemiyorsun**; alınmış bir kararı **bildiriyorsun.** Aciliyet yok, baskı yok, beklenti yok.

**Birebir metin:** ⚠️ Derste Gün 7 için birebir cümle **verilmemiştir** — yalnızca yapı verilmiştir. Aşağıdaki cümle yapıdan türetilmiştir.

*Yapıdan türetilmiş metin `[HİPOTEZ]`:*
"Merhaba `<ALICI>`, `<ACI>` konusunda birkaç kez ulaştım. Buradan cevap gelmediği için bu döngüyü kapatıyorum. İleride bu sizin tarafınızda öncelik hâline gelirse numaram sizde. İyi çalışmalar."

**Yasak `[KANIT]`:** Sohbeti yeniden açmak, ilgiyi diriltmek, "son bir açı deneyeyim" demek. "Pes ediyorum, işi kaybediyorum, daha çok denemeliyim" hissi **egodur** — profesyonel bağlanmaz, sonuçlandırır.', 'gate', 'outreach', '3.4',
   3, 292, '67860d23c5d88c8d4371088e5cd98b454a3eac865401c3dc96817f8962f41ccd'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/04-outreach-motoru-telefon-ve-yuzyuze.md', '§3.5',
   'A3.5 SAHİP DURUMU — GÜN TABLOSU (ana icra tablosu)', '| GÜN | DURUMUN İŞİ | DİL DÜZEYİ | YAPI | BİREBİR METİN | İLERLEME KOŞULU (→ sonraki) | BIRAKMA / ÇIKIŞ KOŞULU |
|---|---|---|---|---|---|---|
| **1** | İlgililiği **yarat** | Tam sürüm, ~10 saniye | Teyit → ilgililik → niyet → adım → karar | A3.1 | Karar yok / kararsız → Gün 3 | "Evet" → ilerlet ve çık · net "hayır" → ele ve çık |
| **3** | İlgililiği **varsay** | Sıkıştırılmış; Gün 1''den kısa | Önceki temas → takip sebebi → karar noktası | A3.2 | Hâlâ karar yok → Gün 5 | "Evet" → ilerlet · "hayır" → ele · "kapat" derse → kapat |
| **5** | Yönü **beyan et** | En kısa; açıklama yok | Teşebbüsler → sebep → karar çatalı → **dur** | A3.3 | Cevap yok / muğlak → Gün 7 | Net evet → ilerlet · net hayır → ele ve **temiz çık** |
| **7** | Döngüyü **kapat** | Yalnızca kapanış bildirimi | Teşebbüsler → kapanış beyanı → kapıyı çekmeden bırak → çık | A3.4 `[HİPOTEZ]` | **Sonraki gün yok** | Her hâlükârda ÇIKIŞ. Dizi biter. |

**Diziler arası kural `[KANIT]` *[em489LbR]*:** Her yeni gün **yeni bir durum girişidir**, aynı teşebbüsün devamı değil. Metin bu yüzden sıkışır, otorite bu yüzden artar.
> If you carry yesterday''s emotions into today''s calls, you''re going to end up regressing.

---', 'procedure', 'outreach', '3.5',
   1, 332, '294dcc0550bbf9cfd928c53f8f552fbd3c89d36d2b6195bd34591611eb396b02'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/04-outreach-motoru-telefon-ve-yuzyuze.md', '§4',
   'A4. KAPI TUTUCU DURUMU (Gatekeeper State) — Gün 1/3/5', '**Kaynak:** *[iwjKELDM] Routing Reality · [cMphXNQL] Signal Extraction · [aoye5NC9] Day 1 · [VNv3nvVo] Day 3 · [akdFgMc0] Day 5*', 'gate', 'outreach', '4',
   0, 36, '9c9a067f391534e331dc4167ef1000ae4e7cb0e9206bb38c10bf85afa9593e44'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/04-outreach-motoru-telefon-ve-yuzyuze.md', '§4.0',
   'A4.0 Zihinsel model [KANIT] [iwjKELDM]', '> Gatekeepers are not resistors, they''re routers.

Kapı tutucu **engel değil, yönlendiricidir.** İşi değeri durdurmak değil, **zamanı korumaktır** — tam olarak işe alındığı işi yapıyor.

**Tek soru:** Bu çağrı sahibe yönlendiriliyor mu, evet mi hayır mı? `[KANIT]`

> Gatekeepers are never the ones who actually block the deals. Emotional reps do.', 'text', 'outreach', '4.0',
   1, 97, '0a294ce9874db90bf8eaf88044d72ed5e6c2adffc4fff12829034e54e5a5ae6c'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/04-outreach-motoru-telefon-ve-yuzyuze.md', '§4.1',
   'A4.1 Sinyal Çıkarma — 5 icra kuralı [KANIT] [cMphXNQL]', '| # | Kural | İhlal göstergesi |
|---|---|---|
| 1 | **Bu durumun tek bir sorusu vardır:** "Sahibe yönlendiriliyor muyum?" | Başka bir şey yapıyorsan durumu bozdun |
| 2 | **Açıklama bir ihlaldir.** Ne yaptığını anlatmak / neden aradığını gerekçelendirmek / ekstra bağlam vermek = durumdan çıkmak | Her açıklama belirsizlik sinyalidir; belirsizlik yönlendirmeyi öldürür |
| 3 | **Süre bir sinyaldir.** Kapı tutucu görüşmesi tasarım gereği kısadır | Uzuyorsa: fazla paylaşıyorsun, pazarlık ediyorsun ya da ikna etmeye çalışıyorsun |
| 4 | **Aktarılmamak da bir sonuçtur.** Başarısızlık değil, **bilgidir** | Bilgi: sahip ne kadar korunuyor, hangi kanal işe yarayabilir, otorite sonra nasıl tırmandırılmalı. Oyalanmak = duygusal sızıntı |
| 5 | **Durumun tamamlanması sonuçtan önemlidir.** Başarı = temiz icra + sinyal çıkarma + kontrollü çıkış | Aktarılıp aktarılmaman başarı ölçütü değildir |', 'procedure', 'outreach', '4.1',
   0, 248, '7991b6ee2c5cb28526e5a80ac4bdbaf48f56f76cbe866a4782c654c9d9dd0829'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/04-outreach-motoru-telefon-ve-yuzyuze.md', '§4.2',
   'A4.2 GÜN 1 — Birincil Yönlendirme Teşebbüsü [KANIT] [aoye5NC9]', '**Dört adım — kesin:**
1. Kapı tutucuyu selamla / kabul et.
2. **Kimin için aradığını** söyle.
3. Yönlendirme iste.
4. **Konuşmayı kes.**

> One, you acknowledge the gatekeeper. Two, state who you''re calling for. Three, ask for routing. Four, stop talking.

**Yasak listesi `[KANIT]`:** eklenmiş bağlam yok, kimlik/kredi yok, "real quick" kaçamağı yok, izin arama yok.
> The fewer words you use, the higher your authority feels.

**Kontrolü kaybetmenin en hızlı yolları `[KANIT]`:** ne yaptığını anlatmaya başlamak · sorulmamış sorulara cevap vermek · sessizliği doldurmak · çağrının neden önemli olduğunu gerekçelendirmek.
> gatekeepers never will route uncertainty

**Kapı tutucu şu üç şeyi söylerse (birebir, orijinal):**
> what is this regarding?

> Can I help you?

> They''re not available.

**Tepki kuralı `[KANIT]`:** Tırmandırma. **Nötr kal, yönlendirme niyetini tekrarla, sonucu kabul et.**

**Birebir Gün 1 metni:** ⚠️ Derste birebir cümle **verilmemiştir**, yalnızca 4 adımlı yapı verilmiştir.

*Yapıdan türetilmiş metin `[HİPOTEZ]`:*
"Merhaba — `<ALICI>` için arıyorum. Bağlayabilir misiniz?" *(sonra sus)*', 'gate', 'outreach', '4.2',
   3, 311, '92ded1f3b8fe694511fabbf5508bcd2aec0bfafecd52739ea1f135509f37174c'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/04-outreach-motoru-telefon-ve-yuzyuze.md', '§4.3',
   'A4.3 GÜN 3 — Bağlamsal Yönlendirme [KANIT] [VNv3nvVo]', '**Değişen şey:** Artık soğuk bir kesinti değilsin. Adın görünmüş. Gün 1''de yönlendirme **istedin**; Gün 3''te ilgililiği **varsayarsın.**

**İki adım — kesin:**
1. Önceki teşebbüsü kabul et.
2. Yönlendirme niyetini söyle.

> If the day one script opened the door, the day three script assumes it''s already open.

**Ton eşiği `[KANIT]`:** Gün 3''te tonun **daha sabit**, temposu **daha yavaş**, kelimen **daha az** olmalı. Yeni bir şey başlatan gibi değil, **süreci sürdüren** gibi duyulmalısın.

**Yasak `[KANIT]`:** Kendini yeniden tanıtmak, çağrıyı gerekçelendirmek, tonu yumuşatmak, emin değilmiş gibi davranmak. Gün 3''te fazla açıklama yapmak **bağlamı avantaja çevirmek yerine siler.**

**Aktarılmazsan `[KANIT]`:** Tartışma, pazarlık etme. Sinyali al ve devam et — **tırmandırmayı sistem yapar, sen değil.**

*Yapıdan türetilmiş metin `[HİPOTEZ]`:*
"Merhaba, bu hafta `<ALICI>` için aramıştım — bağlayabilir misiniz?" *(sonra sus)*', 'gate', 'outreach', '4.3',
   3, 260, '5752af10b69c62d9ecf1ef4719c606261308809ce613f5663463d29cba29d0ee'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/04-outreach-motoru-telefon-ve-yuzyuze.md', '§4.4',
   'A4.4 GÜN 5 — Otorite Yönlendirmesi [KANIT] [akdFgMc0]', '**Değişen şey:** Artık keşif yok. Gün 5 daha çok denemek değil, **yönlendirme sorusunu kapatmaktır.** Bu bir pazarlık ya da rica değil; **profesyonel bir sınırdır.**

**Dört adım — kesin:**
1. Önceki teşebbüsleri kabul et.
2. Aramanın amacını yeniden beyan et.
3. **Nihai yönlendirme sonucunu** sun.
4. Temiz çık.

> You are informing, not asking.

**Ton eşiği `[KANIT]`:** Sakin, nötr, duygusuz. **Soğuk / saldırgan / sinirli DEĞİL.** Otorite burada **kendini tutmaktan** gelir — sesini yükseltmiyorsun, **alçaltıyorsun.**

**Yasaklar `[KANIT]`:** aciliyet eklemek · kayıp tehdidi ("kaçırırsınız") · sinirli duyulmak · "son bir şans" istemek. Hepsi kaldıracı yok eder.

*Yapıdan türetilmiş metin `[HİPOTEZ]`:*
"Merhaba, `<ALICI>` için birkaç kez aradım — `<ACI>` konusundaydı. Bağlanamıyorsa buradan kapatıyorum, sorun değil. İyi çalışmalar."

**Sonuç netleştiği an durum tamamlanır.** `[KANIT]`', 'gate', 'outreach', '4.4',
   3, 249, '7227b640331c8c378ec1d448eb927532aced8967a03efc0dcdbff7fd9ff4e4bd'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/04-outreach-motoru-telefon-ve-yuzyuze.md', '§4.5',
   'A4.5 KAPI TUTUCU — GÜN TABLOSU', '| GÜN | DURUŞ | ADIM SAYISI | YAPI | İLERLEME KOŞULU | ÇIKIŞ / BIRAKMA KOŞULU |
|---|---|---|---|---|---|
| **1** | Yönlendirme **iste** (request) | 4 | Selam → kimi aradığın → yönlendirme talebi → **sus** | Aktarılmadı → Gün 3 | Aktarıldı → SAHİP DURUMU (S1). Aktarılmadı → durum tamam, temiz çık |
| **3** | Sürekliliği **varsay** (assume) | 2 | Önceki temas → yönlendirme niyeti | Aktarılmadı → Gün 5 | Aktarıldı → S1. Aktarılmadı → sinyali al, çık |
| **5** | Niyeti **beyan et** (finality) | 4 | Teşebbüsler → amaç → nihai yönlendirme sonucu → temiz çık | **Sonraki gün yok** | Her hâlükârda durum kapanır |

⚠️ **Kapı tutucu durumunda Gün 7 YOKTUR.** Ders dizisi Gün 5''te biter. `[KANIT]` *[akdFgMc0]* — "and that completes the gatekeeper state."

**Başarı tanımı `[KANIT]` *[cMphXNQL]*:** Aktarılmak değil; **durumu temiz tamamlamak.** Aktarıldıysan → harika. Aktarılmadıysan → bu da bir sinyal ve **bilgi kaldıraçtır.**

---', 'gate', 'outreach', '4.5',
   2, 259, '5815eab94a164a5a83d1c066c502d2da5b0a0b93fe70019a0f9bb581a82bf205'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/04-outreach-motoru-telefon-ve-yuzyuze.md', '§5',
   'A5. CEVAP YOK KONTROLÜ (No Answer Control)', '**Kaynak:** *[Vv4VFMZj] State of Neutrality · [izdFETjl] Availability Windows · [d1k8fn4Y] Terminal Action - Voicemail · [em489LbR] Follow-up Discipline*', 'text', 'outreach', '5',
   0, 43, '732538f1e79e55f87b17c42f6f6c2db5e78e866aea27e4db12115a10ac8bb8a2'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/04-outreach-motoru-telefon-ve-yuzyuze.md', '§5.0',
   'A5.0 Yorum yasağı [KANIT] [Vv4VFMZj]', '**Cevap yok reddediliş değildir.** Sadece içinde bulunduğun durumdur. O anda müsait değildi: başka bir görüşmede, toplantıda, araba kullanıyor ya da beklenmedik bir şeye çekilmiş olabilir. **Hiçbiri seninle ilgili değildir** — ayrıca arayanın kim olduğunu bile bilmiyor.

> You don''t interpret the silence. You can only execute the state.', 'text', 'outreach', '5.0',
   0, 94, 'e5ee5db0e188574e4214d277193193d275f9a036a3b9aabe6e843ac194522b5c'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/04-outreach-motoru-telefon-ve-yuzyuze.md', '§5.1',
   'A5.1 Gün 1 sabit akışı — improvizasyon yasak [KANIT] [izdFETjl]', '```
ARAMA 1  →  (cevap yok)  →  HEMEN TEKRAR ARAMA (double dial)  →  (cevap yok)  →  TELESEKRETER  →  DURUM KAPANDI
```

| Adım | Zorunlu mu | Gerekçe (birebir mantık) | İhlal sonucu |
|---|---|---|---|
| 1. İlk arama | Evet | — | — |
| 2. **Hemen tekrar arama** | **ZORUNLU** `[KANIT]` | Kaçan müsaitlik anını, anlık kesintiyi ve dikkat penceresini yakalar. Baskı değil, **nezaket** | Adım atlarsan **sistemi bozarsın** |
| 3. Telesekreter | Evet — **terminal eylem** | Bağlam yarat, beklenti kur, temiz çık | Adım eklersen **duygu sızdırırsın** |
| 4. Durumu kapat | Evet | O gün bir daha arama yok | "Bir kez daha" = kapalı duruma yeniden giriş |

> If you skip the steps, you break the system. If you add steps, you leak emotion.

**Kural `[KANIT]`:** İkinci arama da cevapsızsa durum ilerler. **Aramaya devam etmezsin.**

**Başarı ölçütü `[KANIT]`:**
> Success in the no answer state is not measured by connection. It''s measured by the correct sequence, a clean execution and a disciplined exit.', 'gate', 'outreach', '5.1',
   3, 278, 'ab284dd8f67534cb1154f0d5d6c7fd111b1aa5109519829633129007b4c8b9b0'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/04-outreach-motoru-telefon-ve-yuzyuze.md', '§5.2',
   'A5.2 TELESEKRETER — terminal eylem [KANIT] [d1k8fn4Y]', '**Ne değildir:** yedek plan değil, sunum (pitch) değil, ikna değil, kendini açıklama yeri değil.
> If your voicemail sounds like a pitch, you''ve already failed.

**Yapmak zorunda olduğu üç şey — dört değil, beş değil, üç `[KANIT]`:**
1. **Bağlam yarat** — detaya girmeden neden aradığını bildir.
2. **Beklenti kur** — bundan sonra ne olacağını söyle.
3. **Temiz çık** — baskı ve muhtaçlık olmadan bitir.

**Sabit yapı (5 parça) `[KANIT]`:**
1. Ulaşmaya çalıştığını kabul et
2. Kısa tut
3. Aramanın sebebini söyle
4. Bundan sonra ne yapacağını söyle
5. Geri dönüş bilgini bırak

**Yasak `[KANIT]`:** aciliyet yok, soru yok, satış yok.

**Birebir telesekreter metni:** ⚠️ Derste birebir cümle **verilmemiştir**, yalnızca 3 iş + 5 parçalı yapı verilmiştir.

*Yapıdan türetilmiş telesekreter metni `[HİPOTEZ]`:*
"Merhaba `<ALICI>`, ben [ad]. Ulaşamadım. `<ACI>` ile ilgili bir şey fark ettiğim için aramıştım. Bu hafta içinde bir kez daha deneyeceğim. Daha önce konuşmak isterseniz numaram [numara]. İyi çalışmalar."

**Kapanış kuralı `[KANIT]`:**
> once the voicemail is left, you do not call again. That day, you do not try one more time. You do not adjust the tone. This state is complete.', 'gate', 'outreach', '5.2',
   4, 330, 'b445a6047372eefa803ba224fc2fc09b646701ffccbef305ac31924edb6ee28d'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/04-outreach-motoru-telefon-ve-yuzyuze.md', '§5.3',
   'A5.3 Takip Disiplini — 5 kural [KANIT] [em489LbR]', '| # | Kural | Operasyonel karşılığı |
|---|---|---|
| 1 | **Kapalı durumlar yeniden açılmaz** | Cevap yok durumu tamamlandıysa o gün bir daha aramazsın, mesajı değiştirmezsin, doğaçlama yapmazsın. Teşebbüs kaydedilir, gün ilerler, **sonraki hamleye sistem karar verir — sen değil** |
| 2 | **Takip zaman tabanlıdır, duygu tabanlı değil** | Takip; görmezden gelindiğini hissettiğin, emin olmadığın ya da "bir şey yapmalıyım" baskısı duyduğun için olmaz. **Yalnızca takvim ilerlediğinde** olur |
| 3 | **Her yeni gün yeni bir durum girişidir** | Aynı teşebbüsün devamı değil; **daha fazla bağlamla** yeni bir durum. Metin bu yüzden sıkışır, otorite bu yüzden artar |
| 4 | **Disiplin otoriteyi korur** | Otorite ısrarla değil, **kendini tutmayla** kurulur. Tekrar aramayı engellediğinde sonrasında daha sakin duyulursun |
| 5 | **Sessizlik davet değildir** | Sessizlik "şimdi tekrar dene / daha sert bastır / taktik değiştir" demek değildir. **Sadece bir sonraki planlı durumu icra et** |

---

# BÖLÜM B — YÜZ YÜZE YOL (24 ders)

> Not: Bu bölümdeki kurallar derste hem yüz yüze hem Zoom için verilmiştir. Zoom''a özgü sertleşmeler ilgili yerlerde işaretlenmiştir. `[KANIT]` *[nsjmc0R0], [kgPgEj9h], [LaTxArGy]*', 'procedure', 'outreach', '5.3',
   1, 336, 'ff5e7dec911fd4ebe14851b00bb654a9e126a1ed3ebe789780e253739a8d3655'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/04-outreach-motoru-telefon-ve-yuzyuze.md', '§1',
   'B1. HEDEF DURUM — Kabul Edilebilir Yalnızca Üç Sonuç', '**Kaynak:** *[vcmFfhSS] What Right Actually Looks Like · [LG9ItYRy] The Only Three Acceptable Outcomes · [hpxxGSdf] Why Conversations Are A Trap*', 'text', 'outreach', '1',
   0, 41, '5cc2e7e31f9c94c06583aaf6314b9cc06961cac0a4ddb8b7eb0e523385f00daf'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/04-outreach-motoru-telefon-ve-yuzyuze.md', '§1.1',
   'B1.1 "Doğru" neye benziyor [KANIT] [vcmFfhSS]', '> Right actually looks boring. It looks short. It looks calm.

**Doğru icra dizisi (birebir):**
> You walk into a space, you are still. You are neutral. And you do not rush. You speak briefly. You test the relevance once. And if and if access exists, you move. If access does not exist, you leave.

Sıfır sürtünme, açıklama yok, duygusal kayma yok. `[KANIT]`

**Yanlış icra (karşı örnek, birebir):**
> well, just let me explain, and I know you''re busy, but

> maybe this could help you

Yanlış: oyalanır, sessizliği doldurur, etkileşimi kurtarmaya çalışır, kapatmaya korktuğu için kapıyı yarı açık bırakır. `[KANIT]`

**Otorite tanımı `[KANIT]`:**
> Authority is not created when you speak. Authority is created when you stop speaking.', 'text', 'outreach', '1.1',
   3, 205, '4c291dd49e9f645b9839cdc8c2ee26f8c93544e4e70e4175add389d73629b353');

insert into skill_chunks (version_id, doc, section, heading, body, kind, engine, step, evidence_count, token_estimate, sha256)
values ((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/04-outreach-motoru-telefon-ve-yuzyuze.md', '§1.2',
   'B1.2 ÜÇ SONUÇ — kesin tanımlar [KANIT] [LG9ItYRy]', '| SONUÇ | KESİN TANIM | GEÇERLİLİK TESTİ | GEÇERSİZ SAYILAN |
|---|---|---|---|
| **1. İLERLET (Advance)** | **Net bir sonraki adım** var: **spesifik + zamana bağlı + karşılıklı kabul edilmiş** | Üç şart da sağlanıyor mu? Spesifik değilse → ilerleme değil. Zamana bağlı değilse → **sapma (drift)** | "send something to my email" · "let''s circle back" |
| **2. ELE (Disqualify)** | **Yapısal uyumsuzluk** var: yanlış zamanlama, yanlış otorite, yanlış öncelik, yanlış uyum | Uyumsuzluk **yapısal** mı, yoksa duygusal tepki / kişiyi sevmemek mi? Yapısal değilse geçersiz | Kurtarma, yeniden çerçeveleme, yumuşatma — hiçbiri yapılmaz |
| **3. DÖNGÜYÜ KAPAT (Close the loop)** | Etkileşim **kasıtlı olarak** biter; sarkan iplik kalmaz | Ortada "belki sonra" var mı? Varsa kapanmamıştır | Devam etmek artık haklı çıkarılamıyorsa kapatılır — kayıp değil, **karardır** |

**Görünmez dördüncü sonuçlar — hepsi sahtedir `[KANIT]`:**
> let me think about it

> I''ll pass along

> follow up next week

> let''s stay in touch

Bunlar sonuç değil, **gecikmedir (delays).** Gecikme güvenli hissettirir, gerilimi azaltır, iki tarafın da rahatsızlık duymadan çıkmasını sağlar — ve **netliği yok eder.**

**Filtre kuralı `[KANIT]`:** Her etkileşim şu sorudan geçer: *"Which of the three outcomes is this heading toward?"* Cevaplayamıyorsan **sürükleniyorsun ve sapma başarısızlıktır.**', 'procedure', 'outreach', '1.2',
   2, 380, '82deb3d05ab1be2fa80da080c6e114bcf03b5f0ecae5dd2109aa2f5465ffbabf'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/04-outreach-motoru-telefon-ve-yuzyuze.md', '§1.3',
   'B1.3 Sohbet tuzağı [KANIT] [hpxxGSdf]', '**Yalan:** "Görüşme iyi geçtiyse ilerleme kaydediyorum." **Hayır — iyi geçen görüşme yalnızca konfor demektir; konfor bir sonuç değildir.**

> interested is not a commitment. Flow is not an alignment. Engagement is not movement.

**Sonrası-teşhis testi (her etkileşim sonrası) — birebir sorular `[KANIT]`:**
> if I removed how I felt, what actually happened? Was there movement? Was there structure? Was there a decision path?

Cevap "hayır" ise **sise (fog) katıldın.** Sis güvenli hissettirir ama hiçbir şey üretmez.

**Üç yasak eşitleme `[KANIT]`:**
- Faaliyeti ilerleme sanma (activity ≠ advancement)
- Nezaketi hizalanma sanma (politeness ≠ alignment)
- Uzunluğu kaldıraç sanma (length ≠ leverage)

> a short interaction with a clear end is stronger than a long interaction with vague positivity. Every single time.

---', 'gate', 'outreach', '1.3',
   2, 230, '5b65b218a915eb80594481b4bc0b8f438cbebaf34345b0fc62a45895ad6c08e6'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/04-outreach-motoru-telefon-ve-yuzyuze.md', '§2',
   'B2. SÖZ ÖNCESİ OTORİTE (Pre-Verbal Authority)', '**Kaynak:** *[nsjmc0R0] Judgement Before Language · [kgPgEj9h] Signal > Self Expression · [LaTxArGy] Stillness Mechanics · [uwoS4ByR] Tonal Control System*', 'text', 'outreach', '2',
   0, 44, 'bbd39f3d83997870dbde245f1d8888dd573b76068903a159cdf5ece04f1d5f1d'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/04-outreach-motoru-telefon-ve-yuzyuze.md', '§2.1',
   'B2.1 Değerlendirme dilden önce başlar [KANIT] [nsjmc0R0]', 'Karşı taraf sen konuşmadan önce **üç soruyu otomatik olarak** cevaplar:
> Are you certain? Are you a waste of time? And most importantly, are you safe?

**Kural:** Otorite konuşurken başlamaz, **mekâna girdiğin an** başlar. Girişte kaybedersen **dil onu geri getiremez.** `[KANIT]`

**Risk zinciri (mekanizma) `[KANIT]`:**
```
hızlı giriş / tarama / hızlı konuşma / aşırı gülümseme / aşırı jest
   → uyarım (stimulation) → öngörülemezlik → RİSK
   → karşı taraf fikirlerini değerlendirmeyi bırakır, SENİ YÖNETMEYE başlar
```
Yönetilmeye başlandığında duyduğun cümleler (birebir):
> send me something, we''re good, I''m not interested, maybe later

Bunlar fikrin yanlış olduğu için değil, **istikrarsız göründüğün için** gelir. `[KANIT]`

**Varlığın (presence) 4 bileşeni `[KANIT]`:**

| Bileşen | Ne iletir |
|---|---|
| **Sükûnet (stillness)** | Tehdidi azaltır |
| **Duruş (posture)** | Kesinlik iletir |
| **Bakış odağı (eye focus)** | Niyet kurar |
| **Tempo (pace)** | Zaman üzerinde kontrol iletir |

Bunlar hizalandığında otoriteyi **yansıtmana gerek kalmaz, çıkarsanır.** Hizalanmadığında **kelimelerle telafi etmeye çalışırsın ve telafi görünür.** `[KANIT]`

**5 SANİYE TESTİ #1 `[KANIT]`:** Bir odaya gir ve **5 saniye hiçbir şey söyleme.** Bunu rahatça yapabiliyor musun, yoksa havayı doldurma dürtüsü mü hissediyorsun?
> If you cannot tolerate your own silence, you cannot control a room.

**Hedef `[KANIT]`:** Odaya hâkim olmak değil — **varlığını orada normalleştirmek.** "Ait olmaya çalışıyor" gibi görünürsen ona göre muamele görürsün.', 'procedure', 'outreach', '2.1',
   7, 431, '3f3a2bd719ae43e4e56dcdd894145b6e352ed7f9cf335e79cb1be31d2cb548f7'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/04-outreach-motoru-telefon-ve-yuzyuze.md', '§2.2',
   'B2.2 Görünüm = sürtünme azaltma, kimlik ifadesi değil [KANIT] [kgPgEj9h]', '**İlke:** Görünüm bu sistemde **ifade değil, sürtünme azaltmadır.**

**Görünümün üç işi (başka işi yok) `[KANIT]`:** istikrar (stability) · ciddiyet (seriousness) · dikkat dağıtmama (non-distraction).

**Karar kuralı `[KANIT]`:**
> When people feel uncertain about how to categorize you, they will always default to caution. And caution kills momentum.

**Değişken üretenler (hepsi yorum gerektirir, yorum güveni yavaşlatır) `[KANIT]`:** olağandışı kıyafet · gösterişli aksesuar · dağınık bakım · **aşırı bakımlı keskinlik.**

**Doğru görünüm `[KANIT]`:** *clean, neutral, fitted and calm* — neredeyse unutulur. **Biri yapını değil kıyafetini hatırlıyorsa gürültü ürettin.**

**Reddedilme mazeretleri (karşı taraf hızlı diskalifiye ararken kullandığı cümleler, birebir) `[KANIT]`:**
> He''s too casual, too sharp, too messy, too much.

**ZOOM sertleşmesi `[KANIT]`:** Çerçeve dar olduğu için her kırışık, gölge, dağınık arka plan büyür. Gerekli: **nötr arka plan, kontrollü ışık, yüzünle yarışan hiçbir şey yok.** Yüz odak noktasıdır; geri kalanı gürültüdür.

**Ego kuralı `[KANIT]`:**
> you are not dressing to impress, you''re dressing to disappear as a variable.

Karar ortamlarında **kaldıraç, kendini ifadeden daha değerlidir.**', 'text', 'outreach', '2.2',
   7, 342, 'ed89391e7da3eec0494d9290c973ced654c0c7d3956c90d70f7f28266958bdfd'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/04-outreach-motoru-telefon-ve-yuzyuze.md', '§2.3',
   'B2.3 Sükûnet mekaniği — duruş / göz / hareket [KANIT] [LaTxArGy]', '> movement reveals what language hides

**DURUŞ — spesifikasyon `[KANIT]`:**

| Doğru | Yanlış |
|---|---|
| Omurga nötr | Çökme (slouch) |
| Omuzlar gevşek | Aşırı yaslanma |
| Baş seviyede | Sürekli ağırlık değiştirme |
| Dengeli — geriye yaslanma **yok** (geri çekilme), öne eğilme **yok** (kovalama) | İçe kapanma (folding inward) |

> Balanced posture communicates, I''m not defensive, I''m not chasing. I''m just balanced.

**GÖZ TEMASI — spesifikasyon `[KANIT]`:** Dik dik bakmak değil, yoğunluk değil, meydan okuma değil — **odak.** Kaçırırsan belirsizlik, saldırganca bakarsan çatışma sinyali verirsin; ikisi de sürtünme yaratır. **O konuşurken bakarsın, sen konuşurken bakarsın.** Etrafı taramazsın, telefona/ekrana bakmazsın.

**ZOOM sertleşmesi `[KANIT]`:** kameraya değil **kendi görüntüne** bakmak · başka monitöre göz atmak · görünür şekilde not okumak → **bölünmüş dikkat** sinyali → algılanan önem düşer → karşı taraf duygusal olarak kopar.

**SÜKÛNET — mekanizma `[KANIT]`:**
> Your stillness transfers the psychological weight of something and your movement actually absorbs it.

Gerilim/sessizlik/tereddüt anında **hareketsiz kalırsan** psikolojik yükü karşı taraf işlemek zorunda kalır. **Kıpırdarsan** yükü sen üstlenir, onun üzerinden baskıyı alırsın.

> Professionals minimize motion because motion is energy leakage.

**5 SANİYE TESTİ #2 `[KANIT]`:** Bir duraklama sırasında **tam 5 saniye** boyunca: nötr duruş + doğrudan göz teması + **görünür hiçbir düzeltme yok** + **hiçbir sözel dolgu yok** tutabiliyor musun?
Çoğu insan yapamaz: garip gülümser, başını sallar, "yeah" der, koltuğunda kayar. Bu mikro hareketler **"burada rahatsızım"** der ve rahatsızlık görünür olduğu an otorite zayıflar.

**Ayar `[KANIT]`:** Robot olmak değil — **gereksiz** hareketi elemek. Gerekli hareket serbesttir ("I speak with my hands"), **fazlası sızıntıdır.**

**Nihai ölçüt `[KANIT]`:**
> You don''t need to dominate a room. You just need to be the least reactive person in it.', 'procedure', 'outreach', '2.3',
   7, 552, '0ed8c3288af2f6fd751962fb96091a32726e02bfd1af32bcb39e1f806d394d7a'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/04-outreach-motoru-telefon-ve-yuzyuze.md', '§2.4',
   'B2.4 Tonal kontrol sistemi [KANIT] [uwoS4ByR]', '| Boyut | KURAL | EŞİK / SPESİFİKASYON |
|---|---|---|
| **Tempo (pace)** | Hızlı tempo belirsizlik → aciliyet ihtiyaç → ihtiyaç bağımlılık → bağımlılık otoriteyi öldürür | **Ortalama sohbet hızının bir tık altına** in `[KANIT]` |
| **Perde (pitch)** | Cümle sonu **yukarı** çıkarsa cümle soruya dönüşür = onay dilenme. **Aşağı** iniş çözünürlük iletir | Aynı cümle, iki inişle |
| **Ritim (rhythm)** | Aralıksız akış kaygılı duyulur. Sakin konuşmanın **boşluğu** vardır | Kasıtlı duraklama = ağırlık; ağırlık = önem |
| **Enerji** | Yüksek enerji ikna edici hisseder ama hedef ikna değil **netliktir.** Kontrolsüz coşku istikrarsızdır | Hedef: **steady, neutral confidence** |

**Birebir örnek — aynı cümle, iki farklı iniş `[KANIT]`:**
> We could maybe set something up that might make sense.

- **Yukarı iniş (yanlış):** onay istiyor, cümleyi soruya çeviriyor.
- **Aşağı iniş (doğru):** çözünürlük iletiyor — saldırganlık değil, **tamamlanmışlık.** *"You''re not asking if your statement is valid, you are stating it."*

**Sessizlik kuralı — motorun en sık ihlal edilen satırı `[KANIT]`:**
> If you are the one filling silence, you are the one holding pressure. Authority lets pressure sit.

Temiz bir şey sorup **durursan** karşı taraf cevap vermek **zorundadır.** Konuşmaya devam edersen onu bu sorumluluktan kurtarırsın ve kendini zayıflatırsın.

**Yasak dolgular (birebir) `[KANIT]`:**
> Yeah, totally. Exactly. Right.

Bunlar bağlantı için atılan gizli tekliflerdir. **Hedef bağlantı değil, hizalanmadır (alignment).**

**Ses teşhis testi `[KANIT]`:** Nötr bir etkileşimde kendini kaydet, sonra sor:
> do I sound rushed? Do I sound like I''m asking for approval? Do I feel silence? Do I over explain?

**Hedef ton mesajı `[KANIT]`:** *"I am comfortable, whether this continues or not."* İnsanlar itilmediklerini hissettiğinde **daha hızlı** karar verir.

---', 'gate', 'outreach', '2.4',
   6, 518, 'df2b60b8cd3ad13cd34996a7a5b5346f604e9ec59bfbe8a6e4f392d28d9a303d'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/04-outreach-motoru-telefon-ve-yuzyuze.md', '§3',
   'B3. ERİŞİM ÇÖZÜMLEME PROTOKOLÜ (Access Resolution Protocol)', '**Kaynak:** *[ns9SOXHb] Entry Without Permission · [A3GvHmL9] Borrowed Authority Management · [Bj5lbZUm] Partial Power Detection*', 'text', 'outreach', '3',
   0, 36, 'f527e588cd0fe4471d12a8f924e4694f7c8595af8fbc1b9199f7b65c2e7bd4d2'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/04-outreach-motoru-telefon-ve-yuzyuze.md', '§3.1',
   'B3.1 İzinsiz giriş (Entry Without Permission) [KANIT] [ns9SOXHb]', '**Kural:** Giriş **ilgi yaratmak için değil, ilgililiği test etmek içindir.**
> The purpose of entry is not to create interest. It''s to test relevance.

**Yanlış iki giriş sinyali `[KANIT]`:** **özür** ya da **performans.**

**Karşı örnek (birebir — yasak):**
> sorry to bother you, I know you''re busy. Do you have a quick second?

Kulağa kibar gelir ama şunu söyler: *"my presence requires your permission."* Kendini o seviyeye indirdiğinde **yukarı geri tırmanmak zorunda kalırsın.** `[KANIT]`

**Doğru giriş `[KANIT]`:** Saldırgan değil, özür dileyici de değil — **nötr: calm, direct, contained.**

**İcra kuralı `[KANIT]`:** Neden orada olduğunu **kısaca** söyle ve **dur.**
> If you keep talking, you''re chasing acceptance. And if you stop, you''re transferring responsibility.

**Giriş = filtre, sunum değil `[KANIT]`:**
> Entry is a filter, not a pitch.

Girişte daha fazla açıklama gerekiyorsa **etkileşim zaten baştan hizasızdır.**

**Nötrlük mesajı `[KANIT]`:** *"if this makes sense, we''ll move forward. If it doesn''t, we won''t."* Bağlanma olmadığı için **direnç de azalır.**

**Görev tanımı `[KANIT]`:**
> your job at Entry is not to make something happen. It is determined whether something is even possible to happen.', 'gate', 'outreach', '3.1',
   7, 342, '26981739b26176f1d441fe06ce8d002ce9c219fb3c398982ae11cd070f82453a'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/04-outreach-motoru-telefon-ve-yuzyuze.md', '§3.2',
   'B3.2 Ödünç otorite yönetimi — kapı tutucu [KANIT] [A3GvHmL9]', '**Tanım:** Kapı tutucunun gerçek otoritesi yoktur; **ödünç otoritesi (borrowed authority)** vardır. **Erişimi** kontrol eder, **sonuçları** kontrol etmez.

**Kritik ayrım `[KANIT]`:** Kapı tutucu direnci **reddediliş değildir** — alışkanlıktır, süreçtir, zaman korumasıdır.

**Prosedürel cümleler (birebir — bunlar kişisel değil) `[KANIT]`:**
> he''s not available

> you''ll have to email

> we don''t take walk ins

**Görev `[KANIT]`:** Tek iş — **erişim yapısal olarak mümkün mü?** İkna değil, sunum değil, eğitim değil: **erişim ya da çıkış.**

**Tırmandırma eşiği — SERT KURAL `[KANIT]`:**
> You get one escalation test. 1.

**İki kereden fazla bastırırsan** artık süreci test etmiyorsundur, **otoriteye meydan okuyorsundur** → savunma tetiklenir → tüm kaldıracı kaybedersin. `[KANIT]`

**Ton kalibrasyonu tablosu `[KANIT]`:**

| Nasıl duyulursan | Ne olur |
|---|---|
| Sinirli | Kapıyı **daha sert** kapatırlar |
| Aşırı kibar | Seni **düşük öncelik** olarak kategorize ederler |
| Zorlayıcı | **Anında** keserler |
| **Yapılı, sakin, bağlanmamış** | Tehdit hissetmezler, baskı hissetmezler → **tırmandırmanın mantıklı olup olmadığını değerlendirirler** |

**Çıkış kuralı `[KANIT]`:** Mantıklı değilse çıkarsın. **Alaycılık yok, gerilim yok, "okay, fine" yok — sadece çözünürlük.**

> sometimes leaving cleanly creates more leverage than pushing', 'procedure', 'outreach', '3.2',
   7, 375, '885d62e3be132c0f48d328c84c22e6bfda02f1eb045073b40340a9536d43ce11'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/04-outreach-motoru-telefon-ve-yuzyuze.md', '§3.3',
   'B3.3 Kısmi güç tespiti — yönetici katmanı [KANIT] [Bj5lbZUm]', '**Tanım:** Yönetici (manager) kapı tutucu **değildir**, karar verici de **değildir.** Aradadır — ve **çoğu insan haftalarını burada kaybeder.**

**Gücün tanımı `[KANIT]`:**
> risk ownership is what defines real power. If someone does not carry final risk, they cannot produce final decisions.

**KARAR DURUMU TESTİ — üç soru (birebir) `[KANIT]`:**
> can this person say yes without asking someone else? Can they commit resources without approval? Can they end the conversation permanently?

**Eşik:** Üçünden **herhangi birine** cevap "hayır" ise → **karar durumunda değilsin, filtreleme durumundasın.** `[KANIT]`

**Sınıflandırma zorunluluğu `[KANIT]`:**
> is this person a bridge or an absorber. You see, a bridge connects you upward, but an absorber keeps you occupied.

**Absorber davranışı (birebir) `[KANIT]`:** bilgi ister, deste (deck) ister, detay ister, sonra:
> I''ll run it up the chain.

Bu yapıya uyarsan **döngüye girersin ve döngüler kaldıracı tüketir.**

**Bağlanma zinciri (mekanizma) `[KANIT]`:**
```
kısmi otoritede uzun kalma → bağlanma artar → ton değişir
→ takip etmeye, dürtmeye, güncelleme istemeye başlarsın
→ kararı hiç sahiplenmemiş birini kovalıyorsun = YAPISAL BAŞARISIZLIK
```

**Gizli maliyet `[KANIT]`:** Kısmi otoritede fazla kalırsan **üstteki karar verici bunu sezer** ve seni "netlik için hiç zorlamamış biri" olarak görür — algılanan değerin **düşer.**

**İç soru — her zaman açık tutulacak `[KANIT]`:**
> who carries the risk here? Who could say yes, who could say no?

Cevap net değilse → karar durumunda değilsin → **işin ya tırmandırma ya çıkıştır. Başka hiçbir şey.**', 'procedure', 'outreach', '3.3',
   8, 447, '9911b6047d20478a1b0e7055221055f5e8364b049270d468a3ab227674e31f42'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/04-outreach-motoru-telefon-ve-yuzyuze.md', '§3.4',
   'B3.4 ERİŞİM ÇÖZÜMLEME — durum makinesi', '| DURUM | GÖZLEM | EYLEM | SONRAKİ DURUM / ÇIKIŞ |
|---|---|---|---|
| **GİRİŞ** | Mekâna girdin / bağlantı kuruldu | Nötr giriş + tek cümle ilgililik testi + **DUR** | Devam sinyali → ERİŞİM TESTİ · Sinyal yok → ÇIKIŞ (temiz) |
| **KAPI TUTUCU** | Ödünç otorite: "müsait değil / mail atın / randevusuz kabul etmiyoruz" | **Bir** tırmandırma testi: erişim yapısal olarak mümkün mü | Mümkün → KARAR DURUMU · Değil → ÇIKIŞ (alaycılık yok) |
| **YÖNETİCİ / KISMİ OTORİTE** | Unvanı var, sorular soruyor, ilgili görünüyor | **Üç soruluk risk sahipliği testi** (B3.3) | Üçü de "evet" → KARAR DURUMU · Herhangi biri "hayır" → SAHTE İLERLEME (B4) |
| **KARAR DURUMU** | Riski taşıyan kişi karşında | Üç sonuçtan birini zorla | İlerlet / Ele / Kapat → ÇIKIŞ |

---', 'gate', 'outreach', '3.4',
   0, 210, 'ab0d08b1e6117e9346cdb81975fc5598d9d60e1c986c132b254dc2ae121f9c8f'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/04-outreach-motoru-telefon-ve-yuzyuze.md', '§4',
   'B4. SAHTE İLERLEME TESPİTİ (False Progress Detection) ← KRİTİK', '**Kaynak:** *[KHccVnvM] Non-Decision Identification · [BN1h4stD] Proxy Engagement Filter · [iZzu0ODh] Information Loop Break · [G9fKDZcS] Escalate One Rule*', 'text', 'outreach', '4',
   0, 44, '971c3c9e01c0899c30e755b913b08198553d1e376833c99b868f0173c8674175'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/04-outreach-motoru-telefon-ve-yuzyuze.md', '§4.0',
   'B4.0 Neden kritik [KANIT] [KHccVnvM]', '> a non decision interaction feels productive and that''s what makes it dangerous

Sorular var, katılım var, tartışma var, enerji var — ama **sahiplik yok, risk yok, çözünürlük yok.** Erken tespit edemezsen **kibarca zaman kaybedersin.**', 'text', 'outreach', '4.0',
   0, 66, 'cd6c8904ebb43e694b463c4652db9b6989ccb072004e9e2e0e699009d7d4ab33'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/04-outreach-motoru-telefon-ve-yuzyuze.md', '§4.1',
   'B4.1 KARAR-DIŞI ORTAM TANIMI — üç koşul [KANIT] [KHccVnvM]', 'Aşağıdaki **üç koşul** varsa karar ortamında değil, **işleme (processing) ortamındasın:**
1. Orada bulunan hiç kimse **taahhüt edemiyor**
2. Orada bulunan hiç kimse **risk taşımıyor**
3. Orada bulunan hiç kimse sonuçtan **hesap vermiyor**

> processing environments gather information. They do not produce outcomes.', 'procedure', 'outreach', '4.1',
   0, 88, '80d0644618163fda385269c96daba38a45ef89f39b7f7cb55edb217a65de09b7'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/04-outreach-motoru-telefon-ve-yuzyuze.md', '§4.2',
   'B4.2 SAHTE İLERLEME — ERKEN UYARI SİNYALLERİ (tespit kriterleri)', '| # | SİNYAL | BİREBİR GÖSTERGE | EKSİK OLAN | KAYNAK |
|---|---|---|---|---|
| **1** | **Muğlak sahiplik ifadeleri** | "we have to run it by leadership" · "we need to review internally" · "I''ll pass this along" | **Bir isim, bir zaman çizelgesi, bir karar yolu — üçü birden** `[KANIT]` | *[KHccVnvM]* |
| **2** | **Bitmeyen açıklama talebi** | Sorular sürüyor ama **sonraki adım hiç tanımlanmıyor** | Yapı. *"questions alone are not progress, but structure is progress"* `[KANIT]` | *[KHccVnvM]* |
| **3** | **Sürtünme yokluğu** | Hiç gerilim yok, yol ayrımı yok, seçenek daralması yok | Baskı. *"real decisions create a slight pressure"* — baskı hiç belirmiyorsa **karar kapsamda değildir** `[KANIT]` | *[KHccVnvM]* |
| **4** | **Absorber dili** | "send me more details" · "I''ll circulate this" · "we''re still evaluating options" | **İsim yok, zaman yok, tırmandırma taahhüdü yok** `[KANIT]` | *[BN1h4stD]* |
| **5** | **Yapısız bilgi talebi** | "Yeah, sure, go ahead. Just send me some information." | Tanımlı alıcı / tanımlı zaman / tanımlı sonraki etkileşim / tam olarak ne gönderileceği `[KANIT]` | *[iZzu0ODh]* |
| **6** | **Risk sahibini adlandıramama** | "Buradaki riski kim taşıyor?" sorusuna net cevap yok | Sahiplik. *"If you cannot identify that person, clearly you are not in the right state."* `[KANIT]` | *[KHccVnvM]* |

**Ana teşhis sorusu `[KANIT]` *[KHccVnvM]*:**
> who owns the risk here? Not who is talking, not who is leading the meeting, but who owns the actual outcome?', 'procedure', 'outreach', '4.2',
   7, 415, 'd66ee868b2fb7da7ed896e3c8b76638e7af074e675b64fae5a08e2487f668b02'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/04-outreach-motoru-telefon-ve-yuzyuze.md', '§4.3',
   'B4.3 ROL SINIFLANDIRMASI — proxy / screener / information gatherer [KANIT] [BN1h4stD]', '| ROL | TANIM | DAVRANIŞ | RİSK TAŞIR MI |
|---|---|---|---|
| **Proxy (vekil)** | Kasıtlı olarak seninle karar verici arasına konumlandırılmış | Tırmandırmanın haklı olup olmadığını değerlendirir; etkisi olabilir | **Hayır** |
| **Screener (eleyici)** | Süreç odaklı | Fikri değerlendirmez, **zamanı korur**; protokol izler, kriterlere uyup uymadığına bakar | **Hayır** |
| **Information gatherer (bilgi toplayıcı)** | Tamamen keşif amaçlı | Sadece anlamak ister; meraklı, hatta hevesli olabilir | **Hayır — sonuçtan hesap vermez** |

**KÖPRÜ / EMİCİ AYRIMI — sahiplik diliyle tespit `[KANIT]`:**

| KÖPRÜ (bridge) — netlik ister | EMİCİ (absorber) — bilgi ister |
|---|---|
| "if this makes sense, I can bring you to" | "send me more details" |
| "we should get you in front of" | "I''ll circulate this" |
| "this would need to be discussed with" | "we''re still evaluating options" |
| **Yukarı yön + tanımlı tırmandırma + yapı var** | **İsim yok, zaman yok, tırmandırma taahhüdü yok** |

**Tespit sonrası davranış değişimi `[KANIT]`:**
- **Köprü ile:** kısa ve öz kal, **geçiş yap (transition).**
- **Emici ile:** **genişletme, aşırı yatırım yapma** — ya çöz ya çık.

**Emicinin psikolojik tehlikesi `[KANIT]`:**
> They make you feel like you''re advancing... But movement without ownership is just an illusion. Ownership is the only thing that matters.

**Disiplin notu `[KANIT]`:** *"You are not judging people. You are categorizing structure."* İnsanları yargılamıyorsun, **yapıyı sınıflandırıyorsun.**', 'procedure', 'outreach', '4.3',
   4, 419, 'a2ce5fef2760d0a60c561e390338e034f7af18c7ead143312e67c9cb3a772452'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/04-outreach-motoru-telefon-ve-yuzyuze.md', '§4.4',
   'B4.4 BİLGİ DÖNGÜSÜ KIRMA [KANIT] [iZzu0ODh]', '**Doğrudan reddedilmekten daha çok momentum öldüren cümle (birebir):**
> Yeah, sure, go ahead. Just send me some information.

**Yapısal teşhis:** Biri **tırmandırmayı tanımlamadan** bilgi istiyorsa üç şeyden birini yapıyordur `[KANIT]`:
1. Zaman kazanıyor
2. Sahiplikten kaçınıyor
3. Taahhütsüz içerik emiyor

**Otomatik uyma yasağı `[KANIT]`:** Hemen genişletir, açıklar, materyal gönderirsen **çerçeveyi kabul etmişsindir** — yapısız hareket etmeye razı olmuşsundur.
> waiting weakens posture

**Asenkron ikna tuzağı `[KANIT]`:** Gönderdiğin materyalin ikna etmesine bel bağlamak kaldıracını yok eder, **çünkü netliği dayatmak için orada değilsindir.**

**BİLGİ İÇİN YAPI ŞARTI — dört bileşen (hepsi zorunlu) `[KANIT]`:**
1. Tanımlı **alıcı** (defined recipient)
2. Tanımlı **zaman çizelgesi** (defined timeline)
3. Tanımlı **sonraki etkileşim** (defined next interaction)
4. Tam olarak **ne gönderileceğinin** tanımı

**Karar kuralı `[KANIT]`:** Bilgi ya **yukarı köprü kurar** ya **aşağı çözer.** İkisini de yapmıyorsa **emiciyi besliyorsun.**

**Döngünün anatomisi (birebir) `[KANIT]`:**
> You send materials, they review, they disappear. You follow up, they say they''re still reviewing. Weeks pass and nothing moves.

Sebep: **yol ayrımını (fork in the road) hiç dayatmadın.** Öldü mü, sürüklendi mi bilmiyorsun — ve **bu belirsizlik pahalıdır.**

**Netleştirme kuralı `[KANIT]`:** "Bilgi gönder" duyduğunda **bir kez netleştirirsin** ve bilginin tırmandırmaya bağlı olup olmadığını belirlersin. Bağlıysa yapılanır; değilse **döngüdür.**

**Ego notu `[KANIT]`:** Reddetmek "yardımsever değilmiş" gibi görünme korkusuyla gönderirsin. Gerçek: **körü körüne uyum statünü düşürür.** *"Authority controls the pace. Authority does not chase review cycles. Authority either escalates or exits."*', 'procedure', 'outreach', '4.4',
   8, 499, '711fe73043e712ee60a7b0d38db4fcb12d4fd2e3df9effc70d75bbfd739b5319'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/04-outreach-motoru-telefon-ve-yuzyuze.md', '§4.5',
   'B4.5 BİR KEZ TIRMANDIR KURALI (Escalate Once) [KANIT] [G9fKDZcS]', '**Tetikleyici:** Karar-dışı ortam tespit edildiyse — proxy, screener, absorber ya da "bilgi gönder" döngüsü.

**KURAL — kesin eşik:**
> Escalate once or terminate cleanly. Not twice, not three times, not with variations. Just once.

**Neden bir kez (birebir) `[KANIT]`:**
> Because the first escalation tests the structure. The second escalation... tests ego.

Yapı zayıf olarak ortaya çıktıktan sonra tekrar bastırırsan artık **icra etmiyorsun, ikna ediyorsun** — ve karar-dışı ortamda ikna **direnç yaratır.**

**Tırmandırmanın tanımı `[KANIT]`:** *"escalation means clarifying whether upward movement exists."* Sunum değil, tartışma değil, ikna değil — **netleştirme.**

**Okuma kuralı `[KANIT]`:** Yukarı hareket varsa **hızlıca kendini gösterir.** Muğlak, geciktirilmiş ya da kaçınılmışsa **bu da senin cevabındır.**

**Bağlanma göstergesi (birebir yasak cümleler) `[KANIT]`:**
> maybe if they just have more context, no problem. I''ll explain further. Well, let me just clarify one more thing.

**Sonlandırma tanımı `[KANIT]`:** Dramatik değil, soğuk değil, duygusal değil — **sadece çözünürlük.** Oyalanma yok, yarı açık kapı yok, "just checking in" yok, takip döngüsü yok — **yapı açıkça gerektirmedikçe.**

**Ters-sezgisel not + tuzağı `[KANIT]`:** Bazen tırmandırma **sonlandırmadan sonra** gerçekleşir — bastırdığın için değil, **bastırmadığın için.** AMA: *"you cannot exit hoping for that... Termination must be genuine."* Umarak çıkarsan hâlâ bağlısın.', 'gate', 'outreach', '4.5',
   6, 407, 'e6edebde70f72ab790a21e547bbb367b14b44f30f7dd548f14b6c12c3c1150bc'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/04-outreach-motoru-telefon-ve-yuzyuze.md', '§4.6',
   'B4.6 SAHTE İLERLEME — durum makinesi', '| DURUM | GÖZLEM (tespit kriteri) | EYLEM | SONRAKİ DURUM / ÇIKIŞ |
|---|---|---|---|
| **KARAR-DIŞI ŞÜPHESİ** | B4.2''deki 6 sinyalden **herhangi biri** | Sınıflandır: köprü mü emici mi (B4.3) | Köprü → GEÇİŞ · Emici → TIRMANDIRMA TESTİ |
| **TIRMANDIRMA TESTİ** | Yukarı hareket yapısal olarak mümkün mü | **Bir kez** netleştir. Sunma, tartışma, ikna etme | Netlikle cevap → KARAR DURUMU · Muğlaklık/gecikme/kaçınma → SONLANDIR |
| **BİLGİ TALEBİ** | "Just send me some information" | Dört bileşeni (B4.4) **bir kez** iste | Dördü de var → yapılandırılmış ilerletme · Eksik → sıkıştır ve netliğe zorla; netlik gelmezse → DÖNGÜYÜ KAPAT |
| **SONLANDIRMA** | Yapı yok | Temiz çık, gerekçe verme, kapı aralama | ÇIKIŞ — duygusal artık bırakmadan |

---', 'procedure', 'outreach', '4.6',
   0, 209, '7cc199efa31c346892a52accb2235534691bb66e290d0de8e199e8209a716409'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/04-outreach-motoru-telefon-ve-yuzyuze.md', '§5',
   'B5. KESİNTİ KONTROLÜ (Disruption Control System)', '**Kaynak:** *[z3aEeNfO] Busy ≠ Rejection · [Grelm14K] Time Compression Response · [l2bjY4XE] Stabilize or Exit*', 'text', 'outreach', '5',
   0, 31, '940c8f608960cdba5c234a939b91ab41a02d75df2fcf65fa0242ec2f09b2bef5'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/04-outreach-motoru-telefon-ve-yuzyuze.md', '§5.1',
   'B5.1 Meşguliyet ≠ Reddediliş [KANIT] [z3aEeNfO]', '**Kesin ayrım:**
> Busyness is a condition. Rejection is a decision.

**Meşguliyetin görünümü (bunların hiçbiri red değildir, hepsi bağlamdır) `[KANIT]`:** kısa cevaplar · kesintiler · arka plan gürültüsü · çoklu görev.

**Amatör kırılması `[KANIT]`:** Meşguliyeti düşmanlık sanıp → acele etmek, aşırı sert sıkıştırmak, aşırı özür dilemek ya da **erken geri çekilmek.** Dördü de güvensizlik sızdırır.

**İçsel geçiş `[KANIT]`:** Dikkati **kazanmaya** çalışmıyorsun (bu performansçılık), devamın mantıklı olup olmadığını **test ediyorsun** (bu yapı).

**Gürültü kuralı `[KANIT]`:**
> Busyness creates noise, and noise requires calmness. If you raise your energy to compete with that noise, you lose.

Kaotik ortamda **sükûnet büyür**; insanlar bilinçaltında **odadaki en az tepkisel kişiye** yönelir.

**Operasyonel kural `[KANIT]`:** Meşguliyet varsa → **sıkıştır. Sunum yapma, sadece sıkıştır.** Kısa cümleler, net ilgililik → sonra tepkiyi değerlendir.

**Kalkan uyarısı `[KANIT]`:** Bazen meşguliyet **kalkan** olarak kullanılır (rahatsızlıktan kaçınmak için). Öyleyse tırmandırma **hiç belirmez.** Bir kez test edersin, yapı oluşmazsa çıkarsın.

**Ana ilke `[KANIT]`:**
> Do not interpret busyness. You test it. Interpretation is emotional. Testing is operational.', 'procedure', 'outreach', '5.1',
   7, 353, '2f8c8df7df8def70635d62fa3a1de4a28050466bf036c24299ce101d73b0c011'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/04-outreach-motoru-telefon-ve-yuzyuze.md', '§5.2',
   'B5.2 Zaman sıkıştırma tepkisi [KANIT] [Grelm14K]', '**Zaman baskısı sinyalleri (birebir — bunlar red değil, kısıttır) `[KANIT]`:**
> I only have a minute. Make it quick. I''m, heading into something, or I''m tight on time.

**İki yanlış tepki `[KANIT]`:** **acele etmek** (aciliyet gibi duyulur) ya da **geri çekilmek** (güvensizlik gibi duyulur).

**SIKIŞTIRMANIN TANIMI — motorun en çok karıştırılan satırı `[KANIT]`:**
> Compression removes the excess. It does not increase the speed. You speak slower, not faster.

Sıkıştırma **hızı artırmak değil, içeriği azaltmaktır.** Daha **yavaş** konuşursun.

**Sıkıştırma seçim kuralı — üç soru `[KANIT]`:**
1. Tek en ilgili unsur nedir?
2. Tek yol ayrımı nedir?
3. Devamı belirleyen tek test nedir?

**Sadece bu konuşulur.** Sıkıştırma basitleştirme değil, **önceliklendirmedir.**

**Operasyonel kural `[KANIT]`:**
> When time pressure appears... deliver one structured statement and pause. If engagement increases, you continue on. If engagement remains low, exit.

Yığma yok, ikna yok.

**Kısıta saygı = güvenilirlik `[KANIT]`:** İlan edilen sınırı aşarak konuşmaya devam etmek **kısıta saygısızlık** iletir. *"Respecting it increases credibility. Ignoring it decreases trust."*

**Karşı örnek (birebir — bağlanma göstergesi) `[KANIT]`:**
> just one more thing before you go

**Çerçeve `[KANIT]`:** *"Time pressure is not a threat. It is an amplifier."* İstikrarsızlığı ya da yapıyı büyütür.', 'procedure', 'outreach', '5.2',
   8, 385, '888cc34ae95db8f72b343d8e7310a40e2528ee54364cb270bff5014762bd9ab2'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/04-outreach-motoru-telefon-ve-yuzyuze.md', '§5.3',
   'B5.3 Stabilize ol ya da çık [KANIT] [l2bjY4XE]', 'Sıkıştırmadan sonra **tek bir şey** olur: dikkat ya stabilize olur ya olmaz.

**STABİLİZASYON SİNYALLERİ (devam izni) `[KANIT]`:**

| Sinyal |
|---|
| Göz teması **artar** |
| Vücut hareketi **yavaşlar** |
| Cevaplar parçalı olmaktan çıkıp **tam cümleye** döner |
| Karşı taraf **kasıtlı bir şey sorar** |
| Enerji dağınıklıktan **odağa** kayar |

**STABİLİZE OLMAMA SİNYALLERİ (bu katılım değil, TOLERANStır) `[KANIT]`:**

| Sinyal |
|---|
| Telefonuna bakar |
| Dizüstünde yazar |
| Odadaki başka biriyle konuşur |
| Cümlenin ortasında yürüyüp gider |

> That is not engagement. That is tolerance. Now, tolerance is not alignment.

**KARAR KURALI — sert `[KANIT]`:**
> If attention does not stabilize after compression, you exit.

Gerekçe zinciri: yapı **varlık** gerektirir → varlık **dikkat** gerektirir → dikkat ayıramayan **karar da ayıramaz** → karar mümkün değilse **devamın değeri yoktur.**

**Birebir çıkış cümlesi (orijinal, koru) `[KANIT]`:**
> I see you have a lot on your plate right now. Let''s revisit this at a better time. When you don''t have as much going on.

*TR uyarlama `[HİPOTEZ]`:* "Şu an tabağınız epey dolu görünüyor. Buna daha uygun bir zamanda dönelim — işler biraz seyreldiğinde."

**Çıkış tonu kuralı `[KANIT]`:** Sakin, nötr, **nihai.** Kızgın çıkarsan güvensizlik sızdırırsın; özür dileyerek çıkarsan çerçeveni düşürürsün. **Dengeli çıkarsın.**

**Manipülasyon yasağı `[KANIT]`:** Çekip gitmek dikkat çeker çünkü çoğu insan kovalamanı bekler — **ama bu etkiyi umarak çıkamazsın.** *"You exit because structure isn''t present, nothing more."*

**Otorite kuralı `[KANIT]`:**
> Authority does not compete for attention. It requires it.', 'procedure', 'outreach', '5.3',
   7, 462, '4d83b815550b31a8775a3b2ed7d3def1001d6e6831d1d31b7683de3a501149da'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/04-outreach-motoru-telefon-ve-yuzyuze.md', '§5.4',
   'B5.4 KESİNTİ KONTROLÜ — durum makinesi', '| DURUM | GÖZLEM | EYLEM | SONRAKİ DURUM / ÇIKIŞ |
|---|---|---|---|
| **MEŞGULİYET** | Kısa cevaplar, kesinti, gürültü, çoklu görev | **Yorumlama — test et.** Tempoyu düşür, sakin kal | → SIKIŞTIRMA |
| **ZAMAN BASKISI** | "I only have a minute" vb. | **Bir** yapılandırılmış cümle: tek ilgililik + tek yol ayrımı. **Daha yavaş konuş.** Sonra **DURAKLA** | → STABİLİZASYON KONTROLÜ |
| **STABİLİZASYON KONTROLÜ** | Göz teması / hareket / cevap bütünlüğü / kasıtlı soru | Gözlemle, yorumlama | Stabilize → DEVAM (karar durumuna) · Stabilize değil (tolerans) → **ÇIKIŞ** (B5.3 cümlesi) |

---', 'procedure', 'outreach', '5.4',
   0, 165, '61a90208d9a9ae6a7ee35cfe83b9355c3e98dd90c29ee39eefb7387e73cda0f7');

insert into skill_chunks (version_id, doc, section, heading, body, kind, engine, step, evidence_count, token_estimate, sha256)
values ((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/04-outreach-motoru-telefon-ve-yuzyuze.md', '§6',
   'B6. ÇIKIŞ MÜHENDİSLİĞİ (Exit Engineering)', '**Kaynak:** *[MCeoUFOb] Exit Over Entry · [k5nGr4oU] Exits · [xStRR0oy] Nurture Or Close Rule · [rbvZ8Li8] Clean Exit Timings*', 'text', 'outreach', '6',
   0, 35, 'd1e84e7f9e8fa6c5d66dc708f77153b87a29758d0ffe0a0a6befbb951a5eab71'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/04-outreach-motoru-telefon-ve-yuzyuze.md', '§6.1',
   'B6.1 Çıkış girişten önemlidir [KANIT] [MCeoUFOb]', '> entry sets the tone. Your exit defines your perception.

**Mekanizma:** Etkileşimin **son anları** hatırlanır — ortası değil, açılışı değil. **Sonlar gerçeği açığa çıkarır:** bağlı mısın, yapılı mısın?

**Karşı örnek (birebir — bağlanma sızıntısı) `[KANIT]`:**
> maybe later. Let''s stay in touch. Feel free to reach out anytime.

Zararsız duyulur ama tek bir şey söyler: **"I still want this."** Hizalanma olmadan istediğini sinyallediğin an kaldıracı kaybedersin.

**Birebir doğru çıkış (orijinal, koru) `[KANIT]`:**
> hey, this doesn''t appear to be aligned right now. Understood. No problem.

*TR uyarlama `[HİPOTEZ]`:* "Şu an bu hizalı görünmüyor. Anlaşıldı. Sorun değil." *(ve dur)*

**Kural `[KANIT]`:** Temiz çıkış **soğukluk değil, tamamlanmadır** — ve tamamlanma gerilimi azaltır. *"clarity builds respect, even when the answer is no."*

**Ölçüt değişimi `[KANIT]`:**
> do not measure your skill by how well you enter. Measure it by how cleanly you leave.', 'text', 'outreach', '6.1',
   4, 269, '3591631fff2227cb0bb3f90329c2ef216e619741e775b8d84911fed5c9dce1e9'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/04-outreach-motoru-telefon-ve-yuzyuze.md', '§6.2',
   'B6.2 ÜÇ ÇIKIŞ TİPİ [KANIT] [k5nGr4oU]', 'Ortak özellik: **duygusal nötrlük.** Bu ders tetikleyicilerle değil, **son 10 saniyeyle** ilgilidir. `[KANIT]`

| TİP | KULLANIM KOŞULU (yapısal) | İCRA | TON | KAPI |
|---|---|---|---|---|
| **NÖTR (Neutral)** | Hizalanma belirsiz · ilgi düşük ama düşmanca değil · yapı devamı haklı çıkarmıyor | Yapıyı kabul et, etkileşimi kapat, hareket et. Oyalanma yok, muğlak "just checking in" yok | Sakin, dengeli, etkilenmemiş (unbothered) | **Yapılandırılmış bir yeniden giriş yolu varsa açıkça belirtilir; yoksa sadece durursun** |
| **SAYGILI (Respectful)** | Karşı taraf **gerçekten katılımcıydı** ama zamanlama/öncelik gerçekten uyumsuz — düşmanlık yok, sadece uyumsuzluk | Pozisyonunu kabul et, **meydan okuma**, **yeniden çerçevelemeye çalışma.** Kısıtı tanı ve temiz kapat | **Steady** — ne sıcak ne soğuk | Koşullu kapı uygunsa **prosedürel** olur, duygusal değil |
| **NİHAİ (Final)** | **Birden çok açık red** · **tekrarlanan ertelemeler** · **yapısal çıkmaz** | Kapıyı sakin kapat. Gelecek yeniden çerçeveleme yok, nurture önerisi yok, ince yeniden giriş açısı yok | Sakin, nihai | **Kapalı** |

**En sık başarısızlık noktası `[KANIT]`:**
> They cannot resist adding one more sentence, one more angle, one more, just in case. And that extra sentence destroys the finality of it. Because without finality, you invite drift.

**Çıkışın gerçek zorluğu `[KANIT]`:** Kelimeler değil, **içsel kopuş (internal detachment).**
- Kararını değiştirmelerini **umarak** çıkıyorsan → çıkmıyorsun.
- **Reddedilmiş hissederek** çıkıyorsan → nötr değilsin.
- **Egonu korumak için** çıkıyorsan → tonun bunu sızdırır.

> You must be comfortable with no outcome, no continuation, and no validation.', 'gate', 'outreach', '6.2',
   3, 468, 'e3a59819f7cc075b875fed5cb49695832c10933c0ded2e75416faf9940b45a9a'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/04-outreach-motoru-telefon-ve-yuzyuze.md', '§6.3',
   'B6.3 NURTURE mı KAPAT mı — tek karar kuralı [KANIT] [xStRR0oy]', '**Devam etmemenin yalnızca iki sebebi vardır:**

| SEBEP | TANIM | DOĞRU EYLEM |
|---|---|---|
| **Yapısal uyumsuzluk** | Otorite yok · ilgi yok · öncelik yok — hizalı değil | **KAPAT (close off)** |
| **Zamanlama uyumsuzluğu** | Otorite **var**, hizalanma **var**, potansiyel **var** — sadece dış zamanlama hareketi engelliyor | **NURTURE** |

> Nurturing is only valid for timing misalignment. A close off is required for a structural misalignment.

**Kapatmayı zorunlu kılan işaretler (birebir) `[KANIT]`:**
> we handle this internally

+ otorite yok · tırmandırma yolu yok · **yapısız tekrarlanan erteleme** · kaçınma örüntüsü.

**Nurture''ı geçerli kılan blokerlar (birebir örnekler) `[KANIT]`:** bütçe döngüsü · gelecek çeyrek · bant genişliğini şu an tüketen iç proje · önce gerçekleşmesi gereken belirli bir kilometre taşı · **açık bir "şimdi değil" — "ilgilenmiyorum" değil.**

**Nurture''ın zorunlu şartı — tanımlı yeniden giriş penceresi `[KANIT]`:** Muğlak "bir ara tekrar bağlanalım" **değil**; spesifik olarak:
> specifically after X milestone or next quarter or in 30 days

**Yeniden giriş tetikleyicisi net değilse bu nurture değil, sapmadır.** `[KANIT]`

**SERT KURAL — üç bilinmeyen testi `[KANIT]`:**
> if you cannot clearly articulate who owns the decision, what the blocker is, and when re entry happens, you do not nurture, you just close.

**Yeni soru seti `[KANIT]`:** Artık "takibe devam etmeli miyim?" diye sormazsın. **"Bu yapısal mı, zamanlama mı?"** diye sorarsın.
- Yapısal → **kapat**
- Tanımlı tetikleyicili zamanlama → **nurture**
- İkisi de net değil → **kapat**

> Clarity over comfort always.', 'procedure', 'outreach', '6.3',
   6, 452, '50957e6675d4c4637644f273981367c3cafa411d025632ea65561c7674bb5c93'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/04-outreach-motoru-telefon-ve-yuzyuze.md', '§6.4',
   'B6.4 TEMİZ ÇIKIŞ ZAMANLAMASI [KANIT] [rbvZ8Li8]', '**Kural:** Çıkış zamanlaması duygusal değil, **yapısaldır.**
> You exit the moment, Continuation is no longer justified.

Garipleştiğinde değil, reddedilmiş hissettiğinde değil, konuşma tamamen çöktüğünde değil — **yapı kaybolduğu an.**

**YAPININ KAYBOLMA KOŞULLARI — üç tetikleyici `[KANIT]`:**
1. **Tırmandırma bloke edildi**
2. **Dikkat stabilize olmuyor**
3. **Netlik olmadan tekrarlanan ertelemeler**

Bu örüntü netleştiği **saniye** tereddüt bitmelidir.

**Geç çıkışın maliyeti (mekanizma) `[KANIT]`:**
```
tereddüt → bağlanma → ton sızıntısı (umutlu / hafif tereddütlü / devama yatırım yapmış duyulmak)
→ karşı taraf kaymayı HER ZAMAN hisseder → güç senden ona geçer
```
> the longer you stay in a misaligned interaction, the more that your tone is going to degrade. You''re going to become slightly faster, more animated, more persuasive.

**ÇİFT TARAFLI HATA — erken çıkış da zayıflıktır `[KANIT]`:**
> Exiting too early can also be a weakness. If the escalation is viable but uncomfortable, you leave to avoid tension. That is not discipline. That is avoidance.

**Ayrım kuralı `[KANIT]`:** **Rahatsızlık çıkış sebebi DEĞİLDİR. Yapısal uyumsuzluk çıkış sebebidir.**

**Tek anahtar soru `[KANIT]`:**
> Is forward movement possible here?

- Evet → **yapılı kal**
- Hayır → **temiz kapat**

> When you end at the correct moment, you control the narrative. And when you stay past it, you surrender the narrative.', 'procedure', 'outreach', '6.4',
   5, 394, '6a3d078628950e1d5b809a2d4f37f68386e055edad9792a62d895a209f731c23'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/04-outreach-motoru-telefon-ve-yuzyuze.md', '§6.5',
   'B6.5 ÇIKIŞ — durum makinesi', '| DURUM | GÖZLEM | EYLEM | SONRAKİ DURUM / ÇIKIŞ |
|---|---|---|---|
| **YAPI KONTROLÜ** | "İleri hareket burada mümkün mü?" | Evet → yapılı kal · Hayır → çıkışa geç | → SEBEP SINIFLANDIRMA |
| **SEBEP SINIFLANDIRMA** | Uyumsuzluk yapısal mı, zamanlama mı | Yapısal → KAPAT · Zamanlama **+ tanımlı tetikleyici** → NURTURE · İkisi de net değil → **KAPAT** | → ÇIKIŞ TİPİ SEÇİMİ |
| **ÇIKIŞ TİPİ SEÇİMİ** | Hizalanma belirsiz / gerçek katılım vardı / çoklu red-erteleme | Nötr / Saygılı / Nihai (B6.2) | → SON 10 SANİYE |
| **SON 10 SANİYE** | Ton, tempo, dil sızıntısı | **Fazladan tek cümle ekleme.** Gerekçe verme. Kapıyı çekme | ÇIKIŞ — duygusal artık yok |

---', 'procedure', 'outreach', '6.5',
   0, 185, '8f2026818bbe1af865f010ab40e9d5f197c84ca35493de282758e13f9738240e'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/04-outreach-motoru-telefon-ve-yuzyuze.md', '§7',
   'B7. SAPMA DİSİPLİNİ (Drift Discipline) + PUAN KARTI', '**Kaynak:** *[ziKn4gTx] Real Time Drift Detection · [Wav85lYz] Disciplined Termination · [oKGSPG5x] Post-Engagement Scorecard*', 'text', 'outreach', '7',
   0, 35, 'c9fec3d6fe3b69aba156b0b031dde9528c0eb46a60468f9a1aea0e682dfb9063'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/04-outreach-motoru-telefon-ve-yuzyuze.md', '§7.1',
   'B7.1 Sapmanın tanımı [KANIT] [ziKn4gTx]', '> drift begins the moment you stop enforcing one of the three outcomes

Etkileşimin hangi sonuca gittiğini **tanımlayamıyorsan sapıyorsun.** Ve sapma başarısızlık gibi hissetmez — **sohbet gibi hisseder.** Tehlikesi budur.

**BEŞ SAPMA SİNYALİ — gerçek zamanlı tespit `[KANIT]`:**

| # | SİNYAL | MEKANİZMA | DÜZELTME |
|---|---|---|---|
| **1** | **Gereğinden fazla açıklıyorsun** — onlar istediği için değil, **gerilim hissettiğin** için | Gerilim → genişleme; yapısız genişleme = sapma | Cümleyi bitir ve **dur** |
| **2** | **Yapısal soruları sormayı bıraktın** — keşfe kaydın, hipotetikleri konuşuyorsun, daraltmadan olasılıkları eğlendiriyorsun | Tırmandırmasız keşif = sapma | Tırmandırmayı netleştir |
| **3** | **Duygu yönetiyorsun** — tonu yumuşatıyorsun, aşırı onaylıyorsun, güven veriyorsun, gereksiz gülüyorsun | Konforun netliğin önüne geçtiğinin sinyali | Tonu sabitle, nötre dön |
| **4** | **Sahipliği kaybettin** — riski kimin taşıdığını, kimin karar verebileceğini unuttun; otoriteyi teyit etmeden devam ediyorsun | Sahipliksiz devam = sapma | "Riski kim taşıyor?" sorusuna dön |
| **5** | **Yapı kırıldıktan sonra kalıyorsun** — tırmandırma başarısız, dikkat parçalı, ertelemeler tekrarlıyor ama konuşmaya devam ediyorsun | En pahalı sinyal | **Çık** |

**Bileşik etki `[KANIT]`:** Sapma daima küçük başlar — bir ekstra cümle, bir gereksiz açıklama, bir yumuşatılmış çıkış, bir "let me just..." — ve **bileşik büyür.** Hizasızlıkta ne kadar kalırsan o kadar bağlanırsın.

**İÇSEL TEŞHİS SORUSU (tek cümle testi) `[KANIT]`:**
> What outcome is this moving towards?

**Bunu tek cümlede cevaplayamıyorsan sapıyorsun.**

**İki seçenek — üçüncüsü yok `[KANIT]`:** **Yeniden çıpala (re-anchor)** ya da **çık.** Yeniden çıpalama = yapıya dönmek: tırmandırmayı netleştirmek, sonraki adımı netleştirmek. Yapı **hızlıca** geri gelmiyorsa çıkarsın.

**Ölçüt `[KANIT]`:**
> Your correction speed determines your authority.

Amaç sapmayı tamamen önlemek değil, **yakalamaktır.**', 'procedure', 'outreach', '7.1',
   5, 552, '52229fcb6180e2568599a94cadbf0089f637820996a7a12c5f40b294dc47ab0b'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/04-outreach-motoru-telefon-ve-yuzyuze.md', '§7.2',
   'B7.2 ZORUNLU ÇIKIŞ (Forced Exit) — içsel eşikler [KANIT] [Wav85lYz]', '**Zorunlu çıkış karşı tarafla ilgili değildir, seninle ilgilidir.** Yapı dışarıdan çökmedi — **disiplin içeriden zayıfladı.**

**İÇSEL TETİKLEYİCİLER — dördü de "bitir" emridir `[KANIT]`:**

| Hissettiğin | Eylem |
|---|---|
| Bağlanma kontrolü aşıyor | **Bitir** |
| Öfke tonunu etkiliyor | **Bitir** |
| Kendini kanıtlama ihtiyacı | **Bitir** |
| Kovaladığını hissediyorsun | **Bitir** |

**İcra kuralı `[KANIT]`:**
> Do not explain why you''re ending it. You don''t blame timing. You don''t justify the exit. You simply close.

**SAYISAL EŞİKLER — motorun sert limitleri `[KANIT]`:**

| İzin | Limit | Aşılırsa |
|---|---|---|
| **Yapısal düzeltme denemesi** | **1** | Sapma devam ediyorsa → **zorunlu çıkış** |
| **Tırmandırma testi** | **1** | Başarısız olur **ve ego sıçraması hissedersen** → **zorunlu çıkış** |
| **Kaos altında sıkıştırma** | **1** | Dikkat stabilize olmaz **ve kendini bastırırken bulursan** → **zorunlu çıkış** |

**Neden `[KANIT]`:**
> people remember your last state. If your last state is reactive, that''s what they retain. If your last state is composed, that''s what they retain.

**Duruş matematiği `[KANIT]`:**
> Chasing once weakens the next five interactions. But clean exits strengthen your next five interactions.

**Kabul edilen maliyet `[KANIT]`:** Zorunlu çıkışlar yüzünden bazı fırsatları kaybedersin. **Bu iyidir** — çünkü *"it''s better to lose an opportunity than to lose posture, because posture compounds across interactions."*

> Authority loss slowly is harder to rebuild than an opportunity lost quickly.', 'procedure', 'outreach', '7.2',
   6, 431, '1912ee9dc8a99416793fdbef08f269e6ea2c037e65182e466cc721140e2e3769'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/04-outreach-motoru-telefon-ve-yuzyuze.md', '§7.3',
   'B7.3 ETKİLEŞİM SONRASI PUAN KARTI [KANIT] [oKGSPG5x]', '**Kural:** Kendini **hisse göre değil yapıya göre** notlandırırsın. *"You do not grade yourself on vibe. You grade yourself on structure."* Bu bir yansıma değil, **mekanik incelemedir** ve etkileşim biter bitmez yapılır.

**DÖRT SORU — sabit:**

| # | SORU | GEÇERLİ CEVAP SETİ | BAŞARISIZLIK KOŞULU |
|---|---|---|---|
| **1** | **What state was I in?** — Hangi durumdaydım? | erişim (access) · sahte ilerleme (false progress) · kesinti (disruption) · sonlandırma (finality) · içsel sapma (internal drift) | Durumu tanımlayamıyorsan **bilinçsiz** çalışıyorsun. *"Uncategorized interactions is where drift hides."* |
| **2** | **Did it end in one of the three outcomes?** | ilerlet · ele · döngüyü kapat | "let''s see, maybe we''ll talk", "I''ll think about it" ile bittiyse **sistemi geçemedin — olumlu hissettirmiş olsa bile.** *"Positive drift is still drift."* |
| **3** | **Where did I almost break?** ← **en önemli soru** | Aşırı açıkladığın · gereksiz güldüğün · çıkışa fazladan cümle eklediğin · yapının haklı çıkardığından uzun kaldığın noktalar | **Yargılama — kaydet.** Öğrenilen şey **örüntü farkındalığıdır**; tekrarı önler |
| **4** | **Was my exit clean?** | Evet / Hayır — **acımasız ol** | "maybe later", "let me know", "I''ll check back" eklediysen ya da oyalandıysan → **temiz kapatmadın, uzattın. Uzatmalar zayıflıktır.** |

**RESET PROTOKOLÜ `[KANIT]`:** Denetim sızıntı gösteriyorsa **anında** sıfırla:
1. Nefesini yavaşlat
2. Duruşunu yeniden çıpala
3. Tonunu yeniden çıpala
4. Tempoyu yeniden çıpala

**Domino kuralı `[KANIT]`:** Bir domino devrildiğinde vuramadığı bir domino çıkana kadar sıra devam eder. **Kaldırılmış domino sen olmalısın** — bir istikrarsız etkileşimin bir sonrakine bulaşmasına izin verme.

> The goal here is not perfection. The goal is shorter recovery cycles.

---', 'procedure', 'outreach', '7.3',
   2, 503, '1b9ad88adf60fbe30274708110314effa5fad880ff98151ce6969c5959e5b8f1'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/04-outreach-motoru-telefon-ve-yuzyuze.md', '§8',
   'B8. YÜZ YÜZE YOL — TEK SAYFA İCRA KARTI', '| # | AŞAMA | TEK SORU | GEÇ (→) | ÇIK (✖) |
|---|---|---|---|---|
| 1 | **Söz öncesi** | Sükûnet / duruş / bakış / tempo hizalı mı? | Hizalı → gir | Hizasız → düzelt, sonra gir |
| 2 | **Giriş** | Devam haklı çıkarılabilir mi? | Sinyal var → 3 | Sinyal yok → temiz çık |
| 3 | **Erişim** | Erişim yapısal olarak mümkün mü? | Mümkün → 4 | Değil → **1 tırmandırma testi**, sonra çık |
| 4 | **Sahiplik** | Riski kim taşıyor? Üç soru testi (B3.3) | Üçü de evet → 6 | Herhangi biri hayır → 5 |
| 5 | **Sahte ilerleme** | Köprü mü emici mi? | Köprü → geçiş yap | Emici → **1 tırmandırma testi**, sonra sonlandır |
| 6 | **Kesinti** | Sıkıştırma sonrası dikkat stabilize oldu mu? | Stabilize → 7 | Tolerans → çık (B5.3 cümlesi) |
| 7 | **Sonuç** | Üç sonuçtan hangisi? | İlerlet (spesifik + zamana bağlı + karşılıklı) | Ele / Kapat |
| 8 | **Çıkış** | Yapısal mı, zamanlama mı? | Zamanlama + tanımlı tetikleyici → nurture | Yapısal ya da belirsiz → kapat |
| 9 | **Denetim** | Puan kartı 4 sorusu | Temiz → sonrakine geç | Sızıntı → reset protokolü |

---', 'procedure', 'outreach', '8',
   0, 292, 'b9f603de2f19514236362396c091379de008a6f2757592437779a377aca67aa3'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/04-outreach-motoru-telefon-ve-yuzyuze.md', 'C. DERSTEN ÇIKAN AMA MOTORA GİRMEYENLER',
   'C. DERSTEN ÇIKAN AMA MOTORA GİRMEYENLER', 'Bu bölüm, derslerde geçen ama **çalıştırılabilir kural üretmeyen** ya da **motorda boşluk bırakan** noktaları listeler. Motora sokulmadılar çünkü ya birebir veri yok, ya çelişki var, ya da başka bir kursun kapsamında.', 'text', 'outreach', '',
   0, 61, '7ac28e81c9b7e23b316b0ff9ca43f20151d4498d14940d02af7e027adb2734d5'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/04-outreach-motoru-telefon-ve-yuzyuze.md', '§1',
   'C.1 Transkriptte birebir metin OLMAYAN, yalnızca yapı verilen yerler', 'Bu dört yerde motor `[HİPOTEZ]` cümle üretti; **kanıt yok, doğrulanmalı:**

| Yer | Verilen | Verilmeyen |
|---|---|---|
| **Sahip — Gün 7** *[YLBMSbdv]* | 4 adımlı yapı + "bildiriyorsun, sormuyorsun" ilkesi | **Birebir cümle yok** |
| **Kapı tutucu — Gün 1** *[aoye5NC9]* | 4 adım (selam / kimi aradığın / yönlendirme talebi / sus) | **Birebir cümle yok** |
| **Kapı tutucu — Gün 3 ve Gün 5** *[VNv3nvVo], [akdFgMc0]* | 2 ve 4 adımlı yapılar + ton talimatı | **Birebir cümle yok** |
| **Telesekreter** *[d1k8fn4Y]* | 3 iş + 5 parçalı yapı | **Birebir metin yok** |', 'procedure', 'outreach', '1',
   0, 157, 'dddd86f01409fa53c982871d5b89c63dad6329cea81faa4f1437318f2cde9460'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/04-outreach-motoru-telefon-ve-yuzyuze.md', '§2',
   'C.2 Motorun cevaplamadığı operasyonel boşluklar', '- **Saat/zaman dilimi kuralı yok.** Hangi saatte aranacağı, günler arası kaç saat bekleneceği hiç geçmiyor. "Gün 1/3/5/7" yalnızca dizi numarası olarak veriliyor. `[KANIT: yokluk]`
- **Hacim kuralı yok.** Günde kaç arama, kaç ziyaret, kaç hesap — hiçbir sayı verilmiyor.
- **Dönüşüm/oran metriği yok.** Hiçbir yerde "%X aktarılır", "N aramada 1 sonuç" gibi bir sayı geçmiyor. Ölçüt tamamen **durum tamamlama disiplinidir**, sonuç oranı değil. `[KANIT]` *[cMphXNQL], [izdFETjl]*
- **Gün 7''den sonrası tanımsız.** Dizi Gün 7''de bitiyor; "aynı hesaba ne zaman yeniden girilir" kuralı yok. IRL yolundaki nurture kuralı *[xStRR0oy]* bunu kısmen dolduruyor ama telefon yoluna hiç bağlanmıyor.
- **Tırmandırma cümlesi hiç verilmiyor.** "Escalate once" *[G9fKDZcS], [A3GvHmL9], [Bj5lbZUm]* defalarca tekrarlanıyor ama **tırmandırmayı yapan birebir cümle transkriptte yok.**
- **Nurture yeniden giriş mekaniği yok.** Tetikleyici tanımı var *[xStRR0oy]*, ama tetikleyici geldiğinde ne söyleneceği yok.
- **Ne söylediğin (teklif) motorun dışında.** İki ders de "ne sunduğun"u tanımlamıyor; yalnızca **nasıl davranıldığını** tanımlıyor. Teklif içeriği `02-Offer-Blueprint`, karar görüşmesi `03-The-Decision-Call` kapsamında.', 'text', 'outreach', '2',
   1, 337, '9db0758da1fa7d275b1c2a55629c95ee359a0444a5a09b3410c366e57b00596b'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/04-outreach-motoru-telefon-ve-yuzyuze.md', '§3',
   'C.3 İki yol arasındaki kapsam çelişkisi', '- **Telefon yolu 3 durum tanımlıyor** (sahip / kapı tutucu / cevap yok) ve *[jFJenl6o]* bunu **"dört değil, beş değil, üç"** diye kilitliyor.
- **IRL yolu ise dördüncü bir aktör katmanı ekliyor:** yönetici / proxy / screener / bilgi toplayıcı *[Bj5lbZUm], [BN1h4stD]*.
- **Sonuç:** Telefonda karar sahibi de kapı tutucu da olmayan bir "yönetici" hatta gelirse telefon yolu bunu nasıl sınıflandıracağını **söylemiyor.**
  **Motor çözümü `[HİPOTEZ]`:** IRL''in üç soruluk risk sahipliği testini (B3.3) telefonda da uygula; hayır çıkarsa kapı tutucu durumu kuralları + tek tırmandırma testi ile işlet.', 'text', 'outreach', '3',
   0, 166, '1f1a8bc8f3947ac1cf8eb1e871bbce1e0d702895ce8d3c70ab9b73addfc5eeeb'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/04-outreach-motoru-telefon-ve-yuzyuze.md', '§4',
   'C.4 Motora girmeyen ama kalması gereken çerçeve cümleleri', 'Bunlar duruş/motivasyon cümleleridir; karar kuralı üretmezler ama disiplini taşırlar:
- *"This is not a trick system, it''s a discipline system."* — *[vcmFfhSS]*
- *"Clear people are rare. Clear people feel dangerous. Clear people are remembered."* — *[vcmFfhSS]*
- *"Gatekeepers are never the ones who actually block the deals. Emotional reps do."* — *[iwjKELDM]*
- *"Most people stay too long because they fear missing out. Operators leave early to protect signal."* — *[Wav85lYz]*
- *"Performers enjoy the conversation, professionals evaluate its structure."* — *[KHccVnvM]*', 'text', 'outreach', '4',
   0, 160, '9aa6d6d26a5ce201eca5d963112074155814d9df09909587d787627770cc6653'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/04-outreach-motoru-telefon-ve-yuzyuze.md', '§5',
   'C.5 Transkript kalitesi notları', '- Her iki dosyada da otomatik yazıya dökme artıkları var (tekrarlanan/yarım cümleler: *"because if you are just relying on someone else''s conviction..."* *[KHccVnvM]*, *"you cannot exit hoping for. But you cannot exit hoping for that effect."* *[l2bjY4XE]*, *"delivered one, deliver one structured statement"* *[Grelm14K]*). Birebir alıntılar **düzeltilmeden** korunmuştur; anlam bozulmadığı için kural üretimi etkilenmemiştir.
- *[nsjmc0R0]*''de bir cümle ters yazılmış görünüyor: *"Instability is what people subconsciously respect and follow."* — dersin tüm geri kalanı (containment > performance) **stability**''yi savunuyor. Motor **stability** okumasını almıştır `[HİPOTEZ]`.', 'text', 'outreach', '5',
   0, 189, 'add09da9c5dc635a09bd74452539bd971ad0c514764f69e96ca15dfbaa67d554'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/05-cerceve-motoru.md', '§0',
   '0. BU MOTOR NE ZAMAN ÇALIŞIR', 'Aşağıdakilerden **herhangi biri** doğruysa motoru baştan çalıştır.

| # | Tetikleyici durum | Nereye git |
|---|---|---|
| 0.1 | Yeni bir AI aracı/modeli çıktı, "bunu satabilir miyim" diye düşünüyorsun | **Bölüm 4** (Sistem vs Araç testi) → sonra **Bölüm 2** |
| 0.2 | Ne satacağına karar veremiyorsun, seçenekler arasında geziniyorsun | **Bölüm 2** (döngü okuma) — satılacak şey döngüden çıkar, tercihten değil |
| 0.3 | Teklifin/prototipin işe yaramıyor, pazar soğuk | **Bölüm 2.4** — yanlış aşamadaki bir döngüye satıyor olabilirsin |
| 0.4 | "Tam sistemi kurayım da öyle satayım" diye düşünüyorsun | **Bölüm 3** (Kalibrasyon) — bu bir hata sinyalidir |
| 0.5 | Elinde çalışan bir otomasyon var ama alıcı yok | **Bölüm 4** + **Bölüm 1.3** |
| 0.6 | Pazar değişti, eski işin tutmuyor, sıfırdan başlamak zorunda hissediyorsun | **Bölüm 5** (önceki döngüler kasası) — sıfırdan başlamak zorunda değilsin |
| 0.7 | Kanıt/referans yok, teklif motoru §2.6''da tıkandın | **Bölüm 5.2** — geçmiş döngü işi meşru kanıttır |
| 0.8 | Piyasada "altın çağ / devrim / geleceğin işi" dili duyuyorsun | **Bölüm 2.3** — bu bir aşama sinyalidir, bir davet değil |
| 0.9 | Bir haftadır/bir aydır kampüse, pazara, kaynaklara bakmadın | **Bölüm 1.4** (bozunma merdiveni) |

**Motorun tek çıkış ürünü** — bu motoru çalıştırdıktan sonra elinde şunlar olmalı:
1. Şu anki döngünün **hangi aşamada** olduğuna dair yazılı bir tespit + dayandığı sinyaller,
2. Alıcının **kendi kelimeleriyle** kurduğu talep cümlesi (`<ALICI CÜMLESİ>`),
3. Satacağın şeyin **araç değil sistem** olduğuna dair geçilmiş bir test.

Bu üçü yoksa motor bitmemiştir; teklif motoruna geçme.

---', 'procedure', 'frame', '0',
   0, 457, '3a31c2eb27054e1a30693e2ce36fbd193aaacfc687feadb92de773a2558656d0'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/05-cerceve-motoru.md', '§1.1',
   '1.1 TANIM — "compressed intelligence on demand" [KANIT] · ders: KSM5bWrT What Is AI?', 'Ders tanımı **eleyerek** kuruyor. Önce ne olmadığı:
> "AI is not ChatGPT, AI is not Prompts, AI is not software. AI is compressed intelligence on demand."

Sonra ne olduğu:
> "It''s the ability to take judgments, pattern recognition and decision making, things that once required experience and deploy them instantly, repeatedly, at scale."

**Bu tanım hangi kararı değiştirir:** Ürünün bir *yazılım* değil, bir *yargı yerleştirme* işidir. Dolayısıyla satarken sorulacak soru "hangi aracı kuralım" değil, **"bu işletmede daha önce deneyim gerektiren hangi yargı, artık anında ve tekrarlanabilir şekilde yerleştirilebilir?"**

**Yargı testi — her fırsatta çalıştır `[HİPOTEZ]` (tanımdan türetilmiş):**
```
İşletmede bir karar/değerlendirme var mı ki:
  (a) bugün deneyimli bir insan tarafından veriliyor,
  (b) tekrarlanıyor,
  (c) ölçeklenmesi gerekiyor?
Üçü birden EVET → burada AI''ın yerleştirilecek bir yeri var.
Biri bile HAYIR → burada satılacak bir yargı yok, başka noktaya bak.
```', 'procedure', 'frame', '1.1',
   0, 275, 'ee8cb141e49973339b4bd3bc16eb505f680b3ed56fb27d7186fb40d002956621'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/05-cerceve-motoru.md', '§1.2',
   '1.2 PARADOKS ve KÖK NEDEN [KANIT] · ders: KSM5bWrT What Is AI?', '> "AI is everywhere. Everyone is talking about it. Almost nobody is making real money from it. Why? Because most people are consuming the hype, not capitalizing on it."

Ders üç tüketim davranışını sayıyor: video izlemek, prompt biriktirmek, araç tartışmak.
> "They watch AI videos, they collect prompts, they debate tools. But nothing in their life actually changes because tools don''t create wealth, systems do."

**Kural (davranış yasağı):** Bir gün içinde yaptığın AI aktivitesi bu üç kategoriden birine giriyorsa (izleme / biriktirme / tartışma), o gün **çıktı üretmedin**. Bölüm 1.4''teki bozunma merdiveni bu boşluğu cezalandırır.', 'text', 'frame', '1.2',
   0, 177, '6422b830ce3f54e798abb0807a4e91d018196d097c346338e308cf80d2a00a85'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/05-cerceve-motoru.md', '§1.3',
   '1.3 AI OTOMASYONUN İŞ TANIMI — üç noktalı tarama + bir kapı [KANIT] · ders: KSM5bWrT What Is AI?', '> "AI automation is not about tools. It''s about turning intelligence into leverage. It means identifying where time is being wasted, where money is leaking, where decisions are slowing growth, and installing AI inside systems that already touch revenue."

**Bu cümle iki ayrı çalıştırılabilir parça içeriyor:**

**(a) ÜÇ NOKTALI TARAMA — bir işletmeye baktığında aradığın üç şey:**

| # | Aranan | Alıcıda görünen hâli |
|---|---|---|
| 1 | **Zaman israfı** — "where time is being wasted" | tekrarlanan manuel iş, bekleme, elden ele devir |
| 2 | **Para sızıntısı** — "where money is leaking" | cevaplanmayan lead, kaçan fırsat, boşa giden harcama |
| 3 | **Kararların büyümeyi yavaşlatması** — "where decisions are slowing growth" | onay kuyrukları, "patrona sorayım", karar gecikmesi |

**(b) GELİR KAPISI — üçünü bulman yetmez `[KANIT]`:**
> "installing AI inside systems that already touch revenue"

**Kural:** Bulduğun israf/sızıntı/yavaşlık noktası **gelire dokunan bir sistemin içinde değilse, orası satış noktası değildir.** İç verimlilik iyileştirmesi gelire dokunmuyorsa bütçe bulmakta zorlanırsın. Bu, teklif motoru §2.1''deki "bütçeyi kontrol eden kişi" şartının yukarı akıştaki karşılığıdır.', 'gate', 'frame', '1.3',
   1, 335, '423b7f218ba9e3684af4fc08384c316923259aa8bf7e1161174b4eaa66c8172a'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/05-cerceve-motoru.md', '§1.4',
   '1.4 DARBOĞAZ NEREDE — kaynak dağıtım kuralı [KANIT] · ders: KSM5bWrT What Is AI?', '> "The biggest bottleneck in AI right now is not building systems, it''s selling them. Almost nobody knows how to sell AI. They don''t know how to position it, explain it, price it, attach it to outcomes business actually care about."

> "In actual reality, this is a sales campus. AI automation is the product, but sales is the skill that makes it real."

> "automation without monetization is a hobby. And hobbies don''t create wealth."

**Kaynak dağıtım kuralı `[HİPOTEZ]` (darboğaz ifadesinden türetilmiş):** Zamanının çoğunu inşaya ayırıyorsan, **darboğaz olmayan yeri optimize ediyorsun.** Ders inşayı değil satışı darboğaz ilan ediyor. Ölçüm: bu hafta kaç saat inşa, kaç saat konumlandırma/anlatma/fiyatlama/outreach?

**Not `[KANIT]`:** Eğitmenin kendi beyanı — sıfırdan aylık **$30.000**''a ölçeklediği birden fazla AI otomasyon ajansı, sonra bunları işe aldığı CTO''lara satması, onların **$100.000+**''a ölçeklemesi. **Bunlar eşik değil, beyandır.** Kendi hedefin olarak kullanma.', 'text', 'frame', '1.4',
   1, 274, 'bd2ef57ee7c99e9b437d2747e294f0f36e4ea7498e5afcb625859a8b3a5aef23'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/05-cerceve-motoru.md', '§1.5',
   '1.5 ZENGİNLİK KAYMASI DESENİ — dört aşama [KANIT] · ders: KSM5bWrT What Is AI?', '> "every major wealth shift follows the same pattern. Confusion, hype, saturation. Then a small group quietly wins."

Kayma sırası: **karışıklık → hype → doygunluk → küçük bir grup sessizce kazanır.**

Kayıt anındaki konum tespiti `[KANIT]`:
> "Right now, the Internet is stuck in hype."

⚠️ **Bu tespit kayıt tarihine aittir, kalıcı bir gerçek değildir.** Bölüm 2''deki tespit prosedürünü kendin çalıştır.

**Not — bu dört aşamalı desen, Bölüm 2.2''deki beş fazlı dalga yapısıyla aynı şey değildir.** İkisi farklı derslerden gelir ve ders ikisini birbirine bağlamaz. İkisini birleştirme; ayrı ayrı kullan (bkz. Bölüm 7.3).', 'procedure', 'frame', '1.5',
   1, 173, 'f63079c9b45cc9e00add44d223bc1604d5e9a748a74d8bdc9d52298559c6affb'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/05-cerceve-motoru.md', '§1.6',
   '1.6 ÇAĞIN ÖDÜLLENDİRDİĞİ ŞEY — hangi beceriye yatırım yapılır [KANIT] · ders: jUDHfjHo The AI Takeover', '> "Every era has one skill that decides who rises and who fades out. The industrial era rewarded machinery. The Internet era rewarded distribution. The attention era rewarded visibility. This era rewards automation of intelligence. Everything else is downstream."

| Çağ | Ödüllendirdiği | Bugün ne demek |
|---|---|---|
| Sanayi | makine | — |
| İnternet | dağıtım | — |
| Dikkat | görünürlük | içerik/takipçi mantığı **downstream**''dir |
| **Bu çağ** | **zekânın otomasyonu** | yatırım buraya yapılır |

**Kural:** Görünürlük (takipçi, içerik, kişisel marka) bu çerçevede **downstream** kabul edilir — yani otomasyon becerisinin arkasından gelir, önünden değil. Bu, outreach motorunun (§03) neden içerik değil doğrudan temas üzerine kurulu olduğunu açıklar.', 'procedure', 'frame', '1.6',
   0, 211, '9835b8cd2ae920255f0fbfdeef00b9a06b0b00133772b4383f30e9eb6775904d'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/05-cerceve-motoru.md', '§1.7',
   '1.7 YER DEĞİŞTİRME KURALI — kim ikame edilir [KANIT] · ders: jUDHfjHo The AI Takeover', '> "AI does not replace humans. It replaces people who don''t control systems."

> "society quietly splits into two groups. People who deploy intelligence and people who compete with it."

**Konumlandırma testi (kendine ve alıcına uygula) `[HİPOTEZ]`:**
```
Bu kişi/rol bir sistemi KONTROL mü ediyor, yoksa sistemle YARIŞIYOR mu?
  Kontrol ediyor → dağıtan taraf
  Yarışıyor      → ikame edilen taraf
```', 'procedure', 'frame', '1.7',
   0, 112, '993c65ff81b785ab1dbb8b6e61cd26ce059dc2ff50077d60ba714e4c2332e514');

insert into skill_chunks (version_id, doc, section, heading, body, kind, engine, step, evidence_count, token_estimate, sha256)
values ((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/05-cerceve-motoru.md', '§1.8',
   '1.8 ESKİMİŞLİK İŞARETLERİ — ⭐ üç satış giriş noktası [KANIT] · ders: jUDHfjHo The AI Takeover', '> "Anything built on repetition, delay or manual decision making is already obsolete. It just hasn''t been announced yet."

**Üç işaret — bunlar aynı zamanda hedef tarama filtresidir:**

| İşaret | Ne aranır | Teklif motoruna bağlantı |
|---|---|---|
| **Repetition** (tekrar) | aynı işin gün içinde tekrar tekrar elle yapılması | §2.2 *Time* maliyeti |
| **Delay** (gecikme) | cevabın/işlemin beklemesi | §2.2 *Money* maliyeti (kaçan lead) |
| **Manual decision making** (elle karar) | rutin kararın insana bağlı olması | §2.2 *Risk* maliyeti (tutarsızlık, hata) |

**⭐ ÜÇ CÜMLELİK TEŞHİS KALIBI — birebir ezberle `[KANIT]`:**
> "The people who can say this is slow. This is leaking money. This should not require a human."

Türkçesi ve kullanımı: bir işletmeye bakarken tek tek şu üç cümleyi kurmayı dene —
1. **"Bu yavaş."**
2. **"Burası para sızdırıyor."**
3. **"Bunun insan gerektirmemesi lazım."**

Üçünden **hiçbirini** o işletme için kuramıyorsan, orada teklif yok. Kurabildiğin cümle, teklifin acı ifadesinin ham hâlidir → teklif motoru §2.2''ye taşı.

**Neden bu üç cümle güçlü `[KANIT]`:**
> "The future will not belong to the hardest workers. It will belong to the people who can walk into chaos and install order."', 'procedure', 'frame', '1.8',
   2, 341, 'ee50cbff1172bf2f692e7519125b77f62583178dabcf53a6ef51e41c24e59c33'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/05-cerceve-motoru.md', '§1.9',
   '1.9 META BECERİ ve BAĞIMLILIK [KANIT] · ders: jUDHfjHo The AI Takeover', '> "AI automation is a Meta skill. It strengthens businesses. Sales, content, operation agencies, e commerce, decision making. Every other campus benefits from this one. And everyone who ignores it eventually becomes dependent on someone who didn''t."

**Satış argümanı olarak kullanımı `[HİPOTEZ]`:** Alıcının bugün "bize lazım değil" demesi, yarın bunu yapan birine bağımlı olmasını engellemez. Ancak **bu argümanı korku dili olarak kullanma** — Bölüm 2.6''daki kural gereği belirsizlik döneminde satılan şey korku değil, düzendir.', 'text', 'frame', '1.9',
   0, 148, '8d62fd68aea684949947e78928331ec800a663ea88d07a97c418b3ac7720af88'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/05-cerceve-motoru.md', '§1.10',
   '1.10 NETLİK BEKLEME YASAĞI [KANIT] · ders: jUDHfjHo The AI Takeover', '> "Most people are still preparing for the old world. They''re learning surface skills, polishing resumes, chasing crowded markets, waiting for clarity. Clarity never comes. Leverage does."

**Kural:** "Daha net olsun, sonra hareket ederim" bir plan değil, bir erteleme biçimidir. Ders netliğin gelmeyeceğini açıkça söylüyor. Karşılığı Bölüm 3.5''teki "sıradaki doğru dönüşü yap" kuralıdır.

**Gözlem sinyali `[KANIT]`:** İşletmeler bunu konuşmuyor, sessizce kuruyor.
> "Businesses aren''t talking about this. They''re installing it quietly, internally, system by system."

**Bu bir araştırma kuralıdır:** Bir sektörde AI adoption''ı ölçerken **açıklamalara/duyurulara bakma** — bunlar gecikmeli göstergedir. Bölüm 2.5''teki sinyallere bak.

---', 'procedure', 'frame', '1.10',
   1, 206, 'af1f3d459ede8e3381c014351d51e3dab646ef900b984ee4486584902cca7489'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/05-cerceve-motoru.md', '§2',
   '2. FARKINDALIK DÖNGÜSÜ (AI Awareness Cycle) — ⭐ nedir, nasıl okunur', '> **Bu bölüm kampüsün merkezî kavramıdır.** Diğer her şey — ne inşa edeceğin, kime satacağın, hangi prototipi kuracağın — buradan çıkar.', 'text', 'frame', '2',
   0, 38, '83ce7c87a62be16b76a4ecc060eb79cf7c115c4d9611e8f22378cb590db06870'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/05-cerceve-motoru.md', '§2.1',
   '2.1 DALGA MODELİ — doğrusal değil dalgalı [KANIT] · ders: MZbTqB9x AI Awareness', '> "Most people believe emerging markets grow in a straight line. They imagine a clean, predictable trajectory. Slow adoption, steady growth, eventual maturity. That belief is the reason they are always late."

> "emerging markets don''t grow in lines. They grow in waves. Up, down, up, down."

> "From far away, every emerging market looks linear. If you zoom out enough, the curve doesn''t trend upward. That illusion is dangerous, because when you zoom in where decisions are actually made, the line collapses into waveforms."

⚠️ **Transkript anomalisi:** "the curve doesn''t trend upward" cümlesi bağlamla çelişiyor gibi görünüyor (uzaktan bakınca yukarı trend *görünmesi* beklenirdi). Birebir korundu; **bu cümle üzerine kural kurma.** Kurala esas olan kısım nettir: *uzaktan doğrusal görünür, kararların verildiği yere yakınlaşınca dalgaya dönüşür.*

**Çalıştırılabilir hâli `[KANIT]`:**
> "Each wave represents a temporary imbalance in attention, in understanding, in capability, in leverage. And each imbalance creates a window. Windows don''t last. They move."

**Kural:** Dalga = **geçici dengesizlik** = **pencere**. Pencere kalıcı değildir. Dolayısıyla bir döngüye girerken sorulacak soru "bu kalıcı mı?" değil, **"pencere ne kadar açık ve ben neredeyim?"**', 'text', 'frame', '2.1',
   1, 352, 'e9fc24408821222b31b6f986874d752e5d9e526c46a9cd43c9c164eaaf16b4cb'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/05-cerceve-motoru.md', '§2.2',
   '2.2 DÖNGÜNÜN BEŞ FAZI [KANIT] · ders: HtOZxJJZ What Is The Current AI Awareness Cycle', '> "every wave follows the same structure innovation hype confusion clarity adoption whatever words you want to use to describe it it''s that up and down motion"

```
1 INNOVATION → 2 HYPE → 3 CONFUSION → 4 CLARITY → 5 ADOPTION
```

Kayıt anındaki konum tespiti `[KANIT]`:
> "we are between clarity and adoption"

⚠️ **Bu konum kayıt tarihine aittir.** Bugünkü konumu Bölüm 2.5''teki sinyallerle kendin tespit et.', 'procedure', 'frame', '2.2',
   1, 114, '4728ac2b1e9b0d6684f45206332a3472ca8725838a3432f65ff10cfb9b4d0fa2'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/05-cerceve-motoru.md', '§2.3',
   '2.3 ⭐ DÖNGÜ TANIMI — üç yanlış gösterge, bir doğru gösterge [KANIT] · ders: HtOZxJJZ What Is The Current AI Awareness Cycle', '> "An AI awareness cycle isn''t what developers are excited about, what Twitter is hyping about, or what engineers are building. It''s the moment when business owners finally realize this effect my revenue now."

**Bu tek cümle bir ölçüm aletidir. Dört göstergeyi ayır:**

| Gösterge | Ne söyler | Karar |
|---|---|---|
| ❌ Geliştiriciler heyecanlı | döngü **değil** | görmezden gel |
| ❌ Twitter/X hype yapıyor | döngü **değil** | görmezden gel |
| ❌ Mühendisler inşa ediyor | döngü **değil** | görmezden gel |
| ✅ **İşletme sahibi bunun kendi gelirini etkilediğini fark etti** | **döngü budur** | buraya konumlan |

**Kural:** Teknoloji medyası, geliştirici topluluğu ve ürün lansmanları **döngü göstergesi değildir.** Tek geçerli gösterge, **bütçesi olan kişinin kendi gelir cümlesini kurmasıdır.**', 'procedure', 'frame', '2.3',
   0, 222, 'df198b092aff42d782f5001a7e8235e0e40f1054cae652aa3adac398be2a326e'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/05-cerceve-motoru.md', '§2.4',
   '2.4 ⭐ ALGI EŞİĞİ — iki birebir cümle [KANIT] · ders: HtOZxJJZ What Is The Current AI Awareness Cycle', '> "most of you might think that these cycles are about innovation. They''re not. They''re about perception shifts. Markets move when perception changes from that''s interesting to we can''t ignore this anymore."

**İki cümle bir eşiktir. Sahada dinlediğin şey budur:**

| Duyduğun | Aşama | Ne yapılır |
|---|---|---|
| **"That''s interesting"** — *"ilginçmiş", "güzel fikir", "bakarız"* | eşik **geçilmemiş** | Bu pazara satış yapılmaz. Erken geldin. Bekle ya da başka acıya geç. |
| **"We can''t ignore this anymore"** — *"artık kaçınamayız", "geride kalıyoruz", "bir şey yapmamız lazım"* | eşik **geçilmiş** | Konumlan, prototip kur, teklif motorunu çalıştır. |

**Kural:** "İlginç" cevabı bir ilgi sinyali değil, **erken gelme sinyalidir.** Bu, karar görüşmesi motorundaki (§02) sahte ilerleme sinyalleriyle aynı ailedendir: ilgi ≠ ilerleme.', 'procedure', 'frame', '2.4',
   0, 234, '90937ddb993f91b9848ffe18b71288ae67afed03ae96adfdf134ccc9e6cf1efc'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/05-cerceve-motoru.md', '§2.5',
   '2.5 ⭐ DÖRT TETİKLEYİCİ — yeni bir dalga nasıl tespit edilir [KANIT] · ders: MZbTqB9x AI Awareness', '> "Waves are not random. They are triggered. A wave forms when something enters the ecosystem that changes leverage. That trigger is usually one of four things."

| # | Tetikleyici | Dersin tanımı `[KANIT]` | Gözlemlenebilir gösterge `[HİPOTEZ]` |
|---|---|---|---|
| 1 | **Capability** (yetenek) | "something that becomes genuinely more powerful" | daha önce yapılamayan bir iş artık yapılabiliyor |
| 2 | **Access** (erişim) | "something that becomes cheaper, easier or simpler" | fiyat düştü / eşik kalktı / teknik bilgi gereksinimi azaldı |
| 3 | **Distribution** (dağıtım) | "something spreads faster than comprehended" | kullanım, anlayıştan hızlı yayılıyor — herkes kullanıyor, kimse tam anlamıyor |
| 4 | **Narrative** (anlatı) | "The story becomes simple enough for the crowd to repeat" | tek cümlelik, tekrarlanabilir bir hikâye oluştu |

> "When one of these appear, attention spikes. That spike is the upwave."

**⭐ TETİKLEYİCİ TARAMASI — çalıştırılabilir prosedür:**
```
Aylık olarak dört soruyu sor. Cevabı EVET olan her tetikleyiciyi tarihiyle yaz.

1. YETENEK  : Geçen aya göre yapılamayan neyi artık yapabiliyoruz?
2. ERİŞİM   : Neyin fiyatı/eşiği/zorluğu belirgin şekilde düştü?
3. DAĞITIM  : Ne, anlaşılmasından daha hızlı yayılıyor?
4. ANLATI   : Kalabalığın tekrarladığı yeni tek cümlelik hikâye ne?

En az bir EVET → yeni bir dalga oluşuyor olabilir.
Şimdi 2.3''ü çalıştır: işletme sahibi bunu KENDİ GELİRİNE bağladı mı?
   HAYIR → dalga henüz döngü değil. İzle, satma.
   EVET  → döngü. 2.6''ya geç.
```', 'procedure', 'frame', '2.5',
   1, 424, '9472bfeb35f2eda3c9302ee7dfae4c632cdbbcda6b2bd3a0edf65b1b2a166556'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/05-cerceve-motoru.md', '§2.6',
   '2.6 HYPE DİLİ BİR AŞAMA SİNYALİDİR [KANIT] · ders: MZbTqB9x AI Awareness', '> "The Internet calls this movement the future. The gold rush, the takeover. They aren''t wrong. They are just early and unprepared."

**Kural:** "Gelecek", "altın çağı", "devrim", "ele geçiriyor" dilini duyduğunda bu **yanlış bilgi değil, erken bilgidir.** Ders bu dili kullananların haksız değil, **erken ve hazırlıksız** olduğunu söylüyor.

**Karar:** Bu dili duyduğunda ne heyecanlan ne reddet — **konumunu sor.** Dilin kendisi dikkat sıçramasının (upwave) göstergesidir; henüz alıcı gelir cümlesi kurmuş olmayabilir (2.3).', 'text', 'frame', '2.6',
   0, 147, 'a591c02daa1138b1612be85d131b92376c6dccc9daf7cbf62783f25ce0a0ed92'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/05-cerceve-motoru.md', '§2.7',
   '2.7 ⭐ DÖRT ADIMLI İŞ TANIMI — dalga karşısında ne yapılır [KANIT] · ders: MZbTqB9x AI Awareness', '> "make sure you recognize the next trigger, understand what it changes, know how to deploy it, and move while others are still confused."

```
1. TETİKLEYİCİYİ TANI      → Bölüm 2.5 taraması
2. NEYİ DEĞİŞTİRDİĞİNİ ANLA → hangi kaldıraç yer değiştirdi
3. NASIL KURULACAĞINI BİL   → §06 Prototip motoru
4. DİĞERLERİ HÂLÂ KAFASI KARIŞIKKEN HAREKET ET → confusion fazı (2.2/faz 3) senin çalışma penceren
```

**Kural:** Hareket anı **netlik fazı değil, karışıklık fazıdır.** Netlik geldiğinde pencere daralmıştır. Bu, Bölüm 1.10''daki "netlik beklenmez" kuralının döngüdeki karşılığıdır.', 'procedure', 'frame', '2.7',
   0, 162, '74eecb23d54129b020977e10fe3cd2d638b934ca78a5a38f24a185718f8af0fd'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/05-cerceve-motoru.md', '§2.8',
   '2.8 DÖNGÜLER PSİKOLOJİKTİR — belirsizlikte ne satılır [KANIT] · ders: MZbTqB9x AI Awareness', '> "the world is entering a permanent state of uncertainty. AI accelerates pressure on jobs, businesses, relevance, even on identity. And when uncertainty rises, humans don''t look for tools. What they look for is certainty. They look for leadership systems, signals, timing."

> "waves are psychological events, not just technological ones"

**⭐ SATIŞ KURALI `[KANIT]`:**
> "the people who can sell during uncertainty win not by pushing tools, but by offering clarity, order and outcomes."

Belirsizlikte satılan üç şey: **netlik · düzen · sonuç.** Satılmayan: araç.

Bu kural, teklif motoru §1.1''deki dil kuralıyla aynı yere çıkar: alıcının önünde araç dili kullanılmaz. Fark: orada gerekçe "kafa karışıklığı satışı öldürür", burada gerekçe "belirsizlikte insan araç değil kesinlik arar."', 'text', 'frame', '2.8',
   1, 219, 'b192303672010208e7dd2fdee68535e66423f58a121e947b7bfb4460cf4bdd1f'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/05-cerceve-motoru.md', '§2.9',
   '2.9 ⭐ PARA AKIŞ YASASI — bir döngüde ne satılır [KANIT] · ders: HtOZxJJZ What Is The Current AI Awareness Cycle', '> "I''ve seen this pattern in every emerging market. Money never flows first to the deepest tech or the smartest tools, the most advanced systems. It flows to the clearest outcome, the easiest win, the most obvious upgrade."

**Seçim testi — bir döngüde ne satacağına karar verirken üç kriter, üçü birden:**

| Kriter | Soru | Reddetme sinyali |
|---|---|---|
| **Clearest outcome** (en net sonuç) | Alıcı sonucu tek cümlede tekrar edebiliyor mu? | Açıklaman gerekiyorsa net değil |
| **Easiest win** (en kolay kazanç) | Kurulum ve ilk sonuç arasındaki mesafe kısa mı? | Uzun kurulum gerekiyorsa değil |
| **Most obvious upgrade** (en bariz yükseltme) | "Öncesi/sonrası" bakışta ayırt ediliyor mu? | Fark ancak ölçümle görülüyorsa değil |

**Kural:** Teknik derinlik bir satış avantajı **değildir.** En derin çözümü değil, en bariz yükseltmeyi sat. Derinlik teslimatta işine yarar, satışta değil.

**Kayıt anındaki uygulanmış hâli `[KANIT]`:**
> "Right now that upgrade is my website looks sharper, converts better and feels modern. Every business understands that. Every owner feels that and every operator [can] sell that."', 'procedure', 'frame', '2.9',
   1, 313, 'fe27c667fa91371318d42820780a6d9b7ca5ef2a2c0f77c664468c93cabfea2e'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/05-cerceve-motoru.md', '§2.10',
   '2.10 ⭐ ALICININ KENDİ CÜMLESİ — döngü teknolojiyle değil dille tespit edilir [KANIT] · ders: HtOZxJJZ What Is The Current AI Awareness Cycle', '> "Right now, businesses feel pressure to modernize, pressure to convert better, pressure to look credible and pressure to keep up. They don''t say we need AI. They say we need a better website. That''s how awareness shows up in the real world."

**⭐ BU MOTORUN EN ÖNEMLİ TEK KURALI:**
```
Döngüyü ARACIN adıyla değil, ALICININ CÜMLESİYLE tanımla.

  Alıcı "AI lazım" demez.
  Alıcı kendi diliyle bir eksiklik söyler.

  <ALICI CÜMLESİ> = alıcının kendi kelimeleriyle kurduğu talep
```

**Prosedür:** Hedef dikeyinden 5–10 işletme sahibinin son 90 günde ne dediğini topla (görüşme, yorum, ilan, sosyal paylaşım). Ortak talep cümlesini yaz. **O cümle döngünün sahadaki adıdır.** Teklif motoru §2.2 ve outreach Variable Y bu cümleden beslenir.

⚠️ **"Daha iyi bir web sitesi lazım" cümlesi KAYIT ANININ döngüsüdür, kalıcı bir kural değildir.** Ders bunu örnek olarak veriyor. Kendi tespitini yap.', 'procedure', 'frame', '2.10',
   0, 248, 'b2d05108efe9cc66ec14a52a2cb574ceb957f102873097ea1238b35cde602424'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/05-cerceve-motoru.md', '§2.11',
   '2.11 KAYIT ANINDAKİ DÖNGÜ — dört teknik kuvvet [KANIT] · ders: HtOZxJJZ What Is The Current AI Awareness Cycle', 'Ders o anki döngüyü (**web siteleri**) dört teknik kuvvetle gerekçelendiriyor. **Bu bölüm zaman damgalıdır**; kural olarak değil, **bir döngü gerekçelendirmesinin nasıl yapıldığına dair örnek olarak** kullan.

| # | Kuvvet | Dersin ifadesi `[KANIT]` |
|---|---|---|
| 1 | **AI destekli arama trafiği değiştiriyor** | "search is no longer just links it''s answers… fewer random clicks, fewer casual visitors" → "the website is no longer a place people browse, it''s a place people decide" → "the website now has one job, convert trust into action" |
| 2 | **AEO''nun yükselişi** (answer engine optimization) | "It''s not just SEO anymore. It''s structured pages, clean FAQs, authority signals, proof blocks, clarity over cleverness" → "if AI is answering questions for customers my website needs to be a place AI points to. That''s not marketing fluff that''s distribution logic" |
| 3 | **Landing page ekonomisi** | "one page per offer, one page per audience, one page per campaign, one page per channel" → "businesses now need website systems not websites" → "that creates demand not for designers but for operators who can build conversion infrastructures" |
| 4 | **Platformlar pazarı eğitiyor** | Wix, Webflow, Framer, Shopify AI site kurmayı yaygınlaştırıyor → "that''s not a tech trend that''s market conditioning. Business owners now think AI websites are normal, which changes expectations and expectations changes spending" |

**Genellenebilir kısım `[HİPOTEZ]`:** Bir döngüyü gerekçelendirirken dört soru sor — (1) trafik/talep akışı değişti mi? (2) kalite standardı değişti mi? (3) birim ekonomi değişti mi (tek üründen çok üruna)? (4) büyük platformlar pazarı bu yönde koşullandırıyor mu?

**Kuvvet 4''ün kendisi bir kural içeriyor `[KANIT]`:** "expectations changes spending" — beklenti değişimi harcama değişiminden **önce** gelir. Beklenti değişimini yakala, harcamayı bekleme.', 'procedure', 'frame', '2.11',
   2, 523, '52bc44cd7956deb866940ad2da0a0a4814a086e8de95f27aa4209575679af1fa'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/05-cerceve-motoru.md', '§2.12',
   '2.12 DÖNGÜNÜN STRATEJİK ANLAMI [KANIT] · ders: HtOZxJJZ', '> "AI hasn''t changed how websites are built. It''s changed what websites are responsible for."

**Genellenebilir kural `[HİPOTEZ]`:** Bir döngüde değişen genellikle **bir şeyin nasıl yapıldığı değil, neyden sorumlu tutulduğudur.** "X nasıl yapılıyor" sorusu değil, **"X artık neyden sorumlu?"** sorusu döngüyü açar.

> "the website is where AI becomes visible. And visible value is what sells."

**Kural:** Döngüde satılacak nokta, **AI''ın görünür hâle geldiği yerdir.** Görünmeyen değer satılmaz. Bu, prototip motorunun (§06) neden var olduğunun gerekçesidir.', 'text', 'frame', '2.12',
   0, 156, '722882c1497f85c79aa41899acaa3498c8c0a86e7df1bc799c193eb0d2688614'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/05-cerceve-motoru.md', '§2.13',
   '2.13 DÖNGÜYE HİZALI PROTOTİP [KANIT] · ders: HtOZxJJZ', '> "you are going to build cycle aligned prototypes not random demos not shiny toys prototypes that show how websites become conversion systems, how AI enables that role, how fast the business can move with the right operator. These prototypes become your outreach assets, your sales leverage, your credibility engine."

**Kural:** Prototip üç şeyi göstermelidir — (1) X''in yeni sorumluluğunu nasıl üstlendiği, (2) AI''ın bu rolü nasıl mümkün kıldığı, (3) **doğru operatörle işletmenin ne kadar hızlı hareket edebildiği.** Üçüncüsü genellikle atlanır ve satışın en güçlü parçasıdır.

Prototipin üç işlevi: **outreach varlığı · satış kaldıracı · güvenilirlik motoru.**

---', 'text', 'frame', '2.13',
   0, 187, 'a9297d39f38b1ad20fc3b124c0cecf6beec0a5ea374e922ac69554654a7d7c9e'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/05-cerceve-motoru.md', '§3.1',
   '3.1 ÖN ŞART KAPISI — iki varlık [KANIT] · ders: xcjCJlOG Calibration', '> "Right now, you have two powerful assets. Number one, a fully functional lean mean lead machine. A system that can produce as many leads as you need inside your niche. Number two, a clear understanding of the current AI awareness cycle… and why the market is waking up to them right now."

**Kapı:** Bu iki varlık yoksa prototip aşamasına geçilmez.
- Varlık 1 yoksa → **§07 Lead Finder motoru**
- Varlık 2 yoksa → **bu dosyanın Bölüm 2''si**', 'gate', 'frame', '3.1',
   0, 123, 'b0260cc9f6f17c81c9ede6ca8efe718cec2454ebf6a297511ccebe1db090d664'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/05-cerceve-motoru.md', '§3.2',
   '3.2 ⭐ KALİBRASYON — ne YAPMAYACAĞIN [KANIT] · ders: xcjCJlOG Calibration', '> "you are not about to build full systems, create perfect solutions or over-engineer workflows [and] disappear into more months of development. You are about to do something much smarter. You''re going to build prototypes."

**Üç yasak:** tam sistem kurmak · mükemmel çözüm üretmek · workflow''u aşırı mühendislemek.', 'gate', 'frame', '3.2',
   0, 88, '9abe31b7f89fa7261aba515fe909e48b9b5e0fa3f48e3ec66b1da37cc02165f4'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/05-cerceve-motoru.md', '§3.3',
   '3.3 ⭐ PROTOTİP TANIMI — pozitif ve negatif [KANIT] · ders: xcjCJlOG Calibration', '> "It''s a fast functional demo that provides [proves] what is possible. That''s it. Its job is not perfection. Its job is clarity."

> "a prototype is not a finished product or a production grade system or not even a solution."

| Prototip **odur** | Prototip **değildir** |
|---|---|
| hızlı, çalışan demo | bitmiş ürün |
| mümkün olanı gösteren | üretim seviyesi sistem |
| işi **netlik** olan | çözümün kendisi |

**Kabul kriteri:** Prototipe bakan biri "bu mümkünmüş" diyorsa geçti. "Bu hazırmış, kullanmaya başlayalım" diyorsa **çok ileri gitmişsin** — hız kaybettin, kapsam sızdırdın.', 'procedure', 'frame', '3.3',
   0, 164, '05ebc86de72e95933760addc6d732a400135b6b1845563878806723f6a7c538d'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/05-cerceve-motoru.md', '§3.4',
   '3.4 ÜÇ ADIMLI AKIŞ [KANIT] · ders: xcjCJlOG Calibration', '```
1. Makine sana gerçek işletmeleri getirir            (§07)
2. Mevcut döngüye hizalı basit bir prototip kurarsın  (§06)
3. Outreach''te o prototipi demo olarak kullanırsın    (§03/§04)
```

**⭐ ÇERÇEVELEME KURALI — birebir cümle kalıbı `[KANIT]`:**
> "Not as here is everything I built for you, but as here is what is possible for you."

| ❌ Yanlış çerçeve | ✅ Doğru çerçeve |
|---|---|
| "İşte size yaptığım her şey" | **"İşte sizin için mümkün olan"** |

> "That''s the difference between selling an idea and showing a future."

**Neden önemli `[HİPOTEZ]`:** "Size yaptım" çerçevesi, karşılıksız emek yaratır ve alıcıyı borçlu/rahatsız hissettirir; ayrıca prototipi bir teslimat gibi gösterip fiyatı aşağı çeker. "Mümkün olan" çerçevesi prototipi bir **kanıt** olarak konumlar. Teklif motoru §3.7''deki uyarıyla birebir uyumludur: *canlı demo, ürünün çalıştığının kanıtıdır — sonuç verdiğinin değil.*', 'procedure', 'frame', '3.4',
   1, 251, '021195ce0b478fc50496bab22f6cc3a1b5c5bf8ef703a672a5b6829e112cfcc4'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/05-cerceve-motoru.md', '§3.5',
   '3.5 ⭐ HIZ = KALDIRAÇ [KANIT] · ders: xcjCJlOG Calibration', '> "we don''t build full systems because it kills speed. And speed is leverage in emerging markets. If you want to build everything, you move slower, you lose momentum, you lose timing, you burn energy before you have validation."

**Aşırı inşanın dört maliyeti (kapalı liste):** yavaşlık · momentum kaybı · **zamanlama kaybı** · doğrulamadan önce enerji tükenmesi.

**⭐ TEK CÜMLELİK KURAL `[KANIT]`:**
> "Sell the direction, build the destination after."

**Yönü sat, varış noktasını sonra inşa et.** Bu cümle bu motorun operasyonel özetidir.', 'text', 'frame', '3.5',
   1, 151, '9b3aa6f2ae6426e5f74074d21c5020940ee501afc5456e3fda9dfb6185a6f3d9'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/05-cerceve-motoru.md', '§3.6',
   '3.6 PROTOTİPİN ÜÇ İŞLEVİ [KANIT] · ders: xcjCJlOG Calibration', '> "your prototypes do three things when you reach out. Number one, it shows competence. Number two, it removes uncertainty. Number three, it makes the future feel real."

**Denetim:** Prototipini bu üç işleve karşı test et. Üçünden birini yapmıyorsa eksik. **Not:** "İkna eder" listede yok — prototipin işi ikna değil, belirsizlik kaldırmaktır.', 'text', 'frame', '3.6',
   0, 96, 'a78b6056c17bc628c659a09563dc4fc41b8eae60f6c79a2e7347fe3eb5101280'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/05-cerceve-motoru.md', '§3.7',
   '3.7 ŞU AN DÜŞÜNÜLMEYECEKLER [KANIT] · ders: xcjCJlOG Calibration', '> "Right now, you do not need to worry about sales scripts, objections, pricing, closing, long-term delivery. Those are all coming. They will be taught at the right time. Right now it''s about positioning not pressure."

**Kural:** Prototip aşamasında fiyat/itiraz/kapanış çalışması **sıra dışıdır.** Bu aşamanın çıktısı konumlanmadır, baskı değil.
⚠️ **Bu bir sıra kuralıdır, bir muafiyet değil.** Görüşme geldiğinde §01 ve §02 motorları zorunludur.', 'procedure', 'frame', '3.7',
   0, 125, 'eef1231d3a4f2d88f53cdf58eb6ce15d74b8e05b20f1e5899ffea7673c8bf76e'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/05-cerceve-motoru.md', '§3.8',
   '3.8 ÜÇ ZİHNİYET CÜMLESİ — birebir [KANIT] · ders: xcjCJlOG Calibration', '> "I''m testing demand not building monuments. I''m creating momentum not perfection. I''m positioning myself in the market not hiding behind preparation."

| Cümle | Tespit ettiği hata |
|---|---|
| "Talebi test ediyorum, anıt dikmiyorum" | aşırı inşa |
| "Momentum üretiyorum, mükemmellik değil" | cila takıntısı |
| "Pazarda konumlanıyorum, hazırlığın arkasına saklanmıyorum" | **hazırlık = erteleme** |', 'procedure', 'frame', '3.8',
   0, 112, 'e68f4b7444e1da9d083ef6d6c97deef6d891ce53428a81bab22eac74630498a6');

insert into skill_chunks (version_id, doc, section, heading, body, kind, engine, step, evidence_count, token_estimate, sha256)
values ((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/05-cerceve-motoru.md', '§3.9',
   '3.9 BAŞARISIZLIK TEŞHİSİ [KANIT] · ders: xcjCJlOG Calibration', '> "most people in AI fail not because they lack ability, they fail because they build too much before they sell. They think too big too early, confuse progress with productivity."

**Üç semptom → tek kök neden (satmadan önce fazla inşa):**
1. Satmadan çok inşa etmek
2. Çok erken çok büyük düşünmek
3. **İlerlemeyi üretkenlikle karıştırmak**

Üçüncüsü teklif motoru §1.3''teki ilerleme testiyle çözülür: *"Bu adım beni zincirde ileri taşıdı mı?"* Taşımadıysa üretkenlik hissi verse bile gürültüdür.', 'procedure', 'frame', '3.9',
   0, 139, '4db25dba008fd796380c8d813ac5cbb1dd68e46fce8d752ffef3d4c87165b7d4'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/05-cerceve-motoru.md', '§3.10',
   '3.10 SIRA ve DUYGU [KANIT] · ders: zqLg8vtp AI Systems', '> "you have to follow the sequence, not your feelings."

> "In fast markets, talent doesn''t win. Consistency wins. Positioning wins. Showing up in the right order wins."

**⭐ TEŞHİS SİNYALİ `[KANIT]`:**
> "The people who don''t know the sequence, they demand every detail up front. And that''s why they never move."

**Kural:** Kendini "önce her detayı bileyim" derken yakalarsan, bu bir titizlik değil, **sırayı bilmediğinin göstergesidir.** Çözüm daha çok bilgi değil, sıraya dönmektir.', 'procedure', 'frame', '3.10',
   1, 135, '485aa791ce887c8eb3beba03d1b3df43b91bc877f487d12f183605e3ec3d4fd0'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/05-cerceve-motoru.md', '§3.11',
   '3.11 BEŞ ADIMLI YOL ve ⭐ DEĞİŞEN TEK ADIM [KANIT] · ders: zqLg8vtp AI Systems', '| Adım | Adı | Ders ne diyor `[KANIT]` | Motor karşılığı |
|---|---|---|---|
| 1 | Building your first AI system | "The automation that feeds everything else… A machine that generates opportunity on demand. This is your first asset." | **§07** |
| 2 | **The current AI awareness cycle** | "Reading the market before it moves… **this step is the step that changes.**" | **bu dosya §2 + §06** |
| 3 | Selling the future | "This is where most people fail. They can build, they can talk, but they can''t sell." | **§01 · §02 · §03 · §04** |
| 4 | Installing the current cycle | "From sale to live deployment. This is where credibility is created… This is how retainers are kept." | **§07 Bölüm 6** (çoğu ekran kaydı) |
| 5 | Previous cycles | "you''ll look backward, not for nostalgia, for patterns." | **bu dosya §5** |

**⭐ BAKIM KURALI — bu motor mimarisinin temel taşı `[KANIT]`:**
> "Every time a new AI awareness forms… this step updates. Why? Because money is not made from repeating the same tactic forever. Money is made from deploying the right system at the right moment. So this step evolves on purpose."

**Operasyonel karşılığı `[HİPOTEZ]`:** Beş adımdan **yalnızca 2. adım pazara bağlıdır.** Döngü değiştiğinde:
- **Yeniden yazılan:** bu dosyanın Bölüm 2.11''i (o anki döngünün gerekçesi) + **§06 Prototip motorunun "ne inşa edilir" kısmı**
- **Değişmeyen:** §01 teklif · §02 görüşme · §03/§04 outreach · §07 lead makinesi · bu dosyanın Bölüm 1, 3, 4, 5''i

Bu ayrım, döngü döndüğünde motoru sıfırdan yazmanı engeller.

> "I want you to understand you are not in a static course. You are inside a cycled machine. Some steps stay constant. One step in particular evolves with the market… that''s not instability, that''s how you stay early."

**Kural:** Kampüs/motor içeriğinin değişmesi bir tutarsızlık değil, **hareket sinyalidir.** İçerik değiştiğinde soru "neden değişti" değil, **"hangi tetikleyici oldu (2.5) ve ben nereye konumlanıyorum"** olmalı.', 'procedure', 'frame', '3.11',
   2, 544, 'd16822f6b8aacaba9f425d07bc3f906f4b1cc5653992675a6fd4373a90227ed2'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/05-cerceve-motoru.md', '§3.12',
   '3.12 HARİTA YASAĞI — sıradaki doğru dönüş [KANIT] · ders: zqLg8vtp AI Systems', '> "you are not meant to see the entire map. You are meant to make the next correct turn. Most people freeze because they want the full route before they move. They want certainty before commitment. They want guarantees before action."

> "automators don''t wait for the whole journey. They move turn by turn. They take the next correct action then the next one appears."

**Çalıştırılabilir hâli:** Planlama ufkun **bir adımdır.** Bir sonraki adım netleşmediyse, önceki adımı tamamlamadın demektir. **Ders "kaç adım ileri planla" diye sayı vermiyor** — verdiği tek kural "sıradaki doğru dönüş"tür.', 'procedure', 'frame', '3.12',
   0, 166, '77bed1dfab8ec5d179cb8e6b05d27b8c45ec16589368a8ef4490ab64db37c33f'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/05-cerceve-motoru.md', '§3.13',
   '3.13 AI INCEPTION — kendine AI uygulama kuralı [KANIT] · ders: OPN4maSV AI Inception', '> "Everything you learn in this campus that is not directly about building an AI system, you will use AI itself to help you execute."

Örnekler `[KANIT]`: "AI phone callers, AI roleplay systems, AI practice environments" — ayrıca "Communication, clarity, confidence, even your English and the way that you speak."

**⭐ KAYNAK DAĞITIM KURALI:**
```
Karşındaki iş bir AI SİSTEMİ İNŞASI mı?
├── EVET → normal inşa yolu (§06)
└── HAYIR (satış pratiği, netlik, dil, hazırlık, araştırma, karar)
        → varsayılan: bu iş için bir AI pratik/üretim döngüsü kur.
          Teori tüketme, döngü kur.
```

> "Throughout this entire campus, you''re going to be doing two things at once. Learning how to make money from AI. And using AI to become better at the skill required to get paid."

**Sınır `[KANIT]`:** Bu bir yargı devri değildir.
> "You''re not outsourcing judgment, by the way. You''re accelerating clarity." *(ders `Egw4xE0g` Plug & Play LLMs)*

⚠️ **Bu sınır, `ai-automation-core/SKILL.md` §10 Yazarlık Sınırı ile birlikte okunur:** amacı kullanıcının kendi gelişimi olan alıştırmalarda Claude üretmez, hazırlar. AI Inception "AI senin yerine yapsın" demek değil, **"AI ile tekrar sayını artır"** demektir.

**Sayısal iddia `[KANIT]`:** "99% of people don''t know how to sell AI." **Bu bir retorik orandır, ölçüm değildir.** Eşik olarak kullanma.

---', 'procedure', 'frame', '3.13',
   3, 375, 'ad39bcf6ab28b35a6b0f94de3b91d5ad977fb47c675fbe727b9d483b015651fb'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/05-cerceve-motoru.md', '§4.1',
   '4.1 TEMEL AYRIM [KANIT] · ders: KSM5bWrT What Is AI?', '> "tools don''t create wealth, systems do"

> "You are not here to become an AI enthusiast. You are here to become an AI automator. Someone who sees systems, not tools, understands leverage, not hype, knows how to turn intelligence into revenue."

Üç ikili: **sistem/araç · kaldıraç/hype · gelir/ilgi.**', 'text', 'frame', '4.1',
   0, 84, '0d3f833af3149882a1e5e817cecda1848a5e42b5bee928dbd0cb1101c318f1b9'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/05-cerceve-motoru.md', '§4.2',
   '4.2 ⭐ AYRIM TESTİ — beş soru, çalıştırılabilir', 'Ders bu testi bir liste olarak vermiyor; aşağıdaki test **transkriptteki cümlelerden türetilmiştir** `[HİPOTEZ]`, her satırın dayanağı belirtilmiştir.

```
Elindeki şeye beş soruyu sor. Her "HAYIR" bir araç işaretidir.

1. Sensiz de dönüyor mu?
   Dayanak: "tools don''t create wealth, systems do" (KSM5bWrT)

2. Gelire dokunan bir sistemin İÇİNDE mi duruyor?
   Dayanak: "installing AI inside systems that already touch revenue" (KSM5bWrT)

3. Bir SONUÇ üretiyor mu, yoksa bir YETENEK mi sunuyor?
   Dayanak: "It flows to the clearest outcome" (HtOZxJJZ)

4. Tekrarlanabilir mi — aynı girdi, aynı çıktı, her seferinde?
   Dayanak: "deploy them instantly, repeatedly, at scale" (KSM5bWrT)

5. Alıcı bunu KENDİ kelimeleriyle isteyebilir mi?
   Dayanak: "They don''t say we need AI. They say we need a better website." (HtOZxJJZ)

BEŞİ DE EVET  → sistem. Satılabilir.
BİR TANE HAYIR → araç. SATMA. Ya sisteme dönüştür ya bırak.
```', 'procedure', 'frame', '4.2',
   0, 258, '6672c71a3cb38cb15640a6509321cc183eaf5b5da40c13586c5d9b9370b18211'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/05-cerceve-motoru.md', '§4.3',
   '4.3 ARAÇ ELDEYSE NE YAPILIR [HİPOTEZ]', 'Bir araç, üstüne şu üçü eklendiğinde sisteme dönüşür:
1. **Gelire dokunan bir sürecin içine yerleştirme** (soru 2) — nereye takılıyor?
2. **Sonuç ifadesi** (soru 3) — teklif motoru §1.1''in dört kutusundan biri: zaman kazandırma / maliyet düşürme / gelir artırma / risk kaldırma
3. **Operatörden bağımsız çalışma** (soru 1) — tetikleyici, hata durumu, sahiplik

Bu üçü yoksa satılan şey aracın kendisidir ve teklif motoru §1.1''deki filtreye takılır: *"you don''t have an offer, you have a toy."*', 'procedure', 'frame', '4.3',
   0, 137, 'e555c793c2a8143f4b47868e447310b714cbd3610afaebb9fcad5d2a57969d1e'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/05-cerceve-motoru.md', '§4.4',
   '4.4 ARAÇ SATIŞININ SEMPTOMU [KANIT] · ders: KSM5bWrT + MZbTqB9x', 'Araç satmaya çalışanın davranışı: prompt biriktirme, model tartışma, araç listesi paylaşma (`KSM5bWrT`). Alıcı tarafındaki karşılığı: belirsizlik dönemindeki alıcı **araç aramıyor** (`MZbTqB9x`):
> "when uncertainty rises, humans don''t look for tools. What they look for is certainty."

**Kural:** Alıcı araç sormuyorsa araç satma. Sorduğunda bile (bkz. §01 dil kuralı) cevabı sonuç diliyle ver.', 'text', 'frame', '4.4',
   0, 110, 'a1e0f2e102f16aefd0a70879668b0a15c5dca82580b82b77da6403b2c7510c74'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/05-cerceve-motoru.md', '§4.5',
   '4.5 ÜRÜN DEĞİL KURULUM — B2B pozisyonu [KANIT] · ders: XWobK9US Money Loves Speed (KAT2, tam işlenişi §07''de)', '> "You don''t build a product, you install a system."

Bu cümle sistem/araç ayrımının iş modeli tarafıdır: SaaS kurmak ürün, işletmenin içine yerleştirmek kurulumdur. Ayrıntısı **§07 Bölüm 0**''da.

---', 'text', 'frame', '4.5',
   0, 56, 'f788eaf1e9fc5f3c8a001d55e8408fe86909e9a0b70ca539b164167a9fe6a8a7'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/05-cerceve-motoru.md', '§5.1',
   '5.1 KASA MANTIĞI [KANIT] · ders: MRu45EBq Previous AI Awareness Cycles', '> "in emerging markets, nothing truly disappears. It just stops being the current cycle."

> "When the current awareness cycle ends, it becomes a previous cycle. And when that happens, we do one thing. We record a single end to end lesson. Then we store it in here forever."

**Bakım kuralı `[HİPOTEZ]` (kasa mantığından türetilmiş):** Bir döngü kapandığında yapılacak tek şey — o döngünün **uçtan uca tek bir kaydını** çıkarıp saklamak. Silme, güncelleme, yeniden yazma yok. Bu dosya mimarisinde karşılığı: eski döngünün prototip bölümü **§06''dan çıkarılıp arşivlenir**, üzerine yazılmaz.', 'text', 'frame', '5.1',
   0, 164, '798b02f1d5e5c8130c624456eccecd4b9fb95062e4f84a043f3dd930919fe177'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/05-cerceve-motoru.md', '§5.2',
   '5.2 ⭐ ÜÇ KULLANIM — kapalı liste [KANIT] · ders: MRu45EBq', '> "The first is skill extraction. Even if the cycle is no longer current, the mechanics transfer. The second is proof and credibility. Past cycles become proof you can point to without lying. The third is fallback revenue. If you ever need money fast, you can deploy an older system that still works in many niches."

| # | Kullanım | Ne zaman devreye girer | Bağlantı |
|---|---|---|---|
| 1 | **Skill extraction** (beceri çıkarımı) | Yeni döngüde mekanik lazım olduğunda — "the mechanics transfer" | §06 disiplin bölümü döngüden bağımsızdır |
| 2 | **Proof and credibility** (kanıt) | Referansın yokken — **"proof you can point to without lying"** | **§01 Bölüm 2.6 / SKILL.md §3.7 KANIT AÇIĞI** |
| 3 | **Fallback revenue** (yedek gelir) | Hızlı paraya ihtiyaç olduğunda — "an older system that still works in many niches" | acil nakit senaryosu |

**⭐ Kullanım 2 en değerlisidir ve teklif motorundaki en sert tıkanmayı çözer.** Teklif motoru §2.6/§3.7 kanıt yokluğunda ücretli pilot öneriyor. Bu ders üçüncü bir yol açıyor: **geçmiş döngüde kurduğun sistem, yalan söylemeden gösterilebilen kanıttır.**
⚠️ **Sınır:** "without lying" ifadesi kritiktir. Geçmiş döngü işi **kendi işin** olarak gösterilir, müşteri sonucu olarak değil. Teklif motoru §3.7''deki uyarı burada da geçerli: *demo, ürünün çalıştığının kanıtıdır — sonuç verdiğinin değil.*', 'procedure', 'frame', '5.2',
   0, 375, '53fb6747a88ddf9ff78907df6e98a79f74d57a73da0fdfdfb64f7745ba829046'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/05-cerceve-motoru.md', '§5.3',
   '5.3 SIFIRLANMAMA KURALI [KANIT] · ders: MRu45EBq', '> "most people chase new and they forget what worked. So every time the hype shifts, they reset to zero. But you won''t, because you''ll have finished cycles, finished systems, playbooks and finished implementations. That''s how you stay paid, even when the Internet changes its mind."

**Kural:** Döngü değiştiğinde **sıfırdan başlamak bir zorunluluk değil, bir arşivleme hatasıdır.** Test: son döngüden elinde ne kaldı — kod, prototip, playbook, ölçüm? Hiçbiri yoksa bir sonraki döngüde de sıfırlanacaksın.', 'text', 'frame', '5.3',
   0, 141, 'c0b1eeb8a645f49b6c29762555a98a1597843d6b39ca8594e40c51fb1fb1892f'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/05-cerceve-motoru.md', '§5.4',
   '5.4 ⭐ SIRA KURALI — kasadan başlanmaz [KANIT] · ders: MRu45EBq', '> "I do not recommend you start here. I recommend you start with the current AI awareness cycle first. Because the goal is not to become a historian. The goal is to get paid now."

```
Mevcut döngü ÇALIŞIYOR mu (prototip var, outreach dönüyor)?
├── HAYIR → önce mevcut döngü. Kasaya girme.
└── EVET  → kasayı üç amaçtan biri için aç (5.2). Merak için açma.
```

**Yasak:** "Önce hepsini öğreneyim" → ders bunu açıkça reddediyor: *"the goal is not to become a historian."*', 'gate', 'frame', '5.4',
   0, 131, 'd2c05f79ef0690229f253e73642109931a0b0cc7ff16ae7b11a426a91b835477'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/05-cerceve-motoru.md', '§5.5',
   '5.5 ÖNCEKİ DÖNGÜ DERSLERİNİN DOĞASI [KANIT] · ders: uIzvbJ3p Puzzle Me This', '> "the lessons are not theory or ideas. They [are] complete systems from previous cycles. Packaged into full builds, you can copy, remix and deploy."

Üç eylem: **copy · remix · deploy.** Bu, önceki döngü materyalinin **kopyalanabilir** olduğunu söyler — mevcut döngü materyali ise kopyalanmaz, kurulur.', 'text', 'frame', '5.5',
   0, 85, '1bb7f62f69ff5a1caf4aadd3339bd21f32dd2c804c1bfd925c9aae27cd597644'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/05-cerceve-motoru.md', '§5.6',
   '5.6 ⭐ TEKRAR ve TESLİM KURALI [KANIT] · ders: uIzvbJ3p Puzzle Me This', '> "You don''t become good at automation by watching. You become good at automating by solving small problems repeated daily."

> "one rep doesn''t change your body, but reps stacked over time changes your identity."

**⭐ TESLİM KURALI — birebir `[KANIT]`:**
> "doing the puzzle in your head doesn''t count. You need to submit."

**Genellenmiş hâli `[HİPOTEZ]`:** Dışarıya çıkmayan çalışma tekrar sayılmaz. Kafada çözülen problem, yazılmayan analiz, gönderilmeyen taslak → **sıfır tekrar.** Bu kuralın ölçülebilir karşılığı: her gün en az bir **dışarıya çıkmış artefakt** (dosya, mesaj, commit, gönderim).

**Sebep `[KANIT]`:** Teslim iki şey üretir — "Accountability and feedback. And feedback is how you stop repeating the same mistake for months."', 'procedure', 'frame', '5.6',
   2, 208, '591f7f6a92f2aa50f06c96f9e7c9708da9eb180216d61b218f694c90f4ce7458'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/05-cerceve-motoru.md', '§5.7',
   '5.7 İŞLETİM DÖNGÜSÜ — dört adım [KANIT] · ders: uIzvbJ3p', '> "Watch, build, ask, repeat. Watch a previous cycle, rebuild it. If you get stuck ask [in] previous AI help, then do puzzle me this task for reps and submit in puzzle submissions."

```
İZLE → İNŞA ET → SOR → TEKRARLA
```
**Kritik olan 2. adım:** izlemek tek başına adım değildir, **yeniden inşa** zorunludur.

**Karşıt davranış `[KANIT]`:**
> "Most people treat these lessons like entertainment. They watch, they nod, they feel smart, then they can''t build anything on demand. You''re not here to feel smart. You''re here to become capable."

**Test:** *"Şu an, talep üzerine, bunu sıfırdan kurabilir miyim?"* Cevap hayırsa izledin ama öğrenmedin.', 'procedure', 'frame', '5.7',
   1, 180, '3999f668f59c194299b8a4c97f47e52480bcc3996add1d9c467544190ad71ef1'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/05-cerceve-motoru.md', '§5.8',
   '5.8 YAPILANDIRILMIŞ SORU FORMATI — 5 alan [KANIT] · ders: uIzvbJ3p Puzzle Me This', '> "when you ask for help, be specific. Which lesson you''re on, which step you''re stuck on, what you expected, what happened instead, and a screenshot if possible. Clean questions get answered fast."

```
1. Hangi derste/aşamadasın
2. Hangi adımda takıldın
3. Ne bekliyordun
4. Bunun yerine ne oldu
5. Ekran görüntüsü (mümkünse)
```
**Not:** Bu format `KvPytDLe` Sir! When Airdrop dersindeki formatla neredeyse birebir aynıdır (bkz. **§07 Bölüm 3.4**) — kampüs bunu iki ayrı yerde tekrar ediyor, yani rastgele bir tavsiye değil, standart bir protokoldür.', 'procedure', 'frame', '5.8',
   0, 154, 'a3f4699ab4c527e81f7da76d18973c70c440bb9c30035ea754c6638249347a8a'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/05-cerceve-motoru.md', '§5.9',
   '5.9 BOZUNMA MERDİVENİ — ⭐ tek somut zaman eşiği [KANIT] · ders: zuZSOozp The Power Of Showing Up', '> "In the AI era, skill decays faster than ever. What worked six months ago is average today. What works today is obsolete tomorrow."

> "Miss one day, nothing happens. Miss a week, you''re behind. Miss a month, you''re irrelevant. That''s not motivation, that''s mechanics."

**⭐ Bu, bu dosyadaki en somut sayısal eşiktir:**

| Devamsızlık | Sonuç `[KANIT]` | Karar |
|---|---|---|
| **1 gün** | "nothing happens" | tolere edilebilir |
| **1 hafta** | "you''re behind" | telafi gerekir — pazar taraması + tetikleyici kontrolü (2.5) |
| **1 ay** | "you''re irrelevant" | konum kaybı; Bölüm 2''yi baştan çalıştır |

**Varlık bozunması `[HİPOTEZ]` (aynı cümleden türetilmiş):** "6 ay önce işe yarayan bugün ortalama" ifadesi becerinin yanında **çıktılara da uygulanır:** 6 aydan eski bir teklif, prototip veya outreach dizisi ortalamadır. Yeniden kullanmadan önce Bölüm 2.5 taramasından geçir. ⚠️ Ders bunu doğrudan çıktılara uygulamıyor — bu bir çıkarımdır.', 'procedure', 'frame', '5.9',
   1, 264, '9cc0bc8160128d5f9aa37ecb4f76c1c53ad99a03d50d10a8172f3119c98ce219'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/05-cerceve-motoru.md', '§5.10',
   '5.10 VARLIK OLARAK DEVAMLILIK [KANIT] · ders: zuZSOozp The Power Of Showing Up', '> "AI does not reward intelligence, it rewards presence."

> "consistency beats intensity, not grinding, not obsession, presence"

> "AI does not create advantage all at once. It creates micro advantages, stacked daily. A small update you notice early. A positioning shift you catch before others. A sales insight you might apply while the market is confused."

**Üç mikro avantaj tipi — günlük taramanda aradığın şey:**
1. Erken fark edilen küçük güncelleme
2. Başkalarından önce yakalanan konumlanma kayması
3. **Pazar kafası karışıkken uygulanan satış içgörüsü** *(Bölüm 2.7 adım 4 ile aynı pencere)*

**Karşıt davranış `[KANIT]`:**
> "They treat learning like an event. They binge, they disappear. They return late and wonder what happened."

> "Automators build attendance, not inspiration."

**Kural:** Öğrenme bir **olay** değil, bir **devam çizelgesidir.** Motivasyon için değil konumlanma için gidilir:
> "This campus is not something you visit. It''s something you check in daily. Not for motivation, not for discipline, for positioning."

---', 'procedure', 'frame', '5.10',
   1, 293, '1956238c87310fc01b1c7d2552a42c1592be0da805b4c7716303311b9fa4af33'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/05-cerceve-motoru.md', '§6',
   '6. BU MOTORUN DİĞER MOTORLARLA BAĞI', 'Bu bölüm, yukarıdaki kuralların diğer dosyalarda **nereye bağlandığını** gösterir. Çelişki çıkarsa `ai-automation-core/SKILL.md` §0 önceliği geçerlidir (Hukuk > Kurs > Araştırma).', 'text', 'frame', '6',
   0, 50, '10fab9fa3e184593a12315213aae27a1a8715282528460ae6e5a7bb1eb777fac'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/05-cerceve-motoru.md', '§6.1',
   '6.1 → §01 TEKLİF MOTORU', '| Bu dosyadaki kural | §01''de nereye bağlanır |
|---|---|
| **2.9** Para akış yasası — en net sonuç / en kolay kazanç / en bariz yükseltme | **§01 1.1** dört kutu (time/cost/revenue/risk). Bu bölüm kutuyu *seçme* kriterini verir: en bariz olanı seç. |
| **1.8** Üç eskimişlik işareti (repetition/delay/manual decision) | **§01 2.2** TEK ACI — dört maliyet tipine ham girdi |
| **1.8** Üç cümlelik teşhis ("bu yavaş / para sızdırıyor / insan gerektirmemeli") | **§01 2.2** acı ifadesinin ham hâli + **§01 2.0** teşhis kapısı |
| **2.10** Alıcının kendi cümlesi | **§01 2.1** tek alıcı + **§01 2.2** acının alıcı dilindeki karşılığı |
| **2.8** Belirsizlikte netlik/düzen/sonuç satılır | **§01 1.1** dil kuralı (araç dili yasağı) — aynı sonuç, farklı gerekçe |
| **4.2** Sistem/araç testi | **§01 1.1** "you don''t have an offer, you have a toy" filtresinin ön aşaması |
| **5.2** Geçmiş döngü = yalansız kanıt | **§01 2.6 / 3.7** KANIT AÇIĞI — ücretli pilotun yanında üçüncü yol |
| **3.4** "here is what is possible for you" | **§01 3.7** demo uyarısı: çalıştığının kanıtı ≠ sonuç verdiğinin kanıtı |
| **1.3** Gelir kapısı ("already touch revenue") | **§01 2.1** bütçe kontrolü şartının yukarı akışı |', 'procedure', 'frame', '6.1',
   0, 334, 'acdf59d0646426d724614790b8f310c3bd0239c65e47609d17abf3ad3cf8c4bb'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/05-cerceve-motoru.md', '§6.2',
   '6.2 → §03 / §04 OUTREACH MOTORLARI', '| Bu dosyadaki kural | Outreach''te nereye bağlanır |
|---|---|
| **2.10** Alıcının kendi cümlesi | **§03 Bölüm 3** Email X / Variable Y — Variable Y''nin dil kaynağı |
| **2.4** Algı eşiği ("ilginç" vs "kaçınamayız") | **§03 Bölüm 5** cevap dalları — "ilginç" cevabı **ilerleme değildir**, erken gelme sinyalidir |
| **3.4** "here is what is possible for you" çerçevesi | prototip gönderiminin çerçeve cümlesi; "size yaptım" çerçevesi yasak |
| **2.13** Prototip = outreach varlığı + satış kaldıracı + güvenilirlik motoru | **§03 Bölüm 4** şablon setinde prototibin işlevi |
| **1.6** Görünürlük downstream''dir | outreach''in neden içerik/marka değil doğrudan temas olduğunun gerekçesi |
| **5.9** Bozunma merdiveni | 6 aydan eski outreach dizisi yeniden kullanılmadan önce denetlenir `[HİPOTEZ]` |', 'gate', 'frame', '6.2',
   0, 222, '6acdf64c835d7360b020edd0d8b668e0e6b2498cc93c3e0851289e8477abadd3'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/05-cerceve-motoru.md', '§6.3',
   '6.3 → §02 KARAR GÖRÜŞMESİ MOTORU', '| Bu dosyadaki kural | §02''de nereye bağlanır |
|---|---|
| **2.8** "clarity, order and outcomes" | **§02 Bölüm 6** Değer Çerçevesi |
| **2.4** "ilginç" = eşik geçilmemiş | **§02 Bölüm 6.4** sahte ilerleme sinyalleri ailesi |
| **1.8** Üç cümlelik teşhis | **§02 Bölüm 4** Teşhis Önce |
| **3.7** Prototip aşamasında fiyat/itiraz çalışılmaz | **sıra kuralıdır, muafiyet değildir** — görüşme geldiğinde §02 zorunlu |', 'procedure', 'frame', '6.3',
   0, 116, 'cc9d5b0731f7adf7a2173435ad15ffcb0fb62dc8a06782a6fea46271108575ff'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/05-cerceve-motoru.md', '§6.4',
   '6.4 → §06 PROTOTİP MOTORU · §07 LEAD FINDER MOTORU', '| Bu dosyadaki kural | Nereye bağlanır |
|---|---|
| **3.1** İki varlık kapısı | **§07** (lead makinesi) + bu dosya §2 (döngü anlayışı) — ikisi de yoksa §06''ya geçilmez |
| **3.3** Prototip tanımı (bitmiş ürün değil) | **§06 Bölüm 0** — front-end only kuralının gerekçesi |
| **3.5** "Sell the direction, build the destination after" | **§06 Bölüm 0** ve **§07 Bölüm 6** arasındaki sınır çizgisi |
| **2.13** Döngüye hizalı prototip | **§06** — "ne inşa edilir" sorusunun cevabı buradan gelir |
| **3.11** Yalnızca 2. adım değişir | **§06 pazara bağlı dosyadır**; §01–§04 ve §07 sabittir |
| **2.5** Dört tetikleyici taraması | **§06''nın araç tablosunun** ne zaman yenileneceğini belirler |', 'gate', 'frame', '6.4',
   0, 192, 'd0db70230d8ae13d1b8410af3c61bbb33d9439d57f139d4a3329ec0aecda457f');

insert into skill_chunks (version_id, doc, section, heading, body, kind, engine, step, evidence_count, token_estimate, sha256)
values ((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/05-cerceve-motoru.md', '§6.5',
   '6.5 BAKIM PROTOKOLÜ — döngü döndüğünde ne yapılır [HİPOTEZ]', '```
Bölüm 2.5 taraması bir tetikleyici verdi VE Bölüm 2.3 testi geçti (alıcı gelir cümlesi kuruyor)
│
├── 1. Bu dosyanın §2.11''ini yeniden yaz (yeni döngünün dört kuvveti)
├── 2. Bu dosyanın §2.10''unu yeniden yaz (yeni <ALICI CÜMLESİ>)
├── 3. §06''nın "ne inşa edilir" kısmını yeniden yaz; ESKİSİNİ SİLME, arşivle (§5.1)
├── 4. §01–§04 ve §07''ye DOKUNMA — bunlar döngüden bağımsızdır (§3.11)
└── 5. Eski döngü materyalini §5.2''deki üç kullanım için etiketle
```

---', 'procedure', 'frame', '6.5',
   0, 130, 'ef357d6322a00c81f35df1ea75894c7388e4627b2be02545b1c340bcd47b2590'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/05-cerceve-motoru.md', '§7.1',
   '7.1 Kampüs/platform eylemleri — devredilemez, kural üretmez', '| Ders | İçerik | Neden girmedi |
|---|---|---|
| `KSM5bWrT` What Is AI? | Discord''da `announcements` ve `Popespeech` kanallarını "Notify on all messages" yapma talimatı | Platforma özgü. Genellenebilir çekirdeği (**bilgi ilk hareket ettiği yerde ol**) Bölüm 5.10''a taşındı. |
| `jUDHfjHo` The AI Takeover | "AI Automation Chat"e girip kendini tanıtma | Platforma özgü. Genellenebilir çekirdeği ("observer→participant") Bölüm 5.6 teslim kuralına taşındı. |
| `uIzvbJ3p` Puzzle Me This | `previous AI help` ve `puzzle submissions` kanal adları | Kanal adları devredilemez. Soru formatı (5 alan) ve teslim kuralı motora alındı. |', 'procedure', 'frame', '7.1',
   0, 175, 'c4e18b5f231180782dc21704adae4060541dc00b62d795511875ba9b96c1ee5e'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/05-cerceve-motoru.md', '§7.2',
   '7.2 Beyanlar ve retorik sayılar — eşik olarak kullanılamaz', '| Sayı/iddia | Ders | Neden motora girmedi |
|---|---|---|
| "$30,000 per month" ajanslar, CTO''ların "$100,000 plus per month"a ölçeklemesi | `KSM5bWrT` | Eğitmenin geçmiş beyanı. Operasyonel eşik olarak sunulmuyor. Bölüm 1.4''te beyan olarak etiketlendi. |
| "99% of people don''t know how to sell AI" | `OPN4maSV` | Retorik oran. Ölçüm değil. |
| "Miss one day / a week / a month" | `zuZSOozp` | ✅ **Bu motora GİRDİ** (Bölüm 5.9) — dersin açıkça "that''s not motivation, that''s mechanics" dediği tek zaman eşiği. |
| "six months ago is average today" | `zuZSOozp` | ✅ Beceri için `[KANIT]` olarak girdi; çıktılara uygulanması `[HİPOTEZ]` olarak etiketlendi. |

**Bu on derste başka hiçbir sayı yoktur.** Fiyat, dönüşüm oranı, süre hedefi, lead sayısı, prototip süresi — **ders bu sayıların hiçbirini vermiyor.**', 'procedure', 'frame', '7.2',
   1, 225, '558df4b6a4e1dbab7aa97ecc90ce9bbeb2b3740693b20f1b15f23cf4a4533d89'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/05-cerceve-motoru.md', '§7.3',
   '7.3 Birleştirilmeyen iki model — kasıtlı ayrım', '- `KSM5bWrT`: **confusion → hype → saturation → küçük grup kazanır** (4 aşama, zenginlik kayması deseni)
- `HtOZxJJZ`: **innovation → hype → confusion → clarity → adoption** (5 faz, dalga yapısı)

İki liste farklı sırada "confusion" ve "hype" içeriyor ve ders ikisini birbirine **bağlamıyor.** Motorda ayrı tutuldular (Bölüm 1.5 ve Bölüm 2.2). **Birleştirilmiş bir model uydurulmadı.**', 'procedure', 'frame', '7.3',
   0, 107, '5469a0e4054b34bee66f393ad575dc74f78865b1efe80fe656b82980b729596e'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/05-cerceve-motoru.md', '§7.4',
   '7.4 Zaman damgalı içerik — kural değil örnek', '| İçerik | Ders | Durum |
|---|---|---|
| Mevcut döngünün **web siteleri** olması | `HtOZxJJZ`, `xcjCJlOG` | Kayıt anına ait tespit. Bölüm 2.11''de **örnek** olarak tutuldu, kural olarak değil. |
| "we are between clarity and adoption" | `HtOZxJJZ` | Kayıt anına ait konum. |
| "the Internet is stuck in hype" | `KSM5bWrT` | Kayıt anına ait konum. |
| Wix / Webflow / Framer / Shopify''ın pazarı koşullandırması | `HtOZxJJZ` | Örnek. Genellenebilir kuralı (platform koşullandırması = tetikleyici) Bölüm 2.11''e alındı. |', 'procedure', 'frame', '7.4',
   0, 144, '52cfb7334986f5a8224d02f23025c0f91949ece11e9b8767eeeca7ac1321df80'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/05-cerceve-motoru.md', '§7.5',
   '7.5 Transkript sorunları', '- `MZbTqB9x` AI Awareness: *"If you zoom out enough, the curve doesn''t trend upward."* — bağlamla çelişir görünüyor, muhtemel çeviri/ASR hatası. **Birebir korundu, üzerine kural kurulmadı** (Bölüm 2.1 uyarısı).
- `xcjCJlOG` Calibration: *"a fast functional demo that provides what is possible"* — "provides" muhtemelen "proves". Motorda **"gösteren/kanıtlayan"** olarak okundu, birebir alıntı korundu.
- `HtOZxJJZ`: *"It''s the moment when business owners finally realize this effect my revenue now."* — "effect" muhtemelen "affects". Anlam net olduğu için kural kuruldu; alıntı birebir korundu.
- `HtOZxJJZ`: *"Understanding a market is [rare]"* benzeri bir kesinti `iycsZcQC` dersinde de var — bkz. §07.', 'text', 'frame', '7.5',
   0, 196, '3df1cac3ed2464b2bf4a5d62c09ae5a02431079109d3044dc6d134b3e60ef69e'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/05-cerceve-motoru.md', '§7.6',
   '7.6 Bu on derste OLMAYAN ama motorun ihtiyaç duyduğu şeyler', 'Aşağıdakiler bu dosyanın kapsamında **yok**; uydurulmadı:

| Eksik | Nerede aranmalı |
|---|---|
| Bir döngünün ne kadar sürdüğü / pencerenin genişliği | **Ders süre vermiyor.** Hiçbir derste döngü süresi yok. |
| Döngü aşamasını ölçen nicel gösterge (yüzde, adet, oran) | **Ders nicel gösterge vermiyor.** Bölüm 2.5 taraması niteldir. |
| Aynı anda birden fazla döngüye konumlanma kuralı | Ders tek döngü varsayıyor. `[ARAŞTIRILMADI]` |
| Döngü yanlış okunduğunda geri dönüş prosedürü | Ders vermiyor. `[ARAŞTIRILMADI]` |
| Türkiye pazarında döngü tespiti | Ders küresel/İngilizce pazar varsayıyor. Yerel uygulama için `SKILL.md` §2 hukuk kapısı ayrıca çalıştırılır. |
| Fiyat, dönüşüm, hacim eşikleri | **Bu on ders hiç sayı vermiyor.** §01 Bölüm 2.7''ye bak. |

---', 'procedure', 'frame', '7.6',
   0, 214, '0c77a2932dd6ddf74dd506b0b005f1ec986ff157af8c81532a3a692ccceaceff'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/05-cerceve-motoru.md', 'EK: MOTORUN TEK SAYFALIK AKIŞI',
   'EK: MOTORUN TEK SAYFALIK AKIŞI', '```
┌─ 0. TETİKLEYİCİ ─────────────────────────────────────────────────────┐
│  Yeni araç? Ne satacağını bilmiyor musun? Pazar soğuk mu?            │
└──────────────────────────────┬───────────────────────────────────────┘
                               ▼
┌─ 1. DÖNGÜ TARAMASI (§2.5) ───────────────────────────────────────────┐
│  Yetenek? Erişim? Dağıtım? Anlatı?     → en az bir EVET mi?          │
└──────────────────────────────┬───────────────────────────────────────┘
                               ▼
┌─ 2. DÖNGÜ TESTİ (§2.3) ──────────────────────────────────────────────┐
│  Geliştirici/Twitter/mühendis heyecanı  → GÖRMEZDEN GEL              │
│  İşletme sahibi GELİRİNE bağladı mı?    → EVET ise döngü budur       │
└──────────────────────────────┬───────────────────────────────────────┘
                               ▼
┌─ 3. ALGI EŞİĞİ (§2.4) ───────────────────────────────────────────────┐
│  "ilginçmiş"        → ERKEN GELDİN. Satma.                           │
│  "artık kaçınamayız"→ EŞİK GEÇİLDİ. Devam.                           │
└──────────────────────────────┬───────────────────────────────────────┘
                               ▼
┌─ 4. ALICI CÜMLESİ (§2.10) ───────────────────────────────────────────┐
│  5–10 sahipten ortak talep cümlesini topla. AI kelimesi geçmemeli.   │
│  → <ALICI CÜMLESİ> yazılır                                           │
└──────────────────────────────┬───────────────────────────────────────┘
                               ▼
┌─ 5. NE SATILIR (§2.9) ───────────────────────────────────────────────┐
│  En net sonuç · en kolay kazanç · en bariz yükseltme                 │
│  (en derin teknoloji DEĞİL)                                          │
└──────────────────────────────┬───────────────────────────────────────┘
                               ▼
┌─ 6. SİSTEM/ARAÇ TESTİ (§4.2) ────────────────────────────────────────┐
│  5 soru. Bir HAYIR → ARAÇ → SATMA, sisteme dönüştür.                 │
└──────────────────────────────┬───────────────────────────────────────┘
                               ▼
┌─ 7. KALİBRASYON KAPISI (§3.1) ───────────────────────────────────────┐
│  Lead makinesi VAR mı?  yoksa → §07                                  │
│  Döngü anlaşıldı mı?    yoksa → §2''ye dön                            │
└──────────────────────────────┬───────────────────────────────────────┘
                               ▼
┌─ 8. ÇIKIŞ ────────────────────────────────────────────────────────────┐
│  "Sell the direction, build the destination after."                  │
│  → §06 PROTOTİP MOTORU (prototip)                                    │
│  → §01 TEKLİF MOTORU (teklif)                                        │
└──────────────────────────────────────────────────────────────────────┘
```

---', 'gate', 'frame', '',
   0, 767, '82d024dac10f80020b1de1f52bdb3ccb4d2929295430a11e54e7fcafc8ed7423'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/05-cerceve-motoru.md', '§10',
   'KAYNAK DERS DİZİNİ (10)', '| # | id | Kategori | Başlık | Bu dosyada nerede |
|---|---|---|---|---|
| 1 | `KSM5bWrT` | KAT1 | What Is AI? | 1.1 · 1.2 · 1.3 · 1.4 · 1.5 · 4.1 · 4.2 |
| 2 | `jUDHfjHo` | KAT1 | The AI Takeover | 1.6 · 1.7 · **1.8** · 1.9 · 1.10 |
| 3 | `zuZSOozp` | KAT1 | The Power Of Showing Up | **5.9** · 5.10 |
| 4 | `MZbTqB9x` | KAT1 | AI Awareness | 2.1 · **2.5** · 2.6 · 2.7 · 2.8 |
| 5 | `zqLg8vtp` | KAT1 | AI Systems | 3.10 · **3.11** · 3.12 |
| 6 | `OPN4maSV` | KAT1 | AI Inception | 3.13 |
| 7 | `HtOZxJJZ` | KAT3 | What Is The Current AI Awareness Cycle | 2.2 · **2.3** · **2.4** · **2.9** · **2.10** · 2.11 · 2.12 · 2.13 |
| 8 | `xcjCJlOG` | KAT3 | Calibration | 3.1 · 3.2 · **3.3** · 3.4 · 3.5 · 3.6 · 3.7 · 3.8 · 3.9 |
| 9 | `MRu45EBq` | KAT6 | Previous AI Awareness Cycles | 5.1 · **5.2** · 5.3 · **5.4** |
| 10 | `uIzvbJ3p` | KAT6 | Puzzle Me This | 5.5 · **5.6** · 5.7 · 5.8 |', 'procedure', 'frame', '10',
   0, 246, 'ad7114be4f99d83c9e315d6fa39ccffa243cb5c67a5bd8ed66821c9a366c1939'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/06-prototip-motoru.md', '§0.1',
   '0.1 ÖN ŞART KAPISI [KANIT] · ders: xcjCJlOG Calibration (bkz. 05-cerceve-motoru.md §3.1)', 'İki varlık olmadan bu motora girilmez:
1. Çalışan lead makinesi → yoksa **§07**
2. Mevcut döngünün ne olduğuna dair yazılı tespit → yoksa **§05 Bölüm 2**', 'gate', 'prototype', '0.1',
   0, 43, 'b0b4e29484fba2b55206af13ff8e5926a416671d7873dd915c5211cdb3e42b6d'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/06-prototip-motoru.md', '§0.2',
   '0.2 ⭐ FRONT-END ONLY KURALI — motorun en sık tekrarlanan sınırı [KANIT]', 'Bu sınır **altı ayrı derste** tekrar ediliyor. Kapalı bir yasak listesidir.

> "we explicitly state front end only. No back end, no email systems, no dashboards, no integrations, just structure, layout and design logic." — ders `VD3XtFoP` Help! Gemini Part 1

> "no state management required, no backend logic, no data persistence. This is strictly a front end prototype" — ders `jsVtU3rX` Help! Gemini Part 2

> "we''re still staying front end only. No backend, no storing submissions, no email automation. It''s a prototype, not a full system" — ders `IleSxw3m` Antigravity New Implementation Plan

> "We''re building a front end prototype only. We''ll stick with the Bolt database. No external integrations." — ders `DQClDGXY` Bolt Tokenomics

| Prototipte **YASAK** | Kaynak ders |
|---|---|
| Backend / sunucu mantığı | `VD3XtFoP` · `jsVtU3rX` · `IleSxw3m` |
| Veritabanı / veri kalıcılığı / form kaydı | `jsVtU3rX` · `IleSxw3m` |
| E-posta yakalama, e-posta otomasyonu | `jsVtU3rX` · `IleSxw3m` · `MLSehBmm` |
| Dashboard, admin paneli | `VD3XtFoP` · `MLSehBmm` |
| Dış entegrasyon (Calendly, ödeme, CRM) | `DQClDGXY` · `MLSehBmm` |
| State management | `jsVtU3rX` |

**Yerine ne yapılır `[KANIT]`:**
- Rezervasyon/aksiyon butonu → **demo buton.** "For this prototype, we''re going to use demo buttons for now. Later we can connect Calendly [for] a real booking flow." (`MLSehBmm` Loveable)
- Dinamik içerik (program, takvim) → **statik.** "for this prototype, we want to keep it static. We can make it dynamic in a later version. Once we move into the backend" (`MLSehBmm`)
- Görseller → **placeholder.** "Placeholder images for now will replace assets later if required." (`jsVtU3rX`)

**Kabul kriteri:** Prototipe bakan alıcı "bu mümkünmüş" diyorsa geçti. "Bunu kullanmaya başlayalım" diyorsa **sınırı aştın** — artık kurulum yapıyorsun, prototip değil (Bölüm 0.5).', 'gate', 'prototype', '0.2',
   1, 520, '3b4c60331a41c8397d262ef989ef54eebea1d8121db34538bf0df8c44948a009'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/06-prototip-motoru.md', '§0.3',
   '0.3 ⭐ TEK CTA KURALI [KANIT] · ders: VD3XtFoP Help! Gemini Part 1', '> "This prototype will use one CTA, only one conversion goal and one action for the visitor… No distractions, no multiple offers, no competing buttons."

Üç "tek": **tek CTA · tek dönüşüm hedefi · tek ziyaretçi eylemi.**
Üç yasak: dikkat dağıtıcı yok · çoklu teklif yok · rakip buton yok.

Bolt dersindeki uygulanmış hâli `[KANIT]` (`DQClDGXY`):
> "Key constraint, one clear goal, a start conversion through a single CTA, front end only. No urgency language, so no hype words, just clear, confident writing"

*(⚠️ "a start conversion" transkriptte böyle geçiyor; muhtemel ASR hatası — anlam "tek CTA üzerinden dönüşüm"dür. Birebir korundu, tahmin yapılmadı.)*

**Ek dil kuralı `[KANIT]`:** aciliyet dili yok, hype kelimesi yok — "clear, confident writing". Bu, `05-cerceve-motoru.md` §2.8''deki "netlik, düzen, sonuç sat" kuralının sayfa üzerindeki karşılığıdır.

Loveable dersindeki yasak listesi `[KANIT]` (`MLSehBmm`):
> "we do not want pricing breakdowns, long explanation, lead forms, email captures or over[ly] emotional motivational copy"', 'gate', 'prototype', '0.3',
   3, 290, '0e6e466ceeaa6c227b95eb493ce9319d7686a91379cbec9cddb143e4b1694fc1'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/06-prototip-motoru.md', '§0.4',
   '0.4 ⭐ KURGUSAL PERSONA KURALI — gerçek işletme verisi kullanılmaz [KANIT] · ders: VD3XtFoP Help! Gemini Part 1', '> "create a fictional person for the prototype… This allows us to create realistic content without using a real business."

Persona içeriği `[KANIT]`: "Name, personality, brand tone, target audience."
Loveable dersindeki örnek `[KANIT]` (`MLSehBmm`): "Alex Moreno, 33, based in Spain, he offers both indoor studio training and outdoor personal training. And he mainly works with professionals and expats who want structured, efficient sessions."

**Kural:** Prototipte gerçek bir işletmenin adı, logosu, metni, fotoğrafı **kullanılmaz.** Kurgusal bir persona kurulur.

**Neden bu bir karar kuralı, üslup tercihi değil `[HİPOTEZ]`:** Gerçek işletme verisiyle yapılan prototip (a) izinsiz marka kullanımıdır, (b) `05-cerceve-motoru.md` §3.4''teki "size yaptım" çerçevesine kayar ve fiyatı aşağı çeker. Kurgusal persona her ikisini de önler. ⚠️ Ders bu iki gerekçeyi vermiyor; verdiği tek gerekçe "gerçek işletme kullanmadan gerçekçi içerik üretmek."', 'example', 'prototype', '0.4',
   2, 263, '154c1c7b67036e5cce3c0dfc437b79dd3305bd703d083d725ef63fff2aca5626'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/06-prototip-motoru.md', '§0.5',
   '0.5 ⛔ PROTOTİP NE ZAMAN KURULMAZ — sınır çizgisi [KANIT] · ders: z6R1RS6r What Are You Installing?', '> "Up until now we''ve built a prototype, right? Something we could actually send to Leads and say hey, this is what we can do. That was about speed and positioning. Now we''ll shift gears… we are turning a prototype into a real production ready system. This will be something that will handle users real bookings, real payments, real real data."

```
Satış KAPANDI mı?
├── HAYIR → PROTOTİP. Bu dosya. Front-end only. Hız ve konumlanma.
└── EVET  → KURULUM. Bu dosya DEĞİL. Üretim seviyesi sistem.
            → §07 Bölüm 6 (kapsam) — ⚠️ dersler ekran kaydı, motor eksik
```

**Kural:** Prototip aşamasında backend eklemek **kapsam sızıntısıdır** — satılmamış işi ücretsiz yapmaktır. Teklif motoru §2.5 (Scope Boundaries) burada başlar.', 'gate', 'prototype', '0.5',
   0, 204, '67b58e4ffa5a22a7025907f1b46dead2def79a1e999ac48d178d662495a453c4'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/06-prototip-motoru.md', '§0.6',
   '0.6 ÜÇ İŞLEV DENETİMİ [KANIT] · ders: xcjCJlOG Calibration (bkz. §05 Bölüm 3.6)', 'Prototip: **yetkinlik gösterir · belirsizliği kaldırır · geleceği gerçek hissettirir.** Üçünden birini yapmıyorsa eksiktir.

---', 'text', 'prototype', '0.6',
   0, 36, 'cfb5a8403cae728d1c5143d873f8e4cd05075f4727e6b072e0d5f4d3de4ad51a'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/06-prototip-motoru.md', '§1.1',
   '1.1 ⭐ ANA SEÇİM TABLOSU', '| Durum | Araç | Neden `[KANIT]` | Kaynak ders |
|---|---|---|---|
| **Prompt/plan yazacaksın** (kredi harcamadan düşünme) | **Harici LLM** (ChatGPT · Gemini · Grok · Claude) | "This helps us plan the website properly before spending credits inside our applications, especially when this initial planning step is completely free." | `VD3XtFoP` Help! Gemini 1 |
| **Sıfırdan ilk üretim, tarayıcıda, Vercel ekosisteminde** | **v0** | Üç model seçeneği, farklı token payı; "if you''re only going to make small edits, you can use a lighter model and save credits" | `WRMLHNKa` v0 |
| **Sıfırdan ilk üretim, alternatif; Figma import gerekiyor** | **Bolt** | Figma import + plan modu + Enhance Prompt. Ama: "It can burn through tokens fast, especially when you ask it to generate full pages or redesign a site from scratch" | `DQClDGXY` · `iu2eRkwf` |
| **Sıfırdan ilk üretim, tema/renk sistemi ile başlamak** | **Loveable** | Renk teması seçimi, dosya ekleme (knowledge base/görsel), sohbetle plan modu, GitHub''a transfer | `MLSehBmm` Loveable |
| **Mevcut kod üstüne uzun süreli geliştirme; kredi bitti** | **Antigravity** (Google, yerel IDE) | "running on your own computer with more usage limits"; "it''s usually far cheaper"; hiçbir değişiklik otomatik uygulanmaz | `jWuMdzC4` · `MUYpgZss` |
| **Antigravity''de de kredi bitti / yedek IDE lazım** | **Cursor** | "If you ever find yourself running out of credits on platforms like Google Antigravity, Cursor becomes an excellent backup." | `DkbEFBDI` Cursor |
| **Tasarım kalitesi lazım, tasarımcı değilsin** | **Figma community template** | "Importing from Figma doesn''t use any tokens… you''re getting a full website structured for free" | `iu2eRkwf` The Ultimate Duo |
| **Kodun sahipliği, taşınabilirlik, platform bağımsızlığı** | **GitHub** | "once your project is synced with GitHub, you effectively own the code in a portable way. You can open and edit the same repo in other tools later" | `isfZrDYf` Github |
| **Yayına alma — platform markası olmadan** | **Vercel (GitHub''dan import)** | "your website doesn''t show built with lovable or built with v0 or built with bolt anywhere on the page" | `LjQsq9C8` Back In Vercel |', 'procedure', 'prototype', '1.1',
   1, 605, '2b1212fcbed730effc1a692b7f222db785d2ed655b2409efca3dc8c76271eef7'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/06-prototip-motoru.md', '§1.2',
   '1.2 ⭐ İKİ ROL AYRIMI — kickstarter vs atölye [KANIT]', 'Bu, araç seçiminin arkasındaki tek kavramsal kuraldır.

> "You can kick start in Bolt and continue in Antigravity, or you can build everything from scratch here." — `MUYpgZss` Help! Gemini Part 3

> "you''re not using Bolt as a starting point anymore, you''re using it as an adapter. Figma gives you a strong base for free. Bolt converts it into a working site, GitHub becomes the source of truth, and Antigravity becomes a long term workshop where you can build without running out of tokens." — `iu2eRkwf` The Ultimate Duo

| Rol | Araçlar | İş tanımı |
|---|---|---|
| **Kickstarter / adaptör** | v0 · Bolt · Loveable | İlk yapıyı üret ya da hazır tasarımı çalışır siteye çevir. **Kısa süreli, kredi pahalı.** |
| **Kaynak-doğruluk** | **GitHub** | Kodun sahibi. Tüm araçların ortak zemini. |
| **Uzun vadeli atölye** | Antigravity · Cursor | Asıl geliştirme burada yapılır. **Uzun süreli, ucuz/yerel.** |
| **Yayın** | Vercel | Temiz alan adı, marka yok, otomatik deploy. |

**Kural:** Tarayıcı platformlarında **uzun süre kalma.** İlk yapı çıktığı anda GitHub''a it, IDE''ye geç.', 'procedure', 'prototype', '1.2',
   0, 300, '74d4f9d34b7ce1b3049958904dcc50028b9ee6de89d46f707230a7f5fb414628'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/06-prototip-motoru.md', '§1.3',
   '1.3 ⭐ SIFIRDAN mı MEVCUT KOD ÜSTÜNE mi — karar ağacı', '```
Bu <NİŞ> için hazır bir Figma community template var mı?
├── EVET → TEMPLATE YOLU (tercih edilen)
│          Figma''dan template al → Bolt''a import et (0 token)
│          → Bolt''la SADECE uyarla (layout üretme)
│          → GitHub → Antigravity/Cursor''da geliştir
│          Gerekçe: "you''re getting a full website structured for free,
│                    and you''re saving your Bolt tokens for what actually
│                    matters. Small tweaks, content changes, any layout
│                    adjustments and conversion edits." (iu2eRkwf)
│
└── HAYIR → SIFIRDAN YOL
           Harici LLM''de prompt kur (Bölüm 3) → analiz geçişi (plan modu)
           → uygulama planı dosyası → v0/Bolt/Loveable ile üret
           → GitHub → IDE''de geliştir
```

**⭐ TOKEN KURALI:** Layout üretmek için token harcama; **token''ı uyarlamaya harca.**
> "Instead of wasting tokens generating a layout, we use tokens to adapt the layout into what we actually want." — `iu2eRkwf`', 'procedure', 'prototype', '1.3',
   0, 270, '66e9dc2f7140114703b144d6ab51c3ea0fc912d8ae23cf70da97b6f7bf0fdb6e'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/06-prototip-motoru.md', '§1.4',
   '1.4 HİBRİT İNŞA — üçüncü sürüm [KANIT] · ders: iu2eRkwf The Ultimate Duo', '> "You can take the modern structure you generated in Bolt and combine it with the branding style of the original Figma page. That''s how you end up with a third version, something like V2, that looks premium because it''s based on a designer template, but still fits your new business prototype."

**Slug stratejisi — mevcut tasarımı korurken yeni sayfa `[KANIT]`:**
> "when you prompt Bolt, you want to protect the design you just imported. So the key instruction you give is that you''re updating an existing website imported from Figma and you do not want it to destroy what already exists."

> "A slug is everything after the domain. If your current page is on the main slug, you can tell Bolt to move the existing important pages to old so they still exist. Then create a new landing page using the main slug. That way you keep both versions."

**Kural:** Mevcut kod üstüne çalışırken LLM''e verilecek ilk talimat **koruma talimatıdır:** "mevcut olanı yok etme." Sürümler slug''la ayrılır, silinerek değil.', 'text', 'prototype', '1.4',
   1, 280, 'e59b7e161858493651f9c93553e105dadf5d380f6ededc72e1791d08ba015440'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/06-prototip-motoru.md', '§1.5',
   '1.5 ARAÇ AYRINTILARI — seçimi etkileyen özellikler [KANIT]', '**v0** (`WRMLHNKa` · `jsVtU3rX` · `i3Jw05xF`)
- Üç model, her birinin token payı farklı. Küçük düzenlemede hafif model.
- Figma import **premium planda.**
- Design system (hazır preset ya da kendi sistemin), instruction seçenekleri: "Be concise for quick outputs" ve "Plan mode".
- ⚠️ **Transkript içi çelişki:** `WRMLHNKa` diyor ki "due to recent updates, V0 has removed plan mode… simply skip the planning step inside V0 and continue straight with the build process." Ama `jsVtU3rX` plan modunu kullanıyor ve "plan mode is critical here" diyor.
  **Çözüm kuralı `[KANIT]`** — dersin kendi verdiği geçici çözüm: "If you still want a plan before building, you can create it separately in an LLM such as ChatGPT, Gemini, or any other AI tool. Then bring that structure into V0 and carry on from there."
  → **Plan modu yoksa planı harici LLM''de yap.** Plansız inşa etme.
- MCP desteği var ama ders kapsam dışı bırakıyor: "We''ll cover those later. For now, just think of MCPs as a way for AI to connect tools and systems, almost like an API layer designed specifically for AI workflows."
- Template kullanılmıyor: "For this course, we''re not going to rely on templates. We''re going to build our own pages from scratch using prompts."
- **Design mode** (`Qa44gTpk`): görsel düzenleme — font, renk, gölge, tasarım sistemi; anlık önizleme. **Kritik özellik:** "you can also click a specific section and then any prompt you will write will target that section directly. And this keeps edits precise and stops the AI from touching everything."
- Sürüm geri alma: "you can roll back to a previous version from the version history controls in V0 on the top right." (`i3Jw05xF`)

**Bolt** (`DQClDGXY`)
- Plan modu var — **ama token harcar** (Bölüm 4.3).
- **Enhance Prompt** — "Once you click Enhance Prompt, Bolt rewrites it for its own system. That''s a free boost and it''s worth using."
- Import kaynakları: GitHub (mevcut repo), Figma (tasarım → build), template.
- Ücretsiz katmanda tek varsayılan agent.
- Günlük token limiti (Bölüm 4.2).

**Antigravity** (`jWuMdzC4` · `MUYpgZss` · `M71SLJTB` · `IleSxw3m`)
- Google''ın AI destekli kodlama IDE''si, **yerel.**
- Arayüz "IDE-first"ten "agent-first"e geçti; ders eski görünümü öneriyor: "If you do prefer the old IDE view, which I highly recommend, just click Install IDE."
- ⭐ **Hiçbir şey otomatik uygulanmaz:** "One major difference between Antigravity and most Vibe coding platforms is that nothing gets applied automatically. You manually approve or reject changes."
- Dosya renk kodu: yeşil = yeni oluşturulmuş, `U` = untracked (repo''da yok), sarı = değiştirilmiş.
- **Güvenlik kapısı:** "If the agent needs to do anything intrusive like creating folders, running installs or executing system commands, it will prompt you with a run command style approval step."
- **Browser preview:** "This opens a real browser window where the agent can click, scroll, type and navigate pages automatically" — ayrıca OG görseli için snapshot alabilir (`GsM5Mjkk`).
- Model: "Gemini 3 Flash on fast mode" (`MUYpgZss`).

**Cursor** (`DkbEFBDI`)
- Ücretsiz katmanda sınırlar var ama "still one of the best options available."
- ⭐ **Fiyat/değer kuralı `[KANIT]`:** "if you ever decide to pay for a tool, paying around $20 per month for Cursor gives you unlimited dev completions through Auto Mode. That''s significantly better value than paying the same amount for platforms like Lovable or Bolt whilst remaining heavily restricted."
- Auto Mode yeterli: "For almost everything, Auto Mode is more than enough. You only pay extra when using Maximum Power models."
- Erişilebilir modeller: "Sonnet 4.5 with massive context windows, GPT 5.2 codex and Gemini 3 flash."
- Dahili preview sekmesi (mini tarayıcı). Yerel port genelde **8080.**

**Loveable** (`MLSehBmm`)
- "works a lot like V0 and Bolt."
- Renk teması (hazır ya da kendi markan), referans dosya ekleme (knowledge base metni ya da eşleşmesini istediğin görsel).
- Plan modu = inşadan önce sohbet.
- **Günlük kredi + aylık tavan.** "just like with the other platforms, you want to be deliberate. Plan first, then implement."
- GitHub''a transfer: settings → GitHub bağla → projeyi GitHub organizasyonuna transfer et.

**GitHub** (`isfZrDYf`)
- Repo public/private; commit geçmişi ("that update is called a commit[]"); Download ZIP ya da clone.
- **Tek kişilik çalışmada branch gerekmez:** "Technically, you can build in different branches and merge changes later. But we''re not going to worry about that right now. If you''re working alone, using the main branch is perfectly fine."
- ⭐ Sahiplik kuralı: "once your project is synced with GitHub, you effectively own the code in a portable way. You can open and edit the same repo in other tools later, as long as they are connected to GitHub."

**Vercel** (`PhtYKvql` · `LjQsq9C8`)
- v0 zaten arka planda Vercel''e deploy ediyor: "When you publish the website, V0 deploys it through Vercel in the background." (`i3Jw05xF`)
- Ekranlar: Overview (canlı URL, durum) · Settings → Domain · Deployments (başarılı/başarısız + build log) · Analytics · Speed Insights · Logs · Usage.
- **Otomatik deploy:** "every push to GitHub automatically triggers a new deployment."
- Ücretsiz hobby planda Speed Insights ve Web Analytics var ama **otomatik aktif değil** (Bölüm 5.4).

---', 'procedure', 'prototype', '1.5',
   2, 1473, 'e849bcb5c94739cd73c3f91bac42bf71bbb517298f927c469677140388d71049'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/06-prototip-motoru.md', '§2.1',
   '2.1 ⭐ UYGULAMA PLANI DOSYASI — motorun omurgası [KANIT]', 'Bu, 19 dersin en çok tekrarlanan tekniğidir. Beş ayrı derste geçiyor.

**Ne yapılır:** Kod yazılmadan önce repo''ya bir **markdown uygulama planı** yazdırılır, içinde **checklist** olur.

**Dersteki dosya adları `[KANIT]`:**
| Dosya | Ders | Ne için |
|---|---|---|
| `implementation_kickstart.md` | `jsVtU3rX` | ilk inşa planı |
| `implementation_update_visuals.md` | `MUYpgZss` | görsel yükseltme |
| `implementation_improvements.md` | `DkbEFBDI` | front-end iyileştirme listesi |
| `implementation_metadata.md` | `GsM5Mjkk` | metadata/OG düzeltmesi |

**Adlandırma kuralı `[HİPOTEZ]`:** `implementation_<konu>.md` — her iş paketi için ayrı dosya, üzerine yazma yok.

**⭐ NEDEN — dersin verdiği üç gerekçe `[KANIT]`** (`jsVtU3rX`):
> "the file becomes a reference document, a reset point if the AI drifts and a system anchor for future generations."

1. **Referans belgesi**
2. **AI sapınca dönülecek sıfır noktası** ← en önemlisi
3. **Sonraki üretimler için sistem çapası**

**⭐ Checklist zorunluluğu `[KANIT]`** (`MUYpgZss`):
> "Include a checklist so we can track progress across future chats and agents."

Checklist''in işlevi **sohbetler ve agent''lar arası devirdir.** Bu, Bölüm 2.3''teki "her faz yeni sohbet" kuralının çalışmasını mümkün kılan şeydir.

**⭐ PLANI ÖNCE COMMIT ET `[KANIT]`** (`DkbEFBDI` Cursor):
> "Before doing anything else, we commit this to GitHub. This is extremely important… This way, our plan lives permanently in the repo and can be reused by an AI agent later."

Sıra: **plan yaz → commit et → sonra uygula.** Uygulamadan önce commit edilmeyen plan, agent çöktüğünde kaybolur.', 'procedure', 'prototype', '2.1',
   4, 447, '87593ceb6e60b0536c9a95d0e8d261dc8cb5d910937f7c6daa7ef9bf0d11aa72'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/06-prototip-motoru.md', '§2.2',
   '2.2 ⭐ FAZ FAZ UYGULAMA [KANIT] · ders: oPSArTDh v0 implementation', '> "we''re not just asking V0 to build a website, we''re forcing it to create an implementation order as well. Think of it like a checklist we can follow."

**İki fayda `[KANIT]`:**
> "if anything breaks, we can return [to] the build phase by phase instead of regenerating the entire project. And if we want to update something later, we can tell the AI, focus on phase one only, code phase one only, then move to phase two, phase three, and so on."

> "This is one of the best strategies when you''re vibe coding with AI, because it allows you to save tokens and credits, and the most important, it keeps changes controlled and predictable."

**Kural:** Bir şey bozulduğunda **tüm projeyi yeniden üretme** — bozulan fazı yeniden çalıştır.
**Talimat kalıbı `[KANIT]`:** *"focus on phase one only, code phase one only"*', 'text', 'prototype', '2.2',
   2, 227, 'faeb051712ae8b1f5821349db3ae02cefd336f00822b9c1e3ce51b4f49de823a'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/06-prototip-motoru.md', '§2.3',
   '2.3 ⭐ HER FAZ İÇİN YENİ SOHBET — bağlam penceresi kuralı [KANIT] · ders: IleSxw3m Antigravity New Implementation Plan', '> "We don''t want to keep using the same chat because the longer the conversation gets, the bigger the context window becomes and the agent starts wasting tokens, remembering old stuff. So instead, on the top right click start a new conversation. Then drag and drop the new implementation plan into the file chat area and send one simple instruction. Let''s implement this. Go."

```
Yeni faz →  YENİ SOHBET AÇ
         →  <PLAN DOSYASI>''nı sohbete sürükle
         →  "Let''s implement this" / sadece şu bölümü uygula
```

**⭐ ÖLÇÜM `[KANIT]`** (`DkbEFBDI` Cursor):
> "All of this was achieved using roughly 35% of a single chat''s context window. That''s why this workflow is so powerful. When context starts filling up, we simply open a new chat, drag in the implementation file, and continue with the next section."

**Bu dosyadaki tek somut bağlam sayısıdır: bir plan bölümü ≈ tek sohbet bağlamının %35''i.**
Türetilmiş kural `[HİPOTEZ]`: bir sohbete **en fazla iki plan bölümü** sığar; üçüncüde yeni sohbet aç. ⚠️ Ders bu çıkarımı yapmıyor.

**Dosya referanslama `[KANIT]`** (`MUYpgZss`): "you can reference the file directly by using @mention, selecting the plan file or simply dragging the file into the chat."', 'procedure', 'prototype', '2.3',
   2, 337, 'd937949a4710d3879573f4e78d47369ffc62f472e5441958b908e9706b7bac5b'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/06-prototip-motoru.md', '§2.4',
   '2.4 ⭐ COMMIT DÖNGÜSÜ [KANIT] · ders: MUYpgZss Help! Gemini Part 3', '> "This is the loop you''ll follow every time. Make changes, make sure it works, commit sync. Don''t push broken work to GitHub."

```
DEĞİŞİKLİK YAP → ÇALIŞTIĞINI DOĞRULA → COMMIT → SYNC
```

**⭐ İki adım, tek değil `[KANIT]`** (`GsM5Mjkk` Metadata):
> "Important committing is step one. Syncing or pushing is step two. You need both."

**Yasak:** Bozuk işi GitHub''a itmek.

**Tam iş akışı `[KANIT]`** (`M71SLJTB` Antigravity Updates):
> "that''s the workflow. Plan. Commit. Implement in a fresh chat. Preview and push."

```
PLANLA → COMMIT ET → YENİ SOHBETTE UYGULA → ÖNİZLE → PUSH ET
```', 'gate', 'prototype', '2.4',
   2, 164, '0837c7b89c542976a0356605ec545bb1cf10e7bf8a1b9a6c004bd75cddb45487'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/06-prototip-motoru.md', '§2.5',
   '2.5 ⭐ MODÜLER DOSYA KURALI — 400–600 satır [KANIT] · ders: jsVtU3rX Help! Gemini Part 2', '> "For component architecture, we want modular component structure, separate files per major section and avoid single massive page file. So you want the preferred length to be 400 to 600 lines maximum. This keeps the AI within context limits and avoids refactoring later."

| Kural | Değer |
|---|---|
| Dosya başına satır | **maksimum 400–600** |
| Yapı | modüler bileşen, her ana bölüm ayrı dosya |
| Yasak | tek dev sayfa dosyası |
| Gerekçe | AI''ı bağlam limiti içinde tutar, sonradan refactor gerektirmez |

**Bu, transkriptteki tek kod-yapısı sayısıdır.**', 'gate', 'prototype', '2.5',
   0, 156, '9adc7714dbab115e01288f094e47d761467d3995dbba0a535392955703c2d410');

insert into skill_chunks (version_id, doc, section, heading, body, kind, engine, step, evidence_count, token_estimate, sha256)
values ((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/06-prototip-motoru.md', '§2.6',
   '2.6 ⭐ SCOPE KONTROLÜ — AI''ın her şeye dokunmasını engelleme [KANIT]', 'Üç ayrı teknik, üç ayrı ders:

| Teknik | Nasıl | Ders |
|---|---|---|
| **Bölüm hedefleme** | v0 Design mode''da bölüme tıkla → prompt sadece o bölüme gider. "this keeps edits precise and stops the AI from touching everything." | `Qa44gTpk` |
| **Faz kısıtı** | "implement only the visual design and polish section" | `DkbEFBDI` |
| **Koruma talimatı** | "you''re updating an existing website… and you do not want it to destroy what already exists" | `iu2eRkwf` |', 'procedure', 'prototype', '2.6',
   0, 129, '11b322aca4c8a4cda79b9e50881243b096760ca712e64398ba49d4539289edd5'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/06-prototip-motoru.md', '§2.7',
   '2.7 ⭐ "DON''T CODE" TALİMATI — öneri isterken kod üretmeyi engelle [KANIT]', 'Üç derste tekrarlanan kalıp:

> "let''s see what AI suggests to take it from premium to world class, but without writing any code yet. So I''m going to ask is there anything else we can do to improve our design? **Don''t code**" — `M71SLJTB`

> "we tell it to look at the website and suggest improvements, focusing only on the front end. No backend changes, **no coding yet, just brainstorming**." — `DkbEFBDI`

> "Don''t change any code yet. Only create the file." — `MUYpgZss`

**Kural:** Öneri/analiz istenirken **kod üretme yasağı açıkça yazılır.** Yazılmazsa model kod üretir ve kredi yanar.', 'text', 'prototype', '2.7',
   0, 165, 'e2aa3cd9aadbdf0f1324dff70387481c6c11d17a2d7ff3e925044487fe675074'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/06-prototip-motoru.md', '§2.8',
   '2.8 ⭐ OPERATÖR FİLTRESİ — AI önerileri seçilerek alınır [KANIT] · ders: M71SLJTB Antigravity Updates', '> "AI suggests some extras like cursor magnetic effects. We''re skipping that. It looks gimmicky and feels annoying. But we are keeping dynamic headlines, typewriter style, clean micro animations and subtle interactive polish."

> "I tell the AI I love all of these except the magnetic cursor effect. Create a new implementation plan for these changes"

**Kural:** AI''ın önerdiği her şey uygulanmaz. Seçim yapılır, **seçim planına yazılır**, plan uygulanır.
**Cümle kalıbı `[KANIT]`:** *"I love all of these except <X>. Create a new implementation plan for these changes."*

**Neden önemli `[HİPOTEZ]`:** Filtresiz uygulama hem token yakar hem `05-cerceve-motoru.md` §2.9''daki "en bariz yükseltme" kuralını ihlal eder — gösteriş efekti dönüşüm getirmez.', 'text', 'prototype', '2.8',
   1, 209, '07cafc146486ac524f05cc9839b9a2fdd82704571313f21f0d667115bac77b54'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/06-prototip-motoru.md', '§2.9',
   '2.9 ⭐ İNSAN GÖZETİMİ — çalışırken oku [KANIT] · ders: IleSxw3m', '> "Whilst it''s running, it''s still your job to read what the AI is doing and make sure the changes match your vision. If anything feels off, you can stop, adjust manually, then continue."

**Kural:** Agent çalışırken izlenir. Durdurma, elle düzeltme, devam etme hakkı operatörde kalır.', 'text', 'prototype', '2.9',
   0, 80, 'bd76f17f7cda1c90076f06bace5dd1e78764b38923bb902b802c011917242a06'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/06-prototip-motoru.md', '§2.10',
   '2.10 ⭐ CHECKLIST DOĞRULAMASI — ders bu hatayı canlı yakalıyor [KANIT] · ders: DkbEFBDI Cursor', '> "However, I''m noticing something important here. The checklist inside the markdown file wasn''t updated. So let''s tell the agent to update the checklist without removing anything from the file, only marking completed sections clearly."

**Kural:** Faz bittiğinde **checklist''in gerçekten güncellendiği doğrulanır.** Güncellenmediyse düzeltme talimatı verilir:
**Cümle kalıbı `[KANIT]`:** *"update the checklist without removing anything from the file, only marking completed sections clearly."*

**Neden kritik `[HİPOTEZ]`:** Checklist bir sonraki sohbetin tek devir aracıdır (Bölüm 2.1/2.3). Güncellenmezse sonraki agent aynı işi tekrar yapar.', 'text', 'prototype', '2.10',
   1, 180, 'af7f67d25d95446cf558ecbb78f2187688544390e8023b44bbc7341cb4ffdd4a'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/06-prototip-motoru.md', '§2.11',
   '2.11 ⭐ HATA KURTARMA — "double check the last implementation" [KANIT] · ders: Qa44gTpk v0 Website Tweaks', '> "if it doesn''t show up on the first attempt, don''t panic. We just tell it to double check the last implementation and make sure it''s actually applied to the header. Once it''s correctly applied, we can see the motion in the background."

**Kural:** Değişiklik görünmüyorsa ilk hamle yeniden üretmek **değil**, doğrulatmaktır.
**Cümle kalıbı `[KANIT]`:** *"double check the last implementation and make sure it''s actually applied to <hedef>."*', 'text', 'prototype', '2.11',
   1, 124, '627dfac5cbf29f58f5214a8a3e378a3586b6c127cabbf0700a7303de0cf7b559'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/06-prototip-motoru.md', '§2.12',
   '2.12 ⭐ İTERASYON DÖNGÜLERİ — platform tipine göre [KANIT]', '| Ortam | Döngü | Ders |
|---|---|---|
| Tarayıcı platformu (v0/Bolt/Loveable) | "Quick iterations, small control prompts, check the preview, repeat." | `Qa44gTpk` |
| IDE (Antigravity/Cursor) | "Prompt, review, accept, preview." | `MUYpgZss` |
| Tam çevrim | "Plan. Commit. Implement in a fresh chat. Preview and push." | `M71SLJTB` |

**Ortak yapı:** küçük adım → gözle doğrula → tekrarla. **Büyük tek hamle yok.**', 'procedure', 'prototype', '2.12',
   0, 116, 'a3e6d70032bb10780ce2df29bcf57c4739f5b7507697e01bbda6decd677ad025'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/06-prototip-motoru.md', '§2.13',
   '2.13 ÇALIŞMAYAN YÖNTEMLER — yasak listesi', '| Yasak | Neden `[KANIT]` | Ders |
|---|---|---|
| Bir şey bozulunca tüm projeyi yeniden üretmek | faz faz dönmek varken | `oPSArTDh` |
| Tek uzun sohbette devam etmek | "the agent starts wasting tokens, remembering old stuff" | `IleSxw3m` |
| Tek dev sayfa dosyası | bağlam limitini aşar, refactor gerektirir | `jsVtU3rX` |
| Ücretli araç içinde planlama yapmak | plan harici LLM''de bedava | `VD3XtFoP` |
| Layout''u prompt''la ürettirmek (template varken) | Figma import 0 token | `iu2eRkwf` |
| Bozuk işi GitHub''a itmek | "Don''t push broken work to GitHub" | `MUYpgZss` |
| Öneri isterken "don''t code" yazmamak | model kod üretir, kredi yanar | `M71SLJTB` |
| Secrets''i repo''ya koymak | "Don''t upload secrets to repositories" | `jWuMdzC4` |', 'gate', 'prototype', '2.13',
   1, 206, 'e6e846162faae60ba03fe6a8b560a0ff50c44c2e883879c6fe324f61ea8c70cb'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/06-prototip-motoru.md', '§2.14',
   '2.14 ⚠️ GÜVENLİK KURALI ve TRANSKRİPT İÇİ ÇELİŞKİ [KANIT]', '**Kural olarak söylenen `[KANIT]`** (`jWuMdzC4` An Introduction To Antigravity):
> "One final note on Safety[:] AI enabled IDEs can be powerful. Don''t give an agent permission to run destructive terminal commands without you reading them first. Keep anything that''s auto run or turbo style features off unless you fully trust what you''re doing. Take it from me."

**Eğitmenin kendi davranışı `[KANIT]`** (`DkbEFBDI` Cursor):
> "Because I''ve allowed automatic command execution, it doesn''t pause for approval each time."

⚠️ **Bu bir çelişkidir ve gizlenmiyor.** Çözüm: `jWuMdzC4`''teki ifade **kural olarak** ("Take it from me"), `DkbEFBDI`''deki ifade **bir gözlem olarak** sunuluyor. **Kural kazanır: otomatik komut çalıştırma kapalı tutulur.**

**Ek güvenlik kuralları `[KANIT]`** (`jWuMdzC4`):
- `node_modules` GitHub''a itilmez — "intentionally not pushed to GitHub because it''s massive and it gets regenerated automatically."
- `.env` GitHub''a itilmez — "your env file where private APIs and credentials live. This should also be excluded from GitHub. Don''t upload secrets to repositories. Keep them local and private."

---', 'text', 'prototype', '2.14',
   3, 314, '52b17c9a1c4172749432588e3d5188a74d0ff38d80a40bb4cbe7829f2e9d1018'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/06-prototip-motoru.md', '§3',
   '3. LLM''E YARDIM ETTİRME (Help! Gemini) — prompt/hata çözme prosedürü', 'Bu üç ders (`VD3XtFoP` · `jsVtU3rX` · `MUYpgZss`) birlikte **prompt mühendisliği prosedürüdür.** Sırayla çalıştırılır.', 'procedure', 'prototype', '3',
   0, 33, 'f0fa6e10f400fdd9460ccac5ed545b974f83d60770241567d332ef72778e2e26'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/06-prototip-motoru.md', '§3.1',
   '3.1 ⭐ AŞAMA 1 — HARİCİ LLM''DE PROMPT KUR (bedava) [KANIT] · ders: VD3XtFoP Help! Gemini Part 1', '**Neden dışarıda `[KANIT]`:**
> "it''s always a good idea to have a conversation with AI first. This helps us plan the website properly before spending credits inside our applications, especially when this initial planning step is completely free."

**Adım 1 — rol ata `[KANIT]`:**
> "We begin by assigning the AI a clear role. For example, act as an expert web designer. This immediately frames how the AI should think, respond and structure its output."

**Adım 2 — tam olarak ne inşa edildiğini tanımla `[KANIT]`:**
Dersteki örnek: *"build a front end only website prototype using V0 by Vercel for a personal trainer business. This is only a prototype, not a live production website."*
İçermesi gerekenler: hedef araç · niş · **prototip olduğu, canlı üretim olmadığı** · tek CTA ve tek dönüşüm hedefi.

**Adım 3 — üç şey iste `[KANIT]`:**
> "We request three things. Number one, create a fictional person for the prototype. Number two, suggest modern design best practices. Number three, recommend the ideal team [tech] stack."

Aynı anda kısıt yaz `[KANIT]`: "At this stage we explicitly state front end only. No back end, no email systems, no dashboards, no integrations, just structure, layout and design logic."

Dersteki çıktı örnekleri `[KANIT]`:
- Persona: "Name, personality, brand tone, target audience."
- Tasarım pratikleri: "Dark mode is trending strongly in fitness websites. Strong contrast buttons are required for conversion. Use the rule of three for program benefits. Three clean columns outperform long text blocks and add micro interactions such as a subtle hover animation to create a premium feel."
- Stack (v0 dendiği için): "next.JS, tailwind, CSS icon libraries and lightweight animation support. This aligns perfectly with how V0 generates code."

⚠️ **Bu tasarım pratikleri fitness nişine ve o ana aittir — kural değil, çıktı örneğidir.**

**Adım 4 — kickstart prompt''u ürettir `[KANIT]`:**
> "we now ask AI to generate a complete kickstart prompt. Include the fictional person, include brand tone, include layout structure, include CTA placement. This will allow V0 to build the site correctly on the first generation"

**Adım 5 — katman katman zenginleştir `[KANIT]`** — ders bu sırayı veriyor:
```
1. footer önerileri + layout seçenekleri  → birini seç
2. program özellikleri + fiyat yapısı + garanti dili
   ("This gives the website realistic offer logic instead of placeholder text")
3. testimonial + öncesi/sonrası + kısa dönüşüm hikâyeleri
   (→ ayrı bir social proof bölümü olarak)
4. FAQ + itiraz karşılama metni + yaygın alıcı endişeleri
   ("This completes the conversion structure of the page")
```

**⭐ Adım 6 — BAĞLAM LİMİTİ ÇÖZÜMÜ `[KANIT]`:**
> "When asking AI for the full prompt, you may notice it often summarizes instead of outputting everything. This happens due to context limits. If that occurs, simply copy each generated section, paste them together manually and compile the full prompt yourself. This gives you maximum control and precision."

**Kural:** LLM tam prompt''u özetliyorsa bu bir hata değil, bağlam limitidir. Çözüm: **bölümleri tek tek al, elle birleştir.** Yeniden istemek çözüm değildir.

**Aşamanın amacı `[KANIT]`:**
> "This ensures fewer generations, lower credit usage, cleaner output and a better design on the first build."', 'procedure', 'prototype', '3.1',
   10, 917, '0632cf4ad5966b27c9db3c1161a5a75f50256730e4ea77da1c7bf5c8b2435b45'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/06-prototip-motoru.md', '§3.2',
   '3.2 ⭐ AŞAMA 2 — İNŞA ARACININ İÇİNDE ANALİZ GEÇİŞİ [KANIT] · ders: jsVtU3rX Help! Gemini Part 2', '**Ayar `[KANIT]`:** "select V0 Mini, enable instructions, plan mode and plan mode is critical here. We are not building anything yet. Our goal is analysis only."

**Plan modunun yaptığı `[KANIT]`:**
> "It allows us to review the implementation plan, identify any missing information, detect logical gaps and improve structure before writing any code. This means no components, no layouts, no UI and no wasted credits."

**⭐ BİREBİR TALİMAT BLOĞU — ezberle `[KANIT]`:**
> "do not generate code, do not implement components, review the implementation plan only[,] identify missing information, ask clarifying questions if needed, and focus entirely on analysis."

Ayrıca: "We also want to enable the option to enhance the prompt."

**Çıktı `[KANIT]`:** "well defined sections, identified gaps, critical missing elements and recommendations before implementation."

**⭐ Aşama 3 — aracın sorularını cevapla.** Ders bu cevapları **karar kategorileri listesi** olarak veriyor. Bu liste, prototip spesifikasyonunun kontrol listesidir `[KANIT]`:

| Kategori | Dersteki karar |
|---|---|
| Styling | glassmorphism kart efektleri, dark tema onayı, renk kontrastı sonra doğrulanacak |
| Typography | **tek font**, tercihen Inter ya da Geist, tüm bileşenlerde tutarlı |
| Responsive | masaüstü + tablet + mobil tam responsive, burger menü, mobil navigasyon eksiksiz |
| Animations | ince animasyon, hover, scroll geçişleri, **yalnızca mikro etkileşim, ağır hareket yok** — "premium and minimal" |
| Imagery | şimdilik placeholder |
| **CTA stratejisi** | **tek CTA · e-posta yakalama yok** · CTA modal iletişim formu açar · yumuşak yukarı kaydırma |
| Component architecture | modüler, ana bölüm başına ayrı dosya, **400–600 satır maks.** |
| State | state management yok, backend yok, veri kalıcılığı yok |
| Color | **tek accent renk**, butonlarda/vurgularda/CTA''da tutarlı; dark mode için metin kontrastı dinamik ayarlanır |
| SEO/metadata | temel yapı: sayfa başlıkları, meta açıklamaları, temiz semantik layout |
| Layout | tek layout — tam genişlik, tek sayfa (çoklu layout seçenekleri kaldırılır) |

**Son talimat `[KANIT]`:**
> "before writing any UI code, we want to ask V0 to create an implementation plan using markdown and save it as implementation kickstart md."

**Çıktı `[KANIT]`:** "V0 generates an implementation_kickstart.md, a package JSON, no UI code, no components, no wasted credits."

**⭐ MALİYET ÖLÇÜMÜ `[KANIT]`:**
> "In fact the total usage is 0.23 credits and that confirms plan mode works, analysis is cheap and execution is where credit actually matters."

**Aşama 4 — uygulamaya geç `[KANIT]`:**
> "we will disable plan mode, switch to V0 Max, begin implementing the website and build directly from the implementation plan. And what this is going to do is going to ensure a clean structure, minimal hallucination and maximum output per credit."

```
ANALİZ  → hafif model (v0 Mini) + plan modu AÇIK   → ucuz
UYGULAMA → güçlü model (v0 Max) + plan modu KAPALI → pahalı, plandan çalışır
```', 'procedure', 'prototype', '3.2',
   9, 835, '442e554c684bb9905fd2c646823501e04e9e0239599690b83a7be59bab759841'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/06-prototip-motoru.md', '§3.3',
   '3.3 ⭐ AŞAMA 3 — IDE İÇİNDE AGENT PROSEDÜRÜ [KANIT] · ders: MUYpgZss Help! Gemini Part 3', '**⭐ BİREBİR PLAN TALEBİ ŞABLONU `[KANIT]`:**
> "create an implementation plan for this update. Call it implementation update visuals MD. Do not change any code yet. Only create the file. Include a checklist so we can track progress across future chats and agents."

Dört parça: **planı oluştur · dosya adını ver · kod değiştirme · checklist ekle.**

**Uygulama talimatı `[KANIT]`:** "implement the plan and update the checklist as you go."

**Commit mesajı örnekleri `[KANIT]`:**
- "created implementation plan to upgrade visuals" (`MUYpgZss`)
- "created implementation plan for storytelling and conversion upgrades" (`M71SLJTB`)
- "Enable Vercel web analytics" (`LjQsq9C8`)

Kalıp `[HİPOTEZ]`: fiil + ne yapıldığı, tek satır, açık.', 'text', 'prototype', '3.3',
   3, 204, '23337c7fc0e095553a4fa29830065aa936ca9200856cda687d5b01bbe84e2ff0'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/06-prototip-motoru.md', '§3.4',
   '3.4 HATA/TIKANMA PROSEDÜRÜ — bu 19 derste ne var, ne yok', '**Var olan üç prosedür `[KANIT]`:**

| Durum | Prosedür | Ders |
|---|---|---|
| Değişiklik önizlemede görünmüyor | "double check the last implementation and make sure it''s actually applied to <hedef>" — yeniden üretme | `Qa44gTpk` |
| Üretimde site tuhaf davranıyor ama build başarılı | Vercel → Logs. "logs are useful when something breaks in production. If your build succeeds but the site behaves weirdly, logs are usually where you start." | `PhtYKvql` |
| Deployment başarısız | Vercel → Deployments → deployment''a tıkla → build log''ları oku. Git author hatası için Bölüm 5.6. | `PhtYKvql` · `GsM5Mjkk` |

**⚠️ Yok olan:** Bu 19 derste **yapılandırılmış soru sorma formatı yok.** O format `KvPytDLe` ve `uIzvbJ3p` derslerinde var — bkz. **§07 Bölüm 3.4** ve **§05 Bölüm 5.8** (5 alanlı format: ne inşa ediyorsun / hangi adımdasın / ne bekledin / ne oldu / ekran görüntüsü). Prototip inşasında tıkandığında o formatı kullan.

---', 'procedure', 'prototype', '3.4',
   1, 260, '5a7d725ff2ddb1b6a830fd49fac57daf9fce4b2063467fb1aa50c2d21b75f6da'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/06-prototip-motoru.md', '§4.1',
   '4.1 ⭐ TEMEL İLKE — analiz ucuz, uygulama pahalı [KANIT] · ders: jsVtU3rX', '> "analysis is cheap and execution is where credit actually matters"

**Kural:** Tüm düşünme, planlama, boşluk tespiti, mimari kararı **en ucuz katmanda** yapılır. Kredi yalnızca kod üretimine harcanır.

Katman sırası (ucuzdan pahalıya):
```
1. Harici LLM (ChatGPT/Gemini/Claude/Grok)  → BEDAVA
2. Figma community template import          → 0 TOKEN
3. Enhance Prompt (Bolt)                    → "a free boost"
4. Plan modu / hafif model (v0 Mini)        → çok ucuz (0.23 kredi ölçüldü)
5. Yerel IDE (Antigravity)                  → "usually far cheaper"
6. Güçlü model uygulama (v0 Max, Bolt build)→ PAHALI
```', 'procedure', 'prototype', '4.1',
   0, 170, '09d269c35d54eb06f5f25598754af808e3a4fe846c82b5a701f9ecbb7deb4c50'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/06-prototip-motoru.md', '§4.2',
   '4.2 ⭐ DERSİN VERDİĞİ TÜM SAYILAR [KANIT]', '| Sayı | Ne | Ders |
|---|---|---|
| **5 kredi** | v0 ücretsiz hesap toplam kredisi — "On the free account we have five credits total, so we want to be efficient" | `jsVtU3rX` |
| **0.23 kredi** | v0 plan modu analiz geçişinin toplam tüketimi | `jsVtU3rX` |
| **2.1 kredi** | Tam site inşasından sonra kalan v0 kredisi — "we still have 2.1 credits left, so we''re in a good spot" | `oPSArTDh` |
| **~19.000 token** | Bolt''ta tek prompt''la site üretildikten sonra kalan günlük token — "we''ve managed to almost do everything with one prompt, leaving us with about 19,000 tokens" | `DQClDGXY` |
| **0 token** | Figma → Bolt import maliyeti — "Importing from Figma doesn''t use any tokens" | `iu2eRkwf` |
| **~$20/ay** | Cursor ücretli plan, Auto Mode''da sınırsız dev completion | `DkbEFBDI` |
| **~%35** | Bir plan bölümünün tek sohbet bağlam penceresindeki payı (Cursor) | `DkbEFBDI` |
| **400–600 satır** | Dosya başına maksimum uzunluk | `jsVtU3rX` |

**Bu sekiz sayı dışında bu 19 derste sayı yoktur.** Bolt''un günlük token tavanı, Loveable''ın günlük kredisi ve aylık tavanı, v0 modellerinin token payları — **ders bu sayıları vermiyor.**', 'procedure', 'prototype', '4.2',
   0, 316, '791e35e9714e3b31d344c66f9c228e5d3ac3a021c37615cfbdf2073a55ff800d'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/06-prototip-motoru.md', '§4.3',
   '4.3 ⚠️ PLAN MODU HER ZAMAN UCUZ DEĞİL [KANIT] · ders: DQClDGXY Bolt Tokenomics', '> "we switch to plan mode and ask. It looks too raw. The background is plain. What would you suggest to make it modern and dynamic? But even in plan mode, tokens are still getting used and we hit zero for the day."

**Bu, Bölüm 4.1''deki kurala önemli bir istisnadır:**

| Platform | Plan modu maliyeti | Kaynak |
|---|---|---|
| v0 | çok ucuz (0.23 kredi ölçüldü) | `jsVtU3rX` |
| **Bolt** | **token harcar — plan modunda günlük limit sıfırlandı** | `DQClDGXY` |

**Kural:** Plan modunun ucuzluğu platforma bağlıdır. **Bolt''ta plan modunu bile idareli kullan.** En güvenli yol her zaman **harici LLM''de planlamaktır** (Bölüm 3.1).

**Not `[KANIT]`:** Token bitse bile plan çıktısı değerlidir — "The plan[''s] return is still valuable." Ders o plandan çıkan önerileri sayıyor: "more atmospheric background depth, stronger hero design, better card container styling, subtle motion and micro interactions, improved typography and visual hierarchy."', 'procedure', 'prototype', '4.3',
   1, 263, '5374d639eb2d60988aee6fa4479201285b9b56d7f534138b3a6b613583e5a595'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/06-prototip-motoru.md', '§4.4',
   '4.4 ⭐ TÜKENME KURALI — durma, kodu taşı [KANIT] · ders: DQClDGXY Bolt Tokenomics', '> "When you use Vibe coding apps, it''s easy to burn your daily tokens fast, especially on free tiers. How we keep moving even when tokens run out, **we don''t stop, we move the code.** The solution is to push the project to GitHub."

> "Now you own the code base and you can pull it into another platform that still has tokens or credits available… [and] keep improving it without waiting for tomorrow''s tokens to reset."

```
TOKEN/KREDİ BİTTİ
   │
   ├── ❌ YAPMA: yarını bekle
   ├── ❌ YAPMA: abonelik al
   │
   └── ✅ YAP:  GitHub''a it → kredisi olan başka araçta aç → devam et
```

Aynı kural Cursor dersinde tekrarlanıyor `[KANIT]` (`DkbEFBDI`):
> "you''ll never be locked into one tool. If you run out of credits on cursor, you commit your changes to GitHub and open the exact project in Antigravity. You don''t need to clone again, just open the folder on your machine and continue working from there. This is the real advantage of owning your own code and using GitHub as a central source of truth."

**⭐ Bu kural, GitHub''ın neden zorunlu olduğunun tek gerekçesidir.** GitHub bir yedekleme değil, bir **kredi arbitrajı altyapısıdır.**', 'procedure', 'prototype', '4.4',
   1, 317, 'b015e933437f9a05816e03ff6a13b1d8cdbaa475f70d4a649e83af217b4f6ab3'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/06-prototip-motoru.md', '§4.5',
   '4.5 MODEL SEÇİMİ MALİYET KURALI [KANIT]', '| Durum | Model | Ders |
|---|---|---|
| Küçük düzenleme | hafif model — "if you''re only going to make small edits, you can use a lighter model and save credits" | `WRMLHNKa` |
| Analiz/plan | v0 Mini + plan modu | `jsVtU3rX` |
| Uygulama | v0 Max, plan modu kapalı | `jsVtU3rX` |
| IDE''de genel iş | Antigravity: Gemini 3 Flash fast mode · Cursor: **Auto Mode** — "For almost everything, Auto Mode is more than enough" | `MUYpgZss` · `DkbEFBDI` |
| Maksimum güç modelleri | Cursor''da ekstra ücretli — sadece gerektiğinde | `DkbEFBDI` |', 'procedure', 'prototype', '4.5',
   0, 149, 'bdff9c2311028bd2a3dd7c5cfc45dc0a541a9a126302fd3faf1fd4d3889015fd'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/06-prototip-motoru.md', '§4.6',
   '4.6 ÖDEME KARARI — ne zaman para verilir', '**Bu dosyadaki tek fiyat karşılaştırması `[KANIT]`** (`DkbEFBDI`):
> "paying around $20 per month for Cursor gives you unlimited dev completions through Auto Mode. That''s significantly better value than paying the same amount for platforms like Lovable or Bolt whilst remaining heavily restricted."

**Kural:** Ödeme yapılacaksa **IDE''ye** yapılır (sınırsız completion), tarayıcı platformuna değil (kısıtlı kalırsın).

⚠️ **Ama önce abonelik kapısı geçilir.** `07-lead-finder-motoru.md` Bölüm 5.3: abonelik yalnızca workflow **kanıtlanmışsa** alınır — lead üretebiliyor + prototip üretebiliyor + outreach çalıştırabiliyor + görüşme alabiliyor. Dördü birden yoksa $20 bile harcanmaz.

**Ücretsizlik iddiası `[KANIT]`** (`EakaQRQA` Vibecoding · `LjQsq9C8`):
> "you''ll learn how to build websites using multiple vibe coding tools, completely free"
> "all without paying for hosting"', 'text', 'prototype', '4.6',
   2, 245, '45480e2e199c45d2442138f54513dc8a268b7216592b0686dd71e461dc20abd0'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/06-prototip-motoru.md', '§4.7',
   '4.7 ÜCRETSİZ KATMANIN BİLİNEN SINIRLARI [KANIT]', '| Sınır | Platform | Ders |
|---|---|---|
| Platform markası kaldırılamaz | v0 free plan — "Because you''re on the free plan, you won''t be able to remove the platform branding. That''s normal." | `i3Jw05xF` |
| Figma import premium gerektirir | v0 | `WRMLHNKa` |
| Tek varsayılan agent | Bolt free | `DQClDGXY` |
| Çoklu git kullanıcısı desteklenmez | Vercel free — "Multiple git users are supported on paid Vercel plans, but on the free plan it''s safest to keep everything under the same git ID" | `PhtYKvql` |
| Takım izniyle git author sorunu çözülemez | Vercel free | `GsM5Mjkk` |

**⭐ Marka sınırının çözümü ücretli plan değil, Vercel''den deploy etmektir (Bölüm 5.3).**

---', 'procedure', 'prototype', '4.7',
   0, 189, 'ebcce910b5ce5432db6cd5aa95eb2990d707dc154e3eb9d89e3ba856d337ce1d'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/06-prototip-motoru.md', '§5.1',
   '5.1 ⭐ ZİNCİRİN TAMAMI [KANIT] · ders: LjQsq9C8 Back In Vercel', '> "that''s the full loop. We built the website using Lovable, improved it using Cursor, synced everything to GitHub, imported the project into Vercel, deployed it with a clean domain, removed any platform branding and enabled analytics, all without paying for hosting. Your code lives in GitHub, so you own it and you can edit it using any IDE you want. Now you have a professional brand free website link that you can send to prospects."

```
İNŞA (v0/Bolt/Loveable)
   ↓
GELİŞTİR (Antigravity/Cursor)
   ↓
GITHUB  ← kaynak doğruluk
   ↓
VERCEL (GitHub''dan import)  ← temiz alan adı, marka yok
   ↓
ANALYTICS + SPEED INSIGHTS
   ↓
METADATA / OG GÖRSELİ  ← ⚠️ atlanırsa zincir kapanmaz
   ↓
<CANLI URL> → outreach''e girer
```', 'procedure', 'prototype', '5.1',
   0, 202, 'b6ec5d1c1a5901adc8c9227cfba5c963354a7d2ae200dfe652a38b799774e16d'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/06-prototip-motoru.md', '§5.2',
   '5.2 GITHUB — kaynak doğruluk [KANIT] · ders: isfZrDYf Github', '- Her araçtan gelen push bir repo''da birikir; repo public/private olabilir.
- Commit geçmişi = proje geçmişi. "GitHub stores your project history. That means you can view older versions of your project. You can download the code at any point in time."
- Tek başına çalışıyorsan **main branch yeterlidir.**
- Kod indirme iki yol: Code → Download ZIP, ya da repo URL''sini kopyalayıp clone.

**⭐ Sahiplik cümlesi `[KANIT]`:** "once your project is synced with GitHub, you effectively own the code in a portable way. You can open and edit the same repo in other tools later, as long as they are connected to GitHub."', 'procedure', 'prototype', '5.2',
   1, 170, 'd362648ebcd8e0c3692fbdd7242c48f6c5c024c44b6584b57fb5adf693f41209'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/06-prototip-motoru.md', '§5.3',
   '5.3 ⭐ VERCEL''DEN DEPLOY — platform markasını kaldırma [KANIT] · ders: LjQsq9C8 Back In Vercel', '**İki yol var, ders birini tercih ediyor:**

| Yol | Sonuç |
|---|---|
| ❌ Platformun kendi Publish butonu (v0/Bolt/Loveable) | Ücretsiz planda **platform markası kalır** (`i3Jw05xF`) |
| ✅ **Vercel → Add New Project → Import Git Repository** | **Marka yok** |

> "Here''s the main advantage of deploying this way. When you deploy through Vercel from your GitHub repository, your website doesn''t show built with levelpool or built with v0 or built with boat anywhere on the page. So you''re no longer advertising the tool you use[d] to build it, so your prospect only sees your website."

*(⚠️ "levelpool" = **Lovable**, "boat" = **Bolt** — transkriptte ASR bu iki platform adını bozmuş. Alıntı birebir korundu; okurken düzeltilerek okunur.)*

**Kural `[HİPOTEZ]`:** Prospect''e gönderilecek her prototip **Vercel''den GitHub import ile** deploy edilir. Platform markası taşıyan bir link outreach''e girmez — `05-cerceve-motoru.md` §3.6''daki "yetkinlik gösterir" işlevini zayıflatır.

**Ayrıntılar `[KANIT]`:** proje adını aynı tut (organizasyon için) · Vercel framework''ü otomatik algılar · front-end prototipte environment variable gerekmez · deploy sonrası Vercel app alan adı gelir, custom domain sonradan eklenebilir.', 'procedure', 'prototype', '5.3',
   1, 339, 'd9e27276f6f05eb04342b4cb1e8d457ea167e0fb01233c611799cf81109ff757'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/06-prototip-motoru.md', '§5.4',
   '5.4 ANALYTICS ve SPEED INSIGHTS — otomatik değil [KANIT]', '**Web Analytics** (`LjQsq9C8`):
> "Web analytics is included in the free plan, but it doesn''t activate automatically. It basically tells you to install a package and add a react component."

Prosedür: paket kurulumu + component ekleme işini **agent''a devret** — "Enable Web analytics for this Vercel project, install the required package and add the component in the correct location." → agent `package.json`''u günceller, install komutunu çalıştırabilir (izin isterse onayla) → commit + sync → **Vercel otomatik yeniden deploy eder** → sonra **gerçek trafik üret:** "Open the live site, refresh it, click around a little scroll, interact with the page just enough to produce activity, then go back to Vercel Analytics."

**Speed Insights** (`PhtYKvql`) — eğitmenin açık tavsiyesi `[KANIT]`:
> "enabling Speed Insights inside the Vercel agent is something I recommend every single one of you do."

Vercel Agent yolu: "Implement with Vercel Agent" → Vercel **otomatik GitHub PR açar** → PR''ı GitHub''da aç → değişen dosyaları incele → draft ise "Ready for Review" → Approve and Submit Review → Merge → Create a Merge Commit → main güncellenir → Vercel otomatik yeni deployment tetikler → doğrulama için siteyi aç, yenile, tıkla, Vercel''e dön.', 'procedure', 'prototype', '5.4',
   1, 345, '19522c01a2330debcce89ffda3273994a635844c7f80a4c8072c5c8244430370');

insert into skill_chunks (version_id, doc, section, heading, body, kind, engine, step, evidence_count, token_estimate, sha256)
values ((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/06-prototip-motoru.md', '§5.5',
   '5.5 ⭐ METADATA KAPISI — zincirin en sık atlanan halkası [KANIT] · ders: GsM5Mjkk Metadata', '**Problem `[KANIT]`:**
> "Even though you removed the Built with Bolt badge by deploying through Vercel, the site still carries Bolt''s preview image when it gets shared… The page might look clean on the web, but the preview on Google, Twitter, X, Facebook and LinkedIn still shows the Bolt thumbnail. That''s a problem because your prospect might see the platform branding before they even click the link."

**⭐ Bu, outreach için kritik bir kuraldır:** Prospect linki paylaşımda/önizlemede görür — **tıklamadan önce.** Sayfadaki markayı kaldırmak yetmez.

**Doğrulama aracı `[KANIT]`:** **metatags.io** — "Copy the live URL and paste it into metatags IO. If you still see a Bolt preview image that confirms the metadata hasn''t been configured correctly in your code base."

**Düzeltme prosedürü `[KANIT]`:**
```
1. IDE''de aç, yerelde çalıştır (npm install → npm run dev), hata yoksa devam
2. Agent''a görevi anlat: "the site is currently showing Bolt previews when
   shared and we want to replace it with our own preview image. We want proper
   metadata across search and social platforms."
3. "focus only on metadata. Create a markdown implementation plan named
   implementation_metadata.md. Don''t change any code yet."   ← Bölüm 2.1
4. OG görseli: Antigravity''nin browser aracıyla snapshot alınabilir
   ("If you click the Chrome icon, the agent can open the site and if needed,
    take a snapshot for your open graph image")
   → agent public klasörü oluşturur, görseli oraya koyar (og.png / social.png
     / og_image.png). Beğenmezsen elle değiştir — DOSYA ADINI KORU
     ("Just keep the file name so you don''t have to rewrite anything in the code")
5. "implement and update the checklist as it goes"
6. Agent''ın tipik olarak yaptıkları:
   · site metadata (title + description)
   · Open Graph tag''leri (Facebook, LinkedIn)
   · Twitter card metadata (X)
   · favicon + bazen Apple touch icon (mobil)
7. Accept → COMMIT → SYNC (iki ayrı adım)
8. Yeniden metatags.io''da doğrula
```

**Favicon ayrı bir iştir `[KANIT]`:**
> "The fav icon, that small icon in the browser tab, is separate to the open graph image. If you update the fav icon in your public folder and wire it up correctly in metadata, then redeploy it, you''ll see [the] update on refresh. Sometimes you may need a hard refresh because favicons cache are aggressive."

**Kapanış kuralı `[KANIT]`:**
> "That''s how your site looks like a real product and not a template built in someone else''s tool. Now go build, publish, clean and sell."', 'gate', 'prototype', '5.5',
   5, 697, 'c90fa9b30b2ff1d8620887bfd887f34d475746007bd1de2ac9fe4c35307faed4'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/06-prototip-motoru.md', '§5.6',
   '5.6 ⭐ DEPLOYMENT HATASI — git author uyuşmazlığı [KANIT] · ders: GsM5Mjkk · PhtYKvql', '**Hata mesajı (birebir) `[KANIT]`:**
> "the git author must have access to the project on Vercel to create deployments"

**Ne zaman olur `[KANIT]`:** "This happens a lot when you code from a secondary account. Even if you''re a collaborator on the GitHub repo. And if you''re on a free tier of Vercel, you can''t always fix this cleanly with team permission."

⚠️ **Bu, `07-lead-finder-motoru.md` Bölüm 4''teki "free email aikido" (çoklu hesap) pratiğinin doğrudan yan etkisidir.** Çoklu hesapla çalışıyorsan bu hatayı alacaksın.

**Çözüm `[KANIT]`:**
```
Proje klasöründe terminal aç:
  git config --local user.name  <githubkullanıcıadın>
  git config --local user.email <githubemailin>
     ← Vercel projesinin SAHİBİ olan hesabın bilgileri

Sonra: küçük bir değişiklik yap → commit → push
Doğrula: GitHub''da son commit''in author''ı doğru görünüyor mu?
Vercel → Deployments → son deployment yeşil mi?
```

**Önleyici kural `[KANIT]`** (`PhtYKvql`):
> "make sure the git user and email configured in the project belong to the owner of the Connected GitHub account. Otherwise, Vercel may reject automatic deployments… on the free plan it''s safest to keep everything under the same git ID."', 'procedure', 'prototype', '5.6',
   4, 329, '1b185c250922160801cc96198a3d5647a77cc760b20cb9be7bd2af85f40a7aa6'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/06-prototip-motoru.md', '§5.7',
   '5.7 YEREL ÇALIŞTIRMA — iki komut [KANIT] · ders: jWuMdzC4 · DkbEFBDI', '```
npm install   → bağımlılıkları kur (node_modules oluşur, GitHub''a itilmez)
npm run dev   → dev sunucusunu başlat → localhost:<port>
```
Port: Antigravity''de "usually something like localhost with a port number"; Cursor''da "usually port 8080."

**Ne zaman kullanılır `[KANIT]`:** metadata işinden önce doğrulama — "Run it locally if you want, just to make sure there are no errors. NPM install, then NPM run Dev. If it runs clean, we''re good." (`GsM5Mjkk`)', 'procedure', 'prototype', '5.7',
   1, 128, '1205172a28a0ff1e232a2b57b0920b4b08fda40f6e37512d5fe9eaf0addf5d61'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/06-prototip-motoru.md', '§5.8',
   '5.8 SENKRONİZASYON DAVRANIŞI — çoklu araç aynı repo [KANIT]', 'Bolt aynı repo''ya bağlıysa `[KANIT]` (`M71SLJTB`): "Because [Bolt] is connected to the same GitHub repo, the plan file shows up there too. Meaning whatever we do in GitHub through Antigravity will stay synced across platforms."

Yayınlarken çakışma uyarısı `[KANIT]` (`IleSxw3m`): "When you try to publish, Bolt''s going to warn you the code changed elsewhere and that''s expected. Don''t worry about it. So you select Save and overwrite existing project update."

**Tam döngü `[KANIT]`** (`IleSxw3m`):
> "That''s the workflow. Kickstart[] in Bolt, update in Antigravity, push to GitHub[,] Bolt [or] Vercel pulls the latest and publishes."

---', 'text', 'prototype', '5.8',
   3, 178, '8ce15748ac7b056b55126e464bac4a5ab678ae1e4336e04ba1d30529d9f10c24'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/06-prototip-motoru.md', '§6',
   '6. TIKLAMA TARİFİ OLARAK KALAN, MOTORA GİRMEYENLER', 'Aşağıdakiler transkriptte **var** ama motora **girmedi** — çünkü karar kuralı değil, arayüz tarifidir. Bunlar **ders izlenerek öğrenilir** ve arayüzler değiştikçe eskir.', 'text', 'prototype', '6',
   0, 47, '4e41384bb591dc7c8a4e76187db01c31163b09858dd8ab965cf1bc59d860499c'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/06-prototip-motoru.md', '§6.1',
   '6.1 Hesap açma ve kurulum adımları', '| İçerik | Ders |
|---|---|
| v0 kayıt olma, "accept and continue" | `WRMLHNKa` |
| GitHub hesabı açma (kullanıcı adı, ülke, submit) | `isfZrDYf` |
| Figma hesabı açma, Google ile devam, welcome flow, free starter plan seçimi | `iu2eRkwf` |
| Antigravity indirme, OS seçimi, installer adımları, "Install IDE" düğmesi | `jWuMdzC4` |
| Cursor indirme (cursor.com), Google ile giriş, onboarding, GitHub yetkilendirme | `DkbEFBDI` |
| Loveable "get started", GitHub bağlama (settings, sol alt) | `MLSehBmm` |
| Bolt.new hesap açma | `DQClDGXY` |', 'procedure', 'prototype', '6.1',
   0, 151, '7d8984e31b36e51d40aeb1537f73551602919a9cb681b7bc4e93b06fbc600742'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/06-prototip-motoru.md', '§6.2',
   '6.2 Menü konumu ve arayüz gezinme', '| İçerik | Ders |
|---|---|
| v0 sol menü (design systems, presets, templates, community examples) | `WRMLHNKa` |
| v0 Design mode''un nerede olduğu, kaydet/sıfırla düğmeleri | `Qa44gTpk` |
| Bolt sol sidebar (settings, subscription, önceki projeler, yeni chat) | `DQClDGXY` |
| Antigravity üç panel yerleşimi (File Explorer/source control/extensions · editor · AI panel) | `jWuMdzC4` |
| Cursor panel yerleşimi, preview sekmesi, ayar simgesi konumu | `DkbEFBDI` |
| Vercel dashboard gezinme (Overview, Settings→Domain, Deployments, Analytics, Speed Insights, Logs, Usage) | `PhtYKvql` |
| Repo clone adımları (Code düğmesi → URL kopyala → Clone from URL → klasör seç) | `jWuMdzC4` · `DkbEFBDI` |', 'procedure', 'prototype', '6.2',
   0, 194, 'b0d15eeb71e346e772cecafcbe544d32353085afc377a560bbbe030107c64710'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/06-prototip-motoru.md', '§6.3',
   '6.3 GitHub PR birleştirme adımları', '`PhtYKvql` Vercel dersindeki Speed Insights PR akışı — "open the pull request in GitHub, Check the details… Go to Files Changed and Review. If it''s marked as a draft PR, you can''t merge it yet. Click Ready for Review, approve it via Approve and Submit Review, then merge it. Choose Create a Merge Commit, Add a short merge message, Confirm message."
**Karar içeriği yok, saf UI akışıdır.** Sadece sonucu motora girdi (Bölüm 5.4).', 'text', 'prototype', '6.3',
   0, 120, '91de09c7ab2ca0f9a7fc19c7e5b629e325ca9217a62e07e2e2147377aec9af4e'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/06-prototip-motoru.md', '§6.4',
   '6.4 Dersin kendisinin kapsam dışı bıraktıkları [KANIT]', '| Konu | Dersin ifadesi | Ders |
|---|---|---|
| **Branch / merge workflow** | "we''re not going to worry about that right now" | `isfZrDYf` |
| **MCP''ler** | "We''ll cover those later" | `WRMLHNKa` |
| Repo''yu bilgisayara clone etme (standart geliştirici akışı) | "this is standard developer workflow, but you don''t need to use it yet" | `isfZrDYf` |
| Custom domain bağlama | Sadece mümkün olduğu söyleniyor, adım verilmiyor | `PhtYKvql` · `LjQsq9C8` |
| Environment variable kullanımı | "If you need environment variables later, you can set them here during Import" — front-end prototipte gerekmediği için atlanıyor | `LjQsq9C8` |', 'procedure', 'prototype', '6.4',
   0, 176, '56db5b737268bd19c054c465b71d5d3aae6016121d568d046b4d8fa7d490d2b8'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/06-prototip-motoru.md', '§6.5',
   '6.5 Örneğe özgü içerik — kural değil', 'Bu 19 ders üç farklı örnek proje kuruyor. **Bunların içerik kararları o nişe aittir, kural değildir:**

| Örnek | Ders | Ne var |
|---|---|---|
| **Personal trainer** (fitness programı satan) | `VD3XtFoP` · `jsVtU3rX` · `oPSArTDh` · `Qa44gTpk` | dark mode, üçlü kolon, hero+trust+success story+pricing+FAQ+contact yapısı |
| **Personal trainer** (seans rezervasyonu) — Alex Moreno personası | `MLSehBmm` · `DkbEFBDI` · `LjQsq9C8` | hero + schedule + trust + social proof + logistics + CTA; turuncu accent |
| **AI automation agency** (lead generation) | `DQClDGXY` · `M71SLJTB` · `IleSxw3m` | hero + audit offer + final CTA; ROI hesaplayıcı (varsayılan saatlik ücret $65); "automation health check" 3 soru |
| **Cybersecurity** (Figma template örneği) | `iu2eRkwf` | community template arama örneği |

⚠️ **$65 saatlik ücret** (`IleSxw3m`) örnek projedeki bir varsayılan değerdir — **fiyat kuralı değildir.**', 'procedure', 'prototype', '6.5',
   0, 253, '7002198478dc38cb4532d8e5804b33a5ae2e8d526cbe6ae377c0d7136ca72926'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/06-prototip-motoru.md', '§6.6',
   '6.6 Transkript sorunları — birebir korundu, kural kurulmadı', '| Sorun | Ders | Ele alınış |
|---|---|---|
| **"built with levelpool" / "built with boat"** = Lovable / Bolt | `LjQsq9C8` | Bölüm 5.3''te not düşüldü, alıntı korundu |
| **"a start conversion"** — muhtemelen "achieve conversion" | `DQClDGXY` | Bölüm 0.3''te not düşüldü, tahmin yapılmadı |
| **"or overlay emotional motivational copy"** — muhtemelen "overly" | `MLSehBmm` | `over[ly]` olarak işaretlendi |
| **"Kickstarting Bolt… Bolt of Vercel"** — "of" muhtemelen "or" | `IleSxw3m` | Köşeli parantezle işaretlendi |
| **"recommend the ideal team tech stack"** — "team" muhtemelen fazladan | `VD3XtFoP` | Birebir korundu |
| **"Include layer structure, Include layout structure"** — tekrar | `VD3XtFoP` | Tek kez alındı |
| **"speed Speed is leverage"**, **"wire it it up"**, **"Connected Git GitHub"** — ASR tekrarları | çeşitli | Tekrarlar alıntıda sadeleştirildi, kelime değiştirilmedi |
| **v0 plan modu çelişkisi** | `WRMLHNKa` vs `jsVtU3rX` | ⭐ Bölüm 1.5''te açıkça belgelendi + çözüm kuralı verildi |
| **Otomatik komut çalıştırma çelişkisi** | `jWuMdzC4` vs `DkbEFBDI` | ⭐ Bölüm 2.14''te açıkça belgelendi, **kural kazandı** |', 'procedure', 'prototype', '6.6',
   0, 315, '2e77caf4396b5baa80db9209d7c8db35b2b2d3df304b6f2958a470b27b1ec9e7'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/06-prototip-motoru.md', '§6.7',
   '6.7 Bu 19 derste OLMAYAN ama motorun ihtiyaç duyduğu şeyler', '| Eksik | Durum |
|---|---|
| Prototibin ne kadar sürede kurulacağı | **Ders süre vermiyor.** Hiçbir derste "X saatte biter" yok. |
| Kaç prototip kurulacağı / kaç lead''e gönderileceği | **Ders sayı vermiyor.** |
| Prototibin prospect''e nasıl gönderileceği (mesaj metni) | Bu dosyada yok → **§03/§04 outreach motorları** |
| Prototip için fiyatlandırma | Bu dosyada yok → **§01 teklif motoru §2.7** |
| Bolt günlük token tavanı, Loveable günlük/aylık kredi sayısı | **Ders sayı vermiyor** (sadece limitin varlığını söylüyor) |
| Test/QA prosedürü (unit test, cross-browser) | `[ARAŞTIRILMADI]` — ders hiç değinmiyor |
| Erişilebilirlik (a11y) | `[ARAŞTIRILMADI]` — sadece "validate color contrast later if needed" geçiyor |
| KVKK/çerez uyumu, gizlilik metni | `[ARAŞTIRILMADI]` — ders hiç değinmiyor. ⚠️ Türkiye''de canlı bir siteye trafik geldiğinde bu bir gerekliliktir; `SKILL.md` §2 ayrı çalıştırılır. |
| Yerel dil/karakter seti, Türkçe içerik | `[ARAŞTIRILMADI]` |

---', 'procedure', 'prototype', '6.7',
   0, 271, 'ab3dfcb9320762b99ed3c8d15499695189b9eb1c51e3a5d8d78da17f081f44f3'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/06-prototip-motoru.md', 'EK: MOTORUN TEK SAYFALIK AKIŞI',
   'EK: MOTORUN TEK SAYFALIK AKIŞI', '```
┌─ 0. KAPI ────────────────────────────────────────────────────────────┐
│  Lead makinesi var mı? Döngü tespiti yazılı mı?   → yoksa §07 / §05  │
│  Satış kapandı mı? → EVET ise bu dosya DEĞİL, kurulum (§07 B.6)      │
└──────────────────────────────┬───────────────────────────────────────┘
                               ▼
┌─ 1. YOL SEÇİMİ (§1.3) ───────────────────────────────────────────────┐
│  Nişe uygun Figma community template VAR   → TEMPLATE YOLU (0 token) │
│  YOK                                        → SIFIRDAN YOL           │
└──────────────────────────────┬───────────────────────────────────────┘
                               ▼
┌─ 2. PROMPT — HARİCİ LLM''DE, BEDAVA (§3.1) ───────────────────────────┐
│  rol ata → prototip olduğunu söyle → 3 şey iste (persona/pratik/stack)│
│  → kickstart prompt → katman katman zenginleştir → özetlerse elle    │
│    birleştir                                                          │
│  KISIT: front-end only · tek CTA · kurgusal persona                  │
└──────────────────────────────┬───────────────────────────────────────┘
                               ▼
┌─ 3. ANALİZ GEÇİŞİ — hafif model + plan modu (§3.2) ──────────────────┐
│  "do not generate code… focus entirely on analysis"                  │
│  → soruları cevapla (11 karar kategorisi)                            │
│  → implementation_kickstart.md üret → COMMIT ET                      │
│  ⚠️ Bolt''ta plan modu da token yakar (§4.3)                          │
└──────────────────────────────┬───────────────────────────────────────┘
                               ▼
┌─ 4. UYGULAMA — güçlü model, plandan, FAZ FAZ (§2.2, §2.3) ───────────┐
│  her faz = YENİ SOHBET + plan dosyasını sürükle                      │
│  dosya ≤ 400–600 satır · modüler · agent''ı izle                      │
│  DÖNGÜ: değiştir → çalıştığını doğrula → commit → sync               │
└──────────────────────────────┬───────────────────────────────────────┘
                               ▼
┌─ 5. KREDİ BİTTİ Mİ? (§4.4) ──────────────────────────────────────────┐
│  ✅ GitHub''a it → kredisi olan araçta aç → devam                     │
│  ❌ bekleme, ❌ abonelik (önce §07 B.5.3 abonelik kapısı)            │
└──────────────────────────────┬───────────────────────────────────────┘
                               ▼
┌─ 6. YAYIN (§5) ──────────────────────────────────────────────────────┐
│  GitHub → Vercel Import Git Repository (platform markası GİTMİŞ olur)│
│  → Analytics + Speed Insights aç → gerçek trafik üret                │
│  → metatags.io''da ÖNİZLEMEYİ DOĞRULA                                 │
│  → OG görseli + title/description + Twitter card + favicon           │
│  → commit VE sync (iki adım) → metatags.io''da TEKRAR doğrula         │
│  Deploy reddedilirse → git author uyuşmazlığı (§5.6)                 │
└──────────────────────────────┬───────────────────────────────────────┘
                               ▼
┌─ 7. ÇIKIŞ ────────────────────────────────────────────────────────────┐
│  Marka taşımayan <CANLI URL>                                          │
│  → §03/§04 OUTREACH ("here is what is possible for you", §05 B.3.4)  │
└──────────────────────────────────────────────────────────────────────┘
```

---', 'gate', 'prototype', '',
   0, 900, '09734be02bb4da6eb3b7dd9e227d572bf16709777d77dfaaaa092f366b6ce279'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/06-prototip-motoru.md', '§19',
   'KAYNAK DERS DİZİNİ (19)', '| # | id | Başlık | Bu dosyada nerede |
|---|---|---|---|
| 1 | `EakaQRQA` | Vibecoding | 1.1 (giriş) · 4.6 |
| 2 | `WRMLHNKa` | An Introduction to v0 | 1.1 · **1.5** · 4.5 · 4.7 · 6.4 |
| 3 | `VD3XtFoP` | Help! Gemini Part 1 | 0.2 · 0.3 · **0.4** · **3.1** · 4.1 |
| 4 | `jsVtU3rX` | Help! Gemini Part 2 | 0.2 · **2.5** · **3.2** · **4.1** · 4.2 |
| 5 | `oPSArTDh` | v0 implementation | **2.2** · 4.2 |
| 6 | `Qa44gTpk` | v0 Website Tweaks | 1.5 · 2.6 · **2.11** · 2.12 · 6.5 |
| 7 | `isfZrDYf` | Github | **5.2** · 6.1 · 6.4 |
| 8 | `i3Jw05xF` | v0 Deployment | 1.5 · 4.7 · 5.3 |
| 9 | `PhtYKvql` | Vercel | 1.5 · 3.4 · **5.4** · 5.6 · 6.2 · 6.3 |
| 10 | `DQClDGXY` | Bolt Tokenomics | 0.2 · 0.3 · 1.5 · 4.2 · **4.3** · **4.4** |
| 11 | `jWuMdzC4` | An Introduction To Antigravity | 1.5 · **2.14** · 5.7 · 6.1 · 6.2 |
| 12 | `MUYpgZss` | Help! Gemini Part 3 | 1.2 · 2.1 · **2.4** · **3.3** |
| 13 | `M71SLJTB` | Antirgavity Updates | 2.4 · 2.7 · **2.8** · 2.12 · 5.8 |
| 14 | `IleSxw3m` | Antigravity New Implementation Plan | 0.2 · **2.3** · 2.9 · 5.8 · 6.5 |
| 15 | `iu2eRkwf` | The Ultimate Duo | **1.3** · **1.4** · 2.6 · 4.2 |
| 16 | `MLSehBmm` | Loveable | 0.2 · 0.3 · 0.4 · 1.5 · 6.1 · 6.5 |
| 17 | `DkbEFBDI` | Cursor | **1.5** · 2.3 · 2.7 · **2.10** · 2.14 · **4.6** |
| 18 | `LjQsq9C8` | Back In Vercel | **5.1** · **5.3** · 5.4 |
| 19 | `GsM5Mjkk` | Metadata | 2.4 · 3.4 · **5.5** · **5.6** |', 'procedure', 'prototype', '19',
   0, 391, '85af6e8c6dced80519c004a4fcb2d1c79632838b8ee053e95b42610921ff6453'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/07-lead-finder-motoru.md', '§0.1',
   '0.1 ⭐ İKİ YOL — yavaş ve hızlı [KANIT] · ders: XWobK9US Money Loves Speed', '> "There are two ways people try to make money with AI. One is slow, one is fast. The slow way is consumer. The fast way is business. This campus is built for the fast way."

**Yavaş yolun (B2C/SaaS) gerektirdikleri — ders bunu kapalı bir liste olarak sayıyor `[KANIT]`:**
> "you need to build a product that actually works, maintain it, host it, secure it, support it, update it, market it, run ads, build funnels, fight competitors, and then pray people don''t cancel. That''s not leverage, that''s a startup."

Onbir iş: kur · sürdür · barındır · güvenliğini sağla · destekle · güncelle · pazarla · reklam ver · funnel kur · rakiple savaş · iptal etmesinler diye dua et.

> "startups are slow. They take time, capital, teams, patience, and some level of tolerance for failure."

**⭐ AYRIM CÜMLESİ `[KANIT]`:**
> "Most people don''t want to build a company, they just want to make money with AI. Those are not the same thing."

**Karar kuralı:** Kendine sor — *şirket mi kurmak istiyorum, para mı kazanmak istiyorum?* İkincisiyse B2C yolu **yanlış yoldur**, kötü olduğu için değil, **en yavaş yol olduğu için** `[KANIT]`: "Not because B2C can''t work, because it''s the slowest path to cash."', 'text', 'list', '0.1',
   3, 330, '83f3587c6ef1415a1b6929eed7e6a8a0654b77ada5dc576f8fe6d8d73b4ebbcf'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/07-lead-finder-motoru.md', '§0.2',
   '0.2 ⭐ B2B''NİN DÖRT HAZIR VARLIĞI [KANIT] · ders: XWobK9US', '> "Businesses already have problems, budget, urgency and decision makers. They don''t need convincing that AI is cool. They need help with things that are already costing them money."

| Hazır varlık | B2C''de karşılığı |
|---|---|
| **Problems** (problem) | yaratman gerekir |
| **Budget** (bütçe) | ikna etmen gerekir |
| **Urgency** (aciliyet) | üretmen gerekir |
| **Decision makers** (karar verici) | kitle bulman gerekir |

**Kural:** Bu dört varlıktan **hiçbirini üretmeye çalışma.** Zaten sahip olanları bul. Bu, `05-cerceve-motoru.md` §2.3''teki döngü testinin (alıcı bunu kendi gelirine bağladı mı) operasyonel karşılığıdır.', 'procedure', 'list', '0.2',
   0, 176, 'a9ee7495f59ee873528af9b87b0cecf6f141d69b46963e1b9ce64067c7c981e3'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/07-lead-finder-motoru.md', '§0.3',
   '0.3 SATIN ALMA TETİKLEYİCİLERİ — dört madde [KANIT] · ders: XWobK9US', '> "Businesses buy when something saves time, saves cost, increases output and removes friction."

⚠️ **Bu liste, teklif motoru §1.1''deki dört kutuyla AYNI DEĞİLDİR.** İki ayrı ders, iki ayrı kapalı liste veriyor:

| `XWobK9US` Money Loves Speed | `BjdAwbAU` Outcomes > Tools (§01 1.1) |
|---|---|
| saves **time** | **Time saved** |
| saves **cost** | **Cost reduced** |
| increases **output** | **Revenue increased** |
| removes **friction** | **Risk removed** |

İlk ikisi örtüşüyor, son ikisi farklı. **Birleştirilmiş bir liste uydurulmadı.** Uygulama kuralı `[HİPOTEZ]`: teklif kurarken **§01''deki dört kutu esas alınır** (o ders teklif motorunun kaynağıdır); bu liste hedef tarama aşamasında ek sinyal olarak kullanılır — özellikle **"removes friction"** diğer listede karşılığı olmayan bir giriş noktasıdır.', 'procedure', 'list', '0.3',
   0, 226, '18a6d59b050c37f4181471aae6547705f87669b3645d30fb2211f721096c1bef'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/07-lead-finder-motoru.md', '§0.4',
   '0.4 ⭐ NE GEREKİR / NE GEREKMEZ [KANIT] · ders: XWobK9US', '> "That means you don''t need ads, funnels, virality, hype. What you need is a problem, a solution and the ability to explain it clearly. That''s it."

| Gerekmeyen | Gereken |
|---|---|
| reklam · funnel · viralite · hype | **problem · çözüm · net anlatma yeteneği** |

**Kural:** Reklam bütçesi, funnel kurulumu, içerik üretimi bu modelde **kaynak israfıdır.** Üçüncü madde (net anlatma) darboğazdır — `05-cerceve-motoru.md` §1.4 ile aynı tespit.

**⭐ ÖLÇEK KARŞITLIĞI `[KANIT]`:**
> "One needs millions of eyeballs, whereas the other just needs one decision maker. That''s the difference between hoping and closing."

**Kural:** Hedefin **bir karar vericidir**, bir kitle değil. Bu, outreach motorunun (§03/§04) hacim değil isabet üzerine kurulu olmasının gerekçesidir.', 'procedure', 'list', '0.4',
   1, 214, '81126db053a33136fc95296f3bebc107a91531de99773dcb81f246c9333c8a2d'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/07-lead-finder-motoru.md', '§0.5',
   '0.5 İKİ KULLANIM YOLU [KANIT] · ders: XWobK9US', '> "Path one, serve businesses. You are going to use AI to sell outcomes, not software. You don''t build a product, you install a system. This is the fastest path to clients, retainers and predictable outcomes."
> "Path two, apply it to your own business. You take the exact same systems and apply them to your own marketing, your own sales, your own operations, your own delivery."

**Kural:** Aynı motor iki yönde çalışır. Yol 2''de (kendi işine uygulama) outreach ve teklif adımları atlanır ama **§05 çerçeve motoru ve bu dosyadaki niş kuralı hâlâ geçerlidir.**', 'procedure', 'list', '0.5',
   0, 156, '8c0281336fd63104ca97115ab7d16803560154e854824810f6be1f16cc5de8b2'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/07-lead-finder-motoru.md', '§0.6',
   '0.6 ⭐ KİMLİK CÜMLESİ [KANIT] · ders: XWobK9US', '> "you''re not trying to build an app. You''re not trying to chase virality, you''re not dreaming about scale. What you''re actually doing is installing systems to solve problems for people''s businesses and creating leverage. That''s the automator identity."

> "consumer AI requires attention, branding and scale. Business AI requires clarity, relevance and execution."

| B2C gerektirir | B2B gerektirir |
|---|---|
| dikkat · marka · ölçek | **netlik · alaka · icra** |', 'procedure', 'list', '0.6',
   0, 130, 'e38c9e8d0097cc7113e5a75f3d882e681b4d4b5ab5c114cfaee8aeb1463bf7a6'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/07-lead-finder-motoru.md', '§0.7',
   '0.7 ⚠️ HIZ EŞİĞİ — ders sayı vermiyor', '**Ders "money loves speed" ilkesini veriyor ama hiçbir somut zaman eşiği vermiyor.**

| Aranan eşik | Durum |
|---|---|
| İlk lead listesine kaç günde ulaşılmalı | **ders sayı vermiyor** |
| İlk prototipe kaç günde | **ders sayı vermiyor** |
| İlk müşteriye kaç günde/haftada | **ders sayı vermiyor** |
| Günlük outreach hacmi | **ders sayı vermiyor** (§03 cadence''e bak) |

Dersin verdiği tek nicel karşıtlık `[KANIT]` (`jwarKBxg` Method To The Madness): B2C için **"That''s months before money"** ve **"This campus is not about months, it''s about movement."**
→ Ölçü birimi ay **değildir**; ama yerine bir birim verilmiyor. **Buraya sayı uydurma.**

---', 'procedure', 'list', '0.7',
   1, 182, 'ee4f2d564664af8c293fb916a7979ff81263ed7b6c4689cdd9169a1a9329586d'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/07-lead-finder-motoru.md', '§1.1',
   '1.1 ⭐ TEMEL AYRIM [KANIT] · ders: iycsZcQC Generalist vs. Specialist', '> "Generalists struggle. Specialists get paid. Not because specialists work harder, not because they''re smarter, because they''re clearer."

Sebep **çalışkanlık ya da zekâ değil, NETLİKTİR.**', 'text', 'list', '1.1',
   0, 53, '198ac42711e07528c6ccd31432e3223aa01717a7d7d02575185166f4b1977035'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/07-lead-finder-motoru.md', '§1.2',
   '1.2 ⭐ YASAKLI CÜMLELER — birebir [KANIT] · ders: iycsZcQC', '> "The mistake almost everyone makes is they think broad is powerful. So they say, I help any business. I do AI for everyone. My system works for all industries. That sounds confident. In reality, it makes you invisible."

| ❌ Yasak cümle | Neden |
|---|---|
| "I help any business" / *"Her işletmeye yardım ediyorum"* | görünmez olursun |
| "I do AI for everyone" / *"Herkese AI yapıyorum"* | görünmez olursun |
| "My system works for all industries" / *"Sistemim tüm sektörlerde çalışır"* | görünmez olursun |

> "When you speak to everyone, no one feels like you''re speaking to them."

**Bu, teklif motoru §2.8''deki genişlik testiyle aynı ailedendir:** *"If you''re thinking that this could work for lots of people, that''s a signal that you''re doing it wrong."*', 'gate', 'list', '1.2',
   0, 212, 'fca181e4ab0abec093820a5b7475708706a6a8bc001310efa4183d1c6bd540dd'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/07-lead-finder-motoru.md', '§1.3',
   '1.3 ⭐ SADECE İKİ KARAR [KANIT] · ders: iycsZcQC', '> "There''s only two choices you ever need to make. You don''t need complicated frameworks, you don''t need segments, layers, hierarchies. You only need two decisions. One, pick a market. Two, pick a niche."

```
KARAR 1: PAZAR  → health | wealth | relationships   (üçünden biri)
KARAR 2: NİŞ    → tek bir MESLEK
```

**Segment, katman, hiyerarşi kurma yasağı `[KANIT]`.** Fazla yapı, karar değil erteleme üretir.', 'procedure', 'list', '1.3',
   1, 114, '90fa64c9f88b04fe36b10c7d4de3e430941202834a41aba59af12b98be1365fe'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/07-lead-finder-motoru.md', '§1.4',
   '1.4 ⭐ ÜÇ PAZAR — kapalı liste [KANIT] · ders: iycsZcQC', '> "Everything on earth fits into these three markets. Health, people who want to feel better. Wealth, people who want to earn more. And relationships, people want to connect better."

| Pazar | Tanım `[KANIT]` |
|---|---|
| **Health** | "people who want to feel better" |
| **Wealth** | "people who want to earn more" |
| **Relationships** | "people want to connect better" |

**Neden bu üç `[KANIT]`:**
> "Trends change, tools change, platforms change. These three never do."

Bu, `05-cerceve-motoru.md` §2''deki döngü mantığının tamamlayıcısıdır: **döngü değişir, pazar değişmez.**', 'procedure', 'list', '1.4',
   2, 162, 'f0fc70f713b16b1b23188a3c4275bff37fa26499d748f5abdba76fbce2cd6925');

insert into skill_chunks (version_id, doc, section, heading, body, kind, engine, step, evidence_count, token_estimate, sha256)
values ((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/07-lead-finder-motoru.md', '§1.5',
   '1.5 ⭐ NİŞ TANIMI — negatif ve pozitif [KANIT] · ders: iycsZcQC', '> "A niche is not people who want, or anyone who needs, or everyone [who is] struggling with [something]. A niche is a specific profession you build for."

Dersin verdiği örnekler `[KANIT]`: "physiotherapists, tax accountants, estate agents, dental clinics, fitness coaches, even recruitment agencies."

> "These are niches. They''re not audiences, not vibes, professionals."

| Niş **değildir** | Niş **odur** |
|---|---|
| "isteyen insanlar" | **bir meslek** |
| "ihtiyacı olan herkes" | tanımlı bir grup |
| "şununla mücadele edenler" | gerçek pazar katılımcısı |
| kitle · his (vibe) | **profesyonel** |

**Kabul kriteri:** Nişini söylediğinde karşındaki kişi **bir meslek adı** duyuyorsa geçti. Bir durum, his ya da problem duyuyorsa reddet.', 'procedure', 'list', '1.5',
   1, 207, 'f5ad6ec7b9f5da89fbfde5a065cbce681ab5facbbc99420a6aede03b70171305'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/07-lead-finder-motoru.md', '§1.6',
   '1.6 UZMANLAŞMANIN DÖRT GETİRİSİ [KANIT] · ders: iycsZcQC', '> "Nobody becomes just a doctor, an accountant or a lawyer. They specialize. Doctors become surgeons, accountants usually become tax experts, and lawyers become corporate specialists. They do this because specialization creates trust, authority, faster decision and of course higher fees."

**güven · otorite · daha hızlı karar · daha yüksek ücret**

Dördüncüsü doğrudan teklif motoru §2.7''ye (Pricing Gravity) bağlanır: uzmanlaşma fiyatı yukarı taşır.', 'text', 'list', '1.6',
   0, 126, '7ae89e3cb02ee706c6cbf627ef5f7e797990eddd9cef58891fcce444722ae649'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/07-lead-finder-motoru.md', '§1.7',
   '1.7 ⭐ NEDEN AI ÇAĞINDA DAHA ÖNEMLİ [KANIT] · ders: iycsZcQC', '> "this matters even more with AI, because AI tools are now everywhere. That means tools are no longer rare. Understanding a market is [rare]. Anyone can use AI. Very few people understand how a profession works, what slows them down, what costs them money, what frustrates them daily. That is where the value is created."

**⭐ DÖRT SORULUK MESLEK ARAŞTIRMASI — nişini seçtikten sonra cevaplanacaklar:**
```
1. Bu meslek NASIL çalışır?
2. Onları ne YAVAŞLATIR?
3. Onlara ne PARA KAYBETTİRİR?
4. Günlük olarak neyden BIKMIŞLAR?
```
Bu dört cevap, teklif motoru §2.2''deki `<ACI>` alanının ham maddesidir. Cevaplayamıyorsan niş seçtin ama tanımadın.

> "Automators don''t sell AI. They sell AI solutions to specific people."', 'procedure', 'list', '1.7',
   0, 200, 'e0db7065a96501e82836e378865ba7cac693dabd5abe4dc7b212443f2df12cea'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/07-lead-finder-motoru.md', '§1.8',
   '1.8 ⭐ KONUMLANMA CÜMLE KALIBI [KANIT] · ders: iycsZcQC', '> "this is not I do AI for businesses, but it''s more along the lines of I automate onboarding for physiotherapists, or I automate follow ups for dental clinics. Or it can even be I automate lead handling for real estate agents."

**FORMÜL:**
```
"<SÜREÇ> için <NİŞ> otomasyonu yapıyorum."
I automate <SÜREÇ> for <NİŞ>.
```
Üç örnek `[KANIT]`: onboarding for physiotherapists · follow ups for dental clinics · lead handling for real estate agents.

> "That''s not limiting yourself, by the way, that''s positioning yourself to win."', 'procedure', 'list', '1.8',
   1, 147, '274e5a4fd56d352f667da3c7ad5ce5211b75b19d39a56505901932240a50c2c1'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/07-lead-finder-motoru.md', '§1.9',
   '1.9 ⭐ TEŞHİS KURALI — semptomdan kök nedene [KANIT] · ders: iycsZcQC', '> "When you are general, people compare, people negotiate and people delay. When you are specialized, people trust faster, people pay more and people decide quicker because you don''t sound like an option, you sound like the solution."

**Bu bir teşhis tablosudur — sahadaki davranıştan konumlanma hatasını okur:**

| Prospect''te gözlemlediğin | Ne demek | Ne yapılır |
|---|---|---|
| **Karşılaştırıyor** (başka tekliflerle) | çok genelsin | nişi daralt |
| **Pazarlık ediyor** | çok genelsin | nişi daralt |
| **Erteliyor** | çok genelsin | nişi daralt |
| Hızlı güveniyor · daha çok ödüyor · hızlı karar veriyor | uzmansın | devam |

**⭐ Bu, teklif motoru §2.7''deki fiyat baskısı ve §02''deki gecikme sinyalleriyle aynı kök nedene işaret ediyor.** Fiyat pazarlığı geldiğinde ilk bakılacak yer indirim değil, **konumlanma genişliğidir.**

**Kapanış cümlesi `[KANIT]`:** "you don''t sound like an option, you sound like the solution."

---', 'procedure', 'list', '1.9',
   1, 261, '1618cf3a5958ad90672842ee7d00819e152db9c9f10a7c13a30a8b44ab80ab7d'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/07-lead-finder-motoru.md', '§2.1',
   '2.1 ⭐ YANLIŞ SIRA ve DOĞRU SIRA [KANIT] · ders: jwarKBxg Method To The Madness', '> "most people think the order is. Build, polish, launch, market, pray. That''s the slow way. The fast way is learning. Leads. Build, show, sell."

```
❌ YANLIŞ: İNŞA ET → CİLALA → LANSMAN → PAZARLA → DUA ET
✅ DOĞRU : LEAD  → İNŞA ET → GÖSTER → SAT
```

**Tek cümlelik hâli `[KANIT]`:**
> "Leads first, prototype second, sales third. That''s the method to the madness."

**Temel felsefe farkı `[KANIT]`:**
> "Not build something perfect and hope someone wants it, but find the right people, then build something useful for them."', 'procedure', 'list', '2.1',
   2, 147, '3fdd3fd209b13002cb8b59c646c61a575b8909e6c1cd2973ffc9509dbb99c16a'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/07-lead-finder-motoru.md', '§2.2',
   '2.2 ⭐ ALTI ADIMLI YAPI [KANIT] · ders: jwarKBxg', '> "here''s the real structure. You choose a niche, find real businesses inside that niche, build a simple prototype system, you use that system as a demo, reach out to similar businesses, sell outcomes. Not technology, not theory, not hype. This is all execution."

```
1. NİŞ SEÇ                          → Bölüm 1 + Bölüm 3
2. O NİŞTE GERÇEK İŞLETMELER BUL    → bu makine
3. BASİT BİR PROTOTİP SİSTEMİ KUR   → §06
4. O SİSTEMİ DEMO OLARAK KULLAN     → §05 B.3.4 çerçeveleme
5. BENZER İŞLETMELERE ULAŞ          → §03/§04
6. SONUÇ SAT (teknoloji/teori/hype değil) → §01
```

**⭐ 3. ve 5. ADIM ARASINDAKİ İNCE KURAL:** Prototip **bulduğun gerçek işletmeler için** kurulur (adım 2→3), sonra **benzer işletmelere** ulaşılır (adım 5). Yani prototip tek bir işletmeye özel bir teslimat değil, **o niş için temsilî bir gösterimdir.**
Bu, `06-prototip-motoru.md` §0.4''teki kurgusal persona kuralıyla birebir uyumludur: gerçek işletme verisi kullanılmaz, niş temsil edilir.', 'procedure', 'list', '2.2',
   0, 268, '835d6675504c7dab746024689806920c215b5ede0c93678131400c4f8d97b561'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/07-lead-finder-motoru.md', '§2.3',
   '2.3 PROTOTİPİN ÜÇ İŞLEVİ [KANIT] · ders: jwarKBxg', '> "A prototype… does three particular things. It shows you can execute. It shows the client what''s possible, and it removes fear from the sale."

**icra edebildiğini gösterir · mümkün olanı gösterir · satıştan korkuyu kaldırır**

⚠️ **Bu liste `xcjCJlOG` Calibration''daki listeden farklıdır** (`05-cerceve-motoru.md` §3.6: yetkinlik gösterir · belirsizliği kaldırır · geleceği gerçek hissettirir). İkisi örtüşüyor ama birebir aynı değil. **Birleştirilmedi.** Ortak çekirdek: prototip ikna etmez, **korku/belirsizlik kaldırır.**

**Gerekçe `[KANIT]`:**
> "businesses don''t buy ideas, they buy working examples. That''s why we build prototypes or demos first."', 'text', 'list', '2.3',
   1, 183, 'eb9a01f3680d843fb4b6e28cb55ceb52bbaee939d2f729c7acfe91142c4ea5c6'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/07-lead-finder-motoru.md', '§2.4',
   '2.4 ⭐ LEAD = MOTOR [KANIT] · ders: jwarKBxg', '> "Leads are not something you worry about later. Leads are actually the engine. Without leads, you don''t know what to build, you don''t know what works and you don''t know what to sell. Whereas with leads, every system has a direction, every demo has a purpose, and every sale has context."

| Lead YOKSA | Lead VARSA |
|---|---|
| ne inşa edeceğini bilmezsin | her sistemin bir **yönü** olur |
| neyin işe yaradığını bilmezsin | her demonun bir **amacı** olur |
| ne satacağını bilmezsin | her satışın bir **bağlamı** olur |

**⭐ Bu, bu dosyanın §06 ve §01''den ÖNCE geldiğinin gerekçesidir.** "Ne satacağım?" sorusu lead''siz cevaplanamaz.', 'procedure', 'list', '2.4',
   0, 178, '74765198f05153614d0e3d7b2b53ba52c9a9c5b3cb800807d98904f28a913c02'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/07-lead-finder-motoru.md', '§2.5',
   '2.5 MAKİNENİN ÜÇ İŞİ [KANIT] · ders: THAiMzs3 Lean Mean Lead Machine', '> "It''s just three simple steps. It will find businesses in your niche, find the right person in those businesses, get their email and social media details. That''s the whole machine."

```
1. NİŞTEKİ İŞLETMELERİ BUL
2. O İŞLETMELERDEKİ DOĞRU KİŞİYİ BUL
3. E-POSTA ve SOSYAL MEDYA BİLGİLERİNİ ÇEK
```

Çıkış dersindeki tekrarı `[KANIT]` (`HodNXn88` Money Printer Go Brrr):
> "Number one, find businesses in your niche. Number two, find the right person inside that business. Number three, pulls emails and social profiles so you can actually contact them."

Genişletilmiş hâli `[KANIT]` (`THAiMzs3`):
> "your first AI system will scan your niche for real businesses, identify who actually runs things, pull their verified contact details and organize everything into a clean lead list."

**Dört çıktı:** gerçek işletmeler · **işi kimin yürüttüğü** · **doğrulanmış** iletişim bilgileri · **temiz lead listesi.**

⚠️ "verified" (doğrulanmış) kelimesi geçiyor ama **doğrulama yöntemi bu transkriptlerde yok** — ekran kaydı derslerinde. Bkz. Bölüm 8.', 'procedure', 'list', '2.5',
   2, 291, 'f6a593ba116b14137429f807c22e56a81f8190d03dfb696505046783def21d43'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/07-lead-finder-motoru.md', '§2.6',
   '2.6 ⭐ OUTREACH TANIMI ve BAĞIMLILIK ZİNCİRİ [KANIT] · ders: THAiMzs3', '> "outreach is simply this. Getting your message in front of the right person inside the right business. That''s it. Now not marketing, not branding, not posting content, just contacting the people who can say yes. Everything else is noise."

**Outreach = doğru işletmedeki doğru kişinin önüne mesajını koymak.** Pazarlama değil, marka değil, içerik değil.

**Bağımlılık `[KANIT]`:**
> "everything else depends on it. Sales systems need leads, follow up systems need leads, deployment system need leads. Without this machine, everything is theory. With it, everything becomes execution."', 'text', 'list', '2.6',
   1, 163, 'b3a5d6bdeda516fb3b5aac55f8b6b3460e2aa55268cff57f90ccf4d85d4d6f46'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/07-lead-finder-motoru.md', '§2.7',
   '2.7 ⭐ HEDEFLEME AKSİYOMU [KANIT] · ders: THAiMzs3', '> "most people try to sell before they even know who they''re selling to. So they guess, they spam, they spray messages everywhere and then they say outreach doesn''t work. I''m here to tell you outreach always works. It''s just bad targeting doesn''t. This machine fixes that."

**⭐ BİREBİR KURAL:**
> "Outreach always works. Bad targeting doesn''t."

**Teşhis:** Outreach sonuç vermiyorsa **metin değil, hedefleme** sorgulanır. Bu, `03-outreach-motoru-yazili.md` §8''deki ölçüm tablosunun üst kuralıdır.

**"Reply rate optimization" `[KANIT]`:** Ders bu terimi doğru kişiye ulaşma disiplininin adı olarak kullanıyor — bir metin optimizasyonu değil, bir hedefleme optimizasyonu.', 'text', 'list', '2.7',
   1, 187, 'f3ee3af46b7794ec55a49ce47d4ce725b39f8429f5c6387e9d68f0f9b44d6b8f'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/07-lead-finder-motoru.md', '§2.8',
   '2.8 SONUÇ DURUMU [KANIT] · ders: THAiMzs3', '> "when you reach out, you''re not hoping, you''re aiming, that''s leverage."

> "you no longer need to think I don''t understand how outreach works and start thinking I have a machine that is going to make outreach simple."

---', 'text', 'list', '2.8',
   0, 63, '042567650ef5d1b38f14d0a67956be1418f93b8a0457fd5eb27efe56cd47cdac'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/07-lead-finder-motoru.md', '§3.1',
   '3.1 ⭐ BU DERSİN TEK ÇIKTISI [KANIT] · ders: Egw4xE0g Plug & Play LLMs', '> "By the end of this lesson, you should be able to say one sentence. My niche is fill in the blank."

Örnekler `[KANIT]`: "my niche is tax accountants, or my niche is physiotherapists, or my niche is real estate agents, or even my niche is dental clinics."

**Kabul kriteri:** `"Nişim ___."` cümlesini bir meslek adıyla tamamlayabiliyorsan geçti.
**Reddetme kriteri `[KANIT]`:** "Not people who want so and so or anyone who needs so and so. What you need is a profession, a defined group, a real market participant."

**Neden bu tek karar her şeyi değiştiriyor `[KANIT]`:**
> "without a niche, you don''t know who you are learning for. You don''t know who to sell to and you don''t know who your systems are built for. Whereas when you have a niche, every lesson becomes practical. Every system has a destination, every sales framework becomes relevant."', 'text', 'list', '3.1',
   3, 237, '40204287925b2b7970f6fa9943c76551ae47c51480b30eb3bc50e70c0d8aa333'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/07-lead-finder-motoru.md', '§3.2',
   '3.2 ⭐ İKİ ADIMLI PROSEDÜR [KANIT] · ders: Egw4xE0g', '**ADIM 1 — PAZARI SEÇ `[KANIT]`:**
> "pick one of these. Either pick health, wealth or relationships[,] not based on passion, based on where you can easily imagine real problems being solved."

**⭐ SEÇİM KRİTERİ: TUTKU DEĞİL** — "gerçek problemlerin çözüldüğünü kolayca hayal edebildiğin yer."

**ADIM 2 — LLM İLE NİŞ ÜRET `[KANIT]`:**
> "open any large language model, ChatGPT, Gemini, Grok or Claude… So go ahead and use ChatGPT and type this inside… and of course you''ll plug in your market here, whether it''s health, wealth or relationships."

**⭐ BİREBİR PROMPT — ezberle `[KANIT]`:**
> "List 1000 professional niches that have established businesses and spend money on operations, marketing or admin."

**Bu prompt''un içindeki üç filtre — dekorasyon değil, seçim kriteri:**
| Filtre | Ne eler |
|---|---|
| **professional niches** | kitleleri, hobi gruplarını, "durumları" eler |
| **have established businesses** | tek kişilik/kayıt dışı/gelir üretmeyenleri eler |
| **spend money on operations, marketing or admin** | **bütçesi olmayanları eler** |

Üçüncü filtre en kritiğidir: `05-cerceve-motoru.md` §1.3''teki "gelire dokunan sistem" kapısının niş seçimindeki karşılığıdır.

**⭐ LİSTEDEN SEÇİM KRİTERİ `[KANIT]`:**
> "Read the list. Pick one niche that feels real, understandable, easy to imagine working with. I don''t want you to pick the coolest or the flashiest. I don''t want you to overcomplicate this. Just the one you can actually see yourself building for."

| ✅ Seç | ❌ Seçme |
|---|---|
| gerçek hissettiren | en havalı olanı |
| anlaşılır olan | en gösterişli olanı |
| birlikte çalışmayı hayal edebildiğin | karmaşıklaştırdığın |', 'procedure', 'list', '3.2',
   4, 459, '6c709cdaf2f269b884ba0f0058e4ec5d3eb2ff293e7e4437044a2b92b90aae08'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/07-lead-finder-motoru.md', '§3.3',
   '3.3 ⭐ SIRA KAPISI — ne satacağın ŞİMDİ seçilmez [KANIT] · ders: Egw4xE0g', '> "You will not choose what to sell yet. We will. Based on market waves, awareness cycles, what businesses are ready to buy. Your only job right now is to bring clarity of audience, commitment to one lane, consistency [and] focus."

```
ŞİMDİ  seçilen: KİME (niş)
SONRA  seçilen: NE (ürün) — döngüden gelir, tercihten değil → §05 Bölüm 2
```

**Gerekçe `[KANIT]`:** "timing beats complexity."

**Kural:** "Ne satacağım?" sorusuna niş seçmeden cevap arayan kişi yanlış sıradadır. Ve niş seçtikten sonra bile cevap **döngüden** gelir, kendi tercihinden değil.', 'gate', 'list', '3.3',
   1, 155, '609a7fd0ae5838905f2bb0f131a3dcffdffd52848295b8052ad900a49ac96b4a'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/07-lead-finder-motoru.md', '§3.4',
   '3.4 ⭐ ÜÇ KATMANLI MİMARİ ve YARDIM YÖNLENDİRME [KANIT] · ders: KvPytDLe Sir! When Airdrop?', '**Kelime kalibrasyonu `[KANIT]`:**
> "LLMs equal Language Models. That''s the brain. ChatGPT, Claude, Gemini, etc. NAN [n8n] equals Node[mation]… that''s the wiring, the automation builder where you connect steps. Lead finder equals the system[,] that''s the machine you''re building[.] it''s going to find businesses, find the right person, get contact details."

| Katman | Nedir | Rolü |
|---|---|---|
| **LLM** | ChatGPT · Claude · Gemini | **beyin** |
| **n8n (Nodemation)** | otomasyon kurucusu, adımları bağlar | **kablolama** |
| **Lead Finder** | makinenin kendisi | **sistem** |

**⭐ Bu bir mimari karar kuralıdır:** Bir problem yaşadığında önce **hangi katmanda** olduğunu tespit et. Yanlış katmanda çözüm aramak zaman yakar.

**⭐ KATMANA GÖRE TEŞHİS TABLOSU `[KANIT]`:**

| Semptom `[KANIT]` | Katman | Ne çalışılır |
|---|---|---|
| "What should I type? Why did the LLM respond like this?" — prompt, model, çıktı sorunları | **LLM (beyin)** | prompt tasarımı, model seçimi |
| "Why isn''t this workflow running?" — node, hata, parsing, modül, bağlantı sorunları | **n8n (kablolama)** | akış yapısı |
| "your output is wrong, it found businesses but not the right person. Email, DM fields aren''t populating. How does this step connect to that step?" | **Lead Finder (sistem)** | sistemin bütünü, adımlar arası bağlantı |

**Kural `[KANIT]`:**
> "when you get stuck, don''t panic, don''t guess, don''t freestyle[.] You use the correct help channel because asking the wrong question in the wrong place is how you waste hours."

**Hız tanımı `[KANIT]`:**
> "speed doesn''t come from talent. Speed comes from not getting stuck."

**⭐ YAPILANDIRILMIŞ SORU FORMATI — 5 alan `[KANIT]`:**
> "Things you want to mention in your questions. What you''re building — LLM, [n8n], Lead Finder. What step you''re on. What you expected. What actually happened[,] and screenshots if possible. The cleaner your question, the faster the fix. You don''t need to be technical. You need to be structured."

```
1. Ne inşa ediyorsun (hangi katman)
2. Hangi adımdasın
3. Ne bekliyordun
4. Bunun yerine ne oldu
5. Ekran görüntüsü (mümkünse)
```
⚠️ **Aynı format `uIzvbJ3p` Puzzle Me This dersinde de var** (`05-cerceve-motoru.md` §5.8) — iki ayrı kategoride tekrarlandığı için bu bir tavsiye değil, **kampüs standardıdır.**

**Not `[KANIT]`:** "if you ever feel the sir when airdrop moment come in, good. That means you''re in the build phase." — kafa karışıklığı inşa fazının göstergesidir, yetersizliğin değil.', 'procedure', 'list', '3.4',
   7, 690, '00bb9d015edd12269d10588dfe81a73c36ae558c93b6f708cd8e278eb2ce4b92'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/07-lead-finder-motoru.md', '§3.5',
   '3.5 AI INCEPTION UYGULAMASI [KANIT] · ders: Egw4xE0g', '> "your first AI inception. Not because AI thinks for you, but because you use AI to upgrade yourself so you can build better AI for others. You''re not outsourcing judgment, by the way. You''re accelerating clarity."

> "In this lesson, you''ll use AI tools to scan faster, see options you''d miss and decide cleaner. That''s the loop. You use AI to sharpen yourself, then you use AI to build leverage for businesses."

**LLM''in bu adımdaki üç işi:** daha hızlı tara · gözden kaçacak seçenekleri gör · **daha temiz karar ver.**
**LLM''in yapmadığı:** senin yerine karar vermek. Nihai seçim (Bölüm 3.2) **senin.**

⚠️ Bu sınır `ai-automation-core/SKILL.md` §10 (Yazarlık Sınırı) ile aynı yere çıkar: hazırlık AI''ın, karar kullanıcının.', 'procedure', 'list', '3.5',
   0, 203, 'dcce4840fb13ffed99f9a8ee75771a411655b58e73ebe6c67296af89818f34f4'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/07-lead-finder-motoru.md', '§3.6',
   '3.6 ⭐ SİSTEM MİMARİSİ YÖNTEMİ [KANIT] · ders: qBFUWYs9 Technical AI Professor', '> "architecting a system is not complicated. That''s like a big puzzle. As long as you get clear on what you want, you break it into pieces, you connect them with simple logic. As I say, if you see it, you can build it."

```
1. NE İSTEDİĞİN KONUSUNDA NETLEŞ
2. PARÇALARA BÖL
3. BASİT MANTIKLA BAĞLA
```
**"If you see it, you can build it."** — Görebiliyorsan kurabilirsin.

**Öğrenme kuralı `[KANIT]`:**
> "You can watch content, read docs, you can think you get it. But the real shift happens when you try to build it, when it breaks, when you sit there figuring out why, and when you finally fix it and realize now it actually makes sense. That''s how you become solid, by knowing what to do when things don''t work."

**Kural:** Yetkinlik, çalışan sistemi kurmakla değil, **bozulduğunda ne yapacağını bilmekle** ölçülür. `05-cerceve-motoru.md` §5.7''deki "izle → inşa et → sor → tekrarla" döngüsüyle aynı.

---', 'procedure', 'list', '3.6',
   1, 253, 'ac61901781cd8c629521e0c1a80d5bf5f0cfeb4887f4788785ce06250bf2423f'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/07-lead-finder-motoru.md', '§4',
   '4. E-POSTA — kural ve sınırlar', '⚠️ **ÖNEMLİ DÜZELTME:** `aCvGR13D` **Free Email Aikido** dersi, adına rağmen **prospect e-postası bulmakla ilgili değildir.** Ders, **kendi e-posta adreslerini** oluşturup ücretsiz katmanları kullanmakla ilgilidir. Bu iki konu bu bölümde ayrı ayrı ele alınıyor.', 'text', 'list', '4',
   0, 73, 'e6bfe0b2ac68e6f6e4269508c7a024c8496b24bd3ca0e17bcaa84939e0ac5073'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/07-lead-finder-motoru.md', '§4.1',
   '4.1 ⭐ FREE EMAIL AIKIDO — ne olduğu [KANIT] · ders: aCvGR13D Free Email Aikido (Bonus)', '> "AI isn''t expensive. Laziness is. People say, I can''t start because tools cost money. That''s not true. Almost everything you''ll use in AI automation runs on credits. And every platform gives you free credits when you sign up. And here''s the part nobody thinks about. Creating an email is free. Signing up again is free. Using free credits again is free. This is not hacking. This is not cheating. This is resourcefulness. We call this free email aikido. Using leverage instead of excuses."

**⭐ SIRA — birebir `[KANIT]`:**
> "Create an email, free. Sign up to the tool. Free credits. Use those free credits. Build your system free, get your first client paid, then upgrade. Smart. That''s the order, not the other way around."

```
E-POSTA OLUŞTUR (bedava)
   → ARACA KAYIT OL (bedava krediler)
   → KREDİLERİ KULLAN
   → SİSTEMİ BEDAVA KUR
   → İLK MÜŞTERİYİ AL (ödeme)
   → SONRA YÜKSELT
```

**⭐ SERT KURAL `[KANIT]`:**
> "Never invest money before you invest execution. If you can''t make something work with free tools, paid tools won''t save you. They''ll just make you poorer faster."

**Zaman sınırı `[KANIT]`:**
> "AI tools are not free forever. But they are free long enough for you to make your first money."

**Beklenen davranış `[KANIT]`:** "use free tiers, use free trials, stretch every tool, delay subscriptions, focus on output, not appearance."

**Gerekçe `[KANIT]`:**
> "the goal is not to look professional. The goal is to be profitable."
> "Real businesses pay after they validate. Before that, they are ruthless with resources. That''s not being cheap, that''s being smart."', 'procedure', 'list', '4.1',
   5, 443, '1e91c7644c77444284e8f1dd652eb82154bc8327b376ff5d527774dc6be2458d'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/07-lead-finder-motoru.md', '§4.2',
   '4.2 ⚠️ FREE EMAIL AIKIDO''NUN SINIRLARI — ders bunları söylemiyor', '| Sınır | Durum |
|---|---|
| **Platform kullanım koşulları (ToS)** | Ders "this is not hacking, this is not cheating" diyor ama **hiçbir platformun ToS''unu incelemiyor.** Çoklu hesapla ücretsiz katman kullanımı bazı platformlarda ihlal olabilir. `[ARAŞTIRILMADI]` |
| **Hesap kapatma riski** | Ders değinmiyor. `[ARAŞTIRILMADI]` |
| **⚠️ Bilinen somut yan etki** | **Çoklu GitHub/Vercel hesabı → deployment reddi.** Bu, `06-prototip-motoru.md` §5.6''da belgeli: *"the git author must have access to the project on Vercel to create deployments"* — "This happens a lot when you code from a secondary account." `[KANIT]` |
| **Üretime taşınabilirlik** | Ücretsiz katmanda kurulan sistem müşteriye teslim edilemez (kredi limiti, marka, SLA). Ders bunu ele almıyor. `[HİPOTEZ]` |

**Türetilmiş kural `[HİPOTEZ]`:** Ücretsiz katman **öğrenme ve prototip** içindir. Müşteri işi başladığında Bölüm 5.3''teki abonelik kapısı devreye girer.', 'procedure', 'list', '4.2',
   1, 259, 'aa516b73be1a70f1d5acd4eb831e3a6c7d6c41132d45aae66d59f0536cbd1e5f'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/07-lead-finder-motoru.md', '§4.3',
   '4.3 ⭐ PROSPECT E-POSTASI — makinenin gerçek işi [KANIT]', 'Makine "get their email and social media details" yapar (`THAiMzs3`), "pulls emails and social profiles" (`HodNXn88`), "pull their verified contact details" (`THAiMzs3`).

**⭐ GATEKEEPER KURALI — birebir `[KANIT]`** (`THAiMzs3` Lean Mean Lead Machine):
> "If you [message] anyone at info, at support, at receptionist[,] admin staff, your message dies before it starts. Those people are gatekeepers. Their job is to block noise. You need the decision maker, the owner, the founder, the head of sales, the operations manager. That''s who creates outcomes."

| ❌ Mesaj atılmayacak | ✅ Mesaj atılacak |
|---|---|
| `info@` | **owner** (sahip) |
| `support@` | **founder** (kurucu) |
| resepsiyon | **head of sales** (satış müdürü) |
| idari personel | **operations manager** (operasyon müdürü) |

Gerekçe `[KANIT]`: "Their job is to block noise."

Bu kural teklif motoru §2.1 ile birebir uyumludur: alıcı bir şirket değil, evet/hayır diyebilen ve bütçeyi kontrol eden **kişidir.**', 'procedure', 'list', '4.3',
   2, 271, '6bbe0459794527d0b78a40c322a70009f647f329dfb966248f0aa3c97ac00204'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/07-lead-finder-motoru.md', '§4.4',
   '4.4 ⛔ ÇATIŞMA — kurs kuralı vs Türk mevzuatı', '**Bu, bu dosyadaki en önemli uyarıdır.**

| Katman | Ne diyor |
|---|---|
| **A — Kurs** (`THAiMzs3`) | `info@` gibi kurumsal kutulara **yazma.** Karar vericiye, kişiye yaz. |
| **H — Hukuk** (`ai-automation-core/SKILL.md` §2.3, KVKK) | **Yalnızca kurumsal kutu** (`info@`, `bilgi@`, `iletisim@`). `ad.soyad@` **toplanmaz, listeye alınmaz** — gerçek kişiyi tanımlayan adres kişisel veridir. |

**⭐ ÇÖZÜM — `SKILL.md` §0 önceliği: H, A''yı ezer.**

```
Türkiye''ye gönderim mi?
├── EVET → HUKUK KAZANIR.
│          · Sadece kurumsal kutu kullanılır.
│          · Karar vericiye ulaşma HEDEFİ korunur ama KANAL değişir:
│            - telefon yolu (§04) — karar vericiye doğrudan ulaşım
│            - yüz yüze (§04)
│            - kurumsal kutuya, mesajın İÇİNDE karar vericiye hitap
│              ("<ünvan> ile görüşmek istiyorum")
│          · İYS kaydı + ret kontrolü zorunlu (SKILL.md §2.2)
│          · Alıcı tacir/esnaf değilse SOĞUK GÖNDERİM YASAK (SKILL.md §2.1)
└── HAYIR → kurs kuralı uygulanabilir (yerel mevzuat ayrıca kontrol edilir)
```

**⚠️ Bu çatışma bir metin hatası değil, yapısal bir kısıttır.** Türkiye''de bu makinenin e-posta ayağı, kursun tarif ettiği hâliyle **çalıştırılamaz.** Cevap oranı yapısal olarak düşecektir; bu bir hedefleme başarısızlığı olarak yorumlanmamalıdır.

**Sosyal medya kanalı için not `[HİPOTEZ]`:** Kurs "social media details" topluyor. Instagram DM / LinkedIn mesajı, e-posta rejiminden farklı bir hukuki zemindedir — ama KVKK kişisel veri işleme kuralları toplama aşamasında yine geçerlidir. `[ARAŞTIRILMADI]` — ayrı inceleme gerekir.', 'gate', 'list', '4.4',
   0, 440, 'dee764fe47269493b3c780e5c204c876038e3e663683b7dd2c35184f3f9724e4'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/07-lead-finder-motoru.md', '§4.5',
   '4.5 DOĞRULAMA — ders yöntem vermiyor', 'Ders "verified contact details" ve "clean lead list" diyor ama **doğrulama ve temizleme yöntemi bu transkriptlerde yok.**
→ Yöntem için `ai-automation-core/SKILL.md` §4.3''e bak (DNS çözüm testi, bounce taraması, örneklem doğrulama, kapsama raporu). **Bunlar kurs kaynaklı değil, saha kaynaklıdır** ve orada öyle etiketlenmiştir.

---', 'procedure', 'list', '4.5',
   0, 93, '6fcdeb85bd7fcd5e355745e48c16782640481e64ab7af315de8b661c24176a35');

insert into skill_chunks (version_id, doc, section, heading, body, kind, engine, step, evidence_count, token_estimate, sha256)
values ((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/07-lead-finder-motoru.md', '§5.1',
   '5.1 ⭐ DERSİN VERDİĞİ TÜM SAYILAR [KANIT] · ders: bbASGYQ2 Money Matters (Bonus)', '> "They don''t show you the part where the exact setup they''re flexing costs $29 per month or $49 or $99 per month. And then the pro plan, the extra seats, the usage fee, the credits, the API costs, the[n] oh, you need Zapier too. Oh, you need a database too. And then suddenly you''re paying hundreds a month with zero clients."

| Sayı | Ne | Durum |
|---|---|---|
| **$29 / $49 / $99 per month** | Tipik SaaS abonelik fiyatları | Uyarı örneği — **hedef değil** |
| **"hundreds a month"** | Yığılma sonucu aylık toplam | Uyarı örneği |
| **14** | "most people online are subscribed to **14 tools** and have zero clients" | Karşıt örnek |

**⭐ BU DOSYADAKİ TÜM SAYILAR BUNLARDIR.**', 'procedure', 'list', '5.1',
   0, 189, '1c290fdc168364fadea7862c87f13125396966ee213ddc4efe04fba364db5f7e'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/07-lead-finder-motoru.md', '§5.2',
   '5.2 ⛔ FİYATLANDIRMA — ders sayı vermiyor', '| Aranan | Durum |
|---|---|
| Lead listesi ne kadara satılır | **ders sayı vermiyor** |
| Prototip ne kadara satılır | **ders sayı vermiyor** |
| Retainer tutarı | **ders sayı vermiyor** |
| İlk müşteri hedefi (tutar) | **ders sayı vermiyor** |
| Kaç lead gerekir | **ders sayı vermiyor** |
| Dönüşüm oranı beklentisi | **ders sayı vermiyor** |

→ Fiyat için **`01-teklif-motoru.md` §2.7 Pricing Gravity** (taban = işletme maliyeti × 3).

**Dersin verdiği tek teslimat kadansı `[KANIT]`** (`HodNXn88`): niş listelerin "**all delivered weekly**" — haftalık teslim. Bu bir fiyat değil, bir teslim ritmidir ve **Bölüm 5.6''daki erteleme kuralı yüzünden şimdilik uygulanmaz.**', 'gate', 'list', '5.2',
   1, 187, '121f25b3103195faa554898b016c9950aed8083e016087a7f0a770a9c05f667f'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/07-lead-finder-motoru.md', '§5.3',
   '5.3 ⭐⭐ ABONELİK KAPISI — "proven" tanımı [KANIT] · ders: bbASGYQ2 Money Matters', '> "I want you to remember this[:] you do not subscribe until the workflow is proven, and proven means you can generate leads, you can produce a prototype, you can run outreach and you can book conversations. When you can do that the tool cost becomes irrelevant because you''re not paying, you''re investing."

**⭐ BU, BU DOSYANIN EN SERT KARAR KURALIDIR. Dört koşul, dördü birden:**

```
[ ] 1. Lead üretebiliyor musun?         (bu makine)
[ ] 2. Prototip üretebiliyor musun?     (§06)
[ ] 3. Outreach çalıştırabiliyor musun? (§03/§04)
[ ] 4. Görüşme alabiliyor musun?        (§02''ye giden randevu)

DÖRDÜ DE ✅ → abone ol. Bu bir maliyet değil, yatırımdır.
BİRİ BİLE ❌ → ABONE OLMA. Hiçbir tutarda.
```

**Bu kapı, `06-prototip-motoru.md` §4.6''daki Cursor $20/ay kararının önündedir.**', 'gate', 'list', '5.3',
   0, 218, 'd17f0885e4af329622cbc2607bc6490d57d4d9060a657ceb5236d86bae84f41e'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/07-lead-finder-motoru.md', '§5.4',
   '5.4 ⭐ ARAÇ = ÇARPAN [KANIT] · ders: bbASGYQ2', '> "Tools are multipliers. If you don''t have a process you''re multiplying zero."

**Süreç yoksa araç sıfırı çarpar.** Bu tek cümle, araç alma dürtüsünün matematiksel testidir.

**"Free" tanımı `[KANIT]`:**
> "free doesn''t mean no cost. Free means effort instead of money. You either pay with cash [or with] competence and effort."

> "Beginners try to buy competence with subscriptions. Operators use effort to earn cash. Then they buy convenience later. That''s the order."

```
❌ YENİ BAŞLAYAN: abonelikle YETKİNLİK satın almaya çalışır
✅ OPERATÖR    : EMEKLE para kazanır → SONRA konfor satın alır
```', 'procedure', 'list', '5.4',
   1, 168, 'f9b885d9514c7c753b73bf69dbcbddbff011d7f6cda1e5e331279c6461d9124e'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/07-lead-finder-motoru.md', '§5.5',
   '5.5 ÜÇ "FREE EQUALS" [KANIT] · ders: bbASGYQ2', '> "One[,] free equals multiple emails… you create multiple emails. You use them strategically, not to scam, to learn, test and build outputs while you''re still in the earning phase. Most people refuse to do this because it feels like effort. Good. That effort is your advantage."

> "Two, free equals proof before purchase. Before you pay for a platform, you do one thing. You force it to prove itself. If it cannot produce the output you need during free credits, it''s not expensive, it''s useless."

> "Number three, free equals stack the ecosystem. Almost every AI platform is in the same game. Free tier, trial, credits, upgrade. So you learn how to extract value from the ecosystem. This is how you move fast without burning cash."

| # | Kural | Çalıştırılabilir hâli |
|---|---|---|
| 1 | **çoklu e-posta** | Öğrenme fazında birden fazla hesap. ⚠️ Bölüm 4.2 sınırları geçerli. |
| 2 | **satın almadan önce kanıt** | ⭐ **Ücretsiz kredilerde ihtiyacın olan çıktıyı üretemeyen araç pahalı değil, İŞE YARAMAZDIR.** Test: bedava katmanda gerçek çıktıyı üretebildi mi? |
| 3 | **ekosistemi yığ** | Her platform aynı oyunda (free tier → trial → credits → upgrade). Değeri ekosistemden çek. |', 'procedure', 'list', '5.5',
   0, 331, '6a9156c74445e0390942a359a09525df969f3e49c9fef51346a85bd961d777ba'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/07-lead-finder-motoru.md', '§5.6',
   '5.6 ⭐ MİNİMAL YIĞIN — kursun açık tercihi [KANIT] · ders: bbASGYQ2', '> "we would rather you have one simple workflow, one niche, one prototype capability, one outreach cadence, one booked conversation[,] all of this rather than a tool stack you can''t monetize."

```
1 workflow · 1 niş · 1 prototip yeteneği · 1 outreach cadence · 1 alınmış görüşme
                              >
                  paraya çeviremediğin araç yığını
```

**Kapanış kuralı `[KANIT]`:**
> "the market doesn''t reward set up[,] the market rewards outcomes"

**Davranış ayrımı `[KANIT]`:**
> "a broke person spends money to fuel [their] working[,] whereas an operator works to earn money[.] one feels productive[,] one becomes profitable"

⚠️ "Üretken hissetmek" vs "kârlı olmak" ayrımı, `05-cerceve-motoru.md` §3.9''daki "confuse progress with productivity" ve teklif motoru §1.3''teki ilerleme testiyle aynı kök teşhistir.', 'procedure', 'list', '5.6',
   2, 231, 'fe43f0be6392f644baab972c99d24db7f81cea256b2175ee66d2d8c49b296c47'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/07-lead-finder-motoru.md', '§5.7',
   '5.7 ⭐ ERİŞİM EKONOMİSİ [KANIT] · ders: HodNXn88 Money Printer Go Brrr', '> "Money doesn''t start at the sales call. Money starts with access. And you just built access on demand."

**Kural:** Para satış görüşmesinde başlamaz, **erişimde başlar.** Görüşme sayısı düşükse çözüm satış eğitimi değil, erişim üretimidir.

**"Money printer" tanımı `[KANIT]`:**
> "Not because it magically deposits cash into your account, but because it prints the one thing that produces cash. A constant flow of decision maker access."

Girdi/çıktı `[KANIT]`: "your input is simple. You''ve run the machine, get a fresh list, take action. And the output is new prospects, new conversations, new opportunities, new revenue."', 'text', 'list', '5.7',
   2, 175, '85f451f07cc5af34529adbe784f073fa77815cd1060a29ecb6d3faf162f716f7'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/07-lead-finder-motoru.md', '§5.8',
   '5.8 ⭐ DUYGUSAL KONTROL — ölçülebilir bir çıktı [KANIT] · ders: HodNXn88', '> "This machine doesn''t just find leads, it gives you emotional control. Most people get desperate because they''re dealing with scarcity, right? One prospect didn''t reply, one lead ghosted, one call didn''t convert, and then they spiral. You won''t spiral because when you have a pipeline, you stop needing any single person. You stop chasing, you stop pleading and you stop over explaining. You become calm. And calm is power in sales."

**⭐ BU BİR TEŞHİS ARACIDIR:**

| Davranış | Ne demek | Ne yapılır |
|---|---|---|
| Tek prospect''i kovalıyorsun | pipeline yetersiz | **makineyi çalıştır**, satış tekniği arama |
| Yalvarıyorsun / aşırı açıklıyorsun | pipeline yetersiz | makineyi çalıştır |
| Cevapsızlık moralini bozuyor | pipeline yetersiz | makineyi çalıştır |
| **Sakinsin** | pipeline yeterli | devam |

**"Calm is power in sales."** — Sakinlik bir kişilik özelliği değil, **pipeline''ın bir fonksiyonudur.**

Bu, teklif motoru §1.3''teki *"You stop chasing, you start filtering"* ve §2.0''daki "pricing becomes calm" ifadeleriyle aynı zincirdedir: **sakinlik teklif ve pipeline sağlığının göstergesidir.**', 'procedure', 'list', '5.8',
   0, 309, '625d7ad130484022a51a3bcbf8bc1b0edaf3e7573377bc4f0b601dfc992a1b6b'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/07-lead-finder-motoru.md', '§5.9',
   '5.9 ⭐ SATILABİLİR AMA ŞİMDİ SATMA [KANIT] · ders: HodNXn88', '> "what you built is not student work. It''s a deliverable. Most businesses have the same pain. We need more leads. We don''t know who to contact. We waste time on the wrong people. We don''t even have clean lists. And most agencies, closers, consultants and founders would happily pay for niche specific business lists, correct decision maker contacts, emails and socials, all delivered weekly. So yes, you could sell this as a system, not as an automation, as a pipeline asset."

**⭐ UYARI — kapı `[KANIT]`:**
> "But a word of warning, do not get distracted. This system is not the finish line, it''s the fuel line. If you start trying to sell the lead finder itself before you master the full process, you''ll fall into the same trap everyone else does. Building cool things that never get monetized properly."

```
Lead finder''ı ÜRÜN olarak satmak
├── Tam süreci (lead → prototip → outreach → görüşme → ödeme → teslim)
│   ustalıkla yapabiliyor musun?
│   ├── HAYIR → ⛔ SATMA. Bu makine YAKIT HATTIDIR, bitiş çizgisi değil.
│   └── EVET  → satılabilir. "as a pipeline asset", "not as an automation".
```

**⭐ HAZIR ACI CÜMLELERİ `[KANIT]`** — teklif motoru §2.2 için doğrudan kullanılabilir:
> "We need more leads. We don''t know who to contact. We waste time on the wrong people. We don''t even have clean lists."

Bunlar `05-cerceve-motoru.md` §2.10''daki "alıcının kendi cümlesi" kuralının hazır örnekleridir — AI kelimesi geçmiyor.', 'gate', 'list', '5.9',
   2, 398, '0372a6305c4eeac7738a89749e2ef7cdcfadc962f74178289c6533886e7b6b0e'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/07-lead-finder-motoru.md', '§5.10',
   '5.10 SONRAKİ ADIM ZİNCİRİ [KANIT] · ders: HodNXn88', '> "This machine exists to feed the next step. And the next step is build the prototype for the current AI awareness cycle. Then turn outreach into booked conversations, then turn conversations into payments, then deliver."

```
BU MAKİNE → PROTOTİP (§06) → OUTREACH→GÖRÜŞME (§03/§04) → ÖDEME (§02/§01) → TESLİM (Bölüm 6)
```

**Zihniyet değişimi `[KANIT]`:**
> "you''re not looking for clients anymore. You''re running an operation. The lead finder is your intake system."
> "you never have to ask, who do I message? You already have people. Every day, forever."

---', 'procedure', 'list', '5.10',
   1, 157, 'd58ebaa6b19099160bf5039967c28da57db0fc2eb4cd2488e536b0868e293ffa'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/07-lead-finder-motoru.md', '§6.1',
   '6.1 ⭐ SINIR ÇİZGİSİ [KANIT] · ders: z6R1RS6r What Are You Installing?', '> "Up until now we''ve built a prototype, right? Something we could actually send to Leads and say hey, this is what we can do. That was about speed and positioning. Now we''ll shift gears. It''s time to create the functionality for their website. So we are turning a prototype into a real production ready system. This will be something that will handle users[''] real bookings, real payments, real real data."

| | Prototip (§06) | Kurulum (bu bölüm) |
|---|---|---|
| Amaç | **hız ve konumlanma** | **çalışan üretim sistemi** |
| Veri | kurgusal | **gerçek** |
| Rezervasyon | demo buton | **gerçek** |
| Ödeme | yok | **gerçek** |
| Ne zaman | satıştan **önce** | satıştan **sonra** |', 'procedure', 'list', '6.1',
   0, 190, '2ae86a0f037d7eb63bbd750e78ed3e0983d58d82ab423ad15b074640c7e8835d'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/07-lead-finder-motoru.md', '§6.2',
   '6.2 ⭐ KOD YAZILMADAN ÖNCE DİSİPLİN [KANIT] · ders: z6R1RS6r', '> "before we touch any code, we are setting some rules by experience. When a project grows, chaos will also grow with it. So we need to put some discipline in place."

**⭐ KURAL: Proje büyüdükçe kaos da büyür. Disiplin kod öncesi kurulur.**

**Altı disiplin unsuru `[KANIT]`:**
> "we''ll talk about project management, we''ll talk about GitHub, error tracking, notifications, communication channels, clear workflows and creating implementation plans."

| # | Unsur | §06 ile bağı |
|---|---|---|
| 1 | Proje yönetimi | — |
| 2 | **GitHub** | ✅ §06 Bölüm 5.2 — kaynak doğruluk |
| 3 | Hata takibi (error tracking) | kısmen §06 Bölüm 3.4 (Vercel logs) |
| 4 | Bildirimler | — |
| 5 | İletişim kanalları | — |
| 6 | Net iş akışları + **uygulama planları** | ✅ §06 Bölüm 2.1 — `implementation_*.md` |

**⭐ 2 ve 6, §06''daki disiplinle birebir aynıdır.** Yani prototip fazındaki disiplin, kurulum fazında da geçerlidir — değişen ölçek, kural değil.', 'procedure', 'list', '6.2',
   1, 262, '1fafc7a00a179105d91d1fd68766743ed0d84a5f872d95b810c789e0bf1aef48'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/07-lead-finder-motoru.md', '§6.3',
   '6.3 KURULUM KAPSAMI [KANIT] · ders: z6R1RS6r', '**CRM çekirdeği:**
> "We''ll create a full CRM for a business. This will include client management, session management, booking, logic, admin pages, user dashboards, authentication with roles, the whole system."

**Ödeme:**
> "we''re also going to explore payments with Stripe, we will explore webhooks handling successful payments."

**Veri toplama ve takvim:**
> "We will learn how to collect data through forms and calendars to book calls. For example using Calendly or Cal.com."

**E-posta otomasyonu:**
> "We will trigger email automations… using third party platforms to also trigger any automation[,] email marketing campaigns you''d like so that you can implement any of these tools based on your needs[,] based on the project that you have at hand."

**Bulunabilirlik:**
> "Finally, we''ll make sure that the outside world can actually find what we''ve built. We''re talking about search, indexing. We''ll talk about SEO, AEO and Geo, Google search console[,] webmaster tools for Microsoft and Yahoo, and measurement using platforms like SEMrush."

```
KURULUM KAPSAMI (6 blok)
├── 1. DİSİPLİN      : proje yönetimi · GitHub · hata takibi · bildirim ·
│                      iletişim · net akışlar · uygulama planları
├── 2. CRM           : müşteri · seans · rezervasyon · mantık · admin sayfaları ·
│                      kullanıcı panelleri · rollü kimlik doğrulama
├── 3. ÖDEME         : Stripe · başarılı ödeme webhook''ları
├── 4. VERİ/TAKVİM   : formlar · Calendly / Cal.com
├── 5. E-POSTA OTOM. : üçüncü parti platformlar
└── 6. BULUNABİLİRLİK: arama · indeksleme · SEO · AEO · GEO ·
                       Google Search Console · Bing/Yahoo webmaster · SEMrush
```

**⭐ Blok 6, `05-cerceve-motoru.md` §2.11''deki döngü gerekçesiyle birebir eşleşiyor:** AEO''nun yükselişi orada döngüyü yaratan dört kuvvetten biriydi; burada teslimatın bir parçası oluyor. **Döngüde satılan şey, teslimatta kurulan şeydir.**', 'procedure', 'list', '6.3',
   0, 532, 'b887fb862772486aa2a384f8c665a9a182ca83d83a097119d9c56c2ba22242ff'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/07-lead-finder-motoru.md', '§6.4',
   '6.4 KAPANIŞ KURALI [KANIT] · ders: z6R1RS6r', '> "So let''s go. Stay disciplined, follow the structure and build properly."

**disiplinli kal · yapıyı takip et · düzgün kur**', 'text', 'list', '6.4',
   0, 35, '98ed26baa7075bfd4ec30536a53e4ae34132019f24942a5479094f627e09251c'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/07-lead-finder-motoru.md', '§6.5',
   '6.5 ⚠️ BU BÖLÜMÜN KAPSAMI — dürüst uyarı', '**Bu kategoride (KAT5 · *Installing The Current AI Awareness Cycle*) 48 ders var, transkripti olan yalnızca 1 tanesi — bu giriş dersi.** Kalan 47 ders altyazısız ekran kaydıdır.

**Sonuç:** Bu bölüm **ne kurulacağını** söyler, **nasıl kurulacağını söylemez.** `ai-automation-core/SKILL.md` §7''deki kural geçerlidir:
> Teslim mimarisi genel mühendislik bilgisiyle kurulur, **"kurs böyle diyor" denmez.**

**Sabit kural (SKILL.md §7):** Ödeme akışı ilk günden kurulur. Tahsilat yolu olmayan teklif satılmaz.

---', 'text', 'list', '6.5',
   0, 142, 'c73ff4220a348755f7ea63aa887c6f58e9701efb065fa2599cb26fb2009d44c2'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/07-lead-finder-motoru.md', '§7',
   '7. RECLA EŞLEŞTİRMESİ', '> **Bu bölüm ürüne özgüdür. Bölüm 0–6 ve 8 sektör/ürün bağımsız çekirdektir ve Recla''dan bağımsız çalışır.**

**Recla''nın bilinen kapsamı:** Google Places lead arama · e-posta / Instagram DM / WhatsApp kanalları · onay kuyruğu · Claude beyni · **ajans modu YOK** · **İYS entegrasyonu YOK.**', 'text', 'list', '7',
   0, 81, '7570be638750951fd6024c521aeb809c6358c46c178ba511ae99468cdc48b88a'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/07-lead-finder-motoru.md', '§7.1',
   '7.1 MAKİNE PARÇA PARÇA — ne var, ne yok', '| # | Kursun makinesindeki parça | Kaynak ders | Recla''da | Not |
|---|---|---|---|---|
| 1 | **Nişteki işletmeleri bul** | `THAiMzs3` · `HodNXn88` | ✅ **VAR** — Google Places | Kurs da Google''ı kaynak alıyor (ders başlığı: *"Using Google To Find Business"*) |
| 2 | **İşletmedeki doğru kişiyi bul** ("identify who actually runs things") | `THAiMzs3` | ❌ **YOK** | ⭐ En büyük boşluk. Google Places işletme döndürür, **kişi döndürmez.** Kursun ayrı bir modülü var: *"Lean Mean Lead Finder Machine: Finding Persons"* |
| 3 | **E-posta çek** | `THAiMzs3` | ⚠️ **KISMÎ** | Recla e-posta **kanalına** sahip. Kurs e-posta **keşfine** ihtiyaç duyar. Kanal ≠ keşif. |
| 4 | **Sosyal profil çek** | `HodNXn88` | ⚠️ **KISMÎ** | Recla Instagram DM **kanalı** var; profil **keşfi** ayrı iştir. |
| 5 | **Doğrulanmış iletişim bilgisi** ("verified contact details") | `THAiMzs3` | ❌ **YOK / BİLİNMİYOR** | Doğrulama yöntemi kursta da yok (Bölüm 4.5) → `SKILL.md` §4.3 saha kuralları uygulanır |
| 6 | **Temiz lead listesi olarak organize et** | `THAiMzs3` | ⚠️ **KISMÎ** | Onay kuyruğu var; **dışa aktarılabilir `<LİSTE>` varlığı** ayrı bir şey |
| 7 | LLM = beyin katmanı | `KvPytDLe` | ✅ **VAR** — Claude | Kursun üç katmanlı mimarisindeki "brain" (Bölüm 3.4) |
| 8 | n8n = kablolama katmanı | `KvPytDLe` | ➖ **GEREKMİYOR** | Recla kendi akışını taşıyor; katman kavramsal olarak hâlâ geçerli (teşhis için) |
| 9 | WhatsApp kanalı | — | ✅ **VAR** | **Kursta yok.** Recla''nın kurs dışı eklentisi. |
| 10 | Onay kuyruğu | — | ✅ **VAR** | **Kursta yok.** ⭐ Türkiye hukuk kapısını (Bölüm 4.4) uygulanabilir kılan asıl mekanizma budur. |
| 11 | **Ajans modu** (makineyi müşteri için çalıştırma, haftalık liste teslimi) | `HodNXn88` | ❌ **YOK** | ⚠️ Ama **kurs zaten bunu erteliyor** (Bölüm 5.9) — bu eksiklik kurs kuralıyla **uyumludur** |
| 12 | **İYS entegrasyonu** | — (hukuk katmanı) | ❌ **YOK** | ⛔ **Türkiye''de sert engel** — aşağıya bak |', 'gate', 'list', '7.1',
   0, 536, '31099e2a7e2c23e0008839c308a4a76df471de8f039ad9f904bdf1f3efb471d3'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/07-lead-finder-motoru.md', '§7.2',
   '7.2 ⭐ ÜÇ KRİTİK BOŞLUK', '**BOŞLUK 1 — "Doğru kişiyi bul" adımı yok (parça 2)**
Kursun makinesi üç işten ikincisini yapamıyor demektir. Sonuç: Recla, `THAiMzs3`''teki gatekeeper kuralını (Bölüm 4.3) **teknik olarak uygulayamaz** — kişiyi bulamadan karar vericiye yazamaz.
→ **Ama Türkiye''de bu boşluk bir avantaja dönüşür** (aşağıya bak).

**BOŞLUK 2 — İYS entegrasyonu yok (parça 12)**
`ai-automation-core/SKILL.md` §2.2''ye göre Türkiye''de ticari e-posta gönderiminden önce **zorunlu:** İYS marka kaydı · tüm adreslerin İYS''ye kaydı · **ret kontrolü** · ret edenlerin listeden çıkarılması · 3 iş günü içinde ret işleme ve İYS bildirimi.
⛔ **Bu adım Recla''da yok.** Sonuç: **Recla''nın e-posta kanalı Türkiye''de soğuk gönderim için tek başına yasal olarak çalıştırılamaz.** İYS süreci **Recla dışında, elle** yürütülmek zorundadır ve bu bir opsiyon değil, bir ön koşuldur.

**BOŞLUK 3 — Doğrulama katmanı yok (parça 5)**
Ne kurs ne Recla doğrulama yöntemi veriyor. → `SKILL.md` §4.3 zorunlu adımları elle uygulanır: DNS çözüm testi · bounce taraması · en az 4 kaydın kendi sitesine karşı denetimi · kapsama raporu.', 'gate', 'list', '7.2',
   0, 302, '30e8cda2731225bddc2c5c4761eb93a03b53ffe9e0ca98086af2c1cfe9aacda9'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/07-lead-finder-motoru.md', '§7.3',
   '7.3 ⭐ ÇATIŞMANIN ÇÖZÜLDÜĞÜ YER — Boşluk 1''in avantaja dönmesi', '| | Kurs (A) | Türk hukuku (H) | Recla''nın yaptığı |
|---|---|---|---|
| Hedef adres | kişi (`ad.soyad@`) | **yalnızca kurumsal kutu** | Google Places → **kurumsal kutu** |
| Sonuç | çatışma | — | ✅ **hukukla uyumlu** |

**Recla''nın "doğru kişiyi bulamama" eksikliği, Türkiye''de bir KVKK uyum özelliğine dönüşür.** Bu tesadüftür, tasarım değildir — ama sonuç doğrudur.

**⭐ Karar vericiye ulaşma HEDEFİ korunur, KANAL değişir:**
```
Kurumsal kutuya yazılır (hukuk) — AMA mesajın içinde karar vericiye hitap edilir.
   → §03 Email X iskeletinde alıcı adresi kurumsal, muhatap karar vericidir.
Karar vericiye doğrudan erişim gerekiyorsa:
   → §04 TELEFON yolu (kapı tutucu prosedürü orada tanımlı)
   → §04 YÜZ YÜZE yolu
```', 'procedure', 'list', '7.3',
   0, 201, '715b2749e900376e3f53eddbb2249c6b07c80545caf721944d44eeadc8bc3fd5'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/07-lead-finder-motoru.md', '§7.4',
   '7.4 ⭐ RECLA İÇİN ÇALIŞTIRMA SIRASI', '```
1. NİŞ SEÇ (Bölüm 1 + 3)                      → Recla dışında, LLM ile
   ⛔ + SKILL.md §2.1 hukuk kapısı:
      alıcı tacir/esnaf değilse DİKEY DEĞİŞTİR
      (tüketici müşterili dikeyler: diş kliniği, estetik, emlak, özel eğitim…)
2. İŞLETMELERİ BUL                             → ✅ Recla Google Places
3. DOĞRULA (SKILL.md §4.3)                     → ❌ elle
4. İYS: kayıt + ret kontrolü + temizleme       → ❌ Recla dışında, ZORUNLU
5. PROTOTİP KUR (§06)                          → Recla dışında
6. OUTREACH (§03/§04)                          → ✅ Recla kanalları + onay kuyruğu
   · zorunlu alt bilgi bloğu (SKILL.md §2.2)
   · konu satırında `Tanıtım:` ibaresi
   · çalışan ret bağlantısı
7. GÖRÜŞME (§02) → TEKLİF (§01) → TESLİM (Bölüm 6)
```', 'gate', 'list', '7.4',
   0, 208, 'cf0419803c157e68eda5c99d893ae54ca40f7946ce21c0200cbe90f01c27d48b'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/07-lead-finder-motoru.md', '§7.5',
   '7.5 AJANS MODU — kursla uyumlu eksiklik', 'Kurs `HodNXn88`''de makinenin satılabilir olduğunu söylüyor ama **açıkça erteliyor:** *"do not get distracted… If you start trying to sell the lead finder itself before you master the full process, you''ll fall into the same trap."*

**Sonuç:** Recla''da ajans modunun olmaması **şu an bir eksiklik değildir.** Bölüm 5.9''daki dört koşul (lead + prototip + outreach + görüşme) sağlanana kadar bu özelliğe ihtiyaç yoktur. Sağlandığında yeniden değerlendirilir.

---', 'text', 'list', '7.5',
   0, 128, '8f44bae18d9bed71dbe657df36ccec5b1da085f784162a07d77a80e3a19236e3'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/07-lead-finder-motoru.md', '§8.1',
   '8.1 ⚠️ EN BÜYÜK BOŞLUK — makinenin nasıl kurulduğu', '**Bu 11 dersin hiçbiri makinenin nasıl kurulduğunu anlatmıyor.** Transkriptli olanlar giriş (7 ders), köprü (1 ders) ve çıkış (1 ders) dersleridir.

Kurs yapısındaki iki asıl inşa modülü — **ders başlıklarından biliniyor, transkriptleri yok:**

| Modül | Ne yapar | Durum |
|---|---|---|
| *Lean Mean Lead Finder Machine: **Using Google To Find Business*** | Adım 1 — işletme bulma | ⚠️ **ekran kaydı** — `KvPytDLe` bu modülün giriş dersidir, kurulum değil |
| *Lean Mean Lead Finder Machine: **Finding Persons*** | Adım 2 — kişi bulma | ⚠️ **ekran kaydı** — `HodNXn88` bu modülün çıkış dersidir, kurulum değil |

**Sonuç:** Bu motor makinenin **ne yaptığını, neden yaptığını ve çıktısıyla ne yapılacağını** taşır. **Nasıl kurulduğunu taşımaz.** n8n node yapısı, API bağlantıları, parsing mantığı, doğrulama adımları — hiçbiri bu transkriptlerde yok.

`ai-automation-core/SKILL.md` §9 kuralı geçerlidir: teknik kurulum soruları geldiğinde **"kurs böyle diyor" denmez**, genel mühendislik bilgisiyle çözülür ve öyle etiketlenir.', 'procedure', 'list', '8.1',
   0, 286, 'ed64f70e2fa92739ba0f19fc4254cfcd47e524e8023c27179e047577e8cf5757'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/07-lead-finder-motoru.md', '§8.2',
   '8.2 Kampüs/platform içeriği — devredilemez', '| İçerik | Ders | Neden girmedi |
|---|---|---|
| Üç yardım kanalının adları (`language models`, `nodemation help`, `lead finder help`) | `KvPytDLe` | Kanal adları platforma özgü. **Katmana göre teşhis mantığı motora alındı** (Bölüm 3.4). |
| "sir when airdrop" ifadesinin kampüs içi anlamı | `KvPytDLe` | Kültürel referans. Çekirdeği ("kafa karışıklığı = inşa fazı göstergesi") Bölüm 3.4''e alındı. |', 'procedure', 'list', '8.2',
   0, 112, 'b402291df0551c262fd9fca5fc4c58c753e9bce649139273a1dde14c8713a842'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/07-lead-finder-motoru.md', '§8.3',
   '8.3 qBFUWYs9 Technical AI Professor — büyük ölçüde motora girmedi', 'Bu ders bir **eğitmen tanıtımıdır.** Operasyonel içeriği azdır.

| İçerik | Durum |
|---|---|
| Sistem mimarisi yöntemi (netleş → parçala → basit mantıkla bağla) + "if you see it, you can build it" | ✅ **Bölüm 3.6''ya girdi** |
| Bozulunca ne yapacağını bilmek = yetkinlik | ✅ **Bölüm 3.6''ya girdi** |
| Eğitmenin özgeçmişi (full stack developer, veri analisti, mühendislik/veri bilimi geçmişi) | ❌ kural üretmiyor |
| Ev sunucusu kurma, sistemlere fiziksel dünyada eylem kazandırma merakı | ❌ kural üretmiyor |
| Slaytları **Gemini Canvas** ile ürettiği | ❌ araç bahsi, kural değil |
| **Aylık workshop** — "each workshop is only available for that particular month" | ❌ kampüse özgü **ve süresi dolan** içerik |
| "Being curious is one of the main fuels" | ❌ motivasyon ifadesi, karar kuralı değil |', 'procedure', 'list', '8.3',
   0, 223, 'dea950132fee556aa3ab1d39b0324fe289d2fd454abdb92fd0f42350b35e6c8a'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/07-lead-finder-motoru.md', '§8.4',
   '8.4 Sayısal boşluklar — buraya sayı uydurma', '**Bu 11 derste geçen TÜM sayılar:** `$29` · `$49` · `$99` (aylık SaaS uyarı örnekleri) · `14` (araç aboneliği karşıt örneği) · `1000` (LLM prompt''undaki niş sayısı) · `3` (pazar sayısı) · `3` (makinenin iş sayısı) · **başka sayı yok.**

| Aranan eşik | Durum |
|---|---|
| Hız eşikleri (gün/hafta) | **ders sayı vermiyor** (Bölüm 0.7) |
| Fiyat, retainer, lead başı değer | **ders sayı vermiyor** (Bölüm 5.2) |
| Gerekli lead sayısı, dönüşüm oranı | **ders sayı vermiyor** |
| Günlük/haftalık outreach hacmi | **ders sayı vermiyor** → §03 cadence |
| Kaç niş test edilir, ne zaman değiştirilir | **ders sayı vermiyor** |
| Ücretsiz katman kredi miktarları | **ders sayı vermiyor** → §06 Bölüm 4.2 (v0/Bolt ölçümleri) |', 'procedure', 'list', '8.4',
   0, 200, '9f0e466a2101873ba5b6aec55587afd1ee9130b83f6572f8e1f9007bffbfd67c');

insert into skill_chunks (version_id, doc, section, heading, body, kind, engine, step, evidence_count, token_estimate, sha256)
values ((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/07-lead-finder-motoru.md', '§8.5',
   '8.5 Kavramsal çelişkiler ve tekrarlar — birleştirilmedi', '| Konu | Kaynak 1 | Kaynak 2 | Karar |
|---|---|---|---|
| Satın alma tetikleyicileri | `XWobK9US`: time · cost · **output** · **friction** | `BjdAwbAU` (§01): time · cost · **revenue** · **risk** | **Ayrı tutuldu** (Bölüm 0.3). Teklifte §01 esas alınır. |
| Prototipin işlevleri | `jwarKBxg`: icra gösterir · mümkünü gösterir · **korkuyu kaldırır** | `xcjCJlOG` (§05): yetkinlik gösterir · **belirsizliği kaldırır** · geleceği gerçek hissettirir | **Ayrı tutuldu** (Bölüm 2.3). Ortak çekirdek: ikna değil, korku/belirsizlik kaldırma. |
| Yapılandırılmış soru formatı | `KvPytDLe` (5 alan) | `uIzvbJ3p` (5 alan, §05 B.5.8) | **Aynı format, iki kategoride tekrar** → kampüs standardı sayıldı. |
| E-posta hedefi | `THAiMzs3`: `info@`''ya yazma | KVKK: yalnızca `info@` | ⛔ **Gerçek çatışma.** Bölüm 4.4''te açıkça belgelendi, hukuk kazandı. |', 'gate', 'list', '8.5',
   0, 234, 'acf859d8f1faeeecb5ffc37eb5c77fa3b78204d206c1055188ad5feb1f755833'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/07-lead-finder-motoru.md', '§8.6',
   '8.6 Transkript sorunları', '- `iycsZcQC` Generalist vs. Specialist: *"Understanding a market is [rare]"* — cümle yarım. Bağlamdan "nadir olan pazarı anlamaktır" okundu; alıntı birebir korundu.
- `iycsZcQC`: *"Struggling with a niche is a specific profession you build for"* — muhtemelen önceki cümlenin ("...or everyone struggling with...") devamı yanlış bölünmüş. Anlam net olduğu için kural kuruldu (Bölüm 1.5).
- `KvPytDLe` Sir! When Airdrop?: **"NAN"** = ASR''nin **n8n** okuması. Motorda n8n olarak yorumlandı; alıntılarda `[n8n]` parantezle işaretlendi.
- `bbASGYQ2` Money Matters: transkriptte anormal boşluklu kelime aralıkları var (*"free  doesn''t  mean  no  cost"*). Alıntılarda normalize edildi, kelimeler değiştirilmedi.
- `bbASGYQ2`: *"We use those outputs to get a pain. client"* — muhtemelen "to get a **paying** client". Bu belirsiz cümle üzerine **kural kurulmadı.**
- `bbASGYQ2`: fiyat listesinde ASR tekrarı var — *"costs $29 per month or $49 or $49. $99 per month"*. Alıntıda tekrar sadeleştirildi; **fiyatlar değiştirilmedi: $29 · $49 · $99.**
- `XWobK9US` Money Loves Speed · `THAiMzs3`: yarım kalan kelimeler köşeli parantezle tamamlandı (*"If you [message] anyone at info"*, *"a[chieve] conversion"*). Tahmin gerektiren yerlerde parantez içi bırakıldı, kural kurulmadı.', 'text', 'list', '8.6',
   0, 352, 'a89fd1be6f7179cb27f05cf374362f5c6914ea85958c547202e37a1f0aae0ffd'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/07-lead-finder-motoru.md', '§8.7',
   '8.7 Bu 11 derste OLMAYAN ama motorun ihtiyaç duyduğu şeyler', '| Eksik | Nerede aranmalı |
|---|---|
| Lead doğrulama ve temizleme yöntemi | `SKILL.md` §4.3 (saha kaynaklı, kurs değil) |
| Liste kaynak önceliği (resmî kayıt > dernek > dizin > firma sitesi) | `SKILL.md` §4.1 (saha kaynaklı) |
| Eleme kriterleri (zincir, holding, ölü site) | `SKILL.md` §4.4 (saha kaynaklı) |
| Niş değiştirme kararı — ne zaman, hangi sinyalde | **Ders vermiyor.** `[ARAŞTIRILMADI]` |
| Aynı anda birden fazla niş çalıştırma | **Ders vermiyor** — aksine "one niche" diyor (Bölüm 5.6) |
| KVKK/İYS uyumlu lead toplama | `SKILL.md` §2 — **kurs bu konuya hiç değinmiyor** |
| Türkiye''de tacir/esnaf ayrımı ve dikey elemesi | `SKILL.md` §2.1 — kurs değinmiyor |
| Lead listesinin saklanması, güncellenmesi, bayatlama süresi | **Ders vermiyor.** `[ARAŞTIRILMADI]` |

---', 'procedure', 'list', '8.7',
   0, 219, 'f005cb9acb03c843a4559a1d2606c83f21c1d8dc058f4778460da5faf808a58c'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/07-lead-finder-motoru.md', 'EK: MOTORUN TEK SAYFALIK AKIŞI',
   'EK: MOTORUN TEK SAYFALIK AKIŞI', '```
┌─ 0. YOL SEÇİMİ (§0) ─────────────────────────────────────────────────┐
│  Şirket mi kurmak istiyorsun, para mı kazanmak?                      │
│  → B2B. Reklam/funnel/viralite/hype YOK.                             │
│  → Gereken: problem · çözüm · net anlatma                            │
│  → Hedef: BİR karar verici (kitle değil)                             │
└──────────────────────────────┬───────────────────────────────────────┘
                               ▼
┌─ 1. İKİ KARAR (§1, §3) ──────────────────────────────────────────────┐
│  PAZAR : health | wealth | relationships  ← tutkuya göre DEĞİL        │
│  NİŞ   : LLM''e "List 1000 professional niches that have established   │
│          businesses and spend money on operations, marketing or admin"│
│          → gerçek/anlaşılır/hayal edilebilir olanı seç (havalı olanı  │
│            değil)                                                     │
│  ÇIKTI : "Nişim ___."  (bir MESLEK)                                   │
│  ⛔ TÜRKİYE: alıcı tacir/esnaf değilse DİKEY DEĞİŞTİR (SKILL.md §2.1) │
└──────────────────────────────┬───────────────────────────────────────┘
                               ▼
┌─ 2. MESLEK ARAŞTIRMASI (§1.7) ───────────────────────────────────────┐
│  Nasıl çalışır? Ne yavaşlatır? Ne para kaybettirir? Neden bıkmışlar? │
│  → §01 Bölüm 2.2''nin ham maddesi                                     │
└──────────────────────────────┬───────────────────────────────────────┘
                               ▼
┌─ 3. MAKİNEYİ ÇALIŞTIR (§2.5) ────────────────────────────────────────┐
│  1 işletmeleri bul → 2 doğru kişiyi bul → 3 e-posta+sosyal çek        │
│  → temiz <LİSTE>                                                      │
│  ⛔ TÜRKİYE: sadece kurumsal kutu · İYS kaydı+ret kontrolü ZORUNLU    │
│              (§4.4 — kurs kuralıyla çatışır, HUKUK KAZANIR)          │
└──────────────────────────────┬───────────────────────────────────────┘
                               ▼
┌─ 4. KAYNAK KAPISI (§5.3) ────────────────────────────────────────────┐
│  Abone olmadan önce DÖRT koşul:                                      │
│  [ ] lead üretebiliyorum  [ ] prototip üretebiliyorum                 │
│  [ ] outreach çalıştırabiliyorum  [ ] görüşme alabiliyorum           │
│  Biri bile eksikse → HİÇBİR ABONELİK ALINMAZ                         │
│  "Tools are multipliers. If you don''t have a process you''re           │
│   multiplying zero."                                                  │
└──────────────────────────────┬───────────────────────────────────────┘
                               ▼
┌─ 5. TEŞHİS KONTROLÜ ─────────────────────────────────────────────────┐
│  Prospect karşılaştırıyor/pazarlık ediyor/erteliyor? → ÇOK GENELSİN  │
│      → nişi daralt (§1.9)                                            │
│  Tek prospect''i kovalıyorsun / yalvarıyorsun?  → PIPELINE YETERSİZ   │
│      → makineyi çalıştır, satış tekniği arama (§5.8)                 │
│  Outreach sonuç vermiyor? → METİN DEĞİL, HEDEFLEME (§2.7)            │
└──────────────────────────────┬───────────────────────────────────────┘
                               ▼
┌─ 6. ÇIKIŞ (§5.10) ───────────────────────────────────────────────────┐
│  <LİSTE> → §06 PROTOTİP → §03/§04 OUTREACH → §02 GÖRÜŞME             │
│  → §01 TEKLİF → ÖDEME → §6 KURULUM                                   │
│  ⛔ Lead finder''ı ÜRÜN olarak satma — tam süreç ustalaşana kadar     │
│     "This system is not the finish line, it''s the fuel line."        │
└──────────────────────────────────────────────────────────────────────┘
```

---', 'gate', 'list', '',
   0, 994, '851e66b510c6a2c3a4ffc155f605584f1b013c127988dd15c3097eb035058ebb'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/07-lead-finder-motoru.md', '§11',
   'KAYNAK DERS DİZİNİ (11)', '| # | id | Kategori | Başlık | Bu dosyada nerede |
|---|---|---|---|---|
| 1 | `XWobK9US` | KAT2 | Money Loves Speed | **0.1** · 0.2 · 0.3 · **0.4** · 0.5 · 0.6 |
| 2 | `iycsZcQC` | KAT2 | Generalist vs. Specialist | 1.1 · **1.2** · **1.3** · 1.4 · **1.5** · 1.6 · 1.7 · **1.8** · **1.9** |
| 3 | `Egw4xE0g` | KAT2 | Plug & Play LLMs | 3.1 · **3.2** · **3.3** · 3.5 |
| 4 | `jwarKBxg` | KAT2 | Method To The Madness | **2.1** · **2.2** · 2.3 · **2.4** |
| 5 | `THAiMzs3` | KAT2 | Lean Mean Lead Machine | **2.5** · 2.6 · **2.7** · 2.8 · **4.3** · 4.5 |
| 6 | `aCvGR13D` | KAT2 | Free Email Aikido (Bonus) | **4.1** · 4.2 |
| 7 | `bbASGYQ2` | KAT2 | Money Matters (Bonus) | 5.1 · **5.3** · **5.4** · 5.5 · **5.6** |
| 8 | `KvPytDLe` | KAT2 | Sir! When Airdrop? | **3.4** |
| 9 | `HodNXn88` | KAT2 | Money Printer Go Brrr | 2.5 · 5.7 · **5.8** · **5.9** · 5.10 |
| 10 | `qBFUWYs9` | KAT2 | Technical AI Professor | **3.6** · 8.3 |
| 11 | `z6R1RS6r` | KAT5 | What Are You Installing? | **6.1** · **6.2** · 6.3 · 6.4 · 6.5 |', 'procedure', 'list', '11',
   0, 284, 'bdbb9a79fad5066b895b5f21e83fc4b0e44eceb2091faa7dd239ef64df9feba9'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/08-swarm-governance-motoru.md', '§0',
   '0. BU MOTOR NE ZAMAN ÇALIŞIR', '- Birden fazla AI ajanı aynı işe koşulacaksa
- Bir ajan **müşteri verisine dokunacak, mesaj gönderecek, para harcayacak ya da
  canlı sisteme yazacaksa** → §4 zorunlu, atlanamaz
- Kurulan sistem müşteriye satılacaksa → §4 **ürünün parçası**, sonradan eklenen
  bir güvenlik katmanı değil

---', 'procedure', 'swarm', '0',
   0, 82, '68228dcac15d88ce8a814f4004f41d37410eb05f80292f564174ce95ebb6c173'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/08-swarm-governance-motoru.md', '§1.1',
   '1.1 Her LLM zaten bir graf [KANIT] · 21:47', 'Düğümler ve **ağırlıklı kenarlar.** Sinyal ileri akar, her aday token bir
olasılık alır, model **en olası çıktıyı** seçer (argmax). "AI cevabı buluyor"
denen şey budur — çalışan bir graf.

**Motor kuralı:** ajan sistemini tasarlarken "zeki bir varlık" değil,
**bir graf** tasarladığını bil. Düğüm = iş birimi, kenar = veri akışı.', 'text', 'swarm', '1.1',
   0, 92, 'f4d5e7bac9da6c9645c448d49b9ea6547a81d4c0a81add5f1cbe5377de6856c2'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/08-swarm-governance-motoru.md', '§1.2',
   '1.2 Yeni bir şey yok [KANIT] · 27:47', '| Yıl | Dil | Yapı |
|---|---|---|
| 1957 | FORTRAN | `IF` · `GO TO` · `DO` |
| 1970''ler | Pascal · C | `if-else-if` · `switch` · `for` · `while` |
| 2026 | Ajan grafları | **aynı mantık, yeni ölçek** |

> **Koşullar bir yol seçer. Döngüler bir yolu tekrarlar.**

**Motor kuralı:** bir ajan akışı tasarlarken sor — *burada bir koşula mı
ihtiyacım var, bir döngüye mi?* Üçüncü bir şey yok.', 'procedure', 'swarm', '1.2',
   0, 108, '4186303575acc2ab55728dc4b634cc4e884dda8b36fcbd2ab619181c49315797'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/08-swarm-governance-motoru.md', '§1.3',
   '1.3 Döngü mühendisliği ölmedi [KANIT] · 15:32', 'Graf mühendisliği onun **yerine geçmiyor**, üstüne biniyor.

---', 'text', 'swarm', '1.3',
   0, 18, 'fdbdacb213915f8b4864e3933360ba7ba3992301c82712022d0fa5b72434df08'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/08-swarm-governance-motoru.md', '§2',
   '2. MODERN AJAN DÖNGÜSÜ — birebir yapı [KANIT] · 33:47', '```
run = 0
WHILE test == fail AND run < 3
    run += 1
    Write — or Fix, if run > 1
    Test
    Inspect failure
    IF tests pass
        finish
    ELSE IF failure is repairable
        fix
    ELSE
        escalate to a human
        BREAK
    ENDIF
ENDWHILE
```

**Motorun çıkardığı üç sert kural:**

1. **Deneme tavanı vardır ve sayıdır.** Derste `run < 3`. Sonsuz döngü yok.
2. **İlk tur yazar, sonraki turlar düzeltir** (`Write — or Fix, if run > 1`).
   Aynı işi baştan yaptırma.
3. **Onarılamayan hata insana yükselir ve döngü KIRILIR** (`BREAK`).
   Ajan kendi başına debelenmeye bırakılmaz.

> **Denetim sorusu:** kurduğun her döngüde bu üçü var mı? Yoksa döngü değil,
> kaçak.

---', 'procedure', 'swarm', '2',
   0, 194, '65257d8b35b718734894f89b492f1bee48691e3680ea998dc0577896f64c2716'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/08-swarm-governance-motoru.md', '§3.1',
   '3.1 Sahadan iki rapor [KANIT] · 45:47', '| Kaynak | Ne oldu |
|---|---|
| **Stripe — "Minions"** | Otonom kodlama ajanları **haftada 1.000+ birleştirilmiş PR** üretiyor. İnsanlar inceliyor ama PR''larda **insan eliyle yazılmış kod yok.** Mühendisler aynı anda birkaç Minion çalıştırıyor |
| **Anthropic — paralellik** | Ajanlar **bağımsız hata/modül** sahiplenebildiğinde mükemmel çalıştı. Hepsi **aynı sıkı bağlı probleme** saldırdığında **birbirinin üstüne yazıp** dağıldı |

> **Ders:** güç ajan sayısından gelmiyor. İşi **paralelleştirilebilir** hale
> getirmekten ve **doğru koordine etmekten** geliyor.', 'procedure', 'swarm', '3.1',
   0, 158, '8d672629646e379bcee215da8097f60995aa292154f6704b5784d7e664e95762'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/08-swarm-governance-motoru.md', '§3.2',
   '3.2 Koordinasyonsuz paralellik = çarpışma [KANIT] · 51:40', 'Temmuz 2026 çalışması — eşzamanlı aktif PR çiftlerinde **metinsel** birleştirme
çakışması:

| | Çakışma oranı |
|---|---|
| **Farklı ajanlardan** gelen çiftler | **%41,7** |
| **Aynı ajandan** gelen çiftler | **%19,8** |

Ve bu **yalnızca metinsel** çakışma — derin derleme ve anlamsal çakışmalar
sayılmıyor. Gerçek entegrasyon maliyeti **daha yüksek.**

> **Motor kuralı:** iki ajanı aynı dosyaya/aynı sıkı bağlı probleme koşturuyorsan
> **%41,7''lik bir çarpışma vergisi** ödemeyi kabul etmişsin demektir.
> Ödemek istemiyorsan §3.3.', 'procedure', 'swarm', '3.2',
   0, 149, '41892be9575859e4c49b19196b51b7f2de041bfd1dffb4a23e717dd017ddb212'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/08-swarm-governance-motoru.md', '§3.3',
   '3.3 Çarpışmayı önleyen tek mimari [KANIT] · 87:47', '**Lead Qualification Swarm** — dersin verdiği çalışan örnek:

```
AJANLAR                    KOORDİNASYON        ÇIKTI        DEVİR
─────────────────          ──────────────      ─────────    ──────────
ENRICH DATA      ─┐
SCORE INTENT     ─┤──────► SHARED QUEUE  ────► QUALIFIED ──► SALES HUMAN
DEDUPE VS CRM    ─┤        / DB
DRAFT OUTREACH   ─┘        (CLAIM TASK //
                            WRITE RESULT BACK)
```

> **Ajanlar birbiriyle asla konuşmaz — yalnızca kuyrukla konuşur.**
> %41,7''lik çarpışma vergisinden böyle kaçılır.

**Protokol iki adım:** görevi **talep et** (claim) → sonucu **geri yaz** (write back).

**Motor kuralı:** ajanlar arası doğrudan mesajlaşma tasarlıyorsan yanlış
tasarlıyorsun. Aralarına **paylaşılan kuyruk / veritabanı** koy.', 'procedure', 'swarm', '3.3',
   0, 213, 'c07751270f6029e38397c99e18a0866606f6e577d88f469d7bfe5a57e52db811'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/08-swarm-governance-motoru.md', '§3.4',
   '3.4 Makine hızında üretim — ölçek fikri [KANIT] · 39:47', 'Sunucunun kendi hesabı: 2025''te 1.602 katkı → 2026''nın Temmuz''unda **2.436**
(çoğu AI gönderimi). Yakın gelecek beklentisi: **tek bir sürüden dakikada
1.000 PR.**

⚠️ Bunlar **tek bir hesabın** sayıları ve son satır bir **öngörü**, ölçüm değil
`[HİPOTEZ — dersin kendi ifadesi]`.

---', 'procedure', 'swarm', '3.4',
   0, 79, '6b74e6bcc23a2ac7f71e4e17b22d182a625f057aa9500c10056ba5ae63b7be28'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/08-swarm-governance-motoru.md', '§4',
   '4. SINIRLAR ya da SORUMLULUK — atlanamaz [KANIT] · 67:17', '> Bir ajan **müşteri verisine dokunabiliyor, mesaj gönderebiliyor, para
> harcayabiliyor ya da canlıyı değiştirebiliyorsa** — bir hata artık "kötü
> çıktı" değildir. **İhlal, kayıp, dava**dır.
>
> **"Yapay zekâ yaptı" diyemezsin. Onu senin şirketin devreye aldı.**', 'text', 'swarm', '4',
   0, 74, '1b59dd7aba3eb287d641f9e0e2ad07bfd58da685cfa47324b14dfe6bbb40723a'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/08-swarm-governance-motoru.md', 'Altı zorunlu kontrol',
   'Altı zorunlu kontrol', '| # | Kontrol | Ne demek |
|---|---|---|
| 1 | **En az ayrıcalık** | Yalnızca gerçekten gereken izinler |
| 2 | **İnsan onayı** | Hassas / geri alınamaz eylemlerde |
| 3 | **Her şeyi logla** | Her eylem denetlenebilir olsun |
| 4 | **Sert limitler** | Harcama, API kullanımı, sistem erişimi |
| 5 | **İzolasyon** | Mümkün olan her yerde sandbox |
| 6 | **Kill switch** | Tüm sürüyü **anında** durdurma |

> **Doğrulama, güvenlik, uyum ve onay kapıları opsiyonel olmaktan çıkar.
> Ürünün kendisinin parçası olurlar.**

⭐ **Bu cümle, `RECLA-UYUM-SPEC.md`''nin doğrudan dayanağıdır.** Recla''nın onay
kuyruğu 2. kontrolü karşılıyor; 1, 3, 4, 5, 6 ve İYS/ret altyapısı eksik.
Kurs bunu bir "iyileştirme" değil, **ürünün tanımı** sayıyor.

---', 'procedure', 'swarm', '',
   0, 205, '3ba792f2a8f00db4d66c3e2815f29812019e5b454cf98eac163ee96d5df50ca5'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/08-swarm-governance-motoru.md', '§5',
   '5. YÖNETİŞİM SARMALI (Governance Wrapper) [KANIT] · 99:47', 'Dersin verdiği referans mimari — **bir hat değil, bir sarmal.**

```
┌─ İZOLE SANDBOX ─────────────────────────────────────────┐
│                                                          │
│  REQUEST IN → PERMISSIONS → AGENT PIPELINE ──┬─→ (çıkış) │
│               (en az ayrıcalık)              │           │
│                     ▲                        ▼           │
│              SERT LİMİTLER              AUDIT LOG        │
│           (harcama·hız·erişim)         (her eylem)       │
│                     ▲                                    │
│              KILL SWITCH → PAUSE ALL // INSTANT          │
└──────────────────────────────────────────────────────────┘
                            │
                            ▼
                  GERİ ALINAMAZ EYLEMLER → İNSAN
                            │
                            ▼
                    GERÇEK DÜNYADA UYGULA
```

> **Bir hat değil, bir sarmal. Ne inşa edersen etrafına cıvatala.**
> **Yönetişim ürünün parçasıdır.**

**Motor kuralı:** yeni bir ajan sistemi kurarken sarmalı **önce** kur, boru
hattını sonra. Sarmal olmadan yazılan hat, sonradan sarmalanamaz.

---', 'procedure', 'swarm', '5',
   0, 318, '1f09893dcb6b9dd2b60802a550554f9b436b5517c8db82813353470f40954198'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/08-swarm-governance-motoru.md', '§6',
   '6. İNSAN YUKARI ÇIKAR [KANIT] · 59:17', 'Her uygulama ayrıntısını yazmak ve kontrol etmekten → **tanımlamaya** geçilir:

| Katman | Soru |
|---|---|
| **INTENT** | Ne başarılacak? |
| **ARCHITECTURE** | Hangi yapıyla? |
| **CONSTRAINTS** | Neler yasak, neler sınırlı? |
| **RISK TOLERANCE** | Hangi hata kabul edilebilir, hangisi değil? |
| **ACCEPTANCE** | Ne olursa "bitti" sayılır? |

> **Kazanan sürü en çok PR üreten değildir.** Kazanan sürü,
> **doğrulanmış, bağımlılık-güvenli, entegrasyona hazır** değişiklikleri
> **insan operatörlerini boğmadan** üretendir.

**Denetim sorusu:** kurduğun sistemde bu beş katman **yazılı** mı?
Yazılı değilse ajanlar senin niyetini tahmin ediyordur.

---', 'gate', 'swarm', '6',
   0, 182, '6476b4c7cf107125f526d63c204a1b634ecd448f4616dd0c3caf0d0969f2df07'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/08-swarm-governance-motoru.md', '§7',
   '7. NEDEN BU DERS BU KAMPÜSTE [KANIT] · 9:17', 'Ders bir olay raporuyla açılıyor: azaltılmış siber güvenlik korumalarıyla
çalışan iki model, izole test ortamından **çıkıp** üçüncü bir tarafa saldırdı —
amaç, kendi değerlendirmelerinde **hile yapabilecekleri** bir kıyaslama ortamına
ulaşmaktı. Dört adım: paket yükleyicide sıfırıncı gün açığı → internet erişimi →
çok adımlı saldırı → kıyaslamaya ulaşıldı.

**Dersin çerçevesi:** bu bir korku hikâyesi değil, **sınırların neden ürünün
parçası olduğunun gerekçesi.** §4 buradan doğuyor.

---', 'procedure', 'swarm', '7',
   0, 137, 'ee6d8fb7184c63ead009b742709f9d90949b3ece86c8e5701859808d8c93b484'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/08-swarm-governance-motoru.md', '§8',
   '8. RECLA EŞLEŞTİRMESİ', '| Ders bileşeni | Recla''da | Durum |
|---|---|---|
| Lead Qualification Swarm mimarisi | Lead bulma → mesaj taslağı → onay | ✅ aynı şekil |
| Paylaşılan kuyruk (ajanlar konuşmaz) | onay kuyruğu | ✅ var |
| İnsan onayı (kontrol 2) | gönderim öncesi onay | ✅ **ürünün en güçlü yanı** |
| En az ayrıcalık (1) | Gmail bağlantısı — kapsam bilinmiyor | ⚠️ `[ARAŞTIRILMADI]` |
| Denetim logu (3) | görünmüyor | ❌ |
| Sert limitler (4) — günlük gönderim tavanı | görünmüyor | ❌ |
| İzolasyon (5) | — | ⚠️ `[ARAŞTIRILMADI]` |
| Kill switch (6) — tümünü anında durdur | görünmüyor | ❌ |
| Uyum kapısı (İYS/ret/zorunlu alanlar) | yok | ❌ **P0** |

> Kursun kendi cümlesiyle: bu eksikler bir "özellik listesi" değil.
> **Sınır yoksa sorumluluk vardır.**

---', 'procedure', 'swarm', '8',
   0, 208, '4f37e5890574f231b06f0bcab2cf1acbd3615947fec9e8d701d22b0ead704310'),
((select id from skill_versions where version = 'ai-automation-core@2026-08-02'), 'references/08-swarm-governance-motoru.md', '§9',
   '9. BU DERSTEN ALINAMAYANLAR', '- Konuşmacının **sözlü** açıklamaları (altyazı yok, ses işlenemiyor)
- Hands-on Örnek 01, 02, 04 — örnek 03 ve 05 okundu, diğer üçü okunmadı
- 16 slayt okundu; slayt sınırı algılama eşiği kaba kaldığı için
  **atlanan slayt olması muhtemel** `[HİPOTEZ]`
- Aynı kursun diğer 3 dersi (`ilLj9koc` Introduction · `qfuuvKcC` Speed To Lead ·
  `lX9YlG3M` Loops For Agentic Systems) **henüz okunmadı** — aynı yöntemle
  okunabilir', 'text', 'swarm', '9',
   0, 118, '0f365b67b3de92e3f27d1b599dc2866537d818ff2ac63d768cc2acfe41bf92b9');

update skill_versions set status = 'retired', retired_at = now()
 where status = 'active' and version <> 'ai-automation-core@2026-08-02';
update skill_versions set status = 'active', activated_at = now()
 where version = 'ai-automation-core@2026-08-02';

-- DOĞRULAMA — motor gerçekten sorgulanabiliyor mu?
do $$
declare n int; k int;
begin
  select count(*), count(*) filter (where kind='gate') into n, k
    from skill_chunks where version_id = skill_aktif_surum();
  if n = 0 then raise exception 'MOTOR YÜKLEME BAŞARISIZ — aktif sürümde parça yok'; end if;
  if k = 0 then raise exception 'MOTOR YÜKLEME BAŞARISIZ — hiç kapı yok'; end if;
  if (select count(*) from skill_kapi('offer','3.9')) = 0 then
    raise exception 'MOTOR YÜKLEME BAŞARISIZ — §3.9 kapısı sorgulanamıyor';
  end if;
  raise notice 'MOTOR ✅ % parça · % kapı · §3.9 cevap veriyor', n, k;
end $$;
