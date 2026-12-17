import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";

const SHOP_ID = Deno.env.get("DEFAULT_SHOP_ID") || "a0000000-0000-4000-8000-000000000001";
const SB_URL = Deno.env.get("SUPABASE_URL")!;
const SB_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
  });
}

function timingSafeEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
  return diff === 0;
}

async function verifySvixSignature(req: Request, rawBody: string, secret: string): Promise<boolean> {
  const id = req.headers.get("svix-id") || "";
  const ts = req.headers.get("svix-timestamp") || "";
  const sigHeader = req.headers.get("svix-signature") || "";
  if (!id || !ts || !sigHeader) return false;

  const tsNum = Number(ts);
  if (!Number.isFinite(tsNum) || Math.abs(Math.floor(Date.now() / 1000) - tsNum) > 300) {
    return false;
  }

  const keyPart = secret.startsWith("whsec_") ? secret.slice(6) : secret;
  const keyBytes = Uint8Array.from(atob(keyPart), (c) => c.charCodeAt(0));
  const cryptoKey = await crypto.subtle.importKey(
    "raw",
    keyBytes,
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const signedPayload = new TextEncoder().encode(`${id}.${ts}.${rawBody}`);
  const mac = new Uint8Array(await crypto.subtle.sign("HMAC", cryptoKey, signedPayload));

  for (const part of sigHeader.split(" ")) {
    const [ver, b64] = part.split(",");
    if (ver !== "v1" || !b64) continue;
    try {
      const expected = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
      if (timingSafeEqual(mac, expected)) return true;
    } catch {
      // ignore malformed signature token
    }
  }
  return false;
}

function parseEmailAddress(raw: string): { email: string; name: string | null } {
  const s = String(raw || "").trim();
  const m = s.match(/^(?:"?([^"<]+)"?\s*)?<([^>]+)>$/);
  if (m) return { name: m[1]?.trim() || null, email: m[2].trim().toLowerCase() };
  return { name: null, email: s.toLowerCase() };
}

function stripHtml(html: string): string {
  return html.replace(/<style[\s\S]*?<\/style>/gi, "").replace(/<script[\s\S]*?<\/script>/gi, "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
}

Deno.serve(async (req: Request) => {
  if (req.method === "GET") {
    return json({
      ok: true,
      service: "resend-inbound",
      domain: "send.peacefulmotors.com",
      webhook_secret_configured: Boolean(Deno.env.get("RESEND_WEBHOOK_SECRET")),
      resend_api_key_configured: Boolean(Deno.env.get("RESEND_API_KEY")),
    });
  }
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  const secret = Deno.env.get("RESEND_WEBHOOK_SECRET") || "";
  if (!secret) {
    return json({ error: "RESEND_WEBHOOK_SECRET is not configured in Supabase Edge Function secrets." }, 503);
  }

  const rawBody = await req.text();
  const valid = await verifySvixSignature(req, rawBody, secret);
  if (!valid) return json({ error: "Invalid webhook signature" }, 401);

  let payload: any;
  try {
    payload = JSON.parse(rawBody);
  } catch {
    return json({ error: "Invalid JSON payload" }, 400);
  }

  const eventType = String(payload?.type || "");
  if (eventType !== "email.received" && eventType !== "inbox.email.received") {
    return json({ ok: true, ignored: eventType || "unknown" }, 200);
  }

  const d = payload?.data || {};
  const emailId = String(d.email_id || d.id || req.headers.get("svix-id") || "");
  const parsedFrom = parseEmailAddress(d.from || "");
  const toRaw = Array.isArray(d.to) ? d.to[0] : d.to || "";
  const parsedTo = parseEmailAddress(toRaw);
  const subject = String(d.subject || "(No subject)").slice(0, 300);
  const occurredAt = d.created_at || payload.created_at || new Date().toISOString();

  if (!parsedFrom.email || !parsedFrom.email.includes("@")) {
    return json({ error: "Missing sender email" }, 400);
  }

  let bodyText = String(d.text || (d.html ? stripHtml(d.html) : "") || "").trim();
  const resendApiKey = Deno.env.get("RESEND_API_KEY") || "";
  if (!bodyText && emailId && resendApiKey) {
    try {
      const r = await fetch(`https://api.resend.com/emails/receiving/${encodeURIComponent(emailId)}`, {
        headers: { Authorization: `Bearer ${resendApiKey}` },
      });
      if (r.ok) {
        const full = await r.json();
        bodyText = String(full?.text || (full?.html ? stripHtml(full.html) : "") || "").trim();
      }
    } catch {
      // fall back to subject-only snippet
    }
  }
  if (!bodyText) bodyText = subject;

  const sb = createClient(SB_URL, SB_KEY, { auth: { persistSession: false } });

  if (emailId) {
    const { data: dup } = await sb
      .from("communication_events")
      .select("id")
      .eq("provider", "resend")
      .eq("provider_event_id", emailId)
      .maybeSingle();
    if (dup?.id) return json({ ok: true, duplicate: true, event_id: dup.id });
  }

  const { data: customer } = await sb
    .from("customers")
    .select("id,name")
    .eq("shop_id", SHOP_ID)
    .ilike("email", parsedFrom.email)
    .maybeSingle();

  const { data: existingThread } = await sb
    .from("communication_threads")
    .select("id,unread_count")
    .eq("shop_id", SHOP_ID)
    .ilike("contact_email", parsedFrom.email)
    .order("last_activity_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  const nowIso = new Date().toISOString();
  let threadId = existingThread?.id || null;

  if (threadId) {
    const { error: uErr } = await sb
      .from("communication_threads")
      .update({
        contact_name: parsedFrom.name || customer?.name || undefined,
        customer_id: customer?.id || undefined,
        last_direction: "inbound",
        last_activity_at: occurredAt,
        last_inbound_at: occurredAt,
        unread_count: Number(existingThread?.unread_count || 0) + 1,
        folder: "inbox",
        archived_at: null,
        updated_at: nowIso,
      })
      .eq("id", threadId);
    if (uErr) return json({ error: uErr.message }, 500);
  } else {
    const { data: created, error: cErr } = await sb
      .from("communication_threads")
      .insert({
        shop_id: SHOP_ID,
        customer_id: customer?.id || null,
        contact_name: parsedFrom.name || customer?.name || parsedFrom.email,
        contact_email: parsedFrom.email,
        provider: "resend",
        provider_thread_id: emailId || null,
        last_direction: "inbound",
        last_activity_at: occurredAt,
        last_inbound_at: occurredAt,
        unread_count: 1,
        visibility: "customer",
        folder: "inbox",
      })
      .select("id")
      .single();
    if (cErr) return json({ error: cErr.message }, 500);
    threadId = created.id;
  }

  const { data: ev, error: eErr } = await sb
    .from("communication_events")
    .insert({
      shop_id: SHOP_ID,
      thread_id: threadId,
      customer_id: customer?.id || null,
      channel: "email",
      direction: "inbound",
      provider: "resend",
      provider_event_id: emailId || null,
      status: "received",
      from_email: parsedFrom.email,
      to_email: parsedTo.email || "inbox@send.peacefulmotors.com",
      subject,
      body: bodyText.slice(0, 50000),
      visibility: "customer",
      folder: "inbox",
      occurred_at: occurredAt,
      provider_payload: payload,
    })
    .select("id")
    .single();
  if (eErr) return json({ error: eErr.message }, 500);

  return json({ ok: true, thread_id: threadId, event_id: ev.id });
});
