// =============================================================================
// İddia eşleme kapısı · şef fişi S75b (27 Eyl 2026). #75 öz-denetimi dört tur KALDI; her onarım turu yeni cümlesinde aynı türden
// hata doğurdu: cümle, bağlantı verdiği sayfanın ya da /robots'un söylediğiyle çelişiyordu.
// Kapı TEK: tools/kur/iddia_esle.py (kur_cevap.py yazmadan önce çağırır; bulgu varsa yazılan dosya 0). Bu test:
//   1. --sina: 65d47fa'nın 2 bulgusu (randevu sayfası ↔ /robots · 'bugün ne yok' maddesi) ve 4f840b6'nın 5 hatası (istanbul EN c21 · best-ai EN c16 · stratejik EN c32 · geo-araclari c19 TR+EN · geo-hizmeti
//      c14) ve sentetik kırmızılar DURUR; doğru cümleler (4f840b6'dan gerçek birimler + küçük örnekler) GEÇER
//   2. basılı cevap sayfaları kapıdan bulgusuz geçer
//   3. kur_cevap --sina akışında iddia eşleme kırmızıları durur, yazılan dosya 0
// Türkçe (Recla/CLAUDE.md §1-§2): katlanmış metin (ipucu.katla), \b YOK.
//   node --test test/iddia-esle.test.mjs
// =============================================================================
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { k22Eski, k22Yeni } from './_ka22.mjs';

const KOK = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const KAPI = path.join(KOK, k22Eski('tools'), 'kur', 'iddia_esle.py');
const py = (args) => spawnSync('python3', args, { cwd: KOK, encoding: 'utf8', maxBuffer: 1 << 26 });

test('iddia_esle.py --sina: 5 hata yakalanır, karşı örnekler geçer, kalan 0', () => {
  const r = py([KAPI, '--sina']);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /· kalan 0$/m);
  for (const [sayfa, dil, birim] of [
    ['istanbul-yapay-zeka-ajansi', 'en', 'c21'],
    ['best-ai-automation-agency-for-strategic-', 'en', 'c16'],
    ['stratejik-satis-nedir-yapay-zeka-ile-nas', 'en', 'c32'],
    ['geo-araclari-ve-hizmetleri-karsilastirma', 'tr', 'c19'],
    ['geo-araclari-ve-hizmetleri-karsilastirma', 'en', 'c19'],
    ['geo-hizmeti-ve-otomasyon-kurulumu-ne-kad', 'tr', 'c14'],
    // öz-denetim 5 (65d47fa): "randevu sayfası / booking page" /robots'ta inşa ediliyor · "bugün ne yok" maddesi durum söylemiyor
    ['@65d47fa best-ai-automation-agency-for-strategic-', 'tr', 'c17'],
    ['@65d47fa best-ai-automation-agency-for-strategic-', 'en', 'c17'],
    ['@65d47fa istanbul-yapay-zeka-ajansi', 'tr', 'c21'],
    ['@65d47fa istanbul-yapay-zeka-ajansi', 'en', 'c21'],
    ['@65d47fa istanbul-yapay-zeka-ajansi', 'tr', 'c36'],
    ['@65d47fa istanbul-yapay-zeka-ajansi', 'en', 'c36'],
    ['@65d47fa is-recla-good-for-small-businesses-creat', 'tr', 'c19'],
    ['@65d47fa is-recla-good-for-small-businesses-creat', 'en', 'c19'],
    // öz-denetim 6: TR↔EN birim eşliği (f), iki head'de
    ['@65d47fa istanbul-yapay-zeka-ajansi', 'tr+en', 'c20'],
    ['@65d47fa musteri-kacagi-teshisi', 'tr+en', 'c32'],
    ['@65d47fa recla-nedir-kim-kurdu-nasil-calisir', 'tr+en', 'c43'],
    ['@f041805 istanbul-yapay-zeka-ajansi', 'tr+en', 'c20'],
    ['@f041805 musteri-kacagi-teshisi', 'tr+en', 'c32'],
    ['@f041805 recla-nedir-kim-kurdu-nasil-calisir', 'tr+en', 'c43'],
    // denetçi E3 (56e8744): birleşmiş Teknik değişikliğe (#74) "birleşmemişti / canlıya çıkınca"
    ['@56e8744 vaka/recla-geo/index.html', 'tr', 'c365'],
    ['@56e8744 vaka/recla-geo/index.html', 'en', 'c365'],
    ['@56e8744 vaka/recla-geo/index.html', 'tr', 'c413'],
    ['@56e8744 vaka/recla-geo/index.html', 'en', 'c413'],
  ]) {
    assert.ok(r.stdout.split('\n').some((l) => l.startsWith('DURDU') && l.includes(sayfa) && l.includes(` ${dil} ${birim} `)),
      `${sayfa} ${dil} ${birim} kırmızısı durmadı`);
  }
  assert.ok(!/^KAÇTI|^KALDI/m.test(r.stdout), r.stdout);
  assert.ok((r.stdout.match(/^GEÇTİ .*\(yeşil\)/gm) || []).length >= 28, 'karşı örnekler en az 28');
  for (const k of ["sitenin teklifini 'randevuya çeviren sayfa' ile anan", "durumu doğru söyleyen 'bugün ne yok' maddesi", 'iki dilde aynı olguyu farklı sözle söyleyen birim']) {
    assert.ok(r.stdout.split('\n').some((l) => l.startsWith('GEÇTİ') && l.includes(k)), `${k} geçmedi`);
  }
});

