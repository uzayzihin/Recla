// Recla Fabrikası paleti · tek tasarım dilinden (assets/recla-dil.css) okunur. Sahnenin yapı tonları (döşeme, salon, duvar, kiriş,
// hat, kablo, gövde) ayrı renk değil: zemin ile birincil metnin sabit oranlı karışımı. Oranlar eski sahnenin ton basamaklarıyla aynı,
// böylece kompozisyon ve ışık dengesi korunur; yalnız aile soğuk tabana geçer.
const YEDEK = {
  '--rd-zemin': '#04060c', '--rd-metin': '#f2f4f8', '--rd-yesil': '#34c759', '--rd-amber': '#ffc53d',
  '--rd-vurgu': '#c85a3a', '--rd-kirmizi': '#ff453a', '--rd-sonuk': '#6b7280', '--rd-mavi': '#5c9eff',
};

function oku(ad) {
  let v = '';
  try { v = getComputedStyle(document.documentElement).getPropertyValue(ad).trim(); } catch (_) { /* yedek */ }
  return /^#[0-9a-f]{6}$/i.test(v) ? v : YEDEK[ad];
}
const say = (h) => parseInt(h.slice(1), 16);
const rgb = (n) => [(n >> 16) & 255, (n >> 8) & 255, n & 255];
const birles = (a, b, t) => { const x = rgb(a), y = rgb(b); return (Math.round(x[0] + (y[0] - x[0]) * t) << 16) | (Math.round(x[1] + (y[1] - x[1]) * t) << 8) | Math.round(x[2] + (y[2] - x[2]) * t); };

export function paletYap() {
  const zemin = say(oku('--rd-zemin')), metin = say(oku('--rd-metin'));
  const ton = (t) => birles(zemin, metin, t);
  return {
    zemin, sis: zemin, metin,
    // yapı tonları (zemin → metin oranı)
    cizim: ton(0.025), doseme: ton(0.04), sonuk: ton(0.055), salon: ton(0.07), kule: ton(0.1), duvar: ton(0.13), kiris: ton(0.17),
    hat: ton(0.2), govdeYok: ton(0.24), kapali: ton(0.33), kablo: ton(0.36), halka: ton(0.53), govde: ton(0.83),
    // anlam renkleri
    yesil: say(oku('--rd-yesil')), amber: say(oku('--rd-amber')), para: say(oku('--rd-vurgu')), hata: say(oku('--rd-kirmizi')),
    yok: say(oku('--rd-sonuk')), mavi: say(oku('--rd-mavi')), nabiz: metin,
    // ışık: gök = metin, yer = döşeme tonu
    gok: metin, yer: ton(0.04),
    ton,
  };
}

export const css = (n, a = 1) => { const c = rgb(n); return a >= 1 ? `rgb(${c[0]},${c[1]},${c[2]})` : `rgba(${c[0]},${c[1]},${c[2]},${a})`; };
export const parca = (n) => rgb(n);
