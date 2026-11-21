// recla-bilinc#817 (motor #688 O5.M3 Karşılaştırma sayfası · kalite kapısı #691): değerlendirme kümesi yazısı
// /cevap/en-iyi-yapay-zeka-hangisi. Dayanak: TALIMATLAR G24 «I don't see anything wrong with listing out the competitors.» ·
// [WEO 329 #21824] «Source transparency» · [WEO 329 #21822] «FAQ and extractable blocks».
//   (1) karşılaştırma tablosu: dört asistan sütunu + Recla tabloda YOK (Recla tek seçenek gibi sunulmaz)
//   (2) tablonun «okundu» satırındaki her adres (bağ yazısı «kaynak») Kaynaklar'da; tabloda ve görünür metinde fiyat rakamı yok ($ · € · ₺ · TL · TRY)
//   (3) her data-i18n anahtarının TR ve EN karşılığı tembel sözlükte; TR değeri sayfadaki metinle aynı
//   (4) üretici tekrar basmaz (sayfa varsa yazmaz); kamu kopyasında ham Kaynak İzi kimliği yok, recla-kaynak = ham sayfanın sha256'sı
//   node --test test/cevap-karsilastirma.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SLUG = 'en-iyi-yapay-zeka-hangisi';
const HAM = readFileSync(path.join(KOK, `cevap/${SLUG}/index.html`), 'utf8');
const KAMU = readFileSync(path.join(KOK, `_yayin/cevap/${SLUG}/index.htm`), 'utf8');
const VERI = JSON.parse(readFileSync(path.join(KOK, 'tools/kur/cevap-yeni/118-en-iyi-yapay-zeka-hangisi.json'), 'utf8'));
const duz = (s) => s.replace(/<[^>]+>/g, ' ').replace(/&#x27;|&#39;/g, "'").replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();

export function sorunlar(h) {
  const s = [];
  const t = (h.match(/<table class="kars-tablo">[\s\S]*?<\/table>/) || [''])[0];
  if (!t) return ['karşılaştırma tablosu yok'];
  const bas = [...t.match(/<thead>[\s\S]*?<\/thead>/)[0].matchAll(/<th scope="col">([\s\S]*?)<\/th>/g)].map((m) => duz(m[1]));
  for (const a of ['ChatGPT', 'Claude', 'Gemini', 'Microsoft Copilot']) if (!bas.includes(a)) s.push(`tabloda ${a} sütunu yok`);
  if (/Recla/.test(duz(t))) s.push('Recla tabloda: tek seçenek gibi sunulmamalı, ayrı bölümde anlatılır');
  const adres = [...t.matchAll(/okundu: <a href="(https:[^"]+)"[^>]*>kaynak<\/a>/g)].map((m) => m[1]);   // okundu bağı adsız (ad_kural)
  if (adres.length < 4) s.push(`tablonun okundu izinde ${adres.length} adres`);
  const kay = (h.match(/<section class="bolum" id="kaynaklar">[\s\S]*?<\/section>/) || [''])[0];
  for (const u of adres) if (!kay.includes(`href="${u}"`)) s.push(`${u} Kaynaklar'da yok`);
  const gorunur = duz(h.split('</head>')[1].replace(/<script[\s\S]*?<\/script>/g, ' '));
  // «gelir 0 TL» Recla'nın ölçülmüş geliri (zayıf yan cümlesi, koordinatör 21 Kas), fiyat değil
  const fiyat = gorunur.replace(/gelir 0 TL/g, '').match(/[$€₺]\s?\d|\d\s?(?:TL|TRY|USD)\b/);
  if (fiyat) s.push(`görünür metinde fiyat: ${fiyat[0]}`);
  return s;
}

test('#817 karşılaştırma: dört asistan tabloda, Recla tabloda değil, okundu adresleri Kaynaklar\'da, fiyat 0', () => {
  assert.deepEqual(sorunlar(HAM), []);
});

test('#817 kırmızı: Recla tabloya girerse, bir sütun düşerse, fiyat yazılırsa, kaynak silinirse yakalanır', () => {
  assert.ok(sorunlar(HAM.replace('<th scope="col"><span data-i18n="c', '<th scope="col">Recla <span data-i18n="c')).some((x) => x.includes('Recla tabloda')));
  assert.ok(sorunlar(HAM.replace(/>Claude<\/span><\/th>/, '>X</span></th>')).some((x) => x.includes('Claude sütunu')));
  assert.ok(sorunlar(HAM.replace('Business: en az 2 kullanıcı', 'Business: $25')).some((x) => x.includes('fiyat')));
  assert.ok(sorunlar(HAM.replace('Business: en az 2 kullanıcı', 'Business: 500 TL')).some((x) => x.includes('fiyat')));
  assert.ok(sorunlar(HAM.replace(/<li data-kova="degil" data-neden="yönlendirme"><a href="https:\/\/claude\.com\/pricing"[^]*?<\/li>/, '')).some((x) => x.includes('claude.com')));
});

test('#817 sözlük: her data-i18n anahtarının TR ve EN karşılığı var, TR sayfadaki metin', () => {
  const oz = HAM.match(/\/_dil\/([0-9a-f]{10})\.js/)[1];
  const t = readFileSync(path.join(KOK, `_dil/${oz}.js`), 'utf8');
  const [tr, en] = JSON.parse(t.slice(t.indexOf('=[') + 1, t.lastIndexOf(']') + 1));
  for (const m of HAM.matchAll(/<span data-i18n="(\w+)">([\s\S]*?)<\/span>(?=[^<]*(?:<\/|<code|<small| ))/g)) {
    assert.ok(tr[m[1]] !== undefined && en[m[1]], `${m[1]}: TR/EN yok`);
  }
  assert.equal(tr.c6, VERI.soru[0]); assert.equal(en.c6, VERI.soru[1]);
});

test('#817 kamu kopyası: ham Kaynak İzi kimliği 0, recla-kaynak = ham sha256; üretici basılı sayfayı yeniden basmaz', () => {
  const kim = [...HAM.matchAll(/<code class="k" id="k-(\w+?)-\d+">/g)].map((m) => m[1]);
  assert.ok(kim.length > 0);
  for (const k of new Set(kim)) assert.ok(!KAMU.includes(k), `kopyada ${k}`);
  assert.ok(KAMU.includes(`<meta name="recla-kaynak" content="${createHash('sha256').update(HAM).digest('hex')}">`), 'recla-kaynak eski');
  const r = spawnSync('python3', ['tools/kur/ka22_yeni_cevap.py', 'tools/kur/cevap-yeni/118-en-iyi-yapay-zeka-hangisi.json', '--uygula'],
    { cwd: KOK, encoding: 'utf8', env: { ...process.env, RECLA_OLCUM_KOK: process.env.RECLA_OLCUM_KOK || '/yok' } });
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /zaten basılı/);
  assert.equal(readFileSync(path.join(KOK, `cevap/${SLUG}/index.html`), 'utf8'), HAM);
});
