// 30 Kas 2026: canlı akış KMYp83'te bu düğümler yok; canlıya taşınınca geri gelir — recla-bilinc#843
// (eski Claude/Opus teşhis · effort low yedek · Bütçe iadesi · Kill switch · events: teşhis koşusu). Bu dosya `node --test test/*.test.mjs`
// tarafından koşulmaz (alt klasör); geri getirirken test/ altına taşı ve KOK yolunu '..' yap.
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
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { ifadeCoz } from '../n8n-taklit.mjs';

const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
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
const WEBHOOK = 'Webhook POST /isletme-tanisi';
const KS = 'Kill switch: teşhis açık mı?';
const LOG = 'events: teşhis koşusu';
// Code düğümünün JS'i vm bağlamı yerine Function ile derlenir: tam yığında (paralel test süreçleri) vm bağlamı açmak Node 24'te
// süreci seyrek SIGSEGV ile düşürüyordu (yük altında vm'li 16/2.640 koşu çöktü · vm'siz 0/1.280; ölçüm plan-anlik/20261012-OYNAK-TEST/SONUC.md).
// Düğüm kodu yalnız parametrelerini kullanır; ortak alan ($json, $, …) parametre olarak verilir, sonuç JSON ile kopyalanır (aşağıda).
function kos(js, ctx) {
  const f = new Function('return (function ($json, $, $getWorkflowStaticData, $execution, Date) {\n' + js + '\n})')();
  const statik = ctx.$getWorkflowStaticData || (() => ({}));
  return JSON.parse(JSON.stringify(f(ctx.$json, ctx.$, statik, ctx.$execution || { id: 'e1' }, ctx.Date || Date)));
}
// Kapı: girdisi Kill switch düğümünün çıktısı ($json.acik), webhook öğesi $('Webhook …') ile okunur.
function kapiCalistir(js, { S = {}, acik = true, ks, headers = { 'x-recla-secret': 'sinama' },
  body = { isletme: 'Pusula Klima', sehir: 'İzmir', ip_hash: 'h1' }, exec = 'e1' } = {}) {
  const $ = (ad) => {
    if (ad === WEBHOOK) return { first: () => ({ json: { headers, body } }) };
    throw new Error(`bilinmeyen düğüm başvurusu: ${ad}`);
  };
  return kos(js, { $json: ks ?? { acik }, $, $getWorkflowStaticData: () => S, $execution: { id: exec } })[0].json;
}
function kapiKos(akis = AKIS, body) {
  return kapiCalistir(dugum(akis, KAPI).parameters.jsCode, body ? { body } : {});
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
  const r1 = kapiCalistir(js, { S, headers: {}, body: { isletme: 'Ab', sehir: 'Cd' } });
  assert.deepEqual(r1, { ok: false, reason: 'unauthorized', code: 401 });
  const r2 = kapiCalistir(js, { S, headers: { 'x-recla-secret': 's' }, body: { isletme: 'A', sehir: 'Cd' } });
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
  const k = kapiKos();
  const $ = (ikinci) => (ad) => {
    if (ad === KAPI) return { first: () => ({ json: k }) };
    if (ad === HTTP[1]) return { isExecuted: true };
    if (ad === HTTP[2]) return { isExecuted: ikinci };
    if (ad === HTTP[0]) return { first: () => ({ json: { error: hata529 } }) };
    throw new Error(`bilinmeyen düğüm başvurusu: ${ad}`);
  };
  const sessiz = console.error; console.error = () => {};
  try {
    assert.equal(kos(js, { $json: { error: hata529 }, $: $(false) })[0].json.reason, 'model_yogun');
    // Gövdesiz 529 (yalnız kod): 'overloaded' kelimesi yok, kod tanınmalı
    const kod529 = { message: 'Request failed with status code 529' };
    const $k = (ad) => (ad === KAPI ? { first: () => ({ json: k }) } : ad === HTTP[1] || ad === HTTP[2] ? { isExecuted: ad === HTTP[1] }
      : { first: () => ({ json: { error: kod529 } }) });
    assert.equal(kos(js, { $json: { error: kod529 }, $: $k })[0].json.reason, 'model_yogun');
    assert.equal(kos(js, { $json: { error: hata529 }, $: $(true) })[0].json.reason, 'dogrulama');
    assert.equal(kos(js, { $json: { error: { message: '400 invalid_request_error' } }, $: $(false) })[0].json.reason, 'upstream');
  } finally { console.error = sessiz; }
});
test('bağlantılar: 19 düğüm (16 + bütçe iadesi + kill switch + koşu kaydı), yeni adlar, eski Gemini adı bağlantılarda 0', () => {
  assert.equal(AKIS.nodes.length, 19);
  const s = JSON.stringify(AKIS.connections);
  assert.ok(!/Gemini/.test(s));
  for (const ad of [...HTTP, 'Claude yanıtı → ortak biçim']) assert.ok(s.includes(`"${ad}"`), `bağlantıda yok: ${ad}`);
});

