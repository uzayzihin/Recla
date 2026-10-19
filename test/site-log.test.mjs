// Canlı günlük üreticisi (tools/kur/site_log.py · KA22 · DKS §AD "log var"): canlı /robots/<rol>/log sayfaları taze basımdan, canlı
// sayfalardaki günlük bağları ("(tamamı): N" · "koşu günlüğü · N koşu" · "son satırı …") ve denetçi rozeti günlüğün kendisiyle aynı.
// "kesiti" bağı (anlık görüntü, kendi ölçüm anıyla) dokunulmaz. Ölçülenler:
//   1 · depo basılı: kuru koşu değişecek 0
//   2 · canlı sayfalarda her "(tamamı)" bağı ve "son satırı" günlüğün h1 sayısı / son satırıyla; "N hükümden M geçti" denetçi rozetiyle aynı
//   3 · KIRMIZI: bayat bağ metni (5 Eki sayısı ve anı) günlüğün değerine döner; kesit bağı aynen kalır; iyelik eki yeni sayıya göre
//   node --test test/site-log.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { TUZ_YOK } from './_tuz.mjs';

const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const py = (kod) => {
  const r = spawnSync('python3', ['-c', `import sys, json; sys.path.insert(0, 'tools/kur'); import site_log as L\n${kod}`], { cwd: KOK, encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  return JSON.parse(r.stdout.trim().split('\n').pop());
};

test('1 · depo basılı: kuru koşu değişecek 0', { skip: TUZ_YOK }, () => {
  const r = spawnSync('python3', ['tools/kur/site_log.py'], { cwd: KOK, encoding: 'utf8' });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /değişecek 0 sayfa \(günlük bağı 0\) · sözlük 0/);
});

test('2 · canlı sayfalarda günlük bağları ve denetçi rozeti günlüğün kendisiyle aynı', () => {
  const o = py(`
import re
from pathlib import Path
K = L.KOK
o, rozet = L.gunluk_olcu({r: (K / ("robots/%s/log/index.html" % r)).read_text(encoding="utf-8") for r in L.roller()})
sorun, say = [], 0
for p in sorted(K.glob("**/*.html")):
    rel = p.relative_to(K).as_posix()
    if rel.startswith(("old/", "_arsiv/", "node_modules/", "docs/", "test/", "tools/", "m/app/")) or re.match(r"robots/[^/]+/log/", rel): continue
    h = p.read_text(encoding="utf-8")
    for m in L.BAG.finditer(h):
        t = re.sub(r"<[^>]+>", "", m.group(2)); n, kal, son = o.get(m.group(1), (None, None, None))
        x = re.search(r"\\(tamamı\\): (\\d+)", t)
        if x: say += 1; (int(x.group(1)) != n) and sorun.append("%s: %s (tamamı) %s ≠ %s" % (rel, m.group(1), x.group(1), n))
        x = re.search(r"son satırı (\\d{1,2} \\S+ \\d\\d:\\d\\d)", t)
        if x and son: say += 1; (x.group(1) != son[0]) and sorun.append("%s: %s son satırı %s ≠ %s" % (rel, m.group(1), x.group(1), son[0]))
    for x in L.ROZET_TR.finditer(re.sub(r"<[^>]+>", " ", h)):
        say += 1; tam = rozet[0] if "(" in x.group(0) else re.sub(r" \\([^)]*\\)$", "", rozet[0])
        (x.group(0) != tam) and sorun.append("%s: rozet %s ≠ %s" % (rel, x.group(0), tam))
print(json.dumps({"sorun": sorun, "say": say}, ensure_ascii=False))`);
  assert.ok(o.say >= 5, `okunan bağ ${o.say}`);
  assert.deepEqual(o.sorun, []);
});

test('3 · KIRMIZI: bayat bağ günlüğe döner, kesit bağı aynen kalır, iyelik eki yeni sayıya göre', () => {
  const o = py(`
olcu = {"organizasyon": (220, 0, ("12 Eki 12:47", "Oct 12, 12:47")), "site": (371, 48, ("27 Eyl 01:32", "Sep 27, 01:32"))}
rozet = ("220 hükümden 140'ı geçti (12 Eki 12:47)", "140 of 220 verdicts passed (Oct 12, 12:47)")
print(json.dumps({
  "tamami": L.bag_metni("Denetçinin kaydı (tamamı): 204 hüküm", "organizasyon", olcu),
  "kesit": L.bag_metni("Denetçinin kaydı (5 Eki 18:14 kesiti): 204 hüküm", "organizasyon", olcu),
  "son": L.bag_metni("günlük · son satırı 5 Eki 16:25", "organizasyon", olcu),
  "son_en": L.bag_metni("log · last entry Oct 5, 16:25", "organizasyon", olcu),
  "rozet": L.rozet_metni("204 hükümden 124'ü geçti (5 Eki 16:25)", rozet, "tr"),
  "rozet_kisa": L.rozet_metni("204 hükümden 124'ü geçti.", rozet, "tr"),
  "iyelik": L.iyelik(41)}, ensure_ascii=False))`);
  assert.equal(o.tamami, 'Denetçinin kaydı (tamamı): 220 hüküm');
  assert.equal(o.kesit, 'Denetçinin kaydı (5 Eki 18:14 kesiti): 204 hüküm');
  assert.equal(o.son, 'günlük · son satırı 12 Eki 12:47');
  assert.equal(o.son_en, 'log · last entry Oct 12, 12:47');
  assert.equal(o.rozet, "220 hükümden 140'ı geçti (12 Eki 12:47)");
  assert.equal(o.rozet_kisa, "220 hükümden 140'ı geçti.");
  assert.equal(o.iyelik, 'i');
});

test('4 · DKS §AW: günlük sayfalarında JSON-LD sayfa adı = <title>, yol izi son adı = başlığın ilk bölümü (sayı günlükten) · KIRMIZI: bayat ad düzelir', () => {
  const o = py(`
import re, html
sorun = []
for r in L.roller():
    h = (L.KOK / ("robots/%s/log/index.html" % r)).read_text(encoding="utf-8")
    t = html.unescape(re.search(r"<title>(.*?)</title>", h, re.S).group(1).strip())
    n = re.search(r'"@type":"WebPage"[^}]*?"name":"([^"]*)"', h); k = re.search(r'"position":3,"name":"([^"]*)"', h)
    if n and n.group(1) != t: sorun.append("%s: WebPage %s ≠ %s" % (r, n.group(1), t))
    if k and k.group(1) != t.split(" · ")[0]: sorun.append("%s: iz %s" % (r, k.group(1)))
bayat = '<title>Müşteri bulma robotunun kaydı · 11 koşu, tamamı · Recla</title><script type="application/ld+json" data-kaynak="main-jsonld">{"@graph":[{"@type":"WebPage","name":"Alıcı bulma robotunun kaydı · 4 koşu, tamamı · Recla"},{"@type":"ListItem","position":3,"name":"Alıcı bulma robotunun kaydı"}]}</script>'
y = L.ld_esitle(bayat)
print(json.dumps({"sorun": sorun, "kirmizi": ["11 koşu, tamamı · Recla" in y, "Alıcı" not in y, bayat != y]}, ensure_ascii=False))`);
  assert.deepEqual(o.sorun, []);
  assert.deepEqual(o.kirmizi, [true, true, true]);
});
