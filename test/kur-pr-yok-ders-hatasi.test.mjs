// =============================================================================
// PR'sız denetim kaydı + DersCozulemedi tek satır · 7 Eki 2026 (PR #155, denetçi 155 ◐1 + ◐2).
// Neden: hukum.json'da pr null ya da "" (PR'sız denetim) en yeni olunca kur_kosu.satirlar int(None) ile, kur_log.oku_organizasyon
// int("") ile çöküyordu (main 9bc45bb2). kur_musteri'de yakalanmayan DersCozulemedi (kilit defterinde 'iki aday') Python izi basıyordu.
//   1 · kur_kosu: pr=null ve pr="" kayıtla veri() çökmez, iki satır 'numarasız', kapıdan geçer; mutant (int(d["pr"])) çöker
//   2 · kur_log: pr=null ve pr="" kayıtla oku_organizasyon çökmez, iki satır 'numarasız'; mutant ('is None') çöker
//   3 · kur_musteri __main__: DersCozulemedi → stderr TEK satır 'kur_musteri DURDU', rc 1, Traceback 0; başka hata izini korur;
//       mutant (kanca yok) Traceback basar
// Örnekler bellekte (mutant dosyaya yazılmaz); kur_kosu kökü geçici klasör. kur_log içe aktarılırken gerçek ölçüm kökünü okur:
// kök yoksa (başka makine) 2 açıkça atlanır.
//   node --test test/kur-pr-yok-ders-hatasi.test.mjs
// =============================================================================
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, existsSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const DEPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const KAYIT = [
  { zaman: '2026-10-06T22:12:00+03:00', pr: 147, hukum: 'aligned', dal: 'onarim/ornek-a', head_sha: 'abc1234' },
  { zaman: '2026-10-07T01:00:00+03:00', pr: null, hukum: 'aligned', dal: 'tek-nav-ornek', head_sha: 'def5678' },
  { zaman: '2026-10-07T02:00:00+03:00', pr: '', hukum: 'incomplete', dal: 'bos-pr-ornek', head_sha: 'aaa9999' },
];
const py = (kod, env = {}) => spawnSync('python3', ['-c', kod], { cwd: DEPO, encoding: 'utf-8', env: { ...process.env, ...env }, timeout: 120000 });
const cikti = (r) => `rc=${r.status}\n${(r.stdout || '').slice(-1500)}\n${(r.stderr || '').slice(-1500)}`;

// Kaynağı bellekte değiştirip modül olarak yükler (mutant dosyaya yazılmaz).
const YUKLE = `
import sys, types
sys.path.insert(0, "tools/kur")
def yukle(ad, eski=None, yeni=None):
    p = "tools/kur/%s.py" % ad
    s = open(p, encoding="utf-8").read()
    if eski is not None:
        assert s.count(eski) == 1, "mutant kurulamadı: %r" % eski
        s = s.replace(eski, yeni)
    m = types.ModuleType(ad + "_bellek"); m.__file__ = p
    exec(compile(s, p, "exec"), m.__dict__)
    return m
`;

test('1 · kur_kosu: pr=null ve pr="" kayıt çökmez, numarasız basar; mutant çöker', () => {
  const kok = mkdtempSync(path.join(os.tmpdir(), 'kur-pr-yok-'));
  KAYIT.forEach((k, i) => {
    const d = path.join(kok, 'Robotlar', 'organizasyon', 'kayit', `a${i}`);
    mkdirSync(d, { recursive: true });
    writeFileSync(path.join(d, 'hukum.json'), JSON.stringify(k));
  });
  const r = py(YUKLE + `
import json
for ad, mut in (("yeni", None), ("mutant", ('pr = None if d["pr"] in (None, "") else int(d["pr"])', 'pr = int(d["pr"])'))):
    m = yukle("kur_kosu", *(mut or (None, None)))
    try:
        v = m.veri()
        print("SONUC", json.dumps({"ad": ad, "pr": [s["pr"] for s in v["satirlar"]], "is_tr": [s["is_tr"] for s in v["satirlar"]]}, ensure_ascii=False))
    except (TypeError, ValueError) as e:
        print("SONUC", json.dumps({"ad": ad, "cokti": type(e).__name__}))
`, { RECLA_OLCUM_KOK: kok });
  assert.equal(r.status, 0, cikti(r));
  const s = r.stdout.split('\n').filter((l) => l.startsWith('SONUC ')).map((l) => JSON.parse(l.slice(6)));
  assert.deepEqual(s[0].pr, [null, null, 147], cikti(r));
  assert.deepEqual(s[0].is_tr.slice(0, 2), ['numarasız bir değişiklik fişiyle karşılaştırıldı', 'numarasız bir değişiklik fişiyle karşılaştırıldı']);
  assert.ok(s[1].cokti, `mutant çökmedi (test onarımı yakalamıyor):\n${cikti(r)}`);
});

