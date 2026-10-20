// Bildirim Robotu · Web Push göndericisi sınaması.
// Koşum: node --test test/bildirim-web-push.test.mjs
// RFC 8291 §5 + Ek A resmî örneği bayt bayt; VAPID imzası açık anahtarla doğrulanır.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { sifrele, vapidBasligi, istekKur, gonder, anahtarUret, b64u, b64uCoz } from '../tools/bildirim/web-push.mjs';

// RFC 8291 §5 (www.rfc-editor.org/rfc/rfc8291.txt, satır 402-429)
const RFC = {
  govde: 'DGv6ra1nlYgDCS1FRnbzlwAAEABBBP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27ml'
    + 'mlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A_yl95bQpu6cVPT'
    + 'pK4Mqgkf1CXztLVBSt2Ks3oZwbuwXPXLWyouBWLVWGNWQexSgSxsj_Qulcy4a-fN',
  duz: 'When I grow up, I want to be a watermelon',
  auth: 'BTBZMqHH6r4Tts7J_aSIgg',
  uaPublic: 'BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORcxaOzi6-AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4',
  uaPrivate: 'q1dXpw3UpT5VOmu_cf_v6ih07Aems3njxI-JWgLcM94',
  asPrivate: 'yfWPiYE-n46HLnH0KqZOF1fJJU3MYrct3AELtAQ-oRw',
  salt: 'DGv6ra1nlYgDCS1FRnbzlw',
};

// Alıcı tarafı (RFC 8291 §3.4 tersine) — kendi şifrelediğimizi çözebildiğimizi göstermek için.
function coz(govde, uaPrivate, uaPublic, auth) {
  const tuz = govde.subarray(0, 16);
  const idlen = govde[20];
  const asPublic = govde.subarray(21, 21 + idlen);
  const sifreli = govde.subarray(21 + idlen);
  const ecdh = crypto.createECDH('prime256v1');
  ecdh.setPrivateKey(uaPrivate);
  const ortak = ecdh.computeSecret(asPublic);
  const h = (k, v) => crypto.createHmac('sha256', k).update(v).digest();
  const prkKey = h(auth, ortak);
  const ikm = h(prkKey, Buffer.concat([Buffer.from('WebPush: info\0'), uaPublic, asPublic, Buffer.from([1])])).subarray(0, 32);
  const prk = h(tuz, ikm);
  const cek = h(prk, Buffer.from('Content-Encoding: aes128gcm\0\x01', 'latin1')).subarray(0, 16);
  const nonce = h(prk, Buffer.from('Content-Encoding: nonce\0\x01', 'latin1')).subarray(0, 12);
  const d = crypto.createDecipheriv('aes-128-gcm', cek, nonce);
  d.setAuthTag(sifreli.subarray(sifreli.length - 16));
  const duz = Buffer.concat([d.update(sifreli.subarray(0, sifreli.length - 16)), d.final()]);
  assert.equal(duz[duz.length - 1], 2, 'son kayıt ayracı 0x02');
  return duz.subarray(0, duz.length - 1).toString('utf8');
}

test('RFC 8291 §5 örneği bayt bayt aynı', () => {
  const govde = sifrele({
    uaPublic: b64uCoz(RFC.uaPublic), authSecret: b64uCoz(RFC.auth), plaintext: Buffer.from(RFC.duz),
    asPrivate: b64uCoz(RFC.asPrivate), salt: b64uCoz(RFC.salt), rs: 4096,
  });
  assert.equal(b64u(govde), RFC.govde);
  // RFC örneğinin başlığı "Content-Length: 145" yazar; kendi gövdesi 144 bayta çözülür (86 başlık + 41+1 düz + 16 etiket).
  assert.equal(govde.length, 144);
  assert.equal(b64uCoz(RFC.govde).length, 144);
});

test('rastgele tuz + anahtarla şifrelenen içerik alıcıda çözülür', () => {
  const ua = crypto.createECDH('prime256v1'); ua.generateKeys();
  const auth = crypto.randomBytes(16);
  const veri = JSON.stringify({ id: '00000000-0000-4000-8000-000000000001', tur: 'mail', baslik: 'Onay bekliyor: mail' });
  const govde = sifrele({ uaPublic: ua.getPublicKey(), authSecret: auth, plaintext: Buffer.from(veri) });
  assert.equal(coz(govde, ua.getPrivateKey(), ua.getPublicKey(), auth), veri);
});

test('kırmızı: yanlış auth ile çözüm başarısız (içerik başkasına açılmaz)', () => {
  const ua = crypto.createECDH('prime256v1'); ua.generateKeys();
  const govde = sifrele({ uaPublic: ua.getPublicKey(), authSecret: crypto.randomBytes(16), plaintext: Buffer.from('x') });
  assert.throws(() => coz(govde, ua.getPrivateKey(), ua.getPublicKey(), crypto.randomBytes(16)));
});

