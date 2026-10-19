// S hat · Focus yolu (19 Eki · fiş 20261019-1012 · dal s/focus-site). A217 Crawler-Facing Metadata + A218 /developers tutarlılığı.
// Ders AA 01M2JG0G "Web & Server MCPs Part II": kareler-ocr.jsonl:9569 "stack multiple signals" (meta webmcp · meta ai-agents-guide ·
// link rel=mcp-server · link rel=help) · :9579 "keep it accurate to what's actually live, since a stale claim here is worse than no
// claim" · "deliberately redundant with llms.txt (Part 5) and the /developers page (Part 8)" · :6709 "Full tool list … kept in sync" ·
// "Update this page in the same change as any tool edit".
// Ölçülenler (saf dosya okuması, CI dahil):
//   1 · head sinyalleri: ana sayfa + /developers'ta dört sinyal; mcp-server hedefi depoda bir uç; webmcp=enabled olan sayfa webmcp.js yükler
//       (mcp-server mutlak adresle: göreli href="/api/mcp" anasayfa-landing'in iç sayfa bağı kapısına girer, uç sayfa değildir)
//   2 · araç listesi tek kaynaktan: /developers tablosu = api/_mcp-araclar.json; openapi.json her aracın yolunu ve /api/mcp'yi taşır
//   3 · llms.txt: MCP ucu ve openapi anılır; "MCP sunucusu yok" gibi canlıyla çelişen iddia 0; her iç bağ sitemap'te ya da dosya olarak var
//   4 · robots.txt: sitemap'teki hiçbir adres taranmaya kapalı değil; Sitemap satırı sitemap.xml'e gider
// Her ölçücünün kırmızı örneği aynı dosyada (bozuk girdi → sorun > 0).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const oku = (r) => readFileSync(path.join(KOK, r), 'utf8');
const var_ = (r) => existsSync(path.join(KOK, r));

// --- 1 · head sinyalleri -------------------------------------------------------------------------------------------------------
const bas = (h) => (h.match(/<head>([\s\S]*?)<\/head>/) || [, ''])[1];
export function sinyalSorunlari(ad, h, dosyaVar = var_) {
  const s = [], b = bas(h);
  if (!/<meta name="webmcp" content="enabled">/.test(b)) s.push(`${ad}: meta webmcp yok`);
  if (!/<meta name="ai-agents-guide" content="\/developers">/.test(b)) s.push(`${ad}: meta ai-agents-guide yok`);
  if (!/<link rel="help" href="\/developers"/.test(b)) s.push(`${ad}: link rel=help yok`);
  const m = b.match(/<link rel="mcp-server" href="([^"]+)">/);
  if (!m) s.push(`${ad}: link rel=mcp-server yok`);
  else if (!/^https:\/\/recla\.app\//.test(m[1]) || !dosyaVar(`${m[1].replace(/^https:\/\/recla\.app\//, '')}.js`)) s.push(`${ad}: mcp-server hedefi ${m[1]} depoda uç değil`);
  if (/name="webmcp" content="enabled"/.test(b) && !/<script src="\/_js\/webmcp\.js"/.test(h)) s.push(`${ad}: webmcp=enabled ama webmcp.js yüklenmiyor`);
  return s;
}

test('1 · ana sayfada dört sinyal; mcp-server hedefi uç; webmcp=enabled sayfa webmcp.js yükler', () => {
  assert.deepEqual(sinyalSorunlari('index.html', oku('index.html')), []);
});

test('1 · /developers: webmcp + mcp-server sinyali ve webmcp.js (rehber/help kendine bağ istemez)', () => {
  const s = sinyalSorunlari('developers', oku('developers/index.html')).filter((x) => !/ai-agents-guide|rel=help/.test(x));
  assert.deepEqual(s, []);
});

test('1 kırmızı · sinyal eksik, uç yok ya da betik yoksa düşer', () => {
  const h = oku('index.html');
  assert.ok(sinyalSorunlari('x', h.replace('<meta name="webmcp" content="enabled">', '')).some((x) => /meta webmcp yok/.test(x)));
  assert.ok(sinyalSorunlari('x', h.replace('href="https://recla.app/api/mcp"', 'href="https://recla.app/mcp"')).some((x) => /depoda uç değil/.test(x)));
  assert.ok(sinyalSorunlari('x', h.replace('<script src="/_js/webmcp.js" defer></script>', '')).some((x) => /webmcp\.js yüklenmiyor/.test(x)));
  assert.ok(sinyalSorunlari('x', h.replace(/<link rel="help"[^>]*>/, '')).some((x) => /rel=help yok/.test(x)));
});

