#!/usr/bin/env node
/**
 * ═══════════════════════════════════════════════════════════════════════════
 * SKILL YÜKLEYİCİ — motoru Recla'nın İÇİNE koyar
 * ---------------------------------------------------------------------------
 * `0045_skill_registry.sql` iki tablo yarattı ve ikisi de BOŞ kaldı.
 * Yani motor dosyaları diskte duruyordu ama Recla onları GÖRMÜYORDU.
 * Bu script o boşluğu kapatır: motor dosyalarını bölüm bölüm ayırıp
 * `skill_chunks`'a yazar. Edge Function artık gömülü prompt yerine
 * BURAYA bakar — motor değişince ürün de değişir, yeniden deploy gerekmez.
 *
 * KULLANIM
 *   DATABASE_URL=postgres://…  node supabase/skill-yukle.mjs <motor-klasörü> [--canli]
 *
 *   varsayılan: PROVA — ne yükleneceğini yazar, hiçbir şey yazmaz
 *   --canli   : gerçekten yükler ve sürümü 'active' yapar
 *
 * NASIL BÖLÜYOR
 *   Her `##`/`###` başlığı bir parça. Başlıktan `§3.6` gibi bölüm numarası,
 *   metinden tür (gate/procedure/example/text) ve motor (offer/outreach/…)
 *   çıkarılır. Böylece çalışma anında "bana §3.6 kapısını ver" denebilir.
 *
 * ⚠️ YALNIZ KENDİ YAZDIĞIMIZ MOTOR DOSYALARI YÜKLENİR.
 *    Başka bir kaynaktan alınmış metin bu tabloya konmaz.
 * ═══════════════════════════════════════════════════════════════════════════
 */
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative, basename } from 'node:path';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';

const KOK   = process.argv[2];
const CANLI = process.argv.includes('--canli');
const DB    = process.env.DATABASE_URL;

if (!KOK) {
  console.error('kullanım: node supabase/skill-yukle.mjs <motor-klasörü> [--canli]');
  process.exit(2);
}
if (!DB) { console.error('✗ DATABASE_URL yok.'); process.exit(1); }

const sql = (q) =>
  execFileSync('psql', [DB, '-v', 'ON_ERROR_STOP=1', '-Atq', '-c', q],
               { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 }).trim();
const tirnak = (s) => "'" + String(s ?? '').replace(/'/g, "''") + "'";
const hash   = (s) => createHash('sha256').update(s).digest('hex');

// ── motor eşlemesi: dosya adından hangi motora ait olduğunu çıkar ──────────
const MOTOR = [
  [/teklif/i,                 'offer'],
  [/lead|liste/i,             'list'],
  [/outreach/i,               'outreach'],
  [/gorusme|görüşme|karar/i,  'call'],
  [/teslim/i,                 'delivery'],
  [/olcum|ölçüm/i,            'measure'],
  [/cerceve|çerçeve/i,        'frame'],
  [/prototip/i,               'prototype'],
  [/swarm|surumotor|yonetisim|yönetişim/i, 'swarm'],
  [/hukuk|legal|iys|kvkk/i,   'legal'],
];
function motorBul(dosya, baslik, govde) {
  for (const [re, m] of MOTOR) if (re.test(dosya)) return m;
  const b = (baslik + ' ' + govde).toLowerCase();
  if (/i̇ys|mersis|m\.\d|yönetmelik|tacir|esnaf/.test(b)) return 'legal';
  if (/teklif|fiyat|taban|pricing/.test(b))              return 'offer';
  if (/outreach|mesaj|takip|cadence/.test(b))            return 'outreach';
  if (/görüşme|itiraz|spin/.test(b))                     return 'call';
  return 'meta';
}

// ── tür: kapı mı, prosedür mü, örnek mi ───────────────────────────────────
function turBul(baslik, govde) {
  const t = baslik + '\n' + govde;
  if (/⛔|KAPI|kapı geçilmeden|geçilmez|başlatılmaz|yasak/i.test(t))     return 'gate';
  if (/^\s*\d+\.\s|→|```|\| *---|adım|prosedür|sıra/im.test(govde))       return 'procedure';
  if (/örnek|kurgu|vaka/i.test(baslik))                                   return 'example';
  return 'text';
}

// ── dosyaları topla ────────────────────────────────────────────────────────
function dosyalar(dir, biriktir = []) {
  for (const ad of readdirSync(dir)) {
    const p = join(dir, ad);
    if (statSync(p).isDirectory()) dosyalar(p, biriktir);
    else if (ad.endsWith('.md')) biriktir.push(p);
  }
  return biriktir;
}

// ── başlıklardan parça çıkar ───────────────────────────────────────────────
function parcala(metin, dosyaAdi) {
  const satirlar = metin.split('\n');
  const parcalar = [];
  let cari = null;
  for (const s of satirlar) {
    const m = s.match(/^(#{2,4})\s+(.*)$/);
    if (m) {
      if (cari) parcalar.push(cari);
      const baslik = m[2].replace(/[*`]/g, '').trim();
      const bolum  = (baslik.match(/§?\s*(\d+(?:\.\d+)*[A-Z]?)/) || [])[1] || null;
      cari = { baslik, bolum, govde: [] };
    } else if (cari) {
      cari.govde.push(s);
    }
  }
  if (cari) parcalar.push(cari);

  return parcalar
    .map(p => ({ ...p, govde: p.govde.join('\n').trim() }))
    .filter(p => p.govde.length > 40)                  // başlık-altı boş bölümleri at
    .map(p => {
      const kanit = (p.govde.match(/\[KANIT\]/g) || []).length;
      return {
        doc: dosyaAdi,
        section: p.bolum ? '§' + p.bolum : p.baslik.slice(0, 40),
        heading: p.baslik.slice(0, 200),
        body: p.govde,
        kind: turBul(p.baslik, p.govde),
        engine: motorBul(dosyaAdi, p.baslik, p.govde),
        step: p.bolum ? p.bolum : null,
        evidence_count: kanit,
        token_estimate: Math.ceil(p.govde.length / 3.6),   // TR için ~3.6 karakter/token
        sha256: hash(p.govde),
      };
    });
}

