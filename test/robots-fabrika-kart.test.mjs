// Fabrika robot kartları (tools/robot/fabrika_kart.py · DKS §DM · m1 b1 C1 (b)): tek envanterden üç görünüş.
//
// 24 Eki 2026 GÜNCELLEME · kullanıcı sözü: "Robots sayfasını SM MONEY IN ve AA MONEY IN fabrika artifactleri gibi istiyorum robot
// showcase açısından" · "özelimizi söyleme sunarken · Recla ne tür işler yapıyor onları merak ediyor ziyaretçiler ona göre sun".
// Canlı /robots artık ziyaretçi vitrini (main.rv): iç kimlik (R001/A011), durum etiketi (YARIM/YOK/VAR) ve iç kart bölümü yok.
// 18 kartlık iç kimlikli bölüm yalnız KA22 eski sayfada (_arsiv/old/robots.html) kilitli kalır; /robots için vitrin kuralı kilitlenir
// (vitrinSorun · kırmızı örnekleriyle).
//
// Neden: 19 Eki ölçümünde m1 b1'in 18 iç robotu /robots kartında 0/18 (robots/kalici.json yalnız 18 kadro rolü), /sahne/fabrika
// hat.json 18/18, /app app-hizmet.json 15/18 çıktı. §DM1: kart yüzeyi /robots; /sahne/fabrika ve /app aynı envanterin görünüşleri,
// tek envanterden basılır. Bu sınama yayımlanan dosyaları ölçer; kırmızı örnek: kart eksik ya da tek kaynak dışı ad → kırmızı.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const oku = (y) => readFileSync(path.join(KOK, y), 'utf8');
// TEK PLAN :53 m1 b1 satırı (fabrika_kart.M1_B1 ile aynı olmalı)
const M1_B1 = 'R001 R002 R004 A002 A004 A011 A014 A016 A017 A018 A021 A022 A023 A024 A027 A029 A030 A031'.split(' ');

function hat() {
  const h = JSON.parse(oku('assets/sahne-fabrika/hat.json'));
  const i = Object.fromEntries(h.alanlar.map((a, n) => [a, n]));
  return Object.fromEntries(h.kalem.map((k) => [k[i.id], { ad: k[i.ad], durum: h.durumlar[k[i.durum]] }]));
}

// kalici.json "fabrika" alt ağacını ölçer; sorun listesi döner (boş = yeşil)
function kaliciSorun(k, H) {
  const s = [];
  const f = k.fabrika;
  if (!f) return ['fabrika alt ağacı yok'];
  const ids = f.robotlar.map((r) => r.kimlik);
  if (JSON.stringify(ids) !== JSON.stringify(M1_B1)) s.push(`kart kümesi plan listesi değil: ${ids.length}/18`);
  for (const r of f.robotlar) {
    if (!H[r.kimlik]) s.push(`${r.kimlik} hat.json'da yok`);
    else if (r.ad !== H[r.kimlik].ad || r.durum !== H[r.kimlik].durum) s.push(`${r.kimlik} ad/durum hat.json'dan değil`);
  }
  if (f.robot_sayisi !== f.robotlar.length) s.push('robot_sayisi karttan değil');
  return s;
}

// sayfadaki fabrika bölümünü ölçer (artifact kart bileşeni · kart verisi bölüm içi JSON'da; fiş 0943 · KİKS §DN)
function sayfaSorun(doc) {
  const b = doc.match(/<section class="bolum fk" id="fabrika-robotlar"[\s\S]*?<\/section><!--\/fabrika-robotlar-->/g) || [];
  if (b.length !== 1) return [`fabrika bölümü ${b.length} kez`];
  const v = b[0].match(/<script id="fabrika-veri" type="application\/json">([\s\S]*?)<\/script>/);
  if (!v) return ['bölümde kart verisi yok'];
  const ids = JSON.parse(v[1].replaceAll('<\\/', '</')).robotlar.map((r) => r.id);
  return JSON.stringify(ids) === JSON.stringify(M1_B1) ? [] : [`sayfada kart ${ids.length}/18`];
}

test('fabrika_kart --sina: kırmızı örnekler durur, gerçek veri geçer', () => {
  const r = spawnSync('python3', ['tools/robot/fabrika_kart.py', '--sina'], { cwd: KOK, encoding: 'utf8', timeout: 120000 });
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stderr, /GEÇTİ/);
});

