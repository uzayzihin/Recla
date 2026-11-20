#!/usr/bin/env python3
"""Tanıma motorunun bilgi dosyasını kurar: api/_tani-bilgi.json.

Kaynak: iş ortağı iş kataloğu TESPIT.tsv (1443 kural, hepsi Kaynak İzi doğrulaması GECTI:
ders kimliği + ham dosya + satır + birebir alıntı). Bu betik kural UYDURMAZ; yalnız seçer ve etiketler.
Kullanım: python3 -I tools/tani/bilgi_kur.py [TESPIT.tsv yolu]
"""
import csv, json, os, re, sys
import importlib.util

def _alici_cevir_yukle(kok):
    """Sitenin kendi kelime kuralı (F5): yayında «alıcı» 0 → «müşteri». tools/kur/alici_geri.py cevir() aynen kullanılır."""
    yol = os.path.join(kok, "tools", "kur", "alici_geri.py")
    spec = importlib.util.spec_from_file_location("alici_geri", yol)
    m = importlib.util.module_from_spec(spec); spec.loader.exec_module(m)
    return lambda t: m.cevir(t)[0]

VARSAYILAN = "/Users/thereader/Documents/$/Bilinc/orkestra/plan-anlik/20261110-SEKIZ-PLAN/01-IS-ORTAKLARI-ISLER/TESPIT.tsv"
KOK = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
CIKTI = os.path.join(KOK, "api", "_tani-bilgi.json")

# konu → kural metninde aranan kalıp (karar_sorusu + kural, küçük harf)
KONULAR = {
    "teshis":  r"darboğaz|bottleneck|yedi soru|sızıntı|teşhis sırası|boşluk",
    "sosyal":  r"instagram|tiktok|sosyal medya|facebook|youtube|linkedin|twitter|organik|profil|bio",
    "video":   r"video|kreatif|reels|shorts|kısa içerik|kameraya|kanca|hook|kaydırma|ilk saniye|tiktok",
    "reklam":  r"reklam|meta ads|google ads|piksel|pixel|yeniden hedef|kampanya|tcpa|edinme maliyeti",
    "site":    r"web ?site|sitesi|açılış sayfası|karşılama sayfası|landing|başlık|h1|on-page|metin",
    "yerel":   r"yerel|harita|google business|işletme profili|yorum",
    "talep":   r"lead|talep|form|randevu|whatsapp|e-posta yakala|yakalama|mesaj",
    "olcum":   r"ölç|analitik|takip|dönüşüm|sayı|metrik",
    "otomasyon": r"otomasyon|otomatik|automation",
}

# Öğrenme yönteminin dayandığı kurallar (api/_tani-ogren.js YONTEM): konu kalıbına düşmese de her zaman alınır.
YONTEM_KIMLIKLERI = {"T0071", "T0093", "T0378", "T0385", "T0463", "T0749", "T0855"}

def main():
    global CEVIR
    CEVIR = _alici_cevir_yukle(KOK)
    yol = sys.argv[1] if len(sys.argv) > 1 else VARSAYILAN
    satirlar = list(csv.DictReader(open(yol, encoding="utf-8"), delimiter="\t"))
    out = []
    for r in satirlar:
        if r.get("dogrulama") != "GECTI":
            continue
        metin = (r["karar_sorusu"] + " " + r["kural"]).lower()
        et = [k for k, p in KONULAR.items() if re.search(p, metin)]
        if r["id"] in YONTEM_KIMLIKLERI:
            et.append("yontem")
        if not et:
            continue
        # Türkçe özetler (soru, kural) sitenin kelime kuralından geçer; dersin birebir alıntısı (a) DEĞİŞMEZ.
        out.append({
            "id": r["id"], "k": r["kampus"], "d": r["ders_kimligi"],
            "s": CEVIR(r["karar_sorusu"]), "r": CEVIR(r["kural"]),
            "a": re.sub(r"\s+", " ", r["alinti"]).strip(),
            "f": r["ham_dosya"], "l": r["satir"], "e": et,
        })
    meta = {"kaynak": os.path.basename(os.path.dirname(yol)) + "/" + os.path.basename(yol),
            "toplam_katalog": len(satirlar), "secilen": len(out),
            "not": "Her satır Kaynak İzi doğrulamasından geçmiş katalog kuralıdır (dogrulama=GECTI)."}
    json.dump({"meta": meta, "kurallar": out}, open(CIKTI, "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
    print(f"{CIKTI}: {len(out)} / {len(satirlar)} kural")

if __name__ == "__main__":
    main()
