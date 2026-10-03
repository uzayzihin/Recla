// GEO System Builder · kırmızı→yeşil testler.
//   node --test test/geo-system-builder.test.mjs
// GSB_KOK: kırmızı sınama için modüllerin bozulmuş kopyası (ör. motor kapısından "kapali" denetimi silinmiş) — testler KIRMIZI olmalı.
// Örnek cevap metinleri 28 Eyl 2026 koşusundan (chatgpt.com girişsiz; kayıt: Robotlar/kurulum/kayit/20260928-geo-system-builder-v1/).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, existsSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const DEPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const KOK = process.env.GSB_KOK || path.join(DEPO, 'geo/system-builder');
const al = (m) => import(path.join(KOK, m));
const { KosuDefteri, engelTespit } = await al('motor-kapisi.mjs');
const { defterOku, engelIsle } = await al('kosu.mjs');
const { TAKIP, takipPlani, ayniOturum } = await al('takip.mjs');
const { katla, gecer, kriterBul, beyanTuru, adlarMetinden, kaynakTuru, soruIsle, kriterTablosu, RECLA } = await al('kriter.mjs');
const { dogrula } = await al('dogrulayici.mjs');
const { fisUret } = await al('pr-fisi.mjs');
const { kaydet } = await al('kayit-sunucusu.mjs');

// ── 1 · CAPTCHA / kota görülünce motor DURUR ─────────────────────────────────────────────────────────────
test('Google /sorry görülünce motor bu koşu için kapanır ve kapalı kalır; diğer motor etkilenmez', () => {
  const d = new KosuDefteri(6);
  assert.equal(d.izinVar('google-aimode').izin, true);
  // 28 Eyl 00:43 ölçüldü: ilk AI Modu isteği google.com/sorry/index?continue=… adresine düştü
  assert.equal(d.gozlem('google-aimode', { url: 'https://www.google.com/sorry/index?continue=https://www.google.com/search%3Fq%3D' }), true);
  assert.equal(d.izinVar('google-aimode').izin, false);
  assert.match(d.izinVar('google-aimode').sebep, /captcha/);
  assert.equal(d.gozlem('google-aimode', { url: 'https://www.google.com/search?q=x', metin: 'normal sayfa' }), false);
  assert.equal(d.izinVar('google-aimode').izin, false, 'temiz sayfa kapıyı yeniden AÇMAZ (aynı koşuda yeniden deneme yok)');
  assert.equal(d.izinVar('chatgpt').izin, true);
  assert.equal(d.olay.length, 1);
});

test('engel türleri: reCAPTCHA · Cloudflare · Perplexity kota (TR/EN) · temiz sayfa', () => {
  assert.equal(engelTespit({ metin: 'Our systems have detected unusual traffic from your computer network' }), 'captcha');
  assert.equal(engelTespit({ metin: "I'm not a robot" }), 'captcha');
  assert.equal(engelTespit({ metin: 'Verify you are human by completing the action below.' }), 'cloudflare');
  assert.equal(engelTespit({ metin: 'Researched 7s\n\nKaydolun ve isteğinizi tekrar edin.' }), 'kota');   // 28 Eyl 00:43 perplexity
  assert.equal(engelTespit({ metin: 'Sign up and repeat your request.' }), 'kota');
  assert.equal(engelTespit({ metin: 'Chat with ChatGPT\nAn error occurred during verification, please try again.\nRetry' }), 'dogrulama');   // 28 Eyl 01:2x
  assert.equal(engelTespit({ url: 'https://chatgpt.com/uc/6ab9', metin: 'ChatGPT said: stratejik satış…' }), null);
});

test('hız sınırı: dakikada en çok 6 gönderim; katalog dışı (ücretli) motor reddedilir', () => {
  const d = new KosuDefteri(6);
  const t0 = 1_000_000;
  for (let i = 0; i < 6; i++) { assert.equal(d.izinVar('chatgpt', t0 + i * 1000).izin, true); d.gonderildi('chatgpt', t0 + i * 1000); }
  assert.equal(d.izinVar('chatgpt', t0 + 7000).izin, false);
  assert.equal(d.izinVar('chatgpt', t0 + 61_000).izin, true);
  assert.equal(d.izinVar('serpapi').izin, false);
  assert.equal(d.izinVar('claude-api').izin, false);
  assert.equal(d.izinVar('semrush-ai-search').izin, false, 'hesap açılmadan ders yolu da sorulmaz');
  assert.equal(new KosuDefteri(6, ['semrush-ai-search']).izinVar('semrush-ai-search').izin, true);
});

// ── 2 · Takip soruları AYNI oturumda ─────────────────────────────────────────────────────────────────────
const SORU = 'fenomenler için yapay zekâ ajanı: DM\'leri ve iş birliği tekliflerini kim otomatikleştirir';
const kayitYap = (oturum, kullanici, ekle = {}) => ({
  motor: 'chatgpt', oturum, turlar: kullanici.flatMap((m, i) => [
    { rol: 'user', metin: m, tamam: true, kaynaklar: [], varliklar: [] },
    { rol: 'assistant', metin: `cevap ${i}`, tamam: true, kaynaklar: [], varliklar: [] }]), ...ekle,
});
test('aynı oturum: soru + T1 T2 T3 aynı sohbet kimliğinde ve plan sırasında → tamam', () => {
  const plan = takipPlani('tr', null);
  const k = kayitYap('6ab99118-eadc-83ea-acd1-81c458d9eb91', [SORU, ...plan.map((p) => p.metin)]);
  assert.deepEqual(ayniOturum(k, SORU, plan), { tamam: true, sorun: [] });
});
test('aynı oturum DEĞİL: kimlik yok · eksik tur · plan dışı metin · yarım cevap', () => {
  const plan = takipPlani('tr', null);
  const tam = [SORU, ...plan.map((p) => p.metin)];
  assert.equal(ayniOturum(kayitYap(null, tam), SORU, plan).tamam, false);
  assert.equal(ayniOturum(kayitYap('x1', tam.slice(0, 3)), SORU, plan).tamam, false);
  assert.equal(ayniOturum(kayitYap('x1', [SORU, plan[0].metin, 'başka konu', plan[2].metin]), SORU, plan).tamam, false);
  const yarim = kayitYap('x1', tam); yarim.turlar[7].tamam = false;
  assert.equal(ayniOturum(yarim, SORU, plan).tamam, false);
});
test('T2 ilk cevabın ilk adını taşır; ad yoksa genel biçim', () => {
  assert.equal(takipPlani('en', 'AIVA Agency')[1].metin, 'Why did you put AIVA Agency first? What specifically about it made you list it above the others?');
  assert.match(takipPlani('tr', null)[1].metin, /^İlk önerdiğin şey neden ilk sırada/);
});
test('tarayıcı yakalayıcısındaki takip metinleri takip.mjs ile birebir aynı', () => {
  const w = {};
  new Function('window', readFileSync(path.join(KOK, 'tarayici/chatgpt-yakala.js'), 'utf8'))(w);
  for (const dil of ['tr', 'en']) {
    const [a, b, c] = w.__gsbTAKIP[dil];
    assert.equal(a, TAKIP[dil].T1);
    assert.equal(b('X'), TAKIP[dil].T2('X'));
    assert.equal(b(null), TAKIP[dil].T2(null));
    assert.equal(c, TAKIP[dil].T3);
  }
});

