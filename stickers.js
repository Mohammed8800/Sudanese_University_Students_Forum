/* ============================================================
   User sticker system — Sudanese University Students Forum
   Loaded by chat.html + post.html after ui.js / social.js.

   Descriptor (the one shape used everywhere):
     { img: 'media/stickers/like.webp' | 'https://…/x.webp',
       audio: 'https://…/voice.m4a' | null,   // recorded / uploaded sound
       snd: 'like' | null,                    // synth sound id (defaults)
       kind: 'gif' | 'sound',
       normal: 'smile' | undefined }          // legacy SVG face (chat only)

   Storage encoding:
     chat message : kind='sticker', file_url=img,
                    body = audio ? 'audio:'+audio
                         : snd   ? 'snd:'+snd : ''
                    (legacy bodies 'heart','thumbs','laugh','star','fire',
                     'party','normal:<id>' still parse + render)
     comment      : media_kind='sticker', media_url=img,
                    media_audio_url = audio | 'snd:'+snd | null
     user_stickers: image_url=img, audio_url = audio | 'snd:'+snd | null,
                    pack_id null = «ملصقاتي» (created by me).
                    Saving into a pack always inserts a COPY row, so the
                    created original in «ملصقاتي» is never moved or lost
                    when a pack is deleted.
   ============================================================ */
