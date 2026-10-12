// /hakkimizda "Altyapı" doğruluğu (KA22 · DKS §AL, 12 Eki 2026). Ad testi (AWS EC2 · Supabase · Vercel) arşivde
// (test/_arsiv-ka22/hakkimizda-altyapi-ad.test.mjs · ESLEME.md); bu kapı aynı doğruluk koşulunu magician'ın genel adlarıyla ölçer:
//   AL1 · giriş cümlesi X'in ölçülmüş cümlesi birebir ("kendine ait fiziksel sunucusu yok … kiralık bulut hizmetlerinde")
//   AL1 · listede barındırma · otomasyon sunucusu · veritabanı satırı var; her biri ölçülen yeri söyler (OLGU: barındırmanın sunucu
//         fonksiyonları vercel.json regions → Frankfurt · otomasyon sunucusu kiralık bulut sunucu Frankfurt · veritabanı Frankfurt)
//   AL2 · "hiçbir kişisel hesabın üzerinden geçmez" 0 (yanlış iddia; hesap sahipliği 10 Eki devrinden sonra ölçülmedi)
//   yanlış yer/sağlayıcı (Hetzner · Falkenstein · us-east-1) 0 · eski "kendi sunucusu olmayan" çelişkisi 0
// Kaynak: plan-anlik/20260927-DENETCI-95-SONUC.md §1 (n8n AWS EC2 Frankfurt · Supabase eu-central-1) · test/hukuk-altyapi.test.mjs OLGU.
//   node --test test/hakkimizda-altyapi.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { k22Yeni } from './_ka22.mjs';

const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const oku = (f) => readFileSync(path.join(KOK, k22Yeni(f)), 'utf8');
const katla = (s) => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ı/g, 'i').toLowerCase();
const duz = (s) => s.replace(/<[^<>]*>/g, ' ').replace(/&#x27;|&#39;/g, "'").replace(/\s+/g, ' ').trim();

const VERCEL_SEHIR = { fra1: 'frankfurt' };
const vercel = () => JSON.parse(readFileSync(path.join(KOK, k22Yeni('vercel.json')), 'utf8')).regions.map((b) => VERCEL_SEHIR[b]);
const GIRIS = "Recla'nın kendine ait fiziksel sunucusu yok; sayfalar, veri ve otomasyonlar şu kiralık bulut hizmetlerinde çalışır:";
// satır etiketi (katlanmış) → satırın söylemesi gereken ölçülmüş yer
const SATIR = [
  { ad: 'barındırma', anar: /barindirma/, gerek: () => vercel() },
  { ad: 'otomasyon sunucusu', anar: /otomasyon sunucusu/, gerek: () => ['kiralik', 'frankfurt'] },
  { ad: 'veritabanı', anar: /veritabani/, gerek: () => ['frankfurt'] },
];
const YASAK = [/hetzner/, /falkenstein/, /us-east-1/, /sunucusu olmayan/, /hicbir kisisel hesabin/];

export function sorunlar(html) {
  const s = [];
  const b = html.match(/<section><h2>Altyapı<\/h2>([\s\S]*?)<\/section>/);
  if (!b) return ['Altyapı bölümü yok'];
  const p = [...b[1].matchAll(/<p[\s>][\s\S]*?<\/p>/g)].map((m) => duz(m[0]));
  if (!p.includes(GIRIS)) s.push('giriş cümlesi X ölçümüyle birebir değil');
  const li = [...b[1].matchAll(/<li[\s>][\s\S]*?<\/li>/g)].map((m) => katla(duz(m[0])));
  for (const o of SATIR) {
    const x = li.filter((l) => o.anar.test(l));
    if (!x.length) { s.push(`${o.ad} satırı yok`); continue; }
    for (const l of x) for (const g of o.gerek()) if (!g || !l.includes(g)) s.push(`${o.ad} satırı "${g}" demiyor`);
  }
  const k = katla(duz(b[1]));
  for (const y of YASAK) if (y.test(k)) s.push(`yasak: ${y.source}`);
  return s;
}

test('yeşil: /hakkimizda Altyapı bölümü ölçülen altyapıyla aynı (AL1 · AL2)', () => {
  assert.deepEqual(sorunlar(oku('hakkimizda.html')), []);
});

test('kırmızı: main cümleleri ve yanlış yer geri gelirse durur', () => {
  const h = oku('hakkimizda.html');
  const bolum = (x) => `<section><h2>Altyapı</h2>${x}</section>`;
  assert.deepEqual(sorunlar(h.replace(GIRIS.replace("'", "'"), 'Recla, kendi sunucusu olmayan dağıtık bir sistem:')),
    ['giriş cümlesi X ölçümüyle birebir değil', 'yasak: sunucusu olmayan']);
  assert.deepEqual(sorunlar(bolum(`<p>${GIRIS}</p><ul><li>Barındırma servisi (Frankfurt)</li><li>Otomasyon sunucusu: kiralık bulut sunucu (Falkenstein)</li>` +
    '<li>Veritabanı (Frankfurt)</li></ul><p>Altyapı trafiği hiçbir kişisel hesabın üzerinden geçmez.</p>')),
    ['otomasyon sunucusu satırı "frankfurt" demiyor', 'yasak: falkenstein', 'yasak: hicbir kisisel hesabin']);
  assert.deepEqual(sorunlar(bolum(`<p>${GIRIS}</p><ul><li>Barındırma (Frankfurt)</li><li>Veritabanı (Frankfurt)</li></ul>`)),
    ['otomasyon sunucusu satırı yok']);
});
