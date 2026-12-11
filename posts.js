/* Shared sample posts (used by forum.html, post.html and others) */
(function () {
  var I = function (s) { return { k: 'img', s: 'media/' + s }; };
  window.POSTS = {
    1: { s: 'life', u: 1, t: ['كيف أذاكر لامتحانات نهاية الفصل؟', 'How do you study for final exams?'], b: ['اقتربت الامتحانات وأريد تنظيم وقتي. هل تفضلون المذاكرة الجماعية أم الفردية؟ وكيف توزعون المواد على الأسابيع؟ أي نصيحة ستفيدني.', 'Exams are close and I want to organize my time. Do you prefer group or solo study? How do you spread subjects across the weeks? Any advice helps.'], d: ['منذ ساعتين', '2 hours ago'], r: { like: 9, love: 3, useful: 2 }, sh: 2, m: [],
      c: [{ id: 'c1', u: 2, t: ['أبدأ بالمواد الأصعب في الصباح وأترك المراجعة الخفيفة للمساء.', 'I start with the hardest subjects in the morning and keep light review for the evening.'], w: ['منذ ساعة', '1 hour ago'], r: { like: 3, useful: 1 }, rep: [{ id: 'c2', u: 1, to: 2, t: ['شكراً سارة، جرّبت هذا الأسلوب وفعلاً أفضل!', 'Thanks Sara, I tried this and it really works better!'], w: ['منذ 50 دقيقة', '50 min ago'], r: { like: 1 } }, { id: 'c3', u: 2, to: 1, t: ['العفو، وانتبه للنوم الكافي قبل الامتحان.', "You're welcome, and get enough sleep before the exam."], w: ['منذ 40 دقيقة', '40 min ago'], r: {} }] },
        { id: 'c10', u: 4, t: ['', ''], w: ['منذ 20 دقيقة', '20 min ago'], m: { k: 'voice', s: null, d: '0:09' }, r: { like: 1 }, rep: [] },
        { id: 'c4', u: 3, t: ['المذاكرة الجماعية تنفع للأسئلة والنقاش فقط، والحفظ يكون فردياً.', 'Group study works for questions and discussion only; memorizing is better solo.'], w: ['منذ 35 دقيقة', '35 min ago'], m: { k: 'sticker', s: 'media/stickers/like.webp', snd: 'like' }, r: { like: 2, love: 1 }, rep: [] }] },
    2: { s: 'cs', u: 2, t: ['ملخص مادة هياكل البيانات', 'Data structures summary'], b: ['جمعت ملخصاً لأهم المواضيع: القوائم المرتبطة، المكدس، الطابور، والأشجار والرسوم البيانية. من يريد إضافة أمثلة أو تصحيح أي خطأ فمرحباً به.', 'I put together a summary of the key topics: linked lists, stacks, queues, trees and graphs. Anyone is welcome to add examples or fix mistakes.'], d: ['أمس', 'Yesterday'], r: { like: 5, useful: 6, love: 1 }, sh: 4,
      m: [I('linked-list.svg'), I('tree.svg'), I('stack.svg'), I('queue.svg'), I('graph.svg')],
      c: [{ id: 'c5', u: 1, t: ['شكراً، الملخص مرتب جداً.', 'Thanks, the summary is very well organized.'], w: ['أمس', 'Yesterday'], m: { k: 'sticker', s: 'media/stickers/heart.webp' }, r: { love: 2 }, rep: [{ id: 'c6', u: 2, to: 1, t: ['سعيدة أنه أفادك!', 'Glad it helped you!'], w: ['أمس', 'Yesterday'], r: {} }] }] },
    3: { s: 'mkt', u: 3, t: ['كتب طب مستعملة للبيع', 'Used medical books for sale'], b: ['أبيع مجموعة كتب طب بحالة جيدة بسعر مناسب. للاستفسار اكتب تعليقاً أو راسلني.', 'Selling a set of medical books in good condition at a fair price. Comment or message me for details.'], d: ['منذ 3 أيام', '3 days ago'], r: { like: 3 }, sh: 0, m: [I('books.svg')], c: [] },
    4: { s: 'cs', u: 2, t: ['محاضرة: أساسيات قواعد البيانات (فيديو)', 'Lecture: Database basics (video)'], b: ['سجّلت شرح المحاضرة الأولى عن الجداول والصفوف والمفاتيح. شاهدوا الفيديو وحمّلوا الملاحظات، وأخبروني بأي سؤال.', 'I recorded the first lecture on tables, rows and keys. Watch the video, download the notes, and tell me if you have any questions.'], d: ['منذ 20 دقيقة', '20 min ago'], r: { like: 6, useful: 9, wow: 1 }, sh: 5,
      m: [{ k: 'vid', s: 'media/lecture-db.mp4', p: 'media/lecture-db-poster.png', d: '0:05' }, { k: 'file', n: 'database-basics-notes.pdf', s: 'PDF · 80 KB', u: 'media/database-basics-notes.pdf' }],
      c: [{ id: 'c7', u: 3, t: ['الشرح واضح جداً، هل يوجد جزء ثانٍ؟', 'The explanation is very clear, is there a part two?'], w: ['منذ 10 دقائق', '10 min ago'], r: { like: 1 }, rep: [] }] },
    5: { s: 'life', u: 6, t: ['صور من حفل التخرج', 'Graduation ceremony photos'], b: ['مبروك لكل دفعة <b><span style="color:#e11d48">التخرج</span></b>! هذه بعض اللقطات الجميلة من الحفل، أضيفوا صوركم في التعليقات.', 'Congratulations to all <b><span style="color:#e11d48">graduates</span></b>! Here are some beautiful moments from the ceremony, add your photos in the comments.'], d: ['منذ 5 ساعات', '5 hours ago'], r: { love: 12, like: 7, wow: 3 }, sh: 9,
      m: [I('grad1.jpg'), I('grad2.jpg'), I('grad3.jpg'), I('grad4.jpg'), I('grad5.jpg')],
      c: [{ id: 'c8', u: 4, t: ['مبروك للجميع، صور رائعة!', 'Congratulations everyone, amazing photos!'], w: ['منذ ساعة', '1 hour ago'], r: { like: 2 }, rep: [{ id: 'c9', u: 6, to: 4, t: ['الله يبارك فيك يا خالد', 'Bless you Khalid'], w: ['منذ 50 دقيقة', '50 min ago'], r: { love: 1 } }] }] }
  };
  window.POST_ORDER = [5, 4, 2, 1, 3];
  /* Device-only posts (saved by saveLocal after a failed publish) stay at the
     TOP, newest first — never appended after the real ids (that made a fresh
     post drop to the bottom of the feed after the real data loaded). */
  try { var _ln = (DB.get('newposts', []) || []); _ln.forEach(function (x) { POSTS[x.id] = x; }); POST_ORDER = _ln.map(function (x) { return x.id; }).concat(POST_ORDER); } catch (e) {}
  window.postTitle = function (p, i) { return (p.t[i] || '').trim() || stripHTML(p.b[i] || '').trim().slice(0, 60); };
  window.totalComments = function (p) { return p.c.reduce(function (s, x) { return s + 1 + (x.rep ? x.rep.length : 0); }, 0); };
})();