// ── 6 · günlük $ tavanı (PR #147 ek tur · denetçi ◐ gider) ─────────────────────────────────────────
// Kapı model çağrısından ÖNCE isteğin en kötü maliyetini (3 çağrı) bugünkü harcamaya ekler; aşarsa 429 rate_butce,
// model çağrısı 0. Başarılı çağrı gerçek maliyetle, koşmayan çağrı payı istek bitişinde iade edilir.
const IADE = 'Bütçe: kullanılmayan payı iade et';
const kapiJs = () => dugum(AKIS, KAPI).parameters.jsCode;
const sabit = (js, ad) => Number(js.match(new RegExp(`^const ${ad} = ([0-9.]+);`, 'm'))[1]);
// acik: true/false ya da Kill switch düğümünün ham çıktısı (nesne: { acik } · { error } · {}).
function kapiS(S, js = kapiJs(), ip = 'h1', acik = true) {
  const ks = (acik && typeof acik === 'object') ? acik : { acik };
  return kapiCalistir(js, { S, ks, body: { isletme: 'Pusula Klima', sehir: 'İzmir', ip_hash: ip }, exec: `x-${ip}` });
}
// Bir isteği uçtan uca taklit eder (HTTP çağrısı = sayaç). sonuc: 'ok' (ana başarılı) | 'hata' (ana + yedek hata).
function istek(S, sonuc, js = kapiJs(), ip = 'h1', acik = true) {
  const k = kapiS(S, js, ip, acik);
  const ex = { id: `x-${ip}` };
  const geciyor = ifadeCoz(dugum(AKIS, 'Geçerli mi?').parameters.conditions.boolean[0].value1, { $json: k }, 'Geçerli mi?');
  if (!geciyor) return { k, cagri: 0 };
  const $ = (yedek) => (ad) => {
    if (ad === KAPI) return { first: () => ({ json: k }) };
    if (ad === HTTP[1]) return { isExecuted: yedek };
    if (ad === HTTP[2]) return { isExecuted: false };
    if (ad === HTTP[0]) return { first: () => ({ json: { error: { message: 'timeout' } } }) };
    throw new Error(`bilinmeyen düğüm başvurusu: ${ad}`);
  };
  const st = () => S;
  if (sonuc === 'ok') {
    const ortak = kos(dugum(AKIS, 'Claude yanıtı → ortak biçim').parameters.jsCode, { $json: anthropicYaniti(K.teshis.temiz), $: $(false), $getWorkflowStaticData: st, $execution: ex })[0].json;
    const girdi = { ok: true, teshis: { t: 1 }, olcum: { model: ortak.model } };
    const cikis = kos(dugum(AKIS, IADE).parameters.jsCode, { $json: girdi, $: $(false), $getWorkflowStaticData: st, $execution: ex })[0].json;
    const { kosu, ...kalan } = cikis;
    assert.deepEqual(kalan, girdi, 'iade düğümü yanıt alanlarını değiştirmez');
    return { k, cagri: 1, kosu, cikis };
  }
  const sessiz = console.error; console.error = () => {};
  let cikis;
  try { cikis = kos(dugum(AKIS, 'Hata: yalnız sunucu logu').parameters.jsCode, { $json: { error: { message: 'timeout' } }, $: $(true), $getWorkflowStaticData: st, $execution: ex })[0].json; }
  finally { console.error = sessiz; }
  return { k, cagri: 2, kosu: cikis.kosu, cikis };
}
const usd = (u) => (u.input_tokens * 4 + u.cache_creation_input_tokens * 5 + u.cache_read_input_tokens * 0.20 + u.output_tokens * 20) / 1e6;

