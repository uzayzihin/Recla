#!/usr/bin/env python3
"""kur_robotla.py · recla.app/robotla-konus ÜRETİCİSİ (tek sayfa, tek düğme, tarayıcıdan robotla konuşma)

    python3 tools/kur/kur_robotla.py            # robotla-konus.html basılır (kapılar geçmezse HİÇBİR ŞEY yazılmaz)
    python3 tools/kur/kur_robotla.py --kontrol  # diskteki sayfa kaynakla birebir mi + kapılar (yazmaz)

Sayfa ne yapar: ziyaretçi tek düğmeye basar → tarayıcı mikrofon izni ister → Vapi Web SDK'sı
`/api/robotla-konus/call/web` (aynı origin) üzerinden görüşme açar → Recla'nın Türkçe teşhis
robotu konuşur. Vapi anahtarı tarayıcıya İNMEZ (FDoOKmmI); sayfa hiçbir anahtar taşımaz.
Sert tavanlar sunucuda (a0GjG6td): görüşme ≤ 180 sn · IP başına günde 2 · toplam günde 30 (defter Supabase
events, işlem kilidi; aynı anda görüşme sınırı Vapi hesabınınki, dolunca "meşgul"). Robotun kendisi `$/Robotlar/satis/skills/sesli-ajan/`.

Tasarım landing'in çerçevesinden OKUNUR (tools/kur/ortak.css): renk, yazı tipi, işaret aynı; bu
dosya ortak.css'i DEĞİŞTİRMEZ, yalnız gereken kuralları seçip basar. kur_ortak.py İÇE AKTARILMAZ
(olcum() kapısı başka oturumların sayımına bağlı; bu sayfa o sayılardan hiçbirini basmıyor).
Sayfa noindex; sitemap'e girmez; başka sayfadan bağlantı VERİLMEZ (bağlantıyı şef açar).
TR yalnız: robot yalnız Türkçe konuşur; sayfa vaat ettiğinden fazlasını göstermez (fKqscbp8).

Kapılar (biri geçmezse hiçbir şey YAZILMAZ): em dash 0 · görünen metinde "ders"/"lesson" 0 ·
kaynağın özel adları 0 · kişi adı 0 · "biz" dili 0 · fiyat 0 · tek h1 · tek düğme · noindex ·
her kimlik Bilinc/kartlar'da · her alıntı kendi kartında birebir · sayfada anahtar/sır izi 0 ·
"yapay zekâ" satırı var · /gizlilik bağlantısı var · SDK sürümü sabit.
"""
import html as _html
import tek_dil as TD   # tek tasarım dili: sözleşme işareti yazmadan hemen önce (TEK-DIL.md §3 K3)
import json
import os
import pathlib
import re
import sys
import unicodedata

BASE = pathlib.Path(__file__).resolve().parent                 # tools/kur
DEPO = BASE.parent.parent
SAYFA = DEPO / "robotla-konus.html"
OLCUM_KOK = pathlib.Path(os.environ.get("RECLA_OLCUM_KOK", pathlib.Path.home() / "Documents" / "$"))
KARTLAR = OLCUM_KOK / "Bilinc" / "kartlar"

SDK = "https://cdn.jsdelivr.net/npm/@vapi-ai/web@2.7.1/+esm"   # sürüm SABİT: kaynağı okunan sürüm (2.7.1)
UC_TABANI = "/api/robotla-konus"                                # SDK bunun sonuna /call/web ekler
EN_UZUN_SN = 180
ISARET = '<svg viewBox="0 0 5 4" aria-hidden="true"><polygon points="2,1 2,4 5,4" fill="#C85A3A"/></svg>'


class KapiDurdu(SystemExit):
    """Bir kapı geçmedi. Hiçbir dosya yazılmaz."""


