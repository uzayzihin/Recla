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
import { k22Eski, k22Yeni } from './_ka22.mjs';
import { diskYok } from './_ortam.mjs';
// Ad kayıt dizininden (ölçüm kökü) gelir: CI'da kök yoksa ölçüme bağlı testler sebebiyle atlanır, yerelde kök yoksa KIRMIZI.
const OLCUM_YOK = diskYok();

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

test('ölçüm koştu (kur_log okuyucuları + sınıf etiketleri)', { skip: OLCUM_YOK }, () => {
  assert.equal(p.status, 0, p.stderr);
});

test('1 · hiçbir hareket sınıfı etiketi (TR/EN) bir günlüğün gizli iğnesine çarpmaz', { skip: OLCUM_YOK }, () => {
  assert.deepEqual(O.carpisma, []);
});

test('1 · H9 EN etiketi "dispatched"; "sent" etiket olarak yok', () => {
  const t = readFileSync(path.join(DEPO, k22Eski('tools/kur/hareket_sinif.py')), 'utf8');
  assert.match(t, /"H9": \("iletilen", "dispatched"\)/);
  assert.doesNotMatch(t, /"H9": \("iletilen", "sent"\)/);
});

test('2 · satış günlüğünde ad ve kısa biçimleri üç katmanda DURUR', { skip: OLCUM_YOK }, (t) => {
  if (!O.ad_var) return t.skip('aday işletme adının kayıt dizini bu diskte yok (atlandı, geçti sayılmaz)');
  const kacan = Object.entries(O.gercek).filter(([, k]) => !k.every(Boolean)).map(([iz, k]) => `${iz}: ${k}`);
  assert.deepEqual(kacan, []);
});

test('3 · kırmızı: GENEL_KELIME\'ye "sent" geri konursa kısa ad TR/EN katmanından geçer (2 bunu yakalar)', { skip: OLCUM_YOK }, (t) => {
  if (!O.ad_var) return t.skip('aday işletme adının kayıt dizini bu diskte yok');
  const kacan = Object.entries(O.mutant).filter(([, k]) => !k.every(Boolean)).map(([iz]) => iz);
  assert.ok(kacan.includes('Sent') && kacan.includes("Sent'e teklif gitti"), `mutant yakalanmadı: ${JSON.stringify(O.mutant)}`);
  assert.ok(O.mutant['Sent Demiryolu Lojistik'].every(Boolean), 'tam ad mutantta da durmalı (ayırt edici parçalar iğne)');
});

