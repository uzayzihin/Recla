# Vercel SPA geri düşüşü — kök neden, düzeltme, test planı

> ⚠️ Bu dal **merge edilmedi ve push edilmedi.** Düzeltme yalnızca gerçek bir
> deployment'ta doğrulanabilir; aşağıdaki test planı onun içindir.

## Belirti

`/onay` · `/raporlar` · `/musteriler` · `/ayarlar` · `/sistemler` · `/whatsapp`
· `/yardim` · `/reader-claud` · `/ret/<token>` · rastgele her yol → **404**.

404 gövdesi Vercel'in (`x-vercel-error: NOT_FOUND`, `content-type: text/plain`),
uygulamanın değil — istek `index.html`'e **hiç ulaşmıyor.** Pratik sonucu: iç
ekranda sayfayı yenileyen kullanıcı uygulamadan düşüyor.

## Elenen hipotezler (kanıtla)

| Hipotez | Kanıt | Sonuç |
|---|---|---|
| `vercel.json` hiç okunmuyor | `/sw.js` yanıtında `cache-control: public, max-age=0, must-revalidate` **ve** `service-worker-allowed: /` var — ikisi de yalnız bu dosyadan gelir | ❌ elendi |
| `headers` çalışmıyor | Her yanıtta `referrer-policy` + `x-content-type-options` var, **404'lerde bile** | ❌ elendi |
| `cleanUrls` çalışmıyor | `/gizlilik` → 200 (dosya adı `gizlilik.html`) | ❌ elendi |
| Deploy edilen config eski | `36f9ce3`, `3c08347`, `5fd0e19` üçü de `origin/main`'de; deploy edilen JSON yereldekiyle **birebir aynı** | ❌ elendi |
| GitHub Action farklı deploy ediyor | `.github/workflows/` içinde yalnız cron var, deploy adımı yok | ❌ elendi |

## Kök neden

**`cleanUrls: true` ile rewrite hedefinin `.html` uzantılı olması.**

`cleanUrls` her `.html` yolunu uzantısıza **308 ile yönlendiriyor** — ölçüldü:

```
/index.html     → 308  location: /
/ret.html       → 308  location: /ret
/gizlilik.html  → 308  location: /gizlilik
/kvkk.html      → 308  location: /kvkk
```

Yani `/index.html` ve `/ret.html` artık **servis edilebilir hedef değil.**
Eski kurallar tam olarak oraya işaret ediyordu:

```json
{ "source": "/ret/:token", "destination": "/ret.html" }
{ "source": "/:path*",     "destination": "/index.html" }
```

Rewrite çözülemeyen bir hedefe düşünce istek `NOT_FOUND`'a gidiyor. Bu yüzden
`headers` ve `cleanUrls` çalışırken **yalnız `rewrites` sessizce ölüyordu** —
ve `36f9ce3` ("v351: Vercel SPA fallback — deep link 404 fix") yazıldığı hâliyle
hiç çalışmamış oldu.

## Düzeltme

```diff
- { "source": "/ret",        "destination": "/ret.html" }     ← gereksiz: cleanUrls zaten /ret'i servis ediyor
- { "source": "/ret/:token", "destination": "/ret.html" }
- { "source": "/:path*",     "destination": "/index.html" }
+ { "source": "/ret/:token", "destination": "/ret" }
+ { "source": "/:path*",     "destination": "/" }
```

Hedefler uzantısız. `cleanUrls`, `trailingSlash` ve `headers` **değişmedi.**

### Neden `routes` kullanılmadı

Klasik SPA çözümü `routes` + `handle: filesystem`'dir ama `routes`, `cleanUrls`
/ `headers` / `rewrites` ile **aynı dosyada bulunamaz** — deployment hata verir.
Onu seçmek üç ayarı da elle `routes` diline çevirmek demekti: daha geniş
yüzey, daha çok risk. Kanıtlanmış tek sebebe en dar müdahale tercih edildi.
Plan B olarak duruyor (aşağıda).

### robots.txt de değişti — düzeltmenin yan etkisi

Geri düşüş açılınca **her yol 200 + index.html** dönecek. Uygulama ekranlarının
içeriği aynı olduğu için taranırlarsa yinelenen içerik üretirler; girişsiz
zaten veri göstermiyorlar. 11 uygulama yolu `Disallow` edildi.

## TEST PLANI — deploy sonrası, sırayla

### 1. Bozuk olanlar düzeldi mi

