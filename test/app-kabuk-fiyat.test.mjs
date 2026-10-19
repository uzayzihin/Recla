// /app kabuğu (KİKS §EO · §EQ): eski SaaS plan fiyatları ($0 · $19 · $79) ve Recla için "ücretsiz" iddiası yok.
// Eski ikinci kabuğun (app/uygulama) fiyat ve ücretsiz kapıları arşivde (test/_arsiv/app-fiyat · app-ucretsiz-yok); kural yeni kabukta sürer.
// Kullanıcı (29 Eyl): "ucretsiz yok artik". Sitede "ücretsiz teşhis" izinli (8 Eki); /app kabuğunda (girişsiz nötr örnek kip) o da yok:
// KİKS §ES3 · §EA1 (19 Eki): girişsizde "ücretsiz" → RET.
//   node --test test/app-kabuk-fiyat.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DOSYA = ['app/index.html', 'assets/magician-app.js', 'assets/app-kabuk-claude.js', 'assets/app-kabuk-veri.js', 'assets/app-oturum.js'];
const FIYAT = /\$\s?(?:0|19|79)(?!\d|[.,]\d)/g;
// Türkçe gövde araması (CLAUDE.md §1: \b yok). Yorumlar sayılmaz (görünmez); kod içindeki dizgiler sayılır
const UCRETSIZ = /(?:ücretsiz|Ücretsiz|ÜCRETSİZ|ucretsiz|bedava|Bedava|parasız|[Ss]ıfır risk)/g;
const yorumsuz = (t) => t.replace(/<!--[\s\S]*?-->/g, ' ').replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/(?<![:'"\w\\])\/\/[^\n]*/g, ' ');
const ING = />[^<>{}]*\bFree\b[^<>{}]*</g;

export function denetle(metin0, ad) {
  const s = [], metin = yorumsuz(metin0);
  for (const [k, rx] of [['plan fiyatı', FIYAT], ['ücretsiz iddiası', UCRETSIZ], ['Free', ING]]) {
    const n = (metin.match(rx) || []).length; if (n) s.push(`${ad}: ${k} ${n}`);
  }
  if (/"@type":\s*"(?:Offer|AggregateOffer)"|"offers":/.test(metin)) s.push(`${ad}: JSON-LD Offer`);
  return s;
}

test('yeşil: /app kabuğu ve betiklerinde plan fiyatı · ücretsiz iddiası · Offer 0', () => {
  for (const f of DOSYA) assert.deepEqual(denetle(readFileSync(path.join(KOK, f), 'utf8'), f), []);
  const h = readFileSync(path.join(KOK, 'app/index.html'), 'utf8');
  assert.match(h, /<link rel="canonical" href="https:\/\/recla\.app\/app">/);
});

test('kırmızı: eski metinler tek tek yakalanır; "ücretsiz teşhis" de RET; "~$0.04" · "$10.000" ve yorum geçer', () => {
  for (const eski of ['<div class="pricing__price">$19<span>/ay</span></div>', '<p>Business $79.</p>', '<p>Classic $ 0</p>',
    '<meta name="description" content="Ücretsiz başla">', '<span>ücretsiz</span>', '<p>Sıfır risk başlangıç</p>', '<p>Free plan</p>',
    '{"@type": "Offer", "price": "19"}']) assert.ok(denetle(eski, 'x').length, 'yakalanmadı: ' + eski);
  assert.deepEqual(denetle('<a>Teşhisi başlat</a><p>Önce teşhis</p><p>mesaj başı ~$0.04 · $10.000 eşik · $190</p><!-- ücretsiz --> /* ücretsiz */', 'x'), []);
  assert.ok(denetle('<a>Ücretsiz teşhisi başlat</a>', 'x').length, 'girişsizde "ücretsiz teşhis" de RET (§ES3)');
});
