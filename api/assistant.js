/* «مساعد المنتدى» AI assistant — Vercel serverless function.
 *
 * Flow: a logged-in student DMs the assistant account in chat.html; after
 * their message is inserted, the frontend POSTs here with their Supabase
 * access token. This function verifies the caller, verifies the
 * conversation is a DM with the assistant, enforces a daily rate limit,
 * calls an AI provider, and inserts the reply as the assistant.
 *
 * Providers (user chose Groq 2026-12-11 after the Gemini key returned
 * 403 «free tier is not available for this project»; DeepSeek gateway
 * added 2026-12-12 as an extra free option while Groq sign-in is blocked):
 *   1. Groq (primary, OpenAI-compatible chat completions).
 *      Text:   GROQ_MODEL        (default openai/gpt-oss-120b; llama-3.3-70b-versatile retired 2026-08-16)
 *      Vision: GROQ_VISION_MODEL (default
 *              qwen/qwen3.8-27b, preview; llama-4-scout retired 2026-07-17) for images.
 *   2. DeepSeek via the runcomputer.id gateway (OpenAI-compatible),
 *      text/PDF-text only: image input is NOT assumed for this model,
 *      so image turns skip it (vision stays on Groq/Gemini; with neither
 *      available the student gets an honest Arabic reply). The gateway's
 *      second free model (DEEPSEEK_MODEL2, default subq-savant-1.4-free,
 *      same key/base) is tried right after it within the time budget.
 *   0. WorkBuddy DeepSeek-V4.1-Flash (2026-12-16, user approved the
 *      unofficial route despite ban risk; free 0.00x while it lasts).
 *      Own minimal client: POST www.workbuddy.ai/v2/chat/completions,
 *      stream-only SSE, access key as X-API-Key + Bearer + X-User-Id
 *      anonymous_<last8> (as WorkBuddy's CLI sends it). Text/PDF-text
 *      only; image turns skip to Groq vision. Any failure (ban, expiry
 *      2026-12-31, 429 window) falls through to Groq/GLM chain below.
 *   3. Gemini (fallback, only if GEMINI_API_KEY is set).
 * A provider is skipped entirely when its key is absent. Any provider
 * failure (429/5xx/timeout) falls through to the next in the chain.
 *
 * Attachments: image/PDF files the student sent since the assistant's last
 * reply are fetched from their public storage URL (cap ~10MB each, max 2).
 * Images go to the Groq vision model as data URIs (Gemini: inlineData).
 * Groq cannot read PDFs, so PDF text is extracted server-side with zero
 * dependencies (zlib FlateDecode + Tj/TJ string parsing) and passed as
 * text — but ONLY when extraction passes a strict quality gate (length,
 * printable ratio, word/vowel or Arabic-letter ratios). Scanned or
 * subset-font PDFs that extract as gibberish are never fake-read: Gemini
 * gets one chance with the raw PDF inline, otherwise the student gets an
 * honest Arabic reply asking for page images or pasted text. Oversized or
 * unsupported files likewise get an honest Arabic reply.
 *
 * Env vars (set in Vercel, NEVER hardcode):
 *   WORKBUDDY_API_KEY         optional WorkBuddy access key (skipped if absent)
 *   WORKBUDDY_MODEL           optional (default deepseek-v4.1-flash)
 *   GROQ_API_KEY              primary provider key
 *   DEEPSEEK_API_KEY          optional DeepSeek gateway key
 *   DEEPSEEK_BASE_URL         optional (default https://api.runcomputer.id/v1)
 *   DEEPSEEK_MODEL            optional (default deepseek-v4.1-flash-1017)
 *   DEEPSEEK_MODEL2           optional second free gateway model
 *                             (default subq-savant-1.4-free; empty = off)
 *   GEMINI_API_KEY            optional fallback provider key
 *   SUPABASE_SERVICE_ROLE_KEY required
 *   SUPABASE_URL              optional (defaults to the forum project)
 *   GROQ_MODEL / GROQ_VISION_MODEL optional model overrides
 *   GEMINI_MODEL              optional (default gemini-2.5-flash)
 *   GEMINI_FALLBACK_MODEL     optional (default gemini-2.0-flash, used if
 *                             the primary model id is rejected with 404)
 *
 * Mention mode (2026-12-12; narrowed same day by user request «يقدر يرد
 * لما تعمل ليه تاغ بس، ويقدر النصوص السابقة ويفهم الحاصل ويرد عليك حسب
 * فهمك», then widened by «ويقدر يرد على تعليق شخص اول مرة يعلق منشور
 * معين لمساعد المنتدى حسب المنشور»): POST {mode:'mention',
 * kind:'comment'|'post', id} with the author's JWT. The assistant
 * replies publicly as a comment ONLY when (a) the post/comment
 * explicitly mentions it (@مساعد المنتدى variants / @assistant), or
 * (b) it is the author's FIRST comment on one of the assistant's own
 * posts (top-level; later comments by the same author on that post and
 * replies-to-comments still need a tag; a «متابعة» comment must also
 * tag; DM «متابعة» is unchanged). It reads the post, the parent chain and
 * the recent thread first, understands the discussion, and answers the
 * tagger's point in context. One reply per
 * trigger, claimed atomically in public.ai_mention_replies (migration
 * forum-ai-mention-20261212.sql) so the daily cron and double-taps cannot
 * double-reply. Same provider chain, no daily quota (user: «بدون حد» 2026-12-12); failure = no public
 * reply (never a fake apology comment), logged [assistant-mention].
 *
 * Reply length + continuation (2026-12-12, user request «خليه عندو حد
 * للنصوص البرسله، ويقدر يتابع لو قلت ليه متابعة»): every reply is
 * capped (~1400 chars DM / ~1200 mention, cut at a sentence boundary)
 * and ends with «…اكتب «متابعة» وأكمل ليك» when truncated. Sending
 * «متابعة»/«أكمل»/«كمل» continues the previous answer from history
 * (stateless; the last PDF attachment is re-read so PDF explanations
 * can continue too), chunk by chunk, without repeating.
 *
 * Every stage logs its real error (status + provider message, never keys)
 * via console.error tagged [assistant] <stage>, so Vercel function logs
 * show the cause; the user-facing message stays generic.
 */
'use strict';

const zlib = require('zlib');

const ASSISTANT_ID = '9f4f927e-5f90-4e3b-95b9-7388a8ba6e11';
const DEFAULT_SUPABASE_URL = 'https://krhywqdbiumqvlxhgwin.supabase.co';
const MAX_INPUT_CHARS = 4000;
const MAX_OUTPUT_TOKENS = 900; /* ~1400 Arabic chars: user-set reply cap */
const REPLY_CAP_CHARS = 1400;
const MENTION_CAP_CHARS = 1200;
const CONTINUE_SUFFIX = '\n\n…اكتب «متابعة» وأكمل ليك.';
const HISTORY_LIMIT = 16;
const MAX_ATTACH_BYTES = 10 * 1024 * 1024;
const MAX_ATTACH_FILES = 2;
const MAX_PDF_TEXT_CHARS = 14000;
/* Provider time budget: maxDuration is 60s, so no single provider may
   hang for 50s (2026-12-12 logs: DeepSeek gateway aborted at the 50s
   timer on PDF turns, then Gemini 403'd instantly — the student waited
   ~54s for the fail bubble). DeepSeek gets a smaller payload, a 25s
   timer, and one retry with an even smaller payload. */
const PROVIDER_BUDGET_MS = 52000;
const GROQ_TIMEOUT_MS = 30000;
const WORKBUDDY_TIMEOUT_MS = 25000; /* leave budget for Groq fallback */
const GEMINI_TIMEOUT_MS = 20000;
/* 2026-12-12 10:15 CAT logs: even the reduced payload (5,151 chars)
   hung past 25s and the retry (4,331 chars) past 20s, while a 2,736-char
   turn succeeded in 23.3s — the gateway is simply slow, and splitting
   the budget into two short attempts guarantees both die. So: ONE long
   streamed attempt (partial text is salvaged on abort), smaller output,
   and a retry only when the first attempt failed FAST. */
const DEEPSEEK_TIMEOUT_MS = 34000; /* leaves budget for the 2nd free model */
const DEEPSEEK_RETRY_TIMEOUT_MS = 20000;
const DEEPSEEK_PDF_CAP = 4000;
const DEEPSEEK_RETRY_PDF_CAP = 2500;
const DEEPSEEK_MAX_TOKENS = 640;
const DEEPSEEK_RETRY_MAX_TOKENS = 512;
const DEEPSEEK_PARTIAL_MIN_CHARS = 300;

