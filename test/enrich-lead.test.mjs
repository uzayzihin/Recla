// =============================================================================
// enrich-lead.json — Hunter zenginleştirmesi. KVKK kuralı, kurumsal alan adı kuralı ve yazılan sütunlar.
//   node --test test/enrich-lead.test.mjs
//
// Neden (24 Eyl): "Lead güncelle (email + contact)" şemada olmayan 5 sütuna yazıyordu (contact_first_name ·
// contact_last_name · contact_position · enrich_confidence · enriched_at). Canlıda ölçüldü, beşi de yok (PostgREST
// 42703). Migration YAZILMADI, akış mevcut sütunlara indi: kişi adı / soyadı / pozisyon ürünün KVKK kuralına aykırı
// (uyum.js kvkkFiltresi: "Karar verici adresi daha değerli olsa bile alınmaz"; claude-proxy: "contact_name
// YAZILMAZ"). Eski akış bunun tersini yapıyordu: owner/founder/ceo pozisyonuna +20 verip kişisel adresi seçiyordu.
// Ürünün canlı zenginleştirme yolu claude-proxy'dir; bu akış onun kurallarını KOPYA taşır (n8n Code düğümü modül
// içe aktaramaz). Kopyanın kaymasını bu test yakalar: listeler kaynakla aynı, filtre aynı külliyatta aynı cevabı verir.
// =============================================================================
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { oku, kodKos, ifadeCoz, pgArgumanlar } from './n8n-taklit.mjs';
import { pgDugumAnalizi } from './sql-esleme.mjs';
import { kvkkFiltresi, KURUMSAL_KUTULAR } from '../supabase/functions/claude-proxy/uyum.js';

const KOK = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const F = 'enrich-lead.json';
const OKU = 'Lead + owner.meta oku';
const ALAN = 'Domain extract';
const SOR = "Hunter'a sorulacak mı?";
const HUNTER = 'Hunter.io domain-search';
const SEC = 'Kurumsal adres seç (KVKK)';
const YAZ = 'Lead güncelle (kurumsal e-posta + kaynak)';
const KOTA = 'Hunter kotası al (istek sınırı)';   // 26 Eki istek sınırı (test/webhook-kimlik.test.mjs)
const d = oku(F);
const by = Object.fromEntries(d.nodes.map((n) => [n.name, n]));
const dizi = (metin, ad) => {
  const m = metin.match(new RegExp(`const ${ad} = \\[([\\s\\S]*?)\\];`));
  assert.ok(m, `${ad} listesi bulunamadı`);
  return [...m[1].matchAll(/"([^"]+)"/g)].map((x) => x[1]);
};
const tsListe = () => {
  const ts = fs.readFileSync(path.join(KOK, 'supabase/functions/claude-proxy/index.ts'), 'utf8');
  const m = ts.match(/const NON_CORPORATE_DOMAINS = new Set\(\[([\s\S]*?)\]\);/);
  assert.ok(m, 'index.ts NON_CORPORATE_DOMAINS bulunamadı');
  return [...m[1].matchAll(/"([^"]+)"/g)].map((x) => x[1]);
};

// Code düğümleri: $('…') başvuruları ve $input taklidi
const alanKos = async (lead, js = by[ALAN].parameters.jsCode) => (await kodKos(js, { $json: lead, URL }))[0].json;
const LEAD = { id: '10000000-0000-0000-0000-000000000001', owner_id: '00000000-0000-0000-0000-00000000000a', business_name: 'Firma',
  website: 'https://www.firma.com.tr/iletisim', phone: null, email: null, meta: { api_keys: { hunter: 'SAHTE' } } };
