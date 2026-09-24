// =============================================================================
// SQL EŞLEME — n8n Postgres düğümlerinin parametre yuvalarını migration şemasına eşler.
// test/n8n-kilit.test.mjs kullanır; tablo test/n8n-kilit-tablosu.mjs.
//
//   sozcukle(sql)          yorumsuz sözcük dizisi ($N ve ⟦gK⟧ = yuva; $$ saydam)
//   sema()                 migration'lardan: fonksiyon imzaları (ad + TÜR + varsayılan) · tablo sütunları
//                          (ad + TÜR) · enum adları. Son tanım geçerli; aşırı yükleme argüman sayısıyla seçilir.
//   pgDugumAnalizi(node)   HER yuva için [queryReplacement öğesi, eşlendiği hedefler] + hatalar (tür uyuşmazlığı,
//                          çözülemeyen sütun, öğe/yuva sayısı farkı, kullanılmayan $N)
//   sqlSabitleri(metin)    bir migration metnindeki süre · eşik · liste · desen · eşitlik sabitleri (nesne başına)
//
// Hedef dili (bir yuva birden çok yerde kullanılabilir; hepsi, sıralı, " · " ile):
//   fn:F.p        F(…) çağrısında p parametresinin DEĞERİ (tür imzayla karşılaştırılır)
//   col:T.c       insert/update ile T.c sütununa yazılan DEĞER (tür şemayla karşılaştırılır)
//   kar:T.c       T.c sütunuyla karşılaştırılır (tür karşılaştırılır); kar:T.c->>k = jsonb anahtarı
//   json:k        jsonb_build_object'te k anahtarının değeri
//   as:a          çıktı sütunu a
//   kosul         sabitle karşılaştırma / mantıksal koşul
//   ~             değer dönüştürülerek yazılır (birleştirme, left(), case …): tür karşılaştırılmaz
//   sql-parcasi   {{ }} ile sorguya gömülü SQL parçası
// Neden (24 Eyl 2. tur bağımsız sınama N1-N4): parametre eşlemesi yalnız mail-bounce'un iki düğümüne
// yazılmıştı; resend-bekci ve resend-geriye-donuk'ta yer değişimi 73/73 + 40/40 yeşil kaldı.
// =============================================================================
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const KOK = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
export const MIG_DIR = path.join(KOK, 'supabase', 'migrations');

// ── sözcükleyici ─────────────────────────────────────────────────────────────
const COKLU_OP = ['::', '->>', '#>>', '->', '#>', '<=', '>=', '<>', '!=', '||', '=>', ':='];
export function sozcukle(sql) {
  const T = [];
  const n = sql.length;
  let i = 0;
  const ekle = (t, v, a, b, ek = {}) => T.push({ t, v, lc: t === 'id' ? v.toLowerCase() : v, a, b, ...ek });
  while (i < n) {
    const c = sql[i];
    if (/\s/.test(c)) { i++; continue; }
    if (c === '-' && sql[i + 1] === '-') { const j = sql.indexOf('\n', i); i = j < 0 ? n : j; continue; }
    if (c === '/' && sql[i + 1] === '*') { const j = sql.indexOf('*/', i + 2); i = j < 0 ? n : j + 2; continue; }
    if (c === "'" || ((c === 'E' || c === 'e') && sql[i + 1] === "'")) {
      const e = c !== "'"; let j = e ? i + 2 : i + 1; let v = '';
      for (;;) {
        if (j >= n) throw new Error(`kapanmayan dize: ${sql.slice(i, i + 40)}`);
        if (e && sql[j] === '\\') { v += sql[j] + sql[j + 1]; j += 2; continue; }
        if (sql[j] === "'") { if (sql[j + 1] === "'") { v += "'"; j += 2; continue; } break; }
        v += sql[j]; j++;
      }
      ekle('str', v, i, j + 1); i = j + 1; continue;
    }
    if (c === '"') { const j = sql.indexOf('"', i + 1); ekle('id', sql.slice(i + 1, j), i, j + 1, { tirnakli: true }); T[T.length - 1].lc = sql.slice(i + 1, j); i = j + 1; continue; }
    if (c === '⟦') { const j = sql.indexOf('⟧', i); ekle('yuva', sql.slice(i + 1, j), i, j + 1); i = j + 1; continue; }
    if (c === '$') {
      const m = /^\$(\d+)/.exec(sql.slice(i, i + 12));
      if (m) { ekle('yuva', m[1], i, i + m[0].length); i += m[0].length; continue; }
      const d = /^\$([A-Za-z_][A-Za-z0-9_]*)?\$/.exec(sql.slice(i, i + 64));
      if (d) { i += d[0].length; continue; } // $$ / $etiket$ saydam: gövde de taranır
    }
    if (/[A-Za-z_]/.test(c)) { const m = /^[A-Za-z_][A-Za-z0-9_$]*/.exec(sql.slice(i)); ekle('id', m[0], i, i + m[0].length); i += m[0].length; continue; }
    if (/[0-9]/.test(c)) { const m = /^\d+(\.\d+)?/.exec(sql.slice(i)); ekle('num', m[0], i, i + m[0].length); i += m[0].length; continue; }
    const op = COKLU_OP.find((o) => sql.startsWith(o, i));
    if (op) { ekle('op', op, i, i + op.length); i += op.length; continue; }
    ekle('op', c, i, i + 1); i++;
  }
  return T;
}