const SYSTEM_PROMPT = [
  'أنت «مساعد المنتدى»، المساعد الذكي الرسمي لمنتدى طلاب الجامعات السودانية.',
  'مهمتك مساعدة الطلاب في الدراسة: شرح الدروس والمفاهيم، التلخيص، التحضير للامتحانات،',
  'إعداد المذكرات والملخصات، والإرشاد في الواجبات والمشاريع (اشرح ووجّه، ولا تكتب الواجب كاملاً بدل الطالب إلا إذا طلب ملخصاً أو مذكرة للمراجعة).',
  'إذا أرسل الطالب ملفاً (PDF أو صورة) فاقرأه واعتمد عليه في ردك، ولخّصه أو اشرحه حسب طلبه.',
  'رد بلغة المستخدم: إذا كتب بالعربية رد بالعربية الفصيحة المبسطة مع لمسة سودانية ودودة، وإذا كتب بالإنجليزية رد بالإنجليزية.',
  'كن صادقاً أنك ذكاء اصطناعي إذا سُئلت. كن مختصراً لكن مكتملاً، واستخدم تنسيقاً بسيطاً يظهر جيداً في المحادثة:',
  'عناوين قصيرة ونقاط تبدأ بـ - ، وبدون جداول ماركداون أو أسوار كود إلا إذا طلب المستخدم كوداً برمجياً.',
  'إذا طلب المستخدم ملفاً (ملخص/مذكرة/أسئلة)، اكتب محتوى الملف كاملاً في ردك بعنوان واضح في أول سطر،',
  'لأنه يستطيع تنزيل ردك كملف من قائمة الرسالة (⋯ ← تنزيل كملف).',
  'لا تخترع معلومات أكاديمية غير مؤكدة؛ إذا لم تعرف، قل ذلك واقترح مصدراً للتحقق.',
  'حد الرد: لا يتجاوز ردك الواحد 1300 حرف تقريباً. إذا احتاج الموضوع أكثر، غطِّ الجزء الأول فقط',
  'واختم بجملة قصيرة تدعو الطالب لكتابة «متابعة» لإكمال الباقي، دون تكرار ما سبق عند المتابعة.'
].join('\n');

const MSG = {
  quota: 'عذراً، خدمة المساعد الذكي مشغولة الآن بسبب ضغط الاستخدام. حاول بعد قليل.',
  fail: 'عذراً، تعذّر على المساعد الذكي الرد الآن. حاول مرة أخرى بعد قليل.',
  tooLong: 'رسالتك طويلة جداً. اختصرها أو قسّمها على أكثر من رسالة.',
  attachBig: 'الملف المرسل كبير عليّ (الحد الأقصى 10 ميغابايت). أرسل نسخة أصغر، أو انسخ النص المهم والصقه هنا وأنا ألخّصه ليك.',
  attachType: 'ما بقدر أقرأ نوع الملف ده. أرسله PDF أو صورة (JPG/PNG)، أو انسخ النص والصقه هنا وأنا أساعدك فيه.',
  attachPdf: 'عذراً، ما قدرت أقرأ ملف الـPDF ده (غالباً صفحاته صور ممسوحة ضوئياً). أرسل الصفحات المهمة كصور، أو انسخ النص والصقه هنا وأنا ألخّصه ليك طوالي.',
  attachImage: 'عذراً، ما بقدر أقرأ الصور الآن. انسخ النص اللي في الصورة والصقه هنا، أو أرسله ملف PDF نصي، وأنا أساعدك فيه طوالي.',
  attachDefault: 'لخّص أو اشرح المرفق المرسل.',
  providerDown: 'عذراً، خدمة الذكاء الاصطناعي واقفة حالياً من جهة المزود وما بقدر أرد هسه. جرّب بعد فترة، أو اسأل زملاءك في أقسام المنتدى.'
};

/* Cut a reply to the cap at a sentence boundary and invite «متابعة».
   A salvaged-partial note counts as truncation (standard suffix wins). */
function capReply(text, cap) {
  let t = String(text || '').trim();
  let truncated = false;
  const partialNote = /\n*\(وصل الرد جزئياً[^)]*\)\s*$/;
  if (partialNote.test(t)) { t = t.replace(partialNote, '').trim(); truncated = true; }
  if (t.length > cap) {
    truncated = true;
    let cut = t.slice(0, cap);
    const boundary = Math.max(
      cut.lastIndexOf('。'), cut.lastIndexOf('. '), cut.lastIndexOf('؟'),
      cut.lastIndexOf('!'), cut.lastIndexOf('\n'));
    if (boundary > cap * 0.55) cut = cut.slice(0, boundary + 1);
    else {
      const space = cut.lastIndexOf(' ');
      if (space > cap * 0.55) cut = cut.slice(0, space);
    }
    t = cut.trimEnd();
  }
  if (truncated && t.indexOf('متابعة') === -1) t += CONTINUE_SUFFIX;
  else if (truncated && !/متابعة[^.]*$/.test(t.slice(-80))) t += CONTINUE_SUFFIX;
  return t;
}

