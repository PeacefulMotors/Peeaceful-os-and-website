import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { run, publishedUrl, checkPlayer } from './upload-a1-a8.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const manifest = JSON.parse(fs.readFileSync(path.join(HERE, 'lessons.json'), 'utf8'));
const BASE = 'https://xsqjskbcmsjzkumbsrti.supabase.co';
const STUDIO = 'https://academy.peacefulmotors.com/video-studio';
const KEY = 'sb_secret_local_test_only';
const READY_HTML = '<script>// academy-private-video-signing:v1<\/script>';
const READY_CSP = "default-src 'self'; media-src 'self' data: blob: " + BASE;
let tmp, sample, counter = 0;

before(() => {
  tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'academy-upload-test-'));
  sample = path.join(tmp, 'sample.mp4');
  execFileSync('ffmpeg', [
    '-v', 'error', '-f', 'lavfi', '-i', 'color=c=black:s=160x90:r=5:d=1',
    '-f', 'lavfi', '-i', 'anullsrc=r=44100:cl=mono',
    '-t', '1', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-shortest', sample
  ]);
});
after(() => { if (tmp) fs.rmSync(tmp, { recursive: true, force: true }); });

function folder(names = ['A1-overview.mp4']) {
  const dir = path.join(tmp, 'case-' + (++counter));
  fs.mkdirSync(dir);
  for (const n of names) {
    const p = path.join(dir, n);
    fs.mkdirSync(path.dirname(p), { recursive: true });
    fs.copyFileSync(sample, p);
  }
  return dir;
}

function mock({ ready = true, keyMode = 'secret' } = {}) {
  const rows = manifest.map(l => ({ id: l.id, lesson_key: l.lesson_key, course_key: l.course_key, title: l.title, status: 'render_ready', published_url: null }));
  const objects = new Map();
  const calls = [];
  const state = { rows, objects, calls, failPatch: false, publicBucket: false };
  state.fetch = async (input, init = {}) => {
    const url = new URL(input);
    const method = init.method || 'GET';
    calls.push({ method, url: url.href });
    const json = (data, status = 200) => new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json' } });
    if (url.href === STUDIO) {
      assert.equal(init.headers, undefined);
      return new Response(ready ? READY_HTML : '<script>if (l.published_url) return l.published_url;<\/script>', {
        headers: { 'Content-Security-Policy': ready ? READY_CSP : "default-src 'self'; media-src 'self' data: blob: https://*.r2.dev" }
      });
    }
    assert.equal(url.origin, BASE);
    assert.equal(init.headers.apikey, state.key);
    if (keyMode === 'secret') assert.equal(init.headers.Authorization, undefined);
    else assert.equal(init.headers.Authorization, 'Bearer ' + state.key);

    if (method === 'GET' && url.pathname === '/storage/v1/bucket/peaceful-videos') {
      return json({ id: 'peaceful-videos', public: state.publicBucket, file_size_limit: 524288000, allowed_mime_types: ['video/mp4'] });
    }
    if (method === 'POST' && url.pathname === '/storage/v1/object/list/peaceful-videos') {
      const b = JSON.parse(init.body);
      const list = [...objects].filter(([k]) => path.posix.dirname(k) === b.prefix)
        .map(([k, v]) => ({ id: k, name: path.posix.basename(k), metadata: { size: v.length, mimetype: 'video/mp4' } }));
      return json(list.slice(b.offset, b.offset + b.limit));
    }
    if (url.pathname === '/rest/v1/training_video_lessons') {
      const selected = rows.filter(r => {
        for (const f of ['id', 'lesson_key', 'course_key']) {
          const v = url.searchParams.get(f);
          if (v && f === 'course_key' && v.startsWith('in.(')) {
            if (!v.slice(4, -1).split(',').includes(r[f])) return false;
          } else if (v && v !== 'eq.' + r[f]) return false;
        }
        if (url.searchParams.get('published_url') === 'is.null' && r.published_url !== null) return false;
        return true;
      });
      if (method === 'GET') return json(selected);
      if (method === 'PATCH') {
        if (state.failPatch) return json({ message: state.key + ' ' + BASE }, 500);
        const body = JSON.parse(init.body);
        assert.deepEqual(Object.keys(body).sort(), ['published_url', 'updated_at']);
        for (const r of selected) Object.assign(r, body);
        return json(selected);
      }
    }
    const info = '/storage/v1/object/info/authenticated/peaceful-videos/';
    const get = '/storage/v1/object/authenticated/peaceful-videos/';
    const put = '/storage/v1/object/peaceful-videos/';
    const p = decodeURIComponent(url.pathname);
    if (method === 'POST' && p.startsWith(put)) {
      const k = p.slice(put.length);
      assert.equal(init.headers['x-upsert'], 'false');
      assert.equal(init.headers['Content-Type'], 'video/mp4');
      if (objects.has(k)) return json({}, 409);
      objects.set(k, Buffer.from(init.body));
      return json({ Id: k });
    }
    if (method === 'GET' && p.startsWith(info)) {
      const v = objects.get(p.slice(info.length));
      return v ? json({ size: v.length, content_type: 'video/mp4' }) : json({}, 404);
    }
    if (method === 'GET' && p.startsWith(get)) {
      const v = objects.get(p.slice(get.length));
      return v ? new Response(v) : json({}, 404);
    }
    throw new Error('Unexpected mock request: ' + method + ' ' + p);
  };
  state.key = KEY;
  state.writes = () => calls.filter(c =>
    ['PUT', 'PATCH', 'DELETE'].includes(c.method) ||
    (c.method === 'POST' && !c.url.endsWith('/storage/v1/object/list/peaceful-videos')));
  return state;
}

