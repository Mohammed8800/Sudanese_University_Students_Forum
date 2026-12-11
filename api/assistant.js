/* «مساعد المنتدى» AI assistant — Vercel serverless function.
 *
 * Flow: a logged-in student DMs the assistant account in chat.html; after
 * their message is inserted, the frontend POSTs here with their Supabase
 * access token. This function verifies the caller, verifies the
 * conversation is a DM with the assistant, enforces a daily rate limit,
 * calls Google Gemini (free tier), and inserts the reply as the assistant.
 *
 * Env vars (set in Vercel, NEVER hardcode):
 *   GEMINI_API_KEY            required
 *   SUPABASE_SERVICE_ROLE_KEY required
 *   SUPABASE_URL              optional (defaults to the forum project)
 *   GEMINI_MODEL              optional (default gemini-2.5-flash)
 *   AI_DAILY_LIMIT            optional (default 30 replies/user/day)
 *
 * Provider fallback: PROVIDERS is a list tried in order — add a second
 * provider function here later (e.g. Groq/OpenRouter) without touching
 * the handler.
 */
'use strict';

const ASSISTANT_ID = '9f4f927e-5f90-4e3b-95b9-7388a8ba6e11';
const DEFAULT_SUPABASE_URL = 'https://krhywqdbiumqvlxhgwin.supabase.co';
const MAX_INPUT_CHARS = 4000;
const MAX_OUTPUT_TOKENS = 2048;
const HISTORY_LIMIT = 12;

const SYSTEM_PROMPT = [
  'أنت «مساعد المنتدى»، المساعد الذكي الرسمي لمنتدى طلاب الجامعات السودانية.',
  'مهمتك مساعدة الطلاب في الدراسة: شرح الدروس والمفاهيم، التلخيص، التحضير للامتحانات،',
  'إعداد المذكرات والملخصات، والإرشاد في الواجبات والمشاريع (اشرح ووجّه، ولا تكتب الواجب كاملاً بدل الطالب إلا إذا طلب ملخصاً أو مذكرة للمراجعة).',
  'رد بلغة المستخدم: إذا كتب بالعربية رد بالعربية الفصيحة المبسطة مع لمسة سودانية ودودة، وإذا كتب بالإنجليزية رد بالإنجليزية.',
  'كن صادقاً أنك ذكاء اصطناعي إذا سُئلت. كن مختصراً لكن مكتملاً، واستخدم تنسيقاً بسيطاً يظهر جيداً في المحادثة:',
  'عناوين قصيرة ونقاط تبدأ بـ - ، وبدون جداول ماركداون أو أسوار كود إلا إذا طلب المستخدم كوداً برمجياً.',
  'إذا طلب المستخدم ملفاً (ملخص/مذكرة/أسئلة)، اكتب محتوى الملف كاملاً في ردك بعنوان واضح في أول سطر،',
  'لأنه يستطيع تنزيل ردك كملف من زر «تنزيل كملف».',
  'لا تخترع معلومات أكاديمية غير مؤكدة؛ إذا لم تعرف، قل ذلك واقترح مصدراً للتحقق.'
].join('\n');

const MSG = {
  limit: 'وصلت للحد اليومي من ردود المساعد الذكي (30 رداً في اليوم). جرّب بكرة إن شاء الله، أو اسأل زملاءك في أقسام المنتدى.',
  quota: 'عذراً، خدمة المساعد الذكي مشغولة الآن بسبب ضغط الاستخدام. حاول بعد قليل.',
  fail: 'عذراً، تعذّر على المساعد الذكي الرد الآن. حاول مرة أخرى بعد قليل.',
  tooLong: 'رسالتك طويلة جداً. اختصرها أو قسّمها على أكثر من رسالة.'
};