const secKos = async (hunterData, alan = 'firma.com.tr', js = by[SEC].parameters.jsCode) => {
  const $ = (ad) => {
    if (ad === OKU) return { first: () => ({ json: LEAD }) };
    if (ad === ALAN) return { first: () => ({ json: { hunter_domain: alan } }) };
    assert.fail(`beklenmeyen başvuru $('${ad}')`);
  };
  const girdi = { json: { data: hunterData } };
  return (await kodKos(js, { $, $input: { first: () => girdi, all: () => [girdi] }, URL }))[0].json;
};
const kaynak = (uri, domain = 'firma.com.tr') => ({ domain, uri, extracted_on: '2026-01-01', last_seen_on: '2026-09-01', still_on_page: true });
const GECERLI = { date: '2026-09-01', status: 'valid' };
// Hunter yanıtı (type=generic istense de kişisel adres gelebilir diye filtre yine koşar)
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
  assert.deepEqual(pg.map((n) => n.name), [OKU, YAZ, KOTA]);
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
  assert.deepEqual(zincir, [wh.name, 'Kapı: kimlik başlığı + alanlar', 'Geçerli mi?', OKU, 'Hunter key + website var mı?', ALAN, SOR, KOTA, 'Kota var mı?', HUNTER, SEC, YAZ, 'Respond OK']);
  assert.deepEqual(d.connections['Hunter key + website var mı?'].main[1].map((c) => c.node), ['Respond: key veya website yok']);
  assert.deepEqual(d.connections[SOR].main[1].map((c) => c.node), ["Respond: Hunter'a sorulmadı"]);
  // Hunter'dan yalnız rol kutuları istenir; kişisel adresler n8n'in çalıştırma kaydına hiç girmez
  const qp = Object.fromEntries(by[HUNTER].parameters.queryParameters.parameters.map((p) => [p.name, p.value]));
  assert.equal(qp.type, 'generic');
  assert.equal(qp.domain, '={{ $json.hunter_domain }}');
});

// ── 2 · kopya kayması: listeler ve filtre kaynağıyla aynı ─────────────────────
test('KVKK kopyası uyum.js ile aynı: KURUMSAL_KUTULAR listesi + kvkkFiltresi aynı külliyatta aynı cevap (eşleşen + eşleşMEyen)', async () => {
  const js = by[SEC].parameters.jsCode;
  assert.deepEqual(dizi(js, 'KURUMSAL_KUTULAR'), KURUMSAL_KUTULAR);
  const kopya = await kodKos(js.split("const lead = $('")[0] + '\nreturn kvkkFiltresi;', {});
  const kulliyat = [
    // kabul (uyum-test.html + ek)
    'info@firma.com', 'bilgi@firma.com.tr', 'iletisim@x.com', 'satis@x.com', 'siparis@toptanal.com', 'export@y.com',
    'İNFO@firma.com', 'destek-ist@firma.com', 'sales.tr@firma.com', 'satış@firma.com.tr',
    // büyük I: eskiden tr küçültmesi ı yapıp eliyordu; §2 katlamasıyla artık kabul (iki kopya aynı)
    // ret: kişisel (Şevket Bolat vakası dahil) · geçersiz
    'sbolat@gezer.com', 'mehmet.yilmaz@firma.com', 'ahmet@firma.com', 'a.kaya@x.com', 'ayse_demir@firma.com',
    'INFO@firma.com', 'ILETISIM@firma.com', 'informatik@firma.de', 'VELI.DEMIR@firma.com', '', null, undefined, 'firma.com', '@x.com',
  ];
  // vm bağlamındaki nesnenin prototipi farklı → JSON üzerinden karşılaştır
  for (const e of kulliyat) assert.deepEqual(JSON.parse(JSON.stringify(kopya(e))), kvkkFiltresi(e), `kvkkFiltresi(${JSON.stringify(e)}) kopyada farklı`);
  assert.ok(kulliyat.some((e) => kvkkFiltresi(e).kabul) && kulliyat.some((e) => e && !kvkkFiltresi(e).kabul), 'külliyat iki yönü de içermeli');
});

