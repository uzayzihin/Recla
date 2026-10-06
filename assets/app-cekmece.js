(function () {
  if (window.appCekmece) return;
  try { if (window.top !== window.self) return; } catch (x) { return; }   // çerçevenin içinde (/app?cekmece=1 · ?menu=1) yükleyici çalışmaz: iç içe çerçeve 0
  var d = document, k = d.documentElement, acik = null, son = null, hazir = {}, boy = {}, bekleyen = null;
  var C = {
    app: {id: 'app-cek', src: '/app?cekmece=1', tus: '[data-app-cekmece]', on: '[data-app-cekmece],.nav-dugme[aria-label="Menüyü aç"],[data-app-ust="menu"]'},
    site: {id: 'site-cek', src: '/iletisim?menu=1', tus: '[data-site-menu]', on: '[data-site-menu]'}
  };
  var EGRI = '.26s cubic-bezier(.32,.72,.33,1)';
  var CSS = '.cek-cer{position:fixed;left:50%;top:var(--cek-ust,72px);width:min(720px,calc(100vw - 40px));height:var(--cek-h,60vh);' +
    'max-height:calc(100dvh - var(--cek-ust,72px) - 16px);border:0;margin:0;padding:0;z-index:2147483001;border-radius:22px;overflow:hidden;' +
    'background:#FCFBF8;box-shadow:0 2px 14px rgba(17,17,17,.07);visibility:hidden;opacity:0;pointer-events:none;color-scheme:normal;' +
    'transition:transform ' + EGRI + ',visibility 0s linear .26s,opacity 0s linear .26s}' +
    '#app-cek{transform:translateX(calc(-50vw - 100%))}#site-cek{transform:translateX(calc(50vw + 8px))}' +
    '#app-cek.acik,#site-cek.acik{visibility:visible;opacity:1;pointer-events:auto;transform:translateX(-50%);transition:transform ' + EGRI + ',visibility 0s,opacity 0s}' +
    '@media (min-width:700px){.cek-cer{width:min(720px,calc(100vw - 128px))}}' +
    '@media (prefers-color-scheme:dark){html:not([data-theme="light"]) .cek-cer{background:#232220;box-shadow:0 2px 14px rgba(17,17,17,.35)}}' +
    'html[data-theme="dark"] .cek-cer{background:#232220;box-shadow:0 2px 14px rgba(17,17,17,.35)}' +
    '@media (prefers-reduced-motion:reduce){.cek-cer,#app-cek.acik,#site-cek.acik{transition:none}}';
  function stil() { if (d.getElementById('app-cek-css')) return; var st = d.createElement('style'); st.id = 'app-cek-css'; st.textContent = CSS; d.head.appendChild(st); }
  function cer(ad) {
    stil(); var c = C[ad], e = d.getElementById(c.id); if (e) return e;
    e = d.createElement('iframe'); e.id = c.id; e.className = 'cek-cer'; e.title = 'Menü'; e.src = c.src;
    e.setAttribute('aria-hidden', 'true'); e.tabIndex = -1; d.body.appendChild(e); return e;
  }
  function ust(b) {
    var h = b && b.closest && b.closest('header, .nav, .app-ust, .ak-ust'), y = h ? h.getBoundingClientRect().bottom : 60;
    k.style.setProperty('--cek-ust', Math.max(0, Math.round(y + 10)) + 'px');
  }
  function dugmeler(ad, v) { [].forEach.call(d.querySelectorAll(C[ad].tus), function (b) { b.setAttribute('aria-expanded', v ? 'true' : 'false'); }); }
  function goster(ad) {
    var e = cer(ad); if (boy[ad]) k.style.setProperty('--cek-h', boy[ad] + 'px');
    e.classList.add('acik'); e.removeAttribute('aria-hidden'); e.tabIndex = 0; dugmeler(ad, true);
    setTimeout(function () { try { e.focus(); e.contentWindow.focus(); } catch (x) {} }, 0);
  }
  function ac(b, ad) {
    ad = ad || 'app'; if (acik) kapat(); cer(ad); acik = ad; son = b || d.activeElement; ust(b);
    if (hazir[ad]) goster(ad); else bekleyen = ad;
  }
  function kapat() {
    if (!acik) return; var ad = acik, e = d.getElementById(C[ad].id); acik = null; bekleyen = null;
    e.classList.remove('acik'); e.setAttribute('aria-hidden', 'true'); e.tabIndex = -1; dugmeler(ad, false);
    if (son && son.focus) { try { son.focus({preventScroll: true}); } catch (x) {} } son = null;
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
  d.addEventListener('pointerdown', function (e) { if (acik && !(e.target.closest && e.target.closest('[data-app-cekmece],[data-site-menu]'))) kapat(); });
  addEventListener('message', function (e) {
    if (e.origin !== location.origin || !e.data || !e.data.appCekmece) return;
    for (var ad in C) {
      var c = d.getElementById(C[ad].id); if (!c || e.source !== c.contentWindow) continue;
      if (e.data.appCekmece === 'kapat' && acik === ad) kapat();
      if (e.data.appCekmece === 'hazir') {
        hazir[ad] = true; if (e.data.h) { boy[ad] = e.data.h; if (acik === ad) k.style.setProperty('--cek-h', boy[ad] + 'px'); }
        if (bekleyen === ad && acik === ad) { bekleyen = null; goster(ad); }
      }
    }
  });
  addEventListener('hashchange', function () { kapat(); });
  addEventListener('pageshow', function (e) { if (e.persisted) kapat(); });
  function onyukle() { for (var ad in C) if (d.querySelector(C[ad].on)) cer(ad); }
  function bosta() { (window.requestIdleCallback || function (f) { setTimeout(f, 1200); })(onyukle, {timeout: 3000}); }
  if (d.readyState === 'complete') bosta(); else addEventListener('load', bosta);
  window.appCekmece = {ac: function (b) { ac(b, 'app'); }, siteAc: function (b) { ac(b, 'site'); }, kapat: kapat, kur: function () { cer('app'); }};
})();
