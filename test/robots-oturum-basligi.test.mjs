// =============================================================================
// /robots iç oturum başlığı kapısı (5 Eki · denetçi 20261005-DENETCI-TEK-PROTOTIP-8138 §2): canlı recla.app /robots/<rol>/log
// sayfalarında koşu başlığı iç biçimiyle görünüyordu ("ONARIM · …", "LOCAL · …"): 9 günlükte 23, /robots/kadro'da 48. Kaynak
// robots/<rol>/kosular.json (tools/robot/kalici.py) ve kadro görev adı (tools/kur/kur_kadro.py). Dönüşüm tek yerde:
// tools/kur/k59_metin.py oturum_oneksiz (tablo prototip/tek-son kur_kelime.IC_IZ'nin üst kümesi: 6 önek + ÖLÇÜM). 6 Eki (#145
// denetçi ◐): kalıp elle yazılmaz, k59_metin.OTURUM_ONEK'ten okunur (tek kaynak; ÖLÇÜM'süz kalıp mutantı 3/3 yeşil bırakıyordu).
// /robots/kadro'nun kapısı kur_kadro.kadro_kapisi. Kayıttan basılan /robots yayın dosyalarında 0 (ham JSON dahil).
//   node --test test/robots-oturum-basligi.test.mjs
// =============================================================================
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const KOK = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const py = (kod) => {
  const r = spawnSync('python3', ['-c', kod], { cwd: KOK, encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  return r.stdout.trim();
};
export const ONEKLER = JSON.parse(py(`
import sys, json; sys.path.insert(0, 'tools/kur')
import k59_metin as k
print(json.dumps(sorted(k.OTURUM_ONEK, key=len, reverse=True), ensure_ascii=False))`));
const OTURUM_BASLIGI = new RegExp(`(?:${ONEKLER.map((x) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})\\s*·`, 'gu');

export function yayinDosyalari() {
  const out = ['robots.html', 'robots/kalici.json', 'robots/kadro/index.html', 'robots/hareket/index.html'];
  for (const ad of readdirSync(path.join(KOK, 'robots'))) {
    for (const r of [`robots/${ad}/kosular.json`, `robots/${ad}/log/index.html`]) if (existsSync(path.join(KOK, r))) out.push(r);
  }
  return out.filter((r) => existsSync(path.join(KOK, r)));
}

export function iz(dosyalar, oku = (r) => readFileSync(path.join(KOK, r), 'utf8')) {
  const s = [];
  for (const r of dosyalar) {
    const n = (oku(r).match(OTURUM_BASLIGI) || []).length;
    if (n) s.push(`${r}: oturum başlığı ${n}`);
  }
  return s;
}

test('/robots yayın dosyaları (koşu JSON · günlük · kadro · kalıcı · hareket): oturum başlığı 0', () => {
  const d = yayinDosyalari();
  assert.ok(d.filter((r) => r.endsWith('/kosular.json')).length >= 9, `kosular.json ${d.length}`);
  assert.ok(d.filter((r) => r.endsWith('/log/index.html')).length >= 9, `günlük ${d.length}`);
  assert.deepEqual(iz(d), []);
});

test('kırmızı · başlık önekleri yakalanır; öneksiz tür adı ve okunur etiket sayılmaz', () => {
  const sahte = {
    'robots/a/kosular.json': '{"baslik":"ONARIM · E app 2. tur"},{"baslik":"LOCAL · Kayıt robotu"}',
    'robots/a/log/index.html': '<summary>#3 <span>WORKTREE · x</span></summary><td>ÖZ-DENETİM · magician</td><td>ÜRETİM· y</td>',
    'robots/b/kosular.json': '{"baslik":"Onarım · E app 2. tur"},{"baslik":"ONARIM 2: ikinci tur"},{"baslik":"Öz denetim · x"}',
    'robots/c/kosular.json': '{"baslik":"ÖLÇÜM · hız"},{"baslik":"Ölçüm · hız"}',
    'robots/kadro/index.html': '<li>DENETİM · kadro</li><li>Denetim · kadro</li>',
  };
  assert.deepEqual(iz(Object.keys(sahte), (r) => sahte[r]),
    ['robots/a/kosular.json: oturum başlığı 2', 'robots/a/log/index.html: oturum başlığı 3',
      'robots/c/kosular.json: oturum başlığı 1', 'robots/kadro/index.html: oturum başlığı 1']);
});

test('kalıp tek kaynaktan: k59_metin önekleri = IC_IZ (6) + ÖLÇÜM; kalici ve kadro aynı kalıbı kullanır', () => {
  assert.deepEqual([...ONEKLER].sort(), ['DENETİM', 'LOCAL', 'ONARIM', 'WORKTREE', 'ÖLÇÜM', 'ÖZ-DENETİM', 'ÜRETİM'].sort());
  const tek = new RegExp(OTURUM_BASLIGI.source, 'u');
  for (const o of ONEKLER) assert.ok(tek.test(`${o} · x`), o);
});

test('kadro kapısı: /robots/kadro görünür metninde (HTML · TR · EN sözlük) önek kalırsa DURUR, okunur etiket geçer', () => {
  const sonuc = JSON.parse(py(`
import sys, json; sys.path.insert(0, 'tools/kur')
import k59_metin, kur_kadro as K
def dene(h, tr=(), en=()):
    try: K.kadro_kapisi(h, list(tr), list(en)); return "geçti"
    except K.KadroDurdu: return "durdu"
o = sorted(k59_metin.OTURUM_ONEK)
print(json.dumps({"html": [dene("<li>%s · x</li>" % x) for x in o], "tr": dene("<p>a</p>", ["ÖLÇÜM · hız"]),
                  "en": dene("<p>a</p>", [], ["WORKTREE · y"]), "okunur": dene("<li>Ölçüm · hız</li><li>Denetim · kadro</li>"),
                  "ek": dene("<li>ONARIM 2: ikinci</li>")}))`));
  assert.deepEqual(sonuc, { html: Array(7).fill('durdu'), tr: 'durdu', en: 'durdu', okunur: 'geçti', ek: 'geçti' });
});

test('k59_metin.oturum_oneksiz: kip etiketi kalkar, tür etiketi okunur olur, gerisi değişmez; kalici aynı işlevi kullanır', () => {
  const py = `
import sys, json
sys.path.insert(0, 'tools/kur'); sys.path.insert(0, 'tools/robot')
import k59_metin as k
ornek = ["ONARIM · E app 2. tur", "LOCAL · Kayıt robotu", "ÖZ-DENETİM · magician", "WORKTREE · ÜRETİM · x",
         "DENETİM · kadro", "ÖLÇÜM · hız", "ONARIM 2: ikinci", "Envanter kapısı · sayılar"]
print(json.dumps([k.oturum_oneksiz(x) for x in ornek], ensure_ascii=False))
src = open('tools/robot/kalici.py', encoding='utf-8').read()
print(json.dumps(['oturum_oneksiz = k59_metin.oturum_oneksiz' in src, 'oturum_oneksiz(re.sub(' in src, 'OTURUM_BASLIGI.search(g)' in src]))
kd = open('tools/kur/kur_kadro.py', encoding='utf-8').read()
print(json.dumps(kd.count('k59_metin.oturum_oneksiz(')))
`;
  const r = spawnSync('python3', ['-c', py], { cwd: KOK, encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  const [donusum, kalici, kadro] = r.stdout.trim().split('\n').map((x) => JSON.parse(x));
  assert.deepEqual(donusum, ['Onarım · E app 2. tur', 'Kayıt robotu', 'Öz denetim · magician', 'Üretim · x',
    'Denetim · kadro', 'Ölçüm · hız', 'ONARIM 2: ikinci', 'Envanter kapısı · sayılar']);
  assert.deepEqual(kalici, [true, true, true], 'kalici.py: tablo k59_metin\'den · fiş başlığına uygulanır · kapı kalanı durdurur');
  assert.equal(kadro, 2, 'kur_kadro.py: görev adı + alt ad');
});
