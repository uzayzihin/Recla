# Recla — kod standartları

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
| `rcTrKucuk(metin)` | Türkçe yerelinde küçültme (`İ` → `i`, `I` → `ı`) |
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

### Yan kural: `toLowerCase()` yerine `rcTrKucuk()`

`"İ".toLowerCase()` → `"i̇"` (birleşen noktalı i) — bu, `"i"` ile **eşleşmez.**
Karşılaştırma amaçlı her küçültmede `rcTrKucuk()` kullan.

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

## Değişiklik yaparken

- **Kapsam:** `index.html` ile `supabase/functions/claude-proxy/*` çoğu zaman
  **ayrı oturumlarda** düzenlenir. Kendi dosyan dışına çıkma; çıkman gerekiyorsa
  önce söyle.
- **Doğrulama:** metin eşleştiren her değişiklik, **karşı örnekleri de içeren**
  bir külliyatla test edilir. "Eşleşmesi gerekenler" kadar "eşleşmemesi
  gerekenler" de yazılır — yanlış pozitif, kaçırmadan daha pahalıdır.
- **Ölü metin yanlış metindir.** Bir akış değişince onun statik ilk-kare
  metinleri de değişir; JS üzerine yazıyor olması gerekçe değildir.
