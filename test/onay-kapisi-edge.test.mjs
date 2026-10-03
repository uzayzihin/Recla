// =============================================================================
// EDGE ONAY KAPISI — /scheduled/queued-retry onaysız partiyi GÖNDERMEZ
//   node --test test/onay-kapisi-edge.test.mjs
//
// Site sözü: "Onayın olmadan dışarı hiçbir mesaj gitmez." (recla.app /) · "Her taslak onayınıza tabi" (/kosullar).
// Bulgu (3 Eki 2026, $/Bilinc/orkestra/plan-anlik/20261003-MAIL-KAPISI-SONUC.md): claude-proxy index.ts
// queued-retry partinin status'unu okuyup denetlemiyordu; queued → drafted → dispatchEmailBatch.
//
// Deno ve ağ BU MAKİNEDE YOK. Yöntem: queued-retry dalı index.ts'ten METİN olarak kesilir, Node'un yerleşik
// tip soyucusuyla (node:module stripTypeScriptTypes) JS'e çevrilir ve sahte Supabase istemcisiyle koşar.
// dispatchEmailBatch sahtedir: yalnız kaç kez, hangi partiyle çağrıldığı sayılır (Gmail'e istek 0).
// =============================================================================
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { stripTypeScriptTypes } from 'node:module';
import { ONAYLI_PARTI_DURUMLARI, partiOnayliMi } from '../supabase/functions/claude-proxy/onay-kapisi.js';

const KOK = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const EDGE = fs.readFileSync(path.join(KOK, 'supabase/functions/claude-proxy/index.ts'), 'utf8');

// ── queued-retry dalını kaynaktan kes (elle kopya değil) ──
function dalKes() {
  const bas = EDGE.indexOf('if (path === "scheduled" && segments[1] === "queued-retry") {');
  const son = EDGE.indexOf('if (path === "scheduled" && segments[1] === "followup-scan") {');
  assert.ok(bas > 0 && son > bas, 'queued-retry dalı bulunamadı');
  return EDGE.slice(bas, son);
}
function isleyici() {
  // Dal tek başına üst düzey `return` içerir: tip soyucuya bir fonksiyon gövdesi olarak verilir.
  const js = stripTypeScriptTypes(`async function __dal() {\n${dalKes()}\n}`);
  // eslint-disable-next-line no-new-func
  return new Function('path', 'segments', 'req', 'Deno', 'createClient', 'SUPABASE_URL', 'SERVICE_KEY', 'json', 'err',
    'dispatchEmailBatch', 'partiOnayliMi', 'ONAYLI_PARTI_DURUMLARI',
    `${js}\nreturn __dal().then((r) => r ?? { yanit: 'dal-disi' });`);
}

// ── sahte Supabase: tablo dizileri + zincirlenebilir sorgu (eq · in · gte · limit · maybeSingle · update) ──
function sahteDb(tablolar) {
  const yazilan = [];
  const from = (ad) => {
    const f = [];
    let guncelle = null;
    const uy = (s) => f.every(([op, k, v]) => (op === 'eq' ? s[k] === v : op === 'in' ? v.includes(s[k])
      : op === 'gte' ? String(s[k]) >= String(v) : true));
    const satirlar = () => (tablolar[ad] || []).filter(uy);
    const zincir = {
      select: () => zincir,
      eq: (k, v) => { f.push(['eq', k, v]); return zincir; },
      in: (k, v) => { f.push(['in', k, v]); return zincir; },
      gte: (k, v) => { f.push(['gte', k, v]); return zincir; },
      limit: () => zincir,
      update: (d) => { guncelle = d; return zincir; },
      maybeSingle: async () => ({ data: satirlar()[0] || null }),
      then: (ok, red) => {
        if (guncelle) { for (const s of satirlar()) { Object.assign(s, guncelle); yazilan.push([ad, s.id, { ...guncelle }]); } }
        return Promise.resolve({ data: satirlar() }).then(ok, red);
      },
    };
    return zincir;
  };
  return { from, yazilan };
}

