# Tek prototip ADIM 3 · TEK /app (şef 1495f1d1 · 29 Eyl) · YALNIZ PROTOTİP
# /app'in KENDİSİ değişir (anayasa kural 2); /pb karşılaştırma kopyası olarak dokunulmadan kalır.
# Anayasa: Bilinc/orkestra/plan-anlik/20260929-PROTOTIP-TALIMAT-ANALIZI/03-ANAYASA.md (S1-S16) · tasarım: şef envanter:app (29 Eyl 05:06)
#
# Ne yapar (sayım kapılı yamalar; eşleşme sayısı tutmazsa DURUR):
#   (1) menü adları kullanıcınınki birebir: en üstte yatay üçgen + Recla · iş seçici · Sistemler · Robot (+ seçili robot) · İşler · Onay ·
#       Aktif İşler · Yeni iş (28 Eyl 06:47 · 06:50). Ders türevi ("Şu an çalışılanlar" · "Çıktılar") yalnız ?etiket=ders (kural 7).
#   (2) CryptoHighway tek iş (15:03): ayrı "sk" işi silinir; Satoshi's Keyboard CH'nin projesi, seçiliyken token dili süzgeci bandı.
#   (3) B ve C akışları ABC'den P4 kabuğuna (7 fikir · ilk para 2-6 hafta · gerçek/örnek · düzeltilebilir özet · 3 taslak), adım adım derin bağlantı.
#   (4) PB v2 yazma kutusu /app'e: sistem hapı (select system, Masters/ diskten) · kaynak izi alanı · bağlam ekle (pb2_app.src.js aynen).
#   (5) Recla Beyni işaretleri her palette · R2 robot hâlleri · ilk ekranda sonsuz animasyon yok (tek_app.src.css).
#   (6) "Daha agresif" (mevcut /app etiketi) · "Renk · seçim senin" → "Renk" · kararlar sayfası kullanıcının sözleriyle.
#   (7) /prototip/serit.js: Gezin haritasında /app A·B·C ekranları + şeritte senaryo anahtarı (serit.src.js).
#
# Tekrar koşturulabilir: <head> (palet · rc-proto · beyin katmanları) BUGÜNKÜ dosyadan, React gövdesi TABAN commit'inden alınır.
# TABAN = ADIM 2 sonu (104ccb0). Gövdeyi başka bir üretici değiştirirse TABAN güncellenir.
# python3 tools/kur/kur_tek_app.py [--sina] [--surum SHA "29 Eyl 07:10"]
import json, pathlib, re, subprocess, sys
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))

K = pathlib.Path(__file__).resolve().parents[2]
TABAN = '104ccb0'
KOK_DIV = '<div id="kok"></div>'
CSS_ID = 'tek-app'
VERI = re.compile(r'^  var V = (.+);$', re.M)


def git_dosya(ref, yol):
    return subprocess.run(['git', '-C', str(K), 'show', f'{ref}:{yol}'], check=True, capture_output=True, text=True).stdout


def parcalar():
    t = (K / 'tools/kur/tek_app.src.js').read_text()
    d = {}
    for m in re.finditer(r'^//@@ (\w+)\n(.*?)(?=^//@@ |\Z)', t, re.S | re.M):
        d[m.group(1)] = m.group(2)
    assert set(d) == {'BAS', 'BC', 'AKIS', 'BITIR', 'ONARIM', 'ESIT', 'ESIT_GB', 'ESIT_RB', 'ESIT2', 'ESIT3', 'ESIT4', 'ESIT5', 'ESIT6', 'ESIT7'}, sorted(d)
    return d


class Yama:
    def __init__(self, s): self.s = s
    def r(self, eski, yeni, n=1):
        k = self.s.count(eski)
        if k != n: sys.exit(f'EŞLEŞME {k}≠{n}: {eski[:100]!r}')
        self.s = self.s.replace(eski, yeni)
    def dilim(self, bas, son, yeni):
        assert self.s.count(bas) == 1, ('dilim başı', bas[:80], self.s.count(bas))
        i = self.s.index(bas); j = self.s.index(son, i)
        self.s = self.s[:i] + yeni + self.s[j:]


ARA = '<button className="yuvarlak" style=${{width: 44, height: 44, background: "var(--kart)", boxShadow: "0 2px 10px rgba(0,0,0,.08)", flex: "none"}} aria-label="Ara" tabIndex=${t} onClick=${() => git({tur: "ara"})}><${Ik} ad="ara"/></button>'
UCGEN_YATAY = '<svg viewBox="0 0 5 4" aria-hidden="true"><polygon points="2,1 2,4 5,4" fill="currentColor"/></svg>'  # site başlığıyla aynı üçgen (index.html .marka-bag)
SK_JSX = '${ui.aktifIs === "ch" && ui.sistem === "ch-sk" && h`<div className="bant"><${Ik} ad="kalkan"/><span>${SK_BANT}</span></div>`}'

KARAR_EK = '''  ["Sistem seç (select system)", "Yazma kutusunda sistem hapı: Strategic Marketing · AI Automation · Business Mastery · Profit Systems + diğerleri; liste Masters/ klasöründen ölçülür. Altında kaynak izi alanı.", "kullanıcı 28 Eyl 22:34 · 17:14 \\"Kaynak İzi\\""],
  ["B: 7 fikirlik havuz, beceriye göre 3 fikir", "Her fikirde teklif, kime, MONEY IN ve ilk 7 gün. İlk para çoğu işte 2-6 hafta; 7 günün hedefi ilk görüşme. Fikirler ve fiyatlar örnek.", "BM How Long vtt:244-250 · D-B7 fibPdlDw · S3-4"],
  ["C: oku → “böyle anladım” → düzelt → 3 taslak", "Satırlar “gerçek” (kayıtta ölçülmüş) ya da “örnek” (gerçek sürümde okunur) etiketli; kayıtta olmayan ████. Özet onaylanmadan hiçbir şey başlamaz.", "D-E5 · D-E1 · D-E11 · K13"],
  ["Robot hâlleri yalnız iş sürerken", "Okuyor (tarama çizgisi), Yazar (pil gözler dolar), Koşuyor (ışık geçer). İş bitince durur; hareket azaltma açıksa hiç oynamaz. Döngü oku yok.", "R2 app/index.html:2540-2550 · KARAR-logo-pil:104-106 · kural 12"],
  ["Recla Beyni işaretleri her palette", "Onay kapısı turuncu çizgi, MONEY IN kesik ödül yolu (gerçek para 0, ışık sönük), robot kartında nöron noktası, kaynaklar mono.", "S2 · S5 · pb_tema.src.css"],
  ["Alt menü yalnız ana ekrana eklenince (gerçek /app)", "R2 ölçümü: tarayıcıda alt menü yok, ana ekrana eklenince (standalone) görünür; tek \\"ana ekrana ekle\\" balonu. Prototip gezinme için sekme çubuğunu hep gösterir. esc onarımı gerçek /app için ayrı fiş.", "R2 tip-app-css §3 · app-tip-r2 :5840 · :6426"],
  ["Satoshi's Keyboard: CryptoHighway'in projesi", "Sistemler'de Satoshi's Keyboard seçilince token dili süzgeci bandı görünür. Hukuk kapısı (SPK · kripto varlık) ölçülmedi ████.", "kullanıcı 28 Eyl 15:03 · [TÜRETİLDİ]"],
'''

# ── ONARIM 1 · Tasarım kararları (/app): yasak adlar 0 (yasak 4 · kural 7), kullanıcının sözü birebir yalnız /karsilastirma › Kararlar'da (kural 8) ──
KARARLAR_ONARIM = """const KARARLAR = [
  ["Tek canlı kırmızı: #FF0033", "Kullanıcı 28 Eyl 06:29: \\"rengimiz de buydu cani ver\\". Eylem rengi tek; zemin nötr, kırmızı yalnız eylemde ve ilerlemede (60·30·10).", "D-A2 · D-A5 · D-C5 · D-F1 · K3"],
  ["Sen onaylamadan hiçbir şey gitmez", "Her taslak onay kartında durur; onaydan sonra ne olacağı kartın altında yazar.", "D-E1 · D-E2 · D-E4 · D-E11 · K4"],
  ["Evet demek tek hareket", "Sağa kaydır onaylar, sola kaydır atlar; düğmeler de yanında.", "D-C2 · D-C6 · D-C4"],
  ["Dört iş ekranı + Daha", "Sohbet · Onay · Cevaplar · Müşteriler; ders adlı ekran yok.", "D-A7 · D-A1 · K1"],
  ["Bugün kartı: tek ölçü ve ilerleme halkası", "Tepede özet, tek ana ölçü (müşteriye dönen), neredeyse bitti hissi veren halka.", "D-D1 · D-D3 · D-D5"],
  ["Her ekranda iş adı ve MONEY IN hedefi", "Üstteki ince satır: seçili işin adı ve MONEY IN hedefi. B ve C akışında kurulan işin adı.", "kullanıcı 28 Eyl 07:03 · S14"],
  ["Müşterinin aşama çizgisi", "Bulundu → Kazanıldı, beş basamak, her birinin tek hedefi. Mevcut /app'ten: 8 durum, Recla'ya sor (bu lead için), Mesajlaşma.", "D-D2 · D-D6 · kullanıcı 28 Eyl 06:35"],
  ["Boş durum robotla konuşur", "Boş ekran ne yapacağını söyler; yükleme iskeletle gelir.", "D-B5 · D-B6 · K5"],
  ["Hareket hafif, azaltma açıksa yok", "Animasyonlar kısa; sistemde hareket azaltma açıksa kapanır. Titreşim yalnız dokununca.", "D-F4 · D-F2 · K6"],
  ["Telefon önce, kurulabilir uygulama", "Her ekran 375 pt'de; gerçek sürüm PWA olarak ana ekrana kurulur.", "D-G1 · D-G2 · D-G4 · K7"],
  ["Okunur metin, 44 pt çubuk", "12 pt altı metin yok; üst çubuk 44 pt.", "K9 · K10"],
  ["Yapay zekâ motorunun adı ve kaynaksız sayı yok", "Arayüzde motor adı yazmaz; sayılar örnek olarak etiketli.", "K11 · K13"],
  ["Sol menü: Recla · Sistemler · Robot · İşler · Onay · Aktif İşler", "Senin adların birebir (28 Eyl 06:47 · 06:50). Robot satırında seçili robotun adı yazar; Üç İlke robotu ve Recla Move da seçilir. Sözün tamamı ve referans ekran: karşılaştırma sayfası › Kararlar.", "kullanıcı · kural 8"],
  ["Sistemler: Sistemler · Robotlar · Araçlar", "Strategic Marketing · AI Automation · Business Mastery · Profit Systems (Masters/ ölçümü) + işin kendi sistemleri.", "kullanıcı 28 Eyl 06:35 · 22:34"],
  ["Mevcut /app'ten korunanlar", "Bugün ne yapalım karşılaması, sistem değiştirme, çalışan robot, robot kartı (Adımlar/Kurallar), mesaj geri bildirimi (Yeniden · Kısalt · Daha agresif · Somutlaştır), müşteri detayında durum ve Mesajlaşma.", "kullanıcı 28 Eyl 06:35 · app/index.html"],
  ["İş seçici menüde Recla'nın altında", "Seçili işin robotu, onayı, müşterisi ve MONEY IN'i o işe göre değişir. Sol alttaki profil aynı listeyi açar (kullanıcı 28 Eyl 07:03: \\"sol alttan ve sag alltan acilan yere en uste\\").", "N2 lA9VGaNT \\"Workspace at the top.\\" · N1 01M080C5 · kısmen"],
  ["CryptoHighway tek iş, Satoshi's Keyboard içinde proje", "Kullanıcı 28 Eyl 15:03: \\"CryptoHighway\\". Satoshi's Keyboard Sistemler'de CryptoHighway'in projesi; MONEY IN yollarında \\"sitesini aç\\" satırı.", "kullanıcı kararı"],
  ["Seçicinin adı işletmenin adı", "\\"CryptoHighway ▾\\"; iş yoksa \\"İşletme ekle\\". \\"İş\\", \\"Yönet\\" etiket olarak kullanılmadı; Yönet listenin içinde bir satır.", "[TÜRETİLDİ] · D-B1 \\"can someone understand this in 3 seconds?\\""],
  ["Aktif İşler · senin adın", "Senin adın her ekranda. Ders türevi adlar yalnız karşılaştırma sayfasında ikinci seçenek; türetme senin kararını ezmez.", "kullanıcı 28 Eyl 06:50 · kural 7"],
  ["Yeni üyeye 3 adım", "Beklenti önce, sonra beceri → 3 fikir → ilk robot. Her fikirde ilk 7 gün ve MONEY IN.", "N6 gw3Zs3Zn \\"three things\\" · D-B4 \\"It's all about setting the expectation.\\" · D-B7 · D-C7"],
  ["Oyun ve Web3 için MONEY IN", "Ders yok (\\"tokenomics\\" 0, \\"presale\\" 0). En az riskli yol: ilk müşteri ve hizmet satışı. Token satışı önerilmez.", "[TÜRETİLDİ] · N6 · N7 q9vfbmEK · CLAUDE.md kural 4"],
  ["Müşteri detayında robot notu", "Recla notu + beğen/beğenme + Yeniden · Kısalt · Daha agresif · Somutlaştır (mevcut /app robot notu).", "kullanıcı sözü 5 · app/index.html"],
  ["Renk: #FF0033 varsayılan, mevcut /app yan yana", "Kullanıcı 28 Eyl 06:29: \\"rengimiz de buydu\\". Mevcut /app paleti anahtarda ikinci seçenek (kural 6).", "kullanıcı · kural 6"],
  ["Sistem seç", "Yazma kutusunda sistem hapı: Strategic Marketing · AI Automation · Business Mastery · Profit Systems + diğerleri; liste Masters/ klasöründen ölçülür. Altında kaynak izi alanı.", "kullanıcı 28 Eyl 22:34 · 17:14 \\"Kaynak İzi diyecek ders tabiri yerine\\""],
  ["B: 7 fikirlik havuz, beceriye göre 3 fikir", "Her fikirde teklif, kime, MONEY IN ve ilk 7 gün. İlk para çoğu işte 2-6 hafta; 7 günün hedefi ilk görüşme. Fikirler ve fiyatlar örnek.", "BM How Long vtt:244-250 · D-B7 fibPdlDw · S3-4"],
  ["C: oku → “böyle anladım” → düzelt → 3 taslak", "Satırlar “gerçek” (kayıtta ölçülmüş) ya da “örnek” (gerçek sürümde okunur) etiketli; kayıtta olmayan ████. Özet onaylanmadan hiçbir şey başlamaz.", "D-E5 · D-E1 · D-E11 · K13"],
  ["Robot hâlleri yalnız iş sürerken", "Okuyor (tarama çizgisi), Yazar (pil gözler dolar), Koşuyor (ışık geçer). İş bitince durur; hareket azaltma açıksa hiç oynamaz. Döngü oku yok.", "R2 app/index.html:2540-2550 · KARAR-logo-pil:104-106 · kural 12"],
  ["Recla Beyni işaretleri her palette", "Onay kapısı turuncu çizgi, MONEY IN kesik ödül yolu (gerçek para 0, ışık sönük), robot kartında nöron noktası, kaynaklar mono.", "S2 · S5 · pb_tema.src.css"],
  ["Alt menü yalnız ana ekrana eklenince (gerçek /app)", "R2 ölçümü: tarayıcıda alt menü yok, ana ekrana eklenince (standalone) görünür; tek \\"ana ekrana ekle\\" balonu. Prototip gezinme için sekme çubuğunu hep gösterir.", "R2 tip-app-css §3 · app-tip-r2 :5840 · :6426"],
  ["Satoshi's Keyboard: CryptoHighway'in projesi", "Sistemler'de Satoshi's Keyboard seçilince token dili süzgeci bandı görünür. Hukuk kapısı (SPK · kripto varlık) ölçülmedi ████.", "kullanıcı 28 Eyl 15:03 · [TÜRETİLDİ]"],
  ["iPhone görünümü, seri ve seviye", "Kullanıcı isteği ve referans uygulamanın ölçümü. Ders kapsamıyor (APP-DERS: mobil ayrıntılar ders dışı).", "[TÜRETİLDİ]"]
"""
# /app'te görünür metinde 0 olması gerekenler (yasak 4 · kural 7; araç ve ürün adları, ders türevi adlar, onay/seçim sözü)
DERS_YAMA = [
    ('${k.ders.toLocaleString("tr-TR")} ders${k.ust.length', '${k.ders.toLocaleString("tr-TR")} kaynak izi${k.ust.length'),
    ('${k.ders.toLocaleString("tr-TR")} ders</p>', '${k.ders.toLocaleString("tr-TR")} kaynak izi</p>'),
    ('<span className="alt">${k.ders} ders</span>', '<span className="alt">${k.ders.toLocaleString("tr-TR")} kaynak izi</span>'),
    ('alıntı yalnız o kampüsün ham derslerinden (Masters/)', 'alıntı yalnız o kampüsün ham kaynak kayıtlarından (Masters/)'),
    ('"Önerilmiyor: derste yok, ödeme ve hukuk içeren bir dış aksiyon."', '"Önerilmiyor: kaynak izinde yok, ödeme ve hukuk içeren bir dış aksiyon."'),
    ('ders: "ders yok · CLAUDE.md kural 4"', 'ders: "kaynak izi yok · CLAUDE.md kural 4"'),
    ('"[TÜRETİLDİ] · en yakın ders N7 q9vfbmEK"', '"[TÜRETİLDİ] · en yakın kaynak izi N7 q9vfbmEK"'),
    ('"[TÜRETİLDİ] · ders kapsamıyor"', '"[TÜRETİLDİ] · kaynak izi kapsamıyor"'),
    ('Token satışı önermiyorum: derste yok, hukuk ve ödeme içeriyor.', 'Token satışı önermiyorum: kaynak izinde yok, hukuk ve ödeme içeriyor.'),
    ('deger="Ders kimlikleri"', 'deger="Kaynak izi kimlikleri"'),
    ('Sohbet · Onay · Cevaplar · Müşteriler; ders adlı ekran yok.', 'Sohbet · Onay · Cevaplar · Müşteriler; kampüs adlı ekran yok.'),
    ('Senin adın her ekranda. Ders türevi adlar yalnız karşılaştırma sayfasında', 'Senin adın her ekranda. Kaynak izinden türetilen adlar yalnız karşılaştırma sayfasında'),
    ('"Ders yok (\\"tokenomics\\" 0', '"Kaynak izi yok (\\"tokenomics\\" 0'),
    ('Ders kapsamıyor (APP-DERS: mobil ayrıntılar ders dışı)', 'Kaynak izi kapsamıyor (APP-DERS: mobil ayrıntılar kapsam dışı)'),
    ('Her karar bir ders kimliğine bağlı.', 'Her karar bir kaynak izi kimliğine bağlı.'),
    ('Oyun, Web3 ve token için ders yok (arama:', 'Oyun, Web3 ve token için kaynak izi yok (arama:'),
    ('Oyun ve Web3 için MONEY IN dersi yok;', 'Oyun ve Web3 için MONEY IN kaynak izi yok;'),
]
APP_UST_CSS = '''/* S6 (17:06 "menu tusu ekranin ortasinda kaliyor ... pc de var"): geniş ekranda tek menü tuşu sitedeki yerinde (sol üst, 1160 px kapsayıcı:
   1280'de x=60-108 · 1440'ta x=140-188); cihaz çerçevesinin içindeki menü tuşu gizli, çekmece yine çerçevede açılır */
.app-ust{display:none}
@media (min-width:640px) and (min-height:700px){
  .app-ust{position:relative;z-index:6;display:grid;grid-template-columns:48px minmax(0,1fr) 48px;align-items:center;column-gap:12px;box-sizing:border-box;min-height:72px;padding:12px 0;width:min(1160px,calc(100vw - 32px));margin:0 auto;flex:none;isolation:isolate}
  .app-ust::before{content:"";position:absolute;z-index:-1;top:0;bottom:0;left:50%;width:100vw;transform:translateX(-50%);background:var(--bar,rgba(249,249,247,.86));border-bottom:1px solid var(--ayrac)}
  .app-ust .yuv{width:48px;height:48px;padding:0;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;background:var(--kart);border:1px solid var(--ayrac);box-shadow:0 1px 3px rgba(0,0,0,.06),0 4px 14px rgba(0,0,0,.05);color:var(--etiket);cursor:pointer;text-decoration:none}
  .app-ust .yuv:last-child{justify-self:end}
  .app-ust .yuv svg{width:22px;height:22px;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}
  .app-ust .yuv:active{opacity:.62;transform:scale(.97)}
  .app-ust .orta{justify-self:center;min-width:0;max-width:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;min-height:44px;text-decoration:none;color:var(--etiket);font-family:-apple-system,BlinkMacSystemFont,"SF Pro Text",system-ui,sans-serif}
  .app-ust .orta b{display:inline-flex;align-items:center;gap:6px;font-size:17px;font-weight:600;line-height:1.25}
  .app-ust .orta b::before{content:"";width:15px;height:12px;flex:none;background:var(--vurgu,#34C759);clip-path:polygon(40% 25%,40% 100%,100% 100%)}
  .app-ust .orta small{font-size:15px;font-weight:400;line-height:1.3;color:var(--etiket2)}
  .cihaz .nav-dugme[aria-label="Menüyü aç"]{visibility:hidden}
  /* F1 (2 Eki): şerit ve üst bant yok → yalnız üst çubuk (72) + sahne payı (2 × 12) + gövde kenarı (8) */
  .rc-app .cihaz{height:min(852px,max(530px,calc(100vh - 72px - 32px)))!important}
  /* bulgu 1: 812 px'ten kısa pencerede telefon ekranı 530 px'in altına basılmaz (sahne 530 + 2 × 12) (karşılama yazma kutusunun üstünde kalır); sayfa çerçeve kadar kayar */
  html body{overflow-y:auto}
  /* bağımsız denetim 1 Eki bulgu 1: sahnenin 24 px dikey payı 12'ye iner, telefon ekranı 14 px uzar (12 px çerçeve kenarı 1280×812'de pencerenin içinde kalır) */
  .rc-app #kok>.sahne{padding-block:12px;min-height:554px}
}

/* F1 onarım 1 (şef [fc9292] 2 Eki · denetçi B5): geniş ekrandaki telefon çerçevesinde sahte durum çubuğu (saat · sinyal · pil) yok — sahte canlılık 0; çerçeve şimdilik kalır */
.rc-app .cihaz .durum-cubugu{display:none!important}
'''
# S1-1 (1 Eki · tek_hucre.mjs): orta bağlantı 1280'de 79×41 ölçüldü → min-height 44 (S3 dokunma hedefi; satırdaki yuvarlaklar 44+, yerleşim değişmez)
# ONARIM 2 · S6/S1: geniş ekranda sayfa üst çubuğu (site çubuğuyla aynı yer ve dil); statik (ilk boyamada var, kayma 0), telefonda gizli
APP_UST = ('<header class="app-ust"><button type="button" class="yuv" aria-label="Menüyü aç" data-app-ust="menu"><svg viewBox="0 0 22 22" aria-hidden="true"><path d="M4 6.5h14M4 11h10.5M4 15.5h6.5"/></svg></button>'
           '<a class="orta" href="/" aria-label="Recla · recla.app ana sayfa"><b>Recla</b><small>satış robotu</small></a>'
           '<button type="button" class="yuv" aria-label="Yeni iş" data-app-ust="yeni"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg></button></header>\n'
           '<script id="app-ust-js">(function(){try{var d=document;d.querySelectorAll("[data-app-ust]").forEach(function(b){b.addEventListener("click",function(){var a=window.__rcApp;if(!a)return;'
           'if(b.getAttribute("data-app-ust")==="menu"){if(a.cekmeceAc)a.cekmeceAc();}else if(a.yeniSohbet)a.yeniSohbet("");});});}catch(e){}})();</script>\n'
           '<script id="app-erisim-js">(function(){var d=document,acan=null,son=null,kul=0;'
           'function od(a){return [].slice.call(a.querySelectorAll("a[href],button:not([disabled]),input,select,textarea,[tabindex]")).filter(function(e){return e.getAttribute("tabindex")!=="-1"&&e.getClientRects().length;});}'
           'function esle(){var a=d.querySelector("aside.cekmece");if(!a)return;var g=a.getAttribute("aria-hidden")==="true";if(g===son)return;son=g;'
           'if(g){var ae=d.activeElement;a.setAttribute("inert","");if(Date.now()-kul<2000&&acan&&acan.isConnected&&(!ae||ae===d.body||a.contains(ae)))acan.focus({preventScroll:true});}'
           'else{a.removeAttribute("inert");if(Date.now()-kul>=2000)return;setTimeout(function(){var l=[].slice.call(a.querySelectorAll("a[href],button:not([disabled]),input,select,textarea"));l=l.filter(function(e){return e.getClientRects().length;});if(l[0])l[0].focus({preventScroll:true});},60);}}'
           'd.addEventListener("pointerdown",function(e){kul=Date.now();var b=e.target.closest&&e.target.closest("button,a");if(b&&!b.closest("aside.cekmece"))acan=b;},true);'
           'd.addEventListener("keydown",function(e){kul=Date.now();var a=d.querySelector("aside.cekmece");if(!a)return;var acik=a.getAttribute("aria-hidden")!=="true";'
           'if(!acik){if((e.key==="Enter"||e.key===" ")&&d.activeElement&&d.activeElement.closest&&!d.activeElement.closest("aside.cekmece"))acan=d.activeElement;return;}'
           'var tam=a.getBoundingClientRect().width>=innerWidth*0.6;'
           'if(e.key==="Escape"){var r=window.__rcApp;if(r&&r.cekmeceKapat){e.preventDefault();r.cekmeceKapat();}}'
           'else if(e.key==="Tab"&&tam){var l=[].slice.call(a.querySelectorAll("a[href],button:not([disabled]),input,select,textarea")).filter(function(x){return x.getClientRects().length;});if(!l.length)return;'
           'var i=l.indexOf(d.activeElement);if(e.shiftKey&&(i<=0)){e.preventDefault();l[l.length-1].focus();}else if(!e.shiftKey&&(i<0||i===l.length-1)){e.preventDefault();l[0].focus();}}},true);'
           'new MutationObserver(esle).observe(d.documentElement,{subtree:true,childList:true,attributes:true,attributeFilter:["aria-hidden"]});esle();})();</script>\n')
# B50 (hız): gövde boşluğu ilk boyamadan önce sıfır; rc-app sınıfı ilk boyamada var (sonradan eklenince 1280'de sayfa kayıyordu)
ILK_BAS = ('<style id="app-ilk-css">html,body{margin:0}</style>'
           '<script id="app-ilk-js">document.documentElement.classList.add("rc-var","rc-app");document.documentElement.style.setProperty("--rc-h","0px")</script>')
ILK_CSS = ('\nhtml.rc-app #kok{flex:1 1 auto;min-height:0;height:auto}'
           '\n@media (min-width:640px) and (min-height:700px){html.rc-app .cihaz{height:min(852px,calc(100vh - 48px - var(--rc-h,40px)))}}\n')
# B50 (hız): ilk ekran iskeleti durağan HTML; React ilk işlemede #kok içini temizleyip yerine kendi ekranını koyar (aynı karede, kayma 0)
ISKELET = ('<div id="kok"><div class="sahne"><div class="cihaz"><div class="ekranlar"><div class="sekme-kok"><div class="sayfa kok-sayfa"><div class="sayfa ana-ekran">'
           '<header class="nav hep"><div class="nav-sol"></div><div class="nav-baslik"><span class="nb-ad">Recla</span><small class="nb-alt">satış robotu</small></div><div class="nav-sag"></div></header>'
           '<div class="kaydir"><div class="is-bant" style="min-height:44px"></div><div class="karsila"><img src="data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==" alt="">'
           '<h1>Yusuf, <button type="button" class="baslik-is" tabindex="-1"><em>CryptoHighway</em><svg class="i asagi" viewBox="0 0 24 24" aria-hidden="true"><path d="m9 5 7 7-7 7"></path></svg></button> için bugün ne yapalım?</h1>'
           '</div></div></div></div></div></div></div></div><i hidden data-ilk-son></i></div>')
