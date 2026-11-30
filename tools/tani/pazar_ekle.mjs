#!/usr/bin/env node
// Tanıma motoru · internetten gelen söz yalnız PAZAR kanıtı olur (recla-bilinc#590, ana kayıt #552).
// Mustafa (iş ortağı, 20 Kas 2026, birebir): «olur. bu zaten uzman talimati.»
//
// Sınıf: Kaynak İzi'nin PAZAR sınıfı ($/Robotlar/motor/kaynak_izi.py başlık belgesi, PAZAR_AD · pazar_sina):
// `NN-PAZAR*.md` dosyası, satırda alıntı ve URL birebir; ders sayılmaz, Kaynak İzi sayılmaz. Bu araç o dosyayı
// değiştirmez, yalnız onun denetiminden geçer. İnternet bilgisi kural olmaz, kol olmaz: yalnız «araştır» diyen bir
// ders kuralının (ARASTIR) altında «pazar kanıtı» olarak durur.
//
// Akış (satır başına):
//   1. ders_kurali ARASTIR içinde ve katalogda (api/_tani-bilgi.json) olmalı; değilse RET.
//   2. Kaynak sayfa açılır; etiketler, varlıklar ve boşluklar katlanır, harf korunur; alıntı birebir geçmeli.
//   3. Geçen satır tools/tani/pazar/01-PAZAR-TANI.md dosyasına eklenir: tarih · ders kuralı · URL · "alıntı" · iddia.
//   4. Dosyanın bütün satırları için geçici bir ders-kararları tablosu (`yol:satır` + tırnaklı alıntı + URL) yazılır
//      ve `python3 -I kaynak_izi.py dogrula` ile sınanır. Denetim geçmezse dosya eski hâline döner.
//
// Kullanım:
//   node tools/tani/pazar_ekle.mjs girdi.json      girdi: {ders_kurali, url, alinti, iddia} ya da bunların dizisi
//   node tools/tani/pazar_ekle.mjs denetle         yalnız mevcut dosyayı PAZAR denetiminden geçirir
// Çıkış: 0 hepsi kabul · 6 ret var · 2 kullanım ya da denetim aracı yok.
// Ortam: PAZAR_DOSYA (varsayılan tools/tani/pazar/01-PAZAR-TANI.md) · KAYNAK_IZI (kaynak_izi.py yolu) ·
//        PAZAR_YEREL_HTTP=1 yalnız sınama için http://127.0.0.1 / localhost kaynağına izin verir.
import { readFileSync, writeFileSync, existsSync, mkdtempSync } from 'node:fs';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const BURASI = path.dirname(fileURLToPath(import.meta.url));
const KOK = path.resolve(BURASI, '../..');
export const ARASTIR = Object.freeze({
  T0724: 'Haritalar: bölgede ilk 3 rakip',
  T0982: 'pazardaki başlıklar',
  T1296: 'nişteki üst kanalların konuları',
});
export const VARSAYILAN_DOSYA = path.join(BURASI, 'pazar', '01-PAZAR-TANI.md');
export const KAYNAK_IZI = process.env.KAYNAK_IZI || '/Users/thereader/Documents/$/Robotlar/motor/kaynak_izi.py';
const KATALOG = JSON.parse(readFileSync(path.join(KOK, 'api/_tani-bilgi.json'), 'utf8'));

