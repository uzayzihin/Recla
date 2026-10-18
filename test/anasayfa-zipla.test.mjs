// Ana sayfa · "Ücretsiz teşhisi başlat" tuşu zıplamasın (14 Eki 2026 · şef 6cdb5ae2 · DKS-KUYRUK.md#3 · DKS §CE).
// Ölçüm (canlı ae7e7d2b, 12 genişlik × WebKit+Chromium): canlı satırlar ilk HTML'de "—" iken veri gelince sahne.js metniyle
// uzuyor; alt blok aşağıya yaslı olduğu için tuş ~0,5 sn sonra 17-52 px yukarı kayıyordu. Sabit yükseklik (§CE1) tablette ve
// masaüstünde 18-35 px boşluk bırakıyordu (kırılma kutu genişliğine bağlı, 288-868 px). Onarım: ilk HTML'de sahne.js'in yazacağı
// metnin aynısı GÖRÜNMEZ (.sb-yt visibility:hidden) yer tutar; sayılar rakam genişliğinde boşluk (U+2007): olay 5 · robot 2 ·
// süre 2 · satır 1; ≤340 px'te ilk satıra 2 satır yer (olay sayısının hanesi bilinmez). Veri gelmezse yalnız boşluk görünür, sahte metin yok (§CE2); ekran okuyucu ve kaynağı okuyan sahte sayı görmez.
//   node --test test/anasayfa-zipla.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ANA = readFileSync(path.join(KOK, 'index.html'), 'utf8');
const SAHNE = readFileSync(path.join(KOK, 'assets/sahne-beyin/sahne.js'), 'utf8');
const R = (n) => ' '.repeat(n);

// sahne.js Türkçe metin tablosundan (T) beklenen görünmez yer tutucular
function bekleneni(js) {
  const tr = js.slice(0, js.indexOf('kapi: "Approval gate"'));
  const son60 = tr.match(/son60: function \(c, k\) \{ return c \+ "([^"]+)" \+ k \+ "([^"]+)"; \}/);
  const kapiSon = tr.match(/kapiSon: "([^"]+)"/);
  const sa = tr.match(/sa: "([^"]+)"/); // once(): en sık durum saat ("14 sa önce")
  const paraYok = tr.match(/paraYok: "([^"]+)"/);
  if (!son60 || !kapiSon || !sa || !paraYok) return null;
  return {
    'sb-son60': R(5) + son60[1] + R(2) + son60[2],
    'sb-kapi-son': kapiSon[1] + R(2) + sa[1],
    'sb-para-y': paraYok[1].replace(/\b0\b/, R(1)),
  };
}

export function ziplamaSorun(h, js = SAHNE) {
  const s = [];
  const b = bekleneni(js);
  if (!b) return ['sahne.js metin tablosu okunamadı (son60 · kapiSon · sa · paraYok)'];
  for (const [id, metin] of Object.entries(b)) {
    const m = h.match(new RegExp(`<span id="${id}">((?:[^<]|<[^>]+>)*?)</span>`));
    if (!m) { s.push(`#${id} yok`); continue; }
    if (m[1] !== `<i class="sb-yt">${metin}</i>`) s.push(`#${id} görünmez yer tutucu değil ya da metin farklı: "${m[1]}"`);
  }
  if (!/\.sb-yt\{visibility:hidden[;}]/.test(h)) s.push('.sb-yt görünmez değil');
  if (/<i class="sb-yt">[^<]*\d/.test(h)) s.push('yer tutucuda rakam var (sahte sayı)');
  // ≤340 px: olay sayısının hane sayısı bilinmez ("32" ↔ "1.288"), ilk satır 1 ya da 2 satır olur → 2 satır yer
  if (!/@media \(max-width:340px\)\{\.sb-satirlar>div:first-child\{min-height:2\.7em\}\}/.test(h)) s.push('≤340 px ilk satır payı yok');
  // ≤440 px: onay kapısı satırı insan onayı yokken tek satıra iner (sahne.js #sb-kapi-son boş), MONEY IN satırı da sarar → iki satır yer (denetçi #181, 19 Eki: tuş 16/24'te 17,5 px aşağı)
  if (!/@media \(max-width:440px\)\{#sb-kapi,#sb-para\{min-height:2\.7em\}\}/.test(h)) s.push('≤440 px onay/para satırı payı yok');
  return s;
}

test('ana sayfa: canlı satırlara sahne.js metniyle aynı genişlikte görünmez yer ayrılır (tuş zıplaması 0)', () => {
  assert.deepEqual(ziplamaSorun(ANA), []);
});

test('kırmızı örnek: main hâli ("—" ve boş) yakalanır', () => {
  const eski = ANA.replace(/<span id="sb-son60">.*?<\/span>/, '<span id="sb-son60">—</span>')
    .replace(/<span id="sb-kapi-son">.*?<\/span>/, '<span id="sb-kapi-son"></span>')
    .replace(/<span id="sb-para-y">.*?<\/span>/, '<span id="sb-para-y">—</span>');
  assert.ok(ziplamaSorun(eski).length >= 3);
});

test('kırmızı örnek: görünür yer tutucu (sahte metin, §CE2) yakalanır', () => {
  const gorunur = ANA.replace(/<span id="sb-kapi-son"><i class="sb-yt">([^<]*)<\/i><\/span>/, '<span id="sb-kapi-son">$1</span>');
  assert.ok(ziplamaSorun(gorunur).some((x) => x.includes('sb-kapi-son')));
  assert.ok(ziplamaSorun(ANA.replace('.sb-yt{visibility:hidden;', '.sb-yt{')).some((x) => x.includes('görünmez değil')));
});

test('kırmızı örnek: yer tutucuda rakam (sahte sayı) yakalanır', () => {
  const rakam = ANA.replace(/<i class="sb-yt"> {5}/, '<i class="sb-yt">1.288');
  assert.ok(ziplamaSorun(rakam).some((x) => x.includes('rakam')));
});

test('kırmızı örnek: 320 px ilk satır payı kalkarsa yakalanır', () => {
  assert.ok(ziplamaSorun(ANA.replace('@media (max-width:340px){.sb-satirlar>div:first-child{min-height:2.7em}}\n', '')).some((x) => x.includes('340')));
});

test('kırmızı örnek: sahne.js metni değişirse yer tutucu eski kalır → yakalanır', () => {
  const js = SAHNE.replace('paraYok: "gelir defterinde 0 satır', 'paraYok: "gelir defterinde 0 kayıt');
  assert.ok(ziplamaSorun(ANA, js).some((x) => x.includes('sb-para-y')));
});

test('kırmızı örnek: 440 px onay/para satırı payı kalkarsa yakalanır (boş onay satırı tuşu aşağı kaydırır)', () => {
  assert.ok(ziplamaSorun(ANA.replace('@media (max-width:440px){#sb-kapi,#sb-para{min-height:2.7em}}\n', '')).some((x) => x.includes('440')));
});
