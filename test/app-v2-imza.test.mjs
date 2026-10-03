// /app imza önizlemesi = gönderimde basılan imza bloğu (şef 9a1767 bulgusu, 28 Eyl).
// Kaynak: supabase/functions/claude-proxy/uyum.js imzaBlogu + retLinki. /app'teki kopya aynı girdide aynı çıktıyı vermeli.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const APP = readFileSync(new URL('../app/uygulama/index.html', import.meta.url), 'utf8');
const UYUM = readFileSync(new URL('../supabase/functions/claude-proxy/uyum.js', import.meta.url), 'utf8');
const gecici = join(mkdtempSync(join(tmpdir(), 'imza-')), 'uyum.mjs');
writeFileSync(gecici, UYUM);
const { imzaBlogu } = await import(gecici);

const i = APP.indexOf('function rcRetLinki(');
const j = APP.indexOf('function rcUyumKartHtml(');
const appImza = new Function(APP.slice(i, j) + '; return rcImzaBlogu;')();

const ORNEKLER = [
  { legal_name: 'PCS Yazılım A.Ş.', mersis_no: '0123456789012345', address: 'Zaim Teknopark, İstanbul', contact_phone: '+90 555 000 00 00' },
  { legal_name: ' Ayşe Temizlik ', mersis_no: '', address: 'Kadıköy', contact_phone: '' },
  { legal_name: 'X', mersis_no: '1', address: 'Y', contact_phone: '2', unsub_base_url: 'https://ornek.test/ret/?a=1#b' },
  {},
  null,
];

test('önizleme ile gönderim imzası aynı girdide aynı çıktı', () => {
  for (const c of ORNEKLER) for (const t of ['abc123', 'ş ğ/?&', '']) {
    assert.equal(appImza(c, t), imzaBlogu(c, t), JSON.stringify(c) + ' ' + t);
  }
});

test('önizleme gerçek ret bağlantısını ve ticari ileti satırını gösteriyor', () => {
  const k = APP.slice(APP.indexOf('function rcUyumKartHtml('), APP.indexOf('function rcUyumKartHtml(') + 1500);
  assert.ok(k.includes('rcImzaBlogu(v, RC_IMZA_JETON)'), 'önizleme imza işlevinden basılmıyor');
  const cikti = appImza(ORNEKLER[0], 'RCIMZAJETON');
  assert.ok(cikti.includes('Bu ileti ticari elektronik iletidir.'));
  assert.ok(cikti.includes('Listeden çıkmak için: https://recla.app/ret.html?t=RCIMZAJETON'));
  assert.ok(!APP.includes('Bu iletileri almak istemiyorsanız: tek tıkla çık'), 'eski önizleme metni kaldı');
});
