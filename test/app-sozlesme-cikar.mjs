// /app veri sözleşmesi çıkarıcı: app/index.html'in dış dünyaya dokunduğu her uç.
// Arayüz baştan yazılabilir; bu listedeki uçlar BOZULMAZ (28 Eyl /app v2 fişi).
// Kilit: test/kilit/app-sozlesme.json (main d1dcafe'den basıldı). Yenilemek için:
//   node test/app-sozlesme-cikar.mjs --kilit
import { readFileSync, writeFileSync } from 'node:fs';

const KALIPLAR = {
  // Supabase tabloları: .from('x') ama storage.from('x') hariç
  tablo: /(?<!storage)\.from\(\s*['"]([a-z_]+)['"]\s*\)/g,
  rpc: /\.rpc\(\s*['"]([a-z_]+)['"]/g,
  depo: /storage\.from\(\s*['"]([a-z_-]+)['"]/g,
  proxy: /functions\/v1\/claude-proxy\/([a-z][a-z/_-]*)/g,
  proxyApi: /reclaApi\(\s*['"`](\/[a-z/_-]+)/g,
  webhook: /\/webhook\/([a-z_-]+)/g,
  auth: /auth\.([a-zA-Z]+)\(/g,
  kanal: /\.channel\(\s*['"`]([a-z-]+)/g,
};

export function sozlesme(metin) {
  const out = {};
  for (const [ad, re] of Object.entries(KALIPLAR)) {
    const set = new Set();
    for (const m of metin.matchAll(re)) set.add(m[1]);
    out[ad] = [...set].sort();
  }
  return out;
}

if (process.argv.includes('--kilit')) {
  const metin = readFileSync(new URL('../app/index.html', import.meta.url), 'utf8');
  writeFileSync(new URL('./kilit/app-sozlesme.json', import.meta.url),
    JSON.stringify(sozlesme(metin), null, 2) + '\n');
  console.log('kilit yazıldı');
}
