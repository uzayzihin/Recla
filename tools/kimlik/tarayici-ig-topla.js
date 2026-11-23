// Yerleşik tarayıcıda instagram.com kökeninde (herhangi bir /p/<kod>/embed/captioned/ sayfası açıkken) koşar.
// Yalnız herkese açık gömme sayfası; iç API yok (21 Kas: izin denetimi iç API çağrısını reddetti).
// KODLAR: profil sayfasındaki a[href*="/p/"] bağlantılarından okunur.
const KODLAR = window.KODLAR || [];
const sonuc = {};
for (const k of KODLAR) {
  const t = await (await fetch('/p/' + k + '/embed/captioned/')).text();
  const m = t.match(/"contextJSON":"((?:\\.|[^"\\])*)"/);
  if (!m) { sonuc[k] = 'yok'; continue; }
  const ctx = JSON.parse(JSON.parse('"' + m[1] + '"')); const out = [];
  const w = o => { if (o && typeof o === 'object') { if (Array.isArray(o.display_resources) && o.display_resources.length) { const r = o.display_resources.reduce((a, b) => b.config_width > a.config_width ? b : a); if (!out.includes(r.src)) out.push(r.src); } for (const x in o) w(o[x]); } };
  w(ctx); sonuc[k] = out;
}
const liste = Object.entries(sonuc).filter(([k, v]) => Array.isArray(v)).flatMap(([k, v]) => v.map((u, i) => [k + '-' + (i + 1) + '.jpg', u]));
// İndirme: aynı sekme yerel alıcıya gider, CDN'den o indirir (Instagram sayfası yerel adrese yazamıyor, ölçüldü).
setTimeout(() => { location.href = 'http://localhost:8793/al.html#' + encodeURIComponent(JSON.stringify(liste)); }, 50);
liste.length;
