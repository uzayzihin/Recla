(function () {
  if (window.appCekmece) return;
  var d = document, k = d.documentElement, acik = null, son = null, kart = null;
  var EGRI = '.26s cubic-bezier(.32,.72,.33,1)';
  var C = {
    app: {id: 'app-cek', src: '/app?cekmece=1', yon: 1, tus: '[data-app-cekmece]', on: '[data-app-cekmece],.nav-dugme[aria-label="Menüyü aç"],[data-app-ust="menu"]'},
    site: {id: 'site-cek', src: '/iletisim?menu=1', yon: -1, tus: '[data-site-menu]', on: '[data-site-menu]'}
  };
  var KOYU = '@media (prefers-color-scheme:dark){html:not([data-theme="light"]) .cek-cer{background:var(--pb2-cekmece,#111111)}' +
    'html:not([data-theme="light"]) #cek-kart{box-shadow:0 0 0 100vmax var(--pb2-cekmece,#111111),inset 0 0 0 1px var(--cizgi,#363635),inset calc(var(--cek-y) * 14px) 0 24px -14px rgba(18,17,16,.4)}}' +
    'html[data-theme="dark"] .cek-cer{background:var(--pb2-cekmece,#111111)}' +
    'html[data-theme="dark"] #cek-kart{box-shadow:0 0 0 100vmax var(--pb2-cekmece,#111111),inset 0 0 0 1px var(--cizgi,#363635),inset calc(var(--cek-y) * 14px) 0 24px -14px rgba(18,17,16,.4)}';
  var CSS = 'html{--cek-w:min(77vw,380px);--cek-y:1}' +
    '.cek-cer{position:fixed;top:0;bottom:0;width:var(--cek-w);height:100%;height:100dvh;border:0;margin:0;padding:0;z-index:2147483001;' +
    'background:var(--pb2-cekmece,#F3F3F0);visibility:hidden;color-scheme:normal}' +
    '#app-cek{left:0;transform:translateX(-100%)}#site-cek{right:0;transform:translateX(100%)}' +
    '#app-cek.acik,#site-cek.acik{visibility:visible;transform:none;animation:cek-gir-sol ' + EGRI + '}#site-cek.acik{animation-name:cek-gir-sag}' +
    '@keyframes cek-gir-sol{from{transform:translateX(-100%)}to{transform:none}}@keyframes cek-gir-sag{from{transform:translateX(100%)}to{transform:none}}' +
    'html.cek-it,html.cek-it body{overflow:hidden;overflow:clip}' +
    'html.cek-it body>:not(.cek-cer):not(#cek-kart):not(script):not(style){transform:translateX(calc(var(--cek-y) * var(--cek-w)));animation:cek-itil ' + EGRI + '}' +
    '@keyframes cek-itil{from{transform:none}}' +
    '#cek-kart{position:fixed;z-index:2147483000;top:0;bottom:0;width:calc(100vw + 40px);margin:0;padding:0;border:0;background:transparent;border-radius:28px;' +
    'box-shadow:0 0 0 100vmax var(--pb2-cekmece,#F3F3F0),inset 0 0 0 1px var(--cizgi,#E6E6E6),inset calc(var(--cek-y) * 14px) 0 24px -14px rgba(18,17,16,.10);cursor:pointer;' +
    'animation:cek-kart ' + EGRI + '}' +
    'html[data-cek="app"] #cek-kart{left:var(--cek-w)}html[data-cek="site"] #cek-kart{right:var(--cek-w)}' +
    '@keyframes cek-kart{from{transform:translateX(calc(-1 * var(--cek-y) * var(--cek-w)))}}' + KOYU +
    '@media (prefers-reduced-motion:reduce){.cek-cer.acik,#cek-kart,html.cek-it body>*{animation:none!important}}';
  function stil() { if (d.getElementById('app-cek-css')) return; var st = d.createElement('style'); st.id = 'app-cek-css'; st.textContent = CSS; d.head.appendChild(st); }
  function cer(ad) {
    stil(); var c = C[ad], e = d.getElementById(c.id); if (e) return e;
    e = d.createElement('iframe'); e.id = c.id; e.className = 'cek-cer'; e.title = 'Menü'; e.src = c.src;
    e.setAttribute('aria-hidden', 'true'); e.tabIndex = -1; d.body.appendChild(e); return e;
  }
  function dugmeler(ad, v) { [].forEach.call(d.querySelectorAll(C[ad].tus), function (b) { b.setAttribute('aria-expanded', v ? 'true' : 'false'); }); }
  function ac(b, ad) {
    ad = ad || 'app'; if (acik) kapat(); var e = cer(ad); acik = ad; son = b || d.activeElement;
    k.style.setProperty('--cek-y', C[ad].yon); k.setAttribute('data-cek', ad);
    kart = d.createElement('button'); kart.type = 'button'; kart.id = 'cek-kart'; kart.tabIndex = -1; kart.setAttribute('aria-hidden', 'true');
    kart.addEventListener('click', function () { kapat(); });
    d.body.appendChild(kart); k.classList.add('cek-it');
    e.classList.add('acik'); e.removeAttribute('aria-hidden'); e.tabIndex = 0; dugmeler(ad, true);
    setTimeout(function () { try { e.focus(); e.contentWindow.focus(); } catch (x) {} }, 0);
  }
  function kapat() {
    if (!acik) return; var ad = acik, e = d.getElementById(C[ad].id); acik = null;
    if (kart) { kart.remove(); kart = null; } k.classList.remove('cek-it'); k.removeAttribute('data-cek');
    e.classList.remove('acik'); e.setAttribute('aria-hidden', 'true'); e.tabIndex = -1; dugmeler(ad, false);
    if (son && son.focus) { try { son.focus(); } catch (x) {} } son = null;
  }
  d.addEventListener('click', function (e) {
    var hedef = e.target.closest && e.target.closest('[data-app-cekmece],[data-site-menu]'); if (!hedef) return;
    var ad = hedef.hasAttribute('data-site-menu') ? 'site' : 'app';
    e.preventDefault(); if (acik === ad) kapat(); else ac(hedef, ad);
  });
  ['pointerover', 'touchstart', 'focusin'].forEach(function (t) {
    d.addEventListener(t, function (e) { if (!e.target.closest) return; for (var ad in C) if (e.target.closest(C[ad].on)) cer(ad); }, {passive: true});
  });
  d.addEventListener('keydown', function (e) { if (e.key === 'Escape' && acik) kapat(); });
  addEventListener('message', function (e) {
    if (!acik || e.origin !== location.origin) return; var c = d.getElementById(C[acik].id);
    if (c && e.source === c.contentWindow && e.data && e.data.appCekmece === 'kapat') kapat();
  });
  addEventListener('hashchange', function () { kapat(); });
  addEventListener('pageshow', function (e) { if (e.persisted) kapat(); });
  window.appCekmece = {ac: function (b) { ac(b, 'app'); }, siteAc: function (b) { ac(b, 'site'); }, kapat: kapat, kur: function () { cer('app'); }};
})();
