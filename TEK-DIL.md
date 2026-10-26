# Recla tek tasarım dili · sözleşme

Kaynak dosyalar: `assets/recla-dil.css` (tokenlar + bileşenler) · `assets/recla-dil.js` (menü, üst satır) · `assets/recla-dil-kopru.css` (eski değişken adları → token) · `assets/sahne-fabrika/palet.js` (3B sahne paleti, tokenlardan okur).
Kullanım: sayfa `<html data-rd="koyu">` taşır, `recla-dil.css`'i (gerekirse ardından `recla-dil-kopru.css`'i) yükler; logo, menü düğmesi ve menü paneli işareti `404.html`'deki gibidir.

Taban kararı: landing'in soğuk koyu sahne dili (13 Eki "tüm site = sahne/beyin" · landing standartı). Kapsam dışı: `/app` (claude.ai kabuğu) · uzayzihin iş ortağı markası.

## 1 · Tokenlar (33)

| token | değer | nereden |
|---|---|---|
| `--rd-zemin` | `#04060c` | landing `:root --zemin` |
| `--rd-yuzey` | `#0e1220` | landing robot kartı `.sb-kart` (opak); menü paneli de bu |
| `--rd-yuzey-cam` | `rgba(14,18,32,.92)` | landing `.sb-kart` cam katman |
| `--rd-cip-zemin` | `rgba(10,14,26,.55)` | landing `.sb-durum` çipi, `#sb-tekrar-d` ikincil tuş |
| `--rd-metin` | `#f2f4f8` | landing `--yazi` |
| `--rd-metin-2` | `rgba(226,232,244,.66)` | landing `--soluk` |
| `--rd-cizgi` | `rgba(150,170,210,.18)` | landing `--cizgi` |
| `--rd-amber` | `#ffc53d` | landing `--altin` |
| `--rd-vurgu` | `#c85a3a` | logo üçgeni `icon.svg` · yalnız logo, nokta, zemin ve büyük vurgu |
| `--rd-vurgu-metin` | `#e07a57` | aynı turuncunun küçük yazı tonu (K3'ün eski koyu tema tonu); koyu zeminde #04060c 6,8 · #0e1220 6,3 · #262626 5,1:1 (AA 4,5 üstü) |
| `--rd-mavi` | `#5c9eff` | landing `--mavi` |
| `--rd-yesil` | `#34c759` | landing `--yesil` |
| `--rd-kirmizi` | `#ff453a` | landing `.sb-durum[data-hal=okunamadi]` |
| `--rd-sonuk` | `#6b7280` | landing `.sb-durum i` (durum bilinmiyor) |
| `--rd-font` | `-apple-system, BlinkMacSystemFont, "SF Pro Text", "SF Pro Display", system-ui, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif` | landing `--font` (web fontu yüklenmiyor; "Inter" yazılmaz) |
| `--rd-mono` | `ui-monospace, SFMono-Regular, Menlo, monospace` | landing `code.k` |
| `--rd-h1` | 28 px · 1280: 44 px · 700 · satır 1.1 · aralık −.01em | K1 iç sayfa h1 (cümle başlığı) |
| `--rd-kanca` | 52 px · 1280: 84 px · 700 · satır 1.02 · aralık −.03em · mavi parıltı | landing "Kim?" (yalnız tek kelimelik kanca) |
| `--rd-h2` | 22 px | landing `.sb-oku h2` |
| `--rd-etiket` | 13 px · 600 · büyük harf · .08em | landing `.lp-ust` |
| `--rd-govde` | 15 px · satır 1.4 | landing `#lp-alt` |
| `--rd-kucuk` | 13 px · satır 1.35 | landing `.sb-satirlar` |
| `--rd-kenar` | 16 px · 1280: 40 px | landing `.sb-hud` |
| `--rd-ust` | 12 px · 1280: 24 px | landing üst satır |
| `--rd-ust-h` | 68 px · 1280: 92 px | K1 iç `--r-nav-h` |
| `--rd-dokun` | 44 px | landing dokunma ölçüsü |
| `--rd-r-tus` | 14 px (squircle destekleyen tarayıcıda 22) | landing `.lp-cta` |
| `--rd-r-panel` | 20 px | landing `.sb-kart` |
| `--rd-r-kart` | 16 px | landing `.lp-kart` |
| `--rd-r-cip` | 999 px | landing `.sb-durum` |
| `--rd-golge` | `0 18px 50px rgba(0,0,0,.5)` | landing `.sb-kart` |
| `--rd-blur` | 18 px | landing `.sb-kart` |
| `--rd-sure` · `--rd-egri` | `.2s` · `ease` | K1'de en sık geçiş (dört süreden biri seçildi) |

## 2 · Bileşenler

| sınıf | ne | ölçü |
|---|---|---|
| `.rd-h1` · `.rd-kanca` · `.rd-etiket` · `.rd-govde` · `.rd-kucuk` | başlık ölçeği | §1 |
| `.rd-tus` | tek birincil tuş | beyaz `--rd-metin` zemin, `--rd-zemin` yazı, r14/22, h44, 15/600 |
| `.rd-tus-2` | tek ikincil tuş | `--rd-cip-zemin`, 1px çizgi, r999, h44, 15/600 |
| `.rd-kart` | tek kart | 1px çizgi, r16, iç 14/16 |
| `.rd-panel` | tek katman paneli | cam yüzey, blur 18, 1px çizgi, r20, gölge |
| `.rd-cip` | tek çip | 13 px, çip zemini, 1px çizgi, r999 |
| `.rd-ayrac` | tek ayraç | 1px `--rd-cizgi` |
| `.rd-ust` · `.rd-logo` | logo yeri | yazısız `icon.svg` 28×28, kutu 28×44 @16,12 · 1280 @40,24; kayınca cam |
| `.rd-menu-d` | tek menü düğmesi | ≡ 44×44, sağ 5 üst 12 · 1280 sağ 29 üst 24 |
| `.rd-menu` | tek menü paneli | tam ekran `--rd-yuzey`, içerik landing `#lp-panel`'den (aynı köken), bağlantı 600 17 px h52 |
| `.rd-menu[data-rd-yerel]` | iş ortağı sayfasının menü paneli | aynı panel ve kalıp (başlık · durum satırı · bağlantı 600 17 h52); bağlantılar sayfanın kendi listesi (portal kapıları: fiyat sözü 0, "siz" hitabı), landing paneli alınmaz; durum satırı bağlantı değil (recla-dil.js ekler) |

## 3 · Eşleme (eski değer → token), küme küme

### K1 · landing ailesi (51 rota) ve K1i · K1s
| eski | yeni |
|---|---|
| menü paneli `#0d0d0c` · `rgba(13,13,12,.97)` | `--rd-yuzey` |
| panel yazısı `#f4efe6` | `--rd-metin` |
| panel soluk `#a8a297` | `--rd-metin-2` |
| panel çizgi `rgba(244,239,230,.14)` | `--rd-cizgi` |
| ikincil metin `rgba(226,232,244,.86)` · `.6` · `.56` (iç sayfa çip şeridi `.kzg-cip` · `.kz-cip` = landing `.sb-durum` çipi) | `--rd-metin-2` |
| `--r-cizgi-guclu rgba(150,170,210,.32)` · çip kenarı `.22` · `.26` | `--rd-cizgi` |
| `--r-zemin-2/--r-kart #0b0f1a` · `--r-zemin-3 #121828` · `--pill #0e1220` | `--rd-yuzey` |
| `--r-vurgu-acik #9cc4ff` · `--vurgu-metin #9cc4ff` | `--rd-mavi` |
| `--kapi #ffd180` · `#ffc247` · `#ffc861` · `#ffc74d` | `--rd-amber` |
| `#6da8ff` · `#3feacc` | `--rd-mavi` |
| `#5fe08a` · `#42d86b` | `--rd-yesil` |
| `"Inter"` font beyanı (K1i: calisan, geo, misyon, robots/kayitlar, teshis) | `--rd-font` |
| çip r7 · r9 | `--rd-r-cip` |
| logo `.r-logo` 44×44 @8,12 | `.rd-logo` 28×44 @16,12 (görsel yeri aynı) |
| K1s sahne başlığı "Recla" yazısı · menü yok | yazısız logo + `.rd-menu-d` |

### K2 · Fabrika sahnesi
| eski | yeni |
|---|---|
| `--zemin #0d0d0c` (CSS + 3B `zemin/sis`) | `--rd-zemin` |
| `--metin #f4efe6` · nabız `#fff1d6` · şerit `#fff4e0` · gök ışığı `#fff3e0` | `--rd-metin` |
| `--metin-2 #a8a297` | `--rd-metin-2` |
| `--cizgi rgba(244,239,230,.14)` | `--rd-cizgi` |
| `--amber #f0a43a` | `--rd-amber` |
| `--para #c85a3a` | `--rd-vurgu` (değer aynı) |
| `--sonuk #5a5852` (durum noktası) | `--rd-sonuk` |
| hata `#ff5a4e` | `--rd-kirmizi` |
| kart `#1c1b19` · blur 12 · r16 | `--rd-yuzey` · blur 18 · r20 · `--rd-golge` |
| üst/alt geçiş `rgba(13,13,12,…)` | `rgba(4,6,12,…)` |
| 3B yapı tonları `#121211 #161614 #1a1918 #1d1c1a #24221f #2b2a27 #34332f #3a3833 #45433f #5a5852 #6b5f52 #8a867d #cfc9bb` | zemin→metin karışımı, aynı basamaklar: .025 .04 .055 .07 .1 .13 .17 .2 .24 .33 .36 .53 .83 (`palet.js`) |
| h1 1280'de 40 · kenar 32 | `--rd-h1` 44 · `--rd-kenar` 40 |
| logo + "Recla" yazısı 22 px | `.rd-logo` |

### K3 · MONEY IN kalıbı (17 rota)
| eski | yeni |
|---|---|
| açık tema `#f9f9f7` · `#f6f4ef` · `#fcfbf8` · koyu tema `#1b1a17` · `#151515` | `--rd-zemin` (sayfa kendi koyu temasını açar, değişkenler köprüden) |
| `--kart` · `--surface` · `#ffffff` · `#232220` · `#20201f` · HUD `.bb #121110` | `--rd-yuzey` |
| `--cip` · `--cip2` · `--gold-soft` · `#ededec` · `#262626` · `#323232` | `--rd-cip-zemin` |
| `--murekkep` · `--ink` · `#0b0b0b` · `#1e1d1a` · `#f6f4ef` (koyu) | `--rd-metin` |
| `--soluk` · `--muted` · `#5b564f` · `#6e6d68` · `#a9a69c` · `#97958d` | `--rd-metin-2` |
| `--cizgi` · `--hairline` · `#e6e6e6` · `#363635` | `--rd-cizgi` |
| `--gold #c85a3a` · `#c6613f` · `#a03f24` (nokta, zemin) | `--rd-vurgu` |
| `--gold-metin` · `--vurgu-metin` (küçük vurgu yazısı) · `#e07a57` · `#f0a188` | `--rd-vurgu-metin` |
| `--green #1f7a3a` · `#6fc48a` | `--rd-yesil` |
| `#8a5a00` · `#e8b45a` | `--rd-amber` |
| `--pb2-kod #284e90` · `#7aa5e6` | `--rd-metin-2` |
| birincil tuş siyah/beyaz hap r99 h48–53 (`.pill` · `.pill.vurgu` · `/satin-al .sa-hap` · `/isletme-test` gönder) | `.rd-tus` |
| "Recla MONEY IN engine" logo 134×48 @16,12…64 · iki yuvarlak menü ikonu | `.rd-logo` + `.rd-menu-d` (eski üst satır gizli) |
| h1 30/700 lh1.14 · 1280 40 | `--rd-h1` 28 · 44 |
| stilsiz bağlantı `#0000ee` | `--rd-metin` (yayılmada) |

### K4 · satış robotu kremi (8 rota)
| eski | yeni |
|---|---|
| `#f6f4ef` zemin · `#1e1d1a` metin · `#5b564f` ikincil | `--rd-zemin` · `--rd-metin` · `--rd-metin-2` |
| `#efede7` tuş/çip | `--rd-cip-zemin` |
| çizgi `rgba(30,29,26,.10)` | `--rd-cizgi` |
| `#c85a3a` · `#a03f24` | `--rd-vurgu` |
| "Recla satış robotu" logo 111×59 @20,52 · menü yok | `.rd-logo` + `.rd-menu-d` |
| h1 28/700 lh1.12 · kenar 20 | `--rd-h1` · `--rd-kenar` |

### K5 · yatırımcı kremi (2 rota)
| eski | yeni |
|---|---|
| `#faf9f5` zemin · `#141413` metin · `#5e5d59` ikincil | K1 iç kabuğu (`m-kalip-beyin.css`) → `--rd-*` |
| `#f0eee6` çip · `#d1cfc5` çizgi · `rgba(250,249,245,.14/.24)` | `--rd-cip-zemin` · `--rd-cizgi` |
| tuş `#c6613f` r8 (iPhone) · `#141413` r8 (1280) | `.rd-tus` |
| menü paneli `#faf9f5` 23/600 | `.rd-menu` (K1 `.r-menu`, aynı ölçü) |
| logo @26,10 · 1280 68 px üst bant + yatay bağlantılar | `.rd-logo` @16,12 · menü düğmesi |
| h1 32 · 1280 52 | `--rd-h1` 28 · 44 |

### K8 · Vercel 404
| eski | yeni |
|---|---|
| `#ffffff` · `#171717` · Geist Mono · İngilizce · logo yok | `404.html`: `--rd-*`, `.rd-kanca` "404", `.rd-tus` + `.rd-tus-2`, logo + menü |

### K9 · ham JSON (`/robots/hareket-ajan/1`)
| eski | yeni |
|---|---|
| tarayıcı varsayılanı, tasarım yok | veri ucudur, sayfa değil: ziyaretçi bağlantısı kaldırılır ya da `Accept: text/html`'de `404.html` (yayılma işi) |

## 4 · Bilinen kalan sapmalar

| ne | nerede | neden kaldı |
|---|---|---|
| `--kapi #ffd180` (onay kapısı noktası) · `#ff9f0a` (akış durdu) · `#9cc4ff` (kart bağlantısı) | landing | landing taban, bu turda yalnız menü paneli değişti |
| ⚑ `/zincir/cryptohighway/mentor` menüsüz | K4 | K11 (iş ortağı sayfası Recla kabuğu taşımaz, tek eylem): dil ve yazısız logo var, menü düğmesi yok |
| ⚑ `/sahne/cekirdek` HUD kenarı 1280'de 32 | K1s | sahne kompozisyonu değişmez kuralı; `--rd-kenar` 40 |

## 5 · Yerleşim kuralı

| ne | kural |
|---|---|
| sonradan dolan kart (`/ret` kartı + Recla Beyni) | kart baştan son yerinde (üstte) ve son boyunda durur: içerik gelince kayma yok (CLS ≤ 0,02) |
| menü davranışı | her yüzeyde: ≡ açar · Esc ve ✕ kapatır · odak ≡'ye döner (`recla-dil.js` · K1 iç kabukta `magician.js`) |
