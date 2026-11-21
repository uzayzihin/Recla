// F5 kelime katmanı tersine (DKS §AV, 13 Eki 2026 · kullanıcı 9 Eki KESİN, hafıza musteri-kelimesi-yok): patronun KENDİ müşterisi = "müşteri".
//   1 · kur_kelime.donustur: patronun müşterisi (alıcı anlamı) "müşteri" KALIR; iş ortağı dalı ("müşteri sonucu" → "iş ortağı sonucu") ve aday
//       dalı AYNEN (iş ortağına "müşteri" yasağı sürer)
//   2 · yayındaki dosyalarda "alıcı" artığı 0 (tools/kur/alici_geri.py --say; ölçüm kaydı, /prototip motor verisi ve KORUNAN hariç)
//   3 · KORUNAN (ileti alıcısı · yönetmelik terimi · belirsiz sihirbaz cümleleri) yerinde; sihirbazın "tek alıcı → acı"sı "tek müşteri → acı"
//   4 · üreticiler: /bekirzade portalı taze basımda da "müşteri" (kur_portal son katmanı) · KA23 tablo dışı "müşteri" artmadı
//   5 · KIRMIZI: #170 tabanı (a2508c8c) "alıcı" artığını taşır; korumasız çevirici ileti alıcısını da değiştirir (kapı kör değil)
//   node --test test/f5-musteri.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { execSync, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const oku = (f) => readFileSync(path.join(KOK, f), 'utf8');
const py = (kod) => { const r = spawnSync('python3', ['-c', `import sys, json; sys.path.insert(0, 'tools/kur')\n${kod}`], { cwd: KOK, encoding: 'utf8', maxBuffer: 1 << 26 }); assert.equal(r.status, 0, r.stderr); return JSON.parse(r.stdout.trim().split('\n').pop()); };
const ONCE = 'a2508c8c';

test('1 · F5: patronun müşterisi "müşteri" kalır; iş ortağı ve aday dalları aynen', () => {
  const o = py(`import kur_kelime as K
print(json.dumps([K.donustur(t)[0] for t in ["On beş dakikalık müşteri kaçağı teşhisini al", "Gelen müşteriyi takip eden robot",
  "Henüz ölçülmüş müşteri sonucu yok.", "İlk müşterimi nasıl bulurum?", "Müşteri bulma robotu", "müşterinin soracağı soruları"]], ensure_ascii=False))`);
  assert.deepEqual(o, ['On beş dakikalık müşteri kaçağı teşhisini al', 'Gelen müşteriyi takip eden robot',
    'Henüz ölçülmüş iş ortağı sonucu yok.', 'İlk iş ortağımı nasıl bulurum?', 'Müşteri bulma robotu', 'müşterinin soracağı soruları']);
});

test('2 · yayındaki dosyalarda "alıcı" artığı 0 (alici_geri --say)', () => {
  const r = spawnSync('python3', ['tools/kur/alici_geri.py', '--say'], { cwd: KOK, encoding: 'utf8' });
  assert.equal(r.status, 0, r.stdout);
  assert.match(r.stdout, /kalan 0 dosyada 0 geçiş/);
});

// KİKS §EO: eski ikinci kabuk (app/uygulama) silinmedi, arşivde; korunan "alıcı" terimleri ve sihirbaz orada aynen durur (yayına gitmez)
test('3 · korunan "alıcı"lar arşivdeki eski kabukta yerinde; sihirbaz "tek müşteri → acı"', () => {
  const h = oku('_arsiv/app-20261019/uygulama/index.html');
  for (const k of ['§2.1 alıcı testi', '(alıcıya özel)', '0–5.000 alıcı bandında', 'Alıcı (${alicilar.length})', 'Biri eksikse o alıcı değildir'])
    assert.ok(h.includes(k), `korunan "${k}" kayboldu`);
  assert.ok(h.includes('Tek müşteri, tek acı') && h.includes('tek müşteri → acı') && !/[Tt]ek alıcı/.test(h));
});

test('4 · kur_portal son katmanı (basımsız) · Recla\'nın aday robotu adı · sözlük adları içerik özetiyle aynı', () => {
  // basımsız (denetçi #173 B1, hermetik CI): kur_portal içe aktarılmaz (ölçüm kökünü okur); son katmanın kaynakta yerinde olduğu metinden,
  // çevirinin kendisi alici_geri'nin aynı işleviyle ölçülür
  const kaynak = oku('tools/kur/kur_portal.py');
  assert.ok(/doc = _alici_geri\(doc\)/.test(kaynak) && /return alici_geri\.cevir\(doc\)\[0\]/.test(kaynak), 'kur_portal son katmanı yok');
  const o = py(`import alici_geri as A
print(json.dumps(A.cevir("<p>kurumsal alıcının dili</p>")[0]))`);
  assert.equal(o, '<p>kurumsal müşterinin dili</p>');
  for (const f of ['tools/kur/kur_hareket.py', 'tools/kur/kur_ortak.py']) assert.ok(oku(f).includes('"musteri-bulma": ("müşteri bulma probotu"'), f);   // DKS §AW: tek ad
  assert.ok(oku('robots/index.html').includes('"musteri-bulma": ["müşteri bulma probotu"'), 'robots ad sözlüğü tek ad değil');
  const s = py(`import pathlib, ka22_cumle as C
bad = []
for p in sorted(pathlib.Path("_dil").glob("*.js")):
    tr, en = C._oku_dil(p.stem)
    if C._yaz_dil(tr, en)[0] != p.stem: bad.append(p.stem)
print(json.dumps(bad))`);
  assert.deepEqual(s, [], 'içeriği değişip adı güncellenmeyen sözlük');
});

test('5 · KIRMIZI: #170 tabanı alıcı artığını taşır; korumasız çevirici ileti alıcısını da değiştirir', (t) => {
  let eski;
  try { eski = execSync(`git -C "${KOK}" show ${ONCE}:cevap/musteri-kacagi-teshisi/index.html`, { maxBuffer: 1 << 26 }).toString(); } catch { t.skip('git geçmişi yok'); return; }
  const o = py(`import alici_geri as A
s = sys.stdin.read() if False else ${JSON.stringify(eski)}
y, d = A.cevir(s)
A.KORUNAN.clear()
print(json.dumps([len(d), A.cevir("her alıcıya özel")[0]], ensure_ascii=False))`);
  assert.ok(o[0] >= 5, `taban sayfada bulunan alıcı ${o[0]}`);
  assert.equal(o[1], 'her müşteriye özel');
});
