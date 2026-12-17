import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const SB = Deno.env.get("SUPABASE_URL") || "https://xsqjskbcmsjzkumbsrti.supabase.co";
const SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
const PUB_KEY = "sb_publishable_rBiDWcgl42rwm87-zR7gLg_4Myuek_4";
const DB_H = { apikey: SERVICE_KEY, Authorization: `Bearer ${SERVICE_KEY}`, "content-type": "application/json" };

async function me(req: Request) {
  const a = req.headers.get("authorization");
  if (!a) return null;
  const r = await fetch(`${SB}/auth/v1/user`, { headers: { apikey: PUB_KEY, authorization: a } });
  return r.ok ? await r.json() : null;
}

async function db(p: string) {
  const r = await fetch(`${SB}/rest/v1/${p}`, { headers: DB_H });
  if (!r.ok) throw new Error(await r.text());
  return await r.json();
}

async function hasShopAccess(uid: string): Promise<string | null> {
  const owned = await db(`shops?owner_user=eq.${uid}&select=id&limit=1`);
  if (owned?.length) return owned[0].id;
  const staff = await db(`staff?user_id=eq.${uid}&select=shop_id&limit=1`);
  if (staff?.length) return staff[0].shop_id;
  return null;
}

const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="theme-color" content="#6c030d">
<title>Peaceful Motors Booking Command Center</title>
<script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2"></script>
<style>
:root{--r:#6c030d;--rd:#4e0209;--g:#2f6b3a;--bg:#fbf8f5;--ink:#1d1a17;--line:#e4ddd3}
*{box-sizing:border-box}
body{margin:0;background:var(--bg);color:var(--ink);font:15px -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif}
h1,h2,h3,.brand{font-family:Georgia,"Times New Roman",serif}
.w{max-width:1180px;margin:auto;padding:16px}
.top{border-bottom:4px solid var(--r);padding:12px 0}
.brand{font-weight:700;font-size:20px;color:var(--r);letter-spacing:.03em}
.card{background:#fff;border:1px solid var(--line);border-radius:14px;padding:14px;margin:10px 0}
.grid{display:grid;grid-template-columns:repeat(2,1fr);gap:10px}
.btn,button{display:inline-flex;align-items:center;justify-content:center;padding:9px 12px;border:0;border-radius:9px;text-decoration:none;background:#2d2927;color:#fff;font-weight:600;cursor:pointer}
.red{background:var(--r)}
.green{background:var(--g)}
.danger{background:#7f2424}
.actions{display:flex;gap:7px;flex-wrap:wrap;margin-top:9px}
.muted{color:#5f5750}
.missing{color:#9e1e1e;font-weight:700}
.hidden{display:none}
input,select{width:100%;padding:10px;border:1px solid #cfc6bc;border-radius:9px;margin:5px 0}
@media(max-width:720px){.grid{grid-template-columns:1fr}}
</style>
</head>
<body>
<main class="w">
  <div class="top">
    <div class="brand">PEACEFUL MOTORS | BOOKING COMMAND CENTER</div>
    <div class="muted">Real bookings only | Synced with peacefulmotors@gmail.com Google Calendar</div>
  </div>
  <section id="auth" class="card">
    <h2>Staff sign in</h2>
    <input id="email" type="email" placeholder="Email">
    <input id="password" type="password" placeholder="Password">
    <button class="red" onclick="signin()">Sign in</button>
    <p id="msg" class="muted"></p>
  </section>
  <section id="app" class="hidden">
    <div class="actions">
      <button class="green" onclick="load()">Refresh</button>
      <a class="btn green" target="_blank" rel="noopener noreferrer" href="https://calendar.google.com/calendar/u/0/r">Open Google Calendar</a>
      <a class="btn red" target="_blank" rel="noopener noreferrer" href="https://schedule.peacefulmotors.com/">Open Scheduler</a>
      <button onclick="logout()">Sign out</button>
    </div>
    <p id="syncMsg" class="muted"></p>
    <div id="list"></div>
  </section>
</main>
<div id="reschedOverlay" style="display:none;position:fixed;inset:0;background:rgba(0,0,0,.55);align-items:center;justify-content:center;z-index:50">
  <div class="card" style="max-width:360px;width:92%">
    <h3>Reschedule</h3>
    <label>New date</label>
    <input id="reschedDate" type="date">
    <label>New time window</label>
    <select id="reschedWindow"><option value="">Choose a time</option></select>
    <p id="reschedErr" class="muted"></p>
    <div class="actions">
      <button class="green" onclick="confirmResched()">Save</button>
      <button onclick="closeResched()">Cancel</button>
    </div>
  </div>
</div>
<script>
const sb=supabase.createClient('${SB}','${PUB_KEY}');
const $=x=>document.getElementById(x);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const AVAIL='${SB}/functions/v1/availability';
const FN=location.origin+location.pathname;
let reschedId=null;
async function loadReschedWindows(){
  const d=$('reschedDate').value,sel=$('reschedWindow');
  sel.innerHTML='<option value="">Loading...</option>';
  sel.disabled=true;
  if(!d)return;
  try{
    const r=await fetch(AVAIL+'?start='+d+'&end='+d);
    const j=await r.json();
    const opts=(j.slots||[]).filter(s=>s.available).map(s=>s.window);
    sel.innerHTML=(opts.length?'<option value="">Choose a time</option>':'<option value="">No times available this date</option>')+opts.map(w=>'<option value="'+w+'">'+w+'</option>').join('');
    sel.disabled=!opts.length;
  }catch(e){sel.innerHTML='<option value="">Could not load times</option>';}
}
function openResched(id){
  reschedId=id;
  $('reschedErr').textContent='';
  $('reschedDate').value='';
  $('reschedWindow').innerHTML='<option value="">Choose a date first</option>';
  $('reschedWindow').disabled=true;
  $('reschedOverlay').style.display='flex';
}
function closeResched(){reschedId=null;$('reschedOverlay').style.display='none';}
$('reschedDate').addEventListener('change',loadReschedWindows);
async function syncCalendarBestEffort(id,phase){
  try{
    const {data:{session}}=await sb.auth.getSession();
    if(!session?.access_token)return;
    const ctrl=new AbortController();
    const t=setTimeout(()=>ctrl.abort(),10000);
    const r=await fetch(FN+'?api=sync-calendar',{
      method:'POST',
      headers:{'content-type':'application/json',Authorization:'Bearer '+session.access_token},
      body:JSON.stringify({booking_id:id,phase:phase||'manual_sync'}),
      signal:ctrl.signal
    });
    clearTimeout(t);
    const j=await r.json().catch(()=>({}));
    $('syncMsg').textContent=j.ok?'Google Calendar synced ('+(j.action||'ok')+').':'Google Calendar sync warning: '+(j.error||'HTTP '+r.status);
  }catch(e){
    $('syncMsg').textContent='Google Calendar sync failed: '+(e.message||e);
  }
}
async function confirmResched(){
  const d=$('reschedDate').value,w=$('reschedWindow').value;
  if(!d||!w){$('reschedErr').textContent='Choose a date and a time window.';return;}
  const id=reschedId;
  const {error}=await sb.rpc('booking_command',{p_booking_id:id,p_action:'reschedule',p_date:d,p_window:w});
  if(error){$('reschedErr').textContent=error.message;return;}
  closeResched();
  await syncCalendarBestEffort(id,'rescheduled');
  load();
}
async function signin(){
  const {error}=await sb.auth.signInWithPassword({email:$('email').value.trim(),password:$('password').value});
  if(error)return $('msg').textContent=error.message;
  boot();
}
async function logout(){await sb.auth.signOut();location.reload();}
function link(kind,v,label){
  if(!v)return '';
  const h=kind==='tel'?'tel:'+v:kind==='sms'?'sms:'+v:kind==='mail'?'mailto:'+v:'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(v);
  return '<a class="btn" '+(kind==='map'?'target="_blank" rel="noopener" ':'')+'href="'+h+'">'+label+'</a>';
}
async function cmd(id,a){
  if(a==='reschedule'){openResched(id);return;}
  if(a==='sync_calendar'){await syncCalendarBestEffort(id,'manual_sync');load();return;}
  const {error}=await sb.rpc('booking_command',{p_booking_id:id,p_action:a,p_date:null,p_window:null});
  if(error){alert(error.message);return;}
  if(a==='cancel')await syncCalendarBestEffort(id,'cancelled');
  if(a==='confirm')await syncCalendarBestEffort(id,'confirmed');
  load();
}
async function load(){
  const {data,error}=await sb.from('staff_booking_command').select('*').order('booking_date',{ascending:true});
  if(error)return $('list').innerHTML='<div class="card">'+esc(error.message)+'</div>';
  $('list').innerHTML=(data||[]).map(b=>'<div class="card"><div class="grid"><div><b>'+esc(b.name)+'</b><div>'+esc(b.vehicle)+'</div><div>'+esc(b.service)+'</div><div class="muted">'+esc(b.booking_date)+' | '+esc(b.booking_window)+' | Ref '+esc(b.short_ref)+'</div></div><div><div><b>Phone:</b> '+(b.phone?esc(b.phone):'<span class="missing">MISSING</span>')+'</div><div><b>Email:</b> '+(b.email?esc(b.email):'<span class="missing">MISSING</span>')+'</div><div><b>Address:</b> '+(b.service_address?esc(b.service_address):'<span class="missing">MISSING</span>')+'</div><div><b>Invoice:</b> '+(b.invoice_number?esc(b.invoice_number)+' | $'+Number(b.invoice_total||0).toFixed(2):'Not created')+'</div><div><b>$50 hold:</b> '+(b.booking_hold_paid_at?'PAID':'pending')+'</div></div></div><div class="actions">'+link('tel',b.phone,'Call')+link('sms',b.phone,'Text')+link('mail',b.email,'Email')+link('map',b.service_address,'Map')+'<button class="green" data-id="'+esc(b.booking_id)+'" data-act="confirm">Confirm</button><button data-id="'+esc(b.booking_id)+'" data-act="reschedule">Reschedule</button><button class="green" data-id="'+esc(b.booking_id)+'" data-act="sync_calendar">Sync Google Calendar</button><button class="danger" data-id="'+esc(b.booking_id)+'" data-act="cancel">Cancel</button><button class="red" data-id="'+esc(b.booking_id)+'" data-act="convert_to_job">Convert to Job</button></div></div>').join('')||'<div class="card muted">No bookings.</div>';
}
async function boot(){
  const {data:{session}}=await sb.auth.getSession();
  $('auth').classList.toggle('hidden',!!session);
  $('app').classList.toggle('hidden',!session);
  if(session)load();
}
$('list').addEventListener('click',e=>{const btn=e.target.closest('button[data-act]');if(btn)cmd(btn.dataset.id,btn.dataset.act);});
sb.auth.onAuthStateChange(()=>setTimeout(boot,0));
boot();
</script>
</body>
</html>`;

Deno.serve(async (req) => {
  try {
    const u = new URL(req.url);
    const api = u.searchParams.get("api");
    if (!api) {
      return new Response(html, { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" } });
    }
    if (api === "sync-calendar" && req.method === "POST") {
      const usr = await me(req);
      if (!usr) return Response.json({ ok: false, error: "Unauthorized" }, { status: 401 });
      const shopId = await hasShopAccess(usr.id);
      if (!shopId) return Response.json({ ok: false, error: "No shop access" }, { status: 403 });
      const body = await req.json().catch(() => ({}));
      const bookingId = String(body?.booking_id || "");
      const phase = String(body?.phase || "manual_sync");
      if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(bookingId)) {
        return Response.json({ ok: false, error: "Valid booking_id is required" }, { status: 400 });
      }
      const check = await db(`bookings?id=eq.${encodeURIComponent(bookingId)}&shop_id=eq.${shopId}&select=id&limit=1`);
      if (!check?.length) return Response.json({ ok: false, error: "Booking not found" }, { status: 404 });
      const r = await fetch(`${SB}/functions/v1/calendar-sync`, {
        method: "POST",
        headers: { "content-type": "application/json", Authorization: `Bearer ${SERVICE_KEY}`, apikey: SERVICE_KEY },
        body: JSON.stringify({ booking_id: bookingId, phase }),
      });
      const out = await r.json().catch(() => ({ ok: false, error: `HTTP ${r.status}` }));
      return Response.json(out, { status: r.ok ? 200 : 502 });
    }
    return Response.json({ error: "Not found" }, { status: 404 });
  } catch (e) {
    return Response.json({ ok: false, error: String((e as Error).message || e) }, { status: 500 });
  }
});