async function kos(partiDurumu) {
  const simdi = new Date().toISOString();
  const tablolar = {
    messages: [
      { id: 'm1', batch_id: 'b1', owner_id: 'o1', lead_id: 'l1', channel_id: 'c1', status: 'queued', direction: 'out', created_at: simdi },
      { id: 'm2', batch_id: 'b1', owner_id: 'o1', lead_id: 'l2', channel_id: 'c1', status: 'queued', direction: 'out', created_at: simdi },
    ],
    batches: [{ id: 'b1', owner_id: 'o1', channel_id: 'c1', status: partiDurumu, system_id: null }],
    channels: [{ id: 'c1', type: 'email', identifier: 'kutu@ornek.test', credentials: {}, active: true, status: 'connected', created_at: simdi }],
    owners: [{ id: 'o1', business_name: 'X', product_photo_url: null }],
  };
  const db = sahteDb(tablolar);
  const gonderim = [];
  const dispatchEmailBatch = async (_a, batch) => { gonderim.push(batch.id); return { sent: 2, errors: [] }; };
  const req = { headers: { get: (k) => (k === 'x-cron-secret' ? 'sir' : null) } };
  const Deno = { env: { get: (k) => (k === 'CRON_SECRET' ? 'sir' : null) } };
  const r = await isleyici()('scheduled', ['scheduled', 'queued-retry'], req, Deno, () => db, 'u', 'k',
    (x) => x, (m, c) => ({ hata: m, kod: c }), dispatchEmailBatch, partiOnayliMi, ONAYLI_PARTI_DURUMLARI);
  return { r, gonderim, tablolar, yazilan: db.yazilan };
}

test('kırmızı örnek: onay bekleyen / iptal / taslak / durumsuz partideki queued ileti GÖNDERİLMEZ, drafted\'a çevrilmez', async (t) => {
  for (const d of ['awaiting_approval', 'cancelled', 'draft', null, undefined, 'APPROVED']) {
    const { r, gonderim, tablolar } = await kos(d);
    assert.deepEqual(gonderim, [], `${d}: dispatchEmailBatch çağrıldı`);
    assert.equal(r.total_sent, 0, String(d));
    assert.equal(r.retried_batches, 0, String(d));
    assert.ok(tablolar.messages.every((m) => m.status === 'queued'), `${d}: ileti durumu değişti`);
    assert.match(r.errors.join(' '), /onaysız parti/, String(d));
  }
  t.diagnostic('6 onaysız parti durumu · gönderim 0 · durum değişimi 0');
});

test('yeşil: onaylı parti (approved · sending · sent) yeniden denenir', async () => {
  for (const d of ['approved', 'sending', 'sent']) {
    const { r, gonderim, tablolar } = await kos(d);
    assert.deepEqual(gonderim, ['b1'], d);
    assert.equal(r.retried_batches, 1, d);
    assert.ok(tablolar.messages.every((m) => m.status === 'drafted'), `${d}: dispatcher için drafted'a çevrilmeli`);
  }
});

test('partiOnayliMi: izin listesi, varsayılan RET', () => {
  for (const s of ['approved', 'sending', 'sent']) assert.equal(partiOnayliMi({ status: s }), true, s);
  for (const p of [{ status: 'awaiting_approval' }, { status: 'draft' }, { status: 'cancelled' }, { status: 'APPROVED' },
    { status: ' approved' }, { status: null }, { status: 1 }, {}, null, undefined]) {
    assert.equal(partiOnayliMi(p), false, JSON.stringify(p));
  }
  assert.ok(Object.isFrozen(ONAYLI_PARTI_DURUMLARI));
});

test('tek liste: Edge = n8n cron-retry süzgeci = n8n Kapı 9. adımı', () => {
  const wf = (f) => JSON.parse(fs.readFileSync(path.join(KOK, 'n8n-workflows', f), 'utf8'));
  const cr = wf('cron-retry.json').nodes.find((n) => n.name === 'Queued mesajlar (TR uyum + batch filtreli)').parameters.query;
  const crListe = cr.match(/b\.status in \(([^)]*)\)/)[1].split(',').map((x) => x.trim().replace(/'/g, ''));
  const kapi = wf('mail-outbound.json').nodes.find((n) => n.name === 'Kapi karari (TR uyum)').parameters.jsCode;
  const kapiListe = JSON.parse(kapi.match(/const ONAYLI_PARTI = (\[[^\]]*\]);/)[1].replace(/'/g, '"'));
  assert.deepEqual([...ONAYLI_PARTI_DURUMLARI], crListe);
  assert.deepEqual([...ONAYLI_PARTI_DURUMLARI], kapiListe);
});

test('onay denetimi drafted\'a çevirmeden ve dispatchEmailBatch\'ten ÖNCE', () => {
  const dal = dalKes();
  const kapi = dal.indexOf('if (!partiOnayliMi(batch))');
  assert.ok(kapi > 0, 'queued-retry dalında partiOnayliMi denetimi yok');
  assert.ok(kapi < dal.indexOf('.update({ status: "drafted"'), 'denetim drafted yazımından sonra');
  assert.ok(kapi < dal.indexOf('dispatchEmailBatch('), 'denetim gönderimden sonra');
  assert.match(EDGE, /import \{ ONAYLI_PARTI_DURUMLARI, partiOnayliMi \} from "\.\/onay-kapisi\.js";/);
});
