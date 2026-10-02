// Kurulu beceri sayısı (2 Eki · fiş 20261002-2128 · olay ölçümü yan bulgu 1 · O85): kur_ortak.KAYITLI_SKILL elle 16'da kaldı,
// diskte 19 beceri oldu (kurulum/canli-sistem 1 Eki · olcum/site-denetim 2 Eki · moneyin/money-in-suzgeci 2 Eki) → olcum()
// "diskte 19, kayıtlı 16 … Sayfa BASILMADI" ile main'deki bütün basımı durdurdu (k51 6, kucukler 2 kırmızı).
// Şimdi sayı diskteki beceri envanterinden türetilir: Robotlar/*/skills/*/SKILL.md eksi BEKLEYEN_SKILL (envanter.py 'skill').
//   kırmızı: e4ec8c80'deki (main, onarım öncesi) kur_ortak, diskte yeni beceri varken basımı DURDURUR
//   yeşil:   bu daldaki kur_ortak aynı kökte durmaz; sayı = disk eksi BEKLEYEN_SKILL (bu test kendi sayar)
// Kök: RECLA_OLCUM_KOK = geçici dizin; Robotlar'ın her girdisi gerçek klasöre bağ + bir yeni beceri (yeni-rol/skills/ornek).
// Bilinc gerçek klasöre bağ (kart sayıları KAPI 1 gerçek kalır). Gerçek Robotlar'a yazma 0. Geçici dizin silinmez (taşıma kuralı).
//   node --test test/kayitli-skill.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const DEPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OLCUM = process.env.RECLA_OLCUM_KOK || path.join(os.homedir(), 'Documents', '$');
const ESKI = 'e4ec8c80';   // main, onarım öncesi (PR #129 birleşmesi)
const KUR = path.join(DEPO, 'tools', 'kur');

const bekleyen = () => {
  const t = fs.readFileSync(path.join(KUR, 'kur_ortak.py'), 'utf8');
  const m = t.match(/^BEKLEYEN_SKILL = \{([\s\S]*?)^\}/m);
  return new Set([...(m ? m[1] : '').matchAll(/^\s*"([^"]+)":/gm)].map((x) => x[1]));
};
const beceriler = (kok) => {
  const r = path.join(kok, 'Robotlar'), out = [];
  for (const a of fs.readdirSync(r)) {
    const s = path.join(r, a, 'skills');
    if (!fs.existsSync(s) || !fs.statSync(s).isDirectory()) continue;
    for (const b of fs.readdirSync(s)) if (fs.existsSync(path.join(s, b, 'SKILL.md'))) out.push(`${a}/skills/${b}`);
  }
  return out;
};

const kok = (() => {
  const k = fs.mkdtempSync(path.join(os.tmpdir(), 'recla-kayitli-skill-'));
  fs.mkdirSync(path.join(k, 'Robotlar'));
  for (const a of fs.readdirSync(path.join(OLCUM, 'Robotlar'))) fs.symlinkSync(path.join(OLCUM, 'Robotlar', a), path.join(k, 'Robotlar', a));
  fs.symlinkSync(path.join(OLCUM, 'Bilinc'), path.join(k, 'Bilinc'));
  const yeni = path.join(k, 'Robotlar', 'yeni-rol', 'skills', 'ornek');
  fs.mkdirSync(yeni, { recursive: true });
  fs.writeFileSync(path.join(yeni, 'SKILL.md'), '# örnek beceri (test)\n');
  return k;
})();

const py = (kod) => spawnSync('python3', ['-c', kod], { cwd: DEPO, encoding: 'utf8', env: { ...process.env, RECLA_OLCUM_KOK: kok } });

test('kırmızı: onarım öncesi kur_ortak (e4ec8c80) diskte yeni beceri varken basımı DURDURUR', () => {
  const g = spawnSync('git', ['show', `${ESKI}:tools/kur/kur_ortak.py`], { cwd: DEPO, encoding: 'utf8', maxBuffer: 1 << 26 });
  assert.equal(g.status, 0, g.stderr);
  const kaynak = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'recla-kur-eski-')), 'kur_ortak_eski.py');
  fs.writeFileSync(kaynak, g.stdout);
  // eski modül kendi dizinindeki ortak.css vb.'yi okur: __file__ gerçek tools/kur'u gösterir, kaynak eskisi
  const p = py(`import sys; sys.path.insert(0, ${JSON.stringify(KUR)}); s = open(${JSON.stringify(kaynak)}, encoding="utf-8").read()
exec(compile(s, ${JSON.stringify(path.join(KUR, 'kur_ortak.py'))}, "exec"), {"__file__": ${JSON.stringify(path.join(KUR, 'kur_ortak.py'))}, "__name__": "kur_ortak_eski"})`);
  assert.notEqual(p.status, 0, 'eski kod durmadı: ' + p.stdout);
  assert.match(p.stderr, /kurulu sistem sayısı kayıtla tutmuyor: diskte \d+, kayıtlı 16\. .*Sayfa BASILMADI/);
});

