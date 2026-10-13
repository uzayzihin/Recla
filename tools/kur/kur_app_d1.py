#!/usr/bin/env python3
"""/app D1 · patron ve çalışan (tek prototip · 6 Eki 2026 · şef Recla 8ec51732 fişi 20261006-0004).

Dört ekran tek sayfada (/app/ekip), örnek kayıtlarla; canlı veriye yazma 0, ağ isteği 0:
  1 · Çalışan davet et (patron)      → isletme_davet_olustur · isletme_davet_iptal · isletme_uye_cikar
  2 · Davet kabul (davetli)          → isletme_davet_kabul (dönüş adları göçteki gibi)
  3 · Çalışan görünümü               → açık: adaylar · mesajlar · konuşmalar (uye_isletme_idleri politikaları) · taslak hazırlar
                                       KAPALI (patronda, current_owner_id): onay kararı · onay ayarı · İYS · kanal · davet
  4 · Kullanım öncesi onay (G19)     → üç AYRI kutu, hiçbiri işaretli gelmez; hizmet onaya BAĞLANMAZ (KVKK açık rıza özgür irade)
                                       riza_ver · riza_geri_al (göç 0099, PR #149, CANLIYA UYGULANMADI → ekran 'henüz kurulmadı', kayıt 0)
Kaynak: supabase/migrations/0098_isletme_uyelik.sql (CANLIDA) · plan-anlik/20261005-APP-YAPIM-PLANI-SONUC.md §4 D1 ·
plan-anlik/20261005-APP-D1-GOC-SONUC.md · 25-CANLI-PLAN G19 (kullanıcı 5 Eki 14:0x).
Ders: mBKmbAf3 PWA & Driver App ASR:8-11 "the two user types need completely different interfaces and permission levels." ·
01M0DG03 Copy Any SaaS - Notion ASR:13 "you can invite members to the organization and workspace".

Kural: copy yazılmaz. Açıklama cümlesi gereken her yer YER (████ metin SM yazım sürecinden); görünür adlar yalnız fişten, plan D1'den
ve göçün kendi adlarından (dönüş kodları, sütun adlarının Türkçesi). Renk = /app/hesaplar'ın PPB jetonları (o sayfadan okunur, tek kaynak).
Robot = robot_mod (tek logo kaynağı). Kabuk = kur_app_kabuk (tek /app kabuğu).

  python3 tools/kur/kur_app_d1.py           # basar (tekrar koşturulabilir, bayt eşit)
  python3 tools/kur/kur_app_d1.py --sina    # yazmadan: eski ise çıkış 1
"""
import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import gizlilik
import kur_app_kabuk
import robot_mod
from kur_kampus import kampus_sil
from kur_tek_app_alt import SERIT_CSS, SERIT_HTML, SERIT_JS, son_kapilar

K = Path(__file__).resolve().parents[2]
HEDEF = 'app/ekip/index.html'
YER = '████ metin SM yazım sürecinden'
ISLETME = 'CryptoHighway'          # /app kabuğunun iş seçicisindeki örnek işletme (kur_app_kabuk.cekmece)
# Sayfadaki her yer tutucunun kimliği · nerede · ne için (SONUC'ta liste; SM yazım süreci bu listeden yazar)
YERLER = [
    ('Y1', 'başlık altı', 'sayfanın ne işe yaradığı (patron ve çalışan)'),
    ('Y2', 'ekran 1', 'davetin ne yaptığı, davetlinin ne alacağı'),
    ('Y3', 'ekran 1 · bağlantı', 'bağlantının bir kez gösterildiği uyarısı'),
    ('Y4', 'ekran 2', 'davetliye işletme ve rol açıklaması'),
    ('Y5', 'ekran 2 · sonuç', 'kabul/ret dönüşlerinin her birinin açıklaması'),
    ('Y6', 'ekran 3', 'çalışanın neyi görüp neyi göremeyeceği'),
    ('Y7', 'ekran 3 · kapalı', 'kapalı işlerin neden patronda olduğu'),
    ('Y8', 'ekran 4', 'kullanım öncesi onayın girişi'),
    ('Y9', 'ekran 4 · kutu 1', 'Recla eğitimi izni ne demek'),
    ('Y10', 'ekran 4 · kutu 2', 'diğer yapay zekâ modelleri eğitimi izni ne demek (yurt dışına aktarım dahil)'),
    ('Y11', 'ekran 4 · kutu 3', 'vaka olarak yayın izni ne demek'),
    ('Y12', 'ekran 4 · alt', 'izinlerin istenince geri alınabildiği ve hizmetin izinlere bağlı olmadığı'),
    ('Y13', 'ekran 3 · taslak', 'örnek mesaj taslağının metni'),
]


