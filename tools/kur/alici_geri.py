#!/usr/bin/env python3
"""F5 "alıcı" artığı geri: patronun KENDİ müşterisi = "müşteri" (DKS §AV, 13 Eki 2026 · kullanıcı 9 Eki KESİN, hafıza musteri-kelimesi-yok).

3 Eki Aşama 1b / F5 kelime katmanı (kur_kelime, "alici" dalı) işletmenin müşterisini "alıcı" yapmıştı; o dal kapandı (kur_kelime.donustur
artık "müşteri"yi bırakır). Bu araç basılı dosyalarda kalan "alıcı"yı geri çevirir — YALNIZ KELİME (yeni cümle 0), ek ünlü uyumuyla
(alıcıya → müşteriye · alıcının → müşterinin · alıcılarınız → müşterileriniz); ayrı yazılan "da/mı" da uyar (alıcı da → müşteri de).
İş ortağına "müşteri" yasağı (KA23 · tools/kur/musteri_metin.py · kur_musteri) AYNEN kalır: bu araç "iş ortağı"na dokunmaz.

DEĞİŞMEZ (KORUNAN, gerekçeli): ileti alıcısı ve yönetmelik terimi (§2.1 alıcı testi · alıcıya özel ret bağlantısı · İYS alıcı bandı ·
gönderim listesi "Alıcı (N)" · taslakta "alıcı eksik"), /app teklif sihirbazında alıcıyı niteleyen belirsiz cümleler, ölçüm kayıtları
(robots/**/*.json, robots/*/log/, robots/hareket/gun/), /prototip motor verisi. Belirsiz cümle değişmez → liste (ONCE-SONRA.md).
  python3 tools/kur/alici_geri.py --say        # kalan "alıcı" (korunan hariç), yazmaz; çıkış 1 = kalan var
  python3 tools/kur/alici_geri.py --uygula     # yazar + önce/sonra listesini basar
  python3 tools/kur/alici_geri.py --sina       # kırmızı/yeşil örnekler"""
import pathlib, re, subprocess, sys

K = pathlib.Path(__file__).resolve().parents[2]
SOZ = re.compile(r"(?<![A-Za-zÇĞİÖŞÜçğıöşüÂÎÛâîû])([Aa])lıcı([a-zçğıöşü]*)")
HARIC = ("old/", "m/", "docs/", "test/", "tools/", "node_modules/", "outputs/", "_arsiv/")
KAYIT = re.compile(r"^robots/.*\.json$|^robots/[^/]+/log/|^robots/hareket/gun/|^prototip/motor-kurallari\.json$")
# Birebir korunan parçalar (içindeki "alıcı" değişmez). Uzun parça önce.
KORUNAN = [
    "§2.1 alıcı testi", "Alıcı testi: §2.1 hukuk kapısı", "Alıcı tüketiciyse", "tacir/esnaf alıcıyla",
    "her alıcıya özel", "(alıcıya özel)", "0–5.000 alıcı bandında", "Alıcı (${alicilar.length})", "Bu alıcılar veritabanında",
    "alıcı eksik", "gerçek alıcıya gitmez",   # test modu: ileti gerçek alıcısına gitmez (#169 /app kabuğu)
    "Biri eksikse o alıcı değildir", "Biri eksikse bu kişi alıcı değil", "Acı: tek cümle, alıcının kendi diliyle",
    "Bu iş alıcıya ne yapıyor?", "alıcı  ${E(kayit.buyer_role)}",
    # denetçi (13 Eki): PCS'ye ödeyen taraf PCS'nin iş ortağı (patronun müşterisi değil) → belirsiz, değişmez (liste)
    "PCS'ye en çok ödeyen ve işten en çok fayda gören alıcıların", "PCS&#x27;ye en çok ödeyen ve işten en çok fayda gören alıcıların",
    # KİKS §EA2 iç bayrağı (görünmez): kart adındaki "müşteri"nin kaynağı alıcı mı (assets/sahne-fabrika/sahne-kart.json · kamu_kart.py)
    '"musteri_kaynak":"alıcı"',
]
# Belirsiz değil ama şefin açık talimatı (DKS §AV): /app girişli sihirbazda "tek alıcı → acı" → "tek müşteri → acı" (aşağıdaki genel kural yapar)


def ek_cevir(ek):
    return ek.translate(str.maketrans("ıa", "ie"))


def cevir(metin):
    """(yeni metin, [(eski parça, yeni parça)])"""
    sakli = []
    def sakla(m):
        sakli.append(m.group(0)); return "\x00K%d\x00" % (len(sakli) - 1)
    for k in sorted(KORUNAN, key=len, reverse=True):
        metin = re.sub(re.escape(k), sakla, metin)
    degisim = []
    # DKS §AW (B2'yi ezer): robotun TEK adı "Müşteri bulma robotu" — genel kural "alıcı bulma robotu"nu da aynı ada indirir
    def tek(m):
        y = ("M" if m.group(1) == "A" else "m") + "üşteri" + ek_cevir(m.group(2))
        degisim.append((m.group(0), y)); return y + "\x01"
    metin = SOZ.sub(tek, metin)
    metin = re.sub(r"\x01(\s+)da(?![a-zçğıöşü])", r"\1de", metin)
    metin = re.sub(r"\x01(\s+)mı([a-zçğıöşü]*)", lambda m: m.group(1) + "mi" + ek_cevir(m.group(2)), metin)
    metin = metin.replace("\x01", "")
    for i, k in enumerate(sakli):
        metin = metin.replace("\x00K%d\x00" % i, k)
    return metin, degisim


