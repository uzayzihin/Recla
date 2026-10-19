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

Şef kararı (6 Eki, kullanıcı sözü "bana solda en üstte Recla yazıyorsun, o Recla ya basınca recla.app e gidiyor"): /app çubuklarının
sol en üstü "Recla" → / ; çekmeceyi açan ≡ sağ uca taşınır (recla.app'teki gibi: solda köprü tuşu, sağda menü). Üç çubuk:
  · telefon içi Sayfa çubuğu (kök ekranlar: Recla · Onay · Cevaplar · Adaylar · Daha): sol = ReclaBag, ≡ nav-sag'ın sonunda
  · geniş ekran .app-ust: sol = Recla, sağ = Yeni iş + ≡
  · /app alt sayfaları: kur_app_kabuk.py (aynı düzen)
/app/uygulama (gerçek giriş kabuğu): girişsiz ekranda marka "Recla" sol üstte ve / bağı; girişli ekranın kendi menüleri gerçek
işleyicilere bağlı (goCatalog · chatsMenuBtn), örnek verili çekmeceyle DEĞİŞTİRİLMEZ (SONUC'ta gerekçe).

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
       # TUR 6 · MFA örnek ekranı: kare kod yeri (gerçekte Supabase'in verdiği QR; burada ████) · iki düğme yan yana
       '.mfa-kare{width:168px;height:168px;margin:4px auto 12px;border:1.5px dashed var(--etiket3);border-radius:14px;display:flex;align-items:center;justify-content:center}'
       '.mfa-anahtar{white-space:normal!important;overflow:visible!important;text-overflow:clip!important}.mfa-dugmeler{display:flex;gap:10px;padding:0 16px}#mfa-kod{flex:1;font:600 22px/1 ui-monospace,"SF Mono",Menlo,monospace;letter-spacing:.3em;border:0;background:none;color:inherit;min-height:52px;outline:none}'
       # Kapat × fareyle görünmez (kullanıcı 7 Eki); yalnız klavye odağında görünür (site paneliyle aynı)
       'html.cekmece-gomulu .cek-kapat:not(:focus-visible){position:fixed!important;width:1px!important;height:1px!important;min-width:0!important;padding:0!important;margin:-1px!important;overflow:hidden;clip:rect(0 0 0 0);border:0!important}'
       'html.cekmece-gomulu .cek-kapat{visibility:visible;position:fixed;top:12px;right:64px;z-index:2147483001;display:inline-flex;align-items:center;gap:4px;height:44px;min-width:44px;box-sizing:border-box;'
       'margin:0;padding:0 14px;white-space:nowrap;border-radius:22px;background:#FFFFFF;border:1px solid #E6E6E6;box-shadow:0 1px 3px rgba(18,17,16,.06),0 4px 14px rgba(18,17,16,.05);color:#0B0B0B;'
       'font:500 15px/1 -apple-system,BlinkMacSystemFont,"SF Pro Text",system-ui,sans-serif;cursor:pointer}'
       'html.cekmece-gomulu .cek-kapat:focus-visible{outline:2px solid currentColor;outline-offset:2px}'
       '@media (prefers-color-scheme:dark){html.cekmece-gomulu:not([data-theme="light"]) .cek-kapat{background:#323232;border-color:#363635;color:#F0EFEC;box-shadow:0 1px 3px rgba(18,17,16,.4)}}'
       'html.cekmece-gomulu[data-theme="dark"] .cek-kapat{background:#323232;border-color:#363635;color:#F0EFEC;box-shadow:0 1px 3px rgba(18,17,16,.4)}'
       # TUR 5c: üst /app'te tek çekmece kart; yerli çekmece kapalıyken görünmez blok değil (tık, odak, ölçer 0) · yükleyici yoksa yedek açılış aynen
       'html:not(.cekmece-gomulu) #kok .cekmece:not(.acik){visibility:hidden}'
       # TUR 6 · anatomik #21: yazma alanları kendi outline:none kuralıyla klavye odağını gizliyordu; site ile aynı halka
       '#kok :is(.yazim,.tabaka-ic,.ana-yazim) textarea:focus-visible,#kok :is(.arama,.kz-girdi,.anlama,.dna-alan) input:focus-visible{outline:2px solid var(--ikincil-metin);outline-offset:2px}'
       'html.cekmece-gomulu #kok .cekmece{visibility:visible;position:fixed!important;top:0!important;right:0!important;bottom:0!important;left:0!important;'
       'width:auto!important;height:auto!important;max-width:none!important;transform:none!important;opacity:1!important;transition:none!important;'
       'z-index:2147483000!important;box-shadow:none!important;border-radius:0!important;padding:10px 0 10px!important;background:#FCFBF8!important}'
       '@media (prefers-color-scheme:dark){html.cekmece-gomulu:not([data-theme="light"]) #kok .cekmece{background:#232220!important}}'
       'html.cekmece-gomulu[data-theme="dark"] #kok .cekmece{background:#232220!important}'
       '</style>'
       '<style id="app-cekmece-cubuk-css">'
       # DUR-DÜZELT (kullanıcı 6 Eki "soldakinde logomuz ve menu tusu … sagdakinde sadece menu tusu" · "logoyla beraber Recla yazacak zaten" ·
       #   "altinda da kucuk MONEY IN engine yazabilir"): sol birim = logo + Recla + MONEY IN engine (→ /) + ≡ (/app çekmecesi); sağ = yalnız ≡ (site menüsü)
       '.sol-grup{display:flex;align-items:center;gap:8px;min-width:0}'
       '.recla-bag,.app-ust-recla{display:flex;align-items:center;gap:8px;min-width:0;min-height:44px;color:var(--etiket)!important;text-decoration:none;'
       'font-family:-apple-system,BlinkMacSystemFont,"SF Pro Text",system-ui,sans-serif}'
       '.recla-bag picture,.recla-bag img,.app-ust-recla picture,.app-ust-recla img{display:block;width:28px;height:28px;flex:none}'
       '.recla-bag>span,.app-ust-recla>span{display:flex;flex-direction:column;min-width:0}'
       '.recla-bag b,.app-ust-recla b{font-size:17px;font-weight:600;line-height:1.15;white-space:nowrap}'
       '.recla-bag small,.app-ust-recla small{font-size:11px;font-weight:500;line-height:1.25;letter-spacing:.02em;color:var(--etiket2);white-space:nowrap}'
       '.recla-bag:active{opacity:.62}'
       # iki ≡ aynı yuvarlak düğme (site çubuğundaki .menu-dugme.simge ölçüsü: 44 px · kart zemini · ince kenar · hafif gölge)
       '.sol-grup .nav-dugme,.nav-sag .nav-dugme[data-site-menu]{box-sizing:border-box;width:44px;height:44px;min-width:44px;padding:0;border-radius:50%;'
       'background:var(--kart);border:1px solid var(--ayrac);box-shadow:0 1px 3px rgba(var(--golge-rgb),.06),0 4px 14px rgba(var(--golge-rgb),.05);color:var(--etiket)!important}'
       # TUR 4 ek: çekmece satırları tek satır (320'de iş seçici alt satırı 2 satıra kırılıyordu); taşan metin üç nokta
       '.cekmece .ad{min-width:0}.cekmece .ad b,.cekmece .ad small,.cekmece .cm.gecmis>span{display:block;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
       '.nav:has(.sol-grup){grid-template-columns:auto minmax(0,1fr) auto}'
       '.app-ust-sol{justify-self:start;display:flex;align-items:center;gap:12px;min-width:0}'
       '.app-ust-sag{justify-self:end;display:flex;align-items:center;gap:12px}'
       '@media (min-width:640px) and (min-height:700px){.app-ust{grid-template-columns:minmax(0,1fr) auto!important}.app-ust .orta{display:none!important}'
       '.cihaz .sol-grup,.cihaz .nav-dugme[data-site-menu]{visibility:hidden}}'
       '</style>')

# Çerçeve kipi: üst pencere ayrı bir sayfa, ?cekmece=1. Bağlar üst pencerede açılır (<base target="_top">), Esc çerçeveyi kapatır.
# TUR 4 ek (şef 6 Eki · kullanıcı "/app side navigatoru sitedeki menu gibi acilmiyor"): üst /app'te de ≡ (telefon içi nav · geniş .app-ust)
#   aynı yükleyiciyi açar (assets/app-cekmece.js: site menüsünün açılışı) → her yerde tek açılış. ui.cekmeceAc yükleyiciye yönlenir; yükleyici
#   yoksa eski çekmece. #a-menu derin bağı eski çekmeceyi açmaya devam eder.
JS = ('<script id="app-cekmece-ust-js">(function(){try{if(window.top!==window.self)return;}catch(e){return;}'
      'window.CEKMECE_UST=function(ui){var asil=ui.cekmeceAc;ui.cekmeceAc=function(){if(window.appCekmece)window.appCekmece.ac(document.activeElement);else asil();};};'
      '})();</script><script id="app-cek-js" src="/assets/app-cekmece.js" defer></script>'
      '<script id="app-cekmece-gomulu-js">(function(){try{if(window.top===window.self||new URLSearchParams(location.search).get("cekmece")!=="1")return;}catch(e){return;}'
      'var d=document;d.documentElement.classList.add("cekmece-gomulu");var b=d.createElement("base");b.target="_top";d.head.insertBefore(b,d.head.firstChild);'
      'function yol(h){var ayni=false;try{ayni=top.location.pathname.replace(/\\/$/,"")==="/app";}catch(e){}if(ayni&&h)h+="-"+(Date.now()%1e6);'
      'try{top.location.href="/app"+h;}catch(e){location.href="/app"+h;}}'
      'd.addEventListener("keydown",function(e){if(e.key==="Escape")parent.postMessage({appCekmece:"kapat"},location.origin);});'
      # TUR 6: site panelindeki Kapat × hapının aynısı (yalnız klavye odağında görünür), aramanın solunda; React kökü dışında (body)
      'var kb=d.createElement("button");kb.type="button";kb.className="cek-kapat";kb.innerHTML="<span>Kapat</span> <span aria-hidden=\\"true\\">×</span>";'
      'kb.addEventListener("click",function(){parent.postMessage({appCekmece:"kapat"},location.origin);});'
      'if(d.body)d.body.appendChild(kb);else d.addEventListener("DOMContentLoaded",function(){d.body.appendChild(kb);});'
      # şef #103: klavyeyle açılınca yükleyici "odak" iletir → ilk durak Kapat × (fareyle açılışta halka çıkmaz); kapanınca odak açan düğmeye döner (yükleyici)
      'addEventListener("message",function(e){if(e.origin===location.origin&&e.data&&e.data.appCekmece==="odak")kb.focus({preventScroll:true});});'
      # TUR 5: üst pencere kartı çekmece çizilince gösterir (boş panel 0); yükseklik çekmecenin doğal boyu
      'function boy(){var a=d.querySelector("aside.cekmece.acik");if(!a)return false;var h=0;[].forEach.call(a.children,function(c){h+=c.tagName==="NAV"?c.scrollHeight:c.getBoundingClientRect().height;});'
      'h+=20;parent.postMessage({appCekmece:"hazir",h:Math.ceil(h)},location.origin);return true;}'
      'var bg=new MutationObserver(function(){if(boy())bg.disconnect();});if(!boy())bg.observe(d.documentElement,{childList:true,subtree:true,attributes:true,attributeFilter:["class"]});addEventListener("resize",boy);'
      'window.CEKMECE_GOMULU=function(ui){ui.cekmeceKapat=function(){};'
      'ui.acSayfa=ui.push=function(v){yol("#a-"+(v.tur==="konusma"?"konusma-"+v.id:v.tur));};'
      'ui.git=function(k){yol(k==="sohbet"?"":"#a-"+k);};'
      'ui.isSeciciAc=function(){yol("#a-isletmeler");};'
      'ui.yeniSohbet=function(){yol("#a-yeni");};};'
      '})();</script>')

# React gövdesi: sayım kapılı (eski, yeni) çiftleri. Söküm yeni → eski (tekrar koşturulabilir).
MENU_SVG = '<svg viewBox="0 0 22 22" aria-hidden="true"><path d="M4 6.5h14M4 11h10.5M4 15.5h6.5"/></svg>'
YENI_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>'
ETIKET = 'Recla · recla.app ana sayfa'
LOGO_HTML = '<picture><source media="(prefers-color-scheme: dark)" srcset="/prototip/recla-logo-ana.svg"><img src="/prototip/recla-logo-ana-acik.svg" alt="" width="28" height="28"></picture>'
LOGO_JSX = '<picture><source media="(prefers-color-scheme: dark)" srcSet="/prototip/recla-logo-ana.svg"/><img src="/prototip/recla-logo-ana-acik.svg" alt="" width="28" height="28"/></picture>'   # aria-label: /app'in kendi çekmece başlığındaki bağın etiketi, yeni metin değil
# TUR 6 · şef 7 Eki (karar paketi "Kritik": acil durdurma oturumu aal2 ister; /app'te kurma ekranı 0 → düğmeler kimsece çevrilemez).
# İki aşamalı giriş (TOTP) kurma ekranı · YALNIZ ÖRNEK: ağ çağrısı 0, kayıt 0, kod yalnız biçimce (6 rakam) sınanır.
# Gerçek akış (Supabase Auth MFA): auth.mfa.enroll({factorType: "totp"}) → totp.qr_code + totp.secret gösterilir →
# auth.mfa.challenge({factorId}) → auth.mfa.verify({factorId, challengeId, code}) → oturum aal2 (getAuthenticatorAssuranceLevel).
# Yalnız PCS yönetici görür (gerçekte sunucudaki pcs_yoneticiler üyeliği; örnek oturumda ORNEK_ROL). /app'te olmayan sözcük ████.
MFA_JS = 'const ORNEK_ROL = "pcs", PCS_YONETICI = ORNEK_ROL === "pcs";\nfunction MfaSayfa() {\n  const ui = useUI(); const [adim, setAdim] = useState(0), [kod, setKod] = useState(""), [kop, setKop] = useState(false);\n  const ANAHTAR = "████ ████ ████ ████", tam = /^\\d{6}$/.test(kod);\n  const kopyala = async () => { try { await navigator.clipboard.writeText(ANAHTAR); } catch (e) {} setKop(true); };\n  return h`<${Sayfa} baslik="████" sol=${h`<${GeriDugme} etiket="Ayarlar"/>`}>\n    <div className="icerik">\n      <div className="grup"><div className="liste"><div className="satir"><span className="orta"><span>████</span><span className="alt">PCS · Yönetici</span></span><span className="deger">${adim === 2 ? "Açık" : "Kapalı"}</span></div></div></div>\n      ${adim === 0 && h`<div className="liste"><button className="satir" onClick=${() => { haptik(); setAdim(1); }}><span className="orta"><span>Başla</span></span><${Ik} ad="ok" s="ok"/></button></div>`}\n      ${adim === 1 && h`<div className="grup"><div className="grup-bas"><span>████</span></div>\n        <div className="mfa-kare" role="img" aria-label="████"><span className="yok-kutu">████</span></div>\n        <div className="liste"><div className="satir"><span className="orta"><span>anahtar</span><span className="alt yok-kutu mfa-anahtar">${ANAHTAR}</span></span><button className="dg sade" onClick=${kopyala}>${kop ? "Kopyalandı" : "Kopyala"}</button></div></div></div>\n      <div className="grup"><div className="grup-bas"><span>kod</span></div>\n        <div className="kz-girdi"><input id="mfa-kod" inputMode="numeric" autoComplete="one-time-code" maxLength="6" value=${kod} onInput=${e => setKod(e.target.value.replace(/\\D/g, "").slice(0, 6))} aria-label="kod" placeholder="000000"/></div></div>\n      <div className="mfa-dugmeler"><button className="dg sade" onClick=${() => { setAdim(0); setKod(""); setKop(false); }}>Vazgeç</button>\n        <button className="dg birincil" disabled=${!tam} style=${tam ? null : {opacity: .45}} onClick=${() => { haptik(10); setAdim(2); }}>████</button></div>`}\n      ${adim === 2 && h`<div className="mfa-dugmeler"><button className="dg birincil tam" onClick=${() => ui.pop()}>Tamam</button></div>`}\n      <div className="grup-alt">Örnek · hesap açılmaz, giriş yapılmaz</div>\n    </div>\n  <//>`;\n}\n'

YAMA = [
    # TUR 6 · şef 7 Eki: iki aşamalı giriş (TOTP) kurma ekranı — örnek; Ayarlar › Hesap'ta yalnız PCS yönetici görür (MFA_JS)
    ('const SSS = [["Mesajlar ne zaman gider?"', MFA_JS + 'const SSS = [["Mesajlar ne zaman gider?"'),
    ('<div className="satir"><span className="orta"><span>Plan</span></span><span className="deger yok-kutu">████</span></div>\n      </div>',
     '<div className="satir"><span className="orta"><span>Plan</span></span><span className="deger yok-kutu">████</span></div>\n'
     '        ${PCS_YONETICI && h`<button className="satir" onClick=${() => ui.acSayfa({tur: "mfa", geri: "Ayarlar"})}><span className="orta"><span>████</span><span className="alt">PCS · Yönetici</span></span><${Ik} ad="ok" s="ok"/></button>`}\n      </div>'),
    ('  if (v.tur === "ayarlar") return h`<${AyarlarSayfa} geri=${v.geri}/>`;',
     '  if (v.tur === "ayarlar") return h`<${AyarlarSayfa} geri=${v.geri}/>`;\n  if (v.tur === "mfa") return h`<${MfaSayfa}/>`;'),
    ('ayarlar: {sk: "daha", v: {tur: "ayarlar"}}, yardim:', 'ayarlar: {sk: "daha", v: {tur: "ayarlar"}}, mfa: {sk: "daha", v: {tur: "mfa"}}, yardim:'),
    # çekmece çerçeve kipinde hep açık
    ('<${Cekmece} key=${"c" + aktifIs} acik=${cekmece}/>',
     '<${Cekmece} key=${"c" + aktifIs} acik=${cekmece || !!window.CEKMECE_GOMULU}/>'),
    # çerçeve kipinde çekmece öğeleri üst pencereyi /app'in o yerine götürür
    ('  window.__rcApp = ui; return h`<${UI.Provider} value=${ui}>',
     '  if (window.CEKMECE_GOMULU) window.CEKMECE_GOMULU(ui);\n  if (window.CEKMECE_UST) window.CEKMECE_UST(ui);\n  window.__rcApp = ui; return h`<${UI.Provider} value=${ui}>'),
    # Aktif İşler satırı: #a-konusma-<id> o konuşmayı açar (yoksa ilk konuşma, eski davranış)
    ('  konusma: {sk: "sohbet", v: () => ({tur: "konusma", id: db.sohbet[0].id})},',
     '  konusma: {sk: "sohbet", v: () => { const k = location.hash.slice(1).split("-"), id = k[k.indexOf("konusma") + 1]; '
     'return {tur: "konusma", id: (db.sohbet.find(s => s.id === id) || db.sohbet[0]).id}; }},'),
    # Yeni iş: #a-yeni yeni konuşmayı açar (çekmecedeki "Yeni iş" düğmesinin kendi işi: yeniSohbet(""))
    ('  aktifisler: {sk: "sohbet", v: {tur: "sohbetler"}},',
     '  aktifisler: {sk: "sohbet", v: {tur: "sohbetler"}}, yeni: {t: 1, sk: "sohbet"},'),
    ('    const T = {isletmeler: isSeciciAc,',
     '    const T = {yeni: () => yeniSohbet(""), isletmeler: isSeciciAc,'),
    # kullanıcı 6 Eki (birebir): "sistemler yazisinin altinda salak salak balonlar var onlara gerek yok onlari sistemlere tikladigi zaman acilan
    #   sayfada gorecek zaten" → çekmecede Sistemler altındaki beş modül çipi basılmaz (Sistemler sayfasında duruyor)
    ('\n      <div className="e-cm-alt" aria-label="Sistemler · beş modül">${E_MODUL.map(([ad, yol]) => h`<a key=${yol} className="cip" href=${"/app/moduller#/" + yol} tabIndex=${t}>${ad}</a>`)}</div>',
     '\n      ${null /* e-cm-yok */}'),
    # şef kararı 6 Eki: telefon içi kök ekran çubuğu · sol = Recla → / · ≡ sağ uçta
    ('function Sayfa({baslik, sol, sag, yenile, kucuk, sinif, children, altKisim}) {',
     'function Sayfa({baslik, sol, sag, yenile, kucuk, sinif, children, altKisim, menu}) {'),
    ('<div className="nav-sag">${sag}</div>', '<div className="nav-sag">${menu ? h`<${SiteMenuDugme}/>` : sag}</div>'),
    ('sol=${h`<${MenuDugme}/>`}', 'sol=${h`<${ReclaBag}/>`} menu=${true}', 5),
    ('const MenuDugme = () =>',
     'const ReclaBag = () => h`<span className="sol-grup"><a className="recla-bag" href="/" aria-label="' + ETIKET + '">' + LOGO_JSX
     + '<span><b>Recla</b><small>MONEY IN engine</small></span></a><${MenuDugme}/></span>`;\n'
     'const SiteMenuDugme = () => h`<button className="nav-dugme" data-site-menu aria-controls="site-cek" aria-expanded="false" aria-label="Menü" style=${{color: "var(--etiket)"}}><${Ik} ad="menu"/></button>`;\nconst MenuDugme = () =>'),
    # çift Recla 0: ana ekranın ortadaki "Recla / satış robotu" başlığı sol birimde zaten var
    ('baslik=${h`<span className="nb-ad">Recla</span><small className="nb-alt">satış robotu</small>`} sinif="ana-ekran"', 'baslik=${null} sinif="ana-ekran"'),
    # şef 6 Eki: çubuktan kalkan ana ekran zili ("Cevap bekleyen lead'ler", yalnız cevap varken) ekranın kendi gövdesine, durum hapının yanına; işleyici aynen.
    #   "Yeni iş" çekmecede, "Recla'dan aday iste" (sohbet sekmesi) alt sekme çubuğunda zaten var → kaybolan işlev 0
    ('      ${!bos && h`<${KarsilaToplu}/>`}', '      ${!bos && h`<${KarsilaZil}/>`}\n      ${!bos && h`<${KarsilaToplu}/>`}'),
    # geniş ekran .app-ust · sol = Recla → / · sağ = Yeni iş + ≡
    ('<header class="app-ust"><button type="button" class="yuv" aria-label="Menüyü aç" data-app-ust="menu">' + MENU_SVG + '</button><a class="orta"',
     '<header class="app-ust"><span class="app-ust-sol"><a class="app-ust-recla" href="/" aria-label="' + ETIKET + '">' + LOGO_HTML
     + '<span><b>Recla</b><small>MONEY IN engine</small></span></a><button type="button" class="yuv" aria-label="Menüyü aç" data-app-ust="menu">' + MENU_SVG + '</button></span><a class="orta"'),
    ('<button type="button" class="yuv" aria-label="Yeni iş" data-app-ust="yeni">' + YENI_SVG + '</button></header>',
     '<span class="app-ust-sag"><button type="button" class="yuv" data-site-menu aria-controls="site-cek" aria-expanded="false" aria-label="Menü">' + MENU_SVG + '</button></span></header>'),
]

# /app/uygulama (gerçek giriş kabuğu): girişsiz ekranda marka sol üstte, / bağı. Girişli ekran kendi menüsüyle kalır.
UYG = K / 'app/uygulama/index.html'
UYG_YAMA = [
    # TUR 6 · anatomik yeni 4 (#13 · #158): sol üst her yüzeyde aynı birim — tek logo dosyası + Recla + MONEY IN engine, dokunma 44 px
    ('<div class="v2-ust__marka"><svg class="v2-ucgen" viewBox="0 0 100 100" aria-hidden="true"><polygon points="18.9,18.9 18.9,81.1 81.1,81.1"/></svg><b>Recla</b></div>',
     '<a class="v2-ust__marka" href="/" aria-label="' + ETIKET + '"><picture><source media="(prefers-color-scheme: dark)" srcset="/prototip/recla-logo-ana.svg">'
     '<img src="/prototip/recla-logo-ana-acik.svg" alt="" width="28" height="28"></picture><span><b>Recla</b><small>MONEY IN engine</small></span></a>'),
]
UYG_ONCEKI = [   # önceki yeni → eski (söküm tanır)
    ('<a class="v2-ust__marka" href="/" aria-label="' + ETIKET + '"><svg class="v2-ucgen" viewBox="0 0 100 100" aria-hidden="true"><polygon points="18.9,18.9 18.9,81.1 81.1,81.1"/></svg><b>Recla</b></a>',
     '<div class="v2-ust__marka"><svg class="v2-ucgen" viewBox="0 0 100 100" aria-hidden="true"><polygon points="18.9,18.9 18.9,81.1 81.1,81.1"/></svg><b>Recla</b></div>'),
]
# TUR 3 · D4 (şef 6 Eki): girişli telefonda yalnız SIRA — sol en üst Recla, ≡ (goCatalog) sağ uçta. Yalnız CSS order; düğmeler, kimlikleri ve
#   işleyicileri aynen (DOM sırası değişmez). 1024 px ve üstü dokunulmaz (girişli marka orada mevcut kuralla gizli).
UYG_CSS = ('<style id="app-cekmece-uyg-css">a.v2-ust__marka{justify-content:flex-start;text-decoration:none;min-height:44px;color:var(--ink)}'
           'a.v2-ust__marka picture,a.v2-ust__marka img{display:block;width:28px;height:28px;flex:none}a.v2-ust__marka>span{display:flex;flex-direction:column;min-width:0}'
           'a.v2-ust__marka b{line-height:1.15!important;white-space:nowrap}a.v2-ust__marka .rc-gold{color:inherit!important}a.v2-ust__marka small{font-size:11px;font-weight:500;line-height:1.25;letter-spacing:.02em;opacity:.62;white-space:nowrap}'
           '@media (max-width:1023px){.rc-home__top>a.v2-ust__marka{order:-1}.rc-home__top>#goCatalog{order:9}}</style>')


# önceki sürümlerin yama hâlleri (söküm bunları da tanır; tekrar koşu bayt eşit kalır)
ONCEKI = [
[
"<div className=\"nav-sag\">${sag}${menu && h`<${MenuDugme}/>`}</div>",
"<div className=\"nav-sag\">${sag}</div>"
],
[
"const ReclaBag = () => h`<a className=\"recla-bag\" href=\"/\" aria-label=\"Recla · recla.app ana sayfa\"><svg viewBox=\"0 0 5 4\" aria-hidden=\"true\"><polygon points=\"2,1 2,4 5,4\" fill=\"#C85A3A\"/></svg>Recla</a>`;\nconst MenuDugme = () =>",
"const MenuDugme = () =>"
],
[
"<header class=\"app-ust\"><a class=\"app-ust-recla\" href=\"/\" aria-label=\"Recla · recla.app ana sayfa\"><b>Recla</b></a><a class=\"orta\"",
"<header class=\"app-ust\"><button type=\"button\" class=\"yuv\" aria-label=\"Menüyü aç\" data-app-ust=\"menu\"><svg viewBox=\"0 0 22 22\" aria-hidden=\"true\"><path d=\"M4 6.5h14M4 11h10.5M4 15.5h6.5\"/></svg></button><a class=\"orta\""
],
[
"<span class=\"app-ust-sag\"><button type=\"button\" class=\"yuv\" aria-label=\"Yeni iş\" data-app-ust=\"yeni\"><svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><path d=\"M12 5v14M5 12h14\"/></svg></button><button type=\"button\" class=\"yuv\" aria-label=\"Menüyü aç\" data-app-ust=\"menu\"><svg viewBox=\"0 0 22 22\" aria-hidden=\"true\"><path d=\"M4 6.5h14M4 11h10.5M4 15.5h6.5\"/></svg></button></span></header>",
"<button type=\"button\" class=\"yuv\" aria-label=\"Yeni iş\" data-app-ust=\"yeni\"><svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><path d=\"M12 5v14M5 12h14\"/></svg></button></header>"
],
[
"const ReclaBag = () => h`<span className=\"sol-grup\"><a className=\"recla-bag\" href=\"/\" aria-label=\"Recla · recla.app ana sayfa\"><picture><source media=\"(prefers-color-scheme: dark)\" srcSet=\"/prototip/recla-logo-ana.svg\"/><img src=\"/prototip/recla-logo-ana-acik.svg\" alt=\"\" width=\"28\" height=\"28\"/></picture><span><b>Recla</b><small>MONEY IN engine</small></span></a><${MenuDugme}/></span>`;\nconst SiteMenuDugme = () => h`<button className=\"nav-dugme\" data-site-menu aria-label=\"Menü\" style=${{color: \"var(--etiket)\"}}><${Ik} ad=\"menu\"/></button>`;\nconst MenuDugme = () =>",
"const MenuDugme = () =>"
],
[
"<span class=\"app-ust-sag\"><button type=\"button\" class=\"yuv\" data-site-menu aria-label=\"Menü\"><svg viewBox=\"0 0 22 22\" aria-hidden=\"true\"><path d=\"M4 6.5h14M4 11h10.5M4 15.5h6.5\"/></svg></button></span></header>",
"<button type=\"button\" class=\"yuv\" aria-label=\"Yeni iş\" data-app-ust=\"yeni\"><svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><path d=\"M12 5v14M5 12h14\"/></svg></button></header>"
]
]


def sok(s):
    s = re.sub(r'<style id="app-cekmece-gomulu-css">.*?</style>', '', s, flags=re.S)
    s = re.sub(r'<style id="app-cekmece-cubuk-css">.*?</style>', '', s, flags=re.S)
    s = re.sub(r'<script id="app-cekmece-ust-js">.*?</script><script id="app-cek-js" src="/assets/app-cekmece.js" defer></script>', '', s, flags=re.S)
    s = re.sub(r'<script id="app-cekmece-gomulu-js">.*?</script>\n', '', s, flags=re.S)
    for yeni, eski in ONCEKI:
        s = s.replace(yeni, eski)
    for eski, yeni, *_ in YAMA:
        s = s.replace(yeni, eski)
    return s


def bas(s):
    s = sok(s)
    for eski, yeni, *say in YAMA:
        n, b = s.count(eski), (say or [1])[0]
        if n != b:
            sys.exit(f'kur_tek_cekmece DURDU: eşleşme {n}≠{b}: {eski[:90]!r}')
        s = s.replace(eski, yeni)
    kok = '<div id="kok">'   # sayfada <head>/<body> etiketi yok; katman bütün sayfa stillerinden SONRA, React gövdesinden ÖNCE
    if s.count(kok) != 1:
        sys.exit(f'kur_tek_cekmece DURDU: {kok} {s.count(kok)}≠1')
    h = s.index(kok)
    return s[:h] + CSS + JS + '\n' + s[h:]


def uyg_sok(s):
    s = re.sub(r'<style id="app-cekmece-uyg-css">.*?</style>', '', s, flags=re.S)
    for yeni, eski in UYG_ONCEKI:
        s = s.replace(yeni, eski)
    for eski, yeni in UYG_YAMA:
        s = s.replace(yeni, eski)
    return s


def uyg_bas(s):
    s = uyg_sok(s)
    for eski, yeni in UYG_YAMA:
        if s.count(eski) != 1:
            sys.exit(f'kur_tek_cekmece DURDU (uygulama): eşleşme {s.count(eski)}≠1: {eski[:90]!r}')
        s = s.replace(eski, yeni)
    if s.count('</head>') != 1:
        sys.exit('kur_tek_cekmece DURDU (uygulama): </head> tek değil')
    return s.replace('</head>', UYG_CSS + '</head>')


def main():
    # KİKS §EQ (19 Eki 2026): tek /app; bu üreticinin hedefleri (eski /app kardeş sayfaları) arşivde ve 308 ile /app'e yönlenir → yazma 0
    sys.exit("EMEKLİ · hedef sayfalar arşivde (tek /app, KİKS §EQ); yazma 0")
    eski = 0
    for yol, b, k in ((SAYFA, bas, sok), (UYG, uyg_bas, uyg_sok)):
        s = yol.read_text(encoding='utf-8')
        y = b(s)
        assert b(y) == y, f'{yol.name}: tekrar koşu bayt eşit değil'
        assert k(y) == k(s), f'{yol.name}: söküm tabanı geri vermiyor'
        if y != s:
            eski += 1
            if '--sina' not in sys.argv:
                yol.write_text(y, encoding='utf-8')
    if '--sina' in sys.argv:
        print(f'kur_tek_cekmece: {"eski " + str(eski) if eski else "güncel"}')
        sys.exit(1 if eski else 0)
    print(f'kur_tek_cekmece: app/index.html + app/uygulama · yazılan {eski} · yama {len(YAMA)} + {len(UYG_YAMA)}')


if __name__ == '__main__':
    main()
