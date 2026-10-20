// Özet ↔ ham kaynak eşitlik kaydı (KİKS §EW2 · §EZ2). CI ham kaynağa erişmez; eşitliği yalnız merkez betiği
// (depo dışı Robotlar/motor/ozet_esitlik.py) sınar ve tools/kur/ozet/ESITLIK.json'a ed25519 imzalı satır yazar. Bu test:
//   1 · açık anahtar kilitli (tools/kur/ozet/IMZA-ACIK.pem sha256 sabit; değişim yalnız The Reader'ın "birleştir"iyle)
//   2 · KAYNAKLAR.json'daki her özet dosyası için tek kayıt satırı var, imzası açık anahtarla geçerli,
//       sha256(dosya) = ozet_sha256 (bayat değil) ve sonuc = "esit"
// Kırmızı: kayıt yok · bayat (özet değişti, kayıt eski) · imzalı satırın alanı değişti · imzasız · başka anahtarla imza ·
// imzası geçerli ama sonuc "farkli" · açık anahtar değişti → RET.
// İmza yükü merkez betiğiyle aynı: "ozet-esitlik/1" \n yol \n ozet_sha256 \n kaynak_sha256 \n sonuc \n tarih \n depo_commit
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { createHash, createPublicKey, generateKeyPairSync, sign, verify } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ham = (r) => readFileSync(path.join(KOK, r));
const json = (r) => JSON.parse(ham(r).toString('utf8'));
const sha = (b) => createHash('sha256').update(b).digest('hex');
const ACIK_YOL = 'tools/kur/ozet/IMZA-ACIK.pem';
const ACIK_KILIT = 'ef9d9f1fe7345ed28c20b8e1428c44f6bb2be3ce325883b3e0915bc6c9cea23b';
const SURUM = 'ozet-esitlik/1';
const ALANLAR = ['yol', 'ozet_sha256', 'kaynak_sha256', 'sonuc', 'tarih', 'depo_commit'];
export const yuk = (s) => Buffer.from([SURUM, ...ALANLAR.map((a) => s[a])].join('\n'));

export function esitlikSorunlari(kayit, ozetler, acikPem, dosya = ham) {
  const s = [], anahtar = createPublicKey(acikPem);
  if (kayit.surum !== SURUM) s.push(`surum ${kayit.surum}`);
  for (const o of ozetler) {
    const satir = (kayit.kayitlar || []).filter((k) => k.yol === o.ozet);
    if (satir.length !== 1) { s.push(`${o.ozet}: kayıt ${satir.length}`); continue; }
    const k = satir[0];
    if (ALANLAR.some((a) => typeof k[a] !== 'string' || !k[a])) { s.push(`${o.ozet}: alan eksik`); continue; }
    if (!/^[0-9a-f]{64}$/.test(k.ozet_sha256) || !/^[0-9a-f]{64}$/.test(k.kaynak_sha256) || !/^\d{4}-\d{2}-\d{2}$/.test(k.tarih) || !/^[0-9a-f]{7,40}$/.test(k.depo_commit)) s.push(`${o.ozet}: alan biçimi`);
    if (!k.imza || !verify(null, yuk(k), anahtar, Buffer.from(k.imza, 'base64'))) s.push(`${o.ozet}: imza geçersiz`);
    if (!existsSync(path.join(KOK, o.ozet)) && dosya === ham) s.push(`${o.ozet}: dosya yok`);
    else if (sha(dosya(o.ozet)) !== k.ozet_sha256) s.push(`${o.ozet}: bayat (dosya kayıttan sonra değişti)`);
    if (k.sonuc !== 'esit') s.push(`${o.ozet}: sonuc ${k.sonuc}`);
  }
  return s;
}

const KAYIT = json('tools/kur/ozet/ESITLIK.json');
const OZETLER = json('tools/kur/ozet/KAYNAKLAR.json').ozetler;
const ACIK = ham(ACIK_YOL);

test('1 · açık anahtar kilitli: IMZA-ACIK.pem sha256 sabit (anahtar değişimi yalnız The Reader\'ın kararıyla)', () => {
  assert.equal(sha(ACIK), ACIK_KILIT);
  assert.equal(createPublicKey(ACIK).asymmetricKeyType, 'ed25519');
});

test('1 kırmızı · açık anahtar başka bir anahtarla değişirse kilit düşer', () => {
  const { publicKey } = generateKeyPairSync('ed25519');
  assert.notEqual(sha(Buffer.from(publicKey.export({ type: 'spki', format: 'pem' }))), ACIK_KILIT);
});

test('2 · her özet dosyasının imzalı, taze ve "esit" kaydı var', () => {
  assert.ok(OZETLER.length >= 2, 'KAYNAKLAR.json boş');
  assert.deepEqual(esitlikSorunlari(KAYIT, OZETLER, ACIK), []);
});

test('2 kırmızı · kayıt yok · bayat · alan değişti · imzasız · başka anahtar · "farkli" → RET', () => {
  const kopya = () => JSON.parse(JSON.stringify(KAYIT));
  const ilk = OZETLER[0].ozet;
  const bul = (k) => k.kayitlar.find((x) => x.yol === ilk);
  // kayıt yok
  const yok = kopya(); yok.kayitlar = yok.kayitlar.filter((x) => x.yol !== ilk);
  assert.ok(esitlikSorunlari(yok, OZETLER, ACIK).some((x) => x.includes('kayıt 0')));
  // bayat: özet dosyası değişti, kayıt eski
  const bayatDosya = (r) => (r === ilk ? Buffer.concat([ham(r), Buffer.from(' ')]) : ham(r));
  assert.ok(esitlikSorunlari(KAYIT, OZETLER, ACIK, bayatDosya).some((x) => x.includes('bayat')));
  // imzalı satırın bir alanı değişti (imza aynı)
  const alan = kopya(); bul(alan).tarih = '2099-01-01';
  assert.ok(esitlikSorunlari(alan, OZETLER, ACIK).some((x) => x.includes('imza geçersiz')));
  // imzasız
  const imzasiz = kopya(); delete bul(imzasiz).imza;
  assert.ok(esitlikSorunlari(imzasiz, OZETLER, ACIK).some((x) => x.includes('imza geçersiz')));
  // başka anahtarla imzalanmış "farkli" satır: imza bu açık anahtarla geçmez
  const { privateKey, publicKey } = generateKeyPairSync('ed25519');
  const sahte = kopya(); const k = bul(sahte); k.sonuc = 'farkli'; k.imza = sign(null, yuk(k), privateKey).toString('base64');
  assert.ok(esitlikSorunlari(sahte, OZETLER, ACIK).some((x) => x.includes('imza geçersiz')));
  // imzası geçerli ama sonuc "farkli" (sentetik anahtarla doğrulanınca yalnız sonuç düşer)
  const yalniz = esitlikSorunlari(sahte, [OZETLER[0]], Buffer.from(publicKey.export({ type: 'spki', format: 'pem' })));
  assert.deepEqual(yalniz, [`${ilk}: sonuc farkli`]);
});