ISKELET_RE = re.compile(r'<div id="kok">.*?<i hidden data-ilk-son></i></div>', re.S)
CDN = ['https://cdnjs.cloudflare.com/ajax/libs/react/18.3.1/umd/react.production.min.js', 'https://cdnjs.cloudflare.com/ajax/libs/react-dom/18.3.1/umd/react-dom.production.min.js',
       'https://cdn.jsdelivr.net/npm/htm@3.1.1/dist/htm.umd.js', 'https://cdn.jsdelivr.net/npm/@tanstack/react-query@4.36.1/build/umd/index.production.js']


ERISIM_JS = '<script id="app-erisim-js">'


def erisim_tekle(bas):
    """Baş bloktaki eski app-erisim-js kopyalarını kaldırır; basımda APP_UST tek kopyayı ekler (yineleme güvenli: tam 1)."""
    return re.sub(r'<script id="app-erisim-js">.*?</script>\n?', '', bas, flags=re.S)


def ilk_ekran(g):
    """İskelet + dış betikler defer + uygulama betiği belge ayrıştırılınca (defer betiklerden sonra) çalışır."""
    assert g.count(KOK_DIV) == 1
    g = g.replace(KOK_DIV, ISKELET)
    for u in CDN:
        e = f'<script src="{u}"></script>'
        assert g.count(e) == 1, u
        g = g.replace(e, f'<script src="{u}" defer></script>')
    a = '<script>\n(() => {\nconst {useState'
    assert g.count(a) == 1
    g = g.replace(a, '<script>\naddEventListener("DOMContentLoaded", () => {\nconst {useState')
    z = '})();\n</script>'
    i = g.rindex(z)
    return g[:i] + '});\n</script>' + g[i + len(z):]


YASAK_APP = ['Claude', 'Projects', 'Artifacts', 'Scheduled', 'Recents', 'Son Sohbet', 'Sohbetler', 'Şu an çalışılanlar', 'Çıktılar', 'seçim senin', 'Rea' + 'der Cla' + 'ude']


def onarim_yamala(y, P):
    # (a) S4 · S14 parçası (sistemler üçlüsü · sistem robotları · müşteri detayı · iş bandı) SistemlerSayfa'nın yerine
    y.dilim('function SistemlerSayfa() {', 'function AraclarSayfa() {', P['ONARIM'])
    # (b) S3/S6 derin bağlantı: dokunuş olmadan titreşim çağrılmaz (Chromium konsol hatası 0)
    y.r('const haptik = (ms = 8) => { try { navigator.vibrate && navigator.vibrate(ms); } catch (e) {} };',
        'const haptik = (ms = 8) => { try { const u = navigator.userActivation; if (navigator.vibrate && (!u || u.hasBeenActive)) navigator.vibrate(ms); } catch (e) {} };  // ONARIM 1: dokunuş yoksa titreşim yok')
    # (c) S4 · 06:47 "seçili robot yazacak": Robot satırında seçili robotun adı
    y.r('<${Ik} ad="robot"/><span style=${{display: "flex", flexDirection: "column", minWidth: 0}}>Robot${r && h`<small style=${{fontSize: 13, color: "var(--kirmizi-metin)", fontWeight: 600}}>${r.ad}</small>`}</span></button>',
        '<${Ik} ad="robot"/><span className="cm-rob" aria-label=${"Robot: " + (r ? r.ad : "seçilmedi")}>${r ? h`${r.ad}<small>Robot</small>` : "Robot"}</span></button>')
    # ONARIM 2 · S4 (06:47 "(Code) yerine Robot yazacak oraya girip Robot seçtiler se seçili robot yazacak"): açılışta robot seçili gelmez →
    #   çekmecede "Robot" yazar; kullanıcı seçince robotun adı (altında soluk "Robot": "Strategic Marketing" sistem adıyla karışmaz). İş değişince seçim sıfırlanır.
    y.r('[aktifRobot, setAktifRobot] = useState(VERI[A.aktif].robot)', '[aktifRobot, setAktifRobot] = useState(null)')
    y.r('setAktifIs(id); setAktifRobot(VERI[id].robot);', 'setAktifIs(id); setAktifRobot(null);')
    # ONARIM 2 · S6: geniş ekrandaki sayfa üst çubuğu (menü · Yeni iş) uygulamanın kendi işlevlerini çağırır
    y.r('return h`<${UI.Provider} value=${ui}>', 'window.__rcApp = ui; return h`<${UI.Provider} value=${ui}>')
    # S11-2 (kural 6): sol panel görünmezken (telefon 375) renk anahtarı sahnenin üstünde (RenkSerit: ONARIM parçası · tek_app.src.css)
    y.r('<${UI.Provider} value=${ui}>\n    <div className="sahne">', '<${UI.Provider} value=${ui}>\n    <${RenkSerit} palet=${palet} degis=${paletDegis}/>\n    <div className="sahne">')
    # ONARIM 2 · S1/S3: ana ekran üst çubuğunda Recla + 15 px alt satır (site çubuğuyla aynı: "Recla · satış robotu", K59a)
    y.r('return h`<${Sayfa} baslik="Recla" sinif="ana-ekran"', 'return h`<${Sayfa} baslik=${h`<span className="nb-ad">Recla</span><small className="nb-alt">satış robotu</small>`} sinif="ana-ekran"')
    # ONARIM 2 · S16 AA: işletme karosunun harfi zemine göre (beyaz/#FF9500 2,20 · beyaz/#34C759 2,22 idi) → açık zeminde koyu harf
    y.r('style=${is.id === "bos" ? null : {background: is.renk}} aria-hidden="true">${is.harf}</span>`;',
        'style=${is.id === "bos" ? null : {background: is.renk, color: harfRengi(is.renk)}} aria-hidden="true">${is.harf}</span>`;\nconst harfRengi = r => { const m = /^#([0-9a-f]{6})$/i.exec(r || ""); if (!m) return "#FFFFFF"; const c = [0, 2, 4].map(i => parseInt(m[1].slice(i, i + 2), 16) / 255).map(v => v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * c[0] + .7152 * c[1] + .0722 * c[2] > .18 ? "#1C1C1E" : "#FFFFFF"; };')
    # (d) S4 · Üç İlke robotu ve Recla Move seçilir (yalnız boş sohbet açmıyor)
    y.r('${OPERASYON.map(([ad, alt, d]) => h`<button className="satir" key=${ad} onClick=${() => ui.yeniSohbet("")}>',
        '${OPERASYON.map(([ad, alt, d]) => h`<button className="satir" key=${ad} aria-pressed=${ui.aktifRobot === OPERASYON_ANAHTAR[ad]} onClick=${() => { haptik(12); ui.robotSec(OPERASYON_ANAHTAR[ad]); }}>')
    y.r('<span className="orta"><span>${ad}</span><span className="alt">${alt}</span></span>${DURUM_IK[d]}</button>`)}</div>',
        '<span className="orta"><span>${ad}</span><span className="alt">${alt}</span></span>${ui.aktifRobot === OPERASYON_ANAHTAR[ad] ? h`<${Ik} ad="tik" st=${{color: "var(--kirmizi-metin)", width: 22, height: 22, strokeWidth: 2.6}}/>` : DURUM_IK[d]}</button>`)}</div>')
    y.r('<div className="grup-alt">Dönen simge: çalışıyor · kırmızı nokta: seni bekliyor · boş halka: boşta. Prototipte örnek.</div>',
        '<div className="grup-alt">Dokun: robot seçilir, çekmecede adı yazar. Dönen simge: çalışıyor · kırmızı nokta: seni bekliyor · boş halka: boşta. Prototipte örnek.</div>')
    # (e) S14 mevcuttakileri koru: müşteri detayı · durum · Recla'ya sor (bu lead için) · Mesajlaşma
    y.r('      <${MusteriNot} m=${m}/>\n', '      <${MusteriNot} m=${m}/>\n      <${MusteriCanli} m=${m} dur=${d} setDur=${setDur} setSatis=${setSatis}/>\n')
    # (f) S14 her ekranda iş adı + MONEY IN hedefi: sayfa · alt sayfa (tabaka) · karşılama kabuğu · giriş
    y.r('function Sayfa({baslik, sol, sag, yenile, kucuk, sinif, children, altKisim}) {\n  const [dolu, setDolu] = useState(false);',
        'function Sayfa({baslik, sol, sag, yenile, kucuk, sinif, children, altKisim}) {\n  const ui = useUI(); const [dolu, setDolu] = useState(false);')
    y.r('      ${!kucuk && h`<h1 className="buyuk">${baslik}</h1>`}\n',
        '      ${ui && ui.is && h`<${IsBant} ad=${ui.is.ad} hedef=${paraHedef(ui.is)}/>`}\n      ${!kucuk && h`<h1 className="buyuk">${baslik}</h1>`}\n')  # akışta: sığmazsa satır kırılır, kesik "…" 0
    y.r('<div className="tabaka-bas"><span></span><b>${tabaka.baslik}</b><span style=${{justifySelf: "end"}}><button className="nav-dugme" onClick=${tabakaKapat}>Bitti</button></span></div>',
        '<div className="tabaka-bas"><span><button type="button" className="tb-kapat" aria-label="Kapat" onClick=${tabakaKapat}><${Ik} ad="x"/></button></span><b>${tabaka.baslik}</b><span></span></div>')
    # TEK UYUM fark 7 (2 Eki): Claude iPhone alt sayfası (Select model · Add context, 28 Eyl 22:35): solda yuvarlak ✕, ortada başlık; canlı /app de × ile kapanır
    #   (tek_app_esit E1D.kapat · E3.kapat "canlı ×"). Önceki P: sağda kırmızı "Bitti" + iş bandı (Claude'da yok, söz tablosunda birebir söz yok).
    y.r('function KzKabuk({adim, toplam, geri, kapat, children, alt, cikiyor}) {', 'function KzKabuk({adim, toplam, geri, kapat, children, alt, cikiyor, bant}) {')
    y.r('    <div className="kz-sahne">${children}</div>\n', '    ${bant}\n    <div className="kz-sahne">${children}</div>\n')
    y.r('      <img className="kz-robot" src=${ui.robot} alt="Recla"/>\n',
        '      <img className="kz-robot" src=${ui.robot} alt="Recla"/>\n      <${IsBant} ad=${ui.akis === "b" ? "Yeni iş · henüz yok" : ui.akis === "c" ? "İşini bağla" : ui.is.ad} hedef=${ui.akis === "b" ? "ilk ödeme, çoğu işte 2-6 hafta" : ui.akis === "c" ? "ilk ödeyen müşteri" : paraHedef(ui.is)}/>\n')
    # (g) S3/S16 AA: CryptoHighway karosu beyaz harfle #0A84FF 3,65 → #0066CC 5,57
    y.r('ch: {ad: "CryptoHighway", harf: "C", renk: "#0A84FF"', 'ch: {ad: "CryptoHighway", harf: "C", renk: "#0066CC"')
    # K59b (iç unvan müşteri ekranından çıkar; EN karşılığı "lead robot"): OPERASYON satırında "Şef" → "Lider robot"
    y.r('const OPERASYON = [["Recla Move", "Şef · seni bekliyor", "bekliyor"]', 'const OPERASYON = [["Recla Move", "Lider robot · seni bekliyor", "bekliyor"]')
    y.r('{ad: V.ad, harf: V.ad[0], renk: "#0A84FF",', '{ad: V.ad, harf: V.ad[0], renk: "#0066CC",')
    y.r('business: {ad: "Business Mastery", kisa: "BM", renk: "#8E8E93"', 'business: {ad: "Business Mastery", kisa: "BM", renk: "#636366"')  # beyaz harf 3,26 → 6,0
    # (h) S8 sayfa testi: yazma kutusu oku "Gönder" yerine "Mesajı ilet" (ürünün gönder oku; onay istemez, test harfiyle 0)
    k = y.s.count('aria-label="Gönder"'); assert k >= 1, k
    y.s = y.s.replace('aria-label="Gönder"', 'aria-label="Mesajı ilet"')
    # (h2) S8-1 (SONUC S8 · dogrula:app-kullanici:3[1]): #a-konusma "MONEY IN yolunu göster" / "Bugün kimi takip edelim?" çipleri
    #   "MONEY IN yolu · Seçim senin" kartını açıyordu (seçimi kullanıcıya bırakan söz). Kartın alt satırı, aynı kartın açılış mesajındaki
    #   hâliyle aynı olur (isKur sabah kartı: "N seçenek · 1 dakika"); yeni metin yazılmaz. Ölçüm harf duyarsız: sina() · tek_app_olc.mjs
    y.r('ekle({kim: "r", kart: {baslik: "MONEY IN yolu", alt: yol ? yol.ad : "Seçim senin",',
        'ekle({kim: "r", kart: {baslik: "MONEY IN yolu", alt: yol ? yol.ad : `${is.yollar.filter(y => !y.kapali).length} seçenek · 1 dakika`,')
    y.r(': {baslik: "MONEY IN yolu", alt: "Seçim senin",',
        ': {baslik: "MONEY IN yolu", alt: `${ui.is.yollar.filter(y => !y.kapali).length} seçenek · 1 dakika`,')
    # (i) kararlar: yasak adlar 0, sözler birebir (tam söz /karsilastirma'da)
    y.dilim('const KARARLAR = [', '];\n', KARARLAR_ONARIM)
    return y


def govde_yamala(s, P, kampus):
    y = Yama(s)
    y.r('const {useState, useEffect, useRef, useCallback, createContext, useContext} = React;',
        'const {useState, useEffect, useRef, useCallback, useMemo, createContext, useContext} = React;')
    y.r('const YOK = "████";\n', 'const YOK = "████";\n' + P['BAS'])
    # (2) CryptoHighway tek iş: ayrı Satoshi's Keyboard işi yok (proje CH'nin Sistemler'inde)
    y.dilim('  sk: {ad: "Satoshi\'s Keyboard", harf: "S"', '  recla: {ad: "Recla"', '')
    y.r('İş seçici sol menünün en üstünde.", kisi: "Yusuf"', 'İş seçici menüde Recla\'nın hemen altında.", kisi: "Yusuf"')
    # (1) yan menü: en üstte yatay üçgen + Recla + Ara · altında iş seçici
    y.r('\n      ' + ARA + '</div>\n    <nav>', '</div>\n    <nav>')
    y.r('    <div style=${{display: "flex", alignItems: "center", gap: 6, padding: "2px 12px 12px 16px"}}>',
        '    <div className="cm-ust"><a className="cm-marka" href="/" aria-label="Recla · recla.app ana sayfa" tabIndex=${t}>' + UCGEN_YATAY + 'Recla</a>\n      ' + ARA + '</div>\n    <div className="cm-is">')
    y.r('<${Ik} ad="kitap"/>İşler<span className="say">${is.ciktilar.length}</span>', '<${Ik} ad="kitap"/>${ETIKET.ciktilar}<span className="say">${is.ciktilar.length}</span>')
    y.r('<span>Sohbetler</span><span style=${{color: "var(--kirmizi-metin)"}}>Tümü</span>', '<span>${ETIKET.aktif}</span><span style=${{color: "var(--kirmizi-metin)"}}>Tümü</span>')
    y.r('<${Ik} ad="arti"/>Yeni sohbet</button></div>', '<${Ik} ad="arti"/>${ETIKET.yeni}</button></div>')
    y.r('<span>Sohbetler</span><button style=${{color: "var(--kirmizi-metin)", minHeight: 44', '<span>${ETIKET.aktif}</span><button style=${{color: "var(--kirmizi-metin)", minHeight: 44')
    y.r('aria-label="Yeni sohbet" onClick=${() => ui.yeniSohbet("")}', 'aria-label=${ETIKET.yeni} onClick=${() => ui.yeniSohbet("")}')
    y.r(': "Yeni sohbet", onizleme: t ||', ': ETIKET.yeni, onizleme: t ||')
    y.r('return h`<${Sayfa} baslik="Sohbetler" sol=${geri', 'return h`<${Sayfa} baslik=${ETIKET.aktif} sol=${geri')
    y.r('return h`<${Sayfa} baslik="İşler" sol=', 'return h`<${Sayfa} baslik=${ETIKET.ciktilar} sol=')
    y.r('sol=${h`<${GeriDugme} etiket="İşler"/>`}', 'sol=${h`<${GeriDugme} etiket=${ETIKET.ciktilar}/>`}')
    y.r('["Sohbetler", "sohbet", "sohbetler"]', '[ETIKET.aktif, "sohbet", "sohbetler"]')
    y.r('["İşler", "kitap", "isler"]', '[ETIKET.ciktilar, "kitap", "isler"]')
    y.r('["Sohbetler", db.sohbet.filter(', '[ETIKET.aktif, db.sohbet.filter(')
    # (1) iş seçici dört yerde (ABC): menü üstü · sol alt hesap (P4'te vardı) + ana başlıktaki iş adı · Daha'nın en üstü
    y.r('h`<em>${is.ad}</em> için bugün ne yapalım?`', 'h`<button className="baslik-is" onClick=${() => ui.isSeciciAc()} aria-label=${is.ad + " · iş değiştir"}><em>${is.ad}</em><${Ik} ad="ok" s="asagi"/></button> için bugün ne yapalım?`')
    y.r('<div className="liste"><button className="satir" onClick=${() => ui.push({tur: "ayarlar"})} style=${{padding: "10px 16px"}}>',
        '<div className="liste"><button className="satir daha-is" onClick=${() => ui.isSeciciAc()} aria-label=${ui.is.ad + " · iş seçici"} style=${{padding: "10px 16px"}}>')
    y.r('<b style=${{fontSize: 20, fontWeight: 600}}>${ui.is.ad}</b>', '<b style=${{fontSize: 20, fontWeight: 600, display: "flex", alignItems: "center", gap: 4}}>${ui.is.ad}<${Ik} ad="ok" s="asagi"/></b>')
    # (2) Satoshi's Keyboard projesi seçiliyken bant: ana ekran + Onay
    y.r('>Değiştir</button></div>\n    </div>`}', '>Değiştir</button></div>\n      ' + SK_JSX + '\n    </div>`}')
    y.r('Daha › Test modu.</span></div>`}', 'Daha › Test modu.</span></div>`}\n      ' + SK_JSX)
    # (4) PB v2 yazma kutusu /app'in kendisine (kur_pb_v2.pb_uygulama ile aynı yamalar)
    kampus = {**kampus, 'kampus': [{**k, 'ust': [u for u in k['ust'] if not any(x.lower() in u.lower() for x in ('claude',))]} for k in kampus['kampus']]}  # ONARIM 1: /app'te araç adı 0 (yasak 4)
    bil = (K / 'tools/kur/pb2_app.src.js').read_text().replace('__KAMPUS__', json.dumps(kampus, ensure_ascii=False, separators=(',', ':')))
    y.r('function SesTabaka() {', bil + 'function SesTabaka() {')
    y.r('<div className="alt-sat"><button className="yuvarlak" aria-label="Ekle" onClick=${() => ui.tabakaAc(h`<${EkleTabaka}/>`, "Ekle")}><${Ik} ad="arti"/></button>',
        '<div className="alt-sat"><button className="yuvarlak" aria-label="Ekle" onClick=${() => ui.tabakaAc(h`<${BaglamTabaka}/>`, "Bağlam ekle")}><${Ik} ad="arti"/></button><${SistemHap}/>')
    y.r('<button className="gonder2" aria-label="Gönder" disabled=${!yazi.trim()} onClick=${gonder}><${Ik} ad="yukari"/></button></div>',
        '<button className="gonder2" aria-label="Gönder" disabled=${!yazi.trim()} onClick=${gonder}><${Ik} ad="yukari"/></button></div><${KaynakIz}/>')
    y.r('altKisim=${h`<div>\n      <div className="oneriler">', 'altKisim=${h`<div><${KaynakIz}/>\n      <div className="oneriler">')
    # (6) geri bildirim: mevcut /app etiketi "✚ Daha agresif" (title "Daha satışçı, karar verdirici") döner
    y.r('<button onClick=${() => onYeni("satisci")}><${Ik} ad="hiz"/>Daha satışçı</button>',
        '<button title="Daha satışçı, karar verdirici" onClick=${() => onYeni("satisci")}><${Ik} ad="hiz"/>Daha agresif</button>')
    y.r('// mesaj geri bildirimi (mevcut /app: beğen/beğenme + Yeniden · Kısalt · Daha satışçı · Somutlaştır)',
        '// mesaj geri bildirimi (mevcut /app: beğen/beğenme + Yeniden · Kısalt · Daha agresif · Somutlaştır; TEK: mevcut etiket döndü)')
    # (6) kararlar: kullanıcının sözleri önde, türetme ikinci seçenek
    y.r('["Sol menü: Recla · Sistemler · Robot · İşler · Onay", "Kullanıcı 28 Eyl 06:4x: Claude iPhone menüsünün eşlemesi (Projects→Sistemler, Code→Robot, Artifacts→İşler, Scheduled→Onay).',
        '["Sol menü: Recla · Sistemler · Robot · İşler · Onay · Aktif İşler", "Kullanıcı 28 Eyl 06:47: Claude iPhone menüsünün eşlemesi (Claude→Recla, Projects→Sistemler, Code→Robot + seçili robot, Artifacts→İşler, Scheduled→Onay) · 06:50 Recents→Aktif İşler.')
    y.r('mesaj geri bildirimi (Yeniden · Kısalt · Daha satışçı · Somutlaştır).', 'mesaj geri bildirimi (Yeniden · Kısalt · Daha agresif · Somutlaştır).')
    y.r('Recla notu + beğen/beğenme + Yeniden · Kısalt · Daha satışçı · Somutlaştır (mevcut /app reader_claud_tip).', 'Recla notu + beğen/beğenme + Yeniden · Kısalt · Daha agresif · Somutlaştır (mevcut /app reader_claud_tip).')
    y.r('["\\"Aktif İşler\\" yerine \\"Sohbetler\\"", "Menüde \\"İşler\\" (robot çıktıları) varken ikinci bir \\"İş\\" kelimesi karışıklık yapar.", "[TÜRETİLDİ] · D-C1 vGwANL5J \\"A confused customer does nothing.\\""],',
        '["\\"Aktif İşler\\" (Recents) · senin adın varsayılan", "Kullanıcı 28 Eyl 06:50: \\"Son Sohbet tabirini istemiyorum, onun yerine Aktif İşler olabilir.\\" Ders türevi adlar (ABC ders kararı §3) yalnız ikinci seçenek: /app?etiket=ders ya da Daha › Prototip › Menü adları. Türetme senin kararını ezmez.", "kullanıcı · kural 7 · ikinci seçenek [TÜRETİLDİ] D-C1 · S2-3"],')
    y.r('["Renk: iki palet yan yana", "#FF0033 ve mevcut /app paleti aynı ekranlarda. Seçim kullanıcının.", "kullanıcı · çelişki açık"],',
        '["Renk: #FF0033 varsayılan, mevcut /app yan yana", "Kullanıcı 28 Eyl 06:29: \\"rengimiz de buydu\\". Mevcut /app paleti anahtarda ikinci seçenek (kural 6).", "kullanıcı · kural 6"],')
    y.r('  ["iPhone görünümü, seri ve seviye",', KARAR_EK + '  ["iPhone görünümü, seri ve seviye",')
    y.r('Kaynak: Bilinc/orkestra/plan-anlik/20260928-APP-DERS.md ve APP-TASARIM.md.', 'Kaynak: Bilinc/orkestra/plan-anlik/20260928-APP-DERS.md, APP-TASARIM.md, 20260929-APP-ABC-SONUC.md ve 20260929-PROTOTIP-TALIMAT-ANALIZI/03-ANAYASA.md.')
    # (3) B ve C akışları · (6) akış tabakası
    y.dilim('const BECERI = [', '\n// ── akış ve renk seçici', P['BC'])
    y.dilim('function AkisTabaka({akis, palet, sec}) {', '\n// ── Prototip 4 · eksiksiz gezinme', P['AKIS'])
    # Uygulama: karşılama adımı (derin bağlantı), B/C bitişi, yeni derin anahtarlar
    y.r('[giris, setGiris] = useState(!!A.karsilama);', '[giris, setGiris] = useState(!!A.karsilama), [kzAdim, setKzAdim] = useState(0);')
    y.r('const karsilamaAc = t => { setCekmece(false); setKarsilama(t); };', 'const karsilamaAc = t => { setCekmece(false); setKzAdim(0); setKarsilama(t); };')
    y.dilim('  const bBitir = f => {', '  const ui = {git, push, pop,', P['BITIR'])
    y.r('taslak: {t: 1, sk: "onay", yol: 1}};',
        'taslak: {t: 1, sk: "onay", yol: 1},\n  aktifisler: {sk: "sohbet", v: {tur: "sohbetler"}}, sistemsec: {t: 1}, baglam: {t: 1},\n'
        '  fikir: {kz: ["b", 2]}, kuruluyor: {kz: ["b", 3]}, tarama: {kz: ["c", 1]}, anladim: {kz: ["c", 2]}, taslaklar: {kz: ["c", 3]}};')
    y.r('    if (d === "menu") setTimeout(() => setCekmece(true), 30);\n',
        '    if (d === "menu") setTimeout(() => setCekmece(true), 30);\n    if (x.kz) { setKzAdim(x.kz[1]); setKarsilama(x.kz[0]); }\n')
    y.r('ekle: () => tabakaAc(h`<${EkleTabaka}/>`, "Ekle"),',
        'ekle: () => tabakaAc(h`<${EkleTabaka}/>`, "Ekle"), sistemsec: () => tabakaAc(h`<${SistemTabaka}/>`, "████ seç"), baglam: () => tabakaAc(h`<${BaglamTabaka}/>`, "Bağlam ekle"),')
    y.r('${Kz && h`<${Kz} key=${karsilama} bitir=${karsilama === "b" ? bBitir : cBitir} kapat=${isler.length ? () => setKarsilama(null) : null}/>`}',
        '${Kz && h`<${Kz} key=${karsilama + kzAdim} adim0=${kzAdim} bitir=${karsilama === "b" ? bBitir : cBitir} kapat=${isler.length ? () => setKarsilama(null) : null} bGec=${() => { setKzAdim(0); setKarsilama("b"); }} cGec=${() => { setKzAdim(0); setKarsilama("c"); }}/>`}')
    # yan not ve Daha alt yazısı: tek prototip
    y.r('<span>Prototip 4 · Prototip 3 tabanı. Akışı ve rengi seç; telefondan açınca tam ekran çalışır.</span>',
        '<span>Tek prototip · /app\'in kendisi. Senaryo (A · B · C) ve renk burada ve üst şeritte; telefonda tam ekran.</span>')
    y.r('<li>Sol üstteki ≡ → en üstte iş seçici. Sol alttaki profil de aynı listeyi açar.</li>',
        '<li>Sol üstteki ≡ → en üstte Recla, altında iş seçici. Sol alttaki profil de aynı listeyi açar.</li>')
    y.r('<span>Recla · Prototip 4 · olgular kayıttan, adaylar örnek</span>', '<span>Olgular Recla kayıtlarından; adaylar örnek</span>')  # F1 onarım 2 (denetçi N1): "tek prototip" sözü 0
    onarim_yamala(y, P)
    # ONARIM 2 · 17:14 "Kaynak İzi diyecek ders tabiri yerine": /app'in görünen metninde "ders" terimi Kaynak izi olur (örnek müşteri
    #   metinlerindeki "deneme dersi · 4 derslik paket" kurs anlamında, dokunulmaz; kullanıcının sözünün alıntısı birebir kalır)
    for eski, yeni in DERS_YAMA:
        k = y.s.count(eski)
        if k < 1: sys.exit(f'EŞLEŞME 0: {eski[:80]!r}')
        y.s = y.s.replace(eski, yeni)
    esit_yamala(y, P)
    s82_yamala(y)
    esit7_yamala(y, P)
    uyum_yamala(y)
    isler_yamala(y)
    return y.s


# A senaryosunun iş seçicisi: yalnız CryptoHighway (kullanıcı 28 Eyl "CryptoHighway tek iş"). Öteki işletme tohumları (recla · bekirzade · susutown)
#   seçiciye girmez; zincir bağ satırı yalnız CryptoHighway'in kendi zincir sayfası. Kullanılmayan ISLER_P3 sabit listesi çıkar.
IS_BOS_SATIR = '''      : h`<div className="sonra"><${Ik} ad="yardim"/><span>Henüz bir işin yok. Var olan işini bağla ya da yeni bir iş kur; ikisi de 3 adım.</span></div>`}
'''
IS_BAG_JSX = '''    ${ui.isler.some(id => VERI[id].bag) && h`<div className="liste">${ui.isler.filter(id => VERI[id].bag).map(id => h`<a className="is-satir" key=${"bag-" + id} href=${VERI[id].bag}><span className="karo karo-bos"><${Ik} ad="site"/></span><span className="orta"><b>${VERI[id].ad} · zincir sayfası</b><small>${VERI[id].bag}</small></span><${Ik} ad="ok" s="ok"/></a>`)}</div>`}
'''


