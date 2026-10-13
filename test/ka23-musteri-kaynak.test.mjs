// KA23 (10 Eki DKS hükmü; Bilinc/orkestra/plan-anlik/20261010-PLAN-MASASI-KA22-KA26-SPRINT01-ADAYLARI.md:16):
// tarayıcıdaki musteriYok() kalktı, "müşteri" KAYNAKTA düzelir ("we can fix it at the source." sbR4CpLU R:36).
// Kural (kullanıcı 9 Eki KESİN): iş ortağımıza "müşteri" denmez → "iş ortağı"; patronun kendi müşterisine "müşteri" denir.
// Kilitler: (1) musteri_metin --sina · (2) hareket.py konuşma özeti kaynakta çevrilir, kimliği ham özetten kalır ·
// (3) robot/kalici.py yayın adı + metni · (4) üretici ve sayfalarda musteriYok 0 · (5) kapı: tablo dışı "müşteri" BASILMADI,
// patronun müşterisi geçer, iş ortağı "iş ortağı"na döner.
import { test } from 'node:test';
import { diskYok } from './_ortam.mjs';
const OLCUM_YOK = diskYok();   // CI'da ölçüm kökü yoksa ölçüme bağlı testler sebebiyle atlanır; yerelde kök yoksa KIRMIZI
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync, readdirSync, statSync, mkdtempSync, mkdirSync, copyFileSync, writeFileSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const KUR = path.join(KOK, 'tools', 'kur');
const py = (kod, env = {}) => spawnSync('python3', ['-c', kod], { cwd: KOK, encoding: 'utf8', env: { ...process.env, ...env } });

test('1 · musteri_metin --sina yeşil (kırmızı · yeşil · kayıt · izinli)', () => {
  const r = spawnSync('python3', [path.join(KUR, 'musteri_metin.py'), '--sina'], { cwd: KOK, encoding: 'utf8' });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /hata 0/);
});

test('2 · hareket.py: konuşma özeti kaynakta çevrilir, kimlik ham özetten', () => {
  const r = py(`import sys, json; sys.path.insert(0, ${JSON.stringify(KUR)})
import hareket as H
z = "2026-10-10T10:00:00+03:00"
satir = {"zaman": z, "ozet": "Recla'nın müşteri sonucu ve kaçan müşteri sayısı ölçüldü.", "tur": "is", "kaynak": "konusma"}
ks, say = H.konusma_satirlari(json.dumps(satir, ensure_ascii=False), json.dumps({"zaman": z, "sira": 1, "okuyucu": ["x"], "kanit": "x"}))
ham = H.kimlik("konusma", "%s|%s" % (H.iso(H.zaman_coz(z)), satir["ozet"]))
print(json.dumps({"ozet": [k["ozet"] for k in ks], "id_ham": [k["id"] == ham for k in ks], "say": say}, ensure_ascii=False))`);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  const o = JSON.parse(r.stdout);
  assert.deepEqual(o.ozet, ["Recla'nın iş ortağı sonucu ve kaçan müşteri sayısı ölçüldü."], JSON.stringify(o));
  assert.deepEqual(o.id_ham, [true], 'kimlik ham özetten değil (eski satırlar yeniden yazılır)');
});

test('3 · robot/kalici.py: yayın adı ve yayın metni kaynakta çevrilir', () => {
  const r = py(`import sys, json; sys.path.insert(0, ${JSON.stringify(path.join(KOK, 'tools', 'robot'))})
import kalici as K
print(json.dumps([K.yayin_adi({"anahtar": "musteri", "ad": "Müşteri Teslim Robotu"}),
                  K.yayin_metni("Müşteri portal sayfaları üretir.", set(), set())["metin"]], ensure_ascii=False))`);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.deepEqual(JSON.parse(r.stdout), [['İş ortağı Teslim Robotu', 'Client Delivery Robot'], 'İş ortağı portal sayfaları üretir.']);
  const kalici = JSON.parse(readFileSync(path.join(KOK, 'robots', 'kalici.json'), 'utf8'));
  assert.equal(kalici.robotlar.find((r) => r.anahtar === 'musteri').ad, 'İş ortağı Teslim Robotu');
});

