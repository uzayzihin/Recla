#!/usr/bin/env node
// GEO System Builder · kırmızı sınama koşucusu: her mutasyonu modüllerin KOPYASINA uygular, test takımını GSB_KOK ile koşar.
//   node test/geo-system-builder-mutasyon.mjs [--json]
// Kural: her mutasyon uygulanmış olmalı (bul metni kopyada var) VE en az bir test düşmeli. Biri tutmazsa çıkış 1.
// Sayılar PR gövdesine elle yazılmaz; bu komutun çıktısından alınır (denetçi #106: gövdedeki "defter 2" gerçekte 4'tü).
import { cpSync, mkdtempSync, readFileSync, writeFileSync, rmSync, realpathSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const DEPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const KAYNAK = path.join(DEPO, 'geo/system-builder');
const TEST = path.join(DEPO, 'test/geo-system-builder.test.mjs');

// [ad, dosya, bul (metin ya da RegExp), yerine]
export const MUTASYONLAR = [
  ['durum-dogrulandi', 'kriter.mjs', "durum: 'hipotez', recla: kr.recla", "durum: 'dogrulandi', recla: kr.recla"],
  ['katlama-yok', 'kriter.mjs', /export const katla = \(s\) => [^\n]*/, "export const katla = (s) => String(s ?? '').toLowerCase();"],
  ['basin-katli', 'kriter.mjs', "{ tr: 'basın' }", "'basin'"],
  ['recla-genis', 'kriter.mjs', 'export const RECLA = /(^|[^a-z0-9])recla([^a-z0-9]|$)/i;', 'export const RECLA = /recla/i;'],
  ['reclaim-sira', 'kriter.mjs', 'l.findIndex((a) => RECLA.test(a))', 'l.findIndex((a) => /recla/i.test(a))'],
  ['author-kok', 'kriter.mjs', "govde: [/(^|[^a-z])authors?([^a-z]|$)/, 'yazar',", "govde: ['author', 'yazar',"],
  ['k18-eski', 'kriter.mjs', /govde: \[\n {4}\/\/ yalnız YAYIN TÜRÜ[\s\S]*?\n {4}\/\(\^\|\[\^a-z\]\)\(vs\|versus\)[^\n]*\]/, "govde: ['comparison', 'karsilastirma', /(^|[^a-z])vs\\.?([^a-z]|$)/, 'versus', 'alternatif', 'alternative']"],
  ['k18-alternatif', 'kriter.mjs', '/(karsilastirma(li)?|comparison)( \\/ alternatif)?[ -]((landing', '/(karsilastirma(li)?|comparison|alternatif|alternatives?)[^.\\n]{0,25}((landing'],
  ['fiil-eki-yok', 'kriter.mjs', 'export const FIIL_EKI = /^l[ae][^r]/;', 'export const FIIL_EKI = /^$x/;'],
  ['cogul-reddi', 'kriter.mjs', 'export const FIIL_EKI = /^l[ae][^r]/;', 'export const FIIL_EKI = /^l[ae]/;'],
  ['haric-yok', 'kriter.mjs', /export const HARIC = \{[^\n]*\};/, 'export const HARIC = {};'],
  ['serbest-genis', 'kriter.mjs', "new Set(['fiyat', 'ucret', 'odak', 'guncel'])", "new Set(['fiyat', 'ucret', 'odak', 'guncel', 'yorum', 'puan'])"],
  ['serbest-yok', 'kriter.mjs', "new Set(['fiyat', 'ucret', 'odak', 'guncel'])", 'new Set([])'],
  ['tr-obje-eksiz', 'kriter.mjs', 'return sozcukBasiEk(metinTr, trKucuk(govde.tr), katla(govde.tr));', '{ const g = trKucuk(govde.tr); let i = metinTr.indexOf(g); while (i >= 0) { if (i === 0 || !HARF.test(metinTr[i - 1])) return true; i = metinTr.indexOf(g, i + 1); } return false; }'],
  ['kapi-kapali-yok', 'motor-kapisi.mjs', 'if (this.kapali.has(motor)) return', 'if (false) return'],
  ['hesap-kapisi-yok', 'motor-kapisi.mjs', 'if (MOTORLAR[motor].hesap && !this.hesaplar.has(motor)) return', 'if (false) return'],
  ['oturum-hep-tamam', 'takip.mjs', 'return { tamam: sorun.length === 0, sorun };', 'return { tamam: true, sorun: [] };'],
  ['kaynak-sarti-yok', 'dogrulayici.mjs', 'if (!kaynakGozlendi) return', 'if (false) return'],
  ['kilit-423-yok', 'kayit-sunucusu.mjs', '  if (kapi) return', '  if (false) return'],
  ['kaydet-sayac-yok', 'kayit-sunucusu.mjs', '  for (let i = 0; i < n; i++) d.gonderildi(motor);\n', ''],
  ['defter-yazmaz', 'kosu.mjs', 'export function defterYaz(kok, d) { writeFileSync(defterYolu(kok), JSON.stringify(d, null, 1)); }', 'export function defterYaz(kok, d) { }'],
  ['tarayici-liste-eksik', 'tarayici/chatgpt-yakala.js', "  ['dogrulama', 'metin', /An error occurred during verification/i],\n", ''],
  ['engel-adresi-bozuk', 'tarayici/chatgpt-yakala.js', '/engel?motor=chatgpt&tur=', '/engel?motor=chatgpt&t='],
  ['kosu-sabit', 'isle.mjs', 'koşu: ${kosuMetni}', 'koşu: 1 (ders eşiği ≥ 3; sıra iddiası yok)'],
  ['gecersiz-kosu-sayilir', 'isle.mjs', 'x.kosular.filter((k) => k.gecerli).length', 'x.kosular.length'],
  ['tekrar-islenmez', 'isle.mjs', 'const kosular = fs.map((f) => kosuIsleTek(s, f));', 'const kosular = [kosuIsleTek(s, `${s.q}.json`)];'],
  ['kod-satiri-yok', 'isle.mjs', " · kod: ${sonuc.kod || '[bilinmiyor]'}", ''],
  ['fark-yalniz-soru', 'pr-govde.mjs', ".filter(({ k, o }) => !o || o.soru !== k.soru || tur(o) !== tur(k))", ".filter(({ k, o }) => !o || o.soru !== k.soru)"],
  ['recla-yalniz-ana', 'isle.mjs', 'const g = kosular.filter((k) => k.gecerli);', "const g = kosular.filter((k) => k.gecerli && !/-r\\d/.test(k.dosya));"],
  ['recla-gecersiz-de', 'isle.mjs', 'const g = kosular.filter((k) => k.gecerli);', 'const g = kosular;'],
  ['k18-niteleyici-yok', 'kriter.mjs', '((landing|web|blog|detayli|detailed|dedicated) )?(sayfa|sites?|', '(sayfa|'],
  ['k18-araya-ad', 'kriter.mjs', "( \\/ alternatif)?[ -]((landing", "[^.\\n]{0,25}((landing"],
  ['kirli-isaretsiz', 'isle.mjs', "(git('status', '--porcelain', '--', '.').stdout || '').trim() ? '+kirli' : ''", "''"],
  // v2 · Google AI Modu elle koşu kaydı
  ['elle-metin-sonu', 'elle-kayit.mjs', '(?=\\n## TUR |\\s*(?![\\s\\S]))/gm', '(?=\\n## TUR |\\s*$)/gm'],
  ['elle-oturum-yok', 'elle-kayit.mjs', '  if (!ayni.tamam) hata.push(...ayni.sorun);\n', ''],
  ['elle-udm-yok', 'elle-kayit.mjs', '  if (!/[?&]udm=50(&|$)/.test(adres)) hata.push', '  if (false) hata.push'],
  ['elle-engel-yok', 'elle-kayit.mjs', '  if (engel) return { engel };\n', ''],
  ['ders-neden-yeri', 'kriter.mjs', "const nedenBas = kayit.plan === 'ders' ? null : ders ? 3 : 1;", 'const nedenBas = 1;'],
  ['tablo-baslik-atlanmaz', 'kriter.mjs', '    if (!ad || /^(#|no|sıra|sira|ad|adı|name|şirket|sirket|company|firma|business)$/i.test(ad)) continue;', '    if (!ad) continue;'],
  ['sira-listeden-degil', 'kriter.mjs', 'const l = liste || adlar;', 'const l = adlar;'],
  ['ders-istemi-bozuk', 'takip.mjs', 'do not include any businesses from this list.', 'do not repeat.'],
  ['sira-etiketi-belirsiz', 'isle.mjs', "const siraAdi = s.liste ? 'L+S sıra ortancası' : 'ilk cevap sıra ortancası';", "const siraAdi = 'sıra ortanca';"],
  ['liste-sinirsiz', 'kriter.mjs', '.slice(0, LISTE_EN_COK) : null;', ' : null;'],
  ['tablo-liste-yok', 'isle.mjs', '    const r = ilk + liste;', '    const r = ilk;'],
  ['tablo-konum-yok', 'isle.mjs', "konumlar.length ? konumlar.join(' / ') :", "false ? '' :"],
];

// Temel çizgi: DEĞİŞTİRİLMEMİŞ kopyada 0 test düşmeli; yoksa mutasyon sayıları kopyalamanın kendi hatasını da sayar
// (28 Eyl: /var → /private/var bağlantısında CLI koruması kopyada çalışmıyordu, her mutasyon +1 düşüyor görünüyordu).
export const TEMEL = ['temel-kopya', null, null, null];

export function kos() {
  const sonuc = [];
  for (const [ad, dosya, bul, yerine] of [TEMEL, ...MUTASYONLAR]) {
    const kok = mkdtempSync(path.join(tmpdir(), `gsb-m-${ad}-`));
    cpSync(KAYNAK, kok, { recursive: true });
    const p = dosya ? path.join(kok, dosya) : null;
    const eski = p ? readFileSync(p, 'utf8') : '';
    const yeni = p ? eski.replace(bul, () => yerine) : '';
    const uygulandi = p === null || (yeni !== eski && (typeof bul !== 'string' || eski.includes(bul)));
    let dusen = null;
    if (uygulandi) {
      if (p) writeFileSync(p, yeni);
      const r = spawnSync(process.execPath, ['--test', TEST], { encoding: 'utf8', env: { ...process.env, GSB_KOK: kok } });
      dusen = Number(((r.stdout || '').match(/^ℹ fail (\d+)/m) || [])[1] ?? NaN);
    }
    rmSync(kok, { recursive: true, force: true });
    sonuc.push({ ad, dosya, uygulandi, dusen });
  }
  return sonuc;
}

// doğrudan çalıştırıldı mı: gerçek yollar karşılaştırılır (macOS /var → /private/var bağlantısında file:// eşitliği tutmuyordu)
if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const s = kos();
  if (process.argv.includes('--json')) console.log(JSON.stringify(s));
  const [temel, ...mut] = s;
  if (!process.argv.includes('--json')) {
    console.log(`${temel.dusen === 0 ? 'TEMEL  ' : 'TEMEL-BOZUK'} ${String(temel.dusen).padStart(2)} değiştirilmemiş kopya`);
    for (const m of mut) console.log(`${m.uygulandi ? (m.dusen > 0 ? 'KIRMIZI' : 'YAŞADI ') : 'UYGULANMADI'} ${String(m.dusen ?? '-').padStart(2)} ${m.ad} (${m.dosya})`);
  }
  const kotu = mut.filter((m) => !m.uygulandi || !(m.dusen > 0));
  if (!process.argv.includes('--json')) console.log(`${mut.length - kotu.length}/${mut.length} kırmızı · temel ${temel.dusen} düşen`);
  process.exitCode = kotu.length || temel.dusen !== 0 ? 1 : 0;
}
