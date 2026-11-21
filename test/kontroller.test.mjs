// =============================================================================
// P-TK5a · kontroller canlıya — teşhis akışı + giden/gelen e-posta kapıları
// =============================================================================
// n8n JSON'larından Code düğümlerinin KAYNAĞI okunur ve node:vm içinde gerçek girdilerle
// koşar (n8n "Run Once for All Items" taklidi, çıplak bağlam: require yok). Ağ yok,
// veritabanı yok, e-posta yok.
//
//   node --test test/kontroller.test.mjs
//   KONTROLLER_DIZIN=<başka n8n-workflows> node --test test/kontroller.test.mjs   (önce/sonra ölçümü)
//
// Külliyat: test/kontroller-kulliyat.json — $/Robotlar/_ortak/tr_kulliyat.json'dan ÜRETİLİR
// (ret 99 + 73 · kanal_ret 6 + 9 · tani_* · sina.js fikstürü), elle yazılmaz. Her kural için hem
// "eşleşmesi gerekenler" (kaçırma) hem "eşleşmemesi gerekenler" (yanlış pozitif) koşar
// (Recla/CLAUDE.md §4). Sayılar t.diagnostic ile basılır; kabul: kaçırma 0 · YP 0.
// Dersler: L9wbBnCJ:39 (stop → listeden çıkar) · CR9EkffM:27 (çıkar beni → tartışma) ·
// hyPcJJpW:22 (bad kullanılmaz, good güvenli) · JyW8M2wX:25 (kural, öneri değil).
// PR #48 2. tur (denetçi bulguları): sınır vakaları · kanal reddi (ret_turu='kanal') · 'reply' muafiyeti
// kaldırıldı · adres karşılaştırması adresNorm (Türkçe harf katlanmaz).
// =============================================================================
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import crypto from 'node:crypto';

const KOK = path.join(path.dirname(new URL(import.meta.url).pathname), '..');
const DIR = process.env.KONTROLLER_DIZIN || path.join(KOK, 'n8n-workflows');
const K = JSON.parse(fs.readFileSync(path.join(KOK, 'test', 'kontroller-kulliyat.json'), 'utf8'));

const akis = (f) => JSON.parse(fs.readFileSync(path.join(DIR, f), 'utf8'));
const dugum = (f, ad) => {
  const n = akis(f).nodes.find((x) => x.name === ad);
  assert.ok(n, `${f}: '${ad}' düğümü yok`);
  return n;
};
const kod = (f, ad) => dugum(f, ad).parameters.jsCode;
// Her Code düğümü TEK bir vm bağlamında bir kez derlenir, sonra her girdiyle çağrılır.
// Ölçüldü 23 Eyl (Node 24.14): her çağrıda yeni bağlam açmak (~500 bağlam) 20 koşuda 2 kez
// SIGSEGV (çıkış 139) verdi; tek derleme ile 40/40 temiz. n8n de düğüm kodunu fonksiyon
// gövdesi olarak koşar (üst düzey `return` serbest). vm'den dönen nesne düz JSON'a çevrilir.
const _derlenmis = new Map();
function kos(js, { $json, $, $env, Date: tarih } = {}) {
  let f = _derlenmis.get(js);
  if (!f) {
    f = vm.runInNewContext('(function ($json, $, $env, Date) {\n' + js + '\n})');
    _derlenmis.set(js, f);
  }
  return JSON.parse(JSON.stringify(f($json, $, $env, tarih || Date)));
}

// ── TR çekirdeği ─────────────────────────────────────────────────────────────
const BAS = '// ── TR ÇEKİRDEK BAŞI';
const SON = '// ── TR ÇEKİRDEK SONU';
function cekirdek(js) {
  const a = js.indexOf(BAS), b = js.indexOf(SON);
  return a < 0 || b < 0 ? null : js.slice(a, js.indexOf('\n', b) + 1);
}
const sha = (s) => crypto.createHash('sha256').update(s, 'utf8').digest('hex');

