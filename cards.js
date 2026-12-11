/* Shared post card + section catalogue (needs ui.js, social.js, media.js, posts.js).
   Design: window.SECS, .pcard markup/CSS, share + save buttons, o.noTag/o.pfx, bindCards(root, L, rerender).
   Live wiring re-applied: cardAv (real author photos), anm (real author names for UUID posts),
   real reaction persistence (sample ids -> local DB 'rx'; UUID ids -> Supabase post_likes). */
(function () {
  window.SECS = [
    ['eng', 'الهندسة والتكنولوجيا', 'Engineering & Technology', '#2563eb', 'M4 20h16M6 20V10l6-5 6 5v10M10 20v-5h4v5'],
    ['med', 'الطب والعلوم الصحية', 'Medicine & Health Sciences', '#dc2626', 'M12 5v14M5 12h14'],
    ['sci', 'العلوم', 'Sciences', '#059669', 'M9 3h6M10 3v6l-5 9a2 2 0 002 3h10a2 2 0 002-3l-5-9V3'],
    ['cs', 'الحاسوب وتقانة المعلومات', 'Computing & IT', '#7c3aed', 'M3 5h18v11H3zM8 20h8M12 16v4'],
    ['bus', 'الدراسات التجارية والإدارة', 'Business & Management', '#d97706', 'M4 20V10M10 20V4M16 20v-8M22 20H2'],
    ['law', 'القانون', 'Law', '#475569', 'M12 3v18M5 7h14M5 7l-3 7a3 3 0 006 0zM19 7l-3 7a3 3 0 006 0z'],
    ['art', 'الآداب واللغات', 'Arts & Languages', '#db2777', 'M4 5h7a3 3 0 013 3v12a2 2 0 00-2-2H4zM20 5h-7'],
    ['edu', 'التربية', 'Education', '#0891b2', 'M2 9l10-5 10 5-10 5zM6 11v5c3 3 9 3 12 0v-5'],
    ['agr', 'الزراعة والموارد الطبيعية', 'Agriculture & Natural Resources', '#65a30d', 'M12 21V10M12 10C12 5 8 4 5 4c0 4 3 6 7 6zM12 13c0-4 3-5 7-5 0 4-3 6-7 5'],
    ['media', 'الفنون والإعلام', 'Arts & Media', '#ea580c', 'M3 7h13v10H3zM16 10l5-3v10l-5-3'],
    ['help', 'المساعدة الدراسية', 'Study Help', '#0d9488', 'M9 9a3 3 0 116 0c0 2-3 2-3 5M12 18v.5'],
    ['mkt', 'بيع وشراء', 'Buy & Sell', '#ca8a04', 'M3 4h3l2 11h10l2-8H7M10 20h.5M17 20h.5'],
    ['lost', 'المفقودات والموجودات', 'Lost & Found', '#9333ea', 'M11 4a7 7 0 100 14 7 7 0 000-14zM21 21l-5-5'],
    ['club', 'الأنشطة والنوادي', 'Activities & Clubs', '#e11d48', 'M12 3l2.800 6 6.200.7-4.600 4.300 1.300 6.200L12 17l-5.700 3.200 1.300-6.200L3 9.700 9.200 9z'],
    ['jobs', 'وظائف ودوام جزئي', 'Jobs & Part-time', '#1d4ed8', 'M3 8h18v12H3zM9 8V5h6v3'],
    ['life', 'الحياة الجامعية', 'Campus Life', '#16a34a', 'M4 5h16v11H9l-5 4z'],
    ['other', 'أخرى', 'Other', '#64748b', 'M5 12h.01M12 12h.01M19 12h.01']
  ];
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

  window.postCard = function (id, L, o) {
    o = o || {};
    var p = POSTS[id]; if (!p) return '';
    var i = L == 'en' ? 1 : 0, key = 'p' + id, sv = isSaved(id),
      s = SECS.filter(function (x) { return x[0] == p.s; })[0] || [p.s, p.s, p.s], tc = (p.cc != null ? p.cc : totalComments(p)), ttl = (p.t[i] || '').trim(), mine = window.SAVED_MY[key] || MY[key],
      isMine = !!(window.forumMeId && isUUID(p.u) && p.u === window.forumMeId);
    var T = L == 'en' ? { c: 'Comment', sh: 'Share', cm: 'comments', shr: 'shares', sv: 'Save', dl: 'Saved on this device only' } : { c: 'تعليق', sh: 'مشاركة', cm: 'تعليق', shr: 'مشاركة', sv: 'حفظ', dl: 'محفوظ في جهازك فقط' };
    return '<article class="pcard"><div class="pw"><a href="profile.html?u=' + p.u + '">' + cardAv(p, 46) + '</a><div><a class="pn" href="profile.html?u=' + p.u + '">' + esc(anm(p, L)) + '</a><small>' + (p.d ? p.d[i] : '') + '</small></div>' +
      (o.noTag ? '' : '<a class="ptag" href="section.html?s=' + p.s + '">' + s[i + 1] + '</a>') + window.postMenuHTML(id, L, sv, isMine, p.u, !!window.forumIsAdmin) + '</div>' +
      (p.local ? '<div style="margin-top:10px;display:inline-block;font-size:12px;font-weight:700;color:#92400e;background:#fef3c7;border:1px solid #f0cd6e;border-radius:999px;padding:4px 12px">' + T.dl + '</div>' : '') +
      (ttl ? '<h3><a href="post.html?p=' + id + '">' + esc(p.t[i]) + '</a></h3>' : '') +
      '<p class="pb" style="' + (ttl ? '' : 'margin-top:12px;font-size:16.5px;color:var(--txt,#1b2437);-webkit-line-clamp:6') + '">' + safeHTML(p.b[i]) + '</p>' + mediaHTML(p.m, 'c' + (o.pfx || '') + id, postTitle(p, i)) +
      '<div class="psm">' + rxSum(p.r, mine, key) + '<span class="g"></span><a href="post.html?p=' + id + '">' + tc + ' ' + (L=='en'?(tc===1?'comment':'comments'):(tc===1?'تعليق':tc===2?'تعليقان':'تعليقات')) + '</a>' + (p.sh ? '<span>' + p.sh + ' ' + (L=='en'?(p.sh===1?'share':'shares'):(p.sh===1?'مشاركة':p.sh===2?'مشاركتان':'مشاركات')) + '</span>' : '') + '</div>' +
      '<div class="pac">' + rxBtn(key, mine, L) + '<a class="act" href="post.html?p=' + id + '">' + ic('comment', 19) + T.c + '</a><button class="act" data-sh="' + id + '">' + ic('share', 19) + T.sh + '</button></div></article>';
  };
  /* wire share / save / reactors / reactions / media inside a container */
  window.bindCards = function (root, L, rerender) {
    if (root._bc) return; root._bc = 1;
    var MYget = function (id) { return window.SAVED_MY[id] || MY[id]; };
    var setRx = function (key, k) {
      var pid = key.slice(1);
      if (!isUUID(pid)) { setMy(key, k); if (rerender) rerender(); return; }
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
        if (rerender) rerender();
      })();
    };
    root.addEventListener('click', function (e) {
      var b, lang = L();
      if ((b = e.target.closest('[data-rxs]'))) { var id = b.dataset.rxs; showReactors(id.slice(1), lang, null, parseInt((b.querySelector('b') || {}).textContent, 10) || 0, { onRemoved: function () { delete window.SAVED_MY[id]; setMy(id, null); if (rerender) rerender(); } }); return; }
      if ((b = e.target.closest('[data-sh]'))) { var pid = b.dataset.sh; openShare({ id: pid, t: postTitle(POSTS[pid], lang == 'en' ? 1 : 0), L: lang, onShared: rerender }); return; }
      if ((b = e.target.closest('[data-mn]'))) { var m = b.closest('.cmn'), o = m.classList.contains('open'); document.querySelectorAll('.cmn.open').forEach(function (x) { x.classList.remove('open'); }); if (!o) m.classList.add('open'); return; }
      if ((b = e.target.closest('[data-cpl]'))) { copyText(postUrl(b.dataset.cpl), lang); document.querySelectorAll('.cmn.open').forEach(function (x) { x.classList.remove('open'); }); return; }
      if ((b = e.target.closest('[data-svm]'))) { toggleSaved(b.dataset.svm); document.querySelectorAll('.cmn.open').forEach(function (x) { x.classList.remove('open'); }); rerender(); return; }
      if ((b = e.target.closest('[data-rep]'))) { document.querySelectorAll('.cmn.open').forEach(function (x) { x.classList.remove('open'); }); openPostReport(b.dataset.rep, lang); return; }
      if ((b = e.target.closest('[data-hide]'))) { var hpid = b.dataset.hide, hcard = b.closest('.pcard'); document.querySelectorAll('.cmn.open').forEach(function (x) { x.classList.remove('open'); }); var ht = POSTS[hpid] ? postTitle(POSTS[hpid], lang == 'en' ? 1 : 0) : ''; window.hidePost(hpid, ht); if (hcard) hcard.remove(); if (window.toastAction) window.toastAction(lang == 'en' ? 'Post hidden' : 'تم إخفاء المنشور', lang == 'en' ? 'Undo' : 'تراجع', function () { window.unhidePost(hpid); if (rerender) rerender(); }); else if (window.toast) window.toast(lang == 'en' ? 'Post hidden' : 'تم إخفاء المنشور'); if (rerender) rerender(); return; }
      if ((b = e.target.closest('[data-blk]'))) { var buid = b.dataset.blk, bpid = b.dataset.blkpid, bname = POSTS[bpid] ? (POSTS[bpid].an || '') : ''; document.querySelectorAll('.cmn.open').forEach(function (x) { x.classList.remove('open'); }); window.confirmBlockUser(bname, lang, function (ok) { if (!ok) return; window.blockUserById(buid).then(function () { if (window.toast) window.toast(lang == 'en' ? 'User blocked' : 'تم حظر المستخدم'); if (rerender) rerender(); }).catch(function () { if (window.toast) window.toast(lang == 'en' ? 'Could not block the user, please try again later' : 'تعذّر حظر المستخدم، حاول لاحقاً'); }); }); return; }
      if ((b = e.target.closest('[data-ban]'))) { var auid = b.dataset.ban, apid = b.dataset.banpid, aname = POSTS[apid] ? (POSTS[apid].an || '') : ''; document.querySelectorAll('.cmn.open').forEach(function (x) { x.classList.remove('open'); }); window.confirmBanUser(aname, true, lang, function (ok) { if (!ok) return; window.banUserFromPosting(auid, true).then(function () { if (window.toast) window.toast(lang == 'en' ? 'User banned from posting' : 'تم حظر المستخدم من النشر'); if (rerender) rerender(); }).catch(function () { if (window.toast) window.toast(lang == 'en' ? 'Could not ban the user — the ban update is not ready yet, please try again later' : 'تعذّر حظر المستخدم من النشر، حاول لاحقاً'); }); }); return; }
      if ((b = e.target.closest('[data-pdel]'))) { var pid = b.dataset.pdel, card = b.closest('.pcard'); document.querySelectorAll('.cmn.open').forEach(function (x) { x.classList.remove('open'); }); window.confirmDeletePost(pid, lang, function (ok, err) { if (!ok) { if (window.toast) window.toast(err && err.message ? String(err.message).slice(0, 120) : (lang == 'en' ? 'Could not delete the post, please try again later' : 'تعذّر حذف المنشور، حاول لاحقاً')); return; } if (card) card.remove(); if (window.toast) window.toast(lang == 'en' ? 'Post deleted permanently' : 'تم حذف المنشور نهائياً'); if (rerender) rerender(); }); return; }
    });
    bindRx(root, MYget, setRx);
    bindMedia(root);
  };
  var css = '.pcard{background:#fff;border-radius:20px;box-shadow:0 4px 16px #0b1f3f14;padding:18px;margin-bottom:14px}.pcard .pw{display:flex;align-items:center;gap:12px}.pcard .pn{font-weight:800;color:#0b1f3f;text-decoration:none}.pcard .pn:hover{color:#d4a533}.pcard .pw small{display:block;color:#6b7488}' +
    '.pcard .ptag{margin-inline-start:auto;font-size:12.5px;font-weight:700;color:#16315f;background:#fff8e1;border:1px solid #f0cd6e;border-radius:999px;padding:4px 12px;text-decoration:none;white-space:nowrap}' +
    '.pcard h3{margin:14px 0 6px;font-size:18px;line-height:1.6}.pcard h3 a{color:#0b1f3f;text-decoration:none}.pcard h3 a:hover{color:#d4a533}' +
    '.pcard .pb{line-height:1.9;color:#39435a;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}' +
    '.pcard .psm{display:flex;align-items:center;gap:14px;margin-top:12px;min-height:22px;color:#6b7488;font-size:13px}.pcard .psm .g{flex:1}.pcard .psm a{color:#6b7488;text-decoration:none}' +
    '.pcard .pac{display:flex;gap:8px;margin-top:10px;padding-top:10px;border-top:1px solid #eef0f5}.pcard .act{flex:1;justify-content:center;border:1.5px solid #dde1ec;background:#fafbfe;color:#0b1f3f;font:700 13.5px Tajawal,Poppins,sans-serif;height:40px;border-radius:999px;padding:0 10px;cursor:pointer;display:inline-flex;align-items:center;gap:7px;text-decoration:none}.pcard .act:hover{background:#fff8e1}' +
    '.pcard .pac .rxw{flex:1;display:flex}.pcard .pac .rxb{flex:1;justify-content:center;height:40px}' +
    '@media(max-width:640px){.pcard{padding:14px}.pcard h3{font-size:16.5px}.pcard .act{font-size:12.5px;padding:0 6px}}';
  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
})();