test('fabrika_kart: basılı dosyalar araçla aynı (elle düzenleme 0, yeniden koşu değişiklik 0)', () => {
  const r = spawnSync('python3', ['tools/robot/fabrika_kart.py', '--kuru'], { cwd: KOK, encoding: 'utf8', timeout: 120000 });
  assert.equal(r.status, 0, r.stderr);
  assert.equal((r.stdout.match(/değişiklik yok/g) || []).length, 3, r.stdout);   // kalici.json · app-hizmet.json · eski sayfa (24 Eki: /robots vitrin)
});

test('/robots kalici.json: m1 b1 18 robotun kartı, ad ve durum tek kaynaktan (hat.json)', () => {
  assert.deepEqual(kaliciSorun(JSON.parse(oku('robots/kalici.json')), hat()), []);
});

test('kırmızı: kart eksik ya da elle ad → sınama yakalar', () => {
  const k = JSON.parse(oku('robots/kalici.json'));
  const H = hat();
  const eksik = { ...k, fabrika: { ...k.fabrika, robotlar: k.fabrika.robotlar.slice(1) } };
  assert.notDeepEqual(kaliciSorun(eksik, H), []);
  const elle = { ...k, fabrika: { ...k.fabrika, robotlar: [{ ...k.fabrika.robotlar[0], ad: 'Elle yazılmış ad' }, ...k.fabrika.robotlar.slice(1)] } };
  assert.notDeepEqual(kaliciSorun(elle, H), []);
  const sayfa = oku('_arsiv/old/robots.html').replace('{"id":"R004"', '{"id":"R999"');
  assert.notDeepEqual(sayfaSorun(sayfa), []);
});

test('KA22 eski sayfa: fabrika bölümünde 18 kart, plan sırasıyla', () => {
  assert.deepEqual(sayfaSorun(oku('_arsiv/old/robots.html')), []);
});

// 24 Eki vitrin kuralı: /robots ziyaretçi yüzü. Görünür metin = gövdenin betik/stil/yorum dışı metni + vitrin betiğinin çizdiği metin
// (yalnız VAR işlerin adı · huni adımı · kartın "İş"/"Verdiği" alanı, "kamuya yazılmaz" süzülür).
const IC = /\b[RA]\d{3}\b|\b(?:YARIM|YOK|VAR)\b/;
function vitrinSorun(doc, H, K) {
  const s = [];
  if (!/<main class="[^"]*\brv\b[^"]*" id="m-ana">/.test(doc)) s.push('vitrin gövdesi (main.rv) yok');
  for (const id of ['rv-adimlar', 'rv-isler', 'rv-cekmece']) if (!doc.includes(`id="${id}"`)) s.push(`#${id} yok`);
  if (/id="fabrika-robotlar"|id="fabrika-veri"/.test(doc)) s.push('iç kimlikli kart bölümü vitrinde');
  if (!doc.includes('<script src="/assets/sahne/kalem-portresi.js"></script>') || !/el\("canvas", "rv-portre"\)/.test(doc)) s.push('kartta kalem portresi yok');
  if (!/function bugun\(r\) \{ return H\.durumlar\[k\(r, "durum"\)\] === "VAR"; \}/.test(doc)) s.push('vitrin yalnız VAR işleri süzmüyor');
  const sira = doc.match(/var SIRA = (\[[^\]]*\]);/);
  if (!sira) s.push('huni adımları yok');
  else for (const h of new Set(H.kalem.map((r) => H.huniler[r[H.ix.huni]]))) if (!JSON.parse(sira[1]).includes(h)) s.push(`huni adımı eksik: ${h}`);
  const govde = doc.slice(doc.indexOf('<body')).replace(/<script[\s\S]*?<\/script>/g, ' ').replace(/<style[\s\S]*?<\/style>/g, ' ')
    .replace(/<!--[\s\S]*?-->/g, ' ').replace(/<[^>]+>/g, ' ');
  const m = govde.match(IC);
  if (m) s.push(`görünür metinde iç bilgi: ${m[0]}`);
  for (const r of H.kalem.filter((r) => H.durumlar[r[H.ix.durum]] === 'VAR')) {
    const k = K[r[H.ix.id]] || {};
    const yuz = [r[H.ix.ad], H.huniler[r[H.ix.huni]], ...[k.is, k.verir].filter((x) => x && !/kamuya yazılmaz/.test(x))].join(' ');
    const y = yuz.match(IC);
    if (y) s.push(`çizilen metinde iç bilgi: ${y[0]}`);
  }
  return s;
}
function vitrinVeri() {
  const H = JSON.parse(oku('assets/sahne-fabrika/hat.json'));
  H.ix = Object.fromEntries(H.alanlar.map((a, n) => [a, n]));
  const K = Object.fromEntries(JSON.parse(oku('assets/sahne-fabrika/fabrika-kart.json')).robotlar.map((r) => [r.id, r]));
  return [H, K];
}