test('tr çekirdeği: üç Code düğümünde bayt bayt aynı ve _ortak/tr.js ile aynı (sha256)', (t) => {
  const kopyalar = {
    'isletme-tanisi · Doğrula': cekirdek(kod('isletme-tanisi.json', 'Doğrula + teşhisi kur')),
    'mail-outbound · Kapı': cekirdek(kod('mail-outbound.json', 'Kapi karari (TR uyum)')),
    'mail-inbound · parse': cekirdek(kod('mail-inbound.json', 'To header parse (alias+lead_id)')),
  };
  const eksik = Object.entries(kopyalar).filter(([, v]) => v === null).map(([k]) => k);
  t.diagnostic(`çekirdek taşıyan düğüm: ${3 - eksik.length}/3 · eksik: ${eksik.join(', ') || '-'}`);
  assert.deepEqual(eksik, [], 'çekirdek işaretleri yok');
  for (const [ad, v] of Object.entries(kopyalar)) {
    assert.equal(sha(v), K.tr_cekirdek_sha256, `${ad}: _ortak/tr.js çekirdeğinden ayrışmış`);
  }
});

// ── 1 · isletme-tanisi · Doğrula düğümü ──────────────────────────────────────
function teshisKos(js, m, girdi = K.teshis.girdi) {
  const kapi = { isletme: girdi.isletme, sehir: girdi.sehir, t0: 0, sayac: 1, ...girdi };
  const y = { content: [{ type: 'text', text: JSON.stringify(m) }], stop_reason: 'end_turn', usage: {}, model: 'sinama' };
  return kos(js, { $: () => ({ first: () => ({ json: kapi }) }), $json: y, Date })[0].json;
}
const TANI = {
  tani_fiyat: ['teklif.sonuc', /teklif\.fiyat_var/],
  tani_kanit: ['teklif.sonuc', /teklif\.dayanaksiz_kanit\.sonuc/],
  tani_sayi: ['eslesme.cumle', /uydurma_sayi/],
  tani_cunku: ['teklif.farklilastirici', /teklif\.cunku_tekrari/],
  tani_biz_kipi: ['teklif.farklilastirici', /teklif\.biz_kipi\.farklilastirici/],
};
function taniYakalar(js, alan, desen, metin) {
  const m = structuredClone(K.teshis.temiz);
  if (alan.startsWith('teklif.')) m.teklif[alan.slice(7)] = metin; else m.eslesme.cumle = metin;
  const r = teshisKos(js, m);
  return r.ok === false && desen.test(r.ayrinti || '');
}

// Paket = ilk adım. 29 Eyl 21:40 Kaynak İzi hükmü (kullanıcı 21:24 "derslerın talimatlari karar versin"; 19:11 "ucretsiz yok artik"):
// ilk adım ÜCRETSİZ teşhis görüşmesi, ücretsiz İŞ yok. Paketin ücret alanı tek kaynaktaki cümle (tools/kur/teshis_metin.py TESHIS_TR,
// sonundaki nokta kutuda basılır). 24 Eyl'in "Pilot · ücretsiz, yalnız ilk vaka için; … teyit" paketi ve 22 Eyl'in 'Discovery' ·
// "Starter $75 · Professional $250" paketi KIRMIZI. Karşılaştırma katlanmış metinle (rcTrKatla eşdeğeri, Recla/CLAUDE.md §2);
// gövde araması, \b yok (§1).
const TESHIS_TR = fs.readFileSync(path.join(KOK, 'tools', 'kur', 'teshis_metin.py'), 'utf8').match(/^TESHIS_TR = "(.*)"$/m)[1];
const KATLA = { 'Ç': 'c', 'Ğ': 'g', 'I': 'i', 'İ': 'i', 'Ö': 'o', 'Ş': 's', 'Ü': 'u', 'Â': 'a', 'Î': 'i', 'Û': 'u',
  'ç': 'c', 'ğ': 'g', 'ı': 'i', 'ö': 'o', 'ş': 's', 'ü': 'u', 'â': 'a', 'î': 'i', 'û': 'u' };
const katla = (s) => String(s ?? '').normalize('NFC').replace(/[ÇĞIİÖŞÜÂÎÛçğıöşüâîû]/g, (h) => KATLA[h])
  .normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
