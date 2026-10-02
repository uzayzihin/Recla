// /app Claude iPhone ölçüleri kapısı (375 · açık + koyu). Tarayıcıda hesaplanmış değer ölçülür:
//   K1 kart köşesi 22 px: görünen .liste · .baslangic · .bugun · .e-rapor (ana · Sistemler · Robot · İşler · Onay · Aktif İşler · Daha · Ayarlar · İşletmeler)
//   K2 açık anahtar zemini #34C759 (iki temada) · K3 kod çipi: yazı mürekkep rengi (#0B0B0B / #F0EFEC), zemin #EDEDEC / #262626
//   K4 çekmece zemini #F3F3F0 / #111111 · K5 yazma kutusu 28 px köşe + gölge
//   K6 İşletmeler: iç tasarım notu 0 · kesik liste 0 (scrollHeight > clientHeight) · kart dışına taşan satır 0
//   K7 alt ekranlar (Sistemler · Robot · İşler · Onay · Aktif İşler · Daha · Ayarlar): en üstteki sayfada ortada 17 px başlık görünür, çubuk bulanık,
//      sola dayalı büyük başlık (h1.buyuk) 0, iş bandı (.is-bant) 0
// Kırmızı örnek: TEK_KOK=<7cd1a186 ağacı> node tools/kur/tek_fark/fi.mjs --kirmizi → yedi ölçütün yedisi de tutmamalı (kapı kör değil).
import { chromium, sunucu } from './srv.mjs';
const { srv, U } = await sunucu(); const b = await chromium.launch();
const bulgu = { K1: [], K2: [], K3: [], K4: [], K5: [], K6: [], K7: [] }; const sayac = { K1: 0, K2: 0, K3: 0, K4: 0, K5: 0, K6: 0, K7: 0 };
const BEK = { light: { ink: 'rgb(11, 11, 11)', kod: 'rgb(237, 237, 236)', cek: 'rgb(243, 243, 240)' }, dark: { ink: 'rgb(240, 239, 236)', kod: 'rgb(38, 38, 38)', cek: 'rgb(17, 17, 17)' } };
const EKR = ['a', 'a-sistemler', 'a-robotlar', 'a-isler', 'a-onay', 'a-aktifisler', 'a-daha', 'a-ayarlar', 'a-isletmeler', 'a-menu', 'b-fikir'];
for (const tema of ['light', 'dark']) {
  const c = await b.newContext({ viewport: { width: 375, height: 812 }, colorScheme: tema }); const p = await c.newPage();
  for (const e of EKR) { await p.goto('about:blank'); await p.goto(U + '/app#' + e); await p.waitForTimeout(1200);
    const r = await p.evaluate(({ e, bek }) => {
      const gor = x => { const r = x.getBoundingClientRect(); if (r.width < 1 || r.height < 1 || r.bottom <= 0 || r.top >= innerHeight) return false; const cs = getComputedStyle(x); return cs.visibility !== 'hidden' && cs.display !== 'none' && +cs.opacity > 0; };
      const o = { K1: [], K2: [], K3: [], K4: [], K5: [], K6: [], K7: [], n: { K1: 0, K2: 0, K3: 0, K4: 0, K5: 0, K6: 0, K7: 0 } };
      for (const x of document.querySelectorAll('#kok .liste, #kok .baslangic, #kok .bugun, #kok .e-rapor')) { if (!gor(x)) continue; o.n.K1++; const v = getComputedStyle(x).borderTopLeftRadius; if (v !== '22px') o.K1.push(x.className.split(' ')[0] + ' ' + v); }
      for (const x of document.querySelectorAll('#kok .anahtar[aria-checked="true"]')) { o.n.K2++; const v = getComputedStyle(x).backgroundColor; if (v !== 'rgb(52, 199, 89)') o.K2.push(v); }
      for (const x of document.querySelectorAll('#kok .ders-not code, #kok .pb2-iz code')) { o.n.K3++; const cs = getComputedStyle(x); if (cs.color !== bek.ink || cs.backgroundColor !== bek.kod) o.K3.push(cs.color + ' / ' + cs.backgroundColor); }
      if (e === 'a-menu') for (const x of document.querySelectorAll('#kok .cekmece')) { o.n.K4++; const v = getComputedStyle(x).backgroundColor; if (v !== bek.cek) o.K4.push(v); }
      if (e === 'a') for (const x of document.querySelectorAll('#kok .ana-yazim .kutu')) { if (!gor(x)) continue; o.n.K5++; const cs = getComputedStyle(x); if (cs.borderTopLeftRadius !== '28px' || cs.boxShadow === 'none') o.K5.push(cs.borderTopLeftRadius + ' ' + cs.boxShadow); }
      if (e === 'a-isletmeler') { const t = document.querySelector('#kok .tabaka .tabaka-ic'); if (t) { o.n.K6++;
        if (/Yer: sol menünün|Workspace at the top/.test(t.textContent)) o.K6.push('iç not görünüyor');
        for (const l of t.querySelectorAll(':scope > .liste')) { if (l.scrollHeight > l.clientHeight + 1) o.K6.push(`kesik liste ${l.clientHeight}/${l.scrollHeight}`); const lr = l.getBoundingClientRect().right;
          for (const s of l.querySelectorAll('.is-satir')) if (s.getBoundingClientRect().right > lr + 1) o.K6.push('taşan satır ' + s.textContent.trim().slice(0, 24)); } } }
      if (['a-sistemler', 'a-robotlar', 'a-isler', 'a-onay', 'a-aktifisler', 'a-daha', 'a-ayarlar'].includes(e)) { const s = document.elementFromPoint(187, 22)?.closest('.sayfa'); o.n.K7++;
        if (!s) o.K7.push('üstte sayfa yok'); else { const nb = s.querySelector(':scope > header.nav .nav-baslik'), nv = s.querySelector(':scope > header.nav');
          if (!nb) o.K7.push('başlık yok'); else { const cs = getComputedStyle(nb), r = nb.getBoundingClientRect(), m = (r.left + r.right) / 2;
            if (+cs.opacity < 1) o.K7.push('başlık görünmez (opaklık ' + cs.opacity + ')'); if (Math.abs(m - innerWidth / 2) > 4) o.K7.push('başlık ortada değil ' + Math.round(m)); if (cs.fontSize !== '17px') o.K7.push('başlık ' + cs.fontSize); }
          if (nv && !/blur/.test(getComputedStyle(nv).backdropFilter || getComputedStyle(nv).webkitBackdropFilter || '')) o.K7.push('çubuk bulanık değil');
          for (const x of s.querySelectorAll('h1.buyuk, .is-bant')) if (gor(x)) o.K7.push(x.tagName.toLowerCase() + '.' + x.className.split(' ')[0] + ' ' + getComputedStyle(x).fontSize); } }
      return o; }, { e, bek: BEK[tema] });
    for (const k of Object.keys(bulgu)) { sayac[k] += r.n[k]; for (const x of r[k]) if (bulgu[k].length < 6) bulgu[k].push(`${tema === 'dark' ? 'koyu' : 'açık'} #${e} ${x}`); } }
  await c.close(); }
await b.close(); srv.close();
let kotu = 0, kor = 0;
for (const k of Object.keys(bulgu)) { const ok = sayac[k] > 0 && !bulgu[k].length; if (!sayac[k]) kor++; if (!ok) kotu++;
  console.log(`${ok ? '✓' : '✗'} ${k} ölçülen ${sayac[k]} · bulgu ${bulgu[k].length}${bulgu[k].length ? ': ' + bulgu[k].join(' | ') : ''}${sayac[k] ? '' : ' · ÖLÇÜM KÖR'}`); }
if (process.argv.includes('--kirmizi')) { console.log(`kırmızı örnek: ${kotu}/7 ölçüt tutmadı`); process.exit(kotu === 7 && !kor ? 0 : 1); }
console.log(`bulgu ${kotu}`); process.exit(kotu ? 1 : 0);