# ── metin · tek kaynak ───────────────────────────────────────────────────────
M = {
    "title": "Recla'nın robotuyla konuş · Recla",
    "desc": "Recla'nın Türkçe teşhis robotuyla tarayıcıdan konuş: üç dakikalık ön teşhis, istersen on beş "
            "dakikalık teşhis görüşmesi takvime yazılır. Telefon gerekmez.",
    "gozetim": "Tarayıcıdan konuş, telefon gerekmez",
    "h1": "Müşterin nereden kaçıyor, robot sorar.",
    "giris": "Üç dakikalık bir ön teşhis: işletmeni ve müşterinin nerede koptuğunu dinler; istersen on beş "
             "dakikalık teşhis görüşmeni takvime yazar.",
    "yz_rozet": "yapay zekâ",
    "yz": "Karşındaki bir yapay zekâ. İlk cümlesinde bunu kendisi de söyler.",
    "dugme": "Recla'nın robotuyla konuş",
    "dugme_bitir": "Görüşmeyi bitir",
    "hazir": "Görüşme en çok üç dakika sürer. Konuşamayacak bir yerdeysen saatini kendin seç:",
    "izin": "Tarayıcı mikrofon izni istiyor. İzin verince görüşme başlar.",
    "baglaniyor": "Robota bağlanılıyor…",
    "konusuyor": "Görüşme sürüyor. Konuşmaya başlayabilirsin.",
    "robot_konusuyor": "Robot konuşuyor",
    "dinliyor": "Seni dinliyor",
    "kalan": "kalan süre",
    "bitti": "Görüşme bitti. Randevu yazıldıysa onay e-postası adresine gelir; yazılmadıysa saatini kendin seçebilirsin:",
    "mikrofon": "Düğmeye basınca tarayıcın mikrofon izni ister. Görüşmenin sesi kaydedilir, yazıya dökülür ve "
                "özetlenir; kaydı Recla dinler, ses ve yazıya dökme hizmet sağlayıcılardan geçer. Görüşme bitince "
                "mikrofon kapanır. Recla'nın genel gizlilik metni:",
    "js_yok": "Bu sayfa JavaScript ile çalışır.",
    "iz_baslik": "Robot hangi kurallarla kuruldu",
    "iz_ipucu": "Kimliğe dokununca kaynak izi açılır: kuralın kendi cümlesi.",
    "gizlilik": "Gizlilik",
    "kayit": "Bu sayfayı ve robotu Recla'nın satış robotu kurdu:",
    "robotlar": "Robotlar",
    "h_rate_ip": "Bugün bu bağlantıdan iki görüşme yapıldı. Yarın yeniden dene ya da saatini kendin seç:",
    "h_rate_total": "Bugünkü görüşme sınırı doldu. Yarın yeniden dene ya da saatini kendin seç:",
    "h_mesgul": "Robot şu an başka görüşmelerde. Birazdan yeniden dene ya da saatini kendin seç:",
    "h_rate": "Kısa sürede çok deneme oldu. Bir dakika sonra yeniden dene ya da saatini kendin seç:",
    "h_mikrofon": "Mikrofon izni verilmedi. Uygulama içi bir tarayıcıdaysan bağlantıyı Safari ya da Chrome'da aç; "
                  "değilsen adres çubuğundaki mikrofon simgesinden izin ver. Ya da saatini kendin seç:",
    "h_desteksiz": "Bu tarayıcı mikrofona erişemiyor. Bağlantıyı Safari ya da Chrome'da aç, ya da saatini kendin seç:",
    "h_varsayilan": "Robot şu an açılamadı. Saatini kendin seçebilirsin:",
    "h_koptu": "Bağlantı koptu, görüşme bitti. Randevu yazıldıysa onay e-postası gelir; yazılmadıysa saatini kendin seç:",
}

# Kaynak izi: her satır bir karta bağlı; "soz" kartın içinde BİREBİR geçer (kapı sınar).
IZ = [
    {"tr": "Robot ilk cümlesinde yapay zekâ olduğunu söyler; bunu hiç gizlemez.",
     "k": [("qfuuvKcC", "it's good to have the agent identifying itself as an AI agent. So there is no friction.")]},
    {"tr": "Her görüşmede tarih ve saat İstanbul saatiyle robota verilir; geçmiş bir güne randevu yazılmaz.",
     "k": [("qfuuvKcC", "So it's important for you to give the agent reference of what they it is right now and time.")]},
    {"tr": "Saat, takvime bakılmadan söylenmez. Takvim onaylamadan \"yazıldı\" denmez.",
     "k": [("Zq08YOqu", "If an action failed, do not imply that it was completed.")]},
    {"tr": "İstenen saat doluysa görüşme bitmez; iki somut boş saat önerilir.",
     "k": [("rIteXPSs", "If they call in and then you don't provide an alternative, of course, they're not going to book."),
           ("UXM1QkBn", "People don't commit to big, they commit to clear.")]},
    {"tr": "Anahtarlar sunucuda kalır, tarayıcına inmez. Görüşme en çok üç dakika sürer, günde sınırlı sayıda açılır; "
           "Recla hattı tek komutla kapatır, açık kalan görüşme de en geç üç dakikada biter.",
     "k": [("FDoOKmmI", "Keeps \"N8N_WEBHOOK_URL\" (and any future secrets) out of the client."),
           ("a0GjG6td", "you must have a kill switch like a red button in your desk")]},
    {"tr": "Her görüşmenin özeti, ses kaydının bağlantısı ve yazıya dökümü Recla'nın e-postasına düşer.",
     "k": [("rIteXPSs", "Call logs. This is an extremely useful section. Let me explain to you why. This is your feedback loops.")]},
]


def e(s):
    return _html.escape(s, quote=True)


# ── ortak.css'ten landing çerçevesi (OKUNUR, değiştirilmez) ─────────────────
ALINACAK = [':root', '@media (prefers-color-scheme: dark)', ':root[data-theme="dark"]', '*', 'body', '.sayfa', 'a',
            'h1,h2,h3', 'h1', 'h2', 'p', '.ust', '.ust svg', '.ust .marka', '.ust .alt', '.gozetim', '.gorunen',
            '.k', '.k:hover,.k:focus,.k.acik', '.k .k-balon', '.k.acik .k-balon', '.k .k-balon.alt', '.k .k-balon b',
            '.k .k-balon i', '.k .k-balon i::before', '@keyframes k-gir', '@media (prefers-reduced-motion:reduce)',
            '.rozetli', '.pill', '.pill.vurgu', '.pill.cerceve', '.pill:focus-visible']