// ── çalıştır ───────────────────────────────────────────────────────────────
const dosyaListesi = dosyalar(KOK);
let tum = [];
for (const f of dosyaListesi) {
  const metin = readFileSync(f, 'utf8');
  tum = tum.concat(parcala(metin, relative(KOK, f)));
}

const surum = basename(KOK) + '@' + new Date().toISOString().slice(0, 10);
const butunHash = hash(tum.map(p => p.sha256).sort().join(''));
const kanitToplam = tum.reduce((a, p) => a + p.evidence_count, 0);

console.log('════════════════════════════════════════════════════════════');
console.log(' SKILL YÜKLEYİCİ  [mod: ' + (CANLI ? 'CANLI' : 'PROVA') + ']');
console.log('════════════════════════════════════════════════════════════');
console.log('  sürüm      : ' + surum);
console.log('  dosya      : ' + dosyaListesi.length);
console.log('  parça      : ' + tum.length);
console.log('  [KANIT]    : ' + kanitToplam);
console.log('  ~token     : ' + tum.reduce((a, p) => a + p.token_estimate, 0).toLocaleString('tr-TR'));
console.log('');
const say = (alan) => Object.entries(tum.reduce((a, p) => (a[p[alan]] = (a[p[alan]] || 0) + 1, a), {}))
  .sort((x, y) => y[1] - x[1]).map(([k, v]) => `${k}=${v}`).join(' · ');
console.log('  tür        : ' + say('kind'));
console.log('  motor      : ' + say('engine'));

const kapilar = tum.filter(p => p.kind === 'gate');
console.log('');
console.log('  KAPILAR (' + kapilar.length + ') — çalışma anında bunlar sorgulanacak:');
for (const k of kapilar.slice(0, 12)) console.log('    ' + k.section.padEnd(8) + k.heading.slice(0, 62));
if (kapilar.length > 12) console.log('    … +' + (kapilar.length - 12));

if (!CANLI) {
  console.log('');
  console.log('  PROVA BİTTİ — hiçbir şey yazılmadı.');
  console.log('  Yüklemek için:  node supabase/skill-yukle.mjs ' + KOK + ' --canli');
  process.exit(0);
}

// ── yaz ────────────────────────────────────────────────────────────────────
console.log('\n▸ yükleniyor…');
const vid = sql(`
  insert into skill_versions (version, source_sha256, doc_count, chunk_count, evidence_count, status, notes)
  values (${tirnak(surum)}, ${tirnak(butunHash)}, ${dosyaListesi.length}, ${tum.length},
          ${kanitToplam}, 'staged', 'skill-yukle.mjs')
  on conflict (version) do update
    set source_sha256 = excluded.source_sha256, doc_count = excluded.doc_count,
        chunk_count = excluded.chunk_count, evidence_count = excluded.evidence_count,
        status = 'staged', ingested_at = now()
  returning id;`).split('\n')[0];

sql(`delete from skill_chunks where version_id = '${vid}'::uuid;`);

const PAKET = 40;
for (let i = 0; i < tum.length; i += PAKET) {
  const dilim = tum.slice(i, i + PAKET);
  const degerler = dilim.map(p =>
    `('${vid}'::uuid, ${tirnak(p.doc)}, ${tirnak(p.section)}, ${tirnak(p.heading)},
      ${tirnak(p.body)}, ${tirnak(p.kind)}, ${tirnak(p.engine)}, ${tirnak(p.step)},
      ${p.evidence_count}, ${p.token_estimate}, ${tirnak(p.sha256)})`).join(',\n');
  sql(`insert into skill_chunks
        (version_id, doc, section, heading, body, kind, engine, step,
         evidence_count, token_estimate, sha256)
       values ${degerler};`);
  process.stdout.write(`\r  ${Math.min(i + PAKET, tum.length)}/${tum.length}`);
}
console.log('');

// tek aktif sürüm — kısmi tekil indeks bunu zorluyor
sql(`update skill_versions set status = 'retired', retired_at = now()
      where status = 'active' and id <> '${vid}'::uuid;`);
sql(`update skill_versions set status = 'active', activated_at = now()
      where id = '${vid}'::uuid;`);

const kontrol = sql(`select count(*)||' parça · '||count(*) filter (where kind='gate')||' kapı'
                     from skill_chunks where version_id = '${vid}'::uuid;`);
console.log('\n════ YÜKLENDİ ════  ' + kontrol);
console.log('  Recla artık motoru veritabanından okuyor. Motor değişince');
console.log('  bu scripti tekrar çalıştır — yeniden deploy gerekmez.');