test('2 · kur_log: pr=null ve pr="" kayıt çökmez, numarasız basar; mutant çöker', (t) => {
  const kok = process.env.RECLA_OLCUM_KOK || path.join(os.homedir(), 'Documents', '$');
  if (!existsSync(path.join(kok, 'Robotlar', 'organizasyon', 'kayit'))) {
    t.skip(`ölçüm kökü yok (${kok}): kur_log içe aktarılamaz`);
    return;
  }
  const r = py(YUKLE + `
import json
KAYIT = json.loads(${JSON.stringify(JSON.stringify(KAYIT))})
import kur_kosu
kayit = [{"zaman": d["zaman"], "pr": d["pr"], "hukum": d["hukum"], "_dal": d["dal"], "_sha": d["head_sha"][:7], "_dizin": "a%d" % i}
         for i, d in enumerate(KAYIT)]
kur_kosu.oku = lambda kok=None: kayit                       # gerçek kayıt yerine örnek (bellekte)
for ad, mut in (("yeni", None), ("mutant", ('if d["pr"] in (None, ""):', 'if d["pr"] is None:'))):
    m = yukle("kur_log", *(mut or (None, None)))
    try:
        v = m.oku_organizasyon()
        print("SONUC", json.dumps({"ad": ad, "numarasiz": sum("numarasız" in json.dumps(s, ensure_ascii=False) for s in v["satirlar"]),
                                   "satir": len(v["satirlar"])}, ensure_ascii=False))
    except (TypeError, ValueError) as e:
        print("SONUC", json.dumps({"ad": ad, "cokti": type(e).__name__}))
`);
  assert.equal(r.status, 0, cikti(r));
  const s = r.stdout.split('\n').filter((l) => l.startsWith('SONUC ')).map((l) => JSON.parse(l.slice(6)));
  assert.deepEqual(s[0], { ad: 'yeni', numarasiz: 2, satir: 3 }, cikti(r));
  assert.deepEqual(s[1], { ad: 'mutant', cokti: 'ValueError' }, `mutant çökmedi (test onarımı yakalamıyor):\n${cikti(r)}`);
});

// __main__ bloğunun başına hata enjekte edilir (kanca kurulduktan hemen sonra): gerçek CLI yolu, gerçek çıkış kodu.
const KANCA = '    sys.excepthook = _ders_hatasi_\n';
const ana = (hata, kancasiz = false) => py(`
import os, sys
p = "tools/kur/kur_musteri.py"
s = open(p, encoding="utf-8").read()
assert s.count(${JSON.stringify(KANCA)}) == 1, "kanca satırı yok"
s = s.replace(${JSON.stringify(KANCA)}, ("" if ${kancasiz ? 'True' : 'False'} else ${JSON.stringify(KANCA)}) + "    raise " + ${JSON.stringify(hata)} + "\\n")
sys.argv = [p, "supervise", "--kilit"]
exec(compile(s, os.path.abspath(p), "exec"), {"__name__": "__main__", "__file__": os.path.abspath(p)})
`);

test('3 · kur_musteri: DersCozulemedi → tek satır "kur_musteri DURDU", rc 1, Traceback 0; başka hata izi korunur; mutant iz basar', () => {
  const iki = 'DersCozulemedi("ders çözülemedi: DERS/ai-automation/UXM1QkBn/00-DERS.md · iki aday: UXM1QkBn\\n(ikinci satır)")';
  const r = ana(iki);
  assert.equal(r.status, 1, cikti(r));
  assert.equal((r.stderr.match(/Traceback/g) || []).length, 0, cikti(r));
  const satir = r.stderr.split('\n').filter((l) => l.trim());
  assert.equal(satir.length, 1, cikti(r));
  assert.match(satir[0], /^kur_musteri DURDU: ders çözülemedi: DERS\/ai-automation\/UXM1QkBn\/00-DERS\.md · iki aday: UXM1QkBn \(ikinci satır\)/);

  const baska = ana('ValueError("başka hata")');
  assert.equal(baska.status, 1, cikti(baska));
  assert.match(baska.stderr, /Traceback[\s\S]*ValueError: başka hata/, 'başka hata izi yutuldu');

  const mutant = ana(iki, true);
  assert.equal(mutant.status, 1, cikti(mutant));
  assert.match(mutant.stderr, /Traceback/, `mutant (kanca yok) iz basmadı: test kancayı yakalamıyor\n${cikti(mutant)}`);
});
