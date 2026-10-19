# -*- coding: utf-8 -*-
"""/teshis = teşhis talebi formu, ONAYLI prototip v6 (kullanıcı "v6 icin evet", 13 Eki 2026). Sayfa elle yazılmaz, buradan basılır.

TABAN = landing standartı (origin/prototip/landing-beyin prototip/landing-kose/index.html @04bdd0fc, DKS §BJ: h1.lp-ust 13 px etiket +
p.lp-birim, menüde ikinci katman, tuş solu 13 px) → kopyası tools/kur/kaynak/landing-kose-04bdd0fc.html. Ortak parçalar (head stilleri,
sahne, HUD, menü + ikinci katman, künye betiği, FAQPage) tabandan AYNEN; v6'nın dönüşümü (plan-anlik/20261013-S3-ONARIM/prototip-390/v6/uret.py)
güncel tabana uyarlandı. Üç bölge: (1) üst yuvalar (13 px "Teşhis talebi" h1 · 52 px n/8 · 15 px soru · 13 px canlı künye · ADAY yuvası)
(2) orta beyin boş (3) alt bant (.sb-alt-blok, landing'de 179 px): durum çipleri (seçili = yeşil nokta), alanlar, tek beyaz tuş.
SEO kimliği bugünkü /teshis'ten (f3126358) birebir: tools/kur/kaynak/teshis-seo-f3126358.html (robots · canonical · og · title ·
description · JSON-LD). Form betiği tools/kur/teshis_form.src.js (sayfaya gömülür). Ölçüm: assets/olcum.js (?v= içerik özeti, kur_magician
HIZ_SURUM ile aynı kural) + assets/olcum-donusum.js.
  python3 tools/kur/kur_teshis_form.py            # teshis/index.html basar
  python3 tools/kur/kur_teshis_form.py --denetle  # basılı = üretilen mi (fark varsa çıkış 1, yazmaz)
"""
import hashlib, pathlib, re, sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import kur_yorum_suz   # B15: yayına giden kopyada iç iz taşıyan yorum 0 (üretici yazarken süzer)

KOK = pathlib.Path(__file__).resolve().parents[2]
KAYNAK = KOK / "tools/kur/kaynak"
TABAN = KAYNAK / "landing-kose-04bdd0fc.html"
SEO = KAYNAK / "teshis-seo-f3126358.html"
BETIK = KOK / "tools/kur/teshis_form.src.js"
HEDEF = KOK / "teshis/index.html"


def tek(s, a, b):
    assert s.count(a) == 1, "tabanda tek değil: " + a[:80]
    return s.replace(a, b)


def surum(yol):   # kur_magician._surum ile aynı
    return hashlib.sha1((KOK / yol).read_bytes()).hexdigest()[:8]


EK = """<style id="tf-v6">
/* /teshis v6 ekleri — landing kurallarına dokunmaz. Yüzeyler landing'in durum çipinden (.sb-durum: rgba(10,14,26,.55) · blur 10 · --cizgi · 13 px). */
.sb-hud form,.sb-hud input,.sb-hud label{pointer-events:auto}
.tf-bant{display:flex;flex-direction:column;gap:4px}
.tf-cipler{display:flex;flex-wrap:wrap;gap:4px 6px}   /* satır aralığı 4: 4 çip satırı + tuş satırı bant bütçesine (179 px) sığar */
.tf-cipler[hidden],.tf-bant [hidden]{display:none}
/* "Diğer (yaz)" alanı çiplerin satırında (ayrı satır açmaz; bant bütçesi) */
.tf-cipler .tf-alan{flex:1 1 150px;position:relative}
.tf-cipler .tf-alan::before{content:"";position:absolute;z-index:1;left:12px;top:11px;width:8px;height:8px;border-radius:50%;background:var(--yesil);box-shadow:0 0 10px var(--yesil)}   /* seçili "Diğer" = durum çipinin canlı noktası */
.tf-cipler .tf-alan input{padding-left:28px;height:30px;font-size:13px}
.tf-gizli{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)}
button.sb-durum{max-width:100%;font-family:var(--font);cursor:pointer;color:var(--soluk);position:relative}
/* DKS §BJ: dokunma alanı ≥44 px — görünen çip 30 px kalır, tıklama alanı üstte/altta 7 px genişler (30+14=44) */
button.sb-durum::after{content:"";position:absolute;left:0;right:0;top:-7px;bottom:-7px}
/* landing durum çipinde overflow:hidden (üç nokta için) ::after alanını keser (canlı ölçüm 14 Eki: 30 px) → düğme taşmaya açık, üç nokta yazı span'ında */
button.sb-durum{overflow:visible}
button.sb-durum>span{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
button.sb-durum[data-hal=canli]{color:var(--yazi)}
.tf-alan{display:grid;gap:3px;font-size:12px;color:var(--soluk);min-width:0}
.tf-alan input{width:100%;height:36px;padding:0 12px;border-radius:999px;border:1px solid var(--cizgi);background:rgba(10,14,26,.55);color:var(--yazi);
  font:400 14px var(--font);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px)}
.tf-alan input:focus{outline:2px solid var(--mavi);outline-offset:1px;border-color:transparent}
.tf-alan input[disabled]{opacity:.45}
.tf-hata input{border-color:#ff453a}
.tf-h{font-size:11px;color:#ff6b61;min-height:0}
.tf-h:empty{display:none}
.tf-h a{color:inherit}
.tf-ikili{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.tf-yigin{display:grid;gap:6px}
.tf-kutu{display:flex;align-items:flex-start;gap:8px;font-size:12px;line-height:1.4;color:var(--soluk);cursor:pointer}
.tf-kutu input{width:18px;height:18px;margin:0;flex:none;accent-color:var(--yesil)}
.tf-sol{display:flex;align-items:center;gap:10px;min-width:0}
.tf-geri{border:0;background:transparent;padding:0;color:inherit;font:inherit;text-decoration:underline;text-underline-offset:3px;cursor:pointer;min-height:44px}
.tf-geri[hidden]{display:none}
button.lp-cta{cursor:pointer}
.lp-cta[disabled]{opacity:.35;cursor:default}
.tf-not{margin:0;font-size:13px;line-height:1.35;color:var(--soluk)}
.tf-not b{color:var(--yazi);font-weight:600}
#lp-alt.tf-aday{color:var(--altin)!important;font-size:13px!important}
</style>
"""

