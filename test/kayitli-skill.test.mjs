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
import { diskYok } from './_ortam.mjs';

const DEPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OLCUM = process.env.RECLA_OLCUM_KOK || path.join(os.homedir(), 'Documents', '$');
const ESKI = 'e4ec8c80';   // main, onarım öncesi (PR #129 birleşmesi)
const KUR = path.join(DEPO, 'tools', 'kur');

const beceriler = (kok) => {
  const r = path.join(kok, 'Robotlar'), out = [];
  for (const a of fs.readdirSync(r)) {
    const s = path.join(r, a, 'skills');
    if (!fs.existsSync(s) || !fs.statSync(s).isDirectory()) continue;
    for (const b of fs.readdirSync(s)) if (fs.existsSync(path.join(s, b, 'SKILL.md'))) out.push(`${a}/skills/${b}`);
  }
  return out;
};
// Bekleyen = SKILL.md'sinin ilk başlığı "taslak" diyen beceri (4 Eki #138, şef: "BEKLEYEN listesi de diskten türesin"). Kural burada
// Python'dan (tools/kur/disk_sayim.py) bağımsız yeniden yazıldı: iki uygulama aynı sonucu vermezse test durur.
const bekleyen = (k = OLCUM) => new Set(beceriler(k).filter((x) => /taslak/i.test(
  fs.readFileSync(path.join(k, 'Robotlar', x, 'SKILL.md'), 'utf8').split('\n').find((l) => l.startsWith('# ')) || '')));

// CI'da ölçüm kökü yoksa fikstür kökü kurulamaz (Robotlar'a bağ): üç test sebebiyle atlanır; yerelde kök yoksa KIRMIZI
const OLCUM_YOK = diskYok();
const kok = OLCUM_YOK ? null : (() => {
  const k = fs.mkdtempSync(path.join(os.tmpdir(), 'recla-kayitli-skill-'));
  fs.mkdirSync(path.join(k, 'Robotlar'));
  for (const a of fs.readdirSync(path.join(OLCUM, 'Robotlar'))) fs.symlinkSync(path.join(OLCUM, 'Robotlar', a), path.join(k, 'Robotlar', a));
  fs.symlinkSync(path.join(OLCUM, 'Bilinc'), path.join(k, 'Bilinc'));
  const yeni = path.join(k, 'Robotlar', 'yeni-rol', 'skills', 'ornek');
  fs.mkdirSync(yeni, { recursive: true });
  fs.writeFileSync(path.join(yeni, 'SKILL.md'), '# örnek beceri (test)\n');
  const tas = path.join(k, 'Robotlar', 'yeni-rol', 'skills', 'taslak-ornek');
  fs.mkdirSync(tas, { recursive: true });
  fs.writeFileSync(path.join(tas, 'SKILL.md'), '---\nname: taslak-ornek\n---\n# Örnek süzgeç · taslak\n');
  return k;
})();

const py = (kod) => spawnSync('python3', ['-c', kod], { cwd: DEPO, encoding: 'utf8', env: { ...process.env, RECLA_OLCUM_KOK: kok } });

test('kırmızı: onarım öncesi kur_ortak (e4ec8c80) diskte yeni beceri varken basımı DURDURUR', { skip: OLCUM_YOK }, () => {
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

test('yeşil: bu daldaki kur_ortak aynı kökte durmaz; kurulu sayı = disk eksi BEKLEYEN_SKILL', { skip: OLCUM_YOK }, () => {
  const b = bekleyen(kok), disk = beceriler(kok);
  assert.ok(disk.includes('yeni-rol/skills/ornek'), 'fikstür becerisi sayılmadı');
  assert.ok(b.has('yeni-rol/skills/taslak-ornek') && !b.has('yeni-rol/skills/ornek'), 'taslak kuralı fikstürde tutmadı');
  const beklenen = disk.filter((x) => !b.has(x)).length;
  const p = py(`import sys, json; sys.path.insert(0, "tools/kur"); import kur_ortak as k
print(json.dumps({"skill": k.OLCUM["skill"], "kayitli": k.KAYITLI_SKILL, "skiller": sorted(k.OLCUM["skiller"])}))`);
  assert.equal(p.status, 0, p.stderr);
  const o = JSON.parse(p.stdout);
  assert.equal(o.skill, beklenen);
  assert.equal(o.kayitli, beklenen);
  assert.ok(o.skiller.includes('yeni-rol/skills/ornek'));
  assert.ok(!o.skiller.includes('yeni-rol/skills/taslak-ornek'), 'başlığı taslak diyen beceri kurulu sayıldı');
  for (const x of b) assert.ok(!o.skiller.includes(x), `BEKLEYEN_SKILL sayıya girdi: ${x}`);
});

// 4 Eki (envanter kapısı, fiş 20261004-2222): hangi becerinin kurulu sayıldığı şef kararıdır ve BEKLEYEN_SKILL'de durur; test kararı
// sabit olarak taşımaz (2 Eki'de site-denetim · money-in-suzgeci "kurulu" diye yazılmıştı, şef kararı 4 Eki'de ikisini bekletti). Kural:
// diskteki her beceri ya sayıdadır ya BEKLEYEN_SKILL'dedir; ikisi birden ya da hiçbiri olamaz.
test('bugünkü gerçek disk: her beceri ya kurulu sayıda ya BEKLEYEN_SKILL\'de (canli-sistem bekletilmedi → sayıda)', { skip: OLCUM_YOK }, () => {
  const p = spawnSync('python3', ['-c', 'import sys, json; sys.path.insert(0, "tools/kur"); import kur_ortak as k; print(json.dumps(sorted(k.OLCUM["skiller"])))'],
    { cwd: DEPO, encoding: 'utf8', env: { ...process.env, RECLA_OLCUM_KOK: OLCUM } });
  assert.equal(p.status, 0, p.stderr);
  const s = JSON.parse(p.stdout), b = bekleyen();
  for (const x of beceriler(OLCUM)) assert.equal(s.includes(x), !b.has(x), `${x}: sayıda ${s.includes(x)} · bekleyen ${b.has(x)}`);
  assert.ok(s.includes('kurulum/skills/canli-sistem'), 'kurulum/skills/canli-sistem');
  assert.equal(s.length, beceriler(OLCUM).filter((x) => !b.has(x)).length);
});
