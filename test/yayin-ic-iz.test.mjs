// Yayın iç iz kapısı (birleştirme onarım 1 · şef Recla Move [87765c] · denetçi 20261002-TEK-BIRLESTIRME-DENETCI-HUKUM.md §2):
//   yayımlanan dosyalarda (Vercel'e giden: .vercelignore dışı; tools/kur'dan yalnız kimlikler3.js) şunlar 0:
//   (1) iç klasör yolu "Bilinc/" (yorum dahil; sayfa kaynağında okunur) · (2) yorumlarda "Recla Move" (iç not; görünür ROBOT ADI kalır: şef [87765c] kararı D9 ↔ S4, kural 7) ·
//   (3) "aylık bakım" (abonelik dili) · (4) "lider robot" / "lead robot" (D9 iç unvan; şef kararı 2 Eki: şef → Recla, rol eylemle).
//   /karsilastirma metin farkı tablosundaki terim satırı ("terim":"Recla Move") ölçülmüş veridir; ölçülmüş sorgu/alıntı (span.m-ham · <q> ·
//   <blockquote>) içindeki geçiş sayılmaz. Hareket kaydı (robots/hareket/gun/*.json) muaf DEĞİL: yayına gider, aşağıda ayrıca taranır.
//   api/ sunucu işlevi kaynağı da Vercel'e gider (B31): taranır.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { kurucuAyikla } from './_kurucu-bekliyor.mjs';   // KA22 · DKS §AN3
import { k22Eski, k22Yeni } from './_ka22.mjs';

const KOK = process.env.TEK_KOK || path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DISARI = /^(tools|test|docs|n8n|n8n-workflows|supabase|infra|outputs|wa-worker|geo\/system-builder|\.github|\.git|node_modules|palet|pb|_arsiv)(\/|$)/;   // B31: api/ dağıtılıyor, taranır · B34: /karsilastirma yayında, taranır · palet/ pb/ .vercelignore'da (tek-son)
const UZANTI = /\.(html|js|css|json|xml|txt|webmanifest)$/;

function yayin() {
  const out = [];
  (function gez(d) {
    for (const ad of readdirSync(path.join(KOK, k22Yeni(d)))) {
      const rel = d ? `${d}/${ad}` : ad, tam = path.join(KOK, k22Yeni(rel));
      if (DISARI.test(rel) && rel !== 'tools') continue;
      if (statSync(tam).isDirectory()) { if (rel === 'tools') { const k = 'tools/kur/kimlikler3.js'; out.push(k); continue; } gez(rel); }
      else if (UZANTI.test(ad) && !(d === '' && ad.endsWith('.md'))) out.push(rel);
    }
  })('');
  return out;
}
const alintisiz = (s) => s.replace(/<span class="m-ham">[^<]*<\/span>|<q[\s>][\s\S]*?<\/q>|<blockquote[\s>][\s\S]*?<\/blockquote>/g, '');

