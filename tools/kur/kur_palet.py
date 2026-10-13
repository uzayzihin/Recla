# Palet prototipi (fiş 20260928-0738) · YALNIZ PROTOTİP
# index.html (R4 9c9cc0d) + palet/app.html (/app Prototip 4) içine ?palet=p0..p4 &tema=acik|koyu anahtarı basar.
# Parametresiz açılış = taban sayfa, piksel farkı 0 (bütün kurallar [data-pp] altında).
# Tek prototip (prototip/tek, ADIM 2 · 29 Eyl): + PPB (kullanıcı 29 Eyl 04:17 "rekla beyni calismasindaki renk paletini istiyorum
#   ama claude iphone ile birlesmis halde") · site kuralları html:root + !important (PB v2 Claude katmanını geçer; bağlantı sırasından bağımsız)
#   · parametresiz açılış artık PPB (anahtar: kur_birlesik.anahtar) · basım: tools/kur/kur_ppb.py
# Vurgunun yandığı yerler bütün paletlerde aynı: küçük noktalar + tek CTA (#teshis-formu / .dg.birincil).
# python3 tools/kur/kur_palet.py <app-prototip-4.html>   → index.html, palet/app.html, palet/paletler.json
import json, pathlib, re, sys
import sys as _s22, pathlib as _p22; _s22.path.insert(0, str(_p22.Path(__file__).resolve().parent)); import ka22_yol as K22   # KA22: taşınan eski sayfa old/

K = pathlib.Path(__file__).resolve().parents[2]

