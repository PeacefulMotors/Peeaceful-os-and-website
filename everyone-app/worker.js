// peaceful-os-app-router (2026-12-17)
// Routes Peaceful OS subdomains to Supabase Edge Functions and static maroon pages on jsDelivr.
var SUPABASE_BASE = "https://xsqjskbcmsjzkumbsrti.supabase.co/functions/v1";
var GHPAGES = "https://cdn.jsdelivr.net/gh/PeacefulMotors/Peeaceful-os-and-website@main";
var HOST_TO_FUNCTION = {
  "inspect.peacefulmotors.com": "inspect",
  "inspects.peacefulmotors.com": "inspect-public",
  "owner.peacefulmotors.com": "owner-app",
  "tech.peacefulmotors.com": "tech-app",
  "customer.peacefulmotors.com": "customer-app",
  "booking.peacefulmotors.com": "booking-page",
  "schedule.peacefulmotors.com": "scheduler",
  "customers.peacefulmotors.com": "customer-database-app",
  "contacts.peacefulmotors.com": "customer-database-app",
  "academy.peacefulmotors.com": "shop-app-academy",
  "app.peacefulmotors.com": "peaceful-motors-app",
  "beta.peacefulmotors.com": "peaceful-os-public"
};
var INSPECTS_HOST = "inspects.peacefulmotors.com";
var INSPECT_HOST = "inspect.peacefulmotors.com";
// Booking paths on inspect.peacefulmotors.com are served by inspect-public (same booking form as inspects).
var INSPECT_BOOKING_PATHS = [/^\/book(\/.*)?$/, /^\/confirmed(\/.*)?$/, /^\/booking\/confirmed$/, /^\/api\/book(\/.*)?$/, /^\/api\/booking-status$/];
function isInspectBookingPath(pathname) {
  return INSPECT_BOOKING_PATHS.some(function (re) { return re.test(pathname); });
}
var PATH_PASSTHROUGH_HOSTS = new Set([INSPECTS_HOST]);
var ACADEMY_HOST = "academy.peacefulmotors.com";
var APP_HOST = "app.peacefulmotors.com";
var ACADEMY_PATH_TO_FUNCTION = {
  "/video-studio": "video-studio",
  "/video-studio/": "video-studio"
};
var OWNER_HOST = "owner.peacefulmotors.com";
var OWNER_PATH_TO_FUNCTION = {
  "/labor-studio": "labor-studio",
  "/labor-studio/": "labor-studio",
  "/estimate-print": "estimate-print",
  "/estimate-print/": "estimate-print",
  "/estimate-workbench": "estimate-workbench",
  "/estimate-workbench/": "estimate-workbench",
  "/quantum-assist": "quantum-assist",
  "/quantum-assist/": "quantum-assist"
};
var STATIC_PAGES = {
  "academy.peacefulmotors.com:/plans": GHPAGES + "/academy/plans/index.html",
  "academy.peacefulmotors.com:/plans/": GHPAGES + "/academy/plans/index.html",
  "app.peacefulmotors.com:/pricing": GHPAGES + "/app/pricing/index.html",
  "app.peacefulmotors.com:/pricing/": GHPAGES + "/app/pricing/index.html",
  "app.peacefulmotors.com:/estimate": GHPAGES + "/app/estimate/index.html",
  "app.peacefulmotors.com:/estimate/": GHPAGES + "/app/estimate/index.html"
};
var RAW_LINK_REWRITES = [
  [SUPABASE_BASE + "/video-studio", "https://" + ACADEMY_HOST + "/video-studio"],
  [SUPABASE_BASE + "/shop-app-academy", "https://" + ACADEMY_HOST + "/"],
  [SUPABASE_BASE + "/estimate-workbench", "https://" + APP_HOST + "/estimate"],
  [SUPABASE_BASE + "/labor-studio", "https://" + OWNER_HOST + "/labor-studio"],
  [SUPABASE_BASE + "/estimate-print", "https://" + OWNER_HOST + "/estimate-print"],
  [SUPABASE_BASE + "/quantum-assist", "https://" + OWNER_HOST + "/quantum-assist"],
  [SUPABASE_BASE + "/booking-page", "https://peacefulmotors.com/book"],
  [SUPABASE_BASE + "/scheduler", "https://schedule.peacefulmotors.com/"],
  [SUPABASE_BASE + "/customer-database-app", "https://customers.peacefulmotors.com/"],
  [SUPABASE_BASE + "/inspect-public", "https://" + INSPECT_HOST + "/book"],
  ['href="' + SUPABASE_BASE + '/inspect"', 'href="https://' + INSPECT_HOST + '/"'],
  ["href='" + SUPABASE_BASE + "/inspect'", "href='https://" + INSPECT_HOST + "/'"]
];
var APP_HTML_CSP = "default-src 'self'; script-src 'self' 'unsafe-inline' https://cdn.jsdelivr.net https://static.cloudflareinsights.com; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https: https://*.r2.dev; media-src 'self' data: blob: https://*.r2.dev; connect-src 'self' https://xsqjskbcmsjzkumbsrti.supabase.co https://*.r2.dev https://vpic.nhtsa.dot.gov https://*.peacefulmotors.com https://peacefulmotors.com https://cloudflareinsights.com; worker-src 'self'; frame-ancestors 'none'; base-uri 'self'; form-action 'self' https://*.peacefulmotors.com https://peacefulmotors.com https://checkout.stripe.com";

