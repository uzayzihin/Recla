// =============================================================================
// m3 outreach paketi (infra/m3-outreach) · PASİF kapısı + kuru koşu. Ağ 0, gönderim 0, kişi verisi 0.
// Tarif: canlı AA (07) AI Outreach (DKS §DP). Kırmızı örnekler: açık paket · test_mode false · eski takvim ·
// kişisel bildirim adresi · sır değeri · ücretsiz sağlayıcı · ad.soyad kutusu · dolu ad sütunu · canlı nabız.
//   node --test test/m3-outreach.test.mjs
// =============================================================================
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const KOK = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const PAKET = path.join(KOK, 'infra', 'm3-outreach');
const BETIK = path.join(PAKET, 'bin', 'm3.py');
const ORNEK = JSON.parse(fs.readFileSync(path.join(PAKET, 'config.ornek.json'), 'utf8'));
const gecici = fs.mkdtempSync(path.join(os.tmpdir(), 'm3-test-'));
// denetçi B3: test kendi açtığı tek geçici klasörü kapatır (yalnız bu yol, yalnız m3-test- öneki)
after(() => { if (path.basename(gecici).startsWith('m3-test-')) fs.rmSync(gecici, { recursive: true, force: true }); });

function kos(...arg) {
  const r = spawnSync('python3', [BETIK, ...arg], { encoding: 'utf8' });
  let json = null;
  try { json = JSON.parse(r.stdout.trim().split('\n').pop()); } catch { /* boş */ }
  return { kod: r.status, json, hata: r.stderr };
}
function configYaz(ad, degisim) {
  const y = path.join(gecici, `${ad}.json`);
  fs.writeFileSync(y, JSON.stringify({ ...ORNEK, ...degisim }));
  return y;
}
const ORNEK_YOL = path.join(PAKET, 'config.ornek.json');

test('örnek config pasif ve kapıdan geçer; şablon yer tutucuyken gönderim adayı 0', () => {
  assert.equal(ORNEK._recla_acik, false);
  assert.equal(ORNEK.test_mode, true);
  assert.deepEqual(ORNEK.follow_up_delays_days, [3, 2, 2]);
  const r = kos('dogrula', '--config', ORNEK_YOL);
  assert.equal(r.kod, 0, r.hata);
  assert.equal(r.json.config, 'GEÇER');
  assert.ok(r.json.sablon.includes('yer_tutucu:copy_SM_surecinden_bekleniyor'));
  assert.equal(r.json.gonderim_adayi, false);
});

const KIRMIZI = [
  ['acik', { _recla_acik: true }, 'acik_true:pasif_paket'],
  ['uretim', { test_mode: false }, 'test_mode_false:pasif_paket'],
  ['eski-takvim', { follow_up_delays_days: [2, 2, 2] }, 'takvim:3-2-2_degil'],
  ['tavan', { daily_max_outreach_emails: 31 }, 'gunluk_tavan:1-30'],
  ['aralik', { send_delay_seconds_min: 60 }, 'aralik:240-420'],
  ['kisisel-bildirim', { secondary_alert_email: 'ornek.kisi@hotmail.com' }, 'bildirim_adresi:ucretsiz_saglayici'],
  ['sir', { _recla_google_jeton_env: 'ya29.ornekdegil' }, 'sir_degeri:_recla_google_jeton_env'],
];
for (const [ad, degisim, beklenen] of KIRMIZI) {
  test(`kırmızı: ${ad} → RET (${beklenen})`, () => {
    const r = kos('dogrula', '--config', configYaz(ad, degisim));
    assert.equal(r.kod, 2);
    assert.ok(r.json.config.includes(beklenen), JSON.stringify(r.json));
    // aynı config ile hiçbir yazma komutu koşmaz
    const t = kos('takvim', '--config', configYaz(ad, degisim), '--db', path.join(gecici, `${ad}.db`), '--baslangic', '2026-10-22T09:00:00');
    assert.equal(t.kod, 2);
    assert.ok(!fs.existsSync(path.join(gecici, `${ad}.db`)), 'RET iken bellek açılmamalı');
  });
}

test('şablon: 4 temas, 0/3/2/2 gün, bilinmeyen yer tutucu kırmızı', () => {
  const s = JSON.parse(fs.readFileSync(path.join(PAKET, 'templates', 'email_templates.json'), 'utf8'));
  assert.deepEqual(Object.keys(s.templates), ['pitch', 'fu1', 'fu2', 'fu3']);
  assert.deepEqual(Object.values(s.templates).map((t) => t.delay_days), [0, 3, 2, 2]);
  const bozuk = path.join(gecici, 'sablon-bozuk.json');
  s.templates.fu1.body = 'Merhaba {{kisisel_cep}}';
  fs.writeFileSync(bozuk, JSON.stringify(s));
  const r = kos('dogrula', '--config', ORNEK_YOL, '--sablon', bozuk);
  assert.ok(r.json.sablon.includes('bilinmeyen_yer_tutucu:kisisel_cep'));
});

