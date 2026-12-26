/**
 * Peaceful Assistant Telegram bot + MacroDroid phone-event bridge
 * Cloudflare Worker: peaceful-assistant-telegram
 *
 * Routes
 *   GET  /health                 status JSON (booleans only, never secret values)
 *   POST /            (or /webhook) Telegram webhook updates
 *   POST /macrodroid  (or /phone/missed-call, /phone/sms, /phone/intake) MacroDroid events
 *   GET  /macrodroid/events      recent phone events (requires MacroDroid secret)
 *
 * Secrets / vars (Cloudflare dashboard, never in code):
 *   TELEGRAM_BOT_TOKEN (secret)      required to reply or alert
 *   ANTHROPIC_API_KEY (secret)       optional; without it the bot runs in command mode
 *   TELEGRAM_WEBHOOK_SECRET (secret) required; checked against Telegram secret_token header
 *   MACRODROID_SECRET (secret)       required for MacroDroid endpoints
 *   OWNER_CHAT_ID or ALLOWED_CHAT_ID owner chat; alerts go here, others are locked out
 *   CLAUDE_MODEL, DAILY_MESSAGE_LIMIT, SYSTEM_PROMPT (plain vars)
 *   CHAT_HISTORY (KV binding)
 *
 * Safety: this Worker never messages customers. It only replies inside Telegram
 * chats and sends owner alerts to the owner chat.
 */

const DEFAULT_MODEL = "claude-sonnet-4-5";
const DEFAULT_SYSTEM =
  "You are Peaceful Assistant for Frederick Montgomery, owner of Peaceful Motors, a mobile auto and diesel repair business in St. Louis. Be warm, brief, and phone-readable. Help with customer wording drafts, diagnostics thinking, scheduling, and business questions. Never claim a message was sent to a customer.";
const HISTORY_LIMIT = 12;
const MAX_INPUT_CHARS = 3000;
const MAX_REPLY_TOKENS = 800;

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
  });
}

function ownerChat(env) {
  return String(env.OWNER_CHAT_ID || env.ALLOWED_CHAT_ID || "").trim();
}

function safeEqual(a, b) {
  a = String(a || "");
  b = String(b || "");
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

async function tg(env, method, payload) {
  if (!env.TELEGRAM_BOT_TOKEN) return { ok: false, description: "TELEGRAM_BOT_TOKEN missing" };
  try {
    const res = await fetch("https://api.telegram.org/bot" + env.TELEGRAM_BOT_TOKEN + "/" + method, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(payload),
    });
    return await res.json();
  } catch (e) {
    return { ok: false, description: "telegram request failed" };
  }
}

async function sendTg(env, chatId, text) {
  if (!chatId) return { ok: false };
  const chunks = [];
  let rest = String(text || "");
  while (rest.length > 3900) {
    chunks.push(rest.slice(0, 3900));
    rest = rest.slice(3900);
  }
  chunks.push(rest);
  let last = { ok: false };
  for (const c of chunks) last = await tg(env, "sendMessage", { chat_id: chatId, text: c, disable_web_page_preview: true });
  return last;
}

async function kvGet(env, key, type) {
  if (!env.CHAT_HISTORY) return null;
  try {
    return type === "json" ? await env.CHAT_HISTORY.get(key, "json") : await env.CHAT_HISTORY.get(key);
  } catch (e) {
    return null;
  }
}

async function kvPut(env, key, value, opts) {
  if (!env.CHAT_HISTORY) return;
  try {
    await env.CHAT_HISTORY.put(key, typeof value === "string" ? value : JSON.stringify(value), opts);
  } catch (e) {}
}

function centralTime(d) {
  try {
    return new Intl.DateTimeFormat("en-US", {
      timeZone: "America/Chicago",
      month: "short", day: "numeric", hour: "numeric", minute: "2-digit",
    }).format(d) + " CT";
  } catch (e) {
    return d.toISOString();
  }
}

