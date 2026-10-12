// KA22 · DKS §AD arşivi (12 Eki 2026): eski düzeni/bayt eşitliğini sınayan alt testler. Varsayılan koşu taramaz.
// Elle: node --test test/_arsiv-ka22/k51-emekli-uretici.test.mjs · eşleme: test/_arsiv-ka22/ESLEME.md · kaynak: test/k51-tek-anlam.test.mjs
// =============================================================================
// K51 tek anlam · ders kararı 27 Eyl (Bilinc/orkestra/plan-anlik/20260927-ders-kararlari-9.md; şef 16:0x)
// Müşteri sayfasında (ana sayfa · cevap sayfaları · yatırımcı üstü · hakkımızda · llms.txt) robot sayısı ve araç adı basılmaz;
// akış "üç adım" diye anlatılır. "N robot" yalnız /robots ve yatırımcı KANIT bölümünde, kadro + sayım kuralı + koşuyla.
// Sitede niteleyicisiz "üç robot" 0. "Recla'yı kurdu" yalnız PCS Yazılım.
// Dayanak: BjdAwbAU vtt:101 "It creates confusion and confusion kills sales." · oAsDFGO7 vtt:265 "The first, no tool names."
//
// Kapı TEK: tools/kur/k51.py (kur_ortak.k51_kapisi → bas.py · kur_cerceve.py). Bu test:
//   1. her yasak ifade için kırmızı örnek DURUR (beklenen gerekçesiyle), izinli bağlam yeşil GEÇER (--sina)
//   2. basım gerçekten durur, yazılan dosya 0: bas.py (index) ve kur_cerceve.py (/hakkimizda) geçici hedefte
//   3. basılı sayfa taraması: müşteri sayfalarında yasak ifade 0 · sitede niteleyicisiz "üç robot" 0 · "Recla'yı kurdu" yalnız
//      PCS Yazılım öznesiyle · / robot sayısı 0 · yatırımcıda robot sayısı yalnız kanıt bölümünde
// Türkçe (Recla/CLAUDE.md §1-§2): katlanmış metin, \b YOK, harf dışı ön bakış; gövde araması.
//   node --test test/k51-tek-anlam.test.mjs
// =============================================================================
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { k22Eski, k22Yeni } from '../_ka22.mjs';

const KOK = path.join(path.dirname(fileURLToPath(import.meta.url)), '../..');
const KAPI = path.join(KOK, k22Yeni('tools'), 'kur', 'k51.py');
const py = (args, opt = {}) => spawnSync('python3', args, { cwd: KOK, encoding: 'utf8', ...opt });

// ——— 1 · kırmızı / yeşil külliyatı ————————————————————————————————————————————————————————————————————
const r = py([KAPI, '--sina', '--json']);
const SINA = (() => { try { return JSON.parse(r.stdout.split('\n')[0]); } catch { return null; } })();


test('bas.py: basılı iki sayfa kapı zincirinden geçer, iki sayfa yazılır (yeşil)', () => {
  const { m, cikti } = basKos('');
  assert.ok(m, cikti);
  assert.equal(m[1], 'GECTI', cikti);
  assert.equal(Number(m[2]), 2, cikti);
});

test('bas.py: son işleme eşgüçlü (f(disk) = disk, f(f) = f) · bozuk girdide DURUR (index + yatırımcı)', () => {
  const k = py(['-c', ESGUC_KOS]);
  const m = (k.stdout || '').match(/^ESGUC (.*)$/m);
  assert.ok(m, k.stdout + k.stderr);
  const o = JSON.parse(m[1]);
  for (const ad of ['index.html', 'yatirimci.html']) {
    assert.equal(o[ad].f_disk_esit, true, `${ad}: f(disk) != disk`);
    assert.equal(o[ad].ff_esit, true, `${ad}: f(f(x)) != f(x)`);
    for (const r of ['eski_yeni', 'eski_iki', 'hicbiri']) assert.match(o[ad][r], /^DURDU .*baloncuk/, `${ad} ${r}: ${o[ad][r]}`);
  }
  assert.match(o.karne_eski_tr, /^DURDU .*puan kartı/, o.karne_eski_tr);
});

