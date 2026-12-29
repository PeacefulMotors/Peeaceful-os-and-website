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
var APP_HTML_CSP = "default-src 'self'; script-src 'self' 'unsafe-inline' https://cdn.jsdelivr.net https://static.cloudflareinsights.com; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https: https://*.r2.dev; media-src 'self' data: blob: https://*.r2.dev https://xsqjskbcmsjzkumbsrti.supabase.co; connect-src 'self' https://xsqjskbcmsjzkumbsrti.supabase.co https://*.r2.dev https://vpic.nhtsa.dot.gov https://*.peacefulmotors.com https://peacefulmotors.com https://cloudflareinsights.com; worker-src 'self'; frame-ancestors 'none'; base-uri 'self'; form-action 'self' https://*.peacefulmotors.com https://peacefulmotors.com https://checkout.stripe.com";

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


// Public call path, service links, and legal information (2026-12-29).
// Applies only to Peaceful Inspect and Peaceful Academy HTML.
var PM_PRO = "https://buy.stripe.com/5kQdR91GJ0wt0VI7AQbo40Q";
var PM_SHOP = "https://buy.stripe.com/eVq7sL8574MJfQCdZebo40R";
var PM_PPI = "https://book.stripe.com/9B6dR94SVa736g208obo40v";
var PM_HOLD = "https://book.stripe.com/00wfZhgBDcfb8oa7AQbo40p";
var PM_QUOTE = "https://leads.peacefulmotors.com/#estimate";

var PM_PUBLIC_CSS = [
"@media screen {",
".pmx-header{box-sizing:border-box;height:auto!important;min-height:0!important;display:flex;flex-wrap:wrap;align-items:center;gap:8px 16px;padding:10px 16px!important;background:#fffdf8!important;color:#211a18;border-bottom:3px solid #6c030d;width:100%;font-family:Arial,sans-serif}",
".pmx-cta{display:flex;align-items:center;flex-wrap:wrap;gap:6px;box-sizing:border-box;margin:0;font-family:Arial,sans-serif}",
".pmx-cta a,.pmx-btn{display:inline-flex!important;align-items:center;justify-content:center;box-sizing:border-box;min-height:44px;padding:8px 12px;border:1px solid #6c030d;border-radius:4px;text-decoration:none!important;font:700 13px/1.25 Arial,sans-serif;text-align:center;background:#fffdf8;color:#6c030d!important}",
".pmx-cta a.pmx-primary,.pmx-btn.pmx-primary{background:#6c030d!important;color:#fff!important;border-color:#6c030d}",
".pmx-cta .pmx-call{gap:6px}.pmx-call b{font-weight:700}",
".pmx-facts{box-sizing:border-box;background:#fffdf8;color:#211a18;border:1px solid #ddd3c7;border-left:4px solid #6c030d;border-radius:4px;padding:8px 10px;margin:10px 0;font:13px/1.3 Arial,sans-serif}",
".pmx-facts p{margin:3px 0!important}.pmx-prices{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:4px;margin:6px 0}",
".pmx-prices a{display:block;background:#efe7dc;color:#211a18!important;text-decoration:none;padding:4px 6px;border-radius:3px;font-size:13px}",
".pmx-prices b{display:block;font-size:11px;color:#6c625e}.pmx-prices small{font-size:11px}",
".pmx-legal{display:flex;flex-wrap:wrap;justify-content:center;align-items:center;gap:4px 18px;margin:12px 0 4px;font:700 13px Arial,sans-serif}",
".pmx-legal a{display:inline-flex;align-items:center;min-height:38px;text-decoration:underline;text-underline-offset:3px;color:#6c030d!important}",
".pmx-updated{font:12px/1.4 Arial,sans-serif;color:#6c625e!important;margin:4px 0!important;text-align:center}",
".pmx-footer{background:#fffdf8!important;color:#211a18!important}",
".pmx-service{box-sizing:border-box;margin:20px 0;padding:18px;background:#fffdf8;color:#211a18;border:1px solid #ddd3c7;border-top:3px solid #6c030d;border-radius:4px;font-family:Arial,sans-serif}",
".pmx-service h2{margin:0 0 8px;font:700 24px/1.2 Georgia,serif;color:#211a18}.pmx-service p{margin:0 0 12px;line-height:1.5}",
".pmx-actions{display:flex;flex-wrap:wrap;gap:8px;align-items:center}",
".pmx-legal-doc{max-width:800px;margin:0 auto;padding:24px 18px;font:17px/1.6 Georgia,serif}.pmx-legal-doc a{color:#6c030d}",
".pmx-dashnav{display:inline-flex;align-items:center;min-height:40px}",
"}",
".pmx-inspect-home .pub-hero{padding:18px 0 16px;align-items:start}",
".pmx-inspect-home .pub-hero .eyebrow{margin:0 0 4px}",
".pmx-inspect-home .pub-hero h1{font-size:clamp(28px,4vw,48px);margin:0 0 8px;line-height:1.1}",
".pmx-inspect-home .pub-hero .lede{font-size:15px;line-height:1.4;margin:0 0 10px}",
".pmx-inspect-home .brand-tag{display:inline!important;text-transform:none;letter-spacing:0;font-size:15px}",
"@media screen and (max-width:800px){",
".pmx-header{gap:6px 8px!important;padding:6px 10px!important;position:relative!important}",
".pmx-header>.brand,.pmx-header>a:first-child{flex-shrink:0}",
".pmx-header .pmx-cta{order:5;width:100%;display:grid;grid-template-columns:minmax(0,1.8fr) minmax(0,1fr) minmax(0,1fr)}",
".pmx-header .pmx-cta a{padding:5px 4px;font-size:12px}",
".pmx-header .pmx-cta .pmx-call{flex-direction:column;gap:0}",
".pmx-header .pubnav{display:none}",
".pmx-header .hdr-right{margin-left:auto;font-size:11px}",
".pmx-inspect-home .wrap{padding-top:0!important}",
".pmx-inspect-home .pub-hero{padding:10px 0}",
".pmx-inspect-home .pub-hero h1{font-size:27px;margin-bottom:5px}",
".pmx-inspect-home .pub-hero .lede{font-size:13px;line-height:1.3;margin-bottom:4px}",
".pmx-facts{font-size:12px;padding:6px 8px;margin:7px 0}",
".pmx-inspect-home .hero-actions{display:flex;flex-wrap:wrap;gap:6px}",
".pmx-inspect-home .hero-actions>*{margin:0!important;padding:8px 10px!important;min-height:42px;font-size:12px}",
"}",
".pmx-academy-nav{background:#6c030d;color:#fff;padding:8px 18px 14px;border-radius:0 0 14px 14px;margin:-14px 0 14px}",
".pmx-academy-brand{font:700 18px Georgia,serif;color:#6c030d!important;text-decoration:none}",
"@media screen and (max-width:800px){.pmx-academy-nav .pmx-cta{grid-template-columns:1fr 1fr}.pmx-academy-nav .pmx-call{grid-column:1/-1;flex-direction:row}.pmx-academy-nav .pmx-cta{grid-template-columns:repeat(2,minmax(0,1fr))}}",
"@media screen and (max-width:480px){.pmx-plans .pmx-cta{display:flex}}",
"body:has(#app:not(.hide)) .pmx-inspect-home .pmx-header .pmx-desktop-dash{display:none}",
"@media print{.pmx-cta{display:none}}"
].join("\n");


