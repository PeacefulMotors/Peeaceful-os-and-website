
// Offline checks for the public Peaceful Motors, Peaceful Inspect, and Peaceful Academy pages.
// Run: node tests-public-sites.mjs
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import vm from 'node:vm';

const root = new URL('./', import.meta.url);
const pub = new URL('./deploy/commercial-worker/public/', root);
const read = (u) => fs.readFileSync(u, 'utf8');
const commercial = (await import(new URL('./deploy/commercial-worker/dist/index.js', root))).default;
const router = (await import(new URL('./everyone-app/worker.js', root))).default;

const env = { ASSETS: { async fetch(req) {
  const p = new URL(req.url).pathname;
  const file = new URL('.' + p, new URL('./', pub.href.endsWith('/') ? pub : pub));
  if (!fs.existsSync(file)) return new Response('Not Found', { status: 404 });
  return new Response(req.method === 'HEAD' ? null : fs.readFileSync(file), {
    headers: { 'content-type': path.extname(p) === '.html' ? 'text/html; charset=utf-8' : 'application/octet-stream' }
  });
} } };

function check(html, label, academy = false) {
  assert(html.includes('href="tel:+13149197456"'), label + ': telephone link');
  for (const m of html.matchAll(/<a\b[^>]*href="tel:([^"]+)"/g)) {
    assert.equal(m[1], '+13149197456', label + ': unexpected telephone link');
  }
  for (const labelText of ['Privacy', 'Terms', 'Disclaimer']) {
    assert(html.includes('>' + labelText + '</a>'), label + ': ' + labelText);
  }
  if (!academy) {
    assert(html.includes('Call / Book'), label + ': Call / Book');
    assert(html.includes('href="' + (label.startsWith('https://booking.') ? 'https://peacefulmotors.com/book' : '/book') + '"'), label + ': booking');
    assert(/dash/i.test(html), label + ': dash cam');
  }
}

const pages = {
  '/': 'index.html', '/services': 'services.html', '/prices': 'prices.html', '/pay': 'pay.html',
  '/explore': 'explore.html', '/terms': 'terms.html', '/privacy': 'privacy.html',
  '/disclaimer': 'disclaimer.html', '/warranty': 'warranty.html', '/policies': 'policies.html',
  '/limits-and-liability': 'limits-and-liability.html', '/book': 'book.html',
  '/booking/confirmed': 'booking-confirmed.html', '/contact': 'contact.html',
  '/consulting-agreement': 'consulting-agreement.html', '/dashcam': 'dashcam.html', '/dashkit': 'dashcam.html'
};
for (const [p, file] of Object.entries(pages)) {
  const url = 'https://peacefulmotors.com' + p;
  const r = await commercial.fetch(new Request(url), env);
  assert.equal(r.status, 200, url);
  const html = await r.text();
  assert.equal(html, read(new URL(file, pub)), url);
  check(html, url);
}
const booking = await commercial.fetch(new Request('https://booking.peacefulmotors.com/'), env);
check(await booking.text(), 'https://booking.peacefulmotors.com/');
assert.equal((await commercial.fetch(new Request('https://www.peacefulmotors.com/'), env)).status, 308);
assert.equal((await commercial.fetch(new Request('https://peacefulmotors.com/healthz'), env)).status, 200);

for (const name of ['privacy.html', 'terms.html', 'disclaimer.html', 'limits-and-liability.html']) {
  assert(!(read(new URL(name, pub))).includes('—'), name + ': em dash');
}
for (const name of ['app.js', 'call-links.js']) new vm.Script(read(new URL(name, pub)), { filename: name });

const facts = ['$125/hr', '$155/hr', '$165/hr', '$110', '$199', 'Greater St. Louis (Missouri and Illinois)', 'Written approval before any work'];
const home = read(new URL('index.html', pub));
for (const f of facts) assert(home.includes(f), 'Motors home: ' + f);
assert(read(new URL('dashcam.html', pub)).includes('/book?service=dashcam'));
assert(read(new URL('services.html', pub)).includes('/dashkit'));

globalThis.fetch = async (input) => {
  const u = new URL(String(input));
  if (u.hostname === 'cdn.jsdelivr.net') return new Response(read(new URL('./academy/plans/index.html', root)), { status: 200, headers: { 'content-type': 'text/html' } });
  if (u.pathname.endsWith('/inspect-public/book')) {
    return new Response('<!doctype html><html><head></head><body><header class="site-header"><a href="/">Peaceful Inspect</a></header><main><aside>Booking</aside></main><footer>Footer</footer></body></html>', { headers: { 'content-type': 'text/html' } });
  }
  if (u.pathname.endsWith('/inspect-public/confirmed')) {
    return new Response('<!doctype html><html><head></head><body><header class="site-header"></header><main>Confirmed</main><footer></footer></body></html>', { headers: { 'content-type': 'text/html' } });
  }
  if (u.pathname.endsWith('/shop-app-academy')) {
    return new Response('<!doctype html><html><head></head><body><main><div class="top"><div class="brand">PEACEFUL MOTORS ACADEMY</div></div><section id="auth" class="card"></section><section id="hiring"></section></main></body></html>', { headers: { 'content-type': 'text/html' } });
  }
  if (u.pathname.endsWith('/inspect')) {
    return new Response('<!doctype html><html><head></head><body><header class="site-header"><span class="brand-tag">Inspect</span></header><div class="hero-actions"></div><div class="sec" id="how"></div><div class="careers" id="careers"></div><footer></footer></body></html>', { headers: { 'content-type': 'text/html' } });
  }
  return new Response('<!doctype html><html><head></head><body>Other application</body></html>', { headers: { 'content-type': 'text/html' } });
};

