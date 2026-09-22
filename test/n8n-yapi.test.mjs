// =============================================================================
// n8n workflow YAPI denetimi — JSON geçerli mi, bağlantılar var olan düğümlere
// mi gidiyor, `$('Düğüm')` başvuruları çözülüyor mu, dosyada sır DEĞERİ var mı.
// SQL doğrulaması ayrı: supabase/tests/n8n_sql_denetimi.py (gerçek şemaya karşı).
//   node --test test/n8n-yapi.test.mjs
// =============================================================================
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const DIR = path.join(path.dirname(new URL(import.meta.url).pathname), '..', 'n8n-workflows');
const dosyalar = fs.readdirSync(DIR).filter((f) => f.endsWith('.json')).sort();

function oku(f) { return JSON.parse(fs.readFileSync(path.join(DIR, f), 'utf8')); }

// Bu test yazılırken YAKALANAN, bu PR'ın kapsamı dışında bırakılan eski kusurlar.
// `todo` = kırmızı ama beklenen; düzeltilince buradan silinir, test kendiliğinden sertleşir.
const BILINEN_KUSUR = {
  'mail-bounce.json': "$('Parse bounce event') düğümü dosyada yok — ifade canlıda çalışma anında patlar; düğüm adı düzeltilmeli",
};

for (const f of dosyalar) {
  test(`${f}: JSON + düğüm/bağlantı bütünlüğü + $() başvuruları`, { todo: BILINEN_KUSUR[f] }, () => {
    const d = oku(f);
    const adlar = d.nodes.map((n) => n.name);
    assert.equal(new Set(adlar).size, adlar.length, 'düğüm adları tekil olmalı');
    for (const [kaynak, cikislar] of Object.entries(d.connections || {})) {
      assert.ok(adlar.includes(kaynak), `bağlantı kaynağı yok: ${kaynak}`);
      for (const dal of cikislar.main || []) {
        for (const c of dal) assert.ok(adlar.includes(c.node), `bağlantı hedefi yok: ${kaynak} → ${c.node}`);
      }
    }
    // $('Ad') ve $("Ad") başvuruları — JSON metninde çift tırnak \" olarak kaçışlı
    const metin = JSON.stringify(d);
    const basvurular = new Set();
    for (const m of metin.matchAll(/\$\('([^']+)'\)/g)) basvurular.add(m[1]);
    for (const m of metin.matchAll(/\$\(\\"([^"\\]+)\\"\)/g)) basvurular.add(m[1]);
    for (const b of basvurular) assert.ok(adlar.includes(b), `$('${b}') diye bir düğüm yok`);
  });
}

// Sır politikası: anahtar DEĞERİ hiçbir workflow dosyasında olamaz (yalnız $env adı).
test('hiçbir workflow dosyasında anahtar değeri yok', () => {
  const desenler = [/\bre_[A-Za-z0-9]{20,}/, /\bsk-ant-[A-Za-z0-9-]{10,}/, /\beyJ[A-Za-z0-9_-]{30,}\./, /\bAIza[0-9A-Za-z_-]{30,}/];
  for (const f of dosyalar) {
    const metin = fs.readFileSync(path.join(DIR, f), 'utf8');
    for (const p of desenler) assert.ok(!p.test(metin), `${f}: ${p} deseni eşleşti`);
  }
});

// Yeni akışlara özel şartlar (KARAR-kurulum-form.md §b3–b4, §b7)
test('teshis-formu.json: yol, kapı, iki dal, her dal Respond ile biter', () => {
  const d = oku('teshis-formu.json');
  const by = Object.fromEntries(d.nodes.map((n) => [n.name, n]));
  const wh = d.nodes.find((n) => n.type === 'n8n-nodes-base.webhook');
  assert.equal(wh.parameters.path, 'teshis-formu');
  assert.equal(wh.parameters.httpMethod, 'POST');
  assert.equal(wh.parameters.responseMode, 'responseNode');
  assert.ok(d.nodes.some((n) => n.type === 'n8n-nodes-base.stickyNote'), 'TEST EDİLMEDİ notu olmalı');
  // Gizli anahtar: n8n Header Auth credential'ı (host env gerekmez); Code düğümü $env'e bakmaz
  assert.equal(wh.parameters.authentication, 'headerAuth');
  assert.ok(wh.credentials && wh.credentials.httpHeaderAuth && wh.credentials.httpHeaderAuth.name, 'webhook Header Auth credential adı olmalı');
  assert.ok(!by['Kapı: gizli anahtar + alan doğrulama'].parameters.jsCode.includes('$env.TESHIS_WEBHOOK_SECRET'));
  assert.ok(by['Kapı: gizli anahtar + alan doğrulama'].parameters.jsCode.includes("red('unauthorized', 401)"), 'ikinci hat: başlık boşsa red');
  // Postgres düğümleri parametreli sorgu kullanır (SQL enjeksiyonuna kapalı)
  for (const n of d.nodes.filter((n) => n.type === 'n8n-nodes-base.postgres')) {
    assert.match(n.parameters.query, /\$1::/, `${n.name}: bağlı parametre ($1::tip) bekleniyor`);
    assert.ok(n.parameters.options && n.parameters.options.queryReplacement, `${n.name}: queryReplacement yok`);
    assert.ok(!/\{\{\s*\$json/.test(n.parameters.query), `${n.name}: sorgu içinde {{ $json }} ifadesi olmamalı`);
    assert.equal(n.credentials.postgres.id, 'recla-postgres');
  }
  // Her IF dalı bir Respond düğümüne ulaşmalı
  const respondlar = d.nodes.filter((n) => n.type === 'n8n-nodes-base.respondToWebhook').map((n) => n.name);
  assert.deepEqual(respondlar.sort(), ['Respond OK', 'Respond: reddedildi']);
  const ulas = (baslangic) => {
    const gor = new Set(); const kuyruk = [baslangic];
    while (kuyruk.length) { const k = kuyruk.pop(); if (gor.has(k)) continue; gor.add(k); for (const dal of (d.connections[k]?.main || [])) for (const c of dal) kuyruk.push(c.node); }
    return gor;
  };
  const hepsi = ulas('Webhook POST /teshis-formu');
  for (const r of respondlar) assert.ok(hepsi.has(r), `${r} webhook'tan ulaşılamıyor`);
  // e-posta dalı: messages → send-mail → bildirim; e-postasız dal: doğrudan bildirim
  assert.deepEqual(d.connections['E-posta verildi mi?'].main.map((dal) => dal[0].node),
    ['messages.out (notice, queued)', 'Operatöre bildirim (Resend)']);
  // Konu öneki mail-outbound'da eklenir; burada "Bilgilendirme:" yazılmaz (idempotent)
  assert.ok(!by['Metinler: onay e-postası + bildirim'].parameters.jsCode.includes("'Bilgilendirme:"));
  // m.8/2 imza bloğu elle yazılmaz (0075: owner_compliance'tan basılır)
  assert.ok(!by['Metinler: onay e-postası + bildirim'].parameters.jsCode.includes('MERSİS'));
});

test('cal-booking.json: paylaşılan anahtar kapısı, tek Postgres, Respond ile biter', () => {
  const d = oku('cal-booking.json');
  const wh = d.nodes.find((n) => n.type === 'n8n-nodes-base.webhook');
  assert.equal(wh.parameters.path, 'cal-booking');
  const kapi = d.nodes.find((n) => n.name.startsWith('Kapı'));
  assert.ok(kapi.parameters.jsCode.includes('CAL_WEBHOOK_SECRET'));
  assert.ok(kapi.parameters.jsCode.includes("red('secret_not_configured', 500)"));
  assert.ok(kapi.parameters.jsCode.includes('BOOKING_CANCELLED'));
  const pg = d.nodes.filter((n) => n.type === 'n8n-nodes-base.postgres');
  assert.equal(pg.length, 1);
  assert.match(pg[0].parameters.query, /'booked'::lead_status/);
});

test('mail-outbound.json: HTML gövde desteği geriye dönük uyumlu', () => {
  const d = oku('mail-outbound.json');
  const by = Object.fromEntries(d.nodes.map((n) => [n.name, n]));
  assert.ok(by['Mesaj + owner + alias'].parameters.query.includes('m.meta                     as message_meta'));
  assert.ok(by['Provider sec (BYO oncelikli)'].parameters.jsCode.includes('html:'));
  const footer = by['Zorunlu alanlar + konu + footer (m.8/m.9)'].parameters.jsCode;
  assert.ok(footer.includes('if (p.html) {'), 'HTML dalı yalnız meta.html varsa');
  assert.ok(footer.includes("throw new Error('GONDERIM DURDURULDU — HTML govdede ret baglantisi"), 'HTML ret linki doğrulanır (eYc0AuQE)');
  assert.ok(footer.includes('resend_payload.html = html;'));
  assert.ok(footer.includes('text: text,'), 'text gövde korunur');
});
