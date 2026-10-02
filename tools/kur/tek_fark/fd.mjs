// Dokunma sonrası kapı (onarım turu 1 · denetçi B8 B12 B13 B14: kapılar yalnız adres ekranlarını açıyordu). /app 375 + 1280:
//   Robot listesindeki HER robota dokunulur (3 satış robotu + sistem robotları): kart metni · Adımlar'daki HER adıma dokununca açılan sohbet
//   (balon + başlık) · Kurallar sekmesi (canlı veritabanı kopyası; görüntüde kelime eşlemesi) · seçili robot satırı (çekmece).
//   Desen (görünen metin + aria/title/placeholder, Türkçe büyük/küçük ve aksansız): müşteri · lider robot · şef · savaş lordu · #FF0033 · #E0002E ·
//   senaryo seçici · görünen "ders" sözcüğü (koşul fiili "derse" hariç). Kullanıcının birebir alıntıları ("…" · “…” · «…») hariç. Kırmızı örnek: TEK_KOK=<13352b9a> durmalı.
import { chromium, sunucu } from './srv.mjs';
const L = 'a-zçğıöşüâîû';
const katla = t => t.replace(/İ/g, 'i').replace(/I/g, 'ı').toLocaleLowerCase('tr');
// onarım 2: kesik kök "müşt" (C3) ve Kurallar kaynak satırında yanlış eşleme etiketi "(… → alıcı)" (C2) de bulgu
const DESEN = [['müşteri', /m[üu][şs]t(?:er[iı]|(?![a-zçğıöşü]))/], ['yanlış eşleme etiketi', /görüntüde eşlendi|→ alıcı\)/], ['lider robot', /lider robot/], ['şef', new RegExp(`(^|[^${L}])şef(ler|in|e|i)?([^${L}]|$)`)], ['savaş lordu', /savaş lordu|first systemized|orkestra şefi/],
  ['#FF0033', /#ff0033|#e0002e/], ['senaryo seçici', /senaryo ?(\(?a ?· ?b|a\/b|seç)|prototip: akış/], ['ders', new RegExp(`(^|[^${L}])ders(ler|leri|i|in|te|ten)?([^${L}]|$)`)]];
// "derse" (koşul fiili: "ne derse desin", "'evet' derse") ve kural metnindeki genel "senaryo" sözcüğü ders/F13 anlamı taşımaz (denetçi F14 notu)
const { srv, U } = await sunucu(); const b = await chromium.launch(); const bul = []; let olcum = 0;
const metin = p => p.evaluate(() => { const t = [document.body.innerText];
  for (const x of document.querySelectorAll('[placeholder],[aria-label],[title]')) t.push(x.getAttribute('placeholder') || '', x.getAttribute('aria-label') || '', x.getAttribute('title') || '');
  return t.join('\n'); });
const tara = async (p, yer) => { olcum++; const s = katla((await metin(p)).replace(/"[^"\n]*"|“[^”\n]*”|«[^»\n]*»/g, '""'));
  for (const [ad, d] of DESEN) { const m = s.split('\n').filter(x => d.test(x)); if (m.length) bul.push(`${yer}: ${ad} → ${m[0].trim().slice(0, 90)}`); } };
const robotAc = async (p, ad) => { await p.goto('about:blank'); await p.goto(U + '/app#a-robotlar'); await p.waitForTimeout(1300);
  await p.locator('.itilen:not(.cikiyor) button.satir', { hasText: ad }).first().click({ timeout: 5000 }); await p.waitForTimeout(1100); };
for (const w of [375, 1280]) {
  const p = await b.newPage({ viewport: { width: w, height: 812 } });
  await p.goto(U + '/app#a-robotlar'); await p.waitForTimeout(1300);
  const robotlar = await p.evaluate(() => [...document.querySelectorAll('.itilen:not(.cikiyor) button.satir')].map(x => (x.querySelector('.orta > span') || x).innerText.split('\n')[0].trim()));
  if (robotlar.length < 6) bul.push(`${w}: robot listesi kör (${robotlar.length})`);
  for (const r of robotlar) {
    await robotAc(p, r); await tara(p, `${w} ${r} · kart`);
    const adimSay = await p.locator('button.adim:visible').count();
    if (await p.locator('button:visible', { hasText: /^Kurallar$/ }).count()) {
      await p.locator('button:visible', { hasText: /^Kurallar$/ }).first().click(); await p.waitForTimeout(900);
      const kr = await p.evaluate(() => (document.querySelector('.kr') || {}).innerText || '');
      if (!kr) bul.push(`${w} ${r} · Kurallar kör (liste yok)`); await tara(p, `${w} ${r} · Kurallar`);
      // C1 (onarım 2): anlam seçimi — şefin ve denetçinin örnek cümleleri görüntüde ad tablosunun kelimesiyle (tools/kur/f5_kurallar.json)
      const BEKLE = { 'AI Automation': ['hizmet sağlayıcısı Recla/Yusuf\'tur, iş ortağı değil', 'İlk iş ortağı hedefi', 'İş ortağının kendi alıcıları'],
        'Strategic Marketing': ['Aynı iş ortağına', 'deneyim için iş ortağı lazım, iş ortağı için deneyim', 'Varsa az sayıdaki alıcıyı kullan'] }[r] || [];
      for (const x of BEKLE) if (!kr.includes(x)) bul.push(`${w} ${r} · Kurallar: anlam eşlemesi yok "${x}"`);
    }
    for (let i = 0; i < adimSay; i++) {
      await robotAc(p, r); const a = p.locator('button.adim:visible').nth(i); const ad = (await a.innerText()).split('\n')[0];
      await a.click(); await p.waitForTimeout(1400); await tara(p, `${w} ${r} · adım ${ad}`);
    }
  }
}
await b.close(); srv.close();
for (const x of bul.slice(0, 20)) console.log('✗', x);
console.log(`dokunma sonrası ${olcum} ekran · bulgu ${bul.length}`); process.exit(bul.length ? 1 : 0);