def css_bloklari(css):
    """Üst düzey blokları (seçici, gövde) olarak böler; yorumlar atılır."""
    css = re.sub(r"/\*.*?\*/", "", css, flags=re.S)
    out, i, n = [], 0, len(css)
    while i < n:
        j = css.find("{", i)
        if j < 0:
            break
        secici = css[i:j].strip()
        d, k = 1, j + 1
        while k < n and d:
            d += {"{": 1, "}": -1}.get(css[k], 0)
            k += 1
        out.append((secici, css[i:k].strip()))
        i = k
    return out


def cerceve_css():
    kaynak = (BASE / "ortak.css").read_text(encoding="utf-8")
    bloklar = css_bloklari(kaynak)
    secilen, bulunan = [], set()
    for sec, metin in bloklar:
        if sec in ALINACAK and not (sec == "@media (prefers-reduced-motion:reduce)" and ".k.acik" not in metin):
            if sec in bulunan and sec != "@media (prefers-reduced-motion:reduce)":
                continue
            secilen.append(metin)
            bulunan.add(sec)
    eksik = [s for s in ALINACAK if s not in bulunan]
    if eksik:
        raise KapiDurdu("ortak.css beklenen kuralları taşımıyor (çerçeve değişmiş olabilir): %s" % eksik)
    return "\n".join(secilen)


OZEL_CSS = """
/* robotla-konus · sayfaya özel. Renk ve yazı ortak.css değişkenlerinden; yeni renk 0. */
.sayfa.konus{padding-block:28px 64px}
.giris h1{margin:0 0 12px}
.giris .gorunen{margin-bottom:14px}
.yz{display:flex;gap:10px;align-items:baseline;font-size:15.5px;line-height:1.5;margin:0 0 12px}
.sahne{background:var(--kart);border-radius:22px;box-shadow:var(--golge);padding:22px;display:grid;gap:14px;justify-items:start}
.pill.buyuk{font-size:17px;padding:18px 26px;min-height:56px;width:100%;max-width:420px}
/* Durum rengi iki şemada da görünür: seçici koyu şema kuralından (0,5,0) güçlü (0,5,2). Öz-denetim 5. tur ölçtü. */
html .sahne[data-durum="konusuyor"] button.pill.vurgu.buyuk,html .sahne[data-durum="baglaniyor"] button.pill.vurgu.buyuk,html .sahne[data-durum="izin"] button.pill.vurgu.buyuk{background:var(--pill);color:var(--pill-yazi)}
.pill:disabled{cursor:default}
/* Tek CTA karşıtlığı ≥ 4,5:1 (öz-denetim 4. tur ölçtü: ortak .pill.vurgu açıkta 4,22 · koyuda 2,96). Yeni renk yok:
   açıkta --vurgu-metin zemin + beyaz, koyuda --vurgu zemin + --zemin yazı. ortak.css DEĞİŞMEDİ. */
.pill.vurgu.buyuk{background:var(--vurgu-metin);color:#fff}
@media (prefers-color-scheme: dark){:root:not([data-theme="light"]) .pill.vurgu.buyuk{background:var(--vurgu);color:var(--zemin)}}
:root[data-theme="dark"] .pill.vurgu.buyuk{background:var(--vurgu);color:var(--zemin)}
/* Metin içi bağlar da dokunma hedefi: kutu dikeyde ≥ 44 px, satır aralığı değişmez (YctmS3iZ). */
.durum a,.mikrofon a,.kayit a{display:inline-block;padding-block:14px;margin-block:-14px}
.durum{font-size:15.5px;line-height:1.5;color:var(--murekkep)}
.durum a{font-weight:600}
.sahne[data-durum="hata"] .durum{color:var(--vurgu-metin)}
.canli{width:100%}
.canli-ust{display:flex;align-items:center;gap:10px;font-size:14px;font-weight:600}
.nabiz{width:12px;height:12px;border-radius:50%;background:var(--vurgu);flex:none}
.sahne[data-kim="dinliyor"] .nabiz{background:var(--iyi)}
@media (prefers-reduced-motion:no-preference){.sahne[data-kim="robot"] .nabiz{animation:nabiz 1s ease-in-out infinite}
  @keyframes nabiz{0%,100%{transform:scale(1);opacity:1}50%{transform:scale(1.5);opacity:.6}}}
.sure{margin-left:auto;font-family:var(--mono);font-variant-numeric:tabular-nums;font-weight:500;color:var(--soluk)}
.mikrofon{font-size:14.5px;line-height:1.5;color:var(--soluk);margin:0 0 16px}
.mikrofon a{color:var(--murekkep);font-weight:600}
.iz{margin-top:34px;padding-top:26px;border-top:1px solid var(--cizgi)}
.iz ul{list-style:none;margin:0;padding:0;display:grid;gap:12px}
.iz li{font-size:15.5px;line-height:1.55}
/* Balon satıra göre konumlanır (çipe göre değil): 375 px'te sağdan taşmaz (öz-denetim 6. tur ölçtü: 3 çipte 18-113 px taşma). */
.iz li{position:relative}
.iz li .k{margin-left:4px;display:inline-flex;align-items:center;min-height:44px;padding-block:0;margin-block:2px;position:static}
.iz li .k .k-balon{max-width:min(300px,100%)}
.iz .ipucu{font-size:14px;color:var(--soluk);margin:-4px 0 14px}
.kayit{font-size:14px;line-height:1.5;color:var(--soluk);margin-top:22px}
.kayit a{color:var(--murekkep);font-weight:600}
"""


