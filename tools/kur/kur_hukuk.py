#!/usr/bin/env python3
"""kur_hukuk.py · hukuk sayfalarının veri işleyen bölümlerini TEK veri dosyasından basar.

Neden (O25 · Bilinc/orkestra/28-OLAY-DEFTERI.md:33, 27 Eyl): /kvkk canlı metni teşhis formunu anmıyordu,
Gemini listede yoktu, Supabase ve n8n konumları yanlıştı. Kök neden: hukuk sayfası sistem değişince
güncellenmiyordu, tek kaynak yoktu. Artık kaynak `tools/kur/isleyenler.json`; sayfadaki işaretli bölge
elle yazılmaz.

Basılan üç bölge (HTML yorumlarıyla işaretli, yorumlar görünür metne girmez):
  kvkk.html     <!-- kur_hukuk:teshis -->      teşhis formu + teşhis kutusu: alan ve zincir
  kvkk.html     <!-- kur_hukuk:isleyenler -->  §3 işleyen tablosu satırları
  gizlilik.html <!-- kur_hukuk:gizlilik -->    paylaşım listesi

Kullanım:
  python3 tools/kur/kur_hukuk.py              # basar (yalnız işaretli bölgeler değişir)
  python3 tools/kur/kur_hukuk.py --denetle    # yazmaz; sayfa ≠ veri ise çıkış 1 ve farkı söyler
  python3 tools/kur/kur_hukuk.py --sina       # kırmızı/yeşil örnekler (bellekte; dosya yazmaz)
"""
import html
import json
import re
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent)); import ka22_yol as K22   # KA22: işaretli bölgeler arşiv sayfasında (old/); canlı kvkk/gizlilik main hukuk metni

KOK = Path(__file__).resolve().parents[2]
VERI = KOK / 'tools' / 'kur' / 'isleyenler.json'
BILINMIYOR = '████'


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
    # Türkçe: İ → i, I → ı (str.lower() 'İ'yi 'i̇' yapar).
    s = str(s)
    return ({'İ': 'i', 'I': 'ı'}.get(s[:1]) or s[:1].lower()) + s[1:]


def bas_gizlilik(d, girinti='    '):
    return '\n'.join(
        f"{girinti}<li><b>{e(i['kisa'])}</b> ({e(ilk_kucuk(i['amac']))}, {e(i['konum'])})</li>"
        for i in d['isleyenler'])


def bas_teshis(d, girinti='  '):
    f, k = d['teshis']['form'], d['teshis']['kutu']
    alan = lambda xs: ', '.join(e(x) for x in xs)
    satir = [
        f'<h3 id="teshis">1.5. Teşhis Formu ve Teşhis Kutusu</h3>',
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


def yeni_metin(sayfa_adi, metin, d):
    for ad, fn in BOLGE[sayfa_adi]:
        k = bolge_kalip(ad)
        bul = k.findall(metin)
        if len(bul) != 1:
            raise SystemExit(f'{sayfa_adi}: kur_hukuk:{ad} bölgesi {len(bul)} kez bulundu (1 olmalı)')
        metin = k.sub(lambda m: m.group(1) + fn(d) + '\n' + m.group(3).lstrip('\n'), metin)
    return metin


def sayfalar(kok=KOK):
    return {s: K22.yol(Path(kok), s).read_text(encoding='utf-8') for s in BOLGE}


def denetle(metinler=None, d=None):
    """Yan etkisiz: {sayfa: metin} üzerinde çalışır, diske dokunmaz."""
    d = d or veri_oku()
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
    return sorun


def bas(kok=KOK, d=None):
    d = d or veri_oku()
    for s, eski in sayfalar(kok).items():
        yeni = yeni_metin(s, eski, d)
        if yeni != eski:
            K22.yol(Path(kok), s).write_text(yeni, encoding='utf-8')
            print(f'basıldı: {s}')
        else:
            print(f'aynı: {s}')


def sina():
    """Kırmızı/yeşil örnekler bellekte: geçici dosya yok, depoya yazma yok."""
    import copy
    d = veri_oku()
    m = sayfalar()
    sonuc = [('yeşil: depo kopyası veriyle aynı', denetle(m, d) == [])]
    d2 = copy.deepcopy(d)
    d2['isleyenler'] = [i for i in d2['isleyenler'] if i['kimlik'] != 'gemini']
    d2['teshis']['kutu']['zincir'] = ['vercel', 'aws-n8n']
    sonuc.append(('kırmızı: veriden Gemini düşerse sayfa farklı', denetle(m, d2) != []))
    m2 = dict(m, **{'kvkk.html': m['kvkk.html'].replace('eu-west-1 / İrlanda', 'Global')})
    sonuc.append(('kırmızı: tablo elle düzenlenirse yakalanır', denetle(m2, d) != []))
    m3 = dict(m, **{'gizlilik.html': m['gizlilik.html'].replace('<!-- /kur_hukuk:gizlilik -->', '')})
    sonuc.append(('kırmızı: işaret silinirse yakalanır', any('gizlilik' in x for x in denetle(m3, d))))
    m4 = {s: yeni_metin(s, t, d) for s, t in m2.items()}
    sonuc.append(('yeşil: elle bozulan sayfa basımla düzelir', denetle(m4, d) == []))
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
