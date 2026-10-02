// Site asistanı sınaması · E dalgası "asistan" (E-ADIMI madde 18) · node --test tools/kur/asistan_sina.test.mjs
// Ağ yok, tarayıcı yok: basılı dosyayı (prototip/asistan.js) okur. Tarayıcı ölçümü ayrı: node tools/kur/asistan_olc.mjs
// Kırmızı örnek: ASISTAN_KIRMIZI=1 → bozuk bir kopya üzerinde aynı denetimlerin düştüğünü gösterir (ayrı test bloğu).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, statSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execSync } from 'node:child_process';
import vm from 'node:vm';
import os from 'node:os';

const K = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const JS = readFileSync(join(K, 'prototip/asistan.js'), 'utf8');          // yayımlanan (süzülmüş)
const SRC = readFileSync(join(K, 'tools/kur/asistan.src.js'), 'utf8');   // kaynak: iç alanlar (dosya · dayanak · kimlik) burada
const CSS = readFileSync(join(K, 'prototip/asistan.css'), 'utf8');
const KARAR = '/Users/thereader/Documents/$/Robotlar/site/cikti/20261002-sm-aa-deneyim/kararlar.csv';
const PARCA = readFileSync(join(K, 'tools/kur/parca/asistan.json'), 'utf8');
const E_ADIMI = '/Users/thereader/Documents/$/Robotlar/site/cikti/20261002-sm-aa-deneyim/E-ADIMI-UYGULAMA.md';

export const bilgi = js => { const a = js.indexOf('/*BILGI*/'), b = js.indexOf('/*BILGI-SON*/'); if (a < 0 || b < 0) throw new Error('BILGI işaretleri yok'); return JSON.parse(js.slice(a + 9, b)); };
const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
export const metin = html => html.replace(/<(script|style)\b[\s\S]*?<\/\1>/g, ' ').replace(/<[^>]+>/g, '')
  .replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e) => e[0] === '#' ? String.fromCodePoint(e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : +e.slice(1)) : (ENT[e] ?? m)).replace(/\s+/g, ' ');
