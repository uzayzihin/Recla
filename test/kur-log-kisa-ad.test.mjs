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

// ——— 4 · kayıt bölgesi (#139 denetçi ✗, şef da92227b) ————————————————————————————————————————————————————————————
// Denetçinin yolu: PR'ın koşu özeti /robots kalıcı bölümüne "sent" yazdı; kamu metni onu saydı, iğne söndü, kısa ad geçti.
// Kural: kayıttan basılan bölge (id kalici · hareket) kamu metnine girmez; o bölgede iğne geçerse kur_r BASMAZ.
const PY4 = `
import json, sys, pathlib, tempfile, re
sys.path.insert(0, "tools/kur")
import kur_log
html = pathlib.Path("robots.html").read_text(encoding="utf-8")
assert len(kur_log.kayit_bolgeleri(html)) == 2, "kayıt bölgesi sayısı"
def enjekte(h, metin):
    i = h.index('id="kalici"'); j = h.index("</section>", i)
    return h[:j] + "<p>" + metin + "</p>" + h[j:]
kok, dizinler = kur_log._dizinler("satis")
def igne_kalir(h, ayikla=True):
    d = pathlib.Path(tempfile.mkdtemp(prefix="recla-kamu-"))
    (d / "robots.html").write_text(h, encoding="utf-8")
    eski = kur_log.KAYIT_BOLGE
    if not ayikla:
        kur_log.KAYIT_BOLGE = re.compile(r"(?!x)x")              # mutant: bölge ayıklaması yok (eski hâl)
    try:
        kamu = kur_log.kamu_metni(str(d))
    finally:
        kur_log.KAYIT_BOLGE = eski
    g = kur_log._ortak_gizli(kok, dizinler, kamu)
    return any(kur_log.katla(x) == "sent" for x in g)
ozet = "H9 EN etiketi sent dispatched oldu"
out = {"duz": igne_kalir(html), "ozetli": igne_kalir(enjekte(html, ozet)), "ozetli_mutant": igne_kalir(enjekte(html, ozet), ayikla=False),
       "temiz": kur_log.kayit_bolge_sorunlari(html), "adli": kur_log.kayit_bolge_sorunlari(enjekte(html, "Teklif Sent A.Ş. adına hazırlandı")),
       "sabit": kur_log.kayit_bolge_sorunlari(html.replace("</h1>", " Sent A.Ş.</h1>", 1))}
print(json.dumps(out, ensure_ascii=False))
`;
const p4 = spawnSync('python3', ['-c', PY4], { cwd: DEPO, encoding: 'utf8', maxBuffer: 1 << 26 });
const O4 = p4.status === 0 ? JSON.parse(p4.stdout.trim().split('\n').pop()) : null;

test('4 · ölçüm koştu (kayıt bölgeleri /robots\'ta 2: kalici · hareket)', () => {
  assert.equal(p4.status, 0, p4.stderr);
});

test('4 · koşu özeti /robots kalıcı bölümüne "sent" yazsa da satış iğnesi söner­mez (kamu metni kayıt bölgesini saymaz)', (t) => {
  if (!O.ad_var) return t.skip('aday işletme adının kayıt dizini bu diskte yok');
  assert.equal(O4.duz, true, 'iğne bugünkü sayfada yok');
  assert.equal(O4.ozetli, true, 'kayıt bölgesindeki özet iğneyi söndürdü');
  assert.equal(O4.ozetli_mutant, false, 'mutant (bölge ayıklaması yok) iğneyi söndürmeliydi: sınama kör');
});

test('4 · kırmızı: koşu metnine "Sent A.Ş." girerse kayıt bölgesi kapısı DURUR; temiz sayfa geçer', (t) => {
  if (!O.ad_var) return t.skip('aday işletme adının kayıt dizini bu diskte yok');
  assert.deepEqual(O4.temiz, []);
  assert.equal(O4.adli.length, 1, JSON.stringify(O4.adli));
  assert.match(O4.adli[0], /^kayıttan basılan bölümde gizli değer: /);
  assert.deepEqual(O4.sabit, [], 'kapı yalnız kayıt bölgesini tarar (sayfanın sabit metni kamu metnidir)');
});

