// =============================================================================
// enrich-lead.json — Hunter zenginleştirmesi. Bağlı parametre, KVKK kuralı ve yazılan sütunlar.
//   node --test test/enrich-lead.test.mjs
//
// Neden (24 Eyl): "Lead güncelle (email + contact)" şemada olmayan 5 sütuna yazıyordu (contact_first_name ·
// contact_last_name · contact_position · enrich_confidence · enriched_at). Canlıda ölçüldü, beşi de yok (PostgREST
// 42703). Migration YAZILMADI, akış mevcut sütuna (email) indi: kişi adı / soyadı / pozisyon ürünün KVKK kuralına
// aykırı (uyum.js kvkkFiltresi: "Karar verici adresi daha değerli olsa bile alınmaz"; claude-proxy: "contact_name
// YAZILMAZ"). Eski akış bunun tersini yapıyordu: owner/founder/ceo pozisyonuna +20 verip kişisel adresi seçiyordu.
// Okuma sorgusu webhook gövdesini SQL metnine gömüyordu (lead_id alanına tek bir OR true bütün sahiplerin meta'sını
// döndürüyordu); artık bağlı parametre.
// Ürünün canlı zenginleştirme yolu claude-proxy'dir; bu akış onun KVKK kuralını KOPYA taşır (n8n Code düğümü modül
// içe aktaramaz). Kopyanın kaymasını bu test yakalar: liste kaynakla aynı, filtre aynı külliyatta aynı cevabı verir.
// =============================================================================
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { oku, kodKos, ifadeCoz, pgArgumanlar } from './n8n-taklit.mjs';
import { pgDugumAnalizi } from './sql-esleme.mjs';
import { kvkkFiltresi, KURUMSAL_KUTULAR } from '../supabase/functions/claude-proxy/uyum.js';

const F = 'enrich-lead.json';
const OKU = 'Lead + owner.meta oku';
const ALAN = 'Domain extract';
const HUNTER = 'Hunter.io domain-search';
const SEC = 'Kurumsal adres seç (KVKK)';
const YAZ = 'Lead güncelle (kurumsal e-posta)';
const d = oku(F);
const by = Object.fromEntries(d.nodes.map((n) => [n.name, n]));
const dizi = (metin, ad) => {
  const m = metin.match(new RegExp(`const ${ad} = \\[([\\s\\S]*?)\\];`));
  assert.ok(m, `${ad} listesi bulunamadı`);
  return [...m[1].matchAll(/"([^"]+)"/g)].map((x) => x[1]);
};

// Code düğümü: $('…') başvurusu ve $input taklidi
const LEAD = { id: '10000000-0000-0000-0000-000000000001', owner_id: '00000000-0000-0000-0000-00000000000a', business_name: 'Firma',
  website: 'https://www.firma.com.tr/iletisim', phone: null, email: null, meta: { api_keys: { hunter: 'SAHTE' } } };
const secKos = async (hunterData, js = by[SEC].parameters.jsCode) => {
  const $ = (ad) => {
    if (ad === OKU) return { first: () => ({ json: LEAD }) };
    assert.fail(`beklenmeyen başvuru $('${ad}')`);
  };
  const girdi = { json: { data: hunterData } };
  return (await kodKos(js, { $, $input: { first: () => girdi, all: () => [girdi] } }))[0].json;
};
const kaynak = (uri, domain = 'firma.com.tr') => ({ domain, uri, extracted_on: '2026-01-01', last_seen_on: '2026-09-01', still_on_page: true });
const GECERLI = { date: '2026-09-01', status: 'valid' };
// Hunter yanıtı (gerçek biçim: kişisel adres de gelir, filtre bu yüzden koşar)
const KISISEL = { value: 'ahmet.yilmaz@firma.com.tr', type: 'personal', confidence: 99, first_name: 'Ahmet', last_name: 'Yılmaz',
  position: 'Kurucu', decision_maker: true, verification: GECERLI, sources: [kaynak('https://firma.com.tr/ekip')] };
const INFO = { value: 'info@firma.com.tr', type: 'generic', confidence: 80, verification: GECERLI,
  sources: [kaynak('https://rehber.example/firma', 'rehber.example'), kaynak('https://firma.com.tr/iletisim')] };
const SATIS = { value: 'satis@firma.com.tr', type: 'generic', confidence: 91, verification: GECERLI, sources: [kaynak('https://firma.com.tr/satis')] };

