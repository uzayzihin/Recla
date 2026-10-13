// Sayaç rol kırılımı · site okuyucusu (K74·2 · 0104): /robots ve /robots/hareket betiği robot sayısını YALNIZ rol alanından okur,
// kaynak nesnesine HİÇ dokunmaz (canlı kaynak.robot yanlış kovadan 0'dı: robot.sh akışı üst dökümün kopyası, KOPYA kuralı).
// DKS K74·2 (plan-anlik/20261009-ders-kararlari-log-everything.md:19): "Yanlış kovadan çıkan robot=0 sitede yayımlanmaz."
// Ölçülenler:
//   1 · üretici (tools/kur/kur_hareket.py JS) ile iki basılı sayfadaki betik birebir; betikte kaynak okuması 0
//   2 · aday (supabase/tests/robot_hareket_sayac_rol_aday.json, 9 Eki 15:26) → rolOku robot 219.836; data-hk-rol-sayi yazılır
//   3 · KIRMIZI: cevap kaynak.robot taşır → betik kaynak nesnesine ERİŞMEZ (erişim tuzağı); 0 hiçbir kutuya yazılmaz
//   4 · rol ölçülmemiş ({}) · kova eksik · çift sayım (kırılım ≠ rol.robot) · metin değer → rolOku null, basılı hâl kalır
//   5 · 0104 okuyucusu: yazici 5 DEĞİŞMEDİ (toplayıcı yoklaması), "rol" anahtarı, kaynak'tan robot süzülür
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import vm from 'node:vm';
import { k22Eski, k22Yeni } from './_ka22.mjs';
import { spawnSync } from 'node:child_process';
// B15 (tools/kur/kur_yorum_suz.py): üretici yorumlu basar, yayına giden kopyada iç iz taşıyan yorum kırpılır; karşılaştırma o kopyayla
const yayin = (js) => { const r = spawnSync('python3', ['-c', "import sys; sys.path.insert(0,'tools/kur'); import kur_yorum_suz as y; sys.stdout.write(y.js_suz(sys.stdin.read())[0])"], { cwd: path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), input: js, encoding: 'utf8' }); assert.equal(r.status, 0, r.stderr); return r.stdout; };

const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const oku = (f) => readFileSync(path.join(KOK, k22Eski(f)), 'utf8');
const ADAY = JSON.parse(oku('supabase/tests/robot_hareket_sayac_rol_aday.json'));
const SAYFALAR = ['robots.html', 'robots/hareket/index.html'];
const betikAl = (doc) => doc.match(/\/\* Asla azalmayan sayaç \(0089[\s\S]*?\}\)\(\);/)[0];

test('1 · üretici = iki basılı sayfa (betik birebir) · betikte kaynak okuması 0', () => {
  const uretici = betikAl(oku('tools/kur/kur_hareket.py'));
  for (const f of SAYFALAR) {
    const b = betikAl(oku(f)).replace(/AY=\{tr:\[[^\]]*\],en:\[[^\]]*\]\}/, 'AY={tr:__AY__,en:__AY_EN__}');
    assert.equal(b, yayin(uretici), `${f}: basılı betik üreticiden farklı`);   // KA22 · B15: yayın kopyası ortak yorum süzgecinden geçer
  }
  const kod = uretici.replace(/\/\*[\s\S]*?\*\//g, '');
  assert.ok(!/\.kaynak\b|\["kaynak"\]|'kaynak'/.test(kod), 'betik kaynak nesnesini okuyor');
  assert.match(kod, /window\.RC_SAYAC=\{kisa:kisa,gecerli:gecerli,rolOku:rolOku\}/);
});

function kos(cevap, kutular) {
  const el = (ad, deger) => ({ _t: deger, a: { 'data-hk-rol-sayi': ad, 'data-i18n': 'k9' },
    getAttribute(k) { return k in this.a ? this.a[k] : null; }, setAttribute(k, v) { this.a[k] = v; }, removeAttribute(k) { delete this.a[k]; },
    set textContent(v) { this._t = v; }, get textContent() { return this._t; } });
  const rol = kutular.map(([ad, basili]) => el(ad, basili));
  const K = { getAttribute: () => '/robots/sayac.json', querySelectorAll: () => [], querySelector: () => null };
  const ctx = { window: {}, console: { info() {} }, Intl, Date, Math, String, Object, Array, isNaN,
    document: { hidden: false, documentElement: { lang: 'tr' }, querySelector: () => K, addEventListener() {},
      querySelectorAll: (s) => (s === '[data-hk-rol-sayi]' ? rol : []) },
    fetch: () => Promise.resolve({ ok: true, json: () => Promise.resolve(cevap) }), setInterval() {} };
  ctx.window.fetch = ctx.fetch;
  vm.createContext(ctx);
  vm.runInContext(betikAl(oku('robots/hareket/index.html')), ctx);
  return new Promise((ok) => setTimeout(ok, 20)).then(() => ({ ctx, rol }));
}

const cevapAl = (ek = {}) => ({ surum: 1, yazici: 5, olcum_zamani: '2026-10-09T12:26:10+00:00', birim: ADAY.birim,
  durum: ADAY.durum, rol: ADAY.rol, robot_kirilim: ADAY.robot_kirilim, rol_kontrol: ADAY.rol_kontrol, ...ek });