# ── sayfa ────────────────────────────────────────────────────────────────────
def kimlik_cipi(kimlik, soz):
    kisa = kimlik   # kısaltma yok: uzun (ULID) kimlik kısaltılınca karta geri çözülemez
    return ('<button type="button" class="k" aria-expanded="false" data-k>kaynak izi · %s'
            '<span class="k-balon" role="note"><b>kaynak izi · %s</b><i>%s</i></span></button>') % (e(kisa), e(kisa), e(soz))


def sayfa_bas():
    iz = "".join("<li>%s %s</li>" % (e(x["tr"]), " ".join(kimlik_cipi(k, s) for k, s in x["k"])) for x in IZ)
    ld = {"@context": "https://schema.org", "@type": "WebPage", "name": M["title"], "description": M["desc"],
          "inLanguage": "tr", "url": "https://recla.app/robotla-konus",
          "isPartOf": {"@type": "WebSite", "name": "Recla", "url": "https://recla.app/"},
          "publisher": {"@type": "Organization", "name": "Recla", "url": "https://recla.app/"}}
    metin_json = json.dumps({k: v for k, v in M.items() if k.startswith(("h_", "dugme", "hazir", "izin", "baglaniyor",
                                                                         "konusuyor", "robot_", "dinliyor", "bitti", "kalan"))},
                            ensure_ascii=False).replace("</", "<\\/")
    js = JS.replace("@@SDK@@", SDK).replace("@@UC@@", UC_TABANI).replace("@@SURE@@", str(EN_UZUN_SN))
    return """<!doctype html>
<html lang="tr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"><meta name="robots" content="noindex,nofollow"><title>{title}</title><meta name="description" content="{desc}"><meta property="og:type" content="website"><meta property="og:title" content="{title}"><meta property="og:description" content="{desc}"><meta property="og:image" content="https://recla.app/public/og-cover.png"><meta property="og:locale" content="tr_TR"><meta name="twitter:card" content="summary_large_image"><meta name="theme-color" content="#F6F4EF" media="(prefers-color-scheme: light)"><meta name="theme-color" content="#1B1A17" media="(prefers-color-scheme: dark)"><link rel="icon" type="image/svg+xml" href="/icon.svg"><link rel="apple-touch-icon" href="/apple-touch-icon.png"><link rel="preconnect" href="https://cdn.jsdelivr.net" crossorigin>
<!-- ÜRETİLDİ: python3 tools/kur/kur_robotla.py · elle düzenleme bir sonraki basımda kaybolur · robot: $/Robotlar/satis/skills/sesli-ajan -->
<style>
:root{{color-scheme:light dark}}html,body{{margin:0}}[hidden]{{display:none!important}}
{cerceve}
{ozel}</style>
<script type="application/ld+json">{ld}</script>
</head><body>
<main class="sayfa konus">
<header class="ust">{isaret}<div><div class="marka">Recla</div><div class="alt">satış robotu</div></div></header>
<section class="giris" aria-labelledby="baslik">
<p class="gozetim">{gozetim}</p>
<h1 id="baslik">{h1}</h1>
<p class="gorunen">{giris}</p>
<p class="yz"><span class="rozetli">{yz_rozet}</span><span>{yz}</span></p>
<p class="mikrofon">{mikrofon} <a href="/gizlilik">{gizlilik}</a></p>
<div class="sahne" data-durum="hazir" data-kim="">
<button type="button" class="pill vurgu buyuk" data-dugme>{dugme}</button>
<p class="durum" role="status" aria-live="polite" data-durum-metni>{hazir} <a href="/randevu">recla.app/randevu</a></p>
<div class="canli" data-canli hidden><div class="canli-ust"><span class="nabiz" aria-hidden="true"></span><span data-kim-metni></span><span class="sure"><span class="gizli-metin">{kalan} </span><span data-sure>{sure}</span></span></div></div>
</div>
<noscript><p class="durum">{js_yok}</p></noscript>
</section>
<section class="iz" aria-labelledby="iz-baslik">
<p class="gozetim" id="iz-baslik">{iz_baslik}</p>
<p class="ipucu">{iz_ipucu}</p>
<ul>{iz}</ul>
</section>
<p class="kayit">{kayit} <a href="/robots">{robotlar}</a></p>
</main>
<script type="application/json" id="konus-metin">{metin}</script>
<script type="module">{js}</script>
</body></html>
""".format(title=e(M["title"]), desc=e(M["desc"]), cerceve=cerceve_css(), ozel=OZEL_CSS.strip() + "\n.gizli-metin{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}\n",
               ld=json.dumps(ld, ensure_ascii=False), isaret=ISARET, gozetim=e(M["gozetim"]), h1=e(M["h1"]),
               giris=e(M["giris"]), yz_rozet=e(M["yz_rozet"]), yz=e(M["yz"]), dugme=e(M["dugme"]), hazir=e(M["hazir"]),
               kalan=e(M["kalan"]), mikrofon=e(M["mikrofon"]), js_yok=e(M["js_yok"]), iz_baslik=e(M["iz_baslik"]),
               iz_ipucu=e(M["iz_ipucu"]), iz=iz, sure="%d:%02d" % divmod(EN_UZUN_SN, 60), gizlilik=e(M["gizlilik"]), kayit=e(M["kayit"]),
               robotlar=e(M["robotlar"]), metin=metin_json, js=js)