// Katlama: eski bilgi_aday.mjs ile aynı (etiket, script/style, varlık, kıvrık tırnak, boşluk); harf korunur.
export const katla = s => String(s).replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/gi, ' ').replace(/<[^>]+>/g, ' ')
  .replace(/&nbsp;|&#160;/g, ' ').replace(/&amp;/g, '&').replace(/&quot;|[“”]/g, '"').replace(/&#39;|[‘’]/g, "'").replace(/\s+/g, ' ');

const YEREL = new Set(['127.0.0.1', 'localhost', '[::1]']);
const SATIR = /^\| (\d{4}-\d{2}-\d{2}) \| (T\d{4}) \| (\S+) \| "(.*)" \| (.*) \|$/;

// Girdiyi sınar ve satıra yazılacak biçime getirir; ağ yok.
export function girdiSina(g, { yerelHttp = process.env.PAZAR_YEREL_HTTP === '1' } = {}) {
  const kural = String((g && g.ders_kurali) || '').trim();
  if (!ARASTIR[kural]) return { ok: false, neden: `${kural || '(boş)'} «araştır» diyen kural değil (yalnız ${Object.keys(ARASTIR).join(', ')})` };
  if (!KATALOG.kurallar.some(k => k.id === kural)) return { ok: false, neden: `${kural} katalogda yok` };
  let u;
  try { u = new URL(String(g.url || '')); } catch { return { ok: false, neden: 'URL okunamadı' }; }
  const yerel = u.protocol === 'http:' && yerelHttp && YEREL.has(u.hostname);
  if (u.protocol !== 'https:' && !yerel) return { ok: false, neden: 'kaynak https değil' };
  const url = String(g.url).trim();
  if (/[\s|`<>«»]/.test(url) || /[.,;:!?)]$/.test(url)) return { ok: false, neden: 'URL satıra birebir yazılamaz (boşluk, |, ` ya da sonda noktalama)' };
  const alinti = katla(g.alinti || '').trim();
  if (alinti.length < 5 || alinti.length > 400) return { ok: false, neden: 'alıntı 5-400 harf olmalı' };
  if (alinti.includes('|')) return { ok: false, neden: 'alıntıda | var: tablo satırına birebir yazılamaz' };
  const iddia = String(g.iddia || '').replace(/\s+/g, ' ').replace(/\|/g, '/').trim();
  if (iddia.length < 10 || iddia.length > 600) return { ok: false, neden: 'iddia 10-600 harf olmalı' };
  return { ok: true, kural, url, alinti, iddia };
}

// Kaynak sayfada alıntı birebir (katlanmış) geçiyor mu?
export async function kaynakSina(url, alinti) {
  try {
    const r = await fetch(url, { headers: { 'user-agent': 'ReclaTaniBot/1.0 (+https://recla.app/tani)' }, redirect: 'follow', signal: AbortSignal.timeout(10000) });
    if (!r.ok) return { ok: false, neden: 'HTTP ' + r.status };
    return katla(await r.text()).includes(alinti) ? { ok: true } : { ok: false, neden: 'alıntı kaynakta birebir yok' };
  } catch (e) { return { ok: false, neden: e.name === 'TimeoutError' ? 'zaman aşımı' : 'erişilemedi' }; }
}

const BASLIK = `# 01-PAZAR-TANI · tanıma motorunun pazar kanıtı

Kaynak İzi PAZAR sınıfı (\`$/Robotlar/motor/kaynak_izi.py\`): okur sesi, ders değil, Kaynak İzi değil. Her satır bir
«araştır» diyen ders kuralının (${Object.entries(ARASTIR).map(([k, v]) => `${k} ${v}`).join(' · ')}) altında durur;
kural ya da kol olmaz. Satırı yalnız \`tools/tani/pazar_ekle.mjs\` ekler: alıntı kaynak sayfada birebir sınanır, sonra
dosya PAZAR denetiminden geçer. Elle düzeltme yok. Dayanak: recla-bilinc#590 · Mustafa (iş ortağı, 20 Kas 2026, birebir):
«olur. bu zaten uzman talimati.»

| tarih | ders kuralı | URL | alıntı (birebir) | iddia |
|---|---|---|---|---|
`;

export function dosyaOku(dosya) { return existsSync(dosya) ? readFileSync(dosya, 'utf8') : BASLIK; }
export function satirlar(metin) {
  return metin.split('\n').map((s, i) => { const m = SATIR.exec(s); return m && { no: i + 1, tarih: m[1], kural: m[2], url: m[3], alinti: m[4], iddia: m[5] }; }).filter(Boolean);
}

// Bütün dosyayı kaynak_izi.py PAZAR denetiminden geçirir.
export async function pazarDenetle(dosya) {
  const s = satirlar(dosyaOku(dosya));
  if (!s.length) return { ok: true, satir: 0, cikti: 'satır yok (denetlenecek PAZAR satırı yok)' };
  if (!existsSync(KAYNAK_IZI)) return { ok: false, kod: 2, cikti: 'kaynak_izi.py yok: ' + KAYNAK_IZI };
  const tablo = ['# pazar_ekle.mjs · geçici ders-kararları tablosu (PAZAR denetimi)', '',
    '| yer | alıntı | URL | ders kuralı |', '|---|---|---|---|',
    ...s.map(x => `| \`${path.resolve(dosya)}:${x.no}\` | "${x.alinti}" | ${x.url} | ${x.kural} |`)].join('\n') + '\n';
  const gecici = path.join(mkdtempSync(path.join(tmpdir(), 'pazar-')), 'ders-kararlari-pazar.md');
  writeFileSync(gecici, tablo);
  let kod = 0, cikti = '';
  try { cikti = (await promisify(execFile)('python3', ['-I', KAYNAK_IZI, 'dogrula', gecici], { timeout: 60000 })).stdout; }
  catch (e) { kod = typeof e.code === 'number' ? e.code : 2; cikti = (e.stdout || '') + (e.stderr || ''); }
  const ozet = (cikti.match(/^KAYNAK İZİ:.*$/m) || [''])[0];
  const pazar = +((ozet.match(/· pazar (\d+)/) || [])[1] || 0);
  return { ok: kod === 0 && pazar === s.length, kod, satir: s.length, pazar, ozet, cikti };
}

// Girdileri sınar, geçenleri ekler, dosyayı denetler; denetim geçmezse dosyayı eski hâline döndürür.
export async function ekle(girdiler, { dosya = process.env.PAZAR_DOSYA || VARSAYILAN_DOSYA, tarih = new Date() } = {}) {
  const once = dosyaOku(dosya);
  let metin = once;
  const sonuc = [];
  for (const g of girdiler) {
    const s = girdiSina(g);
    if (!s.ok) { sonuc.push({ ok: false, girdi: g, neden: s.neden }); continue; }
    const k = await kaynakSina(s.url, s.alinti);
    if (!k.ok) { sonuc.push({ ok: false, girdi: g, neden: k.neden }); continue; }
    if (satirlar(metin).some(x => x.kural === s.kural && x.url === s.url && x.alinti === s.alinti)) { sonuc.push({ ok: true, girdi: g, zatenVar: true }); continue; }
    metin = metin.replace(/\n*$/, '\n') + `| ${tarih.toISOString().slice(0, 10)} | ${s.kural} | ${s.url} | "${s.alinti}" | ${s.iddia} |\n`;
    sonuc.push({ ok: true, girdi: g, eklendi: true });
  }
  if (metin === once) return { sonuc, denetim: await pazarDenetle(dosya), yazildi: false };
  writeFileSync(dosya, metin);
  const denetim = await pazarDenetle(dosya);
  if (!denetim.ok) { writeFileSync(dosya, once); sonuc.forEach(x => { if (x.eklendi) { x.ok = false; x.eklendi = false; x.neden = 'PAZAR denetimi geçmedi'; } }); }
  return { sonuc, denetim, yazildi: denetim.ok };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [, , arg] = process.argv;
  const dosya = process.env.PAZAR_DOSYA || VARSAYILAN_DOSYA;
  if (arg === 'denetle') {
    const d = await pazarDenetle(dosya);
    console.log(d.cikti.trim());
    process.exit(d.ok ? 0 : (d.kod === 2 ? 2 : 6));
  }
  if (!arg || !existsSync(arg)) { console.log('kullanım: pazar_ekle.mjs <girdi.json> · pazar_ekle.mjs denetle'); process.exit(2); }
  const veri = JSON.parse(readFileSync(arg, 'utf8'));
  const r = await ekle(Array.isArray(veri) ? veri : [veri], { dosya });
  for (const x of r.sonuc) console.log(`${x.ok ? (x.zatenVar ? 'ZATEN VAR ' : 'KABUL     ') : 'RET       '} ${x.girdi.ders_kurali} · ${x.girdi.url}${x.ok ? '' : ' · ' + x.neden}`);
  console.log(r.denetim.ozet || r.denetim.cikti.trim());
  process.exit(r.denetim.kod === 2 ? 2 : (r.sonuc.every(x => x.ok) && r.denetim.ok ? 0 : 6));
}
