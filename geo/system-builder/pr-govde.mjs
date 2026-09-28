#!/usr/bin/env node
// GEO System Builder · PR gövdesi üretici: gövdedeki HER sayı ve tablo ölçümden gelir, elle yazılmaz
// (denetçi #106: gövde "9+9 satır" diyordu, gerçek 12+13; "defter 2" gerçekte 4; §1'de kodda artık olmayan kalıplar duruyordu).
//   node geo/system-builder/pr-govde.mjs <kayit-dizini> [--taban origin/main] [--not not.md] [--once <sonuc.json>] > govde.md
// Kaynaklar: git (commit listesi, değişen dosyalar) · node --test (test sayıları) · test/geo-system-builder-mutasyon.mjs (kırmızı
// sınama) · kriter.mjs (ek kuralı sabitleri) · kayıt dizinindeki sonuc-onarim-oncesi.json ↔ sonuc.json (ilk koşu farkı) · tablo.md başı.
import { readFileSync, existsSync, realpathSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { FIIL_EKI, FIIL_SERBEST, HARIC } from './kriter.mjs';
import { ozet, ozetSatiri } from './isle.mjs';

const BURASI = path.dirname(fileURLToPath(import.meta.url));
const DEPO = path.resolve(BURASI, '../..');
const kos = (k, a, o = {}) => spawnSync(k, a, { encoding: 'utf8', cwd: DEPO, ...o });

/** İki sonuc.json kriter tablosu arasında değişen satırlar (soru sayısı ya da T1·T2·T3). */
export function tabloFarki(once, sonra) {
  const O = new Map(once.map((k) => [k.kod, k]));
  const tur = (k) => (k ? `${k.tur.T1}·${k.tur.T2}·${k.tur.T3}` : '—');
  return sonra.map((k) => ({ k, o: O.get(k.kod) }))
    .filter(({ k, o }) => !o || o.soru !== k.soru || tur(o) !== tur(k))
    .map(({ k, o }) => ({ kod: k.kod, ad: k.ad, once: o ? o.soru : null, sonra: k.soru, turOnce: tur(o), turSonra: tur(k) }));
}

export function govde(kayit, taban = 'origin/main', not = '', oncePath = null) {
  const sha = kos('git', ['rev-parse', '--short', 'HEAD']).stdout.trim();
  const commitler = kos('git', ['log', '--reverse', '--format=%h %s', `${taban}..HEAD`]).stdout.trim().split('\n').filter(Boolean);
  const dosyalar = kos('git', ['diff', '--stat', `${taban}...HEAD`]).stdout.trim().split('\n');
  const t = kos(process.execPath, ['--test', 'test/geo-system-builder.test.mjs']).stdout;
  const say = (ad) => Number((t.match(new RegExp(`^ℹ ${ad} (\\d+)`, 'm')) || [])[1]);
  const mut = JSON.parse(kos(process.execPath, ['test/geo-system-builder-mutasyon.mjs', '--json']).stdout);
  const [temel, ...m] = mut;
  const kirmizi = m.filter((x) => x.uygulandi && x.dusen > 0).length;
  const S = JSON.parse(readFileSync(path.join(kayit, 'sonuc.json'), 'utf8'));
  oncePath = oncePath || path.join(kayit, 'sonuc-onarim-oncesi.json');
  const fark = existsSync(oncePath) ? tabloFarki(JSON.parse(readFileSync(oncePath, 'utf8')).tablo, S.tablo) : [];
  const bas = readFileSync(path.join(kayit, 'tablo.md'), 'utf8').split('\n')[0];
  const g = S.satir.filter((x) => x.olculdu);
  const L = [];
  L.push(`## Ne`, `GEO System Builder değişikliği (ayrıntı aşağıdaki notta). Bu gövde \`geo/system-builder/pr-govde.mjs\` ile **${sha}**'da üretildi; içindeki sayıların hiçbiri elle yazılmadı.`, '');
  // not: denetçi sapmasının ADI ve ne olduğu (düz metin; sayı buraya yazılmaz, sayılar aşağıdaki ölçüm bölümlerinden gelir)
  // notun kendi "## …" başlığı vardır (sapma, v2 açıklaması …)
  if (not.trim()) L.push(not.trim(), '');
  L.push('## Commit\'ler', '', '| Commit | Konu |', '|---|---|', ...commitler.map((c) => `| ${c.slice(0, c.indexOf(' '))} | ${c.slice(c.indexOf(' ') + 1).replace(/\|/g, '\\|')} |`), '');
  L.push('## Türkçe ek kuralı (kodda şu an)',
    `- Fiil yapım eki: \`${FIIL_EKI.source}\` → gövdeden sonra gelirse sözcük o ad sayılmaz (çoğul -lar/-ler ve çıplak -la/-le ad kalır).`,
    `- Fiil türevinin kriterin kendisi olduğu serbest gövdeler: ${[...FIIL_SERBEST].map((x) => `\`${x}\``).join(' · ')}.`,
    `- Gövdeye özgü istisnalar: ${Object.entries(HARIC).map(([k, v]) => `\`${k}\` → ${v.map((x) => `-${x}`).join(', ')}`).join(' · ')}.`,
    '- Anlamı aksana bağlı gövde katlanmamış Türkçe küçültmede aranır (`{tr:\'basın\'}`); "Recla" araması "Reclaim"i saymaz.', '');
  L.push('## Ölçüm', '',
    `- Testler (\`node --test test/geo-system-builder.test.mjs\`): ${say('tests')} · geçen ${say('pass')} · düşen ${say('fail')}`,
    `- Kırmızı sınama (\`node test/geo-system-builder-mutasyon.mjs\`): **${kirmizi}/${m.length}** kırmızı · değiştirilmemiş kopya ${temel.dusen} düşen`, '',
    '| Mutasyon | Dosya | Düşen test |', '|---|---|---|', ...m.map((x) => `| ${x.ad} | \`${x.dosya}\` | ${x.uygulandi ? x.dusen : 'UYGULANMADI'} |`), '');
  L.push('## İlk koşu (düzeltilmiş kriterle yeniden sayıldı)', '',
    `Kayıt: \`${kayit.replace(/^.*\/Robotlar\//, 'Robotlar/')}\` · tablo başı: \`${bas}\``, '',
    `- ${ozetSatiri(ozet(S))} (Recla tüm geçerli koşulardan: \`isle.reclaBirlesik\`)`, '',
    `Karşılaştırma tabanına (\`${path.basename(oncePath)}\`${(() => { try { const k = JSON.parse(readFileSync(oncePath, 'utf8')).kod; return k ? `, kod ${k}` : ''; } catch { return ''; } })()}) göre değişen **bütün** kriter satırları (soru sayısı ya da T1·T2·T3):`, '',
    ...(fark.length ? ['| Kriter | Önce | Sonra | T1·T2·T3 önce → sonra |', '|---|---|---|---|'] : ['Değişen kriter satırı: **0** (ilk koşunun kriter tablosu tabanla birebir aynı).']),
    ...fark.map((f) => `| ${f.kod} ${f.ad} | ${f.once ?? '—'}/${g.length} | ${f.sonra}/${g.length} | ${f.turOnce} → ${f.turSonra} |`), '');
  L.push('## Değişen dosyalar', '', '```', ...dosyalar, '```', '', 'recla.app\'e dokunan değişiklik yok (doğrulanmış kriter 0); `geo/system-builder/` yayın dışı (`.vercelignore`). Birleştirme kullanıcıda.', '', '🤖 Generated with [Claude Code](https://claude.com/claude-code)');
  return L.join('\n') + '\n';
}

// doğrudan çalıştırıldı mı: gerçek yollar karşılaştırılır (macOS /var → /private/var bağlantısı)
if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const a = process.argv.slice(2);
  process.stdout.write(govde(path.resolve(a[0]), a.includes('--taban') ? a[a.indexOf('--taban') + 1] : 'origin/main',
    a.includes('--not') ? readFileSync(a[a.indexOf('--not') + 1], 'utf8') : '', a.includes('--once') ? path.resolve(a[a.indexOf('--once') + 1]) : null));
}