JS = r"""
// robotla-konus · tek düğme. Vapi Web SDK'sı AYNI ORIGIN'deki uca yönlenir; SDK'ya verilen
// "anahtar" bir yer tutucudur, sunucu onu okumaz. Asistan kimliği ve süre tavanı sunucuda sabittir.
const SDK = '@@SDK@@';
const UC = location.origin + '@@UC@@';
const EN_UZUN = @@SURE@@;
const M = JSON.parse(document.getElementById('konus-metin').textContent);
const q = (s) => document.querySelector(s);
const sahne = q('[data-durum]'), dugme = q('[data-dugme]'), metin = q('[data-durum-metni]');
const canli = q('[data-canli]'), kimMetni = q('[data-kim-metni]'), sure = q('[data-sure]');
let vapi = null, durum = 'hazir', basla = 0, tik = null, bitti = false;
// SDK sayfa açılınca arka planda yüklenir: düğmeye basınca CDN beklenmesin. Ölçüldü 23 Eyl 03:43: tık anında
// yüklenen SDK bir koşuda görüşmeyi ~55 sn geciktirdi (önceki üç koşuda 6,9 sn).
let sdkSozu = null;
const sdkYukle = () => (sdkSozu = sdkSozu || import(SDK).catch((e) => { sdkSozu = null; throw e; }));
const onYukle = () => sdkYukle().catch(() => {});   // ön yükleme sessiz; asıl çağrı hatayı yine görür
if (document.readyState === 'complete') onYukle(); else addEventListener('load', onYukle, { once: true });

function durumYap(d, m, randevuBagi) {
  durum = d; sahne.dataset.durum = d;
  metin.textContent = m || '';
  if (randevuBagi) { const a = document.createElement('a'); a.href = '/randevu'; a.textContent = 'recla.app/randevu'; metin.append(' ', a); }
  const suruyor = d === 'konusuyor' || d === 'baglaniyor';
  dugme.textContent = suruyor ? M.dugme_bitir : M.dugme;
  dugme.disabled = d === 'izin';
  canli.hidden = d !== 'konusuyor';
}
function kimYap(k) { sahne.dataset.kim = k; kimMetni.textContent = k === 'robot' ? M.robot_konusuyor : M.dinliyor; }
function sureYaz() {
  const gecen = Math.floor((Date.now() - basla) / 1000);
  // Bekçi: süre tavanı + 20 sn geçtiyse ve bitiş haberi gelmediyse görüşme bitmiş sayılır.
  if (gecen > EN_UZUN + 20 && durum === 'konusuyor') { if (vapi) vapi.stop(); return bitir(); }
  const kalan = Math.max(0, EN_UZUN - gecen);
  sure.textContent = Math.floor(kalan / 60) + ':' + String(kalan % 60).padStart(2, '0');
}
function hataGoster(neden) {
  clearInterval(tik);
  // Her hata dalı bir çıkış verir: konuşamayan ziyaretçi saatini kendisi seçebilir (rIteXPSs: alternatif ver).
  const m = { rate_ip: [M.h_rate_ip, 1], rate_total: [M.h_rate_total, 1], mesgul: [M.h_mesgul, 1], rate: [M.h_rate, 1],
              mikrofon: [M.h_mikrofon, 1], desteksiz: [M.h_desteksiz, 1], koptu: [M.h_koptu, 1] }[neden] || [M.h_varsayilan, 1];
  durumYap('hata', m[0], !!m[1]);
}
function nedenOku(ev) {
  const e = (ev && ev.error) || {};
  const g = (e.error && typeof e.error === 'object') ? e.error : ((e.message && typeof e.message === 'object') ? e.message : {});
  return g.reason || null;
}
function bitir() {
  if (bitti) return; bitti = true;
  clearInterval(tik);
  if (durum !== 'hata') durumYap('bitti', M.bitti, true);
}

async function baslat() {
  bitti = false;
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return hataGoster('desteksiz');
  // Önce izin: görüşme, ziyaretçi izin penceresini okurken açılıp süresini ve günlük hakkını yemesin.
  durumYap('izin', M.izin);
  try {
    const akis = await navigator.mediaDevices.getUserMedia({ audio: true });
    akis.getTracks().forEach((t) => t.stop());
  } catch (e) { return hataGoster('mikrofon'); }
  durumYap('baglaniyor', M.baglaniyor);
  // jsDelivr'in +esm paketi CommonJS modülünü sarar: sınıf `default.default`'ta (ölçüldü 23 Eyl 02:5x,
  // "Vapi is not a constructor"). İki biçim de kabul edilir.
  try {
    const m = await sdkYukle();
    const Vapi = (m.default && m.default.default) || m.default;
    vapi = new Vapi('recla', UC);
  } catch (e) { return hataGoster('yuklenemedi'); }
  vapi.on('call-start', () => { basla = Date.now(); durumYap('konusuyor', M.konusuyor); kimYap('robot'); sureYaz(); tik = setInterval(sureYaz, 1000); });
  vapi.on('speech-start', () => kimYap('robot'));
  vapi.on('speech-end', () => kimYap('dinliyor'));
  vapi.on('call-end', bitir);
  vapi.on('camera-error', () => hataGoster('mikrofon'));
  vapi.on('error', (ev) => {
    if (durum === 'baglaniyor' || durum === 'izin') return hataGoster(nedenOku(ev));
    // Görüşme sırasında yalnız bağlantıyı düşüren hata sayılır (Daily 'error' ölümcüldür; ses işleme uyarıları değil).
    // Sessiz kopma yok: ekran "sürüyor" demeye devam etmez (Zq08YOqu).
    if (durum === 'konusuyor' && ev && (ev.type === 'daily-error' || ev.type === 'daily-call-join-error')) {
      bitti = true; if (vapi) vapi.stop(); hataGoster('koptu');
    }
  });
  let c = null;
  try { c = await vapi.start('recla-teshis'); } catch (e) { c = null; }
  if (!c && durum === 'baglaniyor') hataGoster(null);
}

dugme.addEventListener('click', () => {
  if (durum === 'konusuyor' || durum === 'baglaniyor') { if (vapi) vapi.stop(); bitir(); return; }
  if (durum === 'izin') return;
  baslat();
});
addEventListener('pagehide', () => { if (vapi) vapi.stop(); });

// Kaynak izi çipleri: dokununca kuralın kendi cümlesi açılır.
document.querySelectorAll('[data-k]').forEach((b) => b.addEventListener('click', () => {
  const acik = !b.classList.contains('acik');
  document.querySelectorAll('[data-k].acik').forEach((x) => { x.classList.remove('acik'); x.setAttribute('aria-expanded', 'false'); });
  if (acik) { b.classList.add('acik'); b.setAttribute('aria-expanded', 'true'); }
}));
"""


