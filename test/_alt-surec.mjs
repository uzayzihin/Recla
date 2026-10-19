// Süre sınırlı alt süreç (DKS-KUYRUK #63 · Ö2). Dayanak: Loops For Agentic Systems (01M3RZF8) 00-ALTYAZI-yerel.vtt:532-535
// «you can set a max number of iterations or the max number of tokens. That will create a boundary in terms of execution».
// Ölçüm (19 Eki, plan-anlik/20261019-TEST-DUZELTME/SONUC.md EK): spawnSync süre sınırı olmadan, çocuk bitse de stdout'u tutan
// torun yaşadıkça bekler (8,1 sn = torunun ömrü; ömür sonsuzsa asılma). Sınırda status 0 dönebilir (error ETIMEDOUT), bu yüzden
// süre aşımı burada anlaşılır hata olarak fırlatılır; testin iddiaları ayrıca sonucu okur.
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

// 300 sn (EK 3 ölçümü, 19 Eki): 120 sn aşırı yükte YAVAŞ ama asılmamış çağrıyı da kesiyordu — tam takımda robot-hareket --sina
// (yüksüz 13-26 sn) yük 132'de 125 sn'yi aştı, aynı koşuda sözlük testi 8 → 45 sn. 300 sn ölçülen en kötünün ~2,4 katı; asılmayı
// yine saatler değil dakikalarla sınırlar (github_araci grup_kos dosya takımı sınırı 600 sn).
export const SURE_MS = 300_000;

// deneme (EK 3, 19 Eki): tekrar-birlestirme çağrısı yük altında (3 paralel npm test) en çok 362 ms, yüksüz 72 ms sürüyor; denetçinin
// gördüğü 120 sn yavaşlık değil ARA SIRA ASILMA (yeniden üretilemedi, 60/60 sonda temiz). Tavanı büyütmek asılmayı yalnız uzatır;
// bunun yerine asılan deneme öldürülür ve yeni süreçle bir kez daha denenir. İkisi de asılırsa yine anlaşılır hata (gerçek asılma
// kırmızı kalır). Her asılmada o anki python3/xcrun süreç satırları stderr'e basılır: kök (████) bir dahaki asılmada ölçülsün.
// İz ÖLÜMDEN ÖNCE (EK 4, 19 Eki · #204 denetçisi B1): spawnSync süre dolunca çocuğu SIGKILL ile öldürür, ancak sonra döner; o anda
// alınan ps çocuğu artık göstermez (iz boş). Bu yüzden her denemeden önce ayrı bir bekçi (sh) başlatılır: sınırdan önce ps (ve sınır
// ≥ 10 sn ise çocuğa sample) alıp geçici dosyaya yazar. Çağrı zamanında biterse bekçi süreç grubuyla kapatılır, dosya kaldırılır.
export function sinirliSpawnSync(komut, arg, secenek = {}, sureMs = SURE_MS, deneme = 1) {
  const ad = arg.filter((x) => typeof x === 'string' && x.length <= 80).join(' ');
  for (let i = 1; ; i++) {
    const b = bekci(sureMs);
    let r;
    try {
      r = spawnSync(komut, arg, { maxBuffer: 64 * 1024 * 1024, ...secenek, timeout: sureMs, killSignal: 'SIGKILL' });
    } catch (e) {
      b.kapat(); b.temizle(); throw e;                  // #214 B4: istisnada geçici klasör de kalmasın
    }
    b.kapat();
    if (!(r.error && r.error.code === 'ETIMEDOUT')) { b.temizle(); return r; }
    const iz = b.oku(r.pid);
    process.stderr.write(`ASILMA ${i}/${deneme} · ${komut} ${ad} · ${sureMs / 1000} sn · ${new Date().toISOString()}\n${iz}\n`);
    if (i >= deneme) {
      const e = new Error(`alt süreç ${sureMs / 1000} sn süre sınırını aştı (asılma${deneme > 1 ? `, ${deneme} denemede` : ''}): ${komut} ${ad}`.trim());
      e.iz = iz;
      throw e;
    }
  }
}