function paketSorunlari(p) {
  const s = [];
  if (!p || p.ad !== 'Teşhis') s.push(`ad '${p && p.ad}' ≠ 'Teşhis'`);
  if (!p || katla(p.ucret + '.') !== katla(TESHIS_TR)) s.push('ucret teşhis cümlesi (teshis_metin.py) değil');
  const hepsi = katla([p && p.ad, p && p.ucret, p && p.sonrasi].join(' '));
  for (const g of ['ilk vaka', 'pilot', 'teyit', 'vaka izni']) if (hepsi.includes(g)) s.push(`ücretsiz iş gövdesi '${g}' var`);
  if (JSON.stringify(p ?? {}).includes('$')) s.push('pakette $ var (kutu rakam basmaz)');
  return s;
}
const ESKI_PAKET = "{ ad: 'Discovery', ucret: 'ücretsiz, referans karşılığı', sonrasi: 'Starter $75 · Professional $250', ders: '01KYKP0G1ZW52501KF6JB523H8' }";
function eskiPaketliKod(js) {
  const m = js.match(/const PAKET = \{[\s\S]*?\};/g) || [];
  assert.equal(m.length, 1, `Doğrula düğümünde 'const PAKET' tanımı ${m.length} kez (1 bekleniyor): karşı örnek kurulamadı`);
  return js.replace(m[0], () => 'const PAKET = ' + ESKI_PAKET + ';');
}

test('isletme-tanisi: temiz yargı geçer, teşhis sunucu tablosundan kurulur', () => {
  const r = teshisKos(kod('isletme-tanisi.json', 'Doğrula + teşhisi kur'), K.teshis.temiz);
  assert.equal(r.ok, true, r.ayrinti);
  assert.equal(r.teshis.uyarilar.length, 2, 'api/isletme.js teshisMi() iki uyarı ister');
  assert.equal(r.teshis.paket.ad, 'Teşhis');   // #779: teşhis süreli görüşme değil, anında teslim edilen iş
  assert.equal(r.teshis.paket.ucret + '.', TESHIS_TR, 'paket ücreti teşhis cümlesiyle birebir değil');
  assert.deepEqual(paketSorunlari(r.teshis.paket), []);
});

test('isletme-tanisi: paket kapısı iki yönlü (yeşil: akıştaki teşhis görüşmesi · kırmızı: eski Discovery ve Pilot paketleriyle kurulan akış)', (t) => {
  const js = kod('isletme-tanisi.json', 'Doğrula + teşhisi kur');
  const yesil = paketSorunlari(teshisKos(js, K.teshis.temiz).teshis.paket);
  const eski = teshisKos(eskiPaketliKod(js), K.teshis.temiz);
  assert.equal(eski.ok, true, eski.ayrinti);
  const kirmizi = paketSorunlari(eski.teshis.paket);
  t.diagnostic(`yeşil sorun ${yesil.length} · kırmızı sorun ${kirmizi.length}: ${kirmizi.join(' · ')}`);
  assert.deepEqual(yesil, []);
  assert.equal(eski.teshis.paket.ad, 'Discovery', 'karşı örnek eski paketi taşımıyor: sınama bir şey ölçmedi');
  assert.ok(kirmizi.length >= 3, 'eski paket kırmızı dönmeli: ad · ücret cümlesi · $');
  // 24 Eyl Pilot paketi (29 Eyl 21:5x canlıda ölçüldü): ücretsiz ilk vaka = ücretsiz iş → kırmızı
  const pilot = paketSorunlari({ ad: 'Pilot', ucret: 'ücretsiz, yalnız ilk vaka için; karşılığı vaka izni, ölçülmüş öncesi ve sonrası ve teyit cümlesi',
    sonrasi: 'Sonrası ücretli; fiyat kapsam yazıldıktan sonra görüşmede verilir.' });
  t.diagnostic(`Pilot paketi sorun ${pilot.length}: ${pilot.join(' · ')}`);
  assert.ok(pilot.length >= 5, 'Pilot paketi kırmızı dönmeli: ad · cümle · ilk vaka · pilot · teyit · vaka izni');
  // katlama sınaması: büyük harf ve Türkçe harf farkı cümleyi kaçırmaz; tek harfi değişen cümle yakalanır
  assert.deepEqual(paketSorunlari({ ad: 'Teşhis', ucret: TESHIS_TR.slice(0, -1).toLocaleUpperCase('tr-TR'), sonrasi: 'x' }), []);
  assert.equal(paketSorunlari({ ad: 'Teşhis', ucret: TESHIS_TR.slice(0, -1).replace('Başlangıç ya da ', ''), sonrasi: 'x' }).length, 1,
    'Başlangıç anılmayan cümle (Başlangıç ücretsiz okunur) yakalanmadı');
});

