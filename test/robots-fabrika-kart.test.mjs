// Fabrika robot kartları (tools/robot/fabrika_kart.py · DKS §DM · m1 b1 C1 (b)): tek envanterden üç görünüş.
//
// Neden: 19 Eki ölçümünde m1 b1'in 18 iç robotu /robots kartında 0/18 (robots/kalici.json yalnız 18 kadro rolü), /sahne/fabrika
// hat.json 18/18, /app app-hizmet.json 15/18 çıktı. §DM1: kart yüzeyi /robots; /sahne/fabrika ve /app aynı envanterin görünüşleri,
// tek envanterden basılır. Bu sınama yayımlanan dosyaları ölçer; kırmızı örnek: kart eksik ya da tek kaynak dışı ad → kırmızı.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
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

// sayfadaki fabrika bölümünü ölçer
function sayfaSorun(doc) {
  const b = doc.match(/<section class="bolum fk" id="fabrika-robotlar"[\s\S]*?<\/section>/g) || [];
  if (b.length !== 1) return [`fabrika bölümü ${b.length} kez`];
  const ids = [...b[0].matchAll(/<article class="fk-kart" id="fabrika-([RA]\d{3})"/g)].map((m) => m[1]);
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
  assert.equal((r.stdout.match(/değişiklik yok/g) || []).length, 4, r.stdout);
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
  const sayfa = oku('robots/index.html').replace(/<article class="fk-kart" id="fabrika-R004"[\s\S]*?<\/article>/, '');
  assert.notDeepEqual(sayfaSorun(sayfa), []);
});

test('/robots ve KA22 eski sayfa: fabrika bölümünde 18 kart, plan sırasıyla', () => {
  for (const y of ['robots/index.html', 'old/robots.html']) assert.deepEqual(sayfaSorun(oku(y)), [], y);
});

test('/app app-hizmet.json: 18 robotun hepsinde kart; hat.json\'dan basılanın adı hat.json\'la aynı', () => {
  const rk = JSON.parse(oku('assets/app-hizmet.json')).robot_kartlari;
  const H = hat();
  for (const id of M1_B1) {
    assert.ok(rk[id], `${id} /app kartı yok`);
    if (rk[id].fabrika_kaynak === 'hat') assert.equal(rk[id].ad, H[id].ad, id);
  }
});
