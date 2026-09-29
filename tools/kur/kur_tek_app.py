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
    assert set(d) == {'BAS', 'BC', 'AKIS', 'BITIR'}, sorted(d)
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
        '    <div className="cm-ust"><span className="cm-marka">' + UCGEN_YATAY + 'Recla</span>\n      ' + ARA + '</div>\n    <div className="cm-is">')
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
        'ekle: () => tabakaAc(h`<${EkleTabaka}/>`, "Ekle"), sistemsec: () => tabakaAc(h`<${SistemTabaka}/>`, "Sistem seç"), baglam: () => tabakaAc(h`<${BaglamTabaka}/>`, "Bağlam ekle"),')
    y.r('${Kz && h`<${Kz} key=${karsilama} bitir=${karsilama === "b" ? bBitir : cBitir} kapat=${isler.length ? () => setKarsilama(null) : null}/>`}',
        '${Kz && h`<${Kz} key=${karsilama + kzAdim} adim0=${kzAdim} bitir=${karsilama === "b" ? bBitir : cBitir} kapat=${isler.length ? () => setKarsilama(null) : null} bGec=${() => { setKzAdim(0); setKarsilama("b"); }} cGec=${() => { setKzAdim(0); setKarsilama("c"); }}/>`}')
    # yan not ve Daha alt yazısı: tek prototip
    y.r('<span>Prototip 4 · Prototip 3 tabanı. Akışı ve rengi seç; telefondan açınca tam ekran çalışır.</span>',
        '<span>Tek prototip · /app\'in kendisi. Senaryo (A · B · C) ve renk burada ve üst şeritte; telefonda tam ekran.</span>')
    y.r('<li>Sol üstteki ≡ → en üstte iş seçici. Sol alttaki profil de aynı listeyi açar.</li>',
        '<li>Sol üstteki ≡ → en üstte Recla, altında iş seçici. Sol alttaki profil de aynı listeyi açar.</li>')
    y.r('<span>Recla · Prototip 4 · olgular kayıttan, adaylar örnek</span>', '<span>Recla · tek prototip · olgular kayıttan, adaylar örnek</span>')
    return y.s


def kur(kampus):
    simdi = (K / 'app/index.html').read_text()
    taban = git_dosya(TABAN, 'app/index.html')
    assert simdi.count(KOK_DIV) == 1 and taban.count(KOK_DIV) == 1
    bas = simdi[:simdi.index(KOK_DIV)]
    bas = re.sub(r'<style id="' + CSS_ID + r'">.*?</style>\n?', '', bas, flags=re.S)
    bas = bas.replace('<title>Recla Prototip 4</title>', '<title>Recla · tek prototip</title>')
    assert bas.count('<title>Recla · tek prototip</title>') == 1
    govde = govde_yamala(taban[taban.index(KOK_DIV):], parcalar(), kampus)
    css = (K / 'tools/kur/tek_app.src.css').read_text()
    (K / 'app/index.html').write_text(bas + '<style id="' + CSS_ID + '">\n' + css + '</style>\n' + govde)


# ── Gezin haritası (/prototip/serit.js): /app A·B·C ekranları, kullanıcının adlarıyla ──
APP_HARITA = [
    ('A · İşi var: CryptoHighway (Satoshi\'s Keyboard içinde proje) · Recla · Bekirzade · SusuTown', None),
    ('B · Hiçbir şeyi olmayan yeni üye', [('Giriş', 'b'), ('Karşılama · 3 adım', 'b-karsilama'), ('3 iş fikri', 'b-fikir'), ('İş kuruluyor', 'b-kuruluyor')]),
    ('C · Hazır işini bağlayan üye', [('Giriş', 'c'), ('İşini bağla', 'c-karsilama'), ('Tarama · gerçek/örnek', 'c-tarama'), ('İşini böyle anladım', 'c-anladim'), ('İlk 3 taslak', 'c-taslaklar')]),
]