function env() {
  return {
    geminiKey: process.env.GEMINI_API_KEY || '',
    serviceKey: process.env.SUPABASE_SERVICE_ROLE_KEY || '',
    supabaseUrl: (process.env.SUPABASE_URL || DEFAULT_SUPABASE_URL).replace(/\/+$/, ''),
    model: process.env.GEMINI_MODEL || 'gemini-2.5-flash',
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

async function callGemini(cfg, contents) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 50000);
  try {
    const res = await fetch(
      'https://generativelanguage.googleapis.com/v1beta/models/' +
        encodeURIComponent(cfg.model) + ':generateContent',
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
      const err = new Error('gemini_http_' + res.status);
      err.status = res.status;
      throw err;
    }
    const parts = data && data.candidates && data.candidates[0] &&
      data.candidates[0].content && data.candidates[0].content.parts;
    const text = (parts || []).map(p => p.text || '').join('').trim();
    if (!text) throw new Error('gemini_empty');
    return text;
  } finally {
    clearTimeout(timer);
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
    catch (e) { lastErr = e; }
  }
  throw lastErr || new Error('no_provider');
}

async function insertAssistantMessage(cfg, conversationId, body) {
  const r = await sbFetch(cfg, '/rest/v1/messages', {
    method: 'POST',
    headers: { Prefer: 'return=representation' },
    body: { conversation_id: conversationId, sender_id: ASSISTANT_ID, kind: 'text', body }
  });
  if (!r.ok || !Array.isArray(r.data) || !r.data[0]) return null;
  const m = r.data[0];
  return {
    id: m.id, conversation_id: m.conversation_id, sender_id: m.sender_id,
    kind: m.kind, body: m.body, created_at: m.created_at, is_read: !!m.is_read
  };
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
    return send(res, 503, { ok: false, error: 'not_configured', message: MSG.fail });
  }

  let body = req.body;
  if (typeof body === 'string') { try { body = JSON.parse(body); } catch (e) { body = null; } }
  body = body || {};
  const conversationId = String(body.conversation_id || '');
  const message = String(body.message || '').trim();
  if (!/^[0-9a-f-]{36}$/i.test(conversationId) || !message) {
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
    return send(res, 401, { ok: false, error: 'unauthorized' });
  }
  const userId = me.data.id;
  if (userId === ASSISTANT_ID) return send(res, 400, { ok: false, error: 'bad_request' });

  /* 2) Conversation must be a DM between the caller and the assistant. */
  const conv = await sbFetch(cfg,
    '/rest/v1/conversations?id=eq.' + conversationId + '&select=id,is_group');
  if (!conv.ok || !Array.isArray(conv.data) || !conv.data[0] || conv.data[0].is_group) {
    return send(res, 403, { ok: false, error: 'not_assistant_chat' });
  }
  const mem = await sbFetch(cfg,
    '/rest/v1/conversation_members?conversation_id=eq.' + conversationId + '&select=user_id');
  const memberIds = (Array.isArray(mem.data) ? mem.data : []).map(x => x.user_id);
  if (memberIds.length !== 2 || !memberIds.includes(userId) || !memberIds.includes(ASSISTANT_ID)) {
    return send(res, 403, { ok: false, error: 'not_assistant_chat' });
  }

  /* 3) Daily rate limit (atomic check-and-increment RPC). */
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
    return send(res, 503, { ok: false, error: 'rate_limit_unavailable', message: MSG.fail });
  }

  /* 4) Recent context (last ~12 text messages, oldest first). */
  let contents = [];
  const hist = await sbFetch(cfg,
    '/rest/v1/messages?conversation_id=eq.' + conversationId +
    '&kind=eq.text&select=sender_id,body,created_at&order=created_at.desc&limit=' + HISTORY_LIMIT);
  if (hist.ok && Array.isArray(hist.data)) {
    contents = hist.data.slice().reverse()
      .filter(m => m.body && String(m.body).trim())
      .map(m => ({
        role: m.sender_id === ASSISTANT_ID ? 'model' : 'user',
        parts: [{ text: String(m.body).slice(0, MAX_INPUT_CHARS) }]
      }));
  }
  const last = contents[contents.length - 1];
  if (!last || last.role !== 'user' || last.parts[0].text !== message) {
    contents.push({ role: 'user', parts: [{ text: message }] });
  }
  /* Gemini requires the first turn to be from the user. */
  while (contents.length && contents[0].role !== 'user') contents.shift();

  /* 5) Generate + insert the reply as the assistant. */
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
module.exports._internals = { ASSISTANT_ID, SYSTEM_PROMPT, MSG, MAX_INPUT_CHARS };
