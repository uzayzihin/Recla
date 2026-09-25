// =============================================================================
// TESLİM BEKÇİSİ · TAM KİLİT — kanonik biçim + sha256 özet. Yan etkisi yok (yalnız dışa aktarım).
//   test/teslim-kilit.test.mjs  → kilit dosyasıyla karşılaştırır (fark = KIRMIZI)
//   tools/teslim-kilidi.mjs     → kilit dosyasını ÜRETİR (elle sha yazılmaz)
//
// Neden (24 Eyl, PR #50 3. tur bağımsız sınama): anlamsal kilit (Postgres eşleme 56/56 · IF/Switch 32/32 ·
// 0077 sabitleri · olay tipleri) önceki 10 mutasyonu kapattı, 19 YENİ türü görmedi: devre dışı düğüm, SQL
// içi aritmetik (* 7, * 2, / 60), 'is null' ↔ 'is not null', Code düğümü sabitleri, HTTP adresi /
// batchInterval / kimlik bilgisi id'si, bağlantılar, JS listeleri, sıralama yönü, cron. Türleri tek tek
// kovalamak bitmez (şef kararı, 4. tur; ders lX9YlG3M "STOP WHEN: verify passes OR 8 tries"). Bu yüzden
// aşağıdaki 4 dosyanın TAMAMI kilitli; yalnız n8n'in insan kararı olmadan değiştirdiği alanlar hariç.
//
// KANONİK BİÇİM
//   JSON akış: ayrıştır → HARİÇ alanları çıkar → position yerine DAL SIRASI ekle → anahtarları derin sırala
//              → JSON.stringify. Dizilerin (nodes, connections, queryReplacement …) sırası KORUNUR.
//              Böylece girinti, anahtar sırası, \u kaçışı, sayı yazımı (1.0 = 1) fark yaratmaz.
//   SQL:       satır sonu normalize (CRLF / CR → LF). Başka hiçbir şey değişmez; her bayt kilitli.
//
// KAPSAM · 0077 NESNELERİ BAŞKA GÖÇTE (5. tur, aşağıda GOC_*): kilit 0077'nin baytlarını tutar ama Postgres'te
// son sözü SON göç söyler. 4. tur sınamasında (S07 · S08) yeni bir 0078 resend_bekci_raporu'nu `create or
// replace` ile yeniden tanımladı: kilit ve anlamsal katman yeşil kaldı, veritabanındaki tanım değişti
// (pg_get_functiondef ile ölçüldü). Bu yüzden 0077'nin tanımladığı nesnelerin adları 0077'den OTOMATİK çıkarılır;
// supabase/migrations/ altında başka bir dosya bunlardan birini create / replace / alter / drop / grant / revoke
// ediyorsa KIRMIZI. Bilinçli ise GOC_IZINLERI tablosuna gerekçeyle girilir ve kilit dosyası --yaz ile yenilenir.
// =============================================================================
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const KOK = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
export const KILIT_DOSYASI = 'test/kilit/teslim-bekcisi.sha256';
export const KANONIK_SURUM = 'v1';

// Kilitli dosyalar (depo köküne göre). Liste değişirse kilit dosyasının başlığı da değişir → KIRMIZI.
export const KILITLI = [
  'n8n-workflows/mail-bounce.json',
  'n8n-workflows/resend-bekci.json',
  'n8n-workflows/resend-geriye-donuk.json',
  'supabase/migrations/0077_teslim_bekcisi.sql',
];