# 60 = zemin · 30 = yüzey + ikincil (menü hapı, kullanıcı balonu, seçili, ilerleme) · 10 = nokta + tek CTA
P = {
 'p0': {'ad': 'P0 · Mevcut', 'not': 'recla.app #C85A3A · /app mevcut (#AE1B39 CTA · #E93957 nokta) · renk jetonları canlıyla birebir; vurgunun yandığı yer en eski tip (S11): ana düğme mürekkep hap. Canlının koyu CTA çifti #FFFFFF/#E07A57 2,96 (AA altında) prototipte kullanılmaz.',
  'acik': dict(z='#F6F4EF', kart='#FCFBF8', cip='#EFEDE7', cip2='#ECEAE3', ink='#1E1D1A', soluk='#5B564F', ik='#1C1B18', iky='#F6F4EF', ikm='#1C1B18', v='#C85A3A', cta='#C85A3A', ctay='#FFFFFF', iyi='#1F7A3A',
             app=dict(v='#E93957', cta='#AE1B39', ctay='#FFFFFF')),
  'koyu': dict(z='#1B1A17', kart='#232220', cip='#2E2C28', cip2='#33312C', ink='#F6F4EF', soluk='#A9A69C', ik='#3A3833', iky='#F6F4EF', ikm='#F6F4EF', v='#E07A57', cta='#E07A57', ctay='#1B1A17', iyi='#6FC48A',
             app=dict(v='#E93957', cta='#DA3250', ctay='#FFFFFF'))},
 'p1': {'ad': 'P1 · Siber Kurbağa', 'not': 'neon yeşil (#34C759 ana logo ailesi) + koyu antrasit',
  'acik': dict(z='#F3F5F4', kart='#FFFFFF', cip='#E6EAE8', cip2='#DFE4E1', ink='#16191B', soluk='#50585C', ik='#25292C', iky='#F3F5F4', ikm='#25292C', v='#1F9D45', cta='#34C759', ctay='#0A1F10', iyi='#1F7A3A'),
  'koyu': dict(z='#16181A', kart='#202326', cip='#2A2E31', cip2='#30353A', ink='#EEF1EF', soluk='#A3ABA7', ik='#353B40', iky='#EEF1EF', ikm='#EEF1EF', v='#30D158', cta='#30D158', ctay='#06170B', iyi='#6FC48A')},
 'p2': {'ad': 'P2 · Akıllı Güven', 'not': 'gece mavisi + canlı turkuaz',
  'acik': dict(z='#F4F7FB', kart='#FFFFFF', cip='#E7EDF5', cip2='#DFE7F1', ink='#0B1B34', soluk='#4A5A72', ik='#1A1C20', iky='#F4F7FB', ikm='#0B1B34', v='#0B929E', cta='#14B8C4', ctay='#0B1B34', iyi='#1F7A3A'),
  'koyu': dict(z='#0A1426', kart='#11203A', cip='#172A48', cip2='#1C3150', ink='#EAF1FA', soluk='#9FB0C8', ik='#2C3035', iky='#EAF1FA', ikm='#EAF1FA', v='#2DE0D0', cta='#2DE0D0', ctay='#0A1426', iyi='#6FC48A')},
 'p3': {'ad': 'P3 · Robotik Enerji', 'not': 'metalik gri + elektrik mavisi + altın sarısı (MONEY IN)',
  'acik': dict(z='#EEF0F2', kart='#FFFFFF', cip='#E1E5EA', cip2='#D8DDE3', ink='#15181C', soluk='#4F5862', ik='#1F2226', iky='#FFFFFF', ikm='#1A4FE0', v='#AD7F00', cta='#F5B800', ctay='#15181C', iyi='#1F7A3A'),
  'koyu': dict(z='#1A1D21', kart='#24282D', cip='#2E3339', cip2='#353B42', ink='#EDEFF2', soluk='#A5ADB7', ik='#33373C', iky='#FFFFFF', ikm='#8FB0FF', v='#FFC61A', cta='#FFC61A', ctay='#15181C', iyi='#6FC48A')},
 'p4': {'ad': 'P4 · kızıl', 'not': 'B16 (şef 2 Eki · kullanıcı 2 Eki 03:1x "prototip tek in rengi niye ff0033 asiri sacma"): eski #FF0033/#E0002E → tek-son çevirisi nokta #C85A3A, CTA #A03F24 (beyaz yazı AA 6,50)',
  'acik': dict(z='#F7F6F4', kart='#FFFFFF', cip='#EEECEA', cip2='#E7E5E2', ink='#161618', soluk='#56565C', ik='#161618', iky='#F7F6F4', ikm='#161618', v='#C85A3A', cta='#A03F24', ctay='#FFFFFF', iyi='#1F7A3A'),
  'koyu': dict(z='#111113', kart='#1C1C1E', cip='#2C2C2E', cip2='#333336', ink='#F5F5F7', soluk='#A1A1A8', ik='#3A3A3C', iky='#F5F5F7', ikm='#F5F5F7', v='#C85A3A', cta='#A03F24', ctay='#FFFFFF', iyi='#6FC48A')},
 # PPB · yüzey = Claude iPhone (pb2_katman.src.css ölçümü, damla.py) · rol = Recla Beyni (beyin/index.html :root, 38ab8ac)
 #   · /app vurgusu = #FF0033 (kullanıcı 28 Eyl 06:29 "rengimiz de buydu cani ver")
 #   ONARIM 2 (29 Eyl, S16): site vurgusu ve onay kapısı Recla Beyni paletinden (beyin.js: yeşil #34C759 · altın #E8B45A · kırmızı #E5484D ·
 #   koyu yeşil #1FA84A). Önceki #C85A3A P0'ın kiremitiydi, Recla Beyni'nden gelmiyordu. Açık zeminde parlak yeşil/altın 3:1'i geçmez
 #   (#34C759 2,11 · #E8B45A) → açık temada aynı ailenin koyu tonu [TÜRETİLDİ, yalnız AA]: işaret #1F9D45 (3,34) · vurgu metni #1F7A3A (5,10) ·
 #   kapı #8A5A00 (5,62, "bekle" jetonuyla aynı). Koyu temada paletin kendi tonu: #34C759 · #E8B45A. Kiremit #C85A3A P0'da (kural 6: ikisi de anahtarda).
 #   [eski] soluk #6C6B66/#9C9A93 [TÜRETİLDİ] 2 Eki'de kalktı → Recla Beyni --soluk #5B564F/#A9A69C (Claude #6E6D68 çipte 4,43 · #97958D çip2'de 4,27) · /app kırmızı metin #C8002A/#FF5C75 · tuval noktası alfası .44/.36
 # TEK UYUM F3 (2 Eki · şef fark listesi · kullanıcı 29 Eyl 04:17 "rekla beyni calismasindaki renk paletini istiyorum ama claude iphone ile birlesmis halde" ·
 #   1 Eki 23:06 "Recla Beyni ile ff0033 ün ne alakası var" · 2 Eki 03:2x "renkler recla beyni ve claude iphone gibi olacak, sadece recla beyni degil"):
 #   HER jeton iki kaynaktan birinden ölçülü (C = Claude iPhone ölçümü · B = Recla Beyni @eeab1bc3); kaynağı PPB_KAYNAK'ta, paletler.json'a da yazılır.
 #   Zemin · kart · yazı = C; vurgu = B yeşili #34C759 [ŞEF KARARI, TÜRETİLDİ: Claude ekranlarında vurgu pikseli ölçülmedi]; yeşil üstünde yazı B koyu #1B1A17
 #   (7,84:1; beyaz 2,22); yeşil metin B --iyi; onay kapısı B --bekle; ikincil yazı B --soluk (C'nin ikincili #6E6D68/#97958D çipte AA altı 4,43/4,27).
 #   Kaynaksız jeton 0: #FF0033 · #E0002E · #284E90 · #FAFAF9 · #242423 · #434343 · #6C6B66 · #9C9A93 kalktı.
 'ppb': {'ad': 'PPB · Recla Beyni × Claude iPhone', 'not': 'F3 (2 Eki 05:3x düzeltme): zemin/kart/yazı Claude iPhone ölçümü · vurgu Recla Beyni --vurgu #C85A3A/#E07A57 (+ --vurgu-metin) · pil/durum #34C759 · her jetonun kaynağı paletler.json kaynak alanında',
  'acik': dict(z='#F9F9F7', kart='#FFFFFF', cip='#EDEDEC', cip2='#F0EFEC', cek='#F3F3F0', cizgi='#E6E6E6', ink='#0B0B0B', soluk='#5B564F',
               ik='#0B0B0B', iky='#FFFFFF', ikm='#0B0B0B', kod='#0B0B0B', kutu='#FFFFFF', hap2='#F0EFEC', bar='rgba(249,249,247,.86)',
               v='#C85A3A', vm='#A03F24', cta='#A03F24', ctay='#FFFFFF', kapi='#C85A3A', iyi='#1F7A3A', pil='#34C759', bekle='#8A5A00', kotu='#B3261E', anahtar='#34C759', ykutu='#EDEDEC',
               app=dict(bg='#F9F9F7', kart='#FFFFFF', kart2='#F0EFEC', balon='#F0EFEC', etiket='#0B0B0B', etiket2='#5B564F', etiket3='rgba(11,11,11,.42)', ayrac='#E6E6E6',
                        dolgu='#F0EFEC', dolgu2='#EDEDEC', bar='rgba(249,249,247,.86)', basili='rgba(11,11,11,.06)', sahne='#EDEDEC', cerceve='#0B0B0B',
                        kirmizi='#A03F24', ctay='#FFFFFF', v='#C85A3A', km='#A03F24', kton='rgba(200,90,58,.12)', kgolge='rgba(200,90,58,.32)',
                        ik='#0B0B0B', iky='#FFFFFF', ikm='#0B0B0B', avatar='#0B0B0B', yesil='#1F7A3A', kapi='#C85A3A')),
  'koyu': dict(z='#151515', kart='#20201F', cip='#262626', cip2='#323232', cek='#111111', cizgi='#363635', ink='#F0EFEC', soluk='#A9A69C',
               ik='#F0EFEC', iky='#151515', ikm='#F0EFEC', kod='#F0EFEC', kutu='#323232', hap2='#323232', bar='rgba(21,21,21,.86)',
               v='#E07A57', vm='#F0A188', cta='#E07A57', ctay='#1B1A17', kapi='#E07A57', iyi='#6FC48A', pil='#34C759', bekle='#E8B45A', kotu='#F28B82', anahtar='#34C759', ykutu='#262626',
               app=dict(bg='#151515', kart='#20201F', kart2='#262626', balon='#323232', etiket='#F0EFEC', etiket2='#A9A69C', etiket3='rgba(240,239,236,.40)', ayrac='#363635',
                        dolgu='#323232', dolgu2='#363635', bar='rgba(21,21,21,.86)', basili='rgba(240,239,236,.08)', sahne='#111111', cerceve='#323232',
                        kirmizi='#E07A57', ctay='#1B1A17', v='#E07A57', km='#F0A188', kton='rgba(224,122,87,.20)', kgolge='rgba(224,122,87,.36)',
                        ik='#F0EFEC', iky='#151515', ikm='#F0EFEC', avatar='#F0EFEC', yesil='#34C759', kapi='#E07A57'))},
}
# F3: PPB jetonlarının kaynağı (renk → kaynak); paletler.json 'kaynak' alanı ve /karsilastirma türetme tablosu buradan. rgba değerleri aynı kaynağın saydamlığı [TÜRETİLDİ].
PPB_KAYNAK = {'#F9F9F7': 'Claude iPhone (pb2_katman.src.css ölçümü, referans 28 Eyl 22:33-22:35) · zemin (açık)', '#FFFFFF': 'Claude iPhone (pb2_katman.src.css ölçümü, referans 28 Eyl 22:33-22:35) · kart (açık)', '#EDEDEC': 'Claude iPhone (pb2_katman.src.css ölçümü, referans 28 Eyl 22:33-22:35) · kod/çip (açık)', '#F0EFEC': 'Claude iPhone (pb2_katman.src.css ölçümü, referans 28 Eyl 22:33-22:35) · hap (açık)', '#F3F3F0': 'Claude iPhone (pb2_katman.src.css ölçümü, referans 28 Eyl 22:33-22:35) · menü zemini (açık, referans k5 pikseli)', '#E6E6E6': 'Claude iPhone (pb2_katman.src.css ölçümü, referans 28 Eyl 22:33-22:35) · ayırıcı (açık)', '#0B0B0B': 'Claude iPhone (pb2_katman.src.css ölçümü, referans 28 Eyl 22:33-22:35) · birincil yazı (açık)', '#151515': 'Claude iPhone (pb2_katman.src.css ölçümü, referans 28 Eyl 22:33-22:35) · zemin (koyu)', '#20201F': 'Claude iPhone (pb2_katman.src.css ölçümü, referans 28 Eyl 22:33-22:35) · kart (koyu)', '#262626': 'Claude iPhone (pb2_katman.src.css ölçümü, referans 28 Eyl 22:33-22:35) · kod (koyu)', '#323232': 'Claude iPhone (pb2_katman.src.css ölçümü, referans 28 Eyl 22:33-22:35) · kutu (koyu)', '#111111': 'Claude iPhone (pb2_katman.src.css ölçümü, referans 28 Eyl 22:33-22:35) · menü zemini (koyu, referans k4 pikseli)', '#363635': 'Claude iPhone (pb2_katman.src.css ölçümü, referans 28 Eyl 22:33-22:35) · ayırıcı (koyu)', '#F0EFEC|koyu': 'Claude iPhone (pb2_katman.src.css ölçümü, referans 28 Eyl 22:33-22:35) · birincil yazı (koyu)', '#5B564F': 'Recla Beyni (beyin/index.html @eeab1bc3 :root) · --soluk (açık)', '#A9A69C': 'Recla Beyni (beyin/index.html @eeab1bc3 :root) · --soluk (koyu)', '#34C759': 'Recla Beyni (beyin/index.html @eeab1bc3 :root) · --pil (durum · canlı · açık anahtar; logo yeşili marka/logo-ana)', '#1F7A3A': 'Recla Beyni (beyin/index.html @eeab1bc3 :root) · --iyi (açık)', '#6FC48A': 'Recla Beyni (beyin/index.html @eeab1bc3 :root) · --iyi (koyu)', '#1B1A17': 'Recla Beyni (beyin/index.html @eeab1bc3 :root) · --sahne (yeşil üstünde yazı)', '#8A5A00': 'Recla Beyni (beyin/index.html @eeab1bc3 :root) · --bekle (açık)', '#E8B45A': 'Recla Beyni (beyin/index.html @eeab1bc3 :root) · --bekle (koyu)', '#B3261E': 'Recla Beyni (beyin/index.html @eeab1bc3 :root) · --kotu (açık)', '#F28B82': 'Recla Beyni (beyin/index.html @eeab1bc3 :root) · --kotu (koyu)', '#C85A3A': 'Recla Beyni (beyin/index.html @eeab1bc3 :root) · --vurgu (açık) · kapı (.adim.kapi border-color:var(--vurgu)) · logo üçgeni (kullanıcı 24 Eyl 02:15 "o da turuncu ucgen logo olacak")', '#A03F24': 'Recla Beyni (beyin/index.html @eeab1bc3 :root) · --vurgu-metin (açık) · /app yazılı düğme dolgusu [TÜRETİLDİ yalnız AA: beyaz yazı #C85A3A üstünde 4,22, #A03F24 üstünde 6,50]', '#E07A57': 'Recla Beyni (beyin/index.html @eeab1bc3 :root) · --vurgu (koyu) · kapı (koyu)', '#F0A188': 'Recla Beyni (beyin/index.html @eeab1bc3 :root) · --vurgu-metin (koyu)'}

