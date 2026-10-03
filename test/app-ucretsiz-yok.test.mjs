// /app'te Recla için "ücretsiz" iddiası yok.
// Kullanıcı (29 Eyl 19:11, birebir): "ucretsiz yok artik".
// Kapsam: app/index.html'in tamamı (görünen metin, meta açıklaması, planın açıklaması, maliyet etiketi).
// Üçüncü tarafların kendi ücretsiz kotası (kullanıcının kendi anahtarını aldığı Google AI Studio · Hunter · Brave bağlantıları)
// Recla iddiası değildir; yalnız bu üç bağlantı metni adıyla izinli. İYS'nin kendi ücret bandı "0 TL" diye yazılır.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const APP = readFileSync(path.join(KOK, 'app/uygulama/index.html'), 'utf8');

const IZINLI = ['Google AI Studio Free →', 'Hunter Free 50/ay →', 'Brave Free 2000/ay →'];
function iddialar(html) {
  let t = html;
  for (const x of IZINLI) t = t.split(x).join('');
  const bul = [];
  // Türkçe: gövde araması (CLAUDE.md §1: \b yok). İngilizce "free" yalnız görünen metinde: tırnak/etiket arası, kod anahtarı değil.
  for (const m of t.matchAll(/(?:ücretsiz|ucretsiz|Ücretsiz|ÜCRETSİZ|bedava|Bedava|parasız|Sıfır risk|sıfır risk)/g)) bul.push(t.slice(Math.max(0, m.index - 30), m.index + 30));
  for (const m of t.matchAll(/>[^<>{}]*\bFree\b[^<>{}]*</g)) bul.push(m[0]);
  for (const m of t.matchAll(/(?:label|desc|title|content|placeholder)\s*[:=]\s*["'`][^"'`]*\bFree\b[^"'`]*["'`]/g)) bul.push(m[0]);
  return bul;
}

test('/app: Recla için "ücretsiz" iddiası 0 (meta · plan açıklaması · kanal maliyet etiketi · İYS notu)', () => {
  assert.deepEqual(iddialar(APP), []);
  assert.ok(APP.includes('0–5.000 alıcı bandında İYS kaydı 0 TL'), 'İYS ücret bandı üçüncü tarafın olgusu olarak kalmalı');
  // Kırmızı: eski metinlerin her biri tek başına yakalanır.
  for (const eski of [
    '<meta name="description" content="… Ücretsiz başla, Gmail\'ini sonra bağla." />',
    "desc: 'Free plan default, ücretsiz, kendi Gmail Sent klasöründe görünür'",
    '<span class="rc-aq__cost-chip rc-aq__cost-chip--free">ücretsiz</span>',
    '{ id: "free", name: "Classic", desc: "Sıfır risk başlangıç: bağlı Gmail." }',
    '<div class="rc-set__hint">Free: Gmail OAuth (kendi Sent klasöründe).</div>',
  ]) assert.ok(iddialar(APP + '\n' + eski).length, 'yakalanmadı: ' + eski);
});
