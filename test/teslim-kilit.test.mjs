// =============================================================================
// TESLİM BEKÇİSİ · TAM KİLİT + iki genel kural.
//   node --test test/teslim-kilit.test.mjs
//
// Katman 1 · TAM KİLİT: n8n-workflows/{mail-bounce,resend-bekci,resend-geriye-donuk}.json ve
//   supabase/migrations/0077_teslim_bekcisi.sql'in kanonik özeti test/kilit/teslim-bekcisi.sha256 ile aynı
//   olmalı. Fark = KIRMIZI; mesaj dosyayı ve değişen bölümü (düğüm / bağlantılar / SQL bölümü) adıyla söyler.
//   Kanonik biçim + hariç alanlar (gerekçeli): test/kilit/kanonik.mjs. Kilidi üreten: tools/teslim-kilidi.mjs --yaz
//   (elle sha yazılmaz). Bilinçli değişiklikte kilit dosyası AYNI PR'da güncellenir, gerekçe PR gövdesine yazılır.
// Katman 2 · anlamsal (korunur, test/n8n-kilit.test.mjs: 56 Postgres · 30 IF + 2 Switch · 0077 sabitleri · olay
//   tipleri) + iki genel kural burada: bu 3 akışta disabled=true düğüm 0 · bağlantılar BAGLANTILAR tablosunda.
//
// Neden (24 Eyl, PR #50 3. tur bağımsız sınama): 28 yeni mutasyonun 19'u 78/78 · 40/40 · 54/54 YEŞİL kaldı
// (devre dışı düğüm · SQL içi aritmetik · is null ↔ is not null · Code sabitleri · HTTP adresi / batchInterval /
// kimlik id'si · bağlantılar · JS listesi · sıralama yönü · cron). Şef kararı (4. tur, ders lX9YlG3M "STOP WHEN:
// verify passes OR 8 tries"): türleri tek tek kovalamak bitmez → tam kilit. 19'u aşağıda kırmızı örnektir.
// =============================================================================
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  KOK, KILIT_DOSYASI, KILITLI, HARIC, HARIC_OZET, dosyalariOku, kilitMetni, kilitFarklari, kanonikAkis, dalSirasi,
} from './kilit/kanonik.mjs';
import { BAGLANTILAR } from './n8n-kilit-tablosu.mjs';

const MB = 'n8n-workflows/mail-bounce.json';
const BK = 'n8n-workflows/resend-bekci.json';
const GD = 'n8n-workflows/resend-geriye-donuk.json';
const SQL = 'supabase/migrations/0077_teslim_bekcisi.sql';
const AKISLAR = [MB, BK, GD];

const kayitliKilit = () => fs.readFileSync(path.join(KOK, KILIT_DOSYASI), 'utf8');
const akislar = (metinler) => Object.fromEntries(AKISLAR.map((y) => [path.basename(y), JSON.parse(metinler[y])]));

// ── genel kural 1: devre dışı düğüm yok ──
// Devre dışı düğüm koşmaz: IF koşulunu, Postgres sorgusunu çalıştırmaz (Y01: imza kapısı, Y29: başlık kapısı,
// Y08: gönderim kapısı, Y02: olay kaydı). Bu üç akışta bilinçli devre dışı düğüm yok (ölçüldü 24 Eyl: 0 / 35;
// depodaki 20 akışta 0 / 222).
function devreDisiDugumler(a) {
  return Object.entries(a).flatMap(([f, d]) => (d.nodes || []).filter((n) => n.disabled).map((n) => `${f} :: ${n.name} (disabled=${JSON.stringify(n.disabled)})`));
}