SIRA = ['ppb', 'p0', 'p1', 'p2', 'p3', 'p4']  # anahtar sırası: PPB (varsayılan, kullanıcının son sözü S16) · P0-P4 · (taban = palet yok)

# S11-2 (SONUC S11 · dogrula:dil-her-yer:3[2] · kural 6): PPB'de /app iç anahtarı "Mevcut /app" (data-palet="mevcut") → mevcut /app'in
#   kırmızı ailesi; yüzey (zemin · kart · yazı) PPB kalır, ikincil disiplin aynı. PPB jetonları html:root + !important olduğu için taban
#   :root[data-palet="mevcut"] kuralları eziliyordu (düğme basılı, CTA #E0002E kalıyordu). Değerler ölçülmüş kaynaktan, türetme yok:
#   CTA · CTA yazısı · nokta = P0 /app (canlı origin/main app/index.html :357-360 "--vurgu-dugme:#AE1B39 TEK CTA rengi" · "--vurgu:#E93957")
#   · kırmızı metin · ton · gölge = /app taban :root[data-palet="mevcut"] (açık #AE1B39/#FFE2E3 · koyu #FC7A83/#4B1D21; gölge koyuda ezilmez).
APP_MEVCUT = {t: dict(cta=P['p0'][t]['app']['cta'], ctay=P['p0'][t]['app']['ctay'], v=P['p0'][t]['app']['v'], **ek)
              for t, ek in (('acik', dict(km='#AE1B39', kton='#FFE2E3', kgolge='rgba(174,27,57,.32)')),
                            ('koyu', dict(km='#FC7A83', kton='#4B1D21', kgolge='rgba(174,27,57,.32)')))}

def rgb(h): h = h.lstrip('#'); return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))
def rgba(h, a): return 'rgba(%d,%d,%d,%s)' % (*rgb(h), a)
def lum(h):
    f = lambda v: v / 12.92 if v <= .03928 else ((v + .055) / 1.055) ** 2.4
    r, g, b = (c / 255 for c in rgb(h)); return .2126 * f(r) + .7152 * f(g) + .0722 * f(b)
def kontrast(a, b): x, y = sorted((lum(a), lum(b)), reverse=True); return round((x + .05) / (y + .05), 2)