export function iz(dosyalar = yayin(), oku = (r) => readFileSync(path.join(KOK, k22Yeni(r)), 'utf8')) {
  const s = [];
  for (const r of dosyalar) {
    const t = alintisiz(oku(r));
    const say = (re) => (t.match(re) || []).length;
    const n1 = say(/Bilinc\//g);
    // "Recla Move" yalnız YORUMDA (iç not; denetçi "şef R·M yorumları") 0: görünür ad kullanıcının sözü (S4, F12 kur_tek_app.py:771), ayrı sayılır
    const yorum = (t.match(/<!--[\s\S]*?-->|\/\*[\s\S]*?\*\/|(?<![:"'\w\\])\/\/[^\n]*/g) || []).join('\n');
    // + aktivasyon sözü kullanımı (tırnaklı “Recla Move”) 0; robot adı ("Recla Move kancası", /app sistem robotu) sayılmaz
    const n2 = (yorum.match(/Recla Move/g) || []).length + say(/“Recla Move”/g);
    const n3 = say(/aylık bakım/gi);
    const n4 = say(/lider robot|lead robot/gi);
    if (n1) s.push(`${r}: Bilinc/ ${n1}`);
    if (n2) s.push(`${r}: Recla Move ${n2}`);
    if (n3) s.push(`${r}: aylık bakım ${n3}`);
    if (n4) s.push(`${r}: lider robot ${n4}`);
    // oturum/fiş başlığı önekleri ve kampüs klasör yolu yayında 0 (hareket kaydı dahil)
    const n5 = say(/LOCAL ·|WORKTREE ·|DENETİM ·|ÜRETİM ·|ONARIM ·/g), n6 = say(/Masters\//g);
    if (n5) s.push(`${r}: oturum başlığı ${n5}`);
    if (n6) s.push(`${r}: Masters/ ${n6}`);
  }
  return s;
}

test('yayın: iç yol · Recla Move · aylık bakım · lider robot 0 (ölçüm verisi ve alıntı hariç)', () => {
  assert.deepEqual(kurucuAyikla('KB1', iz()), []);
});

// B21 (şef [87765c]): ortak üretici blokları (pb2 baş betiği · <script id="pb2-site-js">) yayında iç yorum taşımaz: kod satırı sonundaki
//   "; // C2 onarım 1 · Y4 …" biçimi 0 (kaynakta tools/kur/pb2_*.src.js yorum kalır; süzgeç kur_pb_v2.yorumsuz_js).
export function ortakYorum(dosyalar = yayin().filter((r) => r.endsWith('.html')), oku = (r) => readFileSync(path.join(KOK, k22Yeni(r)), 'utf8')) {
  const s = [];
  for (const r of dosyalar) {
    const h = oku(r);
    const bloklar = [...h.matchAll(/<script id="pb2-site-js">([\s\S]*?)<\/script>/g), ...h.matchAll(/<script>([^<]*?OLCEK = \[1[\s\S]*?)<\/script><style id="pb2-css">/g)];
    const n = bloklar.reduce((a, m) => a + (m[1].match(/[;{},)]\s+\/\/\s/g) || []).length, 0);
    if (n) s.push(`${r}: ortak blokta satır sonu yorum ${n}`);
  }
  return s;
}

test('B21 · ortak üretici blokları: satır sonu // iç yorum 0', () => {
  assert.deepEqual(ortakYorum(), []);
});

test('kırmızı · B21: satır sonu yorumlu blok yakalanır, dizgedeki // sayılmaz', () => {
  const sahte = { 'a.html': '<script id="pb2-site-js">var a = 1;  // C2 onarım 1 · Y4\n</script>', 'b.html': '<script id="pb2-site-js">var u = "https://x";\n</script>' };
  assert.deepEqual(ortakYorum(Object.keys(sahte), (r) => sahte[r]), ['a.html: ortak blokta satır sonu yorum 1']);
});

test('kırmızı: her desen tek dosyada yakalanır, ölçüm verisi ve alıntı sayılmaz', () => {
  const sahte = {
    'a.html': '<!-- kaynak: Bilinc/recla/x.md -->', 'b.js': '// şef Recla Move\nconst ad = "Recla Move";', 'f.html': '<p>“Recla Move” yazılınca açılır</p>', 'c.html': '<p>Kurulum + aylık bakım 500 ₺</p>',
    'd.html': '<p>Lider robota ara bildirim</p>', 'g.html': '<td>DENETİM · kadro</td><code>Masters/x</code>', 'e.html': '<span class="m-ham">lider robot nedir</span>',
    'robots/hareket/gun/20260928.json': '{"x":"WORKTREE · liste"}', 'karsilastirma/index.html': '{"terim":"Recla Move","canli":0}',
  };
  assert.deepEqual(iz(Object.keys(sahte), (r) => sahte[r]), ['a.html: Bilinc/ 1', 'b.js: Recla Move 1', 'f.html: Recla Move 1', 'c.html: aylık bakım 1', 'd.html: lider robot 1', 'g.html: oturum başlığı 1', 'g.html: Masters/ 1', 'robots/hareket/gun/20260928.json: oturum başlığı 1']);
});

// Hareket kaydı (gün paketleri + /robots/hareket sayfası): görünen metinde oturum başlığı, fiş numarası, oturum kimliği, kullanıcı saat
//   damgası, iç karar kodu ve PR numarası 0. Gün paketinde metin alanları (r · t · h · o) ve pr alanı; sayfada <script>/<style> dışı
//   görünen metin + seçenek değerleri (betik içindeki ders adı "Call #12" sayılmaz). Türkçe harfe komşu \b yok (u bayraklı sınır).
const HAREKET = /^robots\/hareket\/(gun\/[^/]+\.json|index\.html)$/;
const S = '[\\p{L}\\p{N}_]';
const IC_DESEN = [
  ['oturum başlığı', /(?:ÖZ-DENETİM|DENETİM|ÜRETİM|ONARIM|LOCAL|WORKTREE)\s*·/gu],
  ['fiş numarası', /fiş\s+20\d{6}/gu],
  ['oturum kimliği', new RegExp(`(?<!${S})(?:şef\\s+\\[?[0-9a-f]{6,8}(?![0-9A-Za-z])|Recla\\s+(?=[0-9]*[a-f])[0-9a-f]{6,8}(?![0-9A-Za-z])|\\[[0-9a-f]{6}\\])`, 'gu')],
  ['kullanıcı saati', /(?:[Kk]ullan[ıi]c[ıi]|KULLANICI)(?:n[ıi]n)?\s+(?:\d{1,2}\s+\p{L}+\s+)?\d{1,2}:\d/gu],
  ['iç kod', new RegExp(`(?<![\\p{L}\\p{N}_-])K\\d{2,3}[a-z]?(?![\\p{L}\\p{N}_-])`, 'gu')],
  ['PR numarası', new RegExp(`PR\\s*#\\d|(?<![\\p{L}\\p{N}_&#])#\\d{1,5}(?!${S})`, 'gu')],
  ['şef sözcüğü', new RegExp(`(?<!${S})[Şş]ef(?:in|e|te|i|ten|le|ler)?(?!${S})`, 'gu')],
  ['kullanıcı sözü', /[Kk]ullan[ıi]c[ıi] sözü/gu],
  ['oturum numarası', new RegExp(`(?<!${S})oturum\\s+\\[?[0-9a-f]{8}(?![0-9A-Za-z])`, 'gu')],
  ['müşteri', /[Mm]üşteri(?!metre)/gu],
];
const coz = (s) => s.replace(/&#x27;|&#39;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
function hareketMetni(r, t) {
  if (r.endsWith('.json')) {
    const p = JSON.parse(t);
    const satir = p.satirlar || [];
    return { metin: satir.flatMap((s) => ['r', 't', 'h', 'o'].map((a) => (typeof s[a] === 'string' ? s[a] : ''))).join('\n'), pr: satir.filter((s) => s.pr !== null && s.pr !== undefined).length };
  }
  const g = t.replace(/<script[\s>][\s\S]*?<\/script>|<style[\s>][\s\S]*?<\/style>/g, ' ');
  const deger = [...g.matchAll(/<option value="([^"]*)"/g)].map((m) => m[1]);
  return { metin: coz(g.replace(/<[^>]+>/g, ' ') + '\n' + deger.join('\n')), pr: 0 };
}
export function hareketIz(dosyalar = yayin().filter((r) => HAREKET.test(r)), oku = (r) => readFileSync(path.join(KOK, k22Yeni(r)), 'utf8')) {
  const s = [];
  for (const r of dosyalar) {
    const { metin, pr } = hareketMetni(r, oku(r));
    for (const [ad, re] of IC_DESEN) {
      const n = (metin.match(re) || []).length;
      if (n) s.push(`${r}: ${ad} ${n}`);
    }
    if (pr) s.push(`${r}: PR alanı ${pr}`);
  }
  return s;
}

test('hareket kaydı: oturum başlığı · fiş · oturum kimliği · kullanıcı saati · iç kod · PR numarası 0', () => {
  const d = yayin().filter((r) => HAREKET.test(r));
  assert.ok(d.length >= 2 && d.includes('robots/hareket/index.html'), `taranan hareket dosyası ${d.length}`);
  assert.deepEqual(kurucuAyikla('KB4', hareketIz(d)), []);
});

test('kırmızı · hareket kaydı: her desen yakalanır; temiz metin, betik içi ders adı ve renk kodu sayılmaz', () => {
  const satir = (o) => ({ z: '10:00', k: 'defter', s: 'H2', r: 'Recla', t: 'olcum', h: '', o: '', on: 'yok', kv: 0, sn: null, pr: null, ...o });
  const sahte = {
    'robots/hareket/gun/20260928.json': JSON.stringify({ satirlar: [
      satir({ h: 'LOCAL · Kayıt robotu' }), satir({ h: 'PB v2 SONUC (fiş 20260928-2234)' }), satir({ r: 'şef 06ca9f03' }), satir({ o: 'eşik (kullanıcı 06:5x)' }),
      satir({ o: 'görüşme robotu arşivlendi (K38)' }), satir({ h: 'PR #114 kapı' }), satir({ t: 'denetçi hükmü', pr: 114 }) ] }),
    'robots/hareket/gun/20260929.json': JSON.stringify({ satirlar: [satir({ h: 'ölçüm 12 · taşma 0', o: 'renk #[gizli] ve #151515 · 0K228JT' }), satir({ r: 'oturum 72ebc5ec' })] }),
    'robots/hareket/index.html': '<script>var k={"x":"Live Call #12 · K59"};</script><select data-hh-alan="r"><option value="Recla 1495f1d1">Recla</option></select>'
      + '<ol><li><span class="hk-r">şef [87765c]</span> · denetçi hükmü · PR #114<br>#114&#x27;e metin · kullanıcı 29 Eyl 01:14</li></ol>',
  };
  assert.deepEqual(hareketIz(Object.keys(sahte), (r) => sahte[r]), [
    'robots/hareket/gun/20260928.json: oturum başlığı 1', 'robots/hareket/gun/20260928.json: fiş numarası 1', 'robots/hareket/gun/20260928.json: oturum kimliği 1',
    'robots/hareket/gun/20260928.json: kullanıcı saati 1', 'robots/hareket/gun/20260928.json: iç kod 1', 'robots/hareket/gun/20260928.json: PR numarası 1',
    'robots/hareket/gun/20260928.json: şef sözcüğü 1', 'robots/hareket/gun/20260928.json: PR alanı 1',
    'robots/hareket/gun/20260929.json: oturum numarası 1',
    'robots/hareket/index.html: oturum kimliği 2', 'robots/hareket/index.html: kullanıcı saati 1', 'robots/hareket/index.html: PR numarası 2',
    'robots/hareket/index.html: şef sözcüğü 1',
  ]);
});

test('kırmızı · hareket kaydı: şef · kullanıcı sözü · oturum numarası · görünür müşteri yakalanır; Recla, iş ortağı sözü, oturum, dış ad sayılmaz', () => {
  const satir = (o) => ({ z: '10:00', k: 'oturum', s: 'H12', r: 'oturum', t: 'oturum açıldı', h: '', o: '', on: 'yok', kv: 0, sn: null, pr: null, ...o });
  const sahte = {
    'robots/hareket/gun/20260930.json': JSON.stringify({ satirlar: [satir({ r: 'oturum a367b2ab' }), satir({ h: 'yeni şefe devir' }),
      satir({ o: 'hedef [kullanıcı sözü]' }), satir({ h: 'müşteri portalı' })] }),
    'robots/hareket/gun/20261001.json': JSON.stringify({ satirlar: [satir({ h: "yeni Recla'ya devir", o: 'hedef [iş ortağı sözü] · Müşterimetre' })] }),
    'robots/hareket/index.html': '<script>var x="şef";</script><select data-hh-alan="r"><option value="oturum ff583e60">oturum</option></select><ol><li>Şefin kararı · müşteri</li></ol>',
  };
  assert.deepEqual(hareketIz(Object.keys(sahte), (r) => sahte[r]), [
    'robots/hareket/gun/20260930.json: şef sözcüğü 1', 'robots/hareket/gun/20260930.json: kullanıcı sözü 1',
    'robots/hareket/gun/20260930.json: oturum numarası 1', 'robots/hareket/gun/20260930.json: müşteri 1',
    'robots/hareket/index.html: şef sözcüğü 1', 'robots/hareket/index.html: oturum numarası 1', 'robots/hareket/index.html: müşteri 1',
  ]);
});

// B52 · yapım düzeninin iç terimi (fiş · başsız · işçi oturumu · eylem defteri) görünür metinde 0: her yayın HTML'inin <script>/<style>
//   dışı metni + gün paketlerinin metin alanları. Ekten bağımsız gövde aranır ("fişleriyse" de sayılır); "afiş" · "fişek" sayılmaz.
//   Ölçülmüş sorgu ve alıntı (span.m-ham · <q> · <blockquote>) içindeki birebir söz sayılmaz (kullanıcının “fişi uygula” sözü gibi).
const IC_TERIM = /(?<![\p{L}])(?:[Ff]iş(?!ek|e?k\p{Ll})|FİŞ|[Bb]aşsız)|[İi]şçi oturum|[Ee]ylem defter/gu;
export function icTerim(dosyalar = yayin().filter((r) => r.endsWith('.html') || HAREKET.test(r)), oku = (r) => readFileSync(path.join(KOK, k22Yeni(r)), 'utf8')) {
  const s = [];
  for (const r of dosyalar) {
    const t = oku(r);
    const metin = r.endsWith('.json') ? hareketMetni(r, t).metin : coz(alintisiz(t).replace(/<script[\s>][\s\S]*?<\/script>|<style[\s>][\s\S]*?<\/style>|<!--[\s\S]*?-->/g, ' ').replace(/<[^>]+>/g, ' '));
    const n = (metin.match(IC_TERIM) || []).length;
    if (n) s.push(`${r}: iç terim ${n}`);
  }
  return s;
}

test('B52 · görünür iç terim (fiş · başsız · işçi oturumu · eylem defteri) 0, gün paketleri dahil', () => {
  assert.deepEqual(kurucuAyikla('KB2', icTerim()), []);
});

test('kırmızı · B52: ekli ve büyük harfli iç terim yakalanır; afiş, fişek, alıntı ve betik içi sayılmaz', () => {
  const satir = (o) => ({ z: '10:00', k: 'defter', s: 'H2', r: 'Recla', t: 'olcum', h: '', o: '', on: 'yok', kv: 0, sn: null, pr: null, ...o });
  const sahte = {
    'a.html': '<p>Satırda tuş (Recla’nın fişi mi, iş akışı mı)</p><td>FİŞ · SATIŞ ROBOTU</td><span>kuralı fişte</span>',
    'b.html': '<p>Başsız oturumu olup</p><p>işin fişleriyse</p>',
    'c.html': '<p>Koltuk bir afişte değil; fişek</p><q>fişi uygula</q><span class="m-ham">eylem defteri</span><script>var a="fiş";</script><!-- fiş 20260928 -->',
    'robots/hareket/gun/20260928.json': JSON.stringify({ satirlar: [satir({ h: 'örnek fiş reCAPTCHA 0 → 1' }), satir({ o: 'eylem defteri 21 satır' })] }),
  };
  assert.deepEqual(icTerim(Object.keys(sahte), (r) => sahte[r]), ['a.html: iç terim 3', 'b.html: iç terim 2', 'robots/hareket/gun/20260928.json: iç terim 2']);
});

// B57-2 · "prototip" görünür metinde 0 (dürüstlük notunda "örnek"; kayıt metninde işin adı). Kapsam: script/style dışı metin + gün
//   paketlerinin metin alanları. Kod adı ve varlık yolu (/prototip/asistan.css · kur_prototip.py · prototip.mjs · APP-PROTOTIP-4),
//   ölçülmüş sorgu/alıntı (span.m-ham · <q> · <blockquote> · “…”) sayılmaz. /app ayrı işte kapanıyor: app/ bu taramada yok.
//   Ayrı dallarda kapanan sayfalar (zincir · karsilastirma · teshis/takip) AYRI_DAL listesinde: o dallar kur_kelime --bas koşunca listeden çıkar.
const AYRI_DAL = /^app\//;   // e-kucuk-sayfa ve e-zincir-menu birleşti: karsilastirma · teshis/takip · satin-al · zincir taranır
const PROTO = /(?<![\p{L}\p{N}_/.\-])(?:Prototip|prototip|PROTOT[İI]P)\p{Ll}*(?![\p{L}\p{N}_/\-]|\.[A-Za-z])/gu;
export function protoIz(dosyalar = yayin().filter((r) => !AYRI_DAL.test(r) && (r.endsWith('.html') || HAREKET.test(r))), oku = (r) => readFileSync(path.join(KOK, k22Yeni(r)), 'utf8')) {
  const s = [];
  for (const r of dosyalar) {
    const t = oku(r);
    const metin = r.endsWith('.json') ? hareketMetni(r, t).metin
      : coz(alintisiz(t).replace(/<script[\s>][\s\S]*?<\/script>|<style[\s>][\s\S]*?<\/style>|<!--[\s\S]*?-->/g, ' ').replace(/<[^>]+>/g, ' ')).replace(/“[^”]*”/g, ' ');
    const n = (metin.match(PROTO) || []).length;
    if (n) s.push(`${r}: prototip ${n}`);
  }
  return s;
}

test('B57-2 · görünür "prototip" 0 (ayrı dallar hariç; kod adı, varlık yolu ve alıntı sayılmaz), gün paketleri dahil', () => {
  assert.deepEqual(kurucuAyikla('KB3', protoIz()), []);
});

test('kırmızı · B57-2: ekli ve büyük harfli "prototip" yakalanır; yol, kod adı, alıntı ve betik içi sayılmaz', () => {
  const satir = (o) => ({ z: '10:00', k: 'prototip', s: 'H6', r: 'Recla', t: 'olcum', h: '', o: '', on: 'yok', kv: 0, sn: null, pr: null, ...o });
  const sahte = {
    'a.html': '<p>Bu bir prototip.</p><span class="rozetli">prototip hazır</span><h1>Prototip · Supervise</h1><p>Bu prototipte form yok</p>',
    'b.html': '<link href="/prototip/asistan.css"><a href="/supervise/pilot/prototip/x.html">x</a><td>kur_prototip.py</td><td>prototip.mjs 2</td>'
      + '<q>prototip</q><p>kullanıcı: “prototipler istiyorum.”</p><script>var T={"k":"prototip yazısı"};</script>',
    'robots/hareket/gun/20260928.json': JSON.stringify({ satirlar: [satir({ r: 'prototip robotu', t: 'prototip dalına işlendi' })] }),
  };
  assert.deepEqual(protoIz(Object.keys(sahte), (r) => sahte[r]), ['a.html: prototip 4', 'robots/hareket/gun/20260928.json: prototip 2']);
});

// B61 (kullanıcı 00:5x "ders mers yazmışsın … ders tabiri kaynak izi tabiri olarak dönüşmüştü"): yayın sayfalarının görünür metninde
//   (betik/stil/yorum dışı + title/aria/alt/placeholder/content + TR/EN sözlükleri) "ders" sözcüğü ve ekleri 0. Ayrık dal sayfaları AYRI_DAL'da.
//   Türkçe sözde \b YOK (CLAUDE.md §1): harf olmayan önce/sonra.
const DERS = /(?<![A-Za-zÇĞİÖŞÜçğıöşü])[Dd]ers(?:i|in|e|te|ten|ler|leri|lerin|lerinden|lerde|lerden|leriyle|iyle|inde|inden|lik)?(?![A-Za-zÇĞİÖŞÜçğıöşü])/g;
export function dersSay(dosyalar = yayin().filter((r) => r.endsWith('.html') && !AYRI_DAL.test(r)), oku = (r) => readFileSync(path.join(KOK, k22Yeni(r)), 'utf8')) {
  const out = [];
  for (const r of dosyalar) {
    const s = oku(r);
    const g = s.replace(/<script\b[\s\S]*?<\/script>|<style\b[\s\S]*?<\/style>|<!--[\s\S]*?-->/g, ' ');
    const at = [...g.matchAll(/(?:title|aria-label|alt|placeholder|content)="([^"]*)"/g)].map((m) => m[1]).join(' ');
    const soz = [...s.matchAll(/var (?:TR|EN)=\{([\s\S]*?)\};/g)].map((m) => m[1]).join(' ');
    const n = ((g.replace(/<[^>]+>/g, ' ') + ' ' + at).match(DERS) || []).length + (soz.match(DERS) || []).length;
    if (n) out.push(`${r}: ders ${n}`);
  }
  return out;
}
test('B61 · yayında görünür "ders" sözcüğü 0', () => {
  const b = dersSay();
  console.log(`görünür ders: ${b.length ? b.join(' · ') : 0}`);
  assert.deepEqual(b, []);
});
test('B61 · kırmızı: "ders" geçen görünür metin, nitelik ve sözlük yakalanır; Kaynak İzi ve kod adı sayılmaz', () => {
  const sahte = { 'a.html': '<p>Strategic Marketing derslerinden</p>', 'b.html': '<p title="dersin adı">x</p>', 'c.html': '<script>var TR={"k1": "Ders"};</script>',
    'd.html': '<p>Kaynak İzi rRE438X3</p><span class="ders-not">x</span><script>var y={ders:1}</script>' };
  assert.deepEqual(dersSay(Object.keys(sahte), (r) => sahte[r]), ['a.html: ders 1', 'b.html: ders 1', 'c.html: ders 1']);
});

// B63 (hafıza kuralı: "kampüs/kurs adı da pazarlama cümlesine girmez"): görünür metinde kampüs adı 0. Kapsam: yayın HTML'inin betik/stil/yorum
//   dışı metni + görünür nitelik (title · aria-label · alt · placeholder · content · data-tr · data-en · data-tr-title · data-en-title) +
//   TR/EN sözlükleri + Kaynak İzi balonunun ad sözlüğü (RC_KIMLIK değerleri) + /app kaynak etiketi (ders: "…") (/app/runkeyboard adım adları KİKS §EO ile arşivde; veri.json yayında yok).
//   Kaynak İzi çipi "<kimlik> · <başlık>" biçiminde kalır. Ayrık dal: zincir/. Alıntı (span.m-ham · <q> · <blockquote>) sayılmaz.
//   İstisna (açıkça listeli): ölçülmüş rakip listesindeki firma adı "AI Automation Agency" (vaka/recla-geo). Üretim katmanı tools/kur/kur_kampus.py.
const KAMPUS_AYRI = /^app\/uygulama\//;   // e-zincir-menu birleşti: zincir de taranır · tek tam: canlı uygulama kopyası, S4 'select system' alan adları (03-ANAYASA.md:12)
const KAMPUS_DIS_AD = ['AI Automation Agency'];
const KAMPUS = /(?<![A-Za-zÇĞİÖŞÜçğıöşü])(?:Strategic Marketing|AI Automation|Business Mastery|Profit Systems|Crypto Altcoins|Trading Campus|Self Improvement|Health (?:&amp;|&|and) Fitness|Social Media|Crypto Investing|AI Creative|Ecommerce)(?![A-Za-zÇĞİÖŞÜçğıöşü])/g;
export function kampusSay(dosyalar = yayin().filter((r) => r.endsWith('.html') && !KAMPUS_AYRI.test(r)), oku = (r) => readFileSync(path.join(KOK, k22Yeni(r)), 'utf8')) {
  const out = [];
  for (const r of dosyalar) {
    let s = oku(r);
    for (const d of KAMPUS_DIS_AD) s = s.split(d).join(' ');
    let parca;
    if (r.endsWith('.json')) {
      const v = JSON.parse(s);
      parca = (v.halkalar || []).flatMap((h) => [h.etiket, h.aciklama]).join('\n');
    } else {
      s = alintisiz(s);
      const g = s.replace(/<script\b[\s\S]*?<\/script>|<style\b[\s\S]*?<\/style>|<!--[\s\S]*?-->/g, ' ');
      const at = [...g.matchAll(/(?:title|aria-label|alt|placeholder|content|data-tr|data-en|data-tr-title|data-en-title)="([^"]*)"/g)].map((m) => m[1]);
      const soz = [...s.matchAll(/var (?:TR|EN)=\{([\s\S]*?)\};/g)].map((m) => m[1]);
      const rc = [...s.matchAll(/RC_KIMLIK\s*=\s*(\{[\s\S]*?\});/g)].flatMap((m) => { try { return Object.values(JSON.parse(m[1])); } catch { return [m[1]]; } });
      const ders = [...s.matchAll(/\bders: "([^"]*)"/g)].map((m) => m[1]);
      parca = [g.replace(/<[^>]+>/g, ' '), ...at, ...soz, ...rc, ...ders].join('\n');
    }
    const n = (parca.match(KAMPUS) || []).length;
    if (n) out.push(`${r}: kampüs adı ${n}`);
  }
  return out;
}
// KA22 · DKS §AP (12 Eki): kullanıcı kararı geçerli — kampüs adları İZİNLİ (tools/kur/ad_kural.py:12-13, kullanıcı 9 Eki "bu isimler genel ad
// her kurum her şahıs sahip olabilir"). kampusSay sayım için durur (tanı), kapı değildir. Yasak kalan: araç adları ve kaynak tarafı şahıs/kurum
// adları → tools/kur/ad_kapi.py (ad_kural "kaynak" + "arac" kuralları canlı sayfada 0 değişiklik). Eski "kampüs adı 0" kapısı: ESLEME.md.
const adKapi = (kod) => { const r = spawnSync('python3', ['-c', `import sys, json; sys.path.insert(0, 'tools/kur'); import ad_kapi as a\n${kod}`], { cwd: KOK, encoding: 'utf8', maxBuffer: 1 << 26 }); assert.equal(r.status, 0, r.stderr); return JSON.parse(r.stdout.trim().split('\n').pop()); };
test('B63 · görünür ad: kampüs adı izinli; araç adı ve kaynak şahıs/kurum adı 0 (ad_kural kaynak + arac · ad_kapi.py)', () => {
  console.log(`görünür kampüs adı (izinli, tanı): ${kampusSay().length}`);
  const r = spawnSync('python3', ['tools/kur/ad_kapi.py', '--json'], { cwd: KOK, encoding: 'utf8', maxBuffer: 1 << 26 });
  const o = JSON.parse(r.stdout);
  assert.ok(o.sayfa >= 100, `taranan sayfa ${o.sayfa}`);
  assert.deepEqual(o.sorun, []);
  assert.equal(r.status, 0);
});
test('B63 · kırmızı: araç adı ve kaynak kurum adresi yakalanır; kampüs adı yakalanmaz', () => {
  const o = adKapi(`h = open('index.html').read()
ek = lambda x: h.replace('</main>', '<p>' + x + '</p></main>', 1)
print(json.dumps([a.sorun('index.html', ek("Search Console'daki ölçüm")) is not None, a.sorun('index.html', ek('ibm.com/think/topics/ai-agents')) is not None,
  a.sorun('index.html', ek('Strategic Marketing ve AI Automation')) is None, a.sorun('index.html', h) is None]))`);
  assert.deepEqual(o, [true, true, true, true]);
});
test('B63 · kırmızı: metin, nitelik, sözlük, balon adı, /app etiketi ve adım adı yakalanır; firma adı, alıntı ve betik kodu sayılmaz', () => {
  const sahte = {
    'a.html': '<code class="k" data-tr="XJUqWH34 · AI Automation · Proof Stack">XJUqWH34 · AI Automation · Proof Stack</code>',
    'b.html': '<p title="Kaynak İzi · Strategic Marketing · Pricing">x</p><script>var TR={"k1": "Business Mastery 98"};</script>',
    'c.html': '<script>window.RC_KIMLIK = {"pJsSIo92": "Tao of Marketing · Strategic Marketing"};</script>',
    'd.html': '<script>const y = {ders: "Strategic Marketing Bölüm 9"};</script>',
    'e.html': '<td>AI Automation Agency New York</td><span class="m-ham">Profit Systems nedir</span><script>var MOT={ad:"Health & Fitness"};</script><p>XJUqWH34 · Proof Stack</p>',
    'app/runkeyboard/veri.json': JSON.stringify({ halkalar: [{ etiket: 'Strategic Marketing', aciklama: 'x' }], kaynak_izi: [{ kampus: 'AI Automation' }] }),
  };
  assert.deepEqual(kampusSay(Object.keys(sahte), (r) => sahte[r]), ['a.html: kampüs adı 2', 'b.html: kampüs adı 2', 'c.html: kampüs adı 1', 'd.html: kampüs adı 1', 'app/runkeyboard/veri.json: kampüs adı 1']);
});