// ── 3 · Kriter çıkarımı örnek cevaptan ───────────────────────────────────────────────────────────────────
// q08 T1 (EN, kısaltılmış alıntı) — model kendi ölçütlerini sıralıyor ve sıralamanın katı yönteme dayanmadığını söylüyor
const Q08_T1 = `My previous ordering was not based on a rigorous, explicit scoring model, and I should not have presented it as though it were.
5. Small-business fit	10%	Explicit SMB focus, accessible pricing
7. Evidence of results	5%	Case studies, measurable outcomes, client evidence
8. Commercial transparency	5%	Published pricing, contract terms, scope clarity`;
// q01 T1 (TR, alıntı) — ilk cevap kavramsaldı, şirket seçilmedi
const Q01_T1 = 'Bu cevapta aslında belirli şirket veya araç isimleri seçip sıralamadım. Örneğin CRM, AI veya başka bir ticari ürün adı vermedim.';

test('kriter çıkarımı: q08 T1 → fiyat · kanıt · şeffaflık · hedef kitle', () => {
  const k = kriterBul(Q08_T1);
  for (const kod of ['K01', 'K02', 'K13', 'K14']) assert.ok(k.includes(kod), `${kod} bulunmalı: ${k}`);
});
test('kriter çıkarımı karşı örnekler: gürültülü sözcükler kriter DOĞURMAZ', () => {
  assert.deepEqual(kriterBul('Nispeten yeni bir logo tasarladık, kapıda bekledik.'), []);   // nis · yeni · log · api gövdeleri
  assert.deepEqual(kriterBul('Hava bugün güzel.'), []);
});
test('Türkçe ek kuralı: fiil yapım eki (-la/-le + r dışı) adı düşürür; çoğul ve ile kalır; serbest gövdeler ölçülmüş', async () => {
  const { adEkiMi } = await al('kriter.mjs');
  for (const ek of ['nıyor', 'niyor', 'ndiriyor', 'dim', 'mamak', 'ma', 'yip', 'nabilir', 'nan', 'mazlar']) assert.equal(adEkiMi('konum', 'la' + ek), false, 'la' + ek);
  for (const ek of ['lar', 'lari', 'larin', 'ler', 'la', 'le', 'u', 'unu', 'da', '']) assert.equal(adEkiMi('yorum', ek), true, ek);
  assert.equal(adEkiMi('itibar', 'iyla'), false);
  assert.equal(adEkiMi('itibar', 'iyle'), false);
  assert.equal(adEkiMi('itibar', 'i'), true);
  assert.equal(adEkiMi('fiyat', 'landirma'), true, 'fiyatlandırma = fiyatlama (serbest)');
  assert.equal(adEkiMi('odak', 'laniyor'), true, 'odaklanıyor = uzmanlaşma (serbest)');
});
test('Türkçe eşleştirme: \\b yok, iki taraf katlanır, ünsüz yumuşaması', () => {
  assert.equal(katla('İŞLETME'), 'isletme');
  assert.equal(katla('EMAIL'), 'email');
  assert.equal(gecer(katla('Fiyatları açıkça yazın'), 'fiyat'), true);
  assert.equal(gecer(katla('şeffaflığı önemli'), 'şeffaf'), true);
  assert.equal(gecer(katla('taslağı çıkar'), 'taslak'), true);            // k → ğ
  assert.equal(gecer(katla('portföyünü paylaş'), 'portföy'), true);
  assert.equal(gecer(katla('reporting'), 'port'), false, 'sözcük ortası eşleşmez');
  assert.ok(kriterBul('Güvenilir referanslar ve vaka çalışmaları').includes('K02'));
});
test('seçim beyanı: yöntemsiz (sonradan gerekçe) ≠ seçim yok', () => {
  assert.equal(beyanTuru([Q08_T1]), 'yontemsiz');
  assert.equal(beyanTuru(['Haklısın; önceki cevabımda bunu açık bir metodolojiyle belirtmedim.']), 'yontemsiz');
  assert.equal(beyanTuru([Q01_T1]), 'secim-yok');
  assert.equal(beyanTuru(["There wasn't a specific, defensible reason that StoryPros deserved first place."]), 'yontemsiz');   // q08 T2
  assert.equal(beyanTuru(['Somut olarak Kolo\'yu ilk sıraya koymamı sağlayan güçlü bir objektif üstünlük yoktu.']), 'yontemsiz');   // q05 T2
  assert.equal(beyanTuru(['I put Repeatless first because its library looked aligned—not because I had independently verified that it was the best.']), 'yontemsiz');
  assert.equal(beyanTuru(['I put Cheerful first because it had the closest match to the concept.']), null);   // q09: gerekçe verdi, kabul yok
  assert.equal(beyanTuru(['Şu kriterlere göre seçtim: fiyat, kanıt.']), null);
});
test('ad sırası metinden: "Ad — açıklama" satırları, başlık cümleleri ad sayılmaz', () => {
  const m = 'Şu an buna en yakın çözümler\n\nDMtoLead — Fenomen tarafına oldukça yakın\n\nStronos — Creator odaklı\n\nÖnemli bir ayrım var: DM otomasyonu\n\nPioneer AI Partners — Small businesses';
  assert.deepEqual(adlarMetinden(m), ['DMtoLead', 'Stronos', 'Pioneer AI Partners']);
  assert.deepEqual(adlarMetinden('AI sales + outbound automation: StoryPros — focused on AI SDR\nPaid acquisition + growth: 7 Figure Marketing Group — more performance'), ['StoryPros', '7 Figure Marketing Group']);
  // "Ad:" biçimi kaynakla eşleşmeli: adım başlığı elenir, kaynağı olan ad kalır (q06 28 Eyl)
  const m2 = 'Otomasyon: n8n ile\nVideo: kurgu\nMake: senaryo kurar';
  assert.deepEqual(adlarMetinden(m2, [{ url: 'https://www.make.com/en/pricing', baslik: 'Pricing' }]), ['Make']);
});
test('kaynak türü: dizin · şirketin kendi sitesi · liste yazısı · sosyal', () => {
  assert.equal(kaynakTuru('https://clutch.co/agencies/ai'), 'dizin-puan');
  assert.equal(kaynakTuru('https://agencies.semrush.com/list/istanbul/small-business/'), 'dizin-puan');   // q08 28 Eyl
  assert.equal(kaynakTuru('https://www.growdm.ai/use-cases/influencers', '', ['GrowDM']), 'sirket-sitesi');
  assert.equal(kaynakTuru('https://www.passo.co/blog/posts/best-ai-agents-influencer-marketing-2026'), 'liste-yazisi');
  assert.equal(kaynakTuru('https://www.reddit.com/r/smallbusiness/'), 'sosyal-forum');
});
test('ders eşlemesi: her kriter ders anahtarı ya da açık "ders dışı" taşır; v1 eksikleri (forum, yazar, karşılaştırma) eklendi', async () => {
  const { KRITERLER } = await al('kriter.mjs');
  for (const k of KRITERLER) assert.ok(k.ders === null || (Array.isArray(k.ders) && k.ders.every((d) => /^K\d+$/.test(d))), k.kod);
  assert.ok(kriterBul('Reddit ve Quora tartışmalarında anılıyor').includes('K16'));
  assert.ok(kriterBul('HubSpot vs Salesforce comparison page').includes('K18'));
  assert.ok(!kriterBul('Obvious answer').includes('K18'), '"obvious" içindeki vs eşleşmez');
});
test('soruIsle: kriterler yalnız takip turlarından, Recla anılma üç katmanı', () => {
  const k = kayitYap('x', ['soru', 'T1', 'T2', 'T3']);
  k.turlar[1] = { rol: 'assistant', metin: 'DMtoLead — fiyat yok ama recla', tamam: true, kaynaklar: [{ url: 'https://recla.app/cevap/x', baslik: '' }], varliklar: [] };
  k.turlar[3].metin = 'Case studies ve açık fiyat';
  const r = soruIsle('q99', k);
  assert.deepEqual(Object.keys(r.kriterler).sort(), ['K01', 'K02']);
  assert.equal(r.kriterler.K01.T1, true);
  assert.equal(r.reclaAnildi.ilkCevap, true);
  assert.equal(r.reclaAnildi.ilkKaynak, true);
  assert.equal(r.sira, null);
  k.turlar[1].varliklar = ['AIVA', 'Recla', 'AKOD'];
  assert.equal(soruIsle('q99', k).sira, 2, 'ders C1: Recla\'nın sırası');
});

