#!/usr/bin/env python3
"""kur_hukuk.py · hukuk ve destek sayfalarını TEK veri dosyasından basar ve doğrular.

Neden (O25 · Bilinc/orkestra/28-OLAY-DEFTERI.md:33, 27 Eyl ve CTA-10 #1276):
Hukuk yüzeyleri sistem değişince tek kaynaktan (`tools/kur/isleyenler.json`) güncellenir;
canlı `/gizlilik`, `/kullanim-sartlari`, `/veri-silme` ve `/destek` sayfaları ile `vercel.json`
temiz URL kuralları ve görünür sözlük kuralları birlikte kilitlenir.

Kullanım:
  python3 tools/kur/kur_hukuk.py              # basar (işaretli bölgeler + 3 yeni canlı sayfa)
  python3 tools/kur/kur_hukuk.py --denetle    # yazmaz; sayfa/vercel/sözlük uyumsuzsa çıkış 1
  python3 tools/kur/kur_hukuk.py --sina       # kırmızı/yeşil örnekler (bellekte; dosya yazmaz)
"""
import copy
import html
from html.parser import HTMLParser
import json
import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import ka22_yol as K22  # KA22: arşiv işaretli bölgeler old/ altında; canlı yasal sayfalar kökte

KOK = Path(__file__).resolve().parents[2]
VERI = KOK / 'tools' / 'kur' / 'isleyenler.json'
BILINMIYOR = '\u2588' * 4
CANLI_SAYFALAR = (
    'gizlilik/index.html',
    'kullanim-sartlari/index.html',
    'veri-silme/index.html',
    'destek/index.html',
)
CANLI_YOLLAR = ('/gizlilik', '/kullanim-sartlari', '/veri-silme', '/destek')
CANLI_TARIH_ISO = '2026-12-02'
CANLI_TARIH_TR = '2 Aralık 2026'
ODEME_ONAYLI = (
    'Recla bugün çevrim içi ödeme almıyor; ödeme e-fatura ve banka havalesiyle yapılır; '
    'kart bilgisi alınmaz ve saklanmaz.'
)

# Görünür sözlükte yasak gövdeler (parçalı tanımlanır; kaynak dosyada ham yasak dizge tutmaz)
_YASAK_PARCA = (
    ('müş' + 'teri', 'mus' + 'teri'),
    ('ş' + 'ef',),
    ('ister' + 'sen',),
    ('diler' + 'sen',),
    ('yapayım' + ' mı', 'yapayim' + ' mi'),
    ('düşünül' + 'meli', 'dusunul' + 'meli'),
)
_BAGIMSIZ_RO = 'ro' + 'bot'


def veri_oku(yol=VERI):
    return json.loads(Path(yol).read_text(encoding='utf-8'))


def e(s):
    return html.escape(str(s), quote=False)


def dizin(d):
    return {i['kimlik']: i for i in d['isleyenler']}


def zincir(d, kimlikler):
    ix = dizin(d)
    return ' → '.join(f"{e(ix[k]['kisa'])} ({e(ix[k]['zincir_konum'])})" for k in kimlikler)


def bas_isleyenler(d, girinti='      '):
    return '\n'.join(
        f"{girinti}<tr><td>{e(i['ad'])}</td><td>{e(i['amac'])}</td><td>{e(i['konum'])}</td></tr>"
        for i in d['isleyenler'])


def ilk_kucuk(s):
    s = str(s)
    return ({'İ': 'i', 'I': 'ı'}.get(s[:1]) or s[:1].lower()) + s[1:]


def bas_gizlilik(d, girinti='    '):
    return '\n'.join(
        f"{girinti}<li><b>{e(i['kisa'])}</b> ({e(ilk_kucuk(i['amac']))}, {e(i['konum'])})</li>"
        for i in d['isleyenler'])


def bas_canli_gizlilik(d, girinti='    '):
    satirlar = []
    for i in d['isleyenler']:
        konum = 'sunucu bölgesi ölçülmedi' if i['konum'] == BILINMIYOR else e(i['konum'])
        satirlar.append(f"{girinti}<li><b>{e(i['kisa'])}</b> ({e(ilk_kucuk(i['amac']))}; {konum})</li>")
        if i['kimlik'] == 'vercel':
            satirlar.append(
                f"{girinti}<li><b>Vercel Web Analytics</b> "
                "(sayfa ziyaretlerini çerez kullanmadan sayar; ayrıca onay istemez)</li>"
            )
            satirlar.append(
                f"{girinti}<li><b>Microsoft Clarity</b> "
                "(yalnız «İzin ver» seçilirse: tıklama, kaydırma ve oturum kaydı; form alanları gizlenir; "
                "reklam izni verilmez; ayrıca Microsoft'un Bing alanına bir eşleme isteği gider)</li>"
            )
    return '\n'.join(satirlar)


def bas_teshis(d, girinti='  '):
    f, k = d['teshis']['form'], d['teshis']['kutu']
    alan = lambda xs: ', '.join(e(x) for x in xs)
    satir = [
        '<h3 id="teshis">1.5. Teşhis Formu ve Teşhis Kutusu</h3>',
        f"<p>Ana sayfadaki teşhis formuna yazdığınız {alan(f['alanlar'].values())} şu yoldan işlenir: "
        f"{zincir(d, f['zincir'])}.</p>",
        f"<p>Teşhis kutusuna yazdığınız {alan(k['alan_idleri'].values())} ile {e(k['ek']['metin'])} şu yoldan işlenir: "
        f"{zincir(d, k['zincir'])}.</p>",
    ]
    return '\n'.join(girinti + s for s in satir)