function statusObject(env) {
  return {
    ok: true,
    service: "peaceful-assistant-telegram",
    mode: env.ANTHROPIC_API_KEY ? "claude" : "command",
    telegram_bot_token_configured: Boolean(env.TELEGRAM_BOT_TOKEN),
    anthropic_api_key_configured: Boolean(env.ANTHROPIC_API_KEY),
    chat_history_kv_bound: Boolean(env.CHAT_HISTORY),
    owner_chat_configured: Boolean(ownerChat(env)),
    telegram_webhook_secret_configured: Boolean(env.TELEGRAM_WEBHOOK_SECRET),
    macrodroid_secret_configured: Boolean(env.MACRODROID_SECRET),
    model: env.CLAUDE_MODEL || DEFAULT_MODEL,
  };
}

/* ---------------- Telegram conversation ---------------- */

async function askClaude(env, history) {
  const model = env.CLAUDE_MODEL || DEFAULT_MODEL;
  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-api-key": env.ANTHROPIC_API_KEY,
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify({
      model,
      max_tokens: MAX_REPLY_TOKENS,
      system: env.SYSTEM_PROMPT || DEFAULT_SYSTEM,
      messages: history,
    }),
  });
  if (!res.ok) {
    return { error: "Claude API error " + res.status };
  }
  const data = await res.json();
  const text = (data.content || []).filter((p) => p.type === "text").map((p) => p.text).join("\n").trim();
  return { text: text || "(no reply)" };
}

async function recentEvents(env, n) {
  const list = (await kvGet(env, "macrodroid:events", "json")) || [];
  return list.slice(-n).reverse();
}

function formatEvent(e) {
  return "[" + centralTime(new Date(e.at)) + "] " + e.type + (e.from ? " from " + e.from : "") + (e.text ? ": " + e.text : "");
}

async function handleCommand(env, chatId, text, isOwner) {
  const cmd = text.split(/\s+/)[0].toLowerCase().replace(/@\w+$/, "");
  if (cmd === "/start" || cmd === "/help") {
    const lines = [
      "Peaceful Assistant is online.",
      "",
      "/help - this list",
      "/status - bot and phone bridge status",
      "/events - recent MacroDroid phone events",
      "/clear - clear this chat's memory",
      "/myid - show this chat id",
      "",
      env.ANTHROPIC_API_KEY
        ? "Send any message to talk."
        : "Chat replies run in command mode until ANTHROPIC_API_KEY is added in Cloudflare.",
    ];
    if (!ownerChat(env)) lines.push("", "Owner chat is not locked yet. Your chat id: " + chatId + ". Set OWNER_CHAT_ID in Cloudflare to lock the bot to you.");
    await sendTg(env, chatId, lines.join("\n"));
    return true;
  }
  if (cmd === "/myid") {
    await sendTg(env, chatId, "Chat id: " + chatId);
    return true;
  }
  if (cmd === "/status") {
    const s = statusObject(env);
    await sendTg(env, chatId, [
      "Mode: " + s.mode,
      "Telegram token: " + (s.telegram_bot_token_configured ? "configured" : "missing"),
      "Claude key: " + (s.anthropic_api_key_configured ? "configured" : "missing"),
      "Memory (KV): " + (s.chat_history_kv_bound ? "bound" : "not bound"),
      "Owner lock: " + (s.owner_chat_configured ? "on" : "off"),
      "MacroDroid secret: " + (s.macrodroid_secret_configured ? "configured" : "missing"),
    ].join("\n"));
    return true;
  }
  if (cmd === "/events") {
    if (!isOwner) return true;
    const ev = await recentEvents(env, 10);
    await sendTg(env, chatId, ev.length ? ev.map(formatEvent).join("\n") : "No phone events logged yet.");
    return true;
  }
  if (cmd === "/clear") {
    await kvPut(env, "hist:" + chatId, []);
    await sendTg(env, chatId, "Memory cleared.");
    return true;
  }
  return false;
}