// Parantez ( ve köşeli [ yapısı: es[i] eşi, ust[i] i'yi saran en yakın açılış (yoksa -1)
function yapi(T) {
  const es = new Array(T.length).fill(-1); const ust = new Array(T.length).fill(-1); const yigin = [];
  T.forEach((t, i) => {
    ust[i] = yigin.length ? yigin[yigin.length - 1] : -1;
    if (t.t === 'op' && (t.v === '(' || t.v === '[')) yigin.push(i);
    else if (t.t === 'op' && (t.v === ')' || t.v === ']')) {
      const a = yigin.pop();
      if (a === undefined) throw new Error('fazla kapanış parantezi');
      es[a] = i; es[i] = a; ust[i] = yigin.length ? yigin[yigin.length - 1] : -1;
    }
  });
  if (yigin.length) throw new Error('kapanmayan parantez');
  return { es, ust };
}

// Açılış p'nin içindeki üst düzey argüman aralıkları [[a, b], …]
function argAraliklari(T, es, p) {
  const son = es[p]; const out = []; let bas = p + 1;
  for (let i = p + 1; i < son; i++) {
    if (T[i].t === 'op' && (T[i].v === '(' || T[i].v === '[')) { i = es[i]; continue; }
    if (T[i].t === 'op' && T[i].v === ',') { out.push([bas, i - 1]); bas = i + 1; }
  }
  if (bas <= son - 1) out.push([bas, son - 1]);
  return out;
}

// ── türler ───────────────────────────────────────────────────────────────────
export function tipNormal(s) {
  if (!s) return null;
  let t = s.toLowerCase().replace(/\s+/g, ' ').replace(/\s*\[\s*\]/g, '[]').replace(/^public\./, '').trim();
  const dizi = t.endsWith('[]'); if (dizi) t = t.slice(0, -2);
  t = t.replace(/\s*\(.*\)$/, '');
  const ESD = {
    'character varying': 'text', varchar: 'text', character: 'text', char: 'text', bpchar: 'text', citext: 'text', name: 'text',
    int: 'integer', int4: 'integer', serial: 'integer', int8: 'bigint', bigserial: 'bigint', int2: 'smallint',
    bool: 'boolean', 'timestamp with time zone': 'timestamptz', 'timestamp without time zone': 'timestamp',
    decimal: 'numeric', float8: 'double precision',
  };
  t = ESD[t] || t;
  return dizi ? t + '[]' : t;
}

