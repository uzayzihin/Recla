#!/usr/bin/env node
// GEO System Builder · koşu defteri komutu: motor kapısını (motor-kapisi.mjs KosuDefteri) koşu yoluna bağlar.
// Defter koşu dizininde `defter.json`; kayıt sunucusu da aynı defteri okur (kapalı motorun dökümünü yazmaz) ve sayfadaki
// zincir engel görünce `/engel` adresine gider (defter kendiliğinden kapanır). Ajan her zincirden ÖNCE `izin` sorar.
//   node geo/system-builder/kosu.mjs izin <kayit> <motor>          → çıkış 0 "İZİN" · 3 "DUR: <sebep>"
//   node geo/system-builder/kosu.mjs gonderildi <kayit> <motor>    → hız sayacına bir gönderim
//   node geo/system-builder/kosu.mjs gozlem <kayit> <motor> [--url U] [--metin-dosya F] [--tur T]  → engel varsa kapatır, çıkış 3
//   node geo/system-builder/kosu.mjs durum <kayit>                 → defter özeti (JSON)
//   Hesap gerektiren motor (semrush-ai-search) yalnız `--hesap <motor>` ile açılmış defterde sorulur; hesabı kullanıcı açar.
import { readFileSync, writeFileSync, existsSync, realpathSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { KosuDefteri, ENGEL_KALIPLARI } from './motor-kapisi.mjs';

export const defterYolu = (kok) => path.join(kok, 'defter.json');
export function defterOku(kok) {
  const y = defterYolu(kok);
  return existsSync(y) ? KosuDefteri.fromJSON(JSON.parse(readFileSync(y, 'utf8'))) : new KosuDefteri(6);
}
export function defterYaz(kok, d) { writeFileSync(defterYolu(kok), JSON.stringify(d, null, 1)); }

const TURLER = new Set(ENGEL_KALIPLARI.map((k) => k.tur));
/** Türü bilinen engeli (sayfanın kendi tespiti) deftere işler. Bilinmeyen tür kaydedilmez. */
export function engelIsle(kok, motor, tur, url = '') {
  if (!TURLER.has(tur)) return false;
  const d = defterOku(kok);
  if (!d.kapali.has(motor)) {
    d.kapali.set(motor, { engel: tur, t: Date.now(), url });
    d.olay.push({ motor, engel: tur, t: new Date().toISOString(), url: String(url).slice(0, 120) });
    defterYaz(kok, d);
  }
  return true;
}

// doğrudan çalıştırıldı mı: gerçek yollar karşılaştırılır (macOS /var → /private/var bağlantısında file:// eşitliği tutmuyordu)
if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [komut, kayit, motor, ...a] = process.argv.slice(2);
  const kok = path.resolve(kayit || '.');
  const sec = (ad) => (a.includes(ad) ? a[a.indexOf(ad) + 1] : null);
  const d = defterOku(kok);
  if (a.includes('--hesap')) { d.hesaplar.add(sec('--hesap')); defterYaz(kok, d); }
  if (komut === 'izin') {
    const r = d.izinVar(motor);
    console.log(r.izin ? 'İZİN' : `DUR: ${r.sebep}`);
    process.exitCode = r.izin ? 0 : 3;   // exit() borudaki çıktıyı yazılmadan keser
  } else if (komut === 'gonderildi') {
    d.gonderildi(motor); defterYaz(kok, d); console.log('kaydedildi');
  } else if (komut === 'gozlem') {
    const tur = sec('--tur');
    if (tur) { const ok = engelIsle(kok, motor, tur, sec('--url') || ''); console.log(ok ? `DUR: ${tur}` : 'bilinmeyen tür'); process.exitCode = ok ? 3 : 2; }
    else {
    const metin = sec('--metin-dosya') ? readFileSync(sec('--metin-dosya'), 'utf8') : '';
    const engel = d.gozlem(motor, { url: sec('--url') || '', metin });
    defterYaz(kok, d);
    console.log(engel ? `DUR: ${d.kapali.get(motor).engel}` : 'temiz');
    process.exitCode = engel ? 3 : 0;
    }
  } else if (komut === 'durum') {
    console.log(JSON.stringify(d.toJSON(), null, 1));
  } else {
    console.error('komut: izin | gonderildi | gozlem | durum');
    process.exitCode = 2;
  }
}
