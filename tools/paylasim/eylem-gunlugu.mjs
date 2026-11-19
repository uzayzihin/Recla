// Eylem günlüğü motoru (EG) · uzayzihin/recla-bilinc#497.
// The Reader, 19 Kas 2026, birebir: «log everything every action auditable for tools - probots - engines- machines - system.»
// Ders: a0GjG6td AGE-OCR:7568 "Log everything - every action auditable".
// Yalnız ekleme yapılan jsonl. Her satır bir öncekinin sha256 özetini taşır (zincir): araya ekleme, silme ya da düzeltme `dogrula` ile yakalanır.
// Jeton ve anahtar yazılmaz: `girdi`/`cikti` metinleri ortak.mjs maskele() ile süzülür.
//
// Kullanım:
//   node tools/paylasim/eylem-gunlugu.mjs ekle <gunluk.jsonl> '<json satır>'
//   node tools/paylasim/eylem-gunlugu.mjs dogrula <gunluk.jsonl>
import fs from 'node:fs'
import crypto from 'node:crypto'

export const KATMANLAR = ['arac', 'probot', 'motor', 'makine', 'sistem', 'oturum']
export const SONUCLAR = ['basarili', 'hata', 'atlandi', 'bekliyor']
const BASLANGIC = '0'.repeat(64)

const ozet = metin => crypto.createHash('sha256').update(metin).digest('hex')
// Anahtar biçimleri (Meta EAA…, GitHub ghp_/gho_/github_pat_, genel uzun jeton) yıldızlanır.
export function maskele(metin) {
  return String(metin)
    .replace(/\b(EAA[A-Za-z0-9]{20,})/g, 'EAA****')
    .replace(/\b(gh[pousr]_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,})/g, 'gh****')
    .replace(/\b(sk-[A-Za-z0-9_-]{20,})/g, 'sk-****')
    .replace(/\b(AIza[0-9A-Za-z_-]{30,})/g, 'AIza****')            // Google API anahtarı (#515)
    .replace(/\b(ya29\.[0-9A-Za-z_-]{20,})/g, 'ya29.****')        // Google OAuth erişim jetonu
    .replace(/\b(1\/\/[0-9A-Za-z_-]{20,})/g, '1//****')            // Google OAuth yenileme jetonu
    .replace(/((?:token|key|secret|password|sifre|anahtar)["'=:\s]+)([^\s"',}]{12,})/gi, '$1****')
}

export function satirlariOku(yol) {
  if (!fs.existsSync(yol)) return []
  return fs.readFileSync(yol, 'utf8').split('\n').filter(Boolean).map(s => JSON.parse(s))
}

function govdeMetni(s) { const { ozet: _o, ...g } = s; return JSON.stringify(g) }

// Zorunlu: katman, ad, eylem. Önerilen: kayit (#N), oturum, girdi, cikti, sonuc.
export function ekle(yol, olay, { simdi = () => new Date().toISOString() } = {}) {
  if (!KATMANLAR.includes(olay.katman)) throw new Error('katman: ' + KATMANLAR.join('|'))
  if (!olay.ad || !olay.eylem) throw new Error('ad ve eylem zorunlu')
  if (olay.sonuc && !SONUCLAR.includes(olay.sonuc)) throw new Error('sonuc: ' + SONUCLAR.join('|'))
  const onceki = satirlariOku(yol)
  const son = onceki[onceki.length - 1]
  const satir = {
    sira: onceki.length + 1, zaman: olay.zaman || simdi(), katman: olay.katman, ad: olay.ad, eylem: olay.eylem,
    kayit: olay.kayit ?? null, oturum: olay.oturum ?? null,
    girdi: olay.girdi === undefined ? null : maskele(typeof olay.girdi === 'string' ? olay.girdi : JSON.stringify(olay.girdi)),
    cikti: olay.cikti === undefined ? null : maskele(typeof olay.cikti === 'string' ? olay.cikti : JSON.stringify(olay.cikti)),
    sonuc: olay.sonuc || 'basarili', onceki_ozet: son ? son.ozet : BASLANGIC,
  }
  satir.ozet = ozet(govdeMetni(satir))
  fs.appendFileSync(yol, JSON.stringify(satir) + '\n')
  return satir
}

// Zincir denetimi: sıra ardışık, her satırın özeti doğru, her satır öncekinin özetini taşıyor.
export function dogrula(satirlar) {
  const kusur = []
  let onceki = BASLANGIC
  satirlar.forEach((s, i) => {
    if (s.sira !== i + 1) kusur.push({ sira: s.sira, beklenen: i + 1, sorun: 'sıra kopuk (silme ya da araya ekleme)' })
    if (s.onceki_ozet !== onceki) kusur.push({ sira: s.sira, sorun: 'zincir kopuk' })
    if (s.ozet !== ozet(govdeMetni(s))) kusur.push({ sira: s.sira, sorun: 'satır sonradan değişmiş' })
    onceki = s.ozet
  })
  return { kimlik: 'EG-1', soru: 'günlük zinciri sağlam mı', gecti: kusur.length === 0, satir: satirlar.length, kusur }
}

async function ana([komut, yol, json]) {
  if (komut === 'ekle') { console.log(JSON.stringify(ekle(yol, JSON.parse(json)))); return 0 }
  if (komut === 'dogrula') { const r = dogrula(satirlariOku(yol)); console.log(JSON.stringify(r, null, 2)); return r.gecti ? 0 : 1 }
  console.error("kullanım: eylem-gunlugu.mjs ekle <gunluk.jsonl> '<json>' | dogrula <gunluk.jsonl>"); return 2
}
if (import.meta.url === `file://${process.argv[1]}`) process.exitCode = await ana(process.argv.slice(2))