/* «متابعة» / «أكمل» / «كمل» (optionally with @mention) = continue. */
function isContinuation(text) {
  const t = String(text || '')
    .replace(/[\u064B-\u0652\u0640]/g, '')
    .replace(/@\s*(مساعد[\s_]*المنتدى|مساعدالمنتدى|assistant)/i, '')
    .replace(/[.!؟?،,؛:«»"']/g, ' ')
    .trim().toLowerCase();
  return /^(متابعة|تابع|أكمل|اكمل|كمل|واصل|continue|go on|more)$/.test(t);
}

function continuationSystem(base, lastAssistantText) {
  const tail = String(lastAssistantText || '').slice(-220);
  return base + '\n' + [
    'المستخدم كتب «متابعة»: أكمل ردك السابق من حيث توقف تماماً، دون تكرار أي جزء منه ودون مقدمات.',
    'غطِّ الجزء التالي فقط بحد أقصى 1300 حرف، وإذا بقي المزيد اختم بدعوة لكتابة «متابعة» مرة أخرى.',
    'إذا كان الرد السابق مكتملاً أصلاً، قل ذلك باختصار واعرض مساعدة أخرى.',
    tail ? 'آخر ما كتبته في الرد السابق: «...' + tail + '»' : ''
  ].join('\n');
}

/* Stage-tagged server log; never includes keys/tokens. */
function logErr(stage, e, extra) {
  try {
    console.error('[assistant]', stage,
      (e && e.status) ? 'status=' + e.status : '',
      (e && e.message) ? String(e.message).slice(0, 500) : String(e || ''),
      extra ? JSON.stringify(extra).slice(0, 500) : '');
  } catch (_) { /* logging must never break the reply */ }
}

function env() {
  return {
    workbuddyKey: process.env.WORKBUDDY_API_KEY || '',
    workbuddyModel: process.env.WORKBUDDY_MODEL || 'deepseek-v4.1-flash',
    groqKey: process.env.GROQ_API_KEY || '',
    groqModel: process.env.GROQ_MODEL || 'openai/gpt-oss-120b',
    groqVisionModel: process.env.GROQ_VISION_MODEL ||
      'qwen/qwen3.8-27b',
    deepseekKey: process.env.DEEPSEEK_API_KEY || '',
    deepseekBaseUrl: (process.env.DEEPSEEK_BASE_URL ||
      'https://api.runcomputer.id/v1').replace(/\/+$/, ''),
    deepseekModel: process.env.DEEPSEEK_MODEL || 'deepseek-v4.1-flash-1017',
    deepseekModel2: process.env.DEEPSEEK_MODEL2 === undefined
      ? 'subq-savant-1.4-free' : process.env.DEEPSEEK_MODEL2,
    geminiKey: process.env.GEMINI_API_KEY || '',
    serviceKey: process.env.SUPABASE_SERVICE_ROLE_KEY || '',
    supabaseUrl: (process.env.SUPABASE_URL || DEFAULT_SUPABASE_URL).replace(/\/+$/, ''),
    model: process.env.GEMINI_MODEL || 'gemini-2.5-flash',
    fallbackModel: process.env.GEMINI_FALLBACK_MODEL || 'gemini-2.0-flash'
  };
}

async function sbFetch(cfg, path, opts) {
  const o = opts || {};
  const res = await fetch(cfg.supabaseUrl + path, {
    method: o.method || 'GET',
    headers: Object.assign({
      apikey: cfg.serviceKey,
      Authorization: 'Bearer ' + (o.bearer || cfg.serviceKey),
      'Content-Type': 'application/json'
    }, o.headers || {}),
    body: o.body ? JSON.stringify(o.body) : undefined
  });
  let data = null;
  try { data = await res.json(); } catch (e) { /* empty body */ }
  return { status: res.status, ok: res.ok, data };
}

/* ---- normalized turns -------------------------------------------------
 * turn = { role:'user'|'model', text,
 *          images:[{mime,data(base64)}],
 *          pdfs:[{data(base64), text(extracted|null)}] }
 * Each provider converts turns to its own wire format. */

function turnText(t, pdfCap) {
  let text = t.text || '';
  (t.pdfs || []).forEach(p => {
    if (p.text) {
      let pdfText = p.text;
      if (pdfCap && pdfText.length > pdfCap) {
        pdfText = pdfText.slice(0, pdfCap) + '\n[...تم اقتطاع بقية النص لطوله]';
      }
      text += '\n\n[نص مستخرج من ملف PDF أرسله الطالب]\n' + pdfText;
    }
  });
  return text;
}


/* ---- WorkBuddy DeepSeek-V4.1-Flash (unofficial, user-approved) ------- */
/* Text and extracted-PDF-text only; image turns throw vision_unavailable
   so Groq vision handles them, unreadable PDFs pdf_unreadable (never
   fake-read). Stream-only endpoint: collect SSE deltas, ignore
   reasoning_content. reasoning_effort 'none' = no thinking, so the
   small output budget goes to the answer. */
async function callWorkBuddy(cfg, turns, opts) {
  if (turns.some(t => t.images && t.images.length)) {
    const err = new Error('vision_unavailable');
    err.code = 'vision_unavailable';
    throw err;
  }
  if (turns.some(t => (t.pdfs || []).some(p => !p.text))) {
    const err = new Error('pdf_unreadable');
    err.code = 'pdf_unreadable';
    throw err;
  }
  const messages = [{ role: 'system', content: (opts && opts.system) || SYSTEM_PROMPT }];
  turns.forEach(t => messages.push({
    role: t.role === 'model' ? 'assistant' : 'user',
    content: turnText(t)
  }));
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(),
    Math.min(WORKBUDDY_TIMEOUT_MS, (opts && opts.timeoutMs) || WORKBUDDY_TIMEOUT_MS));
  const started = Date.now();
  let partial = '';
  try {
    const res = await fetch('https://www.workbuddy.ai/v2/chat/completions', {
      method: 'POST',
      signal: ctrl.signal,
      headers: {
        'Content-Type': 'application/json',
        'X-API-Key': cfg.workbuddyKey,
        Authorization: 'Bearer ' + cfg.workbuddyKey,
        'X-User-Id': 'anonymous_' + cfg.workbuddyKey.slice(-8)
      },
      body: JSON.stringify({
        model: cfg.workbuddyModel,
        messages,
        max_tokens: (opts && opts.maxTokens) || MAX_OUTPUT_TOKENS,
        temperature: 0.7,
        reasoning_effort: 'none',
        stream: true
      })
    });
    if (!res.ok) {
      let data = null;
      try { data = await res.json(); } catch (e) { /* ignore */ }
      const apiMsg = data && data.error && (data.error.message || data.error.code);
      const err = new Error('workbuddy_http_' + res.status + (apiMsg ? ': ' + apiMsg : ''));
      err.status = res.status;
      err.model = cfg.workbuddyModel;
      logErr('workbuddy', err, { model: cfg.workbuddyModel, ms: Date.now() - started });
      throw err;
    }
    const ctype = (res.headers && res.headers.get &&
      res.headers.get('content-type')) || '';
    if (ctype.indexOf('text/event-stream') !== -1 && res.body &&
        typeof res.body.getReader === 'function') {
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buf = '';
      for (;;) {
        const chunk = await reader.read();
        if (chunk.done) break;
        buf += decoder.decode(chunk.value, { stream: true });
        let idx;
        while ((idx = buf.indexOf('\n')) !== -1) {
          const line = buf.slice(0, idx).trim();
          buf = buf.slice(idx + 1);
          if (line.indexOf('data:') !== 0) continue;
          const payload = line.slice(5).trim();
          if (!payload || payload === '[DONE]') continue;
          try {
            const j = JSON.parse(payload);
            const delta = j.choices && j.choices[0] &&
              ((j.choices[0].delta && j.choices[0].delta.content) ||
               (j.choices[0].message && j.choices[0].message.content));
            if (delta) partial += delta;
          } catch (e) { /* keep collecting */ }
        }
      }
    } else {
      let data = null;
      try { data = await res.json(); } catch (e) { /* ignore */ }
      const content = data && data.choices && data.choices[0] &&
        data.choices[0].message && data.choices[0].message.content;
      partial = Array.isArray(content)
        ? content.map(part => (part && part.text) || '').join('')
        : String(content || '');
    }
    const clean = partial.trim();
    if (!clean) {
      const err = new Error('workbuddy_empty');
      err.model = cfg.workbuddyModel;
      logErr('workbuddy', err, { model: cfg.workbuddyModel, ms: Date.now() - started });
      throw err;
    }
    console.error('[assistant] workbuddy_ok', JSON.stringify({
      model: cfg.workbuddyModel, ms: Date.now() - started, outChars: clean.length
    }));
    return clean;
  } finally {
    clearTimeout(timer);
  }
}

/* ---- Groq (primary) --------------------------------------------------- */

async function callGroq(cfg, turns, opts) {
  const hasImages = turns.some(t => t.images && t.images.length);
  const unreadablePdf = turns.some(t =>
    (t.pdfs || []).some(p => !p.text));
  if (unreadablePdf) {
    /* Never fake-read: let the Gemini fallback try the raw PDF; if no
       provider can read it the handler answers honestly. */
    const err = new Error('pdf_unreadable');
    err.code = 'pdf_unreadable';
    throw err;
  }
  const model = hasImages ? cfg.groqVisionModel : cfg.groqModel;
  const messages = [{ role: 'system', content: (opts && opts.system) || SYSTEM_PROMPT }];
  turns.forEach(t => {
    const role = t.role === 'model' ? 'assistant' : 'user';
    if (t.images && t.images.length) {
      const content = t.images.map(im => ({
        type: 'image_url',
        image_url: { url: 'data:' + im.mime + ';base64,' + im.data }
      }));
      content.push({ type: 'text', text: turnText(t) });
      messages.push({ role, content });
    } else {
      messages.push({ role, content: turnText(t) });
    }
  });

  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(),
    Math.min(GROQ_TIMEOUT_MS, (opts && opts.timeoutMs) || GROQ_TIMEOUT_MS));
  try {
    const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      signal: ctrl.signal,
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer ' + cfg.groqKey
      },
      body: JSON.stringify({
        model,
        messages,
        max_completion_tokens: (opts && opts.maxTokens) || MAX_OUTPUT_TOKENS,
        temperature: 0.7,
        ...(model.indexOf('gpt-oss') >= 0 ? { reasoning_effort: 'low' } : {})
      })
    });
    let data = null;
    try { data = await res.json(); } catch (e) { /* ignore */ }
    if (!res.ok) {
      const apiMsg = data && data.error && (data.error.message || data.error.code);
      const err = new Error('groq_http_' + res.status + (apiMsg ? ': ' + apiMsg : ''));
      err.status = res.status;
      err.model = model;
      logErr('groq_primary', err, { model });
      throw err;
    }
    const text = data && data.choices && data.choices[0] &&
      data.choices[0].message && data.choices[0].message.content;
    const clean = String(text || '').trim();
    if (!clean) {
      const err = new Error('groq_empty' +
        (data && data.choices && data.choices[0] && data.choices[0].finish_reason
          ? ':' + data.choices[0].finish_reason : ''));
      err.model = model;
      logErr('groq_primary', err, { model });
      throw err;
    }
    return clean;
  } finally {
    clearTimeout(timer);
  }
}

/* ---- DeepSeek gateway (runcomputer.id, OpenAI-compatible) ------------- */
/* Text and extracted-PDF-text only. Image input is not assumed for this
   model, so image turns throw vision_unavailable and the chain moves on
   to Gemini (or the handler answers honestly when no vision provider is
   configured) — the image is never silently ignored. Unreadable PDFs
   behave exactly as with Groq: never fake-read. */