async function handleTelegram(request, env) {
  if (!env.TELEGRAM_WEBHOOK_SECRET) return json({ ok: false, error: "TELEGRAM_WEBHOOK_SECRET not set" }, 503);
  {
    const got = request.headers.get("x-telegram-bot-api-secret-token") || "";
    if (!safeEqual(got, env.TELEGRAM_WEBHOOK_SECRET)) return json({ ok: false, error: "unauthorized" }, 401);
  }
  let update;
  try {
    update = await request.json();
  } catch (e) {
    return json({ ok: true, ignored: "no json" });
  }
  const msg = update && (update.message || update.edited_message);
  if (!msg || !msg.chat) return json({ ok: true, ignored: "no message" });
  const chatId = String(msg.chat.id);
  const text = String(msg.text || msg.caption || "").trim();
  const owner = ownerChat(env);
  if (!owner) {
    await sendTg(env, chatId, "This bot is not locked yet. Your chat id is " + chatId + ". Set OWNER_CHAT_ID to use it.");
    return json({ ok: true, ignored: "owner not set" });
  }
  const isOwner = chatId === owner;

  if (!isOwner) {
    // Locked: do not answer strangers, do not spend credits.
    return json({ ok: true, ignored: "not owner" });
  }
  if (!text) {
    await sendTg(env, chatId, "I can read text messages. Send /help for commands.");
    return json({ ok: true });
  }
  if (text.startsWith("/")) {
    const handled = await handleCommand(env, chatId, text, isOwner);
    if (handled) return json({ ok: true });
  }

  if (!env.ANTHROPIC_API_KEY) {
    await sendTg(env, chatId, "Got it: \"" + text.slice(0, 200) + "\"\nChat replies need ANTHROPIC_API_KEY in Cloudflare. Commands still work: /help");
    return json({ ok: true, mode: "command" });
  }

  // Daily cap
  const limit = parseInt(env.DAILY_MESSAGE_LIMIT || "50", 10) || 50;
  const day = new Date().toISOString().slice(0, 10);
  const countKey = "daily:" + day;
  const used = parseInt((await kvGet(env, countKey)) || "0", 10) || 0;
  if (used >= limit) {
    await sendTg(env, chatId, "Daily limit reached (" + limit + " messages). It resets at midnight UTC.");
    return json({ ok: true });
  }

  const hKey = "hist:" + chatId;
  let history = (await kvGet(env, hKey, "json")) || [];
  if (!Array.isArray(history)) history = [];
  history.push({ role: "user", content: text.slice(0, MAX_INPUT_CHARS) });
  history = history.slice(-HISTORY_LIMIT);
  while (history.length && history[0].role !== "user") history.shift();

  const r = await askClaude(env, history);
  if (r.error) {
    await sendTg(env, chatId, r.error + ". Commands still work: /help");
    return json({ ok: true });
  }
  history.push({ role: "assistant", content: r.text });
  await kvPut(env, hKey, history.slice(-HISTORY_LIMIT), { expirationTtl: 60 * 60 * 24 * 7 });
  await kvPut(env, countKey, String(used + 1), { expirationTtl: 60 * 60 * 48 });
  await sendTg(env, chatId, r.text);
  return json({ ok: true });
}

/* ---------------- MacroDroid phone events ---------------- */

