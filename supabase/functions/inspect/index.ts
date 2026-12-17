import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const SB = Deno.env.get("SUPABASE_URL")!;
const KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const PUB = "sb_publishable_rBiDWcgl42rwm87-zR7gLg_4Myuek_4";
const INSPECT_SHOP = "a0000000-0000-4000-8000-000000000001";
const PAY = "https://book.stripe.com/9B6dR94SVa736g208obo40v";
const PAY_MAP: Record<string,{url:string,cents:number,key:string}> = {
  "Pre-purchase inspection": {url: PAY, cents: 19900, key: "compact_car"},
  "EV / hybrid pre-purchase": {url: "https://book.stripe.com/7sY8wPdprdjf6g27AQbo40w", cents: 21900, key: "ev_hybrid_ppi"},
  "Exotic / supercar": {url: "https://book.stripe.com/9B65kDfxzgvrawibR6bo40x", cents: 27900, key: "exotic_ppi"},
  "Classic / collector": {url: "https://book.stripe.com/eVqfZhclnbb7dIu6wMbo40y", cents: 28900, key: "classic_ppi"},
  "Motorcycle / powersports": {url: "https://book.stripe.com/fZu8wPgBD7YVgUG4oEbo40z", cents: 18900, key: "motorcycle_ppi"},
  "Commercial van / light truck": {url: "https://book.stripe.com/fZu28r8576UR0VIcVabo40A", cents: 32900, key: "commercial_van_ppi"},
  "RV / motorhome": {url: "https://book.stripe.com/9B63cv2KNa730VI1csbo40B", cents: 39900, key: "rv_prepurchase"},
  "Check-engine / warning lights": {url: "https://book.stripe.com/28E6oH7134MJfQC6wMbo40C", cents: 14900, key: "check_engine"},
  "Mechanical concern": {url: "https://book.stripe.com/dRmcN50CF6UR5bY7AQbo40D", cents: 17900, key: "mechanical_concern"},
  "Used vehicle for a family member": {url: "https://book.stripe.com/14A3cvfxzdjf1ZMf3ibo40E", cents: 17900, key: "family_used_car"},
  "I am selling / pre-sale": {url: "https://book.stripe.com/14A9ATdprbb77k608obo40F", cents: 19900, key: "pre_sale"},
  "Post-repair verification": {url: "https://book.stripe.com/cNiaEX857enj1ZM1csbo40G", cents: 12900, key: "post_repair"},
};
const LEAD_USER = "64ac7cd9-8596-4930-a442-56093f14d552";
const H = { apikey: KEY, Authorization: `Bearer ${KEY}`, "content-type": "application/json" };

function str(v: unknown, n = 400) {
  return String(v ?? "").trim().slice(0, n);
}

async function user(req: Request) {
  const a = req.headers.get("authorization");
  if (!a?.startsWith("Bearer ")) return null;
  const r = await fetch(`${SB}/auth/v1/user`, { headers: { apikey: PUB, authorization: a } });
  return r.ok ? await r.json() : null;
}

async function db(path: string, init: any = {}) {
  const r = await fetch(`${SB}/rest/v1/${path}`, { ...init, headers: { ...H, ...(init.headers || {}) } });
  if (!r.ok) throw new Error(await r.text());
  const t = await r.text();
  return t ? JSON.parse(t) : null;
}

async function shopFor(uid: string) {
  let a = await db(`shops?owner_user=eq.${uid}&select=id,name,owner_user&limit=1`);
  if (a?.length) return a[0];
  a = await db(`staff?user_id=eq.${uid}&select=shop_id,role&limit=1`);
  if (a?.length) {
    const s = await db(`shops?id=eq.${a[0].shop_id}&select=id,name,owner_user&limit=1`);
    if (s?.length) return s[0];
  }
  return null;
}

async function staffFor(uid: string, shopId: string) {
  const rows = await db(`staff?user_id=eq.${uid}&shop_id=eq.${shopId}&select=user_id,role,shop_id&limit=1`);
  return rows?.[0] || null;
}

function isOwnerRole(shop: any, meId: string, staff: any) {
  const role = String(staff?.role || (shop.owner_user === meId ? "owner" : "tech"));
  const owner = shop.owner_user === meId || role.toLowerCase() === "owner";
  return { role, isOwner: owner };
}

async function upload(path: string, dataUrl: string) {
  const m = dataUrl.match(/^data:([^;]+);base64,(.+)$/);
  if (!m) return null;
  const bytes = Uint8Array.from(atob(m[2]), (c) => c.charCodeAt(0));
  if (bytes.length > 20 * 1024 * 1024) {
    throw new Error("File is over the 20 MB field-upload limit. Trim or compress it first.");
  }
  const r = await fetch(`${SB}/storage/v1/object/job-photos/${path}`, {
    method: "POST",
    headers: { apikey: KEY, Authorization: `Bearer ${KEY}`, "content-type": m[1], "x-upsert": "true" },
    body: bytes,
  });
  if (!r.ok) throw new Error("media upload failed");
  return { path, mime: m[1] };
}

