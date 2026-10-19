// /app kabuk onay ekranı · KİKS §EH aşama 2 · §EF4 · §ED1: onay bekleyen partiler kabuğun Onay görünümünde; gönderim yalnız parti ayrıntısındaki
// açık "Onayla & gönder" dokunuşuyla, eski uygulamanın yolu birebir (sahibin jetonuyla /approve-batch {batch_id}; onay kaydı ve metin özeti sunucuda, #205).
// Kırmızı (§EH5 · §EF5): dokunuşsuz gönderim → RET · metin değiştikten sonra eski onayla gönderim → RET · örnek kipte gönderim isteği → RET ·
//   gerçek kipte örnek veri → RET · kartta kaydırarak/tek dokunuşla onay → RET. Yeşil: dokunuş → tek /approve-batch isteği (sahte sunucu).
//   node --test test/app-kabuk-onay.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import vm from 'node:vm';

const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const oku = (f) => readFileSync(path.join(KOK, f), 'utf8');
const KABUK = 'app/index.html', VERI = 'assets/app-kabuk-veri.js', OTURUM = 'assets/app-oturum.js';
const blok = (s, bas) => { const i = s.indexOf(bas); if (i < 0) return ''; const j = s.indexOf('\n}\n', i); return s.slice(i, j < 0 ? undefined : j + 2); };

