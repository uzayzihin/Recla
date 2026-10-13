// Depo dışı disk kapısı (13 Eki · fix/ci-hermetik · DKS §AQ kalıbı "ortam yok → atlandı: N, sebep", sessiz atlama 0).
// Neden: #162 ile gelen CI (test.yml · ci-kos.mjs) RECLA_OLCUM_KOK'u olmayan bir klasöre verir; 3 Eki'deki ayrık küme ölçümünden
// sonra eklenen testlerin bir kısmı depo dışı ölçüm kökünü (kur_ortak.olcum: Robotlar · Bilinc/kartlar) ya da üreticilerin mutlak
// yollu prototip çıktısını (Documents/$/Robotlar/site/cikti/…) okuyor → CI run 38323194495'te 41 kırmızı.
// Kural: test YALNIZ CI'da (CI=true) ve gereken yol diskte yoksa atlanır; atlama sebebiyle basılır (﹣ … # ortam yok → …).
// Yerelde (CI yok) test her zaman koşar: yol yoksa eskisi gibi KIRMIZI olur, sessizce geçmez.
//   test('…', { skip: diskYok() }, () => { … })              → ölçüm kökü (kur_ortak.py:9,78-79 ile aynı türetme)
//   test('…', { skip: diskYok('Robotlar/site/cikti/x') }, …)  → ek yol (göreli = ölçüm köküne göre; mutlak yol olduğu gibi)
import { existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import os from 'node:os';
import path from 'node:path';

export const OLCUM_KOK = process.env.RECLA_OLCUM_KOK || path.join(os.homedir(), 'Documents', '$');
// Üreticilerin mutlak yolları bu makinenin köküne bağlı (tools/kur/kur_zincir_uzayzihin.py vb.); CI'da hiç yoktur.
export const MUTLAK_KOK = '/Users/thereader/Documents/$';
const CI = process.env.CI === 'true';

export function diskYok(...ek) {
  if (!CI) return false;
  const gerek = [path.join(OLCUM_KOK, 'Robotlar'), path.join(OLCUM_KOK, 'Bilinc', 'kartlar'),
    ...ek.map((e) => (path.isAbsolute(e) ? e : path.join(OLCUM_KOK, e)))];
  const yok = gerek.filter((g) => !existsSync(g));
  return yok.length ? `ortam yok → atlandı: depo dışı disk (${yok.join(' · ')}); yerelde koşar` : false;
}

// Tarayıcı (playwright) CI'da kurulu değil: tools/kur/tek_fark/srv.mjs ile aynı yerden çözülür (bu makinenin ~/.robot'u).
// Yalnız CI'da ve çözülemiyorsa atlanır; yerelde playwright yoksa test KIRMIZI kalır.
export function tarayiciYok() {
  if (!CI) return false;
  try { createRequire('/Users/thereader/.robot/node_modules/').resolve('playwright'); return false; } catch { /* aşağıda sebep */ }
  return 'ortam yok → atlandı: tarayıcı (playwright) kurulu değil; yerelde koşar';
}
