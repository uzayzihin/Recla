// IndexNow anahtar dosyası (13 Eki · DKS §AA-14 · fix/indexnow-anahtar). Bing/IndexNow gönderimi keyLocation'ı okur:
// https://recla.app/<anahtar>.txt → 200 ve gövde = anahtar. Dosya GONDERIM-HAZIRLIK'ta üretildi (indexnow.py anahtar, 12 Eki).
// Gönderimin kendisi bu PR'da YOK (kullanıcının ayrı "evet"i). Bu test yalnız dosyanın yayına doğru çıkacağını ölçer:
//   1 · kökte tek IndexNow anahtarı: ad 32 hex, gövde = ad (satır sonu yok)
//   2 · .vercelignore onu derlemeden çıkarmıyor (aynı sözdizimi: git check-ignore ile ölçülür) · kırmızı: /*.txt deseni yakalar
//   3 · vercel.json: koşulsuz (has'sız) bir yönlendirme ya da yeniden yazma bu yolu almıyor (Vercel yönlendirmeyi dosyadan önce uygular)
//   4 · sitemap.xml ve llms.txt anahtarı anmıyor (site haritası yalnız *.html'den üretilir: tools/kur/site_harita.py)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, writeFileSync, mkdtempSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const anahtarlar = readdirSync(KOK).filter((f) => /^[0-9a-f]{32}\.txt$/.test(f));
const ANAHTAR = anahtarlar.length === 1 ? anahtarlar[0].slice(0, -4) : null;
const DOSYA = `${ANAHTAR}.txt`;
const yok = (ignoreDosyasi) => spawnSync('git', ['-c', `core.excludesFile=${ignoreDosyasi}`, 'check-ignore', '--no-index', '-q', DOSYA],
  { cwd: KOK }).status !== 0;   // check-ignore: 0 = dışlanıyor, 1 = dışlanmıyor

test('1 · kökte tek IndexNow anahtarı: ad 32 hex, gövde = ad', () => {
  assert.equal(anahtarlar.length, 1, `kökte anahtar dosyası: ${anahtarlar.join(', ') || 'yok'}`);
  assert.equal(readFileSync(path.join(KOK, DOSYA), 'utf8'), ANAHTAR, 'gövde anahtarın kendisi olmalı (satır sonu dahil fazlası yok)');
});

test('2 · .vercelignore anahtar dosyasını derlemeden çıkarmıyor · kırmızı: /*.txt deseni yakalar', () => {
  assert.ok(yok(path.join(KOK, '.vercelignore')), '.vercelignore anahtar dosyasını dışlıyor → canlıda 404 olur');
  const d = mkdtempSync(path.join(os.tmpdir(), 'indexnow-'));
  const k = path.join(d, 'vercelignore');
  writeFileSync(k, readFileSync(path.join(KOK, '.vercelignore'), 'utf8') + '\n/*.txt\n');
  assert.ok(!yok(k), 'kırmızı kurulmadı: /*.txt deseni anahtarı dışlamalıydı');
});

test('3 · vercel.json: koşulsuz yönlendirme/yeniden yazma anahtar yolunu almıyor', () => {
  const v = JSON.parse(readFileSync(path.join(KOK, 'vercel.json'), 'utf8'));
  const yol = '/' + DOSYA;
  // Vercel kaynak deseni: ":ad*" / ":ad(...)" / "(.*)" her yolu alabilir; düz kaynak yalnız kendini.
  const alir = (s) => s === yol || /^\/(:[a-z]+\*|\(\.\*\)|:[a-z]+\(\.\*\))$/i.test(s);
  const alanlar = [...(v.redirects || []), ...(v.rewrites || [])].filter((r) => !r.has && alir(r.source));
  assert.deepEqual(alanlar.map((r) => r.source), []);
  assert.ok(alir('/:path*') && alir('/' + DOSYA) && !alir('/randevu'), 'desen sınaması kör');   // kırmızı örnek
});

test('4 · sitemap.xml ve llms.txt anahtarı anmıyor', () => {
  for (const f of ['sitemap.xml', 'llms.txt']) assert.ok(!readFileSync(path.join(KOK, f), 'utf8').includes(ANAHTAR), f);
});
