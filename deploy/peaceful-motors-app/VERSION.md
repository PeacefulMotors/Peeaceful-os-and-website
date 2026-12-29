# peaceful-motors-app

- Production version: `fda1bb2d-8177-4688-aff9-dbaf21d6eecc` (100%)
- Rollback: `32853771-07aa-4921-ae5c-400927f768c8` (confirm before use)
- Captured: 2026-10-05 from live Cloudflare content/v2
- Source: live script snapshot only (no wrangler.toml found in repo)
- Secrets: scanned; no sk_live / service_role / private keys found. Anon/public URLs retained if present.

## December 29, 2026

`worker.js` is the live Worker captured from version `fda1bb2d-8177-4688-aff9-dbaf21d6eecc`, plus a wrapper that adds Privacy, Terms, Cookies, and Disclaimer links to HTML pages on `app.peacefulmotors.com` and `os.peacefulmotors.com`. API responses are unchanged. When deploying this Worker, preserve all existing bindings and set `keep_assets` to retain its current static assets.
