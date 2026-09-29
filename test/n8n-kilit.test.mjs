// =============================================================================
// n8n KİLİDİ — GENEL testler. Tek tek düğüme yazılmış kilit değil: n8n-workflows/*.json'daki HER Postgres
// düğümü, HER IF/Switch düğümü, 0077'nin HER süre/eşik/liste sabiti ve parse düğümünün HER olay tipi
// test/n8n-kilit-tablosu.mjs'ye karşı sınanır. Tabloda olmayan öğe = KIRMIZI; yeni düğüm eklenince kapsanır.
//   node --test test/n8n-kilit.test.mjs
//
// Postgres: queryReplacement'ın $N öğesi, sorguda $N'in kullanıldığı yerlere eşlenir: çağrılan SQL
// fonksiyonunun parametresi (imza + TÜR migration'lardan) ya da yazılan / karşılaştırılan tablo sütunu
// (ad + TÜR migration'lardan). Öğe metni de hedefler de tabloda; yer değişimi, sorguda $N kayması, tür
// uyuşmazlığı, eksik/fazla öğe, çözülemeyen sütun kırmızıdır (test/sql-esleme.mjs).
//
// Neden: 24 Eyl 2. tur bağımsız sınama — önceki 30 mutasyon kilitliydi ama 25 yeni mutasyonun 10'u kaçtı:
//   N1-N4  resend-bekci "Bekçi raporu" / "Bekçi izi", resend-geriye-donuk "Okunmamış kimlikler" / "İz" —
//          queryReplacement yer değişimi (pgArgumanlar yalnız mail-bounce'un iki düğümüne uygulanmıştı)
//   T2 T3  0077 sorun_o: severity listesi · dışlanan tip listesi
//   Z4 Z5  0077: sessizlik eşiği sabite döndü · webhook uyarı penceresi 24 sa → 2 sa
//   Z3 T1  parse: olay zamanı data.created_at'ten · bounced "tanınmadı" (ham_tip yazıldı)
// 29 Eyl: vapi-ozet · vapi-web · vapi-randevu yeni düğümleri (4 Postgres + 6 IF) tabloda yoktu → her PR'da iki kırmızı,
//   birleştirme kapısı durdu (#114). Düğümler denetlenip eklendi (yerel PG16'da gerçek satırla); kırmızı örnekler V1-V5 · VI1-VI4.
// =============================================================================
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { WF_DIR, oku, kodKos } from './n8n-taklit.mjs';
import { MIG_DIR, pgDugumAnalizi, sqlSabitleri } from './sql-esleme.mjs';
import { PG_ESLEME, PG_BILINEN_KUSUR, KOSUL_DUGUMLERI, SQL_SABITLERI, OLAY_TIPLERI, OLAY_ZAMANI_KAYNAGI } from './n8n-kilit-tablosu.mjs';

const PG = ['n8n-nodes-base.postgres'];
const KOSUL = ['n8n-nodes-base.if', 'n8n-nodes-base.switch'];
const akislar = () => fs.readdirSync(WF_DIR).filter((f) => f.endsWith('.json')).sort().map((f) => [f, oku(f)]);
const dugumler = (akis, tipler) => akis.flatMap(([f, d]) => d.nodes.filter((n) => tipler.includes(n.type)).map((n) => ({ anahtar: `${f} :: ${n.name}`, n, d })));
const esit = (a, b) => { try { assert.deepStrictEqual(a, b); return true; } catch { return false; } };

