// Characters › New yükleme alanını boşaltır (önceki partiler sayfada kalıyor; kopya olmasın diye).
const say = () => parseInt((document.querySelector('main').innerText.match(/(\d+)\s*\/80/) || [0, '-1'])[1]);
for (let k = 0; k < 100 && say() > 0; k++) {
  const b = [...document.querySelectorAll('main button')].find(b => { const r = b.getBoundingClientRect(); return r.width > 0 && r.width < 40 && r.height < 40 && b.querySelector('svg') && b.parentElement.querySelector('img'); });
  if (!b) break; b.click(); await new Promise(r => setTimeout(r, 300));
}
say();
