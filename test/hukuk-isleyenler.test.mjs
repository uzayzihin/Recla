// Hukuk sayfalarının veri işleyen listesi TEK veri dosyasından basılır: tools/kur/isleyenler.json.
//
// Neden (O25 · Bilinc/orkestra/28-OLAY-DEFTERI.md:33, 27 Eyl): canlı /kvkk teşhis formunu anmıyordu, Gemini listede
// yoktu, Supabase ve n8n konumları yanlıştı; sayfa sistem değişince güncellenmiyordu. Bu test dört şeyi kilitler:
//   1. /kvkk ve /gizlilik işaretli bölgeleri veri dosyasıyla bayt bayt aynı (kur_hukuk.py --denetle).
//   2. Depoda dışarıya giden her sağlayıcı adresi (api/ · n8n-workflows/ · supabase/functions/) ya veri dosyasında
//      bir işleyenin imzası ya da kapsam_disi listesinde gerekçesiyle: yeni sağlayıcı eklenip sayfa unutulursa KIRMIZI.
//   3. Teşhis formu ve kutusunun sayfadaki alanları veri dosyasıyla aynı; zincir yalnız tanımlı işleyenleri anar.
//   4. Konum ya ölçülmüştür (konum_kaynak dolu) ya ████; zincir_konum konumla çelişmez.
// Kırmızı örnekler aşağıda (CLAUDE.md §4: eşleşmemesi gerekenler de yazılır).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { k22Eski, k22Yeni } from './_ka22.mjs';

const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const VERI = JSON.parse(readFileSync(path.join(KOK, k22Eski('tools/kur/isleyenler.json')), 'utf8'));
const BILINMIYOR = '████';
const katla = (s) => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ı/g, 'i').toLowerCase();

// 2 · depodaki dış adresler
const TARANAN = ['api', 'n8n-workflows', 'supabase/functions'];
const dosyalar = (k) => readdirSync(k).flatMap((a) => {
  const y = path.join(k, a);
  if (a === '_eski' || a === 'node_modules') return [];
  return statSync(y).isDirectory() ? dosyalar(y) : [y];
});
export function adresler(metinler) {
  const bulunan = new Set();
  for (const m of metinler) for (const x of m.matchAll(/https:\/\/([a-z0-9.-]+\.[a-z]{2,})/g)) bulunan.add(x[1]);
  return bulunan;
}
export function karsilanmayan(bulunan, veri) {
  const imza = veri.isleyenler.flatMap((i) => i.imza);
  const disi = veri.kapsam_disi.map((k) => k.imza);
  return [...bulunan].filter((h) => !imza.some((s) => h === s || h.endsWith('.' + s)) && !disi.includes(h)).sort();
}

test('1 · /kvkk ve /gizlilik işaretli bölgeleri veri dosyasıyla aynı (kur_hukuk --denetle)', () => {
  const r = spawnSync('python3', ['tools/kur/kur_hukuk.py', '--denetle'], { cwd: KOK, encoding: 'utf8' });
  assert.equal(r.status, 0, r.stdout + r.stderr);
});

test('1b · üreticinin kendi kırmızı/yeşil sınaması geçer', () => {
  const r = spawnSync('python3', ['tools/kur/kur_hukuk.py', '--sina'], { cwd: KOK, encoding: 'utf8' });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.ok((r.stdout.match(/^GEÇTİ /gm) || []).length >= 5, r.stdout);
});

test('2 · depodaki her dış sağlayıcı adresi veri dosyasında karşılanıyor', () => {
  const metin = TARANAN.flatMap((k) => dosyalar(path.join(KOK, k22Eski(k)))).map((y) => readFileSync(y, 'utf8'));
  const bulunan = adresler(metin);
  assert.ok(bulunan.size >= 10, `adres sayısı ${bulunan.size} < 10 (tarama tutmadı, kapı sessiz geçmesin)`);
  assert.deepEqual(karsilanmayan(bulunan, VERI), []);
});

test('2b · her işleyenin imzası depoda gerçekten geçiyor ya da kanıtı yazılı', () => {
  for (const i of VERI.isleyenler) assert.ok(i.kanit.length > 0, `${i.kimlik}: kanıt yok`);
});

