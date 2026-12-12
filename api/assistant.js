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
 *      Text:   GROQ_MODEL        (default llama-3.3-70b-versatile)
 *      Vision: GROQ_VISION_MODEL (default
 *              meta-llama/llama-4-scout-17b-16e-instruct) for images.
 *   2. DeepSeek via the runcomputer.id gateway (OpenAI-compatible),
 *      text/PDF-text only: image input is NOT assumed for this model,
 *      so image turns skip it (vision stays on Groq/Gemini; with neither
 *      available the student gets an honest Arabic reply).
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
 *   GROQ_API_KEY              primary provider key
 *   DEEPSEEK_API_KEY          optional DeepSeek gateway key
 *   DEEPSEEK_BASE_URL         optional (default https://api.runcomputer.id/v1)
 *   DEEPSEEK_MODEL            optional (default deepseek-v4.1-flash-1017)
 *   GEMINI_API_KEY            optional fallback provider key
 *   SUPABASE_SERVICE_ROLE_KEY required
 *   SUPABASE_URL              optional (defaults to the forum project)
 *   GROQ_MODEL / GROQ_VISION_MODEL optional model overrides
 *   GEMINI_MODEL              optional (default gemini-2.5-flash)
 *   GEMINI_FALLBACK_MODEL     optional (default gemini-2.0-flash, used if
 *                             the primary model id is rejected with 404)
 *   AI_DAILY_LIMIT            optional (default 30 replies/user/day)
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
const MAX_OUTPUT_TOKENS = 2048;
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
const GEMINI_TIMEOUT_MS = 20000;
const DEEPSEEK_TIMEOUT_MS = 25000;
const DEEPSEEK_RETRY_TIMEOUT_MS = 20000;
const DEEPSEEK_PDF_CAP = 6000;
const DEEPSEEK_RETRY_PDF_CAP = 3000;
const DEEPSEEK_MAX_TOKENS = 1024;
const DEEPSEEK_RETRY_MAX_TOKENS = 768;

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
  'لا تخترع معلومات أكاديمية غير مؤكدة؛ إذا لم تعرف، قل ذلك واقترح مصدراً للتحقق.'
].join('\n');

const MSG = {
  limit: 'وصلت للحد اليومي من ردود المساعد الذكي (30 رداً في اليوم). جرّب بكرة إن شاء الله، أو اسأل زملاءك في أقسام المنتدى.',
  quota: 'عذراً، خدمة المساعد الذكي مشغولة الآن بسبب ضغط الاستخدام. حاول بعد قليل.',
  fail: 'عذراً، تعذّر على المساعد الذكي الرد الآن. حاول مرة أخرى بعد قليل.',
  tooLong: 'رسالتك طويلة جداً. اختصرها أو قسّمها على أكثر من رسالة.',
  attachBig: 'الملف المرسل كبير عليّ (الحد الأقصى 10 ميغابايت). أرسل نسخة أصغر، أو انسخ النص المهم والصقه هنا وأنا ألخّصه ليك.',
  attachType: 'ما بقدر أقرأ نوع الملف ده. أرسله PDF أو صورة (JPG/PNG)، أو انسخ النص والصقه هنا وأنا أساعدك فيه.',
  attachPdf: 'عذراً، ما قدرت أقرأ ملف الـPDF ده (غالباً صفحاته صور ممسوحة ضوئياً). أرسل الصفحات المهمة كصور، أو انسخ النص والصقه هنا وأنا ألخّصه ليك طوالي.',
  attachImage: 'عذراً، ما بقدر أقرأ الصور الآن. انسخ النص اللي في الصورة والصقه هنا، أو أرسله ملف PDF نصي، وأنا أساعدك فيه طوالي.',
  attachDefault: 'لخّص أو اشرح المرفق المرسل.'
};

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
    groqKey: process.env.GROQ_API_KEY || '',
    groqModel: process.env.GROQ_MODEL || 'llama-3.3-70b-versatile',
    groqVisionModel: process.env.GROQ_VISION_MODEL ||
      'meta-llama/llama-4-scout-17b-16e-instruct',
    deepseekKey: process.env.DEEPSEEK_API_KEY || '',
    deepseekBaseUrl: (process.env.DEEPSEEK_BASE_URL ||
      'https://api.runcomputer.id/v1').replace(/\/+$/, ''),
    deepseekModel: process.env.DEEPSEEK_MODEL || 'deepseek-v4.1-flash-1017',
    geminiKey: process.env.GEMINI_API_KEY || '',
    serviceKey: process.env.SUPABASE_SERVICE_ROLE_KEY || '',
    supabaseUrl: (process.env.SUPABASE_URL || DEFAULT_SUPABASE_URL).replace(/\/+$/, ''),
    model: process.env.GEMINI_MODEL || 'gemini-2.5-flash',
    fallbackModel: process.env.GEMINI_FALLBACK_MODEL || 'gemini-2.0-flash',
    dailyLimit: Math.max(1, parseInt(process.env.AI_DAILY_LIMIT || '30', 10) || 30)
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
  const messages = [{ role: 'system', content: SYSTEM_PROMPT }];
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
        max_completion_tokens: MAX_OUTPUT_TOKENS,
        temperature: 0.7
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

