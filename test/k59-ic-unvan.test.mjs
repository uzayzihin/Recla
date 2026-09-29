// =============================================================================
// K59 iç unvan kapısı · kullanıcı 29 Eyl 02:43 (form cevabı, birebir): "Müşteri sayfasından çıksın (Recommended)"
// Ders kararı: Bilinc/orkestra/plan-anlik/20260929-K59-ISIM-METINLERI-KARAR.md (K59a-d). Müşterinin gördüğü her izli dosyada
// (HTML sayfaları, /app, sohbet sistemi metni, api, llms.txt) iç unvanlar 0: The First Systemized · orkestra şefi · savaş lordu ·
// MONEY IN ATTACK (+ EN "conductor", "warlord"; şef eki 29 Eyl). Üçüncü taraf adları istisnası: k59_metin.DIS_AD.
// Logo altında kampüs adı ("Strategic Marketing · …", portallar dahil) da 0: k59_metin.LOGO_ESKI (denetçi @2930f77 S5). Sayaç ve dönüştürücü tek yerde: tools/kur/k59_metin.py. İç belgeler (Bilinc, Robotlar) depoda değil.
//   node --test test/k59-ic-unvan.test.mjs
// =============================================================================
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const KOK = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const ARAC = path.join(KOK, 'tools', 'kur', 'k59_metin.py');
const kos = (...a) => spawnSync('python3', [ARAC, ...a], { cwd: KOK, encoding: 'utf8', maxBuffer: 1 << 26 });
// tarihsel kayıt (isim-gocu.test.mjs ile aynı küme) + üretici/test kaynağı (sayfa değil)
const HARIC = /^(supabase\/migrations\/|docs\/|outputs\/|n8n-workflows\/_eski\/|implementation_|infra\/teshis|tools\/|test\/)/;
const KAPSAM = ['*.html', 'supabase/functions/*', 'api/*', 'llms.txt', 'manifest.webmanifest', 'sw.js'];

const dosyalar = () => spawnSync('git', ['ls-files', '--', ...KAPSAM], { cwd: KOK, encoding: 'utf8', maxBuffer: 1 << 26 })
  .stdout.split('\n').filter((f) => f && !HARIC.test(f));

test('k59_metin --sina: her unvan sayılır, dönüşüm beklenen metni verir, bilinmeyen geçiş silinmez', () => {
  const r = kos('--sina');
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /kırmızı 0$/m);
});

test('müşteri dosyaları: iç unvan 0 (ham metin)', () => {
  const d = dosyalar();
  assert.ok(d.length > 80, `taranan dosya ${d.length}`);
  assert.ok(d.includes('supabase/functions/claude-proxy/index.ts') && d.includes('app/index.html'), 'proxy ve /app kapsamda değil');
  const r = kos('--say', ...d);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /^kalan iç unvan: 0$/m);
});

test('müşteri dosyaları: iç unvan 0 (etiketler sökülünce, bölünmüş yazım)', () => {
  const r = kos('--say', '--etiketsiz', ...dosyalar());
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /^kalan iç unvan: 0$/m);
});
