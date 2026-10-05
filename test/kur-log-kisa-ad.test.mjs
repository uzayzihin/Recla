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

// ——— 5 · AD KURALI (#139 3. tur ✗ aşırı maske · şef da92227b): kırmızı ikili ————————————————————————————————————————————
// Ad (satış ad kümesi, kelime başı, özel ad ya da ad komşusu, ek dahil) MASKELENİR; sıradan kelime ve etiket alıntısı ASLA.
const PY5 = `
import json, sys
sys.path.insert(0, "tools/kur"); sys.path.insert(0, "tools/robot")
import kur_log, sayfa
ad = kur_log.ad_kumesi()
class M:
    def s(self, tr, en): return tr
MASKELENIR = ["Teklif Sent A.Ş. adına hazırlandı", "Sent'e teklif gitti", "Sentin teklifi", "Sent’in dosyası", "teklif sent demiryolu için", "Simge Tur için teklif"]
ASLA = ["yayımlanan sayfa", "her soruya cevap", "üst köşe simgesi", "H9 EN etiketi 'sent' → 'dispatched' oldu", "başka yerlerde anılma"]
def kart(metin):
    say = {}
    h = sayfa._alan_html(M(), {"metin": metin, "kaynak": {"belge": "gecmis", "satir": 1, "zaman": None}}, say, igneler=ad)
    return h, say.get("igne", 0)
out = {"yayim_ad": "yayim" in ad, "sent_ad": "sent" in ad,
       "maskelenir": {x: kur_log.ad_maske(x, ad) for x in MASKELENIR}, "asla": {x: kur_log.ad_maske(x, ad) for x in ASLA},
       "kart_ad": kart("Teklif Sent A.Ş. adına hazırlandı"), "kart_ozet": kart("H9 EN etiketi 'sent' → 'dispatched' oldu"),
       "bolge_ozet": kur_log.kayit_bolge_sorunlari('<section class="bolum" id="kalici"><p>H9 EN etiketi \\'sent\\' → \\'dispatched\\'</p></section>', ad)}
print(json.dumps(out, ensure_ascii=False))
`;
const p5 = spawnSync('python3', ['-c', PY5], { cwd: DEPO, encoding: 'utf8', maxBuffer: 1 << 26 });
const O5 = p5.status === 0 ? JSON.parse(p5.stdout.trim().split('\n').pop()) : null;

test('5 · ad kümesi yalnız satış adları ("sent" içinde, görev kelimesi "yayim" dışında)', (t) => {
  assert.equal(p5.status, 0, p5.stderr);
  if (!O.ad_var) return t.skip('aday işletme adının kayıt dizini bu diskte yok');
  assert.equal(O5.sent_ad, true);
  assert.equal(O5.yayim_ad, false);
});

test('5 · kırmızı ikili: ad + ekleri (Sent A.Ş. · Sent\'e · Sentin · Sent’in · sent demiryolu · Simge Tur) MASKELENİR', (t) => {
  if (!O.ad_var) return t.skip('aday işletme adının kayıt dizini bu diskte yok');
  for (const [x, [m, n]] of Object.entries(O5.maskelenir)) assert.ok(n >= 1 && !/Sent|Simge/i.test(m.replace(/████/g, '')) && m.includes('████'), `${x} → ${m}`);
});

test('5 · kırmızı ikili: "yayımlanan" · "soruya" · "üst köşe simgesi" · \'sent\' etiketi · "yerlerde" ASLA maskelenmez (sayaç 0)', (t) => {
  if (!O.ad_var) return t.skip('aday işletme adının kayıt dizini bu diskte yok');
  for (const [x, [m, n]] of Object.entries(O5.asla)) assert.ok(n === 0 && m === x, `${x} → ${m} (${n})`);
  const [h, n] = O5.kart_ozet;
  assert.ok(n === 0 && h.includes("'sent'") && !h.includes('████'), h);
  assert.deepEqual(O5.bolge_ozet, [], 'etiket alıntısı kayıt bölgesi kapısını durdurmamalı');
  assert.ok(O5.kart_ad[1] === 1 && O5.kart_ad[0].includes('████ A.Ş.'), O5.kart_ad[0]);
});