def isler_yamala(y):
    y.r('ch: {ad: "CryptoHighway", harf: "C",', 'ch: {ad: "CryptoHighway", harf: "C", bag: "/zincir/cryptohighway",')
    y.r("Yusuf: CryptoHighway (içinde Satoshi's Keyboard projesi), Recla, Bekirzade, SusuTown. İş seçici menüde Recla'nın hemen altında.",
        "Yusuf: CryptoHighway (içinde Satoshi's Keyboard projesi). İş seçici menüde Recla'nın hemen altında.")
    y.r('isler: ["ch", "recla", "bekirzade", "susutown"], aktif: "ch"', 'isler: ["ch"], aktif: "ch"')
    assert y.s.count('const ISLER_P3 = [') == 1, 'ISLER_P3'
    i = y.s.index('const ISLER_P3 = ['); j = y.s.index('\n', i) + 1
    y.s = y.s[:i] + y.s[j:]
    y.r(IS_BOS_SATIR, IS_BOS_SATIR + IS_BAG_JSX)

# ── S14-2 · korunan 4 mevcut /app ekranının canlıyla işlev eşitliği (SONUC S14 · dogrula:app-kullanici:3[10]) ──
# Canlı /app = origin/main abf058b app/index.html (sha256 293a927e, https://recla.app/app ile aynı). Ölçüm: tools/kur/tek_app_esit.mjs
# (aynı tıklama dizisi iki tarafta, 375 ve 1280). DERS_YAMA'dan sonra koşar: canlının metinleri birebir kalır.
def esit_yamala(y, P):
    # veri + yardımcılar (canlı robotlar, remix yönergeleri, kurallar paneli)
    y.r('const ROBOT_SIRA = ["marketing", "automation", "business"];\n', 'const ROBOT_SIRA = ["marketing", "automation", "business"];\n' + P['ESIT'] + P['ESIT2'] + P['ESIT3'])  # ESIT2: S14-2 deneme 2 (esit2_yamala) · ESIT3: deneme 3 (esit3_yamala)
    # (1) karşılama › Başlangıç adımları: canlının üç adımı, sırası ve işi (app/index.html:12382-12462)
    #     İlk müşteri adaylarını bul → "<icp> segmentinde 10 yeni lead ara" (icp yoksa "Yeni lead ara") gider · İlk taslağı hazırla ve onayla →
    #     "En sıcak 5 lead'e email taslağı çıkar, onaya bırak." gider · Gmail'i bağla → canlıda Google izin akışı, prototipte Araçlar (hesap yok)
    y.r('const adimlar = [["MONEY IN yolunu seç", !!is.yol, () => ui.paraAc()], ["İlk taslağı onayla", !!g && g.onay >= 1, () => ui.git("onay")], ["Göndermek için Gmail\'i bağla", false, () => ui.acSayfa({tur: "araclar"})]];',
        'const adimlar = [["İlk müşteri adaylarını bul", (db.musteri || []).length > 0, () => ui.yeniSohbet(icpKisa(is) ? `${icpKisa(is)} segmentinde 10 yeni lead ara` : "Yeni lead ara")], ["İlk taslağı hazırla ve onayla", !!g && g.onay >= 1, () => ui.yeniSohbet("En sıcak 5 lead\'e email taslağı çıkar, onaya bırak.")], ["Göndermek için Gmail\'i bağla", false, () => ui.acSayfa({tur: "araclar"})]];')
    #     yazma kutusu › Temizle (canlı composerClear :17014-17030): yazı varken görünür, basınca kutu boşalır
    y.r('onKeyDown=${e => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); gonder(); } }}></textarea>',
        'onKeyDown=${e => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); gonder(); } }}></textarea>'
        '${yazi && h`<button className="temizle" aria-label="Temizle" onClick=${() => { setYazi(""); if (ta.current) { ta.current.style.height = "auto"; ta.current.focus(); } }}><${Ik} ad="x"/></button>`}')
    # (2) mesaj geri bildirimi: canlı remix çubuğu; yönerge kullanıcı balonu olur, robot yeniden yazar
    y.dilim('function GeriBildirim({metin, onYeni, sade}) {', '\n// ── DAHA ──', P['ESIT_GB'])
    y.r('const yenidenYaz = async (metin, mod) => { haptik(6); await dusun(900, "calisiyor"); ekle({kim: "r", metin: DONUSUM[mod](metin)}); };',
        'const yenidenYaz = async (metin, mod, yon) => { haptik(6); if (yon) ekle({kim: "s", metin: yon}); await dusun(900, "calisiyor"); ekle({kim: "r", metin: DONUSUM[mod](metin)}); };')
    y.r('onYeni=${mod => yenidenYaz(m.metin, mod)}', 'onYeni=${(mod, yon) => yenidenYaz(m.metin, mod, yon)}')
    #     robot adımı ve lead istemi gelince (canlıda robotun motoru cevaplar): anahtar kelime dalları yerine tek, dürüst cevap
    y.r('  const cevapla = async metin => {\n    const t = katla(metin);\n',
        '  const cevapla = async metin => {\n    const t = katla(metin);\n'
        '    if (/^Lead: "/.test(metin) || t.includes("motorunu calistir")) { await dusun(900, "calisiyor"); ekle({kim: "r", metin: "Aldım, çalıştırıyorum. Taslak çıkarsa Onay\'a koyarım; sen bakmadan hiçbir şey gitmez. Prototipte bu cevap örnek: gerçek sürümde robotun motoru yazar."}); return; }\n')
    # (3) robot kartı: Adımlar / Kurallar · adım komutu robota gider
    y.dilim('function RobotTabaka({anahtar}) {', '\nconst OPERASYON = [', P['ESIT_RB'])
    # (4) müşteri detayı: durum üst satırda, kazanıldıysa satış tutarı (canlı :7021-7024 · :7239-7249)
    y.r('  const m = data && data.find(x => x.id === id); if (!m) return null;\n  return h`<${Sayfa} baslik=${m.ad} kucuk=${true} sol=${h`<${GeriDugme} etiket="Müşteriler"/>`}>',
        '  const m = data && data.find(x => x.id === id); const q = useQueryClient();\n'
        '  if (!m) return null;\n  const d = m.durum || ilkDurum(m), satis = m.satis == null ? null : m.satis;\n'
        '  const kaydet = alan => { const x = (db.musteri || []).find(y => y.id === m.id); if (x) Object.assign(x, alan); q.setQueryData(["musteri"], o => (o || []).map(y => y.id === m.id ? {...y, ...alan} : y)); };\n'
        '  const setDur = k => kaydet({durum: k, asama: DURUM_ASAMA[k] == null ? m.asama : DURUM_ASAMA[k]}), setSatis = n => kaydet({satis: n});\n'
        '  const tutarDuzenle = () => { const v = window.prompt("Yeni satış tutarı (TL, boş geç → kaldır):", satis != null ? String(satis) : ""); if (v === null) return; const n = tlOku(v); setSatis(n); ui.bildir(n ? `Tutar: ${n.toLocaleString("tr-TR")} TL` : "Tutar kaldırıldı", {yesil: true}); };\n'
        '  return h`<${Sayfa} baslik=${m.ad} kucuk=${true} sol=${h`<${GeriDugme} etiket="Müşteriler"/>`}>')
    y.r('<h2>${m.ad}</h2><span>${m.tur} · ${m.ilce}${m.sicak ? " · sıcak aday" : ""}</span></div>',
        '<h2>${m.ad}</h2><span className="lead-meta">${LEAD_ETIKET[d]} · ${m.tur} · ${m.ilce}${m.sicak ? " · sıcak aday" : ""}</span>'
        '${d === "kazanildi" && satis ? h`<span className="satis-satir">Satış: <b>${satis.toLocaleString("tr-TR")} TL</b> <button className="satis-duzenle" onClick=${tutarDuzenle}>düzenle</button></span>` : null}</div>')
    esit2_yamala(y)
    esit3_yamala(y)
    esit4_yamala(y, P)
    esit5_yamala(y, P)
    esit6_yamala(y, P)


# ── S14-2 deneme 2 (şef 99c107ce · 30 Eyl) · doğrulayıcının bulduğu ölçülmemiş ve gerekçesiz canlı işlevler ──
# Kaynak: plan-anlik SONUC S14 ████ "yan yana işlev eşitliği" · dogrula:app-kullanici:3[10] · doğrulayıcı betikleri esit_bagimsiz.mjs · probe_e1b.mjs.
# (1) ana ekran açılınca yazma kutusunda ilk arama komutu (canlı rcIlkAramayiKur :3843-3866): kutu boşsa kurulur, gönderilmez.
# (2) karşılama canlı sırasıyla: test modu bandı → Başlangıç adımları → Durum (Mail · AI · Test → Ayarlar) → Şunu dene (4 çip kutuyu doldurur).
#     P'nin kendi parçaları (sistem · robot · MONEY IN kartı · Aktif İşler) onların altında.
# (3) müşteri durumu işin kaydında (esit_yamala MusteriDetay): liste satırında durum; detayda Durum ve Recla'ya sor başlığın hemen altında (canlı sırası :7020-7075).
# (4) Ayarlar'da Mail satırı (canlıda Durum › Mail çipi Ayarlar'ı açar, mail kanalı orada): P'de Gmail bağlantısı Araçlar'da.
# (5) CryptoHighway'in "ne satıyor" alanı: C akışının "Ne satıyorsun" satırındaki kayıtlı cümlenin başı (cryptohighway.md:4, "gerçek"); kime ve şehir yok.
def esit2_yamala(y):
    y.r('ch: {ad: "CryptoHighway", harf: "C", renk: "#0066CC", tur: "Oyun + Satoshi\'s Keyboard",',
        'ch: {ad: "CryptoHighway", harf: "C", renk: "#0066CC", tur: "Oyun + Satoshi\'s Keyboard", teklif: "App Store strateji oyunu", teklifKaynak: "cryptohighway.md:4 (C akışı · Ne satıyorsun)",')
    # (1) ilk arama komutu: iş değişince yeniden kurulur; kullanıcının yazdığına dokunulmaz (kutudaki metin son komut değilse).
    #     Dokunulmamış komut kutuda tek satır (satır kırmadan, sağı kesik) durur; dokununca satır kırar ve büyür. Sebep: P'de üstte prototip şeridi +
    #     Recla Beyni bandı + renk anahtarı (375'te 227 px) var; komutla iki satıra büyüyen kutu karşılama cümlesinin son satırını örtüyordu
    #     (375×812, ölçüldü). Şunu dene çipi kutuyu doldurunca büyür ve odaklar (canlı :12829).
    #     Bağımsız denetim 1 Eki bulgu 3: kutu dolu açılınca komut ipucu sanılıyor, ortasına dokunup yazınca "App Store strateji oyKadıköy'deki…" gibi
    #     karışık mesaj gidiyordu. Kutu BOŞ açılır (yer tutucu ipucu, gerçek metin değil); ilk arama komutu kutuya yazılmaz. Canlı rcIlkAramayiKur kutuyu
    #     doldurur: fark tek_app_esit E1.0 / E1.s gerekçesinde (canlı kusuru).
    y.r('  const [yazi, setYazi] = useState(""); const ta = useRef();\n',
        '  const [yazi, setYazi] = useState(""); const ta = useRef(); const ilkRef = useRef("");\n'
        '  const boyla = odak => setTimeout(() => { const e = ta.current; if (!e) return; e.style.height = "auto"; e.style.height = Math.min(120, e.scrollHeight) + "px"; if (odak) { try { e.focus({preventScroll: true}); e.setSelectionRange(e.value.length, e.value.length); } catch (x) {} } }, 0);\n'
        '  useEffect(() => { if (ui.komut) return; setYazi(v => v === ilkRef.current ? "" : v); ilkRef.current = ""; if (ta.current) ta.current.style.height = ""; }, [ui.aktifIs]);\n'
        '  const doldur = t => { setYazi(t); boyla(true); };\n')
    y.r('      <textarea ref=${ta} rows="1" value=${yazi} aria-label="Mesaj" ',
        '      <textarea ref=${ta} rows="1" value=${yazi} aria-label="Mesaj" className=${yazi && yazi === ilkRef.current ? "ilk" : null} onFocus=${() => boyla(false)} onBlur=${() => { if (ta.current && yazi === ilkRef.current) ta.current.style.height = ""; }} ')
    # (2) Başlangıç adımları eski yerinden (MONEY IN kartının altı) karşılamanın hemen altına; test bandı · Durum · Şunu dene ile
    bas = '      <div className="baslangic"><div className="baslangic-ust">'
    son = '      <div className="grup"><div className="grup-bas" style=${{alignItems: "center"}}><span>${ETIKET.aktif}</span>'
    assert y.s.count(bas) == 1 and y.s.count(son) == 1, (y.s.count(bas), y.s.count(son))
    i = y.s.index(bas); j = y.s.index(son, i); blok = y.s[i:j]
    assert blok.endswith('</div></div>\n') and blok.count('className="gorev') == 1, blok[-80:]
    y.s = y.s[:i] + y.s[j:]
    ust = ('    ${!bos && h`<div className="icerik kd-ust">\n'
           '      ${ui.ayar.test && h`<div className="bant"><${Ik} ad="kalkan"/><span><b>Test modu açık.</b> Onayladıkların gerçek alıcıya gitmez. Daha › Test modu.</span></div>`}\n'
           + blok +
           '      <${KarsilaDurum}/>\n      <${SunuDene} doldur=${doldur}/></div>`}\n')
    y.r('    ${!bos && h`<div style=${{display: "flex", flexDirection: "column", gap: 10, padding: "10px 0 6px"}}>',
        ust + '    ${!bos && h`<div style=${{display: "flex", flexDirection: "column", gap: 10, padding: "10px 0 6px"}}>')
    # (3) liste satırı: durum canlıdaki gibi satırın alt yazısında (canlı .rc-cust__meta :6506 "durum · ilçe · iletişim"); YENİ etiketi durum seçilince kalkar
    y.r('<span className="alt">${m.tur} · ${m.ilce}</span>', '<span className="alt">${LEAD_ETIKET[m.durum || ilkDurum(m)]} · ${m.tur} · ${m.ilce}</span>')
    y.r('${m.yeni && h`<span className="etiket-c olumlu">YENİ</span>`}', '${m.yeni && !m.durum && h`<span className="etiket-c olumlu">YENİ</span>`}')
    #     detay: Durum + Recla'ya sor + Mesajlaşma başlığın hemen altında (açılışta seçili durum ekranda)
    y.r('      <${MusteriCanli} m=${m} dur=${d} setDur=${setDur} setSatis=${setSatis}/>\n', '')
    y.r('      <div className="hizli">\n', '      <${MusteriCanli} m=${m} dur=${d} setDur=${setDur} setSatis=${setSatis}/>\n      <div className="hizli">\n')
    # (4) Ayarlar › Kanallar › Mail → Araçlar · karşılamadan açılınca geri düğmesi "Recla" (Daha'dan açılınca "Daha")
    y.r('if (v.tur === "ayarlar") return h`<${AyarlarSayfa}/>`;', 'if (v.tur === "ayarlar") return h`<${AyarlarSayfa} geri=${v.geri}/>`;')
    y.r('function AyarlarSayfa() {', 'function AyarlarSayfa({geri}) {')
    y.r('return h`<${Sayfa} baslik="Ayarlar" sol=${h`<${GeriDugme} etiket="Daha"/>`}>', 'return h`<${Sayfa} baslik="Ayarlar" sol=${h`<${GeriDugme} etiket=${geri || "Daha"}/>`}>')
    y.r('</div><div className="grup-alt">Prototip: hesap bilgisi gösterilmez.</div></div>\n',
        '</div><div className="grup-alt">Prototip: hesap bilgisi gösterilmez.</div></div>\n'
        '      <div className="grup"><div className="grup-bas"><span>Kanallar</span></div><div className="liste">\n'
        '        <button className="satir" onClick=${() => ui.acSayfa({tur: "araclar"})}><span className="orta"><span>Mail</span><span className="alt">${aracBagli("Gmail") ? "Gmail bağlı" : "Gmail bağlı değil · Araçlar\'da bağla"}</span></span><${Ik} ad="ok" s="ok"/></button></div></div>\n')


# ── S14-2 deneme 3 (şef 99c107ce · 30 Eyl · kurtarma) · müşteri detayındaki öteki canlı işlevler (S14 "mevcuttakileri de koru", 28 Eyl 06:35) ──
# Kaynak: canlı renderLeadDetail (origin/main abf058b app/index.html :7020-7118 · :7227-7263 · :7358-7411). Deneme 1'in düzelticisi bunları "ölçülmedi" diye
# bırakmıştı; tek_app_esit.mjs envanter kapısı (E0.E4) canlıdaki her düğmeyi ölçülen bir adıma ya da yazılı gerekçeye bağlar.
# (a) başlık satırında "score N ✎" (skor düzenle) · (b) hızlı satırda Harita (4 sütun) · (c) Mesajlaşma altında "Recla ilk mesajı atsın" + "Bu lead'i sil"
# (d) Not grubu (yer tutucu, kayıt ve bildirim canlıdaki gibi). Veri işin kaydında (db.musteri); P veritabanına bağlı değil.
def esit3_yamala(y):
    y.r('  const tutarDuzenle = () => {',
        '  const skorDuzenle = () => { const v = window.prompt("Skor (0-100):", m.skor != null ? String(m.skor) : ""); if (v === null) return; const n = skorOku(v); if (n == null) { ui.bildir("Sayı değil."); return; } kaydet({skor: n}); ui.bildir(`Skor: ${n}`, {yesil: true}); };\n'
        '  const tutarDuzenle = () => {')
    y.r('${m.ilce}${m.sicak ? " · sıcak aday" : ""}</span>${d === "kazanildi" && satis',
        '${m.ilce}${m.sicak ? " · sıcak aday" : ""} · <button className="skor-duzenle" title="Skoru düzenle" onClick=${skorDuzenle}>score ${m.skor != null ? m.skor : 0} ✎</button></span>${d === "kazanildi" && satis')
    y.r('      <${MusteriCanli} m=${m} dur=${d} setDur=${setDur} setSatis=${setSatis}/>\n      <div className="hizli">\n',
        '      <${MusteriCanli} m=${m} dur=${d} setDur=${setDur} setSatis=${setSatis} kaydet=${kaydet}/>\n      <div className="hizli dort">\n')
    y.r('<${Ik} ad="takvim"/>Randevu</button>\n',
        '<${Ik} ad="takvim"/>Randevu</button>\n        <a href=${haritaAdres(m)} target="_blank" rel="noopener"><${Ik} ad="harita"/>Harita</a>\n')
    y.r('function MusteriCanli({m, dur, setDur, setSatis}) {', 'function MusteriCanli({m, dur, setDur, setSatis, kaydet}) {')
    y.r('<${Ik} ad="mesaj"/>Mesajlaşmayı aç</button></div>\n  <//>`;',
        '<${Ik} ad="mesaj"/>Mesajlaşmayı aç</button>\n      <${LeadEylem} m=${m}/></div>\n    <${LeadNot} key=${m.id} m=${m} kaydet=${kaydet}/>\n  <//>`;')


# ── S14-2 deneme 4 (şef 99c107ce · 30 Eyl · tur 1/2) · kurtarma doğrulayıcılarının bulguları (dogrula:S14-2:k:1 · k:2) ──
# Kaynak: canlı origin/main app/index.html (sha256 293a927e = https://recla.app/app). Parçalar tek_app.src.js ESIT4'te (gerekçeleri orada).
# (1) karşılama, müşterisi olan kullanıcıda: Gmail kapısı Başlangıç adımlarından önce; son 24 saat · son 7 gün · huni · sıcak müşteriler / boş durum Durum'dan sonra.
# (2) Onay taslağı müşteriye bağlı (musteri · paket · oluşma zamanı); aramadan eklenen adaylar da oluşma zamanıyla.
# (3) müşteri detayı: Mesajlaşma = müşterinin mesajları (LeadThread) · ilk mesaj / cevap önersin mesajlara göre · Mesaj ekle (elle) · kazanıldı → kapanış · × ana ekran.
# (4) Recla notu: Aktar + yenile (canlı tavsiye yuvası); eski MusteriNot çıkar, ESIT4'teki gelir.
def esit4_yamala(y, P):
    y.dilim('function MusteriNot({m}) {', '\n// ── karşılama: ortak kabuk', '')
    y.r('function LeadNot({m, kaydet}) {', P['ESIT4'] + 'function LeadNot({m, kaydet}) {')
    # (2) veri
    y.r('sicak: i === 0, sonraki: "İlk mesaj taslağı Onay\'da", sohbet: "k1", not, kanal, yeni: true}));',
        'sicak: i === 0, sonraki: "İlk mesaj taslağı Onay\'da", sohbet: "k1", not, kanal, yeni: true, olusma: t}));')
    y.r('const onay = musteri.map((m, i) => ({id: "o" + t + i, kime: m.ad, kanal: m.kanal, saat: "şimdi", konu: yol.ad, metin,',
        'const onay = musteri.map((m, i) => ({id: "o" + t + i, kime: m.ad, musteri: m.id, paket: "p" + t, olusma: t, kanal: m.kanal, saat: "şimdi", konu: yol.ad, metin,')
    y.r('sonraki: "İlk mesajı yazmamı iste", sohbet: id, not: `${ui.is.ad} için aramada çıktı. Prototip: gerçek kurum değil.`})));',
        'sonraki: "İlk mesajı yazmamı iste", sohbet: id, not: `${ui.is.ad} için aramada çıktı. Prototip: gerçek kurum değil.`, olusma: Date.now()})));')
    # gezinme: ana ekran (× ile) · sıcak müşteriden detaya
    y.r('  const ui = {git, push, pop, tabakaAc,',
        '  const ui = {git, push, pop, anaEkran: () => { setYigin(y => ({...y, sohbet: [], musteri: []})); setSekme("sohbet"); },\n'
        '    musteriListe: () => { setYigin(y => ({...y, musteri: []})); setSekme("musteri"); },\n'
        '    kayit: () => JSON.parse(JSON.stringify({musteri: (db.musteri || []).map(m => ({...m, pdurum: m.durum || ilkDurum(m)})), onay: db.onay || []})), tabakaAc,')  # ölçüm (tek_app_esit.mjs pVeri): P kaydının kopyası, salt okuma
    # (1) karşılama
    y.r('      <div className="baslangic"><div className="baslangic-ust">', '      <${KarsilaMailKapi}/>\n      <div className="baslangic"><div className="baslangic-ust">')
    y.r('      <${KarsilaDurum}/>\n', '      <${KarsilaDurum}/>\n      <${KarsilaOzet}/>\n')
    # (3) müşteri detayı
    y.r('return h`<${Sayfa} baslik=${m.ad} kucuk=${true} sol=${h`<${GeriDugme} etiket="Müşteriler"/>`}>',
        'return h`<${Sayfa} baslik=${m.ad} kucuk=${true} sol=${h`<${GeriDugme} etiket="Müşteriler"/>`} sag=${h`<button className="nav-dugme" aria-label="Kapat" onClick=${() => ui.anaEkran()}><${Ik} ad="x"/></button>`}>')
    y.r('  const msj = (db.mesaj[m.sohbet] || []).filter(x => x.metin).slice(-3);\n', '  const msj = leadMesaj(m);\n')
    y.dilim('      ${msj.length ? h`<div className="liste">', '      <button className="dg sade tam" style=${{marginTop: 8}} onClick=${() => ui.push({tur: "konusma", id: m.sohbet})}><${Ik} ad="mesaj"/>Mesajlaşmayı aç</button>',
            '      <${LeadThread} m=${m} dur=${dur} kaydet=${kaydet} msj=${msj}/>\n')
    y.r('<${LeadEylem} m=${m}/>', '<${LeadEylem} m=${m} msj=${msj}/>')
    y.r('    <${LeadNot} key=${m.id} m=${m} kaydet=${kaydet}/>\n', '    <${LeadNot} key=${m.id} m=${m} kaydet=${kaydet}/>\n    <${LeadMesajEkle} key=${"e" + m.id} m=${m} dur=${dur} kaydet=${kaydet}/>\n')
    y.r('    setDur(k); if (tl) setSatis(tl);\n', '    setDur(k); if (tl) setSatis(tl);\n    if (k === "kazanildi") { const o = leadMesaj(m).filter(x => x.yon === "out").pop(); if (o) kaydet({kapanis: o.id}); }\n')
    # (5) deneme 4b · envanter kapısının müşterili hâllerde bulduğu canlı öğeler: üst çubuk zili (cevap bekleyenler → Müşteriler, süzgeçli) · toplu onay
    y.r('sag=${h`<button className="nav-dugme" aria-label=${ETIKET.yeni} onClick=${() => ui.yeniSohbet("")}><${Ik} ad="yaz"/></button>`} kucuk=${true}\n'
        '    altKisim=${h`<div className="ana-yazim" style=${{paddingBottom: "calc(58px + var(--ga))"}}><div className="kutu">',
        'sag=${h`<${React.Fragment}><${KarsilaZil}/><button className="nav-dugme" aria-label=${ETIKET.yeni} onClick=${() => ui.yeniSohbet("")}><${Ik} ad="yaz"/></button><//>`} kucuk=${true}\n'
        '    altKisim=${h`<div className="ana-yazim" style=${{paddingBottom: "calc(58px + var(--ga))"}}><div className="kutu">')
    y.r(' taslak bekliyor</span>`}\n', ' taslak bekliyor</span>`}\n      ${!bos && h`<${KarsilaToplu}/>`}\n')  # karşılama cümlesinin altında, akışta (cümleyi örtmez)
    y.r('  const [f, setF] = useState("hepsi"), [ara, setAra] = useState(""), [odak, setO] = useState(false);\n',
        '  const [f, setF] = useState("hepsi"), [ara, setAra] = useState(""), [odak, setO] = useState(false);\n'
        '  useEffect(() => { if (MUSTERI_SUZ.k) { setF(MUSTERI_SUZ.k); MUSTERI_SUZ.k = null; } });\n')
    y.r('(f === "hepsi" || (f === "sicak" ? m.sicak : m.asama > 0 && m.asama < 4))', '(f === "hepsi" || (f === "cevap" ? P_DURUM(m) === "cevap" : f === "sicak" ? m.sicak : m.asama > 0 && m.asama < 4))')
    y.r('takip: d.filter(m => m.asama > 0 && m.asama < 4).length});', 'takip: d.filter(m => m.asama > 0 && m.asama < 4).length, cevap: d.filter(m => P_DURUM(m) === "cevap").length});')
    y.r('secenekler=${[["hepsi", "Hepsi", s.hepsi], ["sicak", "Sıcak", s.sicak], ["takip", "Takipte", s.takip]]}',
        'secenekler=${[["hepsi", "Hepsi", s.hepsi], ["sicak", "Sıcak", s.sicak], ["takip", "Takipte", s.takip], ...(s.cevap || f === "cevap" ? [["cevap", "Cevap", s.cevap]] : [])]}')