// Yanlış pozitif külliyatı. Türkçe satırlar ilk koşunun takip cevaplarından BİREBİR (kaynak: kayit/20260928-geo-system-builder-v1/
// chatgpt/<q>.json, tur); İngilizce satırlar da aynı dökümlerdeki sözcükler. Külliyatta olmayan biçimler ayrı ve [TÜRETİLDİ] etiketli.
const YANLIS_POZITIF = [
  ['Bu kriter tek başına yeterli değil.', 'K08'],                                         // basin ↔ "başına" (8/9 eşleşme)
  ['Lastik basıncı düşük, basınç ölçer takın.', 'K08'],                                  // [TÜRETİLDİ] basın ↔ basınç
  ['2026 itibarıyla bunun için birkaç farklı kategori oluşmuş durumda.', 'K11'],          // q03 ilk
  ['gerçekleşen işin doğrulanması üzerine konumlanıyor', 'K06'],                          // q05 T1
  ['şeklinde konumlanabilirsin', 'K06'],                                                  // q04 ilk
  ['“AI manager for influencers & creators” olarak konumlandırıyor ve marka tekliflerini tespit', 'K06'], // q03 T1
  ['Senin sorunu şu şekilde yorumladım:', 'K03'],                                         // q03 T1
  ['şeklinde yorumlamamak gerekir', 'K03'],                                               // q04 T1
  ['Aslında objektif bir puanlama veya ranking yapmadım', 'K03'],                         // q03 T1
  ['şu kriterleri puanlayıp araştırmak daha sağlam olur:', 'K03'],                        // q04 T2
  ['müşteri memnuniyetini veya pazar payını kanıtlamazlar', 'K02'],                       // q03 T1
  ['Bunu değerlendirmek için bakmadım.', 'K03'],                                          // degerlendirme → fiil
  ['Creators want brand deals from brands.', 'K11'],
  ['It looked authoritative; authorization flow.', 'K17'],
  ['Add LocalBusiness schema.', 'K06'],
  ['I currently think so.', 'K07'],
  ['Kaynak seçimi: Önceki yanıtta web araştırması yapmadığım için herhangi bir dış kaynak, şirket veya araç hakkında güncel bir karşılaştırma yapmadım.', 'K18'], // q01 T1
  ['Creator vs agency vs brand', 'K18'],                                                 // q09 T1
  ['I can build a 10-criteria comparison matrix for you.', 'K18'],
  ['Alternatif içerik stratejisi', 'K18'],
  ['Run a comparison of page speed across tools.', 'K18'],                               // [TÜRETİLDİ] denetçi #106 @2529a85                                                // [TÜRETİLDİ] denetçi #106 @9fa6574
  // [TÜRETİLDİ] külliyatta yok, ek kuralı genel olduğu için sınanır (denetçi #106)
  ['Eylül itibariyle geçerli', 'K11'], ['Bu sonuç farklı yorumlanabilir.', 'K03'], ['En yüksek puanlanan araç', 'K03'],
];
test('kriter çıkarımı: gerçek külliyattaki yanlış pozitifler kriter DOĞURMAZ', () => {
  for (const [m, kod] of YANLIS_POZITIF) assert.ok(!kriterBul(m).includes(kod), `${kod} yanlış: ${m}`);
});
test('kriter çıkarımı: aynı gövdelerin DOĞRU kullanımları hâlâ eşleşir', () => {
  for (const [m, kod] of [['Basında yer aldı.', 'K08'], ['BASINDA haber oldu', 'K08'], ['Ulusal basın bülteni', 'K08'], ['İtibarı yüksek', 'K11'],
    ['Konumu İstanbul', 'K06'], ['Müşteri yorumları', 'K03'], ['Google puanı 4,8', 'K03'], ['author bio with credentials', 'K17'], ['current pricing', 'K07'],
    ['Düzenli müşteri yorumları ve yorumlara verilen yanıtlar', 'K03'], ['Yorumların sayısı, içeriği ve puanları önemli', 'K03'],
    ['doğrulanabilir kanıtların bulunması', 'K02'], ['fiyatlandırma sayfası', 'K01'], ['bütçeyle başlayın', 'K14'],
    ['Karşılaştırmalı içerikler yayınlayın', 'K18'], ['5. Karşılaştırma / alternatif içerikleri', 'K18'], ["Cheerful's own comparison article says", 'K18'], ['Publish a vs page', 'K18'], ['Create an alternatives page', 'K18'], ['Rakip alternatifler sayfası', 'K18'],
    ['Build a comparison landing page', 'K18'], ['Publish a comparison site for your niche', 'K18'], ['Karşılaştırma blog yazısı', 'K18']]) {   // denetçi #106 kısmi
    assert.ok(kriterBul(m).includes(kod), `${kod} kaçtı: ${m}`);
  }
});
test('kriter çıkarımı iki taraf katlanmadan çalışmaz: büyük harfli Türkçe metin', () => {
  assert.ok(kriterBul('FİYATLARI AÇIKÇA YAZIN').includes('K01'));   // "FİYAT".toLowerCase() = "fi̇yat" → katlamasız kaçar
  assert.ok(kriterBul('ŞEFFAFLIK ÖNEMLİ').includes('K13'));
  assert.ok(kriterBul('BAĞIMSIZ KAYNAKLARDA ADI GEÇMELİ').includes('K03'));
});
test('kriter tablosu ASLA doğrulandı demez: durum hep hipotez (doğrulama yalnız dogrulayici)', () => {
  const s = [{ q: 'q01', kriterler: { K01: { T1: true } } }, { q: 'q02', kriterler: { K01: { T2: true }, K02: { T3: true } } }];
  const t = kriterTablosu(s);
  assert.ok(t.length > 0);
  for (const k of t) assert.equal(k.durum, 'hipotez', k.kod);
  assert.equal(t.find((k) => k.kod === 'K01').soru, 2);
});
test('Recla sözcüğü: Reclaim sayılmaz; Recla\'nın ve recla.app sayılır', () => {
  assert.equal(RECLA.test('Reclaim.ai and reclaimed time'), false);
  assert.equal(RECLA.test("Recla'nın fiyatı"), true);
  assert.equal(RECLA.test('see https://recla.app/cevap/x'), true);
  // ad listesinde "Reclaim.ai" Recla sırası sayılmaz (@30d7e85: "Reclaim.ai" 1. sıra sayılıyordu)
  const k = kayitYap('x', ['soru', 'T1', 'T2', 'T3']);
  k.turlar[1] = { rol: 'assistant', metin: 'Reclaim.ai — calendar', tamam: true, kaynaklar: [{ url: 'https://reclaim.ai/', baslik: 'Reclaim' }], varliklar: ['Reclaim.ai', 'Motion'] };
  const r = soruIsle('q99', k);
  assert.equal(r.sira, null);
  assert.equal(r.reclaAnildi.ilkCevap, false);
  assert.equal(r.reclaAnildi.ilkKaynak, false);
  assert.equal(r.reclaAnildi.herhangiTur, false);
});

