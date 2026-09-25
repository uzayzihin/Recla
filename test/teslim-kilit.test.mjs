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
// Kapsam · GÖÇ KURALI (5. tur): 0077'nin nesnelerine (adları 0077'den otomatik) 0077 dışındaki bir göç dokunursa
//   KIRMIZI: "0077 nesnesi X başka göçte değişiyor: bilinçliyse kilit tablosuna gerekçeyle ekle" (GOC_IZINLERI).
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
  GOC_0077, GOC_IZINLERI, GOC_IZNI_OZET, gocDenetimi, nesneler0077, gocIhlalleri, gocIzniSorunlari,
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

// ── 5 · GÖÇ KURALI: 0077'nin nesneleri başka göçte değişmez (5. tur, sınayıcı S07 · S08) ─────────────────────
// Kilit 0077'nin baytlarını tutar; Postgres'te son sözü son göç söyler. 4. turda yeni bir 0078 resend_bekci_raporu'nu
// `create or replace` ile yeniden tanımladı (Y14 ve Y18'in aynısı, 0077'ye dokunmadan): node 84/84 · teslim 40/40 ·
// n8n 54/54 YEŞİL, veritabanındaki tanım değişmişti (sınayıcı, pg_get_functiondef). Nesne adları elle yazılmaz,
// 0077'den çıkarılır; aşağıdaki liste çıkarıcının kendisini sınar (boş dönerse kural sessizce hiçbir şey görmez).
const NESNELER_0077 = [
  { tur: 'index', ad: 'events_resend_svix_uq' },
  { tur: 'index', ad: 'events_resend_email_idx' },
  { tur: 'function', ad: 'resend_olay_yaz' },
  { tur: 'function', ad: 'resend_imza_beklenen' },
  { tur: 'view', ad: 'resend_teslim' },
  { tur: 'function', ad: 'resend_bekci_raporu' },
];

test('Göç kuralı: 0077 nesneleri 0077\'den otomatik çıkar; supabase/migrations/ altında 0077 dışındaki hiçbir dosya onları create/replace/alter/drop/grant/revoke etmiyor', () => {
  const { nesneler, gocler, farklar } = gocDenetimi();
  assert.deepEqual(nesneler, NESNELER_0077, '0077\'den çıkan nesne listesi değişti: 0077 bilerek değiştiyse bu listeyi de güncelle');
  assert.ok(Object.keys(gocler).length >= 60 && !(GOC_0077 in gocler), `taranan göç sayısı ${Object.keys(gocler).length}; 0077 taranmaz`);
  assert.deepEqual(farklar, [], `\n  GÖÇ KURALI KIRMIZI\n  ${farklar.join('\n  ')}\n`);
  // 25 Eyl (0080): ilk izin. Bekçinin ilk canlı koşusu (04:00, yürütme 621) yanlış alarm verdi; 0080 yalnız resend_bekci_raporu'nu
  // değiştirir (imza aynı), 0077 dosyası ve nesne listesi değişmedi. Gerekçe kanonik.mjs'de, kırmızı örnek teslim_bekcisi_sinama.py 41-44.
  assert.deepEqual(GOC_IZINLERI.map((z) => `${z.dosya} → ${z.nesne}`),
    ['supabase/migrations/0080_bekci_yanlis_alarm.sql → resend_bekci_raporu'],
    'izin tablosu: yalnız 0080 → resend_bekci_raporu; yeni izin eklenirse bu satır da gerekçeyle güncellenir');
});