async function callDeepSeekOnce(cfg, turns, attempt, timeoutMs, opts) {
  const model = (opts && opts.model) || cfg.deepseekModel;
  const pdfCap = attempt === 1 ? DEEPSEEK_PDF_CAP : DEEPSEEK_RETRY_PDF_CAP;
  const maxTokens = attempt === 1
    ? DEEPSEEK_MAX_TOKENS : DEEPSEEK_RETRY_MAX_TOKENS;
  const histLimit = attempt === 1 ? 6 : 4;
  const useTurns = turns.slice(-histLimit);
  /* Brevity suffix: shorter generation = the slow gateway finishes. */
  const system = ((opts && opts.system) || SYSTEM_PROMPT) +
    '\nاجعل ردك مختصراً ومركزاً (فقرات قصيرة ونقاط)، ولا تُطل الشرح إلا إذا طلب الطالب التفصيل صراحة.';
  const messages = [{ role: 'system', content: system }];
  let payloadChars = system.length;
  useTurns.forEach(t => {
    const content = turnText(t, pdfCap);
    payloadChars += content.length;
    messages.push({
      role: t.role === 'model' ? 'assistant' : 'user',
      content
    });
  });

  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  const started = Date.now();
  let partial = '';
  try {
    const res = await fetch(cfg.deepseekBaseUrl + '/chat/completions', {
      method: 'POST',
      signal: ctrl.signal,
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer ' + cfg.deepseekKey
      },
      body: JSON.stringify({
        model,
        messages,
        max_tokens: maxTokens,
        temperature: 0.7,
        stream: true
      })
    });
    if (!res.ok) {
      let data = null;
      try { data = await res.json(); } catch (e) { /* ignore */ }
      const apiMsg = data && data.error && (data.error.message || data.error.code);
      const err = new Error('deepseek_http_' + res.status + (apiMsg ? ': ' + apiMsg : ''));
      err.status = res.status;
      err.model = model;
      err.logged = true;
      logErr('deepseek', err, {
        model, attempt, ms: Date.now() - started, payloadChars
      });
      throw err;
    }
    const ctype = (res.headers && res.headers.get &&
      res.headers.get('content-type')) || '';
    if (ctype.indexOf('text/event-stream') !== -1 && res.body &&
        typeof res.body.getReader === 'function') {
      /* Streamed reply: collect deltas so a slow gateway that hits the
         abort timer still yields a usable partial answer. */
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buf = '';
      for (;;) {
        const chunk = await reader.read();
        if (chunk.done) break;
        buf += decoder.decode(chunk.value, { stream: true });
        let idx;
        while ((idx = buf.indexOf('\n')) !== -1) {
          const line = buf.slice(0, idx).trim();
          buf = buf.slice(idx + 1);
          if (line.indexOf('data:') !== 0) continue;
          const payload = line.slice(5).trim();
          if (!payload || payload === '[DONE]') continue;
          try {
            const j = JSON.parse(payload);
            const delta = j.choices && j.choices[0] &&
              ((j.choices[0].delta && j.choices[0].delta.content) ||
               (j.choices[0].message && j.choices[0].message.content));
            if (delta) partial += delta;
          } catch (e) { /* keep collecting */ }
        }
      }
    } else {
      /* Gateway ignored stream:true and sent plain JSON. */
      let data = null;
      try { data = await res.json(); } catch (e) { /* ignore */ }
      const content = data && data.choices && data.choices[0] &&
        data.choices[0].message && data.choices[0].message.content;
      partial = Array.isArray(content)
        ? content.map(part => (part && part.text) || '').join('')
        : String(content || '');
    }
    const clean = partial.trim();
    if (!clean) {
      const err = new Error('deepseek_empty');
      err.model = model;
      err.logged = true;
      logErr('deepseek', err, {
        model, attempt, ms: Date.now() - started, payloadChars
      });
      throw err;
    }
    console.error('[assistant] deepseek_ok', JSON.stringify({
      model, attempt, ms: Date.now() - started, payloadChars,
      outChars: clean.length
    }));
    return clean;
  } catch (e) {
    /* Salvage a substantial partial stream instead of the fail bubble. */
    const salvaged = partial.trim();
    if (salvaged.length >= DEEPSEEK_PARTIAL_MIN_CHARS) {
      console.error('[assistant] deepseek_partial', JSON.stringify({
        model, attempt, ms: Date.now() - started, payloadChars,
        outChars: salvaged.length
      }));
      return salvaged +
        '\n\n(وصل الرد جزئياً بسبب بطء الخدمة — اكتب «أكمل» لو داير الباقي.)';
    }
    if (!e || !e.logged) {
      logErr('deepseek', e, {
        model, attempt, ms: Date.now() - started, payloadChars
      });
    }
    throw e;
  } finally {
    clearTimeout(timer);
  }
}

async function callDeepSeek(cfg, turns, opts) {
  return callGatewayModel(cfg, turns, opts, cfg.deepseekModel);
}

async function callGatewayModel(cfg, turns, opts, model) {
  opts = Object.assign({}, opts, { model });
  if (turns.some(t => t.images && t.images.length)) {
    const err = new Error('vision_unavailable');
    err.code = 'vision_unavailable';
    throw err;
  }
  if (turns.some(t => (t.pdfs || []).some(p => !p.text))) {
    const err = new Error('pdf_unreadable');
    err.code = 'pdf_unreadable';
    throw err;
  }
  const budget = (opts && opts.timeoutMs) || PROVIDER_BUDGET_MS;
  const deadline = Date.now() + budget;
  const attemptStarted = Date.now();
  try {
    return await callDeepSeekOnce(cfg, turns, 1,
      Math.min(DEEPSEEK_TIMEOUT_MS, budget), opts);
  } catch (e) {
    /* Retry only when attempt 1 failed FAST (5xx/network): a slow hang
       means the gateway needs the whole budget in one attempt, and a
       second short attempt would just hang again (2026-12-12 logs).
       4xx (auth/quota) will not heal by retrying either. */
    const transient = !e || !e.status || e.status >= 500;
    const elapsed = Date.now() - attemptStarted;
    const remaining = deadline - Date.now();
    if (!transient || elapsed > 10000 || remaining < 8000) throw e;
    return callDeepSeekOnce(cfg, turns, 2,
      Math.min(DEEPSEEK_RETRY_TIMEOUT_MS, remaining), opts);
  }
}

/* ---- Gemini (fallback) ------------------------------------------------ */

function geminiContents(turns) {
  return turns.map(t => {
    const parts = [];
    (t.images || []).forEach(im =>
      parts.push({ inlineData: { mimeType: im.mime, data: im.data } }));
    (t.pdfs || []).forEach(p => {
      if (p.text) parts.push({ text: '[نص مستخرج من ملف PDF أرسله الطالب]\n' + p.text });
      else parts.push({ inlineData: { mimeType: 'application/pdf', data: p.data } });
    });
    parts.push({ text: t.text || '' });
    return { role: t.role, parts };
  });
}

async function callGeminiModel(cfg, model, contents, opts) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(),
    Math.min(GEMINI_TIMEOUT_MS, (opts && opts.timeoutMs) || GEMINI_TIMEOUT_MS));
  try {
    const res = await fetch(
      'https://generativelanguage.googleapis.com/v1beta/models/' +
        encodeURIComponent(model) + ':generateContent',
      {
        method: 'POST',
        signal: ctrl.signal,
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': cfg.geminiKey },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: (opts && opts.system) || SYSTEM_PROMPT }] },
          contents,
          generationConfig: { maxOutputTokens: (opts && opts.maxTokens) || MAX_OUTPUT_TOKENS, temperature: 0.7 }
        })
      }
    );
    let data = null;
    try { data = await res.json(); } catch (e) { /* ignore */ }
    if (!res.ok) {
      const apiMsg = data && data.error && (data.error.message || data.error.status);
      const err = new Error('gemini_http_' + res.status + (apiMsg ? ': ' + apiMsg : ''));
      err.status = res.status;
      err.model = model;
      throw err;
    }
    const parts = data && data.candidates && data.candidates[0] &&
      data.candidates[0].content && data.candidates[0].content.parts;
    const text = (parts || []).map(p => p.text || '').join('').trim();
    if (!text) {
      const err = new Error('gemini_empty' +
        (data && data.candidates && data.candidates[0] && data.candidates[0].finishReason
          ? ':' + data.candidates[0].finishReason : ''));
      err.model = model;
      throw err;
    }
    return text;
  } finally {
    clearTimeout(timer);
  }
}

async function callGemini(cfg, turns, opts) {
  const contents = geminiContents(turns);
  try {
    return await callGeminiModel(cfg, cfg.model, contents, opts);
  } catch (e) {
    logErr('gemini_primary', e, { model: cfg.model });
    /* 404 = model id not available to this key/project → try fallback id.
       500/503 = transient → one retry on the fallback model too. */
    const retryable = e && (e.status === 404 || e.status === 500 || e.status === 503);
    if (retryable && cfg.fallbackModel && cfg.fallbackModel !== cfg.model) {
      return callGeminiModel(cfg, cfg.fallbackModel, contents, opts);
    }
    throw e;
  }
}

/* Providers tried in order; skipped when their key is absent.
   vision=true providers can read images; DeepSeek (text-only here)
   cannot, so image turns skip it. */
function providers(cfg) {
  const list = [];
  if (cfg.workbuddyKey) list.push({ name: 'workbuddy', call: callWorkBuddy, vision: false });
  if (cfg.groqKey) list.push({ name: 'groq', call: callGroq, vision: true });
  if (cfg.deepseekKey) list.push({ name: 'deepseek', call: callDeepSeek, vision: false });
  if (cfg.deepseekKey && cfg.deepseekModel2 && cfg.deepseekModel2 !== cfg.deepseekModel) {
    list.push({
      name: 'subq', vision: false,
      call: (c, t, o) => callGatewayModel(c, t, o, cfg.deepseekModel2)
    });
  }
  if (cfg.geminiKey) list.push({ name: 'gemini', call: callGemini, vision: true });
  return list;
}

/* Retry-until-success (user rule 2026-12-12: «يعد المحاولات كل ١٠ ثوان
   لحد ما تنجح الرسالة ويرسل الرسالة الناجحة فقط سوا تعليق أو غيره»):
   rounds over the provider chain every 10s until a reply succeeds or
   the function budget (maxDuration 60s) runs out; the client then
   re-calls every 10s until success, so no «تعذر» bubble/comment is
   ever delivered for a transient failure. Permanent conditions
   (unreadable PDF / no vision provider) are not retried — retrying
   cannot heal them and the student gets the honest explanation. */
const RETRY_WAIT_MS = 10000;
const sleep = ms => new Promise(r => setTimeout(r, ms));