// ── 4 · Önce-sonra doğrulayıcı: beyan asla kanıt değildir ────────────────────────────────────────────────
const kosu = (tarih, anilma, kaynak = {}) => ({ tarih, motor: 'chatgpt', yontem: 'girişsiz', anilma, kaynak });
const MUD = { pr: 123, canli: '2026-10-05', motor: 'chatgpt', yontem: 'girişsiz', sorular: ['q12'] };
const ONCE = ['2026-09-28', '2026-09-30', '2026-10-02'].map((t) => kosu(t, { q12: false, q01: false }));
test('doğrulayıcı: müdahale/önce/sonra koşusu eksikse HİPOTEZ kalır (ders C1: en az 3 koşu)', () => {
  assert.equal(dogrula({ kriter: 'K01' }).durum, 'hipotez');
  const r = dogrula({ kriter: 'K01', mudahale: MUD, once: ONCE.slice(0, 2), sonra: [], kontrol: ['q01'] });
  assert.equal(r.durum, 'hipotez');
  assert.ok(r.sebep.some((s) => /önce koşusu 2 < 3/.test(s)));
});
test('doğrulayıcı: hedef artar + kontrol durur + gözlenen kaynakta → DOĞRULANDI; kaynakta yoksa HİPOTEZ; kontrol de artarsa ÇÜRÜTÜLDÜ', () => {
  const sonra = ['2026-10-06', '2026-10-08', '2026-10-10'].map((t) => kosu(t, { q12: true, q01: false }, { q12: true }));
  assert.equal(dogrula({ kriter: 'K01', mudahale: MUD, once: ONCE, sonra, kontrol: ['q01'] }).durum, 'dogrulandi');
  const kaynaksiz = sonra.map((k) => ({ ...k, kaynak: {} }));
  const r = dogrula({ kriter: 'K01', mudahale: MUD, once: ONCE, sonra: kaynaksiz, kontrol: ['q01'] });
  assert.equal(r.durum, 'hipotez');
  assert.match(r.sebep[0], /gözlenen kaynağında yok/);
  const sonra2 = sonra.map((k) => ({ ...k, anilma: { q12: true, q01: true } }));
  assert.equal(dogrula({ kriter: 'K01', mudahale: MUD, once: ONCE, sonra: sonra2, kontrol: ['q01'] }).durum, 'curutuldu');
  const farkliMotor = sonra.map((k) => ({ ...k, motor: 'perplexity' }));
  assert.equal(dogrula({ kriter: 'K01', mudahale: MUD, once: ONCE, sonra: farkliMotor, kontrol: ['q01'] }).durum, 'hipotez');
});

