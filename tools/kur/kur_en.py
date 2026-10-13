#!/usr/bin/env python3
# B9 · EN metni (şef 2 Eki · çeviri ayrı işçide: tools/kur/parca/en-ceviri.json = {sayfa: {görünür TR metni: EN}}).
# Bu sayfalarda data-i18n yok; kabuk (pb2_site) TR · EN düğmesiyle [data-tr] öğelerinin metnini, [data-en-<nitelik>] öğelerinin niteliğini değiştirir.
#   metin düğümü öğenin tek çocuğuysa → data-tr/data-en öğeye; karışık içerikte → <span data-tr data-en> ile sarılır (çocuk biçim korunur)
#   aria-label · placeholder · alt · title nitelikleri → data-tr-<n> / data-en-<n>
#   <meta content> çevrilmez (betik okumaz; arama motoru TR sayfayı okur) · /karsilastirma durağan (betik 0) → EN düğmesi yok, uygulanmaz
# Tekrar koşturulabilir: data-tr taşıyan öğenin metnine ikinci kez dokunulmaz. Kapı: sayfada bulunmayan anahtar 0, çift sarma 0.
#   python3 tools/kur/kur_en.py [--sina]
import html, json, pathlib, re, sys
import sys as _s22, pathlib as _p22; _s22.path.insert(0, str(_p22.Path(__file__).resolve().parent)); import ka22_yol as K22   # KA22: taşınan eski sayfa old/

K = pathlib.Path(__file__).resolve().parents[2]
HARIC = {'karsilastirma/index.html': 'durağan sayfa (betik 0, test/kars-duragan): dil düğmesi yok'}
NITELIK = ('aria-label', 'placeholder', 'alt', 'title')
BOS = {'br', 'img', 'meta', 'link', 'input', 'hr', 'source', 'wbr', 'area', 'base', 'col', 'embed', 'track'}
TOK = re.compile(r'<!--.*?-->|<(script|style|textarea|template)\b[^>]*>.*?</\1\s*>|<[^>]+>|[^<]+', re.S | re.I)
N = lambda t: re.sub(r'\s+', ' ', t).strip()
A = lambda t: html.escape(t, quote=True)


def ad(tag):
    m = re.match(r'<\s*(/?)([a-zA-Z][\w-]*)', tag)
    return (m.group(1) == '/', m.group(2).lower()) if m else (None, None)


def nitelik_ekle(tag, ek):
    return tag[:-2] + ek + ' />' if tag.endswith('/>') else tag[:-1] + ek + '>'


def uygula(s, m):
    out, kullanilan, govde = [], set(), False
    toks = [t.group(0) for t in TOK.finditer(s)]
    for i, t in enumerate(toks):
        if t.startswith('<'):
            if t.startswith('<!') or re.match(r'<(script|style|textarea|template)\b', t, re.I):
                out.append(t); continue                                    # yorum ve betik/stil bloğu: içine dokunulmaz
            kap, a = ad(t)
            if a == 'body' and not kap: govde = True
            if a == 'title' and not kap and 'data-tr=' in t:
                t = re.sub(r'\s+data-(?:tr|en)="[^"]*"', '', t)               # önceki basımın <title> nitelikleri kalkar
            if a and not kap:
                for n in NITELIK:
                    v = re.search(r'\s%s="([^"]*)"' % n, t)
                    if not v: continue
                    k = N(html.unescape(v.group(1)))
                    if ('data-en-%s=' % n) in t:
                        if k in m: kullanilan.add(k)                       # zaten basılı (tekrar koşu)
                        continue
                    if k in m:
                        t = nitelik_ekle(t, ' data-tr-%s="%s" data-en-%s="%s"' % (n, A(k), n, A(m[k]))); kullanilan.add(k)
            out.append(t); continue
        k = N(html.unescape(t))
        if not k or k not in m:
            out.append(t); continue
        onceki = out[-1] if out else ''; kap, a = ad(onceki) if onceki.startswith('<') else (None, None)
        sonraki = toks[i + 1] if i + 1 < len(toks) else ''
        tek = a and not kap and a not in BOS and ad(sonraki) == (True, a)
        if tek and 'data-tr=' in onceki:
            kullanilan.add(k); out.append(t); continue                     # zaten basılı (tekrar koşu)
        if not govde or a == 'title' or 'Son güncelleme' in k:
            out.append(t); continue                                        # <head> ve <title> çevrilmez (başlık kapısı düz <title> ister) · "Son güncelleme" satırı tarih kapısının biçimidir
        kullanilan.add(k)
        if tek:
            out[-1] = nitelik_ekle(onceki, ' data-tr="%s" data-en="%s"' % (A(k), A(m[k]))); out.append(t)
        else:
            bas, son = re.match(r'\s*', t).group(0), re.search(r'\s*$', t).group(0)
            out.append('%s<span data-tr="%s" data-en="%s">%s</span>%s' % (bas, A(k), A(m[k]), t.strip(), son))
    return ''.join(out), kullanilan


