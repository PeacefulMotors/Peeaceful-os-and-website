## Owner 1-minute: run Academy SQL

1. Open [supabase/migrations/202612290001_staff_read_ase_lesson_videos.sql](https://github.com/PeacefulMotors/Peeaceful-os-and-website/blob/main/supabase/migrations/202612290001_staff_read_ase_lesson_videos.sql) ([raw file](https://raw.githubusercontent.com/PeacefulMotors/Peeaceful-os-and-website/main/supabase/migrations/202612290001_staff_read_ase_lesson_videos.sql)) and copy the whole file.
2. Open **supabase.com/dashboard** → project **xsqjskbcmsjzkumbsrti** → **SQL Editor** → **New query**.
3. Paste the whole file and click **Run**.
4. Expected result: **Success. No rows returned**.

The SQL is safe to run again: it creates the read-only policy only if a policy with that name does not already exist. Leave the **peaceful-videos** bucket private.

---

# Peaceful Motors, Peaceful Inspect, and Peaceful Academy

## Owner 1-minute: email secrets and sender addresses

Frederick enters these himself in **Supabase → project xsqjskbcmsjzkumbsrti → Edge Functions → Secrets**:

| Name | What to enter |
| --- | --- |
| `RESEND_API_KEY` | A sending-access key from Resend → API Keys |
| `EMAIL_FROM` | `Peaceful Motors <support@send.peacefulmotors.com>` |
| `RESEND_WEBHOOK_SECRET` | Signing secret of the Resend webhook for incoming mail to `resend-inbound` |
| `BILLING_EMAIL_FROM` | Optional. Leave unset to keep payment receipts on the verified root domain |

`inbox-send` defaults to `Peaceful Motors <support@send.peacefulmotors.com>`. An existing `EMAIL_FROM` value overrides this default. Incoming mail addressed to `inbox@send.peacefulmotors.com` is unchanged.

Before the `send.peacefulmotors.com` address can deliver, Frederick needs to add its DKIM record. The public value and steps are in [Peaceful Leads README](https://github.com/PeacefulMotors/peaceful-motors-lead-engine#one-dns-record-to-add-resend-dkim).

`stripe-subscription-webhook` keeps its default `Peaceful Motors Billing <billing@peacefulmotors.com>`, because `peacefulmotors.com` is already verified in Resend. This keeps payment receipts working while the sending subdomain is being verified. After verifying `send.peacefulmotors.com`, Frederick can set `BILLING_EMAIL_FROM` to `Peaceful Motors Billing <support@send.peacefulmotors.com>` himself if he wants all mail on that subdomain.

Before deploying `inbox-send`, compare the repository file with the deployed Supabase Edge Function. On December 29, 2026, the deployed function differed from the repository in its staff authorization check and its fallback for the Resend key. Do not overwrite the deployed function with the repository copy until those differences are reviewed.

The `peaceful-motors-app` Worker has explicitly configured `EMAIL_FROM=Peaceful Motors <frederickM@peacefulmotors.com>` on the verified root domain. This existing setting was left unchanged.

---


Last updated December 29, 2026.

## Live sites and how to redeploy

| Site | Live URL | Host | Source |
|---|---|---|---|
| Peaceful Motors | https://peacefulmotors.com | Cloudflare Worker `peaceful-motors-free-commercial` | `deploy/commercial-worker/` |
| Peaceful Motors booking product | https://booking.peacefulmotors.com | Same commercial Worker | `deploy/commercial-worker/public/booking-app.html` |
| Peaceful Inspect | https://inspect.peacefulmotors.com | Cloudflare Worker `peaceful-os-app-router`, which proxies Supabase Edge Functions `inspect` and `inspect-public` | `everyone-app/worker.js` adds the public header, service links, pricing summary, and legal pages |
| Peaceful Academy | https://academy.peacefulmotors.com and https://academy.peacefulmotors.com/plans | Cloudflare Worker `peaceful-os-app-router`, which proxies Supabase `shop-app-academy` and serves `academy/plans/index.html` | `everyone-app/worker.js` and `academy/plans/index.html` |

No Pages project currently serves these domains. Keep the existing Cloudflare Workers and DNS. The Motors health check is https://peacefulmotors.com/healthz.

### Redeploy

1. Pull the latest `main`.
2. Run `node tests-public-sites.mjs` and `node supabase/tests/edge-closeout.mjs`.
3. Compare the current production Worker with the repository before deploying, so a change made directly in the Cloudflare dashboard is not overwritten.
4. Run `node deploy/commercial-worker/restore-logo.mjs` from the repository root if the logo is missing. Then sign in to Cloudflare yourself and deploy with the free Workers plan:

```bash
export CLOUDFLARE_ACCOUNT_ID=b0f16a5aafa1f7a3a3264871c1191565

cd deploy/commercial-worker
npx wrangler deploy --dry-run
npx wrangler deploy
cd ../..

cd everyone-app
npx wrangler deploy --dry-run
npx wrangler deploy
cd ../..
```

Wrangler can also be replaced by a direct upload through an authorized Cloudflare connection. Always restore the logo first if `deploy/commercial-worker/public/assets/peaceful-motors-logo.webp` is absent.

Preserve the commercial Worker's `ASSETS` binding, asset headers, custom domains, and all existing public files. The router serves several other Peaceful OS subdomains; the public-page changes apply only to Inspect and Academy.

Pushing to `main` does not automatically deploy the commercial Worker. The router workflow `.github/workflows/deploy-cloudflare-app-router.yml` runs when `everyone-app/**` changes, but previous runs failed. The live router uses compatibility date `2024-09-23`; preserve that date or test carefully before changing it.

Academy plans are read by the router from jsDelivr at `@main`. That CDN can take several minutes to show a new commit. The Academy enrollment and payment links are also inserted by the router, so they appear as soon as the router is deployed.

5. Open both sites on a phone and check the call button, booking links, legal pages, and homepage prices. Do not submit a real booking or payment just to test a deployment.

To roll back, open Cloudflare Dashboard, Workers & Pages, select the Worker, open Deployments, and roll back to the previous version.

### Remaining owner steps

- The public Motors site itself needs no runtime secret. Cloudflare deployment access is needed only by the person deploying.
- Optional automatic router deployment uses GitHub Actions secrets `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`. Frederick enters these himself in GitHub if he wants automatic deployment. Do not put secrets in this repository.
- The Inspect and Academy applications depend on their existing Supabase functions and settings. Do not change those settings for a content-only update.
- Peaceful Academy subscriptions already exist in Stripe. The Stripe webhook code in this repository does not show automatic Academy account creation, so check each new Academy subscription and create the student's login. Confirm this process before relying on automatic enrollment.
- Review the legal pages periodically. Public homepages remain open; do not add password gates to these public service pages.

## Service booking and payment links

Stripe products and links below were checked read-only on December 29, 2026. No new Stripe products were created.

| Product | Price | URL or action |
|---|---|---|
| Dash cam installation and kits | Install-only from $129; complete kits $335 to $845 | https://peacefulmotors.com/dashkit, with the eight existing active Stripe links |
| Dash cam appointment request | Existing booking flow | https://peacefulmotors.com/book?service=dashcam |
| Diagnostic | $110, credited in full if the repair is approved the same visit | https://peacefulmotors.com/book or call/text 314-919-7456. Missing Stripe product: create **Diagnostic**, one-time price **$110 USD**, in the live Peaceful Motors Stripe account. The former $165 diagnostic link is retired and must not be offered as current. |
| Standard pre-purchase inspection | $199 | https://book.stripe.com/9B6dR94SVa736g208obo40v |
| All other published Peaceful Inspect options | As published on Inspect | https://inspect.peacefulmotors.com/#services |
| Mobile repair | Standard $125/hr, European $155/hr, Diesel $165/hr with a 1.5-hour minimum | Book at https://peacefulmotors.com/book?service=mobile-repair. No fixed mobile-labor payment link exists. If Frederick wants one, create a Mobile Repair product in Stripe only after choosing how to charge; use Stripe's custom amount option for the approved invoice, or continue billing after written approval. |
| Shop car repair booking hold | $50 | https://book.stripe.com/00wfZhgBDcfb8oa7AQbo40p, shop car repair only; left only where it already existed |
| Peaceful Academy Pro | $49/month | https://buy.stripe.com/5kQdR91GJ0wt0VI7AQbo40Q |
| Peaceful Academy Shop | $99/month | https://buy.stripe.com/eVq7sL8574MJfQCdZebo40R |
| Individual Academy course or module | No existing product or price | No individual purchase is linked. Create one in Stripe only if Frederick decides to sell single modules and sets a price. |

Quote requests can go to the existing Peaceful Leads form at https://leads.peacefulmotors.com/#estimate.

### Optional Stripe links not yet created

Checked read-only against Stripe on December 29, 2026. These are optional, and nothing new was created in Stripe.

| Suggested product name | Price | Current status |
|---|---|---|
| Peaceful Motors Fleet — Fleet 10 | $960/month | Optional. No matching Stripe product, price, or payment link exists. Quoted by phone at 314-919-7456 until a link exists. |
| Peaceful Motors Fleet — Fleet 15 | $1,410/month | Optional. No matching Stripe product, price, or payment link exists. Quoted by phone at 314-919-7456 until a link exists. |
| Peaceful Motors — Mobile Labor (custom amount) | Customer enters the approved amount | Optional only. No dedicated mobile-labor link exists. Create one only if Frederick wants a separate link; until then, continue billing after written approval. |

Stripe already has these active custom-amount links, which Frederick can optionally reuse after he has given the customer the approved amount:

- [Peaceful Motors - Payment](https://buy.stripe.com/dRm8wPadf0wt6g29IYbo40s): general payment, $5 to $10,000.
- [Peaceful Motors - Parts Payment](https://buy.stripe.com/4gM6oH8577YVfQC7AQbo40r): parts, $5 to $5,000.
- [Peaceful Motors Inspection Payment](https://buy.stripe.com/4gM7sLbhjfrn5bY6wMbo40H): inspections, minimum $1.

### Owner notes for Fleet plans and booking hold

- Create in Stripe dashboard: Peaceful Motors Fleet — Fleet 10, $960/mo recurring, then paste the URL into deploy/commercial-worker/public/prices.html:#fleet-10.
- Create in Stripe dashboard: Peaceful Motors Fleet — Fleet 15, $1,410/mo recurring, then paste the URL into deploy/commercial-worker/public/prices.html:#fleet-15.
- The shared $50 booking hold currently returns to https://inspect.peacefulmotors.com/confirmed, which forwards shop bookings to Peaceful Motors. The link is shared with Peaceful Inspect. To change its redirect, Frederick can open Stripe Dashboard → Payment Links → Booking Hold → After payment and set https://peacefulmotors.com/confirmed?session_id={CHECKOUT_SESSION_ID}.

## Cloudflare Web Analytics

Cloudflare Web Analytics is free. Cloudflare reported automatic Web Analytics installation enabled for the `peacefulmotors.com` zone on December 29, 2026, so no manual snippet was added. To check or enable it, open Cloudflare Dashboard, select `peacefulmotors.com`, and open Web Analytics. For a manual setup, add the zone in Web Analytics and copy only the public beacon token into a script served in accordance with the site's Content-Security-Policy. The Motors CSP currently allows only same-origin scripts, so a manual beacon would also require allowing `https://static.cloudflareinsights.com` and connecting to `https://cloudflareinsights.com`. Do not duplicate automatic and manual snippets.

## Free missed-call text-back on Android

This is a manual phone setup for Frederick. Nothing in this repository sends texts or changes the phone.

1. Install MacroDroid from Google Play. The free tier supports up to five macros, which is enough for this one.
2. Tap **Add Macro** and name it **Missed-call text-back**.
3. Add the trigger **Phone / Calls**, then **Call Missed**, and choose any number or your preferred contacts. Grant phone and call log permissions when Android asks.
4. Add the action **Messaging**, then **Send SMS**. Select the number from the trigger, for example the **[call_number]** magic-text value, rather than a fixed number. Allow MacroDroid to send SMS.
5. Enter this message:

   > Hi, this is Peaceful Motors. Sorry we missed your call. We'll call you back shortly. You can book here: https://peacefulmotors.com/book

6. Optionally add a constraint to run only during business hours, and a local wait or duplicate limit so the same caller does not receive repeated texts.
7. Save the macro and test it once by calling from another phone you control. Normal carrier messaging charges or limits may apply.

Some newer Android versions restrict SMS permissions for apps installed outside Google Play. Use the Play version. If the phone stops the macro in the background, allow MacroDroid to run without battery restrictions.

### iPhone and free alternatives

- iPhone Shortcuts cannot reliably send an automatic SMS whenever a phone call is missed. iOS does not provide a general missed-call automation trigger.
- A free Google Voice number gives you a separate business number, voicemail transcription, and texting from an iPhone, Android phone, or browser. Copy a saved reply with the booking link and send it manually from Google Voice. Google Voice does not provide a general automatic missed-call SMS reply.
- On iPhone, **Driving Focus** can auto-reply to messages, but it is not a general missed-call reply. You can also record a voicemail greeting that mentions Peaceful Motors and the booking page.
- On either phone, save the message above as a keyboard text replacement or note and send it manually after a missed call.

MacroDroid reference: https://wiki.macrodroid.com/wiki/index.php?title=Trigger:_Call_Missed

## Academy videos: storage policy and upload

A1–A8 covers **32 lessons** (eight courses, four lessons each). Videos go into the **private** Supabase bucket `peaceful-videos`. Keep that bucket private. Each file must be **under 50 MB**, the Supabase Free plan limit; the uploader rejects files of 50,000,000 bytes or larger.

1. **Apply the storage policy once.** Copy the full contents of [supabase/migrations/202612290001_staff_read_ase_lesson_videos.sql](supabase/migrations/202612290001_staff_read_ase_lesson_videos.sql). Open **Supabase → project xsqjskbcmsjzkumbsrti → [SQL Editor](https://supabase.com/dashboard/project/xsqjskbcmsjzkumbsrti/sql/new)**, paste the SQL, and click **Run**.
2. **Render the videos.** Put only real, reviewed lesson videos in `$HOME/academy-renders`, named by lesson key, for example `A1-overview.mp4`. See [academy-upload/CHECKLIST.md](academy-upload/CHECKLIST.md) for rendering and naming.
3. **Set the environment variables** in your own terminal: `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY`. Frederick enters these himself. Do not commit them.
4. From the repository root, run the dry run first:

   ```bash
   node academy-upload/upload-a1-a8.mjs "$HOME/academy-renders" --dry-run
   ```

5. If the dry run passes, run the upload:

   ```bash
   node academy-upload/upload-a1-a8.mjs "$HOME/academy-renders" --commit
   ```

Preferably upload one reviewed lesson first and check playback before uploading the rest.
