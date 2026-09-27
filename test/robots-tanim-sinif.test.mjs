// /robots iki tanım kartı + /robots ve /robots/hareket "Her şey hareket" dört sınıf sayacı (27 Eyl 2026).
// Sorun (canlı ölçüm 27 Eyl 23:0x): /robots'ta iki kart "████ tanım bekleniyor" basıyordu (envanter.py INSAN_METIN · TEPE_METIN);
// canlı okuyucu sınıf verisini veriyordu (okunan 49.163 · denenen 104.258 · yapılan 51.047 · üretilen 8.853) ama kur_hareket.py
// okumuyordu → /robots/hareket'te "okunan" 0 kez geçiyordu. Kullanıcı 27 Eyl 16:09: "uretilen hareket ayri · yapian hareket ayri ·
// denenen hareket ayri · okunan ayri". Ders XJUqWH34:15 "I don't recommend any of you pretend that something is implemented when
// it isn't." → ölçülemeyen sınıf 0 değil ████ + "ölçülemedi".
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const oku = (f) => readFileSync(path.join(KOK, f), 'utf8');
const gorunur = (s) => s.replace(/<script[\s>][\s\S]*?<\/script>/g, '').replace(/<style[\s>][\s\S]*?<\/style>/g, '');
const SINIF = ['H1', 'H3', 'H5', 'H6', 'H4'];

test('/robots: iki tepe kartında "tanım bekleniyor" 0 (TR + EN sözlük dahil), tanım basılı', () => {
  const s = oku('robots.html');
  assert.equal((s.match(/tanım bekleniyor|definition pending/g) || []).length, 0);
  assert.ok(s.includes('One Key System'), 'One Key Robotu tanımı basılmadı');
  assert.ok(s.includes('This order is called One Key System.'), 'One Key Robotu İngilizce tanımı sözlükte yok');
  assert.ok(s.includes('yazıp Enter'), 'The Run Keyboard tanımı basılmadı');
  assert.ok(s.includes('types and sends with Enter to Reader Robot'), 'The Run Keyboard İngilizce tanımı sözlükte yok');
});

test('envanter.py --sina: tanım kırmızısı dahil hepsi beklendiği gibi', () => {
  const r = spawnSync('python3', ['tools/kur/envanter.py', '--sina'], { cwd: KOK, encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr.slice(-1500));
  assert.match(r.stdout, /hepsi beklendiği gibi/);
});

for (const f of ['robots.html', 'robots/hareket/index.html']) {
  test(`${f}: Her şey hareket · beş sınıf kutusu, sayı ya da ████ (0 uydurulmaz)`, () => {
    const s = oku(f);
    const g = gorunur(s);
    const kutu = [...g.matchAll(/data-hk-sinif-sayac="(H\d+)">([^<]*)</g)];
    assert.deepEqual(kutu.map((x) => x[1]), SINIF, 'sınıf kutuları eksik ya da sırası kaymış');
    const olculemedi = kutu.every((x) => x[2] === '████');
    assert.ok(olculemedi || kutu.every((x) => /^\d+$/.test(x[2])), `kutu değeri ne sayı ne ████: ${kutu.map((x) => x[2])}`);
    if (olculemedi) assert.ok(g.includes('ölçülemedi'), 'ölçülemeyen sınıfın nedeni yazmıyor');
    else assert.ok(kutu.some((x) => Number(x[2]) > 0), 'hepsi 0: ölçüm yerine boş basım');
    const bolum = g.split('data-hk-sinif>')[1].split('data-hk-sinif-metin')[0].replace(/<[^>]+>/g, ' ');
    for (const ad of ['okunan', 'denenen', 'yapılan', 'üretilen']) assert.ok(bolum.includes(ad), `${ad} basılmadı`);
    // 0088: H3'ün alt dökümü araç adıdır, anon sayfaya çıkmaz
    assert.ok(!/data-hk-sinif[\s\S]*?(Bash|WebFetch|mcp__)/.test(g.split('data-hk-sinif-metin')[0]), 'alt döküm sızdı');
  });
}
