// =============================================================================
// SUPERVISE · GİRDİ ENVANTERİ (şef kararı 24 Eyl, PR #55 onarım 5)
//   node --test test/supervise-girdi.test.mjs
//
// Neden (bağımsız sınayıcı KALDI @828f895, Robotlar/site/kayit/20260924-fiyat-supervise-5tur-sinayici/): telefon özeti kaydının
// 1. satırına ya da Konu satırına yazılan ters cümle ("Pilotun karşılığı yoktur.") e-posta sayfasına basılıyordu; bütün kapılar,
// çıktı kilidi ve teklif kilidi YEŞİL. "özet kontrolünden 2 kez geçti" kosu.txt'deki sayıdandı, özete bağlı değildi.
// Şef kararı: bir daha yol yol kovalamak yok, ENVANTER:
//   (1) üreticinin okuduğu her yol test/kilit/supervise-girdi.sha256'da (basımın okuma izinden, --girdi-yaz), ölçüm tablosu
//       test/kilit/supervise-girdi-envanter.md (tools/kur/envanter_olc.py: işaret cümlesi sayfada görünüyor mu);
//   (2) metne ulaşan her girdi (a) kanonik özet kilidinde ya da (b) beyaz listede (ya da depoda, R2); envanter dışı okuma = DUR;
//   (3) "özet kontrolünden N kez geçti" yalnız özetin güncel sha256'sına bağlı denetim satırından;
//   (4) basım anı deterministik: "kaydı yaz, hemen bas" kilidi sahte kırmızıya düşürmez.
// Bu test kayıtları geçici aynada bozar (gerçek kayda ve depoya yazmaz), üreticiyi ayrı süreçte gerçek basım yolunda koşturur.
// Aynayı üreticinin kok_aynasi() kurar (mtime nanosaniyesiyle korunmalı; Node'un utimes'ı nanosaniyeyi korumaz).
// Girdiler depoda değil (~/Documents/$ ya da RECLA_OLCUM_KOK): yoksa test KIRMIZI olur, sessizce atlamaz.
// =============================================================================
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { eski, yeni } from './_ka22.mjs';

const KOK = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const KUR = path.join(KOK, eski('tools'), 'kur');
const KILIT = path.join(KOK, eski('test'), 'kilit', 'supervise-girdi.sha256');
const TABLO = path.join(KOK, eski('test'), 'kilit', 'supervise-girdi-envanter.md');
const DENETIM = path.join(KOK, eski('test'), 'kilit', 'supervise-ozet-denetim.txt');
const ortam = (ek = {}) => { const e = { ...process.env, PYTHONDONTWRITEBYTECODE: '1', ...ek }; if (!('RECLA_HEDEF' in ek)) delete e.RECLA_HEDEF; return e; };
const kos = (args, ek = {}) => spawnSync('python3', [path.join(KUR, 'kur_musteri.py'), ...args], { cwd: KOK, encoding: 'utf8', timeout: 900000, env: ortam(ek) });
const py = (kod, ek = {}) => spawnSync('python3', ['-c', `import sys; sys.path.insert(0, ${JSON.stringify(KUR)}); import kur_musteri as K\n${kod}`],
  { cwd: KOK, encoding: 'utf8', timeout: 900000, env: ortam(ek) });
const cikti = (r) => `${r.stdout}${r.stderr}`;
const agac = (d) => Object.fromEntries(fs.readdirSync(d, { recursive: true }).map((a) => path.join(d, a))
  .filter((p) => fs.statSync(p).isFile()).map((p) => [path.relative(d, p), fs.readFileSync(p).toString('base64')]));

const girdiler = () => fs.readFileSync(KILIT, 'utf8').split('\n').filter((l) => l && !l.startsWith('#')).map((l) => {
  const [kip, deger, ...yol] = l.split('  ');
  return { kip, deger, yol: yol.join('  ') };
});

