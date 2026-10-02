// ret.html C4 outreach kolu (migration 0092): /ret?t=<jeton>&i=<ileti kimliği>.
//
// Sayfanın satır içi betiği sahte DOM + sahte supabase ile vm'de koşar; hangi RPC'nin hangi
// argümanla çağrıldığı ve ekrana ne yazıldığı ölçülür. Kırmızı örnekler: i yokken / bozukken
// outreach yolu AÇILMAMALI · sorgu hatasında "geçersiz bağlantı" DENMEMELİ · sayfa açılınca
// ret ALINMAMALI (ön yükleme) · migration adres sütunu taşımamalı.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import vm from 'node:vm';

const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const HTML = readFileSync(path.join(KOK, 'ret.html'), 'utf8');
const MIG = readFileSync(path.join(KOK, 'supabase/migrations/0092_outreach_ret.sql'), 'utf8');
const JETON = '0123456789abcdef'.repeat(4);
const VERILMIS = { outreach_jeton_durum: { data: [{ jeton: JETON, ret_at: null }], error: null } };

// Son satır içi betik = sayfa mantığı (ilki anahtar, ikincisi CDN)
const betikler = [...HTML.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]);
const MANTIK = betikler[betikler.length - 1];

function sayfa(arama, cevaplar = {}) {
  const cagri = [];
  const el = {};
  const kart = {
    _h: '',
    get innerHTML() { return this._h; },
    set innerHTML(v) {
      this._h = v;
      for (const m of v.matchAll(/id="([^"]+)"/g)) {
        el[m[1]] = { id: m[1], onclick: null, disabled: false, textContent: '',
          parentNode: { insertBefore: (p) => { kart._h += '<p>' + p.textContent + '</p>'; } } };
      }
    },
  };
  el.kart = kart;
  const sb = {
    rpc(ad, arg) {
      cagri.push({ ad, arg: JSON.parse(JSON.stringify(arg)) });   // vm alanı dışına düz nesne
      const c = cevaplar[ad];
      if (c === 'red') return Promise.reject(new Error('ag'));
      return Promise.resolve(typeof c === 'function' ? c(arg) : (c || { data: [], error: null }));
    },
  };
  const ctx = {
    window: { __RECLA_SUPABASE_URL: 'https://x.supabase.co', __RECLA_SUPABASE_ANON: 'anon',
              supabase: { createClient: () => sb } },
    document: {
      documentElement: { dataset: {} },
      getElementById: (id) => el[id] || null,
      createElement: () => ({ style: {}, textContent: '' }),
    },
    location: { search: arama, pathname: '/ret' },
    URLSearchParams,
  };
  vm.runInNewContext(MANTIK, ctx);
  const bekle = () => new Promise((r) => setTimeout(r, 0));
  return { cagri, el, kart, bekle };
}

test('outreach bağlantısı: sorgu sonra onay ekranı; sayfa açılınca ret ALINMAZ', async () => {
  const s = sayfa(`?t=${JETON}&i=c4-krc-h1-g3`, VERILMIS);
  await s.bekle();
  assert.deepEqual(s.cagri.map((c) => c.ad), ['outreach_jeton_durum']);
  assert.deepEqual(s.cagri[0].arg, { p_jetonlar: [JETON] });
  assert.match(s.kart.innerHTML, /İleti almayı bırakmak istiyor musun/);
  assert.doesNotMatch(s.kart.innerHTML, /class="adres"/, 'adres kutusu yok (adres tutulmuyor)');
  assert.match(s.kart.innerHTML, /giriş istemez/);
});

test('tek tık: outreach_ret_al jeton + ileti kimliğiyle; KAYDEDİLDİ', async () => {
  const s = sayfa(`?t=${JETON}&i=c4-krc-h1-g3`, { ...VERILMIS,
    outreach_ret_al: { data: [{ ok: true, mesaj: 'Kaydedildi. Bu adrese bir daha ticari ileti gönderilmeyecek.', zaten: false }], error: null },
  });
  await s.bekle();
  s.el.btn.onclick.call(s.el.btn);
  await s.bekle();
  assert.deepEqual(s.cagri[1], { ad: 'outreach_ret_al', arg: { p_jeton: JETON, p_ileti: 'c4-krc-h1-g3' } });
  assert.match(s.kart.innerHTML, /KAYDEDİLDİ/);
});