function bekci(sureMs) {
  const d = mkdtempSync(path.join(os.tmpdir(), 'recla-asilma-'));
  // pay ≥ 5 sn (#214 r1: 4 sn sınırda 2 sn pay, yük 102→135'te ps yetişmedi 3/3): sınırın yarısı ya da sınırdan 10 sn önce
  const once = Math.max(sureMs / 2, sureMs - 10_000) / 1000;
  const sample = sureMs >= 10_000
    ? `; command -v sample >/dev/null && for c in $(pgrep -P ${process.pid}); do sample "$c" 2 -file "${d}/sample.$c" >/dev/null 2>&1; done`
    : '';
  // #214 B1: bekçi bizim çocuğumuz olmasın (olay döngüsü spawnSync'te bloklu, öldürülen çocuk toplanmıyor → <defunct> birikiyordu).
  // Dış sh arka plan işini başlatıp hemen çıkar (spawnSync onu toplar), iş ppid 1'e geçer. #214 r3: kendi süreç grubunu perl setpgrp
  // kurar — r2'deki `set -m` Linux'un /bin/sh'ı dash'te betikte iş denetimi açmıyordu (CI run 39322760134: bekçi öldürülemedi).
  const is = `sleep ${once}; ps -axo pid,ppid,stat,wchan,etime,%cpu,command > "${d}/ps.tmp" && mv "${d}/ps.tmp" "${d}/ps"${sample}`;
  const w = spawnSync('/bin/sh', ['-c', `perl -e 'setpgrp(0, 0); exec("/bin/sh", "-c", $ARGV[0]) or exit 127' "$0" </dev/null >/dev/null 2>&1 & echo $!`, is],
    { encoding: 'utf8', timeout: 10_000 });
  const grup = Number((w.stdout || '').trim()) || 0;
  return {
    // önce lider, sonra grup (#214 r3; 40 hızlı çağrıda ölçüldü): yalnız −grup → perl setpgrp'den önce öldürülemiyor (ESRCH), bekçi
    // kalıyor (40'ta ~29); −grup sonra lider → arada grup kurulup sleep doğabiliyor (40'ta 1). Lider ölünce yeni süreç doğmaz; kalanı −grup alır.
    kapat() { if (!grup) return; for (const h of [grup, -grup]) try { process.kill(h, 'SIGKILL'); } catch {} },
    temizle() { rmSync(d, { recursive: true, force: true }); },
    oku(cocuk) {
      let ps = '';
      try { ps = readFileSync(path.join(d, 'ps'), 'utf8'); } catch { ps = ''; }
      const satir = ps.split('\n');
      const ust = new Map(satir.map((l) => l.trim().split(/\s+/)).filter((x) => /^\d+$/.test(x[0])).map((x) => [x[0], x[1]]));
      const soy = (pid) => { for (let p = pid, n = 0; p && n < 20; p = ust.get(p), n++) if (p === String(cocuk)) return true; return false; };
      const kendi = satir.filter((l) => soy(l.trim().split(/\s+/)[0]));               // asılan çocuk ve soyu önce (yükte onlarca python var)
      const sec = [...kendi, ...satir.filter((l) => !kendi.includes(l) && /xcrun|python3?\b|Python /.test(l)).slice(0, 25)];
      const samp = readdirSync(d).filter((f) => f.startsWith('sample.')).map((f) =>
        `--- ${f}\n` + readFileSync(path.join(d, f), 'utf8').split('\n').slice(0, 60).join('\n')).join('\n');
      this.temizle();
      return (ps ? `ps (öldürmeden önce · çocuk ${cocuk}):\n` + sec.map((l) => l.slice(0, 220)).join('\n')
        : `ps (öldürmeden önce) alınamadı · çocuk ${cocuk}`) + (samp ? '\n' + samp : '');
    },
  };
}