for (const [kural, [alan, desen]] of Object.entries(TANI)) {
  test(`isletme-tanisi: ${kural} külliyatı (kaçırma 0 · YP 0)`, (t) => {
    const js = kod('isletme-tanisi.json', 'Doğrula + teşhisi kur');
    const k = K.tani[kural];
    const kacirma = k.eslesmeli.filter((x) => !taniYakalar(js, alan, desen, x));
    const yp = k.eslesmemeli.filter((x) => taniYakalar(js, alan, desen, x));
    t.diagnostic(`${kural}: ${k.eslesmeli.length}+${k.eslesmemeli.length} örnek · kaçırma ${kacirma.length} · YP ${yp.length}`);
    assert.deepEqual(kacirma, [], 'kaçırma');
    assert.deepEqual(yp, [], 'yanlış pozitif');
  });
}

test('isletme-tanisi: Meta kabul şartı verisi yokken Meta ÖNERİLMEZ (jIrinAUP, P-TK3)', (t) => {
  const js = kod('isletme-tanisi.json', 'Doğrula + teşhisi kur');
  const m = structuredClone(K.teshis.temiz);
  m.hat = 'klinik'; m.proje.no = 2;
  const r = teshisKos(js, m);
  assert.equal(r.ok, true, r.ayrinti);
  t.diagnostic(`veri yokken proje.no = ${r.teshis.proje.no} (0 = önerilmedi)`);
  assert.equal(r.teshis.proje.no, 0, 'canlı kutu yalnız ad + şehir gönderir; Meta şartı ölçülmeden önerilmez');
  assert.equal(r.teshis.proje.oneri, false);
});

// ── 2 · mail-inbound · parse düğümü (ret metni) ──────────────────────────────
const PARSE = () => kod('mail-inbound.json', 'To header parse (alias+lead_id)');
function gelen(js, { to = K.ret_yanit_tuzaklari.to, konu = '', text = '', html = '' } = {}) {
  const body = { type: 'email.received', data: { to: [to], from: 'Ahmet <info@ornek.com.tr>', subject: konu, text, html } };
  return kos(js, { $json: { body } })[0].json;
}

test('mail-inbound: ret külliyatı cevap kutusuna yazılınca bastırılır (99 ret · 73 tuzak · kaçırma 0 · YP 0)', (t) => {
  const js = PARSE();
  const kacirma = K.ret.eslesmeli.filter((x) => gelen(js, { text: x }).is_unsubscribe !== true);
  // tam ret DEĞİL ama e-posta kanalı reddi olan örnek ('Mail atmayın, telefonla arayın.') bastırılır,
  // tür 'kanal' — yalnız kanal_ret külliyatında listelenmişse YP sayılmaz (PR #48 bulgu b!).
  const yp = K.ret.eslesmemeli.filter((x) => {
    const r = gelen(js, { text: x });
    return r.is_unsubscribe === true && !(r.ret_turu === 'kanal' && K.kanal_ret.eslesmeli.includes(x));
  });
  t.diagnostic(`ret: ${K.ret.eslesmeli.length}+${K.ret.eslesmemeli.length} · kaçırma ${kacirma.length} · YP ${yp.length}`);
  assert.deepEqual(kacirma, [], 'kaçırma: ret isteği bastırmaya gitmiyor');
  assert.deepEqual(yp, [], 'yanlış pozitif: ret olmayan cevap bastırılıyor');
  // tam ret 'kanal' değildir: kanal yalnız e-posta reddidir, lead'i listeden çıkarmaz
  const kanalaDusen = K.ret.eslesmeli.filter((x) => gelen(js, { text: x }).ret_turu !== 'tam');
  assert.deepEqual(kanalaDusen, [], 'tam ret kanal sayılıyor');
  const r = gelen(js, { text: 'Beni listenizden çıkarın.' });
  assert.equal(r.ret_kaynagi, 'metin');
  assert.equal(r.ret_turu, 'tam');
  assert.equal(r.parse_status, 'parsed');
  assert.equal(r.lead_id, K.ret_yanit_tuzaklari.lead_id);
});

test('mail-inbound: e-posta KANALI reddi → bastırılır ama tür "kanal" (PR #48 bulgu b!, L9wbBnCJ:39)', (t) => {
  const js = PARSE();
  const kacirma = K.kanal_ret.eslesmeli.filter((x) => {
    const r = gelen(js, { text: x });
    return !(r.is_unsubscribe === true && r.ret_turu === 'kanal' && r.ret_kaynagi === 'metin');
  });
  // eşleşmemeli: ya hiç bastırma yok ya da tam ret (son iki örnek) — hiçbiri 'kanal' değil
  const yp = K.kanal_ret.eslesmemeli.filter((x) => gelen(js, { text: x }).ret_turu === 'kanal');
  const hicbiri = K.kanal_ret.eslesmemeli.filter((x) => !/listenizden çıkarın|Bir daha mail/.test(x))
    .filter((x) => gelen(js, { text: x }).is_unsubscribe === true);
  t.diagnostic(`kanal_ret: ${K.kanal_ret.eslesmeli.length}+${K.kanal_ret.eslesmemeli.length} · kaçırma ${kacirma.length} · YP ${yp.length + hicbiri.length}`);
  assert.deepEqual(kacirma, [], 'kaçırma: e-posta reddi bastırılmıyor');
  assert.deepEqual(yp, [], 'yanlış pozitif: kanal reddi olmayan cevap kanal sayılıyor');
  assert.deepEqual(hicbiri, [], 'yanlış pozitif: e-posta isteyen cevap bastırılıyor');
});

