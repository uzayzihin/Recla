// =============================================================================
// S hat akışlarını AĞSIZ koşturan küçük n8n taklidi (kuru koşu, pinli veri). Gerçek çağrı 0.
// Desteklenen düğümler: formTrigger · executeWorkflowTrigger · scheduleTrigger · set 3.4 · code 2 (tüm öğeler) ·
// if 2.2 (string equals · boolean true · number gte/gt/lt/lte) · limit · splitInBatches 3 · executeWorkflow ($workflow.id
// ile kendini çağırma) · agent / httpRequest / dataTable → `taklit[düğüm adı]` (pinli cevap).
// $('Düğüm') o düğümün EN SON koşusunun çıktısını verir (bu akışlarda n8n'in run-index eşlemesiyle aynı sonuç:
// başvurulan düğüm her turda başvurandan önce bir kez koşar).
// Adım sınırı: mutant (tavansız) akış testi asmasın diye; aşılırsa hata fırlatır.
// =============================================================================
import vm from 'node:vm';
import { kodKos } from './n8n-taklit.mjs';

function ifade(deger, ctx) {
  if (typeof deger !== 'string' || !deger.startsWith('=')) return deger;
  const tam = deger.match(/^=\{\{([\s\S]*)\}\}$/);
  if (tam && !tam[1].includes('}}')) return vm.runInNewContext('(' + tam[1] + ')', ctx);
  // karışık şablon: "=Metin {{ ifade }} metin"
  return deger.slice(1).replace(/\{\{([\s\S]*?)\}\}/g, (_, e) => {
    const v = vm.runInNewContext('(' + e + ')', ctx);
    return typeof v === 'object' ? JSON.stringify(v) : String(v);
  });
}

function ifDegerlendir(n, json, ctx) {
  const c = n.parameters.conditions;
  const sonuc = c.conditions.map((k) => {
    const sol = ifade(k.leftValue, { ...ctx, $json: json });
    const sag = ifade(k.rightValue, { ...ctx, $json: json });
    const { type, operation } = k.operator;
    if (type === 'string' && operation === 'equals') return String(sol) === String(sag);
    if (type === 'boolean' && operation === 'true') return sol === true;
    if (type === 'boolean' && operation === 'false') return sol === false;
    if (type === 'number') {
      const a = Number(sol), b = Number(sag);
      return { gte: a >= b, gt: a > b, lt: a < b, lte: a <= b, equals: a === b }[operation];
    }
    throw new Error(`${n.name}: taklit edilmeyen koşul ${type}.${operation}`);
  });
  return c.combinator === 'or' ? sonuc.some(Boolean) : sonuc.every(Boolean);
}

export async function kos(wf, { bas, girdi, taklit = {}, enCokAdim = 300, derinlik = 0, kayit } = {}) {
  const ad = new Map(wf.nodes.map((n) => [n.name, n]));
  const runData = {};
  const durum = {};
  const iz = kayit || { adimlar: [], cagri: {}, istemler: {} };
  let son = null;
  const $ = (x) => {
    const r = runData[x];
    if (!r || !r.length) throw new Error(`$('${x}'): düğüm henüz koşmadı`);
    const items = r[r.length - 1];
    return { first: () => items[0], last: () => items[items.length - 1], all: () => items, item: items[0] };
  };
  const ctxTaban = { $, $workflow: { id: 'sim' }, console, Math, Number, String, JSON, Object, Array };

  async function isle(n, items) {
    const t = n.type;
    if (/formTrigger|executeWorkflowTrigger|scheduleTrigger|manualTrigger/.test(t)) return [items];
    if (t === 'n8n-nodes-base.set') {
      return [items.map((it) => {
        const j = {};
        for (const a of n.parameters.assignments.assignments) j[a.name] = ifade(a.value, { ...ctxTaban, $json: it.json });
        return { json: j };
      })];
    }
    if (t === 'n8n-nodes-base.code') {
      const $input = { all: () => items, first: () => items[0], last: () => items[items.length - 1] };
      const out = await kodKos(n.parameters.jsCode, { ...ctxTaban, $input, $json: items[0]?.json });
      return [out.map((o) => ({ json: JSON.parse(JSON.stringify(o.json)) }))];
    }
    if (t === 'n8n-nodes-base.if') {
      const d = [[], []];
      for (const it of items) d[ifDegerlendir(n, it.json, ctxTaban) ? 0 : 1].push(it);
      return d;
    }
    if (t === 'n8n-nodes-base.limit') return [items.slice(0, n.parameters.maxItems)];
    if (t === 'n8n-nodes-base.splitInBatches') {
      const bs = n.parameters.batchSize || 1;
      let s = durum[n.name];
      if (!s) s = durum[n.name] = { kuyruk: [...items], islenen: [] };
      else s.islenen.push(...items);
      if (s.kuyruk.length) return [[], s.kuyruk.splice(0, bs)];
      delete durum[n.name];
      return [s.islenen, []];
    }
    if (t === 'n8n-nodes-base.executeWorkflow' && String(n.parameters.workflowId?.value).includes('$workflow.id')) {
      const giris = wf.nodes.find((x) => x.type === 'n8n-nodes-base.executeWorkflowTrigger');
      if (derinlik >= 20) throw new Error('özyineleme derinliği 20 aşıldı');
      const alt = await kos(wf, { bas: giris.name, girdi: items, taklit, enCokAdim, derinlik: derinlik + 1, kayit: iz });
      return [alt.son || []];
    }
    if (t === '@n8n/n8n-nodes-langchain.agent') {
      const f = taklit[n.name];
      if (!f) throw new Error(`${n.name}: taklit yok (model çağrısı 0)`);
      return [await Promise.all(items.map(async (it) => {
        const istem = ifade(n.parameters.text, { ...ctxTaban, $json: it.json });
        (iz.istemler[n.name] ||= []).push(istem);
        return { json: { output: await f({ istem, json: it.json, sistem: n.parameters.options?.systemMessage }) } };
      }))];
    }
    const f = taklit[n.name];
    if (!f) throw new Error(`${n.name} (${t}): taklit yok`);
    return [await f(items, ctxTaban)];
  }

  async function calistir(x, items) {
    if (iz.adimlar.length >= enCokAdim) throw new Error(`adım sınırı ${enCokAdim} aşıldı (tavansız döngü?)`);
    const n = ad.get(x);
    iz.adimlar.push(x);
    iz.cagri[x] = (iz.cagri[x] || 0) + 1;
    const cikis = await isle(n, items);
    const dolu = cikis.find((d) => d && d.length) || [];
    (runData[x] ||= []).push(dolu);
    son = dolu.length ? dolu : son;
    const dallar = wf.connections[x]?.main || [];
    for (let i = 0; i < dallar.length; i++) {
      if (!cikis[i] || !cikis[i].length) continue;
      for (const h of dallar[i] || []) await calistir(h.node, cikis[i]);
    }
  }

  await calistir(bas, girdi);
  return { son, runData, iz };
}