BOLGE = {
    'kvkk.html': [('teshis', bas_teshis), ('isleyenler', bas_isleyenler)],
    'gizlilik.html': [('gizlilik', bas_gizlilik)],
}


def bolge_kalip(ad):
    return re.compile(r'(<!-- kur_hukuk:%s -->\n)(.*?)(\n?[ \t]*<!-- /kur_hukuk:%s -->)' % (ad, ad), re.S)


def tek_bolge_guncelle(sayfa_adi, metin, ad, fn, d):
    k = bolge_kalip(ad)
    bul = k.findall(metin)
    if len(bul) != 1:
        raise SystemExit(f'{sayfa_adi}: kur_hukuk:{ad} bölgesi {len(bul)} kez bulundu (1 olmalı)')
    return k.sub(lambda m: m.group(1) + fn(d) + '\n' + m.group(3).lstrip('\n'), metin)


def yeni_metin(sayfa_adi, metin, d):
    for ad, fn in BOLGE[sayfa_adi]:
        metin = tek_bolge_guncelle(sayfa_adi, metin, ad, fn, d)
    return metin


def _kabuk_ayikla(gizlilik_html):
    ust_isaret = '<main class="m-ana m-ek-canli m-ek-hukuk" id="m-ana">'
    alt_isaret = '</main>'
    i = gizlilik_html.find(ust_isaret)
    j = gizlilik_html.find(alt_isaret)
    if i < 0 or j < 0 or j <= i:
        raise SystemExit('gizlilik/index.html: Magician ana gövde sınırları bulunamadı')
    return gizlilik_html[:i], gizlilik_html[j + len(alt_isaret):]


def _ust_kabuk_ozellestir(ust_kabuk, yol, baslik, aciklama, tarih_iso):
    tam_url = f'https://recla.app{yol}'
    ust = ust_kabuk.replace(
        '<html lang="tr" class="m-kok m-sayfa-yazi">',
        '<html lang="tr" class="m-kok m-sayfa-yazi" data-bk-sahne="yok">',
        1,
    ).replace(
        '<link rel="stylesheet" href="/assets/sahne/kaymaz-genel.css"><link rel="stylesheet" href="/assets/sahne/kab.css">',
        '',
    ).replace('<script src="/assets/sahne/yukle.js" defer></script>', '')
    ust = re.sub(r'<title>.*?</title>', lambda _: f'<title>{html.escape(baslik)}</title>', ust, count=1)
    ust = re.sub(
        r'<meta name="description" content="[^"]*">',
        lambda _: f'<meta name="description" content="{html.escape(aciklama, quote=True)}">',
        ust,
        count=1,
    )
    ust = re.sub(
        r'<meta property="og:title" content="[^"]*">',
        lambda _: f'<meta property="og:title" content="{html.escape(baslik, quote=True)}">',
        ust,
        count=1,
    )
    ust = re.sub(
        r'<meta property="og:description" content="[^"]*">',
        lambda _: f'<meta property="og:description" content="{html.escape(aciklama, quote=True)}">',
        ust,
        count=1,
    )
    ust = re.sub(
        r'<link rel="canonical" href="[^"]*">',
        lambda _: f'<link rel="canonical" href="{tam_url}">',
        ust,
        count=1,
    )
    ust = re.sub(
        r'<meta property="og:url" content="[^"]*">',
        lambda _: f'<meta property="og:url" content="{tam_url}">',
        ust,
        count=1,
    )
    ld_kalip = re.compile(r'(<script type="application/ld\+json" data-kaynak="main-jsonld">)(.*?)(</script>)', re.S)
    m = ld_kalip.search(ust)
    if not m:
        raise SystemExit('gizlilik/index.html: main-jsonld bulunamadı')
    veri = json.loads(m.group(2))
    for dugum in veri.get('@graph', []):
        if dugum.get('@type') == 'WebPage':
            dugum['@id'] = f'{tam_url}#sayfa'
            dugum['url'] = tam_url
            dugum['name'] = baslik
            dugum['description'] = aciklama
            dugum['dateModified'] = tarih_iso
    yeni_ld = json.dumps(veri, ensure_ascii=False, separators=(',', ':'))
    return ld_kalip.sub(lambda x: x.group(1) + yeni_ld + x.group(3), ust, count=1)


def _amac_metni(s):
    s = str(s)
    if s.startswith(('Recla', 'Google', 'YouTube', 'WhatsApp', 'Instagram')):
        return e(s)
    return e(ilk_kucuk(s))


