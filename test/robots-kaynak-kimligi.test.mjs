// KİKS §EE2: ders kaynak kimlikleri (8 harflik kısa · 26 harflik uzun) kamu metninden kalkar; /robots ve /sahne/fabrika görünür
// dizgelerinde 0. Kaynak İzi etiketi ve okunur kaynak adı kalır; kimlik yalnız iç kayıtta durur (READER-CORE: iş ortağı çekirdeğin içini
// görmez · §DN1). Tanım /app kabuk süzgeciyle (test/app-kabuk-suzgec.test.mjs, PR #203) ve tools/kur/gizlilik.py KIMLIK ile aynı.
// Kırmızı örnek: "XWobK9US" görünür dizgede → RET · WhatsApp / LinkedIn / kod adlarında yanlış alarm 0.
//   node --test test/robots-kaynak-kimligi.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const oku = (f) => readFileSync(path.join(KOK, f), 'utf8');
const RAKAMSIZ = JSON.parse(oku('tools/kur/gizlilik-rakamsiz-kimlik.json'));
const KIMLIK = new RegExp('(?<![\\w$#/.\\\\-])(?:(?=[A-Za-z0-9]{8}(?![\\w$-]))(?=[A-Za-z0-9]*[a-z])(?=[A-Za-z0-9]*[A-Z])(?=[A-Za-z0-9]*\\d)[A-Za-z0-9]{8}|' + RAKAMSIZ.join('|') + '|[0-9A-Z]{26})(?![\\w$-])', 'g');
const kimlikKodMu = (h, a, b) => /(?:const|let|var|function|class)\s+$|\.$|[!=]==?\s*['"`]$|animation(?:-name)?:\s*$/.test(h.slice(Math.max(0, a - 16), a)) || /^\s*(?:\(|=(?!=)|\.|:)/.test(h.slice(b, b + 3));
// görünür olmayan: stil · JSON-LD · yorumlar · keywords meta · sınıf adları · dosya yolları (/app süzgeciyle aynı) · logo yazısı (gizlilik.MUAF)
const GIZLI = [/<style[^>]*>[\s\S]*?<\/style>/g, /<script type="application\/ld\+json"[^>]*>[\s\S]*?<\/script>/g, /\/\*[\s\S]*?\*\//g, /<!--[\s\S]*?-->/g,
  /<meta name="keywords"[^>]*>/g, /class(?:Name)?="[^"]*"/g, /(?:src|href|srcset|srcSet)="[^"]*"/g, /fetch\("[^"]*"/g, />KPnYjr42<\/text>/g];

function gorunurAralik(h) {
  const maske = new Uint8Array(h.length);
  for (const rx of GIZLI) for (const m of h.matchAll(rx)) maske.fill(1, m.index, m.index + m[0].length);
  return maske;
}
export function kimlikIz(h) {
  const maske = gorunurAralik(h), s = [];
  for (const m of h.matchAll(KIMLIK)) {
    const a = m.index, b = a + m[0].length;
    if (!maske[a] && !kimlikKodMu(h, a, b)) s.push(`${m[0]} · ${h.slice(Math.max(0, a - 30), b + 20).replace(/\s+/g, ' ')}`);
  }
  return s;
}

// yayına giden /robots sayfaları (robots/**.html) + KA22 eski kök sayfa + /sahne/fabrika (HTML + kamu JSON)
function html(d) {
  const out = [];
  for (const x of readdirSync(path.join(KOK, d))) {
    const p = path.join(d, x);
    if (statSync(path.join(KOK, p)).isDirectory()) out.push(...html(p));
    else if (x.endsWith('.html')) out.push(p);
  }
  return out;
}
export const SAYFALAR = [...html('robots'), 'old/robots.html', 'sahne/fabrika/index.html',
  'assets/sahne-fabrika/hat.json', 'assets/sahne-fabrika/fabrika-kart.json'].filter((f) => existsSync(path.join(KOK, f)));

test('EE2 · /robots ve /sahne/fabrika görünür dizgelerinde ders kaynak kimliği 0', () => {
  const kalan = Object.fromEntries(SAYFALAR.map((f) => [f, kimlikIz(oku(f))]).filter(([, v]) => v.length).map(([f, v]) => [f, `${v.length} · ${v[0]}`]));
  assert.deepEqual(kalan, {});
});

test('EE2 kırmızı: "XWobK9US" görünür dizgede RET; WhatsApp / LinkedIn / kod adları yanlış alarm 0', () => {
  const h = oku('robots/index.html'), ek = (x) => kimlikIz(h.replace('</main>', `<p>${x}</p></main>`)).length;
  assert.ok(h.includes('</main>'));
  assert.equal(ek('Kaynak İzi'), 0);
  for (const x of ['XWobK9US', 'iycsZcQC', 'gw3Zs3Zn', 'Kaynak İzi <code>XWobK9US</code>', '01M3Q6YPVGABCDEFGHJKMNPQRS']) assert.ok(ek(x) >= 1, `${x} yakalanmadı`);
  for (const x of ['WhatsApp', 'LinkedIn', 'Strategic', 'YouTube', 'ChatGPT']) assert.equal(ek(x), 0, `${x} yanlış alarm`);
  assert.equal(kimlikIz('<script>const b64uBayt = 1; x.v2rNabiz(); f = {gw3Zs3Zn: 1}; if (n === \'v2rNabiz\') g()</script>').length, 0, 'kod adı yanlış alarm');
});

// Desene uymayan kimlik de (RPM72U4M · ev343gwu · uzun kimliğin kısaltması 01M080C5) çipte ve sözlükte kalmaz: çip metni yalnız
// "Kaynak İzi", sözlük anahtarı kimlik biçiminde (boşluksuz 4-40 harf/rakam) olamaz, yalnız takma ad (kz + 6 onaltılık;
// tools/kur/kaynak_kimlik.py takma() · SOZLUK_ANAHTAR); "CS" · "PS" · "CS Triage" gibi iç kısaltmalar kimlik değildir.
test('EE2 · Kaynak İzi çipi kalır, metni "Kaynak İzi"; RC_KIMLIK · RC_SOZ anahtarı kimlik biçiminde değil; çip betiği takma adı data-k\'dan okur', () => {
  const sorun = [];
  for (const f of SAYFALAR.filter((x) => x.endsWith('.html'))) {
    const h = oku(f);
    for (const m of h.matchAll(/<code class="k"[^>]*>([^<]*)<\/code>/g)) if (m[1].trim() !== 'Kaynak İzi') sorun.push(`${f}: çip metni ${m[1]}`);
    for (const s of h.matchAll(/window\.RC_(?:KIMLIK|SOZ) = (\{.*?\});/gs))
      for (const k of Object.keys(JSON.parse(s[1]))) if (/^[A-Za-z0-9]{4,40}$/.test(k) && !/^kz[0-9a-f]{6}$/.test(k)) sorun.push(`${f}: sözlük anahtarı ${k}`);
    if (/<code class="k"[^>]* data-k="kz/.test(h) && !h.includes('el.getAttribute("data-k")||el.textContent')) sorun.push(`${f}: çip betiği data-k okumuyor`);
  }
  assert.deepEqual(sorun.slice(0, 10), []);
});

test('EE2 · üretici kancası: /robots yazan beş üretici kaynak_kimlik.gizle\'den geçirir; araç kendi kırmızılarını durdurur', async () => {
  for (const f of ['tools/kur/site_log.py', 'tools/kur/kur_r.py', 'tools/kur/defter_yerlestir.py', 'tools/kur/kur_log.py', 'tools/kur/kur_hareket.py'])
    assert.match(oku(f), /kaynak_kimlik|_KKM\.gizle/, f);
  const { spawnSync } = await import('node:child_process');
  const r = spawnSync('python3', ['tools/kur/kaynak_kimlik.py', '--sina'], { cwd: KOK, encoding: 'utf8', timeout: 120000 });
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stderr, /GEÇTİ · kırmızı 5 · yayında kalan 0 sayfa 0 kimlik/);
});