function securityHeaders(headers) {
  headers.set("X-Content-Type-Options", "nosniff");
  headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  headers.set("Permissions-Policy", "camera=(self), microphone=(self), geolocation=(self)");
  headers.set("Cache-Control", "no-store");
  return headers;
}

function looksLikeHtml(text) {
  const start = text.slice(0, 512).trimStart().toLowerCase();
  return start.startsWith("<!doctype html") || start.startsWith("<html");
}

function rewriteAppLinks(text) {
  let out = text;
  for (const [from, to] of RAW_LINK_REWRITES) {
    out = out.split(from).join(to);
  }
  return out;
}

// App chunk color fix (2026-12-17 overhaul check): app.peacefulmotors.com is the compiled Next.js
// peaceful-motors-app Worker. Its signed-in invoice and parts screens carried blue / purple colors.
// The router serves that one chunk from the app's workers.dev origin with those colors mapped to brand colors.
var APP_CHUNK_PATH = "/_next/static/chunks/3j-24vliqy252.js";
var APP_ORIGIN = "https://peaceful-motors-app.peacefulmotors.workers.dev";
var APP_CHUNK_COLOR_FIXES = [
  ['background:"#eef4ff"', 'background:"#F6ECEC"'],
  ['color:"#102a43"', 'color:"#2D2521"'],
  ['background:"#5b21b6"', 'background:"#6C030D"'],
  ['color:"#a8c5e8"', 'color:"#6C030D"']
];
async function serveAppChunk(request) {
  let upstream;
  try {
    upstream = await fetch(APP_ORIGIN + APP_CHUNK_PATH, { method: "GET" });
  } catch {
    return new Response("", { status: 502 });
  }
  if (!upstream.ok) return upstream;
  let text = await upstream.text();
  for (const [from, to] of APP_CHUNK_COLOR_FIXES) text = text.split(from).join(to);
  const headers = new Headers(upstream.headers);
  headers.set("content-type", "text/javascript; charset=utf-8");
  headers.set("cache-control", "no-cache");
  headers.set("x-content-type-options", "nosniff");
  headers.delete("content-length");
  headers.delete("content-encoding");
  headers.delete("etag");
  if (request.method === "HEAD") return new Response(null, { status: 200, headers });
  return new Response(text, { status: 200, headers });
}

