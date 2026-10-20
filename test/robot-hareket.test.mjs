// Canlı hareket kapısı: /robots "Canlı hareket" bölümü · /robots/hareket · 0078 · toplayıcı (tools/kur/hareket.py).
//
// Neden (kullanıcı 24 Eyl 19:4x, birebir): "recla.app/robots sayfasi neden calismiyor, yani sayfa aciliyor ama aktif calismiyor
// robotlar tonlarca is yapti, neden kanitlamiyorsun aktif". Ölçüm: sayfa 10:02'de basılıp donmuş, veri yolu 0, CSP connect-src 'self'.
// Bu dosya beş şeyi ölçer:
//   1 · kümeler tek: hareket.py ROBOT/TUR/SONUC/KAYNAK/KANIT/ETIKET = 0078'in CHECK kısıtları ve etiket tohumu
//   2 · toplayıcının ve sayfa üreticisinin kendi kırmızı/yeşil sınaması (sahte müşteri adı · e-posta · jeton → çıktıda 0)
//   3 · okuma yolu aynı köken: rewrite anon anahtarla (JWT rolü anon), CSP connect-src 'self' kalır, sayfada dış adres 0
//   4 · basılı sayfalar anlık dosyayla aynı sayıyı söyler; bölüm "koşu" sayısı basmaz (sayi-esligi kalıplarından ayrı)
//   5 · tarayıcı mantığı: canlı ≤60 dk · durdu >60 dk · bozuk cevap → basılı (vm'de, DOM taklidiyle)
//   6 · PR #60 onarımı (24 Eyl 20:5x): D1 sınama ayrı sayılır · D2 pencere · D3 bozuk kayıt · D4 günlük bağlantısının adı ·
//       D5 boş paket/boş liste "canlı" demez · 0078 okuyucusu sınamayı ayrı sayar (kırmızı örnekler hareket.py --sina'da)
//   8 · H1 + H2 (25 Eyl, fiş Bilinc/recla/kararlar-25eyl/HAREKET-KAYNAKLARI.md:137-138): konuşma kaynağı + gizlilik süzgeci
//       (kırmızı yakalanır, temiz geçer, sınamada yazılan dosya 0) · 0082 kümeleri · working-robots canlı hareket (sahibe göre,
//       "0 sürüyor" yok, son hareket, 60 dk "akış durdu", sonsuz animasyon yok) · portal sözlükleri toplayıcıyla eş
//   9 · 0083 (25 Eyl; kullanıcı: "recla app tum musterilerde olur, tum musteriler de /recla da olur, ama bir baska musteri bir baska
//       musteride olmaz" · "robotlarin gercek logunu paylsalim"): ajan kaynağı (rol · asistan robotu · tuş · jeton · adım logu,
//       sayfalı), görünürlük kuralı (portal metni + sahip etiketi), iki yeni okuma yolu, ajan betiğinin mantığı
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync, mkdtempSync, mkdirSync, rmSync, writeFileSync, chmodSync, realpathSync } from 'node:fs';
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import os from 'node:os';
import path from 'node:path';
import vm from 'node:vm';
import { k22Eski, k22Yeni } from './_ka22.mjs';
import { sinirliSpawnSync } from './_alt-surec.mjs';

const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const oku = (f) => readFileSync(path.join(KOK, k22Eski(f)), 'utf8');
// RECLA_HAREKET_DIS=0: sınıf sayacının ağ isteyen kaynakları (gh) sınamada okunmaz (0088)
const py = (...a) => sinirliSpawnSync('python3', a, { cwd: KOK, encoding: 'utf8', env: { ...process.env, N8N_API_KEY: '', RECLA_HAREKET_DIS: '0' } });
const SOZ = JSON.parse(py('tools/kur/hareket.py', '--sozluk-json').stdout);
// Yalıtım (19 Eki test asılması ölçümü, plan-anlik/20261019-TEST-ASILMASI/SONUC.md): main/--sina alt süreçleri ortam verilmezse
// kullanıcının GERÇEK ~/.claude/projects'ini (7,8 GB) tarar ve gh ile gerçek ağa çıkar: SOZLUK "iyi" durumu 274 sn, --sina 341 sn.
// Boş döküm kökü + DIS=0 + yok log ile 5 sn / 26 sn, testin baktığı çıktı aynı. YALITIM_KAPI alt süreçte bu ortamı ister, yoksa RET.
const BOS_AJAN = mkdtempSync(path.join(os.tmpdir(), 'recla-hareket-ajan-'));
process.on('exit', () => rmSync(BOS_AJAN, { recursive: true, force: true }));
const YALITIK = { RECLA_AJAN_KOK: BOS_AJAN, RECLA_HAREKET_DIS: '0', RECLA_HAREKET_LOG: path.join(BOS_AJAN, 'yok.log') };
const YALITIM_KAPI = `import os, sys, pathlib
_k = pathlib.Path(os.environ.get("RECLA_AJAN_KOK") or pathlib.Path.home() / ".claude" / "projects")
if os.environ.get("RECLA_HAREKET_DIS") != "0" or not _k.is_dir() or any(_k.iterdir()):
    sys.exit("YALITIM RET: sınama gerçek döküm kökünü ya da gh ağını okuyacaktı (RECLA_AJAN_KOK boş dizin + RECLA_HAREKET_DIS=0 ver)")
`;
const MIG = oku('supabase/migrations/0078_robot_hareket.sql');
const MIG82 = oku('supabase/migrations/0082_robot_hareket_sahip.sql');
const MIG83 = oku('supabase/migrations/0083_robot_hareket_ajan.sql');
const MIG88 = oku('supabase/migrations/0088_robot_hareket_sinif.sql');
const ANLIK = JSON.parse(oku('tools/kur/hareket-son.json'));

// Kümenin GEÇERLİ hâli: en son değiştiren migration'dan (0088 → 0083 → 0082 → 0078'in sütun tanımı).
function checkKumesi(sutun) {
  const kalip = new RegExp(`add constraint robot_hareket_${sutun}_check\\s+check \\((?:${sutun} is null or )?${sutun} in \\(([\\s\\S]*?)\\)\\)`);
  const m = MIG88.match(kalip) || MIG83.match(kalip) || MIG82.match(kalip)
    || MIG.match(new RegExp(`\\n\\s+${sutun}\\s+text[^\\n]*check \\(${sutun} in \\(([\\s\\S]*?)\\)\\)`));
  assert.ok(m, `0078/0082/0083: ${sutun} CHECK kümesi okunamadı`);
  return [...m[1].matchAll(/'([^']+)'/g)].map((x) => x[1]).sort();
}

test('1 · kümeler: hareket.py = 0078 + 0082 + 0083 CHECK (robot + rol · tur · sonuc · kaynak · kanit_yolu · sahip · tus · ust)', () => {
  assert.deepEqual(checkKumesi('robot'), [...SOZ.robot, ...SOZ.rol].sort());
  assert.deepEqual(checkKumesi('tur'), [...SOZ.tur].sort());
  assert.deepEqual(checkKumesi('sonuc'), [...new Set([...SOZ.sonuc, ...SOZ.ajan_sonuc])].sort());
  assert.deepEqual(checkKumesi('kaynak'), [...SOZ.kaynak].sort());
  assert.deepEqual(checkKumesi('kanit_yolu'), [...SOZ.kanit].sort());
  assert.deepEqual(checkKumesi('sahip'), [...SOZ.sahip].sort());
  assert.deepEqual(checkKumesi('tus'), [...SOZ.tus].sort());
  assert.deepEqual(checkKumesi('ust'), [...SOZ.ust].sort());
  const adim = MIG83.match(/tur\s+text not null check \(tur in \(([^)]*)\)\)/);
  assert.ok(adim, '0083: adım türü kümesi okunamadı');
  assert.deepEqual([...adim[1].matchAll(/'([^']+)'/g)].map((x) => x[1]).sort(), [...SOZ.adim_tur].sort());
  // 0083'ün kümelere eklediği (ek_0083) 0078/0082 sınamalarının çıkardığı liste: gerçekten 0083'te
  for (const r of SOZ.ek_0083.robot) assert.ok(checkKumesi('robot').includes(r), r);
  assert.ok(!MIG82.includes("'ajan'") && MIG83.includes("'ajan'"));
});

test('1 · etiket tohumu (0078 + 0082 + 0083 + 0088) = hareket.py ETIKET (kod · TR · EN birebir)', () => {
  const tohum = {};
  for (const mig of [MIG, MIG82, MIG83, MIG88]) {
    const blok = mig.split('insert into robot_hareket_etiket')[1].split('on conflict')[0];
    for (const m of blok.matchAll(/\('([a-z0-9_]+)', '((?:[^']|'')*)', '((?:[^']|'')*)'\)/g)) {
      tohum[m[1]] = [m[2].replace(/''/g, "'"), m[3].replace(/''/g, "'")];
    }
  }
  assert.deepEqual(tohum, SOZ.etiket);
});

test('1 · kırmızı: kümeye 0078\'de olmayan değer eklenirse eşlik kapısı yakalar', () => {
  const bozuk = MIG.replace("'insan')", "'insan','github')");
  const m = bozuk.match(/\n\s+robot\s+text[^\n]*check \(robot in \(([\s\S]*?)\)\)/);
  const kume = [...m[1].matchAll(/'([^']+)'/g)].map((x) => x[1]).sort();
  assert.notDeepEqual(kume, [...SOZ.robot].sort());
});

// Her test kendi geçici kökünü açar (TMPDIR olarak alt sürece verilir) ve sonunda siler. Önceden makinenin ortak os.tmpdir()'i
// sayılıyordu: aynı anda koşan başka bir takımın hareket-sina-* klasörü bu testi kırmızıya çeviriyordu (#71 denetçisi, 27 Eyl).
const yeniTmp = (t) => { const d = mkdtempSync(path.join(os.tmpdir(), 'recla-hareket-')); t.after(() => rmSync(d, { recursive: true, force: true })); return d; };
const tmpSina = (kok) => readdirSync(kok).filter((x) => x.startsWith('hareket-sina-')).sort();
// Yazım kancası (13 Eki oynak onarımı): "sınamada yazılan dosya 0" önceden bütün deponun `git status`'u önce/sonra kıyaslanarak
// ölçülüyordu. Aynı çalışma kopyasında başka bir süreç (öteki oturum, editör, commit) 200 sn'lik koşu sırasında dosya
// değiştirince test hareket.py'yi suçluyordu (12 Eki 21:12 app-kabuk koşusu: koşu sırasında 21:13:16 Write + 21:13:24 commit →
// kırmızı; arada yazım olmayan 21:26 koşusu yeşil). Şimdi hareket.py Python denetim kancasıyla (sys.addaudithook) koşar ve
// YALNIZ KENDİ yazımları sayılır: TMPDIR dışına her yazım (depo, ev dizini, her yer) yakalanır, başka sürecin yazımı görünmez.
const YAZIM_KANCA = `import sys, os, json, atexit, runpy
TMP = os.path.realpath(os.environ["TMPDIR"]); YW = os.O_WRONLY | os.O_RDWR | os.O_CREAT | os.O_TRUNC | os.O_APPEND
dis, ic = set(), [0]
def taban(dfd):
    try:
        import fcntl; return os.fsdecode(fcntl.fcntl(dfd, fcntl.F_GETPATH, bytes(1024)).rstrip(b"\\0"))   # macOS
    except (ImportError, AttributeError): return os.readlink("/proc/self/fd/%d" % dfd)                   # Linux
def yol(p, dfd=None):
    if isinstance(p, int) or p is None: return None
    p = os.fsdecode(p)
    if dfd is not None and not os.path.isabs(p): p = os.path.join(taban(dfd), p)    # shutil.rmtree göreli ad + dir_fd ile siler
    return os.path.realpath(os.path.abspath(p))
def say(p, dfd=None):
    p = yol(p, dfd)
    if p is None: return
    if p == TMP or p.startswith(TMP + os.sep): ic[0] += 1
    else: dis.add(p)
def kanca(olay, a):
    if olay == "open":
        if isinstance(a[2], int) and a[2] & YW: say(a[0])
        elif isinstance(a[1], str) and any(c in a[1] for c in "wax+"): say(a[0])
    elif olay in ("os.rename", "os.link"): say(a[0], a[2]); say(a[1], a[3])
    elif olay == "os.symlink": say(a[1], a[2])
    elif olay in ("os.remove", "os.rmdir"): say(a[0], a[1])
    elif olay in ("os.mkdir", "os.chmod"): say(a[0], a[2])
    elif olay == "os.utime": say(a[0], a[3])
    elif olay in ("os.truncate", "shutil.rmtree"): say(a[0])
    elif olay == "shutil.copyfile": say(a[1])
atexit.register(lambda: sys.stderr.write("\\nYAZIM_KANCA ic %d dis %s\\n" % (ic[0], json.dumps(sorted(dis), ensure_ascii=False))))
sys.addaudithook(kanca)
sys.argv = sys.argv[1:]
runpy.run_path(sys.argv[0], run_name="__main__")`;
const kancali = (tmp, betik, ...a) => sinirliSpawnSync('python3', ['-B', '-c', YALITIM_KAPI + YAZIM_KANCA, betik, ...a], { cwd: KOK, encoding: 'utf8',
  env: { ...process.env, N8N_API_KEY: '', TMPDIR: tmp, ...YALITIK } });
