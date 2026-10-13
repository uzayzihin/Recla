// =============================================================================
// İstemci paketi kişisel posta kapısı · 3 Eki KVKK ölçümü (Bilinc/orkestra/plan-anlik/20261003-KVKK-ROBOTS-SONUC.md §3.1)
// /app istemci kodunda kişisel posta adresi 0: tarayıcıya giden her dosyadaki her adres ya kurumsal rol kutusu, ya demo
// alanı, ya da açıkça örnek alan olmalı. Yönetici kararı sunucuda (claude-proxy handleAdmin): istemcide liste yok.
// Bu dosya hiçbir gerçek kişisel adres içermez; kırmızı örnekler uydurma dizgeden kurulur.
//   node --test test/istemci-kisisel-posta.test.mjs
// =============================================================================
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const KOK = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const oku = (f) => readFileSync(path.join(KOK, f), 'utf8');

// Tarayıcıya giden paket: /app sayfası + yüklediği yerel betikler + servis çalışanı + manifest.
const APP = 'app/uygulama/index.html';
function paket() {
  const app = oku(APP);
  const yerel = [...app.matchAll(/<script[^>]*\ssrc="(\/[^"]+)"/g)].map((m) => m[1].slice(1));
  return [APP, ...yerel, 'sw.js', 'manifest.webmanifest'];
}

const POSTA = /[A-Za-z0-9._%+-]+@((?:[A-Za-z0-9-]+\.)+[A-Za-z]{2,})/g;
const KURUM_ALAN = new Set(['recla.app', 'pcssoft.com', 'pcssoft.com.tr']);
const ROL = new Set(['hello', 'destek', 'satis', 'basin', 'ortaklik', 'kvkk', 'info', 'support', 'noreply', 'no-reply']);
const DEMO_ALAN = new Set(['demo.recla.app']);
const ORNEK_ALAN = new Set(['isletmen.com', 'senidomainin.com', 'x.com', 'example.com']);

// Kişisel sayılan adresleri döner (değer değil: satır + alan sınıfı).
export function kisiselPostalar(metin) {
  const bulgu = [];
  metin.split('\n').forEach((satir, i) => {
    for (const m of satir.matchAll(POSTA)) {
      const [yerel, alan] = m[0].toLowerCase().split('@');
      const izinli = (KURUM_ALAN.has(alan) && ROL.has(yerel)) || DEMO_ALAN.has(alan) || ORNEK_ALAN.has(alan);
      if (!izinli) bulgu.push({ satir: i + 1, alan: KURUM_ALAN.has(alan) ? 'kurum-kişi-adlı' : 'dış' });
    }
  });
  return bulgu;
}

test('istemci paketi: kişisel posta adresi 0 (kurumsal rol kutusu · demo · örnek alan dışında adres yok)', () => {
  const dosyalar = paket();
  assert.ok(dosyalar.includes('tools/kur/kimlikler3.js'), `paket: ${dosyalar.join(', ')}`);
  for (const f of dosyalar) {
    const b = kisiselPostalar(oku(f));
    assert.equal(b.length, 0, `${f}: ${b.map((x) => `:${x.satir} ${x.alan}`).join(' · ')}`);
  }
});

test('kırmızı örnek: uydurma kişisel adresler geri konursa sayaç ≥1 (her sınıf ayrı)', () => {
  const app = oku(APP);
  const dis = app.replace('placeholder="ornek@isletmen.com"', 'placeholder="uydurma.kisi.zz@gmail.com"');
  assert.notEqual(dis, app, 'kırmızı örnek kurulamadı (yer tutucu bulunamadı)');
  assert.equal(kisiselPostalar(dis).filter((x) => x.alan === 'dış').length, 1);
  const kurum = app + "\nconst X = new Set(['zz.uydurma@recla.app']);\n";
  assert.equal(kisiselPostalar(kurum).filter((x) => x.alan === 'kurum-kişi-adlı').length, 1);
});

test('yönetici kararı sunucuda: istemcide liste 0, görünürlük claude-proxy/admin/ben cevabından', () => {
  const app = oku(APP);
  assert.equal((app.match(/SUPER_ADMIN/g) || []).length, 0, 'istemcide yönetici listesi kaldı');
  const fn = app.slice(app.indexOf('async function _reclaUpdateAdminVisibility'), app.indexOf('window._reclaUpdateAdminVisibility ='));
  assert.match(fn, /claude-proxy\/admin\/ben/);
  assert.doesNotMatch(fn, /@/, 'görünürlük işlevinde adres var');
  assert.doesNotMatch(fn, /\.email\b/, 'görünürlük istemcide e-postaya bakıyor');
});