# html:root[data-pp] (0,2,1) + !important → PB v2 Claude katmanını (:root[data-zemin="duz"] 0,2,0 · koyu 0,3,0 !important) bağlantı sırasından bağımsız geçer.
# --pp-isaret / --pp-gonder / --pp-ok: PB v2 site tipinin sabit #C85A3A yerleri (başlık üçgeni · gönder yuvarlağı · ok) yalnız palet seçiliyken değişir (taban aynen).
def _site_jeton(pid, t, c):
    ppb = pid == 'ppb'
    j = [f'--zemin:{c["z"]}', f'--kart:{c["kart"]}', f'--cip:{c["cip"]}', f'--cip2:{c["cip2"]}', f'--murekkep:{c["ink"]}', f'--soluk:{c["soluk"]}',
         f'--cizgi:{c["cizgi"] if ppb else rgba(c["ink"], ".10" if t == "acik" else ".12")}', f'--vurgu:{c["v"]}', f'--vurgu-metin:{c["vm"] if ppb else c["ikm"]}',
         f'--vurgu-acik:{c["cip"]}', f'--iyi:{c["iyi"]}', f'--pill:{c["ik"]}', f'--pill-yazi:{c["iky"]}', f'--cta:{c["ik"]}', f'--cta-yazi:{c["iky"]}',
         f'--pp-isaret:{c["v"]}', f'--pp-gonder:{c["ik"]}', f'--pp-ok:{c["iky"]}',
         f'--pb2-bar:{c["bar"] if ppb else rgba(c["z"], ".86")}', f'--pb2-cekmece:{c["cek"] if ppb else c["cip"]}', f'--pb2-hap:{c["ik"]}', f'--pb2-hap-yazi:{c["iky"]}',
         f'--pb2-kutu-yaz:{c["kutu"] if ppb else c["kart"]}', f'--pb2-hap2:{c["hap2"] if ppb else c["cip2"]}', f'--pb2-kod:{c["kod"] if ppb else c["ink"]}',
         f'--pb2-kod-zemin:{c["cip"]}', f'--pp-kutu:{_kutu(pid, t, c)}']
    if ppb: j += [f'--kotu:{c["kotu"]}', f'--bekle:{c["bekle"]}', f'--pil:{c["pil"]}', f'--pp-kapi:{c["kapi"]}', f'--pb2-anahtar-acik:{c["anahtar"]}']
    return ';'.join(x + '!important' for x in j) + f';color-scheme:{"light" if t == "acik" else "dark"}'


# ONARIM 2 · S16: yasal kutular (kaynak izi · bilgi kutusu · tablo başı) palete bağlı. P0 = canlının kiremit tonu (#F3DCD3 / #4A2A20) ·
#   PPB = Claude iPhone yüzeyi (#F0EFEC / #262626; geniş renkli dolgu 0) · P1-P4 = kendi çip yüzeyi
def _kutu(pid, t, c):
    if pid == 'p0': return '#F3DCD3' if t == 'acik' else '#4A2A20'
    return c.get('ykutu') or c['cip']


def site_css(pid, t, c):
    kok = f'html:root[data-pp="{pid}"]'
    if pid == 'ppb':  # PPB cihaz temasını canlı izler (data-theme yalnız ?tema= ile yazılır)
        if t == 'acik': return kok + '{' + _site_jeton(pid, t, c) + '}'
        return ('@media (prefers-color-scheme:dark){' + kok + ':not([data-theme="light"]){' + _site_jeton(pid, t, c) + '}}\n'
                + kok + '[data-theme="dark"]{' + _site_jeton(pid, t, c) + '}')
    return (kok if t == 'acik' else kok + '[data-theme="dark"]') + '{' + _site_jeton(pid, t, c) + '}'

# LOGO (şef [fc9292] 2 Eki · kullanıcı 24 Eyl 02:15 "o da turuncu ucgen logo olacak" (soz_topla, e0036ab6) · 25 Eyl KESİN SON "logo kendi rengini taşır" · 28 Eyl 00:04 "Recla nın logosu bizim üçgen"): üçgen işaret palete
#   boyanmaz, #C85A3A kalır (kaynak Bilinc/recla/marka/recla-ucgen-1024.svg · hafıza recla-ana-logo). Eski kural `polygon[fill="#C85A3A"]{fill:var(--vurgu)}` kalktı.
# ana sayfa: --vurgu-metin/--vurgu-acik ikincile ve yüzeye döner → vurgu yalnız doğrudan var(--vurgu) kullanan küçük işaretlerde kalır
# ONARIM 1 (S11): ana düğme her palette mürekkep hap (en eski tip, büyük vurgu dolgusu 0); palet yalnız rengi değiştirir, yanan yer kümesi aynı
SITE_DISIPLIN = '''
:root[data-pp] .pill.vurgu{background:var(--pill);color:var(--pill-yazi)}
html:root[data-pp] .pill.vurgu.buyuk{background:var(--pill)!important;color:var(--pill-yazi)!important}
:root[data-pp] .kart.onerilen,:root[data-pp] .onay{outline-color:var(--pill)}
:root[data-pp] .yol .rozet-one{background:var(--pill);color:var(--pill-yazi)}
:root[data-pp] .sema .hat,:root[data-pp] .sema .dugum.robot{stroke:var(--soluk)}
:root[data-pp] .teshis .kutu input{accent-color:var(--pill)}
'''

def _app_ppb(t, c):
    a = c['app']
    j = [f'--bg:{a["bg"]}', f'--kart:{a["kart"]}', f'--kart2:{a["kart2"]}', f'--balon:{a["balon"]}', f'--etiket:{a["etiket"]}', f'--etiket2:{a["etiket2"]}',
         f'--etiket3:{a["etiket3"]}', f'--ayrac:{a["ayrac"]}', f'--dolgu:{a["dolgu"]}', f'--dolgu2:{a["dolgu2"]}', f'--bar:{a["bar"]}', f'--basili:{a["basili"]}',
         f'--sahne:{a["sahne"]}', f'--cerceve:{a["cerceve"]}', f'--kirmizi:{a["kirmizi"]}', f'--cta-yazi:{a["ctay"]}', f'--vurgu:{a["v"]}',
         f'--avatar-ust:{a["avatar"]}', f'--kirmizi-metin:{a["km"]}', f'--kirmizi-ton:{a["kton"]}', f'--kirmizi-golge:{a["kgolge"]}',
         f'--ikincil:{a["ik"]}', f'--ikincil-yazi:{a["iky"]}', f'--ikincil-metin:{a["ikm"]}', f'--yesil:{a["yesil"]}', f'--pb-kapi:{a["kapi"]}',
         ]
    return ';'.join(x + '!important' for x in j) + f';color-scheme:{"light" if t == "acik" else "dark"}'


# /app'e PB v2 Claude katmanı da basılı: :root[data-zemin="duz"]{--kart:#FFFFFF!important} (koyu #20201F) → palet jetonları da
# html:root + !important olmalı, yoksa --kart Claude'da kalır (bugün P1-P4 /app kartı bu yüzden ölüydü; kur_ppb basamak kapısı ölçer).
def _onemli(blok):
    sec, govde = blok.split('{', 1)
    govde = govde.rstrip('}')
    return 'html' + sec + '{' + ';'.join(x + '!important' for x in govde.split(';') if x) + '}'


def _app_ppb_mevcut(t):
    m = APP_MEVCUT[t]
    j = [f'--kirmizi:{m["cta"]}', f'--cta-yazi:{m["ctay"]}', f'--vurgu:{m["v"]}', f'--kirmizi-metin:{m["km"]}', f'--kirmizi-ton:{m["kton"]}', f'--kirmizi-golge:{m["kgolge"]}']
    return ';'.join(x + '!important' for x in j)