// ── HARİÇ ALANLAR — her biri gerekçeli; liste kilit dosyasının başlığına yazılır (gevşetmek = kilit farkı) ──
// Hariç OLMAYAN her şey kilitli: disabled · parameters (jsCode, query, url, batching, rule …) · credentials
// (id VE ad) · typeVersion · onError · notes · sticky metni · connections (sırasıyla) · settings · name ·
// meta.description · nodes dizisinin sırası · pinData / tags / active (varsa).
export const HARIC = [
  {
    alan: 'akış.id',
    gerekce: "n8n örneği içe aktarırken / oluştururken atar. Ölçüldü (24 Eyl): mail-bounce.json'da var, resend-bekci ve " +
      'resend-geriye-donuk\'ta yok; depoda bu kimliğe başka hiçbir dosya başvurmuyor (grep: yalnız kendi dosyası).',
  },
  {
    alan: 'akış.meta.instanceId',
    gerekce: 'dışa aktaran n8n örneğinin kimliği; editörden indirme çıktısına kendiliğinden eklenir (ölçüldü 24 Eyl: ' +
      'api.n8n.io şablon 1750 → meta = {instanceId}). meta\'nın geri kalanı (description, version) insan yazısıdır, kilitli. ' +
      'instanceId çıkınca meta boş kalırsa meta yok sayılır.',
  },
  {
    alan: 'düğüm.id',
    gerekce: "n8n'in düğüm kimliği (yapıştırma / çoğaltmada yeniden üretilir). Motor düğümü ADIYLA bulur: connections " +
      "anahtar ve hedefleri ad, ifadeler $('Ad'). Ölçüldü (24 Eyl): 3 akıştaki 35 düğüm kimliğinin her biri dosyada tam " +
      '1 kez, kendi id alanında geçiyor.',
  },
  {
    alan: 'düğüm.position → dal sırası',
    gerekce: 'tuval yeri; düğüm sürüklenince değişir. Motorun okuduğu tek etkisi v1 yürütme sırası: "n8n orders the ' +
      'branches based on their position on the canvas" (docs.n8n.io, Understand execution order; 3 akışta ' +
      'settings.executionOrder = v1). Bu yüzden position yerine DAL SIRASI kilitlenir: 2+ farklı hedefi olan her düğümün ' +
      'hedefleri (y, sonra x) sırasıyla. Sürüklemek yeşil; kardeş dalların sırasını çevirmek kırmızı.',
  },
  {
    alan: 'düğüm.webhookId (yalnız sabit path\'li Webhook düğümü)',
    gerekce: "n8n'in Webhook düğümüne verdiği kimlik; path sabitse adres path'ten gelir (ölçüldü 24 Eyl: mail-bounce " +
      "path 'resend-bounce'; canlıdan dışa aktarılmış 3 webhook'ta webhookId = path). path boş, ifade (=) ya da " +
      "':değişken'li ise webhookId adresin parçası olabilir: o durumda HARİÇ DEĞİL, kilitli. path'in kendisi kilitli.",
  },
];
export const HARIC_OZET = HARIC.map((h) => h.alan).join(' · ');

// ── 0077 NESNELERİ BAŞKA GÖÇTE · kilit tablosu ───────────────────────────────────────────────────────────────
// 0077'nin create ettiği nesnelere (fonksiyon · görünüm · tablo · indeks · tür …) 0077 dışında bir göç dokunursa
// KIRMIZI. Bilinçli bir değişiklikse buraya { dosya, nesne, gerekce } girilir (dosya depo köküne göre, nesne
// 0077'deki adıyla, gerekçe ölçüme dayalı ve 80+ karakter), sonra `node tools/teslim-kilidi.mjs --yaz`: izin
// listesi kilit dosyasının başlığına yazılır, yani izin eklemek kilit farkı doğurur ve AYNI PR'da görünür.
export const GOC_KLASORU = 'supabase/migrations';
export const GOC_0077 = 'supabase/migrations/0077_teslim_bekcisi.sql';
export const GOC_IZINLERI = [
  {
    dosya: 'supabase/migrations/0080_bekci_yanlis_alarm.sql',
    nesne: 'resend_bekci_raporu',
    gerekce: "25 Eyl 04:00 ilk canlı koşu (n8n yürütme 621) iki yanlış alarm verdi: 3 × domain.updated (warn, BILINEN tip; " +
      "bildirim.recla.app DNS doğrulama adımları) 'teslim sorunu' sayıldı; 'webhook kırık' tek kaydı (teshis.notified 24 Eyl " +
      "14:35Z, send.recla.app) webhook'un ilk olayından (18:10:31Z) önceydi, aynı pencerede 3 e-postanın sent+delivered olayı " +
      "gelmişti. 0080 yalnız bu fonksiyonu değiştirir (imza aynı): sorun_o error/critical ya da ham_tip; bizim ilk olaydan sonrası. " +
      "Sınama 41-44 (0077 ile KIRMIZI 5 = 41-44 + 21 · 0080 ile YEŞİL), 21-22 fikstürü ilk olaydan sonraya alındı (21 bu fikstürle 0077'de kırmızı).",
  },
];
export const GOC_IZNI_OZET = GOC_IZINLERI.length
  ? GOC_IZINLERI.map((z) => `${z.dosya} → ${z.nesne}`).join(' · ')
  : '(yok)';