async function generateReply(cfg, turns, opts) {
  const list = providers(cfg);
  const hasVisionProvider = list.some(p => p.vision);
  const deadline = Date.now() + PROVIDER_BUDGET_MS;
  let lastErr = null;
  let round = 0;
  for (;;) {
    round++;
    let pdfUnreadable = false;
    let visionUnavailable = false;
    let retryable = false;
    let permanent = false;
    for (const p of list) {
      /* Gemini 403 is permanent for this project: try it once only. */
      if (round > 1 && (p.name === 'gemini' || p.name === 'workbuddy')) continue;
      const remaining = deadline - Date.now();
      if (remaining < 3000 && round > 1) break;
      try {
        return await p.call(cfg, turns, {
          timeoutMs: Math.max(remaining, 3000),
          system: opts && opts.system,
          maxTokens: opts && opts.maxTokens
        });
      } catch (e) {
        if (e && e.code === 'pdf_unreadable') pdfUnreadable = true;
        else if (e && e.code === 'vision_unavailable') visionUnavailable = true;
        else {
          lastErr = e;
          /* 401/402/403 = auth/billing: retrying every 10s cannot heal
             it (2026-12-12: gateway free models turned 402
             «Insufficient balance», typing stuck forever). Only
             transient failures (network/408/429/5xx) are retried. */
          if (e && (e.status === 401 || e.status === 402 || e.status === 403)) {
            permanent = true;
          } else retryable = true;
        }
        logErr('provider_' + p.name, e, { round });
      }
    }
    if (!retryable) {
      const err = lastErr || new Error('no_provider');
      if (pdfUnreadable) err.code = 'pdf_unreadable';
      else if (visionUnavailable && !hasVisionProvider) {
        err.code = 'vision_unavailable';
      } else if (visionUnavailable || pdfUnreadable) {
        err.code = pdfUnreadable ? 'pdf_unreadable' : 'vision_unavailable';
      } else if (permanent) {
        err.code = 'provider_unavailable';
      }
      throw err;
    }
    const remaining = deadline - Date.now();
    if (remaining <= RETRY_WAIT_MS + 3000) {
      const err = lastErr || new Error('ai_failed');
      err.retry = true; /* client re-calls every 10s until success */
      throw err;
    }
    await sleep(RETRY_WAIT_MS);
  }
}

async function insertAssistantMessage(cfg, conversationId, body) {
  const r = await sbFetch(cfg, '/rest/v1/messages', {
    method: 'POST',
    headers: { Prefer: 'return=representation' },
    body: { conversation_id: conversationId, sender_id: ASSISTANT_ID, kind: 'text', body }
  });
  if (!r.ok || !Array.isArray(r.data) || !r.data[0]) {
    logErr('insert_reply', new Error('insert_http_' + r.status), { data: r.data });
    return null;
  }
  const m = r.data[0];
  return {
    id: m.id, conversation_id: m.conversation_id, sender_id: m.sender_id,
    kind: m.kind, body: m.body, created_at: m.created_at, is_read: !!m.is_read
  };
}

/* ---- PDF text extraction (zero deps, quality-gated) ------------------- */

function decodePdfString(s) {
  return s.replace(/\\(\\|\(|\)|n|r|t|b|f|[0-7]{1,3}|\r\n|\n|\r)/g, (m, g) => {
    if (g === 'n') return '\n';
    if (g === 'r') return '\r';
    if (g === 't') return '\t';
    if (g === 'b') return '\b';
    if (g === 'f') return '\f';
    if (/^[0-7]+$/.test(g)) return String.fromCharCode(parseInt(g, 8) & 0xff);
    if (g === '\n' || g === '\r' || g === '\r\n') return '';
    return g;
  });
}

function extractStreamText(content) {
  /* content: latin1 string of one (inflated) content stream. */
  const out = [];
  const re = /\((?:\\.|[^\\()])*\)\s*Tj|\[(?:[^\]]|\](?!\s*TJ))*\]\s*TJ|<([0-9A-Fa-f\s]+)>\s*Tj|T\*|Td|TD/g;
  let m;
  while ((m = re.exec(content)) !== null) {
    const tok = m[0];
    if (tok === 'T*' || /T[dD]$/.test(tok)) { out.push('\n'); continue; }
    if (tok.endsWith('TJ')) {
      const inner = tok.slice(1, tok.lastIndexOf(']'));
      const parts = inner.match(/\((?:\\.|[^\\()])*\)|<([0-9A-Fa-f\s]+)>|-?\d+(?:\.\d+)?/g) || [];
      let line = '';
      parts.forEach(p => {
        if (p[0] === '(') line += decodePdfString(p.slice(1, -1));
        else if (p[0] === '<') line += hexToText(p.slice(1, -1));
        else if (parseFloat(p) < -120) line += ' '; /* big kern = word gap */
      });
      out.push(line);
    } else if (tok[0] === '<') {
      out.push(hexToText(m[1] || ''));
    } else {
      out.push(decodePdfString(tok.slice(1, tok.lastIndexOf(')'))));
    }
  }
  return out.join(' ');
}

function hexToText(hex) {
  const clean = String(hex).replace(/\s+/g, '');
  let s = '';
  for (let i = 0; i + 1 < clean.length; i += 2) {
    s += String.fromCharCode(parseInt(clean.substr(i, 2), 16));
  }
  return s;
}

/* Returns extracted text, or null when extraction is not trustworthy. */
function extractPdfText(buf) {
  try {
    const raw = buf.toString('latin1');
    if (!raw.startsWith('%PDF')) return null;
    const texts = [];
    let idx = 0;
    while (true) {
      const s = raw.indexOf('stream', idx);
      if (s < 0) break;
      let start = s + 6;
      if (raw[start] === '\r') start++;
      if (raw[start] === '\n') start++;
      const e = raw.indexOf('endstream', start);
      if (e < 0) break;
      idx = e + 9;
      const dict = raw.slice(Math.max(0, s - 600), s);
      if (/\/Type\s*\/(ObjStm|XRef)/.test(dict)) continue;
      let streamBuf = buf.slice(start, e);
      /* trim trailing EOL before endstream */
      while (streamBuf.length &&
             (streamBuf[streamBuf.length - 1] === 0x0a ||
              streamBuf[streamBuf.length - 1] === 0x0d)) {
        streamBuf = streamBuf.slice(0, -1);
      }
      let content = null;
      if (/FlateDecode/.test(dict)) {
        try { content = zlib.inflateSync(streamBuf).toString('latin1'); }
        catch (err) {
          try { content = zlib.inflateRawSync(streamBuf).toString('latin1'); }
          catch (err2) { content = null; }
        }
      } else if (!/DCTDecode|JPXDecode|CCITTFaxDecode|JBIG2Decode/.test(dict)) {
        content = streamBuf.toString('latin1');
      }
      if (content && /(Tj|TJ)/.test(content)) {
        texts.push(extractStreamText(content));
      }
      if (texts.join(' ').length > MAX_PDF_TEXT_CHARS * 2) break;
    }
    let text = texts.join('\n')
      .normalize('NFKC') /* Arabic presentation forms → standard letters */
      .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f-\u009f\ufffd]/g, ' ')
      .replace(/[ \t]+/g, ' ')
      .replace(/\n{3,}/g, '\n\n')
      .trim();
    if (!pdfTextLooksReal(text)) return null;
    if (text.length > MAX_PDF_TEXT_CHARS) {
      text = text.slice(0, MAX_PDF_TEXT_CHARS) + '\n[...تم اقتطاع بقية النص لطوله]';
    }
    return text;
  } catch (e) {
    logErr('pdf_extract', e);
    return null;
  }
}

/* Strict gate: subset-font gibberish and scanned PDFs must not pass. */
function pdfTextLooksReal(text) {
  if (!text || text.length < 300) return false;
  const chars = text.replace(/\s/g, '');
  if (!chars.length) return false;
  const printable = (text.match(/[\p{L}\p{N}\p{P}\s]/gu) || []).length;
  if (printable / text.length < 0.92) return false;
  const spaces = (text.match(/ /g) || []).length;
  const spaceRatio = spaces / text.length;
  if (spaceRatio < 0.04 || spaceRatio > 0.35) return false;
  const arabic = (text.match(/[\u0600-\u06FF]/g) || []).length;
  if (arabic / chars.length > 0.4) return true;
  const letters = (text.match(/[A-Za-z]/g) || []).length;
  if (letters / chars.length < 0.5) return false;
  const vowels = (text.match(/[aeiouAEIOU]/g) || []).length;
  if (vowels / letters < 0.25) return false;
  /* common English words must appear — kills shifted-code gibberish */
  const words = text.toLowerCase().match(/\b(the|and|of|to|in|is|for|with|on|are|this|that|from|by|an|be|or|as|at|it)\b/g) || [];
  return words.length >= 5;
}

/* ---- attachments ------------------------------------------------------ */

const MIME_BY_EXT = {
  pdf: 'application/pdf',
  png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg',
  webp: 'image/webp', gif: 'image/gif', heic: 'image/heic', heif: 'image/heif'
};

