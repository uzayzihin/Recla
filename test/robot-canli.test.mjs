// Canlı nabız (tools/robot/canli · fiş 20260929-1710 Aşama 1b). Kullanıcı 29 Eyl 17:58: "live olmaliyiz her salise guncellenmeli".
// Kırmızı örnekler (şef 17:58): eski olay 'koşuyor' gösterirse · maskesiz alan · gecikme ölçülmeden 'canlı' yazarsa → KIRMIZI.
// Python tarafı (olay · kanca · gözcü · koşan · bugün) tools/robot/canli/canli_test.py; burada koşturulur.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, mkdtempSync, rmSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import os from 'node:os';
import path from 'node:path';

const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const C = require(path.join(KOK, 'tools/robot/canli/canli.js'));
const JS = readFileSync(path.join(KOK, 'tools/robot/canli/canli.js'), 'utf8');
const SQL = readFileSync(path.join(KOK, 'tools/robot/canli/goc-taslak.sql'), 'utf8');

const T0 = 1790700000000;
function nabiz(ek = {}) {
  return Object.assign({
    anahtar: 'recla', surum: 1, gonderim: T0, z_son: T0 - 300, aralik_ms: 1000, n: 3, sinif: { H3: 3, H1: 2 }, arac_bugun: 14000,
    kosan: { olcum: T0, esik_sn: 300, tanim: 2, surec: 'proje_dizini', bosta: 2, oteki_hesap: { surec: 3, dokum: 'okunamaz_izin' },
      sayim: { lider: 1, cip: 1, diger: 0, is_akisi: 0, alt_ajan: 0, onay: 1 },
      liste: [{ tur: 'cip', rol: 'site', son_sn: 290, o: 5 }, { tur: 'onay', rol: null, son_sn: 3600, o: 6 },
        { tur: 'lider', rol: null, son_sn: 2, o: 7 }] },
    bugun: { olcum: T0, gun: '2026-09-29', tanim: 2, dokum: 'okundu', sayim: { yazilan_mesaj: 55 } },
    gecikme: { ornek: 3, p50: 300, p95: 500 }, butce: { ay_satir: 10, sinir: 600000, kip: 'tam' }
  }, ek);
}
function bagli() { const d = C.yeni(); d.baglanti = true; return d; }

test('canlı: gecikme ölçülmeden "canlı" yazılmaz (KIRMIZI örnek)', () => {
  const d = bagli();
  C.al(d, nabiz({ n: 0 }), T0 + 100);                       // olaysız nabız: örnek yok
  assert.equal(C.gorunum(d, T0 + 200).durum, 'olculuyor', 'KIRMIZI: ölçülmemiş gecikmeyle canlı dendi');
  C.al(d, nabiz({ gonderim: T0 + 1 }), T0 + 400, true);     // ilk okuma (bağlanınca verilen son nabız): örnek sayılmaz
  assert.equal(C.gorunum(d, T0 + 500).gecikme.ornek, 0);
  assert.notEqual(C.gorunum(d, T0 + 500).durum, 'canli');
  C.al(d, nabiz({ gonderim: T0 + 2 }), T0 + 400);           // canlı gelen olaylı nabız: örnek 700 ms
  const g = C.gorunum(d, T0 + 500);
  assert.equal(g.durum, 'canli');
  assert.deepEqual([g.gecikme.ornek, g.gecikme.p95], [1, 700]);
});

test('canlı: bağlantı yoksa ya da akış durduysa "canlı" yok, koşan listesi boşalır (onay hariç)', () => {
  const d = bagli();
  C.al(d, nabiz(), T0 + 100);
  const kopuk = C.gorunum(d, T0 + (C.DURGUN_SN + 1) * 1000);   // bağlantı açık ama 40 sn yeni nabız yok: akış durdu
  assert.equal(kopuk.durum, 'durgun');
  assert.deepEqual(kopuk.kosan.map((x) => x.tur), ['onayını bekliyor']);
  d.baglanti = false;
  assert.equal(C.gorunum(d, T0 + 200).durum, 'baglanti_yok');
});