PM_PUBLIC_CSS += ".pmx-academy-nav .pmx-cta a.pmx-primary{background:#fffdf8!important;color:#6c030d!important;border-color:#fffdf8}.pmx-academy-nav{border-top:0}";
PM_PUBLIC_CSS += "@media screen and (max-width:800px){.pmx-inspect-home .pmx-header{padding-top:8px!important}.pmx-inspect-home .pmx-header>a.brand{width:145px;flex:0 0 145px;height:44px;overflow:hidden;position:relative}.pmx-inspect-home .pmx-header>a.brand .brand-crop{transform:scale(.77);transform-origin:left top;width:188px}.pmx-inspect-home .brand-tag{font-size:13px!important;padding-left:6px;margin-left:0}.pmx-inspect-home .pmx-header #shopName{display:none}}";

PM_PUBLIC_CSS += "@media screen and (max-width:800px){.pmx-plans nav:not(.pmx-cta){width:100%;margin:0;justify-content:flex-start;flex-wrap:wrap;gap:6px 14px}.pmx-plans .pmx-cta{grid-template-columns:1fr 1fr}.pmx-plans>a.brand{width:150px;height:auto}}";
function pmxLegal(brand, kind) {
  var title = {privacy:"Privacy Policy", terms:"Terms of Service", disclaimer:"Disclaimer", cookies:"Cookie Notice", notfound:"Page not found"}[kind];
  var sections;
  if (kind === "privacy") {
    sections = [
      ["Information we collect", "We collect the contact details, vehicle information, location details, and messages you provide when you book or request a service, apply for work, or use a training account. Inspection photos and records are kept as part of the service record."],
      ["How information is used", "We use this information to respond to requests, schedule and perform services, prepare reports, provide training access, process payments, and meet legal obligations."],
      ["Service providers", "Cloudflare hosts and delivers our websites and may provide aggregate website analytics. Supabase supports our applications and stores service records. Stripe processes payments; card details are entered on Stripe's checkout pages. Email and messaging providers may be used to communicate about your service."],
      ["Your choices", "You may ask to access, correct, or delete information we hold about you, subject to records we must retain. We may verify your identity before completing a request."],
      ["Related services", "If you choose to send a quote request through Peaceful Leads, the information you submit is sent to that form so we can respond."]
    ];
  } else if (kind === "terms") {
    sections = [
      ["Using this website", "By using this website, you agree to these terms. Provide accurate contact, vehicle, and location information when making a request."],
      ["Bookings and payments", "A request does not confirm an appointment until Peaceful Motors confirms it. Prices are shown in US dollars. Payments made through Stripe are processed by Stripe. Any booking hold is credited toward the applicable job as described during checkout."],
      ["Approval before work", "We provide the findings, scope, and expected cost and obtain written approval before any work begins. Repairs arising from an inspection require a separate estimate and your approval."],
      ["Safe access", "Provide a safe location and access to the vehicle for mobile service. We may reschedule if a location is unsafe or the requested work cannot be completed safely."],
      ["Related policies", "Peaceful Motors also publishes general service terms, warranty information, and limits of liability on peacefulmotors.com. Nothing in these terms limits rights that applicable law does not allow to be limited."]
    ];
  } else if (kind === "cookies") {
    sections = [
      ["Cookies and browser storage", "Cookies and similar browser storage are small pieces of information saved in your browser. They help websites remember settings, keep you signed in, and protect the service."],
      ["What we use", "This website uses browser storage to keep signed-in users signed in and to support booking, inspection, or training features. Peaceful Motors may remember display preferences and recent booking details in your browser."],
      ["Security and analytics", "Cloudflare delivers and protects our websites and may use essential cookies for security. Cloudflare Web Analytics may collect aggregate information about visits and page performance without advertising cookies."],
      ["Payments and other websites", "Payments take place on Stripe's checkout pages. Stripe and other websites we link to use their own cookies according to their own policies."],
      ["Your choices", "You can block or delete cookies and site data in your browser settings. Doing so may sign you out or prevent some features from working. See our Privacy Policy for more information."]
    ];
  } else if (kind === "notfound") {
    sections = [
      ["We could not find that page", "The address may have changed, or the page may no longer exist. Return to the " + brand + " home page, or call 314-919-7456 for help."]
    ];
  } else {
    sections = [
      ["General information", "Content on this website is general information. It does not replace an in-person diagnosis, an inspection, or a written estimate for your vehicle."],
      ["Inspections and repairs", "An inspection describes the condition observed at the time it is performed. Some conditions may not be visible or testable. Final service scope and cost depend on the vehicle and require written approval before any work begins."],
      ["Training", "Peaceful Academy provides independent training and preparation. It does not issue official ASE certification."],
      ["Linked websites", "External websites, including payment providers, operate under their own terms and privacy policies."]
    ];
  }
  var inspect = brand === "Peaceful Inspect";
  var cta = inspect
    ? pmxCta("/book", "https://peacefulmotors.com/dashkit")
    : '<nav class="pmx-cta" aria-label="Academy access"><a class="pmx-primary" href="https://academy.peacefulmotors.com/plans">Enroll</a><a href="https://academy.peacefulmotors.com/#auth">Sign in</a><a class="pmx-call" href="tel:+13149197456">Call 314-919-7456</a></nav>';
  var body = '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#6c030d"><title>' + title + ' | ' + brand + '</title><style>body{margin:0;background:#faf7f1;color:#211a18}footer{padding:24px 16px;background:#fffdf8;text-align:center;font:14px Arial,sans-serif;border-top:1px solid #ddd3c7}h1{color:#6c030d}h2{font-size:22px;margin-top:28px}' + PM_PUBLIC_CSS + '</style></head><body><header class="pmx-header" style="justify-content:space-between"><a class="pmx-academy-brand" href="/">' + brand + '</a>' + cta + '</header><main class="pmx-legal-doc"><h1>' + title + '</h1><p>Last updated December 29, 2026</p>';
  for (var i = 0; i < sections.length; i++) body += '<h2>' + sections[i][0] + '</h2><p>' + sections[i][1] + '</p>';
  body += '<p>See also the <a href="https://peacefulmotors.com/privacy">Peaceful Motors Privacy Policy</a>, <a href="https://peacefulmotors.com/terms">Peaceful Motors Terms</a>, and <a href="https://peacefulmotors.com/limits-and-liability">Limits and Liability</a>.</p>';
  body += '<h2>Contact</h2><p>' + brand + '<br>Greater St. Louis (Missouri and Illinois)<br><a href="tel:+13149197456">314-919-7456</a><br><a href="mailto:frederickm@peacefulmotors.com">frederickm@peacefulmotors.com</a></p></main><footer class="pmx-footer"><strong>' + brand + '</strong>' + pmxFooter() + '</footer></body></html>';
  if (kind === "notfound") {
    body = body.replace("<head>", '<head><meta name="robots" content="noindex">');
    body = body.replace("</main>", '<p><a class="pmx-btn pmx-primary" href="/">Back to ' + brand + '</a></p></main>');
  }
  return body;
}

