// /zincir "Yeni hâli" görsellerini yeniden çeker · onarım 1 (denetçi: görselde gizlilik kırığı)
// Kaynak sayfalara dokunmaz: gizleme yalnız çekim anında, tarayıcıdaki kopyaya uygulanır.
// Gizlenen: iç kod «(K1)…» · okuma saati «(2 Eki 03:59 okuması)» · alıntı altındaki söz tarihi · kurucunun tam adı (████) · «Yıllar» biyografi bölümü.
// node test/kanit/zincir-onizleme/cek.mjs  → zincir/gorsel/prototip-{pcssoft,cryptohighway,uzayzihin}-{375,1280}.* + cek.json
import { createRequire } from "module";
import fs from "fs"; import path from "path"; import { fileURLToPath } from "url";
const require = createRequire("/Users/thereader/.robot/node_modules/");
const { chromium } = require("playwright");
const H = path.dirname(fileURLToPath(import.meta.url));
const KOK = path.resolve(H, "../../..");
const CIKTI = "/Users/thereader/Documents/$/Robotlar/site/cikti";
const SITE = [
  ["pcssoft", { 375: "jpg", 1280: "png" }],
  ["cryptohighway", { 375: "jpg", 1280: "png" }],
  ["uzayzihin", { 375: "png", 1280: "png" }],
];

function gizle() {
  const AY = "Ocak|Şubat|Mart|Nisan|Mayıs|Haziran|Temmuz|Ağustos|Eylül|Ekim|Kasım|Aralık";
  const kurallar = [
    [/\s*\(K\d{1,4}\)/g, ""],                                          // iç kod
    [/\s*\(\d{1,2} [A-Za-zÇĞİÖŞÜçğıöşü]+ \d{1,2}:\d{2} okuması\)/g, ""], // okuma saati
    [/Yusuf İslam Aydın(?:['’][a-zçğıöşü]+)?/g, "████"],              // kurucunun tam adı
  ];
  const sayac = { metin: 0, cite_tarih: 0, gizli_bolum: 0 };
  const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  const dugumler = []; while (w.nextNode()) dugumler.push(w.currentNode);
  for (const d of dugumler) {
    let s = d.nodeValue, y = s;
    for (const [p, r] of kurallar) y = y.replace(p, r);
    if (y !== s) { d.nodeValue = y; sayac.metin++; }
  }
  // alıntı altındaki söz tarihi (yalnız <cite> içinde; kaynak/güncelleme tarihleri kalır)
  for (const c of document.querySelectorAll("cite")) {
    const y = c.textContent.replace(new RegExp(`\\s*[·•]\\s*\\d{1,2} (?:${AY}) 20\\d\\d`, "g"), "");
    if (y !== c.textContent) { c.textContent = y; sayac.cite_tarih++; }
  }
  // biyografi: «Yıllar» bölümü (okul, iş geçmişi, yıllar)
  for (const b of document.querySelectorAll("section#yol")) { b.style.display = "none"; sayac.gizli_bolum++; }
  document.title = document.title.replace(/Yusuf İslam Aydın/g, "████");
  return sayac;
}

const kayit = { saat: new Date().toISOString(), kaynak: {}, gorsel: {} };
const browser = await chromium.launch();
try {
  for (const [ad, bicim] of SITE) {
    const dosya = path.join(CIKTI, `20261002-c3v2-${ad}`, ad, "index.html");
    kayit.kaynak[ad] = { yol: `cikti/20261002-c3v2-${ad}/${ad}/index.html`, bayt: fs.statSync(dosya).size };
    for (const w of [375, 1280]) {
      const ctx = await browser.newContext({ viewport: { width: w, height: 900 }, deviceScaleFactor: 1, colorScheme: "light" });
      const page = await ctx.newPage();
      const dis = [];
      await page.route("**/*", r => { const u = r.request().url(); if (u.startsWith("file:")) return r.continue(); dis.push(u); return r.abort(); });
      await page.goto("file://" + dosya, { waitUntil: "load" });
      await page.waitForTimeout(600);
      const sayac = await page.evaluate(gizle);
      await page.waitForTimeout(200);
      const cikti = path.join(KOK, "zincir/gorsel", `prototip-${ad}-${w}.${bicim[w]}`);
      const sec = { path: cikti, fullPage: true, animations: "disabled" };
      if (bicim[w] === "jpg") { sec.type = "jpeg"; sec.quality = 82; }
      await page.screenshot(sec);
      const boy = await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.scrollHeight]);
      kayit.gorsel[path.basename(cikti)] = { boy, gizleme: sayac, engellenen_dis_istek: dis.length };
      console.log(path.basename(cikti), boy.join("×"), JSON.stringify(sayac), "dış", dis.length);
      await ctx.close();
    }
  }
} finally { await browser.close(); }
fs.writeFileSync(path.join(H, "cek.json"), JSON.stringify(kayit, null, 1));
