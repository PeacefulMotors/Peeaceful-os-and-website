// peaceful-os-app-router — Academy/App static pricing pages (2026-12-07)
// Base: live version with academy link/MIME repair (2026-10-04).
// Change: serve static maroon pricing HTML for academy.peacefulmotors.com/plans
// and app.peacefulmotors.com/pricing from jsDelivr (GitHub raw), free CDN.
var SUPABASE_BASE = "https://xsqjskbcmsjzkumbsrti.supabase.co/functions/v1";
var GHPAGES = "https://cdn.jsdelivr.net/gh/PeacefulMotors/Peeaceful-os-and-website@main";
var GHSHOP = "https://cdn.jsdelivr.net/gh/PeacefulMotors/peaceful-motors-shop@main";
var HOST_TO_FUNCTION = {
  "inspect.peacefulmotors.com": "inspect",
  "owner.peacefulmotors.com": "owner-app",
  "tech.peacefulmotors.com": "tech-app",
  "customer.peacefulmotors.com": "customer-app",
  "booking.peacefulmotors.com": "booking-page",
  "schedule.peacefulmotors.com": "scheduler",
  "customers.peacefulmotors.com": "customer-database-app",
  "contacts.peacefulmotors.com": "customer-database-app",
  "academy.peacefulmotors.com": "shop-app-academy",
  "app.peacefulmotors.com": "peaceful-motors-app"
};
var ACADEMY_HOST = "academy.peacefulmotors.com";
var APP_HOST = "app.peacefulmotors.com";
var ACADEMY_PATH_TO_FUNCTION = { "/video-studio": "video-studio", "/video-studio/": "video-studio" };
var STATIC_PAGES = {
  "academy.peacefulmotors.com:/plans": GHPAGES + "/academy/plans/index.html",
  "academy.peacefulmotors.com:/plans/": GHPAGES + "/academy/plans/index.html",
  "app.peacefulmotors.com:/pricing": GHPAGES + "/app/pricing/index.html",
  "app.peacefulmotors.com:/pricing/": GHPAGES + "/app/pricing/index.html",
  "app.peacefulmotors.com:/estimate": GHSHOP + "/estimate-builder.html",
  "app.peacefulmotors.com:/estimate/": GHSHOP + "/estimate-builder.html"
};
var LINK_REWRITE_HOSTS = new Set(["owner.peacefulmotors.com", "tech.peacefulmotors.com", ACADEMY_HOST, APP_HOST, "customer.peacefulmotors.com"]);
var RAW_ACADEMY = SUPABASE_BASE + "/shop-app-academy";
var RAW_VIDEO = SUPABASE_BASE + "/video-studio";
var APP_HTML_CSP = "default-src 'self'; script-src 'self' 'unsafe-inline' https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https://cdn.jsdelivr.net https://peacefulmotors.com https://*.r2.dev; media-src 'self' data: blob: https://*.r2.dev; connect-src 'self' https://xsqjskbcmsjzkumbsrti.supabase.co https://*.r2.dev https://vpic.nhtsa.dot.gov; worker-src 'self'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'";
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
function rewriteAcademyLinks(text) {
  return text.split(RAW_VIDEO).join("https://" + ACADEMY_HOST + "/video-studio").split(RAW_ACADEMY).join("https://" + ACADEMY_HOST + "/");
}
var worker_default = {
  async fetch(request) {
    const incoming = new URL(request.url);
    const staticKey2 = incoming.hostname + ":" + incoming.pathname;
    if (STATIC_PAGES[staticKey2] && request.method === "GET") {
      try {
        const upstream = await fetch(STATIC_PAGES[staticKey2], { headers: { "User-Agent": "PeacefulOSRouter/1.0" } });
        if (upstream.ok) {
          const text = await upstream.text();
          const headers = securityHeaders(new Headers({ "content-type": "text/html; charset=utf-8", "content-security-policy": APP_HTML_CSP }));
          return new Response(text, { status: 200, headers });
        }
      } catch (e) { /* fall through to proxy */ }
    }
    let fn = HOST_TO_FUNCTION[incoming.hostname];
    if (!fn) {
      return new Response("Peaceful OS route not configured", {
        status: 404,
        headers: securityHeaders(new Headers({ "content-type": "text/plain; charset=utf-8" }))
      });
    }
    const isAcademy = incoming.hostname === ACADEMY_HOST;
    if (isAcademy && ACADEMY_PATH_TO_FUNCTION[incoming.hostname]) fn = ACADEMY_PATH_TO_FUNCTION[incoming.hostname];
    const upstream = new URL(`${SUPABASE_BASE}/${fn}`);
    upstream.search = incoming.search;
    const init = {
      method: request.method,
      headers: new Headers(request.headers),
      redirect: "manual"
    };
    init.headers.set("X-Forwarded-Host", incoming.hostname);
    init.headers.set("X-Peaceful-Edge", "cloudflare");
    init.headers.delete("host");
    if (["GET", "HEAD"].includes(request.method)) {
      /* no body */
    } else {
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
    const isDocRequest = request.method === "GET" && !incoming.searchParams.has("api") && response.status === 200 && (ct.startsWith("text/plain") || ct.startsWith("text/html"));
    if (isDocRequest && LINK_REWRITE_HOSTS.has(incoming.hostname)) {
      const text = await response.text();
      if (!looksLikeHtml(text)) {
        return new Response(text, { status: response.status, statusText: response.statusText, headers });
      }
      if (isAcademy) {
        headers.set("content-type", "text/html; charset=utf-8");
        headers.set("content-security-policy", APP_HTML_CSP);
      }
      headers.delete("content-length");
      return new Response(rewriteAcademyLinks(text), { status: response.status, statusText: response.statusText, headers });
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
