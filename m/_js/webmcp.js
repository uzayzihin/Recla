/* WebMCP · tarayıcı tarafı (D2-08 PROTOTİP). Ders 01M2JG0G kareler-ocr.jsonl:1991 "Expose it via WebMCP
   registerTool() in the browser, dual-bound and instant - an agent on the page sees the full tool list the
   moment it loads" · :1348 "The tool lives in document.modelContext".
   İKİ ATLAMA (:9443): bu betik anahtar/bearer TAŞIMAZ; araç listesini ve her çağrıyı yalnız aynı origin
   /api/mcp'ye sorar, sunucu var olan API'yi çağırır. modelContext yoksa hiçbir şey yapmaz (sessiz). */
(function () {
  "use strict";
  var mc = (typeof navigator !== "undefined" && navigator.modelContext) || (typeof document !== "undefined" && document.modelContext);
  if (!mc || typeof mc.registerTool !== "function") return;
  var UC = "/api/mcp", n = 0;
  function rpc(method, params) {
    n += 1;
    return fetch(UC, { method: "POST", credentials: "same-origin", headers: { "content-type": "application/json" },
      body: JSON.stringify({ jsonrpc: "2.0", id: n, method: method, params: params || {} }) })
      .then(function (r) { return r.json(); });
  }
  rpc("tools/list").then(function (y) {
    var l = (y && y.result && y.result.tools) || [];
    l.forEach(function (t) {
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
  }).catch(function () {});
})();
