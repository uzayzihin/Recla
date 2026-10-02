// F10 · F12 · F13 · F14 kapısı (şef fark listesi 2 Eki · A): /app'in bütün ekranları (serit haritası A·B·C) × 375 + 1280, çerçevesiz açılış.
//   F10 sahte sayı 0: Bugün kartında taslak yokken "0/2" · "2 onay kaldı" · "Gelen cevapları oku 0/2" yok, yerine boş alan + tek satır neden;
//       sabit "08:30" yok (sabah özeti saati açılış saati); dosyada "seri 4 gün" 0.
//   F12 iç unvan görünen metinde 0 (Lider robot · şef · savaş lordu · First Systemized · orkestra şefi · MONEY IN ATTACK · conductor · warlord).
//   F13 senaryo seçici görünen 0 (Senaryo · "Prototip: akış" · #rc-senaryo) + iki yol gerçek: Daha › Çıkış → e-posta ile yeni hesap → karşılama
//       kendiliğinden (işi yok) · Google ile devam → işi olan hesap (CryptoHighway).
//   F14 görünen metinde "ders" sözcüğü 0.
import { chromium, sunucu, K } from './srv.mjs';
import { readFileSync } from 'node:fs';
const dosya = readFileSync(K + '/app/index.html', 'utf8');
const ser = readFileSync(K + '/prototip/serit.js', 'utf8');
const ekran = [...new Set(['', ...[...ser.matchAll(/\["[^"]+","([abc](?:-[a-z0-9]+)*)"\]/g)].map(m => m[1])])];
const L = 'a-zçğıöşüâîû';
const DESEN = {
  F12: new RegExp(`lider robot|(^|[^${L}])şef(ler|in|e|i)?([^${L}]|$)|savaş lordu|first systemized|orkestra şefi|money in attack|conductor|warlord`, 'i'),
  F13: /senaryo|prototip: akış/i,
  F14: new RegExp(`(^|[^${L}])ders`, 'i'),
};
const { srv, U } = await sunucu(); const b = await chromium.launch(); const bul = { F10: [], F12: [], F13: [], F14: [] };
if (/seri 4 gün/.test(dosya)) bul.F10.push('dosyada "seri 4 gün"');
if (/\["Tip prototipi robotu", "Ana sayfa · \/app", "calisiyor"\]/.test(dosya)) bul.F10.push('sistem robotu kayıtsız "calisiyor"');
for (const w of [375, 1280]) {
  const p = await b.newPage({ viewport: { width: w, height: 812 } });
  for (const e of ekran) {
    await p.goto('about:blank'); await p.goto(U + '/app' + (e ? '#' + e : '')); await p.waitForTimeout(1300);
    const r = await p.evaluate(() => { const t = [document.body.innerText];
      for (const x of document.querySelectorAll('[placeholder],[aria-label],[title],[alt]')) t.push(x.getAttribute('placeholder') || '', x.getAttribute('aria-label') || '', x.getAttribute('title') || '', x.getAttribute('alt') || '');
      const sen = document.getElementById('rc-senaryo'); const g = sen && sen.getBoundingClientRect().width > 0;
      const bk = document.querySelector('.bugun'); const bkt = bk && bk.getBoundingClientRect().width > 0 ? bk.innerText : null;
      return { s: t.join('\n'), sen: g, bkt, saat: new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' }) }; });
    const yer = `${w} #${e || '(açılış)'}`;
    // kullanıcının ve dersin birebir alıntısı ("…" · “…” · «…») hariç (fark listesi F5: alıntı hariç)
    const ali = r.s.replace(/"[^"\n]*"|“[^”\n]*”|«[^»\n]*»/g, '""');
    for (const [f, d] of Object.entries(DESEN)) { const m = ali.split('\n').filter(x => d.test(x)); if (m.length) bul[f].push(`${yer}: ${m.slice(0, 2).map(x => x.trim().slice(0, 70)).join(' | ')}`); }
    if (r.sen) bul.F13.push(`${yer}: #rc-senaryo görünür`);
    if (e === 'a-robotlar') { const don = await p.evaluate(() => [...document.querySelectorAll('.grup')].filter(g => /sistem robotlar/i.test(g.innerText)).map(g => g.querySelectorAll('.donen, [data-durum="calisiyor"], .ik-calisiyor, svg.don').length).reduce((a, b) => a + b, 0));
      const st = r.s.match(/Dönen simge: çalışıyor/); if (st) bul.F10.push(`${yer}: dipnot "Dönen simge: çalışıyor" (sistem robotları canlı akışsız)`); }
    if (/08:30/.test(r.s) && r.saat !== '08:30') bul.F10.push(`${yer}: sabit 08:30`);
    if (r.bkt) { const hm = r.bkt.match(/(\d+)\s*\/\s*(\d+)\s*onay/), bm = r.s.match(/bekleyen taslaklar\s*(\d+)/i);
      if (hm && bm && +hm[2] > +hm[1] + +bm[1]) bul.F10.push(`${yer}: Bugün hedefi ${hm[2]} > onaylanan ${hm[1]} + bekleyen ${bm[1]}`);
      if (hm && !bm) bul.F10.push(`${yer}: bekleyen taslak sayısı okunamadı (kör)`); }
    if (r.bkt && /Gelen cevapları oku\s*0\/2/.test(r.bkt.replace(/\n/g, ' '))) bul.F10.push(`${yer}: "Gelen cevapları oku 0/2"`);
  }
  await p.close();
}
// F13 akış: çerçevesiz /app → Daha › Çıkış → giriş: (1) Google → işi olan hesap (2) e-posta → yeni hesap, işi yok → karşılama kendiliğinden
const akis = {};
for (const yol of ['google', 'eposta']) {
  const p = await b.newPage({ viewport: { width: 375, height: 812 } }); await p.goto(U + '/app'); await p.waitForTimeout(1800);
  try {
    await p.locator('button[aria-label="Menüyü aç"]:visible').first().click({ timeout: 3000 }); await p.waitForTimeout(700);
    await p.locator('[aria-label*="ayarlar ve daha"]:visible').first().click({ timeout: 3000 }); await p.waitForTimeout(900);
    await p.locator('button.satir:visible', { hasText: 'Ayarlar' }).last().click({ timeout: 3000 }); await p.waitForTimeout(900);
    await p.locator('button:visible', { hasText: 'Çıkış yap' }).last().click({ timeout: 4000 }); await p.waitForTimeout(900);
    if (yol === 'google') await p.locator('button', { hasText: 'Google ile devam et' }).click();
    else { await p.locator('button', { hasText: 'E-posta ile devam et' }).click(); await p.fill('#giris-eposta', 'yeni@ornek.test'); await p.locator('button', { hasText: 'Giriş bağlantısı gönder' }).click(); await p.locator('button', { hasText: 'Bağlantıya tıkladım, devam' }).click(); }
    await p.waitForTimeout(1800);
    akis[yol] = await p.evaluate(() => ({ hash: location.hash, kz: !![...document.querySelectorAll('.kz')].find(x => x.getBoundingClientRect().width > 0 && !/Giriş/.test(x.getAttribute('aria-label') || '')), giris: !!document.querySelector('[aria-label="Giriş"]'), metin: document.body.innerText.replace(/\s+/g, ' ').slice(0, 160) }));
  } catch (e) { akis[yol] = { hata: String(e).slice(0, 160) }; }
  await p.close();
}
await b.close(); srv.close();
if (!akis.google || akis.google.hata || akis.google.kz || !/CryptoHighway/.test(akis.google.metin)) bul.F13.push('Google ile devam → işi olan hesap değil: ' + JSON.stringify(akis.google));
if (!akis.eposta || akis.eposta.hata || !akis.eposta.kz || akis.eposta.giris || akis.eposta.hash) bul.F13.push('e-posta yeni hesap → karşılama kendiliğinden değil: ' + JSON.stringify(akis.eposta));
console.log(`ekran ${ekran.length} × 2`); console.log('akış', JSON.stringify(akis).slice(0, 400));
let kotu = 0; for (const [f, x] of Object.entries(bul)) { kotu += x.length; console.log(x.length ? '✗' : '✓', f, x.length, x.slice(0, 5).join(' ;; ')); }
console.log(kotu ? `kötü ${kotu}` : 'F10 F12 F13 F14 ✓'); process.exit(kotu ? 1 : 0);
