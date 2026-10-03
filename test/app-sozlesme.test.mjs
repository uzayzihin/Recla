// /app v2: arayüz değişti, veri sözleşmesi aynı kalmalı.
// Kilit main d1dcafe'deki app/uygulama/index.html'den basıldı (test/app-sozlesme.kilit.json; test/kilit/ dışında: o klasör Supervise kilit defterine bağlı, bu kilit ayrı bileşen).
// Kırmızı örnek: kilitte olan bir uç koddan düşerse ya da habersiz yeni uç eklenirse test kırılır.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { sozlesme } from './app-sozlesme-cikar.mjs';

const APP = readFileSync(new URL('../app/uygulama/index.html', import.meta.url), 'utf8');
const KILIT = JSON.parse(readFileSync(new URL('./app-sozlesme.kilit.json', import.meta.url), 'utf8'));

test('sözleşme uçları kilitle birebir aynı', () => {
  const simdi = sozlesme(APP);
  for (const tur of Object.keys(KILIT)) {
    assert.deepEqual(simdi[tur], KILIT[tur], `${tur} değişti`);
  }
});

test('çıkarıcı kırmızı örnekte uç düşmesini yakalar', () => {
  const eksik = APP.replaceAll("claude-proxy/approve-batch", 'claude-proxy/XXX');
  assert.notDeepEqual(sozlesme(eksik).proxy, KILIT.proxy);
  const tablosuz = APP.replace(/\.from\(\s*['"]leads['"]\s*\)/g, ".from('leadz')");
  assert.notDeepEqual(sozlesme(tablosuz).tablo, KILIT.tablo);
});

test('kilit boş değil (çıkarıcı gerçekten sayıyor)', () => {
  assert.ok(KILIT.tablo.length >= 8, 'tablo sayısı');
  assert.ok(KILIT.proxy.length >= 10, 'proxy yolu sayısı');
  assert.ok(KILIT.auth.includes('signInWithOAuth'));
});
