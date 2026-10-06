#!/usr/bin/env python3
"""Tek /app çekmecesi (tek prototip · 6 Eki 2026 · fiş 20261006-1430-tek-prototip-tek-recla-app-app).

Kullanıcı 6 Eki 14:2x (birebir): "recla.app deyken sol üstte money in yazıyor ona tıkalyınca da geri recla.app/app side navigatörü
açılmalı canlı işleyişi takip ve kontrol ettiğim. recla.app menüsünü sağ tarafa koyacaksın." · "kopyasını değil direkt aynınsını
açabilmeliyim evrende sadece tek bir recla.app/app side navigatörü olmalı" · "bu menüden tıklar tıklamaz recla.app/app ın orasına
gidebilmeliyiz."

Bu katman yalnız app/index.html'e dokunur: /app sayfası ?cekmece=1 ile bir çerçevede açılınca (assets/app-cekmece.js) KENDİ çekmecesini
(Cekmece bileşeni, aynı kod, aynı canlı veri) tek başına gösterir; çekmecedeki her öğe üst pencereyi /app'in o yerine götürür
(Sistemler → /app#a-sistemler · Onay → /app#a-onay · Aktif İşler satırı → /app#a-konusma-<id> · Yeni iş → /app#a-yeni …).
Kopya HTML 0: çekmece işaretlemesi depoda tek yerde (app/index.html Cekmece). Görünür yeni metin 0.

  python3 tools/kur/kur_tek_cekmece.py           # basar (tekrar koşturulabilir: önce söker, sonra basar; bayt eşit)
  python3 tools/kur/kur_tek_cekmece.py --sina    # yazmadan: basılmamış/eski ise çıkış 1
"""
import re
import sys
from pathlib import Path

K = Path(__file__).resolve().parents[2]
SAYFA = K / 'app/index.html'

# Çerçevede yalnız çekmece: sayfanın geri kalanı görünmez (visibility; tıklanmaz), çekmece çerçeveyi doldurur.
CSS = ('<style id="app-cekmece-gomulu-css">'
       'html.cekmece-gomulu,html.cekmece-gomulu body{background:transparent!important;overflow:hidden!important}'
       'html.cekmece-gomulu body{visibility:hidden}'
       'html.cekmece-gomulu #kok .cekmece{visibility:visible;position:fixed!important;top:0!important;right:0!important;bottom:0!important;left:0!important;'
       'width:auto!important;height:auto!important;max-width:none!important;transform:none!important;opacity:1!important;transition:none!important;'
       'z-index:2147483000!important;box-shadow:none!important;border-radius:0!important;padding-top:calc(6px + env(safe-area-inset-top,0px))!important}'
       '</style>')

# Çerçeve kipi: üst pencere ayrı bir sayfa, ?cekmece=1. Bağlar üst pencerede açılır (<base target="_top">), Esc çerçeveyi kapatır.
JS = ('<script id="app-cekmece-gomulu-js">(function(){try{if(window.top===window.self||new URLSearchParams(location.search).get("cekmece")!=="1")return;}catch(e){return;}'
      'var d=document;d.documentElement.classList.add("cekmece-gomulu");var b=d.createElement("base");b.target="_top";d.head.insertBefore(b,d.head.firstChild);'
      'function yol(h){try{top.location.href="/app"+h;}catch(e){location.href="/app"+h;}}'
      'd.addEventListener("keydown",function(e){if(e.key==="Escape")parent.postMessage({appCekmece:"kapat"},location.origin);});'
      'window.CEKMECE_GOMULU=function(ui){ui.cekmeceKapat=function(){};'
      'ui.acSayfa=ui.push=function(v){yol("#a-"+(v.tur==="konusma"?"konusma-"+v.id:v.tur));};'
      'ui.git=function(k){yol(k==="sohbet"?"":"#a-"+k);};'
      'ui.isSeciciAc=function(){yol("#a-isletmeler");};'
      'ui.yeniSohbet=function(){yol("#a-yeni");};};'
      '})();</script>')

# React gövdesi: sayım kapılı (eski, yeni) çiftleri. Söküm yeni → eski (tekrar koşturulabilir).
YAMA = [
    # çekmece çerçeve kipinde hep açık
    ('<${Cekmece} key=${"c" + aktifIs} acik=${cekmece}/>',
     '<${Cekmece} key=${"c" + aktifIs} acik=${cekmece || !!window.CEKMECE_GOMULU}/>'),
    # çerçeve kipinde çekmece öğeleri üst pencereyi /app'in o yerine götürür
    ('  window.__rcApp = ui; return h`<${UI.Provider} value=${ui}>',
     '  if (window.CEKMECE_GOMULU) window.CEKMECE_GOMULU(ui);\n  window.__rcApp = ui; return h`<${UI.Provider} value=${ui}>'),
    # Aktif İşler satırı: #a-konusma-<id> o konuşmayı açar (yoksa ilk konuşma, eski davranış)
    ('  konusma: {sk: "sohbet", v: () => ({tur: "konusma", id: db.sohbet[0].id})},',
     '  konusma: {sk: "sohbet", v: () => { const k = location.hash.slice(1).split("-"), id = k[k.indexOf("konusma") + 1]; '
     'return {tur: "konusma", id: (db.sohbet.find(s => s.id === id) || db.sohbet[0]).id}; }},'),
    # Yeni iş: #a-yeni yeni konuşmayı açar (çekmecedeki "Yeni iş" düğmesinin kendi işi: yeniSohbet(""))
    ('  aktifisler: {sk: "sohbet", v: {tur: "sohbetler"}},',
     '  aktifisler: {sk: "sohbet", v: {tur: "sohbetler"}}, yeni: {t: 1, sk: "sohbet"},'),
    ('    const T = {isletmeler: isSeciciAc,',
     '    const T = {yeni: () => yeniSohbet(""), isletmeler: isSeciciAc,'),
]


def sok(s):
    s = re.sub(r'<style id="app-cekmece-gomulu-css">.*?</style>', '', s, flags=re.S)
    s = re.sub(r'<script id="app-cekmece-gomulu-js">.*?</script>\n', '', s, flags=re.S)
    for eski, yeni in YAMA:
        s = s.replace(yeni, eski)
    return s


def bas(s):
    s = sok(s)
    for eski, yeni in YAMA:
        n = s.count(eski)
        if n != 1:
            sys.exit(f'kur_tek_cekmece DURDU: eşleşme {n}≠1: {eski[:90]!r}')
        s = s.replace(eski, yeni)
    kok = '<div id="kok">'   # sayfada <head>/<body> etiketi yok; katman bütün sayfa stillerinden SONRA, React gövdesinden ÖNCE
    if s.count(kok) != 1:
        sys.exit(f'kur_tek_cekmece DURDU: {kok} {s.count(kok)}≠1')
    h = s.index(kok)
    return s[:h] + CSS + JS + '\n' + s[h:]


def main():
    s = SAYFA.read_text(encoding='utf-8')
    y = bas(s)
    assert bas(y) == y, 'tekrar koşu bayt eşit değil'
    assert sok(y) == sok(s), 'söküm tabanı geri vermiyor'
    if '--sina' in sys.argv:
        print(f'kur_tek_cekmece: {"eski" if y != s else "güncel"}')
        sys.exit(1 if y != s else 0)
    if y != s:
        SAYFA.write_text(y, encoding='utf-8')
    print(f'kur_tek_cekmece: app/index.html {"yazıldı" if y != s else "değişmedi"} · yama {len(YAMA)}')


if __name__ == '__main__':
    main()