test('canlı: yoklamada aynı nabız tekrar gelir, gecikme örneği şişmez (KIRMIZI örnek)', () => {
  const d = bagli();
  C.al(d, nabiz({ gonderim: T0 + 1 }), T0 + 100);
  for (let i = 0; i < 5; i++) C.al(d, nabiz({ gonderim: T0 + 1 }), T0 + 1100 + i * 1000);   // 1 sn yoklama, nabız aynı
  const g = C.gorunum(d, T0 + 6000);
  assert.equal(g.gecikme.ornek, 1, 'KIRMIZI: aynı nabız her yoklamada yeni örnek sayıldı');
  assert.equal(g.gecikme.p50, 400);
  assert.equal(d.tekrar, 5);
});

test('canlı: ziyaretçi saati kaynaktan > 2 sn saparsa Date başlığıyla düzeltilir, altında dokunulmaz', () => {
  const d = C.yeni();
  assert.equal(C.saatFarki(d, T0, T0 + 300), 0, '1 sn çözünürlükte küçük fark düzeltilmez');
  const e = C.yeni();
  for (let i = 0; i < 3; i++) C.saatFarki(e, T0 + i * 1000, T0 + i * 1000 - 60000);   // ziyaretçi saati 60 sn geri
  assert.equal(e.fark, 60500);
  assert.equal(C.saatFarki(C.yeni(), NaN, T0), 0, 'Date başlığı yoksa fark yok');
});

test('canlı: yoklama aralığı taze akışta 1 sn, durgunda 5 sn, bağlantısızda 10 sn', () => {
  const d = bagli();
  assert.equal(C.aralik(d, T0), 5000, 'nabız yokken 1 sn yoklanmaz');
  C.al(d, nabiz({ gonderim: T0 + 1 }), T0 + 100);
  assert.equal(C.aralik(d, T0 + 1000), 1000);
  assert.equal(C.aralik(d, T0 + (C.DURGUN_SN + 1) * 1000), 5000);
  d.baglanti = false;
  assert.equal(C.aralik(d, T0 + 1000), 10000);
});

test('canlı: bağlantı yokken eski görüntünün "onay bekliyor" satırı da "şu an" listesinde durmaz (KIRMIZI örnek)', () => {
  const d = C.yeni();
  C.al(d, nabiz({ gonderim: T0 + 1 }), T0 + 1, true);                 // basılı görüntü, bağlantı yok
  assert.deepEqual(C.gorunum(d, T0 + 60000).kosan.map((x) => x.kod), ['onay'], 'taze görüntüde onay kalır');
  assert.deepEqual(C.gorunum(d, T0 + 48 * 60000).kosan, [], 'KIRMIZI: 48 dk eski görüntü "şu an onay bekliyor" dedi');
});

test('canlı: ölçüm saati tarihli yazılır (basılı biçim), binlik ayırıcı dilde', () => {
  const ms = Date.UTC(2026, 8, 29, 16, 23, 49);                      // 19:23:49 +03:00
  assert.match(C.saat(ms, 0), /^29 Eyl \d\d:23:49$/);
  assert.match(C.saat(ms, 1), /^Sep 29, \d\d:23:49$/);
});

test('canlı: eski olay "koşuyor" gösterilmez (KIRMIZI örnek)', () => {
  const d = bagli();
  C.al(d, nabiz(), T0 + 100);
  const taze = C.gorunum(d, T0 + 1000);
  assert.ok(taze.kosan.some((x) => x.rol === 'Site Robotu'), 'taze çip satırı görünmeli (290 sn)');
  const eski = C.gorunum(d, T0 + 15000);                    // 290 + 15 = 305 sn ≥ 300
  assert.ok(!eski.kosan.some((x) => x.rol === 'Site Robotu'), 'KIRMIZI: 300 sn\'yi geçen satır hâlâ koşuyor gösterildi');
  assert.ok(eski.kosan.some((x) => x.tur === 'onayını bekliyor'), 'onay bekleyen yaşından bağımsız kalır');
});

