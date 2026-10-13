// kur_log gizli iğne sınaması (şef kararı 4 · 2 Eki 2026 · PR #126): `python3 tools/kur/kur_log.py --igne-sina`.
// Slug tek kelimesi (aday işletme adının parçası) ALT DİZE ile eşlenir; yalnız elle gözden geçirilmiş IGNE_ISTISNA listesindeki tam
// kamu kelimesinin içindeki geçiş sayılmaz. Öteki iğneler (tam ad · URL-kodlu · parça · dal · sha · jeton) alt dize, istisnasız.
// Sınama sentetik adla koşar (gerçek kayıttan türetilmez, gerçek değer basılmaz); listenin her satırının kaynak dosya:satırında
// kelimenin tam kelime olarak durduğunu da ölçer (bayat liste = kırmızı).
import { test } from 'node:test';
import { diskYok } from './_ortam.mjs';
const OLCUM_YOK = diskYok();   // CI'da ölçüm kökü yoksa ölçüme bağlı testler sebebiyle atlanır; yerelde kök yoksa KIRMIZI
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const r = spawnSync('python3', ['tools/kur/kur_log.py', '--igne-sina'], { cwd: KOK, encoding: 'utf8' });
const cikti = (r.stdout || '') + (r.stderr || '');
const satir = (ad) => cikti.split('\n').find((x) => x.slice(2).startsWith(ad)) || '';

test('kur_log --igne-sina: bütün ön koşullar ve örnekler geçer (çıkış 0, N/N)', { skip: OLCUM_YOK }, () => {
  const m = cikti.match(/iğne sınaması: (\d+)\/(\d+)/);
  assert.ok(m, cikti.slice(-2000));
  assert.equal(m[1], m[2], cikti.slice(-2000));
  assert.equal(r.status, 0, cikti.slice(-2000));
});

test('şef kararı 4: ad parçası türevleri DURUR, listedeki kamu kelimesi GEÇER, listede olmayan DURUR', { skip: OLCUM_YOK }, () => {
  const beklenen = {
    'Ş1 ad kelimesi tek başına': 'KALDI', 'Ş3 jeton türü iğne başka kelimenin içinde': 'KALDI',
    'Ş4 ad kelimesi kesme işaretli Türkçe ekle': 'KALDI', 'Ş5a kesme işaretsiz ek (-s)': 'KALDI',
    'Ş5b kesme işaretsiz ek (-lar)': 'KALDI', 'Ş5c kesme işaretsiz ek (-de)': 'KALDI', 'Ş6 rakama bitişik': 'KALDI',
    'Ş7a bitişik yazım': 'KALDI', 'Ş7b alan adı': 'KALDI', 'Ş8 Türkçe harfli ad, büyük harf (İ/Ş/Ğ/Ö)': 'KALDI',
    'Ş9 listedeki kamu kelimesinin içinde': 'GEÇER', 'Ş10 listede olmayan kelimenin içinde': 'KALDI',
  };
  for (const [ad, sonuc] of Object.entries(beklenen)) {
    const s = satir(ad);
    assert.ok(s.startsWith('✓ '), `${ad} yok ya da düştü: ${s}`);
    assert.ok(s.endsWith(`: ${sonuc}`), `${ad} → ${s}`);
  }
});

test('istisna listesi bayat değil: her satırın kaynağında kelime tam kelime olarak duruyor', { skip: OLCUM_YOK }, () => {
  const ist = cikti.split('\n').filter((x) => x.includes('kaynağında tam kelime'));
  assert.ok(ist.length >= 1, cikti.slice(-2000));
  for (const x of ist) assert.ok(x.startsWith('✓ '), x);
});
