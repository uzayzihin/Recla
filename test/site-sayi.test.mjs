// Site sayı üreticisi (tools/kur/site_sayi.mjs · KA22 · DKS §AD, 12 Eki 2026): yayındaki sayfaların ve tembel sözlüklerinin kadro
// sayıları envanterden basılır (K1 "Sayılar elle yazılmaz, envanterden basılır"). Kalıplar envanter kapısıyla tek kaynakta
// (tools/kur/kadro_kalip.mjs). Ölçülenler:
//   1 · depo basılı: kuru koşu "değişecek 0" (çıkış 0)
//   2 · KIRMIZI: eski sayı (cümle · kutu · kutu içi kurulu · EN · kadro alt sayıları · gömülü kopya) → envanter değerine döner;
//       ikinci koşu boş (idempotent); rakam dışında tek karakter değişmez
//   3 · sözlük özeti: üreticinin özet formülü sayfaların başvurduğu her _dil dosyasının adını yeniden verir (Python ka22_metin._yaz ile aynı)
//   node --test test/site-sayi.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { duzeltmeler, uygula, sozluk_oku, sozluk_yaz, dosyalar } from '../tools/kur/site_sayi.mjs';
import { beklenen } from '../tools/kur/kadro_kalip.mjs';

const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ENV = JSON.parse(readFileSync(path.join(KOK, 'tools/kur/envanter-son.json'), 'utf8'));
const B = beklenen(ENV);
const rakamsiz = (s) => s.replace(/\d/g, '');

test('1 · depo basılı: kuru koşu değişecek 0', () => {
  const r = spawnSync('node', [path.join(KOK, 'tools/kur/site_sayi.mjs')], { cwd: KOK, encoding: 'utf8' });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /değişecek 0 sayı · sayfa 0 · sözlük 0/);
});

test('2 · KIRMIZI: eski sayılar envanter değerine döner, ikinci koşu boş, rakam dışı değişmez', () => {
  const eski = [
    '<p>1902 robot görev adıyla çalışır; <b>9</b> sistem ve 2071 araç.</p>',
    '<b data-sayac>1902</b><span><span data-i18n="k1">robot</span></span>',
    '<b data-sayac>309</b><span><span data-i18n="k2">sistem · 16’sı kurulu hizmet</span></span>',
    '<p>A crew of 1397 robots</p>',
    '<p>(Recla’nın 1, işçi oturumlarının 2, başsız robot koşularının 3)</p>',
    '<script>var V={"envanter":{"an":"27 Eyl 10:00","adli_robot":1,"robot_calisiyor":1,"sistem":309,"arac":2071}};</script>',
  ].join('\n');
  const d = duzeltmeler(eski, ENV, 'ornek.html');
  const y = uygula(eski, d);
  for (const s of [`${B.gorev_robot} robot görev adıyla`, `<b data-sayac>${B.robot}</b>`, `<b data-sayac>${B.sistem}</b>`,
    `sistem · ${B.kurulu}’sı kurulu`, `A crew of ${B.robot} robots`, `"sistem":${ENV.sayilar.sistem}`, `"arac":${ENV.sayilar.arac_tam}`])
    assert.ok(y.includes(s), `basılmadı: ${s}\n${y}`);
  const m = y.match(/Recla’nın (\d+), işçi oturumlarının (\d+), başsız robot koşularının (\d+)\)/);
  assert.equal(Number(m[1]) + Number(m[2]) + Number(m[3]), ENV.sayilar.asistan_kosu, 'kadro alt sayıları toplamı');
  assert.ok(!y.includes('27 Eyl 10:00'), 'gömülü kopyanın ölçüm anı yenilenmedi');
  assert.deepEqual(duzeltmeler(y, ENV, 'ornek.html'), [], 'ikinci koşu boş değil');
  assert.equal(rakamsiz(y).replace(/Eyl|Eki|Kas|Ara|Ağu/g, ''), rakamsiz(eski).replace(/Eyl|Eki|Kas|Ara|Ağu/g, ''), 'rakam dışı metin değişti');
});

test('2b · kalıp dışı sayı dokunulmaz (tarih · fiyat · adet)', () => {
  const s = '<p>31 Ağustos 2026 · 5.000 $ · 14 gün · 2071 yılında</p>';
  assert.deepEqual(duzeltmeler(s, ENV, 'ornek.html'), []);
});

test('3 · sözlük özeti: başvurulan her _dil dosyasının adı yeniden hesaplanır', () => {
  const ozler = new Set();
  for (const f of dosyalar()) for (const m of readFileSync(path.join(KOK, f), 'utf8').matchAll(/\/_dil\/([0-9a-f]{10})\.js/g)) ozler.add(m[1]);
  assert.ok(ozler.size > 10, `başvurulan sözlük ${ozler.size}`);
  for (const oz of ozler) {
    const [tr, en] = sozluk_oku(readFileSync(path.join(KOK, '_dil', oz + '.js'), 'utf8'));
    assert.equal(sozluk_yaz(tr, en).oz, oz, `_dil/${oz}.js`);
  }
});
