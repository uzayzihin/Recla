// =============================================================================
// m1-isletme-sim.mjs — m1-isletme-bulma.json için ağsız düğüm düğüm yürütücü (n8n taklidi).
//
// Neden: yerel n8n kurmak npm/Docker indirmesi ister; DKS §CG3 izinli ağ listesinde yok. Bu yürütücü akış
// JSON'unu n8n'in kurallarıyla koşar: bağlantılar (main çıkışları), öğe başına ifade ({{ }} gerçek JS ile),
// devre dışı düğüm girdiyi geçirir, 0 öğeli dal koşmaz, If katı tip denetimi (ders AmtQzSlo ASR:6-12).
// HTTP isteği AĞA ÇIKMAZ: test `cevapla(dugum, istek)` ile pinlenmiş yanıt verir (ders Halxx7QP ASR:35-38
// "pin get places … avoids burning credits"). Her istek kaydedilir (§CG1 denetimi için).
// Taklit edilen düğümler: manualTrigger · set · httpRequest · splitOut · googleSheets (append/read) · aggregate ·
// dataTable (insert/get/update) · if · wait · code (tüm öğeler) · stickyNote. Başka tür → hata (sessiz geçiş yok).
// =============================================================================
import vm from 'node:vm';

const BAGLAM_DISI = Symbol('yok');

function ifadeBaglami(sim, girdi, i) {
  const item = girdi[i] || girdi[0] || { json: {} };
  const dugum = (ad) => {
    const cikti = sim.son.get(ad);
    if (!cikti) throw new Error(`ifade: $('${ad}') henüz koşmadı`);
    return {
      get item() { return cikti[Math.min(i, cikti.length - 1)]; },
      first: () => cikti[0],
      all: () => cikti,
    };
  };
  return { $json: item.json, $: dugum, $input: { all: () => girdi, first: () => girdi[0] } };
}

// n8n ifadesi: "=" ile başlayan dize; {{ … }} parçaları JS. Tek parça ve dize yalnız ondan oluşuyorsa
// değer tipi korunur (n8n davranışı), yoksa parçalar dizeye çevrilip birleştirilir.
export function coz(deger, ctx) {
  if (typeof deger !== 'string' || !deger.startsWith('=')) return deger;
  const govde = deger.slice(1);
  const tek = govde.match(/^\{\{([\s\S]*?)\}\}$/);
  const hesap = (js) => vm.runInNewContext('(' + js + ')', { ...ctx });
  if (tek) return hesap(tek[1]);
  return govde.replace(/\{\{([\s\S]*?)\}\}/g, (_, js) => {
    const v = hesap(js);
    return v === undefined || v === null ? '' : typeof v === 'object' ? JSON.stringify(v) : String(v);
  });
}

function bos(v) { return v === undefined || v === null || v === '' || (Array.isArray(v) && v.length === 0); }

function kosul(c, ctx, katı) {
  const sol = coz(c.leftValue, ctx);
  const sag = coz(c.rightValue, ctx);
  const { type, operation } = c.operator;
  if (type === 'number' && katı) {
    for (const [ad, v] of [['sol', sol], ['sağ', sag]]) {
      if (ad === 'sağ' && c.operator.singleValue) continue;
      if (typeof v !== 'number') throw new Error(`If: Wrong type: ${JSON.stringify(v)} is a ${typeof v} but was expecting a number (${ad})`);
    }
  }
  switch (`${type}:${operation}`) {
    case 'string:empty': return bos(sol);
    case 'string:notEmpty': return !bos(sol);
    case 'number:gt': return sol > sag;
    case 'number:gte': return sol >= sag;
    case 'number:lt': return sol < sag;
    default: throw new Error(`If: taklit edilmeyen operatör ${type}:${operation}`);
  }
}