test('basılı cevap sayfaları iddia eşleme kapısından bulgusuz geçer', () => {
  const r = py([KAPI]);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /iddia eşleme: bulgu 0 /);
});

test('kur_cevap.py kapıyı yazmadan önce çağırır (kaynak)', () => {
  const kaynak = spawnSync('grep', ['-n', 'iddia_kapisi(', path.join(KOK, k22Eski('tools'), 'kur', 'kur_cevap.py')], { encoding: 'utf8' }).stdout;
  const satir = kaynak.split('\n').filter(Boolean).map((l) => l.split(':')[0]);
  assert.ok(satir.length >= 2, 'iddia_kapisi tanımı ve çağrısı');
  const yazim = spawnSync('grep', ['-n', 'for ad, doc, S, bilgi, tipler, faq, cf, pr in plan:', path.join(KOK, k22Eski('tools'), 'kur', 'kur_cevap.py')], { encoding: 'utf8' }).stdout;
  const cagri = kaynak.split('\n').find((l) => /^\d+:\s+iddia_kapisi\(\{/.test(l));
  assert.ok(cagri, 'uret() içinde çağrı');
  assert.ok(Number(cagri.split(':')[0]) < Number(yazim.split(':')[0]), 'çağrı yazım döngüsünden önce');
});

// öz-denetim 6: sayfa içi kısaltma dil- ve özne-duyarlı; tek dilde düşen üç cümle basılı EN'de duruyor
// 1 Eki (onarim/kur-cevap): musteri-kacagi ve recla-nedir'in eski cümleleri Landing v6 ile siteden kalktı; aynı SSS birimlerinin bugünkü EN cümlesi
// KA22: eski cevap üreticisinin satır içi sözlüğü arşiv sayfalarında (old/cevap/)
test('kısaltma kuralı: istanbul EN c20 · musteri-kacagi EN c30 · recla-nedir EN c43 cümlelerini taşıyor', () => {
  const r = py(['-c', `
import sys; sys.path.insert(0, "tools/kur"); import iddia_esle as IE
for f, k, cumle in [("old/cevap/istanbul-yapay-zeka-ajansi.html", "c20", "It gives no result figures and no price."),
                    ("old/cevap/musteri-kacagi-teshisi.html", "c30", "Money in = traffic + a way for that traffic to convert."),
                    ("old/cevap/recla-nedir-kim-kurdu-nasil-calisir.html", "c43", "What a customer leak is, is explained on")]:
    TR, EN = IE.sozluk(open(f, encoding="utf-8").read())
    print(f, k, cumle in IE.md(EN[k]))
`]);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.ok(!/ False$/m.test(r.stdout), r.stdout);
  const k = spawnSync('grep', ['-c', 'kısaltma: dile ve özneye bakmayan eski kural', path.join(KOK, k22Eski('tools'), 'kur', 'kur_cevap.py')], { encoding: 'utf8' }).stdout.trim();
  assert.equal(k, '1', 'kur_cevap --sina eski kısaltma kuralı kırmızısı');
});
