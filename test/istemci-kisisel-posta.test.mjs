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
const APP = 'app/index.html';   // KİKS §EO: tek /app kabuğu (eski ikinci kabuğun yönetici görünürlüğü testleri arşivde)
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
  for (const f of ['assets/app-oturum.js', 'assets/magician-app.js', 'assets/app-kabuk-veri.js', 'assets/app-kabuk-claude.js']) assert.ok(dosyalar.includes(f), `paket: ${dosyalar.join(', ')}`);
  for (const f of dosyalar) {
    const b = kisiselPostalar(oku(f));
    assert.equal(b.length, 0, `${f}: ${b.map((x) => `:${x.satir} ${x.alan}`).join(' · ')}`);
  }
});

test('kırmızı örnek: uydurma kişisel adresler geri konursa sayaç ≥1 (her sınıf ayrı)', () => {
  const app = oku(APP);
  const dis = app.replace('</body>', '<input placeholder="uydurma.kisi.zz@gmail.com"></body>');
  assert.notEqual(dis, app, 'kırmızı örnek kurulamadı');
  assert.equal(kisiselPostalar(dis).filter((x) => x.alan === 'dış').length, 1);
  const kurum = app + "\nconst X = new Set(['zz.uydurma@recla.app']);\n";
  assert.equal(kisiselPostalar(kurum).filter((x) => x.alan === 'kurum-kişi-adlı').length, 1);
});

test('yönetici listesi istemcide 0 (kabuk ve betikleri)', () => {
  for (const f of paket()) assert.equal((oku(f).match(/SUPER_ADMIN/g) || []).length, 0, f);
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
