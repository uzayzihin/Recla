// Recla Bildirim Robotu · Web Push göndericisi (bağımlılıksız, Node `crypto`).
// RFC 8291 (aes128gcm şifreleme) + RFC 8292 (VAPID, ES256) + RFC 8030 (TTL, Urgency).
// Tasarım: Bilinc/recla/kararlar-27eyl/bildirim-robotu/01-TASARIM.md D12, D14.
//
// Push içeriği bilerek küçüktür: yalnız {id, tur, baslik}. Alıcı, metin, ek Apple/Google
// sunucusundan geçmez; telefonda /app/onay/<id> girişten sonra okur (D12).
//
// Kullanım (sır değeri asla argümana ya da çıktıya girmez; ortamdan okunur):
//   node tools/bildirim/web-push.mjs anahtar-uret <ozel-anahtar-dosyasi>
//       → özel anahtarı 0600 izinle dosyaya yazar, ekrana YALNIZ açık anahtarı basar.
//   VAPID_PRIVATE_KEY=… VAPID_PUBLIC_KEY=… VAPID_SUB=mailto:… \
//   node tools/bildirim/web-push.mjs gonder <abonelik.json> '<veri-json>'
//       → abonelik.json: {"endpoint","keys":{"p256dh","auth"}}. Çıkış: HTTP kodu satırı.
//         Çıkış kodu 0 = 2xx · 3 = uç yok (404/410, abonelik iptal edilmeli) · 1 = diğer.
import crypto from 'node:crypto';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

export const b64u = (buf) => Buffer.from(buf).toString('base64url');
export const b64uCoz = (s) => Buffer.from(String(s).replace(/\s+/g, ''), 'base64url');

const hmac = (anahtar, veri) => crypto.createHmac('sha256', anahtar).update(veri).digest();
const birlestir = (...parcalar) => Buffer.concat(parcalar.map((p) => (typeof p === 'string' ? Buffer.from(p, 'latin1') : Buffer.from(p))));

// Tek kayıtlık aes128gcm gövdesi (RFC 8291 §3.4, RFC 8188 §2). Test için tuz ve gönderici anahtarı dışarıdan verilebilir.
export function sifrele({ uaPublic, authSecret, plaintext, asPrivate, salt, rs = 4096 }) {
  const ua = Buffer.from(uaPublic);
  const yetki = Buffer.from(authSecret);
  if (ua.length !== 65 || ua[0] !== 0x04) throw new Error('p256dh 65 baytlık sıkıştırılmamış P-256 açık anahtarı olmalı');
  if (yetki.length !== 16) throw new Error('auth 16 bayt olmalı');
  const tuz = salt ? Buffer.from(salt) : crypto.randomBytes(16);
  if (tuz.length !== 16) throw new Error('tuz 16 bayt olmalı');
  const ecdh = crypto.createECDH('prime256v1');
  if (asPrivate) ecdh.setPrivateKey(Buffer.from(asPrivate)); else ecdh.generateKeys();
  const asPublic = ecdh.getPublicKey();
  const ortak = ecdh.computeSecret(ua);

  const prkKey = hmac(yetki, ortak);
  const keyInfo = birlestir('WebPush: info\0', ua, asPublic);
  const ikm = hmac(prkKey, birlestir(keyInfo, [1])).subarray(0, 32);
  const prk = hmac(tuz, ikm);
  const cek = hmac(prk, birlestir('Content-Encoding: aes128gcm\0', [1])).subarray(0, 16);
  const nonce = hmac(prk, birlestir('Content-Encoding: nonce\0', [1])).subarray(0, 12);

  const duz = birlestir(Buffer.from(plaintext), [2]); // son kayıt ayracı 0x02, dolgu yok
  if (duz.length + 16 > rs) throw new Error('içerik tek kayda sığmıyor');
  if (86 + duz.length + 16 > 4096) throw new Error('push gövdesi 4096 baytı geçemez (içerik en çok 3993 bayt)');
  const sifreci = crypto.createCipheriv('aes-128-gcm', cek, nonce);
  const govde = birlestir(sifreci.update(duz), sifreci.final(), sifreci.getAuthTag());

  const rsBayt = Buffer.alloc(4); rsBayt.writeUInt32BE(rs);
  return birlestir(tuz, rsBayt, [asPublic.length], asPublic, govde);
}