test('yeşil: supervise --kilit → girdi envanteri, kilit defteri (R1), özet denetimi, çıktı kilidi yeşil ve envanter TAM', () => {
  const r = kos(['supervise', '--kilit']);
  assert.equal(r.status, 0, cikti(r));
  assert.match(r.stdout, /^GİRDİ ENVANTERİ YEŞİL: test\/kilit\/supervise-girdi\.sha256 · \d+ yol \(sha256 \d+ · an 4 · teklif 1 · beyaz 1 · depo \d+ · liste \d+ · kapi 3 · arac 1 · ortam 6\)/m);
  assert.match(r.stdout, /^KİLİT DEFTERİ YEŞİL \(R1\): /m);
  assert.match(r.stdout, /^ÖZET DENETİMİ YEŞİL: telefon özeti sha256 [0-9a-f]{12} · bu baytlara bağlı GEÇTİ 1 /m);
  assert.match(r.stdout, /^ÇIKTI KİLİDİ YEŞİL: supervise · 6 dosya/m);
  assert.match(r.stdout, /^GİRDİ ENVANTERİ TAM: envanterin \d+ satırının hepsi taze basımda okundu .* envanter dışı okuma 0$/m);
});

test('envanter dosyası: biçim, kipler, sha256 64 hex, an nanosaniye; ölçüm tablosu her satırı taşır ve kilitsiz metne ulaşan 0', () => {
  const g = girdiler();
  assert.ok(g.length >= 60, `envanter çok kısa: ${g.length}`);
  const kip = new Set(['sha256', 'an', 'teklif', 'beyaz', 'depo', 'liste', 'kapi', 'arac', 'ortam']);
  for (const x of g) {
    assert.ok(kip.has(x.kip), `bilinmeyen kip: ${x.kip}`);
    assert.match(x.yol, /^(KOK|DEPO|HEDEF|EV|ORTAM|DERS)(\/|$)/, x.yol);
    if (x.kip === 'sha256') assert.match(x.deger, /^[0-9a-f]{64}$/, x.yol);
    if (x.kip === 'an') assert.match(x.deger, /^\d{19}$/, x.yol);
    if (x.kip === 'ortam') assert.match(x.deger, /^(klasör|dosya|ikili):\S+$/, x.yol);
  }
  // onarım 6 (4): başsız tarayıcı TEK yol (desen yok) + sürüm; ortam değişkenleri altısı
  const arac = g.filter((x) => x.kip === 'arac');
  assert.equal(arac.length, 1);
  assert.ok(!arac[0].yol.includes('*'), arac[0].yol);
  assert.match(arac[0].deger, /\d+\.\d+\.\d+\.\d+/);
  assert.deepEqual(g.filter((x) => x.kip === 'ortam').map((x) => x.yol).sort(),
    ['ORTAM/HOME', 'ORTAM/RECLA_HEDEF', 'ORTAM/RECLA_KROM', 'ORTAM/RECLA_NOTR_AD', 'ORTAM/RECLA_OLCUM_KOK', 'ORTAM/TMPDIR']);
  // onarım 7 (a): 'depo' yalnız DEPO/ ve HEDEF/ kökünde; KOK satırları yalnız sha256 · an · teklif · beyaz · liste; desenli satır yalnız koddan
  for (const x of g.filter((y) => y.kip === 'depo')) assert.match(x.yol, /^(DEPO|HEDEF)\//, `KOK ya da EV altında depo satırı: ${x.yol}`);
  for (const x of g.filter((y) => y.yol.startsWith('KOK/'))) assert.ok(['sha256', 'an', 'teklif', 'beyaz', 'liste'].includes(x.kip), `KOK satırı ${x.kip}: ${x.yol}`);
  // 7 Eki (modül öneki): Masters ders dosyası yalnız KİMLİKLE ve yalnız içerik kilidiyle (sha256); klasör yoluyla Masters satırı 0
  for (const x of g.filter((y) => y.yol.startsWith('DERS/'))) {
    assert.equal(x.kip, 'sha256', `DERS satırı ${x.kip}: ${x.yol}`);
    assert.match(x.yol, /^DERS\/[a-z-]+\/[A-Za-z0-9]+\/[^/]+$/, x.yol);
  }
  assert.deepEqual(g.filter((x) => x.yol.startsWith('KOK/Masters/')).map((x) => x.yol), []);
  assert.ok(g.filter((x) => x.yol.startsWith('DERS/')).length >= 10, 'ham ders satırları DERS/ ile değil');
  assert.deepEqual(g.filter((x) => x.yol.includes('*')).map((x) => `${x.kip} ${x.yol}`).sort(), ['depo DEPO/test/kilit/*', 'kapi HEDEF/*.html']);
  // telefon özeti hem içerik hem an kilidinde; teklif bölüm kilidinde; OLGULAR beyaz listede
  const oz = g.filter((x) => x.yol.endsWith('/musteri-ozet-telefon.md')).map((x) => x.kip).sort();
  assert.deepEqual(oz, ['an', 'sha256']);
  assert.deepEqual(g.filter((x) => x.yol.endsWith('/1-supervise-teklif.md')).map((x) => x.kip), ['teklif']);
  assert.deepEqual(g.filter((x) => x.yol.endsWith('/OLGULAR.md')).map((x) => x.kip), ['beyaz']);
  const tablo = fs.readFileSync(TABLO, 'utf8');
  for (const x of g) assert.ok(tablo.includes('`' + x.yol.replaceAll('|', '\\|') + '`'), `tabloda yok: ${x.yol}`);
  assert.match(tablo, /Kilitsiz ulaşan 0\./);
  assert.match(tablo, /Yazım evresi \(gerçek CLI basımı, dokunma kapısı dahil\): çıkış 0, envanter dışı okuma 0\./);
  // metne ulaşan her satırın kilit yolu (a) · (b) · R2
  const satirlar = tablo.split('\n').filter((l) => /^\| \d+ \| `/.test(l));
  assert.equal(satirlar.length, g.length);
  for (const l of satirlar) {
    const h = l.split(' | ');
    if (/evet/.test(h[3])) assert.match(h[5], /^\(a\)|^\(b\)|^R2|^\(4\)/, l.slice(0, 160));
  }
});

// ── kırmızılar: geçici KOK aynası (kok_aynasi), CLI basımı ayrı süreçte, hedef geçici ───────────────────────────────────────
const ayna = () => {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'sv-girdi-'));
  const r = py(`K.kok_aynasi('supervise', ${JSON.stringify(path.join(d, 'kok'))}); K.hedef_aynasi('supervise', ${JSON.stringify(path.join(d, 'hedef'))})`);
  assert.equal(r.status, 0, cikti(r));
  return d;
};
const TERS = 'Pilotun karşılığı yoktur.';
const OZET_YOL = girdiler().find((x) => x.kip === 'sha256' && x.yol.endsWith('/musteri-ozet-telefon.md')).yol;
const yerinde = (d, yol, eski, yeni) => {   // içerik değişir, an nanosaniyesiyle korunur (python)
  const r = py(`K._degistir(${JSON.stringify(path.join(d, 'kok'))}, ${JSON.stringify(yol)}, ${JSON.stringify(eski)}, ${JSON.stringify(yeni)})`);
  assert.equal(r.status, 0, cikti(r));
};

for (const [ad, eski, yeni] of [
  ['sınayıcı oz.py: özet 1. satırına ters cümle', 'cevabım evetti.', `cevabım evetti. ${TERS}`],
  ['sınayıcı oz.py: özet Konu satırına ters cümle', '**Konu:** Görüşme özeti ve sonraki adım:', '**Konu:** Görüşme özeti ve sonraki adım. Pilot sonunda iki çalışma seçeneği sunulur:'],
]) {
  test(`KIRMIZI (içerik kilidi): ${ad} → basım DURUR, hedefe yazılan 0`, () => {
    const d = ayna();
    try {
      yerinde(d, OZET_YOL, eski, yeni);
      const once = agac(path.join(d, 'hedef'));
      const r = kos(['supervise'], { RECLA_OLCUM_KOK: path.join(d, 'kok'), RECLA_HEDEF: path.join(d, 'hedef') });
      assert.notEqual(r.status, 0, cikti(r));
      assert.ok(cikti(r).includes('GİRDİ KİLİDİ KIRMIZI'), cikti(r));
      assert.ok(cikti(r).includes(`girdi değişti: ${OZET_YOL}`), cikti(r));
      assert.deepEqual(agac(path.join(d, 'hedef')), once, 'hedefe dosya yazıldı');
    } finally { fs.rmSync(d, { recursive: true, force: true }); }
  });
}

test('KIRMIZI (an kilidi): özetin yalnız anı değişti → basım DURUR', () => {
  const d = ayna();
  try {
    const r0 = py(`K._an_kaydir(${JSON.stringify(path.join(d, 'kok'))}, ${JSON.stringify(OZET_YOL)}, -600)`);
    assert.equal(r0.status, 0, cikti(r0));
    const r = kos(['supervise'], { RECLA_OLCUM_KOK: path.join(d, 'kok'), RECLA_HEDEF: path.join(d, 'hedef') });
    assert.notEqual(r.status, 0, cikti(r));
    assert.ok(cikti(r).includes(`girdinin anı değişti: ${OZET_YOL}`), cikti(r));
  } finally { fs.rmSync(d, { recursive: true, force: true }); }
});

test('KIRMIZI (yol kümesi): sınayıcı oz.py yönlendirmesi, aynı içerikli kopya → ENVANTER DIŞI OKUMA', () => {
  const d = ayna();
  try {
    const kopya = path.join(d, 'skill-kopya');
    const r0 = py(`import shutil; shutil.copytree(K.MUSTERI['supervise']['skill'], ${JSON.stringify(kopya)}, copy_function=shutil.copy2)`);
    assert.equal(r0.status, 0, cikti(r0));
    const r = py(`K.MUSTERI['supervise']['skill'] = K.pathlib.Path(${JSON.stringify(kopya)})\ns_, N_, v_, a_ = K.uret('supervise')`,
      { RECLA_HEDEF: path.join(d, 'hedef') });
    assert.notEqual(r.status, 0, cikti(r));
    assert.ok(cikti(r).includes('ENVANTER DIŞI OKUMA (uret)'), cikti(r));
  } finally { fs.rmSync(d, { recursive: true, force: true }); }
});

test('KIRMIZI (özet denetim bağı): denetim kaydı başka sha\'ya bağlı → "denetimden sonra değişti"', () => {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'sv-denetim-'));
  try {
    const m = fs.readFileSync(DENETIM, 'utf8');
    const sha = m.split('\n').filter((l) => l && !l.startsWith('#')).at(-1).split('  ')[1];
    const p = path.join(d, 'den.txt');
    fs.writeFileSync(p, m.replaceAll(sha, '0'.repeat(64)));
    const r = py(`K.MUSTERI['supervise']['ozet_denetim'] = K.pathlib.Path(${JSON.stringify(p)})\nK.uret('supervise')`);
    assert.notEqual(r.status, 0, cikti(r));
    assert.ok(cikti(r).includes('telefon özeti denetimden sonra değişti'), cikti(r));
  } finally { fs.rmSync(d, { recursive: true, force: true }); }
});

test('yeşil: bozulmamış ayna → --kilit yeşil (aynı girdi, bayt aynı)', () => {
  const d = ayna();
  try {
    const r = kos(['supervise', '--kilit'], { RECLA_OLCUM_KOK: path.join(d, 'kok'), RECLA_HEDEF: path.join(d, 'hedef') });
    assert.equal(r.status, 0, cikti(r));
    assert.match(r.stdout, /^ÇIKTI KİLİDİ YEŞİL: supervise · 6 dosya/m);
  } finally { fs.rmSync(d, { recursive: true, force: true }); }
});

test('şef kararı (4): "kaydı yaz, hemen bas" (aynı saniye, 0,2 sn önce) yeni kuralla 3/3 yeşil, eski kuralla 3/3 kırmızı', () => {
  const r = py(`import json\nfor e in (False, True):\n    x = K.sina_basim_ani('supervise', 3, eski=e)\n    print('SONUC', json.dumps({'eski': e, 'yesil': sum(1 for y in x if y[0]), 'ayni_saniye': sum(1 for y in x if y[2])}))\n    [print('GECERSIZ', e, y[3]) for y in x if y[2] is not True]`);
  assert.equal(r.status, 0, cikti(r));
  const s = r.stdout.split('\n').filter((l) => l.startsWith('SONUC ')).map((l) => JSON.parse(l.slice(6)));
  // kurulamayan örnek (aynı saniye tutmadı) hükümden ÖNCE adıyla söylenir: eski kural ön koşulsuz yeşil çıkar, kapı arızası sanılmasın
  const gecersiz = r.stdout.split('\n').filter((l) => l.startsWith('GECERSIZ '));
  assert.deepEqual(gecersiz, [], `örnek kurulamadı (sina_basim_ani ön koşulu):\n${gecersiz.join('\n')}`);
  assert.deepEqual(s, [{ eski: false, yesil: 3, ayni_saniye: 3 }, { eski: true, yesil: 0, ayni_saniye: 3 }]);
});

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

// ── onarım 8 (2) (sınayıcı 8. tur, Robotlar/site/kayit/20260924-fiyat-supervise-8tur-sinayici/turevler/yol_sha): belirteç yazımı da üreticininki ──
test('onarım 8 (2): takma yazımlı belirteç (DEPO/.. · HEDEF/.. · KOK/./ · //) "belirteç tutmuyor"; kanonik belirteç ve koddaki liste HEDEF geçer', () => {
  const r = py(`import json, os
gir, _ = K._envanter('supervise')
T = next(t for k, d, t in gir if k == 'sha256' and t.endswith('/musteri-ozet-telefon.md'))
R = T.split('/', 1)[1]
rel = os.path.relpath(os.path.realpath(K.KOK), os.path.realpath(K.DEPO))
def ile(tok):
    return K.girdi_kip_hatalari('supervise', [x for x in gir if not (x[0] == 'sha256' and x[2] == T)] + [('sha256', '0' * 64, tok)])
print('SONUC', json.dumps({'takma': [ile(t) for t in ('DEPO/%s/%s' % (rel, R), 'HEDEF/%s/%s' % (rel, R), 'KOK/./' + R, 'KOK/' + R.replace('/', '//', 1))],
  'kanonik': ile(T), 'liste_hedef': ('liste', '-', 'HEDEF') in gir}, ensure_ascii=False))`);
  assert.equal(r.status, 0, cikti(r));
  const s = JSON.parse(r.stdout.split('\n').find((l) => l.startsWith('SONUC ')).slice(6));
  assert.equal(s.takma.length, 4);
  for (const h of s.takma) {
    assert.equal(h.length, 1, JSON.stringify(h));
    assert.match(h[0], /^belirteç tutmuyor \(onarım 8\): sha256 .* · üretici bu yolu KOK\/.*musteri-ozet-telefon\.md diye yazar/);
  }
  assert.deepEqual(s.kanonik, []);
  assert.equal(s.liste_hedef, true);
});

test('onarım 7 (b): bugünkü envanterin her satırı üreticinin kipinde; KOK kaydı depo satırına düşürülünce "kip tutmuyor"', () => {
  const r = py(`import json
gir, _ = K._envanter('supervise')
T = next(t for k, d, t in gir if k == 'sha256' and t.endswith('/musteri-ozet-telefon.md'))
g2 = [x for x in gir if not (x[0] == 'sha256' and x[2] == T)] + [('depo', '-', T)]
print('SONUC', json.dumps({'bugun': K.girdi_kip_hatalari('supervise', gir), 'dusur': K.girdi_kip_hatalari('supervise', g2),
  'depo': K.girdi_kipi('supervise', 'oku', K.BASE / 'hareket.js')[0], 'kok': K.girdi_kipi('supervise', 'oku', K.belirtec_coz(T))[0]}, ensure_ascii=False))`);
  assert.equal(r.status, 0, cikti(r));
  const s = JSON.parse(r.stdout.split('\n').find((l) => l.startsWith('SONUC ')).slice(6));
  assert.deepEqual(s.bugun, []);
  assert.equal(s.dusur.length, 1);
  assert.match(s.dusur[0], /kip tutmuyor \(onarım 7\): KOK\/.*musteri-ozet-telefon\.md envanterde 'depo', üretici 'sha256' yazar · KOK kaydında tür düşürme/);
  assert.equal(s.depo, 'depo');
  assert.equal(s.kok, 'sha256');
});

// ── 7 Eki 00:14 (modül öneki · fiş 20261007-0054): ham ders dosyası KİMLİKLE (DERS/<kampüs>/<kimlik>/<dosya>) ─────────────────────
// Bekçi modül klasörlerine '(0N) ' öneki ekledi; içerik bayt aynıydı, yol kilidi 'girdi yok' dedi (main supervise 25 kırık). Kural:
// klasör adı, modül sırası ve önek anahtara girmez → aynada modül ve ders klasörü yeniden adlandırılınca --kilit YEŞİL kalır; kimlik
// bozulunca ya da aynı kimlik iki klasörde olunca KIRMIZI (sessiz geçiş yok), hedefe yazılan 0.
const dersGoreli = (tok) => {   // bugünkü çözümün kayıt köküne göre yolu (gerçek Masters; ayna aynı düzende)
  const r = py(`print(K.kok_goreli(${JSON.stringify(tok)}))`);
  assert.equal(r.status, 0, cikti(r));
  return r.stdout.trim();
};
const dersTok = (kimlik) => {
  const t = girdiler().find((x) => x.kip === 'sha256' && x.yol.startsWith('DERS/') && x.yol.split('/')[2] === kimlik);
  assert.ok(t, `envanterde DERS/…/${kimlik} satırı yok`);
  return t.yol;
};
const aynaKilit = (d) => kos(['supervise', '--kilit'], { RECLA_OLCUM_KOK: path.join(d, 'kok'), RECLA_HEDEF: path.join(d, 'hedef') });

test('yeşil (ad değişimi): aynada modül klasörü ve ders klasörü yeniden adlandırılır → --kilit YEŞİL (ders kimlikle bulunur)', () => {
  const d = ayna();
  try {
    const g = dersGoreli(dersTok('UXM1QkBn')).split('/');           // Masters/ai-automation/Live-Captions&Screens/AI Automation/<modül>/…/<ders>/<dosya>
    const kok = path.join(d, 'kok');
    const ders = path.join(kok, eski(...g.slice(0, -1)));
    fs.renameSync(ders, path.join(path.dirname(ders), '(77) Commitment Engineering · yeniden adlandırıldı'));
    const modul = path.join(kok, eski(...g.slice(0, 5)));
    const yeniModul = path.join(path.dirname(modul), '(99) yeni modül adı');
    fs.renameSync(modul, yeniModul);
    assert.ok(!fs.existsSync(path.join(kok, eski(...g))), 'eski yol hâlâ var: sınama geçersiz');
    const r = aynaKilit(d);
    assert.equal(r.status, 0, cikti(r));
    assert.match(r.stdout, /^ÇIKTI KİLİDİ YEŞİL: supervise · 6 dosya/m);
    assert.match(r.stdout, /^GİRDİ ENVANTERİ TAM: /m);
  } finally { fs.rmSync(d, { recursive: true, force: true }); }
});

test('KIRMIZI (kimlik bozuk): aynada dersin kimlik dosyalarında kimlik değişir (içerik aynı) → --kilit ve basım DURUR, hedefe yazılan 0', () => {
  const d = ayna();
  try {
    const tok = dersTok('UlyZHxIs');
    const klasor = path.join(d, 'kok', path.dirname(dersGoreli(tok)));
    assert.ok(!/\*\*Ders kimliği:\*\*/.test(fs.readFileSync(path.join(klasor, '00-DERS.md'), 'utf8')), 'ön koşul: kimlik künyede değil, JSON kimlik dosyasında');
    let degisen = 0;
    for (const ad of ['00-HAM-DERS.json', '00-ALTYAZI-OLCUM.json', '00-SAYFA.json']) {
      const p = path.join(klasor, ad);
      if (!fs.existsSync(p)) continue;
      const m = fs.readFileSync(p, 'utf8');
      if (m.includes('UlyZHxIs')) { fs.writeFileSync(p, m.replaceAll('UlyZHxIs', 'BOZUK000')); degisen++; }
    }
    assert.ok(degisen >= 1, 'ön koşul: kimlik dosyası aynada yok');
    const r = aynaKilit(d);
    assert.notEqual(r.status, 0, cikti(r));
    assert.ok(cikti(r).includes(`ders çözülemedi: ${tok}`), cikti(r));
    const once = agac(path.join(d, 'hedef'));
    const b = kos(['supervise'], { RECLA_OLCUM_KOK: path.join(d, 'kok'), RECLA_HEDEF: path.join(d, 'hedef') });
    assert.notEqual(b.status, 0, cikti(b));
    assert.ok(cikti(b).includes(`ders çözülemedi: ${tok}`), cikti(b));
    assert.deepEqual(agac(path.join(d, 'hedef')), once, 'hedefe dosya yazıldı');
  } finally { fs.rmSync(d, { recursive: true, force: true }); }
});

test('KIRMIZI (iki aday): aynada aynı kimlikli ders başka modüle kopyalanır → --kilit DURUR ("iki aday")', () => {
  const d = ayna();
  try {
    const g = dersGoreli(dersTok('UXM1QkBn')).split('/');
    const ders = path.join(d, 'kok', ...g.slice(0, -1));
    fs.cpSync(ders, path.join(d, 'kok', ...g.slice(0, 4), '(98) kopya modül', 'Commitment Engineering'), { recursive: true });
    const r = aynaKilit(d);
    assert.notEqual(r.status, 0, cikti(r));
    assert.ok(cikti(r).includes('iki aday'), cikti(r));
  } finally { fs.rmSync(d, { recursive: true, force: true }); }
});

test('KIRMIZI (çözücü kılığı): "cozucu" okuması Masters dışında ya da ders içeriği okursa okuma denetimi DURUR', () => {
  const r = py(`import json
dt = K.belirtec_coz(${JSON.stringify(dersTok('UXM1QkBn'))})
kayit = K.pathlib.Path(K.MUSTERI['supervise']['skill']) / 'musteri-ozet-telefon.md'
out = {}
for ad, p in (('masters-disi', kayit), ('ders-icerigi', dt.parent / '02-ALTYAZI.md'), ('kimlik-dosyasi', dt.parent / '00-DERS.md'), ('liste', dt.parent)):
    i0 = len(K._OKUMA)
    with K.cozucu_okumasi():
        (K.os.listdir(p) if p.is_dir() else p.read_bytes())
    out[ad] = K.okuma_denetimi('supervise', K._OKUMA[i0:], 'uret')
print('SONUC', json.dumps(out, ensure_ascii=False))`);
  assert.equal(r.status, 0, cikti(r));
  const s = JSON.parse(r.stdout.split('\n').find((l) => l.startsWith('SONUC ')).slice(6));
  assert.match(s['masters-disi'].join(' '), /ders çözücü okuması Masters dışında: KOK\/Robotlar\//);
  assert.match(s['ders-icerigi'].join(' '), /ders çözücü okuması kimlik dosyası değil: DERS\/ai-automation\/UXM1QkBn\/02-ALTYAZI\.md/);
  assert.deepEqual(s['kimlik-dosyasi'], []);
  assert.deepEqual(s['liste'], []);
});
