// KA22 · DKS §AD arşivi (12 Eki 2026): eski düzeni/bayt eşitliğini sınayan alt testler. Varsayılan koşu taramaz.
// Elle: node --test test/_arsiv-ka22/tek-kars.test.mjs · eşleme: test/_arsiv-ka22/ESLEME.md · kaynak: test/tek-kars.test.mjs
// =============================================================================
// Tek prototip ADIM 4 · 5 fark + 375 bant + S10 karşılaştırma (şef 1495f1d1 · 29 Eyl) · YALNIZ PROTOTİP
// Kullanıcı 28 Eyl 06:35 (birebir): "en eskisini de mevcutu da protopi de birlikte gorerek hem de tek tek gorerek degerlendirmek
//   istiyorum / renkleri de tek tek yan yana gormek istriyorum" · 06:29 "claude iphone gibi görsel feedbackli ve düzenli olsun"
//   node --test test/tek-kars.test.mjs
// =============================================================================
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { k22Eski, k22Yeni } from '../_ka22.mjs';

const KOK = path.join(path.dirname(fileURLToPath(import.meta.url)), '../..');
const oku = (y) => readFileSync(path.join(KOK, k22Eski(y)), 'utf8');
const blok = (s) => { const m = s.match(/<style id="pb2-site">([\s\S]*?)<\/style><script id="pb2-site-js">([\s\S]*?)<\/script>/); return m ? { css: m[1], js: m[2] } : null; };


test('5 fark kapandı: menü simgesi · serif çekmece başı · arama yuvarlağı (X görünmez) · hesap + dar hap · itilen kart, karartma yok', () => {
  for (const y of ['index.html', 'robots.html', 'yatirimci.html', 'hakkimizda.html']) {
    const b = blok(oku(y)); assert.ok(b, y + ': pb2-site bloğu');
    assert.match(b.js, /pb2-uc/, y + ' menü simgesi');
    assert.match(b.js, /M4 6\.5h14M4 11h10\.5M4 15\.5h6\.5/, y + ' üç çizgi, boyları kısalır');
    assert.match(b.css, /\.pb2-cekmece-bas b\{[^}]*ui-serif/, y + ' serif başlık');
    assert.match(b.js, /pb2-ara[\s\S]*Sayfa ara/, y + ' arama yuvarlağı');
    // kullanıcı 7 Eki ("panelden baska yere tıklayınca kendisi kapanıyor"): Kapat × fareyle görünmez, klavye odağında görünür
    assert.match(b.css, /\.menu-panel \.menu-kapat\{position:absolute!important;width:1px!important/, y + ' X görünmez (klavye için var)');
    assert.match(b.js, /pb2-hesap[\s\S]*pb2-yeni/, y + ' alt: hesap + hap');
    assert.match(b.js, /pb2-kart/, y + ' kart');
    assert.doesNotMatch(b.js, /pb2-perde/, y + ' karartma perdesi 0');
    assert.match(b.css, /\.pb2-kart\{[^}]*box-shadow:0 0 0 100vmax var\(--pb2-cekmece\)/, y + ' kartın dışı çekmece renginde');
  }
});