test('bütçe: Kapı tarifesi model-rol.js FIYAT_TARIFE["claude-opus-5-5"] ile aynı · tavan yer tutucu sayı', () => {
  const k = kapiKos();
  assert.deepEqual(k.tarife, { ...M.FIYAT_TARIFE['claude-opus-5-5'] });
  assert.ok(sabit(kapiJs(), 'GUNLUK_USD_TAVAN') > 0);
  assert.match(kapiJs(), /YER TUTUCU/);
});
test('bütçe: çağrı tavanı girdi (önbellek yazma fiyatıyla, bayt üst sınırı) + 16000 çıktıyı kapsar', () => {
  const k = kapiKos();
  const sistemJeton = 5041; // 22 Eyl ölçümü (Kapı yorumu); bayt üst sınırı bundan büyük olmalı
  const olcumle = usd({ input_tokens: 0, cache_creation_input_tokens: sistemJeton + 300, cache_read_input_tokens: 0, output_tokens: 16000 });
  assert.ok(k.cagri_en_kotu_usd >= olcumle, `${k.cagri_en_kotu_usd} < ${olcumle}`);
  assert.ok(k.cagri_en_kotu_usd < 0.5, 'tavan makul (çağrı başı < 0,5 $)');
  // K47 notu tavanın varsaydığı 2000 baytı aşmaz (en uzun bilinen gerekçe)
  const { r } = k47(true, false, { ok: false, reason: 'dogrulama', ayrinti: 'teklif.dayanaksiz_kanit.farklilastirici' });
  assert.ok(Buffer.byteLength(r.govde.messages[0].content[1].text) <= 2000);
});
test('bütçe: tavan dolunca model çağrısı 0 · 429 rate_butce · sayaç ve IP hakkı yenmez', () => {
  const S = {};
  const k0 = kapiKos();
  const tavan = sabit(kapiJs(), 'GUNLUK_USD_TAVAN');
  S.butce = { gun: k0.butce_gun, usd: tavan - k0.cagri_en_kotu_usd * 3 + 0.00001 };
  const { k, cagri } = istek(S, 'ok');
  assert.deepEqual(k, { ok: false, reason: 'rate_butce', code: 429 });
  assert.equal(cagri, 0, 'tavan aşımında model çağrısı');
  assert.equal(S.toplam || 0, 0, 'reddedilen istek günlük sayacı yedi');
  assert.equal(Object.keys(S.ip || {}).length, 0, 'reddedilen istek IP hakkı yedi');
  // reddedildi düğümüne gider, Claude'a değil
  assert.deepEqual(AKIS.connections['Geçerli mi?'].main[1].map((h) => h.node), ['Respond: reddedildi']);
  assert.equal(ifadeCoz(dugum(AKIS, 'Respond: reddedildi').parameters.options.responseCode, { $json: k }, 'kod'), 429);
});
test('bütçe: başarılı istek gerçek maliyetle kalır · başarısız çağrı en kötü değerle · gün değişince sıfır', () => {
  const S = {};
  const { k } = istek(S, 'ok');
  const gercek = usd(anthropicYaniti({}).usage);
  assert.ok(Math.abs(S.butce.usd - gercek) < 0.00002, `başarılı tek çağrı sonrası ${S.butce.usd} ≠ gerçek ${gercek}`);
  istek(S, 'hata', kapiJs(), 'h2');
  assert.ok(Math.abs(S.butce.usd - (gercek + 2 * k.cagri_en_kotu_usd)) < 0.00003, `iki başarısız çağrı en kötü değerle: ${S.butce.usd}`);
  S.butce.gun = '2000-01-01';
  istek(S, 'ok', kapiJs(), 'h3');
  assert.ok(Math.abs(S.butce.usd - gercek) < 0.00002, 'yeni gün 0\'dan başladı');
});
test('bütçe: tavan 5 $ ile ardışık başarılı istekler · tavana yaklaşınca model çağrılmadan durur (en kötü pay sığmaz)', () => {
  const S = {};
  const tavan = sabit(kapiJs(), 'GUNLUK_USD_TAVAN');
  let gecen = 0, cagri = 0;
  for (let i = 0; i < 50; i++) {
    const r = istek(S, 'hata', kapiJs(), `ip-${i}`);
    cagri += r.cagri;
    if (r.k.ok) gecen++;
    assert.ok(S.butce.usd <= tavan + 1e-9, `harcama tavanı aştı: ${S.butce.usd}`);
  }
  assert.ok(gecen < 50 && gecen > 0, `tavan hiç devreye girmedi ya da hiç geçirmedi (${gecen})`);
});
test('kırmızı: Kapı bütçe satırı çıkarılırsa tavan aşımında model çağrılır (mutasyon)', () => {
  const js = kapiJs();
  const satir = "  if (!(S.butce.usd + ISTEK_EN_KOTU_USD <= GUNLUK_USD_TAVAN)) return red('rate_butce', 429);\n";
  assert.ok(js.includes(satir));
  const S = { butce: { gun: kapiKos().butce_gun, usd: 999 } };
  const { cagri } = istek(S, 'ok', js.replace(satir, ''));
  assert.equal(cagri, 1, 'mutasyon kurulamadı');
});
test('bağlantı: Teşhis geçerli mi? → bütçe iadesi → Respond OK (yanıt gövdesi aynı)', () => {
  assert.deepEqual(AKIS.connections['Teşhis geçerli mi?'].main[0].map((h) => h.node), [IADE]);
  assert.deepEqual(AKIS.connections[IADE].main[0].map((h) => h.node), ['Respond OK', LOG]);
});

