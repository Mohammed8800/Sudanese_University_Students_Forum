/* Email verification uses Supabase's own email (custom SMTP with the forum's
   Gmail app password) and verifyOtp({type:'signup'}). The "Confirm signup"
   template includes {{ .Token }}, so the email carries the 6-digit code.
   No separate backend service is needed. */

/* Shared Supabase auth for the forum static site.
   Uses ONLY the public publishable key, which Supabase designs to be
   embedded in frontend code. No secret/service_role key is used here. */
(function () {
  var SUPABASE_URL = 'https://krhywqdbiumqvlxhgwin.supabase.co';
  var SUPABASE_KEY = 'sb_publishable_7zeeu5HVD_IumeslQ9jkMA_4rSNObqh';
  if (!window.supabase) return; /* CDN failed to load; pages show their own error text */
  var client = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
  window.forumAuth = client; /* shared client for login.html / verify.html */
  window.forumMeId = null; /* id of the signed-in user, for author-only UI (e.g. post delete) */
  window.forumIsAdmin = false; /* true once the profile role check resolves (admin-only UI, e.g. ban from posting) */
  window.forumAdminPromise = Promise.resolve(false); /* resolves true when the signed-in user is an admin */
  var _adminFor = null;
  function loadAdminFlag(user) {
    if (!user || !user.id) { window.forumIsAdmin = false; window.forumAdminPromise = Promise.resolve(false); return; }
    if (_adminFor === user.id && window.forumAdminPromise) return;
    _adminFor = user.id;
    window.forumAdminPromise = (async function () {
      try {
        var r = await client.from('profiles').select('role').eq('id', user.id).maybeSingle();
        window.forumIsAdmin = !!(r.data && r.data.role === 'admin');
      } catch (e) { window.forumIsAdmin = false; }
      return window.forumIsAdmin;
    })();
  }

  /* Mobile header: the injected #auth-area chip (name + logout) overlaps the
     absolutely-centred logo on narrow screens — hide it there. Logout stays
     available from Settings (red button). */
  if (!document.getElementById('auth-area-css')) {
    var st = document.createElement('style');
    st.id = 'auth-area-css';
    st.textContent = '@media(max-width:820px){#auth-area{display:none!important}}';
    document.head.appendChild(st);
  }

  /* Real notifications: insert a row addressed to another user.
     o = {userId, type, postId, commentId}. Never throws — a failed
     notification must never break the action that triggered it. */
  window.notifyUser = async function (o) {
    try {
      if (!window.forumAuth || !o || !o.userId || !o.type) return;
      var s = await client.auth.getSession();
      var me = s && s.data && s.data.session && s.data.session.user;
      if (!me || o.userId === me.id) return;
      if (o.type === 'like') {
        var q = client.from('notifications').select('id')
          .eq('user_id', o.userId).eq('actor_id', me.id).eq('type', 'like')
          .eq('post_id', o.postId || null).eq('is_read', false);
        if (o.commentId) q = q.eq('comment_id', o.commentId);
        var ex = await q.limit(1);
        if (!ex.error && ex.data && ex.data.length) return;
      }
      await client.from('notifications').insert({
        user_id: o.userId, actor_id: me.id, type: o.type,
        post_id: o.postId || null, comment_id: o.commentId || null, is_read: false
      });
    } catch (e) {}
  };

  function isAr() { return (document.documentElement.getAttribute('lang') || 'ar') !== 'en'; }

  function renderHeader(session) {
    var loginBtn = document.querySelector('[data-k="login"]');
    if (!loginBtn || document.getElementById('auth-area')) return;
    var user = session && session.user;
    if (!user) return; /* logged out: keep the original login button */
    var name = (user.user_metadata && user.user_metadata.display_name) ||
      (user.email || '').split('@')[0] || '';
    var wrap = document.createElement('span');
    wrap.id = 'auth-area';
    wrap.style.cssText = 'display:inline-flex;align-items:center;gap:8px;min-width:0;flex:none';
    var nm = document.createElement('span');
    nm.id = 'auth-name';
    nm.textContent = name;
    nm.style.cssText = 'color:#f0cd6e;font-weight:800;font-size:14px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:110px';
    var out = document.createElement('button');
    out.id = 'auth-logout';
    out.className = 'btn gold';
    out.type = 'button';
    out.style.width = 'auto';
    out.textContent = isAr() ? 'تسجيل الخروج' : 'Log out';
    out.onclick = function () {
      client.auth.signOut().then(function () { location.reload(); });
    };
    wrap.appendChild(nm);
    wrap.appendChild(out);
    loginBtn.replaceWith(wrap);
  }

  function applyLogoutLabel() {
    var out = document.getElementById('auth-logout');
    if (out) out.textContent = isAr() ? 'تسجيل الخروج' : 'Log out';
  }

  /* Self-heal missing profiles: some accounts were created (email-code flow)
     without a profiles row, and posts.author_id / messages.sender_id FK to
     profiles(id) — those accounts silently failed every post/message insert.
     Upsert the row from user_metadata on login (same upsert the verify flow
     uses), so the account can post and message immediately. Never throws. */
  var _epDone = {}, _epBusy = {};
  window.ensureProfile = async function (user) {
    if (!user || !user.id) return false;
    if (_epDone[user.id]) return true;
    if (_epBusy[user.id]) return _epBusy[user.id];
    _epBusy[user.id] = (async function () {
      try {
        var r = await client.from('profiles').select('id').eq('id', user.id).maybeSingle();
        if (r.data) { _epDone[user.id] = true; return true; }
        var md = user.user_metadata || {};
        var up = await client.from('profiles').upsert({ id: user.id, display_name: md.display_name || (user.email || '').split('@')[0] || '', university: md.university || null, major: md.major || null, academic_year: md.academic_year || null }, { onConflict: 'id' });
        if (!up.error) { _epDone[user.id] = true; return true; }
        return false;
      } catch (e) { return false; }
    })();
    return _epBusy[user.id];
  };

  client.auth.getSession().then(function (res) {
    if (res && res.data && res.data.session) { window.forumMeId = res.data.session.user.id; loadAdminFlag(res.data.session.user); renderHeader(res.data.session); window.ensureProfile(res.data.session.user); }
  });
  client.auth.onAuthStateChange(function (_event, session) {
    if (session) { window.forumMeId = session.user.id; loadAdminFlag(session.user); renderHeader(session); window.ensureProfile(session.user); }
    else { window.forumMeId = null; window.forumIsAdmin = false; _adminFor = null; window.forumAdminPromise = Promise.resolve(false); }
  });
  /* Keep the logout label in sync when the page toggles ar/en. */
  if (window.MutationObserver) {
    new MutationObserver(function () { applyLogoutLabel(); })
      .observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
  }
})();