function macroAuthorized(request, env, url) {
  if (!env.MACRODROID_SECRET) return { ok: false, status: 503, error: "MACRODROID_SECRET not configured" };
  const h = request.headers.get("x-macrodroid-secret") || "";
  const auth = (request.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
  const q = url.searchParams.get("key") || "";
  if (safeEqual(h, env.MACRODROID_SECRET) || safeEqual(auth, env.MACRODROID_SECRET) || safeEqual(q, env.MACRODROID_SECRET)) return { ok: true };
  return { ok: false, status: 401, error: "unauthorized" };
}

async function readMacroPayload(request, url) {
  const out = {};
  url.searchParams.forEach((v, k) => { if (k !== "key") out[k] = v; });
  const ct = (request.headers.get("content-type") || "").toLowerCase();
  try {
    if (request.method === "POST") {
      const raw = await request.text();
      if (raw) {
        if (ct.includes("application/json") || raw.trim().startsWith("{")) {
          Object.assign(out, JSON.parse(raw));
        } else if (ct.includes("application/x-www-form-urlencoded")) {
          new URLSearchParams(raw).forEach((v, k) => { if (k !== "key") out[k] = v; });
        } else {
          out.text = raw.slice(0, 1000);
        }
      }
    }
  } catch (e) {
    out.parse_error = true;
  }
  return out;
}

function classify(pathname, p) {
  const t = String(p.type || p.event || "").toLowerCase();
  if (pathname.endsWith("/missed-call") || /missed/.test(t)) return "missed_call";
  if (pathname.endsWith("/sms") || /sms|text/.test(t)) return "sms";
  if (pathname.endsWith("/intake") || /intake/.test(t)) return "intake";
  if (/voicemail/.test(t)) return "voicemail";
  return t ? t.slice(0, 40) : "phone_event";
}

const LABELS = {
  missed_call: "Missed call",
  sms: "Incoming text",
  intake: "Customer intake",
  voicemail: "Voicemail",
  phone_event: "Phone event",
};

async function handleMacro(request, env, url) {
  const auth = macroAuthorized(request, env, url);
  if (!auth.ok) return json({ ok: false, error: auth.error }, auth.status);

  if (url.pathname === "/macrodroid/events") {
    if (request.method !== "GET") return json({ ok: false, error: "GET only" }, 405);
    return json({ ok: true, events: await recentEvents(env, 25) });
  }
  if (request.method !== "POST" && request.method !== "GET") return json({ ok: false, error: "POST or GET" }, 405);

  const p = await readMacroPayload(request, url);
  const type = classify(url.pathname, p);
  const from = String(p.from || p.number || p.caller || p.phone || p.contact || "").slice(0, 80);
  const name = String(p.name || p.contact_name || "").slice(0, 80);
  const body = String(p.text || p.message || p.body || p.sms_message || p.note || "").slice(0, 800);
  const now = new Date();

  // Duplicate guard: same type + sender inside 60 seconds is logged once.
  const dedupeKey = "macrodroid:dedupe:" + type + ":" + from;
  if (from && (await kvGet(env, dedupeKey))) {
    return json({ ok: true, duplicate: true });
  }
  if (from) await kvPut(env, dedupeKey, "1", { expirationTtl: 60 });

  const event = { at: now.toISOString(), type, from: name ? name + (from ? " (" + from + ")" : "") : from, text: body };
  const list = (await kvGet(env, "macrodroid:events", "json")) || [];
  list.push(event);
  await kvPut(env, "macrodroid:events", list.slice(-100));

  const owner = ownerChat(env);
  let alert = "skipped";
  if (owner && env.TELEGRAM_BOT_TOKEN) {
    const lines = [
      "Peaceful Motors phone alert",
      (LABELS[type] || type) + (event.from ? " from " + event.from : ""),
      body ? "Message: " + body : "",
      centralTime(now),
      from ? "Call back: tel:" + from.replace(/[^\d+]/g, "") : "",
    ].filter(Boolean);
    const r = await sendTg(env, owner, lines.join("\n"));
    alert = r && r.ok ? "sent" : "failed";
  } else if (!owner) {
    alert = "owner_chat_not_configured";
  } else {
    alert = "telegram_token_missing";
  }
  return json({ ok: true, logged: true, type, alert });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname.replace(/\/+$/, "") || "/";

    if (path === "/health" || (request.method === "GET" && (path === "/" ))) {
      return json(statusObject(env));
    }
    if (path.startsWith("/macrodroid") || path.startsWith("/phone/")) {
      return handleMacro(request, env, url);
    }
    if ((path === "/" || path === "/webhook") && request.method === "POST") {
      return handleTelegram(request, env);
    }
    if (path === "/webhook" && request.method === "GET") return json(statusObject(env));
    return json({ ok: false, error: "not found" }, 404);
  },
};
