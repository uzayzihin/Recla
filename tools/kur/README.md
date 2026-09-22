# Üretici · `tools/kur`

`recla.app`'in üç sayfası **elle yazılmaz, basılır**: `index.html` · `yatirimci.html` · `robots.html`.
Sayfayı elle düzenlemek yanlıştır; bir sonraki basımda kaybolur. Metni ya da sayıyı burada değiştir, sonra bas.

## Nasıl basılır

```bash
python3 tools/kur/bas.py                      # index.html + yatirimci.html
python3 tools/kur/kur_r.py robots.html        # robots.html
python3 tools/kur/kur_cerceve.py              # statik sayfaların ortak çerçevesi + AA renkleri
```

Varsayılan hedef **depo köküdür**. Başka yere basmak için:

```bash
RECLA_HEDEF=/bir/yol python3 tools/kur/bas.py
```

## Ortam değişkenleri

| Değişken | Ne | Varsayılan |
|---|---|---|
| `RECLA_HEDEF` | sayfaların yazılacağı dizin | depo kökü (`tools/kur/../..`) |
| `RECLA_OLCUM_KOK` | **ölçüm kaynaklarının** kökü: robot skilleri ve ders kartları. Depo dışındadır | `~/Documents/$` |
| `RECLA_ARTIFACT` | sunum artifact'lerinin yazılacağı dizin (nadiren kullanılır) | `$RECLA_OLCUM_KOK/Bilinc/recla` |
| `RECLA_SERVE` | yerel önizleme kopyası (isteğe bağlı; verilmezse kopyalanmaz) | yok |

Ölçüm kaynağı okunamazsa üretici **durur**; sayfa basılmaz. Uydurma sayı yerine sessizlik.

## Kapılar · hiçbiri geçmezse sayfa BASILMAZ

| Kapı | Nerede | Kural |
|---|---|---|
| Bitmiş külliyat | `kur_ortak.olcum()` | kart sayısı kayıtla tutmalı (`KAYITLI_KART`: Strategic Marketing 191 · AI Automation 320). Tutmazsa `OlcumDurdu` |
| Kurulu sistem | `kur_ortak.olcum()` | `SKILL.md` sayısı `KAYITLI_SKILL` (22 Eyl: 13) ile tutmalı. Yeni skill eklendiyse sabit güncellenir (karar insanın) |
| Geçersiz CSS | `kur_ortak.css_kapisi()` | `<style>` içinde `#` + boşluk ile başlayan satır **0**. Python yorumu CSS'e sızarsa ayrıştırıcı ardındaki kuralı da düşürür |
| Ölü çip | `kur_r.py` | sayfada anılan her ders kimliği sözlükte olmalı |
| Kurulu ↔ disk | `kur_r.py` | sayfada "kurulu" denen her skill diskte olmalı, sayıları eşit olmalı |
| Yer tutucu | `kur_r.py` | `@@` kalmamalı |

## Sayılar nereden gelir

Sayfadaki **hiçbir sayı elle yazılmaz**. Hepsi `kur_ortak.olcum()`'dan:

| Sayı | Nasıl |
|---|---|
| ders kartı (511) | `Bilinc/kartlar/{strategic-marketing,ai-automation}/*.md` sayımı |
| içerikli (508) | `kart − kaldirilmis` (türetilir) |
| kaldırılmış (3) | **sabit** `KAYITLI_KALDIRILMIS`; diskten türetilemiyor, kaynağı `01-DURUM` |
| kurulu sistem (13) | `Robotlar/*/skills/*/SKILL.md` sayımı |
| robot (3) | `KADRO` dizinlerinde `KIMLIK.md` sayımı (`organizasyon` ve `site` üst rol, sayılmaz) |
| kayıtlı koşu | `Robotlar/*/kayit/<zaman damgası>` benzersiz sayımı |
| ölçüm tarihi | kaynak dosyaların en yeni `mtime`'ı |

## Dosyalar

| Dosya | Ne |
|---|---|
| `bas.py` | `index.html` + `yatirimci.html` basar; `<head>` metası ve JSON-LD burada |
| `kur_ortak.py` | ortak katman: `olcum()` · iki dilli metin · JSON-LD · `css_kapisi()` · CSS |
| `kur_k.py` | kullanıcı sayfasının metni ve teşhis formu |
| `kur_y.py` | yatırımcı sayfasının metni |
| `kur_r.py` | `robots.html` (kadro sayfası), dört kapılı |
| `kur_cerceve.py` | statik sayfaların ortak başlık/altbilgi, AA renkleri, em dash temizliği |
| `kimlikler3.js` | ders kimliği → ders adı ve profesörün kendi talimatı (baloncuk) |
| `ortak.css` · `canli2.js` | ortak tasarım katmanı · canlı teşhis alanı |
| `kur_t.py` · `kur_n8n.py` | eski teşhis sayfası ve n8n akış belgeleri (tarihsel; basımda kullanılmaz) |

## Taşıma notu

Bu dizin 22 Eyl 2026'da `$/Bilinc/recla/kur/`den taşındı. Sebep: üretici git dışındayken
denetçi değişiklikleri diff'te göremiyordu ve versiyonsuz üretici "elle yazılmış sayı 0"
kapısını bir sonraki elle düzenlemede kırardı. Eski konumdaki kopya silinmedi, `00-TASINDI.md` ile işaretlendi.