const ISLEYICI = {
  'n8n-nodes-base.manualTrigger': () => [[{ json: {} }]],

  'n8n-nodes-base.set': (sim, d, girdi) => [girdi.map((it, i) => {
    const ctx = ifadeBaglami(sim, girdi, i);
    const json = d.parameters.includeOtherFields ? { ...it.json } : {};
    for (const a of d.parameters.assignments.assignments) {
      let v = coz(a.value, ctx);
      if (a.type === 'number') {
        const n = typeof v === 'number' ? v : Number(v);
        if (Number.isNaN(n)) throw new Error(`${d.name}: ${a.name} sayı değil: ${v}`);
        v = n;
      } else if (a.type === 'string') v = v === undefined || v === null ? '' : String(v);
      json[a.name] = v;
    }
    return { json };
  })],

  'n8n-nodes-base.httpRequest': (sim, d, girdi) => [girdi.map((it, i) => {
    const ctx = ifadeBaglami(sim, girdi, i);
    const p = d.parameters;
    const istek = {
      dugum: d.name,
      method: p.method || 'GET',
      url: coz(p.url, ctx),
      query: {}, headers: {}, body: undefined,
      kimlik: p.authentication === 'genericCredentialType'
        ? { tur: p.genericAuthType, ad: d.credentials?.[p.genericAuthType]?.name } : null,
    };
    if (p.sendQuery) for (const q of p.queryParameters.parameters) istek.query[q.name] = coz(q.value, ctx);
    if (p.sendHeaders) for (const h of p.headerParameters.parameters) istek.headers[h.name] = coz(h.value, ctx);
    if (p.sendBody) {
      if (p.specifyBody !== 'json') throw new Error(`${d.name}: yalnız JSON gövde taklit ediliyor`);
      const metin = coz(p.jsonBody, ctx);
      try { istek.body = typeof metin === 'string' ? JSON.parse(metin) : metin; }
      catch (e) { throw new Error(`${d.name}: JSON gövde geçersiz: ${e.message}`); }
    }
    sim.istekler.push(istek);
    const yanit = sim.cevapla(d.name, istek);
    if (yanit === undefined) throw new Error(`${d.name}: pinlenmiş yanıt yok`);
    return { json: yanit };
  })],

  'n8n-nodes-base.splitOut': (sim, d, girdi) => {
    const alan = d.parameters.fieldToSplitOut;
    const out = [];
    let bulundu = false;
    for (const it of girdi) {
      if (!(alan in it.json)) continue;
      bulundu = true;
      const dz = it.json[alan];
      for (const e of Array.isArray(dz) ? dz : [dz]) out.push({ json: e && typeof e === 'object' ? { ...e } : { [alan]: e } });
    }
    if (!bulundu) throw new Error(`${d.name}: The field '${alan}' wasn't found in any input item`);
    return [out];
  },

  'n8n-nodes-base.googleSheets': (sim, d, girdi) => {
    const ctx = ifadeBaglami(sim, girdi, 0);
    const p = d.parameters;
    const belge = coz(p.documentId?.value, ctx);
    const sekme = coz(p.sheetName?.value, ctx);
    if (bos(belge) || bos(sekme)) throw new Error(`${d.name}: spreadsheet_id/sheet_name boş`);
    const k = `${belge}|${sekme}`;
    if (!sim.tablolar.has(k)) sim.tablolar.set(k, []);
    const satirlar = sim.tablolar.get(k);
    if (p.operation === 'append') {
      if (p.columns?.mappingMode !== 'autoMapInputData') throw new Error(`${d.name}: yalnız Map Automatically taklit ediliyor`);
      for (const it of girdi) satirlar.push({ ...it.json });
      return [girdi.map((it) => ({ json: { ...it.json } }))];
    }
    if (p.operation === 'read') return [satirlar.map((s, i) => ({ json: { row_number: i + 2, ...s } }))];
    throw new Error(`${d.name}: taklit edilmeyen işlem ${p.operation}`);
  },

  'n8n-nodes-base.aggregate': (sim, d, girdi) => {
    const alanlar = d.parameters.fieldsToAggregate.fieldToAggregate.map((f) => f.fieldToAggregate);
    const json = {};
    for (const a of alanlar) json[a] = girdi.map((it) => it.json[a]).filter((v) => v !== undefined);
    return [[{ json }]];
  },

  'n8n-nodes-base.dataTable': (sim, d, girdi) => {
    const p = d.parameters;
    const tablo = p.dataTableId?.value;
    if (!sim.veriTablolari.has(tablo)) throw new Error(`${d.name}: data table yok: ${tablo}`);
    const t = sim.veriTablolari.get(tablo);
    const out = [];
    girdi.forEach((it, i) => {
      const ctx = ifadeBaglami(sim, girdi, i);
      const kolon = () => Object.fromEntries(Object.entries(p.columns?.value || {}).map(([k, v]) => [k, coz(v, ctx)]));
      const eslesen = () => {
        const c = p.filters.conditions;
        return t.satirlar.filter((s) => c.every((k) => k.condition === 'eq' && String(s[k.keyName]) === String(coz(k.keyValue, ctx))));
      };
      if (p.operation === 'insert') {
        const s = { id: ++t.sayac, ...kolon() };
        t.satirlar.push(s);
        out.push({ json: { ...s } });
      } else if (p.operation === 'get') {
        for (const s of eslesen()) out.push({ json: { ...s } });
      } else if (p.operation === 'update') {
        for (const s of eslesen()) { Object.assign(s, kolon()); out.push({ json: { ...s } }); }
      } else throw new Error(`${d.name}: taklit edilmeyen işlem ${p.operation}`);
    });
    return [out];
  },

  'n8n-nodes-base.if': (sim, d, girdi) => {
    const c = d.parameters.conditions;
    const katı = c.options?.typeValidation !== 'loose' && !d.parameters.looseTypeValidation;
    const dogru = [], yanlis = [];
    girdi.forEach((it, i) => {
      const ctx = ifadeBaglami(sim, girdi, i);
      const s = c.conditions.map((k) => kosul(k, ctx, katı));
      ((c.combinator === 'or' ? s.some(Boolean) : s.every(Boolean)) ? dogru : yanlis).push(it);
    });
    return [dogru, yanlis];
  },

  'n8n-nodes-base.wait': (sim, d, girdi) => { sim.bekleme.push(d.parameters.amount); return [girdi]; },

  // Code (JavaScript, "Run Once for All Items"): $input.all() + $('Düğüm') ile; dönüş [{ json }] dizisi (n8n kuralı).
  'n8n-nodes-base.code': (sim, d, girdi) => {
    if ((d.parameters.mode || 'runOnceForAllItems') !== 'runOnceForAllItems') throw new Error(`${d.name}: yalnız runOnceForAllItems taklit ediliyor`);
    const ctx = ifadeBaglami(sim, girdi, 0);
    const out = vm.runInNewContext('(function () {\n' + d.parameters.jsCode + '\n})()', { ...ctx });
    if (!Array.isArray(out)) throw new Error(`${d.name}: Code çıktısı dizi değil`);
    for (const o of out) if (!o || typeof o.json !== 'object' || o.json === null) throw new Error(`${d.name}: öğe { json } değil`);
    return [out.map((o) => ({ json: { ...o.json } }))];
  },
};

