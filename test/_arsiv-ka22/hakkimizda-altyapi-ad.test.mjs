// KA22 · DKS §AL4 arşivi (12 Eki 2026): /hakkimizda altyapı listesinde SAĞLAYICI ADI beklentisi. Varsayılan koşu taramaz.
// Elle: node --test test/_arsiv-ka22/hakkimizda-altyapi-ad.test.mjs · eşleme: test/_arsiv-ka22/ESLEME.md
// Kaynak: test/kucukler.test.mjs "hakkimizda: görünür metinde Hetzner 0" (aws ec2 + frankfurt ad şartı) · test/hukuk-altyapi.test.mjs
// SAYFA'daki 'hakkimizda.html' (EN_AZ { Supabase: 1, 'n8n sunucusu': 1, Vercel: 1 }). Ad gösterimi magician'ın onaylı tasarım
// kararıyla (9 Eki, sağlayıcı adları genel: "barındırma" · "veritabanı" · "otomasyon sunucusu") kalktı. Doğruluk koşulu (liste ölçülen
// altyapıyla eşleşir · yanlış yer/sağlayıcı 0) test/hakkimizda-altyapi.test.mjs'te, gevşemeden.
// Bu dosya old/hakkimizda.html'i (adlı eski sayfa) ölçer: koşul orada hâlâ yeşil olmalı.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { k22Eski } from '../_ka22.mjs';
import { denetle } from '../hukuk-altyapi.test.mjs';

const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const oku = (f) => readFileSync(path.join(KOK, k22Eski(f)), 'utf8');
const katla = (s) => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ı/g, 'i').toLowerCase();
const gorunur = (s) => s.replace(/<script[\s>][\s\S]*?<\/script>/g, ' ').replace(/<style[\s>][\s\S]*?<\/style>/g, ' ')
  .replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');

test('hakkimizda (arşiv sayfası): görünür metinde "Hetzner" 0 · sunucu satırı AWS EC2 · Frankfurt', () => {
  const k = katla(gorunur(oku('hakkimizda.html')));
  assert.equal((k.match(/hetzner/g) || []).length, 0);
  assert.ok(k.includes('aws ec2') && k.includes('frankfurt'), 'sunucu satırı ölçülen yeri (AWS EC2 · Frankfurt) demiyor');
});

test('hakkimizda (arşiv sayfası): işleyen yeri ve sağlayıcısı ölçülen gerçekle aynı (adlı EN_AZ)', () => {
  const [sorun, sayi] = denetle('hakkimizda.html', oku('hakkimizda.html'));
  for (const [o, n] of Object.entries({ Supabase: 1, 'n8n sunucusu': 1, Vercel: 1 })) assert.ok((sayi[o] || 0) >= n, `"${o}" adayı ${sayi[o] || 0} < ${n}`);
  assert.deepEqual(sorun, []);
});