// ── 7 · KILL SWITCH (a0GjG6td:5428-5432 · göç 0100) ────────────────────────────────────────────────
test('kill switch düğümü: Webhook → Kill switch → Kapı · teshis_acik_mi() · hata verirse akış sürer (Kapı kapalı sayar) · kimlik yer tutucu', () => {
  assert.deepEqual(AKIS.connections[WEBHOOK].main[0].map((h) => h.node), [KS]);
  assert.deepEqual(AKIS.connections[KS].main[0].map((h) => h.node), [KAPI]);
  const n = dugum(AKIS, KS);
  assert.equal(n.type, 'n8n-nodes-base.postgres');
  assert.match(n.parameters.query, /select teshis_acik_mi\(\) as acik;/);
  assert.equal(n.onError, 'continueRegularOutput');
  assert.equal(n.alwaysOutputData, true);
  assert.match(n.credentials.postgres.id, /^recla-/);
  const goc = fs.readFileSync(path.join(KOK, 'supabase', 'migrations', '0100_teshis_kill_switch.sql'), 'utf8');
  assert.match(goc, /create or replace function teshis_acik_mi\(\)/);
  assert.match(goc, /coalesce\(\(select value = 'true'::jsonb from platform_flags where key = 'teshis_enabled'\), false\)/, 'fail-closed okuma');
});
test('kırmızı: kill switch KAPALI → 503 kapali · model çağrısı 0 · sayaç, IP ve bütçe yenmez', () => {
  for (const ks of [{ acik: false }, { error: { message: 'connect ECONNREFUSED' } }, {}, { acik: 'true' }]) {
    const S = {};
    const { k, cagri } = istek(S, 'ok', kapiJs(), 'h1', ks);
    assert.deepEqual(k, { ok: false, reason: 'kapali', code: 503 }, JSON.stringify(ks));
    assert.equal(ifadeCoz(dugum(AKIS, 'Geçerli mi?').parameters.conditions.boolean[0].value1, { $json: k }, 'Geçerli mi?'), false, 'Claude dalına gitmez');
    assert.equal(S.toplam || 0, 0); assert.equal(Object.keys(S.ip || {}).length, 0); assert.ok(!S.butce, 'bütçe ayrıldı');
    assert.equal(cagri, 0);
  }
});
test('kill switch AÇIK → istek model çağrısına gider (yeşil karşı örnek)', () => {
  const S = {};
  const { k, cagri } = istek(S, 'ok');
  assert.equal(k.ok, true); assert.equal(cagri, 1);
});
test('kırmızı: Kapı kill switch satırı çıkarılırsa kapalı anahtarla model çağrılır (mutasyon)', () => {
  const satir = "  if (acik !== true) return red('kapali', 503);\n";
  assert.ok(kapiJs().includes(satir));
  const k = kapiCalistir(kapiJs().replace(satir, ''), { acik: false });
  assert.equal(k.ok, true, 'mutasyon kurulamadı');
});
test('0100 sınaması tam yığına bağlı: calistir.sh adımı koşar ve kodu YEŞİL kapısında (0099 adımıyla birlikte)', () => {
  // 6 Eki rebase: iki PR aynı satıra adım ekledi; çözümde bir tarafın düşmesi bu testte (0100) ya da
  // kullanim-riza-goc.test.mjs'te (0099) kırmızı verir.
  const CALISTIR = fs.readFileSync(path.join(KOK, 'supabase', 'tests', 'calistir.sh'), 'utf8');
  assert.match(CALISTIR, /python3 "\$BURASI\/teshis_kill_switch_sinama\.py" "\$DB"/);
  assert.match(CALISTIR, /^tk_kod=\$\{PIPESTATUS\[0\]\}$/m);
  const yesil = CALISTIR.split('\n').find((l) => /^if \[ "\$hata_sayisi" -eq 0 \]/.test(l));
  assert.ok(yesil, 'YEŞİL kapısı satırı yok');
  assert.match(yesil, /\[ "\$tk_kod" -eq 0 \]/);
  assert.match(yesil, /\[ "\$rz_kod" -eq 0 \]/);
});

