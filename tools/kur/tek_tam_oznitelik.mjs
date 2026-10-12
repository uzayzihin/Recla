// TEK TAM · öznitelik yutma kapısı: her basılı sayfayı tarayıcının kendi ayrıştırıcısıyla (DOMParser) okur; bir öznitelik değerinin içinde
// tag görünüyorsa (kapanmayan tırnak sonraki head/body içeriğini yutmuş) basar. 4 Eki: /app apple-touch-icon data-URI kesikti → rc-canli,
// sw kaydı, serit.js yutuldu, /app zemini PPB dışına düştü; /robots/hareket aria-label içinde span. node tools/kur/tek_tam_oznitelik.mjs <kök>
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { execSync } from 'node:child_process';
const require = createRequire('/Users/thereader/.robot/node_modules/');
const { chromium } = require('playwright');
const kok = process.argv[2];
const dosyalar = execSync('git ls-files "*.html"', { cwd: kok, encoding: 'utf8' }).split('\n').filter(Boolean);
const br = await chromium.launch(); const p = await (await br.newContext()).newPage(); await p.goto('about:blank');
let kotu = 0;
for (const f of dosyalar) {
  const html = readFileSync(kok + '/' + f, 'utf8');
  const r = await p.evaluate((h) => { const d = new DOMParser().parseFromString(h, 'text/html'); const out = []; for (const e of d.querySelectorAll('*')) for (const a of e.attributes) if (/<(script|meta|link|style|div|section|p|span|h[1-6])[\s>]/i.test(a.value) && !/^data-(tr|en)$/.test(a.name) ) out.push(e.tagName + '[' + a.name + '] ' + a.value.slice(0, 80).replace(/\s+/g, ' ')); return out; }, html);
  if (r.length) { kotu++; console.log(f, r.length, r.slice(0, 2)); }
}
console.log('dosya', dosyalar.length, '· yutan öznitelikli dosya', kotu);
await br.close();