test('zaten ret: sorgu satır döndürürse düğme yok, "zaten listede değil"', async () => {
  const s = sayfa(`?t=${JETON}&i=c4-krc-h1-g3`, {
    outreach_jeton_durum: { data: [{ jeton: JETON, ret_at: '2026-10-01T20:00:00Z' }], error: null },
  });
  await s.bekle();
  assert.match(s.kart.innerHTML, /zaten listede değil/);
  assert.equal(s.cagri.length, 1);
});

test('KIRMIZI: sorgu hatası "bağlantı geçersiz" demez, yüklenemedi + kaçış adresi', async () => {
  for (const c of [{ data: null, error: { message: 'x' } }, 'red']) {
    const s = sayfa(`?t=${JETON}&i=c4-krc-h1-g3`, { outreach_jeton_durum: c });
    await s.bekle(); await s.bekle();
    assert.match(s.kart.innerHTML, /SAYFA YÜKLENEMEDİ/);
    assert.match(s.kart.innerHTML, /@recla\.app/);
  }
});

test('KIRMIZI: kayıt başarısızsa düğme geri gelir, KAYDEDİLDİ yazılmaz', async () => {
  const s = sayfa(`?t=${JETON}&i=c4-krc-h1-g3`, { ...VERILMIS, outreach_ret_al: { data: [{ ok: false, mesaj: 'Bağlantı geçersiz.' }], error: null } });
  await s.bekle();
  s.el.btn.onclick.call(s.el.btn);
  await s.bekle();
  assert.doesNotMatch(s.kart.innerHTML, /KAYDEDİLDİ/);
  assert.equal(s.el.btn.disabled, false);
});

test('KIRMIZI: outreach_ret_al reddedilirse düğme geri gelir (donmaz)', async () => {
  const s = sayfa(`?t=${JETON}&i=c4-krc-h1-g3`, { ...VERILMIS, outreach_ret_al: 'red' });
  await s.bekle();
  s.el.btn.onclick.call(s.el.btn);
  await s.bekle(); await s.bekle();
  assert.equal(s.el.btn.disabled, false);
  assert.match(s.kart.innerHTML, /Kaydedilemedi/);
});

test('KIRMIZI: i yoksa ya da bozuksa outreach yolu açılmaz, eski yol (ret_durum)', async () => {
  for (const q of [`?t=${JETON}`, `?t=${JETON}&i=<script>`, `?t=${JETON}&i=C4-BUYUK`, `?t=${JETON}&i=`]) {
    const s = sayfa(q, { ret_durum: { data: [{ gecerli: false }], error: null } });
    await s.bekle();
    assert.deepEqual(s.cagri.map((c) => c.ad), ['ret_durum'], q);
  }
});

test('KIRMIZI: verilmemiş jeton (durum satırsız) → BAĞLANTI GEÇERSİZ, düğme yok, ret çağrısı yok', async () => {
  const s = sayfa(`?t=${JETON}&i=c4-krc-h1-g3`);
  await s.bekle();
  assert.match(s.kart.innerHTML, /BAĞLANTI GEÇERSİZ/);
  assert.equal(s.el.btn, undefined);
  assert.deepEqual(s.cagri.map((c) => c.ad), ['outreach_jeton_durum']);
});

test('KIRMIZI: bozuk jetonla hiçbir RPC çağrılmaz', async () => {
  const s = sayfa('?t=abc&i=c4-krc-h1-g3');
  await s.bekle();
  assert.equal(s.cagri.length, 0);
  assert.match(s.kart.innerHTML, /BAĞLANTI GEÇERSİZ/);
});