// ── 8 · KOŞU KAYDI (lX9YlG3M:394-395 cost per run · göç 0100 teshis_kosu_kaydet) ───────────────────
// 0100 teshis_kosu_kaydet İZİN LİSTESİ'nin JS karşılığı (SQL sınaması aynı kuralı 28/28 koşar): yalnız bu anahtarlar,
// sabit türlerde; serbest metin alanı yok. Göç metninden okunur → iki taraf ayrışırsa test kırmızı.
const GOC_0100 = fs.readFileSync(path.join(KOK, 'supabase', 'migrations', '0100_teshis_kill_switch.sql'), 'utf8');
const gocListe = (ad) => GOC_0100.match(new RegExp(`${ad}\\s+constant text\\[\\] := array\\[([^\\]]*)\\]`))[1].match(/'([^']+)'/g).map((x) => x.slice(1, -1));
const IZIN = gocListe('v_izin'), JETON = gocListe('v_jeton'), NEDEN = gocListe('v_neden'), MODEL = gocListe('v_model');
const TAVAN = { usd: 2, sure_ms: 120000, jeton: 100000 }; // göç 0100 üst sınırları (test aşağıda göç metniyle eşler)
const tam = (v) => Number.isInteger(v) && v >= 0;
function kosuGecerli(k) {
  if (!k || typeof k !== 'object' || Array.isArray(k)) return false;
  if (Object.keys(k).some((a) => !IZIN.includes(a))) return false;
  if (!['ok', 'hata'].includes(k.sonuc) || !tam(k.cagri) || k.cagri < 1 || k.cagri > 3) return false;
  if ('basarili' in k && (!tam(k.basarili) || k.basarili > k.cagri)) return false;
  if (typeof k.usd !== 'number' || k.usd < 0 || k.usd > TAVAN.usd) return false;
  if ('sure_ms' in k && (typeof k.sure_ms !== 'number' || k.sure_ms < 0 || k.sure_ms > TAVAN.sure_ms)) return false;
  if (!k.jeton || typeof k.jeton !== 'object' || Object.entries(k.jeton).some(([a, v]) => !JETON.includes(a) || !tam(v) || v > TAVAN.jeton)) return false;
  if ('neden' in k && k.neden !== null && !NEDEN.includes(k.neden)) return false;
  if ('model' in k && !MODEL.includes(k.model)) return false;
  if ('gun' in k && !/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(k.gun)) return false;
  return true;
}
test('koşu kaydı (başarı): 1 çağrı · gerçek maliyet · jeton toplamı · kişisel alan yok · yürütme kaydı silinir', () => {
  const S = {};
  const { kosu } = istek(S, 'ok');
  const u = anthropicYaniti({}).usage;
  assert.equal(kosu.sonuc, 'ok'); assert.equal(kosu.cagri, 1); assert.equal(kosu.basarili, 1);
  assert.ok(Math.abs(kosu.usd - usd(u)) < 0.00002, `${kosu.usd}`);
  assert.deepEqual(kosu.jeton, { girdi: u.input_tokens, onbellek_yazma: u.cache_creation_input_tokens, onbellek_okuma: u.cache_read_input_tokens, cikti: u.output_tokens });
  assert.equal(kosu.model, 'claude-opus-5-5');
  assert.ok(kosuGecerli(kosu));
  assert.equal(Object.keys(S.kosu).length, 0, 'yürütme kaydı kapanınca silinmedi');
});
test('koşu kaydı (hata): 2 çağrı · başarısız çağrılar en kötü değerle · bütçeyle aynı tutar', () => {
  const S = {};
  const { kosu, k } = istek(S, 'hata');
  assert.equal(kosu.sonuc, 'hata'); assert.equal(kosu.cagri, 2); assert.equal(kosu.basarili, 0);
  assert.ok(Math.abs(kosu.usd - 2 * k.cagri_en_kotu_usd) < 0.00002);
  assert.ok(Math.abs(kosu.usd - S.butce.usd) < 0.00002, 'koşu kaydı ile bütçe aynı tutarı saymalı');
  assert.ok(kosuGecerli(kosu));
});
test('koşu kaydı düğümü: iki uçtan (başarı + hata) yanıt düğümünden SONRA · teshis_kosu_kaydet($1::jsonb) · düşerse akış sürer', () => {
  assert.deepEqual(AKIS.connections[IADE].main[0].map((h) => h.node), ['Respond OK', LOG]);
  assert.deepEqual(AKIS.connections['Hata: yalnız sunucu logu'].main[0].map((h) => h.node), ['Respond: teşhis üretilemedi', LOG]);
  const n = dugum(AKIS, LOG);
  assert.match(n.parameters.query, /select teshis_kosu_kaydet\(\$1::jsonb\) as olay_id;/);
  assert.equal(n.onError, 'continueRegularOutput');
  const { cikis } = istek({}, 'ok');
  assert.deepEqual(JSON.parse(ifadeCoz(n.parameters.options.queryReplacement, { $json: cikis }, LOG)[0]), cikis.kosu);
});
test('yanıtlar koşu kaydını ziyaretçiye basmaz (Respond OK · Respond: teşhis üretilemedi)', () => {
  const ok = istek({}, 'ok').cikis;
  const govde = JSON.parse(ifadeCoz(dugum(AKIS, 'Respond OK').parameters.responseBody, { $json: ok }, 'Respond OK'));
  assert.ok(!('kosu' in govde) && govde.ok === true);
  const hata = istek({}, 'hata').cikis;
  const g2 = JSON.parse(ifadeCoz(dugum(AKIS, 'Respond: teşhis üretilemedi').parameters.responseBody, { $json: hata }, 'Respond hata'));
  assert.deepEqual(Object.keys(g2).sort(), ['ok', 'reason']);
});
test('kırmızı: koşu kaydı kişisel alan taşırsa doğrulama reddeder (karşı örnek)', () => {
  const { kosu } = istek({}, 'ok');
  assert.equal(kosuGecerli({ ...kosu, isletme: 'Pusula Klima' }), false);
  assert.equal(kosuGecerli({ ...kosu, cagri: 0 }), false);
  // Denetçi 2. tur sondası (kara liste 5/5 kabul etmişti) + sayı biçimli telefon
  for (const kotu of [{ jeton: { isletme: 'Pusula Kafe' } }, { neden: 'Pusula Kafe Kadıköy' }, { eposta: 'ali@ornek.com' },
    { isletme_adi: 'Pusula' }, { ISLETME: 'Pusula' }, { model: 'Pusula Kafe' }, { gun: 'Kadıköy' }, { jeton: { telefon: 5321234567 } },
    // denetçi 3. tur: sınırsız sayı ve serbest claude- adı
    { usd: 5321234567 }, { sure_ms: 5321234567 }, { jeton: { girdi: 5321234567 } }, { model: 'claude-pusula-kafe-kadikoy' }, { jeton: { yas: 42 } }])
    assert.equal(kosuGecerli({ ...kosu, ...kotu }), false, JSON.stringify(kotu));
});
test('koşu kaydı: n8n\'in ürettiği her neden kodu SQL izin listesinde (Hata düğümü kodları ⊆ v_neden)', () => {
  const hataJs = dugum(AKIS, 'Hata: yalnız sunucu logu').parameters.jsCode;
  const kodlar = [...new Set([...hataJs.matchAll(/neden = '([a-z_]+)'/g)].map((m) => m[1]))];
  assert.ok(kodlar.length >= 4, kodlar.join());
  for (const kod of kodlar) assert.ok(NEDEN.includes(kod), `SQL v_neden'de yok: ${kod}`);
  const { kosu } = istek({}, 'hata');
  assert.ok(kosuGecerli(kosu), JSON.stringify(kosu));
});

