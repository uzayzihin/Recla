// O20 faz B (28-OLAY-DEFTERI): teşhis kutusu 429 sebebine göre doğru metni gösterir.
// api/isletme.js 429'u ayrı `reason` ile döner: rate_sel (ani sel sınırı, 2 dk'da 6) → "biraz sonra";
// rate_ip · rate_total · rate (günlük hak / tanınmayan) → "yarın". Eskiden kutu her 429'da "hakkın doldu" yazıyordu.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const KOK = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const KAYNAK = fs.readFileSync(path.join(KOK, 'tools', 'kur', 'kutu.js'), 'utf8');

// Kutuyu sahte DOM'da kurar, düğmeye basar, sunucu yanıtını verir; durum satırını döner.
async function kos(kaynak, dil, kod, govde) {
  const el = () => ({ value: '', textContent: '', innerHTML: '', disabled: false, focus() {},
    addEventListener(t, f) { this.dinle = f; }, classList: { add() {}, remove() {} } });
  const alan = { '[data-isletme]': el(), '[data-sehir]': el(), '[data-calistir]': el(), '[data-cikti]': el(), '[data-durum]': el() };
  alan['[data-isletme]'].value = 'Deneme Kafe'; alan['[data-sehir]'].value = 'İzmir';
  const kok = { querySelector: (s) => alan[s], getAttribute: () => '[]', classList: { add() {}, remove() {} } };
  const pencere = { matchMedia: () => ({ matches: true }) };
  const ortam = {
    window: pencere, location: { href: 'https://recla.app/' }, setTimeout: () => 0, clearTimeout() {},
    requestAnimationFrame() {}, AbortController: undefined,
    document: { documentElement: { lang: dil }, querySelectorAll: () => [kok] },
    fetch: async () => ({ status: kod, json: async () => govde }),
  };
  vm.runInNewContext(kaynak, ortam);
  alan['[data-calistir]'].dinle();
  for (let i = 0; i < 10; i++) await new Promise((r) => setImmediate(r));
  return alan['[data-durum]'].textContent;
}

const SEL_TR = 'biraz sonra yeniden dene', SEL_EN = 'try again in a moment';
const YARIN_TR = 'Bugünlük teşhis hakkın doldu', YARIN_EN = 'try again tomorrow';

test('yeşil: rate_sel → "biraz sonra" (TR+EN), günlük hak cümlesi yok', async () => {
  const tr = await kos(KAYNAK, 'tr', 429, { ok: false, reason: 'rate_sel' });
  assert.ok(tr.includes(SEL_TR), tr); assert.ok(!tr.includes(YARIN_TR), tr);
  const en = await kos(KAYNAK, 'en', 429, { ok: false, reason: 'rate_sel' });
  assert.ok(en.includes(SEL_EN), en); assert.ok(!en.includes(YARIN_EN), en);
});

test('yeşil: rate_ip · rate_total · rate · gövdesiz 429 → mevcut "yarın" metni (TR+EN)', async () => {
  for (const govde of [{ ok: false, reason: 'rate_ip' }, { ok: false, reason: 'rate_total' }, { ok: false, reason: 'rate' }, null]) {
    assert.ok((await kos(KAYNAK, 'tr', 429, govde)).includes(YARIN_TR), JSON.stringify(govde));
    assert.ok((await kos(KAYNAK, 'en', 429, govde)).includes(YARIN_EN), JSON.stringify(govde));
  }
});

test('kırmızı: 429 dalı sebebe bakmazsa (O20 öncesi hâl) rate_sel "hakkın doldu" yazar, test yakalar', async () => {
  const eski = KAYNAK.replace(/durum\.textContent = x\.j && x\.j\.reason === "rate_sel" \? l\.sel : l\.yogun;/, 'durum.textContent = l.yogun;');
  assert.notEqual(eski, KAYNAK, 'bozucu yalnız 429 dalını değiştirmeli');
  const tr = await kos(eski, 'tr', 429, { ok: false, reason: 'rate_sel' });
  assert.ok(tr.includes(YARIN_TR) && !tr.includes(SEL_TR), tr);
});