test('mail-inbound: cevap e-postası tuzakları (alıntı · künye · konu yankısı · HTML · kanal)', (t) => {
  const js = PARSE();
  const yanlis = [];
  for (const o of K.ret_yanit_tuzaklari.ornekler) {
    const r = gelen(js, { konu: o.konu, text: o.text, html: o.html || '' });
    if ((r.is_unsubscribe === true) !== o.ret) yanlis.push(`${o.ad} → ${r.is_unsubscribe} (${r.ret_eslesen})`);
    else if (o.ret && (r.ret_turu || null) !== (o.tur || 'tam')) yanlis.push(`${o.ad} → tür ${r.ret_turu}`);
  }
  const kac = K.ret_yanit_tuzaklari.ornekler.filter((o) => o.ret).length;
  t.diagnostic(`tuzak: ${kac} ret + ${K.ret_yanit_tuzaklari.ornekler.length - kac} ret-değil · yanlış ${yanlis.length}`);
  assert.deepEqual(yanlis, []);
});

test('mail-inbound: alias yolu eski davranışta (unsubscribe+ → alias · pcs+ temiz cevap → reply)', () => {
  const js = PARSE();
  const u = gelen(js, { to: `unsubscribe+${K.ret_yanit_tuzaklari.lead_id}@send.recla.app`, konu: 'unsubscribe' });
  assert.equal(u.is_unsubscribe, true);
  assert.equal(u.ret_turu, 'tam', 'alias her zaman tam ret');
  const uk = gelen(js, { to: `unsubscribe+${K.ret_yanit_tuzaklari.lead_id}@send.recla.app`, text: 'Mail atmayın, telefonla arayın.' });
  assert.equal(uk.ret_turu, 'tam', 'alias + kanal metni: alias kazanır');
  assert.ok(u.ret_kaynagi === undefined || u.ret_kaynagi === 'alias');
  const c = gelen(js, { text: 'Evet, perşembe 14:00 uygun.' });
  assert.equal(c.is_unsubscribe, false);
  assert.equal(c.parse_status, 'parsed');
  // lead_id yoksa bastırma dalına HİÇ gidilmez (IF parse_status'a bakar); ret yalnız ölçülür
  const n = gelen(js, { to: 'pcs@send.recla.app', text: 'STOP' });
  assert.equal(n.parse_status, 'no_match');
});

test('mail-inbound: RET dalı ret kaynağını ve eşleşen parçayı denetim kaydına yazar', () => {
  const d = akis('mail-inbound.json');
  const by = Object.fromEntries(d.nodes.map((n) => [n.name, n]));
  const ret = by['RET: suppression + lead + IYS'];
  assert.match(ret.parameters.query, /case when \$3::text = 'metin' then 'reply-text' else 'list-unsubscribe' end/);
  assert.match(ret.parameters.query, /'eslesen', \$4::text/);
  assert.match(ret.parameters.query, /'reply_text_unsubscribe' else 'alias_unsubscribe'/);
  const qr = ret.parameters.options.queryReplacement;
  assert.ok(qr.includes('.item.json.ret_kaynagi') && qr.includes('.item.json.ret_eslesen'));
  // PR #48 2. tur: $5 ret_turu · $6 içerik · $7 gönderen (sıra önemli: SQL $5/$6/$7)
  assert.ok(qr.endsWith("$('To header parse (alias+lead_id)').item.json.ret_eslesen, "
    + "$('To header parse (alias+lead_id)').item.json.ret_turu, $('To header parse (alias+lead_id)').item.json.content, "
    + "$('To header parse (alias+lead_id)').item.json.from_address ] }}"), qr);
  const q = ret.parameters.query;
  assert.match(q, /set unsubscribed_at = case when coalesce\(\$5::text, 'tam'\) = 'kanal' then unsubscribed_at/);
  assert.match(q, /else 'replied'::lead_status end/);
  assert.match(q, /select l\.owner_id, l\.id, 'in', \$6::text, 'received', 'email', \$7::text, now\(\)\n    from l\n   where coalesce\(\$5::text, 'tam'\) = 'kanal'/);
  assert.match(q, /'ret_turu', coalesce\(\$5::text, 'tam'\)/);
  assert.match(by['Respond: unsubscribed'].parameters.responseBody, /\$json\.ret_turu === 'kanal' \? 'email_opt_out' : 'unsubscribed'/);
  // bağlantılar değişmedi: ret bayrağı → RET dalı; aksi → messages.in (ret metni 'replied' OLMAZ)
  assert.deepEqual(d.connections['Ret (unsubscribe) mi?'].main.map((dal) => dal[0].node),
    ['RET: suppression + lead + IYS', 'Lead bilgisi oku']);
  assert.equal(by['Ret (unsubscribe) mi?'].parameters.conditions.boolean[0].value1,
    "={{ $('To header parse (alias+lead_id)').item.json.is_unsubscribe }}");
});