def sozluk():
    return json.loads((K22.yol(K, 'tools/kur/parca/en-ceviri.json')).read_text(encoding='utf-8'))


def sayfa_uygula(sayfa, m, s):
    """Tek sayfa: (yeni metin, basılan anahtar sayısı, meta sayısı, eksik anahtarlar, hata listesi). Dosyaya dokunmaz.
    E zincir-menu (2 Eki): main'den ayrıldı; üretici (kur_mentor) kendi sayfasını basarken aynı işlevi çağırır (katman üreticinin içinde)."""
    hata = []
    m = {N(k): v for k, v in m.items()}
    # kelime katmanı (kur_kelime, zincirde bu adımdan önce) TR cümleyi değiştirebilir: anahtarın dönüşmüş hâli de aynı EN'e eşlenir;
    #   bulunmayan sayılırken asıl ya da dönüşmüş hâlden biri yeter
    es = {}
    try:
        import kur_kelime as _kk
        if not getattr(_kk, "_toplandi", False): _kk.sorgu_topla(); _kk._toplandi = True
        for k in list(m):
            d = _kk.donustur(k, sayfa)[0]
            for _f in ('prototip_cevir', 'ic_terim'):
                if hasattr(_kk, _f):
                    try: d = getattr(_kk, _f)(d) if not isinstance(getattr(_kk, _f)(d), tuple) else getattr(_kk, _f)(d)[0]
                    except TypeError: pass
            d = N(d)
            if d != k: es[d] = k; m.setdefault(d, m[k])
    except Exception:
        es = {}
    # tek tam (3 Eki): kur_hukuk işaretli yasal bölgeler veri dosyasıyla bayt eşit kalır (test/hukuk-isleyenler): EN katmanı dokunmaz
    korunan = []
    def _sakla(mm):
        korunan.append(mm.group(0)); return '\x00HK%d\x00' % (len(korunan) - 1)
    s_ = re.sub(r'<!-- kur_hukuk:(\w+) -->.*?<!-- /kur_hukuk:\1 -->', _sakla, s, flags=re.S)
    y, kul = uygula(s_, m)
    y = re.sub(r'\x00HK(\d+)\x00', lambda mm: korunan[int(mm.group(1))], y)
    mc = {N(html.unescape(x)) for x in re.findall(r'<meta\b[^>]*\scontent="([^"]*)"', s)}
    mc |= {N(html.unescape(x)) for x in re.findall(r'<title\b[^>]*>([^<]*)</title>', s)}
    mc |= {k for k in m if 'Son güncelleme' in k}
    meta = {k for k in m if k not in kul and k in mc}
    bulunan = kul | meta | {es[d] for d in kul if d in es} | {d for d, k in es.items() if k in kul}
    eksik = sorted(k for k in set(m) - bulunan if k not in es or es[k] not in bulunan)
    eksik = [k for k in eksik if not any(es.get(d) == k and d in bulunan for d in es)]
    if re.search(r'data-tr="[^"]*"[^>]*>\s*<span data-tr=', y): hata.append('%s: çift sarma' % sayfa)
    if eksik: hata.append('%s: sayfada bulunmayan anahtar %d · %s' % (sayfa, len(eksik), eksik[:2]))
    return y, kul, meta, eksik, hata, len(m)


def main(sina=False):
    d = sozluk()
    hata, toplam, yazilan = [], 0, 0
    for sayfa, m in d.items():
        if sayfa in HARIC:
            print('  %-42s atlandı · %s' % (sayfa, HARIC[sayfa])); continue
        p = K22.yol(K, sayfa); s = p.read_text(encoding='utf-8')
        y, kul, meta, eksik, h, n = sayfa_uygula(sayfa, m, s)
        hata += h
        toplam += len(kul)
        print('  %-42s anahtar %d · basılan %d · meta/başlık/tarih satırı (çevrilmez) %d · eksik %d' % (sayfa, n, len(kul), len(meta), len(eksik)))
        if y != s:
            yazilan += 1
            if not sina: p.write_text(y, encoding='utf-8')
    print('EN: basılan %d metin · %s sayfa %d · hata %d' % (toplam, 'yazılacak' if sina else 'yazıldı', yazilan, len(hata)))
    for h in hata: print('  HATA ' + h)
    return 1 if hata or (sina and yazilan) else 0


if __name__ == '__main__':
    sys.exit(main('--sina' in sys.argv[1:]))