for (const p of ['/', '/book', '/confirmed', '/privacy', '/terms', '/disclaimer']) {
  const url = 'https://inspect.peacefulmotors.com' + p;
  const r = await router.fetch(new Request(url));
  assert.equal(r.status, 200, url);
  const html = await r.text();
  check(html, url);
  if (p === '/' || p === '/book') assert(html.includes('00wfZhgBDcfb8oa7AQbo40p'), url + ': booking hold');
  else assert(!html.includes('00wfZhgBDcfb8oa7AQbo40p'), url + ': booking hold only where needed');
  if (p === '/') for (const f of facts) assert(html.includes(f), 'Inspect home: ' + f);
  if (['/privacy', '/terms', '/disclaimer'].includes(p)) assert(!html.includes('—'), url + ': em dash');
}
for (const p of ['/', '/plans']) {
  const r = await router.fetch(new Request('https://academy.peacefulmotors.com' + p));
  const html = await r.text();
  assert.equal(r.status, 200);
  assert(html.includes('5kQdR91GJ0wt0VI7AQbo40Q'), 'Academy Pro ' + p);
  assert(html.includes('eVq7sL8574MJfQCdZebo40R'), 'Academy Shop ' + p);
  assert(html.includes('>Disclaimer</a>'));
}
for (const host of ['owner.peacefulmotors.com', 'tech.peacefulmotors.com', 'customer.peacefulmotors.com']) {
  const html = await (await router.fetch(new Request('https://' + host + '/'))).text();
  assert(html.includes('Other application'), host);
  assert(html.includes('id="pmx-portal-legal"'), host + ': legal footer');
  assert(html.includes('https://peacefulmotors.com/privacy'), host + ': privacy');
}
for (const host of ['inspect.peacefulmotors.com', 'academy.peacefulmotors.com']) {
  const cookies = await router.fetch(new Request('https://' + host + '/cookies'));
  assert.equal(cookies.status, 200, host + ' cookies');
  assert((await cookies.text()).includes('Cookie Notice'));
  const missing = await router.fetch(new Request('https://' + host + '/no-such-page'));
  assert.equal(missing.status, 404, host + ' 404');
  assert((await missing.text()).includes('Page not found'));
  const api = await router.fetch(new Request('https://' + host + '/?api=counts'));
  assert.equal(api.status, 200, host + ' api');
}
for (const p of ['/login', '/video-studio']) {
  const html = await (await router.fetch(new Request('https://academy.peacefulmotors.com' + p))).text();
  assert(html.includes('id="pmx-portal-legal"'), p);
  assert(html.includes('id="academy-theme"'), p);
}
const sitemap = await router.fetch(new Request('https://academy.peacefulmotors.com/sitemap.xml'));
assert.equal(sitemap.status, 200);
assert((await sitemap.text()).includes('<loc>https://academy.peacefulmotors.com/plans</loc>'));
const robots = await (await router.fetch(new Request('https://academy.peacefulmotors.com/robots.txt'))).text();
assert(robots.includes('Sitemap: https://academy.peacefulmotors.com/sitemap.xml'));
const inspectBook = await (await router.fetch(new Request('https://inspect.peacefulmotors.com/book'))).text();
const stripeLinks = [...inspectBook.matchAll(/https:\/\/book\.stripe\.com\/[A-Za-z0-9_]+/g)].map((m) => m[0]);
assert.equal(new Set(stripeLinks).size, 13, 'Inspect booking payment links');
console.log('PASS: public Motors, Inspect, and Academy pages, booking paths, legal pages, 404s, and portal footers.');

// Local search: town names, service area data and a sitemap for both sites.
for (const [file, word] of [['index.html', 'Belleville'], ['index.html', 'Mobile Mechanic in St. Louis'], ['services.html', 'Mobile Mechanic Services'], ['prices.html', 'Mobile Mechanic Prices']]) assert(read(new URL(file, pub)).includes(word), file + ': ' + word);
const ld = JSON.parse(/ld\+json">(.*?)<\/script>/s.exec(read(new URL('index.html', pub)))[1]);
assert(ld.areaServed.some((a) => a.name === 'Belleville, IL') && ld.areaServed.length >= 10, 'service area towns');
const im = await router.fetch(new Request('https://inspect.peacefulmotors.com/sitemap.xml'));
assert.equal(im.status, 200); assert((await im.text()).includes('<loc>https://inspect.peacefulmotors.com/</loc>'));
const ir = await router.fetch(new Request('https://inspect.peacefulmotors.com/robots.txt'));
assert((await ir.text()).includes('Sitemap: https://inspect.peacefulmotors.com/sitemap.xml'));
console.log('PASS: local search checks.');

// book.peacefulmotors.com is a short address for the booking page.
const bk = await commercial.fetch(new Request('https://book.peacefulmotors.com/anything?service=diagnostics'), env);
assert.equal(bk.status, 301); assert.equal(bk.headers.get('location'), 'https://peacefulmotors.com/book?service=diagnostics');
console.log('PASS: book address.');
