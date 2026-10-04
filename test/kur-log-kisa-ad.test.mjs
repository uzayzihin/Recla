// =============================================================================
// kur_log kısa ad kapısı · 5 Eki 2026 (şef da92227b · #138 denetçi 2. tur ◐1 + ◐2).
// Neden: hareket sınıfı H9'un EN etiketi "sent" (tools/kur/hareket_sinif.py SINIF_AD) 2 Eki satış kaydındaki bir aday işletme
// adının ayırt edici kelimesine çarpıyor, kalıcı koşular bölümü olan satış günlüğünün basımı "se…(4 harf)" ile duruyordu
// (main 510098aa, README sırasıyla basım: kalici → kur_log rc=1). Etiket "dispatched" oldu; kelime İSTİSNAYA ALINMADI:
// istisna ya da GENEL_KELIME adın kısa biçimini ("Sent", "Sent'e …") TR metin ve EN sözlük katmanından geçirir (ölçüldü:
// #138 6e0aa666'da TR 6/9 · EN 6/9).
//   1 · hiçbir sınıf etiketi (TR/EN) hiçbir günlüğün gizli iğnesine çarpmaz (etiket yüzünden basım durmaz)
//   2 · satış günlüğünde ad ve kısa biçimleri yapı · TR metin · EN sözlük üç katmanda DURUR
//   3 · kırmızı (◐2 mutantı): GENEL_KELIME'ye "sent" geri konursa 2 düşer (mutant bellek içinde; dosya yazılmaz) + kaynakta yok
// Ad kayıt dizininden gelir (gerçek disk, RECLA_OLCUM_KOK). Dizin yoksa (başka makine) 2 ve 3 açıkça atlanır, sessiz geçmez.
//   node --test test/kur-log-kisa-ad.test.mjs
// =============================================================================
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const DEPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const IZ = ['Sent Demiryolu Lojistik', 'Sent', "Sent'e teklif gitti", 'Sent A.Ş.', 'sent demiryolu'];

const PY = `
import json, sys
sys.path.insert(0, "tools/kur")
import kur_log, hareket_sinif as HS
IZ = json.loads(sys.argv[1])
def katmanlar(v):
    return {iz: [bool(kur_log._kirmizi_dene("satis", v, iz, i)) for i in range(3)] for iz in IZ}
out = {"carpisma": [], "ad_var": False}
for ad in kur_log.ADLAR:
    v = kur_log.OKU[ad]()
    for h, (tr, en) in HS.SINIF_AD.items():
        for et in (tr, en):
            if any(kur_log._igne_var(g, " " + kur_log.katla(et) + " ") for g in v["gizli"]):
                out["carpisma"].append("%s · %s · %r" % (ad, h, et))
    if ad == "satis":
        out["ad_var"] = any(kur_log.katla(g) == "demiryolu" for g in v["gizli"])
        out["gercek"] = katmanlar(v)
kur_log.GENEL_KELIME = set(kur_log.GENEL_KELIME) | {"sent"}          # ◐2 mutantı: eski kural geri gelir (yalnız bellekte)
out["mutant"] = katmanlar(kur_log.oku_satis())
print(json.dumps(out, ensure_ascii=False))
`;
const p = spawnSync('python3', ['-c', PY, JSON.stringify(IZ)], { cwd: DEPO, encoding: 'utf8', maxBuffer: 1 << 26 });
const O = p.status === 0 ? JSON.parse(p.stdout.trim().split('\n').pop()) : null;

test('ölçüm koştu (kur_log okuyucuları + sınıf etiketleri)', () => {
  assert.equal(p.status, 0, p.stderr);
});

test('1 · hiçbir hareket sınıfı etiketi (TR/EN) bir günlüğün gizli iğnesine çarpmaz', () => {
  assert.deepEqual(O.carpisma, []);
});

test('1 · H9 EN etiketi "dispatched"; "sent" etiket olarak yok', () => {
  const t = readFileSync(path.join(DEPO, 'tools/kur/hareket_sinif.py'), 'utf8');
  assert.match(t, /"H9": \("iletilen", "dispatched"\)/);
  assert.doesNotMatch(t, /"H9": \("iletilen", "sent"\)/);
});

test('2 · satış günlüğünde ad ve kısa biçimleri üç katmanda DURUR', (t) => {
  if (!O.ad_var) return t.skip('aday işletme adının kayıt dizini bu diskte yok (atlandı, geçti sayılmaz)');
  const kacan = Object.entries(O.gercek).filter(([, k]) => !k.every(Boolean)).map(([iz, k]) => `${iz}: ${k}`);
  assert.deepEqual(kacan, []);
});

test('3 · kırmızı: GENEL_KELIME\'ye "sent" geri konursa kısa ad TR/EN katmanından geçer (2 bunu yakalar)', (t) => {
  if (!O.ad_var) return t.skip('aday işletme adının kayıt dizini bu diskte yok');
  const kacan = Object.entries(O.mutant).filter(([, k]) => !k.every(Boolean)).map(([iz]) => iz);
  assert.ok(kacan.includes('Sent') && kacan.includes("Sent'e teklif gitti"), `mutant yakalanmadı: ${JSON.stringify(O.mutant)}`);
  assert.ok(O.mutant['Sent Demiryolu Lojistik'].every(Boolean), 'tam ad mutantta da durmalı (ayırt edici parçalar iğne)');
});

test('3 · kaynakta "sent" ne GENEL_KELIME\'de ne IGNE_ISTISNA\'da', () => {
  const t = readFileSync(path.join(DEPO, 'tools/kur/kur_log.py'), 'utf8');
  const genel = (t.match(/^GENEL_KELIME = \{([^}]*)\}/m) || [])[1] || '';
  assert.ok(genel.length > 0, 'GENEL_KELIME okunamadı');
  assert.doesNotMatch(genel, /"sent"/);
  const p2 = spawnSync('python3', ['-c', 'import sys; sys.path.insert(0, "tools/kur"); import kur_log; print(kur_log._kelime_ozu("sent") in kur_log.IGNE_ISTISNA)'],
    { cwd: DEPO, encoding: 'utf8' });
  assert.equal(p2.status, 0, p2.stderr);
  assert.equal(p2.stdout.trim(), 'False');
});