// ── denetçiler: farkları TOPLAR (ilk farkta durmaz) → kırmızıda hangi düğümün hangi yuvası değişti, bir kerede ──
function pgFarklari(akis, tablo = PG_ESLEME, kusur = PG_BILINEN_KUSUR) {
  const farklar = [];
  const liste = dugumler(akis, PG);
  for (const { anahtar, n } of liste) {
    const beklenen = tablo[anahtar];
    if (!beklenen) { farklar.push(`${anahtar}: tabloda yok (yeni Postgres düğümü → n8n-kilit-tablosu.mjs PG_ESLEME)`); continue; }
    let r;
    try { r = pgDugumAnalizi(n); } catch (e) { farklar.push(`${anahtar}: çözümlenemedi (${e.message})`); continue; }
    const bk = kusur[anahtar] || [];
    for (const h of r.hatalar) if (!bk.includes(h)) farklar.push(`${anahtar}: ${h}`);
    for (const h of bk) if (!r.hatalar.includes(h)) farklar.push(`${anahtar}: bilinen kusur artık yok ('${h}') → PG_BILINEN_KUSUR'dan sil`);
    for (let i = 0; i < Math.max(r.yuvalar.length, beklenen.length); i++) {
      const [e1, h1] = r.yuvalar[i] || ['(yok)', '(yok)'];
      const [e2, h2] = beklenen[i] || ['(yok)', '(yok)'];
      const ad = (e1.startsWith('{{') || e2.startsWith('{{')) ? `{{ }} #${i + 1}` : `$${i + 1}`;
      if (e1 !== e2) farklar.push(`${anahtar} ${ad}: öğe ${JSON.stringify(e1)}, tabloda ${JSON.stringify(e2)}`);
      if (h1 !== h2) farklar.push(`${anahtar} ${ad}: hedef '${h1}', tabloda '${h2}'`);
    }
  }
  for (const k of Object.keys(tablo)) if (!liste.some((x) => x.anahtar === k)) farklar.push(`${k}: tabloda var, akışlarda yok`);
  return { farklar, sayi: liste.length };
}

function kosulFarklari(akis, tablo = KOSUL_DUGUMLERI) {
  const farklar = [];
  const liste = dugumler(akis, KOSUL);
  for (const { anahtar, n, d } of liste) {
    const b = tablo[anahtar];
    if (!b) { farklar.push(`${anahtar}: tabloda yok (yeni IF/Switch düğümü → n8n-kilit-tablosu.mjs KOSUL_DUGUMLERI)`); continue; }
    const g = { tur: n.type.replace('n8n-nodes-base.', ''), surum: n.typeVersion, parametreler: n.parameters,
      dallar: (d.connections[n.name]?.main || []).map((dal) => (dal || []).map((c) => c.node)) };
    for (const alan of ['tur', 'surum', 'parametreler', 'dallar']) {
      if (!esit(g[alan], b[alan])) farklar.push(`${anahtar}: ${alan} değişti\n    şimdi: ${JSON.stringify(g[alan])}\n    tablo: ${JSON.stringify(b[alan])}`);
    }
  }
  for (const k of Object.keys(tablo)) if (!liste.some((x) => x.anahtar === k)) farklar.push(`${k}: tabloda var, akışlarda yok`);
  return { farklar, sayi: liste.length };
}

// Nesne başına çoklu küme farkı (+ dosyada yeni · − tablodan kayboldu) ve sıra
function sabitFarklari(dosya, metin, tablo = SQL_SABITLERI[dosya]) {
  const farklar = [];
  const g = sqlSabitleri(metin);
  for (const ns of new Set([...Object.keys(g), ...Object.keys(tablo)])) {
    const a = g[ns] || []; const b = tablo[ns] || [];
    const kalan = [...b];
    const yeni = [];
    for (const x of a) { const i = kalan.indexOf(x); if (i >= 0) kalan.splice(i, 1); else yeni.push(x); }
    for (const x of yeni) farklar.push(`${dosya} ${ns}: + ${x}   (tabloda yok)`);
    for (const x of kalan) farklar.push(`${dosya} ${ns}: − ${x}   (dosyada yok)`);
    if (!yeni.length && !kalan.length && !esit(a, b)) farklar.push(`${dosya} ${ns}: sabitlerin sırası değişti`);
  }
  return farklar;
}