// SQL yorumlarını (-- satır · /* */ iç içe) aynı uzunlukta boşlukla değiştirir; satır sonları ve satır
// numaraları korunur. Tırnaklı metin ('…' · E'…' · "…") olduğu gibi kalır: `execute 'drop view …'` gibi dinamik
// SQL de görünsün. $$ gövdeleri kod sayılır (fonksiyon gövdesindeki yorum da yorumdur); dolar işareti saydamdır.
export function sqlYorumsuz(metin) {
  const c = [...metin];
  const bosalt = (i, j) => { for (let k = i; k < j; k++) if (c[k] !== '\n') c[k] = ' '; };
  let i = 0;
  while (i < c.length) {
    const ch = c[i]; const sonraki = c[i + 1];
    if (ch === '-' && sonraki === '-') {
      let j = i; while (j < c.length && c[j] !== '\n') j++;
      bosalt(i, j); i = j;
    } else if (ch === '/' && sonraki === '*') {
      let j = i + 2; let derinlik = 1;
      while (j < c.length && derinlik > 0) {
        if (c[j] === '/' && c[j + 1] === '*') { derinlik++; j += 2; } else if (c[j] === '*' && c[j + 1] === '/') { derinlik--; j += 2; } else j++;
      }
      bosalt(i, j); i = j;
    } else if (ch === "'") {
      const e = /[eE]/.test(c[i - 1] || '') && !/[\w$]/.test(c[i - 2] || '');
      let j = i + 1;
      while (j < c.length) {
        if (e && c[j] === '\\') { j += 2; continue; }
        if (c[j] === "'") { if (c[j + 1] === "'") { j += 2; continue; } break; }
        j++;
      }
      i = j + 1;
    } else if (ch === '"') {
      let j = i + 1;
      while (j < c.length) { if (c[j] === '"') { if (c[j + 1] === '"') { j += 2; continue; } break; } j++; }
      i = j + 1;
    } else i++;
  }
  return c.join('');
}

// Postgres tırnaksız tanımlayıcıyı yalnız ASCII A-Z için küçültür; tırnaklı olan birebirdir. toLowerCase değil:
// o, ASCII dışı harfleri de katlar (Recla/CLAUDE.md §2), Postgres katlamaz.
const pgAd = (tirnakli, ad) => (tirnakli ? ad : ad.replace(/[A-Z]/g, (h) => String.fromCharCode(h.charCodeAt(0) + 32)));
const AD = String.raw`[A-Za-z_\u0080-\uffff][\w$\u0080-\uffff]*`;
// isteğe bağlı şema öneki + ad; adlı gruplar: q = tırnak ("" ya da "), ad = nesne adı
const NITELIKLI = String.raw`(?:(?:"[^"]*"|${AD})\s*\.\s*)?(?<q>"?)(?<ad>${AD})\k<q>(?![\w$\u0080-\uffff])`;
const TUR = 'function|procedure|routine|view|table|index|sequence|type|aggregate|domain|trigger|policy|rule';
const TUR_ADI = { function: 'fonksiyon', procedure: 'prosedür', view: 'görünüm', table: 'tablo', index: 'indeks',
  sequence: 'dizi', type: 'tür', aggregate: 'toplama', domain: 'alan türü', trigger: 'tetik', policy: 'politika', rule: 'kural' };
// create [or replace] [unique|materialized|temp …] TÜR [concurrently] [if not exists] AD
const CREATE_HEDEF = String.raw`\bcreate\s+(?:or\s+replace\s+)?(?:(?:unique|materialized|temp|temporary|unlogged|recursive|global|local|constraint)\s+)*(?<tur>${TUR})\s+(?:concurrently\s+)?(?:if\s+not\s+exists\s+)?${NITELIKLI}`;
// alter [materialized] TÜR [if exists] [only] AD
const ALTER_HEDEF = String.raw`\balter\s+(?:materialized\s+|foreign\s+)?(?<tur>${TUR})\s+(?:if\s+exists\s+)?(?:only\s+)?${NITELIKLI}`;
// ';'a kadar süren ifadeler: drop (liste olabilir) · grant · revoke → ifadedeki her ad;
// trigger / policy / rule → yalnız bağlandığı nesne (on AD · to AD)
const LISTE_BASI = String.raw`\b(?:drop\s+(?:materialized\s+|foreign\s+)?(?:${TUR})|grant|revoke)\b`;
const BAGLI_BASI = String.raw`\b(?:create\s+(?:or\s+replace\s+)?(?:constraint\s+)?(?:trigger|rule|policy)|alter\s+(?:trigger|rule|policy))\b`;