def _govde_kullanim_sartlari(d):
    isleyen_satirlari = '\n'.join(
        f"    <li><b>{e(i['kisa'])}</b>: {_amac_metni(i['amac'])}"
        f" ({'sunucu bölgesi ölçülmedi' if i['konum'] == BILINMIYOR else e(i['konum'])})</li>"
        for i in d['isleyenler']
    )
    return f"""  <p>Recla.app web yüzeyini, üye iş ortağı panelini veya Recla iOS uygulamasını kullanarak bu Kullanım Şartlarını kabul etmiş sayılırsınız.</p>

  <h2>1. Hizmet Tanımı</h2>
  <p><b>Recla</b>, <b>PCS Yazılım Organizasyon Limited Şirketi</b> tarafından geliştirilen probot tabanlı büyüme ve iletişim yazılımıdır. Hizmet; teşhis ölçümü, 14 günlük pilot kurulum ve aylık abonelik modeliyle çalışır. Süreçleri Recla probotları hazırlar; dış kanallara çıkacak her ileti üye iş ortağının veya tanımlı Yetkili hesabının açık onayından geçtikten sonra iletilir.</p>

  <h2>2. Hesap Sahipliği ve Güvenlik</h2>
  <ul>
    <li>Recla hesabı açmak ve üye iş ortağı sözleşmesi kurmak için en az 18 yaşında olmanız gerekir.</li>
    <li>Kayıt ve kanal bağlantısı adımlarında paylaştığınız kurumsal bilgilerin doğruluğunu beyan edersiniz.</li>
    <li>Oturum kimlik bilgileri, Apple veya e-posta ile giriş anahtarları ve iki aşamalı doğrulama (2FA) ayarlarının korunması üye iş ortağının sorumluluğundadır.</li>
    <li>Hesap paylaşımı yapılamaz; her üye iş ortağı kendi yetkilendirilmiş oturumu üzerinden işlem yapar.</li>
  </ul>

  <h2>3. Kabul Edilebilir Kullanım Kuralları</h2>
  <p>Recla altyapısı aşağıdaki amaçlarla <b>kullanılamaz</b>:</p>
  <ul>
    <li>Yürürlükteki mevzuata aykırı, yanıltıcı, taciz edici veya dolandırıcılık amaçlı ileti göndermek</li>
    <li>İstenmeyen toplu ileti (spam) veya rızasız ticari elektronik ileti yaymak</li>
    <li>Üçüncü kişilerin fikri ve sınai mülkiyet haklarını ya da kişilik haklarını ihlal eden içerik üretmek</li>
    <li>Yapay zekâ ve probot katmanlarına istem enjeksiyonu, kota aşımı veya tersine mühendislik girişiminde bulunmak</li>
    <li>Meta (WhatsApp ve Instagram), Apple ve Google platform kurallarına aykırı otomasyon kurgulamak</li>
  </ul>
  <p>İhlal tespitinde ilgili kanal veya hesap askıya alınabilir; yasal zorunluluk doğduğunda resmi mercilere bildirim yapılır.</p>

  <h2>4. Kanal Bağlantıları ve Ticari İleti Uyumluluğu</h2>
  <ul>
    <li>Üye iş ortağının kendi yetkisiyle bağladığı e-posta, WhatsApp Business ve Instagram hesapları üzerinden yürütülen iletişimde veri sorumlusu sıfatıyla mevzuata uyum üye iş ortağına aittir.</li>
    <li>6563 sayılı Elektronik Ticaretin Düzenlenmesi Hakkında Kanun, İYS kuralları, KVKK ve GDPR yükümlülükleri gözetilir.</li>
    <li>Gönderilen her ticari e-postada her alıcıya özel ret (çıkış) bağlantısı otomatik olarak yer alır; gelen ret bildirimleri derhal işlenir ve tekrar ileti gönderilmez.</li>
  </ul>

  <h2>5. Ödeme, Faturalama ve İptal</h2>
  <ul>
    <li>Abonelik kapsamı ve ücretlendirme teşhisin ardından yazılı teklifle belirlenir.</li>
    <li>{ODEME_ONAYLI}</li>
    <li>Abonelik iptali için <a href="mailto:hukuk@recla.app">hukuk@recla.app</a> veya <a href="mailto:hello@recla.app">hello@recla.app</a> adresine yazılı bildirim yeterlidir; hizmet mevcut dönem sonuna kadar açık kalır.</li>
    <li>Yürürlükteki mevzuat kapsamındaki 14 günlük cayma süresi içinde yapılan fesih başvurularında ilgili dönem bedeli iade edilir.</li>
  </ul>

  <h2>6. Yapay Zekâ, Probotlar ve Veri İşleyenler</h2>
  <p>Probotların hazırladığı her taslak öneri niteliğindedir; hukuki veya mali danışmanlık yerine geçmez ve üye iş ortağı onayı olmadan dışarı gönderilmez. Hizmetin çalışması için görev alan güncel veri işleyenler:</p>
  <ul>
{isleyen_satirlari}
  </ul>

  <h2>7. Altyapı ve Hizmet Sürekliliği</h2>
  <ul>
    <li>Veritabanı katmanı Supabase (AWS eu-central-1 · Frankfurt / Almanya), iş orkestrasyonu sunucusu n8n (AWS EC2 · Frankfurt / Almanya) ve web sunucu fonksiyonları Vercel (Frankfurt / Almanya) üzerinde çalışır.</li>
    <li>Planlı bakım çalışmaları önceden duyurulur; üçüncü taraf kanal veya bulut kesintilerinde kuyruk yapısı veriyi korur.</li>
  </ul>

  <h2>8. Fikri Mülkiyet ve İçerik Hakları</h2>
  <ul>
    <li>Recla yazılımı, probot mimarisi, tasarım bileşenleri ve marka işaretleri PCS Yazılım Organizasyon Limited Şirketi'ne aittir.</li>
    <li>Üye iş ortağının sisteme yüklediği veya kendi iş akışında ürettiği kurumsal içerikler ve ticari veriler üye iş ortağına aittir; yapay zekâ modeli eğitiminde kullanılmaz.</li>
  </ul>

  <h2>9. Sorumluluk Sınırı</h2>
  <p>Hizmet yürürlükteki hukukun izin verdiği azami ölçüde mevcut haliyle sunulur. Ticari gelir veya belirli bir satış hacmi taahhüt edilmez. PCS Yazılım'ın sözleşmeden doğan toplam mali sorumluluğu, ilgili üye iş ortağının son 12 ayda ödediği toplam hizmet bedeliyle sınırlıdır.</p>

  <h2>10. Hesap Kapatma ve Veri Silme</h2>
  <p>Hesabınızı her zaman yazılı bildirimle kapatabilirsiniz. Hesap kapatma sonrası veriler geri yükleme talebine karşı 30 gün tutulur ve ardından kalıcı olarak silinir (Vergi Usul Kanunu uyarınca 5 yıl saklanması zorunluluğu bulunan fatura kayıtları hariç). Adım adım silme süreci ve Meta veri silme geri çağrı durumu <a href="/veri-silme">Veri Silme</a> sayfasındadır.</p>

  <h2>11. Değişiklikler, Geçerli Hukuk ve Yetkili Mahkeme</h2>
  <p>Önemli sözleşme güncellemeleri yürürlükten en az 30 gün önce duyurulur. Bu şartlar <b>Türkiye Cumhuriyeti hukukuna</b> tabidir; uyuşmazlıklarda <b>İstanbul (Çağlayan ve Bakırköy) Mahkemeleri ve İcra Daireleri</b> yetkilidir.</p>

  <div class="rc-legal__company">
    <b>PCS Yazılım Organizasyon Limited Şirketi</b><br>
    Zaim Teknopark · Halkalı Merkez Mah. Halkalı Cad. 281/24 No:53 Küçükçekmece/İSTANBUL · Posta kodu: 34303<br>
    MERSİS: 0723082209700001 · Hukuk: <a href="mailto:hukuk@recla.app">hukuk@recla.app</a> · Destek: <a href="/destek">recla.app/destek</a>
  </div>"""


