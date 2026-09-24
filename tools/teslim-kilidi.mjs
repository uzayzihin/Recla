#!/usr/bin/env node
// =============================================================================
// TESLİM BEKÇİSİ · TAM KİLİT — kilit dosyasını üreten / denetleyen yardımcı. Elle sha yazılmaz.
//
//   node tools/teslim-kilidi.mjs          denetle: kilit dosyası güncel mi? (fark varsa listeler, çıkış 1)
//   node tools/teslim-kilidi.mjs --yaz    test/kilit/teslim-bekcisi.sha256'yı şimdiki dosyalardan YENİDEN yazar
//                                         ve hangi satırların değiştiğini gösterir
//
// Ne zaman --yaz: kilitli 4 dosyadan birinde (n8n-workflows/{mail-bounce,resend-bekci,resend-geriye-donuk}.json ·
// supabase/migrations/0077_teslim_bekcisi.sql) BİLİNÇLİ bir değişiklik yaptıysan. Kilit dosyası değişikliği AYNI
// PR'a girer; PR gövdesine hangi dosyanın neden değiştiğini yaz. Değişikliği sen yapmadıysan --yaz KOŞMA: önce
// farkın nereden geldiğini bul (git diff). Kanonik biçim ve hariç alanlar: test/kilit/kanonik.mjs.
// =============================================================================
import fs from 'node:fs';
import path from 'node:path';
import { KOK, KILIT_DOSYASI, dosyalariOku, kilitMetni, kilitFarklari, kilidiAyristir } from '../test/kilit/kanonik.mjs';

const yol = path.join(KOK, KILIT_DOSYASI);
const yeni = kilitMetni(dosyalariOku());
const eski = fs.existsSync(yol) ? fs.readFileSync(yol, 'utf8') : '';

if (process.argv.includes('--yaz')) {
  if (eski === yeni) { console.log(`değişiklik yok: ${KILIT_DOSYASI} güncel`); process.exit(0); }
  const e = kilidiAyristir(eski).ozet; const y = kilidiAyristir(yeni).ozet;
  const degisen = [];
  for (const [a, h] of y) if (e.get(a) !== h) degisen.push(`${e.has(a) ? '~' : '+'} ${a}`);
  for (const a of e.keys()) if (!y.has(a)) degisen.push(`− ${a}`);
  fs.mkdirSync(path.dirname(yol), { recursive: true });
  fs.writeFileSync(yol, yeni);
  console.log(`${KILIT_DOSYASI} yazıldı · değişen satır: ${degisen.length}`);
  for (const s of degisen) console.log('  ' + s);
  console.log('\nŞimdi: bu dosyayı değişiklikle AYNI commit/PR\'a koy ve PR gövdesine gerekçe yaz (hangi dosya, ne değişti, neden).');
  process.exit(0);
}

const farklar = eski ? kilitFarklari(dosyalariOku(), eski) : [`${KILIT_DOSYASI} yok → node tools/teslim-kilidi.mjs --yaz`];
if (!farklar.length && eski !== yeni) farklar.push(`${KILIT_DOSYASI}: özetler tutuyor ama metin üreticinin çıktısıyla aynı değil (elle düzenlenmiş) → --yaz`);
if (farklar.length) { console.log('KİLİT KIRMIZI\n  ' + farklar.join('\n  ')); process.exit(1); }
console.log(`KİLİT YEŞİL: ${KILIT_DOSYASI} güncel`);