// VAPID (RFC 8292): JWT ES256, aud = uç noktanın kökeni, exp ≤ 24 saat.
export function vapidBasligi({ endpoint, publicKey, privateKey, sub, simdi = Math.floor(Date.now() / 1000), sure = 12 * 3600 }) {
  if (!/^mailto:|^https:/.test(String(sub || ''))) throw new Error('VAPID_SUB mailto: ya da https: olmalı');
  if (sure > 24 * 3600) throw new Error('VAPID exp 24 saati geçemez');
  const acik = b64uCoz(publicKey);
  const ozel = b64uCoz(privateKey);
  if (acik.length !== 65 || ozel.length !== 32) throw new Error('VAPID anahtar biçimi yanlış (açık 65, özel 32 bayt)');
  const anahtar = crypto.createPrivateKey({
    format: 'jwk',
    key: { kty: 'EC', crv: 'P-256', d: b64u(ozel), x: b64u(acik.subarray(1, 33)), y: b64u(acik.subarray(33, 65)) },
  });
  const bas = b64u(JSON.stringify({ typ: 'JWT', alg: 'ES256' }));
  const govde = b64u(JSON.stringify({ aud: new URL(endpoint).origin, exp: simdi + sure, sub }));
  const imza = crypto.sign('sha256', Buffer.from(`${bas}.${govde}`), { key: anahtar, dsaEncoding: 'ieee-p1363' });
  return `vapid t=${bas}.${govde}.${b64u(imza)}, k=${b64u(acik)}`;
}

export function anahtarUret() {
  const ecdh = crypto.createECDH('prime256v1');
  ecdh.generateKeys();
  // getPrivateKey baştaki 0 baytları atar (≈1/256 anahtar 31 bayt) → vapidBasligi "özel 32 bayt" şartında düşüyordu: 32'ye tamamla
  const ozel = ecdh.getPrivateKey();
  return { publicKey: b64u(ecdh.getPublicKey()), privateKey: b64u(Buffer.concat([Buffer.alloc(32 - ozel.length), ozel])) };
}

// İstek parçalarını kurar (ağa çıkmaz) — test edilebilir kısım.
export function istekKur({ abonelik, veri, vapid, ttl = 24 * 3600, urgency = 'high' }) {
  if (!abonelik || !/^https:\/\//.test(abonelik.endpoint || '')) throw new Error('abonelik.endpoint https olmalı');
  const metin = typeof veri === 'string' ? veri : JSON.stringify(veri);
  const govde = sifrele({ uaPublic: b64uCoz(abonelik.keys.p256dh), authSecret: b64uCoz(abonelik.keys.auth), plaintext: Buffer.from(metin, 'utf8') });
  return {
    url: abonelik.endpoint,
    init: {
      method: 'POST',
      headers: {
        TTL: String(ttl),
        Urgency: urgency,
        'Content-Encoding': 'aes128gcm',
        'Content-Type': 'application/octet-stream',
        Authorization: vapidBasligi({ endpoint: abonelik.endpoint, ...vapid }),
      },
      body: govde,
    },
  };
}

export async function gonder(parcalar, fetchFn = fetch) {
  const { url, init } = istekKur(parcalar);
  const yanit = await fetchFn(url, init);
  return { durum: yanit.status, bitti: yanit.status === 404 || yanit.status === 410 };
}

async function ana(argv) {
  const [komut, a1, a2] = argv;
  if (komut === 'anahtar-uret') {
    if (!a1) throw new Error('kullanım: anahtar-uret <ozel-anahtar-dosyasi>');
    if (fs.existsSync(a1)) throw new Error('dosya zaten var, üzerine yazılmaz');
    const { publicKey, privateKey } = anahtarUret();
    fs.writeFileSync(a1, privateKey + '\n', { mode: 0o600 });
    process.stdout.write(`VAPID_PUBLIC_KEY=${publicKey}\n`);
    return 0;
  }
  if (komut === 'gonder') {
    const { VAPID_PRIVATE_KEY, VAPID_PUBLIC_KEY, VAPID_SUB } = process.env;
    if (!VAPID_PRIVATE_KEY || !VAPID_PUBLIC_KEY || !VAPID_SUB) throw new Error('VAPID_PRIVATE_KEY / VAPID_PUBLIC_KEY / VAPID_SUB ortamda yok');
    const abonelik = JSON.parse(fs.readFileSync(a1 === '-' ? 0 : a1, 'utf8'));
    const veri = JSON.parse(a2 || '{}');
    const s = await gonder({ abonelik, veri, vapid: { publicKey: VAPID_PUBLIC_KEY, privateKey: VAPID_PRIVATE_KEY, sub: VAPID_SUB } });
    process.stdout.write(`HTTP ${s.durum}\n`);
    return s.durum >= 200 && s.durum < 300 ? 0 : (s.bitti ? 3 : 1);
  }
  throw new Error('komut: anahtar-uret | gonder');
}

if (process.argv[1] && fileURLToPath(import.meta.url) === fs.realpathSync(process.argv[1])) {
  ana(process.argv.slice(2)).then((k) => process.exit(k), (e) => { process.stderr.write(`hata: ${e.message}\n`); process.exit(1); });
}