```bash
for p in onay raporlar musteriler ayarlar sistemler whatsapp yardim reader-claud plan auth admin; do
  printf "%-14s " "$p"; curl -s -o /dev/null -w "%{http_code}\n" "https://recla.app/$p"
done
```
**Beklenen:** hepsi `200`. *(Şu an hepsi 404.)*

```bash
curl -s -o /dev/null -w "%{http_code}\n" "https://recla.app/ret/TESTTOKEN"
```
**Beklenen:** `200`. *(Şu an 404.)*

### 2. ⚠️ REGRESYON — gerçek dosyalar hâlâ kendileri mi

Bu en kritik adım: `/:path*` her şeyi yakalıyor. Vercel dosya sistemini
rewrite'lardan **önce** kontrol eder, ama bu deployment'ta doğrulanmalı.

```bash
for u in /robots.txt /sitemap.xml /public/og-cover.png /icon.svg /sw.js /manifest.webmanifest /assets/legal.css; do
  printf "%-26s " "$u"; curl -s -o /dev/null -w "%{http_code} %{content_type}\n" "https://recla.app$u"
done
```
**Beklenen:** hepsi `200` **ve doğru content-type.**
`text/html` dönen varsa → rewrite dosyayı yutmuş, **düzeltme geri alınır.**

### 3. cleanUrls bozulmadı mı

```bash
for p in gizlilik kvkk kosullar hakkimizda iletisim satin-al ret; do
  printf "%-12s " "$p"; curl -s -o /dev/null -w "%{http_code}\n" "https://recla.app/$p"
done
curl -s -o /dev/null -w "%{http_code} -> %{redirect_url}\n" "https://recla.app/gizlilik.html"
```
**Beklenen:** ilkler `200`; `.html` hâlâ `308 -> /gizlilik`.

### 4. Başlıklar duruyor mu

```bash
curl -sI https://recla.app/sw.js | grep -iE "cache-control|service-worker-allowed"
curl -sI https://recla.app/     | grep -iE "referrer-policy|x-content-type-options"
```
**Beklenen:** dördü de yerinde.

### 5. Abonelikten çıkma — iki biçim de

```bash
curl -s -o /dev/null -w "%{http_code}\n" "https://recla.app/ret/TESTTOKEN"
curl -s -o /dev/null -w "%{http_code}\n" "https://recla.app/ret?t=TESTTOKEN"
```
**Beklenen:** ikisi de `200`.

### 6. Tarayıcıda — asıl kazanç

`https://recla.app/onay` doğrudan aç → Vercel 404'ü **değil**, uygulama
açılmalı ve oturumsuz **giriş kapısı** göstermeli (`rcGirisKapisi`).
Sonra uygulama içinde Onay ekranına gir → **sayfayı yenile** → ekranda kal.

### 7. robots.txt

```bash
curl -s https://recla.app/robots.txt | grep -c "^Disallow"
```
**Beklenen:** `13`.

## Geri alma

Tek dosya, tek commit:

```bash
git revert <sha>
```

Vercel main'den otomatik deploy ettiği için revert yeterli; ayrı işlem yok.
Adım 2 kırmızı gelirse **hemen** revert edilmeli — statik dosyaların HTML
dönmesi og:image'ı, sitemap'i ve service worker'ı aynı anda bozar.

## Plan B — düzeltme işe yaramazsa

Rewrite hedeflerini uzantısız yapmak yetmezse, `rewrites` bırakılıp `routes`
kullanılır; ama `cleanUrls` ve `headers` da `routes` diline taşınmak zorundadır:

```json
{
  "routes": [
    { "src": "/sw.js", "headers": { "Cache-Control": "public, max-age=0, must-revalidate", "Service-Worker-Allowed": "/" }, "continue": true },
    { "src": "/(.*)", "headers": { "X-Content-Type-Options": "nosniff", "Referrer-Policy": "strict-origin-when-cross-origin" }, "continue": true },
    { "handle": "filesystem" },
    { "src": "/ret/[^/]+", "dest": "/ret.html" },
    { "src": "/.*", "dest": "/index.html" }
  ]
}
```

`handle: filesystem` gerçek dosyaları önce servis eder, `.html` hedefleri de
`routes` dünyasında geçerlidir. Daha geniş yüzey — yalnız Plan A düşerse.

## Doğrulanmamış olan ne

Kök neden ölçümle desteklendi (dört `.html` yolunda 308). **Düzeltmenin
kendisi doğrulanmadı** — Vercel'in rewrite çözümlemesi ancak gerçek bir
deployment'ta gözlenebilir. Önce **preview** deployment'ta 1-7 adımları
koşulmalı, üretime ondan sonra çıkılmalı.
