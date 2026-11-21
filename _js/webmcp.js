// WebMCP: ziyaretçinin tarayıcısındaki ajana Recla araçlarını kaydeder (navigator.modelContext yoksa hiçbir şey yapmaz).
// Kayıt EŞZAMANLI ve ERKEN: <head> içinde engelleyen betik; DOMContentLoaded ya da fetch beklenmez.
// Araç listesi api/mcp.js aracListesi() ile birebir aynı (test/focus-webmcp.test.mjs); çağrı yine POST /api/mcp tools/call.
(function () {
  "use strict";
  var mc = (typeof navigator !== "undefined" && navigator.modelContext) || (typeof document !== "undefined" && document.modelContext);
  if (!mc || typeof mc.registerTool !== "function") return;
  var UC = "/api/mcp", n = 0;
  var ARACLAR = [{"name":"recla_robot_canli","description":"Read today's live counters of Recla's probots (runs, checks, rejections). Read-only, public, no personal data.","inputSchema":{"type":"object","properties":{},"additionalProperties":false},"annotations":{"readOnlyHint":true,"openWorldHint":false}},{"name":"recla_robot_hareket","description":"Read the latest public probot movement records (what ran, which probot, result). Read-only, public, no personal data.","inputSchema":{"type":"object","properties":{},"additionalProperties":false},"annotations":{"readOnlyHint":true,"openWorldHint":false}},{"name":"recla_robot_sayac","description":"Read cumulative call counts by role (chief, human, probot). Read-only, public, no personal data.","inputSchema":{"type":"object","properties":{},"additionalProperties":false},"annotations":{"readOnlyHint":true,"openWorldHint":false}}];
  function rpc(method, params) {
    n += 1;
    return fetch(UC, { method: "POST", credentials: "same-origin", headers: { "content-type": "application/json" },
      body: JSON.stringify({ jsonrpc: "2.0", id: n, method: method, params: params || {} }) })
      .then(function (r) { return r.json(); });
  }
  ARACLAR.forEach(function (t) {
    try {
      mc.registerTool({ name: t.name, description: t.description, inputSchema: t.inputSchema, annotations: t.annotations,
        execute: function (girdi) {
          return rpc("tools/call", { name: t.name, arguments: girdi || {} }).then(function (c) {
            if (c && c.error) throw new Error(c.error.message);
            return c.result;
          });
        } });
    } catch (e) { /* aynı ad iki kez kaydedilirse tarayıcı reddeder; sayfa bozulmaz */ }
  });
})();
