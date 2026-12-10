/* Shared post card (used by saved.html): same design as the feed card in forum.html.
   Injects the card CSS (saved.html has no .card/.post rules of its own). */
(function () {
  var css = '.card{background:var(--card);border-radius:20px;box-shadow:0 4px 16px #0b1f3f14}' +
    '.post{padding:18px;margin-bottom:14px}' +
    '.post h3{margin:14px 0 6px;font-size:18px;line-height:1.6}' +
    '.post h3 a{color:var(--navy);text-decoration:none}' +
    '.post p.b{line-height:1.9;color:#39435a;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}' +
    '.who{display:flex;align-items:center;gap:12px}' +
    '.who a.n{font-weight:800;color:var(--navy);text-decoration:none}' +
    '.who a.n:hover{color:var(--gold)}' +
    '.who small{display:block;color:var(--mut)}' +
    '.tag{margin-inline-start:auto;font-size:12.5px;font-weight:700;color:var(--navy2);background:#fff8e1;border:1px solid var(--gold2);border-radius:999px;padding:4px 12px;text-decoration:none;white-space:nowrap}' +
    '.sm{display:flex;align-items:center;gap:14px;margin-top:12px;min-height:22px;color:var(--mut);font-size:13px}' +
    '.sm a{color:var(--mut);text-decoration:none}' +
    '.acts{display:flex;gap:8px;margin-top:10px;padding-top:10px;border-top:1px solid #eef0f5}' +
    '.act{flex:1;justify-content:center;border:1.5px solid #dde1ec;background:#fafbfe;color:var(--navy);font:inherit;font-weight:700;font-size:13.5px;height:40px;border-radius:999px;padding:0 10px;cursor:pointer;display:inline-flex;align-items:center;gap:7px;text-decoration:none}' +
    '.g{flex:1}' +
    '@media(max-width:640px){.act{font-size:12.5px;padding:0 6px}}';
  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  var SEC = { eng: ['الهندسة والتكنولوجيا', 'Engineering & Technology'], med: ['الطب والعلوم الصحية', 'Medicine & Health Sciences'], sci: ['العلوم', 'Sciences'], cs: ['الحاسوب وتقانة المعلومات', 'Computing & IT'], bus: ['الدراسات التجارية والإدارة', 'Business & Management'], law: ['القانون', 'Law'], art: ['الآداب واللغات', 'Arts & Languages'], edu: ['التربية', 'Education'], agr: ['الزراعة والموارد الطبيعية', 'Agriculture & Natural Resources'], media: ['الفنون والإعلام', 'Arts & Media'], help: ['المساعدة الدراسية', 'Study Help'], mkt: ['بيع وشراء', 'Buy & Sell'], lost: ['المفقودات والموجودات', 'Lost & Found'], club: ['الأنشطة والنوادي', 'Activities & Clubs'], jobs: ['وظائف ودوام جزئي', 'Jobs & Part-time'], life: ['الحياة الجامعية', 'Campus Life'] };
  var isUUID = function (s) { return typeof s === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(s); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var anm = function (x, L) { return x.an || (isUUID(x.u) ? '' : nm(x.u, L)); };
  var cardAv = function (p, s) {
    if (p.au) {
      if (p.au.indexOf('http') === 0) return '<span class="av2" style="width:' + s + 'px;height:' + s + 'px"><img src="' + esc(p.au) + '" alt=""></span>';
      return '<span class="av2" style="width:' + s + 'px;height:' + s + 'px;font-size:' + Math.round(s * 0.42) + 'px">' + esc(p.au) + '</span>';
    }
    return AV(p.u, s);
  };

  /* In-memory reactions for this page (sample posts keep local state; real posts use Supabase). */
  window.SAVED_MY = window.SAVED_MY || {};
  var MY = DB.get('rx', {});
  var setMy = function (id, k) { if (k) MY[id] = k; else delete MY[id]; DB.set('rx', MY); };

  window.postCard = function (id, L, opts) {
    var p = POSTS[id]; if (!p) return '';
    var i = L == 'ar' ? 0 : 1, key = 'p' + id, s = SEC[p.s], tc = (p.cc != null ? p.cc : totalComments(p));
    var t = postTitle(p, i), hasTitle = (p.t[i] || '').trim() !== '';
    var pfx = (opts && opts.pfx) || 'v';
    return '<article class="card post"><div class="who"><a href="profile.html?u=' + p.u + '">' + cardAv(p, 46) + '</a><div><a class="n" href="profile.html?u=' + p.u + '">' + esc(anm(p, L)) + '</a><small>' + (p.d ? p.d[i] : '') + '</small></div>' + (s ? '<a class="tag" href="section.html?s=' + p.s + '">' + s[i] + '</a>' : '') + '</div>' + (hasTitle ? '<h3><a href="post.html?p=' + id + '">' + esc(p.t[i]) + '</a></h3>' : '') + '<p class="b" style="' + (hasTitle ? '' : 'margin-top:12px;font-size:16.5px;color:var(--txt);-webkit-line-clamp:6') + '">' + safeHTML(p.b[i]) + '</p>' + mediaHTML(p.m, pfx + id, t) + '<div class="sm">' + rxSum(p.r, window.SAVED_MY[key] || MY[key], key) + '<span class="g"></span><a href="post.html?p=' + id + '">' + tc + ' ' + (L == 'ar' ? 'تعليق' : 'comments') + '</a>' + (p.sh ? '<span>' + p.sh + ' ' + (L == 'ar' ? 'مشاركة' : 'shares') + '</span>' : '') + '</div><div class="acts">' + rxBtn(key, window.SAVED_MY[key] || MY[key], L) + '<a class="act" href="post.html?p=' + id + '">' + ic('comment', 19) + (L == 'ar' ? 'تعليق' : 'Comment') + '</a></div></article>';
  };

  /* Bind reactions inside a rendered card list (same pattern as forum.html bindRx + setRx). */
  window.bindCards = function (root, langFn, cb) {
    if (root._bc) return; root._bc = 1;
    var setRx = function (key, k) {
      var pid = key.slice(1);
      if (!isUUID(pid)) { setMy(key, k); if (cb) cb(); return; }
      if (!window.forumAuth) return;
      (async function () {
        try {
          var s = await window.forumAuth.auth.getSession();
          var me = s.data && s.data.session && s.data.session.user;
          if (!me) { location.href = 'login.html'; return; }
          if (k) await window.forumAuth.from('post_likes').upsert({ post_id: pid, user_id: me.id, reaction_type: k });
          else await window.forumAuth.from('post_likes').delete().eq('post_id', pid).eq('user_id', me.id);
        } catch (e) { return; }
        if (k) window.SAVED_MY[key] = k; else delete window.SAVED_MY[key];
        if (cb) cb();
      })();
    };
    bindRx(root, function (id) { return window.SAVED_MY[id] || MY[id]; }, setRx);
  };
})();