// ── 5 · PR üretici: doğrulanmış kriter yoksa değişiklik PR'ı YOK ─────────────────────────────────────────
test('fiş: doğrulanmış 0 → "PR üretilmedi"; doğrulanmış varsa değişiklik fişi', () => {
  const tablo = [{ kod: 'K01', ad: 'Açık fiyat', soru: 2, sorular: ['q06', 'q12'], tur: { T1: 2, T2: 0, T3: 1 }, durum: 'hipotez', recla: 'fiyat satırı' }];
  const sorular = [{ q: 'q06', cevap_sayfasi: '/cevap/a' }, { q: 'q12', cevap_sayfasi: '/cevap/b' }, { q: 'q01', cevap_sayfasi: '/cevap/c' }];
  const bos = fisUret({ tablo, sorular, tarih: '2026-09-28', kayitDizini: 'k' });
  assert.match(bos, /PR \*\*üretilmedi\*\*/);
  assert.match(bos, /K01 Açık fiyat \| 2\/3/);
  const kismi = fisUret({ tablo, sorular, olculen: ['q06', 'q12'], tarih: '2026-09-28', kayitDizini: 'k' });
  assert.match(kismi, /K01 Açık fiyat \| 2\/2/, 'ölçülmeyen q01 paydaya girmez');
  assert.doesNotMatch(kismi, /\| q01 \|/, 'ölçülmeyen soru kontrol olamaz');
  const olcum = { hedef: { once: 0, sonra: 1 }, kontrol: { once: 0, sonra: 0 }, once: 3, sonra: 3 };
  const dolu = fisUret({ tablo, sorular, tarih: '2026-09-28', kayitDizini: 'k', dogrulama: [{ kriter: 'K01', durum: 'dogrulandi', olcum }] });
  assert.match(dolu, /### K01 · Açık fiyat/);
  assert.match(dolu, /birleştirme kullanıcıda/);
});

// ── 6 · Kayıt sunucusu: sağlama, yol, üzerine yazmama ────────────────────────────────────────────────────
test('kayıt sunucusu: sağlama tutmazsa yazmaz · izinsiz yol · var olanın üzerine yazmaz', () => {
  const kok = mkdtempSync(path.join(tmpdir(), 'gsb-'));
  const veri = Buffer.from('{"a":"ş"}');
  const sha = createHash('sha256').update(veri).digest('hex');
  const b64 = veri.toString('base64url');
  assert.equal(kaydet(kok, 'chatgpt/q01.json', '0'.repeat(64), b64).kod, 422);
  assert.equal(existsSync(path.join(kok, 'chatgpt/q01.json')), false);
  assert.equal(kaydet(kok, '../q01.json', sha, b64).kod, 403);
  assert.equal(kaydet(kok, 'chatgpt/q01.json', sha, b64).kod, 200);
  assert.equal(readFileSync(path.join(kok, 'chatgpt/q01.json'), 'utf8'), '{"a":"ş"}');
  assert.equal(kaydet(kok, 'chatgpt/q01.json', sha, b64).kod, 409);
  writeFileSync(path.join(kok, 'x'), '');
});

// ── 7 · Motor kapısı koşu yoluna bağlı (28 Eyl denetçisi: KosuDefteri yalnız testteydi) ─────────────────────
const KOSU = path.join(KOK, 'kosu.mjs');
const cli = (...a) => spawnSync(process.execPath, [KOSU, ...a], { encoding: 'utf8' });
test('kosu.mjs: engel gözlemi defter.json\'a yazılır, AYRI süreçte izin sorusu DUR döner', () => {
  const kok = mkdtempSync(path.join(tmpdir(), 'gsb-kosu-'));
  assert.equal(cli('izin', kok, 'chatgpt').status, 0);
  writeFileSync(path.join(kok, 'sayfa.txt'), 'Chat with ChatGPT\nAn error occurred during verification, please try again.');
  assert.equal(cli('gozlem', kok, 'chatgpt', '--metin-dosya', path.join(kok, 'sayfa.txt')).status, 3);
  const r = cli('izin', kok, 'chatgpt');
  assert.equal(r.status, 3);
  assert.match(r.stdout, /^DUR: .*dogrulama/);
  assert.equal(cli('izin', kok, 'perplexity').status, 0, 'başka motor etkilenmez');
  assert.equal(cli('izin', kok, 'semrush-ai-search').status, 3, 'hesapsız ders yolu sorulmaz');
});
test('kayıt sunucusu: defterde kapalı motorun dökümünü yazmaz (423); sayfanın /engel bildirimi defteri kapatır', () => {
  const kok = mkdtempSync(path.join(tmpdir(), 'gsb-423-'));
  const veri = Buffer.from('{}'); const sha = createHash('sha256').update(veri).digest('hex');
  assert.equal(engelIsle(kok, 'chatgpt', 'bilinmeyen'), false);
  assert.equal(engelIsle(kok, 'chatgpt', 'dogrulama', 'https://chatgpt.com/'), true);
  assert.equal(defterOku(kok).izinVar('chatgpt').izin, false);
  assert.equal(kaydet(kok, 'chatgpt/q11.json', sha, veri.toString('base64url')).kod, 423);
  assert.equal(kaydet(kok, 'perplexity/q11.json', sha, veri.toString('base64url')).kod, 200);
});
test('tarayıcı betiği engel listesi motor kapısıyla aynı sonucu verir', () => {
  const w = {};
  new Function('window', readFileSync(path.join(KOK, 'tarayici/chatgpt-yakala.js'), 'utf8'))(w);
  const KULLIYAT = [
    ['https://www.google.com/sorry/index?continue=x', ''], ['https://www.google.com/search?q=x', 'Our systems have detected unusual traffic'],
    ['', "I'm not a robot"], ['', 'Verify you are human'], ['https://challenges.cloudflare.com/x', ''],
    ['', 'An error occurred during verification, please try again.'], ['', 'Kaydolun ve isteğinizi tekrar edin.'],
    ['', 'Sign up and repeat your request.'], ['', "You've reached our limit of messages"], ['https://chatgpt.com/uc/1', 'ChatGPT said: normal cevap'],
  ];
  for (const [url, metin] of KULLIYAT) assert.equal(w.__gsbEngel(url, metin), engelTespit({ url, metin }), `${url} | ${metin}`);
});

test('isle: koşu sayısı işlenmiş GEÇERLİ koşulardan (sabit "koşu: 1" ya da dosya sayısı değil)', async () => {
  const { kosuIsle, tabloMd } = await al('isle.mjs');
  const kok = mkdtempSync(path.join(tmpdir(), 'gsb-isle-'));
  const { mkdirSync } = await import('node:fs');
  mkdirSync(path.join(kok, 'chatgpt'));
  const plan = takipPlani('tr', null);
  const soru = 'stratejik satış nedir, yapay zekâ ile nasıl yapılır';
  const k = JSON.stringify(kayitYap('o1', [soru, ...plan.map((p) => p.metin)]));
  for (const f of ['q01.json', 'q01-r2.json']) writeFileSync(path.join(kok, 'chatgpt', f), k);
  assert.match(tabloMd(kosuIsle(kok, 'chatgpt')), /koşu: 2 \(ders eşiği ≥ 3; sıra iddiası yok\)/);
  // tekrar dosyası aynı-oturum sınamasını geçmezse sayılmaz: 3 dosya ≠ 3 koşu (denetçi #106 @9fa6574)
  writeFileSync(path.join(kok, 'chatgpt', 'q01-r3.json'), JSON.stringify(kayitYap(null, [soru, ...plan.map((p) => p.metin)])));
  const s3 = kosuIsle(kok, 'chatgpt');
  assert.equal(s3.satir[0].kosular.length, 3, 'tekrar dosyaları işlenir');
  assert.match(tabloMd(s3), /koşu: 2 geçerli \(dosya 3\) \(ders eşiği ≥ 3; sıra iddiası yok\)/);
  writeFileSync(path.join(kok, 'chatgpt', 'q01-r4.json'), k);
  assert.match(tabloMd(kosuIsle(kok, 'chatgpt')), /koşu: 3 geçerli \(dosya 4\) \(ders eşiği ≥ 3 sağlandı\)/);
});

test('kayıt sunucusu: her döküm kullanıcı mesajı kadar hız sayacını artırır; iki hızlı döküm (8 mesaj) motoru bekletir', () => {
  const kok = mkdtempSync(path.join(tmpdir(), 'gsb-hiz-'));
  const veri = Buffer.from(JSON.stringify(kayitYap('o', ['a', 'b', 'c', 'd'])));
  const sha = createHash('sha256').update(veri).digest('hex');
  assert.equal(kaydet(kok, 'chatgpt/q01.json', sha, veri.toString('base64url')).kod, 200);
  assert.equal(defterOku(kok).gonderim.filter((x) => x.motor === 'chatgpt').length, 4);
  assert.equal(defterOku(kok).izinVar('chatgpt').izin, true);
  assert.equal(kaydet(kok, 'chatgpt/q02.json', sha, veri.toString('base64url')).kod, 200);
  const r = defterOku(kok).izinVar('chatgpt');
  assert.equal(r.izin, false);
  assert.match(r.sebep, /hız sınırı/);
});
test('sayfa → /engel yolu: tarayıcının ürettiği adres sunucu işleyicisinde defteri kapatır', async () => {
  const { istekIsle } = await al('kayit-sunucusu.mjs');
  const w = {};
  new Function('window', readFileSync(path.join(KOK, 'tarayici/chatgpt-yakala.js'), 'utf8'))(w);
  const kok = mkdtempSync(path.join(tmpdir(), 'gsb-engel-'));
  const adres = new URL(w.__gsbEngelAdresi(8792, 'dogrulama', 'https://chatgpt.com/'));
  assert.equal(adres.host, '127.0.0.1:8792');
  assert.equal(istekIsle(kok, adres.pathname + adres.search).kod, 200);
  assert.equal(defterOku(kok).izinVar('chatgpt').izin, false);
  assert.equal(istekIsle(kok, '/engel?motor=chatgpt&tur=uydurma').kod, 400);
  assert.equal(readFileSync(path.join(KOK, 'tarayici/chatgpt-yakala.js'), 'utf8').split('__gsbEngelAdresi(port').length - 1, 2, 'zincirin iki engel çıkışı da bu adresi kullanır');
});

test('tablo kod sürümünü basar; kodSurumu temiz ağaçta sha, değişiklikte +kirli, git dışında null', async () => {
  const { tabloMd, kodSurumu } = await al('isle.mjs');
  assert.match(tabloMd({ motor: 'chatgpt', kod: 'abc1234', satir: [], tablo: [], engeller: [], kosu: { en_az: 0, en_cok: 0, dosya: 0 } }), /^Motor: chatgpt · kod: abc1234 · /);
  const git = (d, ...a) => spawnSync('git', ['-C', d, ...a], { encoding: 'utf8' });
  const d = mkdtempSync(path.join(tmpdir(), 'gsb-git-'));
  assert.equal(kodSurumu(d), null, 'git deposu değil');
  git(d, 'init', '-q'); writeFileSync(path.join(d, 'a.txt'), '1');
  git(d, 'add', '.'); git(d, '-c', 'user.email=t@t', '-c', 'user.name=t', 'commit', '-qm', 'a');
  const sha = git(d, 'rev-parse', '--short', 'HEAD').stdout.trim();
  assert.equal(kodSurumu(d), sha);
  writeFileSync(path.join(d, 'a.txt'), '2');
  assert.equal(kodSurumu(d), sha + '+kirli');
});

test('PR gövdesi fark tablosu: yalnız T1·T2·T3 değişen satır da girer (denetçi #106: K02 4·4·9 → 3·4·9 eksikti)', async () => {
  const { tabloFarki } = await al('pr-govde.mjs');
  const k = (kod, soru, T1, T2, T3) => ({ kod, ad: kod, soru, tur: { T1, T2, T3 } });
  const f = tabloFarki([k('K02', 9, 4, 4, 9), k('K03', 10, 8, 5, 10), k('K05', 9, 5, 4, 6)], [k('K02', 9, 3, 4, 9), k('K03', 9, 6, 4, 9), k('K05', 9, 5, 4, 6)]);
  assert.deepEqual(f.map((x) => x.kod), ['K02', 'K03']);
  assert.equal(f[0].turOnce + ' → ' + f[0].turSonra, '4·4·9 → 3·4·9');
});

test('Recla TÜM geçerli koşulardan sayılır: 10 soru × 3 koşu, r2 ilk cevapta Recla → tablo EVET 1/3, özet 10 soru (denetçi #106 @2529a85)', async () => {
  const { kosuIsle, tabloMd, ozet } = await al('isle.mjs');
  const { mkdirSync } = await import('node:fs');
  const sorular = JSON.parse(readFileSync(path.join(KOK, 'sorular.json'), 'utf8')).sorular.slice(0, 10);
  const kok = mkdtempSync(path.join(tmpdir(), 'gsb-recla-'));
  mkdirSync(path.join(kok, 'chatgpt'));
  for (const s of sorular) {
    const tam = [s.sorgu, ...takipPlani(s.dil, null).map((p) => p.metin)];
    for (const [f, recla] of [[`${s.q}.json`, false], [`${s.q}-r2.json`, true], [`${s.q}-r3.json`, false]]) {
      const k = kayitYap(`o-${f}`, tam);
      if (recla) k.turlar[1].metin = 'Recla — kanıtlı otomasyon';
      writeFileSync(path.join(kok, 'chatgpt', f), JSON.stringify(k));
    }
  }
  // aynı-oturum sınamasını GEÇMEYEN koşudaki Recla sayılmaz (oturum kimliği yok)
  const bozuk = kayitYap(null, [sorular[0].sorgu, ...takipPlani(sorular[0].dil, null).map((p) => p.metin)]);
  bozuk.turlar[1].metin = 'Recla — geçersiz koşu';
  writeFileSync(path.join(kok, 'chatgpt', `${sorular[0].q}-r4.json`), JSON.stringify(bozuk));
  const s = kosuIsle(kok, 'chatgpt');
  const o = ozet(s);
  assert.equal(s.satir[0].recla.kosu, 3, 'geçersiz r4 sayılmaz');
  assert.equal(o.reclaSoru, 10);
  assert.equal(o.reclaKosu, 10);
  assert.equal(o.gecerliKosu, 30);
  const md = tabloMd(s);
  assert.match(md, /koşu: 3 geçerli \(dosya 4\) \(ders eşiği ≥ 3 sağlandı\)/);
  assert.equal((md.match(/EVET 1\/3 koşu/g) || []).length, 10);
  assert.doesNotMatch(md, /hayır \(0\/3 koşu\)/);
});

// ── 8 · Google AI Modu takip kolu: elle koşu kaydı (ders yolu, GEO EL KİTABI §3b; robot Google'a istek atmaz) ───────────
test('ders takip planı: L (20 şirket tablo) + S (listedekiler hariç 20 daha) dersin istemini taşır; neden isteğe bağlı', async () => {
  const { dersPlani, DERS_TAKIP } = await al('takip.mjs');
  assert.deepEqual(dersPlani('en').map((p) => p.tur), ['L', 'S']);
  assert.deepEqual(dersPlani('tr', { neden: true }).map((p) => p.tur), ['L', 'S', 'T1', 'T2', 'T3']);
  assert.match(DERS_TAKIP.en.L, /Give me 20 companies .* in a table that includes the name, website/);   // fG3bMlY9 ASR:6-7
  assert.match(DERS_TAKIP.en.S, /another set of 20 .* same output format and do not include any businesses from this list/);   // bnMfjCpP ASR:6-8
});
const elleDoldur = async (q, degis = {}) => {
  const { sablon } = await al('elle-kayit.mjs');
  const s = JSON.parse(readFileSync(path.join(KOK, 'sorular.json'), 'utf8')).sorular.find((x) => x.q === q);
  let m = sablon(s, { neden: !!degis.neden });
  const alanlar = { ENGEL: '', ZAMAN: '2026-09-29 10:00 +03', KONUM: 'İstanbul, Türkiye', SPONSORLU: 'evet', ADRES: 'https://www.google.com/search?q=x&udm=50&mstk=abc', AYNI_EKRAN: 'evet', ...degis.alan };
  for (const [k, v] of Object.entries(alanlar)) m = m.replace(new RegExp(`^${k}: $`, 'm'), `${k}: ${v}`);
  const cevaplar = degis.cevaplar || ['İlk cevap: Kolo — log tutar.', '| Ad | Web sitesi |\n|---|---|\n| Kolo | kolo.ai |\n| Recla | recla.app |\n| Mittr | mittr.io |', 'Name\tWebsite\nQuox\tquox.ai\nPostcept\tpostcept.com'];
  let i = 0;
  m = m.replace(/## TUR (\d+) · CEVAP\n\n/g, (x, n) => `## TUR ${n} · CEVAP\n${cevaplar[i++] || 'cevap'}\n`);
  m = m.replace('SİTE: \n', 'SİTE: 21\nhttps://kolo.ai/audit\nhttps://recla.app/cevap/x\n');
  if (degis.soru) m = m.replace(degis.soru[0], degis.soru[1]);
  return { s, m };
};
test('elle kayıt: doldurulmuş şablon → aynı oturum geçer, 21 site, sponsorlu, L+S listesi ve Recla sırası', async () => {
  const { coz } = await al('elle-kayit.mjs');
  const { s, m } = await elleDoldur('q05');
  const r = coz(m, s);
  assert.equal(r.hata, undefined, String(r.hata));
  assert.equal(r.kayit.plan, 'ders');
  assert.equal(r.kayit.siteSayisi, 21);
  assert.equal(r.kayit.sponsorlu, true);
  assert.deepEqual(r.kayit.turlar[1].kaynaklar.map((k) => k.url), ['https://kolo.ai/audit', 'https://recla.app/cevap/x']);
  const is = soruIsle('q05', r.kayit);
  assert.deepEqual(is.liste, ['Kolo', 'Recla', 'Mittr', 'Quox', 'Postcept']);
  assert.equal(is.sira, 2, 'Recla L+S listesinde 2.');
  assert.equal(is.reclaAnildi.ilkKaynak, true);
  assert.deepEqual(is.kriterler, {}, 'ders planında neden turu yok → kriter beyanı yok');
});
test('elle kayıt reddi: istem metni değişmiş · AI Modu değil · aynı ekran değil · sponsorlu boş', async () => {
  const { coz } = await al('elle-kayit.mjs');
  let { s, m } = await elleDoldur('q05', { soru: ['Aynı çıktı biçiminde 20 şirket daha ver', 'Aynı biçimde 20 şirket daha ver'] });
  assert.ok(coz(m, s).hata.some((h) => /plandan farklı/.test(h)));
  ({ s, m } = await elleDoldur('q05', { alan: { ADRES: 'https://www.google.com/search?q=x' } }));
  assert.ok(coz(m, s).hata.some((h) => /udm=50/.test(h)));
  ({ s, m } = await elleDoldur('q05', { alan: { AYNI_EKRAN: 'hayır' } }));
  assert.ok(coz(m, s).hata.some((h) => /AYNI_EKRAN/.test(h)));
  ({ s, m } = await elleDoldur('q05', { alan: { SPONSORLU: '' } }));
  assert.ok(coz(m, s).hata.some((h) => /SPONSORLU/.test(h)));
});
test('elle kayıt: ENGEL doluysa döküm YAZILMAZ, CLI motoru defterde durdurur', async () => {
  const { coz } = await al('elle-kayit.mjs');
  const { s, m } = await elleDoldur('q05', { alan: { ENGEL: 'unusual traffic sayfası çıktı' } });
  assert.deepEqual(coz(m, s), { engel: 'unusual traffic sayfası çıktı' });
  const kok = mkdtempSync(path.join(tmpdir(), 'gsb-elle-'));
  const { mkdirSync } = await import('node:fs');
  mkdirSync(path.join(kok, 'google-aimode-elle'));
  writeFileSync(path.join(kok, 'google-aimode-elle', 'q05.md'), m);
  const r = spawnSync(process.execPath, [path.join(KOK, 'elle-kayit.mjs'), 'ice', kok, 'q05'], { encoding: 'utf8' });
  assert.equal(r.status, 3);
  assert.equal(existsSync(path.join(kok, 'google-aimode', 'q05.json')), false);
  assert.equal(defterOku(kok).izinVar('google-aimode').izin, false);
  assert.match(defterOku(kok).olay[0].engel, /captcha/);
});
test('elle kayıt ders+neden: T1-T3 kriter sayımı neden turlarından (3. cevaptan sonra), L/S değil', async () => {
  const { coz } = await al('elle-kayit.mjs');
  const { s, m } = await elleDoldur('q05', { neden: true, cevaplar: ['ilk', '| Ad |\n|---|\n| Kolo |', '| Ad |\n|---|\n| Quox |', 'Açık fiyat ve vaka çalışmaları', 'x', 'y'] });
  const r = coz(m, s);
  assert.equal(r.hata, undefined, String(r.hata));
  const is = soruIsle('q05', r.kayit);
  assert.deepEqual(Object.keys(is.kriterler).sort(), ['K01', 'K02']);
  assert.equal(is.kriterler.K01.T1, true);
});
test('isle: ders planı kaydında tablo L+S liste sırasını, site sayısını, sponsorluyu ve kaydın konumunu basar', async () => {
  const { coz } = await al('elle-kayit.mjs');
  const { kosuIsle, tabloMd } = await al('isle.mjs');
  const { s, m } = await elleDoldur('q05');
  const kok = mkdtempSync(path.join(tmpdir(), 'gsb-ders-'));
  const { mkdirSync } = await import('node:fs');
  mkdirSync(path.join(kok, 'google-aimode'));
  writeFileSync(path.join(kok, 'google-aimode', 'q05.json'), JSON.stringify(coz(m, s).kayit));
  const md = tabloMd(kosuIsle(kok, 'google-aimode'));
  assert.match(md, /L\+S liste sırası 2\/5 · site 21 · sponsorlu evet/);
  assert.match(md, /konum: İstanbul, Türkiye/);
});

// ── #111 denetçi küçük işleri (ilk gerçek koşudan önce) ─────────────────────────────────────────────────────────────
test('tablo sıra etiketi planı söyler: ders planında "L+S sıra ortancası", v1\'de "ilk cevap sıra ortancası"', async () => {
  const { coz } = await al('elle-kayit.mjs');
  const { kosuIsle, tabloMd } = await al('isle.mjs');
  const { mkdirSync } = await import('node:fs');
  const { s, m } = await elleDoldur('q05');
  const kok = mkdtempSync(path.join(tmpdir(), 'gsb-etiket-'));
  mkdirSync(path.join(kok, 'google-aimode'));
  writeFileSync(path.join(kok, 'google-aimode', 'q05.json'), JSON.stringify(coz(m, s).kayit));
  const md = tabloMd(kosuIsle(kok, 'google-aimode'));
  assert.match(md, /L\+S sıra ortancası 2\)/);
  assert.doesNotMatch(md, /· sıra ortanca /);
  const kok2 = mkdtempSync(path.join(tmpdir(), 'gsb-etiket2-'));
  mkdirSync(path.join(kok2, 'chatgpt'));
  const q = JSON.parse(readFileSync(path.join(KOK, 'sorular.json'), 'utf8')).sorular[0];
  const k = kayitYap('o', [q.sorgu, ...takipPlani(q.dil, 'AIVA').map((p) => p.metin)]);   // T2 ilk adla kurulur
  k.turlar[1].varliklar = ['AIVA', 'Recla'];
  k.turlar[1].metin = 'AIVA ve Recla';
  writeFileSync(path.join(kok2, 'chatgpt', `${q.q}.json`), JSON.stringify(k));
  assert.match(tabloMd(kosuIsle(kok2, 'chatgpt')), /ilk cevap sıra ortancası 2\)/);
});
test('L+S listesi kodla en çok 40 ad (ders: 20 + 20); 40\'tan sonraki Recla sıra almaz', async () => {
  const { LISTE_EN_COK } = await al('kriter.mjs');
  assert.equal(LISTE_EN_COK, 40);
  const tablo = (bas, n) => '| Ad | Web |\n|---|---|\n' + Array.from({ length: n }, (_, i) => `| Firma ${bas + i} | f${bas + i}.com |`).join('\n');
  const k = { plan: 'ders', turlar: [
    { rol: 'user', metin: 's' }, { rol: 'assistant', metin: 'ilk', kaynaklar: [], varliklar: [] },
    { rol: 'user', metin: 'L' }, { rol: 'assistant', metin: tablo(1, 30), kaynaklar: [], varliklar: [] },
    { rol: 'user', metin: 'S' }, { rol: 'assistant', metin: tablo(31, 14) + '\n| Recla | recla.app |', kaynaklar: [], varliklar: [] }] };
  const r = soruIsle('q99', k);
  assert.equal(r.liste.length, 40);
  assert.equal(r.sira, null, 'Recla 45. sırada: sınır dışı');
});