def _silme_satiri(i):
    konum = 'sunucu bölgesi ölçülmedi' if i['konum'] == BILINMIYOR else e(i['konum'])
    amac = _amac_metni(i['amac'])
    ek = '' if amac.endswith(('kayıtları', 'kaydı')) else ' kapsamındaki veriler'
    return f"    <li><b>{e(i['kisa'])}</b> ({konum}): {amac}{ek} silme talebi onaylandığında kaldırılır</li>"


def _govde_veri_silme(d):
    saklama_satirlari = '\n'.join(_silme_satiri(i) for i in d['isleyenler'])
    return f"""  <p>Bu sayfa; 6698 sayılı KVKK, Avrupa Birliği Genel Veri Koruma Tüzüğü (GDPR), Apple App Store hesap silme kuralları ve Meta Platformu veri silme gereklilikleri kapsamında Recla üzerindeki verilerinizi nasıl sileceğinizi ve silme durumunu nasıl izleyeceğinizi açıklar.</p>

  <h2>1. Veri Sorumlusu</h2>
  <p>Veri sorumlusu: <b>PCS Yazılım Organizasyon Limited Şirketi</b> (Zaim Teknopark · Halkalı Merkez Mah. Halkalı Cad. 281/24 No:53 Küçükçekmece/İSTANBUL · MERSİS 0723082209700001). Gizlilik esasları için <a href="/gizlilik">Gizlilik Politikası</a> ve <a href="/kvkk">KVKK Aydınlatma Metni</a> sayfalarını inceleyebilirsiniz.</p>

  <h2>2. Hesap ve Kişisel Veri Silme Yöntemleri</h2>
  <h3>A. Web Paneli ve E-posta Üzerinden Silme</h3>
  <ol>
    <li>Kayıtlı e-posta adresinizden <a href="mailto:gizlilik@recla.app">gizlilik@recla.app</a> adresine konu satırında <b>«Veri ve Hesap Silme Talebi»</b> yazarak başvurun ya da <a href="/app">recla.app/app</a> oturumunuz içinden hesap kapatma bildirimini iletin.</li>
    <li>Yetkisiz silme girişimlerini önlemek için oturum veya e-posta sahipliği doğrulanır ve başvurunuza tekil bir <b>takip kodu</b> atanır.</li>
    <li>Doğrulamanın ardından aktif oturumlar ve bağlı kanal anahtarları derhal devre dışı bırakılır; 30 günlük geri alma penceresi sonunda tüm profil, probot konuşma geçmişi ve kanal kayıtları kalıcı olarak silinir.</li>
  </ol>

  <h3>B. Recla iOS Uygulaması Verilerini Silme</h3>
  <ul>
    <li>Recla iOS uygulamasının girişsiz çalışma kipinde sunucuda kişisel profil tutulmaz; cihaz içi tercih ve önbellek verileri uygulamayı iOS ana ekranından sildiğiniz anda cihazdan tamamen kaldırılır.</li>
    <li>Üye iş ortağı hesabıyla oturum açılmış iOS sürümlerinde uygulama içi hesap ayarlarından veya <a href="mailto:gizlilik@recla.app">gizlilik@recla.app</a> üzerinden başlatılan hesap silme işlemi hem mobil oturumu hem sunucu kayıtlarını kapsar.</li>
  </ul>

  <h3>C. Ticari İleti Listesinden Çıkış</h3>
  <p>Üye iş ortaklarımızın Recla aracılığıyla gönderdiği e-postalarda yer alan her alıcıya özel ret bağlantısına tıklandığında ilgili adres anında ret listesine alınır ve ileti gönderimi durdurulur.</p>

  <h2 id="meta-geri-cagri">3. Meta Veri Silme Geri Çağrısı (Data Deletion Callback) ve Durum Açıklaması</h2>
  <p>Instagram veya WhatsApp Business kanalını Meta üzerinden Recla'ya bağlayan bir üye iş ortağı, bağlantıyı Meta kendi ayarlarından kaldırdığında aşağıdaki süreç işler:</p>
  <ol>
    <li><b>Meta Ayarlarından Kaldırma:</b> Facebook veya Instagram hesabınızda <b>Ayarlar ve Gizlilik › Ayarlar › Uygulamalar ve Web Siteleri</b> bölümünden Recla erişimini kaldırıp veri silme talebi gönderebilirsiniz.</li>
    <li><b>Geri Çağrı İsteği (Callback):</b> Meta platformu, Recla'nın veri silme geri çağrı (Data Deletion Request Callback) ucuna imzalı isteği ilettiğinde sistem bağlı Meta kanal jetonlarını iptal eder, silme kaydı oluşturur ve Meta'ya JSON yanıtında tekil onay kodu (<code>confirmation_code</code>) ile durum takip adresini (<code>https://recla.app/veri-silme</code>) döndürür.</li>
    <li><b>Durum Aşamaları ve Sorgulama:</b> Her veri silme kaydı üç açık durumdan geçer:
      <ul>
        <li><b>Alındı (Received):</b> Meta geri çağrısı veya e-posta başvurusu doğrulandı, kanal erişim jetonları kapatıldı.</li>
        <li><b>İşleniyor (In Progress):</b> Aktif veritabanı (Supabase · AWS Frankfurt) ve iş orkestrasyonu sunucusu n8n (AWS EC2 · Frankfurt) üzerindeki ilişkili kayıtlar temizleniyor.</li>
        <li><b>Tamamlandı (Completed):</b> Yasal saklama zorunluluğu dışındaki tüm kişisel ve kanal verileri kalıcı olarak imha edildi.</li>
      </ul>
    </li>
    <li><b>Onay Kodu ile Doğrulama:</b> Meta ekranında verilen onay kodunuzu (<code>confirmation_code</code>) veya başvuru takip numaranızı <a href="mailto:gizlilik@recla.app">gizlilik@recla.app</a> adresine ileterek talebinizin anlık durum özetini yazılı olarak alabilirsiniz; başvurular en geç 30 gün içinde sonuçlandırılır.</li>
  </ol>

  <h2>4. Veri İşleyenler Bazında Silme Kapsamı ve Yasal Süreler</h2>
  <p>Silme işlemi tamamlandığında aşağıdaki altyapı bileşenlerindeki ilgili kayıtlar temizlenir:</p>
  <ul>
{saklama_satirlari}
  </ul>
  <ul>
    <li><b>Aktif hesap ve kanal jetonları:</b> Doğrulama anında erişime kapatılır, en geç 30 gün içinde kalıcı olarak silinir.</li>
    <li><b>Hata ve güvenlik kayıtları:</b> Yalnız sistem güvenliği amacıyla en fazla 90 gün tutulur, süre sonunda otomatik silinir.</li>
    <li><b>Vergi ve muhasebe belgeleri:</b> 213 sayılı Vergi Usul Kanunu uyarınca kesilmiş e-fatura kayıtları 5 yıl boyunca yalnız yasal yükümlülük kapsamında saklanır.</li>
  </ul>

  <div class="rc-legal__callout">
    Veri silme başvurusu ve onay kodu durum sorgulama: <a href="mailto:gizlilik@recla.app">gizlilik@recla.app</a> · Genel destek: <a href="/destek">recla.app/destek</a> · Hizmet kuralları: <a href="/kullanim-sartlari">Kullanım Şartları</a>.
  </div>"""


