// Süre sınırlı alt süreç (DKS-KUYRUK #63 · Ö2). Dayanak: Loops For Agentic Systems (01M3RZF8) 00-ALTYAZI-yerel.vtt:532-535
// «you can set a max number of iterations or the max number of tokens. That will create a boundary in terms of execution».
// Ölçüm (19 Eki, plan-anlik/20261019-TEST-DUZELTME/SONUC.md EK): spawnSync süre sınırı olmadan, çocuk bitse de stdout'u tutan
// torun yaşadıkça bekler (8,1 sn = torunun ömrü; ömür sonsuzsa asılma). Sınırda status 0 dönebilir (error ETIMEDOUT), bu yüzden
// süre aşımı burada anlaşılır hata olarak fırlatılır; testin iddiaları ayrıca sonucu okur.
import { spawnSync } from 'node:child_process';

// 300 sn (EK 3 ölçümü, 19 Eki): 120 sn aşırı yükte YAVAŞ ama asılmamış çağrıyı da kesiyordu — tam takımda robot-hareket --sina
// (yüksüz 13-26 sn) yük 132'de 125 sn'yi aştı, aynı koşuda sözlük testi 8 → 45 sn. 300 sn ölçülen en kötünün ~2,4 katı; asılmayı
// yine saatler değil dakikalarla sınırlar (github_araci grup_kos dosya takımı sınırı 600 sn).
export const SURE_MS = 300_000;

// deneme (EK 3, 19 Eki): tekrar-birlestirme çağrısı yük altında (3 paralel npm test) en çok 362 ms, yüksüz 72 ms sürüyor; denetçinin
// gördüğü 120 sn yavaşlık değil ARA SIRA ASILMA (yeniden üretilemedi, 60/60 sonda temiz). Tavanı büyütmek asılmayı yalnız uzatır;
// bunun yerine asılan deneme öldürülür ve yeni süreçle bir kez daha denenir. İkisi de asılırsa yine anlaşılır hata (gerçek asılma
// kırmızı kalır). Her asılmada o anki python3/xcrun süreç satırları stderr'e basılır: kök (████) bir dahaki asılmada ölçülsün.
export function sinirliSpawnSync(komut, arg, secenek = {}, sureMs = SURE_MS, deneme = 1) {
  const ad = arg.filter((x) => typeof x === 'string' && x.length <= 80).join(' ');
  for (let i = 1; ; i++) {
    const r = spawnSync(komut, arg, { maxBuffer: 64 * 1024 * 1024, ...secenek, timeout: sureMs, killSignal: 'SIGKILL' });
    if (!(r.error && r.error.code === 'ETIMEDOUT')) return r;
    process.stderr.write(`ASILMA ${i}/${deneme} · ${komut} ${ad} · ${sureMs / 1000} sn · ${new Date().toISOString()}\n${surecIzi()}\n`);
    if (i >= deneme) throw new Error(`alt süreç ${sureMs / 1000} sn süre sınırını aştı (asılma${deneme > 1 ? `, ${deneme} denemede` : ''}): ${komut} ${ad}`.trim());
  }
}

function surecIzi() {
  const p = spawnSync('ps', ['-axo', 'pid,ppid,stat,etime,%cpu,command'], { encoding: 'utf8', timeout: 10_000 });
  return (p.stdout || '').split('\n').filter((l) => /xcrun|python3?\b|Python /.test(l)).slice(0, 30).map((l) => l.slice(0, 200)).join('\n');
}
