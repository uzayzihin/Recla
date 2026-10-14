// Ana sayfa · "Ücretsiz teşhisi başlat" tuşu zıplamasın (14 Eki 2026 · şef 6cdb5ae2 · DKS-KUYRUK.md#3).
// Ölçüm (canlı ae7e7d2b, 320/390/430 × WebKit+Chromium): canlı satırlar ilk HTML'de "—" iken veri gelince sahne.js metniyle
// uzuyor (telefonda 18→35 px, iki satır); alt blok aşağıya yaslı olduğu için tuş ~0,5 sn sonra 35 px (masaüstünde 17 px) yukarı
// kayıyordu. Sabit yükseklik tablette/masaüstünde boşluk bırakıyordu (kutu 358-868 px, kırılma genişliğe bağlı). Onarım: ilk
// HTML'deki yer tutucu = sahne.js'in yazacağı metnin aynısı, yalnız sayılar "—" (süre için en sık birim "sa önce"). Böylece kırılma baştan aynı; kalan risk: onay "az önce"/"gün önce" iken
// kutu ~398 px civarında bir satır 18 px oynayabilir.
//   node --test test/anasayfa-zipla.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ANA = readFileSync(path.join(KOK, 'index.html'), 'utf8');
const SAHNE = readFileSync(path.join(KOK, 'assets/sahne-beyin/sahne.js'), 'utf8');

// sahne.js Türkçe metin tablosundan (T) beklenen yer tutucular: sayı yerine "—"
function bekleneni(js) {
  const tr = js.slice(0, js.indexOf('kapi: "Approval gate"'));
  const son60 = tr.match(/son60: function \(c, k\) \{ return c \+ "([^"]+)" \+ k \+ "([^"]+)"; \}/);
  const kapiSon = tr.match(/kapiSon: "([^"]+)"/);
  const sa = tr.match(/sa: "([^"]+)"/); // once(): en sık durum saat ("14 sa önce")
  const paraYok = tr.match(/paraYok: "([^"]+)"/);
  if (!son60 || !kapiSon || !sa || !paraYok) return null;
  return {
    'sb-son60': '—' + son60[1] + '—' + son60[2],
    'sb-kapi-son': kapiSon[1] + '—' + sa[1],
    'sb-para-y': paraYok[1].replace(/\b0\b/, '—'),
  };
}

export function ziplamaSorun(h, js = SAHNE) {
  const s = [];
  const b = bekleneni(js);
  if (!b) return ['sahne.js metin tablosu okunamadı (son60 · kapiSon · paraYok)'];
  for (const [id, metin] of Object.entries(b)) {
    const m = h.match(new RegExp(`<span id="${id}">([^<]*)</span>`));
    if (!m) s.push(`#${id} yok`);
    else if (m[1] !== metin) s.push(`#${id} yer tutucusu "${m[1]}" ≠ "${metin}"`);
  }
  return s;
}

test('ana sayfa: canlı satırların yer tutucusu sahne.js metniyle aynı uzunlukta (tuş zıplaması 0)', () => {
  assert.deepEqual(ziplamaSorun(ANA), []);
});

test('kırmızı örnek: eski "—" yer tutucuları yakalanır', () => {
  const eski = ANA.replace(/<span id="sb-son60">[^<]*<\/span>/, '<span id="sb-son60">—</span>')
    .replace(/<span id="sb-kapi-son">[^<]*<\/span>/, '<span id="sb-kapi-son"></span>')
    .replace(/<span id="sb-para-y">[^<]*<\/span>/, '<span id="sb-para-y">—</span>');
  assert.equal(ziplamaSorun(eski).length, 3);
});

test('kırmızı örnek: sahne.js metni değişirse yer tutucu eski kalır → yakalanır', () => {
  const js = SAHNE.replace('paraYok: "gelir defterinde 0 satır', 'paraYok: "gelir defterinde 0 kayıt');
  assert.ok(ziplamaSorun(ANA, js).some((x) => x.includes('sb-para-y')));
});