test('Kurumsal alan adı kopyası claude-proxy ile aynı: liste + karar (eşleşen + eşleşMEyen)', async () => {
  assert.deepEqual(dizi(by[ALAN].parameters.jsCode, 'KURUMSAL_OLMAYAN'), tsListe());
  const tablo = [
    // [website, beklenen hunter_domain]
    ['https://www.firma.com.tr/iletisim', 'firma.com.tr'],
    ['firma.com.tr', 'firma.com.tr'],
    ['http://Dis-Klinigi.COM/', 'dis-klinigi.com'],
    ['https://instagram.com/atenea', null],        // claude-proxy 2026-06-04 arızası
    ['https://www.instagram.com/firma', null],
    ['https://m.facebook.com/firma', null],        // platformun alt alanı
    ['https://firma.wixsite.com/site', null],
    ['https://www.trendyol.com/magaza/firma', null],
    ['https://maps.app.goo.gl/abc', null],
    ['localhost', null], ['a.b', null], ['http://', null], ['', null], [null, null],
  ];
  for (const [site, beklenen] of tablo) {
    const r = await alanKos({ ...LEAD, website: site });
    assert.equal(r.hunter_domain, beklenen, `website ${JSON.stringify(site)}`);
    assert.equal(r.sorulacak, beklenen !== null, `website ${JSON.stringify(site)}: sorulacak`);
    if (beklenen === null) assert.equal(r.sebep, 'kurumsal_alan_adi_yok');
  }
});

// ── 3 · Hunter'a gidilmeyen durumlar ──────────────────────────────────────────
test("Hunter'a sorulacak mı?: e-postası olan lead'e ve kurumsal olmayan siteye gidilmez (eşleşen + eşleşMEyen)", async () => {
  const n = by[SOR];
  assert.equal(n.typeVersion, 1);
  assert.deepEqual(Object.keys(n.parameters), ['conditions']);
  assert.deepEqual(n.parameters.conditions.boolean, [{ value1: '={{ $json.sorulacak }}', value2: true }]);
  const dal = (json) => (ifadeCoz(n.parameters.conditions.boolean[0].value1, { $json: json }, SOR) === true ? 0 : 1);
  const hedef = (json) => d.connections[SOR].main[dal(json)][0].node;
  assert.equal(hedef(await alanKos(LEAD)), KOTA, "sorulacak lead önce istek sınırına (kota) gider, oradan Hunter");
  for (const [ad, lead, sebep] of [
    ['e-postası var (elle girilmiş)', { ...LEAD, email: 'elle@firma.com.tr' }, 'lead_zaten_epostali'],
    ['e-postası var + sosyal site', { ...LEAD, email: 'x@y.com', website: 'instagram.com/x' }, 'lead_zaten_epostali'],
    ['sosyal site', { ...LEAD, website: 'https://instagram.com/firma' }, 'kurumsal_alan_adi_yok'],
  ]) {
    const r = await alanKos(lead);
    assert.equal(r.sebep, sebep, ad);
    assert.equal(hedef(r), "Respond: Hunter'a sorulmadı", ad);
    const govde = JSON.parse(ifadeCoz(by["Respond: Hunter'a sorulmadı"].parameters.responseBody, { $json: r }, 'Respond'));
    assert.deepEqual(Object.keys(govde), ['ok', 'sebep', 'error'], ad);
    assert.equal(govde.ok, false, ad);
    assert.ok(!JSON.stringify(govde).includes('SAHTE'), `${ad}: yanıtta anahtar olmamalı`);
  }
  // boşluktan ibaret e-posta "yok" sayılır → Hunter'a gidilir
  assert.equal(hedef(await alanKos({ ...LEAD, email: "   " })), KOTA);
});

