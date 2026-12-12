/* Shared social layer (needs ui.js first): people, friends, modal, toast, share sheet, who-reacted list */
(function () {
  var mem = {};
  window.DB = {
    get: function (k, d) { try { var v = localStorage.getItem('sf_' + k); if (v !== null) return JSON.parse(v); } catch (e) {} return k in mem ? mem[k] : d; },
    set: function (k, v) { mem[k] = v; try { localStorage.setItem('sf_' + k, JSON.stringify(v)); } catch (e) {} }
  };
  var UNI = { kh: ['جامعة الخرطوم', 'University of Khartoum'], nl: ['جامعة النيلين', 'Alneelain University'], um: ['جامعة العلوم الطبية والتكنولوجيا', 'University of Medical Sciences and Technology'], su: ['جامعة السودان للعلوم والتكنولوجيا', 'Sudan University of Science and Technology'], oi: ['جامعة أم درمان الإسلامية', 'Omdurman Islamic University'], gz: ['جامعة الجزيرة', 'University of Gezira'] };
  var MJ = { eng: ['الهندسة والتكنولوجيا', 'Engineering & Technology'], med: ['الطب والعلوم الصحية', 'Medicine & Health Sciences'], cs: ['الحاسوب وتقانة المعلومات', 'Computing & IT'], law: ['القانون', 'Law'], art: ['الآداب واللغات', 'Arts & Languages'], agr: ['الزراعة والموارد الطبيعية', 'Agriculture & Natural Resources'], edu: ['التربية', 'Education'], bus: ['الدراسات التجارية والإدارة', 'Business & Management'] };
  var YR = ['الأولى', 'الثانية', 'الثالثة', 'الرابعة', 'الخامسة', 'السادسة'], YE = ['First year', 'Second year', 'Third year', 'Fourth year', 'Fifth year', 'Sixth year'];
  var mk = function (n, u, m, y, b) { return { n: n, u: UNI[u], m: MJ[m], y: [YR[y - 1], YE[y - 1]], b: b }; };
  window.UNIS = UNI; window.MAJORS = MJ; window.YEARS = [YR, YE];
  window.PEOPLE = {
    1: mk(['أحمد', 'Ahmed'], 'kh', 'eng', 3, ['طالب هندسة أحب المذاكرة الجماعية وتبادل الملخصات.', 'Engineering student who enjoys group study and sharing summaries.']),
    2: mk(['سارة', 'Sara'], 'nl', 'cs', 4, ['أهتم بالبرمجة وهياكل البيانات وأشارك ملخصاتي مع الجميع.', 'Interested in programming and data structures, and I share my summaries with everyone.']),
    3: mk(['محمد', 'Mohamed'], 'um', 'med', 5, ['طالب طب، أساعد زملائي في المراجع والكتب.', 'Medical student helping classmates with references and books.']),
    4: mk(['خالد', 'Khalid'], 'su', 'eng', 2, ['أحب الرياضيات والدوائر الكهربائية.', 'I love mathematics and electric circuits.']),
    5: mk(['هدى', 'Huda'], 'nl', 'art', 3, ['أدرس اللغة الإنجليزية وأحب الترجمة.', 'Studying English and I love translation.']),
    6: mk(['عمر', 'Omar'], 'kh', 'law', 4, ['طالب قانون مهتم بالمناظرات.', 'Law student interested in debating.']),
    7: mk(['مريم', 'Mariam'], 'um', 'med', 2, ['أحب الأحياء والتمريض.', 'I love biology and nursing.']),
    8: mk(['يوسف', 'Yousif'], 'gz', 'agr', 3, ['أدرس الإنتاج النباتي.', 'Studying plant production.']),
    9: mk(['آمنة', 'Amna'], 'oi', 'edu', 4, ['مستقبلاً معلمة إن شاء الله.', 'Hoping to become a teacher.']),
    10: mk(['حسن', 'Hassan'], 'kh', 'bus', 1, ['طالب سنة أولى أبحث عن أصدقاء جدد.', 'First-year student looking for new friends.']),
    11: mk(['ندى', 'Nada'], 'nl', 'cs', 3, ['مطورة ويب مبتدئة.', 'Beginner web developer.']),
    12: mk(['إبراهيم', 'Ibrahim'], 'su', 'eng', 5, ['مشروع التخرج عن الطاقة الشمسية.', 'Graduation project on solar energy.'])
  };
  Object.defineProperty(window.PEOPLE, '99', { value: mk(['الدعم الفني', 'Support'], 'kh', 'eng', 1, ['', '']), enumerable: false });
  var lang = function () { return document.documentElement.lang == 'en' ? 'en' : 'ar'; };
  window.ME = function () { return DB.get('me', {}); };
  window.nm = function (id, L) { L = L || lang(); var m = ME(); return id == 1 && m.n ? m.n : PEOPLE[id].n[L == 'en' ? 1 : 0]; };
  window.person = function (id, L) {
    L = L || lang(); var p = PEOPLE[id], i = L == 'en' ? 1 : 0, m = id == 1 ? ME() : {};
    return { name: nm(id, L), bio: m.b != null ? m.b : p.b[i], u: m.u || p.u[i], m: m.m || p.m[i], y: m.y || p.y[i] };
  };
  window.AV = function (id, s, x) {
    s = s || 44; var m = id == 1 ? ME() : {}, ini = nm(id).charAt(0);
    return '<span class="av2 ' + (x || '') + '" style="width:' + s + 'px;height:' + s + 'px;font-size:' + Math.round(s * 0.42) + 'px">' + (m.av ? '<img src="' + m.av + '" alt="">' : ini) + '</span>';
  };
  /* friends */
  var FR = function () { return DB.get('fr', { f: [2, 3, 6], i: [5], o: [8], b: [] }); };
  window.frList = function (l) { return FR()[l].slice(); };
  window.frState = function (id) {
    if (id == 1) return 'me'; var r = FR();
    if (r.b.indexOf(id) > -1) return 'blocked'; if (r.f.indexOf(id) > -1) return 'friend';
    if (r.i.indexOf(id) > -1) return 'in'; if (r.o.indexOf(id) > -1) return 'out'; return 'none';
  };
  window.frAct = function (id, a) {
    var r = FR(), rm = function (l) { var i = r[l].indexOf(id); if (i > -1) r[l].splice(i, 1); };
    if (a == 'add') r.o.push(id); else if (a == 'cancel') rm('o'); else if (a == 'accept') { rm('i'); r.f.push(id); }
    else if (a == 'decline') rm('i'); else if (a == 'unfriend') rm('f');
    else if (a == 'block') { rm('f'); rm('i'); rm('o'); r.b.push(id); } else if (a == 'unblock') rm('b');
    DB.set('fr', r);
  };
  window.frMutual = function (id) { var f = FR().f; return ((id * 7) % 5) + (f.indexOf(id) > -1 ? 0 : 1); };
  var FS = {
    ar: { add: 'إضافة صديق', cancel: 'إلغاء الطلب', accept: 'تأكيد', decline: 'حذف', friends: 'أصدقاء', unf: 'إلغاء الصداقة', sure: 'تأكيد إلغاء الصداقة', blocked: 'محظور', unblock: 'إلغاء الحظر', msg: 'رسالة', copy: 'نسخ الرابط', copied: 'تم نسخ الرابط', share: 'مشاركة', close: 'إغلاق',
      sf: 'مشاركة الآن على صفحتي', sfd: 'ينشر المنشور على صفحتك أمام زملائك', sc: 'إرسال في محادثة', scd: 'أرسله لصديق أو مجموعة', say: 'قل شيئاً عن هذا المنشور...', pub: 'مشاركة', sent: 'تمت المشاركة على صفحتك', sentc: 'تم الإرسال', ext: 'مشاركة عبر', more: 'المزيد', title: 'مشاركة المنشور', grp: 'مجموعة هياكل البيانات', groups: 'المجموعات', searchChat: 'ابحث عن صديق أو مجموعة...', noResults: 'لا توجد نتائج مطابقة', loadingChats: 'جارٍ تحميل الأصدقاء والمجموعات...', loginChats: 'سجّل الدخول لإرسال المنشور في محادثة', noChats: 'لا يوجد أصدقاء أو مجموعات بعد', sendFail: 'تعذّر الإرسال', retry: 'إعادة المحاولة', all: 'الكل', react: 'التفاعلات', mutual: 'أصدقاء مشتركون' },
    en: { add: 'Add friend', cancel: 'Cancel request', accept: 'Confirm', decline: 'Delete', friends: 'Friends', unf: 'Unfriend', sure: 'Confirm unfriend', blocked: 'Blocked', unblock: 'Unblock', msg: 'Message', copy: 'Copy link', copied: 'Link copied', share: 'Share', close: 'Close',
      sf: 'Share now on my page', sfd: 'Posts it on your page for your classmates', sc: 'Send in a chat', scd: 'Send to a friend or group', say: 'Say something about this post...', pub: 'Share', sent: 'Shared on your page', sentc: 'Sent', ext: 'Share via', more: 'More', title: 'Share post', grp: 'Data Structures Group', groups: 'Groups', searchChat: 'Search for a friend or group...', noResults: 'No matching results', loadingChats: 'Loading friends and groups...', loginChats: 'Sign in to send this post in a chat', noChats: 'No friends or groups yet', sendFail: 'Could not send', retry: 'Retry', all: 'All', react: 'Reactions', mutual: 'mutual friends' }
  };
  window.FS = FS;
  window.frBtn = function (id, L, withMsg) {
    L = L || lang(); var s = frState(id), t = FS[L], h = '', b = function (a, c, i, txt) { return '<button type="button" class="fb ' + c + '" data-fr="' + a + ':' + id + '">' + (i ? ic(i, 16) : '') + txt + '</button>'; };
    if (s == 'me') return '';
    if (s == 'none') h = b('add', 'pri', 'userplus', t.add);
    else if (s == 'out') h = b('cancel', '', 'close', t.cancel);
    else if (s == 'in') h = b('accept', 'pri', 'check', t.accept) + b('decline', '', '', t.decline);
    else if (s == 'friend') h = b('unfriend', '', 'usercheck', t.friends);
    else if (s == 'blocked') h = b('unblock', '', 'block', t.unblock);
    if (withMsg && s != 'blocked') h += '<a class="fb ico" href="chat.html?to=' + id + '" title="' + t.msg + '" aria-label="' + t.msg + '">' + ic('comment', 18) + '</a>';
    return h;
  };
  window.bindFr = function (root, cb) {
    if (root._fr) return; root._fr = 1;
    root.addEventListener('click', function (e) {
      var b = e.target.closest('[data-fr]'); if (!b) return;
      var p = b.dataset.fr.split(':'), a = p[0], id = +p[1], L = lang();
      if (a == 'unfriend' && !b.dataset.sure) { b.dataset.sure = 1; b.classList.add('warn'); b.innerHTML = ic('userminus', 16) + FS[L].sure; return; }
      frAct(id, a); if (cb) cb(id, a);
    });
  };
  /* modal + toast */
  window.openModal = function (title, html, mount) {
    var old = document.getElementById('sfmd'); if (old) old.remove();
    var o = document.createElement('div'); o.className = 'mdl'; o.id = 'sfmd';
    o.innerHTML = '<div class="mdc"><div class="mdh"><h3></h3><button type="button" class="mdx" aria-label="close">' + ic('close', 20) + '</button></div><div class="mdb">' + html + '</div></div>';
    o.querySelector('h3').textContent = title; document.body.appendChild(o);
    var close = function () { o.remove(); document.removeEventListener('keydown', esc); }, esc = function (e) { if (e.key == 'Escape') close(); };
    o.onclick = function (e) { if (e.target === o || e.target.closest('.mdx')) close(); }; document.addEventListener('keydown', esc);
    var r = { el: o, body: o.querySelector('.mdb'), close: close }; if (mount) mount(r); return r;
  };
  window.toast = function (m) {
    var e = document.getElementById('sftoast');
    if (!e) { e = document.createElement('div'); e.id = 'sftoast'; document.body.appendChild(e); }
    e.textContent = m; e.className = 'show'; clearTimeout(e._t); e._t = setTimeout(function () { e.className = ''; }, 2200);
  };
  window.postUrl = function (id, hash) { return new URL('post.html?p=' + id + (hash ? '#' + hash : ''), location.href).href; };
  window.copyText = function (txt, L) {
    var done = function () { toast(FS[L || lang()].copied); };
    try { navigator.clipboard.writeText(txt).then(done, function () { fb(); }); } catch (e) { fb(); }
    function fb() { var t = document.createElement('textarea'); t.value = txt; document.body.appendChild(t); t.select(); try { document.execCommand('copy'); } catch (e) {} t.remove(); done(); }
  };
  /* share sheet */
  var brand = function (bg, inner) { return '<span class="sbd" style="background:' + bg + '">' + inner + '</span>'; };
  window.openShare = function (o) {
    var L = o.L || lang(), t = FS[L], url = postUrl(o.id, o.hash), enc = encodeURIComponent;
    var esc = function (v) { return String(v == null ? '' : v).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
    var ext = [
      ['https://wa.me/?text=' + enc(o.t + ' ' + url), brand('#25d366', ic('comment', 20)), 'WhatsApp'],
      ['https://t.me/share/url?url=' + enc(url) + '&text=' + enc(o.t), brand('#2aabee', ic('send', 20)), 'Telegram'],
      ['https://www.facebook.com/sharer/sharer.php?u=' + enc(url), brand('#1877f2', '<b style="font:800 22px Poppins,sans-serif;color:#fff">f</b>'), 'Facebook'],
      ['https://twitter.com/intent/tweet?text=' + enc(o.t) + '&url=' + enc(url), brand('#111', '<b style="font:800 18px Poppins,sans-serif;color:#fff">X</b>'), 'X']
    ];
    var avatar = function (x, group) {
      if (x.avatar) return '<span class="av2 shav' + (group ? ' g' : '') + '"><img src="' + esc(x.avatar) + '" alt=""></span>';
      if (group) return '<span class="av2 g shav">' + ic('users', 20) + '</span>';
      return '<span class="av2 shav">' + esc((x.name || '?').trim().charAt(0) || '?') + '</span>';
    };
    var html = '<div class="shr"><div class="shrow"><input class="shu" readonly value="' + esc(url) + '"><button type="button" class="fb pri" data-a="copy">' + ic('copy', 16) + t.copy + '</button></div>' +
      '<button type="button" class="shi" data-a="feed">' + ic('share', 22) + '<span><b>' + t.sf + '</b><small>' + t.sfd + '</small></span></button>' +
      '<div class="shfeed" hidden><textarea placeholder="' + t.say + '"></textarea><button type="button" class="fb pri" data-a="pub">' + t.pub + '</button></div>' +
      '<button type="button" class="shi" data-a="chat">' + ic('comment', 22) + '<span><b>' + t.sc + '</b><small>' + t.scd + '</small></span></button>' +
      '<div class="shchat" hidden><label class="shsearch">' + ic('search', 18) + '<input type="search" class="shsearch-in" placeholder="' + esc(t.searchChat) + '" aria-label="' + esc(t.searchChat) + '"></label>' +
      '<div class="shlist" role="list"><div class="shempty">' + esc(t.loadingChats) + '</div></div></div>' +
      '<div class="shx"><b>' + t.ext + '</b><div>' + ext.map(function (x) { return '<a href="' + x[0] + '" target="_blank" rel="noopener" title="' + x[2] + '">' + x[1] + '<small>' + x[2] + '</small></a>'; }).join('') +
      (navigator.share ? '<a href="#" data-a="native" title="' + t.more + '">' + brand('#0b1f3f', ic('more', 20)) + '<small>' + t.more + '</small></a>' : '') + '</div></div></div>';
    var targets = { friends: [], groups: [] }, meId = null, loaded = false, loading = false;
    var errText = function (e) {
      if (!e) return '';
      var msg = e.message || e.error_description || String(e);
      return (e.code ? '(' + e.code + ') ' : '') + msg;
    };
    var row = function (x, kind) {
      return '<button type="button" class="shc" role="listitem" data-c="' + kind + ':' + esc(x.id) + '">' + avatar(x, kind == 'group') +
        '<span class="shn" title="' + esc(x.name) + '">' + esc(x.name) + '</span><i>' + ic('send', 17, 'snd') + '</i></button>';
    };
    var renderTargets = function (m) {
      var list = m.body.querySelector('.shlist'), input = m.body.querySelector('.shsearch-in');
      if (!list) return;
      var q = input ? input.value.trim().toLowerCase() : '';
      var match = function (x) { return !q || x.name.toLowerCase().indexOf(q) > -1; };
      var friends = targets.friends.filter(match), groups = targets.groups.filter(match), out = '';
      if (friends.length) out += '<div class="shsec">' + esc(t.friends) + '</div>' + friends.map(function (x) { return row(x, 'friend'); }).join('');
      if (groups.length) out += '<div class="shsec">' + esc(t.groups) + '</div>' + groups.map(function (x) { return row(x, 'group'); }).join('');
      list.innerHTML = out || '<div class="shempty">' + esc(q ? t.noResults : t.noChats) + '</div>';
    };
    var loadTargets = async function (m) {
      if (loaded || loading) return;
      loading = true;
      var list = m.body.querySelector('.shlist');
      if (list) list.innerHTML = '<div class="shempty">' + esc(t.loadingChats) + '</div>';
      try {
        if (!window.forumAuth) throw new Error(t.loginChats);
        var sess = await window.forumAuth.auth.getSession();
        var me = sess && sess.data && sess.data.session && sess.data.session.user;
        if (!me) throw new Error(t.loginChats);
        meId = me.id;
        var fr = await window.forumAuth.from('friendships').select('requester_id,addressee_id').eq('status', 'accepted').or('requester_id.eq.' + meId + ',addressee_id.eq.' + meId);
        if (fr.error) throw fr.error;
        var friendIds = [];
        (fr.data || []).forEach(function (x) {
          var other = x.requester_id === meId ? x.addressee_id : x.requester_id;
          if (other && other !== meId && friendIds.indexOf(other) < 0) friendIds.push(other);
        });
        var friends = [];
        if (friendIds.length) {
          var pr = await window.forumAuth.from('profiles').select('id,display_name,avatar_url').in('id', friendIds);
          if (pr.error) throw pr.error;
          var byId = {};
          (pr.data || []).forEach(function (x) { byId[x.id] = x; });
          friends = friendIds.map(function (id) {
            var x = byId[id] || {};
            return { id: id, name: x.display_name || (L == 'en' ? 'User' : 'مستخدم'), avatar: x.avatar_url || '' };
          });
        }
        var mr = await window.forumAuth.from('conversation_members').select('conversation_id').eq('user_id', meId);
        if (mr.error) throw mr.error;
        var convIds = (mr.data || []).map(function (x) { return x.conversation_id; });
        var groups = [];
        if (convIds.length) {
          var cr = await window.forumAuth.from('conversations').select('id,title,is_group').in('id', convIds).eq('is_group', true);
          if (cr.error) throw cr.error;
          groups = (cr.data || []).map(function (x) { return { id: x.id, name: x.title || t.groups, avatar: '' }; });
          if (groups.length) {
            try {
              var av = await window.forumAuth.from('conversations').select('id,avatar_url').in('id', groups.map(function (x) { return x.id; }));
              if (!av.error && av.data) {
                var avById = {};
                av.data.forEach(function (x) { avById[x.id] = x.avatar_url || ''; });
                groups.forEach(function (x) { x.avatar = avById[x.id] || ''; });
              }
            } catch (e) {}
          }
        }
        var byName = function (a, b) { return a.name.localeCompare(b.name, L == 'en' ? 'en' : 'ar'); };
        targets = { friends: friends.sort(byName), groups: groups.sort(byName) };
        loaded = true;
        renderTargets(m);
      } catch (e) {
        if (list) list.innerHTML = '<div class="shempty sherr">' + esc(errText(e) || t.sendFail) + '<button type="button" class="fb shretry" data-a="retryChats">' + esc(t.retry) + '</button></div>';
      } finally { loading = false; }
    };
    var findOrCreateDM = async function (friendId) {
      var rel = await window.forumAuth.from('friendships').select('status').or('and(requester_id.eq.' + meId + ',addressee_id.eq.' + friendId + '),and(requester_id.eq.' + friendId + ',addressee_id.eq.' + meId + ')');
      if (rel.error) throw rel.error;
      var rows = rel.data || [];
      if (rows.some(function (x) { return x.status === 'blocked'; })) throw new Error(L == 'en' ? 'You cannot message this user.' : 'لا يمكنك مراسلة هذا المستخدم.');
      if (!rows.some(function (x) { return x.status === 'accepted'; })) throw new Error(L == 'en' ? 'Messaging is for friends only.' : 'المراسلة للأصدقاء فقط.');
      var mr = await window.forumAuth.from('conversation_members').select('conversation_id').eq('user_id', meId);
      if (mr.error) throw mr.error;
      var ids = (mr.data || []).map(function (x) { return x.conversation_id; });
      if (ids.length) {
        var cr = await window.forumAuth.from('conversations').select('id,is_group').in('id', ids).eq('is_group', false);
        if (cr.error) throw cr.error;
        var dmIds = (cr.data || []).map(function (x) { return x.id; });
        if (dmIds.length) {
          var mm = await window.forumAuth.from('conversation_members').select('conversation_id,user_id').in('conversation_id', dmIds);
          if (mm.error) throw mm.error;
          var members = {};
          (mm.data || []).forEach(function (x) { (members[x.conversation_id] = members[x.conversation_id] || []).push(x.user_id); });
          for (var i = 0; i < dmIds.length; i++) {
            var ms = members[dmIds[i]] || [];
            if (ms.length === 2 && ms.indexOf(meId) > -1 && ms.indexOf(friendId) > -1) return dmIds[i];
          }
        }
      }
      var ins = await window.forumAuth.from('conversations').insert({ is_group: false, created_by: meId }).select('id').single();
      if (ins.error || !ins.data) throw ins.error || new Error(t.sendFail);
      var cid = ins.data.id;
      var mi = await window.forumAuth.from('conversation_members').insert([{ conversation_id: cid, user_id: meId }, { conversation_id: cid, user_id: friendId }]);
      if (mi.error) throw mi.error;
      return cid;
    };
    var sendTarget = async function (kind, id, btn) {
      if (!btn || btn.disabled || btn.classList.contains('done')) return;
      btn.disabled = true;
      btn.classList.add('sending');
      try {
        if (!meId) throw new Error(t.loginChats);
        var cid = kind === 'group' ? id : await findOrCreateDM(id);
        var body = (o.t ? o.t + '\n' : '') + url;
        var ins = await window.forumAuth.from('messages').insert({ conversation_id: cid, sender_id: meId, kind: 'text', body: body }).select('id').single();
        if (ins.error || !ins.data) throw ins.error || new Error(t.sendFail);
        btn.classList.remove('sending');
        btn.classList.add('done');
        var icon = btn.querySelector('i'); if (icon) icon.innerHTML = ic('check', 17);
        toast(t.sentc);
        if (o.onShared) o.onShared();
      } catch (e) {
        btn.disabled = false;
        btn.classList.remove('sending');
        toast(t.sendFail + (errText(e) ? ': ' + errText(e) : ''));
      }
    };
    openModal(t.title, html, function (m) {
      loadTargets(m);
      var input = m.body.querySelector('.shsearch-in');
      if (input) input.addEventListener('input', function () { if (loaded) renderTargets(m); });
      m.body.onclick = function (e) {
        var b = e.target.closest('[data-a],[data-c]'); if (!b) return;
        if (b.dataset.c) {
          var parts = b.dataset.c.split(':');
          sendTarget(parts[0], parts.slice(1).join(':'), b);
          return;
        }
        var a = b.dataset.a;
        if (a == 'copy') { copyText(url, L); }
        else if (a == 'feed') { m.body.querySelector('.shfeed').hidden = !m.body.querySelector('.shfeed').hidden; }
        else if (a == 'chat') { var panel = m.body.querySelector('.shchat'); panel.hidden = !panel.hidden; if (!panel.hidden) loadTargets(m); }
        else if (a == 'retryChats') { loadTargets(m); }
        else if (a == 'pub') { var sh = DB.get('shared', []); sh.unshift({ pid: o.id, text: m.body.querySelector('textarea').value.trim(), w: Date.now() }); DB.set('shared', sh); toast(t.sent); m.close(); if (o.onShared) o.onShared(); }
        else if (a == 'native') { e.preventDefault(); navigator.share({ title: o.t, url: url }).catch(function () {}); }
      };
    });
  };
  /* who reacted: window.showReactors is owned by ui.js (real post_likes -> profiles).
     Do NOT redefine it here: social.js loads AFTER ui.js on every page, and the old
     sample version here (expecting a counts object) silently overwrote the real one,
     so tapping a reaction count opened an empty sheet (user phone report 2026-12-11). */
  var css = '.av2{display:inline-grid;place-items:center;border-radius:50%;background:#0b1f3f;color:#f0cd6e;font-weight:800;overflow:hidden;flex:none;vertical-align:middle}.av2 img{width:100%;height:100%;object-fit:cover;display:block}.av2.g{background:linear-gradient(135deg,#f0cd6e,#d4a533);color:#0b1f3f}' +
    '.fb{height:36px;border-radius:999px;border:1.5px solid #dde1ec;background:#fafbfe;color:#0b1f3f;font:700 13px Tajawal,Poppins,sans-serif;padding:0 14px;cursor:pointer;display:inline-flex;align-items:center;gap:6px;text-decoration:none;white-space:nowrap}.fb:hover{background:#fff8e1}.fb.pri{background:linear-gradient(135deg,#f0cd6e,#d4a533);border-color:transparent}.fb.warn{background:#dc2626;color:#fff;border-color:#dc2626}.fb.ico{width:38px;padding:0;justify-content:center;flex:none}' +
    '.act.sv{flex:none;width:44px;padding:0!important;justify-content:center}.act.sv.on svg{fill:#d4a533;stroke:#b8860b}' +
    '.mdl{position:fixed;inset:0;background:#0b1f3f99;display:grid;place-items:center;z-index:100;padding:16px}.mdc{background:#fff;border-radius:22px;width:100%;max-width:480px;max-height:86vh;display:flex;flex-direction:column;overflow:hidden;box-shadow:0 20px 60px #0b1f3f66}' +
    '.mdh{display:flex;align-items:center;padding:12px 16px;border-bottom:1px solid #eef0f5}.mdh h3{flex:1;font-size:18px;color:#0b1f3f;text-align:center;margin:0}.mdx{width:36px;height:36px;border-radius:50%;border:0;background:#eef0f6;color:#0b1f3f;display:grid;place-items:center;cursor:pointer}.mdb{overflow-y:auto;padding:12px 16px 18px}' +
    '@media(max-width:640px){.mdl{place-items:end center;padding:0}.mdc{border-radius:22px 22px 0 0;max-width:none;max-height:90vh}}' +
    '#sftoast{position:fixed;inset-inline:0;bottom:90px;margin:auto;width:max-content;max-width:90%;background:#0b1f3f;color:#f0cd6e;padding:10px 20px;border-radius:999px;font:700 14px Tajawal,Poppins,sans-serif;opacity:0;transform:translateY(10px);transition:.3s;pointer-events:none;z-index:200}#sftoast.show{opacity:1;transform:none}#sftoast.show.action{pointer-events:auto}' +
    '.shrow{display:flex;gap:8px}.shu{flex:1;min-width:0;height:36px;border:1.5px solid #dde1ec;border-radius:999px;padding:0 14px;font:13px Poppins,sans-serif;direction:ltr;background:#fafbfe;color:#6b7488}' +
    '.shi{display:flex;gap:14px;align-items:center;width:100%;text-align:start;border:0;background:none;padding:12px 4px;margin-top:8px;cursor:pointer;color:#0b1f3f;font-family:inherit;border-top:1px solid #eef0f5}.shi small{display:block;color:#6b7488;font-weight:400}.shi b{font-size:15px}.shi>.ic{background:#fff8e1;border-radius:50%;padding:10px;width:44px;height:44px;color:#b8860b}' +
    '.shfeed textarea{width:100%;min-height:80px;border:1.5px solid #dde1ec;border-radius:14px;padding:10px 14px;font:inherit;background:#fafbfe;margin:6px 0}.shfeed{margin-bottom:8px}.shfeed[hidden],.shchat[hidden]{display:none}' +
    '.shsearch{display:flex;align-items:center;gap:8px;height:42px;border:1.5px solid #dde1ec;border-radius:999px;padding:0 14px;background:#fafbfe;color:#6b7488;margin:4px 0 6px}.shsearch-in{flex:1;min-width:0;border:0;outline:0;background:transparent;font:600 14px Tajawal,Poppins,sans-serif;color:#0b1f3f}.shlist{max-height:320px;overflow-y:auto;overscroll-behavior:contain;padding-inline-end:2px}.shsec{position:sticky;top:0;z-index:1;background:#fff;color:#b8860b;font:800 12.5px Tajawal,Poppins,sans-serif;padding:9px 4px 5px}.shempty{color:#6b7488;text-align:center;padding:18px 10px;line-height:1.8}.sherr{display:grid;justify-items:center;gap:10px}.shretry{height:34px}' +
    '.shc{display:flex;align-items:center;gap:12px;width:100%;min-height:56px;border:0;border-radius:14px;background:none;padding:7px 6px;cursor:pointer;font:700 14.5px Tajawal,Poppins,sans-serif;color:#0b1f3f;text-align:start;box-sizing:border-box}.shc .shav{width:42px;height:42px;flex:0 0 42px;font-size:17px}.shc .shn{flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.shc i{flex:0 0 auto;display:grid;place-items:center;color:#b8860b}.shc:hover{background:#fffbee}.shc:disabled{opacity:.65;cursor:default}.shc.done i{color:#16a34a}' +
    '.shx{border-top:1px solid #eef0f5;margin-top:10px;padding-top:12px}.shx b{font-size:14px;color:#6b7488}.shx>div{display:flex;gap:12px;flex-wrap:wrap;margin-top:10px}.shx a{display:grid;justify-items:center;gap:4px;text-decoration:none;color:#0b1f3f;font:600 12px Poppins,sans-serif;width:62px}' +
    '.sbd{width:46px;height:46px;border-radius:50%;display:grid;place-items:center;color:#fff}' +
    '.rxt{display:flex;gap:4px;overflow-x:auto;border-bottom:1px solid #eef0f5;margin-bottom:8px}.rxt button{border:0;background:none;padding:8px 12px;cursor:pointer;font:700 14px Tajawal,Poppins,sans-serif;color:#6b7488;display:inline-flex;gap:5px;align-items:center;white-space:nowrap;border-bottom:3px solid transparent}.rxt button.on{color:#0b1f3f;border-bottom-color:#d4a533}' +
    '.rxr{display:flex;align-items:center;gap:12px;padding:8px 0}.rxa{position:relative;display:block;text-decoration:none}.rxb2{position:absolute;bottom:-4px;inset-inline-end:-4px;display:block;background:#fff;border-radius:50%;line-height:0;padding:1px}.rxn{flex:1;min-width:0;font-weight:700}.rxn a{color:#0b1f3f;text-decoration:none}.rxf{display:flex;gap:6px}';
  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
})();
/* saved posts + groups catalogue */
(function () {
  window.isSaved = function (id) { return (DB.get('saved', [])).indexOf(String(id)) > -1; };
  window.toggleSaved = function (id) {
    var l = DB.get('saved', []), i = l.indexOf(String(id)), L = document.documentElement.lang == 'en' ? 'en' : 'ar';
    if (i > -1) { l.splice(i, 1); toast(L == 'en' ? 'Removed from saved' : 'أُزيل من المحفوظات'); } else { l.unshift(String(id)); toast(L == 'en' ? 'Saved' : 'تم الحفظ'); }
    DB.set('saved', l); return i < 0;
  };
  window.GROUPS = [
    { id: 'g2', n: ['مجموعة هياكل البيانات', 'Data Structures Group'], d: ['نقاش ومراجع وأسئلة سنوات سابقة لمادة هياكل البيانات.', 'Discussion, references and past questions for data structures.'], m: [1, 2, 4], tag: ['الحاسوب', 'Computing'] },
    { id: 'g10', n: ['طلاب جامعة الخرطوم', 'University of Khartoum Students'], d: ['مجموعة عامة لطلاب جامعة الخرطوم من كل الكليات.', 'A general group for University of Khartoum students from all faculties.'], m: [1, 6, 10], tag: ['جامعة', 'University'] },
    { id: 'g11', n: ['مجتمع المبرمجين', 'Programmers Community'], d: ['تبادل الخبرات والمشاريع وفرص التدريب في البرمجة.', 'Share experience, projects and programming internships.'], m: [2, 11, 12], tag: ['الحاسوب', 'Computing'] },
    { id: 'g12', n: ['طلاب الطب والعلوم الصحية', 'Medicine & Health Students'], d: ['ملخصات ومراجع ونقاشات لطلاب الطب.', 'Summaries, references and discussions for medical students.'], m: [3, 7], tag: ['الطب', 'Medicine'] },
    { id: 'g13', n: ['مبادرة التطوع الطلابي', 'Student Volunteering Initiative'], d: ['فعاليات تطوعية وحملات خدمة المجتمع.', 'Volunteer events and community-service campaigns.'], m: [5, 9, 8], tag: ['أنشطة', 'Activities'] },
    { id: 'g14', n: ['سوق الكتب المستعملة', 'Used Books Market'], d: ['بيع وشراء وتبادل الكتب الجامعية.', 'Buy, sell and swap university books.'], m: [3, 4, 6], tag: ['سوق', 'Market'] }
  ];
  window.joinedGroups = function () { return DB.get('groups', ['g2']); };
})();
/* Moderation helpers (hide post / block user / admin ban from posting).
   Hide is per-user and browser-only (localStorage, same pattern as
   saved posts); block reuses the Supabase friendships status='blocked'
   mechanism from friends.html; ban toggles profiles.banned_from_posting
   (migration forum-pages-banned-from-posting-20261211.sql). */
(function () {
  var _isUuid = function (s) { return typeof s === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(s); };
  /* --- Hide post (browser-only) --- */
  window.hiddenPostIds = function () { return (DB.get('hiddenPosts', []) || []).map(function (x) { return String(x.id); }); };
  window.hiddenPostTitles = function () { return DB.get('hiddenPosts', []) || []; };
  window.isPostHidden = function (id) { return window.hiddenPostIds().indexOf(String(id)) > -1; };
  window.hidePost = function (id, title) {
    if (window.POSTS && window.POSTS[id] && window.POSTS[id].u === window.ASSISTANT_ID) return false;
    var l = DB.get('hiddenPosts', []) || [];
    if (l.some(function (x) { return String(x.id) === String(id); })) return false;
    l.unshift({ id: String(id), t: title || '' });
    DB.set('hiddenPosts', l);
    return true;
  };
  window.unhidePost = function (id) {
    var l = (DB.get('hiddenPosts', []) || []).filter(function (x) { return String(x.id) !== String(id); });
    DB.set('hiddenPosts', l);
  };
  /* --- Hide comment (browser-only, same pattern as hide post) --- */
  window.hiddenCommentIds = function () { return (DB.get('hiddenComments', []) || []).map(function (x) { return String(x.id); }); };
  window.hiddenCommentItems = function () { return DB.get('hiddenComments', []) || []; };
  window.isCommentHidden = function (id) { return window.hiddenCommentIds().indexOf(String(id)) > -1; };
  window.hideComment = function (id, meta) {
    meta = meta || {};
    if (meta.authorId === window.ASSISTANT_ID) return false;
    var l = DB.get('hiddenComments', []) || [];
    if (l.some(function (x) { return String(x.id) === String(id); })) return false;
    l.unshift({ id: String(id), postId: meta.postId ? String(meta.postId) : '', t: meta.text || '', a: meta.author || '', p: meta.postTitle || '' });
    DB.set('hiddenComments', l);
    return true;
  };
  window.unhideComment = function (id) {
    var l = (DB.get('hiddenComments', []) || []).filter(function (x) { return String(x.id) !== String(id); });
    DB.set('hiddenComments', l);
  };
  /* Toast with one action button (used for hide → تراجع). */
  window.toastAction = function (msg, btnLabel, onClick) {
    var e = document.getElementById('sftoast');
    if (!e) { e = document.createElement('div'); e.id = 'sftoast'; document.body.appendChild(e); }
    e.innerHTML = '';
    var s = document.createElement('span'); s.textContent = msg; e.appendChild(s);
    var b = document.createElement('button'); b.type = 'button'; b.textContent = btnLabel;
    b.style.cssText = 'margin-inline-start:12px;border:0;background:none;color:#f0cd6e;font:800 14px Tajawal,Poppins,sans-serif;cursor:pointer;text-decoration:underline';
    b.onclick = function () { e.className = ''; clearTimeout(e._t); if (onClick) onClick(); };
    e.appendChild(b);
    e.className = 'show action'; clearTimeout(e._t); e._t = setTimeout(function () { e.className = ''; }, 4500);
  };
  /* --- Blocked users (Supabase friendships status='blocked') --- */
  window.BLOCKED_SET = new Set((function () { try { return (DB.get('fr', { b: [] }).b || []).map(function (x) { return String(x); }); } catch (e) { return []; } })());
  window.isBlockedAuthor = function (aid) { return !!aid && aid !== window.ASSISTANT_ID && window.BLOCKED_SET.has(String(aid)); };
  var _blkP = null;
  window.loadBlockedIds = function () {
    if (_blkP) return _blkP;
    _blkP = (async function () {
      try {
        if (window.forumAuth) {
          var s = await window.forumAuth.auth.getSession();
          var me = s.data && s.data.session && s.data.session.user;
          if (me) {
            var r = await window.forumAuth.from('friendships').select('addressee_id').eq('requester_id', me.id).eq('status', 'blocked');
            (r.data || []).forEach(function (x) { window.BLOCKED_SET.add(String(x.addressee_id)); });
          }
        }
      } catch (e) {}
      try { (DB.get('fr', { b: [] }).b || []).forEach(function (x) { window.BLOCKED_SET.add(String(x)); }); } catch (e) {}
      return window.BLOCKED_SET;
    })();
    return _blkP;
  };
  /* Block a real user: delete any friendship rows both ways, then insert
     status='blocked' (exactly like friends.html frAction('block')). */
  window.blockUserById = async function (uid) {
    if (uid === window.ASSISTANT_ID) throw new Error('protected');
    if (!_isUuid(uid)) throw new Error('not-a-user');
    if (!window.forumAuth) throw new Error('no-auth');
    var s = await window.forumAuth.auth.getSession();
    var me = s.data && s.data.session && s.data.session.user;
    if (!me) throw new Error('no-session');
    await window.forumAuth.from('friendships').delete().eq('requester_id', me.id).eq('addressee_id', uid);
    await window.forumAuth.from('friendships').delete().eq('requester_id', uid).eq('addressee_id', me.id);
    var r = await window.forumAuth.from('friendships').insert({ requester_id: me.id, addressee_id: uid, status: 'blocked' });
    if (r.error) throw r.error;
    window.BLOCKED_SET.add(String(uid));
    return { ok: true };
  };
  window.confirmBlockUser = function (name, L, onDone) {
    L = L || 'ar';
    var t = L == 'en'
      ? { blk: 'Block user', q: 'You will no longer see this person\u2019s posts or messages.', yes: 'Block', no: 'Cancel' }
      : { blk: 'حظر المستخدم', q: 'لن ترى منشورات هذا الشخص ولا رسائله.', yes: 'حظر', no: 'إلغاء' };
    var esc = function (v) { return String(v == null ? '' : v).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
    var old = document.getElementById('blkmd'); if (old) old.remove();
    var o = document.createElement('div'); o.className = 'mdl'; o.id = 'blkmd';
    o.innerHTML = '<div class="mdc"><div class="mdh"><h3></h3><button type="button" class="mdx" aria-label="close">' + ic('close', 20) + '</button></div><div class="mdb">'
      + '<p style="line-height:1.9;color:#0b1f3f;font-weight:700;margin:4px 0 16px">' + esc(t.q) + '</p>'
      + '<div style="display:flex;gap:8px"><button type="button" id="blkyes" style="flex:1;height:46px;border:0;border-radius:999px;background:#dc2626;color:#fff;font:700 15px Tajawal,Poppins,sans-serif;cursor:pointer">' + esc(t.yes) + '</button>'
      + '<button type="button" id="blkno" style="flex:1;height:46px;border:1.5px solid #dde1ec;border-radius:999px;background:#fafbfe;color:#0b1f3f;font:700 15px Tajawal,Poppins,sans-serif;cursor:pointer">' + esc(t.no) + '</button></div></div></div>';
    o.querySelector('h3').textContent = t.blk + (name ? ' — ' + name : ''); document.body.appendChild(o);
    var done = false;
    var close = function () { o.remove(); document.removeEventListener('keydown', escKey); };
    var escKey = function (e) { if (e.key == 'Escape' && !done) close(); };
    o.onclick = function (e) { if (!done && (e.target === o || e.target.closest('.mdx'))) close(); };
    document.addEventListener('keydown', escKey);
    o.querySelector('#blkno').onclick = function () { close(); };
    o.querySelector('#blkyes').onclick = function () { if (done) return; done = true; close(); if (onDone) onDone(true); };
  };
  /* --- Admin ban from posting --- */
  window.banUserFromPosting = async function (uid, banned) {
    if (uid === window.ASSISTANT_ID && banned) throw new Error('protected');
    if (!_isUuid(uid)) throw new Error('not-a-user');
    if (!window.forumAuth) throw new Error('no-auth');
    var r = await window.forumAuth.from('profiles').update({ banned_from_posting: !!banned }).eq('id', uid);
    if (r.error) throw r.error;
    return { ok: true };
  };
  window.confirmBanUser = function (name, banned, L, onDone) {
    L = L || 'ar';
    var t;
    if (banned) t = L == 'en'
      ? { ttl: 'Ban from posting', q: 'This user will no longer be able to publish posts.', yes: 'Ban from posting', no: 'Cancel' }
      : { ttl: 'حظر من النشر', q: 'سيُمنع هذا المستخدم من النشر.', yes: 'حظر من النشر', no: 'إلغاء' };
    else t = L == 'en'
      ? { ttl: 'Unban from posting', q: 'This user will be able to publish posts again.', yes: 'Unban', no: 'Cancel' }
      : { ttl: 'فك حظر النشر', q: 'سيسمح لهذا المستخدم بالنشر مجدداً.', yes: 'فك الحظر', no: 'إلغاء' };
    var esc = function (v) { return String(v == null ? '' : v).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
    var old = document.getElementById('banmd'); if (old) old.remove();
    var o = document.createElement('div'); o.className = 'mdl'; o.id = 'banmd';
    o.innerHTML = '<div class="mdc"><div class="mdh"><h3></h3><button type="button" class="mdx" aria-label="close">' + ic('close', 20) + '</button></div><div class="mdb">'
      + '<p style="line-height:1.9;color:#0b1f3f;font-weight:700;margin:4px 0 16px">' + esc(t.q) + '</p>'
      + '<div style="display:flex;gap:8px"><button type="button" id="banyes" style="flex:1;height:46px;border:0;border-radius:999px;background:#dc2626;color:#fff;font:700 15px Tajawal,Poppins,sans-serif;cursor:pointer">' + esc(t.yes) + '</button>'
      + '<button type="button" id="banno" style="flex:1;height:46px;border:1.5px solid #dde1ec;border-radius:999px;background:#fafbfe;color:#0b1f3f;font:700 15px Tajawal,Poppins,sans-serif;cursor:pointer">' + esc(t.no) + '</button></div></div></div>';
    o.querySelector('h3').textContent = t.ttl + (name ? ' — ' + name : ''); document.body.appendChild(o);
    var done = false;
    var close = function () { o.remove(); document.removeEventListener('keydown', escKey); };
    var escKey = function (e) { if (e.key == 'Escape' && !done) close(); };
    o.onclick = function (e) { if (!done && (e.target === o || e.target.closest('.mdx'))) close(); };
    document.addEventListener('keydown', escKey);
    o.querySelector('#banno').onclick = function () { close(); };
    o.querySelector('#banyes').onclick = function () { if (done) return; done = true; close(); if (onDone) onDone(true); };
  };
})();

/* «مساعد المنتدى» public replies (2026-12-12): after publishing a post
   or comment, ask the server to reply as the assistant when the text
   explicitly tags it (@مساعد المنتدى), OR when it is the author's
   first comment on one of the assistant's own posts (caller passes
   firstOnAssistantPost; top-level only). Server re-verifies everything
   (including first-time); this client check only avoids useless calls. */
(function () {
  var ASSISTANT_ID = '9f4f927e-5f90-4e3b-95b9-7388a8ba6e11';
  window.AI_ASSISTANT_ID = ASSISTANT_ID;
  window.aiMentionsAssistant = function (text) {
    var t = String(text || '').replace(/[ً-ْـ]/g, '');
    return /@\s*(مساعد[\s_]*المنتدى|مساعدالمنتدى|assistant\b)/i.test(t);
  };
  /* o: {kind, id, text, postAuthorId, parentAuthorId,
         firstOnAssistantPost} — may the assistant reply publicly? */
  window.aiAssistantMayReply = function (o) {
    if (!o) return false;
    if (window.aiMentionsAssistant(o.text)) return true;
    return o.kind === 'comment' && !!o.firstOnAssistantPost &&
      o.postAuthorId === ASSISTANT_ID && !o.parentAuthorId;
  };
  /* Resolves to the server JSON (or null); never throws.
     Retry-until-success (user rule 2026-12-12): transient failure is
     retried every 10s until the successful reply arrives — only the
     successful comment is ever delivered, no «تعذر» message. */
  window.aiMentionCheck = async function (o) {
    if (!o || !o.id || !window.forumAuth) return null;
    if (!window.aiAssistantMayReply(o)) return null;
    for (;;) {
      var j = null;
      try {
        var ses = await window.forumAuth.auth.getSession();
        var tok = ses && ses.data && ses.data.session &&
          ses.data.session.access_token;
        if (!tok) return null;
        var r = await fetch('/api/assistant', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: 'Bearer ' + tok
          },
          body: JSON.stringify({ mode: 'mention', kind: o.kind, id: o.id })
        });
        try { j = await r.json(); } catch (e) { j = null; }
      } catch (e) { j = null; }
      if (j && (j.ok || !j.retry &&
          ['ai_failed', 'insert_failed', 'claim_unavailable',
           'eligibility_unavailable'].indexOf(j.error) === -1)) {
        return j;
      }
      await new Promise(function (res) { setTimeout(res, 10000); });
    }
  };
})();

/* Mention suggestions for comment composers (2026-12-12): typing @
   opens a list with «مساعد المنتدى» pinned FIRST (user rule), then
   thread participants matching the query. provider() returns
   [{id, name}] candidates (assistant excluded; added here). */
(function () {
  var ASSISTANT = { id: '9f4f927e-5f90-4e3b-95b9-7388a8ba6e11',
    name: 'مساعد المنتدى', sub: 'مساعد ذكاء اصطناعي — رد فوري عند التاغ' };
  function norm(s) {
    return String(s || '').replace(/[ً-ْـ]/g, '').trim().toLowerCase();
  }
  window.mentionCandidates = function (query, people) {
    var q = norm(query);
    var out = [];
    if (!q || 'مساعد المنتدى'.indexOf(q) === 0 ||
        'assistant'.indexOf(q) === 0 || q.indexOf('مساعد') === 0) {
      out.push(ASSISTANT);
    }
    (people || []).forEach(function (person) {
      if (!person || !person.name || person.id === ASSISTANT.id) return;
      if (out.some(function (x) { return x.id === person.id; })) return;
      if (!q || norm(person.name).indexOf(q) >= 0) out.push(person);
    });
    return out.slice(0, 6);
  };
  window.attachMentionBox = function (ta, provider) {
    if (!ta || ta.dataset.mentionBox) return;
    ta.dataset.mentionBox = '1';
    if (!document.getElementById('mentionBoxCss')) {
      var st = document.createElement('style');
      st.id = 'mentionBoxCss';
      st.textContent = '.mention-box{position:absolute;inset-inline:0;bottom:calc(100% + 6px);background:#fff;border:1px solid #e5e0d0;border-radius:14px;box-shadow:0 10px 30px rgba(11,31,63,.18);overflow:hidden;z-index:40}' +
        '.mention-item{display:flex;align-items:center;gap:10px;width:100%;padding:10px 14px;background:none;border:0;border-bottom:1px solid #f3efe2;cursor:pointer;text-align:start;font:inherit}' +
        '.mention-item:last-child{border-bottom:0}.mention-item:active{background:#f7f3e6}' +
        '.mention-av{width:34px;height:34px;border-radius:50%;background:#0b1f3f;color:#f0cd6e;display:grid;place-items:center;font-weight:800;flex:none}' +
        '.mention-nm{font-weight:700;color:#0b1f3f}.mention-sub{display:block;font-size:12px;color:#8a8570;font-weight:400}';
      document.head.appendChild(st);
    }
    var wrap = ta.closest('.cp') || ta.parentElement;
    if (wrap && getComputedStyle(wrap).position === 'static') {
      wrap.style.position = 'relative';
    }
    var box = document.createElement('div');
    box.className = 'mention-box';
    box.hidden = true;
    wrap.appendChild(box);
    var match = null;
    function close() { box.hidden = true; match = null; }
    function render() {
      var caret = ta.selectionStart == null ? ta.value.length : ta.selectionStart;
      var before = ta.value.slice(0, caret);
      var m = before.match(/(^|\s)@([^\n@]{0,30})$/);
      if (!m) { close(); return; }
      var query = m[2];
      var people = [];
      try { people = provider ? provider() : []; } catch (e) { people = []; }
      var items = window.mentionCandidates(query, people);
      if (!items.length) { close(); return; }
      match = { start: caret - query.length - 1, end: caret };
      box.innerHTML = '';
      items.forEach(function (person) {
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'mention-item';
        var av = document.createElement('span');
        av.className = 'mention-av';
        av.textContent = (person.name || '؟').charAt(0);
        var tx = document.createElement('span');
        tx.className = 'mention-nm';
        tx.textContent = '@' + person.name;
        if (person.sub) {
          var sub = document.createElement('span');
          sub.className = 'mention-sub';
          sub.textContent = person.sub;
          tx.appendChild(sub);
        }
        b.appendChild(av); b.appendChild(tx);
        b.addEventListener('mousedown', function (e) { e.preventDefault(); });
        b.addEventListener('click', function () {
          if (!match) return;
          var insert = '@' + person.name + ' ';
          ta.value = ta.value.slice(0, match.start) + insert +
            ta.value.slice(match.end);
          var pos = match.start + insert.length;
          close();
          ta.focus();
          try { ta.setSelectionRange(pos, pos); } catch (e) {}
          ta.dispatchEvent(new Event('input', { bubbles: true }));
        });
        box.appendChild(b);
      });
      box.hidden = false;
    }
    ta.addEventListener('input', render);
    ta.addEventListener('click', render);
    ta.addEventListener('blur', function () { setTimeout(close, 150); });
  };
})();
