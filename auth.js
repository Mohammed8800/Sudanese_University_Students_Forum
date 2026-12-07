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

  client.auth.getSession().then(function (res) {
    if (res && res.data && res.data.session) renderHeader(res.data.session);
  });
  client.auth.onAuthStateChange(function (_event, session) {
    if (session) renderHeader(session);
  });
  /* Keep the logout label in sync when the page toggles ar/en. */
  if (window.MutationObserver) {
    new MutationObserver(function () { applyLogoutLabel(); })
      .observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
  }
})();
