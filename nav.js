/* Shared navigation: icon-only back button + centered logo, header icons (desktop) and bottom tab bar (mobile) */
(function () {
  var P = location.pathname.split('/').pop() || 'index.html';
  var AUTH = ['login.html', 'verify.html', 'forgot.html', 'reset.html', 'find-email.html'];
  var isAuth = AUTH.indexOf(P) > -1;
  var IT = [
    { id: 'forum.html', a: 'الرئيسية', e: 'Home', d: 'M3 11l9-8 9 8v9a1 1 0 01-1 1h-5v-6H9v6H4a1 1 0 01-1-1z' },
    { id: 'chat.html', a: 'الرسائل', e: 'Messages', d: 'M4 5h16v11H9l-5 4z' },
    { id: 'new-post.html', a: 'منشور', e: 'Post', d: 'M12 5v14M5 12h14', c: 1 },
    { id: 'notifications.html', a: 'الإشعارات', e: 'Alerts', d: 'M6 17V11a6 6 0 0112 0v6l2 2H4zM10 21h4' },
    { id: 'friends.html', a: 'الأصدقاء', e: 'Friends', d: 'M9 11a3 3 0 100-6 3 3 0 000 6zM3 20c0-3.500 2.800-5.500 6-5.500s6 2 6 5.500M17 5.500a3 3 0 010 5.500M19.500 15c1.200.8 1.500 2.200 1.500 4', hd: 1 },
    { id: 'menu.html', a: 'القائمة', e: 'Menu', d: 'M4 7h16M4 12h16M4 17h16', alt: ['settings.html', 'profile.html', 'edit-profile.html'], altb: ['friends.html'] }
  ];
  var on = function (x, bottom) { return x.id == P || (x.alt && x.alt.indexOf(P) > -1) || (bottom && x.altb && x.altb.indexOf(P) > -1); };
  var css = '#fhd{display:flex;gap:6px;flex:none}' +
    '#fhd a{position:relative;width:40px;height:40px;border-radius:50%;display:grid;place-items:center;color:#fff;background:#ffffff1a;border:1px solid #ffffff44;text-decoration:none}' +
    '#fhd a.on{background:linear-gradient(135deg,#f0cd6e,#d4a533);color:#0b1f3f;border-color:transparent}' +
    '#fhd i,#fnav i{position:absolute;top:-4px;inset-inline-end:-4px;min-width:18px;height:18px;border-radius:9px;background:#dc2626;color:#fff;font:700 11px/18px sans-serif;text-align:center;padding:0 4px;font-style:normal}' +
    '#fnav{display:none;position:fixed;inset-inline:0;bottom:0;height:62px;background:#fff;box-shadow:0 -4px 18px #0b1f3f22;z-index:4;justify-content:space-around;align-items:center;padding-bottom:env(safe-area-inset-bottom,0)}' +
    '#fnav a{position:relative;flex:1;display:flex;flex-direction:column;align-items:center;gap:2px;color:#6b7488;text-decoration:none;font:600 11px Tajawal,Poppins,sans-serif}' +
    '#fnav a i{top:-2px;inset-inline-end:calc(50% - 22px)}' +
    '#fnav a.on{color:#0b1f3f}#fnav a.on svg{stroke:#d4a533}' +
    '#fnav a.c svg{background:linear-gradient(135deg,#f0cd6e,#d4a533);border-radius:50%;padding:8px;width:42px;height:42px;stroke:#0b1f3f;margin-top:-14px;box-shadow:0 6px 16px #d4a53366}' +
    '@media(max-width:820px){#fhd{display:none}#fnav{display:flex}body{padding-bottom:62px;box-sizing:border-box}body.open #fnav{display:none}body.open{padding-bottom:0}}' +
    '#back{width:40px;height:40px;padding:0!important;border-radius:50%;flex:none}#back>span{display:none!important}#back .bkic{display:block}html[dir=ltr] .bkic{transform:scaleX(-1)}' +
    '.bar.hb{position:relative;min-height:76px}.bar.hb .brand{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);flex:none}.bar.hb .brand span{display:none}' +
    '.bar.hb #lang,.bar.hb #fhd{margin-inline-start:auto}.bar.hb #fhd+#lang{margin-inline-start:0}' +
    '@media(max-width:820px){.bar.hb #lang,.bar.hb #fhd+#lang{margin-inline-start:auto}}@media(max-width:640px){.bar.hb{min-height:60px}}';
  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
  var bk = document.getElementById('back');
  if (bk) {
    bk.insertAdjacentHTML('beforeend', '<svg class="bkic" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>');
    var hb = document.querySelector('header .bar'); if (hb) hb.classList.add('hb');
  }
  var svg = function (d) { return '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="' + d + '"/></svg>'; };
  var link = function (x, t, bottom) {
    return '<a href="' + x.id + '" class="' + (on(x, bottom) ? 'on' : '') + (x.c ? ' c' : '') + '" data-nav="' + x.id + '">' + svg(x.d) + (x.b ? '<i>' + x.b + '</i>' : '') + (t ? '<span></span>' : '') + '</a>';
  };
  if (!isAuth) {
    var nav = document.createElement('nav'); nav.id = 'fnav';
    nav.innerHTML = IT.filter(function (x) { return !x.hd; }).map(function (x) { return link(x, 1, 1); }).join('');
    document.body.appendChild(nav);
    var bar = document.querySelector('header .bar'), lang = document.getElementById('lang');
    if (bar && lang && P != 'forum.html') {
      var h = document.createElement('div'); h.id = 'fhd';
      h.innerHTML = IT.filter(function (x) { return !x.c; }).map(function (x) { return link(x, 0, 0); }).join('');
      bar.insertBefore(h, lang);
    }
  }
  function lab() {
    var ar = document.documentElement.lang != 'en';
    if (bk) { bk.title = ar ? 'رجوع' : 'Back'; bk.setAttribute('aria-label', bk.title); }
    document.querySelectorAll('[data-nav]').forEach(function (a) {
      var x = IT.filter(function (y) { return y.id == a.dataset.nav; })[0], t = ar ? x.a : x.e;
      a.title = t; a.setAttribute('aria-label', t);
      var s = a.querySelector('span'); if (s) s.textContent = t;
    });
  }
  lab();
  /* Real badges: unread notifications / unread messages / pending friend
     requests. Hidden when 0 or when there is no session — never a fake
     number. Counts are refreshed on every page load. */
  function setBadge(id, n) {
    document.querySelectorAll('a[data-nav="' + id + '"]').forEach(function (a) {
      var b = a.querySelector('i');
      if (n > 0) {
        var t = n > 99 ? '99+' : String(n);
        if (b) b.textContent = t;
        else a.insertAdjacentHTML('beforeend', '<i>' + t + '</i>');
      } else if (b) b.remove();
    });
  }
  async function refreshBadges() {
    if (!window.forumAuth) return;
    var me = null;
    try { var s = await window.forumAuth.auth.getSession(); me = s.data && s.data.session && s.data.session.user; } catch (e) {}
    if (!me) { setBadge('notifications.html', 0); setBadge('chat.html', 0); setBadge('friends.html', 0); return; }
    var nN = 0, nM = 0, nF = 0;
    try { var r1 = await window.forumAuth.from('notifications').select('id').eq('user_id', me.id).eq('is_read', false); nN = (r1.data || []).length; } catch (e) {}
    try {
      var r2 = await window.forumAuth.from('conversation_members').select('conversation_id').eq('user_id', me.id);
      var ids = (r2.data || []).map(function (x) { return x.conversation_id; });
      if (ids.length) {
        var r3 = await window.forumAuth.from('messages').select('id').in('conversation_id', ids).neq('sender_id', me.id).eq('is_read', false);
        nM = (r3.data || []).length;
      }
    } catch (e) {}
    try { var r4 = await window.forumAuth.from('friendships').select('id').eq('addressee_id', me.id).eq('status', 'pending'); nF = (r4.data || []).length; } catch (e) {}
    setBadge('notifications.html', nN);
    setBadge('chat.html', nM);
    setBadge('friends.html', nF);
  }
  refreshBadges();
  new MutationObserver(lab).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
})();
