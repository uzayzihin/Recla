// =============================================================================
// S hat DÖNGÜ KURALI denetçisi — n8n akışındaki HER döngüde tavan (koşu sınırı) + durma ölçütü var mı.
// Uzman kuralı: AI Graph Engineering 00-ALTYAZI-yerel.vtt:1885-1888 «We need those boundaries all of the times…
// the stopping criteria alongside with the success criteria» · :2440 «you have to limit the amount of runs».
// Ders Loops For Agentic Systems kareler-ocr.jsonl:710 «SATURATION LIMIT > iteration cap / token budget».
//
// Döngü türleri (bağlantı grafiğinden bulunur, elle işaretlenmez):
//   (a) geri bağlantı (main grafiğinde güçlü bağlı bileşen) · (b) kendini çağırma (executeWorkflow → $workflow.id)
//   (c) Loop Over Items (splitInBatches) bileşeni.
// (a)/(b) için: bileşende ÇIKIŞLI bir IF/Switch (bir dalı döngü dışına) + koşulu tavan alanını okuyor ya da üreticisi
//   tavan alanını okuyor · tavan alanı bir Set düğümünde 1..5 SABİT · 'throw' ile tavanı uygulayan Code düğümü (koşu sınırı).
// (c) için: 'done' çıkışı döngü dışına · girişte Limit (maxItems 1..10).
// Ayrıca: active=false · executionTimeout 1..900 · model düğümünde token tavanı · credential yalnız ADLA (kimlik 0).
// =============================================================================

const TAVAN_ALAN = /\b(tavan_tur|max_deneme)\b/;
const TAVAN_UST = 5;          // model döngüsü: ders 3-4 tur (Loops :544 «three iterations or four iterations»)
const LIMIT_UST = 10;         // öğe döngüsü
const SURE_UST = 900;         // sn
const TOKEN_UST = 4000;

const KOSUL = ['n8n-nodes-base.if', 'n8n-nodes-base.switch'];
// İzinli ağ (KİKS §DR · §DO1): izinli liste TEK yerde yaşar → Robotlar/motor/dis_istek_izinli.json `hatlar.S` (§DR2; dosyayı
// kapı kodunun sahibi değiştirir). Bu sabit yalnız depo içi (CI) AYNASIDIR; s-donguler.test.mjs yerelde aynayı tek kaynağa karşı
// sınar (ayna ⊆ hatlar.S). www.googleapis.com = PageSpeed Insights, A294 için izinli (§DR1, QVxNjMuR ASR:1 · :15).
// Yeni adres: kuyruk satırı → hüküm → liste (§DR3), sonra bu ayna. Google arama sayfası robotla 0 (SWP §4).
// Model çağrısı HTTP düğümüyle değil, n8n kimlik kasasındaki credential'lı model düğümüyle.
export const IZINLI_HOST = new Set(['www.googleapis.com']);
const GOOGLE_ARAMA = /(^|\.)google\.[a-z.]+$/;

function grafik(wf) {
  const komsu = new Map(wf.nodes.map((n) => [n.name, []]));
  for (const [k, c] of Object.entries(wf.connections || {})) {
    (c.main || []).forEach((dal, i) => (dal || []).forEach((h) => komsu.get(k)?.push({ hedef: h.node, dal: i })));
  }
  return komsu;
}

// Tarjan SCC
function bilesenler(komsu) {
  let i = 0; const yig = [], ind = new Map(), low = new Map(), ustte = new Set(), sonuc = [];
  const gez = (v) => {
    ind.set(v, i); low.set(v, i); i++; yig.push(v); ustte.add(v);
    for (const { hedef: w } of komsu.get(v) || []) {
      if (!ind.has(w)) { gez(w); low.set(v, Math.min(low.get(v), low.get(w))); }
      else if (ustte.has(w)) low.set(v, Math.min(low.get(v), ind.get(w)));
    }
    if (low.get(v) === ind.get(v)) {
      const b = []; let w;
      do { w = yig.pop(); ustte.delete(w); b.push(w); } while (w !== v);
      sonuc.push(b);
    }
  };
  for (const v of komsu.keys()) if (!ind.has(v)) gez(v);
  return sonuc;
}

function ulasilan(komsu, bas, ters = false) {
  const t = new Map([...komsu.keys()].map((k) => [k, []]));
  if (ters) for (const [k, l] of komsu) for (const { hedef } of l) t.get(hedef)?.push({ hedef: k });
  const g = ters ? t : komsu;
  const gor = new Set(bas); const kuyruk = [...bas];
  while (kuyruk.length) for (const { hedef } of g.get(kuyruk.shift()) || []) if (!gor.has(hedef)) { gor.add(hedef); kuyruk.push(hedef); }
  return gor;
}

