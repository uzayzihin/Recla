#!/usr/bin/env node
// Tanıma motoru · internetten yeni bilgi adayı (recla-bilinc#552).
// Kural: bilgi "doğruluğa göre" öğrenilir. Aday önce kaynağında birebir doğrulanır (Kaynak İzi kuralının web
// karşılığı: sayfa açılır, etiketler ve boşluklar katlanır, alıntı harfi korunarak aranır); doğrulanmayan aday
// kayda bile girmez. Doğrulanan aday "deneyde" kol olur; kurala yükselmesi deney sayısına bağlıdır
// (api/_tani-ogren.js adayHukmu: ≥20 uygulama ve taban kolu geçme olasılığı ≥0,90).
//
// Kullanım:
//   node tools/tani/bilgi_aday.mjs dogrula adaylar.json        → yalnız doğrular, rapor basar (yazmaz)
//   SUPABASE_SERVICE_ROLE_KEY=… node tools/tani/bilgi_aday.mjs yaz adaylar.json   → doğrulananları kaydeder
//   node tools/tani/bilgi_aday.mjs hukum                        → canlı sayımdan her adayın hükmü
// adaylar.json: [{ "karar": "hook_bicimi", "kol": "sayi", "iddia": "…", "kaynak_url": "https://…", "alinti": "…" }]
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const OGREN = require('../../api/_tani-ogren.js');

const SUPA = process.env.SUPABASE_URL || 'https://ksbxeauuxzcwsccfjgpc.supabase.co';
const katla = s => s.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/gi, ' ').replace(/<[^>]+>/g, ' ')
  .replace(/&nbsp;|&#160;/g, ' ').replace(/&amp;/g, '&').replace(/&quot;|[“”]/g, '"').replace(/&#39;|[‘’]/g, "'").replace(/\s+/g, ' ');

async function dogrula(a) {
  if (!OGREN.KARARLAR[a.karar]) return { ...a, ok: false, neden: 'bilinmeyen karar' };
  if (!/^https:\/\//.test(a.kaynak_url || '')) return { ...a, ok: false, neden: 'kaynak https değil' };
  try {
    const r = await fetch(a.kaynak_url, { headers: { 'user-agent': 'ReclaTaniBot/1.0 (+https://recla.app/tani)' }, signal: AbortSignal.timeout(10000) });
    if (!r.ok) return { ...a, ok: false, neden: 'HTTP ' + r.status };
    const govde = katla(await r.text());
    const aranan = katla(a.alinti).trim();
    return govde.includes(aranan) ? { ...a, ok: true } : { ...a, ok: false, neden: 'alıntı kaynakta birebir yok' };
  } catch (e) { return { ...a, ok: false, neden: e.name === 'TimeoutError' ? 'zaman aşımı' : 'erişilemedi' }; }
}

const [, , komut, dosya] = process.argv;
if (komut === 'dogrula' || komut === 'yaz') {
  const adaylar = JSON.parse(readFileSync(dosya, 'utf8'));
  const sonuc = [];
  for (const a of adaylar) sonuc.push(await dogrula(a));
  sonuc.forEach(x => console.log(`${x.ok ? 'DOĞRULANDI' : 'RET       '} ${x.karar}/${x.kol} · ${x.kaynak_url}${x.ok ? '' : ' · ' + x.neden}`));
  if (komut === 'yaz') {
    const anahtar = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!anahtar) { console.error('SUPABASE_SERVICE_ROLE_KEY yok: kayıt yazılmadı'); process.exit(2); }
    const satirlar = sonuc.filter(x => x.ok).map(({ karar, kol, iddia, kaynak_url, alinti }) => ({ karar, kol, iddia, kaynak_url, alinti, kaynak_dogrulandi: true, dogrulama_zamani: new Date().toISOString(), durum: 'deneyde' }));
    if (!satirlar.length) { console.log('doğrulanan aday yok'); process.exit(0); }
    const r = await fetch(`${SUPA}/rest/v1/tani_bilgi_aday?on_conflict=karar,kol`, { method: 'POST', headers: { apikey: anahtar, authorization: 'Bearer ' + anahtar, 'content-type': 'application/json', prefer: 'resolution=merge-duplicates' }, body: JSON.stringify(satirlar) });
    console.log(r.ok ? `${satirlar.length} aday yazıldı (deneyde)` : 'yazılamadı: HTTP ' + r.status);
    process.exit(r.ok ? 0 : 1);
  }
  process.exit(sonuc.every(x => x.ok) ? 0 : 6);
} else if (komut === 'hukum') {
  const r = await OGREN.rpc('tani_istatistik_oku', {});
  if (!r.ok) { console.error('istatistik okunamadı: ' + r.neden); process.exit(2); }
  for (const a of r.veri.adaylar || []) {
    const s = ((r.veri.sayim || {})[a.karar] || {});
    const taban = s[OGREN.KARARLAR[a.karar].taban] || { uygulama: 0, basari: 0 };
    const kol = s[a.kol] || { uygulama: 0, basari: 0 };
    const h = OGREN.adayHukmu({ ...kol, kaynak_dogrulandi: a.kaynak_dogrulandi }, taban);
    console.log(`${a.karar}/${a.kol}: ${h.hukum} · ${h.neden}`);
  }
} else {
  console.log('kullanım: bilgi_aday.mjs dogrula|yaz <adaylar.json> · bilgi_aday.mjs hukum');
  process.exit(1);
}
