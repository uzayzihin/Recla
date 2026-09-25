// =============================================================================
// Bayat akış üreticisi kapısı — tools/kur altında (_eski dahil) n8n-workflows/teshis-formu.json
// yazabilen her üretici DEPO DIŞI bir kopyada koşturulur; yazdığı akışın webhook düğümünde
// Header Auth (authentication: headerAuth + httpHeaderAuth credential) yoksa KIRMIZI.
// Sebep (24 Eyl ölçüm): tools/kur/_eski/kur_n8n.py koşabilseydi güncel dosyanın üstüne webhook'u
// kimliksiz, send-mail'i credential'sız eski akışı yazacaktı. Ölçüm ve taşıma: tools/kur/_eski/README.md
//   node --test test/kur-teshis-uretici.test.mjs
// Depoya yazma 0: her koşu os.tmpdir() altındaki kopyada; her testin sonunda depodaki dosyanın
// sha256'sı test başındakiyle karşılaştırılır.
// =============================================================================
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const HEDEF = path.join('n8n-workflows', 'teshis-formu.json');
const ESKI = path.join('tools', 'kur', '_eski', 'kur_n8n.py');
const sha = (p) => crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const DEPO_SHA = sha(path.join(KOK, HEDEF));
const depoAyni = () => assert.equal(sha(path.join(KOK, HEDEF)), DEPO_SHA, `depodaki ${HEDEF} değişti: bir üretici kopya yerine depoya yazdı`);

const KOSUCU = { '.py': 'python3', '.mjs': process.execPath, '.js': process.execPath, '.sh': 'bash' };

// Aday = hem "n8n-workflows" hem "teshis-formu" anan betik. Sayfa çapası "#teshis-formu"yu anan
// sayfa üreticileri (kur_k · kur_r · kur_cerceve) n8n-workflows anmadığı için aday değil.
function adaylar(kok) {
  const liste = [];
  const gez = (d) => {
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      const p = path.join(d, e.name);
      if (e.isDirectory()) { gez(p); continue; }
      if (!KOSUCU[path.extname(e.name)]) continue;
      const t = fs.readFileSync(p, 'utf8');
      if (t.includes('n8n-workflows') && t.includes('teshis-formu')) liste.push(path.relative(kok, p));
    }
  };
  gez(path.join(kok, 'tools', 'kur'));
  return liste.sort();
}

// Dönüş: [] ya da kusur listesi. Her webhook düğümü (akışta tek) Header Auth taşımalı.
function webhookKusurlari(metin) {
  let d;
  try { d = JSON.parse(metin); } catch (e) { return [`JSON değil: ${e.message}`]; }
  const wh = (d.nodes || []).filter((n) => n.type === 'n8n-nodes-base.webhook');
  if (!wh.length) return ['webhook düğümü yok'];
  const kusur = [];
  for (const n of wh) {
    const a = n.parameters && n.parameters.authentication;
    if (a !== 'headerAuth') kusur.push(`${n.name}: authentication=${JSON.stringify(a ?? null)} (headerAuth bekleniyor)`);
    if (!(n.credentials && n.credentials.httpHeaderAuth && n.credentials.httpHeaderAuth.name)) kusur.push(`${n.name}: httpHeaderAuth credential yok`);
  }
  return kusur;
}

// Kopya: tools/ + n8n-workflows/ (üreticinin okuduğu iki kök). Ölçüm kökü, artifact yeri, önizleme
// kopyası ve HOME da kopyanın içine çekilir: üretici ne depoya ne $/Bilinc'e yazabilir.
function kopyaKur() {
  const k = fs.mkdtempSync(path.join(os.tmpdir(), 'kur-teshis-'));
  fs.cpSync(path.join(KOK, 'tools'), path.join(k, 'tools'), { recursive: true });
  fs.cpSync(path.join(KOK, 'n8n-workflows'), path.join(k, 'n8n-workflows'), { recursive: true });
  return k;
}

function kosTur(kopya, goreli) {
  const dosya = path.join(kopya, goreli);
  // Hedefi RECLA_HEDEF ile seçilemeyen üretici kopyada güvenle koşturulamaz (sabit yol depoya ya da
  // başka bir worktree'ye yazar): koşturulmadan kırmızı. README: "Başka yere basmak için RECLA_HEDEF".
  if (!fs.readFileSync(dosya, 'utf8').includes('RECLA_HEDEF')) {
    return { rc: null, yazdi: false, kusur: ['RECLA_HEDEF okunmuyor: hedef sabit, kopyada koşturulamaz'], son: '' };
  }
  const hedef = path.join(kopya, HEDEF);
  const once = fs.existsSync(hedef) ? fs.readFileSync(hedef) : null;
  const cwd = fs.mkdtempSync(path.join(kopya, 'cwd-'));   // kur_n8n.py cwd'ye .sql de yazar
  const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith('RECLA_')));
  Object.assign(env, {
    HOME: kopya, RECLA_HEDEF: kopya, RECLA_SERVE: path.join(kopya, 'serve'),
    RECLA_OLCUM_KOK: path.join(kopya, 'olcum'), RECLA_ARTIFACT: path.join(kopya, 'artifact'),
  });
  const r = spawnSync(KOSUCU[path.extname(dosya)], [dosya], { cwd, env, encoding: 'utf8', timeout: 60_000 });
  const sonra = fs.existsSync(hedef) ? fs.readFileSync(hedef) : null;
  const son = String(r.stderr || r.stdout || '').trim().split('\n').pop() || '';
  if (once && !sonra) return { rc: r.status, yazdi: true, kusur: [`${HEDEF} silindi`], son };
  const yazdi = sonra !== null && !(once && once.equals(sonra));
  return { rc: r.status, yazdi, kusur: yazdi ? webhookKusurlari(sonra.toString('utf8')) : [], son };
}