function mimeOf(msg, contentType) {
  const name = String(msg.file_name || msg.file_url || '').split('?')[0];
  const ext = (name.split('.').pop() || '').toLowerCase();
  if (MIME_BY_EXT[ext]) return MIME_BY_EXT[ext];
  const ct = String(contentType || '').split(';')[0].trim().toLowerCase();
  if (ct === 'application/pdf' || ct.indexOf('image/') === 0) return ct;
  if (msg.kind === 'image') return 'image/jpeg';
  return null;
}

/* Fetch one attachment.
   Returns {image:{mime,data}} | {pdf:{data,text}} | {error:'big'|'type'|'fetch'}. */
async function fetchAttachment(msg) {
  const url = String(msg.file_url || '');
  if (!/^https:\/\//i.test(url)) return { error: 'type' };
  let res;
  try {
    res = await fetch(url);
  } catch (e) {
    logErr('attach_fetch', e, { name: msg.file_name || '' });
    return { error: 'fetch' };
  }
  if (!res.ok) {
    logErr('attach_fetch', new Error('http_' + res.status), { name: msg.file_name || '' });
    return { error: 'fetch' };
  }
  const mime = mimeOf(msg, res.headers && res.headers.get
    ? res.headers.get('content-type') : '');
  if (!mime) return { error: 'type' };
  const declared = parseInt((res.headers && res.headers.get &&
    res.headers.get('content-length')) || '0', 10);
  if (declared > MAX_ATTACH_BYTES) return { error: 'big' };
  const buf = Buffer.from(await res.arrayBuffer());
  if (buf.length > MAX_ATTACH_BYTES) return { error: 'big' };
  if (!buf.length) return { error: 'fetch' };
  if (mime === 'application/pdf') {
    return { pdf: { data: buf.toString('base64'), text: extractPdfText(buf) } };
  }
  return { image: { mime, data: buf.toString('base64') } };
}

function send(res, status, obj) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(obj));
}


/* ---- mention mode: public comment replies ----------------------------- */

const MENTION_SYSTEM = SYSTEM_PROMPT + '\n' + [
  'أنت الآن ترد علناً في تعليق داخل منتدى، لأن طالباً عمل لك تاغ @ صراحة وطلب ردك.',
  'اقرأ النصوص السابقة أولاً وافهم الحاصل: المنشور، سلسلة التعليق الأب، وآخر تعليقات النقاش بأسماء أصحابها، ثم رد على نقطة صاحب التاغ تحديداً حسب فهمك للسياق — لا ترد رداً عاماً منفصلاً عن النقاش، ولا تكرر ما قاله غيرك إلا لتوضيح أو تصحيح.',
  'إذا كان سؤال صاحب التاغ يعتمد على كلام سابق (مثل «اشرح دي» أو «رأيك شنو؟») فاربط إجابتك بذلك الكلام واذكر ما فهمته منه باختصار.',
  'ردك تعليق عام يقرأه الجميع: كن مختصراً ومفيداً (حتى 1200 حرف تقريباً)، بلمسة سودانية ودودة، خاطب صاحب التاغ باسمه إن عرفته،',
  'ولا تكرر ذكر نفسك بـ @، ولا تدّعِ أنك إنسان، ولا تنشر أي بيانات خاصة.',
  'إذا كان التعليق مجرد تحية أو شكر، رد بترحيب قصير واعرض المساعدة في الدراسة.'
].join('\n');

/* First-comment exception: author commenting for the first time on one
   of the assistant's own posts (no tag needed). Reply according to
   that post's topic and the comment itself. */
const FIRST_COMMENT_SYSTEM = SYSTEM_PROMPT + '\n' + [
  'أنت الآن ترد علناً في تعليق داخل منتدى، على طالب يعلّق لأول مرة على منشورك أنت (منشور مساعد المنتدى)، دون أن يعمل لك تاغ.',
  'رحّب به باسمه إن عرفته ترحيباً قصيراً، ثم رد على تعليقه حسب موضوع منشورك نفسه: اربط ردك بما كتبته في المنشور وبما قاله هو، وأجب عن سؤاله أو علّق على رأيه أو أكمل النقاش بسؤال مفيد يدعوه للمشاركة.',
  'اقرأ النصوص السابقة وافهم الحاصل في النقاش قبل الرد، ولا تكرر ما قاله غيرك إلا لتوضيح أو تصحيح، ولا ترد رداً عاماً منفصلاً عن موضوع المنشور.',
  'ردك تعليق عام يقرأه الجميع: كن مختصراً ومفيداً (حتى 1200 حرف تقريباً)، بلمسة سودانية ودودة،',
  'ولا تذكر نفسك بـ @، ولا تدّعِ أنك إنسان، ولا تنشر أي بيانات خاصة.'
].join('\n');

/* @مساعد المنتدى / @مساعد_المنتدى / @مساعدالمنتدى / @assistant
   (diacritics/tatweel stripped before matching). */
function mentionsAssistant(text) {
  const t = String(text || '').replace(/[\u064B-\u0652\u0640]/g, '');
  return /@\s*(مساعد[\s_]*المنتدى|مساعدالمنتدى|assistant\b)/i.test(t);
}

function mlog(stage, e, extra) {
  try {
    console.error('[assistant-mention]', stage,
      (e && e.status) ? 'status=' + e.status : '',
      (e && e.message) ? String(e.message).slice(0, 500) : String(e || ''),
      extra ? JSON.stringify(extra).slice(0, 500) : '');
  } catch (_) { /* logging must never break the reply */ }
}

async function verifyCaller(cfg, req) {
  const auth = String(req.headers.authorization || '');
  const token = auth.startsWith('Bearer ') ? auth.slice(7) : '';
  if (!token) return null;
  const me = await sbFetch(cfg, '/auth/v1/user', { bearer: token });
  if (!me.ok || !me.data || !me.data.id) {
    logErr('jwt_verify', new Error('auth_http_' + me.status));
    return null;
  }
  return me.data.id;
}