test('kırmızı: 4096 baytı aşan içerik reddedilir; bozuk anahtar reddedilir', () => {
  const ua = crypto.createECDH('prime256v1'); ua.generateKeys();
  assert.throws(() => sifrele({ uaPublic: ua.getPublicKey(), authSecret: crypto.randomBytes(16), plaintext: Buffer.alloc(3994) }), /4096/);
  assert.doesNotThrow(() => sifrele({ uaPublic: ua.getPublicKey(), authSecret: crypto.randomBytes(16), plaintext: Buffer.alloc(3993) }));
  assert.throws(() => sifrele({ uaPublic: Buffer.alloc(64), authSecret: crypto.randomBytes(16), plaintext: Buffer.from('x') }), /p256dh/);
  assert.throws(() => sifrele({ uaPublic: ua.getPublicKey(), authSecret: Buffer.alloc(8), plaintext: Buffer.from('x') }), /auth/);
});

test('VAPID: JWT ES256, aud = uç kökeni, exp ≤ 24 saat, imza açık anahtarla doğrulanır', () => {
  const k = anahtarUret();
  const simdi = 1_800_000_000;
  const baslik = vapidBasligi({ endpoint: 'https://web.push.apple.com/QGuQyavXutnMH3bP', publicKey: k.publicKey, privateKey: k.privateKey, sub: 'mailto:bildirim@recla.app', simdi });
  const m = /^vapid t=([^.]+)\.([^.]+)\.([^,]+), k=(.+)$/.exec(baslik);
  assert.ok(m, 'başlık biçimi');
  assert.deepEqual(JSON.parse(b64uCoz(m[1])), { typ: 'JWT', alg: 'ES256' });
  const govde = JSON.parse(b64uCoz(m[2]));
  assert.equal(govde.aud, 'https://web.push.apple.com');
  assert.equal(govde.sub, 'mailto:bildirim@recla.app');
  assert.ok(govde.exp - simdi <= 24 * 3600 && govde.exp > simdi);
  assert.equal(m[4], k.publicKey);
  const acik = b64uCoz(k.publicKey);
  const dogrula = crypto.createPublicKey({ format: 'jwk', key: { kty: 'EC', crv: 'P-256', x: b64u(acik.subarray(1, 33)), y: b64u(acik.subarray(33)) } });
  assert.ok(crypto.verify('sha256', Buffer.from(`${m[1]}.${m[2]}`), { key: dogrula, dsaEncoding: 'ieee-p1363' }, b64uCoz(m[3])));
});

// Oynaklık onarımı (19 Eki, #194 denetçisi B6): getPrivateKey baştaki 0 baytı atıyordu, ≈1/253 anahtar 31 bayt → yukarıdaki test
// rastgele düşüyordu (ölçüm: 20.000 anahtarda 79). 3.000 anahtarda eski kodun hiç yakalanmama olasılığı (252/253)^3000 ≈ 7e-6.
test('kırmızı: anahtarUret özel anahtarı her zaman 32 bayt (baştaki 0 bayt atılmaz) · her anahtarla VAPID başlığı kurulur', () => {
  for (let i = 0; i < 3000; i++) {
    const k = anahtarUret();
    assert.equal(b64uCoz(k.privateKey).length, 32, `${i}. anahtar ${b64uCoz(k.privateKey).length} bayt`);
    assert.match(vapidBasligi({ endpoint: 'https://fcm.googleapis.com/x', ...k, sub: 'mailto:bildirim@recla.app' }), /^vapid t=/);
  }
});

test('kırmızı: VAPID exp 24 saati aşamaz, sub mailto/https olmalı', () => {
  const k = anahtarUret();
  assert.throws(() => vapidBasligi({ endpoint: 'https://fcm.googleapis.com/x', ...k, sub: 'mailto:a@b', sure: 24 * 3600 + 1 }), /24/);
  assert.throws(() => vapidBasligi({ endpoint: 'https://fcm.googleapis.com/x', ...k, sub: 'recla' }), /VAPID_SUB/);
});

test('istek: başlıklar RFC 8030/8291; http uç reddedilir; 410 → abonelik bitti', async () => {
  const ua = crypto.createECDH('prime256v1'); ua.generateKeys();
  const abonelik = { endpoint: 'https://web.push.apple.com/abc', keys: { p256dh: b64u(ua.getPublicKey()), auth: b64u(crypto.randomBytes(16)) } };
  const vapid = { ...anahtarUret(), sub: 'mailto:bildirim@recla.app' };
  const { url, init } = istekKur({ abonelik, veri: { id: 'x' }, vapid });
  assert.equal(url, abonelik.endpoint);
  assert.equal(init.headers['Content-Encoding'], 'aes128gcm');
  assert.equal(init.headers.TTL, String(86400));
  assert.match(init.headers.Authorization, /^vapid t=/);
  assert.throws(() => istekKur({ abonelik: { ...abonelik, endpoint: 'http://x' }, veri: {}, vapid }), /https/);
  const s = await gonder({ abonelik, veri: { id: 'x' }, vapid }, async () => ({ status: 410 }));
  assert.deepEqual(s, { durum: 410, bitti: true });
  const s2 = await gonder({ abonelik, veri: { id: 'x' }, vapid }, async () => ({ status: 201 }));
  assert.deepEqual(s2, { durum: 201, bitti: false });
});
