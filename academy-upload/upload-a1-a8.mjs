#!/usr/bin/env node
// Peaceful Academy A1-A8 uploader. Node.js 20+, ffprobe, no npm packages.
// Dry run is the default. Only --commit writes. Never overwrites or deletes.
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const PROJECT = 'https://xsqjskbcmsjzkumbsrti.supabase.co';
const STUDIO = 'https://academy.peacefulmotors.com/video-studio';
const BUCKET = 'peaceful-videos';
const COURSES = ['A1', 'A2', 'A3', 'A4', 'A5', 'A6', 'A7', 'A8'];
const BUCKET_LIMIT = 524288000; // 500 MiB bucket setting
const FREE_FILE_LIMIT = 50_000_000; // conservative: Supabase Free cannot accept more than 50 MB per file
const FREE_STORAGE_LIMIT = 1_000_000_000;
const FIELDS = 'id,lesson_key,course_key,title,status,published_url';

const USAGE = [
  'Usage: node academy-upload/upload-a1-a8.mjs <folder> [--dry-run | --commit]',
  'Default: --dry-run (read only). --commit is required to upload and publish.',
  'Credentials come only from SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY.',
  '--offline  Check local files against lessons.json without credentials (cannot be combined with --commit).'
].join('\n');

class SafeError extends Error {}
const fail = (message) => { throw new SafeError(message); };
const sha256 = (buf) => createHash('sha256').update(buf).digest('hex');
const encodePath = (p) => p.split('/').map(encodeURIComponent).join('/');
const mb = (n) => (n / 1_000_000).toFixed(2) + ' MB';

export function parseArgs(args) {
  let folder = null;
  const flags = new Set();
  for (const arg of args) {
    if (arg === '--help' || arg === '-h') return { help: true };
    if (['--dry-run', '--commit', '--offline'].includes(arg)) {
      flags.add(arg);
    } else if (arg.startsWith('--') || arg.startsWith('-')) {
      fail('Unknown option. Use --help.');
    } else if (folder === null) {
      folder = arg;
    } else {
      fail('Pass only one folder.');
    }
  }
  if (flags.has('--commit') && flags.has('--dry-run')) fail('Choose either --dry-run or --commit.');
  if (flags.has('--commit') && flags.has('--offline')) fail('--offline cannot be combined with --commit.');
  if (!folder) fail('Missing folder. Use --help.');
  return { folder, commit: flags.has('--commit'), offline: flags.has('--offline') };
}

