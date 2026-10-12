#!/usr/bin/env node
// GEO System Builder · koşu işleyici (ağsız, ücretsiz): kayıt dizinindeki yakalamaları okur →
//   aynı-oturum sınaması (takip.ayniOturum) · soru tablosu · kriter tablosu (hipotez) · kaynak türü sayımı · kriter fişi (pr-fisi).
// Kullanım: node geo/system-builder/isle.mjs <kayit-dizini> [--motor chatgpt] [--engel-json <dosya>]
//   Çıktı: <kayit>/sonuc.json · <kayit>/tablo.md · <kayit>/kriter-fisi.md
import { readFileSync, writeFileSync, existsSync, readdirSync, realpathSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { kayitPlani, ayniOturum } from './takip.mjs';
import { soruIsle, kriterTablosu } from './kriter.mjs';
import { fisUret } from './pr-fisi.mjs';

const BURASI = path.dirname(fileURLToPath(import.meta.url));

export function kosuIsle(kayitDizini, motor = 'chatgpt', engeller = []) {
  const { sorular } = JSON.parse(readFileSync(path.join(BURASI, 'sorular.json'), 'utf8'));
  const md = path.join(kayitDizini, motor);
  const dosyalar = existsSync(md) ? readdirSync(md).sort() : [];
  // Bir sorunun her koşusu (qNN.json + tekrarlar qNN-rK.json) işlenir; yalnız aynı-oturum sınamasını geçen koşu sayılır.
  // "Eşik sağlandı" DOSYA sayısından değil İŞLENMİŞ GEÇERLİ koşu sayısından çıkar (denetçi #106 @9fa6574).
  const kosuIsleTek = (s, f) => {
    const kayit = JSON.parse(readFileSync(path.join(md, f), 'utf8'));
    const ilkAst = kayit.turlar.find((x) => x.rol === 'assistant');
    const plan = kayitPlani(kayit, s.dil, kayit.plan ? (kayit.ilkAd ?? null) : (ilkAst && ilkAst.varliklar[0]) || null);
    return { dosya: f, zaman: kayit.zaman, oturum: kayit.oturum, konum: kayit.konum ?? null, ayniOturum: ayniOturum(kayit, s.sorgu, plan), ...soruIsle(s.q, kayit) };
  };
  const satir = [];
  for (const s of sorular) {
    const fs = dosyalar.filter((f) => new RegExp(`^${s.q}(-r[1-9])?\\.json$`).test(f));
    if (!fs.includes(`${s.q}.json`)) { satir.push({ ...s, olculdu: false, sebep: 'dosya yok', kosular: [] }); continue; }
    const kosular = fs.map((f) => kosuIsleTek(s, f));
    const ana = kosular.find((k) => k.dosya === `${s.q}.json`);
    // kriter tablosu ana koşudan (takip cevapları); anılma/sıra her geçerli koşudan (ders C1: çok koşu)
    const km = kosular.map((k) => ({ dosya: k.dosya, gecerli: k.ayniOturum.tamam, reclaAnildi: k.reclaAnildi, sira: k.sira, adlar: k.adlar }));
    satir.push({ ...s, olculdu: true, ...ana, kosular: km, recla: reclaBirlesik(km) });
  }
  const gecerli = satir.filter((x) => x.olculdu && x.ayniOturum.tamam);
  const kosuSay = satir.filter((x) => x.olculdu).map((x) => x.kosular.filter((k) => k.gecerli).length);
  const dosyaSay = satir.filter((x) => x.olculdu).map((x) => x.kosular.length);
  const kosu = kosuSay.length ? { en_az: Math.min(...kosuSay), en_cok: Math.max(...kosuSay), dosya: Math.max(...dosyaSay) } : { en_az: 0, en_cok: 0, dosya: 0 };
  return { motor, sorular, satir, tablo: kriterTablosu(gecerli), engeller, kosu };
}

/** Tabloyu basan kodun sürümü: git kısa sha; dizinde işlenmemiş değişiklik varsa "+kirli" (tablo o commit'in çıktısı değildir). */
export function kodSurumu(dizin) {
  const git = (...a) => spawnSync('git', ['-C', dizin, ...a], { encoding: 'utf8' });
  const sha = (git('rev-parse', '--short', 'HEAD').stdout || '').trim();
  if (!sha) return null;
  return sha + ((git('status', '--porcelain', '--', '.').stdout || '').trim() ? '+kirli' : '');
}

/**
 * Recla anılması TÜM GEÇERLİ koşulardan (ana + tekrarlar; yalnız aynı-oturumu geçenler). Tablo, özet ve PR gövdesi bunu okur.
 * (Denetçi #106 @2529a85: yorum "her geçerli koşudan" diyordu ama tablo/özet yalnız ana koşuyu sayıyordu; 10 soru × 3 koşuda
 *  r2'de 10/10 Recla varken tablo "Recla ilk cevapta 0" basıyordu.)
 */
export function reclaBirlesik(kosular) {
  const g = kosular.filter((k) => k.gecerli);
  const sira = g.map((k) => k.sira).filter((x) => x !== null && x !== undefined).sort((a, b) => a - b);
  return {
    kosu: g.length,
    anildi: g.filter((k) => k.reclaAnildi.ilkCevap || k.reclaAnildi.ilkKaynak).length,
    metin: g.filter((k) => k.reclaAnildi.ilkCevap).length,
    kaynak: g.filter((k) => k.reclaAnildi.ilkKaynak).length,
    siraOrtanca: sira.length ? sira[Math.floor((sira.length - 1) / 2)] : null,
  };
}

/** Özet sayıları (CLI satırı ve PR gövdesi aynı kaynaktan). */
export function ozet(sonuc) {
  const g = sonuc.satir.filter((x) => x.olculdu);
  return {
    olculen: g.length, toplam: sonuc.satir.length, ayniOturum: g.filter((x) => x.ayniOturum.tamam).length,
    reclaSoru: g.filter((x) => x.recla && x.recla.anildi > 0).length,
    reclaKosu: g.reduce((t, x) => t + (x.recla ? x.recla.anildi : 0), 0), gecerliKosu: g.reduce((t, x) => t + (x.recla ? x.recla.kosu : 0), 0),
    yontemsiz: g.filter((x) => x.beyan === 'yontemsiz').length, secimYok: g.filter((x) => x.beyan === 'secim-yok').length,
  };
}
export const ozetSatiri = (o) => `ölçülen ${o.olculen}/${o.toplam} · aynı oturum ${o.ayniOturum} · Recla ilk cevapta ${o.reclaSoru} soru (${o.reclaKosu}/${o.gecerliKosu} geçerli koşu) · yöntemsiz ${o.yontemsiz} · seçim yok ${o.secimYok}`;

export function tabloMd(sonuc) {
  const t = [];
  // ders C1: konum ve koşu sayısı her tabloda (Ç3 · Ç4)
  const k = sonuc.kosu || { en_az: 0, en_cok: 0 };
  const kosuMetni = (k.en_az === k.en_cok ? `${k.en_az}` : `${k.en_az}-${k.en_cok}`) + (k.dosya > k.en_cok ? ` geçerli (dosya ${k.dosya})` : '')
    + (k.en_az >= 3 ? ' (ders eşiği ≥ 3 sağlandı)' : ' (ders eşiği ≥ 3; sıra iddiası yok)');
  // konum: kayıtların kendi alanından (elle kayıtta kullanıcı yazar); yoksa ölçülmedi
  const konumlar = [...new Set(sonuc.satir.filter((x) => x.olculdu && x.konum).map((x) => x.konum))];
  const konum = sonuc.konum || (konumlar.length ? konumlar.join(' / ') : '[ÖLÇÜLMEDİ] motor ayarı yok (girişsiz), IP ülkesi kaydedilmedi');
  t.push(`Motor: ${sonuc.motor} · kod: ${sonuc.kod || '[bilinmiyor]'} · koşu: ${kosuMetni} · konum: ${konum}`, '');
  t.push(`| q | Dil | Sorgu | Aynı oturum | İlk cevaptaki adlar (sıra) | Kaynak (türler) | Recla | Kriter beyanı (T1/T2/T3) | Seçim beyanı (T1-T2) |`, '|---|---|---|---|---|---|---|---|---|');
  for (const s of sonuc.satir) {
    if (!s.olculdu) { t.push(`| ${s.q} | ${s.dil} | ${s.sorgu} | ÖLÇÜLEMEDİ: ${s.sebep} | | | | | |`); continue; }
    const tur = Object.entries(s.kaynakTurleri).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k} ${n}`).join(' · ') || '—';
    const kr = Object.entries(s.kriterler).map(([k, v]) => `${k}:${['T1', 'T2', 'T3'].filter((x) => v[x]).join('')}`).join(' ') || '—';
    // Recla tüm geçerli koşulardan (reclaBirlesik); ders planında ek olarak ana koşunun L+S liste sırası, site sayısı, sponsorlu
    const R = s.recla;
    // sıra etiketi hangi listeden geldiğini söyler: ders planı → L+S tablosu (≤ 40), v1 → ilk cevabın ad sırası
    const siraAdi = s.liste ? 'L+S sıra ortancası' : 'ilk cevap sıra ortancası';
    const ilk = R.anildi ? `EVET ${R.anildi}/${R.kosu} koşu (metin ${R.metin} · kaynak ${R.kaynak} · ${siraAdi} ${R.siraOrtanca ?? '—'})` : `hayır (0/${R.kosu} koşu)`;
    const liste = s.liste ? ` · L+S liste sırası ${s.sira ?? '—'}/${s.liste.length} · site ${s.siteSayisi ?? '—'} · sponsorlu ${s.sponsorlu === null ? '—' : s.sponsorlu ? 'evet' : 'hayır'}` : '';
    const r = ilk + liste;
    t.push(`| ${s.q} | ${s.dil} | ${s.sorgu} | ${s.ayniOturum.tamam ? 'evet' : 'HAYIR: ' + s.ayniOturum.sorun.join('; ')} | ${s.adlar.slice(0, 6).join(', ') || '— (adlı varlık yok)'} | ${s.kaynak} (${tur}) | ${r} | ${kr} | ${s.beyan || '—'} |`);
  }
  t.push('', '| Kriter | Ders (GEO-DERS-DERIN §1) | Beyan eden soru | T1 · T2 · T3 | Durum |', '|---|---|---|---|---|');
  for (const k of sonuc.tablo) t.push(`| ${k.kod} ${k.ad} | ${k.ders ? k.ders.join(' ') : 'ders dışı'} | ${k.soru}/${sonuc.satir.filter((x) => x.olculdu && x.ayniOturum.tamam).length} | ${k.tur.T1} · ${k.tur.T2} · ${k.tur.T3} | ${k.durum} |`);
  if (sonuc.engeller.length) t.push('', '| Motor | Engel | Zaman | Adres |', '|---|---|---|---|', ...sonuc.engeller.map((e) => `| ${e.motor} | ${e.engel} | ${e.t} | ${e.url} |`));
  return t.join('\n') + '\n';
}

// doğrudan çalıştırıldı mı: gerçek yollar karşılaştırılır (macOS /var → /private/var bağlantısında file:// eşitliği tutmuyordu)
if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const dizin = path.resolve(process.argv[2] || '.');
  const a = process.argv.slice(3);
  const motor = a.includes('--motor') ? a[a.indexOf('--motor') + 1] : 'chatgpt';
  // engeller: koşu defteri (defter.json, kosu.mjs / kayıt sunucusu yazar); elle yazılmış liste yalnız --engel-json ile (eski koşular)
  const defter = path.join(dizin, 'defter.json');
  const engeller = a.includes('--engel-json') ? JSON.parse(readFileSync(a[a.indexOf('--engel-json') + 1], 'utf8'))
    : existsSync(defter) ? JSON.parse(readFileSync(defter, 'utf8')).olay || [] : [];
  const sonuc = kosuIsle(dizin, motor, engeller);
  // tablo hangi kodla basıldı (denetçi #106: kayıttaki tablo.md ile PR başı eşleşsin) — çalışma ağacı kirliyse "+kirli"
  sonuc.kod = kodSurumu(BURASI);
  writeFileSync(path.join(dizin, 'sonuc.json'), JSON.stringify(sonuc, null, 1));
  writeFileSync(path.join(dizin, 'tablo.md'), tabloMd(sonuc));
  writeFileSync(path.join(dizin, 'kriter-fisi.md'), fisUret({ tablo: sonuc.tablo, sorular: sonuc.sorular, olculen: sonuc.satir.filter((x) => x.olculdu && x.ayniOturum.tamam).map((x) => x.q), tarih: new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Istanbul' }), kayitDizini: dizin.replace(/^.*\/Robotlar\//, 'Robotlar/') }));
  const g = sonuc.satir.filter((x) => x.olculdu);
  console.log(`${motor}: ${ozetSatiri(ozet(sonuc))}`);
}
