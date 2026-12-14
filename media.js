/* Professional media: photo gallery (1-4+ layouts), lightbox viewer, lazy video player, file cards, image cropper */
(function () {
  var REG = {};
  var T = {
    ar: { play: 'تشغيل', crop: 'تعديل الصورة', zoom: 'تكبير', save: 'حفظ', cancel: 'إلغاء', avatar: 'الصورة الشخصية', cover: 'صورة الغلاف', del: 'تنزيل', of: 'من', drag: 'اسحب الصورة لتحريكها' },
    en: { play: 'Play', crop: 'Adjust photo', zoom: 'Zoom', save: 'Save', cancel: 'Cancel', avatar: 'Profile photo', cover: 'Cover photo', del: 'Download', of: 'of', drag: 'Drag the photo to reposition it' }
  };
  var L = function () { return document.documentElement.lang == 'en' ? 'en' : 'ar'; };
  var EXT = { pdf: ['#dc2626', 'PDF'], doc: ['#2563eb', 'DOC'], docx: ['#2563eb', 'DOC'], ppt: ['#ea580c', 'PPT'], pptx: ['#ea580c', 'PPT'], xls: ['#16a34a', 'XLS'], xlsx: ['#16a34a', 'XLS'], zip: ['#6b7488', 'ZIP'], rar: ['#6b7488', 'RAR'] };
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  window.mediaHTML = function (list, key, title) {
    if (!list || !list.length) return '';
    var imgs = list.filter(function (m) { return m.k == 'img'; }), vids = list.filter(function (m) { return m.k == 'vid'; }), files = list.filter(function (m) { return m.k == 'file'; }), voices = list.filter(function (m) { return m.k == 'voice'; }), h = '', t = T[L()];
    if (imgs.length) {
      REG[key] = { list: imgs.map(function (m) { return m.s; }), cap: title || '' };
      var n = imgs.length;
      h += '<div class="gl g' + Math.min(n, 4) + '" data-gl="' + key + '">' + imgs.slice(0, 4).map(function (m, i) {
        return '<button type="button" class="gi" data-gi="' + i + '" aria-label="photo ' + (i + 1) + '"><img src="' + m.s + '" alt="" loading="lazy">' + (i == 3 && n > 4 ? '<span class="gmore">+' + (n - 4) + '</span>' : '') + '</button>';
      }).join('') + '</div>';
    }
    vids.forEach(function (v) {
      h += '<div class="vpl" data-vp="' + esc(v.s) + '" data-poster="' + esc(v.p || '') + '">' + (v.p ? '<img src="' + esc(v.p) + '" alt="">' : '') + '<button type="button" class="vplay" aria-label="' + t.play + '">' + ic('play', 30) + '</button>' + (v.d ? '<span class="vdur">' + v.d + '</span>' : '') + '</div>';
    });
    voices.forEach(function (v) {
      var seed = 0; for (var q = 0; q < v.s.length; q++) seed = (seed * 31 + v.s.charCodeAt(q)) % 9973;
      var bars = ''; for (var q = 0; q < 36; q++) { seed = (seed * 73 + 41) % 9973; bars += '<i style="height:' + (7 + seed % 24) + 'px"></i>'; }
      var dur = v.d ? fmtDur(v.d) : '0:00';
      h += '<div class="vpost" data-va="' + esc(v.s) + '" data-vd="' + (v.d || 0) + '"><button type="button" class="vpp" aria-label="' + (L() == 'ar' ? 'تشغيل المنشور الصوتي' : 'Play voice post') + '">' + ic('play', 22) + '</button><div class="vpw" role="slider" aria-label="seek">' + bars + '</div><span class="vpt">' + dur + '</span><button type="button" class="vps" aria-label="speed">1×</button></div>';
    });
    files.forEach(function (f) {
      var ext = (f.n.split('.').pop() || '').toLowerCase(), c = EXT[ext] || ['#0b1f3f', ext.toUpperCase().slice(0, 4) || 'FILE'];
      h += '<a class="flc" href="' + esc(f.u) + '" download target="_blank" rel="noopener"><span class="fti" style="background:' + c[0] + '">' + c[1] + '</span><span class="fn"><b>' + esc(f.n) + '</b><small>' + esc(f.s) + '</small></span><span class="fdl" title="' + t.del + '">' + ic('download', 20) + '</span></a>';
    });
    return h;
  };
  var fmtDur = function (s) { s = Math.max(0, Math.round(s || 0)); return Math.floor(s / 60) + ':' + ('0' + (s % 60)).slice(-2); };
  window.openLightbox = function (list, i, cap) {
    var o = document.createElement('div'); o.className = 'lbx';
    var rtl = document.documentElement.dir == 'rtl', t = T[L()];
    o.innerHTML = '<button type="button" class="lbc" aria-label="close">' + ic('close', 24) + '</button><div class="lbn"></div>' +
      (list.length > 1 ? '<button type="button" class="lbp lbl" aria-label="prev">' + ic('chev', 30, 'flipx') + '</button><button type="button" class="lbp lbr" aria-label="next">' + ic('chev', 30) + '</button>' : '') +
      '<div class="lbs"><img alt=""></div><div class="lbt"><span class="lbcap"></span><a class="lbd" download target="_blank" rel="noopener" title="' + t.del + '">' + ic('download', 20) + '</a></div>';
    document.body.appendChild(o); document.body.style.overflow = 'hidden';
    var img = o.querySelector('img'), zoom = 0;
    var show = function () {
      zoom = 0; img.style.transform = ''; img.style.cursor = 'zoom-in'; img.src = list[i];
      o.querySelector('.lbn').textContent = list.length > 1 ? (i + 1) + ' / ' + list.length : '';
      o.querySelector('.lbcap').textContent = cap || ''; o.querySelector('.lbd').href = list[i];
    };
    var go = function (d) { i = (i + d + list.length) % list.length; show(); };
    var close = function () { o.remove(); document.body.style.overflow = ''; document.removeEventListener('keydown', key); };
    var key = function (e) { if (e.key == 'Escape') close(); else if (e.key == 'ArrowLeft') go(rtl ? 1 : -1); else if (e.key == 'ArrowRight') go(rtl ? -1 : 1); };
    document.addEventListener('keydown', key);
    o.onclick = function (e) {
      if (e.target.closest('.lbc') || e.target === o || e.target.classList.contains('lbs')) return close();
      if (e.target.closest('.lbl')) return go(rtl ? 1 : -1);
      if (e.target.closest('.lbr')) return go(rtl ? -1 : 1);
      if (e.target === img) { zoom = !zoom; if (zoom) { var r = img.getBoundingClientRect(); img.style.transformOrigin = ((e.clientX - r.left) / r.width * 100) + '% ' + ((e.clientY - r.top) / r.height * 100) + '%'; img.style.transform = 'scale(2.2)'; img.style.cursor = 'zoom-out'; } else { img.style.transform = ''; img.style.cursor = 'zoom-in'; } }
    };
    var sx = 0; o.addEventListener('touchstart', function (e) { sx = e.touches[0].clientX; }, { passive: true });
    o.addEventListener('touchend', function (e) { var dx = e.changedTouches[0].clientX - sx; if (Math.abs(dx) > 60 && list.length > 1 && !zoom) go(dx < 0 ? (rtl ? -1 : 1) : (rtl ? 1 : -1)); }, { passive: true });
    show();
  };
  window.bindMedia = function (root) {
    if (root._md) return; root._md = 1;
    root.addEventListener('click', function (e) {
      var vp = e.target.closest('.vpost');
      if (vp) { voiceClick(vp, e); return; }
      var g = e.target.closest('.gi');
      if (g) { var k = g.closest('[data-gl]').dataset.gl, r = REG[k]; if (r) openLightbox(r.list, +g.dataset.gi, r.cap); return; }
      var v = e.target.closest('.vpl:not(.on)');
      if (v) {
        v.classList.add('on');
        v.innerHTML = '<video controls autoplay playsinline preload="auto" poster="' + v.dataset.poster + '" src="' + v.dataset.vp + '"></video>';
      }
    });
  };
  var VA = null, VBOX = null;
  function voiceReset(box) { if (!box) return; box.classList.remove('on'); var b = box.querySelector('.vpp'); if (b) b.innerHTML = ic('play', 22); box.querySelectorAll('.vpw i').forEach(function (x) { x.classList.remove('f'); }); var t = box.querySelector('.vpt'); if (t && box.dataset.vd) t.textContent = fmtDur(+box.dataset.vd); }
  function voiceClick(box, e) {
    if (e.target.closest('.vps')) { var sp = [1, 1.5, 2], cur = parseFloat(e.target.closest('.vps').textContent) || 1, nx = sp[(sp.indexOf(cur) + 1) % 3]; e.target.closest('.vps').textContent = nx + '×'; if (VA && VBOX === box) VA.playbackRate = nx; box.dataset.vsp = nx; return; }
    if (VBOX !== box || !VA) {
      if (VA) { VA.pause(); voiceReset(VBOX); }
      VA = new Audio(box.dataset.va); VBOX = box; VA.playbackRate = parseFloat(box.dataset.vsp) || 1;
      VA.ontimeupdate = function () { var d = VA.duration || +box.dataset.vd || 0; if (!d) return; var k = VA.currentTime / d, bars = box.querySelectorAll('.vpw i'); bars.forEach(function (x, i) { x.classList.toggle('f', i / bars.length <= k); }); var t = box.querySelector('.vpt'); if (t) t.textContent = fmtDur(VA.currentTime) + ' / ' + fmtDur(d); };
      VA.onloadedmetadata = function () { if (isFinite(VA.duration)) { box.dataset.vd = Math.round(VA.duration); var t = box.querySelector('.vpt'); if (t && VA.paused) t.textContent = fmtDur(VA.duration); } };
      VA.onended = function () { voiceReset(box); };
      VA.onerror = function () { voiceReset(box); if (window.toast) window.toast(L() == 'ar' ? 'تعذّر تشغيل الصوت على هذا الجهاز' : 'Could not play the audio on this device'); };
    }
    var w = e.target.closest('.vpw');
    if (w && VA.duration) { var r = w.getBoundingClientRect(), k = (e.clientX - r.left) / r.width; if (document.documentElement.dir == 'rtl') k = 1 - k; VA.currentTime = Math.max(0, Math.min(1, k)) * VA.duration; if (VA.paused) VA.play().catch(function () {}); box.classList.add('on'); box.querySelector('.vpp').innerHTML = ic('pause', 22); return; }
    if (VA.paused) { VA.play().catch(function () { if (window.toast) window.toast(L() == 'ar' ? 'تعذّر تشغيل الصوت على هذا الجهاز' : 'Could not play the audio on this device'); }); box.classList.add('on'); box.querySelector('.vpp').innerHTML = ic('pause', 22); }
    else { VA.pause(); box.classList.remove('on'); box.querySelector('.vpp').innerHTML = ic('play', 22); }
  }
  /* image cropper: shape = 'avatar' (circle) or 'cover' (wide) */
  window.openCropper = function (file, shape, done) {
    var t = T[L()], av = shape == 'avatar', vw = av ? 300 : 560, vh = av ? 300 : 187, ow = av ? 512 : 1200, oh = av ? 512 : 400;
    var img = new Image(), fr = new FileReader();
    fr.onload = function () { img.onload = start; img.src = fr.result; }; fr.readAsDataURL(file);
    function start() {
      var min = Math.max(vw / img.width, vh / img.height), z = 1, sc = min, ox = (vw - img.width * sc) / 2, oy = (vh - img.height * sc) / 2;
      openModal(t.crop + ' — ' + (av ? t.avatar : t.cover), '<div class="crw"><canvas width="' + vw + '" height="' + vh + '" style="max-width:100%;touch-action:none;cursor:grab"></canvas></div><p class="crh">' + t.drag + '</p><div class="crz">' + ic('zoom', 20) + '<input type="range" min="1" max="3" step="0.01" value="1" aria-label="' + t.zoom + '"></div><div class="crb"><button type="button" class="fb" data-x="c">' + t.cancel + '</button><button type="button" class="fb pri" data-x="s">' + t.save + '</button></div>', function (m) {
        var cv = m.body.querySelector('canvas'), ctx = cv.getContext('2d'), rg = m.body.querySelector('input');
        var clamp = function () { var w = img.width * sc, h = img.height * sc; ox = Math.min(0, Math.max(vw - w, ox)); oy = Math.min(0, Math.max(vh - h, oy)); };
        var draw = function () {
          clamp(); ctx.clearRect(0, 0, vw, vh); ctx.drawImage(img, ox, oy, img.width * sc, img.height * sc);
          ctx.fillStyle = 'rgba(11,31,63,.5)'; ctx.beginPath(); ctx.rect(0, 0, vw, vh);
          if (av) { ctx.arc(vw / 2, vh / 2, vw / 2 - 6, 0, Math.PI * 2, true); ctx.fill('evenodd'); ctx.strokeStyle = '#f0cd6e'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(vw / 2, vh / 2, vw / 2 - 6, 0, Math.PI * 2); ctx.stroke(); }
        };
        var drag = null;
        cv.onpointerdown = function (e) { cv.setPointerCapture(e.pointerId); drag = { x: e.clientX, y: e.clientY, ox: ox, oy: oy }; cv.style.cursor = 'grabbing'; };
        cv.onpointermove = function (e) { if (!drag) return; var k = vw / cv.getBoundingClientRect().width; ox = drag.ox + (e.clientX - drag.x) * k; oy = drag.oy + (e.clientY - drag.y) * k; draw(); };
        cv.onpointerup = cv.onpointercancel = function () { drag = null; cv.style.cursor = 'grab'; };
        rg.oninput = function () { var cx = (vw / 2 - ox) / sc, cy = (vh / 2 - oy) / sc; z = +rg.value; sc = min * z; ox = vw / 2 - cx * sc; oy = vh / 2 - cy * sc; draw(); };
        m.body.querySelector('.crb').onclick = function (e) {
          var b = e.target.closest('[data-x]'); if (!b) return;
          if (b.dataset.x == 'c') return m.close();
          var c = document.createElement('canvas'); c.width = ow; c.height = oh; var f = ow / vw, x = c.getContext('2d');
          x.fillStyle = '#fff'; x.fillRect(0, 0, ow, oh); x.drawImage(img, ox * f, oy * f, img.width * sc * f, img.height * sc * f);
          m.close(); done(c.toDataURL('image/jpeg', 0.88));
        };
        draw();
      });
    }
  };
  window.changePhoto = function (shape, done) {
    var i = document.createElement('input'); i.type = 'file'; i.accept = 'image/*';
    i.onchange = function () { if (i.files[0]) openCropper(i.files[0], shape, done); };
    i.click();
  };
  var css = '.gl{display:grid;gap:3px;border-radius:14px;overflow:hidden;margin-top:12px;background:#e6e9f2}' +
    '.gl .gi{border:0;padding:0;margin:0;position:relative;cursor:zoom-in;background:#dfe3ee;overflow:hidden;display:block;width:100%;height:100%;min-height:0}' +
    '.gl img{width:100%;height:100%;object-fit:cover;display:block;transition:transform .35s}.gl .gi:hover img{transform:scale(1.04)}' +
    '.g1{aspect-ratio:16/10}.g2{grid-template-columns:1fr 1fr;aspect-ratio:2/1}' +
    '.g3{grid-template-columns:1fr 1fr;grid-template-rows:1.4fr 1fr;aspect-ratio:1/1}.g3 .gi:first-child{grid-column:1/3}' +
    '.g4{grid-template-columns:1fr 1fr;grid-template-rows:1fr 1fr;aspect-ratio:1/1}' +
    '.gmore{position:absolute;inset:0;background:#0b1f3fb8;color:#fff;font:800 34px Poppins,sans-serif;display:grid;place-items:center}' +
    '.vpl{position:relative;aspect-ratio:16/9;border-radius:14px;overflow:hidden;background:#000;margin-top:12px;cursor:pointer}' +
    '.vpl>img{width:100%;height:100%;object-fit:cover;display:block}.vpl:not(.on):after{content:"";position:absolute;inset:0;background:linear-gradient(180deg,#0b1f3f10 0%,#0b1f3f99 100%)}' +
    '.vplay{position:absolute;inset:0;margin:auto;width:70px;height:70px;border-radius:50%;border:0;background:linear-gradient(135deg,#f0cd6e,#d4a533);color:#0b1f3f;display:grid;place-items:center;box-shadow:0 10px 30px #0007;z-index:2;cursor:pointer;transition:transform .2s;padding-inline-start:4px}.vpl:hover .vplay{transform:scale(1.1)}' +
    '.vdur{position:absolute;bottom:10px;inset-inline-end:10px;z-index:2;background:#000b;color:#fff;border-radius:8px;padding:2px 9px;font:700 12.5px Poppins,sans-serif}' +
    '.vpl video{width:100%;height:100%;display:block;background:#000}' +
    '.flc{display:flex;gap:12px;align-items:center;padding:12px 14px;border:1.5px solid #e6e9f2;border-radius:14px;margin-top:10px;text-decoration:none;color:#0b1f3f;background:#fafbfe;transition:.15s}.flc:hover{background:#fff8e1;border-color:#f0cd6e}' +
    '.fti{width:44px;height:50px;border-radius:10px;display:grid;place-items:center;color:#fff;font:800 11.5px Poppins,sans-serif;flex:none}.flc .fn{flex:1;min-width:0}.flc .fn b{display:block;font:600 14.5px Poppins,Tajawal,sans-serif;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;direction:ltr;text-align:start}.flc .fn small{color:#6b7488;font-size:12.5px}.fdl{width:40px;height:40px;border-radius:50%;background:#eef0f6;display:grid;place-items:center;color:#0b1f3f;flex:none}' +
    '.lbx{position:fixed;inset:0;background:#05101fee;z-index:300;display:flex;flex-direction:column;align-items:center;justify-content:center;touch-action:pan-y}' +
    '.lbs{flex:1;width:100%;display:grid;place-items:center;overflow:hidden;padding:56px 10px 70px}.lbs img{max-width:100%;max-height:100%;object-fit:contain;border-radius:8px;transition:transform .25s;cursor:zoom-in;user-select:none;background:#fff}' +
    '.lbc{position:absolute;top:14px;inset-inline-end:14px;width:44px;height:44px;border-radius:50%;border:0;background:#ffffff22;color:#fff;display:grid;place-items:center;cursor:pointer;z-index:3}' +
    '.lbn{position:absolute;top:22px;left:0;right:0;text-align:center;color:#fff;font:600 14px Poppins,sans-serif;pointer-events:none}' +
    '.lbp{position:absolute;top:50%;transform:translateY(-50%);width:50px;height:50px;border-radius:50%;border:0;background:#ffffff22;color:#fff;display:grid;place-items:center;cursor:pointer;z-index:3}.lbl{left:14px}.lbr{right:14px}.lbp:hover,.lbc:hover{background:#ffffff44}.flipx{transform:scaleX(-1)}' +
    '.lbt{position:absolute;bottom:0;left:0;right:0;display:flex;gap:12px;align-items:center;justify-content:center;padding:14px 70px;color:#fff;background:linear-gradient(0deg,#000a,transparent);font:600 14px Tajawal,Poppins,sans-serif}.lbcap{flex:1;text-align:center}.lbd{width:40px;height:40px;border-radius:50%;background:#ffffff22;color:#fff;display:grid;place-items:center}' +
    '@media(max-width:640px){.lbp{width:42px;height:42px}.lbl{left:6px}.lbr{right:6px}}' +
    '.vpost{display:flex;align-items:center;gap:12px;margin-top:12px;padding:14px 16px;border-radius:18px;background:linear-gradient(135deg,#0b1f3f,#16315f);box-shadow:0 8px 22px #0b1f3f33}' +
    '.vpp{width:52px;height:52px;flex:none;border-radius:50%;border:0;cursor:pointer;display:grid;place-items:center;background:linear-gradient(135deg,#f0cd6e,#d4a533);color:#0b1f3f;box-shadow:0 6px 16px #d4a53355;transition:transform .15s}.vpp:hover{transform:scale(1.06)}' +
    '.vpw{flex:1;display:flex;align-items:center;gap:2.5px;height:34px;cursor:pointer;min-width:0}.vpw i{flex:1;min-width:2px;border-radius:2px;background:#ffffff45;transition:background .12s}.vpw i.f{background:linear-gradient(180deg,#f0cd6e,#d4a533)}' +
    '.vpt{color:#fff;font:700 12.5px Poppins,sans-serif;white-space:nowrap;direction:ltr}.vps{flex:none;border:1px solid #ffffff55;background:#ffffff1a;color:#fff;border-radius:999px;padding:5px 10px;font:700 12px Poppins,sans-serif;cursor:pointer}.vps:hover{background:#ffffff33}' +
    '@media(max-width:640px){.vpost{padding:12px;gap:9px}.vpp{width:46px;height:46px}}' +
    '.crw{display:grid;place-items:center;background:#0b1f3f;border-radius:16px;padding:12px}.crh{text-align:center;color:#6b7488;font-size:13px;margin:8px 0}.crz{display:flex;align-items:center;gap:12px;color:#0b1f3f}.crz input{flex:1;accent-color:#d4a533}.crb{display:flex;gap:8px;margin-top:14px}.crb .fb{flex:1;justify-content:center;height:44px}';
  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
})();
