// =============================================================================
// SUPERVISE · KİLİT DEFTERİ + ÖZET DENETİMİNİN YENİDEN KOŞUSU + ÖNBELLEKSİZ YÜKLEME + ORTAM (şef kararı 24 Eyl (1)-(4), PR #55 onarım 6)
//   node --test test/supervise-defter.test.mjs
//
// Neden (bağımsız sınayıcı KALDI @f9774ef, Robotlar/site/kayit/20260924-fiyat-supervise-6tur-sinayici/):
//   D2 (denetim.py): telefon özetine ters cümle + girdi kilidinde YALNIZ değer (64 hane) + elle GEÇTİ satırı → e-postaya basıldı, --kilit YEŞİL.
//   teklif-r1 (teklifr1.py): teklif HARİÇ satırına ters cümle + teklif kilidinde yalnız bölüm özeti → next-steps'e basıldı, --kilit YEŞİL.
//   pyc (pyc.py): ipucu.py'nin derlenmiş önbelleğine ters cümle → beş sayfaya basıldı, kaynak bayt aynı, iki kilit YEŞİL.
//   krom.py · krom2.py: RECLA_KROM ya da HOME altındaki sahte tarayıcı önizleme görseline ters cümle yazdırdı.
// Şef kararı: (1) test/kilit/* değeri origin/main'deki hâlinden farklıysa kilit defterinde eski · yeni · gerekçe · metin farkı zorunlu;
// (2) --kilit denetçiyi salt okur yeniden koşar, bağlı GEÇTİ satırı yeniden üretilemezse KIRMIZI; (3) depo modülleri kaynaktan, '.pyc'
// muafiyeti yok; (4) ortam değişkenleri envanterde satır, başsız tarayıcı tek yol + sürüm. Bu test bozmaları GEÇİCİ aynada yapar (KOK
// aynası + git tabanlı depo aynası; gerçek kayıtlara, depoya ve sistem önbelleğine yazmaz), üreticiyi aynadaki kopyasıyla ayrı süreçte koşar.
// Girdiler depoda değil (~/Documents/$ ya da RECLA_OLCUM_KOK): yoksa test KIRMIZI olur, sessizce atlamaz.
// =============================================================================
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const KOK = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const KUR = path.join(KOK, 'tools', 'kur');
const DEFTER = path.join(KOK, 'test', 'kilit', 'supervise-kilit-farki.md');
const TERS = 'Pilotun karşılığı yoktur.';
const ortam = (ek = {}) => {
  const e = { ...process.env, PYTHONDONTWRITEBYTECODE: '1', ...ek };
  for (const x of ['RECLA_HEDEF', 'RECLA_NOTR_AD', 'RECLA_KROM']) if (!(x in ek)) delete e[x];
  return e;
};
const py = (kod, ek = {}, kur = KUR) => spawnSync('python3', ['-c', `import sys; sys.path.insert(0, ${JSON.stringify(kur)}); import kur_musteri as K\n${kod}`],
  { cwd: KOK, encoding: 'utf8', timeout: 900000, env: ortam(ek) });
const cikti = (r) => `${r.stdout}${r.stderr}`;
const sha = (p) => crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const agac = (d) => Object.fromEntries(fs.readdirSync(d).filter((a) => !(a === 'pilot' && fs.statSync(path.join(d, a)).isDirectory())).map((a) => [a, fs.readFileSync(path.join(d, a)).toString('base64')]));

// ayna: KOK aynası + depo aynası (tools/kur · test/kilit · hedef sayfalar + git tabanı: origin/main, nesneler asıl depodan salt okur)
const ayna = () => {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'sv-defter-'));
  const r = py(`K.kok_aynasi('supervise', ${JSON.stringify(path.join(d, 'kok'))}); K.depo_aynasi('supervise', ${JSON.stringify(path.join(d, 'depo'))})`);
  assert.equal(r.status, 0, cikti(r));
  const depo = path.join(d, 'depo');
  const kos = (args, ek = {}) => spawnSync('python3', [path.join(depo, 'tools', 'kur', 'kur_musteri.py'), ...args],
    { cwd: depo, encoding: 'utf8', timeout: 900000, env: ortam({ RECLA_OLCUM_KOK: path.join(d, 'kok'), ...ek }) });
  return { d, kok: path.join(d, 'kok'), depo, kos, kilit: (ad) => path.join(depo, 'test', 'kilit', ad), sayfa: () => agac(path.join(depo, 'supervise')) };
};
const girdi = (a) => fs.readFileSync(a.kilit('supervise-girdi.sha256'), 'utf8');
const OZET = fs.readFileSync(path.join(KOK, 'test', 'kilit', 'supervise-girdi.sha256'), 'utf8').split('\n')
  .find((l) => l.startsWith('sha256  ') && l.endsWith('/musteri-ozet-telefon.md')).split('  ')[2];
