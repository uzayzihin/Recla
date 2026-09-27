// Hareket sınıf sayaçları (0088 · 29-HAREKET-ANAYASASI §2): toplayıcı ↔ göç küme eşliği ve sınıflayıcının kırmızı/yeşil sınaması.
//
// Neden (kullanıcı 27 Eyl 16:09, birebir): "uretilen hareket ayri · yapian hareket ayri · denenen hareket ayri · okunan ayri · … sadece
// uretilen hareket olamaz her sey hareket". Bu dosya dört şeyi ölçer:
//   1 · kümeler tek: tools/kur/hareket.py --sozluk-json (SINIF · SINIF_KAYNAK · ALT_KOD · TUR · ETIKET) = 0088'in CHECK'leri ve tohumu
//   2 · yazıcı sürüm 4 ekle-yalnız: greatest() · eksilme/silme tetiği · 0083 yazıcısına devir · anon'a tablo/yazıcı/proxy kapalı
//   3 · okuyucular: "yazici": 4 + "sinif" yalnız genel görünümde; oturum kimliği ve H3 araç dökümü anon'a çıkmaz
//   4 · tools/kur/hareket_sinif_test.py (Bash okuma/yapma · Türkçe gövde · ret türü · sızıntı) yalıtılmış TMPDIR ile yeşil
// (Sahte dökümlerle uçtan uca sınıf sınaması ve sızıntı testi hareket.py --sina "S1-S8": test/robot-hareket.test.mjs 2. test.)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, mkdtempSync, readdirSync, rmSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import os from 'node:os';
import path from 'node:path';

const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const oku = (f) => readFileSync(path.join(KOK, f), 'utf8');
const MIG88 = oku('supabase/migrations/0088_robot_hareket_sinif.sql');
const ortam = (tmp) => ({ ...process.env, N8N_API_KEY: '', RECLA_HAREKET_DIS: '0', TMPDIR: tmp });
const TMP = mkdtempSync(path.join(os.tmpdir(), 'hareket-sinif-test-'));
const py = (...a) => spawnSync('python3', a, { cwd: KOK, encoding: 'utf8', env: ortam(TMP) });
const SOZ = JSON.parse(py('tools/kur/hareket.py', '--sozluk-json').stdout);

function kume(metin, desen) {
  const m = metin.match(desen);
  assert.ok(m, `0088: küme okunamadı (${desen})`);
  return [...m[1].matchAll(/'([^']*)'/g)].map((x) => x[1]).sort();
}
const altKumesi = (m) => kume(m, /alt\s+text not null check \(alt in \(([\s\S]*?)\)\),/);

test('1 · 0088 kümeleri = toplayıcı (kaynak · sınıf · alt · yeni kaynak durumları); tür kümesine dokunulmaz', () => {
  assert.deepEqual(kume(MIG88, /kaynak\s+text not null check \(kaynak in \(([^)]*)\)\)/), [...SOZ.sinif_kaynak].sort());
  assert.deepEqual(kume(MIG88, /sinif\s+text not null check \(sinif in \(([\s\S]*?)\)\)/), [...SOZ.sinif].sort());
  assert.deepEqual(altKumesi(MIG88), [...SOZ.alt_kod].sort());
  assert.ok(!/robot_hareket_tur_check/.test(MIG88), '0088 tür kümesini değiştirmez (sayfa sözlüğü K51 kilidinde)');
  assert.deepEqual(kume(MIG88, /if v_k in \(([^)]*)\) then/), [...SOZ.dis_kaynak].sort());
  assert.equal(SOZ.sinif.length, 26, 'anayasa §2: H1-H26');
  // araç adı pakette 0: kaynak ve alt kümesinde YASAK kalıbına takılan değer yok (ör. "github" kaynak adı olamaz)
  const yasak = /claude|opus|sonnet|haiku|gpt|gemini|n8n|vercel|github|supabase|token|secret|session/i;
  for (const v of [...SOZ.sinif_kaynak, ...SOZ.alt_kod]) assert.ok(!yasak.test(v), v);
});

test('1 · etiket tohumu: dal_esitleme = hareket.py ETIKET (kod · TR · EN)', () => {
  const m = MIG88.match(/\('dal_esitleme', '((?:[^']|'')*)', '((?:[^']|'')*)'\)/);
  assert.ok(m);
  assert.deepEqual([m[1], m[2]], SOZ.etiket.dal_esitleme);
});