// ── genel kural 2: bağlantılar tabloda ──
function baglantiOzeti(d) {
  const o = {};
  for (const [kaynak, turler] of Object.entries(d.connections || {})) {
    for (const [tur, cikislar] of Object.entries(turler || {})) {
      o[tur === 'main' ? kaynak : `${kaynak} ⟨${tur}⟩`] = (cikislar || []).map((dal) => (dal || []).map((c) =>
        (c.type === tur && c.index === 0) ? c.node : `${c.node} ⟨${c.type} giriş ${c.index}⟩`));
    }
  }
  return o;
}
function baglantiFarklari(a, tablo = BAGLANTILAR) {
  const farklar = [];
  for (const f of new Set([...Object.keys(a), ...Object.keys(tablo)])) {
    if (!a[f]) { farklar.push(`${f}: tabloda var, akış yok`); continue; }
    if (!tablo[f]) { farklar.push(`${f}: akış var, BAGLANTILAR'da yok`); continue; }
    const g = baglantiOzeti(a[f]); const b = tablo[f];
    for (const k of new Set([...Object.keys(g), ...Object.keys(b)])) {
      if (JSON.stringify(g[k]) !== JSON.stringify(b[k])) {
        farklar.push(`${f} :: ${k}\n    şimdi: ${JSON.stringify(g[k] ?? '(bağlantı yok)')}\n    tablo: ${JSON.stringify(b[k] ?? '(bağlantı yok)')}`);
      }
    }
    // tablodaki her hedef gerçekten bir düğüm (ad yazım hatası tabloyu sessizce geçersiz kılmasın)
    const adlar = new Set(a[f].nodes.map((n) => n.name));
    for (const [k, cikislar] of Object.entries(b)) {
      for (const h of cikislar.flat()) if (!adlar.has(h.replace(/ ⟨.*⟩$/, ''))) farklar.push(`${f} :: ${k}: hedef '${h}' akışta düğüm değil`);
    }
  }
  return farklar;
}

// ── 1 · TAM KİLİT ────────────────────────────────────────────────────────────
test('TAM KİLİT: 3 akış + 0077 kanonik özeti test/kilit/teslim-bekcisi.sha256 ile aynı (fark = hangi dosya, hangi bölüm)', () => {
  const kayitli = kayitliKilit();
  const metinler = dosyalariOku();
  const farklar = kilitFarklari(metinler, kayitli);
  assert.deepEqual(farklar, [], `\n  TAM KİLİT KIRMIZI\n  ${farklar.join('\n  ')}\n`);
  assert.equal(kayitli, kilitMetni(metinler),
    `${KILIT_DOSYASI} üreticinin çıktısıyla birebir aynı değil (elle düzenlenmiş) → node tools/teslim-kilidi.mjs --yaz`);
});

