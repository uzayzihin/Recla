# -*- coding: utf-8 -*-
# Recla robotu · zemine göre mod (LM eki 2, şef 8ec51732, 5 Eki 2026 · kullanıcı 17:0x "aynı formatın dark mode white modları vardı." ·
#   Bilinc/recla/marka/KARAR-logo-pil.md:23 dark/white mode · :161 "zemine göre görünür").
# Robot görüntüsü basan /app sayfaları (uygulama v2r · mentor robot-logo) kendi temasını farklı yoldan alıyor: /app/uygulama cihaz şemasını
#   izlemiyor (yalnız 'Terminal' teması koyu), /app/mentor izliyor; robot koyu panelde de durabiliyor. Bu yüzden seçim temadan değil, robotun
#   ARKASINDAKİ ZEMİNDEN: ilk saydam olmayan ata zemininin parlaklığı < 128 → ana logo (beyaz kafa), değilse aynı formatın açık hâli.
#   Dosyalar elle çizilmedi: ana = marka/logo-ana/recla-logo-ana.svg (56a7e958) · açık = marka zinciri kafa-ana.py oyuk_simsek açık girdi (36ea15f5).
# Basılan robot <img data-rc-robot> ilk src'yi rcRobot.src() ile alır (ilk karede doğru), sonra DOM/tema/şema değişiminde yeniden bakılır.
# Yayına giden dosyada yorum yok (gizlilik kuralı). python3 tools/kur/robot_mod.py [--sina]
import pathlib, sys

KOK = pathlib.Path(__file__).resolve().parents[2]
ANA, ACIK = '/prototip/recla-logo-ana.svg', '/prototip/recla-logo-ana-acik.svg'
YOL = 'prototip/robot-mod.js'
ETIKET = '<script src="/prototip/robot-mod.js"></script>'
# robot işlevlerinin src ifadesi (betik yüklenmemişse ana logo: bugünkü davranış)
SRC_JS = '(window.rcRobot ? rcRobot.src() : "' + ANA + '")'

JS = '''(function (w, d) {
  "use strict";
  var ANA = "%s", ACIK = "%s", bekliyor = 0;
  function koyu(el) {
    for (var e = el; e && e.nodeType === 1; e = e.parentElement) {
      var m = (getComputedStyle(e).backgroundColor || "").match(/[\\d.]+/g);
      if (m && m.length >= 3 && (m.length < 4 || +m[3] > 0.5)) return 0.2126 * m[0] + 0.7152 * m[1] + 0.0722 * m[2] < 128;
    }
    return !!(w.matchMedia && w.matchMedia("(prefers-color-scheme: dark)").matches);
  }
  function src(el) { return koyu(el || d.body || d.documentElement) ? ANA : ACIK; }
  function tara() {
    bekliyor = 0;
    var l = d.querySelectorAll("img[data-rc-robot]");
    for (var i = 0; i < l.length; i++) { var s = src(l[i].parentElement); if (l[i].getAttribute("src") !== s) l[i].setAttribute("src", s); }
  }
  function sonra() { if (!bekliyor) { bekliyor = 1; (w.requestAnimationFrame || setTimeout)(tara); } }
  function gecis() { sonra(); setTimeout(tara, 400); }
  w.rcRobot = { src: src, tara: tara };
  function kur() {
    var tema = new MutationObserver(gecis), A = { attributes: true, attributeFilter: ["class", "data-theme", "style"] };
    tema.observe(d.documentElement, A); tema.observe(d.body, A);
    new MutationObserver(sonra).observe(d.body, { childList: true, subtree: true });
    if (w.matchMedia) { var q = w.matchMedia("(prefers-color-scheme: dark)"); if (q.addEventListener) q.addEventListener("change", gecis); else if (q.addListener) q.addListener(gecis); }
    tara();
  }
  if (d.body) kur(); else d.addEventListener("DOMContentLoaded", kur);
})(window, document);
''' % (ANA, ACIK)


if __name__ == '__main__':
    yol = KOK / YOL
    eski = yol.read_text(encoding='utf-8') if yol.exists() else None
    if '--sina' in sys.argv:
        print(YOL, 'değişecek' if eski != JS else 'aynı'); sys.exit(0 if eski == JS else 1)
    if eski != JS: yol.write_text(JS, encoding='utf-8')
    print(YOL, 'yazıldı' if eski != JS else 'değişmedi', len(JS.encode()), 'bayt')
