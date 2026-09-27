// /app: kullanıcıya görünen em dash (U+2014) 0.
// Kural: $/CLAUDE.md kural 4 (biçim) · 12-MAGICIAN-STANDARDI §3 (11:50): em dash sayımı yalnız
// Recla'nın kendi metnine uygulanır; birebir ders alıntıları muaftır.
// Görünen = HTML metni · etiket öznitelikleri (title, placeholder, aria, meta content…) ·
// CSS dizgeleri (content) · JS dizge ve şablon parçaları (innerHTML, textContent, toast, prompt…).
// Görünmeyen = HTML / CSS / JS yorumları · JS regex kalıpları · dizge içine gömülü <!-- --> yorumları.
// Sayaç bağımlılıksız; ayrıştırmayı 27 Eyl'de acorn ile satır satır karşılaştırıldı (fark 0).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const EM = '—';
const APP = new URL('../app/index.html', import.meta.url);

// Birebir ders alıntıları (kaynağın noktalaması korunur). Bu dosyadaki alıntılar teklif motorunun
// `alinti:` alanlarında; 27 Eyl'de hiçbirinde em dash yok, liste boş. Em dash taşıyan bir alıntı
// eklenirse birebir metni buraya yazılır. Kimlik baloncuğu alıntıları tools/kur/kimlikler3.js'ten gelir.
const ALINTI = [];

const ANAHTAR = new Set(['return', 'typeof', 'case', 'do', 'else', 'in', 'of', 'new', 'delete',
  'void', 'throw', 'instanceof', 'yield', 'await']);

// JS gövdesindeki görünen parçaları [bas, son) aralıkları olarak döndürür.
function jsParcalari(s) {
  const out = [];
  let i = 0;
  let onceki = '';            // son anlamlı belirteç: 'id' · 'kw' · 'op' · ')' …
  const yigin = [];           // şablon içinde ${ } derinliği
  const L = s.length;
  const sablon = () => {      // s[i] = '`' ya da '}' sonrası şablon devamı
    let bas = i;
    while (i < L) {
      const c = s[i];
      if (c === '\\') { i += 2; continue; }
      if (c === '`') { out.push([bas, i]); i++; onceki = 'id'; return; }
      if (c === '$' && s[i + 1] === '{') { out.push([bas, i]); i += 2; yigin.push(0); onceki = 'op'; return; }
      i++;
    }
    out.push([bas, i]);
  };
  while (i < L) {
    const c = s[i];
    if (c === '/' && s[i + 1] === '/') { const e = s.indexOf('\n', i); i = e < 0 ? L : e; continue; }
    if (c === '/' && s[i + 1] === '*') { const e = s.indexOf('*/', i + 2); i = e < 0 ? L : e + 2; continue; }
    if (c === '"' || c === "'") {
      const bas = i; i++;
      while (i < L && s[i] !== c && s[i] !== '\n') i += s[i] === '\\' ? 2 : 1;
      out.push([bas, i + 1]); i++; onceki = 'id'; continue;
    }
    if (c === '`') { i++; sablon(); continue; }
    if (c === '{' && yigin.length) { yigin[yigin.length - 1]++; i++; onceki = 'op'; continue; }
    if (c === '}' && yigin.length) {
      if (yigin[yigin.length - 1] === 0) { yigin.pop(); i++; sablon(); continue; }
      yigin[yigin.length - 1]--; i++; onceki = ')'; continue;
    }
    if (c === '/') {
      const regex = !(onceki === 'id' || onceki === ')');
      if (regex) {
        i++; let sinif = false;
        while (i < L && s[i] !== '\n') {
          if (s[i] === '\\') { i += 2; continue; }
          if (s[i] === '[') sinif = true;
          else if (s[i] === ']') sinif = false;
          else if (s[i] === '/' && !sinif) break;
          i++;
        }
        i++; onceki = 'id'; continue;
      }
      i++; onceki = 'op'; continue;
    }
    if (/[A-Za-z0-9_$À-￿]/.test(c)) {
      const bas = i;
      while (i < L && /[A-Za-z0-9_$À-￿]/.test(s[i])) i++;
      const k = s.slice(bas, i);
      onceki = ANAHTAR.has(k) ? 'kw' : 'id';
      continue;
    }
    if (c === ')' || c === ']') { onceki = ')'; i++; continue; }
    if (!/\s/.test(c)) onceki = 'op';
    i++;
  }
  return out;
}

