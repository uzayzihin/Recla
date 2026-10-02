// B15 · tek ortak yorum süzgeci (tools/kur/kur_yorum_suz.py): yayına giden html/js/css'te İÇ İZ taşıyan yorum 0 (temiz yorum, yapısal işaret ve üretici çapası kalır);
// dizge, şablon, regex ve JSON-LD içi aynen. Kırmızı örnek: iç not taşıyan yorum yakalanır; süzgeç kör değil.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const KOK = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const kos = (arg, girdi) => spawnSync('python3', ['tools/kur/kur_yorum_suz.py', ...arg], { cwd: KOK, encoding: 'utf8', input: girdi });
const py = (kod) => { const r = spawnSync('python3', ['-c', `import sys, json; sys.path.insert(0, 'tools/kur'); import kur_yorum_suz as y\n${kod}`], { cwd: KOK, encoding: 'utf8' }); assert.equal(r.status, 0, r.stderr); return JSON.parse(r.stdout); };

test('yayın: süzülecek iç iz yorumu 0 (--sina değişecek 0, bozulan 0)', () => {
  const r = kos(['--sina']);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /değişecek 0 .* bozulan 0/);
});

test('kırmızı örnek: iç not taşıyan yorum yakalanır (html · css · js)', () => {
  const d = mkdtempSync(path.join(tmpdir(), 'yorum-'));
  const f = path.join(d, 'k.html');
  writeFileSync(f, '<p>x</p><!-- S9-2 · K59b iç not --><style>a{b:c} /* F7 öz-denetim */</style><script>var a = 1; // ONARIM S12-2\n</script>');
  const r = kos(['--sina', path.relative(KOK, f)]);
  assert.equal(r.status, 1, 'kırmızı örnek yakalanmadı: ' + r.stdout);
  assert.match(r.stdout, /kırpılan yorum 3/);
});

test('dizge · şablon · regex · JSON-LD · yapısal işaret · üretici çapası aynen kalır', () => {
  const o = py(`print(json.dumps([
    y.js_suz("var s = '//değil', u = \\"http://x\\", t = \`a // \${1 /* S9-2 */ + 2} b\`, r = /a\\\\/\\\\/b[/]/g; // ONARIM 2 Eki\\n")[0],
    y.js_suz("if (x) return /[/]+/.test(s) // şef notu\\nvar q = a / b / c; // açıklama kalır\\n")[0],
    y.js_suz("var t = \`satır1\\n\\nsatır3\`; /*BILGI*/ x /*BILGI-SON*/\\n")[0],
    y.css_suz('a{content:"/* değil */"} /* S12-2 */\\n/* ── PALET PROTOTİPİ · data-pp ile etkin (varsayılan ppb) ── */\\nb{c:d}\\n')[0],
    y.html_suz('<!--rc-proto--><!-- K59b iç not --><!-- bölüm --><script type="application/ld+json">{"a":"// b /* c */"}</script><!--/rc-proto-->', [])[0]]))`);
  assert.equal(o[0], "var s = '//değil', u = \"http://x\", t = `a // ${1   + 2} b`, r = /a\\/\\/b[/]/g;\n");
  assert.equal(o[1], 'if (x) return /[/]+/.test(s)\nvar q = a / b / c; // açıklama kalır\n');
  assert.equal(o[2], 'var t = `satır1\n\nsatır3`; /*BILGI*/ x /*BILGI-SON*/\n');
  assert.equal(o[3], 'a{content:"/* değil */"}\n/* ── PALET PROTOTİPİ · data-pp ile etkin (varsayılan ppb) ── */\nb{c:d}\n');
  assert.equal(o[4], '<!--rc-proto--><!-- bölüm --><script type="application/ld+json">{"a":"// b /* c */"}</script><!--/rc-proto-->');
});