// ── 1 · Postgres ─────────────────────────────────────────────────────────────
test('Postgres: HER düğümün queryReplacement öğeleri SQL fonksiyonu parametresine / tablo sütununa ad ve TÜR ile eşli (tablo)', () => {
  const { farklar, sayi } = pgFarklari(akislar());
  assert.deepEqual(farklar, [], `\n  ${farklar.join('\n  ')}\n`);
  assert.equal(sayi, Object.keys(PG_ESLEME).length);
  assert.ok(sayi >= 60, `Postgres düğüm sayısı ${sayi}`); // 24 Eyl: 58 → 55, wa-command-panel emekli (3 düğüm _eski/'de) · 29 Eyl: 56 → 60 (vapi-ozet 2 + vapi-web 2)
});

// ── 2 · IF / Switch ──────────────────────────────────────────────────────────
test('IF / Switch: HER düğümün koşulu, sürümü ve dalları beklenen-koşul tablosunda', () => {
  const { farklar, sayi } = kosulFarklari(akislar());
  assert.deepEqual(farklar, [], `\n  ${farklar.join('\n  ')}\n`);
  assert.equal(sayi, Object.keys(KOSUL_DUGUMLERI).length);
});

// ── 3 · 0077 sabitleri ───────────────────────────────────────────────────────
test('0077: HER süre / eşik / olay tipi listesi / desen / eşitlik sabiti tabloda (nesne başına, sırasıyla)', () => {
  assert.ok(SQL_SABITLERI['0077_teslim_bekcisi.sql'], '0077 tabloda olmalı');
  for (const dosya of Object.keys(SQL_SABITLERI)) {
    const farklar = sabitFarklari(dosya, fs.readFileSync(path.join(MIG_DIR, dosya), 'utf8'));
    assert.deepEqual(farklar, [], `\n  ${farklar.join('\n  ')}\n`);
  }
});

// ── 4 · parse: olay tipi + olay zamanı tablosu ───────────────────────────────
test('mail-bounce.json Olay parse: HER olay tipi tabloda — tip · severity · tanındı · ham_tip · bastırma · olay zamanı (eşleşen + eşleşMEyen)', async () => {
  const js = oku('mail-bounce.json').nodes.find((n) => n.name === 'Olay parse (Resend)').parameters.jsCode;
  // kodun kendi listesi (BILINEN) + ayrı dalda işlenen bounced = tablo; tipler ve severity'ler aynı
  const m = js.match(/const BILINEN = \{([\s\S]*?)\};/);
  assert.ok(m, 'parse kodunda BILINEN listesi bulunamadı');
  const kod = Object.fromEntries([...m[1].matchAll(/'([a-z_.]+)':\s*'(\w+)'/g)].map((x) => [x[1], x[2]]));
  assert.deepEqual(Object.keys({ ...kod, 'email.bounced': null }).sort(), Object.keys(OLAY_TIPLERI).sort(), 'parse kodundaki tip listesi tabloyla aynı olmalı');
  for (const [t, [sev]] of Object.entries(OLAY_TIPLERI)) if (t !== 'email.bounced') assert.equal(kod[t], sev, `${t}: BILINEN severity`);
  const kos = async (body) => (await kodKos(js, { $json: { ok: true, svix_id: 'msg_1', body } }))[0].json;
  const [OLAY_AN, EPOSTA_AN] = OLAY_ZAMANI_KAYNAGI[0];
  // ── eşleşenler: her tip tanınır, ham_tip yazılmaz, olay zamanı olayın kendi zamanı ──
  for (const [tip, [sev, neden]] of Object.entries(OLAY_TIPLERI)) {
    const r = await kos({ type: tip, created_at: OLAY_AN, data: { created_at: EPOSTA_AN, email_id: 'eid-1', to: ['lead@ornek.test'],
      ...(tip === 'email.bounced' ? { bounce: { type: 'Permanent', message: '550 5.1.1' } } : {}) } });
    assert.equal(r.olayTipi, 'resend.' + tip, tip);
    assert.equal(r.severity, sev, `${tip}: severity`);
    assert.equal(r.tanindi, true, `${tip}: tanınmalı`);
    assert.equal(r.olayPayload.detay.ham_tip, undefined, `${tip}: tanınan tipte detay.ham_tip yazılmaz`);
    assert.equal(r.suppressionReason, neden, `${tip}: bastırma nedeni`);
    assert.equal(r.shouldSuppress, neden !== null, `${tip}: bastırma`);
    assert.equal(r.olayZamani, OLAY_AN, `${tip}: olay zamanı gövdenin üst düzey created_at'i (data.created_at e-postanın oluşturulma zamanı)`);
  }
  // ── eşleşMEyenler: tanınmayan tip ham_tip ile, warn; bastırılmaz ──
  for (const tip of ['email.yeni_tip', 'domain.verified', 'contact.merged']) {
    const r = await kos({ type: tip, created_at: OLAY_AN, data: { email_id: 'eid-1', to: ['lead@ornek.test'] } });
    assert.equal(r.tanindi, false, tip); assert.equal(r.olayPayload.detay.ham_tip, tip, tip);
    assert.equal(r.severity, 'warn', tip); assert.equal(r.shouldSuppress, false, tip);
  }
  // ── olay zamanı kaynağı tablosu ──
  for (const [ust, ic, beklenen] of OLAY_ZAMANI_KAYNAGI) {
    const r = await kos({ type: 'email.delivered', ...(ust ? { created_at: ust } : {}), data: { email_id: 'e', to: ['x@y.z'], ...(ic ? { created_at: ic } : {}) } });
    assert.equal(r.olayZamani, beklenen, `üst=${ust} data=${ic}`);
  }
});