async function execute(dir, flags = [], m = mock()) {
  const output = [];
  const code = await run([dir, ...flags], {
    env: { SUPABASE_URL: BASE, SUPABASE_SERVICE_ROLE_KEY: m.key },
    fetchImpl: m.fetch,
    log: s => output.push(s),
    errorLog: s => output.push(s)
  });
  const text = output.join('\n');
  assert.equal(text.includes(m.key), false);
  assert.equal(text.includes(BASE), false);
  return { code, text, m };
}

test('manifest has 32 exact A1-A8 lessons', () => {
  assert.equal(manifest.length, 32);
  assert.deepEqual([...new Set(manifest.map(l => l.course_key))], ['A1','A2','A3','A4','A5','A6','A7','A8']);
});

test('default dry run writes nothing and accepts lesson ids and slugs', async () => {
  const dir = folder([manifest[0].id + '.mp4', 'A8/A8-review.mp4']);
  const r = await execute(dir);
  assert.equal(r.code, 0, r.text);
  assert.equal(r.m.writes().length, 0);
  assert.match(r.text, /peaceful-videos\/ase\/A1\/A1-diagnosis\.mp4/);
  assert.match(r.text, /peaceful-videos\/ase\/A8\/A8-review\.mp4/);
});

test('offline dry run needs no credentials and cannot commit', async () => {
  const output = [];
  const fetchImpl = () => { throw new Error('network'); };
  const dir = folder();
  const opts = { env: {}, fetchImpl, log: s => output.push(s), errorLog: s => output.push(s) };
  assert.equal(await run([dir, '--offline'], opts), 0, output.join('\n'));
  assert.equal(await run([dir, '--offline', '--commit'], opts), 1);
  assert.equal(await run([dir, '--commit'], opts), 1);
  assert.equal(await run([dir, '--dry-run', '--commit'], opts), 1);
});

test('commit uploads before publishing and rerun skips identical files', async () => {
  const dir = folder(['A1-overview.mp4', 'A2-review.mp4']);
  const m = mock();
  const r = await execute(dir, ['--commit'], m);
  assert.equal(r.code, 0, r.text);
  assert.deepEqual(m.writes().map(w => w.method), ['POST','PATCH','POST','PATCH']);
  const row = m.rows.find(x => x.lesson_key === 'A1-overview');
  assert.equal(row.published_url, publishedUrl(BASE, 'ase/A1/A1-overview.mp4'));
  assert.match(row.published_url, /\/object\/authenticated\/peaceful-videos\/ase\/A1\/A1-overview\.mp4$/);
  assert.equal(row.status, 'render_ready');
  const again = await execute(dir, ['--commit'], m);
  assert.equal(again.code, 0, again.text);
  assert.equal(m.writes().length, 4);
});