export function onayIz(h, veri) {
  const s = [];
  const pk = blok(h, 'function PartiKart('), pd = blok(h, 'function PartiDetay(');
  if (!pk || !pd) s.push('parti kartı / ayrıntısı yok');
  if (/Kaydirilir|onSag|onSol|bitir\("onay"\)|Onayla/.test(pk)) s.push('kartta onay (kaydırma ya da düğme): dokunuş yalnız ayrıntıda');
  // gönderim zinciri: tek çağrı yeri, sırası sabit
  const cagri = (h.match(/api\.partiOnayla\(/g) || []).length, rc = (h.match(/RC_KABUK\.partiOnayla\(/g) || []).length;
  if (cagri !== 1 || !/const gonder = async \(\) => \{\n    if \(ornek\) \{ RC_OTURUM\.girisAc\(\); return; \}[\s\S]*?api\.partiOnayla\(\{p\}\)/.test(pd)) s.push(`api.partiOnayla çağrı yeri ${cagri} (yalnız PartiDetay gönder dokunuşu, örnek kontrolünden sonra)`);
  if (rc !== 1 || !/partiOnayla: async \(\{p\}\) => \{\n    if \(p\.ornek \|\| ORNEK \|\| !window\.RC_KABUK \|\| !RC_KABUK\.partiOnayla\) return \{durum: "giris_yok"\};/.test(h)) s.push('örnek kayıtta/örnek kipte gönderim isteği engeli yok');
  if (!/onClick=\$\{gonder\}/.test(pd) || (pd.match(/onClick=\$\{gonder\}/g) || []).length !== 1) s.push('"Onayla & gönder" düğmesi gonder dokunuşuna bağlı değil');
  if (!/disabled=\$\{!!duzen \|\| gidiyor\}/.test(pd)) s.push('düzenleme sürerken gönderim açık');
  // gerçek kipte örnek veri 0: örnek parti yalnız örnek tohumda
  if (!/parti: t\.ornek \? ORNEK_PARTI\(t\.ad\) : \[\]/.test(h) || !/parti: k\.parti \|\| \[\]/.test(h) || (h.match(/ORNEK_PARTI\(/g) || []).length !== 1) s.push('gerçek kipte örnek parti');
  // sohbet kartı kabuğun Onay görünümüne gider; eski uygulamanın onay adresi kabukta 0
  if (/\/app\/uygulama\/onay|\/app\/uygulama#\/onay/.test(h)) s.push('eski uygulamanın onay ekranına geçiş');
  if (!/if \(taslakArac\) \{[\s\S]*?"git:onay"/.test(h)) s.push('sohbetten Onay kartı yok');
  // veri katmanı: istek öncesi görülen metin karşılaştırılır; tek gönderim ucu
  const po = (veri.match(/function partiOnayla\([\s\S]*?\n  \}\n/) || [''])[0];
  if (!/if \(!id \|\| !gorulen\) return Promise\.resolve\(\{ durum: 'dokunus_yok' \}\);/.test(po)) s.push('dokunuşsuz (görülen metinsiz) çağrı engeli yok');
  if (!/if \(p\.parmak !== gorulen\) return \{ durum: 'muhur_uyusmuyor' \};\n\s*return fetch\(O\.URL \+ '\/functions\/v1\/claude-proxy\/approve-batch'/.test(po)) s.push('metin değiştiyse gönderim engeli yok (önce karşılaştırma, sonra istek)');
  if ((veri.match(/claude-proxy\/approve-batch/g) || []).length !== 1 || !po.includes('claude-proxy/approve-batch')) s.push('approve-batch yalnız partiOnayla içinde');
  if (!/JSON\.stringify\(\{ batch_id: id \}\)/.test(po)) s.push('istek gövdesi eski uygulamadaki gibi {batch_id} değil');
  return s;
}

test('EH2 · onay ekranı: tek gönderim yeri dokunuş, örnek kipte istek 0, gerçek kipte örnek veri 0, eski uygulamaya geçiş 0', () => {
  assert.deepEqual(onayIz(oku(KABUK), oku(VERI)), []);
});

test('EH5 kırmızı: kartta onay · dokunuşsuz gönderim · örnek kipte istek · gerçek kipte örnek veri · eski uygulama geçişi · metin karşılaştırmasız istek → RET', () => {
  const h = oku(KABUK), v = oku(VERI);
  const R = [
    [h.replace('const ac = () => ui.tabakaAc(h`<${PartiDetay} id=${p.id}/>`, "Taslak");', 'const ac = () => api.partiOnayla({p});'), v],
    [h.replace('<div className="taslak" data-parti=${p.id}', '<${Kaydirilir} onSag=${() => api.partiOnayla({p})}><div className="taslak" data-parti=${p.id}'), v],
    [h.replace('    if (ornek) { RC_OTURUM.girisAc(); return; }\n    if (duzen || gidiyor) return;', '    if (duzen || gidiyor) return;'), v],
    [h.replace('if (p.ornek || ORNEK || !window.RC_KABUK || !RC_KABUK.partiOnayla) return {durum: "giris_yok"};', 'if (!window.RC_KABUK) return {durum: "giris_yok"};'), v],
    [h.replace('parti: k.parti || [],', 'parti: ORNEK_PARTI(o.ad),'), v],
    [h.replace('dugmeler: [["Onay\'ı aç", "git:onay", 1]]}}); }\n  };', 'dugmeler: [["Onay\'ı aç", "git:onay", 1]]}}); location.href = "/app/uygulama/onay"; }\n  };'), v],
    [h.replace('disabled=${!!duzen || gidiyor}', 'disabled=${gidiyor}'), v],
    [h, v.replace("    if (!id || !gorulen) return Promise.resolve({ durum: 'dokunus_yok' });\n", '')],
    [h, v.replace("      if (p.parmak !== gorulen) return { durum: 'muhur_uyusmuyor' };\n", '')],
    [h, v + "\nfetch(O.URL + '/functions/v1/claude-proxy/approve-batch');"],
  ];
  for (const [i, [a, b]] of R.entries()) {
    assert.ok(a !== h || b !== v, `kırmızı ${i + 1} kurulamadı`);
    assert.ok(onayIz(a, b).length >= 1, `kırmızı ${i + 1} yakalanmadı`);
  }
});

// ── sahte sunucu: gerçek dosyalar sanal ortamda koşar, fetch sahte (tarayıcıdan çıkan istek 0) ──
const J = (x) => JSON.parse(JSON.stringify(x));
function ortam({ oturumsuz = false, veri = oku(VERI) } = {}) {
  const istek = [], durum = {
    parti: [{ id: 'b-1', name: 'Tek e-posta · yalnız onay ekranı · 2026-10-19T10:00:00Z', created_at: '2026-10-19T10:00:00Z', channels: { type: 'email', identifier: 'gmail' } },
            { id: 'b-bos', name: 'Reply x', created_at: '2026-10-19T09:00:00Z', channels: { type: 'whatsapp' } }],
    mesaj: [{ id: 'm-1', batch_id: 'b-1', content: 'Subject: Tanışma\n\nMerhaba, kısa bir önerimiz var.', status: 'drafted', leads: { business_name: 'Örnek Kurum', segment: 'diş', district: 'Kadıköy', score_reasoning: 'yorumlarda randevu derdi' } }],
    onay: { batches: [{ batch_id: 'b-1', sent_count: 1 }] },
    // başka sahibin kayıtları: istekte sahip süzgeci yoksa sunucu bunları da döndürür (istemci süzgecinin sınaması)
    yabanciParti: [{ id: 'b-yabanci', name: 'x', created_at: '2026-10-19T08:00:00Z', channels: { type: 'email' } }],
    yabanciMesaj: [{ id: 'm-y', batch_id: 'b-1', content: 'Subject: başkası\n\nBaşka sahibin iletisi', status: 'drafted', leads: { business_name: 'Başka Kurum' } },
                   { id: 'm-y2', batch_id: 'b-yabanci', content: 'x', status: 'drafted', leads: { business_name: 'Başka Kurum' } }],
  };
  const ls = new Map(oturumsuz ? [] : [['sb-ksbxeauuxzcwsccfjgpc-auth-token', JSON.stringify({ access_token: 'sahte-jeton', expires_at: 4102444800, user: { id: 'u-0', email: '', user_metadata: {} } })]]);
  const depo = (m) => ({ getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) });
  const cevap = (govde, status = 200) => ({ ok: status < 400, status, headers: { get: () => null }, text: () => Promise.resolve(govde == null ? '' : JSON.stringify(govde)) });
  const fetch = (url, o = {}) => {
    istek.push({ url, yontem: o.method || 'GET', govde: o.body ? JSON.parse(o.body) : null, baslik: o.headers || {} });
    const u = new URL(url), yol = u.pathname;
    if (yol.endsWith('/claude-proxy/approve-batch')) return Promise.resolve(cevap(durum.onay));
    if (yol.endsWith('/rest/v1/owners')) return Promise.resolve(cevap([{ id: 'own-1', business_name: 'Örnek İşletme' }]));
    const sahipli = u.search.includes('owner_id=eq.own-1');
    if (yol.endsWith('/rest/v1/batches')) return Promise.resolve(cevap((o.method || 'GET') === 'GET' ? (sahipli ? durum.parti : durum.parti.concat(durum.yabanciParti)) : null, (o.method || 'GET') === 'GET' ? 200 : 204));
    if (yol.endsWith('/rest/v1/messages')) {
      if ((o.method || 'GET') !== 'GET') return Promise.resolve(cevap(null, 204));
      return Promise.resolve(cevap(u.search.includes('direction=eq.out') ? (sahipli ? durum.mesaj : durum.mesaj.concat(durum.yabanciMesaj)) : []));
    }
    return Promise.resolve(cevap([]));
  };
  const window = {};
  const ctx = vm.createContext({ window, localStorage: depo(ls), sessionStorage: depo(new Map()), console: { warn() {}, log() {} },
    document: { documentElement: { setAttribute() {} } }, location: { pathname: '/app', search: '', replace() {}, assign() {} },
    TextDecoder, AbortController, setTimeout, Promise, JSON, URL, Math, fetch, MutationObserver: undefined });
  vm.runInContext(oku(OTURUM), ctx); vm.runInContext(veri, ctx);
  return { R: window.RC_KABUK, istek, durum };
}
const onayIstegi = (l) => l.filter((x) => /\/claude-proxy\/approve-batch$/.test(x.url));

test('EH2 yeşil (sahte sunucu): partiler okunur (boş parti gizli, tek e-posta dahil); dokunuş → tek /approve-batch {batch_id}, sahibin jetonuyla', async () => {
  const { R, istek } = ortam();
  const k = await R.yukle();
  assert.equal(k.parti.length, 1, 'giden iletisi olmayan parti gösterilmez');
  const p = k.parti[0];
  assert.deepEqual(J({ kanal: p.kanal, tek: p.tek, kime: p.mesajlar[0].kime, konu: p.mesajlar[0].konu, metin: p.mesajlar[0].metin, neden: p.mesajlar[0].neden, tur: p.mesajlar[0].tur }),
    { kanal: 'posta', tek: true, kime: 'Örnek Kurum', konu: 'Tanışma', metin: 'Merhaba, kısa bir önerimiz var.', neden: 'yorumlarda randevu derdi', tur: 'diş' });
  assert.ok(istek.some((x) => /batches\?.*status=eq\.awaiting_approval/.test(x.url) && /owner_id=eq\.own-1/.test(x.url)), 'yalnız sahibin onay bekleyen partileri');
  assert.equal(onayIstegi(istek).length, 0, 'okuma sırasında gönderim 0');
  const s = await R.partiOnayla(p.id, p.parmak);
  assert.deepEqual(J(s), { durum: 'gonderildi', sayi: 1, test: false });
  const o = onayIstegi(istek);
  assert.equal(o.length, 1);
  assert.equal(o[0].yontem, 'POST');
  assert.deepEqual(J(o[0].govde), { batch_id: 'b-1' });
  assert.equal(o[0].baslik.Authorization, 'Bearer sahte-jeton');
  assert.ok(o[0].baslik.apikey && o[0].baslik.apikey.length > 20);
});

test('EF5 kırmızı (sahte sunucu): dokunuşsuz → 0 · metin onaydan önce değişti → 0 · oturumsuz → 0; düzenle yeni metni yazar, reddet partiyi iptal eder (silme yok)', async () => {
  const a = ortam(); const k = await a.R.yukle(); const p = k.parti[0];
  assert.equal(J(await a.R.partiOnayla(p.id)).durum, 'dokunus_yok');
  assert.equal(J(await a.R.partiOnayla(null, p.parmak)).durum, 'dokunus_yok');
  a.durum.mesaj[0].content = 'Subject: Tanışma\n\nMerhaba, BAŞKA metin.';
  assert.equal(J(await a.R.partiOnayla(p.id, p.parmak)).durum, 'muhur_uyusmuyor', 'görülen metin değişti');
  assert.equal(onayIstegi(a.istek).length, 0, 'değişen metinle gönderim isteği 0');
  const yeni = (await a.R.partiOku())[0];
  assert.notEqual(yeni.parmak, p.parmak);
  assert.equal(J(await a.R.partiOnayla(yeni.id, yeni.parmak)).durum, 'gonderildi', 'yeni metin görülüp yeniden dokununca gider');
  assert.equal(onayIstegi(a.istek).length, 1);
  // düzenle: konu korunur, gövde yeni metin; reddet: status cancelled (PATCH, DELETE yok)
  const b = ortam(); await b.R.yukle();
  await b.R.mesajDuzenle('m-1', 'Tanışma', 'Yeni gövde');
  await b.R.partiReddet('b-1');
  const yaz = b.istek.filter((x) => x.yontem !== 'GET');
  assert.deepEqual(J(yaz.map((x) => [x.yontem, new URL(x.url).pathname.split('/').pop(), x.govde])),
    [['PATCH', 'messages', { content: 'Subject: Tanışma\n\nYeni gövde' }], ['PATCH', 'batches', { status: 'cancelled' }]]);
  assert.ok(yaz.every((x) => /owner_id=eq\.own-1/.test(x.url)), 'yalnız sahibin kaydı');
  assert.equal(onayIstegi(b.istek).length, 0, 'düzenle/reddet gönderim isteği yapmaz');
  // sunucu göndermediyse (onay kaydı yazılamadı vb.) "gönderildi" denmez
  const c = ortam(); c.durum.onay = { batches: [], note: 'Onay kaydı yazılamadı — gönderim 0.' }; const kc = await c.R.yukle();
  assert.deepEqual(J(await c.R.partiOnayla(kc.parti[0].id, kc.parti[0].parmak)), { durum: 'gonderilmedi', mesaj: 'Onay kaydı yazılamadı — gönderim 0.' });
  // oturumsuz: istek 0
  const d = ortam({ oturumsuz: true });
  assert.equal(J(await d.R.partiOnayla('b-1', 'x')).durum, 'giris_yok');
  assert.equal(d.istek.length, 0);
});

test('EF4 · sahip süzgeci (denetçi #208 B1): yalnız sahibin partileri ve iletileri; kırmızı: parti ya da ileti isteğinde sahip süzgeci yoksa başka sahibin kaydı listede → RET', async () => {
  const kimlikler = (k) => J(k.parti.map((p) => [p.id, p.mesajlar.map((m) => m.id)]));
  // istek düzeyi: parti ve ileti okumalarının ikisi de sahip süzgeciyle gider (biri eksikse öteki gizlese de RET)
  const sahipliIstek = (l) => { const o = l.filter((x) => x.yontem === 'GET' && /\/rest\/v1\/(batches|messages)\?/.test(x.url) && !/direction=eq\.in/.test(x.url)); return o.length >= 2 && o.every((x) => /owner_id=eq\.own-1/.test(x.url)); };
  const a = ortam(); const k = await a.R.yukle();
  assert.deepEqual(kimlikler(k), [['b-1', ['m-1']]]);
  assert.ok(sahipliIstek(a.istek), 'parti ve ileti okuması sahip süzgeçli');
  const v = oku(VERI);
  const M = [
    v.replace("batches?select=id,name,created_at,channels(type,identifier)&owner_id=eq.' + sahip + '&status", "batches?select=id,name,created_at,channels(type,identifier)&status"),
    v.replace("leads!lead_id(business_name,segment,district,score_reasoning)&owner_id=eq.' + sahip\n        + '&direction", "leads!lead_id(business_name,segment,district,score_reasoning)'\n        + '&direction"),
  ];
  for (const [i, m] of M.entries()) {
    assert.notEqual(m, v, `mutant ${i + 1} kurulamadı`);
    const b = ortam({ veri: m }); const kb = await b.R.yukle();
    assert.ok(JSON.stringify(kimlikler(kb)) !== JSON.stringify(kimlikler(k)) || !sahipliIstek(b.istek), `sahip süzgeci mutantı ${i + 1} yaşadı`);
  }
});

// denetçi #208 B2: örnek kipte parti ayrıntısı dokunarak açılır (yalnız görüntüleme); gönder · reddet · düzenle yine girişi açar
export function ornekAcIz(h) {
  const s = [];
  if (!/const gir = e => \{ const t = e\.target; if \(!\(t instanceof Element\) \|\| !t\.closest\("#kok"\) \|\| !t\.closest\(DENETIM\) \|\| t\.closest\("\[data-ornek-ac\]"\)\) return;/.test(h)) s.push('görüntüleme muafiyeti yok');
  if (!/<div className="taslak" data-parti=\$\{p\.id\} data-ornek-ac=\$\{p\.ornek \? "" : null\}/.test(h)) s.push('örnek parti kartı dokunuşla açılmıyor');
  const ac = (h.match(/data-ornek-ac=/g) || []).length; if (ac !== 2) s.push(`muaf öğe sayısı ${ac} (yalnız örnek parti kartı ve tabaka kapat)`);
  const pd = blok(h, 'function PartiDetay(');
  if (/data-ornek-ac/.test(pd)) s.push('ayrıntıdaki eylem düğmesi muaf');
  return s;
}
test('EB · örnek kipte parti ayrıntısı dokunarak açılır, eylem düğmeleri girişi açar; kırmızı: gönder muaf · muafiyet yok · kart muaf değil → RET', () => {
  const h = oku(KABUK);
  assert.deepEqual(ornekAcIz(h), []);
  const R = [
    h.replace('data-parti-gonder=${p.id} disabled=', 'data-parti-gonder=${p.id} data-ornek-ac="" disabled='),
    h.replace(' || t.closest("[data-ornek-ac]")) return;', ') return;'),
    h.replace(' data-ornek-ac=${p.ornek ? "" : null} onClick=${ac}', ' onClick=${ac}'),
  ];
  for (const [i, m] of R.entries()) { assert.notEqual(m, h, `kırmızı ${i + 1} kurulamadı`); assert.ok(ornekAcIz(m).length >= 1, `kırmızı ${i + 1} yakalanmadı`); }
});