var worker_default = {
  async fetch(request) {
    const incoming = new URL(request.url);
    if (incoming.hostname === APP_HOST && incoming.pathname === APP_CHUNK_PATH && (request.method === "GET" || request.method === "HEAD")) {
      return serveAppChunk(request);
    }
    const staticKey2 = incoming.hostname + ":" + incoming.pathname;
    if (STATIC_PAGES[staticKey2] && (request.method === "GET" || request.method === "HEAD")) {
      try {
        const upstream = await fetch(STATIC_PAGES[staticKey2], {
          method: request.method,
          headers: { "User-Agent": "PeacefulOSRouter/1.0" }
        });
        if (upstream.ok) {
          const headers = securityHeaders(new Headers({
            "content-type": "text/html; charset=utf-8",
            "content-security-policy": APP_HTML_CSP
          }));
          if (request.method === "HEAD") {
            return new Response(null, { status: 200, headers });
          }
          const text = await upstream.text();
          return new Response(text, { status: 200, headers });
        }
      } catch (e) { /* fall through to proxy */ }
    }

    let fn = HOST_TO_FUNCTION[incoming.hostname];
    const inspectBooking = incoming.hostname === INSPECT_HOST && isInspectBookingPath(incoming.pathname);
    if (inspectBooking) fn = "inspect-public";
    if (!fn) {
      return new Response("Peaceful OS route not configured", {
        status: 404,
        headers: securityHeaders(new Headers({ "content-type": "text/plain; charset=utf-8" }))
      });
    }

    const isAcademy = incoming.hostname === ACADEMY_HOST;
    if (isAcademy && ACADEMY_PATH_TO_FUNCTION[incoming.pathname]) {
      fn = ACADEMY_PATH_TO_FUNCTION[incoming.pathname];
    }
    const isOwnerTool = incoming.hostname === OWNER_HOST && Boolean(OWNER_PATH_TO_FUNCTION[incoming.pathname]);
    if (isOwnerTool) {
      fn = OWNER_PATH_TO_FUNCTION[incoming.pathname];
    }

    const passPath = (PATH_PASSTHROUGH_HOSTS.has(incoming.hostname) || inspectBooking) && incoming.pathname !== "/"
      ? incoming.pathname
      : "";
    const upstream = new URL(`${SUPABASE_BASE}/${fn}${passPath}`);
    upstream.search = incoming.search;

    const init = {
      method: request.method,
      headers: new Headers(request.headers),
      redirect: "manual"
    };
    init.headers.set("X-Forwarded-Host", incoming.hostname);
    init.headers.set("X-Peaceful-Edge", "cloudflare");
    init.headers.delete("host");
    if (!["GET", "HEAD"].includes(request.method)) {
      init.body = request.body;
    }

    let response;
    try {
      response = await fetch(upstream.toString(), init);
    } catch {
      return new Response("Peaceful OS upstream temporarily unavailable", {
        status: 502,
        headers: securityHeaders(new Headers({ "content-type": "text/plain; charset=utf-8" }))
      });
    }

    const headers = securityHeaders(new Headers(response.headers));
    const ct = (headers.get("content-type") || "").toLowerCase();
    const isDocRequest = request.method === "GET"
      && !incoming.searchParams.has("api")
      && response.status === 200
      && (ct.startsWith("text/plain") || ct.startsWith("text/html"));

    if (isDocRequest) {
      const text = await response.text();
      if (!looksLikeHtml(text)) {
        return new Response(text, { status: response.status, statusText: response.statusText, headers });
      }
      headers.set("content-type", "text/html; charset=utf-8");
      headers.set("content-security-policy", APP_HTML_CSP);
      headers.delete("content-length");
      const body = rewriteAppLinks(text);
      return new Response(body, { status: response.status, statusText: response.statusText, headers });
    }

    if (request.method === "HEAD" && response.status === 200 && (ct.startsWith("text/plain") || ct.startsWith("text/html"))) {
      headers.set("content-type", "text/html; charset=utf-8");
      headers.set("content-security-policy", APP_HTML_CSP);
    }

    return new Response(response.body, {
      status: response.status,
      statusText: response.statusText,
      headers
    });
  }
};

export {
  worker_default as default
};
