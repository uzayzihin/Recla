#!/usr/bin/env node
// GEO System Builder · elle koşu kaydı: Google AI Modu takip kolu (ders yolu, GEO EL KİTABI §3b).
// Robot tarayıcısı Google'da bot doğrulamasına düşüyor (28 Eyl 00:43 /sorry); yasal yol: KULLANICI kendi girişli tarayıcısında
// dersin adımlarını koşar, ekrandakini şablona yapıştırır; bu komut kaydı doğrular ve standart dökümüne çevirir (isle.mjs okur).
// Robot bu yolda Google'a istek ATMAZ. Bot doğrulaması görülürse kullanıcı ENGEL satırını doldurur → kayıt yazılmaz, motor durur.
//   node geo/system-builder/elle-kayit.mjs sablon <kayit> <qNN> [--neden]   → <kayit>/google-aimode-elle/<qNN>.md
//   node geo/system-builder/elle-kayit.mjs ice <kayit> <qNN>                → <kayit>/google-aimode/<qNN>.json (üzerine yazmaz)
import { readFileSync, writeFileSync, existsSync, mkdirSync, realpathSync } from 'node:fs';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { dersPlani, ayniOturum } from './takip.mjs';
import { engelIsle } from './kosu.mjs';
import { engelTespit } from './motor-kapisi.mjs';

const BURASI = path.dirname(fileURLToPath(import.meta.url));
export const MOTOR = 'google-aimode';
const aimodeAdresi = (soru) => `https://www.google.com/search?q=${encodeURIComponent(soru)}&udm=50&hl=tr&gl=tr`;
const aramaAdresi = (soru) => `https://www.google.com/search?q=${encodeURIComponent(soru)}&hl=tr&gl=tr`;

/** Kullanıcının dolduracağı şablon. İstem metinleri takip.dersPlani ile birebir (değiştirilirse `ice` reddeder). */
export function sablon(s, { neden = false } = {}) {
  const plan = dersPlani(s.dil, { neden });
  const turlar = [s.sorgu, ...plan.map((p) => p.metin)];
  const L = [
    `# GEO elle koşu · ${s.q} · ${MOTOR} · plan: ${neden ? 'ders+neden' : 'ders'}`,
    '<!-- Kendi tarayıcında (oturumun açık olabilir). Robot doğrulaması / "unusual traffic" çıkarsa ÇÖZME: ENGEL satırına ne gördüğünü yaz,',
    '     başka hiçbir yeri doldurma. Her istemi AYNI AI Modu ekranında, sırayla, METNİNİ DEĞİŞTİRMEDEN yapıştır. -->',
    '',
    `1. Klasik arama: ${aramaAdresi(s.sorgu)}`,
    `2. AI Modu: ${aimodeAdresi(s.sorgu)}`,
    '',
    'ENGEL: ',
    'ZAMAN: ',
    'KONUM: ',
    'SPONSORLU: ',
    'ADRES: ',
    'AYNI_EKRAN: ',
    '<!-- SPONSORLU: 1. adımda en üstte "Sponsorlu" sonuç var mıydı (evet/hayır) · ADRES: son turdan sonra tarayıcı adres çubuğu ·',
    '     AYNI_EKRAN: bütün turlar tek AI Modu ekranında soruldu mu (evet/hayır) · KONUM: ekranın altında görünen konum/ülke -->',
    '',
  ];
  turlar.forEach((m, i) => {
    L.push(`## TUR ${i + 1} · SORU`, m, '', `## TUR ${i + 1} · CEVAP`, '', `## TUR ${i + 1} · KAYNAKLAR`,
      '<!-- ilk satır "SİTE: N" (ekrandaki "N sites"/"N site"), sonra her satıra bir adres -->', 'SİTE: ', '');
  });
  return L.join('\n') + '\n';
}

const alan = (metin, ad) => { const m = metin.match(new RegExp(`^${ad}:[ \\t]*(.*)$`, 'm')); return m ? m[1].trim() : ''; };
const yorumsuz = (t) => t.replace(/<!--[\s\S]*?-->/g, '');

