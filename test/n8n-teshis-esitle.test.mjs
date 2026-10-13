// teshis-formu.json = canlı n8n akışı (13 Eki 2026, şef e4f37a21 fişi): 12 Eki E6'da CANLIDA yapılan "Metinler" düzeltmesi ($env okuması kalktı,
// canlıda $env kapalı olduğu için her koşu zaten yedeğe düşüyordu) depoya taşındı. Depo dosyası canlıya aktarılınca E6 düzeltmesi geri gitmesin.
// Ölçüm: canlı yedek Robotlar/motor/n8n-yedek/20261013-224111-elle + #173 site değişikliği = bu dosya (düğüm parametreleri birebir).
//   1 · Metinler $env okumaz; bildirim adresi tek yerde hello@recla.app; operatör bildiriminde "Web sitesi:" satırı (#173)
//   2 · Kapı site_adresi / sitem_yok alanlarını ham kayda yazar (#173)
//   3 · KIRMIZI: main 22da735c'nin dosyası $env okuyordu (canlıyla farklı)
//   node --test test/n8n-teshis-esitle.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dugum = (w, on) => w.nodes.find((n) => n.name.startsWith(on)).parameters.jsCode;
const akis = JSON.parse(readFileSync(path.join(KOK, 'n8n-workflows/teshis-formu.json'), 'utf8'));
const ENV = /\$env\b/;

test('1 · Metinler $env okumaz, bildirim adresi tek yerde, "Web sitesi:" satırı', () => {
  const m = dugum(akis, 'Metinler');
  assert.ok(!ENV.test(m.replace(/^\s*\/\/.*$/gm, '')), 'Metinler kodu $env okuyor (canlıda kapalı)');
  assert.match(m, /const bildirimTo = 'hello@recla\.app';/);
  assert.match(m, /'Web sitesi: ' \+/);
});

test('2 · Kapı site alanlarını ham kayda yazar', () => {
  const k = new Function('$json', dugum(akis, 'Kapı'));
  const r = k({ headers: { 'x-recla-secret': 's' }, body: { ad: 'Yerel Sınama', telefon: '+905300000000', isletme: 'Sınama', site_adresi: 'https://ornek.com', sitem_yok: false } })[0].json;
  assert.equal(r.ok, true); assert.equal(r.raw.site_adresi, 'https://ornek.com'); assert.equal(r.raw.sitem_yok, false);
  const y = k({ headers: { 'x-recla-secret': 's' }, body: { ad: 'Yerel Sınama', telefon: '+905300000000', isletme: 'Sınama', site_adresi: 'https://ornek.com', sitem_yok: true } })[0].json;
  assert.equal(y.raw.site_adresi, null); assert.equal(y.raw.sitem_yok, true);   // Kapı: adres yoksa null
});

test('3 · KIRMIZI: main 22da735c dosyası $env okuyordu', (t) => {
  let eski;
  try { eski = JSON.parse(execSync(`git -C "${KOK}" show 22da735c:n8n-workflows/teshis-formu.json`, { maxBuffer: 1 << 24 }).toString()); } catch { t.skip('git geçmişi yok'); return; }
  assert.ok(ENV.test(dugum(eski, 'Metinler')));
});