/**
 * Akışı elle tetikle ve koş.
 * @param wf akış JSON'u (kopyası verilir, değiştirilmez)
 * @param o.cevapla (dugumAdi, istek) => pinlenmiş JSON yanıt
 * @param o.veriTablolari data table adları (ders Halxx7QP ASR:10-15: "leads")
 * @param o.tavan en çok düğüm koşusu (sonsuz döngü kalkanı)
 */
export function kos(wf, { cevapla, veriTablolari = ['leads'], tavan = 600 } = {}) {
  const sim = {
    son: new Map(), istekler: [], tablolar: new Map(), bekleme: [], sira: [], hata: null,
    veriTablolari: new Map(veriTablolari.map((t) => [t, { sayac: 0, satirlar: [] }])), cevapla,
  };
  const ad = new Map(wf.nodes.map((n) => [n.name, n]));
  const tetik = wf.nodes.find((n) => n.type === 'n8n-nodes-base.manualTrigger');
  if (!tetik) throw new Error('manualTrigger yok');
  const yigin = [[tetik.name, [{ json: {} }]]];
  // n8n v1 yürütme sırası: bir düğüm bitince çocukları sırayla, dal dal (derinlik önce).
  try {
    while (yigin.length) {
      const [isim, girdi] = yigin.pop();
      const d = ad.get(isim);
      if (!d) throw new Error(`bağlantı olmayan düğüme gidiyor: ${isim}`);
      if (sim.sira.length >= tavan) throw new Error(`döngü tavanı: ${tavan} düğüm koşusu (sonsuz döngü)`);
      sim.sira.push(isim);
      let cikislar;
      if (d.disabled) cikislar = [girdi];
      else {
        const f = ISLEYICI[d.type];
        if (!f) throw new Error(`${isim}: taklit edilmeyen düğüm türü ${d.type}`);
        cikislar = f(sim, d, girdi);
      }
      sim.son.set(isim, cikislar[0] && cikislar[0].length ? cikislar[0] : (cikislar.flat().length ? cikislar.flat() : []));
      const baglar = wf.connections[isim]?.main || [];
      const sonraki = [];
      baglar.forEach((hedefler, cikis) => {
        const ogeler = cikislar[cikis] || [];
        if (!ogeler.length) return;
        for (const h of hedefler || []) sonraki.push([h.node, ogeler]);
      });
      for (const s of sonraki.reverse()) yigin.push(s);
    }
  } catch (e) {
    sim.hata = e.message;
  }
  return sim;
}

export { BAGLAM_DISI };