test('TAM KİLİT kapsamı: kilitli dosyalar ve hariç alanlar sabit, her hariç alan gerekçeli (gevşetmek bu testi de değiştirir)', () => {
  assert.deepEqual(KILITLI, [MB, BK, GD, SQL]);
  assert.deepEqual(HARIC.map((h) => h.alan), [
    'akış.id',
    'akış.meta.instanceId',
    'düğüm.id',
    'düğüm.position → dal sırası',
    "düğüm.webhookId (yalnız sabit path'li Webhook düğümü)",
  ]);
  for (const h of HARIC) assert.ok(h.gerekce.length > 80 && /[Öö]lçüldü|docs\.n8n\.io/.test(h.gerekce), `${h.alan}: gerekçe ölçüme ya da belgeye dayanmalı`);
  assert.match(kayitliKilit(), new RegExp(`^# hariç: ${HARIC_OZET.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'm'), 'kilit dosyasının hariç satırı kodla aynı');
});

// ── 2 · genel kurallar ───────────────────────────────────────────────────────
test('Genel kural: teslim bekçisinin 3 akışında disabled=true düğüm 0', () => {
  const d = devreDisiDugumler(akislar(dosyalariOku()));
  assert.deepEqual(d, [], `\n  devre dışı düğüm koşmaz (IF kapısı / sorgu atlanır):\n  ${d.join('\n  ')}\n`);
});

test('Genel kural: 3 akışın bağlantıları (connections) BAGLANTILAR tablosunda — kaynak, çıkış sırası, hedef', () => {
  const f = baglantiFarklari(akislar(dosyalariOku()));
  assert.deepEqual(f, [], `\n  ${f.join('\n  ')}\n`);
  assert.deepEqual(Object.keys(BAGLANTILAR).sort(), AKISLAR.map((y) => path.basename(y)).sort());
});

// ── 3 · kırmızı örnek: 3. turun kaçan 19 mutasyonu (bellekteki kopya; dosyalar değişmez) ──
// Metinler sınayıcının mut.py'sinden birebir (scratchpad/sinayici-8e44200/mut.py, 24 Eyl). Her biri tam kilitte
// kırmızı ve mesaj değişen bölümü adıyla söyler; devre dışı 4'ü genel kural 1'de, Y10 genel kural 2'de de kırmızı.
// 3. ve 4. test DENETÇİYİ sınar: referans, şimdiki dosyalardan üretilen kilittir (dosya ↔ kayıtlı kilit 1. testin
// işi). Böylece diskte bir değişiklik olduğunda kırmızı 1. testte ve ilgili kuralda toplanır, bunlara yayılmaz.
test('Kırmızı örnek: 3. turun kaçan 19 mutasyonu tam kilitte kırmızı, değişen bölüm adıyla; disabled ve bağlantı kuralı da görür', () => {
  const temel = dosyalariOku();
  const kayitli = kilitMetni(temel);
  const taban = akislar(temel);
  const tabanKapali = devreDisiDugumler(taban).length;
  const tabanBaglanti = baglantiFarklari(taban).length;
  const dugum = (wf, ad) => { const n = wf.nodes.find((x) => x.name === ad); assert.ok(n, `düğüm yok: ${ad}`); return n; };
  const jsonDegis = (yol, fn) => { const wf = JSON.parse(temel[yol]); fn(wf); return { ...temel, [yol]: JSON.stringify(wf, null, 2) }; };
  const birKez = (s, eski, yeni, yer) => { assert.equal(s.split(eski).length, 2, `${yer}: '${eski}' bir kez geçmeli`); return s.split(eski).join(yeni); };
  const metinDegis = (yol, eski, yeni) => ({ ...temel, [yol]: birKez(temel[yol], eski, yeni, yol) });
  const alanDegis = (yol, ad, alan, eski, yeni) => jsonDegis(yol, (wf) => { const p = dugum(wf, ad).parameters; p[alan] = birKez(p[alan], eski, yeni, ad); });
  const kapat = (yol, ad) => jsonDegis(yol, (wf) => { dugum(wf, ad).disabled = true; });
  const B5 = 'bölüm 5 · bekçi raporu';

  // [kimlik, dosya, değişen bölüm (tanı), bellekteki metinler, ek kural]
  const ORNEK = [
    ['Y01 İmza geçerli mi? disabled', MB, 'düğüm: İmza geçerli mi?', kapat(MB, 'İmza geçerli mi?'), 'disabled'],
    ['Y29 Başlıklar tamam mı? disabled', MB, 'düğüm: Başlıklar tamam mı?', kapat(MB, 'Başlıklar tamam mı?'), 'disabled'],
    ['Y08 Gönderilecek mi? disabled', BK, 'düğüm: Gönderilecek mi?', kapat(BK, 'Gönderilecek mi?'), 'disabled'],
    ['Y02 Olay kaydı (events) disabled', MB, 'düğüm: Olay kaydı (events)', kapat(MB, 'Olay kaydı (events)'), 'disabled'],
    ['Y14 webhook uyarı tekrarı × 7', SQL, B5, metinDegis(SQL, "u.created_at > p_simdi - interval '24 hours'", "u.created_at > p_simdi - interval '24 hours' * 7")],
    ['Y15 sessizlik eşiği × 2', SQL, B5, metinDegis(SQL, 'ilk_olay_at <= p_simdi - p_sessiz_esik', 'ilk_olay_at <= p_simdi - p_sessiz_esik * 2')],
    ['Y16 sorun_o penceresi × 2', SQL, B5, metinDegis(SQL, '     and created_at >  p_simdi - p_pencere\n     and created_at <= p_simdi\n),', '     and created_at >  p_simdi - p_pencere * 2\n     and created_at <= p_simdi\n),')],
    ['Y19 pencere_saat / 3600 → / 60', SQL, B5, metinDegis(SQL, 'round(extract(epoch from p_pencere) / 3600, 2)', 'round(extract(epoch from p_pencere) / 60, 2)')],
    ['Y18 son_id is null → is not null', SQL, B5, metinDegis(SQL, 'when son_id is null ', 'when son_id is not null ')],
    ['Y09 Mod: kontrol → ozet', BK, 'düğüm: Mod: kontrol', alanDegis(BK, 'Mod: kontrol', 'jsCode', "mod: 'kontrol'", "mod: 'ozet'")],
    ['Y10 cron bağlantıları takas', BK, 'bağlantılar', jsonDegis(BK, (wf) => {
      const c = wf.connections; const a = 'Cron 2 saatte bir (UTC)'; const b = 'Cron 06:00 UTC (09:00 TR) özet';
      [c[a], c[b]] = [c[b], c[a]];
    }), 'baglanti'],
    ['Y12 HTTP kimlik bilgisi id', BK, 'düğüm: Resend → yusuf@ (bekçi)', jsonDegis(BK, (wf) => { dugum(wf, 'Resend → yusuf@ (bekçi)').credentials.httpHeaderAuth.id = 'recla-resend-okuma'; })],
    ['Y11 iz_severity liste → yeni', BK, 'düğüm: Karar + metin', alanDegis(BK, 'Karar + metin', 'jsCode', "(liste.length > 0 ? 'warn' : 'info')", "(yeni.length > 0 ? 'warn' : 'info')")],
    ['Y25 GET adresi email_id → deneme', GD, 'düğüm: Resend: e-posta durumu (GET)', alanDegis(GD, 'Resend: e-posta durumu (GET)', 'url', '{{ $json.email_id }}', '{{ $json.deneme }}')],
    ['Y26 batchInterval 700 → 0', GD, 'düğüm: Resend: e-posta durumu (GET)', jsonDegis(GD, (wf) => { dugum(wf, 'Resend: e-posta durumu (GET)').parameters.options.batching.batch.batchInterval = 0; })],
    ['Y24 KOTU listesinden failed', GD, 'düğüm: Sonuç satırları', alanDegis(GD, 'Sonuç satırları', 'jsCode', "const KOTU = ['bounced', 'complained', 'failed', 'suppressed'];", "const KOTU = ['bounced', 'complained', 'suppressed'];")],
    ['Y04 işaretleme desc → asc', MB, 'düğüm: En son mesajı bounced işaretle', alanDegis(MB, 'En son mesajı bounced işaretle', 'query', 'order by m.sent_at desc nulls last, m.created_at desc', 'order by m.sent_at asc nulls last, m.created_at asc')],
    ['Y03 parse toList[0] → son alıcı', MB, 'düğüm: Olay parse (Resend)', alanDegis(MB, 'Olay parse (Resend)', 'jsCode', "const email = String(toList[0] || '').trim();", "const email = String(toList[toList.length - 1] || '').trim();")],
    ['Y28 cron saatte bir → dakikada bir', GD, 'düğüm: Cron saatte bir (iş bitince boş geçer)', jsonDegis(GD, (wf) => { dugum(wf, 'Cron saatte bir (iş bitince boş geçer)').parameters.rule.interval = [{ field: 'cronExpression', expression: '* * * * *' }]; })],
  ];
  assert.equal(ORNEK.length, 19);
  for (const [ad, yol, bolum, metinler, ek] of ORNEK) {
    assert.notEqual(metinler[yol], temel[yol], `${ad}: kopya değişmedi`);
    const f = kilitFarklari(metinler, kayitli);
    const satir = f.find((x) => x.startsWith(`${yol}: KANONİK ÖZET DEĞİŞTİ`));
    assert.ok(satir, `${ad}: tam kilit görmedi\n  ${f.join('\n  ')}`);
    assert.ok(satir.includes(`~ ${bolum}`), `${ad}: değişen bölüm '${bolum}' söylenmeli\n  ${satir}`);
    assert.ok(satir.includes('--yaz') && satir.includes('PR gövdesine gerekçe'), `${ad}: mesaj talimatı içermeli`);
    assert.equal(f.length, 1, `${ad}: yalnız değişen dosya kırmızı olmalı\n  ${f.join('\n  ')}`);
    const a = akislar(metinler);
    if (ek === 'disabled') assert.equal(devreDisiDugumler(a).length, tabanKapali + 1, `${ad}: disabled kuralı görmedi`);
    else assert.equal(devreDisiDugumler(a).length, tabanKapali, `${ad}: disabled kuralı yanlış alarm`);
    if (ek === 'baglanti') assert.ok(baglantiFarklari(a).length > tabanBaglanti, `${ad}: bağlantı tablosu görmedi`);
    else assert.equal(baglantiFarklari(a).length, tabanBaglanti, `${ad}: bağlantı kuralı yanlış alarm`);
  }
});

// ── 4 · hariç alanların sınırı: n8n'in kendiliğinden değiştirdiği yeşil, sınırın ötesi kırmızı ──
test('Hariç alan sınırı: biçim · düğüm id · sürükleme · instanceId · sabit path webhookId · CRLF yeşil; dal sırası · path\'siz webhookId · meta metni · düğüm sırası · elle sha kırmızı', () => {
  const temel = dosyalariOku();
  const kayitli = kilitMetni(temel);
  const tersSirali = (x) => Array.isArray(x) ? x.map(tersSirali)
    : (x && typeof x === 'object') ? Object.fromEntries(Object.keys(x).reverse().map((k) => [k, tersSirali(x[k])])) : x;
  const akisDegis = (yol, fn, bicim = (wf) => JSON.stringify(wf, null, 2)) => { const wf = JSON.parse(temel[yol]); fn(wf); return { ...temel, [yol]: bicim(wf) }; };
  const dugum = (wf, ad) => wf.nodes.find((x) => x.name === ad);

  // ── YEŞİL: n8n'in insan kararı olmadan değiştirdikleri + biçim ──
  const yesil = { ...temel };
  for (const y of AKISLAR) {
    const wf = JSON.parse(temel[y]);
    wf.id = 'n8n-yeni-kimlik'; wf.meta = { ...(wf.meta || {}), instanceId: 'baska-ornek-0123' };
    wf.nodes.forEach((n, i) => { n.id = `uuid-${i}-yeni`; n.position = [n.position[0] * 2 + 480, n.position[1] * 2 - 160]; });
    for (const n of wf.nodes) if (n.webhookId) n.webhookId = 'rastgele-uuid-yeni';
    yesil[y] = JSON.stringify(tersSirali(wf), null, 4).replace(/\n/g, '\r\n'); // anahtar sırası ters, girinti 4, CRLF
  }
  yesil[SQL] = temel[SQL].replace(/\n/g, '\r\n');
  assert.deepEqual(kilitFarklari(yesil, kayitli), [], 'n8n kimlikleri, sürükleme (sıra korunarak), instanceId, sabit path webhookId, biçim ve CRLF yeşil kalmalı');

  // ── KIRMIZI: sınırın ötesi ──
  // (a) dal sırası: İmza geçerli mi?'nin iki hedefinin tuval yeri takas → v1'de koşma sırası değişir
  const imza = JSON.parse(temel[MB]);
  const [h1, h2] = dalSirasi(imza)['İmza geçerli mi?'];
  assert.ok(h1 && h2, 'İmza geçerli mi? iki hedefli olmalı');
  const dal = akisDegis(MB, (wf) => { const a = dugum(wf, h1); const b = dugum(wf, h2); [a.position, b.position] = [b.position, a.position]; });
  assert.notDeepEqual(dalSirasi(JSON.parse(dal[MB]))['İmza geçerli mi?'], [h1, h2]);
  const kirmizi = {
    'dal sırası (kardeş hedeflerin tuval yeri takas)': [dal, MB, '~ dal sırası'],
    'meta.description (insan yazısı)': [akisDegis(MB, (wf) => { wf.meta.description += ' '; }), MB, '~ akış'],
    'düğüm sırası (nodes dizisi)': [akisDegis(GD, (wf) => { wf.nodes.reverse(); }), GD, '~ düğüm sırası'],
    'disabled: false yazıldı (alan eklendi)': [akisDegis(BK, (wf) => { dugum(wf, 'Bekçi raporu').disabled = false; }), BK, '~ düğüm: Bekçi raporu'],
    'kimlik bilgisi ADI': [akisDegis(MB, (wf) => { dugum(wf, 'Olay kaydı (events)').credentials.postgres.name = 'Başka DB'; }), MB, '~ düğüm: Olay kaydı (events)'],
    'SQL tek boşluk (satır sonuna)': [{ ...temel, [SQL]: temel[SQL].replace('\nbegin\n', '\nbegin \n') }, SQL, '~ bölüm 2 · tek yazıcı'],
  };
  for (const [ad, [metinler, yol, iz]] of Object.entries(kirmizi)) {
    const f = kilitFarklari(metinler, kayitli);
    assert.ok(f.some((x) => x.startsWith(`${yol}:`) && x.includes(iz)), `${ad}: kırmızı olmalı ('${iz}')\n  ${f.join('\n  ')}`);
  }

  // (b) webhookId yalnız sabit path'te hariç: path boş / ifade / :değişken ise webhookId kilitli
  const wh = JSON.parse(temel[MB]);
  const whDugum = wh.nodes.find((n) => n.type === 'n8n-nodes-base.webhook');
  const ikiKimlik = (p) => {
    const a = JSON.parse(JSON.stringify(wh)); const b = JSON.parse(JSON.stringify(wh));
    for (const x of [a, b]) x.nodes.find((n) => n.name === whDugum.name).parameters.path = p;
    b.nodes.find((n) => n.name === whDugum.name).webhookId = 'baska-kimlik';
    return JSON.stringify(kanonikAkis(a)) === JSON.stringify(kanonikAkis(b));
  };
  assert.equal(ikiKimlik('resend-bounce'), true, 'sabit path: webhookId hariç');
  for (const p of ['', '=/{{ $json.x }}', 'olay/:id']) assert.equal(ikiKimlik(p), false, `path '${p}': webhookId kilitli olmalı`);

  // (c) kilit dosyasının kendisi: elle sha · hariç satırı gevşetme · satır silme
  const ilkSha = kayitli.match(/^([0-9a-f]{64}) {2}n8n-workflows\/resend-bekci\.json$/m)[1];
  const elle = kayitli.replace(ilkSha, ilkSha.slice(0, 63) + (ilkSha[63] === '0' ? '1' : '0'));
  assert.ok(kilitFarklari(temel, elle).some((x) => x.startsWith(`${BK}: KANONİK ÖZET DEĞİŞTİ`)), 'elle değiştirilen sha kırmızı');
  const gevsek = kayitli.replace(/^# hariç: .*$/m, (s) => s + ' · düğüm.disabled');
  assert.ok(kilitFarklari(temel, gevsek).some((x) => x.includes('hariç alan listesi değişti')), 'hariç satırı gevşetme kırmızı');
  const eksik = kayitli.split('\n').filter((s) => !s.endsWith('  ' + SQL)).join('\n');
  assert.ok(kilitFarklari(temel, eksik).some((x) => x.startsWith(`${SQL}: kilit dosyasında satırı yok`)), 'silinen satır kırmızı');
});