test('4 · kur_r /robots\'u yazmadan önce kayıt bölgesi kapısını çağırır', () => {
  const t = readFileSync(path.join(DEPO, 'tools/kur/kur_r.py'), 'utf8');
  const i = t.indexOf('_KL.kayit_bolge_sorunlari(doc, _AD_IGNE)'), j = t.indexOf('CIKTI.write_text(doc');
  assert.match(t, /_kd\(_KS\.bolum, KALICI, k, set\(KIM\), _AD_IGNE\)/, 'kalıcı bölüm ad iğneleriyle maskelenmiyor');
  assert.ok(i > 0 && j > i, 'kapı çağrısı yazımdan önce değil');
});

// ——— 5 · maske: /robots kalıcı kartı kayıt metnindeki ad iğnesini ████ yapar (günlük sayfasındaki kosu_html ile aynı) ——————————
const PY5 = `
import json, sys
sys.path.insert(0, "tools/kur"); sys.path.insert(0, "tools/robot")
import kur_log, sayfa
ig = frozenset(x for a in kur_log.ADLAR for x in kur_log.OKU[a]()["gizli"] if isinstance(x, kur_log.KelimeIgne))
class M:
    def s(self, tr, en): return tr
def alan(metin):
    return sayfa._alan_html(M(), {"metin": metin, "kaynak": {"belge": "gecmis", "satir": 1, "zaman": None}}, {}, igneler=ig)
out = {}
for ad, metin in (("adli", "Teklif Sent A.Ş. adına hazırlandı"), ("ozet", "H9 EN etiketi 'sent' → 'dispatched' oldu"), ("temiz", "Teklif hazırlandı, gönderim yok")):
    h = alan(metin)
    out[ad] = {"html": h, "sorun": kur_log.kayit_bolge_sorunlari('<section class="bolum" id="kalici">' + h + "</section>", ig)}
print(json.dumps(out, ensure_ascii=False))
`;
const p5 = spawnSync('python3', ['-c', PY5], { cwd: DEPO, encoding: 'utf8', maxBuffer: 1 << 26 });
const O5 = p5.status === 0 ? JSON.parse(p5.stdout.trim().split('\n').pop()) : null;

test('5 · kalıcı kartta ad iğnesi ████ olur, kayıt bölgesi kapısı sonra geçer (basım durmaz, ad sızmaz)', (t) => {
  assert.equal(p5.status, 0, p5.stderr);
  if (!O.ad_var) return t.skip('aday işletme adının kayıt dizini bu diskte yok');
  assert.ok(!/\bSent\b/.test(O5.adli.html) && O5.adli.html.includes('████'), O5.adli.html);
  assert.deepEqual(O5.adli.sorun, []);
  assert.ok(!/'sent'/.test(O5.ozet.html) && O5.ozet.html.includes('dispatched'), O5.ozet.html);
  assert.deepEqual(O5.ozet.sorun, [], 'denetçinin gördüğü koşu özeti maskelenince /robots basımı durmamalı');
  assert.ok(!O5.temiz.html.includes('████') && O5.temiz.sorun.length === 0, O5.temiz.html);
});

