/* Shared navigation for logged-in pages: header icons (desktop) + bottom tab bar (mobile) */
(function () {
  var P = location.pathname.split('/').pop() || 'index.html';
  var IT = [
    { id: 'forum.html', a: 'الرئيسية', e: 'Home', d: 'M3 11l9-8 9 8v9a1 1 0 01-1 1h-5v-6H9v6H4a1 1 0 01-1-1z' },
    { id: 'chat.html', a: 'الرسائل', e: 'Messages', b: 2, d: 'M4 5h16v11H9l-5 4z' },
    { id: 'new-post.html', a: 'منشور', e: 'Post', d: 'M12 5v14M5 12h14', c: 1 },
    { id: 'notifications.html', a: 'الإشعارات', e: 'Alerts', b: 2, d: 'M6 17V11a6 6 0 0112 0v6l2 2H4zM10 21h4' },
    { id: 'profile.html', a: 'صفحتي', e: 'Me', d: 'M12 12a4 4 0 100-8 4 4 0 000 8zM4 21c0-4 4-6 8-6s8 2 8 6' }
  ];
  /* Desktop header only: friends + settings (NOT in the mobile bottom tab bar). */
  var HD = [
    { id: 'friends.html', a: 'الأصدقاء', e: 'Friends', ic: 'users', ih: '<circle cx="9" cy="8" r="3.200"/><path d="M3 20c0-3.500 2.800-5.500 6-5.500s6 2 6 5.500"/><circle cx="17" cy="9" r="2.500"/><path d="M16 14.500c3 0 5 1.600 5 4.500"/>' },
    { id: 'settings.html', a: 'الإعدادات', e: 'Settings', ic: 'gear', ih: '<circle cx="12" cy="12" r="3"/><path d="M19.400 15a1.700 1.700 0 00.3 1.800l.1.1a2 2 0 11-2.800 2.800l-.1-.1a1.700 1.700 0 00-1.800-.3 1.700 1.700 0 00-1 1.500V21a2 2 0 11-4 0v-.1a1.700 1.700 0 00-1.100-1.500 1.700 1.700 0 00-1.800.3l-.1-.1a2 2 0 11-2.800-2.800l.1-.1a1.700 1.700 0 00.3-1.800 1.700 1.700 0 00-1.500-1H3a2 2 0 110-4h.1a1.700 1.700 0 001.500-1.100 1.700 1.700 0 00-.3-1.800l-.1-.1a2 2 0 112.800-2.800l.1.1a1.700 1.700 0 001.800.3H9a1.700 1.700 0 001-1.500V3a2 2 0 114 0v.1a1.700 1.700 0 001 1.500 1.700 1.700 0 001.800-.3l-.1-.1a2 2 0 112.800 2.800l.1.1a1.700 1.700 0 00-.3 1.800V9a1.700 1.700 0 001.500 1H21a2 2 0 110 4h-.1a1.700 1.700 0 00-1.500 1z"/>' },
    { id: 'menu.html', a: 'القائمة', e: 'Menu', ic: 'more', ih: '<circle cx="5" cy="12" r="1.700" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.700" fill="currentColor" stroke="none"/><circle cx="19" cy="12" r="1.700" fill="currentColor" stroke="none"/>' }
  ];
  var css = '#fhd{display:flex;gap:6px;flex:none}' +
    '#fhd a{position:relative;width:40px;height:40px;border-radius:50%;display:grid;place-items:center;color:#fff;background:#ffffff1a;border:1px solid #ffffff44;text-decoration:none}' +
    '#fhd a.on{background:linear-gradient(135deg,#f0cd6e,#d4a533);color:#0b1f3f;border-color:transparent}' +
    '#fhd i,#fnav i{position:absolute;top:-4px;inset-inline-end:-4px;min-width:18px;height:18px;border-radius:9px;background:#dc2626;color:#fff;font:700 11px/18px sans-serif;text-align:center;padding:0 4px;font-style:normal}' +
    '#fnav{display:none;position:fixed;inset-inline:0;bottom:0;height:62px;background:#fff;box-shadow:0 -4px 18px #0b1f3f22;z-index:4;justify-content:space-around;align-items:center;padding-bottom:env(safe-area-inset-bottom,0)}' +
    '#fnav a{position:relative;flex:1;display:flex;flex-direction:column;align-items:center;gap:2px;color:#6b7488;text-decoration:none;font:600 11px Tajawal,Poppins,sans-serif}' +
    '#fnav a i{top:-2px;inset-inline-end:calc(50% - 22px)}' +
    '#fnav a.on{color:#0b1f3f}#fnav a.on svg{stroke:#d4a533}' +
    '#fnav a.c svg{background:linear-gradient(135deg,#f0cd6e,#d4a533);border-radius:50%;padding:8px;width:42px;height:42px;stroke:#0b1f3f;margin-top:-14px;box-shadow:0 6px 16px #d4a53366}' +
    '@media(max-width:820px){#fhd{display:none}#fnav{display:flex}body{padding-bottom:62px;box-sizing:border-box}body.open #fnav{display:none}body.open{padding-bottom:0}}';
  var AUTH = ['login.html', 'verify.html', 'forgot.html', 'reset.html', 'find-email.html'];
  var isAuth = AUTH.indexOf(P) > -1;
  css += '#back{width:40px;height:40px;padding:0!important;border-radius:50%;flex:none}#back>span{display:none!important}#back .bkic{display:block}html[dir=ltr] .bkic{transform:scaleX(-1)}' +
    '.bar.hb{position:relative;min-height:76px}.bar.hb .brand span{display:none}.bar.hb .brand{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);flex:none}' +
    '.bar.hb #lang,.bar.hb #fhd{margin-inline-start:auto}.bar.hb #fhd+#lang{margin-inline-start:0}' +
    '@media(max-width:820px){.bar.hb #lang,.bar.hb #fhd+#lang{margin-inline-start:auto}}@media(max-width:640px){.bar.hb{min-height:60px}}';
  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
  var bk = document.getElementById('back');
  if (bk) {
    bk.insertAdjacentHTML('beforeend', '<svg class="bkic" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>');
    var hb = document.querySelector('header .bar'); if (hb) hb.classList.add('hb');
  }
  var svg = function (d) { return '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="' + d + '"/></svg>'; };
  var link = function (x, t) {
    var icon = (x.ic && window.ic) ? window.ic(x.ic, 22) : (x.ih ? '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + x.ih + '</svg>' : svg(x.d));
    return '<a href="' + (x.h || x.id) + '" class="' + (x.id == P ? 'on' : '') + (x.c ? ' c' : '') + '" data-nav="' + x.id + '">' + icon + (x.b ? '<i>' + x.b + '</i>' : '') + (t ? '<span></span>' : '') + '</a>';
  };
  if (!isAuth) {
  var nav = document.createElement('nav'); nav.id = 'fnav';
  nav.innerHTML = IT.map(function (x) { return link(x, 1); }).join('');
  document.body.appendChild(nav);
  var bar = document.querySelector('header .bar'), lang = document.getElementById('lang');
  if (bar && lang && P != 'forum.html') {
    var h = document.createElement('div'); h.id = 'fhd';
    h.innerHTML = IT.filter(function (x) { return !x.c; }).concat(HD).map(function (x) { return link(x, 0); }).join('');
    bar.insertBefore(h, lang);
  }
  }
  function lab() {
    var ar = document.documentElement.lang != 'en';
    if (bk) { bk.title = ar ? 'رجوع' : 'Back'; bk.setAttribute('aria-label', bk.title); }
    document.querySelectorAll('[data-nav]').forEach(function (a) {
      var x = IT.concat(HD).filter(function (y) { return y.id == a.dataset.nav; })[0]; if (!x) return; var t = ar ? x.a : x.e;
      a.title = t; a.setAttribute('aria-label', t);
      var s = a.querySelector('span'); if (s) s.textContent = t;
    });
  }
  lab();
  new MutationObserver(lab).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
})();