export function donguleriBul(wf) {
  const komsu = grafik(wf);
  const ad = new Map(wf.nodes.map((n) => [n.name, n]));
  const donguler = [];
  for (const b of bilesenler(komsu)) {
    const kendine = b.length === 1 && (komsu.get(b[0]) || []).some((e) => e.hedef === b[0]);
    if (b.length > 1 || kendine) {
      const sib = b.find((x) => ad.get(x).type === 'n8n-nodes-base.splitInBatches');
      donguler.push({ tur: sib ? 'oge' : 'geri', govde: new Set(b), sib });
    }
  }
  for (const n of wf.nodes) {
    if (n.type !== 'n8n-nodes-base.executeWorkflow') continue;
    if (!String(n.parameters?.workflowId?.value ?? n.parameters?.workflowId ?? '').includes('$workflow.id')) continue;
    // gövde = kendini-çağırma girişinden (executeWorkflowTrigger) ulaşılan VE bu düğüme ulaşan düğümler
    const giris = wf.nodes.filter((x) => x.type === 'n8n-nodes-base.executeWorkflowTrigger').map((x) => x.name);
    const ileri = ulasilan(komsu, giris);
    const geri = ulasilan(komsu, [n.name], true);
    donguler.push({ tur: 'kendini-cagirma', govde: new Set([...ileri].filter((x) => geri.has(x))), cagiran: n.name, giris });
  }
  return { donguler, komsu, ad };
}

