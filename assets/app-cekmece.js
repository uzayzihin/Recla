(function () {
  if (window.appCekmece) return;
  var d = document, k = d.documentElement, cer = null, kart = null, acik = false, son = null;
  var EGRI = '.26s cubic-bezier(.32,.72,.33,1)';
  var CSS = 'html{--app-cek-w:min(77vw,380px)}' +
    '#app-cek{position:fixed;left:0;top:0;bottom:0;width:var(--app-cek-w);height:100%;height:100dvh;border:0;margin:0;padding:0;z-index:2147483001;' +
    'background:var(--pb2-cekmece,#F3F3F0);visibility:hidden;transform:translateX(-100%);color-scheme:normal}' +
    '#app-cek.acik{visibility:visible;transform:none;animation:app-cek-gir ' + EGRI + '}' +
    '@keyframes app-cek-gir{from{transform:translateX(-100%)}to{transform:none}}' +
    'html.app-cek-it,html.app-cek-it body{overflow:hidden;overflow:clip}' +
    'html.app-cek-it body>:not(#app-cek):not(#app-cek-kart):not(script):not(style){transform:translateX(var(--app-cek-w));animation:app-cek-itil ' + EGRI + '}' +
    '@keyframes app-cek-itil{from{transform:none}}' +
    '#app-cek-kart{position:fixed;z-index:2147483000;top:0;bottom:0;left:var(--app-cek-w);width:calc(100vw + 40px);margin:0;padding:0;border:0;background:transparent;' +
    'border-radius:28px;box-shadow:0 0 0 100vmax var(--pb2-cekmece,#F3F3F0),inset 0 0 0 1px var(--cizgi,#E6E6E6),inset 14px 0 24px -14px rgba(18,17,16,.10);cursor:pointer;' +
    'animation:app-cek-kart ' + EGRI + '}' +
    '@keyframes app-cek-kart{from{transform:translateX(calc(-1 * var(--app-cek-w)))}}' +
    '@media (prefers-color-scheme:dark){html:not([data-theme="light"]) #app-cek{background:var(--pb2-cekmece,#111111)}' +
    'html:not([data-theme="light"]) #app-cek-kart{box-shadow:0 0 0 100vmax var(--pb2-cekmece,#111111),inset 0 0 0 1px var(--cizgi,#363635),inset 14px 0 24px -14px rgba(18,17,16,.4)}}' +
    'html[data-theme="dark"] #app-cek{background:var(--pb2-cekmece,#111111)}' +
    'html[data-theme="dark"] #app-cek-kart{box-shadow:0 0 0 100vmax var(--pb2-cekmece,#111111),inset 0 0 0 1px var(--cizgi,#363635),inset 14px 0 24px -14px rgba(18,17,16,.4)}' +
    '@media (prefers-reduced-motion:reduce){#app-cek.acik,#app-cek-kart,html.app-cek-it body>*{animation:none!important}}';
  var TUS = '[data-app-cekmece],.nav-dugme[aria-label="Menüyü aç"],[data-app-ust="menu"]';
  function kur() {
    if (cer) return;
    var st = d.createElement('style'); st.id = 'app-cek-css'; st.textContent = CSS; d.head.appendChild(st);
    cer = d.createElement('iframe'); cer.id = 'app-cek'; cer.title = 'Menü'; cer.src = '/app?cekmece=1';
    cer.setAttribute('aria-hidden', 'true'); cer.tabIndex = -1;
    d.body.appendChild(cer);
  }
  function dugmeler(v) { [].forEach.call(d.querySelectorAll('[data-app-cekmece]'), function (b) { b.setAttribute('aria-expanded', v ? 'true' : 'false'); }); }
  function ac(b) {
    kur(); if (acik) return; acik = true; son = b || d.activeElement;
    kart = d.createElement('button'); kart.type = 'button'; kart.id = 'app-cek-kart'; kart.tabIndex = -1; kart.setAttribute('aria-hidden', 'true');
    kart.addEventListener('click', function () { kapat(); });
    d.body.appendChild(kart); k.classList.add('app-cek-it');
    cer.classList.add('acik'); cer.removeAttribute('aria-hidden'); cer.tabIndex = 0; dugmeler(true);
    setTimeout(function () { try { cer.focus(); cer.contentWindow.focus(); } catch (e) {} }, 0);
  }
  function kapat() {
    if (!acik) return; acik = false;
    if (kart) { kart.remove(); kart = null; } k.classList.remove('app-cek-it');
    cer.classList.remove('acik'); cer.setAttribute('aria-hidden', 'true'); cer.tabIndex = -1; dugmeler(false);
    if (son && son.focus) { try { son.focus(); } catch (e) {} } son = null;
  }
  d.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-app-cekmece]'); if (!b) return;
    e.preventDefault(); if (acik) kapat(); else ac(b);
  });
  ['pointerover', 'touchstart', 'focusin'].forEach(function (t) {
    d.addEventListener(t, function (e) { if (e.target.closest && e.target.closest(TUS)) kur(); }, {passive: true});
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