# ── S14-2 tur 2 · deneme 2 (şef 99c107ce · 30 Eyl) · doğrulayıcının bulguları: takip uyarısı · satış bilgisi formu ──
# Kaynak: canlı origin/main app/index.html (sha256 293a927e = https://recla.app/app). Parçalar tek_app.src.js ESIT5'te (gerekçeleri orada).
# (1) satış bilgisi formu: yazma niyetli her istemde (yeni sohbet · sohbette gönder · geri bildirim yönergesi), ilk alan boşken; kaydedince tutulan istemle devam.
# (2) takip uyarısı: karşılamada sıcak müşteri / boş durum satırından sonra, "Şunu dene"den önce (canlı sıra: hotLeads · followupAlert · team · Şunu dene).
# (3) müşteri kaydı her değişimde `guncel` zamanı alır (canlı leads.updated_at); takip uyarısı 3+ gün bunu sayar.
# (4) alt tabaka kapanırken yenisi açılırsa (robot kartı → form) geciken kapanış yeni tabakayı silmez.
def esit5_yamala(y, P):
    y.r('function LeadNot({m, kaydet}) {', P['ESIT5'] + 'function LeadNot({m, kaydet}) {')
    # (4)
    y.r('  const tabakaAc = (icerik, baslik) => { setTabaka({icerik, baslik}); requestAnimationFrame(() => requestAnimationFrame(() => setTA(true))); };\n'
        '  const tabakaKapat = () => { setTA(false); setTimeout(() => setTabaka(null), 450); };\n',
        '  const tabakaNo = useRef(0);\n'
        '  const tabakaAc = (icerik, baslik) => { tabakaNo.current++; setTabaka({icerik, baslik}); requestAnimationFrame(() => requestAnimationFrame(() => setTA(true))); };\n'
        '  const tabakaKapat = () => { const n = tabakaNo.current; setTA(false); setTimeout(() => { if (tabakaNo.current === n) setTabaka(null); }, 450); };\n')
    # (1)
    y.r('  const yeniSohbet = t => {\n',
        '  // satış bilgisi kapısı (canlı :16489-16499): form açıldıysa true döner; devam, kayıttan sonra çağrılır\n'
        '  const dnaKapi = (metin, devam) => { const is = VERI[aktifIs]; if (!yazmaNiyeti(metin) || !satisDnaBos(is)) { devam(); return false; }\n'
        '    tabakaAc(h`<${SatisDnaTabaka} key=${"dna" + Date.now()} is=${is} devam=${devam}/>`, DNA_BASLIK); return true; };\n'
        '  const yeniSohbet = t => { if (t) dnaKapi(t, () => yeniSohbet0(t)); else yeniSohbet0(t); };\n'
        '  const yeniSohbet0 = t => {\n')
    y.r('    komut, komutYaz, komutTemizle: () => setKomut(null), yeniSohbet,', '    komut, komutYaz, komutTemizle: () => setKomut(null), yeniSohbet, dnaKapi,')
    y.r('  const yenidenYaz = async (metin, mod, yon) => { haptik(6); if (yon) ekle({kim: "s", metin: yon}); await dusun(900, "calisiyor"); ekle({kim: "r", metin: DONUSUM[mod](metin)}); };',
        '  const yenidenYaz0 = async (metin, mod, yon) => { haptik(6); if (yon) ekle({kim: "s", metin: yon}); await dusun(900, "calisiyor"); ekle({kim: "r", metin: DONUSUM[mod](metin)}); };\n'
        '  const yenidenYaz = (metin, mod, yon) => { ui.dnaKapi(yon || "", () => yenidenYaz0(metin, mod, yon)); };')
    y.r('  const gonder = metin => { if (!metin.trim() || yaziyor) return; haptik(6); ekle({kim: "s", metin: metin.trim()}); setYazi(""); if (taRef.current) taRef.current.style.height = "auto"; cevapla(metin); };',
        '  const gonder0 = metin => { haptik(6); ekle({kim: "s", metin: metin.trim()}); setYazi(""); if (taRef.current) taRef.current.style.height = "auto"; cevapla(metin); };\n'
        '  const gonder = metin => { if (!metin.trim() || yaziyor) return; if (ui.dnaKapi(metin, () => gonder0(metin))) { setYazi(""); if (taRef.current) taRef.current.style.height = "auto"; } };')
    # (2)
    y.r('      <${KarsilaOzet}/>\n', '      <${KarsilaOzet}/>\n      <${KarsilaTakip}/>\n')
    # (3)
    y.r('  const kaydet = alan => { const x = (db.musteri || []).find(y => y.id === m.id); if (x) Object.assign(x, alan); q.setQueryData(["musteri"], o => (o || []).map(y => y.id === m.id ? {...y, ...alan} : y)); };',
        '  const kaydet = alan0 => { const alan = {...alan0, guncel: Date.now()}; const x = (db.musteri || []).find(y => y.id === m.id); if (x) Object.assign(x, alan); q.setQueryData(["musteri"], o => (o || []).map(y => y.id === m.id ? {...y, ...alan} : y)); };')
    # ölçüm (tek_app_esit.mjs pVeri): işin satış bilgisi ve sistemleri de kayıt kopyasında
    y.r('onay: db.onay || []})), tabakaAc,',
        'onay: db.onay || [], is: {satisBilgi: VERI[aktifIs].satisBilgi || null, sistemler: VERI[aktifIs].sistemler || [], sistem, gunHedef: db.gun.hedef}})), tabakaAc,')


# ── S14-2 tur 3 (prototip robotu · 1 Eki) · doğrulayıcı 1: robot mesajında proaktif düğme kartı + soru listesi (parça ESIT6, gerekçeleri orada) ──
# (1) her robot metin mesajının altında RobotEk (soru listesi → düğme kartı), geri bildirim çubuğundan önce (canlı sıra: içerik → liste → kart → remix)
# (2) kullanıcı gönderince en yeni bekleyen soru listesi ilerler (canlı advanceLatestTasklist; düğmenin doldurduğu istem de aynı yoldan)
# (3) ölçüm kancası window.__olcumCevap (tek_app_esit.mjs E2X): bir sonraki robot cevabının metni; canlı kopyada aynı metin SSE ile gelir. Kullanıcı yüzeyi yok.
def esit6_yamala(y, P):
    y.r('function LeadNot({m, kaydet}) {', P['ESIT6'] + 'function LeadNot({m, kaydet}) {')
    y.r('<div className="balon">${m.metin}</div></div>\n              ${m.kim === "r" && ((liste[i + 1] || {}).kim',
        '${m.kim === "r" ? h`<div className="balon md" onClick=${mdKodKopyala} dangerouslySetInnerHTML=${{__html: mdHtml(m.metin)}}></div>` : h`<div className="balon">${m.metin}</div>`}</div>\n              ${m.kim === "r" && h`<${RobotEk} m=${m} gonder=${gonder}/>`}\n              ${m.kim === "r" && ((liste[i + 1] || {}).kim')  # tur 3 · A: robot balonu canlıdaki gibi markdown
    y.r('  const gonder0 = metin => { haptik(6); ekle({kim: "s", metin: metin.trim()});',
        '  const gonder0 = metin => { haptik(6); soruIlerlet(liste); ekle({kim: "s", metin: metin.trim()});')
    # tur 3 · doğrulayıcı B: canlıda geri bildirim istemi (Kısalt · Daha agresif · Somutlaştır · Yeniden) formu gönderir → liste ilerler (:15349-15352 → :16530)
    y.r('  const yenidenYaz0 = async (metin, mod, yon) => { haptik(6);', '  const yenidenYaz0 = async (metin, mod, yon) => { haptik(6); soruIlerlet(liste);')
    y.r('  const cevapla = async metin => {\n    const t = katla(metin);\n',
        '  const cevapla = async metin => {\n    if (window.__olcumCevap) { const x = window.__olcumCevap; window.__olcumCevap = null; await dusun(900); ekle({kim: "r", metin: x}); return; }  // ölçüm kancası (E2X)\n    const t = katla(metin);\n')


# ── S14-2 tur 5 (prototip robotu · 1 Eki · fiş 20261001-1745) · tur 4 doğrulayıcı A+B: robot çalışırken (parça ESIT7, canlı satırları orada) ──
# (1) her robot işi isCalis içinde: ilerleme paneli (dusun = thinking_start; "ariyor"/araçlı adım = tool_use_start → tool_result) · İptal · cevap metni akar
# (2) meşgulken gönderilen her mesaj (yazma kutusu · öneri · düğme kartı · geri bildirim istemi · iki yazma kutusu) kuyruğa; bitişte kuyruk notu
# (3) ↓ Yeni mesaj · / komutları · @ müşteri · ↑ ↓ geçmiş iki yazma kutusunda (canlıda tek yazma kutusu)
def esit7_yamala(y, P):
    y.r('function LeadNot({m, kaydet}) {', P['ESIT7'] + 'function LeadNot({m, kaydet}) {')
    # Konuşma
    y.r('  const kref = useRef(), taRef = useRef();\n',
        '  const kref = useRef(), taRef = useRef();\n  const is7 = useIs(); const yk = useYazimEk(yazi, setYazi, taRef); const [asagi, setAsagi] = useState(false); const ipucu = useIpucu(yazi);\n'
        '  const goster = m => { (db.mesaj[id] ||= []).push(m); setEk(e => [...e, m]); };\n'
        '  const cikis = {robot: t => goster({kim: "r", metin: t}), not: () => goster({kim: "n", not: "kuyruk", n: IS.kuyruk.length, id: "kn" + Date.now()})};  // not akışta kalır (canlı stream.appendChild)\n'
        '  useEffect(() => { const el = kref.current && kref.current.querySelector(".kaydir"); if (!el) return; const yakin = () => el.scrollHeight - el.scrollTop - el.clientHeight < 80;\n'
        '    IS.yakin[id] = yakin; IS.kaydir[id] = y => { if (y) { el.scrollTop = el.scrollHeight; setAsagi(false); } else setAsagi(true); };  // canlı rcSoftScrollDown :15196\n'
        '    const f = () => { if (yakin()) setAsagi(false); }; el.addEventListener("scroll", f); return () => { el.removeEventListener("scroll", f); delete IS.kaydir[id]; delete IS.yakin[id]; }; }, [id]);\n')
    y.r('  useEffect(() => { const el = kref.current && kref.current.querySelector(".kaydir"); if (el) requestAnimationFrame(() => el.scrollTo({top: el.scrollHeight, behavior: azHareket ? "auto" : "smooth"})); }, [data, ek.length, yaziyor]);',
        '  const zorOnce = useRef({n: -1, y: false, p: 0, g: 0});  // canlı: yeni balon (appendBubble :15359) · panel açılışı (:15755) · araç satırı (_addTask :15830) en alta indirir; panel kapanışı indirmez\n'
        '  useEffect(() => { const el = kref.current && kref.current.querySelector(".kaydir"); const o = zorOnce.current, pl = is7.paneller.filter(p => p.sohbet === id);\n'
        '    const n = liste.length, pn = pl.length, gn = pl.reduce((s, p) => s + p.gorev.length, 0); const zorla = liste.some(m => !m.gun) && (n !== o.n || (yaziyor && !o.y) || pn > o.p || gn > o.g); zorOnce.current = {n, y: yaziyor, p: pn, g: gn};  // boş akışta (yalnız başlangıç kartı) kaydırma yok: kart baştan görünür (canlı :5255 akış başı)\n'
        '    if (el && zorla) requestAnimationFrame(() => el.scrollTo({top: el.scrollHeight, behavior: azHareket || IS.mesgul ? "auto" : "smooth"})); });')
    y.r('  const ekle = m => { (db.mesaj[id] ||= []).push(m); setEk(e => [...e, m]); };\n',
        '  const ekle = m => { const a = IS.aktif; if (!a || a.sohbet !== id) { goster(m); return; }  // iş sürerken sırayla: metin akar, sonra sıradaki\n'
        '    a.zincir = a.zincir.then(async () => { if (a.iptal) return; goster(m); if (m.kim === "r" && m.metin) await metinAkit(a, m, () => setEk(e => [...e])); }); };\n')
    y.r('  const dusun = async (ms, h2 = "dusunuyor") => { setHal(h2); setYz(true); await bekle(ms); setYz(false); setHal("bosta"); };\n',
        '  const dusun = async (ms, h2 = "dusunuyor", arac) => { const a = IS.aktif && IS.aktif.sohbet === id ? IS.aktif : null;\n'
        '    if (!a) { setHal(h2); setYz(true); await bekle(ms); setYz(false); setHal("bosta"); return; }\n'
        '    await a.zincir; if (a.iptal) throw IPTAL;\n'
        '    const p = panelAc(a, null); if (p.sonraI == null) p.sonraI = (db.mesaj[id] || []).length - 1;  // panel akışta o anki son mesajın altında (sıra no: sohbet yeniden açılınca da yerinde)\n'
        '    const gid = arac ? "t" + Date.now() : null; if (gid) gorevEkle(p, gid, aracEtiket(arac));\n'
        '    setHal(h2); setYz(true); try { await isBekle(a, ms); if (gid) gorevBit(p, gid, false); } finally { setYz(false); setHal("bosta"); } };\n')
    y.r('await dusun(1300, "ariyor");', 'await dusun(1300, "ariyor", "recla_search_leads");')
    y.r('  const gonder0 = metin => { haptik(6); soruIlerlet(liste); ekle({kim: "s", metin: metin.trim()}); setYazi(""); if (taRef.current) taRef.current.style.height = "auto"; cevapla(metin); };',
        '  const gonder0 = metin => { haptik(6); soruIlerlet(liste); gecmisEkle(metin); ekle({kim: "s", metin: metin.trim()}); setYazi(""); if (taRef.current) taRef.current.style.height = "auto"; isCalis(id, ui.aktifIs, () => cevapla(metin), cikis); };')
    y.r('  const gonder = metin => { if (!metin.trim() || yaziyor) return; if (ui.dnaKapi(',
        '  const gonder = metin => { if (!metin.trim()) return; if (IS.mesgul) { kuyrugaAt(metin); setYazi(""); if (taRef.current) taRef.current.style.height = "auto"; yk.kapat(); return; }  // canlı send :16465-16473\n    if (ui.dnaKapi(')
    y.r('  const yenidenYaz0 = async (metin, mod, yon) => { haptik(6); soruIlerlet(liste); if (yon) ekle({kim: "s", metin: yon}); await dusun(900, "calisiyor"); ekle({kim: "r", metin: DONUSUM[mod](metin)}); };\n',
        '  const yenidenYaz0 = (metin, mod, yon) => { haptik(6); soruIlerlet(liste); if (yon) { gecmisEkle(yon); ekle({kim: "s", metin: yon}); } return isCalis(id, ui.aktifIs, async () => { await dusun(900, "calisiyor"); ekle({kim: "r", metin: DONUSUM[mod](metin)}); }, cikis); };\n')
    y.r('  const yenidenYaz = (metin, mod, yon) => { ui.dnaKapi(',
        '  const yenidenYaz = (metin, mod, yon) => { if (IS.mesgul) { kuyrugaAt(yon || ""); return; } ui.dnaKapi(')  # canlı: istem formdan gider → meşgulken kuyruk
    y.r('    if (ey === "yaz") {\n      await dusun(1400, "calisiyor");\n',
        '    if (ey === "yaz") { if (IS.mesgul) { kuyrugaAt(dugme ? dugme.textContent : "Taslak yaz"); return; }\n      isCalis(id, ui.aktifIs, async () => {\n      await dusun(1400, "calisiyor", "recla_send_batch");\n')
    y.r('      ui.bildir(`${hedefler.length} taslak Onay\'a düştü`, {git: "onay"});\n    } else if (ey === "ekle-aday") {',
        '      ui.bildir(`${hedefler.length} taslak Onay\'a düştü`, {git: "onay"});\n      }, cikis);\n    } else if (ey === "ekle-aday") {')
    # tur 5 · doğrulayıcı B: robot çalışırken sohbetten çıkıp dönünce P sohbeti boştu (liste = 60 sn önbellekli sorgu kopyası + bileşenin sıfırlanan durumu).
    #   Canlıda tek akış (#rc-stream :2717) sayfa açılıp kapanınca yerinde kalır (:4538). P: ilk okuma bittikten sonra akış doğrudan kayıttan (db.mesaj, aynı nesneler).
    y.r('  const liste = [...(data || []), ...ek.filter(m => !(data || []).includes(m))];',
        '  const liste = data ? (db.mesaj[id] || []) : [];  // tur 5: akış kayıttan (sohbet yeniden açılınca mesaj, akan metin, panel ve kuyruk notu yerinde)')
    # görünüm: akış · panel · not · yazma kutusu
    y.r('<div className="balon md" onClick=${mdKodKopyala} dangerouslySetInnerHTML=${{__html: mdHtml(m.metin)}}></div>',
        '<div className="balon md" onClick=${mdKodKopyala} dangerouslySetInnerHTML=${{__html: mdHtml(m.akis != null ? m.metin.slice(0, m.akis) : m.metin)}}></div>')
    y.r('${m.kim === "r" && h`<${RobotEk} m=${m} gonder=${gonder}/>`}', '${m.kim === "r" && h`<${RobotEk} m=${m} akan=${m.akis != null ? m.metin.slice(0, m.akis) : undefined} gonder=${gonder}/>`}')  # tur 5 · B 3. tur: soru listesi akarken de
    # tur 5 · doğrulayıcı A 2. tur: canlıda her robot balonunun çubuğu iş sürerken de durur (appendBubble :15272-15340; dokunmatikte hep görünür :1436),
    #   basınca istem send'e gider → meşgulse kuyruğa. P'de "!yaziyor" çubuğu iş boyunca kaldırıyordu: artık yalnız metin akarken (m.akis) gizli.
    # tur 5 · doğrulayıcı B 3. tur: canlıda çubuk balon açılır açılmaz (appendBubble :15270-15283, akan balon text_start :16637), akarken de basılır → kuyruğa
    y.r('!yaziyor && h`<${GeriBildirim}', 'h`<${GeriBildirim}')
    # tur 5 · doğrulayıcı B 4. tur: akarken Kopyala ve Yeniden alıntısı ekrandaki kısmı alır (canlı ⧉ dataset.raw :15253-15268, akışta :16647 o ana kadar gelen metin)
    y.r('h`<${GeriBildirim} metin=${m.metin} onYeni=', 'h`<${GeriBildirim} metin=${m.akis != null ? m.metin.slice(0, m.akis) : m.metin} onYeni=')
    y.r('${liste.map((m, i) => m.gun ?', '${liste.map((m, i) => [m.not ? h`<${KuyrukNotu} key=${m.id} m=${m} gonder=${gonder} kaldir=${() => { const l = db.mesaj[id] || []; const j = l.indexOf(m); if (j !== -1) l.splice(j, 1); setEk(e => e.filter(x => x !== m)); }}/>` : m.gun ?')
    y.r('yenidenYaz(m.metin, mod, yon)}/>`}<//>`)}\n        ${yaziyor && h`',
        'yenidenYaz(m.metin, mod, yon)}/>`}<//>`, ...is7.paneller.filter(p => p.sohbet === id && p.sonraI === i).map(p => h`<${IsPaneli} key=${p.id} p=${p}/>`)])}\n'
        '        ${is7.paneller.filter(p => p.sohbet === id && (p.sonraI < 0 || p.sonraI >= liste.length)).map(p => h`<${IsPaneli} key=${p.id} p=${p}/>`)}\n'
        '        ${!ilk && !liste.some(m => !m.gun) && !(IS.aktif && IS.aktif.sohbet === id) && h`<${BaslangicKarti} gonder=${gonder}/>`}\n        ${yaziyor && h`')  # tur 5 · B 5./6. tur: kart yalnız akış boşken (canlı :5240-5244)
    y.r('altKisim=${h`<div><${KaynakIz}/>',
        'altKisim=${h`<div className="konusma-alt"><button type="button" className="yeni-mesaj" hidden=${!asagi} aria-label="En aşağı kay" onClick=${() => { const el = kref.current && kref.current.querySelector(".kaydir"); if (el) el.scrollTop = el.scrollHeight; setAsagi(false); }}>↓ Yeni mesaj</button><${KaynakIz}/>')
    y.r('<div className="yazim"><form', '<div className="yazim"><${Kuyruk} duzenle=${t => { setYazi(t); setTimeout(() => { if (taRef.current) taRef.current.focus(); }, 0); }}/>${yk.palet}<form')
    y.r('placeholder=${ui.aktifRobot ? ROBOTLAR[ui.aktifRobot].ad + " çalışıyor. Ne sormak istersin?" : "Recla\'ya yaz"}',
        'placeholder=${ipuGoster(is7.mesgul, ipucu)}')
    y.r('onInput=${e => { setYazi(e.target.value); e.target.style.height = "auto"; e.target.style.height = Math.min(110, e.target.scrollHeight) + "px"; }}',
        'onInput=${e => { setYazi(e.target.value); e.target.style.height = "auto"; e.target.style.height = Math.min(110, e.target.scrollHeight) + "px"; yk.yazildi(e); ipuGirdi(e.target.value); }}')
    y.r('onKeyDown=${e => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); gonder(yazi); } }}',
        'onKeyDown=${e => { if (e.nativeEvent.isComposing) return; if (yk.tus(e)) return; if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); gonder(yazi); } }}')
    y.r('<button type="submit" className=${"gonder" + (yazi.trim() ? " hazir" : "")} aria-label="Mesajı ilet">',
        '<button type="submit" className=${"gonder" + (yazi.trim() || is7.mesgul ? " hazir" : "")} aria-label="Mesajı ilet" disabled=${is7.mesgul}>')
    # tur 5 · doğrulayıcı A: "Recla'ya sor" · "Recla ilk mesajı atsın" · "Cevap önersin" · ↩ Yanıtla · tavsiye aktar (hepsi ui.yeniSohbet) canlıda kartı kapatıp
    #   ana ekrana döner ve kutudan gönderir (:7280-7293 → send :16465-16473): meşgulse kuyruğa, satış bilgisi kapısından ÖNCE. P: meşgulse kuyruğa + çalışan sohbete dön.
    y.r('  const yeniSohbet = t => { if (t) dnaKapi(t, () => yeniSohbet0(t)); else yeniSohbet0(t); };',
        '  const yeniSohbet = (t, anaEkran) => { if (t && IS.mesgul) { kuyrugaAt(t); if (anaEkran) IPU.metin = "Recla\'ya yaz..."; const sid = IS.aktif && IS.aktif.sohbet; setSekme("sohbet");\n'
        '      setYigin(y => ({...y, sohbet: sid && !y.sohbet.some(x => x.id === sid) ? [...y.sohbet, {tur: "konusma", id: sid, ilk: null, anahtar: Date.now() + Math.random()}] : y.sohbet})); isYay(); return; }\n'
        '    if (t) dnaKapi(t, () => yeniSohbet0(t)); else { IPU.metin = "Recla\'ya yaz..."; isYay(); yeniSohbet0(t); } };')  # Yeni iş = canlı Yeni sohbet → showScreen home → :3911
    # tur 5 · doğrulayıcı A 3. tur: "Recla'ya yaz..." yalnız canlıda ana ekrana dönen yollarda (showScreen home → :3911): data-quick :7286 · recla-reply :7303 ·
    #   recla-first :7362 · ↩ Yanıtla :8510 · tavsiye aktar :7213. Robot kartı adımı (:5548), başlangıç adımı, arama, Yardım ana ekrana dönmez → ipucu "Recla çalışıyor…".
    y.r('    komut, komutYaz, komutTemizle: () => setKomut(null), yeniSohbet, dnaKapi,', '    komut, komutYaz, komutTemizle: () => setKomut(null), yeniSohbet, yeniSohbetEv: t => yeniSohbet(t, true), robotSecKart: k => setAktifRobot(k), dnaKapi,')  # robotSecKart: canlı rcRobotSec (bildirim yok)
    for a in ('const ilk = () => { haptik(6); ui.yeniSohbet(', 'const oner = () => { haptik(6); ui.yeniSohbet(', 'const yanitla = x => { haptik(6); ui.yeniSohbet(',
              'if (!t) return; haptik(6); ui.yeniSohbet(', 'onClick=${() => { haptik(6); ui.yeniSohbet(SOR_ISTEM[k]'):
        y.r(a, a.replace('ui.yeniSohbet(', 'ui.yeniSohbetEv('))
    # tur 5 · B 6. tur: canlıda Yeni sohbet akışı BOŞ açar (:17698), başlangıç kartı yalnız boş akışta (:5240-5244); P'nin "yeni bir sohbet" karşılama balonu kalktı
    y.r('db.mesaj[id] = t ? [{gun: "Şimdi"}] : [{gun: "Şimdi"}, {kim: "r", metin: `${VERI[aktifIs].ad} için yeni bir sohbet. Ne yapalım? Bir cümle yeter.`}];', 'db.mesaj[id] = [{gun: "Şimdi"}];')
    # ana ekran yazma kutusu (canlıda aynı yazma kutusu)
    y.r('  const [yazi, setYazi] = useState(""); const ta = useRef(); const ilkRef = useRef("");\n',
        '  const [yazi, setYazi] = useState(""); const ta = useRef(); const ilkRef = useRef("");\n  const isD = useIs(); const yk = useYazimEk(yazi, setYazi, ta); const ipucu = useIpucu(yazi);\n')
    y.r('  const gonder = () => { const t = yazi.trim(); if (!t) return; haptik(8); setYazi(""); ui.yeniSohbet(t); };',
        '  const gonder = () => { const t = yazi.trim(); if (!t) return; if (IS.mesgul) { kuyrugaAt(t); setYazi(""); yk.kapat(); return; } haptik(8); setYazi(""); ui.yeniSohbet(t); };')
    y.r('<div className="ana-yazim" style=${{paddingBottom: "calc(58px + var(--ga))"}}><div className="kutu">',
        '<div className="ana-yazim" style=${{paddingBottom: "calc(58px + var(--ga))"}}><${Kuyruk} duzenle=${doldur}/>${yk.palet}<div className="kutu">')
    y.r('placeholder=${r ? `${r.ad} çalışıyor. Ne sormak istersin?` : "Recla\'ya yaz…"}',
        'placeholder=${ipuGoster(isD.mesgul, ipucu)}')
    y.r('onInput=${e => { setYazi(e.target.value); e.target.style.height = "auto"; e.target.style.height = Math.min(120, e.target.scrollHeight) + "px"; }}\n        onKeyDown=${e => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); gonder(); } }}',
        'onInput=${e => { setYazi(e.target.value); e.target.style.height = "auto"; e.target.style.height = Math.min(120, e.target.scrollHeight) + "px"; yk.yazildi(e); ipuGirdi(e.target.value); }}\n        onKeyDown=${e => { if (e.nativeEvent.isComposing) return; if (yk.tus(e)) return; if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); gonder(); } }}')
    y.r('<button className="gonder2" aria-label="Mesajı ilet" disabled=${!yazi.trim()} onClick=${gonder}>',
        '<button className="gonder2" aria-label="Mesajı ilet" disabled=${!yazi.trim() || isD.mesgul} onClick=${gonder}>')


# ── S8-2 (şef 99c107ce · 30 Eyl · SONUC S8 · dogrula:gezinme:3[3] · dogrula:dil-her-yer:3[8] · anayasa yasak 1 · kural 6) ──
# "Prototip · akış ve renk" tabakası kullanıcıdan seçim istiyordu (A/B/C kartları + renk bölümlüsü + başlat düğmesi) ve adreste akış belirteci
# yokken 900 ms'de kendiliğinden açılıyordu (Kok → akisSor). Tabaka P['AKIS']'ta kalktı; yerinde şeridin Gezin haritasını açan gezinAc.
# Burada: kendiliğinden açılış 0 · Daha › "Prototip: akış ve renk" Gezin'i açar · #a-prototip Daha'ya iner (tabaka yok). Akış/renk geçişi yalnız
# şerit anahtarında (Gezin · Senaryo · #FF0033 · palet) ya da derin bağlantıda (#a · #b · #c). Aynı yamalar /pb karşılaştırma kopyasında:
# kur_tek_onarim.pb_s82(). Ölçüm: tools/kur/tek_app_akis.mjs (P/pb + P/app · 375/430/1280/1440 × açık/koyu × ilk açılış · #a-prototip · hashchange).
# Deneme 2 (doğrulayıcı d1 çürüttü: 1280'de sol panelde A/B/C düğmeleri + /pb'de "Akışı ve rengi seç" + renk düğmeleri): sol paneldeki A/B/C
# düğme kümesi iki sayfada da yok (akış şeritte: /app Senaryo seçici · Gezin haritası #a · #b · #c). /app sol panelinde yalnız S11-2 renk anahtarı
# (#FF0033 ↔ Mevcut /app; S11-2 ölçütü "anahtar aynı ekranda görünür", kural 6), cümlesi seçim istemez. /pb paneli: kur_tek_onarim.S82_PB_YAMA.
S82_YAMA = [
    ('  useEffect(() => { if (akisSor) setTimeout(() => akisAc(), azHareket ? 0 : 900); }, []);\n',
     '  // S8-2: adreste akış yokken tabaka kendiliğinden açılmaz; akış A, geçiş şeritte ve #a · #b · #c derin bağlantısında (kural 6)\n'),
    ('  const akisAc = () => tabakaAc(h`<${AkisTabaka} akis=${akis} palet=${palet} sec=${(a, p) => { tabakaKapat(); setTimeout(() => { if (a === akis) { paletDegis(p); } else baslat(a, p); }, 300); }}/>`, "Prototip · akış ve renk");',
     '  const akisAc = () => gezinAc();  // S8-2: seçim tabakası yok; şeridin Gezin haritası (A · B · C ekranları)'),
    ('prototip: {t: 1}, ', 'prototip: {sk: "daha"}, '),
    ('moneyin: paraAc, prototip: akisAc, ', 'moneyin: paraAc, '),
    ('    if (d === "menu") setTimeout(() => setCekmece(true), 30);\n',
     '    if (d === "menu") setTimeout(() => setCekmece(true), 30);  // S8-2 ↓ #a-prototip: Daha, satır ekranda\n    if (d === "prototip") satiraKaydir("Prototip: akış ve renk");\n'),
    # deneme 2: sol paneldeki A/B/C akış düğmeleri (şerit dışı seçim kümesi) yok · /app ve /pb'de aynı satır
    ('        <div className="akis-dugmeler">${Object.entries(AKIS).map(([k, x]) => h`<button key=${k} aria-pressed=${akis === k} onClick=${() => baslat(k)}><b>${x.harf}</b> · ${x.ad}</button>`)}</div>\n',
     ''),
]
# yalnız /app: sol panel cümlesi A/B/C düğmesi kalmadığı için doğru yeri söyler; renk anahtarı (S11-2) aynen kalır
S82_APP_YAMA = [
    ('<span>Tek prototip · /app\'in kendisi. Senaryo (A · B · C) ve renk burada ve üst şeritte; telefonda tam ekran.</span>',
     '<span>Tek prototip · /app\'in kendisi. Senaryo (A · B · C) üst şeritte; #FF0033 ile mevcut /app rengi aşağıdaki anahtarda yan yana. Telefonda tam ekran.</span>'),
]