test('/robots vitrin (24 Eki): main.rv · huni adımları · yalnız VAR işler · görünür metinde R/A kimliği 0 · YARIM/YOK/VAR etiketi 0 · iç kart bölümü 0', () => {
  const [H, K] = vitrinVeri();
  assert.deepEqual(vitrinSorun(oku('robots/index.html'), H, K), []);
});

test('kalem portresi (feyz Autoglyphs): çizim yazısız (fillText/strokeText 0), hareketsiz (requestAnimationFrame 0), kimlik tohumu hat.json tohumundan', () => {
  const js = oku('assets/sahne/kalem-portresi.js');
  assert.doesNotMatch(js, /fillText|strokeText|requestAnimationFrame|setInterval/);
  assert.match(js, /h32\(String\(A\.id\), H\.tohum\)/);
  assert.match(js, /window\.kzKalemPortre = \{ hazirla: hazirla, ciz: ciz \}/);
});

test('kırmızı: vitrine kimlik, durum etiketi, iç kart bölümü girerse ya da VAR süzgeci kalkarsa vitrin kuralı durur', () => {
  const [H, K] = vitrinVeri();
  const d = oku('robots/index.html');
  const h1 = '<span data-i18n="k1">Recla’yı Recla’nın probotları inşa ediyor.</span>';
  assert.ok(d.includes(h1));
  assert.notDeepEqual(vitrinSorun(d.replace(h1, h1 + ' R001'), H, K), []);
  assert.notDeepEqual(vitrinSorun(d.replace(h1, h1 + ' YARIM'), H, K), []);
  assert.notDeepEqual(vitrinSorun(d.replace('<div id="rv-isler"></div>', '<div id="rv-isler"></div><section class="bolum fk" id="fabrika-robotlar"></section>'), H, K), []);
  assert.notDeepEqual(vitrinSorun(d.replace('=== "VAR"; }', '!== "x"; }'), H, K), []);
  assert.notDeepEqual(vitrinSorun(d.replace('"Randevu", ', ''), H, K), []);
  assert.notDeepEqual(vitrinSorun(d.replace('<script src="/assets/sahne/kalem-portresi.js"></script>', ''), H, K), []);
  const H2 = { ...H, kalem: H.kalem.map((r, i) => (i === H.kalem.findIndex((x) => H.durumlar[x[H.ix.durum]] === 'VAR') ? Object.assign([...r], { [H.ix.ad]: 'Kart A011' }) : r)) };
  assert.notDeepEqual(vitrinSorun(d, H2, K), []);
});

test('/app app-hizmet.json: 18 robotun hepsinde kart; hat.json\'dan basılanın adı hat.json\'la aynı', () => {
  const rk = JSON.parse(oku('assets/app-hizmet.json')).robot_kartlari;
  const H = hat();
  for (const id of M1_B1) {
    assert.ok(rk[id], `${id} /app kartı yok`);
    if (rk[id].fabrika_kaynak === 'hat') assert.equal(rk[id].ad, H[id].ad, id);
  }
});

test('kamu kart süzgeci (KİKS §DN): kırmızı örnekler RET (yüzde kimlik · alıntı · fiyat · log yolu · araç · marka …), yayımlanan 18 kart GEÇER', () => {
  const r = spawnSync('python3', ['tools/robot/kamu_kart.py', '--sina'], { cwd: KOK, encoding: 'utf8', timeout: 120000 });
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stderr, /GEÇTİ · kırmızı 22 · gerçek kart 18/);   // 16 §DN + 6 §EA kart adı
});