test('2 · aday → rolOku robot 219.836 · data-hk-rol-sayi yazılır (yalnız rol alanından)', async () => {
  const { ctx, rol } = await kos(cevapAl({ kaynak: ADAY.kaynak }), [['robot.cagri', '████'], ['robot.dokum', '████'], ['insan.cagri', '████']]);
  const r = ctx.window.RC_SAYAC.rolOku(cevapAl());
  assert.equal(r.rol.robot.cagri, 219836);
  assert.equal(rol[0].textContent, '219.836');
  assert.equal(rol[1].textContent, '4.614');
  assert.equal(rol[2].textContent, '279');
  assert.ok(!('data-i18n' in rol[0].a), 'canlı değer yazıldıktan sonra dil değişimi basılıyı geri yazmamalı');
});

test('3 · KIRMIZI: cevap kaynak.robot = 0 taşır → betik kaynak nesnesine ERİŞMEZ, 0 yazılmaz', async () => {
  let erisim = 0;
  const cevap = cevapAl();
  Object.defineProperty(cevap, 'kaynak', { enumerable: true, get() { erisim += 1; return { robot: { cagri: 0, kosu: 0, dokum: 554 } }; } });
  const { rol } = await kos(cevap, [['robot.cagri', '████'], ['kaynak.robot', '████'], ['robot.kosu', '████']]);
  assert.equal(erisim, 0, 'betik kaynak nesnesini okudu');
  assert.equal(rol[0].textContent, '219.836');
  assert.equal(rol[1].textContent, '████', 'küme dışı yol (kaynak.robot) yazıldı');
  assert.equal(rol[2].textContent, '████', 'küme dışı birim (kosu) yazıldı');
});

test('4 · rol ölçülmemiş · kova eksik · çift sayım · metin değer → rolOku null, basılı hâl kalır (0 uydurulmaz)', async () => {
  const { ctx } = await kos(cevapAl(), []);
  const R = ctx.window.RC_SAYAC.rolOku;
  const kopya = (o) => JSON.parse(JSON.stringify(o));
  assert.equal(R(cevapAl({ rol: {} })), null, 'rol {} = ölçülmedi');
  assert.equal(R(cevapAl({ rol: undefined })), null, 'rol yok (0089 okuyucusu)');
  const eksik = kopya(ADAY.rol); delete eksik.siniflanmadi;
  assert.equal(R(cevapAl({ rol: eksik })), null, 'sınıflanmadı kovası eksik');
  const fazla = kopya(ADAY.rol); fazla.ust_oturum = { cagri: 0, dokum: 0, dokum_cagrili: 0 };
  assert.equal(R(cevapAl({ rol: fazla })), null, 'küme dışı kova');
  const cift = kopya(ADAY.robot_kirilim); cift.fisli_isci.cagri += 1;
  assert.equal(R(cevapAl({ robot_kirilim: cift })), null, 'çift sayım: kırılım toplamı ≠ rol.robot');
  const metin = kopya(ADAY.rol); metin.robot.cagri = '219836';
  assert.equal(R(cevapAl({ rol: metin })), null, 'metin değer');
  assert.equal(R(cevapAl({ yazici: 6 })), null, 'tanınmayan yazıcı');
  assert.ok(R(cevapAl({ robot_kirilim: undefined })), 'kırılımsız rol okunur (kırılım null)');
  const { rol } = await kos(cevapAl({ rol: {} }), [['robot.cagri', '219.836']]);
  assert.equal(rol[0].textContent, '219.836', 'ölçülmemiş rol basılı sayıyı silmemeli/0 yazmamalı');
});

test('5 · 0104 okuyucusu: yazici 5 DEĞİŞMEDİ · rol anahtarı · kaynak robot süzgeci · sabit cümleler aday ile aynı', () => {
  const m = oku('supabase/migrations/0104_robot_hareket_sayac_rol.sql');
  const govde = m.slice(m.indexOf('create or replace function robot_hareket_sayac_oku()'));
  assert.match(govde, /'yazici', 5,/, 'toplayıcı yoklaması yazici 5 arar');
  assert.match(govde, /where kaynak <> 'robot'/, 'kaynak.robot süzgeci yok');
  assert.match(govde, /'rol', coalesce\(\(select rol from r\), '\{\}'::jsonb\)/, 'rol boşken {} (0 uydurulmaz)');
  const sql = (s) => s.replace(/'\s*\n\s*'/g, '').replace(/''/g, "'");
  for (const alan of ['robot_tanim', 'insan_rolu', 'kapsam']) {
    const x = sql(govde).match(new RegExp(`'${alan}', '([^]*?)'(?:,|\\))`));
    assert.ok(x, `${alan} okunamadı`);
    assert.equal(x[1], ADAY[alan], `${alan} adaydaki sabit cümleden farklı`);
  }
  const vercel = oku('vercel.json');
  assert.match(vercel, /"source": "\/robots\/sayac\.json", "destination": "https:\/\/[a-z]+\.supabase\.co\/rest\/v1\/rpc\/robot_hareket_sayac_oku\?apikey=/);
});