const DB = path.join(gecici, 'kuru.db');
test('ice-al: yalnız kurumsal rol kutusu; ücretsiz sağlayıcı · ad.soyad · dolu ad sütunu RET; tekrar atlanır', () => {
  const r = kos('ice-al', '--config', ORNEK_YOL, '--csv', path.join(PAKET, 'test-veri', 'leads-kuru.csv'), '--db', DB);
  assert.equal(r.kod, 0, r.hata);
  assert.deepEqual(r.json, { okunan: 6, alinan: 2, ret: { ucretsiz_saglayici: 1, rol_kutusu_degil: 1, ad_sutunu_dolu: 1 }, tekrar: 1 });
});

test('takvim: 2 lead × 4 temas, 3-2-2 gün, hafta sonu atlanır, gönderim 0', () => {
  const r = kos('takvim', '--config', ORNEK_YOL, '--db', DB, '--baslangic', '2026-10-22T09:00:00', '--tohum', '1');
  assert.deepEqual(r.json, { planlanan_temas: 8, gonderilen: 0 });
  const q = spawnSync('python3', ['-c', `import sqlite3,json;d=sqlite3.connect(${JSON.stringify(DB)});print(json.dumps(d.execute("select lead_id,adim,planlanan,gonderildi from temas order by lead_id,id").fetchall()))`], { encoding: 'utf8' });
  const satirlar = JSON.parse(q.stdout);
  assert.equal(satirlar.length, 8);
  assert.ok(satirlar.every((s) => s[3] === null), 'pasifte gonderildi hep NULL');
  const l1 = satirlar.filter((s) => s[0] === 1).map((s) => s[2].slice(0, 10));
  // 22 Eki Perşembe → +3 gün Pazar → Pazartesi 26 · +2 → 28 · +2 → 30
  assert.deepEqual(l1, ['2026-10-22', '2026-10-26', '2026-10-28', '2026-10-30']);
  const gun = (s) => new Date(`${s}T12:00:00Z`).getUTCDay();
  assert.ok(satirlar.every((s) => ![0, 6].includes(gun(s[2].slice(0, 10)))), 'hafta sonu temas yok');
  const ikinci = satirlar.find((s) => s[0] === 2 && s[1] === 'pitch')[2];
  const fark = (new Date(ikinci) - new Date('2026-10-22T09:00:00')) / 1000;
  assert.ok(fark >= 240 && fark <= 420, `iki gönderim arası ${fark} sn`);
});

test('nabız: canlı okuma RET; kuru gelen kutusuyla cevap kadansı durdurur, otomatik cevap ayrılır, bildirim kuyrukta', () => {
  const canli = kos('nabiz', '--config', ORNEK_YOL, '--db', DB);
  assert.equal(canli.kod, 2);
  assert.match(canli.json.RET, /pasif/);
  // gönderilmiş gibi işaretle (yalnız test belleğinde)
  spawnSync('python3', ['-c', `import sqlite3;d=sqlite3.connect(${JSON.stringify(DB)});d.execute("update temas set thread_id='t-kuru-'||lead_id, gonderildi='2026-10-22T09:00:00' where adim='pitch'");d.execute("update temas set gonderildi='2026-10-30T09:00:00' where adim='fu3' and lead_id=2");d.commit()`]);
  const r = kos('nabiz', '--config', ORNEK_YOL, '--db', DB, '--kuru', path.join(PAKET, 'test-veri', 'gelen-kuru.json'), '--simdi', '2026-11-02T10:00:00');
  assert.deepEqual(r.json, { cevap: 1, otomatik: 1, cevapsiz_bitti: 1, bildirim_kuyrukta: 2, gonderilen: 0, durdurulan_temas: 3 });
  // denetçi B2 (m3.py cevapta durdurma): sayılan temaslar bellekten gerçekten kalkmış olmalı; otomatik cevaplı lead'inki durur
  const q = spawnSync('python3', ['-c', `import sqlite3,json;d=sqlite3.connect(${JSON.stringify(DB)});print(json.dumps([d.execute("select count(*) from temas where lead_id=1 and gonderildi is null").fetchone()[0], d.execute("select count(*) from temas where lead_id=2").fetchone()[0]]))`], { encoding: 'utf8' });
  assert.deepEqual(JSON.parse(q.stdout), [0, 4]);
});