const satirNo = (metin, i) => metin.slice(0, i).split('\n').length;
const ifadeParcasi = (metin, i) => metin.slice(i, metin.indexOf(';', i) === -1 ? metin.length : metin.indexOf(';', i));

// 0077'nin tanımladığı nesneler, 0077'nin kendi metninden: [{ tur, ad }] (yorumlar hariç; ROLLBACK yorumu sayılmaz).
export function nesneler0077(metin) {
  const t = sqlYorumsuz(kanonikSql(metin));
  const sonuc = [];
  for (const m of t.matchAll(new RegExp(CREATE_HEDEF, 'gi'))) {
    const tur = pgAd(false, m.groups.tur); const ad = pgAd(m.groups.q === '"', m.groups.ad);
    if (ad === 'on') continue; // adsız indeks: create index on …
    if (!sonuc.some((n) => n.ad === ad)) sonuc.push({ tur, ad });
  }
  return sonuc;
}

// supabase/migrations/ altındaki (alt klasörler dahil) 0077 DIŞINDAKİ her dosya: { yol: metin }.
export function digerGocler(kok = KOK) {
  const sonuc = {};
  const gez = (goreli) => {
    for (const g of fs.readdirSync(path.join(kok, goreli), { withFileTypes: true })) {
      const y = `${goreli}/${g.name}`;
      if (g.isDirectory()) gez(y);
      else if (y !== GOC_0077) sonuc[y] = fs.readFileSync(path.join(kok, y), 'utf8');
    }
  };
  gez(GOC_KLASORU);
  return sonuc;
}

// Başka göçte 0077 nesnesine dokunan ifadeler; dosya + nesne başına bir satır. Boş dizi = yeşil.
// Sayılmaz: comment on (yalnız açıklama metni) · nesneyi çağıran / okuyan ifade (select · perform · from · join).
export function gocIhlalleri(nesneler, gocler, izinler = GOC_IZINLERI) {
  const adlar = new Map(nesneler.map((n) => [n.ad, n.tur]));
  const bulunan = new Map(); // dosya + nesne → { dosya, nesne, t, konumlar }
  const herAd = new RegExp(String.raw`(?<![\w$\u0080-\uffff])(?<q>"?)(?<ad>${AD})\k<q>`, 'g');
  const bagli = new RegExp(String.raw`\b(?:on|to)\s+${NITELIKLI}`, 'gi');
  for (const [dosya, ham] of Object.entries(gocler)) {
    const t = sqlYorumsuz(kanonikSql(ham));
    const ekle = (ad, i) => {
      if (!adlar.has(ad) || izinler.some((z) => z.dosya === dosya && z.nesne === ad)) return;
      const k = JSON.stringify([dosya, ad]);
      if (!bulunan.has(k)) bulunan.set(k, { dosya, nesne: ad, t, konumlar: new Set() });
      bulunan.get(k).konumlar.add(i);
    };
    for (const kalip of [CREATE_HEDEF, ALTER_HEDEF]) {
      for (const m of t.matchAll(new RegExp(kalip, 'gi'))) ekle(pgAd(m.groups.q === '"', m.groups.ad), m.index);
    }
    for (const m of t.matchAll(new RegExp(LISTE_BASI, 'gi'))) {
      for (const a of ifadeParcasi(t, m.index).matchAll(herAd)) ekle(pgAd(a.groups.q === '"', a.groups.ad), m.index);
    }
    for (const m of t.matchAll(new RegExp(BAGLI_BASI, 'gi'))) {
      for (const a of ifadeParcasi(t, m.index).matchAll(bagli)) ekle(pgAd(a.groups.q === '"', a.groups.ad), m.index);
    }
  }
  return [...bulunan.values()].map((b) => ({ ...b, konumlar: [...b.konumlar].sort((x, y) => x - y) }))
    .sort((a, b) => a.dosya.localeCompare(b.dosya) || a.konumlar[0] - b.konumlar[0])
    .map((b) => {
      const satirlar = [...new Set(b.konumlar.map((i) => satirNo(b.t, i)))];
      const ifade = ifadeParcasi(b.t, b.konumlar[0]).replace(/\s+/g, ' ').trim().slice(0, 110);
      return `${b.dosya}: 0077 nesnesi ${b.nesne} (${TUR_ADI[adlar.get(b.nesne)] || adlar.get(b.nesne)}) başka göçte değişiyor: ` +
        'bilinçliyse kilit tablosuna gerekçeyle ekle (test/kilit/kanonik.mjs → GOC_IZINLERI { dosya, nesne, gerekce }, ' +
        `sonra node tools/teslim-kilidi.mjs --yaz)\n    satır ${satirlar.join(' · ')} · ilk ifade: ${ifade}`;
    });
}

