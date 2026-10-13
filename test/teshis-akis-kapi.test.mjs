// n8n `teshis-formu` akışının Kapı + Metinler düğümleri (S3 huni onarım fişi 13 Eki): kod AKIŞ JSON'undan okunur
// ve node'da koşar (n8n gerekmez). SQL tarafı supabase/tests/teshis_talep_sinama.py'de gerçek satırlarla sınanır.
//   1 · sürüm 1 gövdesi aynen geçer, talep null
//   2 · sürüm 2 tam gövde geçer, talep alanları + tam ad
//   3 · sürüm 2: e-postasız (K12) · soyadsız · 3 sorudan biri eksik · bozuk site adresi · rızasız → 400 (boş site geçer, DKS §BU4)
//   4 · Postgres düğümüne 8 parametre: $1 tam ad · $8 talep JSON (sürüm 1'de "null")
//   5 · Metinler: Cal.com bağlantısı yoksa e-postada recla.app/randevu (takvim bağlantısı her zaman) · kişisel veri bağlantıda yok
//   6 · $env okuması 0 (E6: canlıda $env kapalı)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const KOK = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const AKIS = JSON.parse(readFileSync(path.join(KOK, 'n8n-workflows/teshis-formu.json'), 'utf8'));
const dugum = (ad) => AKIS.nodes.find((n) => n.name === ad);
const KAPI = dugum('Kapı: gizli anahtar + alan doğrulama').parameters.jsCode;
const METIN = dugum('Metinler: onay e-postası + bildirim').parameters.jsCode;
const PG = dugum('Recla owner + lead + rıza + olay').parameters.options.queryReplacement;

const kapi = (body) => new Function('$json', KAPI)({ headers: { 'x-recla-secret': 'x' }, body })[0].json;
const V2 = {
  form_surum: 2, ad: 'Ayşe', soyad: 'Yılmaz', eposta: 'ayse@ornek.com', telefon: '+905352072606', isletme: 'Yılmaz Kuaför',
  sehir: 'İzmir', sektor: 'Güzellik', darbogaz: 'Randevu', ekip: '2-5', site_adresi: 'https://yilmazkuafor.com', sitem_yok: false,
  iys_eposta: false, booking_url: null, riza: { verildi: true, zaman: '2026-10-13T10:00:00.000Z', surum: 'riza-test-1' },
  meta: { submitted_at: '2026-10-13T10:00:00.000Z', page: 'https://recla.app/teshis', olay_yer: 'hero' },
};

test('1 · sürüm 1 gövdesi aynen geçer, talep null', () => {
  const j = kapi({ ad: 'Ayşe Yılmaz', telefon: '+905352072606', isletme: 'Yılmaz Kuaför', eposta: '' });
  assert.equal(j.ok, true); assert.equal(j.talep, null); assert.equal(j.tam_ad, 'Ayşe Yılmaz');
});

test('2 · sürüm 2 tam gövde geçer; talep alanları birebir', () => {
  const j = kapi(V2);
  assert.equal(j.ok, true);
  assert.equal(j.tam_ad, 'Ayşe Yılmaz');
  assert.deepEqual(
    [j.talep.soyad, j.talep.sehir, j.talep.sektor, j.talep.darbogaz, j.talep.ekip, j.talep.site_adresi, j.talep.riza_metni_surumu, j.talep.olay_yer, j.talep.kaynak_sayfa],
    ['Yılmaz', 'İzmir', 'Güzellik', 'Randevu', '2-5', 'https://yilmazkuafor.com', 'riza-test-1', 'hero', 'https://recla.app/teshis']);
  const y = kapi({ ...V2, site_adresi: '', sitem_yok: true });
  assert.equal(y.ok, true); assert.equal(y.talep.site_adresi, null); assert.equal(y.talep.sitem_yok, true);
  const bos = kapi({ ...V2, site_adresi: '' });   // DKS §BU4: web sitesi zorunlu değil
  assert.equal(bos.ok, true); assert.equal(bos.talep.site_adresi, null); assert.equal(bos.talep.sitem_yok, false);
});