# TEK UYUM (2 Eki · şef Recla Move · kullanıcı 1 Eki 23:5x "recla.app/app claude iphone gibi bile degil"): Claude iPhone referanslarıyla fark kapatma
#   (plan-anlik/20261001-TEK-UYUM-KARSILASTIRMA, fark listesi). Görünen metin ve textContent aynı kalır (tek_app_esit ekran imzası nav-baslik'i okur).
UYUM_YAMA = [
    # ara denetim 2 Eki Y2: aynı ekranda "portalı açık" ↔ "başlanmadı (portal 0, ölçüm 0)". Portal 2 Eki ölçüldü: 200, sayfada "ölçüm henüz yok · Durum Başlanmadı".
    ('durum: "başlanmadı (portal 0, ölçüm 0)"', 'durum: "başlanmadı (portal açık, ölçüm 0)"'),
    # bulgu 8: iş sürerken Gönder kapalıydı (yalnız Enter kuyruğa atıyordu); yazı varken Gönder kuyruğa atar (iki kutu). Kuyruk başlığı davranışla aynı söz.
    ('<button className="gonder2" aria-label="Mesajı ilet" disabled=${!yazi.trim() || isD.mesgul} onClick=${gonder}>', '<button className="gonder2" aria-label="Mesajı ilet" disabled=${!yazi.trim()} onClick=${gonder}>'),
    # bulgu 11 (kural 12): durum hep "Çevrimiçi", seçili robot hep "çalışıyor" yazıyordu; iş yokken "Boşta" / "seçili"
    ('bosta: "Çevrimiçi",', 'bosta: "Boşta",'),
    ('${aktif ? h`<${Ik} ad="tik"/>Şu an bu robot çalışıyor` : "Bu robotla çalış"}', '${aktif ? h`<${Ik} ad="tik"/>Seçili robot` : "Bu robotla çalış"}'),
    ('<b>${r.ad}</b><span className="etiket-c olumlu">çalışıyor</span>', '<b>${r.ad}</b><span className="etiket-c olumlu">seçili</span>'),
    ('<span className="yesil-nokta"></span>${r.ad} çalışıyor</button>', '<span className="yesil-nokta"></span>${r.ad} · seçili</button>'),
    ('bildir(`${ROBOTLAR[k].ad} çalışıyor · yeni sohbet onunla başlar`', 'bildir(`${ROBOTLAR[k].ad} seçildi · yeni sohbet onunla başlar`'),
    ('ROBOTLAR[ui.aktifRobot].ad + " çalışıyor. Ne sormak istersin?"', 'ROBOTLAR[ui.aktifRobot].ad + " seçili. Ne sormak istersin?"'),
    # bulgu 9: genel Esc (çekmece/tabaka/geri) tüketilmiş olayı görmezden gelir: "/" ve "@" menüsünü kapatan Esc sohbetten çıkarmaz
    ('const f = e => { if (e.key === "Escape") { if (tabakaAcik)', 'const f = e => { if (e.key === "Escape" && !e.defaultPrevented) { if (tabakaAcik)'),
    # bulgu 9: kutuda @Ad, gönderilen metin '"Ad" (id …)' (iki kutu)
    ('const gonder = () => { const t = yazi.trim(); if (!t) return; if (IS.mesgul) {', 'const gonder = () => { const t = yk.acik(yazi).trim(); if (!t) return; if (IS.mesgul) {'),
    ('const gonder = metin => { if (!metin.trim()) return; if (IS.mesgul) { kuyrugaAt(metin);', 'const gonder = metin0 => { const metin = yk.acik(metin0); if (!metin.trim()) return; if (IS.mesgul) { kuyrugaAt(metin);'),
    # Bağımsız denetim 1 Eki bulgu 5: sabah özeti "recla.app/cryptohighway portalı henüz yok" diyordu; adres 2 Eki 01:5x ölçüldü: canlı ve önizleme 200,
    #   başlık "CryptoHighway · yapay zekâ görünürlüğü durumu · Recla" (kayıt cryptohighway.md:10 "404 · 28 Sep" bayat). Satoshi's Keyboard cümlesi kayıttan, aynı.
    ('recla.app/cryptohighway portalı henüz yok. Satoshi', 'recla.app/cryptohighway portalı açık: yapay zekâ görünürlüğü durumu (2 Eki ölçüldü). Satoshi'),
    # bulgu 6: aynı ada iki sayı (/app 1.203 · 308 ↔ recla.app 191 · 320). İkisi de ölçülü, paydaları farklı: kayıt = kampüste 02-ALTYAZI.md taşıyan klasör
    #   (Power Up çağrıları, arşiv dahil · pb2_kampus.olc) · müfredat = okunan kart sayısı (kur_ortak.OLCUM kart_biten/kart_suren, recla.app ile aynı tek kaynak).
    #   /app ikisini de adıyla yazar; müfredat önce (recla.app'teki sayı).
    ('const kampusAlt = k => `${k.ders.toLocaleString("tr-TR")} kaynak izi${k.ust.length ? " · " + k.ust.join(" · ") : ""}`;',
     'const kampusSayi = k => (k.mufredat != null ? `müfredat ${k.mufredat.toLocaleString("tr-TR")}${k.suruyor ? " (okuma durdu)" : ""} · ` : "") + `${k.ders.toLocaleString("tr-TR")} kayıt`;\n'
     'const kampusAlt = k => `${kampusSayi(k)}${k.ust.length ? " · " + k.ust.join(" · ") : ""}`;'),
    ('<code>Masters/${k.klasor}</code> · ${k.ders.toLocaleString("tr-TR")} kaynak izi</p>`;', '<code>Masters/${k.klasor}</code> · ${kampusSayi(k)}</p>`;'),
    # bulgu 12: Sistemler'de iç süreç notu ("Kullanıcı 28 Eyl 22:34: select system.") görünür metindeydi; yerine paydanın açıklaması
    ('<span className="alt">${k.ders.toLocaleString("tr-TR")} kaynak izi</span></span><${Ik} ad="ok" s="ok"/></button>`)}</div>\n        <div className="grup-alt">Kullanıcı 28 Eyl 22:34: select system. Liste Masters/ klasöründen ölçüldü (${KAMPUS.olcum}).</div></div>',
     '<span className="alt">${kampusSayi(k)}</span></span><${Ik} ad="ok" s="ok"/></button>`)}</div>\n        <div className="grup-alt">Müfredat: okunan kaynak izi kartı (recla.app\'teki sayı). Kayıt: altyazılı eğitim videosu ve çağrı kaydı. Liste Masters/ klasöründen ölçüldü (${KAMPUS.olcum}).</div></div>'),
    # fark 8 · Ayarlar'da yazı boyu · yazı karakteri · kod yazı karakteri · uzun satırları kaydır (Claude Code › Appearance, 28 Eyl 22:33 k1;
    #   kullanıcı 22:32 "claude iphone gibi yazi karakteri ve olceklendirmesi istiyorum. / ustune wrap ozelligi"). Şeritteki Aa ile aynı kayıt (rc-pb2 · __rcPb2.kur).
    ('function AyarlarSayfa({geri}) {\n',
     'function GorunumYazi() {\n'
     '  const [, yen] = useState(0);\n'
     '  useEffect(() => { const f = () => yen(x => x + 1); addEventListener("rc-pb2", f); return () => removeEventListener("rc-pb2", f); }, []);\n'
     '  const P = window.__rcPb2, hal = P ? P.hal() : {olcek: 0, wrap: "acik"};\n'
     '  const kur = (ad, v) => { haptik(4); if (P) P.kur(ad, v); yen(x => x + 1); };\n'
     '  return h`<div className="grup"><div className="grup-bas"><span>Yazı</span></div><div className="liste" style=${{"--girinti": "16px"}}>\n'
     '    <div className="satir gy-boyut"><span className="orta"><span>Yazı boyutu</span><span className="gy-kaydir"><small aria-hidden="true">A</small><input type="range" min="0" max="2" step="1" value=${hal.olcek} aria-label="Yazı boyutu" onInput=${e => kur("olcek", e.target.value)}/><b aria-hidden="true">A</b></span></span></div>\n'
     '    <div className="satir"><span className="orta"><span>Yazı karakteri</span></span><span className="deger">Sistem</span></div>\n'
     '    <div className="satir"><span className="orta"><span>Kod yazı karakteri</span></span><span className="deger">SF Mono</span></div>\n'
     '    <button className="satir" role="switch" aria-checked=${hal.wrap === "acik"} onClick=${() => kur("wrap", hal.wrap === "acik" ? "kapali" : "acik")}><span className="orta"><span>Uzun satırları kaydır</span></span><span className="anahtar" aria-hidden="true" aria-checked=${hal.wrap === "acik"}></span></button>\n'
     '  </div><div className="grup-alt">Üst şeritteki Aa ile aynı ayar; biri değişince öteki de değişir.</div></div>`;\n'
     '}\n'
     'function AyarlarSayfa({geri}) {\n'),
    ('<${Bolumlu} secenekler=${[["ff", "#FF0033"], ["mevcut", "Mevcut /app"]]} deger=${ui.palet} degis=${ui.paletDegis}/></div>\n      <div className="grup"><div className="liste" style=${{"--girinti": "16px"}}>\n        <div className="satir"><span className="orta"><span>Dil</span>',
     '<${Bolumlu} secenekler=${[["ff", "#FF0033"], ["mevcut", "Mevcut /app"]]} deger=${ui.palet} degis=${ui.paletDegis}/></div>\n      <${GorunumYazi}/>\n      <div className="grup"><div className="liste" style=${{"--girinti": "16px"}}>\n        <div className="satir"><span className="orta"><span>Dil</span>'),
    # fark 4 (sohbet) · sohbetin yazma kutusu ana ekranınkiyle aynı iki satır: [＋ · sistem hapı · mikrofon · gönder]; kaynak izi + kilit kutunun altında.
    #   Hap form içinde olduğu için type="button" (yoksa basınca mesaj gönderirdi).
    ('return h`<button className="pb2-hap" aria-label=${"████ seç · şu an " + k.ad}', 'return h`<button type="button" className="pb2-hap" aria-label=${"████ seç · şu an " + k.ad}'),
    ('<${KaynakIz}/>\n      <div className="oneriler">', '<div className="oneriler">'),
    ('<button type="submit" className=${"gonder" + (yazi.trim() || is7.mesgul ? " hazir" : "")} aria-label="Mesajı ilet" disabled=${is7.mesgul}><${Ik} ad="yukari"/></button></div>\n      </form></div></div>`}>',
     '<div className="alt-sat"><button type="button" className="yuvarlak" aria-label="Ekle" onClick=${() => ui.tabakaAc(h`<${BaglamTabaka}/>`, "Bağlam ekle")}><${Ik} ad="arti"/></button><${SistemHap}/>'
     '<button type="button" className="yuvarlak" aria-label="Sesle yaz" onClick=${() => ui.tabakaAc(h`<${SesTabaka}/>`, "Sesle yaz")}><${Ik} ad="mikrofon"/></button>'
     '<button type="submit" className=${"gonder" + (yazi.trim() || is7.mesgul ? " hazir" : "")} aria-label="Mesajı ilet" disabled=${is7.mesgul && !yazi.trim()}><${Ik} ad="yukari"/></button></div></div>\n      </form>'
     '<div className="kutu-alt"><span className="kilit"><${Ik} ad="kilit"/>Sen onaylamadan gitmez</span> · <${KaynakIz}/></div></div></div>`}>'),
    # fark 4 · yazma kutusu iki satır (Claude: metin + [＋ · model hapı · mikrofon · gönder]); kilit notu ve kaynak izi kutunun altında tek açıklama satırı
    ('<${SistemHap}/>\n        <span className="kilit"><${Ik} ad="kilit"/>Sen onaylamadan gitmez</span>\n        <button className="yuvarlak" aria-label="Sesle yaz"',
     '<${SistemHap}/>\n        <button className="yuvarlak" aria-label="Sesle yaz"'),
    ('<${Ik} ad="yukari"/></button></div><${KaynakIz}/>\n    </div></div>`}>',
     '<${Ik} ad="yukari"/></button></div>\n    </div><div className="kutu-alt"><span className="kilit"><${Ik} ad="kilit"/>Sen onaylamadan gitmez</span> · <${KaynakIz}/></div></div>`}>'),
    # fark 3 · sohbet üst çubuğu: ortada kalın ad, altında durum (Claude: "Recla Move / Remote control"); ayraç yalnız metinde
    ('const bas = h`<div className=${"robot-bas hal-" + hal}><img src=${ui.robot} alt=""/><small className=${hal !== "bosta" ? "canli" : ""}>${k ? k.ad : "Recla"} · ${HAL_YAZI[hal]}</small></div>`;',
     'const bas = h`<div className=${"robot-bas uyum hal-" + hal}><img src=${ui.robot} alt=""/><b>${k ? k.ad : "Recla"}</b><span className="uyum-ayrac"> · </span><small className=${hal !== "bosta" ? "canli" : ""}>${HAL_YAZI[hal]}</small></div>`;'),
    # Y11: alt sayfa açıkken kökte rc-tabaka sınıfı (uygulama dışı prototip katmanlarını karartır, tek_app.src.css)
    ('    const f = e => { if (e.key === "Escape" && !e.defaultPrevented) { if (tabakaAcik)',
     '    document.documentElement.classList.toggle("rc-tabaka", !!tabakaAcik);\n    const f = e => { if (e.key === "Escape" && !e.defaultPrevented) { if (tabakaAcik)'),
    # F1 (2 Eki · şef fark listesi): /app'te renk seçimi yok (palet/tema denemeleri /karsilastirma'da); Ayarlar › Görünüm'de yalnız tema (uygulama ayarı)
    ('\n        <${Bolumlu} secenekler=${[["ff", "#FF0033"], ["mevcut", "Mevcut /app"]]} deger=${ui.palet} degis=${ui.paletDegis}/></div>\n      <${GorunumYazi}/>', '</div>\n      <${GorunumYazi}/>'),
    # F4 (2 Eki · şef fark listesi · Q2: Claude iPhone'da alt sekme çubuğu yok, gezinme sol menü): sekme çubuğu yok → Cevaplar Onay'dan, Adaylar (S14 korunan liste)
    #   İşler'den (aday listesi robotun çıktısı), Daha menünün altındaki profil dairesinden (Claude: alttaki "R" hesap/ayarlar); ana yazma alanı sekme payını bırakmaz
    ('      <${BugunKart}/>\n', '      <${BugunKart}/>\n      <div className="liste"><button className="satir" onClick=${() => ui.git("cevap")}><span className="orta"><span>Cevaplar</span><span className="alt">Gelen cevaplar ve yanıt taslakları</span></span><${Ik} ad="ok" s="ok"/></button></div>\n'),
    ('<div className="icerik"><div className="grup"><div className="grup-alt">Robotların ürettiği her şey: listeler, teklifler, raporlar.</div>\n',
     '<div className="icerik"><div className="liste"><button className="satir" onClick=${() => ui.git("musteri")}><span className="orta"><span>Adaylar</span><span className="alt">Robotların bulduğu adaylar ve iş ortakları</span></span><${Ik} ad="ok" s="ok"/></button></div><div className="grup"><div className="grup-alt">Robotların ürettiği her şey: listeler, teklifler, raporlar.</div>\n'),
    ('aria-label=${(ui.kisi || "Profil") + " · işletmeler"} onClick=${secici}>', 'aria-label=${(ui.kisi || "Profil") + " · ayarlar ve daha fazlası"} onClick=${() => { haptik(4); ui.cekmeceKapat(); ui.git("daha"); }}>'),
    ('<div className="ana-yazim" style=${{paddingBottom: "calc(58px + var(--ga))"}}>', '<div className="ana-yazim" style=${{paddingBottom: "calc(12px + var(--ga))"}}>'),
    # F10 (2 Eki · anayasa K12 "gerçek veri; sahte canlılık yok"): Bugün kartında hedef kayıttaki taslak kadar (taslak yoksa halka yok, alan boş + tek
    #   satır neden); cevap satırı gelen cevap kadar; kutlama bildirimindeki sabit "seri 4 gün" kayıttan. Sabah özetinin saati açılış saati (sabit 08:30 yok).
    ("""  const {data: g} = useGun(); const ui = useUI(); const once = useRef(null);
  useEffect(() => {
    if (!g) return;
    if (once.current != null && once.current < g.hedef && g.onay >= g.hedef) { ui.kutla(); ui.bildir("Günlük hedef tamam · seri 4 gün oldu", {yesil: true}); }
    once.current = g.onay;
  }, [g && g.onay]);
  if (!g) return h`<div className="iskelet"><i style=${{width: "40%"}}></i><i></i><i style=${{width: "70%"}}></i></div>`;
  const oran = Math.min(1, g.onay / g.hedef), cevre = 2 * Math.PI * 34, seri = g.onay >= g.hedef ? g.seri + 1 : g.seri;""",
     """  const {data: g0} = useGun(); const {data: bekleyen} = useOnaylar(), {data: cev} = useCevaplar(); const ui = useUI(); const once = useRef(null);
  // F10: hedef kayıttaki taslak kadar (bugün onaylanan + bekleyen, en çok günlük hedef); taslak yoksa hedef yok
  const g = g0 && bekleyen && cev ? {...g0, hedef: Math.min(g0.hedef, g0.onay + bekleyen.length)} : null;
  useEffect(() => {
    if (!g) return;
    if (once.current != null && g.hedef && once.current < g.hedef && g.onay >= g.hedef) { ui.kutla(); ui.bildir(`Günlük hedef tamam · seri ${g.seri + 1} gün`, {yesil: true}); }
    once.current = g.onay;
  }, [g && g.onay]);
  if (!g) return h`<div className="iskelet"><i style=${{width: "40%"}}></i><i></i><i style=${{width: "70%"}}></i></div>`;
  if (!g.hedef) return h`<section className="bugun bugun-bos" aria-label="Bugün">
    <div className="bugun-metin"><b>Bugün onay bekleyen taslak yok</b><span>${ui.is.yol ? "Robot yeni taslak yazınca burada sayılır." : "MONEY IN yolunu seçince robot ilk taslakları yazar."}</span></div>
    <div className="kpi"><span>Bu ay iş ortağına dönen</span><b>${g.kazanilan}</b></div>
  </section>`;
  const oran = Math.min(1, g.onay / g.hedef), cevre = 2 * Math.PI * 34, seri = g.onay >= g.hedef ? g.seri + 1 : g.seri;"""),
    ('${[[`${g.hedef} taslağı onayla`, g.onay, g.hedef], ["Gelen cevapları oku", g.cevaplanan, 2]].map(',
     '${[[`${g.hedef} taslağı onayla`, g.onay, g.hedef], ...(cev.length ? [["Gelen cevapları oku", g.cevaplanan, cev.length]] : [])].map('),
    ('    sohbet: [{id: "k0", ad: "Sabah özeti", robot: true, onizleme: sabah[0], saat: "08:30", okunmamis: 1}],\n    mesaj: {k0: [{gun: "Bugün 08:30"},',
     '    sohbet: [{id: "k0", ad: "Sabah özeti", robot: true, onizleme: sabah[0], saat: ACILIS_SAAT, okunmamis: 1}],\n    mesaj: {k0: [{gun: "Bugün " + ACILIS_SAAT},'),
    ('function isKur(id, t) {\n', '// F10: sabah özeti sayfa açılınca kayıttan yazılır; saati o an (sabit saat yok)\nconst ACILIS_SAAT = new Date().toLocaleTimeString("tr-TR", {hour: "2-digit", minute: "2-digit"});\nfunction isKur(id, t) {\n'),
    # F12 (2 Eki · hafıza: iç unvanlar müşteri sayfasında yok): /app'te "Lider robot" 0; Recla Move adı kalır (kullanıcı 28 Eyl 06:47 "Recla Move robotuna girmek")
    ('const OPERASYON = [["Recla Move", "Lider robot · seni bekliyor", "bekliyor"]', 'const OPERASYON = [["Recla Move", "Robotları ve planı canlandırır · seni bekliyor", "bekliyor"]'),
    # LOGO (şef [fc9292] 2 Eki · kullanıcı 24 Eyl 02:15 "o da turuncu ucgen logo olacak", soz_topla e0036ab6): menüdeki Recla üçgeni logo, kendi rengini taşır (#C85A3A · Bilinc/recla/marka/recla-ucgen-1024.svg); palet vurgusu değil
    ('aria-label="Recla · recla.app ana sayfa" tabIndex=${t}><svg viewBox="0 0 5 4" aria-hidden="true"><polygon points="2,1 2,4 5,4" fill="currentColor"/></svg>',
     'aria-label="Recla · recla.app ana sayfa" tabIndex=${t}><svg viewBox="0 0 5 4" aria-hidden="true"><polygon points="2,1 2,4 5,4" fill="#C85A3A"/></svg>'),
    # F10: sistem robotlarının durumu canlı akıştan okunmuyor → dönen "çalışıyor" simgesi 0 (sahte canlılık yok); dipnot yeşil noktayı (F3) söyler
    ('["Üç İlke robotu", "Log · recla.app · MONEY IN", "calisiyor"], ["Tip prototipi robotu", "Ana sayfa · /app", "calisiyor"]',
     '["Üç İlke robotu", "Log · recla.app · MONEY IN", "bosta"], ["Tip prototipi robotu", "Ana sayfa · /app", "bosta"]'),
    ('Dokun: robot seçilir, çekmecede adı yazar. Dönen simge: çalışıyor · kırmızı nokta: seni bekliyor · boş halka: boşta. Prototipte örnek.',
     'Dokun: robot seçilir, çekmecede adı yazar. Yeşil nokta: seni bekliyor · boş halka: boşta. Çalışma durumu bu ekranda canlı akıştan okunmuyor; dönen simge yalnız gerçek iş sürerken.'),
    # F1 + F3 (şef [fc9292] 2 Eki: "kullanılmayan palet tanımları kalksın"): renk anahtarı (#FF0033 ↔ Mevcut /app) /app kaynağından çıkar
    ('    <${RenkSerit} palet=${palet} degis=${paletDegis}/>\n', ''),
    ('        <span>Tek prototip · /app\'in kendisi. Senaryo (A · B · C) üst şeritte; #FF0033 ile mevcut /app rengi aşağıdaki anahtarda yan yana. Telefonda tam ekran.</span>\n        <div className="palet-dugmeler">\n          <button aria-pressed=${palet === "ff"} onClick=${() => paletDegis("ff")}><i style=${{background: "#FF0033"}}></i>#FF0033</button>\n          <button aria-pressed=${palet === "mevcut"} onClick=${() => paletDegis("mevcut")}><i style=${{background: "#AE1B39"}}></i>Mevcut /app</button></div>\n',
     '        <span>Tek prototip · /app\'in kendisi. Telefonda tam ekran.</span>\n'),
    # F13 (2 Eki · kullanıcı 1 Eki 22:59 "prorottipin içinde farklı prototip aktifleşiyor / ben istemiyorum bunu"): /app'te senaryo seçici 0 (Daha satırı
    #   yalnız /karsilastirma çerçevesinde); iki yol gerçek: işi olan Yusuf · işi olmayan yeni üye. Karşılama kayıttan: iş yoksa kendiliğinden gelir.
    #   Yeni üyeye giden yol üründe: Çıkış → giriş → e-posta ile yeni hesap (işi yok) → karşılama (B: 3 iş fikri · ilk 7 gün; oradan "işini bağla" C).
    ('        <${Satir} ik="hedef" renk="var(--kirmizi)" ad="Prototip: akış ve renk" deger=${ui.akis.toUpperCase() + " · " + (ui.palet === "mevcut" ? "mevcut" : "#FF0033")} onClick=${() => ui.akisAc()}/>',
     '        ${CERCEVE && h`<${Satir} ik="hedef" renk="var(--kirmizi)" ad="Prototip: akış ve renk" deger=${ui.akis.toUpperCase()} onClick=${() => ui.akisAc()}/>`}'),
    ('  const [karsilama, setKarsilama] = useState(A.karsilama), [gecis, setGecis] = useState(0), [, setSurum] = useState(0), [giris, setGiris] = useState(!!A.karsilama), [kzAdim, setKzAdim] = useState(0);',
     '  const [karsilama, setKarsilama] = useState(A.isler.length ? null : A.karsilama || "b"), [gecis, setGecis] = useState(0), [, setSurum] = useState(0), [giris, setGiris] = useState(!A.isler.length && !girisli), [kzAdim, setKzAdim] = useState(0);'),
    ('        ${giris && h`<${GirisEkrani} gir=${() => setGiris(false)}/>`}', '        ${giris && h`<${GirisEkrani} gir=${adres => adres && A.isler.length ? baslat("b", null, true) : setGiris(false)}/>`}'),
    ('  const bitir = () => { setCik(true); setTimeout(gir, azHareket ? 0 : 420); };', '  const bitir = x => { setCik(true); setTimeout(() => gir(x), azHareket ? 0 : 420); };'),
    ('onClick=${bitir}>Google ile devam et</button>', 'onClick=${() => bitir()}>Google ile devam et</button>'),
    ('        : h`<button className="dg birincil tam" onClick=${bitir}>Bağlantıya tıkladım, devam</button>`}', '        : h`<button className="dg birincil tam" onClick=${() => bitir(adres)}>Bağlantıya tıkladım, devam</button>`}'),
    ('  const baslat = (a, p) => { veriSifirla(); qc.clear(); if (p) setPalet(p); setAkis(a); setTur(x => x + 1); };',
     '  const [girisli, setGirisli] = useState(false);\n  const baslat = (a, p, gl) => { veriSifirla(); qc.clear(); if (p) setPalet(p); setGirisli(!!gl); setAkis(a); setTur(x => x + 1); };'),
    ('akisSor=${tur === 0 && !ilk.akis}/>`;', 'akisSor=${tur === 0 && !ilk.akis} girisli=${girisli}/>`;'),
    ('function Uygulama({akis, palet, paletDegis, baslat, ilkSekme, akisSor}) {', 'function Uygulama({akis, palet, paletDegis, baslat, ilkSekme, akisSor, girisli}) {'),
    ('const YOK = "████";', 'const YOK = "████";\n// F13 · F1: /karsilastirma çerçevesinde (prototip gezinmesi) mi; /app sayfasının kendisinde senaryo seçici ve prototip kayıtları (Tasarım kararları) yok\nconst CERCEVE = /^\\/(karsilastirma|pb)(\\/|$)/.test(location.pathname) || window.self !== window.top;'),
    # F1 onarım 1 (şef [fc9292] · denetçi B4): Tasarım kararları (kaynak kodları D-A2 · K3 · kural 6 · P0-P4) prototip kaydı → yalnız çerçevede; /app'te giriş 0
    ('        <${Satir} ik="kitap" renk="#0A84FF" ad="Tasarım kararları" deger="Kaynak izi kimlikleri" onClick=${() => ui.push({tur: "kararlar"})}/>\n',
     '        ${CERCEVE && h`<${Satir} ik="kitap" renk="#0A84FF" ad="Tasarım kararları" deger="Kaynak izi kimlikleri" onClick=${() => ui.push({tur: "kararlar"})}/>`}\n'),
    (', ["Yardım", "yardim", "yardim"], ["Tasarım kararları", "kitap", "kararlar"]];', ', ["Yardım", "yardim", "yardim"], ...(CERCEVE ? [["Tasarım kararları", "kitap", "kararlar"]] : [])];'),
    ('        <button className="satir" onClick=${() => ui.push({tur: "kararlar"})}><span className="ikon-kutu" style=${{background: "#0A84FF"}}><${Ik} ad="kitap"/></span><span className="orta"><span>Tasarım kararları</span></span><${Ik} ad="ok" s="ok"/></button>\n',
     '        ${CERCEVE && h`<button className="satir" onClick=${() => ui.push({tur: "kararlar"})}><span className="ikon-kutu" style=${{background: "#0A84FF"}}><${Ik} ad="kitap"/></span><span className="orta"><span>Tasarım kararları</span></span><${Ik} ad="ok" s="ok"/></button>`}\n'),
    ('kararlar: {sk: "daha", v: {tur: "kararlar"}},', '...(CERCEVE ? {kararlar: {sk: "daha", v: {tur: "kararlar"}}} : {}),'),
]


