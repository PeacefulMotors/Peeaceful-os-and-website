import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const SB = Deno.env.get("SUPABASE_URL")!;
const KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const PUB = "sb_publishable_rBiDWcgl42rwm87-zR7gLg_4Myuek_4";
const H = { apikey: KEY, Authorization: `Bearer ${KEY}`, "content-type": "application/json" };
const AVAIL = `${SB}/functions/v1/availability`;
const CAL_SYNC = `${SB}/functions/v1/calendar-sync`;

async function me(req: Request) {
  const a = req.headers.get("authorization");
  if (!a) return null;
  const r = await fetch(`${SB}/auth/v1/user`, { headers: { apikey: PUB, authorization: a } });
  return r.ok ? await r.json() : null;
}

async function db(p: string, o: RequestInit = {}) {
  const r = await fetch(`${SB}/rest/v1/${p}`, { ...o, headers: { ...H, ...(o.headers || {}) } });
  if (!r.ok) throw new Error(await r.text());
  const t = await r.text();
  return t ? JSON.parse(t) : null;
}

async function shop(uid: string) {
  let x = await db(`shops?owner_user=eq.${uid}&select=id,name&limit=1`);
  if (x?.length) return { ...x[0], role: "owner" };
  const s = await db(`staff?user_id=eq.${uid}&select=shop_id,role&limit=1`);
  if (s?.length) {
    x = await db(`shops?id=eq.${s[0].shop_id}&select=id,name&limit=1`);
    if (x?.length) return { ...x[0], role: s[0].role };
  }
  return null;
}

async function availableWindowsForDate(dateStr: string): Promise<string[]> {
  const r = await fetch(`${AVAIL}?start=${encodeURIComponent(dateStr)}&end=${encodeURIComponent(dateStr)}`);
  if (!r.ok) throw new Error("availability check failed");
  const j = await r.json();
  return (j.slots || []).filter((s: any) => s.available).map((s: any) => s.window);
}

async function syncCalendar(bookingId: string, phase: string): Promise<{ ok: boolean; action?: string; calendar_event_id?: string; error?: string }> {
  try {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 10000);
    const r = await fetch(CAL_SYNC, {
      method: "POST",
      headers: { "content-type": "application/json", Authorization: `Bearer ${KEY}`, apikey: KEY },
      body: JSON.stringify({ booking_id: bookingId, phase }),
      signal: ctrl.signal,
    });
    clearTimeout(t);
    const body = await r.json().catch(() => null);
    if (!r.ok || !body?.ok) {
      return { ok: false, error: body?.error || `Calendar sync HTTP ${r.status}` };
    }
    return { ok: true, action: body.action, calendar_event_id: body.calendar_event_id };
  } catch (e) {
    const msg = (e as Error).message || String(e);
    await db(`bookings?id=eq.${encodeURIComponent(bookingId)}`, {
      method: "PATCH",
      headers: { Prefer: "return=minimal" },
      body: JSON.stringify({ calendar_sync_status: "failed", calendar_sync_error: msg.slice(0, 500) }),
    }).catch(() => {});
    return { ok: false, error: msg };
  }
}