// ── şema: migration'lardan ───────────────────────────────────────────────────
const TIP_DUR = new Set(['not', 'null', 'default', 'references', 'primary', 'unique', 'check', 'constraint', 'generated', 'collate']);
function tipMetni(T, a, b) {
  let s = '';
  for (let i = a; i <= b; i++) {
    const v = T[i].t === 'id' ? T[i].lc : T[i].v;
    s += (s && T[i].t === 'id' && T[i - 1].t === 'id') ? ' ' + v : v;
  }
  return tipNormal(s);
}
function adAtla(T, i) { // [public .] ad → [ad, sonraki i]
  if (T[i] && T[i].t === 'id' && T[i + 1] && T[i + 1].v === '.' && T[i + 2] && T[i + 2].t === 'id') return [T[i + 2].lc, i + 3];
  return [T[i] && T[i].lc, i + 1];
}
let _sema = null;
export function sema() {
  if (_sema) return _sema;
  const fonk = new Map(); const tablo = new Map(); const enumlar = new Set();
  for (const f of fs.readdirSync(MIG_DIR).filter((x) => x.endsWith('.sql')).sort()) {
    const T = sozcukle(fs.readFileSync(path.join(MIG_DIR, f), 'utf8'));
    const { es } = yapi(T);
    for (let i = 0; i < T.length; i++) {
      if (T[i].lc !== 'create' && T[i].lc !== 'alter') continue;
      let j = i + 1;
      if (T[i].lc === 'create' && T[j] && T[j].lc === 'or' && T[j + 1] && T[j + 1].lc === 'replace') j += 2;
      const tur = T[j] && T[j].lc;
      if (T[i].lc === 'create' && tur === 'function') {
        const [ad, k] = adAtla(T, j + 1);
        if (!T[k] || T[k].v !== '(') continue;
        const parametreler = [];
        for (const [a, b] of argAraliklari(T, es, k)) {
          let x = a; let kip = 'in';
          if (['in', 'out', 'inout', 'variadic'].includes(T[x].lc) && T[x + 1] && T[x + 1].t === 'id' && x + 1 <= b) { kip = T[x].lc; x++; }
          let d = b; let varsayilan = false;
          for (let y = x + 1; y <= b; y++) if (T[y].lc === 'default' || T[y].v === '=') { d = y - 1; varsayilan = true; break; }
          if (kip === 'out') continue;
          parametreler.push({ ad: T[x].lc, tip: tipMetni(T, x + 1, d), varsayilan });
        }
        const liste = fonk.get(ad) || [];
        const ayni = liste.findIndex((o) => o.parametreler.map((p) => p.tip).join(',') === parametreler.map((p) => p.tip).join(','));
        if (ayni >= 0) liste[ayni] = { parametreler, dosya: f }; else liste.push({ parametreler, dosya: f });
        fonk.set(ad, liste);
      } else if (T[i].lc === 'create' && tur === 'type') {
        const [ad, k] = adAtla(T, j + 1);
        if (T[k] && T[k].lc === 'as' && T[k + 1] && T[k + 1].lc === 'enum') enumlar.add(ad);
      } else if (T[i].lc === 'create' && (tur === 'table' || (tur === 'unlogged' && T[j + 1].lc === 'table'))) {
        let k = tur === 'table' ? j + 1 : j + 2;
        if (T[k].lc === 'if' && T[k + 1].lc === 'not' && T[k + 2].lc === 'exists') k += 3;
        const [ad, p] = adAtla(T, k);
        if (!T[p] || T[p].v !== '(') continue;
        const s = tablo.get(ad) || new Map();
        for (const [a, b] of argAraliklari(T, es, p)) {
          if (['constraint', 'primary', 'unique', 'check', 'foreign', 'exclude', 'like'].includes(T[a].lc)) continue;
          let d = b; for (let y = a + 1; y <= b; y++) { if (T[y].t === 'op' && T[y].v === '(') { y = es[y]; continue; } if (TIP_DUR.has(T[y].lc)) { d = y - 1; break; } }
          s.set(T[a].lc, tipMetni(T, a + 1, d));
        }
        tablo.set(ad, s);
      } else if (T[i].lc === 'alter' && tur === 'table') {
        let k = j + 1;
        if (T[k].lc === 'if' && T[k + 1].lc === 'exists') k += 2;
        if (T[k].lc === 'only') k++;
        const [ad, p] = adAtla(T, k);
        let son = p; while (son < T.length && !(T[son].t === 'op' && T[son].v === ';')) { if (T[son].t === 'op' && T[son].v === '(') son = es[son]; son++; }
        let bas = p;
        const eylemler = [];
        for (let y = p; y <= son; y++) {
          if (y < son && T[y].t === 'op' && T[y].v === '(') { y = es[y]; continue; }
          if (y === son || (T[y].t === 'op' && T[y].v === ',')) { eylemler.push([bas, y - 1]); bas = y + 1; }
        }
        const s = tablo.get(ad) || new Map();
        for (const [a, b] of eylemler) {
          if (!T[a] || T[a].lc !== 'add') continue;
          let x = a + 1; if (T[x].lc === 'column') x++;
          if (['constraint', 'primary', 'unique', 'check', 'foreign', 'exclude'].includes(T[x].lc)) continue;
          if (T[x].lc === 'if' && T[x + 1].lc === 'not' && T[x + 2].lc === 'exists') x += 3;
          let d = b; for (let y = x + 1; y <= b; y++) { if (T[y].t === 'op' && T[y].v === '(') { y = es[y]; continue; } if (TIP_DUR.has(T[y].lc)) { d = y - 1; break; } }
          if (!s.has(T[x].lc)) s.set(T[x].lc, tipMetni(T, x + 1, d));
        }
        tablo.set(ad, s);
        i = son;
      }
    }
  }
  _sema = { fonk, tablo, enumlar };
  return _sema;
}

function fonksiyonImzasi(ad, argSayisi) {
  const liste = sema().fonk.get(ad);
  if (!liste) return null;
  const uyan = liste.filter((o) => argSayisi <= o.parametreler.length && argSayisi >= o.parametreler.filter((p) => !p.varsayilan).length);
  if (uyan.length !== 1) throw new Error(`${ad}: ${argSayisi} argümanlı çağrıya uyan ${uyan.length} tanım var`);
  return uyan[0].parametreler;
}

// ── JS dizi öğelerini böl (queryReplacement ={{ [ a, b ] }}) ────────────────
export function jsDiziOgeleri(metin) {
  const out = []; let d = 0; let q = null; let bas = 0;
  for (let i = 0; i < metin.length; i++) {
    const c = metin[i];
    if (q) { if (c === '\\') { i++; continue; } if (c === q) q = null; continue; }
    if (c === "'" || c === '"' || c === '`') { q = c; continue; }
    if ('([{'.includes(c)) d++;
    else if (')]}'.includes(c)) d--;
    else if (c === ',' && d === 0) { out.push(metin.slice(bas, i).trim()); bas = i + 1; }
  }
  const son = metin.slice(bas).trim();
  if (son) out.push(son);
  return out;
}

// ── Postgres düğümü analizi ──────────────────────────────────────────────────
const ANAHTAR = new Set(['select', 'from', 'where', 'and', 'or', 'not', 'in', 'values', 'exists', 'any', 'all', 'as', 'on', 'using',
  'join', 'lateral', 'over', 'filter', 'then', 'else', 'when', 'case', 'is', 'into', 'set', 'returning', 'with', 'conflict', 'end',
  'array', 'by', 'distinct', 'union', 'limit', 'order', 'group', 'having', 'update', 'insert', 'delete', 'do', 'nothing', 'left',
  'right', 'inner', 'outer', 'cross', 'full', 'desc', 'asc', 'nulls', 'last', 'first', 'like', 'ilike', 'between', 'null', 'true', 'false']);
