#!/usr/bin/env python3
"""/app işletme verisi (assets/app-isletme.json) üreticisi · TEK PLAN m2 :2019 · D5 §1 E5 E7 E8 E11 · ilk işletme CryptoHighway.

Neden: /app'te kullanıcının kendi işletmesi (CryptoHighway, Fetih4 kendi-işi kanıtı) için Aktif İşler · Öncesi/Sonrası · Raporlar
· abonelik durumu gerçek ölçümden dolsun. Ölçüm Recla'nın günlük ölçeriyle (Robotlar/olcum/ch_gunluk, her gün 09:00) zaten diskte;
Supabase'e yazma yok (göç 0): bu betik ölçüm dosyalarından gösterim dosyası basar, kabuk girişli ve işletme adı eşleşince okur.

Kural: uydurma 0. Değer ölçüm dosyasında yoksa '████' + sebep yazılır, 0 yazılmaz. Dosya kamuya açık (/assets): yalnız herkese açık
uçların (sağlık · hesap sayısı · App Store) sonucu ve Recla'nın kendi iş durumu girer; anahtar adı, sunucu yolu, iç oturum adı girmez.

  python3 tools/kur/app_isletme.py --ch <Bilinc/isortaklari/cryptohighway> --uygula   dosyayı basar (yalnız değişirse yazar)
  python3 tools/kur/app_isletme.py --ch <...> --sina                                  basılı dosya bugünkü ölçümle aynı mı + yasak söz 0
"""
import json
import pathlib
import re
import subprocess
import sys

KOK = pathlib.Path(__file__).resolve().parents[2]
CIKTI = KOK / 'assets' / 'app-isletme.json'
AY = ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara']
KARA = '████'
# kamuya açık dosyada geçmeyecek iç sözler (anahtar adı · iç uç · iç oturum · iç klasör · kişisel)
YASAK = re.compile(r'X-Admin|admin/kpi|ustareader|thereader|Bilinc|Robotlar|@|ders', re.I)


def gun(t):
    """'2026-10-29T09:00:05+03:00' → '29 Eki' (kamuya açık dosyada saat yazılmaz: tools/kur/gizlilik.py 'gün ay saat')"""
    m = re.match(r'(\d{4})-(\d\d)-(\d\d)', t or '')
    return f'{int(m[3])} {AY[int(m[2]) - 1]}' if m else KARA


def gunAd(g):
    """'20261012' → '12 Eki'"""
    return f'{int(g[6:8])} {AY[int(g[4:6]) - 1]}'


def gunluk(ch):
    l = sorted(p for p in (ch / 'olcum-gunluk').glob('2026????.json'))
    if not l:
        sys.exit('ölçüm dosyası yok: ' + str(ch / 'olcum-gunluk'))
    return [(p.stem, json.loads(p.read_text())) for p in l]


def saglikHam(ch, g):
    """o günün sağlık ucu ham yanıtı (uc-ham/health-*.txt); sezon satırı buradan"""
    f = sorted((ch / 'olcum-gunluk' / g / 'uc-ham').glob('health-*.txt'))
    try:
        return json.loads(f[-1].read_text()) if f else {}
    except ValueError:
        return {}


def ilkGun(seri, kosul):
    """koşulun kesintisiz sağlandığı son dönemin ilk günü (sondan geriye); koşul None dönerse o gün ölçülmemiştir:
    dönemi ne uzatır ne keser (ör. 23 Eki sezon 'unknown')"""
    ilk = None
    for g, d in reversed(seri):
        k = kosul(g, d)
        if k is None:
            continue
        if not k:
            break
        ilk = g
    return ilk


def sezonVar(chKok, g, metin):
    """o gün sezon sorunu VE aynı sezon cümlesi mi (13-19 Eki sorun başka cümleydi: denetçi 30 Eki)"""
    x = saglikHam(chKok, g).get('season') or {}
    s = x.get('status')
    return None if s in (None, 'unknown') else (s == 'issues' and x.get('first') == metin)


def sezonSoz(t):
    """sağlık ucunun sezon satırı; ayraç em dash yerine orta nokta (/app görünen metninde em dash 0)"""
    return re.sub(r'\s*\u2014\s*', ' · ', str(t)).strip()