def _govde_destek():
    return f"""  <p class="r-yasal-meta"><a href="#en" hreflang="en" lang="en">English Support</a> · <a href="/gizlilik">Gizlilik</a> · <a href="/kullanim-sartlari">Kullanım Şartları</a> · <a href="/veri-silme">Veri Silme</a></p>
  <p>Recla.app web platformu, üye iş ortağı paneli, Meta (WhatsApp Business ve Instagram) kanal bağlantıları ve Recla iOS uygulaması için doğrudan destek kanallarımız aşağıdadır.</p>

  <h2>1. Doğrudan İletişim Kanalları</h2>
  <ul>
    <li><b>Genel ve Teknik Destek:</b> <a href="mailto:hello@recla.app">hello@recla.app</a></li>
    <li><b>Gizlilik ve Veri Silme Başvuruları:</b> <a href="mailto:gizlilik@recla.app">gizlilik@recla.app</a> (<a href="/veri-silme">Veri Silme ve Meta Geri Çağrı Durumu</a>)</li>
    <li><b>Sözleşme ve Hukuki Bildirimler:</b> <a href="mailto:hukuk@recla.app">hukuk@recla.app</a> (<a href="/kullanim-sartlari">Kullanım Şartları</a>)</li>
    <li><b>Telefon:</b> <a href="tel:+905352072606">+90 535 207 26 06</a> (Hafta içi 09:00–18:00 TSİ)</li>
    <li><b>Yanıt Hedefi:</b> İş günlerinde 24 saat içinde ilk dönüş sağlanır.</li>
  </ul>

  <h2>2. Uygulama İçi Yardım</h2>
  <ul>
    <li><b>Web Paneli (<a href="/app">recla.app/app</a>):</b> Oturum açtıktan sonra hesap ayarları ve probot görev ekranından destek kaydı oluşturabilirsiniz.</li>
    <li><b>Recla iOS Uygulaması:</b> Profil › Geri Bildirim veya Profil › Ayarlar › Yardım adımı e-posta uygulamanızda uygulama sürümü eklenmiş hazır bir taslak açar; siz onaylayıp göndermedikçe ileti çıkmaz.</li>
  </ul>

  <h2>3. Sık Sorulan Destek Konuları</h2>
  <h3>Probotlar onayım olmadan dışarı mesaj gönderir mi?</h3>
  <p>Hayır. Recla probotları taslağı hazırlar; dış kanallara giden her ileti üye iş ortağının veya tanımlı Yetkili hesabının onayından sonra gönderilir.</p>

  <h3>WhatsApp veya Instagram bağlantısını nasıl kaldırırım?</h3>
  <p>Paneldeki kanal ayarlarından bağlantıyı kesebilir ya da Meta hesap ayarlarınızdaki <b>Uygulamalar ve Web Siteleri</b> ekranından Recla iznini kaldırabilirsiniz. Veri silme geri çağrı süreci ve onay kodu takibi <a href="/veri-silme#meta-geri-cagri">Veri Silme</a> sayfasında açıklanmıştır.</p>

  <h3>Ödeme ve abonelik iptali nasıl yürür?</h3>
  <p>{ODEME_ONAYLI} İptal talebinizi <a href="mailto:hello@recla.app">hello@recla.app</a> adresine yazılı iletmeniz yeterlidir.</p>

  <h3>Verilerimi ve hesabımı tamamen nasıl silerim?</h3>
  <p><a href="mailto:gizlilik@recla.app">gizlilik@recla.app</a> adresine yazarak veya <a href="/veri-silme">recla.app/veri-silme</a> adımlarını izleyerek silme işlemini başlatabilirsiniz.</p>

  <h2>4. Kurumsal Künye</h2>
  <p><b>PCS Yazılım Organizasyon Limited Şirketi</b><br>
  Zaim Teknopark · Halkalı Merkez Mah. Halkalı Cad. 281/24 No:53 Küçükçekmece/İSTANBUL · Posta kodu: 34303<br>
  MERSİS: 0723082209700001 · Web: <a href="/">recla.app</a></p>

  <section id="en" lang="en" aria-labelledby="en-destek-baslik">
    <h2 id="en-destek-baslik">Recla · Support and Contact</h2>
    <p>For questions, technical assistance, account requests or feedback regarding the Recla web platform, Meta channel integrations and the Recla iOS app:</p>
    <ul>
      <li><b>General &amp; Technical Support:</b> <a href="mailto:hello@recla.app">hello@recla.app</a></li>
      <li><b>Privacy &amp; Data Deletion Requests:</b> <a href="mailto:gizlilik@recla.app">gizlilik@recla.app</a> (<a href="/veri-silme">Data Deletion &amp; Meta Callback Status</a>)</li>
      <li><b>Legal &amp; Terms:</b> <a href="mailto:hukuk@recla.app">hukuk@recla.app</a> (<a href="/kullanim-sartlari">Terms of Use</a> · <a href="/gizlilik">Privacy Policy</a>)</li>
      <li><b>Phone:</b> <a href="tel:+905352072606">+90 535 207 26 06</a> (Monday–Friday, 09:00–18:00 TRT, target response within 1 business day)</li>
    </ul>
    <p>Every outbound message drafted by a Recla probot requires explicit human approval before delivery. Data controller: <b>PCS Yazılım Organizasyon Limited Şirketi</b>, Zaim Teknopark, Küçükçekmece / İstanbul, Türkiye (MERSİS 0723082209700001).</p>
  </section>"""