def yer(kimlik):
    return f'<p class="yer" data-yer="{kimlik}">{YER}</p>'


def jetonlar():
    """PPB renk jetonları /app/hesaplar'dan (tek kaynak): :root (açık) · koyu medya · data-theme=dark üç blok."""
    s = (K / 'app/hesaplar/index.html').read_text(encoding='utf-8')
    st = re.search(r'<style(?! id="kabuk-oturum-css")[^>]*>(.*?)</style>', s, re.S).group(1)   # app/kabuk-gercek: ilk blok oturum kapısının stili, atlanır
    m = re.search(r':root\{\n  --golge-rgb.*?\n:root\[data-theme="dark"\]\{.*?color-scheme:dark\}\n', st, re.S)
    if not m:
        sys.exit('kur_app_d1: DURDU · /app/hesaplar PPB jetonları bulunamadı')
    j = m.group(0)
    for ad in ('--zemin:', '--kart:', '--murekkep:', '--soluk:', '--cizgi:', '--vurgu:', '--iyi:', '--kotu:', '--bekle:', '--cta:'):
        if j.count(ad) != 3:
            sys.exit(f'kur_app_d1: DURDU · jeton {ad} 3 blokta değil ({j.count(ad)})')
    return j


CSS = '''*{box-sizing:border-box}
html,body{margin:0;background:var(--zemin);color:var(--murekkep)}
body{font:17px/1.45 -apple-system,BlinkMacSystemFont,"SF Pro Text","SF Pro Display","Helvetica Neue",system-ui,sans-serif;-webkit-font-smoothing:antialiased;min-height:100vh;overflow-x:hidden}
button,input,select{font:inherit;color:inherit}
a{color:var(--vurgu-metin)}
:focus-visible{outline:2px solid var(--vurgu);outline-offset:2px}
.d1{max-width:760px;margin:0 auto;padding:20px 16px 48px}
.d1-bas{display:flex;align-items:center;gap:14px;margin:8px 0 6px}
.d1-bas img{width:48px;height:48px;flex:none;border-radius:12px}
.d1 h1{font-size:28px;line-height:1.15;margin:0;letter-spacing:-.01em}
.d1-bas small{display:block;color:var(--soluk);font-size:15px;margin-top:2px}
.yer{margin:6px 0 0;padding:8px 10px;border:1px dashed var(--cizgi);border-radius:10px;color:var(--soluk);font-size:14px;font-family:ui-monospace,"SF Mono",Menlo,monospace}
.dizin{display:flex;flex-wrap:wrap;gap:8px;margin:16px 0 4px;padding:0;list-style:none}
.dizin a{display:inline-flex;align-items:center;gap:6px;min-height:44px;padding:0 14px;border-radius:999px;border:1px solid var(--cizgi);background:var(--kart);color:var(--murekkep);text-decoration:none;font-size:14px}
.dizin b{font-variant-numeric:tabular-nums;color:var(--soluk);font-weight:600}
.ekran{margin-top:22px;background:var(--kart);border:1px solid var(--cizgi);border-radius:20px;box-shadow:var(--golge-kart);overflow:hidden;scroll-margin-top:84px}
.ekran-ust{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:14px 16px;border-bottom:1px solid var(--cizgi)}
.ekran-ust h2{font-size:19px;margin:0;line-height:1.25}
.ekran-ust .no{font-size:13px;color:var(--soluk);font-variant-numeric:tabular-nums}
.rol{display:inline-flex;align-items:center;min-height:26px;padding:0 10px;border-radius:999px;font-size:13px;font-weight:600;background:var(--cip);color:var(--murekkep);white-space:nowrap}
.ekran-ic{padding:14px 16px 18px}
.alan{display:grid;gap:6px;margin-top:14px}
.alan label{font-size:14px;color:var(--soluk)}
.alan input,.alan select{width:100%;min-height:48px;padding:0 14px;border:1px solid var(--cizgi);border-radius:14px;background:var(--zemin)}
.satir2{display:grid;grid-template-columns:1fr;gap:10px}
@media (min-width:640px){.satir2{grid-template-columns:1fr 180px}}
.dugme{display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:48px;padding:0 18px;border-radius:14px;border:1px solid transparent;background:var(--cta);color:var(--cta-yazi);font-weight:600;cursor:pointer;text-decoration:none}
.dugme.ikincil{background:var(--kart);color:var(--murekkep);border-color:var(--cizgi)}
.dugme.kucuk{min-height:44px;padding:0 12px;font-size:14px;border-radius:10px}
.dugme[disabled]{opacity:.45;cursor:not-allowed}
.eylem{display:flex;flex-wrap:wrap;gap:10px;margin-top:14px}
.sonuc{margin-top:12px;padding:10px 12px;border-radius:12px;background:var(--cip2);font-size:15px}
.sonuc[hidden]{display:none}
.sonuc code,.bag code{font-family:ui-monospace,"SF Mono",Menlo,monospace;font-size:13px;word-break:break-all}
.durum{display:inline-flex;align-items:center;gap:6px;font-weight:600}
.durum::before{content:"";width:8px;height:8px;border-radius:50%;background:var(--soluk)}
.durum.iyi{color:var(--iyi)}.durum.iyi::before{background:var(--iyi)}
.durum.kotu{color:var(--kotu)}.durum.kotu::before{background:var(--kotu)}
.durum.bekle{color:var(--bekle)}.durum.bekle::before{background:var(--bekle)}
.liste-bas{margin:18px 0 6px;font-size:13px;color:var(--soluk);letter-spacing:.02em}
.liste{list-style:none;margin:0;padding:0;border:1px solid var(--cizgi);border-radius:14px;overflow:hidden}
.liste li{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px 12px;min-height:56px;border-top:1px solid var(--cizgi)}
.liste li:first-child{border-top:0}
.liste .ad{min-width:0;overflow-wrap:anywhere}
.liste .ad small{display:block;color:var(--soluk);font-size:13px}
.liste .bos{color:var(--soluk);font-size:14px;justify-content:flex-start}
.davet-kart{display:grid;gap:4px;padding:12px;border:1px solid var(--cizgi);border-radius:14px;background:var(--zemin)}
.davet-kart div{display:flex;justify-content:space-between;gap:10px;font-size:15px}
.davet-kart span:first-child{color:var(--soluk)}
.ornek{display:grid;gap:6px;margin-top:14px;padding:10px 12px;border-radius:12px;background:var(--cip2)}
.ornek label{font-size:13px;color:var(--soluk)}
.ornek select{min-height:44px;border-radius:10px;border:1px solid var(--cizgi);background:var(--kart);padding:0 10px}
.iki{display:grid;gap:14px;margin-top:14px}
@media (min-width:640px){.iki{grid-template-columns:1fr 1fr}}
.kutu-bas{font-size:13px;color:var(--soluk);margin:0 0 6px;display:flex;align-items:center;gap:6px}
.yetki li{min-height:48px}
.yetki .kilit{color:var(--soluk);display:inline-flex}
.yetki .acik-i{color:var(--iyi);display:inline-flex}
.kapali .ad{color:var(--soluk)}
.taslak{margin-top:14px;padding:12px;border:1px solid var(--cizgi);border-radius:14px}
.taslak p{margin:6px 0 0;color:var(--soluk);font-size:15px}
.onay{display:flex;gap:12px;align-items:flex-start;padding:12px;border:1px solid var(--cizgi);border-radius:14px;margin-top:10px;cursor:pointer}
.onay input{width:24px;height:24px;margin:2px 0 0;flex:none;accent-color:var(--vurgu)}
.onay b{display:block}
.onay .yer{margin-top:6px}
.onay-ozet{display:flex;flex-wrap:wrap;gap:8px;margin-top:14px}
.onay-ozet span{display:inline-flex;align-items:center;min-height:30px;padding:0 10px;border-radius:999px;background:var(--cip);font-size:13px}
.not{font-size:13px;color:var(--soluk);margin:12px 0 0}
'''