def app_css(pid, t, c):
    if pid == 'ppb':  # html:root (0,2,1) → /app 'ff' + 'mevcut' paletlerini (en çok 0,3,0) geçer; koyu: cihaz teması canlı + ?tema=
        kok = 'html:root[data-pp="ppb"]'
        # S11-2: iç anahtar "Mevcut /app" → +[data-palet="mevcut"] (0,3,1 açık · 0,4,1 koyu): PPB jetonunu özgüllükle geçer, koyu açığı geçer
        mv = kok + '[data-palet="mevcut"]'
        if t == 'acik': return kok + '{' + _app_ppb(t, c) + '}\n' + mv + '{' + _app_ppb_mevcut(t) + '}'
        return ('@media (prefers-color-scheme:dark){' + kok + ':not([data-theme="light"]){' + _app_ppb(t, c) + '}}\n'
                + kok + '[data-theme="dark"]{' + _app_ppb(t, c) + '}\n'
                + '@media (prefers-color-scheme:dark){' + mv + ':not([data-theme="light"]){' + _app_ppb_mevcut(t) + '}}\n'
                + mv + '[data-theme="dark"]{' + _app_ppb_mevcut(t) + '}')
    a = c.get('app', {})
    v, cta, ctay = a.get('v', c['v']), a.get('cta', c['cta']), a.get('ctay', c['ctay'])
    if t == 'acik': sec = f':root[data-pp="{pid}"]'
    else: sec = f':root[data-pp="{pid}"][data-theme="dark"]'
    ink = c['ink']
    return _onemli(sec + '{' + ';'.join([
        f'--bg:{c["z"]}', f'--kart:{c["kart"]}', f'--kart2:{c["cip"]}', f'--balon:{c["cip2"]}', f'--etiket:{ink}',
        f'--etiket2:{rgba(ink, ".64")}', f'--etiket3:{rgba(ink, ".36")}', f'--ayrac:{rgba(ink, ".14")}', f'--dolgu:{rgba(ink, ".06" if t == "acik" else ".10")}',
        f'--dolgu2:{rgba(ink, ".10" if t == "acik" else ".16")}', f'--bar:{rgba(c["z"], ".84")}', f'--basili:{rgba(ink, ".07")}',
        f'--sahne:{c["cip2"] if t == "acik" else "#08090A"}', f'--cerceve:{"#16181A" if t == "acik" else c["cip"]}',
        f'--kirmizi:{cta}', f'--cta-yazi:{ctay}', f'--vurgu:{v}', f'--avatar-ust:{c["ik"]}', f'--kirmizi-metin:{c["ikm"]}', f'--kirmizi-ton:{rgba(ink, ".08")}',
        f'--kirmizi-golge:{rgba(cta, ".30")}', f'--ikincil:{c["ik"]}', f'--ikincil-yazi:{c["iky"]}', f'--ikincil-metin:{c["ikm"]}', f'--yesil:{c["iyi"]}']) + '}')

# /app: kırmızı kullanan her şey ikincile döner; kalan: .dg.birincil (tek CTA) + nokta/rozet (okunmadı · sayaç · sekme rozeti · aşama · seri)
_IK_ZEMIN = ['.gorev.tamam .cember', '.kay-arka.onay', '.m.s .balon', '.hap.dolu-hap', '.gonder', '.gonder2', '.bildirim .ik', '.acilis .simge',
             '.cz.gecti .n', '.cz.simdi .n', '.cip.secili', '.fikir.secik .fikir-bas .secim', '.secim-ciple button[aria-pressed="true"]', '.akis-kart .harf']
_IK_KENAR = ['.yol-kart.secik', '.fikir.secik', '.akis-kart.secik', '.yan-not .akis-dugmeler button[aria-pressed="true"]', '.yan-not .palet-dugmeler button[aria-pressed="true"]']
_IK_DOLGU = ['.xp i', '.kz-ilerleme i::after', '.tarama-cubuk i', '.cz.gecti::before']
APP_DISIPLIN = '\n'.join([
    ','.join(f':root[data-pp] {s}' for s in _IK_ZEMIN) + '{background:var(--ikincil);border-color:var(--ikincil);color:var(--ikincil-yazi);box-shadow:none}',
    ','.join(f':root[data-pp] {s}' for s in _IK_KENAR) + '{border-color:var(--ikincil);box-shadow:none}',
    ','.join(f':root[data-pp] {s}' for s in _IK_DOLGU) + '{background:var(--ikincil-metin)}',
    ':root[data-pp] .halka .dolu{stroke:var(--ikincil-metin);filter:none}',
    ':root[data-pp] .robot-kart.aktif{box-shadow:0 0 0 2px var(--ikincil-metin)}',
    ':root[data-pp] .sekme[aria-current="page"]{color:var(--ikincil-metin)}',
    ':root[data-pp] .dusunme .sat .bekle{border-top-color:var(--ikincil-metin)}',
    ':root[data-pp] .anlama input{border-bottom-color:var(--ikincil-metin)}',
    ':root[data-pp] .avatar.sicak{background:var(--ikincil);color:var(--ikincil-yazi)}',
    ':root[data-pp] [style*="background: var(--kirmizi)"],:root[data-pp] [style*="var(--avatar-ust),var(--kirmizi)"]{background:var(--ikincil)!important;color:var(--ikincil-yazi)!important}',
    ':root[data-pp] :focus-visible{outline-color:var(--ikincil-metin)}',
    ':root[data-pp] .dg.birincil{background:var(--kirmizi);color:var(--cta-yazi)}',
    ':root[data-pp] .sayac,:root[data-pp] .sekme .rozet{background:var(--kirmizi);color:var(--cta-yazi)}',  # rakamlı rozet metin taşır: CTA rengi (P4 #FF0033 + beyaz 3,96 → #E0002E 4,99)
    ':root[data-pp] .okunmadi{background:var(--vurgu);box-shadow:none}',
])
# PPB /app: Claude iPhone davranışı + Recla Beyni rolleri · kullanıcı balonu açık hap · gönder = #FF0033 ailesinden CTA yuvarlağı (yalnız ikon)
#   · onay kapısı = turuncu sinaps çizgisi · MONEY IN = kesik ödül yolu (gerçek para olayı 0 → ışık yanmaz, yalnız çizgi)
APP_PPB = '\n'.join([
    ':root[data-pp="ppb"] .m.s .balon{background:var(--balon);color:var(--etiket);box-shadow:none}',
    ':root[data-pp="ppb"] .gonder,:root[data-pp="ppb"] .gonder2{background:var(--kirmizi);border-color:var(--kirmizi);color:var(--cta-yazi)}',
    ':root[data-pp="ppb"] .taslak,:root[data-pp="ppb"] .eylem-kart{box-shadow:inset 3px 0 0 var(--pb-kapi)}',
    ':root[data-pp="ppb"] .para{outline:1.5px dashed var(--yesil);outline-offset:-1.5px}',
])

