/* ============================================================
   Stories «القصص» v1 — Sudanese University Students Forum
   Loaded by forum.html after auth.js. Self-contained: injects
   its own CSS, reads language from <html lang> (forumLang),
   re-renders on language toggle via MutationObserver.

   Data (migration forum-pages-stories-20261211.sql):
     stories         id, author_id, kind image/video/text,
                     media_url, caption, bg_color,
                     created_at, expires_at (+24h)
     story_views     story_id + viewer_id (PK), viewed_at
     story_reactions story_id + user_id (PK), emoji
     reports.story_id for story reports (never the assistant)
   Media uploads to post-media/stories/<uid>/… with XHR progress.
   Expired stories are filtered by RLS + client; storage files
   are left for the weekly storage-cleanup policy.
   ============================================================ */
(function () {
  'use strict';

  var ASSISTANT_ID = '9f4f927e-5f90-4e3b-95b9-7388a8ba6e11';
  var IMG_MS = 5000, TEXT_MS = 5000;
  var MAX_VIDEO_S = 30, MAX_VIDEO_B = 20 * 1024 * 1024;
  var MAX_IMAGE_B = 10 * 1024 * 1024, MAX_CAPTION = 500;
  var EMOJIS = ['❤️', '😂', '😮', '👏', '🔥'];
  var BG_COLORS = ['#0b1f3f', '#16315f', '#d4a533', '#f5ecd7', '#0d9488', '#7c3aed', '#db2777', '#111827'];

  var T = {
    ar: {
      myStory: 'قصتي', addStory: 'أضف قصة', stories: 'القصص',
      create: 'إنشاء قصة', fromGallery: 'صورة أو فيديو من المعرض',
      textStory: 'قصة نصية', writeHere: 'اكتب قصتك هنا…',
      captionPh: 'أضف تعليقاً (اختياري)…', publish: 'نشر القصة',
      publishing: 'جارٍ النشر…', uploading: 'جارٍ الرفع',
      published: 'تم نشر قصتك', publishFail: 'تعذّر نشر القصة، حاول لاحقاً',
      tooBigVideo: 'الفيديو أكبر من ٢٠ ميغابايت — اختر فيديو أصغر',
      tooLongVideo: 'الفيديو أطول من ٣٠ ثانية — اختر مقطعاً أقصر',
      tooBigImage: 'الصورة أكبر من ١٠ ميغابايت — اختر صورة أصغر',
      badFile: 'اختر صورة أو فيديو فقط', emptyText: 'اكتب نصاً أولاً',
      dragHint: 'اسحب الصورة لتحريكها', zoom: 'تكبير',
      viewers: 'المشاهدون', noViewers: 'لا مشاهدات بعد',
      deleteStory: 'حذف القصة', confirmDelete: 'تأكيد الحذف؟',
      deleted: 'تم حذف القصة', deleteFail: 'تعذّر حذف القصة',
      replyPh: 'رد على القصة…', replySent: 'تم إرسال ردك',
      replyFail: 'تعذّر إرسال الرد', replyPrefix: 'رد على قصتك: ',
      report: 'الإبلاغ عن القصة', rr1: 'محتوى غير لائق',
      rr2: 'بريد مزعج أو إعلان', rr3: 'مضايقة أو إساءة',
      rr4: 'معلومات خاطئة أو مضللة', rr5: 'أخرى',
      sendReport: 'إرسال البلاغ', reported: 'تم إرسال البلاغ، سنراجعه قريباً',
      reportFail: 'تعذّر إرسال البلاغ، حاول لاحقاً',
      login: 'سجّل دخولك أولاً', you: 'أنت', student: 'طالب',
      now: 'الآن', min: 'د', hour: 'س', reacted: 'تم إرسال تفاعلك',
      blockedDm: 'لا يمكن مراسلة هذا المستخدم', close: 'إغلاق',
      friendsOnly: 'الرد على القصص للأصدقاء فقط', addFriend: 'إضافة صديق',
      reqSent: 'تم إرسال الطلب', confirmFriend: 'تأكيد الصداقة',
      friendsNow: 'أصبحتما صديقين', addFail: 'تعذّر إرسال الطلب، حاول لاحقاً'
    },
    en: {
      myStory: 'My story', addStory: 'Add story', stories: 'Stories',
      create: 'Create story', fromGallery: 'Photo or video from gallery',
      textStory: 'Text story', writeHere: 'Write your story here…',
      captionPh: 'Add a caption (optional)…', publish: 'Publish story',
      publishing: 'Publishing…', uploading: 'Uploading',
      published: 'Your story is live', publishFail: 'Could not publish the story, try again later',
      tooBigVideo: 'Video is over 20 MB — pick a smaller video',
      tooLongVideo: 'Video is over 30 seconds — pick a shorter clip',
      tooBigImage: 'Image is over 10 MB — pick a smaller image',
      badFile: 'Pick an image or a video only', emptyText: 'Write some text first',
      dragHint: 'Drag the image to reposition', zoom: 'Zoom',
      viewers: 'Viewers', noViewers: 'No views yet',
      deleteStory: 'Delete story', confirmDelete: 'Confirm delete?',
      deleted: 'Story deleted', deleteFail: 'Could not delete the story',
      replyPh: 'Reply to story…', replySent: 'Reply sent',
      replyFail: 'Could not send the reply', replyPrefix: 'Reply to your story: ',
      report: 'Report story', rr1: 'Inappropriate content',
      rr2: 'Spam or advertisement', rr3: 'Harassment or abuse',
      rr4: 'False or misleading information', rr5: 'Other',
      sendReport: 'Send report', reported: 'Report sent, we will review it soon',
      reportFail: 'Could not send the report, please try again later',
      login: 'Please sign in first', you: 'You', student: 'Student',
      now: 'Now', min: 'm', hour: 'h', reacted: 'Reaction sent',
      blockedDm: 'You cannot message this user', close: 'Close',
      friendsOnly: 'Story replies are for friends only', addFriend: 'Add friend',
      reqSent: 'Request sent', confirmFriend: 'Confirm friendship',
      friendsNow: 'You are now friends', addFail: 'Could not send the request, try again later'
    }
  };

  function L() { return document.documentElement.lang === 'en' ? 'en' : 'ar'; }
  function t() { return T[L()]; }
  function esc(v) {
    return String(v == null ? '' : v).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }
  function toast(m) { if (window.toast) window.toast(m); }
  function ago(iso) {
    var ms = Date.now() - new Date(iso).getTime();
    var m = Math.max(0, Math.floor(ms / 60000)), h = Math.floor(m / 60);
    if (m < 1) return t().now;
    if (m < 60) return m + t().min;
    return h + t().hour;
  }
  function firstName(n) { return String(n || '').trim().split(/\s+/)[0] || t().student; }

  /* ---------- CSS ---------- */
  var css = ''
    + '.stbar{display:flex;gap:14px;overflow-x:auto;padding:14px 14px 10px;margin-bottom:14px;scrollbar-width:none}'
    + '.stbar.stbarempty{padding:10px 14px 6px}'
    + '.stbar.stbarempty .string{width:52px;height:52px}'
    + '.stbar::-webkit-scrollbar{display:none}'
    + '.stit{flex:none;width:66px;background:none;border:0;cursor:pointer;font:inherit;padding:0;text-align:center}'
    + '.string{display:block;width:62px;height:62px;border-radius:50%;padding:3px;margin:auto;background:#cbd2e0;position:relative}'
    + '.string.unseen{background:conic-gradient(from 210deg,#d4a533,#f0cd6e,#b8860b,#d4a533)}'
    + '.string .in{width:100%;height:100%;border-radius:50%;border:2.5px solid #fff;overflow:hidden;background:#16315f;color:#f0cd6e;display:grid;place-items:center;font-weight:800;font-size:22px}'
    + '.string .in img{width:100%;height:100%;object-fit:cover;display:block}'
    + '.stplus{position:absolute;bottom:-1px;inset-inline-end:-1px;width:22px;height:22px;border-radius:50%;background:#d4a533;color:#0b1f3f;border:2.5px solid #fff;display:grid;place-items:center;font:800 15px/1 sans-serif}'
    + '.stnm{display:block;margin-top:5px;font-size:12px;font-weight:700;color:#1b2437;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
    /* viewer */
    + '.stv{position:fixed;inset:0;background:#000;z-index:300;display:flex;flex-direction:column;user-select:none;-webkit-user-select:none;touch-action:pan-y}'
    + '.stv-media{position:absolute;inset:0;display:grid;place-items:center;overflow:hidden}'
    + '.stv-media img,.stv-media video{width:100%;height:100%;object-fit:cover}'
    + '.stv-text{position:absolute;inset:0;display:grid;place-items:center;padding:84px 28px;text-align:center;color:#fff;font-weight:800;line-height:1.7;white-space:pre-wrap;word-break:break-word}'
    + '.stv-cap{position:absolute;left:0;right:0;bottom:118px;padding:10px 20px;text-align:center;color:#fff;font-weight:700;font-size:16px;line-height:1.7;text-shadow:0 1px 8px #000;pointer-events:none}'
    + '.stv-top{position:relative;z-index:3;padding:calc(10px + env(safe-area-inset-top)) 12px 0;background:linear-gradient(#000a,transparent)}'
    + '.stv-segs{display:flex;gap:4px;margin-bottom:10px}'
    + '.stv-seg{flex:1;height:3px;border-radius:3px;background:#ffffff55;overflow:hidden}'
    + '.stv-seg i{display:block;height:100%;width:0;background:#fff;border-radius:3px}'
    + '.stv-head{display:flex;align-items:center;gap:10px;color:#fff}'
    + '.stv-head .av{width:40px;height:40px;border-radius:50%;overflow:hidden;background:#16315f;color:#f0cd6e;display:grid;place-items:center;font-weight:800;flex:none;border:2px solid #d4a533}'
    + '.stv-head .av img{width:100%;height:100%;object-fit:cover}'
    + '.stv-head b{font-size:15px}.stv-head small{color:#ffffffcc;font-size:12.5px}'
    + '.stv-x{margin-inline-start:auto;width:38px;height:38px;border-radius:50%;border:0;background:#ffffff26;color:#fff;font-size:18px;cursor:pointer;flex:none}'
    + '.stv-bot{position:relative;z-index:3;margin-top:auto;padding:10px 12px calc(12px + env(safe-area-inset-bottom));background:linear-gradient(transparent,#000b)}'
    + '.stv-rx{display:flex;gap:6px;justify-content:center;margin-bottom:10px}'
    + '.stv-rx button{width:46px;height:46px;border-radius:50%;border:0;background:#ffffff26;font-size:23px;cursor:pointer;transition:transform .15s}'
    + '.stv-rx button:active{transform:scale(1.35)}'
    + '.stv-rx button.on{background:#d4a533;box-shadow:0 0 0 2px #fff inset}'
    + '.stv-reply{display:flex;gap:8px;align-items:center}'
    + '.stv-reply input{flex:1;height:46px;border-radius:999px;border:1.5px solid #ffffff66;background:#00000040;color:#fff;padding:0 18px;font:inherit;font-size:15px;min-width:0}'
    + '.stv-reply input::placeholder{color:#ffffffb3}'
    + '.stv-reply input:focus{outline:none;border-color:#d4a533}'
    + '.stv-send{width:46px;height:46px;border-radius:50%;border:0;background:linear-gradient(135deg,#f0cd6e,#d4a533);color:#0b1f3f;font-size:19px;cursor:pointer;flex:none}'
    + '.stv-fronly{display:flex;gap:10px;align-items:center;justify-content:space-between;min-height:46px;border-radius:999px;border:1.5px solid #ffffff66;background:#00000040;padding:5px;padding-inline-start:18px}'
    + '.stv-fronly span{color:#fff;font-weight:700;font-size:14.5px}'
    + '.stv-fronly button{height:36px;border-radius:999px;border:0;background:linear-gradient(135deg,#f0cd6e,#d4a533);color:#0b1f3f;font:inherit;font-weight:800;font-size:14px;padding:0 18px;cursor:pointer;flex:none}'
    + '.stv-fronly button:disabled{opacity:.6;cursor:default}'
    + '.stv-own{display:flex;gap:8px;align-items:center;justify-content:center}'
    + '.stv-own button{height:46px;border-radius:999px;border:1.5px solid #ffffff66;background:#00000040;color:#fff;font:inherit;font-weight:700;font-size:14.5px;padding:0 20px;cursor:pointer}'
    + '.stv-own button.danger{border-color:#f87171;color:#fca5a5}'
    + '.stv-menu{position:absolute;top:calc(58px + env(safe-area-inset-top));inset-inline-end:12px;z-index:5;background:#fff;border-radius:16px;box-shadow:0 14px 40px #0008;padding:6px;min-width:190px}'
    + '.stv-menu button{display:flex;width:100%;gap:8px;align-items:center;border:0;background:none;font:inherit;font-weight:700;font-size:14.5px;color:#b91c1c;padding:11px 12px;border-radius:10px;cursor:pointer;text-align:start}'
    + '.stv-menu button:hover{background:#fef2f2}'
    /* sheets / create */
    + '.stsheet{position:fixed;inset:0;background:#0b1f3f99;z-index:320;display:grid;place-items:end center}'
    + '.stcard{background:#fff;width:100%;max-width:520px;max-height:92dvh;overflow-y:auto;border-radius:24px 24px 0 0;padding:18px 18px calc(18px + env(safe-area-inset-bottom))}'
    + '@media(min-width:640px){.stsheet{place-items:center;padding:16px}.stcard{border-radius:24px}}'
    + '.stcard h3{color:#0b1f3f;font-size:18px;margin-bottom:14px;display:flex;align-items:center}'
    + '.stcard h3 button{margin-inline-start:auto;width:36px;height:36px;border-radius:50%;border:0;background:#eef0f6;color:#0b1f3f;font-size:16px;cursor:pointer}'
    + '.stopt{display:flex;gap:12px;align-items:center;width:100%;border:1.5px solid #e6e9f2;background:#fafbfe;border-radius:16px;padding:16px;font:inherit;font-weight:800;font-size:15.5px;color:#0b1f3f;cursor:pointer;margin-bottom:10px;text-align:start}'
    + '.stopt:hover{background:#fff8e1;border-color:#f0cd6e}'
    + '.stopt .ic{width:46px;height:46px;border-radius:50%;background:#fff8e1;border:1px solid #f0cd6e;display:grid;place-items:center;font-size:21px;flex:none}'
    + '.stprev{position:relative;width:100%;aspect-ratio:9/16;max-height:56dvh;margin:auto;border-radius:18px;overflow:hidden;background:#0b1f3f;touch-action:none}'
    + '.stprev img,.stprev video{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}'
    + '.stprev .capov{position:absolute;left:0;right:0;bottom:14px;text-align:center;color:#fff;font-weight:700;text-shadow:0 1px 8px #000;padding:0 16px;pointer-events:none}'
    + '.sttextprev{position:absolute;inset:0;display:grid;place-items:center;padding:28px;text-align:center;color:#fff;font-weight:800;line-height:1.7;white-space:pre-wrap;word-break:break-word}'
    + '.stfield{width:100%;border:1.5px solid #dde1ec;border-radius:14px;padding:12px 14px;font:inherit;font-size:15px;margin-top:12px;color:#1b2437;background:#fff}'
    + '.stfield:focus{outline:none;border-color:#d4a533;box-shadow:0 0 0 3px #d4a53333}'
    + '.stcolors{display:flex;gap:10px;margin-top:14px;flex-wrap:wrap}'
    + '.stcolors button{width:42px;height:42px;border-radius:50%;border:3px solid #e6e9f2;cursor:pointer;padding:0}'
    + '.stcolors button.on{border-color:#d4a533;box-shadow:0 0 0 2px #fff,0 0 0 4px #d4a533}'
    + '.strow{display:flex;gap:10px;align-items:center;margin-top:14px;color:#6b7488;font-size:13.5px;font-weight:700}'
    + '.strow input[type=range]{flex:1;accent-color:#d4a533}'
    + '.stpub{width:100%;height:50px;border:0;border-radius:999px;background:linear-gradient(135deg,#f0cd6e,#d4a533);color:#0b1f3f;font:inherit;font-weight:800;font-size:16px;cursor:pointer;margin-top:16px}'
    + '.stpub:disabled{opacity:.55;cursor:default}'
    + '.stprog{height:8px;border-radius:8px;background:#eef0f6;overflow:hidden;margin-top:14px;display:none}'
    + '.stprog i{display:block;height:100%;width:0;background:linear-gradient(90deg,#d4a533,#f0cd6e);transition:width .2s}'
    + '.stvlist{display:flex;flex-direction:column}'
    + '.stvrow{display:flex;gap:12px;align-items:center;padding:10px 2px;border-bottom:1px solid #eef0f5}'
    + '.stvrow:last-child{border:0}'
    + '.stvrow .av{width:44px;height:44px;border-radius:50%;overflow:hidden;background:#16315f;color:#f0cd6e;display:grid;place-items:center;font-weight:800;flex:none}'
    + '.stvrow .av img{width:100%;height:100%;object-fit:cover}'
    + '.stvrow b{color:#0b1f3f}.stvrow small{display:block;color:#6b7488}'
    + '.stvrow .em{margin-inline-start:auto;font-size:22px}'
    + '.stempty{padding:22px;text-align:center;color:#6b7488}';
  var styleEl = document.createElement('style');
  styleEl.id = 'stories-css';
  styleEl.textContent = css;
  document.head.appendChild(styleEl);

  /* ---------- state ---------- */
  var me = null;            /* {id, name, avatar} */
  var groups = [];          /* [{authorId, name, avatar, stories:[], unseen:bool}] bar order */
  var seenSet = {};         /* story_id -> true (my views) */
  var frCache = {};         /* author_id -> friend|none|out|in|blocked */
  var loaded = false;

  function avatarHTML(name, url) {
    if (url) return '<img src="' + esc(url) + '" alt="">';
    return esc((name || '?').trim()[0] || '?');
  }

  async function loadMe() {
    if (!window.forumAuth) return null;
    try {
      var s = await window.forumAuth.auth.getSession();
      var user = s.data && s.data.session && s.data.session.user;
      if (!user) return null;
      var name = '', av = '';
      try {
        var r = await window.forumAuth.from('profiles')
          .select('display_name,avatar_url').eq('id', user.id).maybeSingle();
        if (!r.error && r.data) { name = r.data.display_name || ''; av = r.data.avatar_url || ''; }
      } catch (e) {}
      if (!name) name = (user.user_metadata && user.user_metadata.display_name) ||
        (user.email || '').split('@')[0] || '';
      return { id: user.id, name: name, avatar: av };
    } catch (e) { return null; }
  }

  async function loadStories() {
    groups = []; seenSet = {};
    if (!me || !window.forumAuth) return;
    var nowIso = new Date().toISOString();
    var r = await window.forumAuth.from('stories').select('*')
      .gt('expires_at', nowIso).order('created_at', { ascending: true });
    if (r.error) throw r.error;
    var rows = (r.data || []).filter(function (s) {
      return !(window.isBlockedAuthor && window.isBlockedAuthor(s.author_id));
    });
    var aids = [];
    rows.forEach(function (s) { if (aids.indexOf(s.author_id) < 0) aids.push(s.author_id); });
    var profs = {};
    if (aids.length) {
      var pr = await window.forumAuth.from('profiles')
        .select('id,display_name,avatar_url').in('id', aids);
      (pr.data || []).forEach(function (p) { profs[p.id] = p; });
    }
    try {
      var vr = await window.forumAuth.from('story_views')
        .select('story_id').eq('viewer_id', me.id);
      (vr.data || []).forEach(function (v) { seenSet[v.story_id] = true; });
    } catch (e) {}
    var byAuthor = {};
    rows.forEach(function (s) {
      if (!byAuthor[s.author_id]) {
        var p = profs[s.author_id] || {};
        byAuthor[s.author_id] = {
          authorId: s.author_id,
          name: p.display_name || t().student,
          avatar: p.avatar_url || '',
          stories: [], unseen: false, latest: 0
        };
      }
      byAuthor[s.author_id].stories.push(s);
      byAuthor[s.author_id].latest = Math.max(
        byAuthor[s.author_id].latest, new Date(s.created_at).getTime());
    });
    groups = Object.keys(byAuthor).map(function (k) { return byAuthor[k]; });
    groups.forEach(function (g) {
      g.unseen = g.authorId !== me.id &&
        g.stories.some(function (s) { return !seenSet[s.id]; });
    });
    /* unseen first (newest first), then seen; own group handled in bar */
    groups.sort(function (a, b) {
      if (a.unseen !== b.unseen) return a.unseen ? -1 : 1;
      return b.latest - a.latest;
    });
  }

  /* ---------- bar ---------- */
  function renderBar() {
    var bar = document.getElementById('stories-bar');
    if (!bar) return;
    if (!me) { bar.style.display = 'none'; bar.innerHTML = ''; return; }
    bar.style.display = '';
    bar.className = 'card stbar' + (groups.some(function (g) { return g.authorId !== me.id; }) ? '' : ' stbarempty');
    var own = groups.filter(function (g) { return g.authorId === me.id; })[0];
    var others = groups.filter(function (g) { return g.authorId !== me.id; });
    var html = '<button type="button" class="stit" data-st-own="1" aria-label="' + esc(t().myStory) + '">'
      + '<span class="string' + (own ? ' unseen' : '') + '"><span class="in">'
      + avatarHTML(me.name, me.avatar) + '</span>'
      + '<span class="stplus" data-st-add="1">+</span></span>'
      + '<span class="stnm">' + esc(t().myStory) + '</span></button>';
    html += others.map(function (g) {
      return '<button type="button" class="stit" data-st-author="' + esc(g.authorId) + '">'
        + '<span class="string' + (g.unseen ? ' unseen' : '') + '"><span class="in">'
        + avatarHTML(g.name, g.avatar) + '</span></span>'
        + '<span class="stnm">' + esc(firstName(g.name)) + '</span></button>';
    }).join('');
    bar.innerHTML = html;
    bar.querySelector('[data-st-own]').onclick = function (e) {
      if (e.target.closest('[data-st-add]') || !own) { openCreate(); return; }
      openViewer(me.id);
    };
    bar.querySelectorAll('[data-st-author]').forEach(function (b) {
      b.onclick = function () { openViewer(b.dataset.stAuthor); };
    });
  }

  async function refresh() {
    try {
      if (!me) me = await loadMe();
      if (!me) { renderBar(); return; }
      await loadStories();
      loaded = true;
      renderBar();
    } catch (e) {
      /* stories table not migrated yet / offline: keep bar minimal */
      renderBar();
    }
  }

  /* ---------- upload (XHR progress, like chat) ---------- */
  function uploadXHR(file, ext, onpct) {
    return new Promise(function (resolve, reject) {
      var fa = window.forumAuth;
      var base = (fa && fa.supabaseUrl) || 'https://krhywqdbiumqvlxhgwin.supabase.co';
      var key = (fa && fa.supabaseKey) || 'sb_publishable_7zeeu5HVD_IumeslQ9jkMA_4rSNObqh';
      fa.auth.getSession().then(function (ses) {
        var tok = ses && ses.data && ses.data.session && ses.data.session.access_token;
        var path = 'stories/' + me.id + '/' + Date.now() + '-'
          + Math.random().toString(36).slice(2, 8) + '.' + ext;
        var xhr = new XMLHttpRequest();
        xhr.open('POST', base + '/storage/v1/object/post-media/' + path);
        xhr.setRequestHeader('apikey', key);
        xhr.setRequestHeader('Authorization', 'Bearer ' + (tok || key));
        xhr.setRequestHeader('Content-Type', file.type || 'application/octet-stream');
        xhr.setRequestHeader('x-upsert', 'false');
        xhr.upload.onprogress = function (e) {
          if (e.lengthComputable && onpct) onpct(Math.round(e.loaded / e.total * 100));
        };
        xhr.onload = function () {
          if (xhr.status >= 200 && xhr.status < 300) {
            resolve(base + '/storage/v1/object/public/post-media/' + path);
          } else reject(new Error('upload_' + xhr.status));
        };
        xhr.onerror = function () { reject(new Error('upload_network')); };
        xhr.send(file);
      }).catch(reject);
    });
  }

  /* ---------- create ---------- */
  function sheet(html) {
    closeSheet();
    var o = document.createElement('div');
    o.className = 'stsheet'; o.id = 'stsheet';
    o.innerHTML = '<div class="stcard">' + html + '</div>';
    document.body.appendChild(o);
    o.onclick = function (e) { if (e.target === o) closeSheet(); };
    return o;
  }
  function closeSheet() {
    var o = document.getElementById('stsheet');
    if (o) o.remove();
  }
  function sheetHead(title) {
    return '<h3>' + esc(title)
      + '<button type="button" data-st-close aria-label="' + esc(t().close) + '">✕</button></h3>';
  }
  function bindClose(o) {
    o.querySelectorAll('[data-st-close]').forEach(function (b) {
      b.onclick = closeSheet;
    });
  }

  function openCreate() {
    if (!me) { toast(t().login); location.href = 'login.html'; return; }
    var o = sheet(sheetHead(t().create)
      + '<button type="button" class="stopt" data-st-media><span class="ic">🖼️</span>'
      + esc(t().fromGallery) + '</button>'
      + '<button type="button" class="stopt" data-st-text><span class="ic">✍️</span>'
      + esc(t().textStory) + '</button>'
      + '<input type="file" accept="image/*,video/*" hidden data-st-file>');
    bindClose(o);
    var inp = o.querySelector('[data-st-file]');
    o.querySelector('[data-st-media]').onclick = function () { inp.click(); };
    o.querySelector('[data-st-text]').onclick = function () { createText(); };
    inp.onchange = function () {
      var f = inp.files && inp.files[0];
      inp.value = '';
      if (!f) return;
      if (f.type.indexOf('image/') === 0) {
        if (f.size > MAX_IMAGE_B) { toast(t().tooBigImage); return; }
        createImage(f);
      } else if (f.type.indexOf('video/') === 0) {
        if (f.size > MAX_VIDEO_B) { toast(t().tooBigVideo); return; }
        createVideo(f);
      } else toast(t().badFile);
    };
  }

  function publishRow() {
    return '<div class="stprog" data-st-prog><i></i></div>'
      + '<button type="button" class="stpub" data-st-publish>' + esc(t().publish) + '</button>';
  }
  function setProgress(o, pct) {
    var p = o.querySelector('[data-st-prog]');
    if (!p) return;
    p.style.display = 'block';
    p.querySelector('i').style.width = pct + '%';
  }
  async function insertStory(row) {
    var r = await window.forumAuth.from('stories')
      .insert(Object.assign({ author_id: me.id }, row)).select('id').single();
    if (r.error) throw r.error;
    return r.data;
  }
  async function afterPublish(o) {
    closeSheet();
    toast(t().published);
    await refresh();
  }

  /* image: drag to reposition + zoom, rendered to 1080x1920 canvas */
  function createImage(file) {
    var url = URL.createObjectURL(file);
    var o = sheet(sheetHead(t().create)
      + '<div class="stprev" data-st-prev><img alt="" draggable="false">'
      + '<div class="capov" data-st-capov></div></div>'
      + '<div class="strow"><span>' + esc(t().dragHint) + '</span></div>'
      + '<div class="strow"><span>' + esc(t().zoom) + '</span>'
      + '<input type="range" min="100" max="300" value="100" data-st-zoom></div>'
      + '<input class="stfield" maxlength="' + MAX_CAPTION + '" data-st-caption placeholder="'
      + esc(t().captionPh) + '">'
      + publishRow());
    bindClose(o);
    var prev = o.querySelector('[data-st-prev]');
    var img = prev.querySelector('img');
    var zoomEl = o.querySelector('[data-st-zoom]');
    var capEl = o.querySelector('[data-st-caption]');
    var capOv = o.querySelector('[data-st-capov]');
    var st = { scale: 1, base: 1, x: 0, y: 0, iw: 0, ih: 0 };
    var bmp = new Image();
    bmp.onload = function () {
      st.iw = bmp.naturalWidth; st.ih = bmp.naturalHeight;
      layout();
    };
    bmp.src = url;
    img.src = url;
    function layout() {
      var W = prev.clientWidth, H = prev.clientHeight;
      if (!st.iw || !W) return;
      st.base = Math.max(W / st.iw, H / st.ih);
      apply();
    }
    function apply() {
      var W = prev.clientWidth, H = prev.clientHeight;
      var s = st.base * st.scale;
      var w = st.iw * s, h = st.ih * s;
      st.x = Math.min(0, Math.max(W - w, st.x));
      st.y = Math.min(0, Math.max(H - h, st.y));
      img.style.width = w + 'px'; img.style.height = h + 'px';
      img.style.left = st.x + 'px'; img.style.top = st.y + 'px';
      img.style.objectFit = 'fill';
    }
    var drag = null;
    prev.addEventListener('pointerdown', function (e) {
      drag = { px: e.clientX, py: e.clientY, x: st.x, y: st.y };
      prev.setPointerCapture(e.pointerId);
    });
    prev.addEventListener('pointermove', function (e) {
      if (!drag) return;
      st.x = drag.x + (e.clientX - drag.px);
      st.y = drag.y + (e.clientY - drag.py);
      apply();
    });
    prev.addEventListener('pointerup', function () { drag = null; });
    zoomEl.oninput = function () {
      var W = prev.clientWidth, H = prev.clientHeight;
      var old = st.base * st.scale;
      st.scale = zoomEl.value / 100;
      var s = st.base * st.scale;
      /* keep centre anchored */
      st.x = W / 2 - (W / 2 - st.x) * (s / old);
      st.y = H / 2 - (H / 2 - st.y) * (s / old);
      apply();
    };
    capEl.oninput = function () { capOv.textContent = capEl.value; };
    o.querySelector('[data-st-publish]').onclick = async function () {
      var btn = this; btn.disabled = true; btn.textContent = t().publishing;
      try {
        var W = prev.clientWidth, H = prev.clientHeight;
        var s = st.base * st.scale;
        var cw = 1080, ch = 1920, k = cw / W;
        var cv = document.createElement('canvas');
        cv.width = cw; cv.height = ch;
        var cx = cv.getContext('2d');
        cx.fillStyle = '#0b1f3f'; cx.fillRect(0, 0, cw, ch);
        cx.drawImage(bmp, st.x * k, st.y * k, st.iw * s * k, st.ih * s * k);
        var blob = await new Promise(function (res) {
          cv.toBlob(res, 'image/jpeg', 0.88);
        });
        if (!blob) throw new Error('canvas');
        setProgress(o, 0);
        var mediaUrl = await uploadXHR(blob, 'jpg', function (p) { setProgress(o, p); });
        await insertStory({
          kind: 'image', media_url: mediaUrl,
          caption: capEl.value.trim() || null
        });
        URL.revokeObjectURL(url);
        await afterPublish(o);
      } catch (e) {
        btn.disabled = false; btn.textContent = t().publish;
        toast(t().publishFail);
      }
    };
  }

  function createVideo(file) {
    var url = URL.createObjectURL(file);
    var probe = document.createElement('video');
    probe.preload = 'metadata';
    probe.onloadedmetadata = function () {
      if (probe.duration && probe.duration > MAX_VIDEO_S + 0.5) {
        URL.revokeObjectURL(url);
        toast(t().tooLongVideo);
        return;
      }
      var o = sheet(sheetHead(t().create)
        + '<div class="stprev"><video src="' + url + '" autoplay muted loop playsinline></video>'
        + '<div class="capov" data-st-capov></div></div>'
        + '<input class="stfield" maxlength="' + MAX_CAPTION + '" data-st-caption placeholder="'
        + esc(t().captionPh) + '">'
        + publishRow());
      bindClose(o);
      var capEl = o.querySelector('[data-st-caption]');
      var capOv = o.querySelector('[data-st-capov]');
      capEl.oninput = function () { capOv.textContent = capEl.value; };
      o.querySelector('[data-st-publish]').onclick = async function () {
        var btn = this; btn.disabled = true; btn.textContent = t().publishing;
        try {
          var ext = ((file.name || '').split('.').pop() || 'mp4').toLowerCase();
          setProgress(o, 0);
          var mediaUrl = await uploadXHR(file, ext, function (p) { setProgress(o, p); });
          await insertStory({
            kind: 'video', media_url: mediaUrl,
            caption: capEl.value.trim() || null
          });
          URL.revokeObjectURL(url);
          await afterPublish(o);
        } catch (e) {
          btn.disabled = false; btn.textContent = t().publish;
          toast(t().publishFail);
        }
      };
    };
    probe.onerror = function () { toast(t().badFile); };
    probe.src = url;
  }

  function createText() {
    var bg = BG_COLORS[0], size = 34;
    var o = sheet(sheetHead(t().textStory)
      + '<div class="stprev"><div class="sttextprev" data-st-tprev></div></div>'
      + '<textarea class="stfield" rows="3" maxlength="' + MAX_CAPTION + '" data-st-ttext placeholder="'
      + esc(t().writeHere) + '"></textarea>'
      + '<div class="stcolors" data-st-colors>'
      + BG_COLORS.map(function (c, i) {
          return '<button type="button" data-bg="' + c + '" style="background:' + c + '"'
            + (i === 0 ? ' class="on"' : '') + ' aria-label="' + c + '"></button>';
        }).join('')
      + '</div>'
      + '<div class="strow"><span>A</span>'
      + '<input type="range" min="22" max="54" value="34" data-st-tsize><span style="font-size:20px">A</span></div>'
      + publishRow());
    bindClose(o);
    var prev = o.querySelector('[data-st-tprev]');
    var txt = o.querySelector('[data-st-ttext]');
    function draw() {
      prev.style.background = bg;
      prev.style.fontSize = size + 'px';
      prev.style.color = (bg === '#f5ecd7' || bg === '#d4a533') ? '#0b1f3f' : '#fff';
      prev.textContent = txt.value;
    }
    draw();
    txt.oninput = draw;
    o.querySelectorAll('[data-bg]').forEach(function (b) {
      b.onclick = function () {
        bg = b.dataset.bg;
        o.querySelectorAll('[data-bg]').forEach(function (x) {
          x.classList.toggle('on', x === b);
        });
        draw();
      };
    });
    o.querySelector('[data-st-tsize]').oninput = function () {
      size = +this.value; draw();
    };
    o.querySelector('[data-st-publish]').onclick = async function () {
      var v = txt.value.trim();
      if (!v) { toast(t().emptyText); return; }
      var btn = this; btn.disabled = true; btn.textContent = t().publishing;
      try {
        await insertStory({
          kind: 'text', caption: v,
          bg_color: bg + '|' + size
        });
        await afterPublish(o);
      } catch (e) {
        btn.disabled = false; btn.textContent = t().publish;
        toast(t().publishFail);
      }
    };
  }

  /* ---------- viewer ---------- */
  var V = null; /* {queue:[group], gi, si, timer, startedAt, remaining, paused, raf} */

  function openViewer(authorId) {
    var own = groups.filter(function (g) { return g.authorId === me.id; })[0];
    var others = groups.filter(function (g) { return g.authorId !== me.id; });
    var queue = (own ? [own] : []).concat(others);
    var gi = queue.findIndex(function (g) { return g.authorId === authorId; });
    if (gi < 0) return;
    closeViewer();
    var o = document.createElement('div');
    o.className = 'stv'; o.id = 'stviewer';
    document.body.appendChild(o);
    document.body.style.overflow = 'hidden';
    V = { queue: queue, gi: gi, si: 0, el: o, paused: false, raf: 0, deadline: 0, remaining: 0, dur: 0 };
    /* start at first unseen story of that author */
    var g = queue[gi];
    if (g.authorId !== me.id) {
      var idx = g.stories.findIndex(function (s) { return !seenSet[s.id]; });
      if (idx > 0) V.si = idx;
    }
    bindViewerGestures(o);
    showStory();
  }

  function closeViewer() {
    if (!V) return;
    cancelAnimationFrame(V.raf);
    V.el.remove();
    V = null;
    document.body.style.overflow = '';
    renderBar();
  }

  function cur() { return V.queue[V.gi].stories[V.si]; }
  function curGroup() { return V.queue[V.gi]; }
  function isOwn() { return curGroup().authorId === me.id; }

  function showStory() {
    var g = curGroup(), s = cur(), o = V.el;
    cancelAnimationFrame(V.raf);
    var media = '';
    if (s.kind === 'image') {
      media = '<div class="stv-media"><img src="' + esc(s.media_url) + '" alt=""></div>';
    } else if (s.kind === 'video') {
      media = '<div class="stv-media"><video src="' + esc(s.media_url)
        + '" autoplay playsinline></video></div>';
    } else {
      var parts = String(s.bg_color || '#0b1f3f').split('|');
      var bg = parts[0] || '#0b1f3f';
      var size = Math.min(54, Math.max(22, parseInt(parts[1], 10) || 34));
      var fg = (bg === '#f5ecd7' || bg === '#d4a533') ? '#0b1f3f' : '#fff';
      media = '<div class="stv-text" style="background:' + esc(bg) + ';color:' + fg
        + ';font-size:' + size + 'px">' + esc(s.caption || '') + '</div>';
    }
    var segs = g.stories.map(function (_, i) {
      return '<span class="stv-seg"><i style="width:' + (i < V.si ? '100%' : '0') + '"></i></span>';
    }).join('');
    var canReport = !isOwn() && g.authorId !== ASSISTANT_ID;
    var bottom = '';
    if (isOwn()) {
      bottom = '<div class="stv-own">'
        + '<button type="button" data-st-viewers>👁 <span data-st-vcount>…</span> '
        + esc(t().viewers) + '</button>'
        + '<button type="button" class="danger" data-st-delete>' + esc(t().deleteStory) + '</button>'
        + '</div>';
    } else {
      bottom = '<div class="stv-rx">' + EMOJIS.map(function (e) {
          return '<button type="button" data-st-rx="' + e + '" aria-label="' + e + '">' + e + '</button>';
        }).join('') + '</div>'
        + '<div data-st-replywrap>' + replyRowHTML() + '</div>';
    }
    o.innerHTML = media
      + (s.kind !== 'text' && s.caption
          ? '<div class="stv-cap">' + esc(s.caption) + '</div>' : '')
      + '<div class="stv-top"><div class="stv-segs">' + segs + '</div>'
      + '<div class="stv-head"><span class="av">' + avatarHTML(g.name, g.avatar) + '</span>'
      + '<span><b>' + esc(isOwn() ? t().myStory : g.name) + '</b> '
      + '<small>' + esc(ago(s.created_at)) + '</small></span>'
      + (canReport ? '<button type="button" class="stv-x" data-st-menu aria-label="more">⋯</button>' : '')
      + '<button type="button" class="stv-x" data-st-close aria-label="' + esc(t().close) + '">✕</button>'
      + '</div></div>'
      + '<div class="stv-bot">' + bottom + '</div>';

    o.querySelector('[data-st-close]').onclick = closeViewer;
    var menuBtn = o.querySelector('[data-st-menu]');
    if (menuBtn) menuBtn.onclick = function (e) {
      e.stopPropagation();
      openStoryMenu(s);
    };
    if (isOwn()) {
      o.querySelector('[data-st-viewers]').onclick = function () { showViewers(s); };
      var delBtn = o.querySelector('[data-st-delete]');
      delBtn.onclick = function () { deleteStory(s, delBtn); };
      loadViewCount(s);
    } else {
      o.querySelectorAll('[data-st-rx]').forEach(function (b) {
        b.onclick = function () { react(s, b); };
      });
      bindReply(s);
      applyFriendGate(s);
      markSeen(s);
      loadMyReaction(s);
    }
    startTimer(s);
  }

  function startTimer(s) {
    var video = V.el.querySelector('video');
    V.paused = false;
    if (s.kind === 'video' && video) {
      var begin = function () {
        V.dur = Math.min(MAX_VIDEO_S, video.duration || MAX_VIDEO_S) * 1000;
        V.remaining = V.dur;
        V.deadline = performance.now() + V.remaining;
        tick();
      };
      if (video.readyState >= 1) begin();
      else video.onloadedmetadata = begin;
      video.onended = function () { nextStory(); };
      /* fallback if metadata never arrives */
      V.dur = MAX_VIDEO_S * 1000; V.remaining = V.dur;
      V.deadline = performance.now() + V.remaining;
      tick();
    } else {
      V.dur = s.kind === 'text' ? TEXT_MS : IMG_MS;
      V.remaining = V.dur;
      V.deadline = performance.now() + V.remaining;
      tick();
    }
  }
  function tick() {
    if (!V) return;
    cancelAnimationFrame(V.raf);
    var step = function () {
      if (!V || V.paused) return;
      var left = V.deadline - performance.now();
      var seg = V.el.querySelectorAll('.stv-seg i')[V.si];
      if (seg && V.dur) {
        seg.style.width = Math.min(100, Math.max(0, (1 - left / V.dur) * 100)) + '%';
      }
      if (left <= 0) { nextStory(); return; }
      V.raf = requestAnimationFrame(step);
    };
    V.raf = requestAnimationFrame(step);
  }
  function pauseViewer(p) {
    if (!V || V.paused === p) return;
    V.paused = p;
    var video = V.el.querySelector('video');
    if (p) {
      V.remaining = Math.max(0, V.deadline - performance.now());
      cancelAnimationFrame(V.raf);
      if (video) video.pause();
    } else {
      V.deadline = performance.now() + V.remaining;
      if (video) video.play().catch(function () {});
      tick();
    }
  }
  function nextStory() {
    if (!V) return;
    if (V.si < curGroup().stories.length - 1) { V.si++; showStory(); }
    else if (V.gi < V.queue.length - 1) { V.gi++; V.si = 0; showStory(); }
    else closeViewer();
  }
  function prevStory() {
    if (!V) return;
    if (V.si > 0) { V.si--; showStory(); }
    else if (V.gi > 0) {
      V.gi--;
      V.si = curGroup().stories.length - 1;
      showStory();
    } else showStory();
  }

  function bindViewerGestures(o) {
    var downAt = 0, downX = 0, downY = 0, held = false, holdTimer = 0;
    o.addEventListener('pointerdown', function (e) {
      if (e.target.closest('button,input,.stv-menu')) return;
      downAt = Date.now(); downX = e.clientX; downY = e.clientY; held = false;
      holdTimer = setTimeout(function () { held = true; pauseViewer(true); }, 220);
    });
    o.addEventListener('pointerup', function (e) {
      clearTimeout(holdTimer);
      if (e.target.closest('button,input,.stv-menu')) return;
      var dt = Date.now() - downAt;
      var dy = e.clientY - downY;
      if (held) { pauseViewer(false); return; }
      if (dy > 90 && dt < 600) { closeViewer(); return; }
      if (dt < 350 && Math.abs(e.clientX - downX) < 30) {
        var rtl = L() === 'ar';
        var leftSide = e.clientX < window.innerWidth / 2;
        /* RTL mirrors: tap left = next, tap right = previous */
        if (leftSide === rtl) nextStory(); else prevStory();
      }
    });
    o.addEventListener('pointercancel', function () {
      clearTimeout(holdTimer);
      if (held) pauseViewer(false);
    });
    document.addEventListener('keydown', function escKey(e) {
      if (!V) { document.removeEventListener('keydown', escKey); return; }
      if (e.key === 'Escape') closeViewer();
    });
  }

  async function markSeen(s) {
    if (seenSet[s.id]) return;
    seenSet[s.id] = true;
    var g = groups.filter(function (x) { return x.authorId === s.author_id; })[0];
    if (g) g.unseen = g.stories.some(function (x) { return !seenSet[x.id]; });
    try {
      await window.forumAuth.from('story_views')
        .upsert({ story_id: s.id, viewer_id: me.id });
    } catch (e) {}
  }

  async function loadViewCount(s) {
    try {
      var r = await window.forumAuth.from('story_views')
        .select('viewer_id').eq('story_id', s.id);
      var el = V && V.el.querySelector('[data-st-vcount]');
      if (el) el.textContent = (r.data || []).length;
    } catch (e) {}
  }

  async function showViewers(s) {
    pauseViewer(true);
    var o = sheet(sheetHead(t().viewers)
      + '<div class="stvlist"><div class="stempty">…</div></div>');
    bindClose(o);
    o.onclick = function (e) {
      if (e.target === o) { closeSheet(); pauseViewer(false); }
    };
    o.querySelector('[data-st-close]').onclick = function () {
      closeSheet(); pauseViewer(false);
    };
    try {
      var vr = await window.forumAuth.from('story_views')
        .select('viewer_id,viewed_at').eq('story_id', s.id)
        .order('viewed_at', { ascending: false });
      var views = vr.data || [];
      var rxBy = {};
      try {
        var rr = await window.forumAuth.from('story_reactions')
          .select('user_id,emoji').eq('story_id', s.id);
        (rr.data || []).forEach(function (x) { rxBy[x.user_id] = x.emoji; });
      } catch (e) {}
      var ids = views.map(function (v) { return v.viewer_id; });
      var profs = {};
      if (ids.length) {
        var pr = await window.forumAuth.from('profiles')
          .select('id,display_name,avatar_url').in('id', ids);
        (pr.data || []).forEach(function (p) { profs[p.id] = p; });
      }
      var list = o.querySelector('.stvlist');
      if (!views.length) {
        list.innerHTML = '<div class="stempty">' + esc(t().noViewers) + '</div>';
        return;
      }
      list.innerHTML = views.map(function (v) {
        var p = profs[v.viewer_id] || {};
        return '<div class="stvrow"><span class="av">'
          + avatarHTML(p.display_name, p.avatar_url) + '</span>'
          + '<span><b>' + esc(p.display_name || t().student) + '</b>'
          + '<small>' + esc(ago(v.viewed_at)) + '</small></span>'
          + (rxBy[v.viewer_id] ? '<span class="em">' + esc(rxBy[v.viewer_id]) + '</span>' : '')
          + '</div>';
      }).join('');
    } catch (e) {
      o.querySelector('.stvlist').innerHTML =
        '<div class="stempty">' + esc(t().noViewers) + '</div>';
    }
  }

  async function deleteStory(s, btn) {
    if (btn.dataset.armed !== '1') {
      btn.dataset.armed = '1';
      btn.textContent = t().confirmDelete;
      setTimeout(function () {
        if (btn.isConnected) {
          btn.dataset.armed = '';
          btn.textContent = t().deleteStory;
        }
      }, 3500);
      return;
    }
    btn.disabled = true;
    try {
      var r = await window.forumAuth.from('stories').delete().eq('id', s.id);
      if (r.error) throw r.error;
      toast(t().deleted);
      var g = curGroup();
      g.stories = g.stories.filter(function (x) { return x.id !== s.id; });
      groups = groups.filter(function (x) { return x.stories.length; });
      if (!g.stories.length) {
        V.queue = V.queue.filter(function (x) { return x.stories.length; });
        if (!V.queue.length || V.gi >= V.queue.length) { closeViewer(); refresh(); return; }
        V.si = 0;
      } else if (V.si >= g.stories.length) V.si = g.stories.length - 1;
      showStory();
      refresh();
    } catch (e) {
      btn.disabled = false;
      toast(t().deleteFail);
    }
  }

  async function loadMyReaction(s) {
    try {
      var r = await window.forumAuth.from('story_reactions')
        .select('emoji').eq('story_id', s.id).eq('user_id', me.id).maybeSingle();
      if (r.data && r.data.emoji && V && cur().id === s.id) {
        V.el.querySelectorAll('[data-st-rx]').forEach(function (b) {
          b.classList.toggle('on', b.dataset.stRx === r.data.emoji);
        });
      }
    } catch (e) {}
  }

  async function react(s, btn) {
    var emoji = btn.dataset.stRx;
    V.el.querySelectorAll('[data-st-rx]').forEach(function (b) {
      b.classList.toggle('on', b === btn);
    });
    try {
      var r = await window.forumAuth.from('story_reactions')
        .upsert({ story_id: s.id, user_id: me.id, emoji: emoji });
      if (r.error) throw r.error;
      toast(t().reacted);
    } catch (e) { toast(t().replyFail); }
  }

  function replyRowHTML() {
    return '<div class="stv-reply"><input data-st-reply maxlength="500" placeholder="'
      + esc(t().replyPh) + '"><button type="button" class="stv-send" data-st-send aria-label="send">'
      + (L() === 'ar' ? '◀' : '▶') + '</button></div>';
  }

  function bindReply(s) {
    var inp = V.el.querySelector('[data-st-reply]');
    if (!inp) return;
    var send = function () { replyToStory(s, inp); };
    V.el.querySelector('[data-st-send]').onclick = send;
    inp.onkeydown = function (e) { if (e.key === 'Enter') send(); };
    inp.onfocus = function () { pauseViewer(true); };
    inp.onblur = function () { pauseViewer(false); };
  }

  /* Friendship between me and the story author (either direction,
     same query shape as chat.html's friends-only picker).
     Returns friend|none|out|in|blocked, or null if unverifiable. */
  async function friendshipState(authorId, fresh) {
    if (authorId === ASSISTANT_ID) return 'friend'; /* assistant DM is open to all, as in chat */
    if (!fresh && frCache[authorId]) return frCache[authorId];
    try {
      var r = await window.forumAuth.from('friendships')
        .select('requester_id,addressee_id,status')
        .or('and(requester_id.eq.' + me.id + ',addressee_id.eq.' + authorId
          + '),and(requester_id.eq.' + authorId + ',addressee_id.eq.' + me.id + ')');
      if (r.error) return null;
      var rows = r.data || [], state = 'none';
      for (var i = 0; i < rows.length; i++) {
        if (rows[i].status === 'blocked') { state = 'blocked'; break; }
        if (rows[i].status === 'accepted') { state = 'friend'; break; }
        if (rows[i].status === 'pending') {
          state = rows[i].requester_id === me.id ? 'out' : 'in';
        }
      }
      frCache[authorId] = state;
      return state;
    } catch (e) { return null; }
  }

  /* Story replies are friends-only: non-friends get a notice +
     add-friend action instead of the reply box. Reactions stay open. */
  async function applyFriendGate(s) {
    var authorId = s.author_id;
    var state = await friendshipState(authorId);
    if (!V || isOwn() || curGroup().authorId !== authorId) return;
    if (!state || state === 'friend') return;
    var wrap = V.el.querySelector('[data-st-replywrap]');
    if (!wrap) return;
    var btn = '';
    if (state === 'none') {
      btn = '<button type="button" data-st-addfriend>' + esc(t().addFriend) + '</button>';
    } else if (state === 'out') {
      btn = '<button type="button" data-st-addfriend disabled>' + esc(t().reqSent) + '</button>';
    } else if (state === 'in') {
      btn = '<button type="button" data-st-acceptfriend>' + esc(t().confirmFriend) + '</button>';
    }
    wrap.innerHTML = '<div class="stv-fronly"><span>'
      + esc(state === 'blocked' ? t().blockedDm : t().friendsOnly)
      + '</span>' + btn + '</div>';
    var add = wrap.querySelector('[data-st-addfriend]');
    if (add && !add.disabled) add.onclick = function () { addFriend(authorId, add); };
    var acc = wrap.querySelector('[data-st-acceptfriend]');
    if (acc) acc.onclick = function () { acceptFriend(s, acc); };
  }

  async function addFriend(authorId, btn) {
    btn.disabled = true;
    try {
      var r = await window.forumAuth.from('friendships')
        .insert({ requester_id: me.id, addressee_id: authorId, status: 'pending' });
      if (r.error && r.error.code !== '23505') throw r.error;
      frCache[authorId] = 'out';
      btn.textContent = t().reqSent;
      if (window.notifyUser) window.notifyUser({ userId: authorId, type: 'friend_request' });
      toast(t().reqSent);
    } catch (e) {
      btn.disabled = false;
      toast(t().addFail);
    }
  }

  async function acceptFriend(s, btn) {
    btn.disabled = true;
    try {
      var r = await window.forumAuth.from('friendships')
        .update({ status: 'accepted' })
        .eq('requester_id', s.author_id).eq('addressee_id', me.id).eq('status', 'pending');
      if (r.error) throw r.error;
      frCache[s.author_id] = 'friend';
      if (window.notifyUser) window.notifyUser({ userId: s.author_id, type: 'friend_accept' });
      toast(t().friendsNow);
      if (V && curGroup().authorId === s.author_id) {
        var wrap = V.el.querySelector('[data-st-replywrap]');
        if (wrap) { wrap.innerHTML = replyRowHTML(); bindReply(cur()); }
      }
    } catch (e) {
      btn.disabled = false;
      toast(t().addFail);
    }
  }

  /* reply -> DM with the author (friends only, block-checked) */
  async function replyToStory(s, inp) {
    var text = inp.value.trim();
    if (!text) return;
    var authorId = s.author_id;
    inp.disabled = true;
    try {
      var state = await friendshipState(authorId, true);
      if (state === 'blocked') {
        toast(t().blockedDm);
        inp.disabled = false;
        return;
      }
      if (state !== 'friend') {
        toast(state ? t().friendsOnly : t().replyFail);
        inp.disabled = false;
        if (state) applyFriendGate(s);
        return;
      }
      var cid = null;
      var mine = await window.forumAuth.from('conversation_members')
        .select('conversation_id').eq('user_id', me.id);
      var myIds = (mine.data || []).map(function (x) { return x.conversation_id; });
      if (myIds.length) {
        var theirs = await window.forumAuth.from('conversation_members')
          .select('conversation_id').eq('user_id', authorId).in('conversation_id', myIds);
        var shared = (theirs.data || []).map(function (x) { return x.conversation_id; });
        if (shared.length) {
          var convs = await window.forumAuth.from('conversations')
            .select('id,is_group').in('id', shared);
          var dm = (convs.data || []).filter(function (c) { return !c.is_group; })[0];
          if (dm) cid = dm.id;
        }
      }
      if (!cid) {
        var ins = await window.forumAuth.from('conversations')
          .insert({ is_group: false, created_by: me.id }).select('id').single();
        if (ins.error || !ins.data) throw ins.error || new Error('dm');
        cid = ins.data.id;
        var mi = await window.forumAuth.from('conversation_members')
          .insert([{ conversation_id: cid, user_id: me.id },
                   { conversation_id: cid, user_id: authorId }]);
        if (mi.error) throw mi.error;
      }
      var msg = await window.forumAuth.from('messages').insert({
        conversation_id: cid, sender_id: me.id, kind: 'text',
        body: t().replyPrefix + text
      });
      if (msg.error) throw msg.error;
      inp.value = '';
      toast(t().replySent);
    } catch (e) {
      toast(t().replyFail);
    }
    inp.disabled = false;
  }

  function openStoryMenu(s) {
    var old = V.el.querySelector('.stv-menu');
    if (old) { old.remove(); pauseViewer(false); return; }
    pauseViewer(true);
    var m = document.createElement('div');
    m.className = 'stv-menu';
    m.innerHTML = '<button type="button" data-st-report>🛡️ ' + esc(t().report) + '</button>';
    V.el.appendChild(m);
    m.querySelector('[data-st-report]').onclick = function () {
      m.remove();
      openReport(s);
    };
  }

  function openReport(s) {
    if (s.author_id === ASSISTANT_ID) { pauseViewer(false); return; }
    var o = sheet(sheetHead(t().report)
      + [1, 2, 3, 4, 5].map(function (k) {
          return '<label style="display:flex;gap:10px;align-items:center;padding:12px 4px;'
            + 'border-bottom:1px solid #eef0f5;font-weight:700;color:#1b2437;cursor:pointer">'
            + '<input type="radio" name="strr" value="' + k + '"' + (k === 1 ? ' checked' : '')
            + ' style="accent-color:#d4a533;width:19px;height:19px"><span>'
            + esc(t()['rr' + k]) + '</span></label>';
        }).join('')
      + '<button type="button" class="stpub" data-st-repsend>' + esc(t().sendReport) + '</button>');
    var done = function () { closeSheet(); pauseViewer(false); };
    o.onclick = function (e) { if (e.target === o) done(); };
    o.querySelector('[data-st-close]').onclick = done;
    o.querySelector('[data-st-repsend]').onclick = async function () {
      var v = (o.querySelector('input[name="strr"]:checked') || {}).value || '1';
      var btn = this; btn.disabled = true;
      try {
        var r = await window.forumAuth.from('reports').insert({
          reporter_id: me.id, story_id: s.id,
          reason: t()['rr' + v], status: 'open'
        });
        if (r.error) throw r.error;
        done();
        toast(t().reported);
      } catch (e) {
        btn.disabled = false;
        toast(t().reportFail);
      }
    };
  }

  /* ---------- init ---------- */
  window.forumStories = {
    refresh: refresh,
    openCreate: openCreate,
    openViewer: openViewer,
    _state: function () {
      return { me: me, groups: groups, seen: seenSet, loaded: loaded, viewer: !!V };
    }
  };

  function init() {
    if (!document.getElementById('stories-bar')) return;
    refresh();
    if (window.MutationObserver) {
      new MutationObserver(function () { renderBar(); })
        .observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
    }
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else init();
})();