test('1 · kırmızı: alt kümesine serbest metin eklenirse eşlik kapısı yakalar', () => {
  const bozuk = MIG88.replace("check (alt in ('',", "check (alt in ('','kirlangic',");
  assert.notDeepEqual(altKumesi(bozuk), [...SOZ.alt_kod].sort());
});

test('2 · yazıcı sürüm 4: ekle-yalnız (greatest · eksilme ve silme tetiği) · 0083 yazıcısına devir · anon kapalı', () => {
  assert.match(MIG88, /set sayi = greatest\(s\.sayi, excluded\.sayi\)/);
  assert.match(MIG88, /before update or delete on robot_hareket_sinif/);
  assert.match(MIG88, /before truncate on robot_hareket_sinif/);
  assert.match(MIG88, /new\.sayi < old\.sayi/);
  assert.match(MIG88, /alter function robot_hareket_yaz\(jsonb\) rename to robot_hareket_yaz3/);
  assert.match(MIG88, /v_surum is distinct from '4' then\s+return robot_hareket_yaz3\(p_paket\)/);
  assert.match(MIG88, /revoke all on table robot_hareket_sinif from public, anon, authenticated;/);
  for (const f of ['robot_hareket_yaz\\(jsonb\\)', 'robot_hareket_yaz3\\(jsonb\\)', 'proxy_cagri_gunluk\\(integer\\)', 'robot_hareket_sinif_ozet\\(\\)']) {
    assert.match(MIG88, new RegExp(`revoke all on function ${f} from public, anon, authenticated;`), f);
    assert.ok(!new RegExp(`grant execute on function ${f} to [^;]*anon`).test(MIG88), `${f} anon'a açık`);
  }
  // hata metni değer yankılamaz (0082 kuralı): raise exception metinlerinde v_x / v_d değeri yok
  for (const r of MIG88.matchAll(/raise exception '[^']*'(, [^;]*)?;/g)) assert.ok(!/v_x->|v_d->|p_paket->/.test(r[1] || ''), r[0]);
  // chat_messages'tan yalnız usage ve rol/zaman okunur (içerik sütunu yok)
  const px = MIG88.split('create or replace function proxy_cagri_gunluk')[1].split('$$;')[0];
  assert.ok(!/content|tool_use|tool_results|thinking|owner_id|session_id|meta/.test(px), 'proxy sayacı içerik ya da sahip okuyor');
});

test('3 · okuyucular: yazici 4 · sinif yalnız genel görünümde · oturum kimliği ve H3 araç dökümü anon cevabında yok', () => {
  assert.match(MIG88, /robot_hareket_ozet_ic\(null, false, n\) \|\| jsonb_build_object\('yazici', 4, 'sinif', robot_hareket_sinif_ozet\(\)\)/);
  assert.match(MIG88, /robot_hareket_ozet_ic\(null, true, n\) \|\| jsonb_build_object\('yazici', 4, 'sinif', robot_hareket_sinif_ozet\(\)\)/);
  assert.match(MIG88, /robot_hareket_ozet_ic\(p_sahip, true, n\) \|\| jsonb_build_object\('yazici', 4\) end/);
  const oz = MIG88.split('create or replace function robot_hareket_sinif_ozet()')[1].split('$$;')[0];
  const cikti = oz.split('select jsonb_build_object(')[1];
  assert.ok(!/'oturum'/.test(cikti), 'sınıf özeti oturum kimliği basıyor');
  assert.match(oz, /s\.sinif <> 'H3'/, 'araç adı dökümü (H3 alt) anon cevabına çıkmamalı');
  assert.match(oz, /distinct on \(kaynak, oturum, gun, sinif, alt\)[\s\S]*sv desc/, 'her anahtarın en yeni sınıflayıcı sürümü');
  assert.ok(!/maliyet/.test(cikti), 'maliyet anon cevabında olmamalı');
});

test('4 · hareket_sinif_test.py: Bash okuma/yapma · Türkçe gövde · ret türü · sızıntı (TMPDIR yalıtılmış)', () => {
  const r = py('tools/kur/hareket_sinif_test.py');
  assert.equal(r.status, 0, r.stderr + r.stdout);
  assert.match(r.stderr, /Ran \d+ tests[\s\S]*OK/);
  assert.deepEqual(readdirSync(TMP), [], 'sınama geçici dosya bıraktı');
  rmSync(TMP, { recursive: true, force: true });
});
