/* Shared UI kit: icon set, designed reactions, reaction picker, GIF panel */
(function () {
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
    wave: '<path d="M3 12h2M7 8v8M11 5v14M15 8v8M19 10v4M22 12h-1"/>'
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
  window.rxSum = function (counts, mine) {
    var c = {}, t = 0, k;
    for (k in counts) { c[k] = counts[k]; }
    if (mine) c[mine] = (c[mine] || 0) + 1;
    var keys = Object.keys(c).filter(function (x) { return c[x] > 0; }).sort(function (a, b) { return c[b] - c[a]; });
    keys.forEach(function (x) { t += c[x]; });
    if (!t) return '';
    return '<span class="rxs">' + keys.slice(0, 3).map(function (x) { return rxIcon(x, 20); }).join('') + '<b>' + t + '</b></span>';
  };
  window.bindRx = function (root, get, set) {
    if (root._rx) return; root._rx = 1;
    var timer, long;
    root.addEventListener('click', function (e) {
      if (long) { long = 0; return; }
      var p = e.target.closest('.rxp button');
      if (p) { var w = p.closest('.rxw'); w.classList.remove('open'); set(w.dataset.rx, p.dataset.k); return; }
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
  /* GIF panel */
  window.GIFS = ['heart', 'thumbs', 'laugh', 'star', 'fire', 'party'];
  window.toggleGifs = function (host, onPick) {
    var old = host.querySelector('.gfp');
    if (old) { old.remove(); return; }
    var d = document.createElement('div'); d.className = 'gfp';
    d.innerHTML = GIFS.map(function (g) { return '<button type="button" data-g="media/gifs/' + g + '.gif"><img src="media/gifs/' + g + '.gif" alt="GIF"></button>'; }).join('');
    d.onclick = function (e) { var b = e.target.closest('[data-g]'); if (b) { d.remove(); onPick(b.dataset.g); } };
    host.appendChild(d);
    setTimeout(function () {
      var off = function (e) { if (!d.contains(e.target) && !e.target.closest('[data-gifbtn]')) { d.remove(); document.removeEventListener('click', off); } };
      document.addEventListener('click', off);
    }, 0);
  };
  var css = '.ic{flex:none;vertical-align:middle}html[dir=ltr] .ic.dir{transform:scaleX(-1)}html[dir=rtl] .ic.snd{transform:scaleX(-1)}.rxi{flex:none;display:block}' +
    '.rxw{position:relative;display:inline-block}.rxb{border:1.5px solid #dde1ec;background:#fafbfe;color:#0b1f3f;font:inherit;font-weight:700;font-size:13.5px;height:38px;border-radius:999px;padding:0 14px;cursor:pointer;display:inline-flex;align-items:center;gap:6px}' +
    '.rxp{position:absolute;bottom:calc(100% + 8px);inset-inline-start:0;display:flex;gap:4px;background:#fff;border-radius:999px;padding:6px 10px;box-shadow:0 10px 30px #0b1f3f45;opacity:0;visibility:hidden;transform:translateY(6px);transition:opacity .15s,transform .15s,visibility 0s .15s;z-index:40}' +
    '.rxw.open .rxp{opacity:1;visibility:visible;transform:none;transition-delay:0s}@media(hover:hover){.rxw:hover .rxp{opacity:1;visibility:visible;transform:none;transition-delay:.3s,.3s,.3s}}' +
    '@media(max-width:820px){.rxp{position:fixed;left:50%;right:auto;inset-inline-start:auto;bottom:84px;transform:translate(-50%,8px)}.rxw.open .rxp{transform:translate(-50%,0)}}' +
    '.rxp button{border:0;background:none;padding:0;cursor:pointer;display:grid;transition:transform .15s}.rxp button:hover{transform:translateY(-7px) scale(1.28)}' +
    '.rxs{display:inline-flex;align-items:center;gap:0;font-weight:700;font-size:13.5px;color:#6b7488}.rxs .rxi{margin-inline-end:-6px;border:2px solid #fff;border-radius:50%;background:#fff}.rxs b{margin-inline-start:12px}' +
    '.gfp{position:absolute;bottom:calc(100% + 8px);inset-inline-start:8px;inset-inline-end:8px;max-width:360px;background:#fff;border-radius:18px;box-shadow:0 12px 34px #0b1f3f45;padding:10px;display:grid;grid-template-columns:repeat(3,1fr);gap:8px;z-index:40}' +
    '.gfp button{border:0;background:#fff8e1;border-radius:12px;padding:0;cursor:pointer;overflow:hidden;aspect-ratio:1}.gfp img{width:100%;height:100%;object-fit:cover;display:block}';
  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
  var defs = '<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>' +
    '<linearGradient id="rxY" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe58a"/><stop offset="1" stop-color="#f5a524"/></linearGradient>' +
    '<linearGradient id="rxB" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6cb2ff"/><stop offset="1" stop-color="#2563eb"/></linearGradient>' +
    '<linearGradient id="rxR" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff7a93"/><stop offset="1" stop-color="#e11d48"/></linearGradient>' +
    '<linearGradient id="rxG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f6d56e"/><stop offset="1" stop-color="#c8951f"/></linearGradient>' +
    '<linearGradient id="rxO" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffa07a"/><stop offset="1" stop-color="#e0332f"/></linearGradient></defs></svg>';
  document.body.insertAdjacentHTML('afterbegin', defs);
})();