const CERCEVE_KOS = `
import sys, os, shutil, tempfile, pathlib, hashlib
sys.path.insert(0, os.path.join(${JSON.stringify(KOK)}, 'tools', 'kur'))
import kur_cerceve as c
kok = pathlib.Path(${JSON.stringify(KOK)})
ek = sys.argv[1]
with tempfile.TemporaryDirectory(prefix='recla-k51-cerceve-') as t:
    k = pathlib.Path(t)
    for rel in c._sahne_dosyalari(kok):
        (k/rel).parent.mkdir(parents=True, exist_ok=True); shutil.copy2(kok/rel, k/rel)
    h = k/'old'/'hakkimizda.html' if (k/'old'/'hakkimizda.html').exists() else k/'hakkimizda.html'   # KA22: taşınan sayfa old/
    if ek: h.write_text(h.read_text(encoding='utf-8').replace('</main>', '<p>' + ek + '</p></main>', 1), encoding='utf-8')
    iz = lambda: {q.relative_to(k).as_posix(): hashlib.sha256(q.read_bytes()).hexdigest() for q in k.rglob('*') if q.is_file()}
    once = iz()
    try:
        c.sahneli_bas(k, sessiz=True); durum = 'GECTI'
    except SystemExit as e:
        durum = 'DURDU ' + type(e).__name__ + ' ' + str(e)[:200]
    sonra = iz()
    print('SONUC', durum, sum(1 for r in set(once) | set(sonra) if once.get(r) != sonra.get(r)))
`;
for (const [ad, ek] of [["\"Recla'yı kuran robotlar\" (main llms.txt:19 hâli)", "Recla'yı kuran robotlar, asistan robotları ve sistemleri."],
  ["\"Recla'yı robotlar kurdu\" (özne PCS Yazılım değil)", "Recla'yı robotlar kurdu."]]) {
  test(`kur_cerceve.py: /hakkimizda'ya ${ad} girerse basım DURUR, yazılan dosya 0`, () => {
    const k = py(['-c', CERCEVE_KOS, ek]);
    const m = (k.stdout || '').match(/^SONUC (.*) (\d+)$/m);
    assert.ok(m, k.stdout + k.stderr);
    assert.match(m[1], /^DURDU K51Durdu /, k.stdout + k.stderr);
    assert.equal(Number(m[2]), 0, k.stdout + k.stderr);
  });
}


const LLMS_MUAF_KOS = `
import sys, os, json, pathlib
sys.path.insert(0, os.path.join(${JSON.stringify(KOK)}, 'tools', 'kur'))
import k51
kok = pathlib.Path(${JSON.stringify(KOK)}); m = k51.muaf_oku()
def parca(doc):
    T = k51.isaretli(doc); met, _ = k51._muaf_metinleri({"llms_bolum": m.get("llms_bolum", [])}); sil = k51._muaf_konumlari(T, met)
    return sum(1 for i in range(len(sil)) if sil[i] and (i == 0 or not sil[i - 1]))
ad = "cevap/llms-txt-nasil-olusturulur-schema-ve-sss-ile-teknik-geo/index.html"; doc = (kok/ad).read_text(encoding="utf-8")
m2 = {k: v for k, v in m.items() if k != "llms_bolum"}
oteki = {f: parca((kok/f).read_text(encoding="utf-8")) for f in k51.varsayilan_dosyalar() if f != ad}
print("LLMS " + json.dumps({"basliklar": m.get("llms_bolum"), "llms_txt": k51.llms_basliklari(), "muafli": len(k51.sorunlar(doc, ad, m)),
      "muafsiz_ajan": len([x for x in k51.sorunlar(doc, ad, m2) if x.startswith("ajan")]), "parca": parca(doc),
      "oteki": {f: n for f, n in oteki.items() if n}}, ensure_ascii=False))
`;

test('K51 llms_bolum muafiyeti yalnız /cevap/llms-txt sayfasında, tam bölüm listesinin 3 yerinde (muafsız ajan 3 → muaflı 0)', () => {
  const k = py(['-c', LLMS_MUAF_KOS]);
  const m = (k.stdout || '').match(/^LLMS (.*)$/m);
  assert.ok(m, k.stdout + k.stderr);
  const o = JSON.parse(m[1]);
  assert.deepEqual(o.basliklar, o.llms_txt, 'muaf listesi llms.txt başlıklarıyla birebir değil');
  assert.equal(o.muafli, 0); assert.equal(o.muafsiz_ajan, 3); assert.equal(o.parca, 3);
  assert.deepEqual(o.oteki, {}, 'llms_bolum muafiyeti başka sayfada da geçiyor');
});