const metin = (x) => JSON.stringify(x ?? '');
// Code gövdesi yorumsuz: yorumdaki 'tavan_tur' sözü durma ölçütü sayılmaz (kırmızı örnek A325 'tavanı okumuyor')
const js = (n) => String(n.parameters?.jsCode ?? '').replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`])\/\/.*$/gm, '$1');

export function donguDenetle(wf) {
  const kusurlar = [];
  const { donguler, komsu, ad } = donguleriBul(wf);
  for (const d of donguler) {
    const et = `${d.tur} döngü [${[...d.govde].join(' → ')}]`;
    if (d.tur === 'oge') {
      const cikis = (komsu.get(d.sib) || []).filter((e) => e.dal === 0).map((e) => e.hedef);
      if (!cikis.length || cikis.some((h) => d.govde.has(h))) kusurlar.push(`${et}: durma ölçütü yok ('${d.sib}' done çıkışı döngü dışına gitmiyor)`);
      const once = ulasilan(komsu, [d.sib], true);
      const lim = wf.nodes.filter((n) => n.type === 'n8n-nodes-base.limit' && once.has(n.name) && !d.govde.has(n.name));
      if (!lim.length) kusurlar.push(`${et}: koşu sınırı yok (girişte Limit düğümü yok)`);
      for (const n of lim) {
        const m = n.parameters?.maxItems;
        if (!(Number.isInteger(m) && m >= 1 && m <= LIMIT_UST)) kusurlar.push(`${et}: Limit '${n.name}' maxItems ${m} (1..${LIMIT_UST} olmalı)`);
      }
      continue;
    }
    // (a) / (b): çıkışlı koşul düğümü
    const kosullar = [...d.govde].map((x) => ad.get(x)).filter((n) => KOSUL.includes(n.type));
    const cikisli = kosullar.filter((n) => (wf.connections[n.name]?.main || []).some((dal) => (dal || []).length && dal.every((h) => !d.govde.has(h.node))));
    if (!cikisli.length) kusurlar.push(`${et}: durma ölçütü yok (döngü dışına dalı olan IF/Switch yok)`);
    // tavan, çıkışlı koşulda ya da koşulun gövdedeki üreticilerinde okunmalı
    const tavanOkur = cikisli.some((n) => {
      if (TAVAN_ALAN.test(metin(n.parameters))) return true;
      const once = ulasilan(komsu, [n.name], true);
      return [...once].some((x) => d.govde.has(x) && ad.get(x).type === 'n8n-nodes-base.code' && TAVAN_ALAN.test(js(ad.get(x))) &&
        !/\bthrow\b/.test(js(ad.get(x))) &&   // koşu sınırı (throw) durma ölçütü sayılmaz
        /(>=|<=|>|<)/.test(js(ad.get(x))));
    });
    if (cikisli.length && !tavanOkur) kusurlar.push(`${et}: durma ölçütü tavanı okumuyor (tavan_tur / max_deneme)`);
    // tavan sabiti
    const sabitler = wf.nodes.filter((n) => n.type === 'n8n-nodes-base.set')
      .flatMap((n) => (n.parameters?.assignments?.assignments || []).filter((a) => TAVAN_ALAN.test(a.name)).map((a) => ({ n: n.name, a })));
    if (!sabitler.length) kusurlar.push(`${et}: tavan alanı hiçbir Set düğümünde tanımlı değil`);
    for (const { n, a } of sabitler) {
      if (!(Number.isInteger(a.value) && a.value >= 1 && a.value <= TAVAN_UST)) kusurlar.push(`${et}: '${n}'.${a.name} = ${JSON.stringify(a.value)} (1..${TAVAN_UST} SABİT olmalı)`);
    }
    // koşu sınırı: throw ile tavanı uygulayan Code
    const sinir = [...d.govde].map((x) => ad.get(x)).filter((n) => n.type === 'n8n-nodes-base.code' && /\bthrow\b/.test(js(n)) && TAVAN_ALAN.test(js(n)));
    if (!sinir.length) kusurlar.push(`${et}: koşu sınırı düğümü yok (tavanı 'throw' ile uygulayan Code)`);
  }
  // Gönderim 0 (dış aksiyon kullanıcı 'evet'i): ileti/e-posta düğümü ve POST/PUT/PATCH/DELETE HTTP isteği yok
  const GONDEREN = /\.(gmail|emailSend|microsoftOutlook|slack|telegram|whatsApp|twilio|discord|mattermost|sendGrid|mailgun|mailchimp|respondToWebhook|webhook)$/i;
  for (const n of wf.nodes) {
    if (GONDEREN.test(n.type)) kusurlar.push(`${n.name}: gönderim 0 — ${n.type} düğümü`);
    if (n.type === 'n8n-nodes-base.httpRequest' && !['GET', undefined].includes(n.parameters?.method)) kusurlar.push(`${n.name}: gönderim 0 — HTTP ${n.parameters.method}`);
  }
  // Tek kod (§CQ2 · §CQ7): hesap/tablo/adres akışa gömülmez; anahtar değeri ve sabit makine yolu 0
  for (const n of wf.nodes) {
    if (n.type === 'n8n-nodes-base.code' && /https?:\/\//.test(js(n))) kusurlar.push(`${n.name}: tek kod — Code düğümünde sabit adres (kimlik kartından okunmalı)`);
    if (n.type === 'n8n-nodes-base.dataTable' && n.parameters?.dataTableId?.mode === 'id') kusurlar.push(`${n.name}: tek kod — sabit tablo kimliği (ad ya da girdiyle seçilmeli)`);
    if (/\/Users\/|\/home\/|[A-Z]:\\/.test(JSON.stringify(n.parameters ?? {}))) kusurlar.push(`${n.name}: tek kod — sabit makine yolu`);
    if (n.type === 'n8n-nodes-base.httpRequest') {
      let host = '';
      try { host = new URL(String(n.parameters?.url ?? '')).hostname; } catch { host = '(çözülemedi)'; }
      if (GOOGLE_ARAMA.test(host)) kusurlar.push(`${n.name}: Google arama sayfası robotla 0 (${host})`);
      else if (!IZINLI_HOST.has(host)) kusurlar.push(`${n.name}: izinli ağ dışı adres ${host}`);
      const qAd = (n.parameters?.queryParameters?.parameters || []).map((q) => String(q.name).toLowerCase());
      if (/key=|[?&]key\b/.test(String(n.parameters?.url ?? '')) || qAd.some((q) => /^(key|api_?key)$/.test(q))) kusurlar.push(`${n.name}: anahtar adreste (başlık credential'ı olmalı)`);
    }
  }
  // Yeniden deneme tavanı (README S tablosu: "yeniden deneme 0"): HTTP düğümünde retryOnFail ve maxTries > 1 yok
  for (const n of wf.nodes) {
    if (n.type !== 'n8n-nodes-base.httpRequest') continue;
    if (n.retryOnFail) kusurlar.push(`${n.name}: yeniden deneme 0 olmalı (retryOnFail açık, maxTries ${n.maxTries ?? 3})`);
    else if (n.maxTries !== undefined && n.maxTries > 1) kusurlar.push(`${n.name}: yeniden deneme 0 olmalı (maxTries ${n.maxTries})`);
  }
  // AÇILIŞ ÖN ŞARTI: dışarıdan çağrılabilen tetik (Form · Webhook) kimlik doğrulamasız ise akış açık olamaz
  for (const n of wf.nodes) {
    if (!/\.(formTrigger|webhook)$/.test(n.type)) continue;
    const auth = n.parameters?.authentication;
    if ((!auth || auth === 'none') && wf.active !== false) kusurlar.push(`${n.name}: AÇILIŞ ÖN ŞARTI — tetik kimlik doğrulamasız, akış açık olamaz`);
  }
  if (wf.active !== false) kusurlar.push(`active = ${JSON.stringify(wf.active)} (PASİF içe aktarma: false olmalı)`);
  const sure = wf.settings?.executionTimeout;
  if (!(Number.isInteger(sure) && sure >= 1 && sure <= SURE_UST)) kusurlar.push(`settings.executionTimeout = ${sure} (1..${SURE_UST} sn olmalı)`);
  for (const n of wf.nodes) {
    if (/lmChat/.test(n.type)) {
      const t = n.parameters?.options?.maxTokensToSample ?? n.parameters?.options?.maxTokens;
      if (!(Number.isInteger(t) && t >= 1 && t <= TOKEN_UST)) kusurlar.push(`${n.name}: token tavanı ${t} (1..${TOKEN_UST} olmalı)`);
    }
    for (const [tip, v] of Object.entries(n.credentials || {})) {
      if (!v || v.id || !v.name) kusurlar.push(`${n.name}: credential ${tip} yalnız ADLA olmalı (kimlik 0)`);
    }
  }
  return { kusurlar, donguler: donguler.map((d) => ({ tur: d.tur, govde: [...d.govde] })) };
}