# ara denetim Y7: görünür metinde iç dosya adı ve iç kural numarası (kaynak izi kalır, adı okunur olur)
UYUM_TOPLU = [('cryptohighway.md:', 'CryptoHighway kaydı · satır '), ('CLAUDE.md kural 4', 'Recla kuralı: dış aksiyon açık onay ister'),
    # F3 (2 Eki · şef fark listesi): kaynaksız kırmızı görünür yüzeyde 0 (PPB vurgusu Recla Beyni yeşili, kaynak kur_palet.PPB_KAYNAK)
    ('m.content = palet === "mevcut" ? "#F6F4EF" : "#FF0033";', 'm.content = palet === "mevcut" ? "#F6F4EF" : "#F9F9F7";'),
    ('["Tek canlı kırmızı: #FF0033", "Kullanıcı 28 Eyl 06:29: ', '["Renk: sohbet uygulaması yüzeyi × Recla Beyni vurgusu", "F3 (2 Eki fark listesi, 05:3x düzeltme): kullanıcı 29 Eyl 04:17 \\"rekla beyni calismasindaki renk paletini istiyorum ama claude iphone ile birlesmis halde\\"; zemin, kart ve yazı referans sohbet uygulamasının ölçümü, vurgu Recla Beyni turuncusu #C85A3A, durum ışığı yeşil #34C759; 1 Eki 23:06 eski kırmızı ilgisiz. Önceki söz 28 Eyl 06:29: '),
    (' Eylem rengi tek; zemin nötr, kırmızı yalnız eylemde ve ilerlemede (60·30·10).', ' Eylem rengi tek; zemin nötr, vurgu yalnız eylemde ve ilerlemede (60·30·10).'),
    ('Mevcut /app paleti anahtarda ikinci seçenek (kural 6).', 'Palet denemeleri yalnız /karsilastirma\'da; /app tek sürüm.'),
    ('["Renk: #FF0033 varsayılan, mevcut /app yan yana"', '["Renk: PPB paleti, denemeler /karsilastirma\'da"')]


def uyum_yamala(y):
    for a, b in UYUM_YAMA: y.r(a, b)
    for a, b in UYUM_TOPLU:
        if y.s.count(a) < 1: sys.exit(f'EŞLEŞME 0: {a!r}')
        y.s = y.s.replace(a, b)


# F5 (2 Eki · şef fark listesi · T18 "musteri demicez"): /app'in bütün metninde "müşteri" 0. Kelime tools/kur/f5_kelime.json'dan
#   (kaynak: AD-TABLOSU-SONUC client → iş ortağı · prospect → aday · client'ın alıcısı → alıcı/gelenler [TÜRETİLDİ]); önce özel ifadeler, kalan
#   her biçim aday'a ekiyle çevrilir; bilinmeyen ek basımı durdurur.
def musterisiz(s, tam=True):
    j = json.loads((K / 'tools/kur/f5_kelime.json').read_text())
    if tam:  # onarım turu 2: Kurallar görüntüsü satır satır anlam tablosundan (tools/kur/f5_kurallar.json); tablo motor kopyasının sha'sına bağlı
        kt = json.loads((K / 'tools/kur/f5_kurallar.json').read_text()); mk = json.loads((K / 'prototip/motor-kurallari.json').read_text())
        if kt['motor_sha256'] != mk.get('sha256'): sys.exit('F5: motor-kurallari.json değişmiş, f5_kurallar.json yeniden karar ister')
        t = {}
        for x in kt['satirlar']: t.setdefault(str(x['satir']), []).append([x['alan'], x['kaynak_kelime'], x['yeni_kelime']])
        if s.count('__F5_KURAL__') != 1: sys.exit('F5: __F5_KURAL__ yer tutucusu 1 değil')
        s = s.replace('__F5_KURAL__', json.dumps({'sha': kt['motor_sha256'], 't': t}, ensure_ascii=True, separators=(',', ':')))
    for a, b in j['ozel']:
        if a not in s and tam: sys.exit(f'F5 EŞLEŞME 0: {a!r}')
        s = s.replace(a, b)
    def cevir(m):
        ek = m.group(2)
        if ek not in j['ek']: sys.exit(f'F5 bilinmeyen ek: {m.group(0)!r}')
        return ('A' if m.group(1) == 'M' else 'a') + 'day' + j['ek'][ek]
    s = re.sub(r'([Mm])üşteri(\w*)', cevir, s)
    def buyuk(m):  # büyük harf (denetçi B12: "§9 MÜŞTERİ BULMA"): ADAY + ekin büyüğü
        ek = m.group(1).replace('İ', 'i').replace('I', 'ı').lower()
        if ek not in j['ek']: sys.exit(f'F5 bilinmeyen büyük ek: {m.group(0)!r}')
        return 'ADAY' + j['ek'][ek].replace('ı', 'I').upper()
    s = re.sub(r'MÜŞTERİ(\w*)', buyuk, s)
    assert 'üşteri' not in s and 'ÜŞTERİ' not in s and not re.search(r'(?i)m[üu]şt(?![a-zçğıöşü])', s)  # kesik kök de (C3)
    if not tam: return s
    # F14 (2 Eki · kullanıcı 28 Eyl 17:14 "Kaynak İzi diyecek ders tabiri yerine"): /app'in görünen metninde "ders" 0. Örnek işlerdeki kurs
    #   anlamı (özel ders işi) da "oturum" olur; kaynak anlamı DERS_YAMA'da Kaynak izi oldu.
    for a, b in F14_KELIME:
        if a not in s: sys.exit(f'F14 EŞLEŞME 0: {a!r}')
        s = s.replace(a, b)
    return s


F14_KELIME = [('Kaynak: Bilinc/orkestra/plan-anlik/20260928-APP-DERS.md, APP-TASARIM.md, 20260929-APP-ABC-SONUC.md ve 20260929-PROTOTIP-TALIMAT-ANALIZI/03-ANAYASA.md.',
               'Kaynak: Recla\'nın tasarım kayıtları (Kaynak İzi kararları · uygulama tasarımı · prototip anayasası).'),
              ('(APP-DERS: mobil ayrıntılar kapsam dışı)', '(Kaynak İzi kararları: mobil ayrıntılar kapsam dışı)'),
              ('4 derslik paket', '4 oturumluk paket'), ('4 derste', '4 oturumda'), ('ilk ders ücretsiz', 'ilk oturum ücretsiz'),
              ('bir deneme dersi', 'bir deneme oturumu')]


# F1 + F3 (şef [fc9292] 2 Eki): /app kaynağında kırmızı tanım 0 — kullanılmayan P0-P4 ve 'mevcut' palet blokları, taban :root kırmızıları
#   (PPB jetonları onları zaten eziyor; taban PPB değerine çekilir), RenkSerit bileşeni; yorumlardaki eski renk adı "eski kırmızı" olur.
RENK_ESLE = [('#FF9500', '#8A5A00'), ('#C76A00', '#8A5A00'), ('#FFB340', '#E8B45A'),   # iOS turuncusu · Test modu → Recla Beyni --bekle
              ('rgba(255,149,0,', 'rgba(138,90,0,'), ('rgba(255,159,10,', 'rgba(232,180,90,'),
              ('#30D158', '#34C759'),                                                     # iOS koyu yeşil → Recla Beyni --pil
              ('#1E8E3E', '#1F7A3A'), ('#248A3D', '#1F7A3A'),                             # yeşil metinler → Recla Beyni --iyi
              ('#FF3B30', '#B3261E'),                                                     # iOS kırmızısı (Bildirimler) → Recla Beyni --kotu
              ('#0066CC', '#A03F24'),                                                     # CryptoHighway karosu → Recla Beyni --vurgu-metin (beyaz harf 6,50)
              ('#0A84FF', '#5B564F'),                                                     # iOS mavisi (simgeler) → Recla Beyni --soluk
              ('#5856D6', '#1B1A17'),                                                     # iOS moru (İşletmeler) → Recla Beyni --sahne
              # C4 (şef [d03005] 2 Eki · A denetçisi 3. tur): kaynaksız nötr tonlar (iOS sistem grileri; #8E8E93/#1C1C1E'nin tek izi eski test kaydı, kaynak sayılmaz)
              ('#2B2A28', '#5B564F'), ('#8E8E93', '#5B564F'), ('#636366', '#5B564F'),     # kişi dairesi · gri simge kutuları · BM robot simgesi → Recla Beyni --soluk (beyaz 7,0)
              ('#1C1C1E', '#20201F'),                                                     # koyu karo → Claude iPhone koyu kart (pb2_katman)
              ('0 0 0 12px #555,', '0 0 0 12px #363635,')]                                # 1280 telefon çerçevesi halkası → Claude iPhone koyu ayırıcı
KIRMIZI_YOK = ('#FF0033', '#E0002E', '#AE1B39', '#FF4D6D', '#E93957', '#DA3250', '#FF3D63', '255,0,51', '#D67554', '#E5484D', '#2B2A28', '#8E8E93', '#636366', '#1C1C1E', '12px #555,')
# F3 05:3x (şef [fc9292]): izinli doygun renkler = Recla Beyni @eeab1bc3 :root ∪ Claude iPhone ölçümü (doygun olan yok); kaynak kur_palet.PPB_KAYNAK
KAYNAKLI = {'#C85A3A', '#A03F24', '#E07A57', '#F0A188', '#34C759', '#1F7A3A', '#6FC48A', '#B3261E', '#F28B82', '#8A5A00', '#E8B45A'}
def ic_izsiz(s):
    """Birleştirme onarım 1 (şef [87765c] · denetçi TEK-BIRLESTIRME-DENETCI-HUKUM §2): yayımlanan sayfanın kaynağında iç klasör yolu 0.
    TABAN gövdesinin (104ccb0) yorumları Bilinc/… yolu taşıyor; her basımda geri gelmesin diye son geçişte kısaltılır (anlam aynı)."""
    s = s.replace("(Bilinc/recla/marka/logo-ana/recla-logo-ana.svg)", "(marka: recla-logo-ana.svg)").replace("Bilinc/recla/musteriler/kendi-isi/*.md", "Recla iç kayıtları")
    s = re.sub(r"\$?/?Bilinc/(orkestra/plan-anlik/|recla/)", "", s)
    # B32 · K5 (ara yayın; şef 19:2x): /app'te kampüs klasör YOLU (Masters/…) görünmez; ders adı + K kodu kalır, anlam aynı
    for e, y in (("Liste Masters/ klasöründen ölçüldü", "Liste kampüs kayıtlarından ölçüldü"), ("(Masters/ ölçümü)", "(kampüs ölçümü)"),
                 ("liste Masters/ klasöründen ölçülür", "liste kampüs kayıtlarından ölçülür"), ("Sistem = Masters/ altındaki kampüs", "Sistem = kampüs"),
                 ("· <code>Masters/${k.klasor}</code> ", ""), ("ham kaynak kayıtlarından (Masters/)", "ham kaynak kayıtlarından"),
                 ('"kaynak":"Masters/<klasör>/Live-Captions&Screens/<Ad>', '"kaynak":"kampüs kaydı')):
        s = s.replace(e, y)
    if "Masters/" in s:
        raise SystemExit("DURDU · /app kaynağında kampüs klasör yolu (Masters/) kaldı. BASILMADI")
    if "Bilinc/" in s:
        raise SystemExit("DURDU · /app kaynağında iç klasör yolu (Bilinc/) kaldı. BASILMADI")
    return s


def kirmizisiz(s):
    s, n = re.subn(r'(?:@media[^{]*\{)?html:root\[data-pp="(?:p[0-4])"\][^{]*\{[^{}]*\}\}?|(?:@media[^{]*\{)?html:root\[data-pp="ppb"\]\[data-palet="mevcut"\][^{]*\{[^{}]*\}\}?', '', s)
    # taban 'mevcut' iç paleti (canlı /app vurgusu #AE1B39) — /app'te seçilemez
    s, m = re.subn(r'/\* ── palet: mevcut /app [^*]*\*/\n', '', s)
    s, m2 = re.subn(r'(?:@media \(prefers-color-scheme:dark\)\{)?:root\[data-palet="mevcut"\][^{]*\{[^{}]*\}\}?\n?', '', s)
    # (baş bölümü bir önceki basımdan okunur: ikinci basımda blok zaten yoktur; kalan kırmızı aşağıdaki sayımla durur)
    # koyu taban: kırmızı metin/ton/gölge → PPB koyu (Recla Beyni --iyi koyu #6FC48A, yeşil ton)
    s = s.replace('--kirmizi-metin:#FF3D63;', '--kirmizi-metin:#6FC48A;')
    s = re.sub(r'rgba\(255,0,51,', 'rgba(52,199,89,', s)
    for a, b in [('--kirmizi:#FF0033; --vurgu:#FF0033; --avatar-ust:#FF4D6D; --kirmizi-metin:#E0002E; --kirmizi-ton:rgba(52,199,89,.1);',
                  '--kirmizi:#34C759; --vurgu:#34C759; --avatar-ust:#5B564F; --kirmizi-metin:#1F7A3A; --kirmizi-ton:rgba(52,199,89,.12);'),
                 ]:
        if a not in s and b not in s: sys.exit(f'KIRMIZI EŞLEŞME 0: {a!r}')
        s = s.replace(a, b)
    i = s.find('const RenkSerit = ('); j = s.find('</div>`;\n', i)
    if i >= 0: s = s[:i] + s[j + len('</div>`;\n'):]
    s = s.replace('#FF0033', 'eski kırmızı')
    # F3 05:3x düzeltme (şef [fc9292] · denetçi B7): iki kaynakta (Claude iPhone · Recla Beyni @eeab1bc3) olmayan doygun renk 0 → en yakın anlamlı jeton
    for x, y in RENK_ESLE:
        s = re.sub(re.escape(x), y, s, flags=re.I)
    # C6 (A denetçisi 4. tur · şef [2480c3] 2 Eki: siyah toptan kabul edilmez): görünen siyah 0 — ada → Claude iPhone #0B0B0B (pb2_katman); gölge ve perdeler
    #   aynı alfayla Recla Beyni koyu zemini #121110 (beyin/index.html @eeab1bc3) — tek jeton --golge-rgb, her kullanım ona bağlı
    if s.count('--golge-rgb:') == 0:
        a0 = ':root{\n  --bg:#F2F2F7;'
        if s.count(a0) != 1: sys.exit('C6: taban :root başı bulunamadı')
        s = s.replace(a0, ':root{\n  --golge-rgb:18,17,16;  /* C6: gölge/perde jetonu = Recla Beyni koyu zemin #121110 (@eeab1bc3) */\n  --bg:#F2F2F7;')
    s = re.sub(r'rgba\(0,\s*0,\s*0,\s*', 'rgba(var(--golge-rgb),', s)
    for x, y in [('border-radius:20px;background:#000;z-index:61', 'border-radius:20px;background:#0B0B0B;z-index:61'), ('97.5%,#000)', '97.5%,#121110)')]:
        s = s.replace(x, y)
    if re.search(r'rgba\(0,\s*0,\s*0,', s): sys.exit('C6: rgba(0,0,0,…) kaldı')
    # F3 05:3x: doygunluğu > 0,25 olan her renk iki kaynaktan birinde (KAYNAKLI); değilse basım durur
    def doygun(r_, g_, b_): mx, mn = max(r_, g_, b_), min(r_, g_, b_); return mx and (mx - mn) / mx > .25
    disari = set()
    for m in re.finditer(r'#([0-9A-Fa-f]{6})\b', s):
        h = m.group(1).upper(); rgb_ = tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))
        if doygun(*rgb_) and '#' + h not in KAYNAKLI: disari.add('#' + h)
    for m in re.finditer(r'rgba?\((\d+),\s*(\d+),\s*(\d+)', s):
        rgb_ = tuple(int(x) for x in m.groups())
        if doygun(*rgb_) and '#%02X%02X%02X' % rgb_ not in KAYNAKLI: disari.add('rgb(%d,%d,%d)' % rgb_)
    if disari: print('KAYNAKSIZ DOYGUN RENK', sorted(disari)); sys.exit(1)
    kalan = [k for k in KIRMIZI_YOK if k.lower() in s.lower()]
    if kalan:
        for k in kalan:
            x = s.lower().find(k.lower()); print('KIRMIZI KALDI', k, repr(s[max(0, x - 120):x + 40]))
        sys.exit(1)
    return s


def s82_yamala(y):
    for a, b in S82_YAMA + S82_APP_YAMA: y.r(a, b)


# ── E dalgası · /app (şef Recla Move [2480c3] 2 Eki · plan-anlik/20261002-PARALEL-E-DALGASI.md · kod "app") ──
# E-ADIMI-UYGULAMA.md madde 10 (karşılama) · 11 (Aktif İşler + Onay) · 12 (menü düzeni) · 13 (kendini pazarlama) + E6 beş modül (/app/moduller)
# + E3+E4 hesaplar/roller (/app/hesaplar) + /app/runkeyboard bağı (sayfayı e-runkeyboard üretir). Menü adları kullanıcınınki (S4), değişmez; eklenenler
# onların altına/arkasına gelir. Görünür metinde "ders" yok (S15 Kaynak İzi), "müşteri" yok, iç unvan yok. Renk yalnız var(--…) jetonları (PPB).
# tools/kur/parca/*.json içindeki app_menu:true sayfalar yan menüye bağlanır (birleştirici parçaları koyunca bu üretici yeniden basar).
E_APP_CSS = '''/* E dalgası · /app (madde 10-13 · E6 · E3+E4) */
.e-cm-alt{display:flex;flex-wrap:wrap;gap:6px;padding:0 10px 8px 48px}
.e-cm-alt .cip{height:30px;font-size:14px;text-decoration:none;color:var(--etiket)}
a.cm,a.satir,a.cip{text-decoration:none;color:inherit}
.e-alt{font-size:14px;color:var(--etiket2);line-height:1.35;margin-top:-4px}
.gorev .e-odul{display:block;font-size:13px;color:var(--etiket2);font-weight:400}
.e-ilk30{display:flex;flex-direction:column;gap:8px;border-top:.5px solid var(--ayrac);padding-top:10px}
.e-ilk30 p{margin:0;font-size:14px;line-height:1.4;color:var(--etiket2)}
.e-ilk30 p b{color:var(--etiket);font-weight:600}
.e-araclar{display:flex;flex-wrap:wrap;gap:6px;align-items:center;font-size:14px;color:var(--etiket2)}
.e-araclar .cip{height:32px;font-size:14px;color:var(--etiket)}
.e-rapor{background:var(--kart);border-radius:16px;padding:14px 16px;display:flex;flex-direction:column;gap:10px}
.e-rapor-bas{font-weight:600;font-size:16px}
.e-asama{display:flex;gap:6px}
.e-asama span{flex:1;text-align:center;font-size:13px;padding:6px 4px;border-radius:10px;background:var(--dolgu);color:var(--etiket2)}
.e-asama span.bitti{color:var(--etiket)}
.e-asama span.simdi{background:var(--kirmizi-ton);color:var(--kirmizi-metin);font-weight:600}
.e-ilerleme{height:6px;border-radius:3px;background:var(--dolgu);overflow:hidden}
.e-ilerleme i{display:block;height:100%;background:var(--kirmizi)}
.e-satir{display:flex;justify-content:space-between;gap:10px;font-size:15px;width:100%;text-align:left;min-height:28px;align-items:center}
.e-satir>span{color:var(--etiket2)}
.e-satir>b{font-weight:500;text-align:right}
.e-rapor3{margin:0;padding:10px 0 0;list-style:none;display:flex;flex-direction:column;gap:8px;border-top:.5px solid var(--ayrac)}
.e-rapor3 li{display:flex;flex-direction:column;gap:2px;font-size:15px}
.e-rapor3 li b{font-size:13px;color:var(--etiket2);font-weight:600}
.e-rapor3 button{color:var(--kirmizi-metin);text-align:left;font-size:15px;min-height:28px}
.e-onay-not{display:flex;gap:10px;align-items:flex-start;font-size:14px;line-height:1.35;color:var(--etiket2);padding:0 4px}
.e-onay-not .i{width:18px;height:18px;flex:none;margin-top:1px}
.e-sonraki{display:flex;flex-wrap:wrap;gap:4px 10px;align-items:center;margin:6px 0 4px 44px;max-width:80%;padding:10px 14px;border-radius:14px;border:.5px dashed var(--ayrac);color:var(--etiket);font-size:14px;line-height:1.35;text-decoration:none}
.e-sonraki-et{font-size:12px;font-weight:600;color:var(--etiket2)}
.e-sonraki b{color:var(--kirmizi-metin);font-weight:600}
'''


def e_menu():
    """tools/kur/parca/*.json → app_menu:true sayfalar (yol · başlık). /app'in kendi alt sayfaları ve /app/runkeyboard sabit bağdır, tekrar edilmez."""
    d = K / 'tools/kur/parca'
    from kur_pb_v2_site import YAYINDAN_CEKILEN   # K10: yayından çekilen sayfa çekmecede de yok
    out, gor = [], {'/app', '/app/runkeyboard', '/app/moduller', '/app/hesaplar', '/app/mentor', *YAYINDAN_CEKILEN}
    for f in sorted(d.glob('*.json')) if d.is_dir() else []:
        for x in json.loads(f.read_text()).get('sayfalar', []):
            if x.get('app_menu') and x.get('yol') not in gor and str(x.get('yol', '')).startswith('/'):
                gor.add(x['yol']); out.append([x.get('baslik') or x['yol'], x['yol']])
    return out


E_BILESEN = '''// ── E dalgası · /app (şef [2480c3] 2 Eki · E-ADIMI madde 10-13 · E6 · E3+E4). Üretici: tools/kur/kur_tek_app.py e_app_yamala ──
const E_MODUL = [["CRM", "crm"], ["Randevu", "randevu"], ["Takvim", "takvim"], ["E-posta", "eposta"], ["Ödeme", "odeme"]];  // E6 · /app/moduller
const E_MENU = __E_MENU__;  // tools/kur/parca/*.json app_menu:true
// Ö7 Mentor (KABUL): /mentor haritasındaki "Bu adımı uygulamada aç" → /app#/adim/N; adım kartları gerçek alt sayfada (/app/mentor)
const E_MENTOR = () => { const m = /^#\/adim(?:\/(\d{1,2}))?$/.exec(location.hash); if (m) location.replace("/app/mentor" + location.hash); };
E_MENTOR(); addEventListener("hashchange", E_MENTOR);
// madde 10 · K867 küçük iş + ödülü [ödül metni TÜRETİLDİ]
const E_ODUL = ["Ödülü: ilk aday listen", "Ödülü: ilk mesajın gitmeye hazır", "Ödülü: mesajlar senin adresinden gider"];
// madde 12 · K1484 kart yardımcısı (üstüne gelince açıklama) [metin TÜRETİLDİ]
const E_HUNI = {"Bulundu": "Robotun bulduğu aday sayısı", "Ulaşıldı": "İlk mesajı gitmiş aday", "Cevap": "Cevap vermiş aday", "Kazanıldı": "İş ortağın olmuş aday"};
// madde 10 · K646 · K647 · K650: ilk sonucun zamanı (Recla için ölçülmedi ████) + araçlar eline verilir
function E_Ilk30() {
  const ui = useUI();
  return h`<div className="e-ilk30" data-k="K646 K647 K650">
    <p><b>İlk sonuç ne zaman?</b> Recla için henüz ölçülmedi ████. Kaynak İzi'ne göre ilk para çoğu işte 2-6 hafta sürer.</p>
    <div className="e-araclar"><span>Araçların hazır:</span><a className="cip" href="/app/moduller#/crm">CRM ve randevu</a><button className="cip" onClick=${() => ui.git("onay")}>Onay</button><button className="cip" onClick=${() => ui.push({tur: "sohbetler"})}>${ETIKET.aktif}</button></div>
  </div>`;
}
// madde 11 · K1645-K1648 · K668: aşama · ilerleme · son güncelleme · teslim kanıtı + "ne yaptık → ne öğrendik → sonraki hamle". Hepsi işin kendi kaydından (kurulum · onay · cevap · çıktı).
function E_AktifRapor() {
  const ui = useUI(); const {data: kur} = useKurulum(); const {data: onay} = useOnaylar(); const {data: cev} = useCevaplar();
  const k = kur || [], bitti = k.filter(x => x.tamam).length, u = id => (k.find(x => x.id === id) || {}).tamam;
  const asama = u("u5") ? 2 : u("u1") ? 1 : 0, o = (onay || []).length, c = (cev || []).length, cik = ui.is.ciktilar || [];
  const son = ((db && db.sohbet) || [])[0];
  return h`<section className="e-rapor" aria-label="İşin durumu" data-k="K1645 K1646 K1647 K1648 K668">
    <div className="e-rapor-bas">${ui.is.ad}</div>
    <div className="e-asama" aria-label="Aşama">${["Başlangıç", "Plan", "Kurulum"].map((a, i) => h`<span key=${a} className=${i < asama ? "bitti" : i === asama ? "simdi" : ""} aria-current=${i === asama ? "step" : null}>${a}</span>`)}</div>
    <div className="e-ilerleme" title="Kurulum listesinde biten adım / bütün adım"><i style=${{width: (k.length ? Math.round(bitti / k.length * 100) : 0) + "%"}}></i></div>
    <div className="e-satir"><span>İlerleme</span><b>${bitti}/${k.length} adım</b></div>
    <div className="e-satir"><span>Son güncelleme</span><b>${son ? son.saat : "Henüz yok"}</b></div>
    <button className="e-satir" onClick=${() => ui.push({tur: "isler"})}><span>Teslim kanıtı</span><b>${cik.length ? cik.length + " çıktı →" : "Henüz yok"}</b></button>
    <ol className="e-rapor3">
      <li><b>Ne yaptık</b><span>${cik.length ? cik[0][0] : "Henüz bir şey çıkmadı."}</span></li>
      <li><b>Ne öğrendik</b><span>${c ? c + " cevap geldi." : "Henüz cevap yok."}</span></li>
      <li><b>Sonraki hamle</b>${o ? h`<button onClick=${() => ui.git("onay")}>${o} taslak onayını bekliyor →</button>` : ui.is.yol ? h`<span>Yeni taslak gelince Onay'a düşer.</span>` : h`<button onClick=${() => ui.paraAc()}>MONEY IN yolunu seç →</button>`}</li>
    </ol>
  </section>`;
}
// madde 13 · K1681 (acıya bağlı) · K1222 (ekleyen, yerine geçmeyen) · K1541: her cevabın sonunda platformda açılabilecek sıradaki değer. Fiyat ve indirim yok (kullanıcı kararı 5.000 $/ay).
function E_Sonraki() {
  const d = db || {}, c = (d.cevap || []).length, o = (d.onay || []).length, m = (d.musteri || []).length;
  const [ne, ad, yol] = c ? ["Cevap verenlerle görüşme gününü ayarla.", "Randevu", "randevu"] : o ? ["Onayladığın mesajlar senin adresinden gitsin.", "E-posta", "eposta"] : m ? ["Adaylarını tek listede takip et.", "CRM", "crm"] : ["İş ortağın ödeyince burada görürsün.", "Ödeme", "odeme"];
  return h`<a className="e-sonraki" href=${"/app/moduller#/" + yol} data-k="K1681 K1222 K1541"><span className="e-sonraki-et">Sırada</span><span>${ne}</span><b>${ad} →</b></a>`;
}
'''


