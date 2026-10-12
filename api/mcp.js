'use strict';
// =============================================================================
// /api/mcp — Recla'nın MCP sunucusu (Vercel serverless, AYNI ORIGIN). PROTOTİP (D2-08, dal
// prototip/d2-08-webmcp; canlıda YOK, "birleştir #N" ister).
// Ders AA 01M2JG0G "Web & Server MCPs Part II":
//   kareler-ocr.jsonl:1991 "Build the API → Package as an MCP Server (One handler each - the server
//     proxies what already exists, no duplicated logic) → Expose it via WebMCP (registerTool())"
//   kareler-ocr.jsonl:9443 "If the underlying endpoint expects a bearer token, do not try to get the
//     browser to send it. Use the two-hop model instead" → tarayıcı yalnız bu uçla konuşur (1. atlama),
//     bu uç var olan API'yi çağırır (2. atlama); anahtar/bearer gerekirse YALNIZ burada, env'de durur.
//   kareler-ocr.jsonl:4999 "Reproduce outside the agent - curl the MCP server's tool endpoint directly"
// Bugün araçların hepsi SALT OKUR ve herkese açık uçları vekil eder (yazma aracı 0: veri tabanına yazma
// dış yazma kapısıdır). Araç listesi tek kaynaktan: api/_mcp-araclar.json.
// Protokol: JSON-RPC 2.0, HTTP POST, JSON yanıt (initialize · tools/list · tools/call · ping).
// Ortam: RECLA_API_TABAN (opsiyonel) yoksa https://recla.app (var olan açık API'nin kökü).
// =============================================================================
const TANIM = require('./_mcp-araclar.json');
const TABAN = (process.env.RECLA_API_TABAN || 'https://recla.app').replace(/\/+$/, '');
const SURUM = '2025-06-18';
const ARACLAR = new Map(TANIM.araclar.map((a) => [a.name, a]));

function aracListesi() {
  return TANIM.araclar.map((a) => ({
    name: a.name,
    description: a.description,
    inputSchema: { type: 'object', properties: {}, additionalProperties: false },
    annotations: { readOnlyHint: true, openWorldHint: false },
  }));
}

// Uç başına TEK handler: var olanı vekil eder, mantık kopyalanmaz.
async function aracCagir(ad, fetchFn) {
  const a = ARACLAR.get(ad);
  if (!a) return { hata: { code: -32602, message: 'unknown tool: ' + String(ad).slice(0, 60) } };
  const r = await fetchFn(TABAN + a.yol, { headers: { accept: 'application/json' } });
  if (!r.ok) return { sonuc: { isError: true, content: [{ type: 'text', text: 'upstream ' + r.status }] } };
  const metin = await r.text();
  return { sonuc: { content: [{ type: 'text', text: metin }] } };
}

async function isle(govde, fetchFn) {
  const id = govde && Object.prototype.hasOwnProperty.call(govde, 'id') ? govde.id : null;
  const yan = (x) => Object.assign({ jsonrpc: '2.0', id }, x);
  if (!govde || govde.jsonrpc !== '2.0' || typeof govde.method !== 'string') return yan({ error: { code: -32600, message: 'invalid request' } });
  if (id === null && govde.method.startsWith('notifications/')) return null; // bildirime yanıt yok
  switch (govde.method) {
    case 'initialize':
      return yan({ result: { protocolVersion: SURUM, capabilities: { tools: { listChanged: false } }, serverInfo: { name: 'recla', version: '0.1.0-prototip' } } });
    case 'ping':
      return yan({ result: {} });
    case 'tools/list':
      return yan({ result: { tools: aracListesi() } });
    case 'tools/call': {
      const p = govde.params || {};
      const c = await aracCagir(p.name, fetchFn);
      return c.hata ? yan({ error: c.hata }) : yan({ result: c.sonuc });
    }
    default:
      return yan({ error: { code: -32601, message: 'method not found' } });
  }
}

module.exports = async function handler(req, res) {
  res.setHeader('cache-control', 'no-store');
  if (req.method !== 'POST') { res.setHeader('allow', 'POST'); res.statusCode = 405; return res.end(JSON.stringify({ error: 'method' })); }
  let govde = req.body;
  if (typeof govde === 'string') { try { govde = JSON.parse(govde); } catch (e) { govde = null; } }
  try {
    const y = await isle(govde, fetch);
    if (y === null) { res.statusCode = 202; return res.end(); }
    res.setHeader('content-type', 'application/json; charset=utf-8');
    res.statusCode = 200; return res.end(JSON.stringify(y));
  } catch (e) {
    console.error('mcp', e && e.message);
    res.statusCode = 502; res.setHeader('content-type', 'application/json; charset=utf-8');
    return res.end(JSON.stringify({ jsonrpc: '2.0', id: null, error: { code: -32603, message: 'upstream unreachable' } }));
  }
};
module.exports.isle = isle;
module.exports.aracListesi = aracListesi;
