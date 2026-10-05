// n8n İşletme Teşhisi akışı · model (6 Eki 2026 · fiş 20261006-0052):
//   1. ortak ücretsiz Gemini kullanımı 0 (kimlik · googlePalmApi · generativelanguage adresi) — kırmızı örnek:
//      aynı ölçüm b8e792eb (son Gemini sürümü) üzerinde 3 düğüm bulur;
//   2. Kapı'nın Anthropic gövdesi rol tablosuyla birebir: rolIstegi('teshis') (supabase/functions/claude-proxy/model-rol.js);
//   3. üç HTTP düğümü Anthropic Messages'a gider, kimlik bilgisi YER TUTUCU (sır yok);
//   4. yanıt → ortak biçim → Doğrula zinciri Anthropic yanıtıyla geçer, düşünce bloğu ileri taşınmaz;
//   5. K47 yeniden denemesi ve Hata düğümü yeni düğüm adlarıyla çalışır (529 overloaded = model_yogun).
// Kaynak izi: AA "use the right model for the right task" (01M080C5Z3J4NWG1WJXBY29WEM ASR:295).

import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { ifadeCoz } from './n8n-taklit.mjs';

const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DOSYA = 'n8n-workflows/isletme-tanisi.json';
const AKIS = JSON.parse(fs.readFileSync(path.join(KOK, DOSYA), 'utf8'));
const M = await import(pathToFileURL(path.join(KOK, 'supabase', 'functions', 'claude-proxy', 'model-rol.js')).href);
const K = JSON.parse(fs.readFileSync(path.join(KOK, 'test', 'kontroller-kulliyat.json'), 'utf8'));
// Son Gemini sürümü (main, 5 Eki 19:29). Sığ klonda yoksa git kırmızı örneği atlanır, mutasyon örneği yine koşar.
const ESKI_MAIN = 'b8e792eb';
const eskiAkis = (() => {
  const r = spawnSync('git', ['show', `${ESKI_MAIN}:${DOSYA}`], { cwd: KOK, encoding: 'utf8', maxBuffer: 64 << 20 });
  return r.status === 0 ? JSON.parse(r.stdout) : null;
})();

const KAPI = 'Kapı: anahtar + alan + günlük sayaç';
const HTTP = ['Claude: teşhis', 'Claude yedek: teşhis (effort low)', 'Claude yedek: 2. deneme (red gerekçeli)'];
const dugum = (akis, ad) => {
  const n = akis.nodes.find((x) => x.name === ad);
  assert.ok(n, `düğüm yok: ${ad}`);
  return n;
};
function kos(js, ctx) {
  const f = vm.runInNewContext('(function ($json, $, $getWorkflowStaticData, Date) {\n' + js + '\n})');
  return JSON.parse(JSON.stringify(f(ctx.$json, ctx.$, ctx.$getWorkflowStaticData, ctx.Date || Date)));
}
function kapiKos(akis = AKIS, body = { isletme: 'Pusula Klima', sehir: 'İzmir', ip_hash: 'h1' }) {
  const S = {};
  return kos(dugum(akis, KAPI).parameters.jsCode, {
    $json: { headers: { 'x-recla-secret': 'sinama' }, body }, $getWorkflowStaticData: () => S,
  })[0].json;
}

// Ortak ücretsiz Gemini'ye giden düğümler (yapışkan not çağrı yapamaz → bakılmaz).
function geminiDugumleri(akis) {
  return akis.nodes.filter((n) => !n.type.endsWith('.stickyNote')).filter((n) => {
    const s = JSON.stringify({ p: n.parameters, c: n.credentials });
    return /googlePalmApi|generativelanguage\.googleapis\.com|Recla Gemini Free/i.test(s);
  }).map((n) => n.name);
}

// ── 1 · Gemini kullanımı 0 ─────────────────────────────────────────────────────────────────────────
test('ortak ücretsiz Gemini: düğüm 0 · kimlik 0 · generativelanguage adresi 0', () => {
  assert.deepEqual(geminiDugumleri(AKIS), []);
  assert.ok(!JSON.stringify(AKIS).includes('pPc5a4xX7gXDlL4T'), 'eski Gemini kimlik bilgisi kimliği dosyada');
});
test('kırmızı: aynı ölçüm son Gemini sürümünde (b8e792eb) 3 düğüm bulur', { skip: eskiAkis ? false : 'sığ klon: b8e792eb yok' }, () => {
  assert.deepEqual(geminiDugumleri(eskiAkis), ['Gemini: teşhis', 'Gemini yedek: teşhis (3.5-flash-lite)', 'Gemini yedek: 2. deneme (red gerekçeli)']);
});
test('kırmızı: bir düğüm Gemini kimliğine geri dönerse ölçüm yakalar (mutasyon)', () => {
  const m = structuredClone(AKIS);
  dugum(m, HTTP[1]).credentials = { googlePalmApi: { id: 'x', name: 'Recla Gemini Free (AI Studio)' } };
  assert.deepEqual(geminiDugumleri(m), [HTTP[1]]);
});