// ── 5 · denetçinin kendisi: kırmızı örnekle (bellekteki kopya; dosyalar değişmez) ──
// Her örnek 24 Eyl sınamasının bir mutasyonu ya da aynı sınıftan bir yenisi. Denetçi bunları GÖRMELİ.
test('kilit denetçisi kırmızı örnekle: yer değişimi · sorguda $N kayması · tür · yeni düğüm · IF koşulu/dalı · 0077 sabiti yakalanır', () => {
  // Temel durumun temizliği 1-3. testlerin işi; burada yalnız kopyaya yapılan değişikliğin görüldüğü sınanır.
  const temiz = akislar();
  const kopya = () => JSON.parse(JSON.stringify(temiz));
  const dugum = (akis, dosya, ad) => akis.find(([f]) => f === dosya)[1].nodes.find((n) => n.name === ad);
  const metinDegis = (dosya, ad, alan, eski, yeni) => {
    const a = kopya(); const n = dugum(a, dosya, ad);
    const kap = alan === 'query' ? n.parameters : n.parameters.options;
    assert.equal(kap[alan].split(eski).length, 2, `${ad}: '${eski}' bir kez geçmeli`);
    kap[alan] = kap[alan].replace(eski, yeni); return a;
  };
  const BK = 'resend-bekci.json'; const GD = 'resend-geriye-donuk.json'; const MB = 'mail-bounce.json'; const QR = 'queryReplacement';
  const PG_ORNEK = {
    'N1 Bekçi raporu: pencere ↔ eşik': [metinDegis(BK, 'Bekçi raporu', QR, "'24 hours', '30 minutes'", "'30 minutes', '24 hours'"), /Bekçi raporu \$2: öğe/],
    'N2 Bekçi izi: tip ↔ severity': [metinDegis(BK, 'Bekçi izi (events)', QR, '[ $json.tur, JSON.stringify($json.payload), $json.severity ]', '[ $json.severity, JSON.stringify($json.payload), $json.tur ]'), /Bekçi izi \(events\) \$1: öğe/],
    'N3 Okunmamış kimlikler: liste ↔ deneme': [metinDegis(GD, 'Okunmamış kimlikler', QR, '[ $json.liste, $json.deneme ]', '[ $json.deneme, $json.liste ]'), /Okunmamış kimlikler \$1: öğe/],
    'N4 İz: payload ↔ severity': [metinDegis(GD, 'İz (events)', QR, '[ JSON.stringify($json.payload), $json.severity ]', '[ $json.severity, JSON.stringify($json.payload) ]'), /İz \(events\) \$1: öğe/],
    'sorguda $N kayması (işaretleme: error = $1)': [metinDegis(MB, 'En son mesajı bounced işaretle', 'query', 'error  = $3::text', 'error  = $1::text'), /En son mesajı bounced işaretle \$3: hedef/],
    'sorguda fonksiyon argümanı kayması (Bekçi izi: $1 ↔ $3)': [metinDegis(BK, 'Bekçi izi (events)', 'query', '$1::text, null, $2::jsonb, \'cron\', $3::text', '$3::text, null, $2::jsonb, \'cron\', $1::text'), /Bekçi izi \(events\) \$1: hedef 'fn:log_event\.p_severity'/],
    'tür: $2::interval → $2::text': [metinDegis(BK, 'Bekçi raporu', 'query', '$2::interval', '$2::text'), /tür uyuşmuyor \(yuva text, hedef interval\)/],
    'tür: sütuna yanlış tür (upsert email ::uuid)': [metinDegis(MB, 'email_suppressions upsert', 'query', 'values ($1::text', 'values ($1::uuid'), /email_suppressions\.email: tür uyuşmuyor/],
    'tür: karşılaştırılan sütun (işaretleme lower($1::uuid))': [metinDegis(MB, 'En son mesajı bounced işaretle', 'query', 'lower($1::text)', 'lower($1::uuid)'), /\$1 → leads\.email: tür uyuşmuyor/],
    'eksik öğe': [metinDegis(GD, 'İz (events)', QR, ', $json.severity ]', ' ]'), /1 öğe, sorgu \$1\.\.\$2/],
    'yeni Postgres düğümü (tabloda yok)': [(() => { const a = kopya(); const d = a.find(([f]) => f === BK)[1]; d.nodes.push({ ...JSON.parse(JSON.stringify(dugum(a, BK, 'Bekçi izi (events)'))), name: 'Bekçi izi 2' }); return a; })(), /Bekçi izi 2: tabloda yok/],
  };
  for (const [ad, [akis, desen]] of Object.entries(PG_ORNEK)) {
    const f = pgFarklari(akis).farklar;
    assert.ok(f.some((x) => desen.test(x)), `${ad}: denetçi görmedi\n  ${f.join('\n  ')}`);
  }
  // IF / Switch
  const ifDegis = (dosya, ad, fn) => { const a = kopya(); fn(dugum(a, dosya, ad), a.find(([f]) => f === dosya)[1]); return a; };
  const IF_ORNEK = {
    'I3 Yeni olay mı?: notEqual false': ifDegis(MB, 'Yeni olay mı?', (n) => { n.parameters.conditions.boolean[0] = { value1: '={{ $json.yeni }}', value2: false, operation: 'notEqual' }; }),
    'I4 Gönderilecek mi?: gonder || sorun > 0': ifDegis(BK, 'Gönderilecek mi?', (n) => { n.parameters.conditions.boolean[0].value1 = '={{ $json.gonder || $json.sorun > 0 }}'; }),
    'dallar yer değişti': ifDegis(MB, 'İmza geçerli mi?', (n, d) => { d.connections[n.name].main.reverse(); }),
    'Switch kuralı': ifDegis('channel-connect.json', 'Channel type routing', (n) => { n.parameters.rules.values[0].conditions.conditions[0].rightValue = 'gmai'; }),
    'yeni IF (tabloda yok)': ifDegis(BK, 'Gönderilecek mi?', (n, d) => { d.nodes.push({ ...JSON.parse(JSON.stringify(n)), name: 'Gönderilecek mi? 2' }); }),
  };
  for (const [ad, akis] of Object.entries(IF_ORNEK)) assert.ok(kosulFarklari(akis).farklar.length > 0, `${ad}: denetçi görmedi`);
  // vapi-* (29 Eyl): tabloya denetlenerek giren 4 Postgres + 6 IF düğümünün güvenliği bozulursa denetçi GÖRMELİ.
  // V1-V5 Postgres, VI1-VI4 IF; her biri bir güvenlik özelliğini kırar (tavan · işlem kilidi · bağlı parametre ·
  // sunucu kaynaklı rez · kimliksiz gömülü sorgu · katı koşul · kapalı arıza dalı).
  const VO = 'vapi-ozet.json'; const VW = 'vapi-web.json'; const VR = 'vapi-randevu.json';
  const VAPI_PG = {
    'V1 Defter: yer ayır tavanlar yer değişti (günlük 30 ↔ IP başına 2)': [metinDegis(VW, 'Defter: yer ayır', QR, '30, 2 ]', '2, 30 ]'), /Defter: yer ayır \$4: öğe/],
    'V2 Defter: yer ayır işlem kilidi silindi (eşzamanlı istek tavanı deler)': [metinDegis(VW, 'Defter: yer ayır', 'query', "select pg_advisory_xact_lock(hashtext('recla:vapi-web:' || $1));", 'select 1;'), /Defter: yer ayır \$1: hedef/],
    'V3 events: arama.ozet istek alanı SQL\'e gömüldü ($1 yerine {{ }})': [metinDegis(VO, 'events: arama.ozet', 'query', 'null, $1::jsonb', "null, '{{ JSON.stringify($json.payload) }}'::jsonb"), /events: arama\.ozet: \$1 sorguda hiç geçmiyor/],
    'V4 Defter: boşa düştü rez istekten (hak iadesi taklit edilir)': [metinDegis(VW, 'Defter: boşa düştü', QR, "$json.rez_id || ''", "$('Webhook POST /vapi-web').first().json.body.rez || ''"), /Defter: boşa düştü \$1: öğe/],
    'V5 yeni Postgres düğümü: ip_hash sorguya gömülü (tabloda yok)': [(() => { const a = kopya(); const d = a.find(([f]) => f === VW)[1];
      d.nodes.push({ ...JSON.parse(JSON.stringify(dugum(a, VW, 'Defter: boşa düştü'))), name: 'Defter: gömülü sayım',
        parameters: { operation: 'executeQuery', query: "select count(*) from events where payload->>'ip_ozet' = '{{ $json.body.ip_hash }}'", options: {} } }); return a; })(), /Defter: gömülü sayım: tabloda yok/],
  };
  for (const [ad, [akis, desen]] of Object.entries(VAPI_PG)) {
    const f = pgFarklari(akis).farklar;
    assert.ok(f.some((x) => desen.test(x)), `${ad}: denetçi görmedi\n  ${f.join('\n  ')}`);
  }
  const VAPI_IF = {
    'VI1 Geçti mi? dalları ters (tavan aşılınca Vapi açılır)': [ifDegis(VW, 'Geçti mi?', (n, d) => { d.connections[n.name].main.reverse(); }), /Geçti mi\?: dallar değişti/],
    'VI2 Açıldı mı? yanlış dalı boşa düşmüyor': [ifDegis(VW, 'Açıldı mı?', (n, d) => { d.connections[n.name].main[1] = [{ node: 'Respond: sonuç', type: 'main', index: 0 }]; }), /Açıldı mı\?: dallar değişti/],
    'VI3 Yazılacak mı? gevşek koşul (yaz !== false)': [ifDegis(VR, 'Yazılacak mı?', (n) => { n.parameters.conditions.boolean[0].value1 = '={{ $json.yaz !== false }}'; }), /Yazılacak mı\?: parametreler değişti/],
    'VI4 Rapor mu? gevşek koşul (!!ok)': [ifDegis(VO, 'Rapor mu?', (n) => { n.parameters.conditions.boolean[0].value1 = '={{ !!$json.ok }}'; }), /Rapor mu\?: parametreler değişti/],
  };
  for (const [ad, [akis, desen]] of Object.entries(VAPI_IF)) {
    const f = kosulFarklari(akis).farklar;
    assert.ok(f.some((x) => desen.test(x)), `${ad}: denetçi görmedi\n  ${f.join('\n  ')}`);
  }
  // 0077 sabitleri
  const sql = fs.readFileSync(path.join(MIG_DIR, '0077_teslim_bekcisi.sql'), 'utf8');
  const sabitDegis = (eski, yeni) => { assert.equal(sql.split(eski).length, 2, eski); return sabitFarklari('0077_teslim_bekcisi.sql', sql.replace(eski, yeni)); };
  const SABIT_ORNEK = {
    'T2 severity listesi': [sabitDegis("severity in ('warn', 'error', 'critical')", "severity in ('error', 'critical')"), /\+ liste: severity in \('error', 'critical'\)/],
    'T3 dışlanan tip listesi': [sabitDegis("'resend.email.complained', 'resend.email.failed',\n                      'resend.email.suppressed', 'resend.email.opened'", "'resend.email.complained',\n                      'resend.email.suppressed', 'resend.email.opened'"), /− liste: type not in/],
    'Z4 sessizlik eşiği sabit': [sabitDegis('ilk_olay_at <= p_simdi - p_sessiz_esik', "ilk_olay_at <= p_simdi - interval '1 hour'"), /\+ esik: ilk_olay_at <= p_simdi - interval '1 hour'/],
    'Z5 webhook uyarı penceresi': [sabitDegis("u.created_at > p_simdi - interval '24 hours'", "u.created_at > p_simdi - interval '2 hours'"), /\+ esik: u\.created_at > p_simdi - interval '2 hours'/],
    'Z7 pencere alt sınırı': [sabitDegis('   where coalesce(gonderildi_at, ilk_olay_at) >  p_simdi - p_pencere\n     and', '   where true\n     and'), /− esik: coalesce\(gonderildi_at, ilk_olay_at\) > p_simdi - p_pencere/],
    'varsayılan pencere': [sabitDegis("p_pencere     interval    default '24 hours'", "p_pencere     interval    default '48 hours'"), /\+ sure: p_pencere varsayılan '48 hours'/],
  };
  for (const [ad, [f, desen]] of Object.entries(SABIT_ORNEK)) assert.ok(f.some((x) => desen.test(x)), `${ad}: denetçi görmedi\n  ${f.join('\n  ')}`);
  // 0080 sabitleri (resend_bekci_raporu'nun yerine geçen göç; tabloda ayrı anahtar). 25 Eyl 04:00 yanlış alarmının
  // iki kökü geri gelirse denetçi görmeli: warn düzeyli bilinen olay yeniden sorun · tanınmayan tip koşulu silinmiş ·
  // ilk olay deseni daraltılmış (domain.created ilk olay sayılmaz → 14:35Z kaydı yeniden "kırık" derdi).
  const sql80 = fs.readFileSync(path.join(MIG_DIR, '0080_bekci_yanlis_alarm.sql'), 'utf8');
  const sabitDegis80 = (eski, yeni) => { assert.equal(sql80.split(eski).length, 2, eski); return sabitFarklari('0080_bekci_yanlis_alarm.sql', sql80.replace(eski, yeni)); };
  const SABIT_ORNEK_80 = {
    'T2b 0080 severity listesi eski hâline (warn yeniden sorun)': [sabitDegis80("severity in ('error', 'critical')", "severity in ('warn', 'error', 'critical')"), /\+ liste: severity in \('warn', 'error', 'critical'\)/],
    'T2c 0080 tanınmayan tip koşulu silindi': [sabitDegis80("          or coalesce(payload->'detay'->>'ham_tip', '') <> '')", '          or false)'), /− esit: coalesce\(payload -> 'detay' ->> 'ham_tip', ''\) <> ''/],
    'Z8 0080 ilk olay deseni daraltıldı (yalnız e-posta olayı)': [sabitDegis80("as ilk_at from events where type like 'resend.%'", "as ilk_at from events where type like 'resend.email.%'"), /\+ desen: type like 'resend\.email\.%'/],
  };
  for (const [ad, [f, desen]] of Object.entries(SABIT_ORNEK_80)) assert.ok(f.some((x) => desen.test(x)), `${ad}: denetçi görmedi\n  ${f.join('\n  ')}`);
});