# ?palet=p1&tema=koyu → data-pp + data-theme; /app P0 = mevcut /app paleti (#-mevcut işareti)
def anahtar(app):
    js = ('(function(){try{var q=new URLSearchParams(location.search),p=(q.get("palet")||"").toLowerCase(),t=(q.get("tema")||"").toLowerCase();'
          'if(/^p[0-4]$/.test(p)){var d=document.documentElement;d.setAttribute("data-pp",p);'
          'd.setAttribute("data-theme",t==="koyu"||t==="dark"?"dark":t==="acik"||t==="light"?"light":(matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light"));')
    if app:
        js += ('var h=location.hash.slice(1).split("-").filter(function(x){return x&&x!=="mevcut"&&x!=="ff"});h.push(p==="p0"?"mevcut":"ff");'
               'history.replaceState(null,"",location.pathname+location.search+"#"+h.join("-"));')
    js += '}}catch(e){}})();'
    return '<script>' + js + '</script>'

PPV_BEYIN = {'vurgu': '#34C759', 'pp-isaret': '#34C759', 'vurgu-metin': '#1FA84A'}  # S16-3: beyin.js yeşili · koyu yeşili (birebir)


def css(app):
    bloklar = []
    for pid in SIRA:
        pal = P[pid]
        for t in ('acik', 'koyu'):
            f = app_css if app else site_css
            if app and pid == 'p0':  # /app mevcut paleti taban dosyada; yalnız ikincil + CTA jetonları eklenir
                c = pal[t]; a = c['app']
                sec = f':root[data-pp="p0"]' + ('' if t == 'acik' else '[data-theme="dark"]')
                bloklar.append(_onemli(sec + '{' + f'--kirmizi:{a["cta"]};--cta-yazi:{a["ctay"]};--vurgu:{a["v"]};--avatar-ust:{c["ik"]};--kirmizi-metin:{c["ikm"]};--kirmizi-ton:{rgba(c["ink"], ".08")};--ikincil:{c["ik"]};--ikincil-yazi:{c["iky"]};--ikincil-metin:{c["ikm"]}' + '}'))
            else:
                bloklar.append(f(pid, t, pal[t]))
            # S16-3 (1 Eki · kural 7 · liste35 S16-3): PPB açık temada vurgunun İKİNCİ hâli beyin.js renkleriyle (#34C759 işaret/vurgu · #1FA84A
            #   vurgu metni); varsayılan türetilmiş koyu ton [TÜRETİLDİ, yalnız AA]. Kural açık kuraldan hemen sonra, koyu kurallardan ÖNCE basılır:
            #   eşit özgüllükte koyu kurallar sonra geldiği için koyu tema hiç değişmez. Anahtar: ?ppv=beyin · rc-ppv · şerit Aa › PPB vurgusu.
            # F3 05:3x düzeltme (şef [fc9292] 2 Eki): vurgu artık Recla Beyni'nin kendi --vurgu'su; yeşil ikinci hâl (#34C759 işaret · kaynaksız #1FA84A) kalktı
    # ONARIM 2 · S5 CLS (/app Lighthouse 3 tekrarın 1'inde 0,2044): gövdenin varsayılan 8 px kenar boşluğu şerit yer tutucusuyla çöküyor,
    #   şerit gövdeyi esnek kutu yapınca 8 px geri açılıyordu (bütün gövde kayıyordu) → /app gövdesi baştan esnek sütun (baş bloğunda, ilk
    #   boyamadan önce; kenar boşluğu çökmez). Kenar boşluğu 8 px kalır: .bb-app bandı bunu -8 px ile karşılıyor.
    # B42 (birleştirici 2 Eki): işaret öneki '/* ── PALET PROTOTİPİ' kalır (kur_ppb.PALET_BAS · kur_tek_app · gizlilik.ISARET bulur); iç fiş/sürüm notu yayında 0
    return ('\n/* ── PALET PROTOTİPİ · data-pp ile etkin (varsayılan ppb) ── */\n'
            + '\n'.join(bloklar) + '\n' + (APP_DISIPLIN + '\n' + APP_PPB + '\nhtml body{display:flex;flex-direction:column}' if app else SITE_DISIPLIN) + '\n')

def bas(yol, app):
    s = yol.read_text()
    assert 'PALET PROTOTİPİ' not in s, f'{yol} zaten basılı'
    i = s.index('</style>'); s = s[:i] + css(app) + s[i:]
    j = s.index('<style>') if app else s.index('<style>')
    s = s[:j] + anahtar(app) + s[j:]
    yol.write_text(s)

# AA tablosu: her metin/düğme çifti (4,5 metin · 3,0 metin dışı işaret/ikon/UI) · düşen çift ya onarılır ya GEREKCE'de yazılı
def karisim(h, a, arka):  # yarı saydam mürekkebin zemin üstündeki görünen rengi (tuval noktası)
    f, b = rgb(h), rgb(arka); return '#%02X%02X%02X' % tuple(round(a * x + (1 - a) * y) for x, y in zip(f, b))

