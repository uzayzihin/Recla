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
//
// Göç kuralı (5. tur): supabase/migrations/ altında 0077 DIŞINDAKİ bir dosya 0077'nin nesnelerinden birini
// create / replace / alter / drop / grant / revoke ediyorsa denetim KIRMIZI. --yaz bunu geçirmez: izin yalnız
// test/kilit/kanonik.mjs → GOC_IZINLERI'ne gerekçeyle girilerek verilir (sonra --yaz izni başlığa yazar).
// =============================================================================
import fs from 'node:fs';
import path from 'node:path';
import { KOK, KILIT_DOSYASI, dosyalariOku, kilitMetni, kilitFarklari, kilidiAyristir, gocDenetimi } from '../test/kilit/kanonik.mjs';

const yol = path.join(KOK, KILIT_DOSYASI);
const yeni = kilitMetni(dosyalariOku());
const eski = fs.existsSync(yol) ? fs.readFileSync(yol, 'utf8') : '';
const goc = gocDenetimi().farklar;
const gocKirmizi = () => {
  if (!goc.length) return false;
  console.log('\nGÖÇ KURALI KIRMIZI (--yaz bunu geçirmez)\n  ' + goc.join('\n  '));
  return true;
};

if (process.argv.includes('--yaz')) {
  if (eski === yeni) { console.log(`değişiklik yok: ${KILIT_DOSYASI} güncel`); process.exit(gocKirmizi() ? 1 : 0); }
  const E = kilidiAyristir(eski); const Y = kilidiAyristir(yeni);
  const e = E.ozet; const y = Y.ozet;
  const degisen = [];
  for (const b of new Set([...Object.keys(E.baslik), ...Object.keys(Y.baslik)])) {
    if (E.baslik[b] !== Y.baslik[b]) degisen.push(`~ başlık '${b}': ${E.baslik[b] ?? '(satır yok)'} → ${Y.baslik[b] ?? '(satır yok)'}`);
  }
  for (const [a, h] of y) if (e.get(a) !== h) degisen.push(`${e.has(a) ? '~' : '+'} ${a}`);
  for (const a of e.keys()) if (!y.has(a)) degisen.push(`− ${a}`);
  fs.mkdirSync(path.dirname(yol), { recursive: true });
  fs.writeFileSync(yol, yeni);
  console.log(`${KILIT_DOSYASI} yazıldı · değişen satır: ${degisen.length}`);
  for (const s of degisen) console.log('  ' + s);
  console.log('\nŞimdi: bu dosyayı değişiklikle AYNI commit/PR\'a koy ve PR gövdesine gerekçe yaz (hangi dosya, ne değişti, neden).');
  process.exit(gocKirmizi() ? 1 : 0);
}

const farklar = eski ? kilitFarklari(dosyalariOku(), eski) : [`${KILIT_DOSYASI} yok → node tools/teslim-kilidi.mjs --yaz`];
if (!farklar.length && eski !== yeni) farklar.push(`${KILIT_DOSYASI}: özetler tutuyor ama metin üreticinin çıktısıyla aynı değil (elle düzenlenmiş) → --yaz`);
if (farklar.length) console.log('KİLİT KIRMIZI\n  ' + farklar.join('\n  '));
if (gocKirmizi() || farklar.length) process.exit(1);
console.log(`KİLİT YEŞİL: ${KILIT_DOSYASI} güncel · göç kuralı yeşil (0077 nesnelerine başka göç dokunmuyor)`);
