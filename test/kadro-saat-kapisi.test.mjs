// =============================================================================
// /robots/kadro sıra kapısı saatten bağımsız (V22 · 6 Eki): kur_kadro.hiyerarsi_kapisi robot adını alt dize arıyordu; ölçüm
// cümlesi "… saat 00:06. Robotların …" / "06:36. Robotların" "6. Robot" adını içeriyor sayılıyor, basım "tepeden önce başka robot
// adı: ['6. Robot']" ile duruyordu (dakikası 6 ile biten her ölçümde). Onarım prototip/tek-son 6f94d891'den: rakamla başlayan adın
// önünde rakam olmamalı. Gerçek envanter (tools/kur/envanter-son.json) ölçüm anı değiştirilerek basılır.
// Kapı üç yerde aynı kuralla (kur_kadro._ad_yeri): tepe kontrolü · araç sırası kontrolü · sayfa_sira_kapisi (kur_r /robots ve
// /robots/kadro basımı); test/robots-envanter.test.mjs aynı kuralı JS'te (adYeri). Gerçek basım yolu: kur_r geçici köke
// (RECLA_SINA_KOK ile robots-envanter de o kökü denetler). Testin kendi mkdtemp kökleri after() ile kaldırılır (yalnız o tam yollar).
// KA22 (#162, 12 Eki) sonrası gerçek basım yolu = yayın zinciri (19 Eki onarımı; 13-19 Eki canlı koşuda 3 test ENOENT ile kırmızıydı):
// (1) kur_r taşınan eski sayfayı old/'a basar (ka22_yol.yol, RECLA_HEDEF ile aynı yol; robots-envanter k22Eski ile old/'da arar) ·
// (2) X zincirinin metin adımı kur_kelime (--bas'ın dönüşümü: donustur + prototip_html; DKS §AI1 · test/_arsiv-ka22/ESLEME.md
// "robots-envanter · kelime katmanı"). Arşivdeki _arsiv/old/robots.html (EK 14 öncesi yayımlı old/robots.html) bu iki adımın çıktısıdır; robots-envanter beklentisi de (katman()).
// Kırmızı örnek: düz kök (old/ yok) → ENOENT · kelime katmansız ham basım → beklenti sapması.
//   node --test test/kadro-saat-kapisi.test.mjs
// Fikstür (12 Eki, KAPI-163): Python alt süreçleri envanter.ic_govdeler()'i canlı diskten (~/Documents/$/Bilinc + Robotlar)
// değil depo içi test/fikstur/envanter-kok'tan okur (RECLA_ENVANTER_KOK); başka oturumun dosyası testi kıramaz. Ölçüt aynı.
// CANLI ÖLÇÜM TESTLERİ (12 Eki, DKS §AQ, #167 denetçi): "gerçek basım yolu" 3 testi + kırmızı testin basım kısmı + KA22 kırmızı
// örneği (19 Eki) kur_r'ı koşar; kur_r, kur_ortak.olcum()/kur_log/kur_karne ile RECLA_OLCUM_KOK (~/Documents/$) altındaki Robotlar
// kayıtlarını, kartları ve OLGULAR.md'yi CANLI okur (asgari fikstür taşımıyor: ~63 bin kayıt dosyası). Bu 5 test yalnız RECLA_CANLI_BASIM=1
// iken koşar; varsayılan koşu "atlandı: 5, sebep: …" satırını basar (sessiz atlama yok). Zorunlu koşu: github_araci yol tetikli kapı
// (tools/kur/** · ölçüm/basım/sızıntı dosyaları) + gece takvimi. Öbür 6 test hermetik (canlı disk okuması 0).
// =============================================================================
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { k22Eski, k22Yeni } from './_ka22.mjs';