// ── 9 · sınırlar tek yerde + kaynak izi ───────────────────────────────────────────────────────────
test('sınırlar tek yerde (Kapı sabitleri) ve her biri kaynak izli · koşu başı max tokens = 3 × 16000', () => {
  const js = kapiJs();
  for (const iz of ['HGrVMaJI', 'a0GjG6td', 'lX9YlG3M', 'YV7bVCQO']) assert.ok(js.includes(iz), `kaynak izi yok: ${iz}`);
  for (const sabit of ['GUNLUK_TOPLAM', 'GUNLUK_IP', 'GUNLUK_USD_TAVAN', 'MAX_TOKENS', 'EN_COK_CAGRI', 'KOSU_EN_COK_CIKTI_JETON'])
    assert.equal((js.match(new RegExp(`^const ${sabit} = `, 'gm')) || []).length, 1, `${sabit} tek tanım değil`);
  assert.equal(kapiKos().kosu_en_cok_cikti_jeton, 48000);
  const goc = fs.readFileSync(path.join(KOK, 'supabase', 'migrations', '0100_teshis_kill_switch.sql'), 'utf8');
  for (const iz of ['a0GjG6td', 'lX9YlG3M', 'YV7bVCQO']) assert.ok(goc.includes(iz), `göçte kaynak izi yok: ${iz}`);
});