// KİKS §EA (kuyruk #72): kart ADI için sözcük listesi değil içerik yasağı. "Ödeme · fiyat · ücret" bir işin adıysa GEÇER; fiyat
// sayısı/yapısı (§BV1c), Recla teklifinde "ücretsiz" ve kaynağı alıcı olmayan "müşteri" RET. Kırmızı örnekler EA4'ten birebir.
test('§EA kart adı: "aylık 5.000 $" · Recla teklifi "ücretsiz" · client→"müşteri" RET; "Ödemeyi görüşmede alır" GEÇER', () => {
  const py = `
import sys, json; sys.path.insert(0, "tools/robot")
import kamu_kart as K
t = json.load(open(K.VERI, encoding="utf-8"))["robotlar"][0]
def ret(**d):
    try:
        K.kamu_kapi(dict(t, **d)); return False
    except K.KamuRet:
        return True
print(json.dumps({"aylik": ret(ad="aylık 5.000 $"), "bv1c": ret(ad="Paketi $/ay satar"), "odeme": ret(ad="Ödemeyi görüşmede alır"), "ucretsiz": ret(ad="Ücretsiz teşhis sunar"),
  "katman": ret(ad="Aracın ücretsiz katmanını kullanır"), "client": ret(ad="İlk müşteriyi bulur", musteri_kaynak="iş ortağı"),
  "alici": ret(ad="Hedef müşteriyi tanımlar", musteri_kaynak="alıcı"), "ad_yeni": K.kamu_ad("Sohbetle bedava örnek site çıkarır")[0]}, ensure_ascii=False))
`;
  const r = spawnSync('python3', ['-c', py], { cwd: KOK, encoding: 'utf8', timeout: 120000 });
  assert.equal(r.status, 0, r.stderr);
  assert.deepEqual(JSON.parse(r.stdout), { aylik: true, bv1c: true, odeme: false, ucretsiz: true, katman: false, client: true, alici: false,
    ad_yeni: 'Sohbetle örnek site çıkarır' });
});

test('artifact kart bileşeni: 14 JS birimi bölümde birebir · panel sınıfı kart-cekmece (K2) · kalkan · CSP dışı bağ 0 · Para/Kaynak izi bloğu 0', () => {
  const js = oku('tools/robot/fabrika_bilesen.js').split('\n').filter((l) => !l.startsWith('//')).join('\n');
  for (const f of ['el', 'dolu', 'paraVar', 'sirasiz', 'reclaD', 'esD', 'eslesir', 'istasyon', 'sec', 'cizHat', 'alan', 'cizCekmece']) {
    assert.match(js, new RegExp(`(^|\\n)  function ${f}\\(`), f);
  }
  assert.ok(!/Para · MONEY IN|Kaynak izi · /.test(js), 'kamuya çıkmayan blok bileşende (§DN DN4 · DN1)');
  for (const y of ['_arsiv/old/robots.html']) {   // 24 Eki: /robots vitrin, bileşen yalnız eski sayfada
    const d = oku(y);
    assert.ok(d.includes(js), `${y}: bileşen birimleri birebir değil`);
    const bolum = d.match(/<section class="bolum fk" id="fabrika-robotlar"[\s\S]*?<\/section><!--\/fabrika-robotlar-->/)[0];
    const bas = d.slice(0, d.indexOf('</head>'));
    assert.match(bas, /<style id="fabrika-robotlar-stil">[\s\S]*#fabrika-robotlar :where\(ul\)\{list-style:disc\}/, `${y}: bileşen stili + kalkan sayfa başında değil`);
    assert.ok(!/<style/.test(bolum), `${y}: bölüm içinde <style> (kapılar stil metnini görünür sayar)`);
    assert.match(bolum, /<aside class="kart-cekmece" id="cekmece"/, `${y}: panel sınıfı`);
    assert.ok(!/\.cekmece[{ ,:]|class="cekmece"/.test(bolum), `${y}: /app gezgin sınıfı bölümde`);
    assert.ok(!/fonts\.googleapis/.test(bolum), `${y}: CSP dışı yazı tipi bağı`);
  }
});

test('yazı tipi depoda: her @font-face dosyası var · dış yazı tipi adresi 0 · OFL yanında · Türkçe harfler kapsamda · toplam ≤ 400 KB · öbür sayfalar bu aileleri adlamaz', () => {
  const TR = 'İıŞşĞğÜüÖöÇç'.split('').map((c) => c.codePointAt(0));
  const aralik = (u) => u.split(',').map((p) => p.trim().replace(/^U\+/, '').split('-').map((h) => parseInt(h, 16))).map(([a, b]) => [a, b ?? a]);
  for (const y of ['_arsiv/old/robots.html']) {   // 24 Eki: /robots vitrin, bileşen stili yalnız eski sayfada
    const stil = oku(y).match(/<style id="fabrika-robotlar-stil">([\s\S]*?)<\/style>/)[1];
    assert.ok(!/https?:\/\/|fonts\.(googleapis|gstatic)/.test(stil), `${y}: bileşen stilinde dış adres`);
    const yuz = [...stil.matchAll(/@font-face\{([^}]*)\}/g)].map((m) => m[1]);
    const aile = {};
    for (const f of yuz) {
      const ad = f.match(/font-family:"([^"]+)"/)[1] + ' ' + f.match(/font-weight:(\d+)/)[1];
      const url = f.match(/src:url\((\/assets\/font\/[^)]+\.woff2)\)/);
      assert.ok(url, `${y}: ${ad} yerel woff2 değil`);
      assert.ok(statSync(path.join(KOK, url[1])).size > 1000, `${y}: ${url[1]} yok`);
      assert.match(f, /font-display:swap/, `${y}: ${ad} font-display`);
      const u = f.match(/unicode-range:([^;]+)/);
      (aile[ad] ||= []).push(...(u ? aralik(u[1]) : [[0, 0x10ffff]]));
    }
    assert.deepEqual(Object.keys(aile).sort(), ['Archivo 700', 'IBM Plex Mono 400', 'IBM Plex Sans 400', 'IBM Plex Sans 600'], `${y}: yüz kümesi`);
    for (const [ad, r] of Object.entries(aile)) {
      for (const c of TR) assert.ok(r.some(([a, b]) => c >= a && c <= b), `${y}: ${ad} ${String.fromCodePoint(c)} kapsamda değil`);
    }
  }
  let toplam = 0;
  for (const a of readdirSync(path.join(KOK, 'assets/font'))) {
    const d = path.join(KOK, 'assets/font', a);
    assert.match(readFileSync(path.join(d, 'OFL.txt'), 'utf8'), /SIL Open Font License, Version 1\.1/, `${a}: OFL.txt`);
    for (const f of readdirSync(d)) if (f.endsWith('.woff2')) toplam += statSync(path.join(d, f)).size;
  }
  assert.ok(toplam > 0 && toplam <= 400 * 1024, `woff2 toplamı ${toplam} bayt`);
  for (const y of ['index.html', 'robots/index.html', 'app/index.html', 'hakkimizda/index.html', 'kaynak-izi/index.html']) {
    assert.ok(!/IBM Plex|"Archivo"|\/assets\/font\//.test(oku(y)), `${y}: bileşen yazı tipi site geneline sızdı`);
  }
});