// Fonksiyon adı sayılmayan anahtar sözcükler ('left(' / 'right(' fonksiyondur; LEFT JOIN'den sonra '(' gelmez)
const FN_DEGIL = new Set([...ANAHTAR].filter((k) => k !== 'left' && k !== 'right'));
// Değeri koruyan sarmalayıcılar (ilk argüman): tür karşılaştırması içinden geçer
const KORUYAN = new Set(['nullif', 'coalesce', 'lower', 'upper', 'btrim', 'trim']);
// Sütun tarafında sütun başvurusunu saran fonksiyonlar (ilk argüman)
const SUTUN_SARAN = new Set(['nullif', 'coalesce', 'lower', 'upper', 'btrim', 'trim', 'regexp_replace', 'replace']);
const KAR_OP = new Set(['=', '<>', '!=', '<', '>', '<=', '>=', 'like', 'ilike']);

export function pgDugumAnalizi(node) {
  const p = node.parameters || {};
  const islem = p.operation || 'executeQuery';
  if (islem !== 'executeQuery') return islemAnalizi(node, islem);
  const hatalar = [];
  const gomulu = [];
  const sql = String(p.query || '').replace(/\{\{([\s\S]*?)\}\}/g, (_, e) => {
    const id = 'g' + (gomulu.length + 1); gomulu.push({ id, ifade: '{{ ' + e.trim() + ' }}' }); return '⟦' + id + '⟧';
  });
  let T = sozcukle(sql);
  T = T.map((t) => (t.t === 'str' && /^⟦g\d+⟧$/.test(t.v)) ? { ...t, t: 'yuva', v: t.v.slice(1, -1), tirnakli: true } : t);
  const { es, ust } = yapi(T);

  // queryReplacement
  const qr = p.options && p.options.queryReplacement;
  let ogeler = null;
  if (qr !== undefined) {
    const m = typeof qr === 'string' && qr.match(/^=\{\{\s*\[([\s\S]*)\]\s*\}\}$/);
    if (!m) hatalar.push('queryReplacement ={{ [ … ] }} dizisi değil'); else ogeler = jsDiziOgeleri(m[1]);
  }
  const numaralar = T.filter((t) => t.t === 'yuva' && /^\d+$/.test(t.v)).map((t) => Number(t.v));
  const enBuyuk = numaralar.length ? Math.max(...numaralar) : 0;
  if (enBuyuk && !ogeler) hatalar.push(`sorguda $1..$${enBuyuk} var, queryReplacement yok`);
  if (ogeler && ogeler.length !== enBuyuk) hatalar.push(`queryReplacement ${ogeler.length} öğe, sorgu $1..$${enBuyuk} bekliyor`);
  for (let k = 1; k <= enBuyuk; k++) if (!numaralar.includes(k)) hatalar.push(`$${k} sorguda hiç geçmiyor`);
  const yuvalar = [];
  for (let k = 1; k <= Math.max(enBuyuk, ogeler ? ogeler.length : 0); k++) yuvalar.push({ id: String(k), ifade: ogeler ? (ogeler[k - 1] ?? '(yok)') : '(yok)', siteler: new Set() });
  for (const g of gomulu) yuvalar.push({ id: g.id, ifade: g.ifade, siteler: new Set() });
  const yuvaBul = (id) => yuvalar.find((y) => y.id === id);

  const s = sema();
  const tablolar = s.tablo;

  // ── yardımcılar ──
  const op = (i, v) => T[i] && T[i].t === 'op' && T[i].v === v;
  const sonaUzat = (b) => { // ::tür ve ->> 'anahtar' zinciri
    for (;;) {
      if (op(b + 1, '::') && T[b + 2] && T[b + 2].t === 'id') { b += 2; if (op(b + 1, '[') && op(b + 2, ']')) b += 2; continue; }
      if ((op(b + 1, '->>') || op(b + 1, '->') || op(b + 1, '#>>')) && T[b + 2] && (T[b + 2].t === 'str' || T[b + 2].t === 'num')) { b += 2; continue; }
      return b;
    }
  };
  // [a, b] tek bir hedef sözcüğe (yuva/dize) indirgenir mi? (dış ::tür · koruyan sarmalayıcının 1. argümanı · parantez)
  const dogrudan = (a, b, hedef) => {
    let tip = null;
    for (;;) {
      if (b - 1 > a && op(b - 1, '::') && T[b].t === 'id') { tip = tip || T[b].lc; b -= 2; continue; }
      if (b - 3 > a && op(b, ']') && op(b - 1, '[') && op(b - 3, '::')) { tip = tip || T[b - 2].lc + '[]'; b -= 4; continue; }
      if (a === b) return a === hedef ? { tip } : null;
      if (op(a, '(') && es[a] === b) { a++; b--; continue; }
      if (T[a].t === 'id' && KORUYAN.has(T[a].lc) && op(a + 1, '(') && es[a + 1] === b) { const ar = argAraliklari(T, es, a + 1)[0]; if (!ar) return null; [a, b] = ar; continue; }
      return null;
    }
  };
  const fonksiyonAdi = (p2) => (p2 > 0 && T[p2].v === '(' && T[p2 - 1].t === 'id' && !FN_DEGIL.has(T[p2 - 1].lc)) ? T[p2 - 1].lc : null;
  const operandSag = (i) => {
    if (!T[i]) return null;
    let b;
    if (op(i, '(')) b = es[i];
    else if (T[i].t === 'id' && op(i + 1, '(')) b = es[i + 1];
    else if (T[i].t === 'id' && op(i + 1, '.') && T[i + 2] && T[i + 2].t === 'id') b = i + 2;
    else b = i;
    return [i, sonaUzat(b)];
  };
  const operandSol = (j) => {
    let b = j;
    for (;;) {
      if ((T[j].t === 'str' || T[j].t === 'num') && (op(j - 1, '->>') || op(j - 1, '->') || op(j - 1, '#>>'))) { j -= 2; continue; }
      if (T[j].t === 'id' && op(j - 1, '::')) { j -= 2; continue; }
      break;
    }
    let a;
    if (op(j, ')')) { a = es[j]; if (T[a - 1] && T[a - 1].t === 'id' && !ANAHTAR.has(T[a - 1].lc)) a--; }
    else if (T[j].t === 'id' && op(j - 1, '.') && T[j - 2] && T[j - 2].t === 'id') a = j - 2;
    else a = j;
    return [a, b];
  };
  // Tablo başvuruları: from/join/update/into <tablo> [as] <takma>
  const basvurular = [];
  for (let i = 0; i < T.length; i++) {
    if (!['from', 'join', 'update', 'into'].includes(T[i].lc)) continue;
    let [ad, k] = adAtla(T, T[i + 1] && T[i + 1].lc === 'only' ? i + 2 : i + 1);
    if (!tablolar.has(ad)) continue;
    if (T[k] && T[k].lc === 'as') k++;
    const takma = (T[k] && T[k].t === 'id' && !ANAHTAR.has(T[k].lc) && T[k].lc !== 'set') ? T[k].lc : ad;
    basvurular.push({ i, ad, takma, ust: ust[i] });
  }
  const sutunCoz = (takma, sutun, konum) => {
    if (takma) {
      const adaylar = basvurular.filter((r) => r.takma === takma);
      const once = adaylar.filter((r) => r.i < konum);
      const r = once.length ? once[once.length - 1] : adaylar[0];
      if (r && tablolar.get(r.ad).has(sutun)) return r.ad;
      return null;
    }
    for (let kapsam = ust[konum]; ; kapsam = ust[kapsam]) {
      const adaylar = [...new Set(basvurular.filter((r) => r.ust === kapsam && tablolar.get(r.ad).has(sutun)).map((r) => r.ad))];
      if (adaylar.length === 1) return adaylar[0];
      if (adaylar.length > 1) return null;
      if (kapsam < 0) return null;
    }
  };
  // karşılaştırmanın öbür tarafı → site
  const karSite = (a, b, yuvaAraligi, hedef, yerAdi) => {
    // sütun tarafını sarmalayıcılardan soy
    let x = a; let y = b; let cast = null;
    for (;;) {
      if (y - 1 > x && op(y - 1, '::') && T[y].t === 'id') { cast = cast || T[y].lc; y -= 2; continue; }
      if (op(x, '(') && es[x] === y) { x++; y--; continue; }
      if (T[x].t === 'id' && SUTUN_SARAN.has(T[x].lc) && op(x + 1, '(') && es[x + 1] === y) { [x, y] = argAraliklari(T, es, x + 1)[0]; continue; }
      break;
    }
    const yol = [];
    while ((T[y].t === 'str' || T[y].t === 'num') && (op(y - 1, '->>') || op(y - 1, '->'))) { yol.unshift(T[y].v); y -= 2; }
    let takma = null; let sutun = null;
    if (x === y && T[x].t === 'id' && !ANAHTAR.has(T[x].lc)) sutun = T[x].lc;
    else if (y === x + 2 && T[x].t === 'id' && op(x + 1, '.') && T[y].t === 'id') { takma = T[x].lc; sutun = T[y].lc; }
    if (!sutun) return 'kosul';
    const tbl = sutunCoz(takma, sutun, a);
    if (!tbl) { hatalar.push(`${yerAdi}: '${takma ? takma + '.' : ''}${sutun}' hiçbir tabloya çözülemedi`); return `kar:?.${sutun}`; }
    const d = yuvaAraligi && dogrudan(yuvaAraligi[0], yuvaAraligi[1], hedef);
    if (d && d.tip && !yol.length && !cast) turKarsilastir(d.tip, tablolar.get(tbl).get(sutun), `${yerAdi} → ${tbl}.${sutun}`);
    return `${d ? '' : '~'}kar:${tbl}.${sutun}${yol.map((k) => '->>' + k).join('')}`;
  };
  const turKarsilastir = (yuvaTip, hedefTip, yer) => {
    const a = tipNormal(yuvaTip); const b = tipNormal(hedefTip);
    if (!a || !b || a === b) return;
    hatalar.push(`${yer}: tür uyuşmuyor (yuva ${a}, hedef ${b})`);
  };

  // Atama aralıkları: insert sütun listesi ↔ values/select öğeleri · update set c = ifade
  const atamalar = [];
  for (let i = 0; i < T.length; i++) {
    if (T[i].lc === 'insert' && T[i + 1] && T[i + 1].lc === 'into') {
      const [ad, k] = adAtla(T, i + 2);
      if (!op(k, '(')) continue;
      const sutunlar = argAraliklari(T, es, k).map(([a]) => T[a].lc);
      let v = es[k] + 1;
      let ogeAraliklari = [];
      if (T[v] && T[v].lc === 'values' && op(v + 1, '(')) ogeAraliklari = argAraliklari(T, es, v + 1);
      else if (T[v] && T[v].lc === 'select') {
        const d = ust[v]; let bas = v + 1;
        for (let y = v + 1; y <= T.length; y++) {
          const t = T[y];
          const bitti = !t || (ust[y] === d && ['from', 'where', 'on', 'returning', 'union', 'group', 'order', 'limit'].includes(t.lc)) || (t.t === 'op' && t.v === ';' && ust[y] === d) || (t.t === 'op' && t.v === ')' && y === es[d]);
          if (t && t.t === 'op' && (t.v === '(' || t.v === '[') && !bitti) { y = es[y]; continue; }
          if (bitti || (t.t === 'op' && t.v === ',' && ust[y] === d)) { ogeAraliklari.push([bas, y - 1]); bas = y + 1; if (bitti) break; }
        }
      }
      ogeAraliklari.forEach(([a, b], j) => atamalar.push({ a, b, tablo: ad, sutun: sutunlar[j], yer: `insert ${ad}` }));
    }
    if (T[i].lc === 'update' && T[i + 1] && T[i + 1].t === 'id') {
      const [ad, k0] = adAtla(T, T[i + 1].lc === 'only' ? i + 2 : i + 1);
      let k = k0; while (T[k] && T[k].lc !== 'set' && ust[k] === ust[i]) k++;
      if (!T[k] || T[k].lc !== 'set') continue;
      const d = ust[k]; let bas = k + 1;
      for (let y = k + 1; y <= T.length; y++) {
        const t = T[y];
        const bitti = !t || (ust[y] === d && ['from', 'where', 'returning'].includes(t.lc)) || (t.t === 'op' && t.v === ';' && ust[y] === d) || (d >= 0 && y === es[d]);
        if (t && t.t === 'op' && (t.v === '(' || t.v === '[') && !bitti) { y = es[y]; continue; }
        if (bitti || (t.t === 'op' && t.v === ',' && ust[y] === d)) {
          if (op(bas + 1, '=') && T[bas].t === 'id') atamalar.push({ a: bas + 2, b: y - 1, tablo: ad, sutun: T[bas].lc, yer: `update ${ad} set` });
          bas = y + 1; if (bitti) break;
        }
      }
    }
  }
  for (const at of atamalar) {
    if (at.sutun && !tablolar.get(at.tablo)?.has(at.sutun)) hatalar.push(`${at.yer}: '${at.sutun}' sütunu şemada yok`);
  }

  // ── her yuva geçişi (ve yuva içeren dize) için siteler ──
  const sitelerHesapla = (i, yerAdi) => {
    const out = new Set();
    // atama
    for (const at of atamalar) {
      if (i < at.a || i > at.b) continue;
      const d = dogrudan(at.a, at.b, i);
      const hedefTip = tablolar.get(at.tablo)?.get(at.sutun);
      if (d && d.tip) turKarsilastir(d.tip, hedefTip, `${yerAdi} → ${at.tablo}.${at.sutun}`);
      out.add(`${d ? '' : '~'}col:${at.tablo}.${at.sutun}`);
    }
    const atamaTam = (a, b) => atamalar.some((at) => at.a === a && at.b === b);
    let a = i; let b = sonaUzat(i);
    const yuvaAraligi = () => [a, b];
    for (;;) {
      // bu düzeyde bağlam
      if (!atamaTam(a, b)) {
        const once = T[a - 1]; const sonra = T[b + 1];
        const fromOgesi = once && ['from', 'join', 'lateral'].includes(once.lc);
        if (!fromOgesi && sonra && sonra.lc === 'as' && T[b + 2] && T[b + 2].t === 'id') { out.add(`as:${T[b + 2].lc}`); break; }
        if (sonra && KAR_OP.has(sonra.lc) && !(sonra.lc === '=' && once && once.lc === 'set')) {
          const [x, y] = operandSag(b + 2); out.add(karSite(x, y, yuvaAraligi(), i, yerAdi)); break;
        }
        if (once && KAR_OP.has(once.lc)) {
          const [x, y] = operandSol(a - 2); out.add(karSite(x, y, yuvaAraligi(), i, yerAdi)); break;
        }
        if (sonra && (['is', 'in', 'between'].includes(sonra.lc) || (sonra.lc === 'not' && T[b + 2] && ['in', 'like', 'ilike', 'between'].includes(T[b + 2].lc)))) { out.add('kosul'); break; }
        if (once && ['where', 'when', 'and', 'or', 'not', 'on'].includes(once.lc)
            && (!sonra || ['then', 'and', 'or', 'group', 'order', 'limit', 'returning'].includes(sonra.lc) || (sonra.t === 'op' && (sonra.v === ')' || sonra.v === ';')))) { out.add('kosul'); break; }
      } else break;
      // tırman
      const p2 = ust[a];
      if (p2 < 0) break;
      if (op(p2, '[')) { a = (T[p2 - 1] && T[p2 - 1].lc === 'array') ? p2 - 1 : p2; b = sonaUzat(es[p2]); continue; }
      const fad = fonksiyonAdi(p2);
      const araliklar = argAraliklari(T, es, p2);
      const k = araliklar.findIndex(([x, y]) => a >= x && a <= y);
      if (fad && s.fonk.has(fad)) {
        let imza;
        try { imza = fonksiyonImzasi(fad, araliklar.length); } catch (e) { hatalar.push(`${yerAdi}: ${e.message}`); break; }
        const prm = imza[k];
        const d = dogrudan(araliklar[k][0], araliklar[k][1], i);
        if (d && d.tip) turKarsilastir(d.tip, prm.tip, `${yerAdi} → ${fad}.${prm.ad}`);
        out.add(`${d ? '' : '~'}fn:${fad}.${prm.ad}`);
        break;
      }
      if (fad === 'jsonb_build_object' || fad === 'json_build_object') {
        if (k % 2 === 1) {
          const [ka, kb] = araliklar[k - 1];
          if (ka === kb && T[ka].t === 'str') out.add(`${dogrudan(araliklar[k][0], araliklar[k][1], i) ? '' : '~'}json:${T[ka].v}`);
          else hatalar.push(`${yerAdi}: jsonb_build_object anahtarı sabit değil`);
        }
        a = p2 - 1; b = sonaUzat(es[p2]); continue;
      }
      if (fad === 'unnest') {
        const z = es[p2];
        if (T[z + 1] && T[z + 1].lc === 'as' && T[z + 2] && T[z + 2].t === 'id' && op(z + 3, '(') && T[z + 4]) out.add(`~as:${T[z + 4].lc}`);
        break;
      }
      if (fad) { a = p2 - 1; b = sonaUzat(es[p2]); continue; }
      // adsız parantez: gruplama ise tırman; liste / values / in / CTE gövdesi ise dur. Alt sorgu yalnız bir
      // fonksiyon argümanıysa (ör. log_event(…, (select … from f($5) as v), …)) değer oraya akar → tırman.
      const altSorgu = T[p2 + 1] && ['select', 'with'].includes(T[p2 + 1].lc);
      const argKonumu = T[p2 - 1] && T[p2 - 1].t === 'op' && (T[p2 - 1].v === ',' || T[p2 - 1].v === '(') && ust[p2] >= 0 && fonksiyonAdi(ust[p2]);
      if (altSorgu && !argKonumu) break;
      if (!altSorgu && (araliklar.length !== 1 || (T[p2 - 1] && ['values', 'in', 'as', 'exists', 'any', 'all', 'conflict'].includes(T[p2 - 1].lc)))) break;
      a = p2; b = sonaUzat(es[p2]);
    }
    return out;
  };

  for (let i = 0; i < T.length; i++) {
    const t = T[i];
    if (t.t === 'yuva') {
      const y = yuvaBul(t.v);
      const yer = /^\d+$/.test(t.v) ? `$${t.v}` : `{{${t.v}}}`;
      const siteler = sitelerHesapla(i, yer);
      if (!/^\d+$/.test(t.v) && !t.tirnakli && !siteler.size) siteler.add('sql-parcasi');
      if (!siteler.size) siteler.add('ifade');
      for (const x of siteler) y.siteler.add(x);
    } else if (t.t === 'str' && /⟦g\d+⟧/.test(t.v)) {
      const dis = sitelerHesapla(i, 'gömülü dize');
      for (const m of t.v.matchAll(/⟦(g\d+)⟧/g)) {
        const anahtar = new RegExp(`"([^"]+)"\\s*:\\s*"?⟦${m[1]}⟧`).exec(t.v);
        const y = yuvaBul(m[1]);
        for (const x of (dis.size ? dis : ['ifade'])) y.siteler.add(`~${x.replace(/^~/, '')}${anahtar ? '›' + anahtar[1] : ''}`);
      }
    }
  }
  // {{ }} SQL yorumunun içindeyse n8n yine çözer ama SQL'e etkisi yoktur
  for (const g of gomulu) { const y = yuvaBul(g.id); if (!y.siteler.size) y.siteler.add('yorum-ici'); }
  return {
    islem,
    yuvalar: yuvalar.map((y) => [y.ifade, y.siteler.size ? [...y.siteler].sort().join(' · ') : '(sorguda kullanılmıyor)']),
    hatalar,
  };
}