test('canlı: maskesiz alan işlenmez, sözlük dışı kod ████ (KIRMIZI örnek)', () => {
  const kirli = [
    nabiz({ sinif: { 'rm -rf /Users/x': 1 } }),
    nabiz({ kosan: Object.assign({}, nabiz().kosan, { liste: [{ tur: 'Hanife Hanım', rol: null, son_sn: 1, o: 1 }] }) }),
    nabiz({ z_son: '2026-09-29 /Users/x' }),
    nabiz({ gecikme: { ornek: 'çok', p50: 1, p95: 2 } }),
    nabiz({ anahtar: 'baska' }),
    nabiz({ bugun: { olcum: T0, sayim: { 'ayse@firma.com': 1 } } })
  ];
  for (const k of kirli) {
    const d = bagli();
    C.al(d, k, T0 + 10);
    assert.equal(d.nb, null, 'KIRMIZI: kirli nabız işlendi: ' + JSON.stringify(k).slice(0, 80));
    assert.equal(d.red, 1);
  }
  const d = bagli();
  C.al(d, nabiz({ kosan: Object.assign({}, nabiz().kosan, { liste: [{ tur: 'cip', rol: 'uydurma-rol', son_sn: 1, o: 1 }] }) }), T0 + 10);
  assert.equal(C.gorunum(d, T0 + 20).kosan[0].rol, C.GIZLI, 'sözlük dışı rol kodu ████ basılmalı');
});

test('canlı: istemci yalnız textContent kullanır, görünürlükle abone olur, çözünürlüğü dürüst yazar', () => {
  assert.doesNotMatch(JS, /innerHTML|outerHTML|insertAdjacentHTML|document\.write/);
  assert.match(JS, /visibilitychange/);
  assert.match(JS, /sn'de bir güncellenir/);
  assert.match(JS, /hepAcik YALNIZ yerel ölçüm/);
});

test('canlı: göç taslağı RLS + anon yalnız okur + yazıcı yalnız service_role + tek satır + Realtime yayını', () => {
  assert.match(SQL, /enable row level security/);
  assert.match(SQL, /revoke all on public\.robot_canli_nabiz from anon, authenticated/);
  assert.doesNotMatch(SQL, /grant (insert|update|delete|all)[^;]*to anon/i);
  assert.match(SQL, /grant execute on function public\.robot_canli_yaz\(jsonb\) to service_role/);
  assert.match(SQL, /revoke all on function public\.robot_canli_yaz\(jsonb\) from public, anon, authenticated/);
  assert.match(SQL, /anahtar\s+text primary key check \(anahtar = 'recla'\)/);
  assert.match(SQL, /on conflict \(anahtar\) do update/);
  assert.match(SQL, /alter publication supabase_realtime add table public\.robot_canli_nabiz/);
  assert.match(SQL, /\(s->>'son_sn'\)::numeric >= 300/, 'SQL yazıcısı da eski koşanı reddetmeli');
  assert.match(SQL, /ROLLBACK/);
});

test('canlı: Python sınaması (olay · kanca · gözcü · koşan · bugün) yeşil', () => {
  const tmp = mkdtempSync(path.join(os.tmpdir(), 'canli-test-'));
  try {
    const r = spawnSync('python3', ['tools/robot/canli/canli_test.py'], { cwd: KOK, encoding: 'utf8',
      env: { ...process.env, TMPDIR: tmp }, timeout: 300000 });
    assert.equal(r.status, 0, `canli_test.py kırmızı:\n${(r.stderr || '').slice(-3000)}`);
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
});
