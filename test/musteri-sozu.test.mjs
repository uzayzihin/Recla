// Patronun kendi müşterisine "müşteri" (fix/musteri-sozu, 13 Eki 2026 · kullanıcı "iyi" + "yap", şef oturumu · hafıza musteri-kelimesi-yok
// 9 Eki KESİN · KA23 tools/kur/musteri_metin.py IFADE A satırları). 3 Eki Aşama 1b'nin "alıcı" artığı iki yüzeyde geri döner:
//   1 · ana sayfa: sekme başlığı · og:title · JSON-LD sayfa adı sayfanın h1'iyle aynı sözü söyler ("daha çok müşteri"); hizmet düğümü
//       "Müşteri kaçağı teşhisi" (ana sayfa kartı "Müşteri Kaçağı Teşhisi" ve knowsAbout ile aynı)
//   2 · /app girişsiz (KİKS §EO tek kabuk): sekme başlığı · açıklama · paylaşım metinleri "alıcı" 0; paylaşım açıklaması "müşteri"
//   3 · /app kabuğunda "alıcı" 0. Eski ikinci kabuğun ileti alıcısı terimleri (§2.1 alıcı testi · İYS alıcı bandı) o kabukla arşivde
//   4 · KA23 kapısı yeni ifadeleri izinli bağlam sayar; tablo dışı "müşteri" yine durur
//   node --test test/musteri-sozu.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { execSync, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const oku = (f) => readFileSync(path.join(KOK, f), 'utf8');
const eski = (ref, f) => { try { return execSync(`git -C "${KOK}" show ${ref}:${f}`, { maxBuffer: 1 << 26 }).toString(); } catch { return null; } };
const ONCE = 'c121cbb0';   // #162 birleşimi (kırmızı örnek: başlık "alıcı", h1 "müşteri")

export function anaSorun(h) {
  const s = [];
  const h1 = (h.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/) || [])[1]?.replace(/<[^>]+>/g, '') || '';
  const soz = /daha çok (müşteri|alıcı)/.exec(h1)?.[1];
  // Landing standartı (13 Eki): h1 "daha çok …" kalıbını taşımayabilir (metin aday B2); taşıyorsa "müşteri" olmalı, "alıcı" hiç olmamalı.
  if ((soz && soz !== 'müşteri') || /[Aa]lıcı/.test(h1)) s.push(`h1 sözü ${soz || 'alıcı'}`);
  for (const [ad, rx] of [['title', /<title>([^<]*)<\/title>/], ['og:title', /property="og:title" content="([^"]*)"/], ['JSON-LD sayfa adı', /"@id":"https:\/\/recla\.app\/#sayfa","url":"https:\/\/recla\.app\/","name":"([^"]*)"/]]) {
    const v = (h.match(rx) || [])[1] || '';
    if (!v.includes('daha çok müşteri')) s.push(`${ad}: "${v}" (h1 ile aynı söz değil)`);
  }
  if (/"Alıcı kaçağı teşhisi|işletmenin alıcı kaçağı/.test(h)) s.push('hizmet düğümünde "alıcı kaçağı"');
  return s;
}

// KİKS §EO · §EQ: /app tek kabuk (claude.ai anatomisi). Başlık ve açıklama kabuğun onaylı metni; "alıcı" hiçbirinde yok,
// paylaşım açıklaması (onaylı aday) "müşteri" der. Eski ikinci kabuğun h1 · görsel alt metinleri arşivde.
const ALICI = /(?<!\p{L})[Aa]lıcı/u;   // "kalıcı" sayılmaz (Türkçe gövde: CLAUDE.md §1, \b yok)
export function appSorun(h) {
  const s = [];
  for (const [ad, rx, musteri] of [['title', /<title>([^<]*)<\/title>/], ['açıklama', /name="description" content="([^"]*)"/],
    ['og:title', /property="og:title" content="([^"]*)"/], ['og:description', /property="og:description" content="([^"]*)"/, true]]) {
    const v = (h.match(rx) || [])[1];
    if (v == null) { s.push(`${ad}: yok`); continue; }
    if (ALICI.test(v) || (musteri && !/[Mm]üşteri/.test(v))) s.push(`${ad}: "${v}"`);
  }
  return s;
}

test('1 · ana sayfa: sekme başlığı · og:title · JSON-LD adı h1 ile aynı söz ("daha çok müşteri"); hizmet "Müşteri kaçağı teşhisi"', () => {
  assert.deepEqual(anaSorun(oku('index.html')), []);
});

test('2 · /app girişsiz: başlık · açıklama · paylaşım metinleri "alıcı" 0; paylaşım açıklaması "müşteri"', () => {
  assert.deepEqual(appSorun(oku('app/index.html')), []);
});

test('3 · /app kabuğu (sayfa + betik) patronun müşterisine "alıcı" demez ("kalıcı" sayılmaz)', () => {
  for (const f of ['app/index.html', 'assets/magician-app.js', 'assets/app-kabuk-claude.js']) assert.ok(!ALICI.test(oku(f)), f);
  assert.ok(ALICI.test('İş alıcıya gider') && !ALICI.test('kalıcı motor'));
});

test('4 · KA23 kapısı: yeni ifadeler izinli, tablo dışı "müşteri" durur', () => {
  const r = spawnSync('python3', ['-c', `import sys, json; sys.path.insert(0, 'tools/kur'); import musteri_metin as M
print(json.dumps([M.gorunur_kalan(t)[0] for t in ["Recla: müşterini bulur, mesajını yazar", "Müşterini Recla bulsun: bölgendeki potansiyel müşterileri bulur", "Reklamı büyütmeden daha çok müşteri", "Müşteri kaçağı teşhisi", "Recla müşterini sattı"]], ensure_ascii=False))`], { cwd: KOK, encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  assert.deepEqual(JSON.parse(r.stdout), [[], [], [], [], ['müşterini']]);
});

test('KIRMIZI: #162 birleşim hâli (c121cbb0) iki yüzeyde de durur', (t) => {
  const a = eski(ONCE, 'index.html'), b = eski(ONCE, 'app/uygulama/index.html');
  if (a == null || b == null) { t.skip('git geçmişi yok'); return; }
  assert.equal(anaSorun(a).length, 4, anaSorun(a).join(' | '));
  assert.ok(appSorun(b).length >= 2, appSorun(b).join(' | '));   // eski ikinci kabuk: başlık ve açıklamada "alıcı"
  assert.ok(appSorun(oku('app/index.html').replace(/(property="og:description" content=")[^"]*/, '$1Recla alıcını bulur')).length === 1);
});