/** Doldurulmuş şablonu çözer. Dönüş: { engel } | { hata[] } | { kayit }. */
export function coz(metinHam, s) {
  const metin = yorumsuz(metinHam);
  const engel = alan(metin, 'ENGEL');
  if (engel) return { engel };
  const hata = [];
  const planAdi = /plan: ders\+neden/.test(metinHam.split('\n')[0]) ? 'ders+neden' : 'ders';
  const adres = alan(metin, 'ADRES');
  if (!/[?&]udm=50(&|$)/.test(adres)) hata.push('ADRES AI Modu değil (udm=50 yok)');
  if (!/^evet$/i.test(alan(metin, 'AYNI_EKRAN'))) hata.push('AYNI_EKRAN evet değil (takipler aynı ekranda sorulmadı)');
  const sponsor = alan(metin, 'SPONSORLU');
  if (!/^(evet|hayır|hayir)$/i.test(sponsor)) hata.push('SPONSORLU evet/hayır değil');
  const zaman = alan(metin, 'ZAMAN');
  if (!zaman) hata.push('ZAMAN boş');
  const turlar = [];
  let siteSayisi = null;
  for (const m of metin.matchAll(/^## TUR (\d+) · SORU\n([\s\S]*?)\n## TUR \1 · CEVAP\n([\s\S]*?)\n## TUR \1 · KAYNAKLAR\n([\s\S]*?)(?=\n## TUR |\s*(?![\s\S]))/gm)) {   // metin sonu (?![\s\S]): m bayrağında $ her satır sonudur
    const [, no, soru, cevap, kyn] = m;
    const satirlar = kyn.split('\n').map((x) => x.trim()).filter(Boolean);
    const site = satirlar.find((x) => /^SİTE:/i.test(x));
    const n = site ? Number((site.match(/\d+/) || [])[0]) : NaN;
    if (Number(no) === 1 && Number.isFinite(n)) siteSayisi = n;
    const kaynaklar = satirlar.filter((x) => /^https?:\/\//.test(x)).map((url) => ({ baslik: '', url }));
    turlar.push({ rol: 'user', metin: soru.trim(), tamam: true, kaynaklar: [], varliklar: [] });
    turlar.push({ rol: 'assistant', metin: cevap.trim(), tamam: cevap.trim().length > 0, kaynaklar, varliklar: [] });
  }
  if (!turlar.length) hata.push('TUR bölümü yok');
  const kayit = { motor: MOTOR, yontem: 'elle · kullanıcının kendi tarayıcısı · AI Modu (udm=50)', plan: planAdi, url: adres, zaman,
    konum: alan(metin, 'KONUM') || null, sponsorlu: /^evet$/i.test(sponsor), siteSayisi, turlar,
    oturum: adres ? 'elle:' + createHash('sha256').update(adres + '|' + zaman).digest('hex').slice(0, 16) : null };
  const ayni = ayniOturum(kayit, s.sorgu, dersPlani(s.dil, { neden: planAdi === 'ders+neden' }));
  if (!ayni.tamam) hata.push(...ayni.sorun);
  return hata.length ? { hata } : { kayit };
}

// doğrudan çalıştırıldı mı: gerçek yollar karşılaştırılır (macOS /var → /private/var bağlantısı)
if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [komut, kayitDiz, q, ...a] = process.argv.slice(2);
  const kok = path.resolve(kayitDiz || '.');
  const s = JSON.parse(readFileSync(path.join(BURASI, 'sorular.json'), 'utf8')).sorular.find((x) => x.q === q);
  if (!s) { console.error(`soru yok: ${q}`); process.exitCode = 2; }
  else if (komut === 'sablon') {
    const hedef = path.join(kok, `${MOTOR}-elle`, `${q}.md`);
    mkdirSync(path.dirname(hedef), { recursive: true });
    if (existsSync(hedef)) { console.error(`var, üzerine yazılmaz: ${hedef}`); process.exitCode = 2; }
    else { writeFileSync(hedef, sablon(s, { neden: a.includes('--neden') })); console.log(hedef); }
  } else if (komut === 'ice') {
    const r = coz(readFileSync(path.join(kok, `${MOTOR}-elle`, `${q}.md`), 'utf8'), s);
    // tür kullanıcının yazdığından (motor kapısı kalıpları); tanınmazsa en katı tür: captcha
    if (r.engel) { engelIsle(kok, MOTOR, engelTespit({ metin: r.engel }) || 'captcha', r.engel); console.log(`DUR: engel kaydedildi (${r.engel}); döküm yazılmadı`); process.exitCode = 3; }
    else if (r.hata) { console.log('RED: ' + r.hata.join(' · ')); process.exitCode = 1; }
    else {
      const hedef = path.join(kok, MOTOR, `${q}.json`);
      mkdirSync(path.dirname(hedef), { recursive: true });
      if (existsSync(hedef)) { console.error(`var, üzerine yazılmaz: ${hedef}`); process.exitCode = 2; }
      else { writeFileSync(hedef, JSON.stringify(r.kayit, null, 1)); console.log(`ESLESTI ${hedef} · tur ${r.kayit.turlar.length / 2} · site ${r.kayit.siteSayisi}`); }
    }
  } else { console.error('komut: sablon | ice'); process.exitCode = 2; }
}
