/* «مساعد المنتدى» AI assistant — Vercel serverless function.
 *
 * Flow: a logged-in student DMs the assistant account in chat.html; after
 * their message is inserted, the frontend POSTs here with their Supabase
 * access token. This function verifies the caller, verifies the
 * conversation is a DM with the assistant, enforces a daily rate limit,
 * calls Google Gemini (free tier), and inserts the reply as the assistant.
 *
 * Attachments: image/PDF files the student sent since the assistant's last
 * reply are fetched from their public storage URL (cap ~10MB each, max 2)
 * and passed to Gemini as inlineData, so «لخّص الملف ده» works. Oversized
 * or unsupported files get an honest Arabic reply instead of a failure.
 *
 * Env vars (set in Vercel, NEVER hardcode):
 *   GEMINI_API_KEY            required
 *   SUPABASE_SERVICE_ROLE_KEY required
 *   SUPABASE_URL              optional (defaults to the forum project)
 *   GEMINI_MODEL              optional (default gemini-2.5-flash)
 *   GEMINI_FALLBACK_MODEL     optional (default gemini-2.0-flash, used if
 *                             the primary model id is rejected with 404)
 *   AI_DAILY_LIMIT            optional (default 30 replies/user/day)
 *
 * Provider fallback: PROVIDERS is a list tried in order — add a second
 * provider function here later (e.g. Groq/OpenRouter) without touching
 * the handler.
 *
 * Diagnosis (2026-12-11 live failure): the fallback bubble WAS inserted,
 * so JWT/membership/rate-limit/insert all passed and the failure was in
 * the Gemini call itself. The ai_check_and_increment migration already
 * grants EXECUTE to service_role. Every stage now logs its real error
 * (status + provider message, never keys) via console.error so Vercel
 * function logs show the cause; the user-facing message stays generic.
 */
'use strict';

const ASSISTANT_ID = '9f4f927e-5f90-4e3b-95b9-7388a8ba6e11';
const DEFAULT_SUPABASE_URL = 'https://krhywqdbiumqvlxhgwin.supabase.co';
const MAX_INPUT_CHARS = 4000;
const MAX_OUTPUT_TOKENS = 2048;
const HISTORY_LIMIT = 16;
const MAX_ATTACH_BYTES = 10 * 1024 * 1024;
const MAX_ATTACH_FILES = 2;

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

async function callGeminiModel(cfg, model, contents) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 50000);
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

async function callGemini(cfg, contents) {
  try {
    return await callGeminiModel(cfg, cfg.model, contents);
  } catch (e) {
    logErr('gemini_primary', e, { model: cfg.model });
    /* 404 = model id not available to this key/project → try fallback id.
       500/503 = transient → one retry on the fallback model too. */
    const retryable = e && (e.status === 404 || e.status === 500 || e.status === 503);
    if (retryable && cfg.fallbackModel && cfg.fallbackModel !== cfg.model) {
      return callGeminiModel(cfg, cfg.fallbackModel, contents);
    }
    throw e;
  }
}

/* Providers tried in order; v1 = Gemini only. Add fallbacks here later. */
const PROVIDERS = [
  { name: 'gemini', call: callGemini }
];

async function generateReply(cfg, contents) {
  let lastErr = null;
  for (const p of PROVIDERS) {
    try { return await p.call(cfg, contents); }
    catch (e) { lastErr = e; logErr('provider_' + p.name, e); }
  }
  throw lastErr || new Error('no_provider');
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

/* ---- attachments ---------------------------------------------------- */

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

/* Fetch one attachment → Gemini inlineData part.
   Returns {part} | {error:'big'|'type'|'fetch'}. */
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
  return { part: { inlineData: { mimeType: mime, data: buf.toString('base64') } } };
}

function send(res, status, obj) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(obj));
}

async function handler(req, res) {
  const cfg = env();
  if (req.method !== 'POST') return send(res, 405, { ok: false, error: 'method_not_allowed' });
  if (!cfg.geminiKey || !cfg.serviceKey) {
    logErr('config', new Error('missing_env'), {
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
     refuse politely instead of calling Gemini unmetered. */
  if (!rl.ok) {
    logErr('rate_limit_rpc', new Error('rpc_http_' + rl.status), { data: rl.data });
    const reply = await insertAssistantMessage(cfg, conversationId, MSG.fail).catch(() => null);
    return send(res, 503, { ok: false, error: 'rate_limit_unavailable', message: MSG.fail, reply });
  }

  /* 4) Recent context: text turns + attachments sent since the
        assistant's last reply (the student's current request). */
  let contents = [];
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
    contents = rows
      .filter(m => m.kind === 'text' && m.body && String(m.body).trim())
      .map(m => ({
        role: m.sender_id === ASSISTANT_ID ? 'model' : 'user',
        parts: [{ text: String(m.body).slice(0, MAX_INPUT_CHARS) }]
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
      if (cap && !contents.some(c => c.role === 'user' &&
          c.parts.some(p => p.text === cap))) {
        contents.push({ role: 'user', parts: [{ text: cap.slice(0, MAX_INPUT_CHARS) }] });
      }
    });
  } else {
    logErr('history', new Error('hist_http_' + hist.status), { data: hist.data });
  }
  const promptText = message || MSG.attachDefault;
  const last = contents[contents.length - 1];
  if (!last || last.role !== 'user' ||
      !last.parts.some(p => p.text === promptText)) {
    contents.push({ role: 'user', parts: [{ text: promptText }] });
  }
  /* Gemini requires the first turn to be from the user. */
  while (contents.length && contents[0].role !== 'user') contents.shift();

  /* 5) Attach files to the final user turn. */
  if (attachMsgs.length) {
    const parts = [];
    let attachError = null;
    for (const m of attachMsgs) {
      const r = await fetchAttachment(m);
      if (r.part) parts.push(r.part);
      else if (!attachError) attachError = r.error;
    }
    if (parts.length) {
      contents[contents.length - 1].parts =
        parts.concat(contents[contents.length - 1].parts);
    } else if (attachError === 'big' || attachError === 'type') {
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
    const text = await generateReply(cfg, contents);
    const reply = await insertAssistantMessage(cfg, conversationId, text);
    if (!reply) return send(res, 502, { ok: false, error: 'insert_failed', message: MSG.fail });
    return send(res, 200, { ok: true, reply });
  } catch (e) {
    const friendly = (e && e.status === 429) ? MSG.quota : MSG.fail;
    const reply = await insertAssistantMessage(cfg, conversationId, friendly).catch(() => null);
    return send(res, 200, { ok: false, error: 'ai_failed', message: friendly, reply });
  }
}

module.exports = handler;
module.exports.config = { maxDuration: 60 };
module.exports._internals = {
  ASSISTANT_ID, SYSTEM_PROMPT, MSG, MAX_INPUT_CHARS, MAX_ATTACH_BYTES, mimeOf
};
