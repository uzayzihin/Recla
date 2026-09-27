#!/usr/bin/env node
// GEO System Builder · yerel kayıt sunucusu (yalnız 127.0.0.1).
// Tarayıcıdaki yakalayıcı (tarayici/*-yakala.js) dökümü elle kopyalamadan diske yazsın diye: sayfa kendini
//   GET http://127.0.0.1:<port>/kaydet?yol=<motor>/q<NN>.json&sha=<sha256>&b64=<base64url(UTF-8)>
// adresine yönlendirir (sayfa içi fetch Google/ChatGPT'de yerel ağ koruması + CSP yüzünden ulaşmıyor; 25 Eyl ölçümü, skills/geo).
// Kurallar: yalnız izinli yol · var olan dosyanın ÜZERİNE YAZMAZ (409) · sağlama tutmazsa YAZMAZ (422) · günlüğe ESLESTI/RED ·
// defter.json'da kapalı motorun dökümünü YAZMAZ (423) · GET /engel?motor=&tur=&url= sayfanın gördüğü engeli deftere işler (motor kapanır).
// Kullanım: node geo/system-builder/kayit-sunucusu.mjs <kayit-dizini> [port=8792]   (koşu bitince süreç durdurulur)
import http from 'node:http';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, writeFileSync, appendFileSync, realpathSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defterOku, defterYaz, engelIsle } from './kosu.mjs';

export const IZINLI_YOL = /^(chatgpt|google-aimode|google-aio|perplexity|gemini-web)\/q(0[1-9]|[1-9][0-9])(-r[1-9])?\.json$/;

export function kaydet(kok, yol, sha, b64) {
  if (!IZINLI_YOL.test(yol || '')) return { kod: 403, not: 'izinsiz yol' };
  const motor = yol.split('/')[0];
  const kapi = defterOku(kok).kapali.get(motor);
  if (kapi) return { kod: 423, not: `motor durdu (${kapi.engel}), döküm yazılmaz` };
  const veri = Buffer.from(String(b64 || ''), 'base64url');
  const gercek = createHash('sha256').update(veri).digest('hex');
  if (gercek !== sha) return { kod: 422, not: `sağlama tutmadı ${gercek.slice(0, 12)} ≠ ${String(sha).slice(0, 12)}` };
  const hedef = path.join(kok, yol);
  if (existsSync(hedef)) return { kod: 409, not: 'dosya var, üzerine yazılmaz' };
  mkdirSync(path.dirname(hedef), { recursive: true });
  writeFileSync(hedef, veri);
  // hız sayacı: dökümdeki kullanıcı mesajı kadar gönderim deftere işlenir (denetçi #106: /kaydet sayacı artırmıyordu)
  let n = 1;
  try { n = Math.max(1, (JSON.parse(veri.toString('utf8')).turlar || []).filter((x) => x.rol === 'user').length); } catch { /* JSON değil: 1 */ }
  const d = defterOku(kok);
  for (let i = 0; i < n; i++) d.gonderildi(motor);
  defterYaz(kok, d);
  return { kod: 200, not: `ESLESTI ${yol} ${veri.length} bayt sha ${gercek.slice(0, 12)} · gönderim +${n}` };
}

/** HTTP isteğinin tamamı (adres → sonuç); sunucu ve test aynı yolu kullanır. */
export function istekIsle(kok, adres) {
  const u = new URL(adres, 'http://127.0.0.1');
  if (u.pathname === '/kaydet') return kaydet(kok, u.searchParams.get('yol'), u.searchParams.get('sha'), u.searchParams.get('b64'));
  if (u.pathname === '/engel') {
    const motor = u.searchParams.get('motor') || '', tur = u.searchParams.get('tur') || '';
    return engelIsle(kok, motor, tur, u.searchParams.get('url') || '') ? { kod: 200, not: `ENGEL ${motor} ${tur} → motor durdu` } : { kod: 400, not: 'bilinmeyen engel türü' };
  }
  return { kod: 404, not: 'yok' };
}

// doğrudan çalıştırıldı mı: gerçek yollar karşılaştırılır (macOS /var → /private/var bağlantısında file:// eşitliği tutmuyordu)
if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const kok = path.resolve(process.argv[2] || '.');
  const port = Number(process.argv[3] || 8792);
  mkdirSync(kok, { recursive: true });
  const gunluk = (s) => appendFileSync(path.join(kok, 'kayit-sunucusu.log'), `${new Date().toISOString()} ${s}\n`);
  // maxHeaderSize: döküm adreste taşınır (b64); Node varsayılanı 16 KB'ta istek işleyiciye hiç ulaşmıyordu (28 Eyl 00:50 ölçüldü)
  http.createServer({ maxHeaderSize: 8 * 1024 * 1024 }, (istek, yanit) => {
    const s = istekIsle(kok, istek.url);
    gunluk(`${s.kod} ${s.not}`);
    yanit.writeHead(s.kod, { 'Content-Type': 'text/html; charset=utf-8' });
    yanit.end(`<!doctype html><meta charset="utf-8"><title>${s.kod}</title><pre id="sonuc">${s.kod} ${s.not}</pre>`);
  }).listen(port, '127.0.0.1', () => gunluk(`dinliyor 127.0.0.1:${port} → ${kok}`));
}