// Kilit tablosunun kendisi geçerli mi: her izin var olan bir dosyaya ve 0077 nesnesine bağlı, gerekçesi ölçülü.
export function gocIzniSorunlari(nesneler, gocler, izinler = GOC_IZINLERI) {
  const s = [];
  for (const z of izinler) {
    if (!gocler[z.dosya]) s.push(`GOC_IZINLERI: ${z.dosya} supabase/migrations/ altında 0077 dışı bir dosya değil`);
    if (!nesneler.some((n) => n.ad === z.nesne)) s.push(`GOC_IZINLERI: ${z.nesne} 0077'nin tanımladığı bir nesne değil`);
    if (!(typeof z.gerekce === 'string' && z.gerekce.length >= 80)) s.push(`GOC_IZINLERI: ${z.dosya} → ${z.nesne} gerekçesi 80 karakterden kısa`);
  }
  return s;
}

// Tek çağrı: şimdiki depo için göç kuralının bütün kırmızıları (test ve tools/teslim-kilidi.mjs aynı işi yapar).
export function gocDenetimi(kok = KOK) {
  const nesneler = nesneler0077(fs.readFileSync(path.join(kok, GOC_0077), 'utf8'));
  const gocler = digerGocler(kok);
  return { nesneler, gocler, farklar: [...gocIzniSorunlari(nesneler, gocler), ...gocIhlalleri(nesneler, gocler)] };
}

// ── yardımcılar ──
export const sha256 = (metin) => crypto.createHash('sha256').update(metin, 'utf8').digest('hex');

export function sirali(x) {
  if (Array.isArray(x)) return x.map(sirali);
  if (x && typeof x === 'object') return Object.fromEntries(Object.keys(x).sort().map((k) => [k, sirali(x[k])]));
  return x;
}
const kanonikMetin = (x) => JSON.stringify(sirali(x));

export function sabitYolluWebhook(n) {
  const p = n?.parameters?.path;
  return n?.type === 'n8n-nodes-base.webhook' && typeof p === 'string' && p.trim() !== '' && !p.startsWith('=') && !p.includes(':');
}

// v1 yürütme sırası: bir düğümün 2+ farklı hedefi (tüm çıkışlar, tüm bağlantı türleri) tuvalde (y, x) sırasıyla koşar.
export function dalSirasi(wf) {
  const konum = new Map((wf.nodes || []).map((n) => [n.name, Array.isArray(n.position) ? n.position : [0, 0]]));
  const sonuc = {};
  for (const [kaynak, turler] of Object.entries(wf.connections || {})) {
    const hedefler = [];
    for (const cikislar of Object.values(turler || {})) {
      for (const dal of cikislar || []) for (const c of dal || []) if (c && !hedefler.includes(c.node)) hedefler.push(c.node);
    }
    if (hedefler.length < 2) continue;
    sonuc[kaynak] = [...hedefler].sort((a, b) => {
      const [ax, ay] = konum.get(a) || [0, 0];
      const [bx, by] = konum.get(b) || [0, 0];
      return ay - by || ax - bx;
    });
  }
  return sonuc;
}