SVG_KILIT = ('<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" '
             'stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="10.5" width="14" height="9.5" rx="2.2"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5"/></svg>')
SVG_TIK = ('<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" '
           'stroke-linecap="round" stroke-linejoin="round"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>')

# Çalışanın açık ve kapalı işleri: göç 0098'in politika ayrımı (D1-GOC-SONUC §1) ve kapalı RPC'leri (current_owner_id çağıranlar)
ACIK = [('Adaylar', 'uye_isletme_idleri'), ('Mesajlar', 'uye_isletme_idleri'), ('Konuşmalar', 'uye_isletme_idleri'),
        ('Mesaj taslağı hazırlar', 'uye_isletme_idleri')]
KAPALI = [('Onay kararı', 'onay_karar'), ('Onay ayarı', 'onay_ayari_yaz'), ('İYS', 'iys_muafiyet_ac'),
          ('Kanal', 'channels'), ('Davet', 'isletme_davet_olustur')]
# G19: fişteki üç kutu adı birebir
# değer = göç 0099 riza_turu (recla_egitimi · diger_model_egitimi · vaka_yayini)
KUTULAR = [('recla_egitimi', 'Recla eğitimi', 'Y9'), ('diger_model_egitimi', 'Diğer yapay zekâ modelleri eğitimi', 'Y10'), ('vaka_yayini', 'Vaka olarak yayın', 'Y11')]
# isletme_davet_kabul dönüşleri (0098:270-272, birebir sıra)
KABUL = ['kabul', 'giris_yok', 'jeton_gecersiz', 'kullanilmis', 'iptal_edilmis', 'suresi_doldu', 'eposta_uyusmuyor', 'zaten_patron']