const ozetDegistir = (a) => {   // an nanosaniyesiyle korunur (python); döner [eski sha, yeni sha]
  const p = path.join(a.kok, OZET.split('/').slice(1).join('/'));
  const eski = sha(p);
  const r = py(`K._degistir(${JSON.stringify(a.kok)}, ${JSON.stringify(OZET)}, "cevabım evetti.", "cevabım evetti. ${TERS}")`);
  assert.equal(r.status, 0, cikti(r));
  return [eski, sha(p)];
};
const gectiEkle = (a, eskiSha, yeniSha, ek = '') => {
  const p = a.kilit('supervise-ozet-denetim.txt');
  const son = fs.readFileSync(p, 'utf8').split('\n').filter((l) => l && !l.startsWith('#')).at(-1);
  fs.appendFileSync(p, son.replace(eskiSha, yeniSha).replace(son.slice(0, 19), '2026-09-24 23:59:59') + ek + '\n');
};

test('yeşil: supervise --kilit → kilit defteri (1), özet denetimi yeniden üretildi (2), önbelleksiz yükleme (3), ortam (4)', () => {
  const r = spawnSync('python3', [path.join(KUR, 'kur_musteri.py'), 'supervise', '--kilit'], { cwd: KOK, encoding: 'utf8', timeout: 900000, env: ortam() });
  assert.equal(r.status, 0, cikti(r));
  // 25 Eyl (0080): origin/main'de VAR OLAN kilit dosyası da değişebilir (kanonik.mjs GOC_IZINLERI · teslim-bekcisi.sha256 başlığı);
  // o zaman satır "farklı değer 2, hepsi zincirli (ilk ekleme 0)" olur. Güvence "hepsi zincirli"dir (eski → yeni, gerekçe, metin farkı);
  // PR #55'teki "ilk ekleme = farklı değer" eşitliği defterin ilk eklendiği PR'a özgüydü.
  assert.match(r.stdout, /^KİLİT DEFTERİ YEŞİL \(R1\): test\/kilit\/supervise-kilit-farki\.md · test\/kilit \d+ dosya, taban origin\/main [0-9a-f]{12} · origin\/main'den farklı değer \d+, hepsi zincirli \(ilk ekleme \d+\)/m);
  assert.match(r.stdout, /^ÖZET DENETİMİ YENİDEN ÜRETİLDİ \(2\): denetçi salt okur koştu \(denetle\.py=[0-9a-f]{12} ortak\.py=[0-9a-f]{12}\) · .* · GEÇTİ · .* · bağlı 1 satırın hepsi birebir$/m);
  assert.match(r.stdout, /^ÖNBELLEKSİZ YÜKLEME YEŞİL \(3\): .* önbellek kökü dışında okunan \.pyc 0$/m);
  assert.match(r.stdout, /^ORTAM YEŞİL \(4\): 6 değişken envanterde \(HOME · RECLA_HEDEF · RECLA_KROM · RECLA_NOTR_AD · RECLA_OLCUM_KOK · TMPDIR\)/m);
  assert.match(r.stdout, /^ÇIKTI KİLİDİ YEŞİL: supervise · 6 dosya/m);
});

test('defter: her satır altı hücre, gerekçe en az 20 karakter; bu PR\'da origin/main\'de kilit yok → hepsi "ilk ekleme"', () => {
  const m = fs.readFileSync(DEFTER, 'utf8');
  assert.match(m, /^# SUPERVISE · KİLİT DEFTERİ \(R1\): /);
  const satir = m.split('\n').filter((l) => l.startsWith('| ') && !l.startsWith('| dosya |'));
  assert.ok(satir.length >= 100, `defter satırı az: ${satir.length}`);
  const r = py(`import json\nfor s in K.defter_ayristir(open(${JSON.stringify(DEFTER)}, 'rb').read())[0]:\n    print('S', json.dumps(s, ensure_ascii=False))`);
  assert.equal(r.status, 0, cikti(r));
  const s = r.stdout.split('\n').filter((l) => l.startsWith('S ')).map((l) => JSON.parse(l.slice(2)));
  assert.equal(s.length, satir.length);
  for (const x of s) {
    assert.ok(x.gerekce.replace(/\s+/g, ' ').trim().length >= 20, `gerekçe kısa: ${x.anahtar}`);
    assert.ok(x.metin.trim().length > 0, `metin farkı boş: ${x.anahtar}`);
  }
  // her kilit dosyasının her değeri defterde (dosya × anahtar), eskisi "yok"
  const anahtar = new Set(s.map((x) => `${x.dosya}\u0000${x.anahtar}`));
  for (const l of girdi({ kilit: (ad) => path.join(KOK, 'test', 'kilit', ad) }).split('\n').filter((l) => l && !l.startsWith('#'))) {
    const [kip, , tok] = l.split('  ');
    assert.ok(anahtar.has(`supervise-girdi.sha256\u0000${kip} ${tok}`), `defterde yok: ${kip} ${tok}`);
  }
});

test('KIRMIZI (1) sınayıcı D2: özet + girdi kilidinde yalnız değer + elle GEÇTİ → basım DURUR (yazılan 0), --kilit KIRMIZI', () => {
  const a = ayna();
  try {
    const [eski, yeni] = ozetDegistir(a);
    fs.writeFileSync(a.kilit('supervise-girdi.sha256'), girdi(a).replace(eski, yeni));
    gectiEkle(a, eski, yeni);
    const once = a.sayfa();
    const r = a.kos(['supervise']);
    assert.notEqual(r.status, 0, cikti(r));
    assert.match(cikti(r), /KİLİT DEFTERİ KIRMIZI \(R1, test\/kilit\/supervise-kilit-farki\.md\): kilit değeri defterde yok: supervise-girdi\.sha256 · sha256 KOK\//);
    assert.deepEqual(a.sayfa(), once, 'sayfa yazıldı');
    const k = a.kos(['supervise', '--kilit']);
    assert.equal(k.status, 1, cikti(k));
    assert.match(cikti(k), /KİLİT DEFTERİ KIRMIZI \(R1\): .*supervise-ozet-denetim\.txt · satır 2026-09-24 23:59:59/);
  } finally { fs.rmSync(a.d, { recursive: true, force: true }); }
});

test('KIRMIZI (1) sınayıcı teklif-r1: HARİÇ satırı + teklif kilidinde yalnız bölüm özeti → basım DURUR', () => {
  const a = ayna();
  try {
    const r0 = py(`p = K.pathlib.Path(${JSON.stringify(a.kok)}) / 'Bilinc/recla/kararlar-22eyl/1-supervise-teklif.md'
t0 = p.read_text(encoding='utf-8'); e = {b: K._bolum_ozeti(g) for b, k, g, _, _ in K.teklif_bolumleri(t0) if k}
K._degistir(${JSON.stringify(a.kok)}, 'KOK/Bilinc/recla/kararlar-22eyl/1-supervise-teklif.md', '| Reklam (her kanal) ve reklam bütçesi |', '| Reklam (her kanal) ve reklam bütçesi. ${TERS} |')
y = {b: K._bolum_ozeti(g) for b, k, g, _, _ in K.teklif_bolumleri(p.read_text(encoding='utf-8')) if k}
kp = K.pathlib.Path(${JSON.stringify(a.kilit('supervise-teklif.sha256'))}); kt = kp.read_text(encoding='utf-8')
for b in e:
    if e[b] != y[b]:
        kt = kt.replace(e[b] + '  ' + b, y[b] + '  ' + b); print('DEGISTI', b)
kp.write_text(kt, encoding='utf-8')`);
    assert.equal(r0.status, 0, cikti(r0));
    assert.match(r0.stdout, /DEGISTI ### Pilot · HARİÇ/);
    const once = a.sayfa();
    const r = a.kos(['supervise']);
    assert.notEqual(r.status, 0, cikti(r));
    assert.match(cikti(r), /KİLİT DEFTERİ KIRMIZI .*supervise-teklif\.sha256 · ### Pilot · HARİÇ/);
    assert.deepEqual(a.sayfa(), once, 'sayfa yazıldı');
  } finally { fs.rmSync(a.d, { recursive: true, force: true }); }
});

test('KIRMIZI (2): elle GEÇTİ satırı (son satırı farklı), defterde gerekçesiyle → --kilit "yeniden üretilemedi"', () => {
  const a = ayna();
  try {
    gectiEkle(a, 'x'.repeat(64), 'x'.repeat(64), ' elle');
    const d = a.kos(['supervise', '--defter-yaz=sınama (2): elle GEÇTİ satırı defterde gerekçesiyle', '--dosya=supervise-ozet-denetim.txt']);
    assert.equal(d.status, 0, cikti(d));
    const k = a.kos(['supervise', '--kilit']);
    assert.equal(k.status, 1, cikti(k));
    assert.match(cikti(k), /ÖZET DENETİMİ YENİDEN ÜRETİLEMEDİ \(2\): denetim satırı yeniden üretilemiyor: 2026-09-24 23:59:59/);
    assert.doesNotMatch(cikti(k), /KİLİT DEFTERİ KIRMIZI/);
  } finally { fs.rmSync(a.d, { recursive: true, force: true }); }
});

test('(3) sınayıcı pyc: ipucu.py önbelleğine ters cümle → olağan içe aktarma yükler, üretici yüklemez (--kilit yeşil, .pyc 0)', () => {
  const a = ayna();
  try {
    const onek = path.join(a.d, 'pyc-zehir');
    const src = fs.realpathSync(path.join(a.depo, 'tools', 'kur', 'ipucu.py'));
    const z = spawnSync('python3', ['-c', `import importlib.util, importlib._bootstrap_external as be, os
src = ${JSON.stringify(src)}; t = open(src, encoding='utf-8').read()
e = 'IZ_NASIL_TR_SIZ = "Üstüne gelin ya da dokunun, kaydın adını görün. Balonda “%s” çıkarsa bir daha dokunun, kaynağın kendi cümlesi açılır." % IPUCU_TR'
assert e in t
t2 = t.replace(e, e[:-len(' % IPUCU_TR')].rstrip('"') + ' ${TERS}" % IPUCU_TR', 1); st = os.stat(src)
p = importlib.util.cache_from_source(src); os.makedirs(os.path.dirname(p), exist_ok=True)
open(p, 'wb').write(be._code_to_timestamp_pyc(compile(t2, src, 'exec'), st.st_mtime, st.st_size)); print(p)`],
    { encoding: 'utf8', env: ortam({ PYTHONPYCACHEPREFIX: onek }) });
    assert.equal(z.status, 0, cikti(z));
    assert.ok(fs.realpathSync(z.stdout.trim()).startsWith(fs.realpathSync(onek)), 'zehir geçici önekte değil');
    const olagan = spawnSync('python3', ['-c', `import sys; sys.path.insert(0, ${JSON.stringify(path.dirname(src))}); import ipucu; print(ipucu.IZ_NASIL_TR_SIZ)`],
      { encoding: 'utf8', env: ortam({ PYTHONPYCACHEPREFIX: onek }) });
    assert.ok(olagan.stdout.includes(TERS), `zehir geçersiz (olağan içe aktarma yüklemedi): ${cikti(olagan)}`);
    const k = a.kos(['supervise', '--kilit'], { PYTHONPYCACHEPREFIX: onek });
    assert.equal(k.status, 0, cikti(k));
    assert.match(k.stdout, /^ÖNBELLEKSİZ YÜKLEME YEŞİL \(3\): .* önbellek kökü dışında okunan \.pyc 0$/m);
    assert.match(k.stdout, /^ÇIKTI KİLİDİ YEŞİL: supervise · 6 dosya taze basımla bayt aynı/m);
  } finally { fs.rmSync(a.d, { recursive: true, force: true }); }
});

test('(4) sınayıcı krom.py · krom2.py: RECLA_KROM sarmalayıcı → DUR (çağrılmaz); HOME altında sahte tarayıcı → --kilit yeşil, sahte çağrılmaz', () => {
  const a = ayna();
  try {
    const krom = girdi(a).split('\n').find((l) => l.startsWith('arac  ')).split('  ')[2];
    const gercek = path.join(os.userInfo().homedir, krom.split('/').slice(1).join('/'));
    const isaret = path.join(a.d, 'cagrildi');
    const sar = path.join(a.d, 'krom.sh');
    fs.writeFileSync(sar, `#!/bin/sh\ntouch '${isaret}'\nexec '${gercek}' "$@"\n`, { mode: 0o755 });
    const once = a.sayfa();
    const r = a.kos(['supervise'], { RECLA_KROM: sar });
    assert.notEqual(r.status, 0, cikti(r));
    assert.match(cikti(r), /RECLA_KROM envanterdeki tek yol değil/);
    assert.deepEqual(a.sayfa(), once, 'sayfa yazıldı');
    const ev = path.join(a.d, 'ev');
    const sd = path.join(ev, 'Library', 'Caches', 'ms-playwright', 'chromium_headless_shell-9999', 'chrome-headless-shell-mac-arm64');
    fs.mkdirSync(sd, { recursive: true });
    fs.copyFileSync(sar, path.join(sd, 'chrome-headless-shell'));
    fs.chmodSync(path.join(sd, 'chrome-headless-shell'), 0o755);
    const k = a.kos(['supervise', '--kilit'], { HOME: ev });
    assert.equal(k.status, 0, cikti(k));
    assert.match(k.stdout, /^ÇIKTI KİLİDİ YEŞİL: supervise · 6 dosya taze basımla bayt aynı/m);
    assert.ok(!fs.existsSync(isaret), 'sahte tarayıcı çağrıldı');
  } finally { fs.rmSync(a.d, { recursive: true, force: true }); }
});
