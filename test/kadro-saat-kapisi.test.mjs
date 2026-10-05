// =============================================================================
// /robots/kadro sıra kapısı saatten bağımsız (V22 · 6 Eki): kur_kadro.hiyerarsi_kapisi robot adını alt dize arıyordu; ölçüm
// cümlesi "… saat 00:06. Robotların …" / "06:36. Robotların" "6. Robot" adını içeriyor sayılıyor, basım "tepeden önce başka robot
// adı: ['6. Robot']" ile duruyordu (dakikası 6 ile biten her ölçümde). Onarım prototip/tek-son 6f94d891'den: rakamla başlayan adın
// önünde rakam olmamalı. Gerçek envanter (tools/kur/envanter-son.json) ölçüm anı değiştirilerek basılır.
//   node --test test/kadro-saat-kapisi.test.mjs
// =============================================================================
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const KOK = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const py = (kod) => {
  const r = spawnSync('python3', ['-c', kod], { cwd: KOK, encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  return JSON.parse(r.stdout.trim());
};
const GIRIS = `
import sys, json; sys.path.insert(0, 'tools/kur')
import kur_kadro as K
v = K.oku()
def an(s): return v["an"][:11] + s + v["an"][16:]
def dene(f):
    try:
        f(); return "geçti"
    except K.KadroDurdu as e:
        return str(e)
`;

test('ölçüm saati 00:06 · 06:36 · 23:59: gerçek envanterle kadro basılır', () => {
  const s = py(GIRIS + `
out = {}
for s in ("00:06", "06:36", "23:59"):
    v["an"] = an(s)
    out[s] = dene(lambda: K.sina_html(v, ham=True))
print(json.dumps(out, ensure_ascii=False))`);
  assert.deepEqual(s, { '00:06': 'geçti', '06:36': 'geçti', '23:59': 'geçti' });
});

test('dakikası 6 ile biten 144 saat (00:06 … 23:56): sıra kapısı ölçüm saatine bakmaz', () => {
  const s = py(GIRIS + `
v["an"] = an("23:59")
h = K.sina_html(v, ham=True)
assert h.count("saat 23:59") == 1, h.count("saat 23:59")
dur = []
for d in range(6, 1440, 10):          # tek kapı ~0,03 sn; risk sınıfı yalnız bu dakikalar (ad '6. Robot')
    t = "%02d:%02d" % (d // 60, d % 60)
    r = dene(lambda: K.hiyerarsi_kapisi(h.replace("saat 23:59", "saat " + t)))
    if r != "geçti": dur.append(t)
print(json.dumps(dur))`);
  assert.deepEqual(s, []);
});

test('kırmızı: tepeden önce gerçekten anılan numaralı robot yine durdurur', () => {
  const s = py(GIRIS + `
v["an"] = an("23:59")
h = K.sina_html(v, ham=True)
out = {}
for ad, ek in (("6", "<p>Ölçüm yok. 6. Robot burada</p>"), ("satır başı", "<p>6. Robot</p>"), ("1–5", "<p>Sırada 1–5. Robot var</p>")):
    out[ad] = dene(lambda: K.hiyerarsi_kapisi(ek + h))
print(json.dumps(out, ensure_ascii=False))`);
  for (const [ad, r] of Object.entries(s)) assert.match(r, /tepeden önce başka robot adı/, `${ad}: ${r}`);
});