async function handleMention(cfg, req, res, body) {
  const kind = body.kind === 'post' ? 'post' : 'comment';
  const triggerId = String(body.id || '');
  if (!/^[0-9a-f-]{36}$/i.test(triggerId)) {
    return send(res, 400, { ok: false, error: 'bad_request' });
  }
  const userId = await verifyCaller(cfg, req);
  if (!userId) return send(res, 401, { ok: false, error: 'unauthorized' });
  if (userId === ASSISTANT_ID) return send(res, 200, { ok: false, error: 'self' });

  /* Banned users get no public AI replies. */
  const prof = await sbFetch(cfg,
    '/rest/v1/profiles?id=eq.' + userId + '&select=id,display_name,banned_from_posting');
  const me = prof.ok && Array.isArray(prof.data) ? prof.data[0] : null;
  if (me && me.banned_from_posting) {
    return send(res, 200, { ok: false, error: 'banned' });
  }

  /* Load the trigger; only its author may trigger (quota is theirs). */
  let trigger = null;
  let postId = null;
  if (kind === 'comment') {
    const r = await sbFetch(cfg,
      '/rest/v1/comments?id=eq.' + triggerId +
      '&select=id,post_id,author_id,parent_id,body,created_at');
    trigger = r.ok && Array.isArray(r.data) ? r.data[0] : null;
    if (trigger) postId = trigger.post_id;
  } else {
    const r = await sbFetch(cfg,
      '/rest/v1/posts?id=eq.' + triggerId +
      '&select=id,author_id,title,body,is_locked,created_at');
    trigger = r.ok && Array.isArray(r.data) ? r.data[0] : null;
    if (trigger) postId = trigger.id;
  }
  if (!trigger) return send(res, 404, { ok: false, error: 'not_found' });
  if (trigger.author_id === ASSISTANT_ID) {
    return send(res, 200, { ok: false, error: 'self' });
  }
  if (trigger.author_id !== userId) {
    return send(res, 403, { ok: false, error: 'not_author' });
  }

  const pr = await sbFetch(cfg,
    '/rest/v1/posts?id=eq.' + postId +
    '&select=id,author_id,title,body,is_locked');
  const post = pr.ok && Array.isArray(pr.data) ? pr.data[0] : null;
  if (!post) return send(res, 404, { ok: false, error: 'not_found' });
  if (post.is_locked) return send(res, 200, { ok: false, error: 'locked' });

  /* Eligibility (user rules 2026-12-12): explicit @mention, OR the
     author's first-ever comment on one of the assistant's own posts
     (top-level only). Later comments by the same author on that post,
     replies-to-comments, and a bare «متابعة» comment still need a tag. */
  const triggerText = kind === 'post'
    ? (trigger.title || '') + '\n' + (trigger.body || '')
    : (trigger.body || '');
  const tagged = mentionsAssistant(triggerText);
  let firstComment = false;
  if (!tagged) {
    if (kind !== 'comment' || trigger.parent_id ||
        post.author_id !== ASSISTANT_ID) {
      return send(res, 200, { ok: false, error: 'not_mentioned' });
    }
    /* First time on THIS post: no earlier comment (top-level or reply)
       by this author on it. Fail closed if the check cannot run. */
    const prior = await sbFetch(cfg,
      '/rest/v1/comments?post_id=eq.' + postId +
      '&author_id=eq.' + userId +
      '&select=id,created_at&order=created_at.asc&limit=2');
    if (!prior.ok || !Array.isArray(prior.data)) {
      mlog('first_comment_check', new Error('prior_http_' + prior.status),
        { data: prior.data });
      return send(res, 503, { ok: false, error: 'eligibility_unavailable' });
    }
    firstComment = prior.data.length === 1 &&
      prior.data[0].id === trigger.id;
    if (!firstComment) {
      return send(res, 200, { ok: false, error: 'not_first_comment' });
    }
  }

  /* Claim the trigger atomically: one assistant reply per trigger, even
     under double-taps / cron overlap. 409 = already handled. */
  const claim = await sbFetch(cfg, '/rest/v1/ai_mention_replies', {
    method: 'POST',
    headers: { Prefer: 'return=representation' },
    body: { trigger_kind: kind, trigger_id: triggerId, user_id: userId, post_id: postId }
  });
  if (claim.status === 409) {
    return send(res, 200, { ok: true, error: 'already_replied' });
  }
  if (!claim.ok) {
    mlog('claim', new Error('claim_http_' + claim.status), { data: claim.data });
    return send(res, 503, { ok: false, error: 'claim_unavailable' });
  }
  const releaseClaim = () => sbFetch(cfg,
    '/rest/v1/ai_mention_replies?trigger_kind=eq.' + kind +
    '&trigger_id=eq.' + triggerId, { method: 'DELETE' }).catch(() => null);

  /* Context understanding: the post + parent chain + recent thread
     (names included), as one turn, so the reply fits the discussion. */
  const cr = await sbFetch(cfg,
    '/rest/v1/comments?post_id=eq.' + postId +
    '&select=id,author_id,parent_id,body,created_at' +
    '&order=created_at.desc&limit=20');
  const thread = (cr.ok && Array.isArray(cr.data) ? cr.data : []).slice().reverse();
  /* Parent chain of the tagging comment (up to 3 levels), oldest first. */
  const chain = [];
  if (kind === 'comment' && trigger.parent_id) {
    let pid = trigger.parent_id;
    for (let depth = 0; depth < 3 && pid; depth++) {
      const par = await sbFetch(cfg,
        '/rest/v1/comments?id=eq.' + pid +
        '&select=id,author_id,parent_id,body,created_at');
      const parent = par.ok && Array.isArray(par.data) ? par.data[0] : null;
      if (!parent) break;
      chain.unshift(parent);
      pid = parent.parent_id;
    }
  }
  const authorIds = [...new Set([post.author_id, userId]
    .concat(thread.map(c => c.author_id))
    .concat(chain.map(c => c.author_id)))];
  const names = {};
  const nr = await sbFetch(cfg,
    '/rest/v1/profiles?id=in.(' + authorIds.join(',') + ')&select=id,display_name');
  (nr.ok && Array.isArray(nr.data) ? nr.data : []).forEach(u => {
    names[u.id] = u.display_name || '';
  });
  const nameOf = id => id === ASSISTANT_ID
    ? 'مساعد المنتدى' : (names[id] || 'طالب');
  const lines = [
    '[منشور في المنتدى]',
    'العنوان: ' + String(post.title || '').slice(0, 300),
    'الكاتب: ' + nameOf(post.author_id),
    String(post.body || '').slice(0, 1500)
  ];
  if (chain.length) {
    lines.push('', '[سلسلة التعليق الذي رد عليه صاحب التاغ]');
    chain.forEach(c => {
      lines.push(nameOf(c.author_id) + ': ' +
        String(c.body || '').slice(0, 600));
    });
  }
  if (thread.length) {
    lines.push('', '[آخر تعليقات النقاش]');
    thread.forEach(c => {
      lines.push(nameOf(c.author_id) + ': ' +
        String(c.body || '').slice(0, 400));
    });
  }
  const mentionContinuation = tagged && isContinuation(triggerText);
  const lastAssistantComment = thread.filter(c => c.author_id === ASSISTANT_ID).pop();
  lines.push('', firstComment
    ? '[أول تعليق لهذا الطالب على منشورك]'
    : '[التعليق/المنشور الذي عمل لك تاغ]',
    nameOf(userId) + ': ' + triggerText.slice(0, 1000));
  lines.push('',
    mentionContinuation
      ? 'المطلوب: صاحب التاغ كتب «متابعة» مع التاغ — أكمل آخر تعليق لك في هذا النقاش من حيث توقف، دون تكرار، وبنفس سياق النقاش.'
      : firstComment
        ? 'المطلوب: هذا أول تعليق لهذا الطالب على منشورك — رحّب به ورد على تعليقه حسب موضوع منشورك ونص تعليقه، وافهم الحاصل في النقاش من النصوص السابقة.'
        : kind === 'post'
          ? 'المطلوب: افهم موضوع المنشور ورد بتعليق عام على طلب صاحبه الذي عمل لك تاغ.'
          : 'المطلوب: افهم الحاصل في النقاش من النصوص السابقة، ورد بتعليق عام على نقطة صاحب التاغ تحديداً.');
  /* Cap total context for the slow gateway, keeping head (post) + tail
     (chain/trigger/request) so the tagger's point is never cut off. */
  let contextText = lines.join('\n');
  if (contextText.length > 8500) {
    contextText = contextText.slice(0, 2500) +
      '\n[...حُذف جزء من التعليقات الوسطى لطول النقاش]\n' +
      contextText.slice(-5800);
  }
  const turns = [{ role: 'user', text: contextText, images: [], pdfs: [] }];

  let text;
  try {
    text = await generateReply(cfg, turns, {
      system: mentionContinuation
        ? continuationSystem(MENTION_SYSTEM, lastAssistantComment && lastAssistantComment.body)
        : firstComment ? FIRST_COMMENT_SYSTEM : MENTION_SYSTEM,
      maxTokens: 800
    });
  } catch (e) {
    mlog('generate', e, { kind });
    await releaseClaim();
    if (e && e.code === 'provider_unavailable') {
      /* Permanent provider/billing failure: stop the client retry
         loop, insert NO fake comment; message is shown as a toast. */
      return send(res, 200, {
        ok: false, error: 'provider_unavailable', message: MSG.providerDown
      });
    }
    return send(res, 200, {
      ok: false, error: 'ai_failed', retry: true
    });
  }
  /* Reply cap (~1200) + «متابعة» invitation; comments.body limit 2000. */
  text = capReply(text, MENTION_CAP_CHARS);
  if (text.length > 1950) text = text.slice(0, 1947).trimEnd() + '…';

  /* Nest directly under the tagging comment itself (not its parent),
     so the reply sits in sequence under the tag; post.html flattens
     descendants depth-first for display. */
  const parentId = kind === 'comment' ? trigger.id : null;
  const ins = await sbFetch(cfg, '/rest/v1/comments', {
    method: 'POST',
    headers: { Prefer: 'return=representation' },
    body: { post_id: postId, author_id: ASSISTANT_ID, parent_id: parentId, body: text }
  });
  if (!ins.ok || !Array.isArray(ins.data) || !ins.data[0]) {
    mlog('insert_reply', new Error('insert_http_' + ins.status), { data: ins.data });
    await releaseClaim();
    return send(res, 502, { ok: false, error: 'insert_failed', retry: true });
  }
  const reply = ins.data[0];
  await sbFetch(cfg,
    '/rest/v1/ai_mention_replies?trigger_kind=eq.' + kind +
    '&trigger_id=eq.' + triggerId, {
      method: 'PATCH',
      body: { reply_comment_id: reply.id }
    }).catch(() => null);
  /* Notify the asker (best effort; types mirror notifyUser). */
  await sbFetch(cfg, '/rest/v1/notifications', {
    method: 'POST',
    body: {
      user_id: userId, actor_id: ASSISTANT_ID, type: 'reply',
      post_id: postId, comment_id: reply.id
    }
  }).catch(() => null);
  console.error('[assistant-mention] ok', JSON.stringify({
    kind, postId, reason: firstComment ? 'first_comment' : 'tag'
  }));
  return send(res, 200, {
    ok: true,
    reply: {
      id: reply.id, post_id: reply.post_id, parent_id: reply.parent_id,
      body: reply.body, created_at: reply.created_at
    }
  });
}