function pmxFooter() {
  return '<nav class="pmx-legal" aria-label="Legal"><a href="/privacy">Privacy</a><a href="/terms">Terms</a><a href="/disclaimer">Disclaimer</a><a href="/cookies">Cookies</a><a href="mailto:frederickm@peacefulmotors.com">frederickm@peacefulmotors.com</a></nav><p class="pmx-updated">Last updated: <time datetime="2026-12-29">December 29, 2026</time></p>';
}
function pmxCta(book, dash) {
  return '<nav class="pmx-cta" aria-label="Call or book"><a class="pmx-primary pmx-call" href="tel:+13149197456"><b>Call / Book</b> <span>314-919-7456</span></a><a href="' + book + '">Book now</a><a href="' + dash + '">Dash Cams</a></nav>';
}
function pmxReplace(text, from, to) {
  return text.split(from).join(to);
}

var PMX_PHONE_SCRIPT = "<script>(function(){function run(){var w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT),n,list=[];while(n=w.nextNode())list.push(n);list.forEach(function(t){var p=t.parentElement;if(!p||p.closest('a,script,style,textarea,input,select,option,button,#app,[contenteditable=true]'))return;var s=t.nodeValue,re=/(?:\\+?1[\\s.-]?)?\\(?314\\)?[\\s.-]?919[\\s.-]?7456/g;if(!re.test(s))return;re.lastIndex=0;var f=document.createDocumentFragment(),last=0,m;while(m=re.exec(s)){f.appendChild(document.createTextNode(s.slice(last,m.index)));var a=document.createElement('a');a.href='tel:+13149197456';a.textContent='314-919-7456';f.appendChild(a);last=m.index+m[0].length;}f.appendChild(document.createTextNode(s.slice(last)));t.replaceWith(f);});}var pending=false;function start(){run();new MutationObserver(function(){if(pending)return;pending=true;setTimeout(function(){pending=false;run();},0);}).observe(document.body,{childList:true,subtree:true,characterData:true});}if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start);else start();})();<\/script>";