def _renk(h):
    h = h.strip().lstrip("#")
    if len(h) == 3:
        h = "".join(x * 2 for x in h)
    return [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]


def _parlaklik(h):
    c = [x / 12.92 if x <= 0.03928 else ((x + 0.055) / 1.055) ** 2.4 for x in _renk(h)]
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]


def karsitlik(a, b):
    la, lb = sorted([_parlaklik(a), _parlaklik(b)], reverse=True)
    return (la + 0.05) / (lb + 0.05)


def cta_karsitlik_kotu(stil):
    """Düğmenin iki şemadaki karşıtlığı (WCAG oranı). Renkler BASILAN kuraldan okunur, değişkenler ortak.css'ten çözülür."""
    css = (BASE / "ortak.css").read_text(encoding="utf-8")
    acik = dict(re.findall(r"--([\w-]+):(#[0-9A-Fa-f]{6})", css.split("@media (prefers-color-scheme: dark)")[0]))
    koyu = dict(re.findall(r"--([\w-]+):(#[0-9A-Fa-f]{6})", css.split(":root[data-theme=\"dark\"]")[1].split("}")[0]))

    def coz(deger, tablo):
        deger = deger.strip()
        m = re.match(r"var\(--([\w-]+)\)", deger)
        return tablo.get(m.group(1)) if m else deger

    kural_acik = re.findall(r"(?:^|\n|\})\.pill\.vurgu\.buyuk\{background:([^;]+);color:([^}]+)\}", stil)
    kural_koyu = re.findall(r":root\[data-theme=\"dark\"\] \.pill\.vurgu\.buyuk\{background:([^;]+);color:([^}]+)\}", stil)
    if not kural_acik or not kural_koyu:
        return 2
    oranlar = [karsitlik(coz(kural_acik[-1][0], acik), coz(kural_acik[-1][1], acik)),
               karsitlik(coz(kural_koyu[-1][0], koyu), coz(kural_koyu[-1][1], koyu))]
    return len([o for o in oranlar if o < 4.5])

DUGME_IZINLI = {
    ".pill", ".pill.cerceve", ".pill.vurgu", ".pill.vurgu.buyuk",
    ':root:not([data-theme="light"]) .pill.vurgu.buyuk', ':root[data-theme="dark"] .pill.vurgu.buyuk',
    'html .sahne[data-durum="konusuyor"] button.pill.vurgu.buyuk', 'html .sahne[data-durum="baglaniyor"] button.pill.vurgu.buyuk',
    'html .sahne[data-durum="izin"] button.pill.vurgu.buyuk', ".pill:focus-visible", ".pill:disabled", ".pill.buyuk",
}