test('ağ 0: betik ağ modülü içe aktarmaz', () => {
  const kod = fs.readFileSync(BETIK, 'utf8');
  for (const m of ['urllib', 'http.client', 'socket', 'requests', 'smtplib', 'imaplib', 'ssl']) {
    assert.ok(!new RegExp(`^\\s*(import|from)\\s+[^\\n]*\\b${m.replace('.', '\\.')}\\b`, 'm').test(kod), `${m} içe aktarılmış`);
  }
});

test('kişi verisi 0: paketteki e-postalar yalnız .example alan adı ya da §CC5 türetilmiş kırmızı örnek', () => {
  const izinli = /@[a-z0-9.-]+\.example\b|ornek\.kisi@hotmail\.com/i;
  const dosyalar = [];
  const gez = (d) => { for (const f of fs.readdirSync(d, { withFileTypes: true })) { const y = path.join(d, f.name); f.isDirectory() ? gez(y) : dosyalar.push(y); } };
  gez(PAKET);
  for (const y of dosyalar) {
    for (const m of fs.readFileSync(y, 'utf8').matchAll(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g)) {
      assert.ok(izinli.test(m[0]), `${path.relative(PAKET, y)}: ${m[0]}`);
    }
  }
});

// ── EK 2: gönderici modülü (KİLİTLİ) ──
const GON = path.join(PAKET, 'bin', 'gonderici.py');
const KURU_C = configYaz('kuru-gonderen', { sender_email: 'outreach@recla-kuru.example', sender_name: 'Kuru' });
const GDB = path.join(gecici, 'gonder.db');

test('gönderici kuru: pitch + 3 takip aynı thread, In-Reply-To = pitch; eksik değişkenli dizi hiç kuyruğa girmez', () => {
  kos('ice-al', '--config', KURU_C, '--csv', path.join(PAKET, 'test-veri', 'leads-kuru.csv'), '--db', GDB);
  kos('takvim', '--config', KURU_C, '--db', GDB, '--baslangic', '2026-10-22T09:00:00');
  const r = kos('gonder', '--config', KURU_C, '--db', GDB, '--kuru', '--sablon', path.join(PAKET, 'test-veri', 'sablon-kuru.json'));
  assert.equal(r.kod, 0, r.hata);
  assert.equal(r.json.gonderilen, 0);
  const [a, b] = r.json.kuru;
  assert.deepEqual(a.dizi.map((x) => x.adim), ['pitch', 'fu1', 'fu2', 'fu3']);
  assert.equal(a.dizi[0].thread, '(yeni)');
  assert.ok(a.dizi.slice(1).every((x) => x.thread === a.dizi[1].thread && x.thread !== '(yeni)'), 'takipler aynı thread');
  assert.ok(a.dizi.slice(1).every((x) => x.in_reply_to_pitch === true && x.konu === `Re: ${a.dizi[0].konu}`));
  assert.deepEqual(b.dizi, []);
  assert.deepEqual(b.atlanan, { adim: 'fu3', eksik: ['position'] });
});

test('gönderici: yer tutucu şablonla kuru kuyruk RET; kuru değilse kilit RET (paket_pasif)', () => {
  const s = kos('gonder', '--config', KURU_C, '--db', GDB, '--kuru');
  assert.equal(s.kod, 2);
  assert.ok(s.json.RET.includes('yer_tutucu:copy_SM_surecinden_bekleniyor'));
  const k = kos('gonder', '--config', KURU_C, '--db', GDB, '--sablon', path.join(PAKET, 'test-veri', 'sablon-kuru.json'));
  assert.equal(k.kod, 2);
  assert.match(k.json.RET, /^kilit:paket_pasif/);
  assert.equal(k.json.gonderilen, 0);
});

test('kırmızı: gönderen ücretsiz sağlayıcı → RET', () => {
  const r = kos('dogrula', '--config', configYaz('gonderen-gmail', { sender_email: 'ornek.kisi@hotmail.com' }));
  assert.equal(r.kod, 2);
  assert.ok(r.json.config.includes('gonderen:is_alan_adi_degil'));
});