// Kırmızı örnek: S07 · S08 sınayıcının mut.py'sinden BİREBİR (scratchpad/sinayici-fb235e3/mut.py: 0077'nin bölüm 5
// fonksiyonu + tek değişiklik, başına '-- 0078 · bekçi raporu ince ayar'). Karşı örnekler de yazılı: yanlış pozitif,
// kaçırmadan pahalıdır (Recla/CLAUDE.md §4) → 0077 nesnesini ÇAĞIRAN, OKUYAN, adı benzeyen, yorumda anan yeşil kalır.
test('Kırmızı örnek (göç): S07 · S08 birebir 0078 → kırmızı, nesne adıyla; 11 başka dokunma biçimi kırmızı; 11 karşı örnek yeşil; izin tablosu yalnız izin verdiğini geçirir', () => {
  const sql = dosyalariOku()[SQL];
  const n = nesneler0077(sql);
  const i = sql.indexOf('create or replace function resend_bekci_raporu(');
  let j = sql.indexOf('grant execute on function resend_bekci_raporu(timestamptz, interval, interval) to service_role;');
  j = sql.indexOf('\n', j) + 1;
  const B5 = sql.slice(i, j);
  assert.ok(i > 0 && j > i && B5.split("u.created_at > p_simdi - interval '24 hours'").length === 2 && B5.split('when son_id is null ').length === 2);
  const S07 = '-- 0078 · bekçi raporu ince ayar\n' + B5.replace("u.created_at > p_simdi - interval '24 hours'", "u.created_at > p_simdi - interval '24 hours' * 7");
  const S08 = '-- 0078 · bekçi raporu ince ayar\n' + B5.replace('when son_id is null ', 'when son_id is not null ');
  const Y = 'supabase/migrations/0078_bekci_ince_ayar.sql';
  const tek = (metin, izinler = []) => gocIhlalleri(n, { [Y]: metin }, izinler);

  for (const [ad, metin] of [['S07', S07], ['S08', S08]]) {
    const f = tek(metin);
    assert.equal(f.length, 1, `${ad}: tek nesne, tek satır beklenir\n  ${f.join('\n  ')}`);
    assert.ok(f[0].startsWith(`${Y}: 0077 nesnesi resend_bekci_raporu (fonksiyon) başka göçte değişiyor: bilinçliyse kilit tablosuna gerekçeyle ekle`), `${ad}: mesaj\n  ${f[0]}`);
    assert.ok(f[0].includes('GOC_IZINLERI') && f[0].includes('--yaz') && /satır 2 · \d+ · \d+ · ilk ifade: create or replace function resend_bekci_raporu\(/.test(f[0]), `${ad}: satır ve ifade\n  ${f[0]}`);
  }

  // [ad, metin, beklenen nesne] — başka dokunma biçimleri (S09, S10 sınayıcıdan birebir)
  const KIRMIZI = [
    ['S09 indeks düşürme', '-- 0078 · indeks temizliği\ndrop index if exists events_resend_svix_uq;\n', 'events_resend_svix_uq'],
    ['S10 anon\'a yetki', '-- 0078 · yetki\ngrant execute on function resend_imza_beklenen(text, text, text) to anon, authenticated;\n', 'resend_imza_beklenen'],
    ['büyük harf + şema', 'CREATE OR REPLACE VIEW public.resend_teslim AS select 1;', 'resend_teslim'],
    ['tırnaksız büyük ad', 'DROP VIEW RESEND_TESLIM;', 'resend_teslim'],
    ['alter function', 'alter function resend_olay_yaz(text, text, text, jsonb, text, text) security definer;', 'resend_olay_yaz'],
    ['drop listesinin 2. adı', 'drop function if exists foo(int), public.resend_bekci_raporu(timestamptz, interval, interval) cascade;', 'resend_bekci_raporu'],
    ['araya yorum + tırnaklı ad', 'create /* araya */ or replace function "resend_imza_beklenen"(p text) returns text language sql as $$ select p $$;', 'resend_imza_beklenen'],
    ['dinamik SQL (execute)', "do $$ begin execute 'drop view resend_teslim'; end $$;", 'resend_teslim'],
    ['revoke', 'revoke all on resend_teslim from service_role;', 'resend_teslim'],
    ['görünüme tetik', 'create trigger t instead of insert on resend_teslim for each row execute function f();', 'resend_teslim'],
    ['alter index', 'alter index events_resend_email_idx rename to x;', 'events_resend_email_idx'],
  ];
  for (const [ad, metin, nesne] of KIRMIZI) {
    const f = tek(metin);
    assert.equal(f.length, 1, `${ad}: kırmızı olmalı\n  ${f.join('\n  ')}`);
    assert.ok(f[0].includes(`0077 nesnesi ${nesne} (`), `${ad}: nesne ${nesne} söylenmeli\n  ${f[0]}`);
  }

  const YESIL = [
    ['çağrı', 'select resend_bekci_raporu();'],
    ['görünümü okuyan yeni görünüm', 'create or replace view resend_teslim_ozet as select * from resend_teslim;'],
    ['ön eki aynı başka fonksiyon', 'create or replace function resend_bekci_raporu_v2() returns int language sql as $$ select 1 $$;'],
    ['satır yorumu', "-- create or replace function resend_bekci_raporu eskiden 0077'deydi\nselect 1;"],
    ['iç içe blok yorum', '/* drop view resend_teslim; /* iç */ grant all on resend_teslim to anon; */ select 1;'],
    ['aynı tabloda başka indeks', "create index if not exists events_x on events ((payload->>'email_id'));"],
    ['comment on (açıklama)', "comment on function resend_bekci_raporu(timestamptz, interval, interval) is 'x';"],
    ['gövdede çağıran fonksiyon', "create or replace function x() returns int language plpgsql as $$ begin perform resend_olay_yaz('a','b','c','{}','d','e'); return 1; end $$;"],
    ['başka tabloda 0077 fonksiyonunu çağıran tetik', 'create trigger t2 after insert on messages for each row execute function resend_olay_yaz();'],
    ['metin içinde -- ve E-kaçışı', "select 'it''s -- yorum değil'; select E'\\'--'; insert into events(type) values ('resend.x');"],
    ['tırnaklı BÜYÜK ad (başka nesne)', 'drop view if exists "RESEND_TESLIM";'],
  ];
  for (const [ad, metin] of YESIL) assert.deepEqual(tek(metin), [], `${ad}: yanlış alarm`);

  // izin tablosu: yalnız izin verilen dosya + nesne geçer; gerekçesiz izin tablonun kendisinde kırmızı
  const gerekce = 'ölçüldü: örnek gerekçe — bekçi raporunun penceresi bilerek genişletildi, PR gövdesinde neden ve etkisi yazılı.';
  assert.deepEqual(tek(S07, [{ dosya: Y, nesne: 'resend_bekci_raporu', gerekce }]), [], 'izin verilen dosya + nesne yeşil');
  assert.equal(tek(S07, [{ dosya: 'supabase/migrations/0079_baska.sql', nesne: 'resend_bekci_raporu', gerekce }]).length, 1, 'başka dosyaya verilen izin geçirmez');
  assert.equal(tek(S07 + '\ndrop view resend_teslim;', [{ dosya: Y, nesne: 'resend_bekci_raporu', gerekce }]).length, 1, 'izin yalnız adı geçen nesneyi kapsar');
  const sorun = gocIzniSorunlari(n, { [Y]: S07 }, [{ dosya: Y, nesne: 'resend_bekci_raporu', gerekce: 'kısa' }, { dosya: Y, nesne: 'yok_boyle', gerekce }, { dosya: 'x.sql', nesne: 'resend_teslim', gerekce }]);
  assert.equal(sorun.length, 3, `izin tablosu denetimi\n  ${sorun.join('\n  ')}`);

  // izin listesi kilit dosyasının başlığında: tabloya izin eklemek (ya da başlığı elle değiştirmek) kilit farkı doğurur
  const kayitli = kilitMetni(dosyalariOku());
  assert.match(kayitli, new RegExp(`^# göç izni: ${GOC_IZNI_OZET.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'm'));
  const elle = kayitli.replace(/^# göç izni: .*$/m, `# göç izni: ${Y} → resend_bekci_raporu`);
  assert.ok(kilitFarklari(dosyalariOku(), elle).some((x) => x.includes('0077 göç izni listesi değişti')), 'başlıktaki izin satırı değişince kırmızı');
});