test('legacy service_role key uses Authorization and apikey', async () => {
  const m = mock({ keyMode: 'legacy' });
  m.key = 'test.' + Buffer.from(JSON.stringify({ role: 'service_role' })).toString('base64url') + '.signature';
  const r = await execute(folder(), ['--dry-run'], m);
  assert.equal(r.code, 0, r.text);
});

test('unready player blocks commit before any write', async () => {
  const m = mock({ ready: false });
  const dry = await execute(folder(), [], m);
  assert.equal(dry.code, 0);
  assert.match(dry.text, /PLAYBACK BLOCKER/);
  const r = await execute(folder(), ['--commit'], m);
  assert.equal(r.code, 1);
  assert.equal(m.writes().length, 0);
  assert.equal(checkPlayer(READY_HTML, [READY_CSP]).length, 0);
});

test('invalid, duplicate, unmatched, misplaced, and oversized files abort the batch', async () => {
  const dirs = [];
  dirs.push(folder([]));
  dirs.push(folder(['A9-overview.mp4']));
  dirs.push(folder(['A1-overview.mp4', manifest.find(l => l.slug === 'A1-overview').id + '.mp4']));
  dirs.push(folder(['A2/A1-overview.mp4']));
  const bad = folder();
  fs.writeFileSync(path.join(bad, 'A2-overview.mp4'), 'not a video');
  dirs.push(bad);
  const big = folder();
  fs.truncateSync(path.join(big, 'A1-overview.mp4'), 50_000_000);
  dirs.push(big);
  const link = folder();
  fs.symlinkSync(sample, path.join(link, 'A2-overview.mp4'));
  dirs.push(link);
  for (const d of dirs) {
    const r = await execute(d, ['--commit']);
    assert.equal(r.code, 1, r.text);
    assert.equal(r.m.writes().length, 0);
  }
});

test('existing videos, published lessons, blocked lessons, and public buckets are protected', async () => {
  const cases = [
    m => m.objects.set('ase/A1/A1-overview.mp4', Buffer.from('different')),
    m => { m.rows.find(r => r.lesson_key === 'A1-overview').published_url = 'https://example.com/other.mp4'; },
    m => { m.rows.find(r => r.lesson_key === 'A1-overview').status = 'blocked'; },
    m => { m.publicBucket = true; }
  ];
  for (const change of cases) {
    const m = mock(); change(m);
    const r = await execute(folder(), ['--commit'], m);
    assert.equal(r.code, 1, r.text);
    assert.equal(m.writes().length, 0);
  }
});

test('partial failure keeps the stored file and an identical retry resumes', async () => {
  const m = mock();
  const d = folder();
  m.failPatch = true;
  const first = await execute(d, ['--commit'], m);
  assert.equal(first.code, 1);
  assert.equal(m.objects.size, 1);
  assert.equal(m.rows.find(r => r.lesson_key === 'A1-overview').published_url, null);
  m.failPatch = false;
  const second = await execute(d, ['--commit'], m);
  assert.equal(second.code, 0, second.text);
  assert.match(second.text, /REUSE identical stored video/);
  assert.equal(m.writes().filter(w => w.method === 'POST').length, 1);
});

test('wrong project and public credentials are rejected without sending requests', async () => {
  for (const env of [
    { SUPABASE_URL: 'https://example.com', SUPABASE_SERVICE_ROLE_KEY: KEY },
    { SUPABASE_URL: BASE, SUPABASE_SERVICE_ROLE_KEY: 'sb_publishable_test' }
  ]) {
    let called = false;
    const output = [];
    const code = await run([folder(), '--commit'], {
      env, fetchImpl: async () => { called = true; }, log: s => output.push(s), errorLog: s => output.push(s)
    });
    assert.equal(code, 1);
    assert.equal(called, false);
    assert.equal(output.join('\n').includes(env.SUPABASE_SERVICE_ROLE_KEY), false);
  }
});

test('CLI help works', () => {
  const r = spawnSync(process.execPath, [path.join(HERE, 'upload-a1-a8.mjs'), '--help'], { encoding: 'utf8' });
  assert.equal(r.status, 0);
  assert.match(r.stdout, /--commit/);
});