def yetki_li(ad, rpc, acik):
    i = f'<span class="acik-i">{SVG_TIK}</span>' if acik else f'<span class="kilit">{SVG_KILIT}</span>'
    ek = '' if acik else '<small>patronda</small>'
    return f'<li data-rpc="{rpc}"><span class="ad">{ad}{ek}</span>{i}</li>'


def govde():
    e1 = (f'<section class="ekran" id="davet" aria-labelledby="e1b"><div class="ekran-ust"><h2 id="e1b">Çalışan davet et</h2><span class="rol">patron</span></div>'
          f'<div class="ekran-ic">{yer("Y2")}'
          '<form id="davet-form" data-rpc="isletme_davet_olustur" novalidate>'
          '<div class="satir2"><div class="alan"><label for="davet-eposta">E-posta</label>'
          '<input id="davet-eposta" type="email" inputmode="email" autocomplete="off" placeholder="ornek@isletmen.com"></div>'
          '<div class="alan"><label for="davet-sure">Geçerlilik</label><select id="davet-sure">'
          '<option value="1">1 gün</option><option value="7" selected>7 gün</option><option value="14">14 gün</option></select></div></div>'
          '<div class="eylem"><button class="dugme" type="submit">Davet et</button></div></form>'
          '<div class="sonuc" id="davet-sonuc" hidden aria-live="polite"></div>'
          '<p class="liste-bas">Üyeler</p><ul class="liste" id="uyeler"></ul>'
          '<p class="liste-bas">Açık davetler</p><ul class="liste" id="davetler"></ul></div></section>')
    secenek = ''.join(f'<option value="{k}">{k.replace("_", " ")}</option>' for k in KABUL)
    e2 = (f'<section class="ekran" id="kabul" aria-labelledby="e2b"><div class="ekran-ust"><h2 id="e2b">Davet kabul</h2><span class="rol">davetli</span></div>'
          f'<div class="ekran-ic">{yer("Y4")}'
          f'<div class="davet-kart"><div><span>İşletme</span><b>{ISLETME}</b></div><div><span>Rol</span><b>çalışan</b></div>'
          '<div><span>E-posta</span><b id="kabul-eposta">calisan@ornek.com</b></div><div><span>Son kullanma</span><b id="kabul-son"></b></div></div>'
          '<div class="eylem"><button class="dugme" type="button" id="kabul-dugme" data-rpc="isletme_davet_kabul">Daveti kabul et</button></div>'
          '<div class="sonuc" id="kabul-sonuc" hidden aria-live="polite"></div>'
          f'<div class="ornek"><label for="kabul-durum">Örnek dönüş</label><select id="kabul-durum">{secenek}</select></div></div></section>')
    e3 = (f'<section class="ekran" id="calisan" aria-labelledby="e3b"><div class="ekran-ust"><h2 id="e3b">Çalışan görünümü</h2><span class="rol">çalışan</span></div>'
          f'<div class="ekran-ic">{yer("Y6")}<div class="iki">'
          '<div><p class="kutu-bas">Açık</p><ul class="liste yetki">' + ''.join(yetki_li(a, r, True) for a, r in ACIK) + '</ul></div>'
          '<div class="kapali"><p class="kutu-bas">Kapalı</p><ul class="liste yetki">' + ''.join(yetki_li(a, r, False) for a, r in KAPALI) + '</ul>'
          f'{yer("Y7")}</div></div>'
          '<div class="taslak" id="taslak"><span class="durum bekle" id="taslak-durum">taslak</span>'
          f'{yer("Y13")}'
          '<div class="eylem"><button class="dugme ikincil kucuk" type="button" id="taslak-gonder">Onaya gönder</button>'
          '<button class="dugme kucuk" type="button" disabled aria-disabled="true" data-rpc="onay_karar">Onayla</button></div></div></div></section>')
    kutu = ''.join(f'<label class="onay"><input type="checkbox" name="g19" value="{k}" data-rpc="riza_ver riza_geri_al"><span><b>{ad}</b>{yer(y)}</span></label>' for k, ad, y in KUTULAR)
    e4 = (f'<section class="ekran" id="onay" aria-labelledby="e4b"><div class="ekran-ust"><h2 id="e4b">Kullanım öncesi onay</h2><span class="rol">herkes</span></div>'
          f'<div class="ekran-ic">{yer("Y8")}<p class="not"><span class="durum bekle" id="g19-kurulum">henüz kurulmadı</span></p><form id="g19-form" novalidate>{kutu}'
          '<div class="onay-ozet" id="g19-ozet" aria-live="polite"></div>'
          f'{yer("Y12")}'
          '<div class="eylem"><button class="dugme" type="submit" id="g19-devam">Devam</button></div></form>'
          '<div class="sonuc" id="g19-sonuc" hidden aria-live="polite"></div></div></section>')
    dizin = ('<ol class="dizin" aria-label="Ekranlar">' + ''.join(
        f'<li><a href="#{h}"><b>{i}</b>{t}</a></li>' for i, (h, t) in enumerate(
            [('davet', 'Çalışan davet et'), ('kabul', 'Davet kabul'), ('calisan', 'Çalışan görünümü'), ('onay', 'Kullanım öncesi onay')], 1)) + '</ol>')
    bas = ('<div class="d1-bas"><img data-rc-robot alt="Recla" width="48" height="48">'
           f'<div><h1>Patron ve çalışan</h1><small>{ISLETME}</small></div></div>' + robot_mod.ETIKET)
    return f'<main class="d1">{bas}{yer("Y1")}{dizin}{e1}{e2}{e3}{e4}</main>'