test('3 · teşhis formu alanları index.html formuyla aynı', () => {
  const s = readFileSync(path.join(KOK, k22Eski(VERI.teshis.form.sayfa)), 'utf8');
  const i = s.indexOf(`id="${VERI.teshis.form.form_id}"`);
  assert.ok(i > 0, 'form bulunamadı');
  const govde = s.slice(i, s.indexOf('</form>', i));
  const sayfada = new Set([...govde.matchAll(/name="([^"]+)"/g)].map((m) => m[1]));
  const veride = new Set([...Object.keys(VERI.teshis.form.alanlar), ...VERI.teshis.form.bal_kupu]);
  assert.deepEqual([...sayfada].sort(), [...veride].sort());
});

test('3b · teşhis kutusu alanları sayfayla aynı', () => {
  const s = readFileSync(path.join(KOK, k22Eski(VERI.teshis.kutu.sayfa)), 'utf8');
  for (const id of Object.keys(VERI.teshis.kutu.alan_idleri)) assert.ok(s.includes(`id="${id}"`), `${id} sayfada yok`);
  const sayfada = new Set([...s.matchAll(/id="(k-[a-z-]+)"/g)].map((m) => m[1]).filter((x) => /isletme|sehir|ad$|eposta|telefon|site/.test(x)));
  assert.deepEqual([...sayfada].sort(), Object.keys(VERI.teshis.kutu.alan_idleri).sort());
});

test('3c · zincirler yalnız tanımlı işleyenleri anar', () => {
  const k = new Set(VERI.isleyenler.map((i) => i.kimlik));
  for (const z of [VERI.teshis.form.zincir, VERI.teshis.kutu.zincir]) for (const x of z) assert.ok(k.has(x), `zincirde tanımsız: ${x}`);
});

export function konumSorunlari(veri) {
  const sorun = [];
  for (const i of veri.isleyenler) {
    if (i.konum === BILINMIYOR) {
      if (i.zincir_konum !== BILINMIYOR) sorun.push(`${i.kimlik}: konum ████ ama zincir_konum "${i.zincir_konum}"`);
      if (!/olculmedi/.test(katla(i.konum_kaynak))) sorun.push(`${i.kimlik}: konum ████ ama kaynak "ölçülmedi" demiyor`);
      continue;
    }
    if (!i.konum_kaynak || /olculmedi/.test(katla(i.konum_kaynak))) sorun.push(`${i.kimlik}: konum "${i.konum}" kaynaksız`);
    const tam = katla(`${i.ad} ${i.konum}`);
    for (const s of katla(i.zincir_konum).split(/\s+/)) if (!tam.includes(s)) sorun.push(`${i.kimlik}: zincir_konum "${s}" konumda yok`);
  }
  return sorun;
}

test('4 · konum ölçülmüş ya da ████; zincir konumu çelişmez', () => {
  assert.deepEqual(konumSorunlari(VERI), []);
});

test('kırmızı örnekler: kapı yanlışı yakalar', () => {
  // yeni sağlayıcı, veride yok
  assert.deepEqual(karsilanmayan(new Set(['api.yeni-saglayici.com', 'api.resend.com']), VERI), ['api.yeni-saglayici.com']);
  // kaynaksız konum
  const v1 = structuredClone(VERI);
  v1.isleyenler.find((i) => i.kimlik === 'meta').konum = 'Global';
  assert.ok(konumSorunlari(v1).some((x) => x.startsWith('meta:')));
  // zincir konumu konumla çelişiyor
  const v2 = structuredClone(VERI);
  v2.isleyenler.find((i) => i.kimlik === 'supabase').zincir_konum = 'İrlanda';
  assert.ok(konumSorunlari(v2).some((x) => x.startsWith('supabase:')));
  // ████ konum ama zincirde şehir
  const v3 = structuredClone(VERI);
  v3.isleyenler.find((i) => i.kimlik === 'gemini').zincir_konum = 'Frankfurt';
  assert.ok(konumSorunlari(v3).some((x) => x.startsWith('gemini:')));
});

test('yeşil örnekler: alt alan adı ve kapsam dışı yanlış alarm vermez', () => {
  assert.deepEqual(karsilanmayan(new Set(['n8n.recla.app', 'recla.app', 'api.anthropic.com']), VERI), []);
  assert.deepEqual(karsilanmayan(new Set(['ksbxeauuxzcwsccfjgpc.supabase.co']), VERI), []);
});