BANT = '''    <form class="sb-alt-blok" id="teshis-formu" novalidate>
      <div class="tf-bant">
        <div class="tf-bant" data-akis-adim="form">
        <div class="tf-cipler" id="tf-secenek" role="radiogroup" aria-labelledby="tf-soru"></div>
        <label class="tf-alan" id="tf-diger" hidden><span id="tf-diger-e" class="tf-gizli">Sektörünü yaz</span><input id="tf-diger-g" type="text" maxlength="120" enterkeyhint="next" placeholder="Sektörünü yaz"></label>
        <div class="tf-ikili" data-adim="4" hidden><label class="tf-alan" data-k="isletme">İşletmenin adı<input name="isletme" type="text" maxlength="120" autocomplete="organization"><span class="tf-h" data-h="isletme"></span></label><label class="tf-alan" data-k="sehir">Şehir<input name="sehir" type="text" maxlength="80" autocomplete="address-level2"><span class="tf-h" data-h="sehir"></span></label></div>
        <div class="tf-yigin" data-adim="5" hidden><label class="tf-alan" data-k="site_adresi">Web sitenin adresi<input name="site_adresi" type="text" inputmode="url" autocomplete="url" maxlength="200" placeholder="ornek.com"><span class="tf-h" data-h="site_adresi"></span></label><div class="tf-cipler"><button type="button" class="sb-durum" id="tf-sitem-yok" aria-pressed="false"><i></i><span>Sitem yok</span></button></div></div>
        <div class="tf-ikili" data-adim="6" hidden><label class="tf-alan" data-k="ad">Adın<input name="ad" type="text" maxlength="80" autocomplete="given-name"><span class="tf-h" data-h="ad"></span></label><label class="tf-alan" data-k="soyad">Soyadın<input name="soyad" type="text" maxlength="80" autocomplete="family-name"><span class="tf-h" data-h="soyad"></span></label></div>
        <div class="tf-ikili" data-adim="7" hidden><label class="tf-alan" data-k="eposta">E-postan<input name="eposta" type="email" maxlength="120" autocomplete="email" inputmode="email"><span class="tf-h" data-h="eposta"></span></label><label class="tf-alan" data-k="telefon">Telefonun<input name="telefon" type="tel" maxlength="24" autocomplete="tel" inputmode="tel" placeholder="05xx xxx xx xx"><span class="tf-h" data-h="telefon"></span></label></div>
        <div class="tf-yigin" data-adim="8" hidden><label class="tf-kutu" data-k="riza"><input type="checkbox" name="riza"><span>████ rıza metni [RESMİ] · KVKK bağlantısı burada<br><span class="tf-h" data-h="riza"></span></span></label><p class="tf-h" id="tf-gonder-h" role="alert"></p></div>
        </div>
        <div class="tf-yigin" data-akis-adim="alindi" hidden>
          <p class="tf-not"><b id="t-eposta"></b> adresine bir e-posta gönderiyoruz; gelen kutunu ve istenmeyen klasörünü kontrol et. Görüşme gününü aşağıdan seçebilirsin.</p>
          <p class="tf-not" id="tf-takvim-b" role="status" hidden>Takvim yükleniyor…</p><p class="tf-h" id="tf-takvim-h" role="alert"></p>
        </div>
      </div>
      <div class="sb-tekrar-s"><div class="sb-tekrar tf-sol"><button type="button" class="tf-geri" id="tf-geri" hidden>Geri</button><span id="tf-sol">Adım 1 / 8</span></div><button type="submit" class="lp-cta" id="tf-ileri" disabled>İleri</button></div>
      <div class="lp-tut"><div id="sb-tekrar-y"></div><button type="button" id="sb-tekrar-d" hidden></button><div class="sb-cubuk"><div id="sb-tekrar-c"></div></div>
        <span id="sb-son60"></span><div id="sb-kapi"><span id="sb-kapi-son"></span></div><div id="sb-para"><span id="sb-para-y"></span></div></div>
    </form>
  </div>
'''