// ——— 6 · yayımlanan JSON/TXT: maske kaynakta (kalici.py), kapı yayın dosyalarında; M1 · M6 mutantları ——————————————————————
const PY6 = `
import json, sys, pathlib, tempfile
sys.path.insert(0, "tools/kur"); sys.path.insert(0, "tools/robot")
import kur_log, kalici
ad = kalici.ad_igneleri()
ornek = lambda: {"robotlar": [{"ne_olctu": {"metin": "Teklif Sent A.Ş. adına hazırlandı", "gizli": 0, "gizli_sebep": {}}}],
                 "k": [{"baslik": "Sent'e teklif gitti"}, {"baslik": "üst köşe simgesi yayımlanan"}]}
maskeli = ornek(); n = kalici.ad_maskesi([maskeli], ad)
# M1: uret() maskeyi çağırmalı (fikstür: topla/roller/kapı yerine sabit; gerçek kayda dokunmaz)
def uret_fikstur():
    eski = (kalici.topla, kalici.roller, kalici.kapi)
    kalici.topla = lambda *a, **k: (ornek(), {"x": {"kosular": [{"baslik": "Sentin teklifi"}]}})
    kalici.roller = lambda *a, **k: ([], None)
    kalici.kapi = lambda *a, **k: True
    try:
        return kalici.uret(k=object(), simdi=None, sozluk={}, igneler=ad)
    except SystemExit as e:
        return str(e)
    finally:
        kalici.topla, kalici.roller, kalici.kapi = eski
u = uret_fikstur()
d = pathlib.Path(tempfile.mkdtemp(prefix="recla-yayin-"))
(d / "robots" / "satis").mkdir(parents=True)
(d / "robots" / "kalici.json").write_text(json.dumps(maskeli, ensure_ascii=False), encoding="utf-8")
(d / "llms.txt").write_text("Her soruya cevap; başka yerlerde anılma.", encoding="utf-8")
temiz = kur_log.yayin_dosya_sorunlari(d, ad)
(d / "robots" / "satis" / "kosular.json").write_text(json.dumps({"k": [{"baslik": "Sent'e teklif"}]}, ensure_ascii=False), encoding="utf-8")
kosular = kur_log.yayin_dosya_sorunlari(d, ad)                                     # M6: kosular taranmazsa boş döner
(d / "robots" / "satis" / "kosular.json").write_text("{}", encoding="utf-8")
(d / "llms.txt").write_text("Sentin teklifi yazıldı.", encoding="utf-8")
llms = kur_log.yayin_dosya_sorunlari(d, ad)
print(json.dumps({"n": n, "maskeli": maskeli, "kalan_maskeli": sorted(kalici.ad_kalan([maskeli], ad)), "kalan_ham": len(kalici.ad_kalan([ornek()], ad)),
                  "uret": u, "temiz": temiz, "kosular": kosular, "llms": llms, "gercek": kur_log.yayin_dosya_sorunlari(pathlib.Path("."), ad)}, ensure_ascii=False))
`;
const p6 = spawnSync('python3', ['-c', PY6], { cwd: DEPO, encoding: 'utf8', maxBuffer: 1 << 26 });
const O6 = p6.status === 0 ? JSON.parse(p6.stdout.trim().split('\n').pop()) : null;

test('6 · kalici.py ad_maskesi: ad ████ + sayaç "musteri"; sıradan kelime bozulmaz; maskesiz örnekte ad kalır', (t) => {
  assert.equal(p6.status, 0, p6.stderr);
  if (!O.ad_var) return t.skip('aday işletme adının kayıt dizini bu diskte yok');
  const s = JSON.stringify(O6.maskeli);
  assert.ok(!/Sent/.test(s) && s.includes('████ A.Ş.') && s.includes('üst köşe simgesi yayımlanan'), s);
  assert.equal(O6.n, 2);
  assert.ok(O6.maskeli.robotlar[0].ne_olctu.gizli === 1 && O6.maskeli.robotlar[0].ne_olctu.gizli_sebep.musteri === 1, s);
  assert.deepEqual(O6.kalan_maskeli, []);
  assert.ok(O6.kalan_ham >= 2, 'maskesiz örnekte ad bulunmadı: kapı kör');
});

test('6 · M1 kırmızısı: uret() maskeyi uygular (fikstür; maske atlanırsa ad kalır ya da KaliciDurdu)', (t) => {
  if (!O.ad_var) return t.skip('aday işletme adının kayıt dizini bu diskte yok');
  assert.ok(Array.isArray(O6.uret), `uret durdu: ${O6.uret}`);
  const s = JSON.stringify(O6.uret);
  assert.ok(!/Sent/.test(s) && (s.match(/████/g) || []).length === 3 && s.includes('üst köşe simgesi'), s);
});

test('6 · M6 kırmızısı: yayımlanan kosular.json\'a ad girerse kapı DURUR; maskeli kalici + sıradan llms.txt geçer; llms.txt kesmesiz ek', (t) => {
  if (!O.ad_var) return t.skip('aday işletme adının kayıt dizini bu diskte yok');
  assert.deepEqual(O6.temiz, []);
  assert.ok(O6.kosular.length === 1 && O6.kosular[0].startsWith('robots/satis/kosular.json: gizli değer '), JSON.stringify(O6.kosular));
  assert.ok(O6.llms.length === 1 && O6.llms[0].startsWith('llms.txt: gizli değer '), JSON.stringify(O6.llms));
});

test('6 · basılmış depoda yayımlanan JSON/TXT\'de ad 0 (kalici · pano · kosular · llms.txt)', (t) => {
  if (!O.ad_var) return t.skip('aday işletme adının kayıt dizini bu diskte yok');
  assert.deepEqual(O6.gercek, []);
});

test('6 · çağrı yerleri: kur_r (JSON, yazımdan önce) · kur_cevap (llms.txt, yazımdan önce) · kalici.py basım yolu', () => {
  const r = readFileSync(path.join(DEPO, 'tools/kur/kur_r.py'), 'utf8'), k = readFileSync(path.join(DEPO, 'tools/robot/kalici.py'), 'utf8');
  const c = readFileSync(path.join(DEPO, 'tools/kur/kur_cevap.py'), 'utf8');
  assert.ok(r.indexOf('_KL.yayin_dosya_sorunlari(') > 0 && r.indexOf('_KL.yayin_dosya_sorunlari(') < r.indexOf('CIKTI.write_text(doc'));
  assert.ok(c.indexOf('_KL.ad_metin_sorunlari(llms)') > 0 && c.indexOf('_KL.ad_metin_sorunlari(llms)') < c.indexOf('# hepsi kapılardan geçti: yazım en sonda'));
  assert.match(k, /kalici, kd = uret\(igneler=ad_igneleri\(\)\)/);
});