def dosyalar():
    ign = set(subprocess.run(["git", "-C", str(K), "ls-files", "-ci", "--exclude-from=.vercelignore"], capture_output=True, text=True).stdout.split())
    out = []
    for f in subprocess.run(["git", "-C", str(K), "ls-files", "*.html", "*.js", "*.json", "*.txt", "*.xml"], capture_output=True, text=True).stdout.split():
        if f in ign or f.startswith(HARIC) or KAYIT.match(f):
            continue
        out.append(f)
    return out


def sozluk_ozet():
    """Tembel sözlüğün dosya adı içeriğin özetidir (ka22_cumle._yaz_dil): içeriği değişen sözlük yeni ada taşınır (git mv, silme 0),
    sayfalardaki iki anılış (/_dil/X.js · window.__rcDil["X"]) birlikte güncellenir. Dönüş [(eski, yeni)]."""
    sys.path.insert(0, str(K / "tools/kur"))
    from ka22_cumle import _oku_dil, _yaz_dil
    out = []
    for p in sorted((K / "_dil").glob("*.js")):
        eski = p.stem
        tr, en = _oku_dil(eski)
        yeni, govde = _yaz_dil(tr, en)
        if yeni == eski:
            continue
        subprocess.run(["git", "-C", str(K), "mv", "_dil/%s.js" % eski, "_dil/%s.js" % yeni], check=True)
        (K / "_dil" / ("%s.js" % yeni)).write_text(govde, encoding="utf-8")
        for f in subprocess.run(["git", "-C", str(K), "grep", "-l", eski, "--", "*.html", "*.js"], capture_output=True, text=True).stdout.split():
            q = K / f
            t = q.read_text(encoding="utf-8")
            q.write_text(t.replace("/_dil/%s.js" % eski, "/_dil/%s.js" % yeni).replace('__rcDil["%s"]' % eski, '__rcDil["%s"]' % yeni), encoding="utf-8")
        out.append((eski, yeni))
    return out


def sina():
    hata = []
    yesil = [("On beş dakikalık alıcı kaçağı teşhisini al", "On beş dakikalık müşteri kaçağı teşhisini al"),
             ("İşletmende alıcının nereden kaçtığı", "İşletmende müşterinin nereden kaçtığı"),
             ("Gerçek bir alıcı yorumu değildir.", "Gerçek bir müşteri yorumu değildir."),
             ("Hangi dilimin alıcınızı temsil", "Hangi dilimin müşterinizi temsil"),
             ("gelen alıcıyı takip eder", "gelen müşteriyi takip eder"),
             ("işten en çok fayda gören alıcıların sektörü", "işten en çok fayda gören müşterilerin sektörü"),
             ("Sitesi olan ve alıcısı beklediği kadar", "Sitesi olan ve müşterisi beklediği kadar"),
             ("<b>Alıcı</b> gelmiyor", "<b>Müşteri</b> gelmiyor"), ("alıcı da gelir", "müşteri de gelir"),
             ("Tek alıcı, tek acı", "Tek müşteri, tek acı"), ("tek alıcı → acı", "tek müşteri → acı"),
             ('"musteri-bulma": ["alıcı bulma robotu", "customer-finding robot"]', '"musteri-bulma": ["müşteri bulma robotu", "customer-finding robot"]')]
    korunan = ["§2.1 alıcı testi tüketiciye", "ret bağlantısının sonu her alıcıya özel", "<b>0–5.000 alıcı bandında İYS kaydı 0 TL</b>",
               "<small>alıcı eksik</small>", "Biri eksikse o alıcı değildir.", "kalıcı kayıt", "Alıcı (${alicilar.length})"]
    for a, b in yesil:
        y, _ = cevir(a)
        if y != b: hata.append("yeşil: %r → %r (beklenen %r)" % (a, y, b))
    for a in korunan:
        y, d = cevir(a)
        if y != a: hata.append("korunan değişti: %r → %r" % (a, y))
    # kırmızı: KORUNAN boşalırsa ileti alıcısı da çevrilir (kapı gerçekten koruyor)
    eski = KORUNAN[:]; KORUNAN.clear()
    if cevir("her alıcıya özel")[0] == "her alıcıya özel": hata.append("kırmızı: korumasız da değişmedi (sınama kör)")
    KORUNAN.extend(eski)
    print("alici_geri --sina: yeşil %d · korunan %d · hata %d" % (len(yesil), len(korunan), len(hata)))
    for h in hata: print("  " + h)
    return 1 if hata else 0


def main():
    if "--sina" in sys.argv:
        return sina()
    uygula = "--uygula" in sys.argv
    toplam, dos, satir = 0, 0, []
    for f in dosyalar():
        p = K / f
        s = p.read_text(encoding="utf-8")
        y, d = cevir(s)
        if d:
            toplam += len(d); dos += 1
            for e, n in d: satir.append((f, e, n))
            if uygula: p.write_text(y, encoding="utf-8")
    if uygula:
        for eski, yeni in sozluk_ozet(): print("  sözlük özeti %s → %s" % (eski, yeni))
    print("alici_geri: %s %d dosyada %d geçiş" % ("değişti" if uygula else "kalan", dos, toplam))
    if "-v" in sys.argv or uygula:
        import collections
        for (f, e, n), c in collections.Counter(satir).items(): print("  %s\t%s → %s\t×%d" % (f, e, n, c))
    return 1 if (toplam and not uygula) else 0


if __name__ == "__main__":
    sys.exit(main())
