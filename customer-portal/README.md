# Customer portal restyle (TEST, not production)

Restyle of the customer portal served at customer.peacefulmotors.com (Supabase Edge Function `customer-app`, shell in `supabase/functions/customer-app/page.ts`).

- `index.html`: restyled single-file portal.
- `original-live-2026-12-07.html`: the live HTML fetched Dec 7 2026, byte-identical to the `html` string in `page.ts`. Source of truth for the diff.
- `restyle.diff`: unified diff, original vs restyled.

## What changed
CSS block replaced, plus one markup change: the brand bar moved into a full-width `<header class="hdr">` so it can be maroon, and `lang="en"` on `<html>`.

Look: maroon #6c030d header with a gold rule, Georgia headings, cream/paper surfaces, charcoal secondary buttons (was a slate blue-grey), maroon focus rings and checkbox, 48px tap targets, single column on mobile with a two column button row at 601px and up. No blue anywhere.

## What did not change
The `<script>` block is byte-identical (every Supabase call, RPC, insert, update, redirect URL and handler). All element ids, `onclick` handlers, hrefs, input types and autocomplete values are identical. Verified by script, see commit notes.

## Status
Deployed only to the Netlify test site (peaceful-motors) under /customer-portal/. The live customer.peacefulmotors.com function is NOT replaced. Production cutover needs the owner's explicit OK: replace the string in `supabase/functions/customer-app/page.ts` with the contents of `index.html` and deploy that one function.