// ── 10 · K47 + koşu jeton sınırı (denetçi 2. tur N7: 2. deneme gövdesine max_tokens 32000 kaçıyordu) ──────
test('her model çağrısı aynı max_tokens (rol tablosu) · koşu sınırı = çağrı sınırı × 3 · K47 gövdesi sınırı yükseltemez', () => {
  const k = kapiKos();
  const rol = M.rolIstegi('teshis', { maxTokens: k.govde.max_tokens });
  const $ = () => ({ first: () => ({ json: k }) });
  const ana = JSON.parse(ifadeCoz(dugum(AKIS, HTTP[0]).parameters.jsonBody, { $json: k, $ }, HTTP[0]));
  const yedek = JSON.parse(ifadeCoz(dugum(AKIS, HTTP[1]).parameters.jsonBody, { $json: { error: {} }, $ }, HTTP[1]));
  const { r } = k47(true, false, { ok: false, reason: 'dogrulama', ayrinti: 'teklif.dayanaksiz_kanit.sonuc' });
  const ikinci = JSON.parse(ifadeCoz(dugum(AKIS, HTTP[2]).parameters.jsonBody, { $json: r }, HTTP[2]));
  for (const [ad, g] of [['ana', ana], ['yedek', yedek], ['2. deneme', ikinci]]) assert.equal(g.max_tokens, rol.max_tokens, `${ad} max_tokens`);
  assert.equal(k.kosu_en_cok_cikti_jeton, rol.max_tokens * 3);
  assert.equal(ana.max_tokens + yedek.max_tokens + ikinci.max_tokens, k.kosu_en_cok_cikti_jeton, 'koşu toplamı sınırı aşar');
});
test('kırmızı: K47 2. deneme gövdesine max_tokens 32000 eklenirse yakalanır (N7 mutasyonu)', () => {
  const m = structuredClone(AKIS);
  const n = dugum(m, 'Karar: lite yeniden deneme (K47)');
  const e = "  model: k.yedek_model,\n";
  assert.ok(n.parameters.jsCode.includes(e));
  n.parameters.jsCode = n.parameters.jsCode.replace(e, e + "  max_tokens: 32000,\n");
  const k = kapiKos();
  const $ = (ad) => (ad === KAPI ? { first: () => ({ json: k }) } : { isExecuted: ad === HTTP[1] ? true : false });
  const r = kos(n.parameters.jsCode, { $json: { ok: false, reason: 'dogrulama' }, $ })[0].json;
  assert.notEqual(r.govde.max_tokens, M.rolIstegi('teshis', { maxTokens: k.govde.max_tokens }).max_tokens);
});