const dosyaYolu = f => f.startsWith('~/') ? join(os.homedir(), f.slice(2)) : join(K, f);
export function sayfaDosyasi(yol) { // site yolu → depodaki dosya (vercel cleanUrls + rewrite /randevu)
  const p = yol.split('#')[0] || '/'; if (p === '/') return 'index.html';
  const c = p.replace(/^\//, ''); for (const f of [c + '.html', c + '/index.html']) if (existsSync(join(K, f)) && statSync(join(K, f)).isFile()) return f; return null; }
const parcalar = B => [...B.girisler.flatMap(g => g.secenek ? Object.values(g.secenek).flat() : g.parcalar), ...B.bilinmeyen.parcalar];
const baglar = B => [...B.girisler.flatMap(g => [...(g.baglar || []), ...(g.secenek ? Object.values(g.secenek).flat() : g.parcalar).map(p => p.kaynak).filter(k => k && k.yol)]), ...B.insan.baglar];
const gorunur = B => [B.karsilama, B.bilinmeyen.giris_insan, B.insan.soru, ...B.girisler.flatMap(g => [g.soru, g.giris || '', ...(g.baglar || []).map(b => b.ad)]), ...parcalar(B).flatMap(p => [p.metin, (p.kaynak || {}).ad || '']), ...B.insan.baglar.map(b => b.ad)];

const IC = ['dosya', 'dayanak', 'kimlik'];
export const suz = x => Array.isArray(x) ? x.map(suz) : x && typeof x === 'object' ? Object.fromEntries(Object.entries(x).filter(([k]) => !IC.includes(k)).map(([k, v]) => [k, suz(v)])) : x;
function denetle(src, js, css, parcaJson) {
  const B = bilgi(src), hata = [];
  if (JSON.stringify(suz(B)) !== JSON.stringify(bilgi(js))) hata.push('yayımlanan bilgi tabanı kaynağın süzülmüşü değil');
  if (/"(dosya|dayanak|kimlik)"/.test(js.slice(js.indexOf('/*BILGI*/'), js.indexOf('/*BILGI-SON*/')))) hata.push('iç alan yayımlanan dosyada');
  // 1 · site parçası: yayımlı sayfanın görünen metninde birebir (uydurma yok)
  for (const p of parcalar(B)) {
    if (p.tur === 'site') { const f = dosyaYolu(p.dosya); if (!existsSync(f)) { hata.push(`dosya yok ${p.dosya}`); continue; }
      if (!metin(readFileSync(f, 'utf8')).includes(p.metin)) hata.push(`site metni yok: ${p.dosya} «${p.metin.slice(0, 50)}»`); }
    else if (p.tur === 'karar') { const f = dosyaYolu(p.dosya); if (!existsSync(f) || !readFileSync(f, 'utf8').includes(p.dayanak)) hata.push(`karar dayanağı yok: ${p.dosya}`); }
    else if (p.tur === 'kural') { const satir = readFileSync(E_ADIMI, 'utf8').split('\n').find(l => l.startsWith('| 18 |')) || '';
      const m = ((p.kaynak || {}).ad || '').match(/^(AI Automation|Strategic Marketing) · K(\d+)$/); const kampus = m && m[1] === 'AI Automation' ? 'AA' : 'SM';
      const kr = m ? (readFileSync(KARAR, 'utf8').split('\n')[+m[2] - 1] || '') : '';
      if (!p.kimlik || !m || !satir.includes(`K${m[2]} ${p.kimlik}`) || !kr.startsWith(`parca-`) || !kr.includes(`,${kampus},`) || !kr.includes(`,${p.kimlik},`)) hata.push(`kural kimliği madde 18'de yok ya da okunur ad yanlış: ${p.kimlik} ${(p.kaynak || {}).ad}`); }
    else if (p.tur === 'olgu') { if (/\b(fetch|XMLHttpRequest|sendBeacon|WebSocket|EventSource|importScripts)\b|\bimport\(/.test(js)) hata.push('olgu çiğnendi: asistan.js ağ isteği içeriyor'); }
    else hata.push(`bilinmeyen tür ${p.tur}`);
  }
  // 2 · bağlantılar: gerçek sayfa (dosya var), çapa varsa o sayfada id var; tel/mailto sitede yayımlı değerle aynı
  const randevu = readFileSync(join(K, 'randevu.html'), 'utf8');
  for (const b of baglar(B)) {
    if (b.yol.startsWith('tel:')) { if (!randevu.includes(`href="${b.yol}"`) && !readFileSync(join(K, 'index.html'), 'utf8').includes(`href="${b.yol}"`)) hata.push(`tel sitede yok ${b.yol}`); continue; }
    if (b.yol.startsWith('mailto:')) { if (!metin(randevu).includes(b.yol.slice(7))) hata.push(`e-posta sitede yok ${b.yol}`); continue; }
    const f = sayfaDosyasi(b.yol); if (!f) { hata.push(`çıkmaz bağ ${b.yol}`); continue; }
    const h = b.yol.split('#')[1]; if (h && !readFileSync(join(K, f), 'utf8').includes(`id="${h}"`)) hata.push(`çapa yok ${b.yol}`);
  }
  // tek istisna: tanım satırı kullanıcının sözü birebir ("Strategic Marketing derslerinden"); ana sayfanın tanım satırıyla aynı
  const TANIM_SATIRI = 'Recla, işletmene yeni para getiren işi Strategic Marketing derslerinden bilen ve AI Automation motoruyla her gün yapan robottur; ücretini getirdiği yeni kârdan alır.';
  // 3 · kelime: "müşteri" 0 (D9) · iç unvan 0 (D9) · "ders" yerine Kaynak İzi (S15)
  for (const [ad, t] of [['asistan.js', js], ['asistan.src.js', src], ['asistan.css', css], ['parca/asistan.json', parcaJson]]) if (/[mM]üşteri|MÜŞTERİ/.test(t)) hata.push(`"müşteri" geçiyor: ${ad}`);
  for (const s of gorunur(B)) { if (/Recla Move|Orkestra|Savaş Lordu|Lider robot|First Systemized|\bşef\b/i.test(s)) hata.push(`iç unvan: «${s}»`); if (/(^|\s)[Dd]ers/.test(s) && s !== TANIM_SATIRI) hata.push(`"ders" tabiri: «${s}»`); }
  // 4 · renk: yalnız PPB (Recla Beyni @eeab1bc3 ∪ Claude iPhone); #FF0033 yok; maske içi renk sayılmaz (fr.mjs ile aynı kural)
  const hex = t => [...t.matchAll(/#([0-9a-fA-F]{6}|[0-9a-fA-F]{3})(?![0-9a-zA-Z])/g)].map(m => { let h = m[1].toUpperCase(); return h.length === 3 ? h.split('').map(c => c + c).join('') : h; });
  const gor = t => t.replace(/<(mask|clipPath|defs|symbol)\b[\s\S]*?<\/\1>/g, '').replace(/\\u003c/g, '<');
  let rb; try { rb = execSync(`git -C "${K}" show eeab1bc3:beyin/index.html`, { maxBuffer: 1 << 26 }).toString(); } catch { rb = readFileSync(join(K, 'beyin/index.html'), 'utf8'); }
  const IZIN = new Set([...hex(gor(rb)), ...hex(gor(readFileSync(join(K, 'tools/kur/pb2_katman.src.css'), 'utf8'))), 'F3F3F0', '111111', '6E6D68']);
  const kodsuz = s => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
  for (const [ad, t] of [['asistan.css', kodsuz(css)], ['asistan.js', gor(kodsuz(js))]]) { const dis = [...new Set(hex(t))].filter(h => !IZIN.has(h)); if (dis.length) hata.push(`izin dışı renk ${ad}: ${dis.map(h => '#' + h).join(' ')}`); if (/FF0033/i.test(t)) hata.push(`#FF0033 ${ad}`); }
  if (/#000\b|#000000|rgba?\(\s*0\s*,\s*0\s*,\s*0\s*[,)]/i.test(kodsuz(css))) hata.push('görünen saf siyah (css)');
  if (/infinite/.test(kodsuz(css))) hata.push('sonsuz animasyon (css)');
  // 5 · parça json: birleştirici biçimi
  const P = JSON.parse(parcaJson); for (const k of ['kod', 'sayfalar', 'rewrite', 'not', 'ekle']) if (!(k in P)) hata.push(`parça json anahtarı yok: ${k}`);
  if (P.kod !== 'asistan') hata.push('parça kodu asistan değil');
  if ((P.sayfalar || []).some(s => s.sitemap !== false)) hata.push('bekleyen sayfa sitemap: false değil (K1481)');
  return { B, hata };
}

// Eşleme: gerçek betik vm'de koşar (DOM yok, ağ yok); yalnız sınama kancası çağrılır.
export function bulucu(js) {
  const ctx = { window: {}, location: { pathname: '/', hash: '' }, setTimeout() {}, console };
  ctx.document = { readyState: 'loading', currentScript: null, documentElement: { getAttribute: () => 'tr', classList: { toggle() {} } }, addEventListener() {}, querySelector: () => null, getElementById: () => null };
  vm.createContext(ctx); vm.runInContext(js, ctx); return ctx.window.__raAsistanBul;
}
const KULLIYAT = [ // [soru, beklenen giriş] — null = bilinmeyen: uydurmadan insana yönlendirir
  ['Recla nedir?', 'recla'], ['Siz ne iş yapıyorsunuz', 'recla'], ['nasıl çalışıyor', 'recla'],
  ['Fiyatınız ne kadar?', 'fiyat'], ['NE KADAR TUTAR', 'fiyat'], ['kaç para', 'fiyat'], ['ÜCRET', 'fiyat'], ['aylık ücreti nedir', 'fiyat'],
  ['ne kadar sürer', 'sure'], ['Kaç gün sürüyor?', 'sure'],
  ['Sonuç garantisi var mı', 'garanti'], ['garanti veriyor musunuz', 'garanti'],
  ['kanıtınız var mı', 'kanit'], ['kaydınızı görebilir miyim', 'kanit'], ['Referans', 'kanit'],
  ['örnek vaka var mı', 'ornek'],
  ['kartla ödeyebilir miyim', 'odeme'], ['ÖDEMEYİ nasıl yaparım', 'odeme'], ['havale', 'odeme'],
  ['iptal etmek istiyorum', 'iptal'], ['aboneliği nasıl bitiririm', 'iptal'],
  ['şifremi istiyor musunuz', 'sifre'], ['ŞİFRE', 'sifre'],
  ['beni arayıp rahatsız eder misiniz', 'arama'],
  ['kimler için uygun', 'kimin'], ['bana uygun mu', 'kimin'],
  ['GEO nedir', 'geo'], ['ChatGPT de çıkmıyorum', 'geo'], ['yapay zekâda görünür olmak', 'geo'],
  ['şirketiniz nerede', 'sirket'], ['kim kurdu', 'sirket'], ['İstanbul adresiniz', 'sirket'],
  ['yarın müsait misiniz', 'musaitlik'], ['randevu almak istiyorum', 'musaitlik'], ['Ne zaman görüşebiliriz', 'musaitlik'],
  ['verilerim nereye gidiyor', 'veri'], ['KVKK', 'veri'],
  ['benim adıma mesaj atar mı', 'mesaj'], ['onaysız mesaj gider mi', 'mesaj'],
  ['sen insan mısın', 'kimsin'], ['Sen yapay zekâ mısın?', 'kimsin'], ['bot musun', 'kimsin'],
  ['insanla konuşmak istiyorum', 'insan'], ['bir yetkiliyle görüşmek istiyorum', 'insan'],
  // karşı örnekler: bilgi tabanında yok → null (uydurmaz)
  ['Hava nasıl?', null], ['Bitcoin alayım mı', null], ['En iyi pizza nerede yenir', null], ['asdf qwer', null], ['', null],
  ['İade politikanız', null], ['Stripe ile ödeme alıyor musunuz', 'odeme'],
];

test('bilgi tabanı · bağlantı · kelime · renk · parça json (yeşil)', () => {
  const { B, hata } = denetle(SRC, JS, CSS, PARCA);
  assert.deepEqual(hata, []);
  assert.ok(B.girisler.length >= 15, 'en az 15 giriş');
  for (const id of B.acilis) assert.ok(B.girisler.some(g => g.id === id), `açılış girişi yok ${id}`);
  for (const g of B.girisler) for (const s of g.sonraki || []) assert.ok(B.girisler.some(x => x.id === s), `sonraki yok ${g.id}→${s}`);
  const fiyat = B.girisler.find(g => g.id === 'fiyat'); assert.deepEqual(Object.keys(fiyat.secenek).sort(), ['aylik', 'gorusmede']);
  assert.match(JS, /=== "gorusmede" \? "gorusmede" : "aylik"/, 'varsayılan fiyat yolu kullanıcının sözü (aylik)');
});

test('eşleme külliyatı (artı ve karşı örnekler)', () => {
  const bul = bulucu(JS); const yanlis = KULLIYAT.filter(([s, b]) => bul(s) !== b).map(([s, b]) => `${s} → ${bul(s)} (beklenen ${b})`);
  assert.deepEqual(yanlis, []);
});

test('basım kaynağa eşit (kur_asistan.py --sina)', () => {
  execSync(`python3 "${join(K, 'tools/kur/kur_asistan.py')}" --sina`, { stdio: 'pipe' });
});

test('kırmızı örnek: bozuk kopyada denetim düşer', () => {
  const B = bilgi(SRC);
  B.girisler[0].parcalar[0].metin = 'Recla her işletmeye ilk ayda 10 iş ortağı getirir.';                       // uydurma cümle
  B.girisler.find(g => g.id === 'kanit').baglar = [{ ad: 'x', yol: '/olmayan-sayfa' }];                          // çıkmaz bağ
  B.girisler.find(g => g.id === 'garanti').soru = 'Müşteri garantisi var mı?';                                  // yasak kelime
  B.girisler.find(g => g.id === 'kimsin').parcalar[0].kimlik = 'ZZZZ9999';                                     // sahte kimlik
  const a = SRC.indexOf('/*BILGI*/'), b = SRC.indexOf('/*BILGI-SON*/');
  const bozuk = SRC.slice(0, a + 9) + JSON.stringify(B) + SRC.slice(b);
  const { hata } = denetle(bozuk, JS + '\nfetch("/x");', CSS + '\n.x{color:#FF0033;animation:a 1s infinite}', PARCA);
  const bek = ['yayımlanan bilgi tabanı kaynağın süzülmüşü değil', 'site metni yok', 'çıkmaz bağ', '"müşteri" geçiyor', 'kural kimliği', 'olgu çiğnendi', 'izin dışı renk', '#FF0033', 'sonsuz animasyon'];
  for (const k of bek) assert.ok(hata.some(h => h.includes(k)), `kırmızı örnek yakalanmadı: ${k}`);
  const bul = bulucu(JS); assert.equal(bul('Hava nasıl?'), null);
});

test('GİZLİLİK: yayımlanan dosyada iç yol · fiş · commit · unvan · saat damgası 0 (kırmızı örnekli)', () => {
  const g = f => { try { execSync(`python3 "${join(K, 'tools/kur/kur_asistan.py')}" --gizlilik ${f.map(x => `"${x}"`).join(' ')}`, { stdio: 'pipe' }); return 0; } catch (e) { return e.status; } };
  assert.equal(g([join(K, 'prototip/asistan.js'), join(K, 'prototip/asistan.css')]), 0, 'yayımlanan dosyada gizlilik bulgusu var');
  const kirmizi = [
    '/* şef Recla Move [2480c3] · fiş 20261002-1053 */', 'var x = "Bilinc/orkestra/plan-anlik/20261002-E-ASISTAN-SONUC.md:12";', '/* Recla Beyni @eeab1bc3 */',
    '// kullanıcı 06:5x "renk"', 'var y = "(Mac\'te) yerel";', 'var z = "LOCAL · e-asistan";', 'var c = "taban 7e51674d";', 'var u = "/Users/thereader/x";'];
  const dir = execSync('mktemp -d').toString().trim();
  for (const [i, s] of kirmizi.entries()) { const f = join(dir, `k${i}.js`); writeFileSync(f, JS + '\n' + s + '\n'); assert.equal(g([f]), 1, `kırmızı örnek yakalanmadı: ${s}`); }
});
