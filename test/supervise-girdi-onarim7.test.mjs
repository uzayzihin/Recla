// =============================================================================
// SUPERVISE · GİRDİ ENVANTERİ · onarım 7 sınayıcı ailesi
//   node --test test/supervise-girdi-onarim7.test.mjs
// supervise-girdi.test.mjs'ten taşındı (EK 4, 19 Eki, plan-anlik/20261019-TEST-DUZELTME/SONUC.md): dosya içindeki testler sırayla koşar,
// dosyalar paralel; bu test o dosyanın en yavaşıydı (kapının 600 sn tavanı ↔ dosya tek başına 477 sn). Test gövdesi birebir aynı.
// Bu test kayıtları geçici aynada bozar (gerçek kayda ve depoya yazmaz). Girdiler depoda değil (~/Documents/$ ya da RECLA_OLCUM_KOK).
// =============================================================================
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { k22Eski, k22Yeni } from './_ka22.mjs';

const KOK = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const KUR = path.join(KOK, k22Eski('tools'), 'kur');
const ortam = (ek = {}) => { const e = { ...process.env, PYTHONDONTWRITEBYTECODE: '1', ...ek }; if (!('RECLA_HEDEF' in ek)) delete e.RECLA_HEDEF; return e; };
const kos = (args, ek = {}) => spawnSync('python3', [path.join(KUR, 'kur_musteri.py'), ...args], { cwd: KOK, encoding: 'utf8', timeout: 900000, env: ortam(ek) });
const py = (kod, ek = {}) => spawnSync('python3', ['-c', `import sys; sys.path.insert(0, ${JSON.stringify(KUR)}); import kur_musteri as K\n${kod}`],
  { cwd: KOK, encoding: 'utf8', timeout: 900000, env: ortam(ek) });
const cikti = (r) => `${r.stdout}${r.stderr}`;

// ── onarım 7 (şef kararı 24 Eyl (a)-(c); sınayıcı KALDI @e91c7d3, Robotlar/site/kayit/20260924-fiyat-supervise-7tur-sinayici/saldiri1.py) ──
// Kayda ters cümle (an korunur) + girdi kilidinde o kaydın sha256 satırı 'depo  -  KOK/…' (üreticinin biçimiyle) + üreticinin defter_bolumu()
// ile gerekçeli iki defter satırı + --ozet-denetle → e91c7d3'te ters cümle basılıyordu, --kilit YEŞİL. Onarım: 'depo' yalnız DEPO/ · HEDEF/;
// her satırın kipi üreticinin o yol için yazacağı kip (girdi_kipi), defter okunmaz. Senaryolar sina_onarim7'de, geçici aynada.
test('KIRMIZI (onarım 7) sınayıcı saldiri1.py + aynı aile (teklif · beyaz · kapi · desen · DEPO/ bağı) → basım DURUR, --kilit KIRMIZI; karşı örnek DEPO/ yolunda depo geçer', () => {
  const r = py(`K.sina_onarim7('supervise')`);
  assert.equal(r.status, 0, cikti(r));
  const m = r.stdout.match(/^onarım 7 \(KOK kaydında tür düşürme\) \+ onarım 8 \(belirteç yazımı\): kırmızı (\d+)\/(\d+) \((\d+) senaryo .*; onarım 8 türevi (\d+)\) · birim (\d+)\/(\d+) · karşı örnek yeşil adım (\d+) · yeşil şaşan (\d+)$/m);
  assert.ok(m, cikti(r));
  const [, dur, top, sen, s8, bt, b, ya, ys] = m.map(Number);
  assert.equal(dur, top);
  assert.equal(top, sen * 2);
  assert.ok(sen >= 14, `senaryo ${sen}`);
  assert.ok(s8 >= 7, `onarım 8 türevi ${s8}`);                       // yol_sha birebir · ilk ekleme · eski sha · HEDEF/.. · KOK/./ · // · cift
  assert.equal(bt, b);
  assert.ok(b >= 22, `birim ${b}`);
  assert.equal(ya, 6);                                                // DEPO/ depo 2 + onarım 8 karşı örnek (kanonik · kanonik_tam) × 2
  assert.equal(ys, 0);
  assert.doesNotMatch(r.stdout, /ONARIM 7 KAÇIRDI|ONARIM 7 YEŞİLİ ŞAŞTI/);
});