test('3 · sürüm 2 eksikler 400: e-posta (K12) · soyad · şehir · 3 soru · bozuk site · rıza', () => {
  const BOZUK = {
    eposta: { eposta: '' }, soyad: { soyad: '' }, sehir: { sehir: '' }, sektor: { sektor: '' }, darbogaz: { darbogaz: '' }, ekip: { ekip: '' },
    site_bozuk: { site_adresi: 'yok' }, riza_yok: { riza: {} }, riza_surumsuz: { riza: { verildi: true, zaman: 'x', surum: '' } },
  };
  for (const [ad, deg] of Object.entries(BOZUK)) {
    const j = kapi({ ...V2, ...deg });
    assert.equal(j.ok, false, ad); assert.equal(j.code, 400, ad);
  }
});

test('4 · Postgres düğümü 8 parametre: $1 tam ad, $8 talep JSON (sürüm 1 → "null")', () => {
  const ifade = PG.replace(/^=\{\{\s*/, '').replace(/\s*\}\}$/, '');
  const p2 = new Function('$json', `return ${ifade};`)(kapi(V2));
  assert.equal(p2.length, 8); assert.equal(p2[0], 'Ayşe Yılmaz'); assert.equal(JSON.parse(p2[7]).soyad, 'Yılmaz');
  const p1 = new Function('$json', `return ${ifade};`)(kapi({ ad: 'Ayşe Yılmaz', telefon: '+905352072606', isletme: 'Yılmaz Kuaför' }));
  assert.equal(p1.length, 8); assert.equal(p1[7], 'null');
});

test('5 · Metinler: takvim bağlantısı her zaman (Cal.com yoksa recla.app/randevu) · bağlantıda kişisel veri yok · operatöre 3 soru', () => {
  const g = kapi(V2);
  const d = { lead_id: 'L', short_id: 7, existed: false, talep_id: 'T' };
  const j = new Function('$', '$json', METIN)(() => ({ first: () => ({ json: g }) }), d)[0].json;
  assert.equal(j.booking_url, 'https://recla.app/randevu');
  assert.match(j.content, /https:\/\/recla\.app\/randevu/);
  assert.match(j.html, /href="https:\/\/recla\.app\/randevu"/);
  for (const kisisel of ['ayse@ornek.com', '905352072606', 'Ayşe']) assert.ok(!j.booking_url.includes(kisisel), kisisel);
  for (const s of ['Sektör: Güzellik', 'Darboğaz: Randevu', 'Ekip: 2-5', 'Site: https://yilmazkuafor.com', 'Talep satırı: T']) assert.ok(j.bildirim_payload.text.includes(s), s);
  assert.equal(j.bildirim_payload.to[0], 'hello@recla.app');
  const cal = new Function('$', '$json', METIN)(() => ({ first: () => ({ json: { ...g, booking_url: 'https://cal.com/recla/teshis-15dk' } }) }), d)[0].json;
  assert.equal(cal.booking_url, 'https://cal.com/recla/teshis-15dk');
  // DKS §BU4: site boş + "Sitem yok" işaretsiz → bildirimde "Site: —" (null değil); "Sitem yok" → "Site: sitem yok"
  const bos = new Function('$', '$json', METIN)(() => ({ first: () => ({ json: kapi({ ...V2, site_adresi: '' }) }) }), d)[0].json.bildirim_payload.text;
  assert.ok(bos.includes('Site: —') && !/Site: (null|undefined)/.test(bos), bos);
  const yok = new Function('$', '$json', METIN)(() => ({ first: () => ({ json: kapi({ ...V2, site_adresi: '', sitem_yok: true }) }) }), d)[0].json.bildirim_payload.text;
  assert.ok(yok.includes('Site: sitem yok'), yok);
});

test('6 · akışta $env okuması 0 (canlıda $env kapalı, E6)', () => {
  for (const n of AKIS.nodes.filter((x) => !x.type.endsWith('stickyNote'))) assert.ok(!/\$env\./.test(JSON.stringify(n.parameters)), n.name);
});