const KOK = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const FIKSTUR = path.join(KOK, 'test', 'fikstur', 'envanter-kok');
const ORTAM = (ek = {}) => ({ ...process.env, RECLA_ENVANTER_KOK: FIKSTUR, ...ek });
const CANLI = process.env.RECLA_CANLI_BASIM === '1';
const CANLI_SEBEP = 'canlı ölçüm testi: kur_r basımı RECLA_OLCUM_KOK (~/Documents/$) altındaki Robotlar kayıtlarını, kartları ve OLGULAR.md\'yi okur; RECLA_CANLI_BASIM=1 ile koşar (github_araci yol tetikli kapı + gece takvimi)';
if (!CANLI) console.log(`atlandı: 5, sebep: ${CANLI_SEBEP}`);
const py = (kod) => {
  const r = spawnSync('python3', ['-c', kod], { cwd: KOK, encoding: 'utf8', env: ORTAM() });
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

test('kırmızı (araç sırası kapısı): 6. Robot araçlardan önce taşınınca, ölçüm saati 06:36 iken de durur', () => {
  const s = py(GIRIS + `
v["an"] = an("06:36")
h = K.sina_html(v, ham=True)
assert "saat 06:36. Robot" in h
b = h.rindex("<div", 0, h.index('data-numarali="robot-6"'))
e = h.index("</div>", h.index("</p>", b)) + len("</div>")
bozuk = (h[:b] + h[e:]).replace('<section class="bolum" id="araclar"', h[b:e] + '<section class="bolum" id="araclar"', 1)
print(json.dumps([dene(lambda: K.hiyerarsi_kapisi(h)), dene(lambda: K.hiyerarsi_kapisi(bozuk))], ensure_ascii=False))`);
  assert.equal(s[0], 'geçti');
  assert.match(s[1], /6\. Robot araçlardan sonra/);
});

const GECICI = [];   // yalnız bu testin mkdtempSync'ten dönen tam yolları
after(() => { for (const k of GECICI) rmSync(k, { recursive: true, force: true }); });

// Gerçek basım yolu: kur_r.py (/robots + /robots/kadro; sayfa_sira_kapisi dahil) ölçüm anı değiştirilmiş envanterle geçici köke basar.
// KA22 yayın zinciri (başlık notu): kur_r → old/ (ka22_yol) → kelime katmanı. Üçüncü argüman 'ham': katman atlanır (kırmızı örnek).
// kur_kelime --bas'ın kalan() durdurması burada koşmaz (katmanın kendi kapısı: kur_kelime --sina · test/f5-musteri): DKS §AW adı
// "Müşteri bulma robotu" donustur'da korunur, kalan() onu yine sayıyor (19 Eki taze basımda 9 + 2).
const KUR_R = `
import sys, json, runpy, pathlib, io, contextlib
kok, saat = pathlib.Path(sys.argv[1]), sys.argv[2]
ham = sys.argv[3:] == ["ham"]
sys.path.insert(0, 'tools/kur'); import kur_kadro as K, ka22_yol as K22
_oku = K.oku
def oku(*a, **k):
    v = _oku(*a, **k); v["an"] = v["an"][:11] + saat + v["an"][16:]; return v
K.oku = oku
(kok / "tools/kur").mkdir(parents=True, exist_ok=True)
(kok / "tools/kur/envanter-son.json").write_text(json.dumps(oku(), ensure_ascii=False), encoding="utf-8")
sys.argv = ["kur_r.py", str(K22.yol(kok, "robots.html"))]
with contextlib.redirect_stdout(io.StringIO()):
    runpy.run_path("tools/kur/kur_r.py", run_name="__main__")
if not ham:
    import kur_kelime as KK
    KK.sorgu_topla()
    for r in ("robots.html", "robots/kadro/index.html"):
        p = K22.yol(kok, r)
        p.write_text(KK.prototip_html(KK.donustur(p.read_text(encoding="utf-8"), K22.rel(r))[0]), encoding="utf-8")
`;
for (const saat of ['00:06', '06:36', '23:56']) {
  test(`gerçek basım yolu ${saat}: kur_r /robots + /robots/kadro basar, robots-envanter o basımda yeşil`, { skip: CANLI ? false : CANLI_SEBEP }, () => {
    const kok = mkdtempSync(path.join(os.tmpdir(), `kadro-saat-${saat.replace(':', '')}-`));
    GECICI.push(kok);
    const r = spawnSync('python3', ['-c', KUR_R, kok, saat], { cwd: KOK, encoding: 'utf8', env: ORTAM() });
    assert.equal(r.status, 0, (r.stderr || '').split('\n').slice(-3).join('\n'));
    // /robots'ta sahte alarmı doğuran cümle ("saat 06:36. Robotların"), /robots/kadro'da ölçüm saati basılı
    for (const [d, iz] of [['robots.html', `saat ${saat}. Robot`], ['robots/kadro/index.html', `saat ${saat}`]]) {
      assert.ok(readFileSync(path.join(kok, k22Eski(d)), 'utf8').includes(iz), `${k22Eski(d)}: "${iz}" basılı değil`);
    }
    // NODE_TEST_CONTEXT üst koşucudan miras kalırsa alt `node --test` TAP basmaz ve kırığı bildirmez (mutant M8 yeşil kalıyordu).
    const { NODE_TEST_CONTEXT, ...ortam } = process.env;
    const t = spawnSync(process.execPath, ['--test', '--test-reporter=tap', 'test/robots-envanter.test.mjs'],
      { cwd: KOK, encoding: 'utf8', env: { ...ortam, RECLA_SINA_KOK: kok } });
    assert.match(t.stdout, /^# pass [1-9]/m, t.stdout.slice(-800));
    const kirik = (t.stdout.match(/^not ok .*/gm) || []);
    assert.deepEqual(kirik, [], t.stdout.slice(-1500));
    assert.equal(t.status, 0);
  });
}

// Kırmızı (KA22 sonrası iki kırık hâl, 19 Eki; onarımdan önceki canlı koşu bunlardı): (1) eski beklenti: kelime katmansız ham kur_r basımı
// old/'da → robots-envanter beklenti sapmasıyla durur, ENOENT değil (19 Eki ölçümü 10 sapma; üç katman parçası: iç terim · unvan · kaynak alanı
// adı) · (2) eski yol: aynı basım KA22 öncesi düz kökte (old/ yok) → robots-envanter ENOENT ile durur.
test('kırmızı (canlı basım): kelime katmansız ham basım beklenti sapmasıyla, KA22 öncesi düz kök ENOENT ile robots-envanter\'de durur', { skip: CANLI ? false : CANLI_SEBEP }, () => {
  const kok = mkdtempSync(path.join(os.tmpdir(), 'kadro-saat-ham-')); GECICI.push(kok);
  const r = spawnSync('python3', ['-c', KUR_R, kok, '23:56', 'ham'], { cwd: KOK, encoding: 'utf8', env: ORTAM() });
  assert.equal(r.status, 0, (r.stderr || '').split('\n').slice(-3).join('\n'));
  const { NODE_TEST_CONTEXT, ...ortam } = process.env;
  const sina = (k) => spawnSync(process.execPath, ['--test', '--test-reporter=tap', 'test/robots-envanter.test.mjs'],
    { cwd: KOK, encoding: 'utf8', env: { ...ortam, RECLA_SINA_KOK: k } });
  const t1 = sina(kok);
  assert.notEqual(t1.status, 0, 'kelime katmansız ham basım robots-envanter\'de yeşil kaldı');
  assert.doesNotMatch(t1.stdout, /ENOENT/, 'ham basım bulunamadı (ENOENT): kırmızı beklentiden değil yoldan');
  for (const iz of [/tetik etiketi: "Tetik etiketi/, /sıra: ilk anılış The Reader/, /kaynak alanı [a-z-]+ \d+ yok/]) assert.match(t1.stdout, iz, t1.stdout.slice(-1500));
  const duz = mkdtempSync(path.join(os.tmpdir(), 'kadro-saat-duz-')); GECICI.push(duz);
  for (const d of ['robots.html', 'robots/kadro/index.html', 'tools/kur/envanter-son.json']) {
    mkdirSync(path.dirname(path.join(duz, d)), { recursive: true });
    copyFileSync(path.join(kok, k22Eski(d)), path.join(duz, d));
  }
  const t2 = sina(duz);
  assert.notEqual(t2.status, 0, 'düz kökteki basım robots-envanter\'de yeşil kaldı');
  assert.match(t2.stdout, /ENOENT[^\n]*old\/robots\.html/, t2.stdout.slice(-800));
});

// Fikstür (KAPI-163): tarayıcı yalnız depo içi kökü görür; HOME boş bir köke çevrilse de sonuç aynı (canlı disk okuması 0).
test('fikstür: ic_govdeler yalnız depo içi kökten · kural dalları (sayılan 3 · sayılmayan 4) · HOME boşken aynı', () => {
  const bos = mkdtempSync(path.join(os.tmpdir(), 'kadro-home-')); GECICI.push(bos);
  const kod = `import sys, json; sys.path.insert(0, 'tools/kur'); import envanter as E
print(json.dumps({"kok": str(E.KOK), "govde": sorted(E.ic_govdeler())}))`;
  const r = spawnSync('python3', ['-c', kod], { cwd: KOK, encoding: 'utf8', env: ORTAM({ HOME: bos }) });
  assert.equal(r.status, 0, r.stderr);
  const v = JSON.parse(r.stdout.trim());
  assert.equal(v.kok, FIKSTUR);
  assert.deepEqual(v.govde, ['12-ornek-standardi', 'ornek-plan-sonuc', 'ornek-robot-notu']);
});

// Kırmızı örnek yardımcıları: envanterdeki ilk tireli görev adı parçası ve onu iç dosya adı kuralına uyduran biçim
const KIRLI_AD = `import sys, json, re; sys.path.insert(0, 'tools/kur'); import envanter as E
v = json.load(open('tools/kur/envanter-son.json', encoding='utf-8'))
for g in v.get('gorev_robotlari') or []:
    a = g.get('ad') if isinstance(g, dict) else g
    for w in (a or '').replace(':', ' ').replace('(', ' ').replace(')', ' ').replace(',', ' ').replace(';', ' ').split():
        if '-' in w and len(E.katla(w)) >= 6 and not E._DOSYA_ADI.fullmatch(w) and E.katla(w) not in E._IC_GOVDE_SERBEST:
            print(json.dumps({"ad": a, "parca": w})); raise SystemExit
`;
const ICDOSYA = (parca) => parca.toUpperCase().replace(/[^A-Z0-9-]/g, (c) => ({ 'Ş': 'S', 'Ç': 'C', 'Ğ': 'G', 'Ü': 'U', 'Ö': 'O', 'İ': 'I', 'I': 'I' }[c] || 'X'));

// Kırmızı (KAPI-163'ün kendisi): fikstüre envanterdeki bir görev adının iç dosyası düşerse ad süzgeçte ████ olur (hermetik test);
// aynı kirli kökle kur_r basımı ad kapısında durur (canlı basım testi, RECLA_CANLI_BASIM=1). Temiz kökle basım yeşil (üç saat testi).
test('kırmızı: fikstürde iç ad sızıntısı (görev adıyla aynı iç dosya) → süzgeç gizler (hermetik)', () => {
  const kirli = mkdtempSync(path.join(os.tmpdir(), 'kadro-fikstur-kirli-')); GECICI.push(kirli);
  const ad = KIRLI_AD;
  const a = spawnSync('python3', ['-c', ad], { cwd: KOK, encoding: 'utf8', env: ORTAM() });
  assert.equal(a.status, 0, a.stderr);
  const { ad: gorev, parca } = JSON.parse(a.stdout.trim());
  // iç dosya adı kuralına uyan biçim: BÜYÜK harfle (≥3) ve aynı tireli gövde
  const dosya = ICDOSYA(parca);
  spawnSync('cp', ['-R', FIKSTUR + '/.', kirli]);
  writeFileSync(path.join(kirli, 'Bilinc', 'orkestra', dosya + '.md'), '');
  const s = spawnSync('python3', ['-c', `import sys, json; sys.path.insert(0, 'tools/kur'); import envanter as E
print(json.dumps([E.suz(${JSON.stringify(gorev)})[0], E.suz(${JSON.stringify(gorev)}, govde=E.ic_govdeler(__import__('pathlib').Path(${JSON.stringify(FIKSTUR)})))[0]]))`],
    { cwd: KOK, encoding: 'utf8', env: ORTAM({ RECLA_ENVANTER_KOK: kirli }) });
  assert.equal(s.status, 0, s.stderr);
  const [kirliSonuc, temizSonuc] = JSON.parse(s.stdout.trim());
  assert.ok(kirliSonuc.includes('████'), `kirli fikstür gizlemedi: ${kirliSonuc}`);
  assert.ok((kirliSonuc.match(/████/g) || []).length > (temizSonuc.match(/████/g) || []).length, `kirli fikstür temizden fazla gizlemeli: ${temizSonuc} → ${kirliSonuc}`);
});

test('kırmızı (canlı basım): kirli fikstürle kur_r basımı ad kapısında durur', { skip: CANLI ? false : CANLI_SEBEP }, () => {
  const kirli = mkdtempSync(path.join(os.tmpdir(), 'kadro-fikstur-kirli-b-')); GECICI.push(kirli);
  spawnSync('cp', ['-R', FIKSTUR + '/.', kirli]);
  const ad = spawnSync('python3', ['-c', KIRLI_AD], { cwd: KOK, encoding: 'utf8', env: ORTAM() });
  assert.equal(ad.status, 0, ad.stderr);
  writeFileSync(path.join(kirli, 'Bilinc', 'orkestra', ICDOSYA(JSON.parse(ad.stdout.trim()).parca) + '.md'), '');
  // uçtan uca: kirli kökle basılan /robots + /robots/kadro, robots-envanter'de kırmızı
  const kok = mkdtempSync(path.join(os.tmpdir(), 'kadro-saat-kirli-')); GECICI.push(kok);
  const r = spawnSync('python3', ['-c', KUR_R, kok, '23:56'], { cwd: KOK, encoding: 'utf8', env: ORTAM({ RECLA_ENVANTER_KOK: kirli }) });
  if (r.status === 0) {
    const { NODE_TEST_CONTEXT, ...ortam } = process.env;
    const t = spawnSync(process.execPath, ['--test', '--test-reporter=tap', 'test/robots-envanter.test.mjs'],
      { cwd: KOK, encoding: 'utf8', env: { ...ortam, RECLA_SINA_KOK: kok } });
    assert.match(t.stdout, /^not ok /m, 'kirli fikstürle basım robots-envanter\'de yeşil kaldı (kapı sızıntıyı görmedi)');
    assert.doesNotMatch(t.stdout, /ENOENT/, 'robots-envanter basımı bulamadı (ENOENT): kırmızı sızıntıdan değil yoldan (13-19 Eki boş geçiş)');
  } else {
    // basım daha erken durur: kur_kadro ad kapısı süzülmemiş adı görür ("ad kapısı … BASILMADI")
    assert.match(r.stderr || '', /ad kapısı: yayındaki ad süzülmemiş[\s\S]*BASILMADI/, 'kirli fikstürle basım beklenmeyen biçimde düştü: ' + (r.stderr || '').slice(-300));
  }
});