const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="apple-mobile-web-app-capable" content="yes">
<title>Peaceful Inspect | Mobile Pre-Purchase Vehicle Inspections in St. Louis</title>
<meta name="theme-color" content="#6c030d">
<meta name="description" content="Peaceful Inspect is a mobile pre-purchase and mechanical vehicle inspection service from Peaceful Motors. We come to the car anywhere in Greater St. Louis and explain findings in plain language.">
<meta name="robots" content="index, follow, max-image-preview:large">
<link rel="canonical" href="https://inspect.peacefulmotors.com/">
<link rel="icon" href="https://peacefulmotors.com/assets/peaceful-motors-logo.webp" type="image/webp">
<meta property="og:title" content="Peaceful Inspect | Mobile vehicle inspections in St. Louis">
<meta property="og:description" content="We come to the car. Plain-language findings, photo documentation, and honest next steps. A service of Peaceful Motors.">
<meta property="og:type" content="website">
<meta property="og:url" content="https://inspect.peacefulmotors.com/">
<meta property="og:site_name" content="Peaceful Inspect">
<meta property="og:image" content="https://peacefulmotors.com/assets/peaceful-motors-logo.webp">
<meta name="twitter:card" content="summary_large_image">
<script type="application/ld+json">{"@context":"https://schema.org","@type":["AutoRepair","LocalBusiness"],"name":"Peaceful Inspect by Peaceful Motors","url":"https://inspect.peacefulmotors.com/","telephone":"+1-314-919-7456","email":"frederickM@peacefulmotors.com","logo":"https://peacefulmotors.com/assets/peaceful-motors-logo.webp","image":"https://peacefulmotors.com/assets/peaceful-motors-logo.webp","slogan":"An Ease of Mind is Simply Divine","priceRange":"$$","areaServed":{"@type":"City","name":"St. Louis"},"parentOrganization":{"@type":"AutoRepair","name":"Peaceful Motors","url":"https://peacefulmotors.com"},"makesOffer":{"@type":"Offer","itemOffered":{"@type":"Service","name":"Mobile pre-purchase vehicle inspection"}}}</script>
<style>
:root{--nav:#6c030d;--blue:#6c030d;--line:#ddd3c7;--bg:#faf7f1;--green:#2f6b3a;--yellow:#a8741a;--red:#b3261e;--ink:#211a18}
*{box-sizing:border-box}
body{margin:0;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif;background:var(--bg);color:var(--ink);line-height:1.45}



.wrap{max-width:920px;margin:auto;padding:14px}
.card{background:#fff;border:1px solid var(--line);border-radius:15px;padding:16px;margin:12px 0;box-shadow:0 2px 8px #0000000d}
.hero h1{font-size:28px;margin:4px 0 8px}
.hero p{margin:8px 0}
.why{margin:10px 0 4px;padding-left:20px}
.why li{margin:8px 0}
.ctaRow{display:flex;flex-direction:column;gap:10px;margin:18px 0 8px}
.ctaRow button,.ctaRow a.btn{width:100%;text-align:center}
.grid{display:grid;grid-template-columns:1fr 1fr;gap:11px}
.stats{display:grid;grid-template-columns:repeat(3,1fr);gap:9px}
.stat{background:#efe7dc;padding:12px;border-radius:12px;text-align:center}
.stat b{font-size:26px}
input,select,textarea{width:100%;font:inherit;padding:12px;border:1px solid #cfc4b6;border-radius:10px;background:#fff}
textarea{min-height:90px}
label{display:block;font-weight:750;margin:10px 0 6px}
button,.btn{display:inline-block;border:0;border-radius:10px;padding:12px 15px;background:var(--blue);color:#fff;font-weight:750;text-decoration:none;font:inherit;cursor:pointer}
.secondary{background:#6c625e}
.greenBtn{background:var(--deep,#4a0209)}
.tabs{display:grid;grid-template-columns:repeat(3,1fr);gap:7px;margin:10px 0}
.finding{border:1px solid var(--line);border-radius:12px;padding:12px;margin:10px 0;background:#fff}
.finding> b{display:block;margin-bottom:8px}
.result{display:grid;grid-template-columns:repeat(4,1fr);gap:5px}
.result button{padding:9px 4px;background:#efe7dc;color:#211a18}
.result button.on.green{background:var(--green);color:#fff}
.result button.on.yellow{background:var(--yellow);color:#fff}
.result button.on.red{background:var(--red);color:#fff}
.result button.on.na{background:#6c625e;color:#fff}
.photo{max-width:180px;max-height:140px;border-radius:8px}
.hide{display:none!important}
.muted{color:#6c625e;font-size:14px}
.history-row{border-bottom:1px solid var(--line);padding:12px 0}
.pill{display:inline-block;padding:4px 8px;border-radius:20px;background:#efe7dc;font-size:12px;margin:2px 4px 2px 0}
.sectionTitle{border-left:5px solid var(--blue);padding-left:10px;margin-top:18px}
.legal{font-size:13px;color:#6c625e}
.okbox{background:#f4efe6;border-color:#d9cdb9}
.stickySave{position:sticky;bottom:8px;z-index:8;background:#ffffffee;border:1px solid var(--line);border-radius:14px;padding:8px;display:flex;gap:8px;backdrop-filter:blur(8px)}
#toast{position:fixed;left:50%;bottom:25px;transform:translateX(-50%);background:#211a18;color:#fff;padding:11px 16px;border-radius:12px;display:none;z-index:20}
.foot{text-align:center;padding:18px 8px 28px;color:#6c625e;font-size:13px}
@media(max-width:650px){.grid{grid-template-columns:1fr}.wrap{padding:10px}.result{grid-template-columns:repeat(2,1fr)}.tabs{position:sticky;top:57px;z-index:7;background:var(--bg);padding:6px 0}.stickySave button{flex:1}}
@media(min-width:700px){.ctaRow{flex-direction:row}.ctaRow button,.ctaRow a.btn{flex:1}}

/* ===== Peaceful Inspect professional theme: maroon #6c030d + warm neutrals (matches peacefulmotors.com) ===== */
:root{--maroon:#6c030d;--deep:#4a0209;--ink:#211a18;--muted:#6c625e;--paper:#faf7f1;--card:#fffdf8;--soft:#efe7dc;--line:#ddd3c7;--shadow:0 18px 55px rgba(70,35,25,.12);--ok:#2f6b3a}
html{scroll-behavior:smooth;scroll-padding-top:84px}
.site-header{height:72px;display:flex;align-items:center;gap:1.2rem;padding:0 clamp(.8rem,4vw,3rem);border-bottom:3px solid var(--maroon);background:var(--card);color:var(--ink);position:sticky;top:0;z-index:30;box-shadow:none}
.brand{width:188px;height:52px;display:block;flex:0 0 188px;text-decoration:none}
.brand-crop{display:block;position:relative;width:188px;height:52px;overflow:hidden}
.brand-crop img{position:absolute;width:250px;height:250px;max-width:none;left:-31px;top:-99px;display:block}
.brand-tag{font:700 .72rem Arial,sans-serif;letter-spacing:.17em;text-transform:uppercase;color:var(--maroon);border-left:2px solid var(--line);padding-left:.9rem;white-space:nowrap}
.pubnav{display:flex;gap:1.1rem;margin-left:auto;align-items:center}
.pubnav a{font:700 .8rem Arial,sans-serif;color:var(--ink);text-decoration:none;letter-spacing:.02em;padding:.5rem 0;border-bottom:2px solid transparent}
.pubnav a:hover{border-bottom-color:var(--maroon)}
.hdr-right{display:flex;align-items:center;gap:.7rem;font:600 .8rem Arial,sans-serif;color:var(--muted)}
body:has(#app:not(.hide)) .pubnav,body:has(#app:not(.hide)) .brand-tag,body:has(#login:not(.hide)) .pubnav,body:has(#recovery:not(.hide)) .pubnav{display:none}
body:has(#app:not(.hide)) .hdr-right{margin-left:auto}
.site-header .ghost{background:transparent;border:1px solid var(--maroon);color:var(--maroon);padding:8px 12px}
.nav-book{background:var(--maroon);color:#fff!important;border-radius:4px;padding:.65rem 1rem!important;border:0!important}
.nav-book:hover{background:var(--deep)}
.wrap{max-width:1080px}
#publicHome{background:transparent;border:0;box-shadow:none;padding:0;margin:0}
.eyebrow{text-transform:uppercase;letter-spacing:.17em;font:700 .7rem Arial,sans-serif;color:var(--maroon);margin:0 0 .6rem}
.pub-hero{display:grid;grid-template-columns:minmax(0,1.2fr) minmax(280px,.7fr);gap:clamp(1.5rem,5vw,4rem);align-items:center;padding:clamp(2rem,6vw,4.5rem) 0}
.pub-hero h1{font:700 clamp(2rem,5vw,3.4rem)/1.08 Georgia,'Times New Roman',serif;margin:0 0 1rem;color:var(--ink)}
.lede{font-size:1.12rem;color:var(--muted);max-width:640px;margin:0 0 1.4rem}
.hero-actions{display:flex;flex-wrap:wrap;gap:.7rem;align-items:center}
.btn,button{border-radius:4px}
.btn.primary,.hero-actions .btn,.hero-actions button{min-height:46px;display:inline-flex;align-items:center;justify-content:center;padding:.7rem 1.2rem;font-weight:700;letter-spacing:.02em}
.promise-card{background:var(--card);border:1px solid var(--line);border-top:5px solid var(--maroon);padding:1.4rem;box-shadow:var(--shadow);border-radius:6px}
.promise-card .number{font:700 .68rem Arial,sans-serif;letter-spacing:.17em;color:var(--maroon)}
.promise-card h2{margin:.5rem 0;font:700 1.5rem Georgia,serif}
.promise-card p{color:var(--muted);margin:0 0 .6rem}
.trust-strip{display:grid;grid-template-columns:repeat(4,1fr);gap:1px;background:var(--line);border:1px solid var(--line);border-radius:6px;overflow:hidden;margin:0 0 3rem}
.trust-strip div{background:var(--card);padding:1.1rem 1.2rem}
.trust-strip b{display:block;color:var(--maroon);font:700 .86rem Arial,sans-serif;margin-bottom:.25rem}
.trust-strip span{font-size:.9rem;color:var(--muted)}
.sec{padding:0 0 3rem}
.sec h2{font:700 clamp(1.5rem,3vw,2.1rem) Georgia,serif;margin:0 0 .6rem}
.sec>.lede{margin-bottom:1.4rem}
.price-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:.8rem;margin:0 0 1.2rem}
.price-row{display:flex;justify-content:space-between;gap:.8rem;align-items:baseline;background:var(--card);border:1px solid var(--line);border-left:4px solid var(--maroon);border-radius:4px;padding:.85rem 1rem;font-size:.95rem}
.price-row strong{color:var(--maroon);font:700 1rem Arial,sans-serif}
.pay-pick{background:var(--card);border:1px solid var(--line);border-radius:6px;padding:1.1rem 1.2rem}
.steps{display:grid;grid-template-columns:repeat(3,1fr);gap:1rem}
.step{background:var(--card);border:1px solid var(--line);border-radius:6px;padding:1.2rem}
.step .n{display:inline-grid;place-items:center;width:34px;height:34px;border-radius:50%;background:var(--maroon);color:#fff;font:700 .9rem Arial,sans-serif;margin-bottom:.6rem}
.step h3{margin:.1rem 0 .4rem;font:700 1.05rem Georgia,serif}
.step p{margin:0;color:var(--muted);font-size:.93rem}
.careers{background:var(--card);border:1px solid var(--line);border-top:5px solid var(--maroon);border-radius:6px;box-shadow:var(--shadow);padding:clamp(1.2rem,3vw,2.2rem);margin:0 0 3rem;display:grid;grid-template-columns:minmax(0,.8fr) minmax(0,1.2fr);gap:clamp(1.2rem,4vw,3rem)}
.careers h2{font:700 clamp(1.5rem,3vw,2.1rem) Georgia,serif;margin:0 0 .6rem}
.careers ul{padding-left:1.1rem;margin:.8rem 0;color:var(--muted)}
.careers li{margin:.4rem 0}
.careers .req{color:var(--maroon)}
.careers label{font:700 .82rem Arial,sans-serif;margin:.9rem 0 .35rem}
.careers input[type=file]{padding:.7rem;background:var(--paper)}
.careers .hp{position:absolute!important;left:-9999px!important;width:1px;height:1px;overflow:hidden}
.careers .fine{font-size:.8rem;color:var(--muted);margin:.8rem 0 0}
.careers .err{color:var(--maroon);font-weight:700;min-height:1.3em;margin:.7rem 0 0}
.careers .okbox{margin:0}
.signin-strip{display:flex;flex-wrap:wrap;gap:.6rem 1.2rem;align-items:center;justify-content:space-between;background:var(--soft);border:1px solid var(--line);border-radius:6px;padding:1rem 1.2rem;margin:0 0 2rem;font-size:.92rem;color:var(--muted)}
.pub-footer{padding:2.5rem 1rem;text-align:center;background:var(--card);border-top:1px solid var(--line);font-family:Arial,sans-serif;color:var(--muted);font-size:.88rem;border-radius:0;margin-top:2rem}
.pub-footer .brand{margin:0 auto .8rem}
.pub-footer p{margin:.3rem 0}
.pub-footer a{color:var(--maroon)}
.pub-footer .links{display:flex;flex-wrap:wrap;gap:.4rem 1.2rem;justify-content:center;margin:.8rem 0}
.hide{display:none!important}
a{color:var(--maroon)}
:focus-visible{outline:3px solid var(--maroon);outline-offset:2px}
@media(max-width:860px){.pub-hero,.careers{grid-template-columns:1fr}.trust-strip{grid-template-columns:1fr 1fr}.steps{grid-template-columns:1fr}.pubnav a:not(.nav-book){display:none}.brand-tag{display:none}.hdr-right #shopName{display:none}}
@media(max-width:520px){.trust-strip{grid-template-columns:1fr}.brand{width:150px;flex-basis:150px}}
</style>
</head>
<body>
<header class="site-header">
  <a class="brand" href="https://peacefulmotors.com/" aria-label="Peaceful Motors home"><span class="brand-crop"><img src="https://peacefulmotors.com/assets/peaceful-motors-logo.webp" alt="Peaceful Motors"></span></a>
  <span class="brand-tag">Inspect</span>
  <nav class="pubnav" aria-label="Primary"><a href="#services" onclick="return goTo('services')">Inspections</a><a href="#how" onclick="return goTo('how')">How it works</a><a href="#careers" onclick="return goTo('careers')">Careers</a><a href="https://peacefulmotors.com/">Peaceful Motors</a><a class="nav-book" href="https://inspects.peacefulmotors.com/book">Book</a></nav>
  <span class="hdr-right"><span id="shopName">Greater St. Louis</span><button type="button" id="outBtn" class="ghost hide">Sign out</button></span>
</header>
<div class="wrap">
<noscript><div class="card" style="background:#efe7dc;border-color:#6c030d">This page needs JavaScript. If buttons do nothing, close extra Inspect tabs and reopen this page.</div></noscript>

<section id="paidOk" class="card okbox hide">
  <h3>Payment received</h3>
  <p>We emailed you and the shop. We will confirm the window.</p>
</section>

<section id="publicHome" class="pub">
  <div class="pub-hero">
    <div>
      <p class="eyebrow">Mobile inspections &bull; Greater St. Louis</p>
      <h1>Know the car before you buy it.</h1>
      <p class="lede">Peaceful Inspect is a mobile inspection service from Peaceful Motors. We come to the car, wherever it sits in Greater St. Louis, and explain what we find in plain language. A real shop, not a faceless network.</p>
      <div class="hero-actions">
        <a class="btn" id="homePayPpi" href="https://inspects.peacefulmotors.com/book?service=standard_ppi">Book & pay $199 PPI</a>
        <button type="button" class="secondary" onclick="showPublic('publicRequest')">Request an inspection first</button>
        <a class="btn secondary" href="tel:+13149197456">Call 314-919-7456</a>
      </div>
      <p class="muted" style="margin-top:1rem">We confirm the details with you before anything is charged.</p>
    </div>
    <aside class="promise-card"><span class="number">THE PEACEFUL PROMISE</span><h2>Know before we go.</h2><p>Your inspector can talk with you and the seller. Repairs afterward are a separate honest estimate, never a surprise upsell on-site.</p><p><em>&ldquo;Let all that you do be done in love.&rdquo;</em><br><small>1 Corinthians 16:14</small></p></aside>
  </div>
  <div class="trust-strip" role="list" aria-label="Peaceful Inspect standards"><div role="listitem"><b>We come to the car</b><span>Any seller lot or driveway in Greater St. Louis.</span></div><div role="listitem"><b>Plain-language findings</b><span>Talk it through with your inspector.</span></div><div role="listitem"><b>Photo documentation</b><span>Findings stay with the inspection record.</span></div><div role="listitem"><b>No on-site upsell</b><span>Repairs are quoted separately and honestly.</span></div></div>

  <div class="sec" id="services">
    <p class="eyebrow">Inspections & prices</p>
    <h2>Choose your inspection.</h2>
    <p class="lede">Published customer prices. Pick a type to pay by Stripe checkout, or request an inspection first and we will follow up.</p>
    <div class="price-grid">${Object.entries(PAY_MAP).map(([k,v])=>'<div class="price-row"><span>'+k+'</span><strong>$'+(v.cents/100)+'</strong></div>').join('')}</div>
    <div class="pay-pick">
      <label for="homePayPick">Choose inspection type & pay</label>
      <select id="homePayPick">
        <option value="">Select a type</option>
        ${Object.entries(PAY_MAP).map(([k,v])=>'<option value="'+v.url+'">'+k+' - $'+(v.cents/100)+'</option>').join('')}
      </select>
      <p class="muted">Opens Stripe checkout for that inspection. Customer price only.</p>
    </div>
  </div>

  <div class="sec" id="how">
    <p class="eyebrow">How it works</p>
    <h2>Three simple steps.</h2>
    <div class="steps">
      <div class="step"><span class="n">1</span><h3>Choose & book</h3><p>Pick the inspection type, pay by Stripe or send a request, and tell us where the car is.</p></div>
      <div class="step"><span class="n">2</span><h3>We come to you</h3><p>Your inspector meets you or the seller at the car and documents what they find with photos.</p></div>
      <div class="step"><span class="n">3</span><h3>Plain-language report</h3><p>You get clear findings. If you want repairs, that is a separate estimate you can say no to.</p></div>
    </div>
  </div>

  <div class="careers" id="careers">
    <div>
      <p class="eyebrow">Careers</p>
      <h2>We&rsquo;re hiring.</h2>
      <p class="lede" style="font-size:1rem">Peaceful Motors is growing across Greater St. Louis. We are looking for inspectors and technicians who like talking with people and explaining cars in plain language.</p>
      <ul><li>Mobile inspection and field technician roles</li><li>ASE-certified or experienced in any trade welcome</li><li>Paid training through Peaceful Academy</li><li>A team built on honesty and respect for the customer</li></ul>
      <p class="muted">Applications are reviewed by the owner. Applying does not create a login.</p>
    </div>
    <div>
      <form id="jobForm" novalidate enctype="multipart/form-data">
        <label for="jaName">Full name <span class="req">*</span></label>
        <input id="jaName" name="name" autocomplete="name" required maxlength="120">
        <div class="grid">
          <div><label for="jaPhone">Phone <span class="req">*</span></label><input id="jaPhone" name="phone" type="tel" inputmode="tel" autocomplete="tel" required maxlength="40"></div>
          <div><label for="jaEmail">Email <span class="req">*</span></label><input id="jaEmail" name="email" type="email" autocomplete="email" required maxlength="200"></div>
        </div>
        <label for="jaRole">Role you are applying for <span class="req">*</span></label>
        <select id="jaRole" name="role" required>
          <option value="">Select a role</option>
          <option value="tech">Technician (field / shop)</option>
          <option value="inspector">Inspector (mobile inspections)</option>
          <option value="office">Office / service advisor</option>
        </select>
        <label for="jaTrade">Trade & ASE certifications</label>
        <textarea id="jaTrade" name="trade_certs" maxlength="600" placeholder="e.g. Diesel tech, ASE A1&ndash;A8, brakes, electrical, body"></textarea>
        <label for="jaYears">Years of experience</label>
        <input id="jaYears" name="years_experience" type="number" min="0" max="70" step="0.5" inputmode="decimal" placeholder="e.g. 8">
        <label for="jaResume">Resume (optional, PDF or DOC/DOCX, up to 5 MB)</label>
        <input id="jaResume" name="resume" type="file" accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document">
        <div class="hp" aria-hidden="true"><label for="jaWebsite">Website</label><input id="jaWebsite" name="website" tabindex="-1" autocomplete="off"></div>
        <p class="fine">We store your application for the owner to review. Nothing is sent automatically, and we will contact you directly.</p>
        <p style="margin-top:1rem"><button type="submit" id="jaBtn" class="btn">Submit application</button></p>
        <p id="jaErr" class="err" role="alert" aria-live="assertive"></p>
      </form>
      <div id="jaOk" class="card okbox hide" role="status" aria-live="polite"><h3>Application received</h3><p>Application received, we&rsquo;ll be in touch.</p></div>
    </div>
  </div>

</section>

<section id="publicRequest" class="card hide">
  <p><button type="button" class="secondary" onclick="showPublic('publicHome')">Back to home</button></p>
  <h2>Request an inspection</h2>
  <p>Tell us about the vehicle and where it is. Someone from Peaceful Motors will follow up. We will confirm details before anything is charged.</p>
  <form id="requestForm">
    <label>Your name</label>
    <input id="reqName" name="customer_name" autocomplete="name" required>
    <div class="grid">
      <div>
        <label>Phone</label>
        <input id="reqPhone" name="phone" type="tel" inputmode="tel" autocomplete="tel">
      </div>
      <div>
        <label>Email</label>
        <input id="reqEmail" name="email" type="email" autocomplete="email">
      </div>
    </div>
    <label>Vehicle</label>
    <input id="reqVehicle" name="vehicle" placeholder="Year, make, model" required>
    <label>What kind of inspection?</label>
    <select id="reqType">
      <option value="Pre-purchase inspection">Pre-purchase inspection</option>
      <option value="EV / hybrid pre-purchase">EV / hybrid pre-purchase</option>
      <option value="Exotic / supercar">Exotic / supercar</option>
      <option value="Classic / collector">Classic / collector</option>
      <option value="Motorcycle / powersports">Motorcycle / powersports</option>
      <option value="Commercial van / light truck">Commercial van / light truck</option>
      <option value="RV / motorhome">RV / motorhome</option>
      <option value="Check-engine / warning lights">Check-engine / warning lights</option>
      <option value="Mechanical concern">Mechanical concern (noise, leak, drivability)</option>
      <option value="Used vehicle for a family member">Used vehicle for a family member</option>
      <option value="I am selling / pre-sale">I am selling / pre-sale</option>
      <option value="Post-repair verification">Post-repair verification</option>
      <option value="Other">Other / I will describe it</option>
    </select>
    <label>Notes for the inspector</label>
    <textarea id="reqNotes" placeholder="Symptoms, seller location, questions you want answered"></textarea>
    <label>Where is the car?</label>
    <input id="reqAddr" name="service_address" placeholder="Address, seller lot, or neighborhood in Greater St. Louis" required>
    <p class="muted">Submitting this form asks us to contact you about the visit. No charge happens from this page.</p>
    <p><button type="submit">Send request</button></p>
    <p id="reqErr" class="muted"></p>
  </form>
  <div id="reqOk" class="card okbox hide">
    <h3>Request received</h3>
    <p>Thank you. Peaceful Motors will follow up to confirm the details before anything is charged.</p>
    <p id="reqPayWrap" class="hide"><a class="btn greenBtn" id="reqPayPpi" href="https://inspects.peacefulmotors.com/book">Book & pay $199 to confirm</a></p>
    <button type="button" onclick="showPublic('publicHome')">Back to home</button>
  </div>
</section>

<section id="publicApply" class="card hide">
  <p><button type="button" class="secondary" onclick="showPublic('publicHome')">Back to home</button></p>
  <h2>Join the Peaceful Inspect team</h2>
  <p>We hire inspectors who like talking with people and explaining cars in plain language. Applications wait for the owner - we do not create a login when you apply. Training is through Peaceful Academy. We will reach out.</p>
  <form id="applyForm">
    <label>Full name</label>
    <input id="apName" name="full_name" autocomplete="name" required>
    <div class="grid">
      <div>
        <label>Email</label>
        <input id="apEmail" name="email" type="email" autocomplete="email" required>
      </div>
      <div>
        <label>Phone</label>
        <input id="apPhone" name="phone" type="tel" inputmode="tel" autocomplete="tel" required>
      </div>
    </div>
    <div class="grid">
      <div>
        <label>City</label>
        <input id="apCity" name="city" autocomplete="address-level2" required>
      </div>
      <div>
        <label>ZIP</label>
        <input id="apZip" name="zip" inputmode="numeric" autocomplete="postal-code" required>
      </div>
    </div>
    <label>Years of experience</label>
    <input id="apYears" name="years_experience" inputmode="numeric" placeholder="e.g. 8" required>
    <label>ASE or other certifications (optional)</label>
    <input id="apAse" name="ase_certs" placeholder="ASE, OEM, or other training">
    <label>Commercial insurance</label>
    <select id="apIns" name="has_commercial_insurance" required>
      <option value="">Select</option>
      <option value="yes">Yes</option>
      <option value="no">No</option>
    </select>
    <label>A short note</label>
    <textarea id="apNotes" name="notes" placeholder="Why you want to inspect with Peaceful Motors"></textarea>
    <p class="muted">The owner reads every application and will reach out. Nothing is charged, and no account is created from this form.</p>
    <p><button type="submit">Send application</button></p>
    <p id="apErr" class="muted"></p>
  </form>
  <div id="apOk" class="card okbox hide">
    <h3>Application received</h3>
    <p>Thank you. The owner will reach out. Welcome to the Peaceful Motors family in the meantime - training lives at Peaceful Academy.</p>
    <button type="button" onclick="showPublic('publicHome')">Back to home</button>
  </div>
</section>

<section id="login" class="card hide">
  <p><button type="button" class="secondary" onclick="showPublic('publicHome')">Back to home</button></p>
  <h2>Inspector sign in</h2>
  <p class="muted">Use your Peaceful OS owner or technician login. Enter works. If the password is unknown, use Reset password - it emails this login.</p>
  <form id="loginForm">
    <label>Email</label>
    <input id="email" type="email" autocomplete="username" required>
    <label>Password</label>
    <div style="display:flex;gap:8px;align-items:center">
      <input id="pass" type="password" autocomplete="current-password" style="flex:1">
      <button type="button" class="secondary" id="showPass" aria-label="Show password">Show</button>
    </div>
    <p><button type="submit">Sign in</button> <button type="button" class="secondary" id="resetBtn">Reset password</button></p>
  </form>
  <p id="loginErr" class="muted"></p>
</section>

<section id="recovery" class="card hide">
  <h2>Set a new password</h2>
  <p class="muted">Finish password recovery before opening Peaceful Inspect.</p>
  <label>New password</label>
  <input id="newPass" type="password" autocomplete="new-password" minlength="6">
  <p><button type="button" id="saveNewPass">Update password</button></p>
  <p id="recoveryErr" class="muted"></p>
</section>

<main id="app" class="hide">
  <div class="tabs">
    <button type="button" onclick="show('dash')">Dashboard</button>
    <button type="button" onclick="newInspection()">New Inspection</button>
    <button type="button" onclick="show('history')">History</button>
  </div>
  <section id="dash">
    <div class="stats">
      <div class="stat"><b id="sDraft">0</b><br>Open</div>
      <div class="stat"><b id="sDone">0</b><br>Complete</div>
      <div class="stat"><b id="sMonth">0</b><br>This month</div>
    </div>
    <div id="ownerCard" class="card hide">
      <h2>Open applications</h2>
      <p class="muted">People who asked to join the Peaceful Inspect team. Reach out yourself - applying does not create a login.</p>
      <div id="appList"></div>
      <h2 class="sectionTitle">Shop jobs</h2>
      <p class="muted">Assign a Peaceful inspector. Unassigned jobs wait here too.</p>
      <div id="jobList"></div>
    </div>
    <div id="techJobs" class="card hide">
      <h2>Assigned to me</h2>
      <p class="muted">Jobs the owner pointed at you.</p>
      <div id="myJobs"></div>
    </div>
    <div class="card">
      <h2>Field-ready inspection workflow</h2>
      <p>Vehicle condition, concern verification, fluids/systems, road test, evidence photos, optional video, findings, recommendation and customer report. Talk with the customer or seller, and keep the language plain.</p>
      <button type="button" onclick="newInspection()">Start inspection</button>
    </div>
  </section>
  <section id="history" class="hide">
    <div class="card">
      <h2>Inspection history</h2>
      <div id="historyList"></div>
    </div>
  </section>
  <section id="editor" class="hide">
    <div class="card">
      <h2>Inspection setup</h2>
      <div class="grid">
        <div><label>Inspection type</label><select id="type" onchange="loadTemplate()"></select></div>
        <div><label>Odometer</label><input id="odo" inputmode="numeric"></div>
        <div><label>Customer name</label><input id="cust"></div>
        <div><label>Customer phone</label><input id="phone" inputmode="tel"></div>
        <div><label>Customer email</label><input id="custEmail" type="email"></div>
        <div><label>Location</label><input id="loc"></div>
        <div><label>Vehicle</label><input id="vehicle" placeholder="2021 Ford Escape"></div>
        <div><label>VIN</label><input id="vin" maxlength="17" autocapitalize="characters"></div>
        <div><label>Job ID</label><input id="jobid" placeholder="TEST / NON-CUSTOMER job UUID"></div>
      </div>
      <h3 class="sectionTitle">Condition & concern</h3>
      <div class="grid">
        <div>
          <label>Overall vehicle condition</label>
          <select id="vehicleCondition">
            <option value="">Select</option>
            <option>Excellent</option>
            <option>Good</option>
            <option>Fair</option>
            <option>Poor</option>
            <option>Unsafe / major concern</option>
          </select>
        </div>
        <div>
          <label>Concern reproduced?</label>
          <select id="reproduced">
            <option value="">Not applicable / unknown</option>
            <option value="yes">Yes</option>
            <option value="no">No</option>
          </select>
        </div>
      </div>
      <label>Reason for inspection / customer concern</label>
      <textarea id="concern" placeholder="Complaint, requested inspection scope, symptoms or purchase concern"></textarea>
      <label>Suspected cause / inspector observation</label>
      <textarea id="cause" placeholder="What appears to be causing the concern, if known"></textarea>
    </div>
    <div class="card">
      <h2>Checklist</h2>
      <p class="muted">Mark each item Pass, Attention, Fail or N/A. Add measurements, notes and evidence photos where useful.</p>
      <div id="items"></div>
    </div>
    <div class="card">
      <h2>Road test & media</h2>
      <label>Road test performed?</label>
      <select id="road">
        <option value="">Not applicable / not decided</option>
        <option value="yes">Yes</option>
        <option value="no">No</option>
      </select>
      <label>Road test notes</label>
      <textarea id="roadNotes" placeholder="Noise, shift quality, steering, braking, vibration, warning lamps, or reason road test was not performed"></textarea>
      <label>Optional short evidence video</label>
      <input id="video" type="file" accept="video/mp4,video/quicktime,video/*">
      <p class="muted">For free field use, keep videos short and under 20 MB. Capture only what is needed to document the vehicle condition.</p>
    </div>
    <div class="card">
      <h2>TEST evidence</h2>
      <p class="muted">TEST / NON-CUSTOMER files only. Not real damage. These attach to the Job ID above.</p>
      <label>VIN (TEST / NON-CUSTOMER)</label>
      <input class="testev" type="file" accept="image/*" data-stage="intake" data-caption="TEST - VIN (NON-CUSTOMER)">
      <label>Odometer (TEST / NON-CUSTOMER)</label>
      <input class="testev" type="file" accept="image/*" data-stage="intake" data-caption="TEST - odometer (NON-CUSTOMER)">
      <label>Four-corner (TEST / NON-CUSTOMER)</label>
      <input class="testev" type="file" accept="image/*" multiple data-stage="intake" data-caption="TEST - four-corner (NON-CUSTOMER)">
      <label>Primary TEST finding (TEST / NON-CUSTOMER)</label>
      <input class="testev" type="file" accept="image/*" data-stage="findings" data-caption="TEST - primary finding (NON-CUSTOMER)">
      <label>Secondary TEST finding (TEST / NON-CUSTOMER)</label>
      <input class="testev" type="file" accept="image/*" data-stage="findings" data-caption="TEST - secondary finding (NON-CUSTOMER)">
      <label>Body/collision TEST (TEST / NON-CUSTOMER)</label>
      <input class="testev" type="file" accept="image/*" data-stage="findings" data-caption="TEST - body/collision (NON-CUSTOMER)">
      <label>Repaired (TEST / NON-CUSTOMER)</label>
      <input class="testev" type="file" accept="image/*" data-stage="repair" data-caption="TEST - repaired (NON-CUSTOMER)">
      <label>Final-QC (TEST / NON-CUSTOMER)</label>
      <input class="testev" type="file" accept="image/*" data-stage="qc" data-caption="TEST - final-QC (NON-CUSTOMER)">
    </div>
    <div class="card">
      <h2>Findings & customer report</h2>
      <label>Overall result</label>
      <select id="overall">
        <option value="pass">Pass</option>
        <option value="advise">Attention needed</option>
        <option value="fail">Fail / major concern</option>
      </select>
      <label>Inspector summary</label>
      <textarea id="summary" placeholder="Plain-language summary of what you observed"></textarea>
      <label>Recommendation</label>
      <textarea id="recommendation" placeholder="Recommended next step, repair, monitoring or further diagnosis"></textarea>
      <label>Inspector name / signature</label>
      <input id="signature" placeholder="Type your name">
      <p class="legal">The report documents observed conditions at the time of inspection and is not a guarantee against future failure. Do not copy third-party branded forms or private customer information into Peaceful Inspect.</p>
    </div>
    <div class="stickySave">
      <button type="button" class="greenBtn" onclick="saveInspection()">Save & Complete</button>
      <button type="button" class="secondary" onclick="show('dash')">Save Later / Exit</button>
    </div>
    <div id="afterSave" class="card hide">
      <h2>Customer report ready</h2>
      <p><a id="reportLink" class="btn" target="_blank">Open Report</a> <button type="button" onclick="shareReport()">Send / Share</button></p>
      <p><a id="emailLink" class="btn secondary">Email</a> <a id="smsLink" class="btn secondary">Text</a></p>
    </div>
  </section>
</main>
</div>
<footer class="foot pub-footer" id="publicFoot">
  <a class="brand" href="https://peacefulmotors.com/" aria-label="Peaceful Motors home"><span class="brand-crop"><img src="https://peacefulmotors.com/assets/peaceful-motors-logo.webp" alt="Peaceful Motors"></span></a>
  <p>Frederick M. &middot; Owner, Peaceful Motors</p>
  <p>Mobile inspection, auto, diesel, fleet, and small-engine service &bull; Greater St. Louis</p>
  <p><a href="tel:+13149197456">314-919-7456</a> &middot; <a href="mailto:frederickM@peacefulmotors.com">frederickM@peacefulmotors.com</a></p>
  <div class="links"><a href="https://peacefulmotors.com/services">Services</a><a href="https://peacefulmotors.com/prices">Prices</a><a href="https://peacefulmotors.com/policies">Policies</a><a href="#careers" onclick="return goTo('careers')">Careers</a><a href="https://academy.peacefulmotors.com/">Academy</a><a href="#staff" onclick="showPublic('login');return false">Staff sign in</a></div>
  <p>&copy; <span id="pubYear"></span> Peaceful Motors. An Ease of Mind is Simply Divine.</p>
</footer>
<div id="toast"></div>
<script>
const SB='${SB}',PUB='${PUB}',PAY='${PAY}',PAY_MAP=${JSON.stringify(PAY_MAP)},FN=SB+'/functions/v1/inspect',REPORT=SB+'/functions/v1/inspection-report';
let token=localStorage.getItem('peaceful_token')||'',boot=null,template=[],recoveryToken='',recoveryRefresh='';
const $=id=>document.getElementById(id);
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&','<':'<','>':'>','"':'"',"'":'&#39;'}[c]))}
function toast(x){$('toast').textContent=x;$('toast').style.display='block';setTimeout(()=>$('toast').style.display='none',2500)}
function showPublic(id){
  $('app').classList.add('hide');
  ['publicHome','publicRequest','publicApply','login','recovery'].forEach(x=>$(x).classList.toggle('hide',x!==id));
  $('publicFoot').classList.remove('hide');
}
let refreshInFlight=null;
function storeSession(session){
  token=session.access_token||'';
  localStorage.setItem('peaceful_token',token);
  if(session.refresh_token)localStorage.setItem('peaceful_refresh',session.refresh_token);
}
async function refreshSession(){
  if(refreshInFlight)return refreshInFlight;
  const refresh=localStorage.getItem('peaceful_refresh');
  if(!refresh)return false;
  refreshInFlight=(async()=>{
    const r=await fetch(SB+'/auth/v1/token?grant_type=refresh_token',{method:'POST',headers:{apikey:PUB,'content-type':'application/json'},body:JSON.stringify({refresh_token:refresh})});
    const j=await r.json().catch(()=>({}));
    if(!r.ok||!j.access_token)return false;
    storeSession(j);return true;
  })();
  try{return await refreshInFlight}finally{refreshInFlight=null}
}
async function api(q,opt={}){
  opt.headers={...(opt.headers||{}),Authorization:'Bearer '+token,'content-type':'application/json'};
  let r=await fetch(FN+'?api='+q,opt);
  if(r.status===401&&await refreshSession()){
    opt.headers.Authorization='Bearer '+token;
    r=await fetch(FN+'?api='+q,opt);
  }
  if(r.status===401){logout();throw Error('Please sign in again')}
  let j=await r.json();
  if(!r.ok)throw Error(j.error||'Request failed');
  return j;
}
async function login(){
  try{
    $('loginErr').textContent='Signing in…';
    let r=await fetch(FN+'?api=login',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({email:$('email').value.trim(),password:$('pass').value})});
    let j=await r.json();
    if(!r.ok){$('loginErr').textContent=j.error_description||j.msg||j.error||'Sign in failed';return}
    storeSession(j);start();
  }catch(e){$('loginErr').textContent=e.message||'Sign in failed'}
}
async function resetPass(){
  try{
    const email=$('email').value.trim();
    if(!email){$('loginErr').textContent='Enter your email first';return}
    $('loginErr').textContent='Sending reset email…';
    const redirectTo=location.origin+location.pathname;let r=await fetch(SB+'/auth/v1/recover?redirect_to='+encodeURIComponent(redirectTo),{method:'POST',headers:{apikey:PUB,'content-type':'application/json'},body:JSON.stringify({email})});
    if(!r.ok){let j=await r.json().catch(()=>({}));$('loginErr').textContent=j.error_description||j.msg||'Reset email failed';return}
    $('loginErr').textContent='Reset email sent to '+email+'. Check that inbox.';
  }catch(e){$('loginErr').textContent=e.message||'Reset failed'}
}
async function finishRecovery(){
  const password=$('newPass').value;
  if(password.length<6){$('recoveryErr').textContent='Password must be at least 6 characters.';return}
  $('recoveryErr').textContent='Updating password...';
  const r=await fetch(SB+'/auth/v1/user',{method:'PUT',headers:{apikey:PUB,Authorization:'Bearer '+recoveryToken,'content-type':'application/json'},body:JSON.stringify({password})});
  const j=await r.json().catch(()=>({}));
  if(!r.ok){$('recoveryErr').textContent=j.error_description||j.msg||j.message||'This recovery link is invalid or expired.';return}
  let nextToken=recoveryToken;
  if(recoveryRefresh){
    const rr=await fetch(SB+'/auth/v1/token?grant_type=refresh_token',{method:'POST',headers:{apikey:PUB,'content-type':'application/json'},body:JSON.stringify({refresh_token:recoveryRefresh})});
    const rj=await rr.json().catch(()=>({}));
    if(rr.ok&&rj.access_token){nextToken=rj.access_token;recoveryRefresh=rj.refresh_token||recoveryRefresh;}
  }
  storeSession({access_token:nextToken,refresh_token:recoveryRefresh});recoveryToken='';recoveryRefresh='';
  history.replaceState({},document.title,location.pathname);
  await start();
}
function handleRecoveryLink(){
  const h=new URLSearchParams(location.hash.slice(1));
  if(h.get('type')!=='recovery')return false;
  recoveryToken=h.get('access_token')||'';recoveryRefresh=h.get('refresh_token')||'';
  localStorage.removeItem('peaceful_token');localStorage.removeItem('peaceful_refresh');token='';boot=null;
  showPublic('recovery');
  if(!recoveryToken)$('recoveryErr').textContent='This recovery link is invalid or expired.';
  return true;
}
function logout(){
  localStorage.removeItem('peaceful_refresh');
  localStorage.removeItem('peaceful_token');
  token='';
  boot=null;
  $('outBtn').classList.add('hide');
  $('app').classList.add('hide');
  $('shopName').textContent='Greater St. Louis';
  showPublic('publicHome');
}
async function start(){
  try{
    boot=await api('bootstrap');
    ['publicHome','publicRequest','publicApply','login','publicFoot','paidOk'].forEach(x=>$(x).classList.add('hide'));
    $('app').classList.remove('hide');
    $('outBtn').classList.remove('hide');
    $('shopName').textContent=boot.shop.name;
    $('type').innerHTML=(boot.types||[]).map(x=>'<option value="'+esc(x.key)+'">'+esc(x.name)+'</option>').join('');
    renderHistory();
    renderDesk();
    show('dash');
  }catch(e){
    $('loginErr').textContent=e.message;
    showPublic('login');
  }
}
function show(id){
  ['dash','history','editor'].forEach(x=>$(x).classList.toggle('hide',x!==id));
  if(id==='history')renderHistory();
}
function renderHistory(){
  if(!boot)return;
  let h=boot.history||[];
  $('sDraft').textContent=h.filter(x=>x.status!=='complete').length;
  $('sDone').textContent=h.filter(x=>x.status==='complete').length;
  let m=new Date().toISOString().slice(0,7);
  $('sMonth').textContent=h.filter(x=>String(x.performed_at).slice(0,7)===m).length;
  $('historyList').innerHTML=h.length?h.map(x=>'<div class="history-row"><b>'+esc(x.vehicle_text||x.vin||'Inspection')+'</b><br><span class="pill">'+esc(x.status||'saved')+'</span> '+new Date(x.performed_at).toLocaleDateString()+(x.share_token?' · <a target="_blank" href="'+REPORT+'?t='+encodeURIComponent(x.share_token)+'">report</a>':'')+'<label style="display:block;margin-top:12px">Add photo to this inspection<input type="file" accept="image/jpeg,image/png,image/webp,image/heic,image/heif" data-inspection="'+esc(x.id)+'" onchange="attachHistoryPhoto(this)"></label><div id="media-'+esc(x.id)+'"></div></div>').join(''):'<p class="muted">No inspections yet.</p>';
  loadHistoryPhotos();
}
async function attachHistoryPhoto(input){
  const f=input.files&&input.files[0];if(!f)return;
  input.disabled=true;
  try{
    await api('attach_photo',{method:'POST',body:JSON.stringify({inspection_id:input.dataset.inspection,photo_base64:await fileData(f),caption:f.name})});
    boot=await api('bootstrap');renderHistory();toast('Photo saved to this inspection');
  }catch(e){toast(e.message);input.disabled=false}
}
async function loadHistoryPhotos(){
  for(const p of (boot.media||[])){
    const host=$('media-'+p.inspection_id);if(!host)continue;
    try{const r=await fetch(FN+'?api=photo&id='+encodeURIComponent(p.id),{headers:{Authorization:'Bearer '+token}});if(!r.ok)continue;const blob=await r.blob();const img=document.createElement('img');img.src=URL.createObjectURL(blob);img.alt=p.caption||'Inspection photo';img.style.cssText='display:block;max-width:220px;width:100%;height:auto;margin-top:8px;border-radius:8px';host.appendChild(img)}catch(e){}
  }
}
function staffOpts(cur){
  const staff=boot.staff||[];
  return '<option value="">Unassigned</option>'+staff.map(s=>'<option value="'+esc(s.user_id)+'"'+(s.user_id===cur?' selected':'')+'>'+esc(s.role||'tech')+' · '+esc(String(s.user_id||'').slice(0,8))+'</option>').join('');
}
function renderDesk(){
  if(!boot)return;
  if(boot.isOwner){
    $('ownerCard').classList.remove('hide');
    $('techJobs').classList.add('hide');
    const apps=boot.applications||[];
    $('appList').innerHTML=apps.length?apps.map(a=>'<div class="history-row"><b>'+esc(a.full_name)+'</b> · '+esc(a.city||'')+' '+esc(a.zip||'')+'<br><span class="muted">'+esc(a.email)+' · '+esc(a.phone)+'</span><br><span class="pill">'+esc(a.years_experience==null?'':a.years_experience)+' yrs</span>'+(a.has_commercial_insurance?'<span class="pill">commercial insurance</span>':'<span class="pill">no commercial insurance listed</span>')+(a.ase_certs?'<div class="muted">'+esc(a.ase_certs)+'</div>':'')+(a.notes?'<div class="muted">'+esc(a.notes)+'</div>':'')+'</div>').join(''):'<p class="muted">No open applications.</p>';
    const jobs=boot.jobs||[];
    $('jobList').innerHTML=jobs.length?jobs.map(j=>'<div class="history-row"><b>Job '+esc(String(j.id).slice(0,8))+'</b> · <span class="pill">'+(j.assigned_tech?('assigned '+esc(String(j.assigned_tech).slice(0,8))):'unassigned')+'</span><div class="grid" style="margin-top:8px"><select id="asg-'+esc(j.id)+'">'+staffOpts(j.assigned_tech)+'</select><button type="button" class="asgBtn" data-job="'+esc(j.id)+'">Assign</button></div></div>').join(''):'<p class="muted">No shop jobs yet.</p>';
    $('jobList').onclick=function(ev){var b=ev.target&&ev.target.closest&&ev.target.closest('.asgBtn'); if(b) assignJob(b.getAttribute('data-job'));};
  }else{
    $('ownerCard').classList.add('hide');
    $('techJobs').classList.remove('hide');
    const jobs=boot.jobs||[];
    $('myJobs').innerHTML=jobs.length?jobs.map(j=>'<div class="history-row"><b>Job '+esc(String(j.id).slice(0,8))+'</b> · <span class="pill">assigned to you</span>'+(j.id?'<div class="muted">Use this Job ID on a new inspection: '+esc(j.id)+'</div>':'')+'</div>').join(''):'<p class="muted">No jobs assigned to you yet.</p>';
  }
}
async function assignJob(jobId){
  try{
    const sel=$('asg-'+jobId);
    await api('assign',{method:'POST',body:JSON.stringify({job_id:jobId,assigned_tech:sel&&sel.value?sel.value:null})});
    boot=await api('bootstrap');
    renderDesk();
    toast('Assignment saved');
  }catch(e){alert(e.message)}
}
async function newInspection(){show('editor');$('afterSave').classList.add('hide');await loadTemplate()}
async function loadTemplate(){
  let k=$('type').value;if(!k)return;
  let j=await api('template&key='+encodeURIComponent(k));
  template=j.items||[];
  $('items').innerHTML=template.map((x,i)=>'<div class="finding" data-i="'+i+'"><b>'+esc(x.section)+' - '+esc(x.item)+'</b><div class="result"><button type="button" data-r="green" onclick="setResult('+i+',this)">Pass</button><button type="button" data-r="yellow" onclick="setResult('+i+',this)">Attention</button><button type="button" data-r="red" onclick="setResult('+i+',this)">Fail</button><button type="button" data-r="na" onclick="setResult('+i+',this)">N/A</button></div><input class="measure" placeholder="Measurement / value (optional)"><textarea class="note" placeholder="Notes / condition"></textarea><label>Evidence photo</label><input class="file" type="file" accept="image/*"><label><input class="repair" type="checkbox" style="width:auto"> Repair / follow-up recommended</label><input class="hours" type="number" step="0.1" placeholder="Estimated labor hours"></div>').join('');
}
function setResult(i,b){
  let r=b.getAttribute('data-r');
  let el=document.querySelector('.finding[data-i="'+i+'"]');
  el.dataset.result=r;
  el.querySelectorAll('.result button').forEach(x=>x.className='');
  b.className='on '+r;
}
function fileData(f){return new Promise(res=>{if(!f)return res(null);let rd=new FileReader();rd.onload=()=>res(rd.result);rd.readAsDataURL(f)})}
async function saveInspection(){
  try{
    toast('Saving inspection…');
    let findings=[];
    for(let el of document.querySelectorAll('.finding')){
      let i=+el.dataset.i,base=template[i],file=el.querySelector('.file').files[0];
      findings.push({section:base.section,item:base.item,sort:base.sort,result:el.dataset.result||'na',measurement:el.querySelector('.measure').value,note:el.querySelector('.note').value,recommend_repair:el.querySelector('.repair').checked,estimated_hours:Number(el.querySelector('.hours').value)||null,photo_base64:await fileData(file)});
    }
    let test_photos=[];
    for(let el of document.querySelectorAll('.testev')){
      for(let f of el.files||[]){
        test_photos.push({stage:el.dataset.stage,caption:el.dataset.caption,photo_base64:await fileData(f),mime_type:f.type||null});
      }
    }
    const vf=$('video').files[0];
    let body={inspection_key:$('type').value,job_id:$('jobid').value.trim(),test_photos,customer_name:$('cust').value,customer_phone:$('phone').value,customer_email:$('custEmail').value,vehicle_text:$('vehicle').value,vin:$('vin').value.toUpperCase(),odometer:Number($('odo').value)||null,location:$('loc').value,vehicle_condition:$('vehicleCondition').value||null,concern:$('concern').value||null,concern_reproduced:$('reproduced').value===''?null:$('reproduced').value==='yes',suspected_cause:$('cause').value||null,road_test_performed:$('road').value===''?null:$('road').value==='yes',road_test_notes:$('roadNotes').value||null,video_base64:await fileData(vf),video_name:vf?.name||null,overall:$('overall').value,summary:$('summary').value,recommendation:$('recommendation').value,signature_png:$('signature').value,status:'complete',findings};
    let j=await api('save',{method:'POST',body:JSON.stringify(body)});
    let url=REPORT+'?t='+j.share_token;
    $('reportLink').href=url;
    let text='Your Peaceful Motors inspection report: '+url;
    $('emailLink').href='mailto:'+encodeURIComponent(body.customer_email||'')+'?subject='+encodeURIComponent('Peaceful Motors Inspection Report')+'&body='+encodeURIComponent(text);
    $('smsLink').href='sms:'+encodeURIComponent(body.customer_phone||'')+'?&body='+encodeURIComponent(text);
    window.lastReport={url,text};
    $('afterSave').classList.remove('hide');
    boot.history.unshift(j.inspection);
    renderHistory();
    toast('Inspection saved');
  }catch(e){alert(e.message)}
}
async function shareReport(){
  let x=window.lastReport;if(!x)return;
  if(navigator.share)await navigator.share({title:'Peaceful Motors Inspection Report',text:'Your inspection report is ready.',url:x.url});
  else{await navigator.clipboard.writeText(x.url);toast('Report link copied')}
}
async function sendRequest(){
  const err=$('reqErr');
  try{
    err.textContent='Sending…';
    const name=$('reqName').value.trim(), phone=$('reqPhone').value.trim(), email=$('reqEmail').value.trim();
    if(!name){err.textContent='Please add your name.';return}
    if(!phone&&!email){err.textContent='Please add a phone or email so we can follow up.';return}
    const need=$('reqType').value; const notes=$('reqNotes').value.trim();
    const r=await fetch(FN+'?api=request',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({customer_name:name,phone,email,vehicle:$('reqVehicle').value.trim(),service_need:notes?need+' - '+notes:need,service_address:$('reqAddr').value.trim()})});
    const j=await r.json().catch(()=>({}));
    if(!r.ok){err.textContent=j.error||'Could not send request';return}
    err.textContent='';
    $('requestForm').classList.add('hide');
    $('reqOk').classList.remove('hide');
    const payWrap=$('reqPayWrap'); const payA=$('reqPayPpi'); const spec=PAY_MAP[need];
    if(payWrap&&payA&&spec){payA.href='https://inspects.peacefulmotors.com/book?service='+encodeURIComponent(spec.key==='compact_car'?'standard_ppi':spec.key);payA.textContent='Book & pay $'+(spec.cents/100)+' to confirm';payWrap.classList.remove('hide')}
    else if(payWrap) payWrap.classList.add('hide');
  }catch(e){err.textContent=e.message||'Could not send request'}
}
async function sendApply(){
  const err=$('apErr');
  try{
    err.textContent='Sending…';
    const r=await fetch(FN+'?api=apply',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({full_name:$('apName').value.trim(),email:$('apEmail').value.trim(),phone:$('apPhone').value.trim(),city:$('apCity').value.trim(),zip:$('apZip').value.trim(),years_experience:$('apYears').value.trim(),ase_certs:$('apAse').value.trim(),has_commercial_insurance:$('apIns').value,notes:$('apNotes').value.trim()})});
    const j=await r.json().catch(()=>({}));
    if(!r.ok){err.textContent=j.error||'Could not send application';return}
    err.textContent='';
    $('applyForm').classList.add('hide');
    $('apOk').classList.remove('hide');
  }catch(e){err.textContent=e.message||'Could not send application'}
}
try{const q=new URLSearchParams(location.search);const j=q.get('job');if(j)$('jobid').value=j;const sid=q.get('session_id');if(q.get('paid')==='1'&&sid){fetch(FN+'?api=verify_payment&session_id='+encodeURIComponent(sid)).then(r=>r.json()).then(d=>{if(d&&d.paid){const p=$('paidOk');if(p)p.classList.remove('hide')}}).catch(()=>{})}}catch(e){}
$('loginForm').addEventListener('submit',e=>{e.preventDefault();login()});
$('resetBtn').addEventListener('click',resetPass);
$('showPass').addEventListener('click',()=>{const i=$('pass');const b=$('showPass');const on=i.type==='password';i.type=on?'text':'password';b.textContent=on?'Hide':'Show'});
$('homePayPick').addEventListener('change',function(){if(this.value) location.href=this.value});
$('requestForm').addEventListener('submit',e=>{e.preventDefault();sendRequest()});
$('applyForm').addEventListener('submit',e=>{e.preventDefault();sendApply()});
$('outBtn').addEventListener('click',logout);
$('saveNewPass').addEventListener('click',finishRecovery);
if(!handleRecoveryLink()&&token)start();
</script>
<script>
(function(){
  var g=function(id){return document.getElementById(id)};
  window.goTo=function(id){
    var home=g('publicHome');
    if(home&&home.classList.contains('hide')&&typeof showPublic==='function'&&!(g('app')&&!g('app').classList.contains('hide'))){showPublic('publicHome')}
    var el=g(id);if(el){el.scrollIntoView({behavior:'smooth',block:'start'});try{history.replaceState(null,'','#'+id)}catch(e){}}
    return false;
  };
  var origShow=window.showPublic;
  if(typeof origShow==='function'){
    window.showPublic=function(id){
      if(id==='publicApply'){origShow('publicHome');setTimeout(function(){window.goTo('careers')},30);return}
      return origShow(id);
    };
  }
  var y=g('pubYear');if(y)y.textContent=new Date().getFullYear();
  var form=g('jobForm');if(!form)return;
  var busy=false;
  function fail(m){g('jaErr').textContent=m;g('jaBtn').disabled=false;busy=false}
  form.addEventListener('submit',function(e){
    e.preventDefault();if(busy)return;
    var name=g('jaName').value.trim(),phone=g('jaPhone').value.trim(),email=g('jaEmail').value.trim();
    var role=g('jaRole').value;var yrs=g('jaYears').value.trim(),file=g('jaResume').files&&g('jaResume').files[0];
    g('jaErr').textContent='';
    if(name.length<2)return fail('Please enter your full name.');
    if(phone.replace(/[^0-9]/g,'').length<7)return fail('Please enter a phone number we can reach you at.');
    if(!/^[^@ ]+@[^@ ]+[.][^@ ]+$/.test(email))return fail('Please enter a valid email address.');
    if(!role)return fail('Please choose the role you are applying for.');
    if(yrs!==''&&(isNaN(Number(yrs))||Number(yrs)<0||Number(yrs)>70))return fail('Years of experience should be a number between 0 and 70.');
    if(file){
      var ok=/[.](pdf|doc|docx)$/i.test(file.name);
      if(!ok)return fail('Resume must be a PDF, DOC, or DOCX file.');
      if(file.size>5*1024*1024)return fail('Resume must be 5 MB or smaller.');
    }
    busy=true;g('jaBtn').disabled=true;g('jaErr').textContent='Sending\u2026';
    var fd=new FormData(form);
    if(!file)fd.delete('resume');
    fetch(FN+'?api=job_apply',{method:'POST',body:fd}).then(function(r){
      return r.json().catch(function(){return {}}).then(function(j){
        if(!r.ok||!j.ok){return fail(j.error||'Something went wrong sending your application. Please try again or call 314-919-7456.')}
        g('jaErr').textContent='';form.classList.add('hide');g('jaOk').classList.remove('hide');
        g('jaOk').scrollIntoView({behavior:'smooth',block:'center'});
      });
    }).catch(function(){fail('Network problem. Please check your connection and try again.')});
  });
  if(location.hash==='#staff'&&typeof origShow==='function'){setTimeout(function(){origShow('login')},50)}
  if(location.hash==='#careers'||location.hash==='#services'||location.hash==='#how'){setTimeout(function(){window.goTo(location.hash.slice(1))},200)}
})();
</script>
</body>
</html>`;

const CORS = {
  "access-control-allow-origin": "*",
  "access-control-allow-headers": "authorization,content-type,apikey",
  "access-control-allow-methods": "GET,POST,OPTIONS",
  "cache-control": "no-store",
};

function json(data: any, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: { ...CORS, "content-type": "application/json" } });
}

Deno.serve(async (req) => {
  try {
    if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS });
    const u = new URL(req.url);
    const api = u.searchParams.get("api");
    if (!api && req.method === "GET") {
      const seg = u.pathname.replace(/^\/(functions\/v1\/)?inspect/, "").replace(/\/+$/, "").toLowerCase();
      const go = (loc: string) => new Response(null, { status: 302, headers: { location: loc, "cache-control": "no-store" } });
      if (seg === "/join" || seg === "/careers" || seg === "/apply") return go("https://inspect.peacefulmotors.com/#careers");
      if (seg === "/staff" || seg === "/login") return go("https://inspect.peacefulmotors.com/#staff");
      if (seg === "/report") return go("https://inspect.peacefulmotors.com/" + u.search);
    }
    if (!api) {
      return new Response(html, {
        headers: {
          "content-type": "text/html; charset=utf-8",
          "x-content-type-options": "nosniff",
          "cache-control": "no-store",
        },
      });
    }

    if (api === "login" && req.method === "POST") {
      const b = await req.json();
      const r = await fetch(`${SB}/auth/v1/token?grant_type=password`, {
        method: "POST",
        headers: { apikey: PUB, "content-type": "application/json" },
        body: JSON.stringify({ email: String(b.email || "").trim(), password: String(b.password || "") }),
      });
      const t = await r.text();
      return new Response(t, { status: r.status, headers: { ...CORS, "content-type": "application/json" } });
    }

    if (api === "request" && req.method === "POST") {
      const b = await req.json();
      const customer_name = str(b.customer_name, 120);
      const phone = str(b.phone, 40);
      const email = str(b.email, 200);
      const vehicle = str(b.vehicle, 160);
      const service_need = str(b.service_need, 1500);
      const service_address = str(b.service_address, 300);
      if (!customer_name) throw new Error("Name is required");
      if (!phone && !email) throw new Error("Phone or email is required");
      if (!vehicle) throw new Error("Vehicle is required");
      await db("mobile_mechanic_leads", {
        method: "POST",
        headers: { Prefer: "return=minimal" },
        body: JSON.stringify({
          user_id: LEAD_USER,
          source_platform: "peaceful-inspect",
          lead_title: "Inspection request: " + (vehicle || "vehicle"),
          customer_name,
          phone,
          email,
          vehicle,
          service_need,
          service_address,
          territory: "Greater St. Louis",
          stage: "new",
          consent_status: "web-form",
        }),
      });
      return json({ ok: true });
    }

    // ---- Careers form: stored only (QUEUE NEVER SEND: no email/SMS/Slack/webhook) ----
    if (api === "job_apply" && req.method === "POST") {
      // Shared careers endpoint: multipart/form-data (optional resume file) OR application/json (no resume).
      const ct = (req.headers.get("content-type") || "").toLowerCase();
      let fd: FormData;
      if (ct.includes("multipart/form-data")) fd = await req.formData();
      else if (ct.includes("application/json")) {
        const jb = await req.json().catch(() => ({}));
        fd = new FormData();
        for (const [k, v] of Object.entries(jb || {})) if (v != null && typeof v !== "object") fd.set(k, String(v));
      } else return json({ error: "Invalid submission." }, 400);
      // honeypot: silently accept and drop bots
      if (str(fd.get("website"), 200)) return json({ ok: true });
      const name = str(fd.get("name"), 120);
      const phone = str(fd.get("phone"), 40);
      const email = str(fd.get("email"), 200);
      const role = str(fd.get("role"), 20).toLowerCase();
      if (!["tech", "inspector", "office"].includes(role)) return json({ error: "Please choose the role you are applying for." }, 400);
      const trade_certs = str(fd.get("trade_certs"), 600) || null;
      if (name.length < 2) return json({ error: "Please enter your full name." }, 400);
      if (phone.replace(/[^0-9]/g, "").length < 7) return json({ error: "Please enter a phone number we can reach you at." }, 400);
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return json({ error: "Please enter a valid email address." }, 400);
      const yrRaw = str(fd.get("years_experience"), 8);
      let years_experience: number | null = null;
      if (yrRaw !== "") {
        const n = Number(yrRaw);
        if (!Number.isFinite(n) || n < 0 || n > 70) return json({ error: "Years of experience should be between 0 and 70." }, 400);
        years_experience = Math.round(n * 10) / 10;
      }
      // global flood guard (no IP stored): max 60 submissions per hour
      const since = new Date(Date.now() - 3600_000).toISOString();
      const recent = await db(`job_applications?created_at=gte.${encodeURIComponent(since)}&select=id&limit=61`);
      if ((recent?.length || 0) >= 60) return json({ error: "We are receiving a lot of applications right now. Please call 314-919-7456." }, 429);

      let resume_path: string | null = null;
      let resume_filename: string | null = null;
      const f = fd.get("resume");
      if (f && typeof f !== "string" && (f as File).size > 0) {
        const file = f as File;
        if (file.size > 5 * 1024 * 1024) return json({ error: "Resume must be 5 MB or smaller." }, 400);
        const ext = (file.name.split(".").pop() || "").toLowerCase();
        const bytes = new Uint8Array(await file.arrayBuffer());
        const head = Array.from(bytes.slice(0, 4)).map((b) => b.toString(16).padStart(2, "0")).join("");
        const isPdf = head === "25504446"; // %PDF
        const isDoc = head === "d0cf11e0"; // legacy .doc
        const isDocx = head.startsWith("504b"); // zip container
        const mime = ext === "pdf" && isPdf ? "application/pdf"
          : ext === "doc" && isDoc ? "application/msword"
          : ext === "docx" && isDocx ? "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
          : null;
        if (!mime) return json({ error: "Resume must be a PDF, DOC, or DOCX file." }, 400);
        const path = `${new Date().toISOString().slice(0, 7)}/${crypto.randomUUID()}.${ext}`;
        const up = await fetch(`${SB}/storage/v1/object/resumes/${path}`, {
          method: "POST",
          headers: { apikey: KEY, Authorization: `Bearer ${KEY}`, "content-type": mime, "x-upsert": "false" },
          body: bytes,
        });
        if (!up.ok) return json({ error: "We could not save your resume. Please try again or submit without it." }, 500);
        resume_path = path;
        resume_filename = str(file.name, 160);
      }
      let source_host = "inspect.peacefulmotors.com";
      try {
        const o = req.headers.get("origin") || req.headers.get("referer") || "";
        const h = o ? new URL(o).host : "";
        if (h && (h.endsWith("peacefulmotors.com") || h.endsWith(".supabase.co"))) source_host = h;
      } catch (_) { /* keep default */ }
      try {
        await db("job_applications", {
          method: "POST",
          headers: { Prefer: "return=minimal" },
          body: JSON.stringify({ name, phone, email, role, trade_certs, years_experience, resume_path, resume_filename, source_host, status: "new" }),
        });
      } catch (e) {
        if (resume_path) {
          await fetch(`${SB}/storage/v1/object/resumes/${resume_path}`, { method: "DELETE", headers: { apikey: KEY, Authorization: `Bearer ${KEY}` } }).catch(() => {});
        }
        return json({ error: "We could not save your application. Please try again or call 314-919-7456." }, 500);
      }
      return json({ ok: true });
    }

    if (api === "apply" && req.method === "POST") {
      const b = await req.json();
      const full_name = str(b.full_name, 120);
      const email = str(b.email, 200);
      const phone = str(b.phone, 40);
      const city = str(b.city, 80);
      const zip = str(b.zip, 16);
      const ase_certs = str(b.ase_certs, 400) || null;
      const notes = str(b.notes, 2000) || null;
      if (!full_name) throw new Error("Name is required");
      if (!email) throw new Error("Email is required");
      const yearsRaw = String(b.years_experience ?? "").trim();
      const yearsNum = parseInt(yearsRaw, 10);
      const years_experience = Number.isFinite(yearsNum) ? yearsNum : null;
      const ins = String(b.has_commercial_insurance || "").toLowerCase();
      const has_commercial_insurance = ins === "yes" || ins === "true" || b.has_commercial_insurance === true;
      await db("inspector_applications", {
        method: "POST",
        headers: { Prefer: "return=minimal" },
        body: JSON.stringify({
          shop_id: INSPECT_SHOP,
          full_name,
          email,
          phone,
          city,
          zip,
          years_experience,
          ase_certs,
          has_commercial_insurance,
          notes,
          status: "new",
        }),
      });
      return json({ ok: true });
    }

    if (api === "verify_payment") {
      // Server-side replacement for the old client-side `?paid=1` flag.
      // Scoped strictly to the exact session_id match - never returns the
      // booking row itself, only a boolean, so it can't leak another
      // customer's data even if someone guesses/enumerates session ids.
      const sessionId = str(u.searchParams.get("session_id") || "", 200);
      if (!sessionId) return json({ ok: true, paid: false });
      let rows: any[] = [];
      try {
        rows = (await db(
          `bookings?stripe_checkout_session_id=eq.${encodeURIComponent(sessionId)}&select=status,paid_claimed&limit=1`,
        )) || [];
      } catch {
        rows = [];
      }
      const b = rows[0];
      const paid = !!b && (b.status === "payment_verified" || b.paid_claimed === true);
      return json({ ok: true, paid });
    }

    const me = await user(req);
    if (!me) return json({ error: "Unauthorized" }, 401);
    const shop = await shopFor(me.id);
    if (!shop) return json({ error: "No Peaceful shop access found for this login" }, 403);
    const staff = await staffFor(me.id, shop.id);
    const { role, isOwner } = isOwnerRole(shop, me.id, staff);

    if (api === "attach_photo" && req.method === "POST") {
      const b=await req.json();
      const id=str(b.inspection_id,80);
      if(!/^[0-9a-f-]{36}$/i.test(id))return json({error:"Valid inspection required"},400);
      const rows=await db(`inspections?id=eq.${encodeURIComponent(id)}&shop_id=eq.${shop.id}&select=id,job_id&limit=1`);
      const inspection=rows?.[0];
      if(!inspection)return json({error:"Inspection not found"},404);
      const jobs=await db(`jobs?id=eq.${encodeURIComponent(inspection.job_id)}&shop_id=eq.${shop.id}&select=id,assigned_tech&limit=1`);
      const job=jobs?.[0];
      if(!job||(!isOwner&&job.assigned_tech!==me.id))return json({error:"Forbidden"},403);
      const data=String(b.photo_base64||'');
      const mime=data.match(/^data:(image\/(?:jpeg|png|webp|heic|heif));base64,/i)?.[1]?.toLowerCase();
      if(!mime)return json({error:"Choose a JPEG, PNG, WebP or iPhone photo"},400);
      const ext=mime.split('/')[1];
      const up=await upload(`inspections/${shop.id}/${inspection.id}/${crypto.randomUUID()}.${ext}`,data);
      if(!up?.path)throw new Error("Photo upload failed");
      const photos=await db("job_photos?select=id,inspection_id,job_id",{method:"POST",headers:{Prefer:"return=representation"},body:JSON.stringify({
        job_id:job.id,inspection_id:inspection.id,url:up.path,storage_path:up.path,
        caption:str(b.caption,200)||"Inspection photo",stage:"findings",media_kind:"photo",mime_type:mime,customer_visible:true
      })});
      return json({photo:photos?.[0]});
    }

    if (api === "photo") {
      const photoId = str(u.searchParams.get("id") || "", 80);
      if (!photoId) return json({ error: "photo id required" }, 400);
      const photoRows = await db(`job_photos?id=eq.${encodeURIComponent(photoId)}&select=id,job_id,storage_path,url,mime_type&limit=1`);
      const photo = photoRows?.[0];
      if (!photo) return json({ error: "Photo not found" }, 404);
      const photoJobs = await db(`jobs?id=eq.${encodeURIComponent(photo.job_id)}&shop_id=eq.${shop.id}&select=id,assigned_tech&limit=1`);
      const photoJob = photoJobs?.[0];
      if (!photoJob || (!isOwner && photoJob.assigned_tech !== me.id)) return json({ error: "Forbidden" }, 403);
      const path = String(photo.storage_path || photo.url || "");
      if (!path) return json({ error: "Photo object missing" }, 404);
      const objectResponse = await fetch(`${SB}/storage/v1/object/job-photos/${path.split("/").map(encodeURIComponent).join("/")}`, { headers: H });
      if (!objectResponse.ok) return json({ error: "Photo object unavailable" }, objectResponse.status);
      return new Response(objectResponse.body, { status: 200, headers: { ...CORS, "content-type": photo.mime_type || objectResponse.headers.get("content-type") || "application/octet-stream", "x-content-type-options": "nosniff" } });
    }

    if (api === "bootstrap") {
      const [types, historyRows] = await Promise.all([
        db("inspection_types?select=key,name,vehicle_kind,base_price_cents,description&order=name.asc"),
        db(`inspections?shop_id=eq.${shop.id}&select=id,job_id,inspection_key,vehicle_text,vin,status,overall,performed_at,share_token,customer_name&order=performed_at.desc&limit=100`),
      ]);
      let applications: any[] = [];
      let staffList: any[] = [];
      let jobs: any[] = [];
      let history = historyRows;
      if (isOwner) {
        const [apps, people, shopJobs] = await Promise.all([
          db(`inspector_applications?shop_id=eq.${shop.id}&status=eq.new&select=id,full_name,email,phone,city,zip,years_experience,ase_certs,has_commercial_insurance,notes,status&order=id.desc&limit=100`),
          db(`staff?shop_id=eq.${shop.id}&select=user_id,role`),
          db(`jobs?shop_id=eq.${shop.id}&select=id,assigned_tech,shop_id&order=id.desc&limit=100`),
        ]);
        applications = apps || [];
        staffList = people || [];
        jobs = shopJobs || [];
      } else {
        jobs = (await db(`jobs?shop_id=eq.${shop.id}&assigned_tech=eq.${me.id}&select=id,assigned_tech,shop_id&order=id.desc&limit=100`)) || [];
      }
      const accessibleJobIds = (jobs || []).map((j: any) => j.id).filter(Boolean);
      if (!isOwner) history = (history || []).filter((i: any) => accessibleJobIds.includes(i.job_id));
      let media: any[] = [];
      if (accessibleJobIds.length) {
        media = (await db(`job_photos?job_id=in.(${accessibleJobIds.map((id: string) => encodeURIComponent(id)).join(",")})&select=id,job_id,inspection_id,caption,stage,mime_type,created_at&order=created_at.asc`)) || [];
      }
      return json({ shop, types, history, media, role, isOwner, applications, staff: staffList, jobs });
    }

    if (api.startsWith("template")) {
      const k = u.searchParams.get("key") || "";
      const items = await db(`inspection_items?inspection_key=eq.${encodeURIComponent(k)}&select=section,item,sort&order=sort.asc`);
      return json({ items });
    }

    if (api === "save" && req.method === "POST") {
      const b = await req.json();
      if (!b.inspection_key) throw new Error("Inspection type required");
      const jobId = String(b.job_id || "").trim();
      const jobRows = await db(`jobs?id=eq.${encodeURIComponent(jobId)}&shop_id=eq.${shop.id}&select=id,customer_id,vehicle_id,shop_id,assigned_tech`);
      const job = jobRows?.[0];
      if (!job) throw new Error("Job not found in this shop");
      if (!isOwner && job.assigned_tech !== me.id) return json({ error: "Job is not assigned to this inspector" }, 403);
      const priceRows = await db(`inspection_types?key=eq.${encodeURIComponent(b.inspection_key)}&select=base_price_cents&limit=1`);
      let video = null;
      if (b.video_base64) {
        const ext = (String(b.video_name || "").toLowerCase().endsWith(".mov")) ? "mov" : "mp4";
        const up = await upload(`inspections/${shop.id}/videos/${crypto.randomUUID()}.${ext}`, b.video_base64);
        video = up?.path || null;
      }
      const ins = await db("inspections?select=*", {
        method: "POST",
        headers: { Prefer: "return=representation" },
        body: JSON.stringify({
          shop_id: shop.id,
          job_id: job.id,
          customer_id: job.customer_id,
          vehicle_id: job.vehicle_id,
          inspection_key: b.inspection_key,
          performed_by: me.id,
          performed_at: new Date().toISOString(),
          odometer: b.odometer,
          vin: b.vin || null,
          location: b.location || null,
          status: b.status || "complete",
          overall: b.overall || null,
          summary: b.summary || null,
          recommendation: b.recommendation || null,
          signature_png: b.signature_png || null,
          price_cents: priceRows?.[0]?.base_price_cents || null,
          paid: false,
          customer_name: b.customer_name || null,
          customer_email: b.customer_email || null,
          customer_phone: b.customer_phone || null,
          vehicle_text: b.vehicle_text || null,
          vehicle_condition: b.vehicle_condition || null,
          concern: b.concern || null,
          concern_reproduced: b.concern_reproduced,
          suspected_cause: b.suspected_cause || null,
          road_test_performed: b.road_test_performed,
          road_test_notes: b.road_test_notes || null,
          video_url: video,
        }),
      });
      const x = ins[0];
      const rows: any[] = [];
      const photos: any[] = [];
      const STAGES = new Set(["intake", "inspection", "dtc", "findings", "repair", "qc"]);
      for (const z of (b.findings || [])) {
        let photo = null, mime = null;
        if (z.photo_base64) {
          const up = await upload(`inspections/${shop.id}/${x.id}/${crypto.randomUUID()}.jpg`, z.photo_base64);
          photo = up?.path || null;
          mime = up?.mime || null;
        }
        rows.push({
          inspection_id: x.id,
          section: z.section,
          item: z.item,
          result: z.result || "na",
          measurement: z.measurement || null,
          note: z.note || null,
          photo_url: photo,
          recommend_repair: !!z.recommend_repair,
          estimated_hours: z.estimated_hours || null,
          sort: z.sort || 0,
        });
        if (photo) {
          const cap = [z.section, z.item].filter(Boolean).join("/") || String(z.item || "finding");
          const st = STAGES.has(z.item) ? z.item : "findings";
          photos.push({ job_id: job.id, inspection_id: x.id, url: photo, storage_path: photo, caption: cap, stage: st, media_kind: "photo", mime_type: mime || null, customer_visible: true });
        }
      }
      for (const z of (b.test_photos || [])) {
        if (!z.photo_base64) continue;
        const up = await upload(`inspections/${shop.id}/${x.id}/${crypto.randomUUID()}.jpg`, z.photo_base64);
        if (!up?.path) continue;
        const cap = String(z.caption || "TEST - NON-CUSTOMER");
        const st = STAGES.has(z.stage) ? z.stage : "findings";
        photos.push({ job_id: job.id, inspection_id: x.id, url: up.path, storage_path: up.path, caption: cap, stage: st, media_kind: "photo", mime_type: up.mime || z.mime_type || null, customer_visible: true });
      }
      if (rows.length) await db("inspection_findings", { method: "POST", headers: { Prefer: "return=minimal" }, body: JSON.stringify(rows) });
      if (photos.length) await db("job_photos", { method: "POST", headers: { Prefer: "return=minimal" }, body: JSON.stringify(photos) });
      return json({
        share_token: x.share_token,
        inspection: {
          id: x.id,
          inspection_key: x.inspection_key,
          vehicle_text: x.vehicle_text,
          vin: x.vin,
          status: x.status,
          overall: x.overall,
          performed_at: x.performed_at,
          share_token: x.share_token,
          customer_name: x.customer_name,
        },
      });
    }

    if (api === "assign" && req.method === "POST") {
      if (!isOwner) return json({ error: "Owner only" }, 403);
      const b = await req.json();
      const jobId = str(b.job_id, 80);
      if (!jobId) throw new Error("job_id required");
      const jobRows = await db(`jobs?id=eq.${encodeURIComponent(jobId)}&shop_id=eq.${shop.id}&select=id`);
      if (!jobRows?.[0]) throw new Error("Job not found in this shop");
      const tech = b.assigned_tech == null || b.assigned_tech === "" ? null : str(b.assigned_tech, 80);
      if(tech){
        const member=await staffFor(tech,shop.id);
        if(!member||!["tech","inspector","owner","admin"].includes(String(member.role).toLowerCase()))
          return json({error:"Choose an inspector or technician from this shop"},400);
      }
      const updated = await db(`jobs?id=eq.${encodeURIComponent(jobId)}&shop_id=eq.${shop.id}`, {
        method: "PATCH",
        headers: { Prefer: "return=representation" },
        body: JSON.stringify({ assigned_tech: tech }),
      });
      return json({ job: updated?.[0] || null });
    }

    return json({ error: "Not found" }, 404);
  } catch (e) {
    return json({ error: String((e as Error).message || e) }, 500);
  }
});