GEREKCE = {
    ('ppb', 'acik', 'işaret (başlık üçgeni) / zemin'): 'F3 05:3x düzeltme (vurgu Recla Beyni --vurgu #C85A3A, @eeab1bc3): başlık üçgeni logo (WCAG 1.4.11 logo muafiyeti); yanında "Recla" yazısı #0B0B0B',
    ('ppb', 'acik', 'işaret / kart'): 'F3 05:3x düzeltme (vurgu Recla Beyni --vurgu #C85A3A, @eeab1bc3): işaret grafik; anlamı yanındaki metinle verilir (renk tek taşıyıcı değil, WCAG 1.4.1)',
    ('ppb', 'acik', '/app CTA kenarı / zemin'): 'F3 05:3x düzeltme (vurgu Recla Beyni --vurgu #C85A3A, @eeab1bc3): CTA dolgusu #A03F24 (Recla Beyni --vurgu-metin); düğmeyi beyaz yazı/ikon ayırt ettirir (6,50:1, ölçüldü); yazı/ikonlu düğmede dolgu kenarı şartı aranmaz',
    ('ppb', 'acik', '/app CTA kenarı / kart'): 'F3 05:3x düzeltme (vurgu Recla Beyni --vurgu #C85A3A, @eeab1bc3): CTA dolgusu #A03F24 (Recla Beyni --vurgu-metin); düğmeyi beyaz yazı/ikon ayırt ettirir (6,50:1, ölçüldü); yazı/ikonlu düğmede dolgu kenarı şartı aranmaz',
    ('ppb', 'acik', '/app nokta / zemin'): 'F3 05:3x düzeltme (vurgu Recla Beyni --vurgu #C85A3A, @eeab1bc3): /app nokta (okunmadı · seni bekliyor) grafik; aynı durum satırda metin ya da sayıyla yazılı (renk tek taşıyıcı değil)',
    ('ppb', 'acik', '/app nokta / kart'): 'F3 05:3x düzeltme (vurgu Recla Beyni --vurgu #C85A3A, @eeab1bc3): /app nokta grafik; aynı durum satırda metin ya da sayıyla yazılı',
    ('ppb', 'acik', '/app nokta / kart2'): 'F3 05:3x düzeltme (vurgu Recla Beyni --vurgu #C85A3A, @eeab1bc3): /app nokta grafik; aynı durum satırda metin ya da sayıyla yazılı',
    ('ppb', 'acik', 'pil (logo) / zemin'): 'yalnız logo ve pil göz (marka öğesi, WCAG 1.4.11 logo muafiyeti); metin ya da işaret olarak kullanılmaz',
    ('ppb', 'acik', 'iOS anahtarı açık / kart'): 'Claude iPhone birebir (#34C759, kullanıcı S3); durum topuzun konumuyla da okunur, renk tek taşıyıcı değil (WCAG 1.4.1)',
    # S16-3: ikinci hâl bilerek beyin.js renkleri (kural 7: türetme kullanıcının açık sözünü ezmez, ikisi de anahtarda); AA geçen hâl varsayılan
    **{('ppb', 'acik', 'PPB vurgu ikinci hâl (beyin.js) · ' + ad): 'S16-3 ikinci hâl: Recla Beyni paletinin kendi rengi birebir (beyin.js); açık zeminde AA altında kaldığı için varsayılan hâl aynı ailenin koyu tonu [TÜRETİLDİ] (#1F9D45 · #1F7A3A, AA geçer); bu hâl yalnız şeritte Aa › PPB vurgusu ya da ?ppv=beyin ile seçilir'
       for ad in ('işaret / zemin', 'vurgu metni / zemin', 'vurgu metni / kart', 'CTA yazısı / vurgu')},
    # ONARIM 2 (S5 raporu): bandın yeşil ışıkları açık zeminde 2,11 (PB v2 SONUC:63 "grafik kontrastı 2,1"; 28 Eyl'den beri açık, raporda yoktu)
    ('ppb', 'acik', 'Recla Beyni yeşil ışığı (bant, grafik) / zemin'): 'yalnız grafik ışık; aynı bilgi bant durum satırında metin olarak yazılı (son yazım saati, 7 gün kayıt sayısı) ve nokta sayısıyla da okunur (WCAG 1.4.11 metinle taşınan bilgi); marka yeşili değişmedi, koyu temada 8,23',
}


def _ciftler_ppb(t, c):
    a = c['app']
    k = [('metin / zemin', c['ink'], c['z'], 4.5), ('metin / kart', c['ink'], c['kart'], 4.5), ('metin / çip', c['ink'], c['cip'], 4.5),
         ('metin / çip2', c['ink'], c['cip2'], 4.5), ('metin / çekmece', c['ink'], c['cek'], 4.5),
         ('soluk / zemin', c['soluk'], c['z'], 4.5), ('soluk / kart', c['soluk'], c['kart'], 4.5), ('soluk / çip', c['soluk'], c['cip'], 4.5),
         ('soluk / çip2', c['soluk'], c['cip2'], 4.5), ('soluk / çekmece', c['soluk'], c['cek'], 4.5),
         ('hap yazısı / hap', c['iky'], c['ik'], 4.5), ('CTA yazısı / CTA (ana düğme = mürekkep hap) · site', c['iky'], c['ik'], 4.5), ('kod / kod zemini', c['kod'], c['cip'], 4.5),
         ('vurgu metni / zemin', c['vm'], c['z'], 4.5), ('vurgu metni / kart', c['vm'], c['kart'], 4.5),
         ('işaret (başlık üçgeni) / zemin', c['v'], c['z'], 3.0), ('işaret / kart', c['v'], c['kart'], 3.0),
         ('gönder oku / ana düğme (ikon)', c['iky'], c['ik'], 3.0),
         ('onay kapısı çizgisi / kart', c['kapi'], c['kart'], 3.0), ('canlı (iyi) metin / zemin', c['iyi'], c['z'], 4.5), ('canlı / kart', c['iyi'], c['kart'], 4.5),
         ('bekle / zemin', c['bekle'], c['z'], 4.5), ('kötü / zemin', c['kotu'], c['z'], 4.5),
         ('tuval noktası (1 nokta = 1 kayıt) / zemin', karisim('#0B0B0B' if t == 'acik' else '#F6F4EF', .44 if t == 'acik' else .36, c['z']), c['z'], 3.0),
         ('pil (logo) / zemin', c['pil'], c['z'], 3.0), ('iOS anahtarı açık / kart', c['anahtar'], c['kart'], 3.0),
         ('Recla Beyni yeşil ışığı (bant, grafik) / zemin', '#34C759', c['z'], 3.0),
         ('metin / yasal kutu', c['ink'], c['ykutu'], 4.5), ('soluk / yasal kutu', c['soluk'], c['ykutu'], 4.5), ('vurgu metni / yasal kutu', c['vm'], c['ykutu'], 4.5)]
    ap = [('/app metin / zemin', a['etiket'], a['bg'], 4.5), ('/app metin / kart', a['etiket'], a['kart'], 4.5), ('/app metin / kart2', a['etiket'], a['kart2'], 4.5),
          ('/app metin / kullanıcı balonu', a['etiket'], a['balon'], 4.5), ('/app ikincil metin / zemin', a['etiket2'], a['bg'], 4.5),
          ('/app ikincil metin / kart', a['etiket2'], a['kart'], 4.5), ('/app ikincil metin / kart2', a['etiket2'], a['kart2'], 4.5),
          ('/app ikincil metin / balon', a['etiket2'], a['balon'], 4.5), ('/app hap yazısı / ikincil hap', a['iky'], a['ik'], 4.5),
          ('/app CTA yazısı / CTA (tek CTA · rakamlı rozet · gönder)', a['ctay'], a['kirmizi'], 4.5), ('/app CTA kenarı / zemin', a['kirmizi'], a['bg'], 3.0),
          ('/app CTA kenarı / kart', a['kirmizi'], a['kart'], 3.0),
          ('/app nokta / zemin', a['v'], a['bg'], 3.0), ('/app nokta / kart', a['v'], a['kart'], 3.0), ('/app nokta / kart2', a['v'], a['kart2'], 3.0),
          ('/app kırmızı metin / zemin', a['km'], a['bg'], 4.5), ('/app kırmızı metin / kart', a['km'], a['kart'], 4.5), ('/app kırmızı metin / kart2', a['km'], a['kart2'], 4.5),
          ('/app yeşil (canlı · ödül yolu) / kart', a['yesil'], a['kart'], 3.0), ('/app onay kapısı çizgisi / kart', a['kapi'], a['kart'], 3.0)]
    # S11-2: aynı yüzeyde iç anahtar "Mevcut /app" (kırmızı ailesi APP_MEVCUT)
    m, mv = APP_MEVCUT[t], '/app · Mevcut /app anahtarı: '
    ap += [(mv + 'CTA yazısı / CTA (tek CTA · rakamlı rozet · gönder)', m['ctay'], m['cta'], 4.5), (mv + 'CTA kenarı / zemin', m['cta'], a['bg'], 3.0),
           (mv + 'CTA kenarı / kart', m['cta'], a['kart'], 3.0), (mv + 'nokta / zemin', m['v'], a['bg'], 3.0), (mv + 'nokta / kart', m['v'], a['kart'], 3.0),
           (mv + 'nokta / kart2', m['v'], a['kart2'], 3.0), (mv + 'kırmızı metin / zemin', m['km'], a['bg'], 4.5), (mv + 'kırmızı metin / kart', m['km'], a['kart'], 4.5),
           (mv + 'kırmızı metin / kart2', m['km'], a['kart2'], 4.5), (mv + 'kırmızı metin / kırmızı ton', m['km'], m['kton'], 4.5)]
    return [('site',) + x for x in k] + [('app',) + x for x in ap]