test('kart verisi kamuya açık: kaynak izi 0 · para yapısı 0 · log yolu 0 (KİKS §DN DN1 · DN4 · DN5)', () => {
  const k = JSON.parse(oku('assets/sahne-fabrika/fabrika-kart.json'));
  for (const r of k.robotlar) {
    assert.deepEqual(r.kaynak, [], r.id);
    for (const v of Object.values(r.para || {})) assert.ok(['', 'kamuya yazılmaz'].includes(v), r.id);
    assert.ok(!/\/|\.md|\.py|\.csv/.test(r.recla.log || ''), r.id);
  }
});

test('kırmızı: bölümde bileşen birimi değişirse ya da kart araç adı taşırsa fabrika_kart kapısı durur', () => {
  const r = spawnSync('python3', ['tools/robot/fabrika_kart.py', '--sina'], { cwd: KOK, encoding: 'utf8', timeout: 120000 });
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stderr, /GEÇTİ/);
});

test('bileşen kaynağı Bilinc sablon.html ile aynı; cizCekmece = artifact eksi iki kamu bloğu (Bilinc bu makinede yoksa atlanır)', (t) => {
  const S = '/Users/thereader/Documents/$/Bilinc/motor-ders/fabrika/sablon.html';
  let sab;
  try { sab = readFileSync(S, 'utf8'); } catch { t.skip('Bilinc yok'); return; }
  const css = sab.match(/<style>([\s\S]*?)<\/style>/)[1];
  assert.ok(oku('tools/robot/fabrika_bilesen.css').endsWith(css), 'CSS sablon.html ile birebir değil');
  const js = oku('tools/robot/fabrika_bilesen.js');
  const birim = (f) => sab.match(new RegExp(`  function ${f}\\([\\s\\S]*?\\n(?=  function)`))[0].trimEnd();
  for (const f of ['istasyon', 'alan', 'sec', 'cizHat']) assert.ok(js.includes(birim(f)), `${f} sablon.html ile birebir değil`);
  const cc = birim('cizCekmece').split('\n');
  const a1 = cc.findIndex((l) => l.includes('var pa=el("div","alan")')), b1 = cc.findIndex((l) => l.includes('c.appendChild(pa);'));
  const a2 = cc.findIndex((l) => l.includes('var k=el("div","alan")')), b2 = cc.findIndex((l) => l.trim() === 'c.appendChild(k);');
  const kamu = [...cc.slice(0, a1), ...cc.slice(b1 + 1, a2), ...cc.slice(b2 + 1)].join('\n');
  assert.ok(a1 > 0 && b1 > a1 && a2 > b1 && b2 > a2 && js.includes(kamu), 'cizCekmece artifact eksi Para tablosu ve Kaynak izi değil');
});
