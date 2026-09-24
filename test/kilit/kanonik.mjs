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
    `# kanonik: ${KANONIK_SURUM}`,
    `# hariç: ${HARIC_OZET}`,
  ];
  for (const y of KILITLI) for (const [a, h] of dosyaOzetleri(y, metinler[y])) satirlar.push(`${h}  ${a}`);
  return satirlar.join('\n') + '\n';
}

export function kilidiAyristir(metin) {
  const baslik = {}; const ozet = new Map(); const bozuk = [];
  for (const satir of metin.split('\n')) {
    if (!satir.trim()) continue;
    const b = satir.match(/^# (kanonik|hariç): (.*)$/);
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