// ── 4 · seçim: yalnız kurumsal kutu, kaynaklı; kişi verisi çıktıya girmez ─────
test('Kurumsal adres seç: kişisel adres (karar verici dahil) seçilmez, yalnız doğrulanmış (valid), kişi adı/pozisyon çıktıda yok (eşleşen + eşleşMEyen)', async () => {
  const durumlar = [
    // [ad, Hunter emails, beklenen email, beklenen kaynak, beklenen sebep]
    ['karar verici %99 · info %80 → info (KVKK)', [KISISEL, INFO], 'info@firma.com.tr', 'https://firma.com.tr/iletisim', null],
    ['info %80 · satis %91 → satis (en yüksek confidence)', [INFO, SATIS, KISISEL], 'satis@firma.com.tr', 'https://firma.com.tr/satis', null],
    ['kendi alan adındaki kaynak önce (rehber ilk sırada olsa bile)', [INFO], 'info@firma.com.tr', 'https://firma.com.tr/iletisim', null],
    ['kendi alanda kaynak yok → ilk kaynak', [{ ...INFO, sources: [kaynak('https://rehber.example/firma', 'rehber.example')] }], 'info@firma.com.tr', 'https://rehber.example/firma', null],
    ['yalnız kişisel → yazma', [KISISEL, { ...KISISEL, value: 'sbolat@firma.com.tr' }], '', '', 'kurumsal_adres_yok'],
    // doğrulama kapısı (ders hyPcJJpW · PH2zDrCo · iJAXvjbZ): catch-all, unknown, doğrulamasız girmez
    ['catch-all (accept_all) %99 · valid %80 → valid', [{ ...SATIS, confidence: 99, verification: { date: '2026-09-01', status: 'accept_all' } }, INFO], 'info@firma.com.tr', 'https://firma.com.tr/iletisim', null],
    ['yalnız catch-all → yazma', [{ ...INFO, verification: { date: '2026-09-01', status: 'accept_all' } }], '', '', 'dogrulanmis_adres_yok'],
    ['yalnız unknown → yazma', [{ ...INFO, verification: { date: null, status: 'unknown' } }], '', '', 'dogrulanmis_adres_yok'],
    ['doğrulamasız (alan yok / null) → yazma', [{ ...INFO, verification: undefined }, { ...SATIS, verification: null }], '', '', 'dogrulanmis_adres_yok'],
    ['VALID büyük harf ≠ valid (kapalı yön)', [{ ...INFO, verification: { status: 'VALID' } }], '', '', 'dogrulanmis_adres_yok'],
    // kaynak kapı değil [TÜRETİLDİ]: doğrulanmış adres kaynaksız da yazılır, kaynak boş kalır; http(s) dışı adres kaynak sayılmaz
    ['kaynaksız doğrulanmış → yazılır, kaynak boş', [{ ...INFO, sources: [] }], 'info@firma.com.tr', '', null],
    ['kaynak javascript: → kaynak boş', [{ ...INFO, sources: [{ domain: 'firma.com.tr', uri: 'javascript:alert(1)' }] }], 'info@firma.com.tr', '', null],
    ['sonuç yok', [], '', '', 'hunter_sonuc_yok'],
  ];
  for (const [ad, emails, email, kaynakUrl, sebep] of durumlar) {
    const r = await secKos({ domain: 'firma.com.tr', emails });
    assert.equal(r.email, email, ad);
    assert.equal(r.kaynak_url, kaynakUrl, ad);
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

// ── 4b · kaynak: lead'in kendi sitesi www. önekiyle ve alt alan adında da tanınır ──
// Hunter adresin görüldüğü sayfayı (sources[].uri) "www." önekiyle ya da alt alan adında verebilir (belgesindeki örnek:
// intercom.com adresi "blog.intercom.com" sayfasında). Eski birebir karşılaştırma (k.domain === alan) o sayfayı kaçırıp
// listedeki ilk sayfayı source_url'e yazıyordu (#67 denetçisi, 25 Eyl). Rehber her durumda İLK sırada: kendi sayfası
// tanınmazsa rehber yazılır.
test("Kurumsal adres seç: kaynak, lead'in kendi sitesi www. önekli, büyük harfli ve alt alan adında da önce; benzer ama farklı alan kendi sayılmaz (eşleşen + eşleşMEyen)", async () => {
  const REHBER = kaynak('https://rehber.example/firma', 'rehber.example');
  const durumlar = [
    // [ad, lead alan adı (Domain extract çıktısı), ikinci kaynak, beklenen source_url]
    ['www. önekli sayfa → kendi', 'firma.com.tr', kaynak('https://www.firma.com.tr/iletisim', 'www.firma.com.tr'), 'https://www.firma.com.tr/iletisim'],
    ['büyük harfli host → kendi', 'firma.com.tr', kaynak('http://WWW.Firma.COM.TR/iletisim', 'www.firma.com.tr'), 'http://WWW.Firma.COM.TR/iletisim'],
    ['alt alan adı (blog.) → kendi', 'firma.com.tr', kaynak('http://blog.firma.com.tr/ekibimiz/', 'blog.firma.com.tr'), 'http://blog.firma.com.tr/ekibimiz/'],
    ['lead alan adı www. önekli ve büyük harfli gelse de → kendi', 'www.Firma.com.tr', kaynak('https://firma.com.tr/iletisim'), 'https://firma.com.tr/iletisim'],
    // eşleşMEyen: nokta sınırı ya da sayfanın kendi adresi ölçülmezse bunlar kendi sanılır → rehber kalmalı
    ['evilfirma.com.tr kendi DEĞİL', 'firma.com.tr', kaynak('https://evilfirma.com.tr/iletisim', 'evilfirma.com.tr'), 'https://rehber.example/firma'],
    ['firma.com.tr-fake.com kendi DEĞİL', 'firma.com.tr', kaynak('https://firma.com.tr-fake.com/iletisim', 'firma.com.tr-fake.com'), 'https://rehber.example/firma'],
    ['www.firma.com.tr.evil.com kendi DEĞİL', 'firma.com.tr', kaynak('https://www.firma.com.tr.evil.com/iletisim', 'firma.com.tr.evil.com'), 'https://rehber.example/firma'],
    ['domain alanı kendi ama sayfa başka host (kullanıcı@host) kendi DEĞİL', 'firma.com.tr', kaynak('https://firma.com.tr@evil.example/iletisim', 'firma.com.tr'), 'https://rehber.example/firma'],
  ];
  for (const [ad, alan, ikinci, beklenen] of durumlar) {
    const r = await secKos({ domain: alan, emails: [{ ...INFO, sources: [REHBER, ikinci] }] }, alan);
    assert.equal(r.email, 'info@firma.com.tr', ad);
    assert.equal(r.kaynak_url, beklenen, ad);
    assert.equal(r.yanit.kaynak_url, beklenen, `${ad}: yanıt`);
  }
});

// ── 5 · yazma düğümü: parametre sırası üretici düğümün GERÇEK çıktısıyla, şemadaki sütunlar ──
test('Lead güncelle: $1..$4 = lead_id · owner_id · email · kaynak_url; yalnız şemada olan sütun; Respond gövdesi (eşleşen + eşleşMEyen)', async () => {
  const cikti = await secKos({ emails: [KISISEL, INFO] });
  const { dizi: p } = pgArgumanlar(d, YAZ, null, { $json: cikti });
  assert.deepEqual(JSON.parse(JSON.stringify(p)), [LEAD.id, LEAD.owner_id, 'info@firma.com.tr', 'https://firma.com.tr/iletisim']);
  const r = pgDugumAnalizi(by[YAZ]);
  assert.deepEqual(r.hatalar, []);
  assert.deepEqual(r.yuvalar.map(([, h]) => h), ['kar:leads.id', 'kar:leads.owner_id', 'col:leads.email · kosul', 'col:leads.source_url']);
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
  assert.deepEqual(govde(1), { ok: true, lead_id: LEAD.id, email: 'info@firma.com.tr', kaynak_url: 'https://firma.com.tr/iletisim',
    confidence: 80, sebep: null, hunter_sonuc: 2, kvkk_elendi: 1, dogrulanmamis_elendi: 0, yazildi: true });
  assert.equal(govde(0).yazildi, false);
  assert.equal(govde(0).sebep, 'lead_zaten_epostali', 'adres bulundu ama lead arada doldu');
});

// ── 6 · denetçinin kendisi: kırmızı örnekle (bellekteki kopya; dosya değişmez) ──
test('kırmızı örnek: eski kusurlar geri gelirse yakalanır — şemada olmayan sütun · KVKK filtresi · doğrulama kapısı · alan adı kuralı · kaynak eşleşmesi · liste kayar', async () => {
  // (a) şemada olmayan sütun: analizci görür, PG_BILINEN_KUSUR boş olduğu için kilit testi kırmızı olur
  const n = JSON.parse(JSON.stringify(by[YAZ]));
  n.parameters.query = n.parameters.query.replace("set email = $3::text,", 'set email = $3::text, contact_first_name = $3::text,');
  assert.ok(pgDugumAnalizi(n).hatalar.some((h) => /contact_first_name' sütunu şemada yok/.test(h)), 'şemada olmayan sütun görülmedi');
  // (b) KVKK filtresi kalkarsa kişisel adres seçilir → seçim testi bunu görür
  const js = by[SEC].parameters.jsCode;
  const eski = 'emails.filter((e) => e && kvkkFiltresi(e.value).kabul)';
  assert.equal(js.split(eski).length, 2);
  const r = await secKos({ emails: [KISISEL, INFO] }, 'firma.com.tr', js.replace(eski, 'emails.filter((e) => e)'));
  assert.equal(r.email, 'ahmet.yilmaz@firma.com.tr', 'filtresiz kopya kişisel adresi seçmeliydi (örnek kırmızı değil)');
  // (b2) doğrulama kapısı kalkarsa catch-all (daha yüksek confidence) seçilir
  const kapi = "kurumsal.filter((e) => e.verification && e.verification.status === 'valid')";
  assert.equal(js.split(kapi).length, 2);
  const cc = { ...SATIS, confidence: 99, verification: { status: 'accept_all' } };
  assert.equal((await secKos({ emails: [cc, INFO] }, 'firma.com.tr', js.replace(kapi, 'kurumsal'))).email, 'satis@firma.com.tr', 'kapısız kopya catch-all seçmeliydi');
  assert.equal((await secKos({ emails: [cc, INFO] })).email, 'info@firma.com.tr');
  // (c) kurumsal alan adı kuralı kalkarsa instagram'a gidilir
  const ajs = by[ALAN].parameters.jsCode.replace('if (KURUMSAL_OLMAYAN.includes(host)) return null;', '');
  assert.equal((await alanKos({ ...LEAD, website: 'https://instagram.com/atenea' }, ajs)).hunter_domain, 'instagram.com');
  // (d) liste kayması: kaynakta bir alan adı eklenirse kopya eşit sayılmaz
  assert.notDeepEqual(dizi(by[ALAN].parameters.jsCode, 'KURUMSAL_OLMAYAN'), [...tsListe(), 'yeni-platform.com']);
  // (e) kaynak eşleşmesi: eski birebir k.domain === alan geri gelirse www. sayfası kaçar (rehber yazılır);
  //     nokta sınırı kalkarsa benzer alan "kendi" sayılır
  const bul = 's.find((k) => kendiSitesi(k.uri))';
  assert.equal(js.split(bul).length, 2);
  const rehber = kaynak('https://rehber.example/firma', 'rehber.example');
  const www = { ...INFO, sources: [rehber, kaynak('https://www.firma.com.tr/iletisim', 'www.firma.com.tr')] };
  assert.equal((await secKos({ emails: [www] }, 'firma.com.tr', js.replace(bul, 's.find((k) => k.domain === alan)'))).kaynak_url, 'https://rehber.example/firma', 'birebir kopya www. sayfasını kaçırmalıydı');
  assert.equal((await secKos({ emails: [www] })).kaynak_url, 'https://www.firma.com.tr/iletisim');
  const sinir = "h.endsWith('.' + leadHost)";
  assert.equal(js.split(sinir).length, 2);
  const evil = { ...INFO, sources: [rehber, kaynak('https://evilfirma.com.tr/iletisim', 'evilfirma.com.tr')] };
  assert.equal((await secKos({ emails: [evil] }, 'firma.com.tr', js.replace(sinir, 'h.endsWith(leadHost)'))).kaynak_url, 'https://evilfirma.com.tr/iletisim', 'nokta sınırsız kopya benzer alanı kendi saymalıydı');
  assert.equal((await secKos({ emails: [evil] })).kaynak_url, 'https://rehber.example/firma');
});
