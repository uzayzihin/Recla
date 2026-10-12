// Hukuk sayfaları altyapı olgusu kapısı: /kvkk · /gizlilik · /kosullar veri işleyenin YERİNİ ve SAĞLAYICISINI ölçülmüş
// gerçekle aynı yazar.
//
// Neden (O25 · 28-OLAY-DEFTERI.md:33, 27 Eyl): canlı /kvkk ve /gizlilik "Supabase … AWS us-east-1" ve "Hetzner Cloud …
// n8n … Falkenstein" yazıyordu; /kosullar kesinti hedefini "Hetzner SLA"ya dayandırıyordu. Supervise'ın 28 Eyl pilot
// anlaşması (PILOT-ANLASMASI-v7.md:58,64) bu iki sayfaya bağlanıyor. Ölçülen gerçek:
//   · Supabase `recla-prod` (ksbxeauuxzcwsccfjgpc) bölgesi eu-central-1 (Frankfurt) · supabase.sh projeler, 22 Eyl 08:5x ·
//     Bilinc/orkestra/01-DURUM.md:293 ve :2113
//   · n8n sunucusu AWS EC2 Frankfurt, ec2-18-196-108-101.eu-central-1.compute.amazonaws.com · 01-DURUM.md:39 (dig -x)
//   · Vercel fonksiyonları fra1 (Frankfurt) · vercel.json "regions" (bu test dosyayı kendisi okur)
//   · Hetzner: depoda da ölçümde de sunucu yok (HUKUK-DOGRULAMA-26eyl.md:79)
// Tek kaynak bu dosyadaki OLGU tablosu; bölge değişirse önce ölçüm, sonra tablo, sonra sayfa.
//
// Ölçü birimi: görünür metindeki blok (<li> · <tr> · <p>); <script> ve <style> silinir. Arama katlanmış uzayda
// (rcTrKatla eşdeğeri), Türkçe gövdede `\b` yok (Recla/CLAUDE.md §1 · §2). Her sayfada en az aday sayısı var: sayfa yeniden
// yazılır da kalıp tutmazsa kapı sessizce geçmez, durur.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { kurucuAyikla } from './_kurucu-bekliyor.mjs';   // KA22 · DKS §AN3 · §AO2
import { k22Eski, k22Yeni } from './_ka22.mjs';

const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
// hakkimizda.html (28 Eyl): altyapı listesi "Sunucu: Hetzner Cloud Almanya" yazıyordu (#95 denetçisi, engel değil 1); aynı olgu kapısı.
// KA22 · DKS §AL4 (12 Eki): hakkimizda.html adlı EN_AZ → arşiv (test/_arsiv-ka22/hakkimizda-altyapi-ad.test.mjs); doğruluğu
// test/hakkimizda-altyapi.test.mjs (genel adlarla aynı yer koşulu). Hukuk metinleri (kvkk · gizlilik · kosullar) burada kalır.
const SAYFA = ['kvkk.html', 'gizlilik.html', 'kosullar.html'];

const katla = (s) => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ı/g, 'i').toLowerCase();
const gorunur = (s) => s.replace(/<script[\s>][\s\S]*?<\/script>/g, '').replace(/<style[\s>][\s\S]*?<\/style>/g, '');
const bloklar = (s) => [...gorunur(s).matchAll(/<(li|tr|p)[\s>][\s\S]*?<\/\1>/g)]
  .map((m) => m[0].replace(/<[^<>]*>/g, ' ').replace(/\s+/g, ' ').trim());

// Vercel bölge kodu → sayfanın yazdığı şehir. Tabloda olmayan kod ölçülmemiş sayılır, kapı durur.
const VERCEL_SEHIR = { fra1: 'frankfurt' };
const vercelBolge = () => JSON.parse(readFileSync(path.join(KOK, k22Yeni('vercel.json')), 'utf8')).regions;

// Blok bu işleyeni anıyorsa `gerek` gövdelerinin hepsini taşımalı. Gövdeler katlanmış yazılır.
const OLGU = [
  { ad: 'Supabase', anar: /supabase/, gerek: ['frankfurt'] },
  { ad: 'n8n sunucusu', anar: /n8n|orkestrasyon/, gerek: ['aws', 'frankfurt'] },
  { ad: 'Vercel', anar: /vercel/, gerek: () => vercelBolge().map((b) => VERCEL_SEHIR[b]) },
];
// Görünür metinde hiç geçmemesi gerekenler: ölçülmüş yanlış yer ve sağlayıcı.
const YASAK = [
  { ad: 'us-east-1 (Supabase eu-central-1)', kalip: /us-east-1/ },
  { ad: 'Hetzner (n8n AWS EC2 Frankfurt)', kalip: /hetzner/ },
  { ad: 'Falkenstein (n8n Frankfurt)', kalip: /falkenstein/ },
  // Recla çevrim içi ödeme almıyor (/kosullar §5 · /app fiyat bölümü): otomatik tahsilat sözü yazılmaz.
  { ad: 'otomatik tahsilat (ödeme havaleyle)', kalip: /otomatik\s+(tahsil|cekil|odeme)|kartinizdan/ },
];
const EN_AZ = {
  'kvkk.html': { Supabase: 1, 'n8n sunucusu': 1, Vercel: 1 },
  'gizlilik.html': { Supabase: 1, 'n8n sunucusu': 1, Vercel: 1 },
  'kosullar.html': {},
};