// ── 3 · mail-outbound · Kapı kararı ──────────────────────────────────────────
const KAPI = () => kod('mail-outbound.json', 'Kapi karari (TR uyum)');
const TEMEL = {
  message_id: 'cccccccc-0000-0000-0000-000000000001', owner_id: 'aaaaaaaa-0000-0000-0000-000000000001',
  lead_id: 'bbbbbbbb-0000-0000-0000-000000000001', message_status: 'queued', kind: 'outreach',
  lead_email: 'sukru@ornek.com.tr', lead_status: 'queued', unsubscribed_at: null,
  unsub_token: 'a'.repeat(64), suppressed: false, iys_opt_out: false,
  legal_name: 'Recla Yazılım', mersis_no: '0000000000000000', legal_address: 'İzmir', contact_phone: '+90 000',
  unsub_base_url: 'https://recla.app/ret.html', plan: 'free', mail_channel: '',
  gate_allowed: true, gate_reason: null, checks_run: [], checks_skipped: [],
  email_status: 'good', email_status_adres: 'sukru@ornek.com.tr', email_dogrulama: null,
  // 8. adım (alıcı başına günlük temas tavanı) burada AÇIK: bugün bu alıcıya giden 0, tavan 1.
  // Tavanın kendi kırmızı/yeşil vakaları test/send-mail-kimlik.test.mjs'de.
  bugun_temas: 0, gunluk_temas_tavani: 1,
  // 9. adım (onay kapısı) burada AÇIK: onaylı partideki queued ileti. Kendi vakaları test/send-mail-kimlik.test.mjs §5.
  batch_id: 'dddddddd-0000-4000-8000-000000000001', batch_status: 'approved',
};
const kapi = (js, ek) => kos(js, { $json: { ...TEMEL, ...ek } })[0].json;
const YOK = { email_status: null, email_status_adres: null };