const yazim = (r) => { const m = r.stderr.match(/\nYAZIM_KANCA ic (\d+) dis (\[.*\])\n/); assert.ok(m, 'yazım kancası satırı yok:\n' + r.stderr.slice(-500)); return { ic: Number(m[1]), dis: JSON.parse(m[2]) }; };

test('2 · toplayıcı --sina: sahte müşteri adı · e-posta · jeton · yol · dal · sha → çıktıda 0; satıra sızan iz kapıda durur', (t) => {
  const tmp = yeniTmp(t);
  const r = kancali(tmp, 'tools/kur/hareket.py', '--sina');
  assert.equal(r.status, 0, r.stderr + r.stdout);
  // H1: sınamada yazılan dosya 0: hareket.py'nin KENDİ yazımları geçici kökün dışına 0 (depo · ev dizini · her yer); kanca boş
  // değil (sahte kayıt dizinleri geçici köke yazıldı); geçici klasör de kalmadı (bu testin kendi geçici kökü boş)
  const y = yazim(r);
  assert.deepEqual(y.dis, [], 'hareket.py --sina geçici kök dışına yazdı');
  assert.ok(y.ic > 20, 'yazım kancası çalışmadı (geçici köke yazım ' + y.ic + ')');
  assert.deepEqual(readdirSync(tmp), [], 'hareket.py --sina geçici klasör bıraktı');
  assert.match(r.stdout, /çıktıda sır 0\/10/);
  const m = r.stdout.match(/KIRMIZI 2 kapı (\d+)\/(\d+) durdu/);
  assert.ok(m && m[1] === m[2] && Number(m[1]) >= 20, r.stdout);
  // onarımın kırmızı örnekleri (e2b99cf'de her biri kırmızıydı; PR gövdesinde eski kodla ölçüm)
  assert.match(r.stdout, /D1 10 çalışma → gerçek 3 · sınama 6 \(kendi akışı 0\)/);
  const d2 = r.stdout.match(/D2 6000 satırlık geçmiş → paket (\d+) \(pencere dışı (\d+)\) · 30 günde 6000 → (\d+) \(kesilen (\d+)\)/);
  assert.ok(d2 && Number(d2[1]) <= 4000 && Number(d2[2]) > 0 && d2[3] === '4000' && d2[4] === '2000', r.stdout);
  assert.match(r.stdout, /D3 bozuk 3 \+ pr aralık dışı 1 → toplama sürdü, 5 satır/);
  assert.match(r.stdout, /D5 boş paket durdu · gelecek zaman 1 → 0/);
  // H1: gizlilik süzgeci. Kırmızının her biri beklenen sebeple kalır, yeşilin hepsi geçer; süzgeci atlayan özet üç kapıda durur.
  const k1 = r.stdout.match(/K1 kırmızı (\d+)\/(\d+) kaldı \(sebebiyle\) · yeşil (\d+)\/(\d+) geçti/);
  assert.ok(k1 && k1[1] === k1[2] && Number(k1[1]) >= 20 && k1[3] === k1[4] && Number(k1[3]) >= 5, r.stdout);
  assert.match(r.stdout, /K2 bozuk 2 · kanıtsız 1 · tekrar 1 → 2 satır/);
  assert.match(r.stdout, /K3 dosya yok → kurulmadi/, 'kurulmamış kaynak 0 değil "kurulmadi" (XJUqWH34:15)');
  assert.match(r.stdout, /K4 süzgeçsiz özet 3\/3 kapıda durdu, yazılan dosya 0/);
  assert.match(r.stdout, /K5 sahip ayrımı/);
  // 0083: ajan kaynağının kırmızıları (sahte ~/.claude/projects + sahte müşteri dosyaları; gerçek dosya okunmaz, yazılmaz)
  assert.match(r.stdout, /A1 kişi adlı açıklama → rol yazıldı, yayında ad 0\/\d+/, 'kişi adlı açıklama yayına çıkmaz');
  assert.match(r.stdout, /A2 aynı koşu: kopya 1 → 1 satır, ikinci tur 0, biten koşu 1/, 'aynı koşu iki kez yazılmaz');
  assert.match(r.stdout, /A3 başka müşteri sızıntısı 0 \(supervise \d+ · kirlangic \d+ · recla \d+ koşu; recla'da ad yerine "müşteri"\)/);
  const a4 = r.stdout.match(/A4 adım kırmızısı yol · kişi · müşteri gizli, adım sayısı korundu (\d+)\/(\d+)/);
  assert.ok(a4 && a4[1] === a4[2], 'adım silinmez: gizli adım sayılır');
  const a7 = r.stdout.match(/A7 kırmızı (\d+)\/(\d+) kapıda durdu · yazılan dosya 0/);
  assert.ok(a7 && a7[1] === a7[2] && Number(a7[1]) >= 7, r.stdout);
  // 0088: sınıf sayaçları (sahte ana oturum + kopya + alt ajan + dış kaynak dönüştürücüleri; sızıntı ve kapı kırmızıları)
  const s1 = r.stdout.match(/S1 ana oturum H3 (\d+) = H1 (\d+) \+ H4 (\d+) \+ H5 (\d+) \+ H15 (\d+)/);
  assert.ok(s1 && Number(s1[1]) === Number(s1[2]) + Number(s1[3]) + Number(s1[4]) + Number(s1[5]), r.stdout);
  assert.match(r.stdout, /S2 kopya oturum ve yinelenen mesaj 1 kez/);
  assert.match(r.stdout, /S6 dal eşitleme ayrı, sürüm 3'te eski etiket/);
  const s7 = r.stdout.match(/S7 sızıntı 0\/(\d+) \((\d+) sayaç\)/);
  assert.ok(s7 && Number(s7[1]) >= 15 && Number(s7[2]) > 50, 'sınıf paketinde komut/yol/mesaj/çıktı/model adı 0');
  const s8 = r.stdout.match(/S8 kırmızı (\d+)\/(\d+) kapıda durdu · yazılan dosya 0/);
  assert.ok(s8 && s8[1] === s8[2] && Number(s8[1]) >= 10, r.stdout);
});

// Kırmızı örnek (13 Eki oynaklığı yeniden üretilir): betik koşarken BAŞKA süreç (burada testin kendisi) sahte depoya yazar.
// Eski ölçüm (git status önce/sonra) bunu betiğe yazar ve testi düşürür; kanca betiğin kendi yazımını sayar → 0. Betik kendisi
// geçici kök dışına yazınca kanca yakalar (kapı boş değil).
const kapandi = (c) => new Promise((ok) => c.on('close', (kod) => ok(kod)));
test('2 · yazım kancası: koşu sırasında başka sürecin depo yazımı sayılmaz · betiğin kendi dış yazımı yakalanır', async (t) => {
  const tmp = yeniTmp(t);
  const G = mkdtempSync(path.join(os.tmpdir(), 'recla-hareket-depo-')); t.after(() => rmSync(G, { recursive: true, force: true }));
  const git = (...a) => spawnSync('git', ['-C', G, ...a], { encoding: 'utf8' });
  git('init', '-q'); writeFileSync(path.join(G, 'a.txt'), 'a\n'); git('add', 'a.txt');
  git('-c', 'user.name=sina', '-c', 'user.email=sina@ornek.invalid', 'commit', '-qm', 'ilk');
  const durum = () => git('status', '--porcelain', '--untracked-files=all').stdout;
  const bayrak = path.join(tmp, 'bayrak');
  // shutil.rmtree alt öğeleri göreli ad + dir_fd ile siler (13 Eki ilk onarım bunları çalışma klasörüne çözüp "dış yazım" sanmıştı)
  writeFileSync(path.join(tmp, 'yavas.py'), `import os, sys, time, tempfile, pathlib, shutil
def agac(kok):
    a = pathlib.Path(kok, "agac"); (a / "alt").mkdir(parents=True); (a / "alt" / "x.txt").write_text("x"); shutil.rmtree(str(a))
d = tempfile.mkdtemp(); pathlib.Path(d, "ic.txt").write_text("ic"); agac(d)
son = time.time() + 20
while not os.path.exists(${JSON.stringify(bayrak)}) and time.time() < son: time.sleep(0.05)
if len(sys.argv) > 1: pathlib.Path(sys.argv[1], "sizinti.txt").write_text("x"); agac(sys.argv[1])
`);
  const kos = (...a) => spawn('python3', ['-B', '-c', YAZIM_KANCA, path.join(tmp, 'yavas.py'), ...a], { cwd: KOK,
    env: { ...process.env, TMPDIR: tmp }, stdio: ['ignore', 'pipe', 'pipe'] });
  // 1 · başka süreç koşu sırasında depoya yazar
  const once = durum();
  const c = kos(); let hata = ''; c.stderr.on('data', (x) => { hata += x; });
  writeFileSync(path.join(G, 'baska-surec.txt'), 'öteki oturum\n');           // koşu sürerken: öteki oturumun yazımı
  writeFileSync(bayrak, '1');
  assert.equal(await kapandi(c), 0, hata);
  assert.notEqual(durum(), once, 'kırmızı kurulmadı: eski ölçüm farkı görmeli');   // eski ölçüm burada düşerdi (oynaklık)
  const y = yazim({ stderr: hata });
  assert.deepEqual(y.dis, [], 'başka sürecin yazımı betiğe yazıldı');
  assert.ok(y.ic >= 1, 'kanca geçici köke yazımı görmedi');
  // 2 · betiğin kendisi depoya yazar → yakalanır
  rmSync(bayrak);
  const c2 = kos(G); let hata2 = ''; c2.stderr.on('data', (x) => { hata2 += x; });
  writeFileSync(bayrak, '1');
  assert.equal(await kapandi(c2), 0, hata2);
  const g = realpathSync(G);
  assert.deepEqual(yazim({ stderr: hata2 }).dis, ['agac', 'agac/alt', 'agac/alt/x.txt', 'sizinti.txt'].map((x) => path.join(g, x)),
    'betiğin dış yazımı kaçtı ya da göreli silme yanlış yere çözüldü');
});

// Denetçi #169 B1: kancanın rename · remove · mkdir · os.open(flags) dalları tek başına sınanır. Her dış yol YALNIZ bir olayla görünür
// (ağaç yazımında bir klasörü hem mkdir hem rmdir gördüğü için bu dallardan biri bozulsa da test geçiyordu; mutant yaşıyordu).
test('2 · yazım kancası dalları tek tek: rename · remove · mkdir · os.open(flags) ayrı ayrı dış yazım sayılır', (t) => {
  const tmp = yeniTmp(t);
  const G = mkdtempSync(path.join(os.tmpdir(), 'recla-hareket-dal-')); t.after(() => rmSync(G, { recursive: true, force: true }));
  writeFileSync(path.join(G, 'silinecek.txt'), 'x');                       // betik yazmaz, yalnız siler → yalnız os.remove görür
  writeFileSync(path.join(tmp, 'dal.py'), `import os, tempfile, pathlib, sys
G = sys.argv[1]
k = pathlib.Path(tempfile.mkdtemp(), "kaynak.txt"); k.write_text("k")       # geçici kökte (iç)
os.rename(str(k), os.path.join(G, "tasindi.txt"))                            # rename: hedef dış (yalnız os.rename)
os.remove(os.path.join(G, "silinecek.txt"))                                  # remove (yalnız os.remove)
os.mkdir(os.path.join(G, "yeni-klasor"))                                     # mkdir (yalnız os.mkdir)
f = os.open(os.path.join(G, "bayrakli.txt"), os.O_WRONLY | os.O_CREAT, 0o644); os.close(f)   # os.open: kip dizgisi yok, yalnız bayrak
`);
  const r = kancali(tmp, path.join(tmp, 'dal.py'), G);
  assert.equal(r.status, 0, r.stderr);
  const g = realpathSync(G), y = yazim(r);
  assert.deepEqual(y.dis, ['bayrakli.txt', 'silinecek.txt', 'tasindi.txt', 'yeni-klasor'].map((x) => path.join(g, x)),
    'kancanın bir dalı dış yazımı görmedi (rename · remove · mkdir · os.open bayrağı)');
  assert.ok(y.ic >= 2, 'geçici kökteki yazım sayılmadı');
});

test('2 · geçici klasör yarışı: başka sürecin hareket-sina-* klasörü bu testin sayımını değiştirmez', (t) => {
  const tmp = yeniTmp(t);
  const ortakOnce = readdirSync(os.tmpdir()).filter((x) => x.startsWith('hareket-sina-')).sort();
  const oncekiKendi = tmpSina(tmp);
  // başka bir oturumun takımı koşarken ortak dizinde bir hareket-sina-* klasörü belirir (denetçinin gördüğü yarış)
  const yabanci = mkdtempSync(path.join(os.tmpdir(), 'hareket-sina-'));
  t.after(() => rmSync(yabanci, { recursive: true, force: true }));
  // kırmızı: eski sayım (ortak os.tmpdir()) farkı görür, kod kusuru olmadan testi düşürürdü
  assert.notDeepEqual(readdirSync(os.tmpdir()).filter((x) => x.startsWith('hareket-sina-')).sort(), ortakOnce);
  // yeşil: kendi geçici kökü etkilenmez
  assert.deepEqual(tmpSina(tmp), oncekiKendi);
});

// (c) Müşteri sözlüğü okunamazsa toplayıcı DURUR: çıkış kodu ≠ 0, gönderim yok. Kaynaklar ve gönderim sahte (ağ yok, gerçek dosya
// okunmaz); yalnız sözlük gerçek kodla, RECLA_MUSTERILER'deki sahte dizinden okunur.
const SOZLUK_KOSU = `import sys; sys.path.insert(0, "tools/kur"); import hareket as H
H.oku_kayit = lambda **k: ([], set(), {})
H.oku_git = lambda **k: ([], set())
H.oku_konusma = lambda **k: ([], {"durum": "kurulmadi"})
def oku_ajan(**k):
    print("SOZLUK " + ",".join(sorted(k["sozluk"]))); return [], {"durum": "kurulmadi", "satir": 0}
H.oku_ajan = oku_ajan
H.yazici_surumu = lambda: (3, "sahte")
def gonder_hepsi(*a, **k):
    print("GONDERIM 1"); return []
H.gonder_hepsi = gonder_hepsi
H.main(["--gonder"])`;
const sozlukKosu = (tmp, dizin) => sinirliSpawnSync('python3', ['-c', YALITIM_KAPI + SOZLUK_KOSU], { cwd: KOK, encoding: 'utf8',
  env: { ...process.env, N8N_API_KEY: '', TMPDIR: tmp, RECLA_MUSTERILER: dizin, ...YALITIK } });

test('2 · müşteri sözlüğü okunamazsa toplayıcı durur (yok · boş · bozuk · okunamaz) · sözlük varsa geçer', (t) => {
  const tmp = yeniTmp(t);
  const yaz = (d, ad, icerik) => { mkdirSync(d, { recursive: true }); writeFileSync(path.join(d, ad), icerik); };
  const iyi = '# sahte\n| Şirket | Supervise (supervise.com.tr) |\n| Sahibi | Hanife Hanım |\n';
  const durumlar = [['yok', path.join(tmp, 'yok'), /dizin yok/]];
  mkdirSync(path.join(tmp, 'bos')); yaz(path.join(tmp, 'bos'), '_not.md', iyi);          // yalnız "_" ile başlayan dosya: müşteri 0
  durumlar.push(['boş', path.join(tmp, 'bos'), /müşteri dosyası 0/]);
  yaz(path.join(tmp, 'bozuk'), 'supervise.md', iyi); yaz(path.join(tmp, 'bozuk'), 'zeta.md', Buffer.from([0xff, 0xfe, 0x00, 0x41]));
  durumlar.push(['bozuk (UTF-8 değil)', path.join(tmp, 'bozuk'), /2\/2\. dosya okunamadı \(UnicodeDecodeError\)/]);
  if (process.getuid && process.getuid() !== 0) {
    yaz(path.join(tmp, 'kilitli'), 'supervise.md', iyi); chmodSync(path.join(tmp, 'kilitli', 'supervise.md'), 0o000);
    t.after(() => { try { chmodSync(path.join(tmp, 'kilitli', 'supervise.md'), 0o600); } catch {} });
    durumlar.push(['okunamaz (izin)', path.join(tmp, 'kilitli'), /1\/1\. dosya okunamadı \(PermissionError\)/]);
  }
  for (const [ad, dizin, sebep] of durumlar) {
    const r = sozlukKosu(tmp, dizin);
    assert.notEqual(r.status, 0, `${ad}: toplayıcı durmadı (süzgeç sessizce açık kalırdı)\n${r.stdout}${r.stderr}`);
    assert.ok(!r.stdout.includes('GONDERIM'), `${ad}: sözlük okunamadığı hâlde gönderim yapıldı`);
    assert.ok(!r.stdout.includes('SOZLUK'), `${ad}: sözlük okunamadığı hâlde ajan kaynağı okundu`);
    assert.match(r.stderr, /müşteri sözlüğü/, `${ad}: sebep görünür değil`);
    assert.match(r.stderr, sebep, `${ad}: ${r.stderr}`);
    assert.ok(!/supervise|hanife/i.test(r.stderr), `${ad}: hata metni müşteri adı taşıyor`);
  }
  yaz(path.join(tmp, 'iyi'), 'supervise.md', iyi);
  const r = sozlukKosu(tmp, path.join(tmp, 'iyi'));
  assert.equal(r.status, 0, r.stderr + r.stdout);
  assert.match(r.stdout, /^SOZLUK supervise$/m);
  assert.match(r.stdout, /^GONDERIM 1$/m);
  assert.deepEqual(readdirSync(tmp).sort(), durumlar.length === 4 ? ['bos', 'bozuk', 'iyi', 'kilitli'] : ['bos', 'bozuk', 'iyi'], 'toplayıcı geçici köke dosya yazdı');
});

// (c2) Fiş 20260928-2120 · sözlük müşteri defterinin BÜTÜN kartlarını okur (üst dizin + kendi-isi/): önceden yalnız üst dizin (11
// kartın 2'si), kendi-isi/ kartının adı ajan adımı süzgecinden geçiyordu. Kartlar sahte (gerçek müşteri adı yok); defter modülü gerçek
// (Robotlar/motor/musteri_defteri.py, tek kaynak). Eski kodla KIRMIZI: kendi-isi/ kartı sözlükte yok, adım geçer.
const SOZLUK_ALT = `import sys, json; sys.path.insert(0, "tools/kur"); import hareket as H
s = H.musteri_sozlugu()
adim = ["Deploy the Mavi Kavak landing", "Check mavikavak.com.tr headers", "Kavakcim portal copy", "Open mavi-kavak branch",
        "Build the blue page", "Mavi button color", "Kavak tree photo", "Check supervise.com.tr", "Measure the live page"]
print(json.dumps({"kod": sorted(s), "hukum": [H.adim_suz(a, s) for a in adim]}))`;

test('2 · müşteri sözlüğü kendi-isi/ kartlarını da okur (defterin bütün kartları) · çok sözcüklü ad ifade olarak, sözcüğü tek başına gizlemez', (t) => {
  const tmp = yeniTmp(t);
  const M = path.join(tmp, 'musteriler');
  mkdirSync(path.join(M, 'kendi-isi'), { recursive: true });
  writeFileSync(path.join(M, 'supervise.md'), '# sahte\n| Şirket | Supervise (supervise.com.tr) |\n| Sahibi | Hanife Hanım |\n');
  writeFileSync(path.join(M, 'kendi-isi', 'mavi-kavak.md'), '# sahte\n| Alan | Değer | Kaynak |\n|---|---|---|\n'
    + '| Şirket | Mavi Kavak (mavikavak.com.tr; site başlığı "x") | sahte |\n| Defter türü | müşteri | sahte |\n'
    + '| Alt tür | kendi-işi | sahte |\n| Takma adlar | mavi-kavak, mavikavak.com.tr, mavi kavak, kavakcim | sahte |\n');
  const r = sinirliSpawnSync('python3', ['-c', YALITIM_KAPI + SOZLUK_ALT], { cwd: KOK, encoding: 'utf8',
    env: { ...process.env, N8N_API_KEY: '', TMPDIR: tmp, RECLA_MUSTERILER: M, ...YALITIK } });
  assert.equal(r.status, 0, r.stderr + r.stdout);
  const o = JSON.parse(r.stdout);
  assert.deepEqual(o.kod, ['mavi-kavak', 'supervise'], 'kendi-isi/ kartı sözlükte yok (eski kod yalnız üst dizini okuyordu)');
  assert.deepEqual(o.hukum.slice(0, 4), ['musteri', 'musteri', 'musteri', 'musteri'], 'kendi-isi/ kartının adı adım süzgecinden geçti');
  assert.deepEqual(o.hukum.slice(4, 7), [null, null, null], 'çok sözcüklü adın tek sözcüğü ("Mavi", "Kavak") adımı gizlememeli');
  assert.deepEqual(o.hukum.slice(7), ['musteri', null], 'üst dizin kartı ve temiz adım eskisi gibi');
  // defter yüklenemezse durur (süzgeç sessizce açık kalmaz)
  const r2 = sinirliSpawnSync('python3', ['-c', YALITIM_KAPI + SOZLUK_ALT], { cwd: KOK, encoding: 'utf8',
    env: { ...process.env, N8N_API_KEY: '', TMPDIR: tmp, RECLA_MUSTERILER: M, RECLA_MUSTERI_DEFTERI: path.join(tmp, 'yok.py'), ...YALITIK } });
  assert.notEqual(r2.status, 0, 'defter yokken sözlük kuruldu');
  assert.match(r2.stderr, /müşteri defteri yüklenemedi/);
  assert.ok(!/mavi|kavak|supervise/i.test(r2.stderr), 'hata metni müşteri adı taşıyor');
});

// (c3) Saatsiz kayıt dizinindeki denetçi hükmü: zaman hukum.json'un açık "zaman" alanından. Eski kod "20260928-sef-denetci-prN"
// dizinlerini (bugünkü 16 hüküm) "saatsiz" diye atıyordu. Saat uydurulmaz: zamansız hüküm ve hükümsüz saatsiz dizin yine "saatsiz".
const HUKUM_KOSU = `import sys, json, datetime as dt, pathlib; sys.path.insert(0, "tools/kur"); import hareket as H
k, g, say = H.oku_kayit(robotlar=pathlib.Path(sys.argv[1]), simdi=dt.datetime(2026, 9, 28, 21, 0, tzinfo=H.TR_SAAT))
print(json.dumps({"satir": [[r["zaman"], r["sonuc"], r["pr"]] for r in k], "saatsiz": say["saatsiz"]}))`;

test('2 · saatsiz dizindeki denetçi hükmü kendi zamanıyla girer; zamansız hüküm saat uydurmaz', (t) => {
  const tmp = yeniTmp(t);
  const K = path.join(tmp, 'Robotlar', 'organizasyon', 'kayit');
  const hk = (ad, h) => { mkdirSync(path.join(K, ad), { recursive: true }); if (h) writeFileSync(path.join(K, ad, 'hukum.json'), JSON.stringify(h)); };
  hk('20260928-sef-denetci-pr7', { pr: 7, hukum: 'aligned', zaman: '2026-09-27T22:38:31Z' });
  hk('20260928-sef-denetci-pr8', { pr: 8, hukum: 'drifted', zaman: '2026-09-28T01:58:00+03:00' });
  hk('20260928-sef-denetci-pr9', { pr: 9, hukum: 'aligned' });                  // zaman yok → saatsiz
  hk('20260928-sef-notu', null);                                               // hüküm yok → saatsiz
  const r = sinirliSpawnSync('python3', ['-c', YALITIM_KAPI + HUKUM_KOSU, path.join(tmp, 'Robotlar')], { cwd: KOK, encoding: 'utf8', env: { ...process.env, N8N_API_KEY: '', ...YALITIK } });
  assert.equal(r.status, 0, r.stderr + r.stdout);
  const o = JSON.parse(r.stdout);
  assert.deepEqual(o.satir.sort(), [['2026-09-28T01:38:31+03:00', 'gecti', 7], ['2026-09-28T01:58:00+03:00', 'sapti', 8]],
    'saatsiz dizindeki hüküm pakete girmedi');
  assert.equal(o.saatsiz, 2);
});

test('2 · sayfa üreticisi --sina: anlık dosyaya iz enjekte → basım durur', () => {
  const r = py('tools/kur/kur_hareket.py', '--sina');
  assert.equal(r.status, 0, r.stderr + r.stdout);
  assert.match(r.stdout, /kırmızı 5\/5 durdu/);
  assert.match(r.stdout, /meta kırmızı 3\/3 durdu/, 'E2 meta kapısı: 217 karakter · güven cümlesi sonda · title 61 → üçü de durmalı');
  assert.match(r.stdout, /H1 konuşma kırmızı 3\/3 durdu, yeşil özet basıldı \(lang tr\) ve ayrı sayıldı/);
  assert.match(r.stdout, /ajan bölümü basılı boş \(liste 0, şu an koşan gizli\), ayrı betik · ajan kırmızı 2\/2 durdu/);
});

test('2 · anlık dosya: beyaz liste alanları, yasak iz 0', () => {
  // 0078 dönemi (11 alan) ya da 0082 (her satırda ozet: 12 alan); karışık biçim yok, ozet yalnız konuşma satırında dolu.
  const alan1 = ['zaman', 'robot', 'tur', 'sonuc', 'pr', 'sure_sn', 'kanit_yolu', 'kaynak', 'etiket', 'tr', 'en'].sort();
  const alan2 = [...alan1, 'ozet'].sort();
  const bicim = 'ozet' in (ANLIK.son[0] || {}) ? alan2 : alan1;
  for (const r of ANLIK.son) assert.deepEqual(Object.keys(r).sort(), bicim);
  for (const r of ANLIK.son) assert.equal(r.ozet != null, r.kaynak === 'konusma', `${r.etiket}: ozet yalnız konuşma satırında`);
  const metin = JSON.stringify(ANLIK);
  for (const yasak of [/@[\w-]+\./, /\/Users\//, /https?:\/\//, /eyJ[A-Za-z0-9_-]{8,}/, /ghp_|sk-|sbp_/, /claude|opus|n8n|supabase|github|vercel/i]) {
    assert.ok(!yasak.test(metin), `anlık dosyada ${yasak}`);
  }
});

function jwtRol(anahtar) {
  const p = anahtar.split('.')[1];
  return JSON.parse(Buffer.from(p.replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8'));
}

test('3 · okuma yolu: rewrite yalnız anon anahtarla ve yalnız okuma RPC\'sine', () => {
  const v = JSON.parse(oku('vercel.json'));
  const rw = Object.fromEntries(v.rewrites.map((r) => [r.source, r.destination]));
  // /robots bölümü konuşma satırsız okuyucu · /robots/hareket konuşmalı okuyucu (0082) · /<sahip>/hareket.json sahip okuyucusu (H2)
  for (const [kaynak, fn, n, sahip] of [['/robots/hareket.json', 'robot_hareket_oku', '30', null],
    ['/robots/hareket-tam.json', 'robot_hareket_konusmali_oku', '500', null],
    ['/recla/hareket.json', 'robot_hareket_sahip_oku', '30', 'recla'],
    ['/supervise/hareket.json', 'robot_hareket_sahip_oku', '30', 'supervise']]) {
    const u = new URL(rw[kaynak]);
    assert.equal(u.origin, 'https://ksbxeauuxzcwsccfjgpc.supabase.co');
    assert.equal(u.pathname, `/rest/v1/rpc/${fn}`, kaynak);
    assert.equal(u.searchParams.get('n'), n);
    assert.equal(u.searchParams.get('p_sahip'), sahip, `${kaynak}: sahip okuyucusu yalnız kendi sahibini ister`);
    const j = jwtRol(u.searchParams.get('apikey'));
    assert.equal(j.role, 'anon', 'service_role anahtarı vercel.json\'a giremez');
    assert.equal(j.ref, 'ksbxeauuxzcwsccfjgpc');
    // rewrite dosya yoksa uygulanır: portal klasöründe aynı adda dosya olmamalı
    assert.ok(!existsSync(path.join(KOK, k22Eski(kaynak))), `${kaynak} depoda dosya olarak var; rewrite gölgelenir`);
  }
  assert.equal(rw['/robots/hareket'], '/robots/hareket/index.html');
  // 0083: ajan listesi (sayfalı) ve koşu logu: yol parametreleri yalnız rakam ve 12 haneli onaltılık; parametre adı okuyucunun
  // argüman adı; anahtar anon; yazıcı ve yardımcılar yok
  for (const [kaynak, fn, beklenen] of [['/robots/hareket-ajan/:sayfa(\\d{1,5})', 'robot_hareket_ajan_oku', { n: '50', sayfa: ':sayfa' }],
    ['/robots/hareket-log/:kosu([0-9a-f]{12})/:sayfa(\\d{1,4})', 'robot_hareket_log_oku', { kosu: ':kosu', sayfa: ':sayfa' }]]) {
    assert.ok(rw[kaynak], `${kaynak} rewrite yok`);
    const u = new URL(rw[kaynak]);
    assert.equal(u.origin, 'https://ksbxeauuxzcwsccfjgpc.supabase.co');
    assert.equal(u.pathname, `/rest/v1/rpc/${fn}`, kaynak);
    for (const [k, d] of Object.entries(beklenen)) assert.equal(u.searchParams.get(k), d, `${kaynak}: ${k}`);
    assert.deepEqual([...u.searchParams.keys()].sort(), ['apikey', ...Object.keys(beklenen)].sort(), `${kaynak}: fazla parametre`);
    assert.equal(jwtRol(u.searchParams.get('apikey')).role, 'anon');
  }
  // yazıcı, anon'a kapalı ortak gövde ve yardımcılar hiçbir rewrite'ta yok
  for (const ad of ['robot_hareket_yaz', 'robot_hareket_ozet_ic', 'robot_hareket_ajan_json', 'robot_hareket_sahip_goster']) {
    assert.ok(!JSON.stringify(v.rewrites).includes(ad), ad);
  }
  const bas = v.headers.find((h) => h.source === '/:sahip(recla|supervise)/hareket.json');
  assert.ok(bas && bas.headers.some((x) => x.key === 'X-Robots-Tag' && x.value === 'noindex'), 'portal verisi arama motoruna kapalı');
  const ab = v.headers.find((h) => h.source === '/robots/:yol(hareket-ajan|hareket-log)/:parca*');
  assert.ok(ab && ab.headers.some((x) => x.key === 'X-Robots-Tag' && x.value === 'noindex'), 'ajan listesi ve log arama motoruna kapalı');
});

test('3 · CSP: /robots ve /robots/hareket connect-src yalnız \'self\' (dış köken açılmadı)', () => {
  const v = JSON.parse(oku('vercel.json'));
  const csp = (src) => v.headers.find((h) => h.source === src).headers.find((x) => x.key === 'Content-Security-Policy').value;
  for (const src of ['/:sayfa(robots|hakkimizda|iletisim|kosullar|gizlilik|kvkk|yatirimci|isletme-test)', '/robots/hareket']) {
    // KA22 (a): tek dış köken Clarity (olcum.js onaydan sonra yükler); başka köken açılmaz
    assert.match(csp(src), /connect-src 'self' https:\/\/\*\.clarity\.ms https:\/\/c\.bing\.com;/);
  }
});

test('3 · sayfalarda dış veri adresi, anahtar ve yazıcı adı 0', () => {
  for (const f of ['robots.html', 'robots/hareket/index.html']) {
    const s = oku(f);
    assert.ok(!/supabase\.co|apikey|eyJ[A-Za-z0-9_-]{20,}|robot_hareket_yaz/.test(s), f);
    const fetchler = [...s.matchAll(/fetch\(([^,)]+)/g)].map((m) => m[1].trim());
    assert.deepEqual([...new Set(fetchler)], ['URL'], `${f}: fetch yalnız data-hk-kaynak'tan (aynı köken)`);
  }
  assert.match(oku('robots.html'), /data-hk-kaynak="\/robots\/hareket\.json"/);
  assert.match(oku('robots/hareket/index.html'), /data-hk-kaynak="\/robots\/hareket-tam\.json"/);
  // H2: portal sayfaları da yalnız aynı kökenden okur; yeni basım denetimi (location.pathname) ve kendi hareket adresi
  for (const s of ['recla', 'supervise']) {
    const d = oku(`${s}/working-robots.html`);
    assert.ok(!/supabase\.co|apikey|eyJ[A-Za-z0-9_-]{20,}|robot_hareket_/.test(d), `${s}: dış adres ya da okuyucu adı`);
    const fetchler = [...d.matchAll(/fetch\(([^,)]+)/g)].map((m) => m[1].trim());
    assert.deepEqual([...new Set(fetchler)].sort(), ['URL', 'location.pathname'].sort(), `${s}: fetch yalnız aynı kökenden`);
    assert.match(d, new RegExp(`data-hk-kaynak="/${s}/hareket\\.json"`));
  }
});

test('3 · JS yorumları: iç dosya adı · okuyucu/yazıcı işlev adı · migration numarası · yasak ad 0 (kaynağı görüntüleyen de görmez)', () => {
  // Denetçi 2. tur ikinci koşusu (25 Eyl 04:15): bu PR'ın eklediği "/* Canlı hareket (kur_hareket.py) … → Vercel rewrite → robot_hareket_oku() (0078) */"
  // yorumu ziyaretçiye iç dosya adı ve yasak ad taşıyordu; terim/metin kapısı betik yorumlarını taramaz. Bu kapı yalnız blok yorumları ölçer:
  // dizge içindeki metin (RC_KIMLIK ders adları gibi) yorum değildir, kapsam dışı.
  const YASAK = /\.py\b|robot_hareket_|0078|vercel|supabase|n8n|github|claude|playwright|lighthouse/i;
  for (const f of ['robots.html', 'robots/hareket/index.html']) {
    const s = oku(f);
    const yorumlar = [...s.matchAll(/<script[\s>][\s\S]*?<\/script>/g)].flatMap((m) => {
      const dizgesiz = m[0].replace(/"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'/g, '""');
      return [...dizgesiz.matchAll(/\/\*[\s\S]*?\*\//g)].map((y) => y[0]);
    });
    // B15 (birleştirici 2 Eki · şef kararı): yayına giden kopyada yorumlar ortak süzgeçle kırpılır (tools/kur/kur_yorum_suz.py); açıklama yorumu
    //   artık beklenmez, betiğin kendisi beklenir. Kalan yorum varsa (üretici çapası) yasak ad taşımaz.
    assert.ok(/\/robots\/hareket(-tam)?\.json/.test(s), `${f}: canlı hareket betiği bulunamadı`);
    for (const y of yorumlar) assert.ok(!YASAK.test(y), `${f}: JS yorumu iç ad ya da yasak ad taşıyor: ${y.slice(0, 140).replace(/\s+/g, ' ')}`);
  }
});

const gorunur = (s) => s.replace(/<script[\s>][\s\S]*?<\/script>/g, '').replace(/<style[\s>][\s\S]*?<\/style>/g, '');

test('4 · /robots bölümü: anlık dosyanın sayıları · 10 + 20 satır · "koşu"/"hüküm" sayısı yok', () => {
  const s = oku('robots.html');
  const b = gorunur(s).split('id="hareket"')[1].split('</section>')[0];
  const say = (a) => Number((b.match(new RegExp(`data-hk-sayac="${a}">(\\d+)<`)) || [])[1]);
  const sy = ANLIK.sayac;
  const gec = ['kaldi', 'sapti', 'hata', 'eksik', 'yarim'].reduce((t, x) => t + (sy.sonuc[x] || 0), 0);
  assert.deepEqual([say('s24'), say('g7'), say('gecmeyen7'), say('birlesme7'), say('sinama24'), say('sinama7')],
    [sy.s24, sy.g7, gec, sy.tur.birlesme || 0, sy.sinama24, sy.sinama7]);
  // D1 başlığı (kullanıcı 24 Eyl 20:3x "Recla 7/24 çalışıyor") + 29 Eyl 20:4x: "son 24 saatte 81 hareket yaziyor yanlis ... Tamamlanmis canli
  // isler birer hareket çeşidi evet ama tek hareket çeşidi değil": 24 saatin hareketi BİRİM BİRİM (jeton · araç çağrısı · model yanıtı ·
  // tamamlanan iş kaydı); iş kaydı sayısı gerçek iş (D1), tek başına "hareket" diye yazılmaz.
  const duz = b.replace(/<[^>]+>/g, '');
  // Onarım 1 B25 (4 Eki, METIN-SONUC §5 c-8): "son 24 saatte" günler sonra da şimdi gibi okunuyordu → iki cümle: kullanıcının sözü
  // «Recla 7/24 çalışıyor.» + ölçüm anına bağlı 24 saat («30 Eylül 2026’da, 18:07’ye kadarki 24 saatte robotlar …»).
  assert.ok(duz.includes('Recla 7/24 çalışıyor.') && / \d{4}’d[ae], \d\d:\d\d’y?[ae] kadarki 24 saatte robotlar /.test(duz), 'başlık yok');
  assert.ok(!duz.includes('Recla 7/24 çalışıyor · son 24 saatte '), 'bayat "son 24 saatte" başlığı döndü (B25)');
  assert.ok(duz.includes(`${sy.s24} tamamlanan iş kaydı`), 'iş kaydı sayısı gerçek iş değil');
  assert.ok(!duz.includes(`son 24 saatte ${sy.s24} hareket`), 'eski tek birimli başlık döndü (kullanıcı 29 Eyl 20:4x)');
  // Onarım O6 (fiş 20260930-0804): basılı üç birim kendi ölçüm anıyla bir cümlede, canlı listeden gelen iş kaydı ayrı cümlede kendi
  // yazım anıyla (eskiden 11 saatlik basılı sayı ile canlı sayı aynı cümlede yan yana okunuyordu).
  assert.match(duz, /kadarki 24 saatte robotlar (?:[\d,]+ (?:milyar|milyon)|[\d.]+|████) jeton işledi \(jeton: [^)]+\) · (?:[\d.]+|████) araç çağrısı · (?:[\d.]+|████) model yanıtı/);  // onarım 1 B25
  assert.ok(!/model yanıtı · [\d.]+ tamamlanan iş kaydı/.test(duz), 'basılı birimler ile canlı iş kaydı aynı cümlede (O6)');
  assert.match(b, /<b data-hk-sayac="s24">\d+<\/b> <span data-i18n="k\d+">tamamlanan iş kaydı<\/span> <span data-hk-sayac-an="[^"]+">/, 'iş kaydının kendi damgası yok (O6)');
  const liste = b.split('data-hk-liste>')[1].split('</ol>')[0];
  const devam = b.split('data-hk-devam>')[1].split('</ol>')[0];
  const robotsSon = ANLIK.son.filter((r) => r.kaynak !== 'konusma');     // H1: /robots bölümünde konuşma satırı yok
  assert.equal((liste.match(/<li class="hk-s( hk-sinama)?">/g) || []).length, Math.min(10, robotsSon.length));
  assert.equal((devam.match(/<li class="hk-s( hk-sinama)?">/g) || []).length, Math.max(0, Math.min(30, robotsSon.length) - 10));
  assert.ok(!/\d+ (koşu|hüküm|kayıt)\b|\((tamamı|all of it)\)/.test(b.replace(/<[^>]+>/g, ' ')), 'bölüm koşu/hüküm sayısı basmamalı');
  assert.match(b, /href="\/robots\/hareket"/);
});

test('4 · /robots/hareket: tek h1, anlık dosyanın her satırı, gün başlıkları gerçek ve sınama satırını ayrı tutar', () => {
  const s = gorunur(oku('robots/hareket/index.html'));
  assert.equal((s.match(/<h1/g) || []).length, 1);
  const sinama = ANLIK.son.filter((r) => r.tur === 'sinama').length;
  const konusma = ANLIK.son.filter((r) => r.tur === 'konusma').length;
  assert.equal((s.match(/<li class="hk-s">/g) || []).length, ANLIK.son.length - sinama);
  assert.equal((s.match(/<li class="hk-s hk-sinama">/g) || []).length, sinama);
  let gercek = 0, sn = 0, kn = 0;
  for (const m of s.matchAll(/<h2 class="gozetim"><span data-i18n="k\d+">([^<]*)<\/span>/g)) {
    const g = m[1].match(/ · (\d+) hareket/); if (g) gercek += Number(g[1]);
    const x = m[1].match(/ · (\d+) sınama ya da eski sürüm/); if (x) sn += Number(x[1]);
    const y = m[1].match(/ · (\d+) konuşma kaydı/); if (y) kn += Number(y[1]);
  }
  assert.deepEqual([gercek, sn, kn], [ANLIK.son.length - sinama - konusma, sinama, konusma]);
  // H1: konuşma sayacı satırı var; anlık dosya konuşma kaynağından önceyse 0 değil "bu basımda yok" der
  const b = gorunur(oku('robots/hareket/index.html')).split('data-hk-konusma>')[1].split('</p>')[0].replace(/<[^>]+>/g, '');
  if (typeof ANLIK.sayac.konusma24 === 'number') {
    assert.ok(b.includes(`son 24 saatte ${ANLIK.sayac.konusma24}, 7 günde ${ANLIK.sayac.konusma7}.`), b);
  } else {
    assert.ok(b.startsWith('Konuşma kaydı bu basımda yok'), b);
  }
});

test('6 · D1: sınama satırı yalnız iki etiketle gelir; sayaç dağılımlarında sınama yok (gerçek iş ayrı)', () => {
  const SIN = new Set(['akis_sinama', 'akis_eski_surum']);
  for (const r of ANLIK.son) assert.equal(r.tur === 'sinama', SIN.has(r.etiket), `${r.etiket} · ${r.tur}`);
  const sy = ANLIK.sayac;
  assert.ok(!('sinama' in sy.tur), 'tür dağılımı gerçek iş sayar, sınamayı değil');
  for (const a of ['sinama24', 'sinama7', 'sinama_toplam']) assert.equal(typeof sy[a], 'number', a);
  assert.equal(sy.g7, Object.values(sy.tur).reduce((t, x) => t + x, 0));
  // 0078: okuyucu gerçek ve sınamayı ayırır; tur CHECK'inde sinama var
  assert.match(MIG, /gercek as \(select g\.\* from gecmis g where g\.tur <> 'sinama'\)/);
  assert.match(MIG, /'sinama24', \(select count\(\*\) from sinama g/);
});

test('6 · D4: satır bağlantısı "kayıt" değil, günlüğün son satırını söyler (saat günlüğün kendi <time> öğesinden)', () => {
  const s = oku('robots.html') + oku('robots/hareket/index.html');
  assert.ok(!/class="hk-kanit"[^>]*><span data-i18n="k\d+">kayıt</.test(s), 'eski "kayıt" bağlantı adı kaldı');
  for (const ad of ['organizasyon', 'site', 'satis', 'kurulum']) {
    const zam = [...oku(`robots/${ad}/log/index.html`).matchAll(/<time datetime="(\d{4}-\d\d-\d\dT\d\d:\d\d)/g)].map((m) => m[1]).sort();
    const son = zam[zam.length - 1];
    const saat = son.slice(11, 16);
    if (s.includes(`href="/robots/${ad}/log"`)) {
      assert.match(s, new RegExp(`href="/robots/${ad}/log"><span data-i18n="k\\d+">günlük · son satırı \\d+ \\S+ ${saat}<`), ad);
    }
  }
});

test('6 · D5: toplayıcı ve 0078 boş paketle nabzı tazelemez', () => {
  assert.match(MIG, /if v_i = 0 then\s+return jsonb_build_object\('gelen', 0, 'yeni', 0, 'guncellenen', 0, 'nabiz', 'degismedi'\);/);
  // 0088: sayaç paketi satırsız olabilir; satır da sayaç da yoksa gönderilmez (D5 aynen)
  assert.match(oku('tools/kur/hareket.py'), /if not paket\.get\("satirlar"\)(?: and not paket\.get\("siniflar"\))?:\s+raise HareketDurdu\("boş paket/);
});

// 7 · öz-denetim 1. tur (Robotlar/site/kayit/20260924-pr60-ozdenetim-1/rapor.md): E1 satır 14 · E2 satır 13
test('7 · E1: "Recla 7/24 çalışıyor" başlığının altında ölçülmüş ayrım satırı; sayfa açıklık yüzdesi uydurmaz', () => {
  for (const f of ['robots.html', 'robots/hareket/index.html']) {
    const b = gorunur(oku(f)).split('data-hk-kip=')[1].split('</section>')[0].replace(/<[^>]+>/g, ' ');
    const i = b.indexOf('Recla 7/24 çalışıyor');
    assert.ok(i >= 0, `${f}: başlık yok`);
    const j = b.indexOf('7/24 şirketi anlatır, bu listeyi değil: robot hareketleri gün içinde öbekler hâlinde gelir');
    assert.ok(j > i, `${f}: ayrım satırı başlığın altında değil`);
    assert.ok(b.includes('açık kalma süresi bu listeden ayrı ölçülür; o ölçüm kurulana dek burada açıklık yüzdesi yazmaz'), `${f}: sistem açıklığı ayrımı yok`);
    assert.ok(!/%\s?\d|\d\s?%|uptime/i.test(b), `${f}: ölçülmemiş açıklık yüzdesi basılmış`);
  }
  assert.ok(oku('robots/hareket/index.html').includes('24/7 describes the company, not this list'), 'EN karşılığı sözlükte yok');
});

test('7 · E2: /robots/hareket meta açıklaması ≤160 ve güven cümlesi başta · title ≤60 · og = description · og:image 1200×630', () => {
  const s = oku('robots/hareket/index.html');
  const desc = s.match(/<meta name="description" content="([^"]*)">/)[1];
  const og = s.match(/<meta property="og:description" content="([^"]*)">/)[1];
  const title = s.match(/<title>([^<]*)<\/title>/)[1];
  assert.ok(desc.length <= 160, `description ${desc.length} > 160`);
  assert.ok(desc.startsWith('İş ortağı adı ve dosya yolu basılmaz.'), 'güven cümlesi başta değil');
  assert.equal(og, desc);
  assert.ok(title.length <= 60, `title ${title.length} > 60`);
  assert.match(s, /<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">/);
});

function jsYukle() {
  const s = oku('robots.html');
  const js = [...s.matchAll(/<script>\n([\s\S]*?)\n<\/script>/g)].map((m) => m[1]).find((x) => x.includes('RC_HAREKET'));
  assert.ok(js, 'canlı hareket betiği robots.html\'de yok');
  const K = { getAttribute: (a) => (a === 'data-hk-kip' ? 'ozet' : '/robots/hareket.json'), querySelector: () => null, querySelectorAll: () => [] };
  const window = {};
  const ctx = { window, document: { querySelector: () => K, documentElement: { lang: 'tr' }, hidden: false, addEventListener() {} },
    setInterval() {}, Intl, Date, Math, JSON, isNaN, String, Array };
  vm.runInNewContext(js, ctx);
  return window.RC_HAREKET;
}

test('5 · tarayıcı mantığı: canlı ≤60 dk · durdu >60 dk · bozuk ya da dış bağlantılı cevap → basılı', () => {
  const H = jsYukle();
  const satir = { zaman: '2026-09-24T19:38:18+03:00', robot: 'organizasyon', tur: 'denetim', sonuc: 'gecti', pr: 58, sure_sn: null,
    kanit_yolu: '/robots/organizasyon/log', kaynak: 'kayit', etiket: 'denetim_fis', tr: 'x', en: 'x' };
  const v = (dk, ek = {}) => ({ surum: 1, simdi: '2026-09-24T20:00:00+03:00',
    son_yazim: new Date(Date.parse('2026-09-24T20:00:00+03:00') - dk * 60000).toISOString(), son: [satir], sayac: {}, ...ek });
  assert.deepEqual({ ...H.durum(v(5)) }, { kip: 'canli', dk: 5 });
  assert.deepEqual({ ...H.durum(v(60)) }, { kip: 'canli', dk: 60 });
  assert.deepEqual({ ...H.durum(v(61)) }, { kip: 'durdu', dk: 61 });
  assert.deepEqual({ ...H.durum(v(5), 10 * 60000) }, { kip: 'canli', dk: 15 }, 'sayfa açık kaldıkça dakika ilerler');
  assert.equal(H.durum(null).kip, 'basili');
  assert.equal(H.durum({ code: 'PGRST202', message: 'Could not find the function' }).kip, 'basili', '0078 uygulanmadan önceki 404 gövdesi');
  assert.equal(H.durum(v(5, { son_yazim: null })).kip, 'basili', 'toplayıcı hiç yazmadıysa canlı denmez');
  assert.equal(H.durum(v(5, { son: [] })).kip, 'basili', 'D5: son yazım taze ama hareket listesi boşsa canlı denmez');
  assert.equal(H.durum(v(5, { son: [{ ...satir, kanit_yolu: 'https://ornek.com' }] })).kip, 'basili');
  assert.equal(H.durum(v(5, { son: [{ ...satir, robot: 'github' }] })).kip, 'basili');
  assert.equal(H.once(0, 'tr'), 'az önce');
  assert.equal(H.once(4, 'tr'), '4 dk önce');
  assert.equal(H.once(125, 'tr'), '2 sa önce');
  assert.equal(H.once(4, 'en'), '4 min ago');
  assert.equal(H.once(3000, 'en'), '2 days ago');
});

// ── 8 · H1 + H2 (25 Eyl) ─────────────────────────────────────────────────────────────────────────────────────────────
function portalJs(dosya) {
  const s = oku(dosya);
  const js = [...s.matchAll(/<script>\n([\s\S]*?)\n<\/script>/g)].map((m) => m[1]).find((x) => x.includes('RC_CANLI'));
  assert.ok(js, `${dosya}: canlı hareket betiği yok`);
  return js;
}

function portalYukle(dosya) {
  const K = { getAttribute: () => '/recla/hareket.json', querySelector: () => null };
  const window = {};
  const ctx = { window, document: { querySelector: (q) => (q === '[data-hk-portal]' ? K : null), hidden: false, addEventListener() {} },
    setInterval() {}, Intl, Date, Math, JSON, isNaN, String, Array, Object };
  vm.runInNewContext(portalJs(dosya), ctx);
  return window.RC_CANLI;
}

test('8 · H2 working-robots: "0 sürüyor" yok · son hareket kutusu gizli başlar · canlı bölüm kendi sahibinin adresinden', () => {
  for (const s of ['recla', 'supervise']) {
    const d = oku(`${s}/working-robots.html`);
    const g = gorunur(d);
    assert.ok(!/<b>0<\/b><span>sürüyor<\/span>/.test(d), `${s}: ilk ekranda "0 sürüyor"`);
    assert.ok(!/· 0 sürüyor|, 0 sürüyor/.test(g), `${s}: kayıt akışında "0 sürüyor"`);
    assert.match(d, /<div class="m-sayi" data-hk-son hidden><b data-hk-son-once><\/b><span data-hk-son-ne><\/span><\/div>/);
    assert.match(d, new RegExp(`<section class="bolum" data-hk-portal data-hk-kaynak="/${s}/hareket\\.json"><h2 class="gozetim">Canlı hareket</h2>`));
    assert.match(g, /data-hk-durum>canlı akış bağlanmadı</, `${s}: basılı hâl dürüst boş durum değil`);
    // B8: sonsuz süs animasyonu yok; betik sınıf/animasyon eklemez, "sürüyor" nabzını kullanmaz, metni yalnız textContent'le yazar
    const js = portalJs(`${s}/working-robots.html`);
    assert.ok(!/animation|infinite|h-suruyor|setTimeout|innerHTML/.test(js), `${s}: canlı betikte süs animasyonu ya da innerHTML`);
    const yorum = js.replace(/"(?:\\.|[^"\\])*"/g, '""').match(/\/\*[\s\S]*?\*\//g) || [];
    for (const y of yorum) assert.ok(!/\.py\b|robot_hareket_|0078|0082|vercel|supabase|n8n|github|claude/i.test(y), `${s}: JS yorumu iç ad taşıyor`);
  }
  // 0083 görünürlük (kullanıcı 25 Eyl): müşteri portalında Recla'nın işi + kendi işi, başka müşteri yok; /recla'da bütün iş, adı
  // izinli olmayan müşteri "müşteri için". Ajan listesi basılı hâlde gizli (veri yoksa gösterilmez).
  const bolum = (s) => gorunur(oku(`${s}/working-robots.html`)).split('data-hk-portal')[1].split('</section>')[0];
  assert.match(bolum('recla'), /bütün hareketi gösterir: Recla'nın kendi işi/);
  // K59b (29 Eyl 02:44 "Müşteri sayfasından çıksın"): "şef" iç unvanı müşteri portalında "lider robot" (tek prototip ONARIM 2)
  assert.match(bolum('recla'), /Recla’nın konuşmasından yazılan tek cümlelik kayıtlar, robotların açtığı ajanların koşuları\) ve iş ortakları için yapılan iş/);
  assert.match(bolum('recla'), /yazılı ad izni kayıtlı değilse yazmaz; o satırda "iş ortağı için" yazar/);
  assert.match(bolum('supervise'), /bu işe ait hareketi ve Recla'nın kendi işini gösterir/);
  assert.match(bolum('supervise'), /Başka bir müşteriye ait hareket burada yok\./);   // DKS §AH: üretici (kur_musteri, #161 kaynağı) metni; 'iş ortağına' düzeltmesi COPY-BEKLEYEN C7
  for (const s of ['recla', 'supervise']) {
    assert.match(bolum(s), /<div class="kosu m-akis" data-hk-ajan hidden>/, `${s}: ajan listesi basılı hâlde gizli değil`);
    assert.match(bolum(s), /<p class="m-not" data-hk-ajan-not hidden>Bütün ajan koşularının kaydı ve her birinin adım adım logu: <a href="\/robots\/hareket#ajanlar">robotların hareket defteri<\/a>\. <code class="k">XJUqWH34<\/code><\/p>/);
  }
});

test('8 · kırmızı: "0 sürüyor", süs animasyonu ya da görünürlük metninin eski hâle dönmesi 8. testin kalıplarına takılır', () => {
  const d = oku('recla/working-robots.html');
  const bozuk = d.replace('<div class="m-sayi" data-hk-son hidden>', '<div class="m-sayi"><b>0</b><span>sürüyor</span></div><div class="m-sayi" data-hk-son hidden>');
  assert.notEqual(bozuk, d);
  assert.ok(/<b>0<\/b><span>sürüyor<\/span>/.test(bozuk), '"0 sürüyor" kalıbı kör');
  const js = portalJs('recla/working-robots.html');
  const js2 = js.replace('roz.classList.toggle', 'roz.style.animation="nabiz 1.6s infinite";roz.classList.toggle');
  assert.notEqual(js2, js);
  assert.ok(/animation|infinite|h-suruyor|setTimeout|innerHTML/.test(js2), 'süs animasyonu kalıbı kör');
  // eski kural (müşteri portalında yalnız müşterinin işi) geri gelirse görünürlük kalıbı düşer
  const sv = gorunur(oku('supervise/working-robots.html')).split('data-hk-portal')[1].split('</section>')[0];
  const eski = sv.replace("bu işe ait hareketi ve Recla'nın kendi işini gösterir", 'yalnız bu işe ait hareketi gösterir');
  assert.notEqual(eski, sv);
  assert.ok(!/bu işe ait hareketi ve Recla'nın kendi işini gösterir/.test(eski), 'görünürlük kalıbı kör');
});

test('8 · H2 tarayıcı mantığı: canlı ≤60 dk · durdu >60 dk · son yazım yoksa bağlanmadı · bozuk cevap basılı', () => {
  const C = portalYukle('recla/working-robots.html');
  const satir = { zaman: '2026-09-25T16:43:00+03:00', robot: 'sef', tur: 'konusma', sonuc: 'kaydedildi', pr: null, sure_sn: null,
    kanit_yolu: null, kaynak: 'konusma', etiket: 'konusma_karar', ozet: 'Sitenin ana sayfası yeniden ölçüldü.', tr: 'konuşmada karar', en: 'x' };
  const v = (dk, ek = {}) => ({ surum: 1, sahip: 'recla', simdi: '2026-09-25T17:00:00+03:00',
    son_yazim: new Date(Date.parse('2026-09-25T17:00:00+03:00') - dk * 60000).toISOString(), son: [satir], sayac: {}, ...ek });
  assert.deepEqual({ ...C.durum(v(5)) }, { kip: 'canli', dk: 5 });
  assert.deepEqual({ ...C.durum(v(60)) }, { kip: 'canli', dk: 60 });
  assert.deepEqual({ ...C.durum(v(61)) }, { kip: 'durdu', dk: 61 });
  assert.deepEqual({ ...C.durum(v(5), 10 * 60000) }, { kip: 'canli', dk: 15 }, 'sayfa açık kaldıkça dakika ilerler');
  assert.equal(C.durum(v(5, { son_yazim: null })).kip, 'yok', 'toplayıcı hiç yazmadıysa "canlı" denmez');
  assert.equal(C.durum(null).kip, 'basili');
  assert.equal(C.durum({ code: 'PGRST202', message: 'Could not find the function' }).kip, 'basili', '0082 uygulanmadan önceki 404 gövdesi');
  assert.equal(C.durum(v(5, { sahip: undefined })).kip, 'basili', 'sahip okuyucusunun cevabı değil');
  assert.equal(C.durum(v(5, { son: [{ ...satir, robot: 'github' }] })).kip, 'basili');
  assert.equal(C.durum(v(5, { son: [{ ...satir, sonuc: 'suruyor' }] })).kip, 'basili');
  assert.equal(C.durum(v(5, { son: [{ ...satir, ozet: 7 }] })).kip, 'basili');
  assert.equal(C.once(0), 'az önce');
  assert.equal(C.once(12), '12 dk önce');
  assert.equal(C.once(125), '2 sa önce');
  assert.equal(C.once(3000), '2 gün önce');
  assert.equal(C.kisa(12), '12 dk');
});

test('8 · H2 portal sözlükleri = toplayıcı kümeleri (robot · sonuç · kaynak)', () => {
  const r = spawnSync('python3', ['-c', [
    'import ast, json',
    'm = ast.parse(open("tools/kur/kur_musteri.py", encoding="utf-8").read())',
    'out = {}',
    'for n in m.body:',
    '    if isinstance(n, ast.Assign) and len(n.targets) == 1 and getattr(n.targets[0], "id", "") in ("CANLI_ROBOT", "CANLI_SONUC", "CANLI_KAYNAK", "CANLI_ROL", "CANLI_TUS", "CANLI_AJAN_SONUC"):',
    '        v = ast.literal_eval(n.value)',
    '        out[n.targets[0].id] = sorted(v)',
    '        if n.targets[0].id == "CANLI_ROL": out["CANLI_ROL_AD"] = {k: list(x) for k, x in v.items()}',
    'print(json.dumps(out))'].join('\n')], { cwd: KOK, encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  const d = JSON.parse(r.stdout);
  assert.deepEqual(d.CANLI_ROBOT, [...SOZ.robot].sort(), 'portal robot adları toplayıcının robot kümesiyle eş');
  assert.deepEqual(d.CANLI_SONUC, [...SOZ.sonuc].sort(), 'portal sonuç adları toplayıcının sonuç kümesiyle eş');
  assert.deepEqual(d.CANLI_KAYNAK, [...SOZ.kaynak, 'olay'].sort(), 'portal kaynak adları = toplayıcı kaynakları + kurulmamış olay kaynağı');
  // 0083: ajan sözlükleri (rol adı ve tamlayanı birebir: "Reader'ın asistan robotu" · "kod ajanının asistan robotu")
  assert.deepEqual(d.CANLI_ROL, [...SOZ.rol].sort());
  for (const [k, v] of Object.entries(d.CANLI_ROL_AD)) assert.deepEqual(v, SOZ.rol_ad[k].slice(0, 2), k);
  assert.deepEqual(d.CANLI_TUS, [...SOZ.tus].sort());
  assert.deepEqual(d.CANLI_AJAN_SONUC, [...SOZ.ajan_sonuc].sort());
  assert.ok(!Object.values(SOZ.rol_ad).some((v) => /ders/i.test(v.join(' '))), 'rol adında "ders" yok: "ders okuyucu" yayında "kaynak okuyucu"');
});

test('8 · 0083 portal mantığı: sahip etiketi görünürlük kuralıyla · ajan satırı doğrulaması', () => {
  const C = portalYukle('recla/working-robots.html');
  // /recla: müşterinin satırı adsız "müşteri için"; ad izni kayıtlıysa adıyla · müşteri portalı: Recla'nın satırı "Recla'nın işi"
  assert.equal(C.etiket({ sahip: 'musteri' }, { sahip: 'recla' }), ' · iş ortağı için');  // F5 kelime haritası
  assert.equal(C.etiket({ sahip: 'supervise' }, { sahip: 'recla', musteri_adlari: {} }), ' · iş ortağı için');
  assert.equal(C.etiket({ sahip: 'supervise' }, { sahip: 'recla', musteri_adlari: { supervise: 'Supervise' } }), ' · Supervise için');
  assert.equal(C.etiket({ sahip: 'recla' }, { sahip: 'recla' }), '');
  assert.equal(C.etiket({ sahip: 'recla' }, { sahip: 'supervise' }), " · Recla'nın işi");
  assert.equal(C.etiket({ sahip: 'supervise' }, { sahip: 'supervise' }), '');
  const k = { zaman: '2026-09-25T16:00:00+03:00', rol: 'kod', ust: 'reader', tus: 'sef_fisi', sonuc: 'bitti', sure_sn: 360, arac: 42,
    jeton: 146202, ozet: "Recla'nın asistan robotu, kod ajanı olarak 42 araç adımıyla işini bitirdi.", sahip: 'recla', kosu: 'a1b2c3d4e5f6', adim: 42, gizli: 3 };
  const a = (son) => ({ sayac: { toplam: son.length, rol: { kod: son.length } }, son });
  assert.equal(C.ajanGecerli(a([k])), true);
  assert.equal(C.ajanGecerli(a([{ ...k, jeton: null }])), true, 'ölçülemeyen jeton null olur, satır geçer');
  for (const bozuk of [{ rol: 'github' }, { sonuc: 'gecti' }, { tus: 'kullanici' }, { ust: 'a1b2c3d4e5f6a7b8c' }, { jeton: '146202' }, { zaman: 'dün' }]) {
    assert.equal(C.ajanGecerli(a([{ ...k, ...bozuk }])), false, JSON.stringify(bozuk));
  }
  assert.equal(C.ustAd('reader'), "Recla'nın asistan robotu");
  assert.equal(C.ustAd('envanter'), 'envanter ajanının asistan robotu');
  assert.equal(C.ustAd('belirsiz'), 'üstü belirsiz asistan robot');
  assert.equal(C.sure(360), '6 dk');
  assert.equal(C.sure(null), 'süre ölçülemedi');
});

// ── 9 · 0083: /robots/hareket ajan bölümü (betik mantığı, basılı hâl) ────────────────────────────────────────────────────
function ajanYukle() {
  const s = oku('robots/hareket/index.html');
  const js = [...s.matchAll(/<script>\n([\s\S]*?)\n<\/script>/g)].map((m) => m[1]).find((x) => x.includes('RC_AJAN'));
  assert.ok(js, 'ajan betiği /robots/hareket\'te ayrı <script> bloğunda değil');
  assert.ok(!js.includes('RC_HAREKET'), 'ajan betiği ortak betikle aynı blokta (biri düşerse öteki de düşer)');
  const K = { getAttribute: (a) => (a === 'data-ha-kaynak' ? '/robots/hareket-ajan/' : '/robots/hareket-log/'), querySelector: () => null, querySelectorAll: () => [] };
  const window = {};
  const ctx = { window, document: { querySelector: (q) => (q === '[data-ha]' ? K : null), documentElement: { lang: 'tr' }, hidden: true, addEventListener() {} },
    setInterval() {}, Intl, Date, Math, JSON, isNaN, String, Array, Object };
  vm.runInNewContext(js, ctx);
  return { A: window.RC_AJAN, js };
}

test('9 · /robots/hareket ajan bölümü: basılı hâl dürüst boş · betik yalnız aynı kökenden · sayfalı liste ve log doğrulaması', () => {
  const s = oku('robots/hareket/index.html');
  const g = gorunur(s);
  assert.equal((g.match(/id="ajanlar"/g) || []).length, 1);
  assert.match(g, /<p class="ha-kosan" data-ha-kosan hidden>/, '"şu an koşan" satırı basılı hâlde gizli (veri yoksa gösterilmez)');
  assert.ok(g.indexOf('data-ha-kosan') < g.indexOf('data-hk-gunler') && g.indexOf('<h1') < g.indexOf('data-ha-kosan'), 'şu an koşan satırı sayfanın üstünde');
  assert.match(g, /<ol class="hk-liste" data-ha-liste><\/ol>/, 'basılı hâlde ajan satırı yok (sayı uydurulmaz)');
  assert.match(g, /data-ha-kaynak="\/robots\/hareket-ajan\/" data-ha-log="\/robots\/hareket-log\/"/);
  assert.ok(!/işlenen token|tokens? processed/i.test(s), 'sayfada "token" sözcüğü yok (işlenen jeton)');
  const { A, js } = ajanYukle();
  assert.ok(!/animation|infinite|setTimeout|innerHTML/.test(js), 'ajan betiğinde süs animasyonu ya da innerHTML');
  const k = { zaman: '2026-09-25T16:00:00+03:00', rol: 'kanit-toplayici', ust: 'envanter', tus: 'sef_fisi', sonuc: 'bitti', sure_sn: 75, arac: 3,
    jeton: null, ozet: 'Envanter ajanının asistan robotu, kanıt toplayıcı olarak 3 araç adımıyla işini bitirdi.', sahip: 'musteri', kosu: '0123456789ab', adim: 3, gizli: 1 };
  const sayfa = (kosular, ek = {}) => ({ surum: 1, simdi: '2026-09-25T16:10:00+03:00', son_yazim: '2026-09-25T16:05:00+03:00', kosan: 2,
    sayac: { toplam: 1480, s24: 300, g7: 1200, rol: { 'kanit-toplayici': 13 }, sonuc: { bitti: 1 }, tus: { sef_fisi: 1 } }, sayfa: 1, n: 50, sayfa_sayisi: 30,
    musteri_adlari: {}, kosular, ...ek });
  assert.equal(A.gecerli(sayfa([k])), true);
  for (const bozuk of [{ kosu: '0123456789abcdef0123456789abcdef01234567' }, { kosu: 'ZZZ' }, { rol: 'claude' }, { ust: 'oturum-1' }, { jeton: '10' }, { sonuc: 'gecti' }]) {
    assert.equal(A.gecerli(sayfa([{ ...k, ...bozuk }])), false, JSON.stringify(bozuk));
  }
  assert.equal(A.gecerli({ code: 'PGRST202', message: 'Could not find the function' }), false, '0083 uygulanmadan önceki 404 gövdesi');
  const log = (adimlar) => ({ surum: 1, sayfa: 1, sayfa_sayisi: 1, adimlar });
  assert.equal(A.logGecerli(log([[0, 'komut', 'Count lines in the report', 0], [4, 'okuma', null, 0], [9, 'komut', null, 1]])), true);
  assert.equal(A.logGecerli(log([[9, 'komut', 'Mail to Nermin Hanım', 1]])), false, 'gizli adım metin taşıyamaz');
  assert.equal(A.logGecerli(log([[9, 'github', null, 0]])), false, 'adım türü kümede olmalı');
  assert.equal(A.logGecerli(log([[9, 'komut', null]])), false, 'adım dört parçalı');
  assert.equal(A.ustAd('reader', 'tr'), "Recla'nın asistan robotu");
  assert.equal(A.ustAd('envanter', 'tr'), 'envanter ajanının asistan robotu');
  assert.equal(A.ustAd('envanter', 'en'), "inventory agent's assistant robot");
  assert.equal(A.sure(4000, 'tr'), '1 sa 7 dk');
  assert.equal(A.sure(null, 'en'), 'duration not measured');
});

// (b) Ajan listesinin isteği düşerse hata sessiz yutulmaz: konsola iz + veri hiç gelmediyse özet satırında okunur hata (#71 denetçisi,
// 27 Eyl: boş .catch(function(){})). Önceki veri geldiyse o kalır, yalnız konsola iz düşer.
function ajanCanli(fetchSahte, lang = 'tr') {
  const s = oku('robots/hareket/index.html');
  const js = [...s.matchAll(/<script>\n([\s\S]*?)\n<\/script>/g)].map((m) => m[1]).find((x) => x.includes('RC_AJAN'));
  const oz = { textContent: 'basılı', nit: { 'data-i18n': '' }, removeAttribute(a) { delete this.nit[a]; }, setAttribute(a, v) { this.nit[a] = v; } };
  const K = { getAttribute: (a) => (a === 'data-ha-kaynak' ? '/robots/hareket-ajan/' : '/robots/hareket-log/'),
    querySelector: (q) => (q === '[data-ha-ozet-metin]' ? oz : null), querySelectorAll: () => [] };
  const hatalar = [], araliklar = [];
  const console = { error: (...a) => hatalar.push(a.join(' ')) };
  const window = { fetch: fetchSahte, console };
  const ctx = { window, fetch: fetchSahte, console, document: { querySelector: (q) => (q === '[data-ha]' ? K : null), documentElement: { lang }, hidden: false, addEventListener() {} },
    setInterval: (f, ms) => araliklar.push([f, ms]), Intl, Date, Math, JSON, isNaN, String, Array, Object };
  vm.runInNewContext(js, ctx);
  return { oz, hatalar, yenile: () => araliklar.find((x) => x[1] === 300000)[0]() };
}
const bekle = () => new Promise((r) => setImmediate(r));

test('9 · ajan listesi okunamazsa: özet satırında okunur hata + konsola iz (sessiz catch yok) · veri gelirse sayılar', async () => {
  const gecerliCevap = { surum: 1, simdi: '2026-09-25T16:10:00+03:00', son_yazim: '2026-09-25T16:05:00+03:00', kosan: 0,
    sayac: { toplam: 1480, s24: 3, g7: 12, rol: { 'kanit-toplayici': 13 } }, sayfa: 1, n: 50, sayfa_sayisi: 1, musteri_adlari: {}, kosular: [] };
  const kirmizi = [
    ['istek düştü', () => Promise.reject(new TypeError('Failed to fetch'))],
    ['500', () => Promise.resolve({ ok: false, json: () => Promise.resolve(null) })],
    ['bozuk gövde', () => Promise.resolve({ ok: true, json: () => Promise.resolve({ code: 'PGRST202' }) })],
  ];
  for (const [ad, f] of kirmizi) {
    const c = ajanCanli(f); await bekle(); await bekle();
    assert.equal(c.oz.textContent, 'Ajan koşuları canlı akıştan okunamadı; 5 dakikada bir yeniden denenir.', `${ad}: okunur hata yok`);
    assert.ok('data-ha-hata' in c.oz.nit && !('data-i18n' in c.oz.nit), `${ad}: hata işareti`);
    assert.equal(c.hatalar.length, 1, `${ad}: konsola iz düşmedi`);
    assert.match(c.hatalar[0], /ajan koşuları okunamadı/);
  }
  const en = ajanCanli(kirmizi[0][1], 'en'); await bekle(); await bekle();
  assert.equal(en.oz.textContent, 'Agent runs could not be read from the live feed; retried every 5 minutes.');
  // yeşil: geçerli cevap → sayılar, hata işareti yok, konsol temiz
  let sira = [() => Promise.resolve({ ok: true, json: () => Promise.resolve(gecerliCevap) })];
  const y = ajanCanli(() => sira.shift()()); await bekle(); await bekle();
  assert.equal(y.oz.textContent, '1 rol, 1.480 koşu');
  assert.ok(!('data-ha-hata' in y.oz.nit));
  assert.equal(y.hatalar.length, 0);
  // önceki veri varken sonraki yenileme düşerse: sayılar kalır, konsola iz düşer
  sira = [() => Promise.reject(new TypeError('Failed to fetch'))];
  y.yenile(); await bekle(); await bekle();
  assert.equal(y.oz.textContent, '1 rol, 1.480 koşu');
  assert.equal(y.hatalar.length, 1);
});

// (f) K51 (27 Eyl, ders kararları 9): "Recla'yı kurdu" yalnız PCS Yazılım'dır; robotlar Recla'yı "inşa ediyor ve çalıştırıyor".
// Nesnesi sistem olan "kurulum robotu", "kuruluyor", "kurulana dek" kalır (kök "kurul", bu kalıba girmez). Türkçe sözcük sınırı \b ile
// değil harf bakışıyla (CLAUDE.md §1).
const KURAN_AILESI = /(?<!\p{L})(kuran|kuruyor|kurdu|kurduğ|kurar)\p{L}*/gu;
const kuranSay = (metin) => [...metin.matchAll(KURAN_AILESI)].filter((m) => {
  const cumle = metin.slice(Math.max(0, metin.lastIndexOf('.', m.index) + 1), m.index);
  return !cumle.includes('PCS Yazılım');
}).map((m) => metin.slice(Math.max(0, m.index - 40), m.index + m[0].length));

test('K51 · /robots/hareket: "kuran/kuruyor/kurdu" ailesi 0 (öznesi PCS Yazılım hariç) · robotlar Recla\'yı inşa ediyor', () => {
  const s = oku('robots/hareket/index.html');
  assert.deepEqual(kuranSay(s), [], 'basılı sayfada (görünür metin + dil sözlüğü)');
  assert.deepEqual(kuranSay(oku('tools/kur/kur_hareket.py')), [], 'üretici kaynağında');
  assert.match(gorunur(s), /Recla'yı inşa eden robotların/);
  assert.match(s, /robots building Recla/);
  // kırmızı: eski cümle ve öteki çekimler yakalanır; nesnesi sistem olanlar ve PCS Yazılım öznesi geçer
  for (const kotu of ["Recla'yı kuran robotların işi", "Recla'yı Recla'nın robotları kuruyor.", 'Robotlar Recla\'yı kurdu.']) {
    assert.equal(kuranSay(kotu).length, 1, kotu);
  }
  for (const iyi of ['kurulum robotu', 'yeni sürüm canlıya kuruluyor', 'o ölçüm kurulana dek', "Recla'yı PCS Yazılım kurdu."]) {
    assert.deepEqual(kuranSay(iyi), [], iyi);
  }
});

// /robots "Canlı hareket" ve /robots/hareket ortak betiği: istek düşerse hata sessiz yutulmaz (şef kararı, #88; eski boş
// .catch(function(){})). Konsola iz + veri hiç gelmediyse durum satırında okunur hata; önceki veri korunur; boş liste (D5) hata değil.
function hareketCanli(dosya, fetchSahte, lang = 'tr', bozucu = null) {
  const s = oku(dosya);
  let js = [...s.matchAll(/<script>\n([\s\S]*?)\n<\/script>/g)].map((m) => m[1]).find((x) => x.includes('RC_HAREKET'));
  assert.ok(js, `${dosya}: canlı hareket betiği yok`);
  if (bozucu) js = bozucu(js);
  const sinif = () => { const k = new Set(); return { add: (...a) => a.forEach((x) => k.add(x)), remove: (...a) => a.forEach((x) => k.delete(x)), has: (x) => k.has(x) }; };
  const nit = (o) => Object.assign(o, { nit: {}, removeAttribute(a) { delete this.nit[a]; }, setAttribute(a, v) { this.nit[a] = v; } });
  const kutu = nit({ classList: sinif() }), yazi = nit({ textContent: 'Basılı son durum: …' });
  const damga = nit({ textContent: '(basılı damga)' });        // "tamamlanan iş kaydı"nın kendi damgası (O6)
  yazi.nit['data-i18n'] = '';
  const K = { getAttribute: (a) => (a === 'data-hk-kip' ? 'ozet' : '/robots/hareket.json'),
    querySelector: (q) => (q === '[data-hk-durum]' ? kutu : q === '[data-hk-durum-metin]' ? yazi : q === '[data-hk-sayac-an]' ? damga : null),
    querySelectorAll: () => [] };
  const hatalar = [], notlar = [], araliklar = [];
  const console = { error: (...a) => hatalar.push(a.join(' ')), info: (...a) => notlar.push(a.join(' ')) };
  const window = { fetch: fetchSahte, console };
  const ctx = { window, fetch: fetchSahte, console, document: { querySelector: (q) => (q === '[data-hk]' ? K : null), documentElement: { lang }, hidden: false, addEventListener() {} },
    setInterval: (f, ms) => araliklar.push([f, ms]), Intl, Date, Math, JSON, isNaN, String, Array, Object };
  vm.runInNewContext(js, ctx);
  return { kutu, yazi, damga, hatalar, notlar, yenile: () => araliklar.find((x) => x[1] === 300000)[0]() };
}

// Onarım 2. tur K2 (denetçi 30 Eyl 17:35): canlı veri gelince "tamamlanan iş kaydı" damgası Türkçe sayfada İngilizce yazılıyordu
// ("Son 24 saatte 48 tamamlanan iş kaydı (live list, last written 6 dk önce)"). Bu betikte dil() "tr"/"en" dizgesi döndürür; eski
// koşul dizgeyi doğruluk değeri sayıyordu, iki dilde de doğruydu. 4. test yalnız basılı özniteliğe bakar; damga METNİ burada canlı
// cevapla, iki dilde ölçülür.
test('5 · canlı damga (O6): "tamamlanan iş kaydı" damgası canlı veriyle Türkçe sayfada Türkçe, İngilizce sayfada İngilizce', async () => {
  const simdi = new Date(), yazim = new Date(simdi.getTime() - 6 * 60000).toISOString();
  const v = { surum: 1, simdi: simdi.toISOString(), son_yazim: yazim, sayac: { s24: 48, g7: 60, sonuc: {}, tur: {} },
    son: [{ zaman: yazim, robot: SOZ.robot[0], sonuc: SOZ.sonuc[0], tur: 'kosu', tr: 'bir görevi koştu', en: 'ran a task', kanit_yolu: null, pr: null }] };
  const cevap = () => Promise.resolve({ ok: true, json: () => Promise.resolve(v) });
  // B26 (tek prototip onarım 2 · METIN c-9): Türkçe sayfada tek saat → parantezli ikinci saat yok; İngilizce aynen (eşlemede EN yok)
  const TR = '', EN = '(live list, last written 6 min ago)';
  for (const dosya of ['robots.html', 'robots/hareket/index.html']) {
    const tr = hareketCanli(dosya, cevap, 'tr'); await bekle(); await bekle();
    assert.equal(tr.damga.textContent, TR, `${dosya}: Türkçe sayfada canlı damga`);
    assert.equal(tr.damga.nit['data-hk-sayac-an'], yazim, `${dosya}: damga, değerle aynı cevabın yazım anını taşımıyor`);
    const en = hareketCanli(dosya, cevap, 'en'); await bekle(); await bekle();
    assert.equal(en.damga.textContent, EN, `${dosya}: İngilizce sayfada canlı damga`);
    // kırmızı: eski koşul geri gelirse Türkçe sayfa denetçinin ölçtüğü karışık damgayı yazar; yukarıdaki eşitlik bunu yakalar
    const eski = hareketCanli(dosya, cevap, 'tr', (js) => {
      const b = js.replace('l==="en"?"(live list', 'l?"(live list');
      assert.notEqual(b, js, `${dosya}: bozucu uygulanmadı (damga satırı değişmiş)`);
      return b;
    });
    await bekle(); await bekle();
    assert.equal(eski.damga.textContent, '(live list, last written 6 dk önce)', `${dosya}: kırmızı örnek eski hatayı üretmedi`);
  }
});

test('5 · canlı hareket okunamazsa: durum satırında okunur hata + konsola iz (sessiz catch yok) · veri gelirse canlı · boş liste hata değil', async () => {
  const simdi = new Date().toISOString();
  const gecerliCevap = { surum: 1, simdi, son_yazim: simdi, sayac: { s24: 1, g7: 1, sonuc: {}, tur: {} },
    son: [{ zaman: simdi, robot: SOZ.robot[0], sonuc: SOZ.sonuc[0], tur: 'kosu', tr: 'bir görevi koştu', en: 'ran a task', kanit_yolu: null, pr: null }] };
  const cevap = (v, ok = true) => () => Promise.resolve({ ok, json: () => Promise.resolve(v) });
  const kirmizi = [['istek düştü', () => Promise.reject(new TypeError('Failed to fetch'))], ['500', cevap(null, false)], ['bozuk gövde', cevap({ code: 'PGRST202' })]];
  for (const dosya of ['robots.html', 'robots/hareket/index.html']) {
    for (const [ad, f] of kirmizi) {
      const c = hareketCanli(dosya, f); await bekle(); await bekle();
      assert.equal(c.yazi.textContent, 'Canlı akış okunamadı; aşağıdaki liste basılı son durumdur. 5 dakikada bir yeniden denenir.', `${dosya} · ${ad}: okunur hata yok`);
      assert.ok(c.kutu.classList.has('hk-durdu') && 'data-hk-hata' in c.kutu.nit && !('data-i18n' in c.yazi.nit), `${dosya} · ${ad}: hata biçimi`);
      assert.equal(c.hatalar.length, 1, `${dosya} · ${ad}: konsola iz düşmedi`);
      assert.match(c.hatalar[0], /canlı hareket okunamadı/);
    }
    const en = hareketCanli(dosya, kirmizi[0][1], 'en'); await bekle(); await bekle();
    assert.equal(en.yazi.textContent, 'The live feed could not be read; the list below is the printed snapshot. Retried every 5 minutes.');
    // D5: geçerli ama boş liste → basılı son durum kalır, hata metni yok, konsola yalnız not
    const bos = hareketCanli(dosya, cevap({ ...gecerliCevap, son: [] })); await bekle(); await bekle();
    assert.equal(bos.yazi.textContent, 'Basılı son durum: …');
    assert.equal(bos.hatalar.length, 0); assert.equal(bos.notlar.length, 1);
    // yeşil: veri gelir → canlı; sonraki yenileme düşerse veri korunur, konsola iz düşer
    let sira = [cevap(gecerliCevap)];
    const y = hareketCanli(dosya, () => sira.shift()()); await bekle(); await bekle();
    assert.match(y.yazi.textContent, /^Hareket listesinin son kaydı: \d{1,2} \S+ \d{4}, \d\d:\d\d/, dosya);   // B26 · METIN c-9: «Hareket listesinin son kaydı: <tarih saat>»; canlı = kutunun sınıfı
    assert.ok(y.kutu.classList.has('hk-canli') && !('data-hk-hata' in y.kutu.nit));
    assert.equal(y.hatalar.length, 0);
    const onceki = y.yazi.textContent;
    sira = [() => Promise.reject(new TypeError('Failed to fetch'))];
    y.yenile(); await bekle(); await bekle();
    assert.equal(y.yazi.textContent, onceki, `${dosya}: önceki veri korunmadı`);
    assert.equal(y.hatalar.length, 1);
  }
});