// ── 1 · yapı ──────────────────────────────────────────────────────────────────
test('enrich-lead.json: yapı — parametreli Postgres (sorguda hiç {{ }} yok), zincir, her dal Respond ile biter', () => {
  const wh = d.nodes.find((n) => n.type === 'n8n-nodes-base.webhook');
  assert.equal(wh.parameters.path, 'enrich-lead');
  assert.equal(wh.parameters.responseMode, 'responseNode');
  const pg = d.nodes.filter((n) => n.type === 'n8n-nodes-base.postgres');
  assert.deepEqual(pg.map((n) => n.name), [OKU, YAZ]);
  for (const n of pg) {
    assert.equal(n.parameters.operation, 'executeQuery', `${n.name}: executeQuery (n8n "update" işlemi SQL denetimine girmiyor)`);
    assert.match(n.parameters.query, /\$1::uuid/, `${n.name}: bağlı parametre`);
    assert.ok(n.parameters.options && n.parameters.options.queryReplacement, `${n.name}: queryReplacement yok`);
    // n8n sorgudaki {{ }}'i YORUM İÇİNDE de değerlendirip metin olarak koyar → hiçbir yerde olmamalı
    assert.ok(!n.parameters.query.includes('{{'), `${n.name}: sorguda {{ }} olmamalı (yorum dahil)`);
    assert.equal(n.credentials.postgres.id, 'recla-postgres');
  }
  const zincir = [];
  for (let k = wh.name; k; ) { zincir.push(k); k = d.connections[k]?.main?.[0]?.[0]?.node; }
  assert.deepEqual(zincir, [wh.name, OKU, 'Hunter key + website var mı?', ALAN, HUNTER, SEC, YAZ, 'Respond OK']);
  assert.deepEqual(d.connections['Hunter key + website var mı?'].main[1].map((c) => c.node), ['Respond: key veya website yok']);
  const qp = Object.fromEntries(by[HUNTER].parameters.queryParameters.parameters.map((p) => [p.name, p.value]));
  assert.equal(qp.domain, '={{ $json.hunter_domain }}');
});

// ── 2 · kopya kayması: liste ve filtre kaynağıyla aynı ────────────────────────
test('KVKK kopyası uyum.js ile aynı: KURUMSAL_KUTULAR listesi + kvkkFiltresi aynı külliyatta aynı cevap (eşleşen + eşleşMEyen)', async () => {
  const js = by[SEC].parameters.jsCode;
  assert.deepEqual(dizi(js, 'KURUMSAL_KUTULAR'), KURUMSAL_KUTULAR);
  const kopya = await kodKos(js.split("const lead = $('")[0] + '\nreturn kvkkFiltresi;', {});
  const kulliyat = [
    // kabul (uyum-test.html + ek)
    'info@firma.com', 'bilgi@firma.com.tr', 'iletisim@x.com', 'satis@x.com', 'siparis@toptanal.com', 'export@y.com',
    'İNFO@firma.com', 'destek-ist@firma.com', 'sales.tr@firma.com', 'satış@firma.com.tr',
    // ret: kişisel (Şevket Bolat vakası dahil) · geçersiz · büyük I (tr küçültmesi ı yapar: kapalı yönde)
    'sbolat@gezer.com', 'mehmet.yilmaz@firma.com', 'ahmet@firma.com', 'a.kaya@x.com', 'ayse_demir@firma.com',
    'INFO@firma.com', 'informatik@firma.de', '', null, undefined, 'firma.com', '@x.com',
  ];
  // vm bağlamındaki nesnenin prototipi farklı → JSON üzerinden karşılaştır
  for (const e of kulliyat) assert.deepEqual(JSON.parse(JSON.stringify(kopya(e))), kvkkFiltresi(e), `kvkkFiltresi(${JSON.stringify(e)}) kopyada farklı`);
  assert.ok(kulliyat.some((e) => kvkkFiltresi(e).kabul) && kulliyat.some((e) => e && !kvkkFiltresi(e).kabul), 'külliyat iki yönü de içermeli');
});

// ── 3 · seçim: yalnız kurumsal kutu; kişi verisi çıktıya girmez ───────────────
test('Kurumsal adres seç: kişisel adres (karar verici dahil) seçilmez, en yüksek confidence, kişi adı/pozisyon çıktıda yok (eşleşen + eşleşMEyen)', async () => {
  const durumlar = [
    // [ad, Hunter emails, beklenen email, beklenen sebep]
    ['karar verici %99 · info %80 → info (KVKK)', [KISISEL, INFO], 'info@firma.com.tr', null],
    ['info %80 · satis %91 → satis (en yüksek confidence)', [INFO, SATIS, KISISEL], 'satis@firma.com.tr', null],
    ['yalnız kişisel → yazma', [KISISEL, { ...KISISEL, value: 'sbolat@firma.com.tr' }], '', 'kurumsal_adres_yok'],
    ['sonuç yok', [], '', 'hunter_sonuc_yok'],
  ];
  for (const [ad, emails, email, sebep] of durumlar) {
    const r = await secKos({ domain: 'firma.com.tr', emails });
    assert.equal(r.email, email, ad);
    assert.equal(r.yanit.sebep, sebep, ad);
    assert.equal(r.lead_id, LEAD.id, ad);
    assert.equal(r.owner_id, LEAD.owner_id, ad);
    // kişi verisi hiçbir alanda yok (ad, soyad, pozisyon, ham Hunter yanıtı)
    const metin = JSON.stringify(r);
    for (const yasak of ['Ahmet', 'Yılmaz', 'Kurucu', 'ahmet.yilmaz', 'sbolat', 'first_name', 'last_name', 'position', 'hunter_raw'])
      assert.ok(!metin.includes(yasak), `${ad}: çıktıda '${yasak}' var`);
  }
  // Hunter yanıtı hiç yoksa (data yok) çökmez
  assert.equal((await secKos(undefined)).yanit.sebep, 'hunter_sonuc_yok');
});