// Dosyadaki görünen em dash'leri {satir, bag} olarak döndürür.
export function gorunurEmDash(src) {
  const bulunan = [];
  const ekle = (metin, taban, bag) => {
    // dizge içine gömülü HTML yorumları görünmez
    const temiz = metin.replace(/<!--[\s\S]*?-->/g, m => ' '.repeat(m.length));
    let k = -1;
    while ((k = temiz.indexOf(EM, k + 1)) >= 0) bulunan.push({ off: taban + k, bag });
  };
  const re = /<!--[\s\S]*?-->|<(script|style)\b([^>]*)>([\s\S]*?)<\/\1\s*>|<[^>]*>/gi;
  let m, son = 0;
  while ((m = re.exec(src))) {
    ekle(src.slice(son, m.index), son, 'html-metin');
    son = re.lastIndex;
    const t = m[0];
    if (t.startsWith('<!--')) continue;
    if (!m[1]) { ekle(t, m.index, 'html-oznitelik'); continue; }
    const acilis = t.indexOf('>') + 1;
    const govde = m[3];
    const taban = m.index + acilis;
    ekle(t.slice(0, acilis), m.index, 'html-oznitelik');
    if (m[1].toLowerCase() === 'style') {
      const yorumsuz = govde.replace(/\/\*[\s\S]*?\*\//g, y => ' '.repeat(y.length));
      ekle(yorumsuz, taban, 'css');
      continue;
    }
    if (/ld\+json/i.test(m[2])) { ekle(govde, taban, 'json-ld'); continue; }
    for (const [a, b] of jsParcalari(govde)) ekle(govde.slice(a, b), taban + a, 'js-dizge');
  }
  ekle(src.slice(son), son, 'html-metin');
  return bulunan
    .filter(x => !ALINTI.some(q => src.startsWith(q, x.off - q.indexOf(EM))))
    .map(x => {
      const bas = src.lastIndexOf('\n', x.off - 1) + 1;
      let bit = src.indexOf('\n', x.off); if (bit < 0) bit = src.length;
      return { off: x.off, satir: src.slice(0, x.off).split('\n').length, bag: x.bag,
        metin: src.slice(Math.max(bas, x.off - 50), Math.min(bit, x.off + 50)).trim() };
    });
}

test('sayaç: her görünen bağlamda em dash yakalar (kırmızı örnek)', () => {
  const ornek = [
    '<title>A — B</title>',
    '<span title="A — B">x</span>',
    '<style>.a::after{content:\'A — B\'}</style>',
    '<script>const a = "A — B"; el.textContent = `x ${y} — z`; t(\'A — B\');</script>',
  ];
  const bag = ornek.map(o => gorunurEmDash(o).map(x => x.bag));
  assert.deepEqual(bag, [['html-metin'], ['html-oznitelik'], ['css'], ['js-dizge', 'js-dizge', 'js-dizge']]);
});

test('sayaç: yorum, regex ve dizge içi HTML yorumu sayılmaz', () => {
  const ornek = '<!-- a — b --><style>/* a — b */ .x{}</style>'
    + '<script>// a — b\n/* a — b */ s.replace(/[—]+/g, ""); x = 1 / 2; y = `<!-- a — b -->ok`;'
    + ' z = `${a ? `i — ç` : "d"}`;</script>';
  const b = gorunurEmDash(ornek);
  assert.equal(b.length, 1, JSON.stringify(b));
  assert.equal(b[0].bag, 'js-dizge');
});

test('/app: kullanıcıya görünen em dash 0 (ders alıntıları hariç)', () => {
  const bulunan = gorunurEmDash(readFileSync(APP, 'utf8'));
  assert.equal(bulunan.length, 0,
    `${bulunan.length} görünen em dash:\n` + bulunan.slice(0, 40).map(x => `  :${x.satir} [${x.bag}] ${x.metin}`).join('\n'));
});