CANLI_TANIM = {
    'kullanim-sartlari/index.html': {
        'yol': '/kullanim-sartlari',
        'title': 'Kullanım şartları · hizmet ve kanal kuralları · Recla',
        'h1': 'Kullanım Şartları',
        'description': (
            'Recla.app web platformu, Meta kanal bağlantıları ve Recla iOS uygulaması kullanım şartları: '
            'hizmet tanımı, kabul edilebilir kullanım, ödeme, sorumluluk sınırı ve hesap kapatma.'
        ),
        'govde': lambda d: _govde_kullanim_sartlari(d),
    },
    'veri-silme/index.html': {
        'yol': '/veri-silme',
        'title': 'Veri silme politikası · hesap kapatma ve Meta geri çağrı durumu · Recla',
        'h1': 'Veri Silme ve Hesap Kapatma',
        'description': (
            'Recla üzerinde kişisel veri ve hesap silme adımları, saklama süreleri ve Meta veri silme '
            'geri çağrısı (Data Deletion Callback) onay kodu durumu açıklaması.'
        ),
        'govde': lambda d: _govde_veri_silme(d),
    },
    'destek/index.html': {
        'yol': '/destek',
        'title': 'Destek ve iletişim · yardım merkezi · Recla',
        'h1': 'Destek ve İletişim',
        'description': (
            'Recla web platformu, üye iş ortağı paneli, Meta kanal bağlantıları ve Recla iOS uygulaması '
            'için destek kanalları, sık sorulanlar ve kurumsal iletişim bilgileri.'
        ),
        'govde': lambda _d: _govde_destek(),
    },
}


def canli_gizlilik_uret(gizlilik_html, d):
    return tek_bolge_guncelle('gizlilik/index.html', gizlilik_html, 'canli_gizlilik', bas_canli_gizlilik, d)


def canli_sayfa_uret(rel, gizlilik_html, d):
    if rel == 'gizlilik/index.html':
        return canli_gizlilik_uret(gizlilik_html, d)
    t = CANLI_TANIM[rel]
    ust_kabuk, alt_kabuk = _kabuk_ayikla(gizlilik_html)
    ust = _ust_kabuk_ozellestir(ust_kabuk, t['yol'], t['title'], t['description'], CANLI_TARIH_ISO)
    ana = (
        '<main class="m-ana m-ek-canli m-ek-hukuk" id="m-ana">\n'
        '  <article class="m-ek-kap r-yasal">\n'
        f'    <header class="m-ek-hukuk-bas r-yasal-bas"><h1>{e(t["h1"])}</h1>'
        f'<p class="rc-legal__sub r-yasal-meta">Son güncelleme: {CANLI_TARIH_TR}</p></header>\n'
        '    <div class="m-ek-hukuk-govde r-yazi">\n'
        f'{t["govde"](d)}\n'
        '    </div>\n'
        '  </article>\n'
        f'<p class="r-guncel">Son güncelleme: <time datetime="{CANLI_TARIH_ISO}">{CANLI_TARIH_TR}</time></p>\n'
        '</main>'
    )
    return ust + ana + alt_kabuk