def serit(surum=None):
    yapi = K / 'prototip/serit.js'
    v = json.loads(VERI.search(yapi.read_text()).group(1))
    a = [list(x) for x in v['harita']['app'][0][1]]
    a = [x for x in a if x[1] != 'a-sohbetler']
    i = next(j for j, x in enumerate(a) if x[1] == 'a-konusma')
    if not any(x[1] == 'a-aktifisler' for x in a): a.insert(i + 1, ['Aktif İşler', 'a-aktifisler'])
    if not any(x[1] == 'a-sistemsec' for x in a):
        j = next(j for j, x in enumerate(a) if x[1] == 'a-ekle'); a[j:j] = [['Sistem seç', 'a-sistemsec'], ['Bağlam ekle', 'a-baglam']]
    v['harita']['app'] = [[APP_HARITA[0][0], a]] + [[g, [list(x) for x in e]] for g, e in APP_HARITA[1:]]
    v['surum']['kaynak']['app'] = 'TEK /app (P4 v2 + A·B·C + PB v2 yazma kutusu · ADIM 3)'
    if surum: v['surum']['sha'], v['surum']['saat'] = surum
    t = (K / 'tools/kur/serit.src.js').read_text(); assert t.count('__VERI__') == 1
    yapi.write_text(t.replace('__VERI__', json.dumps(v, ensure_ascii=False, separators=(',', ':'))))
    return v


# ── statik sınama: basılı /app'te olması ve olmaması gerekenler ──
def sina():
    s = (K / 'app/index.html').read_text()
    g = s[s.index(KOK_DIV):]
    bulgu = []
    def say(ad, kosul): bulgu.append((ad, bool(kosul)))
    ESKI_AD = 'Rea' + 'der Cla' + 'ude'  # isim göçü kapısı: araç eski adı birleşik yazmaz
    say('robotun eski adı 0', ESKI_AD not in s)
    say('"seçim senin" 0', 'seçim senin' not in s)
    say('"bu prototipte kapalı" 0', 'bu prototipte kapalı' not in s)
    say('ayrı "sk" işi 0 (Satoshi\'s Keyboard CH içinde)', not re.search(r'^  sk: \{ad: "Satoshi', g, re.M))
    say('varsayılan etiket: Aktif İşler · İşler · Yeni iş', 'const ETIKET_SEN = {ad: "Senin adların", aktif: "Aktif İşler", ciktilar: "İşler", yeni: "Yeni iş"};' in g)
    say('sabit "Sohbetler" metni 0 (yalnız ETIKET)', not re.search(r'[">]Sohbetler["<]', g))
    say('"Çıktılar" / "Şu an çalışılanlar" yalnız ETIKET_DERS satırında', all('const ETIKET_DERS' in ln for ln in g.splitlines() if 'Şu an çalışılanlar' in ln or 'Çıktılar' in ln))
    say('menü üstünde Recla + yatay üçgen', 'className="cm-marka">' + UCGEN_YATAY + 'Recla</span>' in g)
    say('sistem hapı + kaynak izi + bağlam ekle', all(x in g for x in ('<${SistemHap}/>', '<${KaynakIz}/>', 'function BaglamTabaka')))
    say('"Daha agresif" 1 düğme', g.count('/>Daha agresif</button>') == 1)
    say('B: 7 fikir + 2-6 hafta', g.count('{id: "f') == 7 and '2-6 hafta' in g)
    say('C: gerçek/örnek etiketi', '"gerçek": "olcu"' in g and '"örnek": "ornek-e"' in g)
    say('#FF0033 vurgu var', '#FF0033' in s)
    say('ilk ekran süzülme sonlu', '.karsila img{animation-iteration-count:2}' in s)
    say('tek-app CSS bir kez', s.count('<style id="' + CSS_ID + '">') == 1)
    k = sum(1 for _, ok in bulgu if ok)
    for ad, ok in bulgu: print(('✓ ' if ok else '✗ ') + ad)
    print(f'sına: {k}/{len(bulgu)}')
    return k == len(bulgu)


if __name__ == '__main__':
    a = sys.argv[1:]
    if '--sina' in a and len(a) == 1: sys.exit(0 if sina() else 1)
    surum = (a[a.index('--surum') + 1], a[a.index('--surum') + 2]) if '--surum' in a else None
    kampus = json.loads((K / 'tools/kur/pb2-kampus.json').read_text())
    kur(kampus)
    v = serit(surum)
    ok = sina()
    print('tamam · /app', len((K / 'app/index.html').read_text()), 'bayt · harita /app', sum(len(g[1]) for g in v['harita']['app']), 'ekran · sürüm', v['surum']['sha'], v['surum']['saat'])
    sys.exit(0 if ok else 1)