// [ad, satır farkı, beklenen block_reason (null = gönderilir)]
const ADRES = [
  ['soğuk · doğrulama yok', YOK, 'email_status_yok'],
  ['soğuk · boş metin', { email_status: '  ' }, 'email_status_yok'],
  ['soğuk · bad', { email_status: 'bad' }, 'email_status_bad'],
  ['soğuk · risky', { email_status: 'risky' }, 'email_status_risky'],
  ['soğuk · GOOD (büyük harf, sözleşme dışı)', { email_status: 'GOOD' }, 'email_status_bilinmiyor'],
  ['soğuk · valid (sağlayıcı adı, çevrilmemiş)', { email_status: 'valid' }, 'email_status_bilinmiyor'],
  ['soğuk · invalid', { email_status: 'invalid' }, 'email_status_invalid'],
  ['soğuk · JSON true (->> \'true\')', { email_status: 'true' }, 'email_status_bilinmiyor'],
  ['soğuk · JSON liste (->> \'["good"]\')', { email_status: '["good"]' }, 'email_status_bilinmiyor'],
  ['soğuk · good ama ölçülen adres yok', { email_status_adres: null }, 'email_status_adres_yok'],
  ['soğuk · good ama adres NA', { email_status_adres: 'NA' }, 'email_status_adres_yok'],
  ['soğuk · good ama başka adres', { email_status_adres: 'baska@ornek.com.tr' }, 'email_status_baska_adres'],
  ['soğuk · eski alan email_dogrulama dolu', { email_dogrulama: 'good' }, 'sozlesme_eski_alan_email_dogrulama'],
  ['followup · doğrulama yok', { ...YOK, kind: 'followup' }, 'email_status_yok'],
  ['campaign · bad', { kind: 'campaign', email_status: 'bad' }, 'email_status_bad'],
  ['kind boş · doğrulama yok', { ...YOK, kind: null }, 'email_status_yok'],
  ['kind "Notice" (bilinmeyen yazım → soğuk)', { ...YOK, kind: 'Notice' }, 'email_status_yok'],
  ['notice · bad', { kind: 'notice', email_status: 'bad' }, 'email_status_bad'],
  ['reply · BAD', { kind: 'reply', email_status: 'BAD' }, 'email_status_bad'],
  ['notice · invalid', { kind: 'notice', email_status: 'invalid' }, 'email_status_invalid'],
  // PR #48 2. tur (bulgu c-not): 'reply' üreticisi yok → muafiyet kaldırıldı, soğuk kurala düşer
  ['reply · doğrulama yok (muafiyet yok → soğuk)', { ...YOK, kind: 'reply' }, 'email_status_yok'],
  ['reply · risky (soğuk)', { kind: 'reply', email_status: 'risky' }, 'email_status_risky'],
  // PR #48 2. tur (bulgu c-not): adres kimliktir; Türkçe harf katlanmaz (ayrı alan adı)
  ['soğuk · good ama Türkçe harfli başka alan adı (Şükrü@Örnek ≠ sukru@ornek)', { email_status_adres: 'Şükrü@Örnek.com.tr' }, 'email_status_baska_adres'],
  ['soğuk · good ama Ayşe@Örnek.com ölçüldü, alıcı ayse@ornek.com', { lead_email: 'ayse@ornek.com', email_status_adres: 'Ayşe@Örnek.com' }, 'email_status_baska_adres'],
  ['soğuk · ölçülen İNFO@ (Türkçe İ), alıcı info@ (güvenli yön)', { lead_email: 'info@ornek.com.tr', email_status_adres: 'İNFO@ornek.com.tr' }, 'email_status_baska_adres'],
  // yeşil
  ['soğuk · good + aynı adres', {}, null],
  ['soğuk · good + adres büyük harf ve boşluk', { email_status_adres: ' SUKRU@ORNEK.COM.TR ' }, null],
  ['soğuk · good + aynı Unicode adres, NFD ↔ NFC', { lead_email: 'şükrü@örnek.com.tr', email_status_adres: 'şükrü@örnek.com.tr'.normalize('NFD') }, null],
  ['notice (teşhis onayı) · doğrulama yok', { ...YOK, kind: 'notice' }, null],
  ['notice · risky', { kind: 'notice', email_status: 'risky' }, null],
];

test('mail-outbound: Kapı adres doğrulaması (kırmızı + yeşil, sözleşme §2)', (t) => {
  const js = KAPI();
  const yanlis = [];
  for (const [ad, ek, beklenen] of ADRES) {
    const r = kapi(js, ek);
    const gercek = r.can_send ? null : r.block_reason;
    if (gercek !== beklenen) yanlis.push(`${ad}: ${gercek} (beklenen ${beklenen})`);
    if (beklenen) assert.equal(r.block_status, 'blocked', ad);
  }
  const kirmizi = ADRES.filter((x) => x[2]).length;
  const kacirma = ADRES.filter(([ad, , b]) => b && yanlis.some((y) => y.startsWith(ad + ':'))).length;
  const yp = ADRES.filter(([ad, , b]) => !b && yanlis.some((y) => y.startsWith(ad + ':'))).length;
  t.diagnostic(`adres: ${kirmizi} kırmızı + ${ADRES.length - kirmizi} yeşil · kaçırma ${kacirma} · YP ${yp}`);
  assert.deepEqual(yanlis, []);
});