// Akışın kanonik nesnesi (HARİÇ alanlar çıkmış, dal sırası eklenmiş). Girdiyi değiştirmez.
export function kanonikAkis(wfGirdi) {
  const wf = JSON.parse(JSON.stringify(wfGirdi));
  const dal = dalSirasi(wf);
  delete wf.id;
  if (wf.meta && typeof wf.meta === 'object' && !Array.isArray(wf.meta)) {
    delete wf.meta.instanceId;
    if (Object.keys(wf.meta).length === 0) delete wf.meta;
  }
  for (const n of wf.nodes || []) {
    delete n.id;
    delete n.position;
    if (sabitYolluWebhook(n)) delete n.webhookId;
  }
  wf['⟨dal sırası⟩'] = dal;
  return sirali(wf);
}

export const kanonikSql = (metin) => metin.replace(/\r\n?/g, '\n');

// Tanı parçaları: kırmızıda HANGİ bölümün değiştiğini söylemek için (karar dosya düzeyindeki özettedir).
function akisParcalari(k) {
  const { nodes = [], connections = {}, '⟨dal sırası⟩': dal, ...ust } = k;
  const p = [
    ['akış (ad · ayarlar · meta · üst alanlar)', ust],
    ['bağlantılar', connections],
    ['dal sırası', dal],
    ['düğüm sırası', nodes.map((n) => n.name)],
  ];
  const sayac = {};
  for (const n of nodes) {
    sayac[n.name] = (sayac[n.name] || 0) + 1;
    p.push([`düğüm: ${n.name}${sayac[n.name] > 1 ? ` #${sayac[n.name]}` : ''}`, n]);
  }
  return p.map(([e, x]) => [e, sha256(kanonikMetin(x))]);
}

// SQL bölümleri '-- ── N · başlık ───' satırlarından bölünür (0077'nin kendi düzeni); öncesi 'baş'.
function sqlParcalari(metin) {
  const parca = [['baş', []]];
  for (const satir of metin.split('\n')) {
    const m = satir.match(/^--\s*──\s*(.*?)\s*─*\s*$/);
    if (m) parca.push([`bölüm ${m[1]}`, []]);
    parca[parca.length - 1][1].push(satir);
  }
  const say = {};
  return parca.map(([e, s]) => { say[e] = (say[e] || 0) + 1; return [say[e] > 1 ? `${e} #${say[e]}` : e, sha256(s.join('\n'))]; });
}

// Bir dosyanın özetleri: [[anahtar, sha]] — ilki dosyanın kendisi (KARAR), gerisi tanı parçaları.
export function dosyaOzetleri(yol, metin) {
  if (yol.endsWith('.json')) {
    const k = kanonikAkis(JSON.parse(metin));
    return [[yol, sha256(JSON.stringify(k))], ...akisParcalari(k).map(([e, h]) => [`${yol} § ${e}`, h])];
  }
  const s = kanonikSql(metin);
  return [[yol, sha256(s)], ...sqlParcalari(s).map(([e, h]) => [`${yol} § ${e}`, h])];
}

export function dosyalariOku(kok = KOK) {
  return Object.fromEntries(KILITLI.map((y) => [y, fs.readFileSync(path.join(kok, y), 'utf8')]));
}

// Kilit dosyasının tam metni (üretici bunu yazar; test bunu mevcut dosyayla karşılaştırır).
export function kilitMetni(metinler) {
  const satirlar = [
    '# TESLİM BEKÇİSİ · TAM KİLİT — kanonik özetler (sha256). ELLE YAZILMAZ.',
    '# Üret:    node tools/teslim-kilidi.mjs --yaz      Denetle: node tools/teslim-kilidi.mjs',
    '# Biçim ve hariç alanların gerekçesi: test/kilit/kanonik.mjs · test: test/teslim-kilit.test.mjs',
    '# Bilinçli değişiklikte bu dosya AYNI PR\'da güncellenir ve PR gövdesine gerekçe yazılır.',
    '# Karar dosya satırındadır; "§" satırları kırmızıda hangi bölümün değiştiğini gösteren tanıdır.',
    '# "göç izni": 0077 nesnesine 0077 dışındaki bir göçte dokunma izinleri (tablo: test/kilit/kanonik.mjs → GOC_IZINLERI).',
    `# kanonik: ${KANONIK_SURUM}`,
    `# hariç: ${HARIC_OZET}`,
    `# göç izni: ${GOC_IZNI_OZET}`,
  ];
  for (const y of KILITLI) for (const [a, h] of dosyaOzetleri(y, metinler[y])) satirlar.push(`${h}  ${a}`);
  return satirlar.join('\n') + '\n';
}

export function kilidiAyristir(metin) {
  const baslik = {}; const ozet = new Map(); const bozuk = [];
  for (const satir of metin.split('\n')) {
    if (!satir.trim()) continue;
    const b = satir.match(/^# (kanonik|hariç|göç izni): (.*)$/);
    if (b) { baslik[b[1]] = b[2]; continue; }
    if (satir.startsWith('#')) continue;
    const m = satir.match(/^([0-9a-f]{64}) {2}(.+)$/);
    if (m) ozet.set(m[2], m[1]); else bozuk.push(satir);
  }
  return { baslik, ozet, bozuk };
}

// Kayıtlı kilit ile şimdiki dosyalar arasındaki farklar (boş dizi = yeşil). Her fark bir dosyayı adıyla söyler.
export function kilitFarklari(metinler, kayitliMetin) {
  const k = kilidiAyristir(kayitliMetin);
  const farklar = [];
  const duzelt = "bilinçsizse değişikliği geri al; BİLİNÇLİ değişiklikse `node tools/teslim-kilidi.mjs --yaz` ile " +
    `${KILIT_DOSYASI}'yı AYNI PR'da güncelle ve PR gövdesine gerekçe yaz (hangi dosya, ne değişti, neden).`;
  if (k.baslik.kanonik !== KANONIK_SURUM) farklar.push(`kilit dosyası: kanonik sürüm '${k.baslik.kanonik}', beklenen '${KANONIK_SURUM}' → ${duzelt}`);
  if (k.baslik['hariç'] !== HARIC_OZET) farklar.push(`kilit dosyası: hariç alan listesi değişti\n    kilit: ${k.baslik['hariç']}\n    kod:   ${HARIC_OZET}\n    → hariç alanı genişletmek kilidi gevşetir; ${duzelt}`);
  if (k.baslik['göç izni'] !== GOC_IZNI_OZET) farklar.push(`kilit dosyası: 0077 göç izni listesi değişti\n    kilit: ${k.baslik['göç izni'] ?? '(satır yok)'}\n    kod:   ${GOC_IZNI_OZET}\n    → 0077 nesnesine başka göçte dokunma izni kilidi gevşetir; ${duzelt}`);
  for (const s of k.bozuk) farklar.push(`kilit dosyası: okunamayan satır ${JSON.stringify(s)} (elle yazılmış olabilir) → ${duzelt}`);
  const kayitliDosyalar = [...k.ozet.keys()].filter((a) => !a.includes(' § '));
  for (const y of kayitliDosyalar) if (!KILITLI.includes(y)) farklar.push(`${y}: kilitte var, kilitli dosya listesinde yok → ${duzelt}`);
  for (const y of KILITLI) {
    let simdi;
    try { simdi = dosyaOzetleri(y, metinler[y]); } catch (e) { farklar.push(`${y}: okunamadı / ayrıştırılamadı (${e.message})`); continue; }
    const [[, dosyaSha], ...parcalar] = simdi;
    const eski = k.ozet.get(y);
    if (!eski) { farklar.push(`${y}: kilit dosyasında satırı yok → ${duzelt}`); continue; }
    const parcaFark = [];
    for (const [a, h] of parcalar) {
      const e = k.ozet.get(a);
      if (e === undefined) parcaFark.push(`+ ${a.split(' § ')[1]} (yeni)`);
      else if (e !== h) parcaFark.push(`~ ${a.split(' § ')[1]}`);
    }
    for (const a of k.ozet.keys()) if (a.startsWith(`${y} § `) && !parcalar.some(([p]) => p === a)) parcaFark.push(`− ${a.split(' § ')[1]} (kalktı)`);
    if (eski !== dosyaSha) {
      farklar.push(`${y}: KANONİK ÖZET DEĞİŞTİ (kilit ${eski.slice(0, 12)}…, şimdi ${dosyaSha.slice(0, 12)}…)\n` +
        `    değişen bölüm: ${parcaFark.length ? parcaFark.join(' · ') : '(yalnız dosya düzeyi)'}\n    → ${duzelt}`);
    } else if (parcaFark.length) {
      farklar.push(`${y}: dosya özeti aynı ama § satırları tutmuyor (${parcaFark.join(' · ')}) — kilit dosyası elle düzenlenmiş → ${duzelt}`);
    }
  }
  return farklar;
}