# ── B49 kalan SAHTE öğeler (SAHTE-OGELER §1 · plan M7 "gerçek veri; veri yoksa akış durdu; sahte canlılık yok") ──
# Her öğe: gerçek kaynağa bağlanır ya da ekranda "örnek" yazar ya da kalkar. ÖRNEK ve DONUK sınıflarına dokunulmaz.
#   S03 günlük hedef sabit 2 değil: Onay'daki bekleyen taslak sayısından (bugün onaylanan + bekleyen).
#   S05 MONEY IN yolu adayları/taslakları ve Yenile taslağı: "örnek" yazar, robot aramış gibi konuşmaz.
#   S07 sistem robotları: hâl (bekliyor/boşta) okunmuyor → hâl simgesi ve "seni bekliyor" kalkar. B54: robot adında "prototip" 0.
#   S08 araçlar: bağlantı durumu kayıttan okunmuyor → "Bağlı" iddiası 0, sayaç "araç" sayar.
#   S11 Onay sonrası "Geri al": giden ileti geri alınamaz → yalnız "atla"da kalır.
#   S13 cevap türü ve öneri "örnek" yazar; takvim bağlı değil → "takvime eklendi" 0.
#   S14 B kurulum satırları ve 3 fikir: "örnek" yazar.
#   S24 Yeniden · Kısalt · Daha agresif · Somutlaştır: sayfa içi metin dönüşümü → çıkan metin "örnek" işaretli.
#   S25 takip metni: sabit kalıp → taslakta "örnek kalıp" yazar ("Örn:" yer tutucuları kalır).
B49_YAMA = [
    ('hedef: Math.min(g0.hedef, g0.onay + bekleyen.length)', 'hedef: g0.onay + bekleyen.length', 1),
    ('kime: "Caferağa Kuaför", ', 'kime: "Caferağa Kuaför (örnek)", ', 1),
    ('metin: `Seçildi. ${musteri.length} örnek aday çıkardım, her birine neden uygun olduğunu not ettim. İlk mesajları yazdım.`',
     'metin: `Seçildi. Aşağıdakiler örnek: ${musteri.length} aday ve ilk mesaj taslakları bu yol için hazır kalıp, robot arama yapmadı. Gerçek sürümde adayları robot bulur, mesajları robot yazar.`', 1),
    ('ozet: "Seni bekliyor. Açılış sözü: oturumu, robotları ve planı canlandırır."', 'ozet: "Açılış sözü: oturumu, robotları ve planı canlandırır."', 1),
    ('tip: {ad: "Tip prototipi robotu", kisa: "TP",', 'tip: {ad: "Tip robotu", kisa: "TR",', 1),
    ('ozet: "Seni bekliyor · portal kartı"', 'ozet: "Portal kartı"', 1),
    ('const OPERASYON = [["Recla Move", "Robotları ve planı canlandırır · seni bekliyor", "bekliyor"], ["Üç İlke robotu", "Log · recla.app · MONEY IN", "bosta"], ["Tip prototipi robotu", "Ana sayfa · /app", "bosta"], ["Portföy portal robotu", "Seni bekliyor · portal kartı", "bekliyor"]',
     'const OPERASYON = [["Recla Move", "Robotları ve planı canlandırır", null], ["Üç İlke robotu", "Log · recla.app · MONEY IN", null], ["Tip robotu", "Ana sayfa · /app", null], ["Portföy portal robotu", "Portal kartı", null]', 1),
    ('"Tip prototipi robotu": "tip"', '"Tip robotu": "tip"', 1),
    (': DURUM_IK[d]}</button>`)}', ': null}</button>`)}', 1),
    ('Dokun: robot seçilir, çekmecede adı yazar. Yeşil nokta: seni bekliyor · boş halka: boşta. Çalışma durumu bu ekranda canlı akıştan okunmuyor; dönen simge yalnız gerçek iş sürerken.',
     'Dokun: robot seçilir, çekmecede adı yazar. Robotların hâli bu ekranda okunmuyor; o yüzden hâl simgesi yok.', 1),
    ('["wa", "WhatsApp", "Bağlı · test modu", true]', '["wa", "WhatsApp", "Bağlantı durumu kayıttan okunmuyor", false]', 1),
    ('["posta", "Resend", "Gönderen adresi doğrulandı", true]', '["posta", "Resend", "Gönderen adresi · durum kayıttan okunmuyor", false]', 1),
    ('deger=${ARACLAR.length + " bağlantı"}', 'deger=${ARACLAR.length + " araç"}', 1),
    ('      yesil: tur === "onay",\n      geriAl: async () => {', '      yesil: tur === "onay",\n      geriAl: tur === "onay" ? null : async () => {', 1),
    ('"Perşembe 14:00 takvime eklendi"', '"Takvim bağlı değil: randevu eklenmedi"', 2),
    ('<b>Recla öneriyor</b>', '<b>Recla öneriyor · örnek</b>', 1),
    ('"Örnek adaylar çıkarıldı · 3\'ü ilk sırada", "İlk 3 mesaj taslağı Onay\'da"', '"Örnek adaylar · robot arama yapmadı", "İlk 3 mesaj taslağı Onay\'da · örnek"', 1),
    ('ekle({kim: "r", metin: DONUSUM[mod](metin)});', 'ekle({kim: "r", metin: DONUSUM[mod](metin) + "\\n\\n(örnek: bu dönüşümü sayfa yaptı, robot değil)"});', 1),
    ('metin: TAKIP_METIN(ui.is), neden: "3+ gündür cevap yok · örnek"', 'metin: TAKIP_METIN(ui.is), neden: "3+ gündür cevap yok · örnek kalıp"', 1),
]


def b49_yamala(y):
    for eski, yeni, n in B49_YAMA:
        y.r(eski, yeni, n)


def e_app_yamala(s):
    y = Yama(s)
    # Onarım 1 (denetçi madde 3 · hafıza abonelik-dili): "bakım" yok, aylık abonelik
    # 'aylık bakım' → 'aylık abonelik' kaynakta (tek_app.src.js:33, birleştirme onarım 1); burada ikinci kez değiştirilmez
    # bileşenler Cekmece'nin önüne
    y.r('function Cekmece({acik}) {', E_BILESEN.replace('__E_MENU__', json.dumps(e_menu(), ensure_ascii=False)) + 'function Cekmece({acik}) {')
    # madde 12 + E6: yan menüde Sistemler'in altında beş modül (kullanıcının adı "Sistemler" değişmez; E6 SONUC §3 "Beş modül Sistemler altında")
    a = 'git({tur: "sistemler"})} tabIndex=${t}><${Ik} ad="sistem"/>Sistemler<span className="say">${is.sistemler.length}</span></button>'
    y.r(a, a + '\n      <div className="e-cm-alt" aria-label="Sistemler · beş modül">${E_MODUL.map(([ad, yol]) => h`<a key=${yol} className="cip" href=${"/app/moduller#/" + yol} tabIndex=${t}>${ad}</a>`)}</div>')
    # /app/runkeyboard (e-runkeyboard üretir) + parça sayfaları: Aktif İşler listesinin ardından, menü adlarının sırası bozulmaz
    #   B55-G2: Recla Beyni bandının "Recla Beyni →" bağlantısı /app'te gizli (.bb-alt) → /beyin yan menüde tıklanır satır
    y.r('    </nav>\n    <div className="cekmece-alt"', '''      <a className="cm" href="/app/runkeyboard" tabIndex=${t}><${Ik} ad="hiz"/>The Run Keyboard</a>
      <a className="cm" href="/beyin" tabIndex=${t}><${Ik} ad="site"/>Recla Beyni</a>
      ${E_MENU.map(([ad, yol]) => h`<a key=${yol} className="cm gecmis" href=${yol} tabIndex=${t}><${Ik} ad="site" st=${{width: 20, height: 20, color: "var(--etiket2)"}}/><span style=${{flex: 1}}>${ad}</span></a>`)}
    </nav>\n    <div className="cekmece-alt"''')
    # madde 12 · K1497: her gün kullanılmayan yönetim işleri sol menüde değil, profil (Daha) menüsünde
    a = 'ad="İşletmeler" deger=${ui.isler.length + " iş"} onClick=${() => ui.isSeciciAc()}/>'
    y.r(a, a + '''
        <a className="satir" href="/app/hesaplar" data-k="K1497"><span className="ikon-kutu" style=${{background: "#5B564F"}}><${Ik} ad="kalkan"/></span><span className="orta"><span>Hesaplar ve roller</span></span><span className="deger">Yönetici · işletme sahibi<${Ik} ad="ok" s="ok"/></span></a>
        <a className="satir" href="/app/moduller"><span className="ikon-kutu" style=${{background: "var(--kirmizi)"}}><${Ik} ad="takvim"/></span><span className="orta"><span>Beş modül</span></span><span className="deger">CRM · randevu · ödeme<${Ik} ad="ok" s="ok"/></span></a>''')
    # madde 10 · karşılama: ilk 30 günün üç adımı + ödülü + ilk sonuç zamanı + araçlar (başlık "Başlangıç adımları" mevcut /app'ten, korunur)
    a = '<div className="baslangic"><div className="baslangic-ust">Başlangıç adımları<span>${adimlar.filter(a => a[1]).length}/3</span></div>'
    y.r(a, a + '<div className="e-alt" data-k="K646 K867">İlk 30 günde bu üç şeye bak. Her adım küçük; bitince ödülünü hemen görürsün.</div>')
    a = '.map(([ad, ok, f]) => h`<button key=${ad} className=${"gorev" + (ok ? " tamam" : "")} style=${{textAlign: "left"}} disabled=${ok} aria-label=${ok ? ad + " · tamam" : ad} onClick=${() => ok ? null : f()}><span className="cember"><${Ik} ad="tik"/></span><span>${ad}</span>'
    y.r(a, a.replace('([ad, ok, f])', '([ad, ok, f], ei)').replace('<span>${ad}</span>', '<span>${ad}${!ok && h`<small className="e-odul">${E_ODUL[ei]}</small>`}</span>'))
    y.r('</div></div>\n      <${KarsilaDurum}/>', '</div><${E_Ilk30}/></div>\n      <${KarsilaDurum}/>')
    # madde 12 · K1484/K1487: huni kartında sayının ne olduğu üstüne gelince yazar
    y.r('className="kd-huni-sat" key=${ad}', 'className="kd-huni-sat" key=${ad} title=${E_HUNI[ad]}')
    # madde 11 · Aktif İşler: işin durumu ve raporu listenin üstünde
    y.r('<div className="icerik" style=${{gap: 12}}>', '<div className="icerik" style=${{gap: 12}}>\n      <${E_AktifRapor}/>')
    # madde 11 · Onay: geri dönüşsüz iş insan onayından geçer (K1760 · K1492)
    a = '<div className="grup-bas"><span>Bekleyen taslaklar</span>'
    y.r(a, a.replace('<div className="grup-bas">', '<div className="e-onay-not" data-k="K1648 K1760 K1492"><${Ik} ad="kilit"/><span>Geri dönüşü olmayan her iş (gönderim, yayın, ödeme) önce burada senin onayını bekler.</span></div>\n        <div className="grup-bas">'))
    # madde 13 · konuşmanın sonunda platformda sıradaki değer
    a = '${!ilk && !liste.some(m => !m.gun)'
    y.r(a, '${!yaziyor && liste.some(m => m.kim === "r" && !m.kart) && h`<${E_Sonraki}/>`}\n        ' + a)
    # alt ekranlar Claude iPhone gezinme çubuğuyla: ortada 17 px başlık, bulanık çubuk; sola dayalı büyük başlık ve iş bandı yok
    y.r('function Sayfa({baslik, sol, sag, yenile, kucuk, sinif, children, altKisim}) {\n  const ui = useUI();',
        'function Sayfa({baslik, sol, sag, yenile, kucuk, sinif, children, altKisim}) {\n  const altEkran = !kucuk; kucuk = true;\n  const ui = useUI();')
    y.r('${ui && ui.is && h`<${IsBant} ', '${!altEkran && ui && ui.is && h`<${IsBant} ')
    # İşletmeler sayfası: tasarım notu kullanıcıya görünmez
    s, n = re.subn(r'\n    <div className="ders-not">Yer: sol menünün en üstü · [^\n]*?</div>(?=\n  </div>`;\n\}\nfunction YonetSayfa)', '', y.s)
    if n != 1: sys.exit(f'e_app_yamala: İşletmeler notu {n} (1 beklenir)')
    y.s = s
    # kural 12: karşılamadaki durum noktası yalnız son hareket bugünse yeşil; değilse içi boş gri ve "akış durdu"
    y.r('<span className="canli-nokta" style=${{width: 7, height: 7, borderRadius: "50%", background: "var(--yesil)"}}></span>',
        '<span className="canli-nokta" data-canli=${bugunCanli(is) ? "1" : "0"} style=${bugunCanli(is) ? {width: 7, height: 7, borderRadius: "50%", background: "var(--yesil)"} : {width: 7, height: 7, borderRadius: "50%", boxSizing: "border-box", background: "transparent", border: "1.5px solid var(--etiket2)"}}></span>')
    y.r('${is.durum || "yeni kuruldu"} · ${onay ? onay.length : "…"} taslak bekliyor</span>', '${is.durum || "yeni kuruldu"}${bugunCanli(is) ? "" : " · akış durdu"} · ${onay ? onay.length : "…"} taslak bekliyor</span>')
    y.r('const DONUSUM = {', 'const bugunCanli = is => !!(is && is.son_hareket) && is.son_hareket === new Date().toLocaleDateString("sv-SE", {timeZone: "Europe/Istanbul"});\nconst DONUSUM = {')
    # kaynaksız öğeler: seri kaydı yok (seri · XP kalkar) · sürüm denetimi yok (sahte "3.0.1" kalkar) · sabah özetine açılış saati basılmaz
    y.r('\n        <span className="seri"><${Ik} ad="ates"/>${seri} gün seri</span>', '')
    _n = len(re.findall(r'\n        <\$\{Satir\} ik="ates" renk="[^"]+" ad="Seri ve görevler"[^\n]*/>', y.s))
    if _n != 1: sys.exit(f'EŞLEŞME {_n}≠1: Seri ve görevler satırı')
    y.s = re.sub(r'\n        <\$\{Satir\} ik="ates" renk="[^"]+" ad="Seri ve görevler"[^\n]*/>', '', y.s)
    y.r('\n  const xp = g ? Math.min(100, Math.round(((g.onay + 7) / 12) * 100)) : 0;', '')
    y.r('const surum = async () => { setD(true); await bekle(900); setD(false); ui.bildir("Yeni sürüm hazır: 3.0.1", {eylemAd: "Yenile", eylem: () => ui.bildir("Güncellendi · Recla 3.0.1", {yesil: true})}); };',
        'const surum = () => ui.bildir("Sürüm denetimi bağlı değil · sayfa her açılışta yayındaki sürümü yükler");')
    y.r('saat: ACILIS_SAAT, okunmamis: 1}', 'saat: "", okunmamis: 1}')
    y.r('{gun: "Bugün " + ACILIS_SAAT}', '{gun: "Bugün"}')
    b49_yamala(y)
    return y.s


def son_donusum(s):
    """Basımın son adımı: görünür metindeki iç işaretler okunur karşılığa döner (gizlilik.kaynak_turu 'türetildi' geleneği)."""
    # tek etiket kümesi: kullanılmayan ikinci seçenek dalı (ETIKET_DERS · ETIKET_KIP) kalkar
    e0 = ('const ETIKET_SEN = {ad: "Senin adların", aktif: "Aktif İşler", ciktilar: "İşler", yeni: "Yeni iş"};\n'
          'const ETIKET_DERS = {ad: "Ders türevi", aktif: "Şu an çalışılanlar", ciktilar: "Çıktılar", yeni: "Yeni sohbet"};\n'
          'const ETIKET_KIP = "sen";\n'
          'const ETIKET = ETIKET_KIP === "ders" ? ETIKET_DERS : ETIKET_SEN;\n')
    if s.count(e0) != 1: sys.exit('son_donusum: ETIKET bloğu 1 değil')
    s = s.replace(e0, 'const ETIKET = {aktif: "Aktif İşler", ciktilar: "İşler", yeni: "Yeni iş"};\n')
    # B61: görünür metinde "ders" sözü 0 (örnek işletmenin cümlesi: kurs)
    if s.count('"Derslerde gerçek piyasa verisiyle pratik zor.') != 1: sys.exit('son_donusum: Derslerde cümlesi 1 değil')
    s = s.replace('"Derslerde gerçek piyasa verisiyle pratik zor.', '"Kurslarda gerçek piyasa verisiyle pratik zor.')
    # motordaki bölüm adı (ai-automation §13 TEKNİK KATMAN)
    s = s.replace('"Bölüm 13 Prototip / araç"', '"Bölüm 13 Teknik katman"')
    # iç işaret [TÜRETİLDİ …] → "örnek · kaynak izi yok"; dizgi başında ya da "· " sonrası düz, metin içinde parantezli
    s = s.replace('y.ders.includes("TÜRETİLDİ")', '/^örnek fikir · kaynak izi yok|örnek · kaynak izi yok/.test(y.ders)')
    s = s.replace('"[TÜRETİLDİ] örnek fikir · ', '"örnek fikir · kaynak izi yok · ')
    s = re.sub(r'(?<=["`])\[TÜRETİLDİ\]|(?<=· )\[TÜRETİLDİ\]', 'örnek · kaynak izi yok', s)
    s = re.sub(r'\[TÜRETİLDİ(?: · [^\]]+)?\]', '(örnek · kaynak izi yok)', s)
    # B63: kaynak etiketinde kampüs adı yok ("Strategic Marketing Bölüm 9" → "Bölüm 9"; tools/kur/kur_kampus.py)
    from kur_kampus import kampus_sil
    return kampus_sil(s)


# ── A20 · görünür dürüstlük etiketi "örnek" ile: ekranda "prototip" kelimesi 0 ──
# Her etiket aynı anlamı "Örnek" ile söyler (örnek veri, hesap açılmaz, dosya yüklenmez …). Sayım kapılı: eşleşme tutmazsa DURUR.
# Kapsam dışı (ekranda görünmez ya da yalnız karşılaştırma çerçevesinde): /prototip/ dosya yolları, motor kimliği "tip-prototip",
# gezinme anahtarı "prototip" ve çerçeveye bağlı "Prototip: akış ve renk" satırı, PALET bloğunun CSS yorumu.
ORNEK_ETIKET = [
    ('>Prototip · örnek veri, gerçek kurum değil<', '>Örnek veri · gerçek kurum değil<', 1),
    ('>Prototip · örnek veri<', '>Örnek veri<', 1),
    ('>Prototip · adaylar örnek, gerçek kişi ya da kurum değil<', '>Örnek adaylar · gerçek kişi ya da kurum değil<', 1),
    ('Prototipte bu cevap örnek: gerçek sürümde robotun motoru yazar.', 'Bu cevap örnek: gerçek sürümde robotun motoru yazar.', 1),
    ('alt: "Prototip · gerçek kurum değil"', 'alt: "Örnek · gerçek kurum değil"', 1),
    ('Prototip: gerçek kurum değil.`', 'Örnek: gerçek kurum değil.`', 1),
    ('"bağlandı"} · prototip`', '"bağlandı"} · örnek`', 1),
    ('>Prototip · gerçek bağlantı yapılmaz<', '>Örnek · gerçek bağlantı yapılmaz<', 1),
    (': "Prototip"}</div>', ': "Örnek"}</div>', 1),
    ('ui.bildir("Prototip: istek gönderilmedi")', 'ui.bildir("Örnek: istek gönderilmedi")', 1),
    ('prototip anayasası', 'uygulama anayasası', 8),
    ('Prototip gezinme için sekme çubuğunu hep gösterir.', 'Bu örnekte gezinme için sekme çubuğu hep görünür.', 1),
    ('Sayfa okunur: ne sattığın, fiyat, yorumlar. Prototip gerçek tarama yapmaz.', 'Sayfa okunur: ne sattığın, fiyat, yorumlar. Örnek: gerçek tarama yapılmaz.', 1),
    ('████ · prototip tarama yapmaz; gerçek sürümde', '████ · örnek: tarama yapılmaz; gerçek sürümde', 1),
    ('· prototip hiçbir siteye bağlanmaz</div>', '· bu örnek hiçbir siteye bağlanmaz</div>', 1),
    ('>Prototip: dosya yüklenmez, yalnız adı mesaja eklenir<', '>Örnek: dosya yüklenmez, yalnız adı mesaja eklenir<', 1),
    ('Prototip: cevap üretilmez; derinlik yalnız arayüz.', 'Örnek: cevap üretilmez; derinlik yalnız arayüz.', 1),
    ('ui.bildir("Prototip: kamera açılmaz")', 'ui.bildir("Örnek: kamera açılmaz")', 1),
    ('<small>prototipte okunmaz</small>', '<small>örnekte okunmaz</small>', 1),
    ('>Prototip: dosya yüklenmez, kamera açılmaz; yalnız arayüz.<', '>Örnek: dosya yüklenmez, kamera açılmaz; yalnız arayüz.<', 1),
    ('>Prototip: hesap bilgisi gösterilmez.<', '>Örnek: hesap bilgisi gösterilmez.<', 1),
    ('<span>Prototip: bağlantı gönderilmedi. Gerçek uygulamada', '<span>Örnek: bağlantı gönderilmedi. Gerçek uygulamada', 1),
    ('>Prototip · hesap açılmaz, giriş yapılmaz<', '>Örnek · hesap açılmaz, giriş yapılmaz<', 1),
    ('"prototip: gerçek tarama yok · örnek"', '"örnek: gerçek tarama yok"', 1),
    ("<span>Tek prototip · /app'in kendisi. Telefonda tam ekran.</span>", '<span>Örnek veriyle çalışır. Telefonda tam ekran.</span>', 1),
    ('`prototip veritabanına bağlı değil (motor-kurallari.json', '`örnek: veritabanına bağlı değil (motor-kurallari.json', 1),
]
PROTOTIP_MUAF = re.compile(r'/prototip/|tip-prototip|prototip: \{sk: "daha"\}|d === "prototip"|Prototip: akış ve renk|PALET PROTOTİPİ|#a-prototip')


def ornek_etiket(s):
    for eski, yeni, n in ORNEK_ETIKET:
        c = s.count(eski)
        if c != n: sys.exit(f'DURDU · A20 örnek etiketi: {eski[:60]!r} {c} (beklenen {n})')
        s = s.replace(eski, yeni)
    return s


def prototip_gorunur(s):
    """Basılı sayfada muaf olmayan "prototip" geçişleri (harf duyarsız); boş liste = A20 tutar."""
    t = PROTOTIP_MUAF.sub(' ', s)
    return [t[max(0, m.start() - 40):m.end() + 40] for m in re.finditer(r'(?i)prototip|PROTOT[İI]P', t)]


def kur(kampus):
    # KİKS §EO · §EQ (19 Eki 2026): app/index.html artık claude.ai anatomili tek kabuk, elle tutulur; bu üretici eski kabuğu basar → yazma 0
    sys.exit('EMEKLİ · app/index.html tek kabuk (KİKS §EO); eski kabuk üreticisi yazmaz')
    simdi = ISKELET_RE.sub(KOK_DIV, (K / 'app/index.html').read_text())
    simdi = re.sub(r'<style id="app-ilk-css">.*?</style><script id="app-ilk-js">.*?</script>', '', simdi, flags=re.S)
    taban = git_dosya(TABAN, 'app/index.html')
    assert simdi.count(KOK_DIV) == 1 and taban.count(KOK_DIV) == 1
    bas = simdi[:simdi.index(KOK_DIV)]
    bas = re.sub(r'<style id="' + CSS_ID + r'">.*?</style>\n?', '', bas, flags=re.S)
    bas = bas.replace('<title>Recla Prototip 4</title>', '<title>Recla · satış robotu</title>').replace('<meta name="theme-color" content="#FF0033">', '<meta name="theme-color" content="#F9F9F7">').replace('<meta name="theme-color" content="#F9F9F7">\n', '<meta name="theme-color" content="#F9F9F7">\n<meta name="theme-color" media="(prefers-color-scheme: dark)" content="#151515">\n') if '#151515">' not in bas else bas
    # onarım turu 1 (denetçi B11): açık meta yalnız açık temada; koyuda #151515 (ilk eşleşen meta kazanır)
    bas = bas.replace('<meta name="theme-color" content="#F9F9F7">', '<meta name="theme-color" media="(prefers-color-scheme: light)" content="#F9F9F7">')
    assert bas.count('<title>Recla · satış robotu</title>') == 1
    govde = ilk_ekran(e_app_yamala(govde_yamala(taban[taban.index(KOK_DIV):], parcalar(), kampus)))
    css = (K / 'tools/kur/tek_app.src.css').read_text()
    bas = re.sub(r'<header class="app-ust">.*?</script>\n', '', bas, flags=re.S)
    bas = erisim_tekle(bas)
    assert bas.count('<meta charset="utf-8">') == 1
    bas = bas.replace('<meta charset="utf-8">', '<meta charset="utf-8">' + ILK_BAS)
    tam = ic_izsiz(kirmizisiz(musterisiz(bas + '<style id="' + CSS_ID + '">\n' + css + APP_UST_CSS + E_APP_CSS + ILK_CSS + '</style>\n' + APP_UST + govde)))   # birleştirici: ic_izsiz (Bilinc/ · Masters/) e-app gizlilik hattıyla tek yolda
    # GİZLİLİK (şef [2480c3] 2 Eki 18:1x): bu üreticinin bastığı kısımda yorum 0; bütün dosyada iç yol · saat damgası · commit kısaltması 0 (tools/kur/gizlilik.py)
    import gizlilik
    i = tam.index('<style id="' + CSS_ID + '">')
    # baş blok da süzülür (şef 18:3x "baş bloktaki // iç yorumlar yayında 0"): <!--rc-proto--> ve PALET işareti kalır (başka üreticiler bloklarını onlarla bulur)
    #   PALET bloğu (işaretten </style>'a) kur_ppb'nindir, bayt bayt onun basımı kalır (test/ppb-palet: "basılı hâl üreticiyle aynı"); öncesi ve sonrası süzülür
    bas_ = tam[:i]; pb = bas_.find('\n/* ── PALET PROTOTİPİ')
    if pb >= 0:
        pe = bas_.index('</style>', pb)
        bas_ = gizlilik.blok_gizle(bas_[:pb], html_yorum=False) + bas_[pb:pe] + gizlilik.blok_gizle(bas_[pe:], html_yorum=False)
    else:
        bas_ = gizlilik.blok_gizle(bas_, html_yorum=False)
    tam = ornek_etiket(son_donusum(gizlilik.metin_gizle(bas_ + gizlilik.blok_gizle(tam[i:]))))
    kalan = {k: v for k, v in gizlilik.tara(tam).items() if v}
    if kalan: sys.exit(f'GİZLİLİK: iz kaldı {kalan}')
    if re.search(r'ParaTabaka|paraAc|yolSec|TOKEN_YOK', tam):
        sys.exit('KİKS §DL4: /app yol seçim paneli basılmaz (taban gövdesi paneli taşıyor); /app/index.html yazılmadı')
    (K / 'app/index.html').write_text(tam)


# ── Gezin haritası (/prototip/serit.js): /app A·B·C ekranları, kullanıcının adlarıyla ──
APP_HARITA = [
    ('A · İşi var: CryptoHighway (Satoshi\'s Keyboard içinde proje)', None),
    ('B · Hiçbir şeyi olmayan yeni üye', [('Giriş', 'b'), ('Karşılama · 3 adım', 'b-karsilama'), ('3 iş fikri', 'b-fikir'), ('İş kuruluyor', 'b-kuruluyor')]),
    ('C · Hazır işini bağlayan üye', [('Giriş', 'c'), ('İşini bağla', 'c-karsilama'), ('Tarama · gerçek/örnek', 'c-tarama'), ('İşini böyle anladım', 'c-anladim'), ('İlk 3 taslak', 'c-taslaklar')]),
]


def serit(surum=None):
    yapi = K / 'prototip/serit.js'
    v = json.loads(VERI.search(yapi.read_text()).group(1))
    a = [list(x) for x in v['harita']['app'][0][1]]
    a = [x for x in a if x[1] != 'a-sohbetler']
    for x in a: x[0] = musterisiz(x[0], False) if 'üşteri' in x[0] else x[0]  # F5: Gezin haritasında da "müşteri" 0 (Müşteriler → Adaylar)
    i = next(j for j, x in enumerate(a) if x[1] == 'a-konusma')
    if not any(x[1] == 'a-aktifisler' for x in a): a.insert(i + 1, ['Aktif İşler', 'a-aktifisler'])
    if not any(x[1] == 'a-sistemsec' for x in a):
        j = next(j for j, x in enumerate(a) if x[1] == 'a-ekle'); a[j:j] = [['████ seç', 'a-sistemsec'], ['Bağlam ekle', 'a-baglam']]
    v['harita']['app'] = [[APP_HARITA[0][0], a]] + [[g, [list(x) for x in e]] for g, e in APP_HARITA[1:]]
    v['surum']['kaynak']['app'] = 'TEK /app (P4 v2 + A·B·C + PB v2 yazma kutusu · ADIM 3)'
    if surum: v['surum']['sha'], v['surum']['saat'] = surum
    t = (K / 'tools/kur/serit.src.js').read_text(); assert t.count('__VERI__') == 1
    yapi.write_text(t.replace('__VERI__', json.dumps(v, ensure_ascii=False, separators=(',', ':'))))
    return v