test('3 · kaynakta "sent" ne GENEL_KELIME\'de ne IGNE_ISTISNA\'da', { skip: OLCUM_YOK }, () => {
  const t = readFileSync(path.join(DEPO, k22Eski('tools/kur/kur_log.py')), 'utf8');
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
html = pathlib.Path("_arsiv/old/robots.html").read_text(encoding="utf-8")   # KA22: kayıt bölgeli eski /robots arşivde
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

test('4 · ölçüm koştu (kayıt bölgeleri /robots\'ta 2: kalici · hareket)', { skip: OLCUM_YOK }, () => {
  assert.equal(p4.status, 0, p4.stderr);
});

test('4 · koşu özeti /robots kalıcı bölümüne "sent" yazsa da satış iğnesi söner­mez (kamu metni kayıt bölgesini saymaz)', { skip: OLCUM_YOK }, (t) => {
  if (!O.ad_var) return t.skip('aday işletme adının kayıt dizini bu diskte yok');
  assert.equal(O4.duz, true, 'iğne bugünkü sayfada yok');
  assert.equal(O4.ozetli, true, 'kayıt bölgesindeki özet iğneyi söndürdü');
  assert.equal(O4.ozetli_mutant, false, 'mutant (bölge ayıklaması yok) iğneyi söndürmeliydi: sınama kör');
});

test('4 · kırmızı: koşu metnine "Sent A.Ş." girerse kayıt bölgesi kapısı DURUR; temiz sayfa geçer', { skip: OLCUM_YOK }, (t) => {
  if (!O.ad_var) return t.skip('aday işletme adının kayıt dizini bu diskte yok');
  assert.deepEqual(O4.temiz, []);
  assert.equal(O4.adli.length, 1, JSON.stringify(O4.adli));
  assert.match(O4.adli[0], /^kayıttan basılan bölümde gizli değer: /);
  assert.deepEqual(O4.sabit, [], 'kapı yalnız kayıt bölgesini tarar (sayfanın sabit metni kamu metnidir)');
});

test('4 · kur_r /robots\'u yazmadan önce kayıt bölgesi kapısını çağırır', () => {
  const t = readFileSync(path.join(DEPO, k22Eski('tools/kur/kur_r.py')), 'utf8');
  const i = t.indexOf('_KL.kayit_bolge_sorunlari(doc, _AD_IGNE)'), j = t.indexOf('CIKTI.write_text(doc');
  assert.match(t, /_kd\(_KS\.bolum, KALICI, k, set\(KIM\), _AD_IGNE\)/, 'kalıcı bölüm ad iğneleriyle maskelenmiyor');
  assert.ok(i > 0 && j > i, 'kapı çağrısı yazımdan önce değil');
});

// ——— 5 · AD KURALI (#139 3. tur ✗ aşırı maske · 4. tur ✗ küçük harf · şef da92227b karar a): kırmızı ikili ————————————————————
// Ad MASKELENİR: çok kelimeli ad ifadesi harf ayırmadan (ek dahil) · tek ad kelimesi + ad komşusu ya da şirket eki. Sıradan kelime,
// etiket alıntısı ve bağlamsız küçük harfli İngilizce "sent" ASLA. 5. tur (şef): kayıttan türeyen metinde tek ad kelimesi büyük harf ·
// kesme · satış bağlamıyla da ad ("Sent'e teklif gitti" en baştaki sızıntı). Sabit metin (kayit=False: "Gmail Sent klasörü") kural dışı.
const PY5 = `
import json, sys
sys.path.insert(0, "tools/kur"); sys.path.insert(0, "tools/robot")
import kur_log, sayfa
ad = kur_log.ad_kumesi()
class M:
    def s(self, tr, en): return tr
MASKELENIR = ["Teklif Sent A.Ş. adına hazırlandı", "Sent Ltd. Şti. dosyası", "teklif sent demiryolu için", "Simge Tur için teklif",
              "simge tur'un teklifi", "sent demiryolu'na teklif gitti", "SENT DEMİRYOLU LOJİSTİK",
              "Sent'e teklif gitti", "sent'e teklif", "SENT A.Ş.", "Sent", "Sentin teklifi", "Sent’in dosyası", "lead sent", "sent offer",
              "dün sent'e uğrandı", "dosya sent’in elinde",   # yalnız kesme kolu (büyük harf yok, bağlam yok)
              "dün sent a.ş. arandı"]                          # yalnız şirket eki kolu
ASLA = ["yayımlanan sayfa", "her soruya cevap", "üst köşe simgesi", "H9 EN etiketi 'sent' → 'dispatched' oldu", "başka yerlerde anılma",
        "Soruya cevap", "Yayımlanan sayfa", "the email was sent yesterday", "was sent to the team"]
SABIT = ["Gmail Sent klasörü", "Sent items", "Logistics Operator Dashboard", "Simgesi değişti"]
def kart(metin):
    say = {}
    h = sayfa._alan_html(M(), {"metin": metin, "kaynak": {"belge": "gecmis", "satir": 1, "zaman": None}}, say, igneler=ad)
    return h, say.get("igne", 0)
out = {"yayim_ad": "yayim" in ad, "sent_ad": "sent" in ad, "sabit": {x: kur_log.ad_maske(x, ad, kayit=False) for x in SABIT},
       "sabit_kayitta": {x: kur_log.ad_maske(x, ad) for x in SABIT},
       "maskelenir": {x: kur_log.ad_maske(x, ad) for x in MASKELENIR}, "asla": {x: kur_log.ad_maske(x, ad) for x in ASLA},
       "kart_ad": kart("Teklif Sent A.Ş. adına hazırlandı"), "kart_ozet": kart("H9 EN etiketi 'sent' → 'dispatched' oldu"),
       "bolge_ozet": kur_log.kayit_bolge_sorunlari('<section class="bolum" id="kalici"><p>H9 EN etiketi \\'sent\\' → \\'dispatched\\'</p></section>', ad)}
print(json.dumps(out, ensure_ascii=False))
`;
const p5 = spawnSync('python3', ['-c', PY5], { cwd: DEPO, encoding: 'utf8', maxBuffer: 1 << 26 });
const O5 = p5.status === 0 ? JSON.parse(p5.stdout.trim().split('\n').pop()) : null;

test('5 · ad kümesi yalnız satış adları ("sent" içinde, görev kelimesi "yayim" dışında)', { skip: OLCUM_YOK }, (t) => {
  assert.equal(p5.status, 0, p5.stderr);
  if (!O.ad_var) return t.skip('aday işletme adının kayıt dizini bu diskte yok');
  assert.equal(O5.sent_ad, true);
  assert.equal(O5.yayim_ad, false);
});

test('5 · kırmızı ikili: ad (Sent\'e teklif · sent\'e teklif · SENT A.Ş. · Sent · Sentin · bağlam · sent demiryolu · Simge Tur · BÜYÜK İ) MASKELENİR', { skip: OLCUM_YOK }, (t) => {
  if (!O.ad_var) return t.skip('aday işletme adının kayıt dizini bu diskte yok');
  for (const [x, [m, n]] of Object.entries(O5.maskelenir)) assert.ok(n >= 1 && !/Sent|Simge/i.test(m.replace(/████/g, '')) && m.includes('████'), `${x} → ${m}`);
});

test('5 · kırmızı ikili: sıradan kelime · \'sent\' etiketi · bağlamsız küçük harfli İngilizce "sent" ASLA maskelenmez (sayaç 0)', { skip: OLCUM_YOK }, (t) => {
  if (!O.ad_var) return t.skip('aday işletme adının kayıt dizini bu diskte yok');
  for (const [x, [m, n]] of Object.entries(O5.asla)) assert.ok(n === 0 && m === x, `${x} → ${m} (${n})`);
  for (const [x, [m, n]] of Object.entries(O5.sabit)) assert.ok(n === 0 && m === x, `sabit metin kuralı (kayit=False): ${x} → ${m}`);
  // kayıttan türeyen metinde büyük harfli tek ad kelimesi ad sayılır (5. tur, güvenli taraf): kural kayıt/sabit ayrımını gerçekten yapıyor
  for (const [x, [, n]] of Object.entries(O5.sabit_kayitta)) assert.ok(n >= 1, `kayıt kuralı büyük harfi görmüyor: ${x}`);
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
                 "k": [{"baslik": "sent demiryolu'na teklif gitti"}, {"baslik": "üst köşe simgesi yayımlanan"}]}
maskeli = ornek(); n = kalici.ad_maskesi([maskeli], ad)
# M1: uret() maskeyi çağırmalı (fikstür: topla/roller/kapı yerine sabit; gerçek kayda dokunmaz)
def uret_fikstur():
    eski = (kalici.topla, kalici.roller, kalici.kapi)
    kalici.topla = lambda *a, **k: (ornek(), {"x": {"kosular": [{"baslik": "simge tur'un teklifi"}]}})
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
(d / "robots" / "satis" / "kosular.json").write_text(json.dumps({"k": [{"baslik": "sent demiryolu'na teklif"}]}, ensure_ascii=False), encoding="utf-8")
kosular = kur_log.yayin_dosya_sorunlari(d, ad)                                     # M6: kosular taranmazsa boş döner
(d / "robots" / "satis" / "kosular.json").write_text("{}", encoding="utf-8")
(d / "llms.txt").write_text("simge tur'un teklifi yazıldı.", encoding="utf-8")
llms = kur_log.yayin_dosya_sorunlari(d, ad)
print(json.dumps({"n": n, "maskeli": maskeli, "kalan_maskeli": sorted(kalici.ad_kalan([maskeli], ad)), "kalan_ham": len(kalici.ad_kalan([ornek()], ad)),
                  "uret": u, "temiz": temiz, "kosular": kosular, "llms": llms, "gercek": kur_log.yayin_dosya_sorunlari(pathlib.Path("."), ad)}, ensure_ascii=False))
`;
const p6 = spawnSync('python3', ['-c', PY6], { cwd: DEPO, encoding: 'utf8', maxBuffer: 1 << 26 });
const O6 = p6.status === 0 ? JSON.parse(p6.stdout.trim().split('\n').pop()) : null;

test('6 · kalici.py ad_maskesi: ad ████ + sayaç "musteri"; sıradan kelime bozulmaz; maskesiz örnekte ad kalır', { skip: OLCUM_YOK }, (t) => {
  assert.equal(p6.status, 0, p6.stderr);
  if (!O.ad_var) return t.skip('aday işletme adının kayıt dizini bu diskte yok');
  const s = JSON.stringify(O6.maskeli);
  assert.ok(!/sent/i.test(s) && s.includes('████ A.Ş.') && s.includes('üst köşe simgesi yayımlanan'), s);
  assert.equal(O6.n, 3);
  assert.ok(O6.maskeli.robotlar[0].ne_olctu.gizli === 1 && O6.maskeli.robotlar[0].ne_olctu.gizli_sebep.musteri === 1, s);
  assert.deepEqual(O6.kalan_maskeli, []);
  assert.ok(O6.kalan_ham >= 2, 'maskesiz örnekte ad bulunmadı: kapı kör');
});

test('6 · M1 kırmızısı: uret() maskeyi uygular (fikstür; maske atlanırsa ad kalır ya da KaliciDurdu)', { skip: OLCUM_YOK }, (t) => {
  if (!O.ad_var) return t.skip('aday işletme adının kayıt dizini bu diskte yok');
  assert.ok(Array.isArray(O6.uret), `uret durdu: ${O6.uret}`);
  const s = JSON.stringify(O6.uret);
  assert.ok(!/sent|simge tur/i.test(s) && (s.match(/████/g) || []).length === 5 && s.includes('üst köşe simgesi'), s);
});

test('6 · M6 kırmızısı: yayımlanan kosular.json\'a küçük harfli ad girerse kapı DURUR; maskeli kalici + sıradan llms.txt geçer; llms.txt ekli ad', { skip: OLCUM_YOK }, (t) => {
  if (!O.ad_var) return t.skip('aday işletme adının kayıt dizini bu diskte yok');
  assert.deepEqual(O6.temiz, []);
  assert.ok(O6.kosular.length === 1 && O6.kosular[0].startsWith('robots/satis/kosular.json: gizli değer '), JSON.stringify(O6.kosular));
  assert.ok(O6.llms.length === 1 && O6.llms[0].startsWith('llms.txt: gizli değer '), JSON.stringify(O6.llms));
});

test('6 · basılmış depoda yayımlanan JSON/TXT\'de ad 0 (kalici · pano · kosular · llms.txt)', { skip: OLCUM_YOK }, (t) => {
  if (!O.ad_var) return t.skip('aday işletme adının kayıt dizini bu diskte yok');
  assert.deepEqual(O6.gercek, []);
});

test('6 · çağrı yerleri: kur_r (JSON, yazımdan önce) · kur_cevap (llms.txt, yazımdan önce) · kalici.py basım yolu', () => {
  const r = readFileSync(path.join(DEPO, k22Eski('tools/kur/kur_r.py')), 'utf8'), k = readFileSync(path.join(DEPO, k22Eski('tools/robot/kalici.py')), 'utf8');
  const c = readFileSync(path.join(DEPO, k22Eski('tools/kur/kur_cevap.py')), 'utf8');
  assert.ok(r.indexOf('_KL.yayin_dosya_sorunlari(') > 0 && r.indexOf('_KL.yayin_dosya_sorunlari(') < r.indexOf('CIKTI.write_text(doc'));
  assert.ok(c.indexOf('_KL.ad_metin_sorunlari(llms)') > 0 && c.indexOf('_KL.ad_metin_sorunlari(llms)') < c.indexOf('# hepsi kapılardan geçti: yazım en sonda'));
  assert.match(k, /kalici, kd = uret\(igneler=ad_igneleri\(\)\)/);
});

// ——— 7 · 4. tur (denetçi ✗ küçük harf · şef da92227b karar a): küçük harfli ad · yanlış isabet 0 · M7 · M10b · günlük başlığı ——————
// Hedef: satış kaydının çok kelimeli ad ifadelerinin küçük harfli yazımı N/N yakalanır; gerçek yayın alanı (kalici.topla) · llms.txt ·
// asla örnekleri 0 isabet. M7 (kelime başı → alt dize) sentetik kelime ortası çiftiyle; M10b (llms kapısı sökülür) kur_cevap'ın
// gerçek basımıyla (geçici dizin; depoya yazılmaz). Günlük sayfası koşu başlıkları da aynı AD KURALIYLA (8/8 sıradan kelime geri).
const PY7 = `
import json, sys, pathlib, tempfile, shutil, io, contextlib
sys.path.insert(0, "tools/kur"); sys.path.insert(0, "tools/robot")
import kur_log, kalici, sayfa
ad = kur_log.ad_kumesi()
ifade = sorted(" ".join(f) for f in ad.ifade)
def yakalar(metin, n): return len(kur_log.ad_araliklari(metin, ad)) >= n
kucuk = [f for f in ifade if yakalar("bugün %s için teklif hazırlandı" % f, len(f.split()))]
ekli = [f for f in ifade if yakalar("%s'a teklif gitti" % f, len(f.split()))]
buyuk = [f for f in ifade if yakalar("%s İÇİN" % f.replace("i", "İ").upper(), len(f.split()))]
# yayımlanmış kopya (robots/kalici.json + robots/<rol>/kosular.json, kalici.yaz): canlı kalici.topla() başka oturumların o an yazdığı
# fiş/kadro/döküm dosyalarını okuyordu → 19 Eki "gerçek 1053 alanda isabet 1" bir koşuda kırmızı, sonrakinde yeşil (oynak, PR dışı)
k = json.loads(pathlib.Path("robots/kalici.json").read_text(encoding="utf-8"))
kd = {p.parent.name: json.loads(p.read_text(encoding="utf-8")) for p in sorted(pathlib.Path("robots").glob("*/kosular.json"))}
alan = [v for b in [k] + list(kd.values()) for y, v in kalici._dolas(b) if y and y[-1] in kalici.YAYIN_ALAN and isinstance(v, str)]
gercek = sum(len(kur_log.ad_araliklari(v, ad)) for v in alan)
llms = len(kur_log.ad_araliklari(pathlib.Path("llms.txt").read_text(encoding="utf-8"), ad))
a, b = sorted(ad)[:2]
M7 = ["Qx%s Qx%s geçti" % (a, b), "qx%s A.Ş. dosyası" % a, "Zz%s-zz%s" % (a, b)]       # ad kelimesi kelime ORTASINDA, ad komşusu / şirket eki yanında
ASLA = ["her soruya cevap", "Soruya cevap", "Yayımlanan sayfa", "üst köşe simgesi", "the email was sent yesterday",
        "H9 EN etiketi 'sent' → 'dispatched' oldu"]
SABIT = ["Gmail Sent klasörü", "Sent items", "Logistics Operator Dashboard", "Simgesi değişti"]
asla = {x: len(kur_log.ad_araliklari(x, ad)) for x in ASLA + M7}
asla.update({"sabit: " + x: len(kur_log.ad_araliklari(x, ad, kayit=False)) for x in SABIT})
# M10b (KA22 · DKS §V V1): llms.txt'nin tek üreticisi site_harita (kur_cevap emekli). Elle eklenmiş küçük harfli ad satırı --uygula'da
# DURUR, hiçbir dosya yazılmaz: okuma llms.txt için bellekteki kopyayı verir, yazma yalnız kaydedilir (depoya yazma 0).
import site_harita
f2 = next(f for f in ifade if len(f.split()) == 2)
lt = pathlib.Path("llms.txt"); once = lt.read_bytes()
llms_ad = lt.read_text(encoding="utf-8").rstrip("\\n") + "\\n- %s'a teklif hazırlandı\\n" % f2
yazilan = []
_rt, _wt = pathlib.Path.read_text, pathlib.Path.write_text
def _oku(self, *a, **k):
    return llms_ad if self.name == "llms.txt" and self.resolve().parent == site_harita.KOK.resolve() else _rt(self, *a, **k)
def _yaz(self, *a, **k):
    yazilan.append(str(self)); return 0
pathlib.Path.read_text, pathlib.Path.write_text = _oku, _yaz
_argv = sys.argv; sys.argv = ["site_harita.py", "--uygula"]
try:
    o = io.StringIO()
    with contextlib.redirect_stdout(o):
        kod = site_harita.main()
finally:
    pathlib.Path.read_text, pathlib.Path.write_text = _rt, _wt; sys.argv = _argv
cevap = o.getvalue() if kod else "durmadı"
class M:
    en = {}
    def s(self, tr, en): return tr
# günlük sayfası kapısı (_metin_kapisi): kalıcı koşu bölgesinde AD KURALI + çok parçalı düz iğne; tek kelime iğne bölgede sıradan kelime
gz = kur_log.OKU["satis"]()["gizli"]
duz = next(g for g in sorted(map(str, gz)) if not isinstance(g, kur_log.KelimeIgne) and len(kur_log.katla(g).split()) > 1
           and not kur_log.ad_araliklari(g, ad))
def kapi(metin):
    doc = '<main class="sayfa"><section class="bolum" id="kalici-kosular"><p>%s</p></section></main>' % metin
    try:
        return kur_log._metin_kapisi("satis", doc, M(), gz) and "geçti"
    except kur_log.LogDurdu as e:
        return "durdu: " + ("ad" if "gizli değer" in str(e) and "dizin/slug" not in str(e) else "düz" if "dizin/slug/dal/sha)" in str(e) else str(e)[:40])
bolge = {"sirada": kapi("önizleme Üretim Lead taraması"), "ad": kapi("Sent A.Ş. teklifi gitti"), "ad_ifade": kapi("%s'a teklif gitti" % next(f for f in ifade if len(f.split()) == 2)),
         "duz": kapi("kayıt %s bitti" % duz)}
def kosu(baslik):
    say = {}
    x = {"no": 1, "baslik": baslik, "durum": "bitti", "kanit": {"sonuc": True, "dokum": False}, "kaynak": {"defter": 0},
         "tarih": "2026-10-05T03:00:00+03:00"}
    h = sayfa.kosu_html(M(), x, say, ad)
    return h.split("<summary>", 1)[1].split("</summary>", 1)[0], say.get("igne", 0)
print(json.dumps({"n": len(ifade), "kucuk": len(kucuk), "ekli": len(ekli), "buyuk": len(buyuk), "alan": len(alan), "gercek": gercek,
                  "llms": llms, "asla": asla, "cevap": cevap, "llms_ayni": lt.read_bytes() == once,
                  "yazilan": len(yazilan), "bolge": bolge,
                  "kosu_sirada": kosu("önizleme Üretim Lead lead taraması"), "kosu_ad": kosu("%s'a teklif gitti" % f2)}, ensure_ascii=False))
`;
const p7 = spawnSync('python3', ['-c', PY7], { cwd: DEPO, encoding: 'utf8', maxBuffer: 1 << 26 });
const O7 = p7.status === 0 ? JSON.parse(p7.stdout.trim().split('\n').pop()) : null;

test('7 · küçük harfli ad: satış kaydının çok kelimeli ad ifadeleri N/N yakalanır (küçük · ekli · BÜYÜK İ)', { skip: OLCUM_YOK }, (t) => {
  assert.equal(p7.status, 0, p7.stderr);
  if (!O.ad_var) return t.skip('aday işletme adının kayıt dizini bu diskte yok');
  assert.ok(O7.n > 0, 'ad ifadesi 0: ölçüm boş');
  assert.equal(O7.kucuk, O7.n, `küçük harfli ${O7.kucuk}/${O7.n}`);
  assert.equal(O7.ekli, O7.n, `ekli ${O7.ekli}/${O7.n}`);
  assert.equal(O7.buyuk, O7.n, `BÜYÜK ${O7.buyuk}/${O7.n}`);
});

test('7 · yanlış isabet 0: gerçek yayın alanları (yayımlanmış robots/kalici.json + kosular.json) · llms.txt · asla örnekleri · M7 kelime ortası çiftleri', { skip: OLCUM_YOK }, (t) => {
  if (!O.ad_var) return t.skip('aday işletme adının kayıt dizini bu diskte yok');
  assert.ok(O7.alan > 0, 'gerçek alan 0: ölçüm boş');
  // gerçek veride bugün ad geçmiyor; yeni bir isabet çıkarsa elle sınıflanır (ad mı, sıradan kelime mi) ve bu satır güncellenir
  assert.equal(O7.gercek, 0, `gerçek ${O7.alan} alanda isabet ${O7.gercek}`);
  assert.equal(O7.llms, 0);
  for (const [x, n] of Object.entries(O7.asla)) assert.equal(n, 0, `asla örneği maskelendi (${n}): ${x.replace(/[a-zçğıöşü]{4,}/gi, (w) => w[0] + '…')}`);
});

test('7 · M10b kırmızısı: site_harita (eski kur_cevap) llms.txt\'ye elle eklenmiş küçük harfli adla DURUR, llms.txt değişmez, sayfa yazılmaz', { skip: OLCUM_YOK }, (t) => {
  if (!O.ad_var) return t.skip('aday işletme adının kayıt dizini bu diskte yok');
  assert.ok(O7.cevap.includes('llms.txt: gizli değer'), `site_harita: ${O7.cevap}`);
  assert.equal(O7.llms_ayni, true);
  assert.equal(O7.yazilan, 0, 'kapı yazımdan önce değil');
});

test('7 · günlük sayfası kapısı, kalıcı koşu bölgesi: sıradan kelime geçer · küçük harfli ad DURUR · çok parçalı düz iğne DURUR', { skip: OLCUM_YOK }, (t) => {
  if (!O.ad_var) return t.skip('aday işletme adının kayıt dizini bu diskte yok');
  assert.deepEqual(O7.bolge, { sirada: 'geçti', ad: 'durdu: ad', ad_ifade: 'durdu: düz', duz: 'durdu: düz' });   // ad ifadesi aynı zamanda slug parçası (düz iğne)
});

test('7 · günlük sayfası koşu başlığı: sıradan kelime ("önizleme" · "Üretim" · "Lead") kalır, küçük harfli ad ████', { skip: OLCUM_YOK }, (t) => {
  if (!O.ad_var) return t.skip('aday işletme adının kayıt dizini bu diskte yok');
  const [h1, n1] = O7.kosu_sirada, [h2, n2] = O7.kosu_ad;
  assert.ok(n1 === 0 && h1.includes('önizleme Üretim Lead lead') && !h1.includes('████'), h1);
  assert.ok(n2 === 2 && (h2.match(/████/g) || []).length === 2, h2);
  const k = readFileSync(path.join(DEPO, k22Eski('tools/kur/kur_log.py')), 'utf8'), s = readFileSync(path.join(DEPO, k22Eski('tools/robot/sayfa.py')), 'utf8');
  assert.match(k, /KS\.log_bolumu\(m, KS\.kosular\(v\["depo"\], ad\), rob, ad_kumesi\(\), gomulu=True\)/, 'günlük bölümü ad kümesiyle basılmıyor');
  const kh = s.slice(s.indexOf('def kosu_html('), s.indexOf('def log_bolumu('));
  assert.ok(kh.includes('kur_log.ad_maske(baslik, igneler, GIZLI)') && !kh.includes('igne_maske('), 'kosu_html alt dize maskesi');
});