test('4 · üretici ve basılı sayfalarda tarayıcı çevirici (musteriYok) 0', () => {
  const r = py(`import sys; sys.path.insert(0, ${JSON.stringify(KUR)})
import kur_hareket as KH
print(sum(x.count("musteriYok") + x.count("__MUSTERI_YOK__") for x in (KH.js(False), KH.js(True), KH.js_ajan())))`);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.equal(r.stdout.trim(), '0');
  const kalan = [];
  const gez = (d) => {
    for (const a of readdirSync(d)) {
      if (['node_modules', '.git', 'tools', 'test', 'supabase'].includes(a)) continue;
      const p = path.join(d, a); const s = statSync(p);
      if (s.isDirectory()) gez(p);
      else if (/\.(html|js)$/.test(a) && readFileSync(p, 'utf8').includes('musteriYok')) kalan.push(path.relative(KOK, p));
    }
  };
  gez(KOK);
  assert.deepEqual(kalan, []);
});

test('5 · kapı: tablo dışı "müşteri" BASILMADI · patronun müşterisi geçer · iş ortağı "iş ortağı"', () => {
  const r = py(`import sys, json; sys.path.insert(0, ${JSON.stringify(KUR)})
import musteri_metin as M
out = {}
for s in ["müşteri memnuniyeti ölçülür", "Reklamı büyütmeden daha çok müşteri.", "Müşteri kaçağı teşhisi", "Recla'nın müşterisi de değil"]:
    y, n = M.cevir(s); out[s] = [y, M.gorunur_kalan(y)[0]]
print(json.dumps(out, ensure_ascii=False))`);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  const o = JSON.parse(r.stdout);
  assert.deepEqual(o['müşteri memnuniyeti ölçülür'][1], ['müşteri'], 'tablo dışı müşteri görünmedi');
  assert.deepEqual(o['Reklamı büyütmeden daha çok müşteri.'], ['Reklamı büyütmeden daha çok müşteri.', []]);
  assert.deepEqual(o['Müşteri kaçağı teşhisi'], ['Müşteri kaçağı teşhisi', []]);
  assert.deepEqual(o["Recla'nın müşterisi de değil"], ["Recla'nın iş ortağı da değil", []]);
});

// #161 denetçisi bulgu B: kapının kendisi (kur_cerceve.musteri_adimi) kilitli değildi. Kopyada koşar (depoya yazmaz):
// yeşil kopya BASILMADI 0 · sitemap sayfasına ve randevu.html'e (sitemap dışı, kur_cerceve'nin kendi sayfası) tablo dışı
// "müşteri" eklenince ikisi de BASILMADI.
test('6 · kapı (kur_cerceve.musteri_adimi) kopyada: yeşil geçer · tablo dışı "müşteri" BASILMADI (sitemap + randevu)', { skip: OLCUM_YOK }, () => {
  const kopya = (ek) => {
    const t = mkdtempSync(path.join(os.tmpdir(), 'ka23-'));
    const ls = spawnSync('git', ['ls-files', '*.html', 'sitemap.xml'], { cwd: KOK, encoding: 'utf8' }).stdout.split('\n').filter(Boolean)
      .filter((f) => !/^(tools|test|supabase)\//.test(f));
    for (const f of ls) { mkdirSync(path.join(t, path.dirname(f)), { recursive: true }); copyFileSync(path.join(KOK, f), path.join(t, f)); }
    if (ek) { const p = path.join(t, ek); writeFileSync(p, readFileSync(p, 'utf8').replace('</main>', '<p>müşteri memnuniyeti ölçülür</p></main>')); }
    const r = py(`import sys; sys.path.insert(0, ${JSON.stringify(KUR)})
import kur_cerceve as c
print(c.musteri_adimi())`, { RECLA_HEDEF: t });
    rmSync(t, { recursive: true, force: true });
    return r;
  };
  const yesil = kopya(null);
  assert.equal(yesil.status, 0, yesil.stdout + yesil.stderr);
  assert.doesNotMatch(yesil.stdout + yesil.stderr, /BASILMADI/);
  for (const f of ['hakkimizda/index.html', 'randevu.html']) {   // KA22: /hakkimizda kökte hakkimizda/index.html (eski sayfa old/)
    const r = kopya(f);
    assert.notEqual(r.status, 0, `${f}: kapı durmadı`);
    assert.match(r.stdout + r.stderr, new RegExp(`${f.replace(/[./]/g, '\\$&')} içinde tablo dışı 'müşteri' kaldı.*BASILMADI`));
  }
});