def _kurallar(css):
    """(seçici, gövde) çiftleri; @media içleri de açılır."""
    out = []
    for sec, blok in css_bloklari(css):
        govde = blok[blok.index("{") + 1:blok.rindex("}")]
        if sec.startswith("@media"):
            out += _kurallar(govde)
        elif not sec.startswith("@"):
            out.append((sec, govde))
    return out


def izinsiz_dugme_kurallari(stil):
    kotu = []
    for sec, govde in _kurallar(stil):
        if not re.search(r"(^|[;\s])(background|color)\s*:", govde):
            continue
        for s in (x.strip() for x in sec.split(",")):
            if (".pill" in s or "[data-dugme]" in s or ".buyuk" in s) and s not in DUGME_IZINLI:
                kotu.append(s)
    return kotu


# ── kapılar ──────────────────────────────────────────────────────────────────
def katla(t):
    """Recla/CLAUDE.md §2: karşılaştırma uzayı. İ I i ı → i, aksan silinir."""
    t = t.replace("İ", "i").replace("I", "i").replace("ı", "i").lower()
    t = unicodedata.normalize("NFKD", t)
    return "".join(c for c in t if not unicodedata.combining(c))


def kelimeler(t):
    return re.findall(r"[^\W\d_]+", katla(t))


YASAK_AD = re.compile(r"(?i)kamp[üu]s|\bTRW\b|The Real World|\bDojo\b|cheatsheet|puzzle|bulmaca|\bCIA\b|profes[öo]r|professor|\bTate\b|Tristan|Andrew|cobra[\s_-]*tate|Hustlers?\s*University")
KISI = re.compile(r"(?i)özgür|ozgur|yusuf|askon|zaim|hocam?\b|\bcarol\b|\bmegan\b|\blinda\b")
FIYAT = re.compile(r"[$€£₺]|\bTL\b|\bUSD\b|fiyat|ücret|\bprice")
BIZ_TR = {"biz", "bize", "bizi", "bizim", "bizden", "bizde", "bizimle", "bizce", "bizler"}
SIR = re.compile(r"(?i)x-recla-secret|bearer\s+[a-z0-9]|api[_-]?key|sk_live|[0-9a-f]{32,}")