function kopyada(fn) {
  const kopya = kopyaKur();
  try { return fn(kopya); } finally { fs.rmSync(kopya, { recursive: true, force: true }); depoAyni(); }
}

test('tarama _eski dahil tools/kur altını görür; teshis-formu.json yazan aday listesi', (t) => {
  const liste = adaylar(KOK);
  t.diagnostic(`aday: ${liste.join(', ') || 'yok'}`);
  assert.ok(liste.includes(ESKI), `${ESKI} aday listesinde yok: tarama alt dizine inmiyor`);
  assert.ok(!liste.includes(path.join('tools', 'kur', 'kur_n8n.py')), 'kur_n8n.py tools/kur köküne geri dönmüş (bkz. _eski/README.md)');
});

test('depodaki teshis-formu.json: webhook Header Auth taşıyor (denetleyicinin yeşil tabanı)', () => {
  assert.deepEqual(webhookKusurlari(fs.readFileSync(path.join(KOK, HEDEF), 'utf8')), []);
});

test('tools/kur (_eski dahil): teshis-formu.json yazan her üretici webhook Header Auth yazar', (t) => {
  const kusurlu = [];
  for (const g of adaylar(KOK)) {
    const r = kopyada((k) => kosTur(k, g));
    t.diagnostic(`${g}: çıkış ${r.rc} · yazdı ${r.yazdi} · kusur ${r.kusur.length}${r.son ? ` · son satır: ${r.son.slice(0, 120)}` : ''}`);
    if (r.kusur.length) kusurlu.push(`${g} → ${r.kusur.join(' · ')}`);
  }
  assert.deepEqual(kusurlu, []);
});

// ---- kırmızı örnekler: denetleyici gerçekten yakalıyor mu (hepsi kopyada; depoya yazma 0) ----

test('kırmızı: _eski/kur_n8n.py "import os" ile onarılınca eski akışı yazar → iki kusur yakalanır', () => {
  kopyada((k) => {
    const p = path.join(k, ESKI);
    const t = fs.readFileSync(p, 'utf8');
    const onarilmis = t.replace(/^import json, pathlib$/m, 'import json, pathlib, os');
    assert.notEqual(onarilmis, t, 'kırmızı örnek kurulamadı: 2. satır değişmiş');
    fs.writeFileSync(p, onarilmis);
    const r = kosTur(k, ESKI);
    assert.equal(r.rc, 0, `onarılmış üretici koşmadı: ${r.son}`);
    assert.equal(r.yazdi, true, 'onarılmış üretici teshis-formu.json yazmadı');
    assert.ok(r.kusur.some((x) => x.includes('authentication=null')), r.kusur.join(' · '));
    assert.ok(r.kusur.some((x) => x.includes('httpHeaderAuth credential yok')), r.kusur.join(' · '));
  });
});

test('kırmızı: authentication var, credential yok → yakalanır', () => {
  kopyada((k) => {
    const g = path.join('tools', 'kur', 'sentetik_credsiz.py');
    fs.writeFileSync(path.join(k, g), [
      'import json, os, pathlib',
      'WT = pathlib.Path(os.environ["RECLA_HEDEF"])  # n8n-workflows/teshis-formu.json',
      'p = WT / "n8n-workflows" / "teshis-formu.json"',
      'w = json.loads(p.read_text(encoding="utf-8"))',
      'for n in w["nodes"]:',
      '    if n["type"] == "n8n-nodes-base.webhook": n.pop("credentials", None)',
      'p.write_text(json.dumps(w, ensure_ascii=False, indent=2) + "\\n", encoding="utf-8")',
    ].join('\n'));
    assert.ok(adaylar(k).includes(g), 'sentetik üretici aday sayılmadı');
    const r = kosTur(k, g);
    assert.equal(r.yazdi, true);
    assert.deepEqual(r.kusur.map((x) => x.replace(/^.*?: /, '')), ['httpHeaderAuth credential yok']);
  });
});

test('kırmızı: hedefi sabit (RECLA_HEDEF okumayan) üretici koşturulmadan yakalanır', () => {
  kopyada((k) => {
    const g = path.join('tools', 'kur', 'sentetik_sabit.py');
    const tuzak = path.join(k, 'tuzak');
    fs.writeFileSync(path.join(k, g), [
      'import pathlib',
      `pathlib.Path(${JSON.stringify(tuzak)}).write_text("koştu")  # n8n-workflows/teshis-formu.json`,
    ].join('\n'));
    const r = kosTur(k, g);
    assert.equal(r.rc, null, 'sabit hedefli üretici koşturulmamalıydı');
    assert.ok(!fs.existsSync(tuzak), 'sabit hedefli üretici koştu');
    assert.ok(r.kusur[0].startsWith('RECLA_HEDEF okunmuyor'));
  });
});

test('yeşil: Header Auth korunarak yeniden yazan üretici geçer', () => {
  kopyada((k) => {
    const g = path.join('tools', 'kur', 'sentetik_yesil.py');
    fs.writeFileSync(path.join(k, g), [
      'import json, os, pathlib',
      'WT = pathlib.Path(os.environ["RECLA_HEDEF"])  # n8n-workflows/teshis-formu.json',
      'p = WT / "n8n-workflows" / "teshis-formu.json"',
      'w = json.loads(p.read_text(encoding="utf-8"))',
      'p.write_text(json.dumps(w, ensure_ascii=False, indent=1) + "\\n", encoding="utf-8")',
    ].join('\n'));
    const r = kosTur(k, g);
    assert.equal(r.yazdi, true, 'yeşil örnek dosyayı değiştirmedi (girinti farkı bekleniyordu)');
    assert.deepEqual(r.kusur, []);
  });
});