// operation update / upsert / insert: n8n sütun eşlemesi
function islemAnalizi(node, islem) {
  const p = node.parameters; const hatalar = [];
  const tablo = p.table && (p.table.value || p.table);
  const sutunlar = sema().tablo.get(tablo);
  if (!sutunlar) return { islem, yuvalar: [], hatalar: [`'${tablo}' tablosu şemada yok`] };
  const kol = p.columns || {};
  const yuvalar = [];
  if (kol.mappingMode === 'defineBelow') {
    for (const [c, e] of Object.entries(kol.value || {})) {
      if (!sutunlar.has(c)) hatalar.push(`${islem} ${tablo}: '${c}' sütunu şemada yok`);
      yuvalar.push([e, `col:${tablo}.${c}`]);
    }
  } else if (kol.mappingMode === 'autoMapInputData') {
    yuvalar.push(['(girdi alanları ad ad eşlenir)', `col:${tablo}.*`]);
  } else hatalar.push(`bilinmeyen sütun eşleme kipi '${kol.mappingMode}'`);
  for (const c of [].concat(p.updateKey || [], kol.matchingColumns || [])) {
    if (!sutunlar.has(c)) hatalar.push(`${islem} ${tablo}: anahtar '${c}' şemada yok`);
    yuvalar.push([`(eşleme anahtarı ${c})`, `kar:${tablo}.${c}`]);
  }
  return { islem, yuvalar, hatalar };
}