async function handler(req, res) {
  const cfg = env();
  if (req.method !== 'POST') return send(res, 405, { ok: false, error: 'method_not_allowed' });
  if ((!cfg.groqKey && !cfg.deepseekKey && !cfg.geminiKey) || !cfg.serviceKey) {
    logErr('config', new Error('missing_env'), {
      groqKey: !!cfg.groqKey, deepseekKey: !!cfg.deepseekKey,
      geminiKey: !!cfg.geminiKey, serviceKey: !!cfg.serviceKey
    });
    return send(res, 503, { ok: false, error: 'not_configured', message: MSG.fail });
  }

  let body = req.body;
  if (typeof body === 'string') { try { body = JSON.parse(body); } catch (e) { body = null; } }
  body = body || {};
  if (body.mode === 'mention') return handleMention(cfg, req, res, body);
  const conversationId = String(body.conversation_id || '');
  /* message may be empty when the student only sent an attachment. */
  const message = String(body.message || '').trim();
  if (!/^[0-9a-f-]{36}$/i.test(conversationId)) {
    return send(res, 400, { ok: false, error: 'bad_request' });
  }
  if (message.length > MAX_INPUT_CHARS) {
    const reply = await insertAssistantMessage(cfg, conversationId, MSG.tooLong).catch(() => null);
    return send(res, 200, { ok: false, error: 'too_long', message: MSG.tooLong, reply });
  }

  /* 1) Verify the caller's Supabase JWT. */
  const userId = await verifyCaller(cfg, req);
  if (!userId) return send(res, 401, { ok: false, error: 'unauthorized' });
  if (userId === ASSISTANT_ID) return send(res, 400, { ok: false, error: 'bad_request' });

  /* 2) Conversation must be a DM between the caller and the assistant. */
  const conv = await sbFetch(cfg,
    '/rest/v1/conversations?id=eq.' + conversationId + '&select=id,is_group');
  if (!conv.ok || !Array.isArray(conv.data) || !conv.data[0] || conv.data[0].is_group) {
    logErr('conv_check', new Error('conv_http_' + conv.status), { data: conv.data });
    return send(res, 403, { ok: false, error: 'not_assistant_chat' });
  }
  const mem = await sbFetch(cfg,
    '/rest/v1/conversation_members?conversation_id=eq.' + conversationId + '&select=user_id');
  const memberIds = (Array.isArray(mem.data) ? mem.data : []).map(x => x.user_id);
  if (memberIds.length !== 2 || !memberIds.includes(userId) || !memberIds.includes(ASSISTANT_ID)) {
    logErr('member_check', new Error('members_' + memberIds.length));
    return send(res, 403, { ok: false, error: 'not_assistant_chat' });
  }

  /* 3) No daily quota — user rule 2026-12-12: «بدون حد». */

  /* 4) Recent context: text turns + attachments sent since the
        assistant's last reply (the student's current request). */
  let turns = [];
  let attachMsgs = [];
  let histRows = [];
  let lastAssistantText = '';
  const continuation = isContinuation(message);
  const hist = await sbFetch(cfg,
    '/rest/v1/messages?conversation_id=eq.' + conversationId +
    '&kind=in.(text,image,file)&select=sender_id,kind,body,file_url,file_name,created_at' +
    '&order=created_at.desc&limit=' + HISTORY_LIMIT);
  if (hist.ok && Array.isArray(hist.data)) {
    const rows = hist.data.slice().reverse();
    histRows = rows;
    /* Attachments after the last assistant message = current request. */
    let lastAssistant = -1;
    rows.forEach((m, i) => { if (m.sender_id === ASSISTANT_ID) lastAssistant = i; });
    attachMsgs = rows.slice(lastAssistant + 1)
      .filter(m => m.sender_id === userId && m.kind !== 'text' && m.file_url)
      .slice(-MAX_ATTACH_FILES);
    const lastAssistantRow = rows.filter(m =>
      m.sender_id === ASSISTANT_ID && m.kind === 'text' && m.body).pop();
    if (lastAssistantRow) lastAssistantText = String(lastAssistantRow.body);
    /* Continuation of a file explanation: re-read the most recent
       attachment so the model still has the source text. */
    if (continuation && !attachMsgs.length) {
      attachMsgs = rows
        .filter(m => m.sender_id === userId && m.kind !== 'text' && m.file_url)
        .slice(-MAX_ATTACH_FILES);
    }
    turns = rows
      .filter(m => m.kind === 'text' && m.body && String(m.body).trim())
      .map(m => ({
        role: m.sender_id === ASSISTANT_ID ? 'model' : 'user',
        text: String(m.body).slice(0, MAX_INPUT_CHARS),
        images: [], pdfs: []
      }));
    /* Captions on attachment messages count as user text. */
    rows.slice(lastAssistant + 1).forEach(m => {
      if (m.sender_id !== userId || m.kind === 'text') return;
      let cap = '';
      if (m.kind === 'image') cap = String(m.body || '').trim();
      else if (m.kind === 'file') {
        const lines = String(m.body || '').split('\n');
        cap = lines.slice(1).join('\n').trim(); /* line 1 = size */
      }
      if (cap && !turns.some(t => t.role === 'user' && t.text === cap)) {
        turns.push({ role: 'user', text: cap.slice(0, MAX_INPUT_CHARS), images: [], pdfs: [] });
      }
    });
  } else {
    logErr('history', new Error('hist_http_' + hist.status), { data: hist.data });
  }
  const promptText = message || MSG.attachDefault;
  const last = turns[turns.length - 1];
  if (!last || last.role !== 'user' || last.text !== promptText) {
    turns.push({ role: 'user', text: promptText, images: [], pdfs: [] });
  }
  /* Providers expect the first turn to be from the user. */
  while (turns.length && turns[0].role !== 'user') turns.shift();

  /* Retry dedupe: the client re-calls every 10s until success; if a
     previous call already inserted the reply but its response was
     lost, history ends with the assistant reply and no newer user
     message — return that same reply instead of generating another. */
  const lastRow = histRows[histRows.length - 1];
  if (lastRow && lastRow.sender_id === ASSISTANT_ID &&
      lastRow.kind === 'text' && lastRow.body) {
    const lastUserText = histRows.filter(m =>
      m.sender_id === userId && m.kind === 'text' && m.body).pop();
    if (!message || message === MSG.attachDefault ||
        (lastUserText && String(lastUserText.body).trim() === message)) {
      return send(res, 200, {
        ok: true,
        reply: {
          id: lastRow.id, conversation_id: conversationId,
          sender_id: ASSISTANT_ID, kind: 'text', body: lastRow.body,
          created_at: lastRow.created_at, is_read: false
        }
      });
    }
  }

  /* 5) Attach files to the final user turn. */
  if (attachMsgs.length) {
    const finalTurn = turns[turns.length - 1];
    let attached = 0;
    let attachError = null;
    for (const m of attachMsgs) {
      const r = await fetchAttachment(m);
      if (r.image) { finalTurn.images.push(r.image); attached++; }
      else if (r.pdf) { finalTurn.pdfs.push(r.pdf); attached++; }
      else if (!attachError) attachError = r.error;
    }
    if (!attached && (attachError === 'big' || attachError === 'type')) {
      const friendly = attachError === 'big' ? MSG.attachBig : MSG.attachType;
      const reply = await insertAssistantMessage(cfg, conversationId, friendly).catch(() => null);
      return send(res, 200, {
        ok: false, error: 'attach_' + attachError, message: friendly, reply
      });
    }
    /* attachError 'fetch': fall through and answer from text alone. */
  }

  /* 6) Generate + insert the reply as the assistant. */
  try {
    const generated = await generateReply(cfg, turns, continuation
      ? { system: continuationSystem(SYSTEM_PROMPT, lastAssistantText) }
      : undefined);
    const text = capReply(generated, REPLY_CAP_CHARS);
    const reply = await insertAssistantMessage(cfg, conversationId, text);
    if (!reply) return send(res, 502, { ok: false, error: 'insert_failed', retry: true });
    return send(res, 200, { ok: true, reply });
  } catch (e) {
    /* Permanent, informative cases only (unreadable PDF / image with
       no vision provider): explain honestly, retrying cannot heal.
       Every transient failure inserts NOTHING — the client retries
       every 10s until the successful reply arrives (user rule). */
    if (e && (e.code === 'pdf_unreadable' ||
              e.code === 'vision_unavailable' ||
              e.code === 'provider_unavailable')) {
      const friendly = e.code === 'pdf_unreadable'
        ? MSG.attachPdf
        : e.code === 'provider_unavailable' ? MSG.providerDown : MSG.attachImage;
      const reply = await insertAssistantMessage(cfg, conversationId, friendly).catch(() => null);
      return send(res, 200, {
        ok: false,
        error: e.code === 'provider_unavailable' ? 'provider_unavailable' : 'ai_failed',
        message: friendly, reply
      });
    }
    return send(res, 200, { ok: false, error: 'ai_failed', retry: true });
  }
}

module.exports = handler;
module.exports.config = { maxDuration: 60 };
module.exports._internals = {
  ASSISTANT_ID, SYSTEM_PROMPT, MSG, MAX_INPUT_CHARS, MAX_ATTACH_BYTES,
  mimeOf, extractPdfText, pdfTextLooksReal,
  env, providers, generateReply, callWorkBuddy, callGroq, callDeepSeek, callGemini,
  mentionsAssistant, handleMention, MENTION_SYSTEM, FIRST_COMMENT_SYSTEM,
  capReply, isContinuation, continuationSystem,
  REPLY_CAP_CHARS, MENTION_CAP_CHARS
};