// ——— 6 · yayımlanan JSON/TXT (#139 denetçi 2. tur ✗): maske kaynakta (kalici.py), kapı yayın dosyalarında ————————————————
const PY6 = `
import json, sys, pathlib, tempfile
sys.path.insert(0, "tools/kur"); sys.path.insert(0, "tools/robot")
import kur_log, kalici
ig = kalici.ad_igneleri()
ornek = lambda: {"r": {"ne_olctu": {"metin": "Teklif Sent A.Ş. adına hazırlandı", "gizli": 0, "gizli_sebep": {}}}, "k": [{"baslik": "Sent'e teklif gitti"}]}
maskeli = ornek(); n = kalici.ad_maskesi([maskeli], ig)
d = pathlib.Path(tempfile.mkdtemp(prefix="recla-yayin-"))
(d / "robots").mkdir()
(d / "robots" / "kalici.json").write_text(json.dumps(ornek(), ensure_ascii=False), encoding="utf-8")
(d / "llms.txt").write_text("Her soruya cevap; başka yerlerde anılma.", encoding="utf-8")
ham = kur_log.yayin_dosya_sorunlari(d, ig)
(d / "robots" / "kalici.json").write_text(json.dumps(maskeli, ensure_ascii=False), encoding="utf-8")
temiz = kur_log.yayin_dosya_sorunlari(d, ig)
(d / "llms.txt").write_text("Sent A.Ş. için yazıldı.", encoding="utf-8")
llms = kur_log.yayin_dosya_sorunlari(d, ig)
print(json.dumps({"n": n, "maskeli": maskeli, "kalan_maskeli": sorted(kalici.ad_kalan([maskeli], ig)), "kalan_ham": len(kalici.ad_kalan([ornek()], ig)),
                  "ham": ham, "temiz": temiz, "llms": llms, "gercek": kur_log.yayin_dosya_sorunlari(pathlib.Path("."), ig)}, ensure_ascii=False))
`;
const p6 = spawnSync('python3', ['-c', PY6], { cwd: DEPO, encoding: 'utf8', maxBuffer: 1 << 26 });
const O6 = p6.status === 0 ? JSON.parse(p6.stdout.trim().split('\n').pop()) : null;

test('6 · kalici.py ad_maskesi yayın alanlarında adı ████ yapar; maskesiz belgede ad kalır (kapı onu durdurur)', (t) => {
  assert.equal(p6.status, 0, p6.stderr);
  if (!O.ad_var) return t.skip('aday işletme adının kayıt dizini bu diskte yok');
  const s = JSON.stringify(O6.maskeli);
  assert.ok(!/Sent/.test(s) && s.includes('████'), s);
  assert.ok(O6.n >= 2 && O6.maskeli.r.ne_olctu.gizli >= 1 && O6.maskeli.r.ne_olctu.gizli_sebep.musteri >= 1, s);
  assert.deepEqual(O6.kalan_maskeli, []);
  assert.ok(O6.kalan_ham >= 1, 'maskesiz örnekte ad bulunmadı: kapı kör');
});

test('6 · kırmızı: yayımlanan kalici.json\'a "Sent A.Ş." girerse kapı DURUR; maskelenince geçer; llms.txt tam kelimeyle', (t) => {
  if (!O.ad_var) return t.skip('aday işletme adının kayıt dizini bu diskte yok');
  assert.ok(O6.ham.length === 1 && O6.ham[0].startsWith('robots/kalici.json: gizli değer '), JSON.stringify(O6.ham));
  assert.deepEqual(O6.temiz, [], 'maskeli kalici.json + "soruya/yerlerde" geçen llms.txt durmamalı');
  assert.ok(O6.llms.some((x) => x.startsWith('llms.txt: gizli değer ') && x.endsWith('(tam kelime)')), JSON.stringify(O6.llms));
});

test('6 · basılmış depoda yayımlanan JSON/TXT\'de ad iğnesi 0 (kalici · pano · kosular · llms.txt)', (t) => {
  if (!O.ad_var) return t.skip('aday işletme adının kayıt dizini bu diskte yok');
  assert.deepEqual(O6.gercek, []);
});

test('6 · kur_r yayımlanan dosya kapısını, kalici.py basım yolu ad iğnelerini çağırır', () => {
  const r = readFileSync(path.join(DEPO, 'tools/kur/kur_r.py'), 'utf8'), k = readFileSync(path.join(DEPO, 'tools/robot/kalici.py'), 'utf8');
  assert.ok(r.indexOf('_KL.yayin_dosya_sorunlari(') > 0 && r.indexOf('_KL.yayin_dosya_sorunlari(') < r.indexOf('CIKTI.write_text(doc'));
  assert.match(k, /kalici, kd = uret\(igneler=ad_igneleri\(\)\)/);
});
