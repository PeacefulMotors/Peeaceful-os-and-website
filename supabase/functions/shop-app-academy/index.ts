import "jsr:@supabase/functions-js/edge-runtime.d.ts";
const SB = "https://xsqjskbcmsjzkumbsrti.supabase.co";
const PUB = "sb_publishable_rBiDWcgl42rwm87-zR7gLg_4Myuek_4";

const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>Peaceful Motors Academy</title>
<script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2"></script>
<style>
:root{
  --bg:#FBF8F5;
  --card:#FFFFFF;
  --soft:#F3ECE6;
  --line:#E6DDD5;
  --ink:#1E1A18;
  --muted:#5C534E;
  --maroon:#3730a3;
  --maroon-dark:#312e81;
  --maroon-accent:#4338ca;
  --pass:#2E6B3E;
}
*{box-sizing:border-box}
body{margin:0;background:var(--bg);color:var(--ink);font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif;line-height:1.5}
h1,h2,h3,.brand{font-family:Georgia,'Times New Roman',serif}
.wrap{max-width:1180px;margin:auto;padding:16px}
.top{display:flex;justify-content:space-between;gap:12px;align-items:center;background:var(--maroon);color:#FFFFFF;padding:18px 22px;border-radius:14px;margin-bottom:14px;flex-wrap:wrap}
.top .muted{color:#F3ECE6}
.brand{font-weight:900;color:#FFFFFF;letter-spacing:.4px;font-size:20px}
.card{background:var(--card);border:1px solid var(--line);border-radius:14px;padding:16px;margin:12px 0;box-shadow:0 1px 3px rgba(30,26,24,.05)}
.muted{color:var(--muted)}
a{color:var(--maroon)}
input,select{width:100%;padding:11px 12px;border-radius:10px;border:1px solid var(--line);background:#FFFFFF;color:var(--ink);font-size:16px;margin:4px 0}
input:focus,select:focus{outline:2px solid var(--maroon);outline-offset:1px}
.btn,button{border:1px solid var(--line);border-radius:10px;padding:10px 14px;background:var(--soft);color:var(--ink);font-weight:700;cursor:pointer;text-decoration:none;display:inline-block;font-size:14px;transition:background .15s,border-color .15s}
.btn:hover,button:hover{background:#EAE0D7}
.primary{background:var(--maroon);border-color:var(--maroon);color:#FFFFFF}
.primary:hover{background:var(--maroon-dark);border-color:var(--maroon-dark)}
.accent{background:var(--maroon-accent);border-color:var(--maroon-accent);color:#FFFFFF}
.accent:hover{background:var(--maroon-dark);border-color:var(--maroon-dark)}
.passBtn{background:var(--pass);border-color:var(--pass);color:#FFFFFF}
.passBtn:hover{background:#245631}
.hidden{display:none !important}
.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:12px}
.module{border:1px solid var(--line);border-radius:14px;padding:15px;background:var(--card);display:flex;flex-direction:column;gap:8px;box-shadow:0 1px 2px rgba(30,26,24,.04)}
.module h3{margin:2px 0;color:var(--maroon);font-size:18px}
.module p{margin:0;font-size:14px}
.actions{display:flex;gap:8px;flex-wrap:wrap;margin-top:auto;padding-top:8px}
.pill{display:inline-block;padding:4px 10px;border-radius:999px;background:rgba(255,255,255,.18);color:#FFFFFF;font-size:11px;font-weight:700;letter-spacing:.3px}
.card .pill,.module .pill{background:var(--soft);color:var(--maroon);border:1px solid var(--line)}
.stats{display:grid;grid-template-columns:repeat(5,1fr);gap:10px}
.stat b{font-size:26px;display:block;color:var(--maroon);font-family:Georgia,'Times New Roman',serif}
.q{border:1px solid var(--line);border-radius:12px;padding:14px;margin:10px 0;background:var(--card)}
.q label{display:flex;gap:10px;align-items:flex-start;margin:8px 0;padding:8px 10px;border-radius:8px;border:1px solid var(--line);background:var(--bg);cursor:pointer}
.q label:hover{background:var(--soft);border-color:var(--maroon)}
.q input[type=radio]{width:auto;margin:3px 0 0 0;accent-color:var(--maroon)}
.score{font-size:30px;font-weight:900;color:var(--maroon);font-family:Georgia,'Times New Roman',serif}
.grade{display:grid;grid-template-columns:1.5fr .7fr .7fr .7fr .7fr;gap:7px;padding:9px 8px;border-bottom:1px solid var(--line);font-size:13px}
.tabs{display:flex;gap:8px;flex-wrap:wrap;align-items:center}
.notice{border-left:4px solid var(--maroon);background:var(--soft)}
.row{display:grid;grid-template-columns:1fr 240px;gap:10px}
.progWrap{background:var(--soft);border:1px solid var(--line);border-radius:999px;height:10px;overflow:hidden;margin:10px 0}
.progBar{height:100%;background:var(--maroon);width:0%;transition:width .2s}
.stickyBar{position:sticky;top:0;z-index:10;background:var(--card);border:1px solid var(--line);border-radius:12px;padding:12px 14px;margin-bottom:12px;box-shadow:0 2px 8px rgba(30,26,24,.08)}
@media(max-width:760px){.stats{grid-template-columns:1fr 1fr}.row{grid-template-columns:1fr}.grade{grid-template-columns:1fr 1fr}}
</style>
</head>
<body>
<main class="wrap">
  <div class="top">
    <div>
      <div class="brand">PEACEFUL MOTORS ACADEMY</div>
      <div class="muted">Original ASE-style exam prep, training videos, and gradebook</div>
    </div>
    <span class="pill">PEACEFUL OS</span>
  </div>

  <section id="auth" class="card">
    <h2>Training login</h2>
    <input id="email" type="email" placeholder="Email">
    <input id="password" type="password" autocomplete="current-password" aria-label="Password" placeholder="Password">
    <div class="tabs" style="margin-top:8px">
      <button type="button" id="showPassword" aria-pressed="false">Show password</button>
      <button type="button" class="primary" onclick="signin()">Sign in</button>
    </div>
    <p id="msg" class="muted"></p>
    <p><a href="https://owner.peacefulmotors.com/">Account access and password reset</a></p>
  </section>

  <section id="hiring" class="card" style="border-left:5px solid var(--maroon)">
    <h2 style="margin-top:0;color:var(--maroon)">We&rsquo;re hiring</h2>
    <p class="muted">Peaceful Motors is growing across Greater St. Louis. Start your career with paid training through Peaceful Academy. ASE-certified or experienced in any trade welcome.</p>
    <a class="btn primary" href="https://inspect.peacefulmotors.com/#careers">Apply now</a>
  </section>

  <section id="app" class="hidden">
    <div class="card notice">
      <b>Training standard</b>
      <p class="muted" style="margin:4px 0 0">Peaceful Motors training is original internal preparation. Core ASE A1 to A8 exams now carry 60 questions each with 50-question full exam mode, 20-question quick drill, and 60-question full bank mode. Official ASE codes are used only as course references. Scores are server-calculated and saved.</p>
    </div>

    <div class="stats">
      <div class="card stat"><span class="muted">Active questions</span><b id="totalq">-</b></div>
      <div class="card stat"><span class="muted">Hard questions</span><b id="hardq">-</b></div>
      <div class="card stat"><span class="muted">Courses</span><b id="courses">-</b></div>
      <div class="card stat"><span class="muted">Video lessons</span><b id="videos">-</b></div>
      <div class="card stat"><span class="muted">Passed</span><b id="passed">-</b></div>
    </div>

    <div class="card">
      <div class="tabs">
        <button class="primary" onclick="show('modules')">Courses &amp; ASE Exams</button>
        <a class="btn accent" href="/video-studio">Video Studio</a>
        <button onclick="show('history')">My Grades</button>
        <button onclick="show('gradebook')">Owner Gradebook</button>
        <button onclick="logout()">Sign out</button>
      </div>
    </div>

    <section id="modules">
      <div class="card">
        <div class="row">
          <input id="search" placeholder="Search A1 engine, A5 brakes, A6 electrical, A8 performance, diesel, RV..." oninput="renderModules()">
          <select id="track" onchange="renderModules()"><option value="">All tracks</option></select>
        </div>
      </div>
      <div id="moduleGrid" class="grid"></div>
    </section>

    <section id="history" class="hidden">
      <div class="card">
        <h2>My Training History</h2>
        <div id="hist"></div>
      </div>
    </section>

    <section id="gradebook" class="hidden">
      <div class="card">
        <h2>Owner / Trainer Gradebook</h2>
        <div id="grades"></div>
      </div>
    </section>

    <section id="test" class="hidden">
      <div class="stickyBar">
        <div class="tabs" style="justify-content:space-between">
          <div>
            <button onclick="show('modules')">&larr; Back to Courses</button>
            <strong id="testTitle" style="margin-left:10px;color:var(--maroon);font-family:Georgia,'Times New Roman',serif;font-size:18px"></strong>
          </div>
          <span id="progText" class="pill">Answered 0 / 0</span>
        </div>
        <div class="progWrap"><div id="progBar" class="progBar"></div></div>
        <div id="testMeta" class="muted" style="font-size:13px"></div>
      </div>
      <div id="qs"></div>
      <div class="card">
        <button class="passBtn" onclick="submitTest()">Submit graded assessment</button>
      </div>
      <div id="result"></div>
    </section>
  </section>
</main>
<script>
const sb = supabase.createClient('https://xsqjskbcmsjzkumbsrti.supabase.co', 'sb_publishable_rBiDWcgl42rwm87-zR7gLg_4Myuek_4');
const $ = x => document.getElementById(x);
let courses = [], qcounts = {}, vcounts = {}, attempt = null, questions = [];

function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
}

async function signin() {
  const { error } = await sb.auth.signInWithPassword({ email: $('email').value.trim(), password: $('password').value });
  $('msg').textContent = error ? error.message : '';
  if (!error) boot();
}

async function logout() {
  await sb.auth.signOut();
  location.reload();
}

function show(id) {
  ['modules', 'history', 'gradebook', 'test'].forEach(x => $(x).classList.add('hidden'));
  $(id).classList.remove('hidden');
  if (id === 'history') loadHistory();
  if (id === 'gradebook') loadGradebook();
}

async function questionCounts() {
  const session = (await sb.auth.getSession()).data.session;
  const r = await fetch(location.pathname + '?api=counts', {
    headers: { Authorization: 'Bearer ' + (session?.access_token || '') }
  });
  if (!r.ok) throw Error('Training counts unavailable. Please sign in again.');
  return { data: await r.json() };
}

async function load() {
  const [{ data: c }, { data: q }, { data: v }, { data: p }] = await Promise.all([
    sb.from('training_video_courses').select('*').eq('active', true).order('sequence_no'),
    questionCounts(),
    sb.from('training_video_lessons').select('course_key,procedure_id,status'),
    sb.from('training_module_progress').select('*')
  ]);
  courses = c || [];
  qcounts = {};
  let hard = 0;
  (q || []).forEach(x => {
    qcounts[x.module_key] = Number(x.count) || 0;
    hard += Number(x.hard_count) || 0;
  });
  vcounts = {};
  (v || []).filter(x => x.course_key).forEach(x => {
    vcounts[x.course_key] = (vcounts[x.course_key] || 0) + 1;
  });
  $('totalq').textContent = Object.values(qcounts).reduce((a, b) => a + b, 0);
  $('hardq').textContent = hard;
  $('courses').textContent = courses.length;
  $('videos').textContent = (v || []).length;
  $('passed').textContent = (p || []).filter(x => x.passed).length;
  const tracks = [...new Set(courses.map(x => x.track))].sort();
  $('track').innerHTML = '<option value="">All tracks</option>' + tracks.map(x => '<option>' + esc(x) + '</option>').join('');
  renderModules();
}

function renderModules() {
  const f = $('search').value.toLowerCase();
  const tr = $('track').value;
  const grid = $('moduleGrid');
  grid.replaceChildren();
  const visible = courses.filter(c =>
    (!tr || c.track === tr) &&
    (!f || (c.course_key + ' ' + c.title + ' ' + c.track + ' ' + JSON.stringify(c.focus_points)).toLowerCase().includes(f))
  );
  for (const c of visible) {
    const qn = qcounts[c.course_key] || 0;
    const vn = vcounts[c.course_key] || 0;
    const row = document.createElement('div');
    row.className = 'module';

    const pill = document.createElement('span');
    pill.className = 'pill';
    pill.textContent = c.track || 'Training';
    row.append(pill);

    const h3 = document.createElement('h3');
    h3.textContent = c.course_key + ' - ' + c.title;
    row.append(h3);

    if (c.official_alignment) {
      const p1 = document.createElement('p');
      p1.className = 'muted';
      p1.textContent = c.official_alignment;
      row.append(p1);
    }

    const meta = document.createElement('b');
    meta.textContent = qn + ' questions | ' + vn + ' video lessons';
    row.append(meta);

    if (Array.isArray(c.focus_points) && c.focus_points.length) {
      const p2 = document.createElement('p');
      p2.className = 'muted';
      p2.textContent = c.focus_points.join(' | ');
      row.append(p2);
    }

    const actions = document.createElement('div');
    actions.className = 'actions';

    const a = document.createElement('a');
    a.className = 'btn accent';
    a.href = '/video-studio?course=' + encodeURIComponent(c.course_key);
    a.textContent = 'Watch Videos (' + vn + ')';
    actions.append(a);

    if (qn >= 50) {
      const fullBtn = document.createElement('button');
      fullBtn.className = 'primary';
      fullBtn.textContent = 'Full ASE Exam (50 Q)';
      fullBtn.addEventListener('click', () => start(c.course_key, c.title, 50));
      actions.append(fullBtn);

      const drillBtn = document.createElement('button');
      drillBtn.textContent = 'Quick Drill (20 Q)';
      drillBtn.addEventListener('click', () => start(c.course_key, c.title, 20));
      actions.append(drillBtn);

      if (qn > 50) {
        const allBtn = document.createElement('button');
        allBtn.textContent = 'Full Bank (' + qn + ' Q)';
        allBtn.addEventListener('click', () => start(c.course_key, c.title, Math.min(100, qn)));
        actions.append(allBtn);
      }
    } else if (qn > 0) {
      const btn = document.createElement('button');
      btn.className = 'primary';
      btn.textContent = 'Start Assessment (' + qn + ' Q)';
      btn.addEventListener('click', () => start(c.course_key, c.title, qn));
      actions.append(btn);
    }

    row.append(actions);
    grid.append(row);
  }
  if (!visible.length) grid.textContent = 'No matching courses.';
}

function updateProgress() {
  let answered = 0;
  for (let i = 0; i < questions.length; i++) {
    if (document.querySelector('input[name="q' + i + '"]:checked')) answered++;
  }
  $('progText').textContent = 'Answered ' + answered + ' / ' + questions.length;
  const pct = questions.length ? Math.round((answered / questions.length) * 100) : 0;
  $('progBar').style.width = pct + '%';
}

async function start(k, title, reqCount) {
  const n = Math.min(100, reqCount || qcounts[k] || 20);
  const { data, error } = await sb.rpc('start_training_attempt', { p_module_key: k, p_question_count: n });
  if (error) return alert(error.message);
  attempt = data.attempt_id;
  questions = data.questions || [];
  $('testTitle').textContent = k + ' - ' + title;
  $('testMeta').textContent = questions.length + ' randomized ASE-style questions | 80% passing score | server-scored and saved to Gradebook';
  $('qs').innerHTML = questions.map((q, i) =>
    '<div class="q"><b>' + (i + 1) + '. ' + esc(q.question) + '</b>' +
    '<div class="muted" style="font-size:12px;margin:4px 0">' + esc(q.objective || '') + (q.difficulty ? ' | ' + esc(q.difficulty) : '') + '</div>' +
    (q.choices || []).map(c =>
      '<label><input type="radio" name="q' + i + '" value="' + encodeURIComponent(c) + '" onchange="updateProgress()"> <span>' + esc(c) + '</span></label>'
    ).join('') + '</div>'
  ).join('');
  $('result').innerHTML = '';
  updateProgress();
  show('test');
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

async function submitTest() {
  const answers = {};
  for (let i = 0; i < questions.length; i++) {
    const p = document.querySelector('input[name="q' + i + '"]:checked');
    if (!p) {
      alert('Please answer question #' + (i + 1) + ' before submitting.');
      const el = document.querySelector('input[name="q' + i + '"]');
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }
    answers[questions[i].id] = decodeURIComponent(p.value);
  }
  const { data, error } = await sb.rpc('submit_training_attempt', { p_attempt_id: attempt, p_answers: answers });
  if (error) return alert(error.message);
  $('result').innerHTML = '<div class="card"><div class="score">' + Number(data.score_percent).toFixed(1) + '%</div>' +
    '<b>' + (data.passed ? 'PASS' : 'Review and retake') + '</b>' +
    '<p class="muted">' + data.correct + ' of ' + data.total + ' correct. Saved to Gradebook.</p>' +
    '<button class="primary" onclick="review()">Review answers &amp; explanations</button></div>';
  $('result').scrollIntoView({ behavior: 'smooth' });
  load();
}

async function review() {
  const { data, error } = await sb.rpc('training_attempt_review', { p_attempt_id: attempt });
  if (error) return alert(error.message);
  $('result').innerHTML += '<div class="card"><h3>Answer Review</h3>' +
    (data || []).map((x, idx) =>
      '<div class="q"><b>' + (idx + 1) + '. ' + esc(x.question) + '</b>' +
      '<p>Your answer: ' + esc(x.selected_answer || 'No answer') + '</p>' +
      '<p><b>Correct:</b> ' + esc(x.correct_answer) + '</p>' +
      '<p class="muted">' + esc(x.explanation || '') + '</p></div>'
    ).join('') + '</div>';
}

async function loadHistory() {
  const { data } = await sb.from('training_module_progress').select('*').order('last_attempt_at', { ascending: false });
  $('hist').innerHTML = (data || []).map(x =>
    '<div class="grade"><b>' + esc(x.module_key) + '</b>' +
    '<span>Best ' + Number(x.best_score_percent || 0).toFixed(1) + '%</span>' +
    '<span>' + Number(x.attempts || 0) + ' attempts</span>' +
    '<span>' + (x.passed ? 'Passed' : 'Not passed') + '</span>' +
    '<span>' + esc(x.last_attempt_at ? new Date(x.last_attempt_at).toLocaleDateString() : '') + '</span></div>'
  ).join('') || '<p class="muted">No completed attempts yet.</p>';
}

async function loadGradebook() {
  const { data, error } = await sb.rpc('owner_training_gradebook');
  if (error) {
    $('grades').innerHTML = '<p class="muted">Owner/trainer access required: ' + esc(error.message) + '</p>';
    return;
  }
  $('grades').innerHTML = (data || []).map(x =>
    '<div class="grade"><b>' + esc(x.name || 'Staff') + '<br><small class="muted">' + esc(x.role || '') + '</small></b>' +
    '<span>' + esc(x.module_key || 'No attempts') + '</span>' +
    '<span>' + Number(x.best_score_percent || 0).toFixed(1) + '%</span>' +
    '<span>' + Number(x.attempts || 0) + ' attempts</span>' +
    '<span>' + (x.passed ? 'Passed' : '-') + '</span></div>'
  ).join('') || '<p class="muted">No staff training records yet.</p>';
}

async function boot() {
  const { data: { session } } = await sb.auth.getSession();
  if (!session) {
    $('auth').classList.remove('hidden');
    $('app').classList.add('hidden');
    return;
  }
  $('auth').classList.add('hidden');
  $('app').classList.remove('hidden');
  try { await load(); } catch (e) { $('moduleGrid').textContent = e.message; }
}

$('showPassword').addEventListener('click', () => {
  const isPwd = $('password').type === 'password';
  $('password').type = isPwd ? 'text' : 'password';
  $('showPassword').textContent = isPwd ? 'Hide password' : 'Show password';
  $('showPassword').setAttribute('aria-pressed', String(isPwd));
});
sb.auth.onAuthStateChange(() => setTimeout(boot, 0));
boot();
</script>
</body>
</html>`;

const headers = {
  'content-type': 'text/html; charset=utf-8',
  'cache-control': 'no-store',
  'x-content-type-options': 'nosniff'
};

Deno.serve(async (req: Request) => {
  const u = new URL(req.url);
  if (u.searchParams.has('api')) {
    if (req.method !== 'GET') return Response.json({ error: 'Method not allowed' }, { status: 405 });
    if (u.searchParams.get('api') !== 'counts') return Response.json({ error: 'Not found' }, { status: 404 });
    const authorization = req.headers.get('authorization') || '';
    if (!authorization.startsWith('Bearer ')) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    const user = await fetch(SB + '/auth/v1/user', { headers: { apikey: PUB, authorization } });
    if (!user.ok) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    const service = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    if (!service) return Response.json({ error: 'Training counts unavailable' }, { status: 503 });
    const counts: Record<string, { module_key: string; count: number; hard_count: number }> = {};
    for (let offset = 0; ; offset += 1000) {
      const r = await fetch(
        SB + '/rest/v1/training_question_bank?active=eq.true&select=module_key,difficulty&order=id&limit=1000&offset=' + offset,
        { headers: { apikey: service, authorization: 'Bearer ' + service } }
      );
      if (!r.ok) return Response.json({ error: 'Training counts unavailable' }, { status: 503 });
      const rows = await r.json();
      for (const row of rows) {
        const key = String(row.module_key);
        const item = counts[key] || (counts[key] = { module_key: key, count: 0, hard_count: 0 });
        item.count++;
        if (String(row.difficulty).toLowerCase() === 'hard') item.hard_count++;
      }
      if (rows.length < 1000) break;
    }
    return Response.json(Object.values(counts), { headers: { 'cache-control': 'no-store' } });
  }
  if (!['GET', 'HEAD'].includes(req.method)) return Response.json({ error: 'Method not allowed' }, { status: 405 });
  return new Response(req.method === 'HEAD' ? null : html, { headers });
});