# ── statik sınama: basılı /app'te olması ve olmaması gerekenler ──
def tr_kucuk(t):  # toLocaleLowerCase('tr') karşılığı: İ → i, I → ı
    return t.replace('İ', 'i').replace('I', 'ı').lower()


def katla(t):  # rcTrKatla karşılığı (CLAUDE.md §2): İ · I · ı · i → i, aksan silinir · boşluk dizisi tek boşluk (satır kırığı arası kaçmaz)
    import unicodedata
    t = unicodedata.normalize('NFD', re.sub('[İIı]', 'i', re.sub(r'\s+', ' ', t)))
    return ''.join(c for c in t if not unicodedata.combining(c)).lower()


def sonsuz_acik(s):
    """S5-1: 'animation: … infinite' kuralı olan her seçici için, ondan SONRA aynı seçiciyi taşıyan ve tur sayısını sonlu yapan
    (animation-iteration-count: N · animation: none · sonsuz olmayan kısaltma) bir kural var mı? Olmayan seçicileri döndürür.
    prefers-reduced-motion bloğundaki kurallar ezme sayılmaz (hareket azaltma kapalıyken geçersiz)."""
    css = re.sub(r'/\*.*?\*/', '', s, flags=re.S)
    css = re.sub(r'@media \(prefers-reduced-motion:reduce\)\{(?:[^{}]*\{[^{}]*\})*[^{}]*\}', '', css)
    kurallar = [(m.start(), [x.strip() for x in m.group(1).split(',')], m.group(2)) for m in re.finditer(r'([^{}]+)\{([^{}]*)\}', css)]
    acik = []
    for i, (_, secler, govde) in enumerate(kurallar):
        if not re.search(r'(?:^|;)\s*animation\s*:[^;]*\binfinite\b', govde): continue
        for sec in secler:
            ezen = [g for _, ss, g in kurallar[i + 1:] if sec in ss and re.search(r'animation-iteration-count\s*:\s*\d|animation\s*:\s*none|animation\s*:(?![^;]*\binfinite\b)[^;]*\d', g)]
            if not ezen: acik.append(sec)
    return acik


def sina():
    s = (K / 'app/index.html').read_text()
    g = s[s.index('<div id="kok">'):]
    bulgu = []
    def say(ad, kosul): bulgu.append((ad, bool(kosul)))
    ESKI_AD = 'Rea' + 'der Cla' + 'ude'  # isim göçü kapısı: araç eski adı birleşik yazmaz
    say('robotun eski adı 0', ESKI_AD not in s)
    # yineleme güvenliği: app-erisim-js tam 1; kırmızı örnek: iki fazla kopyalı baş blok ölçütü düşürür, temizleyiciden sonra yine tam 1 olur
    fazla = s.replace(ERISIM_JS, ERISIM_JS.replace('>', '>/**/') + '</script>\n' + ERISIM_JS, 1).replace(ERISIM_JS, ERISIM_JS.replace('>', '>/**/') + '</script>\n' + ERISIM_JS, 1)
    say('app-erisim-js tam 1 · kırmızı örnek (3 kopya) yakalanır · temizleyici + basım 1 kopya bırakır',
        s.count(ERISIM_JS) == 1 and fazla.count(ERISIM_JS) == 3 and (erisim_tekle(fazla[:fazla.index('<header class="app-ust">')]) + APP_UST).count(ERISIM_JS) == 1)
    say('ilk boyama: app-ilk-css <head> başında · iskelet 1 · dört dış betik defer · uygulama DOMContentLoaded',
        s.startswith('<!doctype html><html lang="tr"><head><meta charset="utf-8">' + ILK_BAS) and s.count('<i hidden data-ilk-son></i>') == 1
        and all(s.count(f'<script src="{u}" defer></script>') == 1 for u in CDN) and s.count('<script>\naddEventListener("DOMContentLoaded", () => {') == 1)
    say('iç işaret 0: [TÜRETİLDİ] · "Ders türevi" · "Prototip / araç" (bölüm adı Teknik katman)',
        all(x not in s for x in ('TÜRETİLDİ', 'Ders türevi', 'Prototip / araç')) and '"Bölüm 13 Teknik katman"' in s and '/^örnek fikir · kaynak izi yok|örnek · kaynak izi yok/.test(y.ders)' in s)
    # S8-1: harf duyarsız (eski sınama harf duyarlıydı, "Seçim senin" kaçtı) · iki uzayda: tr küçültme (ölçüt) + katla (CLAUDE.md §2)
    say('"seçim senin" 0 (harf duyarsız: tr küçük + katla)', 'seçim senin' not in tr_kucuk(s) and katla('seçim senin') not in katla(s))
    say('"bu prototipte kapalı" 0', 'bu prototipte kapalı' not in s)
    say('A20 görünür "prototip" 0 (dürüstlük etiketi "örnek" ile)', not prototip_gorunur(s) and all(s.count(y) >= 1 for _, y, _ in ORNEK_ETIKET))
    kirmizi = [s.replace('>Örnek veri<', '>Prototip · örnek veri<', 1), s.replace('"Örnek: kamera açılmaz"', '"prototipte kamera açılmaz"', 1),
               s.replace('<small>örnekte okunmaz</small>', '<small>PROTOTİP</small>', 1)]
    say('A20 kırmızı örnek: geri gelen "prototip" etiketi düşer (3/3)', all(k != s and prototip_gorunur(k) for k in kirmizi))
    say('ayrı "sk" işi 0 (Satoshi\'s Keyboard CH içinde)', not re.search(r'^  sk: \{ad: "Satoshi', g, re.M))
    say('varsayılan etiket: Aktif İşler · İşler · Yeni iş (tek küme)', 'const ETIKET = {aktif: "Aktif İşler", ciktilar: "İşler", yeni: "Yeni iş"};' in g)
    say('sabit "Sohbetler" metni 0 (yalnız ETIKET)', not re.search(r'[">]Sohbetler["<]', g))
    say('"Çıktılar" / "Şu an çalışılanlar" yalnız ETIKET_DERS satırında', all('const ETIKET_DERS' in ln for ln in g.splitlines() if 'Şu an çalışılanlar' in ln or 'Çıktılar' in ln))
    say('menü üstünde Recla + yatay üçgen, recla.app bağlantısı', 'className="cm-marka" href="/"' in g and UCGEN_YATAY.replace('fill="currentColor"', 'fill="#C85A3A"') + 'Recla</a>' in g)  # LOGO kendi rengi (2 Eki)
    say('sistem hapı + kaynak izi + bağlam ekle', all(x in g for x in ('<${SistemHap}/>', '<${KaynakIz}/>', 'function BaglamTabaka')))
    say('"Daha agresif" 1 düğme', g.count('/>Daha agresif</button>') == 1)
    say('B: 7 fikir + 2-6 hafta', g.count('{id: "f') == 7 and '2-6 hafta' in g)
    say('C: gerçek/örnek etiketi', '"gerçek": "olcu"' in g and '"örnek": "ornek-e"' in g)
    say('F3: PPB vurgusu Recla Beyni yeşili (#34C759), görünür #FF0033 0', '#34C759' in s and '["Tek canlı kırmızı: #FF0033"' not in g)
    say('ilk ekran süzülme sonlu', '.karsila img{animation-iteration-count:2}' in s)
    # S5-1 (kural 12): yalnız ilk ekran değil, /app'teki HER sonsuz animasyon kuralı, sonra gelen aynı seçicili kuralla sonlu tur alır
    acik = sonsuz_acik(s)
    say(f'sonsuz animasyon kuralı sonlu turla ezilir (açık {len(acik)}{": " + " · ".join(acik) if acik else ""})', not acik)
    # S3-3: sol panel (.yan-not) sahneden taşmaz → ortalama onu Recla Beyni bandının durum satırına bindirmez (ölçüm: tek_app_durum.mjs)
    say('sol panel sahnenin içinde, sığmazsa kendi içinde kayar (S3-3)', re.search(r'\.yan-not\{[^}]*max-height:calc\(100% \+ 8px\)[^}]*overflow-y:auto', s) is not None)
    # S11-2 (kural 6): sol panel görünmezken renk anahtarı sahnenin üstünde; sol panel görünürken gizli (ölçüm: tek_app_renk.mjs)
    # F1 + F3 (2 Eki şef [fc9292]): S11-2 renk anahtarı kalktı (seçim yalnız /karsilastirma'da)
    say('renk anahtarı (#FF0033 ↔ Mevcut /app) /app\'te 0 (F1 · F3)',
        'RenkSerit' not in g and '<div className="sahne">' in g and '#kok{display:flex;flex-direction:column}' in s)
    say('tek-app CSS bir kez', s.count('<style id="' + CSS_ID + '">') == 1)
    kar = g[g.index('const KARARLAR = ['):g.index('];', g.index('const KARARLAR = ['))]
    say('kararlar: yasak adlar 0 (Claude · Projects · Artifacts · Scheduled · Recents · Son Sohbet · model)', not any(w in kar for w in ('Claude', 'Projects', 'Artifacts', 'Scheduled', 'Recents', 'Son Sohbet', 'model', 'Model')))
    say('ders türevi seçimi /app\'te yok (ETIKET_DERS · ETIKET_KIP dalı 0)', all(x not in g for x in ('ETIKET_DERS', 'ETIKET_KIP', 'ETIKET_SEN', 'searchParams.get("etiket")')))
    say('haptik dokunuş kapılı', 'u.hasBeenActive' in g)
    say('iş bandı: sayfa + tabaka + karşılama + giriş', g.count('<${IsBant}') >= 4)
    say('müşteri detayı: durum · Recla\'ya sor · Mesajlaşma', all(x in g for x in ('LEAD_DURUM', "Recla'ya sor (bu lead için)", 'Mesajlaşma')))
    say('"Gönder" etiketi 0', 'aria-label="Gönder"' not in g)
    # S14-2: korunan 4 ekran canlıdaki işlevle (ölçüm: tek_app_esit.mjs); burada yalnız yapı kapısı
    say('S14-2 karşılama: canlının 3 başlangıç adımı', all(x in g for x in ('["İlk adayları bul"', '["İlk taslağı hazırla ve onayla"', '["Göndermek için Gmail\'i bağla"')))
    say('S14-2 geri bildirim: kopyala + yönerge kullanıcı balonu + Yeniden sorusu', all(x in g for x in ('aria-label="Kopyala"', 'const YENIDEN_SORU', 'if (yon) { gecmisEkle(yon); ekle({kim: "s", metin: yon}); }')))
    say('S14-2 robot kartı: canlı adım komutu gider, uydurma kural 0', 'const CANLI_ROBOT = {' in g and 'ui.yeniSohbet(a[2]' in g and 'Bu üç satır örnek' not in g)
    say('S14-2 müşteri: durum bildirimi + kazanıldı tutarı + canlı istem', all(x in g for x in ('`Durum: ${LEAD_ETIKET[k]}', 'kazanıldı. Satış tutarı (TL)?', 'SOR_ISTEM[k](leadBaglam(m), dur)')))
    # S14-2 deneme 2: karşılamanın canlı işlevleri + müşteri durumunun kaydı (ölçüm: tek_app_esit.mjs E1.0-E1.dene · E4.kalici)
    say('denetim bulgu 3: yazma kutusu boş açılır (ilk arama komutu kutuya yazılmaz; ilkArama kuralı canlıyla aynı kalır)', all(x in g for x in ('bölgesindeki ${kim} için 20 yeni lead ara. Onlara ${ne} satıyorum.', '${ne}. Bu işi alabilecek 20 yeni lead ara.', 'setYazi(v => v === ilkRef.current ? "" : v); ilkRef.current = "";')) and 'const t = ilkArama(ui.is); setYazi(' not in g)
    say('S14-2 karşılama sırası: test bandı → Başlangıç → Durum → Şunu dene, MONEY IN kartından önce', 0 < g.index('<div className="icerik kd-ust">') < g.index('<div className="baslangic">') < g.index('<${KarsilaDurum}/>') < g.index('<${SunuDene} doldur=${doldur}/>') < g.index('<${ParaKart}/>'))
    say('S14-2 Şunu dene 4 çip + hedef kitle kısa adı (split ·)', g.count('["Bekleyenleri göster", ') == 1 and 'split("·")[0].trim()' in g and 'icpKisa(is) ? `${icpKisa(is)} segmentinde 10 yeni lead ara`' in g)
    say('S14-2 müşteri durumu kayıtta (sayfa durumu 0), listede durum', 'const [durS, setDur]' not in g and 'const d = m.durum || ilkDurum(m)' in g and '${LEAD_ETIKET[m.durum || ilkDurum(m)]} · ${m.tur}' in g)
    # S14-2 deneme 3: müşteri detayındaki öteki canlı işlevler (ölçüm: tek_app_esit.mjs E4.skor · E4.harita · E4.ilkmesaj · E4.sil · E4.not · E0 envanter)
    say('S14-2 müşteri: skor ✎ · Harita · ilk mesaj · sil · Not canlı metinleriyle', all(x in g for x in ('window.prompt("Skor (0-100):"', 'score ${m.skor != null ? m.skor : 0} ✎', 'href=${haritaAdres(m)}', 'lead\'ine ilk açılış mesajını hazırla, onay kuyruğuna bırak.', 'silinsin mi? Mesajlaşma geçmişi de kalkar, geri alınamaz.', 'Bu lead için not: kim kimdir, ne dedi, ne zaman aranacak…', '"Not kaydedildi."')))
    # S14-2 deneme 4: müşterili karşılama + müşterinin mesajları + Mesaj ekle + Recla notu eylemleri + × (ölçüm: tek_app_esit.mjs E1M · E4)
    say('S14-2 müşterili karşılama: Gmail kapısı Başlangıç\'tan önce, özet Durum\'dan sonra, canlı istemler',
        0 < g.index('<${KarsilaMailKapi}/>') < g.index('<div className="baslangic">') < g.index('<${KarsilaDurum}/>') < g.index('<${KarsilaOzet}/>') < g.index('<${SunuDene}')
        and all(x in g for x in ("Lead'lerin hazır, göndermek için Gmail'i bağla", 'Son 24 saatte Recla: ', "İlk batch'i hazırla →", 'Takip mesajı yazdır →', 'Son 7 gün · ')))
    say('S14-2 müşteri mesajları: taslak müşteriye bağlı · ilk mesaj giden yokken · cevap önersin · Mesaj ekle · kapanış · ×',
        all(x in g for x in ('musteri: m.id, paket: "p" + t, olusma: t', '!l.some(x => x.yon === "out") && h`', "lead'inin son cevabına Recla bir yanıt taslığı çıkarsın",
                             'Boş mesaj kaydedilmez.', 'kaydet({kapanis: o.id})', 'aria-label="Kapat" onClick=${() => ui.anaEkran()}', 'için Recla tavsiyesi: "'))
        and g.count('function MusteriNot(') == 1 and 'db.mesaj[m.sohbet] || []).filter(x => x.metin).slice(-3)' not in g)
    say('S14-2 müşterili karşılama: üst çubuk zili (cevap bekleyenler, süzgeçli liste) + toplu onay (canlı soru metni)',
        all(x in g for x in ('<${KarsilaZil}/><button className="nav-dugme" aria-label=${ETIKET.yeni}', ' taslak bekliyor</span>`}\n      ${!bos && h`<${KarsilaToplu}/>`}', 'batch onaylansın ve kanal üstünden gönderilsin mi?',
                             'MUSTERI_SUZ.k = "cevap"; ui.musteriListe();', 'f === "cevap" ? P_DURUM(m) === "cevap"', '[["cevap", "Cevap", s.cevap]]')))
    # S14-2 tur 2 deneme 2: takip uyarısı + satış bilgisi formu (ölçüm: tek_app_esit.mjs E1D · E1M.takip4 · form alanı)
    say('S14-2 takip uyarısı: sıcak/boş satırından sonra, Şunu dene\'den önce; canlı metni ve bildirimi',
        0 < g.index('<${KarsilaOzet}/>') < g.index('<${KarsilaTakip}/>') < g.index('<${SunuDene}')
        and all(x in g for x in ('lead 3+ gündür cevapsız, Recla şimdi takip taslakları yazsın →', 'takip taslağı onay kuyruğunda.', 'Recla taslakları yazıyor… (10-30 sn)', 'guncel: Date.now()')))
    say('S14-2 satış bilgisi formu: canlı yazma niyeti sözlüğü, üç gönderim yolunda kapı, kayıt işe yazılır',
        all(x in g for x in ('kesin: ["taslak", "draft", "batch", /onaya\\s+(birak|dus|gonder|ver)/, /onay\\s+kuyru/]', 'const DNA_BASLIK = "Mesajı senin ağzından yazacağım";', 'Kaydet ve yazmaya başla',
                             'if (t) dnaKapi(t, () => yeniSohbet0(t))', 'ui.dnaKapi(metin, () => gonder0(metin))', 'ui.dnaKapi(yon || "", () => yenidenYaz0(metin, mod, yon))', 'is.satisBilgi = {usp: v.usp.trim()'))
        and "Sonra Ayarlar'dan değiştirebilirsin" not in g)
    # S8-2 (yasak 1 · kural 6): seçim isteyen akış tabakası 0, kendiliğinden açılış 0, #a-prototip Daha'ya, Daha satırı Gezin'i açar (ölçüm: tek_app_akis.mjs)
    # S14-2 tur 5: robot çalışırken (ESIT7) · canlı metinleri birebir; sonsuz animasyon yok
    say('S14-2 tur 5 çalışırken: ilerleme paneli + İptal + canlı iptal cümlesi + araç etiketi',
        all(x in g for x in ('function IsPaneli({p})', 'aria-label="İptal et"', '"İptal edildi. İstenirse yeniden başlatılabilir."', '"İptal ediliyor…"', '"Tamamlandı"', 'recla_search_leads: "Lead aranıyor (Google Places)"')) and g.count('isCalis(id, ui.aktifIs,') == 3)
    say('S14-2 tur 5 kuyruk: meşgulken gönderim kuyruğa, başlık · ↺ · düzenle · × · bitiş notu (kendiliğinden gönderim 0)',
        'if (t && IS.mesgul) { kuyrugaAt(t);' in g and all(x in g for x in ('Sırada ${is.kuyruk.length} mesaj · iş bitince “Sıradakini gönder” ile gider', '↺ Şimdiki işi iptal et', 'title="Düzenle (composer\'a alır)"', '⏳ ${m.n} mesajın kuyrukta bekliyor.', '>Sıradakini gönder</button>', '>Hepsini sil</button>', '"Recla çalışıyor… mesaj yaz, sıraya girer"', 'ipuGoster(is7.mesgul, ipucu)', 'ipuGoster(isD.mesgul, ipucu)'))
        and g.count('if (IS.mesgul) { kuyrugaAt(') == 4)
    say('S14-2 tur 5 yazma kutusu: ↓ Yeni mesaj · / komutları (8) · @ müşteri · ↑ ↓ geçmiş iki kutuda',
        all(x in g for x in ('>↓ Yeni mesaj</button>', 'aria-label="En aşağı kay"', '{cmd: "/cancel", label: "Mevcut işi iptal"', '>Eşleşen lead yok</div>', '>Aranıyor…</div>')) and g.count('= useYazimEk(yazi, setYazi,') == 2 and g.count('if (yk.tus(e)) return;') == 2)
    # GİZLİLİK: basılı dosyada yorum yok → bölüm başı kaynak CSS'ten (tools/kur/tek_app.src.css) okunur; o bölümün kuralları basılı dosyada birebir durmalı
    _src = (K / 'tools/kur/tek_app.src.css').read_text(); _m = '/* S14-2 tur 5 · robot çalışırken'
    css7 = (_src[_src.index(_m):] + '</style>') if _m in _src else ''
    if css7:
        import gizlilik as _g
        _kural = [x.strip() for x in _g.css_yorumsuz(css7[:css7.find('</style>')]).split('}') if x.strip()]
        if not all(k + '}' in s for k in _kural[:5]): css7 = ''
    say('S14-2 tur 5 yazma kutusu ipucu: canlının 12 ipucu + paket ipucu, iki kutuda', 'function useIpucu(yazi)' in g and g.count('const ipucu = useIpucu(yazi);') == 2 and '"Recla ile konuş"' in g and g.count('ipuGirdi(e.target.value);') == 2 and "batch onayda, 'Onay kuyruğunu aç' diyebilirsiniz" in g)
    say('S14-2 tur 5 sonsuz animasyon 0 (panel · kuyruk · palet)', bool(css7) and 'infinite' not in css7[:css7.find('</style>')])
    # tur 5: sözdizimi kapısı (bir // yorumu satırın geri kalanını yorum yaptı, sayfa hiç kurulmadı; öteki kapılar metin aradığı için geçti)
    import tempfile
    kirik = []
    for i, m in enumerate(re.finditer(r'<script([^>]*)>(.*?)</script>', s, re.S)):
        if len(m.group(2)) < 1000 or 'src=' in m.group(1): continue
        with tempfile.NamedTemporaryFile('w', suffix='.mjs', delete=False) as f: f.write(m.group(2))
        if subprocess.run(['node', '--check', f.name], capture_output=True).returncode: kirik.append(i)
    say('betik sözdizimi: her satır içi betik node --check geçer (kırık betik 0)', not kirik)
    say('S8-2 akış/renk seçim tabakası 0 · kendiliğinden açılış 0 · #a-prototip Daha · satır şeridin Gezin haritası',
        all(x not in g for x in ('AkisTabaka', 'Bu akışı başlat', 'if (akisSor)', 'prototip: akisAc', 'className=${"akis-kart"'))
        and all(x in g for x in ('const gezinAc = () =>', 'const akisAc = () => gezinAc();', 'prototip: {sk: "daha"}', 'if (d === "prototip") satiraKaydir(')))
    # S8-2 deneme 2: sol panelde A/B/C düğme kümesi 0 · panel cümlesi seçim istemez · S11-2 renk anahtarı yerinde (iki düğme)
    # F1 + F3 (2 Eki): renk anahtarı da /app'ten kalktı (palet karşılaştırması /karsilastirma'da)
    say('S8-2 sol panel: A/B/C düğmesi 0 · "seç" 0 · F1 renk anahtarı 0 · kırmızı tanım 0',
        '<div className="akis-dugmeler">' not in g and 'Akışı ve rengi seç' not in g
        and '<div className="palet-dugmeler">' not in g and 'RenkSerit' not in g and not any(k.lower() in g.lower() for k in KIRMIZI_YOK))
    say('B55-G2: /beyin yan menüde tıklanır satır; Hesaplar ve roller · Beş modül Daha\'da gerçek bağlantı (K1497), beş modül çipi yan menüde',
        '<a className="cm" href="/beyin" tabIndex=${t}>' in g and '<a className="satir" href="/app/hesaplar"' in g and '<a className="satir" href="/app/moduller"' in g and 'href=${"/app/moduller#/" + yol}' in g)
    say('B49 kalan SAHTE 9: hedef sabit 0 · "seni bekliyor"/"Bağlı · test modu"/"doğrulandı" 0 · takvime eklendi 0 · Onay sonrası Geri al 0 · dönüşüm/öneri/kurulum/takip "örnek" · B54 robot adında prototip 0',
        all(y in g for _, y, _ in B49_YAMA) and all(x not in g for x in ('hedef: Math.min(g0.hedef', 'Seni bekliyor', 'canlandırır · seni bekliyor', '"Bağlı · test modu", true', '"Gönderen adresi doğrulandı", true', 'Perşembe 14:00 takvime eklendi', 'Tip prototipi robotu')))
    say('A iş seçici yalnız CryptoHighway (28 Eyl "CryptoHighway tek iş"): senaryo isler ["ch"] · öteki iş adı seçici/senaryo metninde 0 · zincir bağı yalnız CH · ISLER_P3 0',
        'isler: ["ch"], aktif: "ch"' in g and 'bag: "/zincir/cryptohighway"' in g and not re.search(r'isler: \[[^\]]*"(recla|bekirzade|susutown|pcssoft|uzayzihin)"', g)
        and all(x not in g for x in ('Recla, Bekirzade, SusuTown', 'bag: "/zincir/pcssoft"', 'bag: "/zincir/uzayzihin"', 'href="/p/sigma-center"')) and 'ISLER_P3' not in g)
    k = sum(1 for _, ok in bulgu if ok)
    for ad, ok in bulgu: print(('✓ ' if ok else '✗ ') + ad)
    print(f'sına: {k}/{len(bulgu)}')
    return k == len(bulgu)


AY_UZUN = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık']


def okunur_olcum(t):
    """'2026-09-28 23:33' → 'Eylül 2026 sonu' (1-10 başı · 11-20 ortası · 21+ sonu); biçim dışıysa DURUR (uydurma tarih yok)."""
    m = re.fullmatch(r'(\d{4})-(\d{2})-(\d{2})(?: \d{2}:\d{2})?', t.strip())
    if not m: sys.exit(f'DURDU · KAMPUS.olcum biçimi okunamadı: {t!r}')
    g = int(m.group(3))
    return f"{AY_UZUN[int(m.group(2)) - 1]} {m.group(1)} {'başı' if g <= 10 else 'ortası' if g <= 20 else 'sonu'}"


if __name__ == '__main__':
    a = sys.argv[1:]
    if '--sina' in a and len(a) == 1: sys.exit(0 if sina() else 1)
    sys.exit('EMEKLİ · app/index.html tek kabuk (KİKS §EO); eski kabuk üreticisi yazmaz')   # ilk iş: külliyat okunmadan
    surum = (a[a.index('--surum') + 1], a[a.index('--surum') + 2]) if '--surum' in a else None
    kampus = json.loads((K / 'tools/kur/pb2-kampus.json').read_text())
    # bulgu 6: müfredat sayısı recla.app ile aynı formülden (kur_ortak.olcum: Bilinc/kartlar/<alan>/*.md; bitmiş külliyat KAYITLI_KART ile tutmalı).
    #   kur_ortak içe aktarılmaz: modül yüklenirken skill kapısı (KAYITLI_SKILL, şef kararı) bu üreticiyle ilgisiz bir sayıda durdurabiliyor (2 Eki: disk 18 ↔ 17).
    kartlar = K.parents[1] / 'Bilinc' / 'kartlar'
    # #138 (main 5 Eki): elle KAYITLI_KART kalktı; bitmiş alanların kayıtlı sayısı envanterden (kur_ortak._envanter_kart ile aynı kural)
    kayitli = {a['id']: a['kayit'] for a in json.loads((K / 'tools/kur/envanter-son.json').read_text())['kaynak_alanlari']
               if a['id'] in ('strategic-marketing', 'ai-automation')}
    for x in kampus['kampus']:
        n = sum(1 for _ in (kartlar / x['klasor']).glob('*.md')) if (kartlar / x['klasor']).is_dir() else 0
        if x['klasor'] in kayitli:
            if n != int(kayitli[x['klasor']]): sys.exit(f"DURDU · bitmiş külliyat {x['klasor']}: diskte {n}, kayıtlı {kayitli[x['klasor']]}")
            x['mufredat'] = n
        elif n: x['mufredat'], x['suruyor'] = n, True
    # Onarım 2 (denetçi E-APP 2. tur (b)): KAMPUS.kaynak iç klasör anlatımıdır, sayfada kullanılmaz → yayına gömülmez;
    #   ölçüm zamanı okunur ay + dönemle görünür, saat yok (pb2-kampus.json kaynakta aynen kalır).
    kampus.pop('kaynak', None)
    kampus['olcum'] = okunur_olcum(kampus['olcum'])
    kur(kampus)
    v = serit(surum)
    ok = sina()
    print('tamam · /app', len((K / 'app/index.html').read_text()), 'bayt · harita /app', sum(len(g[1]) for g in v['harita']['app']), 'ekran · sürüm', v['surum']['sha'], v['surum']['saat'])
    sys.exit(0 if ok else 1)
