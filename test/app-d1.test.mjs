// /app/ekip · D1 patron ve çalışan (kur_app_d1, 6 Eki): basılı sayfa üreticiyle eşit · RPC adları göç 0098'de var ·
// G19 üç ayrı kutu, işaretsiz, hizmet onaya bağlı değil · çalışana kapalı beş iş · yer tutucular · ağ 0.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';

const s = readFileSync('app/ekip/index.html', 'utf8');
const goc = readFileSync('supabase/migrations/0098_isletme_uyelik.sql', 'utf8');

test('basılı sayfa üreticiyle bayt eşit (kur_app_d1 --sina)', () => {
  assert.match(execFileSync('python3', ['tools/kur/kur_app_d1.py', '--sina'], { encoding: 'utf8' }), /güncel/);
});

test('patron RPC adları göç 0098 ile birebir', () => {
  for (const ad of ['isletme_davet_olustur', 'isletme_davet_iptal', 'isletme_uye_cikar', 'isletme_davet_kabul', 'uye_isletme_idleri']) {
    assert.ok(s.includes(ad), 'sayfada yok: ' + ad);
    assert.match(goc, new RegExp('create or replace function ' + ad + '\\('), 'göçte yok: ' + ad);
  }
});

test('davet kabul dönüşleri göçteki sırayla', () => {
  const sayfa = [...s.matchAll(/<option value="([a-z_]+)">/g)].map((m) => m[1]).filter((k) => k !== '1' && k !== '7');
  const gocte = goc.match(/-- Dönüş: kabul · ([^\n]+)\n-- ([^\n]+)\n/);
  const liste = ['kabul', ...gocte[1].split(' · '), ...gocte[2].split(' · ')].map((x) => x.replace(/·/g, '').trim()).filter(Boolean);
  assert.deepEqual(sayfa, liste);
});

test('çalışan görünümü: beş iş kapalı, Onayla devre dışı', () => {
  const kapali = s.slice(s.indexOf('<div class="kapali">'), s.indexOf('</ul>', s.indexOf('<div class="kapali">')));
  assert.deepEqual([...kapali.matchAll(/data-rpc="([a-z_]+)"/g)].map((m) => m[1]),
    ['onay_karar', 'onay_ayari_yaz', 'iys_muafiyet_ac', 'channels', 'isletme_davet_olustur']);
  assert.match(s, /<button class="dugme kucuk" type="button" disabled aria-disabled="true" data-rpc="onay_karar">/);
});

test('G19: üç AYRI kutu, hiçbiri işaretli gelmez, Devam kutuya bağlı değil', () => {
  const kutu = [...s.matchAll(/<input type="checkbox" name="g19" value="([a-z_]+)"([^>]*)>/g)];
  assert.deepEqual(kutu.map((m) => m[1]), ['recla_egitimi', 'diger_model_egitimi', 'vaka_yayini']);
  // değerler ve RPC adları göç 0099'la birebir (PR #149, canlıya uygulanmadı → ekran 'henüz kurulmadı', kayıt 0)
  const g99 = readFileSync('supabase/migrations/0099_kullanim_rizasi.sql', 'utf8');
  assert.match(g99, /riza_turu in \('recla_egitimi', 'diger_model_egitimi', 'vaka_yayini'\)/);
  for (const ad of ['riza_ver', 'riza_geri_al']) { assert.match(g99, new RegExp('create or replace function ' + ad + '\\(')); assert.ok(s.includes(ad)); }
  assert.match(s, /<span class="durum bekle" id="g19-kurulum">henüz kurulmadı<\/span>/);
  assert.doesNotMatch(s.replace(/<(script|style)[\s\S]*?<\/\1>/g, '').replace(/<[^>]+>/g, ' '), /0099|göç|rpc/i);   // görünür metinde iç terim 0
  for (const m of kutu) assert.doesNotMatch(m[2], /checked|required|disabled/);
  assert.match(s, /<button class="dugme" type="submit" id="g19-devam">Devam<\/button>/);
  assert.doesNotMatch(s, /g19-devam"\)\.disabled|getElementById\("g19-devam"\)\.setAttribute/);
});

test('yer tutucular: 13 kimlik, metin SM sürecinden; ağ isteği 0', () => {
  const ids = new Set([...s.matchAll(/data-yer="(Y\d+)"|"data-yer","(Y\d+)"/g)].map((m) => m[1] || m[2]));
  assert.equal(ids.size, 13);
  assert.equal(s.split('████ metin SM yazım sürecinden').length - 1, 13);
  assert.doesNotMatch(s, /\bfetch\s*\(|XMLHttpRequest|sendBeacon|WebSocket|supabase\.co/);
  assert.doesNotMatch(s, /m[üu]şter[iı]/i);
});

test('robot tek kaynaktan (robot-mod.js), elle renk 0', () => {
  assert.match(s, /<img data-rc-robot alt="Recla" width="48" height="48"><div>/);
  assert.match(s, /<script src="\/prototip\/robot-mod.js"><\/script>/);
  assert.doesNotMatch(s, /kafa\{fill/);
});