test('yeşil: bu daldaki kur_ortak aynı kökte durmaz; kurulu sayı = disk eksi BEKLEYEN_SKILL', () => {
  const b = bekleyen(), disk = beceriler(kok);
  assert.ok(disk.includes('yeni-rol/skills/ornek'), 'fikstür becerisi sayılmadı');
  const beklenen = disk.filter((x) => !b.has(x)).length;
  const p = py(`import sys, json; sys.path.insert(0, "tools/kur"); import kur_ortak as k
print(json.dumps({"skill": k.OLCUM["skill"], "kayitli": k.KAYITLI_SKILL, "skiller": sorted(k.OLCUM["skiller"])}))`);
  assert.equal(p.status, 0, p.stderr);
  const o = JSON.parse(p.stdout);
  assert.equal(o.skill, beklenen);
  assert.equal(o.kayitli, beklenen);
  assert.ok(o.skiller.includes('yeni-rol/skills/ornek'));
  for (const x of b) assert.ok(!o.skiller.includes(x), `BEKLEYEN_SKILL sayıya girdi: ${x}`);
});

test('bugünkü gerçek disk: canli-sistem ve site-denetim kurulu sayıda, money-in-suzgeci BEKLEYEN (şef kararı 2 Eki)', () => {
  const p = spawnSync('python3', ['-c', 'import sys, json; sys.path.insert(0, "tools/kur"); import kur_ortak as k; print(json.dumps({"s": sorted(k.OLCUM["skiller"]), "kat": {r: v["skill"] for r, v in k.canli_kat().items()}, "n": k.OLCUM["skill"]}))'],
    { cwd: DEPO, encoding: 'utf8', env: { ...process.env, RECLA_OLCUM_KOK: OLCUM } });
  assert.equal(p.status, 0, p.stderr);
  const o = JSON.parse(p.stdout);
  for (const x of ['kurulum/skills/canli-sistem', 'olcum/skills/site-denetim']) assert.ok(o.s.includes(x), x);
  assert.ok(!o.s.includes('moneyin/skills/money-in-suzgeci'), 'money-in-suzgeci BEKLEYEN olmalı');
  assert.ok(bekleyen().has('moneyin/skills/money-in-suzgeci'));
  assert.equal(o.s.length, beceriler(OLCUM).filter((x) => !bekleyen().has(x)).length);
  // canli_kat KAPISI: rollerin beceri toplamı = kurulu sayı (olcum robotsuz dizin → SKILL_ROL_EK optimized)
  assert.equal(Object.values(o.kat).reduce((a, b) => a + b, 0), o.n);
});

test('basım geçer: bas.py (index · yatırımcı) ve kur_r.py (/robots) geçici hedefe yazar; iki yeni satır kurulu, kaynak izli', () => {
  const hedef = fs.mkdtempSync(path.join(os.tmpdir(), 'recla-kayitli-basim-'));
  const env = { ...process.env, RECLA_OLCUM_KOK: OLCUM, RECLA_HEDEF: hedef };
  const b = spawnSync('python3', ['tools/kur/bas.py'], { cwd: DEPO, encoding: 'utf8', env });
  assert.equal(b.status, 0, b.stdout + b.stderr);
  // kur_r çıktı yolunu argümanla alır; RECLA_HEDEF verilirse kalici.json'u hedefte arar (depo kökünden okumalı)
  const { RECLA_HEDEF: _, ...envR } = env;
  const r = spawnSync('python3', ['tools/kur/kur_r.py', path.join(hedef, 'robots.html')], { cwd: DEPO, encoding: 'utf8', env: envR });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  const h = fs.readFileSync(path.join(hedef, 'robots.html'), 'utf8');
  const satirlar = h.split('<div class="sistem">').slice(1);
  for (const [ad, ids] of [['Teslimin ilk günü', ['Buqhb2Ij', 'lX9YlG3M']], ['Site denetimi', ['lX9YlG3M']]]) {
    const seg = satirlar.find((x) => x.startsWith('<div class="ad">') && x.slice(0, 300).includes(ad));
    assert.ok(seg, ad + ' satırı yok');
    assert.match(seg, /class="durum kurulu"/, ad);
    for (const x of ids) assert.ok(seg.includes('<code class="k">' + x + '</code>'), `${ad}: iz ${x}`);
  }
});
