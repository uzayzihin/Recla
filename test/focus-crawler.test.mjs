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