// ── 11 · Kaynak İzi alıntıları hamla birebir (Masters varsa; CI'da atlanır) ─────────────────────────────
const OLCUM = process.env.RECLA_OLCUM_KOK || path.join(process.env.HOME || '', 'Documents', '$');
const HAM_VAR = fs.existsSync(path.join(OLCUM, 'Masters', 'ai-automation', 'Live-Captions&Screens'));
const katla = (t) => t.replace(/\s+/g, ' ').trim();
// Ders KİMLİKLE bulunur (tools/kur/ders_cozucu.py kimlik): klasör adı, modül sırası ve '(0N) ' öneki yola girmez (7 Eki 00:14 olayı:
// elle yazılmış '1. Building Your First AI System/…' yolu bekçinin '(02) …' önekiyle ENOENT verdi). Kimlik iki klasörde ya da hiç yoksa KIRMIZI.
function dersKlasoru(kimlik) {
  const r = spawnSync('python3', [path.join(KOK, 'tools', 'kur', 'ders_cozucu.py'), 'kimlik', kimlik, 'ai-automation'],
    { encoding: 'utf8', env: { ...process.env, RECLA_OLCUM_KOK: OLCUM } });
  assert.equal(r.status, 0, `ders çözülemedi: ${kimlik}: ${(r.stdout || '') + (r.stderr || '')}`);
  return r.stdout.trim();
}
function hamSatir(kimlik, dosya, a, b) {
  return katla(fs.readFileSync(path.join(dersKlasoru(kimlik), dosya), 'utf8').split('\n').slice(a - 1, b).join(' '));
}
test('Kaynak İzi: göç ve akıştaki alıntılar ham ASR satırlarında birebir (kill switch "2fa or mfa" dahil)', { skip: HAM_VAR ? false : 'Masters yok (CI)' }, () => {
  const graph = hamSatir('a0GjG6td', '02-ALTYAZI-ASR-SES.txt', 5428, 5432);   // AI Graph Engineering (30 Eyl'den beri kalkanda)
  const loops = hamSatir('lX9YlG3M', '02-ALTYAZI-ASR-SES.txt', 394, 395);     // Loops For Agentic Systems (kalkanda)
  const lead = hamSatir('YV7bVCQO', '02-ALTYAZI-ASR-SES.txt', 48, 48);        // Lead Finder · OpenAI API (Paid)
  const yorum = katla(GOC_0100.split('\n').filter((l) => l.startsWith('--')).map((l) => l.replace(/^--\s?/, '')).join(' '));
  // Tırnaklar sırayla eşlenir (kısa "evet" gibi tırnaklar kaymaya yol açmasın): tek sıradaki parçalar alıntıdır.
  const alintilar = yorum.split('"').filter((_, i) => i % 2 === 1).map(katla);
  const kill = alintilar.find((x) => x.startsWith('make sure you have a kill switch'));
  assert.ok(kill && kill.endsWith('that login must also have 2fa or mfa'), `kill switch alıntısı kesik: ${kill}`);
  assert.ok(graph.includes(kill), 'kill switch alıntısı hamda yok');
  const cost = alintilar.find((x) => x.includes('cost per run'));
  assert.ok(loops.includes(cost), `cost per run alıntısı hamda birebir değil: ${cost}`);
  assert.ok(lead.includes('for safety, I want you to set your daily limit temporarily'), 'YV7bVCQO:48');
});

// ── 12 · koşu kaydı üst sınırları ve model kümesi (denetçi 3. tur) ─────────────────────────────────────
test('koşu kaydı: göçün model kümesi = model-rol.js rol modelleri · tavanlar göçle aynı ve gerçek en kötü koşuyu kapsar', () => {
  assert.deepEqual([...MODEL].sort(), [...new Set(Object.values(M.ROLLER).map((r) => r.model))].sort());
  assert.match(GOC_0100, /\(p_kosu->>'usd'\)::numeric not between 0 and 2 then/);
  assert.match(GOC_0100, /\(p_kosu->>'sure_ms'\)::numeric not between 0 and 120000\) then/);
  assert.match(GOC_0100, /\(j\.value #>> '\{\}'\)::numeric > 100000\) then/);
  const k = kapiKos();
  const istekEnKotu = Math.round(k.cagri_en_kotu_usd * 3 * 100000) / 100000;
  assert.ok(istekEnKotu <= TAVAN.usd, `en kötü koşu ${istekEnKotu} $ usd tavanını aşar`);
  assert.ok(k.kosu_en_cok_cikti_jeton <= TAVAN.jeton);
  // en kötü hata koşusu (3 çağrı, tam çıktı) izin listesinden geçer
  assert.ok(kosuGecerli({ sonuc: 'hata', neden: 'upstream', cagri: 3, basarili: 0, usd: istekEnKotu,
    jeton: { girdi: 39000, onbellek_yazma: 0, onbellek_okuma: 0, cikti: k.kosu_en_cok_cikti_jeton }, model: k.model, sure_ms: 40000, gun: '2026-10-06' }));
});