def kapilar(html):
    sonuc = {}
    sonuc["em dash"] = html.count("—") + html.count("&mdash;") + html.lower().count("\\u2014")
    gorunen = list(M.values()) + [x["tr"] for x in IZ]
    sozler = [s for x in IZ for _, s in x["k"]]
    ders = [w for x in gorunen for w in kelimeler(x) if w.startswith("ders")]
    ders += [w for x in gorunen + sozler for w in kelimeler(x) if w.startswith("lesson")]
    sonuc["'ders' / 'lesson' (görünen)"] = len(ders)
    sonuc["kaynak özel adı"] = len(YASAK_AD.findall(html))
    sonuc["kişi adı"] = len(KISI.findall(html))
    biz = [w for x in gorunen for w in kelimeler(x) if w in BIZ_TR or w.endswith("yoruz") or w.endswith(("acagiz", "ecegiz"))]
    sonuc["'biz' dili"] = len(biz)
    sonuc["fiyat"] = len([x for x in gorunen if FIYAT.search(x)])
    sonuc["h1"] = len(re.findall(r"<h1[\s>]", html))
    sonuc["düğme (CTA)"] = html.count("data-dugme>")
    sonuc["noindex"] = 1 if '<meta name="robots" content="noindex,nofollow">' in html else 0
    sonuc["'yapay zekâ' satırı"] = 1 if "Karşındaki bir yapay zekâ" in html else 0
    sonuc["/gizlilik bağlantısı"] = 1 if 'href="/gizlilik"' in html else 0
    sonuc["SDK sürümü sabit"] = 1 if re.search(r"@vapi-ai/web@\d+\.\d+\.\d+/", html) else 0
    sonuc["anahtar/sır izi"] = len(SIR.findall(html))
    sonuc["'@@' yer tutucu"] = html.count("@@")
    # Her hata dalında /randevu çıkışı (öz-denetim 2. tur): bayrağı 0 olan dal sayısı 0 olmalı.
    sonuc["çıkışsız hata dalı"] = len(re.findall(r"\[M\.h_\w+, 0\]", html))
    # Kaynak izi çipi dokunma hedefi ≥ 44 px (YctmS3iZ: "tiny touch targets (<44px)"), öz-denetim 3. tur.
    stil = "".join(re.findall(r"<style>(.*?)</style>", html, re.S))
    sonuc["CTA karşıtlığı 4,5 altı şema"] = cta_karsitlik_kotu(stil)
    # Basılan stilin SON kuralı okunur (sonra yazılan kural öncekini ezer).
    # Tek blok şartı: aynı seçici iki kez basılırsa kademe belirsizleşir, kapı yanlış yeşil verebilir (6. tur).
    cip = re.findall(r"\.iz li \.k\{([^}]*)\}", stil)
    sonuc["44 px altı kaynak izi çipi"] = 0 if len(cip) == 1 and "min-height:44px" in cip[0] and "position:static" in cip[0] else 1
    sonuc["balon satıra bağlı değil (taşma riski)"] = 0 if re.search(r"\.iz li\{position:relative\}", stil) and re.search(r"\.iz li \.k \.k-balon\{max-width:min\(300px,100%\)\}", stil) else 1
    sonuc["CTA kuralı tek blok değil"] = 0 if len(re.findall(r"(?:^|\n|\})\.pill\.vurgu\.buyuk\{", stil)) == 1 else 1
    # İzin listesi (7. tur): düğmenin zeminini ya da yazı rengini değiştiren HER kural bilinen seçicilerden biri olmalı.
    # Önüne seçici eklenmiş daha güçlü bir kural (html body .pill.vurgu.buyuk gibi) kapıdan geçemez.
    sonuc["izinsiz düğme renk kuralı"] = len(izinsiz_dugme_kurallari(stil))
    bag = re.findall(r"\.durum a,\.mikrofon a,\.kayit a\{([^}]*)\}", stil)
    sonuc["44 px altı metin içi bağ kuralı"] = 0 if bag and re.search(r"padding-block:(1[4-9]|[2-9]\d)px", bag[-1]) else 1
    sonuc["koyu şemada durum rengi ezilen düğme"] = 0 if 'html .sahne[data-durum="izin"] button.pill.vurgu.buyuk' in stil else 1
    # Sayı tek kaynak (magician satır 4): sayfadaki "üç dakika" = n8n vapi-web akışının süre tavanı.
    # Akış JSON'u depoda; Code düğümündeki AYAR.WEB_SURE_SN okunur, elle yazılmış ikinci bir sayı yok.
    akis = DEPO / "n8n-workflows" / "vapi-web.json"
    sure = None
    if akis.exists():
        for n in json.loads(akis.read_text(encoding="utf-8")).get("nodes", []):
            m = re.search(r'"WEB_SURE_SN": (\d+)', (n.get("parameters") or {}).get("jsCode", ""))
            if m:
                sure = int(m.group(1))
    soz = {1: "bir", 2: "iki", 3: "üç", 4: "dört", 5: "beş"}.get((sure or 0) // 60)
    tutarli = bool(sure == EN_UZUN_SN and soz and all(katla(soz + " dakika") in katla(M[a]) for a in ("hazir", "giris"))
                   and ("<span data-sure>%d:%02d</span>" % divmod(sure, 60)) in html)
    sonuc["sayı tek kaynak (akış süre tavanı = sayfa)"] = 1 if tutarli else 0
    if not KARTLAR.is_dir():
        raise KapiDurdu("kart dizini okunamadı: %s (RECLA_OLCUM_KOK)" % KARTLAR)
    kimlikler = {k for x in IZ for k, _ in x["k"]}
    kayip = sorted(i for i in kimlikler if not list(KARTLAR.glob("*/%s.md" % i)) and not list(KARTLAR.glob("*/%s*.md" % i)))
    sonuc["kartı olmayan kimlik"] = len(kayip)

    def duz(x):
        return re.sub(r"[\s\"'“”‘’>\\*]+", " ", x).strip().lower()
    alintisiz = []
    for x in IZ:
        for k, s in x["k"]:
            kart = list(KARTLAR.glob("*/%s.md" % k)) or list(KARTLAR.glob("*/%s*.md" % k))
            if kart and duz(s) not in duz(kart[0].read_text(encoding="utf-8")):
                alintisiz.append(k)
    sonuc["kartta bulunmayan alıntı"] = len(alintisiz)
    sonuc["_kimlik_sayisi"] = len(kimlikler)
    beklenen = {"h1": 1, "düğme (CTA)": 1, "noindex": 1, "'yapay zekâ' satırı": 1, "/gizlilik bağlantısı": 1, "SDK sürümü sabit": 1,
                "sayı tek kaynak (akış süre tavanı = sayfa)": 1}
    kotu = [(a, v) for a, v in sonuc.items() if not a.startswith("_") and v != beklenen.get(a, 0)]
    if kotu:
        ek = (" · kayıp kimlik: %s" % kayip) if kayip else ""
        ek += (" · alıntısız: %s" % sorted(set(alintisiz))) if alintisiz else ""
        ek += (" · 'ders': %s" % ders[:5]) if ders else ""
        ek += (" · 'biz': %s" % biz[:5]) if biz else ""
        raise KapiDurdu("KAPI KALDI, hiçbir şey yazılmadı: %s%s" % (kotu, ek))
    return sonuc


def main():
    html = sayfa_bas()
    sonuc = kapilar(html)
    html = TD.uygula(html, "robotla-konus.html")
    if "--kontrol" in sys.argv:
        eski = SAYFA.read_text(encoding="utf-8") if SAYFA.exists() else ""
        if eski != html:
            raise KapiDurdu("KAPI KALDI: robotla-konus.html kaynaktan farklı (kur_robotla.py ile yeniden bas)")
        print("robotla-konus.html kaynakla aynı")
    else:
        SAYFA.write_text(html, encoding="utf-8")
        print("yazıldı: %s (%d bayt)" % (SAYFA, len(html.encode("utf-8"))))
    for a, v in sonuc.items():
        print("  %-30s %s" % (a.lstrip("_"), v))


if __name__ == "__main__":
    main()
