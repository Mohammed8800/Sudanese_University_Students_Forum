/* Shared UI kit: icon set, designed reactions, reaction picker, GIF panel */
(function () {
  window.ASSISTANT_ID = '9f4f927e-5f90-4e3b-95b9-7388a8ba6e11'; /* official «مساعد المنتدى» — protected: no report/hide/block/ban/delete */
  var D = ' fill="currentColor" fill-opacity=".13" stroke="none"';
  var ICONS = {
    image: '<rect x="3" y="4" width="18" height="16" rx="3.5"' + D + '/><rect x="3" y="4" width="18" height="16" rx="3.5"/><circle cx="9" cy="9.6" r="1.8"/><path d="M4 17.5l5-5 4 4 2.5-2.5L20 18"/>',
    video: '<rect x="3" y="6" width="13.5" height="12" rx="3.5"' + D + '/><rect x="3" y="6" width="13.5" height="12" rx="3.5"/><path d="M16.5 10.8l4.500-2.800v8l-4.500-2.800z"/>',
    file: '<path d="M14 3H7.500A2.500 2.500 0 005 5.500v13A2.500 2.500 0 007.500 21h9a2.500 2.500 0 002.500-2.500V8z"' + D + '/><path d="M14 3H7.500A2.500 2.500 0 005 5.500v13A2.500 2.500 0 007.500 21h9a2.500 2.500 0 002.500-2.500V8z"/><path d="M14 3v5h5M9 13h6M9 16.500h4"/>',
    tag: '<path d="M3 12.500V5a2 2 0 012-2h7.500l8.500 8.500a2 2 0 010 2.800l-6.200 6.200a2 2 0 01-2.800 0z"' + D + '/><path d="M3 12.500V5a2 2 0 012-2h7.500l8.500 8.500a2 2 0 010 2.800l-6.200 6.200a2 2 0 01-2.800 0z"/><circle cx="7.800" cy="7.800" r="1.400"/>',
    comment: '<path d="M5 4h14a2 2 0 012 2v9a2 2 0 01-2 2h-7l-5 4v-4H5a2 2 0 01-2-2V6a2 2 0 012-2z"' + D + '/><path d="M5 4h14a2 2 0 012 2v9a2 2 0 01-2 2h-7l-5 4v-4H5a2 2 0 01-2-2V6a2 2 0 012-2z"/>',
    reply: '<path d="M9 14L4 9l5-5"/><path d="M4 9h9a7 7 0 017 7v2"/>',
    send: '<path d="M22 2L11 13"/><path d="M22 2l-7 20-4-9-9-4z"' + D + '/><path d="M22 2l-7 20-4-9-9-4z"/>',
    mic: '<rect x="9" y="3" width="6" height="12" rx="3"' + D + '/><rect x="9" y="3" width="6" height="12" rx="3"/><path d="M5 11a7 7 0 0014 0M12 18v3M9 21h6"/>',
    smile: '<circle cx="12" cy="12" r="9"' + D + '/><circle cx="12" cy="12" r="9"/><path d="M8 14.200a4.500 4.500 0 008 0"/><path d="M9 9.800h.01M15 9.800h.01" stroke-width="2.800"/>',
    clip: '<path d="M21 12l-8.500 8.500a5 5 0 01-7-7L14 5a3.500 3.500 0 015 5l-8.500 8.500a2 2 0 01-3-3L15 8"/>',
    search: '<circle cx="11" cy="11" r="7"' + D + '/><circle cx="11" cy="11" r="7"/><path d="M21 21l-5-5"/>',
    arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    close: '<path d="M6 6l12 12M18 6L6 18"/>',
    trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 12.500a1 1 0 001 .9h8a1 1 0 001-.9L18 7M9 7V4h6v3"/>',
    play: '<path d="M8 5.200v13.600a.8.8 0 001.200.7l11-6.800a.8.8 0 000-1.400l-11-6.800A.8.8 0 008 5.200z" fill="currentColor" stroke="none"/>',
    pause: '<rect x="6" y="5" width="4" height="14" rx="1.500" fill="currentColor" stroke="none"/><rect x="14" y="5" width="4" height="14" rx="1.500" fill="currentColor" stroke="none"/>',
    gif: '<rect x="2.500" y="5.500" width="19" height="13" rx="3.500"' + D + '/><rect x="2.500" y="5.500" width="19" height="13" rx="3.500"/><text x="12" y="15" text-anchor="middle" font-size="7.200" font-weight="800" font-family="Poppins,Arial,sans-serif" fill="currentColor" stroke="none">GIF</text>',
    checks: '<path d="M2 12.500l4 4L14.500 7"/><path d="M9.500 15.500l1 1L19 7"/>',
    share: '<circle cx="18" cy="5" r="2.500"/><circle cx="6" cy="12" r="2.500"/><circle cx="18" cy="19" r="2.500"/><path d="M8.200 10.800l7.600-4.400M8.200 13.200l7.600 4.400"/>',
    like: '<path d="M7 11v9H4a1 1 0 01-1-1v-7a1 1 0 011-1z"' + D + '/><path d="M7 11l4-8a2.200 2.200 0 012.200 2.600L12.800 9H19a2 2 0 012 2.300l-1.300 7A2 2 0 0117.700 20H7M7 11v9H4a1 1 0 01-1-1v-7a1 1 0 011-1z"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    wave: '<path d="M3 12h2M7 8v8M11 5v14M15 8v8M19 10v4M22 12h-1"/>',
    userminus: '<circle cx="9" cy="8" r="3.500"/><path d="M2.500 20c0-3.700 2.900-6 6.500-6s6.500 2.300 6.500 6M16 11h6"/>',
    download: '<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>',
    zoom: '<circle cx="11" cy="11" r="7"/><path d="M21 21l-5-5M11 8v6M8 11h6"/>',
    bold: '<path d="M7 5h6.500a3.500 3.500 0 010 7H7zM7 12h7.500a3.500 3.500 0 010 7H7z"/>',
    italic: '<path d="M14 4h-4M14 20h-4M15 4L9 20"/>',
    underline: '<path d="M7 4v7a5 5 0 0010 0V4M5 20h14"/>',
    textcolor: '<path d="M6 16L12 4l6 12M8.200 12h7.600"/>',
    highlight: '<path d="M9 11l5-5 4 4-5 5zM9 11l-3 6 3-1M5 21h14"/>',
    eraser: '<path d="M4 16l9-9 6 6-6 6H7z"/><path d="M13 20h7"/>',
    palette: '<path d="M12 3a9 9 0 100 18c1.500 0 2-1 1.500-2s0-2.500 1.500-2.500H17a4 4 0 004-4c0-5-4-9.500-9-9.500z"/><circle cx="7.500" cy="11" r="1.100"/><circle cx="10" cy="7" r="1.100"/><circle cx="15" cy="7" r="1.100"/>',
    sticker: '<path d="M5 4h10l5 5v9a2 2 0 01-2 2H5a2 2 0 01-2-2V6a2 2 0 012-2z"/><path d="M15 4v4a1 1 0 001 1h4M8.500 14a4 4 0 007 0M9 10.500h.01M13.500 10.500h.01"/>',
    speaker: '<path d="M4 9v6h4l5 4V5L8 9z"/><path d="M16 8.500a5 5 0 010 7M18.500 6a8.500 8.500 0 010 12"/>',
    headset: '<path d="M4 14v-2a8 8 0 0116 0v2"/><path d="M4 14h3v5H5a1 1 0 01-1-1zM20 14h-3v5h2a1 1 0 001-1zM17 19v1a2 2 0 01-2 2h-3"/>',
    planner: '<rect x="4" y="5" width="16" height="15" rx="3"/><path d="M4 10h16M9 3v4M15 3v4M8 15l2 2 4-4"/>',
    users: '<circle cx="9" cy="8" r="3.200"/><path d="M3 20c0-3.500 2.800-5.500 6-5.500s6 2 6 5.500"/><circle cx="17" cy="9" r="2.500"/><path d="M16 14.500c3 0 5 1.600 5 4.500"/>',
    user: '<circle cx="12" cy="8" r="4"' + D + '/><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.500 4-7 8-7s8 2.500 8 7"/>',
    userplus: '<circle cx="9" cy="8" r="3.500"/><path d="M2.500 20c0-3.700 2.900-6 6.500-6s6.500 2.300 6.500 6M19 8v6M16 11h6"/>',
    usercheck: '<circle cx="9" cy="8" r="3.500"/><path d="M2.500 20c0-3.700 2.900-6 6.500-6s6.500 2.300 6.500 6M16 11l2 2 4-4"/>',
    gear: '<circle cx="12" cy="12" r="3"/><path d="M19.400 15a1.700 1.700 0 00.3 1.800l.1.1a2 2 0 11-2.800 2.800l-.1-.1a1.700 1.700 0 00-1.800-.3 1.700 1.700 0 00-1 1.500V21a2 2 0 11-4 0v-.1a1.700 1.700 0 00-1.100-1.500 1.700 1.700 0 00-1.800.3l-.1.1a2 2 0 11-2.800-2.800l.1-.1a1.700 1.700 0 00.3-1.800 1.700 1.700 0 00-1.500-1H3a2 2 0 110-4h.1a1.700 1.700 0 001.500-1.100 1.700 1.700 0 00-.3-1.800l-.1-.1a2 2 0 112.800-2.800l.1.1a1.700 1.700 0 001.800.3H9a1.700 1.700 0 001-1.500V3a2 2 0 114 0v.1a1.700 1.700 0 001 1.500 1.700 1.700 0 001.800-.3l.1-.1a2 2 0 112.800 2.800l-.1.1a1.700 1.700 0 00-.3 1.800V9a1.700 1.700 0 001.500 1H21a2 2 0 110 4h-.1a1.700 1.700 0 00-1.500 1z"/>',
    lock: '<rect x="4" y="10.500" width="16" height="10.500" rx="3"' + D + '/><rect x="4" y="10.500" width="16" height="10.500" rx="3"/><path d="M8 10.500V7.500a4 4 0 018 0v3"/>',
    shield: '<path d="M12 3l8 3v6c0 5-3.500 8-8 9-4.500-1-8-4-8-9V6z"' + D + '/><path d="M12 3l8 3v6c0 5-3.500 8-8 9-4.500-1-8-4-8-9V6z"/><path d="M9 12l2 2 4-4"/>',
    bell: '<path d="M6 17V11a6 6 0 0112 0v6l2 2H4z"' + D + '/><path d="M6 17V11a6 6 0 0112 0v6l2 2H4z"/><path d="M10 21h4"/>',
    mute: '<path d="M11 5L6 9H3v6h3l5 4z"/><path d="M22 9l-6 6M16 9l6 6"/>',
    link: '<path d="M10 14a4 4 0 005.700 0l3-3a4 4 0 00-5.700-5.700l-1 1"/><path d="M14 10a4 4 0 00-5.700 0l-3 3a4 4 0 005.700 5.700l1-1"/>',
    library: '<path d="m16 6 4 14"/><path d="M12 6v14"/><path d="M8 8v12"/><path d="M4 4v16"/>',
    copy: '<rect x="9" y="9" width="11" height="11" rx="2.500"' + D + '/><rect x="9" y="9" width="11" height="11" rx="2.500"/><path d="M5 15V6.500A2.500 2.500 0 017.500 4H15"/>',
    edit: '<path d="M4 20h4L19 9a2.800 2.800 0 00-4-4L4 16z"/><path d="M13.500 6.500l4 4"/>',
    more: '<circle cx="5" cy="12" r="1.700" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.700" fill="currentColor" stroke="none"/><circle cx="19" cy="12" r="1.700" fill="currentColor" stroke="none"/>',
    logout: '<path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4M16 17l5-5-5-5M21 12H9"/>',
    camera: '<path d="M4 8a2 2 0 012-2h2l1.500-2h5L16 6h2a2 2 0 012 2v10a2 2 0 01-2 2H6a2 2 0 01-2-2z"' + D + '/><path d="M4 8a2 2 0 012-2h2l1.500-2h5L16 6h2a2 2 0 012 2v10a2 2 0 01-2 2H6a2 2 0 01-2-2z"/><circle cx="12" cy="13" r="3.500"/>',
    forward: '<path d="M15 14l5-5-5-5"/><path d="M20 9h-9a7 7 0 00-7 7v2"/>',
    star: '<path d="M12 3l2.700 5.600 6.100.9-4.400 4.300 1 6.100L12 17l-5.400 2.900 1-6.100L3.200 9.500l6.100-.9z"' + D + '/><path d="M12 3l2.700 5.600 6.100.9-4.400 4.300 1 6.100L12 17l-5.400 2.900 1-6.100L3.200 9.500l6.100-.9z"/>',
    pin: '<path d="M12 17v5M8 3h8l-1 6 3 3H6l3-3z"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.500 2"/>',
    eye: '<path d="M2 12s3.500-7 10-7 10 7 10 7-3.500 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    block: '<circle cx="12" cy="12" r="9"/><path d="M5.600 5.600l12.800 12.800"/>',
    bookmark: '<path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/>',
    check: '<path d="M5 12.500l4.500 4.500L19 7"/>',
    globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>',
    chev: '<path d="M9 6l6 6-6 6"/>',
    down: '<path d="M6 9l6 6 6-6"/>',
    mail: '<rect x="3" y="5" width="18" height="14" rx="3"/><path d="M3.500 7l8.500 6 8.500-6"/>',
    home: '<path d="M3 11l9-8 9 8v9a1 1 0 01-1 1h-5v-6H9v6H4a1 1 0 01-1-1z"/>',
    trashx: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 12.500a1 1 0 001 .9h8a1 1 0 001-.9L18 7M9 7V4h6v3"/>',
    people: '<circle cx="9" cy="8" r="3.200"/><path d="M3 20c0-3.500 2.800-5.500 6-5.500s6 2 6 5.500M17 5.500a3 3 0 010 5.500M19.500 15c1.200.8 1.500 2.200 1.500 4"/>'
  };
  window.ic = function (n, s, c) {
    s = s || 22;
    return '<svg class="ic ' + (c || '') + '" width="' + s + '" height="' + s + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ICONS[n] + '</svg>';
  };
  var ART = {
    like: '<circle cx="16" cy="16" r="15" fill="url(#rxB)"/><path d="M10 14.500h3V23h-3zM13.500 14.500l3-6.500a2 2 0 012 2v3.500h4.500a1.600 1.600 0 011.600 1.900l-1.100 5.400A2.300 2.300 0 0121.200 23H13.500z" fill="#fff"/>',
    love: '<circle cx="16" cy="16" r="15" fill="url(#rxR)"/><path d="M16 23.500s-7-4.300-7-9.300a3.900 3.900 0 017-2.300 3.900 3.900 0 017 2.300c0 5-7 9.300-7 9.300z" fill="#fff"/>',
    useful: '<circle cx="16" cy="16" r="15" fill="url(#rxG)"/><path d="M16 7.500a5.700 5.700 0 00-3.300 10.400V20h6.600v-2.100A5.700 5.700 0 0016 7.500z" fill="#fff"/><path d="M13.500 22.500h5M14.500 24.800h3" stroke="#fff" stroke-width="1.700" stroke-linecap="round"/>',
    haha: '<circle cx="16" cy="16" r="15" fill="url(#rxY)"/><path d="M9 12.500q2.500-3.500 5 0M18 12.500q2.500-3.500 5 0" stroke="#5b2a0a" stroke-width="1.800" fill="none" stroke-linecap="round"/><path d="M8.500 17.500h15a7.500 7.500 0 01-15 0z" fill="#5b2a0a"/><ellipse cx="16" cy="22.800" rx="3.800" ry="2.200" fill="#f43f5e"/>',
    wow: '<circle cx="16" cy="16" r="15" fill="url(#rxY)"/><circle cx="11" cy="13" r="1.900" fill="#5b2a0a"/><circle cx="21" cy="13" r="1.900" fill="#5b2a0a"/><path d="M8.500 9.500q2.500-2 5 0M18.500 9.500q2.500-2 5 0" stroke="#5b2a0a" stroke-width="1.500" fill="none" stroke-linecap="round"/><ellipse cx="16" cy="22.500" rx="3" ry="4" fill="#5b2a0a"/>',
    sad: '<circle cx="16" cy="16" r="15" fill="url(#rxY)"/><circle cx="11" cy="14" r="1.800" fill="#5b2a0a"/><circle cx="21" cy="14" r="1.800" fill="#5b2a0a"/><path d="M8.500 10.500l5-1.500M23.500 10.500l-5-1.500" stroke="#5b2a0a" stroke-width="1.500" stroke-linecap="round"/><path d="M11 24q5-5.500 10 0" stroke="#5b2a0a" stroke-width="1.800" fill="none" stroke-linecap="round"/><path d="M22.500 17.500c1.600 2.200 1.600 3.500 0 4.200-1.600-.7-1.600-2 0-4.200z" fill="#38bdf8"/>',
    angry: '<circle cx="16" cy="16" r="15" fill="url(#rxO)"/><path d="M8 10.500l6 2.500M24 10.500l-6 2.500" stroke="#3b0d0d" stroke-width="2.200" stroke-linecap="round"/><circle cx="12" cy="16" r="1.800" fill="#3b0d0d"/><circle cx="20" cy="16" r="1.800" fill="#3b0d0d"/><path d="M11 24q5-4.500 10 0" stroke="#3b0d0d" stroke-width="1.900" fill="none" stroke-linecap="round"/>'
  };
  window.RX = [
    { k: 'like', a: 'أعجبني', e: 'Like', c: '#2563eb' }, { k: 'love', a: 'أحببته', e: 'Love', c: '#e11d48' },
    { k: 'useful', a: 'مفيد', e: 'Useful', c: '#b8860b' }, { k: 'haha', a: 'أضحكني', e: 'Haha', c: '#d97706' },
    { k: 'wow', a: 'مدهش', e: 'Wow', c: '#d97706' }, { k: 'sad', a: 'أحزنني', e: 'Sad', c: '#d97706' },
    { k: 'angry', a: 'أغضبني', e: 'Angry', c: '#ea580c' }
  ];
  window.rxIcon = function (k, s) {
    s = s || 22;
    return '<svg class="rxi" width="' + s + '" height="' + s + '" viewBox="0 0 32 32" aria-hidden="true">' + ART[k] + '</svg>';
  };
  var lab = function (k, L) { var r = RX.filter(function (x) { return x.k == k; })[0]; return L == 'en' ? r.e : r.a; };
  /* reaction button + hover/long-press picker; counts shown by rxSum */
  window.rxBtn = function (id, cur, L, sm) {
    var r = cur && RX.filter(function (x) { return x.k == cur; })[0];
    var txt = r ? (L == 'en' ? r.e : r.a) : (L == 'en' ? 'Like' : 'أعجبني');
    return '<span class="rxw" data-rx="' + id + '"><button type="button" class="rxb" ' + (r ? 'style="color:' + r.c + '"' : '') + '>' + (r ? rxIcon(cur, 20) : ic('like', 20)) + '<span>' + txt + '</span></button><span class="rxp' + (sm ? ' sm' : '') + '">' +
      RX.map(function (x) { return '<button type="button" data-k="' + x.k + '" title="' + (L == 'en' ? x.e : x.a) + '">' + rxIcon(x.k, sm ? 28 : 34) + '</button>'; }).join('') + '</span></span>';
  };
  window.rxSum = function (counts, mine, id) {
    var c = {}, t = 0, k;
    for (k in counts) { c[k] = counts[k]; }
    if (mine) c[mine] = (c[mine] || 0) + 1;
    var keys = Object.keys(c).filter(function (x) { return c[x] > 0; }).sort(function (a, b) { return c[b] - c[a]; });
    keys.forEach(function (x) { t += c[x]; });
    if (!t) return '';
    return '<button type="button" class="rxs" data-rxs="' + (id || '') + '">' + keys.slice(0, 3).map(function (x) { return rxIcon(x, 20); }).join('') + '<b>' + t + '</b></button>';
  };
  window.bindRx = function (root, get, set) {
    if (root._rx) return; root._rx = 1;
    var timer, long;
    root.addEventListener('click', function (e) {
      if (long) { long = 0; return; }
      var p = e.target.closest('.rxp button');
      if (p) { var w = p.closest('.rxw'); w.classList.remove('open'); set(w.dataset.rx, get(w.dataset.rx) == p.dataset.k ? null : p.dataset.k); return; }
      var b = e.target.closest('.rxb');
      if (b) { var id = b.closest('.rxw').dataset.rx; set(id, get(id) ? null : 'like'); }
    });
    root.addEventListener('touchstart', function (e) {
      var b = e.target.closest('.rxb'); if (!b) return;
      timer = setTimeout(function () { b.closest('.rxw').classList.add('open'); long = 1; }, 420);
    }, { passive: true });
    ['touchend', 'touchmove'].forEach(function (ev) { root.addEventListener(ev, function () { clearTimeout(timer); }, { passive: true }); });
    document.addEventListener('touchstart', function (e) {
      if (!e.target.closest('.rxw')) root.querySelectorAll('.rxw.open').forEach(function (w) { w.classList.remove('open'); });
    }, { passive: true });
  };
  /* Who reacted: real reactors modal (post_likes -> profiles). No sample data. */
  window.showReactors = function (postId, L, preLikes, expected, opts) {
    L = L || 'ar';
    var S2R = {'1':'f5c28d6f-e380-45e0-a594-5544b8d1577b','2':'693dfbca-5f57-4606-a372-e2a79a1b5dd2','3':'c8083dc7-c686-415a-ae5c-2f03ff51ad4c','4':'8aa91b56-3515-43dd-adf5-99669aab05ee'};
    var id = S2R[postId] || postId;
    var isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);
    var title = L == 'en' ? 'Reactions' : 'التفاعلات';
    var all = L == 'en' ? 'All' : 'الكل';
    var none = L == 'en' ? 'No reactions yet.' : 'لا توجد تفاعلات بعد.';
    var youTxt = L == 'en' ? 'You' : 'أنت', hintTxt = L == 'en' ? 'Tap to remove' : 'اضغط للإزالة',
      removedTxt = L == 'en' ? 'Your reaction was removed' : 'تمت إزالة تفاعلك',
      failTxt = L == 'en' ? 'Could not remove your reaction, please try again' : 'تعذّرت إزالة تفاعلك، حاول مجدداً';
    var meId = (opts && opts.meId) || window.forumMeId || null, removing = false;
    var esc = function (v) { return String(v == null ? '' : v).replace(/[&<>"]/g, function (c) { return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]; }); };
    var old = document.getElementById('rxmd'); if (old) old.remove();
    var o = document.createElement('div'); o.className = 'mdl'; o.id = 'rxmd';
    o.innerHTML = '<div class="mdc"><div class="mdh"><h3></h3><button type="button" class="mdx" aria-label="close">' + ic('close', 20) + '</button></div><div class="mdb"><div class="rxt"></div><div class="rxl"></div></div></div>';
    o.querySelector('h3').textContent = title; document.body.appendChild(o);
    var close = function () { o.remove(); document.removeEventListener('keydown', escKey); };
    var escKey = function (e) { if (e.key == 'Escape') close(); };
    o.onclick = function (e) { if (e.target === o || e.target.closest('.mdx')) close(); };
    document.addEventListener('keydown', escKey);
    var tabs = o.querySelector('.rxt'), box = o.querySelector('.rxl'), cur = 'all', list = [];
    /* Loading state: the modal used to open blank until the post_likes fetch
       returned — on slow mobile data it looked empty. draw() replaces this. */
    var loading = L == 'en' ? 'Loading...' : 'جارٍ التحميل...';
    tabs.innerHTML = '<button type="button" class="on" data-t="all">' + all + ' \u2026</button>';
    box.innerHTML = '<div class="rxempty">' + loading + '</div>';
    var draw = function () {
      var ks = [];
      list.forEach(function (r) { if (ks.indexOf(r.k) < 0) ks.push(r.k); });
      var lab = function (k) { var x = RX.filter(function (y) { return y.k == k; })[0]; return x ? (L == 'en' ? x.e : x.a) : k; };
      tabs.innerHTML = '<button type="button" class="' + (cur == 'all' ? 'on' : '') + '" data-t="all">' + all + ' ' + list.length + '</button>' + ks.map(function (k) { return '<button type="button" class="' + (cur == k ? 'on' : '') + '" data-t="' + k + '" title="' + lab(k) + '">' + rxIcon(k, 22) + '<b>' + list.filter(function (r) { return r.k == k; }).length + '</b></button>'; }).join('');
      var rows = list.filter(function (r) { return cur == 'all' || r.k == cur; });
      box.innerHTML = rows.length ? rows.map(function (r) {
        var av = r.av ? '<img src="' + esc(r.av) + '" alt="">' : esc((r.n || '?').charAt(0));
        if (meId && r.id === meId) return '<button type="button" class="rxr rxown" data-rxown aria-label="' + esc(youTxt + ' — ' + hintTxt) + '"><span class="rxa"><span class="rxav">' + av + '</span><span class="rxb2">' + rxIcon(r.k, 18) + '</span></span><span class="rxn">' + esc(youTxt) + '<small class="rxhint">' + esc(hintTxt) + '</small></span></button>';
        return '<div class="rxr"><a class="rxa" href="profile.html?u=' + esc(r.id) + '"><span class="rxav">' + av + '</span><span class="rxb2">' + rxIcon(r.k, 18) + '</span></a><div class="rxn"><a href="profile.html?u=' + esc(r.id) + '">' + esc(r.n) + '</a></div></div>';
      }).join('') : '<div class="rxempty">' + none + '</div>';
    };
    tabs.onclick = function (e) { var b = e.target.closest('[data-t]'); if (b) { cur = b.dataset.t; draw(); } };
    box.onclick = function (e) {
      var b = e.target.closest('[data-rxown]'); if (!b || removing || !meId) return;
      removing = true; b.disabled = true; b.style.opacity = '.55';
      var table = (opts && opts.table) || 'post_likes', eqCol = (opts && opts.eqCol) || 'post_id';
      var done = function () {
        list = list.filter(function (r) { return r.id !== meId; });
        if (opts && opts.onRemoved) { try { opts.onRemoved(); } catch (err) {} }
        if (window.toast) window.toast(removedTxt);
        if (!list.length) { close(); return; }
        if (cur != 'all' && !list.some(function (r) { return r.k == cur; })) cur = 'all';
        removing = false; draw();
      };
      if (!window.forumAuth || !isUuid) { removing = false; b.disabled = false; b.style.opacity = ''; if (window.toast) window.toast(failTxt); return; }
      window.forumAuth.from(table).delete().eq(eqCol, id).eq('user_id', meId).then(function (r) {
        if (r.error) throw r.error;
        done();
      }).catch(function () { removing = false; b.disabled = false; b.style.opacity = ''; if (window.toast) window.toast(failTxt); });
    };
    var errTxt = L == 'en' ? 'Could not load reactions. Check your connection and try again.' : '\u062a\u0639\u0630\u0651\u0631 \u062a\u062d\u0645\u064a\u0644 \u0627\u0644\u062a\u0641\u0627\u0639\u0644\u0627\u062a\u060c \u062a\u062d\u0642\u0642 \u0645\u0646 \u0627\u0644\u0627\u062a\u0635\u0627\u0644 \u0648\u062d\u0627\u0648\u0644 \u0645\u062c\u062f\u062f\u0627\u064b.';
    var retryTxt = L == 'en' ? 'Retry' : '\u0625\u0639\u0627\u062f\u0629 \u0627\u0644\u0645\u062d\u0627\u0648\u0644\u0629';
    var retryFn = null;
    var showErr = function (detail, fn) {
      retryFn = fn || load;
      tabs.innerHTML = '<button type="button" class="on" data-t="all">' + all + (expected ? ' ' + expected : '') + '</button>';
      box.innerHTML = '<div class="rxempty" style="color:#b91c1c">' + errTxt + (detail ? '<div style="font-size:12px;opacity:.75;margin-top:6px" dir="ltr">' + esc(detail) + '</div>' : '') + '<div style="margin-top:12px"><button type="button" class="rxretry" style="background:#0b1f3f;color:#f0cd6e;border:0;border-radius:999px;padding:9px 22px;font:700 14px Tajawal,Poppins,sans-serif;cursor:pointer">' + retryTxt + '</button></div></div>';
      var rb = box.querySelector('.rxretry'); if (rb) rb.onclick = function () { retryFn(); };
    };
    var setLoading = function () {
      tabs.innerHTML = '<button type="button" class="on" data-t="all">' + all + ' \u2026</button>';
      box.innerHTML = '<div class="rxempty">' + loading + '</div>';
    };
    var finish = function (likes) {
      var ids = [];
      likes.forEach(function (x) { if (ids.indexOf(x.user_id) < 0) ids.push(x.user_id); });
      var build = function (names) {
        list = likes.map(function (x) { return { id: x.user_id, k: x.reaction_type || 'like', n: (names[x.user_id] && names[x.user_id].n) || (L == 'en' ? 'Student' : '\u0637\u0627\u0644\u0628'), av: names[x.user_id] ? names[x.user_id].av : '' }; });
        draw();
      };
      var buildWithMe = function (names) {
        if (meId || !window.forumAuth) { build(names); return; }
        window.forumAuth.auth.getSession().then(function (s) {
          var u = s.data && s.data.session && s.data.session.user;
          if (u) meId = u.id;
          build(names);
        }).catch(function () { build(names); });
      };
      if (!ids.length) { buildWithMe({}); return; }
      if (!window.forumAuth) { showErr('', function () { finish(likes); }); return; }
      window.forumAuth.from('profiles').select('id,display_name,avatar_url').in('id', ids).then(function (r) {
        if (r.error) { showErr(r.error.message || r.error.code || '', function () { finish(likes); }); return; }
        var names = {}; (r.data || []).forEach(function (u) { names[u.id] = { n: u.display_name || '', av: u.avatar_url || '' }; });
        buildWithMe(names);
      }).catch(function (e) { showErr(e && e.message ? e.message : '', function () { finish(likes); }); });
    };
    var load = function () {
      setLoading();
      if (Array.isArray(preLikes) && preLikes.length) { finish(preLikes); return; }
      if (!isUuid || !window.forumAuth) {
        if (expected > 0) showErr('', load); else finish([]);
        return;
      }
      var table = (opts && opts.table) || 'post_likes', eqCol = (opts && opts.eqCol) || 'post_id';
      window.forumAuth.from(table).select('user_id,reaction_type').eq(eqCol, id).then(function (r) {
        if (r.error) { showErr(r.error.message || r.error.code || '', load); return; }
        var data = r.data || [];
        if (!data.length && expected > 0) { showErr('', load); return; }
        finish(data);
      }).catch(function (e) { showErr(e && e.message ? e.message : '', load); });
    };
    load();
  };
  /* Shared post ⋯ menu (feed cards + section cards): copy link / save / report
     / hide / block / ban. Hide is for any post (per-user, browser-only).
     Block is for other real users only. Ban is admin-only.
     Sample ids 1-4 map to their real Supabase UUIDs before a report insert;
     unmapped ids cannot be reported. */
  window.postMenuHTML = function (id, L, saved, isMine, authorId, isAdmin) {
    var isUuid = function (s) { return typeof s === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(s); };
    var prot = authorId === window.ASSISTANT_ID;
    var other = !isMine && !prot && isUuid(authorId);
    var t = L == 'en'
      ? { cpl: 'Copy post link', sv: 'Save', svd: 'Remove from saved', rep: 'Report post', del: 'Delete post', hid: 'Hide post', blk: 'Block user', ban: 'Ban author from posting' }
      : { cpl: 'نسخ رابط المنشور', sv: 'حفظ', svd: 'إزالة من المحفوظات', rep: 'الإبلاغ عن المنشور', del: 'حذف المنشور', hid: 'إخفاء المنشور', blk: 'حظر المستخدم', ban: 'حظر صاحب المنشور من النشر' };
    return '<span class="cmn"><button type="button" class="mbt" data-mn="' + id + '" aria-label="more">' + ic('more', 18) + '</button><span class="mnu">' +
      '<button type="button" data-cpl="' + id + '">' + ic('link', 16) + t.cpl + '</button>' +
      '<button type="button" data-svm="' + id + '" class="' + (saved ? 'on' : '') + '">' + ic('bookmark', 16) + (saved ? t.svd : t.sv) + '</button>' +
      ((isMine || prot) ? '' : '<button type="button" data-rep="' + id + '">' + ic('shield', 16) + t.rep + '</button>') +
      (prot ? '' : '<button type="button" data-hide="' + id + '">' + ic('eye', 16) + t.hid + '</button>') +
      (other ? '<button type="button" data-blk="' + authorId + '" data-blkpid="' + id + '" class="danger">' + ic('block', 16) + t.blk + '</button>' : '') +
      (other && isAdmin ? '<button type="button" data-ban="' + authorId + '" data-banpid="' + id + '" class="danger">' + ic('shield', 16) + t.ban + '</button>' : '') +
      ((isMine && !prot) ? '<button type="button" data-pdel="' + id + '" class="danger">' + ic('trash', 16) + t.del + '</button>' : '') + '</span></span>';
  };
  window.openPostReport = function (postId, L) {
    if (window.POSTS && window.POSTS[postId] && window.POSTS[postId].u === window.ASSISTANT_ID) return;
    L = L || 'ar';
    var t = L == 'en'
      ? { rep: 'Report post', rr1: 'Inappropriate content', rr2: 'Spam or advertisement', rr3: 'Harassment or abuse', rr4: 'False or misleading information', rr5: 'Other', rps: 'Send report', rpd: 'Report sent, we will review it soon', rpe: 'Could not send the report, please try again later', login: 'Please sign in first' }
      : { rep: 'الإبلاغ عن المنشور', rr1: 'محتوى غير لائق', rr2: 'بريد مزعج أو إعلان', rr3: 'مضايقة أو إساءة', rr4: 'معلومات خاطئة أو مضللة', rr5: 'أخرى', rps: 'إرسال البلاغ', rpd: 'تم إرسال البلاغ، سنراجعه قريباً', rpe: 'تعذّر إرسال البلاغ، حاول لاحقاً', login: 'سجّل دخولك أولاً' };
    var S2R = { '1': 'f5c28d6f-e380-45e0-a594-5544b8d1577b', '2': '693dfbca-5f57-4606-a372-e2a79a1b5dd2', '3': 'c8083dc7-c686-415a-ae5c-2f03ff51ad4c', '4': '8aa91b56-3515-43dd-adf5-99669aab05ee' };
    var uuid = S2R[postId] || postId;
    if (!window.forumAuth) { if (window.toast) window.toast(t.login); location.href = 'login.html'; return; }
    var esc = function (v) { return String(v == null ? '' : v).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
    var old = document.getElementById('repmd'); if (old) old.remove();
    var o = document.createElement('div'); o.className = 'mdl'; o.id = 'repmd';
    o.innerHTML = '<div class="mdc"><div class="mdh"><h3></h3><button type="button" class="mdx" aria-label="close">' + ic('close', 20) + '</button></div><div class="mdb">'
      + [1, 2, 3, 4, 5].map(function (k) { return '<label class="rr"><input type="radio" name="rr" value="' + k + '"' + (k == 1 ? ' checked' : '') + '><span>' + esc(t['rr' + k]) + '</span></label>'; }).join('')
      + '<button type="button" id="repsend" style="width:100%;margin-top:12px;height:44px;border:0;border-radius:999px;background:linear-gradient(135deg,#f0cd6e,#d4a533);color:#0b1f3f;font:700 15px Tajawal,Poppins,sans-serif;cursor:pointer">' + esc(t.rps) + '</button></div></div>';
    o.querySelector('h3').textContent = t.rep; document.body.appendChild(o);
    var close = function () { o.remove(); document.removeEventListener('keydown', escKey); };
    var escKey = function (e) { if (e.key == 'Escape') close(); };
    o.onclick = function (e) { if (e.target === o || e.target.closest('.mdx')) close(); };
    document.addEventListener('keydown', escKey);
    o.querySelector('#repsend').onclick = function () {
      var v = (o.querySelector('input[name="rr"]:checked') || {}).value || '1';
      var btn = o.querySelector('#repsend'); btn.disabled = true;
      window.forumAuth.auth.getSession().then(function (s) {
        var me = s.data && s.data.session && s.data.session.user;
        if (!me) { location.href = 'login.html'; return; }
        return window.forumAuth.from('reports').insert({ reporter_id: me.id, post_id: uuid, reason: t['rr' + v], status: 'open' }).then(function (r) {
          if (r.error) throw r.error;
          close(); if (window.toast) window.toast(t.rpd);
        });
      }).catch(function () { btn.disabled = false; if (window.toast) window.toast(t.rpe); });
    };
  };
  /* Permanently delete one of MY posts (⋯ menu, author only).
     Local/device-only posts (saveLocal fallback) are removed from
     localStorage + memory only; real posts are deleted from Supabase
     `posts` by UUID — comments/likes/notifications/reports all cascade
     (ON DELETE CASCADE), so one delete removes the whole thread.
     `posts_delete_own` RLS allows only the author; the extra
     .eq('author_id', me.id) is defence in depth. onDone(ok, err). */
  var _isUuid = function (s) { return typeof s === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(s); };
  window.deletePostById = async function (postId) {
    var p = window.POSTS && window.POSTS[postId];
    if (p && p.u === window.ASSISTANT_ID) throw new Error('protected');
    var purge = function () {
      try { if (window.DB) { DB.set('newposts', (DB.get('newposts', []) || []).filter(function (x) { return String(x.id) !== String(postId); })); DB.set('saved', (DB.get('saved', []) || []).filter(function (x) { return String(x) !== String(postId); })); } } catch (e) {}
      try { if (window.POSTS) delete window.POSTS[postId]; } catch (e) {}
      try { if (window.POST_ORDER) window.POST_ORDER = window.POST_ORDER.filter(function (x) { return String(x) !== String(postId); }); } catch (e) {}
    };
    if (p && p.local) { purge(); return { ok: true, local: true }; }
    if (!_isUuid(postId)) throw new Error('not-deletable');
    if (!window.forumAuth) throw new Error('no-auth');
    var s = await window.forumAuth.auth.getSession();
    var me = s.data && s.data.session && s.data.session.user;
    if (!me) throw new Error('no-session');
    var r = await window.forumAuth.from('posts').delete().eq('id', postId).eq('author_id', me.id);
    if (r.error) throw r.error;
    purge();
    return { ok: true, local: false };
  };
  window.confirmDeletePost = function (postId, L, onDone) {
    L = L || 'ar';
    var t = L == 'en'
      ? { del: 'Delete post', q: 'Do you want to permanently delete this post? This cannot be undone.', yes: 'Delete permanently', no: 'Cancel' }
      : { del: 'حذف المنشور', q: 'هل تريد حذف هذا المنشور نهائياً؟ لا يمكن التراجع.', yes: 'حذف نهائياً', no: 'إلغاء' };
    var esc = function (v) { return String(v == null ? '' : v).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
    var old = document.getElementById('delmd'); if (old) old.remove();
    var o = document.createElement('div'); o.className = 'mdl'; o.id = 'delmd';
    o.innerHTML = '<div class="mdc"><div class="mdh"><h3></h3><button type="button" class="mdx" aria-label="close">' + ic('close', 20) + '</button></div><div class="mdb">'
      + '<p style="line-height:1.9;color:#0b1f3f;font-weight:700;margin:4px 0 16px">' + esc(t.q) + '</p>'
      + '<div style="display:flex;gap:8px"><button type="button" id="delyes" style="flex:1;height:46px;border:0;border-radius:999px;background:#dc2626;color:#fff;font:700 15px Tajawal,Poppins,sans-serif;cursor:pointer">' + esc(t.yes) + '</button>'
      + '<button type="button" id="delno" style="flex:1;height:46px;border:1.5px solid #dde1ec;border-radius:999px;background:#fafbfe;color:#0b1f3f;font:700 15px Tajawal,Poppins,sans-serif;cursor:pointer">' + esc(t.no) + '</button></div></div></div>';
    o.querySelector('h3').textContent = t.del; document.body.appendChild(o);
    var done = false;
    var close = function () { o.remove(); document.removeEventListener('keydown', escKey); };
    var escKey = function (e) { if (e.key == 'Escape' && !done) close(); };
    o.onclick = function (e) { if (!done && (e.target === o || e.target.closest('.mdx'))) close(); };
    document.addEventListener('keydown', escKey);
    o.querySelector('#delno').onclick = function () { close(); };
    o.querySelector('#delyes').onclick = function () {
      if (done) return; done = true;
      var yes = o.querySelector('#delyes'), no = o.querySelector('#delno');
      yes.disabled = true; no.disabled = true; yes.style.opacity = '.6';
      window.deletePostById(postId).then(function () { close(); if (onDone) onDone(true); }).catch(function (err) { close(); if (onDone) onDone(false, err); });
    };
  };
  /* Close any open post ⋯ menu when tapping elsewhere on the page. */
  if (!window.__postMenuCloser) {
    window.__postMenuCloser = 1;
    document.addEventListener('click', function (e) {
      if (!e.target.closest('.cmn')) document.querySelectorAll('.cmn.open').forEach(function (x) { x.classList.remove('open'); });
    });
  }
  /* Sticker picker (defaults / favorites / packs / my stickers / create)
     lives in stickers.js, loaded after ui.js on chat.html + post.html.
     It provides window.STICKERS and window.toggleGifs (unified picker). */
  window.safeHTML = function (h) {
    var t = document.createElement('template'); t.innerHTML = h;
    var ok = { B: 1, STRONG: 1, I: 1, EM: 1, U: 1, BR: 1, SPAN: 1, DIV: 1, P: 1, FONT: 1 };
    var col = /^(#[0-9a-f]{3,8}|rgb\(\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*\d{1,3}\s*\)|rgba\(\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*[\d.]+\s*\))$/i;
    (function walk(n) {
      Array.prototype.slice.call(n.childNodes).forEach(function (c) {
        if (c.nodeType == 3) return;
        if (c.nodeType != 1) { c.remove(); return; }
        if (!ok[c.tagName]) { walk(c); while (c.firstChild) c.parentNode.insertBefore(c.firstChild, c); c.remove(); return; }
        var out = [], cs = c.style, fc = c.getAttribute('color');
        if (cs && cs.color && col.test(cs.color)) out.push('color:' + cs.color);
        if (cs && cs.backgroundColor && col.test(cs.backgroundColor)) out.push('background-color:' + cs.backgroundColor);
        if (fc && col.test(fc)) out.push('color:' + fc);
        while (c.attributes.length) c.removeAttribute(c.attributes[0].name);
        if (out.length) c.setAttribute('style', out.join(';'));
        walk(c);
      });
    })(t.content);
    var d = document.createElement('div'); d.appendChild(t.content.cloneNode(true)); return d.innerHTML;
  };
  window.stripHTML = function (h) { var d = document.createElement('div'); d.innerHTML = h; return d.textContent || ''; };
  /* Long text: Facebook-style see more/less + safe **bold** markdown */
  var escT = function (v) { return String(v == null ? '' : v).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  window.fmtRich = function (text) {
    var h = escT(text);
    h = h.replace(/\*\*([^*\n][^*]*?)\*\*/g, '<strong>$1</strong>');
    h = h.replace(/(^|[^*])\*([^\s*][^*\n]*?)\*/g, '$1<em>$2</em>');
    h = h.replace(/(https?:\/\/[^\s<]+)/g, '<a href="$1" target="_blank" rel="noopener">$1</a>');
    return h.replace(/\n/g, '<br>');
  };
  window.longText = function (text, lang, preHTML) {
    var plain = String(text == null ? '' : text);
    var html = preHTML != null ? preHTML : window.fmtRich(plain);
    if (plain.length <= 400 && plain.split('\n').length <= 6) return html;
    var more = lang == 'en' ? 'See more' : 'عرض المزيد', less = lang == 'en' ? 'See less' : 'عرض أقل';
    return '<span class="lt"><span class="ltx">' + html + '</span> <button type="button" class="ltbtn" data-lt data-more="\u2026 ' + more + '" data-less="' + less + '" aria-expanded="false">\u2026 ' + more + '</button></span>';
  };
  window.longTextAuto = function (body, lang) {
    var raw = String(body == null ? '' : body);
    var hasTags = /<(b|strong|i|em|u|br|span|div|p|font)[\s>]/i.test(raw);
    var plain = hasTags ? window.stripHTML(raw) : raw;
    return window.longText(plain, lang, hasTags ? window.safeHTML(raw) : null);
  };
  if (!window.__ltCloser) { window.__ltCloser = 1;
    document.addEventListener('click', function (e) {
      var b = e.target.closest && e.target.closest('[data-lt]'); if (!b) return;
      e.preventDefault(); e.stopPropagation();
      var wrap = b.closest('.lt'); if (!wrap) return;
      var open = wrap.classList.toggle('open');
      b.textContent = open ? b.dataset.less : b.dataset.more;
      b.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
  }
  var css = '.ic.up{transform:rotate(-90deg)}.ic{flex:none;vertical-align:middle}html[dir=ltr] .ic.dir{transform:scaleX(-1)}html[dir=rtl] .ic.snd{transform:scaleX(-1)}.rxi{flex:none;display:block}' +
    '.rxw{position:relative;display:inline-block}.rxb{border:1.5px solid #dde1ec;background:#fafbfe;color:#0b1f3f;font:inherit;font-weight:700;font-size:13.5px;height:38px;border-radius:999px;padding:0 14px;cursor:pointer;display:inline-flex;align-items:center;gap:6px}' +
    '.rxp{position:absolute;bottom:calc(100% + 8px);inset-inline-start:0;display:flex;gap:4px;background:#fff;border-radius:999px;padding:6px 10px;box-shadow:0 10px 30px #0b1f3f45;opacity:0;visibility:hidden;transform:translateY(6px);transition:opacity .15s,transform .15s,visibility 0s .15s;z-index:40}' +
    '.rxw.open .rxp{opacity:1;visibility:visible;transform:none;transition-delay:0s}@media(hover:hover){.rxw:hover .rxp{opacity:1;visibility:visible;transform:none;transition-delay:.3s,.3s,.3s}}' +
    '@media(max-width:820px){.rxp{position:fixed;inset-inline-start:auto;left:50%;right:auto;bottom:84px;transform:translate(-50%,8px)}.rxw.open .rxp{transform:translate(-50%,0)}}' +
    '.rxp button{border:0;background:none;padding:0;cursor:pointer;display:grid;transition:transform .15s}.rxp button:hover{transform:translateY(-7px) scale(1.28)}' +
    '.rxs{border:0;background:none;padding:0;cursor:pointer;font-family:inherit;display:inline-flex;align-items:center;gap:0;font-weight:700;font-size:13.5px;color:#6b7488}.rxs .rxi{margin-inline-end:-6px;border:2px solid #fff;border-radius:50%;background:#fff}.rxs b{margin-inline-start:12px}' +
    '.gfp{position:absolute;bottom:calc(100% + 8px);inset-inline-start:8px;inset-inline-end:8px;max-width:360px;background:#fff;border-radius:18px;box-shadow:0 12px 34px #0b1f3f45;padding:10px;display:grid;grid-template-columns:repeat(3,1fr);gap:8px;z-index:40}' +
    '.gfp button{border:0;background:#fff8e1;border-radius:12px;padding:0;cursor:pointer;overflow:hidden;aspect-ratio:1}.gfp img{width:100%;height:100%;object-fit:cover;display:block}' +
    '.mdl{position:fixed;inset:0;background:#0b1f3f99;display:grid;place-items:center;z-index:100;padding:16px}.mdc{background:#fff;border-radius:22px;width:100%;max-width:480px;max-height:86vh;display:flex;flex-direction:column;overflow:hidden;box-shadow:0 20px 60px #0b1f3f66}' +
    '.mdh{display:flex;align-items:center;padding:12px 16px;border-bottom:1px solid #eef0f5}.mdh h3{flex:1;font-size:18px;color:#0b1f3f;text-align:center;margin:0}.mdx{width:36px;height:36px;border-radius:50%;border:0;background:#eef0f6;color:#0b1f3f;display:grid;place-items:center;cursor:pointer}.mdb{overflow-y:auto;padding:12px 16px 18px}' +
    '@media(max-width:640px){.mdl{place-items:end center;padding:0}.mdc{border-radius:22px 22px 0 0;max-width:none;max-height:90vh}}' +
    '.rxt{display:flex;gap:4px;overflow-x:auto;border-bottom:1px solid #eef0f5;margin-bottom:8px}.rxt button{border:0;background:none;padding:8px 12px;cursor:pointer;font:700 14px Tajawal,Poppins,sans-serif;color:#6b7488;display:inline-flex;gap:5px;align-items:center;white-space:nowrap;border-bottom:3px solid transparent}.rxt button.on{color:#0b1f3f;border-bottom-color:#d4a533}' +
    '.rxr{display:flex;align-items:center;gap:12px;padding:8px 0}.rxa{position:relative;display:block;text-decoration:none}.rxb2{position:absolute;bottom:-4px;inset-inline-end:-4px;display:block;background:#fff;border-radius:50%;line-height:0;padding:1px}.rxn{flex:1;min-width:0;font-weight:700}.rxn a{color:#0b1f3f;text-decoration:none}' +
    'button.rxown{width:100%;border:0;background:#fff8e1;border-radius:14px;padding:8px 10px;cursor:pointer;font:inherit;text-align:start;color:#0b1f3f}button.rxown:hover{background:#fff3cf}.rxhint{display:block;font-size:12px;font-weight:700;color:#b8860b;margin-top:1px}' +
    '.rxav{width:46px;height:46px;border-radius:50%;background:#0b1f3f;color:#f0cd6e;display:inline-grid;place-items:center;font-weight:800;font-size:18px;overflow:hidden;flex:none}.rxav img{width:100%;height:100%;object-fit:cover;display:block}' +
    '.rxempty{padding:28px 10px;text-align:center;color:#6b7488;line-height:1.8}' +
    '.pcard .cmn,.post .cmn{position:relative;flex:none}' +
    '.pcard .mbt,.post .mbt{width:36px;height:36px;border-radius:50%;border:0;background:#eef0f6;color:#0b1f3f;display:grid;place-items:center;cursor:pointer;flex:none}' +
    '.pcard .mnu,.post .mnu{display:none;position:absolute;top:calc(100% + 6px);inset-inline-end:0;background:#fff;border-radius:14px;box-shadow:0 10px 30px #0b1f3f40;padding:6px;z-index:60;min-width:190px}' +
    '.pcard .cmn.open .mnu,.post .cmn.open .mnu{display:block}' +
    '.pcard .mnu button,.post .mnu button{display:flex;gap:10px;align-items:center;width:100%;border:0;background:none;font:700 13.5px Tajawal,Poppins,sans-serif;color:#0b1f3f;padding:9px 12px;border-radius:10px;cursor:pointer;white-space:nowrap}' +
    '.pcard .mnu button:hover,.post .mnu button:hover{background:#fffbee}' +
    '.pcard .mnu button.on,.post .mnu button.on{color:#b8860b}.pcard .mnu button.on svg,.post .mnu button.on svg{fill:#d4a533;stroke:#b8860b}' +
    '.pcard .mnu button.danger,.post .mnu button.danger{color:#dc2626}.pcard .mnu button.danger:hover,.post .mnu button.danger:hover{background:#fef2f2}' +
    '.rr{display:flex;gap:10px;align-items:center;padding:10px 4px;font:700 14.5px Tajawal,Poppins,sans-serif;color:#0b1f3f;cursor:pointer}.rr input{accent-color:#d4a533;width:18px;height:18px;flex:none}';
  css += '.lt{display:block}.ltx{display:-webkit-box;-webkit-line-clamp:6;-webkit-box-orient:vertical;overflow:hidden}.lt.open .ltx{display:block;-webkit-line-clamp:unset;overflow:visible}.ltbtn{border:0;background:none;padding:2px 0;cursor:pointer;font:inherit;font-weight:800;color:#16315f}.ltbtn:hover{color:#b8860b;text-decoration:underline}';
  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
  var defs = '<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>' +
    '<linearGradient id="rxY" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe58a"/><stop offset="1" stop-color="#f5a524"/></linearGradient>' +
    '<linearGradient id="rxB" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6cb2ff"/><stop offset="1" stop-color="#2563eb"/></linearGradient>' +
    '<linearGradient id="rxR" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff7a93"/><stop offset="1" stop-color="#e11d48"/></linearGradient>' +
    '<linearGradient id="rxG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f6d56e"/><stop offset="1" stop-color="#c8951f"/></linearGradient>' +
    '<linearGradient id="rxO" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffa07a"/><stop offset="1" stop-color="#e0332f"/></linearGradient></defs></svg>';
  document.body.insertAdjacentHTML('afterbegin', defs);
})();
/* Scroll restoration for list pages (feed/section/saved/library/profile/groups):
   opening a post then going back must return to the exact place left, not the
   top (user report 2026-12-11). Save scrollY when a post link is tapped;
   restore only on a back-return (browser back / app back arrow via
   history.back(), or referrer is the post page) — fresh navigation to a
   section still starts at the top. Lists render async (sample -> real), so
   restoration retries briefly until the page is tall enough, and stops the
   moment the user scrolls themselves. */
(function () {
  try {
    var KEY = 'sfScroll:' + location.pathname + location.search;
    var isPost = /\/post\.html$/.test(location.pathname);
    document.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('a[href*="post.html"]');
      if (a && !isPost) {
        try { sessionStorage.setItem(KEY, JSON.stringify({ y: window.scrollY, t: Date.now() })); } catch (err) {}
      }
    }, true);
    if (isPost) return;
    var raw = null;
    try { raw = sessionStorage.getItem(KEY); } catch (err) {}
    if (!raw) return;
    var saved = null;
    try { saved = JSON.parse(raw); } catch (err) {}
    var navType = '';
    try {
      var nav = performance.getEntriesByType && performance.getEntriesByType('navigation')[0];
      navType = nav ? nav.type : (performance.navigation && performance.navigation.type === 2 ? 'back_forward' : 'navigate');
    } catch (err) {}
    var fromPost = /\/post\.html/.test(document.referrer || '');
    if (!saved || !(saved.y > 0) || Date.now() - saved.t > 30 * 60 * 1000 || (navType !== 'back_forward' && !fromPost)) {
      try { sessionStorage.removeItem(KEY); } catch (err) {}
      return;
    }
    try { sessionStorage.removeItem(KEY); } catch (err) {}
    if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
    var target = saved.y, userMoved = false, tries = 0;
    var cancel = function () { userMoved = true; };
    window.addEventListener('touchstart', cancel, { passive: true, once: true });
    window.addEventListener('wheel', cancel, { passive: true, once: true });
    window.addEventListener('keydown', cancel, { once: true });
    var iv = setInterval(function () {
      tries++;
      if (userMoved || tries > 40) { clearInterval(iv); return; }
      if (Math.abs(window.scrollY - target) > 4 && document.documentElement.scrollHeight > target) {
        window.scrollTo(0, target);
      }
      if (tries > 12 && Math.abs(window.scrollY - target) <= 4) clearInterval(iv);
    }, 120);
  } catch (err) {}
})();
/* Post-card header must never overflow (user report 2026-12-11): a long
   section chip («الحاسوب وتقانة المعلومات») pushed the ⋯ button outside the
   card. The chip now shrinks with ellipsis, the author name/time truncate,
   and avatar + ⋯ are flex:none so they always stay fully inside. Applies to
   every card surface (feed, section, saved, library, profile, post header)
   because ui.js loads on all of them and this style is injected last. */
(function () {
  var css =
    '.pcard .pw,.card .who,.who{min-width:0}' +
    '.pcard .pw>a:first-child,.who>a:first-child{flex:none}' +
    '.pcard .pw>div,.who>div{min-width:0;flex:1 4 auto}' +
    '.pcard .pn,.who .n{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%}' +
    '.pcard .pw small,.who small{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%}' +
    '.pcard .ptag,.card .tag,.who .tag{flex:0 1 auto;min-width:0;max-width:38%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}' +
    '.pcard .cmn,.card .cmn,.who .cmn{position:relative;flex:none}' +
    '.pcard h3,.pcard .pb,.card h3,.card .pb{unicode-bidi:plaintext;text-align:start}';
  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
})();
/* No sample-data flash: synchronous stored-session hint + skeleton cards.
   Pages use this before the first paint when real data is expected; the
   async session/data load then swaps in real content (or an honest
   empty/error state). Sample content is only for logged-out demo browsing. */
(function () {
  window.forumStoredSession = function () {
    try {
      for (var i = 0; i < localStorage.length; i++) {
        var k = localStorage.key(i);
        if (!/^sb-.+-auth-token$/.test(k || '')) continue;
        var v = localStorage.getItem(k);
        if (!v) continue;
        try {
          var o = JSON.parse(v);
          if (o && (o.access_token || o.refresh_token || (o.currentSession && o.currentSession.access_token) || (o.session && o.session.access_token))) return true;
        } catch (e) { return true; }
      }
    } catch (e) {}
    return false;
  };
  var css =
    '.nfsk{display:grid;gap:14px}' +
    '.nfsk-c{background:#fff;border:1px solid #eef0f5;border-top:3px solid #d4a533;border-radius:20px;padding:18px;box-shadow:0 4px 16px #0b1f3f14}' +
    '.nfsk-r{display:flex;gap:12px;align-items:center;margin-bottom:14px}' +
    '.nfsk-a{width:46px;height:46px;border-radius:50%;background:linear-gradient(135deg,#16315f,#0b1f3f);flex:none;position:relative;overflow:hidden}' +
    '.nfsk-a:after{content:"";position:absolute;inset:0;background:linear-gradient(100deg,transparent 30%,#f0cd6e55 50%,transparent 70%);animation:nfsh 1.2s infinite}' +
    '.nfsk-l{height:13px;border-radius:999px;background:#e7eaf2;position:relative;overflow:hidden;margin:9px 0}' +
    '.nfsk-l:after{content:"";position:absolute;inset:0;background:linear-gradient(100deg,transparent 30%,#ffffffb8 50%,transparent 70%);animation:nfsh 1.2s infinite}' +
    '.nfsk-w40{width:40%}.nfsk-w65{width:65%}.nfsk-w85{width:85%}.nfsk-w100{width:100%}' +
    '.nfsk-t{color:#6b7488;font-weight:700;text-align:center;padding:4px 0 2px}' +
    '@keyframes nfsh{from{transform:translateX(100%)}to{transform:translateX(-100%)}}' +
    'html[lang=en] .nfsk-l:after,html[lang=en] .nfsk-a:after{animation-direction:reverse}';
  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
  window.forumSkeleton = function (L, count) {
    count = count || 3;
    var label = L == 'en' ? 'Loading...' : 'جارٍ التحميل...';
    var card = '<div class="nfsk-c" aria-hidden="true"><div class="nfsk-r"><span class="nfsk-a"></span><div style="flex:1"><div class="nfsk-l nfsk-w40"></div><div class="nfsk-l nfsk-w65"></div></div></div><div class="nfsk-l nfsk-w100"></div><div class="nfsk-l nfsk-w85"></div><div class="nfsk-l nfsk-w65"></div></div>';
    var h = '<div class="nfsk" role="status" aria-busy="true" aria-label="' + label + '">';
    for (var i = 0; i < count; i++) h += card;
    return h + '<div class="nfsk-t">' + label + '</div></div>';
  };
})();
