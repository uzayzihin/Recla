# Tarama denetçisi (#795 · makine kaydı recla-bilinc#805)

Kalıcı asıl kopya: `$/Bilinc/orkestra/araclar/makineler/tarama-denetci/`. Bu klasör CI kopyasıdır, ikisi aynı tutulur.
`python3 tools/tarama/tarama_denetci.py [--taban URL]` · sınama: `python3 tools/tarama/sina_tarama_denetci.py`
CI: `.github/workflows/tarama-denetimi.yml`. main'e her geçişten 3 dakika sonra ve her pazartesi canlı siteyi tarar; hata varsa iş kırmızı olur. Tarama geçerse değişen sayfalar IndexNow'a bildirilir (`indexnow.py`).
