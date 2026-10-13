// Site haritası dürüst tarih (KA22 · denetçi #162 r5, 13 Eki 2026): lastmod = sayfanın BU görünür içeriğinin git'te ilk görüldüğü gün
// (kök ve m/ geçmişinin erkeni; yoksa dosyanın son commit günü; o da yoksa X tabanı fce2d5b9). Bugüne ASLA düşmez.
// Kök neden: eski _tarih köke taşınan sayfayı yalnız m/ geçmişinde arıyordu → bulunamayınca date.today() → 76 sayfanın 75'inde her gün
// sahte tazelik, gün dönünce sayfa-tarihi + kur-log-kisa-ad kırmızı.
//   1 · "bugün" bir gün ileri alınınca (kur_ortak.BUGUN = yarın) hiçbir lastmod yarın değil ve bugünkü sitemap'le aynı
//   2 · KIRMIZI: eski mantık (yalnız m/ + sayfa_tarihi'nin bugün yedeği) aynı benzetimde sayfaları "yarın" yapar
//   node --test test/site-harita-tarih.test.mjs
import { test } from 'node:test';
import { diskYok } from './_ortam.mjs';
const OLCUM_YOK = diskYok();   // CI'da ölçüm kökü yoksa ölçüme bağlı testler sebebiyle atlanır; yerelde kök yoksa KIRMIZI
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const py = (kod) => {
  const r = spawnSync('python3', ['-c', `import sys, json, re, datetime, subprocess; sys.path.insert(0, 'tools/kur')
import kur_ortak as O, site_harita as S
YARIN = datetime.date.today() + datetime.timedelta(days=1)
O.BUGUN = YARIN
x = open('sitemap.xml', encoding='utf-8').read()
HARITA = dict(re.findall(r"<loc>([^<]+)</loc>\\s*<lastmod>([^<]+)</lastmod>", x))
def sayfalar():
    for loc in HARITA:
        y = loc[len(S.SITE):].strip('/')
        for rel in ([y + '/index.html', y + '.html'] if y else ['index.html']):
            try: yield loc, rel, open(rel, encoding='utf-8').read(); break
            except OSError: pass
${kod}`], { cwd: KOK, encoding: 'utf8', maxBuffer: 1 << 26 });
  assert.equal(r.status, 0, r.stderr);
  return JSON.parse(r.stdout.trim().split('\n').pop());
};

test('1 · bugün bir gün ileri: lastmod hiçbir sayfada "yarın" değil, bugünkü site haritasıyla aynı', { skip: OLCUM_YOK }, () => {
  const o = py(`out = [(loc, S._tarih(rel, h)) for loc, rel, h in sayfalar()]
print(json.dumps({"n": len(out), "yarin": [l for l, g in out if g == YARIN.isoformat()], "fark": [l for l, g in out if g != HARITA[l]]}))`);
  assert.ok(o.n >= 50, `ölçülen sayfa ${o.n}`);   // SWP K1 (13 Eki): 20 /robots/<rol>/log sitemap'ten çıktı → 76 → 56
  assert.deepEqual(o.yarin, []);
  assert.deepEqual(o.fark, []);
});

test('2 · KIRMIZI: eski mantık (yalnız m/ geçmişi + bugün yedeği) aynı benzetimde sayfaları "yarın" yapar', { skip: OLCUM_YOK }, () => {
  const o = py(`def eski(rel, h):
    m_var = subprocess.run(["git", "cat-file", "-e", "fce2d5b9:m/" + rel], capture_output=True).returncode == 0
    return O.sayfa_tarihi(("m/" + rel) if m_var else rel, h).isoformat()
out = [(loc, eski(rel, h)) for loc, rel, h in sayfalar()]
print(json.dumps({"yarin": len([l for l, g in out if g == YARIN.isoformat()])}))`);
  assert.ok(o.yarin >= 50, `eski mantıkta "yarın" olan sayfa ${o.yarin} (r5: 75/76)`);
});
