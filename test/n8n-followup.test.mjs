// =============================================================================
// cron-followup takip penceresi — ders JyW8M2wX "Anti-Spam Law", Law 6:
//   ham altyazı 00-ALTYAZI-en.vtt:145 "Law 6, Day 14 equals nurture or close."
//               00-ALTYAZI-en.vtt:161 "No day 27, follow up, no just checking in again."
// Son temastan 14 günü geçmiş lead'e otomatik takip taslağı ÜRETİLMEZ.
// (Gün sayımı last_sent_at'ten: ders "gün 1"i ilk temastan sayar, şemada ilk temas
//  sütunu yok → son temas daha erken keser, yani ders sınırının içinde kalır. [TÜRETİLDİ])
//   node --test test/n8n-followup.test.mjs
// Gerçek şema sınaması: supabase/tests/n8n_sql_denetimi.py (sorgu yapısı).
// =============================================================================
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { oku } from './n8n-taklit.mjs';

const DOSYA = 'cron-followup.json';
const SECIM = 'Stale lead secimi (TR uyum filtreli)';
const TASLAK = 'messages.out (followup draft, drafted)';

const d = oku(DOSYA);
const sorgu = (ad) => d.nodes.find((n) => n.name === ad).parameters.query;

// SQL yorumlarını at, `<kolon> <op> now() - interval 'N days'` kalıplarını topla
function pencereler(sql) {
  const kod = sql.split('\n').map((s) => s.replace(/--.*$/, '')).join('\n');
  const out = [];
  for (const m of kod.matchAll(/([a-z0-9_.]+)\s*([<>]=?)\s*now\(\)\s*-\s*interval\s*'(\d+)\s*days?'/gi)) {
    out.push({ kolon: m[1], op: m[2], gun: Number(m[3]) });
  }
  return out;
}

// Seçim sorgusunun cadence kısmını lead'e uygular (gün = şimdiden kaç gün önce)
function secilirMi(sql, { sonGonderim, sonCevap = null }) {
  return pencereler(sql).every(({ kolon, op, gun }) => {
    const deger = kolon === 'l.last_sent_at' ? sonGonderim : kolon === 'l.last_reply_at' ? sonCevap : undefined;
    assert.notEqual(deger, undefined, `beklenmeyen pencere kolonu: ${kolon}`);
    if (deger === null) return kolon === 'l.last_reply_at'; // cevap yoksa "is null or" dalı geçer
    // "x < now() - N gün"  ⇔  x N günden ESKİ  ⇔  gunOnce > N
    if (op.startsWith('<')) return op === '<=' ? deger >= gun : deger > gun;
    return op === '>=' ? deger <= gun : deger < gun;
  });
}

test('Law 6: son temastan en çok 14 gün — üst sınır 14', () => {
  const ust = pencereler(sorgu(SECIM)).filter((p) => p.kolon === 'l.last_sent_at' && p.op.startsWith('>'));
  assert.equal(ust.length, 1, 'last_sent_at için tek üst sınır olmalı');
  assert.equal(ust[0].gun, 14);
});

test('alt sınır değişmedi: son temastan 3 gün geçmeden takip yok (Law 1 günde 1 dokunuş tarafı)', () => {
  const alt = pencereler(sorgu(SECIM)).filter((p) => p.kolon === 'l.last_sent_at' && p.op.startsWith('<'));
  assert.deepEqual(alt.map((p) => p.gun), [3]);
});

// Eşleşmesi gerekenler + gerekmeyenler (kırmızı örnek: 20 ve 27 gün eski kodda SEÇİLİYORDU)
const KULLIYAT = [
  [{ sonGonderim: 2 }, false, '2 gün: çok erken'],
  [{ sonGonderim: 3 }, false, '3 gün: sınır, kesin büyük'],
  [{ sonGonderim: 4 }, true, '4 gün: pencerede'],
  [{ sonGonderim: 13 }, true, '13 gün: pencerede'],
  [{ sonGonderim: 14 }, false, '14. gün = nurture ya da close, otomatik takip yok'],
  [{ sonGonderim: 15 }, false, '15 gün: Law 6 dışı'],
  [{ sonGonderim: 20 }, false, '20 gün: eski 30 günlük pencerede seçiliyordu'],
  [{ sonGonderim: 27 }, false, '"No day 27, follow up" — dersin kendi örneği'],
  [{ sonGonderim: 29 }, false, '29 gün: eski pencerede seçiliyordu'],
  [{ sonGonderim: 8, sonCevap: 1 }, false, 'dün cevap vermiş: 3 gün beklenir'],
  [{ sonGonderim: 8, sonCevap: 5 }, true, '5 gün önce cevap, 8 gün önce temas'],
];
for (const [lead, beklenen, neden] of KULLIYAT) {
  test(`seçim · ${neden}`, () => assert.equal(secilirMi(sorgu(SECIM), lead), beklenen));
}

test('taslak mükerrer koruması (3 gün) dokunulmadı', () => {
  assert.deepEqual(pencereler(sorgu(TASLAK)).map((p) => `${p.kolon}${p.op}${p.gun}`), ['m2.created_at>3']);
});

test('sticky not dersi ve 14 günü anıyor (ölü metin yok)', () => {
  const not = d.nodes.find((n) => n.type === 'n8n-nodes-base.stickyNote').parameters.content;
  assert.match(not, /JyW8M2wX/);
  assert.match(not, /14 days/);
  assert.doesNotMatch(not, /30 days/);
});