test('0092: tablolarda adres/ad/firma/jeton sütunu yok, RLS açık, anon satır ekleyemez, kayıt yalnız service_role', () => {
  const sutun = (ad) => {
    const g = new RegExp(`create table if not exists ${ad} \\(([\\s\\S]*?)\\n\\);`).exec(MIG)[1];
    return [...g.matchAll(/^\s{2}([a-z_]+)\s/gm)].map((m) => m[1]).filter((x) => x !== 'primary');
  };
  assert.deepEqual(sutun('outreach_jeton'), ['jeton_ozeti', 'verildi_at', 'ret_at', 'ret_ileti']);
  assert.deepEqual(sutun('outreach_ret_sayac'), ['dakika', 'kaynak_ozeti', 'deneme']);
  assert.match(MIG, /primary key \(dakika, kaynak_ozeti\)/, 'sayaç kaynak başına (tek ortak sayaç değil)');
  assert.deepEqual(sutun('outreach_ret_tuz'), ['gun', 'tuz']);
  assert.match(MIG, /revoke all on table outreach_ret_tuz from public, anon, authenticated, service_role;/);
  // tuz migration'da DEĞER olarak yok, yalnız veritabanında üretilir
  assert.match(MIG, /gen_random_bytes\(32\)/);
  assert.doesNotMatch(MIG, /insert into outreach_ret_tuz[^;]*decode\(/);
  // kaynak özeti tuzlu HMAC; tuzsuz sha256(ip|dakika) ret_al'da yok
  const ral = /create or replace function outreach_ret_al[\s\S]*?end \$\$;/.exec(MIG)[0];
  assert.match(ral, /v_kay := encode\(hmac\(/);
  assert.doesNotMatch(ral, /v_kay := encode\(sha256\(/);
  for (const tb of ['outreach_jeton', 'outreach_ret_sayac', 'outreach_ret_tuz']) {
    assert.match(MIG, new RegExp(`alter table ${tb}\\s+enable row level security;`));
    assert.match(MIG, new RegExp(`revoke all on table ${tb}\\s+from public, anon, authenticated(, service_role)?;`));
  }
  const anon = [...MIG.matchAll(/grant execute on function (\w+)\([^)]*\)\s+to anon/g)].map((m) => m[1]);
  assert.deepEqual(anon.sort(), ['outreach_jeton_durum', 'outreach_ret_al']);
  assert.match(MIG, /grant execute on function outreach_jeton_ver\(text\[\]\)\s+to service_role;/);
  const retAl = /create or replace function outreach_ret_al[\s\S]*?end \$\$;/.exec(MIG)[0];
  assert.doesNotMatch(retAl, /insert into outreach_jeton/, 'ret_al jeton satırı EKLEMEZ');
  // H7: sayaç yalnız başarısız dalda (kayıtsız/bozuk jeton); kayıtlı jeton hız sınırına takılmaz
  const basarisiz = /if v_var is null then([\s\S]*?)return next; return;\n  end if;/.exec(retAl);
  assert.ok(basarisiz, 'başarısız dal bulunamadı');
  assert.match(basarisiz[1], /insert into outreach_ret_sayac/);
  assert.equal((retAl.match(/insert into outreach_ret_sayac/g) || []).length, 1, 'sayaç başka yerde artmaz');
  assert.doesNotMatch(MIG, /create policy/i);
});

// Şef 1 Eki 21:5x: sayfadaki iletişim adresi tek kaynaktan. Kaynak zinciri: Bilinc/pcs/resmi/
// GONDEREN-KIMLIGI.md "E-posta" ← recla.app canlı JSON-LD (index.html "email"). Sayfadaki her
// adres (dize birleştirmesi çözülerek) JSON-LD adresine eşit olmalı.
export function sayfaAdresleri(html) {
  const birlesik = html.replace(/<!--[\s\S]*?-->/g, '').replace(/'\s*\+\s*'/g, '');   // yorumdaki maske örneği adres değil
  return [...new Set(birlesik.match(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g) || [])];
}
const kaynakAdres = () => {
  const a = [...new Set([...readFileSync(path.join(KOK, 'index.html'), 'utf8').matchAll(/"email":"([^"]+)"/g)].map((m) => m[1]))];
  assert.equal(a.length, 1, `index.html JSON-LD'de tek adres beklenir: ${a}`);
  return a[0];
};

test('ret.html iletişim adresi tek kaynaktan (index.html JSON-LD)', () => {
  const k = kaynakAdres();
  assert.equal(k, 'hello@recla.app');
  assert.deepEqual(sayfaAdresleri(HTML), [k]);
});

test('KIRMIZI: kaynakta olmayan adres (iletisim@ — eski hâl) → KALDI', () => {
  const eski = HTML.replace("'hello' + '@recla.app", "'iletisim' + '@recla.app");
  assert.notEqual(eski, HTML, 'bozma uygulanamadı');
  assert.notDeepEqual(sayfaAdresleri(eski), [kaynakAdres()]);
});