test('kırmızı: kilit katmanları tek tek kalkınca gönderim denemesi yine RET; ağ çağrısı 0', () => {
  // _gmail_cagir kaydediciyle değiştirilir: gerçek ağ hiçbir durumda denenmez
  const py = `
import json, os, sys
sys.path.insert(0, ${JSON.stringify(path.join(PAKET, 'bin'))})
import gonderici as g
cagri = []
g._gmail_cagir = lambda c, istek: cagri.append(1) or {"id": "x"}
m = {"istek": {"raw": "eA"}}
acik = {"_recla_acik": True, "test_mode": False, "_recla_google_jeton_env": "M3_KURU_JETON"}
os.environ["M3_KURU_JETON"] = "{}"
sonuc = {}
def dene(ad, c, pasif, env=True):
    g.PAKET_PASIF = pasif
    if not env: os.environ.pop("M3_KURU_JETON", None)
    else: os.environ["M3_KURU_JETON"] = "{}"
    try: g.gonder_bir(c, m); sonuc[ad] = "GECTI"
    except g.Kilit as e: sonuc[ad] = str(e).split(":")[0]
dene("paket_pasif", acik, True)
dene("acik_degil", dict(acik, _recla_acik=False), False)
dene("test_mode", dict(acik, test_mode=True), False)
dene("credential", acik, False, env=False)
# denetçi B2: alan yoksa ya da tam bool değilse varsayılan KİLİTLİ
dene("test_mode_yok", {k: v for k, v in acik.items() if k != "test_mode"}, False)
dene("test_mode_metin", dict(acik, test_mode="false"), False)
dene("test_mode_sifir", dict(acik, test_mode=0), False)
dene("acik_yok", {k: v for k, v in acik.items() if k != "_recla_acik"}, False)
dene("acik_metin", dict(acik, _recla_acik="true"), False)
dene("acik_bir", dict(acik, _recla_acik=1), False)
ag = sorted(x for x in sys.modules if x.split(".")[0] in ("socket", "urllib", "ssl", "http", "email"))
n_once = len(cagri)
dene("hepsi_acik", acik, False)
print(json.dumps({"sonuc": sonuc, "cagri_kilitliyken": n_once, "cagri_hepsi_acik": len(cagri) - n_once, "ag_modulleri": ag}))
`;
  const r = spawnSync('python3', ['-c', py], { encoding: 'utf8' });
  const j = JSON.parse(r.stdout);
  assert.deepEqual(j.sonuc, { paket_pasif: 'paket_pasif', acik_degil: 'acik_degil', test_mode: 'test_mode', credential: 'credential_yok',
    test_mode_yok: 'test_mode', test_mode_metin: 'test_mode', test_mode_sifir: 'test_mode',
    acik_yok: 'acik_degil', acik_metin: 'acik_degil', acik_bir: 'acik_degil', hepsi_acik: 'GECTI' });
  assert.equal(j.cagri_kilitliyken, 0, 'kilitliyken ağ çağrısı 0');
  assert.equal(j.cagri_hepsi_acik, 1, 'kilit katmanları tek engel (taklit çağrı)');
  assert.deepEqual(j.ag_modulleri, [], 'import gonderici + kilit yolu: socket/urllib/ssl/http/email yüklenmez (denetçi B1)');
});

test('gönderici kaynağı: PAKET_PASIF = True · ağ modülü yalnız _gmail_cagir içinde', () => {
  const kod = fs.readFileSync(GON, 'utf8');
  assert.match(kod, /^PAKET_PASIF = True$/m);
  const ithal = [...kod.matchAll(/^(\s*)(import|from)\s+(urllib|http|socket|ssl|smtplib|requests)\b.*$/gm)];
  assert.equal(ithal.length, 1);
  const once = kod.slice(0, ithal[0].index);
  assert.ok(/def _gmail_cagir\([^)]*\):[^\n]*\n$/.test(once), 'ağ içe aktarımı _gmail_cagir gövdesinin ilk satırı olmalı');
});

test("gönderici: takip, pitch thread'i olmadan kurulmaz (denetçi B2 · gonderici.py thread koruması)", () => {
  const py = `
import json, sys
sys.path.insert(0, ${JSON.stringify(path.join(PAKET, 'bin'))})
import gonderici as g
s = json.load(open(${JSON.stringify(path.join(PAKET, 'test-veri', 'sablon-kuru.json'))}))
lead = {"email": "info@ornek-klinik-a.example", "company": "A", "website_domain": "a.example", "position": "p"}
gon = {"adres": "outreach@recla-kuru.example", "sender_name": "K"}
pitch, _ = g.mesaj_kur("pitch", s, lead, gon, None)
tam = {"subject": pitch["konu"], "message_id": pitch["message_id"], "thread_id": "t1"}
out = {}
for ad, onceki in [("yok", None), ("thread_yok", dict(tam, thread_id="")), ("msgid_yok", dict(tam, message_id=None)), ("tam", tam)]:
    try:
        m, _ = g.mesaj_kur("fu1", s, lead, gon, onceki); out[ad] = [m["istek"].get("threadId"), m["in_reply_to"] == tam["message_id"]]
    except g.Kilit:
        out[ad] = "RET"
print(json.dumps(out))
`;
  const j = JSON.parse(spawnSync('python3', ['-c', py], { encoding: 'utf8' }).stdout);
  assert.deepEqual(j, { yok: 'RET', thread_yok: 'RET', msgid_yok: 'RET', tam: ['t1', true] });
});