// --- 2 · araç listesi tek kaynak ------------------------------------------------------------------------------------------------
const TANIM = JSON.parse(oku('api/_mcp-araclar.json')).araclar;
const coz = (x) => x.replace(/&#x27;/g, "'").replace(/&amp;/g, '&').replace(/<[^>]+>/g, '').trim();
export function aracSorunlari(dev, openapi, tanim = TANIM) {
  const s = [];
  const t = (dev.match(/<table data-arac-tablosu[^>]*>([\s\S]*?)<\/table>/) || [, ''])[1];
  const satir = [...t.matchAll(/<tr><td>([\s\S]*?)<\/td><td[^>]*>([\s\S]*?)<\/td><td>([\s\S]*?)<\/td><td>([\s\S]*?)<\/td><\/tr>/g)]
    .map((m) => [coz(m[1]), coz(m[2]), coz(m[3]), coz(m[4])].join(' | '));
  const bek = tanim.map((a) => [a.name, a.description, a.kova, a.kimlik].join(' | '));
  if (JSON.stringify(satir) !== JSON.stringify(bek)) s.push(`/developers araç tablosu ≠ _mcp-araclar.json (${satir.length}/${bek.length})`);
  const yollar = Object.keys(openapi.paths || {});
  for (const a of tanim) if (!yollar.includes(a.yol)) s.push(`openapi: ${a.yol} (${a.name}) yok`);
  if (!yollar.includes('/api/mcp')) s.push('openapi: /api/mcp yok');
  for (const a of tanim) if (!dev.includes(`href="${a.yol}"`)) s.push(`/developers: ${a.yol} bağı yok`);
  return s;
}

test('2 · /developers araç tablosu ve openapi.json = api/_mcp-araclar.json', () => {
  assert.deepEqual(aracSorunlari(oku('developers/index.html'), JSON.parse(oku('openapi.json'))), []);
});

test('2 kırmızı · tanıma yeni araç eklenip sayfa güncellenmezse düşer', () => {
  const fazla = [...TANIM, { name: 'recla_yeni', description: 'x', yol: '/robots/yeni.json', kova: 'public-read', kimlik: 'none' }];
  const s = aracSorunlari(oku('developers/index.html'), JSON.parse(oku('openapi.json')), fazla);
  assert.ok(s.some((x) => /araç tablosu/.test(x)) && s.some((x) => /openapi: \/robots\/yeni\.json/.test(x)), s.join('\n'));
});

// --- 3 · llms.txt ---------------------------------------------------------------------------------------------------------------
const sitemapYollar = (xml) => new Set([...xml.matchAll(/<loc>https:\/\/recla\.app(\/[^<]*)?<\/loc>/g)].map((m) => m[1] || '/'));
export function llmsSorunlari(llms, xml, mcpVar) {
  const s = [], sm = sitemapYollar(xml);
  if (mcpVar) {
    if (!llms.includes('https://recla.app/api/mcp')) s.push('llms: MCP ucu anılmıyor');
    if (!llms.includes('https://recla.app/openapi.json')) s.push('llms: openapi.json anılmıyor');
    if (/MCP sunucusu (?:henüz )?yok|no MCP server/i.test(llms)) s.push('llms: "MCP sunucusu yok" iddiası canlıyla çelişiyor');
  }
  for (const m of llms.matchAll(/\]\(https:\/\/recla\.app(\/[^)\s#]*)?(?:#[^)\s]*)?\)/g)) {
    const y = m[1] || '/';
    if (!sm.has(y) && !var_(y.slice(1))) s.push(`llms: ${y} sitemap'te de depoda da yok`);
  }
  if (!sm.has('/developers')) s.push('sitemap: /developers yok');
  return s;
}

test('3 · llms.txt: MCP + openapi anılıyor, çelişen iddia 0, iç bağlar sitemap\'te', () => {
  assert.deepEqual(llmsSorunlari(oku('llms.txt'), oku('sitemap.xml'), var_('api/mcp.js')), []);
});

test('3 kırmızı · eski "MCP sunucusu yok" cümlesi ve ölü iç bağ düşer', () => {
  const l = oku('llms.txt'), x = oku('sitemap.xml');
  assert.ok(llmsSorunlari(l + '\nAçık API belgesi ve MCP sunucusu yok.\n', x, true).some((s) => /çelişiyor/.test(s)));
  assert.ok(llmsSorunlari(l + '\n- [x](https://recla.app/yok-boyle-sayfa): x\n', x, true).some((s) => /yok-boyle-sayfa/.test(s)));
  assert.ok(llmsSorunlari(l.replaceAll('https://recla.app/api/mcp', ''), x, true).some((s) => /MCP ucu/.test(s)));
});

// --- 4 · robots.txt -------------------------------------------------------------------------------------------------------------
// User-agent: * grubu; en uzun eşleşen kural kazanır, eşitlikte Allow (Google robots.txt kuralı); '$' son, '*' joker.
export function kapali(robots, yol) {
  const kurallar = [];
  let grup = false;
  for (const ham of robots.split('\n')) {
    const sat = ham.replace(/#.*/, '').trim();
    const m = sat.match(/^(user-agent|allow|disallow)\s*:\s*(.*)$/i);
    if (!m) continue;
    const k = m[1].toLowerCase();
    if (k === 'user-agent') { grup = m[2].trim() === '*'; continue; }
    if (grup && m[2].trim()) kurallar.push([k, m[2].trim()]);
  }
  let en = null;
  for (const [k, d] of kurallar) {
    const re = new RegExp('^' + d.replace(/[.+?^{}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\\\$$|\$$/, '$'));
    if (!re.test(yol)) continue;
    if (!en || d.length > en[1].length || (d.length === en[1].length && k === 'allow')) en = [k, d];
  }
  return !!en && en[0] === 'disallow';
}

test('4 · robots.txt: sitemap adreslerinin hiçbiri taramaya kapalı değil; Sitemap satırı doğru', () => {
  const r = oku('robots.txt');
  const kapananlar = [...sitemapYollar(oku('sitemap.xml'))].filter((y) => kapali(r, y));
  assert.deepEqual(kapananlar, []);
  assert.match(r, /^Sitemap: https:\/\/recla\.app\/sitemap\.xml$/m);
  assert.ok(!kapali(r, '/developers') && !kapali(r, '/llms.txt') && !kapali(r, '/openapi.json'));
});

test('4 kırmızı · ölçücü kapanan adresi yakalar ($ ve en uzun kural)', () => {
  const r = oku('robots.txt');
  assert.ok(kapali(r + '\nUser-agent: *\nDisallow: /developers\n', '/developers'));
  assert.ok(kapali(r, '/app') && !kapali(r, '/app-x') && kapali(r, '/api/mcp'));
  assert.ok(!kapali('User-agent: *\nDisallow: /a\nAllow: /a/b\n', '/a/b/c'));
});

// --- 5 · denetçi #188 EK (B1 · B2): WebAPI JSON-LD · teknik tablolar · llms WebMCP satırı · yayınlanmayan adres -------------------
// Vercel api/ altında '_' ile başlayan dosyayı yayınlamaz (canlı 19 Eki: /api/_mcp-araclar.json 404, /openapi.json 200).
const MCP = 'https://recla.app/api/mcp';
const ldDugum = (h) => [...h.matchAll(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)]
  .flatMap((m) => { const j = JSON.parse(m[1]); return j['@graph'] || [j]; });
export function webapiSorunlari(ad, h) {
  const s = [], d = ldDugum(h), w = d.filter((n) => n['@type'] === 'WebAPI');
  if (w.length !== 1) return [`${ad}: WebAPI düğümü ${w.length}`];
  const n = w[0], href = (bas(h).match(/<link rel="mcp-server" href="([^"]+)">/) || [])[1];
  if (n['@id'] !== 'https://recla.app/#mcp') s.push(`${ad}: WebAPI @id ${n['@id']}`);
  if (n.url !== MCP || n.url !== href) s.push(`${ad}: WebAPI url ${n.url} ≠ mcp-server ${href}`);
  if (n.documentation !== 'https://recla.app/developers') s.push(`${ad}: WebAPI documentation ${n.documentation}`);
  if (!n.name) s.push(`${ad}: WebAPI adı yok`);
  if (!d.some((x) => x['@id'] === n.provider?.['@id'] && x['@type'] === 'Organization')) s.push(`${ad}: WebAPI provider çözülmüyor`);
  if (!var_(new URL(n.url).pathname.slice(1) + '.js')) s.push(`${ad}: WebAPI url depoda uç değil`);
  return s;
}
const tabloSatir = (h, ad) => {
  const t = (h.match(new RegExp(`<table data-teknik="${ad}">([\\s\\S]*?)</table>`)) || [, ''])[1];
  return Object.fromEntries([...t.matchAll(/<tr><th scope="row">([^<]+)<\/th><td>([\s\S]*?)<\/td><\/tr>/g)].map((m) => [m[1], m[2]]));
};
const kodlar = (x) => [...x.matchAll(/<code class="m-kod">([^<]+)<\/code>/g)].map((m) => m[1]);
export function tabloSorunlari(dev, sayfalar = { '/': oku('index.html'), '/developers': dev }) {
  const s = [], api = tabloSatir(dev, 'api'), mcp = tabloSatir(dev, 'mcp'), wm = tabloSatir(dev, 'webmcp');
  const bek = { api: ['Taban adres', 'Yöntem', 'Kimlik'], mcp: ['Adres', 'Biçim', 'Vekil ettiği', 'Kimlik', 'Araç listesi'], webmcp: ['Nerede', 'Betik', 'Araçlar', 'Sayfalar'] };
  for (const [ad, t] of [['api', api], ['mcp', mcp], ['webmcp', wm]]) if (JSON.stringify(Object.keys(t)) !== JSON.stringify(bek[ad])) s.push(`tablo ${ad}: satırlar ${Object.keys(t).join('/') || 'yok'}`);
  if (kodlar(api['Taban adres'] || '')[0] !== 'https://recla.app') s.push('tablo api: taban adres');
  if (kodlar(mcp['Adres'] || '')[0] !== MCP) s.push('tablo mcp: adres ≠ mcp-server');
  const yontem = ['initialize', 'tools/list', 'tools/call', 'ping'];
  if (!yontem.every((y) => kodlar(mcp['Biçim'] || '').includes(y))) s.push('tablo mcp: JSON-RPC yöntemleri eksik');
  if (!/^yok$/.test((api['Kimlik'] || '').trim()) || !/^yok$/.test((mcp['Kimlik'] || '').trim())) s.push('tablo: kimlik "yok" değil');
  const betik = kodlar(wm['Betik'] || '')[0] || '';
  if (!betik.startsWith('/') || !var_(betik.slice(1))) s.push(`tablo webmcp: betik ${betik} depoda yok`);
  for (const y of kodlar(wm['Sayfalar'] || '')) {
    const h = sayfalar[y];
    if (!h || !h.includes(`<script src="${betik}"`) || !/name="webmcp" content="enabled"/.test(bas(h))) s.push(`tablo webmcp: ${y} betiği/meta'yı taşımıyor`);
  }
  if (!kodlar(wm['Sayfalar'] || '').length) s.push('tablo webmcp: sayfa yok');
  // B1: sayfadaki her kök yol (kod ya da bağ) yayınlanan bir dosya ya da bilinen uç; api/_* yayınlanmaz
  for (const y of new Set([...kodlar(dev), ...[...dev.matchAll(/href="(\/[^"#?]*)"/g)].map((m) => m[1])].map((x) => x.replace(/^(GET|POST) /, '')).filter((x) => x.startsWith('/'))))
    if (/^\/api\/_/.test(y)) s.push(`yayınlanmayan adres: ${y}`);
  return s;
}
export function llmsWebmcpSorunlari(llms, sayfalar = { 'https://recla.app/': oku('index.html'), 'https://recla.app/developers': oku('developers/index.html') }) {
  const s = [], sat = llms.split('\n').find((l) => l.startsWith('- MCP sunucusu: POST ' + MCP));
  if (!sat) return ['llms: MCP sunucusu satırı yok'];
  for (const p of ['JSON-RPC 2.0', 'salt okur', 'kimlik yok', 'tools/list', 'OpenAPI: https://recla.app/openapi.json', 'WebMCP:']) if (!sat.includes(p)) s.push(`llms: satırda "${p}" yok`);
  const wm = (sat.split('WebMCP:')[1] || '');
  const adlar = [...wm.matchAll(/https:\/\/recla\.app\/[^\s]*/g)].map((m) => m[0]);
  if (!adlar.length) s.push('llms: WebMCP sayfası yok');
  for (const a of adlar) { const h = sayfalar[a]; if (!h || !h.includes('<script src="/_js/webmcp.js"')) s.push(`llms: WebMCP sayfası ${a} betiği taşımıyor`); }
  if (/\/api\/_/.test(llms)) s.push('llms: yayınlanmayan adres');
  return s;
}

test('5 · WebAPI JSON-LD (ana sayfa + /developers): tek düğüm, url = mcp-server = depodaki uç, documentation, provider çözülür', () => {
  assert.deepEqual([...webapiSorunlari('index.html', oku('index.html')), ...webapiSorunlari('developers', oku('developers/index.html'))], []);
});

test('5 kırmızı · WebAPI url/documentation/provider bozulursa ya da düğüm silinirse düşer', () => {
  const h = oku('index.html');
  const ld = (f) => h.replace(/("@type":"WebAPI"[^}]*)/, f);
  assert.ok(webapiSorunlari('x', ld((m) => m.replace(MCP, 'https://recla.app/mcp'))).some((x) => /url/.test(x)));
  assert.ok(webapiSorunlari('x', ld((m) => m.replace('"documentation":"https://recla.app/developers"', '"documentation":"https://recla.app/dev"'))).some((x) => /documentation/.test(x)));
  assert.ok(webapiSorunlari('x', ld((m) => m.replace('"provider":{"@id":"https://recla.app/#kurum"', '"provider":{"@id":"https://recla.app/#yok"'))).some((x) => /provider/.test(x)));
  assert.ok(webapiSorunlari('x', h.replace('"@type":"WebAPI"', '"@type":"Thing"')).some((x) => /WebAPI düğümü 0/.test(x)));
  assert.ok(webapiSorunlari('x', h.replace('<link rel="mcp-server" href="https://recla.app/api/mcp">', '<link rel="mcp-server" href="https://recla.app/api/x">')).some((x) => /mcp-server/.test(x)));
});

test('5 · /developers teknik tabloları: satırlar, adres = mcp-server, yöntemler, kimlik, betik ve sayfalar tutarlı; yayınlanmayan adres 0', () => {
  assert.deepEqual(tabloSorunlari(oku('developers/index.html')), []);
});

test('5 kırmızı · teknik tablo bozulursa ya da api/_ adresi geri gelirse düşer', () => {
  const d = oku('developers/index.html');
  const k = (f) => tabloSorunlari(f(d));
  assert.ok(k((x) => x.replace('<code class="m-kod">https://recla.app/api/mcp</code>', '<code class="m-kod">https://recla.app/mcp</code>')).some((s) => /adres ≠/.test(s)));
  assert.ok(k((x) => x.replace('<code class="m-kod">ping</code>', '')).some((s) => /yöntemleri/.test(s)));
  assert.ok(k((x) => x.replace('<code class="m-kod">/_js/webmcp.js</code>', '<code class="m-kod">/_js/yok.js</code>')).some((s) => /betik/.test(s)));
  assert.ok(k((x) => x.replace(/<tr><th scope="row">Kimlik<\/th><td>yok<\/td><\/tr>/, '')).some((s) => /satırlar|kimlik/.test(s)));
  assert.ok(k((x) => x.replace('<a href="/openapi.json"><code class="m-kod">/openapi.json</code></a>', '<code class="m-kod">/api/_mcp-araclar.json</code>')).some((s) => /yayınlanmayan adres: \/api\/_mcp-araclar\.json/.test(s)));
  const ana = oku('index.html').replace('<script src="/_js/webmcp.js" defer></script>', '');
  assert.ok(tabloSorunlari(d, { '/': ana, '/developers': d }).some((s) => /\/ betiği/.test(s)));
});

test('5 · llms.txt MCP satırı: JSON-RPC · salt okur · kimlik · tools/list · OpenAPI · WebMCP sayfaları betiği taşıyor', () => {
  assert.deepEqual(llmsWebmcpSorunlari(oku('llms.txt')), []);
});

test('5 kırmızı · llms MCP satırı silinir, parçası düşer ya da WebMCP sayfası betiksizse düşer', () => {
  const l = oku('llms.txt');
  assert.deepEqual(llmsWebmcpSorunlari(l.replace(/^- MCP sunucusu:.*\n/m, '')), ['llms: MCP sunucusu satırı yok']);
  assert.ok(llmsWebmcpSorunlari(l.replace('salt okur · ', '')).some((x) => /salt okur/.test(x)));
  assert.ok(llmsWebmcpSorunlari(l.replace(' · WebMCP: https://recla.app/ ve https://recla.app/developers sayfalarında tarayıcı aracı olarak kayıtlı', '')).some((x) => /WebMCP/.test(x)));
  assert.ok(llmsWebmcpSorunlari(l, { 'https://recla.app/': '', 'https://recla.app/developers': oku('developers/index.html') }).some((x) => /recla\.app\/ betiği/.test(x)));
});
