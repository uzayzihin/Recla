#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""SVG -> PNG. Ekran dışı Chrome ile çizer; Chrome kendiliğinden kapanmadığı için
resim yazılınca süreci kapatır.  Kullanım: ciz.py girdi.svg çıktı.png genişlik yükseklik"""
import os, subprocess, sys, tempfile, time

CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'

def ciz(svg_yolu, png_yolu, w, h, bekle=45, saydam=False):
    svg = open(svg_yolu, encoding='utf-8').read()
    tmp = tempfile.mkdtemp(prefix='kunduz-ciz-')
    html = os.path.join(tmp, 'sayfa.html')
    with open(html, 'w', encoding='utf-8') as f:
        f.write('<!doctype html><meta charset="utf-8"><style>html,body{margin:0;background:%s}'
                'svg{display:block;width:%dpx;height:%dpx}</style>%s' % ('transparent' if saydam else '#0B0B0A', w, h, svg))
    if os.path.exists(png_yolu):
        os.remove(png_yolu)
    p = subprocess.Popen([CHROME, '--headless=new', '--disable-gpu', '--hide-scrollbars', '--no-first-run',
                          '--disable-background-networking', '--disable-component-update', '--disable-sync',
                          '--disable-extensions', '--user-data-dir=' + os.path.join(tmp, 'profil'),
                          '--force-device-scale-factor=1', '--window-size=%d,%d' % (w, h),
                          '--default-background-color=' + ('00000000' if saydam else '0B0B0AFF'),
                          '--screenshot=' + png_yolu, 'file://' + html],
                         stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    son = -1; t0 = time.time(); tamam = False
    while time.time() - t0 < bekle:
        time.sleep(0.4)
        if os.path.exists(png_yolu):
            b = os.path.getsize(png_yolu)
            if b > 0 and b == son:
                tamam = True; break
            son = b
        if p.poll() is not None and os.path.exists(png_yolu):
            tamam = True; break
    if p.poll() is None:
        p.terminate()
        try: p.wait(5)
        except Exception: p.kill()
    return tamam

if __name__ == '__main__':
    ok = ciz(sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4]))
    print('yazıldı' if ok else 'YAZILAMADI', sys.argv[2])
    sys.exit(0 if ok else 1)
