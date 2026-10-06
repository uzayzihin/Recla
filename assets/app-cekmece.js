(function () {
  if (window.appCekmece) return;
  var d = document, cer = null, perde = null, acik = false, son = null;
  var CSS = '#app-cek{position:fixed;left:0;top:0;width:84vw;height:100%;height:100dvh;border:0;margin:0;padding:0;z-index:2147483001;background:#F3F3F0;' +
    'box-shadow:12px 0 40px rgba(18,17,16,.18);opacity:0;visibility:hidden;transform:translateX(-8px);transition:opacity .2s,transform .2s,visibility 0s linear .2s;color-scheme:normal}' +
    '#app-cek.acik{opacity:1;visibility:visible;transform:none;transition:opacity .2s,transform .2s}' +
    '#app-cek-perde{position:fixed;inset:0;z-index:2147483000;background:rgba(18,17,16,.18)}' +
    '@media (min-width:768px){#app-cek{width:300px;top:var(--app-cek-ust,0px);height:calc(100dvh - var(--app-cek-ust,0px))}#app-cek-perde{top:var(--app-cek-ust,0px);background:transparent}}' +
    '@media (prefers-color-scheme:dark){html:not([data-theme="light"]) #app-cek{background:#111111}}html[data-theme="dark"] #app-cek{background:#111111}' +
    '@media (prefers-reduced-motion:reduce){#app-cek{transition:none}}';
  function kur() {
    if (cer) return;
    var st = d.createElement('style'); st.id = 'app-cek-css'; st.textContent = CSS; d.head.appendChild(st);
    perde = d.createElement('div'); perde.id = 'app-cek-perde'; perde.hidden = true;
    perde.addEventListener('click', function () { kapat(); });
    cer = d.createElement('iframe'); cer.id = 'app-cek'; cer.title = 'Menü'; cer.src = '/app?cekmece=1';
    cer.setAttribute('aria-hidden', 'true'); cer.tabIndex = -1;
    d.body.appendChild(perde); d.body.appendChild(cer);
  }
  function dugmeler(v) { [].forEach.call(d.querySelectorAll('[data-app-cekmece]'), function (b) { b.setAttribute('aria-expanded', v ? 'true' : 'false'); }); }
  function ust(b) {   // 768 px üstünde /app'teki gibi çubuğun altından açılır; altında tam boy
    var h = b && b.closest && b.closest('header'), y = h ? Math.max(0, Math.round(h.getBoundingClientRect().bottom)) : 0;
    d.documentElement.style.setProperty('--app-cek-ust', y + 'px');
  }
  function ac(b) {
    kur(); ust(b); acik = true; son = b || d.activeElement;
    cer.classList.add('acik'); cer.removeAttribute('aria-hidden'); cer.tabIndex = 0; perde.hidden = false; dugmeler(true);
    setTimeout(function () { try { cer.focus(); cer.contentWindow.focus(); } catch (e) {} }, 0);
  }
  function kapat() {
    if (!acik) return; acik = false;
    cer.classList.remove('acik'); cer.setAttribute('aria-hidden', 'true'); cer.tabIndex = -1; perde.hidden = true; dugmeler(false);
    if (son && son.focus) { try { son.focus(); } catch (e) {} } son = null;
  }
  d.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-app-cekmece]'); if (!b) return;
    e.preventDefault(); if (acik) kapat(); else ac(b);
  });
  ['pointerover', 'touchstart', 'focusin'].forEach(function (t) {   // niyet görülünce /app arkada yüklenir
    d.addEventListener(t, function (e) { if (e.target.closest && e.target.closest('[data-app-cekmece]')) kur(); }, {passive: true});
  });
  d.addEventListener('keydown', function (e) { if (e.key === 'Escape' && acik) kapat(); });
  addEventListener('message', function (e) {
    if (!cer || e.origin !== location.origin || e.source !== cer.contentWindow) return;
    if (e.data && e.data.appCekmece === 'kapat') kapat();
  });
  addEventListener('hashchange', function () { kapat(); });
  addEventListener('pageshow', function (e) { if (e.persisted) kapat(); });
  window.appCekmece = {ac: ac, kapat: kapat, kur: kur};
})();
