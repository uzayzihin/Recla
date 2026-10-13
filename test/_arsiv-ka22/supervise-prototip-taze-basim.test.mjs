// KA22 · DKS §AD arşivi (12 Eki 2026): eski düzeni/bayt eşitliğini sınayan alt testler. Varsayılan koşu taramaz.
// Elle: node --test test/_arsiv-ka22/supervise-prototip-taze-basim.test.mjs · eşleme: test/_arsiv-ka22/ESLEME.md · kaynak: test/supervise-prototip.test.mjs
// Supervise pilot prototipi: /supervise/pilot/prototip basılı sayfaları üreticinin taze basımına eşit ve kapıları tutuyor.
//   node --test test/supervise-prototip.test.mjs
//
// Neden (27 Eyl 2026): kullanıcı "pilot başlasaydı ne üretecektik" sayfasını bizim sitede istedi. Sayfa Supervise'ın cümlelerini
// taşır; kurulmamış kurulmuş gösterilmez (XJUqWH34:15), kopya dizine girmez (scUvUjUp: noindex,follow), kişi adı/e-posta/telefon
// ve fiyat yoktur, site haritası ve llms.txt prototipi anmaz (izin kaydı askıda; test/vaka-askida.test.mjs).
// Üretici: tools/kur/kur_prototip.py (kırmızı/yeşil örnekleri --sina'da). Bu dosya basılı çıktıyı okur.
// Ölçüm dosyaları ve müşteri kaydı depo dışında (RECLA_OLCUM_KOK); yoksa üreticiye bağlı testler atlanır, basılı sayfa testleri koşar.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync, mkdtempSync, rmSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import os from 'node:os';
import path from 'node:path';

const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const DIZIN = path.join(KOK, 'supervise', 'pilot', 'prototip');
const SAYFA = ['index', 'kosgeb-danismanligi', 'ar-ge-merkezi-danismanligi', 'tasarim-merkezi-danismanligi', 'teknopark-danismanligi'];
const BANT = 'ÖRNEK · pilot başlasaydı üretilecekler · canlı sitenizde değil';
const OLCUM_KOK = process.env.RECLA_OLCUM_KOK || path.join(os.homedir(), 'Documents', '$');
const GIRDI_VAR = existsSync(path.join(OLCUM_KOK, 'Robotlar', 'kurulum', 'kayit', '20260922-2206-geo-supervise', 'olcum.md'))
  && existsSync(path.join(OLCUM_KOK, 'Bilinc', 'recla', 'musteriler', 'supervise.md'));
// Supervise deposunun salt okunmuş klonu (git clone --depth 1; depo dışı). Varsa sayfadaki her Supervise cümlesi ve depo
// ölçümü (sürüm, tarih, llms.txt, JSON-LD, metasız sayfa, dil, robots) klonda yeniden ölçülür (öz-denetim 27 Eyl K2/K3).
const KLON = process.env.SUPERVISE_KLON || '/private/tmp/claude-502/supervise-okuma/supervise';
const oku = (s) => readFileSync(path.join(DIZIN, s + '.html'), 'utf8');
const gorunen = (s) => s.replace(/<script[\s>][\s\S]*?<\/script>/g, ' ').replace(/<style[\s>][\s\S]*?<\/style>/g, ' ')
  .replace(/<code class="k">[\s\S]*?<\/code>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/&#x27;|&#39;/g, "'").replace(/\s+/g, ' ');


test('basılı sayfalar taze basıma bayt eşit', { skip: !GIRDI_VAR && 'ölçüm dosyası ya da müşteri kaydı yok' }, () => {
  const t = mkdtempSync(path.join(os.tmpdir(), 'prototip-'));
  try {
    const r = spawnSync('python3', [path.join(KOK, 'tools', 'kur', 'kur_prototip.py')], { encoding: 'utf8', env: { ...process.env, RECLA_HEDEF: t } });
    assert.equal(r.status, 0, r.stdout + r.stderr);
    for (const s of SAYFA) {
      assert.equal(readFileSync(path.join(t, 'supervise', 'pilot', 'prototip', s + '.html'), 'utf8'), oku(s), `${s} taze basımla farklı`);
    }
  } finally { rmSync(t, { recursive: true, force: true }); }
});
