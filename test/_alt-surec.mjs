// Süre sınırlı alt süreç (DKS-KUYRUK #63 · Ö2). Dayanak: Loops For Agentic Systems (01M3RZF8) 00-ALTYAZI-yerel.vtt:532-535
// «you can set a max number of iterations or the max number of tokens. That will create a boundary in terms of execution».
// Ölçüm (19 Eki, plan-anlik/20261019-TEST-DUZELTME/SONUC.md EK): spawnSync süre sınırı olmadan, çocuk bitse de stdout'u tutan
// torun yaşadıkça bekler (8,1 sn = torunun ömrü; ömür sonsuzsa asılma). Sınırda status 0 dönebilir (error ETIMEDOUT), bu yüzden
// süre aşımı burada anlaşılır hata olarak fırlatılır; testin iddiaları ayrıca sonucu okur.
import { spawnSync } from 'node:child_process';

export const SURE_MS = 120_000;

export function sinirliSpawnSync(komut, arg, secenek = {}, sureMs = SURE_MS) {
  const r = spawnSync(komut, arg, { maxBuffer: 64 * 1024 * 1024, ...secenek, timeout: sureMs, killSignal: 'SIGKILL' });
  if (r.error && r.error.code === 'ETIMEDOUT') {
    const ad = arg.filter((x) => typeof x === 'string' && x.length <= 80).join(' ');
    throw new Error(`alt süreç ${sureMs / 1000} sn süre sınırını aştı (asılma): ${komut} ${ad}`.trim());
  }
  return r;
}