test('mail-outbound: Kapı GERÇEK SQL satırlarıyla (yerel PG16, 61 migration → Kapı düğümü)', (t) => {
  const js = KAPI();
  const BEK = { yok: 'email_status_yok', good: null, bad: 'email_status_bad', GOOD: 'email_status_bilinmiyor',
    true: 'email_status_bilinmiyor', baska: 'email_status_baska_adres', eski: 'sozlesme_eski_alan_email_dogrulama',
    risky: 'email_status_risky', notice: null, tr_harf: 'email_status_baska_adres', kanal: null };
  const yanlis = [];
  for (const [ad, satir] of Object.entries(K.mesaj_satirlari)) {
    // yalnız adres alanları gerçek satırdan; kiracı kapısı ve künye açık (7. adım yalıtılır)
    const r = kapi(js, satir);
    const gercek = r.can_send ? null : r.block_reason;
    if (gercek !== BEK[ad]) yanlis.push(`${ad}: ${gercek} (beklenen ${BEK[ad]})`);
  }
  t.diagnostic(`gerçek satır: ${Object.keys(K.mesaj_satirlari).length} · yanlış ${yanlis.length}`);
  assert.deepEqual(yanlis, []);
});

// Var olan kapılar BOZULMADI: aynı sebep, aynı öncelik. Adres "good" iken her satır önceki
// kapıya takılır; adres kötüyken de ÖNCEKİ sebep kazanır (ret önce, uyum THROW'u önce).
const MEVCUT = [
  ['mesaj yok', { message_id: null }, 'message_not_found'],
  ['zaten gönderilmiş', { message_status: 'sent' }, 'already_sent'],
  ['alıcı adresi yok', { lead_email: '' }, 'lead_email_missing'],
  ['bastırılmış', { suppressed: true }, 'suppressed'],
  ['lead unsubscribed', { lead_status: 'unsubscribed' }, 'lead_unsubscribed'],
  ['unsubscribed_at dolu', { unsubscribed_at: '2026-09-23T00:00:00Z' }, 'lead_unsubscribed'],
  ['İYS opt_out', { iys_opt_out: true }, 'iys_opt_out'],
  ['send_allowed reddi', { gate_allowed: false, gate_reason: 'kill_switch_on' }, 'kill_switch_on'],
  ['send_allowed kaydı yok', { gate_allowed: null, gate_reason: null }, 'gate_denied'],
  ['künye eksik (MERSIS)', { mersis_no: null }, 'legal_identity_incomplete'],
  ['ret jetonu eksik', { unsub_token: '' }, 'legal_identity_incomplete'],
  ['plan kendi kanalını ister', { plan: 'pro', mail_channel: '' }, 'plan_requires_own_channel'],
];
test('mail-outbound: var olan kapılar bozulmadı (send_allowed · İYS · unsub_token · ret · plan)', (t) => {
  const js = KAPI();
  const yanlis = [];
  for (const [ad, ek, beklenen] of MEVCUT) {
    for (const adres of [{}, { email_status: 'bad' }, YOK]) {
      const r = kapi(js, { ...ek, ...adres });
      if (r.can_send || r.block_reason !== beklenen) yanlis.push(`${ad} ${JSON.stringify(adres)}: ${r.block_reason}`);
    }
  }
  t.diagnostic(`mevcut kapı: ${MEVCUT.length} × 3 adres durumu · yanlış ${yanlis.length}`);
  assert.deepEqual(yanlis, []);
  assert.equal(kapi(js, {}).can_send, true, 'her şey açıkken gönderilir');
});

test('mail-outbound: sorgu, karar ve denetim kaydı bağlı (leads.raw · events.payload)', () => {
  const d = akis('mail-outbound.json');
  const by = Object.fromEntries(d.nodes.map((n) => [n.name, n]));
  const q = by['Mesaj + owner + alias'].parameters.query;
  assert.match(q, /l\.raw ->> 'email_status'\s+as email_status,/);
  assert.match(q, /l\.raw ->> 'email_status_adres'\s+as email_status_adres,/);
  assert.match(q, /l\.raw ->> 'email_dogrulama'\s+as email_dogrulama,/);
  assert.ok(q.includes('m.meta                     as message_meta'), 'HTML gövde sütunu korunur');
  const s = by['messages.status = sent'];
  assert.match(s.parameters.query, /'email_status_karar', \$4::text/);
  assert.ok(s.parameters.options.queryReplacement.includes("$('Kapi karari (TR uyum)').first().json.email_status_karar"));
  // Uyum THROW listesine adres sebepleri EKLENMEDİ: kötü adres normal duraktır (422, kırmızı değil)
  assert.ok(!by['Uyum ihlali -> THROW'].parameters.jsCode.includes('email_status'));
  assert.deepEqual(d.connections['Gonderilebilir mi?'].main.map((dal) => dal[0].node),
    ['Provider sec (BYO oncelikli)', 'messages.status = blocked/suppressed']);
});