async function callDeepSeekOnce(cfg, turns, attempt, timeoutMs) {
  const model = cfg.deepseekModel;
  const pdfCap = attempt === 1 ? DEEPSEEK_PDF_CAP : DEEPSEEK_RETRY_PDF_CAP;
  const maxTokens = attempt === 1
    ? DEEPSEEK_MAX_TOKENS : DEEPSEEK_RETRY_MAX_TOKENS;
  const histLimit = attempt === 1 ? 8 : 4;
  const useTurns = turns.slice(-histLimit);
  const messages = [{ role: 'system', content: SYSTEM_PROMPT }];
  let payloadChars = SYSTEM_PROMPT.length;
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
        temperature: 0.7
      })
    });
    let data = null;
    try { data = await res.json(); } catch (e) { /* ignore */ }
    if (!res.ok) {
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
    const content = data && data.choices && data.choices[0] &&
      data.choices[0].message && data.choices[0].message.content;
    /* OpenAI-compatible gateways return a string; some return parts. */
    const text = Array.isArray(content)
      ? content.map(part => (part && part.text) || '').join('')
      : String(content || '');
    const clean = text.trim();
    if (!clean) {
      const err = new Error('deepseek_empty' +
        (data && data.choices && data.choices[0] && data.choices[0].finish_reason
          ? ':' + data.choices[0].finish_reason : ''));
      err.model = model;
      err.logged = true;
      logErr('deepseek', err, {
        model, attempt, ms: Date.now() - started, payloadChars
      });
      throw err;
    }
    console.error('[assistant] deepseek_ok', JSON.stringify({
      model, attempt, ms: Date.now() - started, payloadChars
    }));
    return clean;
  } catch (e) {
    /* Timeout/abort and network errors fall through the chain too. */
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
  try {
    return await callDeepSeekOnce(cfg, turns, 1,
      Math.min(DEEPSEEK_TIMEOUT_MS, budget));
  } catch (e) {
    /* One retry with a much smaller payload on timeout / 5xx / network,
       only while the overall provider budget still allows it. 4xx
       (auth/quota) will not heal by retrying. */
    const transient = !e || !e.status || e.status >= 500;
    const remaining = deadline - Date.now();
    if (!transient || remaining < 8000) throw e;
    return callDeepSeekOnce(cfg, turns, 2,
      Math.min(DEEPSEEK_RETRY_TIMEOUT_MS, remaining));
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
          systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
          contents,
          generationConfig: { maxOutputTokens: MAX_OUTPUT_TOKENS, temperature: 0.7 }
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
  if (cfg.groqKey) list.push({ name: 'groq', call: callGroq, vision: true });
  if (cfg.deepseekKey) list.push({ name: 'deepseek', call: callDeepSeek, vision: false });
  if (cfg.geminiKey) list.push({ name: 'gemini', call: callGemini, vision: true });
  return list;
}

async function generateReply(cfg, turns) {
  let lastErr = null;
  let pdfUnreadable = false;
  let visionUnavailable = false;
  const list = providers(cfg);
  const hasVisionProvider = list.some(p => p.vision);
  const deadline = Date.now() + PROVIDER_BUDGET_MS;
  for (const p of list) {
    const remaining = deadline - Date.now();
    if (remaining < 3000 && lastErr) break;
    try {
      return await p.call(cfg, turns, { timeoutMs: Math.max(remaining, 3000) });
    }
    catch (e) {
      if (e && e.code === 'pdf_unreadable') pdfUnreadable = true;
      else if (e && e.code === 'vision_unavailable') visionUnavailable = true;
      else lastErr = e;
      logErr('provider_' + p.name, e);
    }
  }
  const err = lastErr || new Error('no_provider');
  if (pdfUnreadable) err.code = 'pdf_unreadable';
  /* Honest image bubble only when no vision provider is configured at
     all; if Groq/Gemini exist but failed, their real error (e.g. 429
     quota) is the truthful user-facing cause. */
  else if (visionUnavailable && !hasVisionProvider) err.code = 'vision_unavailable';
  throw err;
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
  const auth = String(req.headers.authorization || '');
  const token = auth.startsWith('Bearer ') ? auth.slice(7) : '';
  if (!token) return send(res, 401, { ok: false, error: 'unauthorized' });
  const me = await sbFetch(cfg, '/auth/v1/user', { bearer: token });
  if (!me.ok || !me.data || !me.data.id) {
    logErr('jwt_verify', new Error('auth_http_' + me.status));
    return send(res, 401, { ok: false, error: 'unauthorized' });
  }
  const userId = me.data.id;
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

  /* 3) Daily rate limit (atomic check-and-increment RPC). The migration
        grants EXECUTE to authenticated AND service_role; this call uses
        the service-role key. */
  const rl = await sbFetch(cfg, '/rest/v1/rpc/ai_check_and_increment', {
    method: 'POST',
    body: { p_user: userId, p_limit: cfg.dailyLimit }
  });
  if (rl.ok && rl.data === false) {
    const reply = await insertAssistantMessage(cfg, conversationId, MSG.limit).catch(() => null);
    return send(res, 200, { ok: false, error: 'daily_limit', message: MSG.limit, reply });
  }
  /* If the RPC is missing/fails, fail open is wrong for quota safety:
     refuse politely instead of calling a provider unmetered. */
  if (!rl.ok) {
    logErr('rate_limit_rpc', new Error('rpc_http_' + rl.status), { data: rl.data });
    const reply = await insertAssistantMessage(cfg, conversationId, MSG.fail).catch(() => null);
    return send(res, 503, { ok: false, error: 'rate_limit_unavailable', message: MSG.fail, reply });
  }

  /* 4) Recent context: text turns + attachments sent since the
        assistant's last reply (the student's current request). */
  let turns = [];
  let attachMsgs = [];
  const hist = await sbFetch(cfg,
    '/rest/v1/messages?conversation_id=eq.' + conversationId +
    '&kind=in.(text,image,file)&select=sender_id,kind,body,file_url,file_name,created_at' +
    '&order=created_at.desc&limit=' + HISTORY_LIMIT);
  if (hist.ok && Array.isArray(hist.data)) {
    const rows = hist.data.slice().reverse();
    /* Attachments after the last assistant message = current request. */
    let lastAssistant = -1;
    rows.forEach((m, i) => { if (m.sender_id === ASSISTANT_ID) lastAssistant = i; });
    attachMsgs = rows.slice(lastAssistant + 1)
      .filter(m => m.sender_id === userId && m.kind !== 'text' && m.file_url)
      .slice(-MAX_ATTACH_FILES);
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
    const text = await generateReply(cfg, turns);
    const reply = await insertAssistantMessage(cfg, conversationId, text);
    if (!reply) return send(res, 502, { ok: false, error: 'insert_failed', message: MSG.fail });
    return send(res, 200, { ok: true, reply });
  } catch (e) {
    let friendly = MSG.fail;
    if (e && e.code === 'pdf_unreadable') friendly = MSG.attachPdf;
    else if (e && e.code === 'vision_unavailable') friendly = MSG.attachImage;
    else if (e && e.status === 429) friendly = MSG.quota;
    const reply = await insertAssistantMessage(cfg, conversationId, friendly).catch(() => null);
    return send(res, 200, { ok: false, error: 'ai_failed', message: friendly, reply });
  }
}

module.exports = handler;
module.exports.config = { maxDuration: 60 };
module.exports._internals = {
  ASSISTANT_ID, SYSTEM_PROMPT, MSG, MAX_INPUT_CHARS, MAX_ATTACH_BYTES,
  mimeOf, extractPdfText, pdfTextLooksReal,
  env, providers, generateReply, callGroq, callDeepSeek, callGemini
};