// ── 4 · yazma düğümü: parametre sırası üretici düğümün GERÇEK çıktısıyla, şemadaki sütun ──
test('Lead güncelle: $1..$3 = lead_id · owner_id · email; yalnız şemada olan sütun; Respond gövdesi (eşleşen + eşleşMEyen)', async () => {
  const cikti = await secKos({ emails: [KISISEL, INFO] });
  const { dizi: p } = pgArgumanlar(d, YAZ, null, { $json: cikti });
  assert.deepEqual(JSON.parse(JSON.stringify(p)), [LEAD.id, LEAD.owner_id, 'info@firma.com.tr']);
  const r = pgDugumAnalizi(by[YAZ]);
  assert.deepEqual(r.hatalar, []);
  assert.deepEqual(r.yuvalar.map(([, h]) => h), ['kar:leads.id', 'kar:leads.owner_id', 'col:leads.email · kosul']);
  const q = by[YAZ].parameters.query;
  assert.match(q, /and \$3::text <> ''/, 'adres bulunamadıysa yazmaz');
  assert.match(q, /and coalesce\(btrim\(email\), ''\) = ''/, 'dolu e-postayı ezmez');
  assert.match(q, /where id = \$1::uuid and owner_id = \$2::uuid/, 'yalnız o sahibin lead\'i');
  assert.match(q, /select \(select count\(\*\) from yaz\)::int as yazildi;$/, 'her zaman 1 satır');
  // okuma düğümü: $1 lead_id · $2 owner_id webhook gövdesinden
  const { dizi: o } = pgArgumanlar(d, OKU, null, { $json: { body: { lead_id: 'L', owner_id: 'O' } } });
  assert.deepEqual(JSON.parse(JSON.stringify(o)), ['L', 'O']);
  // Respond OK: yazıldı / yazılmadı
  const $ = (ad) => { assert.equal(ad, SEC); return { first: () => ({ json: cikti }) }; };
  const govde = (yazildi) => JSON.parse(ifadeCoz(by['Respond OK'].parameters.responseBody, { $, $json: { yazildi } }, 'Respond OK'));
  assert.deepEqual(govde(1), { ok: true, lead_id: LEAD.id, email: 'info@firma.com.tr',
    confidence: 80, sebep: null, hunter_sonuc: 2, kvkk_elendi: 1, yazildi: true });
  assert.equal(govde(0).yazildi, false);
  assert.equal(govde(0).sebep, 'lead_zaten_epostali', 'adres bulundu ama lead e-postalı (ya da arada doldu)');
});

// ── 5 · denetçinin kendisi: kırmızı örnekle (bellekteki kopya; dosya değişmez) ──
test('kırmızı örnek: eski kusurlar geri gelirse yakalanır — şemada olmayan sütun · KVKK filtresi', async () => {
  // (a) şemada olmayan sütun: analizci görür, PG_BILINEN_KUSUR boş olduğu için kilit testi kırmızı olur
  const n = JSON.parse(JSON.stringify(by[YAZ]));
  n.parameters.query = n.parameters.query.replace('set email = $3::text', 'set email = $3::text, contact_first_name = $3::text');
  assert.ok(pgDugumAnalizi(n).hatalar.some((h) => /contact_first_name' sütunu şemada yok/.test(h)), 'şemada olmayan sütun görülmedi');
  // (b) KVKK filtresi kalkarsa kişisel adres seçilir → seçim testi bunu görür
  const js = by[SEC].parameters.jsCode;
  const eski = 'emails.filter((e) => e && kvkkFiltresi(e.value).kabul)';
  assert.equal(js.split(eski).length, 2);
  const r = await secKos({ emails: [KISISEL, INFO] }, js.replace(eski, 'emails.filter((e) => e)'));
  assert.equal(r.email, 'ahmet.yilmaz@firma.com.tr', 'filtresiz kopya kişisel adresi seçmeliydi (örnek kırmızı değil)');
});