# Prototip RPC'leri: göçteki adlar ve dönüşler, yerel örnek veriyle (ağ 0, kalıcı kayıt 0)
JS = '''<script>
(function(){
"use strict";
var d=document,$=function(i){return d.getElementById(i)};
var GUN=86400000,simdi=function(){return Date.now()};
var P={uyeler:[{id:"u-patron",eposta:"sen",rol:"patron"},{id:"u-1",eposta:"calisan@ornek.com",rol:"calisan"}],davetler:[]};
function jeton(){var a=new Uint8Array(24);crypto.getRandomValues(a);return Array.prototype.map.call(a,function(b){return("0"+b.toString(16)).slice(-2)}).join("")}
function tarih(t){return new Intl.DateTimeFormat("tr-TR",{day:"numeric",month:"long",year:"numeric"}).format(new Date(t))}
var RPC={
 isletme_davet_olustur:function(p_eposta,p_gun){
  var e=String(p_eposta||"").trim().toLowerCase();
  if(!/^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$/.test(e))return{hata:"geçersiz e-posta"};
  if(!(p_gun>=1&&p_gun<=14))return{hata:"geçerlilik 1 saat ile 14 gün arası"};
  if(P.uyeler.some(function(u){return u.eposta===e}))return{hata:"bu e-posta zaten üye"};
  P.davetler.forEach(function(x){if(x.eposta===e&&!x.kapali)x.kapali="iptal"});
  var r={davet_id:"d-"+jeton().slice(0,8),jeton:jeton(),son_kullanma:simdi()+p_gun*GUN};
  P.davetler.push({id:r.davet_id,eposta:e,son:r.son_kullanma});return r},
 isletme_davet_iptal:function(p_davet_id){
  var x=P.davetler.find(function(y){return y.id===p_davet_id});
  if(!x)return"bulunamadi";if(x.kapali)return"kapanmis";x.kapali="iptal";return"iptal"},
 isletme_uye_cikar:function(p_kullanici_id){
  var i=P.uyeler.findIndex(function(u){return u.id===p_kullanici_id});
  if(i<0)return"bulunamadi";if(P.uyeler[i].rol==="patron")return"patron_cikarilamaz";P.uyeler.splice(i,1);return"cikarildi"},
 isletme_davet_kabul:function(p_jeton,ornek){return ornek}
};
window.rcD1={RPC:RPC,durum:P};
function li(ad,alt,dugme){var l=d.createElement("li"),s=d.createElement("span");s.className="ad";s.textContent=ad;
 if(alt){var m=d.createElement("small");m.textContent=alt;s.appendChild(m)}l.appendChild(s);if(dugme)l.appendChild(dugme);return l}
function dug(t,rpc,f){var b=d.createElement("button");b.type="button";b.className="dugme ikincil kucuk";b.textContent=t;b.setAttribute("data-rpc",rpc);b.addEventListener("click",f);return b}
function sonuc(id,sinif,metin,ek){var s=$(id);s.hidden=false;s.textContent="";var b=d.createElement("span");b.className="durum "+sinif;b.textContent=metin;s.appendChild(b);if(ek)s.appendChild(ek)}
function ciz(){
 var u=$("uyeler");u.textContent="";
 P.uyeler.forEach(function(x){u.appendChild(li(x.eposta,x.rol==="patron"?"patron":"çalışan",x.rol==="patron"?null:dug("Çıkar","isletme_uye_cikar",function(){var r=RPC.isletme_uye_cikar(x.id);sonuc("davet-sonuc",r==="cikarildi"?"iyi":"kotu",r.replace(/_/g," "));ciz()})))});
 var v=$("davetler");v.textContent="";var acik=P.davetler.filter(function(x){return!x.kapali});
 if(!acik.length){var b=li("0","");b.className="bos";v.appendChild(b)}
 acik.forEach(function(x){v.appendChild(li(x.eposta,"son kullanma "+tarih(x.son),dug("İptal","isletme_davet_iptal",function(){var r=RPC.isletme_davet_iptal(x.id);sonuc("davet-sonuc",r==="iptal"?"bekle":"kotu",r.replace(/_/g," "));ciz()})))})}
$("davet-form").addEventListener("submit",function(ev){ev.preventDefault();
 var r=RPC.isletme_davet_olustur($("davet-eposta").value,+$("davet-sure").value);
 if(r.hata){sonuc("davet-sonuc","kotu",r.hata);return}
 var k=d.createElement("div");k.className="bag";k.innerHTML='<p class="yer" data-yer="Y3">████ metin SM yazım sürecinden</p>';
 var c=d.createElement("code");c.textContent="jeton "+r.jeton;k.appendChild(c);
 sonuc("davet-sonuc","iyi","davet",k);$("davet-eposta").value="";ciz()});
var IYI={kabul:1},BEKLE={giris_yok:1,zaten_patron:1};
$("kabul-son").textContent=tarih(simdi()+7*GUN);
$("kabul-dugme").addEventListener("click",function(){var r=RPC.isletme_davet_kabul("ornek",$("kabul-durum").value);
 var k=d.createElement("p");k.className="yer";k.setAttribute("data-yer","Y5");k.textContent="████ metin SM yazım sürecinden";
 sonuc("kabul-sonuc",IYI[r]?"iyi":BEKLE[r]?"bekle":"kotu",r.replace(/_/g," "),k)});
$("taslak-gonder").addEventListener("click",function(){$("taslak-durum").textContent="onay bekliyor";this.disabled=true});
var AD={recla_egitimi:"Recla eğitimi",diger_model_egitimi:"Diğer yapay zekâ modelleri eğitimi",vaka_yayini:"Vaka olarak yayın"};
function ozet(){var o=$("g19-ozet");o.textContent="";d.querySelectorAll('input[name="g19"]').forEach(function(i){var s=d.createElement("span");s.textContent=AD[i.value]+": "+(i.checked?"izin var":"izin yok");o.appendChild(s)})}
d.querySelectorAll('input[name="g19"]').forEach(function(i){i.addEventListener("change",ozet)});ozet();
$("g19-form").addEventListener("submit",function(ev){ev.preventDefault();var n=d.querySelectorAll('input[name="g19"]:checked').length;
 sonuc("g19-sonuc","bekle","devam · izin "+n+"/3 · henüz kurulmadı")});
ciz();
})();
</script>'''


