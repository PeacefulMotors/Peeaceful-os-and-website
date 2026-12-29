import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import router from '../../everyone-app/worker.js';
import { checkPlayer } from '../../academy-upload/upload-a1-a8.mjs';

const origin = 'https://xsqjskbcmsjzkumbsrti.supabase.co';
const source = fs.readFileSync(new URL('../../supabase/functions/video-studio/index.ts', import.meta.url), 'utf8');

async function studioHtml() {
  let handler;
  const code = source.replace(/^import .*edge-runtime.*$/m, '');
  vm.runInNewContext(code, { Deno: { serve(fn) { handler = fn; } }, Response });
  return await handler().text();
}

async function player(options = {}) {
  const html = await studioHtml();
  const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)];
  const browser = scripts[scripts.length - 1][1];
  new vm.Script(browser);
  const start = browser.indexOf('async function resolveVideoUrl');
  const end = browser.indexOf('async function watch');
  const calls = [];
  const sb = {
    auth: {
      async getSession() {
        return { data: { session: options.signedOut ? null : { user: { id: 'test-user' } } }, error: null };
      }
    },
    storage: {
      from(bucket) {
        return {
          async createSignedUrl(path, expires) {
            calls.push({ bucket, path, expires });
            if (options.throwError) throw new Error('network');
            if (options.deny) return { data: null, error: new Error('denied') };
            return { data: { signedUrl: origin + '/storage/v1/object/sign/' + bucket + '/' + path + '?token=test' }, error: null };
          }
        };
      }
    }
  };
  const context = vm.createContext({ sb, libVideos: options.libVideos || {} });
  vm.runInContext(browser.slice(start, end), context);
  return { html, resolve: context.resolveVideoUrl, calls };
}

test('private bucket references are signed for one hour with the user session', async () => {
  const p = await player();
  for (const kind of ['authenticated/', 'public/', 'sign/', '']) {
    const ref = origin + '/storage/v1/object/' + kind + 'peaceful-videos/ase/A1/A1-overview.mp4' + (kind === 'sign/' ? '?token=old' : '');
    assert.equal(await p.resolve({ published_url: ref }), origin + '/storage/v1/object/sign/peaceful-videos/ase/A1/A1-overview.mp4?token=test');
  }
  assert.equal(p.calls.length, 4);
  for (const call of p.calls) assert.deepEqual(call, { bucket: 'peaceful-videos', path: 'ase/A1/A1-overview.mp4', expires: 3600 });
});

test('other published URLs and the library fallback keep their existing behavior', async () => {
  const p = await player({ libVideos: { A1: { object_path: 'shop/example.mp4' } } });
  for (const ref of [
    'https://example.com/video.mp4',
    origin + '/storage/v1/object/public/another-bucket/video.mp4',
    'https://xsqjskbcmsjzkumbsrti.supabase.co.example.com/storage/v1/object/authenticated/peaceful-videos/ase/a.mp4',
    origin + '/storage/v1/object/authenticated/peaceful-videos-other/a.mp4'
  ]) assert.equal(await p.resolve({ published_url: ref }), ref);
  assert.equal(p.calls.length, 0);
  assert.equal(await p.resolve({ course_key: 'A1' }), origin + '/storage/v1/object/sign/peaceful-videos/shop/example.mp4?token=test');
  assert.equal(await (await player()).resolve({}), null);
});

test('private playback fails closed when signed out, denied, or given an invalid path', async () => {
  const ref = origin + '/storage/v1/object/authenticated/peaceful-videos/';
  for (const options of [{ signedOut: true }, { deny: true }, { throwError: true }]) {
    const p = await player(options);
    assert.equal(await p.resolve({ published_url: ref + 'ase/A1/a.mp4' }), null);
    if (options.signedOut) assert.equal(p.calls.length, 0);
  }
  const p = await player();
  for (const path of ['', 'ase/../a.mp4', 'ase/%2e%2e/a.mp4', 'ase/%ZZ.mp4', 'ase%2Fa.mp4']) {
    assert.equal(await p.resolve({ published_url: ref + path }), null);
  }
  assert.equal(p.calls.length, 0);
});

test('Video Studio CSP adds only the Supabase media origin and passes uploader readiness', async () => {
  const original = globalThis.fetch;
  const p = await player();
  globalThis.fetch = async () => new Response(p.html, { headers: { 'content-type': 'text/html' } });
  try {
    const response = await router.fetch(new Request('https://academy.peacefulmotors.com/video-studio'), {});
    assert.equal(response.status, 200);
    const csp = response.headers.get('content-security-policy');
    const directives = new Map(csp.split(';').map(d => d.trim()).filter(Boolean).map(d => {
      const [name, ...values] = d.split(/\s+/);
      return [name, values.join(' ')];
    }));
    assert.equal(directives.get('media-src'), "'self' data: blob: https://*.r2.dev " + origin);
    assert.deepEqual(checkPlayer(await response.text(), [csp]), []);
  } finally {
    globalThis.fetch = original;
  }
});