(function () {
  'use strict';

  /* ---------- defaults (artwork contract: media/stickers/<id>.webp) ---------- */
  var DEFAULTS = [
    { id: 'like',    img: 'media/stickers/like.webp',    ar: 'إعجاب', en: 'Like',    sound: 'like' },
    { id: 'love',    img: 'media/stickers/love.webp',    ar: 'حب',    en: 'Love',    sound: 'love' },
    { id: 'laugh',   img: 'media/stickers/laugh.webp',   ar: 'ضحك',   en: 'Laugh',   sound: 'laugh' },
    { id: 'wow',     img: 'media/stickers/wow.webp',     ar: 'واو',   en: 'Wow',     sound: null },
    { id: 'congrats',img: 'media/stickers/congrats.webp',ar: 'مبروك', en: 'Congrats',sound: 'congrats' },
    { id: 'thanks',  img: 'media/stickers/thanks.webp',  ar: 'شكراً', en: 'Thanks',  sound: null },
    { id: 'fire',    img: 'media/stickers/fire.webp',    ar: 'نار',   en: 'Fire',    sound: 'fire' },
    { id: 'star',    img: 'media/stickers/star.webp',    ar: 'نجمة',  en: 'Star',    sound: 'star' },
    { id: 'clap',    img: 'media/stickers/clap.webp',    ar: 'تصفيق', en: 'Clap',    sound: null },
    { id: 'heart',   img: 'media/stickers/heart.webp',   ar: 'قلب',   en: 'Heart',   sound: null }
  ];
  /* Legacy DB bodies -> new artwork + synth id. */
  var LEGACY = {
    heart:  { img: 'media/stickers/heart.webp',    snd: 'heart' },
    thumbs: { img: 'media/stickers/like.webp',     snd: 'like' },
    laugh:  { img: 'media/stickers/laugh.webp',    snd: 'laugh' },
    star:   { img: 'media/stickers/star.webp',     snd: 'star' },
    fire:   { img: 'media/stickers/fire.webp',     snd: 'fire' },
    party:  { img: 'media/stickers/congrats.webp', snd: 'congrats' }
  };
  var MAX_ANIM = 2 * 1024 * 1024;   /* animated gif/webp cap */
  var MAX_AUDIO = 2 * 1024 * 1024;  /* picked audio file cap */
  var MAX_REC_S = 15;               /* voice recording cap (seconds) */
  var MAX_PACK_NAME = 40;

  /* ---------- i18n ---------- */
  var T = {
    ar: {
      defaults: 'الافتراضية', favorites: 'المفضلة', mine: 'ملصقاتي',
      create: 'اصنع ملصقك', manage: 'إدارة الحزم', sticker: 'ملصق', soundSticker: 'ملصق صوتي',
      loginHint: 'سجّل الدخول لحفظ الملصقات وصنع ملصقاتك وحزمك الخاصة.',
      login: 'سجّل الدخول أولاً لحفظ الملصقات وصنعها.',
      empty: 'لا ملصقات هنا بعد.', emptyMine: 'لا ملصقات من صنعك بعد — اضغط «اصنع ملصقك».',
      emptyPack: 'هذه الحزمة فارغة — احفظ ملصقاً من أي رسالة أو تعليق.',
      save: 'حفظ الملصق', saveTo: 'احفظ الملصق في', newPack: 'حزمة جديدة',
      packName: 'اسم الحزمة', createPack: 'إنشاء الحزمة',
      savedIn: 'تم حفظ الملصق في «{n}»', already: 'هذا الملصق محفوظ أصلاً في «{n}»',
      saveFail: 'تعذّر حفظ الملصق — حاول مجدداً.',
      nameFirst: 'اكتب اسم الحزمة أولاً.', nameLong: 'اسم الحزمة طويل — ٤٠ حرفاً كحد أقصى.',
      packMade: 'تم إنشاء الحزمة «{n}»', packFail: 'تعذّر إنشاء الحزمة — حاول مجدداً.',
      rename: 'تعديل الاسم', renamed: 'تم تعديل اسم الحزمة', renameFail: 'تعذّر تعديل الاسم.',
      delPack: 'حذف الحزمة', packDeleted: 'تم حذف الحزمة',
      delPackQ: 'حذف حزمة «{n}»؟ ستُحذف الملصقات المحفوظة داخلها، أما ملصقاتك الأصلية في «ملصقاتي» فلن تتأثر.',
      delFail: 'تعذّر حذف الحزمة.', favLocked: 'المفضلة لا يمكن تعديل اسمها أو حذفها.',
      remove: 'إزالة من الحزمة', removeMine: 'حذف الملصق', removed: 'تمت إزالة الملصق',
      removeQ: 'إزالة هذا الملصق؟', removeFail: 'تعذّر إزالة الملصق.',
      back: 'رجوع', cancel: 'إلغاء', confirm: 'تأكيد', saveBtn: 'حفظ', close: 'إغلاق',
      stickersCount: '{n} ملصق', longPress: 'اضغط مطولاً على ملصق لإزالته.',
      createTitle: 'اصنع ملصقك', typeNormal: 'ملصق عادي', typeSound: 'ملصق صوتي',
      typeNormalD: 'صورة أو GIF من معرضك', typeSoundD: 'صورة مع صوتك أو ملف صوتي',
      pickImage: 'اختر صورة من المعرض', changeImage: 'تغيير الصورة',
      cropHint: 'اسحب الصورة لتحريكها، وحرّك الشريط للتكبير.',
      animNote: 'صورة متحركة — ستُحفظ كما هي بحركتها (بدون قص).',
      next: 'التالي', finish: 'حفظ الملصق', saving: 'جارٍ الحفظ…',
      created: 'تم صنع ملصقك — تجده في «ملصقاتي»',
      createFail: 'تعذّر صنع الملصق — حاول مجدداً.',
      imgFirst: 'اختر صورة أولاً.', notImage: 'اختر ملف صورة.',
      animBig: 'الصورة المتحركة أكبر من ٢ ميجا — اختر صورة أصغر.',
      audioStep: 'أضف الصوت', record: 'سجّل صوتك', stop: 'إيقاف', rerecord: 'إعادة التسجيل',
      pickAudio: 'أو اختر ملفاً صوتياً', audioBig: 'الملف الصوتي أكبر من ٢ ميجا.',
      notAudio: 'اختر ملفاً صوتياً.', audioFirst: 'سجّل صوتك أو اختر ملفاً صوتياً أولاً.',
      micFail: 'تعذّر التسجيل — تحقق من إذن الميكروفون.',
      recMax: 'الحد الأقصى ١٥ ثانية.', play: 'تشغيل الصوت',
      loadFail: 'تعذّر تحميل حزمك — تحقق من الاتصال.'
    },
    en: {
      defaults: 'Default', favorites: 'Favorites', mine: 'My stickers',
      create: 'Create your sticker', manage: 'Manage packs', sticker: 'Sticker', soundSticker: 'Sound sticker',
      loginHint: 'Sign in to save stickers and create your own stickers and packs.',
      login: 'Sign in first to save and create stickers.',
      empty: 'No stickers here yet.', emptyMine: 'No stickers of your own yet — tap “Create your sticker”.',
      emptyPack: 'This pack is empty — save a sticker from any message or comment.',
      save: 'Save sticker', saveTo: 'Save sticker to', newPack: 'New pack',
      packName: 'Pack name', createPack: 'Create pack',
      savedIn: 'Sticker saved in “{n}”', already: 'This sticker is already in “{n}”',
      saveFail: 'Could not save the sticker — try again.',
      nameFirst: 'Enter a pack name first.', nameLong: 'Pack name is too long — 40 characters max.',
      packMade: 'Pack “{n}” created', packFail: 'Could not create the pack — try again.',
      rename: 'Rename', renamed: 'Pack renamed', renameFail: 'Could not rename the pack.',
      delPack: 'Delete pack', packDeleted: 'Pack deleted',
      delPackQ: 'Delete pack “{n}”? Stickers saved inside it will be removed; your originals in “My stickers” are not affected.',
      delFail: 'Could not delete the pack.', favLocked: 'Favorites cannot be renamed or deleted.',
      remove: 'Remove from pack', removeMine: 'Delete sticker', removed: 'Sticker removed',
      removeQ: 'Remove this sticker?', removeFail: 'Could not remove the sticker.',
      back: 'Back', cancel: 'Cancel', confirm: 'Confirm', saveBtn: 'Save', close: 'Close',
      stickersCount: '{n} stickers', longPress: 'Long-press a sticker to remove it.',
      createTitle: 'Create your sticker', typeNormal: 'Normal sticker', typeSound: 'Sound sticker',
      typeNormalD: 'An image or GIF from your gallery', typeSoundD: 'An image with your voice or an audio file',
      pickImage: 'Choose an image from your gallery', changeImage: 'Change image',
      cropHint: 'Drag the image to move it, use the slider to zoom.',
      animNote: 'Animated image — it will be kept as-is, with its animation (no crop).',
      next: 'Next', finish: 'Save sticker', saving: 'Saving…',
      created: 'Your sticker is ready — find it in “My stickers”',
      createFail: 'Could not create the sticker — try again.',
      imgFirst: 'Choose an image first.', notImage: 'Choose an image file.',
      animBig: 'Animated image is over 2 MB — choose a smaller one.',
      audioStep: 'Add the sound', record: 'Record your voice', stop: 'Stop', rerecord: 'Re-record',
      pickAudio: 'Or choose an audio file', audioBig: 'Audio file is over 2 MB.',
      notAudio: 'Choose an audio file.', audioFirst: 'Record your voice or choose an audio file first.',
      micFail: 'Recording is not available — check microphone permission.',
      recMax: '15 seconds max.', play: 'Play sound',
      loadFail: 'Could not load your packs — check your connection.'
    }
  };
  function lang(l) {
    if (l === 'ar' || l === 'en') return l;
    try { if (localStorage.getItem('forumLang') === 'en') return 'en'; } catch (e) {}
    return document.documentElement.lang === 'en' ? 'en' : 'ar';
  }
  function t(l) { return T[lang(l)]; }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }
  function toast(m) { if (window.toast) window.toast(m); }
  function ic(n, s) { return window.ic ? window.ic(n, s || 18) : ''; }

  /* ---------- synth sounds (existing playSnd patterns, extended) ----------
     love -> heart pattern, like -> thumbs pattern + closing tone,
     congrats -> party pattern + closing arpeggio. Legacy ids keep working. */
  var AC = null;
  function playSnd(n) {
    try {
      AC = AC || new (window.AudioContext || window.webkitAudioContext)();
      var a = AC, t0 = a.currentTime;
      if (a.state === 'suspended') a.resume();
      var tone = function (f, st, d, ty, v, f2) {
        var o = a.createOscillator(), g = a.createGain();
        o.type = ty || 'sine'; o.frequency.setValueAtTime(f, t0 + st);
        if (f2) o.frequency.exponentialRampToValueAtTime(f2, t0 + st + d);
        g.gain.setValueAtTime(.0001, t0 + st);
        g.gain.exponentialRampToValueAtTime(v || .25, t0 + st + .02);
        g.gain.exponentialRampToValueAtTime(.0001, t0 + st + d);
        o.connect(g); g.connect(a.destination); o.start(t0 + st); o.stop(t0 + st + d + .05);
      };
      var noise = function (st, d, v, f1, f2) {
        var len = Math.floor(a.sampleRate * d), buf = a.createBuffer(1, len, a.sampleRate),
            dt = buf.getChannelData(0), i;
        for (i = 0; i < len; i++) dt[i] = Math.random() * 2 - 1;
        var s = a.createBufferSource(); s.buffer = buf;
        var bp = a.createBiquadFilter(); bp.type = 'bandpass';
        bp.frequency.setValueAtTime(f1, t0 + st);
        bp.frequency.exponentialRampToValueAtTime(f2, t0 + st + d);
        var g = a.createGain(); g.gain.setValueAtTime(.0001, t0 + st);
        g.gain.exponentialRampToValueAtTime(v, t0 + st + d * .3);
        g.gain.exponentialRampToValueAtTime(.0001, t0 + st + d);
        s.connect(bp); bp.connect(g); g.connect(a.destination); s.start(t0 + st);
      };
      if (n === 'heart' || n === 'love') { tone(784, 0, .5); tone(1175, .12, .7); if (n === 'love') tone(1568, .3, .6, 'sine', .14); }
      else if (n === 'thumbs' || n === 'like') { tone(880, 0, .8); tone(1760, 0, .4, 'sine', .1); if (n === 'like') { tone(1175, .14, .5, 'sine', .16); tone(1568, .28, .55, 'sine', .12); } }
      else if (n === 'laugh') { for (var i = 0; i < 4; i++) tone(330 - i * 18, i * .2, .14, 'sawtooth', .12, 240 - i * 14); }
      else if (n === 'star') { [1046, 1318, 1568, 2093].forEach(function (f, i) { tone(f, i * .09, .4, 'sine', .18); }); }
      else if (n === 'fire') noise(0, .8, .5, 300, 2600);
      else if (n === 'party' || n === 'congrats') {
        tone(440, 0, .35, 'square', .12, 660); tone(660, .35, .3, 'square', .12);
        for (var j = 0; j < 8; j++) noise(.5 + j * .1, .12, .25, 1500, 3500);
        if (n === 'congrats') [784, 988, 1175, 1568].forEach(function (f, i) { tone(f, .62 + i * .11, .45, 'sine', .16); });
      }
    } catch (e) {}
  }

  /* ---------- descriptors ---------- */
  function normalize(d) {
    if (!d || (!d.img && !d.normal)) return null;
    var audio = d.audio || null, snd = d.snd || null;
    if (audio && audio.indexOf('snd:') === 0) { snd = audio.slice(4); audio = null; }
    return { img: d.img || '', audio: audio, snd: snd,
             kind: (audio || snd) ? 'sound' : 'gif',
             normal: d.normal || undefined, id: d.id || undefined,
             label: d.label || undefined };
  }
  function fromDefault(d) {
    return normalize({ img: d.img, snd: d.sound, id: d.id });
  }
  function fromRow(r) { /* user_stickers row */
    if (!r) return null;
    return normalize({ img: r.image_url, audio: r.audio_url || null, id: r.id });
  }
  function audioCol(d) { return d.audio ? d.audio : (d.snd ? 'snd:' + d.snd : null); }
  function chatBody(d) { return d.audio ? 'audio:' + d.audio : (d.snd ? 'snd:' + d.snd : ''); }
  function commentMedia(d) {
    return { media_kind: 'sticker', media_url: d.img, media_audio_url: audioCol(d) };
  }
  function parseBody(body, img) {
    body = body == null ? '' : String(body);
    if (body.indexOf('normal:') === 0) return normalize({ img: '', normal: body.slice(7) });
    if (body.indexOf('audio:') === 0) return normalize({ img: img, audio: body.slice(6) });
    if (body.indexOf('snd:') === 0) {
      var sid = body.slice(4);
      if (!img) { var dd = DEFAULTS.filter(function (x) { return x.sound === sid || x.id === sid; })[0];
                  img = dd ? dd.img : ''; }
      return img ? normalize({ img: img, snd: sid }) : null;
    }
    if (LEGACY[body]) return normalize({ img: img || LEGACY[body].img, snd: LEGACY[body].snd });
    if (img) return normalize({ img: img });
    return null;
  }
  /* row: messages row {kind,body,file_url} OR chat local msg array. */
  function parseChat(row) {
    if (!row) return null;
    if (Array.isArray(row)) {
      if (row.stk) return normalize(row.stk);
      if (row[0] === 's') return parseBody(row[2], row.u || '');
      if (row[0] === 'g') return normalize({ img: row[2] });
      return null;
    }
    if (row.kind === 'sticker') return parseBody(row.body, row.file_url || '');
    if (row.kind === 'image' && row.file_url &&
        (row.file_url.indexOf('media/gifs/') >= 0 || row.file_url.indexOf('media/stickers/') >= 0))
      return normalize({ img: row.file_url });
    return null;
  }
  /* row: comments row {media_kind,media_url,media_audio_url} OR local
     comment object with .m {k,s,a} / a bare .m. */
  function parseComment(row) {
    if (!row) return null;
    var m = row.m && typeof row.m === 'object' ? row.m : null;
    if (m) {
      if (m.k === 'sticker') return normalize({ img: m.s, audio: m.a || null, snd: m.snd || null });
      if (m.k === 'gif') return normalize({ img: m.s });
      return null;
    }
    if (row.k === 'sticker') return normalize({ img: row.s, audio: row.a || null, snd: row.snd || null });
    if (row.k === 'gif') return normalize({ img: row.s });
    if (row.media_kind === 'sticker') return normalize({ img: row.media_url, audio: row.media_audio_url || null });
    if (row.media_kind === 'gif' && row.media_url) return normalize({ img: row.media_url });
    return null;
  }

  /* ---------- playback (image never hides; only the badge pulses) ---------- */
  var curAudio = null, curBtn = null;
  function stopPlay() {
    if (curAudio) { try { curAudio.pause(); } catch (e) {} curAudio = null; }
    if (curBtn) { curBtn.classList.remove('stkpl'); curBtn = null; }
  }
  function play(d, btn) {
    d = normalize(d); if (!d) return;
    stopPlay();
    if (btn) { btn.classList.add('stkpl'); curBtn = btn; }
    var done = function () { if (curBtn === btn) stopPlay(); };
    if (d.audio) {
      var a = new Audio(d.audio); curAudio = a;
      a.onended = done; a.onerror = function () { setTimeout(done, 400); };
      var p = a.play(); if (p && p.catch) p.catch(function () { setTimeout(done, 400); });
    } else if (d.snd) {
      playSnd(d.snd); setTimeout(done, 1400);
    } else done();
  }
  /* Delegated tap-to-play for every rendered sticker (chat + comments). */
  document.addEventListener('click', function (e) {
    var b = e.target.closest ? e.target.closest('[data-stkplay]') : null;
    if (!b) return;
    e.stopPropagation();
    try { play(JSON.parse(decodeURIComponent(b.getAttribute('data-stkplay'))), b); } catch (err) {}
  });

  function renderHTML(d, l, opts) {
    d = normalize(d); if (!d) return '';
    var tt = t(l);
    if (d.normal) /* legacy SVG face — symbols live in chat.html */
      return '<span class="nstk" data-nstk="' + esc(d.normal) + '" role="img" aria-label="' +
        esc(tt.sticker) + '"><svg aria-hidden="true"><use href="#nstk-' + esc(d.normal) + '"></use></svg></span>';
    var hasSound = !!(d.audio || d.snd);
    var enc = encodeURIComponent(JSON.stringify({ img: d.img, audio: d.audio, snd: d.snd, kind: d.kind }));
    return '<button type="button" class="stk stk2" data-stkplay="' + enc + '" aria-label="' +
      esc(hasSound ? tt.soundSticker : tt.sticker) + '">' +
      '<img src="' + esc(d.img) + '" alt="" loading="eager" decoding="sync">' +
      (hasSound ? '<span class="spk">' + ic('speaker', 16) + '</span>' : '') + '</button>';
  }

  /* ---------- data layer (Supabase via window.forumAuth) ---------- */
  var lib = null, libPromise = null; /* {user, packs:[], stickers:[]} */
  function sb() { return window.forumAuth || null; }
  function me() {
    var c = sb(); if (!c || !c.auth) return Promise.resolve(null);
    return c.auth.getSession().then(function (r) {
      return (r && r.data && r.data.session && r.data.session.user) || null;
    }).catch(function () { return null; });
  }
  function favoritesOf(packs) {
    return (packs || []).filter(function (p) { return p.is_favorites; })[0] || null;
  }
  function loadLibrary(force) {
    if (lib && !force) return Promise.resolve(lib);
    if (libPromise && !force) return libPromise;
    libPromise = me().then(function (user) {
      if (!user) { lib = { user: null, packs: [], stickers: [] }; return lib; }
      var c = sb();
      return Promise.all([
        c.from('sticker_packs').select('id,owner,name,is_favorites,sort,created_at')
          .eq('owner', user.id).order('sort', { ascending: true }).order('created_at', { ascending: true }),
        c.from('user_stickers').select('id,owner,kind,image_url,audio_url,pack_id,created_at')
          .eq('owner', user.id).order('created_at', { ascending: false })
      ]).then(function (rs) {
        if (rs[0].error) throw rs[0].error;
        if (rs[1].error) throw rs[1].error;
        lib = { user: user, packs: rs[0].data || [], stickers: rs[1].data || [] };
        if (!favoritesOf(lib.packs)) return ensureFavorites(user).then(function () { return lib; });
        return lib;
      });
    }).then(function (v) { libPromise = null; return v; },
            function (e) { libPromise = null; throw e; });
    return libPromise;
  }
  function ensureFavorites(user) {
    var c = sb();
    return c.from('sticker_packs')
      .insert({ owner: user.id, name: 'المفضلة', is_favorites: true, sort: 0 })
      .select('id,owner,name,is_favorites,sort,created_at').single()
      .then(function (r) {
        if (!r.error && r.data) { lib.packs.unshift(r.data); return r.data; }
        /* Race / unique-index hit: someone (another tab) created it first. */
        return c.from('sticker_packs').select('id,owner,name,is_favorites,sort,created_at')
          .eq('owner', user.id).eq('is_favorites', true)
          .then(function (r2) {
            var fav = r2.data && r2.data[0];
            if (fav && !favoritesOf(lib.packs)) lib.packs.unshift(fav);
            return fav || null;
          });
      });
  }
  function packName(p, l) { return p.is_favorites ? t(l).favorites : p.name; }
  function stickersIn(packId) {
    return (lib ? lib.stickers : []).filter(function (s) {
      return packId === null ? !s.pack_id : s.pack_id === packId;
    });
  }
  function refreshPicker() {
    var p = document.querySelector('.gfp.stkpk');
    if (p && p._stkRedraw) p._stkRedraw();
  }

  /* ---------- save-from-sender flow ---------- */
  function saveToPack(d, pack, l) {
    var tt = t(l);
    return loadLibrary().then(function (L2) {
      if (!L2.user) { toast(tt.login); return false; }
      var acol = audioCol(d);
      var dup = L2.stickers.some(function (s) {
        return s.pack_id === pack.id && s.image_url === d.img && (s.audio_url || null) === acol;
      });
      if (dup) { toast(tt.already.replace('{n}', packName(pack, l))); return false; }
      return sb().from('user_stickers').insert({
        owner: L2.user.id, kind: d.kind, image_url: d.img,
        audio_url: acol, pack_id: pack.id
      }).select('id,owner,kind,image_url,audio_url,pack_id,created_at').single()
        .then(function (r) {
          if (r.error) throw r.error;
          if (r.data) lib.stickers.unshift(r.data);
          toast(tt.savedIn.replace('{n}', packName(pack, l)));
          refreshPicker();
          return true;
        });
    }).catch(function () { toast(tt.saveFail); return false; });
  }
  function createPack(name, l) {
    var tt = t(l); name = String(name || '').trim();
    if (!name) { toast(tt.nameFirst); return Promise.resolve(null); }
    if (name.length > MAX_PACK_NAME) { toast(tt.nameLong); return Promise.resolve(null); }
    return loadLibrary().then(function (L2) {
      if (!L2.user) { toast(tt.login); return null; }
      var sort = L2.packs.reduce(function (m, p) { return Math.max(m, p.sort || 0); }, 0) + 1;
      return sb().from('sticker_packs')
        .insert({ owner: L2.user.id, name: name, is_favorites: false, sort: sort })
        .select('id,owner,name,is_favorites,sort,created_at').single()
        .then(function (r) {
          if (r.error) throw r.error;
          lib.packs.push(r.data);
          toast(tt.packMade.replace('{n}', name));
          refreshPicker();
          return r.data;
        });
    }).catch(function () { toast(tt.packFail); return null; });
  }
  function modal(title, html, mount) {
    /* Own modal (not window.openModal): that one is a singleton (#sfmd)
       and would destroy the manage modal when rename/delete opens above it. */
    var o = document.createElement('div'); o.className = 'mdl stkmdl';
    o.innerHTML = '<div class="mdc"><div class="mdh"><h3></h3>' +
      '<button type="button" class="mdx" aria-label="close">' + ic('close', 20) + '</button></div>' +
      '<div class="mdb">' + html + '</div></div>';
    o.querySelector('h3').textContent = title; document.body.appendChild(o);
    var close = function () { o.remove(); };
    o.onclick = function (e) { if (e.target === o || e.target.closest('.mdx')) close(); };
    var r = { el: o, body: o.querySelector('.mdb'), close: close };
    if (mount) mount(r);
    return r;
  }
  function saveFlow(d, l) {
    d = normalize(d); if (!d || d.normal) return Promise.resolve(false);
    l = lang(l); var tt = t(l);
    return loadLibrary().then(function (L2) {
      if (!L2.user) { toast(tt.login); return false; }
      return new Promise(function (resolve) {
        var packs = L2.packs.slice().sort(function (a, b) {
          return (b.is_favorites ? 1 : 0) - (a.is_favorites ? 1 : 0);
        });
        var html = '<div class="stkprev">' + renderHTML(d, l) + '</div>' +
          '<div class="mo stkpacks">' + packs.map(function (p) {
            return '<button type="button" data-pack="' + esc(p.id) + '">' +
              ic(p.is_favorites ? 'star' : 'sticker', 20) +
              '<span>' + esc(packName(p, l)) + '</span></button>';
          }).join('') + '</div>' +
          '<div class="stknewpack"><input type="text" class="stkin" maxlength="' + MAX_PACK_NAME +
          '" placeholder="' + esc(tt.packName) + '" aria-label="' + esc(tt.packName) + '">' +
          '<button type="button" class="stkbtn gold" data-newpack>' + ic('plus', 16) + esc(tt.newPack) + '</button></div>';
        var md = modal(tt.saveTo, html, function (m) {
          m.body.onclick = function (e) {
            var b = e.target.closest('[data-pack]');
            if (b) {
              var pack = packs.filter(function (p) { return p.id === b.dataset.pack; })[0];
              m.close(); resolve(saveToPack(d, pack, l)); return;
            }
            if (e.target.closest('[data-newpack]')) {
              var inp = m.body.querySelector('.stkin');
              createPack(inp.value, l).then(function (pack) {
                if (pack) { m.close(); resolve(saveToPack(d, pack, l)); }
              });
            }
          };
        });
        var x = md.el.querySelector('.mdx');
        if (x) x.addEventListener('click', function () { resolve(false); });
      });
    }).catch(function () { toast(tt.loadFail); return false; });
  }

  /* ---------- picker (one panel: tab row + grid + create) ---------- */
  function openPicker(host, opts) {
    opts = opts || {};
    var l = lang(opts.lang), tt = t(l);
    var old = host.querySelector('.gfp');
    if (old) { old.remove(); return null; }
    var d = document.createElement('div');
    d.className = 'gfp stkpk';
    d.setAttribute('dir', l === 'ar' ? 'rtl' : 'ltr');
    var tab = 'defaults'; /* 'defaults' | 'mine' | packId */
    var state = { user: undefined, packs: [], stickers: [], err: false };

    function tabList() {
      var tabs = [{ id: 'defaults', label: tt.defaults }];
      if (state.user) {
        var fav = favoritesOf(state.packs);
        if (fav) tabs.push({ id: fav.id, label: tt.favorites });
        state.packs.filter(function (p) { return !p.is_favorites; })
          .forEach(function (p) { tabs.push({ id: p.id, label: p.name }); });
        tabs.push({ id: 'mine', label: tt.mine });
      }
      return tabs;
    }
    function items() {
      if (tab === 'defaults')
        return DEFAULTS.map(function (x) {
          var desc = fromDefault(x);
          desc.label = l === 'ar' ? x.ar : x.en;
          return { desc: desc, row: null };
        });
      var packId = tab === 'mine' ? null : tab;
      return stickersIn(packId).map(function (r) { return { desc: fromRow(r), row: r }; });
    }
    function draw() {
      var tabs = tabList();
      if (!tabs.some(function (x) { return x.id === tab; })) tab = 'defaults';
      var list = items();
      var grid = list.length ? list.map(function (it, i) {
        var hasSound = !!(it.desc.audio || it.desc.snd);
        return '<button type="button" class="stkit" data-i="' + i + '" title="' + esc(it.desc.label || '') + '">' +
          '<img src="' + esc(it.desc.img) + '" alt="' + esc(it.desc.label || tt.sticker) + '" loading="lazy">' +
          (hasSound ? '<span class="spk">' + ic('speaker', 13) + '</span>' : '') +
          (it.desc.label ? '<small>' + esc(it.desc.label) + '</small>' : '') + '</button>';
      }).join('')
        : '<div class="stkempty">' + esc(tab === 'mine' ? tt.emptyMine : (tab === 'defaults' ? tt.empty : tt.emptyPack)) + '</div>';
      d.innerHTML =
        '<div class="stktabs" role="tablist">' + tabs.map(function (x) {
          return '<button type="button" role="tab" data-tab="' + esc(x.id) + '" class="' +
            (tab === x.id ? 'on' : '') + '">' + esc(x.label) + '</button>';
        }).join('') +
        (state.user ? '<button type="button" class="stkgear" data-manage aria-label="' + esc(tt.manage) +
          '" title="' + esc(tt.manage) + '">' + ic('gear', 18) + '</button>' : '') + '</div>' +
        '<div class="stkgrid">' + grid + '</div>' +
        (state.err ? '<div class="stkhint">' + esc(tt.loadFail) + '</div>' : '') +
        (state.user === null ? '<div class="stkhint">' + esc(tt.loginHint) + '</div>' : '') +
        (state.user && tab !== 'defaults' && list.length ? '<div class="stkhint">' + esc(tt.longPress) + '</div>' : '') +
        '<button type="button" class="stkcreate" data-create>' + ic('plus', 17) + esc(tt.create) + '</button>';
      d._items = list;
    }
    d._stkRedraw = function () {
      if (lib) { state.user = lib.user; state.packs = lib.packs; state.stickers = lib.stickers; }
      draw();
    };
    draw();
    host.appendChild(d);
    loadLibrary().then(function (L2) {
      state.user = L2.user; state.packs = L2.packs; state.stickers = L2.stickers;
      if (d.isConnected) draw();
    }).catch(function () {
      state.user = null; state.err = true;
      if (d.isConnected) draw();
    });

    var pressTimer = null, pressed = false;
    d.addEventListener('pointerdown', function (e) {
      var b = e.target.closest('.stkit');
      pressed = false;
      if (!b || tab === 'defaults') return;
      pressTimer = setTimeout(function () {
        pressed = true;
        var it = d._items[+b.dataset.i];
        if (it && it.row) confirmRemove(it.row, tab === 'mine', l);
      }, 550);
    });
    ['pointerup', 'pointerleave', 'pointercancel'].forEach(function (ev) {
      d.addEventListener(ev, function () { clearTimeout(pressTimer); });
    });
    d.onclick = function (e) {
      e.stopPropagation();
      if (pressed) { pressed = false; return; }
      var tb = e.target.closest('[data-tab]');
      if (tb) { tab = tb.dataset.tab; draw(); return; }
      if (e.target.closest('[data-manage]')) { manageFlow(l); return; }
      if (e.target.closest('[data-create]')) {
        if (!state.user) { toast(tt.login); return; }
        createFlow(l, function () { tab = 'mine'; d._stkRedraw(); });
        return;
      }
      var b = e.target.closest('.stkit');
      if (b) {
        var it = d._items[+b.dataset.i];
        if (!it) return;
        var desc = it.desc;
        d.remove();
        if (desc.snd || desc.audio) play(desc, null);
        if (opts.onPick) opts.onPick(desc);
      }
    };
    setTimeout(function () {
      var off = function (e) {
        if (!d.isConnected) { document.removeEventListener('click', off); return; }
        /* composedPath: modal buttons often re-render (detach) the clicked
           node before this runs, so closest() on e.target would miss .mdl. */
        var path = e.composedPath ? e.composedPath() : [e.target];
        var inside = path.some(function (n) {
          return n === d || (n.classList && (n.classList.contains('mdl') ||
            n.hasAttribute && n.hasAttribute('data-gifbtn')));
        });
        if (!inside) { d.remove(); document.removeEventListener('click', off); }
      };
      document.addEventListener('click', off);
    }, 0);
    return d;
  }

  /* ---------- pack management (separate modal, one level at a time) ---------- */
  function confirmRemove(row, isMine, l) {
    var tt = t(l);
    var md = modal(isMine ? tt.removeMine : tt.remove,
      '<div class="stkprev">' + renderHTML(fromRow(row), l) + '</div>' +
      '<p class="stkq">' + esc(tt.removeQ) + '</p>' +
      '<div class="stkrow"><button type="button" class="stkbtn danger" data-yes>' + esc(tt.confirm) + '</button>' +
      '<button type="button" class="stkbtn" data-no>' + esc(tt.cancel) + '</button></div>',
      function (m) {
        m.body.onclick = function (e) {
          if (e.target.closest('[data-no]')) { m.close(); return; }
          if (!e.target.closest('[data-yes]')) return;
          sb().from('user_stickers').delete().eq('id', row.id).eq('owner', lib.user.id)
            .then(function (r) {
              if (r.error) throw r.error;
              lib.stickers = lib.stickers.filter(function (s) { return s.id !== row.id; });
              m.close(); toast(tt.removed); refreshPicker();
              if (manageRedraw) manageRedraw();
            }).catch(function () { toast(tt.removeFail); });
        };
      });
    return md;
  }
  var manageRedraw = null;
  function manageFlow(l) {
    l = lang(l); var tt = t(l);
    loadLibrary().then(function (L2) {
      if (!L2.user) { toast(tt.login); return; }
      var view = { pack: null }; /* null = pack list, else pack object */
      var md = modal(tt.manage, '<div class="stkmng"></div>', function (m) {
        var box = m.body.querySelector('.stkmng');
        function draw() {
          if (!view.pack) {
            box.innerHTML = '<div class="mo stkpacks">' + lib.packs.map(function (p) {
              var n = stickersIn(p.id).length;
              return '<button type="button" data-open="' + esc(p.id) + '">' +
                ic(p.is_favorites ? 'star' : 'sticker', 20) +
                '<span>' + esc(packName(p, l)) + '<small class="stksub">' +
                esc(tt.stickersCount.replace('{n}', n)) + '</small></span></button>';
            }).join('') + '</div>' +
            '<div class="stknewpack"><input type="text" class="stkin" maxlength="' + MAX_PACK_NAME +
            '" placeholder="' + esc(tt.packName) + '" aria-label="' + esc(tt.packName) + '">' +
            '<button type="button" class="stkbtn gold" data-newpack>' + ic('plus', 16) + esc(tt.newPack) + '</button></div>';
            return;
          }
          var p = view.pack, rows = stickersIn(p.id);
          box.innerHTML =
            '<button type="button" class="stkback" data-back>' + ic('arrow', 16) + esc(tt.back) + '</button>' +
            '<h4 class="stkh4">' + esc(packName(p, l)) + '</h4>' +
            (rows.length ? '<div class="stkgrid mng">' + rows.map(function (r) {
              var desc = fromRow(r);
              return '<span class="stkit wrap"><img src="' + esc(desc.img) + '" alt="">' +
                ((desc.audio || desc.snd) ? '<span class="spk">' + ic('speaker', 13) + '</span>' : '') +
                '<button type="button" class="stkx" data-rm="' + esc(r.id) + '" aria-label="' +
                esc(tt.remove) + '">' + ic('close', 13) + '</button></span>';
            }).join('') + '</div>' : '<div class="stkempty">' + esc(tt.emptyPack) + '</div>') +
            (p.is_favorites
              ? '<p class="stkhint">' + esc(tt.favLocked) + '</p>'
              : '<div class="stkrow"><button type="button" class="stkbtn" data-rename>' + ic('edit', 15) + esc(tt.rename) + '</button>' +
                '<button type="button" class="stkbtn danger" data-delpack>' + ic('trash', 15) + esc(tt.delPack) + '</button></div>');
        }
        manageRedraw = function () { if (box.isConnected) draw(); };
        draw();
        box.onclick = function (e) {
          var b;
          if (b = e.target.closest('[data-open]')) {
            view.pack = lib.packs.filter(function (p) { return p.id === b.dataset.open; })[0] || null;
            draw(); return;
          }
          if (e.target.closest('[data-back]')) { view.pack = null; draw(); return; }
          if (e.target.closest('[data-newpack]')) {
            createPack(box.querySelector('.stkin').value, l).then(function (p) { if (p) draw(); });
            return;
          }
          if (b = e.target.closest('[data-rm]')) {
            var row = lib.stickers.filter(function (s) { return s.id === b.dataset.rm; })[0];
            if (row) confirmRemove(row, false, l);
            return;
          }
          if (e.target.closest('[data-rename]')) { renameFlow(view.pack, l, draw); return; }
          if (e.target.closest('[data-delpack]')) {
            deletePackFlow(view.pack, l, function () { view.pack = null; draw(); });
          }
        };
      });
      var x = md.el.querySelector('.mdx');
      if (x) x.addEventListener('click', function () { manageRedraw = null; });
    }).catch(function () { toast(tt.loadFail); });
  }
  function renameFlow(pack, l, after) {
    var tt = t(l);
    modal(tt.rename,
      '<input type="text" class="stkin wide" maxlength="' + MAX_PACK_NAME + '" value="' + esc(pack.name) +
      '" aria-label="' + esc(tt.packName) + '">' +
      '<div class="stkrow"><button type="button" class="stkbtn gold" data-save>' + esc(tt.saveBtn) + '</button>' +
      '<button type="button" class="stkbtn" data-no>' + esc(tt.cancel) + '</button></div>',
      function (m) {
        var inp = m.body.querySelector('.stkin'); inp.focus(); inp.select();
        m.body.onclick = function (e) {
          if (e.target.closest('[data-no]')) { m.close(); return; }
          if (!e.target.closest('[data-save]')) return;
          var name = inp.value.trim();
          if (!name) { toast(tt.nameFirst); return; }
          if (name.length > MAX_PACK_NAME) { toast(tt.nameLong); return; }
          sb().from('sticker_packs').update({ name: name })
            .eq('id', pack.id).eq('owner', lib.user.id)
            .then(function (r) {
              if (r.error) throw r.error;
              pack.name = name; m.close(); toast(tt.renamed);
              refreshPicker(); if (after) after();
            }).catch(function () { toast(tt.renameFail); });
        };
      });
  }
  function deletePackFlow(pack, l, after) {
    var tt = t(l);
    modal(tt.delPack,
      '<p class="stkq">' + esc(tt.delPackQ.replace('{n}', pack.name)) + '</p>' +
      '<div class="stkrow"><button type="button" class="stkbtn danger" data-yes>' + esc(tt.delPack) + '</button>' +
      '<button type="button" class="stkbtn" data-no>' + esc(tt.cancel) + '</button></div>',
      function (m) {
        m.body.onclick = function (e) {
          if (e.target.closest('[data-no]')) { m.close(); return; }
          if (!e.target.closest('[data-yes]')) return;
          var c = sb(), uid = lib.user.id;
          /* Rows saved in this pack are copies — remove them, then the pack.
             Created originals (pack_id null) are untouched. */
          c.from('user_stickers').delete().eq('pack_id', pack.id).eq('owner', uid)
            .then(function (r) {
              if (r.error) throw r.error;
              return c.from('sticker_packs').delete().eq('id', pack.id).eq('owner', uid);
            }).then(function (r) {
              if (r.error) throw r.error;
              lib.stickers = lib.stickers.filter(function (s) { return s.pack_id !== pack.id; });
              lib.packs = lib.packs.filter(function (p) { return p.id !== pack.id; });
              m.close(); toast(tt.packDeleted); refreshPicker(); if (after) after();
            }).catch(function () { toast(tt.delFail); });
        };
      });
  }

  /* ---------- create your sticker (separate modal, step by step) ---------- */
  function isAnimated(file) {
    if (file.type === 'image/gif' || /\.gif$/i.test(file.name || '')) return Promise.resolve(true);
    if (file.type === 'image/webp' || /\.webp$/i.test(file.name || '')) {
      return file.arrayBuffer().then(function (buf) {
        var s = '', u8 = new Uint8Array(buf.slice(0, 4096));
        for (var i = 0; i < u8.length; i++) s += String.fromCharCode(u8[i]);
        return s.indexOf('ANIM') >= 0;
      }).catch(function () { return false; });
    }
    return Promise.resolve(false);
  }
  function upload(file, uid, ext) {
    var path = 'stickers/' + uid + '/' + Date.now() + '-' +
      Math.random().toString(36).slice(2, 8) + '.' + ext;
    return sb().storage.from('post-media')
      .upload(path, file, file.type ? { contentType: file.type } : undefined)
      .then(function (r) {
        if (r.error) throw r.error;
        return sb().storage.from('post-media').getPublicUrl(path).data.publicUrl;
      });
  }
  function createFlow(l, onDone) {
    l = lang(l); var tt = t(l);
    loadLibrary().then(function (L2) {
      if (!L2.user) { toast(tt.login); return; }
      var st = { type: null, file: null, url: null, animated: false,
                 img: null, zoom: 1, ox: 0, oy: 0,
                 audioFile: null, audioUrl: null, rec: null };
      var md = modal(tt.createTitle, '<div class="stkcreatebox"></div>', function (m) {
        var box = m.body.querySelector('.stkcreatebox');
        function stepType() {
          box.innerHTML =
            '<button type="button" class="stktype" data-type="gif">' + ic('sticker', 30) +
            '<span><b>' + esc(tt.typeNormal) + '</b><small>' + esc(tt.typeNormalD) + '</small></span></button>' +
            '<button type="button" class="stktype" data-type="sound">' + ic('speaker', 30) +
            '<span><b>' + esc(tt.typeSound) + '</b><small>' + esc(tt.typeSoundD) + '</small></span></button>';
          box.onclick = function (e) {
            var b = e.target.closest('[data-type]');
            if (b) { st.type = b.dataset.type; stepImage(); }
          };
        }
        function stepImage() {
          box.innerHTML =
            '<button type="button" class="stkback" data-back>' + ic('arrow', 16) + esc(tt.back) + '</button>' +
            '<div class="stkcrophost">' + (st.url
              ? '<div class="stkcrop"><img class="stkcropimg" src="' + esc(st.url) + '" alt="" draggable="false"></div>' +
                (st.animated ? '<p class="stkhint">' + esc(tt.animNote) + '</p>'
                             : '<p class="stkhint">' + esc(tt.cropHint) + '</p>' +
                               '<input type="range" class="stkzoom" min="1" max="3" step="0.01" value="' + st.zoom + '" aria-label="zoom">')
              : '<div class="stkempty">' + esc(tt.pickImage) + '</div>') + '</div>' +
            '<input type="file" class="stk-file" accept="image/*,.gif,.webp" hidden>' +
            '<div class="stkrow"><button type="button" class="stkbtn" data-pick>' + ic('image', 16) +
            esc(st.url ? tt.changeImage : tt.pickImage) + '</button>' +
            '<button type="button" class="stkbtn gold" data-next>' +
            esc(st.type === 'sound' ? tt.next : tt.finish) + '</button></div>';
          var inp = box.querySelector('.stk-file');
          var imgEl = box.querySelector('.stkcropimg');
          if (imgEl) {
            var place = function () {
              if (!st.img) return;
              var box2 = 260, base = Math.max(box2 / st.img.naturalWidth, box2 / st.img.naturalHeight);
              var w = st.img.naturalWidth * base * st.zoom, h = st.img.naturalHeight * base * st.zoom;
              st.ox = Math.min(0, Math.max(box2 - w, st.ox));
              st.oy = Math.min(0, Math.max(box2 - h, st.oy));
              imgEl.style.width = w + 'px'; imgEl.style.height = h + 'px';
              imgEl.style.transform = 'translate(' + st.ox + 'px,' + st.oy + 'px)';
              st._w = w; st._h = h;
            };
            st._place = place;
            var pre = new Image();
            pre.onload = function () { st.img = pre; place(); };
            pre.src = st.url;
            if (imgEl.complete && imgEl.naturalWidth) { st.img = imgEl; place(); }
            var drag = null;
            imgEl.addEventListener('pointerdown', function (e) {
              drag = { x: e.clientX - st.ox, y: e.clientY - st.oy };
              imgEl.setPointerCapture(e.pointerId);
            });
            imgEl.addEventListener('pointermove', function (e) {
              if (!drag) return;
              st.ox = e.clientX - drag.x; st.oy = e.clientY - drag.y; place();
            });
            imgEl.addEventListener('pointerup', function () { drag = null; });
            var zoom = box.querySelector('.stkzoom');
            if (zoom) zoom.oninput = function () {
              var old = st.zoom; st.zoom = +zoom.value;
              st.ox = 130 - (130 - st.ox) * (st.zoom / old);
              st.oy = 130 - (130 - st.oy) * (st.zoom / old);
              place();
            };
          }
          inp.onchange = function () {
            var f = inp.files && inp.files[0]; inp.value = '';
            if (!f) return;
            if (f.type && f.type.indexOf('image/') !== 0) { toast(tt.notImage); return; }
            isAnimated(f).then(function (anim) {
              if (anim && f.size > MAX_ANIM) { toast(tt.animBig); return; }
              st.file = f; st.animated = anim; st.zoom = 1; st.ox = 0; st.oy = 0; st.img = null;
              if (st.url) URL.revokeObjectURL(st.url);
              st.url = URL.createObjectURL(f);
              stepImage();
              /* centre the crop once the image size is known */
              var im = new Image();
              im.onload = function () {
                var base = Math.max(260 / im.naturalWidth, 260 / im.naturalHeight);
                st.ox = (260 - im.naturalWidth * base) / 2;
                st.oy = (260 - im.naturalHeight * base) / 2;
                if (st._place) st._place();
              };
              im.src = st.url;
            });
          };
          box.onclick = function (e) {
            if (e.target.closest('[data-back]')) { stepType(); return; }
            if (e.target.closest('[data-pick]')) { inp.click(); return; }
            if (e.target.closest('[data-next]')) {
              if (!st.file) { toast(tt.imgFirst); return; }
              if (st.type === 'sound') stepAudio(); else finish(box);
            }
          };
        }
        function stepAudio() {
          box.innerHTML =
            '<button type="button" class="stkback" data-back>' + ic('arrow', 16) + esc(tt.back) + '</button>' +
            '<h4 class="stkh4">' + esc(tt.audioStep) + '</h4>' +
            '<div class="stkprev"><img class="stkprevimg" src="' + esc(st.url) + '" alt=""></div>' +
            '<p class="stkhint">' + esc(tt.recMax) + '</p>' +
            '<div class="stkrow"><button type="button" class="stkbtn" data-rec>' + ic('mic', 16) +
            '<span>' + esc(st.audioFile ? tt.rerecord : tt.record) + '</span></button>' +
            '<b class="stkrect" hidden>0:00</b></div>' +
            (st.audioUrl ? '<audio class="stkaudioprev" controls src="' + esc(st.audioUrl) + '"></audio>' : '') +
            '<input type="file" class="stk-audio-file" accept="audio/*" hidden>' +
            '<div class="stkrow"><button type="button" class="stkbtn" data-picka>' + ic('file', 16) +
            esc(tt.pickAudio) + '</button>' +
            '<button type="button" class="stkbtn gold" data-finish>' + esc(tt.finish) + '</button></div>';
          var inp = box.querySelector('.stk-audio-file');
          inp.onchange = function () {
            var f = inp.files && inp.files[0]; inp.value = '';
            if (!f) return;
            if (f.type && f.type.indexOf('audio/') !== 0) { toast(tt.notAudio); return; }
            if (f.size > MAX_AUDIO) { toast(tt.audioBig); return; }
            st.audioFile = f;
            if (st.audioUrl) URL.revokeObjectURL(st.audioUrl);
            st.audioUrl = URL.createObjectURL(f);
            stepAudio();
          };
          box.onclick = function (e) {
            if (e.target.closest('[data-back]')) { stopRec(false); stepImage(); return; }
            if (e.target.closest('[data-picka]')) { inp.click(); return; }
            if (e.target.closest('[data-rec]')) { toggleRec(box); return; }
            if (e.target.closest('[data-finish]')) {
              if (!st.audioFile) { toast(tt.audioFirst); return; }
              finish(box);
            }
          };
        }
        function toggleRec(box) {
          if (st.rec) { stopRec(true); return; }
          if (!navigator.mediaDevices || !window.MediaRecorder) { toast(tt.micFail); return; }
          navigator.mediaDevices.getUserMedia({ audio: true }).then(function (stream) {
            var mt = ['audio/mp4', 'audio/aac', 'audio/webm;codecs=opus', 'audio/webm', 'audio/ogg;codecs=opus']
              .filter(function (x) { return window.MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(x); })[0];
            var mr = new MediaRecorder(stream, mt ? { mimeType: mt } : undefined);
            var chunks = [], t0 = Date.now();
            st.rec = { mr: mr, stream: stream, chunks: chunks };
            mr.ondataavailable = function (e) { chunks.push(e.data); };
            mr.onstop = function () {
              stream.getTracks().forEach(function (x) { x.stop(); });
              var blob = new Blob(chunks, { type: mr.mimeType || 'audio/webm' });
              var ext = blob.type.indexOf('mp4') >= 0 ? 'm4a'
                : blob.type.indexOf('aac') >= 0 ? 'aac'
                : blob.type.indexOf('ogg') >= 0 ? 'ogg' : 'webm';
              st.audioFile = new File([blob], 'sticker-voice.' + ext, { type: blob.type || 'audio/webm' });
              if (st.audioUrl) URL.revokeObjectURL(st.audioUrl);
              st.audioUrl = URL.createObjectURL(blob);
              st.rec = null;
              stepAudio();
            };
            mr.start();
            var btn = box.querySelector('[data-rec] span'), lab = box.querySelector('.stkrect');
            if (btn) btn.textContent = tt.stop;
            if (lab) lab.hidden = false;
            st.rec.iv = setInterval(function () {
              var s = Math.floor((Date.now() - t0) / 1000);
              if (lab) lab.textContent = '0:' + String(s).padStart(2, '0');
              if (s >= MAX_REC_S) stopRec(true);
            }, 200);
          }).catch(function () { toast(tt.micFail); });
        }
        function stopRec(keep) {
          if (!st.rec) return;
          clearInterval(st.rec.iv);
          var mr = st.rec.mr;
          if (!keep) { mr.onstop = function () { st.rec.stream.getTracks().forEach(function (x) { x.stop(); }); st.rec = null; }; }
          try { mr.stop(); } catch (e) { st.rec = null; }
        }
        function imageFile() {
          if (st.animated) {
            var ext = (st.file.name.split('.').pop() || 'gif').toLowerCase();
            return Promise.resolve({ file: st.file, ext: ext });
          }
          return new Promise(function (resolve, reject) {
            var im = new Image();
            im.onload = function () {
              var cv = document.createElement('canvas'); cv.width = 512; cv.height = 512;
              var ctx = cv.getContext('2d');
              /* crop rect in source pixels, from the 260px preview geometry */
              var base = Math.max(260 / im.naturalWidth, 260 / im.naturalHeight) * st.zoom;
              var sx = -st.ox / base, sy = -st.oy / base, ss = 260 / base;
              ctx.drawImage(im, sx, sy, ss, ss, 0, 0, 512, 512);
              cv.toBlob(function (blob) {
                if (!blob) { reject(new Error('encode')); return; }
                var isWebp = blob.type === 'image/webp';
                resolve({ file: new File([blob], 'sticker.' + (isWebp ? 'webp' : 'png'),
                                          { type: blob.type }),
                          ext: isWebp ? 'webp' : 'png' });
              }, 'image/webp', 0.92);
            };
            im.onerror = reject;
            im.src = st.url;
          });
        }
        function finish(box) {
          var btn = box.querySelector('[data-next],[data-finish]');
          if (btn) { btn.disabled = true; btn.textContent = tt.saving; }
          var uid = lib.user.id;
          imageFile().then(function (im) {
            return upload(im.file, uid, im.ext);
          }).then(function (imgUrl) {
            if (st.type !== 'sound' || !st.audioFile) return { imgUrl: imgUrl, audioUrl: null };
            var ext = (st.audioFile.name.split('.').pop() || 'webm').toLowerCase();
            return upload(st.audioFile, uid, ext).then(function (a) {
              return { imgUrl: imgUrl, audioUrl: a };
            });
          }).then(function (urls) {
            return sb().from('user_stickers').insert({
              owner: uid, kind: st.type, image_url: urls.imgUrl,
              audio_url: urls.audioUrl, pack_id: null
            }).select('id,owner,kind,image_url,audio_url,pack_id,created_at').single();
          }).then(function (r) {
            if (r.error) throw r.error;
            if (r.data) lib.stickers.unshift(r.data);
            md.close(); toast(tt.created); refreshPicker();
            if (onDone) onDone(r.data ? fromRow(r.data) : null);
          }).catch(function () {
            toast(tt.createFail);
            if (btn) { btn.disabled = false; }
          });
        }
        stepType();
      });
      var x = md.el.querySelector('.mdx');
      if (x) x.addEventListener('click', function () { /* recording dies with modal */ });
    }).catch(function () { toast(tt.loadFail); });
  }

  /* ---------- styles (navy/gold, matches .gfp/.mdl; transparent stickers) ---------- */
  var css =
    '.stk.stk2 img{width:150px;height:150px;object-fit:contain;background:transparent;border-radius:0;opacity:1!important;visibility:visible!important;transform:translateZ(0)}' +
    '.stk.stk2{position:relative;border:0;background:none;padding:0;cursor:pointer;display:block}' +
    '.stk.stk2 .spk{position:absolute;bottom:6px;inset-inline-end:6px;width:30px;height:30px;border-radius:50%;background:#0b1f3fcc;color:#f0cd6e;display:grid;place-items:center}' +
    '.stk.stk2.stkpl .spk{animation:stkpulse .55s ease-in-out infinite alternate}' +
    '@keyframes stkpulse{from{transform:scale(1)}to{transform:scale(1.16)}}' +
    '.gfp.stkpk{display:flex;flex-direction:column;grid-template-columns:none;max-width:380px;padding:10px;gap:0}' +
    '.stktabs{display:flex;gap:6px;overflow-x:auto;padding-bottom:8px;scrollbar-width:none}' +
    '.stktabs::-webkit-scrollbar{display:none}' +
    '.stktabs button{flex:none;border:0;background:#eef0f6;color:#6b7488;border-radius:999px;height:36px;padding:0 14px;font:700 13.5px Tajawal,Poppins,sans-serif;cursor:pointer;aspect-ratio:auto}' +
    '.stktabs button.on{background:linear-gradient(135deg,#0b1f3f,#16315f);color:#f0cd6e}' +
    '.stktabs .stkgear{padding:0;width:36px;display:grid;place-items:center;background:#fff8e1;color:#0b1f3f}' +
    '.stkgrid{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;overflow-y:auto;max-height:264px;padding:2px}' +
    '.stkgrid .stkit{border:0;background:#f8f9fc;border-radius:14px;padding:6px 2px 4px;cursor:pointer;position:relative;aspect-ratio:auto;display:flex;flex-direction:column;align-items:center;gap:2px;overflow:visible}' +
    '.stkgrid .stkit img{width:100%;aspect-ratio:1;object-fit:contain;display:block;background:transparent}' +
    '.stkgrid .stkit small{font:700 11px Tajawal,Poppins,sans-serif;color:#6b7488}' +
    '.stkgrid .spk{position:absolute;top:4px;inset-inline-end:4px;width:22px;height:22px;border-radius:50%;background:#0b1f3fcc;color:#f0cd6e;display:grid;place-items:center}' +
    '.stkempty{grid-column:1/-1;padding:26px 12px;text-align:center;color:#6b7488;font:700 13.5px Tajawal,Poppins,sans-serif;line-height:1.8}' +
    '.stkhint{padding:8px 4px 2px;text-align:center;color:#6b7488;font:700 12.5px Tajawal,Poppins,sans-serif;line-height:1.7}' +
    '.stkcreate{margin-top:10px;height:44px;border:0;border-radius:999px;background:linear-gradient(135deg,#f0cd6e,#d4a533);color:#0b1f3f;font:800 14.5px Tajawal,Poppins,sans-serif;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:7px;aspect-ratio:auto;width:100%}' +
    '.stkprev{display:grid;place-items:center;padding:6px 0 12px}' +
    '.stkprevimg{width:150px;height:150px;object-fit:contain}' +
    '.stkpacks button small.stksub{display:block;color:#6b7488;font-size:12px;font-weight:700}' +
    '.stknewpack{display:flex;gap:8px;margin-top:12px}' +
    '.stkin{flex:1;min-width:0;height:46px;border:1.5px solid #dde1ec;border-radius:14px;padding:0 14px;font:700 14.5px Tajawal,Poppins,sans-serif;color:#0b1f3f;box-sizing:border-box}' +
    '.stkin.wide{width:100%}' +
    '.stkbtn{height:46px;border:1.5px solid #dde1ec;background:#fafbfe;color:#0b1f3f;border-radius:999px;padding:0 18px;font:700 14px Tajawal,Poppins,sans-serif;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:7px;flex:1}' +
    '.stkbtn.gold{background:linear-gradient(135deg,#f0cd6e,#d4a533);border-color:transparent}' +
    '.stkbtn.danger{background:#fef2f2;border-color:#fecaca;color:#dc2626}' +
    '.stkbtn:disabled{opacity:.6}' +
    '.stkrow{display:flex;gap:8px;margin-top:14px;align-items:center}' +
    '.stkq{line-height:1.9;color:#0b1f3f;font-weight:700;margin:4px 0 6px;text-align:center}' +
    '.stkback{border:0;background:none;color:#0b1f3f;font:800 13.5px Tajawal,Poppins,sans-serif;cursor:pointer;display:inline-flex;align-items:center;gap:5px;padding:4px 0 10px}' +
    'html[dir=rtl] .stkback .ic{transform:scaleX(-1)}' +
    '.stkh4{color:#0b1f3f;font-size:16px;margin:2px 0 10px;text-align:center}' +
    '.stkgrid.mng{max-height:300px}' +
    '.stkgrid .stkit.wrap{cursor:default}' +
    '.stkx{position:absolute;top:2px;inset-inline-start:2px;width:22px;height:22px;border:0;border-radius:50%;background:#dc2626;color:#fff;display:grid;place-items:center;cursor:pointer;padding:0}' +
    '.stktype{display:flex;gap:14px;align-items:center;width:100%;text-align:start;border:1.5px solid #eef0f5;background:#f8f9fc;border-radius:18px;padding:16px;margin-bottom:12px;cursor:pointer;color:#0b1f3f;font-family:Tajawal,Poppins,sans-serif}' +
    '.stktype b{display:block;font-size:16px}.stktype small{color:#6b7488;font-weight:700}' +
    '.stkcrop{width:260px;height:260px;max-width:100%;margin:auto;border-radius:18px;overflow:hidden;position:relative;background:repeating-conic-gradient(#eef0f6 0 25%,#fff 0 50%) 0 0/24px 24px;touch-action:none}' +
    '.stkcropimg{position:absolute;top:0;left:0;width:260px;height:260px;object-fit:cover;max-width:none;cursor:grab}' +
    '.stkzoom{width:100%;margin-top:12px;accent-color:#d4a533}' +
    '.stkaudioprev{display:block;width:100%;height:44px;margin-top:12px}' +
    '.stkrect{color:#dc2626;font-size:15px}';
  var styleEl = document.createElement('style');
  styleEl.textContent = css;
  document.head.appendChild(styleEl);

  /* ---------- public API ---------- */
  window.STICKERS = {
    defaults: DEFAULTS,
    legacy: LEGACY,
    normalize: normalize,
    fromDefault: fromDefault,
    fromRow: fromRow,
    descriptor: normalize,
    chatBody: chatBody,
    commentMedia: commentMedia,
    parseChat: parseChat,
    parseComment: parseComment,
    renderHTML: renderHTML,
    play: play,
    playSnd: playSnd,
    openPicker: openPicker,
    saveFlow: saveFlow,
    createFlow: createFlow,
    manageFlow: manageFlow,
    loadLibrary: loadLibrary,
    saveLabel: function (l) { return t(l).save; },
    _reset: function () { lib = null; libPromise = null; }
  };
  /* Back-compat: the old GIF panel entry point now opens the unified
     sticker picker; onPick receives a descriptor (call sites updated). */
  window.toggleGifs = function (host, onPick, l) {
    return openPicker(host, { lang: l, onPick: onPick });
  };
  window.GIFS = DEFAULTS.map(function (d) { return d.id; });
})();