test("proxy: 'ben' ucu handleAdmin içinde, yönetici kapısından SONRA", () => {
  const px = oku('supabase/functions/claude-proxy/index.ts');
  const bas = px.indexOf('async function handleAdmin(');
  const kapi = px.indexOf('return err("not an admin", 403)', bas);
  const ben = px.indexOf('resource === "ben"', bas);
  const son = px.indexOf('return err(`unknown admin resource: ${resource}`, 404)', bas);
  assert.ok(bas > 0 && kapi > bas, 'kapı bulunamadı');
  assert.ok(ben > kapi, "'ben' kapıdan önce: yönetici olmayan da true alır");
  assert.ok(son > ben, "'ben' handleAdmin dışında");
  assert.match(px.slice(ben, ben + 120), /json\(\{ admin: true \}\)/);
});

// Davranış: görünürlük işlevi gerçek app/index.html'den alınır, sahte oturum + sahte sunucu cevabıyla koşturulur.
async function gorunurMu(cevap, { oturum = true } = {}) {
  const app = oku(APP);
  const kod = app.slice(app.indexOf('async function _reclaUpdateAdminVisibility'), app.indexOf('window._reclaUpdateAdminVisibility ='));
  const btn = { hidden: false };
  const cagri = [];
  const g = {
    document: { getElementById: (id) => (id === 'rc-d-admin-btn' ? btn : null) },
    window: { RECLA: { supabase: { auth: { getSession: async () => ({ data: { session: oturum ? { access_token: 'sahte-jeton' } : null } }) } } } },
    localStorage: { getItem: (k) => ({ 'recla.supabase_url': 'https://sahte.supabase.co/', 'recla.supabase_anon_key': 'sahte-anon' })[k] ?? null },
    fetch: async (url, opt) => {
      cagri.push({ url, opt });
      if (cevap === 'ag-hatasi') throw new Error('ağ');
      return { ok: cevap.durum >= 200 && cevap.durum < 300, status: cevap.durum, json: async () => cevap.govde };
    },
  };
  const f = new Function(...Object.keys(g), `${kod}; return _reclaUpdateAdminVisibility;`)(...Object.values(g));
  await f();
  return { gorunur: !btn.hidden, cagri };
}

test('görünürlük: yalnız sunucu kapısını geçen yöneticiye açık (yeni ve yayındaki eski proxy)', async () => {
  const yeni = await gorunurMu({ durum: 200, govde: { admin: true } });
  assert.equal(yeni.gorunur, true, 'yeni proxy 200 admin:true');
  assert.equal(yeni.cagri[0].url, 'https://sahte.supabase.co/functions/v1/claude-proxy/admin/ben');
  assert.equal(yeni.cagri[0].opt.headers.Authorization, 'Bearer sahte-jeton');
  assert.equal((await gorunurMu({ durum: 404, govde: { error: 'unknown admin resource: ben' } })).gorunur, true, 'eski proxy: kapıyı geçen 404');
  assert.equal((await gorunurMu({ durum: 403, govde: { error: 'not an admin' } })).gorunur, false, '403 yönetici değil');
  assert.equal((await gorunurMu({ durum: 401, govde: { error: 'invalid auth' } })).gorunur, false, '401');
  assert.equal((await gorunurMu({ durum: 404, govde: { code: 'NOT_FOUND', message: 'Requested function was not found' } })).gorunur, false, 'işlev yok 404');
  assert.equal((await gorunurMu({ durum: 200, govde: {} })).gorunur, false, '200 ama admin alanı yok');
  assert.equal((await gorunurMu({ durum: 500, govde: { error: 'x' } })).gorunur, false, '500');
  assert.equal((await gorunurMu('ag-hatasi')).gorunur, false, 'ağ hatası');
  const oturumsuz = await gorunurMu({ durum: 200, govde: { admin: true } }, { oturum: false });
  assert.equal(oturumsuz.gorunur, false); assert.equal(oturumsuz.cagri.length, 0, 'oturumsuz istek atılmaz');
});