def pr10():
    """CH sitesinin SEO teknik paketi (PR #10, CryptoHighwayServer): GitHub'dan salt okur; gh yoksa ████"""
    try:
        r = subprocess.run(['gh', 'pr', 'view', '10', '-R', 'PCS-CryptoHighway/CryptoHighwayServer', '--json', 'state,createdAt,mergedAt'],
                           capture_output=True, text=True, timeout=30)
        return json.loads(r.stdout) if r.returncode == 0 else None
    except (OSError, ValueError, subprocess.TimeoutExpired):
        return None


def ch(chKok):
    seri = gunluk(chKok)
    sonG, son = seri[-1]
    ilkG, ilk = seri[0]
    zaman = gun(son.get('zaman'))
    sag = son.get('saglik') or {}
    hesap, on = son.get('hesap') or {}, son.get('on_kayit') or {}
    mg = son.get('magaza') or {}
    odeme = son.get('gercek_odeme') or {}
    odemeVar = isinstance(odeme.get('deger'), int)
    # gerçek ödeme yalnız iç teslimle dolar (ch_gunluk --teslim): sayı ölçülse de kamuya açık bu dosyaya yazılmaz
    odemeSoz = KARA + (' ölçüldü, iç kayıtta' if odemeVar else ' yönetici anahtarı kullanıcıda')
    # sağlık: bugünkü değer + kesintisiz 'degraded' döneminin başı + sezon satırı (ham uçtan)
    degIlk = ilkGun(seri, lambda g, d: (d.get('saglik') or {}).get('deger') == 'degraded')
    sezon = (saglikHam(chKok, sonG).get('season') or {})
    sezIlk = ilkGun(seri, lambda g, d: sezonVar(chKok, g, sezon.get('first')))
    # anılma: ölçerin yakalama yaptığı son gün (anilma dolu)
    anSon = [g for g, d in seri if d.get('anilma')]
    pr = pr10()

    def magazaSatir(k):
        x = mg.get(k) or {}
        return f"yorum {x.get('yorum', KARA)} · puan {x.get('puan_sayisi', KARA)}" + (f" · sürüm {x['surum']}" if x.get('surum') else '')

    isler = [
        {'ad': 'Günlük ölçüm: sağlık · hesap · ön kayıt · App Store', 'durum': 'in progress',
         'alt': f'her gün · son koşu {zaman}', 'kaynak': f'olcum-gunluk/{sonG}.json'},
        {'ad': 'Gerçek ödeme sayacı', 'durum': 'done' if odemeVar else 'blocked',
         'alt': (f'ölçüldü {zaman} · iç kayıtta' if odemeVar else 'yönetici anahtarı kullanıcıda'),
         'kaynak': 'olcum-sprint0-20261011/ONCE-SONRA.md:21'},
        {'ad': 'Yapay zekâ cevaplarında anılma ölçümü', 'durum': 'blocked',
         'alt': (f'son yakalama {gunAd(anSon[-1])}' if anSon else KARA + ' yakalama yok') + ' · sonrası yakalama yok',
         'kaynak': 'olcum-gunluk/KRONOLOJI.md'},
        {'ad': 'Site teknik paketi: kimlik · tek adres · yapay zekâ özeti', 'durum': ('done' if pr and pr.get('mergedAt') else 'in review'),
         'alt': (KARA + ' durum okunamadı' if not pr else ('birleşti ' + gunAd(pr['mergedAt'][:10].replace('-', '')) if pr.get('mergedAt')
                 else 'birleştirme sözü bekliyor · ' + gunAd(pr['createdAt'][:10].replace('-', '')) + "'den beri")),
         'kaynak': 'GitHub PR #10'},
        {'ad': 'Proje haritası', 'durum': 'done', 'alt': '3 Eki · depo ve ürün haritası', 'kaynak': 'HARITA.md:3'},
    ]
    # gerçek ödeme / gelir tabanı yalnız iç teslim kaydında (açık uç yok): kamuya açık dosyaya yazılmaz, sebebiyle karartılır
    once = {'bas': f'{gunAd(ilkG)} · başlangıç', 'satir': [
        ['gerçek ödeme', KARA + ' iç kayıtta, bu dosyaya yazılmaz'],
        ['ön kayıt', str((ilk.get('on_kayit') or {}).get('deger', KARA))],
        ['hesap', f"{(ilk.get('hesap') or {}).get('deger', KARA)} · erken ödül {(ilk.get('hesap') or {}).get('erken_odul', KARA)}"]],
        'kaynak': 'olcum-gunluk/' + ilkG + '.json'}
    sonra = {'bas': zaman, 'satir': [
        ['gerçek ödeme', odemeSoz],
        ['ön kayıt', str(on.get('deger', KARA))],
        ['hesap', f"{hesap.get('deger', KARA)} · erken ödül {hesap.get('erken_odul', KARA)}"],
        ['sağlık', str(sag.get('deger', KARA))]],
        'kaynak': f'olcum-gunluk/{sonG}.json'}
    analiz = [
        ['Hesap', f"{(ilk.get('hesap') or {}).get('deger', KARA)} → {hesap.get('deger', KARA)} ({gunAd(ilkG)} → {gunAd(sonG)}) · erken ödül {(ilk.get('hesap') or {}).get('erken_odul', KARA)} → {hesap.get('erken_odul', KARA)}"],
        ['Ön kayıt', f"{(ilk.get('on_kayit') or {}).get('deger', KARA)} → {on.get('deger', KARA)} · ödeme değil"],
        ['Gerçek ödeme', odemeSoz + ('' if odemeVar else '; kapalı uç 0 sayılmaz')],
        ['Sağlık', f"{sag.get('deger', KARA)}" + (f' · {gunAd(degIlk)}\'den beri' if degIlk and sag.get('deger') == 'degraded' else '')
         + (f" · sezon: {sezonSoz(sezon.get('first'))}" + (f' ({gunAd(sezIlk)}\'den beri)' if sezIlk else '') if sezon.get('status') == 'issues' and sezon.get('first') else '')],
    ]
    geri = [['App Store ABD', magazaSatir('us')], ['App Store Türkiye', magazaSatir('tr')]]
    aksiyon = [['Gerçek ödeme sayısı', 'Yönetici anahtarı Recla kasasına konunca sayaç kendisi dolar; anahtar insanda.']]
    if pr and not pr.get('mergedAt'):
        aksiyon.append(['Site teknik paketi', '"birleştir" sözüyle yayına çıkar.'])
    return {
        'anahtar': 'cryptohighway', 'eslesme': ['cryptohighway', 'cryptohighway.app'], 'ad': 'CryptoHighway',
        'abonelik': 'kendi işi · ödeme yok', 'olcum_zamani': zaman, 'olcum_gun': (son.get('zaman') or '')[:10],
        'isler': isler, 'once': once, 'sonra': sonra,
        'rapor': {'analiz': analiz, 'geri_bildirim': geri, 'aksiyon': aksiyon},
        'gun_sayisi': len(seri),
    }