function pmxEnhance(text, host, path) {
  if (text.indexOf('id="pmx-public-style"') !== -1) return text;
  var inspect = host === INSPECT_HOST;
  var home = inspect && (path === "/" || path === "/index.html");
  var plans = !inspect && (path === "/plans" || path === "/plans/");
  var out = text;

  if (inspect) {
    out = pmxReplace(out, '<span class="brand-tag">Inspect</span>', '<span class="brand-tag">Peaceful Inspect</span>');
    out = out.replace(/<a class="nav-book" href="\/book">Book<\/a>/, "");
    if (out.indexOf("</header>") !== -1) {
      out = out.replace(/<header\b([^>]*)class="site-header"([^>]*)>/, function(m, a, b) { return '<header class="site-header pmx-header"' + a + b + '>'; });
      var end = out.indexOf("</header>");
      out = out.slice(0, end) + pmxCta("/book", "https://peacefulmotors.com/dashkit") + out.slice(end);
    }
    if (home) {
      out = pmxReplace(out, "<body>", '<body class="pmx-inspect-home">');
      var facts = '<div class="pmx-facts" aria-label="Pricing, service area, and approval policy"><p><strong>Service area:</strong> Greater St. Louis (Missouri and Illinois)</p><div class="pmx-prices"><a href="https://peacefulmotors.com/prices"><b>Standard repair</b> $125/hr</a><a href="https://peacefulmotors.com/prices"><b>European</b> $155/hr</a><a href="https://peacefulmotors.com/prices"><b>Diesel</b> $165/hr <small>(1.5-hr min)</small></a><a href="https://peacefulmotors.com/prices"><b>Diagnostic</b> $110</a><a href="/book?service=standard_ppi"><b>PPI</b> from $199</a><a href="https://peacefulmotors.com/dashkit"><b>Dash Cams</b> from $129</a></div><p><strong>Written approval before any work</strong></p></div>';
      out = pmxReplace(out, '<div class="hero-actions">', facts + '<div class="hero-actions">');

      var links = {
        "Pre-purchase inspection": PM_PPI,
        "EV / hybrid pre-purchase": "https://book.stripe.com/7sY8wPdprdjf6g27AQbo40w",
        "Exotic / supercar": "https://book.stripe.com/9B65kDfxzgvrawibR6bo40x",
        "Classic / collector": "https://book.stripe.com/eVqfZhclnbb7dIu6wMbo40y",
        "Motorcycle / powersports": "https://book.stripe.com/fZu8wPgBD7YVgUG4oEbo40z",
        "Commercial van / light truck": "https://book.stripe.com/fZu28r8576UR0VIcVabo40A",
        "RV / motorhome": "https://book.stripe.com/9B63cv2KNa730VI1csbo40B",
        "Check-engine / warning lights": "https://book.stripe.com/28E6oH7134MJfQC6wMbo40C",
        "Mechanical concern": "https://book.stripe.com/dRmcN50CF6UR5bY7AQbo40D",
        "Used vehicle for a family member": "https://book.stripe.com/14A3cvfxzdjf1ZMf3ibo40E",
        "I am selling / pre-sale": "https://book.stripe.com/14A9ATdprbb77k608obo40F",
        "Post-repair verification": "https://book.stripe.com/cNiaEX857enj1ZM1csbo40G"
      };
      out = out.replace(/<div class="price-row"><span>([^<]+)<\/span><strong>([^<]+)<\/strong><\/div>/g, function(m, name, price) {
        return links[name] ? '<div class="price-row"><span>' + name + '</span><a class="pmx-price-pay" href="' + links[name] + '" aria-label="Pay for ' + name + ', ' + price + '"><strong>' + price + ' · Pay</strong></a></div>' : m;
      });
      var dash = '<div class="pmx-service" id="dashcam"><h2>Dash cam installation</h2><p>Peaceful Motors installs cameras you already own and complete dash cam kits. Install-only from $129.</p><div class="pmx-actions"><a class="pmx-btn pmx-primary" href="https://peacefulmotors.com/dashkit">View dash cam installation</a><a class="pmx-btn" href="https://peacefulmotors.com/book?service=dashcam">Book dash cam installation</a></div></div>';
      out = pmxReplace(out, '<div class="sec" id="how">', dash + '<div class="sec" id="how">');
      var holdHome = '<div class="pmx-service" id="booking-hold"><h2>$50 inspection booking hold</h2><p>First book an inspection to get your booking reference. Then pay the $50 hold and enter that reference at checkout. The hold is credited to your inspection.</p><div class="pmx-actions"><a class="pmx-btn pmx-primary" href="' + PM_HOLD + '" target="_blank" rel="noopener">Pay $50 booking hold</a><a class="pmx-btn" href="/book">Book an inspection</a></div></div>';
      var dashMarker = '<div class="pmx-service" id="dashcam">';
      if (out.indexOf(dashMarker) !== -1) out = pmxReplace(out, dashMarker, holdHome + dashMarker);
      else if (out.indexOf("<footer") !== -1) out = out.replace("<footer", function() { return holdHome + "<footer"; });
      else out = pmxReplace(out, "</body>", holdHome + "</body>");
      var quote = '<div class="pmx-service"><h2>Questions before booking?</h2><p>Send a quote request if you are not sure which inspection or service you need.</p><div class="pmx-actions"><a class="pmx-btn" href="' + PM_QUOTE + '">Request a quote</a></div></div>';
      out = pmxReplace(out, '<div class="careers" id="careers">', quote + '<div class="careers" id="careers">');
    }
    if (path === "/book" || path === "/book/") {
      var payments = '<details class="pmx-service" id="inspection-payments"><summary style="cursor:pointer;font-weight:700;min-height:32px">Pay for another inspection type</summary><ul style="padding-left:20px;line-height:1.8">' + PM_INSPECTIONS.map(function(item) {
        return '<li><a class="pmx-price-pay" href="' + item[2] + '">' + item[0] + ', $' + item[1] + '</a></li>';
      }).join("") + '</ul></details>';
      out = pmxReplace(out, "</aside>", '<p class="pmx-actions" style="flex-direction:column;align-items:stretch"><a class="pmx-btn pmx-primary" href="' + PM_PPI + '">Pay for Standard PPI, $199</a><a class="pmx-btn" href="' + PM_HOLD + '" target="_blank" rel="noopener">Pay $50 booking hold</a><a class="pmx-btn" href="https://peacefulmotors.com/dashkit">Dash cam installation</a></p><p class="note">Get your booking reference by booking first. Enter that reference when paying the hold.</p>' + payments + '</aside>');
    }
    if (path === "/confirmed" || path === "/booking/confirmed") {
      out = pmxReplace(out, "</main>", '<p><a class="pmx-btn" href="https://peacefulmotors.com/dashkit">View dash cam installation</a></p></main>');
    }
  } else if (plans) {
    out = out.replace('<header class="site-header">', '<header class="site-header pmx-header pmx-plans">');
    var i = out.indexOf("</header>");
    if (i !== -1) out = out.slice(0, i) + '<nav class="pmx-cta" aria-label="Academy access"><a class="pmx-primary" href="#plans-h">Enroll</a><a href="https://academy.peacefulmotors.com/#auth">Access training</a></nav>' + out.slice(i);
    var count = 0;
    out = out.replace(/<span class="btn" role="link" aria-disabled="true" tabindex="-1">Enrollment opens soon<\/span>/g, function() {
      count++;
      return count === 1
        ? '<a class="btn pmx-btn pmx-primary" href="' + PM_PRO + '">Enroll in Pro, $49/month</a>'
        : '<a class="btn pmx-btn pmx-primary" href="' + PM_SHOP + '">Enroll in Shop, $99/month</a>';
    });
    out = pmxReplace(out, "Final plan details are confirmed before enrollment opens. No payment is taken on this page.", "Payments are handled by Stripe. After subscribing, contact Peaceful Motors at fredrick-placeholder to arrange access.".replace("fredrick-placeholder", '<a href="mailto:frederickm@peacefulmotors.com">frederickm@peacefulmotors.com</a>'));
    out = pmxReplace(out, "</main>", '<div class="wrap"><div class="pmx-service"><h2>Questions about Peaceful Academy?</h2><p>Ask about enrollment before subscribing.</p><a class="pmx-btn" href="https://leads.peacefulmotors.com/">Ask Peaceful Academy a question</a></div></div></main>');
  } else {
    var nav = '<div class="pmx-academy-nav"><nav class="pmx-cta" aria-label="Academy access"><a class="pmx-primary" href="/plans">Enroll / view plans</a><a href="#auth">Access training</a><a href="tel:+13149197456">Call 314-919-7456</a></nav></div>';
    out = pmxReplace(out, '<div class="brand">PEACEFUL MOTORS ACADEMY</div>', '<div class="brand">PEACEFUL ACADEMY</div>');
    out = pmxReplace(out, '<section id="auth" class="card">', nav + '<section id="auth" class="card">');
    var enroll = '<section class="pmx-service" id="enroll"><h2>Enroll in Peaceful Academy</h2><p>Choose monthly training access. Already enrolled? <a href="#auth" style="color:#6c030d;font-weight:700">Sign in above</a>.</p><div class="pmx-actions"><a class="pmx-btn pmx-primary" href="' + PM_PRO + '">Pro, $49/month</a><a class="pmx-btn pmx-primary" href="' + PM_SHOP + '">Shop, $99/month</a><a class="pmx-btn" href="https://leads.peacefulmotors.com/">Ask about enrollment</a></div><p style="margin:10px 0 0;font-size:13px">After subscribing, email <a href="mailto:frederickm@peacefulmotors.com" style="color:#6c030d">frederickm@peacefulmotors.com</a> to arrange your training login.</p></section>';
    out = pmxReplace(out, '<section id="hiring"', enroll + '<section id="hiring"');
  }

  var footerEnd = out.lastIndexOf("</footer>");
  if (footerEnd !== -1) {
    out = out.slice(0, footerEnd) + pmxFooter() + out.slice(footerEnd);
  } else {
    var f = '<footer class="pmx-footer" style="padding:22px 16px;text-align:center;margin-top:20px;border-top:1px solid #ddd3c7"><strong>' + (inspect ? "Peaceful Inspect" : "Peaceful Academy") + '</strong>' + pmxFooter() + '</footer>';
    var b = out.toLowerCase().lastIndexOf("</body>");
    out = b === -1 ? out + f : out.slice(0, b) + f + out.slice(b);
  }

  // Normalize existing business telephone links without changing customer phone data.
  out = out.replace(/href=(["'])tel:([^"']*)\1/gi, function(m, q, value) {
    var digits = value.replace(/\D/g, "");
    return digits === "3149197456" || digits === "13149197456" ? 'href="tel:+13149197456"' : m;
  });
  out = out.split(/(<script\b[^>]*>[\s\S]*?<\/script>|<style\b[^>]*>[\s\S]*?<\/style>)/gi).map(function(part, idx) {
    if (idx % 2 === 1) return part;
    return part.replace(/(<a\b[^>]*href="tel:\+13149197456"[^>]*>)([\s\S]*?)(<\/a>)/gi, function(m, a, inner, end) {
      return a + inner.replace(/(?:\+?1[\s.-]?)?\(?314\)?[\s.-]?919[\s.-]?7456/g, "314-919-7456") + end;
    });
  }).join("");

  var extraCss = ".pmx-price-pay{color:#6c030d!important;display:inline-flex;align-items:center;min-height:36px;text-decoration:underline;text-underline-offset:3px}a.btn.pmx-btn{display:flex;margin-top:auto}";
  var style = '<style id="pmx-public-style">' + PM_PUBLIC_CSS + extraCss + '</style>';
  out = out.indexOf("</head>") !== -1 ? out.replace("</head>", function() { return style + "</head>"; }) : style + out;
  var bi = out.toLowerCase().lastIndexOf("</body>");
  out = bi === -1 ? out + PMX_PHONE_SCRIPT : out.slice(0, bi) + PMX_PHONE_SCRIPT + out.slice(bi);
  return out;
}



// Peaceful Academy identity (2026-12-29): Academy was switched to the Peaceful Motors maroon on 2026-12-17.
// Academy now uses its own deep indigo theme. Colors only: theme variables and color declarations.
// Applies only to academy.peacefulmotors.com HTML. Inspect, owner, tech, and customer hosts are unchanged.
var ACADEMY_THEME_CSS = [
":root{--academy:#3730a3;--academy-dark:#312e81;--academy-accent:#4338ca;--academy-on-dark:#c7d2fe;--maroon:var(--academy)!important;--maroon-dark:var(--academy-dark)!important;--maroon-accent:var(--academy-accent)!important;--deep:var(--academy-dark)!important}",
".pmx-header{border-bottom-color:var(--academy)!important}",
".pmx-cta a,.pmx-btn{border-color:var(--academy)!important;color:var(--academy)!important}",
".pmx-cta a.pmx-primary,.pmx-btn.pmx-primary{background:var(--academy)!important;border-color:var(--academy)!important;color:#fff!important}",
".pmx-service{border-top-color:var(--academy)!important}",
".pmx-legal a,.pmx-legal-doc a,.pmx-academy-brand,.pmx-price-pay{color:var(--academy)!important}",
".pmx-legal-doc h1{color:var(--academy)}",
".pmx-academy-nav{background:var(--academy)!important}",
".pmx-academy-nav .pmx-cta a,.pmx-academy-nav .pmx-cta a.pmx-primary{background:#fffdf8!important;border-color:#fffdf8!important;color:var(--academy)!important}",
"[style*=\"color:#6c030d\"]{color:var(--academy)!important}",
"[style*=\"solid #6c030d\"]{border-left-color:var(--academy)!important}",
".stageCaption{background:rgba(55,48,163,.35)!important;border-left-color:var(--academy-accent)!important}",
"footer:not(.pmx-footer) .pmx-legal a{color:var(--academy-on-dark)!important}",
"footer:not(.pmx-footer) .pmx-updated{color:#d6d3d1!important}"
].join("\n");
function academyTheme(html) {
  if (typeof html !== "string" || html.indexOf('id="academy-theme"') !== -1) return html;
  var tag = '<style id="academy-theme">' + ACADEMY_THEME_CSS + '</style>';
  var themed = html.indexOf("</head>") !== -1 ? html.replace("</head>", function () { return tag + "</head>"; }) : tag + html;
  return themed.split('<meta name="theme-color" content="#6c030d">').join('<meta name="theme-color" content="#3730a3">');
}

var PM_INSPECTIONS = [
  ["Pre-purchase inspection", "199", "https://book.stripe.com/9B6dR94SVa736g208obo40v"],
  ["EV / hybrid pre-purchase", "219", "https://book.stripe.com/7sY8wPdprdjf6g27AQbo40w"],
  ["Exotic / supercar", "279", "https://book.stripe.com/9B65kDfxzgvrawibR6bo40x"],
  ["Classic / collector", "289", "https://book.stripe.com/eVqfZhclnbb7dIu6wMbo40y"],
  ["Motorcycle / powersports", "189", "https://book.stripe.com/fZu8wPgBD7YVgUG4oEbo40z"],
  ["Commercial van / light truck", "329", "https://book.stripe.com/fZu28r8576UR0VIcVabo40A"],
  ["RV / motorhome", "399", "https://book.stripe.com/9B63cv2KNa730VI1csbo40B"],
  ["Check-engine / warning lights", "149", "https://book.stripe.com/28E6oH7134MJfQC6wMbo40C"],
  ["Mechanical concern", "179", "https://book.stripe.com/dRmcN50CF6UR5bY7AQbo40D"],
  ["Used vehicle for a family member", "179", "https://book.stripe.com/14A3cvfxzdjf1ZMf3ibo40E"],
  ["I am selling / pre-sale", "199", "https://book.stripe.com/14A9ATdprbb77k608obo40F"],
  ["Post-repair verification", "129", "https://book.stripe.com/cNiaEX857enj1ZM1csbo40G"]
];

function pmxPortalFooter(text, host, path) {
  if (text.indexOf('id="pmx-portal-legal"') !== -1) return text;
  var academy = host === ACADEMY_HOST;
  var base = academy ? "https://" + ACADEMY_HOST : "https://peacefulmotors.com";
  var f = '<footer id="pmx-portal-legal" class="pmx-portal-legal" style="box-sizing:border-box;display:flex;flex-wrap:wrap;justify-content:center;gap:6px 16px;margin:24px 0 0;padding:16px;border-top:1px solid currentColor;font:12px/1.6 system-ui,sans-serif;color:inherit;position:relative">' +
    '<a style="color:inherit" href="' + base + '/privacy">Privacy</a>' +
    '<a style="color:inherit" href="' + base + '/terms">Terms</a>' +
    '<a style="color:inherit" href="' + base + '/disclaimer">Disclaimer</a>' +
    '<a style="color:inherit" href="' + base + '/cookies">Cookies</a></footer>';
  var print = '<style>@media print{#pmx-portal-legal{display:none}}</style>';
  var b = text.toLowerCase().lastIndexOf("</body>");
  return b === -1 ? text + print + f : text.slice(0, b) + print + f + text.slice(b);
}

var PM_INSPECT_PAGES = new Set([
  "/", "/index.html", "/book", "/confirmed", "/booking/confirmed", "/careers", "/join", "/apply",
  "/staff", "/login", "/report", "/dash", "/new", "/history", "/editor",
  "/book.html", "/inspect-book.html", "/inspect-confirmed.html", "/privacy", "/terms", "/disclaimer", "/cookies"
]);
var PM_ACADEMY_PAGES = new Set([
  "/", "/index.html", "/plans", "/video-studio", "/login", "/signin", "/signup", "/register", "/dashboard",
  "/privacy", "/terms", "/disclaimer", "/cookies"
]);

function pmxExtraRoutes(request, incoming) {
  if (request.method !== "GET" && request.method !== "HEAD") return null;
  var host = incoming.hostname;
  if (host !== INSPECT_HOST && host !== ACADEMY_HOST) return null;
  if (incoming.searchParams.has("api")) return null;
  var path = incoming.pathname;
  function respond(body, type, status) {
    var h = { "content-type": type };
    if (type.indexOf("text/html") === 0) {
      h["content-security-policy"] = APP_HTML_CSP;
      if (host === ACADEMY_HOST) body = academyTheme(body);
    }
    return new Response(request.method === "HEAD" ? null : body, { status: status, headers: securityHeaders(new Headers(h)) });
  }
  if (host === INSPECT_HOST && path === "/robots.txt") {
    return respond("User-agent: *\nAllow: /\n\nSitemap: https://" + INSPECT_HOST + "/sitemap.xml\n", "text/plain; charset=utf-8", 200);
  }
  if (host === INSPECT_HOST && path === "/sitemap.xml") {
    var urls = ["/", "/book", "/privacy", "/terms", "/disclaimer"].map(function (p) { return "<url><loc>https://" + INSPECT_HOST + p + "</loc></url>"; }).join("");
    return respond('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' + urls + "</urlset>\n", "application/xml; charset=utf-8", 200);
  }
  if (path === "/cookies" || path === "/cookies/") {
    return respond(pmxLegal(host === INSPECT_HOST ? "Peaceful Inspect" : "Peaceful Academy", "cookies"), "text/html; charset=utf-8", 200);
  }
  if (host === ACADEMY_HOST && path === "/robots.txt") {
    return respond("User-agent: *\nAllow: /\nDisallow: /video-studio\nDisallow: /login\nDisallow: /dashboard\n\nSitemap: https://academy.peacefulmotors.com/sitemap.xml\n", "text/plain; charset=utf-8", 200);
  }
  if (host === ACADEMY_HOST && path === "/sitemap.xml") {
    var pages = ["/", "/plans", "/privacy", "/terms", "/disclaimer", "/cookies"];
    var xml = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
      pages.map(function(pg) { return "<url><loc>https://academy.peacefulmotors.com" + pg + "</loc><lastmod>2026-12-29</lastmod></url>"; }).join("") +
      "</urlset>\n";
    return respond(xml, "application/xml; charset=utf-8", 200);
  }
  if (path.indexOf("/api/") === 0 || path === "/api") return null;
  var normal = path.length > 1 ? path.replace(/\/+$/, "") : path;
  if (!normal) normal = "/";
  var known = host === INSPECT_HOST ? PM_INSPECT_PAGES : PM_ACADEMY_PAGES;
  if (known.has(normal)) return null;
  // Preserve callback and report links that carry authentication or record parameters.
  if (incoming.search || path === "/favicon.ico" || path === "/favicon.svg") return null;
  return respond(pmxLegal(host === INSPECT_HOST ? "Peaceful Inspect" : "Peaceful Academy", "notfound"), "text/html; charset=utf-8", 404);
}

var worker_default = {
  async fetch(request) {
    const incoming = new URL(request.url);
    const extraRoute = pmxExtraRoutes(request, incoming);
    if (extraRoute) return extraRoute;
    if ((incoming.hostname === INSPECT_HOST || incoming.hostname === ACADEMY_HOST) && ["GET", "HEAD"].includes(request.method) && !incoming.searchParams.has("api")) {
      const legalKind = { "/privacy": "privacy", "/privacy/": "privacy", "/terms": "terms", "/terms/": "terms", "/disclaimer": "disclaimer", "/disclaimer/": "disclaimer" }[incoming.pathname];
      if (legalKind) {
        const legalHeaders = securityHeaders(new Headers({ "content-type": "text/html; charset=utf-8", "content-security-policy": APP_HTML_CSP }));
        let legalHtml = pmxLegal(incoming.hostname === INSPECT_HOST ? "Peaceful Inspect" : "Peaceful Academy", legalKind);
        if (incoming.hostname === ACADEMY_HOST) legalHtml = academyTheme(legalHtml);
        return new Response(request.method === "HEAD" ? null : legalHtml, { status: 200, headers: legalHeaders });
      }
    }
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
          let text = await upstream.text();
          if (incoming.hostname === ACADEMY_HOST) text = academyTheme(pmxEnhance(text, incoming.hostname, incoming.pathname));
          if (incoming.hostname === APP_HOST) text = pmxPortalFooter(text, incoming.hostname, incoming.pathname);
          return new Response(text, { status: 200, headers });
        }
      } catch (e) { /* fall through to proxy */ }
    }

    let fn = HOST_TO_FUNCTION[incoming.hostname];
    const inspectBooking = incoming.hostname === INSPECT_HOST && isInspectBookingPath(incoming.pathname);
    if (inspectBooking) fn = "inspect-public";
    if (incoming.hostname === "customer.peacefulmotors.com" && incoming.pathname === "/job-updates") fn = "job-updates";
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
      let body = rewriteAppLinks(text);
      if (incoming.hostname === INSPECT_HOST || (incoming.hostname === ACADEMY_HOST && (incoming.pathname === "/" || incoming.pathname === "/index.html"))) {
        body = pmxEnhance(body, incoming.hostname, incoming.pathname);
        headers.delete("etag");
        headers.delete("content-encoding");
      }
      var portalHosts = [OWNER_HOST, "tech.peacefulmotors.com", "customer.peacefulmotors.com", APP_HOST];
      if (portalHosts.indexOf(incoming.hostname) !== -1 ||
          (incoming.hostname === ACADEMY_HOST && incoming.pathname !== "/" && incoming.pathname !== "/index.html")) {
        body = pmxPortalFooter(body, incoming.hostname, incoming.pathname);
        headers.delete("etag");
        headers.delete("content-encoding");
      }
      if (incoming.hostname === ACADEMY_HOST) {
        body = academyTheme(body);
        headers.delete("etag");
        headers.delete("content-encoding");
      }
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