function credentials(env) {
  const url = (env.SUPABASE_URL || '').trim();
  const key = (env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
  if (!url || !key) fail('SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must both be set in the environment. For a local-only check, use --offline.');
  if (url.replace(/\/$/, '') !== PROJECT) fail('SUPABASE_URL does not match the Peaceful Academy Supabase project.');
  if (/\s/.test(key)) fail('SUPABASE_SERVICE_ROLE_KEY contains unexpected whitespace.');
  if (key.startsWith('sb_secret_') && key.length > 10) {
    return { base: PROJECT, headers: { apikey: key } };
  }
  let role = null;
  try {
    role = JSON.parse(Buffer.from(key.split('.')[1] || '', 'base64url').toString('utf8')).role;
  } catch { /* handled below */ }
  if (role !== 'service_role') fail('SUPABASE_SERVICE_ROLE_KEY must be the legacy service_role key or a Supabase secret key.');
  return { base: PROJECT, headers: { apikey: key, Authorization: 'Bearer ' + key } };
}

function client(auth, commit, fetchImpl) {
  return async function request(method, route, options = {}) {
    const readOnlyList = method === 'POST' && route === '/storage/v1/object/list/' + BUCKET;
    if (!commit && method !== 'GET' && !readOnlyList) fail('Blocked a write during a dry run.');
    let response;
    try {
      response = await fetchImpl(auth.base + route, {
        method,
        headers: { ...auth.headers, ...(options.headers || {}) },
        body: options.body,
        redirect: 'error',
        signal: AbortSignal.timeout(options.timeout || 60000)
      });
    } catch {
      fail('Supabase request failed or timed out (' + method + ' ' + options.label + ').');
    }
    if (!response.ok) {
      try { await response.body?.cancel(); } catch { /* ignore */ }
      fail('Supabase returned HTTP ' + response.status + ' (' + method + ' ' + options.label + ').');
    }
    try {
      if (options.binary) return Buffer.from(await response.arrayBuffer());
      if (options.empty) { await response.body?.cancel(); return null; }
      return await response.json();
    } catch {
      fail('Could not read the Supabase response (' + method + ' ' + options.label + ').');
    }
  };
}

function validateManifest(manifest) {
  if (!Array.isArray(manifest) || manifest.length !== 32) fail('lessons.json must contain exactly 32 lessons.');
  const seen = new Set();
  for (const l of manifest) {
    if (!COURSES.includes(l.course_key) ||
        !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(l.id) ||
        l.slug !== l.lesson_key ||
        !/^A[1-8]-[a-z0-9-]+$/.test(l.slug) ||
        !l.slug.startsWith(l.course_key + '-')) fail('Invalid lesson in lessons.json.');
    for (const k of [l.id, l.slug]) {
      if (seen.has(k)) fail('Duplicate identifier in lessons.json.');
      seen.add(k);
    }
  }
  for (const c of COURSES) {
    if (manifest.filter(l => l.course_key === c).length !== 4) fail('lessons.json must contain four lessons for each course A1-A8.');
  }
}

function probe(file) {
  const result = spawnSync('ffprobe', [
    '-v', 'error', '-show_entries', 'format=format_name,duration:stream=codec_type,codec_name,pix_fmt',
    '-of', 'json', '-i', file
  ], {
    encoding: 'utf8',
    timeout: 30000,
    env: { PATH: process.env.PATH || '' }
  });
  if (result.error?.code === 'ENOENT') fail('ffprobe is required. Install the free FFmpeg package.');
  if (result.error || result.status !== 0) return null;
  try { return JSON.parse(result.stdout); } catch { return null; }
}

async function scanLocal(folder, manifest, maxFile) {
  const root = path.resolve(folder);
  let entries;
  try { entries = await fsp.readdir(root, { withFileTypes: true }); }
  catch { fail('Cannot read the input folder.'); }

  const byName = new Map();
  for (const l of manifest) {
    byName.set(l.id + '.mp4', l);
    byName.set(l.slug + '.mp4', l);
  }
  const items = [];
  const errors = [];
  const matched = new Set();

  async function walk(dir, depth) {
    const list = depth === 0 ? entries : await fsp.readdir(dir, { withFileTypes: true });
    for (const entry of list.sort((a, b) => a.name.localeCompare(b.name))) {
      const full = path.join(dir, entry.name);
      const shown = JSON.stringify(path.relative(root, full));
      if (entry.isSymbolicLink()) { errors.push('Symbolic links are not accepted: ' + shown); continue; }
      if (entry.isDirectory()) {
        if (depth === 0 && COURSES.includes(entry.name)) { await walk(full, 1); continue; }
        errors.push('Unexpected subfolder: ' + shown + '. Use a flat folder or A1 through A8 subfolders.');
        continue;
      }
      if (!entry.isFile()) { errors.push('Not a regular file: ' + shown); continue; }
      const lesson = byName.get(entry.name);
      if (!lesson) { errors.push('Unmatched file: ' + shown); continue; }
      if (depth === 1 && path.basename(dir) !== lesson.course_key) {
        errors.push('File is in the wrong course folder: ' + shown); continue;
      }
      if (matched.has(lesson.id)) { errors.push('More than one file matches lesson ' + lesson.slug + '.'); continue; }
      matched.add(lesson.id);
      const stat = await fsp.lstat(full);
      if (!stat.isFile() || stat.size === 0) { errors.push('Empty or invalid file: ' + shown); continue; }
      if (stat.size >= maxFile) {
        errors.push('File is too large: ' + shown + ' (' + mb(stat.size) + '). Keep every file under ' + mb(maxFile) + '.');
        continue;
      }
      const buf = await fsp.readFile(full);
      const info = buf.length >= 12 && buf.toString('ascii', 4, 8) === 'ftyp' &&
        !['qt  ', 'M4A ', 'M4V ', 'avif', 'heic'].includes(buf.toString('ascii', 8, 12)) ? probe(full) : null;
      const video = info?.streams?.find(s => s.codec_type === 'video');
      const audio = info?.streams?.find(s => s.codec_type === 'audio');
      const duration = Number(info?.format?.duration);
      if (!info || !String(info.format?.format_name || '').split(',').includes('mp4') ||
          !video || video.codec_name !== 'h264' || video.pix_fmt !== 'yuv420p' ||
          !audio || audio.codec_name !== 'aac' || !(duration > 0)) {
        errors.push('Not a valid narrated MP4 (need H.264 video, yuv420p, and AAC audio): ' + shown);
        continue;
      }
      items.push({
        lesson,
        file: full,
        size: buf.length,
        hash: sha256(buf),
        duration,
        objectPath: 'ase/' + lesson.course_key + '/' + lesson.slug + '.mp4'
      });
    }
  }
  await walk(root, 0);
  if (entries.length === 0 || (items.length === 0 && errors.length === 0)) errors.push('No MP4 files found.');
  if (errors.length) fail('Local validation failed. Nothing was written.\n- ' + errors.join('\n- '));
  items.sort((a, b) => a.objectPath.localeCompare(b.objectPath));
  if (items.reduce((n, i) => n + i.size, 0) >= FREE_STORAGE_LIMIT) fail('The batch is too large for the Free plan storage allowance.');
  return items;
}

function lessonQuery(l) {
  const q = new URLSearchParams({ id: 'eq.' + l.id, lesson_key: 'eq.' + l.lesson_key, course_key: 'eq.' + l.course_key });
  return '/rest/v1/training_video_lessons?' + q.toString();
}

export function publishedUrl(base, objectPath) {
  // Stable private reference. Never store an expiring signed URL or a public URL.
  return base + '/storage/v1/object/authenticated/' + BUCKET + '/' + encodePath(objectPath);
}

export function checkPlayer(html, cspHeaders) {
  const problems = [];
  const policies = cspHeaders.filter(Boolean);
  for (const policy of policies.flatMap(p => p.split(','))) {
    const directives = new Map();
    for (const part of policy.split(';')) {
      const [name, ...values] = part.trim().split(/\s+/);
      if (name && !directives.has(name.toLowerCase())) directives.set(name.toLowerCase(), values);
    }
    const media = directives.get('media-src') ?? directives.get('default-src');
    if (media && !media.some(v => ['https://xsqjskbcmsjzkumbsrti.supabase.co', 'https://*.supabase.co', 'https:', '*'].includes(v))) {
      problems.push('Academy browser security policy blocks media from the Supabase project.');
    }
  }
  // The fixed player must carry this marker on its signed-resolution function.
  if (!html.includes('academy-private-video-signing:v1') ||
      /if\s*\(\s*l\.published_url\s*\)\s*return\s+l\.published_url\s*;/.test(html)) {
    problems.push('Video Studio does not yet convert published_url into a fresh signed playback URL.');
  }
  return [...new Set(problems)];
}

async function playerProblems(fetchImpl) {
  try {
    const response = await fetchImpl(STUDIO, { method: 'GET', redirect: 'error', signal: AbortSignal.timeout(20000) });
    if (!response.ok) return ['Could not check the live Video Studio (HTTP ' + response.status + ').'];
    return checkPlayer(await response.text(), [response.headers.get('content-security-policy') || '']);
  } catch {
    return ['Could not check the live Video Studio.'];
  }
}

async function remoteHash(request, item) {
  return sha256(await request('GET', '/storage/v1/object/authenticated/' + BUCKET + '/' + encodePath(item.objectPath), {
    binary: true, label: 'read stored video ' + item.lesson.slug, timeout: 120000
  }));
}

export async function run(args, { env = process.env, fetchImpl = globalThis.fetch, log = console.log, errorLog = console.error, manifest: givenManifest } = {}) {
  const redact = (value) => {
    let text = String(value);
    for (const secret of [env.SUPABASE_SERVICE_ROLE_KEY, env.SUPABASE_URL, ...(env.SUPABASE_URL ? [env.SUPABASE_URL.replace(/\/$/, '')] : [])]) {
      if (secret && secret.trim()) {
        text = text.split(secret).join('[redacted]');
        text = text.split(secret.trim()).join('[redacted]');
      }
    }
    return text;
  };
  const out = (m) => log(redact(m));
  let active = null;
  let completed = 0;
  try {
    const opts = parseArgs(args);
    if (opts.help) { out(USAGE); return 0; }
    const manifest = givenManifest || JSON.parse(await fsp.readFile(path.join(HERE, 'lessons.json'), 'utf8'));
    validateManifest(manifest);
    out(opts.commit ? 'COMMIT: upload and publish validated videos.' :
      opts.offline ? 'OFFLINE DRY RUN: local files only; no network requests.' : 'DRY RUN: read only; no writes.');

    const auth = opts.offline ? null : credentials(env);
    const items = await scanLocal(opts.folder, manifest, Math.min(BUCKET_LIMIT, FREE_FILE_LIMIT));
    const blockers = opts.offline ? [] : await playerProblems(fetchImpl);
    for (const p of blockers) out('PLAYBACK BLOCKER: ' + p);

    if (opts.offline) {
      for (const i of items) out('OK ' + i.lesson.slug + ' (' + mb(i.size) + ', ' + Math.round(i.duration) + ' s) -> ' + BUCKET + '/' + i.objectPath);
      out('Checked ' + items.length + ' file(s); ' + (32 - items.length) + ' of 32 lessons not in this folder. Offline check cannot verify the database, bucket, or player.');
      return 0;
    }

    const request = client(auth, opts.commit, fetchImpl);
    const bucket = await request('GET', '/storage/v1/bucket/' + BUCKET, { label: 'read bucket' });
    if (!bucket || bucket.id !== BUCKET) fail('Expected storage bucket was not found.');
    if (bucket.public !== false) fail('The peaceful-videos bucket is not private. Stop and review before uploading.');
    if (Array.isArray(bucket.allowed_mime_types) && !bucket.allowed_mime_types.some(t => ['video/mp4', 'video/*', '*/*', '*'].includes(t))) {
      fail('The bucket does not allow video/mp4.');
    }
    const limits = [BUCKET_LIMIT, FREE_FILE_LIMIT];
    if (bucket.file_size_limit != null) limits.push(Number(bucket.file_size_limit));
    for (const i of items) {
      if (limits.some(limit => !Number.isFinite(limit) || i.size >= limit)) fail('File exceeds the current size limit: ' + i.lesson.slug);
    }

    const q = new URLSearchParams({
      select: FIELDS,
      course_key: 'in.(' + COURSES.join(',') + ')',
      limit: '1000'
    });
    const rows = await request('GET', '/rest/v1/training_video_lessons?' + q, { label: 'read lessons' });
    if (!Array.isArray(rows)) fail('Unexpected lesson response.');
    const byId = new Map(rows.map(r => [r.id, r]));

    const existing = new Map();
    for (const course of [...new Set(items.map(i => i.lesson.course_key))]) {
      for (let offset = 0; ; offset += 100) {
        const list = await request('POST', '/storage/v1/object/list/' + BUCKET, {
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ prefix: 'ase/' + course, limit: 100, offset, sortBy: { column: 'name', order: 'asc' } }),
          label: 'list stored videos ' + course
        });
        if (!Array.isArray(list)) fail('Unexpected storage listing response.');
        for (const obj of list) if (obj.id) existing.set('ase/' + course + '/' + obj.name, obj);
        if (list.length < 100) break;
      }
    }

    const conflicts = [];
    for (const i of items) {
      const l = i.lesson;
      const row = byId.get(l.id);
      const expected = publishedUrl(auth.base, i.objectPath);
      i.published = expected;
      if (!row || row.lesson_key !== l.lesson_key || row.course_key !== l.course_key) {
        conflicts.push('Database lesson is missing or changed: ' + l.slug); continue;
      }
      if (!['render_ready', 'published'].includes(row.status)) {
        conflicts.push('Lesson ' + l.slug + ' has status ' + row.status + '; only render_ready or published lessons are allowed.'); continue;
      }
      if (row.published_url !== null && row.published_url !== expected) {
        conflicts.push('Lesson ' + l.slug + ' already has a different published_url. It will not be overwritten.'); continue;
      }
      const obj = existing.get(i.objectPath);
      if (obj) {
        const size = Number(obj.metadata?.size);
        const mime = obj.metadata?.mimetype;
        if (size !== i.size || mime !== 'video/mp4' || await remoteHash(request, i) !== i.hash) {
          conflicts.push('A different stored object already exists for ' + l.slug + '. It will not be overwritten.'); continue;
        }
        i.action = row.published_url === expected ? 'skip' : 'resume';
      } else if (row.published_url !== null) {
        conflicts.push('Lesson ' + l.slug + ' is published but its stored video is missing.');
      } else {
        i.action = 'upload';
      }
    }
    if (conflicts.length) fail('Preflight failed. Nothing was written.\n- ' + conflicts.join('\n- '));

    for (const i of items) {
      const action = { upload: 'UPLOAD and set published_url', resume: 'REUSE identical stored video and set published_url', skip: 'SKIP already published identical video' }[i.action];
      out(i.lesson.slug + ' (' + mb(i.size) + '): ' + action + ' -> ' + BUCKET + '/' + i.objectPath);
    }
    out('Checked ' + items.length + ' file(s), ' + mb(items.reduce((n, i) => n + i.size, 0)) + ' total; ' + (32 - items.length) + ' of 32 lessons not in this folder.');

    if (!opts.commit) {
      out(blockers.length ? 'Dry run finished without writes. --commit remains blocked until the playback issues above are fixed.' :
        'Dry run finished without writes. Run again with --commit to upload.');
      return 0;
    }
    if (blockers.length) fail('Commit blocked before any writes. See CHECKLIST.md for the required player and security-policy changes.');

    for (const i of items) {
      if (i.action === 'skip') continue;
      const l = i.lesson;
      active = l.slug;
      const current = await request('GET', lessonQuery(l) + '&select=' + FIELDS, { label: 'recheck lesson ' + l.slug });
      if (!Array.isArray(current) || current.length !== 1 || current[0].published_url !== null ||
          !['render_ready', 'published'].includes(current[0].status)) fail('Lesson changed during the run: ' + l.slug);

      if (i.action === 'upload') {
        const stat = await fsp.lstat(i.file);
        if (!stat.isFile() || stat.size !== i.size) fail('Local file changed during the run: ' + l.slug);
        const data = await fsp.readFile(i.file);
        if (sha256(data) !== i.hash) fail('Local file changed during the run: ' + l.slug);
        await request('POST', '/storage/v1/object/' + BUCKET + '/' + encodePath(i.objectPath), {
          headers: { 'Content-Type': 'video/mp4', 'x-upsert': 'false', 'cache-control': 'max-age=3600' },
          body: data, label: 'upload ' + l.slug, timeout: 120000
        });
        const stored = await request('GET', '/storage/v1/object/info/authenticated/' + BUCKET + '/' + encodePath(i.objectPath), {
          label: 'verify upload ' + l.slug
        });
        const storedSize = Number(stored?.size ?? stored?.metadata?.size);
        const storedType = stored?.content_type ?? stored?.metadata?.mimetype;
        if (storedSize !== i.size || storedType !== 'video/mp4') fail('Uploaded object verification failed: ' + l.slug);
      }

      const patchQuery = lessonQuery(l) + '&published_url=is.null&status=in.(render_ready,published)&select=' + FIELDS;
      const updated = await request('PATCH', patchQuery, {
        headers: { 'Content-Type': 'application/json', Prefer: 'return=representation' },
        body: JSON.stringify({ published_url: i.published, updated_at: new Date().toISOString() }),
        label: 'publish ' + l.slug
      });
      if (!Array.isArray(updated) || updated.length !== 1 || updated[0].id !== l.id || updated[0].published_url !== i.published) {
        fail('Database did not confirm the update for ' + l.slug + '.');
      }
      completed++;
      active = null;
      out('PUBLISHED ' + l.slug + ' -> ' + BUCKET + '/' + i.objectPath);
    }
    out('Done. Published ' + completed + ' lesson(s); skipped ' + items.filter(i => i.action === 'skip').length + '.');
    return 0;
  } catch (e) {
    errorLog(redact('ERROR: ' + (e instanceof SafeError ? e.message : 'Unexpected error; details suppressed to protect credentials.')));
    if (active) {
      errorLog(redact('Stopped at ' + active + '. ' + completed + ' earlier lesson(s) in this run were published. Nothing was deleted. Run a dry run, then retry with the same files; see CHECKLIST.md.'));
    }
    return 1;
  }
}

if (process.argv[1] && fs.existsSync(process.argv[1]) &&
    pathToFileURL(fs.realpathSync(process.argv[1])).href === import.meta.url) {
  process.exitCode = await run(process.argv.slice(2));
}
