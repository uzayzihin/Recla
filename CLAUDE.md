# Recla — kod standartları

> **EZİLDİ → `$/CLAUDE.md` m10 (29 Kas 2026):** canlanma sınavı yok; açılışta `$/CLAUDE.md` m8 iş kaydını tazele ve işe geç. Aşağıdaki §0 geçmiş kayıttır.
>
> **§0 · Oturum başlangıcı (her oturum, her model, worktree dahil).** Geçerli canlanma sırası:
> `/Users/thereader/Documents/$/Bilinc/orkestra/16-HESAP-DEVIR.md` §3 (gündoğumu tablosu + §4 sınavı).
>
> eski (27 Eyl'e dek; aşağıdaki sıra → 16 §3 geçerli): Önce
> `/Users/thereader/Documents/$/Bilinc/orkestra/00-SEF.md` §0 canlanma sırasını uygula:
> `01-DURUM.md` (nerede kaldık) → `02-OTURUMLAR.md` (sahiplik; düzenlemeden önce satırını yaz) →
> hafıza → `05-KAYNAKLAR.md` → `git fetch`. Bitişte `01-DURUM.md`'ye devir kaydı
> (`tarih · oturum · yaptı → öğrendi → sıradaki · engel`). Model ve effort fişte yazar; yazmıyorsa
> `04-MODEL-POLITIKASI.md`. Bu klasör yoksa (başka makine) `Bilinc/orkestra/plan-anlik/` yedeğinden başla.

Bu dosya, aynı hatanın tekrar yazılmaması için tutulur. Her madde, **canlıda
yakalanmış** bir arızadan çıkmıştır; kuralın altında hangi arıza olduğu yazar.

---

## 1. Türkçe metin eşleştirmede `\b` YASAK

> **Kural:** Türkçe bir sözcüğü metinde ararken kelime sınırı (`\b`) kullanma.
> **Gövde/ön-ek araması standarttır.**

### Neden

**(a) `\b` ASCII sözcük sınırıdır.** `ç ğ ı ö ş ü İ` sözcük karakteri sayılmaz,
bu yüzden `\b`'nin bir tarafında Türkçe harf varsa **sınır hiç oluşmaz** ve
kalıp sessizce eşleşmez:

```js
/\bçıkar\b/.test("taslağı çıkar")   // false  ← sessiz kaçırma
/\btaslak\b/.test("taslak çıkar")   // true   ← ASCII olduğu için çalışır
```

Hata sessizdir: kalıp patlamaz, sadece hiçbir zaman doğru dönmez.

**(b) Türkçe sondan eklemeli.** Kelime sınırı zaten yanlış araçtır: aranan
şey sözcüğün tamamı değil, **gövdesidir.**

```
yaz    → yazar · yazsın · yazalım · yazdım
mesaj  → mesajı · mesajlar · mesajını
```

**(c) Ünsüz yumuşaması gövdeyi de değiştirir.** Ek alınca son ünsüz yumuşar:

```
taslak → taslağı · taslağa · taslağın      (k → ğ)
kitap  → kitabı                            (p → b)
```

Yani `taslak` arayan bir kalıp `taslağı` yazan kullanıcıyı **görmez.**

### Nasıl

Bu depoda üç yardımcı var, `index.html` içinde — **elle regex yazma, bunları kullan:**

| Yardımcı | İşi |
|---|---|
| `rcTrKatla(metin)` | **Karşılaştırma/arama normalleştirmesi** — §2. Şüphedeysen bu |
| `rcTrKucuk(metin)` | Türkçe yerelinde küçültme — yalnız **görüntüleme** |
| `rcTrIcerir(metin, [gövdeler])` | Gövde/ön-ek araması + otomatik ünsüz yumuşaması |
| `rcTrNiyet(metin, {kesin, nesne, fiil})` | İki katmanlı niyet eşleştirici |

```js
rcTrIcerir("email taslağı çıkar", ["taslak"])   // true — k→ğ kendiliğinden
rcTrNiyet(metin, {
  kesin: ["taslak", "draft"],        // tek başına yeterli
  nesne: ["mail", "mesaj"],          // ikisi BİRLİKTE gerekir
  fiil:  ["yaz", "çıkar", /\bat\b/], // RegExp geçersen aynen kullanılır
});
```

Listeye **RegExp** koyabilirsin; olduğu gibi kullanılır. ASCII sözcüklerde
(`at`, `dm`) `\b` **serbesttir** — kural yalnız Türkçe harfli sözcükler için.

---

## 2. Karşılaştırmada `toLowerCase()` de `toLocaleLowerCase('tr')` de YANLIŞ

> **Kural:** İki metni karşılaştırıyorsan **`rcTrKatla()`** kullan ve **iki tarafa
> da** uygula. Küçültme (`rcTrKucuk`) yalnız **görüntüleme** içindir.

İkisi de ters yönde kırılıyor:

```js
"İŞLETME".toLowerCase()           // "i̇şletme"  ✗ "işletme" ile eşleşmez
"EMAIL".toLocaleLowerCase('tr')   // "emaıl"    ✗ "email"   ile eşleşmez
```

Türkçe yerel, Türkçe metni düzeltirken **ASCII metni bozuyor** (`I` → `ı`).
Aynı listede hem `işletme` hem `email` arayan bir eşleştirici — CSV başlık
eşleme tam olarak budur — hangisini seçerse seçsin yarısını kaybediyor.

`rcTrKatla()` iki tarafı da aynı uzaya indirir: aksan silinir,
`İ · I · i · ı` hepsi `i` olur, `ş→s ğ→g ç→c ö→o ü→u`.

```
"İŞLETME" · "işletme" · "Işletme"  →  "isletme"
"EMAIL"   · "email"                →  "email"
"Sağlık"  · "saglik"               →  "saglik"
```

Aksanın silinmesi arama için **özelliktir**: kullanıcı `saglik` yazıp
`Sağlık`ı bulur. Görüntülenecek metni katlama.

**Katlanmış metinle eşleşen elle yazılmış RegExp de katlanmış yazılır** —
`/onaya\s+(birak|dus|gonder)/`, `bırak` değil. Düz gövdeler katlamayı
kendileri halleder; elle yazılan regex halletmez.

### Bu kural nereden çıktı

`toLowerCase()` taraması (17 çağrı) dört gerçek arıza buldu:

| Yer | Arıza |
|---|---|
| Müşteri arama | `istanbul` yazan kullanıcı `İstanbul Diş Kliniği`yi **bulamıyordu** |
| Sohbet arama | `izmir` yazan `İzmir kuaför planı`nı bulamıyordu |
| **CSV içe aktarma** | `İŞLETME` başlığı eşleşmiyor → sütun **sessizce boş** geçiliyordu |
| `rcYazmaNiyeti` | `rcTrKucuk` yüzünden `MAIL AT` → `maıl at` → **eşleşmiyordu** |

Sonuncusu §1'i düzeltirken **eklenmişti**: Türkçe yerel doğru sanılıp ASCII
sözcükler bozuldu. Kural yarım uygulanınca hatayı yön değiştirtir, yok etmez.

### Bu kural nereden çıktı

Üç kez aynı aile:

1. `rcYazmaNiyeti` — kalıp yalnız `taslak` arıyordu. Ürünün **kendi ürettiği**
   komut (`"En sıcak 5 lead'e email taslağı çıkar"`) eşleşmedi → satış DNA
   formu hiç açılmadı → mail DNA'sız yazıldı. Kapının önlemek için var olduğu
   şey tam olarak oldu.
2. Aynı fonksiyonda `/\bçıkar\b/` hiç eşleşmiyordu (yukarıdaki (a)).
3. `\b` yüzünden fazla geniş kalan "salt arama" muafiyeti, `lead` ile `çıkar`
   aynı cümlede geçen **her** yazma isteğini yutuyordu.

> Düzeltme: `e9bb3bc`. 25 komutluk külliyatla kilitlendi.

---

---

## 3. "Kod doğru" kanıt değildir — "canlıda görünüyor" kanıttır

> **Kural:** bir arayüz değişikliği, **canlıda o ekranı görüp** doğrulanmadan
> bitmiş sayılmaz. Doğru yazılmış kod, erişilemeyen bir yerde durabilir.

### Bu kural nereden çıktı

Ana ekranın karşılama bölgesi — selam · huni çubukları · Durum şeridi ·
onboarding checklist · Gmail bannerı · hızlı senaryolar · sandbox bandı,
**~800 satır** — şu şarta bağlıydı:

```js
if (stream && stream.children.length === 0 && composer) { ... }
```

Hemen üstünde `rcBaslangicKarti()` akışa bir kart ekliyordu. Şart hiçbir
zaman sağlanmadı; bölge canlıda **hiç basılmadı.**

Bunu fark etmeden önce o bölgeye **üç ayrı düzeltme** yapıldı:

| Düzeltme | Sonuç |
|---|---|
| Gmail bannerına `leadCount > 0` kapısı | hiç çalışmadı |
| Onboarding checklist sırasının ters çevrilmesi | hiç görünmedi |
| Durum şeridindeki yanlış uyarı chip'lerinin temizlenmesi | hiç basılmadı |

Üçünde de kod doğruydu. Üçü de **ölü bölgedeydi.** Doğrulama "kalıp
dosyada mı" ile bitirildiği için hiçbiri yakalanmadı.

### Uygulaması

- Arayüz değişikliğinden sonra **o ekranı aç ve gör.** Girişli ekran için
  girişli oturum gerekir; oturumsuz görüntü o ekranın kanıtı değildir.
- Yerel dalda oturum yoksa kanıt **merge sonrası canlıdan** alınır. Sorun
  çıkarsa geri alınır. Kanıtı atlamak seçenek değil.
- `grep` ile "metin dosyada var mı" bakmak **ön kontroldür**, kanıt değildir.
- Bir kod bloğunun koştuğundan emin değilsen, **koşup koşmadığını ölç**
  (konsola iz bırak, DOM'da öğesini ara). Sessiz `catch (_) {}` bunu
  imkânsızlaştırır — canlandırılan bir bölgede catch'i görünür yap.

---

## 4. Değişiklik yaparken

- **Kapsam:** `index.html` ile `supabase/functions/claude-proxy/*` çoğu zaman
  **ayrı oturumlarda** düzenlenir. Kendi dosyan dışına çıkma; çıkman gerekiyorsa
  önce söyle.
- **Doğrulama:** metin eşleştiren her değişiklik, **karşı örnekleri de içeren**
  bir külliyatla test edilir. "Eşleşmesi gerekenler" kadar "eşleşmemesi
  gerekenler" de yazılır — yanlış pozitif, kaçırmadan daha pahalıdır.
- **Ölü metin yanlış metindir.** Bir akış değişince onun statik ilk-kare
  metinleri de değişir; JS üzerine yazıyor olması gerekçe değildir.

---

## 5. Git kuralları (dersin beş kuralı)

The Reader, 19 Kas 2026 16:38, birebir: «Evet, yazılsın» (recla-bilinc#370; iş kaydı #456).
Kaynak: AI Automation · (05) Command Your Subagents Army [01M080C5] · kare K0326
(2192.5-2203.5 sn), ham dosya `READER-CORE/MODULLER/ai-automation/(05) Command Your Subagents Army [01M080C5]/KAYNAK/kareler-tekil.txt:327`:
"Written into AGENTS.md and CLAUDE.md before a single line of feature code."

1. "One issue, one branch, cut from dev" · her iş kaydına bir dal; dal `dev`'den kesilir.
2. "Commit as you go, open a PR into dev" · iş ilerledikçe işle; PR `dev`'e açılır.
3. "No force pushes, no history rewrites" · zorla gönderim yok, geçmiş yeniden yazılmaz.
4. "No agent pushes to main. Ever." · hiçbir ajan `main`'e göndermez. (Recla kuralı, recla-bilinc#456: `main`'e
   geçiş yalnız The Reader'ın sözüyle; aynı karede ders: "Nothing merges to main without a human.")
5. "Branch names follow a fixed pattern" · dal adları sabit bir kalıba uyar. Kalıbın kendisini ders vermiyor
   (kaynak söylemiyor); kalıp The Reader'ın kararıyla bu maddeye yazılır.