// ── 2 · Kapı gövdesi = rol tablosu ─────────────────────────────────────────────────────────────────
test('Kapı gövdesi rolIstegi("teshis") ile birebir: model · max_tokens · effort · thinking gönderilmez', () => {
  const k = kapiKos();
  assert.equal(k.ok, true);
  const rol = M.rolIstegi('teshis', { maxTokens: k.govde.max_tokens });
  assert.equal(k.govde.model, M.rolModeli('teshis'));
  assert.equal(k.govde.model, 'claude-opus-5-5');
  assert.equal(k.govde.max_tokens, rol.max_tokens, 'max_tokens rolün en az düşünce payının altında');
  assert.equal(k.govde.output_config.effort, rol.output_config.effort);
  assert.equal('thinking' in k.govde, 'thinking' in rol, 'Opus 5.5 düşünme parametresi');
  assert.equal(k.model, k.govde.model);
  assert.equal(k.yedek_model, M.rolModeli('teshis'), 'yedek de teşhis rolünün modeli');
  assert.equal(k.yedek_effort, 'low');
});
test('Kapı gövdesi: sistem istemi önbellekli · şema birebir json_schema · kullanıcı metni girdiyle', () => {
  const k = kapiKos();
  assert.equal(k.govde.system.length, 1);
  assert.deepEqual(k.govde.system[0].cache_control, { type: 'ephemeral' });
  assert.match(k.govde.system[0].text, /^Sen Recla'nın teşhis robotusun\./);
  assert.equal(k.govde.output_config.format.type, 'json_schema');
  const sema = dugum(AKIS, KAPI).parameters.jsCode.match(/^const SEMA = (.*);$/m)[1];
  assert.deepEqual(k.govde.output_config.format.schema, JSON.parse(sema), 'şema tür eklemesiz, kaynakla aynı');
  assert.equal(k.govde.messages.length, 1);
  assert.equal(k.govde.messages[0].role, 'user');
  assert.match(k.govde.messages[0].content[0].text, /<isletme>Pusula Klima<\/isletme>\n<sehir>İzmir<\/sehir>\n<site>yok<\/site>/);
  for (const g of ['generationConfig', 'systemInstruction', 'contents']) assert.ok(!(g in k.govde), `Gemini alanı kaldı: ${g}`);
});
test('kırmızı: rol tablosundan sapan Kapı (Sonnet · effort medium · 8192 jeton) yakalanır', () => {
  for (const [eski, yeni] of [['const MODEL = "claude-opus-5-5";', 'const MODEL = "claude-sonnet-5";'],
    ['const EFFORT = "high";', 'const EFFORT = "medium";'], ['const MAX_TOKENS = 16000;', 'const MAX_TOKENS = 8192;']]) {
    const m = structuredClone(AKIS);
    const n = dugum(m, KAPI);
    assert.ok(n.parameters.jsCode.includes(eski), `mutasyon kurulamadı: ${eski}`);
    n.parameters.jsCode = n.parameters.jsCode.replace(eski, yeni);
    const k = kapiKos(m);
    const rol = M.rolIstegi('teshis', { maxTokens: k.govde.max_tokens });
    const tutar = k.govde.model === M.rolModeli('teshis') && k.govde.max_tokens === rol.max_tokens
      && k.govde.output_config.effort === rol.output_config.effort;
    assert.equal(tutar, false, `mutasyon geçti: ${yeni}`);
  }
});
test('Kapı ret yolları değişmedi: anahtarsız 401 · eksik alan 400', () => {
  const S = {};
  const js = dugum(AKIS, KAPI).parameters.jsCode;
  const r1 = kos(js, { $json: { headers: {}, body: { isletme: 'Ab', sehir: 'Cd' } }, $getWorkflowStaticData: () => S })[0].json;
  assert.deepEqual(r1, { ok: false, reason: 'unauthorized', code: 401 });
  const r2 = kos(js, { $json: { headers: { 'x-recla-secret': 's' }, body: { isletme: 'A', sehir: 'Cd' } }, $getWorkflowStaticData: () => S })[0].json;
  assert.deepEqual(r2, { ok: false, reason: 'validation', code: 400 });
});

// ── 3 · HTTP düğümleri ─────────────────────────────────────────────────────────────────────────────
test('üç HTTP düğümü: api.anthropic.com/v1/messages · anthropicApi · anthropic-version · kimlik YER TUTUCU', () => {
  for (const ad of HTTP) {
    const n = dugum(AKIS, ad);
    assert.equal(n.parameters.url, 'https://api.anthropic.com/v1/messages', ad);
    assert.equal(n.parameters.authentication, 'predefinedCredentialType', ad);
    assert.equal(n.parameters.nodeCredentialType, 'anthropicApi', ad);
    assert.deepEqual(Object.keys(n.credentials), ['anthropicApi'], ad);
    assert.match(n.credentials.anthropicApi.id, /^recla-/, `${ad}: canlı kimlik değil yer tutucu (n8n_araci uyarır)`);
    const b = Object.fromEntries(n.parameters.headerParameters.parameters.map((h) => [h.name, h.value]));
    assert.equal(b['anthropic-version'], '2023-06-01', ad);
    assert.ok(!/x-api-key|sk-ant/i.test(JSON.stringify(n)), `${ad}: sır/anahtar başlığı dosyada`);
  }
});
test('HTTP gövdeleri: ana = Kapı gövdesi · yedek = aynı model, effort low, gerisi aynı', () => {
  const k = kapiKos();
  const $ = () => ({ first: () => ({ json: k }) });
  const ana = JSON.parse(ifadeCoz(dugum(AKIS, HTTP[0]).parameters.jsonBody, { $json: k, $ }, HTTP[0]));
  assert.deepEqual(ana, k.govde);
  const yedek = JSON.parse(ifadeCoz(dugum(AKIS, HTTP[1]).parameters.jsonBody, { $json: { error: {} }, $ }, HTTP[1]));
  assert.equal(yedek.model, M.rolModeli('teshis'));
  assert.equal(yedek.output_config.effort, 'low');
  assert.deepEqual(yedek.output_config.format, k.govde.output_config.format);
  assert.deepEqual({ ...yedek, output_config: null }, { ...k.govde, output_config: null });
});

// ── 4 · yanıt zinciri ──────────────────────────────────────────────────────────────────────────────
function anthropicYaniti(m) {
  return {
    model: 'claude-opus-5-5', stop_reason: 'end_turn', stop_details: null,
    content: [{ type: 'thinking', thinking: 'GİZLİ DÜŞÜNCE', signature: 'x' }, { type: 'text', text: JSON.stringify(m) }],
    usage: { input_tokens: 120, output_tokens: 900, cache_read_input_tokens: 5041, cache_creation_input_tokens: 0 },
  };
}
test('yanıt → ortak biçim → Doğrula: Anthropic yanıtı geçer, düşünce bloğu ileri gitmez, ölçüm alanları dolu', () => {
  const k = { ...kapiKos(), isletme: K.teshis.girdi.isletme, sehir: K.teshis.girdi.sehir, t0: 0 };
  const $ = () => ({ first: () => ({ json: k }) });
  const ortak = kos(dugum(AKIS, 'Claude yanıtı → ortak biçim').parameters.jsCode, { $json: anthropicYaniti(K.teshis.temiz), $ })[0].json;
  assert.ok(!JSON.stringify(ortak).includes('GİZLİ DÜŞÜNCE'), 'düşünce bloğu ileri taşındı');
  assert.deepEqual(ortak.content.map((b) => b.type), ['text']);
  const r = kos(dugum(AKIS, 'Doğrula + teşhisi kur').parameters.jsCode, { $json: ortak, $ })[0].json;
  assert.equal(r.ok, true, JSON.stringify(r).slice(0, 300));
  assert.equal(r.olcum.model, 'claude-opus-5-5');
  assert.equal(r.olcum.onbellek_okuma, 5041);
});
test('yanıt → ortak biçim: refusal stop_reason korunur (Doğrula reddeder)', () => {
  const k = kapiKos();
  const $ = () => ({ first: () => ({ json: k }) });
  const y = { ...anthropicYaniti({}), stop_reason: 'refusal', content: [] };
  const ortak = kos(dugum(AKIS, 'Claude yanıtı → ortak biçim').parameters.jsCode, { $json: y, $ })[0].json;
  const r = kos(dugum(AKIS, 'Doğrula + teşhisi kur').parameters.jsCode, { $json: ortak, $ })[0].json;
  assert.equal(r.reason, 'refusal');
});
test('kırmızı: eski Gemini yanıt düğümü Anthropic yanıtını boş sayar (karşı örnek)', { skip: eskiAkis ? false : 'sığ klon' }, () => {
  const k = kapiKos();
  const $ = () => ({ first: () => ({ json: k }) });
  const ortak = kos(dugum(eskiAkis, 'Gemini yanıtı → ortak biçim').parameters.jsCode, { $json: anthropicYaniti(K.teshis.temiz), $ })[0].json;
  assert.equal(ortak.stop_reason, 'bos');
});

// ── 5 · K47 + Hata ─────────────────────────────────────────────────────────────────────────────────
function k47(yedekKostu, ikinciKostu, red) {
  const k = { ...kapiKos(), t0: Date.now() };
  const $ = (ad) => {
    if (ad === KAPI) return { first: () => ({ json: k }) };
    if (ad === HTTP[1]) return { isExecuted: yedekKostu };
    if (ad === HTTP[2]) return { isExecuted: ikinciKostu };
    throw new Error(`bilinmeyen düğüm başvurusu: ${ad}`);
  };
  return { k, r: kos(dugum(AKIS, 'Karar: lite yeniden deneme (K47)').parameters.jsCode, { $json: red, $ })[0].json };
}
test('K47: yedek reddi → tek yeniden deneme, Anthropic gövdesi (aynı sistem · şema, gerekçe eklenir, effort low)', () => {
  const { k, r } = k47(true, false, { ok: false, reason: 'dogrulama', ayrinti: 'teklif.dayanaksiz_kanit.sonuc' });
  assert.equal(r.yeniden, true);
  assert.equal(r.govde.model, M.rolModeli('teshis'));
  assert.equal(r.govde.output_config.effort, 'low');
  assert.deepEqual(r.govde.system, k.govde.system);
  assert.deepEqual(r.govde.output_config.format, k.govde.output_config.format);
  assert.equal(r.govde.messages[0].content.length, 2);
  assert.deepEqual(r.govde.messages[0].content[0], k.govde.messages[0].content[0]);
  assert.match(r.govde.messages[0].content[1].text, /SUNUCU DOĞRULAMASI.*"sonuc" alanında/);
  const ikinci = JSON.parse(ifadeCoz(dugum(AKIS, HTTP[2]).parameters.jsonBody, { $json: r }, HTTP[2]));
  assert.deepEqual(ikinci, r.govde);
});
test('K47: ana model reddi · ikinci red · refusal → yeniden deneme yok', () => {
  assert.equal(k47(false, false, { reason: 'dogrulama' }).r.yeniden_yok, 'ana_model_reddi');
  assert.equal(k47(true, true, { reason: 'dogrulama' }).r.yeniden_yok, 'ikinci_red');
  assert.equal(k47(true, false, { reason: 'refusal' }).r.yeniden_yok, 'refusal');
});
test('Hata: Anthropic 529 overloaded ana + yedekte → model_yogun · 2. deneme koştuysa dogrulama', () => {
  const js = dugum(AKIS, 'Hata: yalnız sunucu logu').parameters.jsCode;
  const hata529 = { message: '529 - {"type":"error","error":{"type":"overloaded_error","message":"Overloaded"}}' };
  const $ = (ikinci) => (ad) => {
    if (ad === HTTP[2]) return { isExecuted: ikinci };
    if (ad === HTTP[0]) return { first: () => ({ json: { error: hata529 } }) };
    throw new Error(`bilinmeyen düğüm başvurusu: ${ad}`);
  };
  const sessiz = console.error; console.error = () => {};
  try {
    assert.equal(kos(js, { $json: { error: hata529 }, $: $(false) })[0].json.reason, 'model_yogun');
    // Gövdesiz 529 (yalnız kod): 'overloaded' kelimesi yok, kod tanınmalı
    const kod529 = { message: 'Request failed with status code 529' };
    const $k = (ad) => (ad === HTTP[2] ? { isExecuted: false } : { first: () => ({ json: { error: kod529 } }) });
    assert.equal(kos(js, { $json: { error: kod529 }, $: $k })[0].json.reason, 'model_yogun');
    assert.equal(kos(js, { $json: { error: hata529 }, $: $(true) })[0].json.reason, 'dogrulama');
    assert.equal(kos(js, { $json: { error: { message: '400 invalid_request_error' } }, $: $(false) })[0].json.reason, 'upstream');
  } finally { console.error = sessiz; }
});
test('bağlantılar: 16 düğüm, yeni adlar, eski Gemini adı bağlantılarda 0', () => {
  assert.equal(AKIS.nodes.length, 16);
  const s = JSON.stringify(AKIS.connections);
  assert.ok(!/Gemini/.test(s));
  for (const ad of [...HTTP, 'Claude yanıtı → ortak biçim']) assert.ok(s.includes(`"${ad}"`), `bağlantıda yok: ${ad}`);
});