def kamu(v):
    """'kaynak' alanları (iç yol · dosya:satır) yalnız bu betikte kalır; kamuya açık dosyaya girmez (tools/kur/gizlilik.py)"""
    if isinstance(v, dict):
        return {a: kamu(b) for a, b in v.items() if a != 'kaynak'}
    if isinstance(v, list):
        return [kamu(x) for x in v]
    return v


def bas(chKok):
    return kamu({'surum': 1, 'isletmeler': [ch(chKok)]})


def metin(v):
    return json.dumps(v, ensure_ascii=False, indent=1) + '\n'


def yasakBul(v):
    """görünür değerlerde iç söz (kaynak alanları dahil): kamuya açık dosya"""
    return sorted({m.group(0) for m in YASAK.finditer(json.dumps(v, ensure_ascii=False))})


def main(a):
    if '--ch' not in a:
        sys.exit(__doc__)
    v = bas(pathlib.Path(a[a.index('--ch') + 1]).expanduser().resolve())
    y = yasakBul(v)
    if y:
        sys.exit('iç söz kamuya açık dosyada: ' + ', '.join(y))
    m = metin(v)
    if '--uygula' in a:
        if not CIKTI.exists() or CIKTI.read_text() != m:
            CIKTI.write_text(m)
            print('yazıldı', CIKTI.relative_to(KOK))
        else:
            print('değişmedi')
    elif '--sina' in a:
        es = CIKTI.exists() and CIKTI.read_text() == m
        print('eşit' if es else 'FARKLI (yeniden bas: --uygula)')
        sys.exit(0 if es else 1)
    else:
        sys.stdout.write(m)


if __name__ == '__main__':
    main(sys.argv[1:])