class _GorunurOkuyucu(HTMLParser):
    """RSI F23: dış/sayfa HTML görünür metnini doğrusal O(n) ayrıştırıcıyla çıkarır (ReDoS regex yok)."""

    _BOS_ETIKET = frozenset({'area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'param', 'source', 'track', 'wbr'})

    def __init__(self):
        super().__init__(convert_charrefs=True)
        self._gizli_yigin = []
        self.parcalar = []

    def handle_starttag(self, tag, attrs):
        if tag in self._BOS_ETIKET:
            return
        gizli = tag in ('script', 'style') or any(k == 'hidden' for k, _ in attrs)
        self._gizli_yigin.append(gizli or (bool(self._gizli_yigin) and self._gizli_yigin[-1]))

    def handle_endtag(self, tag):
        if tag not in self._BOS_ETIKET and self._gizli_yigin:
            self._gizli_yigin.pop()

    def handle_data(self, data):
        if (not self._gizli_yigin or not self._gizli_yigin[-1]) and data:
            self.parcalar.append(data)


def gorunur_metin(html_metin):
    p = _GorunurOkuyucu()
    p.feed(html_metin)
    return ' '.join(' '.join(p.parcalar).split())


def _kucuk_tr(s):
    return s.replace('İ', 'i').replace('I', 'ı').lower()


def _harf_mi(ch):
    return ch.isalpha()


def _bagimsiz_kelime_var_mi(metin_kucuk, hedef):
    uz = len(hedef)
    bas = 0
    while True:
        i = metin_kucuk.find(hedef, bas)
        if i < 0:
            return False
        sol_harf = i > 0 and _harf_mi(metin_kucuk[i - 1])
        sag_i = i + uz
        if not sol_harf:
            # 'probot' gövdesinden gelmiyorsa ('ro' + 'bot...' tek başına kelime başıysa) yakala
            return True
        bas = sag_i


def sozluk_denetle(canli_metinler):
    sorun = []
    toplam_gorunur = []
    for ad, html_metin in canli_metinler.items():
        g = gorunur_metin(html_metin)
        toplam_gorunur.append(g)
        gk = _kucuk_tr(g)
        for grup in _YASAK_PARCA:
            for y in grup:
                if ' ' in y:
                    if y in gk:
                        sorun.append(f'{ad}: görünür metinde yasak ifade "{y}"')
                else:
                    idx = 0
                    while True:
                        pos = gk.find(y, idx)
                        if pos < 0:
                            break
                        if pos == 0 or not _harf_mi(gk[pos - 1]):
                            sorun.append(f'{ad}: görünür metinde yasak gövde "{y}"')
                            break
                        idx = pos + len(y)
        if _bagimsiz_kelime_var_mi(gk, _BAGIMSIZ_RO):
            sorun.append(f'{ad}: görünür metinde yasak gövde "{_BAGIMSIZ_RO}"')
        if BILINMIYOR in g:
            sorun.append(f'{ad}: görünür metinde maske karakteri var')
        if '5.2' in g:
            sorun.append(f'{ad}: görünür metinde açık 5.2 madde atfı var')
    birlesik = _kucuk_tr(' '.join(toplam_gorunur))
    for zorunlu in ('üye iş ortağı', 'alıcı', 'probot', 'yetkili'):
        if zorunlu not in birlesik:
            sorun.append(f'canlı yasal yüzey: sözlük terimi eksik "{zorunlu}"')
    return sorun


def vercel_denetle(v):
    sorun = []
    if v.get('cleanUrls') is not True:
        sorun.append('vercel.json: cleanUrls true olmalı')
    if v.get('trailingSlash') is not False:
        sorun.append('vercel.json: trailingSlash false olmalı')
    yon = v.get('redirects', [])
    for yol in CANLI_YOLLAR:
        for r in yon:
            if not r.get('has') and r.get('source') == yol:
                sorun.append(f'vercel.json: {yol} koşulsuz yönlendirmeye takılıyor')
    yaz = v.get('rewrites', [])
    ilk_genel = next((i for i, r in enumerate(yaz) if not str(r.get('destination', '')).startswith('/_yayin/')), len(yaz))
    for i, r in enumerate(yaz):
        if str(r.get('destination', '')).startswith('/_yayin/') and i > ilk_genel:
            sorun.append('vercel.json: _yayin yeniden yazımı genel kuraldan sonra')
            break
    esleme = {r.get('source'): r.get('destination') for r in yaz}
    for yol in CANLI_YOLLAR:
        beklenen = f'{yol}/index.html'
        if esleme.get(yol) != beklenen:
            sorun.append(f'vercel.json: {yol} -> {beklenen} yeniden yazımı eksik')
    baslik_kaynaklari = ' '.join(str(h.get('source', '')) for h in v.get('headers', []))
    for ad in ('gizlilik', 'kullanim-sartlari', 'veri-silme', 'destek'):
        if ad not in baslik_kaynaklari:
            sorun.append(f'vercel.json: headers CSP kapsamında {ad} yok')
    return sorun


def sayfalar(kok=KOK):
    return {s: K22.yol(Path(kok), s).read_text(encoding='utf-8') for s in BOLGE}


def canli_oku(kok=KOK):
    k = Path(kok)
    return {s: (k / s).read_text(encoding='utf-8') if (k / s).is_file() else '' for s in CANLI_SAYFALAR}


def vercel_oku(kok=KOK):
    return json.loads((Path(kok) / 'vercel.json').read_text(encoding='utf-8'))


def denetle(metinler=None, d=None, canli=None, vercel=None):
    """Yan etkisiz: bellek sözlükleri üzerinde çalışır, diske dokunmaz."""
    d = d or veri_oku()
    tam_kip = metinler is None
    metinler = metinler if metinler is not None else sayfalar()
    sorun = []
    for s, eski in metinler.items():
        try:
            yeni = yeni_metin(s, eski, d)
        except SystemExit as x:
            sorun.append(str(x))
            continue
        if yeni != eski:
            sorun.append(f'{s}: işaretli bölge veri dosyasıyla aynı değil (python3 tools/kur/kur_hukuk.py ile bas)')
    if tam_kip or canli is not None:
        canli = canli if canli is not None else canli_oku()
        giz = canli.get('gizlilik/index.html', '')
        if not giz:
            sorun.append('gizlilik/index.html: dosya yok')
        else:
            try:
                giz_guncel = canli_gizlilik_uret(giz, d)
            except SystemExit as x:
                sorun.append(str(x))
                giz_guncel = giz
            for rel in CANLI_SAYFALAR:
                mevcut = canli.get(rel, '')
                if not mevcut:
                    sorun.append(f'{rel}: dosya yok (python3 tools/kur/kur_hukuk.py ile bas)')
                    continue
                beklenen = giz_guncel if rel == 'gizlilik/index.html' else canli_sayfa_uret(rel, giz_guncel, d)
                if mevcut != beklenen:
                    sorun.append(f'{rel}: üretici çıktısıyla aynı değil (python3 tools/kur/kur_hukuk.py ile bas)')
                satir_sayisi = mevcut.count('\n') + 1
                if satir_sayisi > 800:
                    sorun.append(f'{rel}: satır sayısı {satir_sayisi} > 800')
            sorun.extend(sozluk_denetle(canli))
    if tam_kip or vercel is not None:
        v = vercel if vercel is not None else vercel_oku()
        sorun.extend(vercel_denetle(v))
    return sorun


def bas(kok=KOK, d=None):
    d = d or veri_oku()
    k = Path(kok)
    for s, eski in sayfalar(k).items():
        yeni = yeni_metin(s, eski, d)
        if yeni != eski:
            K22.yol(k, s).write_text(yeni, encoding='utf-8')
            print(f'basıldı: {s}')
        else:
            print(f'aynı: {s}')
    giz_yol = k / 'gizlilik/index.html'
    giz_eski = giz_yol.read_text(encoding='utf-8')
    giz_yeni = canli_gizlilik_uret(giz_eski, d)
    if giz_yeni != giz_eski:
        giz_yol.write_text(giz_yeni, encoding='utf-8')
        print('basıldı: gizlilik/index.html')
    else:
        print('aynı: gizlilik/index.html')
    for rel in CANLI_SAYFALAR:
        if rel == 'gizlilik/index.html':
            continue
        hedef = k / rel
        hedef.parent.mkdir(parents=True, exist_ok=True)
        eski = hedef.read_text(encoding='utf-8') if hedef.is_file() else ''
        yeni = canli_sayfa_uret(rel, giz_yeni, d)
        if yeni != eski:
            hedef.write_text(yeni, encoding='utf-8')
            print(f'basıldı: {rel}')
        else:
            print(f'aynı: {rel}')


def sina():
    """Kırmızı/yeşil örnekler bellekte: geçici dosya yok, depoya yazma yok."""
    d = veri_oku()
    m = sayfalar()
    c = canli_oku()
    v = vercel_oku()
    sonuc = [('yeşil: depo kopyası veri, sözlük ve vercel ile aynı', denetle(m, d, c, v) == [])]
    d2 = copy.deepcopy(d)
    d2['isleyenler'] = [i for i in d2['isleyenler'] if i['kimlik'] != 'gemini']
    d2['teshis']['kutu']['zincir'] = ['vercel', 'aws-n8n']
    sonuc.append(('kırmızı: veriden Gemini düşerse sayfa farklı', denetle(m, d2, c, v) != []))
    m2 = dict(m, **{'kvkk.html': m['kvkk.html'].replace('eu-west-1 / İrlanda', 'Global')})
    sonuc.append(('kırmızı: tablo elle düzenlenirse yakalanır', denetle(m2, d) != []))
    m3 = dict(m, **{'gizlilik.html': m['gizlilik.html'].replace('<!-- /kur_hukuk:gizlilik -->', '')})
    sonuc.append(('kırmızı: işaret silinirse yakalanır', any('gizlilik' in x for x in denetle(m3, d))))
    m4 = {s: yeni_metin(s, t, d) for s, t in m2.items()}
    sonuc.append(('yeşil: elle bozulan sayfa basımla düzelir', denetle(m4, d) == []))
    yasak_ornek = _YASAK_PARCA[0][0]
    c_yasak = dict(c, **{'destek/index.html': c['destek/index.html'].replace('Destek', f'Destek {yasak_ornek}', 1)})
    sonuc.append(('kırmızı: görünür metinde yasak sözlük yakalanır', any('yasak' in x for x in sozluk_denetle(c_yasak))))
    v_eksik = copy.deepcopy(v)
    v_eksik['rewrites'] = [r for r in v_eksik['rewrites'] if r.get('source') != '/veri-silme']
    sonuc.append(('kırmızı: vercel.json temiz URL yeniden yazımı düşerse yakalanır', vercel_denetle(v_eksik) != []))
    for ad, ok in sonuc:
        print(('GEÇTİ ' if ok else 'KALDI ') + ad)
    return 0 if all(ok for _, ok in sonuc) else 1


if __name__ == '__main__':
    if '--denetle' in sys.argv:
        s = denetle()
        for x in s:
            print(x)
        sys.exit(1 if s else 0)
    if '--sina' in sys.argv:
        sys.exit(sina())
    bas()
