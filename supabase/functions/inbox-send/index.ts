import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";

const SB_URL = Deno.env.get("SUPABASE_URL")!;
const SB_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const CORS = {
  "access-control-allow-origin": "*",
  "access-control-allow-headers": "authorization, content-type, apikey",
  "access-control-allow-methods": "GET, POST, OPTIONS",
};

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...CORS },
  });
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS });

  const resendKey = Deno.env.get("RESEND_API_KEY") || "";
  const emailFrom = Deno.env.get("EMAIL_FROM") || "Peaceful Motors <support@send.peacefulmotors.com>";

  if (req.method === "GET") {
    return json({
      ok: true,
      service: "inbox-send",
      resend_api_key_configured: Boolean(resendKey),
      webhook_secret_configured: Boolean(Deno.env.get("RESEND_WEBHOOK_SECRET")),
      push_vapid_configured: Boolean(Deno.env.get("VAPID_PUBLIC_KEY") && Deno.env.get("VAPID_PRIVATE_KEY")),
      from_domain: "send.peacefulmotors.com",
      email_from: emailFrom,
    });
  }
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  const auth = req.headers.get("authorization") || "";
  const token = auth.replace(/^Bearer\s+/i, "").trim();
  if (!token) return json({ error: "Staff authentication required." }, 401);

  const sb = createClient(SB_URL, SB_KEY, { auth: { persistSession: false } });
  const { data: userData, error: uErr } = await sb.auth.getUser(token);
  if (uErr || !userData?.user) return json({ error: "Invalid staff session." }, 401);

  const uid = userData.user.id;
  const { data: member } = await sb
    .from("shop_members")
    .select("shop_id,role")
    .eq("user_id", uid)
    .in("role", ["owner", "admin", "service_writer"])
    .limit(1)
    .maybeSingle();
  if (!member?.shop_id) return json({ error: "Owner, admin, or service writer role required." }, 403);

  let body: any;
  try {
    body = await req.json();
  } catch {
    return json({ error: "Invalid JSON body." }, 400);
  }

  const threadId = String(body.thread_id || "").trim();
  const toEmail = String(body.to || "").trim().toLowerCase();
  const subject = String(body.subject || "Peaceful Motors").trim().slice(0, 200);
  const text = String(body.text || "").trim().slice(0, 50000);
  if (!threadId || !toEmail.includes("@") || !text) {
    return json({ error: "thread_id, valid to email, and text are required." }, 400);
  }

  const { data: thread } = await sb
    .from("communication_threads")
    .select("id,shop_id,customer_id,job_id")
    .eq("id", threadId)
    .eq("shop_id", member.shop_id)
    .maybeSingle();
  if (!thread) return json({ error: "Thread not found in your shop." }, 404);

  if (!resendKey) {
    return json({ error: "RESEND_API_KEY is not configured in Supabase Edge Function secrets." }, 503);
  }

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { "content-type": "application/json", authorization: `Bearer ${resendKey}` },
    body: JSON.stringify({
      from: emailFrom,
      to: [toEmail],
      reply_to: "frederickm@peacefulmotors.com",
      subject,
      text,
    }),
  });
  const resData = await res.json().catch(() => ({}));
  if (!res.ok) {
    return json({ error: resData?.message || "Resend send failed", detail: resData }, res.status);
  }

  const nowIso = new Date().toISOString();
  const { data: ev, error: evErr } = await sb
    .from("communication_events")
    .insert({
      shop_id: member.shop_id,
      owner_user_id: uid,
      thread_id: thread.id,
      customer_id: thread.customer_id || null,
      job_id: thread.job_id || null,
      channel: "email",
      direction: "outbound",
      provider: "resend",
      provider_event_id: resData?.id || null,
      status: "sent",
      from_email: emailFrom,
      to_email: toEmail,
      subject,
      body: text,
      visibility: "customer",
      folder: "sent",
      occurred_at: nowIso,
      provider_payload: resData,
    })
    .select("id")
    .single();
  if (evErr) return json({ error: "Email sent but failed to log event: " + evErr.message }, 500);

  await sb
    .from("communication_threads")
    .update({
      last_direction: "outbound",
      last_activity_at: nowIso,
      last_outbound_at: nowIso,
      updated_at: nowIso,
    })
    .eq("id", thread.id)
    .eq("shop_id", member.shop_id);

  return json({ ok: true, id: resData?.id, event_id: ev.id });
});
