// =============================================================================
// SUPERVISE · GİRDİ ENVANTERİ · şef kararı (4) basım anı
//   node --test test/supervise-girdi-ani.test.mjs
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

test('şef kararı (4): "kaydı yaz, hemen bas" (aynı saniye, 0,2 sn önce) yeni kuralla 3/3 yeşil, eski kuralla 3/3 kırmızı', () => {
  const r = py(`import json\nfor e in (False, True):\n    x = K.sina_basim_ani('supervise', 3, eski=e)\n    print('SONUC', json.dumps({'eski': e, 'yesil': sum(1 for y in x if y[0]), 'ayni_saniye': sum(1 for y in x if y[2])}))\n    [print('GECERSIZ', e, y[3]) for y in x if y[2] is not True]`);
  assert.equal(r.status, 0, cikti(r));
  const s = r.stdout.split('\n').filter((l) => l.startsWith('SONUC ')).map((l) => JSON.parse(l.slice(6)));
  // kurulamayan örnek (aynı saniye tutmadı) hükümden ÖNCE adıyla söylenir: eski kural ön koşulsuz yeşil çıkar, kapı arızası sanılmasın
  const gecersiz = r.stdout.split('\n').filter((l) => l.startsWith('GECERSIZ '));
  assert.deepEqual(gecersiz, [], `örnek kurulamadı (sina_basim_ani ön koşulu):\n${gecersiz.join('\n')}`);
  assert.deepEqual(s, [{ eski: false, yesil: 3, ayni_saniye: 3 }, { eski: true, yesil: 0, ayni_saniye: 3 }]);
});

// EK 4 kırmızı örneği (19 Eki · send-email işçisi tam takımda 1 kırmızı: "GEÇERSİZ ÖRNEK … kayıt → basım 962 ms"): ön koşulu kurulamayan
// örnek hüküm değildir, aynı koşu yeniden kurulur. Her koşunun İLK basım denemesi o kırmızının birebir çıktısıyla düşürülür (sahte _kos);
// ikinci deneme gerçek basımdır. Yeniden kurulum kalkarsa (KURULUM_DENEME = 1, mutant) örnek GEÇERSİZ kalır → kırmızı.
test('şef kararı (4) kurulum: ön koşulu kurulamayan örnek aynı koşuda yeniden kurulur (yük altında 962 ms kayması → GEÇERSİZ değil)', () => {
  const r = py(`import json
gercek, ilk = K._kos, set()
def sahte(*a, **k):
    kod = k.get('kod') or ''
    if 'kaydı yaz, hemen bas' in kod and kod not in ilk:
        ilk.add(kod); return 0, 'SONUC 962 False 20261019220912 1836 6\\n'
    return gercek(*a, **k)
K._kos = sahte
x = K.sina_basim_ani('supervise', 1)
print('SONUC', json.dumps({'sahte': len(ilk), 'sonuc': [[y[0], y[2]] for y in x], 'not': [y[3] for y in x]}, ensure_ascii=False))`);
  assert.equal(r.status, 0, cikti(r));
  const o = JSON.parse(r.stdout.split('\n').find((l) => l.startsWith('SONUC ')).slice(6));
  assert.equal(o.sahte, 1, 'ilk deneme düşürülmedi');
  assert.deepEqual(o.sonuc, [[true, true]], `yeniden kurulum yok ya da örnek kurulmadı: ${o.not.join(' · ')}`);
});