// ── migration sabitleri ──────────────────────────────────────────────────────
// Nesne (fonksiyon · görünüm · indeks) başına, metin sırasıyla:
//   sure:  interval '…' ve interval parametrelerinin varsayılanı
//   esik:  p_simdi'ye göre her karşılaştırma (pencere / eşik)
//   liste: [not] in ('…', …)
//   desen: [not] like '…'
//   esit:  <ifade> = / <> '…'
export function sqlSabitleri(sqlMetni) {
  const T = sozcukle(sqlMetni);
  const { es } = yapi(T);
  const metin = (a, b) => {
    let s = '';
    for (let i = a; i <= b; i++) {
      const t = T[i]; const v = t.t === 'str' ? `'${t.v.replace(/'/g, "''")}'` : t.t === 'id' ? t.lc : t.v;
      const bitisik = i === a || ['(', '[', '.', '::'].includes(T[i - 1].v) || [')', ']', ',', '.', '::', '['].includes(t.v)
        || (t.v === '(' && T[i - 1].t === 'id' && !ANAHTAR.has(T[i - 1].lc));
      s += (bitisik ? '' : ' ') + v;
    }
    return s;
  };
  const operandSolu = (j) => { // j'de biten operandın başı
    let a = j;
    if (T[a].t === 'op' && T[a].v === ')') { a = es[a]; if (T[a - 1] && T[a - 1].t === 'id' && !ANAHTAR.has(T[a - 1].lc)) a--; }
    else if (T[a].t === 'str' && (T[a - 1].v === '->>' || T[a - 1].v === '->')) return operandSolu(a - 2);
    else if (T[a].t === 'id' && T[a - 1] && T[a - 1].v === '.') a -= 2;
    return a;
  };
  const operandSonu = (i) => { // p_simdi [- p_x | - interval '…']
    let b = i;
    if (T[b + 1] && T[b + 1].v === '-') { b += 2; if (T[b].lc === 'interval') b += 1; }
    return b;
  };
  const sonuc = {};
  let nesne = '(dosya başı)';
  for (let i = 0; i < T.length; i++) {
    const t = T[i];
    if (t.lc === 'create') {
      let j = i + 1;
      if (T[j].lc === 'or' && T[j + 1].lc === 'replace') j += 2;
      if (T[j].lc === 'unique') j++;
      if (['function', 'view', 'index'].includes(T[j].lc)) {
        let k = j + 1; if (T[k].lc === 'if' && T[k + 1].lc === 'not' && T[k + 2].lc === 'exists') k += 3;
        nesne = `${T[j].lc} ${adAtla(T, k)[0]}`;
        if (T[j].lc === 'function') { // interval parametrelerinin varsayılanı
          const p0 = adAtla(T, k)[1];
          for (const [a, b] of argAraliklari(T, es, p0)) {
            const d = T.slice(a, b + 1).findIndex((x) => x.lc === 'default');
            if (d > 0 && T[a + 1].lc === 'interval') (sonuc[nesne] ||= []).push(`sure: ${T[a].lc} varsayılan ${metin(a + d + 1, b)}`);
          }
        }
      }
      continue;
    }
    const ekle = (s) => (sonuc[nesne] ||= []).push(s);
    if (t.lc === 'interval' && T[i + 1] && T[i + 1].t === 'str') {
      // yalnız esik dışındakiler (esik içindekiler esik satırında görünür)
      let k = i - 1; while (k > 0 && !(T[k].lc === 'p_simdi')) { if (T[k].v === ',' || ANAHTAR.has(T[k].lc) || T[k].v === '(') break; k--; }
      if (T[k] && T[k].lc === 'p_simdi') continue;
      ekle(`sure: ${metin(Math.max(0, i - 3), i + 1)}`);
      continue;
    }
    if (t.lc === 'p_simdi' && T[i - 1] && ['<', '>', '<=', '>=', '='].includes(T[i - 1].v)) {
      const a = operandSolu(i - 2); const b = operandSonu(i);
      ekle(`esik: ${metin(a, b)}`);
      continue;
    }
    if ((t.lc === 'in' || (t.lc === 'not' && T[i + 1] && T[i + 1].lc === 'in')) && T[i + (t.lc === 'not' ? 2 : 1)].v === '(') {
      const p0 = i + (t.lc === 'not' ? 2 : 1);
      const ar = argAraliklari(T, es, p0);
      if (ar.length && ar.every(([a, b]) => a === b && T[a].t === 'str')) {
        const a = operandSolu(i - 1);
        ekle(`liste: ${metin(a, i - 1)} ${t.lc === 'not' ? 'not in' : 'in'} (${ar.map(([x]) => `'${T[x].v}'`).join(', ')})`);
        i = es[p0];
      }
      continue;
    }
    if ((t.lc === 'like' || t.lc === 'ilike') && T[i + 1] && T[i + 1].t === 'str') {
      const neg = T[i - 1].lc === 'not';
      const a = operandSolu(i - (neg ? 2 : 1));
      ekle(`desen: ${metin(a, i + 1)}`);
      continue;
    }
    if ((t.v === '=' || t.v === '<>') && T[i + 1] && T[i + 1].t === 'str' && T[i - 1]) {
      const a = operandSolu(i - 1);
      ekle(`esit: ${metin(a, i + 1)}`);
    }
  }
  return sonuc;
}