// Dönüş: [sorunlar, işleyen başına aday sayısı]
export function denetle(ad, html) {
  const sorun = [];
  const sayi = {};
  for (const b of bloklar(html)) {
    const k = katla(b);
    for (const y of YASAK) if (y.kalip.test(k)) sorun.push(`${ad}: yasak "${y.ad}" · ${b.slice(0, 120)}`);
    for (const o of OLGU) {
      if (!o.anar.test(k)) continue;
      sayi[o.ad] = (sayi[o.ad] || 0) + 1;
      const gerek = typeof o.gerek === 'function' ? o.gerek() : o.gerek;
      for (const g of gerek) {
        if (!g) sorun.push(`${ad}: ${o.ad} bölgesi OLGU tablosunda yok (vercel.json regions ölçülmemiş)`);
        else if (!k.includes(g)) sorun.push(`${ad}: ${o.ad} "${g}" demiyor · ${b.slice(0, 120)}`);
      }
    }
  }
  return [sorun, sayi];
}

test('olgu: vercel.json bölgesi OLGU tablosunda', () => {
  for (const b of vercelBolge()) assert.ok(VERCEL_SEHIR[b], `vercel.json regions "${b}" ölçülmemiş`);
});

for (const ad of SAYFA) {
  test(`${ad}: işleyen yeri ve sağlayıcısı ölçülen gerçekle aynı`, () => {
    const [sorun, sayi] = denetle(ad, readFileSync(path.join(KOK, k22Yeni(ad)), 'utf8'));
    for (const [o, n] of Object.entries(EN_AZ[ad])) {
      assert.ok((sayi[o] || 0) >= n, `${ad}: "${o}" adayı ${sayi[o] || 0} < ${n} (kalıp tutmadı, kapı sessiz geçmesin)`);
    }
    // KA22 · DKS §AO2: Vercel Web Analytics satırının yeri ölçülmedi → avukat bekliyor (KB14); başka her sorun kırmızı
    const kalan = kurucuAyikla('KB14', sorun).filter((x) => !(x.startsWith('KB14 liste bayat') && !x.includes(ad)));
    assert.deepEqual(kalan, [], kalan.join('\n'));
  });
}

// Karşı örnekler: kapı yanlışı yakalar, doğruyu geçirir (CLAUDE.md §4: eşleşmemesi gerekenler de yazılır).
test('kırmızı örnek: yanlış yer ve sağlayıcı yakalanır', () => {
  const kirmizi = [
    '<ul><li><b>Supabase</b> (veri saklama, AWS us-east-1)</li></ul>',
    '<table><tr><td>Hetzner Cloud</td><td>İş orkestrasyonu sunucusu (n8n)</td><td>Falkenstein / Almanya</td></tr></table>',
    '<ul><li>%99 uptime hedefi (Hetzner SLA), ama garanti edilmez</li></ul>',
    '<ul><li>SUPABASE (İrlanda)</li></ul>',
    '<ul><li>İŞ ORKESTRASYONU sunucusu, Frankfurt</li></ul>',            // AWS yok
    '<ul><li>Vercel (web hosting, global CDN)</li></ul>',                 // fra1 → Frankfurt yok
    '<ul><li>Ücret her ay kartınızdan otomatik tahsil edilir</li></ul>',
  ];
  for (const h of kirmizi) assert.ok(denetle('örnek', h)[0].length > 0, `kaçtı: ${h}`);
});

test('yeşil örnek: doğru olgu ve ilgisiz metin geçer', () => {
  const yesil = [
    '<ul><li><b>Supabase</b> (veri saklama, AWS Frankfurt / Almanya)</li></ul>',
    '<table><tr><td>Amazon Web Services (AWS EC2)</td><td>İş orkestrasyonu sunucusu (n8n)</td><td>Frankfurt / Almanya</td></tr></table>',
    '<ul><li>Vercel (formlar FRANKFURT / Almanya)</li></ul>',
    '<p>Aboneliğiniz aylık otomatik yenilenir, iptal etmediğiniz sürece</p>',  // yenileme ≠ tahsilat
    '<p>Frankfurt okulu üzerine not.</p>',
    '<script>var x = "Hetzner us-east-1";</script><p>Merhaba</p>',        // görünür metin değil
  ];
  for (const h of yesil) assert.deepEqual(denetle('örnek', h)[0], [], `yanlış alarm: ${h}`);
});