const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="theme-color" content="#6c030d">
<title>Peaceful Scheduler</title>
<style>
:root{--r:#6c030d;--rd:#4e0209;--g:#2f6b3a;--bg:#fbf8f5;--ink:#1d1a17;--line:#e4ddd3;--muted:#5f5750;--warn:#9a5b00;--err:#9e1e1e}
*{box-sizing:border-box}
body{margin:0;background:var(--bg);font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;color:var(--ink)}
h1,h2,h3,header{font-family:Georgia,"Times New Roman",serif}
header{background:var(--r);color:#fff;padding:16px 20px;font-size:22px;font-weight:700;display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px}
header span.sub{font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;font-size:13px;font-weight:500;opacity:.9}
.wrap{max-width:940px;margin:auto;padding:16px}
.card{background:#fff;border:1px solid var(--line);border-radius:14px;padding:18px;margin:12px 0}
.grid{display:grid;grid-template-columns:repeat(2,1fr);gap:12px}
input,select,textarea{width:100%;padding:11px 12px;border:1px solid #cfc6bc;border-radius:9px;font:inherit;background:#fff;color:var(--ink)}
label{display:block;font-weight:600;margin:8px 0 5px;font-size:14px}
button,a.btn{background:var(--r);color:#fff;border:0;border-radius:9px;padding:10px 15px;font-weight:600;font-size:14px;text-decoration:none;display:inline-flex;align-items:center;justify-content:center;min-height:42px;cursor:pointer}
button:hover,a.btn:hover{background:var(--rd)}
a.btn.cal,button.cal{background:var(--g)}
a.btn.ghost,button.ghost{background:#fff;color:var(--r);border:1px solid var(--r)}
.actions{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px}
.appt{padding:14px 0;border-bottom:1px solid var(--line)}
.appt:last-child{border-bottom:0}
.badge{display:inline-block;padding:3px 9px;border-radius:999px;font-size:12px;font-weight:700;margin-left:8px;vertical-align:middle}
.badge.ok{background:#e7f4ea;color:var(--g)}
.badge.warn{background:#fff3dd;color:var(--warn)}
.badge.err{background:#fdecec;color:var(--err)}
.muted{color:var(--muted);font-size:14px}
.hide{display:none}
@media(max-width:650px){.grid{grid-template-columns:1fr}}
</style>
</head>
<body>
<header>
  <div>Peaceful Scheduler</div>
  <span class="sub">Google Calendar Sync: peacefulmotors@gmail.com</span>
</header>
<div class="wrap">
  <div id="login" class="card">
    <h2>Staff Sign In</h2>
    <label for="email">Email</label>
    <input id="email" type="email" autocomplete="username" placeholder="Email">
    <label for="pass">Password</label>
    <input id="pass" type="password" autocomplete="current-password" placeholder="Password">
    <div class="actions">
      <button type="button" onclick="signIn()">Sign in</button>
      <button type="button" class="ghost" onclick="togglePassword(this)" aria-pressed="false">Show password</button>
    </div>
    <p><a href="https://owner.peacefulmotors.com/">Account access and password reset</a></p>
    <p class="muted">Use your existing staff account. Ask the shop owner for access if you have not been invited.</p>
    <p id="err" class="muted"></p>
  </div>
  <main id="app" class="hide">
    <div class="card">
      <h2 id="shop" style="margin-top:0">Schedule</h2>
      <p class="muted" style="margin-top:0">Appointments added here automatically sync to peacefulmotors@gmail.com Google Calendar (America/Chicago) without sending customer invites.</p>
      <div class="actions">
        <a class="btn cal" target="_blank" rel="noopener noreferrer" href="https://calendar.google.com/calendar/u/0/r">Open Google Calendar</a>
        <a class="btn" target="_blank" rel="noopener noreferrer" href="https://peacefulmotors.com/book">Repair Booking Page</a>
        <a class="btn ghost" target="_blank" rel="noopener noreferrer" href="https://inspect.peacefulmotors.com/book">Inspect Booking Page</a>
        <button type="button" class="ghost" onclick="start()">Refresh</button>
        <button type="button" class="ghost" onclick="signOut()">Sign out</button>
      </div>
    </div>
    <div class="card">
      <h2 style="margin-top:0">Add Appointment</h2>
      <div class="grid">
        <div><label for="name">Customer</label><input id="name"></div>
        <div><label for="phone">Phone</label><input id="phone"></div>
        <div><label for="custEmail">Email</label><input id="custEmail" type="email"></div>
        <div><label for="date">Date</label><input id="date" type="date"></div>
        <div><label for="window">Window / Time</label><select id="window" disabled><option value="">Choose a date first</option></select></div>
        <div><label for="vehicle">Vehicle</label><input id="vehicle"></div>
        <div><label for="service">Service</label><input id="service"></div>
        <div><label for="address">Address</label><input id="address"></div>
      </div>
      <label for="notes">Notes</label>
      <textarea id="notes" rows="3"></textarea>
      <p id="windowMsg" class="muted"></p>
      <p id="addStatus" class="muted"></p>
      <div class="actions">
        <button type="button" id="addBtn" onclick="add()">Add and Sync to Google Calendar</button>
      </div>
    </div>
    <div class="card">
      <h2 style="margin-top:0">Upcoming Appointments</h2>
      <div id="list"></div>
    </div>
  </main>
</div>
<script>
const SB='${SB}',PUB='${PUB}',AVAIL='${AVAIL}',FN=location.origin+location.pathname;
let token=localStorage.getItem('peaceful_token')||'',data;
const $=x=>document.getElementById(x);
async function api(q,o={}){
  o.headers={...(o.headers||{}),Authorization:'Bearer '+token,'content-type':'application/json'};
  let r=await fetch(FN+'?api='+q,o),j=await r.json();
  if(!r.ok)throw Error(j.error||'failed');
  return j;
}
function togglePassword(button){
  const show=$('pass').type==='password';
  $('pass').type=show?'text':'password';
  button.textContent=show?'Hide password':'Show password';
  button.setAttribute('aria-pressed',String(show));
}
function signOut(){
  localStorage.removeItem('peaceful_token');
  token='';
  $('app').classList.add('hide');
  $('login').classList.remove('hide');
}
async function signIn(){
  if(!$('email').value.trim()||!$('pass').value){$('err').textContent='Enter your email and password.';return;}
  try{
    let r=await fetch(SB+'/auth/v1/token?grant_type=password',{method:'POST',headers:{apikey:PUB,'content-type':'application/json'},body:JSON.stringify({email:$('email').value,password:$('pass').value})});
    let j=await r.json();
    if(!r.ok){$('err').textContent=j.error_description||j.msg||'Sign in failed';return;}
    token=j.access_token;
    localStorage.setItem('peaceful_token',token);
    start();
  }catch(e){$('err').textContent='Unable to sign in. Check your connection and try again.';}
}
async function syncRow(id,btn){
  btn.disabled=true;
  const orig=btn.textContent;
  btn.textContent='Syncing...';
  try{
    const res=await api('sync',{method:'POST',body:JSON.stringify({booking_id:id})});
    if(!res.ok)alert('Google Calendar sync failed: '+(res.error||'unknown error'));
    data=await api('list');
    render();
  }catch(e){
    alert(e.message);
    btn.disabled=false;
    btn.textContent=orig;
  }
}
function render(){
  const list=$('list');
  list.replaceChildren();
  const rows=data.bookings||[];
  if(!rows.length){list.textContent='No upcoming appointments.';return;}
  for(const x of rows){
    const row=document.createElement('div');
    row.className='appt';
    const title=document.createElement('b');
    title.textContent=String(x.booking_date||'')+' | '+String(x.booking_window||'');
    const badge=document.createElement('span');
    const st=String(x.calendar_sync_status||'pending').toLowerCase();
    if(st==='synced'&&x.calendar_event_id){badge.className='badge ok';badge.textContent='Google Calendar: Synced';}
    else if(st==='failed'){badge.className='badge err';badge.textContent='Google Calendar: Sync Failed';}
    else{badge.className='badge warn';badge.textContent='Google Calendar: Not Synced ('+st+')';}
    row.append(title,badge,document.createElement('br'));
    const summary=document.createElement('span');
    summary.textContent=[x.name,x.vehicle,x.service,x.service_address].filter(Boolean).join(' | ');
    row.append(summary);
    if(x.calendar_sync_error){
      const errP=document.createElement('div');
      errP.className='muted';
      errP.style.color='#9e1e1e';
      errP.textContent='Sync note: '+x.calendar_sync_error;
      row.append(errP);
    }
    const act=document.createElement('div');
    act.className='actions';
    const syncBtn=document.createElement('button');
    syncBtn.type='button';
    syncBtn.className=(st==='synced'&&x.calendar_event_id)?'ghost':'cal';
    syncBtn.textContent=(st==='synced'&&x.calendar_event_id)?'Re-sync Google Calendar':'Sync to Google Calendar';
    syncBtn.onclick=()=>syncRow(x.id,syncBtn);
    act.append(syncBtn);
    const openCal=document.createElement('a');
    openCal.className='btn ghost';
    openCal.target='_blank';
    openCal.rel='noopener noreferrer';
    openCal.href='https://calendar.google.com/calendar/u/0/r/day/'+(String(x.booking_date||'').replaceAll('-','/'));
    openCal.textContent='View Day in Google Calendar';
    act.append(openCal);
    row.append(act);
    list.append(row);
  }
}
async function start(){
  try{
    data=await api('list');
    $('login').classList.add('hide');
    $('app').classList.remove('hide');
    $('shop').textContent=data.shop.name+' Schedule';
    render();
  }catch(e){$('err').textContent=e.message;}
}
async function loadWindowsForDate(){
  const d=$('date').value;
  const sel=$('window'),msg=$('windowMsg');
  sel.innerHTML='<option value="">Loading...</option>';
  sel.disabled=true;
  msg.textContent='';
  if(!d)return;
  try{
    const r=await fetch(AVAIL+'?start='+d+'&end='+d);
    const j=await r.json();
    const opts=(j.slots||[]).filter(s=>s.available).map(s=>s.window);
    if(!opts.length){
      sel.innerHTML='<option value="">No times available this date</option>';
      msg.textContent='No open windows on that date. Try another day, or check the shop calendar.';
      return;
    }
    sel.innerHTML='<option value="">Choose a time</option>'+opts.map(w=>'<option value="'+w+'">'+w+'</option>').join('');
    sel.disabled=false;
  }catch(e){
    sel.innerHTML='<option value="">Could not load times</option>';
    msg.textContent='Could not check availability. Try again.';
  }
}
$('date').addEventListener('change',loadWindowsForDate);
async function add(){
  if(!$('window').value){alert('Choose a date and an available time window.');return;}
  const btn=$('addBtn'),st=$('addStatus');
  btn.disabled=true;
  st.textContent='Saving appointment and syncing to Google Calendar...';
  try{
    const res=await api('add',{method:'POST',body:JSON.stringify({name:$('name').value,phone:$('phone').value,email:$('custEmail').value,booking_date:$('date').value,booking_window:$('window').value,vehicle:$('vehicle').value,service:$('service').value,service_address:$('address').value,notes:$('notes').value})});
    data=await api('list');
    render();
    $('name').value='';$('phone').value='';$('custEmail').value='';$('vehicle').value='';$('service').value='';$('address').value='';$('notes').value='';$('date').value='';
    loadWindowsForDate();
    st.textContent=res.calendar_sync?.ok?'Appointment saved and synced to Google Calendar (peacefulmotors@gmail.com).':'Appointment saved, but Google Calendar sync needs retry: '+(res.calendar_sync?.error||'unknown error');
  }catch(e){
    st.textContent='Error: '+e.message;
    alert(e.message);
  }finally{btn.disabled=false;}
}
if(token)start();
</script>
</body>
</html>`;

Deno.serve(async (req) => {
  try {
    const u = new URL(req.url);
    const a = u.searchParams.get("api");
    if (!a) return new Response(html, { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" } });
    const usr = await me(req);
    if (!usr) return Response.json({ error: "Unauthorized" }, { status: 401 });
    const s = await shop(usr.id);
    if (!s) return Response.json({ error: "No shop access" }, { status: 403 });
    if (!["owner", "admin", "service_writer"].includes(String(s.role || "").toLowerCase())) {
      return Response.json({ error: "Office schedule access required" }, { status: 403 });
    }
    if (a === "list") {
      const today = new Date().toISOString().slice(0, 10);
      const bookings = await db(`bookings?shop_id=eq.${s.id}&booking_date=gte.${today}&select=id,name,phone,email,booking_date,booking_window,vehicle,service,service_address,notes,status,calendar_event_id,calendar_sync_status,calendar_sync_error&order=booking_date.asc&limit=100`);
      return Response.json({ shop: s, bookings });
    }
    if (a === "add" && req.method === "POST") {
      const b = await req.json();
      if (!b.name || !b.booking_date || !b.booking_window) {
        return Response.json({ error: "Customer, date and time/window are required" }, { status: 400 });
      }
      let avail: string[];
      try {
        avail = await availableWindowsForDate(String(b.booking_date));
      } catch {
        return Response.json({ error: "Could not verify availability right now. Please try again." }, { status: 503 });
      }
      if (!avail.includes(String(b.booking_window))) {
        return Response.json({ error: "booking_window must be one of the currently available time windows for that date" }, { status: 400 });
      }
      const rows = await db("bookings", {
        method: "POST",
        headers: { Prefer: "return=representation" },
        body: JSON.stringify({
          name: String(b.name).trim().slice(0, 120),
          phone: String(b.phone || "").trim().slice(0, 30),
          email: String(b.email || "").trim().slice(0, 254),
          booking_date: b.booking_date,
          booking_window: String(b.booking_window).trim().slice(0, 80),
          vehicle: String(b.vehicle || "").trim().slice(0, 150),
          service: String(b.service || "").trim().slice(0, 150),
          service_address: String(b.service_address || "").trim().slice(0, 300),
          notes: String(b.notes || "").slice(0, 2000),
          shop_id: s.id,
          status: "booked",
          slack_notified: false,
          paid_claimed: false,
          calendar_sync_status: "pending",
        }),
      });
      const created = Array.isArray(rows) ? rows[0] : rows;
      const calendar_sync = created?.id ? await syncCalendar(created.id, "booking_created") : { ok: false, error: "missing booking id" };
      return Response.json({ ok: true, booking: created, calendar_sync });
    }
    if (a === "sync" && req.method === "POST") {
      const b = await req.json().catch(() => ({}));
      const bookingId = String(b?.booking_id || "");
      if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(bookingId)) {
        return Response.json({ error: "Valid booking_id is required" }, { status: 400 });
      }
      const check = await db(`bookings?id=eq.${encodeURIComponent(bookingId)}&shop_id=eq.${s.id}&select=id&limit=1`);
      if (!check?.length) return Response.json({ error: "Booking not found" }, { status: 404 });
      const res = await syncCalendar(bookingId, "manual_sync");
      return Response.json(res);
    }
    return Response.json({ error: "Not found" }, { status: 404 });
  } catch (e) {
    return Response.json({ error: String((e as Error).message || e) }, { status: 500 });
  }
});