# S16-1 (1 Eki): Recla Beyni TUVAL yazıları (fillText; DOM taramasına görünmez, ölçüm tools/kur/tek_tuval_aa.mjs). Renk kuralları betiklerle aynı:
#   tools/kur/beyin_katman.src.js (bant: yesilYazi · odulRenk · SOLUK) ve beyin/beyin.js (yesilYazi · odulYazi_ · kapı alt yazısı ink .62).
#   Saydam renk zemine karıştırılıp hex yazılır (tablo oranı yeniden hesaplanabilsin).
def _karis(rgb, a, arka):
    z = [int(arka[i:i + 2], 16) for i in (1, 3, 5)]
    return '#' + ''.join('%02X' % round(rgb[i] * a + z[i] * (1 - a)) for i in range(3))
def _tuval(pid, t, c):
    z, acik = c['z'], t == 'acik'
    yesil = '#1F7A3A' if acik else '#34C759'
    soluk_bant = ('#5B564F' if pid == 'ppb' else '#6E6D68') if acik else '#A9A69C'  # C2 denetçisi (2 Eki): Recla Beyni --soluk / --sahne-soluk (@eeab1bc3); #6C6B66 · #B9B6AC kaynaksızdı
    ink = (11, 11, 11) if acik else (246, 244, 239)
    return [('tuval',) + x for x in [
        ('Recla Beyni tuval · "MONEY IN · N" / "ÖDÜL · MONEY IN · N" ödül var · "● canlı" / zemin', yesil, z, 4.5),
        ('Recla Beyni tuval · bant "MONEY IN · 0" (ödülsüz) / zemin', soluk_bant if acik else _karis((52, 199, 89), .85, z), z, 4.5),
        ('Recla Beyni tuval · /beyin "ÖDÜL · MONEY IN · 0" (ödülsüz) / zemin', _karis(ink, .66, z) if acik else _karis((52, 199, 89), .8, z), z, 4.5),
        ('Recla Beyni tuval · /beyin kapı alt yazısı "sen onaylamadan gitmez" / zemin', _karis(ink, .62, z), z, 4.5),
        ('Recla Beyni tuval · bant soluk yazı (kapı alt yazısı · küme adları · saat) / zemin', soluk_bant, z, 4.5)]]


def _ppv(pid, t, c):  # S16-3: PPB açık · ikinci hâl (beyin.js renkleri) AA oranları; düşenler GEREKCE'de (bilerek ikinci hâl, varsayılan AA geçer)
    return []  # F3 05:3x: ikinci hâl kalktı (yukarıdaki css() notu)
    v, vm = PPV_BEYIN['vurgu'], PPV_BEYIN['vurgu-metin']
    return [('site', 'PPB vurgu ikinci hâl (beyin.js) · işaret / zemin', v, c['z'], 3.0), ('site', 'PPB vurgu ikinci hâl (beyin.js) · vurgu metni / zemin', vm, c['z'], 4.5),
            ('site', 'PPB vurgu ikinci hâl (beyin.js) · vurgu metni / kart', vm, c['kart'], 4.5), ('site', 'PPB vurgu ikinci hâl (beyin.js) · CTA yazısı / vurgu', c['ctay'], v, 4.5)]


def aa():
    sat = []
    for pid in SIRA:
        pal = P[pid]
        for t in ('acik', 'koyu'):
            c = pal[t]
            if pid == 'ppb':
                ciftler = _ciftler_ppb(t, c)
            else:
                ciftler = [('site',) + x for x in [
                    ('metin / zemin (60)', c['ink'], c['z'], 4.5), ('soluk metin / zemin', c['soluk'], c['z'], 4.5),
                    ('metin / kart (30)', c['ink'], c['kart'], 4.5), ('soluk metin / kart', c['soluk'], c['kart'], 4.5),
                    ('metin / çip (30)', c['ink'], c['cip'], 4.5), ('ikincil hap yazısı / ikincil (30)', c['iky'], c['ik'], 4.5),
                    ('ikincil metin / zemin', c['ikm'], c['z'], 4.5), ('CTA yazısı / CTA (ana düğme = mürekkep hap) · site', c['iky'], c['ik'], 4.5),
                    ('nokta (10) / zemin · işaret', c['v'], c['z'], 3.0), ('gönder oku / ana düğme (ikon)', c['iky'], c['ik'], 3.0),
                    ('metin / yasal kutu', c['ink'], _kutu(pid, t, c), 4.5), ('soluk metin / yasal kutu', c['soluk'], _kutu(pid, t, c), 4.5)]]
                ap = c.get('app', {})
                ciftler.append(('app', '/app CTA yazısı / CTA · rakamlı rozet', ap.get('ctay', c['ctay']), ap.get('cta', c['cta']), 4.5))
            ciftler += _tuval(pid, t, c)
            ciftler += _ppv(pid, t, c)
            for yuzey, ad, on, arka, esik in ciftler:
                k = kontrast(on, arka); g = k >= esik
                sat.append(dict(palet=pid, tema=t, yuzey=yuzey, cift=ad, on=on, arka=arka, oran=k, esik=esik, gecti=g,
                                gerekce=None if g else GEREKCE.get((pid, t, ad))))
    return sat

if __name__ == '__main__':
    app_kaynak = pathlib.Path(sys.argv[1])
    bas(K22.yol(K, 'index.html'), False)
    (K / 'palet').mkdir(exist_ok=True)
    (K / 'palet/app.html').write_text(app_kaynak.read_text()); bas(K / 'palet/app.html', True)
    (K / 'palet/paletler.json').write_text(json.dumps({'paletler': P, 'aa': aa()}, ensure_ascii=False, indent=1))
    g = aa(); print('tamam · AA', sum(x['gecti'] for x in g), '/', len(g), '· düşen:', [(x['palet'], x['tema'], x['cift'], x['oran']) for x in g if not x['gecti']])