def sayfa():
    bas = ('<!doctype html>\n<html lang="tr">\n<head>\n<meta charset="utf-8">\n'
           '<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">\n'
           '<meta name="robots" content="noindex">\n'
           '<title>Recla · Patron ve çalışan (prototip)</title>\n' + SERIT_JS + '\n'
           '<style>\n' + jetonlar() + CSS + SERIT_CSS + '\n</style>\n</head>\n')
    return bas + '<body>\n' + SERIT_HTML + '\n' + govde() + '\n' + JS + '\n</body>\n</html>\n'


def uret():
    s = kur_app_kabuk.bas(HEDEF, sayfa())
    s = kampus_sil(gizlilik.gizle(s))
    iz = {k: v for k, v in gizlilik.tara(s).items() if v}
    if iz:
        sys.exit(f'kur_app_d1: DURDU · GİZLİLİK iz kaldı: {iz}')
    son_kapilar(HEDEF, s)
    n = s.count(YER)
    if n != len(YERLER) or any(s.count(f'data-yer="{k}"') + s.count(f'"data-yer","{k}"') != 1 for k, _, _ in YERLER):   # Y3 · Y5 betikte (düğmeye basınca basılır)
        sys.exit(f'kur_app_d1: DURDU · yer tutucu {n} ≠ {len(YERLER)} ya da kimlik tekrarı')
    return s


def main():
    s = uret()
    yol = K / HEDEF
    eski = yol.read_text(encoding='utf-8') if yol.exists() else None
    if '--sina' in sys.argv:
        print(HEDEF, 'eski' if eski != s else 'güncel'); sys.exit(0 if eski == s else 1)
    if eski != s:
        yol.parent.mkdir(parents=True, exist_ok=True); yol.write_text(s, encoding='utf-8')
    print(f'{HEDEF}: {len(s.encode())} bayt · {"değişmedi" if eski == s else "yazıldı"} · yer tutucu {len(YERLER)}')


if __name__ == '__main__':
    main()
