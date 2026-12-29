import "jsr:@supabase/functions-js/edge-runtime.d.ts";
const URL = 'https://xsqjskbcmsjzkumbsrti.supabase.co';
const KEY = 'sb_publishable_rBiDWcgl42rwm87-zR7gLg_4Myuek_4';
const ACADEMY = '/';

const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>Peaceful Video Studio</title>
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
.btn,button{border:1px solid var(--line);border-radius:10px;padding:10px 14px;background:var(--soft);color:var(--ink);font-weight:700;cursor:pointer;text-decoration:none;display:inline-block;font-size:14px}
.btn:hover,button:hover{background:#EAE0D7}
.primary{background:var(--maroon);border-color:var(--maroon);color:#FFFFFF}
.primary:hover{background:var(--maroon-dark);border-color:var(--maroon-dark)}
.accent{background:var(--maroon-accent);border-color:var(--maroon-accent);color:#FFFFFF}
.passBtn{background:var(--pass);border-color:var(--pass);color:#FFFFFF}
.passBtn:hover{background:#245631}
.hidden{display:none !important}
.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(290px,1fr));gap:12px}
.stats{display:grid;grid-template-columns:repeat(4,1fr);gap:10px}
.stat b{font-size:26px;display:block;color:var(--maroon);font-family:Georgia,'Times New Roman',serif}
.pill{display:inline-block;padding:4px 10px;border-radius:999px;background:rgba(255,255,255,.18);color:#FFFFFF;font-size:11px;font-weight:700}
.card .pill,.lesson .pill,.screen .pill{background:var(--soft);color:var(--maroon);border:1px solid var(--line)}
.lesson{border:1px solid var(--line);border-radius:14px;padding:15px;background:var(--card);display:flex;flex-direction:column;gap:8px}
.lesson h3{margin:2px 0;color:var(--maroon);font-size:17px}
.lesson p{margin:0;font-size:14px}
.actions{display:flex;gap:8px;flex-wrap:wrap;margin-top:auto;padding-top:6px}
.row{display:grid;grid-template-columns:1fr 240px;gap:10px}
.notice{border-left:4px solid var(--maroon);background:var(--soft)}
.player{position:fixed;inset:0;background:rgba(30,26,24,.78);z-index:30;display:flex;align-items:center;justify-content:center;padding:14px;overflow:auto}
.screen{width:min(960px,100%);max-height:94vh;overflow:auto;background:var(--card);border:1px solid var(--line);border-radius:18px;padding:22px;box-shadow:0 12px 36px rgba(30,26,24,.28)}
.stage{background:#1E1A18;color:#FFFFFF;border-radius:14px;padding:24px;margin:12px 0;min-height:290px;display:flex;flex-direction:column;justify-content:space-between;border:2px solid var(--maroon);position:relative}
.stageTop{display:flex;justify-content:space-between;gap:10px;align-items:center;flex-wrap:wrap}
.stageBadge{background:var(--maroon);color:#FFFFFF;padding:4px 10px;border-radius:999px;font-size:12px;font-weight:700}
.stageVisual{font-family:Georgia,'Times New Roman',serif;font-size:clamp(22px,3.2vw,32px);color:#FBF8F5;margin:14px 0 8px}
.stageCaption{font-size:clamp(15px,2vw,19px);line-height:1.55;color:#F3ECE6;background:rgba(55,48,163,.35);border-left:4px solid #4338ca;padding:12px 14px;border-radius:8px}
.stageBarWrap{background:rgba(255,255,255,.2);height:8px;border-radius:999px;overflow:hidden;margin-top:16px}
.stageBar{height:100%;background:#FFFFFF;width:0%;transition:width .25s linear}
.videoBox{width:100%;border-radius:12px;background:#1E1A18;max-height:460px;margin:10px 0}
.controls{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin:12px 0}
.sceneList{display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:8px;margin:12px 0}
.scene{padding:10px;border:1px solid var(--line);border-radius:10px;background:var(--bg);cursor:pointer;font-size:13px}
.scene:hover{border-color:var(--maroon)}
.activeScene{border:2px solid var(--maroon);background:var(--soft)}
.q{padding:13px;border:1px solid var(--line);border-radius:12px;margin:10px 0;background:var(--bg)}
.q label{display:flex;gap:8px;align-items:flex-start;padding:7px;cursor:pointer}
.q input[type=radio]{width:auto;margin:3px 0 0 0;accent-color:var(--maroon)}
.score{font-size:32px;font-weight:900;color:var(--maroon);font-family:Georgia,'Times New Roman',serif}
.courseBanner{display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;background:var(--soft);border:1px solid var(--maroon);border-radius:12px;padding:10px 14px;margin-bottom:10px}
@media(max-width:680px){.stats,.row{grid-template-columns:1fr 1fr}}
@media(max-width:460px){.stats,.row{grid-template-columns:1fr}}
</style>
</head>
<body>
<main class="wrap">
  <div class="top">
    <div>
      <div class="brand">PEACEFUL VIDEO STUDIO</div>
      <div class="muted">Watch, listen, and pass the knowledge check</div>
    </div>
    <span class="pill">PEACEFUL ACADEMY</span>
  </div>

  <section id="auth" class="card">
    <h2>Training login</h2>
    <input id="email" type="email" placeholder="Email">
    <input id="password" type="password" autocomplete="current-password" placeholder="Password">
    <div class="controls">
      <button type="button" id="showPassword" aria-pressed="false">Show password</button>
      <button type="button" class="primary" onclick="signin()">Sign in</button>
    </div>
    <p id="msg" class="muted"></p>
  </section>

  <section id="app" class="hidden">
    <div class="card notice">
      <b>Interactive Video &amp; Narrated Lesson Engine</b>
      <p class="muted" style="margin:4px 0 0">Plays published MP4/WebM course videos directly when uploaded, and runs the timed narrated storyboard player with full script captions and voice narration for all 558 training lessons. Every lesson ends with a server-scored 5-question check (80% to pass).</p>
    </div>

    <div class="stats">
      <div class="card stat"><span class="muted">Courses</span><b id="courses">-</b></div>
      <div class="card stat"><span class="muted">Lessons</span><b id="lessons">-</b></div>
      <div class="card stat"><span class="muted">Procedure lessons</span><b id="procs">-</b></div>
      <div class="card stat"><span class="muted">My video tests</span><b id="tests">-</b></div>
    </div>

    <div class="card">
      <div id="courseBanner" class="courseBanner hidden">
        <span id="courseBannerText"></span>
        <button type="button" onclick="clearCourseFilter()">Show all courses</button>
      </div>
      <div class="row">
        <input id="search" placeholder="Search A1 engine, A6 electrical, brakes, ignition switch, diesel, RV..." oninput="render()">
        <select id="track" onchange="render()"><option value="">All tracks</option></select>
      </div>
      <div class="controls" style="margin-bottom:0">
        <a class="btn primary" href="${ACADEMY}">&larr; Back to Academy &amp; ASE Exams</a>
        <button type="button" onclick="logout()">Sign out</button>
      </div>
    </div>

    <div id="grid" class="grid"></div>
  </section>
</main>

<div id="player" class="player hidden">
  <div class="screen">
    <div id="watchView">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap">
        <span id="pTag" class="pill"></span>
        <button type="button" onclick="closePlayer()">Close Player</button>
      </div>
      <h2 id="pTitle" style="margin:8px 0 4px;color:var(--maroon)"></h2>

      <video id="videoEl" class="videoBox hidden" controls playsinline preload="metadata"></video>

      <div id="stageBox" class="stage">
        <div>
          <div class="stageTop">
            <span id="pSceneBadge" class="stageBadge">Scene 1 of 5</span>
            <span id="pPlayState" style="font-size:13px;color:#F3ECE6">Ready to play</span>
          </div>
          <div id="pVisual" class="stageVisual"></div>
          <div id="pCaption" class="stageCaption"></div>
        </div>
        <div>
          <div class="stageBarWrap"><div id="pBar" class="stageBar"></div></div>
          <div style="display:flex;justify-content:space-between;font-size:12px;color:#E6DDD5;margin-top:6px">
            <span id="pStepNote"></span>
            <span id="pTimerText"></span>
          </div>
        </div>
      </div>

      <div class="controls">
        <button type="button" class="primary" id="playPauseBtn" onclick="togglePlay()">&#9654; Play Lesson</button>
        <button type="button" onclick="prevScene()">&larr; Prev Scene</button>
        <button type="button" onclick="nextScene()">Next Scene &rarr;</button>
        <button type="button" id="voiceBtn" onclick="toggleVoice()">Voice: ON</button>
        <select id="speedSel" style="width:auto;margin:0;padding:8px 10px" onchange="onSpeedChange()">
          <option value="0.85">0.85x</option>
          <option value="1" selected>1.0x</option>
          <option value="1.2">1.2x</option>
        </select>
        <button type="button" class="passBtn" id="testBtn" onclick="startQuiz()">Take 5-Question Test &rarr;</button>
      </div>

      <div id="pScenes" class="sceneList"></div>
      <div class="card notice" style="margin:10px 0">
        <b>Safety Gate</b>
        <p id="pSafety" class="muted" style="margin:4px 0 0"></p>
      </div>
      <details class="card" style="margin:10px 0">
        <summary style="cursor:pointer;font-weight:700;color:var(--maroon)">Full Lesson Transcript &amp; Objectives</summary>
        <p id="pTranscript" class="muted" style="margin-top:8px"></p>
        <ul id="pObjectives" class="muted"></ul>
      </details>
    </div>

    <div id="quizView" class="hidden">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap">
        <h2 id="qTitle" style="margin:0;color:var(--maroon)"></h2>
        <button type="button" onclick="closePlayer()">Close</button>
      </div>
      <p class="muted">5 questions | 80% required | server-scored and saved.</p>
      <div id="quiz"></div>
      <div class="controls">
        <button type="button" class="passBtn" onclick="submitQuiz()">Submit Test</button>
        <button type="button" onclick="backToLesson()">&larr; Back to Lesson</button>
      </div>
      <div id="qResult"></div>
    </div>
  </div>
</div>

<script>
const sb = supabase.createClient('${URL}', '${KEY}');
const $ = x => document.getElementById(x);
let courses = [], lessons = [], libVideos = {}, playing = null, sceneIndex = 0, quiz = [];
let isPlaying = false, voiceOn = true, speechRate = 1.0, tickTimer = null, elapsedMs = 0, sceneDurationMs = 9000;
let activeCourseFilter = new URLSearchParams(location.search).get('course') || '';

function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
}

function stopPlayback() {
  isPlaying = false;
  if (tickTimer) { clearInterval(tickTimer); tickTimer = null; }
  try { if (window.speechSynthesis) window.speechSynthesis.cancel(); } catch (e) {}
  if ($('playPauseBtn')) $('playPauseBtn').innerHTML = '&#9654; Play Lesson';
  if ($('pPlayState')) $('pPlayState').textContent = 'Paused';
}

async function signin() {
  const { error } = await sb.auth.signInWithPassword({ email: $('email').value.trim(), password: $('password').value });
  $('msg').textContent = error ? error.message : '';
  if (!error) boot();
}

async function logout() {
  stopPlayback();
  await sb.auth.signOut();
  location.reload();
}

function clearCourseFilter() {
  activeCourseFilter = '';
  const u = new URL(location.href);
  u.searchParams.delete('course');
  history.replaceState({}, '', u.pathname + u.search);
  render();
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

  const [{ data: c }, { data: l }, { count: t }, { data: vl }] = await Promise.all([
    sb.from('training_video_courses').select('*').eq('active', true).order('sequence_no'),
    sb.from('training_video_lessons').select('id,lesson_key,course_key,title,category,lesson_type,summary,objectives,safety_gate,narration_script,scene_plan,legal_label,duration_target_seconds,procedure_id,published_url').order('course_key').order('lesson_type'),
    sb.from('video_lesson_attempts').select('*', { count: 'exact', head: true }),
    sb.from('video_library').select('id,course_key,title,object_path,mime_type')
  ]);

  courses = c || [];
  lessons = l || [];
  libVideos = {};
  for (const v of (vl || [])) {
    if (v.course_key && v.object_path) libVideos[v.course_key] = v;
  }

  $('courses').textContent = courses.length;
  $('lessons').textContent = lessons.length;
  $('procs').textContent = lessons.filter(x => x.procedure_id).length;
  $('tests').textContent = t || 0;

  const tracks = [...new Set(courses.map(x => x.track).filter(Boolean))].sort();
  $('track').innerHTML = '<option value="">All tracks</option>' + tracks.map(x => '<option>' + esc(x) + '</option>').join('');
  render();
}

function courseTrack(l) {
  return courses.find(c => c.course_key === l.course_key)?.track || l.category || 'Procedures';
}

function render() {
  const q = $('search').value.toLowerCase();
  const tr = $('track').value;
  if (activeCourseFilter) {
    $('courseBanner').classList.remove('hidden');
    $('courseBannerText').textContent = 'Filtered to course: ' + activeCourseFilter;
  } else {
    $('courseBanner').classList.add('hidden');
  }

  const view = lessons.filter(l =>
    (!activeCourseFilter || String(l.course_key || '').toUpperCase() === activeCourseFilter.toUpperCase()) &&
    (!tr || courseTrack(l) === tr) &&
    (!q || (l.title + ' ' + l.summary + ' ' + (l.course_key || '') + ' ' + l.category).toLowerCase().includes(q))
  ).slice(0, 240);

  $('grid').innerHTML = view.map(l => {
    const cleanTitle = String(l.title || '').replace(new RegExp(String.fromCharCode(8212), 'g'), '-');
    const hasMp4 = Boolean(l.published_url || (l.course_key && libVideos[l.course_key]));
    return '<article class="lesson">' +
      '<span class="pill">' + esc(l.course_key || 'PROCEDURE') + ' | ' + esc(l.lesson_type || 'lesson') + (hasMp4 ? ' | MP4' : ' | INTERACTIVE') + '</span>' +
      '<h3>' + esc(cleanTitle) + '</h3>' +
      '<p class="muted">' + esc(l.summary) + '</p>' +
      '<div class="actions">' +
        '<button type="button" class="primary" data-watch="' + esc(l.id) + '" onclick="watch(this.dataset.watch)">&#9654; Play Lesson</button>' +
        '<button type="button" class="passBtn" data-quiz="' + esc(l.id) + '" onclick="openQuiz(this.dataset.quiz)">Take Test</button>' +
      '</div></article>';
  }).join('') || '<div class="card muted">No matching lessons.</div>';
}

function splitScriptIntoScenes(script, count) {
  const clean = String(script || '').trim();
  if (!clean) return [];
  const sentences = clean.split(/(?<=[.!?])\s+/).filter(Boolean);
  if (!sentences.length) return [];
  const out = [];
  const per = Math.max(1, Math.ceil(sentences.length / count));
  for (let i = 0; i < count; i++) {
    const chunk = sentences.slice(i * per, (i + 1) * per).join(' ');
    out.push(chunk);
  }
  return out;
}

function scenesFor(l) {
  const raw = Array.isArray(l.scene_plan) && l.scene_plan.length
    ? l.scene_plan
    : [
        { scene: 1, visual: 'Lesson Objective', voice: l.summary || l.title },
        { scene: 2, visual: 'Core Procedure', voice: 'Follow the documented safety and diagnostic sequence.' },
        { scene: 3, visual: 'Verification & Documentation', voice: 'Verify repair under operating conditions and save evidence.' }
      ];
  const scriptChunks = splitScriptIntoScenes(l.narration_script, raw.length);
  return raw.map((s, idx) => ({
    scene: idx + 1,
    visual: s.visual || ('Scene ' + (idx + 1)),
    directorNote: s.voice || '',
    spoken: scriptChunks[idx] || s.voice || l.summary || l.title
  }));
}

async function resolveVideoUrl(l) {
  if (l.published_url) {
    // academy-private-video-signing:v1
    const storageOrigin = 'https://xsqjskbcmsjzkumbsrti.supabase.co';
    const reference = String(l.published_url);
    let privateMatch = null;
    for (const kind of ['authenticated/', 'public/', 'sign/', '']) {
      const prefix = storageOrigin + '/storage/v1/object/' + kind + 'peaceful-videos/';
      if (reference.startsWith(prefix)) {
        privateMatch = [reference, reference.slice(prefix.length).split('?')[0].split('#')[0]];
        break;
      }
    }
    if (privateMatch) {
      let objectPath;
      try {
        const segments = privateMatch[1].split('/').map(decodeURIComponent);
        if (segments.some(p => !p || p === '.' || p === '..' || p.includes('/') || p.includes(String.fromCharCode(92)))) return null;
        objectPath = segments.join('/');
      } catch (e) {
        return null;
      }
      try {
        const { data: authData, error: authError } = await sb.auth.getSession();
        if (authError || !authData?.session) return null;
        const { data, error } = await sb.storage.from('peaceful-videos').createSignedUrl(objectPath, 3600);
        return !error && data?.signedUrl ? data.signedUrl : null;
      } catch (e) {
        return null;
      }
    }
    return l.published_url;
  }
  const lib = l.course_key && libVideos[l.course_key];
  if (lib && lib.object_path) {
    const { data } = await sb.storage.from('peaceful-videos').createSignedUrl(lib.object_path, 3600);
    if (data?.signedUrl) return data.signedUrl;
  }
  return null;
}

async function watch(id) {
  stopPlayback();
  playing = lessons.find(x => x.id === id);
  if (!playing) return;
  sceneIndex = 0;
  $('player').classList.remove('hidden');
  $('watchView').classList.remove('hidden');
  $('quizView').classList.add('hidden');

  const vidEl = $('videoEl');
  vidEl.pause();
  vidEl.removeAttribute('src');
  vidEl.classList.add('hidden');

  renderPlayer();
  const url = await resolveVideoUrl(playing);
  if (url) {
    vidEl.src = url;
    vidEl.classList.remove('hidden');
    $('stageBox').classList.add('hidden');
    vidEl.play().catch(() => {});
  } else {
    $('stageBox').classList.remove('hidden');
    startScenePlayback();
  }
}

function renderPlayer() {
  const scenes = scenesFor(playing);
  const s = scenes[sceneIndex] || scenes[0];
  const cleanTitle = String(playing.title || '').replace(new RegExp(String.fromCharCode(8212), 'g'), '-');
  $('pTag').textContent = (playing.course_key || 'PROCEDURE') + ' | ' + (playing.lesson_type || 'lesson');
  $('pTitle').textContent = cleanTitle;
  $('pSceneBadge').textContent = 'Scene ' + (sceneIndex + 1) + ' of ' + scenes.length;
  $('pVisual').textContent = s.visual;
  $('pCaption').textContent = s.spoken;
  $('pStepNote').textContent = s.directorNote ? ('Focus: ' + s.directorNote) : '';
  $('pSafety').textContent = playing.safety_gate || 'Use current vehicle/equipment service information and stop when uncertain.';
  $('pTranscript').textContent = playing.narration_script || playing.summary || '';
  const objs = Array.isArray(playing.objectives) ? playing.objectives : [];
  $('pObjectives').innerHTML = objs.map(o => '<li>' + esc(typeof o === 'string' ? o : JSON.stringify(o)) + '</li>').join('');
  $('pScenes').innerHTML = scenes.map((x, i) =>
    '<div class="scene ' + (i === sceneIndex ? 'activeScene' : '') + '" onclick="jumpScene(' + i + ')">' +
    '<b>' + (i + 1) + '. ' + esc(x.visual) + '</b>' +
    '<div class="muted" style="margin-top:3px">' + esc(x.directorNote || x.spoken.slice(0, 70)) + '</div></div>'
  ).join('');
  const words = (s.spoken || '').split(/\s+/).filter(Boolean).length;
  sceneDurationMs = Math.max(5500, Math.round((words / 2.3) * 1000 / speechRate));
  elapsedMs = 0;
  $('pBar').style.width = '0%';
  $('pTimerText').textContent = '0s / ' + Math.round(sceneDurationMs / 1000) + 's';
}

function startScenePlayback() {
  stopPlayback();
  if (!playing) return;
  const scenes = scenesFor(playing);
  const s = scenes[sceneIndex];
  if (!s) return;

  isPlaying = true;
  $('playPauseBtn').innerHTML = '&#10074;&#10074; Pause';
  $('pPlayState').textContent = voiceOn ? 'Playing with narration' : 'Playing (muted)';

  let speechDone = false;
  if (voiceOn && typeof window.speechSynthesis !== 'undefined') {
    try {
      window.speechSynthesis.cancel();
      const text = (sceneIndex === 0 ? String(playing.title || '').replace(new RegExp(String.fromCharCode(8212), 'g'), '-') + '. ' : '') + s.spoken;
      const u = new SpeechSynthesisUtterance(text);
      u.rate = speechRate;
      u.onend = () => {
        speechDone = true;
        if (isPlaying) advanceOrFinish();
      };
      u.onerror = () => { speechDone = false; };
      window.speechSynthesis.speak(u);
    } catch (e) {}
  }

  elapsedMs = 0;
  const stepMs = 200;
  tickTimer = setInterval(() => {
    if (!isPlaying) return;
    elapsedMs += stepMs;
    const pct = Math.min(100, Math.round((elapsedMs / sceneDurationMs) * 100));
    $('pBar').style.width = pct + '%';
    $('pTimerText').textContent = Math.round(elapsedMs / 1000) + 's / ' + Math.round(sceneDurationMs / 1000) + 's';
    const speaking = Boolean(voiceOn && window.speechSynthesis && window.speechSynthesis.speaking);
    if (elapsedMs >= sceneDurationMs && !speaking && !speechDone) {
      advanceOrFinish();
    }
  }, stepMs);
}

function advanceOrFinish() {
  const scenes = scenesFor(playing);
  if (sceneIndex < scenes.length - 1) {
    sceneIndex++;
    renderPlayer();
    startScenePlayback();
  } else {
    stopPlayback();
    $('pBar').style.width = '100%';
    $('pPlayState').textContent = 'Lesson complete - Ready for Knowledge Check';
  }
}

function togglePlay() {
  if (isPlaying) {
    stopPlayback();
  } else {
    startScenePlayback();
  }
}

function toggleVoice() {
  voiceOn = !voiceOn;
  $('voiceBtn').textContent = voiceOn ? 'Voice: ON' : 'Voice: OFF';
  if (!voiceOn) {
    try { if (window.speechSynthesis) window.speechSynthesis.cancel(); } catch (e) {}
    if (isPlaying) $('pPlayState').textContent = 'Playing (muted)';
  } else if (isPlaying) {
    startScenePlayback();
  }
}

function onSpeedChange() {
  speechRate = Number($('speedSel').value) || 1.0;
  if (isPlaying) startScenePlayback();
}

function jumpScene(i) {
  sceneIndex = i;
  renderPlayer();
  startScenePlayback();
}

function prevScene() {
  sceneIndex = Math.max(0, sceneIndex - 1);
  renderPlayer();
  startScenePlayback();
}

function nextScene() {
  sceneIndex = Math.min(scenesFor(playing).length - 1, sceneIndex + 1);
  renderPlayer();
  startScenePlayback();
}

function closePlayer() {
  stopPlayback();
  const vidEl = $('videoEl');
  if (vidEl) { vidEl.pause(); vidEl.removeAttribute('src'); }
  $('player').classList.add('hidden');
  playing = null;
}

async function openQuiz(id) {
  stopPlayback();
  playing = lessons.find(x => x.id === id);
  if (!playing) return;
  $('player').classList.remove('hidden');
  await startQuiz();
}

async function startQuiz() {
  stopPlayback();
  $('watchView').classList.add('hidden');
  $('quizView').classList.remove('hidden');
  const cleanTitle = String(playing.title || '').replace(new RegExp(String.fromCharCode(8212), 'g'), '-');
  $('qTitle').textContent = cleanTitle + ' - Knowledge Check';
  $('qResult').innerHTML = '';
  const { data, error } = await sb.rpc('get_video_lesson_quiz', { p_lesson_id: playing.id, p_limit: 5 });
  if (error) {
    $('quiz').innerHTML = '<p>' + esc(error.message) + '</p>';
    return;
  }
  quiz = data || [];
  $('quiz').innerHTML = quiz.map((q, i) =>
    '<div class="q"><b>' + (i + 1) + '. ' + esc(q.question) + '</b>' +
    (q.choices || []).map(c =>
      '<label><input type="radio" name="vq' + i + '" value="' + encodeURIComponent(c) + '"> <span>' + esc(c) + '</span></label>'
    ).join('') + '</div>'
  ).join('');
}

async function submitQuiz() {
  const answers = {};
  for (let i = 0; i < quiz.length; i++) {
    const p = document.querySelector('input[name="vq' + i + '"]:checked');
    if (!p) return alert('Answer every question first.');
    answers[quiz[i].id] = decodeURIComponent(p.value);
  }
  const { data, error } = await sb.rpc('submit_video_lesson_quiz', { p_lesson_id: playing.id, p_answers: answers });
  if (error) return alert(error.message);
  $('qResult').innerHTML = '<div class="card"><div class="score">' + Number(data.score_percent).toFixed(0) + '%</div>' +
    '<b>' + (data.passed ? 'PASS' : 'RETAKE AFTER REVIEW') + '</b>' +
    '<p>' + data.correct + ' of ' + data.total + ' correct.</p>' +
    (data.review || []).map(r =>
      '<div class="q"><b>' + esc(r.question) + '</b>' +
      '<p>' + (r.correct ? 'Correct' : 'Correct answer: ' + esc(r.correct_answer)) + '</p>' +
      '<p class="muted">' + esc(r.explanation || '') + '</p></div>'
    ).join('') + '</div>';
  boot();
}

function backToLesson() {
  $('quizView').classList.add('hidden');
  $('watchView').classList.remove('hidden');
  renderPlayer();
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

Deno.serve(() => new Response(html, {
  headers: {
    'content-type': 'text/html; charset=utf-8',
    'cache-control': 'no-store',
    'x-content-type-options': 'nosniff'
  }
}));