def uret():
    s = TABAN.read_text(encoding="utf-8")
    seo = SEO.read_text(encoding="utf-8").rstrip("\n")
    # head: tabanın robots/title/description satırları yerine bugünkü /teshis'in SEO kimliği (aynı yerde)
    s = tek(s, '<meta name="robots" content="noindex, nofollow">\n', seo + "\n")
    s = tek(s, "<title>Recla</title>\n", "")
    s = re.sub(r'<meta name="description" content="Reklamı büyütmeden[^"]*">\n', "", s, count=1)
    s = tek(s, "</head>", EK + "</head>")
    # (1) üst blok yuvaları (DKS §BJ: h1 = 13 px etiket, soru = p.lp-birim)
    s = tek(s, '<h1 class="lp-ust">Müşterin seni arıyor</h1>', '<h1 class="lp-ust">Teşhis talebi</h1>')
    s = tek(s, '<span class="lp-baslik" aria-hidden="true">Kim?</span>', '<span class="lp-baslik" id="tf-sayac" aria-hidden="true">1/8</span>')
    s = tek(s, '<p class="lp-birim" style="margin:2px 0 0">Seni arayana senin yerine kim çıkıyor?</p>',
            '<p class="lp-birim" id="tf-soru" aria-live="polite" style="margin:2px 0 0">Hangi sektörde çalışıyorsun?</p>')
    s, n = re.subn(r'(<p id="lp-alt" style="[^"]*")>[^<]*</p>', r'\1 class="tf-aday">ADAY metin · 7T-A · son el kurucuda</p>', s, count=1)
    assert n == 1, "lp-alt yok"
    # (3) alt bant: landing'in tuş satırı + durum satırları + ipucu yerine form; sahne.js kimlikleri görünmez tutucuda
    i = s.index('    <div class="sb-alt-blok">'); j = s.index('  <div class="sb-kart" id="sb-kart"')
    s = s[:i] + BANT + s[j:]
    # landing'in aday betiği ve ?ust/?sol betiği bu sayfada yok (form metnini ezerdi)
    s, a = re.subn(r'<script id="lp-aday" type="application/json">.*?</script>\n<script>\(function\(\)\{var A=JSON\.parse.*?</script>\n', '', s, count=1, flags=re.S)
    s, b = re.subn(r'<script>\(function\(\)\{var q=new URLSearchParams\(location\.search\),u=q\.get\("ust"\).*?</script>\n', '', s, count=1, flags=re.S)
    assert a == 1 and b == 1, "landing betikleri bulunamadı"
    js = BETIK.read_text(encoding="utf-8")
    assert "</script" not in js
    kuyruk = ('<script id="tf-betik">\n' + js + '</script>\n'
              '<script defer src="/assets/olcum.js?v=%s" data-uc="vercel" data-clarity="yuoskl15gu"></script>\n'
              '<script defer src="/assets/olcum-donusum.js"></script>\n') % surum("assets/olcum.js")
    s = tek(s, "</body>", kuyruk + "</body>")
    return kur_yorum_suz.suz("index.html", s)


def main():
    s = uret()
    if "--denetle" in sys.argv:
        ayni = HEDEF.exists() and HEDEF.read_text(encoding="utf-8") == s
        print("denetle:", "basılı = üretilen" if ayni else "FARK VAR (python3 tools/kur/kur_teshis_form.py ile bas)")
        sys.exit(0 if ayni else 1)
    HEDEF.write_text(s, encoding="utf-8")
    print("basıldı", HEDEF.relative_to(KOK), len(s.encode()), "bayt")


if __name__ == "__main__":
    main()
